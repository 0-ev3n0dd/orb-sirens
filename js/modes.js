/* Orb Sirens v2.0 - mode hub framework, shared raid-mechanic engine, daily login, arena, codex, titles. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, ART = window.OS_ART;
  function S() { return C.S; }
  var E = C.E;
  window.OSAbs = function (p) { try { return new URL(p, location.href).href; } catch (e) { return p; } };
  function el(n) { return D.EL[n] || { name: n, color: '#fff' }; }

  // ================================================================ time helpers (local time)
  var DAY = 86400000;
  function now() { return (window.__osNow ? window.__osNow() : Date.now()); }
  function dkey(t) { var d = new Date(t || now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function midnight(t) { var d = new Date(t || now()); d.setHours(24, 0, 0, 0); return d.getTime(); }
  function dayStart(t) { var d = new Date(t || now()); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function weekStart(t) { var d = new Date(dayStart(t)); var wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.getTime(); }
  function wkey(t) { return 'w' + dkey(weekStart(t)); }
  function weekIndex(t) { return Math.round((weekStart(t) - weekStart(Date.UTC(2026, 0, 5, 12))) / (7 * DAY)); }
  function dur(ms) {
    ms = Math.max(0, ms); var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    if (d) return d + 'd ' + h + 'h'; if (h) return h + 'h ' + m + 'm'; if (m) return m + 'm ' + (m < 10 ? x + 's' : ''); return x + 's';
  }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ================================================================ shared helpers
  var ELREALM = { fire: 0, water: 1, wood: 2, light: 3, dark: 4 };
  function realmFor(elx, bg, name) { var r = D.REALMS[ELREALM[elx] || 0]; return Object.assign({}, r, { bg: bg || r.bg, name: name || r.name }); }
  function teamPower() { return C.team().reduce(function (s, id) { return s + (id ? C.power(id) : 0); }, 0); }
  // estimated team damage per turn, used to scale world boss & arena so they track team power
  function estDamage() { var t = C.buildTeam(), a = 0; t.team.forEach(function (h) { if (h) a += h.atk; }); return Math.max(200, Math.round(a * 4.5)); }
  // v4.4.2: grounded "mortal" reference power for bosses, rival guilds and rival hunters. Follows fixed world progression
  // (highest floor cleared, 1..40) only, never the player's Ascension-boosted damage: ~500 on floor 1 up to ~2.2e9 on floor 40.
  function mortalPower() { var s = C.S, f = Math.max(1, Math.min(40, Math.max(s.highest | 0, s.peakFloor | 0))); return Math.min(1e10, Math.round(500 * Math.pow(1.48, f - 1))); }
  function giveTitle(id, name) { var s = S(); if (s.titles[id]) return false; s.titles[id] = name; C.toast('🏅 Title earned: ' + name); return true; }
  function giveHero(id) {
    var s = S(); if (!HERO[id]) return '';
    if (!s.roster[id]) { s.roster[id] = C.newEntry(id); var t = C.team(), e = t.indexOf(null); if (e >= 0 && !(C.B && !C.B.over)) t[e] = id; return 'NEW heroine: ' + HERO[id].name + '!'; }
    if (s.roster[id].aw >= 5 && HERO[id].mythic) { var msh = C.gainShards(40); return HERO[id].name + ' (max) → +' + msh + ' Mythic Shards'; }
    if (s.roster[id].aw < 5) { s.roster[id].aw++; return HERO[id].name + ' Limit ✦' + s.roster[id].aw; }
    s.gold += 50000; return HERO[id].name + ' (max) → +50k ●';
  }
  function rw(cls, text, color) { return '<span class="rw ' + cls + '"' + (color ? ' style="--c:' + color + '"' : '') + '>' + text + '</span>'; }
  function heroPic(id) { return '<span class="mini-pic">' + ART.portrait(HERO[id]) + '</span>'; }
  // shared result modal; grants XP + bond for the team
  function resultModal(o) {
    var B = o.B, ups = o.xp ? C.grantXp(o.xp) : [], bonds = [];
    if (o.bond) C.team().forEach(function (id) { if (id) C.gainBond(id, o.bond, bonds); });
    C.save(); C.renderAll();
    var btns = (o.buttons || []).map(function (b, i) { return '<button id="mrb' + i + '" class="' + (b.cls || 'ghost') + '"' + (b.disabled ? ' disabled' : '') + '>' + b.label + '</button>'; }).join('');
    C.showModal('<div class="result ' + (o.win ? 'win' : 'lose') + ' ' + (o.cls || '') + '"><div class="rbanner">' + o.banner + '</div><h2>' + o.title + '</h2>' + (o.pre || '') +
      '<div class="rewards">' + (o.lines || []).join('') + (o.xp ? rw('xp', '+' + fmt(o.xp) + ' XP each') : '') + '</div>' + (o.extra || '') +
      (ups.length ? '<p class="hint">Level up! ' + ups.join(', ') + '</p>' : '') + (bonds.length ? '<p class="bondup">♡ ' + bonds.join('<br>♡ ') + '</p>' : '') +
      '<div class="modal-actions">' + btns + '<button id="mClose" class="ghost">Close</button></div></div>', o.mcls || '');
    (o.buttons || []).forEach(function (b, i) { var n = $('#mrb' + i); if (n) n.onclick = function () { C.closeModal(); b.fn(); }; });
    $('#mClose').onclick = function () { C.closeModal(); C.endBattleUI(); if (o.onClose) o.onClose(); };
    // v2.2.1: the "Repeat" (auto-repeat) toggle also works for mode results (events, raids, tower, world boss, arena)
    var repBtn = null, repIdx = -1;
    (o.buttons || []).forEach(function (b, i) { if (!repBtn && !b.disabled && b.repeat) { repBtn = b; repIdx = i; } });
    if (!repBtn) (o.buttons || []).forEach(function (b, i) { if (!repBtn && !b.disabled && /^(replay|retry|repeat)\b/i.test(String(b.label).trim())) { repBtn = b; repIdx = i; } });
    if (o.win && repBtn && C.S.opts.autoRepeat) {
      var note = document.createElement('div'); note.id = 'repeatNote'; note.className = 'hint';
      var acts = $('#modalBody .modal-actions'); acts.parentNode.insertBefore(note, acts);
      var left = 3, target = $('#mrb' + repIdx);
      note.textContent = 'Auto-repeat in ' + left + 's\u2026 (close to cancel)';
      var t = setInterval(function () {
        left--;
        if (!note.isConnected || $('#modal').classList.contains('hidden')) { clearInterval(t); return; }
        if (left <= 0) { clearInterval(t); if (target && target.isConnected) target.click(); return; }
        note.textContent = 'Auto-repeat in ' + left + 's\u2026 (close to cancel)';
      }, 1000);
    }
    C.checkAch();
  }
  function startMode(mode, floor) {
    if (C.B && !C.B.over) { C.toast('Finish or retreat from the current battle first.'); return false; }
    C.closeModal(); C.switchView('battle'); C.startBattle(mode, floor); return true;
  }

  // ================================================================ raid-mechanic engine (raids + world boss)
  var KIND = {
    auto: { icon: '⚔', label: 'AUTO-ATTACK', cls: 'atk' }, tb: { icon: '🛡', label: 'TANKBUSTER', cls: 'tb' }, rw: { icon: '✸', label: 'RAIDWIDE', cls: 'rw' },
    jam: { icon: '▦', label: 'JAMMER SPREAD', cls: 'jam' }, poi: { icon: '☠', label: 'POISON SPREAD', cls: 'poi' }, cloud: { icon: '☁', label: 'BLIND', cls: 'cloud' },
    check: { icon: '◎', label: 'ORB CHECK', cls: 'check' }, combos: { icon: '✦', label: 'COMBO CHECK', cls: 'check' }, shield: { icon: '◇', label: 'COMBO SHIELD', cls: 'shd' },
    barrier: { icon: '◈', label: 'BARRIER', cls: 'shd' }, adds: { icon: '☗', label: 'ADD PHASE', cls: 'adds' }, seal: { icon: '⛓', label: 'ORB SEAL', cls: 'seal' },
    heal: { icon: '✚', label: 'REGEN', cls: 'heal' }, enrage: { icon: '☠', label: 'ENRAGE', cls: 'enr' }
  };
  var MDEF = {
    auto: { k: 'auto', name: 'Attack', ct: 1, pct: 0.12 }, tb: { k: 'tb', name: 'Tankbuster', ct: 2, pct: 0.6 }, rw: { k: 'rw', name: 'Raidwide', ct: 2, pct: 0.3 },
    jam: { k: 'jam', name: 'Jammer Spread', ct: 1, n: 7 }, poi: { k: 'poi', name: 'Poison Spread', ct: 1, n: 6 }, cloud: { k: 'cloud', name: 'Blinding Mist', ct: 1, n: 8 },
    check: { k: 'check', name: 'Elemental Check', ct: 2, el: 'fire', need: 6 }, combos: { k: 'combos', name: 'Combo Check', ct: 2, need: 6 },
    shield: { k: 'shield', name: 'Combo Shield', ct: 1, n: 6, t: 2 }, barrier: { k: 'barrier', name: 'Barrier', ct: 1, t: 2 }, adds: { k: 'adds', name: 'Summon', ct: 1, list: [] },
    seal: { k: 'seal', name: 'Heal Seal', ct: 1, el: 'heal', t: 2 }, heal: { k: 'heal', name: 'Regenerate', ct: 1, pct: 0.06 }
  };
  function mech(enc, key, sav) {
    var src = (enc.m && enc.m[key]) || MDEF[key] || MDEF.auto, base = MDEF[src.k || key] || MDEF.auto, m = Object.assign({}, base, src, { key: key });
    if (sav) {
      if (m.pct) m.pct = Math.min(0.95, m.pct * 1.22);
      if (m.k === 'check') m.need += 2; if (m.k === 'combos') m.need += 1;
      if (m.n && (m.k === 'jam' || m.k === 'poi' || m.k === 'cloud' || m.k === 'shield')) m.n += m.k === 'shield' ? 1 : 2;
      m.wipe = m.k === 'check' || m.k === 'combos';
    }
    return m;
  }
  function hint(m) {
    switch (m.k) {
      case 'auto': return 'Hits for ' + Math.round(m.pct * 100) + '% of team HP';
      case 'tb': return 'Make a <b>Cross (+)</b> for 🛡 DR, or keep HP above <b>' + Math.round(m.pct * 100) + '%</b>';
      case 'rw': return 'Unavoidable <b>' + Math.round(m.pct * 100) + '%</b> team damage: heal up first';
      case 'jam': return m.n + ' Jammer orbs + light damage';
      case 'poi': return m.n + ' Poison orbs + light damage';
      case 'cloud': return 'Hides ' + m.n + ' orbs for your next move';
      case 'check': return 'Clear <b>≥' + m.need + ' ' + el(m.el).name + '</b> orbs on the resolving turn or ' + (m.wipe ? '<b>WIPE</b>' : 'take 70% damage');
      case 'combos': return 'Make <b>≥' + m.need + ' combos</b> on the resolving turn or ' + (m.wipe ? '<b>WIPE</b>' : 'take 70% damage');
      case 'shield': return 'Boss gains a ' + m.n + '-combo shield for ' + m.t + ' turns';
      case 'barrier': return 'Boss takes −75% damage for ' + m.t + ' turns (L-shape breaks it)';
      case 'adds': return 'Summons adds. Boss is <b>IMMUNE</b> until they fall';
      case 'seal': return el(m.el).name + ' orbs stop falling for ' + m.t + ' turns';
      case 'heal': return 'Boss restores ' + Math.round(m.pct * 100) + '% HP';
    }
    return '';
  }
  function bossColor(b) { return el(b.el).color; }
  var Mech = {
    KIND: KIND, MDEF: MDEF, mech: mech, hint: hint,
    setup: function (B, boss, enc, o) {
      o = o || {};
      var M = B.mech = { boss: boss, enc: enc, sav: !!o.sav, phases: enc.phases, pi: 0, ti: 0, cast: null, enrage: o.enrage || 0, seal: null, wipe: '', passed: 0, failed: 0, log: [], noPhaseCap: !!o.noPhaseCap };
      boss.noAct = true; boss.canEnrage = false;
      boss.hpFloor = !M.noPhaseCap && M.phases[1] ? Math.round(M.phases[1].at * boss.max) : 0;
      Mech.pickNext(B);
    },
    pickNext: function (B) {
      var M = B.mech, ph = M.phases[M.pi], key = ph.tl[M.ti % ph.tl.length];
      M.ti++;
      var m = mech(M.enc, key, M.sav);
      M.cast = { m: m, left: m.ct || 1, ct: m.ct || 1 };
      Mech.sync(B);
    },
    peek: function (B) { var M = B.mech, ph = M.phases[M.pi]; return mech(M.enc, ph.tl[M.ti % ph.tl.length], M.sav); },
    sync: function (B) {
      var M = B.mech, b = M.boss, c = M.cast; if (!c) return;
      var K = KIND[c.m.k] || KIND.auto;
      b.cd = c.left;
      b.customIntent = '<span class="int k-' + K.cls + '">' + K.icon + ' ' + c.m.name + (c.left > 1 ? ' · ' + c.left : ' · NOW') + '</span>';
      Mech.render(B);
    },
    render: function (B) {
      var bar = document.getElementById('castBar');
      if (!bar) return;
      if (!B || !B.mech || B.over || B.mech.boss.hp <= 0) { bar.className = 'hidden'; bar.innerHTML = ''; return; }
      var M = B.mech, c = M.cast, K = KIND[c.m.k] || KIND.auto, nx = Mech.peek(B), NK = KIND[nx.k] || KIND.auto;
      var en = M.enrage ? M.enrage - B.turn : 0, enrHot = M.enrage && en <= 2;
      var pct = Math.round(((c.ct - c.left + 1) / c.ct) * 100);
      bar.className = 'cb-' + K.cls + (c.left <= 1 ? ' now' : '') + (enrHot ? ' enrhot' : '');
      bar.innerHTML = '<div class="cb-row"><span class="cb-kind">' + K.icon + ' ' + K.label + '</span><b class="cb-name">' + c.m.name + '</b><span class="cb-t">' + (c.left <= 1 ? 'resolves after this move' : 'in ' + c.left + ' turns') + '</span></div>' +
        '<div class="cb-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="cb-row sub"><span class="cb-hint">' + hint(c.m) + '</span></div>' +
        '<div class="cb-row meta"><span>P' + (M.pi + 1) + '/' + M.phases.length + ' · ' + M.phases[M.pi].name + '</span><span>Next: ' + NK.icon + ' ' + nx.name + '</span>' +
        (M.enrage ? '<span class="cb-enr">⏱ ' + (en > 0 ? 'Enrage in ' + en : 'ENRAGE') + '</span>' : '') + (B.turnLimit ? '<span class="cb-enr">⌛ ' + Math.max(0, B.turnLimit - B.turn) + ' turns left</span>' : '') + '</div>';
    },
    orbPool: function (B) { var M = B.mech; if (!M || !M.seal) return null; var all = [0, 1, 2, 3, 4, 5]; return all.filter(function (x) { return x !== M.seal.type; }); },
    addsAlive: function (B) { return B.enemies.some(function (e) { return e.isAdd && e.hp > 0; }); },
    spawnAdds: function (B, list, mult) {
      var M = B.mech, boss = M.boss;
      for (var i = B.enemies.length - 1; i >= 0; i--) if (B.enemies[i].isAdd && B.enemies[i].hp <= 0) B.enemies.splice(i, 1);
      list.forEach(function (id) {
        var d = D.ENEMIES[id]; if (!d) return;
        var a = C.mkEnemy(d, B.f, { hp: (mult || 1) * (M.sav ? 1.3 : 1), atk: 0.7 }, false); a.isAdd = true; a.cd = a.cdMax = Math.max(2, a.cdMax);
        B.enemies.splice(B.enemies.indexOf(boss), 0, a);
      });
      boss.invuln = true; B.target = 0;
      C.renderEnemies();
      FX.banner($('#arena'), '<b>ADDS INCOMING</b><small>' + boss.name + ' is immune until they fall</small>', 'warn', 1300);
    },
    onKill: function (e, B) {
      var M = B.mech; if (!M) return;
      if (e === M.boss) { B.enemies.forEach(function (x) { if (x.isAdd) x.hp = 0; }); Mech.render(B); return; }
      if (e.isAdd && M.boss.invuln && !Mech.addsAlive(B)) { M.boss.invuln = false; B.target = B.enemies.indexOf(M.boss); setTimeout(function () { FX.banner($('#arena'), '<b>ADDS DOWN</b><small>' + M.boss.name + ' is vulnerable!</small>', 'lead', 1200); }, 300); }
    },
    transition: async function (B, idx) {
      var M = B.mech, b = M.boss, ph = M.phases[idx];
      M.pi = idx; M.ti = 0;
      b.hpFloor = !M.noPhaseCap && M.phases[idx + 1] ? Math.round(M.phases[idx + 1].at * b.max) : 0;
      b.shield = 0; b.shieldT = 0;
      C.sfx('alarm');
      await FX.cutIn(document.getElementById('view-battle'), '<img src="' + b.art + '" alt="">', b.name + ' · PHASE ' + (idx + 1), ph.name, bossColor(b));
      FX.shake($('#arena'), 10); FX.impactFlash();
      FX.banner($('#arena'), '<div class="warn-stripes"></div><small>PHASE ' + (idx + 1) + '/' + M.phases.length + '</small><b>' + ph.name + '</b>', 'boss', 1400);
      M.log.push('Phase ' + (idx + 1) + ' at turn ' + B.turn);
      if (ph.adds) Mech.spawnAdds(B, ph.adds, ph.addHp);
      Mech.pickNext(B);
    },
    step: async function (B) {
      var M = B.mech; if (!M) return;
      var b = M.boss; if (b.hp <= 0) return;
      if (b.invuln && !Mech.addsAlive(B)) b.invuln = false;
      if (M.seal) { M.seal.t--; if (M.seal.t <= 0) M.seal = null; }
      var nx = M.phases[M.pi + 1];
      if (nx && b.hp <= nx.at * b.max + 0.5) { await Mech.transition(B, M.pi + 1); C.renderEnemies(); return; }
      if (M.enrage && B.turn >= M.enrage) {
        C.sfx('alarm');
        await FX.cutIn(document.getElementById('view-battle'), '<img src="' + b.art + '" alt="">', b.name + ' · ENRAGE', M.enc.ult || 'Final Cataclysm', '#ff2a4a');
        FX.flash(innerWidth / 2, innerHeight / 2, '#ff2a4a', 900, 0.8, 'btop');
        M.wipe = 'Hard enrage at turn ' + M.enrage + ' (' + (M.enc.ult || 'Final Cataclysm') + ')';
        await C.hurtTeam(B.max * 99, b); B.hp = 0; return;
      }
      var c = M.cast; c.left--;
      if (c.left <= 0) { await Mech.resolve(B, c.m); if (B.hp <= 0 || B.over) return; Mech.pickNext(B); }
      else Mech.sync(B);
      C.renderEnemies();
    },
    resolve: async function (B, m) {
      var M = B.mech, b = M.boss, K = KIND[m.k] || KIND.auto, arena = $('#arena'), cnt, pass;
      if (m.k !== 'auto') FX.banner(arena, '<small>' + K.icon + ' ' + K.label + '</small><b>' + m.name + '</b>', m.k === 'tb' || m.k === 'rw' ? 'boss' : 'warn', 1000);
      var eNode = C.enemyEl(b); if (eNode) { eNode.classList.remove('lunge'); void eNode.offsetWidth; eNode.classList.add('lunge'); }
      switch (m.k) {
        case 'auto': await C.hurtTeam(B.max * m.pct, b); break;
        case 'tb':
          var shielded = B.dr && B.dr.t > 0, raw = B.max * m.pct * (shielded ? 0.5 : 1);
          if (shielded) FX.number($('#view-battle'), $('#hpbar'), '🛡 MITIGATED', 'buff');
          await C.hurtTeam(raw, b);
          if (B.hp <= 0) M.wipe = m.name + ' (tankbuster): no Cross shield and HP too low';
          else M.passed++;
          break;
        case 'rw': await C.hurtTeam(B.max * m.pct, b); if (B.hp <= 0) M.wipe = m.name + ' (raidwide): HP too low'; break;
        case 'jam': C.placeOrbs(C.JAM, m.n); await C.hurtTeam(B.max * 0.06, b); break;
        case 'poi': C.placeOrbs(C.POI, m.n); await C.hurtTeam(B.max * 0.06, b); break;
        case 'cloud':
          var cells = []; for (var r = 0; r < C.ROWS; r++) for (var cc = 0; cc < C.COLS; cc++) cells.push(r + ',' + cc);
          for (var i = cells.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
          C.setClouds(cells.slice(0, m.n)); break;
        case 'check': case 'combos':
          var lc = B.lastCombos || [];
          if (m.k === 'check') { cnt = 0; lc.forEach(function (x) { if (x.t === m.el) cnt += (x.nw != null ? x.nw : x.n); }); } else cnt = lc.length;
          pass = cnt >= m.need;
          if (pass) { M.passed++; C.sfx('crit'); FX.banner(arena, '<small>MECHANIC CLEARED</small><b>' + m.name + ' ✓ ' + cnt + '/' + m.need + '</b>', 'lead', 1100); }
          else {
            M.failed++;
            FX.banner(arena, '<small>MECHANIC FAILED · ' + cnt + '/' + m.need + '</small><b>' + m.name + '</b>', 'enrage', 1200);
            await C.hurtTeam(B.max * (m.wipe ? 5 : 0.7), b);
            if (B.hp <= 0) M.wipe = m.name + ': needed ' + m.need + (m.k === 'check' ? ' ' + el(m.el).name + ' orbs' : ' combos') + ', got ' + cnt;
          }
          M.log.push(m.name + ' ' + (pass ? 'passed' : 'failed') + ' (' + cnt + '/' + m.need + ')');
          break;
        case 'shield': b.shield = m.n; b.shieldT = m.t + 1; C.sfx('shield'); break;
        case 'barrier': b.barrier = 0.75; b.barrierT = m.t + 1; C.sfx('shield'); break;
        case 'adds': Mech.spawnAdds(B, m.list, m.mult); break;
        case 'seal': M.seal = { type: E.indexOf(m.el), t: m.t + 1 }; FX.banner($('#boardWrap'), '<b>' + el(m.el).name + ' orbs sealed</b>', 'warn', 900); break;
        case 'heal': var hv = Math.round(b.max * m.pct); b.hp = Math.min(b.hpCap || b.max, b.hp + hv); FX.number(arena, C.enemyEl(b), '+' + fmt(hv), 'heal'); break;
      }
      C.renderEnemies(); C.renderHp();
      if (m.k === 'jam' || m.k === 'poi') FX.banner($('#boardWrap'), '<b>' + (m.k === 'jam' ? 'Jammers!' : 'Poison orbs!') + '</b>', 'warn', 800);
    }
  };

  // ================================================================ hub framework
  var PAGES = [], curPage = null;
  var ICO = { login: 'login', raids: 'raid', raid: 'raid', event: 'event', events: 'event', worldboss: 'wb', wb: 'wb', tower: 'tower', exp: 'exp', expeditions: 'exp', story: 'story', arena: 'arena', codex: 'codex', guild: 'guild', ascend: 'ascend', altar: 'altar', season: 'season', gauntlet: 'gauntlet' };
  function page(id, def) { def.id = id; PAGES.push(def); PAGES.sort(function (a, b) { return (a.order || 50) - (b.order || 50); }); }
  function pageById(id) { return PAGES.filter(function (p) { return p.id === id; })[0]; }
  function open(id) { curPage = id || null; C.switchView('hub'); }
  function renderHub() {
    var root = $('#view-hub'); if (!root) return;
    var s = S();
    if (curPage) {
      var P = pageById(curPage); if (!P) { curPage = null; return renderHub(); }
      var lock = P.locked && P.locked();
      root.innerHTML = '<div class="hub-head"><button class="small ghost" id="hubBack">' + window.OSIcons.svg('prev') + ' Hub</button><h2>' + (window.OSIcons.has(ICO[P.id]) ? window.OSIcons.svg(ICO[P.id]) : P.icon) + ' ' + P.name + '</h2></div><div id="hubPage" class="hub-page p-' + P.id + '"></div>';
      $('#hubBack').onclick = function () { C.sfx('click'); curPage = null; renderHub(); };
      if (lock) $('#hubPage').innerHTML = '<div class="glass locked-note">' + window.OSIcons.svg('lock') + ' ' + lock + '</div>';
      else P.render($('#hubPage'));
      updateDots(); return;
    }
    var titleName = s.title && s.titles[s.title] ? s.titles[s.title] : 'No title';
    root.innerHTML = '<div class="hub-head"><h2>Adventure Hub</h2><button class="small ghost" id="hubTitleBtn" title="Choose a title">🏅 ' + titleName + '</button></div>' +
      '<p class="hint">Raids, world bosses, the Tower and more. A red dot means something is ready.</p>' +
      '<div class="hub-grid">' + PAGES.map(function (P) {
        var lock = P.locked && P.locked(), dot = !lock && P.dot && P.dot();
        return '<button class="hub-card' + (lock ? ' locked' : '') + (dot ? ' dot' : '') + '" data-p="' + P.id + '" style="--c:' + (P.color || '#ff5fa2') + (P.art ? ';--art:url(\'' + OSAbs(P.art) + '\')' : '') + '">' +
          '<span class="hc-art"></span><span class="hc-ico">' + (window.OSIcons.has(ICO[P.id]) ? window.OSIcons.svg(ICO[P.id]) : P.icon) + '</span><b>' + P.name + '</b><small>' + (lock ? window.OSIcons.svg('lock') + lock : (P.sub ? P.sub() : '')) + '</small></button>';
      }).join('') + '</div>';
    $$('#view-hub .hub-card').forEach(function (b) { b.onclick = function () { C.sfx('click'); curPage = b.dataset.p; renderHub(); window.scrollTo(0, 0); }; });
    $('#hubTitleBtn').onclick = titlePicker;
    updateDots();
  }
  function tick() {
    var redraw = false;
    $$('#view-hub [data-until]').forEach(function (n) { var left = +n.dataset.until - now(); if (left <= 0 && !n.dataset.done) { n.dataset.done = 1; redraw = true; } n.textContent = dur(left); });
    if (redraw) renderHub();
  }
  function anyDot() { return PAGES.some(function (P) { return !(P.locked && P.locked()) && P.dot && P.dot(); }); }
  function updateDots() { var b = document.querySelector('#tabs [data-view="hub"]'); if (b) b.classList.toggle('badge', anyDot()); }
  C.view('hub', renderHub, tick);
  setInterval(updateDots, 5000);

  function titlePicker() {
    var s = S(), ids = Object.keys(s.titles);
    C.showModal('<h2>🏅 Titles</h2><p class="hint">Earned from raids, the Tower, events, the Arena and more. ' + ids.length + ' earned.</p><div class="title-list">' +
      '<button class="pchip' + (!s.title ? ' on' : '') + '" data-t="">None</button>' +
      ids.map(function (id) { return '<button class="pchip' + (s.title === id ? ' on' : '') + '" data-t="' + id + '">' + s.titles[id] + '</button>'; }).join('') +
      '</div><div class="modal-actions"><button id="tClose">Close</button></div>');
    $$('.title-list [data-t]').forEach(function (b) { b.onclick = function () { s.title = b.dataset.t; C.save(); C.closeModal(); renderHub(); renderTitleTag(); }; });
    $('#tClose').onclick = C.closeModal;
  }
  function renderTitleTag() { var t = $('#titleTag'), s = S(); if (!t) return; var n = s.title && s.titles[s.title]; t.textContent = n || ''; t.classList.toggle('hidden', !n); }

  // ================================================================ battle hooks: cast bar host + codex tracking
  (function () {
    var arena = $('#arena');
    if (arena && !$('#castBar')) { var cb = document.createElement('div'); cb.id = 'castBar'; cb.className = 'hidden'; arena.parentNode.insertBefore(cb, arena.nextSibling); }
  })();
  C.hooks.push(function (B) {
    if (B && B.mech) Mech.render(B); else { var bar = $('#castBar'); if (bar) { bar.className = 'hidden'; bar.innerHTML = ''; } }
    if (B && !B.__codex) {
      B.__codex = true; var seen = S().codex.seen;
      B.waves.forEach(function (w) { w.forEach(function (e) { if (e.id) seen[e.id] = 1; }); });
    }
    if (B && B.enemies) B.enemies.forEach(function (e) { if (e.id && !S().codex.seen[e.id]) S().codex.seen[e.id] = 1; });
  });
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'ovBack') { C.sel.mode = 'realm'; C.sel.floor = S().floor; C.renderAll(); }
  });

  // ================================================================ daily login calendar
  var LOGIN = [
    { gems: 50, label: '◆ 50' }, { gold: 1, label: '● Gold pouch' }, { mats: 20, label: '✦ 20 Essence each' }, { gems: 80, label: '◆ 80' },
    { gear: 3, label: '⚔ Legendary gear' }, { wbBonus: 1, label: '☄ +1 World Boss attempt' }, { gems: 150, hero: true, label: '◆ 150 + random heroine' }
  ];
  function loginReady() { return S().login.day !== dkey(); }
  function claimLogin() {
    var s = S(), L = s.login; if (!loginReady()) return null;
    var y = dkey(now() - DAY); L.streak = L.day === y ? L.streak + 1 : 1; L.day = dkey(); L.total++;
    var R = LOGIN[L.n % 7], out = [];
    L.n++;
    if (R.gems) { s.gems += R.gems; out.push('+' + R.gems + ' ◆'); }
    if (R.gold) { var g = Math.round(C.idleRate() * 3600 + 2000); s.gold += g; out.push('+' + fmt(g) + ' ●'); }
    if (R.mats) { D.ATTR.forEach(function (k) { s.mats[k] += R.mats; }); out.push('+' + R.mats + ' each Essence'); }
    if (R.gear) { var gg = C.makeGear(C.pick(['weapon', 'armor', 'charm']), R.gear); C.addGear(gg); out.push(gg.name); }
    if (R.wbBonus) { s.wb.bonusToken = (s.wb.bonusToken || 0) + 1; out.push('+1 World Boss attempt'); }
    if (R.hero) { var pool = D.HEROES.filter(function (h) { return !h.excl && h.rarity === 4; }); out.push(giveHero(C.pick(pool).id)); }
    C.save(); return out;
  }
  page('login', {
    name: 'Daily Login', art: 'assets/bg/celestial_sanctum.jpg', icon: '📅', order: 5, color: '#ffd54a',
    sub: function () { return loginReady() ? 'Reward ready!' : 'Day ' + ((S().login.n - 1) % 7 + 1) + '/7 · streak ' + S().login.streak; },
    dot: loginReady,
    render: function (host) {
      var L = S().login, nextIdx = L.n % 7;
      host.innerHTML = '<p class="hint">Log in each day to claim. The 7-day cycle loops forever. Streak: <b>' + L.streak + '</b> · Total days: ' + L.total + '</p><div class="login-cal">' +
        LOGIN.map(function (R, i) {
          var full = !loginReady() && L.n > 0 && nextIdx === 0, got = i < nextIdx || full, isNext = i === nextIdx && loginReady();
          return '<div class="lc-day' + (got ? ' got' : '') + (isNext ? ' next' : '') + '"><small>Day ' + (i + 1) + '</small><b>' + R.label + '</b>' + (got ? '<i>✓</i>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="modal-actions"><button id="loginClaim" class="big"' + (loginReady() ? '' : ' disabled') + '>' + (loginReady() ? 'Claim today ♡' : 'Come back in <span data-until="' + midnight() + '">' + dur(midnight() - now()) + '</span>') + '</button></div>';
      $('#loginClaim').onclick = function () { var out = claimLogin(); if (out) { C.sfx('coin'); C.toast('📅 ' + out.join(' · ')); C.renderAll(); } };
    }
  });

  // ================================================================ Arena (simulated rivals, local only)
  var RIVAL_NAMES = ['Kirara', 'Hoshino', 'BladeOfDawn', 'Mochi_Tank', 'Ser Gawain', 'LunaLala', 'ReaperRei', 'Yuzu', 'Captain Ren', 'SoraSky', 'Akari', 'NightOwl', 'Tetsu', 'Misaki', 'Valerie', 'KitsuneKai'];
  var RANKS = [{ n: 'Bronze', p: 0 }, { n: 'Silver', p: 150 }, { n: 'Gold', p: 400 }, { n: 'Platinum', p: 750 }, { n: 'Diamond', p: 1200 }, { n: 'Siren Queen', p: 1800 }];
  function rankOf(p) { var r = RANKS[0]; RANKS.forEach(function (x) { if (p >= x.p) r = x; }); return r; }
  function arenaDay() { var A = S().arena; if (A.day !== dkey()) { A.day = dkey(); A.tix = 5; A.rivals = []; } if (!A.rivals.length) rollRivals(); return A; }
  function rollRivals() {
    var A = S().arena, R = rng(hash(dkey() + ':' + A.wins + ':' + A.pts)), ids = D.HEROES.filter(function (h) { return h.rarity >= 4 && (!h.mythic || S().highest >= 25); }).map(function (h) { return h.id; });
    A.rivals = [0.8, 1.0, 1.25].map(function (diff, i) {
      var team = []; while (team.length < 3) { var id = ids[Math.floor(R() * ids.length)]; if (team.indexOf(id) < 0) team.push(id); }
      return { name: RIVAL_NAMES[Math.floor(R() * RIVAL_NAMES.length)], team: team, diff: diff, pts: [12, 20, 32][i] };
    });
  }
  C.MODES.arena = {
    floorValue: function () { return Math.max(6, Math.min(60, S().highest + 2 + Math.floor(S().arena.pts / 200))); },
    canStart: function (i) { var A = arenaDay(); if (A.tix <= 0) return 'No Arena tickets left today.'; if (!A.rivals[i - 1]) return 'Pick a rival.'; return null; },
    makeWaves: function (i, f) {
      var R = S().arena.rivals[i - 1], list = R.team.map(function (id) {
        var h = HERO[id], e = C.mkEnemy({ id: 'hero_' + id, name: h.name, title: R.name, el: h.el, art: h.art, hp: 2.0 * R.diff, atk: 0.9 * R.diff, cd: 2, pat: ['atk', 'multi', 'atk', h.rarity >= 5 ? 'shield' : 'jam'] }, f, { hp: 1, atk: 1 }, false);
        return e;
      });
      return { waves: [list], realm: realmFor('light', 'assets/bg/spire.jpg', 'Siren Arena'), el: 'light' };
    },
    label: function (i) { var R = S().arena.rivals[i - 1]; return { title: 'Arena · vs ' + (R ? R.name : '?'), realm: realmFor('light', 'assets/bg/spire.jpg', 'Siren Arena'), boss: false, desc: 'Simulated rival team (local only). Defeat all three heroines.', sub: 'Tickets ' + S().arena.tix + '/5' }; },
    onStart: function (B) { S().arena.tix--; B.rival = S().arena.rivals[B.floor - 1]; },
    victory: function (B) {
      var A = S().arena, before = rankOf(A.pts), R = B.rival, gain = R.pts;
      A.pts += gain; A.wins++; A.best = Math.max(A.best, A.pts); C.track('arena', 1);
      var after = rankOf(A.pts), arw = 1 + 0.06 * C.U('arenarw'), agm = Math.round((10 + Math.round(gain / 2)) * arw), lines = [rw('gems', '+' + gain + ' Arena pts'), rw('gems', '+' + agm + ' ◆')];
      S().gems += agm;
      var g = Math.round(C.scaleHp(B.f) * 2 * C.goldMult() * arw); S().gold += g; lines.push(rw('gold', '+' + fmt(g) + ' ●'));
      if (after !== before) { var bonus = 100 + RANKS.indexOf(after) * 50; S().gems += bonus; lines.push(rw('gems', 'RANK UP: ' + after.n + ' +' + bonus + ' ◆')); if (after.n === 'Diamond') giveTitle('arena_diamond', 'Diamond Duelist'); if (after.n === 'Siren Queen') giveTitle('arena_queen', 'Queen of the Arena'); }
      rollRivals();
      resultModal({ B: B, win: true, banner: 'VICTORY', title: 'You beat ' + R.name + '!', lines: lines, xp: Math.round(30 * Math.pow(1.14, B.f - 1)), bond: 1,
        extra: '<p class="hint">Rank: <b>' + after.n + '</b> · ' + A.pts + ' pts · Tickets left ' + A.tix + '/5</p>',
        buttons: [{ label: 'Arena ▶', cls: 'big', fn: function () { C.endBattleUI(); open('arena'); } }].concat(S().arena.tix > 0 ? [{ label: 'Retry', fn: function () { C.startBattle('arena', B.floor); } }] : []) });
    },
    defeat: function (B) {
      var A = S().arena; A.pts = Math.max(0, A.pts - 5);
      resultModal({ B: B, win: false, banner: 'DEFEAT', title: B.rival.name + ' wins this round', lines: [rw('', '−5 Arena pts')], xp: 0,
        buttons: [{ label: 'Arena ▶', cls: 'big', fn: function () { C.endBattleUI(); open('arena'); } }] });
    }
  };
  page('arena', {
    name: 'Arena', icon: '🏟', order: 60, color: '#ffcf2e', art: 'assets/bg/spire.jpg',
    locked: function () { return S().highest < 5 ? 'Clear floor 5' : null; },
    sub: function () { var A = arenaDay(); return rankOf(A.pts).n + ' · ' + A.tix + '/5 tickets'; },
    dot: function () { return arenaDay().tix > 0; },
    render: function (host) {
      var A = arenaDay(), rk = rankOf(A.pts), nx = RANKS[RANKS.indexOf(rk) + 1];
      host.innerHTML = '<div class="glass"><b>' + rk.n + '</b> · ' + A.pts + ' pts' + (nx ? ' · next: ' + nx.n + ' at ' + nx.p : '') + ' · Wins ' + A.wins + ' · Tickets <b>' + A.tix + '/5</b> (refill at midnight)</div>' +
        '<p class="hint">Rivals are simulated locally from rival names and random heroine teams. Nothing is online. Harder rivals give more points; a loss costs 5.</p>' +
        '<div class="arena-list">' + A.rivals.map(function (R, i) {
          return '<div class="arena-row glass"><div class="ar-team">' + R.team.map(heroPic).join('') + '</div><div class="ar-info"><b>' + R.name + '</b><small>' + ['Easy', 'Even', 'Hard'][i] + ' · +' + R.pts + ' pts</small></div><button class="small" data-ar="' + i + '"' + (A.tix <= 0 ? ' disabled' : '') + '>Fight</button></div>';
        }).join('') + '</div><div class="modal-actions"><button class="small ghost" id="arReroll">Refresh rivals (◆ 10)</button></div>';
      $$('[data-ar]').forEach(function (b) { b.onclick = function () { startMode('arena', +b.dataset.ar + 1); }; });
      $('#arReroll').onclick = function () { if (S().gems < 10) return C.toast('Not enough ◆'); S().gems -= 10; S().arena.rivals = []; rollRivals(); C.save(); C.renderAll(); };
    }
  });

  // ================================================================ Codex
  function codexLists() {
    var foes = Object.keys(D.ENEMIES).map(function (k) { return D.ENEMIES[k]; }).concat(Object.keys(D.BOSSES).map(function (k) { return D.BOSSES[k]; }));
    if (D.RAID_BOSSES) foes = foes.concat(D.RAID_BOSSES); if (D.WORLD_BOSSES) foes = foes.concat(D.WORLD_BOSSES); if (D.GUILD_BOSSES) foes = foes.concat(D.GUILD_BOSSES);
    return { heroes: D.HEROES, foes: foes };
  }
  function codexPct() { var L = codexLists(), s = S(), h = L.heroes.filter(function (x) { return s.roster[x.id]; }).length, f = L.foes.filter(function (x) { return s.codex.seen[x.id]; }).length; return { h: h, f: f, ht: L.heroes.length, ft: L.foes.length, pct: Math.floor((h + f) / (L.heroes.length + L.foes.length) * 100) }; }
  var CODEX_R = [{ p: 25, gems: 100 }, { p: 50, gems: 200 }, { p: 75, gems: 300 }, { p: 100, gems: 600, title: 'Siren Archivist' }];
  function orbCodexHtml() {
    var OB = window.OSOrbs; if (!OB) return '';
    var fx = OB.ORDER.map(function (k) {
      var src = OB.sources(k);
      return '<div class="fxg"><img src="' + OB.icon(k, 44) + '" alt=""><div><b>' + OB.DEF[k].name + '</b><p>' + OB.DEF[k].desc + '</p><p class="hint">' + (src.length ? 'From: ' + src.join(', ') : 'From: awakenings, upgrades & skills') + '</p></div></div>';
    }).join('');
    var sky = D.ATTR.concat(['heal']).map(function (e) { var l = OB.skyHeroes(e); return l.length ? '<div class="fxg"><div><b style="color:' + D.EL[e].color + '">' + D.EL[e].name + ' skyfall</b><p class="hint">' + l.join(', ') + '</p></div></div>' : ''; }).join('');
    return '<h3>Orb Effects</h3><div class="fxcodex">' + fx + '</div><h3>Skyfall Buffs &amp; Purity</h3><div class="fxcodex">' + sky + '<div class="fxg"><div><b>Jammer/Poison −</b><p class="hint">' + OB.cutHeroes().join(', ') + '</p></div></div></div>';
  }
  page('codex', {
    name: 'Codex', art: 'assets/hero-bg/ayane.jpg', icon: '📖', order: 80, color: '#8af1ff',
    sub: function () { var c = codexPct(); return c.pct + '% · ' + c.h + '/' + c.ht + ' heroines'; },
    dot: function () { var c = codexPct(); return CODEX_R.some(function (r) { return c.pct >= r.p && !S().codex.claimed[r.p]; }); },
    render: function (host) {
      var L = codexLists(), s = S(), c = codexPct();
      host.innerHTML = '<div class="glass">Collection <b>' + c.pct + '%</b> · Heroines ' + c.h + '/' + c.ht + ' · Bestiary ' + c.f + '/' + c.ft + '</div><div class="chiprow">' +
        CODEX_R.map(function (r) { var ok = c.pct >= r.p, got = s.codex.claimed[r.p]; return '<button class="small' + (got ? ' ghost' : '') + '" data-cx="' + r.p + '"' + (!ok || got ? ' disabled' : '') + '>' + r.p + '% · ◆' + r.gems + (r.title ? ' + title' : '') + (got ? ' ✓' : '') + '</button>'; }).join('') + '</div>' +
        '<h3>Heroines</h3><div class="codex-grid">' + L.heroes.map(function (h) { var own = s.roster[h.id]; return '<div class="cx' + (own ? '' : ' unk') + '" title="' + h.name + ' · ' + h.title + (h.excl ? ' (' + h.excl + ' exclusive)' : '') + '">' + (own ? ART.portrait(h) : '<div class="sil" style="--bg:url(\'' + OSAbs(ART.heroBgSrc(h)) + '\');--m:url(\'' + OSAbs(ART.heroImgSrc(h)) + '\')"><i></i></div>') + '<small>' + (own ? h.name : '???') + '</small>' + (h.excl ? '<i class="cx-ex">' + h.excl + '</i>' : '') + '</div>'; }).join('') + '</div>' +
        orbCodexHtml() +
        '<h3>Bestiary</h3><div class="codex-grid foes">' + L.foes.map(function (f) { var seen = s.codex.seen[f.id]; return '<div class="cx' + (seen ? '' : ' unk') + '" title="' + (seen ? f.name : 'Unknown') + '"><img src="' + f.art + '" alt="" loading="lazy"><small>' + (seen ? f.name : '???') + '</small></div>'; }).join('') + '</div>';
      $$('[data-cx]').forEach(function (b) { b.onclick = function () { var r = CODEX_R.filter(function (x) { return x.p === +b.dataset.cx; })[0]; s.codex.claimed[r.p] = 1; s.gems += r.gems; if (r.title) giveTitle('codex', r.title); C.save(); C.renderAll(); C.toast('+' + r.gems + ' ◆'); }; });
    }
  });

  // ================================================================ quests / achievements for new modes
  [{ id: 'raid', name: 'Clear a raid encounter', need: 1, ev: 'raid', gems: 40 }, { id: 'wbq', name: 'Attack the World Boss', need: 1, ev: 'wb', gems: 30 },
   { id: 'towerq', name: 'Clear Tower floors', need: 2, ev: 'tower', gems: 30 }, { id: 'expq', name: 'Complete an expedition', need: 1, ev: 'exp', gems: 25 },
   { id: 'arenaq', name: 'Win an Arena match', need: 1, ev: 'arena', gems: 25 }, { id: 'eventq', name: 'Clear event stages', need: 2, ev: 'event', gems: 30 }].forEach(function (q) { if (!D.QUESTS.some(function (x) { return x.id === q.id; })) D.QUESTS.push(q); });
  [{ id: 'rd1', name: 'Raid Initiate', desc: 'Clear 1 raid encounter', stat: 'raidClears', need: 1, gems: 80 }, { id: 'rd16', name: 'Raid Regular', desc: 'Clear 16 raid encounters', stat: 'raidClears', need: 16, gems: 300 },
   { id: 'sv1', name: 'Savage!', desc: 'Clear a Savage encounter', stat: 'savageClears', need: 1, gems: 200 }, { id: 'sv16', name: 'Savage Raider', desc: 'Clear 16 Savage encounters', stat: 'savageClears', need: 16, gems: 600 },
   { id: 'tw25', name: 'Tower Climber', desc: 'Reach Tower floor 25', stat: 'towerBest', need: 25, gems: 150 }, { id: 'tw100', name: 'Skyreacher', desc: 'Reach Tower floor 100', stat: 'towerBest', need: 100, gems: 600 },
   { id: 'wb10', name: 'Calamity Hunter', desc: 'Make 10 World Boss attempts', stat: 'wbRuns', need: 10, gems: 150 }, { id: 'ex10', name: 'Expedition Leader', desc: 'Complete 10 expeditions', stat: 'expDone', need: 10, gems: 120 }].forEach(function (a) { if (!D.ACH.some(function (x) { return x.id === a.id; })) D.ACH.push(a); });

  // ================================================================ header title tag + tab
  (function () {
    var logo = document.querySelector('#top .logo');
    if (logo && !$('#titleTag')) { var t = document.createElement('span'); t.id = 'titleTag'; t.className = 'hidden'; logo.appendChild(t); }
    renderTitleTag();
  })();

  // ---------------------------------------------------------------- v2.0 what's-new (once per save)
  setTimeout(function waitNews(tries) {
    var s = S(); if (s.v2seen) return;
    tries = tries || 0;
    if (!document.getElementById('modal').classList.contains('hidden') && tries < 40) { setTimeout(function () { waitNews(tries + 1); }, 1500); return; }
    s.v2seen = true; C.save();
    if (window.__osNoNews) return;
    C.showModal('<div class="result v2news"><div class="rbanner">v2.0 UPDATE</div><h2>The Adventure Hub is open ♡</h2><ul>' +
      '<li><b>⚔ Raids</b>: 4 tiers, 16 multi-phase bosses, Normal &amp; Savage, telegraphed mechanics, enrage, weekly loot, set gear</li>' +
      '<li><b>☄ World Boss</b>: daily shared HP pool, 3 attempts, milestones, weekday rotation and weekend Calamities</li>' +
      '<li><b>🗼 Tower of Trials</b>: 120 floors of modifiers · <b>🧭 Expeditions</b> that run while you’re away</li>' +
      '<li><b>🎉 Weekly events</b>, <b>📜 Story chapters</b> and bond stories, <b>🏟 Arena</b>, <b>📅 Login calendar</b>, <b>📖 Codex</b>, titles</li>' +
      '<li>16 new heroines and 12 new enemies</li></ul><p class="hint">Your progress carried over. Tap ✦ Hub in the tab bar.</p>' +
      '<div class="modal-actions"><button id="nwHub" class="big">Open the Hub ✦</button><button id="nwClose" class="ghost">Later</button></div></div>');
    $('#nwHub').onclick = function () { C.closeModal(); open(null); };
    $('#nwClose').onclick = C.closeModal;
  }, 900);

  window.OSModes = { page: page, open: open, render: renderHub, Mech: Mech, startMode: startMode, resultModal: resultModal, giveTitle: giveTitle, giveHero: giveHero, rw: rw,
    heroPic: heroPic, realmFor: realmFor, teamPower: teamPower, estDamage: estDamage, mortalPower: mortalPower, dkey: dkey, wkey: wkey, weekIndex: weekIndex, midnight: midnight, dayStart: dayStart, weekStart: weekStart,
    dur: dur, hash: hash, rng: rng, now: now, DAY: DAY, updateDots: updateDots, claimLogin: claimLogin, loginReady: loginReady, rankOf: rankOf, arenaDay: arenaDay, codexPct: codexPct, renderTitleTag: renderTitleTag,
    get curPage() { return curPage; }, pages: PAGES };
})();
