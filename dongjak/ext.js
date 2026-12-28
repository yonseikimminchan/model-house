// 동작구수방사 외관: 층 평면(plates)의 외벽·창을 읽어 단지 모형 사진의 외장(짙은 갈회색·남색·암녹 유리, 밝은 회베이지 틀)을 면마다 입힌다.
export const FH = 2.9;                        // 층고는 자료에 없어 2.9m로 추정
export const CM = .01, hex = h => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(h >> 16), f(h >> 8 & 255), f(h & 255)]; };
export const W1 = [1, 1, 1], WHT = hex(0xf1f1ee), GRY = hex(0xa9adb0), DECK = hex(0xa97f55), DARK = hex(0x55595c), BEI = hex(0xc8c2b3), GREEN = [0x6f8f3e, 0x84a24a, 0x5f7f3a, 0x97b052].map(hex);
export const lev = f => f <= 1 ? .15 : f === 2 ? 4.2 : 7.4 + (f - 3) * FH;   // 1층 바닥은 지반보다 15cm 위, 1층 4.2m · 2층 3.2m · 기준층 2.9m (추정)
export const levels = F => { const o = {}; for (const f of Object.keys(F).map(Number)) o[f] = lev(f); return o; };
export const FIN = {
  101: { n: '갈회색 패널 + 회베이지 틀', d: '3호 끝벽은 암녹색 유리, 2·4호 끝벽은 밝은 갈회색 패널, 나머지는 짙은 갈회색에 회베이지 격자입니다' },
  102: { n: '남색·흑갈색 패널 + 회베이지 틀', d: '4호는 철길·한강 쪽(북서), 2호는 남동쪽을 봅니다. 단지에서 가장 높은 35층입니다' },
  103: { n: '남색·흑갈색 패널 + 회베이지 틀', d: '2·4호가 한강 쪽(북서)을 보고, 32층 스카이라운지와 32–33층 게스트하우스가 있습니다' },
  104: { n: '군관사 · 겉모습만', d: '분양도 임대도 하지 않는 군 관사입니다. 평면 자료가 없어 외관만 세웠습니다' },
  105: { n: '군관사 · 겉모습만', d: '분양도 임대도 하지 않는 군 관사입니다. 평면 자료가 없어 외관만 세웠습니다' },
};
export class Geo {
  constructor() { this.g = {}; }
  b(k) { return this.g[k] || (this.g[k] = { p: [], n: [], u: [], c: [], i: [] }); }
  quad(k, a, b, c, d, n, uv, col = W1) { const g = this.b(k), s = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { g.n.push(n[0], n[1], n[2]); g.c.push(col[0], col[1], col[2]); } g.u.push(...uv); g.i.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  wall(k, f, a, b, l, y0, y1, col, uv) { const F = { S: [[a, l], [b, l], [0, 0, 1], a, b], N: [[b, l], [a, l], [0, 0, -1], -b, -a], E: [[l, b], [l, a], [1, 0, 0], -b, -a], W: [[l, a], [l, b], [-1, 0, 0], a, b] }[f], [p, q, n, u0, u1] = F; this.quad(k, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n, uv || [u0, y0, u1, y0, u1, y1, u0, y1], col); }
  // 임의 방향 벽: (x0,z0)→(x1,z1)로 갈 때 바깥은 진행 방향의 왼쪽(sg=1) 또는 오른쪽(-1)
  wallP(k, x0, z0, x1, z1, y0, y1, sg = 1, col, uv) { const L = Math.hypot(x1 - x0, z1 - z0); if (L < .01) return; const dx = (x1 - x0) / L, dz = (z1 - z0) / L, n = [-dz * -sg, 0, dx * -sg]; if (sg > 0) this.quad(k, [x1, y0, z1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z1], n, uv || [0, y0, L, y0, L, y1, 0, y1], col); else this.quad(k, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, uv || [0, y0, L, y0, L, y1, 0, y1], col); }
  flat(k, x0, z0, x1, z1, y, col, down) { down ? this.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], [x0, z0, x1, z0, x1, z1, x0, z1], col) : this.quad(k, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0, z1, x1, z1, x1, z0, x0, z0], col); }
  box(k, x0, y0, z0, x1, y1, z1, col, bot = 1) { for (const [f, a, b, l] of [['S', x0, x1, z1], ['N', x0, x1, z0], ['E', z0, z1, x1], ['W', z0, z1, x0]]) this.wall(k, f, a, b, l, y0, y1, col); this.flat(k, x0, z0, x1, z1, y1, col); if (bot) this.flat(k, x0, z0, x1, z1, y0, col, 1); }
  boxP(k, cx, cz, w, d, a, y0, y1, col) { const c = Math.cos(a), s = Math.sin(a), P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [cx + x * c - z * s, cz + x * s + z * c]); for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; this.wallP(k, p[0], p[1], q[0], q[1], y0, y1, 1, col); } this.quad(k, [P[3][0], y1, P[3][1]], [P[2][0], y1, P[2][1]], [P[1][0], y1, P[1][1]], [P[0][0], y1, P[0][1]], [0, 1, 0], [0, d, w, d, w, 0, 0, 0], col); }
  tri(k, t, y, col, down, s = CM, ox = 0, oz = 0) { const g = this.b(k), n0 = g.p.length / 3, [v, ix] = t; for (let i = 0; i < v.length; i += 2) { const x = v[i] * s + ox, z = v[i + 1] * s + oz; g.p.push(x, y, z); g.n.push(0, down ? -1 : 1, 0); g.u.push(x, z); g.c.push(...(col || W1)); } for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], A = (v[b * 2] - v[a * 2]) * (v[c * 2 + 1] - v[a * 2 + 1]) - (v[b * 2 + 1] - v[a * 2 + 1]) * (v[c * 2] - v[a * 2]); (A < 0) !== !!down ? g.i.push(n0 + a, n0 + b, n0 + c) : g.i.push(n0 + a, n0 + c, n0 + b); } }
  // 삼각형 묶음의 테두리(바깥 고리와 구멍)를 따라가며 부른다
  rings(t, fn, s = CM) { const [v, , e] = t; let a = 0; e.forEach((q, r) => { let A = 0; for (let i = a; i < q; i++) { const j = i + 1 < q ? i + 1 : a; A += v[i * 2] * v[j * 2 + 1] - v[j * 2] * v[i * 2 + 1]; } const cw = A > 0; for (let i = a; i < q; i++) { const j = i + 1 < q ? i + 1 : a; fn(v[i * 2] * s, v[i * 2 + 1] * s, v[j * 2] * s, v[j * 2 + 1] * s, (r === 0) === cw ? 1 : -1, r); } a = q; }); }
  cyl(k, cx, cz, r, y0, y1, col, n = 18) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, m = (a + b) / 2; this.quad(k, [cx + Math.cos(b) * r, y0, cz + Math.sin(b) * r], [cx + Math.cos(a) * r, y0, cz + Math.sin(a) * r], [cx + Math.cos(a) * r, y1, cz + Math.sin(a) * r], [cx + Math.cos(b) * r, y1, cz + Math.sin(b) * r], [Math.cos(m), 0, Math.sin(m)], [0, y0, r * .35, y0, r * .35, y1, 0, y1], col); } }
  win(f, a, b, l, y0, y1, seed, kind = 0) { this.wall('gl', f, a, b, l, y0, y1, [(b - a) / 32, seed, kind], [0, y0, b - a, y0, b - a, y1, 0, y1]); }
  winP(x0, z0, x1, z1, y0, y1, seed, kind = 1, sg = 1) { const L = Math.hypot(x1 - x0, z1 - z0); if (L > .1) this.wallP('gl', x0, z0, x1, z1, y0, y1, sg, [Math.min(1, L / 32), seed, kind], [0, y0, L, y0, L, y1, 0, y1]); }
  add(o, x, y, z) { for (const k in o.g) { const s = o.g[k], g = this.b(k), n0 = g.p.length / 3; for (let i = 0; i < s.p.length; i += 3) { g.p.push(s.p[i] + x, s.p[i + 1] + y, s.p[i + 2] + z); g.n.push(s.n[i], s.n[i + 1], s.n[i + 2]); } for (const v of s.u) g.u.push(v); for (const v of s.c) g.c.push(v); for (const v of s.i) g.i.push(v + n0); } }
}
export const h01 = (a, b, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
export function blob(g, x, y, z, r, col, sd) { const n = 7, m = 4, P = []; for (let a = 0; a <= m; a++) for (let b = 0; b <= n; b++) { const t = a / m * Math.PI, p = b % n / n * Math.PI * 2 + a * .4, q = r * (.82 + .3 * h01(b % n, a, sd)), s = Math.sin(t), v = [s * Math.cos(p), Math.cos(t), s * Math.sin(p)]; P.push([x + v[0] * q, y + v[1] * q * .85, z + v[2] * q, v, b * .5, a * .5]); }
  const o = g.b('gr'); for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { const i = a * (n + 1) + b, L = [P[i], P[i + n + 1], P[i + n + 2], P[i + 1]], s = o.p.length / 3, c = .72 + .5 * (1 - a / m); for (const v of L) { o.p.push(v[0], v[1], v[2]); o.n.push(...v[3]); o.u.push(v[4], v[5]); o.c.push(col[0] * c, col[1] * c, col[2] * c); } o.i.push(s, s + 2, s + 1, s, s + 3, s + 2); } }
export function tree(g, x, y, z, s, col) { g.box('s', x - .06 * s, y, z - .06 * s, x + .06 * s, y + 1.5 * s, z + .06 * s, hex(0x7a5c44), 0); for (let i = 0; i < 4; i++) { const a = i * 2.1 + x, q = i ? .55 * s : 0; blob(g, x + Math.cos(a) * q, y + (1.75 + (i % 3) * .32) * s, z + Math.sin(a) * q, .66 * s, col || GREEN[(i + (x * 7 | 0) & 3)], i); } }
// 화단: 흰 턱 + 관목 + 작은 나무
export function bed(g, x0, z0, x1, z1, y, o = {}) { const h = o.h ?? .35; g.box('s', x0, y, z0, x1, y + h, z1, o.col || WHT, 0); g.box('gr', x0 + .08, y + h - .02, z0 + .08, x1 - .08, y + h + .28, z1 - .08, GREEN[(o.sd | 0) & 3], 0); const L = Math.max(x1 - x0, z1 - z0), v = x1 - x0 > z1 - z0, st = o.st || 2.4, n = o.n ?? Math.floor(L / st); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = v ? x0 + (x1 - x0) * t : (x0 + x1) / 2, z = v ? (z0 + z1) / 2 : z0 + (z1 - z0) * t; if (h01(x, z) < (o.p ?? .85)) tree(g, x, y + h, z, (o.s || .8) * (.85 + .3 * h01(z, x))); } }


