/* Orb Sirens v4.3.0 - Upgrade panel: 6 categories (Battle, Economy, Modes, Prestige, Ascension, ∞ Infinite), 121 upgrades.
   Gold upgrades reset on Rebirth; ◆ gem upgrades (Prestige, Ascension, gem ∞) survive it. Every effect is read in game.js / gear.js / ascend.js / modes.js / guild.js / expeditions.js. */
(function () {
  'use strict';
  var C = window.OSCore, $ = C.$, $$ = C.$$, fmt = C.fmt;
  function S() { return C.S; }
  function pw(b, g) { return function (l) { return Math.round(b * Math.pow(g, l)); }; }
  function pct(per, u) { return function (l) { return '+' + (per * l).toFixed(per % 1 ? 1 : 0).replace(/\.0$/, '') + (u || '%'); }; }
  // cat: battle | economy | modes | prestige | ascension | infinite.  cur: gold | gems.  Prestige upgrades live in S.pup and are NOT reset by Rebirth.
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
    { key: 'bossBane', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '☠', name: 'Bossbane Sigil', max: 25, cost: pw(1200, 1.42), fx: function (l) { return 'Boss, Raid, World Boss & Gauntlet damage +' + (10 * l) + '%'; } },
    // ================= v4.3.0 wave (every effect is wired into the game math) =================
    // ---------------- Battle (gold)
    { key: 'mfire', cat: 'battle', icon: '🔥', name: 'Ember Mastery', max: 100, cost: pw(2e6, 1.55), fx: pct(4, '% Fire damage') },
    { key: 'mwater', cat: 'battle', icon: '💧', name: 'Tide Mastery', max: 100, cost: pw(2e6, 1.55), fx: pct(4, '% Water damage') },
    { key: 'mwood', cat: 'battle', icon: '🍃', name: 'Grove Mastery', max: 100, cost: pw(2e6, 1.55), fx: pct(4, '% Wood damage') },
    { key: 'mlight', cat: 'battle', icon: '☀', name: 'Halo Mastery', max: 100, cost: pw(2e6, 1.55), fx: pct(4, '% Light damage') },
    { key: 'mdark', cat: 'battle', icon: '☾', name: 'Umbral Mastery', max: 100, cost: pw(2e6, 1.55), fx: pct(4, '% Dark damage') },
    { key: 'burst', cat: 'battle', icon: '💥', name: 'Opening Gambit', max: 50, cost: pw(2e6, 1.9), fx: pct(10, '% damage on the first turn of every battle') },
    { key: 'shred', cat: 'battle', icon: '🪓', name: 'Armor Shredder', max: 50, cost: pw(1e7, 1.9), fx: pct(3, '% Boss, Raid, World Boss & Gauntlet damage (multiplies)') },
    { key: 'execute', cat: 'battle', icon: '⚰', name: 'Executioner', max: 50, cost: pw(3e6, 1.9), fx: pct(5, '% damage vs enemies under 35% HP') },
    { key: 'scrit', cat: 'battle', icon: '✸', name: 'Super Crit Calibration', max: 50, cost: pw(5e7, 2), fx: function (l) { return 'Super Crit damage +' + (10 * l) + '% (crit chance past 100% becomes Super Crit chance)'; } },
    { key: 'dualres', cat: 'battle', icon: '☯', name: 'Dual Resonance', max: 50, cost: pw(5e6, 1.9), fx: pct(5, '% damage from dual-element Mythic heroines') },
    { key: 'guard', cat: 'battle', icon: '🛡', name: 'Guard Stance', max: 25, cost: pw(2e6, 2.2), fx: function (l) { return 'Damage taken -' + l + '%'; } },
    { key: 'overheal', cat: 'battle', icon: '❤', name: 'Overflow Fury', max: 50, cost: pw(2e6, 1.9), fx: pct(2, '% damage on turns your healing overflows max HP') },
    { key: 'combofloor', cat: 'battle', icon: '❖', name: 'Combo Floor', max: 20, cost: pw(4e6, 2.2), fx: function (l) { return '+' + (0.2 * l).toFixed(1).replace('.0', '') + ' bonus combos in the combo multiplier'; } },
    { key: 'surge', cat: 'battle', icon: '⚡', name: 'Charge Surge', max: 20, cost: pw(5e6, 2.2), fx: function (l) { return (2.5 * l).toFixed(1).replace('.0', '') + '% chance per turn: every skill charges 1 extra turn'; } },
    { key: 'regen', cat: 'battle', icon: '✚', name: 'Second Wind', max: 50, cost: pw(1e6, 1.8), fx: function (l) { return 'Heal ' + (0.4 * l).toFixed(1).replace('.0', '') + '% max HP every turn you match'; } },
    // ---------------- Economy (gold)
    { key: 'bounty', cat: 'economy', icon: '💰', name: 'Boss Bounty', max: 100, cost: pw(1e6, 1.6), fx: pct(10, '% gold from boss kills') },
    { key: 'combogold', cat: 'economy', icon: '❖', name: 'Combo Tips', max: 50, cost: pw(2e6, 1.9), fx: function (l) { return 'Kill gold +' + l + '% per combo of your best combo this battle (max 20)'; } },
    { key: 'offboost', cat: 'economy', icon: '🦉', name: 'Night Owl Bonus', max: 50, cost: pw(1e6, 1.8), fx: pct(10, '% Offline earnings') },
    { key: 'offhrs', cat: 'economy', icon: '⏰', name: 'Overtime Contracts', max: 24, cost: pw(3e6, 2.4), fx: function (l) { return 'Offline cap +' + l + 'h'; } },
    { key: 'essmag', cat: 'economy', icon: '❀', name: 'Essence Magnet', max: 50, cost: pw(1e6, 1.8), fx: pct(5, '% Essence (and Bond)') },
    { key: 'essdbl', cat: 'economy', icon: '❁', name: 'Double Essence', max: 25, cost: pw(2e6, 2), fx: function (l) { return (2 * l) + '% chance to double battle Essence'; } },
    { key: 'gemvein', cat: 'economy', icon: '◆', name: 'Gem Vein', max: 50, cost: pw(5e6, 1.9), fx: pct(4, '% gem rewards') },
    { key: 'traindisc', cat: 'economy', icon: '🏋', name: 'Personal Trainer', max: 25, cost: pw(5e5, 1.8), fx: function (l) { return 'Training gold cost -' + Math.min(50, 2 * l) + '%'; } },
    { key: 'bondcharm', cat: 'economy', icon: '♡', name: 'Bond Charm', max: 50, cost: pw(1e6, 1.8), fx: pct(5, '% Bond gain') },
    { key: 'craftdisc', cat: 'economy', icon: '⚒', name: 'Smithing Guild Pass', max: 25, cost: pw(1e6, 1.9), fx: function (l) { return 'Craft gold cost -' + Math.min(50, 2 * l) + '%'; } },
    { key: 'salvyield', cat: 'economy', icon: '♻', name: 'Scrap Broker', max: 50, cost: pw(1e6, 1.8), fx: pct(5, '% salvage gold & Essence') },
    { key: 'gearluck', cat: 'economy', icon: '🎲', name: 'Lucky Forge Dice', max: 30, cost: pw(5e6, 2.1), fx: function (l) { return 'Gear rarity luck +' + (3 * l) + '% (drops & crafts)'; } },
    { key: 'setluck', cat: 'economy', icon: '🎁', name: 'Set Seeker', max: 25, cost: pw(1e7, 2.1), fx: pct(2, '% Mythic Set drop chance (Floor 26+ / Abyss 30+)') },
    { key: 'tempgold', cat: 'economy', icon: '🔨', name: 'Temper Bellows', max: 25, cost: pw(2e6, 2), fx: function (l) { return 'Temper gold cost -' + (1.5 * l).toFixed(1).replace('.0', '') + '% (total cap -75%)'; } },
    { key: 'tempdust', cat: 'economy', icon: '✦', name: 'Dust Funnel', max: 25, cost: pw(2e6, 2), fx: function (l) { return 'Temper Stardust cost -' + (1.5 * l).toFixed(1).replace('.0', '') + '% (total cap -75%)'; } },
    // ---------------- Modes (gold)
    { key: 'abyssdmg', cat: 'modes', icon: '🌀', name: 'Abyss Diver', max: 50, cost: pw(2e6, 1.9), fx: pct(5, '% damage in the Endless Abyss') },
    { key: 'abysssoul', cat: 'modes', icon: '✧', name: 'Soul Sounding', max: 50, cost: pw(5e6, 2.2), fx: pct(2, '% Soul gain on Rebirth') },
    { key: 'towerdmg', cat: 'modes', icon: '🗼', name: 'Tower Climber', max: 50, cost: pw(2e6, 1.9), fx: pct(5, '% damage in the Tower') },
    { key: 'raiddmg', cat: 'modes', icon: '✠', name: 'Raid Slayer', max: 50, cost: pw(2e6, 1.9), fx: pct(5, '% damage in Raids & Guild Raids') },
    { key: 'wbdmg', cat: 'modes', icon: '☄', name: 'World Boss Hunter', max: 50, cost: pw(2e6, 1.9), fx: pct(5, '% damage vs World Boss & Guild Titan') },
    { key: 'gauntdmg', cat: 'modes', icon: '⚔', name: 'Gauntlet Grit', max: 50, cost: pw(2e6, 1.9), fx: function (l) { return 'Gauntlet damage +' + (5 * l) + '% · Gauntlet gold & Stardust +' + (4 * l) + '%'; } },
    { key: 'guilddon', cat: 'modes', icon: '⚑', name: 'Guild Patron', max: 25, cost: pw(1e6, 1.9), fx: pct(10, '% Guild Marks from donations') },
    { key: 'guildloot', cat: 'modes', icon: '🗝', name: 'Dungeon Delver', max: 25, cost: pw(2e6, 1.9), fx: pct(5, '% Guild Dungeon Guild Marks') },
    { key: 'arenarw', cat: 'modes', icon: '🏟', name: 'Arena Sponsor', max: 25, cost: pw(1e6, 1.9), fx: pct(6, '% Arena gems & gold') },
    { key: 'seasonxp', cat: 'modes', icon: '🎫', name: 'Season Pass+', max: 25, cost: pw(1e6, 1.9), fx: pct(5, '% Season XP') },
    { key: 'expdbl', cat: 'modes', icon: '🧳', name: 'Double Haul', max: 20, cost: pw(2e6, 2), fx: function (l) { return Math.min(50, 2.5 * l).toFixed(1).replace('.0', '') + '% chance an Expedition pays double'; } },
    // ---------------- Prestige (gems, survive Rebirth)
    { key: 'pAtk', cat: 'prestige', pup: true, cur: 'gems', icon: '⚔', name: 'Eternal Edge', max: 25, cost: pw(800, 1.5), fx: pct(10, '% ATK (permanent)') },
    { key: 'pHp', cat: 'prestige', pup: true, cur: 'gems', icon: '♡', name: 'Eternal Aegis', max: 25, cost: pw(800, 1.5), fx: pct(10, '% HP (permanent)') },
    { key: 'pRcv', cat: 'prestige', pup: true, cur: 'gems', icon: '✚', name: 'Eternal Bloom', max: 25, cost: pw(800, 1.5), fx: pct(10, '% RCV (permanent)') },
    { key: 'pGold', cat: 'prestige', pup: true, cur: 'gems', icon: '●', name: 'Eternal Fortune', max: 25, cost: pw(900, 1.5), fx: pct(15, '% Gold & XP (permanent)') },
    { key: 'pCrit', cat: 'prestige', pup: true, cur: 'gems', icon: '✷', name: 'Eternal Precision', max: 25, cost: pw(1000, 1.5), fx: function (l) { return '+' + l + '% Crit chance · Super Crit damage +' + (5 * l) + '%'; } },
    { key: 'pSkill', cat: 'prestige', pup: true, cur: 'gems', icon: '☆', name: 'Eternal Spellbook', max: 25, cost: pw(900, 1.5), fx: pct(8, '% skill damage & heal') },
    { key: 'pGear', cat: 'prestige', pup: true, cur: 'gems', icon: '💍', name: 'Eternal Forgework', max: 25, cost: pw(1000, 1.5), fx: pct(5, '% stats from all equipped gear') },
    { key: 'pLuck', cat: 'prestige', pup: true, cur: 'gems', icon: '🍀', name: 'Eternal Clover', max: 20, cost: pw(1000, 1.55), fx: function (l) { return 'Gear drop rate +' + (5 * l) + '% · Mythic Set drop chance +' + l + '%'; } },
    { key: 'pOff', cat: 'prestige', pup: true, cur: 'gems', icon: '☾', name: 'Eternal Dream', max: 20, cost: pw(800, 1.55), fx: pct(15, '% Offline earnings') },
    { key: 'pStart', cat: 'prestige', pup: true, cur: 'gems', icon: '🏦', name: 'Eternal Inheritance', max: 20, cost: pw(700, 1.55), fx: function (l) { return l ? 'Start every Rebirth with ' + fmt(2500 * l * Math.pow(1.25, Math.min(1200, Math.max(0, (S().rebirths | 0))))) + ' ● extra' : 'Start every Rebirth with bonus gold (scales with Rebirths)'; } },
    // ---------------- Ascension (gems, survive Rebirth, R10+)
    { key: 'aDual', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '☯', name: 'Dual-Element Mastery', max: 25, cost: pw(2000, 1.42), fx: pct(8, '% dual-element Mythic damage') },
    { key: 'aStar', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '✦', name: 'Star Cartographer', max: 15, cost: pw(2000, 1.45), fx: function (l) { return 'Constellation Stardust cost -' + (3 * l) + '%'; } },
    { key: 'aRelic', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '◈', name: 'Core Economist', max: 15, cost: pw(2000, 1.45), fx: function (l) { return 'Relic Core costs -' + (3 * l) + '%'; } },
    { key: 'aExch', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '✧', name: 'Soul Broker', max: 15, cost: pw(2500, 1.45), fx: function (l) { return 'Soul Exchange prices -' + (2 * l) + '%'; } },
    { key: 'aMomentum', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '🚀', name: 'Rebirth Momentum', max: 20, cost: pw(2000, 1.42), fx: pct(10, '% Realm & Abyss clear gold and XP') },
    { key: 'aScrit', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '✸', name: 'Super Crit Sight', max: 25, cost: pw(2500, 1.42), fx: pct(1, '% Super Crit chance (on every crit)') },
    { key: 'aSlay2', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '☠', name: 'Bossbane Sigil II', max: 25, cost: pw(3000, 1.42), fx: pct(15, '% Boss, Raid, World Boss & Gauntlet damage (multiplies)') },
    { key: 'aCap2', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '⬆', name: 'Ascendant Ceiling II', max: 20, cost: pw(4000, 1.45), fx: function (l) { return 'Heroine level cap +' + (10 * l); } },
    { key: 'aTemp2', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '⚒', name: 'Temper Artistry II', max: 15, cost: pw(3000, 1.45), fx: pct(5, '% Temper stat bonus (multiplies)') },
    { key: 'aOff2', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '🌙', name: 'Offline Horizon', max: 12, cost: pw(3000, 1.5), fx: function (l) { return 'Offline cap +' + l + 'h · Offline earnings +' + (10 * l) + '%'; } },
    { key: 'aPara2', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '◎', name: 'Paragon Codex II', max: 20, cost: pw(3000, 1.42), fx: pct(15, '% Paragon XP (multiplies)') },
    { key: 'aSoul2', cat: 'ascension', pup: true, cur: 'gems', minRb: 10, icon: '✧', name: 'Soul Prism II', max: 25, cost: pw(3500, 1.42), fx: pct(12, '% Soul gain (multiplies)') },
    // ---------------- ∞ Infinite (Lv 9999 sinks; gold ones reset on Rebirth, gem ones survive)
    { key: 'iAtk', cat: 'infinite', inf: true, icon: '⚔', name: 'Infinite Edge', max: 9999, cost: pw(1e9, 1.15), fx: pct(2, '% ATK') },
    { key: 'iHp', cat: 'infinite', inf: true, icon: '♡', name: 'Infinite Aegis', max: 9999, cost: pw(1e9, 1.15), fx: pct(2, '% HP') },
    { key: 'iRcv', cat: 'infinite', inf: true, icon: '✚', name: 'Infinite Bloom', max: 9999, cost: pw(1e9, 1.15), fx: pct(2, '% RCV') },
    { key: 'iGold', cat: 'infinite', inf: true, icon: '●', name: 'Infinite Fortune', max: 9999, cost: pw(2e9, 1.15), fx: pct(3, '% all gold') },
    { key: 'iCritd', cat: 'infinite', inf: true, icon: '✷', name: 'Infinite Precision', max: 9999, cost: pw(2e9, 1.15), fx: pct(1, '% Crit damage') },
    { key: 'iSkill', cat: 'infinite', inf: true, icon: '☆', name: 'Infinite Spellcraft', max: 9999, cost: pw(2e9, 1.15), fx: pct(2, '% skill damage & heal') },
    { key: 'iBoss', cat: 'infinite', inf: true, icon: '☠', name: 'Infinite Slayer', max: 9999, cost: pw(3e9, 1.15), fx: pct(2, '% boss-mode damage') },
    { key: 'iSoul', cat: 'infinite', inf: true, pup: true, cur: 'gems', icon: '✧', name: 'Infinite Soul Well', max: 9999, cost: pw(5000, 1.1), fx: pct(1, '% Soul gain') },
    { key: 'iDust', cat: 'infinite', inf: true, pup: true, cur: 'gems', icon: '✦', name: 'Infinite Stardust', max: 9999, cost: pw(3000, 1.1), fx: pct(2, '% Stardust') },
    { key: 'iPara', cat: 'infinite', inf: true, pup: true, cur: 'gems', icon: '◎', name: 'Infinite Paragon', max: 9999, cost: pw(3000, 1.1), fx: pct(2, '% Paragon XP') }
  ];
  var CATS = [['battle', '⚔ Battle'], ['economy', '● Economy'], ['modes', '✦ Modes'], ['prestige', '✧ Prestige'], ['ascension', '✦ Ascension'], ['infinite', '∞ Infinite']];
  var BY = {}; DEFS.forEach(function (u) { BY[u.key] = u; });
  var cat = 'battle';
  try { var c0 = sessionStorage.getItem('orbSirens.upgCat'); if (CATS.some(function (c) { return c[0] === c0; })) cat = c0; } catch (e) { }
  function store(u) { return u.pup ? S().pup : S().upg; }
  function lvl(u) { return store(u)[u.key] || 0; }
  // v2.4.0: Soul Shop 'Overclocked Workshop' (+ v4.3.0 'Gold Cap Overdrive II') raise gold upgrade max levels by +20% per rank (not Prestige / Infinite).
  function maxOf(u) { if (u.pup || u.inf || !C.upgCapMult) return u.max; return Math.round(u.max * C.upgCapMult()); }
  function curOf(u) { return u.cur === 'gems' ? S().gems : S().gold; }
  function locked(u) { var s = S(); return (u.pup && !(s.rebirths > 0 || s.highest >= 25)) || (u.minRb && (s.rebirths | 0) < u.minRb); }
  function maxed(u) { return lvl(u) >= maxOf(u); }
  function affordable(u) { return !locked(u) && !maxed(u) && curOf(u) >= u.cost(lvl(u)); }
  // v4.2.1: buy quantity ×1 / ×10 / ×100 / Max (×N buys exactly min(N, levels left) or nothing; Max buys every affordable level)
  var QTY = [['1', '×1'], ['10', '×10'], ['100', '×100'], ['max', 'Max']], qty = '1';
  try { var q0 = sessionStorage.getItem('orbSirens.upgQty'); if (QTY.some(function (q) { return q[0] === q0; })) qty = q0; } catch (e) { }
  function plan(u, q) {
    var l = lvl(u), left = Math.max(0, maxOf(u) - l), have = curOf(u), k = 0, cost = 0;
    q = q || qty; var want = q === 'max' ? left : Math.min(+q, left);
    while (k < want) { var c = u.cost(l + k); if (q === 'max' && cost + c > have) break; cost += c; k++; }
    if (q === 'max' && k === 0 && left > 0) return { k: 0, cost: u.cost(l), ok: false, next: 1 };
    return { k: k, cost: cost, ok: k > 0 && have >= cost, next: k };
  }
  function lvTxt(u) { return 'Lv ' + fmt(lvl(u)) + (u.inf ? ' / ∞' : '/' + maxOf(u)); }
  function btnState(u) {
    var l = lvl(u), mx = maxed(u), lk = locked(u), cur = u.cur === 'gems' ? '◆' : '●';
    if (mx) return { dis: true, lab: 'MAX', fx: u.fx(l) + ' · MAX' };
    var pl = plan(u), n = Math.max(1, pl.next);
    if (lk) return { dis: true, lab: '🔒', fx: u.fx(l) + ' → ' + u.fx(l + 1) };
    return { dis: !pl.ok, lab: (n > 1 ? '+' + n + ' · ' : '') + fmt(pl.cost) + ' ' + cur, fx: u.fx(l) + ' → ' + u.fx(l + n), pl: pl };
  }
  function pay(u, c) { var s = S(); if (u.cur === 'gems') { if (s.gems < c) return false; s.gems -= c; } else { if (s.gold < c) return false; s.gold -= c; } return true; }
  function buy(key, q) {
    var u = BY[key];
    if (!u || maxed(u) || locked(u)) return 0;
    var pl = plan(u, q || '1'); if (!pl.ok || !pay(u, pl.cost)) return 0;
    store(u)[u.key] = lvl(u) + pl.k; if (C.dirty) C.dirty(); C.save(); return pl.k;
  }
  // v4.3.0: Buy All = repeatedly buy the single cheapest affordable level (relative to your balance) across the given upgrades
  function buyAll(list, limit) {
    var got = {}, n = 0, guard = 0; limit = limit || 20000;
    list = list.filter(function (u) { return !locked(u); });
    while (guard++ < limit) {
      var best = null, br = Infinity, bc = 0;
      for (var i = 0; i < list.length; i++) { var u = list[i]; if (maxed(u)) continue; var c = u.cost(lvl(u)), have = curOf(u); if (!(c <= have)) continue; var r = have > 0 ? c / have : Infinity; if (r < br) { br = r; best = u; bc = c; } }
      if (!best || !pay(best, bc)) break;
      store(best)[best.key] = lvl(best) + 1; got[best.key] = (got[best.key] || 0) + 1; n++;
    }
    return { n: n, m: Object.keys(got).length, got: got };
  }
  // ---- options (persisted in the save; all default off)
  function O() { var s = S(); if (!s.opts || typeof s.opts !== 'object') s.opts = {}; return s.opts; }
  function hideMax() { return !!O().upgHideMax; }
  function affOnly() { return !!O().upgAff; }
  function autoUnlocked() { var s = S(); return (s.rebirths | 0) >= 3 || (s.highest | 0) >= 25; }
  function autoList() { var inf = !!O().autoUpgInf; return DEFS.filter(function (u) { return u.cur !== 'gems' && (!u.inf || inf); }); }
  function shown() { return DEFS.filter(function (u) { return u.cat === cat && !(hideMax() && maxed(u)) && !(affOnly() && !affordable(u)); }); }
  // Auto-Buy Gold: silent, runs on battle wins and every 3 seconds
  function autoBuy() {
    var s = S(); if (!s || !s.autoUpg || !autoUnlocked()) return 0;
    var r = buyAll(autoList(), 3000); if (!r.n) return 0;
    s.stats.autoUpg = (s.stats.autoUpg || 0) + r.n; if (C.dirty) C.dirty();
    var box = $('#upgrades'); if (box && box.offsetParent !== null) render(); else C.renderTop();
    return r.n;
  }
  var NOTES = {
    ascension: 'Ascension Prestige costs ◆ gems, <b>survives Rebirth</b>, and unlocks at Rebirth 10. It boosts Souls, Stardust, Relic Cores, Paragon XP, Tempering, Mythic Shards, the level cap, boss damage, Super Crits and Soul Exchange prices.',
    prestige: 'Prestige upgrades cost ◆ gems, <b>survive Ascension Rebirth</b>, and unlock after you clear all 5 realms or rebirth once.',
    modes: 'Gold upgrades that boost damage and rewards in the Abyss, Tower, Raids, World Boss, Gauntlet, Guild, Arena, Season and Expeditions. Event-shop upgrades are in the Event page.',
    infinite: '∞ Infinite upgrades go to <b>Lv 9999</b> and scale forever. ● gold ones reset on Rebirth like other gold upgrades; ◆ gem ones survive it.'
  };
  function render() {
    var s = S(), box = $('#upgrades'); if (!box) return;
    var tabs = '<div class="chiprow upg-tabs">' + CATS.map(function (c) {
      var n = DEFS.filter(function (u) { return u.cat === c[0]; }).length, aff = DEFS.some(function (u) { return u.cat === c[0] && affordable(u); });
      return '<button class="pchip' + (cat === c[0] ? ' on' : '') + (aff ? ' aff' : '') + '" data-ut="' + c[0] + '">' + c[1] + ' <small>' + n + '</small></button>';
    }).join('') + '</div>';
    var list = shown(), anyAff = list.some(affordable);
    var qbar = '<div class="seg ss-qty upg-qty">' + QTY.map(function (q) { return '<button data-uq="' + q[0] + '" class="' + (qty === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>';
    var tools = '<div class="upg-tools">' + qbar + '<button class="small upg-buyall" id="upgBuyAll"' + (anyAff ? '' : ' disabled') + '>Buy All</button>' +
      '<div class="upg-filters"><button class="pchip tog' + (hideMax() ? ' on' : '') + '" id="upgHide">Hide Maxed</button>' +
      '<span class="seg upg-aff"><button data-uaf="all" class="' + (affOnly() ? '' : 'on') + '">All</button><button data-uaf="aff" class="' + (affOnly() ? 'on' : '') + '">Affordable</button></span></div>' +
      (autoUnlocked() ? '<div class="upg-auto"><label><input type="checkbox" id="upgAuto"' + (s.autoUpg ? ' checked' : '') + '> <b>Auto-Buy Gold</b></label><label class="hint"><input type="checkbox" id="upgAutoInf"' + (O().autoUpgInf ? ' checked' : '') + '> incl. ∞ gold</label></div>'
        : '<div class="upg-auto hint">🔒 Auto-Buy Gold unlocks at Rebirth 3 or Floor 25</div>') + '</div>';
    var note = NOTES[cat] ? '<p class="hint">' + NOTES[cat] + '</p>' : '';
    var all = DEFS.filter(function (u) { return u.cat === cat; }), mxN = all.filter(maxed).length;
    var meta = '<p class="hint upg-meta">' + list.length + ' shown · ' + mxN + '/' + all.length + ' maxed · ' + DEFS.length + ' upgrades total</p>';
    box.innerHTML = tabs + tools + note + meta + (list.length ? list.map(function (u) {
      var lk = locked(u), st = btnState(u), ic = window.OSIcons && window.OSIcons.hasUpg && window.OSIcons.hasUpg(u.key) ? window.OSIcons.upg(u.key) : '<span class="uemo">' + u.icon + '</span>';
      return '<div class="upg' + (lk ? ' lock' : '') + (u.inf ? ' inf' : '') + '"><span class="uico">' + ic + '</span><div><b>' + u.name + '</b> <span class="hint" data-ulv="' + u.key + '">' + lvTxt(u) + '</span><br><small data-ufx="' + u.key + '">' + st.fx + '</small></div>' +
        '<button class="small" data-u="' + u.key + '"' + (st.dis ? ' disabled' : '') + '>' + st.lab + '</button></div>';
    }).join('') : '<p class="hint upg-empty">Nothing to show with these filters: everything here is maxed or not affordable yet.</p>');
    $$('#upgrades [data-uq]').forEach(function (b) { b.onclick = function () { qty = b.dataset.uq; try { sessionStorage.setItem('orbSirens.upgQty', qty); } catch (e) { } C.sfx('click'); render(); }; });
    $$('#upgrades [data-ut]').forEach(function (b) { b.onclick = function () { cat = b.dataset.ut; try { sessionStorage.setItem('orbSirens.upgCat', cat); } catch (e) { } C.sfx('click'); render(); }; });
    $$('#upgrades [data-uaf]').forEach(function (b) { b.onclick = function () { O().upgAff = b.dataset.uaf === 'aff'; C.sfx('click'); C.save(); render(); }; });
    $('#upgHide').onclick = function () { O().upgHideMax = !hideMax(); C.sfx('click'); C.save(); render(); };
    if ($('#upgAuto')) $('#upgAuto').onchange = function () { s.autoUpg = this.checked; C.save(); C.toast('Auto-Buy Gold ' + (s.autoUpg ? 'ON: affordable gold upgrades are bought automatically' : 'OFF')); if (s.autoUpg) autoBuy(); else render(); };
    if ($('#upgAutoInf')) $('#upgAutoInf').onchange = function () { O().autoUpgInf = this.checked; C.save(); };
    $('#upgBuyAll').onclick = function () { var r = buyAll(shown()); if (!r.n) return; if (C.dirty) C.dirty(); C.sfx('coin'); C.save(); C.renderAll(); C.toast('Bought ' + fmt(r.n) + ' level' + (r.n === 1 ? '' : 's') + ' across ' + r.m + ' upgrade' + (r.m === 1 ? '' : 's') + '!'); };
    $$('#upgrades [data-u]').forEach(function (b) { b.onclick = function () { var u = BY[b.dataset.u]; var n = buy(b.dataset.u, qty); if (n) { C.sfx('coin'); C.renderAll(); C.toast(u.name + (n > 1 ? ' +' + n + ' levels → Lv ' + lvl(u) : ' upgraded!')); } }; });
  }
  function tick() {
    $$('#upgrades [data-u]').forEach(function (b) { var u = BY[b.dataset.u], st = btnState(u); b.disabled = st.dis; if (b.textContent !== st.lab) b.textContent = st.lab; var f = $('#upgrades [data-ufx="' + u.key + '"]'); if (f && f.textContent !== st.fx) f.textContent = st.fx; });
    var ba = $('#upgBuyAll'); if (ba) ba.disabled = !shown().some(affordable);
  }
  if (C.winHooks) C.winHooks.push(function () { try { autoBuy(); } catch (e) { } });
  setInterval(function () { try { if (!document.hidden) autoBuy(); } catch (e) { } }, 3000);
  window.OSUpg = { DEFS: DEFS, CATS: CATS, render: render, tick: tick, buy: buy, buyAll: buyAll, autoBuy: autoBuy, lvl: lvl, plan: plan, maxOf: maxOf, locked: locked, affordable: affordable, get qty() { return qty; }, get cat() { return cat; }, cost: function (k) { var u = BY[k]; return u.cost(lvl(u)); } };
})();
