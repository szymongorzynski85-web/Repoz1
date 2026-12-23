'use strict';
/* ===== Bohaterowie: ork Siepacz (topór), elfka Łuczniczka (łuk), Paladyn (miecz) i Demoniczny Rycerz (miecz bez tarczy) ===== */
const HEROES = {
  orc: { n: 'Siepacz', sub: 'Ork z toporem i tarczą', sc: OSC, reach: 4.4, hp: 1, crit: 0, c: [1.6,.12,.06], c2: [2,.45,.1], tint: [1.6,.35,.3], blood: [.1,.14,.01], sk: SK, weapons: BASES.axe, start: ['Topór wygnańca', 9, 13],
    intro: 'Twój klan spłonął. Topór ocalał. Przejdź przez las do ruin zamku i odbierz Królowi Kości to, co zabrał.', win: 'Kły twoich braci wracają do klanu. Pod tronem widać jednak kolejne schody.', dead: 'Zginąłeś', off: ['Tarcza', BASES.off], leg: [LEG[0], LEG[1], LEG[2]].map(l => ({ ...l })), lore: THEMES.map(t => t.lore) },
  elf: { n: 'Łuczniczka', nosh: true, sub: 'Mroczna elfka z łukiem', sc: .6, reach: 11, hp: .85, crit: 5, ranged: true, c: [.12,1.05,1.25], c2: [.25,1.5,1.8], tint: [.5,1.5,1.6], blood: [.22,.012,.05], weapons: ['Łuk', 'Długi łuk', 'Łuk z cisu', 'Łuk łowczyni', 'Łuk refleksyjny'], start: ['Łuk wygnanki', 8, 12],
    intro: 'Twój las spłonął. Łuk ocalał. Przejdź przez las do ruin zamku i odbierz Królowi Kości to, co zabrał.', win: 'Światło księżyca wraca do lasu. Pod tronem widać jednak kolejne schody.', dead: 'Zginęłaś',
    leg: [{ n: 'Płomień Ostatniego Lasu', d: 'Przeszywająca strzała podpala ziemię pod pierwszym trafionym na 4 s.' }, { n: 'Łuk Dwóch Księżyców', d: 'Gniew księżyca wybucha drugi raz po chwili.' }, { n: 'Kołczan Bez Dna', d: 'Strzał wypuszcza jeszcze dwie słabsze strzały na boki.' }], off: ['Kołczan', ['Kołczan', 'Sajdak', 'Kołczan łowczyni']],
    lore: ['Popiół z twojego lasu opadł aż tutaj. Ślad prowadzi pod ziemię.', 'Kości ułożono w ściany. Ktoś się tu jeszcze modli.', 'Pod ossuarium bije młot. Tu przekuwano dusze twoich sióstr.', 'Król Kości nosi koronę z drzewa twojego lasu. Odbierz ją.'],
    sk: {
      light: { n: 'Strzał', d: 'Szybka strzała w najbliższego wroga. Trafienie buduje Furię.', cost: 0, cd: 0, key: 'LPM / J', clip: 'Light_Attack', hit: .533, dur: .933, free: .69, rate: 1.22, mul: .95, wav: 'elf_Light_Attack' },
      heavy: { n: 'Przeszycie', d: 'Złota strzała przebija wszystkich na swojej drodze.', cost: 20, cd: 1.2, key: 'PPM / K', clip: 'Heavy_Attack', hit: 1.033, dur: 1.6, free: 1.25, rate: 1.5, mul: 2.3, wav: 'elf_Heavy_Attack' },
      crit: { n: 'Gniew księżyca', d: 'Strzała wybucha przy trafieniu, rani i ogłusza grupę.', cost: 45, cd: 6, key: '1 / L', clip: 'Critical_Attack', hit: 1.267, dur: 1.967, free: 1.5, rate: 1.45, mul: 3.9, wav: 'elf_Critical_Attack' },
      dash: { n: 'Unik', d: 'Zrywasz się w biegu. W trakcie nic cię nie rani.', cost: 0, cd: 2.8, key: 'Spacja', mul: .5 },
      roar: { n: 'Łaska lasu', d: 'Leczy, odstrasza wrogów i wzmacnia strzały na 8 s.', cost: 0, cd: 20, key: '2 / R', mul: 1 } } },
  // model: „The Forgotten Knight”, dark_igorek (CC BY 4.0), zmieniony
  pal: { n: 'Paladyn', sub: 'Rycerz z mieczem i tarczą', sc: .62, reach: 4.4, hp: 1.12, crit: 0, holy: true, sword: true, mir: true, own: 'sword', c: [1.5,1.05,.35], c2: [1.9,1.45,.6], tint: [1.3,2.4,4], vt: [.3,.42,.55], blood: [.28,.008,.005], weapons: ['Miecz', 'Ciężki miecz', 'Miecz krzyżowca', 'Flamberg', 'Miecz sądu'], start: ['Miecz pokutnika', 8, 12],
    intro: 'Twój zakon spłonął. Przysięga ocalała. Przejdź przez las do ruin zamku i odbierz Królowi Kości to, co zabrał.', win: 'Relikwie zakonu wracają na ołtarz. Pod tronem widać jednak kolejne schody.', dead: 'Zginąłeś', off: ['Tarcza', ['Tarcza krzyżowca', 'Tarcza świtu', 'Migdałowa tarcza']], keep: 'Miecza i tarczy nie da się zdjąć, tylko wymienić.',
    leg: [{ n: 'Ostatnie Kazanie', d: 'Młot wiary podpala ziemię na 4 s.' }, { n: 'Wyrok Zapomnianego', d: 'Słup światła uderza drugi raz po chwili.' }, { n: 'Mur Zakonu', d: 'Idealny blok wybucha falą i rani wrogów wokół.' }],
    lore: ['Popiół z twojej kaplicy opadł aż tutaj. Ślad prowadzi pod ziemię.', 'Leżą tu bracia, których nikt nie pożegnał. Teraz wstają.', 'Pod ossuarium bije młot. Przekuwają tu dzwony twojego zakonu.', 'Król Kości siedzi na ołtarzu twojego zakonu. Zrzuć go.'],
    sk: {
      light: { ...SK.light, n: 'Cięcie mieczem', d: 'Szybki cios przed siebie. Buduje Furię.' },
      heavy: { ...SK.heavy, n: 'Młot wiary', d: 'Cios w ziemię. Uświęcony krąg przez 4 s rani wrogów i leczy ciebie.', mul: 2.1 },
      crit: { ...SK.crit, n: 'Słup światła', d: 'Światło ogłusza wszystko wokół. Nieumarłych rani o 60% mocniej.', mul: 3.9 },
      dash: { ...SK.dash, n: 'Szarża wiary' },
      roar: { ...SK.roar, n: 'Modlitwa', d: 'Mocno leczy i odstrasza wrogów. Przez 8 s bijesz mocniej i dostajesz o 40% mniej obrażeń.' },
      block: SK.block } },
  // model: „DRAGON NEMESIS // The Infernal Wyrm”, Atahan3D (CC BY 4.0), zmieniony; walczy jedną ręką, nie nosi tarczy
  dem: { n: 'Demoniczny Rycerz', sub: 'Smoczy miecz w jednej ręce, bez tarczy', sc: .59, reach: 4.4, hp: 1.06, crit: 4, demon: true, sword: true, nosh: true, mir: true, own: 'sword', c: [1.7,.1,.05], c2: [2.4,.4,.08], tint: [3,.5,.2], vt: [1.5,.2,.1], blood: [.05,.004,.004], weapons: ['Smoczy miecz', 'Czarny miecz', 'Miecz kata', 'Płomienna klinga', 'Miecz otchłani'], start: ['Smoczy miecz', 9, 13],
    intro: 'Smok w twojej zbroi jeszcze oddycha. Pakt nadal obowiązuje. Przejdź przez las do ruin zamku i odbierz Królowi Kości to, co zabrał.', win: 'Pakt spłacony, a smok wciąż głodny. Pod tronem widać kolejne schody.', dead: 'Zginąłeś', off: ['Relikwia', ['Serce smoka', 'Smocze oko', 'Rogata pieczęć']], keep: 'Miecza i relikwii nie da się zdjąć, tylko wymienić.',
    leg: [{ n: 'Żar Wyrma', d: 'Smoczy oddech zostawia ogień, który płonie 4 s dłużej.' }, { n: 'Ostrze Nemezis', d: 'Zguba uderza trzeci raz po chwili.' }, { n: 'Trzecie Oko Smoka', d: 'Co trzecie cięcie wypuszcza falę ognia, która rani wrogów wokół.' }],
    lore: ['Ten popiół pachnie znajomo. Ślad prowadzi pod ziemię.', 'Modlą się tu do kości. Twój smok się śmieje.', 'Pod ossuarium bije młot. Tu wykuto twoją zbroję.', 'Król Kości złamał pakt. Przyszedłeś po dług.'],
    sk: {
      light: { ...SK.light, n: 'Cięcie Nemezis', d: 'Szybkie cięcie jedną ręką. Buduje Furię.', rate: SK.light.rate*1.08 },
      heavy: { ...SK.heavy, n: 'Smoczy oddech', d: 'Cios w ziemię wypuszcza przed ciebie pas ognia, który pali wrogów.', mul: 1.9 },
      crit: { ...SK.crit, n: 'Zguba', d: 'Wybuch przyciąga wrogów, a po chwili piekielny krąg rani ich drugi raz.', mul: 3.4 },
      dash: { ...SK.dash, n: 'Skok cienia' },
      roar: { ...SK.roar, n: 'Smocza krew', d: 'Odstrasza wrogów i wzmacnia ciosy. Przez 8 s leczy cię 7% zadanych obrażeń.' },
      block: SK.block } }
};
const CAST = Object.keys(HEROES);
function holyFx(x, z, big, lv) { // uświęcona ziemia i słup światła paladyna
  SND.play('holy'); if (!big) { fires.push({ x, z, r: 2.4, t: 0, life: 4, dmg: (D.lo+D.hi)/2*D.dm*.22*lv, tk: .3, holy: 1 }); ringFx(x, z, 3, [.9,.65,.25]); FX.light(x, 1, z, 7, [2.6,1.9,.9], .35); FX.decal(x, z, 2.4, [.8,.55,.18], .7, 8, 4.5, 1); return; }
  ringFx(x, z, 5.6, [1,.75,.3]); FX.light(x, 2.4, z, 13, [3.6,2.8,1.5], .7); FX.decal(x, z, 3.6, [.9,.65,.25], .7, 8, 3.2, 1);
  for (let i = 0; i < 34; i++) { const a = rnd(TAU), r = Math.sqrt(rnd())*1.5; FX.add({ x: x+Math.cos(a)*r, y: rnd(.2, 4), z: z+Math.sin(a)*r, vy: rnd(5, 12), c: [1.3,1,.48], life: rnd(.35, .8), s0: rnd(.08, .18), st: rnd(7, 13), a: .55 }); } }
