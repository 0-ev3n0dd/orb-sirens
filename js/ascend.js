/* Orb Sirens v4.0.0 - long-term progression: Paragon, Constellations, Relics, gear Tempering, Season track, Mythic Altar, Boss Gauntlet.
   Every permanent bonus is reported to game.js through Core.bonuses as a percentage; nothing here touches damage code. All of it survives Rebirth. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes, ART = window.OS_ART;
  function S() { return C.S; }
  var LABEL = { atk: 'ATK', hp: 'HP', rcv: 'RCV', crit: 'crit chance', critd: 'crit damage', combo: 'combo damage', boss: 'boss damage', skill: 'skill power', lead: 'leader bonus', dual: 'second strike', bossx: 'boss-mode damage (Raids, World Boss, Gauntlet & bosses)', scritd: 'Super Crit damage', dust: 'Stardust', cores: 'Relic Cores', soul: 'Soul gain', gold: 'gold', idle: 'idle gold', xp: 'XP', gem: 'gem rewards', ess: 'Essence', mode: 'mode rewards', time: 's move time' };
  function bonusText(k, v) { v = Math.round(v * 100) / 100; return k === 'time' ? '+' + (v / 100).toFixed(2).replace(/0$/, '') + 's move time' : '+' + v + '% ' + LABEL[k]; }
  function bar(p) { return '<div class="v4bar"><i style="width:' + Math.max(0, Math.min(100, p)).toFixed(1) + '%"></i></div>'; }
  C.v4 = { bar: bar, bonusText: bonusText, LABEL: LABEL };
  function done(msg, snd) { C.dirty(); C.sfx(snd || 'coin'); C.save(); C.renderAll(); if (msg) C.toast(msg); C.checkAch(); }

  // ================================================================ Paragon: endless account levels fed by battle XP
  // v4.3.0: 6 new stats (boss-mode damage, Super Crit damage, Stardust, Relic Cores, Soul gain, Skill power), crit cap 100 -> 200 points
  var PARA = [['atk', 1, 0], ['hp', 1, 0], ['rcv', 1, 0], ['crit', 0.25, 200], ['critd', 1, 0], ['boss', 1, 0], ['gold', 3, 0], ['xp', 2, 0],
    ['bossx', 2, 0], ['scritd', 2, 0], ['dust', 1, 0], ['cores', 1, 0], ['soul', 0.5, 0], ['skill', 1, 0]];
  var PARA_NEW = { bossx: 1, scritd: 1, dust: 1, cores: 1, soul: 1, skill: 1 };
  var PQ = [['1', '+1'], ['10', '+10'], ['100', '+100'], ['max', 'Max']], pq = '1';
  try { var pq0 = sessionStorage.getItem('orbSirens.paraQty'); if (PQ.some(function (q) { return q[0] === pq0; })) pq = pq0; } catch (e) { }
  function paraRoom(d) { var p = S().para, free = p.lvl - paraSpent(), n = pq === 'max' ? free : Math.min(+pq, free); if (d[2]) n = Math.min(n, d[2] - (p.pts[d[0]] || 0)); return Math.max(0, n); }
  function paraAuto() { var p = S().para, free = p.lvl - paraSpent(), open = PARA.filter(function (d) { return !d[2] || (p.pts[d[0]] || 0) < d[2]; }), given = 0, guard = 0;
    while (free > 0 && open.length && guard++ < 1000) { var per = Math.max(1, Math.floor(free / open.length)); open.forEach(function (d) { if (free <= 0) return; var n = Math.min(per, free); if (d[2]) n = Math.min(n, d[2] - (p.pts[d[0]] || 0)); if (n <= 0) return; p.pts[d[0]] = (p.pts[d[0]] || 0) + n; free -= n; given += n; }); open = open.filter(function (d) { return !d[2] || (p.pts[d[0]] || 0) < d[2]; }); }
    return given; }
  function paraNeed(l) { return Math.round(400 * Math.pow(1.105, l)); }
  function paraSpent() { var p = S().para.pts, n = 0; for (var k in p) n += p[k]; return n; }
  C.onXp = function (x) {
    if (C.peak() < 10) return; paraAdd(x * (C.paraMult ? C.paraMult() : 1));
  };
  // v4.2.0: raw Paragon XP (Soul Exchange tome); returns levels gained
  function paraAdd(x) {
    var p = S().para; p.xp += Math.round(x); var up = 0, guard = 0;
    while (p.xp >= paraNeed(p.lvl) && guard++ < 2000) { p.xp -= paraNeed(p.lvl); p.lvl++; up++; }
    if (up) { C.dirty(); setTimeout(function () { C.toast('Paragon level ' + p.lvl + ' · ' + (p.lvl - paraSpent()) + ' point' + (p.lvl - paraSpent() === 1 ? '' : 's') + ' to spend'); }, 1400); }
    return up;
  }
  C.paraAdd = paraAdd; C.paraNeed = paraNeed;
  C.bonuses.push(function (s) { var o = {}; PARA.forEach(function (d) { var n = (s.para.pts[d[0]] || 0); o[d[0]] = (d[2] ? Math.min(n, d[2]) : n) * d[1]; }); return o; });
  function paraHtml() {
    var p = S().para, free = p.lvl - paraSpent(), need = paraNeed(p.lvl);
    return '<div class="v4head"><div><b class="v4num">' + p.lvl + '</b><span>Paragon level</span></div><div class="grow">' + bar(p.xp / need * 100) + '<small>' + fmt(p.xp) + ' / ' + fmt(need) + ' XP</small></div><div><b class="v4num' + (free ? ' hot' : '') + '">' + free + '</b><span>points</span></div></div>' +
      '<p class="hint">Battle XP fills this bar once you clear floor 10. Heroines at their level cap pass on their full share. There is no maximum.</p>' +
      '<div class="para-bar"><div class="seg ss-qty para-qty">' + PQ.map(function (q) { return '<button data-pq="' + q[0] + '" class="' + (pq === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>' +
      '<button id="ppAuto" class="small"' + (free > 0 ? '' : ' disabled') + '>Auto-Spend</button><button id="ppReset" class="ghost small"' + (paraSpent() ? '' : ' disabled') + '>Respec (free)</button></div>' +
      '<div class="v4grid para-grid">' + PARA.map(function (d) {
        var n = p.pts[d[0]] || 0, cap = d[2] && n >= d[2], k = paraRoom(d);
        return '<div class="v4card' + (PARA_NEW[d[0]] ? ' pnew' : '') + '"><div><b>' + bonusText(d[0], n * d[1]) + '</b><small>' + fmt(n) + (d[2] ? '/' + d[2] : '') + ' points · +' + d[1] + '% each' + (PARA_NEW[d[0]] ? ' · <i class="newtag">NEW</i>' : '') + '</small></div><div class="v4btns"><button class="small" data-pp="' + d[0] + '"' + (k < 1 || cap ? ' disabled' : '') + '>' + (cap ? 'MAX' : '+' + fmt(Math.max(1, k))) + '</button></div></div>';
      }).join('') + '</div>';
  }
  function paraWire() {
    $$('[data-pq]').forEach(function (b) { b.onclick = function () { pq = b.dataset.pq; try { sessionStorage.setItem('orbSirens.paraQty', pq); } catch (e) { } C.sfx('click'); C.renderAll(); }; });
    $$('[data-pp]').forEach(function (b) { b.onclick = function () { var p = S().para, d = PARA.filter(function (x) { return x[0] === b.dataset.pp; })[0], n = d ? paraRoom(d) : 0; if (n <= 0) return; p.pts[d[0]] = (p.pts[d[0]] || 0) + n; done(null, 'click'); }; });
    $('#ppAuto').onclick = function () { var n = paraAuto(); if (n) done('Auto-Spent ' + fmt(n) + ' Paragon point' + (n === 1 ? '' : 's') + ' evenly'); };
    $('#ppReset').onclick = function () { S().para.pts = {}; done('Paragon points returned'); };
  }

  // ================================================================ Constellations: five star maps, ten stars each, five loops
  var MAPS = [
    { id: 'phoenix', name: 'The Phoenix', el: 'fire', n: [['atk', 3], ['critd', 5], ['atk', 3], ['xp', 8], ['atk', 4], ['crit', 1], ['critd', 6], ['atk', 5], ['boss', 4], ['dual', 4]], xy: [[12, 78], [24, 62], [18, 42], [34, 48], [46, 30], [50, 56], [62, 40], [76, 52], [82, 30], [90, 14]] },
    { id: 'serpent', name: 'The Tide Serpent', el: 'water', n: [['hp', 4], ['rcv', 4], ['hp', 4], ['time', 5], ['rcv', 5], ['hp', 5], ['ess', 8], ['hp', 6], ['rcv', 6], ['time', 15]], xy: [[8, 30], [20, 18], [32, 28], [30, 48], [42, 62], [56, 54], [60, 34], [74, 26], [86, 42], [82, 68]] },
    { id: 'bough', name: 'The Golden Bough', el: 'wood', n: [['gold', 10], ['idle', 15], ['gem', 4], ['gold', 12], ['ess', 8], ['idle', 20], ['mode', 5], ['gold', 15], ['gem', 6], ['mode', 8]], xy: [[50, 90], [48, 70], [34, 58], [22, 44], [38, 36], [56, 50], [70, 58], [82, 44], [66, 30], [50, 12]] },
    { id: 'scales', name: 'The Scales', el: 'light', n: [['lead', 2], ['combo', 2], ['skill', 6], ['lead', 2], ['combo', 3], ['skill', 8], ['time', 5], ['lead', 3], ['combo', 3], ['combo', 5]], xy: [[50, 88], [50, 66], [50, 42], [32, 32], [16, 40], [12, 60], [68, 32], [84, 40], [88, 60], [50, 14]] },
    { id: 'crown', name: 'The Eclipse Crown', el: 'dark', n: [['boss', 4], ['crit', 1], ['atk', 4], ['boss', 5], ['critd', 8], ['hp', 5], ['boss', 6], ['crit', 2], ['atk', 6], ['dual', 6]], xy: [[10, 70], [14, 40], [28, 58], [38, 26], [48, 56], [50, 16], [62, 56], [70, 26], [84, 58], [90, 34]] }
  ];
  var LOOPS = 5;
  function starN(m) { return S().stars.on[m.id] || 0; }
  function starCost(m, n) { return Math.max(1, Math.round(12 * Math.pow(1.24, n % 10) * Math.pow(3.6, Math.floor(n / 10)) * (1 - (C.starDisc ? C.starDisc() : 0)))); } // v4.3.0 Constellation Mastery + Star Cartographer
  C.bonuses.push(function (s) { var o = {}, cm = C.constellMult ? C.constellMult() : 1; MAPS.forEach(function (m) { var n = s.stars.on[m.id] || 0; for (var i = 0; i < n; i++) { var x = m.n[i % 10]; o[x[0]] = (o[x[0]] || 0) + x[1] * cm; } }); return o; }); // v4.3.0 Constellation Resonance
  C.winHooks.push(function (B) { if (C.peak() < 15) return; var d = C.gainDust(1 + Math.floor((B.f || 1) / 12) + (B.bossKills || 0) * 2); B.dust = d; });
  var mapSel = 0;
  function starHtml() {
    var m = MAPS[mapSel], n = starN(m), loop = Math.floor(n / 10), at = n % 10, full = n >= LOOPS * 10, cost = starCost(m, n), dust = S().stars.dust, nx = m.n[at], shownFull = full;
    var pts = m.xy, lines = '', dots = '';
    for (var i = 0; i < 9; i++) lines += '<line x1="' + pts[i][0] + '" y1="' + pts[i][1] + '" x2="' + pts[i + 1][0] + '" y2="' + pts[i + 1][1] + '" class="' + (shownFull || i + 1 < at || (i < at && i + 1 <= at - 1) ? 'on' : '') + '"/>';
    for (i = 0; i < 10; i++) { var lit = shownFull || i < at, next = !shownFull && i === at; dots += '<g class="st' + (lit ? ' on' : '') + (next ? ' next' : '') + '" transform="translate(' + pts[i][0] + ' ' + pts[i][1] + ')"><circle r="' + (i === 9 ? 3.6 : 2.4) + '"/><title>' + bonusText(m.n[i][0], m.n[i][1]) + '</title></g>'; }
    var tot = {}; for (i = 0; i < n; i++) tot[m.n[i % 10][0]] = (tot[m.n[i % 10][0]] || 0) + m.n[i % 10][1];
    return '<div class="chiprow">' + MAPS.map(function (x, i) { return '<button class="pchip' + (i === mapSel ? ' on' : '') + '" data-map="' + i + '">' + x.name + ' <small>' + starN(x) + '</small></button>'; }).join('') + '</div>' +
      '<div class="starmap" style="--c:' + D.EL[m.el].color + '"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + m.name + ', ' + at + ' of 10 stars lit">' + lines + dots + '</svg>' +
      '<div class="starside"><small>Loop ' + Math.min(LOOPS, loop + 1) + ' of ' + LOOPS + '</small><h3>' + m.name + '</h3>' + (full ? '<p>Every star in this constellation is lit.</p>' : '<p>Next star: <b>' + bonusText(nx[0], nx[1]) + '</b></p><button id="starGo" class="big"' + (dust < cost ? ' disabled' : '') + '>Light star · ' + fmt(cost) + ' Stardust</button>') +
      '<p class="hint">You have ' + fmt(dust) + ' Stardust. Every win from floor 15 on gives some; the Astral Clockwork guild dungeon gives the most.</p>' + (n ? '<p class="v4tot">' + Object.keys(tot).map(function (k) { return '<span>' + bonusText(k, tot[k]) + '</span>'; }).join('') + '</p>' : '') + '</div></div>';
  }
  function starWire() {
    $$('[data-map]').forEach(function (b) { b.onclick = function () { mapSel = +b.dataset.map; C.sfx('click'); C.renderAll(); }; });
    if ($('#starGo')) $('#starGo').onclick = function (e) { var m = MAPS[mapSel], n = starN(m), c = starCost(m, n); if (S().stars.dust < c || n >= LOOPS * 10) return; S().stars.dust -= c; S().stars.on[m.id] = n + 1; FX.burst(e.clientX, e.clientY, ['#ffffff', D.EL[m.el].color], 26, { speed: 5, star: true, layer: 'top', g: 0 }); done(bonusText(m.n[n % 10][0], m.n[n % 10][1]), n % 10 === 9 ? 'fanfare' : 'crit'); };
  }

  // ================================================================ Relics: twelve permanent artifacts raised with Relic Cores
  var RELICS = [
    ['ember', 'Heart of the First Ember', 'atk', 1.5], ['tidepearl', 'Tidepearl', 'hp', 2], ['chalice', 'Verdant Chalice', 'rcv', 2], ['needle', 'Seraph\u2019s Needle', 'critd', 2], ['fang', 'Titan Fang', 'boss', 1.5], ['mirror', 'Twinned Mirror', 'dual', 0.6],
    ['hourglass', 'Cracked Hourglass', 'time', 2], ['banner', 'First Banner', 'lead', 0.8], ['metronome', 'Dancer\u2019s Metronome', 'combo', 0.8], ['codex', 'Forbidden Libretto', 'skill', 2.5], ['purse', 'Bottomless Purse', 'gold', 8], ['ledger', 'Quartermaster\u2019s Ledger', 'mode', 1.5]
  ].map(function (r) { return { id: r[0], name: r[1], k: r[2], v: r[3] }; });
  function RMAX() { return C.relicMax ? C.relicMax() : 40; } // v4.3.0 Relic Cap Breaker: 40 -> 100
  function relLvl(r) { return S().relics.lvl[r.id] || 0; }
  function relVal(r, l) { return r.v * l * (1 + 0.25 * Math.floor(l / 10)); } // every tenth level is a breakthrough
  function relCost(r, l) { return Math.max(1, Math.round((l === 0 ? 10 : Math.round(3 + l * 1.6 + Math.pow(l, 1.7) * 0.25)) * (1 - (C.relicDisc ? C.relicDisc() : 0)))); }
  C.bonuses.push(function (s) { var o = {}, rm = C.relicResMult ? C.relicResMult() : 1; RELICS.forEach(function (r) { var l = s.relics.lvl[r.id] || 0; if (l) o[r.k] = (o[r.k] || 0) + relVal(r, l) * rm; }); return o; }); // v4.3.0 Infinite Relic Resonance
  function relHtml() {
    var c = S().relics.cores;
    return '<div class="v4head"><div><b class="v4num">' + fmt(c) + '</b><span>Relic Cores</span></div><p class="hint grow">Cores come from guild raids, the Twin Forge dungeon, the Gauntlet and the Season track. Every tenth level is a breakthrough worth 25% more.</p></div><div class="v4grid rel">' +
      RELICS.map(function (r, i) { var l = relLvl(r), cost = relCost(r, l), mx = l >= RMAX(); return '<div class="v4card relic' + (l ? '' : ' off') + '" style="--h:' + (i * 30) + '"><span class="rorb">' + window.OSIcons.svg('relic' + (i % 4)) + '</span><div><b>' + r.name + '</b><small>' + (l ? 'Lv ' + l + '/' + RMAX() + ' · ' + bonusText(r.k, relVal(r, l)) : 'Dormant · ' + bonusText(r.k, r.v) + ' per level') + '</small></div><button class="small" data-rel="' + r.id + '"' + (mx || c < cost ? ' disabled' : '') + '>' + (mx ? 'Max' : (l ? 'Raise' : 'Awaken') + ' · ' + cost) + '</button></div>'; }).join('') + '</div>';
  }
  function relWire() { $$('[data-rel]').forEach(function (b) { b.onclick = function () { var r = RELICS.filter(function (x) { return x.id === b.dataset.rel; })[0], l = relLvl(r), c = relCost(r, l); if (S().relics.cores < c || l >= RMAX()) return; S().relics.cores -= c; S().relics.lvl[r.id] = l + 1; done(r.name + ' · ' + bonusText(r.k, relVal(r, l + 1)), (l + 1) % 10 === 0 ? 'fanfare' : 'crack'); }; }); }

  // ================================================================ Ascension page
  var tab = 'para';
  M.page('ascend', {
    name: 'Ascension', icon: '✦', order: 6, color: '#c79bff', art: 'assets/bg/mythic_throne.jpg',
    locked: function () { return C.peak() < 10 ? 'Clear floor 10' : null; },
    sub: function () { return 'Paragon ' + S().para.lvl + ' · ' + MAPS.reduce(function (a, m) { return a + starN(m); }, 0) + ' stars · ' + RELICS.filter(relLvl).length + '/12 relics'; },
    dot: function () { return S().para.lvl > paraSpent() || MAPS.some(function (m) { return starN(m) < 50 && S().stars.dust >= starCost(m, starN(m)); }) && C.peak() >= 15 || RELICS.some(function (r) { return relLvl(r) < RMAX() && S().relics.cores >= relCost(r, relLvl(r)); }); },
    render: function (host) {
      host.innerHTML = '<div class="seg v4seg">' + [['para', 'Paragon'], ['stars', 'Constellations'], ['relics', 'Relics'], ['soul', '✧ Soul Shop']].map(function (t) { return '<button data-at="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="ascBody"></div>';
      if (tab === 'soul' && C.renderSoulShop) C.renderSoulShop($('#ascBody'), { from: 'ascend' }); // v4.2.0: the Soul Shop is also reachable from Hub → Ascension
      else { if (tab === 'soul') tab = 'para'; $('#ascBody').innerHTML = tab === 'para' ? paraHtml() : tab === 'stars' ? starHtml() : relHtml(); (tab === 'para' ? paraWire : tab === 'stars' ? starWire : relWire)(); }
      $$('[data-at]').forEach(function (b) { b.onclick = function () { tab = b.dataset.at; C.sfx('click'); C.renderAll(); }; });
    }
  });

  // ================================================================ Tempering: +1 to +15 on any gear
  function TMAX() { return C.temperCapMax ? C.temperCapMax() : 15; } // v4.3.0 Temper Cap Breaker: +15 -> +30
  function tCostAt(g, p) { var dg = C.temperDisc ? C.temperDisc('gold') : 0, dd = C.temperDisc ? C.temperDisc('dust') : 0; return { gold: Math.round(1200 * (g.rar + 1) * Math.pow(1.55, p) * Math.pow(1.04, S().highest) * (1 - dg)), dust: Math.max(1, Math.round((2 + p * 3) * (1 - dd))) }; } // v4.2.0: Temper Forge + milestones cut costs (max -60%)
  function tCost(g) { return tCostAt(g, g.plus || 0); }
  // v4.1.0: temper several levels at once; plan(n) sums the exact cost of the next n levels, maxPlan() is the most you can afford
  function tPlan(g, n) { var p = g.plus || 0, k = 0, gold = 0, dust = 0; while (k < n && p + k < TMAX()) { var c = tCostAt(g, p + k); gold += c.gold; dust += c.dust; k++; } return { k: k, gold: gold, dust: dust }; }
  function tMax(g) { var s = S(), p = g.plus || 0, k = 0, gold = 0, dust = 0; while (p + k < TMAX()) { var c = tCostAt(g, p + k); if (gold + c.gold > s.gold || dust + c.dust > s.stars.dust) break; gold += c.gold; dust += c.dust; k++; } return { k: k, gold: gold, dust: dust }; }
  C.temperPlan = tPlan; C.temperMax = tMax;
  C.temper = function (id, opt) {
    var g = C.gearById(id); if (!g) return; opt = opt || {};
    var p = g.plus || 0, s = S(), mx = p >= TMAX(), st = g.stat.toUpperCase();
    function line(to) { var a = 1 + 0.08 * p, b = 1 + 0.08 * to; return '<span>' + st + ' +' + Math.round(g.main * a) + '% → <b>+' + Math.round(g.main * b) + '%</b></span>' + (g.sub ? '<span>' + g.sub.k.toUpperCase() + ' +' + Math.round(g.sub.v * a) + '% → <b>+' + Math.round(g.sub.v * b) + '%</b></span>' : ''); }
    function opt3(key, label, pl) {
      var ok = pl.k > 0 && s.gold >= pl.gold && s.stars.dust >= pl.dust;
      return '<div class="topt3' + (ok ? '' : ' off') + '"><div class="t3h"><b>' + label + '</b><small>' + (pl.k ? '+' + p + ' → +' + (p + pl.k) : '—') + '</small></div>' +
        (pl.k ? '<div class="t3s">' + line(p + pl.k) + '</div><div class="t3c"><span class="' + (s.gold >= pl.gold ? 'ok' : 'no') + '">' + fmt(pl.gold) + ' ●</span><span class="' + (s.stars.dust >= pl.dust ? 'ok' : 'no') + '">' + fmt(pl.dust) + ' ✧</span></div>' : '<div class="t3s"><span class="hint">Not enough gold or Stardust for +1.</span></div>') +
        '<button class="small' + (ok ? '' : ' ghost') + '" data-tn="' + key + '"' + (ok ? '' : ' disabled') + '>' + (pl.k ? 'Temper +' + pl.k : 'Temper') + '</button></div>';
    }
    var p1 = tPlan(g, 1), p5 = tPlan(g, 5), pm = tMax(g);
    C.showModal('<h2>Temper gear</h2>' + C.gearCard(g) + bar(p / TMAX() * 100) + '<p class="hint tlv">Temper <b>+' + p + '</b> / +' + TMAX() + ' · each level adds ' + (C.temperPer ? +(C.temperPer() * 100).toFixed(1) : 8) + '% of the base stats and never fails.</p>' +
      (mx ? '<p>This piece is fully tempered.</p>' : '<div class="tgrid">' + opt3('1', '+1', p1) + opt3('5', '+5', p5) + opt3('max', 'Max', pm) + '</div>') +
      '<p class="hint">You have ' + fmt(s.gold) + ' gold and ' + fmt(s.stars.dust) + ' Stardust.</p><div class="modal-actions"><button id="tNo" class="ghost">' + (opt.back ? '← Back' : 'Close') + '</button></div>', 'temper-modal');
    $('#tNo').onclick = function () { if (opt.back) opt.back(); else { C.closeModal(); C.renderAll(); } };
    $$('#modalBody [data-tn]').forEach(function (btn) {
      btn.onclick = function () {
        var k = btn.dataset.tn, pl = k === 'max' ? tMax(g) : tPlan(g, +k);
        if (!pl.k || s.gold < pl.gold || s.stars.dust < pl.dust) return;
        s.gold -= pl.gold; s.stars.dust -= pl.dust; var from = g.plus || 0; g.plus = from + pl.k; s.stats.temper = (s.stats.temper || 0) + pl.k; C.track('temper', pl.k);
        done(g.name + ' +' + from + ' → +' + g.plus, Math.floor(g.plus / 5) > Math.floor(from / 5) ? 'fanfare' : 'crack'); C.temper(id, opt);
      };
    });
  };

  // ================================================================ Season: a 28-day, 50-level free track
  var SN = [['Season of the Black Sun', 'solaria'], ['Season of the First Tide', 'nereia'], ['Season of the Golden Bough', 'sylvara'], ['Season of the Eclipse', 'astrea'], ['Season of the Phoenix', 'kagura'], ['Season of the Thaw', 'yukihime']];
  var SXP = { win: 8, combo7: 4, skill: 1, boss: 14, vault: 20, raid: 40, wb: 40, arena: 20, gdgn: 45, graid: 60, titan: 60, gwar: 40, gaunt: 40, temper: 5, gdon: 15, guildq: 20 };
  function seasonNo() { return Math.floor((M.dayStart() - Date.UTC(2026, 11, 21)) / (28 * M.DAY)); }
  function seasonEnd() { return Date.UTC(2026, 11, 21) + (seasonNo() + 1) * 28 * M.DAY; }
  function season() { var q = S().season, id = 's' + seasonNo(); if (q.id !== id) { q.id = id; q.xp = 0; q.got = {}; } return q; }
  function seasonDef() { var i = ((seasonNo() % SN.length) + SN.length) % SN.length; return { name: SN[i][0], hero: 'm_' + SN[i][1] }; }
  function sNeed(l) { return 120 + l * 6; }
  function sLvl() { var x = season().xp, l = 0; while (l < 50 && x >= sNeed(l)) { x -= sNeed(l); l++; } return { l: l, x: x, need: sNeed(l) }; }
  function sReward(l) { // l = 1..50
    if (l === 50) return { shards: 40, gems: 500, title: 1 }; if (l % 10 === 0) return { shards: 10 + l / 5, gems: 150 }; if (l % 5 === 0) return { gear: 4, cores: 5 };
    return [{ gems: 40 }, { cores: 3 }, { dust: 15 + l }, { mats: 15 + l }][l % 4];
  }
  function rwText(r) { var o = []; if (r.shards) o.push(r.shards + ' Mythic Shards'); if (r.gems) o.push(r.gems + ' ◆'); if (r.cores) o.push(r.cores + ' Relic Cores'); if (r.dust) o.push(r.dust + ' Stardust'); if (r.mats) o.push(r.mats + ' each Essence'); if (r.gear) o.push(D.GEAR.rar[r.gear].name + ' gear'); if (r.marks) o.push(r.marks + ' Guild Marks'); if (r.title) o.push('Season title'); return o.join(' + '); }
  function grant(r) {
    var s = S(); r = Object.assign({}, r); if (r.shards) r.shards = C.gainShards(r.shards); if (r.gems) s.gems += r.gems; if (r.cores) r.cores = C.gainCores(r.cores); if (r.dust) r.dust = C.gainDust(r.dust); if (r.mats) D.ATTR.forEach(function (k) { s.mats[k] += r.mats; }); if (r.gold) s.gold += r.gold; if (r.marks && s.guild) s.guild.marks += r.marks;
    if (r.gear) C.addGear(C.makeGear(C.pick(['weapon', 'armor', 'charm']), r.gear)); return rwText(r);
  }
  C.v4.grant = grant; C.v4.rwText = rwText;
  C.trackers.push(function (ev, n) { if (SXP[ev] && C.peak() >= 5) season().xp += Math.round(SXP[ev] * n * (C.seasonXpMult ? C.seasonXpMult() : 1)); });
  function seasonReady() { var l = sLvl().l, g = season().got; for (var i = 1; i <= l; i++) if (!g[i]) return true; return false; }
  M.page('season', {
    name: 'Season', icon: '✧', order: 7, color: '#ffc94d', art: 'assets/bg/twilight_rift.jpg',
    locked: function () { return C.peak() < 5 ? 'Clear floor 5' : null; },
    sub: function () { return seasonDef().name + ' · level ' + sLvl().l + '/50'; }, dot: seasonReady,
    render: function (host) {
      var d = seasonDef(), L = sLvl(), g = season().got, cells = '';
      for (var i = 1; i <= 50; i++) { var open = i <= L.l, r = sReward(i); cells += '<button class="scell' + (open ? ' open' : '') + (g[i] ? ' got' : '') + (i % 10 === 0 ? ' mile' : '') + '" data-sr="' + i + '"' + (!open || g[i] ? ' disabled' : '') + '><i>' + i + '</i><b>' + rwText(r) + '</b>' + (g[i] ? '<em>Claimed</em>' : open ? '<em>Claim</em>' : '') + '</button>'; }
      host.innerHTML = '<div class="seasonhead"><div class="shero">' + ART.portrait(HERO[d.hero]) + '</div><div><h3>' + d.name + '</h3><p>Ends in <span data-until="' + seasonEnd() + '">' + M.dur(seasonEnd() - M.now()) + '</span>. Everything on the track is free.</p><div class="v4head flat"><b class="v4num">' + L.l + '</b><div class="grow">' + bar(L.l >= 50 ? 100 : L.x / L.need * 100) + '<small>' + (L.l >= 50 ? 'Track complete' : L.x + ' / ' + L.need + ' season XP') + '</small></div></div><button id="sAll" class="big"' + (seasonReady() ? '' : ' disabled') + '>Claim all</button></div></div>' +
        '<p class="hint">Season XP comes from winning battles, bosses, raids, guild activities, the Arena and the Gauntlet.</p><div class="strack">' + cells + '</div>';
      function claim(i) { if (g[i] || i > sLvl().l) return ''; g[i] = 1; var r = sReward(i); if (r.title) M.giveTitle('season_' + season().id, d.name); return grant(r); }
      $$('[data-sr]').forEach(function (b) { b.onclick = function () { var t = claim(+b.dataset.sr); if (t) done(t); }; });
      $('#sAll').onclick = function () { var n = 0; for (var i = 1; i <= sLvl().l; i++) if (claim(i)) n++; if (n) done(n + ' season rewards claimed', 'fanfare'); };
    }
  });

  // ================================================================ Mythic Altar: shards become the Mythic you choose
  var ALTAR = 120;
  M.page('altar', {
    name: 'Mythic Altar', icon: '⚭', order: 8, color: '#ff8ac4', art: 'assets/hero-bg/m_vespera.jpg',
    locked: function () { return C.peak() < 20 ? 'Clear floor 20' : null; },
    sub: function () { return S().myth.shards + '/' + ALTAR + ' shards · ' + D.MYTHICS.filter(function (id) { return S().roster[id]; }).length + '/10 bonded'; },
    dot: function () { return S().myth.shards >= ALTAR && D.MYTHICS.some(function (id) { return !S().roster[id]; }); },
    render: function (host) {
      var s = S(), sh = s.myth.shards;
      host.innerHTML = '<div class="v4head"><div><b class="v4num">' + sh + '</b><span>Mythic Shards</span></div><div class="grow">' + bar(sh / ALTAR * 100) + '<small>' + ALTAR + ' shards call the Mythic of your choice. Owned ones gain a Limit ✦.</small></div></div>' +
        '<div class="mythgrid">' + D.MYTHICS.map(function (id) {
          var h = HERO[id], o = s.roster[id];
          return '<div class="mythcard' + (o ? ' own' : '') + '" style="--e1:' + D.EL[h.el].color + ';--e2:' + D.EL[h.el2].color + '"><div class="mpic" data-mv="' + id + '">' + ART.portrait(h) + '<span class="mstars">' + C.stars(o ? o.stars : 6) + '</span></div><div class="mbody"><b>' + h.name + '</b><small>' + h.title + '</small><span class="mels"><i style="--c:' + D.EL[h.el].color + '">' + D.EL[h.el].name + '</i><i style="--c:' + D.EL[h.el2].color + '">' + D.EL[h.el2].name + '</i></span><button class="small" data-mc="' + id + '"' + (sh < ALTAR ? ' disabled' : '') + '>' + (o ? 'Limit ✦' + (o.aw + 1 > 5 ? ' (max)' : o.aw + 1) : 'Call her') + ' · ' + ALTAR + '</button></div></div>';
        }).join('') + '</div><h3>Where shards come from</h3><p class="hint">Mythic summons (1 per pull, 40 for a duplicate past Limit 5), guild raid bosses, Titan rankings, guild wars, Mirror Rift every fifth depth, the Gauntlet, the Season track and the guild shop. Raising a Mythic from 6★ to 7★ costs 80 shards plus Essence of both her elements.</p>';
      $$('[data-mc]').forEach(function (b) { b.onclick = function () { var id = b.dataset.mc; if (s.myth.shards < ALTAR) return; if (s.roster[id] && s.roster[id].aw >= 5) return C.toast('She is already at Limit ✦5.'); s.myth.shards -= ALTAR; var isNew = !s.roster[id], t = M.giveHero(id); done(t, 'fanfare'); if (isNew && window.OSLive2D) window.OSLive2D.playSummonReveal(HERO[id], { isNew: true }); }; });
      $$('[data-mv]').forEach(function (b) { b.onclick = function () { C.sfx('click'); if (s.roster[b.dataset.mv]) C.heroModal(b.dataset.mv); else if (window.OSLive2D) window.OSLive2D.playUltimatePreview(HERO[b.dataset.mv]); }; });
    }
  });

  // ================================================================ Boss Gauntlet: bosses back to back on one health bar
  var GM = [{ n: 3, r: { gems: 40, cores: 2 } }, { n: 6, r: { shards: 5, dust: 40 } }, { n: 10, r: { gems: 100, cores: 5 } }, { n: 15, r: { shards: 10, gear: 4 } }, { n: 20, r: { cores: 12, dust: 120 } }, { n: 30, r: { shards: 20, gems: 300 } }];
  function gx() { var g = S().gaunt; if (g.week !== M.wkey()) { g.week = M.wkey(); g.best = 0; g.claimed = {}; } if (g.day !== M.dkey()) { g.day = M.dkey(); g.att = 0; } return g; }
  var POOL = null; function pool() { return POOL || (POOL = D.RAID_BOSSES.concat(D.WORLD_BOSSES).map(function (b) { var el = 'dark'; (D.RAIDS || []).forEach(function (T) { T.encs.forEach(function (e) { if (e.id === b.id) el = e.el; }); }); (window.OSWorldBoss ? window.OSWorldBoss.BOSSES : []).forEach(function (w) { if (w.id === b.id) el = w.el; }); return { id: b.id, name: b.name, art: b.art, el: el }; })); }
  function gf(i) { return 10 + Math.floor(i * 1.6); }
  C.MODES.gaunt = {
    entrance: 'GAUNTLET', floorValue: function () { return gf(0); },
    canStart: function () { return C.peak() < 15 ? 'Clear floor 15 first.' : gx().att >= 3 ? 'No Gauntlet runs left today.' : null; },
    makeWaves: function () {
      var R = M.rng(M.hash(M.dkey() + ':g:' + S().stats.battles)), P = pool().slice(), w = []; for (var i = P.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; }
      for (i = 0; i < 60; i++) { var b = P[i % P.length], e = C.mkEnemy({ id: b.id, name: b.name, title: 'Gauntlet ' + (i + 1), el: b.el, art: b.art, hp: 1, atk: 1, cd: 2, pat: ['atk', 'multi', ['jam', 'poi', 'shield', 'barrier'][i % 4]], enrage: i > 9 }, gf(i), { hp: 1, atk: 1 }, true); e.hp = e.max = Math.round(2.2e5 * Math.pow(1.23, i)); e.atk = Math.round(2600 * Math.pow(1.22, i)); w.push([e]); }
      return { waves: w, realm: M.realmFor('dark', 'assets/bg/guild_raid.jpg', 'Boss Gauntlet'), el: 'dark' };
    },
    label: function () { return { title: 'Boss Gauntlet', realm: M.realmFor('dark', 'assets/bg/guild_raid.jpg', 'Boss Gauntlet'), boss: true, desc: 'One health bar, boss after boss. You recover 20% HP between fights.', sub: 'Best this week ' + gx().best }; },
    onStart: function () { gx().att++; C.track('gaunt', 1); },
    onWave: async function (B) { var h = Math.round(B.max * 0.2); B.hp = Math.min(B.max, B.hp + h); B.f = gf(B.wave); C.renderHp(); FX.number($('#view-battle'), $('#hpbar'), '+' + fmt(h), 'heal'); },
    victory: function (B) { gEnd(B, 60); }, defeat: function (B) { gEnd(B, B.wave); }
  };
  function gEnd(B, n) {
    var g = gx(), s = S(), nb = n > g.best, lines = [M.rw('gems', n + ' boss' + (n === 1 ? '' : 'es') + ' beaten')]; B.over = true; C.phase = 'idle'; if (nb) g.best = n; if (n > (s.stats.gaunt || 0)) s.stats.gaunt = n;
    var gmx = 1 + 0.04 * C.U('gauntdmg'), gold = Math.round(70 * n * Math.pow(1.16, gf(n)) * C.goldMult() * gmx), dust = C.gainDust(Math.round(n * 4 * gmx)); s.gold += gold; lines.push(M.rw('gold', '+' + fmt(gold) + ' ●'), M.rw('', '+' + dust + ' Stardust'));
    GM.forEach(function (m, i) { if (!g.claimed[i] && g.best >= m.n) { g.claimed[i] = 1; lines.push(M.rw('gems', m.n + ' bosses: ' + grant(m.r))); } });
    M.resultModal({ B: B, win: n > 0, banner: nb && n ? 'NEW BEST' : 'RUN OVER', title: 'Boss Gauntlet · ' + n + ' beaten', lines: lines, xp: Math.round(30 * n * Math.pow(1.14, gf(n))), bond: 2, buttons: [{ label: 'Gauntlet ▶', cls: 'big', fn: function () { C.endBattleUI(); M.open('gauntlet'); } }] });
  }
  M.page('gauntlet', {
    name: 'Boss Gauntlet', icon: '♛', order: 25, color: '#ff5f7a', art: 'assets/bg/guild_raid.jpg',
    locked: function () { return C.peak() < 15 ? 'Clear floor 15' : null; },
    sub: function () { return 'Best ' + gx().best + ' this week · ' + (3 - gx().att) + '/3 runs'; }, dot: function () { return gx().att < 3; },
    render: function (host) {
      var g = gx(), wk = M.weekStart() + 7 * M.DAY;
      host.innerHTML = '<div class="v4hero" style="--art:url(\'' + window.OSAbs('assets/bg/guild_raid.jpg') + '\')"><h3>One health bar. Every boss.</h3><p>Raid and world bosses arrive one after another and get stronger each time. You recover 20% HP between fights.</p><button id="gGo" class="big"' + (g.att >= 3 ? ' disabled' : '') + '>Start a run (' + (3 - g.att) + '/3 today)</button></div>' +
        '<h3>This week\u2019s best: ' + g.best + ' <span class="hint">all-time ' + (S().stats.gaunt || 0) + ' · resets in <span data-until="' + wk + '">' + M.dur(wk - M.now()) + '</span></span></h3><div class="v4list">' + GM.map(function (m, i) { return '<div class="v4row' + (g.claimed[i] ? ' got' : '') + '"><b>' + m.n + ' bosses</b><span>' + rwText(m.r) + '</span><em>' + (g.claimed[i] ? 'Earned' : Math.min(g.best, m.n) + '/' + m.n) + '</em></div>'; }).join('') + '</div>';
      $('#gGo').onclick = function () { M.startMode('gaunt', 1); };
    }
  });
  window.OSAscend = { setTab: function (t) { tab = t; }, paraAdd: paraAdd, MAPS: MAPS, RELICS: RELICS, PARA: PARA, paraNeed: paraNeed, starCost: starCost, relCost: relCost, sLvl: sLvl, season: season, grant: grant };
})();
