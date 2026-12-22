'use strict';
/* ===== Lobby: bohaterowie przy ognisku i wybór postaci ===== */
const SEATS = { elf: { d: 1.95, o: -1.34 }, orc: { d: 2.12, o: -.46 }, dem: { d: 2.12, o: .46 }, pal: { d: 1.95, o: 1.32 } }; // odległość od ognia i kąt od osi kamery
for (const k in SEATS) { const s = SEATS[k], a = CAMP+Math.PI+s.o; s.x = FIRE[0]+Math.sin(a)*s.d; s.z = FIRE[1]+Math.cos(a)*s.d; s.a = a+Math.PI; }
const STAGE = [FIRE[0]+Math.sin(CAMP)*3.3, FIRE[1]+Math.cos(CAMP)*3.3];
// pozy siedzące w miarach szkieletu: miednica, stopy [bok, przód], dłonie [bok, góra, przód] (lewa, prawa), pochylenie, głowa
const SIT = {
  orc: { h: 1.17, z: -.08, ft: [.5, .72], hl: [.44, 1.5, .74], hr: [-.44, 1.42, .8], lean: .34, head: -.2 },
  elf: { h: 1.04, z: -.05, ft: [.17, .74], hl: [.2, 1.5, .84], hr: [-.2, 1.56, .8], lean: .2, head: -.06 },
  pal: { h: 1.1, z: -.08, ft: [.42, .95], hl: [.07, 1.72, .74], hr: [-.07, 1.52, .78], lean: .1, head: .04 },
  dem: { h: 1.22, z: -.06, ft: [.46, .9], hl: [.5, 1.5, .78], hr: [-.52, 1.78, .8], lean: .16, head: -.06 } };

/* --- siadanie: kinematyka odwrotna na szkielecie bohatera --- */
{ const sub = (p, q) => [p[0]-q[0], p[1]-q[1], p[2]-q[2]], dot = (p, q) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2], nm = p => { const l = hypot(...p) || 1; return p.map(v => v/l); }, cr = (p, q) => [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]], at = M => [M[12], M[13], M[14]];
  // kończyna z dwóch kości: koniec trafia w punkt t, staw zgina się w stronę pole
  Orc.prototype.limb = function (T, S, F, t, pole, w, keep) { const a = at(T), b = at(S), e = at(F), l1 = hypot(...sub(b, a)), l2 = hypot(...sub(e, b)); let d = sub(t, a), D = Math.min(hypot(...d), (l1+l2)*.998); d = nm(d); const u0 = nm(sub(e, a)), p0 = sub(b, a), h0 = dot(p0, u0); let q0 = p0.map((v, i) => v-u0[i]*h0); q0 = hypot(...q0) < 1e-3 ? nm(pole) : nm(q0); let q1 = q0.map((v, i) => lerp(v, pole[i], w)); const g = dot(q1, d); q1 = nm(q1.map((v, i) => v-d[i]*g));
    const x = clamp((l1*l1-l2*l2+D*D)/(2*D), -l1, l1), h = Math.sqrt(Math.max(0, l1*l1-x*x)), kn = [0, 1, 2].map(i => a[i]+d[i]*x+q1[i]*h), ft = [0, 1, 2].map(i => a[i]+d[i]*D);
    const map = (A0, A1) => { const B = (v, p) => { const y = nm(v), s = nm(cr(p, y)); return [s, y, cr(s, y)]; }, X = B(A0, q0), Y = B(A1, q1); return (M, o) => { for (let j = 0; j < 3; j++) { const v = [M[j*4], M[j*4+1], M[j*4+2]], c = X.map(r => dot(r, v)); for (let i = 0; i < 3; i++) M[j*4+i] = Y[0][i]*c[0]+Y[1][i]*c[1]+Y[2][i]*c[2]; } for (let i = 0; i < 3; i++) M[12+i] = o[i]; }; };
    map(p0, sub(kn, a))(T, a); const f = map(sub(e, b), sub(ft, kn)); f(S, kn); if (keep) for (let i = 0; i < 3; i++) F[12+i] = ft[i]; else f(F, ft); };
  Orc.prototype.sit = function (c, w) { const J = this.joint, T = this.pose.T, p = this.pv*3, mid = Math.sin(w*Math.PI)*.12; for (const L of this.leg) L.F.set(this.world[L.f]); const hands = ['L', 'R'].map(s => at(J['Hand.'+s])); T[p] = lerp(T[p], 0, w); T[p+1] = lerp(T[p+1], c.h, w); T[p+2] = lerp(T[p+2], c.z, w)+mid; this.turn(this.pv, -.12*w+mid*2, 0, 0); this.fk(); this.turn(this.ct, (c.lean+.12)*w+mid*3, 0, 0); const hd = this.g.J.nodes.findIndex(n => n.name === 'Head'); this.fk(); this.turn(hd, c.head*w, 0, 0); this.fk();
    for (const L of this.leg) { const F = this.world[L.f]; F.set(L.F); const t = [lerp(L.F[12], L.q*c.ft[0], w), L.F[13]+Math.sin(w*Math.PI)*.04, lerp(L.F[14], c.ft[1], w)], G = M4.id(); G.set(this.world[L.t]); const e = this.world[L.s]; const E_ = M4.id(); M4.trs(this.tmp, this.pose.T, L.f*3, this.pose.Q, L.f*4, this.pose.S, L.f*3); M4.mul(E_, e, this.tmp); F[12] = E_[12]; F[13] = E_[13]; F[14] = E_[14]; this.limb(this.world[L.t], e, F, t, [L.q*.3, .9, .7], w, true); }
    ['L', 'R'].forEach((s, i) => { const q = i ? -1 : 1, h = i ? c.hr : c.hl, H = J['Hand.'+s], c0 = at(H); this.limb(J['UpperArm.'+s], J['Forearm.'+s], H, [0, 1, 2].map(k => lerp(c0[k], h[k], w)), [q*.75, -.75, -.25], w*.9); });
    this.joints.forEach((j, k) => { M4.mul(this.tmp, this.world[j], this.ib.subarray(k*16, k*16+16)); this.pal.set(this.tmp, k*16); }); };
}

