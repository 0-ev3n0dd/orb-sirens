/* Orb Sirens v2.1 - Limited-time events with reward multipliers: featured heroines, leader/awakening scaling, element & theme bonuses,
   boost charms, permanent event-shop upgrades, daily streak. Weekly rotation by real date. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes;
  function S() { return C.S; }
  var EVENTS = [
    { id: 'winter', name: 'Winter Festival', icon: '❄', cur: 'Snowflakes', el: 'water', hero: 'yukihime', feat: ['shizuku', 'ondine', 'marina'], bg: 'assets/bg/onsen.jpg', color: '#8ad8ff',
      blurb: 'Snow lanterns over the onsen. Yukihime\u2019s festival, with mischief from the Frost Leviathan.', boss: { id: 'ev_frost', name: 'Frost Leviathan', title: 'Festival Crasher', el: 'water', art: 'assets/raids/leviathan.jpg' },
      stages: ['Snowball Skirmish', 'Ice Sculpture Thieves', 'Frozen Bathhouse', 'Lantern Path', 'Aurora Bridge', 'Frost Leviathan'] },
    { id: 'harvest', name: 'Harvest Moon Matsuri', icon: '🏮', cur: 'Lanterns', el: 'fire', hero: 'momiji', feat: ['rin', 'kagura', 'akane'], bg: 'assets/bg/caldera.jpg', color: '#ff9a3d',
      blurb: 'Fox-fire dances and festival stalls. Momiji leads the parade, but a Harvest Salamander wants the lanterns.', boss: { id: 'ev_salamander', name: 'Harvest Salamander', title: 'Lantern Glutton', el: 'fire', art: 'assets/raids/salamandra.jpg' },
      stages: ['Stall Brawl', 'Goldfish Scoop Panic', 'Taiko Troubles', 'Fox-fire Alley', 'Moon Viewing Hill', 'Harvest Salamander'] },
    { id: 'starfall', name: 'Starfall Gala', icon: '✦', cur: 'Stardust', el: 'light', hero: 'stella', feat: ['hikari', 'aurelia', 'sunny'], bg: 'assets/bg/spire.jpg', color: '#ffe066',
      blurb: 'An idol concert on the Celestial Spire. Stella sings, the stars fall, and the Starfall Engine overheats.', boss: { id: 'ev_engine', name: 'Starfall Engine', title: 'Stage Machine Gone Rogue', el: 'light', art: 'assets/raids/solaris.jpg' },
      stages: ['Rehearsal Chaos', 'Backstage Pass', 'Glowstick Storm', 'Encore Gauntlet', 'Meteor Stage', 'Starfall Engine'] }
  ];
  D.EVENTS = EVENTS;
  function current(t) { var i = ((M.weekIndex(t) % 3) + 3) % 3; return EVENTS[i]; }
  function nextEvent() { return current(M.now() + 7 * M.DAY); }
  function endsAt() { return M.weekStart() + 7 * M.DAY; }
  function runKey(e) { return e.id + ':' + M.wkey(); }
  function coins(e) { return S().ev.coins[e.id] || 0; }
  function stageF(i) { return Math.max(4, Math.min(40, Math.round(S().highest * 0.8) + 3 + i * 2)); }
  function isCleared(e, i) { return !!S().ev.cleared[runKey(e) + ':' + i]; }
  function isFeatured(e, id) { return id === e.hero || e.feat.indexOf(id) >= 0; }

  // ================================================================ reward multiplier
  var VAL = { excl: 30, feat: 12, leader: 1.5, aw: 0.15, helper: 0.5, el: 4, trio: 15, perfect: 25, charm: 50, perm: 5, streak: 3, cap: 350, upg: 4, archive: 10 };
  function streakDays(now) {
    var st = S().ev.streak, t = M.dkey(now), y = M.dkey((now || M.now()) - M.DAY);
    return st.day === t ? st.n : st.day === y ? st.n + 1 : 1;
  }
  function mult(e, opt) {
    opt = opt || {};
    var s = S(), parts = [], add = 0, team = C.team(), feats = 0, filled = 0, themed = 0, elN = 0;
    team.forEach(function (id, i) {
      if (!id || !s.roster[id]) return;
      filled++;
      var h = HERO[id], isF = isFeatured(e, id), isE = h.el === e.el;
      if (isF) feats++;
      if (isF || isE) themed++;
      if (isE) elN++;
      if (isF) {
        var base = id === e.hero ? VAL.excl : VAL.feat, aw = s.roster[id].aw || 0, v = base * (1 + VAL.aw * aw) * (i === 0 ? VAL.leader : 1);
        parts.push({ k: 'unit', id: id, label: h.name + (id === e.hero ? ' (exclusive)' : ' (featured)') + (i === 0 ? ' · LEADER ×1.5' : '') + (aw ? ' · ✦' + aw : ''), pct: v });
        add += v;
      }
    });
    var hp = C.helperNow && C.helperNow();
    if (hp && isFeatured(e, hp.id)) {
      var hb = (hp.id === e.hero ? VAL.excl : VAL.feat) * (1 + VAL.aw * (hp.e.aw || 0)) * VAL.helper;
      parts.push({ k: 'helper', id: hp.id, label: HERO[hp.id].name + ' as Helper (half)', pct: hb }); add += hb;
    }
    if (elN) { var ev2 = elN * VAL.el; parts.push({ k: 'el', label: D.EL[e.el].name + ' heroines ×' + elN, pct: ev2 }); add += ev2; }
    if (feats >= 3) { parts.push({ k: 'trio', label: 'Featured Trio (3+ featured)', pct: VAL.trio }); add += VAL.trio; }
    if (filled >= 4 && themed === filled) { parts.push({ k: 'perfect', label: 'Perfect Theme (whole team featured/' + D.EL[e.el].name + ')', pct: VAL.perfect }); add += VAL.perfect; }
    var charm = s.ev.arm && s.ev.charges > 0;
    if (opt.charm !== undefined) charm = opt.charm;
    if (charm) { parts.push({ k: 'charm', label: 'Boost Charm active', pct: VAL.charm }); add += VAL.charm; }
    if (s.ev.perm.cur) { var pc = VAL.perm * s.ev.perm.cur; parts.push({ k: 'perm', label: 'Shop upgrade: Festival Fund Lv' + s.ev.perm.cur, pct: pc }); add += pc; }
    var sd = Math.min(7, opt.streak || streakDays(opt.now));
    if (sd > 0) { parts.push({ k: 'streak', label: 'Daily streak: day ' + sd + (sd >= 7 ? ' (max)' : ''), pct: sd * VAL.streak }); add += sd * VAL.streak; }
    var capped = add > VAL.cap; if (capped) add = VAL.cap;
    var up = 1 + VAL.upg / 100 * C.U('evcur'), ar = 1 + VAL.archive / 100 * C.PU('archive');
    var ch = C.chronMult ? C.chronMult() : 1; // v2.4.0 Chronicle Mastery + R5 milestone
    var total = (1 + add / 100) * up * ar * ch;
    var drop = (1 + add / 100 * 0.5 + 0.05 * s.ev.perm.drop) * ar * ch;
    return { parts: parts, add: add, capped: capped, up: up, archive: ar, total: total, drop: drop, charm: charm, feats: feats };
  }
  function breakdownHtml(m) {
    return '<div class="evm"><div class="evm-row head"><span>Base</span><b>×1.00</b></div>' + m.parts.map(function (p) { return '<div class="evm-row"><span>' + p.label + '</span><b>+' + Math.round(p.pct) + '%</b></div>'; }).join('') +
      '<div class="evm-row sub"><span>Additive total' + (m.capped ? ' (capped)' : '') + '</span><b>+' + Math.round(m.add) + '%</b></div>' +
      (m.up > 1 ? '<div class="evm-row"><span>Upgrade: Festival Planner</span><b>×' + m.up.toFixed(2) + '</b></div>' : '') + (m.archive > 1 ? '<div class="evm-row"><span>Prestige: Grand Archive</span><b>×' + m.archive.toFixed(2) + '</b></div>' : '') +
      '<div class="evm-row tot"><span>Event currency</span><b>×' + m.total.toFixed(2) + '</b></div><div class="evm-row tot"><span>Drops (Essence, gear chance)</span><b>×' + m.drop.toFixed(2) + '</b></div></div>';
  }
  function tipText(m) { return 'Reward ×' + m.total.toFixed(2) + ' — ' + m.parts.map(function (p) { return p.label + ' +' + Math.round(p.pct) + '%'; }).join('; '); }
  function chip(m) { return '<button class="evm-chip" data-evm title="' + tipText(m).replace(/"/g, '') + '">★ Reward ×' + m.total.toFixed(2) + ' <i>ⓘ</i></button>'; }
  function showBreakdown() { var e = current(), m = mult(e); C.showModal('<h2>' + e.icon + ' Reward multiplier ×' + m.total.toFixed(2) + '</h2>' + breakdownHtml(m) + '<p class="hint">Bring featured heroines (★), lead with one, raise their ✦ awakenings, and keep a Boost Charm armed.</p><div class="modal-actions"><button id="evmX">Close</button></div>'); $('#evmX').onclick = C.closeModal; }
  document.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('[data-evm]')) showBreakdown(); });

  // ================================================================ shop
  var SHOP = [
    { k: 'hero', name: 'Event heroine', cost: 1500, lim: 1 }, { k: 'limit', name: 'Heroine Limit ✦', cost: 800, lim: 3 }, { k: 'gems', name: '◆ 100', cost: 250, lim: 5 },
    { k: 'gear', name: 'Legendary gear', cost: 400, lim: 3 }, { k: 'mats', name: 'Essence ×30 each', cost: 100, lim: 10 }, { k: 'title', name: 'Event title', cost: 1000, lim: 1 },
    { k: 'charm', name: 'Boost Charm ×3 (+50% for 3 stages)', cost: 150, lim: 10 }
  ];
  var PERM = { cur: { name: 'Festival Fund', desc: '+5% event currency per level', max: 10, cost: function (l) { return Math.round(300 * Math.pow(1.55, l)); } },
               drop: { name: 'Lucky Lanterns', desc: '+5% event drops per level', max: 10, cost: function (l) { return Math.round(250 * Math.pow(1.55, l)); } } };
  function bought(e, k) { return S().ev.bought[runKey(e) + ':' + k] || 0; }
  function buy(e, k) {
    var s = S(), it = SHOP.filter(function (x) { return x.k === k; })[0];
    if (!it || coins(e) < it.cost || bought(e, k) >= it.lim) return false;
    if (k === 'limit' && !s.roster[e.hero]) return false;
    if (k === 'hero' && s.roster[e.hero]) return false;
    s.ev.coins[e.id] -= it.cost; s.ev.bought[runKey(e) + ':' + k] = bought(e, k) + 1;
    if (k === 'hero' || k === 'limit') C.toast(M.giveHero(e.hero));
    if (k === 'gems') s.gems += Math.round(100 * C.gemMult());
    if (k === 'gear') { var g = C.makeGear(C.pick(['weapon', 'armor', 'charm']), 3); C.addGear(g); C.toast('Got ' + g.name); }
    if (k === 'mats') D.ATTR.forEach(function (x) { s.mats[x] += 30; });
    if (k === 'title') M.giveTitle('ev_' + e.id, e.name + ' Star');
    if (k === 'charm') { s.ev.charges += 3; C.toast('+3 Boost Charms'); }
    C.sfx('coin'); C.save(); return true;
  }
  function buyPerm(e, k) {
    var s = S(), p = PERM[k], l = s.ev.perm[k] || 0;
    if (!p || l >= p.max || coins(e) < p.cost(l)) return false;
    s.ev.coins[e.id] -= p.cost(l); s.ev.perm[k] = l + 1; C.sfx('coin'); C.save(); return true;
  }

  // ================================================================ battle mode
  C.MODES.event = {
    floorValue: function (s) { return stageF(s - 1); },
    canStart: function (s) { var i = s - 1; if (i > 0 && !isCleared(current(), i - 1)) return 'Clear the previous stage first.'; return null; },
    makeWaves: function (s, f) {
      var i = s - 1, e = current(), pool = D.POOLS[e.el], waves = [], boss = i === 2 || i === 5;
      for (var w = 0; w < 3; w++) {
        var list = [];
        if (boss && w === 2) list.push(C.mkEnemy({ id: e.boss.id, name: e.boss.name, title: e.boss.title, el: e.el, art: e.boss.art, hp: i === 5 ? 1.3 : 1, atk: 1, cd: 2, pat: ['atk', 'multi', 'jam', 'shield', 'atk'], enrage: true, pre: [{ t: 'jam', n: 4 }] }, f, { hp: 7, atk: 1.5 }, true));
        else { var n = 1 + C.rnd(2) + (i >= 3 ? 1 : 0); for (var k = 0; k < n; k++) list.push(C.mkEnemy(D.ENEMIES[C.pick(pool)], f, { hp: 1, atk: 1 }, false)); }
        waves.push(list);
      }
      return { waves: waves, realm: M.realmFor(e.el, e.bg, e.name), el: e.el };
    },
    label: function (s) {
      var i = s - 1, e = current(), m = mult(e);
      return { title: e.icon + ' ' + e.name + ' · ' + (i + 1) + '/6', realm: M.realmFor(e.el, e.bg, e.name), boss: i === 2 || i === 5,
        desc: '<b>' + e.stages[i] + '</b> · earn ' + e.icon + ' ' + e.cur + '.<br>' + chip(m), sub: e.cur + ': ' + coins(e) + ' · ×' + m.total.toFixed(2) };
    },
    onStart: function (B) { var e = current(); B.evM = mult(e); B.evCharm = B.evM.charm; },
    waveExtra: function (B) { return B.evM ? ' · ★×' + B.evM.total.toFixed(2) : ''; },
    victory: function (B) {
      var e = current(), s = S(), i = B.floor - 1, k = runKey(e) + ':' + i, first = !s.ev.cleared[k], m = B.evM || mult(e), ev = s.ev;
      s.ev.cleared[k] = 1; C.track('event', 1);
      var td = M.dkey(), y = M.dkey(M.now() - M.DAY);
      if (ev.streak.day !== td) { ev.streak.n = ev.streak.day === y ? ev.streak.n + 1 : 1; ev.streak.day = td; }
      var charmUsed = false; if (B.evCharm && ev.charges > 0) { ev.charges--; charmUsed = true; }
      var base = (40 + 15 * i) * (first ? 3 : 1), c = Math.round(base * m.total);
      ev.coins[e.id] = coins(e) + c; ev.best[e.id] = Math.max(ev.best[e.id] || 0, c);
      var g = Math.round(50 * Math.pow(1.16, B.f - 1) * C.goldMult() * (1 + (m.total - 1) * 0.5)); s.gold += g;
      var ess = Math.round((4 + i * 2) * m.drop * (C.essMult ? C.essMult() : 1)); s.mats[e.el] += ess;
      var lines = [M.rw('gems', '+' + c + ' ' + e.icon + ' ' + e.cur + (first ? ' (first clear ×3)' : '')), M.rw('gold', '+' + fmt(B.gold + g) + ' ●'), M.rw('mat', '+' + ess + ' ' + D.EL[e.el].name + ' Essence', D.EL[e.el].color)];
      var extra = '';
      if (Math.random() < Math.min(1, 0.2 * m.drop)) { var gr = C.makeGear(C.pick(['weapon', 'armor', 'charm']), C.rollRarity(0.5 + (m.drop - 1) * 0.3)), rs = C.addGear(gr), R = D.GEAR.rar[gr.rar];
        extra += '<div class="loot" style="--c:' + R.color + '"><span class="gico">' + D.GEAR.slots[gr.slot].icon + '</span><div><b>' + gr.name + '</b><small>' + R.name + ' · event drop' + (rs.salvaged ? ' · salvaged' : '') + '</small></div></div>'; }
      if (first) { ev.charges++; lines.push(M.rw('gems', '+1 Boost Charm (first clear)')); }
      if (first && i === 5) { var gm = Math.round(100 * C.gemMult()); s.gems += gm; lines.push(M.rw('gems', '+' + gm + ' ◆ event finale')); }
      extra = '<div class="evm-result"><div class="evm-head">★ Reward ×' + m.total.toFixed(2) + (charmUsed ? ' · Boost Charm used (' + ev.charges + ' left)' : '') + '</div>' + breakdownHtml(m) + '<p class="hint">Streak: ' + ev.streak.n + ' day' + (ev.streak.n === 1 ? '' : 's') + ' (+' + Math.min(7, ev.streak.n) * VAL.streak + '% tomorrow if you play again)</p></div>' + extra;
      M.resultModal({ B: B, win: true, banner: 'VICTORY', title: e.stages[i] + ' cleared! ♡', lines: lines, extra: extra, xp: Math.round(25 * Math.pow(1.14, B.f - 1)), bond: 2,
        buttons: (i < 5 ? [{ label: 'Next stage ▶', cls: 'big', fn: function () { C.startBattle('event', i + 2); } }] : []).concat([{ label: 'Replay', fn: function () { C.startBattle('event', i + 1); } }, { label: 'Event', fn: function () { C.endBattleUI(); M.open('event'); } }]) });
    }
  };

  // ================================================================ badges (team select, roster, battle team row)
  function badgeFor(e, id, slot) {
    if (!isFeatured(e, id)) return '';
    var ex = id === e.hero, ent = S().roster[id], aw = ent ? ent.aw || 0 : 0, v = (ex ? VAL.excl : VAL.feat) * (1 + VAL.aw * aw) * (slot === 0 ? VAL.leader : 1);
    return '<span class="fbadge' + (ex ? ' ex' : '') + '" title="Event featured: +' + Math.round(v) + '% reward">★' + (ex ? 'EX' : '') + ' +' + Math.round(v) + '%</span>';
  }
  function decorate(view) {
    var e = current();
    if (view === 'heroines') {
      $$('#teamSlots .tslot[data-id]').forEach(function (n, i) { if (!n.querySelector('.fbadge')) n.insertAdjacentHTML('beforeend', badgeFor(e, n.dataset.id, C.team().indexOf(n.dataset.id))); });
      $$('#roster .card[data-id]').forEach(function (n) { if (!n.querySelector('.fbadge')) n.insertAdjacentHTML('beforeend', badgeFor(e, n.dataset.id, -1)); });
      var old = $('#evmHead'); if (old) old.remove(); var hs = $('#teamPower'); if (hs) { var m = mult(e); hs.insertAdjacentHTML('afterend', '<span id="evmHead" class="hint"> · ' + e.icon + ' event ' + chip(m) + '</span>'); }
    }
  }
  C.viewHooks.push(decorate);
  C.hooks.push(function (B, sel) {
    var e = current();
    $$('#teamRow .tslot[data-i]').forEach(function (n) { var i = +n.dataset.i, id = i === 5 ? (C.helperNow() || {}).id : C.team()[i]; if (id && !n.querySelector('.fbadge') && ((B && B.mode === 'event') || sel.mode === 'event')) n.insertAdjacentHTML('beforeend', badgeFor(e, id, i === 5 ? -1 : i).replace(/ \+\d+%/, '')); });
  });

  // ================================================================ hub page
  M.page('event', {
    name: 'Event', icon: '🎉', order: 15, color: '#ffd54a',
    get art() { return current().bg; },
    locked: function () { return S().highest < 2 ? 'Clear floor 2' : null; },
    sub: function () { var e = current(), m = mult(e); return e.icon + ' ' + e.name + ' · ×' + m.total.toFixed(2) + ' · ' + M.dur(endsAt() - M.now()) + ' left'; },
    dot: function () { var e = current(); return !isCleared(e, 5) || (!S().roster[e.hero] && coins(e) >= 1500) || S().ev.streak.day !== M.dkey(); },
    render: function (host) {
      var e = current(), s = S(), nx = nextEvent(), m = mult(e), team = C.team();
      var featHtml = [e.hero].concat(e.feat).map(function (id) {
        var own = s.roster[id], ex = id === e.hero, aw = own ? own.aw : 0, v = (ex ? VAL.excl : VAL.feat) * (1 + VAL.aw * aw), on = team.indexOf(id) >= 0;
        return '<div class="feat' + (own ? '' : ' unowned') + (on ? ' on' : '') + '" style="--c:' + D.EL[HERO[id].el].color + '">' + M.heroPic(id) + '<b>' + HERO[id].name + '</b><small>' + (ex ? 'EXCLUSIVE ' : 'Featured ') + '+' + Math.round(v) + '%</small><small>' + (own ? (on ? '✓ on team' : 'owned') : 'not owned') + '</small></div>';
      }).join('');
      var teamHtml = team.map(function (id, i) {
        if (!id || !s.roster[id]) return '<div class="tslot empty"></div>';
        var h = HERO[id]; return '<div class="tslot' + C.foil(s.roster[id].stars) + '" style="--c:' + D.EL[h.el].color + '">' + window.OS_ART.portrait(h) + (i === 0 ? '<span class="lead">L</span>' : '') + badgeFor(e, id, i) + '</div>';
      }).join('');
      host.innerHTML = '<div class="ev-hero" style="--c:' + e.color + ';--bg:url(\'' + OSAbs(e.bg) + '\')">' + M.heroPic(e.hero) + '<div><small>LIMITED EVENT · ends in <span data-until="' + endsAt() + '">' + M.dur(endsAt() - M.now()) + '</span></small><b>' + e.icon + ' ' + e.name + '</b><p>' + e.blurb + '</p><p class="hint">Next week: ' + nx.icon + ' ' + nx.name + '</p></div></div>' +
        '<div class="evm-panel glass"><div class="evm-top"><div><small>YOUR REWARD MULTIPLIER</small><b class="evm-big">×' + m.total.toFixed(2) + '</b><small>drops ×' + m.drop.toFixed(2) + '</small></div><button class="small" data-evm>Breakdown ⓘ</button></div>' + breakdownHtml(m) + '</div>' +
        '<h3>Team select <span class="hint">★ = featured · tap Edit to swap</span></h3><div class="ev-team"><div id="evTeamSlots">' + teamHtml + '</div><div class="ev-team-ctl">' +
        [0, 1, 2].map(function (p) { return '<button class="pchip' + (s.pi === p ? ' on' : '') + '" data-evp="' + p + '">Team ' + (p + 1) + '</button>'; }).join('') + '<button class="small" id="evEdit">Edit team ▶</button></div></div>' +
        '<h3>Featured heroines</h3><div class="feat-row">' + featHtml + '</div>' +
        '<div class="charm-row glass"><b>🎟 Boost Charms: ' + s.ev.charges + '</b><small>+50% reward for the next stage(s). First clears and the shop give charms.</small><label class="set"><input type="checkbox" id="evArm"' + (s.ev.arm ? ' checked' : '') + '> Auto-use</label></div>' +
        '<h3>Stages <span class="hint">' + e.icon + ' ' + fmt(coins(e)) + ' ' + e.cur + ' · streak ' + s.ev.streak.n + 'd</span></h3><div class="ev-stages">' + e.stages.map(function (n, i) {
          var cl = isCleared(e, i), lock = i > 0 && !isCleared(e, i - 1), est = Math.round((40 + 15 * i) * (cl ? 1 : 3) * m.total);
          return '<div class="ev-st' + (cl ? ' done' : '') + (lock ? ' locked' : '') + '"><span>' + (i + 1) + '</span><b>' + n + (i === 2 || i === 5 ? ' <span class="bosstag">BOSS</span>' : '') + '</b><small>Lv ' + stageF(i) + ' · ≈' + est + ' ' + e.icon + '</small><button class="small" data-evs="' + i + '"' + (lock ? ' disabled' : '') + '>' + (lock ? '🔒' : cl ? 'Replay' : 'Go') + '</button></div>';
        }).join('') + '</div>' +
        '<h3>' + e.icon + ' Event Shop</h3><div class="raid-shop">' + SHOP.map(function (it) {
          var left = it.lim - bought(e, it.k), dis = coins(e) < it.cost || left <= 0 || (it.k === 'limit' && !s.roster[e.hero]) || (it.k === 'hero' && s.roster[e.hero]);
          return '<button class="shop-item" data-evb="' + it.k + '"' + (dis ? ' disabled' : '') + '>' + (it.k === 'hero' ? M.heroPic(e.hero) : '') + '<b>' + (it.k === 'hero' ? HERO[e.hero].name : it.k === 'title' ? '“' + e.name + ' Star”' : it.name) + '</b><small>' + e.icon + ' ' + it.cost + ' · ' + left + ' left</small></button>';
        }).join('') + '</div>' +
        '<h3>Permanent upgrades <span class="hint">(kept forever, apply to every event)</span></h3><div class="raid-shop">' + Object.keys(PERM).map(function (k) {
          var p = PERM[k], l = s.ev.perm[k] || 0, mx = l >= p.max;
          return '<button class="shop-item" data-evpm="' + k + '"' + (mx || coins(e) < p.cost(l) ? ' disabled' : '') + '><b>' + p.name + ' Lv' + l + '/' + p.max + '</b><small>' + p.desc + '</small><small>' + (mx ? 'MAX' : e.icon + ' ' + p.cost(l)) + '</small></button>';
        }).join('') + '</div><p class="hint">Events rotate every Monday (local time): Winter Festival → Harvest Moon Matsuri → Starfall Gala. Gold upgrades (Quests → Upgrades → Modes) and the Grand Archive prestige add on top.</p>';
      $$('[data-evs]').forEach(function (b) { b.onclick = function () { M.startMode('event', +b.dataset.evs + 1); }; });
      $$('[data-evb]').forEach(function (b) { b.onclick = function () { if (buy(e, b.dataset.evb)) C.renderAll(); }; });
      $$('[data-evpm]').forEach(function (b) { b.onclick = function () { if (buyPerm(e, b.dataset.evpm)) C.renderAll(); }; });
      $$('[data-evp]').forEach(function (b) { b.onclick = function () { s.pi = +b.dataset.evp; C.sfx('click'); C.save(); C.renderAll(); }; });
      $('#evEdit').onclick = function () { C.switchView('heroines'); };
      $('#evArm').onchange = function () { s.ev.arm = this.checked; C.save(); M.render(); };
    }
  });
  window.OSEvents = { EVENTS: EVENTS, current: current, nextEvent: nextEvent, endsAt: endsAt, buy: buy, buyPerm: buyPerm, coins: coins, isCleared: isCleared, mult: mult, VAL: VAL, isFeatured: isFeatured, PERM: PERM };
})();
