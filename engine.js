'use strict';
/* ===== Silnik: matematyka, geometria, WebGL2, GLB, cząstki, dźwięk ===== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const hypot = Math.hypot;

const M4 = {
  id: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
  mul(o, a, b) {
    for (let c = 0; c < 16; c += 4) {
      const x = b[c], y = b[c+1], z = b[c+2], w = b[c+3];
      o[c]   = a[0]*x + a[4]*y + a[8]*z + a[12]*w;
      o[c+1] = a[1]*x + a[5]*y + a[9]*z + a[13]*w;
      o[c+2] = a[2]*x + a[6]*y + a[10]*z + a[14]*w;
      o[c+3] = a[3]*x + a[7]*y + a[11]*z + a[15]*w;
    }
    return o;
  },
  trs(o, t, ti, q, qi, s, si) {
    const x = q[qi], y = q[qi+1], z = q[qi+2], w = q[qi+3], a = s[si], b = s[si+1], c = s[si+2];
    o[0] = (1-2*(y*y+z*z))*a; o[1] = 2*(x*y+z*w)*a; o[2] = 2*(x*z-y*w)*a; o[3] = 0;
    o[4] = 2*(x*y-z*w)*b; o[5] = (1-2*(x*x+z*z))*b; o[6] = 2*(y*z+x*w)*b; o[7] = 0;
    o[8] = 2*(x*z+y*w)*c; o[9] = 2*(y*z-x*w)*c; o[10] = (1-2*(x*x+y*y))*c; o[11] = 0;
    o[12] = t[ti]; o[13] = t[ti+1]; o[14] = t[ti+2]; o[15] = 1;
    return o;
  },
  // przesunięcie * Ry * Rx * Rz * skala
  eul(o, x, y, z, rx, ry, rz, s = 1) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    o[0] = (cy*cz + sy*sx*sz)*s; o[1] = cx*sz*s; o[2] = (-sy*cz + cy*sx*sz)*s; o[3] = 0;
    o[4] = (-cy*sz + sy*sx*cz)*s; o[5] = cx*cz*s; o[6] = (sy*sz + cy*sx*cz)*s; o[7] = 0;
    o[8] = sy*cx*s; o[9] = -sx*s; o[10] = cy*cx*s; o[11] = 0;
    o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
    return o;
  },
  persp(o, fov, asp, n, f) { o.fill(0); const t = 1/Math.tan(fov/2); o[0] = t/asp; o[5] = t; o[10] = (f+n)/(n-f); o[11] = -1; o[14] = 2*f*n/(n-f); return o; },
  ortho(o, r, n, f) { o.fill(0); o[0] = o[5] = 1/r; o[10] = -2/(f-n); o[14] = -(f+n)/(f-n); o[15] = 1; return o; },
  look(o, e, c) {
    let zx = e[0]-c[0], zy = e[1]-c[1], zz = e[2]-c[2], l = 1/hypot(zx, zy, zz); zx*=l; zy*=l; zz*=l;
    let xx = zz, xz = -zx; l = 1/hypot(xx, xz); xx*=l; xz*=l;
    const yx = zy*xz, yy = zz*xx - zx*xz, yz = -zy*xx;
    o[0]=xx; o[1]=yx; o[2]=zx; o[3]=0; o[4]=0; o[5]=yy; o[6]=zy; o[7]=0; o[8]=xz; o[9]=yz; o[10]=zz; o[11]=0;
    o[12] = -(xx*e[0]+xz*e[2]); o[13] = -(yx*e[0]+yy*e[1]+yz*e[2]); o[14] = -(zx*e[0]+zy*e[1]+zz*e[2]); o[15] = 1;
    return o;
  }
};

/* ---------- budowanie siatek ---------- */
class Geo {
  constructor() { this.f = []; this.c = []; this.i = []; this.n = 0; this.m = null; this.tmp = M4.id(); this.t2 = M4.id();
    this.col = [1,1,1]; this.ro = .8; this.me = 0; this.em = 0; this.tx = 0; this.bone = 0; }
  mat(col, ro = .8, me = 0, em = 0, tx = 0) { this.col = col; this.ro = ro; this.me = me; this.em = em; this.tx = tx; return this; }
  b(i) { this.bone = i; return this; }
  xf(x, y, z, rx, ry, rz, s) { M4.eul(this.tmp, x, y, z, rx, ry, rz, s); if (this.m) { M4.mul(this.t2, this.m, this.tmp); this.tmp.set(this.t2); } }
  vert(x, y, z, nx, ny, nz, shade = 1) {
    const m = this.tmp;
    let a = m[0]*nx+m[4]*ny+m[8]*nz, b = m[1]*nx+m[5]*ny+m[9]*nz, c = m[2]*nx+m[6]*ny+m[10]*nz; const l = 1/(hypot(a,b,c)||1);
    this.f.push(m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14], a*l, b*l, c*l);
    const q = v => clamp(Math.sqrt(Math.max(0, v*shade))*255, 0, 255);
    this.c.push(q(this.col[0]), q(this.col[1]), q(this.col[2]), 255-(this.sw || 0)*255, this.ro*255, this.me*255, this.em*255, this.tx, this.bone,0,0,0, 255,0,0,0);
    return this.n++;
  }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // prostopadłościan; y = spód, tp = zwężenie góry
  box(x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, tp = 1) {
    this.xf(x, y, z, rx, ry, rz, 1); w /= 2; d /= 2; const W = w*tp, D = d*tp;
    const F = (p, nx, ny, nz) => { const v = p.map(q => this.vert(q[0], q[1], q[2], nx, ny, nz)); this.quad(v[0], v[1], v[2], v[3]); };
    F([[-w,0,d],[w,0,d],[W,h,D],[-W,h,D]], 0, (d-D)/h, 1); F([[w,0,-d],[-w,0,-d],[-W,h,-D],[W,h,-D]], 0, (d-D)/h, -1);
    F([[w,0,d],[w,0,-d],[W,h,-D],[W,h,D]], 1, (w-W)/h, 0); F([[-w,0,-d],[-w,0,d],[-W,h,D],[-W,h,-D]], -1, (w-W)/h, 0);
    F([[-W,h,D],[W,h,D],[W,h,-D],[-W,h,-D]], 0, 1, 0); F([[-w,0,-d],[w,0,-d],[w,0,d],[-w,0,d]], 0, -1, 0); return this;
  }
  // walec / stożek wzdłuż Y od y do y+h
  cyl(x, y, z, r0, r1, h, seg = 8, rx = 0, ry = 0, rz = 0, sz = 1, caps = true) {
    this.xf(x, y, z, rx, ry, rz, 1); const s = this.n, k = (r0-r1)/h;
    for (let i = 0; i <= seg; i++) { const a = i/seg*TAU, c = Math.cos(a), n = Math.sin(a); this.vert(c*r0, 0, n*r0*sz, c, k, n); this.vert(c*r1, h, n*r1*sz, c, k, n); }
    for (let i = 0; i < seg; i++) { const a = s+i*2; this.quad(a, a+1, a+3, a+2); }
    if (caps) for (const [r, Y, ny] of [[r0,0,-1],[r1,h,1]]) if (r > .001) {
      const o = this.vert(0, Y, 0, 0, ny, 0), q = this.n; for (let i = 0; i <= seg; i++) { const a = i/seg*TAU; this.vert(Math.cos(a)*r, Y, Math.sin(a)*r*sz, 0, ny, 0); }
      for (let i = 0; i < seg; i++) this.i.push(o, q+i, q+i+1); }
    return this;
  }
  sph(x, y, z, a, b = a, c = a, seg = 8, rx = 0, ry = 0, rz = 0) {
    this.xf(x, y, z, rx, ry, rz, 1); const s = this.n, H = Math.max(4, seg >> 1);
    for (let j = 0; j <= H; j++) for (let i = 0; i <= seg; i++) { const u = i/seg*TAU, v = j/H*Math.PI, X = Math.cos(u)*Math.sin(v), Y = Math.cos(v), Z = Math.sin(u)*Math.sin(v); this.vert(X*a, Y*b, Z*c, X/a, Y/b, Z/c); }
    for (let j = 0; j < H; j++) for (let i = 0; i < seg; i++) { const p = s+j*(seg+1)+i; this.quad(p, p+1, p+seg+2, p+seg+1); }
    return this;
  }
  tor(x, y, z, R, r, seg = 12, arc = TAU, a0 = 0, rx = 0, ry = 0, rz = 0, sz = 1) {
    this.xf(x, y, z, rx, ry, rz, 1); const s = this.n, S = 5;
    for (let i = 0; i <= seg; i++) { const u = a0+i/seg*arc, cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= S; j++) { const v = j/S*TAU, cv = Math.cos(v), sv = Math.sin(v); this.vert((R+r*cv)*cu, r*sv, (R+r*cv)*su*sz, cv*cu, sv, cv*su); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < S; j++) { const p = s+i*(S+1)+j; this.quad(p, p+1, p+S+2, p+S+1); }
    return this;
  }
  build() { const buf = new ArrayBuffer(this.n*40), F = new Float32Array(buf), B = new Uint8Array(buf);
    for (let v = 0; v < this.n; v++) { for (let k = 0; k < 6; k++) F[v*10+k] = this.f[v*6+k]; for (let k = 0; k < 16; k++) B[v*40+24+k] = this.c[v*16+k]; }
    return R.mesh(buf, new Uint32Array(this.i)); }
}

/* ---------- shadery ---------- */
const VS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aM; layout(location=4) in vec4 aJ; layout(location=5) in vec4 aW; layout(location=6) in vec2 aU;
uniform mat4 uVP,uM;
uniform highp float uTime;
#ifdef SKIN
uniform mat4 uJ[24];
#endif
out vec2 vU; out vec3 vP,vN,vL; out vec3 vC; out vec4 vM; out float vT;
void main(){ vec4 p=vec4(aP,1.); vec3 n=aN;
#ifdef SKIN
 float w=1.-aC.a; if(w>.003) p.xyz+=w*vec3(sin(uTime*2.7+aP.y*2.2)*.13,sin(uTime*3.4+aP.z*2.6+aP.x)*.16,sin(uTime*2.1+aP.x*2.)*.1);
 mat4 s=uJ[int(aJ.x)]*aW.x+uJ[int(aJ.y)]*aW.y+uJ[int(aJ.z)]*aW.z+uJ[int(aJ.w)]*aW.w; p=s*p; n=mat3(s)*n;
#else
 float w=1.-aC.a; if(w>.003) p.xz+=w*vec2(sin(uTime*1.25+aP.x*.35+aP.z*.2)*.22+sin(uTime*2.9+aP.x)*.05,cos(uTime*1.05+aP.z*.3)*.16);
#endif
 p=uM*p; vU=aU; vP=p.xyz; vN=mat3(uM)*n; vL=aP; vC=aC.rgb*aC.rgb; vM=aM; vT=floor(aM.w*255.+.5); gl_Position=uVP*p; }`;
const FS = `
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec2 vU; in vec3 vP,vN,vL; in vec3 vC; in vec4 vM; in float vT; out vec4 o; uniform sampler2D uMap,uNMap; uniform sampler2DArray uGr;
uniform sampler2DArray uTex; uniform sampler2DShadow uSh; uniform mat4 uSM;
uniform vec3 uEye,uCut,uSun,uSunC,uSky,uGnd,uFog,uFlash,uGlow,uLava; uniform vec4 uLP[10]; uniform vec3 uLC[10]; uniform int uNL; uniform int uTap; uniform float uDis,uRim,uStat,uTime; uniform vec2 uFogR;
float shadow(vec3 n){ vec3 q=(uSM*vec4(vP+n*.06,1.)).xyz*.5+.5; if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))) return 1.;
 float s=0.; vec2 e=vec2(1.2)/vec2(textureSize(uSh,0)); if(uTap<1){ q.z-=.0024; return texture(uSh,q); } q.z-=.0012; if(uTap>1){ e*=1.15; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) s+=texture(uSh,q+vec3(e.x*float(i),e.y*float(j),0)); return s/9.; } s+=texture(uSh,q); s+=texture(uSh,q+vec3(e.x,e.y,0)); s+=texture(uSh,q+vec3(-e.x,e.y,0)); s+=texture(uSh,q+vec3(e.x,-e.y,0)); s+=texture(uSh,q-vec3(e.x,e.y,0)); return s*.2; }
