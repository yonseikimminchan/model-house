// 화면과 조작: 단지 · 동 · 세대 · 커뮤니티
import { View, THREE } from './view.js';
import { World } from './world.js';
import * as S from './site.js';
import { buildPlate, buildDuplex, OPS, H } from './build.js';
import * as C from './comm.js';
import { SPORT, EDU, CULT } from './comm2.js';
import D from './data.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hx = c => '#' + c.toString(16).padStart(6, '0');
// 분양면적표: [세대수, 전용, 공급, 계약, 일반분양]
const AR = { '59A': [614, 59.96, 81.37, 179.78, 125], '59B': [570, 59.95, 81.26, 179.63, 154], '80A': [9, 80.24, 107.57, 239.25, 5], '80B': [18, 80.26, 107.96, 239.68, 18], '84A': [686, 84.85, 113.10, 252.35, 512], '84B': [987, 84.84, 114.45, 253.69, 821], '84C': [129, 84.85, 114.18, 253.43, 25], '99A': [104, 99.87, 133.37, 297.27, 81], '114A': [70, 114.97, 152.24, 340.93, 8], '114B': [188, 114.90, 153.93, 342.51, 31], '114C': [24, 114.89, 153.98, 342.54, 4], '130A': [328, 130.88, 174.17, 388.96, 12], '130C': [141, 130.91, 173.77, 388.62, 5],
  '130B': [23, 130.83, 174.27, 388.99, 0], '130D': [11, 130.97, 178.30, 393.26, 0], '130E': [12, 130.85, 177.80, 392.55, 0], '130S': [24, 130.50, 172.49, 386.66, 0], '146A': [476, 146.94, 195.13, 436.29, 0], '146B': [23, 146.72, 194.75, 435.55, 0], '146C': [52, 146.85, 195.52, 436.54, 0], '166A': [207, 166.94, 220.61, 494.60, 0], '166B': [28, 166.93, 220.59, 494.56, 0], '166C': [24, 166.95, 221.36, 495.36, 0], '166S': [18, 166.75, 222.37, 496.05, 0], '185A': [63, 185.88, 248.95, 554.03, 0], '185S': [18, 185.91, 246.72, 551.84, 0], '212A': [55, 212.45, 283.01, 631.69, 0], '212B': [44, 212.55, 283.31, 632.16, 0], '212S': [12, 212.84, 283.64, 632.96, 0],
  '168P1': [2, 168.90, 229.04, 506.24, 0], '168P2': [3, 168.89, 228.12, 505.31, 0], '168P3': [1, 168.88, 226.97, 504.14, 0], '212P1': [8, 212.08, 285.00, 633.08, 0], '212P2': [2, 212.76, 285.16, 634.35, 0], '212P3': [4, 212.69, 285.46, 634.54, 0], '212P4': [7, 212.80, 286.65, 635.91, 0], '212P5': [2, 212.18, 285.51, 633.75, 0], '212P6': [1, 212.61, 285.18, 634.13, 0], '212P7': [1, 212.85, 287.99, 637.32, 0], '234P1': [3, 234.71, 315.93, 701.14, 0], '234P2': [3, 234.96, 317.96, 703.59, 0], '234P3': [6, 234.49, 311.45, 696.31, 0], '234P4': [3, 234.95, 316.52, 702.13, 0], '234P5': [3, 234.93, 318.01, 703.59, 0] };
const grpOf = t => t.includes('P') ? 2 : AR[t][4] ? 0 : 1, GRP = [['일반분양 13', '84B'], ['조합원 16', '146A'], ['펜트하우스 15', '234P1']];
const CL = [...C.LIST, ...SPORT, ...EDU, ...CULT], CG = [['운동', 'fit gx pil tennis gym squash sport screen golf bowl futsal ice'], ['수영·사우나', 'pool2 pool1 sauna lock'], ['배움·아이', 'study book kids office'], ['모임·문화', 'hall1 dine banq mens cine hall cook music'], ['머무름·하늘', 'guest wash lounge bridge cloud']].map(([n, l]) => [n, l.split(' ').map(i => CL.find(c => c.id === i))]);
for (const [t, u] of Object.entries(D.units)) if (u.xf) { D.units[t + '@'] = { ...u, x: [...u.x, ...u.xf.x], rail: [...u.rail, ...u.xf.rail], f: [...u.f, ...u.xf.f_], xf: null }; D.off[t + '@'] = D.off[t]; } // 한 층에만 있는 테라스(166S 11층, 185S 8층)
const TY = Object.keys(AR), UN = D.units, ukey = (t, f) => UN[t].xf?.f === f ? t + '@' : t, dupOf = t => UN[t]?.dup && UN[UN[t].dup.up], tOf = r => { const t = r.t === '212S1' ? '212S' : r.t; return (r.k === 0 || r.k === 3) && AR[t] ? t : null; }, own = r => r?.m || r || null, LVN = ['아래층', '위층'];
const view = new View($('#gl')), cam = view.cam; let world, st = { lv: 'site', mode: 'orbit', b: 0, run: null, f: 0, ty: '84B', fl: 0, wood: 1, lab: 1, mix: 0, season: 1, comm: null, real: 0, up: 0 };
const cc = { t: new V3(), th: .6, ph: .9, d: 900, gt: null }; // 도는 시점
const wk = { x: 0, z: 0, y: 1.6, a: 0, p: 0, vx: 0, vy: 0, up: 0 }; // 걷기·비행
let built = null, moving = 0, last = 0, acts = 0;

