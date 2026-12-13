/* Orb Sirens - combo pather core.
   Pure functions, no DOM. Loaded by js/pather-worker.js (Web Worker) and by the page (fallback).
   Board = flat Int8Array/array of 30 orb types, index = row*6+col.
   Types: 0 fire, 1 water, 2 wood, 3 light, 4 dark, 5 heal, 6 jammer, 7 poison. -1 = empty.
   Match/cascade rules mirror js/game.js: horizontal/vertical runs of 3+, connected same-type matched
   cells form one combo, all groups in a pass clear together, orbs fall, repeat (no skyfall). */
(function (root) {
  'use strict';
  var ROWS = 5, COLS = 6, N = 30;
  var now = (typeof performance !== 'undefined' && performance.now) ? function () { return performance.now(); } : function () { return Date.now(); };

  // element multiplier table [attacker][defender], fire0 water1 wood2 light3 dark4
  var MULT = [];
  (function () {
    var beats = { 0: 2, 2: 1, 1: 0, 3: 4, 4: 3 };
    for (var a = 0; a < 5; a++) { MULT[a] = []; for (var d = 0; d < 5; d++) { var m = 1; if (beats[a] === d) m = 2; else if (beats[d] === a && a < 3) m = 0.5; MULT[a][d] = m; } }
  })();

  // zobrist hashing for duplicate-state pruning
  var Z = [], ZP = [];
  (function () {
    var s = 123456789;
    function rnd() { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s; }
    for (var i = 0; i < N * 8; i++) Z[i] = rnd();
    for (var j = 0; j < N; j++) ZP[j] = rnd();
  })();

  var w = new Int8Array(N), mk = new Uint8Array(N), seen = new Uint8Array(N), stack = new Int8Array(N), rc = new Int8Array(ROWS), cl = new Int8Array(N);

  // ---- match-shape patterns (shared with js/game.js) ----
  var PATS = ['line4', 'line5', 'line6', 'cross', 'lshape', 'tshape', 'box3x3', 'blob'];
  var PMULT = { line4: 1.5, line5: 1.75, line6: 2.25, cross: 2.5, lshape: 2, tshape: 2, box3x3: 3, blob: 2 };
  function bits3(list) { var m = 0; for (var i = 0; i < list.length; i++) m |= 1 << list[i]; return m; }
  var ROWB = [bits3([0, 1, 2]), bits3([3, 4, 5]), bits3([6, 7, 8])], COLB = [bits3([0, 3, 6]), bits3([1, 4, 7]), bits3([2, 5, 8])];
  var CROSS = bits3([1, 3, 4, 5, 7]);
  var LMASK = [ROWB[0] | COLB[0], ROWB[0] | COLB[2], ROWB[2] | COLB[0], ROWB[2] | COLB[2]];
  var TMASK = [ROWB[0] | COLB[1], ROWB[2] | COLB[1], COLB[0] | ROWB[1], COLB[2] | ROWB[1]];
  // idx: flat cell indices (row*6+col), n: count. Returns pattern id or null. Bigger/special shapes win.
  function shapeIdx(idx, n) {
    if (n < 4) return null;
    var r0 = 99, r1 = -1, c0 = 99, c1 = -1, i, r, c;
    for (i = 0; i < n; i++) { r = (idx[i] / COLS) | 0; c = idx[i] - r * COLS; if (r < r0) r0 = r; if (r > r1) r1 = r; if (c < c0) c0 = c; if (c > c1) c1 = c; }
    var h = r1 - r0 + 1, wd = c1 - c0 + 1;
    if (n === 9 && h === 3 && wd === 3) return 'box3x3';
    if (n >= 7) return 'blob';
    if (h === 1 && wd === n) return n === 4 ? 'line4' : n === 5 ? 'line5' : n === 6 ? 'line6' : null;
    if (wd === 1 && h === n) return n === 4 ? 'line4' : n === 5 ? 'line5' : null;
    if (n === 5 && h === 3 && wd === 3) {
      var m = 0;
      for (i = 0; i < n; i++) { r = (idx[i] / COLS) | 0; c = idx[i] - r * COLS; m |= 1 << ((r - r0) * 3 + (c - c0)); }
      if (m === CROSS) return 'cross';
      for (i = 0; i < 4; i++) { if (m === LMASK[i]) return 'lshape'; if (m === TMASK[i]) return 'tshape'; }
    }
    return null;
  }
  // cells: [[r,c],...]
  function shape(cells) { var idx = cells.map(function (p) { return p[0] * COLS + p[1]; }); return shapeIdx(idx, idx.length); }

  // Simulate releasing the board as-is. Fills res: combos, orbs[6], base[6], big, rows.
  function evaluate(g, cascade, res, seq) {
    var i, j, t, r, c, k, n, sp, pass, pat;
    for (i = 0; i < N; i++) w[i] = g[i];
    res.combos = 0; res.big = 0; res.rows = 0; res.specials = 0;
    for (t = 0; t < 8; t++) { res.orbs[t] = 0; res.base[t] = 0; res.base4[t] = 0; res.rowsT[t] = 0; res.cross[t] = 0; res.vdp[t] = 0; res.pc[t] = 0; }
    for (pass = 0; pass < 40; pass++) {
      var any = false;
      for (i = 0; i < N; i++) mk[i] = 0;
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS - 2; c++) {
        i = r * COLS + c; t = w[i];
        if (t >= 0 && w[i + 1] === t && w[i + 2] === t) { mk[i] = mk[i + 1] = mk[i + 2] = 1; any = true; }
      }
      for (c = 0; c < COLS; c++) for (r = 0; r < ROWS - 2; r++) {
        i = r * COLS + c; t = w[i];
        if (t >= 0 && w[i + COLS] === t && w[i + 2 * COLS] === t) { mk[i] = mk[i + COLS] = mk[i + 2 * COLS] = 1; any = true; }
      }
      if (!any) break;
      for (i = 0; i < N; i++) seen[i] = 0;
      for (i = 0; i < N; i++) {
        if (!mk[i] || seen[i]) continue;
        t = w[i]; sp = 0; stack[sp++] = i; seen[i] = 1; n = 0;
        for (r = 0; r < ROWS; r++) rc[r] = 0;
        while (sp) {
          j = stack[--sp]; cl[n] = j; n++;
          r = (j / COLS) | 0; c = j - r * COLS; rc[r]++;
          if (c > 0) { k = j - 1; if (mk[k] && !seen[k] && w[k] === t) { seen[k] = 1; stack[sp++] = k; } }
          if (c < COLS - 1) { k = j + 1; if (mk[k] && !seen[k] && w[k] === t) { seen[k] = 1; stack[sp++] = k; } }
          if (r > 0) { k = j - COLS; if (mk[k] && !seen[k] && w[k] === t) { seen[k] = 1; stack[sp++] = k; } }
          if (r < ROWS - 1) { k = j + COLS; if (mk[k] && !seen[k] && w[k] === t) { seen[k] = 1; stack[sp++] = k; } }
        }
        res.combos++; res.orbs[t] += n;
        pat = n >= 4 ? shapeIdx(cl, n) : null;
        var bv = 1 + 0.25 * (n - 3);
        if (pat) {
          res.specials++; res.pc[PATS.indexOf(pat)]++; if (seq) seq.push(pat);
          if (pat === 'cross') res.cross[t]++;
          else if (pat === 'line4') { bv *= 1.5; res.base4[t] += bv; }
          else bv *= PMULT[pat];
          if (pat === 'box3x3') res.vdp[t] = 1;
        }
        res.base[t] += bv;
        if (n >= 4) res.big++;
        for (r = 0; r < ROWS; r++) if (rc[r] === COLS) { res.rows++; res.rowsT[t]++; }
      }
      for (i = 0; i < N; i++) if (mk[i]) w[i] = -1;
      if (!cascade) break;
      for (c = 0; c < COLS; c++) {
        var wr = ROWS - 1;
        for (r = ROWS - 1; r >= 0; r--) {
          t = w[r * COLS + c];
          if (t !== -1) { if (wr !== r) { w[wr * COLS + c] = t; w[r * COLS + c] = -1; } wr--; }
        }
      }
    }
    return res;
  }
  function newRes() { var z = function () { return [0, 0, 0, 0, 0, 0, 0, 0]; }; return { combos: 0, big: 0, rows: 0, specials: 0, orbs: z(), base: z(), base4: z(), rowsT: z(), cross: z(), vdp: z(), pc: z() }; }
  var TAGS = { line4: '⚡4L', line5: '➤5L', line6: '═6R', cross: '✚Cross', lshape: '⌐L', tshape: '⊤T', box3x3: '▦3×3', blob: '✸7+' };
  function patTags(pats, chain) {
    if (!pats || !pats.length) return '';
    var cnt = {}, order = [];
    pats.forEach(function (p) { if (!cnt[p]) { cnt[p] = 0; order.push(p); } cnt[p]++; });
    return order.map(function (p) { return TAGS[p] + (cnt[p] > 1 ? '×' + cnt[p] : ''); }).join(' ') + (chain >= 2 ? ' · Chain ×' + chain : '');
  }
  function chainMult(k) { return k >= 2 ? 1 + 0.2 * (k - 1) : 1; }

  function damageOf(res, cfg) {
    if (!res.combos) return 0;
    var mult = 1 + 0.25 * (res.combos - 1), tot = 0;
    for (var t = 0; t < 5; t++) if (res.base[t] > 0 && cfg.atk[t] > 0) {
      var et = cfg.atk[t] * (res.base[t] + res.base4[t] * (cfg.tpaM[t] - 1)) * (1 + cfg.rowM[t] * res.rowsT[t]) * (cfg.target >= 0 ? MULT[t][cfg.target] : 1) * Math.pow(2.5, res.cross[t]);
      if (cfg.shield && res.combos < cfg.shield && !res.vdp[t]) et *= 0.01;
      tot += et;
    }
    if (cfg.combo && res.combos >= cfg.combo[0]) tot *= cfg.combo[1];
    return tot * mult * chainMult(res.specials);
  }
  function healOf(res, cfg) {
    if (!res.combos) return 0;
    return cfg.rcv * res.base[5] * (1 + 0.25 * (res.combos - 1));
  }
  function scoreOf(res, cfg) {
    var s = cfg.goal === 'damage' ? damageOf(res, cfg) * cfg.wd + res.combos * 5 : res.combos * 100;
    for (var i = 0; i < cfg.prio.length; i++) s += res.orbs[cfg.prio[i]] * 25;
    s += res.orbs[5] * cfg.healW + res.big * cfg.big4W + res.rows * cfg.rowW;
    s -= res.orbs[7] * 60;
    if (cfg.tp === 'auto') s += res.specials * 30 + Math.max(0, res.specials - 1) * 40;
    else if (cfg.tp === 'chain') s += res.specials * 160 + Math.max(0, res.specials - 1) * 260;
    else if (cfg.tpIdx >= 0) s += res.pc[cfg.tpIdx] * 700 + res.specials * 20;
    if (cfg.shield && res.combos >= cfg.shield) s += 400;
    if (cfg.combo && res.combos >= cfg.combo[0]) s += 150;
    return s;
  }
  function pairs(g) {
    var p = 0, r, c, i;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      i = r * COLS + c;
      if (c < COLS - 1 && g[i] === g[i + 1]) p++;
      if (r < ROWS - 1 && g[i] === g[i + COLS]) p++;
    }
    return p;
  }

  var PRESETS = { fast: { beam: 300, budget: 300 }, balanced: { beam: 1500, budget: 700 }, deep: { beam: 6000, budget: 1800 } };

  function buildCfg(o, team) {
    var prio = [];
    if (o.element === 'team') { for (var t = 0; t < 5; t++) if (team.atk[t] > 0) prio.push(t); }
    else if (o.element !== 'none' && o.element != null) { var idx = ['fire', 'water', 'wood', 'light', 'dark'].indexOf(o.element); if (idx >= 0) prio.push(idx); }
    var maxAtk = 1; for (var q = 0; q < 5; q++) if (team.atk[q] > maxAtk) maxAtk = team.atk[q];
    return {
      goal: o.goal, prio: prio, cascade: !!o.cascades,
      healW: o.heal === 'include' ? 20 : o.heal === 'avoid' ? -40 : 0,
      big4W: o.prefer4 ? 40 : 0, rowW: o.preferRows ? 60 : 0,
      atk: team.atk, rcv: team.rcv || 0, target: team.target == null ? -1 : team.target, wd: 100 / maxAtk,
      tpaM: team.tpaM || [1, 1, 1, 1, 1], rowM: team.rowM || [0, 0, 0, 0, 0], shield: team.shield || 0, combo: team.combo || null,
      tp: o.targetPattern || 'auto', tpIdx: PATS.indexOf(o.targetPattern || '')
    };
  }

  // input: { grid:[30], opts:{...}, team:{atk:[5], rcv, target} }
  function solve(inp) {
    var t0 = now(), o = inp.opts, cfg = buildCfg(o, inp.team);
    var pre = PRESETS[o.quality] || PRESETS.balanced;
    var W = o.beam || pre.beam, budget = o.budget || pre.budget, L = Math.max(1, o.maxLen | 0);
    var dr = o.diagonals ? [-1, 1, 0, 0, -1, -1, 1, 1] : [-1, 1, 0, 0], dc = o.diagonals ? [0, 0, -1, 1, -1, 1, -1, 1] : [0, 0, -1, 1];
    var g0 = new Int8Array(N), i;
    for (i = 0; i < N; i++) g0[i] = inp.grid[i];
    var h0 = 0; for (i = 0; i < N; i++) h0 ^= Z[i * 8 + g0[i]];
    var res = newRes(), evals = 0, beam = [], seenKeys = new Set(), best = null, bestSc = -Infinity, step, timedOut = false;
    for (i = 0; i < N; i++) { beam.push({ g: g0, pos: i, prev: -1, parent: null, len: 0, hash: h0 }); seenKeys.add((h0 ^ ZP[i]) >>> 0); }
    for (step = 1; step <= L && !timedOut; step++) {
      var kids = [];
      for (var bi = 0; bi < beam.length; bi++) {
        var node = beam[bi], a = node.pos, ra = (a / COLS) | 0, ca = a - ra * COLS;
        if ((bi & 31) === 0 && now() - t0 > budget) { timedOut = true; break; }
        for (var d = 0; d < dr.length; d++) {
          var nr = ra + dr[d], nc = ca + dc[d];
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
          var b = nr * COLS + nc;
          if (b === node.prev) continue;
          var ta = node.g[a], tb = node.g[b];
          var h = node.hash ^ Z[a * 8 + ta] ^ Z[b * 8 + tb] ^ Z[a * 8 + tb] ^ Z[b * 8 + ta];
          var key = (h ^ ZP[b]) >>> 0;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);
          var g = new Int8Array(node.g); g[a] = tb; g[b] = ta;
          evaluate(g, cfg.cascade, res); evals++;
          var sc = scoreOf(res, cfg), len = node.len + 1;
          var kid = { g: g, pos: b, prev: a, parent: node, len: len, hash: h, rank: sc + pairs(g) * 3 };
          var eff = sc - len * 0.01;
          if (eff > bestSc && res.combos > 0) { bestSc = eff; best = kid; kid.sc = sc; }
          kids.push(kid);
        }
      }
      if (!kids.length) break;
      kids.sort(function (x, y) { return y.rank - x.rank; });
      beam = kids.length > W ? kids.slice(0, W) : kids;
    }
    var out = { ok: false, evals: evals, ms: now() - t0, timedOut: timedOut, beam: W };
    if (!best) return out;
    var chain = [], n = best;
    while (n) { chain.push(n.pos); n = n.parent; }
    chain.reverse();
    var pts = chain.map(function (p) { var r = (p / COLS) | 0; return [r, p - r * COLS]; });
    var seq = []; evaluate(applyPathFlat(g0, chain), cfg.cascade, res, seq);
    out.pats = seq; out.chain = res.specials >= 2 ? res.specials : 0;
    out.ok = true; out.start = pts[0]; out.moves = pts.slice(1); out.len = pts.length - 1;
    out.startType = g0[chain[0]];
    out.combos = res.combos; out.orbs = res.orbs.slice(); out.big = res.big; out.rows = res.rows;
    out.dmg = Math.round(damageOf(res, cfg)); out.heal = Math.round(healOf(res, cfg)); out.score = bestSc;
    return out;
  }

  function applyPathFlat(g, chain) {
    var out = new Int8Array(N); for (var i = 0; i < N; i++) out[i] = g[i];
    for (var s = 1; s < chain.length; s++) { var a = chain[s - 1], b = chain[s], t = out[a]; out[a] = out[b]; out[b] = t; }
    return out;
  }
  // test helper: simulate path (start [r,c], moves [[r,c]...]) on a flat grid
  function simulate(grid, start, moves, cascade) {
    var chain = [start[0] * COLS + start[1]].concat(moves.map(function (m) { return m[0] * COLS + m[1]; }));
    var res = newRes(), seq = []; evaluate(applyPathFlat(grid, chain), cascade, res, seq); res.pats = seq; return res;
  }

  root.OSPather = { solve: solve, simulate: simulate, evaluate: evaluate, newRes: newRes, PRESETS: PRESETS, MULT: MULT, shape: shape, shapeIdx: shapeIdx, PATS: PATS, PMULT: PMULT, chainMult: chainMult, TAGS: TAGS, patTags: patTags };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.OSPather;
})(typeof self !== 'undefined' ? self : this);
