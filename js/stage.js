/* Orb Sirens v3.0 - stage director: heroines on the battlefield, combo HUD, damage tallies, result staging, music cues.
   Purely presentational. It never writes game state, so a failure here cannot affect a battle or a save. */
window.OSStage = (function () {
  'use strict';
  var C = window.OSCore, D = window.OS_DATA, ART = window.OS_ART, AU = window.OSAudio, FX = window.OSFX;
  var $ = function (s) { return document.querySelector(s); };
  var party = $('#party'), hud = $('#comboHud'), tallyRow = $('#tallyRow'), arena = $('#arena'), bg = $('#stageBg');
  var actors = [], partyKey = '', bgKey = '', hudT = 0;
  function reduced() { return document.documentElement.dataset.vfx === 'reduced' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }

  // x and bottom in % of the arena, scale relative to arena height. Leader stands in front.
  var SPOTS = [[19, -7, 1.0, 6], [31, 2, 0.86, 5], [8, 2, 0.86, 4], [40, 9, 0.72, 3], [25, 12, 0.68, 2], [13.5, 12, 0.68, 1]];
  function heroIds(B) {
    if (B) return B.team.map(function (h) { return h ? h.id : null; });
    var h = C.helperNow(); return C.team().concat([h ? h.id : null]);
  }
  function renderParty(B) {
    var ids = heroIds(B), key = ids.map(function (id) { return id ? (C.HERO[id] && C.HERO[id].rig) || id : ''; }).join(',');
    if (key === partyKey) return;
    partyKey = key; actors = []; party.innerHTML = '';
    var spot = 0;
    ids.forEach(function (id, i) {
      if (!id) { actors[i] = null; return; }
      var s = SPOTS[spot++] || SPOTS[5], h = C.HERO[id], d = document.createElement('div');
      d.className = 'actor' + (i === 5 ? ' helper' : '') + (spot === 1 ? ' front' : '');
      d.style.cssText = '--x:' + s[0] + '%;--b:' + s[1] + '%;--k:' + s[2] + ';--z:' + s[3] + ';--d:' + (-spot * 0.83).toFixed(2) + 's;--c:' + D.EL[h.el].color;
      d.innerHTML = '<div class="a-move"><img src="' + ART.heroImgSrc(h) + '" alt="' + h.name + '" draggable="false"></div>';
      party.appendChild(d); actors[i] = d;
    });
  }
  function pulse(n, cls, ms) { if (!n) return; n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); clearTimeout(n['_' + cls]); n['_' + cls] = setTimeout(function () { n.classList.remove(cls); }, ms); }

  var GL = window.OSGL || { on: false }, lastAtk = 0;
  function attack(i, target) {
    lastAtk = i; if (GL.on) { hud.classList.add('sum'); hud.classList.remove('hot'); GL.attack(i, target); return actors[i] || null; }
    var a = actors[i]; if (!a) return null;
    hud.classList.add('sum'); hud.classList.remove('hot'); // clear centre stage for the hits
    pulse(a, 'strike', 460); pulse(arena, 'punch', 320);
    return a.querySelector('img');
  }
  function skill(i) { lastAtk = i; if (GL.on) GL.skill(i); else pulse(actors[i], 'cast', 1500); }
  function hit(i, kind, frac, el) { if (GL.on) GL.hit(i, kind, frac, el); }
  function foeAct(i) { if (GL.on) GL.foeAct(i); }
  function hurt(p, frac, el) { if (GL.on) GL.hurt(frac || 0.05, el); else actors.forEach(function (a) { if (a) pulse(a, 'hurt', 380); }); arena.classList.toggle('danger', p < 0.3); pulse($('#hpbar'), 'jolt', 360); }

  // ------------------------------------------------------------ combo HUD
  function showHud() { hud.classList.add('on'); clearTimeout(hudT); hudT = setTimeout(function () { hud.classList.remove('on', 'hot', 'sum'); }, 2600); }
  function combo(n, mult) {
    if (!hud) return;
    hud.classList.remove('sum'); if (n === 1) { hud.classList.remove('hot'); $('#chChain').textContent = ''; }
    $('#chN').textContent = n; $('#chL').textContent = n === 1 ? 'combo' : 'combos'; $('#chM').textContent = '×' + mult.toFixed(2);
    hud.dataset.t = n >= 10 ? 4 : n >= 7 ? 3 : n >= 4 ? 2 : 1;
    pulse($('#chN'), 'tick', 240); showHud();
  }
  function chain(n, m) { if (n < 2) return; $('#chChain').textContent = 'Pattern chain ×' + n + '  +' + Math.round((m - 1) * 100) + '%'; showHud(); }
  function fever(on) { hud.classList.toggle('hot', !!on); if (GL.on) GL.fever(on); }
  function total(dmg, n) {
    clearTally(700);
    if (!dmg) return;
    hud.classList.add('sum'); $('#chN').textContent = C.fmt(dmg); $('#chL').textContent = 'total damage'; $('#chM').textContent = ''; pulse($('#chN'), 'tick', 240); showHud();
  }

  // ------------------------------------------------------------ rolling per-heroine damage totals
  var shown = [0, 0, 0, 0, 0, 0], goal = [0, 0, 0, 0, 0, 0], rolling = false, tT = 0;
  for (var q = 0; q < 6; q++) tallyRow.insertAdjacentHTML('beforeend', '<b></b>');
  function roll() {
    var more = false;
    for (var i = 0; i < 6; i++) {
      var d = goal[i] - shown[i], n = tallyRow.children[i];
      if (Math.abs(d) > 0.5) { shown[i] += Math.abs(d) < Math.max(2, goal[i] * 0.012) ? d : d * 0.22; more = true; }
      var t = shown[i] > 0.5 ? C.fmt(shown[i]) : '';
      if (n.textContent !== t) n.textContent = t;
    }
    if (more) requestAnimationFrame(roll); else rolling = false;
  }
  function kick() { if (!rolling) { rolling = true; requestAnimationFrame(roll); } }
  function tally(arr) {
    clearTimeout(tT); var B = C.B; if (!B) return;
    arr.forEach(function (v, i) { if (v > goal[i]) pulse(tallyRow.children[i], 'tick', 200); goal[i] = v || 0; if (B.team[i]) tallyRow.children[i].style.setProperty('--c', D.EL[B.team[i].el].color); });
    tallyRow.className = 'on'; kick(); if (GL.on) GL.charge(arr);
  }
  function tallyOne(i, v) { goal[i] = v; kick(); pulse(tallyRow.children[i], 'boom', 420); }
  function clearTally(ms) { clearTimeout(tT); tT = setTimeout(function () { tallyRow.className = ''; if (GL.on) GL.discharge(); setTimeout(function () { if (!tallyRow.className) { shown = [0, 0, 0, 0, 0, 0]; goal = [0, 0, 0, 0, 0, 0]; kick(); } }, 260); }, ms || 0); }

  // ------------------------------------------------------------ per-render sync
  var lastSync = null; GL.resync = function () { if (lastSync) sync(C.B, lastSync[1], lastSync[2], lastSync[3]); };
  function sync(B, sel, realm, label) {
    var live = !!(B && !B.over), root = document.documentElement;
    root.classList.toggle('in-battle', live);
    if (!B) { arena.classList.remove('danger'); clearTally(0); hud.classList.remove('on', 'hot', 'sum'); } else if (B.max) arena.classList.toggle('danger', live && B.hp / B.max < 0.3);
    if (realm && realm.bg !== bgKey) { bgKey = realm.bg; bg.style.backgroundImage = 'url("' + new URL(realm.bg, location.href).href + '")'; }
    renderParty(B);
    lastSync = [B, sel, realm, label]; if (GL.on) GL.sync(B, heroIds(B), realm && realm.bg);
    party.classList.toggle('waiting', !B);
    var boss = live && B.enemies.some(function (e) { return e.boss && e.hp > 0; });
    if (AU.scene) AU.scene(boss ? 'boss' : live ? 'battle' : 'menu');
    var n = $('#nextFoe');
    if (!B) {
      var r = label && label.realm ? label.realm : realm, el = realm && realm.el ? realm.el : 'fire';
      n.innerHTML = '<small>' + (label && label.boss ? 'Boss floor' : 'Enemy territory') + '</small><b style="--c:' + D.EL[el].color + '">' + D.EL[el].name + '</b>' + advice(el);
      n.classList.remove('hidden');
    } else n.classList.add('hidden');
  }
  var STRONG = { fire: 'water', water: 'wood', wood: 'fire', light: 'dark', dark: 'light' };
  function advice(el) { var s = STRONG[el]; return s ? '<span>Weak to <i style="--c:' + D.EL[s].color + '"></i>' + D.EL[s].name + '</span>' : ''; }

  // pointer parallax on the backdrop and the line-up
  var px = 0, pxT = 0;
  if (window.matchMedia && matchMedia('(hover:hover)').matches) window.addEventListener('pointermove', function (e) {
    if (reduced() || C.currentView !== 'battle') return;
    px = (e.clientX / innerWidth - 0.5) * 2; if (pxT) return;
    pxT = requestAnimationFrame(function () { pxT = 0; arena.style.setProperty('--px', px.toFixed(3)); });
  }, { passive: true });

  // ------------------------------------------------------------ results
  function rank(B) {
    var hp = B.max ? B.hp / B.max : 0, par = B.waves.length * 2, s = (hp >= 0.75 ? 2 : hp >= 0.4 ? 1 : 0) + (B.turn <= par ? 2 : B.turn <= par * 2 ? 1 : 0) + (B.best >= 8 ? 2 : B.best >= 5 ? 1 : 0);
    return s >= 5 ? 'S' : s >= 4 ? 'A' : s >= 2 ? 'B' : 'C';
  }
  function countUp(n) {
    var m = /^([+]?)([\d.]+)([A-Za-z]*)(.*)$/.exec(n.textContent); if (!m || reduced() || +m[2] < 5) return;
    var to = +m[2], dec = (m[2].split('.')[1] || '').length, t0 = performance.now() + 260, txt = n.textContent;
    (function f(now) { if (!n.isConnected) return; var p = Math.max(0, Math.min(1, (now - t0) / 650)); if (p >= 1) { n.textContent = txt; return; } n.textContent = m[1] + (to * (1 - Math.pow(1 - p, 3))).toFixed(dec) + m[3] + m[4]; requestAnimationFrame(f); })(performance.now());
  }
  var vnLast = '';
  function scene(box, o) { try { return window.OSScene && window.OSScene.ok ? window.OSScene.mount(box, o) : null; } catch (e) { return null; } }
  function modal(card, B) {
    var vn = card.querySelector('.vn'), vp = vn && vn.querySelector('.vn-pic img.h-fg'), vm = vp && /heroes\/([\w-]+)\./.exec(vp.getAttribute('src'));
    if (vm && window.OSScene && window.OSScene.ok) {
      var vb = document.createElement('div'); vb.className = 'vn-gl'; vn.insertBefore(vb, vn.firstChild); var bgm = /url\(["']?([^"')]+)/.exec(vn.style.getPropertyValue('--bg')), vs = scene(vb, { figs: [{ hero: vm[1], h: 0.98, foot: 1.13 }], bg: bgm && bgm[1], mode: 'talk', el: C.HERO[vm[1]].el, dim: 0.9, enter: vnLast === vm[1] ? 0 : 1, interactive: true });
      if (vs) { vn.classList.add('gl'); if (vnLast === vm[1]) vs.play('tap'); } vnLast = vm[1];
    } else if (!vn) vnLast = '';
    var win = card.querySelector('.result.win'), lose = card.querySelector('.result.lose');
    document.getElementById('modal').classList.toggle('is-result', !!(win || lose));
    if (!win && !lose) return;
    card.classList.add('res', win ? 'res-win' : 'res-lose');
    var box = win || lose, ids = B ? B.team.filter(function (h) { return h && !h.helper; }) : [];
    var mvp = ids.sort(function (a, b) { return b.atk - a.atk; })[0], id = mvp ? mvp.id : C.team().filter(Boolean)[0];
    if (id) {
      var h = C.HERO[id], a = document.createElement('div'); a.className = 'res-art'; a.style.setProperty('--c', D.EL[h.el].color);
      a.innerHTML = '<i style="background-image:url(\'' + ART.heroBgSrc(h) + '\')"></i><img src="' + ART.heroImgSrc(h) + '" alt="' + h.name + '">' + (win && h.lines ? '<q>' + h.lines[0].replace(/</g, '&lt;') + '</q>' : '');
      card.insertBefore(a, card.firstChild);
      var rs = scene(a, { figs: [{ hero: h, h: innerWidth > 620 ? 1.16 : 1.9, foot: innerWidth > 620 ? 1.22 : 1.95 }], mode: 'result', stars: h.rarity, dim: win ? 1 : 0.4, interactive: true }); if (rs) { a.classList.add('gl'); if (win) setTimeout(function () { rs.play('cheer'); }, 260); else rs.figs[0].A.ko = 0.8; }
    }
    if (win && B && B.waves && B.max) {
      var st = document.createElement('div'); st.className = 'res-stats';
      st.innerHTML = '<div class="rk rk-' + rank(B) + '">' + rank(B) + '</div><dl><dt>Turns</dt><dd>' + Math.max(1, B.turn) + '</dd><dt>Best combo</dt><dd>' + B.best + '</dd><dt>HP left</dt><dd>' + Math.round(100 * Math.max(0, B.hp) / B.max) + '%</dd></dl>';
      var rw = box.querySelector('.rewards'); if (rw) box.insertBefore(st, rw);
    }
    Array.prototype.forEach.call(box.querySelectorAll('.rw'), function (n, i) { n.style.animationDelay = (0.25 + i * 0.07) + 's'; countUp(n); });
  }
  function view(v) { document.documentElement.dataset.view = v; if (v !== 'battle' && AU.scene) AU.scene(C.B && !C.B.over ? 'battle' : 'menu'); }
  document.documentElement.dataset.view = 'battle';

  return { get lastAtk() { return lastAtk; }, hit: hit, foeAct: foeAct, attack: attack, skill: skill, hurt: hurt, combo: combo, chain: chain, fever: fever, total: total, tally: tally, tallyOne: tallyOne, sync: sync, modal: modal, view: view, rank: rank, get actors() { return actors; } };
})();
OSCore.renderBattle();
