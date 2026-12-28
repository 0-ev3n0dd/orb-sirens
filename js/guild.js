/* Orb Sirens v4.0.0 - Guild: hall, members, donations, tech, orders, co-op raid, dungeons, Titan siege, guild war, shop.
   There is no server. Members, rival guilds and chat are simulated on this device from S.guild, and the UI says so. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, FX = window.OSFX, HERO = C.HERO, M = window.OSModes, Mech = M.Mech, ART = window.OS_ART, V = C.v4, HR = 3600000;
  function S() { return C.S; } function G() { return S().guild; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function R1(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ================================================================ members and founding
  var NAMES = ['Kirara', 'Hoshino', 'BladeOfDawn', 'Mochi_Tank', 'Ser Gawain', 'LunaLala', 'ReaperRei', 'Yuzu', 'Captain Ren', 'SoraSky', 'Akari', 'NightOwl', 'Tetsu', 'Misaki', 'Valerie', 'KitsuneKai', 'Orbital', 'PixelPriest', 'Nine Lives', 'Marzipan', 'OldManOrb', 'CrossMaker', 'Juno', 'Fenwick', 'Tidewatcher', 'Bram', 'Odette', 'SkyfallSam', 'Pepper', 'Wisteria', 'Cass', 'Hexandra'];
  var CRESTS = ['heroines', 'summon', 'raid', 'wb', 'tower', 'moon', 'prism', 'soul'], COLORS = ['#ff4f93', '#ffc94d', '#6fe3ff', '#7ee787', '#c79bff', '#ff8a4d', '#e8e2ff', '#f06a6a'];
  var OFFERS = [
    { name: 'Velvet Eclipse', motto: 'Late to bed, early to raid.', crest: 5, color: 4, lvl: 4, perk: 'atk', perkT: 'Raiders · +5% ATK' }, { name: 'Peach & Thunder', motto: 'Snacks first. Then thunder.', crest: 0, color: 0, lvl: 4, perk: 'gold', perkT: 'Merchants · +20% gold' },
    { name: 'The Long Tide', motto: 'We always come back.', crest: 6, color: 2, lvl: 4, perk: 'hp', perkT: 'Guardians · +8% HP' }, { name: 'Order of Nine Tails', motto: 'One tail each. Queue politely.', crest: 1, color: 1, lvl: 4, perk: 'mode', perkT: 'Seekers · +8% mode rewards' }];
  function mkMembers(seed, n) {
    var R = M.rng(M.hash(seed)), names = NAMES.slice(), hs = D.HEROES.filter(function (h) { return h.rarity >= 4 && !h.mythic; }), o = [];
    for (var i = 0; i < n; i++) o.push({ n: names.splice(Math.floor(R() * names.length), 1)[0], h: hs[Math.floor(R() * hs.length)].id, p: 0.5 + R() * 1.1, w: 0, tot: Math.round(R() * 900), role: i === 0 ? 'Captain' : i < 3 ? 'Officer' : 'Member' });
    return o;
  }
  function blankDay(k) { return { k: k, don: 0, q: {}, qc: {}, keys: 0, raid: 0, titan: 0, war: 0 }; }
  function create(o) {
    var s = S(), t = M.now();
    s.guild = { name: o.name, motto: o.motto, crest: o.crest, color: o.color, own: !!o.own, perk: o.perk || 'atk', lvl: o.lvl || 1, xp: 0, funds: o.own ? 100 : 400, marks: 50, tot: 0, w: 0, wk: M.wkey(), t: t, mem: mkMembers(o.name + t, o.own ? 9 : 14), tech: {}, day: blankDay(M.dkey()),
      raid: { wk: M.wkey(), tier: 1, best: 0, i: 0, hp: null, dmg: 0, kills: 0 }, titan: { c: -1, dmg: 0, best: 0, m: {}, pend: null }, war: { wk: M.wkey(), you: 0, won: 0, lost: 0 }, dgn: {}, shop: { wk: M.wkey(), got: {} }, log: [], chat: [] };
    if (!o.own) { s.guild.tech = { arms: 2, vigor: 2, coffers: 2 }; } else s.guild.mem[0].role = 'Officer';
    log('You ' + (o.own ? 'founded' : 'joined') + ' ' + s.guild.name + '.'); say(s.guild.mem[1], o.own ? 'So we are doing this. Good.' : 'New face! Pick a locker. Not that one.');
    C.track('gdon', 0); C.dirty(); C.save();
  }
  function log(t) { var g = G(); g.log.unshift({ t: M.now(), x: t }); if (g.log.length > 30) g.log.length = 30; }
  function say(m, x) { var g = G(); if (!m) return; g.chat.push({ n: m.n, h: m.h, x: x, t: M.now() }); if (g.chat.length > 24) g.chat.shift(); }
  var CHAT = ['Cross on red, always cross on red.', 'Who used my locker for orbs again?', 'Two keys left. Anyone for the Garden?', 'The Titan looked at me funny.', 'I matched a 3×3 by accident and felt nothing. Then everything.', 'Donated. Broke now. Worth it.', 'Reminder: L-shapes break barriers.', 'My heroine reached Soulmate and now she judges my combos.', 'Can we ban jammers? Asking officially.', 'Raid in ten. Bring snacks.', 'I am one shard short. ONE.', 'Good cycle, everyone. Truly.', 'The guild hall needs a cat.', 'Heal before the raidwide. I say this with love.', 'Rival guild left a rude note. It rhymed.'];

  // ================================================================ level, tech, perks
  function lvNeed(l) { return Math.round(300 * Math.pow(1.2, l - 1)); }
  var LMAX = 60;
  function addXp(n) { var g = G(), up = 0; g.xp += Math.round(n * (C.guildXpMult ? C.guildXpMult() : 1)); while (g.lvl < LMAX && g.xp >= lvNeed(g.lvl)) { g.xp -= lvNeed(g.lvl); g.lvl++; up++; } if (up) { log('The guild reached level ' + g.lvl + '.'); if (g.lvl % 2 === 0 && g.mem.length < 24) recruit(); S().gems += 40 * up; S().myth.shards += 2 * up; C.toast('Guild level ' + g.lvl + '! +' + 40 * up + ' ◆'); C.dirty(); } }
  function recruit() { var g = G(), left = NAMES.filter(function (n) { return !g.mem.some(function (m) { return m.n === n; }); }); if (!left.length) return; var hs = D.HEROES.filter(function (h) { return h.rarity >= 4 && !h.mythic; }), m = { n: R1(left), h: R1(hs).id, p: 0.5 + Math.random() * 1.1, w: 0, tot: 0, role: 'Member' }; g.mem.push(m); log(m.n + ' joined the guild.'); }
  var TECH = [
    { id: 'arms', name: 'Armory', k: 'atk', v: 2 }, { id: 'vigor', name: 'Infirmary', k: 'hp', v: 2.5 }, { id: 'apoth', name: 'Apothecary', k: 'rcv', v: 2.5 }, { id: 'coffers', name: 'Counting House', k: 'gold', v: 8 },
    { id: 'library', name: 'Library', k: 'xp', v: 4, l: 3 }, { id: 'drill', name: 'Sparring Yard', k: 'critd', v: 2, l: 5 }, { id: 'siege', name: 'Siege Workshop', k: 'boss', v: 2, l: 7 }, { id: 'choir', name: 'Choir Loft', k: 'combo', v: 1, l: 10 },
    { id: 'assist', name: 'War Table', d: function (l) { return 'Guildmate assists +' + 12 * l + '%'; }, l: 4 }, { id: 'keys', name: 'Key Forge', max: 4, d: function (l) { return '+' + l + ' dungeon key' + (l === 1 ? '' : 's') + ' per day'; }, l: 6, c: 9 }, { id: 'mirror', name: 'Hall of Mirrors', k: 'dual', v: 0.8, l: 12 }, { id: 'throne', name: 'Founders\u2019 Throne', k: 'lead', v: 0.8, l: 16 }];
  function tl(id) { var g = G(); return g ? g.tech[id] || 0 : 0; }
  function tMax(t) { return t.max || 30; }
  function tCost(t, l) { return Math.round(120 * (t.c || 1) * Math.pow(t.max ? 2.6 : 1.25, l)); }
  function tText(t, l) { return t.d ? t.d(l) : V.bonusText(t.k, t.v * l); }
  C.bonuses.push(function (s) { var g = s.guild, o = {}; if (!g) return o; TECH.forEach(function (t) { var l = g.tech[t.id] || 0; if (l && t.k) o[t.k] = (o[t.k] || 0) + t.v * l; }); o.atk = (o.atk || 0) + g.lvl; o.hp = (o.hp || 0) + g.lvl; var pv = { atk: 5, gold: 20, hp: 8, mode: 8 }[g.perk]; o[g.perk] = (o[g.perk] || 0) + pv; return o; });

  // ================================================================ time: members keep working while you are away
  function tick() {
    var g = G(); if (!g) return; var t = M.now(), h = Math.min(24 * 14, (t - g.t) / HR); if (h < 0) { g.t = t; return; }
    if (g.wk !== M.wkey()) weekly(); if (g.day.k !== M.dkey()) g.day = blankDay(M.dkey());
    var R = g.raid; if (!R.hp) R.hp = pools(R.tier); titanRoll();
    if (h < 0.05) return; g.t = t;
    var act = g.mem.reduce(function (a, m) { return a + m.p; }, 0), gain = act * h * 0.9 * (1 + g.lvl * 0.06); g.fx = (g.fx || 0) + gain; var whole = Math.floor(g.fx); g.fx -= whole;
    if (whole) { g.funds += whole; addXp(Math.round(whole * 0.7)); }
    g.mem.forEach(function (m) { var c = m.p * h * 2.2 * (0.7 + Math.random() * 0.6); m.w += c; m.tot += c; });
    mateRaid(Math.min(h, (t - M.weekStart()) / HR)); if (Math.random() < Math.min(0.9, h * 0.25)) say(R1(g.mem), R1(CHAT));
  }
  function weekly() {
    var g = G(), W = g.war; if (W.wk && W.wk !== M.wkey()) { var win = W.you + mateWar(1) >= foeWar(1); if (win) W.won++; else W.lost++; g.pendWar = { win: win, you: Math.round(W.you + mateWar(1)), foe: Math.round(foeWar(1)), n: foeGuild().name, me: W.you > 0 }; }
    g.wk = M.wkey(); g.w = 0; g.mem.forEach(function (m) { m.w = 0; }); g.shop = { wk: g.wk, got: {} }; var R = g.raid; R.tier = Math.max(1, R.tier); R.i = 0; R.hp = pools(R.tier); R.dmg = 0; R.wk = g.wk; W.wk = g.wk; W.you = 0;
  }
  setInterval(function () { try { if (G() && !document.hidden) tick(); } catch (e) { console.warn('guild', e); } }, 60000);

  // ================================================================ guildmates fight beside you
  function pickAllies(B) { var g = G(), l = g.mem.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 2); B.allies = l.map(function (m) { return { n: m.n, h: m.h, p: m.p }; }); B.asAtk = B.team.reduce(function (a, h) { return a + (h ? h.atk * (1 + (h.sub || 0)) : 0); }, 0); }
  async function assist(B) {
    if (!B.allies || !C.aliveEnemies().length) return; var a = B.allies[B.turn % B.allies.length], h = HERO[a.h], t = C.currentTarget(); if (!t || t.invuln || t.hpFloor && t.hp <= t.hpFloor) return;
    var dmg = B.asAtk * 4.5 * (0.7 + 0.3 * a.p) * (1 + 0.12 * tl('assist')) * (B.boon && B.boon.ally || 1), el = C.enemyEl(t);
    FX.banner($('#arena'), '<small>' + esc(a.n) + '</small><b>' + h.name + ' assists</b>', 'lead', 850); await FX.spell(h.el, document.querySelector('#hpbar'), el); C.sfx('hit', h.el); await C.hitEnemy(t, dmg, D.EL[h.el].color, ''); C.renderEnemies();
  }

  // ================================================================ guild raid: a weekly shared wing, endless tiers
  function genc(id, name, title, el, enr, m, phases) { return { id: 'g_' + id, name: name, title: title, el: el, m: m, phases: phases, ult: 'Convergence', art: 'assets/guild/' + id + '.jpg' }; }
  var WING = [
    genc('pyrhelia', 'Pyrhelia', 'Matron of the Burning Halo', 'fire', 0, { l: { k: 'auto', name: 'Halo Lash' }, b: { k: 'tb', name: 'Corona Brand', pct: 0.55 }, f: { k: 'rw', name: 'Solar Choir', pct: 0.28 }, d: { k: 'check', name: 'Quench the Halo', el: 'water', need: 6 }, w: { k: 'shield', name: 'Prayer Wall', n: 5, t: 2 } }, [{ at: 1, name: 'Matins', tl: ['l', 'b', 'w', 'f', 'd'] }]),
    genc('noctaris', 'Noctaris', 'Seraph of Still Water', 'water', 0, { l: { k: 'auto', name: 'Still Edge', pct: 0.13 }, i: { k: 'cloud', name: 'Mirror Mist', n: 9 }, b: { k: 'tb', name: 'Depth Blade', pct: 0.6 }, c: { k: 'combos', name: 'Ripple Count', need: 6 }, s: { k: 'seal', name: 'Frozen Hearts', el: 'heal', t: 2 }, r: { k: 'rw', name: 'Undertow', pct: 0.3 } }, [{ at: 1, name: 'Stillness', tl: ['l', 'i', 'b', 'c', 's', 'r'] }]),
    genc('chronos', 'Chronos', 'The Hour Engine', 'dark', 0, { l: { k: 'auto', name: 'Second Hand', pct: 0.14 }, j: { k: 'jam', name: 'Gear Spill', n: 8 }, b: { k: 'barrier', name: 'Stopped Time', t: 2 }, c: { k: 'check', name: 'Break the Hour', el: 'light', need: 7 }, t: { k: 'tb', name: 'Midnight', pct: 0.64 }, r: { k: 'rw', name: 'Final Minute', pct: 0.32 } }, [{ at: 1, name: 'The Hour Turns', tl: ['l', 'j', 'c', 'b', 't', 'r'] }]),
    genc('geminia', 'Geminia', 'The Twin Goddess', 'light', 0, { l: { k: 'auto', name: 'Two Hands', pct: 0.15 }, a: { k: 'check', name: 'Face of Night', el: 'dark', need: 7 }, b: { k: 'check', name: 'Face of Flame', el: 'water', need: 6 }, t: { k: 'tb', name: 'Twin Verdict', pct: 0.66 }, r: { k: 'rw', name: 'Convergence', pct: 0.34 }, c: { k: 'combos', name: 'Mirror Dance', need: 7 }, p: { k: 'poi', name: 'Bitter Half', n: 8 } }, [{ at: 1, name: 'Both Faces', tl: ['l', 'a', 't', 'p', 'b', 'r', 'c'] }])];
  D.GUILD_BOSSES = WING.map(function (b) { return { id: b.id, name: b.name, art: b.art }; });
  var RTURN = 8, RATT = 3;
  function rf(t) { return 14 + t * 3; }
  // A fixed ladder, not scaled to the player: tier 1 suits a team dealing about 100K a turn, and each tier is 2.2 times the last.
  function rMax(t, i) { return Math.round(4e6 * Math.pow(2.2, t - 1) * (1 + i * 0.18)); }
  function pools(t) { return WING.map(function (b, i) { return rMax(t, i); }); }
  function mateRaid(h) { var g = G(), R = g.raid, pow = 1 + g.lvl / 3, share = Math.min(0.75, 0.4 * Math.pow(1.4, pow - R.tier)) / 168 * h; var tot = rMax(R.tier, R.i); R.hp[R.i] = Math.max(Math.min(R.hp[R.i], Math.round(tot * 0.35)), R.hp[R.i] - Math.round(tot * share * 4)); }
  function guildGear() { var k = R1(Object.keys(D.GUILD_SETS)), sl = R1(['weapon', 'armor', 'charm']), g = C.makeGear(sl, 4); g.set = k; g.main = Math.round(g.main * 1.35); if (g.sub) g.sub.v = Math.round(g.main * 0.45); g.name = D.SETS[k].name + ' ' + D.GUILD_SETS[k][sl]; return g; }
  function mk(b, f, sub) { var e = C.mkEnemy({ id: b.id, name: b.name, title: b.title + (sub || ''), el: b.el, art: b.art, hp: 1, atk: 1, cd: 1, pat: ['atk'] }, f, { hp: 1, atk: 1 }, true); return e; }
  function exposed(B) { return 1 + 0.15 * (B.mech ? B.mech.passed : 0); }
  function lbl(t, bg, el, desc, sub) { return { title: t, realm: M.realmFor(el, bg, t), boss: true, desc: desc, sub: sub }; }
  function common(o) {
    return Object.assign({
      beforeEnemies: async function (B) { await assist(B); if (B.mech && B.mech.boss.hp > 0) await Mech.step(B); }, orbPool: function (B) { return B.mech ? Mech.orbPool(B) : null; }, onKill: function (e, B) { if (B.mech) Mech.onKill(e, B); },
      heroMult: function (h, n, c, B) { return exposed(B); }, waveExtra: function (B) { return B.turnLimit ? ' · ' + Math.max(0, B.turnLimit - B.turn) + ' turns left' + (B.mech && B.mech.passed ? ' · Exposed +' + 15 * B.mech.passed + '%' : '') : ''; }
    }, o);
  }
  C.MODES.graid = common({
    entrance: 'GUILD RAID', floorValue: function () { return rf(G().raid.tier); },
    canStart: function () { if (!G()) return 'Join a guild first.'; tick(); return G().lvl < 3 ? 'Guild level 3 opens raids.' : G().day.raid >= RATT ? 'No raid attempts left today.' : null; },
    makeWaves: function (x, f) { var R = G().raid, b = WING[R.i], e = mk(b, f, ' · Tier ' + R.tier); e.max = rMax(R.tier, R.i); e.hp = R.hp[R.i]; e.shared = true; return { waves: [[e]], realm: M.realmFor(b.el, 'assets/bg/guild_raid.jpg', 'Hall of Convergence'), el: b.el }; },
    label: function () { var R = G() && G().raid, b = WING[R ? R.i : 0]; return lbl('Guild Raid · ' + b.name, 'assets/bg/guild_raid.jpg', b.el, 'Shared health bar. You have ' + RTURN + ' turns; the damage stays. Each mechanic you pass leaves her Exposed: +15% damage.', 'Tier ' + (R ? R.tier : 1)); },
    onStart: function (B) { var g = G(); g.day.raid++; B.turnLimit = RTURN; B.g0 = B.enemies[0].hp; pickAllies(B); Mech.setup(B, B.enemies[0], WING[g.raid.i], { noPhaseCap: true }); B.enemies[0].phaseTxt = 'Shared HP'; B.enemies[0].ticks = []; C.track('graid', 1); },
    afterTurn: async function (B) { if (B.turn >= B.turnLimit) raidEnd(B, 'time'); }, victory: function (B) { raidEnd(B, 'kill'); }, defeat: function (B) { raidEnd(B, 'wipe'); }
  });
  function raidEnd(B, why) {
    B.over = true; C.phase = 'idle'; var g = G(), R = g.raid, s = S(), b = B.enemies.filter(function (e) { return e.shared; })[0], i = R.i, T = R.tier, dmg = Math.max(0, B.g0 - b.hp), lines = [], extra = '';
    R.hp[i] = Math.max(0, b.hp); R.dmg += dmg; var pct = dmg / rMax(T, i) * 100, marks = Math.round((20 + T * 4 + Math.min(30, pct)) * C.modeMult('raid')), cores = 1 + Math.floor(T / 3);
    marks = C.gainMarks(marks); cores = C.gainCores(cores); contrib(20 + T * 3); lines.push(M.rw('gems', fmt(dmg) + ' damage · ' + pct.toFixed(1) + '%'), M.rw('gems', '+' + marks + ' Guild Marks'), M.rw('', '+' + cores + ' Relic Cores'));
    if (b.hp <= 0) {
      var sh = Math.min(30, 6 + T * 2 + (i === 3 ? 6 : 0)), gm = 60 + T * 10, gg = guildGear(), r = C.addGear(gg); sh = C.gainShards(sh); s.gems += gm; C.gainCores(4 + T); s.stats.gkill = (s.stats.gkill || 0) + 1; R.kills++; addXp(120 + T * 40); g.funds += 80 + T * 30; C.track('boss', 1);
      lines.push(M.rw('gems', '+' + sh + ' Mythic Shards'), M.rw('gems', '+' + gm + ' ◆'), M.rw('', '+' + (4 + T) + ' Relic Cores')); extra = '<div class="loot" style="--c:#ff4d8d"><span class="gico">' + D.GEAR.slots[gg.slot].icon + '</span><div><b>' + gg.name + '</b><small>Mythic guild set · ' + D.SETS[gg.set].desc + (r.salvaged ? ' · inventory full, salvaged' : '') + '</small></div></div>';
      log(WING[i].name + ' (tier ' + T + ') fell. You landed the last hit.'); say(R1(g.mem), R1(['She is down! Drinks on ' + R1(g.mem).n + '.', 'That last hit. Framed it.', 'Next one. No breaks. Small break.']));
      if (i < 3) R.i++; else { R.best = Math.max(R.best, T); R.tier++; R.i = 0; R.hp = pools(R.tier); M.giveTitle('gr_1', 'Convergence Breaker'); if (T >= 10) M.giveTitle('gr_10', 'Twinslayer'); extra += '<p class="savbadge">Tier ' + T + ' cleared. Tier ' + R.tier + ' is open.</p>'; }
    }
    C.sfx(why === 'wipe' ? 'defeat' : 'victory'); var left = RATT - g.day.raid;
    M.resultModal({ B: B, win: why !== 'wipe', banner: b.hp <= 0 ? 'SHE FALLS' : why === 'wipe' ? 'KNOCKED OUT' : 'TIME UP', title: WING[i].name + ' · tier ' + T, lines: lines, extra: extra + '<p class="hint">Mechanics passed ' + B.mech.passed + ', failed ' + B.mech.failed + '. ' + (b.hp > 0 ? Math.ceil(b.hp / rMax(T, i) * 100) + '% HP remains and the damage stays.' : '') + '</p>', xp: Math.round(30 * Math.pow(1.14, B.f - 1)), bond: 2,
      buttons: [{ label: 'Guild ▶', cls: 'big', fn: function () { C.endBattleUI(); open('raid'); } }].concat(left > 0 ? [{ label: 'Retry (' + left + ')', fn: function () { C.startBattle('graid', 1); } }] : []) });
  }

  // ================================================================ dungeons: five rooms, one health bar, a blessing between rooms
  var DGN = [
    { id: 'forge', name: 'Twin Forge', el: 'fire', bg: 'assets/bg/dgn_forge.jpg', pool: ['magma_golem', 'flame_gladiator', 'coral_knight', 'gilded_golem'], boss: ['g_orobas', 'Orobas', 'Smith of Two Fires', 'fire', 'orobas'], gives: 'Relic Cores', text: 'Shields and barriers. Bring L-shapes and 3×3 boxes.', pat: ['shield', 'atk', 'barrier'] },
    { id: 'garden', name: 'Midnight Garden', el: 'wood', bg: 'assets/bg/dgn_garden.jpg', pool: ['mandrake', 'thorn_wolf', 'nova_spider', 'moss_treant'], boss: ['g_mycelia', 'Mycelia', 'Mother of Spores', 'wood', 'mycelia'], gives: 'Essence and gold', text: 'Poison everywhere. Cleanse it or outheal it.', pat: ['poi', 'atk', 'multi'] },
    { id: 'clock', name: 'Astral Clockwork', el: 'light', bg: 'assets/bg/dgn_clock.jpg', pool: ['angel_drone', 'mirror_knight', 'prism_golem', 'halo_sentinel'], boss: ['g_abyrinth', 'Abyrinth', 'Coil of the Last Hour', 'water', 'abyrinth'], gives: 'Stardust', text: 'You have 1 second less to move, and every enemy acts faster.', pat: ['atk', 'multi', 'shield'], time: -1, cd: 1 },
    { id: 'rift', name: 'Mirror Rift', el: 'dark', bg: 'assets/bg/twilight_rift.jpg', pool: ['dusk_imp', 'rift_hound', 'eclipse_wraith', 'twin_seraph'], boss: ['g_thornheart', 'Thornheart', 'The Wrong Reflection', 'dark', 'thornheart'], gives: 'Guild set gear, Mythic Shards every 5th depth', text: 'Jammers in every room and hits twice as hard. The best loot.', pat: ['jam', 'multi', 'atk'], atk: 1.4 }];
  DGN.forEach(function (d) { D.GUILD_BOSSES.push({ id: d.boss[0], name: d.boss[1], art: 'assets/guild/' + d.boss[4] + '.jpg' }); });
  function keysMax() { return 4 + tl('keys'); }
  function dDepth(id) { return G().dgn[id] || 0; }
  function df(depth) { return 9 + depth * 2; }
  function dUnit(depth) { return 6e4 * Math.pow(1.34, depth - 1); } // same idea as raid tiers: depth n has the same strength for everyone
  function dset(e, u, hp, atk) { e.hp = e.max = Math.round(u * hp); e.atk = Math.round(u * 0.04 * atk); return e; }
  var BOON = [
    { id: 'edge', n: 'Whetted Oath', t: 'All damage +40%', f: function (b) { b.atk *= 1.4; } }, { id: 'heart', n: 'Second Heart', t: 'Restore 45% HP now', f: function (b, B) { B.hp = Math.min(B.max, B.hp + Math.round(B.max * 0.45)); } },
    { id: 'hour', n: 'Borrowed Hour', t: '+2 seconds of move time', f: function (b) { b.time += 2; } }, { id: 'choir', n: 'Ready Chorus', t: 'Every skill is charged now', f: function (b, B) { B.team.forEach(function (h) { if (h) h.cd = 0; }); } },
    { id: 'combo', n: 'Dancer\u2019s Blessing', t: 'At 6+ combos, damage ×1.6', f: function (b) { b.combo *= 1.6; } }, { id: 'sky', n: 'Gilded Rain', t: '+40% Enhanced orbs from the sky', f: function (b, B) { C.addBuff({ k: 'skyfx', fx: 'enh', pct: 40, turns: 99, el: null }, 'Gilded Rain'); } },
    { id: 'guard', n: 'Bannerguard', t: '35% damage reduction for 4 turns', f: function (b, B) { B.dr = { pct: 0.35, t: 4 }; } }, { id: 'ally', n: 'Call to Arms', t: 'Guildmate assists hit 3× harder', f: function (b) { b.ally *= 3; } },
    { id: 'twin', n: 'Twin Vow', t: 'Match 3+ colours for ×1.5 damage', f: function (b) { b.rain *= 1.5; } }, { id: 'giant', n: 'Giantsbane', t: 'Boss damage ×1.8', f: function (b) { b.boss *= 1.8; } }];
  function choose(B) {
    return new Promise(function (ok) {
      var p = BOON.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3), d = document.createElement('div'), fin = false; d.className = 'boon-ov'; if (B.hp / B.max < 0.45 && !p.some(function (x) { return x.id === 'heart'; })) p[2] = BOON[1];
      d.innerHTML = '<div class="boon-in"><small>Room ' + (B.wave + 1) + ' of 5</small><h2>Choose a blessing</h2><div class="boons">' + p.map(function (x, i) { return '<button data-bn="' + i + '">' + window.OSIcons.svg({ edge: 'sword', heart: 'heroines', hour: 'clock', choir: 'bolt', combo: 'pattern', sky: 'summon', guard: 'arena', ally: 'guild', twin: 'prism', giant: 'raid' }[x.id]) + '<b>' + x.n + '</b><span>' + x.t + '</span></button>'; }).join('') + '</div><p id="boonAuto"></p></div>'; document.body.appendChild(d);
      function take(i) { if (fin) return; fin = true; clearInterval(iv); d.remove(); if (C.B !== B || B.over) { ok(); return; } p[i].f(B.boon, B); B.boons.push(p[i].n); C.sfx('fanfare', 4); C.renderHp(); C.renderTeamRow(); C.renderSky && C.renderSky(); ok(); }
      Array.prototype.forEach.call(d.querySelectorAll('[data-bn]'), function (b) { b.onclick = function () { take(+b.dataset.bn); }; });
      // auto-play keeps moving: it takes the heal when hurt, otherwise the first card
      var left = 4, iv = setInterval(function () { if (C.B !== B || B.over) { fin = true; clearInterval(iv); d.remove(); ok(); return; } var ap = document.getElementById('pAutoPlay'), a = ap && ap.classList.contains('on'); if (!a) { left = 4; return; } left--; d.querySelector('#boonAuto').textContent = 'Auto-play picks in ' + left; if (left <= 0) { var hi = p.map(function (x) { return x.id; }).indexOf('heart'); take(hi >= 0 && B.hp / B.max < 0.5 ? hi : hi === 0 ? 1 : 0); } }, 1000);
    });
  }
  function dc(c) { return { d: DGN[Math.floor((c - 1) / 1000)], depth: (c - 1) % 1000 + 1 }; }
  C.MODES.gdgn = common({
    entrance: null, floorValue: function (c) { return df(dc(c).depth); },
    canStart: function (c) { if (!G()) return 'Join a guild first.'; tick(); var x = dc(c); return G().lvl < 2 ? 'Guild level 2 opens dungeons.' : G().day.keys >= keysMax() ? 'No dungeon keys left today.' : x.depth > dDepth(x.d.id) + 1 ? 'Clear the previous depth first.' : null; },
    makeWaves: function (c, f) {
      var x = dc(c), d = x.d, w = [], u = dUnit(x.depth); for (var r = 0; r < 4; r++) { var l = [], n = r === 2 ? 1 : 2 + (r === 3 ? 1 : 0); for (var i = 0; i < n; i++) { var def = D.ENEMIES[R1(d.pool)], e = C.mkEnemy(Object.assign({}, def, { cd: Math.max(1, (def.cd || 2) - (d.cd || 0)), pat: d.pat, name: (r === 2 ? 'Elite ' : '') + def.name }), f, { hp: 1, atk: 1 }, false); l.push(dset(e, u, (r === 2 ? 3 : 1.1) * (def.hp || 1) * (1 + r * 0.12), (r === 2 ? 1.5 : 0.9) * (d.atk || 1))); } w.push(l); }
      var b = d.boss; w.push([dset(C.mkEnemy({ id: b[0], name: b[1], title: b[2], el: b[3], art: 'assets/guild/' + b[4] + '.jpg', hp: 1, atk: 1, cd: 2, pat: ['atk'].concat(d.pat, 'multi'), enrage: true }, f, { hp: 1, atk: 1 }, true), u, 8, 1.5 * (d.atk || 1))]);
      return { waves: w, realm: M.realmFor(d.el, d.bg, d.name), el: d.el };
    },
    label: function (c) { var x = dc(c); return Object.assign(lbl(x.d.name + ' · Depth ' + x.depth, x.d.bg, x.d.el, x.d.text + ' Five rooms on one health bar, with a blessing between rooms.', 'Depth ' + x.depth), { boss: false }); },
    onStart: function (B) { G().day.keys++; B.boon = { atk: 1, time: 0, combo: 1, rain: 1, boss: 1, ally: 1 }; B.boons = []; pickAllies(B); },
    onWave: async function (B) { await choose(B); }, moveTime: function (t, B) { return Math.max(2.5, t + (dc(B.floor).d.time || 0) + (B.boon ? B.boon.time : 0)); },
    heroMult: function (h, n, cs, B) { var b = B.boon, c = {}, t = C.currentTarget(); cs.forEach(function (x) { if (D.ATTR.indexOf(x.t) >= 0) c[x.t] = 1; }); return b.atk * (n >= 6 ? b.combo : 1) * (Object.keys(c).length >= 3 ? b.rain : 1) * (t && t.boss ? b.boss : 1); },
    waveExtra: function (B) { return B.boons && B.boons.length ? ' · ' + B.boons.length + ' blessing' + (B.boons.length > 1 ? 's' : '') : ''; },
    victory: function (B) {
      var x = dc(B.floor), d = x.d, g = G(), s = S(), dp = x.depth, first = dp > dDepth(d.id), lines = [], extra = '', mm = C.modeMult('raid') * (first ? 2 : 1) * (1 + 0.05 * C.U('guildloot')); if (first) g.dgn[d.id] = dp; s.stats.gdgn = (s.stats.gdgn || 0) + 1; C.track('gdgn', 1); C.track('boss', 1);
      var marks = C.gainMarks(Math.round((12 + dp * 1.5) * mm)); contrib(12 + dp); lines.push(M.rw('gems', '+' + marks + ' Guild Marks'));
      if (d.id === 'forge') { var c = C.gainCores(Math.round((3 + dp * 0.5) * (first ? 2 : 1))); lines.push(M.rw('gems', '+' + c + ' Relic Cores')); }
      if (d.id === 'garden') { var e = Math.round((14 + dp * 3) * mm), gd = Math.round(400 * Math.pow(1.16, B.f - 1) * C.goldMult()); D.ATTR.forEach(function (k) { s.mats[k] += e; }); s.gold += gd; lines.push(M.rw('mat', '+' + e + ' of each Essence'), M.rw('gold', '+' + fmt(gd) + ' ●')); }
      if (d.id === 'clock') { var ds = C.gainDust(Math.round((25 + dp * 6) * (first ? 2 : 1))); lines.push(M.rw('gems', '+' + ds + ' Stardust')); }
      if (d.id === 'rift') { if (first && dp % 5 === 0) { var sh = C.gainShards(8 + dp); lines.push(M.rw('gems', '+' + sh + ' Mythic Shards')); } if (first || Math.random() < 0.35) { var gg = guildGear(), r = C.addGear(gg); extra = '<div class="loot" style="--c:#ff4d8d"><span class="gico">' + D.GEAR.slots[gg.slot].icon + '</span><div><b>' + gg.name + '</b><small>' + D.SETS[gg.set].desc + (r.salvaged ? ' · inventory full, salvaged' : '') + '</small></div></div>'; } }
      if (first) { s.gems += 30; lines.push(M.rw('gems', '+30 ◆ new depth')); }
      var kl = keysMax() - g.day.keys; M.resultModal({ B: B, win: true, banner: first ? 'NEW DEPTH' : 'CLEARED', title: d.name + ' · depth ' + dp, lines: lines, extra: extra + '<p class="hint">Blessings taken: ' + (B.boons.join(', ') || 'none') + '. Keys left today: ' + kl + '.</p>', xp: Math.round((B.xp || 0) + 40 * Math.pow(1.14, B.f - 1)), bond: 2,
        buttons: (kl > 0 ? [{ label: 'Depth ' + (dp + 1) + ' ▶', cls: 'big', fn: function () { C.startBattle('gdgn', B.floor + 1); } }] : []).concat([{ label: 'Guild', fn: function () { C.endBattleUI(); open('dgn'); } }], kl > 0 ? [{ label: 'Replay', fn: function () { C.startBattle('gdgn', B.floor); } }] : []) });
    },
    defeat: function (B) { var x = dc(B.floor); C.sfx('defeat'); G().marks += 4; M.resultModal({ B: B, win: false, banner: 'LOST IN THE DARK', title: x.d.name + ' · room ' + (B.wave + 1) + ' of 5', lines: [M.rw('gems', '+4 Guild Marks')], xp: Math.round((B.xp || 0) / 2), buttons: [{ label: 'Guild ▶', cls: 'big', fn: function () { C.endBattleUI(); open('dgn'); } }] }); }
  });

  // ================================================================ Titan siege: a guild world boss, new every three days
  function tenc(id, name, title, el, m, tls) { return { id: 'g_' + id, name: name, title: title, el: el, m: m, phases: [{ at: 1, name: 'Siege', tl: tls }], art: 'assets/guild/' + id + '.jpg' }; }
  var TITANS = [
    tenc('t_cindermaw', 'Cindermaw', 'Glacier That Burns', 'fire', { a: { k: 'auto', name: 'Ember Tusk', pct: 0.12 }, c: { k: 'check', name: 'Douse', el: 'water', need: 6 }, r: { k: 'rw', name: 'Ashfall', pct: 0.24 }, s: { k: 'shield', name: 'Crust', n: 5, t: 1 }, m: { k: 'combos', name: 'Scale the Tusks', need: 6 } }, ['a', 'c', 's', 'm', 'r', 'c']),
    tenc('t_verdigris', 'Verdigris', 'Dragon of Old Copper', 'wood', { a: { k: 'auto', name: 'Rust Claw', pct: 0.12 }, c: { k: 'check', name: 'Burn the Patina', el: 'fire', need: 6 }, p: { k: 'poi', name: 'Verdigris Rain', n: 7 }, t: { k: 'tb', name: 'Copper Fang', pct: 0.55 }, m: { k: 'combos', name: 'Wing Rhythm', need: 6 } }, ['a', 'p', 'c', 't', 'm', 'c']),
    tenc('t_hollowtide', 'Hollowtide', 'The Empty Sea King', 'water', { a: { k: 'auto', name: 'Hollow Lash', pct: 0.12 }, i: { k: 'cloud', name: 'Sea Fog', n: 9 }, c: { k: 'check', name: 'Root the Tide', el: 'wood', need: 6 }, r: { k: 'rw', name: 'King Tide', pct: 0.25 }, m: { k: 'combos', name: 'Break the Crown', need: 7 } }, ['a', 'i', 'c', 'r', 'm', 'c']),
    tenc('t_astralwyrm', 'Astralwyrm', 'Breath Between Stars', 'dark', { a: { k: 'auto', name: 'Void Breath', pct: 0.13 }, j: { k: 'jam', name: 'Star Scales', n: 7 }, c: { k: 'check', name: 'Kindle a Star', el: 'light', need: 6 }, t: { k: 'tb', name: 'Gravity Bite', pct: 0.6 }, m: { k: 'combos', name: 'Orbit', need: 7 } }, ['a', 'c', 'j', 'm', 't', 'c']),
    tenc('t_ruinstar', 'Ruinstar', 'The Comet That Came Back', 'light', { a: { k: 'auto', name: 'Impact', pct: 0.13 }, b: { k: 'barrier', name: 'Corona', t: 1 }, c: { k: 'check', name: 'Swallow the Light', el: 'dark', need: 7 }, r: { k: 'rw', name: 'Second Impact', pct: 0.28 }, m: { k: 'combos', name: 'Ride the Tail', need: 7 } }, ['a', 'c', 'b', 'm', 'r', 'c'])];
  TITANS.forEach(function (b) { D.GUILD_BOSSES.push({ id: b.id, name: b.name, art: b.art }); });
  var RIVALG = ['Ironpetal', 'Null Parade', 'Saffron Watch', 'The Quiet Choir', 'Cobalt Union', 'Last Lantern', 'Mirrorwake', 'Honey Court', 'Dune Republic'], TT = 7, TATT = 2;
  function cyc() { return Math.floor((M.dayStart() - Date.UTC(2026, 11, 21)) / (3 * M.DAY)); } function cycEnd() { return M.dayStart() + (3 - (((Math.round((M.dayStart() - Date.UTC(2026, 11, 21)) / M.DAY) % 3) + 3) % 3)) * M.DAY; }
  function titan() { var c = cyc(); return TITANS[((c % 5) + 5) % 5]; }
  function est() { return S().stats.dpt || M.estDamage() * 4; } // measured damage per turn, or a guess before the first battles
  // v4.4.2: rival guilds, Titan milestones and Guild War defenders follow a grounded mortal curve (world progression + a modest guild-level
  // factor), never the player's Ascension damage. Early players stay gentle: the baseline never exceeds their own measured damage.
  function titanCap() { var gl = G() ? (G().lvl || 1) : 1; return Math.min(1e10, Math.round(M.mortalPower() * (1 + 0.025 * gl))); }
  function titanBase() { var cap = titanCap(), p = est(); if (!(p > 0) || !isFinite(p)) p = cap; return Math.max(1, Math.min(p, cap)); }
  function groundTitan() { var t = G() && G().titan; if (!t || t.c < 0) return; var cap = titanCap(); if (!(t.e > 0) || !isFinite(t.e) || t.e > cap) t.e = titanBase(); } // migrate saves inflated by the old rubber-banding
  function tFrac() { return clamp(1 - (cycEnd() - M.now()) / (3 * M.DAY), 0.01, 1); }
  function tMates(fr) { var g = G(), t = g.titan; groundTitan(); return t.e * g.mem.reduce(function (a, m) { return a + m.p; }, 0) * 5.2 * fr; }
  function tBoard(fr) { var t = G().titan; groundTitan(); var R = M.rng(M.hash('titan' + t.c)); return RIVALG.map(function (n) { return { n: n, d: t.e * (40 + R() * 135) * Math.pow(fr, 0.95 + R() * 0.1) }; }).concat([{ n: G().name, d: t.dmg + tMates(fr), you: 1 }]).sort(function (a, b) { return b.d - a.d; }); }
  function rankR(r) { return r === 1 ? { shards: 30, gems: 250, cores: 10, marks: 150 } : r <= 3 ? { shards: 20, gems: 180, cores: 7, marks: 110 } : r <= 6 ? { shards: 12, gems: 120, cores: 5, marks: 80 } : { shards: 6, gems: 80, cores: 3, marks: 50 }; }
  var TMILE = [{ x: 6, r: { marks: 30, dust: 30 } }, { x: 14, r: { cores: 4, gems: 40 } }, { x: 26, r: { shards: 4, marks: 60 } }, { x: 42, r: { cores: 8, gems: 80 } }, { x: 65, r: { shards: 8, dust: 100 } }];
  function titanRoll() { var t = G().titan, c = cyc(); if (t.c === c) { groundTitan(); return; } if (t.c >= 0 && t.dmg > 0) { var b = tBoard(1), r = b.map(function (x) { return x.you ? 1 : 0; }).indexOf(1) + 1; t.pend = { r: r, n: TITANS[((t.c % 5) + 5) % 5].name }; log('The siege of ' + t.pend.n + ' ended. The guild placed #' + r + '.'); } t.c = c; t.dmg = 0; t.best = 0; t.m = {}; t.e = titanBase(); }
  C.MODES.titan = common({
    entrance: 'TITAN SIEGE', floorValue: function () { return clamp(S().highest + 2, 10, 45); }, canStart: function () { if (!G()) return 'Join a guild first.'; tick(); return G().lvl < 4 ? 'Guild level 4 opens the siege.' : G().day.titan >= TATT ? 'No siege attempts left today.' : null; },
    makeWaves: function (x, f) { var b = titan(), e = mk(b, f); e.max = e.hp = Math.round(titanBase() * 4000); e.shared = true; return { waves: [[e]], realm: M.realmFor(b.el, 'assets/bg/titan.jpg', 'Titan Siege'), el: b.el }; },
    label: function () { var b = titan(); return lbl('Titan Siege · ' + b.name, 'assets/bg/titan.jpg', b.el, 'It cannot be killed, only measured. ' + TT + ' turns. Every mechanic you pass adds +15% damage for the rest of the attempt.', 'Siege'); },
    onStart: function (B) { G().day.titan++; B.turnLimit = TT; B.g0 = B.enemies[0].hp; B.raceDmg = 0; groundTitan(); pickAllies(B); Mech.setup(B, B.enemies[0], titan(), { noPhaseCap: true }); B.enemies[0].phaseTxt = 'Endless HP'; B.enemies[0].ticks = []; C.track('titan', 1); },
    afterTurn: async function (B) { if (B.turn >= B.turnLimit) titanEnd(B, 1); }, victory: function (B) { titanEnd(B, 1); }, defeat: function (B) { titanEnd(B, 0); }
  });
  function titanEnd(B, ok) {
    B.over = true; C.phase = 'idle'; var g = G(), t = g.titan, s = S(), dmg = Math.max(B.raceDmg || 0, Math.max(0, B.g0 - B.enemies.filter(function (e) { return e.shared; })[0].hp)), lines = [M.rw('gems', fmt(dmg) + ' damage')], m0 = Math.round((25 + Math.min(40, dmg / t.e)) * C.modeMult('wb')); t.dmg += dmg; t.best = Math.max(t.best, dmg); m0 = C.gainMarks(m0); contrib(25); lines.push(M.rw('gems', '+' + m0 + ' Guild Marks'));
    TMILE.forEach(function (m, i) { if (!t.m[i] && t.dmg >= t.e * m.x) { t.m[i] = 1; lines.push(M.rw('gems', 'Milestone ' + (i + 1) + ': ' + V.grant(m.r))); } }); C.sfx(ok ? 'victory' : 'defeat'); var left = TATT - g.day.titan, r = tBoard(tFrac()).map(function (x) { return x.you ? 1 : 0; }).indexOf(1) + 1;
    M.resultModal({ B: B, win: !!ok, banner: ok ? 'SIEGE LOGGED' : 'KNOCKED OUT', title: titan().name, lines: lines, xp: Math.round(30 * Math.pow(1.14, B.f - 1)), bond: 1, extra: '<p class="hint">Mechanics passed ' + B.mech.passed + '. The guild is #' + r + ' of ' + (RIVALG.length + 1) + ' right now.</p>', buttons: [{ label: 'Guild ▶', cls: 'big', fn: function () { C.endBattleUI(); open('titan'); } }].concat(left > 0 ? [{ label: 'Retry (' + left + ')', fn: function () { C.startBattle('titan', 1); } }] : []) });
  }

  // ================================================================ guild war: a week against one rival house
  function wFrac() { return clamp((M.now() - M.weekStart()) / (7 * M.DAY), 0, 1); }
  function foeGuild() { var g = G(), R = M.rng(M.hash('war' + g.war.wk + g.name)), n = RIVALG[Math.floor(R() * RIVALG.length)]; return { name: n, str: 0.8 + R() * 0.5, mem: mkMembers('foe' + g.war.wk + n, 5) }; }
  function mateWar(fr) { return G().mem.reduce(function (a, m) { return a + m.p; }, 0) * 26 * fr; }
  function foeWar(fr) { return foeGuild().str * (G().mem.length * 1.05 * 26 + 260) * Math.pow(fr, 0.96); }
  C.MODES.gwar = common({
    entrance: null, floorValue: function (i) { return clamp(S().highest + (i - 1) * 2, 8, 70); }, canStart: function () { if (!G()) return 'Join a guild first.'; tick(); return G().lvl < 5 ? 'Guild level 5 opens wars.' : G().day.war >= 3 ? 'No war banners left today.' : null; },
    makeWaves: function (i, f) { var F = foeGuild(), R = M.rng(M.hash(M.dkey() + i)), pw = titanBase(), th = C.buildTeam().team.reduce(function (a, h) { return a + (h ? h.hp : 0); }, 0), atkCap = C.scaleAtk(f) * 3, hs = D.HEROES.filter(function (h) { return h.rarity >= 4 && (!h.mythic || S().highest >= 25 && i === 3); }), l = []; while (l.length < 3) { var h = hs[Math.floor(R() * hs.length)]; if (l.some(function (e) { return e.id === 'hero_' + h.id; })) continue; var e = C.mkEnemy({ id: 'hero_' + h.id, name: h.name, title: F.mem[i].n, el: h.el, art: h.art, hp: 1, atk: 1, cd: 2, pat: ['atk', 'multi', h.rarity >= 5 ? 'shield' : 'jam'] }, f, { hp: 1, atk: 1 }, false); e.hp = e.max = Math.round(pw * (0.7 + i * 0.45)); e.atk = Math.max(1, Math.round(Math.min(th * (0.035 + i * 0.02), atkCap * (0.6 + i * 0.2)))); l.push(e); } return { waves: [l], realm: M.realmFor('light', 'assets/bg/raid_coliseum.jpg', 'Guild War'), el: 'light' }; },
    label: function (i) { var F = foeGuild(); return Object.assign(lbl('Guild War · vs ' + F.mem[i || 1].n, 'assets/bg/raid_coliseum.jpg', 'light', 'Beat this defender of ' + F.name + '. Fewer turns means more war points.', 'War'), { boss: false }); },
    onStart: function (B) { G().day.war++; pickAllies(B); C.track('gwar', 1); }, heroMult: function () { return 1; },
    victory: function (B) { var g = G(), i = B.floor, st = B.turn <= 3 ? 3 : B.turn <= 6 ? 2 : 1, p = 15 + i * 10 + st * 10; g.war.you += p; var wm = C.gainMarks(10 + i * 5); contrib(15); M.resultModal({ B: B, win: true, banner: C.stars(st), title: 'Defender beaten in ' + B.turn + ' turns', lines: [M.rw('gems', '+' + p + ' war points'), M.rw('gems', '+' + wm + ' Guild Marks')], xp: Math.round(30 * Math.pow(1.14, B.f - 1)), bond: 1, buttons: [{ label: 'Guild ▶', cls: 'big', fn: function () { C.endBattleUI(); open('war'); } }] }); },
    defeat: function (B) { G().war.you += 5; C.sfx('defeat'); M.resultModal({ B: B, win: false, banner: 'REPELLED', title: 'The defender held', lines: [M.rw('', '+5 war points')], xp: 0, buttons: [{ label: 'Guild ▶', cls: 'big', fn: function () { C.endBattleUI(); open('war'); } }] }); }
  });

  // ================================================================ donations, orders, shop
  function contrib(n) { var g = G(); n = Math.round(n); g.w += n; g.tot += n; addXp(n); g.funds += n; }
  function donCost(i) { var h = S().highest; return [{ gold: Math.round(600 * Math.pow(1.15, h) * (1 + G().day.don)) }, { mats: 15 }, { gems: 60 }][i]; }
  var DON = [{ n: 'Gold', xp: 40, mk: 12 }, { n: 'Essence', xp: 60, mk: 18 }, { n: 'Gems', xp: 140, mk: 45 }], DMAX = 5;
  function donate(i) { var g = G(), s = S(), c = donCost(i), d = DON[i]; if (g.day.don >= DMAX) return; if (c.gold) { if (s.gold < c.gold) return; s.gold -= c.gold; } if (c.gems) { if (s.gems < c.gems) return; s.gems -= c.gems; } if (c.mats) { if (D.ATTR.some(function (k) { return s.mats[k] < c.mats; })) return; D.ATTR.forEach(function (k) { s.mats[k] -= c.mats; }); } g.day.don++; var dmk = Math.round(d.mk * (C.guildDonMult ? C.guildDonMult() : 1)); g.marks += dmk; contrib(d.xp); g.funds += d.xp; C.track('gdon', 1); fin('+' + d.xp * 2 + ' guild funds, +' + dmk + ' Marks'); }
  var ORD = [{ id: 'win', n: 'Win battles', ev: 'win', need: 10 }, { id: 'c7', n: 'Make 7+ combos', ev: 'combo7', need: 5 }, { id: 'boss', n: 'Defeat bosses', ev: 'boss', need: 3 }, { id: 'skill', n: 'Use heroine skills', ev: 'skill', need: 12 }, { id: 'don', n: 'Donate to the guild', ev: 'gdon', need: 2 }, { id: 'dgn', n: 'Clear guild dungeons', ev: 'gdgn', need: 2 }, { id: 'orbs', n: 'Clear orbs', ev: 'orbs', need: 600 }];
  function orders() { var g = G(), R = M.rng(M.hash('ord' + g.day.k)), l = ORD.slice(), o = []; while (o.length < 4) o.push(l.splice(Math.floor(R() * l.length), 1)[0]); return o; }
  C.trackers.push(function (ev, n) { var g = G(); if (!g) return; if (g.day.k !== M.dkey()) g.day = blankDay(M.dkey()); g.day.q[ev] = (g.day.q[ev] || 0) + n; });
  function claimOrd(o) { var g = G(); if (g.day.qc[o.id] || (g.day.q[o.ev] || 0) < o.need) return; g.day.qc[o.id] = 1; g.marks += 25; S().gems += 10; contrib(45); C.track('guildq', 1); fin('+25 Marks, +10 ◆, +45 guild XP'); }
  var SHOP = [{ id: 'shard', n: '10 Mythic Shards', c: 220, w: 3, r: { shards: 10 } }, { id: 'core', n: '8 Relic Cores', c: 120, w: 5, r: { cores: 8 } }, { id: 'dust', n: '80 Stardust', c: 90, w: 5, r: { dust: 80 } }, { id: 'gear', n: 'Guild set piece', c: 320, w: 2 }, { id: 'gems', n: '100 ◆', c: 100, w: 5, r: { gems: 100 } }, { id: 'mats', n: '60 of each Essence', c: 80, w: 5, r: { mats: 60 } }, { id: 'raid', n: '+1 raid attempt today', c: 60, w: 3 }, { id: 'key', n: '+1 dungeon key today', c: 40, w: 7 }];
  function buy(it) { var g = G(), n = g.shop.got[it.id] || 0; if (g.marks < it.c || n >= it.w) return; var m; if (it.id === 'gear') { var gg = guildGear(), r = C.addGear(gg); m = r.salvaged ? 'Inventory full: salvaged' : 'Got ' + gg.name; } else if (it.id === 'raid') { g.day.raid--; m = '+1 raid attempt'; } else if (it.id === 'key') { g.day.keys--; m = '+1 dungeon key'; } else m = V.grant(it.r); g.marks -= it.c; g.shop.got[it.id] = n + 1; fin(m); }
  function fin(m, snd) { C.dirty(); C.sfx(snd || 'coin'); C.save(); C.renderAll(); if (m) C.toast(m); C.checkAch(); }

  // ================================================================ screens
  var tab = 'hall';
  function open(t) { tab = t || 'hall'; M.open('guild'); }
  function crest(g, cls) { return '<span class="crest ' + (cls || '') + '" style="--c:' + COLORS[g.color] + '">' + window.OSIcons.svg(CRESTS[g.crest]) + '</span>'; }
  function art(p) { return ' style="--art:url(\'' + window.OSAbs(p) + '\')"'; }
  var draft = { crest: 0, color: 0, name: '' };
  function joinHtml() {
    return '<div class="v4hero"' + art('assets/bg/guild_hall.jpg') + '><h3>Find your people</h3><p>A guild opens co-op raids, dungeons, Titan sieges, wars and shared upgrades. Guildmates are simulated on this device and keep working while you are away.</p></div>' +
      '<h3>Join a guild</h3><div class="v4grid">' + OFFERS.map(function (o, i) { return '<div class="v4card gjoin">' + crest(o) + '<div><b>' + o.name + '</b><small>' + o.motto + '</small><small>Level ' + o.lvl + ' · 14 members · ' + o.perkT + '</small></div><button class="small" data-gj="' + i + '">Join</button></div>'; }).join('') + '</div>' +
      '<h3>Or found your own</h3><div class="glass gfound"><label>Guild name<input id="gName" maxlength="22" placeholder="Name your guild" value="' + esc(draft.name) + '"></label><div class="crestpick">' + CRESTS.map(function (c, i) { return '<button data-cr="' + i + '" class="' + (draft.crest === i ? 'on' : '') + '" aria-label="Crest ' + (i + 1) + '">' + window.OSIcons.svg(c) + '</button>'; }).join('') + '</div><div class="crestpick col">' + COLORS.map(function (c, i) { return '<button data-cc="' + i + '" class="' + (draft.color === i ? 'on' : '') + '" style="--c:' + c + '" aria-label="Colour ' + (i + 1) + '"></button>'; }).join('') + '</div><p class="hint">Starts at level 1 with 9 members and grows from there. Costs 200 ◆.</p><button id="gFound" class="big"' + (S().gems < 200 ? ' disabled' : '') + '>Found guild · ◆ 200</button></div>';
  }
  function joinWire() {
    $$('[data-gj]').forEach(function (b) { b.onclick = function () { create(OFFERS[+b.dataset.gj]); tick(); fin('Welcome to ' + G().name, 'fanfare'); }; }); $('#gName').oninput = function () { draft.name = this.value; };
    $$('[data-cr]').forEach(function (b) { b.onclick = function () { draft.crest = +b.dataset.cr; C.renderAll(); }; }); $$('[data-cc]').forEach(function (b) { b.onclick = function () { draft.color = +b.dataset.cc; C.renderAll(); }; });
    $('#gFound').onclick = function () { var n = draft.name.trim().replace(/\s+/g, ' ').slice(0, 22); if (n.length < 2) return C.toast('Give the guild a name first.'); if (S().gems < 200) return; S().gems -= 200; create({ name: n, motto: 'Founded today.', crest: draft.crest, color: draft.color, own: true, lvl: 1, perk: 'atk' }); tick(); fin(n + ' is founded', 'fanfare'); };
  }
  function pend() {
    var g = G(), o = ''; if (g.titan.pend) o += '<div class="glass gpend"><div><b>' + g.titan.pend.n + ' siege: rank #' + g.titan.pend.r + '</b><small>' + V.rwText(rankR(g.titan.pend.r)) + '</small></div><button id="pTitan" class="small">Claim</button></div>';
    if (g.pendWar) o += '<div class="glass gpend"><div><b>' + (g.pendWar.win ? 'War won' : 'War lost') + ' against ' + g.pendWar.n + '</b><small>' + fmt(g.pendWar.you) + ' to ' + fmt(g.pendWar.foe) + ' · ' + V.rwText(warR(g.pendWar)) + '</small></div><button id="pWar" class="small">Claim</button></div>'; return o;
  }
  function warR(p) { return p.win ? { shards: p.me ? 15 : 5, gems: 150, marks: 120 } : { shards: p.me ? 4 : 1, gems: 50, marks: 40 }; }
  var TABS = [['hall', 'Hall'], ['raid', 'Raid'], ['dgn', 'Dungeons'], ['titan', 'Titan'], ['war', 'War'], ['tech', 'Upgrades'], ['shop', 'Shop'], ['mem', 'Members']];
  var P = {
    hall: function () {
      var g = G(), full = g.day.don >= DMAX;
      return pend() + '<div class="gcols"><div><h3>Donate <span class="hint">' + (DMAX - g.day.don) + ' of ' + DMAX + ' left today</span></h3><div class="v4list">' + DON.map(function (d, i) { var c = donCost(i), s = S(), ok = !full && (c.gold ? s.gold >= c.gold : c.gems ? s.gems >= c.gems : D.ATTR.every(function (k) { return s.mats[k] >= c.mats; })); return '<div class="v4row"><b>' + (c.gold ? fmt(c.gold) + ' ●' : c.gems ? c.gems + ' ◆' : c.mats + ' each Essence') + '</b><span>+' + d.xp * 2 + ' funds · +' + d.mk + ' Marks</span><button class="small" data-dn="' + i + '"' + (ok ? '' : ' disabled') + '>Donate</button></div>'; }).join('') + '</div>' +
        '<h3>Today\u2019s orders</h3><div class="v4list">' + orders().map(function (o) { var v = Math.min(o.need, g.day.q[o.ev] || 0), c = g.day.qc[o.id]; return '<div class="v4row' + (c ? ' got' : '') + '"><b>' + o.n + '</b><span>' + v + '/' + o.need + '</span><button class="small" data-od="' + o.id + '"' + (c || v < o.need ? ' disabled' : '') + '>' + (c ? 'Done' : 'Claim') + '</button></div>'; }).join('') + '</div></div>' +
        '<div><h3>Guild chat</h3><div class="gchat">' + g.chat.slice(-9).map(function (c) { return '<div><span class="mini-pic">' + ART.portrait(HERO[c.h] || HERO.akane) + '</span><p><b>' + esc(c.n) + '</b>' + esc(c.x) + '</p></div>'; }).join('') + '</div><p class="hint">Members are simulated. Nobody else can see this.</p><h3>Log</h3><ul class="glog">' + g.log.slice(0, 6).map(function (l) { return '<li>' + esc(l.x) + '</li>'; }).join('') + '</ul></div></div>';
    },
    raid: function () {
      var g = G(), R = g.raid, b = WING[R.i], mx = rMax(R.tier, R.i), left = Math.max(0, RATT - g.day.raid), lk = g.lvl < 3, wk = M.weekStart() + 7 * M.DAY;
      return '<div class="gboss" style="--c:' + D.EL[b.el].color + '"><img src="' + b.art + '" alt=""><div><small>Tier ' + R.tier + ' · boss ' + (R.i + 1) + ' of 4</small><h3>' + b.name + '</h3><p>' + b.title + '</p><div class="gpool"><i style="width:' + (R.hp[R.i] / mx * 100) + '%"></i><span>' + fmt(R.hp[R.i]) + ' / ' + fmt(mx) + '</span></div><button id="grGo" class="big"' + (lk || !left ? ' disabled' : '') + '>' + (lk ? 'Opens at guild level 3' : 'Attack (' + left + ' left today)') + '</button></div></div>' +
        '<div class="wing">' + WING.map(function (w, i) { return '<div class="' + (i < R.i ? 'dead' : i === R.i ? 'on' : '') + '"><img src="' + w.art + '" alt=""><b>' + w.name + '</b><small>' + (i < R.i ? 'Defeated' : i === R.i ? Math.ceil(R.hp[i] / mx * 100) + '%' : 'Waiting') + '</small></div>'; }).join('') + '</div>' +
        '<p>Damage stays between attempts and guildmates keep chipping away. Clear all four and the next tier opens at once. Highest tier cleared: <b>' + R.best + '</b>. The wing resets in <span data-until="' + wk + '">' + M.dur(wk - M.now()) + '</span>.</p><h3>Her mechanics</h3><ul class="gmech">' + b.phases[0].tl.filter(function (k, i, a) { return a.indexOf(k) === i; }).map(function (k) { var m = Mech.mech(b, k, false), K = Mech.KIND[m.k]; return '<li><span class="int k-' + K.cls + '">' + K.icon + ' ' + m.name + '</span><small>' + Mech.hint(m) + '</small></li>'; }).join('') + '</ul>';
    },
    dgn: function () {
      var g = G(), k = keysMax() - g.day.keys, lk = g.lvl < 2;
      return '<div class="v4head flat"><b class="v4num">' + Math.max(0, k) + '</b><p class="hint grow">keys left today. Five rooms on one health bar, a blessing between rooms, two guildmates at your side.' + (lk ? ' <b>Opens at guild level 2.</b>' : '') + '</p></div><div class="dgrid">' + DGN.map(function (d, i) { var dp = dDepth(d.id); return '<div class="dcard"' + art(d.bg) + '><div><h3>' + d.name + '</h3><p>' + d.text + '</p><small>Drops: ' + d.gives + '</small></div><div class="dfoot"><span>Best depth ' + dp + '</span><button data-dg="' + (i * 1000 + dp + 1) + '"' + (lk || k <= 0 ? ' disabled' : '') + '>Depth ' + (dp + 1) + '</button>' + (dp ? '<button class="ghost small" data-dg="' + (i * 1000 + dp) + '"' + (lk || k <= 0 ? ' disabled' : '') + '>Farm ' + dp + '</button>' : '') + '</div></div>'; }).join('') + '</div>';
    },
    titan: function () {
      var g = G(), t = g.titan, b = titan(), left = Math.max(0, TATT - g.day.titan), lk = g.lvl < 4, l = tBoard(tFrac()), r = l.map(function (x) { return x.you ? 1 : 0; }).indexOf(1) + 1;
      return pend() + '<div class="gboss titan" style="--c:' + D.EL[b.el].color + '"><img src="' + b.art + '" alt=""><div><small>Titan siege · ends in <span data-until="' + cycEnd() + '">' + M.dur(cycEnd() - M.now()) + '</span></small><h3>' + b.name + '</h3><p>' + b.title + '</p><p>Your damage: <b>' + fmt(t.dmg) + '</b> · best attempt ' + fmt(t.best) + '</p><button id="tiGo" class="big"' + (lk || !left ? ' disabled' : '') + '>' + (lk ? 'Opens at guild level 4' : 'Lay siege (' + left + ' left today)') + '</button></div></div>' +
        '<div class="gcols"><div><h3>Your milestones</h3><div class="v4list">' + TMILE.map(function (m, i) { return '<div class="v4row' + (t.m[i] ? ' got' : '') + '"><b>' + fmt(t.e * m.x) + '</b><span>' + V.rwText(m.r) + '</span>' + V.bar(t.dmg / (t.e * m.x) * 100) + '</div>'; }).join('') + '</div></div><div><h3>Guild standings <span class="hint">you are #' + r + '</span></h3><div class="wb-board">' + l.map(function (x, i) { return '<div class="' + (x.you ? 'you' : '') + '"><span>#' + (i + 1) + '</span><b>' + esc(x.n) + '</b><i>' + fmt(x.d) + '</i></div>'; }).join('') + '</div><p class="hint">Rival guilds are simulated. At the end your guild earns ' + V.rwText(rankR(r)) + ' for rank #' + r + '.</p></div></div>';
    },
    war: function () {
      var g = G(), F = foeGuild(), fr = wFrac(), a = g.war.you + mateWar(fr), b = foeWar(fr), left = Math.max(0, 3 - g.day.war), lk = g.lvl < 5, wk = M.weekStart() + 7 * M.DAY;
      return pend() + '<div class="gwar"><div>' + crest(g, 'xl') + '<b>' + esc(g.name) + '</b><i>' + fmt(a) + '</i></div><span>vs</span><div>' + crest({ crest: M.hash(F.name) % 8, color: 7 }, 'xl') + '<b>' + F.name + '</b><i>' + fmt(b) + '</i></div></div><div class="wbar"><i style="width:' + (a / Math.max(1, a + b) * 100) + '%"></i></div><p>War ends in <span data-until="' + wk + '">' + M.dur(wk - M.now()) + '</span>. You have added <b>' + g.war.you + '</b> points. Record: ' + g.war.won + ' won, ' + g.war.lost + ' lost.</p>' + (lk ? '<p class="hint">Wars open at guild level 5.</p>' : '') +
        '<div class="v4list">' + [1, 2, 3].map(function (i) { var m = F.mem[i]; return '<div class="v4row"><span class="mini-pic">' + ART.portrait(HERO[m.h]) + '</span><b>' + m.n + '<small>' + ['Scout', 'Vanguard', 'Champion'][i - 1] + ' · up to ' + (45 + i * 10) + ' points</small></b><button class="small" data-wr="' + i + '"' + (lk || !left ? ' disabled' : '') + '>Challenge</button></div>'; }).join('') + '</div><p class="hint">' + left + ' banners left today. The rival guild is simulated.</p>';
    },
    tech: function () {
      var g = G(); return '<div class="v4head flat"><b class="v4num">' + fmt(g.funds) + '</b><p class="hint grow">guild funds. Members add to this around the clock; donations, orders and boss kills add more. Upgrades help every heroine and survive Rebirth.</p></div><div class="v4grid">' + TECH.map(function (t) { var l = tl(t.id), mx = l >= tMax(t), c = tCost(t, l), lk = t.l && g.lvl < t.l; return '<div class="v4card' + (lk ? ' off' : '') + '"><div><b>' + t.name + ' <span class="hint">' + l + '/' + tMax(t) + '</span></b><small>' + (lk ? 'Opens at guild level ' + t.l : mx ? tText(t, l) : (l ? tText(t, l) + ' → ' : '') + tText(t, l + 1)) + '</small></div><button class="small" data-tc="' + t.id + '"' + (mx || lk || g.funds < c ? ' disabled' : '') + '>' + (mx ? 'Max' : fmt(c)) + '</button></div>'; }).join('') + '</div>';
    },
    shop: function () { var g = G(); return '<div class="v4head flat"><b class="v4num">' + fmt(g.marks) + '</b><p class="hint grow">Guild Marks. Stock refills every Monday.</p></div><div class="v4grid">' + SHOP.map(function (i) { var n = g.shop.got[i.id] || 0; return '<div class="v4card"><div><b>' + i.n + '</b><small>' + (i.w - n) + ' left this week</small></div><button class="small" data-sh="' + i.id + '"' + (n >= i.w || g.marks < i.c ? ' disabled' : '') + '>' + i.c + ' Marks</button></div>'; }).join('') + '</div><p class="hint">Guild sets: ' + Object.keys(D.GUILD_SETS).map(function (k) { return '<b>' + D.SETS[k].name + '</b> ' + D.SETS[k].desc; }).join(' · ') + '</p>'; },
    mem: function () {
      var g = G(), you = { n: 'You', h: C.team().filter(Boolean)[0], w: g.w, tot: g.tot, role: g.own ? 'Guildmaster' : 'Member', you: 1 }, l = g.mem.concat([you]).sort(function (a, b) { return b.w - a.w; });
      return '<h3>' + l.length + ' members <span class="hint">contribution this week</span></h3><div class="gmem">' + l.map(function (m, i) { return '<div class="' + (m.you ? 'you' : '') + '"><span>' + (i + 1) + '</span><span class="mini-pic">' + ART.portrait(HERO[m.h] || HERO.akane) + '</span><b>' + esc(m.n) + '<small>' + m.role + '</small></b><i>' + fmt(m.w) + '<small>' + fmt(m.tot) + ' total</small></i></div>'; }).join('') + '</div><div class="modal-actions"><button id="gLeave" class="ghost small">Leave guild</button></div>';
    }
  };
  function wire() {
    var q = function (sel, f) { $$(sel).forEach(function (b) { b.onclick = function () { C.sfx('click'); f(b); }; }); }, go = function (id, m) { if ($(id)) $(id).onclick = function () { M.startMode(m, 1); }; };
    q('[data-gt]', function (b) { tab = b.dataset.gt; C.renderAll(); }); q('[data-dn]', function (b) { donate(+b.dataset.dn); }); q('[data-od]', function (b) { claimOrd(ORD.filter(function (o) { return o.id === b.dataset.od; })[0]); }); q('[data-dg]', function (b) { M.startMode('gdgn', +b.dataset.dg); }); q('[data-wr]', function (b) { M.startMode('gwar', +b.dataset.wr); });
    q('[data-sh]', function (b) { buy(SHOP.filter(function (i) { return i.id === b.dataset.sh; })[0]); }); q('[data-tc]', function (b) { var g = G(), t = TECH.filter(function (x) { return x.id === b.dataset.tc; })[0], l = tl(t.id), c = tCost(t, l); if (g.funds < c || l >= tMax(t) || t.l && g.lvl < t.l) return; g.funds -= c; g.tech[t.id] = l + 1; fin(t.name + ' ' + (l + 1) + ' · ' + tText(t, l + 1), 'crack'); });
    go('#grGo', 'graid'); go('#tiGo', 'titan');
    if ($('#pTitan')) $('#pTitan').onclick = function () { var p = G().titan.pend; G().titan.pend = null; if (p.r === 1) M.giveTitle('titan1', 'Siege Champion'); fin(V.grant(rankR(p.r)), 'fanfare'); }; if ($('#pWar')) $('#pWar').onclick = function () { var p = G().pendWar; G().pendWar = null; fin(V.grant(warR(p)), 'fanfare'); };
    if ($('#gLeave')) $('#gLeave').onclick = function () { C.showModal('<h2>Leave ' + esc(G().name) + '?</h2><p>You lose this guild\u2019s level, upgrades, Marks, dungeon depths and raid tier. This cannot be undone.</p><div class="modal-actions"><button id="glNo" class="big">Stay</button><button id="glYes" class="ghost">Leave guild</button></div>'); $('#glNo').onclick = C.closeModal; $('#glYes').onclick = function () { if (C.B && !C.B.over) return C.toast('Finish the current battle first.'); S().guild = null; C.closeModal(); fin('You left the guild.'); }; };
  }
  M.page('guild', {
    name: 'Guild', icon: '⚑', order: 1, color: '#ff9ccf', art: 'assets/bg/guild_hall.jpg',
    locked: function () { return C.peak() < 5 ? 'Clear floor 5' : null; },
    sub: function () { var g = G(); return g ? esc(g.name) + ' · level ' + g.lvl : 'Join or found a guild'; },
    dot: function () { var g = G(); if (!g) return true; return !!(g.titan.pend || g.pendWar || g.day.don === 0 || orders().some(function (o) { return !g.day.qc[o.id] && (g.day.q[o.ev] || 0) >= o.need; })); },
    render: function (host) {
      var g = G(); if (!g) { host.innerHTML = joinHtml(); joinWire(); return; } tick(); g = G();
      var used = { raid: g.lvl >= 3 && g.day.raid < RATT, dgn: g.lvl >= 2 && g.day.keys < keysMax(), titan: g.lvl >= 4 && g.day.titan < TATT, war: g.lvl >= 5 && g.day.war < 3 };
      host.innerHTML = '<div class="ghead"' + art('assets/bg/guild_hall.jpg') + '>' + crest(g, 'xl') + '<div class="grow"><h3>' + esc(g.name) + '</h3><p>' + esc(g.motto) + '</p>' + V.bar(g.lvl >= LMAX ? 100 : g.xp / lvNeed(g.lvl) * 100) + '<small>Level ' + g.lvl + ' · ' + (g.lvl >= LMAX ? 'max' : fmt(g.xp) + '/' + fmt(lvNeed(g.lvl)) + ' XP') + ' · all heroines +' + g.lvl + '% ATK and HP</small></div><div class="gmarks"><b>' + fmt(g.marks) + '</b><small>Marks</small></div></div>' +
        '<div class="chiprow gtabs">' + TABS.map(function (t) { return '<button class="pchip' + (tab === t[0] ? ' on' : '') + (used[t[0]] ? ' aff' : '') + '" data-gt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="gBody">' + P[tab]() + '</div>'; wire();
    }
  });
  C.viewHooks.push(function () { if (G() && !G().raid.hp) tick(); });
  window.OSGuild = { create: create, tick: tick, WING: WING, DGN: DGN, TITANS: TITANS, TECH: TECH, open: open, addXp: addXp, OFFERS: OFFERS, BOON: BOON };
})();