function demonFx(x, z, big, lv) { // pas ognia i piekielny krąg demonicznego rycerza
  const base = (D.lo+D.hi)/2, erupt = (X, Z, r, m, o = {}) => { SND.play('fire'); FX.light(X, 1.2, Z, r*3.2, [7,1.7,.3], .4); FX.decal(X, Z, r*.95, [.8,.12,.02], .7, 4, 1.5, 1); for (let i = 0; i < 12; i++) { const a = rnd(TAU), q = Math.sqrt(rnd())*r*.8; FX.add({ x: X+Math.cos(a)*q, y: rnd(.1, .5), z: Z+Math.sin(a)*q, vy: rnd(3, 7.5), c: [2.8,rnd(.5, 1),.12], life: rnd(.3, .7), s0: rnd(.14, .34), s1: .04, st: rnd(1.4, 2.6), a: .8 }); } for (const e of foes) if (e.st !== 'dead' && hypot(e.x-X, e.z-Z) < r+e.r) damage(e, base*m*lv, { kb: o.kb || 3, x: o.x ?? X, z: o.z ?? Z, big: 1 }); };
  if (!big) { const s = Math.sin(P.a), c = Math.cos(P.a), px = P.x, pz = P.z, l = L; for (let i = 0; i < 4; i++) later.push({ t: .07+i*.09, f: () => { const d = 3+i*1.45, X = px+s*d, Z = pz+c*d; if (L !== l || !L.los(px, pz, X, Z)) return; erupt(X, Z, 1.25, .8, { x: px, z: pz }); fires.push({ x: X, z: Z, r: 1.3, t: 0, life: 2+(has('burn') ? 4 : 0), dmg: base*D.dm*.3*lv, tk: .3 }); } }); return; }
  for (const e of foes) if (e.st !== 'dead' && !e.boss) { const d = hypot(e.x-x, e.z-z); if (d > 1.2 && d < 6.5) { e.kx = (x-e.x)/d*d*3.2; e.kz = (z-e.z)/d*d*3.2; } }
  const l = L, wave = (t, m) => later.push({ t, f: () => { if (L !== l) return; ringFx(x, z, 6, [2.4,.25,.06]); SND.play('boom'); shake = Math.max(shake, .55); FX.light(x, 1.6, z, 13, [9,1.6,.3], .5); erupt(x, z, 4.3, m, { kb: 8, x, z }); for (let i = 0; i < 10; i++) { const a = i/10*TAU; FX.burst(5, x+Math.cos(a)*3.2, .3, z+Math.sin(a)*3.2, 3, { c: [2.6,.6,.1], g: -4, life: .7, s0: .16 }); } } }); wave(.45, 1.5); if (has('echo')) wave(.95, 1.5); }