// 임의의 두 점을 잇는 각재(트러스·난간)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export function beam(g, k, p, q, w, h, col) { const d = nrm(q.map((v, i) => v - p[i])), s = nrm(Math.abs(d[1]) > .98 ? [1, 0, 0] : cross(d, [0, 1, 0])), u = cross(s, d), at = (o, a, b) => o.map((v, i) => v + s[i] * a * w / 2 + u[i] * b * h / 2), L = Math.hypot(...q.map((v, i) => v - p[i])); for (const [a, b, c, e, n] of [[-1, 1, 1, 1, u], [1, -1, -1, -1, u.map(v => -v)], [1, 1, 1, -1, s], [-1, -1, -1, 1, s.map(v => -v)]]) g.quad(k, at(p, a, b), at(p, c, e), at(q, c, e), at(q, a, b), n, [0, 0, w, 0, w, L, 0, L], col); }
// 도면 방향을 동 안의 방향으로 옮긴다
const OPD = { I: 'NESW', FX: 'NWSE', FY: 'SENW', R: 'SWNE', C: 'ESWN', A: 'WNES', T: 'WSEN', N: 'ENWS' };
const turn = (op, d) => OPD[op]['NESW'.indexOf(d)];
const BACK = { N: 'S', S: 'N', E: 'W', W: 'E' };
// 외벽 한 면이 어느 세대의 어느 면인지
const face = (p, F, m, l) => { let r = null, e = 60; const h = F === 'N' || F === 'S'; for (const [i, u] of p.units.entries()) { const t = p.uo?.[p.no[i]]; if (!t) continue; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < t[2][0]; k++) { x0 = Math.min(x0, t[0][k * 2]); x1 = Math.max(x1, t[0][k * 2]); z0 = Math.min(z0, t[0][k * 2 + 1]); z1 = Math.max(z1, t[0][k * 2 + 1]); } const x = h ? m : l, z = h ? l : m, d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); if (d < e) { e = d; r = { u, no: +p.no[i], x: Math.abs(l - (F === 'N' ? z0 : F === 'S' ? z1 : F === 'W' ? x0 : x1)), d: 'NESW'.split('').find(q => turn(u[1], q) === F) }; } } return r; };
// 외장 무늬. m: 바탕 재질, h: 몇 층마다 가로띠, v: 창 사이 세로띠, e: 양끝 세로띠 폭, w: 창 둘레 재질
const PAT = {
  st: { m: 'w_st' }, core: { m: 'w_lg' }, ret: { m: 'w_gg' }, end: { m: 'w_gg' }, tp: { m: 'w_tp' }, bt: { m: 'w_bt' }, nv: { m: 'w_nv' }, nd: { m: 'w_nd' }, cw: { m: 'w_cw', e: .5 },
  lv: { m: 'w_lv' }, lvp: { m: 'w_lv', e: .55 }, lvg: { m: 'w_bk', h: 1, v: 1, e: .5, hh: .26 }, vv: { m: 'w_bk', v: 1, e: .3 },
  g1: { m: 'w_bk', h: 1, v: 1, e: .38, hh: .24 }, g3: { m: 'w_bk', h: 3, v: 1, e: .5 }, g3n: { m: 'w_nv', h: 3, v: 1, e: .5 }, gg: { m: 'w_gg', w: 'w_bk' },
};
// 호별 면: 59A [거실, 뒷면, 뒷면의 들어간 칸, 끝벽], 59B [거실, 작은 창 면, 큰 창 면, 막힌 벽]. 사진에 안 보이는 면은 같은 동의 짝을 따랐다
const SKIN = {
  101: { 1: ['gg', 'g1', 'nv', 'tp'], 2: ['g3', 'g3', 'bt', 'tp'], 3: ['lv', 'g1', 'g1', 'cw'], 4: ['g3', 'g3', 'bt', 'tp'] },
  102: { 1: ['gg', 'g3n', 'bt', 'tp'], 2: ['lv', 'vv', 'g1', 'cw'], 3: ['gg', 'g1', 'bt', 'tp'], 4: ['lv', 'g3n', 'g1', 'end'] },
  103: { 1: ['gg', 'g3', 'nd', 'tp'], 2: ['lvp', 'g3', 'g1', 'cw'], 3: ['gg', 'g1', 'nv', 'tp'], 4: ['lvg', 'g3', 'g1', 'end'] },
};
const patOf = (b, f, m) => { // 면 하나(m.a~m.c, 창 m.w)의 무늬
  if (f < 3) return PAT.st; const q = m.q; if (!q) return PAT.core; const A = q.u[0].startsWith('59A'), T = SKIN[b][q.no], L = m.c - m.a; if (A && f < 4) return PAT.st;
  if (A) { if (q.d === 'S') return b === '103' && q.no === 2 && f > 31 ? PAT.cw : PAT[T[0]]; if (q.d === 'N') return L < 60 ? PAT.ret : PAT[T[L < 420 ? 2 : 1]]; return L < 260 ? PAT.ret : PAT[T[3]]; }
  // x: 세대 바깥 끝에서 들어간 깊이. 작은 창 면은 튀어나온 쪽, 큰 창 면은 들어간 쪽이다
  if (q.d === 'E') return L < 260 ? PAT.ret : PAT[T[0]]; if (q.d === 'S') return L < 260 ? PAT.ret : PAT[T[q.x < 60 ? 1 : 2]]; if (q.d === 'W') return L < 260 ? q.x < 250 ? PAT.core : PAT.ret : PAT[T[3]]; return PAT.core;
};
const fin = (g, F, a, l, y0, y1, w = .2, d = .3, k = 'gf') => F === 'S' ? g.box(k, a - w / 2, y0, l, a + w / 2, y1, l + d, W1, 0) : F === 'N' ? g.box(k, a - w / 2, y0, l - d, a + w / 2, y1, l, W1, 0) : F === 'E' ? g.box(k, l, y0, a - w / 2, l + d, y1, a + w / 2, W1, 0) : g.box(k, l - d, y0, a - w / 2, l, y1, a + w / 2, W1, 0);
const band = (g, F, a, b, l, y0, y1, d = .26, k = 'gf') => F === 'S' ? g.box(k, a, y0, l, b, y1, l + d, W1) : F === 'N' ? g.box(k, a, y0, l - d, b, y1, l, W1) : F === 'E' ? g.box(k, l, y0, a, l + d, y1, b, W1) : g.box(k, l - d, y0, a, l, y1, b, W1);