// ── 시점 ──
const sph = () => { const s = Math.sin(cc.ph); return new V3(Math.sin(cc.th) * s, Math.cos(cc.ph), Math.cos(cc.th) * s); };
function aim() {
  if (st.mode === 'orbit' || st.mode === 'plan') { cam.up.set(0, 1, 0); cam.position.copy(cc.t).addScaledVector(sph(), cc.d); if (st.lv !== 'unit' && cam.position.y < 1.5) cam.position.y = 1.5; cam.lookAt(cc.t); }
  else { const c = Math.cos(wk.p), d = new V3(-Math.sin(wk.a) * c, Math.sin(wk.p), -Math.cos(wk.a) * c), p = new V3(wk.x, wk.y, wk.z); if (st.mode === 'walk') { view.root.localToWorld(p); d.transformDirection(view.root.matrixWorld); } cam.up.set(0, 1, 0); cam.position.copy(p); cam.lookAt(p.clone().add(d)); }
  cam.updateMatrixWorld();
}
function lens() { const w = innerWidth, h = innerHeight, tall = h > w; cam.aspect = w / h; if (st.mode === 'walk' || st.mode === 'fly') { cam.fov = tall ? 78 : 62; cam.near = st.mode === 'fly' ? .6 : .07; cam.far = 9000; } else if (st.lv === 'site' || st.lv === 'bldg') { cam.fov = tall ? 42 : 32; cam.near = clamp(cc.d * .04, 1, 30); cam.far = 9000; } else { cam.fov = tall ? 40 : 30; cam.near = .3; cam.far = 600; } cam.updateProjectionMatrix(); }
const NAZ = Math.atan2(S.NORTH[0], S.NORTH[1]); // 북쪽을 보는 th 기준
function lift(o) { if (!portrait() || document.body.classList.contains('fold') || !o.t || !o.d) return o; const k = o.d * .29, q = o.ph ?? cc.ph, h = o.th ?? cc.th, c = Math.cos(q); o.t = o.t.clone().add(new V3(Math.sin(h) * c, -Math.sin(q), Math.cos(h) * c).multiplyScalar(k * .42)); return o; }
function goto(o, quick) { o = lift(o); cc.gt = { ...o, s: { t: cc.t.clone(), th: cc.th, ph: cc.ph, d: cc.d }, k: quick ? 1 : 0 }; if (o.th !== undefined) { let e = o.th - cc.th; e = ((e + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; cc.gt.dth = e; } kick(); }
function glide(dt) { const g = cc.gt; if (!g) return false; g.k = Math.min(1, g.k + dt / 1.15); const e = g.k * g.k * (3 - 2 * g.k), L = (a, b) => a + (b - a) * e; if (g.t) cc.t.lerpVectors(g.s.t, g.t, e); if (g.dth !== undefined) cc.th = g.s.th + g.dth * e; if (g.ph !== undefined) cc.ph = L(g.s.ph, g.ph); if (g.d) cc.d = Math.exp(L(Math.log(g.s.d), Math.log(g.d))); if (g.k >= 1) cc.gt = null; return true; }
const portrait = () => innerHeight > innerWidth;
const VIEWS = { // 단지 시점
  bird: ['조감도', () => ({ t: new V3(20, 20, 0), th: .42, ph: .98, d: portrait() ? 1750 : 1060 })],
  river: ['한강에서', () => ({ t: new V3(20, 40, -40), th: Math.PI + .12, ph: 1.4, d: portrait() ? 1450 : 900 })],
  gate: ['중앙 가로', () => ({ t: new V3(3, 38, -30), th: 0, ph: 1.47, d: portrait() ? 236 : 240 })],
  sky: ['스카이브리지', () => ({ t: new V3(3, 42, -60), th: Math.PI - .45, ph: 1.36, d: portrait() ? 250 : 170 })],
  cloud: ['클라우드 리버', () => ({ t: new V3(470, 36, -92), th: Math.PI + .5, ph: 1.12, d: portrait() ? 260 : 170 })],
  top: ['배치도', () => ({ t: new V3(48, 0, 0), th: 0, ph: .02, d: portrait() ? 2350 : 1000 })],
};

// ── 단지 ──
function toSite(v = 'bird', quick) {
  leave(); st.lv = 'site'; st.mode = 'orbit'; st.b = 0; st.run = null; view.walk = false; view.root.visible = false; world.root.visible = true; world.select(); world.hide(); view.sunN = v === 'river' || v === 'sky' || v === 'cloud'; view.setWorld(true); view.fit(new V3(40, 0, 0), 560); if (v) { const o = VIEWS[v][1](); if (quick) lift(o), Object.assign(cc, { th: o.th, ph: o.ph, d: o.d }), cc.t.copy(o.t); else goto(o); } st.v = v; lens(); ui(); kick(1);
}
function leave() { world.hide(); world.sky2.visible = true; view.mats.glass.opacity = .2; if (view.root.children.length) { view.doors = []; } built = null; view.pick.visible = false; $('#stick').hidden = true; }
function toBldg(b, run, f, quick) {
  run = own(run);  leave(); st.lv = 'bldg'; st.mode = 'orbit'; st.b = b; const B = S.byB[b], h = S.Y(B.top + 1); st.run = run || null; st.f = f || 0; view.walk = false; view.root.visible = false; world.root.visible = true; view.setWorld(true); view.fit(new V3(B.c[0], 0, B.c[1]), Math.max(70, B.R + h * .55)); if (run) world.select(run.id, S.Y(f) - .02, S.Y(f + (run.k === 3 && run.hi > f ? 1 : 0) + 1) - .02); else world.select();
  if (!quick) { const d = Math.max(130, h * 1.55, B.R * 2.6) * (portrait() ? 2 : 1.15), th0 = b < 300 && B.c[1] < -20 ? Math.PI - .5 : .5, ph = 1.2, t = new V3(B.c[0], h * .46, B.c[1]); let th = th0, m = -1; // 다른 동에 가리지 않는 방향
    for (const o of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3]) { const a = th0 + o, p = new V3(Math.sin(a) * Math.sin(ph), Math.cos(ph), Math.cos(a) * Math.sin(ph)).multiplyScalar(d).add(t); let s = -Math.abs(o) * .5; for (const [u, v] of [[0, .9], [0, .5], [.5, .7], [-.5, .7], [0, .15]]) { const q = new V3(B.c[0] + Math.cos(a) * B.R * u, h * v, B.c[1] - Math.sin(a) * B.R * u), D = q.clone().sub(p), L = D.length(), hit = hitRun(p, D.normalize()); if ((!hit || hit[0].b === b) && world.hitCtx(p, D) > L - B.R) s += 1; } if (s > m) { m = s; th = a; } } goto({ t, ph, d, th }); }
  view.sunN = false; lens(); ui(); kick(1);
}
// ── 세대 ──
const flipDir = { h: ['+', '-'], v: ['+', '-'] };
function plateOf(t, fl) { // 세대 하나짜리 평면. 뒤집힌 호는 좌우를 바꾼다
  const u = UN[t], M = OPS[fl ? 'FX' : 'I'](u.w, u.h), R = r => fl ? [u.w - r[0] - r[2], r[1], r[2], r[3]] : r, sw = s => s === '+' ? '-' : s === '-' ? '+' : s; void M; void flipDir;
  const ops = u.ops.map(([k, ax, a, b, c0, c1, he, s, side]) => !fl ? [k, ax, a, b, c0, c1, side, he, s] : ax === 'h' ? [k, ax, u.w - b, u.w - a, c0, c1, side, sw(he), s] : [k, ax, a, b, u.w - c1, u.w - c0, sw(side), he, sw(s)]);
  const doorway = ([k, ax, a, b, c0, c1]) => 'WFG'.includes(k) && b - a > 105 && [c0 - 30, c1 + 30].some(c => [.25, .5, .75].filter(p => { const q = a + (b - a) * p, x = ax === 'h' ? q : c, z = ax === 'h' ? c : q; return u.x.some(e => x > e[1] && x < e[1] + e[3] && z > e[2] && z < e[2] + e[4]) || (k === 'G' && u.rooms.some(m => m.n.startsWith('발코니') && m.r.some(e => x > e[0] && x < e[0] + e[2] && z > e[1] && z < e[1] + e[3]))); }).length > 1);
  u.ops.forEach((o, i) => { if (!doorway(o)) return; const q = ops[i]; q[0] = 'T'; if (q[3] - q[2] > 250) return; const m = (q[2] + q[3]) / 2, load = (a, b) => u.f.reduce((s, f) => { if (['rug', 'shower', 'up'].includes(f[0])) return s; const r = R(f.slice(1, 5)), [p, d, w, h] = q[1] === 'h' ? r : [r[1], r[0], r[3], r[2]]; return s + Math.max(0, Math.min(b, p + w) - Math.max(a, p)) * Math.max(0, Math.min(q[5] + 55, d + h) - Math.max(q[4] - 55, d)); }, 0); q[9] = load(q[2], m) < load(m, q[3]) - 1 ? 0 : 1; }); // 두 짝일 때는 가구가 덜 막는 쪽이 열린다
  return { t, solid: 1, clad: u.x.length > 0, out: u.x.filter(e => e[0] === '테라스').map(e => R(e.slice(1, 5))), w: u.w / 100, h: u.h / 100, H: 2.5, units: [[t, fl ? 'FX' : 'I', 0, 0]], fl: [], ev: [], st: [], ps: [], g: [], v: [], R: [], f: [], ops, walls: u.walls.map(R), fac: [], voids: u.rooms.filter(r => r.m === 'void').flatMap(r => r.r).map(R), rails: u.rail.map(g => fl ? [u.w - g[2], g[1], u.w - g[0], g[3]] : g), steps: (u.dup?.st || []).map(q => fl ? [u.w - q[0] - q[2], q[1], q[2], q[3], q[4] === 'E' ? 'W' : q[4] === 'W' ? 'E' : q[4], q[5]] : q), slab: [...u.walls, ...u.shafts, ...u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r), ...u.ops.map(o => o[1] === 'h' ? [o[2], o[4], o[3] - o[2], o[5] - o[4]] : [o[4], o[2], o[5] - o[4], o[3] - o[2]]), ...u.x.map(e => e.slice(1, 5))].map(R), roof: [...u.walls, ...u.shafts, ...u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r), ...u.ops.map(o => o[1] === 'h' ? [o[2], o[4], o[3] - o[2], o[5] - o[4]] : [o[4], o[2], o[5] - o[4], o[3] - o[2]]), ...u.x.filter(e => e[0] !== '테라스').map(e => e.slice(1, 5))].map(R) };
}
const runsOf = t => S.RUN.filter(r => tOf(r) === t && (r.k === 3 || r.o === r.t)), low = (r, f, t) => dupOf(t) ? r.lo + 2 * Math.floor((clamp(f, r.lo, r.hi) - r.lo) / 2) : clamp(f, r.lo, r.hi);
const aspect = (r, t) => { const u = UN[t], o = u.ops.filter(q => q[0] === 'F').sort((a, b) => b[3] - b[2] - a[3] + a[2])[0]; if (!o) return null; let n = o[1] === 'h' ? [0, o[8] === '+' ? 1 : -1] : [o[8] === '+' ? 1 : -1, 0]; if (r?.fl) n = [-n[0], n[1]]; const a = (r?.r || 0) * Math.PI / 180; n = [n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a)]; return n; };
const compass = n => { const N = n[0] * S.NORTH[0] + n[1] * S.NORTH[1], E = n[0] * S.EAST[0] + n[1] * S.EAST[1], a = (Math.atan2(E, N) * 180 / Math.PI + 360) % 360; return ['북', '북동', '동', '남동', '남', '남서', '서', '북서'][Math.round(a / 45) % 8]; };
function homeAt(r, t) { const u = UN[t], o = D.off[t], w = u.w / 100, a = r.r * Math.PI / 180, ox = r.fl ? -w + o[0] + r.cx : -o[0] - r.cx, oz = -o[1] - r.cz; return { x: r.x + ox * Math.cos(a) - oz * Math.sin(a), z: r.z + ox * Math.sin(a) + oz * Math.cos(a), rot: -a }; }
function toUnit(t, mode = 'orbit', keepCam) {
  if (st.ty !== t || mode === 'walk') st.up = 0; leave(); st.lv = 'unit'; st.ty = t; st.mode = mode; if (!st.run || tOf(st.run) !== t) { const L = runsOf(t); st.run = L.sort((a, b) => b.hi - a.hi)[0]; st.f = UN[t].xf?.f || Math.round(st.run.lo + (st.run.hi - st.run.lo) * .7); }
  const r = st.run, wd = mode === 'walk'; st.f = low(r, st.f, t); const P = plateOf(ukey(t, st.f), r.fl), U2 = UN[t].dup?.up, bo = wd ? { ceiling: true } : { cut: mode === 'plan' ? 1.35 : 1.5 }; built = U2 ? buildDuplex(P, plateOf(U2, r.fl), UN, bo, S.FH, st.up) : buildPlate(P, UN, bo); if (st.up) built.cur = S.FH; view.walk = wd; view.sunN = false;
  const at = homeAt(r, t), y = S.Y(st.f) + .02; view.show(built, P, ['WH', 'BX'].includes(r.s) ? 'white' : r.s === 'TP' ? 'warm' : 'gray', wd ? { ...at, y, world: true } : {}); world.root.visible = wd; view.root.visible = true; world.select(); if (wd) view.mats.glass.opacity = .1; if (wd) world.hide([r.id, S.Y(st.f) - .05, S.Y(st.f + (U2 ? 2 : 1)) - .05]);
  view.top.visible = wd; if (wd) { view.fit(view.root.localToWorld(new V3(P.w / 2, 1, P.h / 2)), Math.hypot(P.w, P.h) / 2 + 3); view.doorsTo(0); start(P, t); $('#stick').hidden = false; tuck(); if (!st.tip && P.ops.some(q => q[0] === 'T')) { st.tip = 1; toast(P.out.length ? '테라스 유리문은 가까이 가면 옆으로 열립니다' : '발코니 유리문은 가까이 가면 옆으로 열립니다'); } }
  else { view.doorsTo(1); const R = Math.hypot(P.w, P.h); if (!keepCam) Object.assign(cc, { th: mode === 'plan' ? 0 : .5, ph: mode === 'plan' ? .001 : .72, gt: null }); const a = innerWidth / innerHeight, f = (portrait() ? 40 : 30) * Math.PI / 360, vh = innerHeight, free = (vh - pad().t - pad().b) / vh; cc.d = (mode === 'plan' ? Math.max(P.h / 2 / free, P.w / 2 / a) * 1.12 : Math.max(R * .5 / free * .82, R * .5 / a * 1.02)) / Math.tan(f); cc.t.set(P.w / 2, st.up ? S.FH : 0, P.h / 2); shift(); }
  lens(); ui(); kick(1);
}
const pad = () => { const s = $('#sheet').getBoundingClientRect(); return portrait() ? { t: 70, b: innerHeight - s.top + 6, r: 0 } : { t: 60, b: 74, r: 0 }; };
function shift() { // 아래 시트에 가리지 않게 화면 가운데를 위로 옮긴다
  const p = pad(), k = (p.b - p.t) / 2 / innerHeight, hgt = 2 * cc.d * Math.tan(cam.fov * Math.PI / 360), off = k * hgt; const f = new V3(Math.sin(cc.th), 0, Math.cos(cc.th)); cc.t.addScaledVector(f, off / Math.max(.45, Math.cos(cc.ph))); }
