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
const free = (lo, hi, iv) => { const F = []; let s = null; for (let f = lo; f <= hi + 1; f++) { const c = f > hi || iv.some(v => f >= v[0] && f <= v[1]); if (!c && s === null) s = f; if (c && s !== null) { F.push([s, f - 1]); s = null; } } return F; };
const covered = (B, me, e, u0, u1) => { const um = (u0 + u1) / 2, x = e.a[0] + e.r[0] * um + e.n[0] * .6, z = e.a[1] + e.r[1] * um + e.n[1] * .6, iv = []; for (const q of B.parts) if (q.i !== me && q.k !== 2 && inP(q.P, x, z)) iv.push([q.lo, q.hi]); for (const c of B.cores) if (inP(c.p, x, z)) iv.push([1, c.h]); return iv; };
const fr = (g, e, u, w, o, y0, y1, col, k = 'fr') => { const c = [e.a[0] + e.r[0] * u + e.n[0] * o / 2, e.a[1] + e.r[1] * u + e.n[1] * o / 2]; g.boxP(k, c[0], c[1], w, Math.abs(o), Math.atan2(e.r[1], e.r[0]), y0, y1, col); };
// 불빛 띠: g=무리(0 유리 크라운, 1 외곽선, 2 루버, 3 LED 바, 4 층 사이 가로등, 5 문주)
export const LED = { glass: 0, line: 1, fin: 2, bar: 3, sill: 4, gate: 5 }; const lc = (g, b, s = 0) => [g / 8 + .01, (b % 100) / 16, s];

