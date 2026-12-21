/* Orb Sirens v2.0 - content pack 2: new heroines (gacha + exclusives) and new enemies. Loaded after content.js, before game.js. */
(function () {
  'use strict';
  var D = window.OS_DATA;
  function H(id, name, title, rarity, el, hp, atk, rcv, bio, skill, lead, aw, lines, excl, look) {
    return { id: id, name: name, title: title, rarity: rarity, el: el, hp: hp, atk: atk, rcv: rcv, bio: bio, skill: skill, lead: lead, aw: aw, lines: lines, excl: excl || null,
      look: look || { hair: '#888', style: 'long', eyes: '#fff', skin: '#ffe0cc', outfit: '#333', acc: 'none' }, art: 'assets/heroes/' + id + '.webp', v2: true };
  }
  var NEW = [
    // ---- raid exclusives (one per raid tier)
    H('nerissa', 'Nerissa', 'Abyssal Reef Diva', 5, 'water', 980, 238, 44, 'A 28-year-old siren who sang the Reef awake. She only performs encores for people who survive the first act.',
      { name: 'Undertow Aria', type: 'change', from: ['fire', 'wood'], to: 'water', cd: 8, desc: 'Fire & Wood orbs → Water orbs.' },
      { name: 'Siren of the Deep', el: 'water', atk: 2.5, hp: 1.5, time: 1 }, ['tpa', 'te', 'row', 'combo7'],
      ['You made it past my sisters? Brave. Or very lost.', 'Stay for one more song. I wrote this verse for you.', 'Every tide brings me back to you. That is a promise from the sea.'], 'raid'),
    H('valka', 'Valka', 'Coliseum Champion', 5, 'fire', 1040, 252, 30, 'A 27-year-old undefeated gladiatrix. Her armor is “ceremonial”, meaning the crowd likes it.',
      { name: 'Champion\u2019s Roar', type: 'nuke', mult: 14, cd: 8, desc: 'Deals 14× ATK Fire damage to the target.' },
      { name: 'Roar of the Arena', el: 'fire', atk: 3, combo: [7, 1.5] }, ['tpa', 'tpa', 'combo7', 'sb'],
      ['Another challenger? Make it entertaining.', 'You fight like you mean it. I like that more than I should.', 'After the crowd goes home, it\u2019s just you and me. Good.'], 'raid'),
    H('sylvie', 'Sylvie', 'Labyrinth Huntress', 5, 'wood', 960, 236, 52, 'A 29-year-old elven ranger who mapped every hedge of the Labyrinth. She claims she never gets lost. She lies.',
      { name: 'Verdant Volley', type: 'board', types: ['wood', 'heal', 'light'], cd: 9, desc: 'Board becomes Wood, Heal & Light orbs.' },
      { name: 'Huntress Instinct', el: 'wood', atk: 2.5, rcv: 1.5, rainbow: [3, 1.6] }, ['tpa', 'heal', 'row', 'te'],
      ['Stay close. The hedges move.', 'You followed my tracks perfectly. Were you watching me that closely?', 'I don\u2019t need a map to find my way back to you anymore.'], 'raid'),
    H('nocturne', 'Nocturne', 'Eclipse Reaper', 5, 'dark', 1000, 270, 26, 'A 30-year-old reaper with a scythe, a black veil and very good timing. She harvests shadows, not souls. Usually.',
      { name: 'Communio', type: 'break', mult: 16, cd: 10, desc: 'Breaks shields & barriers, then deals 16× ATK Dark damage.' },
      { name: 'Enshroud', el: 'dark', atk: 3.5, combo: [6, 1.4] }, ['tpa', 'combo7', 'combo7', 'row'],
      ['Keep your gauge up. Never overcap.', 'You weave your combos like a true reaper. I\u2019m impressed.', 'When the eclipse ends, I\u2019d like to still be beside you.'], 'raid'),
    // ---- event exclusives
    H('yukihime', 'Yukihime', 'Snow Festival Princess', 5, 'water', 990, 228, 56, 'A 25-year-old yuki-onna who runs the Winter Festival. Her kimono is cold to the touch; her smile is not.',
      { name: 'Frostbloom Waltz', type: 'board', types: ['water', 'heal'], cd: 9, desc: 'Board becomes Water & Heal orbs.' },
      { name: 'Winter Festival', el: 'water', atk: 2.5, hp: 1.5, rcv: 1.3 }, ['heal', 'te', 'tpa', 'combo7'],
      ['Mind the ice. It likes to trip handsome strangers.', 'Your hands are warm. Hold mine a little longer?', 'Snow melts in spring, but this feeling won\u2019t.'], 'event'),
    H('momiji', 'Momiji', 'Harvest Matsuri Dancer', 5, 'fire', 970, 244, 40, 'A 26-year-old fox-spirit dancer who leads the Harvest Moon Matsuri. Her fan dances set lanterns, and hearts, alight.',
      { name: 'Lantern Fan Dance', type: 'change', from: ['water', 'dark'], to: 'fire', cd: 8, desc: 'Water & Dark orbs → Fire orbs.' },
      { name: 'Harvest Moon', el: 'fire', atk: 2.5, time: 2, combo: [6, 1.5] }, ['te', 'tpa', 'combo7', 'row'],
      ['Dance with me! Nobody watches the feet at a matsuri.', 'You kept up with every step. Again, faster!', 'Under the harvest moon, I only dance for you.'], 'event'),
    H('stella', 'Stella', 'Starfall Idol', 5, 'light', 940, 240, 50, 'A 23-year-old idol from the Starfall Gala. Her concerts end with actual shooting stars, which the fire marshal hates.',
      { name: 'Encore Starfall', type: 'change', from: ['dark', 'jammer'], to: 'light', cd: 7, desc: 'Dark & Jammer orbs → Light orbs.' },
      { name: 'Center Stage', el: 'light', atk: 2.5, hp: 1.3, rainbow: [4, 2] }, ['tpa', 'te', 'combo7', 'sb'],
      ['Front row? Lucky you!', 'I saw you singing along. Off-key, but I loved it.', 'This next song is a secret. Only you get to hear it.'], 'event'),
    // ---- world boss / tower exclusives
    H('brynja', 'Brynja', 'Shieldmaiden of the Wilds', 5, 'wood', 1180, 210, 46, 'A 31-year-old shieldmaiden who has tanked three world-ending beasts. She calls you “little one” even though you are taller.',
      { name: 'Wall of Oak', type: 'heal', pct: 0.5, cd: 8, desc: 'Heals 50% of team HP.' },
      { name: 'Unbreakable', el: null, hp: 2, rcv: 1.5, atk: 1.3 }, ['heal', 'heal', 'te', 'sb'],
      ['Stand behind me. Further. There.', 'You held the line with me. I won\u2019t forget it.', 'Rest now. I\u2019ll keep watch, as long as you need.'], 'wb'),
    H('ayane', 'Ayane', 'Tower Warden Kunoichi', 5, 'dark', 950, 262, 32, 'A 27-year-old kunoichi who guards the Tower of Trials. She has seen every climber fail on floor 49. She hopes you won\u2019t.',
      { name: 'Hundredfold Shadow', type: 'change', from: ['light', 'heal'], to: 'dark', cd: 9, desc: 'Light & Heal orbs → Dark orbs.' },
      { name: 'Warden\u2019s Vow', el: 'dark', atk: 3, time: 1 }, ['tpa', 'tpa', 'te', 'combo7'],
      ['You\u2019re still climbing? Interesting.', 'Fifty floors and you\u2019re smiling. You\u2019re strange. I like strange.', 'The tower ends at the top. My patience for you doesn\u2019t.'], 'tower'),
    // ---- gacha pool additions
    H('kaede', 'Kaede', 'Maple Grove Archer', 4, 'wood', 680, 158, 38, 'A 24-year-old archer who hunts in the autumn groves and leaves maple leaves as calling cards.',
      { name: 'Falling Maple', type: 'change', from: ['dark'], to: 'wood', cd: 6, desc: 'Dark orbs → Wood orbs.' },
      { name: 'Autumn Draw', el: 'wood', atk: 2, hp: 1.2 }, ['tpa', 'te', 'row'],
      ['Shh. You\u2019ll scare the deer.', 'You\u2019re the only one who notices my leaves.', 'Every maple I leave from now on is meant for you.']),
    H('coralie', 'Coralie', 'Lagoon Lifeguard', 4, 'water', 720, 142, 52, 'A 26-year-old lifeguard who takes rescue drills very seriously and sunscreen breaks even more seriously.',
      { name: 'Rescue Float', type: 'heal', pct: 0.35, cd: 6, desc: 'Heals 35% of team HP.' },
      { name: 'Lifeguard on Duty', el: 'water', hp: 1.5, rcv: 1.5, atk: 1.3 }, ['heal', 'te', 'sb'],
      ['No running by the pool!', 'You swam out to me? That\u2019s supposed to be my job.', 'I\u2019d jump in after you anywhere.']),
    H('mira', 'Mira', 'Desert Flame Dancer', 4, 'fire', 660, 166, 34, 'A 25-year-old dancer from the dune cities whose silks and fire-fans are equally dangerous.',
      { name: 'Mirage Spin', type: 'change', from: ['light'], to: 'fire', cd: 6, desc: 'Light orbs → Fire orbs.' },
      { name: 'Desert Heat', el: 'fire', atk: 2, time: 1 }, ['tpa', 'combo7', 'te'],
      ['Watch the fans, not the hips.', 'You\u2019re still watching the hips.', 'Fine. Watch whatever you like. Just keep watching me.']),
    H('vesper', 'Vesper', 'Midnight Vampire Countess', 5, 'dark', 900, 250, 36, 'A 300-year-old (she insists “30-ish”) vampire countess who hosts very exclusive midnight balls.',
      { name: 'Crimson Waltz', type: 'board', types: ['dark', 'heal', 'fire'], cd: 9, desc: 'Board becomes Dark, Heal & Fire orbs.' },
      { name: 'Midnight Ball', el: 'dark', atk: 2.5, hp: 1.3, rcv: 1.3 }, ['tpa', 'row', 'heal', 'combo7'],
      ['You\u2019re late to my ball. I\u2019ll forgive you. Once.', 'You may have the next dance, darling.', 'Eternity sounds lovely, if you\u2019re in it.']),
    H('pia', 'Pia', 'Sunny Shrine Apprentice', 3, 'light', 430, 92, 40, 'A 22-year-old shrine apprentice who sweeps the steps, sells charms, and over-shares fortunes.',
      { name: 'Lucky Charm', type: 'change', from: ['water'], to: 'light', cd: 6, desc: 'Water orbs → Light orbs.' },
      { name: 'Good Fortune', el: 'light', atk: 1.5, rcv: 1.2 }, ['heal', 'te', 'sb'],
      ['Your fortune today: great blessing!', 'I drew you a special fortune. Don\u2019t peek yet!', 'It says “stay together”. I didn\u2019t even cheat.']),
    H('tamaki', 'Tamaki', 'Ramen Stall Chef', 3, 'fire', 440, 96, 30, 'A 25-year-old ramen chef with a fiery broth and a fiery temper. Extra chashu if she likes you.',
      { name: 'Extra Spicy', type: 'change', from: ['heal'], to: 'fire', cd: 5, desc: 'Heal orbs → Fire orbs.' },
      { name: 'Hot Bowl', el: 'fire', atk: 1.5, hp: 1.1 }, ['tpa', 'te', 'sb'],
      ['One bowl, extra hot? Coming up!', 'You finished the broth. You have my respect.', 'Your bowl is always on the house now. Don\u2019t tell anyone.']),
    H('ren', 'Ren', 'Back-Alley Card Dealer', 3, 'dark', 420, 98, 28, 'A 24-year-old card dealer who never loses, and never explains how.',
      { name: 'Stacked Deck', type: 'change', from: ['wood'], to: 'dark', cd: 6, desc: 'Wood orbs → Dark orbs.' },
      { name: 'House Edge', el: 'dark', atk: 1.5, time: 0.5 }, ['tpa', 'row', 'sb'],
      ['Pick a card. Not that one.', 'You caught me cheating. Nobody catches me.', 'All in. On you.'])
  ];
  NEW.forEach(function (h) { if (!D.HEROES.some(function (x) { return x.id === h.id; })) D.HEROES.push(h); });

  // ---- new enemies (used by raids adds, tower, events, world boss adds)
  var EN = {
    siren_shade: { name: 'Siren Shade', el: 'water', hp: 1.0, atk: 1.1, cd: 2, pat: ['atk', 'jam', 'multi'] },
    coral_knight: { name: 'Coral Knight', el: 'water', hp: 1.5, atk: 1.0, cd: 3, pat: ['shield', 'atk', 'atk'] },
    flame_gladiator: { name: 'Flame Gladiator', el: 'fire', hp: 1.3, atk: 1.3, cd: 2, pat: ['atk', 'multi', 'atk'] },
    ash_hound: { name: 'Ash Hound', el: 'fire', hp: 0.8, atk: 1.2, cd: 1, pat: ['atk', 'atk', 'poi'] },
    mandrake: { name: 'Screaming Mandrake', el: 'wood', hp: 0.9, atk: 1.0, cd: 2, pat: ['poi', 'atk', 'heal'] },
    thorn_wolf: { name: 'Thorn Wolf', el: 'wood', hp: 1.1, atk: 1.2, cd: 1, pat: ['atk', 'multi'] },
    prism_golem: { name: 'Prism Golem', el: 'light', hp: 1.7, atk: 0.9, cd: 3, pat: ['barrier', 'atk', 'atk'] },
    angel_drone: { name: 'Angel Drone', el: 'light', hp: 0.9, atk: 1.1, cd: 2, pat: ['atk', 'shield', 'multi'] },
    eclipse_wraith: { name: 'Eclipse Wraith', el: 'dark', hp: 1.1, atk: 1.3, cd: 2, pat: ['jam', 'multi', 'atk'] },
    void_spider: { name: 'Void Spider', el: 'dark', hp: 1.0, atk: 1.1, cd: 2, pat: ['poi', 'atk', 'poi'] },
    storm_harpy: { name: 'Storm Harpy', el: 'light', hp: 0.9, atk: 1.2, cd: 1, pat: ['atk', 'multi', 'jam'] },
    gilded_mimic: { name: 'Gilded Mimic', el: 'dark', hp: 2.0, atk: 0.8, cd: 3, pat: ['heal', 'atk', 'barrier'] }
  };
  Object.keys(EN).forEach(function (k) { EN[k].id = k; EN[k].art = 'assets/enemies/' + k + '.jpg'; D.ENEMIES[k] = EN[k]; });
  D.POOLS = {
    fire: ['ember_imp', 'magma_golem', 'flame_gladiator', 'ash_hound'], water: ['tide_slime', 'coral_kraken', 'siren_shade', 'coral_knight'],
    wood: ['thorn_sprite', 'moss_treant', 'mandrake', 'thorn_wolf'], light: ['halo_sentinel', 'seraph_wisp', 'prism_golem', 'angel_drone', 'storm_harpy'],
    dark: ['shade_wraith', 'night_gargoyle', 'eclipse_wraith', 'void_spider', 'gilded_mimic']
  };
})();