export function towerExt(b, f, p, fh) {
  const g = new Geo(), OUT = .02, top = Math.min(2.35, fh - .3), seed = (a, q) => h01(a * .37 + 3, q * .53, f), W = {}, one = F => F === 'N' || F === 'W' ? -OUT : OUT;
  const put = (F, a, c, l, k) => { const q = face(p, F, (a + c) / 2, l), key = F + '|' + (q ? q.no : '-' + a) + '|' + Math.round(l / 12), m = W[key] ??= { F, l, q, a, c, w: [], s: [], o: [] }; m.a = Math.min(m.a, a); m.c = Math.max(m.c, c); return m; };
  for (const [F, a, c, l] of p.fac) put(F, a, c, l).s.push([a, c]);
  for (const q of p.ops) { if (q[6] === '0') continue; const h = q[1] === 'h', neg = q[6] === '-', m = put(h ? neg ? 'N' : 'S' : neg ? 'W' : 'E', q[2], q[3], neg ? q[4] : q[5]); m.w.push([q[2], q[3], q[0]]); m.o.push(q); }
  for (const key in W) {
    const m = W[key], F = m.F, h = F === 'N' || F === 'S', s = one(F) < 0 ? -1 : 1, l = m.l * CM, o = l + s * OUT, P = patOf(b, f, m); m.w.sort((x, y) => x[0] - y[0]); const nw = P.w && m.w.length ? [m.w[0][0] - 14, m.w.at(-1)[1] + 14] : null;
    for (const [a, c] of m.s) { // 벽: 틀이 밝은 면은 창과 창 사이만 어둡게
      if (P.w && !m.w.length && c - a > 300) { g.wall(P.m, F, a * CM - .02, a * CM + .9, o, 0, fh); g.wall(P.w, F, a * CM + .9, c * CM - .9, o, 0, fh); g.wall(P.m, F, c * CM - .9, c * CM + .02, o, 0, fh); } else if (nw && c - a < 160 && a > nw[0] - 20 && c < nw[1] + 20) g.wall(P.w, F, a * CM - .02, c * CM + .02, o, 0, fh); else g.wall(P.m, F, a * CM - .02, c * CM + .02, o, 0, fh); }
    for (const q of m.o) {
      const k = q[0], a = q[2] * CM, c = q[3] * CM, w = P.w || P.m;
      if (k === 'Y') { g.wall('w_st', F, a - .02, c + .02, o, 2.4, fh); g.win(F, a, c, o - s * .3, 0, 2.4, seed(a, l), 1); band(g, F, a - .8, c + .8, l, 2.5, 2.85, 2.2); continue; }
      const dp = .16, i = l - s * dp, y0 = k === 'K' ? 1.05 : k === 'D' ? 0 : .06, y1 = k === 'K' ? 2.1 : top; g.wall(w, F, a - .02, c + .02, o, y1, fh); if (y0) g.wall(w, F, a - .02, c + .02, o, 0, y0); if (k === 'L') g.wall('lv', F, a, c, i, y0, y1, [.3, .3, .31]); else if (k === 'D') g.wall('w_dg', F, a, c, i, y0, y1); else g.win(F, a, c, i, y0, y1, seed(a, l), 0);
      for (const [e, t] of h ? [['E', a], ['W', c]] : [['S', a], ['N', c]]) g.wall('s', e, Math.min(i, o), Math.max(i, o), t, y0, y1, REV); h ? g.flat('s', a, Math.min(i, o), c, Math.max(i, o), y0, REV) : g.flat('s', Math.min(i, o), a, Math.max(i, o), c, y0, REV); h ? g.flat('s', a, Math.min(i, o), c, Math.max(i, o), y1, REV, 1) : g.flat('s', Math.min(i, o), a, Math.max(i, o), c, y1, REV, 1);
    }
    if (f < 3 || P === PAT.st) continue; const A = m.a * CM, C = m.c * CM, L = C - A;
    if (P.w) { band(g, F, A, C, o, -.14, .14, .1); continue; } // 거실 쪽 밝은 틀은 층마다 가는 띠
    if (P.h && L > 1.2 && f % P.h === 0) band(g, F, A, C, o, -(P.hh || .28) / 2, (P.hh || .28) / 2, .13);
    if (P.e && L > 1.6) { fin(g, F, A + P.e / 2, o, 0, fh, P.e, .16); fin(g, F, C - P.e / 2, o, 0, fh, P.e, .16); }
    if (P.v && !m.w.length && L > 4) for (const t of [.36, .7]) fin(g, F, A + L * t, o, 0, fh, .2, .11);
    if (P.v && m.w.length) { const at = [], w = m.w.map(q => [q[0] * CM, q[1] * CM]); for (let i = 0; i + 1 < w.length; i++) at.push((w[i][1] + w[i + 1][0]) / 2); if (w[0][0] - A > 1.5) at.push(w[0][0] - .22); if (C - w.at(-1)[1] > 1.5) at.push(w.at(-1)[1] + .22); for (const x of at) if (x > A + .7 && x < C - .7) fin(g, F, x, o, 0, fh, .2, .11); }
    if (P === PAT.cw && L > 3) for (let x = A + .5 + .92; x < C - .8; x += .92) fin(g, F, x, o, 0, fh, .06, .05, 'dkm'); // 유리 측벽의 가는 틀
  }
  if (p.sg) podium(g, b, p, fh);
  return g;
}
const REV = hex(0x4a4a4c);
// 1층 커뮤니티: 유리벽·처마·지붕·데크
const PM = { deck: ['dk', 0xb98f63] };
function podium(g, b, p, fh) {
  const seed = (a, c) => h01(a, c, +b), gh = fh - .95, wh = hex(b === '102' ? 0x5a5754 : 0xb5b0a2);
  for (const q of p.sg) { const [x0, z0, x1, z1] = q.slice(0, 4).map(v => v * CM), L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue; if (q[5] === 'rl') { g.wallP('rl', x0, z0, x1, z1, 0, 1.15, 1, W1, [0, 0, L, 0, L, 1.12, 0, 1.12]); continue; } if (q[5] !== 'g' || q[6]) continue; for (const s of [1, -1]) { g.winP(x0, z0, x1, z1, 0, gh, seed(x0, z1), 1, s); g.wallP('s', x0, z0, x1, z1, gh, fh, s, wh); } }
  for (const q of p.dr) { const [x0, z0, x1, z1] = q.slice(0, 4).map(v => v * CM); for (const s of [1, -1]) { g.winP(x0, z0, x1, z1, 0, gh, seed(z0, x0), 1, s); g.wallP('s', x0, z0, x1, z1, gh, fh, s, wh); } }
  for (const [m, , v, ix] of p.pf) if (PM[m]) g.tri(PM[m][0], [v, ix], .03, hex(PM[m][1]));
  const lawn = b !== '102'; for (const t of p.cv) { g.tri('s', t, fh, hex(lawn ? 0xb3b1a8 : 0x8b8a86)); g.rings(t, (a, c, d, e, s) => { g.wallP('s', a, c, d, e, fh - .3, fh + .75, s, wh); g.wallP('s', a, c, d, e, fh, fh + .75, -s, wh); });
    if (lawn) { const X = t[0].filter((_, i) => !(i & 1)).map(v => v * CM), Z = t[0].filter((_, i) => i & 1).map(v => v * CM), [x0, x1, z0, z1] = b === '101' ? [Math.max(...X) - 21.5, Math.max(...X) - 1.6, Math.min(...Z) + 2, Math.min(...Z) + 9.4] : [Math.max(...X) - 16.5, Math.max(...X) - 2.6, Math.max(...Z) - 9.8, Math.max(...Z) - 2.2]; const n = 6; for (let i = 0; i < n; i++) g.box('gr', x0 + (x1 - x0) * i / n, fh, z0, x0 + (x1 - x0) * (i + 1) / n - .5, fh + .22, z1, GREEN[i % 2 ? 1 : 3], 0); } }
}