export function towers() {
  const sk = new Skin(), g = new Geo(), led = new Geo(), ter = [];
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
        const cut = [0]; for (let i = 1; i < W.length; i++) cut.push((W[i - 1][1] + W[i][0]) / 2); cut.push(e.L); if (!W.length) W = [null];
        W.forEach((w, j) => {
          const u0 = cut[j], u1 = cut[j + 1], F = free(r.lo, r.hi, covered(B, r.i, e, u0, u1)); if (!F.length) return;
          let st = 0; if (w && front) { const n = W.length, edge = j === 0 || j === n - 1; st = G === 'A' ? 1 : G === 'B' ? (n > 2 ? (j === 0 ? 0 : 1) : 1) : edge && n > 1 ? 0 : 1; } else if (w && w[2] === 0 && G === 'A' && sd > .35) st = j % 2 ? 0 : 1; else if (!w && e.L > .9 && e.L < 3.4 && G !== 'A' && h01(b * 3 + r.i, e.i) > .42) st = 3; void sh;
          for (const [f0, f1] of F) { sk.seg(e, u0, u1, Y(f0), Y(f1 + 1), st, w ? [w[0], w[1], r.k === 1 ? 3 : w[2]] : [-9, -9, 0], r.id, h01(r.id, e.i, j), tc); relief(g, led, e, u0, u1, f0, f1, w, st, G, r, j); }
        });
      }
      // 필로티
      if (low && r.lo > 1) { P.forEach((p, i) => { const e = E[i], f = E[(i + P.length - 1) % P.length]; if (e.L < 1.8 && f.L < 1.8) return; const c = [p[0] - (e.n[0] + f.n[0]) * .6, p[1] - (e.n[1] + f.n[1]) * .6]; if (inP(P, ...c)) g.boxP('st', c[0], c[1], .95, .95, a0, 0, y0, IVO); }); const q = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length); if (inP(P, ...q)) g.boxP('st', q[0], q[1], 5.2, 3.6, a0, 0, y0, GRY); }
    }
    for (const c of B.cores) {
      const E = edges(c.p), yt = Y(c.h + 1) + (G === 'C' ? 3.4 : 5), tint = hex(0xe4e3de);
      for (const e of E) { if (e.L < .25) continue; const x = e.a[0] + e.r[0] * e.L / 2 + e.n[0] * .6, z = e.a[1] + e.r[1] * e.L / 2 + e.n[1] * .6, F = free(1, c.h, B.parts.filter(r => r.k === 2 ? inP(r.P, x, z) && inP(r.P, x - e.n[0] * 1.2, z - e.n[1] * 1.2) : inP(r.P, x, z)).map(r => [r.lo, r.hi])); for (const [f0, f1] of F) { if (f0 === 1) sk.seg(e, 0, e.L, 0, Y(2), 5, e.L > 1.6 ? [.3, e.L - .3, 4] : [-9, -9, 0], c.id, .3, tint); if (f1 >= 2) sk.seg(e, 0, e.L, Y(Math.max(2, f0)), Y(f1 + 1), 5, e.L > 2.4 ? [e.L / 2 - .5, e.L / 2 + .5, 5] : [-9, -9, 0], c.id, .6, tint); } sk.seg(e, 0, e.L, Y(c.h + 1), yt, 5, [-9, -9, 0], c.id, .8, tint); }
      cap(g, 'rf', c.p, yt, W1);
    }
    crown(g, led, B, G);
  }
  return { sk, g, led, ter };
}
// 벽에서 튀어나온 살: 흰 기둥과 층띠, 남색 유리면의 가는 살, 금빛 세로줄
function relief(g, led, e, u0, u1, f0, f1, w, st, G, r, j) {
  const a = Y(f0), z = Y(f1 + 1), L = u1 - u0;
  if (st === 0 && w) { fr(g, e, u0 + .16, .32, .34, a, z, WHI); fr(g, e, u1 - .16, .32, .34, a, z, WHI); for (let f = f0; f <= f1; f++) if (f % 1 === 0) fr(g, e, (u0 + u1) / 2, L, .24, Y(f) - .2, Y(f) + .16, WHI); }
  else if (st === 1) { const n = Math.max(1, Math.round(L / 1.5)); for (let k = 0; k <= n; k++) fr(g, e, u0 + L * k / n, .06, .16, a, z, NVY); if (G === 'A') for (let f = f0; f <= f1; f++) if ((f + r.i + j) % 3 !== 1 || f < 5) fr(g, e, (u0 + u1) / 2, L, .34, Y(f) - .1, Y(f) + .1, f < 5 ? WHI : hex(0x8f99ab)); }
  else if (st === 3) { const n = Math.max(3, Math.round(L / .42)); for (let k = 0; k < n; k++) fr(g, e, u0 + L * (k + .5) / n, .14, .26, a, z, GLD); }
  if (G === 'C' && w && w[3] === 'F') for (let f = f0; f <= f1; f++) if ((f * 3 + r.i) % 4 === 0) { fr(g, e, (w[0] + w[1]) / 2, w[1] - w[0] + .3, .5, Y(f) - .16, Y(f) + .05, WHI); fr(led, e, (w[0] + w[1]) / 2, w[1] - w[0], .56, Y(f) - .13, Y(f) - .01, lc(LED.sill, r.b, .5), 'led'); }
}
// 테라스 바닥을 사각형으로 나누고(cm), 가장자리를 트인 데와 막힌 데로 가른다. 트인 데: 난간, 막힌 데: 옆집이나 홀의 벽
for (const t of Object.values(TERR)) {
  const B = byB[t.b], C = B.s.core, U = v => [...new Set(v)].sort((a, b) => a - b), xs = U(t.ol.map(p => p[0])), zs = U(t.ol.map(p => p[1])), R = [];
  for (let j = 0; j + 1 < zs.length; j++) { let s = null; for (let i = 0; i < xs.length; i++) { const on = i + 1 < xs.length && inP(t.ol, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2); if (on && s === null) s = xs[i]; if (!on && s !== null) { const q = R.find(r => r[0] === s && r[2] === xs[i] && r[3] === zs[j]); if (q) q[3] = zs[j + 1]; else R.push([s, zs[j], xs[i], zs[j + 1]]); s = null; } } }
  t.R = R.map(r => [r[0] * 100, r[1] * 100, (r[2] - r[0]) * 100, (r[3] - r[1]) * 100]);
  const solid = (x, z) => Object.values(B.base).some(o => o.i !== t.i && inP(o.ol, x, z)) || B.cores.some(c => inP(c.lp, x, z)) || [...C.ps, ...C.walls].some(r => x * 100 > r[0] && x * 100 < r[0] + r[2] && z * 100 > r[1] && z * 100 < r[1] + r[3]);
  t.open = []; t.shut = []; const E = edges(t.ol);
  for (const e of E) { const n = Math.max(1, Math.round(e.L / .1)); let s = 0, k = null; for (let i = 0; i <= n; i++) { const u = (i + .5) * e.L / n, q = i < n && [.3, .45].some(o => solid(e.p[0] + e.d[0] * u + e.n[0] * o, e.p[1] + e.d[1] * u + e.n[1] * o)); if (i === n || q !== k) { if (k !== null && i > s) { const a = s * e.L / n, c = i * e.L / n; (k ? t.shut : t.open).push({ p: [e.p[0] + e.d[0] * a, e.p[1] + e.d[1] * a], q: [e.p[0] + e.d[0] * c, e.p[1] + e.d[1] * c], n: e.n, d: e.d, L: c - a }); } s = i; k = q; } } }
  for (const L of [t.open, t.shut]) for (const o of [...L]) if (o.L < .3 && L === t.open) { L.splice(L.indexOf(o), 1); t.shut.push(o); }
  t.cols = t.ol.flatMap((p, i) => { const e = E[i], f = E[(i + E.length - 1) % E.length]; if (e.L < 2.2 || f.L < 2.2) return []; const x = p[0] - (e.n[0] + f.n[0]) * .62, z = p[1] - (e.n[1] + f.n[1]) * .62, on = o => t.open.some(q => q.n === o.n && Math.abs((p[0] - q.p[0]) * q.n[0] + (p[1] - q.p[1]) * q.n[1]) < .01 && [q.p, q.q].some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < .4)); return inP(t.ol, x, z) && on(e) && on(f) ? [[x, z]] : []; });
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
  for (const [x, z] of t.cols) { lb(L, 'tw', B, x - .35, z - .35, x + .35, z + .35, y0, ym, WHI); lb(U, 'tw', B, x - .37, z - .37, x + .37, z + .37, ym, y1, hex(0xd9dad6)); }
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
