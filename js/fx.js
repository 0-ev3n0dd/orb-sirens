/* Orb Sirens v1.0 - combat VFX: particles, shake, hit-stop, damage numbers, banners, cut-ins. */
window.OSFX = (function () {
  'use strict';
  var cv = document.createElement('canvas'); cv.id = 'fxCanvas';
  document.body.appendChild(cv);
  var cx = cv.getContext('2d'), dpr = 1, parts = [], running = false;
  var reduce = false;
  function size() { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  size(); window.addEventListener('resize', size);
  function loop() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    cx.globalCompositeOperation = 'lighter';
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life -= 1 / 60;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
      var a = Math.min(1, p.life / p.max * 1.4);
      cx.globalAlpha = a; cx.fillStyle = p.c;
      if (p.ring) { cx.strokeStyle = p.c; cx.lineWidth = 3 * a; cx.beginPath(); cx.arc(p.x, p.y, p.r * (1 + (1 - p.life / p.max) * 4), 0, 6.283); cx.stroke(); }
      else if (p.star) { var s = p.r * a; cx.beginPath(); cx.moveTo(p.x, p.y - s * 2); cx.lineTo(p.x + s * 0.5, p.y - s * 0.5); cx.lineTo(p.x + s * 2, p.y); cx.lineTo(p.x + s * 0.5, p.y + s * 0.5); cx.lineTo(p.x, p.y + s * 2); cx.lineTo(p.x - s * 0.5, p.y + s * 0.5); cx.lineTo(p.x - s * 2, p.y); cx.lineTo(p.x - s * 0.5, p.y - s * 0.5); cx.fill(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.r * (0.4 + a * 0.6), 0, 6.283); cx.fill(); }
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    if (parts.length) requestAnimationFrame(loop); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
  function burst(x, y, color, n, o) {
    o = o || {}; n = Math.min(n || 16, 80);
    if (parts.length > 600) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, sp = (o.speed || 4) * (0.3 + Math.random());
      parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), g: o.g == null ? 0.12 : o.g, drag: 0.94, r: (o.size || 3) * (0.6 + Math.random()), c: Array.isArray(color) ? color[i % color.length] : color, life: (o.life || 0.7) * (0.6 + Math.random() * 0.6), max: o.life || 0.7, star: o.star && i % 3 === 0 });
    }
    if (o.ring) parts.push({ x: x, y: y, vx: 0, vy: 0, g: 0, drag: 1, r: o.ring, c: Array.isArray(color) ? color[0] : color, life: 0.45, max: 0.45, ring: true });
    kick();
  }
  function burstAt(el, color, n, o) {
    if (!el) return; var b = el.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height * 0.45, color, n, o);
  }
  function shake(el, power) {
    if (!el || reduce) return;
    power = power || 6;
    var t0 = performance.now(), dur = 260 + power * 20;
    (function f(now) {
      var p = (now - t0) / dur; if (p >= 1) { el.style.transform = ''; return; }
      var k = power * (1 - p);
      el.style.transform = 'translate(' + ((Math.random() * 2 - 1) * k).toFixed(1) + 'px,' + ((Math.random() * 2 - 1) * k).toFixed(1) + 'px)';
      requestAnimationFrame(f);
    })(t0);
  }
  function hitStop(ms) { return new Promise(function (r) { setTimeout(r, ms || 60); }); }
  // kind: '', crit, weak, resist, heal, hurt, shield, poison
  function number(container, el, text, kind, color) {
    container = container || document.body;
    var cb = container.getBoundingClientRect(), x = cb.width / 2, y = cb.height / 2;
    if (el) { var b = el.getBoundingClientRect(); x = b.left - cb.left + b.width / 2 + (Math.random() * 30 - 15); y = b.top - cb.top + b.height * 0.35 + (Math.random() * 14 - 7); }
    var d = document.createElement('div');
    d.className = 'dmgnum ' + (kind || '');
    var tag = kind === 'crit' ? 'CRIT!' : kind === 'weak' ? 'WEAK!' : kind === 'resist' ? 'RESIST' : kind === 'shield' ? 'SHIELDED' : kind === 'heal' ? 'HEAL' : kind === 'poison' ? 'POISON' : '';
    d.innerHTML = (tag ? '<i>' + tag + '</i>' : '') + '<b>' + text + '</b>';
    if (color) d.style.setProperty('--c', color);
    d.style.left = x + 'px'; d.style.top = y + 'px';
    container.appendChild(d);
    setTimeout(function () { d.remove(); }, 1300);
  }
  function banner(host, html, cls, ms) {
    var d = document.createElement('div'); d.className = 'fxbanner ' + (cls || ''); d.innerHTML = html;
    host.appendChild(d); setTimeout(function () { d.remove(); }, ms || 1400);
    return d;
  }
  function cutIn(host, portraitHtml, name, skill, color) {
    var d = document.createElement('div'); d.className = 'cutin';
    d.style.setProperty('--c', color || '#ff5fa2');
    d.innerHTML = '<div class="cutin-band"></div><div class="cutin-pic">' + portraitHtml + '</div><div class="cutin-text"><small>' + name + '</small><b>' + skill + '</b></div>';
    host.appendChild(d);
    return new Promise(function (r) { setTimeout(function () { d.classList.add('out'); }, 820); setTimeout(function () { d.remove(); r(); }, 1050); });
  }
  return { burst: burst, burstAt: burstAt, shake: shake, hitStop: hitStop, number: number, banner: banner, cutIn: cutIn };
})();