let HERO = 'orc', HC = HEROES.orc, arrows = [], imps = [];
const HM = {}; // wczytane modele i efekty
function setHero(c) { HERO = HEROES[c] && HM[c] ? c : 'orc'; HC = HEROES[HERO]; SK = HC.sk; for (const k of CAST) if (HM[k] && k !== HERO) HM[k].body.gpu(false); orc = HM[HERO].body; orc.gpu(true); VX = HM[HERO].vfx; BASES.axe = HC.weapons; [SLOTS.off, BASES.off] = HC.off; orc.guard = 0; HC.leg.forEach((l, i) => Object.assign(LEG[i], { n: l.n, d: l.d })); HC.lore.forEach((t, i) => THEMES[i].lore = t); orc.play('Idle'); arrows = []; imps = []; }

/* --- strzały --- */
const AR = { light: { sp: 27, max: 13, t0: .62, imp: .74, home: 4, c: [.3,1.7,2] }, heavy: { sp: 32, max: 17, t0: 1.15, imp: 1.31, home: 0, c: [2.4,1.5,.3] }, crit: { sp: 23, max: 14, t0: 1.4, imp: 1.57, home: 3, c: [1.5,.45,2.6] } };
function loose() { const k = P.k, sn = Math.sin(P.a), cs = Math.cos(P.a), s = HC.sc, g = P.aim && P.aim.st !== 'dead' ? P.aim : null; P.done = true; const lx = AIM.x*s, lz = .85*s, o = { k, x: P.x+cs*lx+sn*lz, y: (AIM.y+.08)*s, z: P.z-sn*lx+cs*lz, a: P.a, d: 0, hit: new Set(), tgt: g, lv: 1+(H.sk[k]-1)*.18 };
  if (g) o.a = Math.atan2(g.x-o.x, g.z-o.z); arrows.push(o); if (k === 'light' && has('wall')) for (const q of [-.22, .22]) arrows.push({ ...o, a: o.a+q, hit: new Set(), tgt: null, lv: o.lv*.5 }); const c = AR[k].c; FX.light(o.x, 1.5, o.z, k === 'light' ? 4 : 7, c.map(v => v*1.5), .2); FX.burst(k === 'light' ? 4 : 12, o.x, o.y, o.z, 3, { c, life: .3, s0: .07 }); if (k !== 'light') { shake = Math.max(shake, .25); P.x -= sn*.25; P.z -= cs*.25; } }
