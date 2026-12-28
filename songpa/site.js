// 단지 전체: 지형(배치도의 레벨), 바닥 무늬(배치도를 재질별로 읽은 지도), 데크·선큰·나무·도로·주변 건물
import { Geo, plateExt, buildingLevels, roofGeo, baseGeo, lintels, KIND, FH } from './ext.js';
const hex = h => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(h >> 16), f(h >> 8 & 255), f(h & 255)]; };
const K = 6.17, px = (x, z) => [(x - 1350) / K, (z - 740) / K], rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(91);
// 2층 높이 데크(배치도의 주황)와 아래로 뚫린 곳. 좌표는 2단지 배치도 픽셀
const DECKS = [
  [42, [[934, 132, 1072, 171], [870, 276, 934, 367], [934, 300, 1020, 367], [1020, 349, 1075, 367]]],
  [41, [[1420, 414, 1582, 468], [1512, 468, 1582, 558], [1409, 430, 1423, 556], [1345, 556, 1423, 650], [1423, 620, 1531, 650]]],
  [44, [[938, 600, 1100, 626], [1053, 626, 1100, 714], [825, 724, 938, 800], [938, 782, 1055, 848]]],
  [44, [[1608, 975, 1647, 1090], [1647, 1029, 1828, 1046], [1738, 1046, 1828, 1112], [1738, 1112, 1762, 1235], [1646, 1046, 1668, 1206], [1612, 1206, 1762, 1269], [1762, 1235, 1828, 1269], [1668, 1200, 1738, 1206]]],
  [47, [[1085, 1040, 1153, 1090], [1012, 1090, 1210, 1107], [1086, 1107, 1107, 1240], [1107, 1175, 1242, 1240], [1210, 1088, 1242, 1175]]]];
const VOIDS = [[41, 36.1, 1423, 540, 1512, 620], [44, 39.1, 988, 627, 1052, 698], [44, 39.1, 1668, 1090, 1738, 1200], [47, 43, 1107, 1107, 1210, 1175]];
const PERG = [[1668, 1046, 1738, 1200, 47.05], [1107, 1107, 1210, 1175, 50.05]];
const PUBLIC = [[690, 198, 775, 265, 9], [815, 240, 887, 355, 11], [697, 710, 805, 855, 14], [805, 598, 890, 673, 10], [698, 918, 750, 978, 7], [820, 898, 893, 978, 9], [699, 1030, 793, 1100, 9], [701, 1158, 775, 1220, 9], [826, 1133, 893, 1205, 10], [1350, 168, 1495, 278, 62]];
const s2 = (x, z) => [((x * 1.5995 - 783.03) - 1350) / K, ((z * 1.5995 - 650.47) - 740) / K];