// ── 옥상 ──
const ext_ = t => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < t[2][0]; k++) { const x = t[0][k * 2] * CM, z = t[0][k * 2 + 1] * CM; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0, z0, x1, z1]; };
const ROOF = hex(0x9b9a94), GF = hex(0xb9b4a7);
export function flatRoof(g, t, y) { g.tri('s', t, y, ROOF); g.rings(t, (a, c, d, e, s) => { g.wallP('w_gg', a, c, d, e, y - .05, y + 1.2, s); g.wallP('s', a, c, d, e, y, y + 1.2, -s, GF); }); }
// 태양광: 남쪽(대각선 -x,+z)으로 기운 큰 판
export function solar(g, [x0, z0, x1, z1], y, col = W1) { x0 += .5; z0 += .5; x1 -= .5; z1 -= .5; const w = x1 - x0, d = z1 - z0, h = (x, z) => y + 1.7 + ((x - x0) / w * .5 + (z1 - z) / d * .5) * Math.min(3.2, (w + d) * .13), P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, h(x, z), z]), n = (() => { const a = [P[1][0] - P[0][0], P[1][1] - P[0][1], 0], b = [0, P[3][1] - P[0][1], P[3][2] - P[0][2]]; return nrm(cross(b, a)); })(), up = n[1] < 0 ? n.map(v => -v) : n; g.quad('pvr', P[3], P[2], P[1], P[0], up, [0, d, w, d, w, 0, 0, 0], col); g.quad('s', P[0], P[1], P[2], P[3], up.map(v => -v), [0, 0, 1, 0, 1, 1, 0, 1], [.55, .57, .6]); for (let i = 0; i < 4; i++) beam(g, 'gf', P[i], P[(i + 1) % 4], .2, .26, W1); for (const [x, z] of [[x0 + .3, z0 + .3], [x1 - .3, z0 + .3], [x1 - .3, z1 - .3], [x0 + .3, z1 - .3]]) g.box('gf', x - .12, y, z - .12, x + .12, h(x, z), z + .12, W1, 0); }
// 꼭대기 회베이지 틀: 기둥·보·빗살. front: 북서쪽 앞면을 외장으로 막는 [시작 x, 끝 x, 재질]
export function crown(g, [x0, z0, x1, z1], y, H = 6.6, ax = 0, front = []) { for (const [a, c, k] of front) { g.wall(k, 'N', a, c, z0 + .12, y, y + H - 1.15); g.wall(k, 'S', a, c, z0 + .3, y, y + H - 1.15); } const t = .75; for (const [x, z] of [[x0, z0], [x1 - t, z0], [x0, z1 - t], [x1 - t, z1 - t]]) g.box('gf', x, y, z, x + t, y + H, z + t, W1, 0); for (const z of [z0, z1 - t]) g.box('gf', x0, y + H - 1.15, z, x1, y + H, z + t, W1); for (const x of [x0, x1 - t]) g.box('gf', x, y + H - 1.15, z0, x + t, y + H, z1, W1); const L = ax ? z1 - z0 : x1 - x0, n = Math.round(L / 1.05); for (let i = 1; i < n; i++) { const v = (ax ? z0 : x0) + L * i / n; ax ? g.box('gf', x0 + t, y + H - .8, v - .16, x1 - t, y + H - .15, v + .16, W1) : g.box('gf', v - .16, y + H - .8, z0 + t, v + .16, y + H - .15, z1 - t, W1); } const m = Math.max(1, Math.round((ax ? x1 - x0 : z1 - z0) / 4)); void m; for (const q of [z0, z1 - t]) for (let i = 1, k = Math.round((x1 - x0) / 3.6); i < k; i++) g.box('gf', x0 + (x1 - x0) * i / k - .18, y, q + .1, x0 + (x1 - x0) * i / k + .18, y + H - 1.1, q + .5, W1, 0); for (const q of [x0, x1 - t]) for (let i = 1, k = Math.round((z1 - z0) / 3.6); i < k; i++) g.box('gf', q + .1, y, z0 + (z1 - z0) * i / k - .18, q + .5, y + H - 1.1, z0 + (z1 - z0) * i / k + .18, W1, 0);
  g.box('w_dg', x0 + 2.2, y, z0 + 2, x1 - 2.2, y + H - 2, z1 - 2, W1); }
