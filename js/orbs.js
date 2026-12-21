/* Orb Sirens v2.2 - Orb effects & skyfall skills: effect-orb definitions, overlay art, clear VFX, skill riders, new heroines, awakenings. Loaded before game.js. */
(function () {
  'use strict';
  var D = window.OS_DATA, FXL = window.OSFX;
  if (D.ELEMENTS.indexOf('wild') < 0) D.ELEMENTS.push('wild');   // index 8
  D.EL.wild = { name: 'Prism', color: '#e6dcff', grad: ['#ffffff', '#cdbbff', '#5d49b0'] };
  var WILD = 8;
  // effect ids stored per cell in a parallel grid (0 = none)
  var KEYS = [null, 'enh', 'lock', 'bomb', 'spkr', 'spkc', 'cmb', 'chg', 'hb', 'shd', 'cln', 'gld'];
  var ID = {}; KEYS.forEach(function (k, i) { if (k) ID[k] = i; });
  // tuning constants shared with game.js and the pather
  var K = { enhPer: 0.10, enhCap: 2.0, cmbMax: 3, chgMax: 2, hbPer: 0.04, hbMax: 5, shdPer: 0.12, shdCap: 0.36, clnN: 3, clnMax: 6, gldGold: 0.5, gldXp: 0.5, blast: 0.10, skyCap: 0.6, wildMax: 4, skyMax: 0.6 };
  var DEF = {
    enh:  { name: 'Enhanced', icon: '✦', color: '#ffd23e', short: 'Enhanced orb', desc: 'Every Enhanced orb you match adds +10% damage (heal power for Heal orbs) for that element, up to +200%.' },
    lock: { name: 'Locked', icon: '🔒', color: '#aab8d0', short: 'Locked orb', desc: 'Anchored: enemies cannot convert or replace it, shuffles and board changes skip it, and skyfall flows around it. You can still drag it. Clearing it removes the lock.' },
    bomb: { name: 'Bomb', icon: '💣', color: '#ff6a2e', short: 'Bomb orb', desc: 'When matched it also destroys the 3×3 area around it. Blasted orbs add +0.1 ATK-base each to their element and can set off other bombs.' },
    spkr: { name: 'Spark ↔', icon: '↔', color: '#7fe9ff', short: 'Row spark orb', desc: 'When matched it also destroys its entire row (chains into other bombs and sparks).' },
    spkc: { name: 'Spark ↕', icon: '↕', color: '#7fe9ff', short: 'Column spark orb', desc: 'When matched it also destroys its entire column (chains into other bombs and sparks).' },
    cmb:  { name: 'Combo+', icon: '+1', color: '#59f0d0', short: 'Combo+ orb', desc: 'A match containing it counts as one extra combo (max +3 per turn). Extra combos do not count toward raid, world boss or tower combo checks.' },
    chg:  { name: 'Charge', icon: '⏩', color: '#c58bff', short: 'Charge orb', desc: 'When matched, every heroine skill charges 1 turn (max 2 per turn).' },
    hb:   { name: 'Heal-burst', icon: '♥', color: '#ff7ab8', short: 'Heal-burst orb', desc: 'When matched, restores 4% of team HP (max 5 per turn).' },
    shd:  { name: 'Shield', icon: '🛡', color: '#5aa8ff', short: 'Shield orb', desc: 'When matched, grants 12% damage reduction for the enemy turn per orb (max 36%).' },
    cln:  { name: 'Cleanse', icon: '❖', color: '#e9fff7', short: 'Cleanse orb', desc: 'When matched, converts up to 3 Jammer/Poison orbs on the board into the matched element (max 6 per turn).' },
    gld:  { name: 'Golden', icon: '●', color: '#ffc928', short: 'Golden orb', desc: 'When matched, grants bonus gold and XP worth half an enemy kill.' },
    wild: { name: 'Prism', icon: '◈', color: '#e6dcff', short: 'Prism (wild) orb', desc: 'Counts as any element (not Jammer or Poison) when forming a match. Never forms a match on its own. Counts as no orbs for raid element checks.' }
  };
  var ORDER = ['enh', 'lock', 'bomb', 'spkr', 'spkc', 'cmb', 'chg', 'hb', 'shd', 'cln', 'gld', 'wild'];

  // ---------------------------------------------------------------- drawing
  function star4(c, r, rot) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.38 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); }
  function badge(c, x, y, r, fill, stroke) {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = Math.max(1, r * 0.16); c.strokeStyle = stroke; c.stroke();
  }
  // r = orb radius in px. t = ms. Draws the animated overlay for one effect orb.
  function drawFx(c, x, y, r, fx, t, el) {
    var key = KEYS[fx]; if (!key) return;
    var d = DEF[key], col = d.color, p = 0.5 + 0.5 * Math.sin(t / 260), bx = x + r * 0.58, by = y + r * 0.58, br = r * 0.36, lw = Math.max(1.2, r * 0.12);
    c.save();
    switch (key) {
      case 'enh':
        c.shadowColor = col; c.shadowBlur = r * (0.5 + 0.5 * p);
        c.strokeStyle = 'rgba(255,214,70,' + (0.7 + 0.3 * p) + ')'; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r * 1.02, 0, 7); c.stroke();
        c.shadowBlur = 0;
        c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
        var sw = ((t / 900) % 2) - 0.5; var g = c.createLinearGradient(x - r + sw * r * 2.6, y - r, x - r + sw * r * 2.6 + r * 0.7, y + r);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,248,200,.65)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
        c.translate(x + r * 0.58, y - r * 0.58); c.fillStyle = '#fff3b0'; c.strokeStyle = '#d68a00'; c.lineWidth = r * 0.06; star4(c, r * (0.34 + 0.06 * p), t / 700); c.fill(); c.stroke();
        break;
      case 'lock':
        c.fillStyle = 'rgba(140,160,190,.28)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        c.setLineDash([r * 0.36, r * 0.2]); c.lineDashOffset = -t / 90 * 0; c.strokeStyle = '#d4deee'; c.lineWidth = lw * 1.15; c.beginPath(); c.arc(x, y, r * 1.0, 0, 7); c.stroke(); c.setLineDash([]);
        c.strokeStyle = '#5b6a82'; c.lineWidth = lw * 0.5; c.beginPath(); c.arc(x, y, r * 1.0 + lw * 0.65, 0, 7); c.stroke();
        badge(c, bx, by, br * 1.05, '#3b4660', '#dfe8f7');
        c.fillStyle = '#e8eefc'; c.fillRect(bx - br * 0.45, by - br * 0.05, br * 0.9, br * 0.62);
        c.strokeStyle = '#e8eefc'; c.lineWidth = br * 0.2; c.beginPath(); c.arc(bx, by - br * 0.08, br * 0.3, Math.PI, 0); c.stroke();
        c.fillStyle = '#3b4660'; c.beginPath(); c.arc(bx, by + br * 0.22, br * 0.1, 0, 7); c.fill();
        break;
      case 'bomb':
        c.strokeStyle = 'rgba(255,90,40,' + (0.35 + 0.5 * p) + ')'; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r * (1.02 + 0.08 * p), 0, 7); c.stroke();
        badge(c, x + r * 0.05, y + r * 0.1, r * 0.46, '#1b1722', '#ff8a4a');
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - r * 0.12, y - r * 0.08, r * 0.12, r * 0.07, -0.6, 0, 7); c.fill();
        c.strokeStyle = '#c9a36b'; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(x + r * 0.2, y - r * 0.28); c.quadraticCurveTo(x + r * 0.34, y - r * 0.58, x + r * 0.5, y - r * 0.5); c.stroke();
        var fl = 0.6 + 0.4 * Math.sin(t / 60);
        c.fillStyle = 'rgba(255,' + Math.round(150 + 90 * fl) + ',60,1)'; c.shadowColor = '#ffb040'; c.shadowBlur = r * 0.5; star4(c.save ? (c.translate(x + r * 0.5, y - r * 0.5), c) : c, r * (0.2 + 0.1 * fl), t / 120); c.fill();
        break;
      case 'spkr': case 'spkc':
        c.strokeStyle = 'rgba(127,233,255,.9)'; c.lineWidth = lw * 0.8; c.shadowColor = '#7fe9ff'; c.shadowBlur = r * 0.45;
        var seed = Math.floor(t / 110);
        for (var a = 0; a < 3; a++) {
          var ang = (seed * 1.7 + a * 2.1) % (Math.PI * 2), x0 = x + Math.cos(ang) * r * 1.02, y0 = y + Math.sin(ang) * r * 1.02;
          c.beginPath(); c.moveTo(x0, y0);
          for (var s = 1; s <= 3; s++) { var aa = ang + (s * 0.22) * (a % 2 ? 1 : -1), rr2 = r * (1.02 + (s % 2 ? 0.14 : -0.04)); c.lineTo(x + Math.cos(aa) * rr2, y + Math.sin(aa) * rr2); }
          c.stroke();
        }
        c.shadowBlur = 0;
        badge(c, x, y, r * 0.42, 'rgba(20,40,70,.82)', '#bff6ff');
        c.fillStyle = '#e8fbff'; c.strokeStyle = '#e8fbff'; c.lineWidth = r * 0.1; c.lineCap = 'round';
        var v = key === 'spkc', m = r * 0.26;
        c.beginPath(); if (v) { c.moveTo(x, y - m); c.lineTo(x, y + m); } else { c.moveTo(x - m, y); c.lineTo(x + m, y); } c.stroke();
        for (var sd = -1; sd <= 1; sd += 2) { c.beginPath(); if (v) { c.moveTo(x, y + sd * m * 1.28); c.lineTo(x - m * 0.5, y + sd * m * 0.6); c.lineTo(x + m * 0.5, y + sd * m * 0.6); } else { c.moveTo(x + sd * m * 1.28, y); c.lineTo(x + sd * m * 0.6, y - m * 0.5); c.lineTo(x + sd * m * 0.6, y + m * 0.5); } c.closePath(); c.fill(); }
        break;
      case 'cmb':
        c.strokeStyle = 'rgba(89,240,208,.85)'; c.lineWidth = lw * 0.7; c.beginPath(); c.arc(x, y, r * 1.02, 0, 7); c.stroke();
        for (var o = 0; o < 2; o++) { var oa = t / 380 + o * Math.PI; c.fillStyle = '#e8fff9'; c.shadowColor = col; c.shadowBlur = r * 0.4; c.beginPath(); c.arc(x + Math.cos(oa) * r * 1.02, y + Math.sin(oa) * r * 1.02, r * 0.11, 0, 7); c.fill(); }
        c.shadowBlur = 0; badge(c, bx, by, br * 1.12, '#0f6a5c', '#bfffee');
        c.fillStyle = '#ffffff'; c.font = 'bold ' + Math.round(br * 1.1) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+1', bx, by + br * 0.06);
        break;
      case 'chg':
        c.strokeStyle = 'rgba(197,139,255,.95)'; c.lineWidth = lw * 1.1; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = r * 0.35;
        var rot = t / 500; c.beginPath(); c.arc(x, y, r * 1.02, rot, rot + Math.PI * 1.2); c.stroke();
        c.shadowBlur = 0; badge(c, bx, by, br * 1.1, '#4a2a86', '#e3ccff');
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx - br * 0.55, by - br * 0.45); c.lineTo(bx - br * 0.02, by); c.lineTo(bx - br * 0.55, by + br * 0.45); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(bx + br * 0.02, by - br * 0.45); c.lineTo(bx + br * 0.55, by); c.lineTo(bx + br * 0.02, by + br * 0.45); c.closePath(); c.fill();
        break;
      case 'hb':
        c.strokeStyle = 'rgba(255,122,184,' + (0.9 - 0.5 * p) + ')'; c.lineWidth = lw * 0.8; c.beginPath(); c.arc(x, y, r * (1.02 + 0.12 * p), 0, 7); c.stroke();
        badge(c, bx, by, br * 1.1, '#b01f69', '#ffd0e8');
        c.fillStyle = '#fff'; c.fillRect(bx - br * 0.15, by - br * 0.5, br * 0.3, br); c.fillRect(bx - br * 0.5, by - br * 0.15, br, br * 0.3);
        break;
      case 'shd':
        c.strokeStyle = 'rgba(110,180,255,.95)'; c.lineWidth = lw * 0.9; c.beginPath();
        for (var h = 0; h < 6; h++) { var ha = Math.PI / 6 + h * Math.PI / 3 + t / 2500; c.lineTo(x + Math.cos(ha) * r * 1.08, y + Math.sin(ha) * r * 1.08); } c.closePath(); c.stroke();
        badge(c, bx, by, br * 1.1, '#1f4f9e', '#cfe4ff');
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx - br * 0.5, by - br * 0.45); c.lineTo(bx + br * 0.5, by - br * 0.45); c.lineTo(bx + br * 0.45, by + br * 0.1); c.quadraticCurveTo(bx, by + br * 0.7, bx - br * 0.45, by + br * 0.1); c.closePath(); c.fill();
        break;
      case 'cln':
        c.strokeStyle = 'rgba(233,255,247,.9)'; c.lineWidth = lw * 0.6; c.setLineDash([r * 0.12, r * 0.16]); c.beginPath(); c.arc(x, y, r * 1.04, t / 600, t / 600 + 7); c.stroke(); c.setLineDash([]);
        for (var q = 0; q < 3; q++) { var qa = t / 700 + q * 2.1, tw = 0.5 + 0.5 * Math.sin(t / 150 + q * 2); c.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.6 * tw) + ')'; c.save(); c.translate(x + Math.cos(qa) * r * 0.72, y + Math.sin(qa) * r * 0.72); star4(c, r * 0.16 * (0.6 + tw), 0); c.fill(); c.restore(); }
        badge(c, bx, by, br * 1.05, '#12806b', '#e9fff7');
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx, by - br * 0.55); c.quadraticCurveTo(bx + br * 0.6, by + br * 0.05, bx, by + br * 0.55); c.quadraticCurveTo(bx - br * 0.6, by + br * 0.05, bx, by - br * 0.55); c.fill();
        break;
      case 'gld':
        c.shadowColor = '#ffd23e'; c.shadowBlur = r * 0.6; c.strokeStyle = 'rgba(255,205,60,.95)'; c.lineWidth = lw * 1.2; c.beginPath(); c.arc(x, y, r * 1.02, 0, 7); c.stroke(); c.shadowBlur = 0;
        badge(c, bx, by, br * 1.1, '#e0a010', '#fff0a0');
        c.fillStyle = '#fff3b0'; c.font = 'bold ' + Math.round(br * 1.2) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('G', bx, by + br * 0.05);
        var tw2 = (t / 800) % 1; c.fillStyle = 'rgba(255,255,255,' + (1 - tw2) + ')'; c.save(); c.translate(x - r * 0.5, y - r * 0.6 + tw2 * r * 0.3); star4(c, r * 0.2 * (1 - tw2 * 0.4), 0); c.fill(); c.restore();
        break;
    }
    c.restore();
  }
  // the wild orb is its own element index; this draws its animated rainbow ring + facet
  function drawWild(c, x, y, r, t) {
    var cols = ['#ff4d3a', '#ffcf2e', '#3fcf4a', '#2b8cff', '#a24bff', '#ff6fb5'];
    c.save(); c.lineWidth = Math.max(1.5, r * 0.14); c.lineCap = 'butt';
    for (var i = 0; i < 6; i++) { var a0 = t / 900 + i * Math.PI / 3; c.strokeStyle = cols[i]; c.beginPath(); c.arc(x, y, r * 1.02, a0, a0 + Math.PI / 3 + 0.02); c.stroke(); }
    var tw = 0.5 + 0.5 * Math.sin(t / 200); c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.4 * tw) + ')'; c.translate(x, y); c.rotate(t / 1200); star4(c, r * 0.5, 0); c.fill();
    c.restore();
  }
  // sky buff tint around a freshly fallen orb
  function drawTint(c, x, y, r, color, k, t, falling) {
    c.save(); c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 1.35);
    g.addColorStop(0, color + '00'); g.addColorStop(0.65, color + Math.round(70 * k + 20).toString(16).padStart(2, '0')); g.addColorStop(1, color + '00');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.4, 0, 7); c.fill();
    if (falling) {
      var tg = c.createLinearGradient(x, y - r * 3.2, x, y); tg.addColorStop(0, color + '00'); tg.addColorStop(1, color + 'aa');
      c.fillStyle = tg; c.fillRect(x - r * 0.55, y - r * 3.2, r * 1.1, r * 3.2);
    }
    c.globalCompositeOperation = 'source-over';
    var sp = (t / 400) % 1; c.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - sp) * k) + ')'; c.save(); c.translate(x + Math.sin(t / 300 + x) * r * 0.5, y - r * 0.8 + sp * r * 0.9); star4(c, r * 0.16, 0); c.fill(); c.restore();
    c.restore();
  }
  var iconCache = {};
  function icon(key, size, elColor) {
    var ck = key + ':' + size + ':' + (elColor || ''); if (iconCache[ck]) return iconCache[ck];
    size = size || 56; var cv = document.createElement('canvas'); cv.width = cv.height = size * 2; var c = cv.getContext('2d'), r = size * 0.78;
    c.translate(size, size);
    var col = elColor || (key === 'wild' ? '#cdbbff' : '#ff6a8a');
    var g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, col); g.addColorStop(1, '#2a1038');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.92, 0, 7); c.fill();
    c.lineWidth = r * 0.06; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke();
    if (key === 'wild') drawWild(c, 0, 0, r * 0.92, 600); else drawFx(c, 0, 0, r * 0.92, ID[key], 400);
    var url = cv.toDataURL('image/png'); iconCache[ck] = url; return url;
  }

  // ---------------------------------------------------------------- clear-time VFX (client coordinates)
  function vfxClear(key, pt, cw, el) {
    if (!FXL) return;
    var col = (DEF[key] && DEF[key].color) || '#fff';
    switch (key) {
      case 'enh': FXL.star(pt.x, pt.y, '#fff3b0', cw * 1.7, 0.55, 'board'); FXL.burst(pt.x, pt.y, ['#ffd23e', '#fff3b0'], 12, { speed: 3.4, star: true, layer: 'board' }); FXL.ring(pt.x, pt.y, '#ffd23e', cw * 0.3, cw * 1.3, 0.5, 4, 'board'); break;
      case 'lock': FXL.burst(pt.x, pt.y, ['#dfe8f7', '#8fa0bd'], 14, { speed: 4, spark: true, layer: 'board', g: 0.2 }); FXL.ring(pt.x, pt.y, '#dfe8f7', cw * 0.3, cw * 1.1, 0.4, 5, 'board'); break;
      case 'bomb': FXL.flash(pt.x, pt.y, '#ffb04a', cw * 3.4, 0.4, 'board'); FXL.ring(pt.x, pt.y, '#ff6a2e', cw * 0.3, cw * 2.2, 0.5, 8, 'board'); FXL.sparks(pt.x, pt.y, ['#ff6a2e', '#ffd27a', '#ffffff'], 26, 560, 'board', { g: 0 }); FXL.shake(document.getElementById('view-battle'), 8); break;
      case 'spkr': case 'spkc': FXL.flash(pt.x, pt.y, '#bff6ff', cw * 2.2, 0.3, 'board'); FXL.sparks(pt.x, pt.y, ['#7fe9ff', '#ffffff'], 18, 640, 'board', { g: 0 }); FXL.ring(pt.x, pt.y, '#7fe9ff', cw * 0.3, cw * 1.5, 0.35, 5, 'board'); break;
      case 'cmb': FXL.ring(pt.x, pt.y, '#59f0d0', cw * 0.3, cw * 1.8, 0.55, 4, 'board'); FXL.ring(pt.x, pt.y, '#ffffff', cw * 0.2, cw * 1.2, 0.4, 2, 'board'); FXL.burst(pt.x, pt.y, ['#59f0d0', '#ffffff'], 10, { speed: 3, layer: 'board' }); break;
      case 'chg': FXL.burst(pt.x, pt.y, ['#c58bff', '#ffffff'], 14, { speed: 3.5, spark: true, up: 2, layer: 'board' }); FXL.ring(pt.x, pt.y, '#c58bff', cw * 0.3, cw * 1.4, 0.45, 4, 'board'); break;
      case 'hb': FXL.burst(pt.x, pt.y, ['#ff7ab8', '#ffd0e8'], 14, { speed: 3, up: 2.5, star: true, layer: 'board' }); FXL.ring(pt.x, pt.y, '#ff7ab8', cw * 0.3, cw * 1.6, 0.5, 5, 'board'); break;
      case 'shd': FXL.ring(pt.x, pt.y, '#6eb4ff', cw * 0.3, cw * 1.7, 0.5, 6, 'board'); FXL.burst(pt.x, pt.y, ['#6eb4ff', '#ffffff'], 12, { speed: 3, layer: 'board' }); break;
      case 'cln': FXL.burst(pt.x, pt.y, ['#e9fff7', '#ffffff', '#7ff0cf'], 18, { speed: 3.2, star: true, layer: 'board' }); FXL.ring(pt.x, pt.y, '#e9fff7', cw * 0.3, cw * 2, 0.55, 3, 'board'); break;
      case 'gld': FXL.burst(pt.x, pt.y, ['#ffd23e', '#fff3b0', '#ffffff'], 18, { speed: 4, star: true, up: 3, g: 0.2, layer: 'board' }); FXL.star(pt.x, pt.y, '#ffd23e', cw * 1.4, 0.5, 'board'); break;
      case 'wild': FXL.burst(pt.x, pt.y, ['#ff4d3a', '#ffcf2e', '#3fcf4a', '#2b8cff', '#a24bff', '#ff6fb5'], 22, { speed: 4, star: true, layer: 'board' }); FXL.ring(pt.x, pt.y, '#ffffff', cw * 0.3, cw * 1.8, 0.5, 4, 'board'); break;
    }
  }

  // ---------------------------------------------------------------- skill riders
  // fx entry kinds: sky {el,pct,turns} | skyfx {fx,pct,turns,el?} | cut {what:'jp'|'heal',pct,turns} | orb {fx,n,from?} | wild {n}
  function elN(a) { return a.map(function (e) { return D.EL[e].name; }).join(' & '); }
  function describe(list) {
    return (list || []).map(function (f) {
      switch (f.k) {
        case 'sky': return 'Skyfall: +' + f.pct + '% ' + elN(f.el) + ' orbs for ' + f.turns + ' turns.';
        case 'skyfx': return 'Skyfall: +' + f.pct + '% new orbs become ' + DEF[f.fx].name + (f.el ? ' (' + elN(f.el) + ' only)' : '') + ' for ' + f.turns + ' turns.';
        case 'cut': return f.what === 'heal' ? 'Heal-orb skyfall −' + f.pct + '% for ' + f.turns + ' turns.' : 'Enemy Jammer/Poison orbs −' + f.pct + '% for ' + f.turns + ' turns.';
        case 'orb': return 'Makes ' + f.n + (f.from ? ' ' + elN(f.from) : '') + ' orb' + (f.n > 1 ? 's' : '') + ' ' + DEF[f.fx].name + '.';
        case 'wild': return 'Turns ' + f.n + ' random orb' + (f.n > 1 ? 's' : '') + ' into Prism (wild) orbs.';
      }
      return '';
    }).join(' ');
  }
  var sky = function (el, pct, turns) { return { k: 'sky', el: el, pct: pct, turns: turns }; };
  var skyfx = function (fx, pct, turns, el) { return { k: 'skyfx', fx: fx, pct: pct, turns: turns, el: el || null }; };
  var cut = function (what, pct, turns) { return { k: 'cut', what: what, pct: pct, turns: turns }; };
  var orb = function (fx, n, from) { return { k: 'orb', fx: fx, n: n, from: from || null }; };
  var wild = function (n) { return { k: 'wild', n: n }; };
  var RIDERS = {
    akane: [sky(['fire'], 15, 2)], shizuku: [sky(['water'], 15, 2)], midori: [sky(['wood'], 15, 2)], sunny: [sky(['light'], 15, 2)], noire: [sky(['dark'], 15, 2)],
    fern: [orb('hb', 3, ['heal'])], rin: [orb('enh', 4, ['fire'])], marina: [sky(['water'], 20, 3), orb('enh', 3, ['water'])], sakura: [skyfx('enh', 25, 2)],
    hikari: [orb('shd', 3, ['light'])], yoru: [sky(['dark'], 25, 3), cut('jp', 40, 3)], kagura: [sky(['fire'], 20, 3), orb('enh', 5, ['fire'])],
    ondine: [sky(['water'], 20, 3), orb('hb', 4, ['heal'])], lumi: [wild(2), sky(['light'], 20, 3)], lilith: [orb('bomb', 2, ['dark'])],
    tsubaki: [orb('lock', 3, ['fire'])], hana: [orb('cln', 3, ['wood']), cut('jp', 50, 3)], aurelia: [orb('enh', 5, ['light'])],
    nerissa: [sky(['water'], 25, 3), orb('cmb', 2, ['water'])], valka: [orb('bomb', 2, ['fire'])], sylvie: [sky(['wood'], 25, 3), skyfx('enh', 20, 3, ['wood'])],
    nocturne: [orb('lock', 4, ['dark'])], yukihime: [orb('gld', 2, ['water']), orb('enh', 3, ['water'])], momiji: [orb('gld', 3, ['fire'])],
    stella: [orb('cmb', 3, ['light'])], brynja: [orb('shd', 3, ['wood']), orb('lock', 3, ['wood'])], ayane: [orb('lock', 4, ['dark']), cut('jp', 40, 3)],
    kaede: [sky(['wood'], 20, 2)], coralie: [orb('cln', 2, ['water']), orb('hb', 3, ['heal'])], mira: [orb('spkr', 2, ['fire'])],
    vesper: [wild(2)], pia: [orb('gld', 2, ['light'])], tamaki: [orb('chg', 2, ['fire'])], ren: [cut('jp', 40, 3), orb('chg', 2, ['dark'])]
  };
  Object.keys(RIDERS).forEach(function (id) {
    var h = D.HEROES.filter(function (x) { return x.id === id; })[0]; if (!h) return;
    h.skill.fx = RIDERS[id]; h.skill.baseDesc = h.skill.desc; h.skill.desc = h.skill.desc + ' ' + describe(RIDERS[id]);
  });

  // ---------------------------------------------------------------- new heroines (all adults), support skills
  var NEW = [
    { id: 'saffron', art: 'assets/heroes/saffron.webp', name: 'Saffron', title: 'Spice-Market Dancer', rarity: 4, el: 'fire', hp: 610, atk: 148, rcv: 34,
      bio: 'A 26-year-old dancer whose veils are mostly rumor. She haggles with her hips and has never lost a negotiation.',
      skill: { name: 'Saffron Swirl', type: 'support', cd: 6, fx: [sky(['fire'], 30, 3), orb('enh', 4, ['fire'])] },
      lead: { name: 'Spice Rush', el: 'fire', atk: 1.8, sky: { el: ['fire'], pct: 10 } }, aw: ['tpa', 'te', 'row', 'sb'],
      look: { hair: '#e8541c', style: 'long', eyes: '#ffd000', skin: '#d9a07a', outfit: '#8a1a24', acc: 'band' }, lines: ['Haggle with me? Bold. I like bold.', 'The veil stays on. The dance does not.', 'Name your price, darling. For you? A discount.'] },
    { id: 'perla', art: 'assets/heroes/perla.webp', name: 'Perla', title: 'Pearl-Diver Idol', rarity: 5, el: 'water', hp: 910, atk: 222, rcv: 54,
      bio: 'A 28-year-old diver turned idol who sings underwater and invoices for the bubbles. Pearls are her love language.',
      skill: { name: 'Tidal Shimmer', type: 'support', cd: 9, fx: [sky(['water'], 35, 3), orb('cmb', 2, ['water'])] },
      lead: { name: 'Pearl Tide', el: 'water', atk: 2, hp: 1.3, sky: { el: ['water'], pct: 12 } }, aw: ['tpa', 'heal', 'combo7', 'te'],
      look: { hair: '#7ee8ff', style: 'twin', eyes: '#2b6bff', skin: '#f5dccb', outfit: '#ffffff', acc: 'shell' }, lines: ['Take a breath. Okay, now watch me hold mine.', 'I found a pearl. It looked lonely. So I kept it. Like you.', 'Encore means one more dive. Together?'] },
    { id: 'juniper', art: 'assets/heroes/juniper.webp', name: 'Juniper', title: 'Greenwood Ranger', rarity: 4, el: 'wood', hp: 620, atk: 142, rcv: 44,
      bio: 'A 27-year-old ranger whose cloak is mostly leaves and confidence. She tracks monsters and, occasionally, people she likes.',
      skill: { name: 'Thorn Volley', type: 'support', cd: 7, fx: [orb('spkc', 2, ['wood']), cut('jp', 50, 3)] },
      lead: { name: 'Greenwood Guard', el: 'wood', atk: 1.7, hp: 1.2, cut: 20 }, aw: ['tpa', 'heal', 'te', 'sb'],
      look: { hair: '#3a7a3a', style: 'pony', eyes: '#d6ff6a', skin: '#e8c4a0', outfit: '#4a6a2a', acc: 'flower' }, lines: ['Quiet. You step like a bard. Cute.', 'I left you a trail of berries. Follow it, okay?', 'The forest keeps secrets. So do I. Mostly.'] },
    { id: 'prisma', art: 'assets/heroes/prisma.webp', name: 'Prisma', title: 'Rainbow Arcade Idol', rarity: 5, el: 'light', hp: 880, atk: 218, rcv: 58,
      bio: 'A 24-year-old arcade idol who hits every high score and every high note. Her fan club has a loyalty card.',
      skill: { name: 'Rainbow Encore', type: 'support', cd: 10, fx: [wild(3), sky(['light'], 25, 3)] },
      lead: { name: 'Prism Stage', el: null, rcv: 1.3, rainbow: [3, 2.5], sky: { el: ['fire', 'water', 'wood', 'light', 'dark'], pct: 4 } }, aw: ['heal', 'combo7', 'te', 'sb'],
      look: { hair: '#ffb6f0', style: 'twin', eyes: '#6ad0ff', skin: '#ffeede', outfit: '#ffffff', acc: 'star' }, lines: ['Insert coin. Insert heart. Press start!', 'High score? Mine. Your heart? ...Also mine, probably.', 'Player two just joined. Please stay.'] },
    { id: 'morrigan', art: 'assets/heroes/morrigan.webp', name: 'Morrigan', title: 'Crow Court Mistress', rarity: 5, el: 'dark', hp: 890, atk: 238, rcv: 32,
      bio: 'A 31-year-old mistress of a court of crows, with a velvet voice and a sharp sense of humor. She collects shiny things, including you.',
      skill: { name: 'Carrion Blast', type: 'support', cd: 10, fx: [orb('bomb', 3, ['dark']), orb('lock', 3, ['dark']), skyfx('enh', 30, 2)] },
      lead: { name: 'Court of Crows', el: 'dark', atk: 2.2, sky: { el: ['dark'], pct: 12 }, skyfx: { fx: 'enh', pct: 8 } }, aw: ['tpa', 'row', 'combo7', 'te'],
      look: { hair: '#2a1a3a', style: 'long', eyes: '#ff4aa0', skin: '#f3dcea', outfit: '#1a0f26', acc: 'witch' }, lines: ['Kneel? No. Sit. The crows approve.', 'You brought me a shiny thing. Yourself. Acceptable.', 'The court has a vacancy. Consort. Interested?'] }
  ];
  NEW.forEach(function (h) { h.skill.desc = describe(h.skill.fx); if (!D.HEROES.some(function (x) { return x.id === h.id; })) D.HEROES.push(h); });

  // ---------------------------------------------------------------- leader skyfall riders (passive, whole battle)
  D.HEROES.forEach(function (h) {
    if (!h.lead) return;
    if (h.rarity >= 4 && !h.lead.sky && h.el) h.lead.sky = { el: [h.el], pct: h.rarity >= 5 ? 12 : 8 };
  });
  var LEAD_X = { sakura: { skyfx: { fx: 'enh', pct: 12 } }, kagura: { skyfx: { fx: 'enh', pct: 8 } }, tsubaki: { skyfx: { fx: 'enh', pct: 8 } }, hana: { cut: 40 }, fern: { cut: 25 },
    brynja: { cut: 30 }, aurelia: { skyfx: { fx: 'shd', pct: 6 } }, hikari: { skyfx: { fx: 'hb', pct: 8 } }, lumi: { skyfx: { fx: 'cmb', pct: 6 }, sky: { el: ['light', 'heal'], pct: 8 } },
    ondine: { skyfx: { fx: 'chg', pct: 6 } }, lilith: { skyfx: { fx: 'bomb', pct: 5 } }, nocturne: { cut: 35 }, valka: { skyfx: { fx: 'bomb', pct: 5 } }, stella: { skyfx: { fx: 'cmb', pct: 6 } } };
  Object.keys(LEAD_X).forEach(function (id) { var h = D.HEROES.filter(function (x) { return x.id === id; })[0]; if (h && h.lead) for (var k in LEAD_X[id]) h.lead[k] = LEAD_X[id][k]; });

  // ---------------------------------------------------------------- awakenings
  D.AWAKE.skyel = { icon: '☄', name: 'Elemental Draw', desc: '+4% skyfall of her own element (team-wide, stacks)' };
  D.AWAKE.enhsky = { icon: '✧', name: 'Radiant Fall', desc: '+3% chance that new skyfall orbs are Enhanced (stacks)' };
  D.AWAKE.purify = { icon: '❖', name: 'Purity Ward', desc: 'Enemy Jammer/Poison orbs −12% each (stacks, max −75%)' };
  D.AWAKE.fxpow = { icon: '✦', name: 'Orb Mastery', desc: 'Enhanced orbs hit 20% harder (stacks)' };
  var AWADD = { fire: ['skyel', 'fxpow'], water: ['skyel', 'purify'], wood: ['purify', 'skyel'], light: ['enhsky', 'fxpow'], dark: ['fxpow', 'skyel'] };
  D.HEROES.forEach(function (h) {
    if (!h.aw) return;
    if (h.aw.indexOf('skyel') >= 0 || h.aw.indexOf('fxpow') >= 0 || h.aw.indexOf('purify') >= 0 || h.aw.indexOf('enhsky') >= 0) return;
    var add = AWADD[h.el] || AWADD.fire;
    while (h.aw.length < 4) h.aw.push('te');   // keep legacy lists at least 4 long so the new ones sit on Limit levels
    h.aw = h.aw.concat(add);
  });
  NEW.forEach(function (n) { var h = D.HEROES.filter(function (x) { return x.id === n.id; })[0]; if (h && !h.lines) h.lines = n.lines; });

  // which heroines grant what (for the Codex and tooltips)
  function sources(key) {
    var out = [];
    D.HEROES.forEach(function (h) {
      var hit = (h.skill.fx || []).some(function (f) { return (f.k === 'orb' && f.fx === key) || (f.k === 'skyfx' && f.fx === key) || (f.k === 'wild' && key === 'wild'); }) || (h.lead && h.lead.skyfx && h.lead.skyfx.fx === key);
      if (hit) out.push(h.name);
    });
    return out;
  }
  function skyHeroes(el) {
    var out = [];
    D.HEROES.forEach(function (h) {
      var act = (h.skill.fx || []).some(function (f) { return f.k === 'sky' && f.el.indexOf(el) >= 0; }), lead = h.lead && h.lead.sky && h.lead.sky.el.indexOf(el) >= 0;
      if (act) out.push(h.name + ' (skill)'); else if (lead) out.push(h.name + ' (leader)');
    });
    return out;
  }
  function cutHeroes() {
    var out = [];
    D.HEROES.forEach(function (h) { if ((h.skill.fx || []).some(function (f) { return f.k === 'cut'; }) || (h.lead && h.lead.cut)) out.push(h.name); });
    return out;
  }
  window.OSOrbs = { KEYS: KEYS, ID: ID, K: K, DEF: DEF, ORDER: ORDER, WILD: WILD, drawFx: drawFx, drawWild: drawWild, drawTint: drawTint, icon: icon, vfxClear: vfxClear, describe: describe, sources: sources, skyHeroes: skyHeroes, cutHeroes: cutHeroes, RIDERS: RIDERS, NEW_IDS: NEW.map(function (n) { return n.id; }) };
})();
