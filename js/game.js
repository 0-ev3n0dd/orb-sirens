/* Orb Sirens v0.3 - core game */
(function () {
  'use strict';
  var D = window.OS_DATA, ART = window.OS_ART;
  var E = D.ELEMENTS; // index 0..5
  var COLS = 6, ROWS = 5;
  var SAVE_KEY = 'orbSirens.save.v1';
  var OFFLINE_CAP = 8 * 3600;
  var HERO = {}; D.HEROES.forEach(function (h) { HERO[h.id] = h; });
  var BEATS = { fire: 'wood', wood: 'water', water: 'fire', light: 'dark', dark: 'light' };

  function $(s) { return document.querySelector(s); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(n) {
    n = Math.floor(n);
    if (n < 10000) return String(n);
    var u = ['K', 'M', 'B', 'T', 'Qa', 'Qi'], i = -1;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 100 ? 1 : 0) + u[i];
  }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) s += '★'; return s; }
  function elDot(el) { return '<span class="elb" style="background:' + D.EL[el].color + '"></span>'; }

  // ---------------------------------------------------------------- save
  var S;
  function defaultSave() {
    return {
      v: 1, gold: 0, gems: 250, highest: 0, floor: 1,
      roster: { akane: { lvl: 1, xp: 0, aw: 0 }, shizuku: { lvl: 1, xp: 0, aw: 0 }, midori: { lvl: 1, xp: 0, aw: 0 } },
      team: ['akane', 'shizuku', 'midori', null, null],
      upg: { time: 0, gold: 0, idle: 0, hp: 0 },
      last: Date.now(), pulls: 0,
      stats: { maxCombo: 0, battles: 0, wins: 0, orbs: 0 }
    };
  }
  function load() {
    var d = defaultSave();
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        for (var k in d) if (o[k] === undefined) o[k] = d[k];
        for (var k2 in d.upg) if (o.upg[k2] === undefined) o.upg[k2] = 0;
        for (var k3 in d.stats) if (o.stats[k3] === undefined) o.stats[k3] = 0;
        Object.keys(o.roster).forEach(function (id) { if (!HERO[id]) delete o.roster[id]; });
        o.team = o.team.map(function (id) { return id && o.roster[id] ? id : null; });
        while (o.team.length < 5) o.team.push(null);
        return o;
      }
    } catch (e) { console.warn('save load failed', e); }
    return d;
  }
  function save() {
    S.last = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage full / blocked */ }
  }

  // ---------------------------------------------------------------- formulas
  var MAX_LVL = 99, MAX_AW = 5;
  function xpNeed(l) { return Math.round(30 * Math.pow(l, 1.6)); }
  function trainCost(l) { return Math.round(25 * Math.pow(1.16, l)); }
  function heroStats(id) {
    var d = HERO[id], o = S.roster[id];
    var lm = 1 + 0.1 * (o.lvl - 1), am = 1 + 0.15 * o.aw;
    return {
      hp: Math.round(d.hp * lm * am * (1 + 0.1 * S.upg.hp)),
      atk: Math.round(d.atk * lm * am),
      rcv: Math.round(d.rcv * lm * am)
    };
  }
  function goldMult() { return 1 + 0.25 * S.upg.gold; }
  function idleRate() { return (0.3 + S.highest * 0.3) * (1 + 0.5 * S.upg.idle) * goldMult(); }
  function moveTime() { return 4.5 + 0.3 * S.upg.time; }
  var UPGRADES = [
    { key: 'time', name: 'Steady Hands', desc: function (l) { return 'Orb move time ' + (4.5 + 0.3 * l).toFixed(1) + 's → ' + (4.5 + 0.3 * (l + 1)).toFixed(1) + 's'; }, cost: function (l) { return Math.round(120 * Math.pow(2.2, l)); }, max: 10 },
    { key: 'gold', name: 'Tip Jar', desc: function (l) { return 'All gold +' + (25 * l) + '% → +' + (25 * (l + 1)) + '%'; }, cost: function (l) { return Math.round(150 * Math.pow(2, l)); }, max: 50 },
    { key: 'idle', name: 'Maid Café Franchise', desc: function (l) { return 'Idle gold +' + (50 * l) + '% → +' + (50 * (l + 1)) + '%'; }, cost: function (l) { return Math.round(200 * Math.pow(2.1, l)); }, max: 50 },
    { key: 'hp', name: 'Spa Day', desc: function (l) { return 'Team HP +' + (10 * l) + '% → +' + (10 * (l + 1)) + '%'; }, cost: function (l) { return Math.round(130 * Math.pow(2, l)); }, max: 50 }
  ];
  function elemMult(a, d) {
    if (BEATS[a] === d) return 2;
    if (BEATS[d] === a && a !== 'light' && a !== 'dark') return 0.5;
    return 1;
  }

  // ---------------------------------------------------------------- board
  var canvas = $('#board'), ctx = canvas.getContext('2d');
  var cell = 60, dpr = 1;
  var grid = [], fall = [], clearing = {}; // fall: px offset per cell for skyfall anim
  var dragPath = [];
  var firstPass = 0;
  var held = null, dragging = false, pointer = { x: 0, y: 0 }, moveStart = 0, moved = false;
  var phase = 'idle'; // idle | dragging | resolving | locked
  var flash = {};

  function randOrb() { return rnd(6); }
  function newBoard(types) {
    for (var tries = 0; tries < 200; tries++) {
      for (var r = 0; r < ROWS; r++) {
        grid[r] = []; fall[r] = [];
        for (var c = 0; c < COLS; c++) {
          grid[r][c] = types ? E.indexOf(types[rnd(types.length)]) : randOrb();
          fall[r][c] = 0;
        }
      }
      if (types || findMatches().length === 0) return;
    }
  }
  function findMatches() {
    var m = [], r, c;
    for (r = 0; r < ROWS; r++) { m[r] = []; for (c = 0; c < COLS; c++) m[r][c] = false; }
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS - 2; c++) {
      var t = grid[r][c];
      if (t != null && t === grid[r][c + 1] && t === grid[r][c + 2]) m[r][c] = m[r][c + 1] = m[r][c + 2] = true;
    }
    for (c = 0; c < COLS; c++) for (r = 0; r < ROWS - 2; r++) {
      var t2 = grid[r][c];
      if (t2 != null && t2 === grid[r + 1][c] && t2 === grid[r + 2][c]) m[r][c] = m[r + 1][c] = m[r + 2][c] = true;
    }
    var seen = {}, groups = [];
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      if (!m[r][c] || seen[r + ',' + c]) continue;
      var t3 = grid[r][c], stack = [[r, c]], cells = [];
      seen[r + ',' + c] = 1;
      while (stack.length) {
        var p = stack.pop(); cells.push(p);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nr = p[0] + d[0], nc = p[1] + d[1], k = nr + ',' + nc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && m[nr][nc] && !seen[k] && grid[nr][nc] === t3) { seen[k] = 1; stack.push([nr, nc]); }
        });
      }
      groups.push({ t: t3, cells: cells });
    }
    // clear top-to-bottom like P&D
    groups.sort(function (a, b) { return Math.max.apply(null, b.cells.map(function (x) { return x[0]; })) - Math.max.apply(null, a.cells.map(function (x) { return x[0]; })); });
    return groups;
  }
  function gravity() {
    for (var c = 0; c < COLS; c++) {
      var write = ROWS - 1;
      for (var r = ROWS - 1; r >= 0; r--) {
        if (grid[r][c] != null) {
          if (write !== r) { grid[write][c] = grid[r][c]; grid[r][c] = null; fall[write][c] = (write - r) * cell; }
          write--;
        }
      }
      var missing = write + 1;
      for (var r2 = write; r2 >= 0; r2--) { grid[r2][c] = randOrb(); fall[r2][c] = missing * cell + 4; }
    }
  }
  async function resolveBoard() {
    var combos = [];
    for (var guard = 0; guard < 40; guard++) {
      var groups = findMatches();
      if (guard === 0) firstPass = groups.length;
      if (!groups.length) break;
      for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        combos.push({ t: E[g.t], n: g.cells.length });
        g.cells.forEach(function (p) { clearing[p[0] + ',' + p[1]] = performance.now(); });
        var cx = 0, cy = 0;
        g.cells.forEach(function (p) { cx += p[1]; cy += p[0]; });
        comboPop((cx / g.cells.length + 0.5) * cell, (cy / g.cells.length + 0.5) * cell, combos.length);
        await sleep(190);
        g.cells.forEach(function (p) { grid[p[0]][p[1]] = null; delete clearing[p[0] + ',' + p[1]]; });
        S.stats.orbs += g.cells.length;
      }
      gravity();
      await sleep(330);
    }
    return combos;
  }
  function comboPop(x, y, n) {
    var d = document.createElement('div');
    d.className = 'combo';
    d.style.left = (x / (cell * COLS) * 100) + '%';
    d.style.top = (y / (cell * ROWS) * 100) + '%';
    d.textContent = n + ' Combo';
    $('#comboLayer').appendChild(d);
    setTimeout(function () { d.remove(); }, 950);
  }

  // drawing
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
    }
  }
  function drawOrb(x, y, r, type, alpha) {
    var g = D.EL[E[type]].grad;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    var grd = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    grd.addColorStop(0, g[0]); grd.addColorStop(0.55, g[1]); grd.addColorStop(1, g[2]);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = grd; ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.06); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
    ctx.save(); ctx.scale(r, r);
    ctx.beginPath(); orbPath(type);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    ctx.lineWidth = 0.05; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.45, r * 0.42, r * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
    ctx.restore();
  }
  function resize() {
    var w = $('#boardWrap').clientWidth || 360;
    dpr = window.devicePixelRatio || 1;
    cell = w / COLS;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(cell * ROWS * dpr);
    canvas.style.height = (cell * ROWS) + 'px';
  }
  var lastFrame = performance.now();
  function frame(now) {
    var dt = Math.min(50, now - lastFrame); lastFrame = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#3a2350' : '#4a2c63';
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
    var R = cell * 0.43;
    for (var r2 = 0; r2 < ROWS; r2++) for (var c2 = 0; c2 < COLS; c2++) {
      var t = grid[r2][c2];
      if (fall[r2][c2] > 0) fall[r2][c2] = Math.max(0, fall[r2][c2] - dt * cell * 0.018);
      if (t == null) continue;
      var x = (c2 + 0.5) * cell, y = (r2 + 0.5) * cell - fall[r2][c2];
      var k = r2 + ',' + c2, a = 1, rr = R;
      if (clearing[k]) { var p = clamp((now - clearing[k]) / 180, 0, 1); a = 1 - p; rr = R * (1 + p * 0.3); }
      if (held && dragging && held.r === r2 && held.c === c2) a = 0.35;
      if (flash[k]) { var fp = (now - flash[k]) / 400; if (fp > 1) delete flash[k]; else rr = R * (1 + Math.sin(fp * Math.PI) * 0.25); }
      if (y > -cell) drawOrb(x, y, rr, t, a);
    }
    if (held && dragging) drawOrb(pointer.x, pointer.y, R * 1.12, grid[held.r][held.c], 0.92);
    // move timer
    var mf = $('#movefill');
    if (dragging && moveStart && !(autoDrag && ignoreTimer)) {
      var left = 1 - (now - moveStart) / (moveTime() * 1000);
      mf.style.width = (clamp(left, 0, 1) * 100) + '%';
      if (left <= 0) endDrag();
    } else mf.style.width = '100%';
    requestAnimationFrame(frame);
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
  function onMove(e) {
    if (!dragging) return;
    e.preventDefault();
    var p = evPos(e);
    pointer = { x: clamp(p.x, 0, cell * COLS), y: clamp(p.y, 0, cell * ROWS) };
    var c = clamp(Math.floor(pointer.x / cell), 0, COLS - 1), r = clamp(Math.floor(pointer.y / cell), 0, ROWS - 1);
    // only take a cell once the pointer is near its centre (prevents accidental diagonals)
    var dx = pointer.x - (c + 0.5) * cell, dy = pointer.y - (r + 0.5) * cell;
    if (Math.sqrt(dx * dx + dy * dy) > cell * 0.45) return;
    var guard = 0;
    while ((held.r !== r || held.c !== c) && guard++ < 12) {
      var nr = held.r + Math.sign(r - held.r), nc = held.c + Math.sign(c - held.c);
      var tmp = grid[nr][nc]; grid[nr][nc] = grid[held.r][held.c]; grid[held.r][held.c] = tmp;
      fall[held.r][held.c] = 0;
      held = { r: nr, c: nc }; moved = true;
      dragPath.push([nr, nc]);
      if (!moveStart) moveStart = performance.now();
    }
  }
  function onUp(e) { if (dragging) { if (e) e.preventDefault(); endDrag(); } }
  // --- programmatic drag (used by the pather's Auto button) ---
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
    var a = held.r * COLS + held.c, b = r * COLS + c;
    var tmp = grid[r][c]; grid[r][c] = grid[held.r][held.c]; grid[held.r][held.c] = tmp;
    fall[held.r][held.c] = 0;
    held = { r: r, c: c }; moved = true;
    dragPath.push([r, c]);
    if (!moveStart) moveStart = performance.now();
    pointer = { x: (c + 0.5) * cell, y: (r + 0.5) * cell };
    return true;
  }
  function autoPointer(x, y) { if (autoDrag && dragging) pointer = { x: x * cell, y: y * cell }; }
  function autoRelease() { if (!autoDrag) return; autoDrag = false; endDrag(); }
  function autoAbort() { if (!autoDrag) return; autoDrag = false; dragging = false; held = null; moveStart = 0; if (phase === 'dragging') phase = 'idle'; }

  function endDrag() {
    if (!dragging) return;
    autoDrag = false;
    dragging = false;
    var didMove = moved; held = null; moveStart = 0;
    if (!didMove) { phase = 'idle'; return; }
    phase = 'resolving';
    playTurn().catch(function (err) { console.error(err); phase = 'idle'; });
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  // NOTE: do not end the drag on lostpointercapture: browsers can drop capture spuriously
  // (e.g. a native drag attempt), which would end the move early. pointerup/pointercancel cover release.
  window.addEventListener('pointerup', function () { if (dragging) endDrag(); });
  window.addEventListener('mouseup', function () { if (dragging) endDrag(); });
  window.addEventListener('blur', function () { if (dragging) endDrag(); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------------------------------------------------------------- battle
  var B = null;
  function makeFloor(f) {
    var theme = E[(f - 1) % 5], waves = [];
    var hpBase = 260 * Math.pow(1.21, f - 1), atkBase = 45 * Math.pow(1.17, f - 1);
    for (var w = 0; w < 3; w++) {
      var isBoss = (f % 5 === 0) && w === 2;
      var list = [];
      if (isBoss) {
        list.push(mkEnemy(theme, Math.round(hpBase * 6), Math.round(atkBase * 1.7), 2, true));
      } else {
        var n = 1 + (f > 1 ? rnd(2) : 0) + (f > 6 ? rnd(2) : 0);
        for (var i = 0; i < n; i++) {
          var el = Math.random() < 0.6 ? theme : E[rnd(5)];
          list.push(mkEnemy(el, Math.round(hpBase * (0.85 + Math.random() * 0.3)), Math.round(atkBase * (0.85 + Math.random() * 0.3)), 1 + rnd(3), false));
        }
      }
      waves.push(list);
    }
    return waves;
  }
  function mkEnemy(el, hp, atk, cd, boss) {
    var names = D.ENEMY_NAMES[el];
    return { name: boss ? D.BOSS_NAMES[el] : names[rnd(names.length)], el: el, hp: hp, max: hp, atk: atk, cd: cd, cdMax: cd, boss: boss, seed: rnd(1000) };
  }
  function startBattle() {
    var team = S.team.filter(Boolean);
    if (!team.length) { toast('Add a heroine to your team first!'); return; }
    var f = S.floor;
    B = { id: Date.now() + Math.random(), floor: f, waves: makeFloor(f), wave: 0, target: 0, over: false, gold: 0, xp: 0, turn: 0, team: [] };
    var lead = HERO[S.team[0]] || HERO[team[0]];
    S.team.forEach(function (id, i) {
      if (!id) { B.team.push(null); return; }
      var st = heroStats(id), d = HERO[id];
      B.team.push({ id: id, el: d.el, atk: st.atk * (d.el === lead.el ? 1.5 : 1), hp: st.hp, rcv: st.rcv, cd: Math.ceil(d.skill.cd / 2), slot: i });
    });
    B.max = B.team.reduce(function (s, h) { return s + (h ? h.hp : 0); }, 0);
    B.hp = B.max;
    B.enemies = B.waves[0];
    S.stats.battles++;
    newBoard();
    phase = 'idle';
    $('#boardOverlay').classList.add('hidden');
    $('#retreatBtn').classList.remove('hidden');
    renderBattle();
  }
  function aliveEnemies() { return B.enemies.filter(function (e) { return e.hp > 0; }); }
  function currentTarget() {
    var t = B.enemies[B.target];
    if (t && t.hp > 0) return t;
    for (var i = 0; i < B.enemies.length; i++) if (B.enemies[i].hp > 0) { B.target = i; return B.enemies[i]; }
    return null;
  }
  function enemyEl(e) { return document.querySelector('.enemy[data-i="' + B.enemies.indexOf(e) + '"]'); }
  function floatText(el, text, color, container) {
    container = container || $('#arena');
    var cb = container.getBoundingClientRect();
    var x = cb.width / 2, y = cb.height / 2;
    if (el) { var b = el.getBoundingClientRect(); x = b.left - cb.left + b.width / 2; y = b.top - cb.top + b.height * 0.35; }
    var d = document.createElement('div');
    d.className = 'floater'; d.textContent = text; d.style.color = color || '#fff';
    d.style.left = x + 'px'; d.style.top = y + 'px';
    container.appendChild(d);
    setTimeout(function () { d.remove(); }, 1000);
  }
  function hitEnemy(e, dmg, color) {
    dmg = Math.max(1, Math.round(dmg));
    e.hp = Math.max(0, e.hp - dmg);
    var el = enemyEl(e);
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    floatText(el, fmt(dmg), color);
    if (e.hp <= 0) {
      var g = Math.round(12 * Math.pow(1.17, B.floor - 1) * (e.boss ? 8 : 1) * goldMult());
      var xp = Math.round(15 * Math.pow(1.15, B.floor - 1) * (e.boss ? 5 : 1));
      S.gold += g; B.gold += g; B.xp += xp;
      setTimeout(function () { floatText(el, '+' + fmt(g) + ' ●', '#ffd54a'); }, 250);
    }
    renderEnemies(); renderTop();
  }
  async function playTurn() {
    var combos = await resolveBoard();
    if (!B || B.over) { phase = 'idle'; return; }
    var n = combos.length;
    if (n > S.stats.maxCombo) S.stats.maxCombo = n;
    if (n >= 4) bigCombo(n);
    var mult = 1 + 0.25 * Math.max(0, n - 1);
    // heal
    var heals = combos.filter(function (c) { return c.t === 'heal'; });
    if (heals.length) {
      var rcv = B.team.reduce(function (s, h) { return s + (h ? h.rcv : 0); }, 0);
      var amt = 0; heals.forEach(function (c) { amt += rcv * (1 + 0.25 * (c.n - 3)); });
      amt = Math.round(amt * mult);
      B.hp = Math.min(B.max, B.hp + amt);
      floatText($('#hpbar'), '+' + fmt(amt), '#9dff8a', $('#view-battle'));
      renderHp();
    }
    // attacks
    for (var i = 0; i < B.team.length; i++) {
      var h = B.team[i]; if (!h) continue;
      var mine = combos.filter(function (c) { return c.t === h.el; });
      if (!mine.length) continue;
      var base = 0; mine.forEach(function (c) { base += 1 + 0.25 * (c.n - 3); });
      var t = currentTarget(); if (!t) break;
      var slot = document.querySelector('#teamRow .tslot[data-i="' + i + '"]');
      if (slot) { slot.classList.remove('atk'); void slot.offsetWidth; slot.classList.add('atk'); }
      hitEnemy(t, h.atk * base * mult * elemMult(h.el, t.el), D.EL[h.el].color);
      await sleep(160);
    }
    await endOfTurn();
  }
  async function endOfTurn() {
    B.turn++;
    B.team.forEach(function (h) { if (h && h.cd > 0) h.cd--; });
    if (!aliveEnemies().length) { await sleep(400); await nextWave(); phase = 'idle'; renderTeamRow(); return; }
    for (var i = 0; i < B.enemies.length; i++) {
      var e = B.enemies[i]; if (e.hp <= 0) continue;
      e.cd--;
      if (e.cd <= 0) {
        e.cd = e.cdMax;
        var dmg = e.atk;
        B.hp = Math.max(0, B.hp - dmg);
        var a = $('#arena'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake');
        floatText($('#hpbar'), '-' + fmt(dmg), '#ff6b6b', $('#view-battle'));
        renderHp(); renderEnemies();
        await sleep(300);
        if (B.hp <= 0) { defeat(); return; }
      }
    }
    renderEnemies(); renderTeamRow();
    phase = 'idle';
    save();
  }
  function bigCombo(n) {
    var d = document.createElement('div'); d.className = 'bigcombo';
    d.textContent = n + ' COMBO!' + (n >= 7 ? ' ♡' : '');
    $('#comboLayer').appendChild(d); setTimeout(function () { d.remove(); }, 1250);
  }
  async function nextWave() {
    B.wave++;
    if (B.wave >= B.waves.length) { victory(); return; }
    B.enemies = B.waves[B.wave]; B.target = 0;
    renderBattle();
  }
  function grantXp(total) {
    var ups = [];
    S.team.forEach(function (id) {
      if (!id) return;
      var o = S.roster[id]; if (o.lvl >= MAX_LVL) return;
      o.xp += total;
      var before = o.lvl;
      while (o.lvl < MAX_LVL && o.xp >= xpNeed(o.lvl)) { o.xp -= xpNeed(o.lvl); o.lvl++; }
      if (o.lvl > before) ups.push(HERO[id].name + ' Lv' + o.lvl);
    });
    return ups;
  }
  function victory() {
    B.over = true;
    var f = B.floor, first = f > S.highest, gems = 0;
    if (first) { S.highest = f; gems = f % 5 === 0 ? 50 : 15; S.gems += gems; }
    var clearGold = Math.round(40 * Math.pow(1.17, f - 1) * goldMult());
    S.gold += clearGold; B.gold += clearGold;
    var ups = grantXp(B.xp);
    S.stats.wins++;
    S.floor = Math.min(f + 1, S.highest + 1);
    save(); renderAll();
    showModal('<h2>Floor ' + f + ' cleared! ♡</h2>' +
      '<p>+' + fmt(B.gold) + ' ● gold<br>+' + fmt(B.xp) + ' XP to each heroine' + (gems ? '<br>+' + gems + ' ◆ first-clear gems' : '') + '</p>' +
      (ups.length ? '<p class="hint">Level up! ' + ups.join(', ') + '</p>' : '') +
      '<div class="modal-actions"><button id="mNext" class="big">Next Floor ▶</button><button id="mReplay" class="ghost">Replay ' + f + '</button><button id="mClose" class="ghost">Close</button></div>');
    $('#mNext').onclick = function () { closeModal(); S.floor = Math.min(f + 1, S.highest + 1); startBattle(); };
    $('#mReplay').onclick = function () { closeModal(); S.floor = f; startBattle(); };
    $('#mClose').onclick = function () { closeModal(); endBattleUI(); };
  }
  function defeat() {
    B.over = true;
    var ups = grantXp(Math.round(B.xp / 2));
    phase = 'idle';
    save(); renderAll();
    showModal('<h2>Defeated…</h2><p>Your heroines retreat to the hot springs to recover.<br>Kept ' + fmt(B.gold) + ' ● gold, +' + fmt(Math.round(B.xp / 2)) + ' XP.</p>' +
      (ups.length ? '<p class="hint">Level up! ' + ups.join(', ') + '</p>' : '') +
      '<p class="hint">Tip: train heroines in the Team tab, or try a lower floor.</p>' +
      '<div class="modal-actions"><button id="mRetry" class="big">Retry</button><button id="mClose" class="ghost">Close</button></div>');
    $('#mRetry').onclick = function () { closeModal(); startBattle(); };
    $('#mClose').onclick = function () { closeModal(); endBattleUI(); };
  }
  function endBattleUI() {
    B = null; phase = 'idle';
    $('#retreatBtn').classList.add('hidden');
    renderBattle();
  }
  async function useSkill(i) {
    if (!B || B.over || phase !== 'idle') return;
    var h = B.team[i]; if (!h || h.cd > 0) return;
    var sk = HERO[h.id].skill;
    phase = 'locked';
    h.cd = sk.cd;
    toast(HERO[h.id].name + ': ' + sk.name + '!');
    var now = performance.now(), r, c;
    if (sk.type === 'change') {
      var from = sk.from.map(function (x) { return E.indexOf(x); }), to = E.indexOf(sk.to);
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (from.indexOf(grid[r][c]) >= 0) { grid[r][c] = to; flash[r + ',' + c] = now; }
    } else if (sk.type === 'board') {
      newBoard(sk.types);
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) flash[r + ',' + c] = now;
    } else if (sk.type === 'shuffle') {
      newBoard();
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) fall[r][c] = (ROWS - r) * cell * 0.5;
    } else if (sk.type === 'heal') {
      var amt = Math.round(B.max * sk.pct); B.hp = Math.min(B.max, B.hp + amt);
      floatText($('#hpbar'), '+' + fmt(amt), '#9dff8a', $('#view-battle')); renderHp();
    } else if (sk.type === 'delay') {
      B.enemies.forEach(function (e) { if (e.hp > 0) e.cd += sk.turns; }); renderEnemies();
    } else if (sk.type === 'nuke') {
      var t = currentTarget();
      if (t) hitEnemy(t, h.atk * sk.mult * elemMult(h.el, t.el), D.EL[h.el].color);
      if (!aliveEnemies().length) { await sleep(450); await nextWave(); }
    }
    renderTeamRow();
    await sleep(250);
    if (phase === 'locked') phase = 'idle';
  }

  // ---------------------------------------------------------------- rendering
  function renderTop() {
    $('#gold').textContent = fmt(S.gold);
    $('#gems').textContent = fmt(S.gems);
    $('#rate').textContent = idleRate() < 100 ? idleRate().toFixed(1) : fmt(idleRate());
  }
  function renderEnemies() {
    var box = $('#enemies');
    if (!B) { box.innerHTML = ''; return; }
    var t = currentTarget();
    if (box.children.length !== B.enemies.length || box.dataset.wave !== String(B.wave) + ':' + B.id) {
      box.dataset.wave = String(B.wave) + ':' + B.id;
      box.innerHTML = B.enemies.map(function (e, i) {
        return '<div class="enemy' + (e.boss ? ' boss' : '') + '" data-i="' + i + '">' +
          '<div class="ecd"></div>' + ART.enemy(e) + '<div class="ename"></div><div class="ehp"><div></div></div></div>';
      }).join('');
      Array.prototype.forEach.call(box.children, function (n) {
        n.addEventListener('click', function () { if (B) { B.target = +n.dataset.i; renderEnemies(); } });
      });
    }
    B.enemies.forEach(function (e, i) {
      var n = box.children[i];
      n.classList.toggle('dead', e.hp <= 0);
      n.classList.toggle('target', e === t && aliveEnemies().length > 1);
      n.querySelector('.ename').innerHTML = '<span style="color:' + D.EL[e.el].color + '">●</span> ' + e.name;
      var bar = n.querySelector('.ehp div');
      bar.style.width = (e.hp / e.max * 100) + '%'; bar.style.background = D.EL[e.el].color;
      var cd = n.querySelector('.ecd'); cd.textContent = '⏱' + e.cd; cd.classList.toggle('soon', e.cd <= 1);
    });
  }
  function renderHp() {
    if (!B) { $('#hpfill').style.width = '100%'; $('#hptext').textContent = ''; return; }
    var p = B.hp / B.max;
    $('#hpfill').style.width = (p * 100) + '%';
    $('#hpfill').classList.toggle('low', p < 0.3);
    $('#hptext').textContent = fmt(B.hp) + ' / ' + fmt(B.max);
  }
  function renderTeamRow() {
    var row = $('#teamRow');
    row.innerHTML = S.team.map(function (id, i) {
      if (!id) return '<div class="tslot empty"></div>';
      var d = HERO[id], bh = B && B.team[i], cd = bh ? bh.cd : null;
      var ready = bh && cd === 0 && !B.over;
      return '<div class="tslot' + (ready ? ' ready' : '') + '" data-i="' + i + '" style="border-color:' + (ready ? '' : D.EL[d.el].color) + '">' +
        ART.portrait(d) + elDot(d.el) + (i === 0 ? '<span class="lead">L</span>' : '') +
        '<div class="cd">' + (bh ? (ready ? 'SKILL!' : 'CD ' + cd) : 'Lv' + S.roster[id].lvl) + '</div></div>';
    }).join('');
    Array.prototype.forEach.call(row.querySelectorAll('.tslot[data-i]'), function (n) {
      n.addEventListener('click', function () {
        var i = +n.dataset.i;
        if (B && !B.over) { if (B.team[i] && B.team[i].cd === 0) useSkill(i); else { var sk = HERO[S.team[i]].skill; toast(sk.name + ': ' + sk.desc + ' (CD ' + B.team[i].cd + ')'); } }
        else heroModal(S.team[i]);
      });
    });
  }
  function renderBattle() {
    $('#floorLabel').textContent = 'Floor ' + (B ? B.floor : S.floor) + ((B ? B.floor : S.floor) % 5 === 0 ? ' ★BOSS' : '');
    $('#waveLabel').textContent = B ? 'Wave ' + (B.wave + 1) + '/' + B.waves.length : 'Best: Floor ' + S.highest;
    var inB = B && !B.over;
    $('#prevFloor').disabled = !!inB || S.floor <= 1;
    $('#nextFloor').disabled = !!inB || S.floor >= S.highest + 1;
    if (!B) {
      $('#boardOverlay').classList.remove('hidden');
      $('#ovTitle').textContent = 'Floor ' + S.floor + (S.floor % 5 === 0 ? ' — Boss!' : '');
      $('#ovSub').innerHTML = 'Drag an orb around the board. Match 3+ to attack.<br>Chain combos for bigger hits, ♥ orbs heal.';
      $('#enemies').innerHTML = '';
    }
    renderEnemies(); renderHp(); renderTeamRow();
  }
  function card(id, opts) {
    var d = HERO[id], o = S.roster[id];
    opts = opts || {};
    return '<div class="card r' + d.rarity + (opts.locked ? ' locked' : '') + (o && S.team.indexOf(id) >= 0 && !opts.noTeam ? ' inteam' : '') + '" data-id="' + id + '">' +
      '<div class="pic">' + (opts.locked ? ART.portrait(Object.assign({}, d, { art: null })) : ART.portrait(d)) + '</div>' + elDot(d.el) +
      (opts.tag ? '<div class="tag">' + opts.tag + '</div>' : '') +
      '<div class="info"><b>' + (opts.locked ? '???' : d.name) + '</b><span class="stars">' + stars(d.rarity) + '</span>' +
      (o && !opts.locked ? ' Lv' + o.lvl + (o.aw ? ' ✦' + o.aw : '') : '') + '</div></div>';
  }
  function renderTeam() {
    var lead = HERO[S.team[0]];
    $('#leaderHint').innerHTML = lead ? 'Leader <b>' + lead.name + '</b>: ' + D.EL[lead.el].name + ' heroines deal ×1.5 damage. Tap a heroine to train, swap or set leader.' : 'Pick a leader.';
    $('#teamSlots').innerHTML = S.team.map(function (id, i) {
      if (!id) return '<div class="tslot empty" style="opacity:.5;display:flex;align-items:center;justify-content:center;font-size:22px">+</div>';
      var d = HERO[id];
      return '<div class="tslot" data-id="' + id + '" style="border-color:' + D.EL[d.el].color + '">' + ART.portrait(d) + elDot(d.el) + (i === 0 ? '<span class="lead">L</span>' : '') + '<div class="cd">Lv' + S.roster[id].lvl + '</div></div>';
    }).join('');
    var ids = Object.keys(S.roster).sort(function (a, b) { return HERO[b].rarity - HERO[a].rarity || S.roster[b].lvl - S.roster[a].lvl; });
    $('#rosterCount').textContent = '(' + ids.length + '/' + D.HEROES.length + ')';
    $('#roster').innerHTML = ids.map(function (id) { return card(id); }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#teamSlots [data-id], #roster [data-id]'), function (n) {
      n.addEventListener('click', function () { heroModal(n.dataset.id); });
    });
  }
  function renderDex() {
    $('#dex').innerHTML = D.HEROES.map(function (d) { return card(d.id, { locked: !S.roster[d.id], noTeam: true }); }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#dex [data-id]'), function (n) {
      n.addEventListener('click', function () { if (S.roster[n.dataset.id]) heroModal(n.dataset.id); else toast('Not summoned yet…'); });
    });
    $('#pull1').disabled = S.gems < 50; $('#pull10').disabled = S.gems < 450;
    $('#buyGems').textContent = 'Trade ' + fmt(gemTradeCost()) + ' ● → 10 ◆';
    $('#buyGems').disabled = S.gold < gemTradeCost();
  }
  function gemTradeCost() { return Math.round(500 * Math.pow(1.12, S.highest)); }
  function renderUpgrades() {
    $('#upgrades').innerHTML = UPGRADES.map(function (u) {
      var l = S.upg[u.key], maxed = l >= u.max, cost = u.cost(l);
      return '<div class="upg"><div><b>' + u.name + '</b> <span class="hint">Lv ' + l + '</span><br>' + (maxed ? 'MAX' : u.desc(l)) + '</div>' +
        '<button class="small" data-u="' + u.key + '"' + (maxed || S.gold < cost ? ' disabled' : '') + '>' + (maxed ? 'MAX' : fmt(cost) + ' ●') + '</button></div>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#upgrades [data-u]'), function (b) {
      b.addEventListener('click', function () {
        var u = UPGRADES.filter(function (x) { return x.key === b.dataset.u; })[0], l = S.upg[u.key], cost = u.cost(l);
        if (S.gold >= cost && l < u.max) { S.gold -= cost; S.upg[u.key]++; save(); renderAll(); toast(u.name + ' upgraded!'); }
      });
    });
    $('#stats').innerHTML = 'Highest floor: ' + S.highest + ' · Best combo: ' + S.stats.maxCombo + ' · Battles won: ' + S.stats.wins + '/' + S.stats.battles +
      ' · Orbs cleared: ' + fmt(S.stats.orbs) + ' · Summons: ' + S.pulls;
  }
  var currentView = 'battle';
  function renderAll() {
    renderTop(); renderBattle();
    if (currentView === 'team') renderTeam();
    if (currentView === 'summon') renderDex();
    if (currentView === 'upgrades') renderUpgrades();
  }

  // ---------------------------------------------------------------- hero modal
  function heroModal(id) {
    var d = HERO[id], o = S.roster[id]; if (!o) return;
    var st = heroStats(id), inTeam = S.team.indexOf(id), busy = B && !B.over;
    var cost = trainCost(o.lvl);
    showModal('<div class="hero-detail"><div class="portrait">' + ART.portrait(d) + '</div><div>' +
      '<h2 style="margin:0">' + d.name + '</h2><div class="hint">' + d.title + '</div>' +
      '<div class="stars" style="font-size:14px">' + stars(d.rarity) + (o.aw ? ' <span style="color:#ff8ac4">✦' + o.aw + '</span>' : '') + '</div>' +
      '<div class="statgrid"><span>Element</span><b style="color:' + D.EL[d.el].color + '">' + D.EL[d.el].name + '</b>' +
      '<span>Level</span><b>' + o.lvl + (o.lvl < MAX_LVL ? ' <span class="hint">(' + o.xp + '/' + xpNeed(o.lvl) + ' XP)</span>' : ' MAX') + '</b>' +
      '<span>HP</span><b>' + fmt(st.hp) + '</b><span>ATK</span><b>' + fmt(st.atk) + '</b><span>RCV</span><b>' + fmt(st.rcv) + '</b></div></div></div>' +
      '<div class="skillbox"><b>' + d.skill.name + '</b> <span class="hint">(CD ' + d.skill.cd + ')</span><br>' + d.skill.desc + '</div>' +
      '<div class="bio">' + d.bio + '</div>' +
      (busy ? '<p class="hint">Team changes are locked during a battle.</p>' : '') +
      '<div class="modal-actions">' +
      '<button id="hTrain" class="alt"' + (o.lvl >= MAX_LVL || S.gold < cost ? ' disabled' : '') + '>Train +1 Lv (' + fmt(cost) + ' ●)</button>' +
      (inTeam >= 0 ? (inTeam > 0 ? '<button id="hLead" class="blue"' + (busy ? ' disabled' : '') + '>Make Leader</button>' : '') +
        '<button id="hRemove" class="ghost"' + (busy || S.team.filter(Boolean).length <= 1 ? ' disabled' : '') + '>Remove from team</button>'
        : '<button id="hAdd" class="blue"' + (busy || S.team.filter(Boolean).length >= 5 ? ' disabled' : '') + '>Add to team</button>') +
      '<button id="hClose" class="ghost">Close</button></div>');
    $('#hClose').onclick = closeModal;
    $('#hTrain').onclick = function () {
      var c = trainCost(o.lvl);
      if (S.gold >= c && o.lvl < MAX_LVL) { S.gold -= c; o.lvl++; save(); renderAll(); heroModal(id); }
    };
    if ($('#hLead')) $('#hLead').onclick = function () { var i = S.team.indexOf(id); var t = S.team[0]; S.team[0] = id; S.team[i] = t; save(); renderAll(); heroModal(id); };
    if ($('#hRemove')) $('#hRemove').onclick = function () {
      var i = S.team.indexOf(id); S.team[i] = null;
      S.team = S.team.filter(Boolean); while (S.team.length < 5) S.team.push(null);
      save(); renderAll(); closeModal();
    };
    if ($('#hAdd')) $('#hAdd').onclick = function () { var i = S.team.indexOf(null); if (i >= 0) { S.team[i] = id; save(); renderAll(); closeModal(); } };
  }

  // ---------------------------------------------------------------- summon
  function rollHero() {
    var x = Math.random(), r = x < 0.05 ? 5 : x < 0.30 ? 4 : 3;
    var pool = D.HEROES.filter(function (h) { return h.rarity === r; });
    return pool[rnd(pool.length)];
  }
  function pull(n) {
    var cost = n === 10 ? 450 : 50 * n;
    if (S.gems < cost) { toast('Not enough gems ◆'); return; }
    S.gems -= cost; S.pulls += n;
    var res = [];
    for (var i = 0; i < n; i++) {
      var h = rollHero(), tag;
      if (!S.roster[h.id]) { S.roster[h.id] = { lvl: 1, xp: 0, aw: 0 }; tag = 'NEW!'; var e = S.team.indexOf(null); if (e >= 0 && !(B && !B.over)) S.team[e] = h.id; }
      else if (S.roster[h.id].aw < MAX_AW) { S.roster[h.id].aw++; tag = 'AWAKEN ✦' + S.roster[h.id].aw; }
      else { var g = 300 * h.rarity * h.rarity; S.gold += g; tag = '+' + fmt(g) + '●'; }
      res.push({ id: h.id, tag: tag });
    }
    save(); renderAll();
    showModal('<h2>Summon results</h2><div class="pull-grid">' + res.map(function (x, i) {
      return card(x.id, { tag: x.tag, noTeam: true }).replace('class="card', 'style="animation-delay:' + (i * 0.08) + 's" class="card');
    }).join('') + '</div><div class="modal-actions">' +
      '<button id="sAgain"' + (S.gems < cost ? ' disabled' : '') + '>Again ×' + n + ' (◆' + cost + ')</button><button id="sClose" class="ghost">Close</button></div>');
    $('#sClose').onclick = closeModal;
    $('#sAgain').onclick = function () { closeModal(); pull(n); };
  }

  // ---------------------------------------------------------------- modal / toast
  function showModal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
  function closeModal() { $('#modal').classList.add('hidden'); }
  var toastT;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 1800); }

  // ---------------------------------------------------------------- wiring
  function switchView(v) {
    currentView = v;
    ['battle', 'team', 'summon', 'upgrades'].forEach(function (x) { $('#view-' + x).classList.toggle('hidden', x !== v); });
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.classList.toggle('active', b.dataset.view === v); });
    if (v === 'battle') resize();
    renderAll();
  }
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.addEventListener('click', function () { switchView(b.dataset.view); }); });
  $('#startBtn').onclick = startBattle;
  $('#prevFloor').onclick = function () { if (S.floor > 1) { S.floor--; renderBattle(); } };
  $('#nextFloor').onclick = function () { if (S.floor < S.highest + 1) { S.floor++; renderBattle(); } };
  $('#retreatBtn').onclick = function () {
    if (!B || phase !== 'idle') return;
    if (B.over) { endBattleUI(); return; }
    B.over = true; save(); endBattleUI(); toast('Retreated. Gold earned is kept.');
  };
  $('#pull1').onclick = function () { pull(1); };
  $('#pull10').onclick = function () { pull(10); };
  $('#buyGems').onclick = function () { var c = gemTradeCost(); if (S.gold >= c) { S.gold -= c; S.gems += 10; save(); renderAll(); } };
  $('#exportSave').onclick = function () {
    save();
    showModal('<h2>Export save</h2><p class="hint">Copy this text somewhere safe.</p><textarea readonly>' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))) + '</textarea><div class="modal-actions"><button id="xClose" class="ghost">Close</button></div>');
    $('#xClose').onclick = closeModal;
  };
  $('#importSave').onclick = function () {
    showModal('<h2>Import save</h2><textarea id="impText" placeholder="Paste save text"></textarea><div class="modal-actions"><button id="iGo">Import</button><button id="iClose" class="ghost">Cancel</button></div>');
    $('#iClose').onclick = closeModal;
    $('#iGo').onclick = function () {
      try { var o = JSON.parse(decodeURIComponent(escape(atob($('#impText').value.trim())))); localStorage.setItem(SAVE_KEY, JSON.stringify(o)); location.reload(); }
      catch (e) { toast('That save text looks broken.'); }
    };
  };
  $('#resetSave').onclick = function () {
    showModal('<h2>Reset everything?</h2><p>This wipes your heroines, gold and progress.</p><div class="modal-actions"><button id="rGo" class="danger">Yes, reset</button><button id="rClose" class="ghost">Cancel</button></div>');
    $('#rClose').onclick = closeModal;
    $('#rGo').onclick = function () { localStorage.removeItem(SAVE_KEY); S = defaultSave(); B = null; closeModal(); save(); endBattleUI(); renderAll(); };
  };
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' && !(B && B.over && document.getElementById('mNext'))) closeModal(); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); else applyOffline(); });
  window.addEventListener('beforeunload', save);

  // idle income
  var lastTick = Date.now();
  setInterval(function () {
    var now = Date.now(), dt = (now - lastTick) / 1000; lastTick = now;
    if (dt > 0 && dt < 5) { S.gold += idleRate() * dt; renderTop(); }
    if (currentView === 'upgrades') { Array.prototype.forEach.call(document.querySelectorAll('#upgrades [data-u]'), function (b) { var u = UPGRADES.filter(function (x) { return x.key === b.dataset.u; })[0]; b.disabled = S.upg[u.key] >= u.max || S.gold < u.cost(S.upg[u.key]); }); }
  }, 1000);
  setInterval(save, 10000);

  function applyOffline() {
    var secs = Math.min(OFFLINE_CAP, (Date.now() - (S.last || Date.now())) / 1000);
    lastTick = Date.now();
    if (secs < 30) return;
    var g = idleRate() * secs;
    S.gold += g; save(); renderAll();
    var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60);
    showModal('<h2>Welcome back ♡</h2><p>While you were away (' + (h ? h + 'h ' : '') + m + 'm), your heroines worked the maid café and earned <b style="color:#ffd54a">' + fmt(g) + ' ● gold</b>.</p><p class="hint">Offline earnings cap at 8 hours.</p><div class="modal-actions"><button id="oClose">Nice!</button></div>');
    $('#oClose').onclick = closeModal;
  }

  // boot
  S = load();
  newBoard();
  resize();
  renderAll();
  applyOffline();
  save();
  requestAnimationFrame(frame);
  // debug / test hook
  
  // info for the pather: attack per element (leader bonus included), recovery, current target element
  function teamInfo() {
    var atk = { fire: 0, water: 0, wood: 0, light: 0, dark: 0 }, rcv = 0, target = null;
    if (B && !B.over) {
      B.team.forEach(function (h) { if (h) { atk[h.el] += h.atk; rcv += h.rcv; } });
      var t = currentTarget(); target = t ? t.el : null;
    } else {
      var lead = HERO[S.team[0]];
      S.team.forEach(function (id) { if (!id) return; var st = heroStats(id), d = HERO[id]; atk[d.el] += st.atk * (lead && d.el === lead.el ? 1.5 : 1); rcv += st.rcv; });
    }
    return { atk: atk, rcv: rcv, target: target };
  }
  window.OrbSirens = { get state() { return S; }, get battle() { return B; }, get grid() { return grid; }, get phase() { return phase; }, rows: ROWS, cols: COLS, get dragPath() { return dragPath; }, get firstPass() { return firstPass; }, autoBegin: autoBegin, autoStep: autoStep, autoPointer: autoPointer, autoRelease: autoRelease, autoAbort: autoAbort,
    get autoDriving() { return autoDrag; }, setIgnoreTimer: function (v) { ignoreTimer = !!v; }, moveTime: moveTime, teamInfo: teamInfo, findMatches: findMatches, save: save, startBattle: startBattle, useSkill: useSkill };
})();
