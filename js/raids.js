/* Orb Sirens v2.0 - Raids: 4 tiers x 4 multi-phase encounters, Normal/Savage, telegraphed mechanics, enrage, weekly Savage lockout. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes, Mech = M.Mech;
  function S() { return C.S; }

  // ---------------------------------------------------------------- gear sets (bonuses applied in game.js gearBonus)
  D.SETS = Object.assign(D.SETS || {}, {
    reef: { name: 'Abyssal Siren', bonus: [{ n: 2, s: { hp: 15 } }, { n: 3, s: { atk: 20, rcv: 15 } }], desc: '2pc +15% HP · 3pc +20% ATK, +15% RCV' },
    coliseum: { name: 'Champion\u2019s', bonus: [{ n: 2, s: { atk: 15 } }, { n: 3, s: { atk: 15, crit: 10 } }], desc: '2pc +15% ATK · 3pc +15% ATK, +10% crit' },
    labyrinth: { name: 'Thornweave', bonus: [{ n: 2, s: { rcv: 25 } }, { n: 3, s: { hp: 20, atk: 20 } }], desc: '2pc +25% RCV · 3pc +20% HP, +20% ATK' },
    citadel: { name: 'Eclipse Regalia', bonus: [{ n: 2, s: { atk: 25 } }, { n: 3, s: { atk: 30, hp: 20, crit: 5 } }], desc: '2pc +25% ATK · 3pc +30% ATK, +20% HP, +5% crit' }
  });
  var SLOTNAME = { weapon: { reef: 'Trident', coliseum: 'Gladius', labyrinth: 'Longbow', citadel: 'Scythe' }, armor: { reef: 'Pearl Mail', coliseum: 'Arena Plate', labyrinth: 'Vine Corset', citadel: 'Eclipse Gown' }, charm: { reef: 'Siren Shell', coliseum: 'Laurel', labyrinth: 'Fae Locket', citadel: 'Moon Sigil' } };
  function setGear(tierIdx, slot) {
    var T = TIERS[tierIdx], g = C.makeGear(slot, 4);
    g.set = T.set; g.main = Math.round(g.main * (1 + tierIdx * 0.15)); if (g.sub) g.sub.v = Math.round(g.main * 0.45);
    g.name = D.SETS[T.set].name + ' ' + SLOTNAME[slot][T.set];
    return g;
  }

  // ---------------------------------------------------------------- raid data
  function enc(id, name, title, el, hp, enrage, ult, m, phases) { return { id: id, name: name, title: title, el: el, hp: hp, enrage: enrage, ult: ult, m: m, phases: phases, art: 'assets/raids/' + id + '.jpg' }; }
  var TIERS = [
    { id: 'reef', name: 'Abyssal Reef', el: 'water', bg: 'assets/bg/raid_reef.jpg', req: 8, f: [12, 15], set: 'reef', hero: 'nerissa', color: '#2b8cff',
      blurb: 'A drowned palace of sirens. Teaches tankbusters, raidwides, orb checks and add phases.',
      encs: [
        enc('scylla', 'Scylla', 'Siren of the Sunken Reef', 'water', 14, 14, 'Song of Drowning',
          { lash: { k: 'auto', name: 'Siren Lash' }, crush: { k: 'tb', name: 'Tidal Crush', pct: 0.55 }, chorus: { k: 'rw', name: 'Drowning Chorus', pct: 0.28 }, spray: { k: 'jam', name: 'Brine Spray', n: 6 }, rip: { k: 'check', name: 'Riptide', el: 'wood', need: 6 } },
          [{ at: 1, name: 'Siren Song', tl: ['lash', 'crush', 'lash', 'chorus', 'spray'] }, { at: 0.5, name: 'Undertow', tl: ['rip', 'spray', 'crush', 'lash', 'chorus'] }]),
        enc('charybdis', 'Charybdis', 'Maw of the Deep', 'water', 16, 15, 'Endless Maelstrom',
          { bite: { k: 'auto', name: 'Grinding Maw', pct: 0.14 }, ink: { k: 'cloud', name: 'Ink Cloud', n: 8 }, mael: { k: 'rw', name: 'Maelstrom', pct: 0.3 }, whirl: { k: 'combos', name: 'Whirlpool', need: 5 }, gulp: { k: 'tb', name: 'Swallow Whole', pct: 0.6 }, bile: { k: 'poi', name: 'Bile Tide', n: 6 } },
          [{ at: 1, name: 'The Hungry Tide', tl: ['bite', 'ink', 'bite', 'mael'] }, { at: 0.65, name: 'Spawning Pool', adds: ['siren_shade', 'siren_shade'], addHp: 1.2, tl: ['whirl', 'bite', 'ink'] }, { at: 0.3, name: 'Maelstrom', tl: ['gulp', 'bile', 'mael', 'whirl'] }]),
        enc('leviathan', 'Leviathan', 'Storm-Coil Serpent', 'water', 18, 15, 'Thunderhead Deluge',
          { coil: { k: 'auto', name: 'Coil Lash' }, seal: { k: 'seal', name: 'Static Seal', el: 'heal', t: 2 }, fang: { k: 'tb', name: 'Storm Fang', pct: 0.6 }, scale: { k: 'shield', name: 'Scale Wall', n: 6, t: 2 }, thunder: { k: 'check', name: 'Thunderhead', el: 'wood', need: 7 }, surge: { k: 'rw', name: 'Tidal Surge', pct: 0.32 } },
          [{ at: 1, name: 'Rising Storm', tl: ['coil', 'scale', 'fang', 'coil', 'surge'] }, { at: 0.55, name: 'Eye of the Storm', tl: ['seal', 'thunder', 'fang', 'surge', 'coil'] }]),
        enc('thalassa', 'Thalassa', 'Queen of the Drowned Throne', 'water', 22, 20, 'Abyssal Requiem',
          { scep: { k: 'auto', name: 'Coral Scepter', pct: 0.14 }, decree: { k: 'tb', name: 'Royal Decree', pct: 0.62 }, req: { k: 'rw', name: 'Requiem', pct: 0.32 }, pearl: { k: 'jam', name: 'Pearl Prison', n: 7 }, depth: { k: 'check', name: 'Crushing Depths', el: 'wood', need: 7 }, court: { k: 'combos', name: 'Court Dance', need: 6 }, mist: { k: 'cloud', name: 'Brackish Mist', n: 9 }, guard: { k: 'shield', name: 'Royal Guard', n: 7, t: 2 } },
          [{ at: 1, name: 'Audience with the Queen', tl: ['scep', 'decree', 'pearl', 'req'] }, { at: 0.7, name: 'Coral Court', adds: ['coral_knight', 'siren_shade'], addHp: 1.4, tl: ['court', 'scep', 'mist'] },
           { at: 0.4, name: 'Drowned Throne', tl: ['depth', 'decree', 'req', 'guard', 'scep'] }, { at: 0.15, name: 'Final Tide', tl: ['req', 'depth', 'decree', 'court'] }])
      ] },
    { id: 'coliseum', name: 'Ember Coliseum', el: 'fire', bg: 'assets/bg/raid_coliseum.jpg', req: 13, f: [17, 20], set: 'coliseum', hero: 'valka', color: '#ff4d3a',
      blurb: 'A blazing arena of champions. Shields, barriers, heal seals and brutal busters.',
      encs: [
        enc('brutus', 'Brutus', 'The Iron Bull', 'fire', 15, 14, 'Stampede of Iron',
          { gore: { k: 'tb', name: 'Gore Charge', pct: 0.62 }, slam: { k: 'auto', name: 'Hoof Slam', pct: 0.14 }, bulwark: { k: 'shield', name: 'Bulwark', n: 6, t: 2 }, roar: { k: 'combos', name: 'Crowd Roar', need: 6 }, quake: { k: 'rw', name: 'Arena Quake', pct: 0.3 } },
          [{ at: 1, name: 'Bull Rush', tl: ['slam', 'gore', 'slam', 'bulwark', 'quake'] }, { at: 0.5, name: 'Bloodlust', tl: ['roar', 'gore', 'quake', 'slam'] }]),
        enc('salamandra', 'Salamandra', 'Living Inferno', 'fire', 17, 15, 'Pyroclasm',
          { cinder: { k: 'poi', name: 'Cinder Rain', n: 7 }, scorch: { k: 'seal', name: 'Scorched Earth', el: 'heal', t: 2 }, storm: { k: 'rw', name: 'Firestorm', pct: 0.33 }, douse: { k: 'check', name: 'Douse the Flames', el: 'water', need: 7 }, claw: { k: 'auto', name: 'Ember Claw' }, flare: { k: 'tb', name: 'Solar Flare', pct: 0.6 } },
          [{ at: 1, name: 'Kindling', tl: ['claw', 'cinder', 'flare', 'claw', 'storm'] }, { at: 0.6, name: 'Wildfire', tl: ['scorch', 'storm', 'douse', 'claw'] }, { at: 0.25, name: 'Pyroclasm', tl: ['douse', 'flare', 'storm', 'cinder'] }]),
        enc('vulcana', 'Vulcana', 'Forge Matron', 'fire', 19, 16, 'Meltdown',
          { plate: { k: 'barrier', name: 'Molten Plating', t: 2 }, anvil: { k: 'tb', name: 'Anvil Fall', pct: 0.64 }, slag: { k: 'jam', name: 'Slag Spill', n: 8 }, hammer: { k: 'auto', name: 'Forge Hammer', pct: 0.14 }, bellows: { k: 'rw', name: 'Bellows Blast', pct: 0.3 }, temper: { k: 'combos', name: 'Tempering', need: 6 } },
          [{ at: 1, name: 'The Forge Wakes', tl: ['hammer', 'plate', 'anvil', 'slag', 'bellows'] }, { at: 0.6, name: 'Apprentices', adds: ['flame_gladiator', 'ash_hound'], addHp: 1.3, tl: ['hammer', 'slag', 'temper'] }, { at: 0.3, name: 'Meltdown', tl: ['anvil', 'bellows', 'temper', 'plate'] }]),
        enc('ifrita', 'Ifrita', 'Empress of the Coliseum', 'fire', 24, 21, 'Crimson Coronation',
          { lash: { k: 'auto', name: 'Flame Whip', pct: 0.15 }, verdict: { k: 'tb', name: 'Thumbs Down', pct: 0.66 }, gala: { k: 'rw', name: 'Grand Gala', pct: 0.34 }, ash: { k: 'poi', name: 'Ash Veil', n: 7 }, quench: { k: 'check', name: 'Quench', el: 'water', need: 8 }, encore: { k: 'combos', name: 'Encore!', need: 7 }, seal: { k: 'seal', name: 'Heat Seal', el: 'heal', t: 2 }, wall: { k: 'shield', name: 'Imperial Guard', n: 7, t: 2 } },
          [{ at: 1, name: 'Opening Ceremony', tl: ['lash', 'verdict', 'ash', 'gala'] }, { at: 0.72, name: 'Gladiator Games', adds: ['flame_gladiator', 'flame_gladiator'], addHp: 1.4, tl: ['encore', 'lash', 'ash'] },
           { at: 0.42, name: 'Empress Ascendant', tl: ['seal', 'quench', 'verdict', 'gala', 'wall'] }, { at: 0.15, name: 'Coronation', tl: ['gala', 'quench', 'verdict', 'encore'] }])
      ] },
    { id: 'labyrinth', name: 'Verdant Labyrinth', el: 'wood', bg: 'assets/bg/raid_labyrinth.jpg', req: 18, f: [22, 25], set: 'labyrinth', hero: 'sylvie', color: '#3fcf4a',
      blurb: 'A living maze. Blinding spores, poison, orb seals that set up your next check.',
      encs: [
        enc('mandragora', 'Mandragora', 'Root Shrieker', 'wood', 16, 15, 'Thousand Screams',
          { shriek: { k: 'auto', name: 'Shriek', pct: 0.13 }, spore: { k: 'cloud', name: 'Spore Fog', n: 10 }, venom: { k: 'poi', name: 'Root Venom', n: 8 }, burn: { k: 'check', name: 'Burn the Roots', el: 'fire', need: 7 }, wail: { k: 'rw', name: 'Wail', pct: 0.32 }, bind: { k: 'tb', name: 'Strangling Root', pct: 0.6 } },
          [{ at: 1, name: 'Rootbed', tl: ['shriek', 'spore', 'bind', 'venom', 'wail'] }, { at: 0.55, name: 'Seedlings', adds: ['mandrake', 'mandrake'], addHp: 1.3, tl: ['burn', 'shriek', 'spore', 'wail'] }]),
        enc('minotaura', 'Minotaura', 'Warden of the Maze', 'wood', 18, 15, 'Labyrinth Collapse',
          { axe: { k: 'tb', name: 'Labrys Cleave', pct: 0.64 }, run: { k: 'combos', name: 'Maze Run', need: 6 }, stomp: { k: 'rw', name: 'Stampede', pct: 0.32 }, gore: { k: 'auto', name: 'Horn Gore', pct: 0.15 }, wall: { k: 'barrier', name: 'Hedge Wall', t: 2 } },
          [{ at: 1, name: 'The Hunt', tl: ['gore', 'axe', 'gore', 'stomp'] }, { at: 0.6, name: 'Dead End', tl: ['wall', 'run', 'axe', 'gore', 'stomp'] }, { at: 0.25, name: 'Collapse', tl: ['axe', 'run', 'stomp', 'axe'] }]),
        enc('titania', 'Titania', 'Thorn Queen of the Fae', 'wood', 19, 16, 'Midsummer Nightmare',
          { kiss: { k: 'auto', name: 'Thorn Kiss' }, renew: { k: 'heal', name: 'Fae Renewal', pct: 0.06 }, tseal: { k: 'seal', name: 'Thorn Seal', el: 'fire', t: 2, ct: 1 }, pyre: { k: 'check', name: 'Pyre of Briars', el: 'fire', need: 8, ct: 3 }, ring: { k: 'shield', name: 'Fairy Ring', n: 7, t: 2 }, waltz: { k: 'rw', name: 'Bramble Waltz', pct: 0.32 }, judge: { k: 'tb', name: 'Queen\u2019s Judgement', pct: 0.62 } },
          [{ at: 1, name: 'Court of Thorns', tl: ['kiss', 'ring', 'judge', 'renew', 'waltz'] }, { at: 0.5, name: 'Midsummer', tl: ['tseal', 'pyre', 'judge', 'waltz', 'kiss'] }]),
        enc('yggdra', 'Yggdra', 'The World-Root', 'wood', 25, 22, 'Ragnarok Bloom',
          { branch: { k: 'auto', name: 'World Branch', pct: 0.15 }, sap: { k: 'poi', name: 'Blight Sap', n: 8 }, root: { k: 'tb', name: 'Root of All', pct: 0.66 }, bloom: { k: 'rw', name: 'Doom Bloom', pct: 0.34 }, ash: { k: 'check', name: 'World Ablaze', el: 'fire', need: 8 }, fog: { k: 'cloud', name: 'Primordial Fog', n: 10 }, rings: { k: 'combos', name: 'Growth Rings', need: 7 }, bark: { k: 'barrier', name: 'Ironbark', t: 2 } },
          [{ at: 1, name: 'Deep Roots', tl: ['branch', 'root', 'sap', 'bloom'] }, { at: 0.72, name: 'The Grove Wakes', adds: ['thorn_wolf', 'mandrake', 'thorn_wolf'], addHp: 1.2, tl: ['rings', 'branch', 'fog'] },
           { at: 0.42, name: 'Withering', tl: ['bark', 'ash', 'root', 'bloom', 'fog'] }, { at: 0.15, name: 'Ragnarok', tl: ['bloom', 'ash', 'root', 'rings'] }])
      ] },
    { id: 'citadel', name: 'Eclipse Citadel', el: 'dark', bg: 'assets/bg/raid_citadel.jpg', req: 23, f: [27, 30], set: 'citadel', hero: 'nocturne', color: '#a24bff',
      blurb: 'Light and dark collide. Every mechanic, stacked. The ultimate raid.',
      encs: [
        enc('seraphine', 'Seraphine', 'Sword of Dawn', 'light', 17, 15, 'Dawnbreaker',
          { blade: { k: 'tb', name: 'Dawn Blade', pct: 0.64 }, smite: { k: 'auto', name: 'Smite', pct: 0.14 }, halo: { k: 'barrier', name: 'Halo Aegis', t: 2 }, judge: { k: 'check', name: 'Judgement of Night', el: 'dark', need: 7 }, choir: { k: 'rw', name: 'Seraphic Choir', pct: 0.33 } },
          [{ at: 1, name: 'First Light', tl: ['smite', 'blade', 'halo', 'choir'] }, { at: 0.5, name: 'High Noon', tl: ['judge', 'blade', 'choir', 'smite'] }]),
        enc('morgaine', 'Morgaine', 'Shadow Knight', 'dark', 19, 16, 'Black Oath',
          { cleave: { k: 'tb', name: 'Shadow Cleave', pct: 0.65 }, veil: { k: 'cloud', name: 'Night Veil', n: 11 }, oath: { k: 'combos', name: 'Oathbreaker', need: 7 }, slash: { k: 'auto', name: 'Dark Slash', pct: 0.15 }, abyss: { k: 'rw', name: 'Abyssal Wave', pct: 0.33 }, jam: { k: 'jam', name: 'Shackles', n: 8 } },
          [{ at: 1, name: 'Knight\u2019s Vow', tl: ['slash', 'cleave', 'veil', 'abyss'] }, { at: 0.6, name: 'Shadow Legion', adds: ['eclipse_wraith', 'eclipse_wraith'], addHp: 1.3, tl: ['oath', 'slash', 'jam'] }, { at: 0.28, name: 'Black Oath', tl: ['cleave', 'abyss', 'oath', 'veil'] }]),
        enc('solaris', 'Solaris', 'The Sun Engine', 'light', 20, 16, 'Supernova',
          { beam: { k: 'auto', name: 'Solar Beam', pct: 0.15 }, flare: { k: 'rw', name: 'Coronal Flare', pct: 0.36 }, seal: { k: 'seal', name: 'Eclipse Lock', el: 'dark', t: 2, ct: 1 }, core: { k: 'check', name: 'Core Breach', el: 'dark', need: 8, ct: 3 }, slag: { k: 'jam', name: 'Sunspots', n: 8 }, crush: { k: 'tb', name: 'Gravity Crush', pct: 0.66 }, shield: { k: 'shield', name: 'Photon Shield', n: 7, t: 2 } },
          [{ at: 1, name: 'Ignition', tl: ['beam', 'shield', 'crush', 'slag', 'flare'] }, { at: 0.55, name: 'Critical Mass', tl: ['seal', 'core', 'crush', 'flare', 'beam'] }]),
        enc('eclipsia', 'Eclipsia', 'Eclipse Goddess', 'dark', 27, 23, 'Total Eclipse',
          { touch: { k: 'auto', name: 'Umbral Touch', pct: 0.16 }, doom: { k: 'tb', name: 'Doom of Twilight', pct: 0.7 }, dusk: { k: 'rw', name: 'Endless Dusk', pct: 0.36 }, veil: { k: 'cloud', name: 'Penumbra', n: 11 }, light: { k: 'check', name: 'Dawn\u2019s Last Light', el: 'light', need: 8 }, dance: { k: 'combos', name: 'Eclipse Waltz', need: 7 }, chains: { k: 'jam', name: 'Chains of Night', n: 9 }, aegis: { k: 'shield', name: 'Corona Aegis', n: 8, t: 2 }, venom: { k: 'poi', name: 'Starless Venom', n: 8 } },
          [{ at: 1, name: 'Twilight', tl: ['touch', 'doom', 'chains', 'dusk'] }, { at: 0.75, name: 'Heralds of Dawn and Dusk', adds: ['angel_drone', 'eclipse_wraith', 'angel_drone'], addHp: 1.3, tl: ['dance', 'touch', 'veil'] },
           { at: 0.45, name: 'Umbra', tl: ['aegis', 'light', 'doom', 'dusk', 'venom'] }, { at: 0.18, name: 'Total Eclipse', tl: ['dusk', 'light', 'doom', 'dance', 'veil'] }])
      ] }
  ];
  D.RAIDS = TIERS;
  D.RAID_BOSSES = [];
  TIERS.forEach(function (T, ti) { T.encs.forEach(function (e, ei) { e.tier = ti; e.idx = ei; D.RAID_BOSSES.push({ id: e.id, name: e.name, art: e.art }); }); });

  // ---------------------------------------------------------------- state helpers
  function code(t, e, sav) { return 1 + t * 10 + e + (sav ? 100 : 0); }
  function decode(c) { c = c - 1; var sav = c >= 100; c = c % 100; return { t: Math.floor(c / 10), e: c % 10, sav: sav }; }
  function key(encObj, sav) { return encObj.id + ':' + (sav ? 's' : 'n'); }
  function cleared(encObj, sav) { return (S().raid.clears[key(encObj, sav)] || 0) > 0; }
  function tierUnlocked(ti) {
    var T = TIERS[ti]; if (S().highest < T.req) return false;
    return ti === 0 || cleared(TIERS[ti - 1].encs[3], false);
  }
  function lockReason(ti, ei, sav) {
    var T = TIERS[ti];
    if (S().highest < T.req) return 'Clear Realm floor ' + T.req;
    if (ti > 0 && !cleared(TIERS[ti - 1].encs[3], false)) return 'Clear ' + TIERS[ti - 1].encs[3].name + ' (Normal)';
    if (ei > 0 && !cleared(T.encs[ei - 1], false)) return 'Clear ' + T.encs[ei - 1].name + ' (Normal)';
    if (sav && !cleared(T.encs[ei], false)) return 'Clear Normal first';
    return null;
  }
  function lootReady(encObj) { return S().raid.loot[encObj.id] !== M.wkey(); }
  function tierSavageDone(ti) { return TIERS[ti].encs.every(function (e) { return cleared(e, true); }); }
  function recPower(ti, sav) { return Math.round(C.scaleAtk(TIERS[ti].f[sav ? 1 : 0]) * 60); }
  // boss HP: tier baseline (item-level style) blended with the team's measured damage per turn, so a fight lasts ~7 turns (Normal) / ~10 (Savage) at par
  function raidHp(t, ei, sav) {
    var T = TIERS[t], e = T.encs[ei], base = C.scaleHp(T.f[sav ? 1 : 0]) * e.hp * (sav ? 1.15 : 1) * 4;
    var dyn = (S().stats.dpt || 0) * (e.hp / 14) * (sav ? 10 : 7);
    return Math.round(Math.min(base * 12, Math.max(base, dyn)));
  }
  function nextReset() { return M.weekStart() + 7 * M.DAY; }

  // ---------------------------------------------------------------- battle mode
  C.MODES.raid = {
    floorValue: function (c) { var d = decode(c); return TIERS[d.t].f[d.sav ? 1 : 0]; },
    canStart: function (c) { var d = decode(c), r = lockReason(d.t, d.e, d.sav); return r ? 'Locked: ' + r : null; },
    makeWaves: function (c, f) {
      var d = decode(c), T = TIERS[d.t], e = T.encs[d.e];
      var boss = C.mkEnemy({ id: e.id, name: e.name, title: e.title + (d.sav ? ' · SAVAGE' : ''), el: e.el, art: e.art, hp: e.hp * (d.sav ? 1.15 : 1), atk: 1, cd: 1, pat: ['atk'] }, f, { hp: 1, atk: d.sav ? 1.3 : 1 }, true);
      boss.hp = boss.max = raidHp(d.t, d.e, d.sav);
      return { waves: [[boss]], realm: M.realmFor(T.el, T.bg, T.name), el: e.el };
    },
    label: function (c) {
      var d = decode(c), T = TIERS[d.t], e = T.encs[d.e];
      return { title: 'Raid · ' + e.name + (d.sav ? ' <span class="savtag">SAVAGE</span>' : ' · Normal'), realm: M.realmFor(T.el, T.bg, T.name), boss: true,
        desc: '<b class="bosstag">RAID</b> ' + e.name + ', ' + e.title + '<br>' + e.phases.length + ' phases · enrage at turn ' + (e.enrage - (d.sav ? 2 : 0)) + '. Watch the cast bar: mechanics are telegraphed before they hit.',
        sub: T.name + (d.sav ? ' · Savage' : ' · Normal') };
    },
    onStart: function (B) {
      var d = decode(B.floor), e = TIERS[d.t].encs[d.e];
      B.raid = d;
      Mech.setup(B, B.enemies[0], e, { sav: d.sav, enrage: e.enrage - (d.sav ? 2 : 0) });
      phaseDeco(B);
    },
    intro: async function (B) {
      var b = B.enemies[0];
      C.phase = 'locked';
      await FX.cutIn(document.getElementById('view-battle'), '<img src="' + b.art + '" alt="">', TIERS[B.raid.t].name + (B.raid.sav ? ' · SAVAGE' : ''), b.name, D.EL[b.el].color);
      if (C.bossIntroFn) await C.bossIntroFn(b);
    },
    beforeEnemies: async function (B) { await Mech.step(B); phaseDeco(B); },
    orbPool: function (B) { return Mech.orbPool(B); },
    onKill: function (e, B) { Mech.onKill(e, B); },
    waveExtra: function () { return ''; },
    victory: function (B) {
      var d = B.raid, T = TIERS[d.t], e = T.encs[d.e], s = S(), k = key(e, d.sav), turns = B.turn, lines = [], extra = '', firstClear = !s.raid.clears[k];
      s.raid.clears[k] = (s.raid.clears[k] || 0) + 1;
      var prevBest = s.raid.best[k]; if (!prevBest || turns < prevBest) s.raid.best[k] = turns;
      s.stats.raidClears = (s.stats.raidClears || 0) + 1; C.track('raid', 1); C.track('boss', 1);
      var tok = d.sav ? 0 : 15 + d.t * 8 + d.e * 2;
      if (d.sav) {
        s.stats.savageClears = (s.stats.savageClears || 0) + 1;
        if (lootReady(e)) {
          s.raid.loot[e.id] = M.wkey();
          tok = 50 + d.t * 20;
          var slot = ['weapon', 'armor', 'charm'][d.e] || C.pick(['weapon', 'armor', 'charm']), g = setGear(d.t, slot), res = C.addGear(g);
          s.gems += 30; lines.push(M.rw('gems', '+30 ◆ weekly'));
          extra += '<div class="loot" style="--c:#ff4d8d"><span class="gico">' + D.GEAR.slots[g.slot].icon + '</span><div><b>' + g.name + '</b><small>Mythic raid set · ' + D.SETS[g.set].desc + (res.salvaged ? ' · inventory full, salvaged' : '') + '</small></div></div>';
        } else extra += '<p class="hint">Weekly Savage loot for this encounter is already claimed. Resets in ' + M.dur(nextReset() - M.now()) + '. Records still count.</p>';
        if (firstClear) { s.gems += 150; lines.push(M.rw('gems', '+150 ◆ first Savage clear')); if (d.e === 3) M.giveTitle('sav_' + T.id, T.name + ' Conqueror'); }
        if (tierSavageDone(d.t)) extra += '<p class="savbadge">✦ ' + T.name + ' SAVAGE CLEARED ✦</p>';
      } else if (firstClear) {
        s.gems += 60; lines.push(M.rw('gems', '+60 ◆ first clear'));
        if (d.e === 3) { var hmsg = M.giveHero(T.hero); s.raid.heroes[T.hero] = 1; lines.push(M.rw('gems', '♡ ' + hmsg)); M.giveTitle('raid_' + T.id, T.name + ' Delver'); }
      }
      tok = Math.round(tok * C.modeMult('raid'));
      s.raid.tokens += tok; if (tok) lines.unshift(M.rw('gems', '+' + tok + ' ✠ Raid Sigils'));
      var g2 = Math.round(80 * Math.pow(1.16, B.f - 1) * C.goldMult() * (d.sav ? 3 : 1.5)); s.gold += g2; lines.unshift(M.rw('gold', '+' + fmt(B.gold + g2) + ' ●'));
      lines.push(M.rw('', '⏱ ' + turns + ' turns' + (prevBest && turns < prevBest ? ' · NEW RECORD' : !prevBest ? ' · record set' : ' · best ' + prevBest)));
      var Mx = B.mech;
      M.resultModal({ B: B, win: true, banner: d.sav ? 'SAVAGE CLEAR' : 'RAID CLEAR', title: e.name + ' defeated! ♡', lines: lines, extra: extra + '<p class="hint">Mechanics passed ' + Mx.passed + ', failed ' + Mx.failed + '.</p>',
        xp: Math.round(40 * Math.pow(1.14, B.f - 1) * (d.sav ? 2 : 1)), bond: 3,
        buttons: [{ label: 'Raid Hub ▶', cls: 'big', fn: function () { C.endBattleUI(); M.open('raids'); } }, { label: 'Retry', fn: function () { C.startBattle('raid', B.floor); } }] });
    },
    defeat: function (B) {
      var d = B.raid, e = TIERS[d.t].encs[d.e], Mx = B.mech, pct = Math.round((1 - Mx.boss.hp / Mx.boss.max) * 100);
      C.sfx('defeat');
      M.resultModal({ B: B, win: false, banner: 'WIPE', title: e.name + ' · ' + pct + '% · phase ' + (Mx.pi + 1) + '/' + Mx.phases.length,
        pre: '<p class="wipe-reason">' + (Mx.wipe || 'Your party ran out of HP.') + '</p><p class="hint">Turn ' + B.turn + ' · mechanics passed ' + Mx.passed + ', failed ' + Mx.failed + (Mx.log.length ? '<br>' + Mx.log.slice(-4).join(' · ') : '') + '</p>',
        lines: [], xp: Math.round(B.xp / 2) || 0,
        extra: '<p class="hint">Tips: a Cross (+) gives 🛡 DR against tankbusters; heal before raidwides; plan colors for orb checks; L-shapes break barriers.</p>',
        buttons: [{ label: 'Retry', cls: 'big', fn: function () { C.startBattle('raid', B.floor); } }, { label: 'Raid Hub', fn: function () { C.endBattleUI(); M.open('raids'); } }] });
    }
  };
  function phaseDeco(B) {
    var Mx = B.mech; if (!Mx) return;
    Mx.boss.phaseTxt = 'P' + (Mx.pi + 1) + '/' + Mx.phases.length + ' ' + Mx.phases[Mx.pi].name;
    Mx.boss.ticks = Mx.phases.slice(1).map(function (p) { return p.at * 100; });
  }

  // ---------------------------------------------------------------- hub page
  var diff = 'normal';
  var KINDS_ORDER = ['tb', 'rw', 'check', 'combos', 'adds', 'cloud', 'seal', 'shield', 'barrier', 'jam', 'poi', 'heal'];
  function encKinds(e) {
    var ks = {}; Object.keys(e.m).forEach(function (k) { ks[e.m[k].k] = 1; }); e.phases.forEach(function (p) { if (p.adds) ks.adds = 1; });
    return KINDS_ORDER.filter(function (k) { return ks[k]; });
  }
  function guide(ti, ei) {
    var T = TIERS[ti], e = T.encs[ei], sav = diff === 'savage';
    var html = '<div class="raid-guide"><div class="rg-head"><img src="' + e.art + '" alt=""><div><h2>' + e.name + '</h2><p class="hint">' + e.title + ' · ' + T.name + ' · ' + (sav ? 'SAVAGE' : 'Normal') + '</p>' +
      '<p class="hint">' + e.phases.length + ' phases · hard enrage turn <b>' + (e.enrage - (sav ? 2 : 0)) + '</b> · rec. power ' + fmt(recPower(ti, sav)) + '</p></div></div>' +
      e.phases.map(function (p, i) {
        var seen = {}, items = p.tl.filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; }).map(function (k) { var m = Mech.mech(e, k, sav), K = Mech.KIND[m.k]; return '<li><span class="int k-' + K.cls + '">' + K.icon + ' ' + m.name + '</span> <small>' + Mech.hint(m) + ' · cast ' + (m.ct || 1) + 't</small></li>'; }).join('');
        return '<div class="rg-phase"><b>Phase ' + (i + 1) + ' · ' + p.name + '</b>' + (i ? ' <small>at ' + Math.round(p.at * 100) + '% HP</small>' : '') + (p.adds ? '<div class="hint">☗ Adds: ' + p.adds.map(function (a) { return D.ENEMIES[a].name; }).join(', ') + ' (boss immune)</div>' : '') + '<ul>' + items + '</ul></div>';
      }).join('') + (sav ? '<p class="hint">Savage: +22% mechanic damage, harder checks, failed checks <b>wipe</b>. Weekly loot: Mythic ' + D.SETS[T.set].name + ' piece + ✠ Sigils.</p>' : '') +
      '</div><div class="modal-actions"><button id="rgGo" class="big">Fight ' + (sav ? 'Savage' : 'Normal') + '</button><button id="rgClose" class="ghost">Close</button></div>';
    C.showModal(html, 'guide');
    var lr = lockReason(ti, ei, sav);
    if (lr) { $('#rgGo').disabled = true; $('#rgGo').textContent = '🔒 ' + lr; }
    $('#rgGo').onclick = function () { M.startMode('raid', code(ti, ei, sav)); };
    $('#rgClose').onclick = C.closeModal;
  }
  function shopHtml() {
    var s = S(), out = '<h3>✠ Sigil Exchange <span class="hint">You have ' + fmt(s.raid.tokens) + ' ✠</span></h3><div class="raid-shop">';
    TIERS.forEach(function (T, ti) {
      var open = cleared(T.encs[3], false);
      ['weapon', 'armor', 'charm'].forEach(function (sl) {
        var cost = 160 + ti * 90;
        out += '<button class="shop-item' + (open ? '' : ' locked') + '" data-buy="gear:' + ti + ':' + sl + '"' + (!open || s.raid.tokens < cost ? ' disabled' : '') + '><b>' + D.SETS[T.set].name + ' ' + SLOTNAME[sl][T.set] + '</b><small>' + (open ? '✠ ' + cost : '🔒 clear ' + T.encs[3].name) + '</small></button>';
      });
      var hc = 900;
      out += '<button class="shop-item" data-buy="hero:' + ti + '"' + (!s.raid.heroes[T.hero] || s.raid.tokens < hc ? ' disabled' : '') + '><b>' + HERO[T.hero].name + ' Limit ✦</b><small>' + (s.raid.heroes[T.hero] ? '✠ ' + hc : '🔒 first clear of ' + T.encs[3].name) + '</small></button>';
    });
    out += '<button class="shop-item" data-buy="gems"' + (s.raid.tokens < 120 ? ' disabled' : '') + '><b>◆ 100 Gems</b><small>✠ 120</small></button>';
    out += '<button class="shop-item" data-buy="mats"' + (s.raid.tokens < 60 ? ' disabled' : '') + '><b>Essence Bundle (30 each)</b><small>✠ 60</small></button></div>';
    out += '<p class="hint">Set bonuses count pieces worn by the same heroine: ' + TIERS.map(function (T) { return '<b>' + D.SETS[T.set].name + '</b> ' + D.SETS[T.set].desc; }).join(' · ') + '</p>';
    return out;
  }
  function buy(what) {
    var s = S(), p = what.split(':'), cost;
    if (p[0] === 'gear') { var ti = +p[1]; cost = 160 + ti * 90; if (s.raid.tokens < cost) return; s.raid.tokens -= cost; var g = setGear(ti, p[2]); var r = C.addGear(g); C.toast(r.salvaged ? 'Inventory full: salvaged' : 'Got ' + g.name); }
    else if (p[0] === 'hero') { var T = TIERS[+p[1]]; cost = 900; if (s.raid.tokens < cost) return; s.raid.tokens -= cost; C.toast(M.giveHero(T.hero)); }
    else if (p[0] === 'gems') { if (s.raid.tokens < 120) return; s.raid.tokens -= 120; s.gems += 100; C.toast('+100 ◆'); }
    else if (p[0] === 'mats') { if (s.raid.tokens < 60) return; s.raid.tokens -= 60; D.ATTR.forEach(function (k) { s.mats[k] += 30; }); C.toast('+30 Essence each'); }
    C.sfx('coin'); C.save(); C.renderAll();
  }
  M.page('raids', {
    name: 'Raids', icon: '⚔', order: 10, color: '#ff5f7a', art: 'assets/bg/raid_citadel.jpg',
    locked: function () { return S().highest < TIERS[0].req ? 'Clear floor ' + TIERS[0].req : null; },
    sub: function () {
      var nT = 0, nS = 0; TIERS.forEach(function (T) { T.encs.forEach(function (e) { if (cleared(e, false)) nT++; if (cleared(e, true)) nS++; }); });
      return nT + '/16 cleared · ' + nS + '/16 Savage';
    },
    dot: function () { return TIERS.some(function (T, ti) { return T.encs.some(function (e, ei) { return !lockReason(ti, ei, true) && lootReady(e); }) || (tierUnlocked(ti) && T.encs.some(function (e, ei) { return !lockReason(ti, ei, false) && !cleared(e, false); })); }); },
    render: function (host) {
      var s = S();
      host.innerHTML = '<div class="raid-top"><div class="seg"><button data-diff="normal" class="' + (diff === 'normal' ? 'on' : '') + '">Normal</button><button data-diff="savage" class="' + (diff === 'savage' ? 'on sav' : '') + '">Savage</button></div>' +
        '<span class="hint">✠ ' + fmt(s.raid.tokens) + ' · Savage loot resets in <span data-until="' + nextReset() + '">' + M.dur(nextReset() - M.now()) + '</span> (Monday)</span></div>' +
        '<p class="hint">' + (diff === 'savage' ? 'Savage: harder numbers, failed checks wipe, Mythic set loot once per encounter per week.' : 'Normal: learn the fight. Tier finale awards the tier heroine and title. Sigils every clear.') + ' Tap an encounter for its mechanics guide.</p>' +
        TIERS.map(function (T, ti) {
          var unl = tierUnlocked(ti), sd = tierSavageDone(ti);
          return '<div class="raid-tier' + (unl ? '' : ' locked') + '" style="--c:' + T.color + ';--bg:url(\'' + OSAbs(T.bg) + '\')"><div class="rt-head"><div><b>' + T.name + '</b>' + (sd ? ' <span class="savbadge sm">SAVAGE CLEARED</span>' : '') + '<small>' + T.blurb + '</small></div>' + M.heroPic(T.hero) + '</div>' +
            T.encs.map(function (e, ei) {
              var sav = diff === 'savage', lr = lockReason(ti, ei, sav), bn = s.raid.best[key(e, false)], bs = s.raid.best[key(e, true)];
              return '<div class="raid-enc' + (lr ? ' locked' : '') + '" data-enc="' + ti + ':' + ei + '"><img src="' + e.art + '" alt="" loading="lazy"><div class="re-info"><b>' + (ei + 1) + '. ' + e.name + '</b><small>' + e.title + '</small>' +
                '<span class="re-k">' + encKinds(e).map(function (k) { return '<i title="' + Mech.KIND[k].label + '">' + Mech.KIND[k].icon + '</i>'; }).join('') + '</span></div>' +
                '<div class="re-rec"><small>N ' + (bn ? bn + 't' : '—') + '</small><small class="' + (bs ? 'sv' : '') + '">S ' + (bs ? bs + 't ✦' : '—') + '</small>' + (sav && !lr ? '<small>' + (lootReady(e) ? '🎁 loot' : '✓ looted') + '</small>' : '') + '</div>' +
                '<button class="small' + (sav ? ' savbtn' : '') + '" data-go="' + ti + ':' + ei + '"' + (lr ? ' disabled title="' + lr + '"' : '') + '>' + (lr ? '🔒' : 'Fight') + '</button></div>';
            }).join('') + (unl ? '' : '<div class="rt-lock">🔒 ' + lockReason(ti, 0, false) + '</div>') + '</div>';
        }).join('') + shopHtml();
      $$('[data-diff]').forEach(function (b) { b.onclick = function () { diff = b.dataset.diff; C.sfx('click'); M.render(); }; });
      $$('.raid-enc').forEach(function (n) { n.onclick = function (ev) { if (ev.target.closest('[data-go]')) return; var p = n.dataset.enc.split(':'); guide(+p[0], +p[1]); }; });
      $$('[data-go]').forEach(function (b) { b.onclick = function () { var p = b.dataset.go.split(':'); M.startMode('raid', code(+p[0], +p[1], diff === 'savage')); }; });
      $$('[data-buy]').forEach(function (b) { b.onclick = function () { buy(b.dataset.buy); }; });
    }
  });
  window.OSRaids = { TIERS: TIERS, raidHp: raidHp, code: code, decode: decode, key: key, lockReason: lockReason, lootReady: lootReady, setGear: setGear, guide: guide, setDiff: function (d) { diff = d; }, nextReset: nextReset };
})();
