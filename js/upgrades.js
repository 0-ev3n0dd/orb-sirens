/* Orb Sirens v4.2.0 - Upgrade panel: 5 categories, 33 gold upgrades + 14 gem-paid Prestige/Ascension upgrades that survive Rebirth. */
(function () {
  'use strict';
  var C = window.OSCore, $ = C.$, $$ = C.$$, fmt = C.fmt;
  function S() { return C.S; }
  function pw(b, g) { return function (l) { return Math.round(b * Math.pow(g, l)); }; }
  function pct(per, u) { return function (l) { return '+' + (per * l).toFixed(per % 1 ? 1 : 0).replace(/\.0$/, '') + (u || '%'); }; }
  // cat: battle | economy | modes | prestige.  cur: gold | gems.  Prestige upgrades live in S.pup and are NOT reset by Rebirth.
  var DEFS = [
    // ---------------- Battle
    { key: 'time', cat: 'battle', icon: '⏱', name: 'Steady Hands', max: 10, cost: pw(120, 2.2), fx: function (l) { return '+' + (0.3 * l).toFixed(1) + 's move time'; } },
    { key: 'hp', cat: 'battle', icon: '♡', name: 'Spa Day', max: 100, cost: pw(130, 2), fx: function (l) { return 'Team HP +' + (10 * l) + '%'; } },
    { key: 'atk', cat: 'battle', icon: '⚔', name: 'Whetstone Ritual', max: 80, cost: pw(160, 1.7), fx: function (l) { return 'Team ATK +' + (5 * l) + '%'; } },
    { key: 'rcv', cat: 'battle', icon: '✚', name: 'Herbal Tea Blend', max: 25, cost: pw(140, 1.65), fx: function (l) { return 'Heal-orb power +' + (8 * l) + '%'; } },
    { key: 'crit', cat: 'battle', icon: '✦', name: 'Lucky Charm Polish', max: 20, cost: pw(220, 1.8), fx: function (l) { return 'Crit chance +' + l + '%'; } },
    { key: 'combo', cat: 'battle', icon: '❖', name: 'Combo Choreography', max: 15, cost: pw(300, 1.85), fx: function (l) { return 'Per-combo bonus +' + l + '% (×' + (1 + 0.25 + 0.01 * l).toFixed(2) + ' each)'; } },
    { key: 'chain', cat: 'battle', icon: '⛓', name: 'Pattern Resonance', max: 15, cost: pw(360, 1.85), fx: function (l) { return 'Pattern-chain damage +' + (3 * l) + '%'; } },
    { key: 'skill', cat: 'battle', icon: '☆', name: 'Warm-up Stretches', max: 5, cost: pw(2500, 3.2), fx: function (l) { return 'Skills start ' + l + ' turn' + (l === 1 ? '' : 's') + ' charged'; } },
    { key: 'skyamp', cat: 'battle', icon: '☄', name: 'Sky Whisperer', max: 15, cost: pw(900, 1.9), fx: function (l) { return 'Every skyfall buff +' + (2 * l) + '% (skills, leaders, awakenings)'; } },
    { key: 'enhpow', cat: 'battle', icon: '✦', name: 'Enhancement Studio', max: 20, cost: pw(700, 1.8), fx: function (l) { return 'Enhanced orbs hit +' + (5 * l) + '% harder (' + (10 * (1 + 0.05 * l)).toFixed(1) + '% per orb)'; } },
    // v4.2.0 deep-endgame gold upgrades (reset on Rebirth like every gold upgrade)
    { key: 'bossdmg', cat: 'battle', icon: '☠', name: 'Giant Slayer Drills', max: 50, cost: pw(4e5, 2.4), fx: function (l) { return 'Boss, Raid, World Boss & Gauntlet damage +' + (4 * l) + '%'; } },
    { key: 'critdmg', cat: 'battle', icon: '✷', name: 'Precision Sparring', max: 40, cost: pw(3e5, 2.4), fx: function (l) { return 'Crit damage +' + (5 * l) + '%'; } },
    { key: 'skillpow', cat: 'battle', icon: '☆', name: 'Spell Tuning', max: 40, cost: pw(3e5, 2.4), fx: function (l) { return 'Skill damage & heal +' + (5 * l) + '%'; } },
    { key: 'fxrate', cat: 'battle', icon: '✧', name: 'Gilded Skies', max: 10, cost: pw(1200, 2), fx: function (l) { return 'Natural Enhanced skyfall +' + (1.5 * l).toFixed(1).replace('.0', '') + '%'; } },
    // ---------------- Economy
    { key: 'gold', cat: 'economy', icon: '●', name: 'Tip Jar', max: 100, cost: pw(150, 2), fx: function (l) { return 'All gold +' + (25 * l) + '%'; } },
    { key: 'idle', cat: 'economy', icon: '☕', name: 'Maid Café Franchise', max: 100, cost: pw(200, 2.1), fx: function (l) { return 'Idle gold +' + (50 * l) + '%'; } },
    { key: 'xp', cat: 'economy', icon: '↑', name: 'Training Montage', max: 30, cost: pw(180, 1.7), fx: function (l) { return 'Battle XP +' + (10 * l) + '%'; } },
    { key: 'gem', cat: 'economy', icon: '◆', name: 'Gem Appraiser', max: 20, cost: pw(500, 1.8), fx: function (l) { return 'Gem rewards +' + (3 * l) + '%'; } },
    { key: 'offcap', cat: 'economy', icon: '🌙', name: 'Late-Night Shift', max: 12, cost: pw(800, 2.1), fx: function (l) { return 'Offline cap ' + (12 + l) + 'h'; } },
    { key: 'offrate', cat: 'economy', icon: '☾', name: 'Autopilot Café', max: 20, cost: pw(600, 1.9), fx: function (l) { return 'Offline earnings +' + (10 * l) + '%'; } },
    { key: 'offdrill', cat: 'economy', icon: '🛌', name: 'Dream Drill', max: 10, cost: pw(1500, 2.0), fx: function (l) { return 'Offline auto battles: +' + (5 * l) + '% rewards, ' + (3 * l) + '% faster'; } },
    { key: 'goldx', cat: 'economy', icon: '●', name: 'Golden Age', max: 40, cost: pw(1e6, 3), fx: function (l) { return 'All gold ×' + Math.pow(1.1, l).toFixed(2) + ' (compounding)'; } },
    { key: 'soulgold', cat: 'economy', icon: '✧', name: 'Soul Lantern', max: 40, cost: pw(2e6, 2.8), fx: function (l) { return 'Soul gain on Rebirth +' + (3 * l) + '%'; } },
    { key: 'dustgold', cat: 'economy', icon: '✦', name: 'Stardust Sifter', max: 50, cost: pw(5e5, 2.5), fx: function (l) { return 'Stardust +' + (3 * l) + '%'; } },
    { key: 'essgold', cat: 'economy', icon: '❀', name: 'Essence Refinery', max: 50, cost: pw(5e5, 2.5), fx: function (l) { return 'Essence & Bond +' + (4 * l) + '%'; } },
    { key: 'paragold', cat: 'economy', icon: '◎', name: 'Scholar\u2019s Lamp', max: 50, cost: pw(5e5, 2.5), fx: function (l) { return 'Paragon XP +' + (3 * l) + '%'; } },
    // ---------------- Modes
    { key: 'evcur', cat: 'modes', icon: '🎉', name: 'Festival Planner', max: 25, cost: pw(400, 1.75), fx: function (l) { return 'Event currency +' + (4 * l) + '%'; } },
    { key: 'raidsig', cat: 'modes', icon: '✠', name: 'Raid Quartermaster', max: 25, cost: pw(450, 1.75), fx: function (l) { return 'Raid Sigils +' + (4 * l) + '%'; } },
    { key: 'wbmed', cat: 'modes', icon: '☄', name: 'Hunter\u2019s Guild Rank', max: 25, cost: pw(450, 1.75), fx: function (l) { return 'World Boss Medals +' + (4 * l) + '%'; } },
    { key: 'towerrw', cat: 'modes', icon: '🗼', name: 'Tower Patron', max: 20, cost: pw(420, 1.8), fx: function (l) { return 'Tower rewards +' + (5 * l) + '%'; } },
    { key: 'expspeed', cat: 'modes', icon: '🧭', name: 'Swift Scouts', max: 15, cost: pw(500, 1.85), fx: function (l) { return 'Expeditions ' + (3 * l) + '% faster'; } },
    { key: 'expslot', cat: 'modes', icon: '⛺', name: 'Expedition Camp', max: 3, cost: pw(20000, 12), fx: function (l) { return '+' + l + ' expedition slot' + (l === 1 ? '' : 's'); } },
    { key: 'loot', cat: 'modes', icon: '🍀', name: 'Treasure Maps', max: 25, cost: pw(8e5, 2.6), fx: function (l) { return 'Gear drop rate +' + (2 * l) + '%'; } },
    // ---------------- Prestige (gems, survive Rebirth)
    { key: 'forge', cat: 'prestige', pup: true, cur: 'gems', icon: '✧', name: 'Soul Forge', max: 10, cost: pw(300, 1.8), fx: function (l) { return 'All heroine stats +' + (10 * l) + '%'; } },
    { key: 'hearth', cat: 'prestige', pup: true, cur: 'gems', icon: '♨', name: 'Eternal Hearth', max: 10, cost: pw(250, 1.75), fx: function (l) { return 'All gold +' + (50 * l) + '%'; } },
    { key: 'chrono', cat: 'prestige', pup: true, cur: 'gems', icon: '⌛', name: 'Chrono Mastery', max: 5, cost: pw(500, 2.2), fx: function (l) { return 'Move time +' + (0.2 * l).toFixed(1) + 's'; } },
    { key: 'archive', cat: 'prestige', pup: true, cur: 'gems', icon: '📖', name: 'Grand Archive', max: 10, cost: pw(400, 1.85), fx: function (l) { return 'Event/Raid/Medal/Tower rewards +' + (10 * l) + '%'; } },
    { key: 'fxplus', cat: 'prestige', pup: true, cur: 'gems', icon: '◈', name: 'Prism Lens', max: 4, cost: pw(450, 2.1), fx: function (l) { return 'Orb-effect skills affect +' + Math.floor(l / 2) + ' more orb' + (Math.floor(l / 2) === 1 ? '' : 's') + (l % 2 ? ' (next level unlocks +1)' : ''); } },
    { key: 'dilate', cat: 'prestige', pup: true, cur: 'gems', icon: '☽', name: 'Time Dilation', max: 4, cost: pw(600, 2.4), fx: function (l) { return 'Offline earnings +' + (25 * l) + '%'; } },
    // ---------------- v4.2.0 Ascension wave (gems, survive Rebirth, unlock at Rebirth 10)
    { key: 'soulPrism', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '✧', name: 'Soul Prism', max: 25, cost: pw(1500, 1.42), fx: function (l) { return 'Soul gain +' + (10 * l) + '%'; } },
    { key: 'dustPrism', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '✦', name: 'Stardust Prism', max: 20, cost: pw(1000, 1.42), fx: function (l) { return 'Stardust +' + (15 * l) + '%'; } },
    { key: 'coreSmith', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '◈', name: 'Core Smithy', max: 20, cost: pw(1000, 1.42), fx: function (l) { return 'Relic Cores +' + (12 * l) + '%'; } },
    { key: 'paraTome', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '◎', name: 'Paragon Codex', max: 20, cost: pw(1000, 1.42), fx: function (l) { return 'Paragon XP +' + (12 * l) + '%'; } },
    { key: 'temperArt', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '⚒', name: 'Temper Artistry', max: 15, cost: pw(1200, 1.45), fx: function (l) { return 'Temper stat bonus +' + (4 * l) + '%'; } },
    { key: 'shardLure', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '❂', name: 'Shard Lure', max: 20, cost: pw(1500, 1.45), fx: function (l) { return 'Mythic Shards +' + (10 * l) + '%'; } },
    { key: 'capAsc', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '⬆', name: 'Ascendant Ceiling', max: 20, cost: pw(2000, 1.45), fx: function (l) { return 'Heroine level cap +' + (5 * l); } },
    { key: 'bossBane', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '☠', name: 'Bossbane Sigil', max: 25, cost: pw(1200, 1.42), fx: function (l) { return 'Boss, Raid, World Boss & Gauntlet damage +' + (10 * l) + '%'; } }
  ];
  var CATS = [['battle', '⚔ Battle'], ['economy', '● Economy'], ['modes', '✦ Modes'], ['prestige', '✧ Prestige'], ['ascension', '✦ Ascension']];
  var cat = 'battle';
  function store(u) { return u.pup ? S().pup : S().upg; }
  function lvl(u) { return store(u)[u.key] || 0; }
  // v2.4.0: Soul Shop 'Overclocked Workshop' raises gold upgrade max levels by +20% per rank (not Prestige).
  function maxOf(u) { if (u.pup || !C.upgCapMult) return u.max; return Math.round(u.max * C.upgCapMult()); }
  function curOf(u) { return u.cur === 'gems' ? S().gems : S().gold; }
  function locked(u) { var s = S(); return (u.pup && !(s.rebirths > 0 || s.highest >= 25)) || (u.minRb && (s.rebirths | 0) < u.minRb); }
  // v4.2.1: buy quantity ×1 / ×10 / ×100 / Max (same convention as the Soul Shop: ×N buys exactly min(N, levels left) or nothing; Max buys every affordable level)
  var QTY = [['1', '×1'], ['10', '×10'], ['100', '×100'], ['max', 'Max']], qty = '1';
  try { var q0 = sessionStorage.getItem('orbSirens.upgQty'); if (QTY.some(function (q) { return q[0] === q0; })) qty = q0; } catch (e) { }
  function plan(u, q) {
    var l = lvl(u), left = Math.max(0, maxOf(u) - l), have = curOf(u), k = 0, cost = 0;
    q = q || qty; var want = q === 'max' ? left : Math.min(+q, left);
    while (k < want) { var c = u.cost(l + k); if (q === 'max' && cost + c > have) break; cost += c; k++; }
    if (q === 'max' && k === 0 && left > 0) return { k: 0, cost: u.cost(l), ok: false, next: 1 };
    return { k: k, cost: cost, ok: k > 0 && have >= cost, next: k };
  }
  function btnState(u) {
    var l = lvl(u), maxed = l >= maxOf(u), lk = locked(u), cur = u.cur === 'gems' ? '◆' : '●';
    if (maxed) return { dis: true, lab: 'MAX', fx: u.fx(l) + ' · MAX' };
    var pl = plan(u), n = Math.max(1, pl.next);
    if (lk) return { dis: true, lab: '🔒', fx: u.fx(l) + ' → ' + u.fx(l + 1) };
    return { dis: !pl.ok, lab: (n > 1 ? '+' + n + ' · ' : '') + fmt(pl.cost) + ' ' + cur, fx: u.fx(l) + ' → ' + u.fx(l + n), pl: pl };
  }
  function buy(key, q) {
    var u = DEFS.filter(function (x) { return x.key === key; })[0], s = S();
    if (!u || lvl(u) >= maxOf(u) || locked(u)) return 0;
    var pl = plan(u, q || '1'); if (!pl.ok) return 0;
    if (u.cur === 'gems') { if (s.gems < pl.cost) return 0; s.gems -= pl.cost; } else { if (s.gold < pl.cost) return 0; s.gold -= pl.cost; }
    store(u)[u.key] = lvl(u) + pl.k; if (C.dirty) C.dirty(); C.save(); return pl.k;
  }
  function render() {
    var s = S(), box = $('#upgrades'); if (!box) return;
    var tabs = '<div class="chiprow upg-tabs">' + CATS.map(function (c) {
      var n = DEFS.filter(function (u) { return u.cat === c[0]; }).length, aff = DEFS.some(function (u) { return u.cat === c[0] && !locked(u) && lvl(u) < maxOf(u) && curOf(u) >= u.cost(lvl(u)); });
      return '<button class="pchip' + (cat === c[0] ? ' on' : '') + (aff ? ' aff' : '') + '" data-ut="' + c[0] + '">' + c[1] + ' <small>' + n + '</small></button>';
    }).join('') + '</div>';
    var note = cat === 'ascension' ? '<p class="hint">Ascension Prestige costs ◆ gems, <b>survives Rebirth</b>, and unlocks at Rebirth 10. It boosts Souls, Stardust, Relic Cores, Paragon XP, Tempering, Mythic Shards, the level cap and boss damage.</p>' : cat === 'prestige' ? '<p class="hint">Prestige upgrades cost ◆ gems, <b>survive Ascension Rebirth</b>, and unlock after you clear all 5 realms or rebirth once.</p>' : cat === 'modes' ? '<p class="hint">Gold upgrades that boost rewards from Events, Raids, World Boss, Tower and Expeditions. Event-shop upgrades are in the Event page.</p>' : '';
    var qbar = '<div class="seg ss-qty upg-qty">' + QTY.map(function (q) { return '<button data-uq="' + q[0] + '" class="' + (qty === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>';
    box.innerHTML = tabs + qbar + note + DEFS.filter(function (u) { return u.cat === cat; }).map(function (u) {
      var l = lvl(u), lk = locked(u), st = btnState(u);
      return '<div class="upg' + (lk ? ' lock' : '') + '"><span class="uico">' + window.OSIcons.upg(u.key) + '</span><div><b>' + u.name + '</b> <span class="hint">Lv ' + l + '/' + maxOf(u) + '</span><br><small data-ufx="' + u.key + '">' + st.fx + '</small></div>' +
        '<button class="small" data-u="' + u.key + '"' + (st.dis ? ' disabled' : '') + '>' + st.lab + '</button></div>';
    }).join('');
    $$('#upgrades [data-uq]').forEach(function (b) { b.onclick = function () { qty = b.dataset.uq; try { sessionStorage.setItem('orbSirens.upgQty', qty); } catch (e) { } C.sfx('click'); render(); }; });
    $$('#upgrades [data-ut]').forEach(function (b) { b.onclick = function () { cat = b.dataset.ut; C.sfx('click'); render(); }; });
    $$('#upgrades [data-u]').forEach(function (b) { b.onclick = function () { var u = DEFS.filter(function (x) { return x.key === b.dataset.u; })[0]; var n = buy(b.dataset.u, qty); if (n) { C.sfx('coin'); C.renderAll(); C.toast(u.name + (n > 1 ? ' +' + n + ' levels → Lv ' + lvl(u) : ' upgraded!')); } }; });
  }
  function tick() {
    $$('#upgrades [data-u]').forEach(function (b) { var u = DEFS.filter(function (x) { return x.key === b.dataset.u; })[0], st = btnState(u); b.disabled = st.dis; if (b.textContent !== st.lab) b.textContent = st.lab; var f = $('#upgrades [data-ufx="' + u.key + '"]'); if (f && f.textContent !== st.fx) f.textContent = st.fx; });
  }
  window.OSUpg = { DEFS: DEFS, render: render, tick: tick, buy: buy, lvl: lvl, plan: plan, maxOf: maxOf, get qty() { return qty; }, cost: function (k) { var u = DEFS.filter(function (x) { return x.key === k; })[0]; return u.cost(lvl(u)); } };
})();