const CR = { 101: [3, 1], 102: [2, 0], 103: [2, 0] };
// 위층에 세대가 없는 자리마다 지붕을 덮는다(원점은 층 평면 원점)
export function roofs(b, F, P, L) {
  const g = new Geo(), fs = Object.keys(F).map(Number).sort((a, c) => a - c), last = fs.at(-1);
  for (const f of fs) { if (f < 3) continue; const p = P[F[f]], q = P[F[f + 1]], y = L[f] + FH; p.no.forEach((n, i) => { if (q && q.no.includes(n)) return; const t = p.uo[n], bx = ext_(t); flatRoof(g, t, y); if (CR[b][0] === n && f >= last - 1) return; solar(g, bx, y + .1); }); if (!q) { g.tri('s', p.ol, y - .01, ROOF); g.rings(p.ol, (a, c, d, e, s) => { g.wallP('w_gg', a, c, d, e, y - .05, y + 1.2, s); g.wallP('s', a, c, d, e, y, y + 1.2, -s, GF); }); const u = ext_(p.uo[CR[b][0]]), o = ext_(p.ol), cx = b === '101' ? [u[0] + .4, 45.2 - .05 - 43.88 + 7.6, u[2] - .2, u[3] - .4] : [b === '102' ? 14.6 : 14.4, u[1] + .3, u[2] - .4, u[3] - .3]; void o; crown(g, cx, y, 6.8, CR[b][1], b === '103' ? [[cx[0] + .7, cx[2] - .7, 'w_cw']] : []); } }
  return g;
}
// ── 군관사(104·105동): 배치도 외곽선 × 35층·33층. 무늬와 창 배열은 모형 사진을 보고 옮겼다(보이지 않는 면은 추정) ──
// 외곽선 변마다 [시작, 끝, 무늬, 창[중심, 폭, 작은 창]](m, 변의 낮은 좌표 쪽부터)
const EXS = {
  104: {
    0: [[0, 16.5, 'cwp', [[3.9, 1.9], [7.7, .9, 1], [11.8, 1.9], [15, 1.6]]]], 1: [[0, 5.8, 'g1', [[1.6, .8, 1], [4, .8, 1]]]], 3: [[0, 8.9, 'g1', [[1.8, .8, 1], [4.4, 1.6], [7, .8, 1]]]], 4: [[0, 8.6, 'g3n', [[2.4, .9, 1], [6.2, .9, 1]]]], 5: [[0, 9.3, 'g3', [[1.9, 1.5], [4.6, 1.5], [7.3, 1.5]]]],
    6: [[0, 11, 'g3', [[1.9, 1.7], [4.4, 1.9], [6.9, 1.9], [9.3, 1.5]]], [11, 20.4, 'nv', [[2.4, 1.3], [6.4, .9, 1]]]], 8: [[0, 6.3, 'g1', [[1.9, .8, 1], [4.4, .8, 1]]]], 11: [[0, 9.3, 'g1', [[2, .8, 1], [4.6, 1.5], [7.3, .8, 1]]]], 12: [[0, 5.2, 'end', []]], 14: [[0, 3.9, 'bt', [[1.95, 2.2]]]], 15: [[0, 4.4, 'bt', [[2.2, .9, 1]]]], 16: [[0, 4, 'end', []]], 17: [[0, 9.6, 'g3', [[2.2, 1.5], [4.9, 1.5], [7.5, 1.5]]]]
  },
  105: {
    0: [[0, 7.3, 'g1', [[1.7, .8, 1], [5, 1.5]]]], 2: [[0, 5.5, 'bt', [[1.6, 1.7], [4, 1.5]]]], 4: [[0, 9.2, 'nvl', []]], 6: [[0, 15.1, 'cwr', [[1.5, 2.2], [5.6, 1.9], [10, 3.6], [13.6, 1.5]]]], 7: [[0, 9.5, 'tg', []]], 8: [[0, 10.7, 'nvv', [[2.2, .8, 1], [5.4, 1.4], [8.6, .8, 1]]]], 9: [[0, 8.6, 'g1', [[1.8, 1.6], [4.4, 1.5], [6.9, 1.3]]]],
    12: [[0, 7.3, 'g1', [[1.8, .9, 1], [4.9, 1.7]]]], 14: [[0, 4.4, 'nv', [[1.2, 1.3], [3.3, .9, 1]]], [4.4, 10.8, 'g3', [[.9, 1.2], [2.5, 1.4], [4.2, 1.4], [5.7, .9]]]], 16: [[0, 7.3, 'g1', [[2.2, .8, 1], [5, .8, 1]]]], 19: [[0, 17.5, 'g3', [[2, 1.6], [5, 1.8], [8.6, 1.8], [12, 1.8], [15.4, 1.6]]]]
  }
};
Object.assign(PAT, { cwp: { m: 'w_cw', e: .6, mu: 1 }, cwr: { m: 'w_cw', e1: .6, mu: 1 }, nvl: { m: 'w_nv', e0: .6 }, nvv: { m: 'w_nv', v: 1, e: .4, h: 3 }, tg: { m: 'w_bt', h: 3, e: .45, n: 4 } });
export function massTower(b, ring, top) {
  const g = new Geo(), n = ring.length, ed = []; let A = 0; for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; } const sg = A > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) continue; const h = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]), F = h ? (q[0] - p[0]) * sg > 0 ? 'N' : 'S' : (q[1] - p[1]) * sg > 0 ? 'E' : 'W', a = h ? Math.min(p[0], q[0]) : Math.min(p[1], q[1]), l = h ? (p[1] + q[1]) / 2 : (p[0] + q[0]) / 2; for (const [t0, t1, k, w] of EXS[b][i] || [[0, L, 'ret', []]]) ed.push({ F, a: a + t0, c: a + Math.min(L, t1), l, P: PAT[k], w }); }
  for (let f = 1; f <= top; f++) { const y = f === 1 ? -.3 : lev(f), fh = lev(f + 1) - y, lo = f < 3; for (const { F, a, c, l, P, w } of ed) {
    const s = F === 'N' || F === 'W' ? -1 : 1, mat = lo ? 'w_st' : P.m, W = w.map(([x, d, k]) => [a + x - d / 2, a + x + d / 2, k]).sort((p, q) => p[0] - q[0]); let x = a;
    for (const [u, v, k] of W) { const Y0 = y + (lo ? .7 : k ? 1.15 : .3), Y1 = y + (lo ? 2.7 : k ? 2 : 2.35), i = l - s * .14; g.wall(mat, F, x, u, l, y, y + fh); g.wall(mat, F, u, v, l, y, Y0); g.wall(mat, F, u, v, l, Y1, y + fh); g.win(F, u, v, i, Y0, Y1, h01(u, f, l), 0); const h = F === 'N' || F === 'S'; for (const [e, t] of h ? [['E', u], ['W', v]] : [['S', u], ['N', v]]) g.wall('s', e, Math.min(i, l), Math.max(i, l), t, Y0, Y1, REV); x = v; }
    g.wall(mat, F, x, c, l, y, y + fh); if (lo) continue; const L = c - a;
    if (P.h && L > 1.2 && f % P.h === 0) band(g, F, a, c, l, y - (P.hh || .28) / 2, y + (P.hh || .28) / 2, .13);
    const e0 = P.e0 ?? P.e, e1 = P.e1 ?? P.e; if (e0 && L > 1.6) fin(g, F, a + e0 / 2, l, y, y + fh, e0, P.mu || P.e0 ? .45 : .16); if (e1 && L > 1.6) fin(g, F, c - e1 / 2, l, y, y + fh, e1, P.mu ? .45 : .16);
    if (P.v && W.length) for (let i = 0; i + 1 < W.length; i++) fin(g, F, (W[i][1] + W[i + 1][0]) / 2, l, y, y + fh, .2, .11); if (P.n) for (let i = 1; i < P.n; i++) fin(g, F, a + L * i / P.n, l, y, y + fh, .2, .11);
    if (P.mu) for (let q = a + 1.1; q < c - .7; q += .92) if (!W.some(([u, v]) => q > u - .1 && q < v + .1)) fin(g, F, q, l, y, y + fh, .06, .05, 'dkm'); } }
  return g;
}
