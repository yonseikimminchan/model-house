// 단지 외관: 세대 평면의 외곽선·창 자리 × 동·호 배치 × 동호배치표의 층수를 그대로 세운다. 단위 m, x=동(22° 북), z=남(배치도 그림의 가로·세로)
import { Geo, W1, hex, h01, blob, beam } from './geo.js';
import { OPS } from './build.js';
import D from './data.js';
export const FH = 3.05, Y = f => f < 0 ? f * 4.2 : f <= 1 ? 0 : 4.8 + (f - 2) * FH;      // 층고는 자료에 없어 3.05m(1층 필로티 4.8m)로 추정
export const NORTH = [.3746, -.9272], EAST = [.9272, .3746];
const S = D.site, UN = D.units;
export const BLD = Object.keys(S.B).map(Number).sort((a, b) => a - b);
// 그린테라스: 두 층을 비운 하늘 정원. lo=바닥 층, door=홀에서 나가는 유리 미닫이문 [축, a, b, c0, c1](동 좌표 cm, 바깥이 c0 쪽), give=테라스에 내주는 홀 자락(그 층에는 현관이 없다), clr=걷어 내는 벽, ol=바닥 외곽선(m), at=[서는 자리, 보는 자리], f=화단·의자
const T97 = (lo, X, Z) => ({ lo, door: ['v', Z + 23, Z + 313, X - 24, X], give: [[X - 5, Z + 80, 5, 105]], ol: [[-850, -325], [-723, -325], [-723, -440], [-34, -440], [-34, -24], [-4, -24], [-4, 326], [226, 326], [226, 1067], [239, 1067], [239, 1301], [-671, 1301], [-671, 1169], [-850, 1169]].map(([x, z]) => [(X + x) / 100, (Z + z) / 100]), at: [-250, 168, -900, 168].map((v, i) => (v + (i % 2 ? Z : X)) / 100),
  f: [['lawn', -580, -330, 340, 340, 'N'], ['tbed', -186, -424, 136, 372, 'N'], ['tbed', 76, 400, 134, 630, 'N'], ['ttree', -560, 420, 260, 260, 'N'], ['bench', -620, 420, 46, 260, 'E'], ['bench', -286, 420, 46, 260, 'E'], ['tbed', -560, 760, 260, 130, 'N'], ['cafe', -780, -250, 150, 150, 'N'], ['cafe', -780, 60, 150, 150, 'N'], ['lounge', -500, 1120, 80, 80, 'S'], ['lounge', -380, 1120, 80, 80, 'S'], ['lounge', -120, 1120, 80, 80, 'S'], ['lounge', 0, 1120, 80, 80, 'S']].map(([t, x, z, ...q]) => [t, X + x, Z + z, ...q]) });
export const TERR = {
  '102-3': { lo: 27, door: ['h', 3600, 3930, 2452, 2497], give: [[3580, 2272, 165, 225], [3640, 2257, 105, 15]], clr: [[3580, 2230, 190, 222]], ol: [[32.21, 13.2], [40.88, 13.2], [40.88, 11.88], [49.94, 11.88], [49.94, 13.79], [51.15, 13.79], [51.15, 19.93], [49.45, 19.93], [49.45, 24.51], [35.8, 24.51], [35.8, 22.58], [35.22, 22.58], [35.22, 22.41], [32.21, 22.41]], at: [37.6, 21.6, 38.6, 12],
    f: [['lawn', 3440, 1660, 620, 400, 'N'], ['tbed', 3236, 1400, 136, 800, 'N'], ['tbed', 4060, 2306, 850, 130, 'N'], ['ttree', 4180, 1660, 280, 280, 'N'], ['bench', 4180, 1600, 280, 46, 'N'], ['bench', 4180, 1954, 280, 46, 'S'], ['tbed', 4490, 1700, 150, 200, 'N'], ['cafe', 3560, 1410, 150, 150, 'N'], ['cafe', 3800, 1410, 150, 150, 'N'], ['lounge', 4800, 1440, 80, 80, 'E'], ['lounge', 4800, 1560, 80, 80, 'E'], ['lounge', 4800, 1800, 80, 80, 'E']] },
  '103-1': T97(27, 1338, 2440), '107-1': T97(27, 1178, 2245),
  '108-1': { lo: 26, door: ['h', 2085, 2440, 2940, 2962], give: [[2225, 2942, 100, 20]], ol: [[31.61, 27.14], [24.5, 27.14], [24.5, 29.4], [20.49, 29.4], [20.49, 27.9], [17.64, 27.9], [17.64, 21.61], [16.05, 21.61], [16.05, 13.94], [17.96, 13.94], [17.96, 12.72], [23.99, 12.72], [23.99, 17.21], [31.61, 17.21]], at: [21.3, 26, 20.2, 12],
    f: [['lawn', 1740, 1700, 600, 400, 'N'], ['tbed', 2500, 2566, 630, 130, 'N'], ['ttree', 2440, 2040, 280, 280, 'N'], ['bench', 2440, 1980, 280, 46, 'N'], ['bench', 2440, 2334, 280, 46, 'S'], ['tbed', 2750, 2080, 150, 200, 'N'], ['tbed', 1790, 2260, 130, 480, 'N'], ['cafe', 1700, 1470, 150, 150, 'N'], ['cafe', 1960, 1370, 150, 150, 'N'], ['lounge', 3010, 1820, 80, 80, 'E'], ['lounge', 3010, 1940, 80, 80, 'E'], ['lounge', 3010, 2160, 80, 80, 'E']] }
};
export const terrAt = (b, f) => { for (const [k, t] of Object.entries(TERR)) if (+k.slice(0, 3) === b && (f === t.lo || f === t.lo + 1)) return t; return null; };
const GRP = { 102: 'A', 108: 'A', 101: 'C', 109: 'C' }; export const grp = b => GRP[b] || 'B';
const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const inP = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c; } return c; };
export function ears(P) { const n = P.length, ix = [...Array(n).keys()], out = [], s = Math.sign(area(P)) || 1, X = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s; let g = 0; while (ix.length > 3 && g++ < 999) { let ok = false; for (let i = 0; i < ix.length; i++) { const a = ix[(i + ix.length - 1) % ix.length], b = ix[i], c = ix[(i + 1) % ix.length]; if (X(P[a], P[b], P[c]) <= 1e-7) { if (Math.abs(X(P[a], P[b], P[c])) <= 1e-7) { ix.splice(i, 1); ok = true; break; } continue; } if (ix.some(j => j !== a && j !== b && j !== c && X(P[a], P[b], P[j]) >= 0 && X(P[b], P[c], P[j]) >= 0 && X(P[c], P[a], P[j]) >= 0)) continue; out.push(a, b, c); ix.splice(i, 1); ok = true; break; } if (!ok) break; } if (ix.length === 3) out.push(...ix); return out; }
const less = (r, h) => { const a = Math.max(r[0], h[0]), b = Math.max(r[1], h[1]), c = Math.min(r[2], h[2]), d = Math.min(r[3], h[3]); return c - a < .005 || d - b < .005 ? [r] : [[r[0], r[1], r[2], b], [r[0], d, r[2], r[3]], [r[0], b, a, d], [c, b, r[2], d]].filter(q => q[2] - q[0] > .005 && q[3] - q[1] > .005); };
export const cap = (g, k, P, y, col, down) => g.tri(k, [P.flat(), ears(P)], y, col, down, 1);
// 변: 바깥 법선 n, 오른쪽 방향 r(바깥에서 볼 때), a는 바깥에서 볼 때 왼쪽 끝
export function edges(P) { const s = Math.sign(area(P)); return P.map((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [d[1] * s, -d[0] * s], r = [n[1], -n[0]], f = r[0] * d[0] + r[1] * d[1] > 0; return { i, p, q, L, d, n, f, a: f ? p : q, r }; }); }

