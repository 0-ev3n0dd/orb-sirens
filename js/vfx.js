/* Orb Sirens v3.1 - GPU effects: one instanced uber-shader that paints fire, water, vines, light, void, slashes, runes, lightning and particles
   procedurally, plus the HDR bloom / distortion / grading post chain. No sprite sheets. Used by gl-stage.js, gl-board.js and live2d.js. */
window.OSVfx = (function () {
  'use strict';
  var RG = window.OSRig;
  var K = { glow: 0, spark: 1, fire: 2, splash: 3, vortex: 4, pillar: 5, voidball: 6, slash: 7, ring: 8, rune: 9, bolt: 10, comet: 11, hex: 12, aurora: 13, petal: 14, leaf: 15, feather: 16, smoke: 17, shard: 18, ray: 19, pool: 20, star: 21, speed: 22, flame: 23, droplet: 24, crack: 25, blossom: 26, shadow: 27 };
  var EL = { fire: 0, water: 1, wood: 2, light: 3, dark: 4, heal: 5, gold: 6, white: 7, poison: 8, jammer: 9 };
  // deep, mid, hot per element (linear-ish, can exceed 1 for bloom)
  var PAL = [[.75, .06, .01, 1.5, .38, .04, 2.2, 1.35, .45], [.02, .16, .75, .08, .62, 1.6, .85, 1.75, 2.1], [.02, .32, .06, .28, 1.25, .16, 1.35, 2.0, .65], [.70, .42, .02, 1.55, 1.18, .24, 2.25, 2.10, 1.30], [.20, .02, .55, .85, .18, 1.75, 1.95, .95, 2.2], [.75, .10, .32, 1.6, .38, .80, 2.1, 1.45, 1.6], [.7, .34, .02, 1.6, .95, .15, 2.2, 1.8, .8], [.45, .45, .55, 1.2, 1.2, 1.3, 2.1, 2.1, 2.2], [.22, .02, .35, .62, .12, 1.0, 1.4, .75, 1.7], [.2, .21, .25, .55, .58, .66, 1.3, 1.35, 1.5]];
  var VS = `#version 300 es
  precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 a1; layout(location=3) in vec4 a2;
  uniform vec4 uView,uCam; uniform mat3 uPal[10]; out vec2 vQ; flat out vec4 v1; flat out vec3 cD,cM,cH; flat out vec3 v2; flat out float asp;
  vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
  void main(){ vQ=q; v1=a1; mat3 m=uPal[int(a2.x+.5)]; cD=m[0]; cM=m[1]; cH=m[2]; v2=a2.yzw; asp=a0.z/max(a0.w,.001);
    vec2 s=a0.xy+rot(q*a0.zw,a1.x); if(int(a1.y+.5)!=22) s=(s-uCam.xy)*uCam.z+uCam.xy; s+=uView.zw*(int(a1.y+.5)==22?0.:1.); if(int(a1.y+.5)!=22) s=rot(s-uCam.xy,uCam.w)+uCam.xy;
    gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.); }`;
  var FS = `#version 300 es
  precision highp float; in vec2 vQ; flat in vec4 v1; flat in vec3 cD,cM,cH; flat in vec3 v2; flat in float asp; out vec4 o; uniform sampler2D uNoise; uniform float uTime;
  #define PI 3.14159265
  float ez(float t){return 1.-pow(1.-clamp(t,0.,1.),3.);}
  vec3 ramp(float h){ h=clamp(h,0.,1.4); return h<.45?cD*(h/.45):h<.85?mix(cD,cM,(h-.45)/.4):mix(cM,cH,min(1.,(h-.85)/.4)); }
  float n1(vec2 p){return texture(uNoise,p).r;} float n2(vec2 p){return texture(uNoise,p).g;}
  void main(){
    vec2 q=vQ; int k=int(v1.y+.5); float t=v1.z, sd=v1.w, A=v2.x, p1=v2.y, p2=v2.z, r=length(q), an=atan(q.y,q.x); vec3 c=vec3(0.); float a=0.; float T=uTime;
    if(k==0){ float g=max(0.,1.-r); g*=g; c=mix(cM,cH,g*g)*g*(p1>.5?1.-t:1.); }
    else if(k==1){ float g=exp(-q.y*q.y*14.)*smoothstep(-1.,.55,q.x)*smoothstep(1.,.75,q.x); c=mix(cM,cH,g)*g*(1.-t*t)*1.5; }
    else if(k==2){ // fire burst: expanding turbulent body, cooling to smoke
      float R=.28+.72*ez(t*1.5); vec2 u=q/R; float f=n1(q*.42-normalize(q+.001)*t*.35+sd)*.62+n2(q*.95-normalize(q+.001)*t*.75+sd*1.7+vec2(0.,t*.5))*.5;
      float b=1.-length(u*vec2(1.,1.02)); float h=b*1.25+(f-.56)*1.7-t*t*1.05; float bd=smoothstep(.0,.35,h); c=ramp(h*1.25+.12)*bd*(1.-t*.55)*1.35; float sm=smoothstep(-.35,.25,b*1.3+(f-.55)*1.6)*smoothstep(.25,.75,t)*(1.-t)*1.5; a=max(bd*.75*(1.-t),sm*.55); c+=cD*.10*sm; }
    else if(k==3){ // water burst: crown, foam rim, caustic interior
      float R=.18+.8*ez(t*1.25); float sp=n1(vec2(an*.318+sd,t*.22))*.5+n2(vec2(an*.95+sd,.3+t*.15))*.42; float e=R*(.60+.62*sp*(1.-t*.3)); float d=r-e;
      float rim=exp(-d*d*(300.+500.*t)), body=smoothstep(.03,-.28,d)*smoothstep(e*.12,e*.85,r); float ca=pow(n2(q*.75+sd+T*.12)*n2(q*.62-sd-T*.10)*3.1,2.6); c=(cH*rim*1.25+cM*body*(.16+ca*.9))*(1.-t*t); a=(rim*.45+body*.28)*(1.-t); }
    else if(k==4){ // vines / wind vortex
      float R=ez(t*1.3); float sw=an+log(r+.08)*2.6-T*7.-sd*6.; float arms=pow(.5+.5*sin(sw*3.),7.)+.55*pow(.5+.5*sin(sw*5.+1.7),12.); float m=smoothstep(R,R-.4,r)*smoothstep(.04,.3,r); float nn=n2(vec2(an*.5,r*.9-t)+sd); c=ramp(.45+arms*.8)*arms*m*(.55+.8*nn)*(1.-t)*1.9; a=arms*m*.25*(1.-t); }
    else if(k==5){ // pillar of light, base at q.y=+1
      float w=sin(PI*min(1.,t*1.12+.06)); float x=q.x/max(.05,w); float core=exp(-x*x*90.), hal=exp(-x*x*9.); float st=.65+.6*n2(vec2(q.x*1.3+sd,q.y*.16+T*.75)); float fd=smoothstep(-1.,-.2,q.y); float rays=pow(n1(vec2(q.x*.9+sd,T*.05)),3.)*3.; c=(cH*core*1.1+cM*hal*(.34*st+.32*rays))*fd*w; c*=smoothstep(1.,.93,q.y); a=core*.3*w; }
    else if(k==6){ // void: swallowing dark disc, violet accretion, implode then rupture
      float im=t<.35?1.-ez(t/.35)*.55:.45+.85*ez((t-.35)/.65); float fr=t<.35?1.:1.-(t-.35)/.65; vec2 u=q/im; float R=length(u); float sw=an-log(R+.05)*2.2+T*9.*(t<.35?1.:.4); float nn=n1(vec2(sw*.318,R*.55-T*.25)+sd)*.65+n2(vec2(sw*.63,R*1.1)+sd)*.45;
      float hole=smoothstep(.52,.36,R); float acc=exp(-pow((R-.56-(nn-.5)*.32)*6.,2.)); float wis=smoothstep(1.,.5,R)*pow(nn,3.2)*2.1; c=(cH*acc*.95+cM*(acc*.75+wis))*fr; a=max(hole*.96,acc*.4)*fr; c*=1.-hole*.94; }
    else if(k==7){ // slash: tapered crescent wiped along its length, eroding from the tail
      float al=q.x*.5+.5; float y=q.y+.62*(1.-q.x*q.x)-.36; float w=.17*pow(max(0.,sin(PI*pow(al,.62))),1.2)*(1.-t*.55); float head=ez(t*3.2)*1.25, tail=max(0.,t*1.65-.45); float vis=smoothstep(head,head-.08,al)*smoothstep(tail-.15,tail+.22,al+(n2(vec2(al*1.3,q.y)+sd)-.5)*.5); float g=exp(-pow(y/max(.004,w),2.)); float ed=exp(-pow((y-w*.55)/max(.003,w*.33),2.)); c=(cH*g*1.25+cH*ed*.8+cM*exp(-abs(y)*9.)*.32*w*7.)*vis*(1.-t*.65); a=g*vis*.4; }
    else if(k==8){ float R=.12+.86*ez(t); float w=mix(.15,.012,ez(t)); float d=abs(r-R); float nn=.6+.8*n1(vec2(an*.318*2.,sd)); c=(cH*exp(-d*d/(w*w))*.9+cM*exp(-d/w*.7)*.35)*nn*(1.-t)*1.2; }
    else if(k==9){ // rune circle
      float inn=ez(min(1.,t*4.)), fo=1.-smoothstep(.78,1.,t); float R=r/max(.01,inn); float l=0.; float px=.011;
      #define RING(x,w) l+=smoothstep(w+px,w,abs(R-(x)))
      RING(.96,.010); RING(.88,.004); RING(.60,.006); RING(.36,.008);
      float a1=an+T*.55, a2=an-T*.8; float tk=abs(fract(a1/PI*18.)-.5); l+=smoothstep(.16,.1,tk)*step(.89,R)*step(R,.95)*.8;
      float gl=step(.42,n2(vec2(floor(a2/PI*12.)*.137+sd,floor(R*26.)*.091)))*step(.63,R)*step(R,.85)*step(.18,fract(a2/PI*12.))*step(.22,fract(R*26.)); l+=gl*.5;
      for(int i=0;i<2;i++){ float b=a1*(i==0?1.:-1.)+float(i)*PI/3.; float s=PI*2./3.; float d=cos(mod(b+s*.5,s)-s*.5)*R; l+=smoothstep(.010+px,.008,abs(d-.30)); }
      l*=step(R,.98); float pul=.75+.25*sin(T*8.); c=(mix(cM,cH,.35)*l*1.15*pul+cM*.12*smoothstep(1.,.2,R)*pul)*fo*inn; }
    else if(k==10){ // lightning along x
      float x=q.x*asp*.35; float fl=floor(T*24.)+sd*7.; float y=q.y; float env=1.-q.x*q.x; float o1=(n2(vec2(x*.42+fl*.37,fl*.13))-.5)*1.25+(texture(uNoise,vec2(x*1.8+fl*.21,fl*.7)).a-.5)*.10; float d=abs(y-o1*env); float o2=(n2(vec2(x*.5+fl*.71,fl*.33))-.5)*1.7; float d2=abs(y-o2*env); c=(cH*.030/(d+.012)+cM*.045/(d+.05)+cM*.012/(d2+.02))*(1.-t)*smoothstep(1.,.92,abs(q.x))*smoothstep(1.,.6,abs(y)); }
    else if(k==11){ // comet, head near +x
      vec2 u=q-vec2(.62,0.); float h=length(u*vec2(asp,1.)*vec2(1.,1.)); float head=exp(-h*h*9.); float tl=smoothstep(-1.,.62,q.x)*step(q.x,.75); float nn=n1(vec2(q.x*.5-T*1.6,q.y*.35)+sd)*.75+n2(vec2(q.x*1.1-T*2.6,q.y*.7)+sd)*.5; float w=.16+.5*tl; float b=tl*exp(-pow(q.y/(w*(.35+nn*.75)),2.))*smoothstep(.2,.85,nn+tl*.35); c=cH*head*1.7+ramp(b*1.15)*b*1.15; a=b*.25+head*.4; }
    else if(k==12){ // hex shield dome
      float z=sqrt(max(0.,1.-r*r)); vec2 u=q*(1.+.35*(1.-z))*6.5; vec2 s=vec2(1.,1.732); vec2 ha=mod(u,s)-s*.5, hb=mod(u-s*.5,s)-s*.5; vec2 g=dot(ha,ha)<dot(hb,hb)?ha:hb; g=abs(g); float e=.5-max(dot(g,normalize(s)),g.x); vec2 id=u-(dot(ha,ha)<dot(hb,hb)?ha:hb); float fw=.5+.5*sin(T*2.2+id.y*.9+id.x*.6); float ln=smoothstep(.06,.0,e); float fr=pow(1.-z,2.2); c=(cM*(ln*.5*fw+fr*1.0)+cH*fr*fr*.8+cM*.05)*step(r,1.)*smoothstep(1.,.96,r)*(p1>0.?p1:1.); a=.10*step(r,1.); }
    else if(k==13){ float x=q.x*1.4; float v=n1(vec2(x*.6+sd,T*.06))*.7+n2(vec2(x*1.4-T*.08,q.y*.12+sd))*.5; float b=smoothstep(.45,.95,v)*smoothstep(-1.,.4,q.y)*smoothstep(1.,.8,q.y)*(1.-q.x*q.x); c=mix(cM,cH,q.y*.5+.5)*b*sin(PI*t)*1.1; }
    else if(k==14){ vec2 u=q; u.x*=1.+.35*u.y; float d=length(u*vec2(1.7,1.))-.85+.28*smoothstep(.12,.0,abs(u.x))*smoothstep(-.4,-1.,u.y); float m=smoothstep(.06,-.06,d); vec3 bc=mix(vec3(1.,.55,.74),vec3(1.,.86,.92),q.y*.5+.5); c=bc*m*(.8+.25*p1); a=m; }
    else if(k==15){ float w=.42*(1.-q.x*q.x); float m=smoothstep(.05,-.05,abs(q.y)-w); c=mix(cM,cD,.35+.5*q.y)*(.75+.3*step(q.y,0.))*m*.62; c*=1.-.5*smoothstep(.07,.02,abs(q.y)); a=m; }
    else if(k==16){ float w=.20*smoothstep(-1.,-.2,q.x)*smoothstep(1.,.3,q.x); float br=smoothstep(.3,.5,n2(vec2(q.x*2.+q.y*3.,sd))+.25); float m=smoothstep(.04,-.04,abs(q.y+.10*q.x*q.x)-w)*br; c=vec3(1.05,1.0,.92)*m*.95; a=m; }
    else if(k==17){ float nn=n1(q*.33+sd+vec2(0.,t*.16))*.7+n2(q*.75+sd)*.4; float b=smoothstep(1.,.1,r+(.55-nn)*.9); c=cD*.30*b*(1.-t); a=b*.42*(1.-t)*sin(PI*min(1.,t*2.+.15)); }
    else if(k==18){ float d=max(abs(q.x)*1.9+q.y*.75,-q.y*.95); float m=smoothstep(.72,.66,d); float fc=step(q.x*.6+q.y*.25,0.); c=(mix(cM,cH,fc*.75)*.85+cH*smoothstep(.12,.0,abs(d-.6))*.7)*m*(1.-t*t); a=m*.35*(1.-t); }
    else if(k==19){ float w=mix(.18,1.,q.y*.5+.5); float x=abs(q.x)/w; float g=pow(max(0.,1.-x),1.6)*smoothstep(1.,-.6,q.y)*(.55+.75*n1(vec2(q.x*.35+sd,T*.035))); c=cM*g*.35; }
    else if(k==20){ float g=pow(max(0.,1.-r),1.4); c=cM*g*.7; }
    else if(k==21){ vec2 u=abs(q); float g=.018/(u.x*u.y*9.+.014)*max(0.,1.-r)*max(0.,1.-r); c=(cM*.4+cH)*min(g,1.4)*sin(PI*min(1.,t*1.1+.05)); }
    else if(k==22){ float l=pow(texture(uNoise,vec2(an*1.27+floor(T*20.)*.31,.37+sd)).g,5.)*3.4; c=cH*l*smoothstep(p1,1.25,r)*(1.-t)*.8; }
    else if(k==23){ // standing flame aura, base at +1
      float y=q.y*.5+.5; float nn=n1(vec2(q.x*.55+sd,y*.42+T*.62))*.72+n2(vec2(q.x*1.2+sd,y*.85+T*1.15))*.48; float env=smoothstep(1.,.15,abs(q.x)*(1.55-.6*y))*smoothstep(1.03,.9,y); float h=env*(y*.85+.46)+(nn-.62)*1.25; float b=smoothstep(.12,.7,h); c=ramp(h*.86+.02)*b*.8; a=b*.22; }
    else if(k==24){ float d=length(q*vec2(1.,1.))-.62; float m=smoothstep(.08,-.04,d); c=(cM*.35*m+cH*(smoothstep(.16,.0,abs(d+.08))*.65+exp(-dot(q-vec2(-.22,-.26),q-vec2(-.22,-.26))*60.)*1.4))*(1.-t); a=m*.32*(1.-t); }
    else if(k==25){ // scorched ground crack, emissive
      float cr=0.; for(int i=0;i<7;i++){ float b=float(i)*.8976+sd*3.; float w=(n2(vec2(r*.75,float(i)*.21+sd))-.5)*1.25; float d=abs(sin((an-b-w*.55)*.5))*r; cr+=step(cos(an-b),1.)*smoothstep(.035*(1.-r),.0,d)*smoothstep(.35+.6*ez(t*5.),.0,r-.0); } c=ramp(1.2-t*1.1)*min(cr,1.5)*(1.-t)*1.3; a=min(1.,cr)*.45*(1.-t); }
    else if(k==27){ float g=max(0.,1.-r); a=g*g*1.5*(p1>0.?p1:1.); }
    else { float pt=abs(cos(an*2.5+sd)); float d=r-(.35+.55*pt)*ez(t*1.6); float m=smoothstep(.05,-.10,d); c=ramp(.95-r*.55)*m*(1.-t)*1.1+cH*exp(-d*d*220.)*(1.-t)*.6; a=m*.3*(1.-t); }
    if(k>=2&&k<=11&&k!=5&&k!=8&&k!=9||k==23){ float b=smoothstep(1.,.82,abs(q.y))*(k==7||k==11?1.:smoothstep(1.,.82,abs(q.x))); if(k==23) b=smoothstep(1.,.8,abs(q.x))*smoothstep(-1.,-.7,q.y); c*=b; a*=b; }
    o=vec4(max(c,0.)*A,clamp(a*A,0.,1.)); }`;
  function Batch(gl, noise, cap) {
    var pr = RG.compile(gl, VS, FS), U = RG.uniforms(gl, pr, ['uView', 'uCam', 'uNoise', 'uTime']), up = gl.getUniformLocation(pr, 'uPal'), me = this; cap = cap || 900;
    var vao = gl.createVertexArray(), qb = gl.createBuffer(), ib = gl.createBuffer(), D = new Float32Array(cap * 12), n = 0; me.count = 0;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); } gl.bindVertexArray(null);
    var pal = new Float32Array(90); PAL.forEach(function (p, i) { pal.set(p, i * 9); });
    me.push = function (kind, x, y, w, h, rot, t, seed, el, al, p1, p2) { if (n >= cap) return; var k = n * 12; D[k] = x; D[k + 1] = y; D[k + 2] = w; D[k + 3] = h; D[k + 4] = rot || 0; D[k + 5] = kind; D[k + 6] = t || 0; D[k + 7] = seed || 0; D[k + 8] = el || 0; D[k + 9] = al == null ? 1 : al; D[k + 10] = p1 || 0; D[k + 11] = p2 || 0; n++; };
    me.flush = function (view, cam, T) { me.count = n; if (!n) return; gl.useProgram(pr); gl.uniform4fv(U.uView, view); gl.uniform4fv(U.uCam, cam); gl.uniform1f(U.uTime, T % 200); gl.uniformMatrix3fv(up, false, pal); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(U.uNoise, 2); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, n * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); n = 0; };
  }

  // CPU-simulated emitters feeding the batch
  function System(max) {
    var P = [], me = this; me.P = P; me.max = max || 700;
    me.add = function (o) { if (P.length >= me.max) return null; o.t = -(o.delay || 0); o.life = o.life || 0.6; o.vx = o.vx || 0; o.vy = o.vy || 0; o.g = o.g || 0; o.drag = o.drag == null ? 1 : o.drag; o.rot = o.rot || 0; o.vr = o.vr || 0; o.seed = o.seed == null ? Math.random() : o.seed; o.a = o.a == null ? 1 : o.a; P.push(o); return o; };
    me.step = function (dt) {
      for (var i = P.length - 1; i >= 0; i--) { var p = P[i]; p.t += dt; if (p.t < 0) continue; if (p.on && !p.did) { p.did = 1; p.on(p); } if (p.t >= p.life) { if (p.end) p.end(p); P[i] = P[P.length - 1]; P.pop(); continue; }
        if (p.path) { var k = p.t / p.life, z = p.path(k); p.rot = Math.atan2(z[1] - p.y, z[0] - p.x) || p.rot; p.x = z[0]; p.y = z[1]; if (p.emit) p.emit(p, dt); }
        else { var d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.wob) { p.x += Math.sin(p.t * p.wf + p.seed * 9) * p.wob * dt; } if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.7; } }
        p.rot += p.vr * dt; }
    };
    me.draw = function (B, layer) {
      for (var i = 0; i < P.length; i++) { var p = P[i]; if (p.t < 0 || (p.layer || 0) !== layer) continue; var k = p.t / p.life, w = p.w * (1 + (p.grow || 0) * k), h = (p.h || p.w) * (1 + (p.grow || 0) * k), r = p.rot, al = p.a * (p.fade ? Math.min(1, k / p.fade) * Math.min(1, (1 - k) / p.fade) : 1);
        if (p.k === K.spark) { var sp = Math.hypot(p.vx, p.vy); r = Math.atan2(p.vy, p.vx); w = p.w * (0.6 + sp * 0.011); } else if (p.flip) h *= 0.25 + 0.75 * Math.abs(Math.sin(p.t * p.flip + p.seed * 9));
        B.push(p.k, p.x, p.y, w, h, r, k, p.seed * 5, p.el, al, p.p1, p.p2); }
    };
  }

  // ---------------------------------------------------------------- post: scene target, bloom pyramid, composite
  var QVS = `#version 300 es
  layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q*.5+.5; gl_Position=vec4(q,0.,1.); }`;
  var DOWN = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uTh;
  void main(){ vec3 s=vec3(0.); float w=0.; vec2 d[5]=vec2[5](vec2(0.),vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.)); for(int i=0;i<5;i++){ vec3 c=min(texture(uT,uv+d[i]*uPx).rgb,vec3(8.)); if(uTh>0.){ float b=max(c.r,max(c.g,c.b)); c*=max(0.,b-uTh)/max(b,.001); float k=1./(1.+b*.35); c*=k; w+=(i==0?4.:1.)*k; } else w+=i==0?4.:1.; s+=c*(i==0?4.:1.); } o=vec4(s/w,1.); }`;
  var UPS = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK;
  void main(){ vec3 s=texture(uT,uv).rgb*4.; s+=(texture(uT,uv+vec2(uPx.x,0.)).rgb+texture(uT,uv-vec2(uPx.x,0.)).rgb+texture(uT,uv+vec2(0.,uPx.y)).rgb+texture(uT,uv-vec2(0.,uPx.y)).rgb)*2.; s+=texture(uT,uv+uPx).rgb+texture(uT,uv-uPx).rgb+texture(uT,uv+vec2(uPx.x,-uPx.y)).rgb+texture(uT,uv+vec2(-uPx.x,uPx.y)).rgb; o=vec4(s/16.*uK,1.); }`;
  var COMP = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT,uB; uniform float uAsp,uTime,uBloom,uCA,uVig,uZoomBlur; uniform vec4 uW[4]; uniform vec4 uFlash; uniform vec3 uLift,uGain; uniform float uSat;
  void main(){ vec2 p=uv; vec2 off=vec2(0.); float hi=0.;
    for(int i=0;i<4;i++){ if(uW[i].w<=0.) continue; vec2 d=(p-uW[i].xy)*vec2(uAsp,1.); float r=length(d), R=uW[i].z; float w=.07+R*.10; float b=exp(-pow((r-R)/w,2.)); off-=normalize(d+1e-5)*b*uW[i].w*vec2(1./uAsp,1.); hi+=b*uW[i].w; }
    vec2 c=p-.5; vec2 ca=c*dot(c,c)*uCA+off*.35; vec3 col;
    vec2 s=p+off; if(uZoomBlur>.002){ col=vec3(0.); for(int i=0;i<6;i++){ float k=float(i)/5.*uZoomBlur; vec2 z=s-c*k; col+=vec3(texture(uT,z+ca).r,texture(uT,z).g,texture(uT,z-ca).b); } col/=6.; }
    else col=vec3(texture(uT,s+ca).r,texture(uT,s).g,texture(uT,s-ca).b);
    col+=texture(uB,s).rgb*uBloom; col+=hi*.9;
    float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,uSat); col=col*uGain+uLift*(1.-min(1.,l));
    float pk=max(col.r,max(col.g,col.b)); if(pk>.84){ float m=.84+.16*(1.-exp(-(pk-.84)*.62)); col*=m/pk; col=mix(col,vec3(m),.62*smoothstep(1.6,6.5,pk)); } // highlights roll off by brightness, not per channel: fire stays orange, cel colours stay as painted
    col=mix(col,uFlash.rgb,uFlash.a); col*=1.-uVig*smoothstep(.35,.95,length(c*vec2(1.05,1.15)));
    col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; o=vec4(col,1.); }`;
  function Post(gl) {
    var me = this, hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); me.hdr = hdr;
    var q = gl.createVertexArray(), qb = gl.createBuffer(); gl.bindVertexArray(q); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); me.quad = q;
    var pd = RG.compile(gl, QVS, DOWN), ud = RG.uniforms(gl, pd, ['uT', 'uPx', 'uTh']), pu = RG.compile(gl, QVS, UPS), uu = RG.uniforms(gl, pu, ['uT', 'uPx', 'uK']), pc = RG.compile(gl, QVS, COMP), uc = RG.uniforms(gl, pc, 'uT uB uAsp uTime uBloom uCA uVig uZoomBlur uFlash uLift uGain uSat'.split(' ')), uw = gl.getUniformLocation(pc, 'uW');
    function target(w, h) { var t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); }); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; return { t: t, f: f, w: w, h: h, ok: ok }; }
    function kill(x) { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }
    var scene = null, chain = [];
    me.size = function (w, h) { if (scene && scene.w === w && scene.h === h) return; kill(scene); chain.forEach(kill); chain = []; scene = target(w, h); if (!scene.ok && hdr) { hdr = me.hdr = false; kill(scene); scene = target(w, h); } var a = w, b = h; for (var i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(target(a, b)); } };
    me.begin = function () { gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f); gl.viewport(0, 0, scene.w, scene.h); };
    function pass(dst, src) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); if (dst) gl.viewport(0, 0, dst.w, dst.h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); }
    me.end = function (cw, ch, o) {
      gl.bindVertexArray(q); gl.disable(gl.BLEND);
      if (o.bloom > 0) { gl.useProgram(pd); gl.uniform1i(ud.uT, 0); var s = scene; chain.forEach(function (c, i) { pass(c, s); gl.uniform2f(ud.uPx, 1 / s.w, 1 / s.h); gl.uniform1f(ud.uTh, i ? 0 : (hdr ? 0.86 : 0.74)); gl.drawArrays(gl.TRIANGLES, 0, 3); s = c; });
        gl.useProgram(pu); gl.uniform1i(uu.uT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (var i = chain.length - 1; i > 0; i--) { pass(chain[i - 1], chain[i]); gl.uniform2f(uu.uPx, 1 / chain[i].w, 1 / chain[i].h); gl.uniform1f(uu.uK, 0.85); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND); }
      pass(null, scene); gl.viewport(0, 0, cw, ch); gl.useProgram(pc); gl.uniform1i(uc.uT, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[0].t); gl.uniform1i(uc.uB, 1); gl.uniform1f(uc.uAsp, cw / ch); gl.uniform1f(uc.uTime, 0); gl.uniform1f(uc.uBloom, o.bloom); gl.uniform1f(uc.uCA, o.ca || 0); gl.uniform1f(uc.uVig, o.vig == null ? 0.35 : o.vig); gl.uniform1f(uc.uZoomBlur, o.zoomBlur || 0); gl.uniform4fv(uc.uFlash, o.flash || [0, 0, 0, 0]); gl.uniform3fv(uc.uLift, o.lift || [0, 0, 0]); gl.uniform3fv(uc.uGain, o.gain || [1, 1, 1]); gl.uniform1f(uc.uSat, o.sat == null ? 1.06 : o.sat); gl.uniform4fv(uw, o.waves); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
  }
  return { K: K, EL: EL, PAL: PAL, Batch: Batch, System: System, Post: Post, QVS: QVS };
})();
