/* Orb Sirens v1.2 - content: realms, enemies, bosses, leader skills, awakenings, bond lines, gear, quests. */
(function () {
  'use strict';
  var D = window.OS_DATA;
  if (D.ELEMENTS.indexOf('jammer') < 0) D.ELEMENTS.push('jammer', 'poison');
  D.EL.jammer = { name: 'Jammer', color: '#a9b0c0', grad: ['#ffffff', '#a9b0c0', '#3d4250'] };
  D.EL.poison = { name: 'Poison', color: '#9b4dff', grad: ['#f0d8ff', '#8a35e6', '#2a0a46'] };
  D.ATTR = ['fire', 'water', 'wood', 'light', 'dark'];

  // ---- new featured heroines (all adults)
  D.HEROES.push(
    { id: 'tsubaki', name: 'Tsubaki', title: 'Crimson Blade Shogun', rarity: 5, el: 'fire', hp: 940, atk: 245, rcv: 30,
      bio: 'A 29-year-old shogun who duels with a smile. She claims the armor is ceremonial; the confidence is not.',
      skill: { name: 'Shogun\'s Verdict', type: 'nuke', mult: 25, cd: 10, desc: 'Deals 25× ATK Fire damage to the target.' },
      look: { hair: '#b3122a', style: 'pony', eyes: '#ffc13b', skin: '#ffe0cc', outfit: '#1a1a22', acc: 'band' }, art: 'assets/heroes/tsubaki.webp', featured: true },
    { id: 'hana', name: 'Hana', title: 'Kitsune Priestess', rarity: 5, el: 'wood', hp: 960, atk: 215, rcv: 62,
      bio: 'A 300-year-old fox spirit who looks a sprightly 25. Her blessings are sincere. Her teasing is relentless.',
      skill: { name: 'Foxfire Purification', type: 'change', from: ['jammer', 'poison', 'water'], to: 'wood', cd: 7, desc: 'Jammer, Poison & Water orbs → Wood orbs.' },
      look: { hair: '#b5541c', style: 'long', eyes: '#3fcf4a', skin: '#ffe6d5', outfit: '#ffffff', acc: 'ears' }, art: 'assets/heroes/hana.webp', featured: true },
    { id: 'aurelia', name: 'Aurelia', title: 'Celestial Valkyrie', rarity: 5, el: 'light', hp: 920, atk: 235, rcv: 48,
      bio: 'A 27-year-old valkyrie on shore leave from heaven. She escorts heroes to glory, and occasionally to dinner.',
      skill: { name: 'Valkyrie\'s Judgement', type: 'break', mult: 10, cd: 9, desc: 'Breaks all enemy shields & barriers, then deals 10× ATK Light damage.' },
      look: { hair: '#f2c94c', style: 'long', eyes: '#36a3ff', skin: '#ffe6d5', outfit: '#ffffff', acc: 'halo' }, art: 'assets/heroes/aurelia.webp', featured: true }
  );

  // ---- leader skills: el (null = all), atk/hp/rcv multipliers, combo [n, mult], rainbow [colors, mult], time (+sec)
  var X = {
    akane:   { lead: { name: 'Ember Focus', el: 'fire', atk: 1.5 }, aw: ['tpa', 'te', 'sb'] },
    shizuku: { lead: { name: 'Tidal Grace', el: 'water', atk: 1.5, rcv: 1.3 }, aw: ['heal', 'te', 'row'] },
    midori:  { lead: { name: 'Green Thumb', el: 'wood', atk: 1.5, hp: 1.2 }, aw: ['tpa', 'heal', 'sb'] },
    sunny:   { lead: { name: 'Sunbeam Rush', el: 'light', atk: 1.5, time: 1 }, aw: ['te', 'tpa', 'combo7'] },
    noire:   { lead: { name: 'Silent Service', el: 'dark', atk: 1.5, hp: 1.2 }, aw: ['sb', 'row', 'tpa'] },
    fern:    { lead: { name: 'Spa Retreat', el: null, hp: 1.5, rcv: 1.5 }, aw: ['heal', 'heal', 'te'] },
    rin:     { lead: { name: 'Oni Fervor', el: 'fire', atk: 2 }, aw: ['tpa', 'tpa', 'row', 'sb'] },
    marina:  { lead: { name: 'Corsair\'s Charm', el: 'water', atk: 1.5, hp: 1.5, time: 1.5 }, aw: ['te', 'tpa', 'combo7', 'sb'] },
    sakura:  { lead: { name: 'Happy Hour', el: null, combo: [6, 3] }, aw: ['combo7', 'te', 'sb', 'tpa'] },
    hikari:  { lead: { name: 'Encore Stage', el: 'light', atk: 1.5, hp: 1.5, rcv: 1.5 }, aw: ['heal', 'row', 'te', 'sb'] },
    yoru:    { lead: { name: 'Witching Hour', el: 'dark', atk: 2.5 }, aw: ['tpa', 'row', 'combo7', 'te'] },
    kagura:  { lead: { name: 'Imperial Blaze', el: 'fire', atk: 2.5, hp: 1.3, combo: [7, 2] }, aw: ['tpa', 'row', 'combo7', 'sb'] },
    ondine:  { lead: { name: 'Diva\'s Encore', el: 'water', atk: 2, hp: 1.5, time: 2 }, aw: ['tpa', 'te', 'combo7', 'heal'] },
    lumi:    { lead: { name: 'Prism Halo', el: null, rcv: 1.5, rainbow: [4, 3.5] }, aw: ['heal', 'combo7', 'te', 'sb'] },
    lilith:  { lead: { name: 'Landlady\'s Due', el: 'dark', atk: 3, combo: [5, 1.5] }, aw: ['tpa', 'tpa', 'combo7', 'row'] },
    tsubaki: { lead: { name: 'Shogunate Law', el: 'fire', atk: 2, combo: [6, 2.5] }, aw: ['tpa', 'combo7', 'combo7', 'sb'] },
    hana:    { lead: { name: 'Nine-Tail Blessing', el: 'wood', atk: 2.5, hp: 1.5, rcv: 1.5 }, aw: ['heal', 'tpa', 'row', 'te'] },
    aurelia: { lead: { name: 'Valhalla Chorus', el: 'light', atk: 2.5, rainbow: [4, 2] }, aw: ['tpa', 'row', 'combo7', 'sb'] }
  };
  // flirty, tasteful bond lines per tier (ranks 1-3, 4-7, 8-10)
  var LINES = {
    akane: ['Keep up, okay? Ninjas don\'t wait for slowpokes.', 'You\'re getting faster... I might have to stop letting you win.', 'Fine. You can hold my hand. Only because it\'s tactically sound.'],
    shizuku: ['Sunscreen first, battles second. Those are the rules.', 'I saved you the shady spot by the pool. Don\'t make it weird.', 'The shrine\'s blessing is yours now. So is the seat next to me.'],
    midori: ['Careful, the seedlings are shy around strangers.', 'You water them just right. I\'ve been watching. Closely.', 'I named a rose after you. Don\'t laugh. ...Okay, you can blush.'],
    sunny: ['Smile! It totally doubles your combos. Probably.', 'You\'re kinda cute when you concentrate, y\'know?', 'Best combo partner ever. Selfie? Selfie. Get in here.'],
    noire: ['Welcome home, Master. Shall I dim the lights?', 'I polished your sword. Twice. I simply wished to.', 'Stay a while longer. The tea can wait. I would rather not.'],
    fern: ['Shoulders tense again? Sit. That\'s an order from your therapist.', 'Your knots melt faster each visit. Interesting.', 'Close your eyes. A thousand years and nobody\'s relaxed me like this.'],
    rin: ['Ha! Fight me first, then we\'ll talk.', 'Hot spring after the raid? My treat. Don\'t peek.', 'An oni gives her horn-ribbon only once. Here. Wear it.'],
    marina: ['Hands off the treasure, landlubber.', 'Alright, you can steer. Just this once. Mind the waves.', 'Every map I own now ends at your door. Funny, that.'],
    sakura: ['What\'ll it be? Something sweet, I bet.', 'I mixed a new drink. It\'s named after you. It\'s strong.', 'Last call is whenever you say. Tonight, I\'m off the clock.'],
    hikari: ['Thanks for coming to my show! Wave to the camera!', 'You were in the front row again. I noticed. I always notice.', 'This next song isn\'t for the fans. It\'s just for you.'],
    yoru: ['A mortal in my tower? How bold.', 'Your fate is tangled with mine. I didn\'t untangle it.', 'Stay for the eclipse. I promise it\'s worth the wait.'],
    kagura: ['Kneel. ...Hah, I jest. Stand beside me.', 'The empire has many generals. Only one gets to call me by name.', 'My flame burns for the realm. My heart burns for something else.'],
    ondine: ['Darling, applause first, autographs after.', 'Sing with me. Off-key is fine. I find it charming.', 'Every encore tonight is dedicated to you. Don\'t you dare leave.'],
    lumi: ['Shhh, I\'m on break. Heaven can wait five minutes.', 'You\'re a terrible influence. Five more minutes then.', 'I traded my halo-polishing shift to see you. Worth it.'],
    lilith: ['Rent\'s due, sweetheart. Combos accepted.', 'I could raise your rent... but I like you too much.', 'Forget the lease. You\'re staying. Landlady\'s orders.'],
    tsubaki: ['Your stance is sloppy. Again.', 'You parried me. Few have. I find that... intriguing.', 'Tonight, no swords. Just tea, moonlight, and you.'],
    hana: ['Ara~ a visitor? Leave an offering, and maybe a compliment.', 'My tails are very soft. No, you may not. ...Okay, one.', 'Three hundred years and I finally found my favourite human.'],
    aurelia: ['Halt. State your valor, hero.', 'You fight bravely. Heaven noticed. So did I.', 'Escort duty is over. I\'m staying anyway.']
  };
  D.HEROES.forEach(function (h) { var x = X[h.id] || { lead: { name: 'Team Spirit', el: h.el, atk: 1.5 }, aw: ['te'] }; h.lead = x.lead; h.aw = x.aw; h.lines = LINES[h.id] || ['...', '...', '...']; });

  D.AWAKE = {
    tpa: { icon: '⁴', name: 'Two-Pronged Attack', desc: 'Exactly-4 matches of her color deal ×1.5' },
    row: { icon: '═', name: 'Row Enhance', desc: 'Team-wide +10% damage per full row of her color' },
    combo7: { icon: '⁷', name: '7-Combo Enhance', desc: '×2 damage at 7+ combos' },
    sb: { icon: '⏩', name: 'Skill Boost', desc: 'Team skills start 1 turn charged' },
    te: { icon: '⏱', name: 'Time Extend', desc: '+0.5s orb move time' },
    heal: { icon: '✚', name: 'Auto-Heal', desc: 'Heals 3% max HP each turn you match' }
  };
  D.BOND_TITLES = ['Acquaintance', 'Friendly', 'Confidant', 'Close Friend', 'Sweetheart', 'Darling', 'Devoted', 'Beloved', 'Soulmate', 'Eternal Bond'];

  // ---- enemies (pattern = cycle of intents)
  D.ENEMIES = {
    ember_imp: { name: 'Ember Imp', el: 'fire', hp: 0.8, atk: 1.0, cd: 1, pat: ['atk', 'atk', 'multi'] },
    magma_golem: { name: 'Magma Golem', el: 'fire', hp: 1.4, atk: 1.2, cd: 3, pat: ['atk', 'barrier', 'atk'] },
    tide_slime: { name: 'Tide Slime', el: 'water', hp: 0.9, atk: 0.8, cd: 1, pat: ['atk', 'jam'] },
    coral_kraken: { name: 'Coral Kraken', el: 'water', hp: 1.2, atk: 1.1, cd: 2, pat: ['multi', 'atk', 'poi'] },
    thorn_sprite: { name: 'Thorn Sprite', el: 'wood', hp: 0.8, atk: 1.0, cd: 1, pat: ['atk', 'poi', 'atk'] },
    moss_treant: { name: 'Moss Treant', el: 'wood', hp: 1.5, atk: 1.0, cd: 3, pat: ['heal', 'atk', 'atk'] },
    halo_sentinel: { name: 'Halo Sentinel', el: 'light', hp: 1.3, atk: 1.0, cd: 2, pat: ['shield', 'atk', 'atk'] },
    seraph_wisp: { name: 'Seraph Wisp', el: 'light', hp: 0.8, atk: 1.1, cd: 1, pat: ['atk', 'multi'] },
    shade_wraith: { name: 'Shade Wraith', el: 'dark', hp: 0.9, atk: 1.2, cd: 2, pat: ['jam', 'atk', 'multi'] },
    night_gargoyle: { name: 'Night Gargoyle', el: 'dark', hp: 1.4, atk: 1.1, cd: 2, pat: ['atk', 'barrier', 'multi'] }
  };
  Object.keys(D.ENEMIES).forEach(function (k) { D.ENEMIES[k].id = k; D.ENEMIES[k].art = 'assets/enemies/' + k + '.jpg'; });
  D.BOSSES = {
    ignis: { name: 'Ignis', title: 'Caldera Dragon', el: 'fire', pre: [{ t: 'jam', n: 6 }], pat: ['atk', 'multi', 'jam', 'atk'], enrage: true },
    mizuchi: { name: 'Mizuchi', title: 'Serpent Queen of the Onsen', el: 'water', pre: [{ t: 'poi', n: 5 }, { t: 'shield', n: 4 }], pat: ['atk', 'poi', 'shield', 'multi'], enrage: true },
    kuzunoha: { name: 'Kuzunoha', title: 'Nine-Tailed Kitsune', el: 'wood', pre: [{ t: 'barrier', n: 3 }], pat: ['jam', 'atk', 'heal', 'multi'], enrage: true },
    arbiter: { name: 'Seraph Arbiter', title: 'Judge of the Spire', el: 'light', pre: [{ t: 'shield', n: 5 }], pat: ['atk', 'shield', 'multi', 'barrier'], enrage: true },
    nyx: { name: 'Nyx', title: 'Void Empress', el: 'dark', pre: [{ t: 'poi', n: 4 }, { t: 'jam', n: 4 }, { t: 'barrier', n: 2 }], pat: ['multi', 'shield', 'poi', 'atk', 'jam'], enrage: true }
  };
  Object.keys(D.BOSSES).forEach(function (k) { D.BOSSES[k].id = k; D.BOSSES[k].art = 'assets/bosses/' + k + '.jpg'; });

  D.REALMS = [
    { id: 'caldera', name: 'Crimson Caldera', el: 'fire', bg: 'assets/bg/caldera.jpg', pool: ['ember_imp', 'magma_golem', 'thorn_sprite'], boss: 'ignis' },
    { id: 'onsen', name: 'Moonlit Onsen', el: 'water', bg: 'assets/bg/onsen.jpg', pool: ['tide_slime', 'coral_kraken', 'ember_imp'], boss: 'mizuchi' },
    { id: 'shrine', name: 'Emerald Shrine', el: 'wood', bg: 'assets/bg/shrine.jpg', pool: ['thorn_sprite', 'moss_treant', 'tide_slime'], boss: 'kuzunoha' },
    { id: 'spire', name: 'Celestial Spire', el: 'light', bg: 'assets/bg/spire.jpg', pool: ['halo_sentinel', 'seraph_wisp', 'shade_wraith'], boss: 'arbiter' },
    { id: 'sanctum', name: 'Obsidian Sanctum', el: 'dark', bg: 'assets/bg/sanctum.jpg', pool: ['shade_wraith', 'night_gargoyle', 'halo_sentinel'], boss: 'nyx' }
  ];

  D.GEAR = {
    slots: { weapon: { name: 'Weapon', icon: '⚔', stat: 'atk' }, armor: { name: 'Armor', icon: '♦', stat: 'hp' }, charm: { name: 'Charm', icon: '❀', stat: 'rcv' } },
    rar: [
      { name: 'Common', color: '#c9c9d6', main: 6, w: 50 },
      { name: 'Rare', color: '#4fa8ff', main: 12, w: 30 },
      { name: 'Epic', color: '#c066ff', main: 20, w: 14 },
      { name: 'Legendary', color: '#ffb02e', main: 32, w: 5 },
      { name: 'Mythic', color: '#ff4d8d', main: 50, w: 1 }
    ],
    names: {
      weapon: ['Kunai', 'Katana', 'Trident', 'Wand', 'Fan', 'Scythe', 'Bow'],
      armor: ['Kimono', 'Swimsuit Cover', 'Battle Dress', 'Maid Apron', 'Valkyrie Mail', 'Shrine Robe'],
      charm: ['Hairpin', 'Choker', 'Anklet', 'Locket', 'Earrings', 'Ribbon']
    },
    prefix: ['Plain', 'Polished', 'Enchanted', 'Heroic', 'Siren\'s']
  };

  D.QUESTS = [
    { id: 'win', name: 'Win battles', need: 5, ev: 'win', gems: 30 },
    { id: 'combo', name: 'Make a 7+ combo', need: 1, ev: 'combo7', gems: 25 },
    { id: 'skill', name: 'Use heroine skills', need: 6, ev: 'skill', gems: 20 },
    { id: 'orbs', name: 'Clear orbs', need: 300, ev: 'orbs', gems: 20 },
    { id: 'boss', name: 'Defeat a boss', need: 1, ev: 'boss', gems: 40 },
    { id: 'vault', name: 'Raid the Daily Vault', need: 1, ev: 'vault', gems: 30 }
  ];
  D.ACH = [
    { id: 'w10', name: 'First Steps', desc: 'Win 10 battles', stat: 'wins', need: 10, gems: 50 },
    { id: 'w100', name: 'Veteran', desc: 'Win 100 battles', stat: 'wins', need: 100, gems: 200 },
    { id: 'w500', name: 'Legend of the Realms', desc: 'Win 500 battles', stat: 'wins', need: 500, gems: 500 },
    { id: 'c8', name: 'Combo Starter', desc: 'Reach an 8 combo', stat: 'maxCombo', need: 8, gems: 80 },
    { id: 'c10', name: 'Combo Virtuoso', desc: 'Reach a 10 combo', stat: 'maxCombo', need: 10, gems: 200 },
    { id: 'r1', name: 'Caldera Conqueror', desc: 'Clear Realm 1', stat: 'highest', need: 5, gems: 100 },
    { id: 'r3', name: 'Shrine Breaker', desc: 'Clear Realm 3', stat: 'highest', need: 15, gems: 200 },
    { id: 'r5', name: 'Empress Slayer', desc: 'Clear all 5 realms', stat: 'highest', need: 25, gems: 500 },
    { id: 'a10', name: 'Abyss Diver', desc: 'Reach Abyss depth 10', stat: 'abyssBest', need: 10, gems: 200 },
    { id: 'a30', name: 'Abyss Walker', desc: 'Reach Abyss depth 30', stat: 'abyssBest', need: 30, gems: 500 },
    { id: 'p10', name: 'Summoner', desc: 'Summon 10 times', stat: 'pulls', need: 10, gems: 50 },
    { id: 'p100', name: 'Whale Watcher', desc: 'Summon 100 times', stat: 'pulls', need: 100, gems: 300 },
    { id: 'h10', name: 'Harem Protagonist', desc: 'Own 10 heroines', stat: 'owned', need: 10, gems: 150 },
    { id: 'h18', name: 'Complete Collection', desc: 'Own all 18 heroines', stat: 'owned', need: 18, gems: 600 },
    { id: 'evo', name: 'Ascended', desc: 'Evolve a heroine to 6★', stat: 'max6', need: 1, gems: 300 },
    { id: 'b10', name: 'Eternal Bond', desc: 'Reach Bond 10 with anyone', stat: 'maxBond', need: 10, gems: 300 }
  ];
})();
