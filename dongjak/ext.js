// 동작구수방사 외관: 층 평면(plates)의 외벽·창을 읽어 조감도의 남색 패널·흰 수직선·유리 측벽을 층마다 얹는다.
export const FH = 2.9;                        // 층고는 자료에 없어 2.9m로 추정
export const CM = .01, hex = h => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(h >> 16), f(h >> 8 & 255), f(h & 255)]; };
export const W1 = [1, 1, 1], WHT = hex(0xf1f1ee), GRY = hex(0xa9adb0), DECK = hex(0xa97f55), DARK = hex(0x55595c), BEI = hex(0xd9c9a4), GREEN = [0x6f8f3e, 0x84a24a, 0x5f7f3a, 0x97b052].map(hex);
export const lev = f => f <= 1 ? .15 : f === 2 ? 4.2 : 7.4 + (f - 3) * FH;   // 1층 바닥은 지반보다 15cm 위, 1층 4.2m · 2층 3.2m · 기준층 2.9m (추정)
export const levels = F => { const o = {}; for (const f of Object.keys(F).map(Number)) o[f] = lev(f); return o; };
export const FIN = {
  101: { n: '남색 패널 + 흰 수직선', d: '3호는 남서쪽을 보는 남색 입면, 1·2·4호는 회색 벽에 흰 격자입니다. 꼭대기에 흰 틀을 세웠습니다' },
  102: { n: '유리 커튼월 + 흰 수직선', d: '4호는 철길·한강 쪽(북서), 2호는 남동쪽을 봅니다. 단지에서 가장 높은 35층입니다' },
  103: { n: '유리 커튼월 + 흰 수직선', d: '2·4호가 한강 쪽(북서)을 보고, 32층 스카이라운지와 32–33층 게스트하우스가 있습니다' },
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
const face = (p, F, m, l) => { let r = null, e = 60; const h = F === 'N' || F === 'S'; for (const [i, u] of p.units.entries()) { const t = p.uo?.[p.no[i]]; if (!t) continue; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < t[2][0]; k++) { x0 = Math.min(x0, t[0][k * 2]); x1 = Math.max(x1, t[0][k * 2]); z0 = Math.min(z0, t[0][k * 2 + 1]); z1 = Math.max(z1, t[0][k * 2 + 1]); } const x = h ? m : l, z = h ? l : m, d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); if (d < e) { e = d; r = { u, d: 'NESW'.split('').find(q => turn(u[1], q) === F) }; } } return r; };
const skinOf = (q, f, F) => { if (f < 3) return 'w_st'; if (!q) return 'w_lg'; const A = q.u[0].startsWith('59A'); if (A) return q.d === 'S' ? F === 'N' ? 'w_tl' : 'w_nv' : q.d === 'N' ? 'w_gy' : 'w_tl'; return q.d === 'E' ? 'w_nv' : 'w_gy'; };
const fin = (g, F, a, l, y0, y1, w = .2, d = .3) => F === 'S' ? g.box('wm', a - w / 2, y0, l, a + w / 2, y1, l + d, W1, 0) : F === 'N' ? g.box('wm', a - w / 2, y0, l - d, a + w / 2, y1, l, W1, 0) : F === 'E' ? g.box('wm', l, y0, a - w / 2, l + d, y1, a + w / 2, W1, 0) : g.box('wm', l - d, y0, a - w / 2, l, y1, a + w / 2, W1, 0);
const band = (g, F, a, b, l, y0, y1, d = .26) => F === 'S' ? g.box('wm', a, y0, l, b, y1, l + d, W1) : F === 'N' ? g.box('wm', a, y0, l - d, b, y1, l, W1) : F === 'E' ? g.box('wm', l, y0, a, l + d, y1, b, W1) : g.box('wm', l - d, y0, a, l, y1, b, W1);

