// 주동 외관: 층 평면(plates)의 외벽·창·발코니를 읽어 한 층 껍데기를 만들고, 층마다 쌓는다.
import { OPS, apply, rectOf } from './build.js';
export const FH = 3.05;                       // 단면도의 기준층 층고
const CM = .01, hex = h => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(h >> 16), f(h >> 8 & 255), f(h & 255)]; };
const W1 = [1, 1, 1], GRY = hex(0xa9adb0), WHT = hex(0xeceae4), DECK = hex(0xa97f55), DARK = hex(0x55595c), GREEN = [0x6f8f3e, 0x84a24a, 0x5f7f3a, 0x97b052].map(hex);

// 외장재(입면도 표기: 금속·세라믹·석재·목재·브릭패널)와 옥상 마감
export const FIN = {
  metal: { n: '금속패널(백색)', d: '흰 금속패널 기둥이 세로로 이어지고, 옥상까지 틀이 올라갑니다' }, ceramic: { n: '세라믹패널(백색)', d: '흰 띠와 벽이 층마다 엇갈리는 입면' }, white: { n: '백색 패널', d: '흰 벽에 상자형 아웃발코니가 층마다 엇갈립니다' },
  stoneG: { n: '석재패널(밝은 회색)', d: '회색 석재 띠창 입면에 여러 층 높이의 전망쉼터가 뚫려 있습니다' }, stoneD: { n: '석재패널(짙은 회색)', d: '짙은 회색 석재 띠창 입면' }, stoneR: { n: '석재패널(거친 회색)', d: '거친 질감의 회색 석재' },
  stoneB: { n: '석재패널(베이지)', d: '베이지 석재에 셋백발코니가 어둡게 파여 있습니다' }, wood: { n: '목재패널 + 흰 슬래브', d: '층마다 흰 슬래브와 선형발코니가 사방을 두릅니다' }, brick: { n: '브릭패널', d: '붉은 벽돌에 회색 아웃발코니가 층마다 엇갈립니다' }, annex: { n: '목재·유리 + 흰 띠', d: '층마다 평면이 달라지는 4층 별채형' }, poly: { n: '로이복층유리 · 폴리카보네이트', d: '유리 저층부와 반투명 공연장' },
};
export const KIND = { 101: 'metal', 102: 'metal', PD: 'poly', 201: 'stoneG', 202: 'white', 203: 'ceramic', 219: 'ceramic', 204: 'stoneB', 214: 'stoneB', 218: 'stoneB', 207: 'stoneB', 205: 'stoneD', 209: 'stoneR', 211: 'stoneR', 206: 'wood', 213: 'wood', 217: 'wood', 208: 'brick', 216: 'brick', 210: 'ceramic', 215: 'ceramic', 212: 'annex', K: 'annex', WC: 'annex' };
const ROOF = { metal: 0x9db07a, stoneG: 0xc4cac0, stoneD: 0xccd2d2, stoneB: 0xdfd8ba, wood: 0xccd3c0, brick: 0x8d6a54, stoneR: 0xcfcfc9 };

