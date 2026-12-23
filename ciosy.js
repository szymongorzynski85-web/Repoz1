'use strict';
/* ===== Ciosy bronią: długie cięcia z góry na dół po skosie (Siepacz, Paladyn, Demoniczny Rycerz) =====
   Zapis klatki: t czas, H dłoń względem barku (w długościach ręki), D kierunek ostrza, y skręt tułowia, p pochylenie,
   b przesunięcie bioder [góra, przód], f wykrok nogi, j skok. Oś x liczy się od strony broni: + na zewnątrz, - przez ciało. */
const CUTS = {
  Light_Attack: { dur: .62, on: .07, off: [.40, .62], cut: [.13, .33], K: [
    { t: 0,   H: [.45,.30,.35],   D: [.30,.90,-.30],  y: .15, p: 0,    b: [0,0],      f: 0 },
    { t: .10, H: [.42,.80,-.22],  D: [.38,.42,-.82],  y: .62, p: -.12, b: [-.02,-.08], f: .05 },
    { t: .155, H: [.24,.80,.45],  D: [.36,.88,-.30],  y: .38, p: -.02, b: [-.05,.04], f: .30 },
    { t: .20, H: [-.02,.36,.90],  D: [.18,.62,.76],   y: .02, p: .12,  b: [-.10,.16], f: .48 },
    { t: .25, H: [-.32,-.16,.90], D: [-.32,-.14,.93], y: -.34, p: .24, b: [-.15,.22], f: .52 },
    { t: .30, H: [-.52,-.50,.68], D: [-.74,-.58,.36], y: -.58, p: .28, b: [-.17,.22], f: .52 },
    { t: .38, H: [-.58,-.60,.58], D: [-.86,-.50,.05], y: -.68, p: .26, b: [-.16,.20], f: .52 },
    { t: .62, H: [-.40,-.40,.60], D: [-.60,.10,.50],  y: -.20, p: .05, b: [0,0],      f: 0 } ] },
  // cięcie zwrotne: z drugiego barku na dół, w stronę ręki z bronią
  Light_Attack2: { dur: .62, on: .08, off: [.42, .62], cut: [.14, .33], K: [
    { t: 0,   H: [-.20,.10,.75],  D: [-.40,.80,.10],  y: -.20, p: 0,   b: [0,0],      f: 0 },
    { t: .11, H: [-.52,.55,.55],  D: [-.55,.42,-.72], y: -.66, p: -.06, b: [-.03,-.04], f: .05 },
    { t: .16, H: [-.34,.52,.75],  D: [-.48,.86,-.12], y: -.42, p: .02, b: [-.06,.06], f: .28 },
    { t: .205, H: [.04,.22,.95],  D: [-.12,.52,.84],  y: 0,    p: .14, b: [-.11,.16], f: .46 },
    { t: .25, H: [.40,-.18,.86],  D: [.40,-.16,.90],  y: .32,  p: .22, b: [-.15,.21], f: .50 },
    { t: .30, H: [.70,-.48,.48],  D: [.80,-.55,.24],  y: .55,  p: .24, b: [-.16,.21], f: .50 },
    { t: .39, H: [.78,-.55,.25],  D: [.86,-.48,-.16], y: .64,  p: .20, b: [-.14,.18], f: .50 },
    { t: .62, H: [.60,-.20,.40],  D: [.50,.60,.20],   y: .20,  p: .04, b: [0,0],      f: 0 } ] },
  Heavy_Attack: { dur: 1.1, on: .12, off: [.74, 1.1], cut: [.39, .62], K: [
    { t: 0,   H: [.45,.35,.30],   D: [.30,.90,-.30],  y: .15, p: 0,    b: [0,0],      f: 0 },
    { t: .22, H: [.40,.88,-.26],  D: [.42,.12,-.90],  y: .78, p: -.22, b: [-.10,-.18], f: -.05 },
    { t: .36, H: [.36,.92,-.30],  D: [.42,-.05,-.90], y: .86, p: -.26, b: [-.10,-.20], f: 0 },
    { t: .425, H: [.24,.86,.38],  D: [.36,.88,-.28],  y: .50, p: -.02, b: [-.08,.05], f: .45 },
    { t: .475, H: [-.04,.36,.92], D: [.16,.55,.82],   y: .02, p: .22,  b: [-.24,.28], f: .78 },
    { t: .52, H: [-.32,-.30,.88], D: [-.30,-.42,.86], y: -.42, p: .40, b: [-.36,.38], f: .84 },
    { t: .58, H: [-.52,-.62,.60], D: [-.70,-.66,.28], y: -.72, p: .46, b: [-.40,.40], f: .84 },
    { t: .70, H: [-.58,-.68,.52], D: [-.82,-.56,.08], y: -.80, p: .42, b: [-.37,.37], f: .84 },
    { t: 1.1, H: [-.40,-.40,.60], D: [-.60,.10,.50],  y: -.20, p: .05, b: [0,0],      f: 0 } ] },
  Critical_Attack: { dur: 1.32, on: .12, off: [.88, 1.32], cut: [.47, .73], K: [
    { t: 0,   H: [.45,.35,.30],   D: [.30,.90,-.30],  y: .15, p: 0,    b: [0,0],      f: 0,   j: 0 },
    { t: .16, H: [.60,.20,-.20],  D: [.50,.30,-.80],  y: .60, p: .20,  b: [-.42,-.05], f: 0,  j: 0 },
    { t: .34, H: [.36,.92,-.24],  D: [.42,.10,-.90],  y: .95, p: -.26, b: [0,.05],    f: .15, j: .80 },
    { t: .45, H: [.34,.94,-.26],  D: [.42,-.08,-.90], y: 1.0, p: -.28, b: [0,.14],    f: .30, j: .92 },
    { t: .52, H: [.22,.86,.40],   D: [.36,.88,-.28],  y: .55, p: 0,    b: [-.08,.25], f: .55, j: .55 },
    { t: .57, H: [-.04,.36,.92],  D: [.16,.55,.82],   y: .02, p: .26,  b: [-.28,.38], f: .85, j: .18 },
    { t: .62, H: [-.32,-.32,.88], D: [-.30,-.46,.84], y: -.48, p: .46, b: [-.50,.46], f: .95, j: 0 },
    { t: .69, H: [-.52,-.64,.58], D: [-.70,-.66,.28], y: -.82, p: .52, b: [-.54,.48], f: .95, j: 0 },
    { t: .84, H: [-.58,-.70,.52], D: [-.82,-.56,.08], y: -.90, p: .48, b: [-.50,.45], f: .95, j: 0 },
    { t: 1.32, H: [-.40,-.40,.60], D: [-.60,.10,.50], y: -.20, p: .05, b: [0,0],     f: 0,   j: 0 } ] } };
