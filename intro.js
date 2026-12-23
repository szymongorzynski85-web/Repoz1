'use strict';
/* ===== Intro: krótki film grany na żywo w świecie gry ===== */
const FILM = { t: 0, i: -1, on: false, end: null, act: [], ev: [], tor: [], king: null, eye: [0,3,0], key: null,
  start(end) { SND.start(); this.end = end; this.on = true; mode = 'film'; this.i = -1; this.t = 0; fade = fadeTo = 0; FX.clear(); foes = []; shots = []; zones = []; drops = []; vfx = []; hoverE = null; show(null); $('film').hidden = false; $('film').classList.remove('logo_'); $('fCap').classList.remove('on'); for (const c of CAST) { HM[c].body.gpu(true); HM[c].body.capeSit = 0; } this.wait = 2; },
  // podziemie z tronem budujemy raz, przy czarnym ekranie
  hall() { const o = floorOf({ d: 'loch', f: 3 }); for (let i = 0; i < 12; i++) { const l = new Level(o); if (l.ok) return l; l.dispose(); } return new Level(o); },
  world(l) { L = l; GN = l === SURF ? 100 : 60; },
  next() { this.clean(); this.i++; const s = SHOTS[this.i]; if (!s) return this.stop(); this.t = 0; this.world(s.hall ? this.king : SURF); s.init?.(this); this.ev = (s.ev || []).slice().sort((a, b) => a[0]-b[0]); this.caps = (s.cap || []).slice(); $('fCap').classList.remove('on'); },
  clean() { FX.clear(); foes = []; this.act = []; if (this.tor.length) { SURF.torches = SURF.torches.filter(t => !this.tor.includes(t)); this.tor = []; } this.bolt = null; this.camp = false; },
  stop() { if (!this.on) return; this.on = false; this.clean(); this.world(SURF); if (this.king) { this.king.dispose(); this.king = null; } $('film').hidden = true; try { localStorage.setItem('siepacz_intro', 1); } catch (e) {} mode = 'title'; SND.battle(false); SND.scene('las'); fade = 0; fadeTo = 1; LOB.reset(); LOB.y = LOB.yaw = CAMP; const f = this.end; this.end = null; f?.(); },
  flame(x, z, p = 1.5, y = .45) { const t = { x, y, z, s: rnd(9), p, big: 1, camp: 1, c: [3.6,1.05,.22] }; SURF.torches.push(t); this.tor.push(t); },
  hero(c, x, z, a, clip = 'Idle', o = {}) { const h = { c, x, z, a, clip, sp: 0, rate: 1, gm: [M4.id(), M4.id(), M4.id()], w: M4.id(), ...o }, b = HM[c].body; b.capeSit = 0; b.guard = 0; b.clip = ''; b.play(clip, h.rate, .001, !/Att/.test(clip)); b.t = o.t0 || 0; b.update(0); this.act.push(h); return h; },
  foe(k, x, z, a, sc, o = {}) { const b = ED[k], e = { k, b, x, z, a, sc, rig: b.wolf ? new WolfRig(k, sc) : k === 'king' ? new KingRig(k, sc) : new Rig(k, sc), st: 'idle', mv: 0, sp: b.sp, t2: rnd(9), hit: 0, stun: 0, fl: 0, dt: 0, at: 0, ad: 1, ah: .5, rise: 0, side: 1, hp: 1, max: 1, r: b.r, ...o }; foes.push(e); return e; },
  step(dt) { if (this.wait) { if (!--this.wait) { this.king ||= this.hall(); this.world(SURF); this.next(); } return; } const s = SHOTS[this.i]; if (!s) return; this.t += dt; const t = this.t;
    while (this.ev.length && this.ev[0][0] <= t) this.ev.shift()[1](this); if (this.caps.length && this.caps[0][0] <= t) { const [, txt] = this.caps.shift(), e = $('fCap'); e.classList.toggle('on', !!txt); if (txt) e.textContent = txt; }
    if (this.camp) LOB.step(dt); for (const h of this.act) { const b = HM[h.c].body, t0 = b.t; h.x += Math.sin(h.a)*h.sp*dt; h.z += Math.cos(h.a)*h.sp*dt; b.update(dt); const f = h.sp && b.feet[h.clip]; if (f) { const p = t0 % f.d, q = b.t % f.d; for (const [u] of f.ev) if (q >= p ? u > p && u <= q : u > p || u <= q) { SND.sfx('stopa_'+(h.c === 'dem' ? 'pal' : h.c), .55); SND.sfx('grunt_ziemia', .4); } } }
    for (const e of foes) { e.t2 += dt; e.fl = Math.max(0, e.fl-dt*7); if (e.st === 'dead') e.dt += dt; if (e.st === 'atk') e.at += dt; if (e.st !== 'dead') { e.x += Math.sin(e.a)*(e.v || 0)*dt; e.z += Math.cos(e.a)*(e.v || 0)*dt; } e.rig.pose(e, dt); }
    s.step?.(this, dt, t); const a = s.in ?? .45, b = s.out ?? .4; fade = fadeTo = Math.min(clamp(t/a, 0, 1), clamp((s.d-t)/b, 0, 1)); if (t >= s.d) this.next(); },
  view() { const s = SHOTS[this.i], asp = R.w/R.h; if (!s) { R.camera([foc[0], 3, foc[2]+5], [foc[0], 1, foc[2]], .66); return; } const u = clamp(this.t/s.d, 0, 1), c = s.cam(u, this.t, this), e = c[0], g = c[1], k = asp < 1 ? s.far || 1.25 : 1, w = calm ? 0 : .012, q = time, eye = [0, 1, 2].map(i => g[i]+(e[i]-g[i])*k); eye[0] += Math.sin(q*.9)*w*2; eye[1] = Math.max(.25, eye[1]+Math.sin(q*1.3)*w*1.6); foc[0] = g[0]; foc[1] = 0; foc[2] = g[2]; if (P) { P.x = g[0]; P.z = g[2]; } const sh = calm ? 0 : shake*shake*.4; shake = Math.max(0, shake-.035); this.eye = eye; R.camera(eye, [g[0]+Math.sin(q*61)*sh, g[1]+Math.sin(q*73)*sh, g[2]], c[2] || .62); E.far = 17; this.key = s.key?.(this) || [e[0], 3, e[2], 9, 1.6, 1.35, 1.15]; },
  draw(dyn, vf) { if (this.camp) LOB.draw(dyn); for (const h of this.act) { M4.eul(h.w, h.x, 0, h.z, 0, h.a, 0, HEROES[h.c].sc); LOB.who(h.c, () => heroDyn(h.w, dyn, { rim: 1 }, null, h.gm)); }
    const b = this.bolt; if (b) { R.spr(b.x, b.y, b.z, .32, .32, 0, 0, .3, 1.7, 2, .8, 0, 1); addL(b.x, b.y, b.z, 6, [.3,1.7,2], 1.4); } }
};
const mixV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), ez = u => u*u*(3-2*u);
const SHOTS = [
  // 1. noc nad lasem, w dole płonie wioska
  { d: 8, in: 1.8, far: 1.05, cap: [[1.4, 'Klan spłonął w jedną noc.'], [6.6, '']],
    init(f) { SND.scene('las'); for (const [x, z, p, y] of [[79, 76.5, 2.6, 1.2], [91, 76, 2.2, 1.6], [98.5, 79.5, 2.4, .5], [82, 97, 2, .6], [76, 88, 1.8, .5], [95, 91, 1.4, .4]]) f.flame(x, z, p, y); },
    ev: [[.3, () => SND.sfx('wilk_wycie', .8)], [3.6, () => SND.sfx('wilk_wycie', .45, 0, .9)], [5, () => SND.play('fire')]],
    step(f, dt) { for (const [x, z] of [[79,76.5],[91,76],[98.5,79.5],[82,97]]) if (Math.random() < dt*7) FX.add({ x: x+rnd(-1.2,1.2), y: rnd(2, 4), z: z+rnd(-1.2,1.2), vx: rnd(.2,.7), vz: rnd(-.2,.3), vy: rnd(.9, 1.8), c: [.06,.05,.05], life: 4, s0: .8, s1: 3, a: .5, add: 0, k: 3, rot: rnd(9) }); },
    cam: u => [mixV([112, 15, 116], [97, 5.2, 100], ez(u)), mixV([92, 3, 92], [87, 1.6, 84], ez(u)), .66] },
  // 2. Siepacz
  { d: 3.6, cap: [[.4, 'Siepacz wyniósł z ognia tylko topór.']],
    init(f) { for (const [x, z, p, y] of [[84, 77, 2.4, .6], [97, 80, 2.2, .5], [88.5, 78, 1.8, .4], [95.5, 90.5, 1.2, .35]]) f.flame(x, z, p, y); f.hero('orc', 90.6, 81.2, .06, 'Walk', { sp: 1.25 }); },
    cam: (u, t, f) => { const h = f.act[0]; return [[h.x+1.1-u*.6, .5+u*.25, h.z+5.4-u*.6], [h.x, 1.3, h.z], .62]; } },
  { d: 3.6, cap: [[3, '']],
    init(f) { for (const [x, z, p, y] of [[85, 78, 2.4, .6], [96, 80, 2.2, .5], [89.6, 79, 1.8, .4]]) f.flame(x, z, p, y); f.hero('orc', 90.6, 84.6, .12, 'Walk', { sp: .9, rate: .8 }); },
    cam: (u, t, f) => { const h = f.act[0]; return [[h.x-1.5+u*.8, 1.85, h.z+2.9], [h.x+.02, 1.83, h.z], .56]; } },
  // 3. Łuczniczka
  { d: 3.1, cap: [[.3, 'Łuczniczce zabrano las. Został jej łuk.']],
    init(f) { f.hero('elf', 138, 101, Math.PI, 'Heavy_Attack', { rate: .3 }); HM.elf.body.sp = .3; }, ev: [[.4, () => SND.sfx('wilk', .6)], [.5, () => SND.wav('elf_Heavy_Attack', .6, .5)]], key: () => [135.5, 2.6, 100.5, 8, 1.3, 1.55, 1.9],
    cam: u => [mixV([134.6, 1.5, 98.0], [135.3, 1.5, 98.8], u), [138, 1.42, 100.5], .52] },
  { d: 4, cap: [[2.9, '']],
    init(f) { const h = f.hero('elf', 138, 101, Math.PI, 'Heavy_Attack', { t0: .56 }); HM.elf.body.sp = .55; f.w = f.foe('wilk', 138.1, 89.6, 0, 1.15, { mv: 1, v: 6 }); f.foe('wilk', 136.2, 88.2, .1, 1, { mv: 1, v: 5.2 }); f.foe('wilk', 140, 87.6, -.1, 1, { mv: 1, v: 5 }); void h; },
    ev: [[.05, () => SND.sfx('wilk', .8)], [.86, f => { f.bolt = { x: 138.13, y: 1.57, z: 100.2 }; SND.play('arrow'); FX.light(138, 1.5, 100, 6, [.4,2,2.4], .25); }], [2.5, () => SND.sfx('wilk', .6, 0, .9)]],
    step(f, dt) { const b = f.bolt, w = f.w; if (!b || w.st === 'dead') return; const k = 21*dt; b.z -= k; b.y = lerp(b.y, .8, dt*2.4); FX.add({ x: b.x, y: b.y, z: b.z, vx: rnd(-.3,.3), vy: rnd(-.2,.4), vz: 0, c: [.3,1.6,1.9], life: .4, s0: .12, a: .9 }); if (b.z <= w.z+.7) { f.bolt = null; w.st = 'dead'; w.fl = .4; w.rig.shatter(0, -1, 4); SND.sfx('strzala', 1); SND.sfx('wilk_smierc', .8); FX.blood(w.x, .9, w.z, 26, BLOOD.wilk); FX.light(w.x, 1, w.z, 8, [.6,2.6,3], .35); shake = .35; for (const e of foes) if (e !== w) { e.v = .001; e.mv = 0; } } },
    key: () => [139.6, 2.8, 101.8, 9, 1.3, 1.5, 1.8], cam: u => { const o = R.w < R.h ? .32 : 0; return [mixV([139.15-o, 1.8, 103.5], [138.95-o, 1.7, 102.9], u), [138-o*.2, 1.05, 96], .58]; } },
  // 4. Paladyn
  { d: 6.4, cap: [[.4, 'Paladyn złożył przysięgę nad grobami braci.'], [5.6, '']],
    init(f) { f.hero('pal', 29, 90.4, .1, 'Idle'); },
    ev: [[2.2, f => { const b = HM.pal.body; f.act[0].clip = 'Heavy_Attack'; b.play('Heavy_Attack', .75, .2, false); SND.sfx('zamach_miecz', .8, .42, .8); }],
      [2.95, () => { const x = 29.1, z = 91.9; shake = .8; SND.play('holy'); SND.play('boom'); FX.light(x, 2.4, z, 15, [4.6,3.6,1.9], 2.4); FX.decal(x, z, 3.4, [.9,.65,.25], .7, 8, 5, 1); ringFx(x, z, 6, [1,.75,.3]); for (let i = 0; i < 70; i++) { const a = rnd(TAU), r = Math.sqrt(rnd())*2.6; FX.add({ x: x+Math.cos(a)*r, y: rnd(.1, 2), z: z+Math.sin(a)*r, vy: rnd(1.5, 7), c: [1.4,1.05,.5], life: rnd(.8, 2.4), s0: rnd(.05, .13), st: rnd(4, 9), a: .6 }); } }]],
    step(f, dt, t) { if (t > 3 && Math.random() < dt*30) { const a = rnd(TAU), r = Math.sqrt(rnd())*3; FX.add({ x: 29.1+Math.cos(a)*r, y: .1, z: 91.9+Math.sin(a)*r, vy: rnd(.6, 2), c: [1.3,1,.45], life: rnd(1, 2), s0: .05, st: 2.5, a: .7 }); } },
    cam: u => [mixV([31.6, .6, 96.8], [30.6, 1.3, 96.2], ez(u)), mixV([29, 1.5, 90.4], [29.05, 1.35, 90.9], u), .62] },
  // 5. Demoniczny Rycerz
  { d: 4, cap: [[.5, 'Demoniczny Rycerz oddał duszę smokowi.']],
    init(f) { SND.battle(true); for (let i = -3; i <= 3; i++) f.flame(147.2+i*1.15, 147.4-i*1.15, 2.1+rnd(.5), .4); f.hero('dem', 145.4, 145.6, Math.PI/4, 'Walk', { sp: 1.35 }); }, ev: [[.2, () => SND.play('fire')], [1.6, () => SND.play('fire')]],
    step(f, dt) { if (Math.random() < dt*26) FX.add({ x: 147.5+rnd(-3,3), y: rnd(.2, 1.5), z: 147.5+rnd(-3,3), vx: rnd(-.4,.4), vz: rnd(-.4,.4), vy: rnd(1.2, 3), c: [2.2,.5,.06], life: rnd(1, 2.2), s0: .035, s1: .01, a: 1 }); },
    key: f => [f.act[0].x+2.5, 2.4, f.act[0].z+1, 7, 1.5, .8, .5], cam: (u, t, f) => { const h = f.act[0]; return [[153.1-u*.4, .7+u*.2, 152.1-u*.4], [h.x, 1.15, h.z], .56]; } },
  { d: 3.2, cap: [[2.7, '']],
    init(f) { for (let i = -2; i <= 2; i++) f.flame(147.2+i*1.2, 147.4-i*1.2, 2.2, .4); f.hero('dem', 149.8, 150, Math.PI/4+.1, 'Idle'); }, ev: [[.6, () => SND.play('roar')]],
    step(f, dt) { if (Math.random() < dt*20) FX.add({ x: 149.8+rnd(-1.6,1.6), y: rnd(.1, 1), z: 150+rnd(-1.6,1.6), vy: rnd(1.2, 2.6), c: [2.2,.45,.06], life: rnd(1, 2), s0: .03, s1: .01, a: 1 }); },
    key: () => [151.4, 2.2, 152.4, 6, 1.7, .7, .45], cam: u => [mixV([151.9, 1.45, 151.1], [151.35, 1.95, 151.35], ez(u)), mixV([149.8, 1.5, 150], [149.85, 1.78, 150.05], ez(u)), .5] },
  // 6. Król Kości
  { d: 4.6, hall: 1, in: .8, out: .01, cap: [[.6, 'A pod zamkiem przebudził się Król Kości.']],
    init(f) { SND.battle(false); SND.scene('lochy'); const r = L.boss, x = f.kx = (r.cx+.5)*C, z = f.kz = (r.y+.5)*C; f.k = f.foe('king', x, z+2.4, 0, 1, { rise: 1 }); for (const [a, b] of [[-3.4, 3.6], [3.4, 3.6], [-4.6, 5.8], [4.6, 5.8]]) f.foe('skel', x+a, z+b, a < 0 ? .5 : -.5, 1, { rise: 1 }); },
    ev: [[.4, () => { shake = .5; SND.play('boom'); }], [2.6, () => SND.play('portal')]],
    step(f, dt, t) { for (const e of foes) { const r0 = e.rise; e.rise = clamp(1-(t-(e === f.k ? .3 : 1.5))/(e === f.k ? 2.3 : 1.7), 0, 1); if (r0 > 0 && Math.random() < dt*22) dust(e.x+rnd(-.8,.8), e.z+rnd(-.4,.8), 2); } },
    key: f => [f.kx-3.2, 5.2, f.kz+7, 12, 1.5, 1.25, 1.15], cam: (u, t, f) => [mixV([f.kx+3, .9, f.kz+13.4], [f.kx+1.4, 1.1, f.kz+11.2], ez(u)), [f.kx, 2.15+u*.15, f.kz+2.4], .62] },
  { d: 4, hall: 1, in: .01, cap: [[0, 'A pod zamkiem przebudził się Król Kości.'], [3.3, '']],
    init(f) { f.k = f.foe('king', f.kx, f.kz+2.4, 0, 1); },
    ev: [[.7, f => { const e = f.k; e.st = 'atk'; e.anim = 'cast'; e.at = 0; e.ad = 3.6; e.ah = .42; SND.play('roar'); SND.play('boss'); }], [2.1, f => { const e = f.k; shake = .9; SND.play('boom'); ringFx(e.x, e.z, 8, [.3,2.2,2]); FX.light(e.x+1, 4, e.z+2, 13, [.6,3.4,3], 1.6); }]],
    key: f => [f.kx-2.6, 5.4, f.kz+6, 11, 1.5, 1.2, 1.1], cam: (u, t, f) => { const p = R.w < R.h; return [mixV([f.kx+.5, 2.7, f.kz+(p ? 6.4 : 6.6)], [f.kx+.9, 2.5, f.kz+(p ? 7.8 : 7.6)], ez(u)), [f.kx+.35, mixV([3.15], [3.5], ez(u))[0], f.kz+2.6], .56]; } },
  // 7. ruiny, ognisko, tytuł
  { d: 6.6, in: 1, far: 1.6, cap: [[.9, 'Czworo ocalałych spotkało się przy jednym ogniu.'], [5.6, '']],
    init(f) { SND.scene('las'); LOB.reset(); LOB.eye = [FIRE[0]+9, 3, FIRE[1]+9]; LOB.k = 0; f.camp = true; },
    cam: u => { const a = CAMP+.75-u*.62, r = lerp(9.5, 8.2, ez(u)); return [[FIRE[0]+Math.sin(a)*r, lerp(2.7, 1.6, ez(u)), FIRE[1]+Math.cos(a)*r], [FIRE[0]-.3, lerp(1.9, 1.35, u), FIRE[1]-.3], .6]; } },
  { d: 6.4, in: .01, out: 1.3, far: 1.6,
    init(f) { f.camp = true; }, ev: [[1, () => { $('film').classList.add('logo_'); SND.play('legend'); }]],
    cam: u => { const a = CAMP+.13-u*.13, r = lerp(8.2, R.w < R.h ? 7.8 : 7, ez(u)); return [[FIRE[0]+Math.sin(a)*r, lerp(1.6, 1.3, ez(u)), FIRE[1]+Math.cos(a)*r], [FIRE[0]-.3, lerp(1.35, R.w < R.h ? 2.6 : 2, ez(u)), FIRE[1]-.3], .6]; } }
];
