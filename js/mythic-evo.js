/* Orb Sirens v4.4.1 - Mythic Awakening table (v4.4.1: all 44 have enhanced Mythic art). Every one of the 44 original (non-Mythic) heroines can be Mythic-Awakened in place
   once she is 6★ at Lv 99: she keeps her levels, XP, bond, gear, limit breaks and team slots, gains a second element (el2),
   a Mythic title, the 7★ Transcendent evolution and enhanced Mythic art (assets/heroes/<art>.webp, rigged in js/rig.js).
   linked: true = she shares the v4.0.1 art of her standalone Mythic counterpart (m_<id>), whose secondary element she inherits
   (Nerissa is Water, so she inherits her counterpart's Fire). Art is only used once js/rig.js has a rig for it. */
window.OS_MYTHIC_EVO = (function () {
  'use strict';
  var T = {
    akane: { el2: 'dark', title: 'Mythic · Umbral Ember Shinobi', art: 'm_akane' },
    shizuku: { el2: 'light', title: 'Mythic · Radiant Tide Oracle', art: 'm_shizuku' },
    midori: { el2: 'light', title: 'Mythic · Sunbloom Matriarch', art: 'm_midori' },
    sunny: { el2: 'fire', title: 'Mythic · Solar Flare Starlet', art: 'm_sunny' },
    noire: { el2: 'water', title: 'Mythic · Moonlit Tide Maiden', art: 'm_noire' },
    fern: { el2: 'water', title: 'Mythic · Dewspring Archdruid', art: 'm_fern' },
    rin: { el2: 'water', title: 'Mythic · Steamstorm Oni Queen', art: 'm_rin' },
    marina: { el2: 'dark', title: 'Mythic · Phantom Fleet Admiral', art: 'm_marina' },
    sakura: { el2: 'light', title: 'Mythic · Blossom Halo Hostess', art: 'm_sakura' },
    hikari: { el2: 'fire', title: 'Mythic · Daybreak Supernova', art: 'm_hikari' },
    yoru: { el2: 'wood', title: 'Mythic · Nightshade Archwitch', art: 'm_yoru' },
    kagura: { el2: 'light', title: 'Mythic · Dawn Phoenix Empress', art: 'm_kagura', linked: true },
    ondine: { el2: 'light', title: 'Mythic · Pearl Choir Leviathan', art: 'm_ondine' },
    lumi: { el2: 'water', title: 'Mythic · Seraph of the Crystal Spring', art: 'm_lumi' },
    lilith: { el2: 'fire', title: 'Mythic · Hellfire Matron', art: 'm_lilith' },
    tsubaki: { el2: 'dark', title: 'Mythic · Eclipse Blade Shogun', art: 'm_tsubaki' },
    hana: { el2: 'fire', title: 'Mythic · Wildfire Kitsune', art: 'm_hana', linked: true },
    aurelia: { el2: 'fire', title: 'Mythic · Solar Valkyrie Queen', art: 'm_aurelia' },
    nerissa: { el2: 'fire', title: 'Mythic · Tempest of the Boiling Sea', art: 'm_nerissa', linked: true },
    valka: { el2: 'light', title: 'Mythic · Radiant Arena Titaness', art: 'm_valka' },
    sylvie: { el2: 'dark', title: 'Mythic · Thornshadow Huntress', art: 'm_sylvie' },
    nocturne: { el2: 'water', title: 'Mythic · Tidal Moon Reaper', art: 'm_nocturne' },
    yukihime: { el2: 'wood', title: 'Mythic · Maiden of the Thaw', art: 'm_yukihime', linked: true },
    momiji: { el2: 'wood', title: 'Mythic · Autumn Blaze Dancer', art: 'm_momiji' },
    stella: { el2: 'dark', title: 'Mythic · Cosmic Nova Idol', art: 'm_stella' },
    brynja: { el2: 'fire', title: 'Mythic · Wildfire Shieldqueen', art: 'm_brynja' },
    ayane: { el2: 'wood', title: 'Mythic · Thornveil Warden', art: 'm_ayane' },
    kaede: { el2: 'fire', title: 'Mythic · Autumnflame Archer', art: 'm_kaede' },
    coralie: { el2: 'light', title: 'Mythic · Radiant Reef Guardian', art: 'm_coralie' },
    mira: { el2: 'light', title: 'Mythic · Sunveil Mirage Dancer', art: 'm_mira' },
    vesper: { el2: 'fire', title: 'Mythic · Blood Moon Countess', art: 'm_vesper' },
    pia: { el2: 'wood', title: 'Mythic · Sacred Grove Miko', art: 'm_pia' },
    tamaki: { el2: 'water', title: 'Mythic · Tidal Wok Grandmaster', art: 'm_tamaki' },
    ren: { el2: 'light', title: 'Mythic · Fortune\'s Radiant Dealer', art: 'm_ren' },
    solaria: { el2: 'dark', title: 'Mythic · Empress of the Black Sun', art: 'm_solaria', linked: true },
    nereia: { el2: 'light', title: 'Mythic · Pearl of the First Tide', art: 'm_nereia', linked: true },
    sylvara: { el2: 'light', title: 'Mythic · Bearer of the Golden Bough', art: 'm_sylvara', linked: true },
    astrea: { el2: 'dark', title: 'Mythic · Eclipse Seraph', art: 'm_astrea', linked: true },
    vespera: { el2: 'water', title: 'Mythic · Drowned Moon', art: 'm_vespera', linked: true },
    saffron: { el2: 'wood', title: 'Mythic · Spice-Bloom Sultana', art: 'm_saffron' },
    perla: { el2: 'light', title: 'Mythic · Radiant Pearl Diva', art: 'm_perla' },
    juniper: { el2: 'water', title: 'Mythic · Riverglass Ranger', art: 'm_juniper' },
    prisma: { el2: 'dark', title: 'Mythic · Neon Eclipse Idol', art: 'm_prisma' },
    morrigan: { el2: 'wood', title: 'Mythic · Nightshade Matriarch', art: 'm_morrigan', linked: true }
  };
  var D = window.OS_DATA;
  if (D && D.HEROES) D.HEROES.forEach(function (h) { if (T[h.id] && T[h.id].el2 === h.el) console.warn('mythic-evo: el2 equals el for', h.id); });
  return T;
})();
