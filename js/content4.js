/* Orb Sirens v4.0.0 - Mythic heroines (6-7 stars, two elements), Realms 7-8, dual-element enemies, guild gear sets, achievements and quests. Data only. */
(function () {
  'use strict';
  var D = window.OS_DATA; if (!D) return;
  var sky = function (el, pct, turns) { return { k: 'sky', el: el, pct: pct, turns: turns }; }, skyfx = function (fx, pct, turns, el) { return { k: 'skyfx', fx: fx, pct: pct, turns: turns, el: el || null }; };
  var cut = function (what, pct, turns) { return { k: 'cut', what: what, pct: pct, turns: turns }; }, orb = function (fx, n, from) { return { k: 'orb', fx: fx, n: n, from: from || null }; }, wild = function (n) { return { k: 'wild', n: n }; };

  D.AWAKE.dual = { icon: '⚭', name: 'Twin Soul', desc: 'Her second-element strike hits 10% harder (stacks)' };

  // base: whose painting and skeleton she is an ascended form of
  function myth(base, el, el2, name, title, hp, atk, rcv, bio, skill, lead, aw, lines, look) {
    return { id: 'm_' + base, base: base, mythic: true, name: name, title: title, rarity: 6, el: el, el2: el2, art: 'assets/heroes/m_' + base + '.webp', hp: hp, atk: atk, rcv: rcv, bio: bio, skill: skill, lead: lead, aw: aw, lines: lines, look: look || { hair: '#fff', style: 'long', eyes: '#fff', skin: '#f6d8c4', outfit: '#222', acc: 'crown' } };
  }
  function duo(name, cd, from, to, from2, to2, fx, desc) { return { name: name, type: 'change', cd: cd, from: from, to: to, from2: from2, to2: to2, fx: fx, desc: desc }; }
  function lead(name, a, b, o) { return Object.assign({ name: name, el: a, el2: b, atk: 3, hp: 1.5, sky: { el: [a, b], pct: 16 } }, o || {}); }
  var MYTH = [
    myth('solaria', 'fire', 'dark', 'Solaria', 'Empress of the Black Sun', 1480, 402, 60, 'The 29-year-old solar empress walked into her own eclipse and came back with white hair and no more patience for lesser suns.',
      duo('Umbral Coronation', 11, ['wood', 'jam'], 'fire', ['water', 'poi'], 'dark', [orb('enh', 6, ['fire', 'dark']), sky(['fire', 'dark'], 40, 3)], 'Wood & Jammer → Fire, Water & Poison → Dark. Makes 6 Fire/Dark orbs Enhanced. +40% Fire & Dark skyfall for 3 turns.'),
      lead('Crown of the Eclipse', 'fire', 'dark', { atk: 3.2, skyfx: { fx: 'enh', pct: 12 } }), ['dual', 'tpa', 'combo7', 'fxpow', 'row', 'dual'],
      ['I burned the day down so I could see you by better light.', 'Two crowns. One throne. There is room, if you ask nicely.', 'The dark did not take me. I took it.']),
    myth('nereia', 'water', 'light', 'Nereia', 'Pearl of the First Tide', 1620, 372, 98, 'At 30 she surfaced for the first dawn the abyss had ever seen, and the sea has reflected her ever since.',
      duo('First Dawn Tide', 11, ['fire', 'poi'], 'water', ['dark', 'jam'], 'light', [orb('shd', 4, ['water', 'light']), orb('cmb', 3, ['water', 'light']), sky(['water', 'light'], 35, 3)], 'Fire & Poison → Water, Dark & Jammer → Light. Makes 4 Shield and 3 Combo+ orbs. +35% Water & Light skyfall for 3 turns.'),
      lead('Tide at Daybreak', 'water', 'light', { atk: 2.9, hp: 1.7, rcv: 1.5 }), ['dual', 'heal', 'combo7', 'purify', 'tpa', 'dual'],
      ['The sea was quiet until you waded in.', 'Pearls form around something that will not leave. Hm.', 'Stay for sunrise. I arranged it myself.']),
    myth('sylvara', 'wood', 'light', 'Sylvara', 'Bearer of the Golden Bough', 1560, 380, 92, 'The World-Tree offered its last golden branch to a 28-year-old archon. She wears it like an afterthought.',
      duo('Golden Genesis', 11, ['water', 'jam'], 'wood', ['dark', 'poi'], 'light', [orb('hb', 4, ['wood', 'light']), orb('spkc', 3, ['wood', 'light']), cut('jp', 60, 4)], 'Water & Jammer → Wood, Dark & Poison → Light. Makes 4 Heal-burst and 3 Spark orbs. −60% enemy hazards for 4 turns.'),
      lead('Evergreen Daylight', 'wood', 'light', { hp: 1.7, rcv: 1.3, cut: 30 }), ['dual', 'heal', 'tpa', 'purify', 'combo7', 'dual'],
      ['Every season is mine. I am giving you this one.', 'Gold leaves do not fall. They choose where to land.', 'Rest. I will hold the sky up a while.']),
    myth('astrea', 'light', 'dark', 'Astrea', 'Eclipse Seraph', 1500, 398, 84, 'A 29-year-old seraph who judged heaven and hell on the same afternoon and found both of them late.',
      duo('Twilight Verdict', 12, ['fire', 'jam'], 'light', ['wood', 'poi'], 'dark', [wild(3), orb('enh', 5, ['light', 'dark'])], 'Fire & Jammer → Light, Wood & Poison → Dark. Creates 3 Prism orbs and Enhances 5 Light/Dark orbs.'),
      lead('Scales of Dusk', 'light', 'dark', { atk: 3.1, combo: [7, 1.6] }), ['dual', 'combo7', 'tpa', 'te', 'fxpow', 'dual'],
      ['Guilty. Of what? I will think of something.', 'I kept the halo. It matches the attitude.', 'Between light and dark there is a very comfortable chair.']),
    myth('vespera', 'dark', 'water', 'Vespera', 'Drowned Moon', 1520, 412, 66, 'The 31-year-old Eclipse Monarch followed the moon to the bottom of the sea and was crowned there a second time.',
      duo('Moonfall Undertow', 11, ['light', 'jam'], 'dark', ['fire', 'poi'], 'water', [orb('chg', 3, ['dark', 'water']), sky(['dark', 'water'], 40, 3)], 'Light & Jammer → Dark, Fire & Poison → Water. Makes 3 Charge orbs. +40% Dark & Water skyfall for 3 turns.'),
      lead('Undertow of Night', 'dark', 'water', { atk: 3.2 }), ['dual', 'tpa', 'sb', 'combo7', 'skyel', 'dual'],
      ['It is quiet down here. You may break the silence.', 'The moon drowned. I made it comfortable.', 'Breathe out. I will tell you when to breathe in.']),
    myth('kagura', 'fire', 'light', 'Kagura', 'Dawn Phoenix Empress', 1460, 408, 64, 'She is 30, has died nine times, and complains only about the paperwork.',
      duo('Rite of First Fire', 11, ['wood', 'poi'], 'fire', ['dark', 'jam'], 'light', [orb('bomb', 3, ['fire']), orb('enh', 5, ['fire', 'light']), sky(['fire', 'light'], 35, 3)], 'Wood & Poison → Fire, Dark & Jammer → Light. Makes 3 Bomb and 5 Enhanced orbs. +35% Fire & Light skyfall for 3 turns.'),
      lead('Phoenix Morning', 'fire', 'light', { atk: 3.1, skyfx: { fx: 'bomb', pct: 6 } }), ['dual', 'row', 'tpa', 'fxpow', 'combo7', 'dual'],
      ['Tenth life. Still early. Dance with me.', 'White fire is only red fire that made up its mind.', 'If I burn out, wait. I am always on time.']),
    myth('yukihime', 'water', 'wood', 'Yukihime', 'Maiden of the Thaw', 1580, 366, 104, 'Winter ended because a 25-year-old snow princess finally laughed. Things have been growing on her sleeves since.',
      duo('First Blossom Thaw', 10, ['fire', 'jam'], 'water', ['dark', 'poi'], 'wood', [orb('cln', 3, ['water', 'wood']), orb('hb', 4, ['water', 'wood']), sky(['heal'], 20, 3)], 'Fire & Jammer → Water, Dark & Poison → Wood. Makes 3 Cleanse and 4 Heal-burst orbs. +20% Heal skyfall for 3 turns.'),
      lead('Meltwater Garden', 'water', 'wood', { atk: 2.8, hp: 1.8, rcv: 1.6 }), ['dual', 'heal', 'purify', 'tpa', 'te', 'dual'],
      ['I was cold for so long that I forgot it was optional.', 'A flower grew where you were standing. Move over.', 'Do not tell winter. It gets jealous.']),
    myth('nerissa', 'fire', 'water', 'Nerissa', 'Tempest of the Boiling Sea', 1540, 396, 70, 'The 28-year-old reef captain found a volcano under her flagship and decided it was an upgrade.',
      duo('Boiling Point', 11, ['wood', 'jam'], 'fire', ['light', 'poi'], 'water', [orb('spkr', 3, ['fire', 'water']), orb('bomb', 3, ['fire', 'water'])], 'Wood & Jammer → Fire, Light & Poison → Water. Makes 3 Spark and 3 Bomb orbs.'),
      lead('Steam and Trident', 'fire', 'water', { atk: 3, rainbow: [4, 1.5] }), ['dual', 'row', 'tpa', 'combo7', 'sb', 'dual'],
      ['Hot water. You are in it. Welcome aboard.', 'My flagship runs on spite and a small volcano.', 'Hold the rail. Or me. The rail is hot.']),
    myth('hana', 'wood', 'fire', 'Hana', 'Wildfire Kitsune', 1440, 404, 78, 'A 25-year-old fox priestess who set the sacred forest alight, politely, and it grew back grateful.',
      duo('Foxfire Harvest', 10, ['water', 'poi'], 'wood', ['light', 'jam'], 'fire', [orb('cmb', 4, ['wood', 'fire']), sky(['wood', 'fire'], 40, 3)], 'Water & Poison → Wood, Light & Jammer → Fire. Makes 4 Combo+ orbs. +40% Wood & Fire skyfall for 3 turns.'),
      lead('Nine Green Flames', 'wood', 'fire', { atk: 3.1, combo: [6, 1.5] }), ['dual', 'combo7', 'tpa', 'skyel', 'te', 'dual'],
      ['Green fire smells like cedar. You are welcome.', 'I have nine tails. You have met one. Be patient.', 'Make a wish on the talisman. I read them all.']),
    myth('morrigan', 'dark', 'wood', 'Morrigan', 'Nightshade Matriarch', 1500, 406, 58, 'The 31-year-old crow mistress retired to a poison garden. The garden has since invaded two kingdoms.',
      duo('Garden of Regret', 11, ['light', 'jam'], 'dark', ['water', 'heal'], 'wood', [orb('lock', 4, ['dark', 'wood']), orb('enh', 6, ['dark', 'wood']), skyfx('enh', 30, 3)], 'Light & Jammer → Dark, Water & Heal → Wood. Locks 4 and Enhances 6 Dark/Wood orbs. +30% Enhanced skyfall for 3 turns.'),
      lead('Belladonna Court', 'dark', 'wood', { atk: 3.3, hp: 1.4, skyfx: { fx: 'enh', pct: 12 } }), ['dual', 'fxpow', 'tpa', 'row', 'combo7', 'dual'],
      ['Do not touch the flowers. Touch my hand. Equally unwise.', 'The crows approve of you. The roses are undecided.', 'I planted something for you. It bites.'])
  ];
  MYTH.forEach(function (h) { if (!D.HEROES.some(function (x) { return x.id === h.id; })) D.HEROES.push(h); });
  D.MYTHICS = MYTH.map(function (h) { return h.id; });

  // ---------------------------------------------------------------- enemies and Realms 7-8 (floors 31-40)
  function foe(id, name, el, cd, pat) { D.ENEMIES[id] = { id: id, name: name, el: el, cd: cd, pat: pat, art: 'assets/enemies/' + id + '.jpg' }; }
  foe('dusk_imp', 'Dusk Imp', 'dark', 2, ['multi', 'poi', 'atk']); foe('rift_hound', 'Rift Hound', 'water', 1, ['atk', 'atk', 'multi']); foe('twin_seraph', 'Twin-Flame Seraph', 'fire', 2, ['multi', 'heal', 'shield']);
  foe('gilded_golem', 'Gilded Golem', 'light', 3, ['barrier', 'atk', 'jam']); foe('mirror_knight', 'Mirror Knight', 'light', 2, ['shield', 'multi', 'atk']); foe('nova_spider', 'Nova Weaver', 'wood', 2, ['jam', 'poi', 'multi']);
  D.BOSSES.twilia = { id: 'twilia', name: 'Twilia', title: 'Queen Between Hours', el: 'dark', art: 'assets/bosses/twilia.jpg', pre: [{ t: 'shield', n: 6 }, { t: 'poi', n: 5 }], pat: ['multi', 'poi', 'shield', 'atk', 'jam', 'heal'], enrage: true };
  D.BOSSES.genesis = { id: 'genesis', name: 'Genesis', title: 'The First Mythic', el: 'light', art: 'assets/bosses/genesis.jpg', pre: [{ t: 'barrier', n: 3 }, { t: 'shield', n: 7 }], pat: ['multi', 'barrier', 'jam', 'multi', 'shield', 'heal'], enrage: true };
  if (!D.REALMS.some(function (r) { return r.id === 'twilight'; })) D.REALMS.push(
    { id: 'twilight', name: 'Twilight Rift', el: 'dark', bg: 'assets/bg/twilight_rift.jpg', pool: ['dusk_imp', 'rift_hound', 'twin_seraph'], boss: 'twilia' },
    { id: 'throne', name: 'Mythic Throne', el: 'light', bg: 'assets/bg/mythic_throne.jpg', pool: ['gilded_golem', 'mirror_knight', 'nova_spider'], boss: 'genesis' });
  D.MAX_REALM_FLOOR = D.REALMS.length * 5;

  D.SETS = Object.assign(D.SETS || {}, {
    twinblade: { name: 'Twinblade Oath', bonus: [{ n: 2, s: { atk: 35, crit: 8 } }, { n: 3, s: { atk: 55, crit: 12 } }], desc: '2pc +35% ATK, +8% crit · 3pc +55% ATK, +12% crit' },
    bulwark: { name: 'Guildheart Bulwark', bonus: [{ n: 2, s: { hp: 45 } }, { n: 3, s: { hp: 45, atk: 35, rcv: 30 } }], desc: '2pc +45% HP · 3pc +45% HP, +35% ATK, +30% RCV' }
  });
  D.GUILD_SETS = { twinblade: { weapon: 'Mirror Edge', armor: 'Oathbound Corset', charm: 'Split Locket' }, bulwark: { weapon: 'Banner Spear', armor: 'Heartwall Plate', charm: 'Hearth Pin' } };

  // ---------------------------------------------------------------- achievements and daily quests
  [['r7', 'Between Hours', 'Clear Realm 7', 'highest', 35, 600], ['r8', 'Before Creation', 'Clear Realm 8', 'highest', 40, 1000], ['my1', 'Mythic Bond', 'Own a Mythic heroine', 'mythics', 1, 300], ['my5', 'Pantheon', 'Own 5 Mythic heroines', 'mythics', 5, 800], ['my10', 'All Souls Twinned', 'Own all 10 Mythics', 'mythics', 10, 2000],
    ['s7', 'Transcendent', 'Raise a heroine to 7 stars', 'max7', 1, 800], ['gd10', 'Delver', 'Clear 10 guild dungeons', 'gdgn', 10, 200], ['gd100', 'Deep Delver', 'Clear 100 guild dungeons', 'gdgn', 100, 800], ['gr10', 'Wing Clear', 'Fell 10 guild raid bosses', 'gkill', 10, 400], ['gr50', 'Siegebreaker', 'Fell 50 guild raid bosses', 'gkill', 50, 1200],
    ['gl10', 'House of Note', 'Reach guild level 10', 'guildLvl', 10, 300], ['gl30', 'Great House', 'Reach guild level 30', 'guildLvl', 30, 1500], ['p25', 'Beyond the Cap', 'Reach Paragon 25', 'paragon', 25, 300], ['p100', 'Paragon', 'Reach Paragon 100', 'paragon', 100, 1200], ['gn10', 'Gauntlet Runner', 'Beat 10 bosses in one Gauntlet', 'gaunt', 10, 300], ['gn25', 'Unbroken', 'Beat 25 bosses in one Gauntlet', 'gaunt', 25, 1000]
  ].forEach(function (a) { if (!D.ACH.some(function (x) { return x.id === 'v4_' + a[0]; })) D.ACH.push({ id: 'v4_' + a[0], name: a[1], desc: a[2], stat: a[3], need: a[4], gems: a[5] }); });
  D.QUESTS.push({ id: 'gdgnq', name: 'Clear a guild dungeon', need: 1, ev: 'gdgn', gems: 35 }, { id: 'gauntq', name: 'Run the Boss Gauntlet', need: 1, ev: 'gaunt', gems: 35 });
})();
