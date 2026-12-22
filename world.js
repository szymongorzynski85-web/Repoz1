'use strict';
/* ===== Świat: motywy, generator podziemi, rekwizyty, modele wrogów ===== */
const C = 2; let GN = 60; // rozmiar pola, siatka (powierzchnia ma większą)
const THEMES = [
  { name: 'Krypta Popiołów', lore: 'Klan spłonął w jedną noc. Ślad zabójcy prowadzi pod ziemię.', st: [.3,.31,.35], wl: [.26,.27,.32], top: [.012,.013,.017], sky: [.075,.1,.16], gnd: [.02,.02,.03], sun: [.3,.42,.72], torch: [3.4,1.45,.42], fog: [.006,.008,.014], grade: [.82,.96,1.22], lava: [0,0,0], cloth: [.25,.02,.02],
    foes: ['skel','ghoul','skel','arch'], boss: 'ghoul', bname: 'Grzebacz, Pożeracz Mogił' },
  { name: 'Ossuarium Kultu', lore: 'Kości ułożono w ściany. Ktoś się tu jeszcze modli.', st: [.33,.32,.25], wl: [.33,.31,.23], top: [.014,.015,.01], sky: [.07,.11,.08], gnd: [.02,.03,.015], sun: [.34,.5,.34], torch: [1.0,2.9,.85], fog: [.006,.012,.007], grade: [.92,1.12,.86], lava: [0,0,0], cloth: [.05,.12,.05],
    foes: ['skel','cult','arch','ghoul','cult'], boss: 'cult', bname: 'Arcykapłan Mor’Dhul' },
  { name: 'Kuźnia Potępionych', lore: 'Pod ossuarium bije młot. Tu przekuwano dusze klanu.', st: [.2,.17,.165], wl: [.2,.16,.155], top: [.014,.008,.006], sky: [.15,.075,.05], gnd: [.07,.02,.008], sun: [.55,.3,.2], torch: [3.8,1.1,.22], fog: [.02,.006,.003], grade: [1.2,.92,.8], lava: [3.6,.75,.07], cloth: [.2,.05,.01],
    foes: ['brute','ghoul','cult','skel','brute'], boss: 'brute', bname: 'Hrozz, Kat Kuźni' },
  { name: 'Tron z Kości', lore: 'Król Kości nosi na szyi kły twoich braci. Odbierz je.', st: [.21,.18,.24], wl: [.2,.165,.24], top: [.011,.007,.014], sky: [.12,.075,.17], gnd: [.045,.012,.03], sun: [.5,.3,.7], torch: [3.3,.5,.6], fog: [.012,.004,.012], grade: [1.1,.88,1.1], lava: [1.3,.03,.05], cloth: [.3,.012,.03],
    foes: ['skel','brute','cult','arch','ghoul'], boss: 'king', bname: 'Vargoth, Król Kości' }
];

