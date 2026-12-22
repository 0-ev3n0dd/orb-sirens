/* Orb Sirens v1.2 - Auto: plays the pather's suggested path as a real move. */
(function () {
  'use strict';
  var G = window.OrbSirens, API = G.pather, P = API.settings;
  var $ = function (s) { return document.querySelector(s); };
  var run = null;          // current auto move { res, cells, i, segStart, from, to }
  var waitingSolve = false, waitStart = 0;
  var status = '';

  function active() { var b = G.battle; return !!b && !b.over; }
  function setStatus(t) { status = t; var el = $('#pAutoStatus'); if (el) el.textContent = t; }

  // status line under the pather info
  var st = document.createElement('div'); st.id = 'pAutoStatus'; st.className = 'pauto-status';
  var info = $('#pInfo'); info.parentNode.insertBefore(st, info.nextSibling);

  function canStart() { return active() && G.phase === 'idle' && !run; }

  function startAuto() {
    if (!canStart()) return;
    if (P.autoPlay && G.tryAutoSkill && G.tryAutoSkill()) { setStatus('Auto skill!'); return; }
    var r = API.freshResult;
    if (r && r.moves && r.moves.length) { begin(r); return; }
    // no path yet: solve first
    waitingSolve = true; waitStart = performance.now();
    setStatus('Solving…');
    API.solveNow();
  }

  function begin(r) {
    waitingSolve = false;
    if (!canStart()) return;
    if (!r.moves.length) { setStatus('Path has no moves'); return; }
    G.setIgnoreTimer(!!P.autoIgnoreTimer);
    if (!G.autoBegin(r.start[0], r.start[1])) return;
    var cells = [r.start].concat(r.moves);
    run = { res: r, cells: cells, i: 0, segStart: performance.now() };
    setStatus('Auto move…');
    if (P.autoInstant) {
      for (var k = 1; k < cells.length; k++) G.autoStep(cells[k][0], cells[k][1]);
      finish();
    }
  }
  function finish() {
    if (!run) return;
    run = null;
    G.autoRelease();
    setStatus('');
  }
  function cancel() {
    if (run) { run = null; G.autoAbort(); }
    waitingSolve = false;
  }

  function centre(c) { return [c[1] + 0.5, c[0] + 0.5]; } // [x, y] in cells

  function tick(now) { try { tickBody(now); } catch (e) { if (!autoErr) { autoErr = 1; console.error('auto', e); } } requestAnimationFrame(tick); }
  var autoErr = 0;
  function tickBody(now) {
    // waiting for a solve
    if (waitingSolve) {
      if (!active()) { waitingSolve = false; setStatus(''); }
      else if (API.freshResult && API.freshResult.moves.length && G.phase === 'idle') begin(API.freshResult);
      else if (!API.busy && now - waitStart > 6000) { waitingSolve = false; setStatus('No path found'); }
    }
    if (run) {
      if (!active() || G.phase !== 'dragging' || !G.autoDriving) { run = null; setStatus(''); }
      else {
        var mps = Math.max(1, P.autoSpeed || 8);
        var dur = 1000 / mps;
        // advance through as many segments as the elapsed time allows
        while (run && now - run.segStart >= dur) {
          run.segStart += dur;
          run.i++;
          var c = run.cells[run.i];
          G.autoStep(c[0], c[1]);
          if (run.i >= run.cells.length - 1) { finish(); break; }
        }
        if (run) {
          var f = Math.max(0, Math.min(1, (now - run.segStart) / dur));
          var a = centre(run.cells[run.i]), b = centre(run.cells[run.i + 1]);
          G.autoPointer(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
        }
      }
    }
    // auto-play loop
    if (P.autoPlay && !run && !waitingSolve && canStart()) {
      if (now - lastAutoPlay > 700) { lastAutoPlay = now; startAuto(); }
    }
    updateButtons();
  }
  var lastAutoPlay = 0;

  function updateButtons() {
    var b = $('#pAuto');
    b.disabled = !canStart();
    var ap = $('#pAutoPlay');
    var apS = ap.querySelector('span'), apT = P.autoPlay ? 'Stop' : 'Auto'; if (apS.textContent !== apT) { apS.textContent = apT; ap.setAttribute('aria-pressed', !!P.autoPlay); }
    ap.classList.toggle('on', !!P.autoPlay);
  }

  $('#pAuto').onclick = function () { startAuto(); };
  $('#pAutoPlay').onclick = function () {
    P.autoPlay = !P.autoPlay; API.saveSettings();
    if (!P.autoPlay) { setStatus('Auto-play stopped'); setTimeout(function () { if (!P.autoPlay && !run) setStatus(''); }, 1200); }
    else setStatus('Auto-play on');
    updateButtons();
  };
  document.addEventListener('keydown', function (e) {
    if (!P.autoHotkey || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if (!document.getElementById('modal').classList.contains('hidden')) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'a') { e.preventDefault(); startAuto(); }
    else if (k === 's' && P.autoPlay) { e.preventDefault(); $('#pAutoPlay').click(); }
  });

  requestAnimationFrame(tick);
  window.OrbSirens.auto = { start: startAuto, get running() { return !!run; }, cancel: cancel };
})();