// ── 동 좌표계 ──
export const byB = {};
for (const b of BLD) {
  const s = S.B[b], t = s.th * Math.PI / 180, c = Math.cos(t), q = Math.sin(t), R = s.R, W = (x, z) => { x -= R; z -= R; return [s.c[0] + x * c - z * q, s.c[1] + x * q + z * c]; }, B = byB[b] = { b, s, th: t, W, o: W(0, 0), inv: (x, z) => { x -= s.c[0]; z -= s.c[1]; return [x * c + z * q + R, -x * q + z * c + R]; }, parts: [], base: {}, cores: s.core.ol.map(p => ({ p: p.map(v => W(...v)), lp: p })) };
  B.mk = (ty, op, X, Z) => {
    const u = UN[ty], m = OPS[op](u.w, u.h), at = (x, z) => [(m[0] * x + m[2] * z + m[4] + X) / 100, (m[1] * x + m[3] * z + m[5] + Z) / 100], ol = u.ol.map(p => at(p[0] * 100, p[1] * 100)), dir = (a, e) => [m[0] * a + m[2] * e, m[1] * a + m[3] * e];
    const wins = u.ops.filter(o => o[6] !== '0' && 'WFKL'.includes(o[0])).map(o => { const h = o[1] === 'h', sg = o[6] === '-' ? -1 : 1, k = sg < 0 ? o[4] : o[5], A = h ? at(o[2], k) : at(k, o[2]), C = h ? at(o[3], k) : at(k, o[3]); return { k: o[0], a: A, c: C, n: h ? dir(0, sg) : dir(sg, 0) }; });
    const box = r => { const p = at(r[0], r[1]), q = at(r[0] + r[2], r[1] + r[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }, V = u.rooms.filter(r => r.m === 'void'), sb = [...u.walls, ...u.shafts, ...u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r), ...u.ops.map(o => o[1] === 'h' ? [o[2], o[4], o[3] - o[2], o[5] - o[4]] : [o[4], o[2], o[5] - o[4], o[3] - o[2]])].map(box);
    return { ty, op, sb, vd: V.flatMap(r => r.r).map(box), m: [m[0], m[1], m[2], m[3], m[4] + X, m[5] + Z], ol, P: ol.map(p => W(...p)), wins, rail: u.rail.map(g => [W(...at(g[0], g[1])), W(...at(g[2], g[3]))]) };
  };
  for (const [i, ty, op, X, Z, fl] of s.L) {
    B.base[i] = { i, fl, ...B.mk(ty, op, X, Z) };
    for (const [lo, hi] of fl) B.parts.push({ b, i, t: ty, lo, hi, k: 0 }); const t = TERR[`${b}-${i}`]; if (t) { t.b = b; t.i = i; t.P = t.ol.map(p => W(...p)); B.parts.push({ b, i, t: '*그린테라스', lo: t.lo, hi: t.lo + 1, k: 2, ter: t }); }
  }
}
// 펜트하우스: 제 평면의 외곽선으로 세운다. of는 층마다의 모양(200은 두 층)
export const PHT = {}; for (const [t, p] of Object.entries(S.PH)) { PHT[t] = p; const of = Object.fromEntries(Object.entries(p.pl).map(([f, q]) => [f, byB[p.b].mk(...q)])); for (const i of p.l) byB[p.b].parts.push({ b: p.b, i, t, lo: p.f[0], hi: p.f[1], k: 3, m: i !== p.l[0], of }); }
export const COM = S.CO; for (const [n, b, l, f] of COM) for (const i of l) byB[b].parts.push({ b, i, t: '#' + n, lo: f, hi: f, k: 1 });
export const PART = []; for (const b of BLD) { const B = byB[b]; B.parts.sort((p, q) => p.i - q.i || p.lo - q.lo).forEach((p, n) => { p.id = (b - 100) * 100 + n; p.P = (p.ter || (p.of ? p.of[p.lo] : B.base[p.i])).P; PART.push(p); }); const A = [...Object.values(B.base).flatMap(o => o.P), ...B.cores.flatMap(o => o.p)], xs = A.map(p => p[0]), zs = A.map(p => p[1]); B.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; B.c = [(B.bb[0] + B.bb[2]) / 2, (B.bb[1] + B.bb[3]) / 2]; B.top = Math.max(...B.parts.map(p => p.hi)); B.R = Math.hypot(B.bb[2] - B.bb[0], B.bb[3] - B.bb[1]) / 2; B.lines = Object.keys(B.base).length;
  // 승강기홀 덩어리는 붙어 있는 라인 가운데 가장 높은 층까지
  B.cores.forEach((c, n) => { const E = edges(c.p); let h = 0; for (const o of Object.values(B.base)) { const near = o.P.some(p => c.p.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 3.4)) || E.some(e => inP(o.P, e.a[0] + e.r[0] * e.L / 2 + e.n[0] * .6, e.a[1] + e.r[1] * e.L / 2 + e.n[1] * .6)); if (near) h = Math.max(h, ...B.parts.filter(p => p.i === o.i).map(p => p.hi)); } c.h = h || B.top; c.id = (b - 100) * 100 + 90 + n; }); }
export const partAt = (b, i, f) => byB[b].parts.find(p => p.i === i && f >= p.lo && f <= p.hi);
const TYC = { 49: 0x8f86c9, 59: 0xe68aa6, 84: 0x5aa7d6, 97: 0x2f6fc0, 111: 0x7fb23a, 136: 0xe08a2c, 151: 0xe2c02c, 172: 0xb9783a, 200: 0xc94b66, 202: 0x2f9ea6, 218: 0xd77a6a };
export const tyCol = t => { const m = /^(\d+)/.exec(t); return m ? TYC[m[1]] || 0x888888 : t[0] === '#' ? 0xe9d9a8 : t[0] === '*' ? 0x8fb35a : 0x666666; };
const WHI = hex(0xf2f1ec), CHA = hex(0x33363c), GLD = hex(0xa8926c), NVY = hex(0x26324a), IVO = hex(0xe6e0d3), GRY = hex(0xbfc1c1);

export class Skin {
  constructor() { this.p = []; this.n = []; this.a = []; this.w = []; this.c = []; this.i = []; }
  seg(e, u0, u1, y0, y1, st, win, id, sd, col) { const v = this.p.length / 3, at = u => [e.a[0] + e.r[0] * u, e.a[1] + e.r[1] * u], A = at(u0), B = at(u1); this.p.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]); for (let k = 0; k < 4; k++) { this.n.push(e.n[0], 0, e.n[1]); this.a.push(k === 0 || k === 3 ? u0 : u1, e.L, st, sd); this.w.push(win[0], win[1], win[2], id); this.c.push(...col); } this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); }
}
const KN = { F: 0, W: 0, K: 1, L: 2 };
function winsOn(o, B, e) { // 이 변에 난 창: 변을 따라 잰 자리
  const out = []; for (const w of o.wins) { const n = [w.n[0] * Math.cos(B.th) - w.n[1] * Math.sin(B.th), w.n[0] * Math.sin(B.th) + w.n[1] * Math.cos(B.th)]; if (n[0] * e.n[0] + n[1] * e.n[1] < .9) continue; const [A, C] = [w.a, w.c].map(p => B.W(...p)), pd = (A[0] - e.a[0]) * e.n[0] + (A[1] - e.a[1]) * e.n[1]; if (Math.abs(pd) > .5) continue; const u = [A, C].map(p => (p[0] - e.a[0]) * e.r[0] + (p[1] - e.a[1]) * e.r[1]).sort((x, y) => x - y); if (u[1] < .2 || u[0] > e.L - .2) continue; out.push([Math.max(.12, u[0]), Math.min(e.L - .12, u[1]), KN[w.k], w.k]); } return out.sort((a, b) => a[0] - b[0]);
}
// 아랫단 돌 마감이 끝나는 층(사진): 창 없는 옆벽은 9층, 나머지는 5층이나 7층
const podTop = (r, e, blank) => blank && e.L > 2.4 ? 9 : h01(r.b, r.i, 11) > .7 ? 7 : 5;
const free = (lo, hi, iv) => { const F = []; let s = null; for (let f = lo; f <= hi + 1; f++) { const c = f > hi || iv.some(v => f >= v[0] && f <= v[1]); if (!c && s === null) s = f; if (c && s !== null) { F.push([s, f - 1]); s = null; } } return F; };
const covered = (B, me, e, u0, u1) => { const um = (u0 + u1) / 2, x = e.a[0] + e.r[0] * um + e.n[0] * .6, z = e.a[1] + e.r[1] * um + e.n[1] * .6, iv = []; for (const q of B.parts) if (q.i !== me && q.k !== 2 && inP(q.P, x, z)) iv.push([q.lo, q.hi]); for (const c of B.cores) if (inP(c.p, x, z)) iv.push([1, c.h]); return iv; };
const fr = (g, e, u, w, o, y0, y1, col, k = 'fr') => { const c = [e.a[0] + e.r[0] * u + e.n[0] * o / 2, e.a[1] + e.r[1] * u + e.n[1] * o / 2]; g.boxP(k, c[0], c[1], w, Math.abs(o), Math.atan2(e.r[1], e.r[0]), y0, y1, col); };
// 불빛 띠: g=무리(0 102동 유리 크라운, 1 외곽선, 2 루버, 3 101동 옥상 바, 4 층 사이 가로등, 5 문주, 6 109동 옥상 바, 7 108동 유리 크라운)
export const LED = { glass: 0, line: 1, fin: 2, bar: 3, sill: 4, gate: 5, bar109: 6, glass108: 7 }; const lc = (g, b, s = 0) => [(g === 0 && b === 108 ? 7 : g === 3 && b === 109 ? 6 : g) / 8 + .01, (b % 100) / 16, s];