export function towerExt(b, f, p, fh) {
  const g = new Geo(), OUT = .02, top = Math.min(2.35, fh - .3), seed = (a, q) => h01(a * .37 + 3, q * .53, f), W = {}, wide = f > 2;
  for (const [F, a, c, l] of p.fac) { const s = F === 'N' || F === 'W' ? -OUT : OUT, q = face(p, F, (a + c) / 2, l); g.wall(skinOf(q, f, F), F, a * CM - .02, c * CM + .02, l * CM + s, 0, fh); if (q && wide) { const k = F + '|' + q.u[1] + q.u[2] + '|' + Math.round(l / 12); (W[k] ??= { F, l, q, a, c, w: [] }).a = Math.min(W[k].a, a); W[k].c = Math.max(W[k].c, c); } }
  for (const q of p.ops) {
    if (q[6] === '0') continue; const k = q[0], h = q[1] === 'h', neg = q[6] === '-', F = h ? neg ? 'N' : 'S' : neg ? 'W' : 'E', lc = neg ? q[4] : q[5], l = lc * CM, s = neg ? -1 : 1, a = q[2] * CM, c = q[3] * CM, o = l + s * OUT, fc = face(p, F, (q[2] + q[3]) / 2, lc), w = skinOf(fc, f, F);
    if (k === 'Y') { g.wall('w_st', F, a - .02, c + .02, o, 2.4, fh); g.win(F, a, c, o - s * .3, 0, 2.4, seed(a, l), 1); band(g, F, a - .8, c + .8, l, 2.5, 2.85, 2.2); continue; }
    const dp = .16, i = l - s * dp, y0 = k === 'K' ? 1.05 : k === 'D' ? 0 : .06, y1 = k === 'K' ? 2.1 : top; g.wall(w, F, a - .02, c + .02, o, y1, fh); if (y0) g.wall(w, F, a - .02, c + .02, o, 0, y0); if (k === 'L') g.wall('lv', F, a, c, i, y0, y1); else if (k === 'D') g.wall('w_dg', F, a, c, i, y0, y1); else g.win(F, a, c, i, y0, y1, seed(a, l), w === 'w_tl' ? 1 : 0);
    for (const [e, t] of h ? [['E', a], ['W', c]] : [['S', a], ['N', c]]) g.wall('s', e, Math.min(i, o), Math.max(i, o), t, y0, y1, [.62, .62, .62]); h ? g.flat('s', a, Math.min(i, o), c, Math.max(i, o), y0, GRY) : g.flat('s', Math.min(i, o), a, Math.max(i, o), c, y0, GRY); h ? g.flat('s', a, Math.min(i, o), c, Math.max(i, o), y1, GRY, 1) : g.flat('s', Math.min(i, o), a, Math.max(i, o), c, y1, GRY, 1);
    if (fc && wide) { const kk = F + '|' + fc.u[1] + fc.u[2] + '|' + Math.round(lc / 12), m = W[kk] ??= { F, l: lc, q: fc, a: q[2], c: q[3], w: [] }; m.a = Math.min(m.a, q[2]); m.c = Math.max(m.c, q[3]); m.w.push([q[2], q[3]]); }
  }
  for (const k in W) { const m = W[k], A = m.q.u[0].startsWith('59A'), fr = A ? m.q.d === 'S' : m.q.d !== 'N' && m.q.d !== 'W', L = m.c - m.a, l = m.l * CM + (m.F === 'N' || m.F === 'W' ? -OUT : OUT); if (L < 260) continue;
    if (fr || A && 'EW'.includes(m.q.d)) { fin(g, m.F, m.a * CM + .16, l, 0, fh, .34, .34); fin(g, m.F, m.c * CM - .16, l, 0, fh, .34, .34); } // 모서리 흰 띠
    if (fr) { const at = new Set(); for (const [a, c] of m.w) { at.add(Math.round(a - 9)); at.add(Math.round(c + 9)); } for (const x of at) if (x > m.a + 40 && x < m.c - 40) fin(g, m.F, x * CM, l, 0, fh, .13, .22); if (f % 4 === 3) band(g, m.F, m.a * CM, m.c * CM, l, -.12, .12, .24); }
    else if (A && 'EW'.includes(m.q.d)) for (let x = m.a + 120; x < m.c - 80; x += 120) fin(g, m.F, x * CM, l, 0, fh, .05, .07); // 유리 측벽의 가는 틀
    else if (f % 4 === 3) band(g, m.F, m.a * CM, m.c * CM, l, -.08, .08, .12); }
  if (p.sg) podium(g, b, p, fh);
  return g;
}
// 1층 커뮤니티: 유리벽·처마·지붕·데크
const PM = { deck: ['dk', 0xb98f63] };
function podium(g, b, p, fh) {
  const seed = (a, c) => h01(a, c, +b), gh = fh - .95, wh = b === '102' ? WHT : hex(0xe4e5e4);
  for (const q of p.sg) { const [x0, z0, x1, z1] = q.slice(0, 4).map(v => v * CM), L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue; if (q[5] === 'rl') { g.wallP('rl', x0, z0, x1, z1, 0, 1.15, 1, W1, [0, 0, L, 0, L, 1.12, 0, 1.12]); continue; } if (q[5] !== 'g' || q[6]) continue; for (const s of [1, -1]) { g.winP(x0, z0, x1, z1, 0, gh, seed(x0, z1), 1, s); g.wallP('s', x0, z0, x1, z1, gh, fh, s, wh); } }
  for (const q of p.dr) { const [x0, z0, x1, z1] = q.slice(0, 4).map(v => v * CM); for (const s of [1, -1]) { g.winP(x0, z0, x1, z1, 0, gh, seed(z0, x0), 1, s); g.wallP('s', x0, z0, x1, z1, gh, fh, s, wh); } }
  for (const [m, , v, ix] of p.pf) if (PM[m]) g.tri(PM[m][0], [v, ix], .03, hex(PM[m][1]));
  const lawn = b !== '102'; for (const t of p.cv) { g.tri('s', t, fh, lawn ? hex(0xcfd3cf) : WHT); g.rings(t, (a, c, d, e, s) => { g.wallP('s', a, c, d, e, fh - .3, fh + .75, s, wh); g.wallP('s', a, c, d, e, fh, fh + .75, -s, wh); });
    if (lawn) { const X = t[0].filter((_, i) => !(i & 1)).map(v => v * CM), Z = t[0].filter((_, i) => i & 1).map(v => v * CM), [x0, x1, z0, z1] = b === '101' ? [Math.max(...X) - 21.5, Math.max(...X) - 1.6, Math.min(...Z) + 2, Math.min(...Z) + 9.4] : [Math.max(...X) - 16.5, Math.max(...X) - 2.6, Math.max(...Z) - 9.8, Math.max(...Z) - 2.2]; const n = 6; for (let i = 0; i < n; i++) g.box('gr', x0 + (x1 - x0) * i / n, fh, z0, x0 + (x1 - x0) * (i + 1) / n - .5, fh + .22, z1, GREEN[i % 2 ? 1 : 3], 0); } }
}

