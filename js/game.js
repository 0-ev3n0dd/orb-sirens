/* Orb Sirens v1.2 - core: save/migration, formulas, board, battle engine, battle rendering. */
(function () {
  'use strict';
  var D = window.OS_DATA, ART = window.OS_ART, AU = window.OSAudio, FX = window.OSFX, OB = window.OSOrbs;
  var E = D.ELEMENTS; // 0 fire 1 water 2 wood 3 light 4 dark 5 heal 6 jammer 7 poison
  var ATTR = D.ATTR;
  var JAM = 6, POI = 7, WILD = 8, FXK = OB.K, FXID = OB.ID;
  var COLS = 6, ROWS = 5;
  var SAVE_KEY = 'orbSirens.save.v2', OLD_KEY = 'orbSirens.save.v1';
  var OFFLINE_CAP = 12 * 3600;
  function offCap() { return (12 + (S.upg.offcap || 0) + SU('offAmp') + U('offhrs') + PU('aOff2')) * 3600; } // v4.3.0: + Overtime Contracts + Offline Horizon
  var VERSION = '4.4.2';
  function ST(fn) { var o = window.OSStage; if (o && o[fn]) { try { return o[fn].apply(o, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.warn('stage', fn, e); } } }
  var MAX_REALM = (D.REALMS && D.REALMS.length ? D.REALMS.length * 5 : 30);
  var MODES = {};
  function MM() { return B && MODES[B.mode]; }
  var clouds = {};
  var HERO = {}; D.HEROES.forEach(function (h) { HERO[h.id] = h; });
  // ---- v4.4.0 Mythic Awakening: an original heroine with roster.mythic becomes a dual-element Mythic in place (js/mythic-evo.js)
  var MEVO = window.OS_MYTHIC_EVO || {}, hvCache = {};
  var MYTHIC_COST = { gold: 2500000, mats: 200, mats2: 150, shards: 50 }; // between 5->6 (250k / 150) and 6->7 (4M / 260 + 260 / 80 Shards)
  function artReady(id) { var m = MEVO[id]; return !!(m && m.art && window.OSRig && window.OSRig.DATA && window.OSRig.DATA[m.art]); }
  function isAwake(id, e) { var d = HERO[id]; return !!(d && !d.mythic && MEVO[id] && e && e.mythic); }
  function isMythic(id, e) { var d = HERO[id]; return !!(d && (d.mythic || isAwake(id, e))); }
  function heroEl2(id, e) { var d = HERO[id]; return d ? (d.el2 || (isAwake(id, e) ? MEVO[id].el2 : null)) : null; }
  function heroArtId(id, e) { return isAwake(id, e) && e.artMode !== 'classic' && artReady(id) ? MEVO[id].art : id; }
  // effective definition: the static one, or a cached Mythic view (el2, Mythic title, enhanced art + rig key) for an awakened heroine
  function hv(id, e) {
    var d = HERO[id]; if (!d) return d;
    if (e === undefined) e = S && S.roster ? S.roster[id] : null;
    if (!isAwake(id, e)) return d;
    var m = MEVO[id], art = heroArtId(id, e), key = id + ':' + art;
    return hvCache[key] || (hvCache[key] = Object.assign({}, d, { el2: m.el2, mythic: true, awakened: true, baseTitle: d.title, title: m.title, art: art !== id ? 'assets/heroes/' + art + '.webp' : d.art, rig: art }));
  }
  // every other module reads Core.HERO[id]; for the player's own awakened heroines that is her Mythic view
  var HV = typeof Proxy === 'function' ? new Proxy(HERO, { get: function (t, k) { var d = t[k]; return d && typeof k === 'string' && S && S.roster && S.roster[k] && S.roster[k].mythic ? hv(k, S.roster[k]) : d; } }) : HERO;
  function awakenCheck(id) {
    var d = HERO[id], e = S.roster[id], m = MEVO[id], c = MYTHIC_COST;
    if (!d || !e || d.mythic || !m || e.mythic) return { ok: false, avail: false };
    var r = { avail: true, cost: c, el2: m.el2, lvl: e.lvl >= CAP[6], stars: (e.stars || 0) >= 6, gold: S.gold >= c.gold, m1: (S.mats[d.el] || 0) >= c.mats, m2: (S.mats[m.el2] || 0) >= c.mats2, sh: ((S.myth && S.myth.shards) || 0) >= c.shards };
    r.ok = r.lvl && r.stars && r.gold && r.m1 && r.m2 && r.sh; return r;
  }
  function mythicAwaken(id) {
    var r = awakenCheck(id); if (!r.ok) return false;
    var d = HERO[id], e = S.roster[id], c = MYTHIC_COST;
    S.gold -= c.gold; S.mats[d.el] -= c.mats; S.mats[r.el2] -= c.mats2; S.myth.shards -= c.shards;
    e.mythic = true; e.artMode = 'mythic'; S.stats.evos = (S.stats.evos || 0) + 1; xbCache = null;
    save(); return true;
  }
  function setArtMode(id, mode) { var e = S.roster[id]; if (!isAwake(id, e)) return false; e.artMode = mode === 'classic' ? 'classic' : 'mythic'; save(); return true; }
  var BEATS = { fire: 'wood', wood: 'water', water: 'fire', light: 'dark', dark: 'light' };
  var CAP = { 3: 40, 4: 60, 5: 80, 6: 99, 7: 130 };
  var EVO = { 3: { gold: 5000, mats: 20 }, 4: { gold: 40000, mats: 60 }, 5: { gold: 250000, mats: 150 }, 6: { gold: 4000000, mats: 260, shards: 80 } }; // 6 -> 7 is Mythic only

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(n) {
    n = Math.floor(n);
    if (n < 10000) return String(n);
    var u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'], i = -1; // v4.2.0: suffixes up to 1e63, then scientific
    if (!isFinite(n)) return '∞';
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    if (n >= 1000) return (n * Math.pow(1000, i + 1)).toExponential(2).replace('+', '');
    return n.toFixed(n < 100 ? 1 : 0) + u[i];
  }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) s += '★'; return s; }
  function elDot(el) { return '<span class="elb" style="background:' + D.EL[el].color + '"></span>'; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function sfx(n, a) { if (AU) AU.play(n, a); }

  // ================================================================ save
  var S;
  function newEntry(id) { return { lvl: 1, xp: 0, aw: 0, stars: HERO[id].rarity, bond: 1, bondXp: 0, mst: 0, eq: {} }; }
  function defaultSave() {
    return {
      v: 2, gold: 0, gems: 300, souls: 0, totalSouls: 0, sup: {}, rebirths: 0, peakFloor: 0, highest: 0, floor: 1, abyssBest: 0, abyssSel: 1,
      mats: { fire: 0, water: 0, wood: 0, light: 0, dark: 0 },
      roster: { akane: newEntry('akane'), shizuku: newEntry('shizuku'), midori: newEntry('midori') },
      gear: [], gearSeq: 1, gearAutoSalvage: -1,
      presets: [['akane', 'shizuku', 'midori', null, null], [null, null, null, null, null], [null, null, null, null, null]], pi: 0,
      helper: 0, upg: { time: 0, gold: 0, idle: 0, hp: 0, atk: 0, rcv: 0, crit: 0, combo: 0, chain: 0, skill: 0, xp: 0, offcap: 0, offrate: 0, evcur: 0, raidsig: 0, wbmed: 0, towerrw: 0, expspeed: 0, expslot: 0, gem: 0, skyamp: 0, enhpow: 0, fxrate: 0, offdrill: 0 }, pup: { forge: 0, hearth: 0, chrono: 0, archive: 0, dilate: 0, fxplus: 0 },
      pity: { gala: 0, featured: 0, element: 0, standard: 0 }, sparks: 0, pulls: 0,
      quests: { day: '', list: [], p: {}, claimed: {} }, ach: {}, vault: { day: '', runs: 0 },
      autoRun: null, opts: { autoRepeat: false, autoSkills: true, cutin: 'full', sort: 'rarity', filter: 'all' },
      stats: { maxCombo: 0, battles: 0, wins: 0, orbs: 0, bosses: 0, skills: 0, evos: 0 },
      last: Date.now(), migratedFrom: null, created: Date.now(),
      raid: { tokens: 0, clears: {}, best: {}, week: '', loot: {}, heroes: {} },
      wb: { day: '', att: 0, bonus: 0, dmg: 0, best: 0, claimed: {}, total: 0, kills: 0, runs: 0 },
      tower: { best: 0, claimed: {}, sel: 1 },
      exp: { slots: [], done: 0, seed: 1 },
      ev: { coins: {}, cleared: {}, bought: {}, perm: { cur: 0, drop: 0 }, charges: 0, arm: true, streak: { day: '', n: 0 }, best: {} },
      story: { seen: {}, bonds: {} },
      login: { day: '', n: 0, streak: 0, total: 0 },
      arena: { day: '', tix: 5, pts: 0, wins: 0, best: 0, rivals: [] },
      codex: { seen: {}, claimed: {} },
      titles: {}, title: '', medals: 0,
      myth: { shards: 0, pity: 0, dust: 0 }, para: { xp: 0, lvl: 0, pts: {} }, relics: { cores: 0, lvl: {} }, stars: { dust: 0, on: {} }, season: { id: '', xp: 0, got: {} }, gaunt: { week: '', best: 0, runs: 0, day: '', att: 0, claimed: {} }, guild: null, v2seen: true, tut: 0
    };
  }
  function fixSave(o) {
    var d = defaultSave(), k;
    if (o.v2seen === undefined) o.v2seen = false;
    if (o.tut === undefined) o.tut = ((o.stats && o.stats.battles > 0) || o.highest > 0) ? 9 : 0; // v3: only brand-new saves see the coach
    for (k in d) if (o[k] === undefined) o[k] = d[k];
    ['mats', 'upg', 'pup', 'pity', 'opts', 'stats', 'vault', 'quests', 'raid', 'wb', 'tower', 'exp', 'ev', 'story', 'login', 'arena', 'codex', 'myth', 'para', 'relics', 'stars', 'season', 'gaunt'].forEach(function (g) { if (!o[g] || typeof o[g] !== 'object') o[g] = JSON.parse(JSON.stringify(d[g])); for (var k2 in d[g]) if (o[g][k2] === undefined) o[g][k2] = d[g][k2]; });
    Object.keys(o.roster).forEach(function (id) {
      if (!HERO[id]) { delete o.roster[id]; return; }
      var e = o.roster[id], ne = newEntry(id);
      for (var k3 in ne) if (e[k3] === undefined) e[k3] = ne[k3];
      if (e.mythic && (HERO[id].mythic || !MEVO[id])) delete e.mythic; // v4.4.0: only original heroines can be Mythic-Awakened
      if (e.mythic && e.artMode !== 'classic') e.artMode = 'mythic';
      if (!e.mythic) delete e.artMode;
      var cb = capBonusOf(o);
      while (e.stars < 6 && CAP[e.stars] + cb < e.lvl) e.stars++;
      e.lvl = Math.min(e.lvl, CAP[e.stars] + cb);
    });
    if (!Array.isArray(o.presets) || o.presets.length < 3) o.presets = d.presets;
    o.presets = o.presets.map(function (t) { t = (t || []).map(function (id) { return id && o.roster[id] ? id : null; }); while (t.length < 5) t.push(null); return t.slice(0, 5); });
    if (!o.presets[o.pi] || !o.presets[o.pi].some(Boolean)) { var first = Object.keys(o.roster)[0]; if (first) o.presets[o.pi][0] = first; }
    var gIds = {}; o.gear.forEach(function (g) { gIds[g.id] = g; });
    Object.keys(o.roster).forEach(function (id) { var eq = o.roster[id].eq; for (var s in eq) if (!gIds[eq[s]]) delete eq[s]; });
    // v2.4.0: Ascension overhaul. Lifetime Souls are credited from current Souls so older saves keep their passive.
    o.souls = Math.max(0, +o.souls || 0); o.rebirths = Math.max(0, o.rebirths | 0);
    o.totalSouls = Math.max(+o.totalSouls || 0, o.souls || 0);
    if (!o.sup || typeof o.sup !== 'object' || Array.isArray(o.sup)) o.sup = {};
    for (var sk in o.sup) { var sv = Math.floor(+o.sup[sk]); if (!(sv > 0)) delete o.sup[sk]; else o.sup[sk] = Math.min(sv, SUP_MAX[sk] || 50); }
    o.highest = clamp(o.highest | 0, 0, MAX_REALM); o.floor = clamp(o.floor | 0, 1, Math.min(MAX_REALM, o.highest + 1));
    if (!o.pity || typeof o.pity !== 'object') o.pity = { gala: 0, featured: 0, element: 0, standard: 0 };
    ['gala', 'featured', 'element', 'standard'].forEach(function (bk) { if (typeof o.pity[bk] !== 'number') o.pity[bk] = 0; });
    o.sparks = Math.max(0, o.sparks | 0);
    // v4.1.0: gear auto-salvage tier (-1 off, 0 Common, 1 <= Rare, 2 <= Epic); g.locked is optional per piece
    o.gearAutoSalvage = [-1, 0, 1, 2].indexOf(o.gearAutoSalvage) >= 0 ? o.gearAutoSalvage : -1;
    // v4.3.0 automation options (all default off)
    o.autoUpg = !!o.autoUpg; o.autoRebirth = !!o.autoRebirth; o.fastRebirth = !!o.fastRebirth; o.autoRebirthMode = o.autoRebirthMode === 'souls' ? 'souls' : 'abyss'; o.autoRebirthVal = Math.max(0, Math.floor(+o.autoRebirthVal || 0));
    return o;
  }
  function migrateV1(o) {
    var n = defaultSave();
    n.gold = o.gold || 0; n.gems = (o.gems || 0) + 300;
    var hi = o.highest || 0;
    n.highest = Math.min(25, hi); n.abyssBest = Math.max(0, hi - 25);
    n.floor = clamp(o.floor || 1, 1, Math.min(25, n.highest + 1));
    n.roster = {};
    Object.keys(o.roster || {}).forEach(function (id) {
      if (!HERO[id]) return;
      var e = newEntry(id), r = o.roster[id];
      e.lvl = r.lvl || 1; e.xp = r.xp || 0; e.aw = r.aw || 0;
      n.roster[id] = e;
    });
    if (!Object.keys(n.roster).length) n.roster = defaultSave().roster;
    n.presets[0] = (o.team || []).slice(0, 5);
    if (o.upg) for (var k in n.upg) n.upg[k] = o.upg[k] || 0;
    n.pulls = o.pulls || 0;
    if (o.stats) for (var k2 in o.stats) n.stats[k2] = o.stats[k2];
    n.last = o.last || Date.now();
    n.migratedFrom = 'v' + (o.v || 1);
    return n;
  }
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) return fixSave(JSON.parse(raw));
      var old = localStorage.getItem(OLD_KEY);
      if (old) { var m = fixSave(migrateV1(JSON.parse(old))); m.justMigrated = true; return m; }
    } catch (e) { console.warn('save load failed', e); }
    return fixSave(defaultSave());
  }
  function save() {
    xbCache = null;
    if (window.__osNoSave) return;
    if (window.OSOffline) { try { OSOffline.snapshot(); } catch (e) { } }
    S.last = Date.now(); if ((S.highest | 0) > (S.peakFloor | 0)) S.peakFloor = S.highest | 0;
    var j = S.justMigrated; delete S.justMigrated;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }
    if (j) S.justMigrated = j;
  }

  // ================================================================ formulas
  var MAX_AW = 5;
  function team() { return S.presets[S.pi]; }
  function capOf(id) { return CAP[S.roster[id].stars] + capBonus(); }
  function xpNeed(l) { return Math.round(30 * Math.pow(l, 1.6)); }
  function trainCost(l) { return Math.round(25 * Math.pow(1.15, l) * (1 - Math.min(0.5, 0.02 * U('traindisc')))); }
  // ================================================================ v2.4.0 Ascension Rebirth overhaul
  // Soul Shop upgrades (S.sup) and Rebirth milestones (S.rebirths). All reads are guarded so a broken save can never stop startup.
  // v4.2.0: raised Soul Shop caps, 12 new Soul upgrades and 24 Rebirth milestones (R1-R500). Every milestone effect lives in MILESTONES[].fx and is read through msAgg(r),
  // so the Rebirth panel preview (meta.js) and live stats use exactly the same math.
  // v4.3.0: raised caps on the original 22 + 29 new capped Soul upgrades + 6 uncapped (Lv 9999) Infinite sinks. meta.js SOUL_SHOP mirrors these maxima.
  var SUP_MAX = { limitBreak: 50, upgCap: 20, gearAscend: 50, comboAmp: 50, skillRes: 15, leadAmp: 40, soulHarv: 50, astralMint: 50, chronicle: 50, inherit: 10,
    paraAmp: 40, temperDisc: 15, bossSlay: 40, elemAmp: 40, critSoul: 20, orbAmp: 40, dustAmp: 50, coreAmp: 40, shardAmp: 30, guildAmp: 30, offAmp: 30, lootAmp: 30,
    temperCap: 15, bagCap: 20, limitBreak2: 30, upgCap2: 20, relicCap: 10, starMastery: 15,
    superCrit: 25, skillEcho: 20, abyssSlay: 25, gauntCrush: 25, dualSov: 25, shieldWall: 20, lifesteal: 20, openVolley: 25,
    supernova: 30, coreOver: 30, mythConv2: 25, paraOver2: 30, seasonAcc: 20, titanSlay: 25, awakenAmp: 20, constellRes: 20,
    soulCascade: 20, rebMomentum: 20, prismFlood: 25, gemSynth: 25, salvAlch: 20, craftSurge: 20, setForge: 20,
    infMight: 9999, infFortune: 9999, infHarvest: 9999, infDust: 9999, infPara: 9999, infRelic: 9999 };
  function supOf(o, k) { var v = o && o.sup && typeof o.sup === 'object' ? +o.sup[k] : 0; return v > 0 ? Math.min(Math.floor(v), SUP_MAX[k] || 50) : 0; }
  function SU(k) { return supOf(S, k); }
  function RB() { return S ? Math.max(0, S.rebirths | 0) : 0; }
  function lifeSouls() { if (!S) return 0; return Math.max(0, +S.totalSouls || 0, +S.souls || 0); }
  // fx keys: multipliers (stat gold soul xp ess mode off dust para cores shards guild gear skill tempS) and additive (cap sk crit tempG tempD), floor = restart floor
  var MILESTONES = [
    { r: 1, name: 'Awakened', desc: 'Start each Rebirth at Realm Floor 10 · +10% ATK/HP/RCV', fx: { floor: 10, stat: 1.10 } },
    { r: 2, name: 'Momentum', desc: 'Start each Rebirth at Realm Floor 15 · +25% Gold & XP', fx: { floor: 15, gold: 1.25, xp: 1.25 } },
    { r: 3, name: 'Abyss Walker', desc: 'Realm Quick-Skip: start at Floor 25 with all 5 Realms cleared & Abyss unlocked', fx: { floor: 25 } },
    { r: 5, name: 'Sovereign', desc: '+15% Soul gain · +2 starting skill charge · +10% all mode rewards', fx: { soul: 1.15, sk: 2, mode: 1.10 } },
    { r: 8, name: 'Transcendent', desc: '×1.5 ATK/HP/RCV · +25% Essence & Bond gain', fx: { stat: 1.5, ess: 1.25 } },
    { r: 12, name: 'Eternal', desc: '×1.5 Soul gain · +50% Offline earnings', fx: { soul: 1.5, off: 1.5 } },
    { r: 20, name: 'Celestial', desc: '×2 ATK/HP/RCV & Gold · +25 heroine level cap', fx: { stat: 2, gold: 2, cap: 25 } },
    { r: 30, name: 'Astral Sovereign', desc: 'Start each Rebirth at Floor 30 (once you have reached it) · +30% Stardust & Paragon XP', fx: { floor: 30, dust: 1.3, para: 1.3 } },
    { r: 40, name: 'Relic Forger', desc: '×2.5 ATK/HP/RCV · +25% Relic Core gain · -10% Temper Stardust cost', fx: { stat: 2.5, cores: 1.25, tempD: 10 } },
    { r: 50, name: 'Voidbreaker', desc: '×2 Soul gain · +30 heroine level cap · +15% Mythic Shard gain', fx: { soul: 2, cap: 30, shards: 1.15 } },
    { r: 65, name: 'Starweaver', desc: '×3 Gold · +50% Stardust & Essence · +10% Crit chance', fx: { gold: 3, dust: 1.5, ess: 1.5, crit: 10 } },
    { r: 80, name: 'Eclipse Warden', desc: 'Start each Rebirth at Floor 35 (once reached) · ×3 ATK/HP/RCV · +25% Guild Marks & Mode rewards', fx: { floor: 35, stat: 3, guild: 1.25, mode: 1.25 } },
    { r: 100, name: 'Centurion Ascendant', desc: '×2.5 Soul gain · +50 heroine level cap · ×2 Offline earnings · -15% Temper Gold & Stardust cost', fx: { soul: 2.5, cap: 50, off: 2, tempG: 15, tempD: 15 } },
    { r: 125, name: 'Mythic Resonator', desc: '×4 ATK/HP/RCV · +35% Relic Cores & Mythic Shards · +20% Gear stats', fx: { stat: 4, cores: 1.35, shards: 1.35, gear: 1.2 } },
    { r: 150, name: 'Chrono Monarch', desc: '×4 Gold · ×2 Paragon XP · +3 starting skill charge · +50% Skill power', fx: { gold: 4, para: 2, sk: 3, skill: 1.5 } },
    { r: 175, name: 'Abyssal Sovereign', desc: '×5 ATK/HP/RCV · +60 heroine level cap · +100% Stardust gain', fx: { stat: 5, cap: 60, dust: 2 } },
    { r: 200, name: 'Bicentennial Deity', desc: 'Start each Rebirth at Floor 40 (once reached) · ×3 Soul gain · ×2 all mode rewards · -15% Temper cost', fx: { floor: 40, soul: 3, mode: 2, tempG: 15, tempD: 15 } },
    { r: 230, name: 'Starlight Paragon', desc: '×6 ATK/HP/RCV & Gold · +50% Mythic Shards & Relic Cores · +75 heroine level cap', fx: { stat: 6, gold: 6, shards: 1.5, cores: 1.5, cap: 75 } },
    { r: 260, name: 'Astral Overlord', desc: '×3 Soul gain · ×2.5 Paragon XP · +50% Gear & Temper stats · +15% Crit chance', fx: { soul: 3, para: 2.5, gear: 1.5, tempS: 1.5, crit: 15 } },
    { r: 300, name: 'Grand Architect', desc: '×8 ATK/HP/RCV · +100 heroine level cap · ×3 Stardust & Offline earnings', fx: { stat: 8, cap: 100, dust: 3, off: 3 } },
    { r: 350, name: 'Eternal Empress', desc: '×4 Soul gain · ×8 Gold · +100% Mythic Shards & Relic Cores', fx: { soul: 4, gold: 8, shards: 2, cores: 2 } },
    { r: 400, name: 'Cosmic Singularity', desc: '×10 ATK/HP/RCV · +125 heroine level cap · ×3 Paragon XP & Mode rewards', fx: { stat: 10, cap: 125, para: 3, mode: 3 } },
    { r: 450, name: 'Mythic Transcendence', desc: '×5 Soul gain · ×10 Gold · +100% Gear & Skill power', fx: { soul: 5, gold: 10, gear: 2, skill: 2 } },
    { r: 500, name: 'Omega Siren', desc: '×15 ATK/HP/RCV & Gold · ×5 Soul gain · +200 heroine level cap · ×4 Stardust, Relic Cores & Paragon XP', fx: { stat: 15, gold: 15, soul: 5, cap: 200, dust: 4, cores: 4, para: 4 } },
    // v4.3.0: 21 deep-endgame milestones R600 -> R5000 ('scrit' multiplies Super Crit damage)
    { r: 600, name: 'Starforged Empress', desc: '×4 ATK/HP/RCV & Gold · +150 heroine level cap · ×1.25 Super Crit damage', fx: { stat: 4, gold: 4, cap: 150, scrit: 1.25 } },
    { r: 700, name: 'Voidcrown Regent', desc: '×2 Soul gain · ×2 Stardust & Relic Cores', fx: { soul: 2, dust: 2, cores: 2 } },
    { r: 800, name: 'Prismatic Leviathan', desc: '×4 ATK/HP/RCV · ×2 Paragon XP & Mode rewards · +5% Crit chance', fx: { stat: 4, para: 2, mode: 2, crit: 5 } },
    { r: 900, name: 'Aurora Matriarch', desc: '×5 Gold · ×2 Mythic Shards & Offline earnings · +150 heroine level cap', fx: { gold: 5, shards: 2, off: 2, cap: 150 } },
    { r: 1000, name: 'Millennial Siren', desc: '×10 ATK/HP/RCV & Gold · ×3 Soul gain · +250 heroine level cap', fx: { stat: 10, gold: 10, soul: 3, cap: 250 } },
    { r: 1200, name: 'Celestial Tyrant', desc: '×5 ATK/HP/RCV · +50% Gear & Temper stats · ×1.5 Super Crit damage', fx: { stat: 5, gear: 1.5, tempS: 1.5, scrit: 1.5 } },
    { r: 1400, name: 'Eclipse Primordial', desc: '×2.5 Soul gain · ×3 Stardust, Relic Cores & Paragon XP', fx: { soul: 2.5, dust: 3, cores: 3, para: 3 } },
    { r: 1600, name: 'Starlit Hegemon', desc: '×6 ATK/HP/RCV & Gold · +50% Skill power · ×2 Mode rewards', fx: { stat: 6, gold: 6, skill: 1.5, mode: 2 } },
    { r: 1800, name: 'Abyssal Seraph', desc: '+300 heroine level cap · ×3 Mythic Shards, Essence & XP · ×2 Guild Marks', fx: { cap: 300, shards: 3, ess: 3, xp: 3, guild: 2 } },
    { r: 2000, name: 'Bimillennial Goddess', desc: '×10 ATK/HP/RCV & Gold · ×4 Soul gain · ×2 Super Crit damage', fx: { stat: 10, gold: 10, soul: 4, scrit: 2 } },
    { r: 2250, name: 'Chrono Leviathan', desc: '×4 Paragon XP & Stardust · ×3 Offline earnings · +1 starting skill charge', fx: { para: 4, dust: 4, off: 3, sk: 1 } },
    { r: 2500, name: 'Quintessence Queen', desc: '×8 ATK/HP/RCV & Gold · ×2 Gear stats · +350 heroine level cap', fx: { stat: 8, gold: 8, gear: 2, cap: 350 } },
    { r: 2750, name: 'Nebula Sovereign', desc: '×3 Soul gain · ×4 Relic Cores & Mythic Shards · +5% Crit chance', fx: { soul: 3, cores: 4, shards: 4, crit: 5 } },
    { r: 3000, name: 'Trimillennial Throne', desc: '×12 ATK/HP/RCV & Gold · ×4 Soul gain · ×2 Super Crit damage', fx: { stat: 12, gold: 12, soul: 4, scrit: 2 } },
    { r: 3250, name: 'Galactic Matriarch', desc: '×5 Paragon XP & Stardust · ×3 Mode rewards · ×2 Temper stats', fx: { para: 5, dust: 5, mode: 3, tempS: 2 } },
    { r: 3500, name: 'Hyperion Siren', desc: '×10 ATK/HP/RCV · +400 heroine level cap · ×2 Skill power & Gear stats', fx: { stat: 10, cap: 400, skill: 2, gear: 2 } },
    { r: 3750, name: 'Infinity Warden', desc: '×4 Soul gain · ×15 Gold · ×4 Offline earnings & Essence', fx: { soul: 4, gold: 15, off: 4, ess: 4 } },
    { r: 4000, name: 'Tetramillennial Deity', desc: '×15 ATK/HP/RCV · ×5 Soul gain, Relic Cores & Mythic Shards · ×2.5 Super Crit damage', fx: { stat: 15, soul: 5, cores: 5, shards: 5, scrit: 2.5 } },
    { r: 4250, name: 'Omniversal Empress', desc: '×20 Gold · ×6 Paragon XP & Stardust · ×3 Guild Marks', fx: { gold: 20, para: 6, dust: 6, guild: 3 } },
    { r: 4500, name: 'Primordial Siren Queen', desc: '×20 ATK/HP/RCV · +500 heroine level cap · ×3 Gear & Temper stats', fx: { stat: 20, cap: 500, gear: 3, tempS: 3 } },
    { r: 5000, name: 'Absolute Omega', desc: '×50 ATK/HP/RCV & Gold · ×10 Soul gain, Stardust, Relic Cores, Paragon XP & Mythic Shards · +1000 level cap · ×5 Mode & Offline · ×3 Super Crit', fx: { stat: 50, gold: 50, soul: 10, cap: 1000, dust: 10, cores: 10, para: 10, shards: 10, mode: 5, off: 5, scrit: 3 } }
  ];
  var MS_MUL = ['stat', 'gold', 'soul', 'xp', 'ess', 'mode', 'off', 'dust', 'para', 'cores', 'shards', 'guild', 'gear', 'skill', 'tempS', 'scrit'], MS_ADD = ['cap', 'sk', 'crit', 'tempG', 'tempD'], msCache = {};
  function msAgg(r) {
    r = Math.max(0, r | 0); if (msCache[r]) return msCache[r];
    var o = { floors: [], n: 0 }; MS_MUL.forEach(function (k) { o[k] = 1; }); MS_ADD.forEach(function (k) { o[k] = 0; });
    MILESTONES.forEach(function (m) { if (r < m.r) return; o.n++; var f = m.fx; MS_MUL.forEach(function (k) { if (f[k]) o[k] *= f[k]; }); MS_ADD.forEach(function (k) { if (f[k]) o[k] += f[k]; }); if (f.floor) o.floors.push(f.floor); });
    return (msCache[r] = o);
  }
  function MSX(k) { return msAgg(RB())[k]; }
  function peakFloorOf(o) { return o ? Math.max(o.peakFloor | 0, o.highest | 0) : 0; }
  // where a Rebirth restarts (r = rebirth count AFTER the rebirth). Floors past 25 need that floor reached at least once (peakFloor)
  function startAfterRebirth(r, o) {
    var pk = peakFloorOf(o || S), best = 0;
    msAgg(r).floors.forEach(function (f) { if (f <= 25 || pk >= f - 1) best = Math.max(best, f); });
    if (best >= 26) return { highest: best - 1, floor: best };
    if (best >= 25) return { highest: 25, floor: 25 };
    if (best >= 15) return { highest: 14, floor: 15 };
    if (best >= 10) return { highest: 9, floor: 10 };
    return { highest: 0, floor: 1 };
  }
  function msStat() { return MSX('stat'); }
  function msGold() { return MSX('gold'); }
  function statMultAt(ts, r) { return (1 + 0.05 * ts) * Math.pow(1.12, Math.min(r, 2500)) * msAgg(r).stat; } // v4.3.0: exponent capped at R2500 so R5000 saves can never overflow to Infinity
  function goldMultAt(ts, r) { return (1 + 0.08 * ts) * Math.pow(1.20, Math.min(r, 2500)) * msAgg(r).gold; }
  function soulMult() { return statMultAt(lifeSouls(), RB()); }
  function soulGoldMult() { return goldMultAt(lifeSouls(), RB()); }
  function pupOf(o, k) { return (o && o.pup && +o.pup[k]) || 0; }
  function upgOf(o, k) { return (o && o.upg && +o.upg[k]) || 0; }
  function capBonusOf(o) { return 10 * supOf(o, 'limitBreak') + 20 * supOf(o, 'limitBreak2') + msAgg(o ? o.rebirths : 0).cap + 5 * pupOf(o, 'capAsc') + 10 * pupOf(o, 'aCap2'); }
  function capBonus() { return capBonusOf(S); }
  function upgCapMult() { return 1 + 0.2 * SU('upgCap') + 0.2 * SU('upgCap2'); }
  function soulGainMultOf(o) { return Math.pow(1.18, supOf(o, 'soulHarv')) * msAgg(o ? o.rebirths : 0).soul * (1 + 0.1 * pupOf(o, 'soulPrism')) * (1 + 0.03 * upgOf(o, 'soulgold'))
    * Math.pow(1.08, supOf(o, 'soulCascade')) * (1 + 0.12 * pupOf(o, 'aSoul2')) * (1 + 0.02 * upgOf(o, 'abysssoul')) * (1 + 0.01 * pupOf(o, 'iSoul')) * (1 + 0.02 * supOf(o, 'infHarvest')) * (1 + (o && o === S ? XB('soul') : 0) / 100); }
  function soulGainMult() { return soulGainMultOf(S); }
  function soulsGainFor(s) {
    s = s || S; if (!s || (s.highest | 0) < 25) return 0;
    var base = (s.highest | 0) / 5 + Math.pow(Math.max(0, s.abyssBest | 0), 1.35) * 0.45;
    return Math.max(1, Math.floor(base * soulGainMultOf(s)));
  }
  // v4.2.0 endgame multipliers (Soul Shop × milestones × Prestige × gold upgrades)
  function paraMult() { return MSX('para') * (1 + 0.15 * SU('paraAmp')) * (1 + 0.12 * PU('paraTome')) * (1 + 0.03 * U('paragold')) * (1 + 0.2 * SU('paraOver2')) * (1 + 0.15 * PU('aPara2')) * (1 + 0.02 * PU('iPara')) * (1 + 0.05 * SU('infPara')); }
  function dustMult() { return MSX('dust') * (1 + 0.2 * SU('dustAmp')) * (1 + 0.15 * PU('dustPrism')) * (1 + 0.03 * U('dustgold')) * (1 + 0.25 * SU('supernova')) * (1 + 0.02 * PU('iDust')) * (1 + 0.05 * SU('infDust')) * (1 + XB('dust') / 100); }
  function coreMult() { return MSX('cores') * (1 + 0.15 * SU('coreAmp')) * (1 + 0.12 * PU('coreSmith')) * (1 + 0.2 * SU('coreOver')) * (1 + XB('cores') / 100); }
  function shardMult() { return MSX('shards') * (1 + 0.12 * SU('shardAmp')) * (1 + 0.1 * PU('shardLure')) * (1 + 0.15 * SU('mythConv2')); }
  function marksMult() { return MSX('guild') * (1 + 0.15 * SU('guildAmp')); }
  function guildXpMult() { return 1 + 0.15 * SU('guildAmp'); }
  function gainDust(n) { n = Math.max(0, Math.round(n * dustMult())); S.stars.dust += n; return n; }
  function gainCores(n) { n = Math.max(0, Math.round(n * coreMult())); S.relics.cores += n; return n; }
  function gainShards(n) { n = Math.max(0, Math.round(n * shardMult())); S.myth.shards += n; return n; }
  function gainMarks(n) { n = Math.max(0, Math.round(n * marksMult())); if (S.guild) S.guild.marks += n; return n; }
  function gearStatMult() { return MSX('gear') * (1 + 0.05 * PU('pGear')); }
  function temperPer() { return 0.08 * MSX('tempS') * (1 + 0.05 * SU('temperDisc')) * (1 + 0.04 * PU('temperArt')) * (1 + 0.05 * PU('aTemp2')); }
  function temperDisc(kind) { return Math.min(0.75, ((kind === 'gold' ? MSX('tempG') : MSX('tempD')) + 4 * SU('temperDisc') + 1.5 * U(kind === 'gold' ? 'tempgold' : 'tempdust')) / 100); }
  function critFlat() { return MSX('crit') + 2 * SU('critSoul') + PU('pCrit'); }
  function bossMult() { return (1 + 0.18 * SU('bossSlay')) * (1 + 0.1 * PU('bossBane')) * (1 + 0.04 * U('bossdmg')) * (1 + 0.03 * U('shred')) * (1 + 0.15 * PU('aSlay2')) * (1 + 0.02 * U('iBoss')) * (1 + XB('bossx') / 100); }
  // ---- v4.3.0 endgame helpers: every new upgrade, Soul upgrade, milestone and Paragon stat is read through one of these
  function superCritChance(h) { return Math.max(0, ((h && h.crit) || 0) - 1) + 0.01 * PU('aScrit') + 0.01 * SU('superCrit'); } // crit past 100% spills into Super Crit
  function superCritX() { return 2 * (1 + 0.1 * U('scrit')) * (1 + 0.15 * SU('superCrit')) * (1 + 0.05 * PU('pCrit')) * (1 + XB('scritd') / 100) * MSX('scrit'); }
  function elemMastMult(el) { return 1 + 0.04 * U('m' + el); }
  function dualMult() { return (1 + 0.05 * U('dualres')) * (1 + 0.08 * PU('aDual')) * (1 + 0.15 * SU('dualSov')); }
  function modeDmgMult(mode) {
    if (mode === 'abyss') return (1 + 0.05 * U('abyssdmg')) * (1 + 0.15 * SU('abyssSlay'));
    if (mode === 'tower') return 1 + 0.05 * U('towerdmg');
    if (mode === 'raid' || mode === 'graid') return (1 + 0.05 * U('raiddmg')) * (mode === 'graid' ? 1 + 0.2 * SU('titanSlay') : 1);
    if (mode === 'wb' || mode === 'titan') return (1 + 0.05 * U('wbdmg')) * (mode === 'titan' ? 1 + 0.2 * SU('titanSlay') : 1);
    if (mode === 'gaunt') return (1 + 0.05 * U('gauntdmg')) * (1 + 0.15 * SU('gauntCrush'));
    return 1;
  }
  function openMult() { return B && B.turn === 0 ? (1 + 0.1 * U('burst')) * (1 + 0.2 * SU('openVolley')) : 1; }
  function execMult(t) { return t && t.max && t.hp < t.max * 0.35 ? 1 + 0.05 * U('execute') : 1; }
  function dmgTakenMult() { return Math.max(0.4, 1 - 0.01 * U('guard') - 0.02 * SU('shieldWall')); }
  function comboFloor() { return 0.2 * U('combofloor'); }
  function skillEchoChance() { return Math.min(0.5, 0.02 * SU('skillEcho')); }
  function lifestealPct() { return 0.005 * SU('lifesteal'); }
  function craftDisc() { return Math.min(0.5, 0.02 * U('craftdisc')); }
  function salvMult() { return (1 + 0.05 * U('salvyield')) * (1 + 0.15 * SU('salvAlch')); }
  function setChanceBonus() { return 0.02 * U('setluck') + 0.01 * PU('pLuck') + 0.03 * SU('setForge'); }
  function craftLuck() { return 0.1 * SU('craftSurge'); }
  function seasonXpMult() { return (1 + 0.05 * U('seasonxp')) * (1 + 0.1 * SU('seasonAcc')); }
  function gearCap() { return 250 + 25 * SU('bagCap'); }
  function temperMax() { return 15 + SU('temperCap'); }
  function relicMax() { return 40 + 6 * SU('relicCap'); }
  function starDisc() { return Math.min(0.6, 0.03 * SU('starMastery') + 0.03 * PU('aStar')); }
  function relicDisc() { return Math.min(0.45, 0.03 * PU('aRelic')); }
  function exchDisc() { return Math.min(0.3, 0.02 * PU('aExch')); }
  function constellMult() { return 1 + 0.05 * SU('constellRes'); }
  function relicResMult() { return 1 + 0.02 * SU('infRelic'); }
  function momentumMult() { return 1 + 0.1 * PU('aMomentum'); }
  function prestigeStartGold(r) { var l = PU('pStart'); return l > 0 ? Math.round(2500 * l * Math.pow(1.25, Math.min(1200, Math.max(0, (r | 0) - 1)))) : 0; }
  function guildDonMult() { return 1 + 0.1 * U('guilddon'); }
  function expDoubleChance() { return Math.min(0.5, 0.025 * U('expdbl')); }
  // Soul Exchange "Time Warp": the same income an offline stretch of secs would give (gold, XP, Essence, Stardust)
  function timeWarp(secs) {
    var g = idleRate() * secs * (1 + 0.1 * U('offrate')) * (1 + 0.25 * PU('dilate')) * offlineAscMult(); S.gold += g;
    var cleared = ATTR.filter(function (el, i) { return S.highest >= i * 5 + 1; }); if (!cleared.length) cleared = ['fire'];
    var matTotal = Math.floor(secs / 900) * (1 + Math.floor(S.highest / 5)), per = Math.max(1, Math.round(matTotal / cleared.length * essMult())), ess = 0;
    cleared.forEach(function (el) { S.mats[el] += per; ess += per; });
    var xp = Math.round(16 * Math.pow(1.14, Math.max(1, Math.min(S.highest | 0, 60)) - 1) * secs / 20); grantXp(xp);
    var dust = gainDust(Math.round(secs / 60 * (1 + Math.floor((S.highest | 0) / 12))));
    return { gold: g, ess: ess, xp: xp, dust: dust };
  }
  function elemAmpMult() { return 1 + 0.12 * SU('elemAmp'); }
  function orbAmpMult() { return 1 + 0.10 * SU('orbAmp'); }
  function dropMult() { return (1 + 0.15 * SU('lootAmp')) * (1 + 0.02 * U('loot')) * (1 + 0.05 * PU('pLuck')); }
  function lootLuck() { return 0.05 * SU('lootAmp') + 0.03 * U('gearluck'); }
  function xpGainMult() { return (1 + XB('xp') / 100) * (1 + 0.15 * SU('astralMint')) * MSX('xp') * (1 + 0.15 * PU('pGold')) * (1 + 0.15 * SU('rebMomentum')); }
  function essMult() { return (1 + XB('ess') / 100) * (1 + 0.15 * SU('astralMint')) * MSX('ess') * (1 + 0.04 * U('essgold')) * (1 + 0.05 * U('essmag')) * (1 + 0.2 * SU('prismFlood')); }
  function bondMult() { return essMult() * (1 + 0.05 * U('bondcharm')); }
  function chronMult() { return (1 + 0.2 * SU('chronicle')) * MSX('mode'); }
  function offlineAscMult() { return MSX('off') * (1 + 0.25 * SU('offAmp')) * (1 + 0.1 * U('offboost')) * (1 + 0.15 * PU('pOff')) * (1 + 0.1 * PU('aOff2')); }
  function comboAmpMult() { return Math.pow(1.10, SU('comboAmp')); }
  function comboX() { return comboAmpMult() * (1 + XB('combo') / 100); }
  function critX() { return 1.5 * comboAmpMult() * (1 + XB('critd') / 100) * (1 + 0.15 * SU('critSoul')) * (1 + 0.05 * U('critdmg')) * (1 + 0.01 * U('iCritd')); }
  var skillAwk = 1; // v4.4.0: an awakened heroine's active skill hits/heals 25% harder
  function skillPowMult() { return skillAwk * (1 + 0.15 * SU('skillRes')) * (1 + XB('skill') / 100) * MSX('skill') * (1 + 0.05 * U('skillpow')) * (1 + 0.08 * PU('pSkill')) * (1 + 0.02 * U('iSkill')); }
  function skillStartBonus() { return SU('skillRes') + MSX('sk'); }
  function leadAmpMult() { return 1 + 0.08 * SU('leadAmp') + XB('lead') / 100; }
  function gearAscMult() { return 1 + 0.12 * SU('gearAscend'); }
  function U(k) { return (S && S.upg && S.upg[k]) || 0; }
  function PU(k) { return (S && S.pup && S.pup[k]) || 0; }
  function gemMult() { return (1 + XB('gem') / 100) * (1 + 0.03 * U('gem')) * (1 + 0.15 * SU('astralMint')) * (1 + 0.04 * U('gemvein')) * (1 + 0.12 * SU('gemSynth')); }
  function modeMult(kind) {
    var u = kind === 'ev' ? 0.04 * U('evcur') : kind === 'raid' ? 0.04 * U('raidsig') : kind === 'wb' ? 0.04 * U('wbmed') : kind === 'tower' ? 0.05 * U('towerrw') : kind === 'gaunt' ? 0.04 * U('gauntdmg') : kind === 'arena' ? 0.06 * U('arenarw') : kind === 'gdgn' ? 0.05 * U('guildloot') : 0;
    return (1 + u) * (1 + 0.1 * PU('archive')) * chronMult() * (1 + XB('mode') / 100);
  }
  function goldMult() { return (1 + 0.25 * S.upg.gold) * soulGoldMult() * (1 + 0.5 * PU('hearth')) * (1 + XB('gold') / 100) * Math.pow(1.1, U('goldx')) * (1 + 0.15 * PU('pGold')) * (1 + 0.03 * U('iGold')) * (1 + 0.1 * SU('infFortune')) * (1 + 0.15 * SU('rebMomentum')); }
  function idleRate() { return (0.3 + S.highest * 0.4 + S.abyssBest * 0.6) * (1 + 0.5 * S.upg.idle) * (1 + XB('idle') / 100) * goldMult(); }
  function bondNeed(r) { return 3 + r * 2; }
  function gearById(gid) { for (var i = 0; i < S.gear.length; i++) if (S.gear[i].id === gid) return S.gear[i]; return null; }
  function awList(id, e) { var h = HERO[id]; e = e || S.roster[id]; return h.aw.slice(0, Math.min(h.aw.length, 1 + (e.aw || 0))); }
  function awCount(list, k) { var n = 0; list.forEach(function (x) { if (x === k) n++; }); return n; }
  function gearBonus(e) {
    var b = { atk: 0, hp: 0, rcv: 0, crit: 0 };
    if (!e.eq) return b;
    var sets = {};
    for (var s in e.eq) { var g = gearById(e.eq[s]); if (!g) continue; var gm = (1 + temperPer() * (g.plus || 0)) * gearStatMult(); b[g.stat] += g.main * gm; if (g.sub) b[g.sub.k] += g.sub.v * gm; b.crit += g.crit || 0; if (g.set) sets[g.set] = (sets[g.set] || 0) + 1; }
    if (D.SETS) for (var k in sets) { var sd = D.SETS[k]; if (sd) sd.bonus.forEach(function (bn) { if (sets[k] >= bn.n) for (var st in bn.s) b[st] += bn.s[st]; }); }
    return b;
  }
  // v4: every long-term system (guild tech, paragon, constellations, relics) reports percentages here through Core.bonuses
  var bonusFns = [], xbCache = null, winHooks = [], trackers = [];
  function XB(k) {
    if (!S) return 0;
    if (!xbCache) { xbCache = {}; bonusFns.forEach(function (f) { try { var o = f(S) || {}; for (var q in o) xbCache[q] = (xbCache[q] || 0) + (+o[q] || 0); } catch (e) { console.warn('bonus', e); } }); }
    return xbCache[k] || 0;
  }
  function masteryNeed(l) { return 4 + l * 2; }
  function masteryLvl(e) { var x = (e && e.mst) || 0, l = 0; while (l < 50 && x >= masteryNeed(l)) { x -= masteryNeed(l); l++; } return { l: l, x: x, need: masteryNeed(l) }; }
  function statsFor(id, e) {
    var d = hv(id, e);
    var lm = 1 + 0.1 * (e.lvl - 1), am = 1 + (0.15 + 0.02 * SU('awakenAmp')) * (e.aw || 0), em = Math.pow(1.25, (e.stars || d.rarity) - d.rarity), bm = 1 + 0.02 * ((e.bond || 1) - 1);
    var g = gearBonus(e), m = lm * am * em * bm * soulMult() * (1 + 0.1 * PU('forge')) * (1 + 0.01 * masteryLvl(e).l) * (1 + 0.05 * SU('infMight')) * (d.awakened ? 1.35 : 1); // v4.4.0 Mythic Awakening ×1.35 all stats
    return {
      hp: Math.round(d.hp * m * (1 + g.hp / 100) * (1 + 0.1 * S.upg.hp) * (1 + XB('hp') / 100) * (1 + 0.1 * PU('pHp')) * (1 + 0.02 * U('iHp'))),
      atk: Math.round(d.atk * m * (1 + g.atk / 100) * (1 + 0.05 * U('atk')) * (1 + XB('atk') / 100) * (1 + 0.1 * PU('pAtk')) * (1 + 0.02 * U('iAtk'))),
      rcv: Math.round(d.rcv * m * (1 + g.rcv / 100) * (1 + 0.08 * U('rcv')) * (1 + XB('rcv') / 100) * (1 + 0.1 * PU('pRcv')) * (1 + 0.02 * U('iRcv'))),
      crit: 0.08 + g.crit / 100 + 0.01 * U('crit') + XB('crit') / 100 + critFlat() / 100
    };
  }
  function heroStats(id) { return statsFor(id, S.roster[id]); }
  function power(id) { var s = heroStats(id); return Math.round(s.atk * 3 + s.hp / 2 + s.rcv * 4); }
  // leader skill with evolution boost
  function leadOf(id, e) {
    var d = hv(id, e), L = d.lead, up = (1 + 0.15 * (((e && e.stars) || d.rarity) - d.rarity)) * leadAmpMult() * (d.awakened ? 1.2 : 1); // v4.4.0: awakened leaders +20% skill scaling
    function b(v) { return v ? 1 + (v - 1) * up : 1; }
    return { name: L.name, el: L.el, el2: L.el2 || null, atk: b(L.atk), hp: b(L.hp), rcv: b(L.rcv), combo: L.combo ? [L.combo[0], b(L.combo[1])] : null, rainbow: L.rainbow ? [L.rainbow[0], b(L.rainbow[1])] : null, time: (L.time || 0) * up, sky: L.sky || null, skyfx: L.skyfx || null, cut: L.cut || 0 };
  }
  function leadDesc(id, e) {
    var L = leadOf(id, e), parts = [], who = L.el ? D.EL[L.el].name + (L.el2 ? ' & ' + D.EL[L.el2].name : '') : 'All';
    var st = [];
    if (L.atk > 1) st.push('ATK ×' + L.atk.toFixed(2).replace(/\.?0+$/, ''));
    if (L.hp > 1) st.push('HP ×' + L.hp.toFixed(2).replace(/\.?0+$/, ''));
    if (L.rcv > 1) st.push('RCV ×' + L.rcv.toFixed(2).replace(/\.?0+$/, ''));
    if (st.length) parts.push(who + ' ' + st.join(', '));
    if (L.combo) parts.push('ATK ×' + L.combo[1].toFixed(2).replace(/\.?0+$/, '') + ' at ' + L.combo[0] + '+ combos');
    if (L.rainbow) parts.push('ATK ×' + L.rainbow[1].toFixed(2).replace(/\.?0+$/, '') + ' when ' + L.rainbow[0] + '+ colors are matched');
    if (L.time) parts.push('+' + L.time.toFixed(1) + 's move time');
    if (L.sky) parts.push('Skyfall +' + L.sky.pct + '% ' + L.sky.el.map(function (e) { return D.EL[e].name; }).join('/') + ' orbs (always)');
    if (L.skyfx) parts.push('+' + L.skyfx.pct + '% ' + OB.DEF[L.skyfx.fx].name + ' orb skyfall');
    if (L.cut) parts.push('Enemy Jammer/Poison orbs -' + L.cut + '%');
    return parts.join('; ') + '.';
  }
  function elemMult(a, d) {
    if (BEATS[a] === d) return 2;
    if (BEATS[d] === a && a !== 'light' && a !== 'dark') return 0.5;
    return 1;
  }

  // ---------------------------------------------------------------- helpers (friend leaders)
  var FRIEND_NAMES = ['Yuki_P', 'RaidMommy', 'ComboKing', 'Sakuya77', 'OrbWhisperer', 'NekoTamer', 'SkyfallSam', 'Hoshi', 'LilithSimp', 'TPA_Tanaka', 'KitsuneFan', 'Valkyr'];
  function helpers() {
    var seed = Math.floor(Date.now() / 3600000), out = [], used = {};
    var pool = D.HEROES.filter(function (h) { return h.rarity >= 4 && (!h.mythic || S.highest >= 20); });
    var s = seed;
    function r(n) { s = (s * 9301 + 49297) % 233280; return Math.floor(s / 233280 * n); }
    for (var i = 0; i < 3; i++) {
      var h; do { h = pool[r(pool.length)]; } while (used[h.id] && Object.keys(used).length < pool.length);
      used[h.id] = 1;
      var st = h.mythic ? 6 : Math.min(6, h.rarity + (S.highest >= 15 ? 1 : 0));
      var lvl = Math.min(CAP[st], 5 + S.highest * 3 + S.abyssBest * 2);
      out.push({ id: h.id, owner: FRIEND_NAMES[(seed + i * 5) % FRIEND_NAMES.length], e: { lvl: lvl, aw: 2 + r(3), stars: st, bond: 1, eq: {} } });
    }
    return out;
  }
  function curHelper() { if (S.helper < 0) return null; return helpers()[S.helper] || null; }

  // ================================================================ board
  var canvas = $('#board'), ctx = canvas.getContext('2d');
  var cell = 60, dpr = 1;
  var grid = [], fall = [], fv = [], clearing = {};
  var dragPath = [];
  var firstPass = 0;
  var held = null, dragging = false, pointer = { x: 0, y: 0 }, moveStart = 0, moved = false;
  var phase = 'idle';
  var flash = {};
  var fxg = [], bt = [], turnFx = null;   // effect-orb ids per cell (0 = none), buff-tint timestamps

  // ---------------------------------------------------------------- orb spawning, skyfall buffs and effect orbs (v2.2)
  function modePool() { var m = B && !B.over && MODES[B.mode]; if (m && m.orbPool) { var pl = m.orbPool(B); if (pl && pl.length) return pl; } return [0, 1, 2, 3, 4, 5]; }
  function skyAmp() { return 0.02 * U('skyamp'); }
  function jpCut() { if (!B || B.over) return 0; var p = B.pass ? B.pass.cut : 0; (B.sky || []).forEach(function (b) { if (b.kind === 'cut' && b.what === 'jp') p += b.pct / 100; }); return Math.min(0.75, p); }
  function healCut() { if (!B || B.over) return 0; var p = 0; (B.sky || []).forEach(function (b) { if (b.kind === 'cut' && b.what === 'heal') p += b.pct / 100; }); return Math.min(0.9, p); }
  function skyWeights(pool) {
    var w = {}, tot = 0, t;
    if (!B || B.over) return { w: w, tot: 0 };
    var amp = skyAmp();
    function add(el, p) { var ti = E.indexOf(el); if (ti < 0 || ti > 5 || pool.indexOf(ti) < 0 || p <= 0) return; w[ti] = (w[ti] || 0) + p; }
    if (B.pass) for (var el in B.pass.sky) add(el, B.pass.sky[el] + amp);
    (B.sky || []).forEach(function (b) { if (b.kind === 'sky') b.el.forEach(function (e) { add(e, b.pct / 100 + amp); }); });
    for (t in w) tot += w[t];
    if (tot > FXK.skyCap) { for (t in w) w[t] *= FXK.skyCap / tot; tot = FXK.skyCap; }
    return { w: w, tot: tot };
  }
  function randOrb(skyfall) {
    var pool = modePool(), t;
    if (skyfall && B && !B.over) {
      var sw = skyWeights(pool);
      if (sw.tot > 0 && Math.random() < sw.tot) {
        var rr = Math.random() * sw.tot, acc = 0;
        for (var k in sw.w) { acc += sw.w[k]; if (rr < acc) return +k; }
      }
      t = pool[rnd(pool.length)];
      var hc = healCut(), jc = jpCut();
      if (t === 5 && hc > 0 && Math.random() < hc) { var np = pool.filter(function (x) { return x !== 5; }); if (np.length) t = np[rnd(np.length)]; }
      if ((t === JAM || t === POI) && jc > 0 && Math.random() < jc) { var np2 = pool.filter(function (x) { return x !== JAM && x !== POI; }); if (np2.length) t = np2[rnd(np2.length)]; }
      return t;
    }
    return pool[rnd(pool.length)];
  }
  function fxChance(t) {
    var m = {};
    if (!B || B.over || t > 5) return m;
    function add(k, p) { if (p > 0) m[k] = (m[k] || 0) + p; }
    if (B.pass) for (var k in B.pass.skyfx) add(k, B.pass.skyfx[k]);
    (B.sky || []).forEach(function (b) { if (b.kind === 'skyfx' && (!b.el || b.el.indexOf(E[t]) >= 0)) add(b.fx, b.pct / 100); });
    return m;
  }
  function rollFx(t) {
    var m = fxChance(t), tot = 0, k;
    for (k in m) tot += m[k];
    if (tot <= 0) return 0;
    if (tot > 0.7) for (k in m) m[k] *= 0.7 / tot;
    var r = Math.random(), acc = 0;
    for (k in m) { acc += m[k]; if (r < acc) return k === 'spkr' && Math.random() < 0.5 ? FXID.spkc : FXID[k]; }
    return 0;
  }
  function newBoard(types, keep) {
    var locks = [];
    if (keep) for (var r0 = 0; r0 < ROWS; r0++) for (var c0 = 0; c0 < COLS; c0++) if (fxg[r0] && grid[r0] && grid[r0][c0] != null && fxg[r0][c0] === 2) locks.push([r0, c0, grid[r0][c0]]);
    for (var tries = 0; tries < 200; tries++) {
      for (var r = 0; r < ROWS; r++) {
        grid[r] = []; fall[r] = []; fv[r] = []; fxg[r] = []; bt[r] = [];
        for (var c = 0; c < COLS; c++) {
          grid[r][c] = types ? E.indexOf(types[rnd(types.length)]) : randOrb();
          fall[r][c] = 0; fv[r][c] = 0; fxg[r][c] = 0; bt[r][c] = 0;
        }
      }
      locks.forEach(function (L) { grid[L[0]][L[1]] = L[2]; fxg[L[0]][L[1]] = 2; });
      if (types || findMatches().length === 0) return;
    }
  }
  function findMatches() {
    var m = [], gt = [], r, c, t, hasWild = false;
    for (r = 0; r < ROWS; r++) { m[r] = []; gt[r] = []; for (c = 0; c < COLS; c++) { m[r][c] = false; gt[r][c] = -1; if (grid[r][c] === WILD) hasWild = true; } }
    if (!hasWild) {
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS - 2; c++) {
        t = grid[r][c];
        if (t != null && t === grid[r][c + 1] && t === grid[r][c + 2]) { m[r][c] = m[r][c + 1] = m[r][c + 2] = true; gt[r][c] = gt[r][c + 1] = gt[r][c + 2] = t; }
      }
      for (c = 0; c < COLS; c++) for (r = 0; r < ROWS - 2; r++) {
        t = grid[r][c];
        if (t != null && t === grid[r + 1][c] && t === grid[r + 2][c]) { m[r][c] = m[r + 1][c] = m[r + 2][c] = true; gt[r][c] = gt[r + 1][c] = gt[r + 2][c] = t; }
      }
    } else {
      // Prism (wild) orbs join any element's run, but a run needs at least one real orb of that element
      var okW = function (rr, cc, tt) { var v = grid[rr][cc]; return v === tt || (v === WILD && (gt[rr][cc] === -1 || gt[rr][cc] === tt)); };
      for (t = 0; t < 6; t++) {
        var s, real, q;
        for (r = 0; r < ROWS; r++) {
          c = 0;
          while (c < COLS) {
            if (!okW(r, c, t)) { c++; continue; }
            s = c; real = 0;
            while (c < COLS && okW(r, c, t)) { if (grid[r][c] === t) real++; c++; }
            if (c - s >= 3 && real >= 1) for (q = s; q < c; q++) { m[r][q] = true; gt[r][q] = t; }
          }
        }
        for (c = 0; c < COLS; c++) {
          r = 0;
          while (r < ROWS) {
            if (!okW(r, c, t)) { r++; continue; }
            s = r; real = 0;
            while (r < ROWS && okW(r, c, t)) { if (grid[r][c] === t) real++; r++; }
            if (r - s >= 3 && real >= 1) for (q = s; q < r; q++) { m[q][c] = true; gt[q][c] = t; }
          }
        }
      }
    }
    var seen = {}, groups = [];
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      if (!m[r][c] || seen[r + ',' + c]) continue;
      var t3 = gt[r][c], stack = [[r, c]], cells = [];
      seen[r + ',' + c] = 1;
      while (stack.length) {
        var p = stack.pop(); cells.push(p);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nr = p[0] + d[0], nc = p[1] + d[1], k = nr + ',' + nc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && m[nr][nc] && !seen[k] && gt[nr][nc] === t3) { seen[k] = 1; stack.push([nr, nc]); }
        });
      }
      var rc = {}, rows = 0; cells.forEach(function (x) { rc[x[0]] = (rc[x[0]] || 0) + 1; });
      for (var rr in rc) if (rc[rr] === COLS) rows++;
      groups.push({ t: t3, cells: cells, rows: rows, pat: window.OSPather ? window.OSPather.shape(cells) : null });
    }
    groups.sort(function (a, b) { return Math.max.apply(null, b.cells.map(function (x) { return x[0]; })) - Math.max.apply(null, a.cells.map(function (x) { return x[0]; })); });
    return groups;
  }
  function gravity() {
    var now = performance.now(), sw = skyWeights(modePool());
    for (var c = 0; c < COLS; c++) {
      var wr = ROWS - 1, r;
      var isLocked = function (rr) { return grid[rr][c] != null && fxg[rr][c] === 2; };
      for (r = ROWS - 1; r >= 0; r--) {
        if (isLocked(r) || grid[r][c] == null) continue;
        while (wr >= 0 && isLocked(wr)) wr--;
        if (wr !== r) {
          grid[wr][c] = grid[r][c]; fxg[wr][c] = fxg[r][c]; bt[wr][c] = bt[r][c];
          grid[r][c] = null; fxg[r][c] = 0; bt[r][c] = 0;
          fall[wr][c] = (wr - r) * cell; fv[wr][c] = cell * 0.0015;
        }
        wr--;
      }
      var nulls = [];
      for (r = ROWS - 1; r >= 0; r--) if (grid[r][c] == null) nulls.push(r);
      var missing = nulls.length;
      nulls.forEach(function (r2, k) {
        var hk = window.__osFill, tt = hk ? hk(r2, c) : randOrb(true); grid[r2][c] = tt; fxg[r2][c] = hk ? 0 : rollFx(tt);
        bt[r2][c] = (tt <= 5 && sw.w[tt] > 0) ? now : 0;
        fall[r2][c] = missing * cell + 6 + k * 4; fv[r2][c] = cell * 0.0015;
      });
    }
  }

  function cellClient(r, c) {
    var b = canvas.getBoundingClientRect();
    return { x: b.left + (c + 0.5) * b.width / COLS, y: b.top + (r + 0.5) * b.height / ROWS };
  }
  var PAT_INFO = {
    line4: { m: 1.5, fx: 'Hits 2 enemies', short: '⚡4L' }, line5: { m: 1.75, fx: 'Mass attack', short: '➤5L' }, line6: { m: 2.25, fx: 'Mass attack', short: '═6R' },
    cross: { m: 2.5, fx: '25% DR shield', short: '✚Cross' }, lshape: { m: 2, fx: 'Barrier break', short: '⌐L' }, tshape: { m: 2, fx: 'Armor pierce', short: '⊤T' },
    box3x3: { m: 3, fx: 'Void pierce', short: '▦3×3' }, blob: { m: 2, fx: 'Mass attack', short: '✸7+' }
  };
  var turnPats = [];
  function chainM(k) { return k >= 2 ? 1 + 0.2 * (k - 1) : 1; }
  function renderPatStrip(fade) {
    var el = $('#patStrip'); if (!el) return;
    if (!turnPats.length) { el.innerHTML = ''; el.className = ''; return; }
    var k = turnPats.length;
    el.innerHTML = turnPats.map(function (p) { return '<span class="pchip" style="--c:' + D.EL[p.t].color + '">' + PAT_INFO[p.pat].short + '</span>'; }).join('') +
      (k >= 2 ? '<span class="pchip chain">CHAIN ×' + k + ' · ×' + chainM(k).toFixed(1) + '</span>' : '');
    el.className = 'on' + (fade ? ' fade' : '');
  }
  function newTF() { return { enh: {}, extra: 0, chg: 0, hb: 0, shd: 0, cln: 0, gld: 0, blast: {}, bombs: 0, gold: 0 }; }
  function fxPop(r, c, text, color) {
    var d = document.createElement('div'); d.className = 'fxpop'; d.textContent = text; d.style.color = color || '#fff';
    d.style.left = ((c + 0.5) / COLS * 100) + '%'; d.style.top = ((r + 0.5) / ROWS * 100) + '%';
    $('#comboLayer').appendChild(d); setTimeout(function () { d.remove(); }, 1100);
  }
  // cells destroyed by bomb / spark orbs among 'sources' (chains into other blasting orbs). Locked orbs are never blasted.
  function blastSet(sources, skip) {
    var out = [], seenB = {}, q = sources.slice(), guard = 0;
    sources.forEach(function (p) { seenB[p[0] + ',' + p[1]] = 1; });
    while (q.length && guard++ < 40) {
      var p = q.shift(), f = fxg[p[0]][p[1]], area = [], rr, cc;
      if (f === 3) { for (rr = p[0] - 1; rr <= p[0] + 1; rr++) for (cc = p[1] - 1; cc <= p[1] + 1; cc++) area.push([rr, cc]); }
      else if (f === 4) { for (cc = 0; cc < COLS; cc++) area.push([p[0], cc]); }
      else if (f === 5) { for (rr = 0; rr < ROWS; rr++) area.push([rr, p[1]]); }
      area.forEach(function (a) {
        if (a[0] < 0 || a[0] >= ROWS || a[1] < 0 || a[1] >= COLS) return;
        var k = a[0] + ',' + a[1]; if (seenB[k] || skip[k]) return;
        if (grid[a[0]][a[1]] == null || fxg[a[0]][a[1]] === 2) return;
        seenB[k] = 1; out.push(a);
        var fa = fxg[a[0]][a[1]]; if (fa === 3 || fa === 4 || fa === 5) q.push(a);
      });
    }
    return out;
  }
  async function resolveBoard() {
    var combos = [];
    turnPats = []; renderPatStrip();
    turnFx = newTF();
    var TF = turnFx;
    for (var guard = 0; guard < 40; guard++) {
      var groups = findMatches();
      if (guard === 0) firstPass = groups.length;
      if (!groups.length) break;
      var passCells = {};
      groups.forEach(function (g0) { g0.cells.forEach(function (p) { passCells[p[0] + ',' + p[1]] = 1; }); });
      for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        var gs = { enh: 0, cmb: 0, chg: 0, hb: 0, shd: 0, cln: 0, gld: 0, wild: 0 }, srcB = [], fxCells = [];
        g.cells.forEach(function (p) {
          var f = fxg[p[0]][p[1]];
          if (grid[p[0]][p[1]] === WILD) { gs.wild++; fxCells.push([p, 'wild']); }
          if (f) {
            fxCells.push([p, OB.KEYS[f]]);
            if (f === 1) gs.enh++; else if (f === 6) gs.cmb++; else if (f === 7) gs.chg++; else if (f === 8) gs.hb++; else if (f === 9) gs.shd++; else if (f === 10) gs.cln++; else if (f === 11) gs.gld++;
            else if (f === 3 || f === 4 || f === 5) srcB.push(p);
          }
        });
        combos.push({ t: E[g.t], n: g.cells.length, nw: g.cells.length - gs.wild, wild: gs.wild, rows: g.rows, pat: g.pat, fx: gs });
        if (gs.enh) TF.enh[E[g.t]] = (TF.enh[E[g.t]] || 0) + gs.enh;
        if (gs.cmb && TF.extra < FXK.cmbMax) TF.extra++;
        TF.chg += gs.chg; TF.hb += gs.hb; TF.shd += gs.shd;
        var now = performance.now();
        g.cells.forEach(function (p) { clearing[p[0] + ',' + p[1]] = now; });
        var cx = 0, cy = 0;
        g.cells.forEach(function (p) { cx += p[1]; cy += p[0]; });
        var shownCombo = combos.length + Math.min(FXK.cmbMax, TF.extra);
        comboPop((cx / g.cells.length + 0.5) * cell, (cy / g.cells.length + 0.5) * cell, shownCombo);
        sfx('combo', shownCombo);
        ST('combo', shownCombo, 1 + (0.25 + 0.01 * U('combo')) * Math.max(0, shownCombo - 1));
        liveTally(combos, TF, shownCombo);
        if (navigator.vibrate && S.opts.haptics !== false && !document.hidden && !autoWas) { try { navigator.vibrate(Math.min(28, 8 + shownCombo * 2)); } catch (e) { } }
        var elName = E[g.t], bR = canvas.getBoundingClientRect(), cw = bR.width / COLS;
        var cpts = g.cells.map(function (p) { return cellClient(p[0], p[1]); });
        var ctr = FX.detonate(cpts, elName, cw);
        if (g.pat) {
          FX.pattern(g.pat, cpts, elName, cw, ctr);
          var prevP = turnPats[turnPats.length - 1];
          turnPats.push({ pat: g.pat, t: elName, x: ctr.x, y: ctr.y });
          var info = PAT_INFO[g.pat];
          FX.callout(ctr.x, ctr.y, g.pat, elName, info.fx);
          sfx('pattern', g.pat);
          if (prevP) { FX.tether(prevP, ctr, elName, turnPats.length); ST('chain', turnPats.length, chainM(turnPats.length)); sfx('chain', turnPats.length); }
          renderPatStrip();
        }
        if (g.rows && g.pat !== 'line6') { var rc = {}; g.cells.forEach(function (p) { rc[p[0]] = (rc[p[0]] || 0) + 1; }); for (var rk in rc) if (rc[rk] === COLS) FX.rowSweep(cellClient(+rk, 0).y, bR.left, bR.right, elName, cw); }
        if (B) {
          if (elName === 'heal') FX.wisp(ctr, $('#hpbar'), 'heal', 60);
          else B.team.forEach(function (h, k) { if (h && (h.el === elName || h.el2 === elName)) FX.wisp(ctr, document.querySelector('#teamRow .tslot[data-i="' + k + '"]'), elName, 40 + k * 50); });
        }
        // ---- effect orbs cleared in this match
        fxCells.forEach(function (x) { OB.vfxClear(x[1], cellClient(x[0][0], x[0][1]), cw, elName); });
        if (gs.cmb) fxPop(Math.round(cy / g.cells.length), Math.round(cx / g.cells.length), '+1 COMBO', '#59f0d0');
        if (B && gs.hb) FX.wisp(ctr, $('#hpbar'), 'heal', 90);
        if (B && gs.chg) B.team.forEach(function (h, k) { if (h) FX.wisp(ctr, document.querySelector('#teamRow .tslot[data-i="' + k + '"]'), 'dark', 60 + k * 40); });
        if (B && gs.cln) {
          var want = Math.min(FXK.clnMax - TF.cln, FXK.clnN * gs.cln), done = 0;
          for (var cr = 0; cr < ROWS && done < want; cr++) for (var cc2 = 0; cc2 < COLS && done < want; cc2++) {
            if ((grid[cr][cc2] === JAM || grid[cr][cc2] === POI) && !passCells[cr + ',' + cc2]) {
              grid[cr][cc2] = g.t; fxg[cr][cc2] = 0; flash[cr + ',' + cc2] = now; done++;
              var qq = cellClient(cr, cc2); FX.burst(qq.x, qq.y, ['#e9fff7', '#ffffff', '#7ff0cf'], 12, { speed: 3.5, star: true, layer: 'board' }); FX.ring(qq.x, qq.y, '#e9fff7', cw * 0.2, cw * 1.2, 0.45, 3, 'board');
            }
          }
          TF.cln += done; if (done) fxPop(Math.round(cy / g.cells.length), Math.round(cx / g.cells.length), 'CLEANSED ' + done, '#e9fff7');
        }
        if (B && gs.gld) {
          var gg = Math.round(14 * Math.pow(1.16, B.f - 1) * goldMult() * FXK.gldGold) * gs.gld, gx = Math.round(16 * Math.pow(1.14, B.f - 1) * FXK.gldXp) * gs.gld;
          S.gold += gg; B.gold += gg; B.xp += gx; TF.gold += gg; renderTop();
          fxPop(Math.round(cy / g.cells.length), Math.round(cx / g.cells.length), '+' + fmt(gg) + ' ●', '#ffd23e');
        }
        var extraCells = srcB.length ? blastSet(srcB, passCells) : [];
        if (srcB.length) {
          TF.bombs += srcB.length;
          srcB.forEach(function (p) {
            var f = fxg[p[0]][p[1]], sc = cellClient(p[0], p[1]);
            if (f === 4) FX.rowSweep(sc.y, bR.left, bR.right, 'light', cw);
            else if (f === 5) { for (var rr2 = 0; rr2 < ROWS; rr2++) (function (rr3) { setTimeout(function () { var q = cellClient(rr3, p[1]); FX.sparks(q.x, q.y, ['#7fe9ff', '#ffffff'], 8, 380, 'board', { g: 0 }); FX.ring(q.x, q.y, '#7fe9ff', cw * 0.2, cw * 0.9, 0.3, 3, 'board'); }, Math.abs(rr3 - p[0]) * 45); })(rr2); }
            else if (f === 3) FX.nova(sc.x, sc.y, 'fire', cw * 1.7);
          });
          extraCells.forEach(function (p) {
            var t0 = grid[p[0]][p[1]], q = cellClient(p[0], p[1]), col = D.EL[E[t0]] ? D.EL[E[t0]].color : '#ffffff';
            clearing[p[0] + ',' + p[1]] = now;
            if (t0 <= 4) TF.blast[E[t0]] = (TF.blast[E[t0]] || 0) + 1;
            setTimeout(function () { FX.burst(q.x, q.y, [col, '#ffffff'], 8, { speed: 3, layer: 'board' }); }, 60);
          });
          if (extraCells.length) fxPop(Math.round(cy / g.cells.length), Math.round(cx / g.cells.length), 'BLAST ×' + extraCells.length, '#ff9a4a');
        }
        FX.fever(combos.length);
        await sleep(170);
        g.cells.forEach(function (p) { grid[p[0]][p[1]] = null; fxg[p[0]][p[1]] = 0; bt[p[0]][p[1]] = 0; delete clearing[p[0] + ',' + p[1]]; });
        extraCells.forEach(function (p) { grid[p[0]][p[1]] = null; fxg[p[0]][p[1]] = 0; bt[p[0]][p[1]] = 0; delete clearing[p[0] + ',' + p[1]]; });
        S.stats.orbs += g.cells.length + extraCells.length;
      }
      gravity();
      await sleep(360);
    }
    return combos;
  }
  // v3: running per-heroine damage totals while the board resolves (leader and chain multipliers land at the end, as in the damage step)
  function liveTally(combos, TF, n) {
    if (!B || B.over || !window.OSStage) return;
    var cm = (1 + (0.25 + 0.01 * U('combo')) * Math.max(0, n - 1 + (n > 0 ? comboFloor() : 0))) * comboX();
    var out = B.team.map(function (h) {
      if (!h) return 0;
      return one(h, h.el, 1) + (h.el2 ? one(h, h.el2, h.sub) : 0);
    });
    function one(h, ael, w) {
      var base = 0, cross = 0;
      combos.forEach(function (c) { if (c.t !== ael) return; var bv = 1 + 0.25 * (c.n - 3); if (c.pat) { if (c.pat === 'cross') cross++; else bv *= PAT_INFO[c.pat].m; } if (c.n === 4) bv *= Math.pow(1.5, h.tpa); base += bv; });
      base += (TF.blast[ael] || 0) * FXK.blast;
      return base ? h.atk * w * base * Math.pow(2.5, cross) * cm * (1 + Math.min(FXK.enhCap, enhPer() * (TF.enh[ael] || 0))) : 0;
    }
    ST('tally', out);
  }
  function comboPop(x, y, n) {
    var d = document.createElement('div');
    d.className = 'combo c' + Math.min(10, n);
    d.style.left = (x / (cell * COLS) * 100) + '%';
    d.style.top = (y / (cell * ROWS) * 100) + '%';
    d.style.setProperty('--s', (1 + Math.min(n, 12) * 0.07).toFixed(2));
    d.innerHTML = '<b>' + n + '</b>';
    $('#comboLayer').appendChild(d);
    setTimeout(function () { d.remove(); }, 950);
  }

  // ---------------------------------------------------------------- orb drawing
  function orbPath(type) {
    switch (E[type]) {
      case 'fire':
        ctx.moveTo(0, 0.42); ctx.bezierCurveTo(-0.4, 0.42, -0.46, 0.05, -0.26, -0.22);
        ctx.quadraticCurveTo(-0.22, 0, -0.1, 0.02); ctx.quadraticCurveTo(-0.16, -0.3, 0.04, -0.52);
        ctx.quadraticCurveTo(0.04, -0.22, 0.22, -0.12); ctx.quadraticCurveTo(0.26, -0.26, 0.2, -0.36);
        ctx.bezierCurveTo(0.52, -0.1, 0.46, 0.42, 0, 0.42); break;
      case 'water':
        ctx.moveTo(0, -0.5); ctx.bezierCurveTo(0.15, -0.25, 0.33, -0.05, 0.33, 0.15);
        ctx.arc(0, 0.15, 0.33, 0, Math.PI); ctx.bezierCurveTo(-0.33, -0.05, -0.15, -0.25, 0, -0.5); break;
      case 'wood':
        ctx.ellipse(0, 0, 0.2, 0.45, Math.PI / 4, 0, Math.PI * 2); break;
      case 'light':
        for (var i = 0; i < 10; i++) {
          var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.2 : 0.47;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath(); break;
      case 'dark':
        ctx.arc(0, 0, 0.4, 0.15 * Math.PI, 1.85 * Math.PI); ctx.arc(0.16, -0.06, 0.3, 1.6 * Math.PI, 0.45 * Math.PI, true); ctx.closePath(); break;
      case 'heal':
        ctx.moveTo(0, 0.4); ctx.bezierCurveTo(-0.55, 0, -0.35, -0.48, 0, -0.18); ctx.bezierCurveTo(0.35, -0.48, 0.55, 0, 0, 0.4); break;
      case 'wild':
        ctx.moveTo(0, -0.5); ctx.lineTo(0.4, -0.05); ctx.lineTo(0, 0.5); ctx.lineTo(-0.4, -0.05); ctx.closePath(); break;
      case 'poison':
        ctx.arc(0, -0.06, 0.34, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(0.2, 0.36); ctx.lineTo(-0.2, 0.36); ctx.closePath(); break;
    }
  }
  var orbCache = {}, slotSpr = null;
  // v3 orbs: glass sphere with a dark rim, bounce light, an inset emblem and a crisp gloss crescent
  function orbSprite(type, size) {
    var key = type + ':' + size;
    if (orbCache[key]) return orbCache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = size;
    var c2 = cv.getContext('2d'), r = size * 0.45, g = D.EL[E[type]].grad;
    var save = ctx; ctx = c2;
    c2.translate(size / 2, size / 2);
    c2.fillStyle = 'rgba(0,0,0,.38)'; c2.beginPath(); c2.ellipse(0, r * 0.12, r * 1.0, r * 0.98, 0, 0, 7); c2.fill();
    c2.beginPath(); c2.arc(0, 0, r, 0, 7); c2.fillStyle = ART.shade(g[2], -46); c2.fill();
    var R1 = r * 0.945, grd = c2.createRadialGradient(-R1 * 0.28, -R1 * 0.42, R1 * 0.06, 0, R1 * 0.06, R1 * 1.08);
    grd.addColorStop(0, ART.shade(g[1], 34)); grd.addColorStop(0.42, g[1]); grd.addColorStop(0.86, g[2]); grd.addColorStop(1, ART.shade(g[2], -34));
    c2.beginPath(); c2.arc(0, 0, R1, 0, 7); c2.fillStyle = grd; c2.fill();
    c2.save(); c2.beginPath(); c2.arc(0, 0, R1, 0, 7); c2.clip();
    var bl = c2.createRadialGradient(0, R1 * 0.98, 0, 0, R1 * 0.9, R1 * 0.95);
    c2.globalCompositeOperation = 'lighter'; bl.addColorStop(0, ART.shade(g[1], 10)); bl.addColorStop(1, 'rgba(0,0,0,0)'); c2.globalAlpha = 0.5; c2.fillStyle = bl; c2.fillRect(-r, -r, 2 * r, 2 * r);
    c2.restore();
    c2.save(); c2.scale(r * 0.98, r * 0.98);
    if (type === JAM) {
      c2.lineCap = 'round';
      [[0.05, 'rgba(255,255,255,.35)'], [0, 'rgba(24,27,36,.95)']].forEach(function (o) {
        c2.lineWidth = 0.17; c2.strokeStyle = o[1]; c2.beginPath(); c2.moveTo(-0.3, -0.3 + o[0]); c2.lineTo(0.3, 0.3 + o[0]); c2.moveTo(0.3, -0.3 + o[0]); c2.lineTo(-0.3, 0.3 + o[0]); c2.stroke();
      });
    } else {
      c2.save(); c2.translate(0, 0.055); c2.beginPath(); orbPath(type); c2.lineJoin = 'round'; c2.lineWidth = 0.12; c2.strokeStyle = c2.fillStyle = ART.shade(g[2], -60); c2.globalAlpha = 0.6; c2.stroke(); c2.fill(); c2.restore();
      c2.beginPath(); orbPath(type);
      var ig = c2.createLinearGradient(0, -0.5, 0, 0.5); ig.addColorStop(0, '#ffffff'); ig.addColorStop(0.55, '#fffdf8'); ig.addColorStop(1, ART.shade(g[1], 60));
      c2.fillStyle = ig; c2.fill();
      if (E[type] === 'wood') { c2.strokeStyle = g[2]; c2.lineWidth = 0.05; c2.lineCap = 'round'; c2.beginPath(); c2.moveTo(0.26, -0.26); c2.lineTo(-0.27, 0.27); c2.stroke(); }
      if (type === POI) { c2.fillStyle = '#3a0a5a'; c2.beginPath(); c2.arc(-0.13, -0.06, 0.085, 0, 7); c2.arc(0.13, -0.06, 0.085, 0, 7); c2.fill(); }
    }
    c2.restore();
    // gloss crescent
    c2.save(); c2.beginPath(); c2.arc(0, 0, R1 * 0.93, 0, 7); c2.clip();
    c2.beginPath(); c2.arc(0, 0, R1 * 0.93, 0, 7); c2.arc(R1 * 0.05, R1 * 0.34, R1 * 1.05, 0, 7, true);
    var hl = c2.createLinearGradient(0, -R1, 0, -R1 * 0.2); hl.addColorStop(0, 'rgba(255,255,255,.82)'); hl.addColorStop(1, 'rgba(255,255,255,.12)');
    c2.fillStyle = hl; c2.fill('evenodd'); c2.restore();
    c2.beginPath(); c2.arc(0, 0, R1 * 0.975, Math.PI * 0.18, Math.PI * 0.62); c2.lineWidth = Math.max(1, r * 0.045); c2.strokeStyle = 'rgba(255,255,255,.42)'; c2.stroke();
    ctx = save;
    orbCache[key] = cv; return cv;
  }
  function drawOrb(x, y, r, type, alpha, sx, sy) {
    var px = Math.round(cell * 0.94 * dpr), spr = orbSprite(type, px);
    var s = r / (cell * 0.43) * cell * 0.94, w = s * (sx || 1), h = s * (sy || 1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(spr, x - w / 2, y + s / 2 - h, w, h);
    ctx.globalAlpha = 1;
  }
  function slotSprite() {
    var W = Math.round(cell * COLS * dpr), H = Math.round(cell * ROWS * dpr);
    if (slotSpr && slotSpr.width === W && slotSpr.height === H) return slotSpr;
    slotSpr = document.createElement('canvas'); slotSpr.width = W; slotSpr.height = H;
    var x = slotSpr.getContext('2d'), k = cell * dpr;
    x.fillStyle = '#150b26'; x.fillRect(0, 0, W, H);
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var g = x.createRadialGradient((c + 0.5) * k, (r + 0.55) * k, k * 0.1, (c + 0.5) * k, (r + 0.5) * k, k * 0.72);
      g.addColorStop(0, (r + c) % 2 ? '#1c1033' : '#2a1848'); g.addColorStop(1, (r + c) % 2 ? '#160c28' : '#1f1238');
      x.fillStyle = g; x.fillRect(c * k, r * k, k, k);
    }
    return slotSpr;
  }
  function resize() {
    var w = $('#boardWrap').clientWidth || 360;
    dpr = window.devicePixelRatio || 1;
    var nc = w / COLS;
    if (Math.abs(nc - cell) > 0.5) orbCache = {}; slotSpr = null;
    cell = nc;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(cell * ROWS * dpr);
    canvas.style.height = (cell * ROWS) + 'px'; drawnSig = null;
  }
  var lastFrame = performance.now();
  function frame(now) {
    lastFrameAt = Date.now();
    try { frameBody(now); } catch (e) { if (!frameErr) { frameErr = 1; console.error(e); } }
    requestAnimationFrame(frame);
  }
  var lastFrameAt = Date.now(), frameErr = 0;
  var slide = {}, land = {}, drawnSig = null, wasBusy = true, autoWas = false;
  function boardBusy(now) {
    if (dragging || held) return true;
    var k; for (k in clearing) return true; for (k in flash) return true; for (k in clouds) return true; for (k in slide) return true; for (k in land) return true;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (fall[r][c] > 0 || fv[r][c] < 0 || fxg[r][c] || grid[r][c] === WILD || (bt[r][c] && now - bt[r][c] < 1700)) return true;
    return false;
  }
  function frameBody(now) {
    var dt = Math.min(40, now - lastFrame); lastFrame = now;
    if (dragging) autoWas = autoDrag;
    if (currentView === 'battle') drawBoard(now, dt);
    boardTimers(now);
  }
  // v3.1: GL board. The 2D canvas above it only carries effect-orb badges, Prism facets and blind clouds.
  var BG = null, ctxDirty = true, idleSkip = 0;
  function glBoard() {
    if (BG === null) { if (!window.OSBoardGL) return false; BG = window.OSBoardGL; if (BG.setAtlas) { var a = document.createElement('canvas'), save = ctx, x = a.getContext('2d'); a.width = a.height = 768; x.fillStyle = '#000'; x.fillRect(0, 0, 768, 768); ctx = x;
      for (var i = 0; i < 9; i++) { x.save(); x.translate((i % 3 + 0.5) * 256, (Math.floor(i / 3) + 0.5) * 256); x.scale(208, 208); x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round'; x.beginPath(); if (i === JAM) { x.lineWidth = 0.17; x.moveTo(-0.3, -0.3); x.lineTo(0.3, 0.3); x.moveTo(0.3, -0.3); x.lineTo(-0.3, 0.3); x.stroke(); } else { orbPath(i); x.fill(); if (i === 2) { x.strokeStyle = '#000'; x.lineWidth = 0.045; x.beginPath(); x.moveTo(0.26, -0.26); x.lineTo(-0.27, 0.27); x.stroke(); } if (i === POI) { x.fillStyle = '#000'; x.beginPath(); x.arc(-0.13, -0.06, 0.09, 0, 7); x.arc(0.13, -0.06, 0.09, 0, 7); x.fill(); } } x.restore(); }
      ctx = save; BG.setAtlas(a); BG.onlost = function () { drawnSig = null; wasBusy = true; }; } }
    return BG.on;
  }
  function drawBoard(now, dt) {
    var gl = glBoard();
    // v3: a settled board is not repainted, which keeps phones cool between moves
    var busy = boardBusy(now), sig = busy ? null : grid.join('|');
    if (gl) { if (!busy && !BG.busy()) { if (++idleSkip % 2) return; } } else if (!busy && !wasBusy && sig === drawnSig) return;
    wasBusy = busy; drawnSig = sig;
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (!gl) ctx.drawImage(slotSprite(), 0, 0, canvas.width, canvas.height); else { if (ctxDirty) ctx.clearRect(0, 0, canvas.width, canvas.height); ctxDirty = false; BG.begin(cell, now); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var R = cell * 0.43, acc = cell * 0.00011;
    for (var r2 = 0; r2 < ROWS; r2++) for (var c2 = 0; c2 < COLS; c2++) {
      var t = grid[r2][c2], k = r2 + ',' + c2;
      if (fall[r2][c2] > 0 || fv[r2][c2] < 0) {
        fv[r2][c2] += acc * dt; fall[r2][c2] -= fv[r2][c2] * dt;
        if (fall[r2][c2] <= 0) {
          if (fv[r2][c2] > cell * 0.005) { fv[r2][c2] = -fv[r2][c2] * 0.2; fall[r2][c2] = 0.01; land[k] = now; }
          else { fall[r2][c2] = 0; fv[r2][c2] = 0; }
        }
      }
      if (t == null) continue;
      var x = (c2 + 0.5) * cell, y = (r2 + 0.5) * cell - fall[r2][c2], a = 1, rr = R, sx = 1, sy = 1, wh = 0;
      if (slide[k]) { var sp = (now - slide[k].t) / 95; if (sp >= 1) delete slide[k]; else { var se = Math.pow(1 - sp, 3); x += slide[k].dx * cell * se; y += slide[k].dy * cell * se; } }
      if (land[k]) { var lp = (now - land[k]) / 190; if (lp >= 1) delete land[k]; else { var q = Math.sin(lp * Math.PI) * 0.13; sx = 1 + q * 0.7; sy = 1 - q; } }
      if (clearing[k]) { var p = clamp((now - clearing[k]) / 160, 0, 1); a = 1 - p * p; rr = R * (1 + p * 0.3); wh = Math.sin(Math.min(1, p * 1.4) * Math.PI); }
      if (held && dragging && held.r === r2 && held.c === c2) a = 0.26;
      if (flash[k]) { var fp = (now - flash[k]) / 450; if (fp > 1) delete flash[k]; else { rr = R * (1 + Math.sin(fp * Math.PI) * 0.22); wh = Math.max(wh, 0.7 * (1 - fp)); } }
      if (y > -cell) {
        var tk = bt[r2][c2];
        if (tk && (fall[r2][c2] > 0 || now - tk < 1600)) { OB.drawTint(ctx, x, y, rr, D.EL[E[t]].color, fall[r2][c2] > 0 ? 1 : clamp(1 - (now - tk) / 1600, 0.2, 1), now, fall[r2][c2] > 0); }
        if (gl) { BG.orb(x, y, rr, t, a, sx, sy, wh, r2 * 7 + c2 * 3 + t, 0); if (t === WILD || fxg[r2][c2] || tk) ctxDirty = true; } else drawOrb(x, y, rr, t, a, sx, sy);
        if (t === WILD && !gl) { ctx.globalAlpha = a; OB.drawWild(ctx, x, y, rr, now); ctx.globalAlpha = 1; }
        if (fxg[r2][c2]) { ctx.globalAlpha = a; OB.drawFx(ctx, x, y, rr, fxg[r2][c2], now, E[t]); ctx.globalAlpha = 1; }
        if (wh > 0.02 && !gl) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = wh * 0.75; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      }
    }
    for (var ck in clouds) {
      ctxDirty = true;
      var cp = ck.split(','), cx = (+cp[1] + 0.5) * cell, cy = (+cp[0] + 0.5) * cell;
      var cg = ctx.createRadialGradient(cx, cy, cell * 0.1, cx, cy, cell * 0.62);
      cg.addColorStop(0, 'rgba(70,60,95,.97)'); cg.addColorStop(1, 'rgba(30,22,48,.93)');
      ctx.fillStyle = cg; ctx.fillRect(+cp[1] * cell, +cp[0] * cell, cell, cell);
      ctx.fillStyle = 'rgba(220,210,255,.55)'; ctx.font = 'bold ' + Math.round(cell * 0.42) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', cx, cy + Math.sin(now / 400 + +cp[1]) * 2);
    }
    if (held && dragging && grid[held.r]) {
      var cb = canvas.getBoundingClientRect(), ht = grid[held.r][held.c];
      if (gl) BG.trail(cb.left + pointer.x * cb.width / (cell * COLS), cb.top + pointer.y * cb.height / (cell * ROWS), ht); else FX.trail(cb.left + pointer.x * cb.width / (cell * COLS), cb.top + pointer.y * cb.height / (cell * ROWS), D.EL[E[ht]].color);
      if (gl) { BG.orb(pointer.x, pointer.y - cell * 0.06, R * 1.22, ht, 1, 1, 1, 0, held.r * 7 + held.c * 3 + ht, 1); ctxDirty = true; } else { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetY = 7 * dpr;
      drawOrb(pointer.x, pointer.y - cell * 0.06, R * 1.2, ht, 1); ctx.restore(); }
      if (ht === WILD && !gl) OB.drawWild(ctx, pointer.x, pointer.y - cell * 0.06, R * 1.2, now);
      if (fxg[held.r][held.c]) OB.drawFx(ctx, pointer.x, pointer.y - cell * 0.06, R * 1.2, fxg[held.r][held.c], now, E[ht]);
    }
    if (gl) BG.end(0);
  }
  function boardTimers(now) {
    if (phase === 'idle' || phase === 'dragging') FX.fever(0);
    var mf = $('#movefill');
    if (dragging && moveStart && !(autoDrag && ignoreTimer)) {
      var left = 1 - (now - moveStart) / (moveTime() * 1000);
      mf.style.width = (clamp(left, 0, 1) * 100) + '%';
      mf.classList.toggle('low', left < 0.3);
      if (left <= 0) endDrag();
    } else { mf.style.width = '100%'; mf.classList.remove('low'); }
  }
  function evPos(e) {
    var b = canvas.getBoundingClientRect();
    return { x: (e.clientX - b.left) * (cell * COLS / b.width), y: (e.clientY - b.top) * (cell * ROWS / b.height) };
  }
  function onDown(e) {
    if (autoDrag || phase !== 'idle' || !B || B.over) return;
    e.preventDefault();
    var p = evPos(e), c = Math.floor(p.x / cell), r = Math.floor(p.y / cell);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    held = { r: r, c: c }; dragging = true; moved = false; moveStart = 0; pointer = p; phase = 'dragging';
    dragPath = [[r, c]];
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
  }
  function swapTo(nr, nc) {
    var tmp = grid[nr][nc]; grid[nr][nc] = grid[held.r][held.c]; grid[held.r][held.c] = tmp;
    var tf = fxg[nr][nc]; fxg[nr][nc] = fxg[held.r][held.c]; fxg[held.r][held.c] = tf; var tb = bt[nr][nc]; bt[nr][nc] = bt[held.r][held.c]; bt[held.r][held.c] = tb;
    fall[held.r][held.c] = 0; fv[held.r][held.c] = 0;
    slide[held.r + ',' + held.c] = { dx: nc - held.c, dy: nr - held.r, t: performance.now() }; delete slide[nr + ',' + nc];
    held = { r: nr, c: nc }; moved = true;
    dragPath.push([nr, nc]);
    if (!moveStart) moveStart = performance.now();
    sfx('tick', dragPath.length);
  }
  function onMove(e) {
    if (!dragging || autoDrag) return;
    e.preventDefault();
    // browsers merge fast moves into one event per frame; replay every sample so a slow frame never skips a cell
    var all = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (all && all.length > 1) all.forEach(moveTo); else moveTo(e);
  }
  function moveTo(e) {
    var p = evPos(e);
    pointer = { x: clamp(p.x, 0, cell * COLS), y: clamp(p.y, 0, cell * ROWS) };
    var c = clamp(Math.floor(pointer.x / cell), 0, COLS - 1), r = clamp(Math.floor(pointer.y / cell), 0, ROWS - 1);
    var dx = pointer.x - (c + 0.5) * cell, dy = pointer.y - (r + 0.5) * cell;
    if (Math.sqrt(dx * dx + dy * dy) > cell * 0.45) return;
    var guard = 0;
    while ((held.r !== r || held.c !== c) && guard++ < 12) swapTo(held.r + Math.sign(r - held.r), held.c + Math.sign(c - held.c));
  }
  function onUp(e) { if (dragging && !autoDrag) { if (e) e.preventDefault(); endDrag(); } }
  var autoDrag = false, ignoreTimer = false;
  function autoBegin(r, c) {
    if (phase !== 'idle' || !B || B.over) return false;
    held = { r: r, c: c }; dragging = true; moved = false; moveStart = 0; phase = 'dragging';
    pointer = { x: (c + 0.5) * cell, y: (r + 0.5) * cell };
    dragPath = [[r, c]]; autoDrag = true;
    return true;
  }
  function autoStep(r, c) {
    if (!autoDrag || !dragging || !held) return false;
    var dr = r - held.r, dc = c - held.c;
    if ((dr === 0 && dc === 0) || Math.abs(dr) > 1 || Math.abs(dc) > 1) return false;
    swapTo(r, c);
    pointer = { x: (c + 0.5) * cell, y: (r + 0.5) * cell };
    return true;
  }
  function autoPointer(x, y) { if (autoDrag && dragging) pointer = { x: x * cell, y: y * cell }; }
  function autoRelease() { if (!autoDrag) return; autoDrag = false; endDrag(); }
  function autoAbort() { if (!autoDrag) return; autoDrag = false; dragging = false; held = null; moveStart = 0; if (phase === 'dragging') phase = 'idle'; }
  function endDrag() {
    if (!dragging) return;
    autoDrag = false; dragging = false;
    var didMove = moved; held = null; moveStart = 0;
    if (!didMove) { phase = 'idle'; return; }
    phase = 'resolving';
    playTurn().catch(function (err) { console.error(err); phase = 'idle'; });
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  window.addEventListener('pointerup', function () { if (dragging && !autoDrag) endDrag(); });
  window.addEventListener('mouseup', function () { if (dragging && !autoDrag) endDrag(); });
  window.addEventListener('blur', function () { if (dragging && !autoDrag) endDrag(); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ================================================================ battle
  var B = null;
  var sel = { mode: 'realm', floor: 1 };
  function realmOf(f) { return D.REALMS[clamp(Math.floor((f - 1) / 5), 0, D.REALMS.length - 1)]; }
  function scaleHp(f) { return 300 * Math.pow(1.24, f - 1); }
  function scaleAtk(f) { return 55 * Math.pow(1.16, f - 1); }
  function mkEnemy(def, f, mult, boss) {
    var hp = Math.round(scaleHp(f) * (def.hp || 1) * mult.hp), atk = Math.round(scaleAtk(f) * (def.atk || 1) * mult.atk);
    var e = { id: def.id, name: def.name, title: def.title || '', el: def.el, art: def.art, hp: hp, max: hp, atk: atk, cd: def.cd || 2, cdMax: def.cd || 2, boss: !!boss,
      pat: def.pat.slice(), pi: rnd(boss ? 1 : def.pat.length), shield: 0, shieldT: 0, barrier: 0, barrierT: 0, enraged: false, canEnrage: !!def.enrage, pre: def.pre || null, f: f };
    if (boss) { e.cd = e.cdMax = 2; }
    e.intent = nextIntent(e);
    return e;
  }
  function nextIntent(e) {
    var t = e.pat[e.pi++ % e.pat.length], tier = Math.min(4, Math.floor(e.f / 6));
    if (t === 'jam') return { t: t, n: 3 + tier };
    if (t === 'poi') return { t: t, n: 2 + tier };
    if (t === 'shield') return { t: t, n: e.boss ? 5 + (e.f > 20 ? 1 : 0) : 4 };
    if (t === 'barrier') return { t: t, n: 2 };
    return { t: t };
  }
  function intentHtml(e) {
    if (e.customIntent) return e.customIntent;
    var i = e.intent, a = e.atk;
    switch (i.t) {
      case 'atk': return '<span class="int atk">⚔ ' + fmt(a) + '</span>';
      case 'multi': return '<span class="int atk">⚔ ' + fmt(a * 0.45) + '×3</span>';
      case 'jam': return '<span class="int jam">▦ Jammer ×' + i.n + '</span>';
      case 'poi': return '<span class="int poi">☠ Poison ×' + i.n + '</span>';
      case 'shield': return '<span class="int shd">◇ Combo Shield ' + i.n + '</span>';
      case 'barrier': return '<span class="int bar">◈ Barrier 75%</span>';
      case 'heal': return '<span class="int heal">✚ Heal 15%</span>';
    }
    return '';
  }
  function makeWaves(mode, f) {
    var waves = [], realm, i, n, list, w;
    if (mode === 'vault') {
      var el = ATTR[new Date().getDay() % 5];
      var pool = Object.keys(D.ENEMIES).filter(function (k) { return D.ENEMIES[k].el === el; });
      for (w = 0; w < 2; w++) { list = []; for (i = 0; i < 2; i++) list.push(mkEnemy(Object.assign({}, D.ENEMIES[pick(pool)], { name: 'Vault ' + D.ENEMIES[pool[0]].name.split(' ')[1], pat: ['atk', 'atk', 'heal'] }), f, { hp: 1.6, atk: 0.6 }, false)); waves.push(list); }
      return { waves: waves, realm: D.REALMS[ATTR.indexOf(el)], el: el };
    }
    if (mode === 'abyss') realm = D.REALMS[(f - 26 + 500) % 5]; else realm = realmOf(f);
    var fi = mode === 'abyss' ? ((f - 25) % 5 === 0 ? 5 : 1) : ((f - 1) % 5) + 1;
    for (w = 0; w < 3; w++) {
      list = [];
      if (fi === 5 && w === 2) {
        var bk = mode === 'abyss' ? pick(Object.keys(D.BOSSES)) : realm.boss;
        list.push(mkEnemy(D.BOSSES[bk], f, { hp: 7, atk: 1.6 }, true));
      } else {
        n = 1 + (f > 1 ? rnd(2) : 0) + (f > 7 ? rnd(2) : 0);
        for (i = 0; i < n; i++) list.push(mkEnemy(D.ENEMIES[pick(realm.pool)], f, { hp: 0.85 + Math.random() * 0.3, atk: 0.85 + Math.random() * 0.3 }, false));
      }
      waves.push(list);
    }
    return { waves: waves, realm: realm, el: realm.el };
  }
  function battleFloorValue() { return sel.mode === 'abyss' ? 25 + sel.floor : sel.mode === 'vault' ? Math.max(3, S.highest) : sel.floor; }
  // Mythic heroines strike once per element. Second strike 60% (7 star 85%), +10% per Twin Soul awakening.
  function subPow(e, aw) { return (((e && e.stars) || 6) >= 7 ? 0.85 : 0.6) + 0.1 * awCount(aw || [], 'dual') + XB('dual') / 100; }
  function resonance(e) { return ((e && e.stars) || 6) >= 7 ? 1.75 : 1.4; } // both elements matched in one turn
  function buildTeam() {
    var t = team(), h = curHelper(), leaders = [];
    if (t[0]) leaders.push(leadOf(t[0], S.roster[t[0]]));
    if (h) leaders.push(leadOf(h.id, h.e));
    var members = [];
    t.forEach(function (id, i) { if (id) members.push({ id: id, e: S.roster[id], slot: i, helper: false }); });
    if (h) members.push({ id: h.id, e: h.e, slot: 5, helper: true, owner: h.owner });
    var allAw = [], rowAw = { fire: 0, water: 0, wood: 0, light: 0, dark: 0 }, out = [], time = 0;
    members.forEach(function (m) { var l = awList(m.id, m.e); m.aw = l; allAw = allAw.concat(l); var dv = hv(m.id, m.e); rowAw[dv.el] += awCount(l, 'row'); if (dv.el2) rowAw[dv.el2] += awCount(l, 'row'); });
    leaders.forEach(function (L) { time += L.time; });
    var sb = awCount(allAw, 'sb');
    members.forEach(function (m) {
      var d = hv(m.id, m.e), st = statsFor(m.id, m.e), atk = st.atk, hp = st.hp, rcv = st.rcv;
      leaders.forEach(function (L) { if (!L.el || L.el === d.el || L.el === d.el2 || (L.el2 && (L.el2 === d.el || L.el2 === d.el2))) { atk *= L.atk; hp *= L.hp; rcv *= L.rcv; } });
      out[m.slot] = { id: m.id, el: d.el, el2: d.el2 || null, sub: d.el2 ? subPow(m.e, m.aw) : 0, reson: d.el2 ? resonance(m.e) : 1, atk: Math.round(atk), hp: Math.round(hp), rcv: Math.round(rcv), crit: st.crit, cd: Math.max(0, Math.ceil(d.skill.cd / 2) - sb - U('skill') - skillStartBonus()), slot: m.slot, helper: m.helper, owner: m.owner,
        tpa: awCount(m.aw, 'tpa'), c7: awCount(m.aw, 'combo7'), aw: m.aw };
    });
    for (var i = 0; i < 6; i++) if (!out[i]) out[i] = null;
    return { team: out, leaders: leaders, rowAw: rowAw, te: awCount(allAw, 'te') * 0.5 + time, autoHeal: awCount(allAw, 'heal') };
  }
  function moveTime() {
    var base = XB('time') / 100 + 4.5 + 0.3 * S.upg.time + 0.2 * PU('chrono');
    if (B && !B.over) { var mm = MODES[B.mode], tt = base + B.timeBonus; return mm && mm.moveTime ? mm.moveTime(tt, B) : tt; }
    if (!S) return base;
    try { return base + buildTeam().te; } catch (e) { return base; }
  }
  function startBattle(mode, floor) {
    if (typeof mode === 'string') { sel.mode = mode; sel.floor = floor || 1; }
    if (sel.mode === 'realm') sel.floor = S.floor;
    if (!team().some(Boolean)) { toast('Add a heroine to your team first!'); return; }
    if (sel.mode === 'vault') {
      if (S.vault.day !== today()) { S.vault.day = today(); S.vault.runs = 0; }
      if (S.vault.runs >= 3) { toast('The Vault is sealed until tomorrow.'); return; }
    }
    var CM = MODES[sel.mode];
    if (CM && CM.canStart) { var err = CM.canStart(sel.floor); if (err) { toast(err); return; } }
    closeModal(); clearRepeat(); clouds = {};
    var f = CM ? CM.floorValue(sel.floor) : battleFloorValue(), W = CM ? CM.makeWaves(sel.floor, f) : makeWaves(sel.mode, f), T = buildTeam();
    B = { id: Date.now() + Math.random(), mode: sel.mode, floor: sel.floor, f: f, realm: W.realm, matEl: W.el, waves: W.waves, wave: 0, target: 0, over: false, gold: 0, xp: 0, turn: 0,
      team: T.team, leaders: T.leaders, rowAw: T.rowAw, timeBonus: T.te, autoHeal: T.autoHeal, best: 0, bossKills: 0 };
    B.max = B.team.reduce(function (s, h) { return s + (h ? h.hp : 0); }, 0);
    B.hp = B.max; B.sky = []; B.pass = computePass();
    B.enemies = B.waves[0];
    S.stats.battles++;
    newBoard();
    phase = 'idle';
    $('#boardOverlay').classList.add('hidden');
    $('#retreatBtn').classList.remove('hidden');
    if (CM && CM.onStart) CM.onStart(B);
    renderBattle();
    var b0 = B.enemies && B.enemies.filter(function (e) { return e.boss; })[0];
    if (b0 && (B.mode === 'raid' || B.mode === 'wb' || (CM && CM.entrance) || (B.mode === 'abyss' && B.floor % 10 === 0))) {
      sfx('bossWarn');
      FX.bossEntrance(b0.name, b0.title || (B.mode === 'wb' ? 'World Boss' : B.mode === 'raid' ? 'Raid Boss' : 'Abyss Milestone'), ART.enemy(b0), D.EL[b0.el].color, { tag: CM && CM.entrance ? 'WARNING // ' + CM.entrance : B.mode === 'wb' ? 'WARNING // WORLD BOSS' : B.mode === 'raid' ? 'WARNING // RAID BOSS' : 'WARNING // ABYSS BOSS' });
    }
    if (CM && CM.intro) CM.intro(B);
  }
  function aliveEnemies() { return B.enemies.filter(function (e) { return e.hp > 0; }); }
  function currentTarget() {
    var t = B.enemies[B.target];
    if (t && t.hp > 0) return t;
    for (var i = 0; i < B.enemies.length; i++) if (B.enemies[i].hp > 0) { B.target = i; return B.enemies[i]; }
    return null;
  }
  function enemyEl(e) { return document.querySelector('.enemy[data-i="' + B.enemies.indexOf(e) + '"]'); }
  function placeOrbs(type, n) {
    var cand = [], now = performance.now();
    if (type === JAM || type === POI) { var jc = jpCut(), kept = 0; for (var q0 = 0; q0 < n; q0++) if (Math.random() >= jc) kept++; n = kept; }
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c] !== type && grid[r][c] != null && fxg[r][c] !== 2) cand.push([r, c]);
    for (var i = 0; i < n && cand.length; i++) {
      var k = rnd(cand.length), p = cand.splice(k, 1)[0];
      grid[p[0]][p[1]] = type; fxg[p[0]][p[1]] = 0; bt[p[0]][p[1]] = 0; flash[p[0] + ',' + p[1]] = now;
      var q = cellClient(p[0], p[1]); FX.burst(q.x, q.y, D.EL[E[type]].color, 8, { speed: 2.5, size: 2.5 });
    }
  }
  function enrageCheck(e) {
    if (e.canEnrage && !e.enraged && e.hp > 0 && e.hp < e.max * 0.3) {
      e.enraged = true; e.atk = Math.round(e.atk * 2); e.cdMax = Math.max(1, e.cdMax - 1); e.cd = Math.min(e.cd, e.cdMax);
      sfx('enrage'); FX.banner($('#arena'), '<b>ENRAGED!</b><small>' + e.name + '\'s attack doubled</small>', 'enrage', 1500);
      FX.shake($('#arena'), 9);
    }
  }
  var hitEl = null;
  async function hitEnemy(e, dmg, color, kind, ms) {
    dmg = Math.max(0, Math.round(dmg));
    // v4.4.2: damage races (Titan Siege, World Boss) record every point of damage actually dealt, overkill included,
    // so an Ascended team’s true damage is logged even when the boss pool is a grounded mortal size.
    var race = B && ((B.mode === 'titan' && e.shared) || (B.mode === 'wb' && e.wb)), wasDead = e.hp <= 0;
    if (wasDead && !(race && B.mode === 'wb')) return;
    if (e.invuln && dmg > 0) { dmg = 0; kind = 'shield'; FX.number($('#arena'), enemyEl(e), 'IMMUNE', 'shield'); }
    if (race && dmg > 0 && isFinite(dmg)) B.raceDmg = (B.raceDmg || 0) + dmg;
    if (wasDead) { /* World Boss already felled: later hits this turn still count toward your damage */ }
    else if (race && B.mode === 'titan') { e.hp = e.hp - dmg; if (!(e.hp > 1)) e.hp = 1; } // the Titan can never be killed, only measured
    else e.hp = Math.max(0, e.hp - dmg);
    if (e.hpFloor && e.hp < e.hpFloor) e.hp = e.hpFloor;
    var el = enemyEl(e);
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    ST('hit', B.enemies.indexOf(e), kind, dmg / e.max, hitEl);
    FX.number($('#arena'), el, fmt(dmg), kind, color);
    if (dmg > 0) {
      var big = kind === 'crit' || dmg > e.max * 0.35;
      FX.shake($('#arena'), big ? (kind === 'crit' ? 10 : 7) : 3);
      if (big) { FX.impactFlash(); await FX.hitStop(ms || 90); }
    }
    if (e.hp <= 0 && !wasDead) {
      if (MM() && MM().onKill) MM().onKill(e, B);
      var g = Math.round(14 * Math.pow(1.16, B.f - 1) * (e.boss ? 8 : 1) * goldMult() * (e.boss ? 1 + 0.1 * U('bounty') : 1) * (1 + 0.01 * U('combogold') * Math.min(20, B.best || 0)));
      var xp = Math.round(16 * Math.pow(1.14, B.f - 1) * (e.boss ? 5 : 1));
      S.gold += g; B.gold += g; B.xp += xp;
      if (e.boss) { B.bossKills++; S.stats.bosses++; track('boss', 1); }
      FX.ko(el, D.EL[e.el].color, e.boss); FX.loot(el, $('#gold'), e.boss ? 18 : 8);
      if (e.boss) { FX.shake($('#view-battle'), 12); FX.impactFlash(); }
      sfx('coin');
      setTimeout(function () { FX.number($('#arena'), el, '+' + fmt(g) + ' ●', 'gold'); }, 250);
    } else enrageCheck(e);
    renderEnemies(); renderTop();
  }
  async function playTurn() {
    var combos = await resolveBoard();
    if (!B || B.over) { phase = 'idle'; return; }
    B.lastCombos = combos; clouds = {};
    var PM = MODES[B.mode];
    var nRaw = combos.length, TF = turnFx || newTF(), n = nRaw + Math.min(FXK.cmbMax, TF.extra), orbsCleared = 0;
    var nSh = /^(realm|abyss|vault|event)$/.test(B.mode) ? n : nRaw;
    combos.forEach(function (c) { orbsCleared += c.n; });
    track('orbs', orbsCleared);
    if (n > S.stats.maxCombo) S.stats.maxCombo = n;
    if (n > B.best) B.best = n;
    if (n >= 7) track('combo7', 1);
    if (n >= 4) bigCombo(n);
    var cm = (1 + (0.25 + 0.01 * U('combo')) * Math.max(0, n - 1 + (n > 0 ? comboFloor() : 0))) * comboX();
    var pats = combos.filter(function (c) { return c.pat; }), chainN = pats.length, chM = chainM(chainN) * (chainN >= 2 ? 1 + 0.03 * U('chain') : 1);
    var LT = lastTurn = { combos: n, extra: n - nRaw, pats: pats.map(function (c) { return c.pat; }), chain: chainN >= 2 ? chainN : 0, chainM: chM, hits: [], dr: 0, broke: null };
    patternEffects(pats, LT);
    var colors = {}; combos.forEach(function (c) { if (ATTR.indexOf(c.t) >= 0) colors[c.t] = 1; });
    var nColors = Object.keys(colors).length, leadM = 1, leadTags = [];
    B.leaders.forEach(function (L) {
      if (L.combo && n >= L.combo[0]) { leadM *= L.combo[1]; leadTags.push(L.name); }
      if (L.rainbow && nColors >= L.rainbow[0]) { leadM *= L.rainbow[1]; leadTags.push(L.name); }
    });
    if (leadTags.length) FX.banner($('#boardWrap'), '<small>Leader</small><b>' + leadTags.join(' + ') + '</b>', 'lead', 1100);
    var view = $('#view-battle');
    // poison
    var poi = combos.filter(function (c) { return c.t === 'poison'; }), poiOrbs = 0;
    poi.forEach(function (c) { poiOrbs += c.n; });
    if (poiOrbs) {
      var pd = Math.round(B.max * 0.025 * poiOrbs);
      B.hp = Math.max(1, B.hp - pd); sfx('hurt');
      FX.number(view, $('#hpbar'), '-' + fmt(pd), 'poison'); renderHp();
    }
    // heal
    var heals = combos.filter(function (c) { return c.t === 'heal'; });
    var rcvT = B.team.reduce(function (s, h) { return s + (h ? h.rcv : 0); }, 0), amt = 0;
    heals.forEach(function (c) { amt += rcvT * (1 + 0.25 * (c.n - 3)); }); amt *= orbAmpMult();
    amt *= cm;
    amt *= 1 + Math.min(FXK.enhCap, enhPer() * (TF.enh.heal || 0));
    if (TF.hb) amt += B.max * FXK.hbPer * Math.min(FXK.hbMax, TF.hb);
    if (n > 0 && B.autoHeal) amt += B.max * 0.03 * B.autoHeal;
    if (n > 0 && U('regen')) amt += B.max * 0.004 * U('regen'); // v4.3.0 Second Wind
    amt = Math.round(amt);
    var ovM = U('overheal') && amt > 0 && B.hp + amt > B.max ? 1 + 0.02 * U('overheal') : 1; // v4.3.0 Overflow Fury
    if (amt > 0) {
      B.hp = Math.min(B.max, B.hp + amt); sfx('heal');
      FX.number(view, $('#hpbar'), '+' + fmt(amt), 'heal'); FX.healFx($('#hpbar'));
      renderHp();
    }
    if (TF.shd) { var spct = Math.min(FXK.shdCap, FXK.shdPer * TF.shd); if (!B.dr || B.dr.pct < spct) B.dr = { pct: spct, t: 1 }; LT.dr = Math.max(LT.dr || 0, spct); FX.number(view, $('#hpbar'), '🛡 ' + Math.round(spct * 100) + '% DR', 'buff'); renderHp(); }
    if (TF.chg) { var cgn = Math.min(FXK.chgMax, TF.chg); B.team.forEach(function (hh) { if (hh && hh.cd > 0) hh.cd = Math.max(0, hh.cd - cgn); }); renderTeamRow(); FX.number(view, $('#hpbar'), '⏩ Skills −' + cgn + ' CD', 'buff'); }
    // attacks
    var rowsBy = {}; combos.forEach(function (c) { rowsBy[c.t] = (rowsBy[c.t] || 0) + c.rows; });
    var acts = [], got = {}, tallyR = {}; combos.forEach(function (c) { got[c.t] = 1; });
    B.team.forEach(function (x, k) { if (!x) return; var rs = x.el2 && got[x.el] && got[x.el2] ? x.reson : 1; acts.push([k, x.el, rs]); if (x.el2) acts.push([k, x.el2, x.sub * rs]); });
    if (acts.some(function (a) { var x = B.team[a[0]]; return x.el2 && got[x.el] && got[x.el2]; })) FX.banner($('#boardWrap'), '<small>Both elements matched</small><b>Resonance</b>', 'lead', 900);
    for (var ai = 0; ai < acts.length; ai++) {
      var i = acts[ai][0], h = B.team[i], ael = acts[ai][1], hw = acts[ai][2];
      var mine = combos.filter(function (c) { return c.t === ael; });
      if (!mine.length) continue;
      var t = currentTarget(); if (!t) break;
      var base = 0, crossN = 0, has = {};
      mine.forEach(function (c) {
        var bv = 1 + 0.25 * (c.n - 3);
        if (c.pat) { has[c.pat] = 1; if (c.pat === 'cross') crossN++; else bv *= PAT_INFO[c.pat].m; }
        if (c.n === 4) bv *= Math.pow(1.5, h.tpa);
        base += bv;
      });
      base += (TF.blast[ael] || 0) * FXK.blast;
      var enhX = 1 + Math.min(FXK.enhCap, enhPer() * (TF.enh[ael] || 0));
      var rowM = 1 + 0.1 * (rowsBy[ael] || 0) * (B.rowAw[ael] || 0);
      var c7 = n >= 7 ? Math.pow(2, h.c7) : 1;
      var pierce = !!has.tshape, vdp = !!has.box3x3, mass = has.line5 || has.line6 || has.blob, two = has.line4;
      var targets = mass ? aliveEnemies() : two ? [t].concat(aliveEnemies().filter(function (e) { return e !== t; }).slice(0, 1)) : [t];
      var raw = h.atk * hw * base * Math.pow(2.5, crossN) * cm * leadM * rowM * c7 * chM * enhX * orbAmpMult() * elemMastMult(ael) * (h.el2 ? dualMult() : 1) * openMult() * ovM * modeDmgMult(B.mode);
      if (PM && PM.heroMult) { var hmul = PM.heroMult(h, nRaw, combos, B); if (!hmul) continue; raw *= hmul; }
      var slot = document.querySelector('#teamRow .tslot[data-i="' + i + '"]');
      if (slot) { slot.classList.remove('atk'); void slot.offsetWidth; slot.classList.add('atk'); }
      tallyR[i] = (tallyR[i] || 0) + raw; ST('tallyOne', i, tallyR[i]);
      var from = ST('attack', i, enemyEl(targets[0])) || slot;
      for (var ti = 1; ti < targets.length; ti++) FX.spell(ael, from, enemyEl(targets[ti]));
      await FX.spell(ael, from, enemyEl(targets[0]));
      for (ti = 0; ti < targets.length; ti++) {
        var tt = targets[ti]; if (tt.hp <= 0) continue;
        var em = elemMult(ael, tt.el); if (pierce && em < 1) em = 1;
        var crit = Math.random() < h.crit + (pierce ? 0.25 : 0), scrit = crit && Math.random() < superCritChance(h);
        if (scrit) S.stats.superCrits = (S.stats.superCrits || 0) + 1;
        var dmg = raw * em * (em > 1 ? elemAmpMult() : 1) * (h.el2 ? elemAmpMult() : 1) * (crit ? critX() * (scrit ? superCritX() : 1) : 1) * (tt.boss ? 1 + XB('boss') / 100 : 1) * (tt.boss || /^(raid|wb|gaunt|graid|titan)$/.test(B.mode) ? bossMult() : 1) * execMult(tt);
        var kind = crit ? 'crit' : em > 1 ? 'weak' : em < 1 ? 'resist' : '';
        if (vdp && ((tt.shieldT > 0 && nSh < tt.shield) || tt.barrierT > 0)) kind = 'void';
        else if (tt.shieldT > 0 && nSh < tt.shield) { dmg = 0; kind = 'shield'; sfx('shield'); }
        else if (tt.barrierT > 0) { dmg *= (1 - tt.barrier); if (!crit) kind = 'resist'; }
        if (pierce && kind !== 'shield' && kind !== 'crit') kind = kind === 'void' ? 'void' : 'pierce';
        LT.hits.push({ hero: h.id, el: ael, target: tt.name, dmg: Math.round(dmg), kind: kind, mass: !!mass, two: !!two, vdp: vdp, pierce: pierce, crossN: crossN, targets: targets.length });
        if (dmg > 0) { sfx('hit', ael); if (crit) sfx('crit'); }
        hitEl = ael; await hitEnemy(tt, dmg, D.EL[ael].color, kind);
      }
      await sleep(70);
    }
    LT.fx = { extra: n - nRaw, enh: TF.enh, chg: TF.chg, hb: TF.hb, shd: TF.shd, cln: TF.cln, gld: TF.gold, blast: TF.blast, bombs: TF.bombs, nRaw: nRaw };
    var turnDmg = LT.hits.reduce(function (a, x) { return a + (x.dmg || 0); }, 0);
    ST('total', turnDmg, nRaw);
    if (turnDmg > 0 && lifestealPct() > 0 && B.hp > 0 && B.hp < B.max) { var lsH = Math.round(Math.min(B.max * 0.1, turnDmg * lifestealPct())); if (lsH > 0) { B.hp = Math.min(B.max, B.hp + lsH); FX.number(view, $('#hpbar'), '+' + fmt(lsH), 'heal'); renderHp(); } } // v4.3.0 Lifesteal Aura
    if (turnDmg > 0 && /^(realm|abyss|tower|vault|event)$/.test(B.mode)) S.stats.dpt = S.stats.dpt ? Math.round(S.stats.dpt * 0.9 + turnDmg * 0.1) : Math.round(turnDmg);
    setTimeout(function () { renderPatStrip(true); }, 1600);
    await endOfTurn();
  }
  var lastTurn = null;
  function patternEffects(pats, LT) {
    var crosses = pats.filter(function (c) { return c.pat === 'cross'; });
    if (crosses.length) {
      var pct = crosses.some(function (c) { return c.t === 'heal'; }) ? 0.35 : 0.25;
      B.dr = { pct: Math.max(pct, B.dr ? B.dr.pct : 0), t: 1 }; LT.dr = B.dr.pct;
      FX.number($('#view-battle'), $('#hpbar'), '🛡 ' + Math.round(B.dr.pct * 100) + '% DR', 'buff');
      renderHp();
    }
    if (pats.some(function (c) { return c.pat === 'lshape'; })) {
      var t = currentTarget(), broke = 0;
      aliveEnemies().forEach(function (e) {
        if (e.barrierT > 0) {
          if (e === t) { e.barrier = 0; e.barrierT = 0; } else e.barrier = e.barrier / 2;
          broke++; FX.number($('#arena'), enemyEl(e), e === t ? 'BARRIER BROKEN!' : 'BARRIER HALVED', 'buff');
        }
      });
      if (broke) { LT.broke = 'barrier'; sfx('crack'); }
      else {
        var lel = pats.filter(function (c) { return c.pat === 'lshape'; })[0].t, to = E.indexOf(lel), cleared = 0, now = performance.now();
        if (to > 5) to = 0;
        for (var r = 0; r < ROWS && cleared < 2; r++) for (var c = 0; c < COLS && cleared < 2; c++) if (grid[r][c] === JAM || grid[r][c] === POI) { grid[r][c] = to; flash[r + ',' + c] = now; cleared++; var q = cellClient(r, c); FX.burst(q.x, q.y, ['#ffffff', '#bff3ff'], 12, { speed: 4, layer: 'board' }); }
        if (cleared) LT.broke = 'orbs:' + cleared;
      }
      renderEnemies();
    }
  }
  async function hurtTeam(dmg, e) {
    dmg = Math.round(dmg * dmgTakenMult()); // v4.3.0 Guard Stance + Shield Wall
    if (B.dr && B.dr.t > 0) { dmg = Math.round(dmg * (1 - B.dr.pct)); FX.crossShield($('#hpbar'), B.dr.pct > 0.3); }
    B.hp = Math.max(0, B.hp - dmg); sfx('hurt'); if (e) ST('foeAct', B.enemies.indexOf(e)); ST('hurt', B.hp / B.max, dmg / B.max, e && e.el);
    var el = enemyEl(e); if (el) { el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge'); }
    FX.shake($('#view-battle'), 7);
    FX.number($('#view-battle'), $('#hpbar'), '-' + fmt(dmg), 'hurt');
    FX.burstAt($('#hpbar'), ['#ff4d4d', '#ffffff'], 14, { speed: 4 });
    renderHp();
  }
  async function enemyAct(e) {
    var it = e.intent;
    switch (it.t) {
      case 'atk': await hurtTeam(e.atk, e); break;
      case 'multi': for (var k = 0; k < 3 && B.hp > 0; k++) { await hurtTeam(e.atk * 0.45, e); await sleep(140); } break;
      case 'jam': placeOrbs(JAM, it.n); await hurtTeam(e.atk * 0.5, e); FX.banner($('#boardWrap'), '<b>Jammers!</b>', 'warn', 900); break;
      case 'poi': placeOrbs(POI, it.n); await hurtTeam(e.atk * 0.5, e); FX.banner($('#boardWrap'), '<b>Poison orbs!</b>', 'warn', 900); break;
      case 'shield': e.shield = it.n; e.shieldT = 3; sfx('shield'); FX.number($('#arena'), enemyEl(e), 'Combo Shield ' + it.n, 'shield'); break;
      case 'barrier': e.barrier = 0.75; e.barrierT = it.n + 1; sfx('shield'); FX.number($('#arena'), enemyEl(e), 'Barrier', 'shield'); break;
      case 'heal': var hv = Math.round(e.max * 0.15); e.hp = Math.min(e.max, e.hp + hv); FX.number($('#arena'), enemyEl(e), '+' + fmt(hv), 'heal'); sfx('heal'); break;
    }
    e.intent = nextIntent(e);
    renderEnemies();
  }
  async function endOfTurn() {
    B.turn++; tickSky();
    B.team.forEach(function (h) { if (h && h.cd > 0) h.cd--; });
    if (U('surge') && Math.random() < 0.025 * U('surge')) B.team.forEach(function (h) { if (h && h.cd > 0) h.cd--; }); // v4.3.0 Charge Surge
    if (!aliveEnemies().length) { if (B.dr) { B.dr = null; renderHp(); } await sleep(380); if (!B || B.over) return; await nextWave(); if (!B.over) phase = 'idle'; renderTeamRow(); return; }
    var EM = MODES[B.mode];
    if (EM && EM.beforeEnemies) {
      await EM.beforeEnemies(B);
      if (!B || B.over) return;
      if (B.hp <= 0) { defeat(); return; }
      if (!aliveEnemies().length) { await sleep(380); if (!B || B.over) return; await nextWave(); if (!B.over) phase = 'idle'; renderTeamRow(); return; }
    }
    for (var i = 0; i < B.enemies.length; i++) {
      var e = B.enemies[i]; if (e.hp <= 0 || e.noAct) continue;
      e.cd--;
      if (e.cd <= 0) {
        e.cd = e.cdMax;
        await enemyAct(e);
        await sleep(260);
        if (B.hp <= 0) { defeat(); return; }
      }
    }
    if (B.dr) { B.dr.t--; if (B.dr.t <= 0) B.dr = null; renderHp(); }
    B.enemies.forEach(function (e) {
      if (e.shieldT > 0) { e.shieldT--; if (!e.shieldT) e.shield = 0; }
      if (e.barrierT > 0) { e.barrierT--; if (!e.barrierT) e.barrier = 0; }
    });
    renderEnemies(); renderTeamRow();
    FX.fever(0);
    if (EM && EM.afterTurn) { await EM.afterTurn(B); if (!B || B.over) return; }
    phase = 'idle';
    save();
  }
  function bigCombo(n) {
    var tier = n >= 10 ? 'DIVINE' : n >= 8 ? 'FANTASTIC' : n >= 6 ? 'AMAZING' : 'GREAT';
    var d = document.createElement('div'); d.className = 'bigcombo t' + Math.min(4, Math.floor((n - 4) / 2) + 1);
    d.innerHTML = '<small>' + tier + '!</small>' + n + ' COMBO' + (n >= 7 ? ' ♡' : '');
    $('#comboLayer').appendChild(d); setTimeout(function () { d.remove(); }, 1300);
    var b = canvas.getBoundingClientRect();
    FX.burst(b.left + b.width / 2, b.top + b.height / 2, ['#ff8ac4', '#ffd54a', '#8af1ff', '#ffffff'], 20 + n * 4, { speed: 5 + n * 0.4, star: true, size: 3, g: 0.03 });
    FX.ring(b.left + b.width / 2, b.top + b.height * 0.42, n >= 7 ? '#ffd54a' : '#ff8ac4', 20, b.width * 0.7, 0.6, 6);
    FX.shake($('#boardWrap'), Math.min(10, 2 + n));
  }
  async function nextWave() {
    B.wave++;
    if (B.wave >= B.waves.length) { victory(); return; }
    B.enemies = B.waves[B.wave]; B.target = 0;
    var WM = MODES[B.mode]; if (WM && WM.onWave) { await WM.onWave(B); if (!B || B.over) return; }
    renderBattle();
    var boss = B.enemies.filter(function (e) { return e.boss; })[0];
    if (boss) await bossIntro(boss);
  }
  async function bossIntro(e) {
    phase = 'locked'; FX.fever(0);
    sfx('bossWarn');
    FX.bossAura(enemyEl(e), D.EL[e.el].color);
    var tag = B && B.mode === 'abyss' ? 'WARNING // ABYSS BOSS' : 'WARNING // REALM BOSS';
    await FX.bossEntrance(e.name, e.title || 'Realm Boss', ART.enemy(e), D.EL[e.el].color, { tag: tag });
    if (e.pre) for (var i = 0; i < e.pre.length; i++) {
      var p = e.pre[i];
      if (p.t === 'jam') placeOrbs(JAM, p.n);
      else if (p.t === 'poi') placeOrbs(POI, p.n);
      else if (p.t === 'shield') { e.shield = p.n; e.shieldT = 3; }
      else if (p.t === 'barrier') { e.barrier = 0.75; e.barrierT = p.n; }
      FX.number($('#arena'), enemyEl(e), p.t === 'jam' ? 'Preemptive: Jammers' : p.t === 'poi' ? 'Preemptive: Poison' : p.t === 'shield' ? 'Combo Shield ' + p.n : 'Barrier ' + p.n + 't', 'shield');
      sfx('shield');
      await sleep(450);
    }
    renderEnemies();
    if (B && !B.over) phase = 'idle';
  }

  // ================================================================ rewards
  function rollRarity(luck) {
    var R = D.GEAR.rar, tot = 0, lk = (luck || 0) + 0.3 * SU('gearAscend') + lootLuck(), ws = R.map(function (r, i) { var w = r.w * (1 + i * lk); tot += w; return w; });
    var x = Math.random() * tot;
    for (var i = 0; i < ws.length; i++) { x -= ws[i]; if (x <= 0) return i; }
    return 0;
  }
  function makeSanctumGear(setId, slot) {
    var setKey = (setId && D.SETS && D.SETS[setId]) ? setId : pick(['seraphic', 'astral']);
    var sl = slot || pick(['weapon', 'armor', 'charm']);
    var g = makeGear(sl, 4);
    g.set = setKey;
    g.main = Math.round(g.main * 1.35);
    if (g.sub) g.sub.v = Math.round(g.main * 0.45);
    var sn = D.SANCTUM_SETS && D.SANCTUM_SETS[setKey] && D.SANCTUM_SETS[setKey][sl];
    g.name = (D.SETS[setKey] ? D.SETS[setKey].name : 'Celestial') + ' ' + (sn || D.GEAR.slots[sl].name);
    return g;
  }
  function makeGear(slot, rar) {
    var G = D.GEAR, sd = G.slots[slot], R = G.rar[rar];
    var main = Math.round(R.main * (0.9 + Math.random() * 0.2) * gearAscMult());
    var subs = ['atk', 'hp', 'rcv'].filter(function (k) { return k !== sd.stat; });
    var g = { id: S.gearSeq++, slot: slot, rar: rar, stat: sd.stat, main: main, sub: rar >= 1 ? { k: pick(subs), v: Math.round(main * 0.4) } : null, crit: slot === 'charm' ? Math.round((rar + 1) * 2 * gearAscMult()) : 0,
      name: G.prefix[rar] + ' ' + pick(G.names[slot]) };
    return g;
  }
  // v4.1.0: 250-piece bag, optional auto-salvage of low drops, and a full bag trades its weakest spare piece for a rarer drop
  var autoLog = { n: 0, gold: 0, ess: 0, rep: 0 }, autoSess = { n: 0, gold: 0, ess: 0 }, autoT = null;
  function gearEff(g) { var m = 1 + temperPer() * (g.plus || 0); return { main: g.main * m, sub: g.sub ? g.sub.v * m : 0, crit: g.crit || 0 }; }
  function gearPower(g) { var e = gearEff(g); return e.main + 0.6 * e.sub + 2 * e.crit + (g.set ? 10 : 0); }
  function equippedMap() { var m = {}; for (var id in S.roster) { var eq = S.roster[id].eq; for (var k in eq) m[eq[k]] = id; } return m; }
  // v4.1.1: only pieces in the bag (not worn by a heroine) count toward the cap
  function bagCount() { var m = equippedMap(), n = 0; S.gear.forEach(function (g) { if (!m[g.id]) n++; }); return n; }
  function salvageEss(g) { return Math.round(2 * (g.rar + 1) * salvMult()); }
  function creditSalvage(g) { var y = { gold: salvageValue(g), ess: salvageEss(g) }; S.gold += y.gold; S.mats[ATTR[rnd(5)]] += y.ess; return y; }
  function noteAuto(y, replaced) {
    autoLog.gold += y.gold; autoLog.ess += y.ess; if (replaced) autoLog.rep++; else { autoLog.n++; autoSess.n++; autoSess.gold += y.gold; autoSess.ess += y.ess; }
    clearTimeout(autoT);
    autoT = setTimeout(function () {
      var p = [];
      if (autoLog.n) p.push('Auto-salvaged ' + autoLog.n + ' drop' + (autoLog.n > 1 ? 's' : ''));
      if (autoLog.rep) p.push('bag full: swapped out ' + autoLog.rep + ' weaker piece' + (autoLog.rep > 1 ? 's' : ''));
      if (p.length) toast(p.join(' · ') + ' · +' + fmt(autoLog.gold) + ' ● +' + autoLog.ess + ' Ess');
      autoLog = { n: 0, gold: 0, ess: 0, rep: 0 };
    }, 1400);
  }
  function addGear(g, opt) {
    var lv = S.gearAutoSalvage;
    if (!(opt && opt.manual) && typeof lv === 'number' && lv >= 0 && g.rar <= lv && g.rar < 4 && !g.set) { var ya = creditSalvage(g); noteAuto(ya); return { salvaged: ya.gold, ess: ya.ess, auto: true }; }
    if (bagCount() >= gearCap()) {
      var eqm = equippedMap(), weak = null;
      S.gear.forEach(function (x) { if (x.locked || eqm[x.id]) return; if (!weak || x.rar < weak.rar || (x.rar === weak.rar && gearPower(x) < gearPower(weak))) weak = x; });
      if (weak && g.rar > weak.rar) { var yr = creditSalvage(weak); S.gear.splice(S.gear.indexOf(weak), 1); S.gear.push(g); noteAuto(yr, true); return { added: true, replaced: weak, replacedGold: yr.gold }; }
      var yf = creditSalvage(g); return { salvaged: yf.gold, ess: yf.ess };
    }
    S.gear.push(g); return { added: true };
  }
  function salvageValue(g) { return Math.round(150 * Math.pow(g.rar + 1, 2) * (1 + S.highest * 0.1) * salvMult()); }
  function gainBond(id, n, out) {
    var e = S.roster[id]; if (!e || e.bond >= 10) return;
    e.bondXp += n * bondMult();
    while (e.bond < 10 && e.bondXp >= bondNeed(e.bond)) {
      e.bondXp -= bondNeed(e.bond); e.bond++;
      if (out) out.push(HERO[id].name + ' → Bond ' + e.bond + ' · ' + D.BOND_TITLES[e.bond - 1]);
    }
  }
  function bondLine(id) { var e = S.roster[id], tier = e.bond <= 3 ? 0 : e.bond <= 7 ? 1 : 2; return HERO[id].lines[tier]; }
  function grantXp(total) {
    var ups = []; total = Math.round(total * (1 + 0.1 * U('xp')) * xpGainMult());
    var capped = 0, inTeam = 0;
    team().forEach(function (id) { if (id) { inTeam++; if (S.roster[id].lvl >= capOf(id)) capped++; } });
    if (Core.onXp) Core.onXp(total * (0.35 + 0.65 * capped / Math.max(1, inTeam)));
    team().forEach(function (id) {
      if (!id) return;
      var o = S.roster[id], cap = capOf(id); if (o.lvl >= cap) return;
      o.xp += total;
      var before = o.lvl;
      while (o.lvl < cap && o.xp >= xpNeed(o.lvl)) { o.xp -= xpNeed(o.lvl); o.lvl++; }
      if (o.lvl >= cap) o.xp = 0;
      if (o.lvl > before) ups.push(HERO[id].name + ' Lv' + o.lvl);
    });
    return ups;
  }
  // ---------------------------------------------------------------- quests & achievements
  function ensureQuests() {
    if (S.quests.day === today()) return;
    var ids = D.QUESTS.map(function (q) { return q.id; }), seed = 0, td = today();
    for (var i = 0; i < td.length; i++) seed = (seed * 31 + td.charCodeAt(i)) % 9973;
    var list = [];
    while (list.length < 4) { var k = ids[(seed + list.length * 7) % ids.length]; seed = (seed * 17 + 3) % 9973; if (list.indexOf(k) < 0) list.push(k); }
    S.quests = { day: td, list: list, p: {}, claimed: {} };
  }
  function track(ev, n) {
    ensureQuests();
    S.quests.list.forEach(function (id) { var q = D.QUESTS.filter(function (x) { return x.id === id; })[0]; if (q && q.ev === ev) S.quests.p[id] = (S.quests.p[id] || 0) + n; });
    if (ev === 'skill') S.stats.skills++;
    trackers.forEach(function (f) { try { f(ev, n); } catch (e) { console.warn('tracker', e); } });
    updateBadges();
  }
  function achValue(k) {
    if (k === 'owned') return Object.keys(S.roster).length;
    if (k === 'max6') return Object.keys(S.roster).filter(function (id) { return S.roster[id].stars >= 6; }).length;
    if (k === 'mythics') return Object.keys(S.roster).filter(function (id) { return HERO[id].mythic; }).length;
    if (k === 'max7') return Object.keys(S.roster).filter(function (id) { return S.roster[id].stars >= 7; }).length;
    if (k === 'guildLvl') return S.guild ? S.guild.lvl : 0;
    if (k === 'paragon') return S.para.lvl;
    if (k === 'gaunt') return S.stats.gaunt || 0;
    if (k === 'maxBond') return Object.keys(S.roster).reduce(function (m, id) { return Math.max(m, S.roster[id].bond); }, 0);
    if (k === 'highest' || k === 'abyssBest' || k === 'pulls') return S[k];
    return S.stats[k] || 0;
  }
  function claimable() {
    ensureQuests();
    var n = 0;
    S.quests.list.forEach(function (id) { var q = D.QUESTS.filter(function (x) { return x.id === id; })[0]; if (q && !S.quests.claimed[id] && (S.quests.p[id] || 0) >= q.need) n++; }); // v2.3.6: quest defs added by later scripts (arenaq/towerq/eventq) are not registered yet during boot
    D.ACH.forEach(function (a) { if (!S.ach[a.id] && achValue(a.stat) >= a.need) n++; });
    return n;
  }
  function updateBadges() { var b = document.querySelector('#tabs [data-view="quests"]'); if (b) b.classList.toggle('badge', claimable() > 0); }

  // ---------------------------------------------------------------- victory / defeat
  var repeatT = null;
  function clearRepeat() { if (repeatT) { clearInterval(repeatT); repeatT = null; } }
  function victory() {
    B.over = true; phase = 'idle'; FX.fever(0);
    sfx('victory'); team().forEach(function (id) { if (id && S.roster[id]) S.roster[id].mst = (S.roster[id].mst || 0) + 1 + B.bossKills; }); winHooks.forEach(function (f) { try { f(B); } catch (e) { console.warn('win hook', e); } });
    var VM = MODES[B.mode];
    if (VM && VM.victory) { S.stats.wins++; track('win', 1); var vb = B; VM.victory(vb); save(); renderAll(); checkAch(); return; }
    var f = B.f, mode = B.mode, gems = 0, lines = [], first = false;
    if (mode === 'realm') {
      first = B.floor > S.highest;
      if (first) { S.highest = B.floor; gems = B.floor % 5 === 0 ? 60 : 20; }
      S.floor = Math.min(B.floor + 1, MAX_REALM, S.highest + 1);
    } else if (mode === 'abyss') {
      if (B.floor > S.abyssBest) { S.abyssBest = B.floor; gems = B.floor % 5 === 0 ? 40 : 10; first = true; }
      S.abyssSel = B.floor + 1;
    } else if (mode === 'vault') { S.vault.runs++; track('vault', 1); }
    gems = Math.round(gems * gemMult()); S.gems += gems;
    var clearGold = Math.round(45 * Math.pow(1.16, f - 1) * goldMult() * (mode === 'vault' ? 4 : 1) * (mode === 'realm' || mode === 'abyss' ? momentumMult() : 1));
    S.gold += clearGold; B.gold += clearGold;
    var matN = mode === 'vault' ? 25 + Math.floor(S.highest * 1.5) : 2 + ((B.floor - 1) % 5) + B.bossKills * 10 + (mode === 'abyss' ? Math.floor(B.floor / 3) : 0);
    matN = Math.round(matN * essMult() * (Math.random() < 0.02 * U('essdbl') ? 2 : 1)); S.mats[B.matEl] += matN;
    lines.push('<span class="rw gold">+' + fmt(B.gold) + ' ●</span>');
    lines.push('<span class="rw mat" style="--c:' + D.EL[B.matEl].color + '">+' + matN + ' ' + D.EL[B.matEl].name + ' Essence</span>');
    if (gems) lines.push('<span class="rw gems">+' + gems + ' ◆ first clear</span>');
    // gear drop
    var gearHtml = '';
    if (B.bossKills || Math.random() < Math.min(1, (mode === 'vault' ? 0.7 : 0.35) * dropMult())) {
      var sanctumDrop = ((mode === 'realm' && B.floor >= 26) || (mode === 'abyss' && B.floor >= 30)) && Math.random() < Math.min(0.95, (B.bossKills ? 0.7 : 0.22) + setChanceBonus());
      var g = sanctumDrop ? makeSanctumGear() : makeGear(pick(['weapon', 'armor', 'charm']), rollRarity(B.bossKills ? 1.2 : 0.2 + Math.min(1, f / 40)));
      var res = addGear(g), R = D.GEAR.rar[g.rar];
      gearHtml = '<div class="loot" style="--c:' + R.color + '"><span class="gico">' + D.GEAR.slots[g.slot].icon + '</span><div><b>' + g.name + '</b><small>' + R.name + ' ' + D.GEAR.slots[g.slot].name + ' · +' + g.main + '% ' + g.stat.toUpperCase() + (res.auto ? ' · auto-salvaged +' + fmt(res.salvaged) + '●' : res.salvaged ? ' · inventory full, salvaged +' + fmt(res.salvaged) + '●' : '') + '</small></div></div>';
    }
    if (mode === 'realm' || mode === 'abyss') B.xp = Math.round(B.xp * momentumMult());
    var ups = grantXp(B.xp), bonds = [];
    team().forEach(function (id) { if (id) gainBond(id, 1 + B.bossKills * 2, bonds); });
    S.stats.wins++; track('win', 1);
    save(); renderAll();
    var title = mode === 'abyss' ? 'Abyss depth ' + B.floor + ' cleared!' : mode === 'vault' ? 'Vault raided!' : B.realm.name + ' ' + (((B.floor - 1) % 5) + 1) + '/5 cleared!';
    var canNext = mode === 'realm' ? B.floor < MAX_REALM : mode === 'abyss';
    var vaultLeft = mode === 'vault' ? 3 - S.vault.runs : 1;
    showModal('<div class="result win"><div class="rbanner">VICTORY</div><h2>' + title + ' ♡</h2>' +
      '<div class="rewards">' + lines.join('') + '<span class="rw xp">+' + fmt(B.xp) + ' XP each</span></div>' + gearHtml +
      (ups.length ? '<p class="hint">Level up! ' + ups.join(', ') + '</p>' : '') +
      (bonds.length ? '<p class="bondup">♡ ' + bonds.join('<br>♡ ') + '</p>' : '') +
      '<div id="repeatNote" class="hint"></div>' +
      '<div class="modal-actions">' + (canNext ? '<button id="mNext" class="big">' + (mode === 'abyss' ? 'Dive deeper ▼' : 'Next Floor ▶') + '</button>' : '') +
      '<button id="mReplay" class="ghost"' + (vaultLeft <= 0 ? ' disabled' : '') + '>Replay</button><button id="mClose" class="ghost">Close</button></div></div>');
    if ($('#mNext')) $('#mNext').onclick = function () { closeModal(); if (mode === 'abyss') { sel.floor = B.floor + 1; startBattle('abyss', sel.floor); } else { S.floor = Math.min(MAX_REALM, B.floor + 1, S.highest + 1); startBattle('realm', S.floor); } };
    $('#mReplay').onclick = function () { closeModal(); if (mode === 'realm') S.floor = B.floor; startBattle(mode, B.floor); };
    $('#mClose').onclick = function () { clearRepeat(); closeModal(); endBattleUI(); };
    if (S.opts.autoRepeat && vaultLeft > 0) {
      var left = 3;
      $('#repeatNote').textContent = 'Auto-repeat in ' + left + 's… (close to cancel)';
      repeatT = setInterval(function () {
        left--;
        if (!$('#repeatNote') || $('#modal').classList.contains('hidden')) { clearRepeat(); return; }
        if (left <= 0) { clearRepeat(); var nb = mode === 'abyss' && $('#mNext') ? $('#mNext') : $('#mReplay'); nb.click(); return; }
        $('#repeatNote').textContent = 'Auto-repeat in ' + left + 's… (close to cancel)';
      }, 1000);
    }
    checkAch();
  }
  function defeat() {
    B.over = true; phase = 'idle';
    var DM = MODES[B.mode]; if (DM && DM.defeat) { DM.defeat(B); save(); renderAll(); return; }
    sfx('defeat');
    var ups = grantXp(Math.round(B.xp / 2));
    save(); renderAll();
    showModal('<div class="result lose"><div class="rbanner">DEFEAT</div><p>Your heroines retreat to the hot springs to recover.<br>Kept ' + fmt(B.gold) + ' ● gold, +' + fmt(Math.round(B.xp / 2)) + ' XP.</p>' +
      (ups.length ? '<p class="hint">Level up! ' + ups.join(', ') + '</p>' : '') +
      '<p class="hint">Tips: level &amp; evolve heroines, equip gear from the Forge, pick a helper whose leader skill fits your team, or use Hana / Aurelia to cleanse jammers and break shields.</p>' +
      '<div class="modal-actions"><button id="mRetry" class="big">Retry</button><button id="mClose" class="ghost">Close</button></div></div>');
    $('#mRetry').onclick = function () { closeModal(); startBattle(B.mode, B.floor); };
    $('#mClose').onclick = function () { closeModal(); endBattleUI(); };
  }
  function checkAch() { var n = claimable(); updateBadges(); if (n) toast('♡ ' + n + ' reward' + (n > 1 ? 's' : '') + ' ready in Quests'); }
  function endBattleUI() {
    B = null; phase = 'idle'; FX.fever(0);
    $('#retreatBtn').classList.add('hidden');
    renderBattle();
  }

  // ---------------------------------------------------------------- skills
  // ---------------------------------------------------------------- skill riders: skyfall buffs and orb effects (v2.2)
  var ELG = { fire: '🔥', water: '💧', wood: '🌿', light: '✨', dark: '🌙', heal: '♥' };
  function enhPer() { return FXK.enhPer * (1 + 0.05 * U('enhpow') + (B && B.pass ? B.pass.enh : 0)); }
  function computePass() {
    var p = { sky: {}, skyfx: {}, cut: 0, enh: 0 };
    B.leaders.forEach(function (L) {
      if (L.sky) L.sky.el.forEach(function (e) { p.sky[e] = (p.sky[e] || 0) + L.sky.pct / 100; });
      if (L.skyfx) p.skyfx[L.skyfx.fx] = (p.skyfx[L.skyfx.fx] || 0) + L.skyfx.pct / 100;
      if (L.cut) p.cut += L.cut / 100;
    });
    B.team.forEach(function (h) {
      if (!h) return; var a = h.aw || [];
      var n1 = awCount(a, 'skyel'); if (n1) p.sky[h.el] = (p.sky[h.el] || 0) + 0.04 * n1;
      var n2 = awCount(a, 'enhsky'); if (n2) p.skyfx.enh = (p.skyfx.enh || 0) + 0.03 * n2;
      p.cut += 0.12 * awCount(a, 'purify'); p.enh += 0.2 * awCount(a, 'fxpow');
    });
    var fr = 0.015 * U('fxrate'); if (fr) p.skyfx.enh = (p.skyfx.enh || 0) + fr;
    p.cut = Math.min(0.75, p.cut);
    return p;
  }
  function buffKey(f) { return f.k + ':' + (f.el ? f.el.join('+') : '') + ':' + (f.fx || '') + ':' + (f.what || ''); }
  function addBuff(f, src) {
    var key = buffKey(f), ex = null;
    if (!B.sky) B.sky = [];
    B.sky.forEach(function (b) { if (b.key === key) ex = b; });
    if (ex) { ex.turns = Math.max(ex.turns, f.turns); ex.pct = Math.max(ex.pct, f.pct); ex.src = src; }
    else B.sky.push({ key: key, kind: f.k, el: f.el, fx: f.fx, what: f.what, pct: f.pct, turns: f.turns, src: src });
    renderSky();
  }
  function tickSky() { if (!B || !B.sky || !B.sky.length) return; B.sky.forEach(function (b) { b.turns--; }); B.sky = B.sky.filter(function (b) { return b.turns > 0; }); renderSky(); }
  function buffText(b) {
    if (b.kind === 'sky') return '+' + Math.round(b.pct + skyAmp() * 100) + '% ' + b.el.map(function (e) { return D.EL[e].name; }).join(' & ') + ' skyfall';
    if (b.kind === 'skyfx') return '+' + b.pct + '% ' + OB.DEF[b.fx].name + ' skyfall' + (b.el ? ' (' + b.el.map(function (e) { return D.EL[e].name; }).join('/') + ')' : '');
    return b.what === 'heal' ? 'Heal-orb skyfall −' + b.pct + '%' : 'Enemy Jammer/Poison −' + b.pct + '%';
  }
  function renderSky() {
    var bar = $('#skyBar'); if (!bar) return;
    var live = B && !B.over, act = live ? (B.sky || []) : [], html = '';
    act.forEach(function (b) {
      var col, lab;
      if (b.kind === 'sky') { col = D.EL[b.el[0]].color; lab = b.el.map(function (e) { return ELG[e] || ''; }).join('') + ' +' + Math.round(b.pct + skyAmp() * 100) + '%'; }
      else if (b.kind === 'skyfx') { col = OB.DEF[b.fx].color; lab = OB.DEF[b.fx].icon + ' +' + b.pct + '%'; }
      else { col = '#9fe8c8'; lab = (b.what === 'heal' ? '♥' : '☠') + ' −' + b.pct + '%'; }
      html += '<span class="skchip" style="--c:' + col + '" title="' + buffText(b) + ' · ' + b.turns + ' turn' + (b.turns === 1 ? '' : 's') + ' left (' + (b.src || '') + ')"><i>' + lab + '</i><b>' + b.turns + 'T</b></span>';
    });
    if (live && B.pass) {
      var bits = [];
      for (var e in B.pass.sky) bits.push((ELG[e] || '') + ' +' + Math.round((B.pass.sky[e] + skyAmp()) * 100) + '%');
      for (var f in B.pass.skyfx) bits.push(OB.DEF[f].icon + ' +' + Math.round(B.pass.skyfx[f] * 100) + '%');
      if (B.pass.cut) bits.push('☠ −' + Math.round(jpCut() * 100) + '%');
      if (bits.length) html += '<span class="skchip pas" title="Always on, from leader skills, awakenings and upgrades: ' + bits.join(', ') + '"><i>∞ ' + bits.slice(0, 3).join(' ') + '</i></span>';
    }
    bar.innerHTML = html;
    bar.classList.toggle('on', act.length > 0);
  }
  function shuffled(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fxFlashAt(p, key, i) {
    var q = cellClient(p[0], p[1]), col = OB.DEF[key] ? OB.DEF[key].color : '#fff';
    flash[p[0] + ',' + p[1]] = performance.now();
    setTimeout(function () { FX.burst(q.x, q.y, [col, '#ffffff'], 10, { speed: 3, star: true, layer: 'board' }); FX.ring(q.x, q.y, col, 3, canvas.getBoundingClientRect().width / COLS * 0.9, 0.45, 3, 'board'); }, i * 55);
  }
  // convert n orbs into effect orbs; from = element names to prefer. Returns how many were changed.
  function applyOrbFx(key, n, from) {
    n += Math.floor(PU('fxplus') / 2);
    var id = FXID[key], fromIdx = from ? from.map(function (e) { return E.indexOf(e); }) : null, pri = [], rest = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var t = grid[r][c];
      if (t == null || t > 5 || fxg[r][c] === id) continue;
      if (key !== 'lock' && fxg[r][c] === 2) continue;
      var free = !fxg[r][c];
      if (!fromIdx || fromIdx.indexOf(t) >= 0) (free ? pri : rest).push([r, c]); else if (free) rest.push([r, c]);
    }
    var cand = shuffled(pri).concat(shuffled(rest)).slice(0, n);
    cand.forEach(function (p, i) { fxg[p[0]][p[1]] = id; fxFlashAt(p, key, i); });
    return cand.length;
  }
  function applyWild(n) {
    n += Math.floor(PU('fxplus') / 2);
    var cand = [], have = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) { var t = grid[r][c]; if (t === WILD) have++; else if (t != null && t <= 5 && fxg[r][c] !== 2) cand.push([r, c]); }
    var take = shuffled(cand).slice(0, Math.max(0, Math.min(n, FXK.wildMax - have)));
    take.forEach(function (p, i) { grid[p[0]][p[1]] = WILD; fxg[p[0]][p[1]] = 0; bt[p[0]][p[1]] = 0; fxFlashAt(p, 'wild', i); });
    return take.length;
  }
  async function applySkillFx(sk, h) {
    if (!sk.fx || !sk.fx.length || !B || B.over) return;
    var name = HERO[h.id].name, lines = [];
    sk.fx.forEach(function (f) {
      if (f.k === 'sky' || f.k === 'skyfx' || f.k === 'cut') { addBuff(f, name); lines.push(buffText({ kind: f.k, el: f.el, fx: f.fx, what: f.what, pct: f.pct }) + ' · ' + f.turns + 'T'); }
      else if (f.k === 'orb') { var cnt = applyOrbFx(f.fx, f.n, f.from); lines.push(cnt + ' ' + OB.DEF[f.fx].name + ' orb' + (cnt === 1 ? '' : 's')); }
      else if (f.k === 'wild') { var w = applyWild(f.n); lines.push(w + ' Prism orb' + (w === 1 ? '' : 's')); }
    });
    sfx('shield');
    FX.banner($('#boardWrap'), '<small>' + name + '</small><b>' + lines.join(' · ') + '</b>', 'lead', 1500);
    await sleep(320);
  }
  function supportUseful(sk) {
    return (sk.fx || []).some(function (f) { if (f.k === 'orb' || f.k === 'wild') return true; var key = buffKey(f); return !(B.sky || []).some(function (b) { return b.key === key; }); });
  }

  async function useSkill(i) {
    if (!B || B.over || phase !== 'idle') return;
    var h = B.team[i]; if (!h || h.cd > 0) return;
    var d = hv(h.id, h.helper ? null : S.roster[h.id]), sk = d.skill; skillAwk = d.awakened ? 1.25 : 1;
    phase = 'locked';
    h.cd = sk.cd; ST('skill', i);
    track('skill', 1);
    renderTeamRow();
    sfx('cutin');
    await FX.cutIn($('#view-battle'), ART.portrait(d), d.name, sk.name, D.EL[d.el].color, { hero: d, quote: (d.lines && d.lines[0]) || '' });
    var now = performance.now(), r, c, slotEl = document.querySelector('#teamRow .tslot[data-i="' + i + '"]'), cwv = canvas.getBoundingClientRect().width / COLS;
    var origin = slotEl ? (function (b) { return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })(slotEl.getBoundingClientRect()) : null, wave = [];
    if (sk.type === 'change') {
      var from = sk.from.map(function (x) { return E.indexOf(x); }), to = E.indexOf(sk.to);
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (from.indexOf(grid[r][c]) >= 0) { grid[r][c] = to; flash[r + ',' + c] = now; wave.push(cellClient(r, c)); }
      FX.orbWave(wave, sk.to, origin, cwv);
      if (sk.to2) { var f2 = sk.from2.map(function (x) { return E.indexOf(x); }), t2 = E.indexOf(sk.to2), w2 = []; for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (f2.indexOf(grid[r][c]) >= 0) { grid[r][c] = t2; flash[r + ',' + c] = now; w2.push(cellClient(r, c)); } FX.orbWave(w2, sk.to2, origin, cwv); }
    } else if (sk.type === 'board') {
      newBoard(sk.types, true);
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) { flash[r + ',' + c] = now; wave.push(cellClient(r, c)); }
      FX.orbWave(wave, d.el, origin, cwv);
      var bb2 = canvas.getBoundingClientRect(); FX.nova(bb2.left + bb2.width / 2, bb2.top + bb2.height / 2, d.el, bb2.width * 0.5);
    } else if (sk.type === 'shuffle') {
      newBoard(null, true);
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) { fall[r][c] = (ROWS - r) * cell * 0.6 + 10; fv[r][c] = 0; }
    } else if (sk.type === 'heal') {
      var amt = Math.round(B.max * sk.pct * skillPowMult()); B.hp = Math.min(B.max, B.hp + amt); sfx('heal');
      FX.number($('#view-battle'), $('#hpbar'), '+' + fmt(amt), 'heal'); renderHp();
      FX.healFx($('#hpbar')); var hb = $('#hpbar').getBoundingClientRect(); FX.nova(hb.left + hb.width / 2, hb.top, 'heal', hb.width * 0.4);
    } else if (sk.type === 'delay') {
      B.enemies.forEach(function (e) { if (e.hp > 0) e.cd += sk.turns; }); renderEnemies();
      var ab = $('#arena').getBoundingClientRect(); FX.nova(ab.left + ab.width / 2, ab.top + ab.height / 2, d.el, ab.width * 0.45);
      B.enemies.forEach(function (e) { var ee = enemyEl(e); if (ee && e.hp > 0) FX.charge(ee.querySelector('.eart'), '#b38cff'); });
    } else if (sk.type === 'nuke' || sk.type === 'break') {
      if (sk.type === 'break') B.enemies.forEach(function (e) { e.shield = 0; e.shieldT = 0; e.barrier = 0; e.barrierT = 0; });
      var t = currentTarget();
      if (t) { hitEl = h.el; ST('attack', i, enemyEl(t)); await FX.spell(h.el, slotEl, enemyEl(t)); var tb = enemyEl(t).getBoundingClientRect(); FX.nova(tb.left + tb.width / 2, tb.top + tb.height / 2, h.el, tb.width); sfx('hit', h.el); await hitEnemy(t, h.atk * sk.mult * skillPowMult() * elemMult(h.el, t.el), D.EL[h.el].color, elemMult(h.el, t.el) > 1 ? 'weak' : 'crit', 120); }
      if (!aliveEnemies().length) { await sleep(450); await nextWave(); }
    }
    if (B && !B.over) await applySkillFx(sk, h);
    skillAwk = 1;
    if (B && !B.over && Math.random() < skillEchoChance()) { h.cd = 0; FX.number($('#view-battle'), $('#hpbar'), '↻ Skill Echo!', 'buff'); } // v4.3.0: the skill is ready to cast again
    renderTeamRow(); renderEnemies(); renderSky();
    await sleep(200);
    if (phase === 'locked') phase = 'idle';
  }
  function tryAutoSkill() {
    if (!S.opts.autoSkills || !B || B.over || phase !== 'idle') return false;
    var t = currentTarget(); if (!t) return false;
    var hpP = B.hp / B.max;
    for (var i = 0; i < B.team.length; i++) {
      var h = B.team[i]; if (!h || h.cd > 0) continue;
      var sk = HERO[h.id].skill, go = false;
      if (sk.type === 'heal') go = hpP < 0.55;
      else if (sk.type === 'break') go = t.shieldT > 0 || t.barrierT > 0 || t.boss;
      else if (sk.type === 'nuke') go = true;
      else if (sk.type === 'delay') go = B.enemies.some(function (e) { return e.hp > 0 && e.cd <= 1; });
      else if (sk.type === 'board') go = true;
      else if (sk.type === 'support') go = supportUseful(sk);
      else if (sk.type === 'change') { var from = sk.from.map(function (x) { return E.indexOf(x); }), cnt = 0; grid.forEach(function (row) { row.forEach(function (v) { if (from.indexOf(v) >= 0) cnt++; }); }); go = cnt >= 4; }
      if (go) { useSkill(i); return true; }
    }
    return false;
  }

  // ================================================================ rendering
  function renderTop() {
    $('#gold').textContent = fmt(S.gold);
    $('#gems').textContent = fmt(S.gems);
    $('#souls').textContent = fmt(S.souls);
    $('#soulPill').classList.toggle('hidden', !S.souls && !S.rebirths);
    var ir = idleRate(); $('#rate').textContent = ir < 100 ? ir.toFixed(1) : fmt(ir);
    var A = AU && AU.opts; if (A) { $('#muteBtn').classList.toggle('off', !A.sfx); $('#muteBtn').setAttribute('aria-pressed', !!A.sfx); $('#bgmBtn').classList.toggle('off', !A.bgm); $('#bgmBtn').setAttribute('aria-pressed', !!A.bgm); }
  }
  // v3: regular foes and rival heroines render as transparent cutouts; boss paintings fill the stage behind a soft vignette
  function enemyArt(e) {
    if (!e.art) return ART.enemy(e);
    var m = /assets\/enemies\/([\w-]+)\.jpg/.exec(e.art), hero = /assets\/heroes\//.test(e.art);
    if (m) return '<img class="cut" src="assets/enemies/cut/' + m[1] + '.webp?v=' + VERSION + '" alt="" draggable="false" onerror="this.onerror=null;this.className=\'scene\';this.src=\'' + e.art + '\'">';
    return '<img class="' + (hero ? 'cut rival' : 'scene') + '" src="' + (hero ? ART.bust(e.art) : e.art) + '" alt="" draggable="false">';
  }
  function statusChips(e) {
    var s = '';
    if (e.shieldT > 0) s += '<span class="chip shd">◇ ' + e.shield + '+ combos · ' + e.shieldT + 't</span>';
    if (e.barrierT > 0) s += '<span class="chip bar">◈ -75% · ' + e.barrierT + 't</span>';
    if (e.enraged) s += '<span class="chip enr">ENRAGED</span>';
    return s;
  }
  function renderEnemies() {
    var box = $('#enemies'), bb = $('#bossBar');
    if (!B) { box.innerHTML = ''; bb.classList.add('hidden'); $('#arena').classList.remove('hasboss'); return; }
    var t = currentTarget();
    var key = String(B.wave) + ':' + B.id;
    if (box.children.length !== B.enemies.length || box.dataset.wave !== key) {
      box.dataset.wave = key;
      box.className = 'n' + B.enemies.length;
      box.innerHTML = B.enemies.map(function (e, i) {
        return '<div class="enemy' + (e.boss ? ' boss' : '') + ' enter" data-i="' + i + '" style="--c:' + D.EL[e.el].color + ';animation-delay:' + (i * 0.08) + 's">' +
          '<div class="ecd"></div><div class="eart">' + enemyArt(e) + '</div><div class="estat"></div>' +
          '<div class="eplate"><div class="ename"></div><div class="ehp"><s></s><div></div></div><div class="eint"></div></div></div>';
      }).join('');
      box.querySelectorAll('.enemy').forEach(function (n) {
        n.addEventListener('click', function () { if (B) { B.target = +n.dataset.i; sfx('click'); renderEnemies(); } });
      });
    }
    var boss = null;
    B.enemies.forEach(function (e, i) {
      var n = box.children[i]; if (!n) return;
      if (e.boss) boss = e;
      n.classList.toggle('dead', e.hp <= 0);
      n.classList.toggle('target', e === t && aliveEnemies().length > 1);
      n.classList.toggle('shielded', e.shieldT > 0 || e.barrierT > 0);
      n.classList.toggle('enraged', e.enraged);
      n.querySelector('.ename').innerHTML = elDot(e.el) + e.name;
      var bar = n.querySelector('.ehp div');
      bar.style.width = (e.hp / e.max * 100) + '%'; n.querySelector('.ehp s').style.width = (e.hp / e.max * 100) + '%';
      var cd = n.querySelector('.ecd'); cd.textContent = e.cd; cd.classList.toggle('soon', e.cd <= 1);
      n.querySelector('.eint').innerHTML = e.hp > 0 ? intentHtml(e) : '';
      n.querySelector('.estat').innerHTML = e.hp > 0 ? statusChips(e) : '';
    });
    $('#arena').classList.toggle('hasboss', !!boss);
    if (boss) {
      bb.classList.remove('hidden');
      var p = boss.hp / boss.max, ph = p > 0.6 ? 1 : p > 0.3 ? 2 : 3;
      bb.innerHTML = '<div class="bb-name"><b>' + boss.name + '</b> <small>' + boss.title + '</small><span class="ph">' + (boss.phaseTxt || ('Phase ' + ph + '/3')) + '</span></div>' +
        '<div class="bb-bar"><s style="width:' + (boss._ghost == null ? p * 100 : boss._ghost) + '%"></s><div class="bb-fill" style="width:' + (p * 100) + '%;background:' + D.EL[boss.el].color + '"></div>' + (boss.ticks || [30, 60]).map(function (x) { return '<i style="left:' + x + '%"></i>'; }).join('') + '<span>' + fmt(boss.hp) + ' / ' + fmt(boss.max) + '</span></div>';
      (function (pp) { var g = bb.querySelector('.bb-bar s'); if (g) { void g.offsetWidth; g.style.width = pp + '%'; } boss._ghost = pp; })(p * 100);
    } else bb.classList.add('hidden');
  }
  function renderHp() {
    if (!B) { $('#hpfill').style.width = '100%'; $('#hptext').textContent = ''; var bd0 = $('#drBadge'); if (bd0) { bd0.textContent = ''; bd0.className = ''; } $('#hpbar').classList.remove('dr'); return; }
    var p = B.hp / B.max;
    $('#hpfill').style.width = (p * 100) + '%'; if ($('#hpghost')) $('#hpghost').style.width = (p * 100) + '%';
    $('#hpfill').classList.toggle('low', p < 0.3);
    $('#hptext').textContent = fmt(B.hp) + ' / ' + fmt(B.max);
    var bd = $('#drBadge'); if (bd) { bd.textContent = B.dr ? '🛡 ' + Math.round(B.dr.pct * 100) + '% DR' : ''; bd.className = B.dr ? 'on' : ''; }
    $('#hpbar').classList.toggle('dr', !!B.dr);
  }
  function foil(st) { return ' foil' + Math.min(7, Math.max(3, st)); }
  function renderTeamRow() {
    var row = $('#teamRow'), t = team(), h = curHelper();
    var slots = t.concat([h ? h.id : null]);
    row.innerHTML = slots.map(function (id, i) {
      if (!id) return '<div class="tslot empty' + (i === 5 ? ' helper' : '') + '">' + (i === 5 ? '<small>Helper</small>' : '') + '</div>';
      var bh = B && B.team[i], cd = bh ? bh.cd : null, e = i === 5 ? h.e : S.roster[id], d = hv(id, e);
      var ready = bh && cd === 0 && !B.over;
      return '<div class="tslot' + foil(e.stars) + (ready ? ' ready' : '') + (i === 5 ? ' helper' : '') + '" data-i="' + i + '" style="--c:' + D.EL[d.el].color + '">' +
        ART.portrait(d) + (d.el2 ? '<span class="elb duo" style="--e1:' + D.EL[d.el].color + ';--e2:' + D.EL[d.el2].color + '"></span>' : elDot(d.el)) + (i === 0 ? '<span class="lead">L</span>' : i === 5 ? '<span class="lead h">H</span>' : '') +
        (bh && !ready ? '<i class="cdm" style="--p:' + Math.round(100 * (1 - Math.min(1, cd / Math.max(1, d.skill.cd)))) + '%"></i>' : '') +
        '<div class="cd">' + (bh ? (ready ? 'SKILL' : cd) : 'Lv' + e.lvl) + '</div></div>';
    }).join('');
    row.querySelectorAll('.tslot[data-i]').forEach(function (n) {
      n.addEventListener('click', function () {
        var i = +n.dataset.i, id = i === 5 ? h && h.id : t[i];
        if (B && !B.over) { if (B.team[i] && B.team[i].cd === 0) useSkill(i); else if (B.team[i]) { var sk = HERO[B.team[i].id].skill; toast(sk.name + ': ' + sk.desc + ' (CD ' + B.team[i].cd + ')'); } }
        else if (i === 5) toast('Helper from ' + h.owner + ': ' + HERO[h.id].lead.name + ' — ' + leadDesc(h.id, h.e));
        else if (id && Core.heroModal) Core.heroModal(id);
      });
    });
  }
  function selLabel() {
    if (MODES[sel.mode] && MODES[sel.mode].label) return MODES[sel.mode].label(sel.floor);
    if (sel.mode === 'abyss') return { title: 'Endless Abyss · Depth ' + sel.floor, realm: D.REALMS[(sel.floor - 1) % 5], boss: sel.floor % 5 === 0 };
    if (sel.mode === 'vault') { var el = ATTR[new Date().getDay() % 5]; return { title: 'Daily Vault · ' + D.EL[el].name + ' Essence', realm: D.REALMS[ATTR.indexOf(el)], boss: false }; }
    var r = realmOf(S.floor), fi = ((S.floor - 1) % 5) + 1;
    return { title: r.name + ' · ' + fi + '/5', realm: r, boss: fi === 5 };
  }
  function renderBattle() {
    var L = selLabel(), realm = B ? B.realm : L.realm;
    var vb = $('#view-battle');
    FX.ambient(realm.id);
    if (vb.dataset.bg !== realm.bg) { vb.dataset.bg = realm.bg; vb.style.setProperty('--bg', 'url("' + new URL(realm.bg, location.href).href + '")'); }
    var LM = MODES[sel.mode];
    var lab = B && MODES[B.mode] ? MODES[B.mode].label(B.floor).title : B ? (B.mode === 'abyss' ? 'Abyss · Depth ' + B.floor : B.mode === 'vault' ? 'Daily Vault' : B.realm.name + ' · ' + (((B.floor - 1) % 5) + 1) + '/5') : L.title;
    $('#floorLabel').innerHTML = lab + ((B ? B.waves.length && B.waves[B.waves.length - 1][0].boss : L.boss) ? ' <span class="bosstag">BOSS</span>' : '');
    $('#waveLabel').textContent = B ? 'Wave ' + (B.wave + 1) + '/' + B.waves.length + ' · Turn ' + (B.turn + 1) + (MODES[B.mode] && MODES[B.mode].waveExtra ? MODES[B.mode].waveExtra(B) : '') : LM ? (L.sub || '') : (sel.mode === 'realm' ? 'Cleared ' + S.highest + '/' + MAX_REALM + ' floors' : sel.mode === 'abyss' ? 'Best depth ' + S.abyssBest : 'Runs left today: ' + (S.vault.day === today() ? 3 - S.vault.runs : 3));
    var inB = B && !B.over;
    $('#prevFloor').disabled = !!inB || sel.mode === 'vault' || !!LM || (sel.mode === 'realm' ? S.floor <= 1 : sel.floor <= 1);
    $('#nextFloor').disabled = !!inB || sel.mode === 'vault' || !!LM || (sel.mode === 'realm' ? S.floor >= Math.min(MAX_REALM, S.highest + 1) : sel.floor >= S.abyssBest + 1);
    $('#repeatBtn').classList.toggle('on', !!S.opts.autoRepeat);
    $('#repeatBtn').setAttribute('aria-pressed', !!S.opts.autoRepeat);
    if (!B) {
      $('#boardOverlay').classList.remove('hidden');
      $('#ovTitle').textContent = L.title + (L.boss ? ': Boss' : '');
      var bossName = L.boss ? (sel.mode === 'realm' ? D.BOSSES[L.realm.boss].name + ', ' + D.BOSSES[L.realm.boss].title : 'A random Realm Boss') : '';
      if (L.desc) $('#ovSub').innerHTML = L.desc + '<br><button class="small ghost" id="ovBack">↩ Back to Realms</button>'; else $('#ovSub').innerHTML = (bossName ? '<b class="bosstag">BOSS</b> ' + bossName + '<br>' : '') + (bossName ? 'Watch its intent under the health bar.' : S.highest < 3 ? 'Drag one orb through the others to line up 3 or more.' : '');
      var hs = helpers();
      $('#ovHelpers').innerHTML = '<small>Helper</small>' + hs.map(function (h, i) {
        return '<button class="hchip' + (S.helper === i ? ' on' : '') + '" data-h="' + i + '" title="' + leadDesc(h.id, h.e).replace(/"/g, '') + '">' + ART.portrait(HERO[h.id]) + '<span><b>' + HERO[h.id].name + '</b><i>' + HERO[h.id].lead.name + '</i></span></button>';
      }).join('') + '<button class="hchip none' + (S.helper < 0 ? ' on' : '') + '" data-h="-1">None</button>';
      $('#ovHelpers').querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () { S.helper = +b.dataset.h; sfx('click'); save(); renderBattle(); }; });
      $('#ovPresets').innerHTML = '<small>Team</small>' + [0, 1, 2].map(function (i) { return '<button class="pchip' + (S.pi === i ? ' on' : '') + '" data-p="' + i + '">' + (i + 1) + '</button>'; }).join('');
      $('#ovPresets').querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.pi = +b.dataset.p; sfx('click'); save(); renderAll(); }; });
      var hl = curHelper();
      $('#ovLead').innerHTML = (team()[0] ? '<b>' + HERO[team()[0]].lead.name + '</b>: ' + leadDesc(team()[0], S.roster[team()[0]]) : 'No leader') + (hl ? '<br><b>' + HERO[hl.id].lead.name + '</b> (helper): ' + leadDesc(hl.id, hl.e) : '');
      $('#enemies').innerHTML = ''; $('#enemies').dataset.wave = '';
    }
    renderEnemies(); renderHp(); renderTeamRow(); renderSky(); ST('sync', B, sel, realm, L);
    Core.hooks.forEach(function (fn) { try { fn(B, sel); } catch (e) { console.warn(e); } });
  }

  // ================================================================ modal / toast / views
  function showModal(html, cls) { if (window.OSLive2D) window.OSLive2D.destroyIn($('#modalBody')); $('#modalBody').innerHTML = html; $('#modalBody').className = 'modal-card ' + (cls || ''); $('#modal').classList.remove('hidden'); $('#modalBody').scrollTop = 0; ST('modal', $('#modalBody'), B); }
  function closeModal() { if (window.OSLive2D) window.OSLive2D.destroyIn($('#modalBody')); $('#modal').classList.add('hidden'); }
  var toastT;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  var VIEWS = {}, currentView = 'battle';
  function switchView(v) {
    currentView = v;
    ['battle', 'hub', 'realms', 'heroines', 'summon', 'forge', 'quests'].forEach(function (x) { $('#view-' + x).classList.toggle('hidden', x !== v); });
    $$('#tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.view === v); });
    if (v === 'battle') resize();
    renderAll();
    window.scrollTo(0, 0);
    ST('view', v);
  }
  function renderAll() {
    xbCache = null;
    renderTop(); renderBattle(); updateBadges();
    if (VIEWS[currentView]) VIEWS[currentView]();
    Core.viewHooks.forEach(function (fn) { try { fn(currentView); } catch (e) { console.warn(e); } });
  }
  $$('#tabs button').forEach(function (b) { b.addEventListener('click', function () { sfx('click'); switchView(b.dataset.view); }); });
  $('#startBtn').onclick = function () { sfx('click'); startBattle(); };
  $('#prevFloor').onclick = function () { if (sel.mode === 'realm') { if (S.floor > 1) S.floor--; } else if (sel.mode === 'abyss' && sel.floor > 1) sel.floor--; sfx('click'); renderBattle(); };
  $('#nextFloor').onclick = function () { if (sel.mode === 'realm') { if (S.floor < Math.min(MAX_REALM, S.highest + 1)) S.floor++; } else if (sel.mode === 'abyss' && sel.floor < S.abyssBest + 1) sel.floor++; sfx('click'); renderBattle(); };
  $('#repeatBtn').onclick = function () { S.opts.autoRepeat = !S.opts.autoRepeat; save(); sfx('click'); renderBattle(); toast('Auto-repeat ' + (S.opts.autoRepeat ? 'ON: cleared floors replay automatically' : 'OFF')); };
  $('#retreatBtn').onclick = function () {
    if (!B || (phase !== 'idle' && !B.over)) return;
    if (B.over) { endBattleUI(); return; }
    B.over = true; save(); endBattleUI(); toast('Retreated. Gold earned is kept.');
  };
  $('#muteBtn').onclick = function () { AU.unlock(); AU.set('sfx', !AU.opts.sfx); renderTop(); };
  $('#bgmBtn').onclick = function () { AU.unlock(); AU.set('bgm', !AU.opts.bgm); renderTop(); toast('Music ' + (AU.opts.bgm ? 'ON' : 'OFF')); };
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' && !document.getElementById('mNext') && !document.getElementById('mRetry') && !document.querySelector('#modalBody .noclose')) closeModal(); });
  window.addEventListener('resize', resize);
  var hiddenAt = 0, hiddenMark = null;
  function battleMark() { return B ? [B.id, B.turn, B.wave, !!B.over] : null; }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); hiddenMark = battleMark(); save(); return; }
    // If the tab was hidden but its timers kept running (battles progressed), S.last is recent and nothing is simulated.
    // If the loop was throttled / the PC slept, measure from the moment it was hidden.
    if (hiddenAt && Date.now() - hiddenAt >= 60000 && JSON.stringify(battleMark()) === JSON.stringify(hiddenMark) && hiddenAt < (S.last || 0)) S.last = hiddenAt;
    hiddenAt = 0;
    returnFromAway();
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) returnFromAway(); });
  // v2.3.1: back from a hidden tab / sleeping PC. If the battle on screen is still running (loop throttled while hidden),
  // the offline simulation covers the hidden time, including that battle.
  function returnFromAway() {
    var away = (Date.now() - (S.last || Date.now())) / 1000, live = !!(B && !B.over && S.autoRun && S.autoRun.st === 'battle');
    if (!applyOffline(true)) return;
    if (away >= 60 && live && lastAutoRes) {
      B.over = true; phase = 'idle';
      try { OSCore.clearRepeat && OSCore.clearRepeat(); } catch (e) { }
      endBattleUI();
      showModal(lastOfflineHtml);
      $('#oClose').onclick = closeModal;
    }
  }
  window.addEventListener('beforeunload', save);
  window.addEventListener('pagehide', save);
  // v2.3.2: mobile browsers can discard the board canvas or stall the draw loop while the page is frozen.
  function kickRender() {
    // Android can drop the pixels of offscreen canvases while the page is frozen; cached orb sprites then draw blank.
    orbCache = {}; slotSpr = null; drawnSig = null;
    if (!grid.length || !grid[0] || grid[0].length < COLS) { try { newBoard(); } catch (e) { } }
    try { resize(); } catch (e) { }
    if (Date.now() - lastFrameAt > 1500) { lastFrameAt = Date.now(); requestAnimationFrame(frame); }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { kickRender(); setTimeout(kickRender, 300); } });
  window.addEventListener('pageshow', function () { kickRender(); setTimeout(kickRender, 300); if (!document.hidden) returnFromAwaySoon(); });
  window.addEventListener('focus', function () { kickRender(); returnFromAwaySoon(); });
  document.addEventListener('resume', function () { kickRender(); returnFromAwaySoon(); });
  var awaySoonT = 0;
  function returnFromAwaySoon() { clearTimeout(awaySoonT); awaySoonT = setTimeout(function () { if (bootedOffline) returnFromAway(); }, 50); }
  setInterval(function () { if (!document.hidden && Date.now() - lastFrameAt > 3000) { lastFrameAt = Date.now(); requestAnimationFrame(frame); } }, 2000);
  var bootedOffline = false;

  // idle income
  var lastTick = Date.now();
  setInterval(function () {
    var now = Date.now(), dt = (now - lastTick) / 1000; lastTick = now;
    if (dt > 0 && dt < 5) { S.gold += idleRate() * dt; renderTop(); }
    if (VIEWS[currentView] && VIEWS[currentView].tick) VIEWS[currentView].tick();
  }, 1000);
  setInterval(save, 10000);

  function applyOffline(includeCurrent) {
    var secs = Math.min(offCap(), (Date.now() - (S.last || Date.now())) / 1000);
    lastTick = Date.now();
    if (secs < 60) return false;
    var g = idleRate() * secs * (1 + 0.1 * U('offrate')) * (1 + 0.25 * PU('dilate')) * offlineAscMult();

    S.gold += g;
    var cleared = ATTR.filter(function (el, i) { return S.highest >= i * 5 + 1; });
    if (!cleared.length) cleared = ['fire'];
    var matTotal = Math.floor(secs / 900) * (1 + Math.floor(S.highest / 5)), matHtml = '';
    if (matTotal) {
      var per = {}; for (var i = 0; i < matTotal; i++) { var el = cleared[i % cleared.length]; per[el] = (per[el] || 0) + 1; }
      for (var k in per) { per[k] = Math.round(per[k] * essMult()); S.mats[k] += per[k]; matHtml += '<span class="rw mat" style="--c:' + D.EL[k].color + '">+' + per[k] + ' ' + D.EL[k].name + '</span>'; }
    }
    S.last = Date.now();
    var autoRes = null;
    lastAutoRes = null;
    if (window.OSOffline) { try { autoRes = OSOffline.simulate(secs, (!includeCurrent && B && !B.over && S.autoRun && S.autoRun.st === 'battle') ? Object.assign({}, S.autoRun, { st: 'result' }) : S.autoRun); } catch (e) { autoRes = null; console.error(e); } }
    save(); renderAll();
    var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), cl = claimable();
    var lead = team()[0];
    showModal('<div class="result offline"><div class="rbanner">WELCOME BACK</div>' + (lead ? '<div class="ofl-pic">' + ART.portrait(HERO[lead]) + '</div><p class="bondline">“' + bondLine(lead) + '” <small>— ' + HERO[lead].name + '</small></p>' : '') +
      '<p>Away for <b>' + (h ? h + 'h ' : '') + m + 'm</b>' + (secs >= offCap() ? ' (capped at ' + Math.round(offCap() / 3600) + 'h)' : '') + '. Your heroines ran the maid café:</p>' +
      '<div class="rewards"><span class="rw gold">+' + fmt(g) + ' ●</span>' + matHtml + '</div>' +
      (autoRes ? OSOffline.html(autoRes) : '') +
      '<p class="hint">Idle rate ' + fmt(idleRate()) + ' ●/s · Daily Vault runs: ' + (S.vault.day === today() ? 3 - S.vault.runs : 3) + '/3' + (cl ? ' · ' + cl + ' reward(s) to claim in Quests' : '') + '</p>' +
      '<div class="modal-actions"><button id="oClose" class="big">Nice! ♡</button></div></div>');
    $('#oClose').onclick = closeModal;
    lastAutoRes = autoRes; lastOfflineHtml = $('#modalBody').innerHTML;
    return true;
  }
  var lastAutoRes = null, lastOfflineHtml = '';

  // ================================================================ pather info / API
  function teamInfo() {
    var atk = { fire: 0, water: 0, wood: 0, light: 0, dark: 0 }, rcv = 0, target = null, tpaW = { fire: 0, water: 0, wood: 0, light: 0, dark: 0 };
    var shield = 0, combo = null, rowM = { fire: 0, water: 0, wood: 0, light: 0, dark: 0 };
    var list;
    if (B && !B.over) {
      list = B.team;
      var t = currentTarget(); target = t ? t.el : null;
      if (t && t.shieldT > 0) shield = t.shield;
      B.leaders.forEach(function (L) { if (L.combo && (!combo || L.combo[0] < combo[0])) combo = L.combo.slice(); });
      for (var k in rowM) rowM[k] = 0.1 * (B.rowAw[k] || 0);
    } else {
      try { var T = buildTeam(); list = T.team; for (var k2 in rowM) rowM[k2] = 0.1 * (T.rowAw[k2] || 0); } catch (e) { list = []; }
    }
    list.forEach(function (h) { if (h) { atk[h.el] += h.atk; tpaW[h.el] += h.atk * Math.pow(1.5, h.tpa || 0); rcv += h.rcv; if (h.el2) { atk[h.el2] += h.atk * h.sub; tpaW[h.el2] += h.atk * h.sub * Math.pow(1.5, h.tpa || 0); } } });
    var tpaM = {}; for (var e2 in atk) tpaM[e2] = atk[e2] ? tpaW[e2] / atk[e2] : 1;
    return { atk: atk, rcv: rcv, target: target, tpaM: tpaM, rowM: rowM, shield: shield, combo: combo, enhP: enhPer() };
  }
  var Core = {
    D: D, HERO: HV, HERO_BASE: HERO, MYTHIC_EVO: MEVO, MYTHIC_COST: MYTHIC_COST, hv: hv, isAwake: isAwake, isMythic: isMythic, heroEl2: heroEl2, heroArtId: heroArtId, artReady: artReady, awakenCheck: awakenCheck, mythicAwaken: mythicAwaken, setArtMode: setArtMode, E: E, ATTR: ATTR, CAP: CAP, EVO: EVO, $: $, $$: $$, fmt: fmt, stars: stars, elDot: elDot, rnd: rnd, pick: pick, sleep: sleep, sfx: sfx, today: today, foil: foil,
    get S() { return S; }, set S(v) { S = v; }, get B() { return B; }, get sel() { return sel; },
    save: save, toast: toast, showModal: showModal, closeModal: closeModal, renderAll: renderAll, renderTop: renderTop, switchView: switchView,
    view: function (name, fn, tick) { VIEWS[name] = fn; if (tick) fn.tick = tick; }, get currentView() { return currentView; },
    team: team, heroStats: heroStats, statsFor: statsFor, power: power, capOf: capOf, xpNeed: xpNeed, trainCost: trainCost, leadOf: leadOf, leadDesc: leadDesc, awList: awList,
    bondNeed: bondNeed, bondLine: bondLine, gainBond: gainBond, gearById: gearById, makeGear: makeGear, makeSanctumGear: makeSanctumGear, MAX_REALM: MAX_REALM, rollRarity: rollRarity, addGear: addGear, salvageValue: salvageValue, salvageEss: salvageEss, gearEff: gearEff, gearPower: gearPower, equippedMap: equippedMap, bagCount: bagCount, get GEAR_CAP() { return gearCap(); }, gearCap: gearCap, get autoSalvaged() { return autoSess; },
    goldMult: goldMult, idleRate: idleRate, SU: SU, SUP_MAX: SUP_MAX, soulsGainFor: soulsGainFor, soulMult: soulMult, soulGoldMult: soulGoldMult, soulGainMult: soulGainMult, lifeSouls: lifeSouls, essMult: essMult, xpGainMult: xpGainMult, chronMult: chronMult, upgCapMult: upgCapMult, capBonus: capBonus, offlineAscMult: offlineAscMult, MILESTONES: MILESTONES, msAgg: msAgg, MSX: MSX, startAfterRebirth: startAfterRebirth, statMultAt: statMultAt, goldMultAt: goldMultAt, peakFloorOf: peakFloorOf, soulGainMultOf: soulGainMultOf, capBonusOf: capBonusOf,
    paraMult: paraMult, dustMult: dustMult, coreMult: coreMult, shardMult: shardMult, marksMult: marksMult, guildXpMult: guildXpMult, gainDust: gainDust, gainCores: gainCores, gainShards: gainShards, gainMarks: gainMarks, gearStatMult: gearStatMult, temperPer: temperPer, temperDisc: temperDisc, critFlat: critFlat, bossMult: bossMult, elemAmpMult: elemAmpMult, orbAmpMult: orbAmpMult, dropMult: dropMult, lootLuck: lootLuck, skillPowMult: skillPowMult, skillStartBonus: skillStartBonus, critX: critX, superCritChance: superCritChance, superCritX: superCritX, openMult: openMult, execMult: execMult, elemMastMult: elemMastMult, dualMult: dualMult, modeDmgMult: modeDmgMult, dmgTakenMult: dmgTakenMult, comboFloor: comboFloor, skillEchoChance: skillEchoChance, lifestealPct: lifestealPct, craftDisc: craftDisc, salvMult: salvMult, setChanceBonus: setChanceBonus, craftLuck: craftLuck, seasonXpMult: seasonXpMult, temperCapMax: temperMax, relicMax: relicMax, starDisc: starDisc, relicDisc: relicDisc, exchDisc: exchDisc, constellMult: constellMult, relicResMult: relicResMult, momentumMult: momentumMult, prestigeStartGold: prestigeStartGold, guildDonMult: guildDonMult, expDoubleChance: expDoubleChance, timeWarp: timeWarp, bondMult: bondMult, newEntry: newEntry, track: track, claimable: claimable, achValue: achValue, ensureQuests: ensureQuests, updateBadges: updateBadges, checkAch: checkAch,
    startBattle: startBattle, endBattleUI: endBattleUI, helpers: helpers, defaultSave: defaultSave, fixSave: fixSave, migrateV1: migrateV1, SAVE_KEY: SAVE_KEY, OLD_KEY: OLD_KEY, VERSION: VERSION,
    heroModal: null, hooks: [], viewHooks: [], U: U, PU: PU, gemMult: gemMult, modeMult: modeMult, offCap: offCap, helperNow: function () { return curHelper(); }, MODES: MODES,
    hurtTeam: hurtTeam, placeOrbs: placeOrbs, aliveEnemies: aliveEnemies, enemyEl: enemyEl, renderEnemies: renderEnemies, renderHp: renderHp, renderBattle: renderBattle, renderTeamRow: renderTeamRow,
    mkEnemy: mkEnemy, scaleHp: scaleHp, scaleAtk: scaleAtk, grantXp: grantXp, buildTeam: buildTeam, defeatFn: function () { defeat(); }, victoryFn: function () { victory(); },
    setClouds: function (list) { clouds = {}; (list || []).forEach(function (k) { clouds[k] = 1; }); }, get clouds() { return clouds; }, gearBonus: gearBonus,
    get grid() { return grid; }, get fxg() { return fxg; }, WILD: WILD, applyOrbFx: applyOrbFx, applyWild: applyWild, addBuff: addBuff, renderSky: renderSky, JAM: JAM, POI: POI, ROWS: ROWS, COLS: COLS, cellClient: cellClient, bossIntroFn: bossIntro, get phase() { return phase; }, set phase(v) { phase = v; }, clearRepeat: clearRepeat,
    XB: XB, bonuses: bonusFns, dirty: function () { xbCache = null; }, winHooks: winHooks, trackers: trackers, masteryLvl: masteryLvl, subPow: subPow, resonance: resonance, onXp: null, peak: function () { return S.rebirths > 0 ? Math.max(25, S.highest) : S.highest; }, hitEnemy: hitEnemy, currentTarget: currentTarget, chooseOverlay: null
  };
  window.OSCore = Core;

  // v2.3.6: export early, so the pather/auto scripts still find the game if a boot render error happens below
  window.OrbSirens = { get state() { return S; }, get battle() { return B; }, get grid() { return grid; }, get fxg() { return fxg; }, get turnFx() { return turnFx; },
    codes: function () { var f = []; for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) f.push(grid[r][c] | ((fxg[r][c] || 0) << 4)); return f; }, applyOrbFx: applyOrbFx, applyWild: applyWild, addBuff: addBuff, skyWeights: function () { return skyWeights(modePool()); }, rollFx: rollFx, gravity: gravity, newBoard: newBoard, renderSky: renderSky, jpCut: jpCut, enhPer: enhPer, get phase() { return phase; }, rows: ROWS, cols: COLS, get dragPath() { return dragPath; }, get firstPass() { return firstPass; },
    autoBegin: autoBegin, autoStep: autoStep, autoPointer: autoPointer, autoRelease: autoRelease, autoAbort: autoAbort,
    get autoDriving() { return autoDrag; }, setIgnoreTimer: function (v) { ignoreTimer = !!v; }, moveTime: moveTime, teamInfo: teamInfo, findMatches: findMatches, save: save,
    startBattle: startBattle, useSkill: useSkill, tryAutoSkill: tryAutoSkill, placeOrbs: placeOrbs, version: VERSION, patternGuide: patternGuide, debugPlay: debugPlay, get lastTurn() { return lastTurn; }, PAT_INFO: PAT_INFO };
  function bootOffline() { applyOffline(); save(); bootedOffline = true; }
  setTimeout(function () { bootedOffline = true; }, 4000);
  // boot
  S = load();
  ensureQuests();
  sel.floor = S.floor;
  newBoard();
  resize();
  try { renderAll(); } catch (e) { (window.__osErrors = window.__osErrors || []).push('boot renderAll: ' + (e && e.stack || e)); console.error(e); } // v2.3.6: never let a boot render error skip the window.OrbSirens export
  var migrated = !!S.justMigrated;
  delete S.justMigrated;
  if (migrated) {
    save();
    showModal('<div class="result"><div class="rbanner">v1.0 UPDATE</div><h2>Welcome to Orb Sirens v1.0 ♡</h2><p>Your heroines, levels and progress came along. Floors past 25 became Endless Abyss depth, and heroines above their level cap were evolved for free.</p><div class="rewards"><span class="rw gems">+300 ◆ update gift</span></div><p class="hint">New: 5 realms with bosses, leader skills, awakenings, helpers, gear, evolution, bond ranks, banners with pity, quests, rebirth, and sound (🔊 top right).</p><div class="modal-actions"><button id="uClose" class="big">Let\'s go!</button></div></div>');
    $('#uClose').onclick = closeModal;
  } else if (document.readyState === 'complete') setTimeout(bootOffline, 0);
  else window.addEventListener('load', bootOffline); // v2.3.1: only after every script (incl. offline.js) has run, and never save before this (a save resets S.last and the autoRun snapshot)
  if (migrated) save();
  requestAnimationFrame(frame);

  var GUIDE = [
    ['line4', '4-Line · TPA', 1, 4, [1, 1, 1, 1], '1.5× ATK and strikes up to 2 enemies. Stacks with TPA awakenings.'],
    ['line5', '5-Line · Mass Sweep', 1, 5, [1, 1, 1, 1, 1], '1.75× ATK and a Mass Attack that hits every enemy.'],
    ['line6', '6-Row · Full Sweep', 1, 6, [1, 1, 1, 1, 1, 1], '2.25× ATK and a Mass Attack. Stacks with Row Enhance awakenings.'],
    ['cross', 'Cross (+)', 3, 3, [0, 1, 0, 1, 1, 1, 0, 1, 0], '2.5× ATK, multiplied again for every extra cross. Grants a 25% damage-reduction shield for 1 enemy turn (35% for a Heal cross).'],
    ['lshape', 'L-Shape · Break', 3, 3, [1, 0, 0, 1, 0, 0, 1, 1, 1], '2× ATK. Strips the target’s Damage Barrier and halves the others. With no barriers, it clears up to 2 Jammer/Poison orbs.'],
    ['tshape', 'T-Shape · Pierce', 3, 3, [1, 1, 1, 0, 1, 0, 0, 1, 0], '2× ATK and Armor Pierce: ignores elemental resistance and adds +25% crit chance.'],
    ['box3x3', '3×3 Box · Void Pierce', 3, 3, [1, 1, 1, 1, 1, 1, 1, 1, 1], '3× ATK and Void Damage Pierce: that element ignores Combo Shields and Damage Barriers.'],
    ['blob', 'Super Cluster (7+)', 3, 4, [1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0], '2× ATK and a Mass Attack for any connected match of 7+ orbs that isn’t a 3×3 box.']
  ];
  function patternGuide() {
    var html = '<h2>✦ Match Patterns</h2><p class="hint">Shape your matches to trigger special effects. Exact shapes only; bigger shapes win.</p><div class="pguide">' +
      GUIDE.map(function (g) {
        var cells = g[4].map(function (v) { return '<i class="' + (v ? 'on' : '') + '"></i>'; }).join('');
        return '<div class="pg p-' + g[0] + '"><div class="pgrid" style="grid-template-columns:repeat(' + g[3] + ',1fr);width:' + (g[3] * 14) + 'px">' + cells + '</div><div><b>' + g[1] + '</b><span class="ptag">' + PAT_INFO[g[0]].short + '</span><p>' + g[5] + '</p></div></div>';
      }).join('') + '</div>' +
      '<div class="pchainhelp"><b>Pattern Chains</b><p>Trigger 2 or more special patterns in one turn, including on skyfall cascades, to start a <b>Pattern Chain</b>. Each extra pattern adds +20% team damage: ×1.2 at Chain 2, ×1.4 at Chain 3, ×1.6 at Chain 4, and so on. Set ⚙ Settings → <i>Target pattern</i> to have the pather hunt for a shape or for chains.</p></div>' +
      '<div class="fxguide"><b>Effect Orbs &amp; Skyfall</b><p class="hint">Skills, leader skills and awakenings can raise skyfall odds (tinted orbs, shown above the board) and add effects to orbs.</p>' +
      OB.ORDER.map(function (k) { return '<div class="fxg"><img src="' + OB.icon(k, 44) + '" alt=""><div><b>' + OB.DEF[k].name + '</b><p>' + OB.DEF[k].desc + '</p></div></div>'; }).join('') + '</div>' +
      '<div class="modal-actions"><button id="pgClose">Got it</button></div>';
    showModal(html, 'guide');
    $('#pgClose').onclick = closeModal;
  }
  async function debugPlay() { if (!B || B.over) return null; phase = 'resolving'; await playTurn(); return lastTurn; }
  window.OrbSirens = { get state() { return S; }, get battle() { return B; }, get grid() { return grid; }, get fxg() { return fxg; }, get turnFx() { return turnFx; },
    codes: function () { var f = []; for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) f.push(grid[r][c] | ((fxg[r][c] || 0) << 4)); return f; }, applyOrbFx: applyOrbFx, applyWild: applyWild, addBuff: addBuff, skyWeights: function () { return skyWeights(modePool()); }, rollFx: rollFx, gravity: gravity, newBoard: newBoard, renderSky: renderSky, jpCut: jpCut, enhPer: enhPer, get phase() { return phase; }, rows: ROWS, cols: COLS, get dragPath() { return dragPath; }, get firstPass() { return firstPass; },
    autoBegin: autoBegin, autoStep: autoStep, autoPointer: autoPointer, autoRelease: autoRelease, autoAbort: autoAbort,
    get autoDriving() { return autoDrag; }, setIgnoreTimer: function (v) { ignoreTimer = !!v; }, moveTime: moveTime, teamInfo: teamInfo, findMatches: findMatches, save: save,
    startBattle: startBattle, useSkill: useSkill, tryAutoSkill: tryAutoSkill, placeOrbs: placeOrbs, version: VERSION, patternGuide: patternGuide, debugPlay: debugPlay, get lastTurn() { return lastTurn; }, PAT_INFO: PAT_INFO };
})();