class Level {
  constructor(o) {
    GN = o ? 60 : 100; this.depth = o?.depth || 1; const depth = this.depth; this.loc = o?.loc || null; this.g = new Uint8Array(GN*GN); this.block = new Uint8Array(GN*GN); this.seen = new Uint8Array(GN*GN); this.cols = Array.from({ length: GN*GN }, () => null); this.torches = []; this.props = []; this.spawns = []; this.smoke = []; if (!o) { this.init(); return; } const th = this.th = o.th;
    const rooms = this.rooms = [], isKing = th.boss === 'king', want = isKing ? 10 : 10 + Math.min(3, depth); let tries = 0;
    const put = (w, h, x, y) => { for (const r of rooms) if (x < r.x+r.w+3 && x+w+3 > r.x && y < r.y+r.h+3 && y+h+3 > r.y) return null; const r = { x, y, w, h, cx: x+(w >> 1), cy: y+(h >> 1), type: 'n' }; rooms.push(r); return r; };
    put(isKing ? 15 : 12, isKing ? 15 : 11, irnd(4, GN-20), irnd(4, GN-20));
    while (rooms.length < want && tries++ < 900) { const w = irnd(5, 10), h = irnd(5, 10); put(w, h, irnd(3, GN-w-4), irnd(3, GN-h-4)); }
    const dig = (x, y) => { if (x > 1 && y > 1 && x < GN-2 && y < GN-2) this.g[y*GN+x] = 1; };
    for (const r of rooms) { const cut = Math.random() < .45 && r.w > 6 && r.h > 6 ? irnd(1, 2) : 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { if (th.cave && hypot((x+.5)/r.w*2-1, (y+.5)/r.h*2-1) > 1.02+rnd(.2)) continue; const a = Math.min(x, r.w-1-x), b = Math.min(y, r.h-1-y); if (a+b >= cut) dig(r.x+x, r.y+y); } }
    const conn = (a, b) => { let x = a.cx, y = a.cy; const h = Math.random() < .5; const go = (tx, ty) => { while (x !== tx || y !== ty) { dig(x, y); dig(x+1, y); dig(x, y+1); dig(x+1, y+1); if (x !== tx) x += Math.sign(tx-x); else y += Math.sign(ty-y); } }; if (h) { go(b.cx, y); go(b.cx, b.cy); } else { go(x, b.cy); go(b.cx, b.cy); } };
    const inn = [rooms[0]], out = rooms.slice(1); while (out.length) { let bd = 1e9, bi, bj; inn.forEach((a, i) => out.forEach((b, j) => { const d = Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy); if (d < bd) { bd = d; bi = i; bj = j; } })); conn(inn[bi], out[bj]); inn.push(out.splice(bj, 1)[0]); }
    for (let i = 0; i < 2; i++) conn(pick(rooms.slice(1)), pick(rooms.slice(1)));
    if (th.cave) for (const p of [.3, 0, 0]) { const old = this.g.slice(); for (let y = 2; y < GN-2; y++) for (let x = 2; x < GN-2; x++) { if (old[y*GN+x]) continue; let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += old[(y+j)*GN+x+i]; if (n >= 5 || (n > 1 && Math.random() < p)) dig(x, y); } }
    // start = najdalej od bossa
    const boss = rooms[0]; boss.type = 'boss'; const d = this.bfs(boss.cx, boss.cy); let far = rooms[1]; for (const r of rooms) if (d[r.cy*GN+r.cx] > d[far.cy*GN+far.cx]) far = r; far.type = 'start'; this.start = far; this.boss = boss;
    const rest = rooms.filter(r => r.type === 'n').sort(() => Math.random()-.5); if (rest[0]) rest[0].type = 'shrine'; if (rest[1]) rest[1].type = 'chest'; if (rest[2] && depth > 1) rest[2].type = 'chest';
    this.build(); const q = this.bfs(far.cx, far.cy); this.reach = q; let miss = 0; for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) if (this.walk(x, y) && q[y*GN+x] < 0) miss++; this.ok = q[boss.cy*GN+boss.cx] >= 0 && miss < 9;
  }
  floorAt() { return this.th.cave ? 'zwir' : 'kamien'; }
  at(x, y) { return x >= 0 && y >= 0 && x < GN && y < GN && this.g[y*GN+x] === 1; }
  open(x, y) { return this.walk(x, y) && (!this.reach || this.reach[y*GN+x] >= 0); }
  walk(x, y) { return this.at(x, y) && !this.block[y*GN+x]; }
  bfs(sx, sy, max = 1e9) { const d = new Int16Array(GN*GN).fill(-1), q = [sy*GN+sx]; d[q[0]] = 0; for (let h = 0; h < q.length; h++) { const c = q[h], v = d[c]; if (v >= max) break; for (const o of [1, -1, GN, -GN]) { const n = c+o; if (d[n] < 0 && this.g[n] === 1 && !this.block[n]) { d[n] = v+1; q.push(n); } } } return d; }
  los(ax, az, bx, bz) { const d = hypot(bx-ax, bz-az), n = Math.ceil(d/.5); for (let i = 1; i < n; i++) { const t = i/n; if (!this.walk(Math.floor(lerp(ax, bx, t)/C), Math.floor(lerp(az, bz, t)/C))) return false; } return true; }
  solid(x, z, r) { const i = Math.floor(z/C)*GN+Math.floor(x/C); const o = { x, z, r }; (this.cols[i] || (this.cols[i] = [])).push(o); this.block[i] = 1; return o; }
  unsolid(o) { const i = Math.floor(o.z/C)*GN+Math.floor(o.x/C), a = this.cols[i]; if (!a) return; a.splice(a.indexOf(o), 1); if (!a.length) { this.cols[i] = null; this.block[i] = 0; } }
  collide(p, r) { const cx = Math.floor(p.x/C), cy = Math.floor(p.z/C); for (let y = cy-1; y <= cy+1; y++) for (let x = cx-1; x <= cx+1; x++) {
      if (!this.at(x, y)) { const nx = clamp(p.x, x*C, x*C+C), nz = clamp(p.z, y*C, y*C+C), dx = p.x-nx, dz = p.z-nz, d = hypot(dx, dz); if (d < r) { if (d > .0001) { p.x = nx+dx/d*r; p.z = nz+dz/d*r; } else { const w = this.near(p.x, p.z); p.x += (w[0]-p.x)*.3; p.z += (w[1]-p.z)*.3; } } }
      else { const a = this.cols[y*GN+x]; if (a) for (const o of a) { const dx = p.x-o.x, dz = p.z-o.z, d = hypot(dx, dz), m = r+o.r; if (d < m && d > .0001) { p.x = o.x+dx/d*m; p.z = o.z+dz/d*m; } } } } }
  near(x, z) { let b = 1e9, o = [x, z]; const cx = Math.floor(x/C), cy = Math.floor(z/C); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (this.open(cx+i, cy+j)) { const X = (cx+i+.5)*C, Z = (cy+j+.5)*C, d = hypot(X-x, Z-z); if (d < b) { b = d; o = [X, Z]; } } return o; }
  freeCell(r, tries = 30) { while (tries--) { const x = irnd(r.x, r.x+r.w-1), y = irnd(r.y, r.y+r.h-1); if (this.open(x, y)) return [(x+.5)*C, (y+.5)*C]; } return this.near((r.cx+.5)*C, (r.cy+.5)*C); }

  build() {
    const th = this.th = { ...this.th }; th.wl = th.wl.map(v => v*.62); const CH = 10, NC = GN/CH, chunks = Array.from({ length: NC*NC }, () => new Geo()), G = (x, y) => chunks[clamp(Math.floor(y/CH), 0, NC-1)*NC+clamp(Math.floor(x/CH), 0, NC-1)];
    const at = (x, y) => this.at(x, y), H = new Float32Array(GN*GN), HI = 3.5, LO = .75;
    for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { if (at(x, y)) continue; let n = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (at(x+i, y+j)) n = true; if (!n) continue; const low = at(x-1, y) || at(x, y-1) || (at(x-1, y-1) && !at(x+1, y) && !at(x, y+1)); H[y*GN+x] = low ? LO : HI; }
    // posadzka i ściany
    for (let y = 1; y < GN-1; y++) for (let x = 1; x < GN-1; x++) { const g = G(x, y), X = x*C, Z = y*C; g.xf(0, 0, 0, 0, 0, 0, 1);
      if (at(x, y)) { if (th.cave) g.mat([.8,.8,.8], .92, 0, 0, 9); else g.mat(th.st.map(v => v*.5), .82, 0, 0, 1);
        const ao = (i, j) => { let s = 1; for (const [a, b] of [[0,0],[-1,0],[0,-1],[-1,-1]]) if (!at(x+i+a, y+j+b)) s -= .2; return Math.max(.4, s); };
        const v = [[0,1],[1,1],[1,0],[0,0]].map(([i, j]) => g.vert(X+i*C, 0, Z+j*C, 0, 1, 0, ao(i, j))); g.quad(...v); continue; }
      const h = H[y*GN+x]; if (!h) continue; const nb = (i, j) => at(x+i, y+j) ? 0 : (H[(y+j)*GN+x+i] || -1);
      const face = (i, j, p) => { const b = nb(i, j); if (b < 0 || b >= h) return; g.mat(th.wl, .85, 0, 0, th.cave ? 3 : 2); const q = [[p[0], b, .5], [p[1], b, .5], [p[1], h, 1], [p[0], h, 1]].map(([c, Y, s]) => g.vert(c[0], Y, c[1], i, 0, j, Y > 0 ? s : .5)); g.quad(...q);
        if (b === 0 && th.cave) { const sx = (p[0][0]+p[1][0])/2, sz = (p[0][1]+p[1][1])/2; for (let k = 0; k < (h > 2 ? 4 : 2); k++) { const u = rnd(-1, 1), q = h > 2 ? rnd(.9, 1.25) : rnd(.6, .85); g.mat(th.wl.map(v => v*rnd(.75, 1.1)), .88, 0, 0, 3).rock(sx-i*.4+(j ? u : 0), h > 2 ? [.3, 1.2, 2.2, 3.1][k] : .25, sz-j*.4+(i ? u : 0), i ? .75*q : q, q, j ? .75*q : q, 7); } g.xf(0, 0, 0, 0, 0, 0, 1); }
        else if (b === 0) { const mx = (p[0][0]+p[1][0])/2, mz = (p[0][1]+p[1][1])/2, W = i ? .28 : C, D = i ? C : .28; g.mat(th.wl, .8, 0, 0, 3); g.box(mx, 0, mz, W, .32, D, 0, 0, 0, .96); if (h > 2) { g.box(mx, h-.42, mz, W*1.25, .2, D); g.box(mx, h-.2, mz, W*1.8, .2, D);
            if ((x*3+y*5) % 4 === 0) { const w = i ? .5 : .62, d = i ? .62 : .5; g.box(mx, .3, mz, w, h-.7, d, 0, 0, 0, .9); g.box(mx, .3, mz, w*1.25, .3, d*1.25, 0, 0, 0, .85); g.box(mx, h-.75, mz, w*1.25, .3, d*1.25); } } g.xf(0, 0, 0, 0, 0, 0, 1); } };
      face(1, 0, [[X+C, Z+C], [X+C, Z]]); face(0, 1, [[X, Z+C], [X+C, Z+C]]); face(-1, 0, [[X, Z], [X, Z+C]]); face(0, -1, [[X+C, Z], [X, Z]]);
      if (h === LO) { g.mat(th.wl, .9, 0, 0, 3); g.quad(...[[0,1],[1,1],[1,0],[0,0]].map(([i, j]) => g.vert(X+i*C, h, Z+j*C, 0, 1, 0, .55))); if (Math.random() < .3) g.box(X+rnd(.4, 1.6), h, Z+rnd(.4, 1.6), rnd(.3, .7), rnd(.12, .3), rnd(.3, .6), rnd(3), 0, 0, .85); }
      else { g.mat(th.top, .95); g.quad(...[[0,1],[1,1],[1,0],[0,0]].map(([i, j]) => g.vert(X+i*C, h, Z+j*C, 0, 1, 0))); }
    }
    // pochodnie i sztandary na wysokich ścianach
    const far = (x, z, d) => this.torches.every(t => hypot(t.x-x, t.z-z) > d);
    for (let y = 1; y < GN-1; y++) for (let x = 1; x < GN-1; x++) if (H[y*GN+x] === HI) for (const [i, j] of [[1,0],[0,1]]) if (at(x+i, y+j)) { const tx = (x+.5+i*.5)*C, tz = (y+.5+j*.5)*C, g = G(x, y), ry = i ? Math.PI/2 : 0;
      if (far(tx, tz, 8.5)) this.torch(g, tx+i*.28, tz+j*.28, ry);
      else if (th.cave) continue; else if (th.cells && Math.random() < .2) { g.mat([.1,.095,.09], .5, .8); for (const s of [-.35, .35]) { const cx = tx+i*.3+(j ? s : 0), cz = tz+j*.3+(i ? s : 0); for (let k = 0; k < 7; k++) g.tor(cx, 2.5-k*.16, cz, .07, .02, 7, TAU, 0, k%2 ? Math.PI/2 : 0, 0, k%2 ? 0 : Math.PI/2); g.tor(cx, 1.36, cz, .12, .03, 9); } }
      else if (far(tx, tz, 2.6) && Math.random() < .13) { g.mat(th.cloth, .95, 0, 0, 4); g.box(tx+i*.32, .9, tz+j*.32, .9, 1.9, .05, ry, 0, 0, 1); g.box(tx+i*.32+(j ? -.22 : 0), .55, tz+j*.32+(i ? -.22 : 0), .45, .36, .05, ry); g.mat([.3,.2,.08], .4, .8); g.cyl(tx+i*.34-(j ? .6 : 0), 2.82, tz+j*.34-(i ? .6 : 0), .035, .035, 1.2, 6, i ? Math.PI/2 : 0, 0, j ? -Math.PI/2 : 0); }
      else if (th.boss === 'cult' && Math.random() < .3) { for (let k = 0; k < 6; k++) skull(g, tx+i*.2+(j ? (k%3-1)*.5 : 0), 1.1+(k > 2 ? .45 : 0), tz+j*.2+(i ? (k%3-1)*.5 : 0), .2, ry); } }
    // wyposażenie komnat
    for (const r of this.rooms) if (r.type === 'start') this.stairs(G); for (const r of this.rooms) this.furnish(r, G);
    // drobiazgi
    for (let k = 0; k < 260; k++) { const x = irnd(1, GN-2), y = irnd(1, GN-2); if (!at(x, y)) continue; const g = G(x, y), X = (x+rnd())*C, Z = (y+rnd())*C, t = Math.random(); if (t < .55) { g.mat(th.wl, .9, 0, 0, 3); for (let i = irnd(2, 5); i--;) g.box(X+rnd(-.5,.5), 0, Z+rnd(-.5,.5), rnd(.08,.3), rnd(.06,.2), rnd(.08,.28), rnd(3), 0, 0, .8); } else if (t < .85) { bones(g, X, Z); } else skull(g, X, .1, Z, .15, rnd(TAU)); }
    this.chunks = []; chunks.forEach((g, i) => { if (g.n) this.chunks.push({ m: g.build(), x: (i%NC+.5)*CH*C, z: (Math.floor(i/NC)+.5)*CH*C }); });
  }
  torch(g, x, z, ry) { g.mat([.09,.07,.06], .5, .8); const s = Math.sin(ry), c = Math.cos(ry); g.cyl(x-s*.1, 1.55, z-c*.1, .035, .06, .62, 6, .35*c, 0, -.35*s); g.tor(x+s*.1, 2.1, z+c*.1, .1, .03, 8); g.cyl(x+s*.09, 2.02, z+c*.09, .05, .12, .16, 7); g.mat([1,.4,.1], .9, 0, .6); g.sph(x+s*.1, 2.2, z+c*.1, .07, .1); this.torches.push({ x: x+s*.12, y: 2.32, z: z+c*.12, s: rnd(9), p: 1 }); }
  brazier(g, x, z) { g.mat([.1,.08,.07], .45, .8); for (let i = 0; i < 3; i++) { const a = i*TAU/3; g.box(x+Math.cos(a)*.3, 0, z+Math.sin(a)*.3, .07, .85, .07, -a, 0, .22); } g.cyl(x, .72, z, .2, .5, .34, 10); g.tor(x, 1.05, z, .5, .045, 12); g.mat([1,.32,.06], 1, 0, .55); g.sph(x, 1.04, z, .4, .1, .4, 8); this.torches.push({ x, y: 1.25, z, s: rnd(9), p: 1.35, big: 1 }); this.solid(x, z, .5); }
  pillar(g, x, z, brk) { const th = this.th; g.mat(th.wl, .8, 0, 0, 3); g.box(x, 0, z, 1.25, .35, 1.25, 0, 0, 0, .92); g.cyl(x, .35, z, .5, .44, .2, 10); const h = brk ? rnd(.7, 1.5) : 2.6; g.cyl(x, .5, z, .4, .36, h, 10, brk ? .04 : 0); if (!brk) { g.cyl(x, 3.05, z, .38, .55, .25, 10); g.box(x, 3.3, z, 1.15, .28, 1.15); } else for (let i = 0; i < 4; i++) g.box(x+rnd(-1,1), 0, z+rnd(-1,1), rnd(.25,.5), rnd(.2,.4), rnd(.25,.5), rnd(3), rnd(-.3,.3), 0, .85); this.solid(x, z, .62); }
  tomb(g, x, z, ry) { const th = this.th; g.mat(th.wl, .75, 0, 0, 3); g.box(x, 0, z, 1.3, .18, 2.3, ry); g.box(x, .18, z, 1.05, .62, 2.0, ry); g.mat(th.st, .7, 0, 0, 3); g.box(x, .8, z, 1.2, .16, 2.2, ry, 0, 0, .93); g.box(x, .96, z, .16, .06, 1.4, ry); const s = Math.sin(ry), c = Math.cos(ry); g.box(x+s*.35, .96, z+c*.35, .7, .06, .16, ry); this.solid(x-s*.55, z-c*.55, .62); this.solid(x+s*.55, z+c*.55, .62); }
  candles(g, x, z) { for (let i = irnd(3, 6); i--;) { const a = rnd(TAU), d = rnd(.08, .4), h = rnd(.08, .35), X = x+Math.cos(a)*d, Z = z+Math.sin(a)*d; g.mat([.55,.48,.34], .6); g.cyl(X, 0, Z, .05, .045, h, 6); g.mat([1,.6,.2], 1, 0, .9); g.sph(X, h+.05, Z, .018, .04, .018, 5); } this.torches.push({ x, y: .5, z, s: rnd(9), p: .32, cd: 1 }); }
  furnish(r, G) {
    const th = this.th, P = (x, y) => [(x+.5)*C, (y+.5)*C], ok = (x, y) => this.walk(x, y) && !(this.exit && hypot((x+.5)*C-this.exit.x, (y+.5)*C-this.exit.z) < 2.9) && !(Math.abs(x-r.cx) < 2 && Math.abs(y-r.cy) < 2), gg = (x, y) => G(x, y), dist = this;
    const big = r.w >= 7 && r.h >= 7;
    if (r.type === 'boss') { const m = r.w > 13 ? 3 : 2; for (const [x, y] of [[r.x+m, r.y+m], [r.x+r.w-1-m, r.y+m], [r.x+m, r.y+r.h-1-m], [r.x+r.w-1-m, r.y+r.h-1-m]]) this.pillar(gg(x, y), ...P(x, y)); for (const [x, y] of [[r.cx, r.y+1], [r.x+1, r.cy], [r.cx, r.y+r.h-2], [r.x+r.w-2, r.cy]]) if (Math.random() < .8 || r.w > 13) this.brazier(gg(x, y), ...P(x, y));
      if (th.boss === 'king') { const x = r.cx, y = r.y, [X, Z] = P(x, y), g = gg(x, y); g.mat([.42,.38,.3], .7, 0, 0, 3); g.box(X, 0, Z, 3, .3, 1.9); g.box(X, .3, Z-.1, 1.6, .8, 1.2); g.box(X, .3, Z-.7, 1.7, 3, .4, 0, 0, 0, .8); for (let i = -3; i <= 3; i++) g.cyl(X+i*.26, 2.9, Z-.7, .09, .01, 1.1-Math.abs(i)*.16, 6, 0, 0, -i*.12); for (const s of [-1, 1]) { g.box(X+s*.85, 1, Z, .22, .3, 1.2); skull(g, X+s*.85, 1.4, Z+.5, .22, 0); } this.solid(X, Z, .9); }
      this.portal = { x: (r.cx+.5)*C, z: (r.cy+.5)*C, on: false, t: 0 }; return; }
    if (r.type === 'start') { const [X, Z] = P(r.x+1, r.y+1); this.candles(gg(r.x+1, r.y+1), X-.4, Z-.4); this.npc = { x: X+1, z: Z+1.2 }; }
    if (r.type === 'shrine') { const [X, Z] = P(r.cx, r.cy), g = gg(r.cx, r.cy); g.mat(th.wl, .7, 0, 0, 3); g.cyl(X, 0, Z, 1.1, 1, .2, 8); g.cyl(X, .2, Z, .75, .7, .18, 8); g.box(X, .38, Z, .55, 1.5, .55, .4, 0, 0, .6); g.mat([.4,.36,.28], .6, 0, 0, 3); skull(g, X, 2.05, Z, .3, Math.PI/4); this.solid(X, Z, .8); this.shrine = { x: X, z: Z, kind: pick(['blood','bone','fury']), used: false }; this.candles(g, X+1.2, Z+.5); }
    if (r.type === 'chest') { const [X, Z] = P(r.cx, r.cy); this.props.push({ k: 'chest', x: X, z: Z, ry: Math.PI/4, hp: 1, s: this.solid(X, Z, .55) }); }
    if (big && r.type !== 'shrine') { const b = Math.random() < .35; for (const [x, y] of [[r.x+1, r.y+1], [r.x+r.w-2, r.y+1], [r.x+1, r.y+r.h-2], [r.x+r.w-2, r.y+r.h-2]]) if (ok(x, y) && Math.random() < .8 && !(r.type === 'start' && x === r.x+1 && y === r.y+1)) this.pillar(gg(x, y), ...P(x, y), b && Math.random() < .7); }
    if (th.cells && r.type !== 'start') for (let i = irnd(1, 3); i--;) { const x = irnd(r.x+1, r.x+r.w-2), y = irnd(r.y+1, r.y+r.h-2); if (ok(x, y) && ok(x+1, y) && ok(x, y+1) && ok(x-1, y) && ok(x, y-1)) this.cage(gg(x, y), ...P(x, y)); }
    const el = irnd(0, 3); for (let i = 0; i < el; i++) { const x = irnd(r.x+1, r.x+r.w-2), y = irnd(r.y+1, r.y+r.h-2); if (ok(x, y) && ok(x+1, y) && ok(x, y+1) && r.type !== 'start') this.tomb(gg(x, y), ...P(x, y), Math.random() < .5 ? 0 : Math.PI/2); }
    if (r.type !== 'start' && Math.random() < .4) { const [x, z] = this.freeCell(r); if (hypot(x-(r.cx+.5)*C, z-(r.cy+.5)*C) > 4) this.brazier(gg(Math.floor(x/C), Math.floor(z/C)), x, z); }
    if (Math.random() < .5) { const [x, z] = this.freeCell(r); this.candles(gg(Math.floor(x/C), Math.floor(z/C)), x, z); }
    for (let i = irnd(1, 4); i--;) { const [x, z] = this.freeCell(r); if (hypot(x-(r.cx+.5)*C, z-(r.cy+.5)*C) < 3) continue; const k = Math.random() < .5 ? 'urn' : 'barrel'; this.props.push({ k, x: x+rnd(-.4,.4), z: z+rnd(-.4,.4), ry: rnd(TAU), hp: 1 }); if (Math.random() < .5) this.props.push({ k: pick(['urn','barrel']), x: x+rnd(.7, .9)*pick([-1, 1]), z: z+rnd(-.6,.6), ry: rnd(TAU), hp: 1 }); }
    for (const p of this.props) if (!p.s && p.k !== 'chest') { const c = [Math.floor(p.x/C), Math.floor(p.z/C)]; if (!this.at(...c)) p.hp = 0; }
    this.props = this.props.filter(p => p.hp);
  }
  dispose() { for (const c of this.chunks) R.free(c.m); }
}
function skull(g, x, y, z, s, ry) { const c = g.col, S = Math.sin(ry), K = Math.cos(ry), f = (a, b, d) => [x+K*a+S*d, y+b, z-S*a+K*d]; g.mat([.5,.45,.33], .7, 0, 0, 4); g.sph(...f(0, 0, 0), s, s*.95, s*1.1, 8, 0, ry); g.box(...f(0, -s*1.15, s*.45), s*1.1, s*.6, s*.9, ry, 0, 0, 1.15); g.mat([.01,.008,.006], 1); for (const k of [-1, 1]) g.sph(...f(k*s*.4, -s*.05, s*.88), s*.25, s*.27, s*.2, 6, 0, ry); g.col = c; }
function bones(g, X, Z) { g.mat([.42,.38,.28], .75, 0, 0, 4); for (let i = irnd(2, 4); i--;) { const x = X+rnd(-.4,.4), z = Z+rnd(-.4,.4), a = rnd(TAU), l = rnd(.3, .55); g.cyl(x, .05, z, .03, .03, l, 5, Math.PI/2, a, 0); g.sph(x, .05, z, .05, .045, .05, 5); g.sph(x+Math.sin(a)*l, .05, z+Math.cos(a)*l, .05, .045, .05, 5); } }

