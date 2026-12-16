/* Orb Sirens v0.4 - pather SVG layer.
   Independent of pather.js: draws the suggested path as SVG in its own top layer inside the board,
   and re-asserts it on a timer, so nothing that clears the canvas overlay can hide it mid-drag. */
(function () {
  'use strict';
  var G = window.OrbSirens, API = G.pather, P = API.settings;
  var wrap = document.getElementById('boardWrap'), board = document.getElementById('board');
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.id = 'pathSvg';
  svg.setAttribute('aria-hidden', 'true');
  wrap.appendChild(svg);

  function el(name, attrs) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { n = Math.floor(n); if (n < 10000) return String(n); var u = ['K', 'M', 'B', 'T'], i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; } return n.toFixed(n < 100 ? 1 : 0) + u[i]; }
  function hexToHsl(hex) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s * 100, l * 100];
  }
  function jit(i) { return [0, 1, -1, 0.5, -0.5][i % 5]; }
  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }

  // progress of the player's own drag along the path (same logic as pather.js)
  function traceInfo(r) {
    if (G.phase !== 'dragging' || !P.traceProgress) return null;
    var tr = G.dragPath || []; if (!tr.length) return null;
    var path = [r.start].concat(r.moves), idx = 0, dev = false, i, j;
    if (!same(tr[0], path[0])) dev = true;
    else for (i = 1; i < tr.length; i++) {
      var c = tr[i];
      if (!dev) {
        if (idx + 1 < path.length && same(c, path[idx + 1])) idx++;
        else if (idx > 0 && same(c, path[idx - 1])) idx--;
        else if (!same(c, path[idx])) dev = true;
      } else {
        for (j = idx + 1; j < path.length; j++) if (same(c, path[j])) { idx = j; dev = false; break; }
        if (dev) for (j = 0; j <= idx; j++) if (same(c, path[j])) { idx = j; dev = false; break; }
      }
    }
    return { idx: idx, dev: dev, here: tr[tr.length - 1], steps: tr.length - 1 };
  }

  function build(r, cell, W, H) {
    var cells = [r.start].concat(r.moves), n = cells.length - 1, hsl = hexToHsl(P.color || '#00e5ff');
    var pts = cells.map(function (p, i) {
      var j = i === 0 || i === cells.length - 1 ? 0 : jit(i) * cell * 0.07;
      return { x: (p[1] + 0.5) * cell + j, y: (p[0] + 0.5) * cell - j, cx: (p[1] + 0.5) * cell, cy: (p[0] + 0.5) * cell };
    });
    var trace = traceInfo(r);
    var rp = (typeof API.replayP === 'number' && G.phase === 'idle') ? API.replayP : null;
    var upto = rp == null ? n : rp * n;
    var base = P.opacity == null ? 0.85 : P.opacity, lw = Math.max(3, cell * 0.13);
    function col(t, a) { return 'hsla(' + ((hsl[0] + 140 * t) % 360).toFixed(0) + ',' + Math.max(60, hsl[1]).toFixed(0) + '%,' + Math.min(62, Math.max(48, hsl[2])).toFixed(0) + '%,' + a + ')'; }
    var s = '<defs><filter id="psGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="' + (cell * 0.05).toFixed(2) + '"/></filter></defs>';
    s += '<g stroke-linecap="round" stroke-linejoin="round" fill="none">';
    for (var i = 1; i <= n; i++) {
      var a = pts[i - 1], b = pts[i], t = i / n;
      var traced = trace && !trace.dev && i <= trace.idx, next = trace && !trace.dev && i === trace.idx + 1;
      var alpha = traced ? base * 0.4 : base;
      if (rp != null) {
        var seg = Math.max(0, Math.min(1, upto - (i - 1)));
        s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="rgba(0,0,0,' + (0.3 * base) + ')" stroke-width="' + (lw + 3) + '"/>';
        s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + col(t, base * 0.28) + '" stroke-width="' + lw + '"/>';
        if (seg > 0) s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + (a.x + (b.x - a.x) * seg) + '" y2="' + (a.y + (b.y - a.y) * seg) + '" stroke="' + col(t, base) + '" stroke-width="' + lw + '"/>';
        continue;
      }
      s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="rgba(0,0,0,' + (0.55 * base) + ')" stroke-width="' + (lw + 3) + '"/>';
      s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + col(t, alpha) + '" stroke-width="' + lw + '"/>';
      if (next) s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="rgba(255,255,255,' + Math.min(1, base + 0.1) + ')" stroke-width="' + (lw * 0.45) + '"/>';
    }
    s += '</g><g stroke="rgba(0,0,0,' + (0.6 * base) + ')" stroke-width="1.2">';
    for (var k = 1; k <= n; k++) {
      var p = pts[k - 1], q = pts[k], ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      var mx = p.x + (q.x - p.x) * 0.62, my = p.y + (q.y - p.y) * 0.62, sz = cell * 0.13;
      s += '<path transform="translate(' + mx + ' ' + my + ') rotate(' + ang + ')" d="M' + sz + ' 0 L' + (-sz * 0.8) + ' ' + (-sz * 0.9) + ' L' + (-sz * 0.8) + ' ' + (sz * 0.9) + ' Z" fill="rgba(255,255,255,' + base + ')"/>';
    }
    s += '</g>';
    var fs = Math.round(cell * 0.2);
    if (P.numbers) {
      s += '<g font-family="sans-serif" font-weight="bold" font-size="' + fs + '" text-anchor="middle" dominant-baseline="central">';
      for (var m = 1; m < n; m++) {
        var c = pts[m];
        s += '<circle cx="' + c.x + '" cy="' + c.y + '" r="' + (cell * 0.13) + '" fill="rgba(20,10,40,' + (0.85 * base) + ')" stroke="' + col(m / n, base) + '" stroke-width="1.5"/>';
        s += '<text x="' + c.x + '" y="' + c.y + '" fill="#fff">' + m + '</text>';
      }
      s += '</g>';
    }
    // start / end markers
    var s0 = pts[0], e0 = pts[n], fs2 = Math.round(cell * 0.16);
    s += '<g font-family="sans-serif" font-weight="bold" font-size="' + fs2 + '" text-anchor="middle" dominant-baseline="central">';
    s += '<circle cx="' + s0.cx + '" cy="' + s0.cy + '" r="' + (cell * 0.4) + '" fill="none" stroke="rgba(80,255,120,' + base + ')" stroke-width="' + Math.max(3, cell * 0.07) + '" stroke-dasharray="' + (cell * 0.12) + ' ' + (cell * 0.08) + '"/>';
    s += '<circle cx="' + (s0.cx - cell * 0.28) + '" cy="' + (s0.cy - cell * 0.28) + '" r="' + (cell * 0.12) + '" fill="rgba(30,140,60,' + base + ')"/><text x="' + (s0.cx - cell * 0.28) + '" y="' + (s0.cy - cell * 0.28) + '" fill="#fff">S</text>';
    s += '<circle cx="' + e0.cx + '" cy="' + e0.cy + '" r="' + (cell * 0.36) + '" fill="none" stroke="rgba(255,80,110,' + base + ')" stroke-width="' + Math.max(3, cell * 0.07) + '"/>';
    s += '<circle cx="' + (e0.cx + cell * 0.28) + '" cy="' + (e0.cy - cell * 0.28) + '" r="' + (cell * 0.12) + '" fill="rgba(200,30,70,' + base + ')"/><text x="' + (e0.cx + cell * 0.28) + '" y="' + (e0.cy - cell * 0.28) + '" fill="#fff">E</text>';
    s += '</g>';
    if (rp != null && n > 0) {
      var si = Math.min(n - 1, Math.floor(upto)), f = upto - si, A = pts[si], B2 = pts[Math.min(n, si + 1)];
      var EE = window.OS_DATA.ELEMENTS, gcol = window.OS_DATA.EL[EE[r.startType]].color;
      s += '<circle cx="' + (A.x + (B2.x - A.x) * f) + '" cy="' + (A.y + (B2.y - A.y) * f) + '" r="' + (cell * 0.36) + '" fill="' + gcol + '" fill-opacity="0.9" stroke="#fff" stroke-width="3"/>';
    }
    // player position / deviation
    if (trace && (trace.steps > 0 || trace.dev)) {
      var hx = (trace.here[1] + 0.5) * cell, hy = (trace.here[0] + 0.5) * cell;
      if (trace.dev) {
        s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + (cell * 0.45) + '" fill="none" stroke="rgba(255,140,40,0.95)" stroke-width="' + Math.max(3, cell * 0.07) + '"/>';
        var bx = hx + cell * 0.3, by = hy + cell * 0.3, br = cell * 0.15, o = br * 0.45;
        s += '<circle cx="' + bx + '" cy="' + by + '" r="' + br + '" fill="rgba(230,90,10,0.95)"/>';
        s += '<path d="M' + (bx - o) + ' ' + (by - o) + ' L' + (bx + o) + ' ' + (by + o) + ' M' + (bx + o) + ' ' + (by - o) + ' L' + (bx - o) + ' ' + (by + o) + '" stroke="#fff" stroke-width="' + Math.max(2, cell * 0.045) + '"/>';
      } else {
        s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + (cell * 0.46) + '" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="' + Math.max(3, cell * 0.08) + '"/>';
      }
    }
    // result pill
    if (P.showResult) {
      var txt = r.combos + ' combo' + (r.combos === 1 ? '' : 's') + (r.chain >= 2 ? '  ·  Chain ×' + r.chain : '') + (r.dmg ? '  ·  ~' + fmt(r.dmg) + ' dmg' : '') + '  ·  ' + r.len + ' moves';
      if (trace) txt = (trace.dev ? 'Off path · ' : 'Step ' + trace.idx + '/' + n + ' · ') + txt;
      var tw = txt.length * fs * 0.56 + cell * 0.4, th = cell * 0.36, px = W / 2 - tw / 2, py = H - th - 4;
      s += '<rect x="' + px + '" y="' + py + '" width="' + tw + '" height="' + th + '" rx="' + (th / 2) + '" fill="rgba(10,0,25,0.8)"/>';
      s += '<text x="' + (W / 2) + '" y="' + (py + th / 2) + '" font-family="sans-serif" font-weight="bold" font-size="' + fs + '" text-anchor="middle" dominant-baseline="central" fill="#fff">' + esc(txt) + '</text>';
    }
    return s;
  }

  var lastKey = null;
  function sync() {
    var b = G.battle, r = API.result;
    var show = !!b && !b.over && !!r && P.enabled;
    if (show && G.phase === 'dragging' && P.hideWhileDrag) show = false;
    if (!show) {
      if (lastKey !== 'hidden') { svg.innerHTML = ''; lastKey = 'hidden'; }
      svg.style.display = 'none';
      return;
    }
    svg.style.display = 'block';
    var W = board.clientWidth, H = board.clientHeight;
    if (!W || !H) return;
    var cell = W / G.cols;
    var tr = G.phase === 'dragging' ? (G.dragPath || []).map(function (p) { return p.join(','); }).join(';') : '';
    var rp = (typeof API.replayP === 'number') ? API.replayP : null;
    var key = [r.sig, r.len, r.combos, W, H, P.color, P.opacity, P.numbers, P.showResult, P.traceProgress, G.phase, tr, rp == null ? '' : rp.toFixed(3)].join('|');
    if (key === lastKey && svg.childNodes.length) return;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = build(r, cell, W, H);
    lastKey = key;
  }
  setInterval(function () { try { sync(); } catch (e) { window.__osErrors = window.__osErrors || []; if (window.__osErrors.length < 20) window.__osErrors.push('svg: ' + e.message); } }, 40);
  sync();

  // never let the browser start a native drag (canvas/image drag ghost) that would cancel the pointer
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  API.svg = svg;
})();