export function towers() {
  const sk = new Skin(), g = new Geo(), led = new Geo(), ter = [], ent = [];
  for (const b of BLD) {
    const B = byB[b], G = grp(b), a0 = B.th;
    // 라인마다 외벽 무늬를 정한다: 거실 쪽 큰 면은 남색 유리, 옆면과 뒷면은 흰 틀
    for (const r of B.parts.flatMap(r => r.k !== 3 ? [r] : r.m ? [] : Object.entries(r.of).map(([f, o]) => ({ ...r, lo: +f, hi: +f, P: o.P, o })))) {
      const P = r.P, E = r.E || edges(P), o = r.o || B.base[r.i], y0 = Y(r.lo), y1 = Y(r.hi + 1), tc = hex(tyCol(r.t)), sd = h01(b, r.i, 3), up = B.parts.some(q => q.k !== 3 && q.i === r.i && q.lo === r.hi + 1), low = !B.parts.some(q => q.i === r.i && q.lo < r.lo);
      // 복층은 위아래가 트인 자리를 비우고 덮는다
      const tile = (k, R, cut, y, dn) => { const v = [], ix = []; for (const q of cut.reduce((L, h) => L.flatMap(q => less(q, h)), R)) { const p = [[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]].map(c => B.W(...c)), n = v.length / 2; v.push(...p.flat()); ix.push(...ears(p).map(i => i + n)); } g.tri(k, [v, ix], y, W1, dn, 1); };
      if (r.t === '200') { const lo = r.of[34], hi = r.of[35]; if (r.lo === 34) { tile('rf', lo.sb, hi.vd, y1); cap(g, 'sf', P, y0, W1, 1); } else { cap(g, 'rf', P, y1, W1); tile('sf', hi.sb, [], y0, 1); } }
      else { if (!up) cap(g, 'rf', P, y1, W1); if (low || r.k === 3) cap(g, 'sf', P, y0, W1, 1); }
      for (const [a, c] of o.rail || []) if (r.k === 3) { g.wallP('gls', a[0], a[1], c[0], c[1], y0 + .1, y0 + 1.25, -1, W1); }
      if (r.k === 2) { ter.push(terrace(led, B, r.ter)); continue; }
      for (const e of E) {
        if (e.L < .12) continue; let W = winsOn(o, B, e); const front = W.some(w => w[3] === 'F'), sh = !!UN[o.ty].sh; if (r.k === 1) W = W.map(([p, q, k, c]) => [Math.max(.15, p - .4), Math.min(e.L - .15, q + .4), k, c]);
        const cut = [0]; for (let i = 1; i < W.length; i++) cut.push((W[i - 1][1] + W[i][0]) / 2); cut.push(e.L); const pt = podTop(r, e, !W.length); if (!W.length) W = [null];
        W.forEach((w, j) => {
          const u0 = cut[j], u1 = cut[j + 1], F = free(r.lo, r.hi, covered(B, r.i, e, u0, u1)); if (!F.length) return;
          let st = 0; if (w && front) { const n = W.length, edge = j === 0 || j === n - 1; st = G === 'A' ? 1 : G === 'B' ? (n > 2 ? (j === 0 ? 0 : 1) : 1) : edge && n > 1 ? 0 : 1; } else if (w && w[2] === 0 && G === 'A' && sd > .35) st = j % 2 ? 0 : 1; else if (!w && e.L > .9 && e.L < 3.4 && G !== 'A' && h01(b * 3 + r.i, e.i) > .42) st = 3; void sh;
          for (const [f0, f1] of F) { sk.seg(e, u0, u1, Y(f0), Y(f1 + 1), st, w ? [w[0], w[1], r.k === 1 ? 3 : w[2]] : [-9, -9, 0], r.id, pt + Math.min(.999, h01(r.id, e.i, j)), tc); if (f0 <= pt && f1 > pt) fr(g, e, (u0 + u1) / 2, u1 - u0 + .02, .07, Y(pt + 1) - .05, Y(pt + 1) + .05, CHA); if (f1 > pt) relief(g, led, e, u0, u1, Math.max(f0, pt + 1), f1, w, st, G, r, j); }
          if (!w && e.L > 3 && F.some(([a, c]) => a < 10 && c > 11)) (B.blank ||= []).push(e);
        });
      }
      // 필로티
      if (low && r.lo > 1) { cap(g, 'sf', P, 3.5, hex(0x8d8a84), 1); cap(g, 'pv', P, .035, W1); }
    }
    for (const c of B.cores) {
      const E = edges(c.p), yt = Y(c.h + 1) + (G === 'C' ? 3.4 : 5), tint = hex(0xe4e3de);
      for (const e of E) { if (e.L < .25) continue; const x = e.a[0] + e.r[0] * e.L / 2 + e.n[0] * .6, z = e.a[1] + e.r[1] * e.L / 2 + e.n[1] * .6, F = free(1, c.h, B.parts.filter(r => r.k === 2 ? inP(r.P, x, z) && inP(r.P, x - e.n[0] * 1.2, z - e.n[1] * 1.2) : inP(r.P, x, z)).map(r => [r.lo, r.hi])); for (const [f0, f1] of F) { if (f1 >= 2) sk.seg(e, 0, e.L, f0 === 1 ? 3.5 : Y(Math.max(2, f0)), Y(f1 + 1), 5, e.L > 2.4 ? [e.L / 2 - .5, e.L / 2 + .5, 5] : [-9, -9, 0], c.id, .6, tint); } sk.seg(e, 0, e.L, Y(c.h + 1), yt, 5, [-9, -9, 0], c.id, .8, tint); }
      cap(g, 'rf', c.p, yt, W1); cap(g, 'sf', c.p, 3.52, hex(0x8d8a84), 1);
    }
    ent.push(ground(g, B)); crown(g, led, B, G);
  }
  return { sk, g, led, ter, ent };
}
// 위층에만 있는 좁고 긴 돌기(폭 1.25m 아래)를 잘라 낸 홀 테두리. 1층에서는 문 앞을 가리는 벽이 된다
export const trim = P => { let q = P.map(p => p.slice()); for (let t = 0; t < 8; t++) { const n = q.length, A = q.reduce((s, p, i) => s + p[0] * q[(i + 1) % n][1] - p[1] * q[(i + 1) % n][0], 0), L = (i, j) => Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]); let hit = 0;
  for (let i = 0; i < n && !hit; i++) { const [z, a, b, c] = [(i + n - 1) % n, i, (i + 1) % n, (i + 2) % n], w = L(a, b), cr = (p, o, r) => ((q[o][0] - q[p][0]) * (q[r][1] - q[o][1]) - (q[o][1] - q[p][1]) * (q[r][0] - q[o][0])) * A; if (w > 1.25 || w < .01 || cr(z, a, b) < 1e-6 || cr(a, b, c) < 1e-6) continue; const m = Math.min(L(z, a), L(b, c)); if (m < .8) continue; const u = [(q[z][0] - q[a][0]) / L(z, a), (q[z][1] - q[a][1]) / L(z, a)]; for (const k of [a, b]) q[k] = [q[k][0] + u[0] * m, q[k][1] + u[1] * m]; hit = 1; }
  if (!hit) break; q = q.filter((p, i) => { const o = q[(i + 1) % q.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > .01; }); q = q.filter((p, i) => { const n = q.length, a = q[(i + n - 1) % n], c = q[(i + 1) % n]; return Math.abs((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) > 1e-4; }); } return q; };