// ── 옥상 ──
const ext_ = t => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < t[2][0]; k++) { const x = t[0][k * 2] * CM, z = t[0][k * 2 + 1] * CM; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0, z0, x1, z1]; };
export function flatRoof(g, t, y) { g.tri('s', t, y, hex(0xc3c6c4)); g.rings(t, (a, c, d, e, s) => { g.wallP('w_lg', a, c, d, e, y - .05, y + 1.2, s); g.wallP('s', a, c, d, e, y, y + 1.2, -s, WHT); }); }
// 태양광: 남쪽(대각선 -x,+z)으로 기운 큰 판
export function solar(g, [x0, z0, x1, z1], y, col = hex(0x9fb6cf)) { x0 += .5; z0 += .5; x1 -= .5; z1 -= .5; const w = x1 - x0, d = z1 - z0, h = (x, z) => y + 1.7 + ((x - x0) / w * .5 + (z1 - z) / d * .5) * Math.min(3.2, (w + d) * .13), P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, h(x, z), z]), n = (() => { const a = [P[1][0] - P[0][0], P[1][1] - P[0][1], 0], b = [0, P[3][1] - P[0][1], P[3][2] - P[0][2]]; return nrm(cross(b, a)); })(), up = n[1] < 0 ? n.map(v => -v) : n; g.quad('pvr', P[3], P[2], P[1], P[0], up, [0, d, w, d, w, 0, 0, 0], col); g.quad('s', P[0], P[1], P[2], P[3], up.map(v => -v), [0, 0, 1, 0, 1, 1, 0, 1], [.55, .57, .6]); for (let i = 0; i < 4; i++) beam(g, 'wm', P[i], P[(i + 1) % 4], .22, .3, W1); for (const [x, z] of [[x0 + .3, z0 + .3], [x1 - .3, z0 + .3], [x1 - .3, z1 - .3], [x0 + .3, z1 - .3]]) g.box('wm', x - .12, y, z - .12, x + .12, h(x, z), z + .12, W1, 0); }
// 꼭대기 흰 틀: 기둥·보·빗살
export function crown(g, [x0, z0, x1, z1], y, H = 6.6, ax = 0) { const t = .75; for (const [x, z] of [[x0, z0], [x1 - t, z0], [x0, z1 - t], [x1 - t, z1 - t]]) g.box('wm', x, y, z, x + t, y + H, z + t, W1, 0); for (const z of [z0, z1 - t]) g.box('wm', x0, y + H - 1.15, z, x1, y + H, z + t, W1); for (const x of [x0, x1 - t]) g.box('wm', x, y + H - 1.15, z0, x + t, y + H, z1, W1); const L = ax ? z1 - z0 : x1 - x0, n = Math.round(L / 1.05); for (let i = 1; i < n; i++) { const v = (ax ? z0 : x0) + L * i / n; ax ? g.box('wm', x0 + t, y + H - .8, v - .16, x1 - t, y + H - .15, v + .16, W1) : g.box('wm', v - .16, y + H - .8, z0 + t, v + .16, y + H - .15, z1 - t, W1); } const m = Math.max(1, Math.round((ax ? x1 - x0 : z1 - z0) / 4)); void m; for (const q of [z0, z1 - t]) for (let i = 1, k = Math.round((x1 - x0) / 3.6); i < k; i++) g.box('wm', x0 + (x1 - x0) * i / k - .18, y, q + .1, x0 + (x1 - x0) * i / k + .18, y + H - 1.1, q + .5, W1, 0); for (const q of [x0, x1 - t]) for (let i = 1, k = Math.round((z1 - z0) / 3.6); i < k; i++) g.box('wm', q + .1, y, z0 + (z1 - z0) * i / k - .18, q + .5, y + H - 1.1, z0 + (z1 - z0) * i / k + .18, W1, 0);
  g.box('w_lg', x0 + 2.2, y, z0 + 2, x1 - 2.2, y + H - 2, z1 - 2, W1); }
