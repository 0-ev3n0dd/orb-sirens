/* Orb Sirens v2.0 - Expeditions: idle dispatch missions (30m-12h) that keep running and finish while the game is closed. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, fmt = C.fmt, HERO = C.HERO, M = window.OSModes;
  function S() { return C.S; }
  var MIN = 60000;
  var MISSIONS = [
    { id: 'beach', name: 'Beach Patrol', mins: 30, req: { el: 'water', n: 1 }, desc: 'Keep the shoreline safe (and the sunscreen stocked).' },
    { id: 'cafe', name: 'Maid Café Rush', mins: 30, req: { count: 2 }, desc: 'Lunch rush at the café. All hands on deck.' },
    { id: 'herbs', name: 'Herb Gathering', mins: 60, req: { el: 'wood', n: 2 }, desc: 'Forage rare herbs in the Emerald Shrine woods.' },
    { id: 'forge', name: 'Forge Assistance', mins: 60, req: { el: 'fire', n: 2 }, desc: 'Help the smiths at the Caldera forge.' },
    { id: 'shrine', name: 'Shrine Festival Prep', mins: 120, req: { el: 'light', n: 1, count: 3 }, desc: 'Hang lanterns and rehearse the dance.' },
    { id: 'night', name: 'Night Watch', mins: 120, req: { el: 'dark', n: 2 }, desc: 'Guard the Sanctum gates until dawn.' },
    { id: 'reef', name: 'Reef Survey', mins: 240, req: { rarity: 4, n: 2 }, desc: 'Map the Abyssal Reef for the raid team.' },
    { id: 'caravan', name: 'Caravan Escort', mins: 240, req: { count: 3 }, desc: 'Escort a merchant caravan across the dunes.' },
    { id: 'idol', name: 'Idol Tour', mins: 480, req: { rarity: 5, n: 1, count: 3 }, desc: 'A world tour. Autographs not included.' },
    { id: 'ruins', name: 'Ancient Ruins Dig', mins: 480, req: { el: 'wood', n: 1, count: 3 }, desc: 'Excavate ruins beneath the Labyrinth.' },
    { id: 'tower', name: 'Tower Scouting', mins: 720, req: { rarity: 5, n: 2 }, desc: 'Scout the upper floors of the Tower of Trials.' },
    { id: 'sky', name: 'Sky Citadel Recon', mins: 720, req: { el: 'light', n: 1, rarity: 5 }, desc: 'Fly over the Eclipse Citadel. Bring snacks.' }
  ];
  function mById(id) { return MISSIONS.filter(function (m) { return m.id === id; })[0]; }
  function slotsMax() { return (S().highest >= 15 ? 4 : 3) + C.U('expslot'); }
  function offered() {
    var R = M.rng(M.hash('exp:' + M.dkey())), ids = MISSIONS.map(function (m) { return m.id; }), out = [];
    while (out.length < 6) { var k = ids[Math.floor(R() * ids.length)]; if (out.indexOf(k) < 0) out.push(k); }
    out.sort(function (a, b) { return mById(a).mins - mById(b).mins; });
    return out;
  }
  function busyIds() { var b = {}; S().exp.slots.forEach(function (x) { x.team.forEach(function (id) { b[id] = 1; }); }); return b; }
  function reqText(r) {
    var p = [];
    if (r.el) p.push((r.n || 1) + '× ' + D.EL[r.el].name);
    if (r.rarity) p.push((r.el ? '' : (r.n || 1) + '× ') + r.rarity + '★+');
    if (r.count) p.push(r.count + ' heroines');
    return p.join(' · ');
  }
  function meets(r, team) {
    var hs = team.map(function (id) { return HERO[id]; });
    if (r.count && hs.length < r.count) return false;
    if (r.el && hs.filter(function (h) { return h.el === r.el && (!r.rarity || h.rarity >= r.rarity); }).length < (r.n || 1)) return false;
    if (!r.el && r.rarity && hs.filter(function (h) { return h.rarity >= r.rarity; }).length < (r.n || 1)) return false;
    return true;
  }
  function rewardsFor(m, team, bonus) {
    var hrs = m.mins / 60, mul = (bonus ? 1.5 : 1) * (C.chronMult ? C.chronMult() : 1); // v2.4.0 Chronicle Mastery + R5 milestone
    return { gold: Math.round((C.idleRate() * m.mins * 60 * 0.5 + 300 * hrs * (1 + S().highest / 5)) * mul), mats: Math.round((3 + hrs * 3) * mul), gems: Math.round(4 * hrs * mul), bond: Math.max(1, Math.round(hrs / 2)), gear: hrs >= 4 };
  }
  function start(mid, team) {
    var s = S(), m = mById(mid), t = M.now();
    if (!m || !team.length || team.length > 3) return 'Pick 1–3 heroines.';
    if (s.exp.slots.length >= slotsMax()) return 'All expedition slots are busy.';
    var b = busyIds(); if (team.some(function (id) { return b[id] || !s.roster[id]; })) return 'A heroine is already away.';
    if (s.exp.slots.some(function (x) { return x.id === mid; })) return 'That mission is already running.';
    var bonus = meets(m.req, team);
    s.exp.slots.push({ id: mid, team: team.slice(), start: t, end: t + Math.round(m.mins * MIN * (1 - 0.03 * C.U('expspeed'))), bonus: bonus, el: (HERO[team[0]] || {}).el || 'fire' });
    C.save(); return null;
  }
  function claim(i) {
    var s = S(), x = s.exp.slots[i]; if (!x || M.now() < x.end) return null;
    var m = mById(x.id), r = rewardsFor(m, x.team, x.bonus), out = [];
    if (Math.random() < (C.expDoubleChance ? C.expDoubleChance() : 0)) { r.gold *= 2; r.mats *= 2; r.gems *= 2; r.bond *= 2; out.push('Double Haul ×2!'); } // v4.3.0
    s.gold += r.gold; out.push('+' + fmt(r.gold) + ' ●');
    var mats = C.essMult ? Math.round(r.mats * C.essMult()) : r.mats;
    var el = HERO[x.team[0]] ? HERO[x.team[0]].el : 'fire'; s.mats[el] += mats; out.push('+' + mats + ' ' + D.EL[el].name);
    var gems = Math.round(r.gems * C.gemMult()); s.gems += gems; out.push('+' + gems + ' ◆');
    x.team.forEach(function (id) { if (s.roster[id]) C.gainBond(id, r.bond, []); });
    if (r.gear && Math.random() < 0.6) { var g = C.makeGear(C.pick(['weapon', 'armor', 'charm']), C.rollRarity(1)); C.addGear(g); out.push(g.name); }
    s.exp.slots.splice(i, 1); s.exp.done++; s.stats.expDone = (s.stats.expDone || 0) + 1; C.track('exp', 1);
    C.save(); return out;
  }
  function readyCount() { return S().exp.slots.filter(function (x) { return M.now() >= x.end; }).length; }
  var picking = null, pick = [];
  function picker(mid) {
    picking = mid; pick = [];
    var m = mById(mid), b = busyIds(), s = S();
    var ids = Object.keys(s.roster).filter(function (id) { return !b[id]; }).sort(function (a, c) { return HERO[c].rarity - HERO[a].rarity; });
    function draw() {
      var ok = meets(m.req, pick);
      C.showModal('<h2>🧭 ' + m.name + '</h2><p class="hint">' + m.desc + '<br>' + (m.mins >= 60 ? m.mins / 60 + 'h' : m.mins + 'm') + ' · Bonus ×1.5 if: <b>' + reqText(m.req) + '</b></p>' +
        '<div class="exp-pick">' + ids.map(function (id) { var h = HERO[id], on = pick.indexOf(id) >= 0; return '<button class="xp-h' + (on ? ' on' : '') + '" data-id="' + id + '" style="--c:' + D.EL[h.el].color + '">' + window.OS_ART.portrait(h) + '<small>' + h.name + ' ' + h.rarity + '★</small></button>'; }).join('') + '</div>' +
        '<p class="hint">' + pick.length + '/3 picked · ' + (ok ? '✓ bonus met' : 'bonus not met') + '</p>' +
        '<div class="modal-actions"><button id="xpGo" class="big"' + (pick.length ? '' : ' disabled') + '>Dispatch</button><button id="xpCancel" class="ghost">Cancel</button></div>');
      $$('.exp-pick .xp-h').forEach(function (n) { n.onclick = function () { var id = n.dataset.id, k = pick.indexOf(id); if (k >= 0) pick.splice(k, 1); else if (pick.length < 3) pick.push(id); draw(); }; });
      $('#xpGo').onclick = function () { var err = start(mid, pick); if (err) return C.toast(err); C.closeModal(); C.sfx('coin'); C.toast('Expedition dispatched!'); M.render(); M.updateDots(); };
      $('#xpCancel').onclick = C.closeModal;
    }
    draw();
  }
  M.page('expeditions', {
    name: 'Expeditions', icon: '🧭', order: 40, color: '#3fcf4a', art: 'assets/bg/shrine.jpg',
    locked: function () { return S().highest < 3 ? 'Clear floor 3' : null; },
    sub: function () { var s = S(), r = readyCount(); return r ? r + ' ready to claim!' : s.exp.slots.length + '/' + slotsMax() + ' slots busy'; },
    dot: function () { return readyCount() > 0 || S().exp.slots.length < slotsMax(); },
    render: function (host) {
      var s = S(), offer = offered();
      host.innerHTML = '<div class="glass">Send heroines on timed missions. They keep going while the game is closed, so claim when you come back. Slots: <b>' + s.exp.slots.length + '/' + slotsMax() + '</b>' + (S().highest < 15 ? ' (4th slot at floor 15)' : '') + (C.U('expspeed') ? ' · speed +' + 3 * C.U('expspeed') + '%' : '') + ' · completed ' + s.exp.done + '</div>' +
        '<h3>Active</h3><div class="exp-list">' + (s.exp.slots.length ? s.exp.slots.map(function (x, i) {
          var m = mById(x.id), done = M.now() >= x.end, p = Math.min(100, (M.now() - x.start) / (x.end - x.start) * 100);
          return '<div class="exp-row glass' + (done ? ' done' : '') + '"><div class="ar-team">' + x.team.map(M.heroPic).join('') + '</div><div class="ex-info"><b>' + m.name + (x.bonus ? ' <span class="xbonus">×1.5</span>' : '') + '</b><div class="ex-bar"><i style="width:' + p + '%"></i></div><small>' + (done ? 'Complete!' : '<span data-until="' + x.end + '">' + M.dur(x.end - M.now()) + '</span> left') + '</small></div>' +
            '<button class="small" data-xc="' + i + '"' + (done ? '' : ' disabled') + '>' + (done ? 'Claim' : '…') + '</button></div>';
        }).join('') : '<p class="hint">No expeditions running.</p>') + '</div>' +
        '<h3>Today\u2019s missions <span class="hint">refresh at midnight</span></h3><div class="exp-list">' + offer.map(function (id) {
          var m = mById(id), running = s.exp.slots.some(function (x) { return x.id === id; });
          var r = rewardsFor(m, [], false);
          return '<div class="exp-row glass"><div class="ex-info"><b>' + m.name + ' <small>' + (m.mins >= 60 ? m.mins / 60 + 'h' : m.mins + 'm') + '</small></b><small>' + m.desc + '</small><small>Bonus: ' + reqText(m.req) + ' · ≈' + fmt(r.gold) + ' ● · ' + r.gems + ' ◆' + (r.gear ? ' · gear chance' : '') + '</small></div>' +
            '<button class="small" data-xs="' + id + '"' + (running || s.exp.slots.length >= slotsMax() ? ' disabled' : '') + '>' + (running ? 'Running' : 'Send') + '</button></div>';
        }).join('') + '</div>';
      $$('[data-xc]').forEach(function (b) { b.onclick = function () { var out = claim(+b.dataset.xc); if (out) { C.sfx('coin'); C.toast('🧭 ' + out.join(' · ')); C.renderAll(); } }; });
      $$('[data-xs]').forEach(function (b) { b.onclick = function () { picker(b.dataset.xs); }; });
    }
  });
  // notify on load if expeditions finished while away
  setTimeout(function () { var r = readyCount(); if (r) C.toast('🧭 ' + r + ' expedition' + (r > 1 ? 's' : '') + ' finished while you were away!'); M.updateDots(); }, 1500);
  window.OSExp = { MISSIONS: MISSIONS, start: start, claim: claim, readyCount: readyCount, offered: offered, meets: meets, slotsMax: slotsMax };
})();
