/* Orb Sirens - placeholder art. Swap in real portraits by setting hero.art in data.js. */
window.OS_ART = (function () {
  var D = window.OS_DATA;
  var uid = 0;
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function accessory(acc, L) {
    switch (acc) {
      case 'horns': return '<path d="M34 26 L30 8 L40 22Z M66 26 L70 8 L60 22Z" fill="#ffe9c0" stroke="#a87b40" stroke-width="1"/>';
      case 'demon': return '<path d="M33 27 Q22 18 26 6 Q32 18 40 22Z M67 27 Q78 18 74 6 Q68 18 60 22Z" fill="#2a0a1a"/>' +
        '<path d="M8 70 Q2 50 14 44 Q12 58 22 64Z M92 70 Q98 50 86 44 Q88 58 78 64Z" fill="#3a0c2a" opacity=".9"/>';
      case 'halo': return '<ellipse cx="50" cy="10" rx="17" ry="4.5" fill="none" stroke="#ffe36b" stroke-width="3"/>' +
        '<path d="M10 86 Q0 60 16 48 Q14 68 24 78Z M90 86 Q100 60 84 48 Q86 68 76 78Z" fill="#fff" opacity=".9"/>';
      case 'crown': return '<path d="M36 22 L38 10 L44 17 L50 7 L56 17 L62 10 L64 22Z" fill="#ffd54a" stroke="#a86b00" stroke-width="1"/>';
      case 'bunny': return '<path d="M38 24 Q30 -4 40 2 Q44 8 43 23Z M62 24 Q70 -4 60 2 Q56 8 57 23Z" fill="#111"/>' +
        '<path d="M39 20 Q34 4 40 5 Q42 10 41.5 20Z M61 20 Q66 4 60 5 Q58 10 58.5 20Z" fill="#ff9ac8"/>';
      case 'witch': return '<path d="M20 28 Q50 18 80 28 Q70 22 62 20 L52 -2 Q48 6 40 20 Q30 22 20 28Z" fill="#2a103f" stroke="#a24bff" stroke-width="1"/>';
      case 'hat': return '<path d="M18 26 Q50 12 82 26 Q76 16 66 14 Q50 4 34 14 Q24 16 18 26Z" fill="#3a2414"/><circle cx="50" cy="15" r="3" fill="#fff"/>';
      case 'flower': return '<g transform="translate(68 26)"><circle r="3" fill="#ffe36b"/><circle cx="-4" r="3" fill="#ff8ac4"/><circle cx="4" r="3" fill="#ff8ac4"/><circle cy="-4" r="3" fill="#ff8ac4"/><circle cy="4" r="3" fill="#ff8ac4"/><circle r="2.2" fill="#ffe36b"/></g>';
      case 'shell': return '<path d="M64 24 Q70 16 76 24 Q70 28 64 24Z" fill="#ffd0e6" stroke="#e07aa8" stroke-width=".8"/>';
      case 'star': return '<path d="M70 22 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z" fill="#ffe36b"/>';
      case 'band': return '<rect x="29" y="29" width="42" height="4" rx="2" fill="#2a2a3a"/><rect x="45" y="28.5" width="10" height="5" rx="1" fill="#c0c0d0"/>';
      case 'maid': return '<path d="M34 25 Q50 16 66 25 Q60 22 56 23 Q50 19 44 23 Q40 22 34 25Z" fill="#fff" stroke="#ddd" stroke-width=".6"/>';
      case 'ears': return '<path d="M30 48 L14 38 L31 55Z M70 48 L86 38 L69 55Z" fill="' + L.skin + '" stroke="' + shade(L.skin, -40) + '" stroke-width=".8"/>';
      case 'mic': return '<path d="M78 92 L84 70" stroke="#ccc" stroke-width="2"/><circle cx="85" cy="67" r="4" fill="#ff8ac4"/>';
      default: return '';
    }
  }

  // v2.6.1: cache-bust hero art so refreshed portraits load immediately
  function artVer() { return (window.OSCore && window.OSCore.VERSION) || '3.1.1'; }
  function bust(src) {
    if (!src || /^(data:|blob:)/.test(src) || /[?&]v=/.test(src)) return src;
    return src + (src.indexOf('?') >= 0 ? '&' : '?') + 'v=' + artVer();
  }

  function resolveHeroId(idOrHero) {
    if (!idOrHero) return '';
    if (typeof idOrHero === 'string') return idOrHero;
    if (idOrHero.id) return idOrHero.id;
    if (idOrHero.art) {
      var m = String(idOrHero.art).match(/assets\/heroes\/([^/.?]+)/);
      if (m) return m[1];
    }
    return '';
  }

  function heroImgSrc(idOrHero) {
    if (idOrHero && typeof idOrHero === 'object' && idOrHero.art) return bust(idOrHero.art);
    var id = resolveHeroId(idOrHero);
    return id ? bust('assets/heroes/' + id + '.webp') : '';
  }

  function heroBgSrc(idOrHero) {
    var id = resolveHeroId(idOrHero);
    return id ? bust('assets/hero-bg/' + id + '.jpg') : '';
  }

  function portrait(hero) {
    if (hero && hero.art) {
      var bg = heroBgSrc(hero);
      var st = bg ? ' style="background-image:url(\'' + bg + '\');background-size:cover;background-position:50% 30%"' : '';
      return '<img class="h-fg" src="' + bust(hero.art) + '" alt="' + (hero.name || '') + '" draggable="false"' + st + '>';
    }
    var L = hero.look, id = 'p' + (uid++);
    var el = D.EL[hero.el];
    var hairD = shade(L.hair, -45), hairL = shade(L.hair, 40);
    var s = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs><radialGradient id="' + id + 'b" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="' + el.grad[0] + '"/><stop offset=".55" stop-color="' + el.grad[1] + '"/><stop offset="1" stop-color="' + el.grad[2] + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hairL + '"/><stop offset="1" stop-color="' + hairD + '"/></linearGradient></defs>';
    s += '<rect width="100" height="100" fill="url(#' + id + 'b)"/>';
    // sparkles
    s += '<g fill="#fff" opacity=".5"><circle cx="12" cy="14" r="1.5"/><circle cx="88" cy="20" r="1"/><circle cx="84" cy="60" r="1.4"/><circle cx="14" cy="64" r="1"/></g>';
    // back hair
    if (L.style === 'long') s += '<path d="M24 50 Q16 18 50 14 Q84 18 76 50 L84 100 L16 100Z" fill="url(#' + id + 'h)"/>';
    else if (L.style === 'twin') s += '<path d="M26 44 Q22 16 50 14 Q78 16 74 44Z" fill="url(#' + id + 'h)"/><path d="M28 34 Q6 50 12 92 Q18 70 30 52Z M72 34 Q94 50 88 92 Q82 70 70 52Z" fill="url(#' + id + 'h)"/>';
    else if (L.style === 'pony') s += '<path d="M26 56 Q20 16 50 14 Q80 16 74 56Z" fill="url(#' + id + 'h)"/><path d="M66 20 Q96 22 90 70 Q86 46 72 34Z" fill="url(#' + id + 'h)"/>';
    else s += '<path d="M24 66 Q18 16 50 14 Q82 16 76 66 Q66 70 62 60 L38 60 Q34 70 24 66Z" fill="url(#' + id + 'h)"/>';
    // body / outfit (tasteful neckline)
    s += '<path d="M10 100 Q12 80 36 76 L64 76 Q88 80 90 100Z" fill="' + L.outfit + '" stroke="' + shade(L.outfit, -50) + '" stroke-width="1"/>';
    s += '<path d="M40 76 Q50 90 60 76Z" fill="' + L.skin + '"/>';
    s += '<rect x="44" y="62" width="12" height="16" fill="' + shade(L.skin, -18) + '"/>';
    // face
    s += '<path d="M30 44 Q30 70 50 72 Q70 70 70 44 Q70 26 50 26 Q30 26 30 44Z" fill="' + L.skin + '"/>';
    // eyes
    s += '<g><ellipse cx="41" cy="50" rx="4.6" ry="6" fill="#fff"/><ellipse cx="59" cy="50" rx="4.6" ry="6" fill="#fff"/>' +
      '<ellipse cx="41.3" cy="51" rx="3.6" ry="5" fill="' + L.eyes + '"/><ellipse cx="58.7" cy="51" rx="3.6" ry="5" fill="' + L.eyes + '"/>' +
      '<ellipse cx="41.3" cy="52" rx="1.8" ry="2.6" fill="' + shade(L.eyes, -90) + '"/><ellipse cx="58.7" cy="52" rx="1.8" ry="2.6" fill="' + shade(L.eyes, -90) + '"/>' +
      '<circle cx="40" cy="48.5" r="1.5" fill="#fff"/><circle cx="57.5" cy="48.5" r="1.5" fill="#fff"/>' +
      '<path d="M35.5 45.5 Q41 42 46.5 45" stroke="#2a1420" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M53.5 45 Q59 42 64.5 45.5" stroke="#2a1420" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>';
    // blush + mouth
    s += '<ellipse cx="37" cy="58" rx="4" ry="2" fill="#ff6f9a" opacity=".45"/><ellipse cx="63" cy="58" rx="4" ry="2" fill="#ff6f9a" opacity=".45"/>';
    s += '<path d="M47 63 Q50 65.5 53 63" stroke="#b03050" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
    // bangs
    s += '<path d="M28 48 Q26 22 50 20 Q74 22 72 48 Q68 36 62 34 Q60 40 56 41 Q55 33 50 31 Q46 38 40 40 Q40 34 37 33 Q31 38 28 48Z" fill="url(#' + id + 'h)"/>';
    s += '<path d="M38 24 Q46 21 54 23" stroke="' + hairL + '" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>';
    s += accessory(L.acc, L);
    s += '</svg>';
    return s;
  }

  function enemy(e) {
    if (e && e.art) return '<img src="' + (/heroes\//.test(e.art) ? bust(e.art) : e.art) + '" alt="' + (e.name || '') + '" draggable="false">';
    var el = D.EL[e.el], id = 'e' + (uid++);
    var seed = e.seed || 0;
    var s = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="' + id + '" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="' + el.grad[0] + '"/><stop offset=".5" stop-color="' + el.grad[1] + '"/><stop offset="1" stop-color="' + el.grad[2] + '"/></radialGradient></defs>';
    if (e.boss) {
      s += '<path d="M18 40 L6 20 L28 30Z M82 40 L94 20 L72 30Z" fill="' + el.grad[2] + '"/>';
      s += '<path d="M6 70 Q0 40 20 46 Q14 60 22 70Z M94 70 Q100 40 80 46 Q86 60 78 70Z" fill="' + el.grad[2] + '" opacity=".85"/>';
    }
    var shape = seed % 3;
    if (shape === 0) s += '<path d="M14 88 Q8 40 50 24 Q92 40 86 88 Q70 96 50 92 Q30 96 14 88Z" fill="url(#' + id + ')" stroke="' + el.grad[2] + '" stroke-width="2"/>';
    else if (shape === 1) s += '<ellipse cx="50" cy="58" rx="36" ry="34" fill="url(#' + id + ')" stroke="' + el.grad[2] + '" stroke-width="2"/><path d="M26 30 L22 12 L36 26Z M74 30 L78 12 L64 26Z" fill="' + el.grad[2] + '"/>';
    else s += '<path d="M20 90 L20 50 Q20 22 50 22 Q80 22 80 50 L80 90 L70 82 L60 90 L50 82 L40 90 L30 82Z" fill="url(#' + id + ')" stroke="' + el.grad[2] + '" stroke-width="2"/>';
    s += '<ellipse cx="38" cy="54" rx="8" ry="9" fill="#fff"/><ellipse cx="62" cy="54" rx="8" ry="9" fill="#fff"/>';
    s += '<circle cx="40" cy="56" r="4.5" fill="#1a0a20"/><circle cx="60" cy="56" r="4.5" fill="#1a0a20"/><circle cx="38.5" cy="54" r="1.6" fill="#fff"/><circle cx="58.5" cy="54" r="1.6" fill="#fff"/>';
    if (e.boss) s += '<path d="M28 44 L46 48 M72 44 L54 48" stroke="#1a0a20" stroke-width="3" stroke-linecap="round"/><path d="M38 72 L42 78 L46 72 L50 78 L54 72 L58 78 L62 72" stroke="#fff" stroke-width="2" fill="none"/>';
    else s += '<path d="M42 72 Q50 78 58 72" stroke="#1a0a20" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
    s += '<ellipse cx="34" cy="36" rx="7" ry="4" fill="#fff" opacity=".45" transform="rotate(-25 34 36)"/>';
    s += '</svg>';
    return s;
  }

  return { portrait: portrait, enemy: enemy, shade: shade, bust: bust, heroImgSrc: heroImgSrc, heroBgSrc: heroBgSrc };
})();
window.OSArt = window.OS_ART;