// ── 1층 ── 돌 벽(기둥·인방·안쪽 벽체), 출입구 앞 처마, 포장. E=걸을 때 실내 모형이 대신하는 홀 바깥벽과 유리문
export const signUV = i => { const c = i % 6, r = i / 6 | 0, k = 1 / 1024; return [(c * 160 + 2) * k, 1 - ((r + 1) * 208 - 2) * k, ((c + 1) * 160 - 2) * k, 1 - (r * 208 + 2) * k]; };
const DRK = hex(0x2b2c2f), BRZ = hex(0x7a5233);
function ground(g, B) {
  const E = new Geo(), box = (G, k, r, y0, y1, c) => lb(G, k, B, Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3]), y0, y1, c), rot = n => [n[0] * Math.cos(B.th) - n[1] * Math.sin(B.th), n[0] * Math.sin(B.th) + n[1] * Math.cos(B.th)];
  for (const p of B.pier) box(g, 'stn', p, 0, 3.5, W1); for (const p of B.lint) box(g, 'stn', p, 3.5, 4.8, W1); for (const p of B.mass) box(g, 'stn', p, 0, 3.5, W1); for (const p of B.slit) { box(g, 'sf', p, 3.505, 3.6, hex(0x8d8a84)); box(g, 'pv', p, -.02, .03, W1); }
  const plate = (G, i, p, d, n, w, h, y) => { const a = [p[0] - d[0] * w / 2, p[1] - d[1] * w / 2], c = [p[0] + d[0] * w / 2, p[1] + d[1] * w / 2], [x0, z0] = B.W(...a), [x1, z1] = B.W(...c), m = rot(n), [u0, v0, u1, v1] = signUV(i); G.quad('sign', [x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0], [m[0], 0, m[1]], [u0, v0, u1, v0, u1, v1, u0, v1], W1); };
  for (const q of B.gate) { // 바깥 처마와 구릿빛 세로 살, 동·호 표지
    const o = (u, v) => [q.a[0] + q.r[0] * u + q.n[0] * v, q.a[1] + q.r[1] * u + q.n[1] * v], b2 = (k, u0, v0, u1, v1, y0, y1, c) => box(g, k, [...o(u0, v0), ...o(u1, v1)], y0, y1, c); b2('cn', -.35, -.2, q.L + .35, 1.7, 3.34, 3.56, DRK); b2('tl', .2, 1.45, q.L - .2, 1.5, 3.325, 3.34, W1); for (let k = 0; k < 6; k++) b2('brz', -.02, -.66 + k * .11, .05, -.61 + k * .11, .05, 3.34, W1); plate(g, q.q.id, o(q.L + .55, .02), q.r, q.n, .46, .6, 1.5); const w = [o(-.1, 0), o(q.L + .1, 6.5)]; box(g, 'pv', [...w[0], ...w[1]], -.02, .03, W1);
  }
  const Q = ENT.filter(e => e.b === B.b), F = (e, u, v) => { const c = (e.a + e.w / 2) / 100 + u, k = e.k / 100 + e.s * v; return e.ax === 'h' ? [c, k] : [k, c]; }, bx = (G, k, e, u0, v0, u1, v1, y0, y1, c) => box(G, k, [...F(e, u0, v0), ...F(e, u1, v1)], y0, y1, c);
  { const C = B.s.core, H = [...C.hall, ...C.w1, ...C.ev, ...C.st].map(r => [r[0] / 100, r[1] / 100, (r[0] + r[2]) / 100, (r[1] + r[3]) / 100]); for (const c of B.cores) { const L = c.lp, bb = [0, 1].flatMap(k => [Math.min(...L.map(p => p[k])), Math.max(...L.map(p => p[k]))]), U = k => [...new Set([...L.map(p => p[k]), ...H.flatMap(r => [r[k], r[k + 2]])].map(v => +v.toFixed(3)))].filter(v => v >= bb[k * 2] - .01 && v <= bb[k * 2 + 1] + .01).sort((a, b) => a - b), X = U(0), Z = U(1); 
    // 홀 테두리 안이지만 1층 로비가 아닌 자리는 바깥처럼 포장한다
    for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) { const m = [(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2]; if (inP(L, ...m) && !H.some(r => m[0] > r[0] && m[0] < r[2] && m[1] > r[1] && m[1] < r[3])) box(g, 'pv', [X[i], Z[j], X[i + 1], Z[j + 1]], -.02, .03, W1); } } }
  for (const c of B.cores) for (const e of edges(trim(c.lp))) { // 홀 바깥벽: 돌판과 구릿빛 줄
    const at = (u, v) => [e.a[0] + e.r[0] * u + e.n[0] * v, e.a[1] + e.r[1] * u + e.n[1] * v]; let P = [[0, e.L]]; for (const q of Q) { const d = q.ax === 'h' ? [0, q.s] : [q.s, 0]; if (d[0] * e.n[0] + d[1] * e.n[1] < .9) continue; const p = F(q, 0, .2), v = (p[0] - e.a[0]) * e.n[0] + (p[1] - e.a[1]) * e.n[1], u = (p[0] - e.a[0]) * e.r[0] + (p[1] - e.a[1]) * e.r[1], w = q.w / 200; if (Math.abs(v) > .7) continue; P = P.flatMap(([a, z]) => [[a, Math.min(z, u - w)], [Math.max(a, u + w), z]].filter(t => t[1] - t[0] > .03)); }
    for (const [a, z] of P) { box(E, 'stn', [...at(a, -.12), ...at(z, 0)], 0, 3.5, hex(0xe4ddd0)); for (let u = a + .7; u < z - .75; u += 2.1) for (const o of [0, .5]) box(E, 'brz', [...at(u + o, 0), ...at(u + o + .05, .015)], .02, 3.48, W1); } }
  for (const e of Q) { const w = e.w / 200, h = 2.42; // 유리문
    bx(E, 'gz', e, -w, .1, w, .14, .03, h, W1); bx(E, 'stn', e, -w, .06, w, .2, h, 3.5, hex(0xe4ddd0)); for (let i = 0; i <= 4; i++) { const u = -w + (w * 2 - .05) * i / 4; bx(E, 'cn', e, u, .08, u + .05, .18, 0, h, DRK); } for (const y of [0, h - .06]) bx(E, 'cn', e, -w, .08, w, .18, y, y + .06, DRK);
    const sd = e.side[1] >= e.side[0] ? 1 : -1, room = e.side[sd > 0 ? 1 : 0]; bx(E, 'cn', e, -w - Math.min(.8, e.side[0] + .15), .2, w + Math.min(.8, e.side[1] + .15), e.D < .5 ? 2.4 : 1.5, 2.66, 2.86, DRK); bx(E, 'tl', e, -w - .1, .9, w + .1, .95, 2.645, 2.66, W1); if (room > .45) bx(E, 'cn', e, sd * (w + .2), .2, sd * (w + .36), .26, 1.05, 1.5, DRK); const n = e.ax === 'h' ? [0, e.s] : [e.s, 0], r = [n[1], -n[0]]; if (room > 1) plate(E, e.id, F(e, sd * (w + .72), .225), r, n, .46, .6, 1.5); else plate(E, e.id, F(e, 0, 1.52 + (e.D < .5 ? .9 : 0)), r, n, .46, .6, 2.9);
    if (e.D < .5) bx(g, 'pv', e, -w - .8, .2, w + .8, 6.5, -.02, .03, W1); }
  for (const p of B.mass.length ? Object.values(B.base) : []) for (const r of rectsOf(p.ol)) { const nx = Math.round(r[2] / 420), nz = Math.round(r[3] / 420); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (r[0] + (i + .5) * r[2] / nx) / 100, z = (r[1] + (j + .5) * r[3] / nz) / 100; lb(g, 'tl', B, x - .09, z - .09, x + .09, z + .09, 3.47, 3.49, W1); } }
  // 동 번호: 창 없는 옆벽 가운데 넓은 두 면
  const N = []; for (const e of (B.blank || []).sort((a, c) => c.L - a.L)) { if (N.length > 1 || N.some(o => o.n[0] * e.n[0] + o.n[1] * e.n[1] > .5)) continue; N.push(e); const w = Math.min(3.4, e.L * .62), h = w / 2, y = Y(10) + 1.3, u = e.L / 2, i = BLD.indexOf(B.b), c = i % 3 / 3, r = i / 3 | 0, p = t => [e.a[0] + e.r[0] * t + e.n[0] * .05, e.a[1] + e.r[1] * t + e.n[1] * .05], [a, z] = [p(u - w / 2), p(u + w / 2)]; g.quad('num', [a[0], y, a[1]], [z[0], y, z[1]], [z[0], y + h, z[1]], [a[0], y + h, a[1]], [e.n[0], 0, e.n[1]], [c, 1 - (r + 1) / 3, c + 1 / 3, 1 - (r + 1) / 3, c + 1 / 3, 1 - r / 3, c, 1 - r / 3], W1); }
  return { b: B.b, E };
}
// 벽에서 튀어나온 살: 흰 기둥과 층띠, 남색 유리면의 가는 살, 금빛 세로줄
function relief(g, led, e, u0, u1, f0, f1, w, st, G, r, j) {
  const a = Y(f0), z = Y(f1 + 1), L = u1 - u0;
  if (st === 0 && w) { fr(g, e, u0 + .16, .32, .34, a, z, WHI); fr(g, e, u1 - .16, .32, .34, a, z, WHI); for (let f = f0; f <= f1; f++) if (f % 1 === 0) fr(g, e, (u0 + u1) / 2, L, .24, Y(f) - .2, Y(f) + .16, WHI); }
  else if (st === 1) { const n = Math.max(1, Math.round(L / 1.5)); for (let k = 0; k <= n; k++) fr(g, e, u0 + L * k / n, .06, .16, a, z, NVY); if (G === 'A') for (let f = f0; f <= f1; f++) if ((f + r.i + j) % 3 !== 1 || f < 5) fr(g, e, (u0 + u1) / 2, L, .34, Y(f) - .1, Y(f) + .1, f < 5 ? WHI : hex(0x8f99ab)); }
  else if (st === 3) { const n = Math.max(3, Math.round(L / .42)); for (let k = 0; k < n; k++) fr(g, e, u0 + L * (k + .5) / n, .14, .26, a, z, GLD); }
  if (G === 'C' && w && w[3] === 'F') for (let f = f0; f <= f1; f++) if ((f * 3 + r.i) % 4 === 0) { fr(g, e, (w[0] + w[1]) / 2, w[1] - w[0] + .3, .5, Y(f) - .16, Y(f) + .05, WHI); fr(led, e, (w[0] + w[1]) / 2, w[1] - w[0], .56, Y(f) - .13, Y(f) - .01, lc(LED.sill, r.b, .5), 'led'); }
}
// 직각 다각형(m) → 사각형들(cm)
export const rectsOf = P => { const U = v => [...new Set(v)].sort((a, b) => a - b), xs = U(P.map(p => p[0])), zs = U(P.map(p => p[1])), R = []; for (let j = 0; j + 1 < zs.length; j++) { let s = null; for (let i = 0; i < xs.length; i++) { const on = i + 1 < xs.length && inP(P, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2); if (on && s === null) s = xs[i]; if (!on && s !== null) { const q = R.find(r => r[0] === s && r[2] === xs[i] && r[3] === zs[j]); if (q) q[3] = zs[j + 1]; else R.push([s, zs[j], xs[i], zs[j + 1]]); s = null; } } } return R.map(r => [r[0] * 100, r[1] * 100, (r[2] - r[0]) * 100, (r[3] - r[1]) * 100]); };
// ── 1층 필로티와 출입구 ── (동 좌표) 승강기홀마다 바깥으로 나가는 문 한 곳을 찾는다. 지하도 같은 자리를 쓴다. ln=그 홀을 쓰는 호 라인
export const ENT = [];
for (const b of BLD) {
  const B = byB[b], C = B.s.core, ols = Object.values(B.base).map(o => o.ol), dP = (P, x, z) => inP(P, x, z) ? 0 : Math.min(...P.map((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); })), near = (x, z) => B.cores.reduce((r, c, n) => { const d = dP(c.lp, x, z); return d < r[1] ? [n, d] : r; }, [0, 1e9])[0];
  B.cores.forEach(c => { c.ln = []; }); for (const o of Object.values(B.base)) { const e = UN[o.ty].ops.find(q => q[0] === 'E'), h = e[1] === 'h', x = h ? (e[2] + e[3]) / 2 : (e[4] + e[5]) / 2, z = h ? (e[4] + e[5]) / 2 : (e[2] + e[3]) / 2, m = o.m; B.cores[near((m[0] * x + m[2] * z + m[4]) / 100, (m[1] * x + m[3] * z + m[5]) / 100)].ln.push(o.i); }
  const all = [...C.hall, ...C.ev.map(e => e.slice(0, 4)), ...C.st.map(e => e.slice(0, 4))], hit = (r, m) => all.some(q => r[0] < q[0] + q[2] + m && q[0] - m < r[0] + r[2] && r[1] < q[1] + q[3] + m && q[1] - m < r[1] + r[3]);
  B.cores.forEach((c, n) => {
    let best = null; const H = C.hall.filter(r => near((r[0] + r[2] / 2) / 100, (r[1] + r[3] / 2) / 100) === n), ev = C.ev.filter(r => near((r[0] + r[2] / 2) / 100, (r[1] + r[3] / 2) / 100) === n);
    for (const w of [280, 240, 210]) { for (const h of H) for (const [ax, k, s, a, d] of [['h', h[1] + h[3], 1, h[0], h[0] + h[2]], ['h', h[1], -1, h[0], h[0] + h[2]], ['v', h[0] + h[2], 1, h[1], h[1] + h[3]], ['v', h[0], -1, h[1], h[1] + h[3]]]) for (let q = a + 12; q + w <= d - 12; q += 10) {
      const box = (v0, v1, e = 0) => { const lo = s > 0 ? k + v0 : k - v1; return ax === 'h' ? [q - e, lo, w + 2 * e, v1 - v0] : [lo, q - e, v1 - v0, w + 2 * e]; }; if (hit(box(1, 20), 0) || hit(box(21, 330, 4), 14)) continue;
      let D = null, bad = 0, e0 = .2, far = 9, mis = 0; for (let v = .3; v < 32; v += .25) { const u = (q + w / 2) / 100, z = k / 100 + s * v, [x, y] = ax === 'h' ? [u, z] : [z, u], on = ols.some(P => inP(P, x, y)), oc = B.cores.some((o, i) => i !== n && inP(o.lp, x, y)); if (v < 4.3) for (const t of [-1, 1]) { const q2 = u + t * (w / 200 + .35), [a2, c2] = ax === 'h' ? [q2, z] : [z, q2]; if (ols.some(P => inP(P, a2, c2)) !== on) mis++; } if (on) { if (D !== null) { far = Math.min(far, v - D); break; } e0 = v; } else if (oc) { if (D === null) bad = 1; break; } else if (D === null && v - e0 > 3) D = e0; } if (bad || D === null) continue; if (D < .5) D = 0;
      const mx = ax === 'h' ? q + w / 2 : k, mz = ax === 'h' ? k : q + w / 2, le = Math.min(...ev.map(e => Math.hypot(e[0] + e[2] / 2 - mx, e[1] + e[3] / 2 - mz))) / 100, sc = D + .45 * le + Math.max(0, 9 - far) * .8 + mis * 1.5; /* mis: 문 앞 길에 옆 건물 벽이 걸친다 */ if (!best || sc < best.sc) best = { sc, b, n, ax, a: q, w, k, s, D, ln: c.ln };
    } if (best) break; }
    if (!best) return; const e = best, m = (e.a + e.w / 2) / 100; e.at = v => e.ax === 'h' ? [m, (e.k + e.s * v * 100) / 100] : [(e.k + e.s * v * 100) / 100, m]; e.band = e.ax === 'h' ? [e.a, e.s > 0 ? e.k : e.k - 20, e.w, 20] : [e.s > 0 ? e.k : e.k - 20, e.a, 20, e.w]; e.op = e.ax === 'h' ? ['T', 'h', e.a, e.a + e.w, e.band[1], e.band[1] + 20, '0', '-', '-', 2] : ['T', 'v', e.a, e.a + e.w, e.band[0], e.band[0] + 20, '0', '-', '-', 2]; // uv: 자리 → [벽을 따라, 벽에서 바깥으로]. side: 문 양옆으로 벽이 이어지는 길이
    e.uv = (x, z) => { const k = e.k / 100 + e.s * .2; return e.ax === 'h' ? [x - m, (z - k) * e.s] : [z - m, (x - k) * e.s]; };
    e.pt = (u, v) => e.ax === 'h' ? [m + u, (e.k + e.s * v * 100) / 100] : [(e.k + e.s * v * 100) / 100, m + u]; e.side = [-1, 1].map(q => { let u = 0; while (u < 5) { const t = q * (e.w / 200 + u + .05), I = (q, L) => L.some(r => q[0] * 100 >= r[0] - 1 && q[0] * 100 <= r[0] + r[2] + 1 && q[1] * 100 >= r[1] - 1 && q[1] * 100 <= r[1] + r[3] + 1); if (!I(e.pt(t, .1), C.w1) || I(e.pt(t, .5), [...all, ...C.w1])) break; if (u < 1) for (let v = .2; v < .34; v += .01) if (I(e.pt(t, v), C.w1)) e.off = Math.max(e.off || 0, v - .19); u += .05; } return u; }); e.id = ENT.length; ENT.push(e);
  });
  // 바깥 둘레의 돌 기둥: 위층 창 아래를 트고, 출입구 앞은 꼭 튼다. pier=[x0, z0, x1, z1], gate=출입구 앞의 트인 자리
  B.pier = []; B.lint = []; B.gate = []; B.slit = []; const any = (x, z) => ols.some(P => inP(P, x, z)) || B.cores.some(c => inP(c.lp, x, z)); const out = (x, z) => !ols.some(P => inP(P, x, z)) && !B.cores.some(c => inP(c.lp, x, z)), E1 = ENT.filter(e => e.b === b);
  for (const r of B.parts) { if (r.lo < 2 || r.k === 3 || r.k === 2 || B.parts.some(q => q.i === r.i && q.lo < r.lo)) continue; const o = B.base[r.i];
    for (const e of edges(o.ol)) { const N = Math.max(1, Math.round(e.L / .1)), pt = (u, v) => [e.a[0] + e.r[0] * u + e.n[0] * v, e.a[1] + e.r[1] * u + e.n[1] * v], runs = []; let s = null; for (let i = 0; i <= N; i++) { const u = (i + .5) * e.L / N, on = i < N && out(...pt(u, .6)) && out(...pt(u, .25)); if (on && s === null) s = i * e.L / N; if (!on && s !== null) { runs.push([s, i * e.L / N]); s = null; } }
      const W = o.wins.filter(w => w.n[0] * e.n[0] + w.n[1] * e.n[1] > .9 && Math.abs((w.a[0] - e.a[0]) * e.n[0] + (w.a[1] - e.a[1]) * e.n[1]) < .5 && 'FWK'.includes(w.k)).map(w => [w.a, w.c].map(p => (p[0] - e.a[0]) * e.r[0] + (p[1] - e.a[1]) * e.r[1]).sort((x, y) => x - y)).sort((x, y) => x[0] - y[0]);
      { let t = null; for (let i = 0; i <= N; i++) { const u = (i + .5) * e.L / N, on = i < N && !any(...pt(u, .06)) && any(...pt(u, .55)); if (on && t === null) t = i * e.L / N; if (!on && t !== null) { const p = pt(t, -.05), q = pt(i * e.L / N, .55); B.slit.push([Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]); t = null; } } } // 옆집·홀과의 좁은 틈
      for (const [u0, u1] of runs) { if (u1 - u0 < .3) continue; const op = [];
        for (const q of E1) { const p = q.at(0), d = q.ax === 'h' ? [0, q.s] : [q.s, 0], dn = d[0] * e.n[0] + d[1] * e.n[1]; if (dn < .9) continue; const u = (p[0] - e.a[0]) * e.r[0] + (p[1] - e.a[1]) * e.r[1], v = (e.a[0] - p[0]) * d[0] + (e.a[1] - p[1]) * d[1]; if (q.D < .5 || Math.abs(v - q.D) > 1) continue; const side = t => any(...pt(t, -.3)) && !any(...pt(t, .25)) ? 0 : .3, a = Math.max(u0 + side(u0 - .3), u - 1.7), c = Math.min(u1 - side(u1 + .3), u + 1.7); if (c - a < .4) continue; op.push([a, c, q]); /* 두 집 경계에 걸리면 양쪽을 이어 튼다 */ const G = { q, a: pt(a, 0), c: pt(c, 0), n: e.n, r: e.r, L: c - a }, o = B.gate.find(g => g.q === q); if (!o) B.gate.push(G); else { const at = p => (p[0] - o.a[0]) * o.r[0] + (p[1] - o.a[1]) * o.r[1], lo = Math.min(0, at(G.a)), hi = Math.max(o.L, at(G.c)); o.c = [o.a[0] + o.r[0] * hi, o.a[1] + o.r[1] * hi]; o.a = [o.a[0] + o.r[0] * lo, o.a[1] + o.r[1] * lo]; o.L = hi - lo; } }
        for (const w of W) { const wd = Math.max(1.7, Math.min(4.6, w[1] - w[0])), m = (w[0] + w[1]) / 2, a = Math.max(u0 + .7, m - wd / 2), c = Math.min(u1 - .7, m + wd / 2); if (c - a < 1.3 || op.some(q => a < q[1] + .7 && q[0] < c + .7)) continue; op.push([a, c]); }
        op.sort((x, y) => x[0] - y[0]); const put = (L, a, c) => { const p = pt(a, 0), q = pt(c, -.7); L.push([Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), e.n]); }; let u = u0; for (const q of [...op, [u1]]) { if (q[0] - u > .05) put(B.pier, u, q[0]); u = q[1]; } put(B.lint, u0, u1); } } }
  // 필로티 안쪽의 돌 벽체: 문에서 나가는 길은 비운다
  B.mass = []; for (const r of B.parts) { if (r.lo < 2 || r.k === 3 || r.k === 2 || B.parts.some(q => q.i === r.i && q.lo < r.lo)) continue; const P = B.base[r.i].ol, q = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), m = [q[0] - 2, q[1] - 1.2, q[0] + 2, q[1] + 1.2]; if (!inP(P, ...q) || E1.some(e => { const a = e.at(-1), c = e.at(e.D + 2); return m[0] - 2 < Math.max(a[0], c[0]) && m[2] + 2 > Math.min(a[0], c[0]) && m[1] - 2 < Math.max(a[1], c[1]) && m[3] + 2 > Math.min(a[1], c[1]); }) || B.cores.some(c => c.lp.some(p => p[0] > m[0] - 1.5 && p[0] < m[2] + 1.5 && p[1] > m[1] - 1.5 && p[1] < m[3] + 1.5))) continue; B.mass.push(m); }
}
// 테라스 기둥: 트인 가장자리를 벽에서 벽까지 따라가며 꺾이는 데마다 하나, 그 사이가 9.3m를 넘으면 고르게 더 세운다. 난간에서 반 걸음 안쪽, 폭 52cm. 가구와 문 앞은 비키고 화단에는 세워도 된다
export const CW = .26;
function columns(t, B, E) {
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .35, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), rest = [...t.open], out = [], IN = .58;
  const [D0, d0, d1, d2, d3] = t.door, dk = (d2 + d3) / 200, door = D0 === 'v' ? [dk - 3, d0 / 100 - .3, dk + 3, d1 / 100 + .3] : [d0 / 100 - .3, dk - 3, d1 / 100 + .3, dk + 3];
  const F = [...t.f.filter(f => f[0] !== 'lawn' && f[0] !== 'tbed').map(f => [f[1] / 100, f[2] / 100, (f[1] + f[3]) / 100, (f[2] + f[4]) / 100]), door], ok = ([x, z]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => inP(t.ol, x + a * (CW + .16), z + b * (CW + .16))) && !F.some(r => x > r[0] - CW - .12 && x < r[2] + CW + .12 && z > r[1] - CW - .12 && z < r[3] + CW + .12);
  while (rest.length) { // 이어진 가장자리
    let c = [rest.shift()], hit = 1; while (hit) { hit = 0; for (const o of rest) { if (same(o.p, c.at(-1).q)) { c.push(o); hit = 1; } else if (same(o.q, c[0].p)) { c.unshift(o); hit = 1; } if (hit) { rest.splice(rest.indexOf(o), 1); break; } } }
    const V = [c[0].p, ...c.slice(1).map(o => o.p), c.at(-1).q], G = []; for (let i = 1; i < V.length - 1; i++) { const a = c[i - 1], b = c[i], conv = !inP(t.ol, V[i][0] + (a.n[0] + b.n[0]) * .2 - 1e-4, V[i][1] + (a.n[1] + b.n[1]) * .2 - 1e-4) && inP(t.ol, V[i][0] - (a.n[0] + b.n[0]) * .2, V[i][1] - (a.n[1] + b.n[1]) * .2) && !inP(t.ol, V[i][0] + a.n[0] * .2 - b.n[0] * .2, V[i][1] + a.n[1] * .2 - b.n[1] * .2); const q = { p: [V[i][0] - (a.n[0] + b.n[0]) * IN, V[i][1] - (a.n[1] + b.n[1]) * IN], v: V[i], conv }; if (G.length && dist(G.at(-1).at(-1).v, V[i]) < 3.2) G.at(-1).push(q); else G.push([q]); }
    const S0 = [{ p: [V[0][0] - c[0].n[0] * IN, V[0][1] - c[0].n[1] * IN], wall: 1 }], S1 = { p: [V.at(-1)[0] - c.at(-1).n[0] * IN, V.at(-1)[1] - c.at(-1).n[1] * IN], wall: 1 };
    for (const g of G) { const m = [0, 1].map(k => g.reduce((s, q) => s + q.v[k], 0) / g.length), L = g.filter(q => !q.conv), q = (L.length ? L : g).sort((a, b) => dist(a.v, m) - dist(b.v, m))[0]; if (dist(q.p, S0[0].p) > 2.6 && dist(q.p, S1.p) > 2.6) S0.push(q); }
    S0.push(S1); const A = []; for (let i = 0; i < S0.length; i++) { if (!S0[i].wall) A.push(S0[i].p); if (i + 1 < S0.length) { const a = S0[i].p, b = S0[i + 1].p, L = dist(a, b), n = Math.ceil(L / 9.3) - 1; for (let k = 1; k <= n; k++) A.push([a[0] + (b[0] - a[0]) * k / (n + 1), a[1] + (b[1] - a[1]) * k / (n + 1)]); } }
    for (const p of A) { let best = null; for (let r = 0; r <= 2.2 && !best; r += .1) for (let k = 0; k < (r ? 16 : 1) && !best; k++) { const q = [p[0] + Math.cos(k * Math.PI / 8) * r, p[1] + Math.sin(k * Math.PI / 8) * r]; if (ok(q) && !out.some(o => dist(o, q) < 3)) best = q; } if (best) out.push(best.map(v => Math.round(v * 100) / 100)); }
  }
  return out;
}
// 테라스 바닥을 사각형으로 나누고(cm), 가장자리를 트인 데와 막힌 데로 가른다. 트인 데: 난간, 막힌 데: 옆집이나 홀의 벽
for (const t of Object.values(TERR)) {
  const B = byB[t.b], C = B.s.core;
  t.R = rectsOf(t.ol);
  const solid = (x, z) => Object.values(B.base).some(o => o.i !== t.i && inP(o.ol, x, z)) || B.cores.some(c => inP(c.lp, x, z)) || [...C.ps, ...C.walls].some(r => x * 100 > r[0] && x * 100 < r[0] + r[2] && z * 100 > r[1] && z * 100 < r[1] + r[3]);
  t.open = []; t.shut = []; const E = edges(t.ol);
  for (const e of E) { const n = Math.max(1, Math.round(e.L / .1)); let s = 0, k = null; for (let i = 0; i <= n; i++) { const u = (i + .5) * e.L / n, q = i < n && [.3, .45].some(o => solid(e.p[0] + e.d[0] * u + e.n[0] * o, e.p[1] + e.d[1] * u + e.n[1] * o)); if (i === n || q !== k) { if (k !== null && i > s) { const a = s * e.L / n, c = i * e.L / n; (k ? t.shut : t.open).push({ p: [e.p[0] + e.d[0] * a, e.p[1] + e.d[1] * a], q: [e.p[0] + e.d[0] * c, e.p[1] + e.d[1] * c], n: e.n, d: e.d, L: c - a }); } s = i; k = q; } } }
  for (const L of [t.open, t.shut]) for (const o of [...L]) if (o.L < .3 && L === t.open) { L.splice(L.indexOf(o), 1); t.shut.push(o); }
  t.cols = columns(t, B, E);
}
// 그린테라스의 겉모습. L=바닥 층, U=그 위층, Z=위층 홀의 유리창. 걸을 때는 그 층 몫만 숨기고 실내 모형이 대신한다
function terrace(led, B, t) {
  const L = new Geo(), U = new Geo(), Z = new Geo(), y0 = Y(t.lo), ym = Y(t.lo + 1), y1 = Y(t.lo + 2), b = B.b, D = t.door, WD = hex(0x8a5f3c);
  const strip = (g, k, e, a, c, o0, o1, ya, yb, col) => { const P = [[e.p[0] + e.d[0] * a + e.n[0] * o0, e.p[1] + e.d[1] * a + e.n[1] * o0], [e.p[0] + e.d[0] * c + e.n[0] * o1, e.p[1] + e.d[1] * c + e.n[1] * o1]]; lb(g, k, B, Math.min(P[0][0], P[1][0]), Math.min(P[0][1], P[1][1]), Math.max(P[0][0], P[1][0]), Math.max(P[0][1], P[1][1]), ya, yb, col); };
  for (const r of t.R) { const q = [r[0] / 100, r[1] / 100, (r[0] + r[2]) / 100, (r[1] + r[3]) / 100], c = [[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]]; L.quad('dk', ...c.map(p => { const w = B.W(...p); return [w[0], y0 + .02, w[1]]; }), [0, 1, 0], c.flat()); }
  cap(U, 'tw', t.P, y1 - .02, hex(0xd9d6cf), 1);
  for (const e of t.open) {
    strip(L, 'gls', e, 0, e.L, -.13, -.11, y0 + .1, y0 + 1.2, W1); strip(L, 'fr', e, 0, e.L, -.15, -.09, y0 + 1.18, y0 + 1.23, CHA); strip(L, 'fr', e, 0, e.L, -.2, 0, y0, y0 + .12, WHI);
    strip(U, 'fr', e, -.15, e.L + .15, 0, .22, y0 - .3, y0 + .1, WHI); strip(U, 'fr', e, -.15, e.L + .15, 0, .22, y1 - .12, y1 + .25, WHI);
    strip(led, 'led', e, -.15, e.L + .15, .2, .3, y0 - .24, y0 - .06, lc(LED.line, b, .2)); strip(led, 'led', e, -.15, e.L + .15, .2, .3, y1 + .02, y1 + .2, lc(LED.line, b, .2));
    for (const [v, u] of [[e.p, 0], [e.q, e.L]]) if (!t.open.some(q => q !== e && [q.p, q.q].some(w => Math.hypot(w[0] - v[0], w[1] - v[1]) < .5))) strip(led, 'led', e, u ? u - .16 : 0, u ? u : .16, .06, .24, y0 - .2, y1 + .1, lc(LED.line, b, .2)); // 띠의 양 끝만 세로로 잇는다
  }
  const vd = D[0] === 'v', d0 = D[1] / 100, d1 = D[2] / 100;
  for (const e of t.shut) { const v = Math.abs(e.d[1]) > .5; let P = [[0, e.L]]; if (v === vd && Math.abs(e.p[v ? 0 : 1] - D[3] / 100) < .4) { const s = v ? e.d[1] : e.d[0], w = [d0, d1].map(q => (q - e.p[v ? 1 : 0]) * s).sort((a, c) => a - c); P = [[0, Math.min(e.L, w[0])], [Math.max(0, w[1]), e.L]].filter(q => q[1] - q[0] > .03); if (w[0] > e.L || w[1] < 0) P = [[0, e.L]]; } for (const [a, c] of P) { strip(L, 'tw', e, a, c, -.1, 0, y0, ym, IVO); strip(U, 'tw', e, a, c, -.1, 0, ym, y1, IVO); } }
  for (const [x, z] of t.cols) { lb(L, 'tw', B, x - CW, z - CW, x + CW, z + CW, y0, ym, WHI); lb(U, 'tw', B, x - CW - .03, z - CW - .03, x + CW + .03, z + CW + .03, ym, y1 - .4, hex(0xfbfaf6)); lb(U, 'tw', B, x - CW - .1, z - CW - .1, x + CW + .1, z + CW + .1, y1 - .5, y1 - .4, WHI); }
  for (const e of t.open) strip(U, 'tw', e, .02, e.L - .02, -.84, -.32, y1 - .42, y1 - .02, hex(0xdcdcd8)); // 기둥 위를 잇는 보. 두 층 높이 위쪽이라 눈앞을 가리지 않는다
  const o0 = D[3] / 100 - .1, dr = (g, k, a, c, p, q, ya, yb, col) => vd ? lb(g, k, B, o0 + p, a, o0 + q, c, ya, yb, col) : lb(g, k, B, a, o0 + p, c, o0 + q, ya, yb, col); // 홀 쪽 유리문(아래층)과 유리창(위층)
  for (const [g, a, h] of [[L, y0, 2.4], [Z, ym, 2.45]]) { dr(g, 'gz', d0, d1, .03, .09, a + .03, a + h, W1); dr(g, 'tw', d0, d1, 0, .1, a + h, a + FH, IVO); for (let k = 0; k <= 4; k++) { const u = d0 + (d1 - d0 - .05) * k / 4; dr(g, 'fr', u, u + .05, 0, .05, a, a + h, CHA); } for (const v of [0, h - .05]) dr(g, 'fr', d0, d1, 0, .05, a + v, a + v + .05, CHA); }
  t.f.forEach(([k, X, Zz, w, h], n) => { const x0 = X / 100, z0 = Zz / 100, x1 = x0 + w / 100, z1 = z0 + h / 100, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bl = (x, y, z, r, i) => { const q = B.W(x, z); blob(L, q[0], y, q[1], r, [hex(0x7f9a4a), hex(0x6d8a43), hex(0x93a85a)][i % 3], n * 31 + i); };
    if (k === 'tbed' || k === 'ttree') { lb(L, 'tw', B, x0, z0, x1, z1, y0, y0 + .42, IVO); lb(L, 'gd', B, x0 + .08, z0 + .08, x1 - .08, z1 - .08, y0 + .4, y0 + .45, W1); lb(L, 'tl', B, x0 - .015, z0 - .015, x1 + .015, z1 + .015, y0 + .05, y0 + .09, W1); const m = Math.min(16, Math.round(w * h / 6000)); for (let i = 0; i < m; i++) bl(x0 + .3 + h01(n, i, b) * (x1 - x0 - .6), y0 + .62 + h01(i, n) * .25, z0 + .3 + h01(i, b, n) * (z1 - z0 - .6), .3 + h01(i, 5) * .2, i); }
    if (k === 'ttree') { lb(L, 'fr', B, cx - .1, cz - .1, cx + .1, cz + .1, y0 + .4, y0 + 2.6, WD); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 1.05 * Math.sqrt((i + .5) / 9); bl(cx + Math.cos(a) * q, y0 + 3 + (1 - q) * .8, cz + Math.sin(a) * q, .75, i); } }
    if (k === 'tbed') { const v = h > w, l = Math.max(w, h) / 100, m = Math.max(1, Math.round(l / 2.4)); for (let i = 0; i < m; i++) { const u = (i + .5) * l / m, x = v ? cx : x0 + u, z = v ? z0 + u : cz; lb(L, 'fr', B, x - .04, z - .04, x + .04, z + .04, y0 + .4, y0 + 1.7, WD); for (let j = 0; j < 3; j++) bl(x + (h01(i, j) - .5) * .5, y0 + 1.75 + j * .3, z + (h01(j, i) - .5) * .5, .5, i + j); } }
    if (k === 'lawn') lb(L, 'gd', B, x0, z0, x1, z1, y0, y0 + .05, W1);
    if (k === 'bench') lb(L, 'fr', B, x0, z0, x1, z1, y0 + .1, y0 + .44, WD); if (k === 'cafe') { lb(L, 'fr', B, cx - .35, cz - .35, cx + .35, cz + .35, y0 + .68, y0 + .73, WHI); lb(L, 'fr', B, cx - .04, cz - .04, cx + .04, cz + .04, y0, y0 + .7, CHA); } if (k === 'lounge') lb(L, 'fr', B, cx - .33, cz - .33, cx + .33, cz + .33, y0 + .14, y0 + .44, hex(0xb7a58c)); });
  for (const r of t.R) { const nx = Math.round(r[2] / 280), nz = Math.round(r[3] / 280); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (r[0] + (i + .5) * r[2] / nx) / 100, z = (r[1] + (j + .5) * r[3] / nz) / 100; lb(U, 'tl', B, x - .07, z - .07, x + .07, z + .07, y1 - .06, y1 - .025, W1); } }
  return { b, lo: t.lo, L, U, Z };
}
// ── 옥상 ──
const lb = (g, k, B, x0, z0, x1, z1, y0, y1, col) => { const [x, z] = B.W((x0 + x1) / 2, (z0 + z1) / 2); g.boxP(k, x, z, x1 - x0, z1 - z0, B.th, y0, y1, col); };
// 유리 크라운: 동 좌표 [x0, z0, x1, z1], 높은 면이 보는 쪽(야경 사진: 102동은 한강 쪽, 108동은 청담대교 쪽), 높은 쪽·낮은 쪽 높이, 뒤에 붙은 옥탑, 모서리 불빛 선의 자리
export const CR = {
  102: { r: [32.7, 12.9, 49.9, 26.4], side: 'N', hi: 8.6, lo: 3.6, base: [32.3, 11.9, 51, 27.2], box: [34.5, 26.4, 47.5, 36.6], v: [[49.55, 24.45], [25.1, 9.85]] },
  108: { r: [37.6, 16.9, 48.2, 39.2], side: 'E', hi: 8.6, lo: 3.8, base: [36.6, 15.7, 49.6, 40.6], box: [33.8, 18.4, 37.6, 38], v: [[40.8, 15.6], [47.95, 40.7]] }
};
// 옥상 로고 자리: 크라운에서 가장 높은 앞면. c 가운데, n 바깥쪽, r 오른쪽(밖에서 볼 때), w·h 넣을 수 있는 최대 크기, w0·h0 야경 사진에서 잰 크기(108동 면 폭의 58%, 크라운 높이의 38%, 밑에서 59% 높이. 두 동에 같은 크기로 달렸다)
export const logoAt = b => { const B = byB[b], c = CR[b], [x0, z0, x1, z1] = c.r, N = c.side === 'N', p = N ? [(x0 + x1) / 2, z0 - .35] : [x1 + .35, (z0 + z1) / 2], o = B.W(0, 0), d = v => { const m = B.W(...v); return [m[0] - o[0], m[1] - o[1]]; }, n = d(N ? [0, -1] : [1, 0]), [x, z] = B.W(...p), W = N ? x1 - x0 : z1 - z0; return { c: [x, Y(36) + .3 + c.hi * .59, z], n, r: [n[1], -n[0]], w: W * .97, h: c.hi * .76, w0: 13, h0: c.hi * .38 }; };
function crown(g, led, B, G) {
  const b = B.b, parapet = (r, h, col = WHI) => { const E = edges(r.P), y = Y(r.hi + 1); for (const e of E) { if (e.L < .3) continue; const um = e.L / 2, x = e.a[0] + e.r[0] * um + e.n[0] * .6, z = e.a[1] + e.r[1] * um + e.n[1] * .6; if (B.parts.some(q => q !== r && q.hi > r.hi && inP(q.P, x, z))) continue; const same = B.parts.some(q => q !== r && q.i !== r.i && q.hi === r.hi && inP(q.P, x, z)); if (!same) fr(g, e, um, e.L + .1, -.3, y, y + h, col); } };
  const tops = B.parts.filter(r => !r.m && !B.parts.some(q => q.i === r.i && q.lo > r.hi)).map(r => r.of?.[r.hi] ? { ...r, P: r.of[r.hi].P, o: r.of[r.hi] } : r); for (const r of tops) parapet(r, G === 'A' ? 1.5 : 1.3);
  if (G === 'A') {
    const c = CR[b], [x0, z0, x1, z1] = c.r, y = Y(36) + .3, pt = (x, z, h) => { const q = B.W(x, z); return [q[0], y + h, q[1]]; }, N = c.side === 'N', ht = (x, z) => c.hi + (c.lo - c.hi) * (N ? (z - z0) / (z1 - z0) : (x1 - x) / (x1 - x0)), nw = n => { const o = B.W(0, 0), m = B.W(...n); return [m[0] - o[0], 0, m[1] - o[1]]; }, [p0, q0, p1, q1] = c.base;
    lb(g, 'fr', B, p0, q0, p1, q1, y - .5, y, WHI); lb(led, 'led', B, p0 - .1, q0 - .1, p1 + .1, q1 + .1, y - .34, y - .1, lc(LED.line, b, .1)); lb(g, 'fr', B, ...c.box, y - .4, y + c.lo - .4, hex(0xd9d8d3));
    // 유리 네 면: 높은 면은 네모반듯하고, 옆면은 뒤로 갈수록 낮아진다
    const face = (p, q, n) => { const W0 = Math.hypot(q[0] - p[0], q[1] - p[1]), a = ht(...p), d = ht(...q); g.quad('crown', pt(...p, 0), pt(...q, 0), pt(...q, d), pt(...p, a), nw(n), [0, 0, W0, 0, W0, d, 0, a], lc(LED.glass, b, 0)); };
    face([x0, z1], [x1, z1], [0, 1]); face([x1, z1], [x1, z0], [1, 0]); face([x1, z0], [x0, z0], [0, -1]); face([x0, z0], [x0, z1], [-1, 0]);
    // 비스듬한 흰 지붕판
    const e = .85, T = .7, C = [[x0 - e, z1 + e], [x1 + e, z1 + e], [x1 + e, z0 - e], [x0 - e, z0 - e]], lo = C.map(p => pt(...p, ht(...p))), up = C.map(p => pt(...p, ht(...p) + T)), uv = [0, 0, 1, 0, 1, 1, 0, 1]; g.quad('fr', up[0], up[1], up[2], up[3], [0, 1, 0], uv, WHI); g.quad('fr', lo[3], lo[2], lo[1], lo[0], [0, -1, 0], uv, IVO); [[0, 1, [0, 1]], [1, 2, [1, 0]], [2, 3, [0, -1]], [3, 0, [-1, 0]]].forEach(([i, k, n]) => g.quad('fr', lo[i], lo[k], up[k], up[i], nw(n), uv, WHI));
    for (const [x, z] of c.v) lb(led, 'led', B, x - .12, z - .12, x + .12, z + .12, Y(5), y, lc(LED.line, b, .6));
    // 나머지 라인 위에는 흰 틀
    for (const r of tops) if (r.k !== 3 && r.hi > 30) louver(g, led, B, r, 3.4, 0);
  } else for (const r of tops) louver(g, led, B, r, G === 'C' ? 4.2 : 6, 1);
}
function louver(g, led, B, r, h, lit) { // 세로 루버를 세운 흰 틀. 가장 큰 거실 면에만
  const o = r.o || B.base[r.i], y = Y(r.hi + 1), G = grp(r.b), E = edges(r.P).filter(e => { const x = e.a[0] + e.r[0] * e.L / 2 + e.n[0] * .6, z = e.a[1] + e.r[1] * e.L / 2 + e.n[1] * .6; return e.L > 4 && !B.parts.some(q => q.i !== r.i && q.hi >= r.hi && inP(q.P, x, z)); }).sort((a, c) => (winsOn(o, B, c).some(w => w[3] === 'F') ? 100 : 0) + c.L - (winsOn(o, B, a).some(w => w[3] === 'F') ? 100 : 0) - a.L)[0]; if (!E) return;
  const L = E.L, a = .3, z = L - .3; fr(g, E, L / 2, L, -.9, y + h - .8, y + h, WHI); fr(g, E, a + .3, 1, -.9, y, y + h - .8, WHI); fr(g, E, z - .3, 1, -.9, y, y + h - .8, WHI); if (L > 11) fr(g, E, L * .62, 2.2, -.9, y, y + h - .8, WHI);
  const n = Math.floor((L - 2.4) / 1.05); for (let k = 0; k <= n; k++) { const u = 1.2 + (L - 2.4) * k / n; if (L > 11 && Math.abs(u - L * .62) < 1.3) continue; fr(g, E, u, .2, -.55, y + 1, y + h - .8, G === 'B' ? hex(0xefe9dc) : WHI); if (lit) fr(led, E, u, G === 'C' ? .2 : .1, .04, y + (G === 'C' ? .3 : 1.1), y + h - (G === 'C' ? .5 : .85), lc(G === 'C' ? LED.bar : LED.fin, r.b, k / 16 % 1), 'led'); }
  // 뒤쪽 어두운 옥탑벽과 지붕 판
  const c = [E.a[0] + E.r[0] * L / 2 - E.n[0] * 3.2, E.a[1] + E.r[1] * L / 2 - E.n[1] * 3.2]; g.boxP('fr', c[0], c[1], L - 1.4, 3.8, Math.atan2(E.r[1], E.r[0]), y, y + h - 1.2, hex(0xd9d8d3));
}

