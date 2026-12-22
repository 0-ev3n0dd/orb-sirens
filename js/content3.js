/* Orb Sirens v2.6.0 - Phase 2 AAA Content: 5 Sovereign Gala 5★ heroines, Realm 6: Celestial Sanctum (Floors 26-30), Boss Aurelion, and 2 Mythic Gear Sets. */
(function () {
  'use strict';
  var D = window.OS_DATA;
  if (!D) return;

  // Skill rider helpers matching js/orbs.js
  var sky = function (el, pct, turns) { return { k: 'sky', el: el, pct: pct, turns: turns }; };
  var skyfx = function (fx, pct, turns, el) { return { k: 'skyfx', fx: fx, pct: pct, turns: turns, el: el || null }; };
  var cut = function (what, pct, turns) { return { k: 'cut', what: what, pct: pct, turns: turns }; };
  var orb = function (fx, n, from) { return { k: 'orb', fx: fx, n: n, from: from || null }; };
  var wild = function (n) { return { k: 'wild', n: n }; };

  var GALA_HEROES = [
    {
      id: 'solaria', name: 'Solaria', title: 'Ember Sovereign', rarity: 5, el: 'fire',
      gala: true, featured: true, art: 'assets/heroes/solaria.webp',
      hp: 1020, atk: 278, rcv: 46,
      bio: 'A 29-year-old solar empress who rules the Ash-Gold Court with quiet intensity. Her phoenix crest burns brightest when she claims someone worth protecting.',
      skill: {
        name: 'Solar Coronation', type: 'change', from: ['wood', 'jam'], to: 'fire', cd: 9,
        desc: 'Wood & Jammer → Fire. Makes 5 Fire orbs Enhanced. +40% Fire skyfall & +25% Enhanced skyfall for 3 turns.',
        fx: [orb('enh', 5, ['fire']), sky(['fire'], 40, 3), skyfx('enh', 25, 3, ['fire'])]
      },
      lead: { name: 'Crown of Embers', el: 'fire', atk: 2.5, hp: 1.4, sky: { el: ['fire'], pct: 16 }, skyfx: { fx: 'enh', pct: 10 } },
      aw: ['tpa', 'row', 'combo7', 'sb', 'te'],
      look: { hair: '#c92a1d', style: 'long', eyes: '#ffb82e', skin: '#f6d8c4', outfit: '#7a0e18', acc: 'crown' },
      lines: [
        'Kneel only if you wish to. I prefer you standing beside my throne.',
        'My flames do not scorch what I cherish. Come closer and test that.',
        'The Ember Crown answers to me—and tonight, I answer to you.'
      ]
    },
    {
      id: 'nereia', name: 'Nereia', title: 'Tidal Sovereign', rarity: 5, el: 'water',
      gala: true, featured: true, art: 'assets/heroes/nereia.webp',
      hp: 1120, atk: 256, rcv: 68,
      bio: 'A 30-year-old oceanic empress whose pearl-lit court drifts beneath the silver moon. Serene on the surface, unstoppable once the tide turns.',
      skill: {
        name: 'Sovereign Maelstrom', type: 'change', from: ['fire', 'poi'], to: 'water', cd: 9,
        desc: 'Fire & Poison → Water. Makes 3 Water orbs Combo+ & 3 Shield orbs. +40% Water skyfall for 3 turns.',
        fx: [orb('cmb', 3, ['water']), orb('shd', 3, ['water']), sky(['water'], 40, 3)]
      },
      lead: { name: 'Tide of the Sovereign', el: 'water', atk: 2.5, hp: 1.4, rcv: 1.3, sky: { el: ['water'], pct: 16 } },
      aw: ['combo7', 'heal', 'tpa', 'sb', 'te'],
      look: { hair: '#3b7cff', style: 'long', eyes: '#6ef2ff', skin: '#f7e4dc', outfit: '#0e285c', acc: 'crown' },
      lines: [
        'Even the deepest ocean yields to the moon. What pulls at you?',
        'Stay inside my current—nothing in these realms can touch you there.',
        'A sovereign never begs. Still… I would not mind if you stayed until dawn.'
      ]
    },
    {
      id: 'sylvara', name: 'Sylvara', title: 'Verdant Archon', rarity: 5, el: 'wood',
      gala: true, featured: true, art: 'assets/heroes/sylvara.webp',
      hp: 1080, atk: 264, rcv: 62,
      bio: 'A 28-year-old archon of the ancient World-Tree canopy. She speaks in soft riddles, commands living vines, and never forgets a promise.',
      skill: {
        name: 'World-Tree Genesis', type: 'change', from: ['water', 'jam'], to: 'wood', cd: 9,
        desc: 'Water & Jammer → Wood. Makes 3 Wood Spark ↕ & 3 Heal-burst orbs. +40% Wood skyfall & −60% enemy hazards for 3 turns.',
        fx: [orb('spkc', 3, ['wood']), orb('hb', 3, ['wood']), sky(['wood'], 40, 3), cut('jp', 60, 3)]
      },
      lead: { name: 'Emerald Dominion', el: 'wood', atk: 2.5, hp: 1.4, cut: 25, sky: { el: ['wood'], pct: 16 } },
      aw: ['tpa', 'combo7', 'heal', 'sb', 'te'],
      look: { hair: '#2e8b57', style: 'long', eyes: '#f2c94c', skin: '#f4dcc8', outfit: '#e8e0c8', acc: 'flower' },
      lines: [
        'The canopy whispered your name long before you reached my sanctum.',
        'Rest beneath my boughs. Even conquerors deserve a gentle season.',
        'Every root remembers the warmth of sunlight—just as I remember your hand.'
      ]
    },
    {
      id: 'astrea', name: 'Astrea', title: 'Astral Seraphina', rarity: 5, el: 'light',
      gala: true, featured: true, art: 'assets/heroes/astrea.webp',
      hp: 1040, atk: 274, rcv: 70,
      bio: 'A 29-year-old celestial sovereign who charts fate across the Sanctum stars. Coolly radiant in battle, unexpectedly warm when the halos dim.',
      skill: {
        name: 'Astral Judgment', type: 'support', cd: 10,
        desc: 'Turns 4 orbs into Prism (wild) orbs. Makes 5 Light orbs Enhanced & 2 Charge orbs. +35% Light skyfall for 3 turns.',
        fx: [wild(4), orb('enh', 5, ['light']), orb('chg', 2), sky(['light'], 35, 3)]
      },
      lead: { name: 'Heavenly Edict', el: null, hp: 1.35, rcv: 1.35, rainbow: [3, 2.7], sky: { el: ['fire', 'water', 'wood', 'light', 'dark'], pct: 5 } },
      aw: ['combo7', 'heal', 'tpa', 'sb', 'te'],
      look: { hair: '#f5e6c8', style: 'long', eyes: '#c69bff', skin: '#fff0e6', outfit: '#ffffff', acc: 'halo' },
      lines: [
        'The stars aligned for this encounter. Do not waste their generosity.',
        'My halo blinds the unworthy. You, however, may look as long as you like.',
        'One decree from the Sanctum, and the board bends to our will.'
      ]
    },
    {
      id: 'vespera', name: 'Vespera', title: 'Eclipse Monarch', rarity: 5, el: 'dark',
      gala: true, featured: true, art: 'assets/heroes/vespera.webp',
      hp: 990, atk: 292, rcv: 42,
      bio: 'A 31-year-old monarch of the crimson eclipse. Velvet-voiced, razor-witted, and fiercely possessive of anyone bold enough to meet her gaze.',
      skill: {
        name: 'Eclipse Requiem', type: 'change', from: ['light', 'jam'], to: 'dark', cd: 9,
        desc: 'Light & Jammer → Dark. Makes 3 Dark Bomb & 4 Dark Enhanced orbs. +40% Dark skyfall & +30% Enhanced skyfall for 3 turns.',
        fx: [orb('bomb', 3, ['dark']), orb('enh', 4, ['dark']), sky(['dark'], 40, 3), skyfx('enh', 30, 3, ['dark'])]
      },
      lead: { name: 'Throne of Eclipse', el: 'dark', atk: 2.6, hp: 1.35, sky: { el: ['dark'], pct: 16 }, skyfx: { fx: 'enh', pct: 12 } },
      aw: ['tpa', 'row', 'combo7', 'sb', 'te'],
      look: { hair: '#25143a', style: 'long', eyes: '#ff3b7a', skin: '#f3dfec', outfit: '#150b24', acc: 'crown' },
      lines: [
        'When the sun bows to the moon, everything in the dark belongs to me.',
        'You have a reckless heartbeat. Good. I despise timid company.',
        'Watch closely—I am about to turn this entire sky crimson for you.'
      ]
    }
  ];

  GALA_HEROES.forEach(function (h) {
    if (!D.HEROES.some(function (x) { return x.id === h.id; })) D.HEROES.push(h);
  });

  // ---------------------------------------------------------------- Realm 6: Celestial Sanctum (Floors 26-30)
  D.ENEMIES.astral_valkyrie = { name: 'Astral Valkyrie', el: 'light', cd: 2, pat: ['atk', 'shield', 'multi'] };
  D.ENEMIES.solar_archon = { name: 'Solar Archon', el: 'fire', cd: 2, pat: ['multi', 'jam', 'atk'] };
  D.ENEMIES.eclipse_seraph = { name: 'Eclipse Seraph', el: 'dark', cd: 2, pat: ['poi', 'barrier', 'multi'] };
  // v3: these three shipped without an id or art, so they drew as placeholder blobs and could never be recorded in the Codex
  ['astral_valkyrie', 'solar_archon', 'eclipse_seraph'].forEach(function (k) { D.ENEMIES[k].id = k; D.ENEMIES[k].art = 'assets/enemies/' + k + '.jpg'; });

  D.BOSSES.aurelion = {
    id: 'aurelion', name: 'Aurelion', title: 'Celestial Sovereign', el: 'light',
    art: 'assets/bosses/aurelion.jpg',
    pre: [{ t: 'shield', n: 6 }, { t: 'barrier', n: 2 }],
    pat: ['multi', 'shield', 'jam', 'atk', 'barrier', 'heal'],
    enrage: true
  };

  if (!D.REALMS.some(function (r) { return r.id === 'celestial'; })) {
    D.REALMS.push({
      id: 'celestial',
      name: 'Celestial Sanctum',
      el: 'light',
      bg: 'assets/bg/celestial_sanctum.jpg',
      pool: ['astral_valkyrie', 'solar_archon', 'eclipse_seraph'],
      boss: 'aurelion'
    });
  }
  D.MAX_REALM_FLOOR = D.REALMS.length * 5;

  // ---------------------------------------------------------------- 2 New Mythic Gear Sets (Realm 6 / Deep Abyss / Forge)
  D.SETS = Object.assign(D.SETS || {}, {
    seraphic: {
      name: 'Seraphic Aegis',
      bonus: [{ n: 2, s: { hp: 25, rcv: 25 } }, { n: 3, s: { atk: 35, crit: 10 } }],
      desc: '2pc +25% HP, +25% RCV · 3pc +35% ATK, +10% crit'
    },
    astral: {
      name: 'Eclipse Sovereign',
      bonus: [{ n: 2, s: { atk: 30, crit: 8 } }, { n: 3, s: { atk: 45, hp: 25, crit: 12 } }],
      desc: '2pc +30% ATK, +8% crit · 3pc +45% ATK, +25% HP, +12% crit'
    }
  });
  D.SANCTUM_SETS = {
    seraphic: { weapon: 'Halo Halberd', armor: 'Seraphic Vestments', charm: 'Astral Halo' },
    astral: { weapon: 'Eclipse Blade', armor: 'Sovereign Mantle', charm: 'Void Crown' }
  };
})();