function start() { // 현관을 막 들어선 자리에서 거실 쪽을 본다
  const u = built.units[0], e = (u.rooms.find(r => r.n === '현관') || u.rooms[0]).c, l = u.c, L = u.rooms.find(r => r.n === '거실·주방') || u.rooms[0], far = AR[st.ty][4] === 0; let b = null, m = -1e9; // 복도가 긴 집은 거실이 보이는 자리까지 들어가서 시작한다
  for (const q of [...L.r, ...(u.rooms.find(r => r.n === '현관')?.r || [])]) for (let x = q[0] + 25; x < q[0] + q[2] - 20; x += 30) for (let z = q[1] + 25; z < q[1] + q[3] - 20; z += 30) { const X = x / 100, Z = z / 100, D = Math.hypot(X - e[0], Z - e[1]); if (D > (far ? 16 : 4.5) || !free(X, Z, .26) || inF(X, Z)) continue; const an = Math.atan2(l[1] - Z, l[0] - X), G = Math.hypot(l[0] - X, l[1] - Z); let s = -D * (far ? .1 : .45) + Math.min(G, far ? 7 : 6) * (far ? .55 : .3); for (const o of [-.55, -.28, 0, .28, .55]) { let d = 0; while (d < 8 && !built.blocked(X + Math.cos(an + o) * d, Z + Math.sin(an + o) * d) && !(d > .1 && inF2(X + Math.cos(an + o) * d, Z + Math.sin(an + o) * d))) d += .2; s += d * .4; } if (s > m) { m = s; b = [X, Z]; } }
  b ||= e; wk.x = b[0]; wk.z = b[1]; wk.y = 1.55; wk.p = -.03; wk.a = Math.atan2(-(l[0] - b[0]), -(l[1] - b[1])); }