export class Site {
  constructor(D, P, F, U) {
    this.D = D; this.P = P; this.F = F; this.U = U; const [X, Z, S, nx, nz] = D.grid; this.g = { X, Z, S, nx, nz }; const h = this.h = Float32Array.from(D.h, v => v / 20 + 36);
    this.pos = { ...D.pos, PD: [D.pos[101][0] - 2.7, D.pos[101][1] - 2.2, 76.5, 53] }; this.lev = { ...D.lev, PD: 39 };
    // 건물·데크 자리는 도면 레벨로 고르고, 선큰은 판다
    const set = (x0, z0, x1, z1, v, e = .4) => { for (let j = Math.ceil((z0 - e - Z) / S); j <= (z1 + e - Z) / S; j++) for (let i = Math.ceil((x0 - e - X) / S); i <= (x1 + e - X) / S; i++) if (i >= 0 && j >= 0 && i < nx && j < nz) h[j * nx + i] = v; };
    // 1층이 땅과 만나는 쪽(단면도): 그 바깥 6m를 1층 레벨로
    const SIDE = { 201: 'WS', 202: 'NESW', 203: 'WS', 204: 'NESW', 205: 'WS', 206: 'WNS', 207: 'NWS', 208: 'NESW', 209: 'WS', 210: 'SW', 211: 'SW', 212: 'NESW', 213: 'NESW', 214: 'WN', 215: 'NESW', 216: '', 217: 'NESW', 218: 'NESW', 219: 'WNS', K: 'NESW', WC: 'NESW', PD: 'NESW' };
    for (const b in this.pos) if (SIDE[b] !== undefined) { const [x, z, w, d] = this.pos[b], l = this.lev[b] - .06, m = 4; const q = SIDE[b]; if (q.includes('N')) set(x, z - m, x + w, z, l, 0); if (q.includes('S')) set(x, z + d, x + w, z + d + m, l, 0); if (q.includes('W')) set(x - m, z, x, z + d, l, 0); if (q.includes('E')) set(x + w, z, x + w + m, z + d, l, 0); }
    for (const [l, R] of DECKS) for (const [a, b, c, d] of R) set(...px(a, b), ...px(c, d), l - .06, .8);
    this.smooth(); for (const b in this.pos) { const [x, z, w, d] = this.pos[b], l = this.lev[b]; for (let j = Math.ceil((z + 1 - Z) / S); j <= (z + d - 1 - Z) / S; j++) for (let i = Math.ceil((x + 1 - X) / S); i <= (x + w - 1 - X) / S; i++) h[j * nx + i] = Math.min(h[j * nx + i], l - .25); }
    for (const [l, b, x0, z0, x1, z1] of VOIDS) set(...px(x0, z0), ...px(x1, z1), b, -.2);
  }
  smooth() { const { nx, nz } = this.g, h = this.h; for (let k = 0; k < 1; k++) { const o = h.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; h[q] = o[q] * .5 + (o[q - 1] + o[q + 1] + o[q - nx] + o[q + nx]) * .125; } } }
  height(x, z) { const { X, Z, S, nx, nz } = this.g; const u = Math.min(nx - 1.001, Math.max(0, (x - X) / S)), v = Math.min(nz - 1.001, Math.max(0, (z - Z) / S)), i = u | 0, j = v | 0, a = u - i, b = v - j, h = this.h, q = j * nx + i; return (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + nx] * (1 - a) + h[q + nx + 1] * a) * b; }
  // 한 동의 층별 외관. rot: 204동
  building(b) {
    const floors = this.F[b], lev = this.lev[b], L = buildingLevels(b, floors, lev), kind = KIND[b], [x, z, w, d] = this.pos[b], rot = b === '204', W = rot ? d : w, D = rot ? w : d, fs = Object.keys(floors).map(Number).sort((a, b) => a - b), out = [];
    fs.forEach((f, i) => { const p = this.P[floors[f]], up = fs[i + 1] && this.P[floors[fs[i + 1]]], g = new Geo(), ff = f === 1 && b !== 'PD'; g.add(plateExt(floors[f], p, this.U, kind, ff), 0, 0, 0, rot, W); if (p.oz) g.add(lintels(p, up, kind), 0, 0, 0, rot, W); out.push({ f, y: L[f], g }); });
    const top = fs[fs.length - 1], p = this.P[floors[top]], fh = b === 'PD' ? 4.5 : FH, ty = L[top] + fh, roof = new Geo(); if (b === 'PD') this.podiumRoof(roof); else if (b === 'K' || b === 'WC') this.pavRoof(roof, b, W, D); else roof.add(roofGeo(b, p, ty, W, D, kind), 0, 0, 0, rot, W);
    const base = new Geo(); if (b !== 'PD' && b !== '101' && b !== '102') base.add(baseGeo(b, p, W, D), 0, 0, 0, rot, W); else if (b === 'PD') base.box('s', -.2, -6, -.2, 76.7, -.02, 53.2, [.55, .55, .53]);
    return { b, x, z, w, d, rot, W, floors: out, roof: { y: b === 'K' || b === 'WC' ? lev + 3.6 : ty, g: roof }, base: { y: lev, g: base }, kind, top, L, lev };
  }
  podiumRoof(g) { // 3층 데크(주황)와 공연장·피트니스 상부
    const dk = hex(0xa8998a), W = [.85, .85, .83]; for (const [a, b, c, d] of [[-1.2, .8, 34, 13.3], [45.5, .8, 78, 13.3], [34, -.6, 45.5, 13.3], [-1.2, 13.3, 34, 35.6], [45.5, 13.3, 78, 40.7], [19.5, 35.6, 34, 52.4], [34, 40.7, 78, 52.4]]) { g.box('s', a, -.4, b, c, .02, d, W); g.flat('dk', a, b, c, d, .06, dk); }
    for (const [f, a, b, l] of [['N', -1.2, 78, .9], ['S', 19.5, 78, 52.3], ['E', .9, 52.3, 77.9], ['W', .9, 35.6, -1.1]]) g.wall('rl', f, a, b, l, .05, 1.2, [1, 1, 1], [0, 0, b - a, 0, b - a, 1.12, 0, 1.12]);
    g.box('py', -.6, -9, 35.4, 19.7, 1.7, 53.2, [1, 1, 1], 0); g.flat('gr', 0, 36, 19, 52.6, 1.75, hex(0xb9c581)); g.box('s', -.8, 1.7, 35.2, 19.9, 1.95, 35.5, [.5, .5, .5]);
    g.box('s', 46.6, 3.3, .8, 73.2, 3.6, 10.8, W); g.flat('gr', 47, 1.2, 72.8, 10.4, 3.64, hex(0xb9c581)); for (const [f, a, b, l] of [['N', 46.8, 73, 1], ['S', 46.8, 73, 10.6], ['E', 1, 10.6, 73], ['W', 1, 10.6, 46.8]]) g.win(f, a, b, l, .05, 3.3, .4, 1);
    for (const [x, z, w, d] of [[22, 30, 9, 3], [58, 42.5, 7, 2.5], [48, 20, 2.5, 14], [22, 44, 8, 5]]) { g.box('s', x, .05, z, x + w, .5, z + d, W); g.box('gr', x + .2, .45, z + .2, x + w - .2, .95, z + d - .2, hex(0x8aa04c)); }
  }
  pavRoof(g, b, W, D) { const e = b === 'WC' ? 1.3 : .25, w = [.86, .86, .85]; const v = b === 'WC' ? [5, 5.1, 11.1, 10.9] : null; const R = v ? [[-e, -e, W + e, v[1]], [-e, v[3], W + e, D + e], [-e, v[1], v[0], v[3]], [v[2], v[1], W + e, v[3]]] : [[-e, -e, W + e, D + e]]; for (const r of R) { g.box('s', r[0], -.55, r[1], r[2], 0, r[3], w); g.flat(b === 'WC' ? 'gr' : 's', r[0] + .3, r[1] + .3, r[2] - .3, r[3] - .3, .03, hex(b === 'WC' ? 0x9db04a : 0xe4ddd0)); } if (b === 'K') { g.box('s', 3.4, 0, 5, 11, .25, 20.5, w); g.flat('gr', 3.7, 5.3, 10.7, 20.2, .28, hex(0x9db04a)); } }
  // 데크·선큰·퍼걸러
  decks() {
    const g = new Geo(), wt = [.86, .86, .84], dk = hex(0xa29488);
    for (const [l, R] of DECKS) for (const [a, b, c, d] of R) { const [x0, z0] = px(a, b), [x1, z1] = px(c, d), y = l + 3.05; g.box('s', x0, y - .5, z0, x1, y - .02, z1, wt); g.flat('dk', x0, z0, x1, z1, y, dk); for (let x = x0 + 1.2; x < x1; x += 8) for (let z = z0 + 1.2; z < z1; z += 8) g.box('s', x - .25, l - .3, z - .25, x + .25, y - .5, z + .25, [.33, .35, .38], 0);
      const n = Math.max(1, Math.floor((x1 - x0) * (z1 - z0) / 60)); for (let i = 0; i < n; i++) { const cx = x0 + 1.4 + rnd() * Math.max(.1, x1 - x0 - 2.8), cz = z0 + 1.4 + rnd() * Math.max(.1, z1 - z0 - 2.8), s = Math.min(1.1, (x1 - x0) / 3, (z1 - z0) / 3); g.box('s', cx - s, y, cz - s, cx + s, y + .4, cz + s, wt); g.box('gr', cx - s + .12, y + .35, cz - s + .12, cx + s - .12, y + .8, cz + s - .12, hex(0x88a04a)); } }
    // 난간: 다른 데크 조각과 맞닿지 않는 변에만
    for (const [l, R] of DECKS) for (const q of R) { const y = l + 3.05, inR = (x, z) => R.some(r => r !== q && x > r[0] - 1 && x < r[2] + 1 && z > r[1] - 1 && z < r[3] + 1) || Object.values(this.pos).some(p => { const X = 1350 + p[0] * K, Z = 740 + p[1] * K; return x > X - 4 && x < X + p[2] * K + 4 && z > Z - 4 && z < Z + p[3] * K + 4; }); for (const [f, a, b, c] of [['N', q[0], q[2], q[1]], ['S', q[0], q[2], q[3]], ['W', q[1], q[3], q[0]], ['E', q[1], q[3], q[2]]]) { const h = f === 'N' || f === 'S', st = 6; for (let t = a; t < b - 1; t += st) { const e = Math.min(b, t + st), m = (t + e) / 2; if (inR(h ? m : c, h ? c : m)) continue; const [p0] = h ? px(t, 0) : [px(0, t)[1]], [p1] = h ? px(e, 0) : [px(0, e)[1]], L = h ? px(0, c)[1] : px(c, 0)[0]; g.wall('rl', f, p0, p1, L, y, y + 1.15, [1, 1, 1], [t / K, 0, e / K, 0, e / K, 1.12, t / K, 1.12]); } } }
    for (const [l, b, a, c, d, e] of VOIDS) { const [x0, z0] = px(a, c), [x1, z1] = px(d, e), col = [.7, .69, .65]; g.wall('s', 'S', x0, x1, z0, b - .3, l, col); g.wall('s', 'N', x0, x1, z1, b - .3, l, col); g.wall('s', 'E', z0, z1, x0, b - .3, l, col); g.wall('s', 'W', z0, z1, x1, b - .3, l, col); g.flat('dk', x0, z0, x1, z1, b + .02, dk); g.win('S', x0 + 1, x1 - 1, z0 + .05, b, b + 3.2, .3, 1); g.win('E', z0 + 1, z1 - 1, x0 + .05, b, b + 3.2, .6, 1); const w = x1 - x0, h = z1 - z0; g.box('s', x0 + w * .3, b, z0 + h * .35, x0 + w * .75, b + .4, z0 + h * .7, wt); g.box('gr', x0 + w * .3 + .2, b + .35, z0 + h * .35 + .2, x0 + w * .75 - .2, b + .8, z0 + h * .7 - .2, hex(0x86a044));
      for (const [f, p, q, m] of [['N', x0, x1, z0], ['S', x0, x1, z1], ['W', z0, z1, x0], ['E', z0, z1, x1]]) g.wall('rl', f, p, q, m, l, l + 1.15, [1, 1, 1], [0, 0, q - p, 0, q - p, 1.12, 0, 1.12]);
      const n = 26, r = (l - b) / n; for (let i = 0; i < n; i++) g.box('s', x0 + .6 + i * .3, b, z1 - 2.4, x0 + .9 + i * .3, b + (i + 1) * r, z1 - .5, [.75, .74, .7], 0); }
    for (const [a, b, c, d, y] of PERG) { const [x0, z0] = px(a, b), [x1, z1] = px(c, d); for (let z = z0 + .6; z < z1; z += 1.5) g.box('s', x0, y - .45, z, x1, y - .1, z + .16, wt); }
    for (const [a, b, c, d, h] of PUBLIC) { const [x0, z0] = s2(a, b), [x1, z1] = s2(c, d), y = this.height((x0 + x1) / 2, (z0 + z1) / 2); if (h > 40) { g.box('gh', x0, y, z0, x1, y + h, z1, [1, 1, 1], 0); g.flat('gr', x0 + 1, z0 + 1, x1 - 1, z1 - 1, y + .3, hex(0xa9bb6c)); continue; } g.box('cx', x0, y - 5, z0, x1, y + h, z1, [.93, .94, .92], 0); g.flat('gr', x0 + 1, z0 + 1, x1 - 1, z1 - 1, y + h + .05, hex(0xc4cf96)); }
    // 상징광장 조형물(웰컴센터 앞)
    { const [x0, z0] = px(1023, 1328), [x1, z1] = px(1075, 1386), y = this.height((x0 + x1) / 2, (z0 + z1) / 2); g.box('s', x0, y - .5, z0, x1, y + .45, z1, wt); g.box('gr', x0 + .5, y + .4, z0 + .5, x1 - .5, y + .75, z1 - .5, hex(0xaebf62)); }
    return g;
  }
  terrain() {
    const { X, Z, S, nx, nz } = this.g, n = nx * nz, p = new Float32Array(n * 3), I = [], h = this.h; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; p[q * 3] = X + i * S; p[q * 3 + 1] = h[q]; p[q * 3 + 2] = Z + j * S; if (i < nx - 1 && j < nz - 1) I.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1); } return { p, i: I };
  }
  // 주변 시가지(종합배치도의 흰 건물 덩어리)
  context(T) {
    const P = [], N = [], I = [], C = []; const hgt = (x, z) => this.outer(x, z);
    for (const q of this.D.ctx) { const h = q[0] * (.8 + .45 * rnd()), pts = []; for (let i = 1; i < q.length; i += 2) pts.push([q[i], q[i + 1]]); let ar = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }); if (ar < 0) pts.reverse(); const c = pts.reduce((a, b) => [a[0] + b[0] / pts.length, a[1] + b[1] / pts.length], [0, 0]); if (c[0] > this.g.X && c[0] < 112 && c[1] > this.g.Z && c[1] < 118) continue; const y0 = hgt(...c) - 2, y1 = y0 + 2 + h, v = .3 + rnd() * .08;
      pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, s = P.length / 3; P.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); for (let k = 0; k < 4; k++) { N.push(dz / L, 0, -dx / L); C.push(v, v, v * .99); } I.push(s, s + 2, s + 1, s, s + 3, s + 2); });
      const s = P.length / 3; pts.forEach(a => { P.push(a[0], y1, a[1]); N.push(0, 1, 0); C.push(v * 1.05, v * 1.05, v * 1.03); }); for (const f of T.ShapeUtils.triangulateShape(pts.map(a => new T.Vector2(a[0], a[1])), [])) I.push(s + f[0], s + f[2], s + f[1]); }
    return { p: P, n: N, c: C, i: I };
  }
  outer(x, z) { const { X, Z, S, nx, nz } = this.g; return this.height(Math.min(X + (nx - 2) * S, Math.max(X + S, x)), Math.min(Z + (nz - 2) * S, Math.max(Z + S, z))); }
  trees() { // [x, y, z, 크기, 색]
    const o = [], hit = (x, z, m) => Object.values(this.pos).some(([a, b, w, d]) => x > a - m && x < a + w + m && z > b - m && z < b + d + m) || DECKS.some(([, R]) => R.some(r => { const [a, b] = px(r[0], r[1]), [c, d] = px(r[2], r[3]); return x > a - 1.4 && x < c + 1.4 && z > b - 1.4 && z < d + 1.4; }));
    const G = [0x5b7638, 0x6b8540, 0x4e6a35, 0x7f9549, 0x5f7a48].map(hex), W = [hex(0x93724a), hex(0xb6c45c), hex(0xa6b95a)];
    for (const [x, z, r, w] of this.D.trees) if (!hit(x, z, 1.6)) o.push([x, this.height(x, z), z, Math.max(.75, Math.min(1.35, r / 3.2)) * (.9 + rnd() * .3), w ? W[(rnd() * 3) | 0] : G[(rnd() * 5) | 0]]);
    // 가로수: 단지 둘레 도로변
    const line = (x0, z0, x1, z1, st) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / st); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n + rnd() - .5, z = z0 + (z1 - z0) * i / n + rnd() - .5; if (!hit(x, z, 1)) o.push([x, this.outer(x, z), z, .85 + rnd() * .3, G[(rnd() * 5) | 0]]); } };
    line(...px(752, 160), ...px(756, 1390), 9); line(...px(790, 1408), ...px(1940, 1408), 9); line(...px(1800, 60), ...px(1960, 1370), 9); line(...px(1080, 62), ...px(1760, 40), 9); line(...px(690, -20), ...px(1250, -34), 9); line(...px(700, 60), ...px(706, 1400), 10); line(...px(1040, 1450), ...px(1960, 1450), 8); line(...px(280, 1450), ...px(1000, 1450), 9);
    // 오금공원 숲(동쪽 산자락)
    for (let i = 0; i < 260; i++) { const x = 190 + rnd() * 110, z = -190 + rnd() * 330; o.push([x, 38 + Math.max(0, x - 185) * .16, z, 1.1 + rnd() * .7, G[(rnd() * 5) | 0]]); }
    return o;
  }
  people() { const o = [], c = [0x2f3336, 0xb65a44, 0xd9d5cc, 0x4d6b86, 0x7a4f63, 0xc99b52, 0x3f5b4a].map(hex); const A = [[760, 60, 1960, 1400, 150], [690, -400, 1260, 0, 34]]; for (const [a, b, d, e, n] of A) for (let k = 0, t = 0; k < n && t < n * 9; t++) { const [x, z] = px(a + rnd() * (d - a), b + rnd() * (e - b)); const id = this.label ? this.label(x, z) : 1; if (id !== 1 && id !== 2 || Object.values(this.pos).some(([p, q, w, h]) => x > p - .5 && x < p + w + .5 && z > q - .5 && z < q + h + .5)) continue; o.push([x, this.height(x, z), z, .94 + rnd() * .12, c[(rnd() * 7) | 0], rnd() * 6.3]); k++; } return o; }
  cars() { const o = [], c = [0xe8e8e6, 0x2b2e31, 0x9aa0a4, 0x5b6f84, 0xb8b9b6, 0x7c2f2a].map(hex), L = (x0, z0, x1, z1, st, off) => { const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / st), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { if (rnd() < .35) continue; const t = (i + rnd() * .5) / n, s = rnd() < .5 ? 1 : -1, x = x0 + (x1 - x0) * t + Math.cos(a) * off * s, z = z0 + (z1 - z0) * t - Math.sin(a) * off * s; o.push([x, this.outer(x, z), z, 1, c[(rnd() * 6) | 0], a + (s > 0 ? 0 : Math.PI)]); } };
    L(...px(718, 40), ...px(724, 1410), 17, 1.8); L(...px(740, 1430), ...px(1980, 1430), 17, 1.8); L(...px(1880, 60), ...px(1985, 1360), 18, 1.8); L(...px(300, 0), ...px(1830, -10), 18, 1.8); return o; }
}
