/* Orb Sirens - WebGL 2D Mesh-Rigging Engine (Live2D-style procedural deformer)
 * Zero-dependency, mobile-safe context management, Canvas2D fallback,
 * Status Window stage, Ultimate Cut-In rig, and First-Time Summon Cinematic.
 */
window.OSLive2D = (function () {
  var MAX_GL = 4;
  var GRID = 24;
  var instances = [];
  var imgCache = {};

  function hexToRgb(hex) {
    hex = (hex || '#ff5fa2').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    if (isNaN(n)) return [1, 0.37, 0.64];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function elInfo(hero) {
    var D = window.OS_DATA;
    var el = (D && D.EL && hero && D.EL[hero.el]) || { name: 'Arcane', color: '#ff5fa2', grad: ['#ff8ac4', '#c43a82', '#3a1030'] };
    return el;
  }

  function heroImageSrc(hero) {
    if (hero && hero.art) {
      var src = hero.art;
      if (window.OS_ART && window.OS_ART.bust) return window.OS_ART.bust(src);
      if (!/^(data:|blob:)/.test(src) && !/[?&]v=/.test(src)) src += (src.indexOf('?') >= 0 ? '&' : '?') + 'v=' + ((window.OSCore && window.OSCore.VERSION) || '4.4.2');
      return src;
    }
    if (window.OS_ART && hero) {
      var html = window.OS_ART.portrait(hero);
      var m = html.match(/<svg[\s\S]*<\/svg>/i);
      if (m) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m[0]);
    }
    return '';
  }

  function heroBgSrc(hero) {
    if (!hero || !hero.art || !hero.id) return '';
    if (window.OS_ART && window.OS_ART.heroBgSrc) return window.OS_ART.heroBgSrc(hero);
    return 'assets/hero-bg/' + hero.id + '.jpg?v=' + ((window.OSCore && window.OSCore.VERSION) || '4.4.2');
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      if (!src) { reject(new Error('No image src')); return; }
      var c = imgCache[src];
      if (c && c.complete && c.naturalWidth > 0) { resolve(c); return; }
      var img = new Image();
      if (location.protocol !== 'file:') img.crossOrigin = 'anonymous'; // a folder has no CORS: asking for it fails the load
      img.onload = function () { imgCache[src] = img; resolve(img); };
      img.onerror = function () { reject(new Error('Image load failed: ' + src)); };
      if (window.OSLocal && window.OSLocal.pack) window.OSLocal.resolve(src, function (u) { img.src = u || src; }); else img.src = src;
    });
  }

  // ---- WebGL Shaders ----
  var VS_SRC = [
    'precision mediump float;',
    'attribute vec2 aPos;',
    'attribute vec2 aUv;',
    'varying vec2 vUv;',
    'varying float vDepth;',
    'uniform float uTime;',
    'uniform vec2 uPointer;',
    'uniform float uTap;',
    'uniform float uWind;',
    'uniform float uZoom;',
    'uniform vec2 uPan;',
    'uniform float uMode;',
    'uniform float uOverscan;',
    'uniform vec2 uFit;',
    'void main() {',
    '  vec2 uv = aUv;',
    '  vec2 p = aPos;',
    '  float t = uTime;',
    '  // Anatomy-weighted procedural masks (uv.y: 0=top, 1=bottom)',
    '  float dyTorso = (uv.y - 0.72) / 0.28;',
    '  float dxTorso = (uv.x - 0.50) / 0.34;',
    '  float torsoMask = exp(-(dxTorso * dxTorso + dyTorso * dyTorso));',
    '  float headMask = smoothstep(0.56, 0.14, uv.y) * exp(-pow((uv.x - 0.5) / 0.46, 2.0));',
    '  float sideDist = abs(uv.x - 0.5);',
    '  float hairMask = smoothstep(0.10, 0.44, sideDist) * smoothstep(0.10, 0.32, uv.y) * smoothstep(1.02, 0.80, uv.y);',
    '  float lowerCloth = smoothstep(0.52, 0.96, uv.y) * (0.35 + 0.65 * smoothstep(0.08, 0.45, sideDist));',
    '  // 1. Breathing: smooth chest/torso expansion & gentle lift',
    '  float breath = sin(t * 2.15);',
    '  float breath2 = sin(t * 2.15 - 0.6);',
    '  p.y += breath * 0.011 * (torsoMask * 0.85 + headMask * 0.45);',
    '  p.x += (uv.x - 0.5) * breath * 0.018 * torsoMask;',
    '  // 2. Head tilt & gentle idle sway + 3D-ish pointer parallax',
    '  float sway = sin(t * 1.18) * 0.014 + sin(t * 0.63) * 0.007;',
    '  float tilt = sin(t * 1.05 + 0.5) * 0.018;',
    '  p.x += sway * headMask + (uv.y - 0.45) * tilt * headMask;',
    '  p.y += -(uv.x - 0.5) * tilt * headMask * 0.65;',
    '  // Pointer parallax (center foreground moves more than outer background)',
    '  float fgDepth = 0.25 + 0.75 * exp(-pow((uv.x - 0.5) / 0.48, 2.0) - pow((uv.y - 0.42) / 0.55, 2.0));',
    '  p.x += uPointer.x * 0.048 * fgDepth;',
    '  p.y -= uPointer.y * 0.036 * fgDepth;',
    '  // Slight perspective squeeze on turn',
    '  p.x += uPointer.x * (uv.y - 0.5) * 0.018 * headMask;',
    '  // 3. Hair & cloth harmonic wind sway',
    '  float wFreq = (uMode > 1.5) ? 6.8 : 3.2;',
    '  float wave1 = sin(uv.y * 9.5 - t * wFreq + uv.x * 5.2);',
    '  float wave2 = cos(uv.y * 14.0 - t * (wFreq * 1.35) - uv.x * 3.4) * 0.45;',
    '  float windAmt = (wave1 + wave2) * 0.011 * uWind;',
    '  p.x += windAmt * (hairMask * 1.15 + lowerCloth * 0.65);',
    '  p.y += abs(windAmt) * 0.35 * hairMask;',
    '  // 4. Tap happy bounce',
    '  if (uTap > 0.001) {',
    '    float bounce = sin(uTap * 9.42) * uTap;',
    '    p.y += bounce * 0.038 * (0.45 + 0.55 * headMask + 0.35 * torsoMask);',
    '    p.x += sin(uTap * 12.56) * uTap * 0.016 * headMask;',
    '    p *= (1.0 + uTap * 0.028);',
    '  }',
    '  // 5. Ultimate / summon camera zoom & subtle overscan to prevent edge gaps',
    '  float overscan = uOverscan * uZoom;',
    '  p = p * overscan * uFit + uPan;',
    '  vUv = uv;',
    '  vDepth = fgDepth + breath2 * 0.05;',
    '  gl_Position = vec4(p, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FS_SRC = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'varying float vDepth;',
    'uniform sampler2D uTex;',
    'uniform vec2 uTexScale;',
    'uniform vec2 uTexOffset;',
    'uniform float uTime;',
    'uniform vec3 uElColor;',
    'uniform float uReveal;',
    'uniform float uFlash;',
    'uniform float uGlint;',
    'uniform float uTap;',
    'uniform float uMode;',
    'uniform float uShimmer;',
    'void main() {',
    '  vec2 uv = clamp(vUv * uTexScale + uTexOffset, 0.002, 0.998);',
    '  vec4 tex = texture2D(uTex, uv);',
    '  if (tex.a < 0.01) { gl_FragColor = vec4(0.0); return; }',
    '  vec3 col = tex.rgb;',
    '  float luma = dot(col, vec3(0.299, 0.587, 0.114));',
    '  // Edge distance for elemental rim lighting',
    '  vec2 c = vUv - vec2(0.5, 0.48);',
    '  float rad = length(c * vec2(1.15, 0.95));',
    '  float rim = smoothstep(0.32, 0.78, rad);',
    '  float pulse = 0.75 + 0.25 * sin(uTime * 2.4);',
    '  float rimStr = (uMode > 1.5 ? 0.55 : 0.24) + uTap * 0.32;',
    '  // Elemental rim aura',
    '  col += uElColor * rim * rimStr * pulse * (0.55 + 0.65 * luma);',
    '  // Specular diagonal light sweep',
    '  float sweepPos = fract(uTime * 0.22) * 2.6 - 0.8;',
    '  float sweep = exp(-pow((vUv.x + vUv.y * 0.65 - sweepPos) * 5.2, 2.0));',
    '  col += mix(vec3(1.0), uElColor, 0.35) * sweep * (0.09 + 0.14 * uShimmer) * (0.4 + 0.6 * luma);',
    '  // Anime eye-region glint star during ultimate / tap',
    '  if (uGlint > 0.01) {',
    '    vec2 e1 = vUv - vec2(0.42, 0.35);',
    '    vec2 e2 = vUv - vec2(0.58, 0.35);',
    '    float g1 = exp(-dot(e1, e1) * 260.0) + exp(-abs(e1.y) * 90.0) * exp(-abs(e1.x) * 14.0) * 0.75;',
    '    float g2 = exp(-dot(e2, e2) * 260.0) + exp(-abs(e2.y) * 90.0) * exp(-abs(e2.x) * 14.0) * 0.75;',
    '    float g = (g1 + g2) * uGlint;',
    '    col += mix(vec3(1.0), uElColor, 0.25) * g * 1.15;',
    '  }',
    '  // Silhouette reveal transition (uReveal: 0 = dark backlit silhouette, 1 = full color)',
    '  if (uReveal < 0.999) {',
    '    // Estimate local edge contrast for backlit rim on silhouette',
    '    vec2 px = vec2(0.008, 0.008);',
    '    vec4 tR = texture2D(uTex, clamp(uv + vec2(px.x, 0.0), 0.002, 0.998));',
    '    vec4 tL = texture2D(uTex, clamp(uv - vec2(px.x, 0.0), 0.002, 0.998));',
    '    vec4 tU = texture2D(uTex, clamp(uv + vec2(0.0, px.y), 0.002, 0.998));',
    '    vec4 tD = texture2D(uTex, clamp(uv - vec2(0.0, px.y), 0.002, 0.998));',
    '    float aEdge = clamp((abs(tex.a - tR.a) + abs(tex.a - tL.a) + abs(tex.a - tU.a) + abs(tex.a - tD.a)) * 2.2, 0.0, 1.0);',
    '    float edge = clamp((abs(luma - dot(tR.rgb, vec3(0.299, 0.587, 0.114))) + abs(luma - dot(tU.rgb, vec3(0.299, 0.587, 0.114)))) * 3.5 + aEdge, 0.0, 1.0);',
    '    vec3 sil = vec3(0.03, 0.015, 0.06) + uElColor * (0.08 + 0.45 * rim * pulse + 0.85 * edge);',
    '    col = mix(sil, col, smoothstep(0.0, 1.0, uReveal));',
    '  }',
    '  // Breakthrough / tap flash',
    '  if (uFlash > 0.001) {',
    '    col = mix(col, mix(vec3(1.0), uElColor, 0.25), clamp(uFlash, 0.0, 1.0));',
    '  }',
    '  // Subtle bottom fade vignette so HUD text stays crisp',
    '  float botFade = smoothstep(0.84, 1.0, vUv.y);',
    '  col *= (1.0 - botFade * 0.22);',
    '  gl_FragColor = vec4(col * tex.a, tex.a);',
    '}'
  ].join('\n');

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function buildMeshData(n) {
    var verts = new Float32Array((n + 1) * (n + 1) * 4);
    var k = 0;
    for (var y = 0; y <= n; y++) {
      var v = y / n;
      var py = 1 - v * 2;
      for (var x = 0; x <= n; x++) {
        var u = x / n;
        var px = u * 2 - 1;
        verts[k++] = px;
        verts[k++] = py;
        verts[k++] = u;
        verts[k++] = v;
      }
    }
    var indices = new Uint16Array(n * n * 6);
    var idx = 0;
    var row = n + 1;
    for (var j = 0; j < n; j++) {
      for (var i = 0; i < n; i++) {
        var a = j * row + i;
        var b = a + 1;
        var c = a + row;
        var d = c + 1;
        indices[idx++] = a; indices[idx++] = c; indices[idx++] = b;
        indices[idx++] = b; indices[idx++] = c; indices[idx++] = d;
      }
    }
    return { verts: verts, indices: indices };
  }

  var MESH = buildMeshData(GRID);

  function computeCoverUv(imgW, imgH, cvW, cvH) {
    if (!imgW || !imgH || !cvW || !cvH) return { sx: 1, sy: 1, ox: 0, oy: 0 };
    var imgR = imgW / imgH;
    var cvR = cvW / cvH;
    var sx = 1, sy = 1, ox = 0, oy = 0;
    if (cvR > imgR) {
      // Canvas wider than image: crop vertically, bias slightly toward top (face)
      sy = imgR / cvR;
      oy = (1 - sy) * 0.22;
    } else {
      // Canvas taller than image: crop horizontally, centered
      sx = cvR / imgR;
      ox = (1 - sx) * 0.5;
    }
    return { sx: sx, sy: sy, ox: ox, oy: oy };
  }

  // v2.6.1: vertical full-body portraits (2:3) on showcase stages are drawn "contain":
  // the whole figure (head to boots) stays visible, letterboxed on the dark stage, never stretched.
  function isTallArt(img) {
    var iw = img && (img.naturalWidth || img.width), ih = img && (img.naturalHeight || img.height);
    return !!(iw && ih && ih > iw * 1.15);
  }
  function computeContainFit(imgW, imgH, cvW, cvH) {
    if (!imgW || !imgH || !cvW || !cvH) return { fx: 1, fy: 1 };
    var imgR = imgW / imgH, cvR = cvW / cvH;
    if (cvR > imgR) return { fx: imgR / cvR, fy: 1 };
    return { fx: 1, fy: cvR / imgR };
  }
  function wantsFullBody(container, opts) {
    if (opts.fit === 'cover') return false;
    if (opts.fit === 'contain') return true;
    if (opts.mode === 'ultimate') return false;
    var c = container.classList;
    return !!(c && (c.contains('hero-stage-canvas') || c.contains('insp-stage') || c.contains('sr-stage') || c.contains('bl-stage')));
  }

  function enforceGlBudget() {
    var glInst = instances.filter(function (x) { return x.backend === 'webgl' && !x.dead; });
    while (glInst.length >= MAX_GL) {
      var victim = glInst.shift();
      if (victim) victim.destroy();
    }
  }

  function mount(container, hero, opts) {
    opts = opts || {};
    if (!container || !hero) {
      return { destroy: function () {}, triggerTap: function () {}, setMode: function () {}, setReveal: function () {}, setFlash: function () {}, setGlint: function () {}, backend: 'none' };
    }
    // v3.1: jointed scene renderer; the sheet-deformer below remains as the fallback for browsers without WebGL2
    if (window.OSScene && window.OSScene.ok && window.OSRig.DATA[hero.rig || hero.id]) {
      try {
        container.innerHTML = ''; container.classList.add('l2d-layered', 'l2d-fullbody'); if (container.parentElement && container.parentElement.classList.contains('sr-stage-wrap')) container.parentElement.classList.add('l2d-fullbody');
        return window.OSScene.mount(opts.box || container, { figs: [{ hero: hero }], mode: opts.mode === 'ultimate' ? 'ultimate' : opts.mode === 'summon' ? 'summon' : 'idle', reveal: opts.reveal, stars: opts.stars, interactive: opts.interactive, frame: opts.frame, full: opts.full, fast: opts.fast });
      } catch (e) { console.warn('scene fallback', e); container.innerHTML = ''; }
    }
    enforceGlBudget();

    var el = elInfo(hero);
    var elRgb = hexToRgb(el.color);
    var bgEl = null;
    var bgSrc = opts.bg === false ? '' : (opts.bgSrc || heroBgSrc(hero));
    var cv = document.createElement('canvas');
    cv.className = 'l2d-cv';
    cv.setAttribute('aria-label', hero.name || 'Heroine');
    container.innerHTML = '';
    container.classList.add('l2d-layered');
    if (bgSrc) {
      bgEl = document.createElement('img');
      bgEl.className = 'l2d-bg';
      bgEl.src = bgSrc;
      bgEl.alt = '';
      bgEl.setAttribute('aria-hidden', 'true');
      bgEl.draggable = false;
      container.appendChild(bgEl);
    }
    container.appendChild(cv);

    var state = {
      mode: opts.mode || 'idle',
      reveal: opts.reveal !== undefined ? opts.reveal : 1,
      targetReveal: opts.reveal !== undefined ? opts.reveal : 1,
      flash: opts.flash || 0,
      glint: 0,
      tap: 0,
      px: 0, py: 0,
      tpx: 0, tpy: 0,
      t0: performance.now(),
      last: performance.now(),
      shimmer: (opts.stars || hero.rarity || 3) >= 5 ? 1.0 : 0.45,
      img: null,
      ready: false
    };

    var dead = false;
    var rafId = 0;
    var ro = null;
    var backend = 'canvas2d';
    var gl = null, prog = null, vbo = null, ibo = null, tex = null, U = null;
    var ctx2d = null;
    var fullBodyStage = wantsFullBody(container, opts);
    function tallNow() { return fullBodyStage && isTallArt(state.img); }

    // Try WebGL first
    try {
      gl = window.OSLocal && window.OSLocal.blocked ? null : cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false }) ||
           cv.getContext('experimental-webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
      if (gl) {
        var vs = compileShader(gl, gl.VERTEX_SHADER, VS_SRC);
        var fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SRC);
        if (vs && fs) {
          prog = gl.createProgram();
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            vbo = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
            gl.bufferData(gl.ARRAY_BUFFER, MESH.verts, gl.STATIC_DRAW);
            ibo = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, MESH.indices, gl.STATIC_DRAW);
            tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            // 1x1 placeholder until image loads
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
            U = {
              aPos: gl.getAttribLocation(prog, 'aPos'),
              aUv: gl.getAttribLocation(prog, 'aUv'),
              uTime: gl.getUniformLocation(prog, 'uTime'),
              uPointer: gl.getUniformLocation(prog, 'uPointer'),
              uTap: gl.getUniformLocation(prog, 'uTap'),
              uWind: gl.getUniformLocation(prog, 'uWind'),
              uZoom: gl.getUniformLocation(prog, 'uZoom'),
              uPan: gl.getUniformLocation(prog, 'uPan'),
              uOverscan: gl.getUniformLocation(prog, 'uOverscan'),
              uFit: gl.getUniformLocation(prog, 'uFit'),
              uMode: gl.getUniformLocation(prog, 'uMode'),
              uTex: gl.getUniformLocation(prog, 'uTex'),
              uTexScale: gl.getUniformLocation(prog, 'uTexScale'),
              uTexOffset: gl.getUniformLocation(prog, 'uTexOffset'),
              uElColor: gl.getUniformLocation(prog, 'uElColor'),
              uReveal: gl.getUniformLocation(prog, 'uReveal'),
              uFlash: gl.getUniformLocation(prog, 'uFlash'),
              uGlint: gl.getUniformLocation(prog, 'uGlint'),
              uShimmer: gl.getUniformLocation(prog, 'uShimmer')
            };
            backend = 'webgl';
          } else {
            gl.deleteProgram(prog); prog = null; gl = null;
          }
        } else {
          gl = null;
        }
      }
    } catch (e) {
      gl = null;
    }

    if (backend !== 'webgl') {
      ctx2d = cv.getContext('2d');
      backend = 'canvas2d';
    }

    function sizeCanvas() {
      if (dead) return;
      var r = container.getBoundingClientRect();
      var w = Math.max(64, Math.round(r.width || container.clientWidth || 260));
      var h = Math.max(64, Math.round(r.height || container.clientHeight || 260));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (cv.width !== pw || cv.height !== ph) {
        cv.width = pw;
        cv.height = ph;
      }
    }
    sizeCanvas();

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(sizeCanvas);
      ro.observe(container);
    }
    window.addEventListener('resize', sizeCanvas);

    // Load portrait texture
    loadImage(heroImageSrc(hero)).then(function (img) {
      if (dead) return;
      state.img = img;
      state.ready = true;
      if (tallNow()) {
        container.classList.add('l2d-fullbody');
        var host = container.parentElement;
        if (host && host.classList.contains('sr-stage-wrap')) host.classList.add('l2d-fullbody');
        sizeCanvas();
      }
      if (gl && tex) {
        try {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        } catch (e) { }
      }
    }).catch(function () { });

    // Interactive pointer/touch tracking
    function onPointerMove(e) {
      var pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      var r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      state.tpx = Math.max(-1, Math.min(1, ((pt.clientX - r.left) / r.width) * 2 - 1));
      state.tpy = Math.max(-1, Math.min(1, ((pt.clientY - r.top) / r.height) * 2 - 1));
    }
    function onPointerLeave() {
      state.tpx = 0; state.tpy = 0;
    }
    if (opts.interactive !== false) {
      cv.addEventListener('pointermove', onPointerMove, { passive: true });
      cv.addEventListener('touchmove', onPointerMove, { passive: true });
      cv.addEventListener('pointerleave', onPointerLeave, { passive: true });
      cv.addEventListener('touchend', onPointerLeave, { passive: true });
    }

    function modeCode(m) {
      if (m === 'tap') return 1;
      if (m === 'ultimate') return 2;
      if (m === 'summon') return 3;
      return 0;
    }

    function renderWebGL(t) {
      if (!gl || !prog) return;
      var w = cv.width, h = cv.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);

      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.enableVertexAttribArray(U.aPos);
      gl.vertexAttribPointer(U.aPos, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(U.aUv);
      gl.vertexAttribPointer(U.aUv, 2, gl.FLOAT, false, 16, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

      var mc = modeCode(state.mode);
      var wind = mc === 2 ? 3.2 : mc === 3 ? 2.4 : (1.0 + state.tap * 1.4);
      var zoom = mc === 2 ? (1.10 + Math.sin(t * 2.5) * 0.04) : mc === 3 ? (1.06 + (1 - state.reveal) * 0.08) : 1.0;
      var panX = mc === 2 ? Math.sin(t * 3.1) * 0.03 : 0;
      var panY = mc === 2 ? -0.02 + Math.cos(t * 2.3) * 0.015 : 0;

      var iw = state.img ? (state.img.naturalWidth || state.img.width) : 0, ih = state.img ? (state.img.naturalHeight || state.img.height) : 0;
      var tall = tallNow();
      var cov = (state.img && !tall) ? computeCoverUv(iw, ih, w, h) : { sx: 1, sy: 1, ox: 0, oy: 0 };
      var fit = tall ? computeContainFit(iw, ih, w, h) : { fx: 1, fy: 1 };

      gl.uniform1f(U.uTime, t);
      gl.uniform2f(U.uPointer, state.px, state.py);
      gl.uniform1f(U.uTap, state.tap);
      gl.uniform1f(U.uWind, wind);
      gl.uniform1f(U.uZoom, zoom);
      gl.uniform2f(U.uPan, panX, panY);
      gl.uniform1f(U.uOverscan, tall ? 1.0 : 1.055);
      gl.uniform2f(U.uFit, fit.fx, fit.fy);
      gl.uniform1f(U.uMode, mc);
      gl.uniform2f(U.uTexScale, cov.sx, cov.sy);
      gl.uniform2f(U.uTexOffset, cov.ox, cov.oy);
      gl.uniform3f(U.uElColor, elRgb[0], elRgb[1], elRgb[2]);
      gl.uniform1f(U.uReveal, state.reveal);
      gl.uniform1f(U.uFlash, state.flash);
      gl.uniform1f(U.uGlint, state.glint);
      gl.uniform1f(U.uShimmer, state.shimmer);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(U.uTex, 0);

      gl.drawElements(gl.TRIANGLES, MESH.indices.length, gl.UNSIGNED_SHORT, 0);
    }

    function renderCanvas2D(t) {
      if (!ctx2d) return;
      var w = cv.width, h = cv.height;
      ctx2d.clearRect(0, 0, w, h);
      if (!state.img) return;
      var mc = modeCode(state.mode);
      var breath = Math.sin(t * 2.15);
      var sway = Math.sin(t * 1.18) * 0.015;
      var bounce = state.tap > 0 ? Math.sin(state.tap * 9.42) * state.tap * 10 : 0;
      var zoom = (mc === 2 ? 1.12 : 1.04) + breath * 0.012 + state.tap * 0.03;

      var tall2 = tallNow();
      var iw2 = state.img.naturalWidth || state.img.width, ih2 = state.img.naturalHeight || state.img.height;
      var cov = tall2 ? { sx: 1, sy: 1, ox: 0, oy: 0 } : computeCoverUv(iw2, ih2, w, h);
      var sx = cov.ox * state.img.width, sy = cov.oy * state.img.height;
      var sw = cov.sx * state.img.width, sh = cov.sy * state.img.height;
      var fit2 = tall2 ? computeContainFit(iw2, ih2, w, h) : { fx: 1, fy: 1 };
      var dw = w * fit2.fx, dh = h * fit2.fy;

      ctx2d.save();
      ctx2d.translate(w * 0.5 + state.px * 10, h * 0.5 - state.py * 8 - bounce - breath * 2.5);
      ctx2d.rotate(sway + state.px * 0.03);
      ctx2d.scale(zoom, zoom + breath * 0.01);
      if (tall2) ctx2d.scale(1 / 1.04, 1 / 1.04);
      ctx2d.drawImage(state.img, sx, sy, sw, sh, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx2d.restore();

      // Silhouette overlay clipped strictly to character alpha
      if (state.reveal < 0.99) {
        ctx2d.save();
        ctx2d.globalCompositeOperation = 'source-atop';
        ctx2d.fillStyle = 'rgba(10, 5, 22, ' + ((1 - state.reveal) * 0.94).toFixed(3) + ')';
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.restore();
      }
      if (state.flash > 0.01) {
        ctx2d.save();
        ctx2d.globalCompositeOperation = 'source-atop';
        ctx2d.fillStyle = 'rgba(255,255,255,' + Math.min(1, state.flash).toFixed(3) + ')';
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.restore();
      }
    }

    function frame(now) {
      if (dead) return;
      if (!container.isConnected) { destroy(); return; }
      var dt = Math.min(0.05, Math.max(0.001, (now - state.last) / 1000));
      state.last = now;
      var t = (now - state.t0) / 1000;

      // Spring-damped pointer tracking
      var damp = 1 - Math.exp(-dt * 9.5);
      state.px += (state.tpx - state.px) * damp;
      state.py += (state.tpy - state.py) * damp;

      // Smooth reveal interpolation
      if (Math.abs(state.targetReveal - state.reveal) > 0.002) {
        state.reveal += (state.targetReveal - state.reveal) * (1 - Math.exp(-dt * 6.5));
      } else {
        state.reveal = state.targetReveal;
      }

      // Decay impulses
      if (state.tap > 0) state.tap = Math.max(0, state.tap - dt * 1.65);
      if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.4);
      if (state.glint > 0) state.glint = Math.max(0, state.glint - dt * 1.9);

      if (bgEl) {
        var bgScale = 1.08 + (state.mode === 'ultimate' ? 0.045 : 0) + state.tap * 0.018;
        var bgX = (-state.px * 10 + Math.sin(t * 0.55) * 3.5).toFixed(2);
        var bgY = (-state.py * 8 + Math.cos(t * 0.42) * 2.5).toFixed(2);
        bgEl.style.transform = 'translate3d(' + bgX + 'px,' + bgY + 'px,0) scale(' + bgScale.toFixed(4) + ')';
        if (state.reveal < 0.995) bgEl.style.opacity = (0.16 + 0.84 * state.reveal).toFixed(3);
        else if (bgEl.style.opacity) bgEl.style.opacity = '';
      }

      if (backend === 'webgl') renderWebGL(t);
      else renderCanvas2D(t);

      rafId = requestAnimationFrame(frame);
    }

    function destroy() {
      if (dead) return;
      dead = true;
      inst.dead = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) { try { ro.disconnect(); } catch (e) { } ro = null; }
      window.removeEventListener('resize', sizeCanvas);
      cv.removeEventListener('pointermove', onPointerMove);
      cv.removeEventListener('touchmove', onPointerMove);
      cv.removeEventListener('pointerleave', onPointerLeave);
      cv.removeEventListener('touchend', onPointerLeave);
      if (gl) {
        try {
          if (tex) gl.deleteTexture(tex);
          if (vbo) gl.deleteBuffer(vbo);
          if (ibo) gl.deleteBuffer(ibo);
          if (prog) gl.deleteProgram(prog);
          var lc = gl.getExtension('WEBGL_lose_context');
          if (lc) lc.loseContext();
        } catch (e) { }
        gl = null; prog = null; vbo = null; ibo = null; tex = null;
      }
      var i = instances.indexOf(inst);
      if (i >= 0) instances.splice(i, 1);
    }

    var inst = {
      container: container,
      bgEl: bgEl,
      canvas: cv,
      backend: backend,
      dead: false,
      destroy: destroy,
      triggerTap: function () {
        state.tap = 1.0;
        state.flash = 0.28;
        state.glint = 0.85;
      },
      setMode: function (m) {
        state.mode = m || 'idle';
        if (m === 'ultimate') { state.glint = 1.0; state.flash = 0.35; }
      },
      setReveal: function (v, instant) {
        state.targetReveal = Math.max(0, Math.min(1, v));
        if (instant) state.reveal = state.targetReveal;
      },
      setFlash: function (v) { state.flash = Math.max(0, Math.min(1, v)); },
      setGlint: function (v) { state.glint = Math.max(0, Math.min(1, v)); }
    };

    instances.push(inst);
    rafId = requestAnimationFrame(frame);
    return inst;
  }

  function destroyIn(el) {
    if (!el) return;
    if (window.OSScene) window.OSScene.destroyIn(el);
    instances.slice().forEach(function (inst) {
      if (el === inst.container || (el.contains && el.contains(inst.container))) inst.destroy();
    });
  }

  function destroyAll() {
    instances.slice().forEach(function (inst) { inst.destroy(); });
  }

  function stats() {
    var w = 0, c = 0;
    instances.forEach(function (x) { if (x.backend === 'webgl') w++; else c++; });
    return { active: instances.length, webgl: w, canvas2d: c };
  }

  // ---- First-Time Summon Cinematic ----
  function playSummonReveal(hero, opts) {
    opts = opts || {};
    if (!hero) return Promise.resolve('next');
    var el = elInfo(hero);
    var rarity = hero.rarity || 3;
    var quote = (hero.lines && hero.lines[0]) || hero.bio || '';
    var qIdx = opts.queueIndex || 0;
    var qTot = opts.queueTotal || 1;
    var badgeText = opts.replay ? 'SUMMON REPLAY' : 'NEW HEROINE!';
    var nextLabel = (qTot > 1 && qIdx + 1 < qTot) ? ('Next (' + (qIdx + 1) + '/' + qTot + ') →') : 'Continue';

    var starsHtml = '';
    for (var s = 0; s < rarity; s++) {
      starsHtml += '<i style="animation-delay:' + (s * 0.11).toFixed(2) + 's">★</i>';
    }
    var pillars = '';
    for (var p = 0; p < 10; p++) {
      pillars += '<i style="left:' + (6 + p * 9.5) + '%;animation-delay:' + ((p % 4) * 0.16).toFixed(2) + 's"></i>';
    }
    var circleSvg = '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" class="sr-ca"/><circle cx="100" cy="100" r="76" class="sr-cb"/><polygon points="100,18 171,141 29,141" class="sr-ct"/><polygon points="100,182 29,59 171,59" class="sr-ct"/></svg>';

    var ov = document.createElement('div');
    ov.className = 'sr-overlay r' + rarity + ' phase-tease';
    ov.style.setProperty('--c', el.color);
    ov.innerHTML =
      '<div class="sr-bg"></div>' +
      '<div class="sr-pillars">' + pillars + '</div>' +
      '<div class="sr-circle">' + circleSvg + '</div>' +
      '<div class="sr-flash"></div>' +
      '<button class="sr-skip" type="button">' + (qTot > 1 ? 'Skip All ▶▶' : 'Skip ▶▶') + '</button>' +
      '<div class="sr-center">' +
        '<div class="sr-badge">' + badgeText + '</div>' +
        '<div class="sr-stage-wrap">' +
          '<div class="sr-aura"></div>' +
          '<div class="sr-stage"></div>' +
          '<div class="sr-bubble"></div>' +
        '</div>' +
        '<div class="sr-info">' +
          '<div class="sr-stars">' + starsHtml + '</div>' +
          '<h2 class="sr-name">' + hero.name + '</h2>' +
          '<div class="sr-sub"><span class="sr-el">' + el.name + '</span> · ' + (hero.title || '') + '</div>' +
          '<p class="sr-quote">“' + quote + '”</p>' +
        '</div>' +
        '<div class="sr-actions"><button class="sr-next big" type="button">' + nextLabel + '</button></div>' +
      '</div>';

    document.body.appendChild(ov);

    var stageEl = ov.querySelector('.sr-stage');
    var full = !!(window.OSScene && window.OSScene.ok), glBox = null;
    if (full) { ov.classList.add('gl'); glBox = document.createElement('div'); glBox.className = 'sr-gl'; ov.insertBefore(glBox, ov.firstChild); }
    var rig = mount(stageEl, hero, { mode: 'summon', reveal: 0, stars: rarity, interactive: true, box: glBox, frame: full ? function (W, H) { var r = stageEl.getBoundingClientRect(), k = r.height * 1.02 / 790; return { x: r.left + r.width / 2, y: r.bottom - 4, k: k }; } : null });
    var lineIdx = 0;
    var bubbleTimer = null;
    stageEl.addEventListener('click', function () {
      if (!ov.classList.contains('phase-reveal')) return;
      rig.triggerTap();
      if (window.OSAudio) window.OSAudio.play('tap');
      var lines = hero.lines && hero.lines.length ? hero.lines : [quote];
      var bub = ov.querySelector('.sr-bubble');
      if (bub && lines.length) {
        lineIdx = (lineIdx + 1) % lines.length;
        bub.textContent = '“' + lines[lineIdx] + '”';
        bub.classList.add('show');
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () { bub.classList.remove('show'); }, 2600);
      }
    });

    if (window.OSAudio) window.OSAudio.play('cutin');

    var timers = [];
    var revealed = false;
    var closed = false;

    function doReveal() {
      if (revealed || closed) return;
      revealed = true;
      ov.classList.remove('phase-tease');
      ov.classList.add('phase-flash');
      rig.setFlash(1.0);
      rig.setGlint(1.0);
      rig.setReveal(1.0);
      if (window.OSAudio) window.OSAudio.play('reveal', rarity);
      if (window.OSFX) {
        window.OSFX.summonBloom(window.innerWidth * 0.5, window.innerHeight * 0.42, rarity);
        window.OSFX.stardust(rarity);
      }
      timers.push(setTimeout(function () {
        if (closed) return;
        ov.classList.remove('phase-flash');
        ov.classList.add('phase-reveal');
        rig.setMode('idle');
      }, 320));
    }

    timers.push(setTimeout(doReveal, full ? 1150 : 780));

    return new Promise(function (resolve) {
      function close(result) {
        if (closed) return;
        closed = true;
        timers.forEach(clearTimeout);
        clearTimeout(bubbleTimer);
        ov.classList.add('out');
        setTimeout(function () {
          rig.destroy();
          ov.remove();
          resolve(result);
        }, 200);
      }
      ov.querySelector('.sr-skip').onclick = function () {
        if (window.OSAudio) window.OSAudio.play('click');
        close('skip');
      };
      ov.querySelector('.sr-next').onclick = function () {
        if (window.OSAudio) window.OSAudio.play('click');
        close('next');
      };
    });
  }

  // ---- Ultimate Preview helper (callable from Status Window off Battle tab) ----
  function playUltimatePreview(hero) {
    if (!hero || !window.OSFX) return Promise.resolve();
    var el = elInfo(hero);
    var portraitHtml = window.OS_ART ? window.OS_ART.portrait(hero) : '';
    var quote = (hero.lines && hero.lines[0]) || '';
    if (window.OSAudio) window.OSAudio.play('cutin');
    return window.OSFX.cutIn(
      document.body,
      portraitHtml,
      hero.name,
      hero.skill ? hero.skill.name : 'Ultimate',
      el.color,
      { hero: hero, quote: quote, preview: true }
    );
  }

  return {
    mount: mount,
    destroyIn: destroyIn,
    destroyAll: destroyAll,
    playSummonReveal: playSummonReveal,
    playUltimatePreview: playUltimatePreview,
    stats: stats
  };
})();