function impact(o, x, z) { imps.push({ k: o.k, x, y: o.y, z, a: o.a, t: AR[o.k].imp }); FX.light(x, 1.3, z, o.k === 'light' ? 4 : 7, AR[o.k].c.map(v => v*1.6), .25); }
function moonburst(x, z, m, lv) { ringFx(x, z, 4.6, [.7,.18,1.2]); SND.play('boom'); shake = Math.max(shake, .6); slow = .07; FX.light(x, 1.2, z, 12, [4.5,1.4,8], .55); FX.burst(40, x, .8, z, 8, { c: [1.6,.6,2.8], life: .8, s0: .1, dr: 1.5, st: 2.6 }); FX.decal(x, z, 2.2, [.35,.08,.7], .7, 4, 1.8, 1); dust(x, z, 14); hitProps(x, z, 3.4);
  for (const e of foes) if (e.st !== 'dead' && hypot(e.x-x, e.z-z) < 3.9+e.r) damage(e, rnd(D.lo, D.hi)*m*lv, { kb: 7, stun: 1.4, x, z, big: 1, leech: 1 }); }
function arrowStep(dt) {
  for (let i = arrows.length; i--;) { const o = arrows[i], A = AR[o.k], n = Math.max(1, Math.ceil(A.sp*dt/.35)), h = dt/n; let end = false;
    for (let j = 0; j < n && !end; j++) { if (A.home && o.tgt && o.tgt.st !== 'dead') { const q = angDiff(o.a, Math.atan2(o.tgt.x-o.x, o.tgt.z-o.z)); if (Math.abs(q) < 1.2) o.a += clamp(q, -A.home*h, A.home*h); } o.x += Math.sin(o.a)*A.sp*h; o.z += Math.cos(o.a)*A.sp*h; o.d += A.sp*h;
      hitProps(o.x, o.z, .25);
      for (const e of foes) { if (e.st === 'dead' || e.rise > .6 || o.hit.has(e) || hypot(e.x-o.x, e.z-o.z) > e.r+.36) continue; o.hit.add(e); const bx = o.x-Math.sin(o.a), bz = o.z-Math.cos(o.a); impact(o, o.x, o.z);
        if (o.k === 'light') { damage(e, rnd(D.lo, D.hi)*SK.light.mul*o.lv, { kb: 2, x: bx, z: bz, leech: 1 }); P.rage = Math.min(100, P.rage+10*D.rage*(has('fury') ? 2 : 1)); end = true; }
        else if (o.k === 'heavy') { damage(e, rnd(D.lo, D.hi)*SK.heavy.mul*o.lv, { kb: 5, stun: .35, x: bx, z: bz, big: 1, leech: 1 }); shake = Math.max(shake, .25); if (o.hit.size === 1 && has('burn')) fires.push({ x: e.x, z: e.z, r: 2.2, t: 0, life: 4, dmg: (D.lo+D.hi)/2*D.dm*.5, tk: 0 }); }
        else end = true; if (end) break; }
      o.w = L.at(Math.floor(o.x/C), Math.floor(o.z/C)) ? 0 : (o.w || 0)+1; // samo muśnięcie narożnika nie zatrzymuje strzały
      if (!end && (o.d > A.max || o.w > 2)) { end = true; if (o.d <= A.max) { o.x -= Math.sin(o.a)*.4; o.z -= Math.cos(o.a)*.4; } if (o.k !== 'crit') impact(o, o.x, o.z); } }
    if (Math.random() < .8) FX.add({ x: o.x, y: o.y, z: o.z, vx: rnd(-.4,.4), vy: rnd(-.3,.6), vz: rnd(-.4,.4), c: A.c, life: .35, s0: o.k === 'light' ? .09 : .17, a: .8 });
    if (end) { arrows.splice(i, 1); if (o.k === 'crit') { const x = o.x, z = o.z, lv = o.lv; if (!o.hit.size) impact(o, x, z); moonburst(x, z, SK.crit.mul, lv); if (has('echo')) later.push({ t: .4, f: () => moonburst(x, z, 2, lv) }); } } }
  for (let i = imps.length; i--;) if ((imps[i].t += dt) > VX[imps[i].k].clip.dur) imps.splice(i, 1); }
