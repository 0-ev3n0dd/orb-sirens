/* Orb Sirens v2.0 - World Boss: daily shared HP pool, local-midnight reset, limited attempts, milestones, simulated rival leaderboard. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes, Mech = M.Mech;
  function S() { return C.S; }
  function wb(id, day, name, title, el, cal, m, tl) { return { id: id, day: day, name: name, title: title, el: el, calamity: cal, m: m, phases: [{ at: 1, name: cal ? 'Calamity' : 'Rampage', tl: tl }], art: 'assets/worldboss/' + id + '.jpg' }; }
  var BOSSES = [
    wb('wb_omega', 0, 'Omega', 'Calamity of the End', 'dark', true,
      { obl: { k: 'tb', name: 'Oblivion', pct: 0.62 }, nul: { k: 'cloud', name: 'Null Field', n: 10 }, ent: { k: 'poi', name: 'Entropy', n: 8 }, last: { k: 'check', name: 'Last Light', el: 'light', need: 7 }, ann: { k: 'rw', name: 'Annihilate', pct: 0.3 } },
      ['nul', 'obl', 'ent', 'last', 'ann', 'obl']),
    wb('wb_glacius', 1, 'Glacius', 'The Frozen Colossus', 'water', false,
      { br: { k: 'rw', name: 'Frost Breath', pct: 0.2 }, pri: { k: 'jam', name: 'Glacial Prison', n: 6 }, perm: { k: 'shield', name: 'Permafrost', n: 5, t: 1 }, stomp: { k: 'auto', name: 'Ice Stomp', pct: 0.12 } },
      ['stomp', 'pri', 'br', 'perm', 'stomp', 'br']),
    wb('wb_gaia', 2, 'Gaia', 'Mountain-Shell Titan', 'wood', false,
      { slam: { k: 'tb', name: 'Tectonic Slam', pct: 0.5 }, spore: { k: 'poi', name: 'Spore Bloom', n: 6 }, quake: { k: 'auto', name: 'Aftershock', pct: 0.12 }, moss: { k: 'barrier', name: 'Moss Armor', t: 1 } },
      ['quake', 'slam', 'spore', 'moss', 'quake', 'slam']),
    wb('wb_archon', 3, 'Archon', 'Judge of a Thousand Suns', 'light', false,
      { halo: { k: 'barrier', name: 'Halo Barrier', t: 1 }, judge: { k: 'check', name: 'Judgement', el: 'dark', need: 6 }, smite: { k: 'auto', name: 'Smite', pct: 0.13 }, ray: { k: 'rw', name: 'Radiant Ray', pct: 0.22 } },
      ['smite', 'judge', 'halo', 'ray', 'smite', 'judge']),
    wb('wb_kraken', 4, 'Kraken', 'Terror of the Black Sea', 'dark', false,
      { ink: { k: 'cloud', name: 'Ink Storm', n: 9 }, crush: { k: 'tb', name: 'Crushing Tentacles', pct: 0.55 }, whirl: { k: 'combos', name: 'Whirlpool', need: 5 }, lash: { k: 'auto', name: 'Lash', pct: 0.12 } },
      ['ink', 'lash', 'crush', 'whirl', 'ink', 'crush']),
    wb('wb_ragnafyre', 5, 'Ragnafyre', 'Dragon of the Last Dawn', 'fire', false,
      { inf: { k: 'rw', name: 'Inferno', pct: 0.25 }, ash: { k: 'seal', name: 'Ash Seal', el: 'heal', t: 2 }, met: { k: 'tb', name: 'Meteor Dive', pct: 0.6 }, claw: { k: 'auto', name: 'Claw', pct: 0.12 } },
      ['claw', 'ash', 'met', 'inf', 'claw', 'met']),
    wb('wb_nova', 6, 'Nova', 'Calamity of the Stars', 'light', true,
      { sup: { k: 'rw', name: 'Supernova', pct: 0.3 }, star: { k: 'jam', name: 'Starfall', n: 8 }, grav: { k: 'check', name: 'Gravity Well', el: 'dark', need: 7 }, hor: { k: 'shield', name: 'Event Horizon', n: 6, t: 1 }, ray: { k: 'tb', name: 'Gamma Ray', pct: 0.6 } },
      ['star', 'ray', 'grav', 'hor', 'sup', 'ray'])
  ];
  D.WORLD_BOSSES = BOSSES.map(function (b) { return { id: b.id, name: b.name, art: b.art }; });
  var RIVALS = ['Kirara', 'Hoshino', 'BladeOfDawn', 'Mochi_Tank', 'Ser Gawain', 'LunaLala', 'ReaperRei', 'Yuzu', 'Captain Ren', 'SoraSky', 'NightOwl', 'KitsuneKai'];
  var MILE = [{ x: 4, r: { gold: 1 } }, { x: 10, r: { medals: 30 } }, { x: 18, r: { gems: 50 } }, { x: 28, r: { medals: 60, gear: 3 } }, { x: 40, r: { gems: 100 } }, { x: 60, r: { medals: 120, gear: 4 } }];

  function today() { var d = new Date(M.now()); return BOSSES.filter(function (b) { return b.day === d.getDay(); })[0]; }
  function W() {
    var w = S().wb, k = M.dkey();
    // v4.4.2: the shared pool, milestones and simulated rival hunters follow a grounded mortal curve (world progression), never the
    // player's Ascension damage. Saves inflated by the old rubber-banding are clamped on load, without waiting for midnight.
    if (w.day !== k) { w.day = k; w.att = 0; w.bonus = 0; w.dmg = 0; w.claimed = {}; w.est = wbBase(); w.felled = false; }
    if (!w.est) w.est = wbBase();
    if (!isFinite(w.est) || w.est > wbCap()) w.est = wbBase();
    return w;
  }
  function wbCap() { return Math.min(1e10, M.mortalPower()); }
  function wbBase() { var cap = wbCap(), p = Math.max(M.estDamage() || 0, S().stats.dpt || 0); if (!(p > 0) || !isFinite(p)) p = cap; return Math.max(1, Math.min(p, cap)); }
  function boss() { return today(); }
  function poolMax() { var w = W(); return Math.round(w.est * 600 * (boss().calamity ? 1.5 : 1)); }
  function dayFrac() { var t = M.now(), s = M.dayStart(t); return Math.min(1, Math.max(0, (t - s) / M.DAY)); }
  function othersDmg() { return Math.round(poolMax() * 0.9 * Math.pow(dayFrac(), 1.2)); }
  function remaining() { return Math.max(0, poolMax() - othersDmg() - W().dmg); }
  function maxAttempts() { var w = W(); return 3 + w.bonus; }
  function attemptsLeft() { var w = W(); return maxAttempts() - w.att; }
  function turnLimit() { return boss().calamity ? 7 : 6; }
  function mileVal(i) { return Math.round(W().est * MILE[i].x * (boss().calamity ? 1.3 : 1)); }
  function rivals() {
    var w = W(), R = M.rng(M.hash('wb:' + w.day)), exp = w.est * 20, fr = dayFrac();
    return RIVALS.map(function (n, i) {
      var fin = exp * (0.45 + R() * 2.2), hourNoise = M.rng(M.hash(n + w.day + Math.floor(fr * 24)))();
      return { name: n, dmg: Math.round(fin * Math.pow(fr, 1.1) * (0.92 + hourNoise * 0.08)) };
    });
  }
  function board() {
    var list = rivals().concat([{ name: 'You', dmg: W().dmg, you: true }]);
    list.sort(function (a, b) { return b.dmg - a.dmg; });
    return list;
  }
  function rankOfYou() { var b = board(); for (var i = 0; i < b.length; i++) if (b[i].you) return i + 1; return b.length; }
  function grantMilestones(out) {
    var w = W(), s = S();
    MILE.forEach(function (m, i) {
      if (w.claimed[i] || w.dmg < mileVal(i)) return;
      w.claimed[i] = 1;
      var r = m.r, t = 'Milestone ' + (i + 1) + ': ';
      if (r.gold) { var g = Math.round(C.idleRate() * 1800 + 5000); s.gold += g; t += '+' + fmt(g) + ' ●'; }
      if (r.medals) { s.medals += r.medals; t += '+' + r.medals + ' ☄'; }
      if (r.gems) { s.gems += r.gems; t += '+' + r.gems + ' ◆'; }
      if (r.gear) { var gg = C.makeGear(C.pick(['weapon', 'armor', 'charm']), r.gear); C.addGear(gg); t += ' + ' + gg.name; }
      out.push(M.rw('gems', t));
    });
  }

  C.MODES.wb = {
    floorValue: function () { return Math.max(8, Math.min(45, S().highest + 3)); },
    canStart: function () { if (attemptsLeft() <= 0) return 'No World Boss attempts left today.'; if (remaining() <= 0) return 'The World Boss has fallen today. Back at midnight!'; return null; },
    makeWaves: function (x, f) {
      var b = boss(), e = C.mkEnemy({ id: b.id, name: b.name, title: b.title + (b.calamity ? ' · CALAMITY' : ''), el: b.el, art: b.art, hp: 1, atk: 1, cd: 1, pat: ['atk'] }, f, { hp: 1, atk: 1 }, true);
      e.max = poolMax(); e.hp = remaining(); e.wb = true;
      return { waves: [[e]], realm: M.realmFor(b.el, 'assets/bg/worldboss.jpg', 'World Boss'), el: b.el };
    },
    label: function () {
      var b = boss();
      return { title: 'World Boss · ' + b.name + (b.calamity ? ' <span class="savtag">CALAMITY</span>' : ''), realm: M.realmFor(b.el, 'assets/bg/worldboss.jpg', 'World Boss'), boss: true,
        desc: '<b class="bosstag">WORLD BOSS</b> ' + b.name + ', ' + b.title + '<br>' + turnLimit() + '-turn damage race against a shared daily HP pool. Attempts left: ' + attemptsLeft() + '/' + maxAttempts() + '.',
        sub: 'Attempts ' + attemptsLeft() + '/' + maxAttempts() };
    },
    onStart: function (B) {
      var w = W(); w.att++; w.runs = (w.runs || 0) + 1;
      S().stats.wbRuns = (S().stats.wbRuns || 0) + 1; C.track('wb', 1);
      B.wbStart = B.enemies[0].hp; B.raceDmg = 0; B.turnLimit = turnLimit();
      Mech.setup(B, B.enemies[0], boss(), { noPhaseCap: true });
      B.enemies[0].phaseTxt = boss().calamity ? 'CALAMITY' : 'Shared HP'; B.enemies[0].ticks = [];
    },
    intro: async function (B) {
      var b = B.enemies[0]; C.phase = 'locked';
      await FX.cutIn(document.getElementById('view-battle'), '<img src="' + b.art + '" alt="">', boss().calamity ? 'CALAMITY WORLD BOSS' : 'WORLD BOSS', b.name, D.EL[b.el].color);
      if (C.bossIntroFn) await C.bossIntroFn(b);
    },
    beforeEnemies: async function (B) { await Mech.step(B); },
    afterTurn: async function (B) { if (B.turn >= B.turnLimit) finish(B, 'time'); },
    orbPool: function (B) { return Mech.orbPool(B); },
    waveExtra: function (B) { return ' · ⌛ ' + Math.max(0, B.turnLimit - B.turn) + ' left'; },
    victory: function (B) { finish(B, 'kill'); },
    defeat: function (B) { finish(B, 'wipe'); }
  };
  function finish(B, why) {
    B.over = true; C.phase = 'idle';
    var w = W(), s = S(), b = B.enemies.filter(function (e) { return e.wb; })[0], dmg = Math.max(Math.round(B.raceDmg || 0), Math.max(0, Math.round(B.wbStart - b.hp)));
    var rankBefore = rankOfYou();
    w.dmg += dmg; w.total = (w.total || 0) + dmg; if (dmg > w.best) w.best = dmg;
    var medals = Math.round(Math.min(80, 10 + Math.floor(dmg / w.est) * 2) * (boss().calamity ? 1.5 : 1));
    medals = Math.round(medals * C.modeMult('wb')); s.medals += medals;
    var lines = [M.rw('gems', '💥 ' + fmt(dmg) + ' damage'), M.rw('gems', '+' + medals + ' ☄ Medals')];
    if (why === 'kill') { w.kills = (w.kills || 0) + 1; w.felled = true; s.gems += 200; lines.push(M.rw('gems', 'FINAL BLOW +200 ◆')); M.giveTitle('wb_slayer', 'Calamity Slayer'); }
    grantMilestones(lines);
    if (why !== 'wipe') C.sfx('victory'); else C.sfx('defeat');
    var rk = rankOfYou(), top = board().slice(0, 5);
    if (rk === 1) M.giveTitle('wb_top', 'Top Hunter');
    M.resultModal({ B: B, win: why !== 'wipe', banner: why === 'kill' ? 'FELLED!' : why === 'wipe' ? 'KNOCKED OUT' : 'TIME UP', title: boss().name + ' · attempt ' + w.att + '/' + maxAttempts(),
      lines: lines, xp: Math.round(25 * Math.pow(1.14, B.f - 1)), bond: 1,
      extra: '<p class="hint">Today: ' + fmt(w.dmg) + ' total · rank #' + rk + (rk < rankBefore ? ' (▲' + (rankBefore - rk) + ')' : '') + ' of ' + board().length + ' · pool ' + Math.round(remaining() / poolMax() * 100) + '% left</p>' +
        '<div class="wb-mini">' + top.map(function (r, i) { return '<div class="' + (r.you ? 'you' : '') + '"><span>#' + (i + 1) + '</span><b>' + r.name + '</b><i>' + fmt(r.dmg) + '</i></div>'; }).join('') + '</div><p class="hint">Rivals are simulated locally, not online players.</p>',
      buttons: [{ label: 'World Boss ▶', cls: 'big', fn: function () { C.endBattleUI(); M.open('worldboss'); } }].concat(attemptsLeft() > 0 && remaining() > 0 ? [{ label: 'Retry', fn: function () { C.startBattle('wb', 1); } }] : []) });
  }
  function shopBuy(k) {
    var s = S();
    if (k === 'hero') { if (s.medals < 1000) return; s.medals -= 1000; C.toast(M.giveHero('brynja')); }
    else if (k === 'gear') { if (s.medals < 400) return; s.medals -= 400; var g = C.makeGear(C.pick(['weapon', 'armor', 'charm']), 4); C.addGear(g); C.toast('Got ' + g.name); }
    else if (k === 'gems') { if (s.medals < 150) return; s.medals -= 150; s.gems += 100; C.toast('+100 ◆'); }
    else if (k === 'mats') { if (s.medals < 80) return; s.medals -= 80; D.ATTR.forEach(function (e) { s.mats[e] += 25; }); C.toast('+25 Essence each'); }
    else if (k === 'att') { var w = W(); if (w.bonus >= 2 || s.gems < 60) return; s.gems -= 60; w.bonus++; C.toast('+1 attempt today'); }
    else if (k === 'tok') { var w2 = W(); if (!w2.bonusToken || w2.bonus >= 3) return; w2.bonusToken--; w2.bonus++; C.toast('Attempt ticket used: +1 attempt'); }
    C.sfx('coin'); C.save(); C.renderAll();
  }
  M.page('worldboss', {
    name: 'World Boss', icon: '☄', order: 20, color: '#ff8a3d', art: 'assets/bg/worldboss.jpg',
    locked: function () { return S().highest < 5 ? 'Clear floor 5' : null; },
    sub: function () { var b = boss(); return b.name + (b.calamity ? ' (Calamity)' : '') + ' · ' + attemptsLeft() + '/' + maxAttempts() + ' attempts'; },
    dot: function () { return attemptsLeft() > 0 && remaining() > 0; },
    render: function (host) {
      var b = boss(), w = W(), s = S(), pm = poolMax(), rem = remaining(), pct = rem / pm * 100, rk = rankOfYou(), list = board();
      var week = [1, 2, 3, 4, 5, 6, 0].map(function (d) { var x = BOSSES.filter(function (y) { return y.day === d; })[0]; return '<span class="' + (x === b ? 'on' : '') + (x.calamity ? ' cal' : '') + '">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d] + '<b>' + x.name + '</b></span>'; }).join('');
      host.innerHTML = '<div class="wb-hero' + (b.calamity ? ' cal' : '') + '" style="--c:' + D.EL[b.el].color + '"><img src="' + b.art + '" alt=""><div class="wb-info"><small>' + (b.calamity ? '⚠ WEEKEND CALAMITY' : 'TODAY\u2019S WORLD BOSS') + '</small><b>' + b.name + '</b><i>' + b.title + '</i>' +
        '<div class="wb-pool"><div style="width:' + pct.toFixed(2) + '%"></div><span>' + fmt(rem) + ' / ' + fmt(pm) + ' shared HP</span></div>' +
        '<p class="hint">Resets at local midnight in <span data-until="' + M.midnight() + '">' + M.dur(M.midnight() - M.now()) + '</span> · ' + turnLimit() + ' turns per attempt</p></div></div>' +
        '<div class="wb-actions"><button id="wbGo" class="big"' + (attemptsLeft() <= 0 || rem <= 0 ? ' disabled' : '') + '>Attack! (' + attemptsLeft() + '/' + maxAttempts() + ')</button>' +
        '<button id="wbBuy" class="small ghost"' + (w.bonus >= 2 || s.gems < 60 ? ' disabled' : '') + '>+1 attempt ◆60 (' + (2 - Math.min(2, w.bonus)) + ' left)</button>' + (w.bonusToken ? '<button id="wbTok" class="small">Use attempt ticket (' + w.bonusToken + ')</button>' : '') + '</div>' +
        '<div class="wb-week">' + week + '</div>' +
        '<h3>Your damage today: ' + fmt(w.dmg) + ' <span class="hint">best single attempt ' + fmt(w.best || 0) + '</span></h3><div class="wb-miles">' +
        MILE.map(function (m, i) { var v = mileVal(i), got = w.claimed[i], p = Math.min(100, w.dmg / v * 100); var r = m.r; var lbl = (r.gold ? 'Gold' : '') + (r.medals ? r.medals + ' ☄' : '') + (r.gems ? r.gems + ' ◆' : '') + (r.gear ? ' + ' + D.GEAR.rar[r.gear].name + ' gear' : ''); return '<div class="wbm' + (got ? ' got' : '') + '"><div class="wbm-bar"><i style="width:' + p + '%"></i></div><small>' + fmt(v) + '</small><b>' + lbl + '</b></div>'; }).join('') + '</div>' +
        '<h3>Leaderboard <span class="hint">you are #' + rk + '</span></h3><p class="hint">⚠ Simulated rival hunters, generated on this device. Not online players. Their damage grows through the day.</p><div class="wb-board">' +
        list.map(function (r, i) { return '<div class="' + (r.you ? 'you' : '') + '"><span>#' + (i + 1) + '</span><b>' + r.name + (r.you ? ' ♡' : '') + '</b><i>' + fmt(r.dmg) + '</i></div>'; }).join('') + '</div>' +
        '<h3>☄ Medal Shop <span class="hint">' + fmt(s.medals) + ' ☄</span></h3><div class="raid-shop">' +
        '<button class="shop-item" data-wbs="hero"' + (s.medals < 1000 ? ' disabled' : '') + '>' + M.heroPic('brynja') + '<b>Brynja</b><small>☄ 1000 · exclusive</small></button>' +
        '<button class="shop-item" data-wbs="gear"' + (s.medals < 400 ? ' disabled' : '') + '><b>Mythic gear</b><small>☄ 400</small></button>' +
        '<button class="shop-item" data-wbs="gems"' + (s.medals < 150 ? ' disabled' : '') + '><b>◆ 100</b><small>☄ 150</small></button>' +
        '<button class="shop-item" data-wbs="mats"' + (s.medals < 80 ? ' disabled' : '') + '><b>Essence ×25 each</b><small>☄ 80</small></button></div>';
      $('#wbGo').onclick = function () { M.startMode('wb', 1); };
      $('#wbBuy').onclick = function () { shopBuy('att'); };
      if ($('#wbTok')) $('#wbTok').onclick = function () { shopBuy('tok'); };
      $$('[data-wbs]').forEach(function (n) { n.onclick = function () { shopBuy(n.dataset.wbs); }; });
    }
  });
  window.OSWorldBoss = { BOSSES: BOSSES, today: today, W: W, poolMax: poolMax, remaining: remaining, attemptsLeft: attemptsLeft, maxAttempts: maxAttempts, board: board, rivals: rivals, mileVal: mileVal, turnLimit: turnLimit, othersDmg: othersDmg, rankOfYou: rankOfYou };
})();
