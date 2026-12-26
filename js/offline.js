/* Orb Sirens v2.3 - offline auto battles.
   When the player comes back, the auto battles that would have run while away (auto-repeat and/or auto-play on the
   stage/mode they left running) are simulated from team power vs stage power, and their rewards are added on top of
   the usual offline gains. */
(function () {
  'use strict';
  var C = window.OSCore, S = function () { return C.S; }, D = window.OS_DATA;
  var ATTR = D.ATTR;
  function U(k) { return C.U(k) || 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(n) { return C.fmt ? C.fmt(n) : String(Math.round(n)); }
  function PS() { try { return window.OrbSirens.pather.settings || {}; } catch (e) { return {}; } }

  // ---------------------------------------------------------------- run tracking
  var booted = false;
  function modalOpen() { var m = document.querySelector('#modal'); return !!m && !m.classList.contains('hidden'); }
  function snapshot() {
    var s = S(), B = C.B, r = s.autoRun;
    if (!r || typeof r !== 'object') r = s.autoRun = { mode: null, floor: 1, st: 'none', rep: false, ap: false };
    if (B) {
      if (!B.over) { r.mode = B.mode; r.floor = B.floor; r.st = 'battle'; }
      else if (modalOpen()) {
        r.mode = B.mode; r.floor = B.floor; r.st = 'result';
        var bn = document.querySelector('#modalBody .rbanner'), bt = bn ? bn.textContent : '';
        r.lost = /DEFEAT|WIPE|KNOCKED OUT/.test(bt) || (!bn && !!document.querySelector('#modalBody .result.lose'));
      }
    } else if (booted) r.st = 'none'; // no battle running any more (only meaningful once the page has finished loading)
    r.rep = !!s.opts.autoRepeat;
    // auto-play lives in the pather settings, which load after this script: before that, keep the saved value
    if (B) { var ps = PS(); if (ps && 'autoPlay' in ps) r.ap = !!ps.autoPlay; }
    return r;
  }
  function qualifies(r) {
    if (!r || !r.mode) return false;
    if (r.st === 'battle') return !!(r.rep || r.ap);
    // v2.5.1: Repeat ON keeps farming even if the player left on a defeat screen
    if (r.st === 'result') return !!r.rep;
    return false;
  }

  // ---------------------------------------------------------------- team / stage estimates
  function teamStats() {
    var T = C.buildTeam(), atk = 0, hp = 0;
    T.team.forEach(function (h) { if (h) { atk += h.atk; hp += h.hp; } });
    return { atk: atk, hp: hp };
  }
  function stageInfo(mode, floor) {
    var f, waves = 3, ehp = 0, eatk = 0, bosses = 0, mobs = 0, matEl = 'fire', name = '';
    var sc = C.scaleHp, sa = C.scaleAtk;
    if (mode === 'realm' || mode === 'abyss') {
      f = mode === 'abyss' ? 25 + floor : floor;
      var fi = mode === 'abyss' ? ((f - 25) % 5 === 0 ? 5 : 1) : ((f - 1) % 5) + 1;
      mobs = fi === 5 ? 4 : 3 * (f > 7 ? 3 : f > 1 ? 2.5 : 1);
      ehp = mobs * sc(f) + (fi === 5 ? 7 * sc(f) : 0);
      bosses = fi === 5 ? 1 : 0;
      eatk = sa(f) * (fi === 5 ? 1.2 : 1) * 1.6;
      var rIdx = clamp(Math.floor((f - 1) / 5), 0, D.REALMS.length - 1); matEl = mode === 'abyss' ? ATTR[(f - 26 + 500) % 5] : (D.REALMS[rIdx] ? D.REALMS[rIdx].el : ATTR[rIdx % 5]);
      name = mode === 'abyss' ? 'Abyss depth ' + floor : 'Realm floor ' + floor;
    } else if (mode === 'vault') {
      f = Math.max(3, S().highest); waves = 2; mobs = 4;
      ehp = 4 * sc(f) * 1.6; eatk = sa(f) * 0.6 * 2;
      matEl = ATTR[new Date().getDay() % 5]; name = 'Daily Vault';
    } else if (mode === 'event') {
      var E = window.OSEvents, i = floor - 1, e = E.current();
      f = C.MODES.event.floorValue(floor);
      var boss = i === 2 || i === 5;
      mobs = 3 * (1.5 + (i >= 3 ? 1 : 0)) - (boss ? 1 : 0);
      ehp = mobs * sc(f) + (boss ? 7 * sc(f) * (i === 5 ? 1.3 : 1) : 0); bosses = boss ? 1 : 0;
      eatk = sa(f) * (boss ? 1.4 : 1) * 1.6;
      matEl = e.el; name = e.icon + ' ' + e.name + ' · stage ' + floor + '/6';
    } else if (mode === 'tower') {
      var d = window.OSTower.floorDef(floor);
      f = d.f; waves = d.boss ? 3 : 2;
      mobs = (waves - (d.boss ? 1 : 0)) * (1.5 + (floor > 40 ? 1 : 0));
      ehp = mobs * sc(f) * 0.95 + (d.boss ? 6.5 * sc(f) : 0); bosses = d.boss ? 1 : 0;
      eatk = sa(f) * (d.boss ? 1.3 : 1) * 1.5;
      matEl = d.enemyEl; name = 'Tower floor ' + floor;
    } else if (mode === 'raid') {
      var R = window.OSRaids, rd = R.decode(floor), T2 = R.TIERS[rd.t];
      f = T2.f[rd.sav ? 1 : 0]; waves = 1; bosses = 1;
      ehp = R.raidHp(rd.t, rd.e, rd.sav); eatk = sa(f) * (rd.sav ? 1.3 : 1) * 1.5;
      name = 'Raid · ' + T2.encs[rd.e].name + (rd.sav ? ' (Savage)' : '');
    } else if (mode === 'wb') {
      f = C.MODES.wb.floorValue(1); waves = 1; bosses = 1; ehp = 1e18; eatk = sa(f) * 1.2;
      name = 'World Boss';
    } else if (mode === 'arena') {
      f = C.MODES.arena.floorValue(); waves = 1; mobs = 3;
      var rv = S().arena.rivals[floor - 1];
      ehp = 3 * sc(f) * 1.2 * (rv ? rv.diff : 1); eatk = sa(f) * (rv ? rv.diff : 1) * 1.5;
      name = 'Arena · vs ' + (rv ? rv.name : 'rival');
    } else return null;
    return { f: f, waves: waves, ehp: ehp, eatk: eatk, bosses: bosses, mobs: mobs, matEl: matEl, name: name };
  }
  function dptOf(ts) { var d = S().stats.dpt || 0; return Math.max(1, d > 0 ? 0.7 * d + 0.3 * ts.atk * 2.2 : ts.atk * 2.2); }
  function estimate(mode, floor) {
    var st = stageInfo(mode, floor); if (!st) return null;
    var ts = teamStats(), dpt = dptOf(ts);
    var turns, win;
    if (mode === 'wb') { turns = window.OSWorldBoss.turnLimit(); win = 1; }
    else {
      turns = clamp(Math.ceil(st.ehp / dpt), 2, 45);
      var killRatio = dpt * 30 / Math.max(1, st.ehp);
      var survive = ts.hp / Math.max(1, st.eatk * Math.min(turns, 12) * 0.35);
      win = clamp(1 / (1 + Math.pow(1 / Math.max(0.01, killRatio), 2)) * clamp(survive, 0.25, 1), 0.05, 0.98);
      if (mode === 'raid' && win > 0.95) win = 0.95;
    }
    var mt = 4.5 + 0.3 * S().upg.time + 0.2 * C.PU('chrono');
    var ps = PS(), perMove = ps.autoInstant ? 1.0 : 3.5 + 16 / Math.max(1, ps.autoSpeed || 8);
    var dur = 8 + turns * (perMove + mt * 0.6) + st.waves * 2 + 3;
    dur = Math.max(20, dur / (1 + 0.03 * U('offdrill')));
    return { st: st, turns: turns, win: win, dur: dur, dpt: dpt, team: ts };
  }

  // ---------------------------------------------------------------- rewards
  function addMat(rw, el, n) { if (C.essMult) n = Math.round(n * C.essMult()); if (n > 0) { S().mats[el] += n; rw.mats[el] = (rw.mats[el] || 0) + n; } }
  function gearDrop(rw, chance, luck) {
    if (Math.random() >= Math.min(1, chance * (C.dropMult ? C.dropMult() : 1))) return; // v4.2.0 Loot Luck
    var g = C.makeGear(['weapon', 'armor', 'charm'][Math.floor(Math.random() * 3)], C.rollRarity(luck));
    var res = C.addGear(g);
    rw.gear++; if (res.salvaged) { rw.gold += res.salvaged; rw.salvaged++; }
  }
  function clearedKey(e, i) { return e.id + ':' + window.OSModes.wkey() + ':' + i; }
  function weekKey() { try { return 'w' + window.OSModes.dkey(window.OSModes.weekStart()); } catch (e) { return 'w0'; } }
  function rewardWin(mode, floor, est, rw, eff) {
    var s = S(), st = est.st, f = st.f, gm = C.goldMult();
    var killGold = Math.round((st.mobs * 14 + st.bosses * 112) * Math.pow(1.16, f - 1) * gm);
    var killXp = Math.round((st.mobs * 16 + st.bosses * 80) * Math.pow(1.14, f - 1));
    var gold = 0, xp = 0, bossKills = st.bosses;
    if (mode === 'realm' || mode === 'abyss' || mode === 'vault') {
      var gems = 0;
      if (mode === 'realm') {
        if (floor > s.highest) { s.highest = floor; gems = floor % 5 === 0 ? 60 : 20; }
        s.floor = Math.min(floor + 1, C.MAX_REALM || 30, s.highest + 1);
      } else if (mode === 'abyss') {
        if (floor > s.abyssBest) { s.abyssBest = floor; gems = floor % 5 === 0 ? 40 : 10; }
        s.abyssSel = floor + 1;
      } else { s.vault.runs++; C.track('vault', 1); }
      gems = Math.round(gems * C.gemMult()); s.gems += gems; rw.gems += gems;
      gold = killGold + Math.round(45 * Math.pow(1.16, f - 1) * gm * (mode === 'vault' ? 4 : 1));
      var matN = mode === 'vault' ? 25 + Math.floor(s.highest * 1.5) : 2 + ((floor - 1) % 5) + bossKills * 10 + (mode === 'abyss' ? Math.floor(floor / 3) : 0);
      addMat(rw, st.matEl, Math.round(matN * eff));
      gearDrop(rw, bossKills ? 1 : (mode === 'vault' ? 0.7 : 0.35), bossKills ? 1.2 : 0.2 + Math.min(1, f / 40));
      xp = killXp;
      C.team().forEach(function (id) { if (id) C.gainBond(id, 1 + bossKills * 2); });
    } else if (mode === 'event') {
      var E = window.OSEvents, e = E.current(), i = floor - 1, ev = s.ev;
      var first = !E.isCleared(e, i);
      if (first) { var ck = clearedKey(e, i); ev.cleared[clearedKey(e, i)] = 1; }
      C.track('event', 1);
      var m = E.mult(e);
      if (m.charm && ev.charges > 0) { ev.charges--; rw.charms++; }
      var c = Math.round((40 + 15 * i) * (first ? 3 : 1) * m.total * eff);
      ev.coins[e.id] = E.coins(e) + c; ev.best[e.id] = Math.max(ev.best[e.id] || 0, c); rw.evCoins += c; rw.evIcon = e.icon; rw.evCur = e.cur;
      gold = killGold + Math.round(50 * Math.pow(1.16, f - 1) * gm * (1 + (m.total - 1) * 0.5));
      addMat(rw, e.el, Math.round((4 + i * 2) * m.drop * eff));
      gearDrop(rw, Math.min(1, 0.2 * m.drop), 0.5 + (m.drop - 1) * 0.3);
      if (first) { ev.charges++; rw.charmGain = (rw.charmGain || 0) + 1; }
      if (first && i === 5) { var g6 = Math.round(100 * C.gemMult()); s.gems += g6; rw.gems += g6; }
      xp = killXp + Math.round(25 * Math.pow(1.14, f - 1));
      C.team().forEach(function (id) { if (id) C.gainBond(id, 2); });
      rw.evMult = m.total;
    } else if (mode === 'tower') {
      var TM = C.modeMult('tower');
      if (floor > s.tower.best) { s.tower.best = floor; s.stats.towerBest = Math.max(s.stats.towerBest || 0, floor); var gt = Math.round((st.bosses ? 30 : 8) * TM * C.gemMult()); s.gems += gt; rw.gems += gt; }
      C.track('tower', 1);
      gold = killGold + Math.round(60 * Math.pow(1.16, f - 1) * gm * TM);
      addMat(rw, st.matEl, Math.round((3 + Math.floor(floor / 6)) * TM * eff));
      xp = killXp + Math.round(20 * Math.pow(1.14, f - 1));
      C.team().forEach(function (id) { if (id) C.gainBond(id, 1); });
    } else if (mode === 'raid') {
      var RR = window.OSRaids, d = RR.decode(floor), Tr = RR.TIERS[d.t], enc = Tr.encs[d.e], kk = RR.key(enc, d.sav), firstR = !s.raid.clears[kk];
      s.raid.clears[kk] = (s.raid.clears[kk] || 0) + 1; s.stats.raidClears = (s.stats.raidClears || 0) + 1; C.track('raid', 1);
      var tok = d.sav ? 0 : 15 + d.t * 8 + d.e * 2;
      if (d.sav) {
        s.stats.savageClears = (s.stats.savageClears || 0) + 1;
        if (RR.lootReady(enc)) { s.raid.loot[enc.id] = weekKey(); tok = 50 + d.t * 20; s.gems += 30; rw.gems += 30; }
        if (firstR) { s.gems += 150; rw.gems += 150; }
      } else if (firstR) { s.gems += 60; rw.gems += 60; }
      tok = Math.round(tok * C.modeMult('raid') * eff); s.raid.tokens += tok; rw.sigils += tok;
      gold = Math.round(112 * Math.pow(1.16, f - 1) * gm) + Math.round(80 * Math.pow(1.16, f - 1) * gm * (d.sav ? 3 : 1.5));
      xp = Math.round(80 * Math.pow(1.14, f - 1)) + Math.round(40 * Math.pow(1.14, f - 1) * (d.sav ? 2 : 1));
      C.team().forEach(function (id) { if (id) C.gainBond(id, 3); });
    } else if (mode === 'arena') {
      var A = s.arena, rv = A.rivals[floor - 1], gain = rv ? rv.pts : 12;
      A.pts += gain; A.wins++; A.best = Math.max(A.best, A.pts); C.track('arena', 1); rw.arenaPts += gain;
      var ga = 10 + Math.round(gain / 2); s.gems += ga; rw.gems += ga;
      gold = Math.round(C.scaleHp(f) * 2 * gm);
      xp = Math.round(30 * Math.pow(1.14, f - 1));
      C.team().forEach(function (id) { if (id) C.gainBond(id, 1); });
    }
    gold = Math.round(gold * eff); xp = Math.round(xp * eff);
    s.gold += gold; rw.gold += gold; rw.xp += xp;
    s.stats.wins++; C.track('win', 1);
  }

  // ---------------------------------------------------------------- simulation
  // is this floor/stage not cleared yet (i.e. the run was progressing, not farming)?
  function uncleared(mode, floor) {
    var s = S();
    try {
      if (mode === 'realm') return floor > s.highest;
      if (mode === 'abyss') return floor > (s.abyssBest || 0);
      if (mode === 'tower') return floor > ((s.tower && s.tower.best) || 0);
      if (mode === 'event') return !window.OSEvents.isCleared(window.OSEvents.current(), floor - 1);
    } catch (e) { }
    return false;
  }
  function prevCleared(mode, floor) {
    var s = S();
    try {
      if (mode === 'realm') return Math.min(floor - 1, s.highest) || 0;
      if (mode === 'abyss') return Math.min(floor - 1, s.abyssBest || 0) || 0;
      if (mode === 'tower') return Math.min(floor - 1, (s.tower && s.tower.best) || 0) || 0;
    } catch (e) { }
    return 0;
  }
  function arenaRefresh() { try { window.OSModes.arenaDay(); } catch (e) { } }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function simulate(secs, snap) {
    var s = S(), r = snap || s.autoRun;
    if (!qualifies(r)) return null;
    var mode = r.mode, floor = r.floor;
    if (!/^(realm|abyss|vault|event|tower|raid|wb|arena)$/.test(mode)) return null;
    var est = estimate(mode, floor); if (!est) return null;
    var eff = (1 + 0.05 * U('offdrill')) * (1 + 0.1 * U('offrate')) * (1 + 0.25 * C.PU('dilate')) * (C.offlineAscMult ? C.offlineAscMult() : 1);
    var res = { mode: mode, floor: floor, name: est.st.name, win: est.win, dur: est.dur, battles: 0, wins: 0, losses: 0, stopped: '', rw: { gold: 0, xp: 0, gems: 0, mats: {}, gear: 0, salvaged: 0, evCoins: 0, sigils: 0, medals: 0, arenaPts: 0, wbDmg: 0, charms: 0 } };
    var rw = res.rw;
    var t = 0, guard = 0;
    var first = r.st === 'battle';
    var chain = !!r.rep;
    // v2.5.1: with Repeat OFF but Auto-play ON, a battle left running used to be the only one simulated. If that run
    // was climbing (an uncleared floor), keep going offline: wins advance, losses retry, and only a losing streak stops it.
    var climb = !chain && !!r.ap && r.st === 'battle' && uncleared(mode, floor);
    var climbFloor = floor;
    var streak = 0, lossesHere = 0, lastWin = 0, fellBack = false;
    var STREAK_STOP = 5;
    var today = dayKey(Date.now());
    while (guard++ < 5000) {
      if (t + est.dur > secs) break;
      if (!first) {
        if (mode === 'vault') { if (s.vault.day !== today) { s.vault.day = today; s.vault.runs = 0; } if (s.vault.runs >= 3) { res.stopped = 'Vault runs used up'; break; } }
        if (mode === 'arena') { arenaRefresh(); if (s.arena.tix <= 0) { res.stopped = 'Arena tickets used up'; break; } s.arena.tix--; }
        if (mode === 'wb') { var W = window.OSWorldBoss; W.W(); if (W.attemptsLeft() <= 0) { res.stopped = 'World Boss attempts used up'; break; } if (W.remaining() <= 0) { res.stopped = 'World Boss already felled'; break; } W.W().att++; }
        if (mode === 'event' && C.MODES.event.canStart(floor)) { res.stopped = 'Stage locked'; break; }
        if (mode === 'raid' && C.MODES.raid.canStart(floor)) { res.stopped = 'Raid locked'; break; }
        if (mode === 'tower' && C.MODES.tower.canStart(floor)) { res.stopped = 'Tower locked'; break; }
      }
      t += est.dur;
      res.battles++;
      if (mode === 'wb') {
        var Wb = window.OSWorldBoss, w = Wb.W();
        var dmg = Math.min(Math.round(est.dpt * est.turns * 0.9 * eff), Wb.remaining());
        w.dmg += dmg; w.total = (w.total || 0) + dmg; if (dmg > w.best) w.best = dmg; rw.wbDmg += dmg;
        var med = Math.round(Math.min(80, 10 + Math.floor(dmg / Math.max(1, w.est)) * 2) * C.modeMult('wb') * eff); s.medals += med; rw.medals += med;
        rw.xp += Math.round(25 * Math.pow(1.14, est.st.f - 1) * eff);
        res.wins++; first = false;
        if (!chain) break;
        continue;
      }
      var won = Math.random() < est.win;
      if (won) {
        res.wins++;
        if (climb) lastWin = floor;
        rewardWin(mode, floor, est, rw, eff);
        streak = 0; lossesHere = 0;
        if (mode === 'abyss' && (chain || climb)) { floor = floor + 1; est = estimate(mode, floor) || est; }
        else if (climb && mode === 'realm' && floor < 25) { floor = Math.min(25, floor + 1); est = estimate(mode, floor) || est; }
        else if (climb && mode === 'tower' && floor < 120 && !C.MODES.tower.canStart(floor + 1)) { floor = floor + 1; est = estimate(mode, floor) || est; }
        if (climb && floor !== climbFloor) { climbFloor = floor; res.name = est.st.name; }
      } else {
        res.losses++;
        rw.xp += Math.round(est.st.mobs * 8 * Math.pow(1.14, est.st.f - 1) * eff);
        if (chain) {
          // v2.5.1: Repeat ON = farming. A loss never ends the offline run; the next battle retries the same stage.
        } else if (climb) {
          streak++; lossesHere++;
          if (streak >= STREAK_STOP) {
            // lost several in a row: fall back to the last floor cleared offline and farm that instead of stopping
            var back = lastWin || prevCleared(mode, floor);
            if (back && back !== floor && lossesHere < STREAK_STOP * 2) {
              floor = back; est = estimate(mode, floor) || est; streak = 0; fellBack = true;
              res.note = 'Fell back to ' + est.st.name + ' after losses';
            } else { res.stopped = 'Stopped after ' + streak + ' losses in a row'; break; }
          }
          // otherwise retry the same floor
        } else {
          res.stopped = 'Lost a battle';
          break;
        }
      }
      first = false;
      if (!chain && !climb) break;
    }
    if (res.battles === 0) return null;
    if (rw.xp) C.grantXp(rw.xp);
    return res;
  }

  function html(res) {
    if (!res) return '';
    var rw = res.rw, parts = [];
    if (rw.gold) parts.push('<span class="rw gold">+' + fmt(rw.gold) + ' ●</span>');
    if (rw.xp) parts.push('<span class="rw xp">+' + fmt(rw.xp) + ' XP each</span>');
    if (rw.evCoins) parts.push('<span class="rw gems">+' + fmt(rw.evCoins) + ' ' + rw.evIcon + ' ' + rw.evCur + '</span>');
    for (var k in rw.mats) parts.push('<span class="rw mat" style="--c:' + D.EL[k].color + '">+' + rw.mats[k] + ' ' + D.EL[k].name + '</span>');
    if (rw.gems) parts.push('<span class="rw gems">+' + rw.gems + ' ◆</span>');
    if (rw.sigils) parts.push('<span class="rw gems">+' + rw.sigils + ' ✠ Raid Sigils</span>');
    if (rw.medals) parts.push('<span class="rw gems">+' + rw.medals + ' ☄ Medals</span>');
    if (rw.wbDmg) parts.push('<span class="rw gems">💥 ' + fmt(rw.wbDmg) + ' boss damage</span>');
    if (rw.arenaPts) parts.push('<span class="rw gems">+' + rw.arenaPts + ' Arena pts</span>');
    if (rw.gear) parts.push('<span class="rw">🎁 ' + rw.gear + ' gear drop' + (rw.gear > 1 ? 's' : '') + (rw.salvaged ? ' (' + rw.salvaged + ' salvaged)' : '') + '</span>');
    return '<div class="ofl-auto"><b>⚔ Auto battles while you were away</b><p class="hint">' + res.name + ' · ' + res.battles + ' battle' + (res.battles === 1 ? '' : 's') + ' · ' + res.wins + ' win' + (res.wins === 1 ? '' : 's') + (res.losses ? ' · ' + res.losses + ' loss' + (res.losses === 1 ? '' : 'es') : '') +
      ' · ~' + Math.round(res.dur) + 's each · est. win rate ' + Math.round(res.win * 100) + '%' + (res.mode === 'event' && rw.evMult ? ' · event ×' + rw.evMult.toFixed(2) : '') + (res.note ? ' · ' + res.note : '') + (res.stopped ? ' · ' + res.stopped : '') + '</p>' +
      '<div class="rewards">' + (parts.join('') || '<span class="rw">No rewards</span>') + '</div></div>';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { booted = true; }, 0); }); else setTimeout(function () { booted = true; }, 0);
  window.OSOffline = { snapshot: snapshot, qualifies: qualifies, simulate: simulate, estimate: estimate, html: html, stageInfo: stageInfo };
})();