// 거실 창에서 한강까지 트인 집 찾기
const rv = {}; function river(t) { if (t in rv) return rv[t]; let best = null, m = 0; for (const r of runsOf(t)) { const n = aspect(r, t), o = new V3(r.x + n[0] * 7, S.Y(r.hi) + 1.5, r.z + n[1] * 7), a0 = Math.atan2(n[1], n[0]); let s = 0; for (let i = -3; i <= 3; i++) { const a = a0 + i * .15, d = new V3(Math.cos(a), 0, Math.sin(a)); if (d.z > -.35 || hitRun(o, d)) continue; s += 1; } s += r.hi * .004; if (s > m && s >= 3) { m = s; best = r; } } return rv[t] = best; }
const jump = (x, z, look) => { let bx = x, bz = z; for (let k = 0; k < 90; k++) { const a = k * 2.4, q = k * .05, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (free(X, Z, .28) && !inF(X, Z)) { bx = X; bz = Z; break; } } wk.x = bx; wk.z = bz; if (built.floor) wk.y = built.floor(bx, bz) + 1.6; if (look) wk.a = Math.atan2(-(look[0] - bx), -(look[1] - bz)); wk.p = -.02; kick(); };
const free = (x, z, r = .22) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (built.blocked(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; } return !built.blocked(x, z); };
// 큰 가구는 몸으로 통과하지 않는다
const SOL = new Set(['tall', 'kc', 'ki', 'bed', 'sofa', 'ward', 'cl', 'shoe', 'tub', 'washer', 'ac', 'desk', 'shelf', 'van', 'van2', 'tv', 'dt']);
const uAt = () => (built?.cur > 1.5 && dupOf(st.ty)) || UN[ukey(st.ty, st.f)], inF = (x, z) => { if (st.lv !== 'unit' || (built.cur > .3 && built.cur < built.FH - .3)) return false; const u = uAt(), X = (st.run.fl ? u.w - x * 100 : x * 100), Z = z * 100; return u.f.some(f => SOL.has(f[0]) && X > f[1] - 8 && X < f[1] + f[3] + 8 && Z > f[2] - 8 && Z < f[2] + f[4] + 8); };
SOL.add('parasol').add('oset').add('pl'); const TALLF = new Set(['tall', 'ward', 'shoe', 'shelf']), inF2 = (x, z) => { const u = uAt(), X = (st.run.fl ? u.w - x * 100 : x * 100), Z = z * 100; return u.f.some(f => TALLF.has(f[0]) && X > f[1] && X < f[1] + f[3] && Z > f[2] && Z < f[2] + f[4]); };
const can = (x, z) => free(x, z) && (!inF(x, z) || inF(wk.x, wk.z));
// ── 커뮤니티 ──
function toComm(id, mode) {
  leave(); const q = CL.find(c => c.id === id); st.lv = 'comm'; st.comm = id; st.run = null; mode = q.sky ? 'walk' : mode || 'orbit'; st.mode = mode; const wd = !!q.sky, wl = mode === 'walk'; built = q.build(wl); view.walk = wl; view.sunN = false;
  view.show(built, built.plate, 'white', wd ? { x: 0, y: built.y, z: 0, world: true } : {}); view.root.visible = true; world.root.visible = wd; world.select(); if (wd) { world.hide(...built.hide); world.sky2.visible = !['cloud', 'bridge'].includes(id); view.mats.glass.opacity = .09; } if (view.top) view.top.visible = wl; $('#stick').hidden = !wl; if (wl) tuck(); const bb = built.plate.bb, w = (bb[2] - bb[0]) / 100, h = (bb[3] - bb[1]) / 100, cx = (bb[0] + bb[2]) / 200, cz = (bb[1] + bb[3]) / 200;
  if (wl) { const s = built.start; wk.x = s[0]; wk.z = s[1]; wk.a = s[2]; wk.y = (s[3] || 0) + 1.6; wk.p = s[4] ?? -.04; if (wd) view.fit(new V3(cx, built.y, cz), Math.min(60, Math.hypot(w, h) / 2 + 4)); }
  else { const R = Math.hypot(w, h), a = innerWidth / innerHeight, f = (portrait() ? 40 : 30) * Math.PI / 360; Object.assign(cc, { th: .55, ph: .92, gt: null }); cc.d = Math.max(R * .42, R * .5 / a * 1.04) / Math.tan(f); cc.t.set(cx, 1, cz); cam.fov = portrait() ? 40 : 30; shift(); }
  lens(); if (!wl) { cam.far = 1200; cam.updateProjectionMatrix(); } ui(); kick(1);
}
// ── 비행 ──
const tuck = () => { if (innerWidth < 820 || innerHeight <= 480) document.body.classList.add('fold'); };
function toFly() { tuck(); const p = cam.position, d = new V3(); cam.getWorldDirection(d); st.mode = 'fly'; wk.x = p.x; wk.y = clamp(p.y, 2, 400); wk.z = p.z; if (p.y > 170) { const t = cc.t; const e = new V3(p.x - t.x, 0, p.z - t.z).normalize(); wk.x = t.x + e.x * 330; wk.z = t.z + e.z * 330; wk.y = 95; d.set(-e.x, -.18, -e.z).normalize(); } wk.a = Math.atan2(-d.x, -d.z); wk.p = Math.asin(d.y); $('#stick').hidden = false; lens(); ui(); kick(1); }
function toStroll(x = 15, z = 122, a = .06) { tuck(); if (st.lv !== 'site') toSite(null); st.mode = 'fly'; wk.x = x; wk.y = 1.7; wk.z = z; wk.a = a; wk.p = .04; st.ground = 1; $('#stick').hidden = false; lens(); view.fit(new V3(x, 0, z), 150); ui(); kick(1); }