/* ---------- modele wrogów: jeden szkielet 11 kości, różne ciała ---------- */
// 0 miednica 1 tors 2 głowa 3 ramię P 4 przedramię P 5 ramię L 6 przedramię L 7 udo P 8 łydka P 9 udo L 10 łydka L
const PAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const DIM = {
  skel: { hip: .98, sp: .55, sh: .3, ua: .36, th: .47, hw: .13, hd: .22, sc: 1 }, arch: { hip: .98, sp: .55, sh: .3, ua: .36, th: .47, hw: .13, hd: .22, sc: 1 },
  ghoul: { hip: .8, sp: .5, sh: .33, ua: .5, th: .4, hw: .16, hd: .1, sc: 1 }, cult: { hip: 1, sp: .5, sh: .28, ua: .36, th: .4, hw: .1, hd: .22, sc: 1.02 }, npc: { hip: .95, sp: .5, sh: .28, ua: .36, th: .4, hw: .1, hd: .2, sc: 1 },
  brute: { hip: 1.0, sp: .7, sh: .62, ua: .55, th: .46, hw: .28, hd: .3, sc: 1.12 }, king: { hip: 1.05, sp: .62, sh: .42, ua: .42, th: .5, hw: .16, hd: .28, sc: 1.95 }
};
const FOES = {};
function buildFoes() {
  const B = [.52,.47,.35], OLD = [.3,.26,.19], IR = [.16,.15,.15], RU = [.2,.11,.06];
  const leg = (g, d, r, ro) => { for (const b of [7, 9]) { g.b(b).cyl(0, -d.th, 0, r*.8, r, d.th, 6); g.sph(0, 0, 0, r*1.35, r*1.35, r*1.35, 6); g.b(b+1).cyl(0, -d.th, 0, r*.7, r*.9, d.th, 6); g.sph(0, 0, 0, r*1.4, r*1.3, r*1.4, 6); g.box(0, -d.th-.05, .07, r*2.4, .09, .27, 0, 0, 0, .8); } };
  const arm = (g, d, r) => { for (const b of [3, 5]) { g.b(b).cyl(0, -d.ua, 0, r*.8, r, d.ua, 6); g.sph(0, 0, 0, r*1.5, r*1.4, r*1.5, 6); g.b(b+1).cyl(0, -d.ua, 0, r*.7, r*.85, d.ua, 6); g.sph(0, 0, 0, r*1.25, r*1.25, r*1.25, 6); g.sph(0, -d.ua-.03, 0, r*1.4, r*1.6, r*1.2, 6); } };
  const head = (g, s, y, eye, bone = B) => { g.b(2).mat(bone, .65, 0, 0, 4); g.sph(0, y+.02, 0, s, s*1.02, s*1.12, 10); g.box(0, y-s*1.35, s*.42, s*1.15, s*.75, s*.95, 0, 0, 0, 1.2); g.box(0, y+s*.12, s*.85, s*1.5, s*.22, s*.4); for (const k of [-1, 1]) g.sph(k*s*.62, y-s*.35, s*.62, s*.26, s*.2, s*.4, 5); g.mat([.01,.008,.006], 1); for (const k of [-1, 1]) g.sph(k*s*.42, y-s*.02, s*.92, s*.27, s*.27, s*.2, 6); g.box(0, y-s*.5, s*1.05, s*.2, s*.25, s*.1); for (let i = -2; i <= 2; i++) g.box(i*s*.2, y-s*.95, s*.9, s*.04, s*.28, s*.05); g.mat(eye, 1, 0, .85); for (const k of [-1, 1]) g.sph(k*s*.42, y-s*.02, s*1.04, s*.12, s*.12, s*.08, 5); };
  const ribs = (g, d, w, dp, n) => { g.b(1).mat(B, .7, 0, 0, 4); g.cyl(0, -.05, -.05, .045, .05, d.sp+.1, 6); g.box(0, .16, dp*.86, .06, d.sp-.2, .04); for (let i = 0; i < n; i++) { const t = i/(n-1); g.tor(0, .14+t*(d.sp-.16), .0, w*(.72+.28*Math.sin((t*.8+.2)*Math.PI)), .021, 12, TAU, 0, .16, 0, 0, dp/w); } g.cyl(-d.sh, d.sp, 0, .035, .035, d.sh*2, 6, 0, 0, -Math.PI/2); };
  const sword = (g, d, L, w, c, em) => { g.b(4).mat([.07,.05,.04], .8); const y = -d.ua-.05; g.cyl(0, y, -.14, .025, .025, .3, 6, Math.PI/2); g.mat(RU, .5, .7); g.box(0, y-.03, .16, w*4.2, .06, .06); g.mat(c, .38, .75, em || 0); g.box(0, y, .17, w*1.5, L, .025, 0, Math.PI/2, 0, .7); g.box(0, y, .17+L*.98, w*1.05, w*1.8, .02, 0, Math.PI/2, 0, .05); };
  const mk = (k, f) => { const g = new Geo(), d = DIM[k]; f(g, d); FOES[k] = g.build(); };
  const skel = (g, d) => { g.mat(B, .7, 0, 0, 4); leg(g, d, .045); arm(g, d, .04); g.b(0).mat(B, .7, 0, 0, 4); g.box(0, -.08, 0, .3, .16, .18, 0, 0, 0, 1.15); ribs(g, d, .22, .15, 5); };
  mk('skel', (g, d) => { skel(g, d); head(g, .15, .1, [1,.25,.05]); g.b(2).mat(IR, .5, .75); g.cyl(0, .13, -.01, .185, .1, .16, 9); g.tor(0, .14, -.01, .18, .02, 10); g.cyl(0, .28, 0, .04, .0, .14, 5); g.b(1).mat(IR, .5, .75); g.sph(-d.sh, d.sp+.02, 0, .13, .09, .13, 8); g.b(0).mat([.12,.03,.025], .95, 0, 0, 4); g.box(0, -.5, .1, .2, .45, .02); g.box(0, -.45, -.1, .24, .4, .02); sword(g, d, .85, .055, [.32,.3,.28]); g.b(6).mat([.13,.08,.045], .85, 0, 0, 4); g.cyl(-.06, -d.ua, .02, .3, .3, .05, 12, 0, 0, Math.PI/2); g.mat(IR, .45, .8); g.tor(-.09, -d.ua, .02, .3, .028, 14, TAU, 0, 0, 0, Math.PI/2); g.sph(-.12, -d.ua, .02, .05, .09, .09, 7); });
  mk('arch', (g, d) => { skel(g, d); head(g, .145, .1, [.2,1,.35], OLD); g.b(2).mat([.06,.07,.05], .95, 0, 0, 4); g.sph(0, .13, -.05, .19, .19, .19, 9); g.cyl(0, .1, -.2, .13, 0, .3, 7, -1.9); g.b(1).mat([.06,.07,.05], .95, 0, 0, 4); g.box(0, -.35, -.17, .5, .9, .03, 0, 0, 0, .8); g.mat([.13,.07,.04], .85); g.cyl(.12, .1, -.22, .06, .07, .5, 7, 0, 0, .35); g.b(6).mat([.17,.09,.045], .7); g.tor(0, -d.ua, -.42, .72, .024, 12, 1.9, Math.PI/2-.95, 0, 0, Math.PI/2); g.mat([.5,.5,.45], .6); g.box(0, -d.ua-.58, -.02, .006, 1.16, .006); });
  mk('ghoul', (g, d) => { const S = [.3,.31,.27], D = [.17,.15,.14]; g.mat(S, .5, 0, 0, 4); leg(g, d, .075); arm(g, d, .065); g.b(0).sph(0, 0, 0, .19, .15, .15, 8); g.b(1).mat(S, .5, 0, 0, 4); g.sph(0, .2, 0, .2, .28, .17, 9); g.sph(0, .4, 0, .3, .2, .19, 9); g.mat(D, .6, 0, 0, 4); for (let i = 0; i < 6; i++) g.cyl(0, .02+i*.09, -.15-Math.sin(i*.6)*.05, .035, .004, .13, 5, -1.9); g.b(2).mat(S, .5, 0, 0, 4); g.sph(0, .06, .08, .14, .15, .18, 9); g.mat([.09,.02,.02], .4); g.box(0, -.09, .16, .17, .1, .14); g.mat(B, .5); for (let i = -2; i <= 2; i++) { g.cyl(i*.035, 0, .24, .012, 0, -.07, 4); g.cyl(i*.035, -.08, .23, .012, 0, .06, 4); } g.mat([1,.75,.1], 1, 0, .8); for (const k of [-1, 1]) g.sph(k*.06, .09, .235, .02, .016, .012, 5); g.mat(S, .5, 0, 0, 4); for (const k of [-1, 1]) g.cyl(k*.12, .1, .02, .045, 0, .22, 5, -.5, 0, -k*1.2); g.mat([.1,.08,.06], .4); for (const b of [4, 6]) { g.b(b); for (let i = -1; i <= 1; i++) g.cyl(i*.045, -d.ua-.08, .02, .02, 0, -.28, 5, -.25, 0, i*.12); } });
  const robe = (g, d, c1, c2, eye) => { g.b(0).mat(c1, .92, 0, 0, 4); g.cyl(0, -d.hip+.03, 0, .46, .2, d.hip+.05, 12, 0, 0, 0, .85); g.mat(c2, .9, 0, 0, 4); g.cyl(0, -d.hip+.03, 0, .475, .45, .1, 12, 0, 0, 0, .85); g.box(0, -d.hip+.1, .2, .17, d.hip-.1, .03, 0, -.2); g.b(1).mat(c1, .92, 0, 0, 4); g.cyl(0, -.05, 0, .21, .25, .45, 10, 0, 0, 0, .75); g.sph(0, .42, 0, .3, .16, .2, 9); g.mat(c2, .85, 0, 0, 4); g.cyl(0, .4, 0, .34, .17, .16, 10, 0, 0, 0, .8); for (const b of [3, 5]) { g.b(b).mat(c1, .92, 0, 0, 4); g.cyl(0, -d.ua, 0, .09, .11, d.ua, 7); g.b(b+1); g.cyl(0, -d.ua+.02, 0, .15, .085, d.ua, 8); g.mat([.35,.3,.24], .6, 0, 0, 4); g.sph(0, -d.ua-.05, 0, .055, .075, .05, 6); }
    g.b(2).mat(c1, .92, 0, 0, 4); g.sph(0, .1, -.03, .2, .22, .2, 10); g.cyl(0, .24, -.06, .13, .01, .26, 7, -.7); g.tor(0, .08, .12, .145, .045, 12, TAU, 0, Math.PI/2-.1); g.mat([.004,.003,.004], 1); g.sph(0, .08, .1, .13, .15, .08, 8); g.mat(eye, 1, 0, .9); for (const k of [-1, 1]) g.sph(k*.05, .1, .185, .018, .012, .01, 5); };
  mk('cult', (g, d) => { robe(g, d, [.12,.018,.022], [.32,.2,.06], [1,.3,.08]); g.b(4).mat([.1,.065,.04], .8); g.cyl(0, -d.ua-.95, 0, .026, .026, 1.95, 6); g.mat([.35,.24,.08], .4, .8); g.tor(0, -d.ua+1.12, 0, .13, .025, 10, TAU, 0, Math.PI/2); g.mat([1,.25,.06], .5, 0, .85); g.sph(0, -d.ua+1.12, 0, .075, .075, .075, 7); });
  mk('npc', (g, d) => { robe(g, d, [.075,.08,.1], [.16,.12,.07], [.4,.8,1]); g.b(6).mat([.1,.08,.05], .5, .7); g.tor(0, -d.ua-.12, 0, .05, .012, 7, TAU, 0, Math.PI/2); g.cyl(0, -d.ua-.24, 0, .1, .03, .07, 6); g.cyl(0, -d.ua-.48, 0, .1, .1, .04, 6); g.mat([1,.62,.2], 1, 0, .85); g.cyl(0, -d.ua-.44, 0, .07, .07, .2, 6); g.b(1).mat([.14,.09,.05], .9, 0, 0, 4); g.box(0, -.1, -.38, .6, .75, .36, 0, 0, 0, .8); g.cyl(-.36, .62, -.36, .1, .1, .72, 8, 0, 0, -Math.PI/2); });
  mk('brute', (g, d) => { const F = [.36,.2,.17], F2 = [.24,.1,.09]; g.mat(F, .5, 0, 0, 4); leg(g, d, .16); arm(g, d, .15); g.b(0).mat([.1,.055,.03], .85, 0, 0, 4); g.sph(0, 0, 0, .42, .26, .34, 10); g.box(0, -.6, .26, .5, .62, .05, 0, -.06); g.mat(IR, .45, .8); g.tor(0, .1, 0, .43, .055, 14, TAU, 0, 0, 0, 0, .85); skull(g, 0, .08, .42, .11, 0); g.b(1).mat(F, .48, 0, 0, 4); g.sph(0, .2, .06, .47, .42, .4, 12); g.sph(0, .52, 0, .58, .34, .36, 12); g.mat(F2, .4, 0, 0, 4); g.box(.05, .02, .43, .035, .5, .05, 0, -.1, .3); for (let i = 0; i < 5; i++) g.box(.13-i*.045, .1+i*.09, .455, .15, .02, .03, 0, 0, .35); g.mat(IR, .45, .8); g.sph(-d.sh, .68, 0, .27, .2, .27, 9); for (let i = 0; i < 3; i++) g.cyl(-d.sh-.05, .8, (i-1)*.13, .045, 0, .24, 5, (i-1)*.4, 0, .5); g.b(2).mat(F, .5, 0, 0, 4); g.sph(0, .06, .06, .2, .21, .22, 10); g.mat([.09,.06,.045], .8, 0, 0, 4); g.sph(0, .1, .07, .215, .2, .22, 10); g.mat([1,.3,.05], 1, 0, .85); for (const k of [-1, 1]) g.sph(k*.08, .1, .285, .025, .018, .015, 5); g.mat(OLD, .6, 0, 0, 4); for (const k of [-1, 1]) { g.cyl(k*.16, .2, .04, .065, .045, .22, 7, .2, 0, -k*1.0); g.cyl(k*.33, .32, .08, .045, 0, .28, 7, .3, 0, -k*.1); } g.b(4).mat([.1,.06,.04], .8); g.cyl(0, -d.ua-.08, -.3, .04, .04, .9, 6, Math.PI/2); g.mat([.28,.26,.25], .38, .8); g.box(0, -d.ua-.55, .82, .05, .72, .62, 0, 0, 0, 1.05); g.mat([.25,.02,.015], .3, .2); g.box(0, -d.ua-.57, .82, .042, .16, .63); });
  if (KRL) FOES.king = KRL.mesh;
  // rekwizyty
  const pr = (k, f) => { const g = new Geo(); f(g); FOES[k] = g.build(); };
  pr('barrel', g => { g.mat([.14,.08,.045], .85, 0, 0, 4); g.cyl(0, 0, 0, .3, .37, .42, 10); g.cyl(0, .42, 0, .37, .3, .42, 10); g.mat(IR, .5, .8); g.tor(0, .16, 0, .345, .022, 12); g.tor(0, .68, 0, .345, .022, 12); });
  pr('urn', g => { g.mat([.23,.15,.1], .6, 0, 0, 4); g.cyl(0, 0, 0, .16, .33, .32, 10); g.cyl(0, .32, 0, .33, .17, .28, 10); g.cyl(0, .6, 0, .14, .2, .12, 10); g.mat([.35,.2,.07], .4, .6); g.tor(0, .33, 0, .325, .025, 12); });
  const ch = (g, open) => { g.mat([.15,.08,.04], .8, 0, 0, 4); g.box(0, 0, 0, 1.05, .5, .68); g.mat([.42,.28,.09], .35, .85); for (const x of [-.46, 0, .46]) g.box(x, -.005, 0, .1, .52, .71); g.box(0, .42, 0, 1.08, .08, .71); if (!open) { g.mat([.15,.08,.04], .8, 0, 0, 4); g.cyl(-.52, .5, 0, .34, .34, 1.04, 12, 0, 0, -Math.PI/2); g.mat([.42,.28,.09], .35, .85); for (const x of [-.51, -.05, .41]) g.cyl(x, .5, 0, .36, .36, .1, 12, 0, 0, -Math.PI/2); g.box(0, .36, .35, .18, .24, .06); } else { g.mat([.15,.08,.04], .8, 0, 0, 4); g.box(0, .5, -.4, 1.05, .6, .16, 0, -.35); g.mat([1,.65,.15], .4, .5, .25); g.sph(0, .46, 0, .42, .1, .26, 9); } };
  pr('chest', g => ch(g, false)); pr('open', g => ch(g, true));
}
let GOB = null; // model goblina, wczytywany przy starcie
class GobRig { // goblin: animacje z modelu zamiast proceduralnych
  constructor(k, sc) { this.k = k; this.sc = sc*.6; this.b = GOB.copy(); this.j = this.b.pal; this.m = M4.id(); this.fly = null; this.hp = 0; }
  shatter(dx, dz, f) { this.push = [dx*f*1.5, dz*f*1.5]; }
  pose(e, dt) { const b = this.b;
    if (e.st === 'dead') { if (this.st !== 'dead') b.play('Death', 1.5, .1, false); if (this.push) { const q = Math.exp(-6*dt); e.x += this.push[0]*dt; e.z += this.push[1]*dt; this.push[0] *= q; this.push[1] *= q; L.collide(e, .3); } }
    else if (e.st === 'atk') { if (this.st !== 'atk' || this.at > e.at) { const big = this.k === 'gobw' || Math.random() < .3, h = big ? .8 : .317; b.clip = ''; b.play(big ? 'Heavy_Attack' : 'Light_Attack', h/(e.ad*e.ah), .09, false); } this.at = e.at; }
    else if (e.hit > 0 || e.stun > 0) { if (e.hit > this.hp || b.clip !== 'Hit') { if (e.hit > this.hp) b.clip = ''; b.play('Hit', e.stun > .4 ? .9 : 1.7, .06, false); } }
    else { const v = e.mv*e.sp, run = e.mv > .6; if (e.mv > .06) b.play(run ? 'Run' : 'Walk', clamp(v/((run ? 5 : 2.4)*this.sc/.62), .7, 1.9), .16); else b.play('Idle', 1, .22); }
    this.st = e.st; this.hp = e.hit; if (hypot(e.x-P.x, e.z-P.z) < 26) b.update(dt); M4.eul(this.m, e.x, 0, e.z, 0, e.a, 0, this.sc); }
}
class Rig { // proceduralne animowanie wrogów
  constructor(k, scale) { this.k = k; this.d = DIM[k]; this.sc = this.d.sc*scale; this.w = Array.from({ length: 11 }, M4.id); this.j = new Float32Array(24*16); this.m = M4.id(); this.t = M4.id(); this.r = new Float32Array(33); this.ph = rnd(9); this.fly = null; }
  shatter(dx, dz, f) { this.fly = this.w.map(() => ({ x: 0, y: 0, z: 0, vx: dx*rnd(.4, 1)*f+rnd(-2, 2), vy: rnd(1.5, 5), vz: dz*rnd(.4, 1)*f+rnd(-2, 2), a: 0, va: rnd(-9, 9) })); this.base = this.w.map(m => m.slice()); }
  pose(e, dt) {
    const k = this.k, d = this.d, r = this.r, S = Math.sin, t = e.t2; r.fill(0); const R3 = (b, x, y, z) => { r[b*3] = x; r[b*3+1] = y || 0; r[b*3+2] = z || 0; }; let bob = 0, lean = 0, ry = 0, drop = 0;
    if (this.fly) { this.fly.forEach((f, i) => { f.vy -= 14*dt; f.x += f.vx*dt; f.y += f.vy*dt; f.z += f.vz*dt; f.a += f.va*dt; const b = this.base[i]; if (b[13]*this.sc+f.y < .12 && f.vy < 0) { f.vy *= -.35; f.vx *= .6; f.vz *= .6; f.va *= .5; f.y = .12-b[13]*this.sc; } M4.eul(this.t, 0, 0, 0, f.a, f.a*.6, 0); const w = this.w[i]; M4.mul(w, b, this.t); const c = Math.cos(-e.a), s = S(-e.a); w[12] = b[12]+(f.x*c+f.z*s)/this.sc; w[13] = b[13]+f.y/this.sc; w[14] = b[14]+(-f.x*s+f.z*c)/this.sc; this.j.set(w, i*16); }); return this.mat(e); }
    const mv = e.mv || 0; this.ph += dt*(k === 'brute' || k === 'king' ? 6 : k === 'ghoul' ? 13 : 9)*(.3+mv*.7)*(mv > .05 ? 1 : 0); const p = this.ph, w = mv*(k === 'brute' ? .5 : .65), br = S(t*2.1+p*.1)*.04, float = k === 'cult' || k === 'npc';
    R3(7, -S(p)*w); R3(9, S(p)*w); R3(8, Math.max(0, S(p+1.9))*w*1.3+.06); R3(10, Math.max(0, S(p+1.9+Math.PI))*w*1.3+.06); bob = Math.abs(S(p))*.05*mv; if (float) bob = S(t*1.8)*.05+.05;
    if (k === 'ghoul') { lean = .62; R3(1, .25+br, 0, S(p)*.08*mv); R3(2, -.75, S(t*1.3)*.2); R3(3, -.9+S(p)*w, 0, -.18); R3(4, -.5); R3(5, -.9-S(p)*w, 0, .18); R3(6, -.5); r[21] -= .55; r[27] -= .55; r[24] += .9; r[30] += .9; drop = .1; }
    else if (float) { R3(1, .06+br); R3(2, .05, S(t*.8)*.12); R3(3, -.55, 0, -.2); R3(4, -.75); r[11] = 0; R3(5, -.2+S(t)*.06, 0, .15); R3(6, k === 'npc' ? -1.1 : -.5); lean = mv*.18; }
    else { const h = k === 'brute' ? .12 : .05; R3(1, h+br, S(p)*.14*mv); R3(2, -.05, S(t*.9)*.15*(1-mv)); R3(3, S(p)*w*.7-.1, 0, k === 'brute' ? -.35 : -.14); R3(4, -.45); R3(5, k === 'arch' ? -.7 : -S(p)*w*.7-.35, 0, k === 'brute' ? .35 : .14); R3(6, k === 'skel' ? -.95 : -.5); }
    if (e.st === 'atk') { const q = e.at/e.ad, h = e.ah, u = q < h ? smooth(0, h, q) : 0, s = q >= h ? 1-smooth(h, h+.1, q) : 1, z = q >= h ? 1-smooth(h+.25, 1, q) : 1;
      if (e.anim === 'cast') { const a = q < h ? u : z; r[9] = lerp(r[9], -2.6, a); r[12] = lerp(r[12], -.2, a); r[15] = lerp(r[15], -2.1, a); r[17] = lerp(r[17], .5, a); r[3] = lerp(r[3], q < h ? -.25 : .3, a); }
      else if (e.anim === 'bow') { const a = q < h ? u : z; r[15] = lerp(r[15], -1.55, a); r[18] = lerp(r[18], 0, a); r[9] = lerp(r[9], -1.45, a); r[10] = lerp(r[10], -.5, a); r[12] = lerp(r[12], q < h ? -1.4*u : -.6, a); r[4] = -.4*a; }
      else if (e.anim === 'claw') { const a = q < h ? -2.6*u : lerp(-.2, -2.6, s); r[9] = a; r[15] = a+.2; lean += q < h ? -.4*u : .35*z; }
      else if (e.anim === 'sweep') { const y = q < h ? 1.2*u : lerp(-1.3, 1.2, s)*z; r[4] = -y; r[9] = -1.5; r[11] = -.3; r[12] = -.15; }
      else { const a = q < h ? lerp(-.2, -2.9, u) : lerp(-.55, -2.9, s); r[9] = a; r[12] = q < h ? -.7*u : -.15; r[4] = q < h ? .35*u : -.35*z; r[3] += q < h ? -.2*u : .45*z; if (k === 'brute' || k === 'king') { r[15] = a; r[17] = -.25; r[18] = -.4; } } }
    if (e.stun > 0 || e.hit > 0) { const a = Math.max(e.hit > 0 ? e.hit*4 : 0, e.stun > 0 ? .5 : 0); r[3] -= .45*a; r[6] -= .3*a; r[5] += S(t*30)*.06*a; }
    if (e.st === 'dead') { const q = smooth(0, .55, e.dt); lean = lerp(lean, -1.5, q*q); drop = q*(d.hip-.18); r[9] = lerp(r[9], -2.4, q); r[15] = lerp(r[15], -2.7, q); r[21] = lerp(r[21], -.3, q); r[27] = lerp(r[27], .1, q); ry = q*e.side*.4; }
    if (e.rise > 0) { drop = e.rise*1.6; }
    const L = [[0, d.hip+bob-drop, 0], [0, .06, 0], [0, d.sp+.1, k === 'ghoul' ? .12 : 0], [-d.sh, d.sp, 0], [0, -d.ua, 0], [d.sh, d.sp, 0], [0, -d.ua, 0], [-d.hw, 0, 0], [0, -d.th, 0], [d.hw, 0, 0], [0, -d.th, 0]];
    r[0] += lean; r[1] += ry; if (!float) { r[21] -= lean*(e.st === 'dead' ? 0 : 1); r[27] -= lean*(e.st === 'dead' ? 0 : 1); }
    for (let i = 0; i < 11; i++) { M4.eul(this.t, L[i][0], L[i][1], L[i][2], r[i*3], r[i*3+1], r[i*3+2]); if (PAR[i] < 0) this.w[i].set(this.t); else M4.mul(this.w[i], this.w[PAR[i]], this.t); this.j.set(this.w[i], i*16); }
    this.mat(e);
  }
  mat(e) { M4.eul(this.m, e.x, 0, e.z, 0, e.a, 0, this.sc); }
}
