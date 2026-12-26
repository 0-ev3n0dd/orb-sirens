/* Orb Sirens v4.3.0 - Soul Shop: 57 permanent Soul upgrades (51 capped in 4 categories + 6 uncapped ∞ Infinite) and the 18-item Soul Exchange.
   Effects are applied in game.js (C.SU + endgame helpers); game.js SUP_MAX mirrors every max here.
   Rendered into Quests → Rebirth and Hub → Ascension → ✧ Soul Shop. Spending Souls never lowers Lifetime Souls. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, fmt = C.fmt;
  function S() { return C.S; }
  function bagCheck() { return C.bagCount() >= C.GEAR_CAP ? 'Your bag is full (' + C.GEAR_CAP + '). Salvage something first.' : null; }
  var SOUL_SHOP = [
    { key: 'limitBreak', cat: 'caps', icon: '⬆', name: 'Limit Break', max: 50, base: 8, g: 1.32, fx: function (l) { return 'Heroine level cap +' + 10 * l; } },
    { key: 'upgCap', cat: 'caps', icon: '⚙', name: 'Overclocked Workshop', max: 20, base: 12, g: 1.4, fx: function (l) { return 'Gold upgrade max levels +' + 20 * l + '%'; } },
    { key: 'gearAscend', cat: 'caps', icon: '💍', name: 'Relic Ascension', max: 50, base: 7, g: 1.32, fx: function (l) { return 'New gear stats +' + 12 * l + '%, better rarity odds'; } },
    { key: 'paraAmp', cat: 'caps', icon: '◎', name: 'Paragon Ascension', max: 40, base: 10, g: 1.33, fx: function (l) { return 'Paragon XP +' + 15 * l + '%'; } },
    { key: 'temperDisc', cat: 'caps', icon: '⚒', name: 'Temper Forge', max: 15, base: 12, g: 1.38, fx: function (l) { return 'Temper Gold & Stardust cost -' + 4 * l + '% (max -60% with milestones) · Temper stat bonus +' + 5 * l + '%'; } },
    { key: 'comboAmp', cat: 'combat', icon: '❖', name: 'Combo Overdrive', max: 50, base: 6, g: 1.32, fx: function (l) { return 'Combo & crit damage ×' + Math.pow(1.10, l).toFixed(2); } },
    { key: 'skillRes', cat: 'combat', icon: '☆', name: 'Arcane Reservoir', max: 15, base: 9, g: 1.42, fx: function (l) { return 'Skills start +' + l + ' charged, skill damage & heal +' + 15 * l + '%'; } },
    { key: 'leadAmp', cat: 'combat', icon: '♛', name: 'Sovereign Aura', max: 40, base: 8, g: 1.34, fx: function (l) { return 'Leader skill bonuses +' + 8 * l + '%'; } },
    { key: 'bossSlay', cat: 'combat', icon: '☠', name: 'Boss Annihilator', max: 40, base: 10, g: 1.33, fx: function (l) { return '+' + 18 * l + '% damage to Bosses, Raids, World Boss & Gauntlet'; } },
    { key: 'elemAmp', cat: 'combat', icon: '☯', name: 'Elemental Convergence', max: 40, base: 10, g: 1.33, fx: function (l) { return '+' + 12 * l + '% elemental advantage & dual-element Mythic damage'; } },
    { key: 'critSoul', cat: 'combat', icon: '✷', name: 'Critical Surge', max: 20, base: 12, g: 1.36, fx: function (l) { return '+' + 2 * l + '% Crit chance · +' + 15 * l + '% Crit damage'; } },
    { key: 'orbAmp', cat: 'combat', icon: '◉', name: 'Orb Cascade', max: 40, base: 10, g: 1.36, fx: function (l) { return '+' + 10 * l + '% orb match damage & heal'; } },
    { key: 'dustAmp', cat: 'endgame', icon: '✦', name: 'Stardust Harvester', max: 50, base: 8, g: 1.3, fx: function (l) { return '+' + 20 * l + '% Stardust from all sources'; } },
    { key: 'coreAmp', cat: 'endgame', icon: '◈', name: 'Relic Core Magnet', max: 40, base: 9, g: 1.32, fx: function (l) { return '+' + 15 * l + '% Relic Core gain'; } },
    { key: 'shardAmp', cat: 'endgame', icon: '❂', name: 'Mythic Shard Conduit', max: 30, base: 12, g: 1.36, fx: function (l) { return '+' + 12 * l + '% Mythic Shards (summons, Altar dupes, Season, bosses, Gauntlet, guild)'; } },
    { key: 'guildAmp', cat: 'endgame', icon: '⚑', name: 'Guild Crest Amplifier', max: 30, base: 10, g: 1.36, fx: function (l) { return '+' + 15 * l + '% Guild Marks & Guild XP'; } },
    { key: 'soulHarv', cat: 'econ', icon: '✧', name: 'Soul Harvest', max: 50, base: 10, g: 1.38, fx: function (l) { return 'Soul gain ×' + Math.pow(1.18, l).toFixed(2); } },
    { key: 'astralMint', cat: 'econ', icon: '◆', name: 'Astral Mint', max: 50, base: 6, g: 1.32, fx: function (l) { return 'Gems, Essence, XP & Bond +' + 15 * l + '%'; } },
    { key: 'chronicle', cat: 'econ', icon: '📜', name: 'Chronicle Mastery', max: 50, base: 7, g: 1.32, fx: function (l) { return 'Event, Raid, World Boss, Tower & Expedition rewards +' + 20 * l + '%'; } },
    { key: 'offAmp', cat: 'econ', icon: '🌙', name: 'Offline Warp', max: 30, base: 9, g: 1.36, fx: function (l) { return '+' + 25 * l + '% Offline earnings · +' + l + 'h offline cap'; } },
    { key: 'lootAmp', cat: 'econ', icon: '🍀', name: 'Loot Luck', max: 30, base: 10, g: 1.36, fx: function (l) { return '+' + 15 * l + '% gear drop rate & better rarity luck'; } },
    { key: 'inherit', cat: 'econ', icon: '🏦', name: 'Inheritance Vault', max: 10, base: 10, g: 1.5, fx: function (l) { return 'Keep ' + Math.round(inheritKeep(l) * 100) + '% of gold upgrade levels on Rebirth' + (l ? ', start with ' + fmt(inheritGold(l, Math.max(1, S().rebirths))) + ' ●' : ', plus starting gold'); } },    // ---- v4.3.0 new permanent Soul upgrades
    { key: 'temperCap', cat: 'caps', icon: '⚒', name: 'Temper Cap Breaker', max: 15, base: 25, g: 1.35, fx: function (l) { return 'Max gear Temper +15 → +' + (15 + l); } },
    { key: 'bagCap', cat: 'caps', icon: '🎒', name: 'Bag Vault Expansion', max: 20, base: 15, g: 1.3, fx: function (l) { return 'Bag capacity ' + (250 + 25 * l) + ' (+' + 25 * l + ' slots)'; } },
    { key: 'limitBreak2', cat: 'caps', icon: '⬆', name: 'Heroine Limit Break II', max: 30, base: 20, g: 1.33, fx: function (l) { return 'Heroine level cap +' + 20 * l; } },
    { key: 'upgCap2', cat: 'caps', icon: '⚙', name: 'Gold Cap Overdrive II', max: 20, base: 30, g: 1.4, fx: function (l) { return 'Gold upgrade max levels +' + 20 * l + '% more'; } },
    { key: 'relicCap', cat: 'caps', icon: '◈', name: 'Relic Cap Breaker', max: 10, base: 40, g: 1.45, fx: function (l) { return 'Relic max level 40 → ' + (40 + 6 * l); } },
    { key: 'starMastery', cat: 'caps', icon: '✦', name: 'Constellation Mastery', max: 15, base: 20, g: 1.36, fx: function (l) { return 'Constellation Stardust cost -' + 3 * l + '%'; } },
    { key: 'superCrit', cat: 'combat', icon: '✸', name: 'Super Crit Engine', max: 25, base: 20, g: 1.34, fx: function (l) { return '+' + l + '% Super Crit chance · Super Crit damage +' + 15 * l + '% (crit past 100% → Super Crit)'; } },
    { key: 'skillEcho', cat: 'combat', icon: '↻', name: 'Skill Echo', max: 20, base: 25, g: 1.36, fx: function (l) { return Math.min(50, 2 * l) + '% chance a skill is instantly ready to cast again'; } },
    { key: 'abyssSlay', cat: 'combat', icon: '🌀', name: 'Abyssal Slayer', max: 25, base: 15, g: 1.33, fx: function (l) { return '+' + 15 * l + '% damage in the Endless Abyss'; } },
    { key: 'gauntCrush', cat: 'combat', icon: '⚔', name: 'Gauntlet Crusher', max: 25, base: 15, g: 1.33, fx: function (l) { return '+' + 15 * l + '% damage in the Boss Gauntlet'; } },
    { key: 'dualSov', cat: 'combat', icon: '☯', name: 'Dual-Element Sovereign', max: 25, base: 18, g: 1.33, fx: function (l) { return '+' + 15 * l + '% dual-element Mythic damage'; } },
    { key: 'shieldWall', cat: 'combat', icon: '🛡', name: 'Shield Wall', max: 20, base: 18, g: 1.36, fx: function (l) { return 'Damage taken -' + 2 * l + '% (total cap -60%)'; } },
    { key: 'lifesteal', cat: 'combat', icon: '🩸', name: 'Lifesteal Aura', max: 20, base: 20, g: 1.36, fx: function (l) { return 'Heal ' + (0.5 * l).toFixed(1).replace('.0', '') + '% of damage dealt each turn (max 10% HP)'; } },
    { key: 'openVolley', cat: 'combat', icon: '💥', name: 'Opening Volley', max: 25, base: 15, g: 1.33, fx: function (l) { return '+' + 20 * l + '% damage on the first turn of every battle'; } },
    { key: 'supernova', cat: 'endgame', icon: '🌟', name: 'Stardust Supernova', max: 30, base: 15, g: 1.3, fx: function (l) { return '+' + 25 * l + '% Stardust (multiplies)'; } },
    { key: 'coreOver', cat: 'endgame', icon: '◈', name: 'Relic Core Overdrive', max: 30, base: 16, g: 1.3, fx: function (l) { return '+' + 20 * l + '% Relic Cores (multiplies)'; } },
    { key: 'mythConv2', cat: 'endgame', icon: '❂', name: 'Mythic Convergence II', max: 25, base: 20, g: 1.34, fx: function (l) { return '+' + 15 * l + '% Mythic Shards (multiplies)'; } },
    { key: 'paraOver2', cat: 'endgame', icon: '◎', name: 'Paragon Overdrive II', max: 30, base: 16, g: 1.3, fx: function (l) { return '+' + 20 * l + '% Paragon XP (multiplies)'; } },
    { key: 'seasonAcc', cat: 'endgame', icon: '🎫', name: 'Season Accelerator', max: 20, base: 12, g: 1.34, fx: function (l) { return '+' + 10 * l + '% Season XP'; } },
    { key: 'titanSlay', cat: 'endgame', icon: '⚑', name: 'Guild Titan Slayer', max: 25, base: 18, g: 1.33, fx: function (l) { return '+' + 20 * l + '% damage in Guild Raids & vs the Guild Titan'; } },
    { key: 'awakenAmp', cat: 'endgame', icon: '✪', name: 'Awakening Amplifier', max: 20, base: 22, g: 1.36, fx: function (l) { return 'Each awakening rank gives +' + (15 + 2 * l) + '% stats (base 15%)'; } },
    { key: 'constellRes', cat: 'endgame', icon: '✧', name: 'Constellation Resonance', max: 20, base: 20, g: 1.36, fx: function (l) { return 'All Constellation bonuses +' + 5 * l + '%'; } },
    { key: 'soulCascade', cat: 'econ', icon: '✧', name: 'Soul Cascade', max: 20, base: 30, g: 1.4, fx: function (l) { return 'Soul gain ×' + Math.pow(1.08, l).toFixed(2) + ' (compounding)'; } },
    { key: 'rebMomentum', cat: 'econ', icon: '🚀', name: 'Rebirth Momentum', max: 20, base: 18, g: 1.34, fx: function (l) { return '+' + 15 * l + '% all Gold & XP'; } },
    { key: 'prismFlood', cat: 'econ', icon: '❀', name: 'Prism Essence Flood', max: 25, base: 14, g: 1.32, fx: function (l) { return '+' + 20 * l + '% Essence & Bond'; } },
    { key: 'gemSynth', cat: 'econ', icon: '◆', name: 'Gem Synthesizer', max: 25, base: 16, g: 1.33, fx: function (l) { return '+' + 12 * l + '% gem rewards'; } },
    { key: 'salvAlch', cat: 'econ', icon: '♻', name: 'Salvage Alchemist', max: 20, base: 12, g: 1.34, fx: function (l) { return '+' + 15 * l + '% salvage gold & Essence'; } },
    { key: 'craftSurge', cat: 'econ', icon: '⚒', name: 'Craft Rarity Surge', max: 20, base: 15, g: 1.34, fx: function (l) { return 'Craft rarity luck +' + 10 * l + '%'; } },
    { key: 'setForge', cat: 'econ', icon: '🎁', name: 'Set Forge Mastery', max: 20, base: 18, g: 1.36, fx: function (l) { return 'Mythic Set drop chance +' + 3 * l + '% · Mythic Set forge cost -' + 3 * l + '%'; } },
    // ---- v4.3.0 ∞ Infinite: Lv 9999 Soul sinks
    { key: 'infMight', cat: 'inf', inf: true, icon: '⚔', name: 'Infinite Soul Might', max: 9999, base: 30, g: 1.07, fx: function (l) { return '+' + 5 * l + '% ATK/HP/RCV'; } },
    { key: 'infFortune', cat: 'inf', inf: true, icon: '●', name: 'Infinite Soul Fortune', max: 9999, base: 25, g: 1.07, fx: function (l) { return '+' + 10 * l + '% all Gold'; } },
    { key: 'infHarvest', cat: 'inf', inf: true, icon: '✧', name: 'Infinite Soul Harvest', max: 9999, base: 40, g: 1.08, fx: function (l) { return '+' + 2 * l + '% Soul gain'; } },
    { key: 'infDust', cat: 'inf', inf: true, icon: '✦', name: 'Infinite Stardust Flow', max: 9999, base: 25, g: 1.07, fx: function (l) { return '+' + 5 * l + '% Stardust'; } },
    { key: 'infPara', cat: 'inf', inf: true, icon: '◎', name: 'Infinite Paragon Conduit', max: 9999, base: 25, g: 1.07, fx: function (l) { return '+' + 5 * l + '% Paragon XP'; } },
    { key: 'infRelic', cat: 'inf', inf: true, icon: '◈', name: 'Infinite Relic Resonance', max: 9999, base: 30, g: 1.07, fx: function (l) { return 'All Relic bonuses +' + 2 * l + '%'; } }
  ];
  var SHOP_CATS = [['caps', '⬆ Cap Breaks'], ['combat', '⚔ Combat'], ['endgame', '✦ v4 Endgame'], ['econ', '◆ Economy & Modes'], ['inf', '∞ Infinite'], ['exchange', '✧ Soul Exchange']];
  // repeatable Soul sinks: spend unspent Souls, never touch Lifetime Souls. Rewards are exact unless noted. Prices drop with Ascension 'Soul Broker'.
  var EXCHANGE = [
    { id: 'shard15', icon: '❂', name: 'Mythic Shards Pack', cost: 40, give: function (s) { s.myth.shards += 15; return '+15 Mythic Shards'; }, txt: function () { return '+15 Mythic Shards'; } },
    { id: 'shard60', icon: '❂', name: 'Mythic Shards Hoard', cost: 140, give: function (s) { s.myth.shards += 60; return '+60 Mythic Shards'; }, txt: function () { return '+60 Mythic Shards'; } },
    { id: 'dust250', icon: '✦', name: 'Stardust Cache', cost: 25, give: function (s) { s.stars.dust += 250; return '+250 Stardust'; }, txt: function () { return '+250 Stardust'; } },
    { id: 'dust1200', icon: '✦', name: 'Stardust Vault', cost: 100, give: function (s) { s.stars.dust += 1200; return '+1,200 Stardust'; }, txt: function () { return '+1,200 Stardust'; } },
    { id: 'core12', icon: '◈', name: 'Relic Core Crate', cost: 35, give: function (s) { s.relics.cores += 12; return '+12 Relic Cores'; }, txt: function () { return '+12 Relic Cores'; } },
    { id: 'core50', icon: '◈', name: 'Relic Core Vault', cost: 125, give: function (s) { s.relics.cores += 50; return '+50 Relic Cores'; }, txt: function () { return '+50 Relic Cores'; } },
    { id: 'gem500', icon: '◆', name: 'Gem Trove', cost: 30, give: function (s) { s.gems += 500; return '+500 ◆'; }, txt: function () { return '+500 ◆ Gems'; } },
    { id: 'gem2500', icon: '◆', name: 'Grand Gem Trove', cost: 130, give: function (s) { s.gems += 2500; return '+2,500 ◆'; }, txt: function () { return '+2,500 ◆ Gems'; } },
    { id: 'ess150', icon: '❀', name: 'Prismatic Essence Pack', cost: 20, give: function (s) { C.ATTR.forEach(function (k) { s.mats[k] = (s.mats[k] || 0) + 150; }); return '+150 of all 5 Essences'; }, txt: function () { return '+150 of all 5 Essences'; } },
    { id: 'setchest', icon: '🎁', name: 'Mythic Set Gear Chest', cost: 80, check: bagCheck,
      give: function () { var g = C.makeSanctumGear(Math.random() < 0.5 ? 'seraphic' : 'astral'); C.addGear(g, { manual: true }); return g.name + ' (' + D.SETS[g.set].name + ')'; }, txt: function () { return 'Guaranteed Mythic Set piece: Seraphic Aegis or Eclipse Sovereign'; } },
    { id: 'tome', icon: '📘', name: 'Paragon XP Tome', cost: 30, give: function (s) { var x = tomeXp(s), up = C.paraAdd ? C.paraAdd(x) : 0; return '+' + fmt(x) + ' Paragon XP' + (up ? ' · +' + up + ' level' + (up === 1 ? '' : 's') : ''); }, txt: function (s) { return '+' + fmt(tomeXp(s)) + ' Paragon XP (1.5× your current level, scales with Paragon)'; } },
    // ---- v4.3.0 new Soul Exchange items
    { id: 'seraChest', icon: '🎁', name: 'Seraphic Set Chest', cost: 90, check: bagCheck, give: function () { var g = C.makeSanctumGear('seraphic'); C.addGear(g, { manual: true }); return g.name; }, txt: function () { return 'Guaranteed Mythic Seraphic Aegis set piece'; } },
    { id: 'eclipseChest', icon: '🎁', name: 'Eclipse Sovereign Chest', cost: 90, check: bagCheck, give: function () { var g = C.makeSanctumGear('astral'); C.addGear(g, { manual: true }); return g.name; }, txt: function () { return 'Guaranteed Mythic Eclipse Sovereign set piece'; } },
    { id: 'marks250', icon: '⚑', name: 'Guild Marks Crate', cost: 45, check: function () { return S().guild ? null : 'Join a guild first (Hub → Guild).'; }, give: function (s) { s.guild.marks = (s.guild.marks || 0) + 250; return '+250 Guild Marks'; }, txt: function () { return '+250 Guild Marks'; } },
    { id: 'sigil150', icon: '✠', name: 'Raid Sigil Cache', cost: 40, give: function (s) { s.raid.tokens = (s.raid.tokens || 0) + 150; return '+150 Raid Sigils'; }, txt: function () { return '+150 Raid Sigils'; } },
    { id: 'medal150', icon: '☄', name: 'World Boss Medal Cache', cost: 40, give: function (s) { s.medals = (s.medals || 0) + 150; return '+150 World Boss Medals'; }, txt: function () { return '+150 World Boss Medals'; } },
    { id: 'warp4h', icon: '⌛', name: '4-Hour Time Warp', cost: 60, give: function () { var w = C.timeWarp(4 * 3600); return '+' + fmt(w.gold) + ' ● · +' + fmt(w.xp) + ' XP · +' + fmt(w.ess) + ' Essence · +' + fmt(w.dust) + ' Stardust'; }, txt: function () { return '4 hours of instant offline Gold, XP, Essence & Stardust'; } },
    { id: 'feast', icon: '♡', name: 'Team Bond Feast', cost: 50, check: function () { return C.team().some(function (id) { return id && S().roster[id] && S().roster[id].bond < 10; }) ? null : 'Everyone on your team is already at Bond 10.'; }, give: function () { var out = []; C.team().forEach(function (id) { if (id) C.gainBond(id, 25, out); }); return '+25 Bond to the active team' + (out.length ? ' · ' + out.length + ' rank-up' + (out.length === 1 ? '' : 's') : ''); }, txt: function () { return '+25 Bond to every heroine on the active team'; } }
  ];
  function tomeXp(s) { return C.paraNeed ? Math.round(1.5 * C.paraNeed(s.para.lvl || 0)) : 600; }
  var QTY = [['1', '×1'], ['10', '×10'], ['100', '×100'], ['max', 'Max']], EXQ = [['1', '×1'], ['5', '×5'], ['10', '×10'], ['max', 'Max']];
  var shopCat = 'caps', shopQty = '1', exQty = '1';
  try { var a0 = sessionStorage.getItem('orbSirens.ssQty'), b0 = sessionStorage.getItem('orbSirens.exQty'); if (QTY.some(function (q) { return q[0] === a0; })) shopQty = a0; if (EXQ.some(function (q) { return q[0] === b0; })) exQty = b0; } catch (e) { }
  function shopLvl(s, k) { var v = s.sup && typeof s.sup === 'object' ? +s.sup[k] : 0; return v > 0 ? Math.floor(v) : 0; }
  function shopCost(u, l) { return Math.round(u.base * Math.pow(u.g, l)); }
  // how many levels the chosen quantity buys and their exact total cost (×N = exactly min(N, levels left) or nothing; Max = every affordable level)
  function shopPlan(u, l, qty, souls) {
    var k = 0, cost = 0, want = qty === 'max' ? Infinity : +qty;
    while (k < want && l + k < u.max) { var c = shopCost(u, l + k); if (qty === 'max' && cost + c > souls) break; cost += c; k++; }
    return { k: k, cost: cost };
  }
  function inheritKeep(l) { return Math.min(1, 0.15 * Math.min(10, l)); }
  function inheritGold(l, r) { return l > 0 ? Math.round(1500 * l * Math.pow(1.25, Math.min(1200, Math.max(0, r - 1)))) : 0; } // v4.3.0: exponent capped so R5000 never overflows
  function exCost(x) { return Math.max(1, Math.ceil(x.cost * (1 - (C.exchDisc ? C.exchDisc() : 0)))); }
  function O() { var s = S(); if (!s.opts || typeof s.opts !== 'object') s.opts = {}; return s.opts; }
  function hideMax() { return !!O().ssHideMax; }
  function uMaxed(s, u) { return shopLvl(s, u.key) >= u.max; }
  function uAff(s, u) { var l = Math.min(shopLvl(s, u.key), u.max); return l < u.max && s.souls >= shopCost(u, l); }
  // how many of an Exchange item the chosen quantity buys (all-or-nothing for ×N; Max = as many as you can afford, up to 999)
  function exPlan(s, x) {
    var c = exCost(x), afford = Math.floor(s.souls / c), room = x.check === bagCheck ? Math.max(0, C.GEAR_CAP - C.bagCount()) : Infinity;
    var n = exQty === 'max' ? Math.min(999, afford, room) : +exQty, ok = n > 0 && n <= afford && n <= room && !(x.check && x.check());
    return { n: n, c: c, cost: n * c, ok: ok };
  }
  function buyAllShop(s, cat) {
    var list = SOUL_SHOP.filter(function (u) { return u.cat === cat; }), got = {}, n = 0, spent = 0, guard = 0;
    while (guard++ < 20000) {
      var best = null, bc = Infinity;
      list.forEach(function (u) { var l = Math.min(shopLvl(s, u.key), u.max); if (l >= u.max) return; var c = shopCost(u, l); if (c <= s.souls && c < bc) { bc = c; best = u; } });
      if (!best) break;
      s.souls -= bc; spent += bc; s.sup[best.key] = shopLvl(s, best.key) + 1; got[best.key] = 1; n++;
    }
    return { n: n, m: Object.keys(got).length, spent: spent };
  }
  function lvTxt(s, u) { var l = Math.min(shopLvl(s, u.key), u.max); return 'Lv ' + fmt(l) + (u.inf ? ' / ∞' : '/' + u.max); }
  // the Soul Shop renders into any host (Quests → Rebirth panel and Hub → Ascension)
  function renderSoulShop(host, opt) {
    if (!host) return; var s = S(); if (!s.sup || typeof s.sup !== 'object') s.sup = {};
    var perm = SOUL_SHOP.length, capped = SOUL_SHOP.filter(function (u) { return !u.inf; }).length, disc = C.exchDisc ? C.exchDisc() : 0;
    var html = '<div class="rb-shop' + (opt && opt.from === 'ascend' ? ' asc-shop' : '') + '"><h4>✧ Soul Shop <small class="hint">' + perm + ' permanent upgrades · survives Rebirth</small></h4>' +
      '<div class="ss-bal"><span>Souls <b>' + fmt(s.souls) + ' ✧</b></span><span>Lifetime <b>' + fmt(C.lifeSouls()) + '</b></span><span>Rebirths <b>' + (s.rebirths | 0) + '</b></span></div>' +
      '<div class="chiprow ss-tabs">' + SHOP_CATS.map(function (c) {
        var n = c[0] === 'exchange' ? EXCHANGE.length : SOUL_SHOP.filter(function (u) { return u.cat === c[0]; }).length;
        var aff = c[0] === 'exchange' ? EXCHANGE.some(function (x) { return s.souls >= exCost(x); }) : SOUL_SHOP.some(function (u) { return u.cat === c[0] && uAff(s, u); });
        return '<button class="pchip' + (shopCat === c[0] ? ' on' : '') + (aff ? ' aff' : '') + '" data-ssc="' + c[0] + '">' + c[1] + ' <small>' + n + '</small></button>';
      }).join('') + '</div>';
    if (shopCat === 'exchange') {
      html += '<div class="ss-tools"><div class="seg ss-qty ex-qty">' + EXQ.map(function (q) { return '<button data-exq="' + q[0] + '" class="' + (exQty === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div></div>' +
        '<p class="ss-note">✧ Spending Souls never lowers your Lifetime Souls passive multiplier.' + (disc > 0 ? ' <b>Soul Broker: -' + Math.round(disc * 100) + '% prices.</b>' : '') + '</p>' + EXCHANGE.map(function (x) {
        var pl = exPlan(s, x), lab = (pl.n > 1 || exQty !== '1' ? '×' + Math.max(1, pl.n) + ' · ' : '') + fmt(Math.max(1, pl.n) * pl.c) + ' ✧';
        return '<div class="upg ss-item ss-ex"><span class="uico">' + x.icon + '</span><div><b>' + x.name + '</b> <span class="hint">' + fmt(pl.c) + ' ✧ each</span><br><small>' + x.txt(s) + '</small></div>' +
          '<button class="small" data-sx="' + x.id + '"' + (pl.ok ? '' : ' disabled') + '>' + lab + '</button></div>';
      }).join('');
    } else {
      var all = SOUL_SHOP.filter(function (u) { return u.cat === shopCat; }), list = all.filter(function (u) { return !(hideMax() && uMaxed(s, u)); }), anyAff = list.some(function (u) { return uAff(s, u); });
      html += '<div class="ss-tools"><div class="seg ss-qty">' + QTY.map(function (q) { return '<button data-ssq="' + q[0] + '" class="' + (shopQty === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>' +
        '<button class="small ss-buyall" id="ssBuyAll"' + (anyAff ? '' : ' disabled') + '>Buy All</button><button class="pchip tog' + (hideMax() ? ' on' : '') + '" id="ssHide">Hide Maxed</button></div>' +
        (shopCat === 'inf' ? '<p class="ss-note">∞ Infinite Soul upgrades go to <b>Lv 9999</b>: endless places to spend Souls.</p>' : '') +
        '<p class="hint upg-meta">' + all.filter(function (u) { return uMaxed(s, u); }).length + '/' + all.length + ' maxed · ' + capped + ' capped + ' + (perm - capped) + ' ∞ upgrades</p>' +
        (list.length ? list.map(function (u) {
          var l = Math.min(shopLvl(s, u.key), u.max), maxed = l >= u.max, pl = shopPlan(u, l, shopQty, s.souls), one = shopCost(u, l);
          var ok = !maxed && pl.k > 0 && s.souls >= pl.cost, tgt = pl.k > 0 ? l + pl.k : l + 1;
          var lab = maxed ? 'MAX' : pl.k > 0 ? (pl.k > 1 || shopQty !== '1' ? '+' + pl.k + ' · ' : '') + fmt(pl.cost) + ' ✧' : fmt(one) + ' ✧';
          return '<div class="upg ss-item' + (u.inf ? ' inf' : '') + '" data-sskey="' + u.key + '"><span class="uico">' + u.icon + '</span><div><b>' + u.name + '</b> <span class="hint">' + lvTxt(s, u) + '</span><br><small>' + (maxed ? u.fx(l) + ' · MAX' : (l ? u.fx(l) + ' → ' : 'Next: ') + u.fx(Math.min(u.max, tgt))) + '</small></div>' +
            '<button class="small" data-ss="' + u.key + '"' + (ok ? '' : ' disabled') + '>' + lab + '</button></div>';
        }).join('') : '<p class="hint upg-empty">Everything in this category is maxed.</p>');
    }
    host.innerHTML = html + '</div>';
    function wire(sel, fn) { Array.prototype.forEach.call(host.querySelectorAll(sel), function (n) { n.addEventListener('click', function (e) { C.sfx('click'); fn(n, e); }); }); }
    function keep(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } }
    wire('[data-ssc]', function (n) { shopCat = n.dataset.ssc; C.renderAll(); });
    wire('[data-ssq]', function (n) { shopQty = n.dataset.ssq; keep('orbSirens.ssQty', shopQty); C.renderAll(); });
    wire('[data-exq]', function (n) { exQty = n.dataset.exq; keep('orbSirens.exQty', exQty); C.renderAll(); });
    wire('#ssHide', function () { O().ssHideMax = !hideMax(); C.save(); C.renderAll(); });
    wire('#ssBuyAll', function () { var r = buyAllShop(s, shopCat); if (!r.n) return; C.dirty(); C.sfx('coin'); C.save(); C.renderAll(); C.toast('Bought ' + fmt(r.n) + ' level' + (r.n === 1 ? '' : 's') + ' across ' + r.m + ' Soul upgrade' + (r.m === 1 ? '' : 's') + '! −' + fmt(r.spent) + ' ✧'); });
    wire('[data-ss]', function (n) {
      var u = SOUL_SHOP.filter(function (x) { return x.key === n.dataset.ss; })[0]; if (!u) return;
      var l = Math.min(shopLvl(s, u.key), u.max), pl = shopPlan(u, l, shopQty, s.souls);
      if (!pl.k || s.souls < pl.cost) return;
      s.souls -= pl.cost; s.sup[u.key] = l + pl.k; // totalSouls (Lifetime) is never touched
      C.dirty(); C.sfx('coin'); C.save(); C.renderAll(); C.toast(u.name + ' Lv ' + (l + pl.k) + '! −' + fmt(pl.cost) + ' ✧');
    });
    wire('[data-sx]', function (n) {
      var x = EXCHANGE.filter(function (q) { return q.id === n.dataset.sx; })[0]; if (!x) return;
      var pl = exPlan(s, x), bad = x.check && x.check(); if (bad) return C.toast(bad); if (!pl.ok) return;
      var got = 0, t = '', names = [];
      for (var i = 0; i < pl.n; i++) { if (s.souls < pl.c || (x.check && x.check())) break; s.souls -= pl.c; t = x.give(s); got++; if (x.check === bagCheck) names.push(t); }
      if (!got) return;
      s.stats.soulEx = (s.stats.soulEx || 0) + got;
      C.dirty(); C.sfx('coin'); C.save(); C.renderAll();
      C.toast(x.name + (got > 1 ? ' ×' + got : '') + ': ' + (names.length > 1 ? names.length + ' Mythic Set pieces' : t + (got > 1 ? ' (each)' : '')) + ' · −' + fmt(got * pl.c) + ' ✧');
    });
  }
  C.renderSoulShop = renderSoulShop; C.SOUL_SHOP = SOUL_SHOP; C.SOUL_EXCHANGE = EXCHANGE; C.SOUL_SHOP_CATS = SHOP_CATS;
  C.shopLvl = shopLvl; C.shopCost = shopCost; C.inheritKeep = inheritKeep; C.inheritGold = inheritGold; C.exCost = exCost;
})();