// ── 화면 갱신 ──
let raf = 0; const kick = sh => { if (sh) view.invalidate(1); moving = performance.now() + 60; view.dirty = true; if (!raf) raf = requestAnimationFrame(loop); };
const key = {}; let labT = 0, mv0 = false, slow = 0; view.q = 1;
function step(dt) {
  let m = glide(dt); const w = st.mode === 'walk', f = st.mode === 'fly';
  if (w || f) {
    let vx = wk.vx + ((key.KeyD || key.ArrowRight) ? 1 : 0) - ((key.KeyA || key.ArrowLeft) ? 1 : 0), vy = wk.vy + ((key.KeyW || key.ArrowUp) ? 1 : 0) - ((key.KeyS || key.ArrowDown) ? 1 : 0), up = wk.up + (key.KeyE ? 1 : 0) - (key.KeyQ ? 1 : 0); const L = Math.hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; }
    if (L > .03 || up) {
      m = true; const s = Math.sin(wk.a), c = Math.cos(wk.a), big = st.lv === 'comm' ? 2.1 : 1, sp = f ? (wk.y < 3 ? 7 : clamp(wk.y * .55, 12, 70)) * (key.ShiftLeft ? 2 : 1) : (key.ShiftLeft ? 3 : 1.75) * big, dx = (vx * c - vy * s) * sp * dt, dz = (-vx * s - vy * c) * sp * dt;
      if (f) { const X = wk.x + dx, Z = wk.z + dz, hit = (x, z) => S.BLD.some(b => { const B = S.byB[b]; if (x < B.bb[0] - 8 || x > B.bb[2] + 8 || z < B.bb[1] - 8 || z > B.bb[3] + 8) return false; const fl = wk.y < 4.6 ? 1 : 2 + Math.floor((wk.y - 4.6) / S.FH); return B.cores.some(q => fl <= q.h + 1 && S.inP(q.p, x, z)) || B.parts.some(r => r.lo <= fl && r.hi >= fl && S.inP(S.outline(r), x, z)); }); if (!hit(X, Z)) { wk.x = clamp(X, -1000, 1000); wk.z = clamp(Z, -1000, 950); } else if (!hit(X, wk.z)) wk.x = X; else if (!hit(wk.x, Z)) wk.z = Z; const g = world.hAt(wk.x, wk.z); if (up) st.ground = 0; wk.y = st.ground ? g + 1.7 : clamp(wk.y + up * clamp(wk.y * .5, 5, 45) * dt, Math.max(g, -3) + 1.7, 420); }
      else { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .06)); for (let i = 0; i < n; i++) { if (can(wk.x + dx / n, wk.z)) wk.x += dx / n; if (can(wk.x, wk.z + dz / n)) wk.z += dz / n; } if (built.floor) wk.y = built.floor(wk.x, wk.z) + 1.6; }
    }
    if (w && view.doors?.length && view.doorStep(dt, o => Math.hypot(o.d.c[0] - wk.x, o.d.c[1] - wk.z) < (o.d.near || 1.15) && Math.abs((o.d.y || 0) + 1.6 - wk.y) < 1.2)) m = true;
  }
  return m;
}
// 상태표시줄 자리의 색: 그 바로 아래에 그려진 장면의 색을 가끔 읽어 맞춘다
{ const TC = [...document.querySelectorAll('meta[name="theme-color"]')], sb = $('#sb'), px = new Uint8Array(4 * 8); let et = 0, ec = [-9, 0, 0]; if (TC.length) view.after = () => { const n = performance.now(); if (n - et < 300) return; et = n; const g = view.r.getContext(), W = cv.width, H = cv.height, y = Math.max(0, H - 2 - Math.round((sb?.offsetHeight || 0) * H / innerHeight)), c = [0, 0, 0]; for (const x of [.12, .3, .5, .7, .88]) { g.readPixels(Math.floor(W * x), y, 8, 1, g.RGBA, g.UNSIGNED_BYTE, px); for (let i = 0; i < 32; i++) if (i % 4 < 3) c[i % 4] += px[i] / 40; } if (c.every((v, i) => Math.abs(v - ec[i]) < 2)) return; ec = c; const s = c.map(v => Math.round(v)).join(); document.documentElement.style.setProperty('--sky', s); document.documentElement.style.backgroundColor = `rgb(${s})`; for (const m of TC) { m.removeAttribute('media'); m.content = `rgb(${s})`; } }; }
function loop(t) {
  raf = 0; const gap = t - last, dt = Math.min(.05, gap / 1000 || .016); last = t; if (mv0 && gap < 400) { slow = gap > 42 ? slow + 1 : Math.max(0, slow - 2); if (slow > 14 && view.q > .55) { view.q *= .78; slow = 0; } } const m = step(dt) || t < moving || acts > 0; mv0 = m; if (m) { aim(); labels(); }
  if (!m && ocT) { occlude(); labels(); ocT = 0; } const more = view.frame(m); if (m || more) raf = requestAnimationFrame(loop); void labT;
}
// ── 이름표 ──
const LB = $('#labels'); let labs = [], ocT = 0;
function occlude() { if (st.lv !== 'site' && st.lv !== 'bldg') return; const o = cam.position; for (const l of labs) { const d = l.p.clone().sub(o), L = d.length(), h = hitRun(o, d.normalize()); l.oc = !!h && h[2] < L - 12; } }
function setLabels(L) { LB.innerHTML = ''; labs = L.map(([t, x, y, z, c, fn]) => { const e = el(fn ? 'button' : 'div', 'lb ' + (c || ''), t); if (fn) e.onclick = fn; LB.append(e); return { e, p: new V3(x, y, z), c }; }); }
function labels() {
  if (performance.now() - ocT > 140) { ocT = performance.now(); occlude(); }
  const w = innerWidth, h = innerHeight, on = st.lab && !(st.mode === 'walk' && st.lv === 'unit'), dir = new V3(); cam.getWorldDirection(dir); const taken = [];
  for (const l of on ? labs.map(l => { const d = l.p.distanceTo(cam.position); return { l, d }; }).sort((a, b) => a.d - b.d) : []) { const v = l.l.p.clone().project(cam), x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; let show = v.z < 1 && !l.l.oc && x > -40 && x < w + 40 && y > 40 && y < h; if (show) { const W = l.l.w || (l.l.w = l.l.e.offsetWidth || 40), q = [x - W / 2 - 3, y - 13, x + W / 2 + 3, y + 13]; if (taken.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) show = false; else taken.push(q); } l.l.e.style.visibility = show ? 'visible' : 'hidden'; if (show) l.l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
  if (!on) for (const l of labs) l.e.style.visibility = 'hidden';
  const a = Math.atan2(dir.x * S.EAST[0] + dir.z * S.EAST[1], dir.x * S.NORTH[0] + dir.z * S.NORTH[1]), up = Math.abs(dir.y) > .985 ? -cc.th - NAZ + Math.PI : -a; $('#needle').style.transform = `rotate(${((Math.abs(dir.y) > .985 ? up : -a) * 180 / Math.PI).toFixed(1)}deg)`; $('#compass').hidden = !(world?.root.visible);
}
const PLACES = [['한강', 260, -4, -760, 'pl'], ['서래섬', 420, 0, -520, 'pl'], ['동작대교', -180, 22, -760, 'pl'], ['올림픽대로', -60, 3, -205, 'pl s'], ['현충원·서달산', -640, 60, 330, 'pl'], ['반포천', -400, 2, 200, 'pl s'], ['구반포역', 0, 3, 250, 'pl s'], ['주구중심 A-9', 247, 24, 204, 'pl s'], ['반포초', 430, 18, 196, 'pl s'], ['반포중', 530, 18, 196, 'pl s'], ['초·중학교(신설)', -140, 22, 210, 'pl s'], ['어린이집', -126, 16, 114, 'pl s'], ['어린이집', 121, 16, 114, 'pl s'], ['어린이집', 466, 11, 114, 'pl s'], ['스카이브리지 15층', 3, 60, -61, 'pl a', () => toComm('bridge')], ['클라우드 리버 14층', 474, 58, -92, 'pl a', () => toComm('cloud')], ['스카이 라운지 12층', -441, 48, -48, 'pl a', () => toComm('lounge')]];
function siteLabels() { setLabels([...S.BLD.map(b => { const B = S.byB[b]; return [`${b}`, B.c[0], S.Y(B.top + 1) + 9, B.c[1], 'bn', () => toBldg(b)]; }), ...PLACES]); }

// ── 손짓 ──
const cv = $('#gl'), pt = new Map(); let g0 = null, tap = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); acts = pt.size; cc.gt = null; tap = pt.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; g0 = null; kick(); });
cv.addEventListener('pointermove', e => {
  const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 7) tap = null;
  if (st.mode === 'walk' || st.mode === 'fly') { const k = cam.fov * Math.PI / 180 / innerHeight * 1.25; wk.a += dx * k; wk.p = clamp(wk.p + dy * k, -1.3, 1.3); p[0] = e.clientX; p[1] = e.clientY; }
  else if (pt.size >= 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...pt.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (g0) { zoom(g0.L / L, m); pan(m[0] - g0.m[0], m[1] - g0.m[1]); if (st.mode === 'plan' || cc.ph < .1) { let q = an - g0.an; if (Math.abs(q) < .5) cc.th += q; } } g0 = { m, L, an }; }
  else { if (e.buttons === 2 || e.shiftKey || st.mode === 'plan') pan(dx, dy); else { cc.th -= dx * .0062; cc.ph = clamp(cc.ph - dy * .005, st.lv === 'site' ? .02 : .05, st.lv === 'unit' ? 1.35 : 1.56); } p[0] = e.clientX; p[1] = e.clientY; }
  kick();
});
const up = e => { if (!pt.delete(e.pointerId)) return; acts = pt.size; g0 = null; if (tap && e.type === 'pointerup' && performance.now() - tap[2] < 420) onTap(tap[0], tap[1]); tap = null; kick(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); cc.gt = null; if (st.mode === 'fly' || st.mode === 'walk') return; zoom(Math.exp(e.deltaY * .0011), [e.clientX, e.clientY]); kick(); }, { passive: false });
function pan(dx, dy) { const k = 2 * cc.d * Math.tan(cam.fov * Math.PI / 360) / innerHeight, r = new V3(Math.cos(cc.th), 0, -Math.sin(cc.th)), f = new V3(Math.sin(cc.th), 0, Math.cos(cc.th)); cc.t.addScaledVector(r, -dx * k).addScaledVector(f, -dy * k / Math.max(.4, Math.cos(cc.ph))); const B = st.lv === 'unit' ? 25 : st.lv === 'comm' ? 80 : 900; if (st.lv === 'site' || st.lv === 'bldg') { cc.t.x = clamp(cc.t.x, -B, B); cc.t.z = clamp(cc.t.z, -B, B * .7); } }
function zoom(k, at) { const mn = st.lv === 'unit' ? 4 : st.lv === 'comm' ? 10 : 35, mx = st.lv === 'unit' ? 90 : st.lv === 'comm' ? 260 : 2600, d = clamp(cc.d * k, mn, mx), q = d / cc.d; if (at) { const x = at[0] - innerWidth / 2, y = at[1] - innerHeight / 2; pan(-x * (1 - q), -y * (1 - q)); } cc.d = d; lens(); }
addEventListener('keydown', e => { if (e.target.matches('input,select')) return; key[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); kick(); }); addEventListener('keyup', e => { delete key[e.code]; });
const ray = (x, y) => { const v = new V3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam); return [cam.position.clone(), v.sub(cam.position).normalize()]; };
function hitRun(o, d) { let best = null, t0 = 1e9; for (const r of S.PART) { const B = S.byB[r.b], bx = B.c[0] - o.x, bz = B.c[1] - o.z, L = d.x * d.x + d.z * d.z || 1e-9, s = Math.max(0, (bx * d.x + bz * d.z) / L); if (Math.hypot(o.x + d.x * s - B.c[0], o.z + d.z * s - B.c[1]) > B.R + 3) continue; for (const e of r._e || (r._e = S.edges(S.outline(r)))) { const k = d.x * e.n[0] + d.z * e.n[1]; if (k >= 0) continue; const t = ((e.p[0] - o.x) * e.n[0] + (e.p[1] - o.z) * e.n[1]) / k; if (t < 0 || t > t0) continue; const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, u = (x - e.a[0]) * e.r[0] + (z - e.a[1]) * e.r[1]; if (u < 0 || u > e.L || y < S.Y(r.lo) || y > S.Y(r.hi + 1)) continue; t0 = t; best = [r.run, 2 + Math.floor((y - 4.6) / S.FH)]; } } return best && [...best, t0]; }
function onTap(x, y) {
  if (st.lv === 'site' || st.lv === 'bldg') { const h = hitRun(...ray(x, y)); if (!h) return; if (st.lv === 'site' && st.mode === 'orbit' && cc.d > 420) return toBldg(h[0].b); toBldg(h[0].b, h[0], Math.min(h[0].hi, Math.max(h[0].lo, h[1])), st.b === h[0].b || st.mode === 'fly'); }
  else if (st.lv === 'unit' && built) { const [o, d] = ray(x, y); const y0 = st.up ? S.FH : 0, t = (y0 - o.y) / d.y; if (st.mode !== 'walk') { const px = (o.x + d.x * t) * 100, pz = (o.z + d.z * t) * 100, r = [...built.units[st.up].rooms, ...built.units[st.up].out].find(r => !r.v && r.r.some(q => px > q[0] && px < q[0] + q[2] && pz > q[1] && pz < q[1] + q[3])); if (r) { view.highlight(r.r, y0); toast(`${r.n} ${r.a.toFixed(1)}㎡`); $$('#rooms button').forEach(b => b.classList.toggle('on', b.dataset.n === r.n)); } } }
}
// 조이스틱
{ const s = $('#pad'), k = $('#knob'); let id = null; const mv = e => { const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .72), y = (e.clientY - r.top - R) / (R * .72); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } wk.vx = x; wk.vy = -y; k.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; kick(); }; s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); acts++; mv(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const off = e => { if (e.pointerId !== id) return; id = null; acts = Math.max(0, acts - 1); wk.vx = wk.vy = 0; k.style.transform = ''; }; s.addEventListener('pointerup', off); s.addEventListener('pointercancel', off); for (const [q, v] of [['#up', 1], ['#dn', -1]]) { const b = $(q); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); wk.up = v; st.ground = 0; acts++; kick(); }); const o = () => { if (wk.up) { wk.up = 0; acts = Math.max(0, acts - 1); } }; b.addEventListener('pointerup', o); b.addEventListener('pointercancel', o); } }

