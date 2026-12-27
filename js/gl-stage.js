/* Orb Sirens v3.1 - battle stage renderer (WebGL2). Draws the arena as one lit, post-processed scene: living backdrop, rigged heroines,
   foes, spells, camera. Purely visual: it reads battle state handed to it by OSStage and never writes it. If WebGL2 is missing or the
   context is lost, html.gl-on is dropped and the v3.0 DOM stage shows instead. */
window.OSGL = (function () {
  'use strict';
  var RG = window.OSRig, VX = window.OSVfx, D = window.OS_DATA, ART = window.OS_ART, FXQ = window.OSFX, K = VX && VX.K, EI = VX && VX.EL;
  var arena = document.getElementById('arena'), root = document.documentElement, R = Math.random;
  function rr(a, b) { return a + R() * (b - a); } function pk(a) { return a[(R() * a.length) | 0]; } function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  var api = { on: false, reason: '' }, cv, gl, rig, batch, post, bgP, bgU, foP, foU, foVao, sys, T = 0, last = 0, raf = 0, W = 0, H = 0, scale = 1, dprCap = 2;
  var bgT = {}, foT = {}, cur = { key: '', tex: null, old: null, mix: 1, cfg: null }, heroes = [], foes = [], B0 = null, booted = false;
  var cam = { x: 0, y: 0, z: 1, r: 0, tx: 0, ty: 0, tz: 1, trauma: 0, punch: 0, hold: 0 }, waves = new Float32Array(16), wv = [], freeze = 0, slow = 0, flash = [0, 0, 0, 0], ca = 0, zb = 0, light = { c: [1, 1, 1], i: 0, x: 0, y: 0 }, px = 0, pxT = 0, fever = 0, feverT = 0, danger = 0, dr = 0;

  // ---------------------------------------------------------------- realm looks. f = heat haze, water, drift, sway | em = emissive gain
  var C = {
    caldera: { amb: [1.10, .86, .80], key: [1.0, .46, .16], dir: [.75, .55, .85], fog: [.55, .12, .03, .5], ray: [1, .35, .1, .0], f: [1, 0, .25, 0], em: 1.5, p: 'ember', lift: [.02, .0, .0], gain: [1.04, 1.0, .98], hor: .60 },
    onsen: { amb: [.86, .90, 1.10], key: [.62, .78, 1.15], dir: [.55, -.8, .75], fog: [.42, .52, .85, .42], ray: [.6, .75, 1.1, .35], f: [0, 1, .1, .5], em: .9, p: 'petal', lift: [.0, .005, .02], gain: [1, 1, 1.04], hor: .58, refl: .20 },
    shrine: { amb: [.90, 1.04, .88], key: [.85, 1.1, .5], dir: [.45, -.9, .70], fog: [.18, .42, .20, .36], ray: [.8, 1.1, .5, .75], f: [0, 0, .1, 1], em: .7, p: 'firefly', lift: [.0, .012, .004], gain: [1, 1.03, .98], hor: .6 },
    spire: { amb: [1.05, 1.02, .96], key: [1.2, 1.05, .70], dir: [.15, -1, .75], fog: [.75, .78, .85, .30], ray: [1.2, 1.0, .6, 1.0], f: [0, 0, 1, 0], em: .35, p: 'feather', lift: [.0, .0, .0], gain: [1.02, 1.01, .98], hor: .62 },
    sanctum: { amb: [.88, .80, 1.10], key: [.80, .38, 1.25], dir: [.7, -.3, .90], fog: [.24, .06, .48, .5], ray: [.5, .2, .9, .25], f: [.35, .4, .2, 0], em: 1.4, p: 'wisp', lift: [.012, .0, .025], gain: [1, .97, 1.05], hor: .62, refl: .22 },
    celestial_sanctum: { amb: [1.02, 1.0, 1.05], key: [1.15, 1.0, .85], dir: [.7, -.6, .75], fog: [.70, .66, .85, .26], ray: [1.1, .95, .8, .6], f: [0, 0, .8, 0], em: .4, p: 'feather', gain: [1.01, 1, 1.02], hor: .60, refl: .16 },
    raid_reef: { amb: [.80, .95, 1.12], key: [.35, .85, 1.25], dir: [.3, -.95, .85], fog: [.05, .22, .55, .5], ray: [.4, .8, 1.2, .9], f: [.3, .8, .3, .4], em: 1.0, p: 'bubble', gain: [.98, 1, 1.05], hor: .62 },
    raid_coliseum: { amb: [1.08, .92, .84], key: [1.2, .62, .25], dir: [.75, -.2, .85], fog: [.35, .16, .06, .42], ray: [1, .5, .2, .2], f: [.7, 0, .15, 0], em: 1.3, p: 'ember', hor: .62 },
    raid_labyrinth: { amb: [.92, 1.02, .92], key: [.75, 1.05, .65], dir: [.4, -.85, .7], fog: [.20, .36, .25, .42], ray: [.7, 1, .6, .6], f: [0, 0, .1, .9], em: .6, p: 'firefly', hor: .60 },
    raid_citadel: { amb: [1.0, .90, 1.02], key: [1.1, .75, .85], dir: [.6, -.7, .8], fog: [.42, .26, .45, .40], ray: [1, .7, .9, .5], f: [0, 0, .9, 0], em: .6, p: 'wisp', hor: .64 },
    tower: { amb: [.90, .94, 1.10], key: [.5, .7, 1.25], dir: [.5, -.8, .85], fog: [.14, .20, .5, .4], ray: [.5, .7, 1.2, .6], f: [0, 0, .3, 0], em: 1.1, p: 'mote', hor: .66 },
    worldboss: { amb: [1.08, .85, .82], key: [1.2, .35, .25], dir: [.6, -.7, .9], fog: [.42, .08, .07, .5], ray: [1, .3, .2, .4], f: [.5, 0, .7, 0], em: 1.2, p: 'ember', hor: .62 }
  };
  var ELC = {}; D.ELEMENTS.forEach(function (e) { if (D.EL[e]) ELC[e] = RG.rgb(D.EL[e].color); });

  var BFS = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT,uO,uNoise; uniform vec4 uSz,uCam,uV,uF,uFog,uRay; uniform float uTime,uMix,uPx,uEm,uHor,uFev; uniform vec4 uLight;
  void main(){
    vec2 s=vec2(uv.x,1.-uv.y)*uV.xy; s=(s-uV.zw-uCam.xy)/uCam.z+uCam.xy; vec2 w=s/uV.xy;
    float ar=uSz.x/uSz.y, sa=uV.x/uV.y; vec2 p=w-.5; if(sa>ar) p.y*=ar/sa; else p.x*=sa/ar; p*=.90; p.y-=.02;
    float dep=smoothstep(uHor-.55,1.05,w.y); p.x+=uPx*(.010+.030*dep); p+=.5; float T=uTime;
    vec2 n=vec2(texture(uNoise,vec2(p.x*1.4,p.y*1.1+T*.045)).g,texture(uNoise,vec2(p.x*1.2+.37,p.y*1.3+T*.06)).g)-.5;
    p+=n*uF.x*.0085*smoothstep(.15,.75,p.y);
    float wat=uF.y*smoothstep(uHor-.02,uHor+.12,p.y); p.x+=sin(p.y*150.-T*2.4+n.x*9.)*.0021*wat; p.y+=n.y*.010*wat;
    p.x+=uF.w*(texture(uNoise,vec2(p.x*.7+T*.028,p.y*.6)).r-.5)*.014*smoothstep(.62,.08,p.y);
    vec2 dr=vec2(texture(uNoise,p*.55+vec2(T*.010,0.)).r-.5,0.)*uF.z*.020*smoothstep(uHor,.1,p.y); p+=dr;
    vec3 c=mix(texture(uO,p).rgb,texture(uT,p).rgb,uMix);
    vec3 b=textureLod(uT,p,3.2).rgb;
    float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)); float e=smoothstep(.55,.95,mx)*smoothstep(.12,.6,mx-mn);
    float fl=.55+.9*texture(uNoise,vec2(p.x*2.3+T*.05,p.y*2.1-T*.11)).r; c+=c*e*uEm*fl*(.8+.2*sin(T*3.1+p.x*9.));
    c=c+(c-b)*.35; // local contrast: keeps the painting crisp when it is scaled up
    if(uRay.w>0.){ vec2 q=(w-vec2(.62,-.18))*vec2(sa,1.); float an=atan(q.x,q.y); float r=pow(texture(uNoise,vec2(an*.62+T*.008,.21)).r,2.2)*pow(texture(uNoise,vec2(an*1.7-T*.012,.63)).g,1.2)*2.6; c+=uRay.rgb*r*uRay.w*smoothstep(1.35,.1,length(q))*.42; }
    float f1=texture(uNoise,vec2(w.x*.75*sa*.6+T*.016,w.y*.9-T*.004)).r, f2=texture(uNoise,vec2(w.x*1.5*sa*.6-T*.027,w.y*1.6+.4)).g; float fog=smoothstep(.40,.95,f1*.65+f2*.45)*smoothstep(uHor-.28,1.0,w.y)*uFog.a; c=mix(c,uFog.rgb*(.65+uLight.a*.5),fog*.72);
    c*=mix(1.,.62,smoothstep(.72,1.04,w.y)); c*=mix(.80,1.,smoothstep(-.02,.3,w.y));
    float ld=length((s-uLight.xy)/uV.y); c+=vec3(uFev*.10,uFev*.045,0.)*(1.-w.y);
    o=vec4(max(c,0.),1.); }`;
  var FVS = `#version 300 es
  precision highp float; layout(location=0) in vec2 q; uniform vec4 uM,uS,uView,uCam,uA; uniform float uTime,uBoss; out vec2 vU;
  vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
  void main(){ vU=q; vec2 p=vec2(q.x-.5,q.y-1.); float up=1.-q.y; float T=uTime; float b=sin(T*1.7);
    if(uBoss<.5){ p.x+=sin(T*1.5+q.y*2.6)*.022*up*uA.x+sin(T*2.3+q.x*4.)*.010*up*uA.x; p.x*=1.+b*.010; p.y*=1.+b*.024*uA.x; p.y+=-abs(p.x)*abs(p.x)*sin(T*2.6)*.16*uA.x*up; }
    else { vec2 c=vec2(q.x-.5,q.y-.42); float d=exp(-dot(c,c)*7.); p+=c*(b*.018+.012)*d; p.x+=uA.y*.040*d+sin(T*.8+q.y*3.)*.008; p.y+=sin(T*.9)*.006; p.x+=sin(T*1.9+q.y*7.)*.006*smoothstep(.2,.5,abs(c.x)); }
    p*=uS.xy; p=rot(p,uS.z); vec2 s=uM.xy+p*uM.zw; s=(s-uCam.xy)*uCam.z+uCam.xy+uView.zw; s=rot(s-uCam.xy,uCam.w)+uCam.xy; gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.); }`;
  var FFS = `#version 300 es
  precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT,uNoise; uniform vec4 uFx,uKeyDir; uniform vec3 uEl,uAmb,uKey; uniform float uTime,uBoss,uAl;
  void main(){ vec2 uv=vU; if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) discard; vec4 t=texture(uT,uv,-.35); float a=t.a; vec3 c=t.rgb/max(a,.004); float T=uTime;
    if(uBoss>.5){ vec2 q=(uv-vec2(.5,.45))*vec2(2.02,1.86); float nn=texture(uNoise,uv*.9+vec2(T*.012,-T*.03)).r*.55+texture(uNoise,uv*2.1-vec2(T*.02,T*.05)).g*.3; float r=length(q); a=smoothstep(1.06,.60,r+(nn-.42)*.62); }
    float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), l=dot(c,vec3(.299,.587,.114)); float e=smoothstep(.45,.92,mx)*smoothstep(.10,.55,mx-mn);
    c+=(c-textureLod(uT,uv,2.5).rgb/max(textureLod(uT,uv,2.5).a,.05))*.22;
    c+=c*e*(.55+.65*sin(T*2.2+uv.y*5.)*.5+.65*texture(uNoise,uv*1.6+vec2(0.,T*.12)).r)*(uBoss>.5?.85:.42);
    c*=mix(vec3(1.),uAmb,.45);
    if(uBoss<.5){ vec2 g=vec2(textureLod(uT,uv-vec2(.02,0.),3.).a-textureLod(uT,uv+vec2(.02,0.),3.).a,textureLod(uT,uv-vec2(0.,.02),3.).a-textureLod(uT,uv+vec2(0.,.02),3.).a); float lit=dot(g,uKeyDir.xy); c+=uKey*uKeyDir.z*smoothstep(.10,.8,lit)*(.25+.7*l); c+=uEl*uKeyDir.w*smoothstep(.15,.8,length(g))*(.7+.3*sin(T*9.)); }
    else c+=uEl*uKeyDir.w*.35*smoothstep(.45,1.,length((uv-.5)*2.));
    c=mix(c,vec3(1.5),uFx.x); c=mix(c,c*vec3(1.35,.62,.55)+vec3(.10,0.,0.),uFx.z);
    if(uFx.y>.001){ float d=texture(uNoise,uv*1.3+.13).r*.65+texture(uNoise,uv*3.4).g*.35; float k=uFx.y*1.12; a*=smoothstep(k-.015,k+.03,d); c+=uEl*3.6*exp(-pow((d-k-.02)*15.,2.)); }
    a*=uAl; o=vec4(c*a,a); }`;

  // ---------------------------------------------------------------- setup
  function init() {
    if (!RG || !VX || !arena) throw new Error('modules'); if (window.OSLocal && window.OSLocal.blocked) throw new Error('opened from a folder without assets/local');
    if (/[?&]gl=0/.test(location.search)) throw new Error('disabled'); try { if (localStorage.getItem('orbSirens.gl') === '0') throw new Error('disabled in settings'); } catch (e) { if (/settings/.test(e.message)) throw e; }
    cv = document.createElement('canvas'); cv.id = 'glStage'; cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', premultipliedAlpha: true }); if (!gl) throw new Error('no webgl2');
    // a browser without a real GPU emulates one on the CPU at a few frames a second: use the DOM stage there unless the player insists
    var force = /[?&]gl=1/.test(location.search); try { force = force || localStorage.getItem('orbSirens.gl') === '1'; } catch (e) { } api.forced = force;
    if (!force) { var di = gl.getExtension('WEBGL_debug_renderer_info'), rn = String(gl.getParameter(di ? di.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rn)) { var lx = gl.getExtension('WEBGL_lose_context'); if (lx) lx.loseContext(); throw new Error('software renderer'); } }
    build(); arena.insertBefore(cv, document.getElementById('waveLabel'));
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); api.on = false; root.classList.remove('gl-on'); });
    cv.addEventListener('webglcontextrestored', function () { try { bgT = {}; foT = {}; build(); cur = { key: '', tex: null, old: null, mix: 1, cfg: null }; heroes = []; foes = []; setParty.key = setFoes.key = null; api.on = true; root.classList.add('gl-on'); if (api.resync) api.resync(); kick(); } catch (e) { api.on = false; } });
    if (window.matchMedia && matchMedia('(hover:hover)').matches) window.addEventListener('pointermove', function (e) { pxT = (e.clientX / innerWidth - 0.5) * 2; }, { passive: true });
    api.on = true; root.classList.add('gl-on');
  }
  function build() {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    rig = new RG.Renderer(gl); batch = new VX.Batch(gl, rig.noise, 900); post = new VX.Post(gl); sys = new VX.System(720);
    bgP = RG.compile(gl, VX.QVS, BFS); bgU = RG.uniforms(gl, bgP, 'uT uO uNoise uSz uCam uV uF uFog uRay uTime uMix uPx uEm uHor uFev uLight'.split(' '));
    foP = RG.compile(gl, FVS, FFS); foU = RG.uniforms(gl, foP, 'uM uS uView uCam uA uTime uBoss uT uNoise uFx uKeyDir uEl uAmb uKey uAl'.split(' '));
    foVao = gl.createVertexArray(); gl.bindVertexArray(foVao); var N = 14, v = [], ix = []; for (var y = 0; y <= N; y++) for (var x = 0; x <= N; x++) v.push(x / N, y / N); for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var a = y * (N + 1) + x; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    var b1 = gl.createBuffer(), b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b2); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); foVao.n = ix.length;
  }
  function q() { return FXQ ? FXQ.q : 1; }
  function size() {
    var w = arena.clientWidth, h = arena.clientHeight; if (!w || !h) return false; var d = Math.min(dprCap, window.devicePixelRatio || 1) * scale, cw = Math.max(2, Math.round(w * d)), ch = Math.max(2, Math.round(h * d));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } post.size(cw, ch); if (w !== W || h !== H) { W = w; H = h; layout(true); } return true;
  }

  // ---------------------------------------------------------------- scene graph
  // x%, foot line %, scale, depth: a loose wedge, leader at the point
  var SPOT = [[23.5, 97.5, 0.86, 6], [36, 92, 0.77, 5], [10.5, 92, 0.77, 4], [45.5, 85, 0.68, 3], [30, 81.5, 0.71, 2], [17, 81.5, 0.71, 1]];
  function setParty(ids, live) {
    var HX = window.OSCore && window.OSCore.HERO, key = ids.map(function (id) { var hh = id && HX && HX[id]; return id ? (hh && hh.rig) || id : ''; }).join(','); if (setParty.key === key && heroes.length) return; // v4.4.0: the key carries the art/rig, so a Mythic/Classic art switch rebuilds the party setParty.key = key; var spot = 0;
    heroes = ids.map(function (id, i) { if (!id) return null; var s = SPOT[Math.min(5, spot++)], h = (HX && HX[id]) || D.HEROES.filter(function (x) { return x.id === id; })[0]; if (!h) return null; var rk = h.rig || id;
      return { id: id, i: i, el: h.el, el2: h.el2 || null, m: rig.model(rk, ART.heroImgSrc(h)), A: new RG.Actor(rk, i * 7.3 + 1.7), s: s, x: 0, y: 0, k: 1, ox: 0, oy: 0, dash: null, flash: 0, charge: 0, chargeT: 0, trail: [], enter: 0.9 + spot * 0.09, ph: R() * 6 }; });
    layout();
  }
  function layout(snap) {
    if (!W) return; var hh = H * (W > 560 ? 0.97 : 1.02); if (foes.some(function (f) { return f.boss; })) hh = Math.min(hh, (H * 0.975 - (innerWidth >= 1000 ? 96 : innerWidth <= 620 ? 40 : 84)) / 0.86); /* keep heads clear of the boss bar */ heroes.forEach(function (h) { if (!h) return; h.x = h.s[0] / 100 * W; h.y = h.s[1] / 100 * H; h.k = hh * h.s[2] / 790; });
    if (snap) foes.forEach(place);
  }
  function place(f) {
    var n = f.dom && f.dom.querySelector('.eart'); if (!n) return; var ab = arena.getBoundingClientRect(), t = arena.style.transform; var b = n.getBoundingClientRect(); if (!b.width) return;
    var x = b.left - ab.left, y = b.top - ab.top; f.bx = x + b.width / 2; if (f.boss && !f.cut) { f.size = Math.max(b.width, b.height) * 1.04; f.by = y + b.height * 0.57 + f.size * 0.5; f.cy = y + b.height * 0.50; f.hit = Math.min(b.width, b.height) * 0.36; }
    else { f.size = Math.min(b.height * 1.0, b.width * (foes.length > 2 ? 1.85 : foes.length > 1 ? 1.72 : 1.12)); if (f.hero) f.size = Math.min(b.height * 1.08, H * (W > 560 ? 0.76 : 0.84), W * 0.86 / Math.max(1.4, foes.length * 0.62)); f.by = y + b.height + f.size * 0.02; f.cy = f.by - f.size * 0.48; f.hit = f.size * 0.36; }
  }
  function setFoes(B) {
    var key = B ? B.id + ':' + B.wave + ':' + B.enemies.length : ''; if (key !== setFoes.key) {
      setFoes.key = key; foes = !B ? [] : B.enemies.map(function (e, i) {
        var m = /assets\/enemies\/([\w-]+)\.jpg/.exec(e.art || ''), hr = /assets\/heroes\/([\w-]+)/.exec(e.art || ''), src = m ? 'assets/enemies/cut/' + m[1] + '.webp?v=' + window.OSCore.VERSION : e.art;
        var f = { i: i, el: e.el, boss: !!e.boss, cut: !!(m || hr), hero: hr ? hr[1] : null, born: 0, bx: W * 0.7, by: H * 0.9, cy: H * 0.5, size: H * 0.6, hit: 40, ox: 0, oy: 0, vx: 0, flash: 0, sq: 0, vs: 0, rot: 0, dead: 0, act: null, rage: 0, shield: 0, ph: R() * 20, dom: null, dis: 1 };
        if (f.hero) { var H0 = (window.OSCore && window.OSCore.HERO && window.OSCore.HERO[f.hero]) || D.HEROES.filter(function (x) { return x.id === f.hero; })[0]; f.m = rig.model(H0.rig || f.hero, ART.heroImgSrc(H0)); f.A = new RG.Actor(H0.rig || f.hero, i * 3.1 + 40); } else if (src) f.tex = foT[src] || (foT[src] = RG.texture(gl, src, { pre: true })); return f; });
      prune(); layout();
    }
    if (B) B.enemies.forEach(function (e, i) { var f = foes[i]; if (!f) return; f.dom = document.querySelector('#enemies .enemy[data-i="' + i + '"]'); f.rageOn = !!e.enraged; f.shOn = e.shieldT > 0 ? 1 : e.barrierT > 0 ? 0.8 : 0; f.cd = e.cd; if (e.hp <= 0 && !f.dead) f.dead = 0.001; place(f); });
  }
  function prune() { var ks = Object.keys(foT); if (ks.length > 14) ks.slice(0, ks.length - 10).forEach(function (k) { var t = foT[k]; if (!foes.some(function (f) { return f.tex === t; })) { t.dead = true; gl.deleteTexture(t); delete foT[k]; } }); }
  function setRealm(src) { if (!src || src === cur.key) return; cur.key = src; var id = src.replace(/^.*\/|\.jpg.*$/g, ''); cur.old = cur.tex && cur.tex.ready ? cur.tex : null; cur.cfg = C[id] || C.tower; cur.tex = bgT[src] || (bgT[src] = RG.texture(gl, src, {})); cur.mix = 0; if (sys) sys.P.length = 0; amb = 0; }
  api.sync = function (B, ids, bg) {
    if (!api.on) return; size(); setRealm(bg); var live = !!(B && !B.over), started = B && (!B0 || B0 !== B.id); setParty(ids, live);
    if (started) { heroes.forEach(function (h) { if (h) { h.enter = 0.75 + 0.08 * h.i; h.A.ko = 0; h.charge = h.chargeT = 0; } }); } B0 = B ? B.id : null;
    setFoes(B); var p = B && B.max ? cl(B.hp / B.max, 0, 1) : 1; heroes.forEach(function (h) { if (h) h.A.tired = live ? cl((0.55 - p) / 0.45, 0, 1) : 0; }); danger = live && p < 0.3 ? 1 : 0; dr = live && B.dr ? 1 : 0;
    if (B && B.over && !sync.done) { sync.done = B.id; if (B.hp <= 0) heroes.forEach(function (h) { if (h) h.koT = 1; }); else if (!B.enemies.some(function (e) { return e.hp > 0; })) api.cheer(); } if (live || !B) { sync.done = null; heroes.forEach(function (h) { if (h) h.koT = 0; }); }
    kick();
  };
  var sync = api.sync;

  // ---------------------------------------------------------------- choreography
  function shake(a) { if (FXQ && FXQ.calm) return; cam.trauma = Math.min(1, cam.trauma + a); }
  function wave(x, y, amp, sp) { if (q() < 0.5) return; wv.push({ x: x, y: y, a: amp, t: 0, s: sp || 1.5 }); if (wv.length > 4) wv.shift(); }
  function lamp(el, x, y, i) { light.c = ELC[el] || [1, 1, 1]; light.x = x; light.y = y; light.i = Math.min(1.6, Math.max(light.i, i)); }
  function add(o) { return sys.add(o); }
  function n(k) { return Math.max(1, Math.round(k * Math.max(0.35, q()))); }
  function heroPt(h, fy) { return [h.x + h.ox, h.y - 790 * h.k * (fy == null ? 0.55 : fy)]; }
  api.foeAt = function (dom) { for (var i = 0; i < foes.length; i++) if (foes[i].dom === dom) return foes[i]; return null; };
  var MOTE = { fire: ['spark', 'glow', 'glow'], water: ['droplet', 'droplet', 'shard'], wood: ['leaf', 'leaf', 'spark'], light: ['star', 'feather', 'spark'], dark: ['glow', 'shard', 'spark'], heal: ['glow', 'star', 'petal'] };
  function motes(el, x, y, num, sp, o) { o = o || {}; for (var i = 0; i < n(num); i++) { var a = o.dir == null ? R() * 6.283 : o.dir + rr(-o.spread, o.spread), v = sp * rr(0.3, 1), k = K[pk(MOTE[el] || MOTE.light)], s = k === K.spark ? rr(14, 26) : k === K.star ? rr(7, 14) : k === K.glow ? rr(3, 8) : rr(4, 9); add({ k: k, el: EI[el], x: x + rr(-6, 6), y: y + rr(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: el === 'wood' || el === 'light' ? 90 : el === 'dark' ? -60 : 520, drag: 0.94, w: s * u(), h: k === K.spark ? 1.7 * u() : k === K.leaf ? s * 0.5 * u() : k === K.feather ? s * 0.4 * u() : s * u(), life: rr(0.45, 1.15), rot: R() * 6, vr: rr(-9, 9), flip: k === K.leaf || k === K.petal ? 5 : 0, layer: 1, p1: 1 }); } }
  function u() { return cl(H / 300, 0.65, 1.7); }

  api.attack = function (i, dom) {
    var h = heroes[i]; if (!h) return; var f = api.foeAt(dom), tx = f ? f.bx - f.hit * 1.15 : W * 0.6; h.A.play('strike'); h.dash = { t: 0, d: cl(tx - h.x, W * 0.10, W * 0.42) * (0.72 + 0.28 * R()) }; h.chargeT = 0; h.flash = 0.35;
    cam.tx = f ? (f.bx - W / 2) * 0.10 : 0; cam.tz = 1.045; cam.hold = 0.55;
    add({ k: K.pool, el: EI[h.el], x: h.x, y: h.y - 4, w: 110 * h.k * 2.4, h: 22 * h.k * 2.4, life: 0.45, a: 1.2, fade: 0.3, layer: 0 }); add({ k: K.smoke, el: 7, x: h.x - 14, y: h.y - 8, vx: -60, w: 34 * u(), life: 0.55, grow: 1, a: 0.7, layer: 0 });
  };
  // resolves on impact. Timers rather than frames, so background tabs keep playing at the old pace.
  api.spell = function (el, i, dom, ms) {
    var h = heroes[i], f = api.foeAt(dom); if (!f) return; var S = f.hit * 1.0, e = EI[el] == null ? 7 : EI[el], dur = ms / 1000, tx = f.bx, ty = f.cy, a = h ? heroPt(h, 0.62) : [W * 0.2, H * 0.5], lead = 0.13;
    if (el === 'light') { add({ k: K.rune, el: e, x: tx, y: f.by - 4, w: S * 1.35, h: S * 0.40, life: dur + 0.55, layer: 0 }); add({ k: K.pillar, el: e, x: tx, y: f.by - H * 0.62, w: S * 0.85, h: H * 0.62, life: 0.62, delay: dur - 0.10, a: 0.75, layer: 1 }); }
    else if (el === 'dark') { add({ k: K.voidball, el: e, x: tx, y: ty, w: S * 1.25, life: 0.95, delay: Math.max(0, dur - 0.33), a: 0.8, layer: 1 }); for (var b = 0; b < n(3); b++) bolt(a[0] + W * 0.12, a[1], tx + rr(-S, S) * 0.4, ty + rr(-S, S) * 0.4, e, 0.22, lead + b * 0.05); }
    else { var my = Math.min(a[1], ty) - rr(0.02, 0.16) * H, mx = (a[0] + tx) / 2, x0 = a[0] + W * 0.10; add({ k: K.comet, el: e, x: x0, y: a[1], w: S * 0.62, h: S * 0.27, life: dur - lead, delay: lead, layer: 1, path: function (k) { k = k * k * (2 - k); var v = 1 - k; return [v * v * x0 + 2 * v * k * mx + k * k * tx, v * v * a[1] + 2 * v * k * my + k * k * ty]; }, emit: function (p) { if (R() < 0.75) motes(el, p.x, p.y, 1, 70); } }); }
    setTimeout(function () { if (api.on) impact(el, f, S); }, ms - 12);
  };
  function bolt(x1, y1, x2, y2, e, life, delay) { var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy); add({ k: K.bolt, el: e, x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: l / 2, h: 34 * u(), rot: Math.atan2(dy, dx), life: life || 0.25, delay: delay, layer: 1, a: 1.1 }); }
  function impact(el, f, S) {
    var e = EI[el] == null ? 7 : EI[el], x = f.bx, y = f.cy, ang = rr(-0.75, 0.05); lamp(el, x, y, 1.15); wave(x, y, 0.028, 1.6); shake(0.20);
    add({ k: K.slash, el: e, x: x, y: y, w: S * 1.55, h: S * 1.05, rot: ang, life: 0.42, a: 0.8, layer: 1 }); add({ k: K.ring, el: e, x: x, y: f.by - 3, w: S * 1.9, h: S * 0.44, life: 0.55, layer: 0 }); add({ k: K.glow, el: e, x: x, y: y, w: S * 1.1, life: 0.18, a: 0.55, p1: 1, layer: 1 });
    if (el === 'fire') { add({ k: K.fire, el: e, x: x, y: y - S * 0.1, w: S * 1.45, life: 0.85, a: 0.72, layer: 1 }); add({ k: K.flame, el: e, x: x, y: f.by - S * 0.75, w: S * 0.8, h: S * 0.85, life: 0.75, fade: 0.35, a: 0.42, layer: 1 }); add({ k: K.crack, el: e, x: x, y: f.by - 2, w: S * 1.5, h: S * 0.42, life: 1.6, layer: 0 }); }
    else if (el === 'water') { add({ k: K.splash, el: e, x: x, y: y, w: S * 1.45, rot: R() * 6, life: 0.75, a: 0.72, layer: 1 }); add({ k: K.splash, el: e, x: x, y: f.by - 4, w: S * 1.9, h: S * 0.46, life: 0.9, layer: 0 }); }
    else if (el === 'wood') { add({ k: K.vortex, el: e, x: x, y: y, w: S * 1.55, life: 0.85, layer: 1 }); add({ k: K.vortex, el: e, x: x, y: f.by - 4, w: S * 1.7, h: S * 0.42, life: 0.9, layer: 0, a: 0.8 }); add({ k: K.slash, el: e, x: x, y: y, w: S * 1.4, h: S, rot: ang + 2.1, life: 0.42, delay: 0.07, layer: 1 }); }
    else if (el === 'light') { add({ k: K.star, el: e, x: x, y: y, w: S * 1.5, life: 0.5, a: 0.8, layer: 1 }); for (var i = 0; i < 2; i++) add({ k: K.ring, el: e, x: x, y: y, w: S * (1.2 + i * 0.5), life: 0.6, a: 0.6, delay: i * 0.09, layer: 1 }); }
    else if (el === 'dark') { for (var j = 0; j < n(5); j++) { var an = R() * 6.28; bolt(x, y, x + Math.cos(an) * S * 1.35, y + Math.sin(an) * S * 1.1, e, 0.2, j * 0.05); } }
    motes(el, x, y, 26, 430 * u(), { up: 90 });
  }
  api.hit = function (i, kind, frac, elem) {
    var f = foes[i]; if (!f) return; var big = kind === 'crit' || frac > 0.35, no = kind === 'shield' || frac <= 0; f.flash = no ? 0.15 : big ? 0.8 : 0.55; f.vx += no ? 40 : (big ? 420 : 220) * u(); f.vs += no ? 0.6 : big ? 3.2 : 1.7;
    if (no) { f.shield = 1.6; add({ k: K.hex, el: 1, x: f.bx, y: f.cy, w: f.hit * 1.35, life: 0.45, fade: 0.4, p1: 1.6, layer: 1 }); wave(f.bx, f.cy, 0.014, 1.2); return; }
    if (big) { cam.punch = 1; ca = Math.max(ca, 0.075); zb = Math.max(zb, 0.075); shake(kind === 'crit' ? 0.62 : 0.40); add({ k: K.speed, el: 7, x: W / 2, y: H / 2, w: W * 0.72, h: H * 0.9, life: 0.28, p1: 0.5, a: 0.32, layer: 2 }); wave(f.bx, f.cy, 0.05, 1.9); }
    if (kind === 'crit') { flash = [1, 0.97, 0.9, 0.14]; [[0.7, 0], [-0.8, 0.05]].forEach(function (s) { add({ k: K.slash, el: EI[elem] == null ? 6 : EI[elem], x: f.bx, y: f.cy, w: f.hit * 2.2, h: f.hit * 1.1, rot: s[0], life: 0.5, delay: s[1], a: 0.75, layer: 1 }); }); add({ k: K.star, el: 6, x: f.bx, y: f.cy, w: f.hit * 2.0, life: 0.45, layer: 1 }); add({ k: K.crack, el: 6, x: f.bx, y: f.by - 2, w: f.hit * 2, h: f.hit * 0.55, life: 1.4, layer: 0 }); }
  };
  api.stop = function (ms) { freeze = Math.max(freeze, ms / 1000); };
  api.ko = function (dom, el, boss) {
    var f = api.foeAt(dom); if (!f) return; f.dead = Math.max(f.dead, 0.001); f.koBoss = boss; lamp(el, f.bx, f.cy, 1.5); wave(f.bx, f.cy, boss ? 0.09 : 0.05, boss ? 1.1 : 1.7); shake(boss ? 1 : 0.4);
    for (var i = 0; i < n(boss ? 90 : 34); i++) add({ k: R() < 0.6 ? K.glow : K.shard, el: EI[el], x: f.bx + rr(-1, 1) * f.hit, y: f.cy + rr(-1.2, 1.2) * f.hit, vx: rr(-60, 60), vy: rr(-210, -40), g: -90, drag: 0.97, w: rr(2, 7) * u(), life: rr(0.7, 1.7), delay: R() * 0.45, rot: R() * 6, vr: rr(-6, 6), layer: 1, p1: 1 });
    if (boss) { slow = 1.0; flash = [1, 1, 1, 0.45]; for (i = 0; i < 4; i++) { add({ k: K.ring, el: EI[el], x: f.bx, y: f.cy, w: W * (0.35 + i * 0.16), life: 1.1, delay: i * 0.16, layer: 1 }); add({ k: K.fire, el: EI[el], x: f.bx + rr(-1, 1) * f.hit, y: f.cy + rr(-1, 1) * f.hit, w: f.hit * 1.3, life: 1, delay: i * 0.15, layer: 1 }); } add({ k: K.pillar, el: EI[el], x: f.bx, y: H * 0.45, w: f.hit * 1.4, h: H * 0.62, life: 1.3, delay: 0.25, layer: 1 }); }
    else add({ k: K.ring, el: EI[el], x: f.bx, y: f.by - 4, w: f.hit * 2.4, h: f.hit * 0.6, life: 0.7, layer: 0 });
  };
  api.skill = function (i) { var h = heroes[i]; if (!h) return; h.A.play('cast'); h.cast = 1.35; h.flash = 0.5; var e = EI[h.el]; lamp(h.el, h.x, h.y - H * 0.3, 1.3); cam.tx = (h.x - W / 2) * 0.16; cam.tz = 1.10; cam.hold = 1.2; add({ k: K.rune, el: e, x: h.x, y: h.y - 4, w: 330 * h.k, h: 92 * h.k, life: 1.7, layer: 0 }); add({ k: K.flame, el: e, x: h.x, y: h.y - 420 * h.k, w: 300 * h.k, h: 470 * h.k, life: 1.4, fade: 0.25, a: 0.85, layer: 0 }); add({ k: K.ring, el: e, x: h.x, y: h.y - 4, w: 520 * h.k, h: 140 * h.k, life: 0.7, layer: 0 }); for (var j = 0; j < n(30); j++) add({ k: K.glow, el: e, x: h.x + rr(-150, 150) * h.k, y: h.y - rr(0, 60) * h.k, vy: rr(-260, -90) * u(), w: rr(2, 5) * u(), life: rr(0.6, 1.4), delay: R() * 0.8, wob: 30, wf: 4, layer: 1, p1: 1 }); };
  api.nova = function (x, y, el, sz) { var ab = arena.getBoundingClientRect(); x -= ab.left; y -= ab.top; if (y > H + 30 || x > W + 30) return false; sz = Math.min(sz, H * 0.9); var e = EI[el] == null ? 7 : EI[el]; lamp(el, x, y, 1.4); wave(x, y, 0.06, 1.4); shake(0.5); add({ k: { fire: K.fire, water: K.splash, wood: K.vortex, light: K.star, dark: K.voidball }[el] || K.blossom, el: e, x: x, y: y, w: sz * 0.85, life: 1, layer: 1 }); for (var i = 0; i < 3; i++) add({ k: K.ring, el: e, x: x, y: y, w: sz * (0.5 + i * 0.3), life: 0.75, delay: i * 0.1, layer: 1 }); motes(el, x, y, 46, 520 * u(), { up: 60 }); return true; };
  api.foeAct = function (i) { var f = foes[i]; if (!f) return; f.act = { t: 0 }; if (f.A) f.A.play('strike'); lamp(f.el, f.bx, f.cy, 0.9); if (f.boss) { wave(f.bx, f.cy, 0.035, 1.2); add({ k: K.glow, el: EI[f.el], x: f.bx, y: f.cy, w: f.hit * 2, life: 0.35, p1: 1, layer: 1 }); } };
  api.hurt = function (frac, el) {
    var e = EI[el] == null ? 0 : EI[el]; heroes.forEach(function (h) { if (!h || h.enter > 0) return; h.A.play('hurt'); h.flash = 0.75; h.ox -= 6; }); shake(0.30 + Math.min(0.6, frac * 2.2)); ca = Math.max(ca, 0.05); flash = [0.75, 0.04, 0.08, 0.16 + Math.min(0.2, frac)]; var x = W * 0.24, y = H * 0.58;
    if (dr) add({ k: K.hex, el: 1, x: x, y: H * 0.62, w: W * 0.24, h: H * 0.46, life: 0.6, fade: 0.3, p1: 1.7, layer: 1 }); for (var s = 0; s < 3; s++) add({ k: K.slash, el: e, x: x + rr(-0.02, 0.08) * W, y: y + (s - 1) * H * 0.10, w: H * 0.40, h: H * 0.24, rot: 2.75 + rr(-0.12, 0.12), life: 0.42, delay: s * 0.045, a: 0.55, layer: 1 }); motes(el || 'fire', x, y, 16, 300 * u(), { dir: Math.PI, spread: 0.9 }); wave(x, y, 0.03, 1.5); };
  api.heal = function () { add({ k: K.aurora, el: 5, x: W * 0.25, y: H * 0.5, w: W * 0.30, h: H * 0.55, life: 1.5, a: 0.42, layer: 1 }); lamp('wood', W * 0.25, H * 0.8, 0.7); for (var i = 0; i < n(26); i++) add({ k: pk([K.glow, K.star, K.petal]), el: pk([5, 2]), x: rr(0.02, 0.48) * W, y: H * rr(0.7, 1), vy: rr(-130, -50), w: rr(3, 8) * u(), life: rr(0.8, 1.6), delay: R() * 0.5, wob: 30, wf: 3, layer: 1, flip: 3, p1: 1 }); heroes.forEach(function (h) { if (h) h.flash = Math.max(h.flash, 0.25); }); };
  api.charge = function (arr) { var mx = Math.max.apply(null, arr.concat([1])); heroes.forEach(function (h, i) { if (h && arr[i] > 0) { var v = 0.35 + 0.65 * Math.sqrt(arr[i] / mx); if (v > h.chargeT + 0.02 || !h.chargeT) { motes(h.el, h.x, h.y - 300 * h.k, 5, 120, { up: 80 }); h.flash = Math.max(h.flash, 0.22); } h.chargeT = Math.max(h.chargeT, v); } }); };
  api.discharge = function () { heroes.forEach(function (h) { if (h) h.chargeT = 0; }); };
  api.cheer = function () { heroes.forEach(function (h, i) { if (h) setTimeout(function () { h.A.play('cheer'); }, i * 70); }); cam.tx = -W * 0.03; cam.tz = 1.06; cam.hold = 1.6; for (var i = 0; i < n(60); i++) add({ k: pk([K.star, K.glow, K.petal, K.feather]), el: pk([6, 3, 5]), x: rr(0, W), y: rr(-0.3, 0.1) * H, vx: rr(-20, 20), vy: rr(50, 130), w: rr(3, 9) * u(), h: rr(3, 6) * u(), life: rr(1.5, 3), delay: R() * 0.8, vr: rr(-3, 3), wob: 30, wf: 2, flip: 3, layer: 2, p1: 1 }); };
  api.fever = function (v) { feverT = v ? 1 : 0; };
  api.boss = function (dom) { var f = api.foeAt(dom); if (!f) return; f.born = -0.25; f.dis = 1; wave(f.bx, f.cy, 0.08, 0.9); shake(0.7); lamp(f.el, f.bx, f.cy, 1.5); };
  api.shake = function (p) { shake(cl(p / 26, 0, 0.6)); };

  // ---------------------------------------------------------------- ambient particles per realm
  var amb = 0, rePlace = 0;
  function ambient(dt) {
    var c = cur.cfg; if (!c) return; amb += dt * ({ ember: 16, petal: 7, firefly: 7, feather: 5, wisp: 10, bubble: 8, mote: 9 }[c.p] || 8) * Math.max(0.35, q()) * (W / 560 + 0.4) * (1 + fever * 1.6);
    while (amb >= 1) { amb--; var x = rr(-0.05, 1.05) * W, s = u(), near = R() < 0.14, L = near ? 2 : 0, z = near ? 2.6 : 1, o = { x: x, layer: L, fade: 0.25, a: near ? 0.5 : 1, p1: 0 };
      if (c.p === 'ember') { o.k = R() < 0.75 ? K.glow : K.spark; o.el = 0; o.y = H + 8; o.vx = rr(-18, 22); o.vy = rr(-110, -35); o.w = (o.k === K.spark ? 9 : rr(1.6, 3.6)) * s * z; o.h = o.k === K.spark ? 1.2 : 0; o.life = rr(1.8, 4); o.wob = 26; o.wf = rr(2, 5); }
      else if (c.p === 'petal') { o.k = K.petal; o.el = 5; o.y = -10; o.vx = rr(10, 46); o.vy = rr(18, 48); o.w = rr(3, 5.5) * s * z; o.life = rr(5, 9); o.vr = rr(-2.4, 2.4); o.wob = 24; o.wf = rr(1, 2.4); o.flip = rr(1.5, 4); }
      else if (c.p === 'firefly') { if (R() < 0.62) { o.k = K.glow; o.el = 2; o.y = rr(0.25, 1) * H; o.vx = rr(-14, 14); o.vy = rr(-14, 8); o.w = rr(2, 4) * s * z; o.life = rr(2.5, 5); o.fade = 0.4; o.wob = 24; o.wf = rr(1, 3); } else { o.k = K.leaf; o.el = 2; o.y = -8; o.vx = rr(-6, 34); o.vy = rr(20, 48); o.w = rr(4, 7) * s * z; o.h = o.w * 0.5; o.life = rr(5, 8); o.vr = rr(-2, 2); o.wob = 30; o.wf = rr(1, 3); o.flip = rr(2, 5); } }
      else if (c.p === 'feather') { if (R() < 0.5) { o.k = K.feather; o.el = 3; o.y = -8; o.vx = rr(-14, 22); o.vy = rr(14, 34); o.w = rr(6, 11) * s * z; o.h = o.w * 0.42; o.life = rr(6, 10); o.vr = rr(-1.2, 1.2); o.wob = 34; o.wf = rr(0.8, 1.8); o.flip = rr(1, 2); } else { o.k = K.star; o.el = 3; o.y = rr(0, 0.85) * H; o.w = rr(4, 9) * s; o.life = rr(0.9, 2); } }
      else if (c.p === 'wisp') { o.k = R() < 0.8 ? K.glow : K.smoke; o.el = 4; o.y = rr(0.35, 1.05) * H; o.vx = rr(-22, 22); o.vy = rr(-46, -10); o.w = (o.k === K.smoke ? rr(26, 60) : rr(2, 4.5)) * s * z; o.life = rr(2, 4.5); o.fade = 0.4; o.wob = 34; o.wf = rr(1.5, 4); }
      else if (c.p === 'bubble') { o.k = K.droplet; o.el = 1; o.y = H + 6; o.vy = rr(-60, -24); o.w = rr(2, 6) * s * z; o.life = rr(3, 6); o.wob = 26; o.wf = rr(2, 4); }
      else { o.k = K.glow; o.el = 1; o.y = rr(0, 1) * H; o.vx = rr(-8, 8); o.vy = rr(-20, -5); o.w = rr(1.6, 3.4) * s * z; o.life = rr(2.5, 5); o.fade = 0.4; }
      add(o); }
  }

  // ---------------------------------------------------------------- frame
  function spring(o, x, v, k, c, dt) { o[v] += (-o[x] * k - o[v] * c) * dt; o[x] += o[v] * dt; }
  function step(dt0) {
    var dt = dt0; if (freeze > 0) { freeze -= dt0; dt *= 0.05; } else if (slow > 0) { slow -= dt0; dt *= 0.32; } T += dt;
    cam.hold -= dt; if (cam.hold <= 0) { cam.tx = 0; cam.ty = 0; cam.tz = 1; } var e = 1 - Math.pow(0.002, dt); cam.x += (cam.tx - cam.x) * e; cam.y += (cam.ty - cam.y) * e; cam.z += (cam.tz - cam.z) * e; cam.punch *= Math.pow(0.004, dt0); cam.trauma = Math.max(0, cam.trauma - dt0 * 1.7);
    ca *= Math.pow(0.004, dt0); zb *= Math.pow(0.0008, dt0); flash[3] *= Math.pow(0.0016, dt0); light.i *= Math.pow(0.012, dt); px += (pxT - px) * Math.min(1, dt0 * 4); fever += (feverT - fever) * Math.min(1, dt0 * 4); cur.mix = Math.min(1, cur.mix + (cur.tex && cur.tex.ready ? dt0 * 1.6 : 0));
    for (var i = wv.length - 1; i >= 0; i--) { wv[i].t += dt; if (wv[i].t > 0.7) wv.splice(i, 1); }
    heroes.forEach(function (h) { if (!h) return; if (h.enter > 0) h.enter = Math.max(0, h.enter - dt); var ox = 0, d = h.dash;
      if (d) { d.t += dt; var t = d.t; ox = t < 0.13 ? -0.10 * d.d * RG.ease(t / 0.13) : t < 0.25 ? d.d * (-0.10 + 1.12 * RG.out((t - 0.13) / 0.12)) : t < 0.43 ? d.d * 1.02 : d.d * 1.02 * (1 - RG.ease((t - 0.43) / 0.30)); if (t > 0.74) h.dash = null; }
      if (h.cast > 0) { h.cast -= dt; ox += W * 0.07 * RG.env(1.35 - h.cast, 0, 0.18, 1.0, 1.35); }
      var en = h.enter > 0 ? -W * 0.55 * Math.pow(Math.min(1, h.enter / 0.6), 2) : 0; h.kick = (h.kick || 0) + (h.ox < -5.9 && !d ? 0 : 0); h.ox = ox + en; h.speed = Math.abs(h.ox - (h.lastX || 0)) / Math.max(dt, 0.001); h.lastX = h.ox;
      h.A.ko += ((h.koT || 0) - h.A.ko) * Math.min(1, dt * 4); h.A.turn[0] = px * 0.8 + (d ? 0.4 : 0); h.A.wind = 1 + fever * 0.8 + h.charge * 0.7; h.A.lift = h.charge * 0.35; h.A.step(dt, T, h.ox / h.k); h.flash = Math.max(0, h.flash - dt0 * 3.6); h.charge += (h.chargeT - h.charge) * Math.min(1, dt * 7);
      if (h.speed > W * 0.7) { h.trail.push({ x: h.ox, a: 0.55, A: { P: h.A.P, T: h.A.T, windNow: h.A.windNow, lx: h.A.lx, ly: h.A.ly, liftNow: h.A.liftNow, blink: 0, turn: h.A.turn } }); if (h.trail.length > 5) h.trail.shift(); } h.trail.forEach(function (g) { g.a -= dt * 2.6; }); h.trail = h.trail.filter(function (g) { return g.a > 0; });
      if (h.charge > 0.2 && R() < dt * 16 * h.charge) motes(h.el, h.x + rr(-60, 60) * h.k, h.y - 30 * h.k, 1, 30, { dir: -1.57, spread: 0.3, up: 120 }); });
    foes.forEach(function (f) { f.born += dt; var ready = f.A ? f.m.tex.ready : f.tex && f.tex.ready; if (!f.dead) { if (ready && f.born > 0.10 * f.i) f.dis = Math.max(0, f.dis - dt * 1.9); else if (!ready) f.born = Math.min(f.born, 0); } else { f.dead += dt; f.dis = Math.min(1, Math.max(f.dis, (f.dead - 0.10) / (f.koBoss ? 1.5 : 0.75))); }
      spring(f, 'ox', 'vx', 190, 15, dt); spring(f, 'sq', 'vs', 260, 14, dt); f.flash = Math.max(0, f.flash - dt0 * 5.2); f.rage += ((f.rageOn ? 1 : 0) - f.rage) * Math.min(1, dt * 3); f.shield += (f.shOn - f.shield) * Math.min(1, dt * 5);
      f.lx = 0; f.ly = 0; if (f.act) { f.act.t += dt; var t = f.act.t; f.lx = t < 0.12 ? 0.10 * RG.ease(t / 0.12) : t < 0.22 ? 0.10 - 0.42 * RG.out((t - 0.12) / 0.10) : -0.32 * (1 - RG.ease((t - 0.22) / 0.35)); f.ly = -0.10 * Math.sin(Math.min(1, t / 0.5) * Math.PI); if (t > 0.6) f.act = null; } if (f.A) f.A.step(dt, T, -(f.ox + f.lx * f.size) / Math.max(0.1, f.size / 790));
      if (f.rage > 0.3 && !f.dead && R() < dt * 26) add({ k: K.glow, el: 0, x: f.bx + rr(-0.9, 0.9) * f.hit, y: f.by - rr(0, 0.6) * f.size, vy: rr(-150, -60), w: rr(2, 5) * u(), life: rr(0.5, 1), layer: 1, p1: 1 });
      if (!f.dead && f.cd <= 1 && f.boss && R() < dt * 14) add({ k: K.glow, el: EI[f.el], x: f.bx + rr(-1.6, 1.6) * f.hit, y: f.cy + rr(-1.2, 1.2) * f.hit, life: 0.6, w: rr(2, 5) * u(), layer: 1, path: (function (x, y, tx, ty) { return function (k) { k = k * k; return [x + (tx - x) * k, y + (ty - y) * k]; }; })(f.bx + rr(-1.8, 1.8) * f.hit, f.cy + rr(-1.4, 1.4) * f.hit, f.bx, f.cy) }); });
    rePlace -= dt0; if (rePlace <= 0) { rePlace = 0.2; foes.forEach(place); }
    ambient(dt); sys.step(dt); batch.T = T;
  }
  function drawFoe(f, view, camv, c, key) {
    if (f.dis >= 1) return; var s = f.size, el = ELC[f.el] || [1, 1, 1], ld = f.flash > 0.1 ? 1 : 0;
    if (f.A) { if (f.A.P) { rig.draw(f.m, f.A, { x: f.bx + f.ox + f.lx * s, y: f.by + f.ly * s, scale: s / 790, flip: true, view: view, cam: camv, el: el, amb: c.amb, key: key, dir: [c.dir[0], c.dir[1], c.dir[2] + light.i * 0.5, f.rage * 0.8], flash: f.flash * 0.75, dissolve: f.dis }); } return; }
    if (!f.tex || !f.tex.ready) return; var boss = f.boss && !f.cut; gl.useProgram(foP); gl.bindVertexArray(foVao); gl.uniform4f(foU.uM, f.bx + f.ox + f.lx * s, f.by + f.ly * s, s, s); gl.uniform4f(foU.uS, 1 + f.sq * 0.9, 1 - f.sq, f.ox * 0.0016 + (f.dead ? 0.05 : 0), 0); gl.uniform4fv(foU.uView, view); gl.uniform4fv(foU.uCam, camv); gl.uniform4f(foU.uA, 1 + f.rage * 0.8, px, 0, 0); gl.uniform1f(foU.uTime, T * (1 + f.rage * 0.5) + f.ph); gl.uniform1f(foU.uBoss, boss ? 1 : 0);
    gl.uniform4f(foU.uFx, f.flash * (boss ? 0.45 : 0.72), f.dis, f.rage, 0); gl.uniform4f(foU.uKeyDir, c.dir[0], c.dir[1], c.dir[2] + light.i * 0.6, f.rage * 0.9 + (f.cd <= 1 ? 0.35 * (0.5 + 0.5 * Math.sin(T * 7)) : 0)); gl.uniform3fv(foU.uEl, f.rage > 0.5 ? [1.2, 0.2, 0.1] : el); gl.uniform3fv(foU.uAmb, c.amb); gl.uniform3fv(foU.uKey, key); gl.uniform1f(foU.uAl, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.uniform1i(foU.uT, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rig.noise); gl.uniform1i(foU.uNoise, 2); gl.drawElements(gl.TRIANGLES, foVao.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
  }
  function render() {
    var c = cur.cfg || C.tower, tr = cam.trauma * cam.trauma, sx = (Math.sin(T * 61) + Math.sin(T * 37.3)) * 0.5 * tr * 11 * u(), sy = (Math.sin(T * 53.7) + Math.sin(T * 41.1)) * 0.5 * tr * 9 * u(), z = cam.z + cam.punch * 0.045, view = [W, H, sx - cam.x, sy - cam.y], camv = [W / 2, H * 0.55, z, Math.sin(T * 47) * tr * 0.010];
    var L = light.i, key = [c.key[0] + (light.c[0] * 1.5 - c.key[0]) * Math.min(1, L), c.key[1] + (light.c[1] * 1.5 - c.key[1]) * Math.min(1, L), c.key[2] + (light.c[2] * 1.5 - c.key[2]) * Math.min(1, L)];
    post.begin(); gl.disable(gl.BLEND); gl.useProgram(bgP); var t = cur.tex && cur.tex.ready ? cur.tex : cur.old; if (t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cur.old || t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rig.noise); gl.uniform1i(bgU.uT, 0); gl.uniform1i(bgU.uO, 1); gl.uniform1i(bgU.uNoise, 2); gl.uniform4f(bgU.uSz, t.w, t.h, 0, 0); gl.uniform4fv(bgU.uCam, camv); gl.uniform4f(bgU.uV, W, H, view[2], view[3]); gl.uniform4fv(bgU.uF, c.f); gl.uniform4fv(bgU.uFog, c.fog); gl.uniform4fv(bgU.uRay, c.ray); gl.uniform1f(bgU.uTime, T); gl.uniform1f(bgU.uMix, cur.old ? cur.mix : 1); gl.uniform1f(bgU.uPx, px); gl.uniform1f(bgU.uEm, c.em * (1 + 0.15 * L)); gl.uniform1f(bgU.uHor, c.hor); gl.uniform1f(bgU.uFev, fever); gl.uniform4f(bgU.uLight, light.x, light.y, 0, L); gl.bindVertexArray(post.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.clearColor(0.05, 0.03, 0.09, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    foes.forEach(function (f) { if (f.boss && !f.cut) drawFoe(f, view, camv, c, key); });
    // contact shadows and light pools
    if (L > 0.05) batch.push(K.pool, light.x, H * 0.92, W * 0.42, H * 0.13, 0, 0, 0, VX.EL[Object.keys(ELC).filter(function (e) { return ELC[e] === light.c; })[0]] || 7, L * 0.8);
    foes.forEach(function (f) { if (f.dis >= 1 || f.boss && !f.cut) return; batch.push(K.shadow, f.bx + f.ox + f.lx * f.size, f.by - 3, f.size * 0.36, f.size * 0.075, 0, 0, 0, 7, (1 - f.dis), 1); batch.push(K.pool, f.bx, f.by - 3, f.size * 0.44, f.size * 0.10, 0, 0, 0, EI[f.el], 0.40 * (1 - f.dis)); });
    heroes.forEach(function (h) { if (!h) return; batch.push(K.shadow, h.x + h.ox, h.y - 2, 150 * h.k * 1.25, 27 * h.k * 1.25, 0, 0, 0, 7, 1, 1); if (h.charge > 0.03) { batch.push(K.pool, h.x + h.ox, h.y - 2, 200 * h.k, 46 * h.k, 0, 0, 0, EI[h.el], h.charge * 1.2); batch.push(K.flame, h.x + h.ox, h.y - 330 * h.k, 235 * h.k, 360 * h.k, 0, 0.4, h.i, EI[h.el], h.charge * 0.55); } });
    sys.draw(batch, 0); batch.flush(view, camv, T);
    var order = heroes.filter(Boolean).sort(function (a, b) { return (a.dash || a.cast > 0 ? 9 : a.s[3]) - (b.dash || b.cast > 0 ? 9 : b.s[3]); });
    function hero(h) {
      var far = 1 - (h.s[2] - 0.67) / 0.23, el = ELC[h.el] || [1, 1, 1], amb2 = [c.amb[0] * (1 - 0.20 * far), c.amb[1] * (1 - 0.20 * far), c.amb[2] * (1 - 0.14 * far)], base = { y: h.y, scale: h.k, view: view, cam: camv, el: el, amb: amb2, key: key, dir: [c.dir[0], c.dir[1], (c.dir[2] + L * 0.55) * (1 - 0.35 * far), h.charge * 0.55 + (h.A.glow || 0) * 0.5 + (h.el2 ? 0.16 : 0)] }; if (h.el2) { base.el = ELC[h.el2] || el; base.key = [key[0] * 0.55 + el[0] * 0.8, key[1] * 0.55 + el[1] * 0.8, key[2] * 0.55 + el[2] * 0.8]; }
      if (c.refl && q() >= 0.6 && !h.dash) rig.draw(h.m, h.A, Object.assign({}, base, { x: h.x + h.ox, squashY: -0.55, alpha: c.refl, tint: c.fog.slice(0, 3), tintAmt: 0.35 }));
      h.trail.forEach(function (g) { rig.draw(h.m, g.A, Object.assign({}, base, { x: h.x + g.x, alpha: g.a * 0.55, tint: el, tintAmt: 0.85, additive: 0.9 })); });
      rig.draw(h.m, h.A, Object.assign({}, base, { x: h.x + h.ox, flash: h.flash * 0.42, sheen: 0.10 }));
    }
    var dash = order.filter(function (h) { return h.dash || h.cast > 0; }); order.forEach(function (h) { if (!h.dash && !(h.cast > 0)) hero(h); }); foes.slice().sort(function (a, b) { return a.by - b.by; }).forEach(function (f) { if (!(f.boss && !f.cut)) drawFoe(f, view, camv, c, key); }); dash.forEach(hero);
    foes.forEach(function (f) { if (f.shield > 0.03 && f.dis < 0.5) batch.push(K.hex, f.bx + f.ox, f.boss ? f.cy : f.by - f.size * 0.46, f.boss ? f.hit * 1.25 : f.size * 0.47, f.boss ? f.hit * 1.25 : f.size * 0.52, 0, 0, f.ph, 1, Math.min(1, f.shield), f.shield); if (f.rage > 0.05 && f.dis < 0.5 && !f.boss) batch.push(K.flame, f.bx, f.by - f.size * 0.42, f.size * 0.42, f.size * 0.48, 0, 0, f.ph, 0, f.rage * 0.35); });
    if (dr) batch.push(K.hex, W * 0.25, H * 0.60, W * 0.235, H * 0.46, 0, 0, 1, 1, 0.55, 0.7);
    sys.draw(batch, 1); sys.draw(batch, 2); batch.flush(view, camv, T);
    waves.fill(0); wv.forEach(function (w, i) { var k = w.t / 0.7; waves[i * 4] = (w.x - W / 2) * z / W + 0.5; waves[i * 4 + 1] = 1 - ((w.y - H * 0.55) * z + H * 0.55) / H; waves[i * 4 + 2] = w.t * w.s; waves[i * 4 + 3] = w.a * (1 - k) * (1 - k); });
    post.end(cv.width, cv.height, { bloom: q() < 0.5 || scale < 0.6 ? 0 : 0.50 + fever * 0.14, waves: waves, ca: ca + 0.004, zoomBlur: zb, flash: flash, vig: 0.38 + danger * (0.16 + 0.10 * Math.sin(T * 5)), lift: c.lift, gain: [(c.gain ? c.gain[0] : 1) + fever * 0.05 + danger * 0.05, (c.gain ? c.gain[1] : 1) + fever * 0.015 - danger * 0.03, (c.gain ? c.gain[2] : 1) - fever * 0.03 - danger * 0.03], sat: 1.07 + fever * 0.06 });
  }
  // frame governor: drop internal resolution before dropping frames; idle scenes on touch devices run at half rate
  var acc = 0, frames = 0, skip = 0, coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches, good = 0;
  function busy() { return sys.P.some(function (p) { return p.layer === 1; }) || cam.trauma > 0.01 || cam.hold > 0 || heroes.some(function (h) { return h && (h.dash || h.A.act || h.enter > 0 || h.charge > 0.05); }) || foes.some(function (f) { return f.dead && f.dis < 1 || f.act || f.dis > 0 && !f.dead; }) || px !== 0 && Math.abs(pxT - px) > 0.02; }
  function visible() { return api.on && !document.hidden && !root.classList.contains('scene-full') && root.dataset.view === 'battle' && !(window.OSTitle && window.OSTitle.open) && document.getElementById('modal').className.indexOf('hidden') >= 0; }
  function loop(now) {
    raf = 0; if (!visible()) { last = 0; setTimeout(kick, 250); return; } raf = requestAnimationFrame(loop);
    if (coarse && !busy()) { skip = !skip; if (skip) return; } var ms = last ? now - last : 16; last = now; var dt = Math.min(0.05, ms / 1000); if (!size()) return;
    try { step(dt); render(); } catch (e) { api.on = false; api.reason = String(e && e.stack || e); root.classList.remove('gl-on'); console.warn('GL stage off', e); return; }
    if (ms < 1000 && (ms > 60 || !(coarse && !busy()))) { acc += ms; if (++frames >= 45 || acc > 1800 && frames > 5) { var av = acc / frames; acc = frames = 0; if (!api.lock) { if (av > 55 && scale <= 0.5 && !api.forced) { if (++poor >= 2) { surrender(); return; } } else poor = 0; if (av > 23 && scale > 0.5) { scale = av > 60 ? 0.5 : Math.max(0.5, scale - 0.15); good = 0; } else if (av < 17.2 && scale < 1 && ++good > 8) { scale = Math.min(1, scale + 0.1); good = 0; } } } }
  }
  // still a slideshow at half resolution: hand the battle to the DOM renderer for this session
  var poor = 0;
  function surrender(why) {
    if (!api.on && api.reason) return; api.on = false; api.reason = why || 'too slow'; root.classList.remove('gl-on'); var b = window.OSBoardGL; if (b && b.on) { b.on = false; root.classList.remove('glb-on'); if (b.onlost) b.onlost(); } if (window.OSScene) window.OSScene.giveUp();
    if (window.OSCore && window.OSCore.toast) window.OSCore.toast(why ? 'Your browser blocked the new graphics, so the classic look is on.' : 'Switched to lighter graphics to keep battles smooth.');
  }
  api.refuse = function () { setTimeout(function () { surrender('pictures blocked by the browser'); }, 0); };
  function kick() { if (!raf && api.on) { if (visible()) { last = 0; raf = requestAnimationFrame(loop); } else setTimeout(kick, 250); } }
  api.kick = kick; Object.defineProperty(api, 'info', { get: function () { return { on: api.on, scale: scale, W: W, H: H, parts: sys ? sys.P.length : 0, hdr: post && post.hdr, reason: api.reason }; } });
  api._debug = { step: function (dt, k) { size(); for (var i = 0; i < (k || 1); i++) step(dt); }, render: render, setScale: function (s) { scale = s; api.lock = true; }, get heroes() { return heroes; }, get foes() { return foes; }, cam: cam };
  try { init(); } catch (e) { api.on = false; api.reason = String(e && e.message || e); }
  return api;
})();