export class Geo {
  constructor() { this.g = {}; }
  b(k) { return this.g[k] || (this.g[k] = { p: [], n: [], u: [], c: [], i: [] }); }
  quad(k, a, b, c, d, n, uv, col = W1) { // a→b→c→d 반시계
    const g = this.b(k), s = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { g.n.push(n[0], n[1], n[2]); g.c.push(col[0], col[1], col[2]); } g.u.push(...uv); g.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  // 바깥을 보는 벽면: 면 f(N·S·E·W), 구간 a~b, 위치 l, 높이 y0~y1
  wall(k, f, a, b, l, y0, y1, col, uv) {
    const F = { S: [[a, l], [b, l], [0, 0, 1], a, b], N: [[b, l], [a, l], [0, 0, -1], -b, -a], E: [[l, b], [l, a], [1, 0, 0], -b, -a], W: [[l, a], [l, b], [-1, 0, 0], a, b] }[f], [p, q, n, u0, u1] = F;
    this.quad(k, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n, uv || [u0, y0, u1, y0, u1, y1, u0, y1], col);
  }
  flat(k, x0, z0, x1, z1, y, col, down) { down ? this.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], [x0, z0, x1, z0, x1, z1, x0, z1], col) : this.quad(k, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0, z1, x1, z1, x1, z0, x0, z0], col); }
  box(k, x0, y0, z0, x1, y1, z1, col, bot = 1) { for (const [f, a, b, l] of [['S', x0, x1, z1], ['N', x0, x1, z0], ['E', z0, z1, x1], ['W', z0, z1, x0]]) this.wall(k, f, a, b, l, y0, y1, col); this.flat(k, x0, z0, x1, z1, y1, col); if (bot) this.flat(k, x0, z0, x1, z1, y0, col, 1); }
  win(f, a, b, l, y0, y1, seed, kind = 0) { this.wall('gl', f, a, b, l, y0, y1, [(b - a) / 32, seed, kind], [0, y0, b - a, y0, b - a, y1, 0, y1]); }
  add(o, x, y, z, rot = 0, W = 0) { // rot: 204동처럼 90° 돌려 놓는 동
    for (const k in o.g) { const s = o.g[k], g = this.b(k), n0 = g.p.length / 3; for (let i = 0; i < s.p.length; i += 3) { if (rot) { g.p.push(s.p[i + 2] + x, s.p[i + 1] + y, W - s.p[i] + z); g.n.push(s.n[i + 2], s.n[i + 1], -s.n[i]); } else { g.p.push(s.p[i] + x, s.p[i + 1] + y, s.p[i + 2] + z); g.n.push(s.n[i], s.n[i + 1], s.n[i + 2]); } } for (const v of s.u) g.u.push(v); for (const v of s.c) g.c.push(v); for (const v of s.i) g.i.push(v + n0); }
  }
}
const h01 = (a, b, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
export function blobTree(g, x, y, z, s, col, r01 = Math.random) { // 층고 두 개짜리 정원의 나무
  g.box('s', x - .06 * s, y, z - .06 * s, x + .06 * s, y + 1.6 * s, z + .06 * s, hex(0x7a5c44), 0);
  for (let i = 0; i < 6; i++) { const a = i * 2.4, q = i ? .75 * s : 0; blob(g, x + Math.cos(a) * q, y + (2.1 + (i % 3) * .38) * s, z + Math.sin(a) * q, .72 * s, col || GREEN[i % 4], i); }
}
function blob(g, x, y, z, r, col, sd) { const n = 7, m = 4, P = []; for (let a = 0; a <= m; a++) for (let b = 0; b <= n; b++) { const t = a / m * Math.PI, p = b % n / n * Math.PI * 2 + a * .4, q = r * (.82 + .3 * h01(b % n, a, sd)), s = Math.sin(t), v = [s * Math.cos(p), Math.cos(t), s * Math.sin(p)]; P.push([x + v[0] * q, y + v[1] * q * .85, z + v[2] * q, v, b * .5, a * .5]); }
  const o = g.b('gr'); for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { const i = a * (n + 1) + b, L = [P[i], P[i + n + 1], P[i + n + 2], P[i + 1]], s = o.p.length / 3, c = .72 + .5 * (1 - a / m); for (const v of L) { o.p.push(v[0], v[1], v[2]); o.n.push(...v[3]); o.u.push(v[4], v[5]); o.c.push(col[0] * c, col[1] * c, col[2] * c); } o.i.push(s, s + 2, s + 1, s, s + 3, s + 2); } }

const cache = new Map();
export function plateExt(id, p, units, kind, first) {
  const key = id + kind + first; if (cache.has(key)) return cache.get(key);
  const g = new Geo(), W = p.w, D = p.h, fh = p.H ? 4.5 : FH, top = p.H ? 3.7 : 2.42, lin = kind === 'wood', pd = !!p.H, seed = (a, b) => h01(a * .37 + 3, b * .53, id.length + (+id.slice(1) || 0));
  const OUT = .022, near = (r) => [Math.abs(r[0]) < .7 && Math.abs(r[2]) < .7 ? 'W' : 0, Math.abs(r[0] - W) < .7 && Math.abs(r[2] - W) < .7 ? 'E' : 0, Math.abs(r[1]) < .7 && Math.abs(r[3]) < .7 ? 'N' : 0, Math.abs(r[1] - D) < .7 && Math.abs(r[3] - D) < .7 ? 'S' : 0].find(v => v);
  // 216·202동 2~3층 모서리: 두 층 높이 유리벽(투시도)
  const cur = p.cur, inCur = (f, a, b) => cur && (f === 'W' && (a + b) / 2 > D / 2 || f === 'S' && (a + b) / 2 < W / 2);
  if (cur) { g.win('W', D / 2 + .1, D + .02, -.06, 0, fh, .3, 1); g.win('S', -.06, W / 2 - .1, D + .06, 0, fh, .5, 1); }
  // 외벽
  for (const [f, a, b, l] of p.fac) { if (inCur(f, a * CM, b * CM)) continue; const s = f === 'N' || f === 'W' ? -OUT : OUT; g.wall('w', f, a * CM - .02, b * CM + .02, l * CM + s, 0, fh); }
  // 창과 문
  for (const q of p.ops) {
    if (q[6] === '0') continue; const k = q[0], h = q[1] === 'h', neg = q[6] === '-', f = h ? neg ? 'N' : 'S' : neg ? 'W' : 'E', l = (neg ? q[4] : q[5]) * CM, s = neg ? -1 : 1, a = q[2] * CM, b = q[3] * CM; if (inCur(f, a, b)) continue;
    const o = l + s * OUT, y0 = .06, y1 = top, dp = k === 'L' ? .05 : .13, i = l - s * dp;
    g.wall('w', f, a - .02, b + .02, o, y1, fh); if ('EDdP'.includes(k)) { g.wall('s', f, a, b, l - s * .06, 0, 2.1, DARK); g.wall('w', f, a, b, o, 2.1, y1); continue; }
    g.wall('w', f, a - .02, b + .02, o, 0, y0); if (k === 'L') g.wall('lv', f, a, b, i, y0, y1); else g.win(f, a, b, i, y0, y1, seed(a, l), k === 'Z' || k === 'G' ? .5 : 0);
    const R = h ? [['E', a], ['W', b]] : [['S', a], ['N', b]], c = [.8, .8, .8]; for (const [e, t] of R) g.wall('w', e, Math.min(i, o), Math.max(i, o), t, y0, y1, c);
    h ? g.flat('s', a, Math.min(i, o), b, Math.max(i, o), y0, GRY) : g.flat('s', Math.min(i, o), a, Math.max(i, o), b, y0, GRY);
  }
  // 발코니
  const rails = p.R.map(r => [r.map(v => v * CM), 0]);
  p.units.forEach(([t, op, X, Y], ui) => {
    const u = units[t], M0 = OPS[op](u.w, u.h), M = [M0[0], M0[1], M0[2], M0[3], M0[4] + X, M0[5] + Y], ks = u.k.map(e => rectOf(M, e.slice(1, 5)).map(v => v * CM));
    for (const [x, z, w, d] of ks) { const cx = x + w / 2, cz = z + d / 2, out = cx < -.15 || cx > W + .15 || cz < -.15 || cz > D + .15; if (out) { g.box('s', x - .06, -.26, z - .06, x + w + .06, 0, z + d + .06, GRY); } g.flat('dk', x, z, x + w, z + d, .012, DECK); }
    for (const r of u.rail) { const a = apply(M, r[0], r[1]), b = apply(M, r[2], r[3]); rails.push([[a[0] * CM, a[1] * CM, b[0] * CM, b[1] * CM], 1]); }
    for (const f of u.f) { const r = rectOf(M, f.slice(1, 5)).map(v => v * CM), cx = r[0] + r[2] / 2, cz = r[1] + r[3] / 2; if (!ks.some(k => cx > k[0] - .05 && cx < k[0] + k[2] + .05 && cz > k[1] - .05 && cz < k[1] + k[3] + .05)) continue;
      if (f[0] === 'pl') { g.box('s', r[0], .01, r[1], r[0] + r[2], .36, r[1] + r[3], WHT, 0); const L = Math.max(r[2], r[3]), n = Math.max(1, Math.round(L / .55)), c = GREEN[(ui + n) % 4]; for (let i = 0; i < n; i++) { const t = (i + .5) / n, e = .27; const px = r[2] > r[3] ? r[0] + r[2] * t : cx, pz = r[2] > r[3] ? cz : r[1] + r[3] * t; g.box('gr', px - e, .32, pz - Math.min(e, .24), px + e, .62 + .2 * h01(px, pz), pz + Math.min(e, .24), c, 0); } }
      else if (f[0] === 'oset' || f[0] === 'cafe') { g.box('s', cx - .38, .68, cz - .38, cx + .38, .72, cz + .38, WHT, 0); g.box('s', cx - .04, 0, cz - .04, cx + .04, .68, cz + .04, DARK, 0); const v = r[3] > r[2]; for (const e of [-.68, .68]) { const x = v ? cx : cx + e, z = v ? cz + e : cz; g.box('s', x - .2, .38, z - .2, x + .2, .44, z + .2, WHT, 0); } } }
  });
  for (const [r, un] of rails) {
    const v = Math.abs(r[0] - r[2]) < Math.abs(r[1] - r[3]), a = v ? Math.min(r[1], r[3]) : Math.min(r[0], r[2]), b = v ? Math.max(r[1], r[3]) : Math.max(r[0], r[2]), l = v ? r[0] : r[1], f = v ? 'E' : 'S'; if (b - a < .15) continue;
    g.wall('rl', f, a, b, l, 0, 1.12, W1, [0, 0, b - a, 0, b - a, 1.12, 0, 1.12]); v ? g.box('s', l - .025, 1.1, a, l + .025, 1.14, b, GRY, 0) : g.box('s', a, 1.1, l - .025, b, 1.14, l + .025, GRY, 0);
    const e = near(r); if (un && e && !lin && !(l < -.3 || l > (v ? W : D) + .3)) { const L = e === 'W' ? -OUT : e === 'E' ? W + OUT : e === 'N' ? -OUT : D + OUT, i = e === 'W' || e === 'N' ? L + .2 : L - .2, op = { N: 'S', S: 'N', E: 'W', W: 'E' }[e]; g.wall('w', e, a - .05, b + .05, L, top, fh); g.wall('s', op, a - .05, b + .05, i, top, fh, WHT); v ? g.flat('s', Math.min(L, i), a, Math.max(L, i), b, top, WHT, 1) : g.flat('s', a, Math.min(L, i), b, Math.max(L, i), top, WHT, 1); }
  }
  if (lin && !first) { const e = .3; g.box('s', -e, -.3, -e, W + e, 0, D + e, hex(0xf2f1ec)); }
  // 슬래브 밑면(발코니·필로티·정원의 천장)
  if (!first && !lin) for (const [x, z, w, d] of p.slab) if (w * d > 4000) g.flat('s', x * CM, z * CM, (x + w) * CM, (z + d) * CM, -.3, [.72, .71, .69], 1);
  // 열린 정원·전망쉼터
  const inz = (q, z, e) => q[0] < z[0] + z[2] + e && q[0] + q[2] > z[0] - e && q[1] < z[1] + z[3] + e && q[1] + q[3] > z[1] - e;
  const zones = p.oz || [], sides = (r, c) => { const [x, z, w, d] = r.map(v => v * CM); for (const [f, a, b, l] of [['S', x, x + w, z + d], ['N', x, x + w, z], ['E', z, z + d, x + w], ['W', z, z + d, x]]) if (b - a > .05) g.wall('s', f, a, b, l, 0, fh - .3, c); };
  const fcol = { deck: DECK, wood: DECK, lounge: hex(0xcfcbc0), stone: hex(0xbdbbb4), plaza: hex(0xb9b8b1), btile: hex(0xa3a5a1), cream: hex(0xd3c8b2) };
  if (first) { for (const r of p.walls) sides(r, [.78, .77, .74]); for (const [m, , rs] of p.fl) for (const r of rs) g.flat('s', r[0] * CM, r[1] * CM, (r[0] + r[2]) * CM, (r[1] + r[3]) * CM, .01, fcol[m] || fcol.stone); }
  else for (const z of zones) { for (const r of [...p.walls, ...p.ps]) if (inz(r, z, 45)) sides(r, [.8, .79, .76]); for (const [m, n, rs] of p.fl) for (const r of rs) { const c = [r[0] + r[2] / 2, r[1] + r[3] / 2]; if (c[0] > z[0] && c[0] < z[0] + z[2] && c[1] > z[1] && c[1] < z[1] + z[3]) g.flat('s', r[0] * CM, r[1] * CM, (r[0] + r[2]) * CM, (r[1] + r[3]) * CM, .01, fcol[m] || DECK); } }
  for (const f of p.f) { const cx = (f[1] + f[3] / 2), cz = (f[2] + f[4] / 2); if (f[0] === 'tree' && (first || zones.some(z => cx > z[0] && cx < z[0] + z[2] && cz > z[1] && cz < z[1] + z[3]))) blobTree(g, cx * CM, .3, cz * CM, 1.15); }
  // 유리벽(라운지·저층부)
  for (const q of p.g) {
    const r = q.map(v => v * CM), v = Math.abs(r[0] - r[2]) < Math.abs(r[1] - r[3]), a = v ? Math.min(r[1], r[3]) : Math.min(r[0], r[2]), b = v ? Math.max(r[1], r[3]) : Math.max(r[0], r[2]), l = v ? r[0] : r[1], e = near(r), z = zones.some(z => inz([Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.abs(q[2] - q[0]), Math.abs(q[3] - q[1])], z, 40)); if (b - a < .2 || !(first || pd || e || z)) continue;
    const y1 = first || pd ? pd ? 3.75 : 2.62 : top; for (const f of v ? ['E', 'W'] : ['N', 'S']) { if (e && !first && !pd && f !== e) continue; const s = f === 'E' || f === 'S' ? .03 : -.03; g.win(f, a, b, l + s, 0, y1, seed(a, l), 1); g.wall(first || pd ? 's' : 'w', f, a, b, l + s * 1.6, y1, first || pd ? fh - .3 : fh, first || pd ? pd ? WHT : [.42, .42, .42] : W1); }
  }
  // 엘리베이터·계단 코어가 저층부에서 보이는 면
  cache.set(key, g); return g;
}

// ── 한 동 전체 ──
export function buildingLevels(id, floors, lev) { // 층 → 바닥 높이
  const o = {}, pd = id === '101' || id === '102'; for (const f of Object.keys(floors).map(Number)) o[f] = id === 'PD' ? (f - 1) * 4.5 : pd ? 9.1 + (f - 3) * FH : (f - 1) * FH; for (const f in o) o[f] += lev; return o;
}
export function roofGeo(id, p, top, W, D, kind) {
  const g = new Geo(), rc = hex(ROOF[kind] || 0xecece7), green = hex(0x93a65c);
  if (kind === 'wood') { g.box('s', -.3, -.3, -.3, W + .3, .05, D + .3, hex(0xf2f1ec)); g.flat('s', .8, .8, W - .8, D - .8, .07, rc); for (const [f, a, b, l] of [['N', 1.4, W - 1.4, 1.4], ['S', 1.4, W - 1.4, D - 1.4], ['W', 1.4, D - 1.4, 1.4], ['E', 1.4, D - 1.4, W - 1.4]]) g.wall('rl', f, a, b, l, .05, 1.25, W1, [0, 0, b - a, 0, b - a, 1.12, 0, 1.12]); }
  else {
    for (const [x, z, w, d] of p.slab) if (w * d > 1500) { g.flat('s', x * CM, z * CM, (x + w) * CM, (z + d) * CM, -.3, [.72, .71, .69], 1); g.flat('s', x * CM, z * CM, (x + w) * CM, (z + d) * CM, .05, rc); }
    for (const v of p.v) g.flat('s', v[0] * CM, v[1] * CM, (v[0] + v[2]) * CM, (v[1] + v[3]) * CM, .05, rc); for (const z of p.oz || []) g.flat('s', z[0] * CM, z[1] * CM, (z[0] + z[2]) * CM, (z[1] + z[3]) * CM, .05, rc);
    const ph = kind === 'metal' ? 0 : .9, t = .22, e = .022; if (id !== '212') for (const [x0, z0, x1, z1] of [[-e, -e, W + e, t], [-e, D - t, W + e, D + e], [-e, t, t, D - t], [W - t, t, W + e, D - t]]) { g.wall('w', 'S', x0, x1, z1, 0, ph); g.wall('w', 'N', x0, x1, z0, 0, ph); g.wall('w', 'E', z0, z1, x1, 0, ph); g.wall('w', 'W', z0, z1, x0, 0, ph); g.flat('s', x0, z0, x1, z1, ph, WHT); }
    if (kind === 'metal') { // 옥상까지 올라간 기둥과 테두리보(입면도), 안쪽은 옥상정원
      const P = L => { const n = Math.round(L / 3.2), o = []; for (let i = 0; i <= n; i++) o.push(i * (L - .8) / n); return o; };
      for (const x of P(W)) for (const z of [0, D - .4]) g.box('s', x, 0, z, x + .8, 2.95, z + .4, WHT, 0); for (const z of P(D)) for (const x of [0, W - .4]) g.box('s', x, 0, z, x + .4, 2.95, z + .8, WHT, 0);
      for (const [x0, z0, x1, z1] of [[0, 0, W, .45], [0, D - .45, W, D], [0, .45, .45, D - .45], [W - .45, .45, W, D - .45]]) g.box('s', x0, 2.95, z0, x1, 3.6, z1, WHT);
      for (const [f, a, b, l] of [['N', 0, W, .5], ['S', 0, W, D - .5], ['W', 0, D, .5], ['E', 0, D, W - .5]]) g.wall('rl', f, a, b, l, .05, 1.2, W1, [0, 0, b - a, 0, b - a, 1.12, 0, 1.12]);
      for (const [x0, z0, x1, z1] of [[1.6, 1.6, W - 1.6, 4], [1.6, D - 4, W - 1.6, D - 1.6], [1.6, 5, 4, D - 5], [W - 4, 5, W - 1.6, D - 5]]) g.box('gr', x0, .05, z0, x1, .4, z1, green, 0);
    }
  }
  // 옥탑(승강기·계단실)
  const C = [...p.ev, ...p.st]; if (C.length && id !== '212') { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const c of C) { x0 = Math.min(x0, c[0]); z0 = Math.min(z0, c[1]); x1 = Math.max(x1, c[0] + c[2]); z1 = Math.max(z1, c[1] + c[3]); } x0 = x0 * CM - .4; z0 = z0 * CM - .4; x1 = x1 * CM + .4; z1 = z1 * CM + .4; const gls = !['stoneB', 'stoneR', 'stoneD', 'metal'].includes(kind); g.box(kind === 'metal' ? 's' : 'w', x0, 0, z0, x1, 3.4, z1, W1, 0); g.box('s', x0 - .1, 3.4, z0 - .1, x1 + .1, 3.6, z1 + .1, WHT); if (gls) for (const [f, a, b, l] of [['S', x0, x1, z1 + .03], ['N', x0, x1, z0 - .03], ['E', z0, z1, x1 + .03], ['W', z0, z1, x0 - .03]]) g.win(f, a, b, l, .3, 3.3, .1, 1); }
  return g;
}
const DEEP = { 216: 5, 201: 5.3, 203: 5.3, 209: 3.4, 210: 3.4, 211: 3.4, 214: 5 };
export function baseGeo(id, p, W, D) { // 경사지에서 드러나는 1층 아래: 근린생활시설·갤러리카페 유리면
  const g = new Geo(), dp = 7; g.flat('s', -.1, -.1, W + .1, D + .1, -.02, [.6, .6, .58]);
  for (const [f, a, b, l] of [['S', 0, W, D], ['N', 0, W, 0], ['E', 0, D, W], ['W', 0, D, 0]]) { const s = f === 'N' || f === 'W' ? -.03 : .03; if (DEEP[id]) { g.wall('s', f, a, b, l + s, -.45, 0, [.5, .5, .5]); g.win(f, a, b, l + s * .5, -3.9, -.45, h01(a, l, b), 1); g.wall('s', f, a, b, l + s, -dp, -3.9, [.36, .36, .35]); } else g.wall('w', f, a, b, l + s, -dp, 0, [.8, .8, .8]); }
  return g;
}
export function lintels(p, up, kind) { // 열린 정원 위로 층 띠가 이어지는지: 위층이 뚫려 있으면 생략
  const g = new Geo(); if (!p.oz) return g; for (const z of p.oz) { const hit = r => r[0] < z[0] + z[2] - 20 && r[0] + r[2] > z[0] + 20 && r[1] < z[1] + z[3] - 20 && r[1] + r[3] > z[1] + 20; if (up && up.v.some(hit)) continue; const x0 = z[0] * CM, z0 = z[1] * CM, x1 = x0 + z[2] * CM, z1 = z0 + z[3] * CM, W = p.w, D = p.h; for (const [f, a, b, l, c] of [['W', z0, z1, -.022, x0 < .3], ['E', z0, z1, W + .022, x1 > W - .4], ['N', x0, x1, -.022, z0 < .3], ['S', x0, x1, D + .022, z1 > D - .5]]) if (c) { g.wall('w', f, a - .1, b + .1, l, 2.42, FH); g.wall('s', { W: 'E', E: 'W', N: 'S', S: 'N' }[f], a - .1, b + .1, l + (l < 0 ? .2 : -.2), 2.42, FH, WHT); } } return g;
}