// ── 패널 ──
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); };
const chip = (t, on, fn, c = '') => { const b = el('button', 'chip ' + c + (on ? ' on' : ''), t); b.onclick = fn; return b; };
const row = (...k) => { const r = el('div', 'row'); r.append(...k.flat()); return r; };
const SEA = ['여름', '봄', '겨울', '가을'], SI = { 0: 0, 1: 1, 2: 2, 3: 1 };
function sunBox() { const w = el('div', 'sun'); const on = chip(view.sunOn ? '햇빛 켬' : '햇빛 끔', view.sunOn, () => { view.sunOn = !view.sunOn; view.lights(); view.invalidate(1); ui(); kick(1); }); const r = el('input'); r.type = 'range'; r.min = 6; r.max = 20; r.step = .25; r.value = view.hour; r.setAttribute('aria-label', '시각'); const o = el('output', '', tm(view.hour)); r.oninput = () => { view.hour = +r.value; view.sunOn = true; o.textContent = tm(view.hour); on.classList.add('on'); on.textContent = '햇빛 켬'; view.lights(); kick(1); }; w.append(on, r, o); return w; }
const tm = h => `${String(h | 0).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
function seasonRow() { return row([1, 0, 3, 2].map(s => chip(SEA[s], st.season === s, () => { st.season = s; view.season = SI[s]; world.season(s); view.lights(); ui(); kick(1); }, 'sm'))); }
const setHash = h => { try { history.replaceState(null, '', '#' + h); } catch { } };
const where = () => st.lv === 'site' ? 'site' : st.lv === 'bldg' ? `b-${st.b}` + (st.run ? `-${st.f}-${st.run.i + 1}` : '') : st.lv === 'unit' ? 'u-' + st.ty.toLowerCase() : 'c-' + st.comm;
function route() {
  const h = location.hash.slice(1); let m; if (h === 'site') { toSite('bird'); return true; }
  if (m = h.match(/^b-(\d{3})(?:-(\d+)(?:-(\d+))?)?$/)) { const B = S.byB[m[1]]; if (!B) return false; const f = +m[2], r = f ? B.runs.find(r => f >= r.lo && f <= r.hi && (!m[3] || r.i === m[3] - 1)) : null; toBldg(+m[1], r, r ? f : 0); return true; }
  if (m = h.match(/^u-(\w+)$/)) { const t = TY.find(k => k.toLowerCase() === m[1]); if (t) { st.run = null; toUnit(t, 'orbit'); return true; } }
  if (m = h.match(/^c-(\w+)$/)) if (CL.some(c => c.id === m[1])) { toComm(m[1]); return true; } return false;
}
function ui() {
  setHash(where());
  document.body.dataset.lv = st.lv; document.body.dataset.mode = st.mode; $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.l === st.lv || (b.dataset.l === 'bldg' && st.lv === 'bldg'))); const p = $('#body'), hd = $('#hd'), sub = $('#sub'); const sc = p.scrollTop, same = p.dataset.k === st.lv + st.b + st.ty + st.comm; p.innerHTML = ''; p.dataset.k = st.lv + st.b + st.ty + st.comm; $('#updn').hidden = st.mode !== 'fly'; world.u.uMix.value = st.mix && st.lv !== 'unit' && st.lv !== 'comm' ? 1 : 0;
  if (st.lv === 'site') {
    hd.textContent = '단지 전경'; sub.textContent = '50개 동 · 5,007세대 · 최고 35층'; siteLabels();
    p.append(row(Object.entries(VIEWS).map(([k, v]) => chip(v[0], st.v === k && st.mode === 'orbit', () => toSite(k)))));
    p.append(row(chip('비행', st.mode === 'fly' && !st.ground, () => st.mode === 'fly' && !st.ground ? toSite(null) : (st.ground = 0, toFly()), 'ac'), chip('산책', st.mode === 'fly' && st.ground, () => toStroll(), 'ac'), chip('평형색', st.mix, () => { st.mix ^= 1; ui(); kick(); }), chip('이름표', st.lab, () => { st.lab ^= 1; ui(); kick(); })));
    if (st.mix) p.append(legend()); p.append(sunBox(), seasonRow());
  } else if (st.lv === 'bldg') bldgPanel(p, hd, sub); else if (st.lv === 'unit') unitPanel(p, hd, sub); else commPanel(p, hd, sub);
  p.scrollTop = same ? sc : 0; for (const e of p.querySelectorAll('.row > .on')) { const q = e.parentElement; if (q.scrollWidth > q.clientWidth + 2) q.scrollLeft = e.offsetLeft - q.offsetLeft - (q.clientWidth - e.offsetWidth) / 2; } aim(); labels();
}
function legend() { const L = [['59', '59A'], ['80', '80A'], ['84', '84A'], ['99', '99A'], ['114', '114A'], ['130', '130A'], ['146', '146A'], ['166', '166A'], ['185', '185A'], ['212', '212A'], ['펜트하우스', '234P1'], ['공용', '#']]; return el('div', 'leg', L.map(([n, t]) => `<span><i style="background:${hx(S.tyCol(t))}"></i>${n}</span>`).join('')); }
const nameOf = t => t[0] === '#' || t[0] === '*' ? t.slice(1) : t;
function bldgPanel(p, hd, sub) {
  const b = st.b, B = S.byB[b], rows = D.site.B[b], homes = rows.reduce((a, r) => a + r.reduce((s, [t, l, h]) => s + (/^\d/.test(t) ? /P(1|3|4|5|7)$|130[DE]|212S/.test(t) && h > l && isDup(t) ? 1 : h - l + 1 : 0), 0), 0); hd.textContent = `${b}동`; sub.textContent = `최고 ${B.top}층 · ${rows.length}개 호 라인`; void homes; const i = S.BLD.indexOf(b); siteLabels();
  const mv = d => toBldg(S.BLD[(i + d + S.BLD.length) % S.BLD.length]); p.append(row(chip('‹ 이전 동', 0, () => mv(-1)), chip('다음 동 ›', 0, () => mv(1)), chip('평형색', st.mix, () => { st.mix ^= 1; ui(); kick(); }), chip('비행', st.mode === 'fly', () => { st.ground = 0; toFly(); }, 'ac')));
  const r = st.run, wide = r ? S.RUN.filter(q => q.m === r) : []; const info = el('div', 'pick'); if (r) { const t = nameOf(r.t) + (/\dP/.test(r.t) ? ' 펜트하우스' : ''), n = aspectOf(r); info.innerHTML = `<b>${st.f}층 ${[r, ...wide].map(q => q.i + 1).join('·')}호 라인</b><span>${t}${n ? ' · 거실 ' + n + '향' : ''}</span>`; const ut = tOf(r); if (ut) info.append(chip('이 집 들어가기', 1, () => toUnit(ut, 'walk'), 'go')); else info.append(el('em', '', r.k === 1 ? '공용시설' : '빈 층의 정원')); } else info.innerHTML = '<span>건물이나 표에서 층·호를 고르면 그 자리에 불이 들어옵니다.</span>'; p.append(info);
  const T = el('div', 'tbl'); T.style.setProperty('--n', rows.length); T.append(el('i', 'h', '층'), ...rows.map((_, k) => el('i', 'h', `${k + 1}호`))); for (let f = B.top; f >= 1; f--) { T.append(el('i', 'f', f)); rows.forEach((row, k) => { const q = B.runs.find(r => r.i === k && f >= r.lo && f <= r.hi), o = row.find(([, l, h]) => f >= l && f <= h); if (!q) return T.append(el('i', 'x')); const c = el('button', 'c' + (r && r === own(q) && (st.f === f || (r.k === 3 && f >= r.lo && f <= r.hi)) ? ' on' : '')), t = o ? o[0] : q.t; c.style.background = hx(S.tyCol(t === '=' ? '234P' : t)); c.textContent = t[0] === '#' || t[0] === '*' ? '·' : t === '=' ? '″' : t; c.title = nameOf(t); c.onclick = () => toBldg(b, q, f, 1); T.append(c); }); } p.append(T); $('.tbl .on')?.scrollIntoView({ block: 'nearest' });
}
const isDup = t => /212P[13457]|234P3|130[DE]|212S/.test(t);
const aspectOf = r => tOf(r) ? compass(aspect(r, tOf(r))) : '';
function unitPanel(p, hd, sub) {
  const t = st.ty, a = AR[t], r = st.run, n = aspectOf(r); hd.textContent = `전용 ${t}`; sub.textContent = `${a[1].toFixed(2)}㎡ · ${st.run.b}동 ${st.f}${dupOf(t) ? '–' + (st.f + 1) : ''}층 ${st.run.i + 1}호 라인 · 거실 ${n}향`; const u = UN[t];
  const gi = grpOf(t), pickT = k => { st.run = null; toUnit(k, st.mode === 'walk' ? 'orbit' : st.mode); }; p.append(row(GRP.map(([n, k], i) => chip(n, gi === i, () => gi === i || pickT(k), 'seg'))), row(TY.filter(k => grpOf(k) === gi).map(k => chip(k, k === t, () => pickT(k), 'sm'))));
  p.append(row(chip('입체', st.mode === 'orbit', () => toUnit(t, 'orbit'), 'seg'), chip('평면', st.mode === 'plan', () => toUnit(t, 'plan'), 'seg'), chip('걸어서 보기', st.mode === 'walk', () => toUnit(t, 'walk'), 'seg'), chip(['', '원목 마루', '포세린 타일', '대리석'][st.wood], 0, () => { st.wood = st.wood % 3 + 1; const m = view.mats.f_wood; m.map = [0, view.woodT, view.porcT, view.marbT][st.wood]; m.roughness = [0, .42, .2, .14][st.wood]; m.needsUpdate = true; ui(); kick(); })));
  if (dupOf(t)) p.append(row(LVN.map((n, i) => chip(n, st.mode === 'walk' ? (built.cur > 1.5) === !!i : st.up === i, () => { if (st.mode === 'walk') { built.cur = i ? S.FH : 0; const u = built.units[i]; jump(...(u.rooms.find(q => q.n === (i ? '가족실' : '현관')) || u.rooms.find(q => q.n === '복도' || q.n === '거실(위층)') || u.rooms[0]).c, u.c); ui(); } else { st.up = i; toUnit(t, st.mode, 1); } }, 'seg')), Object.assign(el('span', 'note dim', '두 층을 쓰는 집'), { style: 'align-self:center;margin:0' })));
  const L = runsOf(t), bs = [...new Set(L.map(q => q.b))], sel = (o, v, fn, lb) => { const s = el('select'); s.setAttribute('aria-label', lb); o.forEach(([k, n]) => { const e = el('option', '', n); e.value = k; s.append(e); }); s.value = v; s.onchange = () => fn(s.value); return s; }, go = () => toUnit(t, st.mode, 1); const line = L.filter(q => q.b === r.b); const fl = []; for (let f = r.hi; f >= r.lo; f--) if (!dupOf(t)) fl.push([f, `${f}층${UN[t].xf?.f === f ? ' · 테라스' : ''}`]); else if ((f - r.lo) % 2 === 0) fl.push([f, `${f}–${f + 1}층`]);
  const w = el('div', 'loc'); w.append(sel(bs.map(b => [b, `${b}동`]), r.b, v => { st.run = L.find(q => q.b === +v); go(); }, '동'), sel(line.map(q => [q.id, `${q.i + 1}호 라인`]), r.id, v => { st.run = S.RUN[+v]; go(); }, '호'), sel(fl, st.f, v => { st.f = +v; go(); }, '층'), chip('동에서 보기', 0, () => toBldg(r.b, r, st.f))); const RV = river(t); if (RV) w.append(chip('한강이 트인 집', r === RV && st.f === low(RV, RV.hi, t), () => { st.run = RV; st.f = RV.hi; toUnit(t, 'walk'); jump(...built.units[0].c); const n = aspect(null, t); wk.a = Math.atan2(-(r.fl !== undefined && RV.fl ? -n[0] : n[0]), -n[1]); wk.p = .01; ui(); }, 'ac')); p.append(w);
  const iw = st.mode === 'walk', rl = (iw ? built.units : [built.units[st.up]]).flatMap((u, i) => [...u.rooms.filter(q => q.r.length && !q.v), ...u.out].map(q => ({ ...q, i, lc: u.c, n2: iw && i ? '위 ' + q.n : q.n }))), R = row(rl.map(q => { const b = chip(`${q.n2} <small>${q.a.toFixed(1)}</small>`, 0, () => { if (iw) { if (built.at) built.cur = q.i ? S.FH : 0; jump(...q.c, q.n === '거실·주방' || q.k ? q.lc : null); } else { view.highlight(q.r, st.up ? S.FH : 0); $$('#rooms button').forEach(e => e.classList.toggle('on', e === b)); kick(); } }, 'sm'); b.dataset.n = q.n; return b; })); R.id = 'rooms'; p.append(R, el('p', 'note dim', '방 이름 옆 숫자는 도면에서 벽 안쪽을 잰 넓이(㎡)로, 발코니 확장 부분이 들어 있습니다.'));
  p.append(el('dl', 'spec', [['전용면적', a[1].toFixed(2) + '㎡'], ['공급면적', a[2].toFixed(2) + '㎡'], ['계약면적', a[3].toFixed(2) + '㎡'], ['전체 세대', a[0].toLocaleString() + '세대'], ['일반분양', a[4] ? a[4] + '세대' : gi === 2 ? '자료에 없음' : '없음(조합원)']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''))); if (st.mode === 'walk') p.append(sunBox());
  if (st.mode !== 'walk') { const y = (st.mode === 'plan' ? .1 : 1.2) + (st.up ? S.FH : 0); setLabels([...built.units[st.up].lab.filter(q => q[0] !== '계단').map(([n, x, z]) => [n, x, y, z, 'rm'])]); } else setLabels([]);
}
function commPanel(p, hd, sub) {
  const q = CL.find(c => c.id === st.comm), g = CG.find(k => k[1].includes(q)); hd.textContent = q.n; sub.textContent = q.s; p.append(row(CG.map(k => chip(k[0], k === g, () => k === g || toComm(k[1][0].id), 'seg'))), row(g[1].map(c => chip(c.n, c === q, () => toComm(c.id), 'sm')))); if (!q.sky) p.append(row(chip('입체', st.mode === 'orbit', () => toComm(q.id, 'orbit'), 'seg'), chip('걸어서 보기', st.mode === 'walk', () => toComm(q.id, 'walk'), 'seg')));
  p.append(el('p', 'note', q.d)); p.append(el('p', 'note dim', q.e)); if (q.sky) p.append(sunBox()); setLabels((built.lab || []).filter(() => st.mode !== 'walk').map(([n, x, y, z]) => [n, x, y, z, 'rm']));
}
$('#nav').addEventListener('click', e => { const l = e.target.closest('button')?.dataset.l; if (!l) return; if (l === 'site') toSite('bird'); else if (l === 'bldg') toBldg(st.b || st.run?.b || 115, st.run && st.lv === 'unit' ? st.run : null, st.f); else if (l === 'unit') toUnit(st.ty, 'orbit'); else toComm(st.comm || 'pool2'); sheet(1); });
const sheet = o => { document.body.classList.toggle('fold', !o); setTimeout(() => { labels(); kick(); }, 220); }; $('#grip').onclick = () => sheet(document.body.classList.contains('fold')); $('#info').onclick = () => $('#about').showModal(); $('#about').addEventListener('click', e => { if (e.target.id === 'about' || e.target.closest('[data-x]')) $('#about').close(); }); $('#compass').onclick = () => { if (st.mode === 'orbit' && st.lv !== 'unit') goto({ th: Math.atan2(-S.NORTH[0], -S.NORTH[1]) }); };
{ const h = $('header'); if ($('.cx')) { h.classList.add('sw'); h.addEventListener('click', e => { if (!e.target.closest('a')) h.classList.toggle('open'); }); cv.addEventListener('pointerdown', () => h.classList.remove('open')); } }
addEventListener('resize', () => { lens(); kick(1); });
const load = p => { $('#bar').style.width = Math.round(p * 100) + '%'; };
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
async function boot() {
  const [ground, around, h] = await Promise.all([img(D.img.ground), img(D.img.around), img(D.img.h)]); load(.15); await new Promise(r => setTimeout(r)); world = new World(view, { ground, around, h }, load); await world.build(); window.__app = { can, D, CL, CG, V: view, st, world, cc, wk, S, toSite, toBldg, toUnit, toComm, toFly, toStroll, jump, aim, labels, built: () => built, stop: () => { cancelAnimationFrame(raf); raf = 1; } };
  view.season = 1; if (!route()) { toSite('bird', 1); cc.d *= 1.35; cc.th -= .5; goto(VIEWS.bird[1]()); } addEventListener('hashchange', route);
  load(1); $('#load').classList.add('off'); setTimeout(() => { $('#load').hidden = true; }, 700);
}
boot().catch(e => { console.error(e); $('#lp').textContent = '3D 화면을 시작하지 못했습니다. ' + (e?.message || e); });
void H;