// narzędzia do ustawiania stawów: obroty wokół osi świata i kończyna o dwóch kościach
function kit(b) {
  const V = { sub: (a, q) => [a[0]-q[0], a[1]-q[1], a[2]-q[2]], add: (a, q, k = 1) => [a[0]+q[0]*k, a[1]+q[1]*k, a[2]+q[2]*k], dot: (a, q) => a[0]*q[0]+a[1]*q[1]+a[2]*q[2], cr: (a, q) => [a[1]*q[2]-a[2]*q[1], a[2]*q[0]-a[0]*q[2], a[0]*q[1]-a[1]*q[0]], nm: a => { const l = hypot(...a) || 1; return a.map(v => v/l); } }, at = i => [...b.world[i].slice(12, 15)], len = (p, q) => hypot(...V.sub(p, q));
  const rot = m => { const o = []; for (const k of [0, 4, 8]) o.push(V.nm([m[k], m[k+1], m[k+2]])); return o; }, turnTo = (i, a, q) => { const x = V.nm(a), y = V.nm(q), n = V.cr(x, y), l = hypot(...n), an = Math.atan2(l, V.dot(x, y)); if (l > 1e-6) b.turn(i, ...n.map(v => v/l*an)); b.fk(); };
  // obrót stawu tak, by jego osie pokryły się z podanymi
  const setRot = (i, T, mx = 9) => { const C = rot(b.world[i]), R = [0, 1, 2].map(r => [0, 1, 2].map(q => T[0][r]*C[0][q]+T[1][r]*C[1][q]+T[2][r]*C[2][q])), w = Math.sqrt(Math.max(0, 1+R[0][0]+R[1][1]+R[2][2]))/2, x = Math.sqrt(Math.max(0, 1+R[0][0]-R[1][1]-R[2][2]))/2*Math.sign(R[2][1]-R[1][2] || 1), y = Math.sqrt(Math.max(0, 1-R[0][0]+R[1][1]-R[2][2]))/2*Math.sign(R[0][2]-R[2][0] || 1), z = Math.sqrt(Math.max(0, 1-R[0][0]-R[1][1]+R[2][2]))/2*Math.sign(R[1][0]-R[0][1] || 1), l = hypot(x, y, z), an = Math.min(mx, 2*Math.atan2(l, w)); if (l > 1e-6) b.turn(i, x/l*an, y/l*an, z/l*an); b.fk(); };
  const ik = (a, tgt, pole) => { const p = at(a[0]), l1 = len(p, at(a[1])), l2 = len(at(a[1]), at(a[2])); let d = V.sub(tgt, p), D = Math.min(hypot(...d), (l1+l2)*.985); D = Math.max(D, Math.abs(l1-l2)*1.05+.02); const u = V.nm(d), q = V.nm(V.add(pole, u, -V.dot(pole, u))), x = (l1*l1-l2*l2+D*D)/(2*D), e = V.add(V.add(p, u, x), q, Math.sqrt(Math.max(0, l1*l1-x*x))), t = V.add(p, u, D); turnTo(a[0], V.sub(at(a[1]), p), V.sub(e, p)); turnTo(a[1], V.sub(at(a[2]), at(a[1])), V.sub(t, at(a[1]))); };
  const pr = (v, u) => V.nm(V.add(v, u, -V.dot(v, u)));
  // dłoń w zadanym ułożeniu; część skrętu bierze przedramię
  const grip = (A, HT, mx) => { const ax = V.nm(V.sub(at(A[2]), at(A[1]))), cur = rot(b.world[A[2]]), r0 = Math.abs(V.dot(cur[0], ax)) < .8 ? 0 : 2, a0 = pr(cur[r0], ax), a1 = pr(HT[r0], ax), ta = Math.atan2(V.dot(V.cr(a0, a1), ax), V.dot(a0, a1)); b.turn(A[1], ...ax.map(v => v*ta*.5)); b.fk(); setRot(A[2], HT, mx); };
  const mixQ = (keep, ids, w) => { for (const a of ids) { const o = a*4; let d = 0, l = 0; for (let q = 0; q < 4; q++) d += keep[o+q]*b.pose.Q[o+q]; for (let q = 0; q < 4; q++) { const v = keep[o+q]*(1-w)+b.pose.Q[o+q]*w*(d < 0 ? -1 : 1); b.pose.Q[o+q] = v; l += v*v; } l = 1/Math.sqrt(l); for (let q = 0; q < 4; q++) b.pose.Q[o+q] *= l; } b.fk(); };
  return { V, at, len, rot, turnTo, setRot, ik, grip, mixQ };
}
function forgeCuts(c) {
  const h = HM[c], b = h.body, g = b.g, N = g.J.nodes, nd = n => N.findIndex(x => x.name === n), { V, at, len, rot, turnTo, setRot, ik, grip, mixQ } = kit(b);
  const hand = N[g.par[nd('Weapon')]].name, S = hand.slice(-1), O = S === 'L' ? 'R' : 'L', s = S === 'L' ? 1 : -1, A = [nd('UpperArm.'+S), nd('Forearm.'+S), nd(hand)], wp = nd('Weapon'), B = [nd('UpperArm.'+O), nd('Forearm.'+O)], leg = q => [nd('Thigh.'+q), nd('Shin.'+q), nd('Foot.'+q)], F = leg(O), K = leg(S), pv = nd('Pelvis'), sp = nd('Spine'), ch = nd('Chest'), hd = nd('Head'), nk = nd('Neck'), J = b.joints.filter(j => N[j].name !== 'Cape' && N[j].name !== 'Root');
  // jak broń leży w dłoni: oś ostrza i strona tnąca
  b.guard = 0; b.capeSit = 0; b.clip = ''; b.play('Idle', 1, .001); b.bf = 1; sampleClip(g, g.clips.Idle, 1/60, b.pose); b.fk(); b.joints.forEach((j, k) => { M4.mul(b.tmp, b.world[j], b.ib.subarray(k*16, k*16+16)); b.pal.set(b.tmp, k*16); });
  const gm = [M4.id(), M4.id(), M4.id()], out = [], base = mkPose(g); base.T.set(b.pose.T); base.Q.set(b.pose.Q); base.S.set(b.pose.S); LOB.who(c, () => heroDyn(M4.id(), out, {}, null, gm)); const G = rot(out[1].m), HR = rot(b.world[A[2]]), rel = G.map(v => HR.map(q => V.dot(v, q))), wr = rot(b.world[wp]).map(v => HR.map(q => V.dot(v, q))), AL = len(at(A[0]), at(A[1]))+len(at(A[1]), at(A[2])), foot = [F, K].map(l => ({ p: at(l[2]), r: rot(b.world[l[2]]) })), H0 = at(pv)[1]; const edge = HC_EDGE[c] || [1, 0], blade = HC_BLADE[c] || [.6, 2];
  const lerpK = (Kf, t) => { let i = 0; while (i < Kf.length-2 && t > Kf[i+1].t) i++; const p = [Kf[Math.max(0, i-1)], Kf[i], Kf[i+1], Kf[Math.min(Kf.length-1, i+2)]], h_ = p[2].t-p[1].t, u = clamp((t-p[1].t)/h_, 0, 1), f = o => { const [a, q, r, e] = p.map(o), m = (x, y, tx, ty) => tx === ty ? 0 : (y-x)/(ty-tx), sl = (x, y, z, X, Y, Z) => { const d1 = m(x, y, X, Y), d2 = m(y, z, Y, Z); return d1*d2 <= 0 ? 0 : 2*d1*d2/(d1+d2); }, m1 = p[0] === p[1] ? 0 : sl(a, q, r, p[0].t, p[1].t, p[2].t), m2 = p[3] === p[2] ? 0 : sl(q, r, e, p[1].t, p[2].t, p[3].t), u2 = u*u, u3 = u2*u; return (2*u3-3*u2+1)*q+(u3-2*u2+u)*h_*m1+(3*u2-2*u3)*r+(u3-u2)*h_*m2; }; return { H: [0, 1, 2].map(k => f(o => o.H[k])), D: [0, 1, 2].map(k => f(o => o.D[k])), y: f(o => o.y), p: f(o => o.p), b: [f(o => o.b[0]), f(o => o.b[1])], f: f(o => o.f), j: f(o => o.j || 0) }; };
  for (const [name, C] of Object.entries(CUTS)) {
    const n = Math.round(C.dur*90)+1, t = Float32Array.from({ length: n }, (_, i) => i/(n-1)*C.dur), Q = J.map(() => new Float32Array(n*4)), T = J.map(() => new Float32Array(n*3)), rib = []; const mx = v => [v[0]*s, v[1], v[2]]; let N0 = [0, 0, 0]; for (let i = 0; i < 12; i++) { const a = C.cut[0]+(C.cut[1]-C.cut[0])*i/12, e = a+(C.cut[1]-C.cut[0])/12; N0 = V.add(N0, V.cr(V.nm(mx(lerpK(C.K, a).D)), V.nm(mx(lerpK(C.K, e).D)))); } N0 = V.nm(N0);
    for (let i = 0; i < n; i++) { const k = lerpK(C.K, t[i]), w = smooth(0, C.on, t[i])*(1-smooth(C.off[0], C.off[1], t[i])); b.pose.T.set(base.T); b.pose.Q.set(base.Q); b.pose.S.set(base.S);
      const lift = k.j*.75; b.pose.T[pv*3+1] += k.b[0]*w+lift; b.pose.T[pv*3+2] += k.b[1]*w; b.fk(); const y = k.y*s*w, p = k.p*w, tw = (i_, a, e) => { b.turn(i_, 0, a, 0); b.fk(); const X = [Math.cos(y*.5), 0, -Math.sin(y*.5)]; b.turn(i_, ...X.map(v => v*e)); b.fk(); }; tw(pv, y*.30, p*.25); tw(sp, y*.30, p*.40); tw(ch, y*.40, p*.35); b.turn(nk, 0, -y*.35, 0); b.fk(); b.turn(hd, -p*.55, -y*.45, 0); b.fk();
      // nogi: jedna robi wykrok, druga zostaje i obraca się na palcach
      [F, K].forEach((l, q) => { const o = foot[q], st = q ? -.16*Math.max(0, k.f)*w : k.f*w, up = lift*(q ? .92 : .78)+(q ? 0 : Math.sin(Math.PI*clamp(k.f/.5, 0, 1))*.10*w*(t[i] < C.cut[1] ? 1 : 0)); ik(l, [o.p[0]*(1+.12*w), o.p[1]+up+(q ? .07*Math.max(0, k.f)*w : 0), o.p[2]+st], [-.12*(q ? -s : s)+o.p[0]*.35, 0, 1]); const a = y*(q ? .35 : .1), cy = Math.cos(a), sy = Math.sin(a), e = q ? .35*Math.max(0, k.f)*w+lift*.5 : lift*.35; const R = o.r.map(v => { const z = [v[0], v[1]*Math.cos(e)-v[2]*Math.sin(e), v[1]*Math.sin(e)+v[2]*Math.cos(e)]; return [z[0]*cy+z[2]*sy, z[1], -z[0]*sy+z[2]*cy]; }); setRot(l[2], R); });
      // wolna ręka cofa się dla równowagi
      b.turn(B[0], .18*w*Math.max(0, k.p)*2, 0, 0); b.fk(); b.turn(B[0], 0, 0, -s*.16*w); b.fk();
      const keep = b.pose.Q.slice(); { const D = V.nm(mx(k.D)), E = V.nm(V.cr(N0, D)), sh = at(A[0]), hp = V.add(sh, mx(k.H), AL*.96); ik(A, hp, V.nm([s*.75, -.55, -.35])); const ex = V.nm(V.add(E, D, -V.dot(E, D))), side = V.cr(ex, D), Gx = [ex, side].map((_, q) => q), X = edge[1] ? V.cr(D, ex).map(v => v*edge[0]) : ex.map(v => v*edge[0]), Z = V.cr(X, D), GT = [X, D, Z]; const HT = [0, 1, 2].map(q => [0, 1, 2].map(r => GT[0][r]*rel[0][q]+GT[1][r]*rel[1][q]+GT[2][r]*rel[2][q]));
        // nadgarstek zgina się tylko trochę, resztę obrotu przejmuje uchwyt broni
        grip(A, HT, .62); setRot(wp, wr.map(v => [0, 1, 2].map(r => HT[0][r]*v[0]+HT[1][r]*v[1]+HT[2][r]*v[2]))); }
      mixQ(keep, [...A, wp], w);
      J.forEach((j, q) => { for (let r = 0; r < 4; r++) Q[q][i*4+r] = b.pose.Q[j*4+r]; for (let r = 0; r < 3; r++) T[q][i*3+r] = b.pose.T[j*3+r]; });
      if (t[i] >= C.cut[0]-.02 && t[i] <= C.cut[1]+.03) { const W = b.world[wp], D = V.nm(mx(k.D)), o = [W[12], W[13], W[14]]; rib.push({ t: t[i], p: [0, .55, 1].map(u => V.add(o, D, lerp(blade[0], blade[1], u))) }); } }
    g.clips[name] = { dur: C.dur+1/60, ch: J.flatMap((j, q) => [{ n: j, k: 1, t, v: Q[q] }, { n: j, k: 0, t, v: T[q] }]) };
    const key = { Light_Attack: 'light', Light_Attack2: 'light2', Heavy_Attack: 'heavy', Critical_Attack: 'crit' }[name], old = h.vfx[key === 'light2' ? 'light' : key]; (h.cut ||= {})[key] = new Smuga(old.src || old, rib, name, C.dur);
  }
  Object.assign(h.vfx, h.cut); b.clip = ''; b.play('Idle', 1, .001); b.bf = 1; b.update(0);
}
const HC_EDGE = {}, HC_BLADE = {};
// smuga za ostrzem idzie dokładnie po torze broni; iskry i kurz zostają z dostarczonych efektów
class Smuga {
  constructor(src, rib, name, dur) { this.src = src; this.clip = { dur: Math.max(dur, .5) }; const H = { Light_Attack: [.317, .25], Light_Attack2: [.317, .25], Heavy_Attack: [.8, .52], Critical_Attack: [.967, .62] }[name]; this.off = H[0]-H[1]; const tr = src.parts.find(p => /Trail/.test(p.name)); this.col = tr ? tr.col : [1, .6, .25, .95]; this.big = !/Light/.test(name);
    this.seg = []; for (let i = 0; i < rib.length-1; i++) for (const [a, e, k] of [[0, 1, .32], [1, 2, 1]]) { const P = [rib[i].p[a], rib[i].p[e], rib[i+1].p[e], rib[i+1].p[a]], u = [0, 1, 2].map(q => P[1][q]-P[0][q]), v = [0, 1, 2].map(q => P[2][q]-P[1][q]), n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], l = hypot(...n); if (l < 1e-4) continue; const buf = new ArrayBuffer(160), F = new Float32Array(buf); P.forEach((p, q) => { for (let r = 0; r < 3; r++) { F[q*10+r] = p[r]; F[q*10+3+r] = n[r]/l; } }); this.seg.push({ t: rib[i+1].t, k, mesh: R.mesh(buf, new Uint32Array([0,1,2,0,2,3])) }); } }
  collect(t, M, out, tint, re, mm) { const life = this.big ? .17 : .13, c = this.col, z = tint || [1, 1, 1]; for (const s of this.seg) { const a = t-s.t; if (a < 0 || a > life) continue; const f = (1-a/life)**1.6*s.k*(this.big ? .62 : .5); out.push({ mesh: s.mesh, m: PM, col: [c[0]*z[0], c[1]*z[1], c[2]*z[2], f] }); } if (t > .1) this.src.collect(t+this.off, M, out, tint, /Spark|Shock|Dust/, mm); }
}