vec3 brdf(vec3 N,vec3 V,vec3 L,vec3 alb,vec3 F0,float a){ float nl=max(dot(N,L),0.); if(nl<=0.) return vec3(0.); vec3 H=normalize(V+L); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.); float a2=a*a,d=nh*nh*(a2-1.)+1.;
 float D=a2/(d*d); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); return nl*(alb+F*D*.25/max(.1,vh*vh*(a+.5)*2.)); }
void main(){
 if(uStat>.5&&vP.y>.7){ vec3 r=uCut-uEye; float t=dot(vP-uEye,r)/dot(r,r); if(t>0.&&t<.97){ float d=length(vP-uEye-r*t); float th=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(smoothstep(2.2,1.1,d)>th) discard; } }
 vec3 N=normalize(vN),V=normalize(uEye-vP); if(uStat<.5&&dot(N,V)<-.25) N=-N;
 vec3 alb=vC; float ro=vM.x,me=vM.y,ao=1.,lava=0.; vec3 q=uStat>.5?vP:vL; vec3 an=abs(N);
 if(vT>.5&&vT<5.5){ float ly=min(vT,4.)-1.; float sc=ly<.5?.16:ly<1.5?.24:ly<2.5?.3:.8;
  vec3 T,B; vec2 uv; if(an.y>an.x&&an.y>an.z){uv=q.xz;T=vec3(1,0,0);B=vec3(0,0,1);} else if(an.x>an.z){uv=q.zy;T=vec3(0,0,1);B=vec3(0,1,0);} else {uv=q.xy;T=vec3(1,0,0);B=vec3(0,1,0);}
  vec4 t=texture(uTex,vec3(uv*sc,ly)); float big=texture(uTex,vec3(uv*.031,2.)).z;
  vec2 g=t.xy*2.-1.; N=normalize(N+(T*g.x+B*g.y)*(ly>2.5?.5:1.3)); ao=mix(1.,t.w,.85);
  alb*=mix(.4,1.5,t.z); if(uStat>.5){ alb*=mix(.3,1.25,smoothstep(.25,.75,big))*mix(.72,1.2,texture(uTex,vec3(uv*.55,2.)).z); ro=clamp(ro-smoothstep(.5,.75,big)*.38,.12,1.); }
  if(ly<.5) lava=smoothstep(.42,.12,t.w)*smoothstep(.5,.62,big);
 }
 if(vT>7.5){ vec2 u=vP.xz*.27; float h; vec4 t; // ziemia: trawa, droga, ściółka, bruk; granice wyznacza wysokość źdźbeł i kamieni
  if(vT>8.5){ t=texture(uGr,vec3(u,4.)); h=t.a; alb=pow(t.rgb,vec3(2.2))*vC*1.25; }
  else { vec4 a=texture(uGr,vec3(u,0.)),b=texture(uGr,vec3(u*.9+.31,1.)),c=texture(uGr,vec3(u*1.05+.17,2.)),d=texture(uGr,vec3(u*.82,3.)); vec4 w=vec4(max(0.,1.-vC.r-vC.g-vC.b),vC), k=w+vec4(a.a,b.a,c.a,d.a)*.55*smoothstep(0.,.12,w); float m=max(max(k.x,k.y),max(k.z,k.w))-.16; k=max(k-m,0.); k/=k.x+k.y+k.z+k.w; t=a*k.x+b*k.y+c*k.z+d*k.w; h=t.a; alb=pow(t.rgb,vec3(2.2)); ro-=k.w*.22; }
  alb*=mix(.72,1.2,smoothstep(.25,.75,texture(uTex,vec3(vP.xz*.037,2.)).z)); ao=mix(.55,1.,h);
  vec3 p=dFdx(vP),r=dFdy(vP); float hx=dFdx(h),hy=dFdy(h),dt=p.x*r.z-p.z*r.x; if(abs(dt)>1e-9){ vec2 g=vec2(hx*r.z-hy*p.z,hy*p.x-hx*r.x)/dt*.05; N=normalize(vec3(-clamp(g,-1.2,1.2),1.).xzy); } }
 else if(vT>6.5){ vec2 u=vP.xz+vP.y*vec2(.37,.61); vec4 t=texture(uTex,vec3(u*1.35,2.)); float f=texture(uTex,vec3(u.yx*3.1,2.)).z,b=smoothstep(.25,.75,texture(uTex,vec3(u*.11,2.)).z),m=texture(uTex,vec3(u.yx*.37,2.)).z; alb*=mix(.6,1.35,t.z)*mix(.62,1.35,f)*mix(.55,1.35,b)*mix(.7,1.3,m); vec2 g=t.xy*2.-1.; N=normalize(N+vec3(g.x,0.,g.y)*.38); }
 if(vT>5.5&&vT<6.5){ if(texture(uMap,vU).a<.45) discard; alb=pow(texture(uMap,vU).rgb,vec3(2.2)); alb=max(vec3(0.),mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,1.08))*vec3(1.6,1.95,1.65)*vC; if(uStat>.5) alb*=mix(.62,1.28,texture(uTex,vec3(vP.xz*.31+vP.y*vec2(.23,.41),2.)).z)*mix(.8,1.15,texture(uTex,vec3(vP.zx*.07+vP.y*.05,2.)).z); vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 du=dFdx(vU),dv=dFdy(vU); vec3 px=cross(dy,N),py=cross(N,dx),T=px*du.x+py*dv.x,B=px*du.y+py*dv.y; float k=max(dot(T,T),dot(B,B)); if(k>1e-14){ k=1./sqrt(k); vec3 m=texture(uNMap,vU).xyz*2.-1.; N=normalize(T*k*m.x+B*k*m.y+N*max(m.z,.3)); } }
 float n3=texture(uTex,vec3(vL.xy*.55+vL.z*.37,2.)).z; float edge=0.; if(uDis>0.){ float k=n3*1.5-.25-uDis*1.2+.2; if(k<0.) discard; edge=smoothstep(.12,0.,k); }
 float a=max(ro*ro,.03); vec3 F0=mix(vec3(.04),alb,me),dif=alb*(1.-me);
 vec3 c=mix(uGnd,uSky,N.y*.5+.5)*(dif+F0*.6)*ao; if(uStat>.5) c*=mix(.35,1.,smoothstep(-.2,1.3,vP.y+step(.9,N.y)*2.));
 c+=brdf(N,V,uSun,dif,F0,a)*uSunC*shadow(normalize(vN));
 for(int i=0;i<10;i++){ if(i>=uNL) break; vec3 L=uLP[i].xyz-vP; float d=length(L); float f=max(0.,1.-pow(d/uLP[i].w,2.)); if(f<=0.) continue; c+=brdf(N,V,L/d,dif,F0,a)*uLC[i]*(f*f/(1.+d*d*.16))*ao; }
 float fr=pow(1.-max(dot(N,V),0.),3.); c+=fr*uRim*uSky*1.6*(dif+.15);
 c+=vC*vM.z*vM.z*9.; if(vT>4.5&&vT<5.5) c+=uGlow*(.35+fr*1.5); c+=uLava*lava*(1.1+.5*sin(uTime*1.3+vP.x*.7+vP.z*.5));
 if(vT>5.5&&vT<6.5){ vec3 q=texture(uMap,vU).rgb; c+=q*q*smoothstep(.22,.5,min(q.g,q.b)-q.r)*2.4; if(vM.z>.012&&vM.z<.03){ float r=q.r-max(q.g,q.b); c+=pow(q,vec3(2.))*vec3(1.,.8,.7)*smoothstep(.34,.62,r)*(2.1+.6*sin(uTime*1.7+vP.y*2.)); } } c+=uFlash*(.35+fr); c+=edge*vec3(5.,1.3,.25);
 float dd=length(vP.xz-uCut.xz); c=mix(c,uFog,smoothstep(uFogR.x,uFogR.y,dd)); if(uStat>.5) c*=mix(1.,.55,smoothstep(3.,11.,dd)*step(uFogR.x,9.)); o=vec4(c,1.); }`;
const FS_D = `precision highp float; precision highp sampler2DArray; in vec3 vL; uniform sampler2DArray uTex; uniform float uDis; void main(){ if(uDis>0.&&texture(uTex,vec3(vL.xy*.55+vL.z*.37,2.)).z*1.5-.05-uDis*1.2<0.) discard; }`;
const FS_VFX = `precision highp float; in vec3 vN,vP; in vec3 vC; uniform vec4 uCol; uniform vec3 uEye; out vec4 o; void main(){ float f=abs(dot(normalize(vN),normalize(uEye-vP))); o=vec4(uCol.rgb*uCol.a*(.4+.6*f),uCol.w*0.); }`;
const VS_SP = `layout(location=0) in vec2 aQ; layout(location=1) in vec3 iP; layout(location=2) in vec4 iS; layout(location=3) in vec4 iC; layout(location=4) in vec2 iK;
uniform mat4 uVP; uniform vec3 uR,uU; out vec2 q; out vec4 c; flat out vec2 k; out float sd;
void main(){ q=aQ; c=iC; k=iK; sd=iP.x*3.1+iP.z*5.7; float s=sin(iS.z),e=cos(iS.z); vec2 r=vec2(aQ.x*iS.x,aQ.y*iS.y); r=vec2(r.x*e-r.y*s,r.x*s+r.y*e);
 vec3 p=iP; if(iS.w>1.5) p+=uR*r.x+vec3(0,1,0)*r.y; else if(iS.w>.5) p+=vec3(r.x,0,r.y); else p+=uR*r.x+uU*r.y; gl_Position=uVP*vec4(p,1.); }`;
const FS_SP = `precision highp float; precision highp sampler2DArray; in vec2 q; in vec4 c; flat in vec2 k; in float sd; out vec4 o; uniform sampler2DArray uTex; uniform float uTime;
void main(){ float d=length(q),a=0.; int t=int(k.x+.5); vec3 m=c.rgb;
 if(t==0){ a=max(0.,1.-d); a*=a; }
 else if(t==1){ a=max(0.,1.-abs(q.x))*max(0.,1.-abs(q.y)); a*=a; }
 else if(t==2){ a=smoothstep(.72,.9,d)*smoothstep(1.,.94,d)+.12*smoothstep(0.,1.,d)*step(d,1.); }
 else if(t==3){ float n=texture(uTex,vec3(q*.17+sd,2.)).z; a=smoothstep(1.,.1,d)*smoothstep(.25,.75,n); }
 else if(t==4){ float n=texture(uTex,vec3(q*.21+sd,2.)).z; a=smoothstep(.05,.2,n*1.15-d*.75); }
 else if(t==5){ a=pow(max(0.,1.-abs(q.x)),3.)*smoothstep(1.,-.6,q.y)*smoothstep(-1.,-.97,q.y); }
 else if(t==6){ float an=atan(q.y,q.x); float r=smoothstep(.03,.0,abs(d-.93))+smoothstep(.02,.0,abs(d-.74))+smoothstep(.02,0.,abs(d-.36));
  float g=step(.76,d)*step(d,.91)*step(.35,fract(an*3.8197))*step(.3,texture(uTex,vec3(floor(an*3.8197)*.13,d*2.,3.)).z); vec2 p=q; float st=0.; for(int i=0;i<5;i++){ float b=float(i)*1.2566+1.5708; vec2 n=vec2(cos(b),sin(b)); st+=smoothstep(.02,0.,abs(dot(p,n)-.228))*step(d,.74);} a=min(1.,r+g*.8+st); }
 else if(t==7){ a=step(d,1.)*(.35+.65*smoothstep(.8,1.,d)); a*=step(d,k.y>1.?1.:1.); }
 else if(t==8){ float an=atan(q.y,q.x); vec2 p=abs(q); float u=max(p.x,p.y),v=min(p.x,p.y),e=v-(.05+.2*u*u*1.6); a=smoothstep(.03,0.,abs(d-.95))+smoothstep(.018,0.,abs(d-.76))+step(u,.64)*(smoothstep(.022,0.,abs(e))+.3*step(e,0.))+step(e,0.)*smoothstep(.022,0.,abs(u-.64)); a+=.55*step(.8,d)*step(d,.91)*step(.62,fract(an*5.0930)); a+=.1*step(d,.95)*d; a=min(a,1.); }
 else if(t==9){ float v=q.y*.5+.5,T=uTime*.62,s=sd*.37; // języki ognia: szum płynie w górę, barwa zależy od żaru
  float n=texture(uTex,vec3(q.x*.16+s,v*.2-T*.5,2.)).z-.5,e=texture(uTex,vec3(q.x*.34-s,v*.36-T*.95,2.)).z-.5; float x=q.x+n*1.5*v*(1.2-v*.3)+e*.35*v,w=.70*pow(max(0.,1.-v),.62)*(.72+.28*smoothstep(0.,.22,v));
  float h=(1.-abs(x)/max(w,.02))*(1.08-v*.85)+e*1.25*smoothstep(.05,.6,v)+n*.5; h*=smoothstep(0.,.07,v)*smoothstep(1.,.86,v)*smoothstep(1.,.8,abs(q.x)); a=smoothstep(.02,.42,h);
  m=mix(vec3(.20,.006,.001),vec3(.66,.055,.005),smoothstep(.06,.45,h)); m=mix(m,vec3(1.02,.235,.026),smoothstep(.45,1.,h)); m*=c.rgb; }
 a*=c.a; if(a<.003) discard; o=vec4(m*a,a*(1.-min(k.y,1.))); }`;
const VS_Q = `out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0,1); }`;
const FS_DN = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS; uniform vec2 uP; uniform float uTh; void main(){ vec3 c=texture(uS,v+uP*vec2(-1,-1)).rgb+texture(uS,v+uP*vec2(1,-1)).rgb+texture(uS,v+uP*vec2(-1,1)).rgb+texture(uS,v+uP).rgb; c*=.25; if(uTh>0.){ float l=max(c.r,max(c.g,c.b)); c=min(c,vec3(12.))*smoothstep(uTh,uTh*2.2,l);} o=vec4(c,1); }`;
const FS_UP = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS; uniform vec2 uP; void main(){ vec3 c=texture(uS,v).rgb*4.; for(int i=0;i<4;i++){ float s=i<2?1.:-1.,t=(i&1)==0?1.:-1.; c+=texture(uS,v+uP*vec2(s,t)).rgb*2.; } c+=texture(uS,v+uP*vec2(1.6,0)).rgb+texture(uS,v-uP*vec2(1.6,0)).rgb+texture(uS,v+uP*vec2(0,1.6)).rgb+texture(uS,v-uP*vec2(0,1.6)).rgb; o=vec4(c/16.,1); }`;
const FS_PO = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS,uB; uniform vec3 uGr; uniform float uHurt,uFade,uTime,uDes; 
void main(){ vec2 d=v-.5; vec3 c=texture(uS,v).rgb+texture(uB,v).rgb*.55; c*=1.18; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.);
 float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uDes); c=mix(c,c*uGr*1.15,1.-l); c=pow(c,vec3(1./2.2)); float r=dot(d,d); c*=1.-smoothstep(.12,.62,r)*.75; c=mix(c,vec3(.32,.0,.0)*(.6+l),smoothstep(.1,.5,r)*uHurt);
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.028; o=vec4(c*uFade,1); }`;

