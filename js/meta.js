/* Orb Sirens v1.2 - meta screens: realms, heroines, summon, quests/settings (the Forge moved to gear.js in v4.1.0). */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, HERO = C.HERO, ART = window.OS_ART, AU = window.OSAudio, FX = window.OSFX;
  var $ = C.$, fmt = C.fmt, stars = C.stars, elDot = C.elDot;
  function S() { return C.S; }
  function abs(p) { return new URL(p, location.href).href; }
  function busy() { return C.B && !C.B.over; }
  function dots(d) { return d.el2 ? '<span class="elb duo" style="--e1:' + D.EL[d.el].color + ';--e2:' + D.EL[d.el2].color + '"></span>' : elDot(d.el); }
  function elNames(d) { return '<b style="color:' + D.EL[d.el].color + '">' + D.EL[d.el].name + '</b>' + (d.el2 ? ' + <b style="color:' + D.EL[d.el2].color + '">' + D.EL[d.el2].name + '</b>' : ''); }
  C.elDots = dots;
  function on(sel, fn) { C.$$(sel).forEach(function (n) { n.addEventListener('click', function (e) { C.sfx('click'); fn(n, e); }); }); }

  // ================================================================ realms
  function renderRealms() {
    var s = S(), html = '';
    D.REALMS.forEach(function (r, ri) {
      var unlocked = s.highest >= ri * 5, boss = D.BOSSES[r.boss];
      html += '<div class="realm' + (unlocked ? '' : ' locked') + '" style="--bg:url(' + abs(r.bg) + ');--c:' + D.EL[r.el].color + '">' +
        '<div class="realm-head"><div><small>Realm ' + (ri + 1) + ' · ' + D.EL[r.el].name + '</small><h3>' + r.name + '</h3></div><img class="rboss" src="' + boss.art + '" alt="" draggable="false"></div>' +
        '<div class="floors">';
      for (var i = 1; i <= 5; i++) {
        var f = ri * 5 + i, st = f <= s.highest ? 'done' : f === s.highest + 1 ? 'open' : 'lock';
        html += '<button class="fbtn ' + st + (i === 5 ? ' bossf' : '') + '" data-f="' + f + '"' + (st === 'lock' ? ' disabled' : '') + '>' + (i === 5 ? '♛' : i) + (st === 'done' ? '<i>✓</i>' : '') + '</button>';
      }
      html += '</div><div class="realm-foot">Boss: <b>' + boss.name + '</b>, ' + boss.title + (unlocked ? '' : ' · <i>Clear realm ' + ri + ' to unlock</i>') + '</div></div>';
    });
    var vl = s.vault.day === C.today() ? 3 - s.vault.runs : 3, vel = D.ATTR[new Date().getDay() % 5];
    html += '<div class="realm special abyss" style="--bg:url(' + abs('assets/bg/sanctum.jpg') + ');--c:#a24bff"><div class="realm-head"><div><small>Endless mode · infinite scaling</small><h3>Endless Abyss</h3></div></div>' +
      '<p>Best depth <b>' + s.abyssBest + '</b>. Every 5th depth hosts a random Realm Boss. Big gem rewards for new depths.</p>' +
      '<div class="modal-actions">' + (s.highest >= 25 ? '<button class="big" id="abyssGo">Enter depth ' + Math.min(s.abyssSel || 1, s.abyssBest + 1) + '</button>' + (s.abyssBest ? '<button class="ghost" id="abyssStart">From depth 1</button>' : '') : '<button disabled>Clear all 5 realms to unlock</button>') + '</div></div>';
    html += '<div class="realm special vault" style="--bg:url(' + abs(D.REALMS[D.ATTR.indexOf(vel)].bg) + ');--c:' + D.EL[vel].color + '"><div class="realm-head"><div><small>Daily material stage · resets at midnight</small><h3>Daily Vault: ' + D.EL[vel].name + '</h3></div></div>' +
      '<p>Tanky vault guardians drop heaps of <b style="color:' + D.EL[vel].color + '">' + D.EL[vel].name + ' Essence</b> (for evolution &amp; crafting), 4× gold and gear. Runs left today: <b>' + vl + '/3</b></p>' +
      '<div class="modal-actions"><button class="big" id="vaultGo"' + (vl <= 0 || s.highest < 1 ? ' disabled' : '') + '>' + (s.highest < 1 ? 'Clear floor 1 first' : 'Raid the Vault') + '</button></div></div>';
    $('#realmList').innerHTML = html;
    on('#realmList .fbtn', function (b) { if (busy()) { C.toast('Finish or retreat from the current battle first.'); return; } s.floor = +b.dataset.f; C.sel.mode = 'realm'; C.switchView('battle'); });
    if ($('#abyssGo')) on('#abyssGo', function () { if (busy()) return C.toast('Finish the current battle first.'); C.switchView('battle'); C.startBattle('abyss', Math.min(s.abyssSel || 1, s.abyssBest + 1)); });
    if ($('#abyssStart')) on('#abyssStart', function () { if (busy()) return C.toast('Finish the current battle first.'); C.switchView('battle'); C.startBattle('abyss', 1); });
    on('#vaultGo', function () { if (busy()) return C.toast('Finish the current battle first.'); C.switchView('battle'); C.startBattle('vault', 1); });
  }
  C.view('realms', renderRealms);

  // ================================================================ heroines
  function card(id, opts) {
    var d = HERO[id], o = S().roster[id]; opts = opts || {};
    var st = o ? o.stars : d.rarity;
    return '<div class="card' + C.foil(st) + (opts.locked ? ' locked' : '') + (o && C.team().indexOf(id) >= 0 && !opts.noTeam ? ' inteam' : '') + '" data-id="' + id + '" style="--c:' + D.EL[d.el].color + (opts.delay ? ';animation-delay:' + opts.delay + 's' : '') + '">' +
      '<div class="pic">' + (opts.locked ? '<div class="sil" style="--bg:url(\'' + abs(ART.heroBgSrc(d)) + '\');--m:url(\'' + abs(ART.heroImgSrc(d)) + '\')"><i></i></div>' : ART.portrait(d)) + '</div>' + dots(d) +
      (opts.tag ? '<div class="tag">' + opts.tag + '</div>' : '') + (o && C.team().indexOf(id) >= 0 && !opts.noTeam ? '<span class="teamtag">TEAM</span>' : '') +
      '<div class="info"><b>' + (opts.locked ? '???' : d.name) + '</b><span class="stars">' + stars(st) + '</span>' +
      (o && !opts.locked ? '<span class="lv">Lv' + o.lvl + (o.aw ? ' ✦' + o.aw : '') + '</span>' : '') + '</div></div>';
  }
  C.card = card;
  function renderHeroines() {
    var s = S(), t = C.team();
    $('#presetTabs').innerHTML = [0, 1, 2].map(function (i) { return '<button class="pchip' + (s.pi === i ? ' on' : '') + '" data-p="' + i + '">Team ' + (i + 1) + '</button>'; }).join('') + '<button class="small alt" id="autoEqTeam" type="button" title="Give the 5 team heroines the best free gear">⚡ Auto-Equip Team</button>';
    if ($('#autoEqTeam')) $('#autoEqTeam').onclick = function () { C.sfx('click'); if (C.autoEquipTeam) C.autoEquipTeam(); };
    on('#presetTabs [data-p]', function (b) { if (busy()) return C.toast('Team changes are locked during a battle.'); s.pi = +b.dataset.p; C.save(); C.renderAll(); });
    var lead = t[0];
    $('#leaderHint').innerHTML = lead ? '<b>Leader · ' + HERO[lead].lead.name + '</b>: ' + C.leadDesc(lead, s.roster[lead]) : 'Pick a leader (slot 1).';
    var tp = 0; t.forEach(function (id) { if (id) tp += C.power(id); });
    $('#teamPower').textContent = 'Team power ' + fmt(tp);
    $('#teamSlots').innerHTML = t.map(function (id, i) {
      if (!id) return '<div class="tslot empty" data-slot="' + i + '"><span>+</span></div>';
      var d = HERO[id];
      return '<div class="tslot' + C.foil(s.roster[id].stars) + '" data-id="' + id + '" style="--c:' + D.EL[d.el].color + '">' + ART.portrait(d) + dots(HERO[id]) + (i === 0 ? '<span class="lead">L</span>' : '') + '<div class="cd">Lv' + s.roster[id].lvl + '</div></div>';
    }).join('');
    var ids = Object.keys(s.roster);
    var f = s.opts.filter || 'all';
    if (f !== 'all') ids = ids.filter(function (id) { return HERO[id].el === f; });
    var so = s.opts.sort || 'rarity';
    ids.sort(function (a, b) {
      var A = s.roster[a], Bb = s.roster[b];
      if (so === 'level') return Bb.lvl - A.lvl || Bb.stars - A.stars;
      if (so === 'power') return C.power(b) - C.power(a);
      if (so === 'element') return D.ATTR.indexOf(HERO[a].el) - D.ATTR.indexOf(HERO[b].el) || Bb.stars - A.stars;
      if (so === 'bond') return Bb.bond - A.bond || Bb.bondXp - A.bondXp;
      return Bb.stars - A.stars || Bb.lvl - A.lvl;
    });
    $('#sortSel').value = so; $('#filterSel').value = f;
    $('#rosterCount').textContent = '(' + Object.keys(s.roster).length + '/' + D.HEROES.length + ')';
    $('#roster').innerHTML = ids.map(function (id) { return card(id); }).join('') || '<p class="hint">No heroines of that element yet.</p>';
    on('#teamSlots [data-id], #roster [data-id]', function (n) { heroModal(n.dataset.id); });
    on('#teamSlots [data-slot]', function () { C.toast('Tap a heroine below, then "Add to team".'); });
  }
  $('#sortSel').onchange = function () { S().opts.sort = this.value; C.save(); renderHeroines(); };
  $('#filterSel').onchange = function () { S().opts.filter = this.value; C.save(); renderHeroines(); };
  C.view('heroines', renderHeroines);

  function openInspectOverlay(d, o) {
    var existing = document.querySelector('.l2d-inspect');
    if (existing) { if (window.OSLive2D) window.OSLive2D.destroyIn(existing); existing.remove(); }
    var ov = document.createElement('div');
    ov.className = 'l2d-inspect';
    ov.style.setProperty('--c', D.EL[d.el].color);
    ov.innerHTML =
      '<div class="insp-bg"></div>' +
      '<button class="insp-close ghost" type="button">✕ Close</button>' +
      '<div class="insp-stage" id="inspStage"></div>' +
      '<div class="insp-bubble" id="inspBubble"></div>' +
      '<div class="insp-foot"><div><h2>' + d.name + '</h2><div class="hint">' + d.title + ' · ' + D.EL[d.el].name + '</div></div>' +
      '<div class="stars big' + (o.stars >= 6 ? ' asc' : '') + '">' + stars(o.stars) + '</div></div>';
    document.body.appendChild(ov);
    var st = ov.querySelector('#inspStage'), rig = null, idx = -1, bt = null;
    if (st && window.OSLive2D) {
      rig = window.OSLive2D.mount(st, d, { mode: 'idle', stars: o.stars, interactive: true });
      st.onclick = function () {
        if (rig) rig.triggerTap();
        C.sfx('tap');
        var lines = (d.lines && d.lines.length) ? d.lines : [d.bio || d.title];
        idx = (idx + 1) % lines.length;
        var b = ov.querySelector('#inspBubble');
        if (b) { b.textContent = '“' + lines[idx] + '”'; b.classList.add('show'); clearTimeout(bt); bt = setTimeout(function () { b.classList.remove('show'); }, 3000); }
        FX.burstAt(st, [D.EL[d.el].color, '#ff8ac4', '#ffffff'], 20, { speed: 5, star: true });
      };
    }
    function close() {
      clearTimeout(bt);
      if (rig) rig.destroy();
      ov.remove();
    }
    ov.querySelector('.insp-close').onclick = function () { C.sfx('click'); close(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  }

  function heroModal(id, tab) {
    var s = S(), d = HERO[id], o = s.roster[id]; if (!o) return;
    tab = tab || 'stats';
    var st = C.heroStats(id), t = C.team(), inTeam = t.indexOf(id), cap = C.capOf(id), b = busy();
    var cost = C.trainCost(o.lvl), evo = o.stars < (d.mythic ? 7 : 6) ? C.EVO[o.stars] : null, my = C.masteryLvl(o), dual = d.el2 ? Math.round(C.subPow(o, C.awList(id, o)) * 100) : 0;
    var aw = d.aw.map(function (k, i) { var a = D.AWAKE[k], unl = i < 1 + o.aw; return '<span class="aw' + (unl ? '' : ' off') + '" title="' + a.name + ': ' + a.desc + (unl ? '' : ' (unlocks at ✦' + i + ')') + '">' + a.icon + '<i>' + a.name + '</i></span>'; }).join('');
    var bondP = o.bond >= 10 ? 100 : o.bondXp / C.bondNeed(o.bond) * 100;
    var body = '';
    if (tab === 'stats') {
      body = '<div class="statgrid"><span>Element</span><span>' + elNames(d) + '</span>' +
        '<span>Level</span><b>' + o.lvl + ' / ' + cap + (o.lvl < cap ? ' <span class="hint">(' + o.xp + '/' + C.xpNeed(o.lvl) + ' XP)</span>' : ' MAX') + '</b>' +
        '<span>HP</span><b>' + fmt(st.hp) + '</b><span>ATK</span><b>' + fmt(st.atk) + '</b><span>RCV</span><b>' + fmt(st.rcv) + '</b><span>Crit</span><b>' + Math.round(st.crit * 100) + '%</b><span>Power</span><b>' + fmt(C.power(id)) + '</b><span>Mastery</span><b>' + my.l + '/50 <span class="hint">+' + my.l + '% stats' + (my.l < 50 ? ' · ' + my.x + '/' + my.need + ' wins' : '') + '</span></b></div>' +
        (d.el2 ? '<div class="skillbox duo" style="--e1:' + D.EL[d.el].color + ';--e2:' + D.EL[d.el2].color + '"><small>MYTHIC · DUAL ELEMENT</small>Strikes with ' + D.EL[d.el].name + ' at 100% and ' + D.EL[d.el2].name + ' at ' + dual + '%. Match both in one turn for <b>Resonance ×' + C.resonance(o) + '</b> on both strikes.</div>' : '') +
        '<div class="skillbox"><small>ACTIVE SKILL · CD ' + d.skill.cd + '</small><b>' + d.skill.name + '</b><br>' + d.skill.desc + '</div>' +
        '<div class="skillbox lead"><small>LEADER SKILL</small><b>' + d.lead.name + '</b><br>' + C.leadDesc(id, o) + '</div>' +
        '<div class="awrow">' + aw + '</div>' +
        '<div class="bio">' + d.bio + '</div>';
    } else if (tab === 'evolve') {
      var canEvo = evo && o.lvl >= cap && s.gold >= evo.gold && s.mats[d.el] >= evo.mats && (!evo.shards || (s.myth.shards >= evo.shards && s.mats[d.el2] >= evo.mats));
      body = '<div class="evo"><div class="evo-st"><span class="stars">' + stars(o.stars) + '</span> → <span class="stars ' + (o.stars + 1 >= 6 ? 'asc' : '') + '">' + (evo ? stars(o.stars + 1) : 'MAX') + '</span></div>' +
        (evo ? '<p>Evolving raises the level cap to <b>' + C.CAP[o.stars + 1] + '</b>, all stats <b>×1.25</b> and boosts her leader skill.' + (o.stars + 1 === 7 ? ' <b class="asc">7★ Transcendent</b> raises her second strike from 60% to 85% and Resonance from ×1.4 to ×1.75.' : o.stars + 1 === 6 ? ' <b class="asc">6★ Ascended</b> unlocks a prismatic frame.' : '') + '</p>' +
          '<div class="evo-req"><span class="' + (o.lvl >= cap ? 'ok' : 'no') + '">Level ' + o.lvl + '/' + cap + '</span><span class="' + (s.gold >= evo.gold ? 'ok' : 'no') + '">' + fmt(evo.gold) + ' ●</span><span class="' + (s.mats[d.el] >= evo.mats ? 'ok' : 'no') + '" style="--c:' + D.EL[d.el].color + '">' + s.mats[d.el] + '/' + evo.mats + ' ' + D.EL[d.el].name + ' Essence</span>' + (evo.shards ? '<span class="' + (s.mats[d.el2] >= evo.mats ? 'ok' : 'no') + '">' + s.mats[d.el2] + '/' + evo.mats + ' ' + D.EL[d.el2].name + ' Essence</span><span class="' + (s.myth.shards >= evo.shards ? 'ok' : 'no') + '">' + s.myth.shards + '/' + evo.shards + ' Mythic Shards</span>' : '') + '</div>' +
          '<div class="modal-actions"><button id="hEvo" class="big"' + (canEvo ? '' : ' disabled') + '>Evolve ✧</button></div>' : '<p>She has reached the peak: <b class="asc">' + (d.mythic ? '7★ Transcendent' : '6★ Ascended') + '</b>.</p>') +
        '<p class="hint">Essence drops from realm floors of her element and the Daily Vault.</p></div>';
    } else if (tab === 'gear') {
      body = '<div id="gearTab"></div>';
    } else if (tab === 'bond') {
      body = '<div class="bond"><div class="bond-title">' + D.BOND_TITLES[o.bond - 1] + ' <small>Rank ' + o.bond + '/10 · +' + ((o.bond - 1) * 2) + '% stats</small></div>' +
        '<div class="bondbar"><div style="width:' + bondP + '%"></div></div>' +
        '<p class="bondline">“' + C.bondLine(id) + '”</p>' +
        '<p class="hint">Bond grows when she wins battles in your team (bosses count triple) or when you give her a gift.</p>' +
        '<div class="modal-actions"><button id="hGift" class="alt"' + (o.bond >= 10 || s.mats[d.el] < 5 ? ' disabled' : '') + '>Give gift (5 ' + D.EL[d.el].name + ' Essence)</button><button id="hTalk" class="ghost">Talk</button></div></div>';
    }
    var embers = ''; for (var em = 0; em < 8; em++) embers += '<i style="left:' + (8 + em * 12) + '%;animation-delay:' + (em * 0.45).toFixed(2) + 's;animation-duration:' + (3.2 + (em % 3) * 0.9).toFixed(2) + 's"></i>';
    C.showModal('<div class="hero-stage' + C.foil(o.stars) + '" style="--c:' + D.EL[d.el].color + '">' +
      '<div class="stage-bg"></div><div class="stage-embers">' + embers + '</div>' +
      '<div class="portrait hero-stage-canvas" id="heroRigStage">' + ART.portrait(d) + '</div>' +
      '<div class="stage-bubble" id="heroBubble"></div>' +
      '<div class="stage-head">' +
        '<div><h2>' + d.name + (d.mythic ? ' <span class="mytag">Mythic</span>' : '') + '</h2><div class="hint">' + d.title + '</div></div>' +
        '<div class="stage-meta"><div class="stars big' + (o.stars >= 6 ? ' asc' : '') + '">' + stars(o.stars) + (o.aw ? ' <span class="awk">✦' + o.aw + '</span>' : '') + '</div>' +
        '<div class="bondmini">♡ ' + D.BOND_TITLES[o.bond - 1] + '</div></div>' +
      '</div>' +
      '<div class="stage-tools">' +
        '<button id="hInspect" class="small ghost" type="button" title="Full-Art Inspect">⤢ Inspect</button>' +
        '<button id="hPreviewUlt" class="small" type="button" title="Preview Rigged Ultimate">✦ Preview Skill</button>' +
        '<button id="hReplaySum" class="small alt" type="button" title="Replay Summon Cinematic">✧ Replay Summon</button>' +
      '</div>' +
      '</div>' +
      '<div class="htabs">' + ['stats', 'evolve', 'gear', 'bond'].map(function (x) { return '<button class="' + (x === tab ? 'on' : '') + '" data-t="' + x + '">' + x[0].toUpperCase() + x.slice(1) + '</button>'; }).join('') + '</div>' +
      '<div class="htab-body">' + body + '</div>' +
      (b ? '<p class="hint">Team &amp; gear changes are locked during a battle.</p>' : '') +
      '<div class="modal-actions">' +
      '<button id="hTrain" class="alt"' + (o.lvl >= cap || s.gold < cost ? ' disabled' : '') + '>Train +1 Lv (' + fmt(cost) + ' ●)</button>' +
      '<button id="hTrain10" class="alt"' + (o.lvl >= cap || s.gold < cost ? ' disabled' : '') + '>Train ×10</button>' +
      (inTeam >= 0 ? (inTeam > 0 ? '<button id="hLead" class="blue"' + (b ? ' disabled' : '') + '>Make Leader</button>' : '') +
        '<button id="hRemove" class="ghost"' + (b || t.filter(Boolean).length <= 1 ? ' disabled' : '') + '>Remove</button>'
        : '<button id="hAdd" class="blue"' + (b || t.filter(Boolean).length >= 5 ? ' disabled' : '') + '>Add to team</button>') +
      '<button id="hClose" class="ghost">Close</button></div>', 'wide');
    var stageHost = $('#heroRigStage'), stageRig = null, lineIdx = -1, bubT = null;
    if (stageHost && window.OSLive2D) {
      stageRig = window.OSLive2D.mount(stageHost, d, { mode: 'idle', stars: o.stars, interactive: true });
      stageHost.onclick = function () {
        if (stageRig) stageRig.triggerTap();
        C.sfx('tap');
        var lines = (d.lines && d.lines.length) ? d.lines : [d.bio || d.title];
        lineIdx = (lineIdx + 1) % lines.length;
        var bub = $('#heroBubble');
        if (bub) {
          bub.textContent = '“' + lines[lineIdx] + '”';
          bub.classList.add('show');
          clearTimeout(bubT);
          bubT = setTimeout(function () { if (bub) bub.classList.remove('show'); }, 3000);
        }
        FX.burstAt(stageHost, [D.EL[d.el].color, '#ff8ac4', '#ffffff'], 16, { speed: 4, star: true });
      };
    }
    if ($('#hInspect')) $('#hInspect').onclick = function () {
      C.sfx('click');
      openInspectOverlay(d, o);
    };
    if ($('#hPreviewUlt')) $('#hPreviewUlt').onclick = function () {
      C.sfx('click');
      if (window.OSLive2D) window.OSLive2D.playUltimatePreview(d);
    };
    if ($('#hReplaySum')) $('#hReplaySum').onclick = function () {
      C.sfx('click');
      if (window.OSLive2D) window.OSLive2D.playSummonReveal(d, { replay: true });
    };
    on('.htabs [data-t]', function (n) { heroModal(id, n.dataset.t); });
    $('#hClose').onclick = C.closeModal;
    function train(n) { for (var i = 0; i < n; i++) { var c = C.trainCost(o.lvl); if (s.gold >= c && o.lvl < C.capOf(id)) { s.gold -= c; o.lvl++; o.xp = 0; } } C.save(); C.renderAll(); heroModal(id, tab); }
    $('#hTrain').onclick = function () { C.sfx('click'); train(1); };
    $('#hTrain10').onclick = function () { C.sfx('click'); train(10); };
    if ($('#hLead')) $('#hLead').onclick = function () { var i = t.indexOf(id); var x = t[0]; t[0] = id; t[i] = x; C.save(); C.renderAll(); heroModal(id, tab); };
    if ($('#hRemove')) $('#hRemove').onclick = function () { var i = t.indexOf(id); t[i] = null; var nt = t.filter(Boolean); while (nt.length < 5) nt.push(null); s.presets[s.pi] = nt; C.save(); C.renderAll(); C.closeModal(); };
    if ($('#hAdd')) $('#hAdd').onclick = function () { var i = t.indexOf(null); if (i >= 0) { t[i] = id; C.save(); C.renderAll(); C.closeModal(); C.toast(d.name + ' joined Team ' + (s.pi + 1) + '!'); } };
    if ($('#hEvo')) $('#hEvo').onclick = function () {
      if (!evo || o.lvl < cap || s.gold < evo.gold || s.mats[d.el] < evo.mats || (evo.shards && (s.myth.shards < evo.shards || s.mats[d.el2] < evo.mats))) return;
      if (evo.shards) { s.myth.shards -= evo.shards; s.mats[d.el2] -= evo.mats; }
      s.gold -= evo.gold; s.mats[d.el] -= evo.mats; o.stars++; s.stats.evos++;
      C.sfx('fanfare', o.stars); C.save(); C.renderAll();
      var bx = document.querySelector('.hero-stage .portrait, .hero-detail .portrait'); if (bx) FX.burstAt(bx, ['#ffd54a', '#ff8ac4', '#8af1ff', '#fff'], 60, { speed: 6, star: true, ring: 40 });
      C.toast(d.name + ' evolved to ' + o.stars + '★!'); C.checkAch();
      setTimeout(function () { heroModal(id, 'evolve'); }, 600);
    };
    if ($('#hGift')) $('#hGift').onclick = function () {
      if (s.mats[d.el] < 5) return;
      s.mats[d.el] -= 5; var out = []; C.gainBond(id, 3, out); C.sfx('heal'); C.save();
      if (out.length) { C.toast('♡ ' + out[0]); C.checkAch(); }
      heroModal(id, 'bond');
      var bx = document.querySelector('.hero-detail .portrait'); if (bx) FX.burstAt(bx, ['#ff8ac4', '#ffffff'], 24, { speed: 3, g: -0.06 });
    };
    if ($('#hTalk')) $('#hTalk').onclick = function () { var p = $('.bondline'); if (p) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } };
    if (tab === 'gear' && C.mountGearTab) C.mountGearTab(id, $('#gearTab'), b);
  }
  C.heroModal = heroModal;
  function gearOwner(g) { var s = S(); for (var id in s.roster) { var eq = s.roster[id].eq; for (var k in eq) if (eq[k] === g.id) return id; } return null; }
  // v4.1.0: effective (tempered) stats, set badge, lock badge and owner chip
  function gearCard(g, opt) {
    var R = D.GEAR.rar[g.rar], who = gearOwner(g), sd = g.set && D.SETS && D.SETS[g.set], m = 1 + (C.temperPer ? C.temperPer() : 0.08) * (g.plus || 0);
    return '<div class="gear r' + g.rar + (g.locked ? ' locked' : '') + '" style="--c:' + R.color + '"><span class="gico">' + D.GEAR.slots[g.slot].icon + '</span><div class="gbody"><b>' + g.name + (g.plus ? ' <em class="plus">+' + g.plus + '</em>' : '') + (g.locked ? ' <i class="glock" title="Locked">🔒</i>' : '') + '</b>' +
      '<small><span class="grn">' + R.name + '</span> · <span class="gmain">+' + Math.round(g.main * m) + '% ' + g.stat.toUpperCase() + '</span>' + (g.sub ? ' · +' + Math.round(g.sub.v * m) + '% ' + g.sub.k.toUpperCase() : '') + (g.crit ? ' · +' + g.crit + '% Crit' : '') + '</small>' +
      ((sd || (who && !(opt && opt.noOwner))) ? '<span class="gtags">' + (sd ? '<span class="gset" title="' + sd.desc + '">✦ ' + sd.name + '</span>' : '') + (who && !(opt && opt.noOwner) ? '<span class="gown">on ' + HERO[who].name + '</span>' : '') + '</span>' : '') + '</div></div>';
  }
  C.gearCard = gearCard; C.gearOwner = gearOwner;

  // ================================================================ summon (v2.6.0 AAA overhaul)
  var banner = 'gala', bannerFocusIdx = 0;
  var SPARK_COST = 50;
  var ELEM_ORDER = ['fire', 'water', 'wood', 'light', 'dark'];
  function elemFocusEl() {
    var d = new Date();
    var dayNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return ELEM_ORDER[((dayNum % 5) + 5) % 5];
  }
  function elemFocusFeat() {
    var el = elemFocusEl();
    return D.HEROES.filter(function (h) { return h.rarity === 5 && !h.excl && h.el === el; }).map(function (h) { return h.id; });
  }
  var BANNERS = {
    mythic: {
      tab: '⚭ Mythic', name: 'Mythic Convergence', desc: 'Ten ascended heroines with two elements each. They start at 6★ and can reach 7★. Every pull also gives 1 Mythic Shard.',
      feat: D.MYTHICS || [], rate6: 0.025, rate5: 0.12, cost: [100, 900], pity: 70, need: 20, bg: 'assets/bg/mythic_throne.jpg'
    },
    gala: {
      tab: '♛ Gala',
      name: 'Sovereign Gala',
      desc: '6% 5★ rate! Featured: Solaria, Nereia, Sylvara, Astrea, Vespera (70% of 5★ pulls)',
      feat: ['solaria', 'nereia', 'sylvara', 'astrea', 'vespera'],
      rate5: 0.06,
      bg: 'assets/bg/celestial_sanctum.jpg'
    },
    featured: {
      tab: '✦ Featured',
      name: 'Featured: Blades & Blessings',
      desc: '5★ rate-up: Tsubaki, Hana, Aurelia (70% of 5★ pulls)',
      feat: ['tsubaki', 'hana', 'aurelia'],
      rate5: 0.05,
      bg: 'assets/bg/spire.jpg'
    },
    element: {
      tab: '◈ Element',
      name: 'Elemental Focus',
      desc: 'Rotates daily — 75% 5★ rate-up for today’s featured element!',
      feat: [],
      rate5: 0.05,
      bg: 'assets/bg/shrine.jpg'
    },
    standard: {
      tab: 'Standard',
      name: 'Standard Siren Summon',
      desc: 'All non-exclusive standard heroines',
      feat: [],
      rate5: 0.05,
      bg: 'assets/bg/onsen.jpg'
    }
  };
  var PITY = 50;
  function bannerInfo(key) {
    var b = BANNERS[key] || BANNERS.gala;
    if (key === 'element') {
      var el = elemFocusEl(), elD = D.EL[el];
      var feat = elemFocusFeat();
      var r = D.REALMS[ELEM_ORDER.indexOf(el)] || D.REALMS[0];
      return {
        tab: '◈ ' + elD.name,
        name: 'Elemental Focus: ' + elD.name,
        desc: 'Today’s focus: ' + elD.name + ' 5★ heroines (75% of 5★ pulls). Rotates daily.',
        feat: feat,
        rate5: 0.05,
        bg: r.bg,
        el: el
      };
    }
    return b;
  }
  function poolFor(b, r) {
    var exclFeat = D.HEROES.filter(function (h) { return h.featured; }).map(function (h) { return h.id; });
    if (b === 'gala') return D.HEROES.filter(function (h) { return h.rarity === r && !h.excl; });
    if (b === 'featured') return D.HEROES.filter(function (h) { return h.rarity === r && !h.excl && !h.gala; });
    if (b === 'element') return D.HEROES.filter(function (h) { return h.rarity === r && !h.excl; });
    return D.HEROES.filter(function (h) { return h.rarity === r && !h.excl && exclFeat.indexOf(h.id) < 0; });
  }
  function roll(b, forceMin) {
    var s = S(), info = bannerInfo(b), r5 = info.rate5 || 0.05;
    if (!s.pity || typeof s.pity !== 'object') s.pity = { gala: 0, featured: 0, element: 0, standard: 0 };
    if (typeof s.pity[b] !== 'number') s.pity[b] = 0;
    var x = Math.random(), r = x < r5 ? 5 : x < r5 + 0.30 ? 4 : 3;
    s.pity[b]++;
    if (info.rate6) { // Mythic banner: 6 stars or better pity, nothing below 4 stars
      if (x < info.rate6 || s.pity[b] >= info.pity) { s.pity[b] = 0; return HERO[info.feat[C.rnd(info.feat.length)]]; }
      var p5 = D.HEROES.filter(function (z) { return z.rarity === (x < info.rate6 + r5 ? 5 : 4) && !z.excl; }); return p5[C.rnd(p5.length)];
    }
    if (s.pity[b] >= PITY) r = 5;
    if (forceMin && r < forceMin) r = forceMin;
    if (r === 5) s.pity[b] = 0;
    var h, feat = info.feat || [];
    if (r === 5 && feat.length && Math.random() < (b === 'element' ? 0.75 : 0.70)) {
      h = HERO[feat[C.rnd(feat.length)]];
    } else {
      var pool = poolFor(b, r);
      if (!pool.length) pool = D.HEROES.filter(function (z) { return z.rarity === r && !z.excl; });
      h = pool[C.rnd(pool.length)];
    }
    return h;
  }
  function grantHero(id) {
    var s = S(), h = HERO[id], tag, isNew = false;
    if (!s.roster[h.id]) {
      s.roster[h.id] = C.newEntry(h.id); tag = 'NEW!'; isNew = true;
      var t = C.team(), e = t.indexOf(null); if (e >= 0 && !busy()) t[e] = h.id;
    } else if (s.roster[h.id].aw < 5) {
      s.roster[h.id].aw++; tag = 'LIMIT ✦' + s.roster[h.id].aw;
    } else if (h.mythic) { tag = '+' + C.gainShards(40) + ' Shards';
    } else {
      var g = 300 * h.rarity * h.rarity; s.gold += g; tag = '+' + fmt(g) + '●';
    }
    return { id: h.id, r: h.rarity, tag: tag, isNew: isNew };
  }
  function pull(n) {
    var s = S(), bi = bannerInfo(banner), cost = bi.cost ? bi.cost[n === 10 ? 1 : 0] : n === 10 ? 450 : 50;
    if (bi.need && C.peak() < bi.need) { C.toast('Clear floor ' + bi.need + ' to open this banner.'); return; }
    if (s.gems < cost) { C.toast('Not enough gems ◆'); return; }
    s.gems -= cost; s.pulls += n;
    if (bi.rate6) C.gainShards(n); else s.sparks = (s.sparks | 0) + n;
    var res = [], got4 = false;
    for (var i = 0; i < n; i++) {
      var h = roll(banner, n === 10 && i === 9 && !got4 ? 4 : 0);
      if (h.rarity >= 4) got4 = true;
      res.push(grantHero(h.id));
    }
    C.save(); C.renderAll(); C.checkAch();
    animatePull(res, n, cost);
  }
  function openSparkModal() {
    var s = S(), sp = s.sparks | 0, info = bannerInfo(banner);
    var choices = (info.feat && info.feat.length ? info.feat : BANNERS.gala.feat).filter(function (id) { return !!HERO[id]; });
    var html = '<div class="spark-modal"><h3>♛ Spark Exchange</h3>' +
      '<p class="hint">Trade <b>' + SPARK_COST + ' Sovereign Crests</b> for any featured 5★ heroine. You have <b>' + sp + '</b> Crests.</p>' +
      '<div class="spark-grid">' + choices.map(function (id) {
        var h = HERO[id], owned = !!s.roster[id];
        return '<div class="spark-card" style="--c:' + D.EL[h.el].color + '">' +
          '<div class="sc-pic">' + ART.portrait(h) + '</div>' +
          '<div class="sc-info"><b>' + h.name + '</b><small>' + h.title + ' · ' + D.EL[h.el].name + (owned ? ' · Owned' : ' · NEW!') + '</small>' +
          '<em>' + h.skill.name + '</em></div>' +
          '<button class="small' + (sp >= SPARK_COST ? '' : ' ghost') + '" data-spark="' + id + '"' + (sp >= SPARK_COST ? '' : ' disabled') + '>Claim (' + SPARK_COST + ')</button>' +
          '</div>';
      }).join('') + '</div>' +
      '<div class="modal-actions"><button id="sparkClose" class="ghost">Close</button></div></div>';
    C.showModal(html, 'spark');
    $('#sparkClose').onclick = C.closeModal;
    on('#modalBody [data-spark]', function (btn) {
      var id = btn.dataset.spark, st = S();
      if ((st.sparks | 0) < SPARK_COST || !HERO[id]) return;
      st.sparks -= SPARK_COST;
      var r = grantHero(id);
      C.sfx('fanfare', 5); C.save(); C.renderAll(); C.checkAch();
      C.closeModal();
      C.toast('Sparked ' + HERO[id].name + '! (' + r.tag + ')');
      if (r.isNew && window.OSLive2D) window.OSLive2D.playSummonReveal(HERO[id], { isNew: true });
    });
  }
  function animatePull(res, n, cost) {
    var best = Math.max.apply(null, res.map(function (x) { return x.r; }));
    var fake = best >= 5 && Math.random() < 0.6, shown = fake ? 4 : best;
    var sc = FX.q < 0.5 ? 0.55 : 1;
    var beams = ''; for (var k = 0; k < 8; k++) beams += '<i style="--r:' + (k * 45) + 'deg;animation-delay:' + (k * 0.05) + 's"></i>';
    var crack = '<svg class="cracks" viewBox="0 0 100 130" preserveAspectRatio="none"><path class="k1" d="M50 6 L44 30 L57 44 L46 62"/><path class="k2" d="M46 62 L59 80 L47 98 L54 124 M57 44 L75 52 L82 72 M44 30 L27 40 L20 62"/></svg>';
    var circle = '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" class="c-a"/><circle cx="100" cy="100" r="82" class="c-b"/><circle cx="100" cy="100" r="58" class="c-c"/>' +
      '<polygon points="100,22 167,139 33,139" class="c-t"/><polygon points="100,178 33,61 167,61" class="c-t"/>' +
      [0, 60, 120, 180, 240, 300].map(function (a) { var r = a * Math.PI / 180; return '<circle cx="' + (100 + Math.cos(r) * 88).toFixed(1) + '" cy="' + (100 + Math.sin(r) * 88).toFixed(1) + '" r="5" class="c-n"/>'; }).join('') + '</svg>';
    var html = '<div class="summon-stage noclose r' + shown + '"><div class="sum-circle">' + circle + '</div><div class="sum-beams">' + beams + '</div><div class="stage-glow"></div><div class="eggs n' + n + '">' + res.map(function (x, i) {
      var egR = (fake && x.r >= 5 ? 4 : x.r);
      return '<div class="egg-wrap" data-i="' + i + '"><div class="egg e' + egR + (egR >= 5 ? ' r5-halo' : '') + '" style="animation-delay:' + (i * 0.05) + 's"><i></i>' + crack + '</div><div class="egg-card"></div></div>';
    }).join('') + '</div><div class="modal-actions"><button id="sSkip" class="ghost">Skip ▶▶</button></div></div>';
    C.showModal(html, 'summon');
    var stage = document.querySelector('.summon-stage'), done = false, timers = [];
    function T(ms, f) { timers.push(setTimeout(function () { if (!done) f(); }, ms * sc)); }
    function reveal(i, quiet) {
      var w = document.querySelector('.egg-wrap[data-i="' + i + '"]'); if (!w || w.classList.contains('open')) return;
      var x = res[i];
      w.querySelector('.egg-card').innerHTML = C.card(x.id, { tag: x.tag, noTeam: true });
      w.classList.add('open', 'holo');
      if (!quiet) { var p = w.getBoundingClientRect(); if (x.r >= 4) FX.summonBloom(p.left + p.width / 2, p.top + p.height / 2, x.r); else FX.eggCrack(w, x.r); }
    }
    function finish(skipped) {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      if (stage) stage.classList.add(skipped ? 'skipped' : 'finished');
      for (var i = 0; i < res.length; i++) reveal(i, true);
      C.sfx('fanfare', best);
      if (!skipped) { var e = document.querySelector('.summon-stage .eggs'); if (e) { var b = e.getBoundingClientRect(); FX.summonBloom(b.left + b.width / 2, b.top + b.height / 2, best); } FX.stardust(best); }
      var s = S();
      var act = document.querySelector('.summon-stage .modal-actions');
      if (act) act.innerHTML = '<button id="sAgain"' + (s.gems < cost ? ' disabled' : '') + '>Again ×' + n + ' (◆' + cost + ')</button><button id="sClose" class="ghost">Close</button>';
      if (stage) stage.classList.remove('noclose');
      $('#sClose').onclick = C.closeModal;
      $('#sAgain').onclick = function () { C.sfx('click'); pull(n); };
      var newPulls = res.filter(function (x) { return x.isNew && HERO[x.id]; });
      if (newPulls.length && window.OSLive2D) {
        (async function () {
          if (!skipped) await new Promise(function (r) { setTimeout(r, 320); });
          for (var ni = 0; ni < newPulls.length; ni++) {
            var ans = await window.OSLive2D.playSummonReveal(HERO[newPulls[ni].id], { isNew: true, queueIndex: ni, queueTotal: newPulls.length });
            if (ans === 'skip') break;
          }
        })();
      }
    }
    $('#sSkip').onclick = function () { C.sfx('click'); finish(true); };
    T(80, function () { stage.classList.add('p-circle'); });
    T(550, function () { stage.classList.add('p-charge'); C.sfx('cutin'); });
    T(950, function () { stage.classList.add('crack1'); C.sfx('crack'); C.$$('.summon-stage .egg-wrap').forEach(function (w, i) { if (i % 2 === 0 || n === 1) FX.eggCrack(w, Math.min(res[i].r, shown)); }); });
    T(1350, function () { stage.classList.add('crack2', 'shake'); C.sfx('crack'); });
    var rs = 1750;
    if (fake) {
      T(1700, function () {
        stage.classList.remove('r4'); stage.classList.add('r5', 'upgrade', 'fakeout');
        C.$$('.summon-stage .egg.e4').forEach(function (eg) { var w = eg.parentNode; if (res[+w.dataset.i].r >= 5) { eg.classList.remove('e4'); eg.classList.add('e5', 'up', 'r5-halo'); FX.eggCrack(w, 5); } });
        var e = document.querySelector('.summon-stage .eggs'); if (e) { var b = e.getBoundingClientRect(); FX.summonBloom(b.left + b.width / 2, b.top + b.height / 2, 5); }
        FX.banner(stage, '<b>✦ RAINBOW UPGRADE! ✦</b><small>5★ SOVEREIGN AWAKENS</small>', 'rainbow', 1200);
        C.sfx('reveal', 5);
      });
      rs = 2550;
    }
    var step = n === 10 ? 200 : 450;
    res.forEach(function (x, i) { T(rs + i * step, function () { C.sfx('crack'); reveal(i); }); });
    T(rs + res.length * step + 300, function () { finish(false); });
  }
  var TRADE_KEY = 'orbSirens.tradeAmt', tradeSelCache = null;
  function tradeSel() {
    var v = tradeSelCache;
    if (v == null) { try { v = localStorage.getItem(TRADE_KEY); } catch (e) {} }
    return (v === '100' || v === '1000' || v === 'max') ? v : '10';
  }
  function destroyBannerRig() {
    var ba = $('#bannerArt');
    if (ba && window.OSLive2D) window.OSLive2D.destroyIn(ba);
  }
  C.viewHooks.push(function (v) { if (v !== 'summon') destroyBannerRig(); });

  function renderSummon() {
    var s = S(), b = bannerInfo(banner);
    if (!s.pity || typeof s.pity !== 'object') s.pity = { gala: 0, featured: 0, element: 0, standard: 0 };
    if (typeof s.pity[banner] !== 'number') s.pity[banner] = 0;
    var sp = s.sparks | 0;
    $('#bannerTabs').innerHTML = Object.keys(BANNERS).map(function (k) {
      var bi = bannerInfo(k);
      return '<button class="pchip' + (k === banner ? ' on' : '') + '" data-b="' + k + '">' + bi.tab + '</button>';
    }).join('');
    on('#bannerTabs [data-b]', function (n) { banner = n.dataset.b; bannerFocusIdx = 0; C.sfx('click'); renderSummon(); });

    var feat = (b.feat && b.feat.length ? b.feat : ['kagura', 'ondine', 'lumi', 'lilith']).filter(function (id) { return !!HERO[id]; });
    if (bannerFocusIdx >= feat.length || bannerFocusIdx < 0) bannerFocusIdx = 0;
    var focusHero = HERO[feat[bannerFocusIdx]] || HERO.solaria;
    var fCol = D.EL[focusHero.el].color;

    destroyBannerRig();
    var ba = $('#bannerArt');
    ba.style.setProperty('--bg', 'url(' + abs(b.bg) + ')');
    ba.style.setProperty('--c', fCol);
    ba.innerHTML =
      '<div class="banner-live">' +
        '<div class="bl-stage" id="bannerRigStage">' + ART.portrait(focusHero) + '</div>' +
        '<div class="bl-info">' +
          '<div class="bl-head"><span class="bl-badge">' + b.name + '</span>' + (focusHero.mythic ? '<span class="bl-gala my">6★ MYTHIC</span>' : focusHero.gala ? '<span class="bl-gala">5★ GALA</span>' : '<span class="bl-gala">5★ RATE UP</span>') + '</div>' +
          '<h3 class="bl-name">' + dots(focusHero) + focusHero.name + '</h3>' +
          '<div class="bl-title">' + focusHero.title + '</div>' +
          '<div class="bl-skill"><b>' + focusHero.skill.name + '</b> · ' + focusHero.skill.desc + '</div>' +
          '<div class="bl-acts">' +
            '<button class="small ghost" id="blPrev" aria-label="Previous">◀</button>' +
            '<button class="small" id="blPreview">✦ Preview Skill</button>' +
            '<button class="small ghost" id="blNext" aria-label="Next">▶</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="bl-chips">' + feat.map(function (id, idx) {
        var fh = HERO[id];
        return '<button class="bl-chip' + (idx === bannerFocusIdx ? ' on' : '') + '" data-fi="' + idx + '" style="--c:' + D.EL[fh.el].color + '">' + ART.portrait(fh) + '<span>' + fh.name + '</span></button>';
      }).join('') + '</div>' +
      '<div class="btext"><small>' + b.desc + '</small></div>';

    if (window.OSLive2D && $('#bannerRigStage')) {
      window.OSLive2D.mount($('#bannerRigStage'), focusHero, { mode: 'status', interactive: true, stars: focusHero.rarity });
    }
    if ($('#blPrev')) $('#blPrev').onclick = function () { C.sfx('click'); bannerFocusIdx = (bannerFocusIdx - 1 + feat.length) % feat.length; renderSummon(); };
    if ($('#blNext')) $('#blNext').onclick = function () { C.sfx('click'); bannerFocusIdx = (bannerFocusIdx + 1) % feat.length; renderSummon(); };
    if ($('#blPreview')) $('#blPreview').onclick = function () { C.sfx('click'); if (window.OSLive2D) window.OSLive2D.playUltimatePreview(focusHero); };
    on('#bannerArt .bl-chip', function (btn) { C.sfx('click'); bannerFocusIdx = +btn.dataset.fi; renderSummon(); });

    var r5pct = Math.round((b.rate5 || 0.05) * 100);
    var r3pct = 100 - 30 - r5pct;
    var sparkPct = Math.min(100, (sp / SPARK_COST) * 100);
    $('#pityInfo').innerHTML =
      'Rates 3★ ' + r3pct + '% · 4★ 30% · 5★ <b>' + r5pct + '%</b> · 10-pull guarantees 4★+<br>' +
      '<span class="pity">Pity <b>' + s.pity[banner] + '</b>/' + PITY + '</span> <span class="pitybar"><i style="width:' + (s.pity[banner] / PITY * 100) + '%"></i></span> guaranteed 5★ at ' + PITY +
      '<div class="spark-bar"><span>♛ Sovereign Crests <b>' + sp + '</b>/' + SPARK_COST + '</span>' +
      '<span class="pitybar spark"><i style="width:' + sparkPct + '%"></i></span>' +
      '<button id="sparkBtn" class="small' + (sp >= SPARK_COST ? '' : ' ghost') + '">Exchange' + (sp >= SPARK_COST ? ' ★' : '') + '</button></div>';
    if ($('#sparkBtn')) $('#sparkBtn').onclick = function () { C.sfx('click'); openSparkModal(); };

    if (b.rate6) {
      var lockM = C.peak() < b.need;
      $('#pityInfo').innerHTML = 'Rates 6★ <b>' + (b.rate6 * 100) + '%</b> · 5★ ' + (b.rate5 * 100) + '% · 4★ ' + (100 - b.rate6 * 100 - b.rate5 * 100) + '%<br><span class="pity">Pity <b>' + s.pity[banner] + '</b>/' + b.pity + '</span> <span class="pitybar"><i style="width:' + (s.pity[banner] / b.pity * 100) + '%"></i></span> guaranteed 6★ at ' + b.pity +
        '<div class="spark-bar"><span>Mythic Shards <b>' + s.myth.shards + '</b>/120</span><span class="pitybar spark"><i style="width:' + Math.min(100, s.myth.shards / 1.2) + '%"></i></span><button id="altarBtn" class="small' + (s.myth.shards >= 120 ? '' : ' ghost') + '">Mythic Altar</button></div>' + (lockM ? '<p class="hint">Opens when you clear floor ' + b.need + '.</p>' : '');
      $('#altarBtn').onclick = function () { C.sfx('click'); window.OSModes.open('altar'); };
    }
    var c1 = b.cost ? b.cost[0] : 50, c10 = b.cost ? b.cost[1] : 450, shut = b.need && C.peak() < b.need;
    $('#pull1').innerHTML = 'Summon ×1<br><small>◆ ' + c1 + '</small>'; $('#pull10').innerHTML = 'Summon ×10<br><small>◆ ' + c10 + '</small>';
    $('#pull1').disabled = shut || s.gems < c1; $('#pull10').disabled = shut || s.gems < c10;
    var tc = Math.round(500 * Math.pow(1.12, s.highest + s.abyssBest * 0.5));
    var tsel = tradeSel();
    var maxUnits = tc > 0 ? Math.floor(s.gold / tc) : 0;
    var units = tsel === 'max' ? maxUnits : (+tsel) / 10;
    var tcost = tc * units, tamt = 10 * units, canTrade = units > 0 && s.gold >= tcost;
    var ta = $('#tradeAmt');
    if (ta) {
      C.$$('#tradeAmt .topt').forEach(function (btn) {
        var n = btn.dataset.n, u = n === 'max' ? maxUnits : (+n) / 10;
        btn.classList.toggle('on', n === tsel);
        btn.classList.toggle('poor', u < 1 || s.gold < tc * u);
        btn.setAttribute('aria-pressed', n === tsel ? 'true' : 'false');
        btn.onclick = function () { C.sfx('click'); try { localStorage.setItem(TRADE_KEY, n); } catch (e) {} tradeSelCache = n; renderSummon(); };
      });
    }
    $('#buyGems').textContent = 'Trade ' + fmt(tcost) + ' ● → ' + fmt(tamt) + ' ◆';
    $('#buyGems').disabled = !canTrade;
    $('#buyGems').onclick = function () {
      var tc2 = Math.round(500 * Math.pow(1.12, s.highest + s.abyssBest * 0.5));
      var sel = tradeSel(), mu = tc2 > 0 ? Math.floor(s.gold / tc2) : 0, u = sel === 'max' ? mu : (+sel) / 10, cost = tc2 * u;
      if (u > 0 && s.gold >= cost) { s.gold -= cost; s.gems += 10 * u; C.sfx('coin'); C.save(); C.renderAll(); }
    };
    $('#dex').innerHTML = D.HEROES.map(function (d) { return card(d.id, { locked: !s.roster[d.id], noTeam: true }); }).join('');
    on('#dex [data-id]', function (n) { if (s.roster[n.dataset.id]) heroModal(n.dataset.id); else C.toast('Not summoned yet…'); });
  }
  $('#pull1').onclick = function () { C.sfx('click'); pull(1); };
  $('#pull10').onclick = function () { C.sfx('click'); pull(10); };
  C.view('summon', renderSummon);
  C.pull = pull; C.setBanner = function (b) { banner = b; bannerFocusIdx = 0; };
  C.openSparkModal = openSparkModal;

  // v4.1.0: the Forge (Inventory / Craft) lives in js/gear.js

  // ================================================================ quests / upgrades / rebirth / settings

  // ================================================================ v2.4.0 Soul Shop + Rebirth Milestones
  // v4.2.0: 22 permanent Soul upgrades in 4 categories + the repeatable Soul Exchange. Effects are applied in game.js (C.SU) so the shop text and the math stay in sync.
  var SOUL_SHOP = [
    { key: 'limitBreak', cat: 'caps', icon: '⬆', name: 'Limit Break', max: 30, base: 8, g: 1.32, fx: function (l) { return 'Heroine level cap +' + 10 * l; } },
    { key: 'upgCap', cat: 'caps', icon: '⚙', name: 'Overclocked Workshop', max: 20, base: 12, g: 1.4, fx: function (l) { return 'Gold upgrade max levels +' + 20 * l + '%'; } },
    { key: 'gearAscend', cat: 'caps', icon: '💍', name: 'Relic Ascension', max: 30, base: 7, g: 1.32, fx: function (l) { return 'New gear stats +' + 12 * l + '%, better rarity odds'; } },
    { key: 'paraAmp', cat: 'caps', icon: '◎', name: 'Paragon Ascension', max: 25, base: 10, g: 1.33, fx: function (l) { return 'Paragon XP +' + 15 * l + '%'; } },
    { key: 'temperDisc', cat: 'caps', icon: '⚒', name: 'Temper Forge', max: 15, base: 12, g: 1.38, fx: function (l) { return 'Temper Gold & Stardust cost -' + 4 * l + '% (max -60% with milestones) · Temper stat bonus +' + 5 * l + '%'; } },
    { key: 'comboAmp', cat: 'combat', icon: '❖', name: 'Combo Overdrive', max: 30, base: 6, g: 1.32, fx: function (l) { return 'Combo & crit damage ×' + Math.pow(1.10, l).toFixed(2); } },
    { key: 'skillRes', cat: 'combat', icon: '☆', name: 'Arcane Reservoir', max: 15, base: 9, g: 1.42, fx: function (l) { return 'Skills start +' + l + ' charged, skill damage & heal +' + 15 * l + '%'; } },
    { key: 'leadAmp', cat: 'combat', icon: '♛', name: 'Sovereign Aura', max: 25, base: 8, g: 1.34, fx: function (l) { return 'Leader skill bonuses +' + 8 * l + '%'; } },
    { key: 'bossSlay', cat: 'combat', icon: '☠', name: 'Boss Annihilator', max: 25, base: 10, g: 1.33, fx: function (l) { return '+' + 18 * l + '% damage to Bosses, Raids, World Boss & Gauntlet'; } },
    { key: 'elemAmp', cat: 'combat', icon: '☯', name: 'Elemental Convergence', max: 25, base: 10, g: 1.33, fx: function (l) { return '+' + 12 * l + '% elemental advantage & dual-element Mythic damage'; } },
    { key: 'critSoul', cat: 'combat', icon: '✷', name: 'Critical Surge', max: 20, base: 12, g: 1.36, fx: function (l) { return '+' + 2 * l + '% Crit chance · +' + 15 * l + '% Crit damage'; } },
    { key: 'orbAmp', cat: 'combat', icon: '◉', name: 'Orb Cascade', max: 20, base: 10, g: 1.36, fx: function (l) { return '+' + 10 * l + '% orb match damage & heal'; } },
    { key: 'dustAmp', cat: 'endgame', icon: '✦', name: 'Stardust Harvester', max: 30, base: 8, g: 1.3, fx: function (l) { return '+' + 20 * l + '% Stardust from all sources'; } },
    { key: 'coreAmp', cat: 'endgame', icon: '◈', name: 'Relic Core Magnet', max: 25, base: 9, g: 1.32, fx: function (l) { return '+' + 15 * l + '% Relic Core gain'; } },
    { key: 'shardAmp', cat: 'endgame', icon: '❂', name: 'Mythic Shard Conduit', max: 20, base: 12, g: 1.36, fx: function (l) { return '+' + 12 * l + '% Mythic Shards (summons, Altar dupes, Season, bosses, Gauntlet, guild)'; } },
    { key: 'guildAmp', cat: 'endgame', icon: '⚑', name: 'Guild Crest Amplifier', max: 20, base: 10, g: 1.36, fx: function (l) { return '+' + 15 * l + '% Guild Marks & Guild XP'; } },
    { key: 'soulHarv', cat: 'econ', icon: '✧', name: 'Soul Harvest', max: 30, base: 10, g: 1.38, fx: function (l) { return 'Soul gain ×' + Math.pow(1.18, l).toFixed(2); } },
    { key: 'astralMint', cat: 'econ', icon: '◆', name: 'Astral Mint', max: 30, base: 6, g: 1.32, fx: function (l) { return 'Gems, Essence, XP & Bond +' + 15 * l + '%'; } },
    { key: 'chronicle', cat: 'econ', icon: '📜', name: 'Chronicle Mastery', max: 30, base: 7, g: 1.32, fx: function (l) { return 'Event, Raid, World Boss, Tower & Expedition rewards +' + 20 * l + '%'; } },
    { key: 'offAmp', cat: 'econ', icon: '🌙', name: 'Offline Warp', max: 20, base: 9, g: 1.36, fx: function (l) { return '+' + 25 * l + '% Offline earnings · +' + l + 'h offline cap'; } },
    { key: 'lootAmp', cat: 'econ', icon: '🍀', name: 'Loot Luck', max: 20, base: 10, g: 1.36, fx: function (l) { return '+' + 15 * l + '% gear drop rate & better rarity luck'; } },
    { key: 'inherit', cat: 'econ', icon: '🏦', name: 'Inheritance Vault', max: 10, base: 10, g: 1.5, fx: function (l) { return 'Keep ' + Math.round(inheritKeep(l) * 100) + '% of gold upgrade levels on Rebirth' + (l ? ', start with ' + fmt(inheritGold(l, Math.max(1, S().rebirths))) + ' ●' : ', plus starting gold'); } }
  ];
  var SHOP_CATS = [['caps', '⬆ Cap Breaks'], ['combat', '⚔ Combat'], ['endgame', '✦ v4 Endgame'], ['econ', '◆ Economy & Modes'], ['exchange', '✧ Soul Exchange']];
  // repeatable Soul sinks: spend unspent Souls, never touch Lifetime Souls. Rewards are exact (no multipliers).
  var EXCHANGE = [
    { id: 'shard15', icon: '❂', name: 'Mythic Shards Pack', cost: 40, give: function (s) { s.myth.shards += 15; return '+15 Mythic Shards'; }, txt: function () { return '+15 Mythic Shards'; } },
    { id: 'shard60', icon: '❂', name: 'Mythic Shards Hoard', cost: 140, give: function (s) { s.myth.shards += 60; return '+60 Mythic Shards'; }, txt: function () { return '+60 Mythic Shards'; } },
    { id: 'dust250', icon: '✦', name: 'Stardust Cache', cost: 25, give: function (s) { s.stars.dust += 250; return '+250 Stardust'; }, txt: function () { return '+250 Stardust'; } },
    { id: 'dust1200', icon: '✦', name: 'Stardust Vault', cost: 100, give: function (s) { s.stars.dust += 1200; return '+1,200 Stardust'; }, txt: function () { return '+1,200 Stardust'; } },
    { id: 'core12', icon: '◈', name: 'Relic Core Crate', cost: 35, give: function (s) { s.relics.cores += 12; return '+12 Relic Cores'; }, txt: function () { return '+12 Relic Cores'; } },
    { id: 'core50', icon: '◈', name: 'Relic Core Vault', cost: 125, give: function (s) { s.relics.cores += 50; return '+50 Relic Cores'; }, txt: function () { return '+50 Relic Cores'; } },
    { id: 'gem500', icon: '◆', name: 'Gem Trove', cost: 30, give: function (s) { s.gems += 500; return '+500 ◆'; }, txt: function () { return '+500 ◆ Gems'; } },
    { id: 'gem2500', icon: '◆', name: 'Grand Gem Trove', cost: 130, give: function (s) { s.gems += 2500; return '+2,500 ◆'; }, txt: function () { return '+2,500 ◆ Gems'; } },
    { id: 'ess150', icon: '❀', name: 'Prismatic Essence Pack', cost: 20, give: function (s) { C.ATTR.forEach(function (k) { s.mats[k] = (s.mats[k] || 0) + 150; }); return '+150 of all 5 Essences'; }, txt: function () { return '+150 of all 5 Essences'; } },
    { id: 'setchest', icon: '🎁', name: 'Mythic Set Gear Chest', cost: 80, check: function () { return C.bagCount() >= C.GEAR_CAP ? 'Your bag is full (' + C.GEAR_CAP + '). Salvage something first.' : null; },
      give: function () { var g = C.makeSanctumGear(Math.random() < 0.5 ? 'seraphic' : 'astral'); C.addGear(g, { manual: true }); return g.name + ' (' + D.SETS[g.set].name + ')'; }, txt: function () { return 'Guaranteed Mythic Set piece: Seraphic Aegis or Eclipse Sovereign'; } },
    { id: 'tome', icon: '📘', name: 'Paragon XP Tome', cost: 30, give: function (s) { var x = tomeXp(s), up = C.paraAdd ? C.paraAdd(x) : 0; return '+' + fmt(x) + ' Paragon XP' + (up ? ' · +' + up + ' level' + (up === 1 ? '' : 's') : ''); }, txt: function (s) { return '+' + fmt(tomeXp(s)) + ' Paragon XP (1.5× your current level, scales with Paragon)'; } }
  ];
  function tomeXp(s) { return C.paraNeed ? Math.round(1.5 * C.paraNeed(s.para.lvl || 0)) : 600; }
  var shopCat = 'caps', shopQty = '1', msOpen = false, msFilter = 'all';
  function shopLvl(s, k) { var v = s.sup && typeof s.sup === 'object' ? +s.sup[k] : 0; return v > 0 ? Math.floor(v) : 0; }
  function shopCost(u, l) { return Math.round(u.base * Math.pow(u.g, l)); }
  // how many levels the chosen quantity buys and their exact total cost
  function shopPlan(u, l, qty, souls) {
    var k = 0, cost = 0, want = qty === 'max' ? Infinity : +qty;
    while (k < want && l + k < u.max) { var c = shopCost(u, l + k); if (qty === 'max' && cost + c > souls) break; cost += c; k++; }
    return { k: k, cost: cost };
  }
  function inheritKeep(l) { return Math.min(1, 0.15 * Math.min(10, l)); }
  function inheritGold(l, r) { return l > 0 ? Math.round(1500 * l * Math.pow(1.25, Math.max(0, r - 1))) : 0; }
  function multStr(v) { return '×' + (v >= 1000 ? fmt(v) : v >= 100 ? v.toFixed(0) : v.toFixed(2)); }
  var MILESTONES = C.MILESTONES; // v4.2.0: defined once in game.js
  function startAfterRebirth(r, s) { return C.startAfterRebirth(r, s); }
  function doRebirth(s, sg) {
    s.souls += sg; s.totalSouls = Math.max(s.totalSouls || 0, s.souls - sg) + sg;
    s.peakFloor = C.peakFloorOf(s); s.rebirths++;
    var st = startAfterRebirth(s.rebirths, s);
    s.highest = st.highest; s.floor = st.floor; s.abyssBest = 0; s.abyssSel = 1;
    var il = Math.min(10, shopLvl(s, 'inherit')), keep = inheritKeep(il);
    for (var k in s.upg) s.upg[k] = keep > 0 ? Math.floor((s.upg[k] || 0) * keep) : 0;
    s.gold = inheritGold(il, s.rebirths);
    if (s.autoRun) s.autoRun = null;
  }
  function milestonesHtml(rb) {
    var unlocked = MILESTONES.filter(function (m) { return rb >= m.r; }), next = MILESTONES.filter(function (m) { return rb < m.r; })[0], prev = unlocked[unlocked.length - 1];
    var p0 = prev ? prev.r : 0, prog = next ? (rb - p0) / Math.max(1, next.r - p0) * 100 : 100;
    var list = MILESTONES.filter(function (m) { return msFilter === 'unlocked' ? rb >= m.r : msFilter === 'upcoming' ? rb < m.r : true; });
    return '<details class="rb-ms"' + (msOpen ? ' open' : '') + '><summary>Rebirth Milestones <small>' + unlocked.length + '/' + MILESTONES.length + ' unlocked' + (next ? ' · next: R' + next.r + ' ' + next.name : ' · all unlocked') + '</small>' +
      '<div class="ms-prog"><div class="v4bar"><i style="width:' + Math.max(0, Math.min(100, prog)).toFixed(1) + '%"></i></div><small>' + (next ? 'R' + rb + ' / R' + next.r + ' · ' + (next.r - rb) + ' more Rebirth' + (next.r - rb === 1 ? '' : 's') : 'Omega reached') + '</small></div></summary>' +
      '<div class="chiprow ms-tabs">' + [['all', 'All (' + MILESTONES.length + ')'], ['unlocked', 'Unlocked (' + unlocked.length + ')'], ['upcoming', 'Upcoming (' + (MILESTONES.length - unlocked.length) + ')']].map(function (t) {
        return '<button class="pchip' + (msFilter === t[0] ? ' on' : '') + '" data-msf="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ms-list">' + list.map(function (m) {
        var on = rb >= m.r;
        return '<div class="ms' + (on ? ' on' : m === next ? ' next' : '') + '"><span class="ms-r">' + (on ? '✓' : 'R' + m.r) + '</span><div><b>R' + m.r + ' · ' + m.name + '</b><small>' + m.desc + '</small></div></div>';
      }).join('') + '</div></details>';
  }
  // the Soul Shop renders into any host (Quests → Rebirth panel and Hub → Ascension)
  function renderSoulShop(host, opt) {
    if (!host) return; var s = S(); if (!s.sup || typeof s.sup !== 'object') s.sup = {};
    var html = '<div class="rb-shop' + (opt && opt.from === 'ascend' ? ' asc-shop' : '') + '"><h4>✧ Soul Shop <small class="hint">permanent, survives Rebirth</small></h4>' +
      '<div class="ss-bal"><span>Souls <b>' + fmt(s.souls) + ' ✧</b></span><span>Lifetime <b>' + fmt(C.lifeSouls()) + '</b></span><span>Rebirths <b>' + (s.rebirths | 0) + '</b></span></div>' +
      '<div class="chiprow ss-tabs">' + SHOP_CATS.map(function (c) {
        var aff = c[0] === 'exchange' ? EXCHANGE.some(function (x) { return s.souls >= x.cost; }) : SOUL_SHOP.some(function (u) { return u.cat === c[0] && shopLvl(s, u.key) < u.max && s.souls >= shopCost(u, shopLvl(s, u.key)); });
        return '<button class="pchip' + (shopCat === c[0] ? ' on' : '') + (aff ? ' aff' : '') + '" data-ssc="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>';
    if (shopCat === 'exchange') {
      html += '<p class="ss-note">✧ Spending Souls never lowers your Lifetime Souls passive multiplier.</p>' + EXCHANGE.map(function (x) {
        return '<div class="upg ss-item ss-ex"><span class="uico">' + x.icon + '</span><div><b>' + x.name + '</b><br><small>' + x.txt(s) + '</small></div>' +
          '<button class="small" data-sx="' + x.id + '"' + (s.souls < x.cost ? ' disabled' : '') + '>' + x.cost + ' ✧</button></div>';
      }).join('');
    } else {
      html += '<div class="seg ss-qty">' + [['1', '×1'], ['5', '×5'], ['max', 'Max']].map(function (q) { return '<button data-ssq="' + q[0] + '" class="' + (shopQty === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>' +
        SOUL_SHOP.filter(function (u) { return u.cat === shopCat; }).map(function (u) {
          var l = Math.min(shopLvl(s, u.key), u.max), maxed = l >= u.max, pl = shopPlan(u, l, shopQty, s.souls), one = shopCost(u, l);
          var ok = !maxed && pl.k > 0 && s.souls >= pl.cost, tgt = pl.k > 0 ? l + pl.k : l + 1;
          var lab = maxed ? 'MAX' : pl.k > 0 ? (pl.k > 1 || shopQty !== '1' ? '+' + pl.k + ' · ' : '') + fmt(pl.cost) + ' ✧' : fmt(one) + ' ✧';
          return '<div class="upg ss-item"><span class="uico">' + u.icon + '</span><div><b>' + u.name + '</b> <span class="hint">Lv ' + l + '/' + u.max + '</span><br><small>' + (maxed ? u.fx(l) + ' · MAX' : (l ? u.fx(l) + ' → ' : 'Next: ') + u.fx(Math.min(u.max, tgt))) + '</small></div>' +
            '<button class="small" data-ss="' + u.key + '"' + (ok ? '' : ' disabled') + '>' + lab + '</button></div>';
        }).join('');
    }
    host.innerHTML = html + '</div>';
    function wire(sel, fn) { Array.prototype.forEach.call(host.querySelectorAll(sel), function (n) { n.addEventListener('click', function (e) { C.sfx('click'); fn(n, e); }); }); }
    wire('[data-ssc]', function (n) { shopCat = n.dataset.ssc; C.renderAll(); });
    wire('[data-ssq]', function (n) { shopQty = n.dataset.ssq; C.renderAll(); });
    wire('[data-ss]', function (n) {
      var u = SOUL_SHOP.filter(function (x) { return x.key === n.dataset.ss; })[0]; if (!u) return;
      var l = Math.min(shopLvl(s, u.key), u.max), pl = shopPlan(u, l, shopQty, s.souls);
      if (!pl.k || s.souls < pl.cost) return;
      s.souls -= pl.cost; s.sup[u.key] = l + pl.k; // totalSouls (Lifetime) is never touched
      C.dirty(); C.sfx('coin'); C.save(); C.renderAll(); C.toast(u.name + ' Lv ' + (l + pl.k) + '! −' + fmt(pl.cost) + ' ✧');
    });
    wire('[data-sx]', function (n) {
      var x = EXCHANGE.filter(function (q) { return q.id === n.dataset.sx; })[0]; if (!x || s.souls < x.cost) return;
      var bad = x.check && x.check(); if (bad) return C.toast(bad);
      s.souls -= x.cost; var t = x.give(s); s.stats.soulEx = (s.stats.soulEx || 0) + 1;
      C.dirty(); C.sfx('coin'); C.save(); C.renderAll(); C.toast(x.name + ': ' + t + ' · −' + x.cost + ' ✧');
    });
  }
  C.renderSoulShop = renderSoulShop; C.SOUL_SHOP = SOUL_SHOP; C.SOUL_EXCHANGE = EXCHANGE;
  function renderRebirth() {
    var s = S(), box = $('#rebirthBox'); if (!box) return;
    if (!s.sup || typeof s.sup !== 'object') s.sup = {};
    var sg = soulsGain(), ts = C.lifeSouls(), rb = s.rebirths | 0, can = s.highest >= 25 && sg > 0;
    var sm = C.soulMult(), gm = C.soulGoldMult();
    var nts = ts + sg, nrb = rb + 1, nsm = C.statMultAt(nts, nrb), ngm = C.goldMultAt(nts, nrb);
    var st = startAfterRebirth(nrb, s);
    var html = '<div class="rb-stats">' +
      '<div><small>Souls ✧</small><b>' + fmt(s.souls) + '</b></div>' +
      '<div><small>Lifetime Souls</small><b>' + fmt(ts) + '</b></div>' +
      '<div><small>Rebirths</small><b>' + rb + '</b></div></div>' +
      '<div class="rb-mult">Passive: <b id="rbSm">' + multStr(sm) + ' stats</b> · <b id="rbGm">' + multStr(gm) + ' gold</b></div>' +
      '<p class="hint rb-formula">(1 + 5% × lifetime Souls) × 1.12^rebirths stats · (1 + 8% × lifetime Souls) × 1.20^rebirths gold, × milestones (now ' + multStr(C.msAgg(rb).stat) + ' stats · ' + multStr(C.msAgg(rb).gold) + ' gold). Soul gain ' + multStr(C.soulGainMult()) + '. Spending Souls never lowers this.</p>' +
      (can ? '<p class="rb-next">Next Rebirth: <b>+' + fmt(sg) + ' Souls</b> → passive <b>' + multStr(nsm) + ' stats</b> · <b>' + multStr(ngm) + ' gold</b>' +
        (st.floor > 1 ? ' · restart at Floor ' + st.floor : '') + '</p>'
        : '<p class="rb-next hint">Soul gain grows superlinearly with Abyss depth. Clear all 5 realms to unlock Rebirth.</p>') +
      '<div class="modal-actions"><button id="rebirthBtn" class="big alt"' + (can ? '' : ' disabled') + '>' + (s.highest >= 25 ? 'Ascension Rebirth: +' + fmt(sg) + ' Souls' : 'Clear all 5 realms to unlock') + '</button></div>' +
      '<p class="hint">Rebirth resets gold, gold upgrades, realm and Abyss progress. You keep heroines, levels, stars, bond, gear, gems, Essence, Prestige, the Soul Shop and milestones.</p>';
    html += milestonesHtml(rb) + '<div id="rbShop"></div>';
    box.innerHTML = html;
    var det = box.querySelector('.rb-ms');
    function msScroll() { var l = box.querySelector('.ms-list'), n = l && l.querySelector('.ms.next'); if (l && n && det.open) l.scrollTop = Math.max(0, n.offsetTop - l.clientHeight * 0.55); } // keep the next milestone in view
    if (det) { det.ontoggle = function () { msOpen = det.open; msScroll(); }; msScroll(); }
    Array.prototype.forEach.call(box.querySelectorAll('[data-msf]'), function (n) { n.onclick = function (e) { e.preventDefault(); msFilter = n.dataset.msf; msOpen = true; C.sfx('click'); renderRebirth(); }; });
    renderSoulShop($('#rbShop'));
    if (!$('#rebirthBtn').disabled) $('#rebirthBtn').onclick = function () {
      var keep = inheritKeep(Math.min(10, shopLvl(s, 'inherit')));
      C.showModal('<h2>Ascension Rebirth?</h2><p>Gain <b>' + fmt(sg) + ' Soul Shards</b>. Gold, gold upgrades, realm and Abyss progress reset.</p>' +
        '<p class="hint">Passive after: <b>' + multStr(nsm) + ' stats</b> · <b>' + multStr(ngm) + ' gold</b>.' + (st.floor > 1 ? ' You restart at <b>Floor ' + st.floor + '</b>' + (st.highest >= 25 ? ' with the Abyss unlocked' : '') + '.' : '') +
        (keep > 0 ? ' Inheritance Vault keeps <b>' + Math.round(keep * 100) + '%</b> of gold upgrade levels.' : '') + '</p>' +
        '<div class="modal-actions"><button id="rbGo" class="big alt">Ascend ✧</button><button id="rbNo" class="ghost">Cancel</button></div>');
      $('#rbNo').onclick = C.closeModal;
      $('#rbGo').onclick = function () {
        if (busy()) C.endBattleUI();
        doRebirth(s, sg);
        var newMs = MILESTONES.filter(function (m) { return m.r === s.rebirths; })[0];
        C.dirty(); C.sfx('fanfare', 5); C.save(); C.closeModal(); C.renderAll(); C.toast('Reborn with ' + fmt(s.souls) + ' Souls ✧' + (newMs ? ' · Milestone: ' + newMs.name + '!' : ''));
      };
    };
  }
  C.renderRebirth = renderRebirth;

  function soulsGain() { return C.soulsGainFor(S()); } // v2.4.0: superlinear in Abyss depth, × Soul Harvest & milestones
  function renderQuests() {
    var s = S(); C.ensureQuests();
    $('#questList').innerHTML = s.quests.list.map(function (id) {
      var q = D.QUESTS.filter(function (x) { return x.id === id; })[0], p = Math.min(q.need, s.quests.p[id] || 0), done = p >= q.need, cl = s.quests.claimed[id];
      return '<div class="quest' + (cl ? ' claimed' : done ? ' done' : '') + '"><div><b>' + q.name + '</b><div class="qbar"><i style="width:' + (p / q.need * 100) + '%"></i></div><small>' + fmt(p) + '/' + fmt(q.need) + '</small></div>' +
        '<button class="small" data-q="' + id + '"' + (done && !cl ? '' : ' disabled') + '>' + (cl ? 'Claimed' : '+' + q.gems + ' ◆') + '</button></div>';
    }).join('');
    on('#questList [data-q]', function (n) { var q = D.QUESTS.filter(function (x) { return x.id === n.dataset.q; })[0]; if (s.quests.claimed[q.id]) return; s.quests.claimed[q.id] = 1; s.gems += Math.round(q.gems * C.gemMult()); C.sfx('coin'); C.save(); C.renderAll(); });
    $('#achList').innerHTML = D.ACH.map(function (a) {
      var v = C.achValue(a.stat), done = v >= a.need, cl = s.ach[a.id];
      return '<div class="quest ach' + (cl ? ' claimed' : done ? ' done' : '') + '"><div><b>' + (cl ? '🏆 ' : '') + a.name + '</b><small>' + a.desc + ' · ' + fmt(Math.min(v, a.need)) + '/' + fmt(a.need) + '</small></div>' +
        '<button class="small" data-a="' + a.id + '"' + (done && !cl ? '' : ' disabled') + '>' + (cl ? 'Done' : '+' + a.gems + ' ◆') + '</button></div>';
    }).join('');
    on('#achList [data-a]', function (n) { var a = D.ACH.filter(function (x) { return x.id === n.dataset.a; })[0]; if (s.ach[a.id] || C.achValue(a.stat) < a.need) return; s.ach[a.id] = 1; s.gems += Math.round(a.gems * C.gemMult()); C.sfx('fanfare', 4); C.save(); C.renderAll(); });
    if (window.OSUpg) window.OSUpg.render();
    try { renderRebirth(); } catch (e) { console.warn('rebirth panel', e); }
    var A = AU.opts;
    $('#settingsBox').innerHTML =
      '<label class="set"><span>Sound effects</span><input type="checkbox" id="setSfx"' + (A.sfx ? ' checked' : '') + '></label>' +
      '<label class="set"><span>Music</span><input type="checkbox" id="setBgm"' + (A.bgm ? ' checked' : '') + '></label>' +
      '<label class="set"><span>Volume <b id="volV">' + Math.round(A.vol * 100) + '%</b></span><input type="range" id="setVol" min="0" max="1" step="0.05" value="' + A.vol + '"></label>' +
      '<label class="set"><span>Music volume <b id="bvolV">' + Math.round(A.bgmVol * 100) + '%</b></span><input type="range" id="setBVol" min="0" max="1" step="0.05" value="' + A.bgmVol + '"></label>' +
      '<label class="set"><span>Vibration on matches</span><input type="checkbox" id="setHap"' + (s.opts.haptics !== false ? ' checked' : '') + '></label>' +
      '<label class="set"><span>Skip the title screen</span><input type="checkbox" id="setTitle"' + (window.OSTitle && window.OSTitle.skip ? ' checked' : '') + '></label>' +
      '<label class="set"><span>Auto-repeat cleared floors</span><input type="checkbox" id="setRepeat"' + (s.opts.autoRepeat ? ' checked' : '') + '></label>' +
      '<label class="set"><span>Auto-fire skills during Auto-play</span><input type="checkbox" id="setAutoSk"' + (s.opts.autoSkills ? ' checked' : '') + '></label>' +
      '<label class="set"><span>VFX Quality <small class="hint">(Ultra = maximum cinematic flash)</small></span>' + FX.selectHtml('setVfx') + '</label>' +
      '<label class="set"><span>GPU graphics <small class="hint">(turn off if battles stutter; reloads the game)</small></span><input type="checkbox" id="setGl"' + (window.OSGL && window.OSGL.on ? ' checked' : '') + '></label>' +
      '<label class="set"><span>Skill Cut-Ins <small class="hint">(Full uses Fast during Auto-play)</small></span><select id="setCutin"><option value="full"' + ((s.opts.cutin || 'full') === 'full' ? ' selected' : '') + '>Full</option><option value="fast"' + (s.opts.cutin === 'fast' ? ' selected' : '') + '>Fast</option><option value="off"' + (s.opts.cutin === 'off' ? ' selected' : '') + '>Off</option></select></label>';
    $('#setSfx').onchange = function () { AU.unlock(); AU.set('sfx', this.checked); C.renderTop(); };
    $('#setBgm').onchange = function () { AU.unlock(); AU.set('bgm', this.checked); C.renderTop(); };
    $('#setVol').oninput = function () { AU.set('vol', +this.value); $('#volV').textContent = Math.round(this.value * 100) + '%'; };
    $('#setBVol').oninput = function () { AU.set('bgmVol', +this.value); $('#bvolV').textContent = Math.round(this.value * 100) + '%'; };
    $('#setHap').onchange = function () { s.opts.haptics = this.checked; C.save(); };
    $('#setTitle').onchange = function () { window.OSTitle.skip = this.checked; };
    $('#setRepeat').onchange = function () { s.opts.autoRepeat = this.checked; C.save(); };
    $('#setAutoSk').onchange = function () { s.opts.autoSkills = this.checked; C.save(); };
    $('#setGl').onchange = function () { try { localStorage.setItem('orbSirens.gl', this.checked ? '1' : '0'); } catch (e) { } C.save(); location.reload(); };
    $('#setVfx').onchange = function () { FX.setQuality(this.value); C.toast('VFX quality: ' + this.value); };
    $('#setCutin').onchange = function () { s.opts.cutin = this.value; if (FX.setCutinMode) FX.setCutinMode(this.value); C.save(); C.toast('Skill Cut-Ins: ' + this.value); };
    $('#stats').innerHTML = 'Realm floors ' + s.highest + '/' + (C.MAX_REALM || 30) + ' · Abyss best ' + s.abyssBest + ' · Best combo ' + s.stats.maxCombo + ' · Wins ' + s.stats.wins + '/' + s.stats.battles +
      ' · Bosses ' + s.stats.bosses + ' · Orbs ' + fmt(s.stats.orbs) + ' · Skills ' + s.stats.skills + ' · Summons ' + s.pulls + ' · Evolutions ' + s.stats.evos;
  }
  C.view('quests', renderQuests, function () {
    var s = S();
    if (window.OSUpg) window.OSUpg.tick();
  });
  $('#exportSave').onclick = function () {
    C.save();
    C.showModal('<h2>Export save</h2><p class="hint">Copy this text somewhere safe.</p><textarea readonly>' + btoa(unescape(encodeURIComponent(JSON.stringify(C.S)))) + '</textarea><div class="modal-actions"><button id="xClose" class="ghost">Close</button></div>');
    $('#xClose').onclick = C.closeModal;
  };
  $('#importSave').onclick = function () {
    C.showModal('<h2>Import save</h2><p class="hint">v0.x and v1.0 saves both work.</p><textarea id="impText" placeholder="Paste save text"></textarea><div class="modal-actions"><button id="iGo">Import</button><button id="iClose" class="ghost">Cancel</button></div>');
    $('#iClose').onclick = C.closeModal;
    $('#iGo').onclick = function () {
      try {
        var o = JSON.parse(decodeURIComponent(escape(atob($('#impText').value.trim()))));
        if ((o.v || 1) < 2) { localStorage.removeItem(C.SAVE_KEY); localStorage.setItem(C.OLD_KEY, JSON.stringify(o)); }
        else localStorage.setItem(C.SAVE_KEY, JSON.stringify(o));
        window.__osNoSave = true; location.reload();
      } catch (e) { C.toast('That save text looks broken.'); }
    };
  };
  $('#resetSave').onclick = function () {
    C.showModal('<h2>Reset everything?</h2><p>This wipes your heroines, gold and progress.</p><div class="modal-actions"><button id="rGo" class="danger">Yes, reset</button><button id="rClose" class="ghost">Cancel</button></div>');
    $('#rClose').onclick = C.closeModal;
    $('#rGo').onclick = function () { localStorage.removeItem(C.SAVE_KEY); localStorage.removeItem(C.OLD_KEY); window.__osNoSave = true; location.reload(); };
  };
})();
