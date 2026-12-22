/* Orb Sirens v2.2 - Upgrade panel: 4 categories, 27 gold upgrades + 6 gem-paid Prestige tiers that survive Rebirth. */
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
    { key: 'hp', cat: 'battle', icon: '♡', name: 'Spa Day', max: 60, cost: pw(130, 2), fx: function (l) { return 'Team HP +' + (10 * l) + '%'; } },
    { key: 'atk', cat: 'battle', icon: '⚔', name: 'Whetstone Ritual', max: 40, cost: pw(160, 1.7), fx: function (l) { return 'Team ATK +' + (5 * l) + '%'; } },
    { key: 'rcv', cat: 'battle', icon: '✚', name: 'Herbal Tea Blend', max: 25, cost: pw(140, 1.65), fx: function (l) { return 'Heal-orb power +' + (8 * l) + '%'; } },
    { key: 'crit', cat: 'battle', icon: '✦', name: 'Lucky Charm Polish', max: 20, cost: pw(220, 1.8), fx: function (l) { return 'Crit chance +' + l + '%'; } },
    { key: 'combo', cat: 'battle', icon: '❖', name: 'Combo Choreography', max: 15, cost: pw(300, 1.85), fx: function (l) { return 'Per-combo bonus +' + l + '% (×' + (1 + 0.25 + 0.01 * l).toFixed(2) + ' each)'; } },
    { key: 'chain', cat: 'battle', icon: '⛓', name: 'Pattern Resonance', max: 15, cost: pw(360, 1.85), fx: function (l) { return 'Pattern-chain damage +' + (3 * l) + '%'; } },
    { key: 'skill', cat: 'battle', icon: '☆', name: 'Warm-up Stretches', max: 5, cost: pw(2500, 3.2), fx: function (l) { return 'Skills start ' + l + ' turn' + (l === 1 ? '' : 's') + ' charged'; } },
    { key: 'skyamp', cat: 'battle', icon: '☄', name: 'Sky Whisperer', max: 15, cost: pw(900, 1.9), fx: function (l) { return 'Every skyfall buff +' + (2 * l) + '% (skills, leaders, awakenings)'; } },
    { key: 'enhpow', cat: 'battle', icon: '✦', name: 'Enhancement Studio', max: 20, cost: pw(700, 1.8), fx: function (l) { return 'Enhanced orbs hit +' + (5 * l) + '% harder (' + (10 * (1 + 0.05 * l)).toFixed(1) + '% per orb)'; } },
    { key: 'fxrate', cat: 'battle', icon: '✧', name: 'Gilded Skies', max: 10, cost: pw(1200, 2), fx: function (l) { return 'Natural Enhanced skyfall +' + (1.5 * l).toFixed(1).replace('.0', '') + '%'; } },
    // ---------------- Economy
    { key: 'gold', cat: 'economy', icon: '●', name: 'Tip Jar', max: 60, cost: pw(150, 2), fx: function (l) { return 'All gold +' + (25 * l) + '%'; } },
    { key: 'idle', cat: 'economy', icon: '☕', name: 'Maid Café Franchise', max: 60, cost: pw(200, 2.1), fx: function (l) { return 'Idle gold +' + (50 * l) + '%'; } },
    { key: 'xp', cat: 'economy', icon: '↑', name: 'Training Montage', max: 30, cost: pw(180, 1.7), fx: function (l) { return 'Battle XP +' + (10 * l) + '%'; } },
    { key: 'gem', cat: 'economy', icon: '◆', name: 'Gem Appraiser', max: 20, cost: pw(500, 1.8), fx: function (l) { return 'Gem rewards +' + (3 * l) + '%'; } },
    { key: 'offcap', cat: 'economy', icon: '🌙', name: 'Late-Night Shift', max: 12, cost: pw(800, 2.1), fx: function (l) { return 'Offline cap ' + (12 + l) + 'h'; } },
    { key: 'offrate', cat: 'economy', icon: '☾', name: 'Autopilot Café', max: 20, cost: pw(600, 1.9), fx: function (l) { return 'Offline earnings +' + (10 * l) + '%'; } },
    { key: 'offdrill', cat: 'economy', icon: '🛌', name: 'Dream Drill', max: 10, cost: pw(1500, 2.0), fx: function (l) { return 'Offline auto battles: +' + (5 * l) + '% rewards, ' + (3 * l) + '% faster'; } },
    // ---------------- Modes
    { key: 'evcur', cat: 'modes', icon: '🎉', name: 'Festival Planner', max: 25, cost: pw(400, 1.75), fx: function (l) { return 'Event currency +' + (4 * l) + '%'; } },
    { key: 'raidsig', cat: 'modes', icon: '✠', name: 'Raid Quartermaster', max: 25, cost: pw(450, 1.75), fx: function (l) { return 'Raid Sigils +' + (4 * l) + '%'; } },
    { key: 'wbmed', cat: 'modes', icon: '☄', name: 'Hunter\u2019s Guild Rank', max: 25, cost: pw(450, 1.75), fx: function (l) { return 'World Boss Medals +' + (4 * l) + '%'; } },
    { key: 'towerrw', cat: 'modes', icon: '🗼', name: 'Tower Patron', max: 20, cost: pw(420, 1.8), fx: function (l) { return 'Tower rewards +' + (5 * l) + '%'; } },
    { key: 'expspeed', cat: 'modes', icon: '🧭', name: 'Swift Scouts', max: 15, cost: pw(500, 1.85), fx: function (l) { return 'Expeditions ' + (3 * l) + '% faster'; } },
    { key: 'expslot', cat: 'modes', icon: '⛺', name: 'Expedition Camp', max: 3, cost: pw(20000, 12), fx: function (l) { return '+' + l + ' expedition slot' + (l === 1 ? '' : 's'); } },
    // ---------------- Prestige (gems, survive Rebirth)
    { key: 'forge', cat: 'prestige', pup: true, cur: 'gems', icon: '✧', name: 'Soul Forge', max: 10, cost: pw(300, 1.8), fx: function (l) { return 'All heroine stats +' + (10 * l) + '%'; } },
    { key: 'hearth', cat: 'prestige', pup: true, cur: 'gems', icon: '♨', name: 'Eternal Hearth', max: 10, cost: pw(250, 1.75), fx: function (l) { return 'All gold +' + (50 * l) + '%'; } },
    { key: 'chrono', cat: 'prestige', pup: true, cur: 'gems', icon: '⌛', name: 'Chrono Mastery', max: 5, cost: pw(500, 2.2), fx: function (l) { return 'Move time +' + (0.2 * l).toFixed(1) + 's'; } },
    { key: 'archive', cat: 'prestige', pup: true, cur: 'gems', icon: '📖', name: 'Grand Archive', max: 10, cost: pw(400, 1.85), fx: function (l) { return 'Event/Raid/Medal/Tower rewards +' + (10 * l) + '%'; } },
    { key: 'fxplus', cat: 'prestige', pup: true, cur: 'gems', icon: '◈', name: 'Prism Lens', max: 4, cost: pw(450, 2.1), fx: function (l) { return 'Orb-effect skills affect +' + Math.floor(l / 2) + ' more orb' + (Math.floor(l / 2) === 1 ? '' : 's') + (l % 2 ? ' (next level unlocks +1)' : ''); } },
    { key: 'dilate', cat: 'prestige', pup: true, cur: 'gems', icon: '☽', name: 'Time Dilation', max: 4, cost: pw(600, 2.4), fx: function (l) { return 'Offline earnings +' + (25 * l) + '%'; } }
  ];
  var CATS = [['battle', '⚔ Battle'], ['economy', '● Economy'], ['modes', '✦ Modes'], ['prestige', '✧ Prestige']];
  var cat = 'battle';
  function store(u) { return u.pup ? S().pup : S().upg; }
  function lvl(u) { return store(u)[u.key] || 0; }
  // v2.4.0: Soul Shop 'Overclocked Workshop' raises gold upgrade max levels by +20% per rank (not Prestige).
  function maxOf(u) { if (u.pup || !C.upgCapMult) return u.max; return Math.round(u.max * C.upgCapMult()); }
  function curOf(u) { return u.cur === 'gems' ? S().gems : S().gold; }
  function locked(u) { var s = S(); return u.pup && !(s.rebirths > 0 || s.highest >= 25); }
  function buy(key) {
    var u = DEFS.filter(function (x) { return x.key === key; })[0], l = lvl(u), cost = u.cost(l), s = S();
    if (!u || l >= maxOf(u) || locked(u)) return false;
    if (u.cur === 'gems') { if (s.gems < cost) return false; s.gems -= cost; } else { if (s.gold < cost) return false; s.gold -= cost; }
    store(u)[u.key] = l + 1; C.save(); return true;
  }
  function render() {
    var s = S(), box = $('#upgrades'); if (!box) return;
    var tabs = '<div class="chiprow upg-tabs">' + CATS.map(function (c) {
      var n = DEFS.filter(function (u) { return u.cat === c[0]; }).length, aff = DEFS.some(function (u) { return u.cat === c[0] && !locked(u) && lvl(u) < maxOf(u) && curOf(u) >= u.cost(lvl(u)); });
      return '<button class="pchip' + (cat === c[0] ? ' on' : '') + (aff ? ' aff' : '') + '" data-ut="' + c[0] + '">' + c[1] + ' <small>' + n + '</small></button>';
    }).join('') + '</div>';
    var note = cat === 'prestige' ? '<p class="hint">Prestige upgrades cost ◆ gems, <b>survive Ascension Rebirth</b>, and unlock after you clear all 5 realms or rebirth once.</p>' : cat === 'modes' ? '<p class="hint">Gold upgrades that boost rewards from Events, Raids, World Boss, Tower and Expeditions. Event-shop upgrades are in the Event page.</p>' : '';
    box.innerHTML = tabs + note + DEFS.filter(function (u) { return u.cat === cat; }).map(function (u) {
      var l = lvl(u), maxed = l >= maxOf(u), cost = u.cost(l), lk = locked(u), cur = u.cur === 'gems' ? '◆' : '●';
      return '<div class="upg' + (lk ? ' lock' : '') + '"><span class="uico">' + window.OSIcons.upg(u.key) + '</span><div><b>' + u.name + '</b> <span class="hint">Lv ' + l + '/' + maxOf(u) + '</span><br><small>' + (maxed ? u.fx(l) + ' · MAX' : u.fx(l) + ' → ' + u.fx(l + 1)) + '</small></div>' +
        '<button class="small" data-u="' + u.key + '"' + (maxed || lk || curOf(u) < cost ? ' disabled' : '') + '>' + (maxed ? 'MAX' : lk ? '🔒' : fmt(cost) + ' ' + cur) + '</button></div>';
    }).join('');
    $$('#upgrades [data-ut]').forEach(function (b) { b.onclick = function () { cat = b.dataset.ut; C.sfx('click'); render(); }; });
    $$('#upgrades [data-u]').forEach(function (b) { b.onclick = function () { var u = DEFS.filter(function (x) { return x.key === b.dataset.u; })[0]; if (buy(b.dataset.u)) { C.sfx('coin'); C.renderAll(); C.toast(u.name + ' upgraded!'); } }; });
  }
  function tick() {
    $$('#upgrades [data-u]').forEach(function (b) { var u = DEFS.filter(function (x) { return x.key === b.dataset.u; })[0]; b.disabled = lvl(u) >= maxOf(u) || locked(u) || curOf(u) < u.cost(lvl(u)); });
  }
  window.OSUpg = { DEFS: DEFS, render: render, tick: tick, buy: buy, lvl: lvl, cost: function (k) { var u = DEFS.filter(function (x) { return x.key === k; })[0]; return u.cost(lvl(u)); } };
})();