const FS_TN = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D uS; void main(){ vec4 t=texture(uS,vec2(v.x,1.-v.y)); if(t.a<.01){o=vec4(0);return;} vec3 c=t.rgb/t.a*1.15; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),t.a); }`;

/* ---------- renderer ---------- */
const R = {
  gl: null, scale: 1, sm: 1536, Q: null, lv: 'srednia', odd: 0, sprites: new Float32Array(13*2600), ns: 0,
  init(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    this.cv = canvas; this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    gl.getExtension('OES_texture_float_linear');
    const P = (v, f, d = '') => { const h = '#version 300 es\n' + d, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, h + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u = { p }; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return u; };
    this.pS = P(VS, FS); this.pK = P(VS, FS, '#define SKIN\n'); this.dS = P(VS, FS_D); this.dK = P(VS, FS_D, '#define SKIN\n');
    this.pV = P(VS, FS_VFX); this.pP = P(VS_SP, FS_SP); this.pDn = P(VS_Q, FS_DN); this.pUp = P(VS_Q, FS_UP); this.pPo = P(VS_Q, FS_PO); this.pTn = P(VS_Q, FS_TN);
    this.empty = gl.createVertexArray();
    this.shadowMap();
    // cząstki
    this.spV = gl.createVertexArray(); gl.bindVertexArray(this.spV); let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.spB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.spB); gl.bufferData(gl.ARRAY_BUFFER, this.sprites.byteLength, gl.DYNAMIC_DRAW);
    let off = 0; [3,4,4,2].forEach((n, i) => { gl.enableVertexAttribArray(i+1); gl.vertexAttribPointer(i+1, n, gl.FLOAT, false, 52, off*4); gl.vertexAttribDivisor(i+1, 1); off += n; });
    this.P = M4.id(); this.V = M4.id(); this.VP = M4.id(); this.SM = M4.id(); this.t = M4.id(); this.I = M4.id();
    return true;
  },
  shadowMap() { // tworzona od nowa po zmianie jakości
    const gl = this.gl; if (this.shT) { gl.deleteTexture(this.shT); gl.deleteFramebuffer(this.shF); } this.shT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.sm, this.sm);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  },
  // jakość grafiki: px piksele obrazu [telefon, komputer], dp największa gęstość, q dolna granica automatu, sm mapa cieni, tap miękkość cieni,
  // ms wygładzanie krawędzi, bl poziomy poświaty, l światła [telefon, komputer], fx część cząstek, fog i cr zasięg widoku, an ostrość tekstur pod kątem
  LV: { wysoka: { px: [2.4e6, 4e6], dp: 2.5, q: .62, sm: 2048, tap: 2, ms: 4, bl: 5, l: [10, 10], fx: 1, fog: [13, 32], cr: 36, an: 8, ui: 2 },
    srednia: { px: [1.15e6, 2.6e6], dp: 2, q: .5, sm: 1536, tap: 1, ms: 4, bl: 5, l: [8, 10], fx: 1, fog: [12, 29], cr: 33, an: 4, ui: 2 },
    niska: { px: [.5e6, .9e6], dp: 1.5, q: .78, sm: 768, tap: 0, ms: 0, bl: 3, l: [5, 5], fx: .4, fog: [11, 24], cr: 28, an: 1, ui: 1.25, half: 1 } },
  setQ(k) { const gl = this.gl; this.lv = this.LV[k] ? k : 'srednia'; this.Q = this.LV[this.lv]; if (this.sm !== this.Q.sm) { this.sm = this.Q.sm; this.shadowMap(); } this.w = 0; this.odd = 0; const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) for (const t of [this.tex, this.gr]) if (t) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(this.Q.an, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } },
  // mapa kolorów i wypukłości postaci (atlas z GLB)
  tex2(img) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 255, 255])); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; },
  groundTex(img) { const gl = this.gl, S = 512, n = img.height/S; this.gr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.gr); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, S, S, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); },
  mesh(buf, idx, uv) { const gl = this.gl, v = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const A = (i, n, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, 40, o); };
    A(0, 3, gl.FLOAT, false, 0); A(1, 3, gl.FLOAT, false, 12); A(2, 4, gl.UNSIGNED_BYTE, true, 24); A(3, 4, gl.UNSIGNED_BYTE, true, 28); A(4, 4, gl.UNSIGNED_BYTE, false, 32); A(5, 4, gl.UNSIGNED_BYTE, true, 36);
    if (uv) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 2, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); const f = new Float32Array(buf), lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9]; for (let i = 0; i < f.length; i += 10) for (let k = 0; k < 3; k++) { const q = f[i+k]; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; } return { v, vb, ib, n: idx.length, c: lo.map((q, k) => (q+hi[k])/2), r: hypot(...lo.map((q, k) => hi[k]-q))/2 }; },
  // obrazek z przezroczystym tłem: miniatury przedmiotów i podgląd postaci
  shot(list, w, h, eye, tgt, fov, time = 0) {
    const gl = this.gl, F = this.hdr ? gl.RGBA16F : gl.RGBA8; this.sf ||= {}; let S = this.sf[w+'x'+h]; if (!S) { const T = f => { const t = gl.createTexture(), b = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b }; };
      const sm = gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES), n = Math.min(4, sm && sm.length ? sm[0] : 0), ms = gl.createFramebuffer(); S = this.sf[w+'x'+h] = { a: T(F), o: T(gl.RGBA8), ms, px: new Uint8ClampedArray(w*h*4) }; gl.bindFramebuffer(gl.FRAMEBUFFER, ms); for (const [f, at] of [[F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); } }
    const P = M4.persp(M4.id(), fov, w/h, .05, 60), V = M4.look(M4.id(), eye, tgt), VP = M4.mul(M4.id(), P, V), Z = [0,0,0], SM = M4.id(); SM[12] = 9; const n = v => { const l = hypot(...v); return v.map(q => q/l); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.ms); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.gr); if (!this.white) this.white = this.tex2(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.shT); const mp = list.find(d => d.mesh.map)?.mesh; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mp ? mp.map : this.white); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mp ? mp.nmap : this.white);
    const d0 = hypot(eye[0]-tgt[0], eye[1]-tgt[1], eye[2]-tgt[2]), lp = [-d0*.7, d0*.5, d0*.25, d0*3, d0*.75, d0*.15, -d0*.45, d0*3], at = d0*d0*.16;
    for (const k of [0, 1]) { const p = k ? this.pK : this.pS; gl.useProgram(p.p); gl.uniform1i(p.uTex, 0); gl.uniform1i(p.uSh, 1); gl.uniform1i(p.uMap, 2); gl.uniform1i(p.uNMap, 3); gl.uniform1i(p.uGr, 4); gl.uniformMatrix4fv(p.uVP, false, VP); gl.uniformMatrix4fv(p.uSM, false, SM); gl.uniform3fv(p.uEye, eye); gl.uniform3fv(p.uCut, tgt); gl.uniform3fv(p.uSun, n([.45,.75,.75])); gl.uniform3fv(p.uSunC, [2.5,2.15,1.8]); gl.uniform3fv(p.uSky, [.5,.52,.62]); gl.uniform3fv(p.uGnd, [.22,.16,.13]); gl.uniform3fv(p.uFog, Z); gl.uniform2fv(p.uFogR, [900,999]); gl.uniform1f(p.uTime, time); gl.uniform4fv(p.uLP, lp); gl.uniform3fv(p.uLC, [.9*(1+at), .55*(1+at), .3*(1+at), .5*(1+at), .7*(1+at), 1.1*(1+at)]); gl.uniform1i(p.uNL, 2); gl.uniform3fv(p.uLava, Z); gl.uniform1f(p.uStat, 0); gl.uniform1f(p.uDis, 0); gl.uniform1f(p.uRim, .5); gl.uniform3fv(p.uFlash, Z);
      for (const d of list) if (!!d.j == !!k) { gl.uniformMatrix4fv(p.uM, false, d.m); if (k) gl.uniformMatrix4fv(p.uJ, false, d.j); gl.uniform3fv(p.uGlow, d.glow || Z); this.draw(d.mesh); } }
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.a.b); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.o.b); gl.useProgram(this.pTn.p); gl.uniform1i(this.pTn.uS, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.a.t); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); const u = new Uint8Array(S.px.buffer); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, u); return new ImageData(S.px, w, h); },
  free(m) { const gl = this.gl; gl.deleteVertexArray(m.v); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); },
  size(w, h) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (w === this.w && h === this.h) return; const gl = this.gl; this.w = this.cv.width = w; this.h = this.cv.height = h;
    if (this.rt) { for (const t of this.rt.tex) gl.deleteTexture(t.t), gl.deleteFramebuffer(t.f); gl.deleteFramebuffer(this.rt.ms); this.rt.rb.forEach(r => gl.deleteRenderbuffer(r)); }
    const F = this.hdr ? gl.RGBA16F : gl.RGBA8, T = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const tex = [T(w, h)]; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); tex.push(T(a, b)); }
    const ms = gl.createFramebuffer(), smp = gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES), S = Math.min(this.Q.ms, smp && smp.length ? smp[0] : 0), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()];
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rb[0]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0]);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb[1]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1]);
    this.rt = { tex, ms, rb };
  },
  // px,py,pz, w,h,rot,tryb(0 billboard,1 płasko,2 pion), r,g,b,a, kształt, addytywność
  spr(x, y, z, w, h, rot, mode, r, g, b, a, kind, add) { if (this.ns >= 2600) return; const o = this.ns++*13, s = this.sprites; s[o]=x; s[o+1]=y; s[o+2]=z; s[o+3]=w; s[o+4]=h; s[o+5]=rot; s[o+6]=mode; s[o+7]=r; s[o+8]=g; s[o+9]=b; s[o+10]=a; s[o+11]=kind; s[o+12]=add; },
  camera(eye, tgt, fov) { this.eye = eye; M4.persp(this.P, fov, this.w/this.h, .5, 90); M4.look(this.V, eye, tgt); M4.mul(this.VP, this.P, this.V); this.fov = fov; },
  project(x, y, z) { const m = this.VP, w = m[3]*x+m[7]*y+m[11]*z+m[15]; return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5, .5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5, w]; },
  ground(sx, sy, Y = 0) { const V = this.V, t = Math.tan(this.fov/2), a = (sx*2-1)*t*this.w/this.h, b = (1-sy*2)*t; const d = [V[0]*a+V[1]*b-V[2], V[4]*a+V[5]*b-V[6], V[8]*a+V[9]*b-V[10]]; const k = (Y-this.eye[1])/d[1]; return [this.eye[0]+d[0]*k, this.eye[2]+d[2]*k]; },
  // env: światła, mgła itd.; stat: [mesh]; dyn: [{mesh,m,j,flash,dis,rim,glow}]; vfx: [{mesh,m,col}]
  frame(E, stat, dyn, vfx) {
    const gl = this.gl, foc = E.focus;
    // --- cienie
    const L = E.sun, half = this.Q.half && (this.odd ^= 1) === 0 && this.shAt && hypot(this.shAt[0]-foc[0], this.shAt[1]-foc[2]) < 3; if (!half) { this.shAt = [foc[0], foc[2]]; const c = [Math.round(foc[0]*4)/4, 0, Math.round(foc[2]*4)/4];
    M4.look(this.V2 || (this.V2 = M4.id()), [c[0]+L[0]*30, L[1]*30, c[2]+L[2]*30], c); M4.ortho(this.O || (this.O = M4.id()), E.shR || 15, 4, 60); M4.mul(this.SM, this.O, this.V2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF); gl.viewport(0, 0, this.sm, this.sm); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex);
    gl.useProgram(this.dS.p); gl.uniformMatrix4fv(this.dS.uVP, false, this.SM); gl.uniformMatrix4fv(this.dS.uM, false, this.I); gl.uniform1i(this.dS.uTex, 0); gl.uniform1f(this.dS.uDis, 0); gl.uniform1f(this.dS.uTime, E.time);
    for (const m of stat) this.draw(m);
    for (const k of [0, 1]) { const p = k ? this.dK : this.dS; gl.useProgram(p.p); gl.uniformMatrix4fv(p.uVP, false, this.SM); gl.uniform1i(p.uTex, 0); gl.uniform1f(p.uTime, E.time); for (const d of dyn) if (!!d.j == !!k) { gl.uniformMatrix4fv(p.uM, false, d.m); if (k) gl.uniformMatrix4fv(p.uJ, false, d.j); gl.uniform1f(p.uDis, d.dis || 0); this.draw(d.mesh); } }
    gl.disable(gl.POLYGON_OFFSET_FILL); } gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); // na niskiej jakości cienie odświeżamy co drugą klatkę
    // --- scena
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.gr);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rt.ms); gl.viewport(0, 0, this.w, this.h); gl.clearColor(E.fog[0], E.fog[1], E.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.white) this.white = this.tex2(); let mp = dyn.find(d => d.mesh.map)?.mesh; const maps = m => { if (!m.map || (mp && mp.map === m.map)) return; mp = m; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, m.map); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, m.nmap); }; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mp ? mp.map : this.white); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mp ? mp.nmap : this.white); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.shT);
    for (const k of [0, 1]) { const p = k ? this.pK : this.pS; gl.useProgram(p.p); gl.uniform1i(p.uTex, 0); gl.uniform1i(p.uSh, 1); gl.uniform1i(p.uMap, 2); gl.uniform1i(p.uNMap, 3); gl.uniform1i(p.uGr, 4); gl.uniformMatrix4fv(p.uVP, false, this.VP); gl.uniformMatrix4fv(p.uSM, false, this.SM);
      gl.uniform3fv(p.uEye, this.eye); gl.uniform3fv(p.uCut, E.nocut ? [this.eye[0], this.eye[1]-.01, this.eye[2]] : foc); gl.uniform3fv(p.uSun, L); gl.uniform3fv(p.uSunC, E.sunC); gl.uniform3fv(p.uSky, E.sky); gl.uniform3fv(p.uGnd, E.gnd); gl.uniform3fv(p.uFog, E.fog); gl.uniform2fv(p.uFogR, E.fogR); gl.uniform1f(p.uTime, E.time);
      gl.uniform4fv(p.uLP, E.lp); gl.uniform3fv(p.uLC, E.lc); gl.uniform1i(p.uNL, E.nl); gl.uniform1i(p.uTap, this.Q.tap); gl.uniform3fv(p.uLava, E.lava);
      if (!k) { gl.uniform1f(p.uStat, 1); gl.uniform1f(p.uRim, 0); gl.uniform1f(p.uDis, 0); gl.uniform3f(p.uFlash, 0, 0, 0); gl.uniform3f(p.uGlow, 0, 0, 0); gl.uniformMatrix4fv(p.uM, false, this.I); for (const m of stat) { maps(m); this.draw(m); } }
      gl.uniform1f(p.uStat, 0);
      for (const d of dyn) if (!!d.j == !!k) { gl.uniformMatrix4fv(p.uM, false, d.m); if (k) gl.uniformMatrix4fv(p.uJ, false, d.j); gl.uniform1f(p.uDis, d.dis || 0); gl.uniform1f(p.uRim, d.rim || 0); gl.uniform3fv(p.uFlash, d.flash || E.zero); gl.uniform3fv(p.uGlow, d.glow || E.zero); maps(d.mesh); this.draw(d.mesh); } }
    // --- efekty GLB (addytywnie) i cząstki
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (this.ns) { const p = this.pP, V = this.V; gl.useProgram(p.p); gl.uniform1i(p.uTex, 0); gl.uniform1f(p.uTime, E.time); gl.uniformMatrix4fv(p.uVP, false, this.VP); gl.uniform3f(p.uR, V[0], V[4], V[8]); gl.uniform3f(p.uU, V[1], V[5], V[9]);
      gl.bindVertexArray(this.spV); gl.bindBuffer(gl.ARRAY_BUFFER, this.spB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sprites, 0, this.ns*13); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.ns); }
    if (vfx.length) { const p = this.pV; gl.useProgram(p.p); gl.uniformMatrix4fv(p.uVP, false, this.VP); gl.uniform3fv(p.uEye, this.eye); for (const d of vfx) { gl.uniformMatrix4fv(p.uM, false, d.m); gl.uniform4fv(p.uCol, d.col); this.draw(d.mesh); } }
    this.ns = 0; gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // --- resolve + bloom + korekcja
    const X = this.rt.tex; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.rt.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, X[0].f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(this.empty); gl.activeTexture(gl.TEXTURE0);
    const pass = (p, src, dst) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.useProgram(this.pDn.p); gl.uniform1i(this.pDn.uS, 0); const bl = this.Q.bl; for (let i = 0; i < bl; i++) { gl.uniform2f(this.pDn.uP, .5/X[i].w*1.5, .5/X[i].h*1.5); gl.uniform1f(this.pDn.uTh, i ? 0 : .85); pass(this.pDn, X[i], X[i+1]); }
    gl.useProgram(this.pUp.p); gl.uniform1i(this.pUp.uS, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bl; i > 1; i--) { gl.uniform2f(this.pUp.uP, 1/X[i].w, 1/X[i].h); pass(this.pUp, X[i], X[i-1]); } gl.disable(gl.BLEND);
    const p = this.pPo; gl.useProgram(p.p); gl.uniform1i(p.uS, 0); gl.uniform1i(p.uB, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, X[1].t); gl.activeTexture(gl.TEXTURE0); gl.uniform3fv(p.uGr, E.grade); gl.uniform1f(p.uHurt, E.hurt); gl.uniform1f(p.uFade, E.fade); gl.uniform1f(p.uTime, E.time); gl.uniform1f(p.uDes, E.sat); pass(p, X[0], null);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  },
  draw(m) { const gl = this.gl; gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); },
  // proceduralne tekstury: 0 posadzka, 1 cegła, 2 skała/szum, 3 skóra
  textures() {
    const gl = this.gl, S = 512, out = new Uint8Array(S*S*16); let seed = 7; const rr = () => (seed = (seed*16807) % 2147483647) / 2147483647;
    const lat = {}; const nz = (x, y, p, k) => { const L = lat[p+'_'+k] || (lat[p+'_'+k] = Float32Array.from({ length: p*p }, rr)); const X = x*p, Y = y*p, xi = X | 0, yi = Y | 0; let a = X-xi, b = Y-yi; a = a*a*(3-2*a); b = b*b*(3-2*b); const x1 = (xi+1)%p, y1 = (yi+1)%p; return lerp(lerp(L[yi*p+xi], L[yi*p+x1], a), lerp(L[y1*p+xi], L[y1*p+x1], a), b); };
    const fbm = (x, y, p, o, k) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += nz(x, y, p, k+i)*a; p *= 2; a *= .5; } return s/(1-a*2+.0001+a); };
    const rows = (n, lo, hi) => Array.from({ length: n }, () => { const c = lo+Math.floor(rr()*(hi-lo+1)), o = rr(), b = []; for (let i = 0; i < c; i++) b.push(((i+(rr()-.5)*.35)/c+o)%1); b.sort((a, b) => a-b); return b.map(v => ({ x: v, t: rr(), h: rr() })); });
    const lay = [rows(5, 3, 5), rows(8, 4, 4)];
    for (let l = 0; l < 4; l++) { const H = new Float32Array(S*S), A = new Float32Array(S*S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x/S, v = y/S; let h, a;
        if (l < 2) { const R0 = lay[l], w = (fbm(u, v, 8, 2, 40)-.5)*.022, uu = (u+w+1)%1, vv = (v+w*.8+1)%1, r = Math.floor(vv*R0.length), fy = vv*R0.length-r, row = R0[r]; let i = row.length-1; for (let k = 0; k < row.length; k++) if (row[k].x <= uu) i = k; const s = row[i], nx = row[(i+1)%row.length].x; let w0 = nx-s.x; if (w0 <= 0) w0 += 1; let dx = uu-s.x; if (dx < 0) dx += 1;
          const e = Math.min(dx, w0-dx, fy/R0.length, (1-fy)/R0.length), bev = smooth(.001, l ? .011 : .011, e), n = fbm(u, v, 8, 5, 3), cr = Math.abs(fbm(u, v, 5, 4, 20)-.5), crack = smooth(0, .006, cr);
          h = bev*(.62+s.h*.18+n*.22)*(l ? 1 : lerp(.82, 1, crack)); a = (.28+s.t*.35+n*.35)*lerp(.45, 1, bev)*lerp(.7, 1, crack); }
        else if (l === 2) { const n = fbm(u, v, 4, 6, 60); h = smooth(.2, .8, n); a = smooth(.22, .78, n); }
        else { const n = fbm(u, v, 24, 3, 70), m = fbm(u, v, 6, 3, 80); h = n*.7+m*.3; a = .3+.4*n*.6+m*.3; }
        H[y*S+x] = h; A[y*S+x] = a; }
      const st = [14, 12, 10, 7][l]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y*S+x, dx = H[y*S+(x+S-1)%S]-H[y*S+(x+1)%S], dy = H[((y+S-1)%S)*S+x]-H[((y+1)%S)*S+x], o = (l*S*S+i)*4; let nx = dx*st*.5, ny = dy*st*.5; const k = 1/Math.sqrt(1+nx*nx+ny*ny); out[o] = 127.5+nx*k*127; out[o+1] = 127.5+ny*k*127; out[o+2] = clamp(A[i], 0, 1)*255; out[o+3] = clamp(H[i], 0, 1)*255; } }
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, S, S, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
};

/* ---------- GLB ---------- */
function parseGLB(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), base = 20 + jl + 8;
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type]; const o = base + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(buf.slice(o, o + n*T.BYTES_PER_ELEMENT)); };
  const N = J.nodes.length, par = new Int16Array(N).fill(-1); J.nodes.forEach((n, i) => (n.children || []).forEach(c => par[c] = i));
  const T = new Float32Array(N*3), Q = new Float32Array(N*4), S = new Float32Array(N*3).fill(1); J.nodes.forEach((n, i) => { Q[i*4+3] = 1; if (n.translation) T.set(n.translation, i*3); if (n.rotation) Q.set(n.rotation, i*4); if (n.scale) S.set(n.scale, i*3); });
  const order = []; const go = i => { order.push(i); (J.nodes[i].children || []).forEach(go); }; J.scenes[0].nodes.forEach(go);
  const clips = {}; for (const a of J.animations || []) { const ch = a.channels.map(c => { const s = a.samplers[c.sampler]; return { n: c.target.node, k: { translation: 0, rotation: 1, scale: 2 }[c.target.path], t: acc(s.input), v: acc(s.output), step: s.interpolation === 'STEP' }; }); clips[a.name] = { ch, dur: Math.max(...ch.map(c => c.t[c.t.length-1])) }; }
  return { J, acc, N, par, T, Q, S, order, clips, bytes: i => { const v = J.bufferViews[J.images[i].bufferView]; return new Blob([new Uint8Array(buf, base+(v.byteOffset || 0), v.byteLength)], { type: J.images[i].mimeType }); } };
}
async function glbImages(g) { if (!g.J.images) return; g.img = []; for (let i = 0; i < g.J.images.length; i++) { const im = new Image(), u = URL.createObjectURL(g.bytes(i)); im.src = u; await im.decode(); g.img.push(im); URL.revokeObjectURL(u); } }
function sampleClip(g, clip, t, out) { // out: {T,Q,S}
  out.T.set(g.T); out.Q.set(g.Q); out.S.set(g.S);
  for (const c of clip.ch) { const n = c.t.length; let i = 0; if (t <= c.t[0]) i = 0; else if (t >= c.t[n-1]) i = n-1; else { let a = 0, b = n-1; while (b-a > 1) { const m = (a+b) >> 1; if (c.t[m] <= t) a = m; else b = m; } i = a; }
    const j = Math.min(n-1, i+1); let f = j > i ? clamp((t-c.t[i])/(c.t[j]-c.t[i]), 0, 1) : 0; if (c.step) f = 0;
    if (c.k === 1) { const a = i*4, b = j*4, v = c.v, o = c.n*4; const s = v[a]*v[b]+v[a+1]*v[b+1]+v[a+2]*v[b+2]+v[a+3]*v[b+3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { const q = v[a+k]*(1-f)+v[b+k]*f*s; out.Q[o+k] = q; l += q*q; } l = 1/Math.sqrt(l); for (let k = 0; k < 4; k++) out.Q[o+k] *= l; }
    else { const D = c.k ? out.S : out.T, o = c.n*3; for (let k = 0; k < 3; k++) D[o+k] = lerp(c.v[i*3+k], c.v[j*3+k], f); } }
}
function blendPose(a, b, f) { for (let i = 0; i < a.T.length; i++) { a.T[i] = lerp(a.T[i], b.T[i], f); a.S[i] = lerp(a.S[i], b.S[i], f); }
  for (let i = 0; i < a.Q.length; i += 4) { let d = 0, l = 0; for (let k = 0; k < 4; k++) d += a.Q[i+k]*b.Q[i+k]; const s = d < 0 ? -1 : 1; for (let k = 0; k < 4; k++) { const q = a.Q[i+k]*(1-f)+b.Q[i+k]*f*s; a.Q[i+k] = q; l += q*q; } l = 1/Math.sqrt(l); for (let k = 0; k < 4; k++) a.Q[i+k] *= l; } }
const mkPose = g => ({ T: g.T.slice(), Q: g.Q.slice(), S: g.S.slice() });

class Orc { // bohater z modelu GLB
  constructor(g, o = {}) {
    this.g = g; const J = g.J, sk = J.skins[0]; this.joints = sk.joints; this.ib = g.acc(sk.inverseBindMatrices); const wj = sk.joints.findIndex(j => J.nodes[j].name === 'Weapon');
    this.joint = {}; const make = prim => { let nv = 0; prim.forEach(p => nv += J.accessors[p.attributes.POSITION].count); const buf = new ArrayBuffer(nv*40), F = new Float32Array(buf), B = new Uint8Array(buf), UV = J.images ? new Float32Array(nv*2) : null, idx = []; let v = 0;
    for (const p of prim) { const P = g.acc(p.attributes.POSITION), N = g.acc(p.attributes.NORMAL), Jt = g.acc(p.attributes.JOINTS_0), W = g.acc(p.attributes.WEIGHTS_0), m = J.materials[p.material], c = m.pbrMetallicRoughness, n = P.length/3, tx = !!c.baseColorTexture, uv = tx && g.acc(p.attributes.TEXCOORD_0), sw = p.attributes._SWAY !== undefined && g.acc(p.attributes._SWAY), rm = p.attributes._ROME !== undefined && g.acc(p.attributes._ROME); if (tx) UV.set(uv, v*2); g.acc(p.indices).forEach(i => idx.push(i+v));
      const em = m.name === 'Amber' ? .5 : /fire eye/.test(m.name) ? .22 : 0, soft = /hide|olive|Olive|leather|wool|lip|cloth|jade|violet|lavender|Lilac|Jade|teal|hide/.test(m.name), blade = m.name === 'Honed steel', silver = m.name === 'Moon silver', bow = sk.joints.map(j => /^Bow/.test(J.nodes[j].name));
      for (let i = 0; i < n; i++, v++) { for (let k = 0; k < 3; k++) { F[v*10+k] = P[i*3+k]; F[v*10+3+k] = N[i*3+k]; B[v*40+24+k] = tx ? 255*Math.sqrt(o.tk ?? 1) : Math.sqrt(lerp(c.baseColorFactor[k], c.baseColorFactor[1]*.75, o.ds ?? .28)*(m.name === 'Amber' ? 1 : o.k ?? .62))*255; }
        B[v*40+27] = 255-(sw ? sw[i]*255 : 0); B[v*40+28] = c.roughnessFactor*(soft ? .8 : .9)*255; B[v*40+29] = c.metallicFactor*255; if (rm) { B[v*40+28] = rm[i*2]*255; B[v*40+29] = rm[i*2+1]*255; } B[v*40+30] = o.em && tx ? 5 : em*255; B[v*40+31] = tx ? 6 : blade || (silver && bow[Jt[i*4]]) ? 5 : 4;
        let s = 0; const w = [0,1,2,3].map(k => Math.round(W[i*4+k]*255)); s = w.reduce((a, b) => a+b); w[w.indexOf(Math.max(...w))] += 255-s; for (let k = 0; k < 4; k++) { B[v*40+32+k] = Jt[i*4+k]; B[v*40+36+k] = w[k]; } } }
    return { buf, F, idx, UV }; }, jn = (n, off) => { const k = sk.joints.findIndex(j => J.nodes[j].name === n), i = M4.inv(off), p = [-this.ib[k*16+12], -this.ib[k*16+13], -this.ib[k*16+14]]; return q => { const F = q.F; for (let v = 0; v < F.length; v += 10) { const a = F[v]-p[0], b = F[v+1]-p[1], c = F[v+2]-p[2], x = F[v+3], y = F[v+4], z = F[v+5]; for (let t = 0; t < 3; t++) { F[v+t] = i[t]*a+i[4+t]*b+i[8+t]*c+i[12+t]; F[v+3+t] = i[t]*x+i[4+t]*y+i[8+t]*z; } } return q; }; };
    const grp = n => /^(Axe |Sword)/.test(n) ? 'axe' : n === 'Shield' ? 'shield' : 'body', sel = k => J.meshes.filter(m => grp(m.name || '') === k).flatMap(m => m.primitives), up = q => { const m = R.mesh(q.buf, new Uint32Array(q.idx), q.UV); if (g.img) this.tm.push(m); return m; }; this.tm = []; this.offA = g.J.asset.extras?.offWeapon ? new Float32Array(g.J.asset.extras.offWeapon) : OFFAXE; this.offS = o.offS || OFFSH; this.shJ = o.left ? 'Forearm.L' : 'Forearm.R'; this.mesh = up(make(sel('body')));
    // topór i tarcza osobno, żeby można było je wymieniać na znaleziony sprzęt
    if (sel('axe').length) { this.axe = up(jn('Weapon', this.offA)(make(sel('axe')))); if (sel('shield').length) this.shield = up(jn('Forearm.R', OFFSH)(make(sel('shield')))); const q = mkPose(g); sampleClip(g, g.clips.Critical_Attack, .75, q); this.gQ = ['UpperArm','Forearm','Hand'].map(n => { n += o.left ? '.L' : '.R'; const i = J.nodes.findIndex(x => x.name === n); return [i, q.Q.slice(i*4, i*4+4)]; }); } this.wj = sk.joints[wj]; this.world = Array.from({ length: g.N }, M4.id); this.pal = new Float32Array(24*16); sk.joints.forEach(j => this.joint[J.nodes[j].name] = this.world[j]); this.guard = 0; this.pose = mkPose(g); this.old = mkPose(g); this.tmp = M4.id(); this.bf = 1;
    // chwile, w których stopa dotyka ziemi: z nich biorą się odgłosy kroków
    this.feet = {}; for (const c of ['Walk', 'Run']) if (g.clips[c]) { const d = g.clips[c].dur-1/60, n = 60, Y = [[], []]; this.play(c, 1, .001); this.bf = 1; for (let i = 0; i < n; i++) { this.t = i/n*d; this.update(0); ['Foot.L', 'Foot.R'].forEach((f, k) => Y[k].push(this.joint[f][13])); } const ev = []; Y.forEach((y, k) => { const lo = Math.min(...y), h = Math.max(...y)-lo; let up = false; for (let i = 0; i < n*2; i++) { const v = (y[i%n]-lo)/h; if (v > .45) up = true; else if (up && v < .16) { up = false; if (i >= n || !ev.some(e => e[1] === k && Math.abs(e[0]-i%n/n*d) < .05)) { const t = i%n/n*d; if (!ev.some(e => e[1] === k && Math.abs(e[0]-t) < .05)) ev.push([t, k]); } } } }); this.feet[c] = { d, ev }; }
    { const nd = n => J.nodes.findIndex(x => x.name === n); this.leg = [['L', 1], ['R', -1]].map(([s, q]) => ({ t: nd('Thigh.'+s), s: nd('Shin.'+s), f: nd('Foot.'+s), q, F: M4.id() })); this.pv = nd('Pelvis'); this.ct = nd('Chest'); this.cp = nd('Cape'); this.cape = { a: .04, v: 0, r: 0 }; this.gait = o.gait; this.nar = { w: 0, sep: 1, sw: 0 }; }
    this.play('Idle', 1, .001); this.bf = 1; this.update(0);
  }
  // tekstury tylko wybranej postaci trzymamy w pamięci karty graficznej
  gpu(on) { const g = this.g; if (!g.img || !!this.map === on) return; if (on) { this.map = R.tex2(g.img[0]); this.nmap = R.tex2(g.img[1]); } else { R.gl.deleteTexture(this.map); R.gl.deleteTexture(this.nmap); this.map = this.nmap = null; } for (const m of this.tm) { m.map = this.map; m.nmap = this.nmap; } }
  // kolejny osobnik z tego samego modelu: wspólna siatka i animacje, własna poza
  copy() { const c = Object.create(this); c.pose = mkPose(this.g); c.old = mkPose(this.g); c.tmp = M4.id(); c.world = Array.from({ length: this.g.N }, M4.id); c.pal = new Float32Array(24*16); c.joint = {}; this.joints.forEach(j => c.joint[this.g.J.nodes[j].name] = c.world[j]); c.leg = this.leg.map(l => ({ ...l, F: M4.id() })); c.nar = { w: 0, sep: 1, sw: 0 }; c.clip = ''; c.play('Idle', 1, .001); c.bf = 1; c.t = rnd(4); c.update(0); return c; }
  play(name, sp = 1, fade = .14, loop = true) { if (this.clip === name && loop) { this.sp = sp; return; } this.old.T.set(this.pose.T); this.old.Q.set(this.pose.Q); this.old.S.set(this.pose.S); this.clip = name; this.t = 0; this.sp = sp; this.loop = loop; this.bf = 0; this.fade = fade; }
  update(dt) { const g = this.g, c = g.clips[this.clip]; this.t += dt*this.sp; let t = this.t; if (this.loop) t = t % (c.dur-1/60); else t = Math.min(t, c.dur-1/60);
    sampleClip(g, c, Math.max(t, 1/60), this.pose); if (this.bf < 1) { this.bf = Math.min(1, this.bf+dt/this.fade); const f = 1-smooth(0, 1, this.bf); if (f > 0) blendPose(this.pose, this.old, f); }
    if (this.guard > 0 && this.gQ) for (const [i, q] of this.gQ) { let d = 0, l = 0; const Q = this.pose.Q, o = i*4, f = this.guard; for (let k = 0; k < 4; k++) d += Q[o+k]*q[k]; for (let k = 0; k < 4; k++) { const v = Q[o+k]*(1-f)+q[k]*f*(d < 0 ? -1 : 1); Q[o+k] = v; l += v*v; } l = 1/Math.sqrt(l); for (let k = 0; k < 4; k++) Q[o+k] *= l; }
    if (this.cp >= 0 && this.leg) this.capeStep(dt); this.fk(); if (this.leg) this.walkFix(dt);
    this.joints.forEach((j, k) => { M4.mul(this.tmp, this.world[j], this.ib.subarray(k*16, k*16+16)); this.pal.set(this.tmp, k*16); }); }
  fk() { const g = this.g; for (const i of g.order) { const W = this.world[i]; if (g.par[i] < 0) M4.trs(W, this.pose.T, i*3, this.pose.Q, i*4, this.pose.S, i*3); else { M4.trs(this.tmp, this.pose.T, i*3, this.pose.Q, i*4, this.pose.S, i*3); M4.mul(W, this.world[g.par[i]], this.tmp); } } }
  // obrót stawu wokół osi podanej w układzie postaci
  turn(i, x, y, z) { const a = hypot(x, y, z); if (a < 1e-5) return; const p = this.g.par[i], W = p < 0 ? null : this.world[p], s = Math.sin(a/2)/a, v = [x*s, y*s, z*s], c = Math.cos(a/2), l = W ? hypot(W[0], W[1], W[2]) : 1, u = W ? [0, 1, 2].map(k => (W[k*4]*v[0]+W[k*4+1]*v[1]+W[k*4+2]*v[2])/l) : v, Q = this.pose.Q, o = i*4, [X, Y, Z, w] = Q.subarray(o, o+4); Q[o] = c*X+u[0]*w+u[1]*Z-u[2]*Y; Q[o+1] = c*Y-u[0]*Z+u[1]*w+u[2]*X; Q[o+2] = c*Z+u[0]*Y-u[1]*X+u[2]*w; Q[o+3] = c*w-u[0]*X-u[1]*Y-u[2]*Z; }
  // peleryna: zwisa pionowo jak wahadło, w ruchu odchyla się do tyłu, na postoju lekko powiewa
  capeStep(dt) { const c = this.cape, W = this.world[this.g.par[this.cp]], l = hypot(W[8], W[9], W[10]) || 1, pt = Math.asin(clamp(-W[9]/l, -1, 1)), T_ = this.wind = (this.wind || 0)+Math.min(dt, .05), k = this.clip, aim = clamp({ Run: .62, Walk: .26 }[k] ?? .05, 0, 1)+Math.sin(T_*1.15)*.035+Math.sin(T_*2.3+1)*.018-(k === 'Death' ? 0 : clamp(pt, -.3, .9)*.85), h = Math.min(dt, .04); c.v += ((aim-c.a)*38-c.v*7.5)*h; c.a = clamp(c.a+c.v*h, -.55, 1.3); const r = Math.sin(T_*.8)*.03+(k === 'Run' || k === 'Walk' ? Math.sin(this.ph || 0)*.07 : 0); c.r += (r-c.r)*Math.min(1, dt*6); const s = this.capeSit || 0, a = lerp(c.a, .6, s)/2, b = c.r/2, o = this.cp*4, Q = this.pose.Q; Q[o] = Math.sin(a)*Math.cos(b); Q[o+1] = Math.sin(a)*Math.sin(b)*-1; Q[o+2] = Math.cos(a)*Math.sin(b); Q[o+3] = Math.cos(a)*Math.cos(b); this.pose.S[this.cp*3+1] = lerp(1, .56, s); }
  // chód: stopy blisko linii marszu, biodra przenoszą ciężar, tułów skręca się przeciwnie do nóg
  walkFix(dt) { if (!this.gait) return; const G = this.gait, n = this.nar, c = this.clip, mv = c === 'Walk' || c === 'Run', run = c === 'Run', k = dt > 0 ? Math.min(1, dt*9) : 1, [ws, rs, is, toe, hip, up, str] = G; n.w = lerp(n.w, mv || c === 'Idle' ? 1 : 0, k); n.sep = lerp(n.sep, run ? rs : mv ? ws : is, n.w < .05 ? 1 : k); n.sw = lerp(n.sw, mv ? 1 : 0, k); if (n.w < .004) return;
    for (const L of this.leg) L.F.set(this.world[L.f]); const f = mv && this.feet[c];
    if (f) this.ph = (this.t-f.ev.find(e => e[1] === 0)[0])/f.d*TAU; if (n.sw > .01 && this.ph !== undefined) { const S = Math.sin(this.ph)*n.sw, K = Math.cos(this.ph)*n.sw, y = run ? .15 : .1, z = (run ? .045 : .05)*hip; this.pose.T[this.pv*3] += S*(run ? .03 : .05); this.pose.T[this.pv*3+1] += up*n.sw*(run ? .7 : 1); this.turn(this.pv, 0, -K*y, S*z); this.fk(); this.turn(this.ct, 0, K*y*1.9, -S*z*1.3); this.fk(); }
    for (const L of this.leg) { const T = this.world[L.t], S = this.world[L.s], F = this.world[L.f], a = [T[12], T[13], T[14]], b = [S[12], S[13], S[14]], e = [F[12], F[13], F[14]], sub = (p, q) => [p[0]-q[0], p[1]-q[1], p[2]-q[2]], dot = (p, q) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2], nm = p => { const l = hypot(...p) || 1; return p.map(v => v/l); }, cr = (p, q) => [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]];
      const l1 = hypot(...sub(b, a)), l2 = hypot(...sub(e, b)), t = [lerp(L.F[12], L.q*n.sep/2, n.w), L.F[13], lerp(L.F[14], this.world[this.pv][14]+(L.F[14]-this.world[this.pv][14])*str, n.sw)]; let d = sub(t, a), D = hypot(...d); const mx = (l1+l2)*.9985; if (D > mx) { D = mx; } d = nm(d);
      const u0 = nm(sub(e, a)), p0 = sub(b, a), h0 = dot(p0, u0); let q0 = p0.map((v, i) => v-u0[i]*h0); q0 = hypot(...q0) < 1e-3 ? [0, 0, 1] : nm(q0); let q1 = [q0[0]*(1-n.w*.85), q0[1], Math.max(q0[2], .25)]; const g = dot(q1, d); q1 = nm(q1.map((v, i) => v-d[i]*g));
      const x = clamp((l1*l1-l2*l2+D*D)/(2*D), -l1, l1), h = Math.sqrt(Math.max(0, l1*l1-x*x)), kn = [0, 1, 2].map(i => a[i]+d[i]*x+q1[i]*h), ft = [0, 1, 2].map(i => a[i]+d[i]*D);
      const rot = (M, A0, A1, o) => { const B = (v, p) => { const y = nm(v), s = nm(cr(p, y)); return [s, y, cr(s, y)]; }, X = B(A0, q0), Y = B(A1, q1); for (let j = 0; j < 3; j++) { const v = [M[j*4], M[j*4+1], M[j*4+2]], w = X.map(r => dot(r, v)); for (let i = 0; i < 3; i++) M[j*4+i] = Y[0][i]*w[0]+Y[1][i]*w[1]+Y[2][i]*w[2]; } for (let i = 0; i < 3; i++) M[12+i] = o[i]; };
      rot(T, sub(b, a), sub(kn, a), a); rot(S, sub(e, b), sub(ft, kn), kn); const an = -L.q*toe*n.w, cs = Math.cos(an), sn = Math.sin(an); F.set(L.F); for (let j = 0; j < 3; j++) { const X = F[j*4], Z = F[j*4+2]; F[j*4] = X*cs+Z*sn; F[j*4+2] = -X*sn+Z*cs; } for (let i = 0; i < 3; i++) F[12+i] = ft[i]; } }
}
class Vfx { // dostarczone efekty ataków
  constructor(g) { this.g = g; this.clip = Object.values(g.clips)[0]; this.pose = mkPose(g); this.mats = Array.from({ length: g.N }, M4.id); this.tmp = M4.id();
    this.parts = g.J.nodes.map((n, i) => { const p = g.J.meshes[n.mesh].primitives[0], P = g.acc(p.attributes.POSITION), N = g.acc(p.attributes.NORMAL), nv = P.length/3, buf = new ArrayBuffer(nv*40), F = new Float32Array(buf); for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) { F[v*10+k] = P[v*3+k]; F[v*10+3+k] = N[v*3+k]; }
      const ix = p.indices !== undefined ? Uint32Array.from(g.acc(p.indices)) : Uint32Array.from({ length: nv }, (_, i) => i), m = g.J.materials[p.material], c = m.pbrMetallicRoughness.baseColorFactor, dust = m.name === 'Dust'; return { i, mesh: R.mesh(buf, ix), dust, name: n.name, col: [c[0], c[1], c[2], dust ? .06 : .95] }; }); }
  at(name, t) { const n = this.parts.find(p => p.name.endsWith(name)); sampleClip(this.g, this.clip, t, this.pose); return this.pose.T.slice(n.i*3, n.i*3+3); }
  collect(t, M, out, tint, re, mm) { if (t > this.clip.dur) return; sampleClip(this.g, this.clip, t, this.pose); for (const p of this.parts) { const s = this.pose.S; if (s[p.i*3] < .01 || (re && !re.test(p.name))) continue; const O = mm ? mm[p.i] || (mm[p.i] = M4.id()) : this.mats[p.i]; M4.trs(this.tmp, this.pose.T, p.i*3, this.pose.Q, p.i*4, s, p.i*3); M4.mul(O, M, this.tmp); out.push({ mesh: p.mesh, m: O, col: tint && !p.dust ? [p.col[0]*tint[0], p.col[1]*tint[1], p.col[2]*tint[2], p.col[3]] : p.col }); } }
}

/* ---------- cząstki ---------- */
const FX = { p: [], decals: [], lights: [],
  add(o) { if (R.Q.fx < 1 && Math.random() > R.Q.fx) return; if (this.p.length < 1500) this.p.push(Object.assign({ x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,dr:0,t:0,life:1,s0:.1,s1:0,c:[1,1,1],a:1,k:0,add:1,rot:0,vr:0,st:0 }, o)); },
  burst(n, x, y, z, sp, o) { for (let i = 0; i < n; i++) { const a = rnd(TAU), u = rnd(-.3, 1), r = Math.sqrt(1-u*u), v = sp*rnd(.35, 1); this.add({ x, y, z, vx: Math.cos(a)*r*v, vy: u*v, vz: Math.sin(a)*r*v, ...o, life: (o.life || 1)*rnd(.6, 1.2), s0: (o.s0 || .1)*rnd(.6, 1.3) }); } },
  light(x, y, z, r, c, life) { this.lights.push({ x, y, z, r, c, life, t: 0 }); },
  decal(x, z, s, c, a, k = 4, life = 60, add = 0) { this.decals.push({ x, z, s, c, a, k, life, t: 0, rot: rnd(TAU), add }); if (this.decals.length > 90) this.decals.shift(); },
  blood(x, y, z, n, c = [.28,.008,.005]) { this.burst(n, x, y, z, 4.5, { c, a: .9, add: 0, g: 13, life: .7, s0: .085, s1: .05, k: 0 }); this.burst(n >> 2, x, y, z, 1.2, { c, a: .4, add: 0, life: .5, s0: .35, s1: .7, k: 3 }); this.decal(x+rnd(-.5,.5), z+rnd(-.5,.5), rnd(.5, 1.1), c.map(v => v*.45), .85); },
  step(dt) { for (let i = this.p.length; i--;) { const p = this.p[i]; if ((p.t += dt) >= p.life) { this.p[i] = this.p[this.p.length-1]; this.p.pop(); continue; } const k = Math.exp(-p.dr*dt); p.vx *= k; p.vy = p.vy*k-p.g*dt; p.vz *= k; p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; p.rot += p.vr*dt; if (p.y < .04 && p.g > 0) { p.y = .04; p.vy *= -.35; p.vx *= .5; p.vz *= .5; } }
    for (const L of [this.decals, this.lights]) for (let i = L.length; i--;) if ((L[i].t += dt) >= L[i].life) L.splice(i, 1); },
  emit() { for (const d of this.decals) R.spr(d.x, .035, d.z, d.s*Math.min(1, .5+d.t*3), d.s*Math.min(1, .5+d.t*3), d.rot, 1, d.c[0], d.c[1], d.c[2], d.a*clamp((d.life-d.t)/3, 0, 1), d.k, d.add);
    for (const add of [0, 1]) for (const p of this.p) if ((p.add > .5) == !!add) { const f = p.t/p.life, s = lerp(p.s0, p.s1, f), a = p.a*(p.fi ? Math.min(1, f*5) : 1)*(1-f*f); if (p.st) { const v = this.scr(p); R.spr(p.x, p.y, p.z, s*.5, s*p.st*(1+v[1]*.12), v[0], 0, p.c[0], p.c[1], p.c[2], a, 1, 1); } else R.spr(p.x, p.y, p.z, s, s, p.rot, p.flat || 0, p.c[0], p.c[1], p.c[2], a, p.k, p.add); } },
  scr(p) { const V = R.V, x = V[0]*p.vx+V[4]*p.vy+V[8]*p.vz, y = V[1]*p.vx+V[5]*p.vy+V[9]*p.vz; return [Math.atan2(-x, y), hypot(x, y)]; },
  clear() { this.p.length = this.decals.length = this.lights.length = 0; } };

/* ---------- dźwięk ---------- */
const SND = { ctx: null, buf: {}, raw: {}, on: true,
  // wywoływane przy każdym dotknięciu: telefony wstrzymują dźwięk, dopóki gracz czegoś nie dotknie
  // gra w tle zawsze milczy: nic nie wznawia dźwięku, dopóki jej nie widać
  sleep() { if (this.ctx) this.ctx.suspend().catch(() => {}); if (this.keep) this.keep.pause(); },
  unlock() { if (!this.on || document.hidden) return; if (!this.ctx) { this.start(); return; } if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); if (this.keep && this.keep.paused) this.keep.play().catch(() => {}); },
  // iPhone: bez tego przełącznik „cichy" wycisza grę
  session() { try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) {} if (!/iP(hone|ad|od)/.test(navigator.userAgent)) return; const n = 8000, b = new Uint8Array(44+n), d = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o+i] = c.charCodeAt(0)); w(0, 'RIFF'); d.setUint32(4, 36+n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44); const a = this.keep = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; a.play().catch(() => {}); },
  start() { if (document.hidden) return; if (this.ctx) { this.unlock(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { const c = this.ctx = new A(); this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; this.session(); const cp = c.createDynamicsCompressor(), mk = c.createGain(); mk.gain.value = 1.5; cp.threshold.value = -20; cp.ratio.value = 5; this.out.connect(cp).connect(mk).connect(c.destination);
      // głośnik telefonu nie gra basów: dokładamy ich wyższe harmoniczne
      const F = (t, f) => { const q = c.createBiquadFilter(); q.type = t; q.frequency.value = f; return q; }, ws = c.createWaveShaper(), cv = new Float32Array(1025), hg = c.createGain(); for (let i = 0; i < 1025; i++) { const x = i/512-1; cv[i] = Math.tanh(x*9)*.7+Math.abs(Math.tanh(x*7))*.3; } ws.curve = cv; ws.oversample = '2x'; hg.gain.value = .7; this.fx = c.createGain(); this.fx.gain.value = 1.4; const hs = F('highshelf', 600); hs.gain.value = 9; this.fx.connect(hs).connect(this.out); this.fx.connect(F('lowpass', 260)).connect(ws).connect(F('highpass', 330)).connect(F('lowpass', 2600)).connect(hg).connect(this.out);
      const L = c.sampleRate*2, n = this.noise = c.createBuffer(1, L, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random()*2-1;
      const ir = c.createBuffer(2, c.sampleRate*2.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random()*2-1)*Math.pow(1-i/q.length, 3); } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .35; this.rev.connect(rg).connect(this.out);
      this.mus = c.createGain(); this.mus.gain.value = this.on ? .62 : 0; this.mus.connect(c.destination); for (const k in this.raw) if (/^s_/.test(k)) c.decodeAudioData(this.raw[k].slice(0), b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .006) i++; (this.bank[k.slice(2).replace(/\d+$/, '')] ||= []).push({ b, o: Math.max(0, i/b.sampleRate-.001) }); }, () => {}); else if (!/^(muz|tlo)_/.test(k)) c.decodeAudioData(this.raw[k].slice(0), b => this.buf[k] = b, () => {}); this.now = null; this.war = null; if (this.want) this.scene(this.want); } catch (e) { this.ctx = null; } },
  mute(m) { this.on = !m; if (this.ctx) { this.out.gain.value = m ? 0 : .8; this.mus.gain.value = m ? 0 : .62; } },
  wav(k, rate = 1, g = .8) { if (!this.ctx || !this.buf[k]) return; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.buf[k]; s.playbackRate.value = rate; v.gain.value = g; s.connect(v).connect(this.fx); s.start(); },
  tone(type, f0, f1, d, g, dl = 0, rev = .5) { const c = this.ctx; if (!c) return; const t = c.currentTime+dl, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t+d); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t+.008); v.gain.exponentialRampToValueAtTime(.0001, t+d); o.connect(v); v.connect(this.fx); if (rev) v.connect(this.rev); o.start(t); o.stop(t+d+.05); },
  nz(f0, f1, q, d, g, dl = 0, type = 'bandpass', rev = true) { const c = this.ctx; if (!c) return; const t = c.currentTime+dl, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t+d); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t+.01); v.gain.exponentialRampToValueAtTime(.0001, t+d); s.connect(f).connect(v); v.connect(this.fx); if (rev) v.connect(this.rev); s.start(t, Math.random()); s.stop(t+d+.05); },
  // nagrane odgłosy: kilka wersji każdego, lekko różna wysokość, bez ciszy z początku pliku
  sfx(k, g = 1, dl = 0, rate = 1) { const c = this.ctx, V = this.bank[k]; if (!c || !V || !V.length) return false; const t = c.currentTime; if (t-(this.lastS[k] || -1) < .035) return true; this.lastS[k] = t; let i = Math.floor(Math.random()*V.length); if (V.length > 1 && i === V.last) i = (i+1) % V.length; V.last = i; const b = V[i], s = c.createBufferSource(), v = c.createGain(); s.buffer = b.b; s.playbackRate.value = rate*rnd(.94, 1.06); v.gain.value = g*rnd(.88, 1.05); s.connect(v).connect(this.out); s.start(t+dl, b.o); return true; },
  bank: {}, lastS: {},
  play(k) { if (!this.ctx) return; if (this.sfx(k, { step: .5, ui: .6 }[k] || 1)) return; const T = this.tone.bind(this), N = this.nz.bind(this), r = rnd(.88, 1.12); ({
      hit() { N(900*r, 200, .8, .13, .5); T('triangle', 150*r, 50, .14, .4); }, bone() { N(2600*r, 900, 3, .09, .5); T('square', 420*r, 120, .06, .08); N(1800*r, 700, 4, .1, .25, .05); },
      crit() { N(500, 90, .7, .3, .8); T('sine', 110, 32, .4, .7); T('sawtooth', 900, 200, .12, .06); }, kill() { N(700*r, 120, .7, .35, .5); T('sawtooth', 130*r, 45, .4, .16); },
      hurt() { T('sawtooth', 150*r, 75, .22, .2); N(500, 150, 1, .16, .4); }, die() { T('sawtooth', 120, 32, 1.6, .3); T('sine', 65, 25, 2.2, .5); N(300, 60, .7, 1.4, .3); },
      gold() { for (let i = 0; i < 3; i++) T('triangle', 2100*rnd(.9, 1.3), 1900, .12, .07, i*.05); }, item() { T('triangle', 520, 520, .25, .1); T('triangle', 780, 780, .4, .08, .09); }, legend() { [196, 294, 392, 587, 784].forEach((f, i) => T('triangle', f, f, 1.4, .12, i*.09)); },
      potion() { T('sine', 300, 650, .25, .15); N(700, 1600, 5, .3, .15); }, step() { N(170*r, 80, 1.2, .08, .16, 0, 'bandpass', false); }, lvl() { [220, 277, 330, 440, 660].forEach((f, i) => { T('sawtooth', f, f, 1.2, .05, i*.08); T('triangle', f, f, 1.6, .1, i*.08); }); T('sine', 55, 55, 1.6, .4); },
      raise() { N(700, 1500, 2, .09, .2); T('triangle', 180, 240, .08, .12); }, clang() { T('square', 620*r, 540*r, .16, .09); T('triangle', 1480*r, 1400*r, .3, .12); N(3200, 1500, 2, .12, .5); T('sine', 130, 70, .14, .4); }, perfect() { T('triangle', 1175, 1175, .7, .2); T('triangle', 1760, 1760, .9, .14, .03); N(4000, 1800, 2, .2, .5); T('sine', 90, 40, .3, .6); }, fire() { N(500, 1500, 1, .35, .25); T('sawtooth', 220, 90, .3, .06); }, boom() { N(420, 50, .6, .6, .8, 0, 'lowpass'); T('sine', 90, 26, .6, .7); }, arrow() { N(2600, 1200, 5, .14, .22); }, dash() { N(300, 1200, 1, .4, .45); T('sine', 90, 60, .3, .3); },
      roar() { T('sawtooth', 95, 55, 1.1, .3); T('sawtooth', 101, 50, 1.2, .26); T('square', 63, 40, 1.1, .1); N(420, 160, 1, 1.1, .5); }, boss() { T('sawtooth', 62, 34, 2.4, .35); T('sawtooth', 66, 31, 2.4, .3); N(250, 70, .8, 2.3, .6); T('sine', 40, 28, 2.6, .6); },
      chest() { N(300, 500, 6, .4, .3); T('square', 80, 130, .3, .06); }, break() { N(1500*r, 300, 1, .22, .5); N(800, 200, 2, .3, .3, .05); }, holy() { [523, 784, 1047, 1568].forEach((f, i) => T('sine', f, f, 1.3-i*.15, .13-i*.02, i*.035)); N(5000, 2500, 2, .3, .18); }, shrine() { [330, 415, 494].forEach((f, i) => T('sine', f, f, 2, .12, i*.12)); }, portal() { T('sine', 60, 240, 1.4, .3); N(200, 2000, 2, 1.4, .3); }, ui() { T('triangle', 420, 300, .05, .08, 0, 0); }, no() { T('square', 130, 100, .12, .05); }, spike() { N(1200, 300, 1, .25, .4); T('triangle', 90, 200, .15, .3); }
    })[k]?.(); },
  // muzyka: nagrane pętle, w pamięci tylko te, które teraz grają
  loops: { muz_las: 60, muz_lochy: 73.84615, muz_jaskinie: 60, muz_walka: 49.65517, tlo_las: 26, tlo_lochy: 26 },
  loop(k, g, fade) { const c = this.ctx, v = c.createGain(), o = { v, g, off: false }; v.gain.value = 0; v.connect(this.mus); if (this.raw[k]) c.decodeAudioData(this.raw[k].slice(0), b => { if (o.off) return; const s = o.s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .55; s.loopEnd = .55+this.loops[k]; s.connect(v); s.start(0, .55); this.fade(o, o.g, fade); }, () => {}); return o; },
  fade(o, g, t) { const p = o.v.gain, n = this.ctx.currentTime; o.g = g; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(n); else { const q = p.value; p.cancelScheduledValues(n); p.setValueAtTime(q, n); } p.linearRampToValueAtTime(g, n+t); },
  end(o, t) { o.off = true; this.fade(o, 0, t); setTimeout(() => { try { o.s && o.s.stop(); } catch (e) {} o.v.disconnect(); }, t*1000+200); },
  scene(n) { this.want = n; if (!this.ctx || this.now?.n === n) return; if (this.now) for (const o of this.now.l) this.end(o, 2); this.now = { n, l: [this.loop('muz_'+n, this.war ? 0 : 1, 3), this.loop(n === 'las' ? 'tlo_las' : 'tlo_lochy', .9, 3)] }; },
  battle(on) { if (!this.ctx || !this.now || !!this.war === on) return; const m = this.now.l[0]; if (on) { this.war = this.loop('muz_walka', 1, .9); this.fade(m, 0, 1.4); } else { this.end(this.war, 3.5); this.war = null; this.fade(m, 1, 4); } }
};
