/* Orb Sirens v4.1.0 - Forge and equipment: the Inventory (filters, sort, locks, multi-select, bulk and auto salvage, equip from the bag),
   Craft (Essence picker, x1 / x5), the heroine Gear tab (auto-equip, set bonuses, slot picker with live stat deltas, clean swaps) and team auto-equip.
   Save fields: S.gear[i].locked (optional) and S.gearAutoSalvage (-1 off, 0 Common, 1 <= Rare, 2 <= Epic). */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, HERO = C.HERO, ART = window.OS_ART, FX = window.OSFX;
  var $ = C.$, $$ = C.$$, fmt = C.fmt, elDot = C.elDot;
  function S() { return C.S; }
  function busy() { return C.B && !C.B.over; }
  var SLOTS = ['weapon', 'armor', 'charm'], STATS = ['atk', 'hp', 'rcv', 'crit'], SN = { atk: 'ATK', hp: 'HP', rcv: 'RCV', crit: 'Crit' };
  var UI = { sub: 'inv', slot: 'all', rar: -1, status: 'all', sort: 'power', dir: -1, sel: false, picked: {}, bulk: 1, craftEl: null, craftN: 1, log: [] };
  var KEEP = ['sub', 'slot', 'rar', 'status', 'sort', 'dir', 'bulk', 'craftN'];
  try { var mem = JSON.parse(sessionStorage.getItem('orbSirens.forgeUI') || 'null'); if (mem) KEEP.forEach(function (k) { if (mem[k] !== undefined) UI[k] = mem[k]; }); } catch (e) { /* storage refused */ }
  function remember() { try { var o = {}; KEEP.forEach(function (k) { o[k] = UI[k]; }); sessionStorage.setItem('orbSirens.forgeUI', JSON.stringify(o)); } catch (e) { /* storage refused */ } }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ================================================================ shared gear logic
  function power(g) { return C.gearPower(g); }
  function score(b) { return b.atk + 0.8 * b.hp + 0.6 * b.rcv + 2 * b.crit; }
  function bonusWith(o, slot, gid) { var eq = {}; for (var k in o.eq) eq[k] = o.eq[k]; if (gid == null) delete eq[slot]; else eq[slot] = gid; return C.gearBonus({ eq: eq }); }
  function deltaFor(o, slot, gid) { var a = C.gearBonus(o), b = bonusWith(o, slot, gid), d = {}; STATS.forEach(function (k) { d[k] = b[k] - a[k]; }); d.score = score(b) - score(a); return d; }
  function deltaChips(d, isNew) {
    var h = isNew ? '<span class="dchip new">NEW</span>' : '';
    STATS.forEach(function (k) { var v = Math.round(d[k]); if (!v) return; h += '<span class="dchip ' + (v > 0 ? 'up' : 'down') + '">' + (v > 0 ? '▲ +' : '▼ ') + v + '% ' + SN[k] + '</span>'; });
    return h || '<span class="dchip eq">= no change</span>';
  }
  function salvageable(g, eqm) { return !g.locked && !eqm[g.id]; }
  function tally(list) { var t = { n: list.length, gold: 0, ess: 0 }; list.forEach(function (g) { t.gold += C.salvageValue(g); t.ess += C.salvageEss(g); }); return t; }
  function salvage(ids) {
    var s = S(), eqm = C.equippedMap(), want = {}, gold = 0, ess = 0, n = 0;
    ids.forEach(function (i) { want[i] = 1; });
    s.gear = s.gear.filter(function (g) { if (want[g.id] && salvageable(g, eqm)) { gold += C.salvageValue(g); ess += C.salvageEss(g); n++; delete UI.picked[g.id]; return false; } return true; });
    if (!n) { C.toast('Nothing to salvage. Locked and equipped gear is protected.'); return 0; }
    var el = D.ATTR[C.rnd(5)]; s.gold += gold; s.mats[el] += ess;
    C.sfx('coin'); C.save(); C.renderAll();
    C.toast('Salvaged ' + n + ' piece' + (n > 1 ? 's' : '') + ': +' + fmt(gold) + ' ● +' + ess + ' ' + D.EL[el].name + ' Essence');
    return n;
  }
  // Equip gid on heroine id. If another heroine wears it, she gets id's old piece for that slot (or the slot empties).
  function equip(id, gid) {
    var s = S(), o = s.roster[id], g = C.gearById(gid); if (!o || !g) return null;
    var eqm = C.equippedMap(), prev = eqm[gid], old = o.eq[g.slot], moved = null;
    if (prev === id) return { same: true };
    if (prev) { var po = s.roster[prev]; if (old) { po.eq[g.slot] = old; moved = old; } else delete po.eq[g.slot]; }
    o.eq[g.slot] = gid;
    return { from: prev || null, moved: moved };
  }
  function equipToast(id, gid, r) {
    var g = C.gearById(gid), nm = HERO[id].name;
    if (!r || r.same) return;
    if (r.from) { var m = r.moved && C.gearById(r.moved); C.toast('Swapped: ' + g.name + ' → ' + nm + (m ? ', ' + m.name + ' → ' + HERO[r.from].name : ' (' + HERO[r.from].name + '’s slot is now empty)')); }
    else C.toast(nm + ' equipped ' + g.name);
  }
  // Best free gear for one heroine: unequipped pieces plus unlocked pieces on heroines outside the active team. Never takes from teammates.
  function autoEquip(id) {
    var s = S(), o = s.roster[id]; if (!o) return 0;
    var team = C.team().filter(Boolean), eqm = C.equippedMap(), before = {}, n = 0;
    for (var k in o.eq) before[k] = o.eq[k];
    for (var pass = 0; pass < 2; pass++) SLOTS.forEach(function (sl) {
      var bestId = o.eq[sl], bestSc = score(C.gearBonus(o));
      s.gear.forEach(function (g) {
        if (g.slot !== sl || g.id === o.eq[sl]) return;
        var w = eqm[g.id]; if (w && (w === id || team.indexOf(w) >= 0 || g.locked)) return;
        var sc = score(bonusWith(o, sl, g.id)); if (sc > bestSc + 1e-6) { bestSc = sc; bestId = g.id; }
      });
      if (bestId != null && bestId !== o.eq[sl]) {
        var prev = eqm[bestId]; if (prev && prev !== id) delete s.roster[prev].eq[sl];
        if (o.eq[sl]) delete eqm[o.eq[sl]];
        o.eq[sl] = bestId; eqm[bestId] = id;
      }
    });
    SLOTS.forEach(function (sl) { if (before[sl] !== o.eq[sl]) n++; });
    return n;
  }
  function teamPower(t) { var p = 0; t.forEach(function (id) { p += C.power(id); }); return p; }
  C.autoEquipTeam = function () {
    if (busy()) return C.toast('Gear is locked during a battle.');
    var t = C.team().filter(Boolean), before = teamPower(t), n = 0;
    t.forEach(function (id) { n += autoEquip(id); });
    C.save(); C.renderAll();
    C.toast(n ? 'Auto-Equip Team: ' + n + ' slot' + (n > 1 ? 's' : '') + ' upgraded · power ' + fmt(before) + ' → ' + fmt(teamPower(t)) : 'Your team already wears the best free gear.');
    if (n) C.sfx('coin');
  };
  C.gearEquip = equip; C.gearAutoEquip = autoEquip; C.gearDelta = deltaFor;

  // ================================================================ heroine picker (equip straight from the bag)
  function heroPicker(gid) {
    if (busy()) return C.toast('Gear is locked during a battle.');
    var s = S(), g = C.gearById(gid); if (!g) return;
    var eqm = C.equippedMap(), own = eqm[gid] || null, team = C.team().filter(Boolean), sname = D.GEAR.slots[g.slot].name;
    var rest = Object.keys(s.roster).filter(function (id) { return team.indexOf(id) < 0; }).sort(function (a, b) { return C.power(b) - C.power(a); });
    function row(id) {
      var o = s.roster[id], d = HERO[id], cur = C.gearById(o.eq[g.slot]), mine = own === id;
      return '<div class="hpick' + (mine ? ' cur' : '') + '" data-h="' + id + '" style="--c:' + D.EL[d.el].color + '"><div class="hp-pic">' + ART.portrait(d) + '</div>' +
        '<div class="hp-info"><b>' + d.name + '</b><small>Lv' + o.lvl + ' · ' + fmt(C.power(id)) + ' power</small><small class="hp-cur">' + (cur ? D.GEAR.slots[g.slot].icon + ' ' + esc(cur.name) + (cur.plus ? ' +' + cur.plus : '') : 'No ' + sname.toLowerCase()) + '</small>' +
        '<span class="deltas">' + (mine ? '<span class="dchip eq">Wearing it</span>' : deltaChips(deltaFor(o, g.slot, gid), !cur)) + '</span></div>' +
        '<button class="small' + (mine ? ' ghost' : own ? ' alt' : '') + '"' + (mine ? ' disabled' : '') + '>' + (mine ? 'Equipped' : own ? 'Swap' : 'Equip') + '</button></div>';
    }
    C.showModal('<h2>Equip ' + esc(g.name) + '</h2>' + C.gearCard(g) +
      (own ? '<p class="hint">Worn by ' + HERO[own].name + '. Giving it to someone else hands their current ' + sname.toLowerCase() + ' to ' + HERO[own].name + '.</p>' : '') +
      '<h4 class="hp-h">Active team</h4><div class="hplist">' + (team.map(row).join('') || '<p class="hint">No team yet.</p>') + '</div>' +
      (rest.length ? '<h4 class="hp-h">Roster</h4><div class="hplist">' + rest.map(row).join('') + '</div>' : '') +
      '<div class="modal-actions"><button id="hpNo" class="ghost">Close</button></div>', 'wide hpmodal');
    $('#hpNo').onclick = function () { C.sfx('click'); C.closeModal(); C.renderAll(); };
    $$('#modalBody .hpick').forEach(function (n) {
      n.onclick = function () {
        var id = n.dataset.h; if (id === own) return;
        C.sfx('click'); var r = equip(id, gid); C.save(); C.closeModal(); C.renderAll(); equipToast(id, gid, r);
      };
    });
  }

  // ================================================================ heroine Gear tab
  var PK = { id: null, slot: null, mode: 'avail', sort: 'best' };
  C.mountGearTab = function (id, host, locked) {
    if (!host) return;
    var s = S(), o = s.roster[id]; if (!o) return;
    if (PK.id !== id) { PK.id = id; PK.slot = null; }
    var eqm = C.equippedMap(), b = C.gearBonus(o), dis = locked ? ' disabled' : '', anyEq = SLOTS.some(function (sl) { return o.eq[sl] != null; });
    var sets = {}; SLOTS.forEach(function (sl) { var g = C.gearById(o.eq[sl]); if (g && g.set) sets[g.set] = (sets[g.set] || 0) + 1; });
    var setHtml = Object.keys(sets).map(function (k) {
      var sd = D.SETS && D.SETS[k]; if (!sd) return '';
      return '<div class="setsum"><b>✦ ' + sd.name + ' <small>' + sets[k] + '/3</small></b>' + sd.bonus.map(function (bn) {
        return '<span class="' + (sets[k] >= bn.n ? 'on' : 'off') + '">' + (sets[k] >= bn.n ? '✓ ' : '') + bn.n + 'pc ' + Object.keys(bn.s).map(function (st) { return '+' + bn.s[st] + '% ' + SN[st]; }).join(', ') + '</span>';
      }).join('') + '</div>';
    }).join('');
    function slotCard(sl) {
      var g = C.gearById(o.eq[sl]), sd = D.GEAR.slots[sl];
      return '<div class="eqslot2' + (PK.slot === sl ? ' active' : '') + '" data-slot="' + sl + '">' +
        (g ? C.gearCard(g, { noOwner: true }) : '<div class="gear empty"><span class="gico">' + sd.icon + '</span><div><b>' + sd.name + '</b><small>Empty slot</small></div></div>') +
        '<div class="eqbtns"><button class="small" data-q="change"' + dis + '>' + (PK.slot === sl ? 'Close' : g ? 'Change' : 'Equip') + '</button>' +
        (g ? '<button class="small ghost" data-q="tmp" data-g="' + g.id + '">Temper' + (g.plus ? ' +' + g.plus : '') + '</button><button class="small ghost lockb' + (g.locked ? ' on' : '') + '" data-q="lock" data-g="' + g.id + '" title="' + (g.locked ? 'Unlock' : 'Lock') + '">' + (g.locked ? '🔒' : '🔓') + '</button><button class="small ghost" data-q="un"' + dis + '>Unequip</button>' : '') +
        '</div></div>';
    }
    function picker() {
      var sl = PK.slot; if (!sl) return '';
      var sname = D.GEAR.slots[sl].name, cur = o.eq[sl];
      var rows = s.gear.filter(function (g) { return g.slot === sl && g.id !== cur && (PK.mode === 'all' || !eqm[g.id]); })
        .map(function (g) { return { g: g, d: deltaFor(o, sl, g.id), own: eqm[g.id] || null }; });
      rows.sort(function (x, y) {
        if (PK.sort === 'rar') return y.g.rar - x.g.rar || power(y.g) - power(x.g);
        if (PK.sort === 'plus') return (y.g.plus || 0) - (x.g.plus || 0) || power(y.g) - power(x.g);
        return y.d.score - x.d.score || power(y.g) - power(x.g);
      });
      return '<div class="pk-head"><h4>Choose ' + sname + ' <span class="hint">(' + rows.length + ')</span></h4><button class="small ghost" data-q="pkclose" title="Close">✕</button></div>' +
        '<div class="pk-tools"><span class="seg">' + [['avail', 'Available Only'], ['all', 'Include Equipped (Swap)']].map(function (m) { return '<button class="' + (PK.mode === m[0] ? 'on' : '') + '" data-pm="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</span>' +
        '<select id="pkSort" aria-label="Sort">' + [['best', 'Best Upgrade'], ['rar', 'Rarity'], ['plus', 'Temper']].map(function (m) { return '<option value="' + m[0] + '"' + (PK.sort === m[0] ? ' selected' : '') + '>Sort: ' + m[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="gearlist pklist">' + (rows.map(function (r) {
          return '<div class="gpick2" data-g="' + r.g.id + '">' + C.gearCard(r.g) + '<div class="pk-foot"><span class="deltas">' + deltaChips(r.d, !cur) + '</span>' +
            '<button class="small' + (r.own ? ' alt' : '') + '" data-pg="' + r.g.id + '">' + (r.own ? 'Swap with ' + HERO[r.own].name : 'Equip') + '</button></div></div>';
        }).join('') || '<p class="hint">No ' + (PK.mode === 'avail' ? 'free ' : 'other ') + sname.toLowerCase() + ' pieces. ' + (PK.mode === 'avail' ? 'Try “Include Equipped (Swap)”, or w' : 'W') + 'in battles and craft in the Forge.</p>') + '</div>';
    }
    host.innerHTML = '<div class="gt-actions"><button class="small" id="gtAuto"' + dis + '>⚡ Auto-Equip Best</button><button class="small ghost" id="gtClear"' + (locked || !anyEq ? ' disabled' : '') + '>Unequip All</button></div>' +
      '<div class="gt-sum">Gear bonus ' + STATS.map(function (k) { return '<span><b>+' + Math.round(b[k]) + '%</b> ' + SN[k] + '</span>'; }).join('') + '</div>' + setHtml +
      '<div class="eqslots">' + SLOTS.map(slotCard).join('') + '</div><div id="eqPick">' + picker() + '</div>';
    function again(scrollPick) {
      C.save(); C.renderAll();
      var h = $('#gearTab'); C.mountGearTab(id, h, busy());
      if (scrollPick && $('#eqPick') && $('#eqPick').scrollIntoView) $('#eqPick').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    if ($('#pkSort')) $('#pkSort').onchange = function () { PK.sort = this.value; again(); };
    host.onclick = function (e) {
      var t = e.target.closest('button'); if (!t || t.disabled || !host.contains(t)) return;
      C.sfx('click');
      if (t.id === 'gtAuto') { if (locked) return; var n = autoEquip(id); again(); C.toast(n ? 'Auto-Equip: ' + n + ' slot' + (n > 1 ? 's' : '') + ' upgraded' : 'Already wearing the best available gear.'); return; }
      if (t.id === 'gtClear') { if (locked) return; o.eq = {}; PK.slot = null; again(); C.toast(HERO[id].name + ' unequipped all gear.'); return; }
      var q = t.dataset.q, card = t.closest('[data-slot]'), sl = card && card.dataset.slot;
      if (q === 'change') { if (locked) return C.toast('Gear is locked during a battle.'); PK.slot = PK.slot === sl ? null : sl; again(true); return; }
      if (q === 'pkclose') { PK.slot = null; again(); return; }
      if (q === 'un') { if (locked) return; delete o.eq[sl]; again(); return; }
      if (q === 'tmp') { if (C.temper) C.temper(+t.dataset.g, { back: function () { C.heroModal(id, 'gear'); } }); return; }
      if (q === 'lock') { var g = C.gearById(+t.dataset.g); if (!g) return; if (g.locked) delete g.locked; else g.locked = true; again(); C.toast((g.locked ? '🔒 Locked ' : '🔓 Unlocked ') + g.name); return; }
      if (t.dataset.pm) { PK.mode = t.dataset.pm; again(); return; }
      if (t.dataset.pg) { if (locked) return C.toast('Gear is locked during a battle.'); var gid = +t.dataset.pg, r = equip(id, gid); PK.slot = null; again(); equipToast(id, gid, r); }
    };
  };

  // ================================================================ Forge: Inventory
  var RAR_OPTS = [[-1, 'All Rarities']].concat(D.GEAR.rar.map(function (r, i) { return [i, r.name]; }));
  var STATUS_OPTS = [['all', 'All in Bag'], ['lock', 'Locked'], ['set', 'Set Gear'], ['eq', 'Equipped (on heroines)']];
  var SORT_OPTS = [['power', 'Power'], ['rarity', 'Rarity'], ['plus', 'Temper (+Lv)'], ['slot', 'Slot'], ['newest', 'Newest']];
  var BULK_OPTS = [[0, 'Common'], [1, '≤ Rare'], [2, '≤ Epic'], [9, 'All unlocked spare']];
  var AUTO_OPTS = [[-1, 'Off'], [0, 'Common'], [1, '≤ Rare'], [2, '≤ Epic']];
  function opts(list, v) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  // v4.1.1: worn gear is not in the bag; only the 'Equipped (on heroines)' view shows it
  function statusOk(g, eqm) { var st = UI.status, worn = !!eqm[g.id]; if (st === 'eq') return worn; if (worn) return false; return st === 'lock' ? !!g.locked : st === 'set' ? !!g.set : true; }
  function shown(eqm) {
    var key = { power: power, rarity: function (g) { return g.rar; }, plus: function (g) { return g.plus || 0; }, slot: function (g) { return SLOTS.indexOf(g.slot); }, newest: function (g) { return g.id; } }[UI.sort] || power;
    return S().gear.filter(function (g) { return (UI.slot === 'all' || g.slot === UI.slot) && (UI.rar < 0 || g.rar === UI.rar) && statusOk(g, eqm); })
      .sort(function (a, b) { return (key(a) - key(b)) * UI.dir || power(b) - power(a) || b.id - a.id; });
  }
  function bulkList(tier, eqm) { return S().gear.filter(function (g) { return salvageable(g, eqm) && (tier >= 9 || g.rar <= tier); }); }
  function renderInv(host) {
    if (['all', 'lock', 'set', 'eq'].indexOf(UI.status) < 0) UI.status = 'all';
    var worn = UI.status === 'eq'; if (worn) { UI.sel = false; UI.picked = {}; }
    var s = S(), eqm = C.equippedMap(), list = shown(eqm), cap = C.GEAR_CAP, bag = C.bagCount();
    var selIds = Object.keys(UI.picked).map(Number).filter(function (i) { return C.gearById(i); });
    UI.picked = {}; selIds.forEach(function (i) { UI.picked[i] = 1; });
    var selList = selIds.map(C.gearById), selSv = tally(selList.filter(function (g) { return salvageable(g, eqm); })), anyUnl = selList.some(function (g) { return !g.locked; });
    var auto = s.gearAutoSalvage, sess = C.autoSalvaged || { n: 0 };
    var items = list.map(function (g) {
      var picked = !!UI.picked[g.id];
      return '<div class="ginv2' + (picked ? ' picked' : '') + '" data-g="' + g.id + '">' + (UI.sel ? '<span class="gcheck">' + (picked ? '✓' : '') + '</span>' : '') + C.gearCard(g) +
        (UI.sel ? '' : '<div class="gacts"><button class="small" data-a="eq">Equip</button><button class="small ghost" data-a="tmp">Temper</button>' +
          '<button class="small ghost lockb' + (g.locked ? ' on' : '') + '" data-a="lock" title="' + (g.locked ? 'Unlock' : 'Lock') + '">' + (g.locked ? '🔒' : '🔓') + '</button>' +
          (eqm[g.id] ? '<button class="small ghost" data-a="un">Unequip</button>' : salvageable(g, eqm) ? '<button class="small ghost" data-a="sv">Salvage ' + fmt(C.salvageValue(g)) + '●</button>' : '') + '</div>') + '</div>';
    }).join('');
    host.innerHTML = '<div class="inv-tools">' +
      '<div class="chiprow inv-slots">' + ['all'].concat(SLOTS).map(function (k) { return '<button class="pchip' + (UI.slot === k ? ' on' : '') + '" data-fs="' + k + '">' + (k === 'all' ? 'All' : D.GEAR.slots[k].icon + ' ' + D.GEAR.slots[k].name) + '</button>'; }).join('') + '</div>' +
      '<div class="inv-filters"><select id="invRar" aria-label="Rarity">' + opts(RAR_OPTS, UI.rar) + '</select><select id="invStatus" aria-label="Status">' + opts(STATUS_OPTS, UI.status) + '</select>' +
        '<span class="inv-sort"><select id="invSort" aria-label="Sort">' + opts(SORT_OPTS.map(function (o) { return [o[0], 'Sort: ' + o[1]]; }), UI.sort) + '</select><button class="small ghost" id="invDir" title="Sort direction">' + (UI.dir < 0 ? '↓ Desc' : '↑ Asc') + '</button></span></div>' +
      '<div class="inv-row">' + (worn ? '' : '<button class="small' + (UI.sel ? '' : ' ghost') + '" id="invSelMode">' + (UI.sel ? '✓ Selecting' : '☐ Select') + '</button>') +
        '<span class="inv-bulk"><select id="bulkTier" aria-label="Bulk salvage tier">' + opts(BULK_OPTS, UI.bulk) + '</select><button class="small alt" id="bulkGo">Bulk Salvage</button></span></div>' +
      '<div class="inv-auto"><small>Auto-salvage drops</small><span class="seg">' + AUTO_OPTS.map(function (o) { return '<button class="' + (auto === o[0] ? 'on' : '') + '" data-as="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span>' +
        '<span class="hint">' + (sess.n ? 'This session: ' + sess.n + ' auto-salvaged · +' + fmt(sess.gold) + ' ● +' + sess.ess + ' Ess. ' : '') + 'Never Mythic or Set gear; locked pieces are always safe.</span></div>' +
      '</div>' +
      (UI.sel ? '<div class="bulkbar"><b>' + selIds.length + ' selected</b><button class="small ghost" data-bk="all">Select All Shown</button><button class="small ghost" data-bk="clear"' + (selIds.length ? '' : ' disabled') + '>Clear</button>' +
        '<button class="small ghost" data-bk="lock"' + (selIds.length ? '' : ' disabled') + '>' + (anyUnl || !selIds.length ? '🔒 Lock' : '🔓 Unlock') + '</button>' +
        '<button class="small" data-bk="sv"' + (selSv.n ? '' : ' disabled') + '>Salvage Selected (' + selSv.n + ' · +' + fmt(selSv.gold) + '● +' + selSv.ess + ' Ess)</button></div>' : '') +
      '<p class="hint inv-count">' + (worn ? 'Worn by heroines: ' + list.length + ' (not in the bag)' : 'Showing ' + list.length + ' of ' + bag) + ' · bag ' + bag + '/' + cap + (bag >= cap ? ' · <b class="no">Full: rarer drops replace your weakest spare piece</b>' : '') + '</p>' +
      '<div id="gearInv" class="invgrid' + (UI.sel ? ' selecting' : '') + '">' + (items || '<p class="hint">' + (worn ? 'No heroine is wearing gear yet.' : bag ? 'No gear matches these filters.' : 'No gear yet. Gear drops from battles (bosses always drop) or craft it in the Craft tab.') + '</p>') + '</div>';

    function rr() { var y = window.scrollY; renderForge(); window.scrollTo(0, y); }
    on(host, '[data-fs]', function (n) { UI.slot = n.dataset.fs; rr(); });
    $('#invRar').onchange = function () { UI.rar = +this.value; rr(); };
    $('#invStatus').onchange = function () { UI.status = this.value; rr(); };
    $('#invSort').onchange = function () { UI.sort = this.value; rr(); };
    $('#invDir').onclick = function () { C.sfx('click'); UI.dir = -UI.dir; rr(); };
    if ($('#invSelMode')) $('#invSelMode').onclick = function () { C.sfx('click'); UI.sel = !UI.sel; if (!UI.sel) UI.picked = {}; rr(); };
    $('#bulkTier').onchange = function () { UI.bulk = +this.value; remember(); };
    $('#bulkGo').onclick = function () { C.sfx('click'); bulkConfirm(UI.bulk); };
    on(host, '[data-as]', function (n) {
      s.gearAutoSalvage = +n.dataset.as; C.save(); rr();
      C.toast(s.gearAutoSalvage < 0 ? 'Auto-salvage off' : 'Auto-salvage on: ' + AUTO_OPTS.filter(function (o) { return o[0] === s.gearAutoSalvage; })[0][1] + ' drops (never Mythic or Set gear)');
    });
    on(host, '[data-bk]', function (n) {
      var k = n.dataset.bk;
      if (k === 'all') { list.forEach(function (g) { UI.picked[g.id] = 1; }); rr(); }
      else if (k === 'clear') { UI.picked = {}; rr(); }
      else if (k === 'lock') { var lock = anyUnl; selList.forEach(function (g) { if (lock) g.locked = true; else delete g.locked; }); C.save(); rr(); C.toast((lock ? '🔒 Locked ' : '🔓 Unlocked ') + selList.length + ' piece' + (selList.length > 1 ? 's' : '')); }
      else if (k === 'sv') salvage(selIds);
    });
    $('#gearInv').addEventListener('click', function (e) {
      var it = e.target.closest('.ginv2'); if (!it) return;
      var gid = +it.dataset.g, g = C.gearById(gid); if (!g) return;
      if (UI.sel) { C.sfx('click'); if (UI.picked[gid]) delete UI.picked[gid]; else UI.picked[gid] = 1; rr(); return; }
      var btn = e.target.closest('[data-a]'); if (!btn) return;
      C.sfx('click');
      var a = btn.dataset.a;
      if (a === 'eq') heroPicker(gid);
      else if (a === 'tmp') { if (C.temper) C.temper(gid); }
      else if (a === 'lock') { if (g.locked) delete g.locked; else g.locked = true; C.save(); rr(); C.toast((g.locked ? '🔒 Locked ' : '🔓 Unlocked ') + g.name); }
      else if (a === 'sv') salvage([gid]);
      else if (a === 'un') { var who = C.equippedMap()[gid]; if (busy()) return C.toast('Gear is locked during a battle.'); if (who) { delete S().roster[who].eq[g.slot]; C.save(); rr(); C.toast(g.name + ' unequipped from ' + HERO[who].name + ' (back in the bag)'); } }
    });
  }
  function bulkConfirm(tier) {
    var eqm = C.equippedMap(), list = bulkList(tier, eqm), t = tally(list), label = BULK_OPTS.filter(function (o) { return o[0] === tier; })[0][1];
    if (!t.n) return C.toast('No unlocked, unequipped ' + (tier >= 9 ? '' : label + ' ') + 'gear to salvage.');
    var by = D.GEAR.rar.map(function () { return 0; }); list.forEach(function (g) { by[g.rar]++; });
    var high = by[3] + by[4];
    C.showModal('<h2>Bulk Salvage</h2><p>Salvage <b>' + t.n + '</b> unlocked, unequipped piece' + (t.n > 1 ? 's' : '') + ' (' + label + ')?</p>' +
      '<div class="bsum">' + by.map(function (n, i) { return n ? '<span class="dchip" style="color:' + D.GEAR.rar[i].color + '">' + n + ' ' + D.GEAR.rar[i].name + '</span>' : ''; }).join('') + '</div>' +
      '<p class="bsgain">+' + fmt(t.gold) + ' ● · +' + t.ess + ' Essence</p>' +
      (high ? '<p class="hint no">Includes ' + high + ' Legendary/Mythic piece' + (high > 1 ? 's' : '') + '. Lock anything you want to keep.</p>' : '<p class="hint">Locked and equipped pieces are never salvaged.</p>') +
      '<div class="modal-actions"><button id="bsGo" class="big">Salvage ' + t.n + '</button><button id="bsNo" class="ghost">Cancel</button></div>');
    $('#bsNo').onclick = function () { C.sfx('click'); C.closeModal(); };
    $('#bsGo').onclick = function () { C.closeModal(); salvage(list.map(function (g) { return g.id; })); };
  }

  // ================================================================ Forge: Craft
  function craftCost() { var s = S(); return { gold: Math.round(1500 * Math.pow(1.1, s.highest + s.abyssBest * 0.5) * (1 - (C.craftDisc ? C.craftDisc() : 0))), mats: 12 }; } // v4.3.0 Smithing Guild Pass
  function bestMat() { var s = S(), b = 'fire'; D.ATTR.forEach(function (e) { if (s.mats[e] > s.mats[b]) b = e; }); return b; }
  function renderCraft(host) {
    var s = S(), cc = craftCost(), n = UI.craftN === 5 ? 5 : 1;
    if (!UI.craftEl || s.mats[UI.craftEl] == null || s.mats[UI.craftEl] < cc.mats) UI.craftEl = s.mats[UI.craftEl] >= cc.mats ? UI.craftEl : bestMat();
    var el = UI.craftEl, aff = Math.min(n, Math.floor(s.gold / cc.gold), Math.floor(s.mats[el] / cc.mats));
    var log = UI.log.map(C.gearById).filter(Boolean);
    host.innerHTML = '<div class="craft-sec"><small class="lbl">Essence to spend</small><div id="matRow" class="matpick">' + D.ATTR.map(function (e) {
        return '<button class="mat' + (e === el ? ' on' : '') + '" data-el="' + e + '" style="--c:' + D.EL[e].color + '"' + (s.mats[e] < cc.mats ? ' disabled' : '') + '>' + elDot(e) + D.EL[e].name + ' <b>' + fmt(s.mats[e]) + '</b></button>';
      }).join('') + '</div>' +
      '<div class="chiprow craftn"><small>Amount</small>' + [1, 5].map(function (k) { return '<button class="pchip' + (n === k ? ' on' : '') + '" data-n="' + k + '">×' + k + '</button>'; }).join('') + '<span class="hint">Per piece ' + fmt(cc.gold) + ' ● + ' + cc.mats + ' ' + D.EL[el].name + '</span></div></div>' +
      '<div id="craftRow">' + SLOTS.map(function (k) {
        var sd = D.GEAR.slots[k];
        return '<button class="craft" data-k="' + k + '"' + (aff > 0 ? '' : ' disabled') + '><span class="gico">' + sd.icon + '</span><b>Craft ' + sd.name + (n > 1 ? ' ×' + n : '') + '</b><small>' + fmt(cc.gold * n) + ' ● + ' + cc.mats * n + ' ' + D.EL[el].name + '</small>' + (n > 1 && aff > 0 && aff < n ? '<small class="no">Can afford ' + aff + '</small>' : '') + '</button>';
      }).join('') + '</div>' +
      '<p class="hint" id="craftOdds">Crafting odds favour rarer gear: Common 23% · Rare 35% · Epic 26% · Legendary 13% · Mythic 3%. Crafted pieces are never auto-salvaged.</p>' +
      '<div class="mythic-sets">' + ['seraphic', 'astral'].map(function (sk) {
        var sd = D.SETS && D.SETS[sk]; if (!sd) return '';
        var elReq = sk === 'seraphic' ? 'light' : 'dark', gCost = Math.round(cc.gold * 6 * (1 - 0.03 * C.SU('setForge'))), mCost = 40, unlocked = s.highest >= 25;
        var canM = unlocked && s.gold >= gCost && s.mats[elReq] >= mCost;
        return '<div class="ms-card"><div><b>✦ ' + sd.name + ' (Mythic Set)</b><small>' + sd.desc + '</small></div>' +
          '<button class="small' + (canM ? '' : ' ghost') + '" data-mset="' + sk + '"' + (canM ? '' : ' disabled') + '>' + (unlocked ? ('Forge · ' + fmt(gCost) + '● + ' + mCost + ' ' + D.EL[elReq].name) : '🔒 Clear Floor 25') + '</button></div>';
      }).join('') + '</div>' +
      (log.length ? '<h3>Last crafted</h3><div class="invgrid craftlog">' + log.map(function (g) { return C.gearCard(g); }).join('') + '</div>' : '');
    on(host, '[data-el]', function (b) { UI.craftEl = b.dataset.el; renderForge(); });
    on(host, '[data-n]', function (b) { UI.craftN = +b.dataset.n; renderForge(); });
    on(host, '#craftRow .craft', function (b) {
      var c2 = craftCost(), m = UI.craftEl, made = [], rep = 0, lost = 0, done = 0;
      for (var i = 0; i < n; i++) {
        if (s.gold < c2.gold || s.mats[m] < c2.mats) break;
        s.gold -= c2.gold; s.mats[m] -= c2.mats; done++;
        var g = C.makeGear(b.dataset.k, C.rollRarity(1.5 + (C.craftLuck ? C.craftLuck() : 0))), r = C.addGear(g, { manual: true });
        if (r.added) made.push(g); else lost += r.salvaged || 0;
        if (r.replaced) rep++;
      }
      if (!done) return;
      var top = made.reduce(function (a, g) { return Math.max(a, g.rar); }, 0);
      UI.log = made.map(function (g) { return g.id; });
      FX.burstAt(b, [D.GEAR.rar[top].color, '#fff'], 14 + top * 10, { star: top >= 3, speed: 4 });
      C.sfx(top >= 3 ? 'fanfare' : 'crack', top + 2); C.save(); C.renderAll();
      var cnt = D.GEAR.rar.map(function () { return 0; }); made.forEach(function (g) { cnt[g.rar]++; });
      var msg = !made.length ? 'Crafted ' + done : made.length === 1 ? 'Crafted ' + D.GEAR.rar[made[0].rar].name + ' ' + made[0].name + '!' : 'Crafted ' + made.length + ': ' + cnt.map(function (c, i) { return c ? c + ' ' + D.GEAR.rar[i].name : ''; }).filter(Boolean).reverse().join(', ');
      if (lost) msg += ' · bag full, salvaged +' + fmt(lost) + ' ●';
      else if (rep) msg += ' · bag full, replaced ' + rep + ' weaker piece' + (rep > 1 ? 's' : '');
      if (done < n) msg += ' (ran out after ' + done + ')';
      C.toast(msg);
    });
    on(host, '[data-mset]', function (btn) {
      var sk = btn.dataset.mset, elReq = sk === 'seraphic' ? 'light' : 'dark', c2 = craftCost(), gCost = Math.round(c2.gold * 6 * (1 - 0.03 * C.SU('setForge'))), mCost = 40;
      if (s.highest < 25 || s.gold < gCost || s.mats[elReq] < mCost) return;
      s.gold -= gCost; s.mats[elReq] -= mCost;
      var g = C.makeSanctumGear(sk), r = C.addGear(g, { manual: true });
      if (r.added) UI.log = [g.id];
      FX.burstAt(btn, ['#ff4d8d', '#ffd54a', '#ffffff'], 45, { star: true, speed: 5 });
      C.sfx('fanfare', 5); C.save(); C.renderAll();
      C.toast(r.added ? 'Forged Mythic ' + g.name + '!' : 'Inventory full: salvaged for ' + fmt(r.salvaged) + ' ●');
    });
  }

  // ================================================================ Forge view
  function on(root, sel, fn) { root.querySelectorAll(sel).forEach(function (n) { n.addEventListener('click', function (e) { if (n.disabled) return; C.sfx('click'); fn(n, e); }); }); }
  function renderForge() {
    var s = S(), host = $('#forgeBody'); if (!host) return;
    if (UI.sub !== 'craft') UI.sub = 'inv';
    $('#forgeTabs').innerHTML = [['inv', '🎒 Inventory <small>' + C.bagCount() + '/' + C.GEAR_CAP + '</small>'], ['craft', '⚒ Craft']].map(function (t) { return '<button class="pchip' + (UI.sub === t[0] ? ' on' : '') + '" data-sub="' + t[0] + '">' + t[1] + '</button>'; }).join('');
    on($('#forgeTabs'), '[data-sub]', function (b) { UI.sub = b.dataset.sub; renderForge(); window.scrollTo(0, 0); });
    if (UI.sub === 'craft') renderCraft(host); else renderInv(host);
    remember();
  }
  C.view('forge', renderForge);
  C.renderForge = renderForge;
  C.forgeUI = UI;
})();