const CR = { 101: [3, 1], 102: [2, 0], 103: [2, 0] };
// 위층에 세대가 없는 자리마다 지붕을 덮는다(원점은 층 평면 원점)
export function roofs(b, F, P, L) {
  const g = new Geo(), fs = Object.keys(F).map(Number).sort((a, c) => a - c), last = fs.at(-1);
  for (const f of fs) { if (f < 3) continue; const p = P[F[f]], q = P[F[f + 1]], y = L[f] + FH; p.no.forEach((n, i) => { if (q && q.no.includes(n)) return; const t = p.uo[n], bx = ext_(t); flatRoof(g, t, y); if (CR[b][0] === n && f >= last - 1) return; solar(g, bx, y + .1); }); if (!q) { g.tri('s', p.ol, y - .01, hex(0xc3c6c4)); g.rings(p.ol, (a, c, d, e, s) => { g.wallP('w_lg', a, c, d, e, y - .05, y + 1.2, s); g.wallP('s', a, c, d, e, y, y + 1.2, -s, WHT); }); const u = ext_(p.uo[CR[b][0]]), o = ext_(p.ol), cx = b === '101' ? [u[0] + .4, 45.2 - .05 - 43.88 + 7.6, u[2] - .2, u[3] - .4] : [b === '102' ? 14.6 : 14.4, u[1] + .3, u[2] - .4, u[3] - .3]; void o; crown(g, cx, y, 6.8, CR[b][1]); } }
  return g;
}
// ── 군관사(104·105동): 배치도 외곽선 × 35층·33층. 창 배열은 조감도를 따른 추정 ──
export function massTower(b, ring, top) {
  const g = new Geo(), n = ring.length, ed = []; let A = 0; for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; } const sg = A > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) continue; const h = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]), F = h ? (q[0] - p[0]) * sg > 0 ? 'N' : 'S' : (q[1] - p[1]) * sg > 0 ? 'E' : 'W', a = h ? Math.min(p[0], q[0]) : Math.min(p[1], q[1]), l = h ? (p[1] + q[1]) / 2 : (p[0] + q[0]) / 2; ed.push({ F, a, c: a + L, l, L }); }
  for (let f = 1; f <= top; f++) { const y = f === 1 ? -.3 : lev(f), fh = lev(f + 1) - y; for (const e of ed) { const s = e.F === 'N' || e.F === 'W' ? -1 : 1, mat = f < 3 ? 'w_st' : e.F === 'S' ? 'w_nv' : (e.F === 'E' || e.F === 'W') && e.L > 7 ? 'w_tl' : e.F === 'N' && e.L > 14 ? 'w_nv' : 'w_gy', bay = e.L > 5 ? Math.max(1, Math.round(e.L / 3.5)) : 0, w = mat === 'w_tl' ? 1.1 : 2.1, Y0 = y + (f < 3 ? .5 : .1), Y1 = y + (f < 3 ? 2.9 : 2.35);
      if (!bay) { g.wall(mat, e.F, e.a, e.c, e.l, y, y + fh); continue; } g.wall(mat, e.F, e.a, e.c, e.l, y, Y0); g.wall(mat, e.F, e.a, e.c, e.l, Y1, y + fh); let x = e.a; for (let i = 0; i < bay; i++) { const m = e.a + (i + .5) * e.L / bay, u = m - w / 2, v = m + w / 2; g.wall(mat, e.F, x, u, e.l, Y0, Y1); g.win(e.F, u, v, e.l - s * .12, Y0, Y1, h01(u, f, e.l), mat === 'w_tl' ? 1 : 0); x = v; } g.wall(mat, e.F, x, e.c, e.l, Y0, Y1);
      if (f > 2) { if (e.L > 7) { fin(g, e.F, e.a + .17, e.l, y, y + fh, .34, .34); fin(g, e.F, e.c - .17, e.l, y, y + fh, .34, .34); } if (mat === 'w_nv') for (let i = 0; i <= bay; i++) if (i && i < bay) fin(g, e.F, e.a + i * e.L / bay, e.l, y, y + fh, .15, .24); if (mat === 'w_nv' && f % 4 === 3) band(g, e.F, e.a, e.c, e.l, y - .12, y + .12, .24); } } }
  return g;
}