const AM = Array.from({ length: 2 }, M4.id), AT = M4.id();
function drawArrows(vf) { // siatki strzał i trafień z paczki, ustawione tam, gdzie naprawdę są
  for (const [a, re, arrow] of [[arrows, /fletch|shaft|head|trail/, 1], [imps, /impact|spark/, 0]]) for (const o of a) { const g = VX[o.k], c = AR[o.k].c, p = arrow ? g.at('shaft', AR[o.k].t0) : g.at('impact ring 0', AR[o.k].imp+.05), s = HC.sc*(arrow ? 1.35 : 1.1); M4.eul(AM[0], o.x, o.y, o.z, 0, o.a, 0, s); M4.eul(AT, -p[0], -p[1], -p[2], 0, 0, 0); M4.mul(AM[1], AM[0], AT); g.collect(arrow ? AR[o.k].t0 : o.t, AM[1], vf, null, re, o.mm || (o.mm = {}));
    if (arrow) { const sx = Math.sin(o.a), cz = Math.cos(o.a), b = o.k === 'light' ? 1 : 1.7; FX.add({ x: o.x-sx*.5, y: o.y, z: o.z-cz*.5, vx: sx*.01, vz: cz*.01, c, life: .07, s0: .13*b, st: 7 }); R.spr(o.x, o.y, o.z, .3*b, .3*b, 0, 0, c[0], c[1], c[2], .7, 0, 1); addL(o.x, o.y, o.z, 5*b, c, 1.2); } } }