const LOB = { sel: null, yaw: CAMP, pit: .12, dist: 6, y: CAMP, p: .12, d: 6, f: [FIRE[0], .9, FIRE[1]], k: 0, m: {},
  who(c, f) { const s = [HERO, HC, orc]; HERO = c; HC = HEROES[c]; orc = HM[c].body; try { return f(); } finally { [HERO, HC, orc] = s; } },
  open(c) { this.sel = c; this.yaw = this.y = CAMP; this.pit = .1; this.dist = R.w > R.h ? 4.3 : 6.1; },
  reset() { this.k = 0; this.sel = null; for (const c of CAST) { const s = SEATS[c]; this.m[c] = { u: 0, sit: 1, a: s.a, w: M4.id(), gm: [M4.id(), M4.id(), M4.id()], pr: [M4.id(), M4.id()] }; HM[c].body.gpu(true); HM[c].body.guard = 0; HM[c].body.play('Idle', 1, .001); HM[c].body.t = SEATS[c].d*3; } },
  // droga od kłody na miejsce przed kamerą, z ominięciem ognia
  path(c) { const s = SEATS[c], st = [s.x+Math.sin(s.a)*.35, s.z+Math.cos(s.a)*.35], P_ = [st]; if (c === 'orc' || c === 'dem') for (const q of [2.25, 1.5, .75]) { const a = CAMP+(c === 'orc' ? q : -q); P_.push([FIRE[0]+Math.sin(a)*1.4, FIRE[1]+Math.cos(a)*1.4]); } P_.push(STAGE); return P_; },
  step(dt) { for (const c of CAST) { const m = this.m[c], b = HM[c].body, s = SEATS[c], go = this.sel === c, P_ = m.path || (m.path = this.path(c)); let len = 0; const seg = P_.slice(1).map((p, i) => { const l = hypot(p[0]-P_[i][0], p[1]-P_[i][1]); len += l; return l; });
      if (go && m.sit > 0) m.sit = Math.max(0, m.sit-dt*1.7); else if (!go && m.u <= 0 && m.sit < 1) m.sit = Math.min(1, m.sit+dt*1.5); const mv = m.sit <= .02 && (go ? m.u < len : m.u > 0); if (mv) m.u = clamp(m.u+(go ? 1 : -1)*dt*2.15, 0, len);
      let r = m.u, i = 0; while (i < seg.length-1 && r > seg[i]) r -= seg[i++]; const A = P_[i], B = P_[i+1], f = seg[i] ? r/seg[i] : 0; m.x = lerp(lerp(A[0], B[0], f), s.x, smooth(0, 1, m.sit)); m.z = lerp(lerp(A[1], B[1], f), s.z, smooth(0, 1, m.sit));
      let ta = s.a; if (mv) ta = Math.atan2(B[0]-A[0], B[1]-A[1])+(go ? 0 : Math.PI); else if (go && m.u > 0) ta = CAMP; m.a += angDiff(m.a, ta)*Math.min(1, dt*7); b.play(mv ? 'Walk' : 'Idle', mv ? .95 : 1, .25); const t0 = b.t; b.capeSit = smooth(0, 1, m.sit); b.update(dt); if (m.sit > 0) b.sit(SIT[c], smooth(0, 1, m.sit));
      if (mv && b.feet.Walk) { const F_ = b.feet.Walk, p = t0 % F_.d, q = b.t % F_.d; for (const [t, k] of F_.ev) if (q >= p ? t > p && t <= q : t > p || t <= q) { SND.sfx('stopa_'+(c === 'dem' ? 'pal' : c), .3); SND.sfx('grunt_'+L.floorAt(m.x, m.z), .22); } } }
    if (Math.random() < dt*4) FX.add({ x: FIRE[0]+rnd(-.35,.35), y: rnd(.4, .9), z: FIRE[1]+rnd(-.35,.35), vx: rnd(-.3,.3), vz: rnd(-.3,.3), vy: rnd(1.2, 2.8), c: [1.9,.42,.05], life: rnd(1.2, 2.6), s0: .028, s1: .01, a: 1 }); if (Math.random() < dt*3) FX.add({ x: FIRE[0], y: 1.5, z: FIRE[1], vx: rnd(-.12,.2), vz: rnd(-.12,.12), vy: rnd(.5, .8), c: [.09,.085,.08], life: 3.5, s0: .35, s1: 1.2, a: .16, add: 0, k: 3, rot: rnd(9) }); },
  view(dt) { const land = R.w > R.h, asp = R.w/R.h, on = !!this.sel; this.k += ((on ? 1 : 0)-this.k)*Math.min(1, dt*3.2); const k = smooth(0, 1, this.k), e = Math.min(1, dt*9), fov = .66; if (!this.drag && on && !calm) this.yaw += 0; this.y += angDiff(this.y, this.yaw)*e; this.p += (this.pit-this.p)*e; this.d += (this.dist-this.d)*e;
    const far = land ? clamp(12.5/asp*1.15, 8.2, 10.5) : clamp(5.15/(2*Math.tan(fov/2)*asp), 9, 18), sway = calm ? 0 : Math.sin(time*.14)*.12, yaw = lerp(CAMP+sway, this.y, k), pit = lerp(land ? .02 : -.02, this.p, k), z = clamp((this.d-1.5)/3, 0, 1), dist = lerp(far, this.d, k), hh = { orc: 1.15, elf: 1, pal: 1.17, dem: 1.2 }[this.last || 'orc'], cy = lerp(land ? 2.25 : 2.0, lerp(hh*1.7, hh, z)-(land ? 0 : .095*this.d), k), off = land ? lerp(-.205, -.13, k)*dist*Math.tan(fov/2)*2*asp*.9 : 0, rx = Math.cos(yaw), rz = -Math.sin(yaw); if (this.sel) this.last = this.sel;
    const c = [lerp(FIRE[0], STAGE[0], k), cy, lerp(FIRE[1], STAGE[1], k)]; foc[0] = c[0]; foc[1] = 0; foc[2] = c[2]; const t = [c[0]+rx*off, cy, c[2]+rz*off], cp = Math.cos(pit), eye = [t[0]+Math.sin(yaw)*cp*dist, Math.max(.22, cy+Math.sin(pit)*dist), t[2]+Math.cos(yaw)*cp*dist]; this.eye = eye; this.yw = yaw; R.camera(eye, t, fov); E.far = 17; },
  prop(m, c, i, x, y, z, rx, ry, rz) { const A = M4.eul(M4.id(), x, y, z, rx, ry, rz, 1); return M4.mul(m.pr[i], m.w, A); },
  draw(dyn) { addL(FIRE[0]-3, 9, FIRE[1]+5, 26, [1.5,1.72,2.15], 2.9*(1-this.k*.6)); for (const c of CAST) { const m = this.m[c], h = HEROES[c], b = HM[c].body; if (!m || m.x === undefined) continue; M4.eul(m.w, m.x, 0, m.z, 0, m.a, 0, h.sc);
      if (this.sel && c !== this.sel) { const ex = this.eye, tx = STAGE[0]-ex[0], tz = STAGE[1]-ex[2], q = clamp(((m.x-ex[0])*tx+(m.z-ex[2])*tz)/(tx*tx+tz*tz), 0, 1); if (this.k > .8 && q < .93 && hypot(ex[0]+tx*q-m.x, ex[2]+tz*q-m.z) < .85) continue; } // nie zasłaniamy wybranej postaci
      this.who(c, () => { if (m.sit < .35) { heroDyn(m.w, dyn, { rim: 1 }, null, m.gm); return; } dyn.push({ mesh: b.mesh, m: m.w, j: b.pal, rim: 1 }); const it = (i, s, M) => dyn.push({ mesh: itemMesh(s), m: M, rim: .8 }); const S = 1/h.sc, s = SEATS[c], base = m.sit; void base;
        // broń odłożona obok kłody; miecz wbity przed rycerzem
        const w0 = M4.eul(M4.id(), s.x, 0, s.z, 0, s.a, 0, h.sc), pl = (i, x, y, z, a, d, e) => M4.mul(m.pr[i], w0, M4.eul(M4.id(), x, y, z, a, d, e));
        if (c === 'orc') { it(0, START.axe, pl(0, 1.12, 1.36, .1, -.2, .9, .16)); it(1, START.off, pl(1, -1.12, .66, .42, -.38, .25, 0)); }
        else if (c === 'pal') { it(0, START.axe, pl(0, 0, 1.6, .8, .06, 0, Math.PI)); it(1, START.crest, pl(1, .98, .78, .3, -.36, -.3, 0)); }
        else if (c === 'dem') it(0, START.axe, pl(0, -.56, 1.86, .84, .04, .5, Math.PI));
        else dyn.push({ mesh: itemMesh(START.bow), m: pl(0, -.86, 1.26, .12, -.2, .5, .12), j: this.idp, rim: .8 }); }); } },
  idp: (() => { const p = new Float32Array(24*16); for (let i = 0; i < 24; i++) p[i*16] = p[i*16+5] = p[i*16+10] = p[i*16+15] = 1; return p; })() };

/* --- obracanie i przybliżanie palcami albo myszą --- */
{ const el = $('title'), pt = new Map(); let gap = 0; const zoom = k => LOB.dist = clamp(LOB.dist*k, 1.5, 8);
  el.addEventListener('pointerdown', e => { if (!LOB.sel || e.target.closest('button,a,.sheet')) return; pt.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (_) {} gap = 0; $('hint').classList.add('off'); });
  el.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX-p[0], dy = e.clientY-p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pt.size === 1) { LOB.yaw -= dx*.0095; LOB.pit = clamp(LOB.pit+dy*.005, -.12, 1.1); } else { const [a, b] = [...pt.values()], g = hypot(a[0]-b[0], a[1]-b[1]); if (gap && g > 8) zoom(gap/g); gap = g; } });
  const up = e => { pt.delete(e.pointerId); gap = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', e => { if (!LOB.sel) return; e.preventDefault(); zoom(Math.exp(e.deltaY*.0012)); }, { passive: false }); LOB.zoom = zoom; }
