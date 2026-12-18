/* Orb Sirens v2.0 - Tower of Trials: 120 floors with per-floor modifiers and milestone rewards. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes;
  function S() { return C.S; }
  var TOP = 120;
  var MODS = {
    none: { name: 'No modifier', icon: '·', desc: 'A straight fight.' },
    noheal: { name: 'Drought', icon: '♥̸', desc: 'Heal orbs never fall.' },
    fast: { name: 'Blitz', icon: '⏱', desc: 'Move time is fixed at 3 seconds.' },
    elem: { name: 'Elemental Trial', icon: '◆', desc: 'Only {el} heroines deal damage.' },
    combo: { name: 'Combo Gate', icon: '✦', desc: 'Make {n}+ combos or deal no damage.' },
    jamrain: { name: 'Jammer Rain', icon: '▦', desc: 'Jammers fall from the sky.' },
    fragile: { name: 'Glass Team', icon: '💔', desc: 'Team HP halved.' },
    poison: { name: 'Toxic Floor', icon: '☠', desc: 'Starts with 6 poison orbs and poison falls.' }
  };
  var ORDER = ['none', 'noheal', 'combo', 'elem', 'fast', 'jamrain', 'fragile', 'poison'];
  function floorDef(n) {
    var R = M.rng(M.hash('tower:' + n)), boss = n % 10 === 0;
    var mod = n <= 3 ? 'none' : ORDER[1 + Math.floor(R() * (ORDER.length - 1))];
    if (n % 5 === 1 && n > 1) mod = 'none';
    var els = D.ATTR, el = els[Math.floor(R() * 5)], el2 = els[(els.indexOf(el) + 1 + Math.floor(R() * 4)) % 5];
    var mods = [mod];
    if (n > 60 && mod !== 'none' && R() < 0.4) { var m2 = ORDER[1 + Math.floor(R() * (ORDER.length - 1))]; if (m2 !== mod && !(m2 === 'fast' && mod === 'combo')) mods.push(m2); }
    return { n: n, f: 6 + Math.floor(n * 0.3), mods: mods, el: el, need: 4 + Math.min(4, Math.floor(n / 25)), enemyEl: el2, boss: boss };
  }
  function modText(d, k) { return MODS[k].desc.replace('{el}', D.EL[d.el].name).replace('{n}', d.need); }
  var MILESTONES = {};
  for (var i = 10; i <= TOP; i += 10) MILESTONES[i] = { gems: 40 + i * 2, gold: i };
  MILESTONES[50].hero = 'ayane'; MILESTONES[100].title = 'Tower Sovereign'; MILESTONES[120].gear = 4; MILESTONES[120].title = 'Skybreaker';
  MILESTONES[25] = { gems: 100 }; MILESTONES[75] = { gems: 200, gear: 3 };
  function claimable() { var t = S().tower; return Object.keys(MILESTONES).filter(function (k) { return +k <= t.best && !t.claimed[k]; }); }
  function claim(k) {
    var s = S(), m = MILESTONES[k], out = [];
    if (!m || s.tower.claimed[k] || +k > s.tower.best) return null;
    s.tower.claimed[k] = 1;
    if (m.gems) { s.gems += m.gems; out.push('+' + m.gems + ' ◆'); }
    if (m.gold) { var g = Math.round(C.scaleHp(6 + Math.floor(+k * 0.3)) * 20 * C.goldMult()); s.gold += g; out.push('+' + fmt(g) + ' ●'); }
    if (m.hero) out.push(M.giveHero(m.hero));
    if (m.gear) { var gg = C.makeGear(C.pick(['weapon', 'armor', 'charm']), m.gear); C.addGear(gg); out.push(gg.name); }
    if (m.title) M.giveTitle('tower' + k, m.title);
    C.save(); return out;
  }
  C.MODES.tower = {
    floorValue: function (n) { return floorDef(n).f; },
    canStart: function (n) { if (S().highest < 5) return 'Clear Realm floor 5 first.'; if (n > S().tower.best + 1) return 'Clear floor ' + (S().tower.best + 1) + ' first.'; if (n > TOP) return 'You conquered the Tower!'; return null; },
    makeWaves: function (n, f) {
      var d = floorDef(n), pool = D.POOLS[d.enemyEl], waves = [], R = M.rng(M.hash('tw' + n + ':' + Date.now()));
      var nw = d.boss ? 3 : 2;
      for (var w = 0; w < nw; w++) {
        var list = [];
        if (d.boss && w === nw - 1) {
          var bk = Object.keys(D.BOSSES)[(n / 10 - 1) % 5], bd = D.BOSSES[bk];
          list.push(C.mkEnemy(bd, f, { hp: 6.5, atk: 1.5 }, true));
        } else {
          var cnt = 1 + Math.floor(R() * 2) + (n > 40 ? 1 : 0);
          for (var i = 0; i < cnt; i++) list.push(C.mkEnemy(D.ENEMIES[pool[Math.floor(R() * pool.length)]], f, { hp: 0.95, atk: 0.95 }, false));
        }
        waves.push(list);
      }
      return { waves: waves, realm: M.realmFor(d.enemyEl, 'assets/bg/tower.jpg', 'Tower of Trials'), el: d.enemyEl };
    },
    label: function (n) {
      var d = floorDef(n);
      return { title: 'Tower · Floor ' + n + (d.boss ? ' <span class="bosstag">BOSS</span>' : ''), realm: M.realmFor(d.enemyEl, 'assets/bg/tower.jpg', 'Tower of Trials'), boss: d.boss,
        desc: d.mods.map(function (k) { return '<b>' + MODS[k].icon + ' ' + MODS[k].name + '</b>: ' + modText(d, k); }).join('<br>'), sub: 'Best floor ' + S().tower.best + '/' + TOP };
    },
    onStart: function (B) {
      B.tower = floorDef(B.floor);
      if (B.tower.mods.indexOf('fragile') >= 0) { B.max = Math.round(B.max / 2); B.hp = B.max; }
      if (B.tower.mods.indexOf('poison') >= 0) setTimeout(function () { if (C.B === B) C.placeOrbs(C.POI, 6); }, 50);
    },
    moveTime: function (t, B) { return B.tower && B.tower.mods.indexOf('fast') >= 0 ? 3 : t; },
    orbPool: function (B) {
      if (!B.tower) return null;
      var m = B.tower.mods, p = [0, 1, 2, 3, 4, 5];
      if (m.indexOf('noheal') >= 0) p = [0, 1, 2, 3, 4];
      if (m.indexOf('jamrain') >= 0) p = p.concat([C.JAM]);
      if (m.indexOf('poison') >= 0) p = p.concat([C.POI]);
      return p;
    },
    heroMult: function (h, n, combos, B) {
      var d = B.tower; if (!d) return 1;
      if (d.mods.indexOf('elem') >= 0 && h.el !== d.el) return 0;
      if (d.mods.indexOf('combo') >= 0 && n < d.need) { if (!B.__gateMsg || B.__gateMsg !== B.turn) { B.__gateMsg = B.turn; FX.banner($('#boardWrap'), '<b>Combo Gate</b><small>' + n + '/' + d.need + ' combos: no damage</small>', 'warn', 900); } return 0; }
      return 1;
    },
    waveExtra: function (B) { return !B.tower ? '' : ' · ' + B.tower.mods.map(function (k) { return MODS[k].icon; }).join(''); },
    victory: function (B) {
      var s = S(), n = B.floor, first = n > s.tower.best, lines = [];
      if (first) { s.tower.best = n; s.stats.towerBest = Math.max(s.stats.towerBest || 0, n); }
      C.track('tower', 1);
      var TM2 = C.modeMult('tower'), g = Math.round(60 * Math.pow(1.16, B.f - 1) * C.goldMult() * TM2); s.gold += g;
      lines.push(M.rw('gold', '+' + fmt(B.gold + g) + ' ●'));
      if (first) { var gm = Math.round((B.tower.boss ? 30 : 8) * TM2 * C.gemMult()); s.gems += gm; lines.push(M.rw('gems', '+' + gm + ' ◆ first clear')); }
      var el = B.tower.enemyEl, mat = Math.round((3 + Math.floor(n / 6)) * TM2 * (C.essMult ? C.essMult() : 1)); s.mats[el] += mat; lines.push(M.rw('mat', '+' + mat + ' ' + D.EL[el].name + ' Essence', D.EL[el].color));
      var ms = MILESTONES[n] && !s.tower.claimed[n] ? claim(n) : null;
      if (ms) lines.push(M.rw('gems', '🏆 Milestone ' + n + ': ' + ms.join(', ')));
      var next = Math.min(TOP, n + 1);
      M.resultModal({ B: B, win: true, banner: 'FLOOR CLEAR', title: 'Tower floor ' + n + ' conquered! ♡', lines: lines, xp: Math.round(20 * Math.pow(1.14, B.f - 1)), bond: 1,
        buttons: n < TOP ? [{ label: 'Floor ' + next + ' ▲', cls: 'big', fn: function () { C.startBattle('tower', next); } }, { label: 'Replay', fn: function () { C.startBattle('tower', n); } }, { label: 'Tower', fn: function () { C.endBattleUI(); M.open('tower'); } }] : [{ label: 'Replay', fn: function () { C.startBattle('tower', n); } }, { label: 'Tower', cls: 'big', fn: function () { C.endBattleUI(); M.open('tower'); } }] });
    },
    defeat: function (B) {
      C.sfx('defeat');
      M.resultModal({ B: B, win: false, banner: 'DEFEAT', title: 'Floor ' + B.floor + ' holds', lines: [], xp: 0, pre: '<p class="hint">' + B.tower.mods.map(function (k) { return MODS[k].name + ': ' + modText(B.tower, k); }).join('<br>') + '</p>',
        buttons: [{ label: 'Retry', cls: 'big', fn: function () { C.startBattle('tower', B.floor); } }, { label: 'Tower', fn: function () { C.endBattleUI(); M.open('tower'); } }] });
    }
  };
  var view = 0;
  M.page('tower', {
    name: 'Tower of Trials', icon: '🗼', order: 30, color: '#8af1ff', art: 'assets/bg/tower.jpg',
    locked: function () { return S().highest < 5 ? 'Clear floor 5' : null; },
    sub: function () { return 'Floor ' + S().tower.best + '/' + TOP; },
    dot: function () { return claimable().length > 0; },
    render: function (host) {
      var t = S().tower, cur = Math.min(TOP, t.best + 1);
      if (!view) view = Math.floor((cur - 1) / 10) * 10 + 1;
      var rows = '';
      for (var n = Math.min(TOP, view + 9); n >= view; n--) {
        var d = floorDef(n), st = n <= t.best ? 'done' : n === cur ? 'cur' : 'lock';
        rows += '<div class="tw-floor ' + st + (d.boss ? ' boss' : '') + (MILESTONES[n] ? ' mile' : '') + '"><span class="tw-n">' + n + '</span><div class="tw-mods">' + d.mods.map(function (k) { return '<span title="' + modText(d, k) + '">' + MODS[k].icon + ' ' + MODS[k].name + (k === 'elem' ? ' (' + D.EL[d.el].name + ')' : k === 'combo' ? ' ' + d.need + '+' : '') + '</span>'; }).join('') +
          (d.boss ? '<span class="bosstag">BOSS</span>' : '') + (MILESTONES[n] ? '<span class="tw-ms' + (t.claimed[n] ? ' got' : '') + '">🏆' + (MILESTONES[n].hero ? ' ' + HERO[MILESTONES[n].hero].name : '') + (MILESTONES[n].title ? ' title' : '') + '</span>' : '') + '</div>' +
          '<button class="small" data-tw="' + n + '"' + (st === 'lock' ? ' disabled' : '') + '>' + (st === 'done' ? 'Replay' : st === 'cur' ? 'Climb' : '🔒') + '</button></div>';
      }
      var cl = claimable();
      host.innerHTML = '<div class="glass">Best floor <b>' + t.best + '</b> / ' + TOP + ' · modifiers change every floor. Milestones every 10 floors (Ayane at 50, titles at 100 & 120).</div>' +
        (cl.length ? '<div class="modal-actions"><button id="twClaim" class="big">Claim ' + cl.length + ' milestone' + (cl.length > 1 ? 's' : '') + '</button></div>' : '') +
        '<div class="chiprow tw-pages">' + [1, 21, 41, 61, 81, 101].map(function (p) { return '<button class="pchip' + (view >= p && view < p + 20 ? ' on' : '') + '" data-twp="' + p + '">' + p + '–' + Math.min(TOP, p + 19) + '</button>'; }).join('') + '</div>' +
        '<div class="chiprow"><button class="small ghost" id="twDown"' + (view <= 1 ? ' disabled' : '') + '>▼ ' + Math.max(1, view - 10) + '–' + (view - 1) + '</button><button class="small ghost" id="twUp"' + (view + 10 > TOP ? ' disabled' : '') + '>▲ ' + (view + 10) + '–' + Math.min(TOP, view + 19) + '</button><button class="small" id="twCur">Current floor</button></div>' +
        '<div class="tw-list">' + rows + '</div>';
      $$('[data-tw]').forEach(function (b) { b.onclick = function () { M.startMode('tower', +b.dataset.tw); }; });
      $$('[data-twp]').forEach(function (b) { b.onclick = function () { view = +b.dataset.twp; M.render(); }; });
      $('#twDown').onclick = function () { view = Math.max(1, view - 10); M.render(); };
      $('#twUp').onclick = function () { view = Math.min(TOP - 9, view + 10); M.render(); };
      $('#twCur').onclick = function () { view = Math.floor((cur - 1) / 10) * 10 + 1; M.render(); };
      if ($('#twClaim')) $('#twClaim').onclick = function () { var out = []; claimable().forEach(function (k) { out = out.concat(claim(k) || []); }); C.toast('🏆 ' + out.join(' · ')); C.renderAll(); };
    }
  });
  window.OSTower = { TOP: TOP, floorDef: floorDef, MODS: MODS, MILESTONES: MILESTONES, claim: claim, claimable: claimable };
})();
