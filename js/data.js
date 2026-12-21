/* Orb Sirens - game data. Edit freely: add heroes, tweak stats, point "art" at an image. */
window.OS_DATA = (function () {
  var ELEMENTS = ['fire', 'water', 'wood', 'light', 'dark', 'heal'];
  var EL = {
    fire:  { name: 'Fire',  color: '#ff4d3a', grad: ['#ffc3a8', '#ff3b2f', '#9c1208'] },
    water: { name: 'Water', color: '#2b8cff', grad: ['#b8ecff', '#2b8cff', '#0b3a9a'] },
    wood:  { name: 'Wood',  color: '#3fcf4a', grad: ['#d0ffb8', '#36c443', '#0f6a26'] },
    light: { name: 'Light', color: '#ffcf2e', grad: ['#fffbd0', '#ffd33d', '#a87300'] },
    dark:  { name: 'Dark',  color: '#a24bff', grad: ['#ecc8ff', '#a24bff', '#430c80'] },
    heal:  { name: 'Heal',  color: '#ff6fb5', grad: ['#ffe0f0', '#ff6fb5', '#a51d62'] }
  };

  /*
    HEROES
    - id: unique key (also used for save data)
    - rarity: 3-5 stars
    - el: fire | water | wood | light | dark
    - hp/atk/rcv: level-1 base stats
    - skill: active skill. types: change {from:[..], to}, board {types:[..]}, heal {pct},
             nuke {mult}, delay {turns}, shuffle {}
    - look: placeholder portrait params (hair style/color, eyes, accessory)
    - art: optional path to a portrait image, e.g. 'assets/heroes/akane.png'.
           When set, it replaces the generated placeholder everywhere.
    All characters are adults (ages listed in bios).
  */
  var HEROES = [
    { id: 'akane', name: 'Akane', title: 'Ember Kunoichi', rarity: 3, el: 'fire', hp: 420, atk: 95, rcv: 28,
      bio: 'A 24-year-old shinobi whose outfit is "aerodynamic". She insists the slit skirt is for mobility. Mostly.',
      skill: { name: 'Blazing Wink', type: 'change', from: ['wood'], to: 'fire', cd: 6, desc: 'Wood orbs → Fire orbs.' },
      look: { hair: '#c4161c', style: 'pony', eyes: '#ffb000', skin: '#ffe0cc', outfit: '#2a2a3a', acc: 'band' }, art: 'assets/heroes/akane.webp' },
    { id: 'shizuku', name: 'Shizuku', title: 'Poolside Priestess', rarity: 3, el: 'water', hp: 450, atk: 85, rcv: 36,
      bio: 'A 26-year-old shrine maiden who moved her blessings to the beach. Sunscreen application is a sacred rite.',
      skill: { name: 'Splash Blessing', type: 'change', from: ['fire'], to: 'water', cd: 6, desc: 'Fire orbs → Water orbs.' },
      look: { hair: '#1d4fb8', style: 'long', eyes: '#36d1ff', skin: '#ffe6d5', outfit: '#ffffff', acc: 'shell' }, art: 'assets/heroes/shizuku.webp' },
    { id: 'midori', name: 'Midori', title: 'Greenhouse Gardener', rarity: 3, el: 'wood', hp: 440, atk: 90, rcv: 30,
      bio: '25, sun-kissed and always a little sweaty from the greenhouse. Talks to her plants. They blush.',
      skill: { name: 'Fertile Ground', type: 'change', from: ['water'], to: 'wood', cd: 6, desc: 'Water orbs → Wood orbs.' },
      look: { hair: '#2f8a3a', style: 'bob', eyes: '#8bff6a', skin: '#f6d2b5', outfit: '#d8b07a', acc: 'flower' }, art: 'assets/heroes/midori.webp' },
    { id: 'sunny', name: 'Sunny', title: 'Gyaru Sunbeam', rarity: 3, el: 'light', hp: 400, atk: 92, rcv: 34,
      bio: 'A 22-year-old college gyaru with glitter nails and zero personal-space awareness. "Bestie, your combos are hot."',
      skill: { name: 'Glow Up', type: 'change', from: ['dark'], to: 'light', cd: 6, desc: 'Dark orbs → Light orbs.' },
      look: { hair: '#ffd86b', style: 'twin', eyes: '#ff8fc8', skin: '#e9b48e', outfit: '#ff6fb5', acc: 'star' }, art: 'assets/heroes/sunny.webp' },
    { id: 'noire', name: 'Noire', title: 'Maid of Shadows', rarity: 3, el: 'dark', hp: 430, atk: 88, rcv: 32,
      bio: 'A 27-year-old maid whose skirt is regulation length (regulations unknown). Serves tea, and also judgement.',
      skill: { name: 'Hush, Master', type: 'delay', turns: 2, cd: 8, desc: 'Delays all enemy attacks by 2 turns.' },
      look: { hair: '#2b2140', style: 'bob', eyes: '#c04bff', skin: '#fde7e0', outfit: '#151320', acc: 'maid' }, art: 'assets/heroes/noire.webp' },
    { id: 'fern', name: 'Fern', title: 'Elven Spa Therapist', rarity: 3, el: 'wood', hp: 470, atk: 78, rcv: 48,
      bio: 'A 230-year-old elf running a forest spa. Her hot-stone massage restores HP and ruins your concentration.',
      skill: { name: 'Hot-Stone Therapy', type: 'heal', pct: 0.35, cd: 7, desc: 'Restores 35% of team HP.' },
      look: { hair: '#e8f0c0', style: 'long', eyes: '#3fcf4a', skin: '#fff0e0', outfit: '#6a9a4a', acc: 'ears' }, art: 'assets/heroes/fern.webp' },

    { id: 'rin', name: 'Rin', title: 'Hot-Spring Oni', rarity: 4, el: 'fire', hp: 620, atk: 150, rcv: 30,
      bio: 'A 31-year-old oni who owns a hot spring and a very small towel. Hits like a truck, apologizes never.',
      skill: { name: 'Steamy Smash', type: 'nuke', mult: 12, cd: 8, desc: 'Deals 12× ATK Fire damage to the target.' },
      look: { hair: '#ff6a3d', style: 'long', eyes: '#ffd000', skin: '#ffd6c0', outfit: '#ffffff', acc: 'horns' }, art: 'assets/heroes/rin.webp' },
    { id: 'marina', name: 'Marina', title: 'Bikini Corsair', rarity: 4, el: 'water', hp: 600, atk: 140, rcv: 40,
      bio: 'A 29-year-old pirate captain. Her crew follows her anywhere. Nobody remembers the treasure map.',
      skill: { name: 'Plunder the Spa', type: 'change', from: ['heal'], to: 'water', cd: 5, desc: 'Heal orbs → Water orbs.' },
      look: { hair: '#13c2c9', style: 'pony', eyes: '#1d6bff', skin: '#e3a67c', outfit: '#d22a2a', acc: 'hat' }, art: 'assets/heroes/marina.webp' },
    { id: 'sakura', name: 'Sakura', title: 'Bunny Bartender', rarity: 4, el: 'wood', hp: 610, atk: 145, rcv: 36,
      bio: 'A 28-year-old bartender in a bunny suit and fishnets. Mixes drinks and shuffles boards with the same flair.',
      skill: { name: 'Shaken, Not Stirred', type: 'shuffle', cd: 4, desc: 'Shuffles the whole board.' },
      look: { hair: '#ff9ac8', style: 'long', eyes: '#41c44a', skin: '#ffe4d6', outfit: '#111111', acc: 'bunny' }, art: 'assets/heroes/sakura.webp' },
    { id: 'hikari', name: 'Hikari', title: 'Idol of Dawn', rarity: 4, el: 'light', hp: 580, atk: 150, rcv: 50,
      bio: 'A 23-year-old pop idol whose fan service is legally classified as a support skill.',
      skill: { name: 'Encore!', type: 'heal', pct: 0.5, cd: 9, desc: 'Restores 50% of team HP.' },
      look: { hair: '#fff2a0', style: 'twin', eyes: '#ff7ab0', skin: '#ffeede', outfit: '#ffffff', acc: 'mic' }, art: 'assets/heroes/hikari.webp' },
    { id: 'yoru', name: 'Yoru', title: 'Velvet Night Witch', rarity: 4, el: 'dark', hp: 600, atk: 155, rcv: 28,
      bio: 'A 33-year-old witch with a pointy hat and a plunging opinion of everyone. Hexes you, then winks.',
      skill: { name: 'Midnight Curse', type: 'change', from: ['light'], to: 'dark', cd: 5, desc: 'Light orbs → Dark orbs.' },
      look: { hair: '#5b2a9a', style: 'long', eyes: '#ff3ad0', skin: '#f3dcea', outfit: '#2a103f', acc: 'witch' }, art: 'assets/heroes/yoru.webp' },

    { id: 'kagura', name: 'Kagura', title: 'Crimson Flame Empress', rarity: 5, el: 'fire', hp: 900, atk: 230, rcv: 40,
      bio: 'The 30-year-old empress of the volcano court. Her dress is mostly fire. The fire is mostly strategic.',
      skill: { name: 'Empress\'s Embrace', type: 'board', types: ['fire', 'heal'], cd: 12, desc: 'Changes the board to Fire & Heal orbs.' },
      look: { hair: '#ff2a2a', style: 'long', eyes: '#ffcf2e', skin: '#ffe2cf', outfit: '#7a0a10', acc: 'crown' }, art: 'assets/heroes/kagura.webp' },
    { id: 'ondine', name: 'Ondine', title: 'Mermaid Diva', rarity: 5, el: 'water', hp: 920, atk: 220, rcv: 52,
      bio: 'A 300-year-old (looks 25) mermaid diva. Sings on the rocks, sinks your ships, signs autographs.',
      skill: { name: 'Siren Song', type: 'board', types: ['water', 'heal'], cd: 12, desc: 'Changes the board to Water & Heal orbs.' },
      look: { hair: '#2bd2ff', style: 'long', eyes: '#2a6bff', skin: '#e8f4ff', outfit: '#8a5cff', acc: 'shell' }, art: 'assets/heroes/ondine.webp' },
    { id: 'lumi', name: 'Lumi', title: 'Angel on Break', rarity: 5, el: 'light', hp: 880, atk: 225, rcv: 60,
      bio: 'An ageless (definitely adult) angel on her 400-year coffee break. Halo slightly askew, robe slightly more so.',
      skill: { name: 'Heavenly Lounge', type: 'board', types: ['light', 'heal'], cd: 12, desc: 'Changes the board to Light & Heal orbs.' },
      look: { hair: '#fffbe6', style: 'long', eyes: '#4fb8ff', skin: '#fff3ea', outfit: '#ffffff', acc: 'halo' }, art: 'assets/heroes/lumi.webp' },
    { id: 'lilith', name: 'Lilith', title: 'Succubus Landlady', rarity: 5, el: 'dark', hp: 870, atk: 240, rcv: 34,
      bio: 'A 666-year-old succubus who owns your apartment building. Rent can be paid in combos. Or else.',
      skill: { name: 'Late Rent', type: 'change', from: ['wood', 'water'], to: 'dark', cd: 9, desc: 'Wood & Water orbs → Dark orbs.' },
      look: { hair: '#c0164f', style: 'long', eyes: '#ffcc00', skin: '#ffd9e6', outfit: '#1a0b1f', acc: 'demon' }, art: 'assets/heroes/lilith.webp' }
  ];

  var ENEMY_NAMES = {
    fire: ['Ember Imp', 'Cinder Pup', 'Lava Golem', 'Flame Wisp'],
    water: ['Tide Slime', 'Kraken Pup', 'Bubble Wisp', 'Reef Crab'],
    wood: ['Thorn Sprite', 'Mossback', 'Spore Puff', 'Vine Lurker'],
    light: ['Halo Drone', 'Glimmer Moth', 'Sun Sprite', 'Paladin Puff'],
    dark: ['Shade Bat', 'Gloom Puff', 'Night Mimic', 'Hex Owl']
  };
  var BOSS_NAMES = {
    fire: 'Inferno Drake', water: 'Abyssal Leviathan', wood: 'Elder Treant', light: 'Seraph Sentinel', dark: 'Void Tyrant'
  };

  return { ELEMENTS: ELEMENTS, EL: EL, HEROES: HEROES, ENEMY_NAMES: ENEMY_NAMES, BOSS_NAMES: BOSS_NAMES };
})();