// ── 단지 시설 ──
export const AP = (x, y) => [(x - 410) * .43, (y - 452) * .43]; // 배치도 화소 → 단지 좌표
export function extras() {
  const g = new Geo(), led = new Geo();
  // 문주: 낮은 건물에서 이어져 땅으로 내려왔다가 출입구 위로 솟는 흰 띠. 앞뒤 모서리에 흰 불빛
  { const P = [[303, 4.2], [396, 4.2], [404, 3.6], [412, 2.3], [420, 1.6], [428, 2.1], [436, 3.8], [446, 6.2], [456, 7.4], [500, 8.3], [530, 8.8], [541, 8.4], [549, 6]], Z = [636, 651].map(y => AP(0, y)[1]), X = P.map(p => AP(p[0], 0)[0]), T = i => i < 3 ? .8 : i > 10 ? 3.6 : 1.7, q = (k, a, b, c, d, n, col) => g.quad(k, a, b, c, d, n, [0, 0, 1, 0, 1, 1, 0, 1], col);
    for (let i = 0; i + 1 < P.length; i++) { const [x0, x1] = [X[i], X[i + 1]], [t0, t1] = [P[i][1], P[i + 1][1]], [b0, b1] = [Math.max(.05, t0 - T(i)), Math.max(.05, t1 - T(i + 1))], N = (() => { const l = Math.hypot(x1 - x0, t1 - t0); return [-(t1 - t0) / l, (x1 - x0) / l, 0]; })(); q('pan', [x0, t0, Z[1]], [x1, t1, Z[1]], [x1, t1, Z[0]], [x0, t0, Z[0]], N, WHI); q('fr', [x0, b0, Z[0]], [x1, b1, Z[0]], [x1, b1, Z[1]], [x0, b0, Z[1]], N.map(v => -v), hex(0xb0764a)); q('pan', [x0, b0, Z[1]], [x1, b1, Z[1]], [x1, t1, Z[1]], [x0, t0, Z[1]], [0, 0, 1], WHI); q('pan', [x1, b1, Z[0]], [x0, b0, Z[0]], [x0, t0, Z[0]], [x1, t1, Z[0]], [0, 0, -1], WHI); for (const z of [Z[1] + .03, Z[0] - .03]) beam(led, 'led', [x0, t0 - .16, z], [x1, t1 - .16, z], .1, .14, lc(LED.gate, 0, i / 14)); }
    q('pan', [X.at(-1), .05, Z[1]], [X.at(-1), .05, Z[0]], [X.at(-1), 6, Z[0]], [X.at(-1), 6, Z[1]], [1, 0, 0], WHI); { const [x0, x1] = [X.at(-3) + 1, X.at(-1)]; g.box('pan', x0, 0, Z[0] + .02, x1, 5.2, Z[1] - .02, WHI); }
    for (const x of [452, 462, 498, 510]) { const [u] = AP(x, 0); for (const z of [Z[0] + 1, Z[1] - 1]) g.cyl('fr', u, z, .32, 0, 5.6, GLD, 14); } g.box('gls', X[0] + 1, .1, Z[0] + .5, X[1] - 1, 3.4, Z[1] - .5, W1); g.box('st', X[0] + 8, .1, Z[0] + 1, X[1] - 14, 3.3, Z[1] - 1, GRY); const [bx] = AP(478, 0); g.box('fr', bx - 1.6, 0, Z[0] + 2.5, bx + 1.6, 2.9, Z[1] - 2.5, CHA); g.box('gls', bx - 1.7, 1, Z[0] + 2.4, bx + 1.7, 2.3, Z[1] - 2.4, W1); }
  // 서쪽 부출입구의 긴 유리 지붕, 주출입구 옆 굽은 지붕(지하 진입로)
  { const [x0, z0] = AP(74, 252), [x1, z1] = AP(87, 452); g.box('gls', x0, 5, z0, x1, 5.1, z1, W1); for (let z = z0; z <= z1; z += 3.1) { g.box('fr', x0, 4.7, z - .1, x1, 5, z + .1, WHI); for (const x of [x0 + .1, x1 - .1]) g.box('fr', x - .12, 0, z - .12, x + .12, 4.8, z + .12, WHI); } for (const x of [x0, x1]) g.box('fr', x - .15, 4.7, z0, x + .15, 5.15, z1, WHI); const a = [[486, 606], [489, 590], [496, 577], [508, 568], [524, 564], [548, 563]].map(p => AP(...p)); for (let i = 0; i + 1 < a.length; i++) { const p = a[i], q = a[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; g.boxP('gls', m[0], m[1], L + 1.6, 7.6, t, 4.4, 4.5, W1); const n = Math.ceil(L / 1.4); for (let k = 0; k < n; k++) { const s = (k + .5) / n, c = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]; g.boxP('fr', c[0], c[1], .14, 7.8, t, 4.5, 4.72, GLD); if (k % 3 === 1) for (const o of [-3.7, 3.7]) g.boxP('fr', c[0] - Math.sin(t) * o, c[1] + Math.cos(t) * o, .22, .22, t, 0, 4.5, GLD); } } }
  // 어린이집(1층, 풀 지붕)
  { const P = [[161, 644], [176, 616], [246, 616], [259, 606], [272, 606], [299, 628], [300, 644]].map(p => AP(...p)); for (const e of edges(P)) g.wallP('lo', e.a[0], e.a[1], e.a[0] + e.r[0] * e.L, e.a[1] + e.r[1] * e.L, 0, 4.4, -1, hex(0xe9e6de)); cap(g, 'gd', P, 4.75, W1); for (const e of edges(P)) fr(g, e, e.L / 2, e.L + .4, .5, 4.2, 4.85, WHI); }
  // 티하우스와 정원 쉼터(얇은 흰 지붕)
  const pav = (x, y, w, d, a, h = 3.4) => { const [X, Z] = AP(x, y); g.boxP('fr', X, Z, w, d, a, h, h + .28, WHI); g.boxP('fr', X, Z, w * .9, d * .86, a, 0, .14, IVO); for (const s of [-1, 1]) for (const t of [-1, 1]) { const q = [s * w * .42, t * d * .38]; g.boxP('fr', X + q[0] * Math.cos(a) - q[1] * Math.sin(a), Z + q[0] * Math.sin(a) + q[1] * Math.cos(a), .16, .16, a, 0, h, WHI); } };
  pav(234, 417, 15, 5, -.93); { const [X, Z] = AP(234, 417); g.boxP('gls', X, Z, 9, 3.6, -.93, .14, 3.4, W1); } pav(211, 367, 5, 3.4, -.6); pav(268, 563, 5, 3.4, .3); pav(380, 589, 5, 3.4, .3); pav(302, 247, 5, 3.4, 0); pav(503, 245, 5, 3.4, 0); pav(643, 366, 5, 3, 0); pav(661, 396, 10, 2.6, .05);
  { const [X, Z] = AP(317, 487); g.cyl('gls', X, Z, 7.6, .1, 4.3, W1, 30); g.cyl('fr', X, Z, 8.3, 4.3, 5.1, hex(0xb98a5c), 34); g.cyl('gd', X, Z, 7.9, 5.1, 5.16, W1, 34); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; g.boxP('fr', X + Math.cos(a) * 7.7, Z + Math.sin(a) * 7.7, .22, .22, a, 0, 4.3, hex(0xb98a5c)); } } // 워터카페플라자
  return { g, led };
}
// ── 다리 ──
export const BRG = { cd: { a: [409, -73], b: [1392, -1160], t0: -.1, t1: 1.02 }, yd: { a: [-98, -761], b: [489, -1318], t0: -.06, t1: 1.05 } };
export function bridges(g, led) {
  const CO = hex(0xc8c4ba), ST = hex(0x7f8a86), DK = hex(0x55585a);
  { // 청담대교: 위는 차도, 아래는 7호선. V자 교각
    const { a, b, t0, t1 } = BRG.cd, L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]), U = [Math.cos(an), Math.sin(an)], N = [-U[1], U[0]], at = (s, o = 0) => [a[0] + U[0] * s + N[0] * o, a[1] + U[1] * s + N[1] * o], bx = (s0, s1, o, w, y0, y1, c, k = 'fr') => { const p = at((s0 + s1) / 2, o); g.boxP(k, p[0], p[1], s1 - s0, w, an, y0, y1, c); }, s0 = t0 * L, s1 = t1 * L;
    bx(s0, s1, 0, 27, 22.4, 23.6, CO); bx(s0, s1, 0, 25, 23.6, 23.72, DK); for (const o of [-13.3, 0, 13.3]) bx(s0, s1, o, .35, 23.6, 24.7, CO); for (const o of [-9, 9]) bx(s0, s1, o, 1, 20.2, 22.4, ST); bx(s0, s1, 0, 11, 13.2, 14.2, CO); for (const o of [-5.3, 5.3]) bx(s0, s1, o, .3, 14.2, 15.4, ST);
    for (let s = s0 + 20; s < s1; s += 78) { const p = at(s); g.boxP('pier', p[0], p[1], 9, 17, an, -8, 7, CO); g.boxP('pier', p[0], p[1], 12, 21, an, -8, -4.6, CO); for (const o of [-6.5, 6.5]) for (const d of [-1, 1]) { const q = at(s, o), r = at(s + d * 19, o); beam(g, 'pier', [q[0], 7, q[1]], [r[0], 21.4, r[1]], 2.6, 2.2, CO); } for (const d of [-19, 19]) bx(s + d - .8, s + d + .8, 0, 24, 20, 22.4, CO, 'pier'); bx(s - 1, s + 1, 0, 15, 11.4, 13.2, CO, 'pier'); }
    for (let k = 0; k < 8; k++) { const m = 330 + k * 20; bx(m, m + 19.2, 2.4, 3, 14.4, 17.9, hex(0xe9e9e6), 'train'); } }
  { // 영동대교: 낮은 거더교
    const { a, b, t0, t1 } = BRG.yd, L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]), U = [Math.cos(an), Math.sin(an)], N = [-U[1], U[0]], at = (s, o = 0) => [a[0] + U[0] * s + N[0] * o, a[1] + U[1] * s + N[1] * o], bx = (s0, s1, o, w, y0, y1, c, k = 'fr') => { const p = at((s0 + s1) / 2, o); g.boxP(k, p[0], p[1], s1 - s0, w, an, y0, y1, c); }; bx(t0 * L, t1 * L, 0, 25, 11, 12.6, CO); bx(t0 * L, t1 * L, 0, 23.4, 12.6, 12.7, DK); for (const o of [-12.4, 12.4]) bx(t0 * L, t1 * L, o, .3, 12.6, 13.7, CO); for (let s = 10; s < L; s += 42) for (const o of [-8, 8]) { const p = at(s, o); g.boxP('pier', p[0], p[1], 2.6, 4, an, -8, 11, CO); } }
  void led; return g;
}
export { S as DATA, hex };
