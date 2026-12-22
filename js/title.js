/* Orb Sirens v3.0 - title screen with real preloading, and the first-battle coach for brand-new saves. */
(function () {
  'use strict';
  var C = window.OSCore, D = window.OS_DATA, ART = window.OS_ART, AU = window.OSAudio, G = window.OrbSirens;
  var $ = function (s) { return document.querySelector(s); };
  var KEY = 'orbSirens.skipTitle', el = $('#title');
  function skip() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  window.OSTitle = { get skip() { return skip(); }, set skip(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { } }, get open() { return !!(el && el.isConnected && !el.classList.contains('out')); } };

  function urls() {
    var S = C.S, r = D.REALMS[Math.min(D.REALMS.length - 1, Math.floor((S.floor - 1) / 5))], out = [r.bg, D.BOSSES[r.boss].art], h = C.helperNow();
    C.team().concat([h && h.id]).forEach(function (id) { if (id) { out.push(ART.heroImgSrc(C.HERO[id]), ART.heroBgSrc(C.HERO[id])); } });
    r.pool.forEach(function (k) { out.push('assets/enemies/cut/' + k + '.webp?v=' + C.VERSION); });
    return out.filter(Boolean);
  }
  function preload(cb) {
    var list = urls(), n = 0, all = list.length + 1, done = false, bar = $('#ttBar');
    function step() { n++; if (bar) bar.style.transform = 'scaleX(' + Math.min(1, n / all) + ')'; if (n >= all) fin(); }
    function fin() { if (!done) { done = true; cb(); } }
    list.forEach(function (u) { var i = new Image(); i.onload = i.onerror = step; i.src = u; });
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('20px Anton'), document.fonts.load('700 14px "DM Sans"')]).then(step, step); else step();
    setTimeout(fin, 7000); // never hold a player on a slow connection
  }
  function boot() {
    var S = C.S, fresh = !S.stats.battles && !S.highest;
    if (skip()) { el.remove(); coach(); return; }
    var cast = ['nereia', 'solaria', 'vespera'];
    if (!fresh) { var own = Object.keys(S.roster).sort(function (a, b) { return C.power(b) - C.power(a); }), t = C.team().filter(Boolean); cast = t.concat(own.filter(function (x) { return t.indexOf(x) < 0; })).slice(0, 3); cast = [cast[1], cast[0], cast[2]].filter(Boolean); }
    $('#ttCast').className = 'n' + cast.length;
    $('#ttCast').innerHTML = cast.map(function (id) { return '<img src="' + ART.heroImgSrc(C.HERO[id]) + '" alt="' + C.HERO[id].name + '">'; }).join('');
    if (window.OSScene && window.OSScene.ok) { try { var box = document.createElement('div'); box.id = 'ttGl'; el.insertBefore(box, el.firstChild); scn = window.OSScene.mount(box, { figs: cast.map(function (id, i) { return { hero: id, i: i, z: i === (cast.length > 1 ? 1 : 0) ? 2 : 1, dim: i === (cast.length > 1 ? 1 : 0) ? 0 : 0.28 }; }), bg: 'assets/bg/onsen.jpg', el: 'heal', dim: 1, vig: 0.5, rays: 0.8, frame: function (W, H, g) { var c = g.f.z === 2, k = Math.min(H * (c ? 0.90 : 0.78), W * (c ? 1.62 : 1.38)) / 790, sp = Math.min(W * 0.30, H * 0.27); return { x: W / 2 + (c ? 0 : (g.f.i === 0 ? -1 : 1) * sp), y: H * (c ? 1.05 : 1.0), k: k }; } }); el.classList.add('gl'); } catch (e) { scn = null; } }
    $('#ttVer').textContent = 'v' + C.VERSION;
    var scn = scn || null;
    preload(function () {
      if (!el.isConnected) return;
      el.classList.add('ready');
      var b = $('#ttGo'); b.disabled = false; b.textContent = fresh ? 'Begin' : 'Continue';
      $('#ttSave').textContent = fresh ? '' : 'Floor ' + S.highest + ' of ' + C.MAX_REALM + ' cleared, ' + Object.keys(S.roster).length + ' of ' + D.HEROES.length + ' heroines' + (S.rebirths ? ', Rebirth ' + S.rebirths : '');
      try { b.focus({ preventScroll: true }); } catch (e) { }
    });
    function go() {
      if ($('#ttGo').disabled || el.classList.contains('out')) return;
      AU.unlock(); C.sfx('reveal', 4); C.renderTop();
      el.classList.add('out'); if (scn) scn.play('cheer'); setTimeout(function () { if (scn) scn.destroy(); el.remove(); coach(); }, 620);
    }
    el.addEventListener('click', function (e) { if (e.target.closest('#ttMusic')) return; go(); });
    window.addEventListener('keydown', function k(e) { if (!el.isConnected) { window.removeEventListener('keydown', k, true); return; } if (e.key === 'Tab') return; e.stopPropagation(); if (e.key === 'Enter' || e.key === ' ') { if (e.target.id === 'ttMusic') return; e.preventDefault(); go(); } }, true);
    var m = $('#ttMusic'); function lab() { m.textContent = 'Music ' + (AU.opts.bgm ? 'on' : 'off'); m.setAttribute('aria-pressed', AU.opts.bgm); }
    lab(); m.onclick = function (e) { e.stopPropagation(); AU.unlock(); AU.set('bgm', !AU.opts.bgm); lab(); C.renderTop(); };
  }

  // ================================================================ coach: four short prompts, never blocks input
  var STEPS = [
    { at: '#startBtn', below: true, when: function () { return !C.B; }, text: '<b>Your first fight.</b> Three heroines are with you, and a stronger friend is lending hers as a helper.', done: function () { return !!C.B; } },
    { at: '#board', when: function () { return C.B && C.phase === 'idle' && G.pather && G.pather.result; }, hand: true, text: '<b>Hold an orb and drag it.</b> It swaps places with everything it passes. Follow the path from S to E, then let go.', done: function () { return C.B && C.B.turn > 0 || (C.phase === 'resolving'); } },
    { at: '#teamRow', when: function () { return C.B && C.B.turn > 0 && C.phase === 'idle' && !modalOpen(); }, text: '<b>Colors choose who attacks.</b> Red orbs power fire heroines, blue power water. Every extra match raises everyone\'s damage.', ok: true },
    { at: '#enemies', when: function () { return C.B && C.B.turn > 0 && C.phase === 'idle' && !modalOpen(); }, text: '<b>The number by an enemy is its countdown.</b> At zero it does what the tag under its health bar says. Tap an enemy to target it.', ok: true },
    { at: '#tabs [data-view="summon"]', when: function () { return C.S.highest >= 1 && !modalOpen() && !(C.B && !C.B.over); }, text: '<b>You have enough gems to summon.</b> New heroines join your team from the Heroines tab.', ok: true, done: function () { return C.currentView === 'summon'; } }
  ];
  function modalOpen() { return !$('#modal').classList.contains('hidden'); }
  function coach() {
    var S = C.S; if (!S || S.tut >= STEPS.length) return;
    var box = document.createElement('div'); box.id = 'coach'; box.setAttribute('role', 'status'); document.body.appendChild(box);
    var ring = document.createElement('div'); ring.id = 'coachRing'; document.body.appendChild(ring);
    var hand = document.createElement('div'); hand.id = 'coachHand'; document.body.appendChild(hand);
    var on = -1, handT0 = 0, tm;
    function end() { clearInterval(tm); box.remove(); ring.remove(); hand.remove(); }
    function next() { C.S.tut++; on = -1; box.className = ring.className = hand.className = ''; C.save(); if (C.S.tut >= STEPS.length) end(); }
    function place(st) {
      var t = $(st.at); if (!t) return; var b = t.getBoundingClientRect(), v = b.width > 0 && C.currentView === 'battle' || /tabs/.test(st.at);
      box.classList.toggle('on', !!v); ring.classList.toggle('on', !!v && !st.hand);
      ring.style.cssText = 'left:' + (b.left - 5) + 'px;top:' + (b.top - 5) + 'px;width:' + (b.width + 10) + 'px;height:' + (b.height + 10) + 'px';
      var bw = box.offsetWidth, bh = box.offsetHeight, under = st.below && b.bottom + bh + 24 < innerHeight, x = Math.max(10, Math.min(innerWidth - bw - 10, b.left + b.width / 2 - bw / 2)), y = under ? b.bottom + 14 : b.top - bh - 14; if (y < 54) y = b.bottom + bh + 24 < innerHeight ? b.bottom + 14 : 54;
      if (innerHeight < 520 && /board|startBtn/.test(st.at)) { x = 70; y = innerHeight / 2 - bh / 2; } // landscape phone: sit over the stage, not the board
      box.style.left = x + 'px'; box.style.top = y + 'px';
    }
    function moveHand(st) {
      var r = G.pather && G.pather.result; if (!st.hand || !r || C.phase !== 'idle') { hand.className = ''; return; }
      var cells = [r.start].concat(r.moves), T = cells.length * 230 + 900, t = (performance.now() - handT0) % T, f = Math.min(cells.length - 1, Math.max(0, (t - 400) / 230)), i = Math.floor(f), a = cells[i], c = cells[Math.min(cells.length - 1, i + 1)], u = f - i, p = C.cellClient(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u);
      hand.className = 'on'; hand.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    }
    tm = setInterval(function () {
      var i = C.S.tut, st = STEPS[i]; if (!st) return end();
      if (st.done && st.done()) return next();
      if (!st.when()) { box.classList.remove('on'); ring.classList.remove('on'); hand.className = ''; return; }
      if (on !== i) { on = i; handT0 = performance.now(); box.innerHTML = '<p>' + st.text + '</p><div>' + (st.ok ? '<button class="small" data-ok>Got it</button>' : '') + '<button class="small ghost" data-skip>Skip tips</button></div>'; var o = box.querySelector('[data-ok]'); if (o) o.onclick = next; box.querySelector('[data-skip]').onclick = function () { C.S.tut = 9; C.save(); end(); }; }
      place(st);
    }, 160);
    (function hf() { if (!box.isConnected) return; if (on >= 0) moveHand(STEPS[on]); requestAnimationFrame(hf); })();
  }
  boot();
  setTimeout(function () { if (window.OSScene) window.OSScene.warm(); }, 2500); // compile the showcase shaders while nothing is happening
})();
