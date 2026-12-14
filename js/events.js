/* Orb Sirens v2.0 - Limited-time events: weekly rotation by real date, stage sets, event currency shops, event heroines. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes;
  function S() { return C.S; }
  var EVENTS = [
    { id: 'winter', name: 'Winter Festival', icon: '❄', cur: 'Snowflakes', el: 'water', hero: 'yukihime', bg: 'assets/bg/onsen.jpg', color: '#8ad8ff',
      blurb: 'Snow lanterns over the onsen. Yukihime\u2019s festival, with mischief from the Frost Leviathan.', boss: { id: 'ev_frost', name: 'Frost Leviathan', title: 'Festival Crasher', el: 'water', art: 'assets/raids/leviathan.jpg' },
      stages: ['Snowball Skirmish', 'Ice Sculpture Thieves', 'Frozen Bathhouse', 'Lantern Path', 'Aurora Bridge', 'Frost Leviathan'] },
    { id: 'harvest', name: 'Harvest Moon Matsuri', icon: '🏮', cur: 'Lanterns', el: 'fire', hero: 'momiji', bg: 'assets/bg/caldera.jpg', color: '#ff9a3d',
      blurb: 'Fox-fire dances and festival stalls. Momiji leads the parade, but a Harvest Salamander wants the lanterns.', boss: { id: 'ev_salamander', name: 'Harvest Salamander', title: 'Lantern Glutton', el: 'fire', art: 'assets/raids/salamandra.jpg' },
      stages: ['Stall Brawl', 'Goldfish Scoop Panic', 'Taiko Troubles', 'Fox-fire Alley', 'Moon Viewing Hill', 'Harvest Salamander'] },
    { id: 'starfall', name: 'Starfall Gala', icon: '✦', cur: 'Stardust', el: 'light', hero: 'stella', bg: 'assets/bg/spire.jpg', color: '#ffe066',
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
  var SHOP = [
    { k: 'hero', name: 'Event heroine', cost: 1500, lim: 1 }, { k: 'limit', name: 'Heroine Limit ✦', cost: 800, lim: 3 }, { k: 'gems', name: '◆ 100', cost: 250, lim: 5 },
    { k: 'gear', name: 'Legendary gear', cost: 400, lim: 3 }, { k: 'mats', name: 'Essence ×30 each', cost: 100, lim: 10 }, { k: 'title', name: 'Event title', cost: 1000, lim: 1 }
  ];
  function bought(e, k) { return S().ev.bought[runKey(e) + ':' + k] || 0; }
  function buy(e, k) {
    var s = S(), it = SHOP.filter(function (x) { return x.k === k; })[0];
    if (!it || coins(e) < it.cost || bought(e, k) >= it.lim) return false;
    if (k === 'limit' && !s.roster[e.hero]) return false;
    if (k === 'hero' && s.roster[e.hero]) return false;
    s.ev.coins[e.id] -= it.cost; s.ev.bought[runKey(e) + ':' + k] = bought(e, k) + 1;
    if (k === 'hero' || k === 'limit') C.toast(M.giveHero(e.hero));
    if (k === 'gems') s.gems += 100;
    if (k === 'gear') { var g = C.makeGear(C.pick(['weapon', 'armor', 'charm']), 3); C.addGear(g); C.toast('Got ' + g.name); }
    if (k === 'mats') D.ATTR.forEach(function (x) { s.mats[x] += 30; });
    if (k === 'title') M.giveTitle('ev_' + e.id, e.name + ' Star');
    C.sfx('coin'); C.save(); return true;
  }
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
    label: function (s) { var i = s - 1, e = current(); return { title: e.icon + ' ' + e.name + ' · ' + (i + 1) + '/6', realm: M.realmFor(e.el, e.bg, e.name), boss: i === 2 || i === 5, desc: '<b>' + e.stages[i] + '</b> · earn ' + e.icon + ' ' + e.cur + ' for the event shop.', sub: e.cur + ': ' + coins(e) }; },
    victory: function (B) {
      var e = current(), s = S(), i = B.floor - 1, k = runKey(e) + ':' + i, first = !s.ev.cleared[k];
      s.ev.cleared[k] = 1; C.track('event', 1);
      var c = (40 + 15 * i) * (first ? 3 : 1); s.ev.coins[e.id] = coins(e) + c;
      var g = Math.round(50 * Math.pow(1.16, B.f - 1) * C.goldMult()); s.gold += g;
      var lines = [M.rw('gems', '+' + c + ' ' + e.icon + ' ' + e.cur + (first ? ' (first clear ×3)' : '')), M.rw('gold', '+' + fmt(B.gold + g) + ' ●')];
      if (first && i === 5) { s.gems += 100; lines.push(M.rw('gems', '+100 ◆ event finale')); }
      M.resultModal({ B: B, win: true, banner: 'VICTORY', title: e.stages[i] + ' cleared! ♡', lines: lines, xp: Math.round(25 * Math.pow(1.14, B.f - 1)), bond: 2,
        buttons: (i < 5 ? [{ label: 'Next stage ▶', cls: 'big', fn: function () { C.startBattle('event', i + 2); } }] : []).concat([{ label: 'Replay', fn: function () { C.startBattle('event', i + 1); } }, { label: 'Event', fn: function () { C.endBattleUI(); M.open('event'); } }]) });
    }
  };
  M.page('event', {
    name: 'Event', icon: '🎉', order: 15, color: '#ffd54a',
    get art() { return current().bg; },
    locked: function () { return S().highest < 2 ? 'Clear floor 2' : null; },
    sub: function () { var e = current(); return e.icon + ' ' + e.name + ' · ' + M.dur(endsAt() - M.now()) + ' left'; },
    dot: function () { var e = current(); return !isCleared(e, 5) || (!S().roster[e.hero] && coins(e) >= 1500); },
    render: function (host) {
      var e = current(), s = S(), nx = nextEvent();
      host.innerHTML = '<div class="ev-hero" style="--c:' + e.color + ';--bg:url(\'' + OSAbs(e.bg) + '\')">' + M.heroPic(e.hero) + '<div><small>LIMITED EVENT · ends in <span data-until="' + endsAt() + '">' + M.dur(endsAt() - M.now()) + '</span></small><b>' + e.icon + ' ' + e.name + '</b><p>' + e.blurb + '</p><p class="hint">Featured heroine: <b>' + HERO[e.hero].name + '</b>, ' + HERO[e.hero].title + ' (event exclusive). Next week: ' + nx.icon + ' ' + nx.name + '</p></div></div>' +
        '<h3>Stages <span class="hint">' + e.icon + ' ' + fmt(coins(e)) + ' ' + e.cur + '</span></h3><div class="ev-stages">' + e.stages.map(function (n, i) {
          var cl = isCleared(e, i), lock = i > 0 && !isCleared(e, i - 1);
          return '<div class="ev-st' + (cl ? ' done' : '') + (lock ? ' locked' : '') + '"><span>' + (i + 1) + '</span><b>' + n + (i === 2 || i === 5 ? ' <span class="bosstag">BOSS</span>' : '') + '</b><small>Lv ' + stageF(i) + ' · +' + (40 + 15 * i) + (cl ? '' : '×3') + ' ' + e.icon + '</small><button class="small" data-evs="' + i + '"' + (lock ? ' disabled' : '') + '>' + (lock ? '🔒' : cl ? 'Replay' : 'Go') + '</button></div>';
        }).join('') + '</div>' +
        '<h3>' + e.icon + ' Event Shop</h3><div class="raid-shop">' + SHOP.map(function (it) {
          var left = it.lim - bought(e, it.k), dis = coins(e) < it.cost || left <= 0 || (it.k === 'limit' && !s.roster[e.hero]) || (it.k === 'hero' && s.roster[e.hero]);
          return '<button class="shop-item" data-evb="' + it.k + '"' + (dis ? ' disabled' : '') + '>' + (it.k === 'hero' ? M.heroPic(e.hero) : '') + '<b>' + (it.k === 'hero' ? HERO[e.hero].name : it.k === 'title' ? '“' + e.name + ' Star”' : it.name) + '</b><small>' + e.icon + ' ' + it.cost + ' · ' + left + ' left</small></button>';
        }).join('') + '</div><p class="hint">Events rotate every Monday (local time): Winter Festival → Harvest Moon Matsuri → Starfall Gala. Currency carries over to the next time the event returns.</p>';
      $$('[data-evs]').forEach(function (b) { b.onclick = function () { M.startMode('event', +b.dataset.evs + 1); }; });
      $$('[data-evb]').forEach(function (b) { b.onclick = function () { if (buy(e, b.dataset.evb)) C.renderAll(); }; });
    }
  });
  window.OSEvents = { EVENTS: EVENTS, current: current, nextEvent: nextEvent, endsAt: endsAt, buy: buy, coins: coins, isCleared: isCleared };
})();
