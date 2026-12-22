/* Orb Sirens v1.2 - cinematic VFX engine.
   Layered canvases with additive blending and delta-time particle physics.
   Layers: arena (ambient realm life, behind enemies), board (detonations/trails, BELOW the SVG pather),
   stage (spells/wisps over arena + team, below the board), top (gacha / loot, above modals).
   Every layer is pointer-events:none. */
window.OSFX = (function () {
  'use strict';
  var KEY = 'orbSirens.vfx.v1', QMAP = { ultra: 1, high: 0.6, reduced: 0.25 };
  var quality = 'ultra';
  try { var qv = localStorage.getItem(KEY); if (QMAP[qv]) quality = qv; } catch (e) { }
  var calmMQ = null; try { calmMQ = matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { }
  function Q() { return QMAP[quality]; }
  function N(n) { return Math.max(1, Math.round(n * Q())); }
  var TAU = Math.PI * 2, R = Math.random;
  function rr(a, b) { return a + R() * (b - a); }
  function pick(a) { return a[(R() * a.length) | 0]; }
  function now() { return performance.now(); }
  var PAL = {
    fire: ['#ff4d1a', '#ffb02e', '#fff1a8'], water: ['#2b8cff', '#7fe3ff', '#e8fbff'], wood: ['#2fd14a', '#a6ff6a', '#eaffd0'],
    light: ['#ffd23d', '#fff3a0', '#ffffff'], dark: ['#a24bff', '#ff4dd8', '#e6c8ff'], heal: ['#ff6fb5', '#9dff8a', '#ffffff'],
    jammer: ['#a9b0c0', '#ffffff', '#ffffff'], poison: ['#8a35e6', '#d9a6ff', '#ffffff'], gold: ['#ffd54a', '#fff3a0', '#ffffff']
  };
  function pal(el) { return PAL[el] || [el, '#ffffff', '#ffffff']; }

  // ---------------------------------------------------------------- glow sprites
  var sprites = {};
  function glow(color) {
    if (sprites[color]) return sprites[color];
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, color); g.addColorStop(0.45, color + '88'); g.addColorStop(1, color + '00');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    sprites[color] = c; return c;
  }
  function hex(c) { return /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffffff'; }

  // ---------------------------------------------------------------- layers
  var layers = {};
  function makeLayer(name, host, fixed, z) {
    var cv = document.createElement('canvas'); cv.className = 'fxlayer fx-' + name;
    cv.style.cssText = 'position:' + (fixed ? 'fixed' : 'absolute') + ';left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:' + z;
    if (host && !fixed) host.insertBefore(cv, host.firstChild); else document.body.appendChild(cv);
    var L = { name: name, cv: cv, cx: cv.getContext('2d'), host: host, fixed: fixed, parts: [], ribbon: [], w: 0, h: 0, dpr: 1, ox: 0, oy: 0, dirty: false };
    layers[name] = L; return L;
  }
  function sizeLayer(L) {
    var dpr = Math.min(Q() >= 1 ? 2 : 1.5, window.devicePixelRatio || 1), w, h, ox = 0, oy = 0;
    if (L.fixed) { w = innerWidth; h = innerHeight; }
    else {
      if (!L.host || !L.host.isConnected) return false;
      var b = L.host.getBoundingClientRect(); w = L.host.clientWidth; h = L.host.clientHeight; ox = b.left + L.host.clientLeft; oy = b.top + L.host.clientTop;
      if (!w || !h) { L.w = 0; return false; }
    }
    var W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (W !== L.cv.width || H !== L.cv.height) { L.cv.width = W; L.cv.height = H; }
    L.w = w; L.h = h; L.dpr = dpr; L.ox = ox; L.oy = oy; return true;
  }
  var stage = makeLayer('stage', null, true, 3);
  var top = makeLayer('top', null, true, 45);
  // v2.4.1: battle-only full-screen layer (loot coins, cut-in bursts, enrage flash), hidden off the Battle tab
  var btop = makeLayer('btop', null, true, 45); btop.battle = true; stage.battle = true;
  var boardL = null, arenaL = null;
  function ensureHosted() {
    var bw = document.getElementById('boardWrap'), ar = document.getElementById('arena');
    if (!boardL && bw) boardL = makeLayer('board', bw, false, 2);
    if (!arenaL && ar) arenaL = makeLayer('arena', ar, false, 0);
  }
  function layerOf(n) { ensureHosted(); return n === 'board' ? boardL : n === 'arena' ? arenaL : n === 'top' ? top : n === 'btop' ? btop : stage; }

  // ---------------------------------------------------------------- particles
  // all public emitters take CLIENT coordinates; they are converted to the layer's local space
  function add(L, p) {
    if (!L) return null;
    if (!L.w) sizeLayer(L);
    if (L.parts.length > 1400 * Q() + 200) return null;
    p.x -= L.ox; p.y -= L.oy;
    if (p.x2 != null) { p.x2 -= L.ox; p.y2 -= L.oy; }
    if (p.qx != null) { p.qx -= L.ox; p.qy -= L.oy; }
    p.vx = p.vx || 0; p.vy = p.vy || 0; p.g = p.g || 0; p.drag = p.drag == null ? 1 : p.drag;
    p.max = p.life = p.life || 0.6; p.t = 0; p.rot = p.rot || 0; p.vr = p.vr || 0; p.size = p.size || 4;
    p.c = p.c || '#ffffff';
    L.parts.push(p); kick(); return p;
  }
  function el2pt(el, fy) {
    if (!el) return { x: innerWidth / 2, y: innerHeight / 2, w: 0, h: 0 };
    var b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * (fy == null ? 0.5 : fy), w: b.width, h: b.height };
  }
  function burst(x, y, color, n, o) {
    o = o || {}; n = N(Math.min(n || 16, 90));
    var L = layerOf(o.layer || 'stage'), cols = Array.isArray(color) ? color : [color];
    for (var i = 0; i < n; i++) {
      var a = R() * TAU, sp = (o.speed || 4) * 60 * (0.3 + R());
      add(L, { type: o.star && i % 3 === 0 ? 'star' : (o.spark && i % 2 ? 'spark' : 'glow'), x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0) * 60,
        g: (o.g == null ? 0.12 : o.g) * 3600, drag: 0.94, size: (o.size || 3) * 2.2 * (0.6 + R()), c: hex(cols[i % cols.length]), life: (o.life || 0.7) * (0.6 + R() * 0.6) });
    }
    if (o.ring) ring(x, y, cols[0], o.ring, o.ring * 4, 0.45, 3, o.layer);
  }
  function burstAt(el, color, n, o) { if (!el) return; var p = el2pt(el, 0.45); burst(p.x, p.y, color, n, o); }
  function ring(x, y, c, r0, r1, life, w, layer) { add(layerOf(layer || 'stage'), { type: 'ring', x: x, y: y, r0: r0, r1: r1, life: life || 0.5, size: w || 4, c: hex(c) }); }
  function flash(x, y, c, size, life, layer) { add(layerOf(layer || 'stage'), { type: 'flash', x: x, y: y, size: size, life: life || 0.35, c: hex(c) }); }
  function star(x, y, c, size, life, layer) { add(layerOf(layer || 'stage'), { type: 'star', x: x, y: y, size: size, life: life || 0.5, c: hex(c), rot: rr(0, 0.5) }); }
  function sparks(x, y, cols, n, speed, layer, o) {
    o = o || {}; var L = layerOf(layer || 'stage');
    for (var i = 0, k = N(n); i < k; i++) {
      var a = o.dir != null ? o.dir + rr(-o.spread, o.spread) : R() * TAU, sp = speed * (0.4 + R());
      add(L, { type: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g == null ? 500 : o.g, drag: 0.93, size: o.size || 2.2, c: hex(pick(cols)), life: rr(0.3, o.life || 0.7) });
    }
  }

  // ---------------------------------------------------------------- loop
  var running = false, last = 0, T = 0;
  function kick() { if (!running) { running = true; last = now(); requestAnimationFrame(loop); } }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function update(L, dt) {
    var P = L.parts;
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.t += dt; p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); if (p.onEnd) try { p.onEnd(p); } catch (e) { } continue; }
      if (p.path) { var k = Math.min(1, p.t / p.max), q = p.path(p.ease ? ease(k) : k); p.px = p.x; p.py = p.y; p.x = q.x - L.ox; p.y = q.y - L.oy; if (p.trail) { p.trail.push(p.x, p.y); if (p.trail.length > p.tl * 2) p.trail.splice(0, 2); } if (p.emit) p.emit(p, dt, L); }
      else {
        var dr = Math.pow(p.drag, dt * 60);
        p.vx = p.vx * dr; p.vy = p.vy * dr + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.wob) p.x += Math.sin(T * p.wf + p.ph) * p.wob * dt;
      }
      p.rot += p.vr * dt;
    }
  }
  function draw(L) {
    var cx = L.cx, P = L.parts;
    cx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    cx.clearRect(0, 0, L.w, L.h);
    for (var i = 0; i < P.length; i++) {
      var p = P[i], k = p.t / p.max, a = p.fadeIn ? Math.min(1, p.t / p.fadeIn) * (1 - k) : (p.hold ? (k < p.hold ? 1 : 1 - (k - p.hold) / (1 - p.hold)) : 1 - k);
      a *= p.alpha == null ? 1 : p.alpha;
      if (a <= 0.003) continue;
      cx.globalCompositeOperation = p.src ? 'source-over' : 'lighter';
      cx.globalAlpha = Math.min(1, a);
      var s, sp;
      switch (p.type) {
        case 'glow':
          s = p.size * (p.grow ? 1 + k * p.grow : 1) * (p.pulse ? 0.7 + 0.3 * Math.sin(T * p.pulse + (p.ph || 0)) : 1);
          cx.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2); break;
        case 'spark':
          var sx = p.vx * 0.035, sy = p.vy * 0.035;
          cx.strokeStyle = p.c; cx.lineWidth = p.size; cx.lineCap = 'round';
          cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - sx, p.y - sy); cx.stroke();
          cx.drawImage(glow(p.c), p.x - p.size * 2.5, p.y - p.size * 2.5, p.size * 5, p.size * 5); break;
        case 'ring':
          var rad = p.r0 + (p.r1 - p.r0) * ease(k);
          cx.strokeStyle = p.c; cx.lineWidth = Math.max(0.5, p.size * (1 - k));
          cx.shadowColor = p.c; cx.shadowBlur = Q() >= 1 ? 14 : 0;
          cx.beginPath(); if (p.sy) cx.ellipse(p.x, p.y, rad, rad * p.sy, 0, 0, TAU); else cx.arc(p.x, p.y, rad, 0, TAU); cx.stroke();
          cx.shadowBlur = 0; break;
        case 'flash':
          s = p.size * (0.6 + 0.6 * ease(k)); cx.globalAlpha = Math.min(1, a * a * 1.2);
          cx.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2); break;
        case 'star':
          s = p.size * (p.grow ? 1 + k * p.grow : (0.5 + Math.sin(Math.PI * Math.min(1, k * 1.3)) * 0.7));
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
          var gs = glow(p.c); cx.drawImage(gs, -s * 2, -s * 0.12, s * 4, s * 0.24); cx.drawImage(gs, -s * 0.12, -s * 2, s * 0.24, s * 4);
          cx.drawImage(gs, -s * 0.5, -s * 0.5, s, s); cx.restore(); break;
        case 'shard':
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c; s = p.size;
          cx.beginPath(); cx.moveTo(0, -s); cx.lineTo(s * 0.45, s * 0.6); cx.lineTo(-s * 0.45, s * 0.6); cx.closePath(); cx.fill();
          cx.globalAlpha = a * 0.7; cx.fillStyle = '#ffffff'; cx.beginPath(); cx.moveTo(0, -s); cx.lineTo(s * 0.15, 0); cx.lineTo(-s * 0.2, s * 0.2); cx.fill(); cx.restore(); break;
        case 'leaf':
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, 0.55 + 0.45 * Math.sin(T * 6 + (p.ph || 0)));
          cx.fillStyle = p.c; cx.beginPath(); cx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); cx.fill(); cx.restore(); break;
        case 'heart':
          cx.save(); cx.translate(p.x, p.y); cx.scale(p.size / 10, p.size / 10); cx.fillStyle = p.c;
          cx.beginPath(); cx.moveTo(0, 4); cx.bezierCurveTo(-11, -3, -6, -11, 0, -5); cx.bezierCurveTo(6, -11, 11, -3, 0, 4); cx.fill(); cx.restore();
          cx.drawImage(glow(p.c), p.x - p.size * 1.6, p.y - p.size * 1.6, p.size * 3.2, p.size * 3.2); break;
        case 'mist':
          s = p.size; cx.drawImage(glow(p.c), p.x - s, p.y - s * 0.6, s * 2, s * 1.2); break;
        case 'beam':
          var bw = p.size * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.05)), y0 = p.y - p.len * Math.min(1, k * 4);
          var gr = cx.createLinearGradient(p.x - bw, 0, p.x + bw, 0);
          gr.addColorStop(0, p.c + '00'); gr.addColorStop(0.35, p.c); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.65, p.c); gr.addColorStop(1, p.c + '00');
          cx.fillStyle = gr; cx.fillRect(p.x - bw, y0, bw * 2, p.y - y0);
          cx.drawImage(glow(p.c), p.x - bw * 3, p.y - bw * 1.5, bw * 6, bw * 3); break;
        case 'band':
          var bh = p.h, gb = cx.createLinearGradient(p.x - p.size, 0, p.x + p.size, 0);
          gb.addColorStop(0, p.c + '00'); gb.addColorStop(0.7, p.c); gb.addColorStop(0.9, '#ffffff'); gb.addColorStop(1, p.c + '00');
          cx.fillStyle = gb; cx.fillRect(p.x - p.size, p.y - bh / 2, p.size * 2, bh); break;
        case 'slash':
          var g0 = Math.min(1, k * 3.5), x1 = p.x + (p.x2 - p.x) * g0, y1 = p.y + (p.y2 - p.y) * g0;
          var ww = p.size * (1 - k);
          cx.strokeStyle = p.c; cx.lineCap = 'round'; cx.lineWidth = ww * 2.2; cx.shadowColor = p.c; cx.shadowBlur = Q() >= 1 ? 18 : 0;
          cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(x1, y1); cx.stroke();
          cx.strokeStyle = '#ffffff'; cx.lineWidth = ww * 0.8; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(x1, y1); cx.stroke(); cx.shadowBlur = 0; break;
        case 'crescent':
          var sw = Math.min(1, k * 2.5), a0 = p.a0, a1 = p.a0 + p.sweep * sw;
          cx.lineCap = 'round'; cx.shadowColor = p.c; cx.shadowBlur = Q() >= 1 ? 22 : 0;
          cx.strokeStyle = p.c; cx.lineWidth = p.size * (1 - k * 0.7); cx.beginPath(); cx.arc(p.x, p.y, p.r, a0, a1); cx.stroke();
          cx.strokeStyle = '#ffffff'; cx.lineWidth = p.size * 0.3 * (1 - k); cx.beginPath(); cx.arc(p.x, p.y, p.r, a0 + p.sweep * sw * 0.3, a1); cx.stroke(); cx.shadowBlur = 0; break;
        case 'bolt':
          cx.strokeStyle = p.c; cx.lineWidth = p.size; cx.lineJoin = 'round'; cx.shadowColor = p.c; cx.shadowBlur = Q() >= 1 ? 12 : 0;
          cx.beginPath(); cx.moveTo(p.x, p.y);
          var segs = 7, dx = (p.x2 - p.x) / segs, dy = (p.y2 - p.y) / segs, jit = p.jit || 12;
          for (var j = 1; j < segs; j++) cx.lineTo(p.x + dx * j + rr(-jit, jit), p.y + dy * j + rr(-jit, jit));
          cx.lineTo(p.x2, p.y2); cx.stroke();
          cx.strokeStyle = '#ffffff'; cx.lineWidth = p.size * 0.35; cx.stroke(); cx.shadowBlur = 0; break;
        case 'arc':
          var gA = Math.min(1, k * 5), segA = 14, jA = p.jit == null ? 7 : p.jit;
          cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.shadowColor = p.c; cx.shadowBlur = Q() >= 1 ? 18 : 0;
          cx.beginPath();
          for (var jq = 0; jq <= segA * gA; jq++) {
            var u = jq / segA, v = 1 - u, qx = v * v * p.x + 2 * v * u * p.qx + u * u * p.x2, qy = v * v * p.y + 2 * v * u * p.qy + u * u * p.y2, jj = jq === 0 ? 0 : jA;
            if (jq === 0) cx.moveTo(qx, qy); else cx.lineTo(qx + rr(-jj, jj), qy + rr(-jj, jj));
          }
          cx.strokeStyle = p.c; cx.lineWidth = p.size * (1 - k * 0.6); cx.stroke();
          cx.strokeStyle = '#ffffff'; cx.lineWidth = p.size * 0.32 * (1 - k * 0.6); cx.stroke(); cx.shadowBlur = 0; break;
        case 'poly':
          var rp = p.r0 + (p.r1 - p.r0) * ease(k);
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); if (p.sy) cx.scale(1, p.sy);
          cx.strokeStyle = p.c; cx.lineWidth = Math.max(0.6, p.size * (p.keep ? 1 : 1 - k * 0.8)); cx.shadowColor = p.c; cx.shadowBlur = Q() >= 1 ? 14 : 0;
          cx.beginPath();
          for (var q2 = 0; q2 <= p.sides; q2++) { var an = q2 / p.sides * TAU; if (q2 === 0) cx.moveTo(Math.cos(an) * rp, Math.sin(an) * rp); else cx.lineTo(Math.cos(an) * rp, Math.sin(an) * rp); }
          if (p.fill) { cx.fillStyle = p.c; cx.globalAlpha = Math.min(1, a) * p.fill; cx.fill(); cx.globalAlpha = Math.min(1, a); }
          cx.stroke(); cx.restore(); cx.shadowBlur = 0; break;
        case 'cube':
          var cs = p.r0 + (p.r1 - p.r0) * (p.implode ? k * k : ease(k)), ay = p.rot, ax = 0.62, V = [], vi;
          for (vi = 0; vi < 8; vi++) {
            var X = (vi & 1 ? 1 : -1) * cs, Y = (vi & 2 ? 1 : -1) * cs, Zz = (vi & 4 ? 1 : -1) * cs;
            var X2 = X * Math.cos(ay) + Zz * Math.sin(ay), Z2 = -X * Math.sin(ay) + Zz * Math.cos(ay);
            var Y2 = Y * Math.cos(ax) - Z2 * Math.sin(ax);
            V.push([p.x + X2, p.y + Y2]);
          }
          var EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
          cx.lineCap = 'round'; cx.shadowBlur = Q() >= 1 ? 16 : 0;
          for (vi = 0; vi < EDG.length; vi++) {
            var ce = p.cols[(vi + ((T * 8) | 0)) % p.cols.length]; cx.strokeStyle = ce; cx.shadowColor = ce; cx.lineWidth = p.size;
            cx.beginPath(); cx.moveTo(V[EDG[vi][0]][0], V[EDG[vi][0]][1]); cx.lineTo(V[EDG[vi][1]][0], V[EDG[vi][1]][1]); cx.stroke();
          }
          cx.shadowBlur = 0;
          cx.globalAlpha = Math.min(1, a) * 0.5; cx.drawImage(glow(p.cols[0]), p.x - cs * 1.6, p.y - cs * 1.6, cs * 3.2, cs * 3.2); break;
        case 'hbeam':
          var hb = p.size * Math.sin(Math.PI * Math.min(1, k * 1.1 + 0.04)), gh = cx.createLinearGradient(0, p.y - hb, 0, p.y + hb);
          gh.addColorStop(0, p.c + '00'); gh.addColorStop(0.3, p.c); gh.addColorStop(0.5, '#ffffff'); gh.addColorStop(0.7, p.c); gh.addColorStop(1, p.c + '00');
          var wx = Math.min(1, k * 3.5);
          cx.fillStyle = gh; cx.fillRect(p.x, p.y - hb, (p.x2 - p.x) * wx, hb * 2); break;
        case 'proj':
          if (p.trail && p.trail.length > 4) {
            cx.lineCap = 'round'; cx.lineJoin = 'round';
            for (var m = 2; m < p.trail.length; m += 2) {
              var f = m / p.trail.length; cx.strokeStyle = p.c; cx.globalAlpha = Math.min(1, a) * f * 0.85; cx.lineWidth = p.size * f * 1.1;
              cx.beginPath(); cx.moveTo(p.trail[m - 2], p.trail[m - 1]); cx.lineTo(p.trail[m], p.trail[m + 1]); cx.stroke();
            }
            cx.globalAlpha = Math.min(1, a);
          }
          s = p.size * (p.pulse ? 1 + 0.15 * Math.sin(T * 30) : 1);
          cx.drawImage(glow(p.c), p.x - s * 1.8, p.y - s * 1.8, s * 3.6, s * 3.6);
          cx.drawImage(glow('#ffffff'), p.x - s * 0.6, p.y - s * 0.6, s * 1.2, s * 1.2); break;
      }
    }
    // ribbon trail (held orb)
    if (L.ribbon.length) {
      var tn = now(), pts = L.ribbon;
      while (pts.length && tn - pts[0].t > 280) pts.shift();
      if (pts.length > 2) {
        cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round'; cx.lineJoin = 'round';
        for (var r = 1; r < pts.length; r++) {
          var f2 = r / pts.length, a2 = pts[r];
          cx.globalAlpha = f2 * 0.9; cx.strokeStyle = a2.c; cx.lineWidth = 3 + f2 * 16 * Math.max(0.6, Q());
          cx.beginPath(); cx.moveTo(pts[r - 1].x, pts[r - 1].y); cx.lineTo(a2.x, a2.y); cx.stroke();
          cx.globalAlpha = f2; cx.strokeStyle = '#ffffff'; cx.lineWidth = 1 + f2 * 5;
          cx.beginPath(); cx.moveTo(pts[r - 1].x, pts[r - 1].y); cx.lineTo(a2.x, a2.y); cx.stroke();
        }
      }
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  function loop(ts) {
    var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts; T += dt;
    ensureHosted();
    var any = false;
    [arenaL, stage, boardL, top, btop].forEach(function (L) {
      if (!L) return;
      var hasWork = L.parts.length || L.ribbon.length || (L === arenaL && ambientOn());
      if (!hasWork) { if (L.dirty) { L.cx.setTransform(1, 0, 0, 1, 0, 0); L.cx.clearRect(0, 0, L.cv.width, L.cv.height); L.dirty = false; } return; }
      if (!sizeLayer(L)) return;
      if (L === arenaL) ambientTick(dt);
      update(L, dt); draw(L); L.dirty = true; any = true;
    });
    if (any) requestAnimationFrame(loop); else running = false;
  }

  // ---------------------------------------------------------------- ambient realm life
  var amb = null, ambAcc = 0, enrAcc = 0, enrEls = [], enrScan = 0;
  function ambientOn() { return !glOn() && !!amb && arenaL && arenaL.host.offsetParent !== null && !document.hidden; }
  function ambient(id) { if (amb !== id) { amb = id; if (arenaL) arenaL.parts.length = 0; } if (id) kick(); var a = document.getElementById('arena'); if (a) a.dataset.realm = id || ''; }
  function ambientTick(dt) {
    var L = arenaL, w = L.w, h = L.h, rate = { caldera: 26, onsen: 16, shrine: 14, spire: 22, sanctum: 16 }[amb] || 12;
    ambAcc += dt * rate * Math.max(0.35, Q());
    while (ambAcc >= 1) {
      ambAcc--;
      var p, x = rr(0, w);
      if (amb === 'caldera') {
        if (R() < 0.85) p = { type: 'glow', x: x, y: h + 6, vx: rr(-15, 15), vy: rr(-70, -30), g: -10, size: rr(2, 5), c: pick(['#ff4d1a', '#ffb02e', '#ff7a1a']), life: rr(1.6, 3.2), wob: 30, wf: rr(2, 5), ph: rr(0, 6), pulse: 14 };
        else p = { type: 'mist', x: x, y: h * rr(0.5, 1), vx: rr(-8, 8), vy: -12, size: rr(40, 80), c: '#ff5a1a', life: 3, alpha: 0.12, fadeIn: 1 };
      } else if (amb === 'onsen') {
        if (R() < 0.5) p = { type: 'mist', src: true, x: x, y: h * rr(0.4, 1), vx: rr(6, 18), vy: rr(-6, 2), size: rr(50, 110), c: '#e6ecff', life: rr(4, 7), alpha: 0.22, fadeIn: 1.5 };
        else p = { type: 'leaf', src: true, x: x, y: -8, vx: rr(10, 35), vy: rr(18, 40), size: rr(3, 5), c: pick(['#ffb7d5', '#ffd0e4', '#ff9cc6']), life: rr(4, 7), vr: rr(-3, 3), rot: rr(0, 6), ph: rr(0, 6), wob: 25, wf: rr(1, 3) };
      } else if (amb === 'shrine') {
        if (R() < 0.6) p = { type: 'glow', x: x, y: rr(h * 0.2, h), vx: rr(-12, 12), vy: rr(-12, 8), size: rr(3, 6), c: pick(['#a6ff6a', '#d8ff6a', '#6affb0']), life: rr(2.5, 5), fadeIn: 0.8, pulse: rr(3, 7), ph: rr(0, 6), wob: 18, wf: rr(1, 3) };
        else p = { type: 'leaf', src: true, x: x, y: -8, vx: rr(-10, 25), vy: rr(20, 40), size: rr(3, 6), c: pick(['#3fcf4a', '#7bd64a', '#2f9a3a']), life: rr(4, 7), vr: rr(-3, 3), ph: rr(0, 6), wob: 30, wf: rr(1, 3) };
      } else if (amb === 'spire') {
        if (R() < 0.5) p = { type: 'star', x: x, y: rr(0, h * 0.8), size: rr(3, 7), c: pick(['#fff3a0', '#ffffff', '#ffd23d']), life: rr(0.8, 1.8), rot: 0 };
        else p = { type: 'glow', x: x, y: h + 4, vx: rr(-6, 6), vy: rr(-30, -14), size: rr(2, 4), c: '#ffd54a', life: rr(3, 5), fadeIn: 0.6, wob: 10, wf: 2, ph: rr(0, 6) };
      } else if (amb === 'sanctum') {
        if (R() < 0.85) p = { type: 'proj', x: 0, y: 0, size: rr(3, 5), c: pick(['#a24bff', '#7a2cd6', '#ff4dd8']), life: rr(2.5, 4.5), trail: [], tl: 14, path: (function (x0, y0, dx, amp, ph) { return function (k) { return { x: L.ox + x0 + dx * k, y: L.oy + y0 - k * 40 + Math.sin(k * 9 + ph) * amp }; }; })(x, rr(h * 0.3, h), rr(-60, 60), rr(6, 16), rr(0, 6)) };
        else p = { type: 'bolt', x: x, y: rr(0, h * 0.5), x2: x + rr(-50, 50), y2: rr(h * 0.4, h), size: 1.6, c: '#c88aff', life: 0.18, jit: 10 };
      }
      if (p) { p.x += L.ox; p.y += L.oy; if (p.x2 != null) { p.x2 += L.ox; p.y2 += L.oy; } add(L, p); }
    }
    // persistent enrage aura
    enrScan -= dt;
    if (enrScan <= 0) { enrScan = 0.3; enrEls = Array.prototype.slice.call(document.querySelectorAll('.enemy.enraged:not(.dead) .eart')); }
    if (enrEls.length) {
      enrAcc += dt * 70 * Math.max(0.4, Q());
      while (enrAcc >= 1) {
        enrAcc--;
        var e = pick(enrEls), b = e.getBoundingClientRect(), ang = R() * TAU, rad = Math.min(b.width, b.height) * 0.48;
        add(L, { type: 'glow', x: b.left + b.width / 2 + Math.cos(ang) * rad, y: b.top + b.height / 2 + Math.sin(ang) * rad, vx: rr(-10, 10), vy: rr(-90, -40), size: rr(5, 10), c: pick(['#ff2b2b', '#ff6a1a', '#b03cff']), life: rr(0.4, 0.8), grow: -0.6 });
      }
    }
  }
  document.addEventListener('visibilitychange', kick);

  // ---------------------------------------------------------------- board juice
  var trailSpark = 0;
  function trail(x, y, color) {
    ensureHosted(); if (!boardL) return;
    if (!boardL.w) sizeLayer(boardL);
    boardL.ribbon.push({ x: x - boardL.ox, y: y - boardL.oy, t: now(), c: hex(color) });
    if (boardL.ribbon.length > 60) boardL.ribbon.shift();
    if (++trailSpark % (Q() >= 1 ? 2 : 4) === 0) add(boardL, { type: 'spark', x: x + rr(-6, 6), y: y + rr(-6, 6), vx: rr(-60, 60), vy: rr(-60, 40), g: 260, drag: 0.92, size: 1.8, c: hex(color), life: rr(0.25, 0.5) });
    kick();
  }
  function detonate(pts, el, cell) {
    var P = pal(el), cx = 0, cy = 0;
    if (window.OSBoardGL && window.OSBoardGL.on) { pts.forEach(function (q) { cx += q.x; cy += q.y; }); window.OSBoardGL.burst(pts, el, 0); return { x: cx / pts.length, y: cy / pts.length }; }
    pts.forEach(function (q, i) {
      cx += q.x; cy += q.y;
      flash(q.x, q.y, P[0], cell * 0.9, 0.32, 'board');
      if (Q() >= 0.6 || i % 2 === 0) sparks(q.x, q.y, P, 4, 320, 'board', { g: 300 });
    });
    cx /= pts.length; cy /= pts.length;
    ring(cx, cy, P[1], cell * 0.3, cell * (1.2 + pts.length * 0.12), 0.45, 5, 'board');
    flash(cx, cy, '#ffffff', cell * 1.2, 0.22, 'board');
    return { x: cx, y: cy };
  }
  function tpa(c, el, cell) {
    var P = pal(el);
    [-1, 1].forEach(function (s) {
      add(layerOf('board'), { type: 'bolt', x: c.x, y: c.y, x2: c.x + s * cell * 2.6, y2: c.y - cell * rr(0.4, 1.4), size: 3, c: hex(P[1]), life: 0.35, jit: cell * 0.18 });
      add(layerOf('board'), { type: 'bolt', x: c.x, y: c.y, x2: c.x + s * cell * 2.2, y2: c.y + cell * rr(0.2, 1), size: 2, c: '#ffffff', life: 0.25, jit: cell * 0.12 });
    });
    star(c.x, c.y, P[2], cell * 0.9, 0.45, 'board');
  }
  function rowSweep(y, left, right, el, cell) {
    var P = pal(el), w = right - left;
    add(layerOf('board'), { type: 'band', x: left, y: y, h: cell * 1.1, size: cell * 1.6, c: hex(P[0]), life: 0.55, path: function (k) { return { x: left + w * k * 1.15, y: y }; } });
    for (var i = 0; i < N(26); i++) add(layerOf('board'), { type: 'glow', x: left + R() * w, y: y + rr(-cell * 0.5, cell * 0.5), vx: rr(100, 300), vy: rr(-80, 80), drag: 0.92, size: rr(4, 9), c: hex(pick(P)), life: rr(0.3, 0.7) });
  }
  function wisp(from, toEl, el, delay) {
    if (!toEl) return;
    var P = pal(el);
    setTimeout(function () {
      var to = el2pt(toEl), mx = (from.x + to.x) / 2 + rr(-120, 120), my = Math.min(from.y, to.y) - rr(40, 140);
      add(stage, {
        type: 'proj', x: from.x, y: from.y, size: rr(5, 8), c: hex(P[1]), life: rr(0.45, 0.65), trail: [], tl: 12, ease: true,
        path: function (k) { var u = 1 - k; return { x: u * u * from.x + 2 * u * k * mx + k * k * to.x, y: u * u * from.y + 2 * u * k * my + k * k * to.y }; },
        onEnd: function () { charge(toEl, P[0]); }
      });
    }, delay || 0);
  }
  function charge(toEl, c) {
    if (!toEl) return;
    toEl.style.setProperty('--fxc', c);
    toEl.classList.remove('fx-charge'); void toEl.offsetWidth; toEl.classList.add('fx-charge');
    var p = el2pt(toEl); flash(p.x, p.y, c, p.w * 0.8, 0.3); ring(p.x, p.y, c, p.w * 0.3, p.w * 0.8, 0.35, 3);
  }
  var feverLv = 0;
  function fever(n) {
    var vb = document.getElementById('view-battle'); if (!vb) return;
    var lv = n >= 7 ? 2 : n >= 4 ? 1 : 0;
    if (Q() < 0.5 && lv === 2) lv = 1;
    vb.classList.toggle('fx-c4', lv >= 1); vb.classList.toggle('fx-fever', lv >= 2); document.documentElement.classList.toggle('fx-c4', lv >= 1); document.documentElement.classList.toggle('fx-fever', lv >= 2);
    if (lv === 2 && feverLv < 2) {
      var a = document.getElementById('arena');
      try { if (window.OSStage) window.OSStage.fever(true); } catch (e) { }
      var b = document.getElementById('boardWrap'); if (b) { var p = el2pt(b); flash(p.x, p.y, '#ffd54a', p.w, 0.5); }
    }
    feverLv = lv;
  }
  function orbWave(pts, el, origin, cell) {
    var P = pal(el);
    pts.forEach(function (q) {
      var d = origin ? Math.hypot(q.x - origin.x, q.y - origin.y) : 0;
      setTimeout(function () { ring(q.x, q.y, P[1], cell * 0.15, cell * 0.65, 0.45, 4, 'board'); flash(q.x, q.y, P[0], cell * 0.8, 0.35, 'board'); if (Q() >= 1) sparks(q.x, q.y, P, 3, 200, 'board', { g: 0 }); }, d * 0.9 * (Q() < 0.5 ? 0.5 : 1));
    });
  }
  function nova(x, y, el, size) {
    if (glOn() && window.OSGL.nova(x, y, el, size)) return;
    var P = pal(el);
    flash(x, y, P[0], size * 1.2, 0.6); flash(x, y, '#ffffff', size * 0.5, 0.3);
    for (var i = 0; i < 3; i++) (function (i) { setTimeout(function () { ring(x, y, P[i % 3], size * 0.1, size * (1 + i * 0.35), 0.7, 6 - i); }, i * 90); })(i);
    burst(x, y, P, 50, { speed: 7, star: true, size: 3, g: 0.02 });
  }

  // ---------------------------------------------------------------- elemental spells
  function glOn() { return window.OSGL && window.OSGL.on; }
  function spell(el, fromEl, toEl) {
    return new Promise(function (resolve) {
      var done = false, dur = Q() < 0.5 ? 0.2 : 0.34;
      if (glOn() && toEl && window.OSGL.foeAt(toEl)) { window.OSGL.spell(el, window.OSStage ? window.OSStage.lastAtk : 0, toEl, dur * 1000); setTimeout(resolve, dur * 1000); return; }
      function fin() { if (done) return; done = true; resolve(); }
      setTimeout(fin, dur * 1000 + 400);
      if (!fromEl || !toEl) { fin(); return; }
      var a = el2pt(fromEl, 0.4), b = el2pt(toEl, 0.5), P = pal(el), sz = Math.max(30, b.w * 0.5);
      function impact() { impactFx(el, b, sz); fin(); }
      if (el === 'light') {
        burst(a.x, a.y, P, 14, { speed: 3, g: -0.1, size: 2.5, life: 0.4 });
        add(stage, { type: 'beam', x: b.x, y: b.y + sz * 0.3, len: b.y + 40, size: sz * 0.55, c: hex(P[0]), life: dur + 0.3 });
        setTimeout(impact, dur * 1000);
        return;
      }
      var mx = (a.x + b.x) / 2 + (el === 'water' ? rr(-80, 80) : rr(-40, 40)), my = Math.min(a.y, b.y) - (el === 'fire' ? 90 : 50);
      var emit = {
        fire: function (p, dt, L) { if (R() < 0.9) add(L, { type: 'glow', x: p.x + L.ox, y: p.y + L.oy, vx: rr(-40, 40), vy: rr(-80, -10), size: rr(5, 11), c: pick(['#ff4d1a', '#ffb02e', '#ff7a1a']), life: rr(0.2, 0.45), grow: -0.5 }); },
        water: function (p, dt, L) { var ang = T * 22; add(L, { type: 'glow', x: p.x + L.ox + Math.cos(ang) * 12, y: p.y + L.oy + Math.sin(ang) * 12, size: rr(3, 6), c: pick(P), life: 0.3 }); add(L, { type: 'glow', x: p.x + L.ox - Math.cos(ang) * 12, y: p.y + L.oy - Math.sin(ang) * 12, size: rr(3, 6), c: '#e8fbff', life: 0.3 }); },
        wood: function (p, dt, L) { var ang = T * 18 + R(); add(L, { type: 'leaf', x: p.x + L.ox + Math.cos(ang) * 16, y: p.y + L.oy + Math.sin(ang) * 16, vx: -Math.sin(ang) * 120, vy: Math.cos(ang) * 120, size: rr(3, 6), c: pick(P), life: 0.35, vr: 10, ph: R() * 6 }); },
        dark: function (p, dt, L) { add(L, { type: 'glow', x: p.x + L.ox + rr(-6, 6), y: p.y + L.oy + rr(-6, 6), size: rr(4, 9), c: pick(['#a24bff', '#5a1aa8', '#ff4dd8']), life: 0.3, grow: 0.5 }); },
        heal: function () { }
      }[el] || function () { };
      add(stage, {
        type: 'proj', x: a.x, y: a.y, size: el === 'fire' ? 13 : 10, c: hex(P[0]), life: dur, trail: [], tl: 10, pulse: true,
        path: function (k) { var u = 1 - k; return { x: u * u * a.x + 2 * u * k * mx + k * k * b.x, y: u * u * a.y + 2 * u * k * my + k * k * b.y }; },
        emit: emit, onEnd: impact
      });
      flash(a.x, a.y, P[0], 40, 0.25);
    });
  }
  function impactFx(el, b, sz) {
    var P = pal(el);
    flash(b.x, b.y, P[0], sz * 1.6, 0.4); flash(b.x, b.y, '#ffffff', sz * 0.6, 0.18);
    ring(b.x, b.y, P[1], sz * 0.2, sz * 1.5, 0.45, 6);
    slash(b, el);
    if (el === 'fire') {
      ring(b.x, b.y, '#ffb02e', sz * 0.1, sz * 1.1, 0.35, 8);
      for (var i = 0; i < N(26); i++) add(stage, { type: 'glow', x: b.x + rr(-sz * 0.3, sz * 0.3), y: b.y + rr(-10, 10), vx: rr(-160, 160), vy: rr(-320, -60), g: 200, drag: 0.95, size: rr(3, 8), c: pick(P), life: rr(0.5, 1.1) });
    } else if (el === 'water') {
      add(stage, { type: 'ring', x: b.x, y: b.y + sz * 0.3, r0: 5, r1: sz * 1.6, sy: 0.35, life: 0.55, size: 5, c: '#7fe3ff' });
      for (var j = 0; j < N(18); j++) { var an = R() * TAU, s2 = rr(150, 420); add(stage, { type: 'shard', x: b.x, y: b.y, vx: Math.cos(an) * s2, vy: Math.sin(an) * s2 - 80, g: 600, drag: 0.95, size: rr(4, 9), c: pick(['#bff3ff', '#7fe3ff', '#ffffff']), life: rr(0.5, 0.9), rot: an, vr: rr(-8, 8) }); }
    } else if (el === 'wood') {
      for (var q = 0; q < N(28); q++) { var an2 = q / 28 * TAU * 2; add(stage, { type: 'leaf', x: b.x, y: b.y, vx: Math.cos(an2) * rr(120, 300), vy: Math.sin(an2) * rr(120, 300), drag: 0.93, size: rr(4, 7), c: pick(P), life: rr(0.5, 0.9), vr: rr(-12, 12), ph: R() * 6, rot: an2 }); }
      for (var s3 = 0; s3 < 3; s3++) add(stage, { type: 'slash', x: b.x - sz * 0.8, y: b.y + rr(-sz * 0.5, sz * 0.5), x2: b.x + sz * 0.8, y2: b.y + rr(-sz * 0.5, sz * 0.5), size: 4, c: '#a6ff6a', life: 0.3 + s3 * 0.05 });
    } else if (el === 'light') {
      star(b.x, b.y, '#ffffff', sz * 1.4, 0.6); star(b.x, b.y, '#ffd23d', sz * 1.0, 0.5);
      for (var h2 = 0; h2 < 3; h2++) (function (h2) { setTimeout(function () { ring(b.x, b.y, '#fff3a0', sz * 0.2, sz * (0.9 + h2 * 0.5), 0.6, 4); }, h2 * 110); })(h2);
      burst(b.x, b.y, P, 24, { speed: 5, star: true, g: 0.02 });
    } else if (el === 'dark') {
      add(stage, { type: 'crescent', x: b.x, y: b.y, r: sz * 0.9, a0: -2.6, sweep: 2.4, size: 12, c: '#a24bff', life: 0.45 });
      for (var k2 = 0; k2 < N(5); k2++) (function (k2) { setTimeout(function () { var an3 = R() * TAU; add(stage, { type: 'bolt', x: b.x, y: b.y, x2: b.x + Math.cos(an3) * sz * 1.4, y2: b.y + Math.sin(an3) * sz * 1.4, size: 2.5, c: '#d98aff', life: 0.18, jit: 9 }); }, k2 * 60); })(k2);
      burst(b.x, b.y, ['#a24bff', '#ff4dd8', '#2a0a46'], 20, { speed: 4, g: 0 });
    }
    sparks(b.x, b.y, P.concat(['#ffffff']), 18, 520, 'stage', { g: 700 });
    var a = document.getElementById('arena');
    if (a && Q() >= 0.6) { a.classList.remove('fx-chroma'); void a.offsetWidth; a.classList.add('fx-chroma'); }
  }
  function slash(b, el) {
    var P = pal(el), sz = Math.max(40, b.w * 0.7), ang = rr(-0.9, -0.4) + (R() < 0.5 ? Math.PI : 0);
    var dx = Math.cos(ang) * sz, dy = Math.sin(ang) * sz;
    add(stage, { type: 'slash', x: b.x - dx, y: b.y - dy, x2: b.x + dx, y2: b.y + dy, size: 7, c: hex(P[1]), life: 0.28 });
  }
  function healFx(barEl) {
    if (glOn()) window.OSGL.heal();
    var b = el2pt(barEl), w = b.w;
    for (var i = 0; i < N(26); i++) {
      var x = b.x + rr(-w / 2, w / 2), heart = i % 3 === 0;
      add(stage, { type: heart ? 'heart' : 'glow', x: x, y: b.y, vx: 0, vy: rr(-140, -60), size: heart ? rr(6, 10) : rr(4, 8), c: pick(['#ff6fb5', '#9dff8a', '#ffd0e4']), life: rr(0.7, 1.3), wob: 50, wf: rr(3, 6), ph: R() * 6, fadeIn: 0.1 });
    }
    for (var r = 0; r < N(4); r++) (function (r) {
      var x0 = b.x + rr(-w / 2, w / 2), amp = rr(14, 30);
      add(stage, { type: 'proj', x: x0, y: b.y, size: 6, c: r % 2 ? '#9dff8a' : '#ff6fb5', life: 0.9, trail: [], tl: 16, path: function (k) { return { x: x0 + Math.sin(k * 8 + r) * amp, y: b.y - k * 170 }; } });
    })(r);
    flash(b.x, b.y, '#9dff8a', w * 0.4, 0.4);
  }
  function ko(el, color, boss) {
    if (glOn() && el && window.OSGL.foeAt(el)) { window.OSGL.ko(el, window.OSGL.foeAt(el).el, boss); return; }
    var b = el2pt(el), sz = Math.max(40, b.w * 0.6), P = [hex(color), '#ffffff', '#ffd54a'];
    flash(b.x, b.y, '#ffffff', sz * (boss ? 3 : 1.8), boss ? 0.7 : 0.4); flash(b.x, b.y, P[0], sz * 2.2, 0.6);
    ring(b.x, b.y, P[0], sz * 0.2, sz * (boss ? 3.5 : 2), 0.6, 7); if (boss) ring(b.x, b.y, '#ffd54a', sz * 0.3, sz * 4.5, 0.9, 5);
    for (var i = 0; i < N(boss ? 60 : 30); i++) { var an = R() * TAU, s = rr(150, boss ? 700 : 450); add(stage, { type: 'shard', x: b.x + rr(-sz * 0.3, sz * 0.3), y: b.y + rr(-sz * 0.3, sz * 0.3), vx: Math.cos(an) * s, vy: Math.sin(an) * s - 100, g: 700, drag: 0.96, size: rr(4, boss ? 12 : 8), c: pick(P), life: rr(0.5, 1.1), rot: an, vr: rr(-10, 10) }); }
    if (boss) for (var k = 0; k < 4; k++) star(b.x + rr(-sz, sz), b.y + rr(-sz, sz), '#ffffff', sz * rr(0.6, 1.2), 0.7);
  }
  function loot(el, toEl, n) {
    if (!el || !toEl) return;
    var a = el2pt(el), b = el2pt(toEl);
    for (var i = 0; i < N(n || 8); i++) (function (i) {
      var sx = a.x + rr(-30, 30), sy = a.y + rr(-20, 20), mx = sx + rr(-140, 140), my = sy - rr(60, 160);
      setTimeout(function () { add(btop, { type: 'proj', x: sx, y: sy, size: rr(4, 7), c: '#ffd54a', life: rr(0.55, 0.85), trail: [], tl: 8, ease: true, path: function (k) { var u = 1 - k; return { x: u * u * sx + 2 * u * k * mx + k * k * b.x, y: u * u * sy + 2 * u * k * my + k * k * b.y }; }, onEnd: function () { var t = document.querySelector('.pill.gold'); if (t) { t.classList.remove('fx-ping'); void t.offsetWidth; t.classList.add('fx-ping'); } } }); }, i * 45);
    })(i);
  }
  function bossAura(el, color) {
    if (glOn() && el) { window.OSGL.boss(el); return; }
    var b = el2pt(el), sz = Math.max(60, b.w * 0.7), P = [hex(color), '#ff3b3b', '#ffd54a'];
    for (var i = 0; i < 4; i++) (function (i) { setTimeout(function () { ring(b.x, b.y, P[i % 3], sz * 0.3, sz * 2.6, 0.9, 7); flash(b.x, b.y, P[i % 3], sz * 1.6, 0.6); }, 250 + i * 320); })(i);
    burst(b.x, b.y, P, 60, { speed: 6, star: true, g: 0.01, life: 1 });
  }
  function impactFlash() {
    if (glOn()) return;
    var a = document.getElementById('arena'); if (!a) return;
    a.classList.remove('fx-flash'); void a.offsetWidth; a.classList.add('fx-flash');
  }

  // ---------------------------------------------------------------- generic UI fx (v1.0 API kept)
  // ---- v2.4.1: battle VFX only show while the Battle tab is active ----
  function battleShown() { var vb = document.getElementById('view-battle'); return !vb || !vb.classList.contains('hidden'); }
  function clearLayer(L) { if (!L) return; L.parts.length = 0; L.ribbon.length = 0; try { L.cx.setTransform(1, 0, 0, 1, 0, 0); L.cx.clearRect(0, 0, L.cv.width, L.cv.height); } catch (e) { } L.dirty = false; }
  var wasShown = null;
  function syncBattleVis() {
    var on = battleShown();
    document.documentElement.classList.toggle('os-offbattle', !on);
    if (!on && wasShown !== false) {
      clearLayer(stage); clearLayer(btop); clearLayer(boardL);
      Array.prototype.forEach.call(document.querySelectorAll('body > .cutin2:not(.preview), body > .boss-ent'), function (d) { if (window.OSLive2D) window.OSLive2D.destroyIn(d); d.remove(); });
      ['view-battle', 'arena', 'boardWrap'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.transform = ''; });
    }
    wasShown = on;
  }
  function watchView() {
    var vb = document.getElementById('view-battle'); if (!vb) return;
    new MutationObserver(syncBattleVis).observe(vb, { attributes: true, attributeFilter: ['class'] });
    syncBattleVis();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchView); else watchView();

  function shake(el, power) {
    if (!battleShown() && el && el.closest && el.closest('#view-battle')) return;
    if (!el || Q() < 0.5 && power < 7) return;
    if (glOn() && el.id === 'arena') { window.OSGL.shake(power); return; }
    if (glOn() && el.id === 'view-battle') { window.OSGL.shake(power); power *= 0.5; }
    power = (power || 6) * (Q() >= 1 ? 1.25 : 1);
    var t0 = now(), dur = 280 + power * 22;
    (function f(n) {
      var p = (n - t0) / dur; if (p >= 1) { el.style.transform = ''; return; }
      var k = power * Math.pow(1 - p, 2);
      el.style.transform = 'translate(' + ((R() * 2 - 1) * k).toFixed(1) + 'px,' + ((R() * 2 - 1) * k).toFixed(1) + 'px) rotate(' + ((R() * 2 - 1) * k * 0.08).toFixed(2) + 'deg)';
      requestAnimationFrame(f);
    })(t0);
  }
  function hitStop(ms) {
    if (glOn()) window.OSGL.stop(ms || 60);
    var a = document.getElementById('arena'); if (a) a.classList.add('fx-freeze');
    return new Promise(function (r) { setTimeout(function () { if (a) a.classList.remove('fx-freeze'); r(); }, ms || 60); });
  }
  var numI = 0, NUMPOS = [[0, 0], [-24, 20], [24, 14], [-10, -22], [18, -12]]; // v3: spread stacked hits instead of printing them on top of each other
  function number(container, el, text, kind, color) {
    container = container || document.body;
    var cb = container.getBoundingClientRect(), x = cb.width / 2, y = cb.height / 2;
    if (el) { var b = el.getBoundingClientRect(); var sl = NUMPOS[numI++ % NUMPOS.length]; x = b.left - cb.left + b.width / 2 + sl[0] * Math.min(1.6, Math.max(1, b.width / 110)); y = b.top - cb.top + b.height * 0.35 + sl[1]; x = Math.max(34, Math.min(cb.width - 34, x)); y = Math.max(34, y); }
    var d = document.createElement('div');
    d.className = 'dmgnum ' + (kind || '');
    var tag = kind === 'crit' ? 'CRITICAL!' : kind === 'weak' ? 'WEAK!' : kind === 'resist' ? 'RESIST' : kind === 'shield' ? 'SHIELDED' : kind === 'heal' ? 'HEAL' : kind === 'poison' ? 'POISON' : kind === 'void' ? 'VOID PIERCE!' : kind === 'pierce' ? 'PIERCE!' : '';
    d.innerHTML = (tag ? '<i>' + tag + '</i>' : '') + '<b data-t="' + String(text).replace(/"/g, '') + '">' + text + '</b>';
    if (color) d.style.setProperty('--c', color);
    d.style.left = x + 'px'; d.style.top = y + 'px';
    container.appendChild(d);
    setTimeout(function () { d.remove(); }, 1400);
  }
  function banner(host, html, cls, ms) {
    var d = document.createElement('div'); d.className = 'fxbanner ' + (cls || ''); d.innerHTML = html;
    host.appendChild(d); setTimeout(function () { d.remove(); }, ms || 1400);
    return d;
  }
  var CUTIN_KEY = 'orbSirens.cutin';
  function getCutinMode() {
    var v = 'full';
    try {
      if (window.OSCore && window.OSCore.S && window.OSCore.S.opts && window.OSCore.S.opts.cutin) v = window.OSCore.S.opts.cutin;
      else v = localStorage.getItem(CUTIN_KEY) || 'full';
    } catch (e) { }
    return (v === 'fast' || v === 'off') ? v : 'full';
  }
  function setCutinMode(v) {
    v = (v === 'fast' || v === 'off') ? v : 'full';
    try { localStorage.setItem(CUTIN_KEY, v); } catch (e) { }
    return v;
  }
  function isAutoPlayActive() {
    try {
      if (window.OrbSirens && window.OrbSirens.auto && window.OrbSirens.auto.running) return true;
      var ap = document.getElementById('pAutoPlay');
      if (ap && ap.classList.contains('on')) return true;
    } catch (e) { }
    return false;
  }
  // Full-screen AAA anime skill ultimate cut-in. Resolves when the board effect should fire.

  function bossEntrance(bossName, bossTitle, portraitHtml, color, opts) {
    opts = opts || {};
    if (!battleShown()) return Promise.resolve();
    var pref = getCutinMode();
    if (pref === 'off') return Promise.resolve();
    var fast = pref === 'fast' || isAutoPlayActive() || Q() < 0.5;
    var total = fast ? 650 : 1250;
    Array.prototype.forEach.call(document.querySelectorAll('body > .boss-ent'), function (x) { x.remove(); });
    var d = document.createElement('div');
    d.className = 'boss-ent' + (fast ? ' fast' : '');
    d.style.setProperty('--c', color || '#ff3b5c');
    var esc = function (s) { return String(s || '').replace(/</g, '&lt;'); };
    d.innerHTML =
      '<div class="be-bg"></div>' +
      '<div class="be-bar top"><span>WARNING // BOSS APPROACHING · WARNING // BOSS APPROACHING · WARNING // BOSS APPROACHING</span></div>' +
      '<div class="be-core">' +
        '<div class="be-port">' + (portraitHtml || '') + '</div>' +
        '<div class="be-text">' +
          '<em class="be-tag">' + esc(opts.tag || 'WARNING // BOSS APPROACHING') + '</em>' +
          '<b>' + esc(bossName) + '</b>' +
          '<small>' + esc(bossTitle || '') + '</small>' +
        '</div>' +
      '</div>' +
      '<div class="be-bar bot"><span>WARNING // BOSS APPROACHING · WARNING // BOSS APPROACHING · WARNING // BOSS APPROACHING</span></div>';
    document.body.appendChild(d);
    shake(document.getElementById('view-battle'), fast ? 6 : 11);
    impactFlash();
    return new Promise(function (resolve) {
      setTimeout(function () { d.classList.add('out'); }, Math.max(120, total - 220));
      setTimeout(function () { if (d.parentNode) d.remove(); resolve(); }, total);
    });
  }

  function cutIn(host, portraitHtml, name, skill, color, opts) {
    opts = opts || {};
    var preview = !!opts.preview;
    if (!preview && !battleShown()) return Promise.resolve(); // skill still fires; no full-screen cut-in over other tabs
    var pref = preview ? 'full' : getCutinMode();
    if (!preview && pref === 'off') return Promise.resolve();
    var fast = !preview && (pref === 'fast' || (pref === 'full' && isAutoPlayActive()) || Q() < 0.5);
    var total = fast ? 650 : 1450;
    var d = document.createElement('div');
    d.className = 'cutin2' + (fast ? ' fast' : '') + (preview ? ' preview' : '') + (opts.hero ? ' rigged' : '');
    d.style.setProperty('--c', color || '#ff5fa2');
    var streaks = ''; for (var i = 0; i < (fast ? 4 : 10); i++) streaks += '<i style="top:' + (8 + i * 9) + '%;animation-delay:' + (0.04 + i * 0.035).toFixed(3) + 's"></i>';
    var quoteHtml = opts.quote ? '<em class="ci-quote">“' + String(opts.quote).replace(/</g, '&lt;') + '”</em>' : '';
    d.innerHTML = '<div class="ci-dim"></div><div class="ci-slash-top"></div><div class="ci-slash-bot"></div><div class="ci-rays"></div><div class="ci-lines"></div><div class="ci-band"></div><div class="ci-band b2"></div><div class="ci-streaks">' + streaks + '</div>' +
      '<div class="ci-wrap"><div class="ci-aura"></div><div class="ci-pic">' + (opts.hero ? '' : portraitHtml) + '</div><div class="ci-glint"></div></div>' +
      '<div class="ci-text"><small>' + name + '</small>' + quoteHtml + '<b data-t="' + String(skill).replace(/"/g, '') + '">' + skill + '</b><span class="ci-bar"></span></div>';
    document.body.appendChild(d);
    var rig = null;
    if (opts.hero && window.OSLive2D) {
      var picHost = d.querySelector('.ci-pic');
      if (window.OSScene && window.OSScene.ok) { d.classList.add('gl'); picHost = document.createElement('div'); picHost.className = 'ci-gl'; d.insertBefore(picHost, d.firstChild); }
      if (picHost) rig = window.OSLive2D.mount(picHost, opts.hero, { mode: 'ultimate', interactive: false, stars: opts.hero.rarity || 5, full: true, fast: fast });
    }
    var layer = preview ? 'top' : 'btop';
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (!d.isConnected) return;
        if (rig) { rig.setGlint(1.0); rig.setFlash(0.32); }
        var pic = d.querySelector('.ci-pic');
        if (pic && !d.classList.contains('gl')) {
          var p = el2pt(pic, 0.35);
          flash(p.x, p.y, '#ffffff', fast ? 180 : 260, 0.45, layer);
          star(p.x + 50, p.y - 24, '#ffffff', fast ? 110 : 160, 0.65, layer);
          burst(p.x, p.y, [color || '#ff5fa2', '#ffffff'], fast ? 24 : 46, { speed: 9, star: true, layer: layer, g: 0 });
        }
      }, fast ? 90 : 240);
      setTimeout(function () { if (d.isConnected) d.classList.add('out'); }, total - (fast ? 170 : 260));
      setTimeout(function () {
        if (rig) rig.destroy();
        if (d.isConnected) d.remove();
        resolve();
      }, total);
    });
  }
  // gacha
  function summonBloom(x, y, r) {
    var cols = r >= 5 ? ['#ff8ac4', '#ffd54a', '#8af1ff', '#b38cff', '#ffffff'] : r >= 4 ? ['#ffd54a', '#fff3a0', '#ffffff'] : ['#cfd6e4', '#ffffff'];
    flash(x, y, cols[0], r >= 5 ? 520 : 300, 0.8, 'top'); flash(x, y, '#ffffff', r >= 5 ? 260 : 150, 0.4, 'top');
    for (var i = 0; i < 3; i++) (function (i) { setTimeout(function () { ring(x, y, cols[i % cols.length], 20, (r >= 5 ? 420 : 260) * (1 + i * 0.3), 0.9, 7, 'top'); }, i * 110); })(i);
    burst(x, y, cols, r >= 5 ? 90 : 50, { speed: r >= 5 ? 11 : 7, star: true, layer: 'top', g: 0.04, life: 1.1 });
  }
  function stardust(r) {
    var cols = r >= 5 ? ['#ff8ac4', '#ffd54a', '#8af1ff', '#b38cff', '#ffffff'] : ['#ffd54a', '#ffffff', '#cfd6e4'];
    for (var i = 0; i < N(r >= 5 ? 120 : 60); i++) add(top, { type: i % 4 ? 'glow' : 'star', x: rr(0, innerWidth), y: rr(-80, -5), vx: rr(-20, 20), vy: rr(80, 260), size: rr(2, 6), c: pick(cols), life: rr(1.5, 3), wob: 30, wf: rr(1, 4), ph: R() * 6, rot: 0 });
  }
  function eggCrack(el, r) {
    var p = el2pt(el), cols = r >= 5 ? ['#ff8ac4', '#8af1ff', '#ffd54a'] : r >= 4 ? ['#ffd54a', '#ffffff'] : ['#cfd6e4', '#ffffff'];
    flash(p.x, p.y, cols[0], p.w * 1.4, 0.4, 'top'); sparks(p.x, p.y, cols, 14, 380, 'top', { g: 400 });
    if (r >= 4) ring(p.x, p.y, cols[0], p.w * 0.2, p.w * 1.6, 0.5, 4, 'top');
  }

  // ---------------------------------------------------------------- v1.2 match-shape patterns
  var PLABEL = { line4: '4-LINE TPA!', line5: '5-LINE MASS!', line6: '6-ROW SWEEP!', cross: 'CROSS ×2.5!', lshape: 'L-BREAK!', tshape: 'T-PIERCE!', box3x3: '3×3 VOID PIERCE!', blob: 'SUPER CLUSTER!' };
  function farPair(pts) { var best = 0, A = pts[0], B2 = pts[0]; for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) { var d = (pts[i].x - pts[j].x) * (pts[i].x - pts[j].x) + (pts[i].y - pts[j].y) * (pts[i].y - pts[j].y); if (d > best) { best = d; A = pts[i]; B2 = pts[j]; } } return [A, B2]; }
  function boardRect() { var b = document.getElementById('boardWrap'); return b ? b.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight }; }
  function pattern(id, pts, el, cell, c) {
    var P = pal(el), br = boardRect(), i;
    if (!pts || !pts.length) return;
    c = c || pts[0];
    if (id === 'line4') {
      var fp = farPair(pts);
      [[fp[0], fp[1]], [fp[1], fp[0]]].forEach(function (pr) {
        var e = pr[0], o = pr[1], dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        var tx = e.x + dx * cell * 3.2, ty = e.y + dy * cell * 3.2;
        add(boardL || layerOf('board'), { type: 'proj', x: e.x, y: e.y, size: cell * 0.16, c: hex(P[1]), life: 0.32, trail: [], tl: 10, pulse: true, path: function (k) { return { x: e.x + (tx - e.x) * k, y: e.y + (ty - e.y) * k }; } });
        for (var b = 0; b < N(3); b++) add(layerOf('board'), { type: 'bolt', x: e.x, y: e.y, x2: e.x + dx * cell * rr(1.5, 3), y2: e.y + dy * cell * rr(1.5, 3) + rr(-cell * 0.4, cell * 0.4), size: 2.5, c: hex(P[1]), life: 0.25 + b * 0.05, jit: cell * 0.12 });
        sparks(e.x, e.y, P, 10, 420, 'board', { dir: Math.atan2(dy, dx), spread: 0.5, g: 0 });
      });
      flash(c.x, c.y, P[1], cell * 1.6, 0.3, 'board');
    } else if (id === 'line5') {
      var fp5 = farPair(pts); ring(c.x, c.y, P[1], cell * 0.4, cell * 3.5, 0.5, 6, 'board');
      add(layerOf('board'), { type: 'slash', x: fp5[0].x, y: fp5[0].y, x2: fp5[1].x, y2: fp5[1].y, size: cell * 0.18, c: hex(P[1]), life: 0.4 });
      var ar = document.getElementById('arena'), ab = ar ? ar.getBoundingClientRect() : br;
      for (i = 0; i < N(6); i++) (function (i) { setTimeout(function () {
        var x = ab.left + ab.width * (0.08 + i * 0.17), y = ab.top + ab.height * 0.55;
        add(stage, { type: 'crescent', x: x, y: y, r: ab.height * 0.42, a0: -1.3, sweep: 2.6, size: 10, c: hex(P[i % 2]), life: 0.45 });
        sparks(x + ab.height * 0.35, y, P, 6, 360, 'stage', { dir: 0, spread: 0.8, g: 200 });
      }, 120 + i * 55); })(i);
    } else if (id === 'line6') {
      var y6 = c.y;
      add(layerOf('board'), { type: 'hbeam', x: br.left, y: y6, x2: br.right, size: cell * 0.62, c: hex(P[0]), life: 0.6 });
      add(stage, { type: 'hbeam', x: 0, y: y6, x2: innerWidth, size: cell * 0.35, c: hex(P[1]), life: 0.55 });
      [br.left + 4, br.right - 4].forEach(function (x) { add(stage, { type: 'ring', x: x, y: y6, r0: 4, r1: cell * 2.6, sy: 1.6, life: 0.55, size: 7, c: hex(P[1]) }); flash(x, y6, P[0], cell * 2, 0.4); sparks(x, y6, P, 16, 520, 'stage', { g: 300 }); });
      rowSweep(y6, br.left, br.right, el, cell);
    } else if (id === 'cross') {
      add(layerOf('board'), { type: 'star', x: c.x, y: c.y, size: cell * 2.4, life: 0.7, c: '#ffffff', rot: 0, vr: 5 });
      add(layerOf('board'), { type: 'star', x: c.x, y: c.y, size: cell * 1.9, life: 0.65, c: hex(P[0]), rot: Math.PI / 4, vr: -6 });
      ring(c.x, c.y, P[1], cell * 0.3, cell * 2.6, 0.55, 6, 'board'); flash(c.x, c.y, P[0], cell * 2.2, 0.4, 'board');
      sparks(c.x, c.y, P.concat(['#ffffff']), 22, 520, 'board', { g: 0 });
      crossShield(document.getElementById('hpbar'), el === 'heal');
    } else if (id === 'lshape') {
      var rs = {}, cs2 = {}; pts.forEach(function (q) { rs[Math.round(q.y)] = (rs[Math.round(q.y)] || 0) + 1; cs2[Math.round(q.x)] = (cs2[Math.round(q.x)] || 0) + 1; });
      var ry = +Object.keys(rs).filter(function (k) { return rs[k] === 3; })[0], cx0 = +Object.keys(cs2).filter(function (k) { return cs2[k] === 3; })[0];
      var corner = { x: cx0, y: ry }, hEnd = pts.filter(function (q) { return Math.abs(q.y - ry) < 2; }).sort(function (a, b) { return Math.abs(b.x - cx0) - Math.abs(a.x - cx0); })[0], vEnd = pts.filter(function (q) { return Math.abs(q.x - cx0) < 2; }).sort(function (a, b) { return Math.abs(b.y - ry) - Math.abs(a.y - ry); })[0];
      [[vEnd, corner, 0], [corner, hEnd, 90]].forEach(function (s2) { setTimeout(function () { add(layerOf('board'), { type: 'slash', x: s2[0].x, y: s2[0].y, x2: s2[1].x, y2: s2[1].y, size: cell * 0.2, c: hex(P[1]), life: 0.35 }); }, s2[2]); });
      setTimeout(function () {
        flash(corner.x, corner.y, '#ffffff', cell * 1.5, 0.25, 'board');
        for (var q = 0; q < N(22); q++) { var an = R() * TAU, sp = rr(160, 480); add(stage, { type: 'shard', x: corner.x, y: corner.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 100, g: 700, drag: 0.96, size: rr(5, 11), c: pick(['#bff3ff', '#ffffff', hex(P[1])]), life: rr(0.5, 0.9), rot: R() * 6, vr: rr(-14, 14), src: false }); }
      }, 180);
    } else if (id === 'tshape') {
      var rsT = {}; pts.forEach(function (q) { var k = Math.round(q.y); rsT[k] = (rsT[k] || 0) + 1; });
      var csT = {}; pts.forEach(function (q) { var k = Math.round(q.x); csT[k] = (csT[k] || 0) + 1; });
      var horiz = Object.keys(rsT).some(function (k) { return rsT[k] === 3; }) && Object.keys(csT).some(function (k) { return csT[k] === 3 && Object.keys(csT).length === 3; });
      add(layerOf('board'), { type: 'ring', x: c.x, y: c.y, r0: 4, r1: cell * 3, sy: 0.45, life: 0.5, size: 9, c: hex(P[1]) });
      add(layerOf('board'), { type: 'ring', x: c.x, y: c.y, r0: 4, r1: cell * 2.2, life: 0.4, size: 5, c: '#ffffff' });
      flash(c.x, c.y, P[0], cell * 2.6, 0.35, 'board');
      add(layerOf('board'), { type: 'beam', x: c.x, y: c.y + cell * 1.4, len: cell * 4, size: cell * 0.38, c: hex(P[1]), life: 0.55 });
      add(stage, { type: 'beam', x: c.x, y: br.top + 4, len: br.top + 30, size: cell * 0.22, c: '#ffffff', life: 0.45 });
      shake(document.getElementById('boardWrap'), 7);
      void horiz;
    } else if (id === 'box3x3') {
      add(layerOf('board'), { type: 'cube', x: c.x, y: c.y, r0: cell * 1.9, r1: cell * 0.05, implode: true, life: 0.62, size: 3.5, rot: 0, vr: 9, cols: ['#ff8ac4', '#ffd54a', '#8af1ff', '#b38cff', '#9dff8a'] });
      add(layerOf('board'), { type: 'poly', x: c.x, y: c.y, sides: 4, r0: cell * 2.4, r1: cell * 0.2, life: 0.6, size: 4, rot: Math.PI / 4, vr: -4, c: hex(P[1]) });
      setTimeout(function () {
        flash(c.x, c.y, '#ffffff', cell * 4, 0.45, 'board'); flash(c.x, c.y, '#b38cff', cell * 3, 0.5);
        ring(c.x, c.y, '#ffffff', cell * 0.2, cell * 4.2, 0.55, 8, 'board'); ring(c.x, c.y, '#b38cff', cell * 0.2, cell * 5, 0.7, 5);
        for (var q = 0; q < N(30); q++) { var an = R() * TAU, sp = rr(200, 620); add(stage, { type: 'shard', x: c.x, y: c.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, g: 300, drag: 0.95, size: rr(5, 12), c: pick(['#ff8ac4', '#ffd54a', '#8af1ff', '#b38cff', '#ffffff']), life: rr(0.5, 1), rot: R() * 6, vr: rr(-14, 14) }); }
        shake(document.getElementById('boardWrap'), 9);
      }, 560);
    } else if (id === 'blob') {
      for (i = 0; i < 3; i++) (function (i) { setTimeout(function () { ring(c.x, c.y, P[i % 3], cell * 0.3, cell * (3.2 + i), 0.6, 7 - i, 'board'); }, i * 90); })(i);
      flash(c.x, c.y, P[0], cell * 3.2, 0.45, 'board'); flash(c.x, c.y, '#ffffff', cell * 1.4, 0.25, 'board');
      pts.forEach(function (q) { sparks(q.x, q.y, P, 5, 480, 'board', { g: 100 }); });
      burst(c.x, c.y, P.concat(['#ffffff']), 50, { speed: 8, star: true, g: 0.02 });
    }
  }
  function tether(a, b, el, n) {
    if (!a || !b) return;
    var P = pal(el), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, L = layerOf('board');
    var bend = Math.max(40, d * 0.45) * (R() < 0.5 ? 1 : -1);
    for (var i = 0; i < Math.max(1, N(3)); i++) add(L, { type: 'arc', x: a.x, y: a.y, x2: b.x, y2: b.y, qx: (a.x + b.x) / 2 + nx * bend * (1 + i * 0.15), qy: (a.y + b.y) / 2 + ny * bend * (1 + i * 0.15), size: 5 + Math.min(6, n || 2) - i * 1.5, c: hex(i === 1 ? '#ffffff' : P[i % 2]), life: 0.55 + i * 0.08, jit: 6 + i * 3 });
    flash(a.x, a.y, P[1], 60, 0.3, 'board'); flash(b.x, b.y, '#ffffff', 90, 0.35, 'board');
    ring(b.x, b.y, P[1], 10, 120 + (n || 2) * 20, 0.45, 5, 'board');
  }
  function crossShield(barEl, healCross) {
    if (!barEl) return;
    var p = el2pt(barEl), c = healCross ? '#9dff8a' : '#8af1ff';
    for (var i = 0; i < 3; i++) (function (i) { setTimeout(function () { add(stage, { type: 'poly', x: p.x, y: p.y, sides: 6, r0: p.w * 0.1, r1: p.w * (0.32 + i * 0.07), sy: 0.22, life: 0.9, size: 3, rot: 0, vr: 0.8, c: c, fill: 0.15 }); }, i * 120); })(i);
    flash(p.x, p.y, c, p.w * 0.5, 0.5);
  }
  function callout(x, y, id, el, extra) {
    var host = document.getElementById('patLayer'); if (!host) return null;
    var hb = host.getBoundingClientRect(), d = document.createElement('div');
    Array.prototype.forEach.call(host.querySelectorAll('.patcall'), function (o) { o.remove(); }); // v3: one callout at a time, kept inside the board
    d.className = 'patcall p-' + id; d.style.left = Math.max(78, Math.min(hb.width - 78, x - hb.left)) + 'px'; d.style.top = Math.max(30, Math.min(hb.height - 24, y - hb.top)) + 'px';
    d.style.setProperty('--c', pal(el)[0]); d.style.setProperty('--c2', pal(el)[1]);
    d.innerHTML = '<b>' + (PLABEL[id] || id) + '</b>' + (extra ? '<i>' + extra + '</i>' : '');
    host.appendChild(d); setTimeout(function () { d.remove(); }, 1500);
    return d;
  }
  function chainBanner(n) {
    var host = document.getElementById('patLayer'); if (!host) return;
    var d = document.createElement('div'); d.className = 'chainban c' + Math.min(5, n);
    d.innerHTML = '<small>PATTERN</small><b>CHAIN ×' + n + '!</b><i>DMG ×' + (1 + 0.2 * (n - 1)).toFixed(1) + '</i>';
    host.appendChild(d); setTimeout(function () { d.remove(); }, 1400);
  }

  // ---------------------------------------------------------------- quality setting
  function setQuality(v) {
    if (!QMAP[v]) return; quality = v;
    try { localStorage.setItem(KEY, v); } catch (e) { }
    document.documentElement.dataset.vfx = v;
    Array.prototype.forEach.call(document.querySelectorAll('select.vfx-sel'), function (s) { s.value = v; });
  }
  document.documentElement.dataset.vfx = quality;
  function selectHtml(id) { return '<select id="' + id + '" class="vfx-sel">' + ['ultra', 'high', 'reduced'].map(function (k) { return '<option value="' + k + '"' + (k === quality ? ' selected' : '') + '>' + k[0].toUpperCase() + k.slice(1) + '</option>'; }).join('') + '</select>'; }
  function injectPanel() {
    var pp = document.getElementById('pPanel'); if (!pp || document.getElementById('pp_vfx')) return;
    var h = document.createElement('div');
    h.innerHTML = '<h4>Visual effects</h4><div class="prow"><span>VFX Quality</span>' + selectHtml('pp_vfx') + '</div>';
    pp.insertBefore(h, pp.firstChild);
    document.getElementById('pp_vfx').addEventListener('change', function () { setQuality(this.value); });
  }
  document.addEventListener('DOMContentLoaded', injectPanel);

  return {
    pattern: pattern, tether: tether, crossShield: crossShield, callout: callout, chainBanner: chainBanner, PLABEL: PLABEL,
    burst: burst, burstAt: burstAt, ring: ring, flash: flash, star: star, sparks: sparks, shake: shake, hitStop: hitStop, number: number, banner: banner, cutIn: cutIn, bossEntrance: bossEntrance,
    trail: trail, detonate: detonate, tpa: tpa, rowSweep: rowSweep, wisp: wisp, charge: charge, fever: fever, orbWave: orbWave, nova: nova,
    spell: spell, slash: slash, healFx: healFx, ko: ko, loot: loot, bossAura: bossAura, impactFlash: impactFlash, ambient: ambient,
    summonBloom: summonBloom, stardust: stardust, eggCrack: eggCrack, setQuality: setQuality, selectHtml: selectHtml, injectPanel: injectPanel, getCutinMode: getCutinMode, setCutinMode: setCutinMode,
    get quality() { return quality; }, get q() { return calmMQ && calmMQ.matches ? 0.25 : Q(); }, get calm() { return !!(calmMQ && calmMQ.matches); }, battleShown: battleShown, get stats() { var o = {}; for (var k in layers) o[k] = layers[k].parts.length; o.running = running; o.ambient = amb; return o; }
  };
})();