/* ===== Strzał z łuku: bokiem do celu, łuk w wyprostowanej lewej ręce, prawa napina cięciwę do policzka =====
   turn: obrót bokiem, up: podniesienie łuku, take: ręka przy kołczanie, nock: strzała na cięciwie, full: pełny naciąg, hit: strzał, back: powrót */
const SHOTS_ = {
  Light_Attack: { dur: .933, turn: .15, up: .17, take: .09, nock: .19, full: .44, hit: .533, back: [.74, .93], pull: .94, low: .05 },
  Heavy_Attack: { dur: 1.6, turn: .24, up: .36, take: .24, nock: .46, full: .86, hit: 1.033, back: [1.28, 1.6], pull: 1, low: .10 },
  Critical_Attack: { dur: 1.967, turn: .26, up: .42, take: .28, nock: .54, full: 1.08, hit: 1.267, back: [1.54, 1.96], pull: 1, low: .16 } };
const AIM = { x: -.22, y: 2.47, a: 1.40 }; // tor strzały względem postaci i kąt ustawienia bokiem
function forgeShots(c) {
  const h = HM[c], b = h.body, g = b.g, N = g.J.nodes, nd = n => N.findIndex(x => x.name === n), { V, at, len, rot, setRot, ik, grip, mixQ } = kit(b), A = ['UpperArm.L','Forearm.L','Hand.L'].map(nd), B = ['UpperArm.R','Forearm.R','Hand.R'].map(nd), LG = ['L','R'].map(q => ['Thigh.','Shin.','Foot.'].map(n => nd(n+q))), [pv, sp, ch, nk, hd, bow, bu, bl, su, sl, ar] = ['Pelvis','Spine','Chest','Neck','Head','Bow','Bow_Upper','Bow_Lower','String_Upper','String_Lower','Arrow'].map(nd), J = b.joints.filter(j => N[j].name !== 'Root');
  b.guard = 0; b.capeSit = 0; sampleClip(g, g.clips.Idle, 1/60, b.pose); b.fk(); const base = mkPose(g); for (const k of 'TQS') base[k].set(b.pose[k]); const foot = LG.map(l => ({ p: at(l[2]), r: rot(b.world[l[2]]) })), G = [[-1,0,0],[0,0,1],[0,1,0]], reach = (len(at(A[0]), at(A[1]))+len(at(A[1]), at(A[2])))*.985, put = (i, T, Q, S) => { if (T) for (let k = 0; k < 3; k++) b.pose.T[i*3+k] = T[k]; if (Q) for (let k = 0; k < 4; k++) b.pose.Q[i*4+k] = Q[k]; if (S) for (let k = 0; k < 3; k++) b.pose.S[i*3+k] = S[k]; }, qx = (a, f) => f ? [-Math.cos(a/2), 0, 0, Math.sin(a/2)] : [Math.sin(a/2), 0, 0, Math.cos(a/2)];
  for (const [name, C] of Object.entries(SHOTS_)) for (const again of [0, 1]) { // „_S”: kolejny strzał, gdy już stoi bokiem
    const n = Math.round(C.dur*90)+1, t = Float32Array.from({ length: n }, (_, i) => i/(n-1)*C.dur), Q = J.map(() => new Float32Array(n*4)), T = J.map(() => new Float32Array(n*3)), S = J.map(() => new Float32Array(n*3));
    for (let i = 0; i < n; i++) { const u = t[i], out = 1-smooth(C.back[0], C.back[1], u), w = (again ? 1 : smooth(0, C.turn, u))*out, wl = (again ? 1 : smooth(.02, C.up, u))*out, wr = (again ? 1 : smooth(0, C.take, u))*out; for (const k of 'TQS') b.pose[k].set(base[k]);
      const d = u < C.hit ? smooth(C.nock, C.full, u)**.85 : 0, rec = u < C.hit ? 0 : Math.exp(-(u-C.hit)*9), aft = u < C.hit ? 0 : smooth(C.hit, C.hit+.07, u), low = C.low*w*(.5+.5*Math.max(d, rec)), Y = -AIM.a*w;
      b.pose.T[pv*3] += -.02*w; b.pose.T[pv*3+1] -= low; b.pose.T[pv*3+2] -= .05*w*d+.03*rec; b.fk(); const yaw = (j, a) => { b.turn(j, 0, a, 0); b.fk(); }; yaw(pv, Y*.66); yaw(sp, Y*.12); b.turn(sp, -.05*w*d, 0, 0); b.fk(); yaw(ch, Y*.22); b.turn(ch, -.04*w*d-.03*rec, 0, 0); b.fk(); yaw(nk, -Y*.42); yaw(hd, -Y*.52); b.turn(hd, .05*w*d, 0, .07*w*d); b.fk();
      LG.forEach((l, q) => { const f = foot[q], a = Y*(q ? .98 : .62), cy = Math.cos(a), sy = Math.sin(a), tz = q ? -.42 : .40, tx = q ? -.02 : .02, li = again ? 0 : Math.sin(Math.PI*w)*.05; ik(l, [lerp(f.p[0], tx, w), f.p[1]+li, lerp(f.p[2], tz, w)], [Math.sin(a)+(q ? -.1 : .1)*(1-w), 0, Math.cos(a)]); setRot(l[2], f.r.map(z => [z[0]*cy+z[2]*sy, z[1], -z[0]*sy+z[2]*cy])); });
      const keep = b.pose.Q.slice(); // lewa ręka: prosta, łuk pionowo w stronę celu
      const sL = at(A[0]), bx = AIM.x, by = AIM.y-low*.8+.012*Math.sin(u*70)*(d > .9 ? 1 : 0)*.35+.03*rec, dz = Math.sqrt(Math.max(.1, reach**2-(bx-sL[0])**2-(by-sL[1])**2)), HL = [bx, by, sL[2]+dz]; ik(A, HL, [.5, -.8, 0]); grip(A, G, 9); mixQ(keep, A, wl);
      // cięciwa i ramiona łuku
      const rest = .23, z = -(rest+(C.pull+.06-rest)*d), bend = lerp(.259, .60, d)+(u >= C.hit ? -.05*rec*Math.cos((u-C.hit)*120) : 0), a0 = .259, tip = [1.06-.19, -.23], ca = Math.cos(bend-a0), sa = Math.sin(bend-a0), ty = .19+tip[0]*ca+tip[1]*sa, tz = tip[1]*ca-tip[0]*sa, zz = z+(u >= C.hit ? .05*rec*Math.cos((u-C.hit)*150) : 0), L0 = .96; put(bow, [0,0,0]); put(bu, [0,.19,0], qx(-bend, 0), [1,1,1]); put(bl, [0,-.19,0], qx(bend, 1).map((v, k) => k === 0 ? v : v), [1,1,1]);
      for (const [j, sg] of [[su, 1], [sl, -1]]) { const dy = .1-sg*ty, dzz = zz-tz, l = hypot(dy, dzz), an = Math.atan2(dzz, dy); put(j, [0, sg*ty, tz], [Math.sin(an/2), 0, 0, Math.cos(an/2)], [1, l/(sg > 0 ? L0 : 1.16), 1]); }
      const has_ = u > C.nock-.05 && u < C.hit ? smooth(C.nock-.05, C.nock, u) : 0; put(ar, [0, .1, z], null, [has_, has_, has_]); b.fk();
      // prawa ręka: kołczan, cięciwa, policzek, a po strzale odskok w tył
      const k2 = b.pose.Q.slice(), W = b.world[bow], nx = [0, 1, 2].map(k => W[k]*0+W[4+k]*.1+W[8+k]*z+W[12+k]), sR = at(B[0]), qv = [sR[0]+.16, sR[1]+.42, sR[2]+.10], f0 = V.add(sR, [-.28, -.10, -.42]), gone = V.add(nx, [0, 0, 0]); let tg; if (u < C.hit) { const s1 = smooth(C.take, C.nock-.02, u), from = again ? [0, 1, 2].map(k => lerp(f0[k], qv[k], smooth(0, C.take, u))) : qv; tg = [0, 1, 2].map(k => lerp(from[k], nx[k], s1)); tg[1] += Math.sin(Math.PI*s1)*.06; tg[2] -= .05*s1; } else { const an = [AIM.x, W[13]+.1, W[14]-(C.pull+.06)-.05]; tg = [0, 1, 2].map(k => lerp(an[k], f0[k], aft)); }
      ik(B, tg, V.nm([-.75, .30+.25*d, -.75])); mixQ(k2, B, wr);
      J.forEach((j, q) => { for (let r = 0; r < 4; r++) Q[q][i*4+r] = b.pose.Q[j*4+r]; for (let r = 0; r < 3; r++) { T[q][i*3+r] = b.pose.T[j*3+r]; S[q][i*3+r] = b.pose.S[j*3+r]; } }); }
    g.clips[name+(again ? '_S' : '')] = { dur: C.dur+1/60, ch: J.flatMap((j, q) => [{ n: j, k: 1, t, v: Q[q] }, { n: j, k: 0, t, v: T[q] }, { n: j, k: 2, t, v: S[q] }]) };
  }
  // błyski ładowania przeniesione tam, gdzie teraz jest łuk
  for (const k of ['light', 'heavy', 'crit']) { const v = h.vfx[k], sh = M4.id(), tm = M4.id(); sh[12] = AIM.x-.28; sh[13] = .02; sh[14] = .40; v.aim = { clip: v.clip, collect: (t, M, ...a) => { M4.mul(tm, M, sh); v.collect(t, tm, ...a); } }; }
  b.clip = ''; b.play('Idle', 1, .001); b.bf = 1; b.update(0);
}
