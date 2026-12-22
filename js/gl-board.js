/* Orb Sirens v3.1 - puzzle board renderer (WebGL2). Orbs are glass spheres with their element simulated inside, lit by each other and by the
   orb in your hand. game.js still owns all positions and rules and hands over a draw list each frame. Falls back to the 2D board. */
window.OSBoardGL = (function () {
  'use strict';
  var RG = window.OSRig, VX = window.OSVfx, K = VX && VX.K, EI = VX && VX.EL, root = document.documentElement, wrap = document.getElementById('boardWrap'), R = Math.random;
  var TY = ['fire', 'water', 'wood', 'light', 'dark', 'heal', 'jammer', 'poison', 'white'], RGB = [[1, .24, .10], [.14, .52, 1], [.20, .80, .25], [1, .78, .16], [.62, .26, 1], [1, .38, .68], [.42, .45, .54], [.48, .16, .80], [.9, .86, 1]];
  var api = { on: false }, cv, gl, noise, bp, bu, op, ou, qv, ob, sys, batch, atlas, colT, W = 0, H = 0, T = 0, last = 0, waves = [], held = null, lampI = 0, lamp = [0, 0, 0], shk = 0, n = 0, D = new Float32Array(48 * 12), colD = new Uint8Array(6 * 5 * 4), colC = new Float32Array(6 * 5 * 3), scale = 1;
  var BG = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uC,uN; uniform vec2 uS; uniform float uT; uniform vec4 uL; uniform vec3 uLc;
  void main(){ vec2 g=vec2(uv.x,1.-uv.y); vec2 c=g*vec2(6.,5.), f=fract(c)-.5, id=floor(c); vec3 lit=texture(uC,g).rgb; float ck=mod(id.x+id.y,2.);
    vec3 b=mix(vec3(.062,.034,.115),vec3(.098,.055,.168),ck); float n=texture(uN,g*vec2(1.2,1.)+vec2(uT*.006,uT*.004)).r; b*=.75+.55*n;
    vec2 a=abs(f); float box=max(a.x,a.y); float ed=smoothstep(.5,.475,box); float r=length(f);
    b+=lit*(.10+.30*smoothstep(.62,.2,r))*.62; b*=mix(.35,1.,ed);
    float run=pow(texture(uN,vec2(c.x*.05+c.y*.05-uT*.05,.31)).g,3.)*2.2; b+=(lit*.55+vec3(.14,.07,.24))*(1.-smoothstep(.0,.030,abs(box-.482)))*(.25+run);
    b*=1.-.55*smoothstep(.46,.28,length(f-vec2(0.,.07)));
    float d=length((g-uL.xy)*uS)/uS.x; b+=uLc*uL.z*.55*exp(-d*d*26.);
    b*=1.-.35*smoothstep(.55,1.,length((g-.5)*vec2(1.25,1.25))*1.25); o=vec4(b,1.); }`;
  var OVS = `#version 300 es
  precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 a1; layout(location=3) in vec4 a2; uniform vec2 uS; out vec2 vQ; flat out vec4 v1; flat out vec4 v2; flat out vec2 vC; flat out float vR;
  void main(){ vQ=q*1.42; v1=a1; v2=a2; vC=a0.xy; vR=a0.z; vec2 s=a0.xy+q*1.42*a0.zw; gl_Position=vec4(s.x/uS.x*2.-1.,1.-s.y/uS.y*2.,0.,1.); }`;
  var OFS = `#version 300 es
  precision highp float; in vec2 vQ; flat in vec4 v1; flat in vec4 v2; flat in vec2 vC; flat in float vR; out vec4 o; uniform sampler2D uA,uN; uniform float uT; uniform vec4 uL; uniform vec3 uLc; uniform vec2 uPt; uniform mat3 uP[9];
  float n1(vec2 p){return texture(uN,p).r;} float n2(vec2 p){return texture(uN,p).g;}
  vec3 ramp(mat3 m,float h){ h=clamp(h,0.,1.3); return h<.5?mix(m[0]*.35,m[0],h/.5):h<.85?mix(m[0],m[1],(h-.5)/.35):mix(m[1],m[2],min(1.,(h-.85)/.45)); }
  void main(){ vec2 q=vQ; int k=int(v1.x+.5); float sd=v1.w*3.7, T=uT+sd*4., r=length(q), fw=fwidth(r)*1.2; mat3 M=uP[k]; vec3 cD=M[0], cM=M[1], cH=M[2];
    float sh=smoothstep(1.36,.72,length((q-vec2(0.,.17+.12*v2.x))*vec2(.98,1.02)))*(.62-.18*v2.x); float gl=v2.y; vec3 hal=cM*gl*pow(max(0.,1.-(r-.9)/.5),2.)*step(.9,r)*.8;
    float a=smoothstep(1.,1.-fw,r); vec3 c=vec3(0.);
    if(r<1.){ float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(q,z); vec2 p=q*(1.16-.42*z)+uPt*.05*z; float v=p.y*.5+.5;
      if(k==0){ float f=n1(vec2(p.x*.42+sd,p.y*.30+T*.24))*.62+n2(vec2(p.x*.8-sd,p.y*.55+T*.46))*.48; float h=v*.78+(f-.5)*1.05-abs(p.x)*.16; c=ramp(M,h*1.05+.06); }
      else if(k==1){ float w=.02+sin(T*1.3+p.x*3.)*.055+sin(T*2.1-p.x*5.)*.025; float ca=pow(n2(p*.42+vec2(T*.05,sd))*n2(p*.36-vec2(T*.045,sd))*3.,2.4); float dp=smoothstep(w-.03,w+.03,p.y); c=mix(cM*.42+cD*.4,ramp(M,.44-.26*p.y),dp); c+=cH*(exp(-pow((p.y-w)*26.,2.))*.42+ca*.42*dp); vec2 b=vec2(fract(p.x*1.7+sd)-.5,fract(p.y*1.4+T*.22+floor(p.x*1.7+sd)*.37)-.5); c+=cH*smoothstep(.10,.06,length(b*vec2(.8,1.)))*smoothstep(.03,.07,length(b*vec2(.8,1.)))*dp*.5; }
      else if(k==2){ float an=atan(p.y,p.x)+length(p)*1.6-T*.25; float vn=pow(1.-abs(sin(an*2.5+n1(p*.4+sd)*3.)),7.); float f=n1(p*.36+vec2(T*.03,sd)); c=ramp(M,.30+.34*f+.10*(1.-v)); c+=cM*vn*.55; vec2 g=fract(p*2.1+vec2(sin(T*.6)*.1,T*.12)+sd)-.5; c+=cH*smoothstep(.13,.0,length(g))*.55*step(.55,n2(floor(p*2.1+vec2(0.,T*.12)+sd)*.17)); }
      else if(k==3){ float an=atan(p.y,p.x); float ry=pow(.5+.5*sin(an*8.+T*.7),2.)*.5+pow(.5+.5*sin(an*13.-T*1.1),4.)*.5; float f=n1(p*.5+vec2(T*.06,-T*.05)+sd); c=ramp(M,.42+.32*f+.42*ry*(1.-.5*length(p))-.18*length(p)); }
      else if(k==4){ float l=length(p); float an=atan(p.y,p.x)-log(l+.12)*1.9+T*.55; float ar=pow(.5+.5*sin(an*2.),2.2); float f=n1(vec2(an*.318,l*.7)+sd); c=ramp(M,.10+ar*(.75-.45*l)+f*.22); c+=cH*exp(-l*l*16.)*.30; vec2 g=floor(p*17.); float s=texture(uN,(g+.5)/61.+sd).a; c+=vec3(1.3,1.15,1.6)*smoothstep(.965,1.,s)*(.5+.5*sin(T*3.+s*90.)); }
      else if(k==5){ float f=n1(p*.38+vec2(T*.05,T*.03)+sd)*.6+n2(p*.6-vec2(T*.03,0.))*.4; float pu=.5+.5*sin(T*2.6); c=ramp(M,.34+f*.46-.12*length(p)+.10*pu); }
      else if(k==6){ float br=texture(uN,vec2(atan(p.y,p.x)*1.4,length(p)*.08+sd)).g; c=mix(vec3(.10,.11,.14),vec3(.44,.47,.55),br*.8+.18*(1.-v)); float cr=abs(n1(p*.45+sd)-.5); c*=.55+.45*smoothstep(.0,.035,cr); }
      else if(k==7){ float ce=texture(uN,p*.55+vec2(sin(T*.4)*.05,T*.07)+sd).b; float f=n1(p*.4+vec2(0.,T*.08)); c=ramp(M,.20+.45*f); c+=cH*smoothstep(.30,.12,ce)*.18+cM*smoothstep(.06,.0,abs(ce-.33))*.45; }
      else { float h=atan(p.y,p.x)*.159+length(p)*.35-T*.12; vec3 rb=.5+.5*cos(6.283*(h+vec3(0.,.33,.67))); float fc=pow(abs(sin(atan(p.y,p.x)*3.+T*.4)),6.); c=rb*.95+fc*.25; }
      vec2 eu=(q*(1.06-.10*z)+uPt*.035)*.60+.5; vec2 cell=vec2(float(k%3),float(k/3)); vec2 ab=(cell+clamp(eu,.01,.99))/3.; float m=texture(uA,ab,-1.).r; float sf=textureLod(uA,ab,3.2).r; vec2 e=vec2(.012,0.);
      vec2 g=vec2(textureLod(uA,ab+e.xy,2.).r-textureLod(uA,ab-e.xy,2.).r,textureLod(uA,ab+e.yx,2.).r-textureLod(uA,ab-e.yx,2.).r);
      c*=1.-.55*smoothstep(.05,.7,textureLod(uA,ab-vec2(0.,.016),2.4).r)*(1.-m); c+=cM*sf*.18*(1.-m);
      vec3 em=k==6?mix(vec3(.05,.055,.07),vec3(.16,.17,.21),.5-g.y*2.):mix(vec3(1.22,1.20,1.17),cH*.62,.06+.14*v); em*=1.+dot(g,vec2(-.35,-.75))*.7; c=mix(c,em,m*(k==8?.55:.95));
      // glass
      float fr=pow(1.-z,2.6); c*=1.-.62*smoothstep(.70,1.,r)*(1.-.5*smoothstep(-.2,1.,q.y)); c+=cM*fr*.85*smoothstep(-.5,.9,q.y); c+=cM*exp(-pow(length(q-vec2(0.,.70))*2.4,2.))*.34;
      float ln=length((q-vec2(uPt.x*.06,-.60))*vec2(1.,1.62)); c+=vec3(1.)*smoothstep(.60,.16,ln)*.40*smoothstep(-1.,-.45,-q.y+-.1+1.)*smoothstep(1.,.93,r);
      c+=vec3(1.)*smoothstep(.135,.055,length((q-vec2(-.42,-.52))*vec2(1.,1.25)))*.85; c+=vec3(1.)*exp(-pow((r-.90)*26.,2.))*smoothstep(.35,.95,dot(normalize(q),normalize(vec2(.55,.84))))*.38;
      vec3 L=vec3((uL.xy-vC)/vR*.35,1.1); float ld=length(uL.xy-vC)/vR; vec3 Ln=normalize(L); c+=uLc*uL.z*max(0.,dot(n,Ln))*exp(-ld*ld*.05)*.55*step(.5,ld); c+=uLc*uL.z*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),Ln)),22.)*exp(-ld*ld*.04)*.8*step(.5,ld);
      c*=1.+.22*v2.x; c+=cM*gl*.45*(.4+fr*1.6); }
    c=mix(c,vec3(1.15),v1.z*.85); float pk=max(c.r,max(c.g,c.b)); if(pk>.92){ float mm=.92+.08*(1.-exp(-(pk-.92)*2.)); c*=mm/pk; }
    float al=v1.y; vec3 rgbp=c*a*al+hal*al; float aa=max(a,sh*(1.-a))*al; o=vec4(rgbp,aa); }`;

  function init() {
    if (!RG || !VX || !wrap) throw new Error('modules'); if (!window.OSGL || !window.OSGL.on) throw new Error('stage is not on the GPU'); if (/[?&]gl=0/.test(location.search)) throw new Error('disabled'); var off = null; try { off = localStorage.getItem('orbSirens.gl'); } catch (e) { } if (off === '0') throw new Error('disabled in settings');
    cv = document.createElement('canvas'); cv.id = 'glBoard'; cv.setAttribute('aria-hidden', 'true'); gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
    build(); wrap.insertBefore(cv, wrap.firstChild);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); api.on = false; root.classList.remove('glb-on'); if (api.onlost) api.onlost(); }); cv.addEventListener('webglcontextrestored', function () { try { build(); api.on = true; root.classList.add('glb-on'); } catch (e) { } });
    api.on = true; root.classList.add('glb-on');
  }
  function build() {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); noise = RG.noise(gl); sys = new VX.System(420); batch = new VX.Batch(gl, noise, 460); atlas = null;
    bp = RG.compile(gl, VX.QVS, BG); bu = RG.uniforms(gl, bp, ['uC', 'uN', 'uS', 'uT', 'uL', 'uLc']); op = RG.compile(gl, OVS, OFS); ou = RG.uniforms(gl, op, ['uA', 'uN', 'uS', 'uT', 'uL', 'uLc', 'uPt']); ou.uP = gl.getUniformLocation(op, 'uP');
    qv = gl.createVertexArray(); gl.bindVertexArray(qv); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ob = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ob); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); } gl.bindVertexArray(null);
    colT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, colT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 6, 5, 0, gl.RGBA, gl.UNSIGNED_BYTE, colD); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
  }
  // emblem masks come from game.js so both renderers share one set of shapes
  api.setAtlas = function (c) { api.src = c; atlas = null; };
  function upAtlas() { if (atlas || !api.src) return; atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, api.src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  var pal = new Float32Array(81); if (VX) TY.forEach(function (t, i) { pal.set(i === 3 ? [.82, .46, .02, 1.42, 1.06, .16, 1.9, 1.75, 1.0] : VX.PAL[EI[t]].map(function (v) { return v * 0.84; }), i * 9); });

  function q() { return window.OSFX ? window.OSFX.q : 1; } function nn(k) { return Math.max(1, Math.round(k * Math.max(0.35, q()))); } function rr(a, b) { return a + R() * (b - a); }
  function loc(x, y) { var b = cv.getBoundingClientRect(); return [(x - b.left) * W / (b.width || 1), (y - b.top) * H / (b.height || 1)]; }
  api.begin = function (cell, now) { W = cell * 6; H = cell * 5; api.cell = cell; n = 0; var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; api.dt = dt; T += dt; colD.fill(0); held = null; };
  // x,y centre; r radius; sx,sy squash; t orb type; a alpha; wh whiteness; id stable seed; h 1 when in hand
  api.orb = function (x, y, r, t, a, sx, sy, wh, id, h) {
    if (n >= 46) return; var gx = 0, gy = 0; if (!h) for (var i = 0; i < waves.length; i++) { var w = waves[i], dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy) || 1, e = (d - w.t * w.s) / (api.cell * 0.55), f = Math.exp(-e * e) * w.a * (1 - w.t / w.l); gx += dx / d * f; gy += dy / d * f; }
    var k = n * 12, big = r * 1.045; D[k] = x + gx; D[k + 1] = y + gy + (sy < 1 ? big * (1 - sy) : 0); D[k + 2] = big * sx; D[k + 3] = big * sy; D[k + 4] = t; D[k + 5] = a; D[k + 6] = wh; D[k + 7] = ((id * 0.618) % 1); D[k + 8] = h ? 1 : 0; D[k + 9] = Math.min(1.4, wh * 1.3 + (h ? 0.7 : 0)); n++;
    var cx = Math.floor(x / api.cell), cy = Math.floor(y / api.cell); if (cx >= 0 && cx < 6 && cy >= 0 && cy < 5) { var o = (cy * 6 + cx) * 4, c = RGB[t] || RGB[8], g = a * (0.55 + wh * 1.6); colD[o] = Math.min(255, 255 * c[0] * g); colD[o + 1] = Math.min(255, 255 * c[1] * g); colD[o + 2] = Math.min(255, 255 * c[2] * g); colD[o + 3] = 255; }
    if (h) { held = [x, y]; lamp = RGB[t] || RGB[8]; }
  };
  api.end = function (ptx) {
    if (!api.on) return; upAtlas(); if (!atlas) return; var d = Math.min(2, window.devicePixelRatio || 1) * scale, cw = Math.max(2, Math.round(W * d)), ch = Math.max(2, Math.round(H * d)); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } var dt = api.dt;
    lampI += ((held ? 1 : 0) - lampI) * Math.min(1, dt * 9); if (held) { api.lx = held[0]; api.ly = held[1]; } for (var i = waves.length - 1; i >= 0; i--) { waves[i].t += dt; if (waves[i].t >= waves[i].l) waves.splice(i, 1); }
    gl.viewport(0, 0, cw, ch); gl.disable(gl.BLEND); gl.useProgram(bp); gl.bindVertexArray(qv); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, colT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 6, 5, gl.RGBA, gl.UNSIGNED_BYTE, colD); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(bu.uC, 0); gl.uniform1i(bu.uN, 1); gl.uniform2f(bu.uS, W, H); gl.uniform1f(bu.uT, T % 500); gl.uniform4f(bu.uL, (api.lx || 0) / W, (api.ly || 0) / H, lampI, 0); gl.uniform3fv(bu.uLc, lamp); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); gl.enable(gl.BLEND);
    var view = [W, H, 0, 0], cam = [W / 2, H / 2, 1, 0]; sys.step(dt); sys.draw(batch, 0); batch.flush(view, cam, T);
    if (n) { gl.useProgram(op); gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, ob); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, n * 12)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(ou.uA, 0); gl.uniform1i(ou.uN, 1); gl.uniform2f(ou.uS, W, H); gl.uniform1f(ou.uT, T % 500); gl.uniform4f(ou.uL, api.lx || 0, api.ly || 0, lampI, 0); gl.uniform3fv(ou.uLc, lamp); gl.uniform2f(ou.uPt, ptx || 0, 0); gl.uniformMatrix3fv(ou.uP, false, pal); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); }
    sys.draw(batch, 1); batch.flush(view, cam, T);
  };
  api.busy = function () { return sys && (sys.P.length > 0 || waves.length > 0 || lampI > 0.02); };
  // match detonation: glass breaks, the element inside gets out, neighbours are shoved by the blast
  api.burst = function (pts, el, combo) {
    if (!api.on) return; var e = EI[el] == null ? 7 : EI[el], c = api.cell || 60, cx = 0, cy = 0, P = pts.map(function (p) { return loc(p.x, p.y); }), big = Math.min(1.5, 0.95 + P.length * 0.05 + (combo || 0) * 0.02);
    P.forEach(function (p, i) { cx += p[0]; cy += p[1]; var dl = i * 0.012; sys.add({ k: { fire: K.fire, water: K.splash, wood: K.vortex, light: K.star, dark: K.voidball, heal: K.blossom }[el] || K.ring, el: e, x: p[0], y: p[1], w: c * (el === 'light' ? 1.0 : 0.86), life: 0.52, delay: dl, rot: R() * 6, layer: 1, a: 0.85 });
      for (var j = 0; j < nn(6); j++) { var a = R() * 6.283, v = rr(90, 330) * c / 60; sys.add({ k: K.shard, el: e, x: p[0] + Math.cos(a) * c * 0.25, y: p[1] + Math.sin(a) * c * 0.25, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 620, drag: 0.965, w: rr(2.5, 6) * c / 60, life: rr(0.35, 0.8), rot: R() * 6, vr: rr(-14, 14), delay: dl, layer: 1 }); }
      for (j = 0; j < nn(3); j++) { a = R() * 6.283; v = rr(160, 420) * c / 60; sys.add({ k: K.spark, el: e, x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.92, w: 13 * c / 60, h: 1.6, life: rr(0.2, 0.45), layer: 1 }); } });
    cx /= P.length; cy /= P.length; sys.add({ k: K.ring, el: e, x: cx, y: cy, w: c * (1.3 + P.length * 0.14) * big, life: 0.42, a: 0.5, layer: 1 }); sys.add({ k: K.pool, el: e, x: cx, y: cy, w: c * 3 * big, h: c * 3 * big, life: 0.4, fade: 0.4, a: 0.7, layer: 0 }); waves.push({ x: cx, y: cy, t: 0, l: 0.5, s: c * 11, a: c * 0.10 * big }); if (waves.length > 5) waves.shift();
    return true;
  };
  api.trail = function (x, y, t) { if (!api.on) return; var p = loc(x, y), e = EI[TY[t]] || 0, c = api.cell; if (t === 8) e = 7; sys.add({ k: K.glow, el: e, x: p[0] + rr(-3, 3), y: p[1] + rr(-3, 3), w: c * 0.34, life: 0.34, grow: -0.7, a: 0.55, p1: 1, layer: 0 }); if (R() < 0.5) sys.add({ k: { 0: K.glow, 1: K.droplet, 2: K.leaf, 3: K.star, 4: K.glow, 5: K.petal }[t] || K.glow, el: e, x: p[0] + rr(-0.3, 0.3) * c, y: p[1] + rr(-0.3, 0.3) * c, vx: rr(-40, 40), vy: rr(-50, 20), g: 60, w: rr(2, 5) * c / 60, h: t === 2 ? 2 : 0, life: rr(0.4, 0.8), flip: 4, layer: 1, p1: 1 }); };
  api.wave = function (x, y, a) { var p = loc(x, y); waves.push({ x: p[0], y: p[1], t: 0, l: 0.6, s: api.cell * 12, a: api.cell * a }); };
  try { init(); } catch (e) { api.on = false; api.reason = String(e && e.message || e); }
  return api;
})();
