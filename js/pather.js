/* Orb Sirens - combo pather UI: settings, solver glue, board overlay. Loaded after game.js */
(function () {
  'use strict';
  var G = window.OrbSirens, D = window.OS_DATA, E = D.ELEMENTS;
  var KEY = 'orbSirens.pather.v2', OLD_KEY = 'orbSirens.pather.v1';
  var SETTINGS_VERSION = 3;
  var DEFAULTS = {
    enabled: true, auto: true, quality: 'balanced',
    maxLen: 20, diagonals: true, timeAware: true, speed: 6,
    goal: 'combos', targetPattern: 'auto', element: 'none', heal: 'neutral', prefer4: false, preferRows: false, cascades: true,
    color: '#00e5ff', opacity: 0.85, numbers: true, showResult: true, open: false,
    hideWhileDrag: false, traceProgress: true,
    autoSpeed: 8, autoInstant: false, autoIgnoreTimer: true, autoPlay: false, autoHotkey: true
  };
  var P = {};
  function loadP() {
    var o = {}, fromOld = false;
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { raw = localStorage.getItem(OLD_KEY); fromOld = !!raw; }
      o = JSON.parse(raw || '{}') || {};
    } catch (e) { o = {}; }
    for (var k in DEFAULTS) P[k] = (o[k] === undefined || typeof o[k] !== typeof DEFAULTS[k]) ? DEFAULTS[k] : o[k];
    // v2.3.5: legacy saves may store flags as 0/1 or 'true'/'false'
    ['enabled', 'auto', 'autoPlay'].forEach(function (bk) {
      var v = o[bk];
      if (v === 0 || v === '0' || v === 'false' || v === 'off' || v === false) P[bk] = false;
      else if (v === 1 || v === '1' || v === 'true' || v === 'on' || v === true) P[bk] = true;
    });
    if (o.overlay !== undefined && o.enabled === undefined) P.enabled = !(o.overlay === false || o.overlay === 0 || o.overlay === 'false');
    P.enabled = !!P.enabled;
    // v2 migration: the path no longer hides while dragging. Everyone gets the new default once;
    // their own on/off choices for the overlay and auto-solve are kept.
    if (fromOld || (o.sv | 0) < SETTINGS_VERSION) { P.hideWhileDrag = false; saveP(); }
  }
  function saveP() { try { var o = {}; for (var k in P) o[k] = P[k]; o.sv = SETTINGS_VERSION; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  loadP();
  function $(s) { return document.querySelector(s); }
  function fmt(n) { n = Math.floor(n); if (n < 10000) return String(n); var u = ['K', 'M', 'B', 'T'], i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; } return n.toFixed(n < 100 ? 1 : 0) + u[i]; }

  // ------------------------------------------------------------ DOM
  var wrap = $('#boardWrap'), board = $('#board');
  var ov = document.createElement('canvas'); ov.id = 'overlay'; wrap.insertBefore(ov, $('#comboLayer'));
  var octx = ov.getContext('2d');

  var SPEC = [
    ['h', 'Behaviour'],
    ['enabled', 'Show overlay', 'check'],
    ['auto', 'Auto-solve every turn', 'check'],
    ['quality', 'Search depth', 'select', [['fast', 'Fast'], ['balanced', 'Balanced'], ['deep', 'Deep (slower)']]],
    ['h', 'Path limits'],
    ['maxLen', 'Max path length (moves)', 'range', 3, 30, 1],
    ['diagonals', 'Allow diagonal moves', 'check'],
    ['timeAware', 'Cap path to move timer', 'check'],
    ['speed', 'Your drag speed (moves/sec)', 'range', 3, 12, 0.5],
    ['h', 'Goal'],
    ['goal', 'Optimise for', 'select', [['combos', 'Max combos'], ['damage', 'Max team damage']]],
    ['targetPattern', 'Target pattern', 'select', [['auto', 'Any / Auto'], ['cross', 'Cross (+)'], ['lshape', 'L-Shape'], ['tshape', 'T-Shape'], ['line5', '5-Line'], ['line6', '6-Row'], ['box3x3', '3×3 Box'], ['chain', 'Maximize Pattern Chains']]],
    ['element', 'Prioritise element', 'select', [['none', 'None'], ['team', 'My team\'s elements'], ['fire', 'Fire'], ['water', 'Water'], ['wood', 'Wood'], ['light', 'Light'], ['dark', 'Dark']]],
    ['heal', 'Heal orbs', 'select', [['neutral', 'Neutral'], ['include', 'Include them'], ['avoid', 'Avoid clearing']]],
    ['prefer4', 'Prefer 4+ orb groups', 'check'],
    ['preferRows', 'Prefer full-row (6) clears', 'check'],
    ['cascades', 'Count cascades (existing orbs, no skyfall)', 'check'],
    ['h', 'Overlay style'],
    ['color', 'Path colour', 'color'],
    ['opacity', 'Opacity', 'range', 0.2, 1, 0.05],
    ['numbers', 'Show step numbers', 'check'],
    ['showResult', 'Show predicted result', 'check'],
    ['hideWhileDrag', 'Hide path while dragging', 'check'],
    ['traceProgress', 'Highlight your progress along the path', 'check'],
    ['h', 'Auto move'],
    ['autoSpeed', 'Auto move speed (moves/sec)', 'range', 1, 30, 1],
    ['autoInstant', 'Instant (no animation)', 'check'],
    ['autoIgnoreTimer', 'Ignore the move timer during auto moves', 'check'],
    ['autoHotkey', 'Hotkey: A = Auto, S = stop Auto-play', 'check']
  ];
  var bar = document.createElement('div'); bar.id = 'patherBar';
  var html = '<div class="pbtns"><button id="pToggle" class="small" title="Show or hide the suggested path" data-ic="path"><span>Path</span></button><button id="pSolve" class="small" title="Find a path now" data-ic="solve"><span>Solve</span></button>' +
    '<button id="pReplay" class="small" title="Replay the path as an animation" data-ic="repeat"><span>Replay</span></button><button id="pAuto" class="small auto" title="Play the suggested path once (hotkey: A)" data-ic="play"><span>Move</span></button>' +
    '<button id="pAutoPlay" class="small ghost" title="Keep solving and playing every turn" data-ic="bolt"><span>Auto</span></button><button id="pGear" class="small ghost" title="Path settings" aria-label="Path settings" data-ic="gear"></button><button id="pPatterns" class="small ghost" title="Match pattern guide" aria-label="Match pattern guide" data-ic="pattern"></button></div>' +
    '<div id="pInfo" class="pinfo"></div><div id="pPanel" class="ppanel hidden">';
  SPEC.forEach(function (s) {
    if (s[0] === 'h') { html += '<h4>' + s[1] + '</h4>'; return; }
    var k = s[0], id = 'pp_' + k;
    html += '<label class="prow" for="' + id + '"><span>' + s[1] + '</span>';
    if (s[2] === 'check') html += '<input type="checkbox" id="' + id + '" data-k="' + k + '">';
    else if (s[2] === 'color') html += '<input type="color" id="' + id + '" data-k="' + k + '">';
    else if (s[2] === 'range') html += '<span class="rv" id="' + id + '_v"></span><input type="range" id="' + id + '" data-k="' + k + '" min="' + s[3] + '" max="' + s[4] + '" step="' + s[5] + '">';
    else { html += '<select id="' + id + '" data-k="' + k + '">'; s[3].forEach(function (o) { html += '<option value="' + o[0] + '">' + o[1] + '</option>'; }); html += '</select>'; }
    html += '</label>';
  });
  html += '<div class="prow"><button id="pReset" class="small ghost">Reset pather settings</button> <button id="pDebug" class="small ghost">Copy debug info</button></div></div>';
  bar.innerHTML = html;
  wrap.parentNode.insertBefore(bar, wrap.nextSibling);
  if (window.OSIcons) window.OSIcons.apply(bar);

  function syncControls() {
    SPEC.forEach(function (s) {
      if (s[0] === 'h') return;
      var el = $('#pp_' + s[0]), v = P[s[0]];
      if (s[2] === 'check') el.checked = !!v; else el.value = v;
      var rv = $('#pp_' + s[0] + '_v'); if (rv) rv.textContent = v;
    });
    $('#pToggle span').textContent = 'Path'; $('#pToggle').setAttribute('aria-pressed', !!P.enabled);
    $('#pToggle').classList.toggle('ghost', !P.enabled);
    $('#pPanel').classList.toggle('hidden', !P.open);
    $('#pReplay').disabled = !cur;
    updateInfo();
  }

  // ------------------------------------------------------------ state
  var cur = null;          // current result (with .sig)
  var pendingSig = null;   // sig being solved
  var reqId = 0, worker = null, workerBad = false, failSig = null;
  var drawnSig = null;     // sig currently painted
  var replay = null;       // { t0, dur }
  var lastMsg = '';
  var lateResult = null;

  function teamArr() {
    var t;
    try { t = G.teamInfo(); } catch (e) { t = { atk: {}, rcv: 0 }; }
    var A = E.slice(0, 5);
    return { atk: A.map(function (e) { return t.atk[e] || 0; }), rcv: t.rcv, target: t.target ? E.indexOf(t.target) : null,
      tpaM: A.map(function (e) { return (t.tpaM && t.tpaM[e]) || 1; }), rowM: A.map(function (e) { return (t.rowM && t.rowM[e]) || 0; }), shield: t.shield || 0, combo: t.combo || null, enhP: t.enhP || 0.1 };
  }
  function flat() { if (G.codes) return G.codes(); var f = []; for (var r = 0; r < G.rows; r++) for (var c = 0; c < G.cols; c++) f.push(G.grid[r][c]); return f; }
  function effMaxLen() {
    var L = P.maxLen;
    if (P.timeAware) L = Math.min(L, Math.max(1, Math.floor(G.moveTime() * P.speed)));
    return L;
  }
  function active() { var b = G.battle; return !!b && !b.over; }
  function signature() {
    var t;
    try { t = G.teamInfo(); } catch (e) { t = {}; }
    return flat().join('') + '|' + (t.target || '-') + '|' + (t.shield || 0) + '|' + G.battle.id;
  }

  // ------------------------------------------------------------ solving
  var pendingAt = 0, pendingTries = 0, workerGaveUp = false, triesSig = null;
  function dropWorker() { if (worker) { try { worker.terminate(); } catch (e) { } } worker = null; }
  function getWorker() {
    if (worker || workerBad) return worker;
    try {
      worker = new Worker('js/pather-worker.js?v=3.1.1');
      worker.onmessage = onResult;
      worker.onerror = function (e) { console.warn('pather worker failed, using main thread', e && e.message); workerBad = true; dropWorker(); if (pendingSig) { pendingSig = null; requestSolve(true); } };
    } catch (e) { workerBad = true; worker = null; }
    return worker;
  }
  var lastInput = null;
  function requestSolve(mainThread) {
    if (!active() || G.phase !== 'idle') return;
    var sig = signature();
    var opts = {
      quality: P.quality, maxLen: effMaxLen(), diagonals: P.diagonals, goal: P.goal, element: P.element,
      heal: P.heal, prefer4: P.prefer4, preferRows: P.preferRows, cascades: P.cascades, targetPattern: P.targetPattern
    };
    var input = { grid: flat(), opts: opts, team: teamArr() };
    if (pendingSig && pendingSig !== sig) pendingTries = 0;
    if (!pendingSig && triesSig !== sig) pendingTries = 0;
    triesSig = sig;
    pendingSig = sig; pendingAt = Date.now(); lastMsg = 'Solving…'; updateInfo();
    var id = ++reqId; input.sig = sig;
    lastInput = input;
    var w = mainThread ? null : getWorker();
    if (w) { try { w.postMessage({ id: id, input: input }); } catch (e) { w = null; } }
    if (!w) {
      setTimeout(function () {
        var r; try { r = window.OSPather.solve(input); } catch (e) { r = { ok: false, error: String(e) }; }
        r.id = id; onResult({ data: r });
      }, 20);
    }
  }
  // v2.3.3: phones can kill or freeze the solver worker; if a solve never answers, retry on a fresh worker, then on the main thread.
  function checkSolve() {
    if (!pendingSig || !pendingAt || Date.now() - pendingAt < 3000) return;
    if (!active()) { pendingSig = null; pendingAt = 0; return; }
    pendingTries++;
    dropWorker();
    pendingSig = null;
    if (pendingTries >= 2) workerBad = true;
    if (G.phase === 'idle') requestSolve(workerBad);
  }
  setInterval(checkSolve, 500);
  function reviveSolver() {
    // back from a frozen tab: the worker may be gone and the overlay canvas may have lost its pixels
    drawnSig = null;
    failSig = null;
    if (pendingSig) {
      // an answer that was due while frozen may never arrive: retry now on a fresh worker
      if (pendingAt && Date.now() - pendingAt >= 3000) { pendingTries = 0; pendingAt = Date.now() - 3000; checkSolve(); return; }
    } else {
      dropWorker();
      if (active() && G.phase === 'idle' && P.enabled && (!cur || cur.sig !== signature())) requestSolve();
      else if (cur && P.enabled) { try { draw(); } catch (e) { } }
    }
    updateInfo();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(reviveSolver, 100); });
  window.addEventListener('pageshow', function () { setTimeout(reviveSolver, 100); });
  window.addEventListener('focus', function () { setTimeout(reviveSolver, 100); });
  document.addEventListener('resume', function () { setTimeout(reviveSolver, 100); });
  function onResult(e) {
    var r = e.data;
    if (r.id !== reqId) return;
    pendingAt = 0; pendingTries = 0;
    var sig = pendingSig; pendingSig = null;
    if (!active()) { cur = null; return; }
    if (G.phase !== 'idle') { lateResult = { r: r, sig: sig }; return; } // apply once the board settles
    if (signature() !== sig) { return; } // board changed while solving: loop will re-solve
    if (r.error) { lastMsg = 'Solver error'; console.warn(r.error); cur = null; failSig = sig; updateInfo(); return; }
    if (!r.ok) { lastMsg = 'No combo found'; cur = null; failSig = sig; updateInfo(); return; }
    r.sig = sig; r.opts = lastInput.opts; r.worker = !!worker;
    cur = r; lastMsg = '';
    window.OrbSirens.lastPath = r;
    draw(); updateInfo(); $('#pReplay').disabled = false;
  }

  // ------------------------------------------------------------ drawing
  function hexToHsl(hex) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    }
    return [h, s * 100, l * 100];
  }
  function sizeOverlay() {
    var w = board.width, h = board.height;
    if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
    ov.style.height = board.style.height;
    return board.width / (window.devicePixelRatio || 1) / G.cols;
  }
  function clearOverlay() { sizeOverlay(); octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, ov.width, ov.height); drawnSig = null; }
  function jit(i) { var a = [0, 1, -1, 0.5, -0.5][i % 5]; return a; }
  function pointsOf(r, cell) {
    var pts = [[r.start[1], r.start[0]]].concat(r.moves.map(function (m) { return [m[1], m[0]]; }));
    return pts.map(function (p, i) { var j = i === 0 || i === pts.length - 1 ? 0 : jit(i) * cell * 0.07; return { x: (p[0] + 0.5) * cell + j, y: (p[1] + 0.5) * cell - j, cx: (p[0] + 0.5) * cell, cy: (p[1] + 0.5) * cell }; });
  }
  // --- progress of the player's own drag along the suggested path ---
  function pathCells(r) { return [r.start].concat(r.moves); }
  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }
  function traceInfo() {
    if (!cur || G.phase !== 'dragging' || !P.traceProgress) return null;
    var tr = G.dragPath || []; if (!tr.length) return null;
    var path = pathCells(cur), idx = 0, dev = false;
    if (!same(tr[0], path[0])) dev = true;
    else for (var i = 1; i < tr.length; i++) {
      var c = tr[i];
      if (!dev) {
        if (idx + 1 < path.length && same(c, path[idx + 1])) idx++;
        else if (idx > 0 && same(c, path[idx - 1])) idx--;   // stepped back
        else if (same(c, path[idx])) { }
        else dev = true;
      } else {
        // deviated: rejoin if we touch the path again (nearest occurrence ahead, else any)
        for (var j = idx + 1; j < path.length; j++) if (same(c, path[j])) { idx = j; dev = false; break; }
        if (dev) for (var j2 = 0; j2 <= idx; j2++) if (same(c, path[j2])) { idx = j2; dev = false; break; }
      }
    }
    return { idx: idx, dev: dev, here: tr[tr.length - 1], steps: tr.length - 1, total: path.length - 1 };
  }
  function traceKey() { var t = traceInfo(); return t ? (t.idx + '|' + (t.dev ? 1 : 0) + '|' + t.here.join(',')) : 'none'; }

  function draw(progress) {
    var cell = sizeOverlay(), dpr = window.devicePixelRatio || 1;
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, ov.width, ov.height);
    if (!P.enabled || !cur || !active()) { drawnSig = null; return; }
    var pts = pointsOf(cur, cell), n = pts.length - 1, hsl = hexToHsl(P.color);
    var lw = Math.max(3, cell * 0.13);
    function col(t, a) { return 'hsla(' + ((hsl[0] + 140 * t) % 360).toFixed(0) + ',' + Math.max(60, hsl[1]).toFixed(0) + '%,' + Math.min(62, Math.max(48, hsl[2])).toFixed(0) + '%,' + a + ')'; }
    var full = progress == null, upto = full ? n : progress * n; // fractional segment progress
    var baseA = P.opacity, dimA = full ? baseA : baseA * 0.28;
    var trace = full ? traceInfo() : null;
    function traced(i) { return trace && !trace.dev && i <= trace.idx; }
    function isNext(i) { return trace && !trace.dev && i === trace.idx + 1; }
    octx.lineCap = 'round'; octx.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 1; i <= n; i++) {
        var a = pts[i - 1], b = pts[i], t = i / n;
        var seg = full ? 1 : Math.max(0, Math.min(1, upto - (i - 1)));
        var alpha = pass === 0 ? dimA : baseA;
        if (pass === 1 && seg <= 0) continue;
        if (pass === 1 && traced(i)) alpha = baseA * 0.4;
        var ex = pass === 1 ? a.x + (b.x - a.x) * seg : b.x, ey = pass === 1 ? a.y + (b.y - a.y) * seg : b.y;
        octx.beginPath(); octx.moveTo(a.x, a.y); octx.lineTo(ex, ey);
        if (pass === 0) { octx.strokeStyle = 'rgba(0,0,0,' + (0.5 * dimA) + ')'; octx.lineWidth = lw + 3; octx.stroke(); }
        octx.strokeStyle = col(t, alpha); octx.lineWidth = lw; octx.stroke();
        if (pass === 1 && isNext(i)) {
          octx.save(); octx.shadowColor = '#fff'; octx.shadowBlur = cell * 0.25;
          octx.strokeStyle = 'rgba(255,255,255,' + Math.min(1, baseA + 0.1) + ')'; octx.lineWidth = lw * 0.45; octx.stroke(); octx.restore();
        }
      }
    }
    // arrowheads
    for (var k = 1; k <= n; k++) {
      var p = pts[k - 1], q = pts[k]; if (!full && k - 1 >= upto) break;
      var ang = Math.atan2(q.y - p.y, q.x - p.x), mx = p.x + (q.x - p.x) * 0.62, my = p.y + (q.y - p.y) * 0.62, s = cell * 0.13;
      octx.save(); octx.translate(mx, my); octx.rotate(ang);
      octx.beginPath(); octx.moveTo(s, 0); octx.lineTo(-s * 0.8, -s * 0.9); octx.lineTo(-s * 0.8, s * 0.9); octx.closePath();
      octx.fillStyle = 'rgba(255,255,255,' + baseA + ')'; octx.strokeStyle = 'rgba(0,0,0,' + (0.6 * baseA) + ')'; octx.lineWidth = 1.2; octx.fill(); octx.stroke(); octx.restore();
    }
    // step numbers
    if (P.numbers) {
      octx.font = 'bold ' + Math.round(cell * 0.2) + 'px sans-serif'; octx.textAlign = 'center'; octx.textBaseline = 'middle';
      for (var m = 1; m < n; m++) {
        if (!full && m > upto) break;
        var c = pts[m], rr = cell * 0.13;
        octx.beginPath(); octx.arc(c.x, c.y, rr, 0, 6.2832); octx.fillStyle = 'rgba(20,10,40,' + (0.8 * baseA) + ')'; octx.fill();
        octx.lineWidth = 1.5; octx.strokeStyle = col(m / n, baseA); octx.stroke();
        octx.fillStyle = '#fff'; octx.fillText(String(m), c.x, c.y + 0.5);
      }
    }
    // start marker
    var s0 = pts[0];
    octx.beginPath(); octx.arc(s0.cx, s0.cy, cell * 0.4, 0, 6.2832); octx.lineWidth = Math.max(3, cell * 0.07); octx.strokeStyle = 'rgba(80,255,120,' + baseA + ')'; octx.setLineDash([cell * 0.12, cell * 0.08]); octx.stroke(); octx.setLineDash([]);
    octx.fillStyle = 'rgba(30,140,60,' + baseA + ')'; octx.beginPath(); octx.arc(s0.cx - cell * 0.28, s0.cy - cell * 0.28, cell * 0.12, 0, 6.2832); octx.fill();
    octx.fillStyle = '#fff'; octx.font = 'bold ' + Math.round(cell * 0.16) + 'px sans-serif'; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.fillText('S', s0.cx - cell * 0.28, s0.cy - cell * 0.28 + 0.5);
    // end marker
    var e0 = pts[n];
    octx.beginPath(); octx.arc(e0.cx, e0.cy, cell * 0.36, 0, 6.2832); octx.lineWidth = Math.max(3, cell * 0.07); octx.strokeStyle = 'rgba(255,80,110,' + baseA + ')'; octx.stroke();
    octx.fillStyle = 'rgba(200,30,70,' + baseA + ')'; octx.beginPath(); octx.arc(e0.cx + cell * 0.28, e0.cy - cell * 0.28, cell * 0.12, 0, 6.2832); octx.fill();
    octx.fillStyle = '#fff'; octx.fillText('E', e0.cx + cell * 0.28, e0.cy - cell * 0.28 + 0.5);
    // player progress / deviation marker
    if (trace && (trace.steps > 0 || trace.dev)) {
      var hx = (trace.here[1] + 0.5) * cell, hy = (trace.here[0] + 0.5) * cell;
      if (trace.dev) {
        octx.beginPath(); octx.arc(hx, hy, cell * 0.45, 0, 6.2832);
        octx.lineWidth = Math.max(3, cell * 0.07); octx.strokeStyle = 'rgba(255,140,40,0.95)'; octx.stroke();
        var bx = hx + cell * 0.3, by = hy + cell * 0.3, br = cell * 0.15;
        octx.beginPath(); octx.arc(bx, by, br, 0, 6.2832); octx.fillStyle = 'rgba(230,90,10,0.95)'; octx.fill();
        octx.strokeStyle = '#fff'; octx.lineWidth = Math.max(2, cell * 0.045);
        octx.beginPath(); octx.moveTo(bx - br * 0.45, by - br * 0.45); octx.lineTo(bx + br * 0.45, by + br * 0.45);
        octx.moveTo(bx + br * 0.45, by - br * 0.45); octx.lineTo(bx - br * 0.45, by + br * 0.45); octx.stroke();
      } else {
        octx.beginPath(); octx.arc(hx, hy, cell * 0.46, 0, 6.2832);
        octx.lineWidth = Math.max(3, cell * 0.08); octx.strokeStyle = 'rgba(255,255,255,0.95)'; octx.stroke();
      }
    }
    // replay ghost orb
    if (!full) {
      var si = Math.min(n - 1, Math.floor(upto)), f = upto - si, A = pts[si], B2 = pts[Math.min(n, si + 1)];
      var gx = A.x + (B2.x - A.x) * f, gy = A.y + (B2.y - A.y) * f;
      var col0 = D.EL[E[cur.startType]].color;
      octx.beginPath(); octx.arc(gx, gy, cell * 0.36, 0, 6.2832); octx.fillStyle = col0; octx.globalAlpha = 0.9; octx.fill(); octx.globalAlpha = 1;
      octx.lineWidth = 3; octx.strokeStyle = '#fff'; octx.stroke();
    }
    // on-board result pill
    if (P.showResult) {
      var txt = cur.combos + ' combo' + (cur.combos === 1 ? '' : 's') + (cur.chain >= 2 ? '  ·  Chain ×' + cur.chain : '') + (cur.dmg ? '  ·  ~' + fmt(cur.dmg) + ' dmg' : '') + '  ·  ' + cur.len + ' moves';
      if (trace) txt = (trace.dev ? 'Off path · ' : 'Step ' + trace.idx + '/' + n + ' · ') + txt;
      octx.font = 'bold ' + Math.round(cell * 0.2) + 'px sans-serif'; octx.textAlign = 'center'; octx.textBaseline = 'middle';
      var tw = octx.measureText(txt).width + cell * 0.4, th = cell * 0.36, px = cell * G.cols / 2 - tw / 2, py = cell * G.rows - th - 4;
      octx.fillStyle = 'rgba(10,0,25,0.78)'; octx.beginPath();
      if (octx.roundRect) octx.roundRect(px, py, tw, th, th / 2); else octx.rect(px, py, tw, th);
      octx.fill(); octx.fillStyle = '#fff'; octx.fillText(txt, px + tw / 2, py + th / 2 + 1);
    }
    drawnSig = cur.sig;
  }

  function updateInfo() {
    try { updateInfoBody(); } catch (e) {
      window.__osErrors = window.__osErrors || []; window.__osErrors.push('updateInfo: ' + e.message);
      var el = $('#pInfo');
      if (el) el.textContent = !P.enabled ? 'Overlay is off. Press Solve to show a path.' : (cur ? (cur.combos + ' combos · ' + cur.len + ' moves') : (lastMsg || 'Waiting for the board…'));
    }
  }
  function updateInfoBody() {
    var el = $('#pInfo'), h = '';
    if (!P.enabled) h = 'Overlay is off. Turn Pather ON or press Solve.';
    else if (!active()) h = 'Start a battle to see the suggested path.';
    else if (cur) {
      var parts = [];
      E.forEach(function (e, i) { if (cur.orbs[i]) parts.push('<span style="color:' + D.EL[e].color + '">●</span>' + cur.orbs[i]); });
      var t = cur.len / (P.speed || 6);
      var tg = window.OSPather && cur.pats ? window.OSPather.patTags(cur.pats, cur.chain) : '';
      h = (P.showResult ? '<b>' + cur.combos + ' combos</b> · ' + parts.join(' ') + (tg ? ' · <span class="ptags">' + tg + '</span>' : '') + (cur.xc ? ' · <b>+' + cur.xc + ' Combo+</b>' : '') + (cur.fx && (cur.fx.enh || cur.fx.blast || cur.fx.chg || cur.fx.wild) ? ' · <span class="ptags">' + (cur.fx.enh ? '✦' + cur.fx.enh + ' ' : '') + (cur.fx.blast ? '💥' + cur.fx.blast + ' ' : '') + (cur.fx.chg ? '⏩' + cur.fx.chg + ' ' : '') + (cur.fx.wild ? '◈' + cur.fx.wild : '') + '</span>' : '') + (cur.dmg ? ' · ~' + fmt(cur.dmg) + ' dmg' : '') + (cur.heal ? ' · ~' + fmt(cur.heal) + ' heal' : '') + '<br>' : '') +
        cur.len + ' moves (≈' + t.toFixed(1) + 's of ' + G.moveTime().toFixed(1) + 's) · solved in ' + Math.round(cur.ms) + ' ms' + (cur.worker ? ' (worker)' : '');
    } else h = lastMsg || (P.auto ? 'Waiting for the board…' : 'Press Solve to find a path.');
    el.innerHTML = h;
  }

  // ------------------------------------------------------------ replay
  var replayRaf = 0;
  function startReplay() {
    if (!cur || !active() || G.phase !== 'idle') return;
    var dur = Math.max(900, cur.len * 170), t0 = performance.now();
    cancelAnimationFrame(replayRaf);
    replay = true;
    (function step(now) {
      if (!replay || !cur) { replay = null; G.pather.replayP = null; if (cur && P.enabled) draw(); return; }
      if (G.phase !== 'idle') { replay = null; G.pather.replayP = null; if (P.enabled) draw(); return; }
      var p = (now - t0) / dur;
      if (p >= 1) { replay = null; G.pather.replayP = null; draw(); return; }
      G.pather.replayP = p; draw(p); replayRaf = requestAnimationFrame(step);
    })(t0);
  }

  // ------------------------------------------------------------ loop

  // v2.3.4: keep the button label and status line in agreement, and free a battle whose phase got stuck.
  function syncLabels() {
    var btn = $('#pToggle'), want = 'Pather: ' + (P.enabled ? 'ON' : 'OFF');
    if (btn && btn.classList.contains('ghost') === !!P.enabled) { btn.classList.toggle('ghost', !P.enabled); btn.setAttribute('aria-pressed', !!P.enabled); updateInfo(); }
    var info = $('#pInfo');
    if (info && P.enabled && /^Overlay is off/.test(info.textContent)) updateInfo();
    if (info && !P.enabled && !/^Overlay is off/.test(info.textContent)) updateInfo();
  }
  var stuckKey = null, stuckAt = 0;
  function unstickPhase() {
    if (!active()) { stuckKey = null; return; }
    var ph = G.phase;
    if (ph === 'idle' || ph === 'dragging') { stuckKey = null; return; }
    var key = ph + '|' + G.battle.id + '|' + G.battle.turn + '|' + G.battle.wave + '|' + flat().join('');
    if (key !== stuckKey) { stuckKey = key; stuckAt = Date.now(); return; }
    if (Date.now() - stuckAt > 8000 && window.OSCore) { window.OSCore.phase = 'idle'; stuckKey = null; }
  }
  var dragPainted = null;     // last painted trace state
  setInterval(function () {
    try { patherTick(); } catch (e) { if (!tickErr) { tickErr = 1; console.error('pather', e); } }
  }, 50);
  var tickErr = 0;
  function patherTick() {
    syncLabels();
    unstickPhase();
    if (!active()) {
      // battle over / not started: the start screen covers the board anyway
      if (cur || pendingSig || drawnSig) { replay = null; cur = null; pendingSig = null; dragPainted = null; clearOverlay(); updateInfo(); }
      return;
    }
    var ph = G.phase;
    if (ph === 'dragging') {
      if (replay) replay = null;
      if (P.enabled && P.hideWhileDrag) { if (drawnSig) clearOverlay(); return; }
      if (cur && P.enabled) {
        var tk = 'drag|' + traceKey();
        if (tk !== dragPainted || drawnSig !== cur.sig) { draw(); dragPainted = tk; }
      }
      return; // keep the current solution on screen while the player traces it
    }
    if (ph !== 'idle') {
      // resolving / skill: board is changing, keep the old path until the board settles
      if (replay) replay = null;
      var wasDrag = !!dragPainted; dragPainted = null;
      if (cur && P.enabled && (drawnSig !== cur.sig || (wasDrag && P.hideWhileDrag))) draw();
      return;
    }
    // idle = board settled
    var sig = signature();
    if (lateResult) { var lr = lateResult; lateResult = null; if (lr.sig === sig) { pendingSig = lr.sig; onResult({ data: lr.r }); } }

    if (cur && cur.sig !== sig) {
      // stale solution from the previous board: show it until the new one arrives (no blank gap)
      if (pendingSig !== sig && failSig !== sig && P.enabled && P.auto) requestSolve();
      else if (pendingSig !== sig && failSig !== sig && !P.auto) { cur = null; clearOverlay(); updateInfo(); }
      else if (pendingSig !== sig && failSig === sig) { cur = null; clearOverlay(); updateInfo(); }
    } else if (!cur && pendingSig !== sig && failSig !== sig) {
      if (P.enabled && P.auto) requestSolve();
    }
    if (cur && P.enabled && !replay && (drawnSig !== cur.sig)) { dragPainted = null; draw(); }
    if (cur && !P.enabled && drawnSig) clearOverlay();
    dragPainted = null;
  }
  window.addEventListener('resize', function () { if (cur && !replay) setTimeout(draw, 60); });

  function invalidate() { failSig = null; cur = null; pendingSig = null; reqId++; clearOverlay(); updateInfo(); }

  // ------------------------------------------------------------ wiring
  bar.addEventListener('input', function (e) { handleChange(e); });
  bar.addEventListener('change', function (e) { handleChange(e); });
  function handleChange(e) {
    var el = e.target, k = el.dataset && el.dataset.k; if (!k) return;
    var v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? parseFloat(el.value) : el.value;
    if (P[k] === v) return;
    P[k] = v; saveP();
    var rv = $('#pp_' + k + '_v'); if (rv) rv.textContent = v;
    $('#pToggle span').textContent = 'Path'; $('#pToggle').setAttribute('aria-pressed', !!P.enabled); $('#pToggle').classList.toggle('ghost', !P.enabled);
    var style = k === 'color' || k === 'opacity' || k === 'numbers' || k === 'showResult' || k === 'enabled' || k === 'hideWhileDrag' || k === 'traceProgress' || k.indexOf('auto') === 0;
    if (style && cur) { draw(); updateInfo(); }
    else if (!style) { invalidate(); }
    else updateInfo();
  }
  $('#pToggle').onclick = function () { P.enabled = !P.enabled; saveP(); syncControls(); if (P.enabled) { failSig = null; if (cur) draw(); else if (active() && G.phase === 'idle') requestSolve(); } else clearOverlay(); updateInfo(); };
  $('#pSolve').onclick = function () { if (!active()) { lastMsg = 'Start a battle first.'; updateInfo(); return; } if (G.phase !== 'idle' && G.phase !== 'dragging') { unstickPhase(); if (G.phase !== 'idle' && Date.now() - stuckAt > 1500 && window.OSCore) OSCore.phase = 'idle'; } if (G.phase !== 'idle') return; if (!P.enabled) { P.enabled = true; saveP(); syncControls(); } failSig = null; cur = null; pendingSig = null; requestSolve(workerBad); };
  $('#pReplay').onclick = startReplay;
  $('#pPatterns').onclick = function () { if (window.OrbSirens.patternGuide) window.OrbSirens.patternGuide(); };
  $('#pGear').onclick = function () { P.open = !P.open; saveP(); $('#pPanel').classList.toggle('hidden', !P.open); };
  window.__osErrors = window.__osErrors || [];
  window.addEventListener('error', function (e) { window.__osErrors.push(String(e.message || e.error)); if (window.__osErrors.length > 20) window.__osErrors.shift(); });
  window.addEventListener('unhandledrejection', function (e) { window.__osErrors.push('promise: ' + String(e.reason)); if (window.__osErrors.length > 20) window.__osErrors.shift(); });
  function debugInfo() {
    var b = G.battle, ls = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/pather/i.test(k)) ls[k] = localStorage.getItem(k); } } catch (e) { }
    var svg = document.querySelector('#pathSvg');
    return {
      version: window.OSCore && OSCore.VERSION, label: 'v' + (window.OSCore && OSCore.VERSION),
      ua: navigator.userAgent,
      pather: JSON.parse(JSON.stringify(P)), patherStorage: ls,
      toggle: ($('#pToggle') || {}).textContent, info: ($('#pInfo') || {}).textContent,
      result: cur ? { combos: cur.combos, len: cur.len, sig: cur.sig } : null, busy: !!pendingSig, failSig: failSig, workerBad: workerBad,
      phase: G.phase, active: active(),
      battle: b ? { mode: b.mode, floor: b.floor, over: b.over, turn: b.turn, wave: b.wave, leaders: !!b.leaders, timeBonus: b.timeBonus } : null,
      moveTime: (function () { try { return G.moveTime(); } catch (e) { return 'ERR ' + e.message; } })(),
      svg: svg ? { display: svg.style.display, children: svg.childNodes.length } : null,
      errors: window.__osErrors
    };
  }
  function copyDebug() {
    var txt = JSON.stringify(debugInfo(), null, 1);
    function fallback() { window.prompt('Copy this debug info:', txt); }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { alert('Debug info copied. Paste it to report the bug.'); }, fallback); else fallback(); } catch (e) { fallback(); }
  }
  if ($('#pDebug')) $('#pDebug').onclick = copyDebug;
  window.OrbSirensDebug = debugInfo;
  $('#pReset').onclick = function () { for (var k in DEFAULTS) P[k] = DEFAULTS[k]; saveP(); syncControls(); invalidate(); };

  syncControls();
  window.OrbSirens.pather = { settings: P, solveNow: function () { cur = null; pendingSig = null; requestSolve(); }, get result() { return cur; }, get freshResult() { try { return cur && active() && cur.sig === signature() ? cur : null; } catch (e) { return cur && active() ? cur : null; } }, get busy() { return !!pendingSig; }, saveSettings: saveP, replay: startReplay, effMaxLen: effMaxLen };
})();
