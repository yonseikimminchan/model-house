// 단지 외관: 세대 평면의 외곽선·창 자리 × 동·호 배치 × 동호배치표의 층수를 그대로 세운다. 단위 m, x=동(22° 북), z=남(배치도 그림의 가로·세로)
import { Geo, W1, hex, h01, blob, beam } from './geo.js';
import { OPS } from './build.js';
import D from './data.js';
export const FH = 3.05, Y = f => f < 0 ? f * 4.2 : f <= 1 ? 0 : 4.8 + (f - 2) * FH;      // 층고는 자료에 없어 3.05m(1층 필로티 4.8m)로 추정
export const NORTH = [.3746, -.9272], EAST = [.9272, .3746];
const S = D.site, UN = D.units;
export const BLD = Object.keys(S.B).map(Number).sort((a, b) => a - b);
export const TERR = { '102-3': 1, '103-1': 1, '107-1': 1, '108-1': 1 };                    // 27·28층 그린테라스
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
    for (const [lo, hi] of fl) B.parts.push({ b, i, t: ty, lo, hi, k: 0 }); if (TERR[`${b}-${i}`]) B.parts.push({ b, i, t: '*그린테라스', lo: 27, hi: 28, k: 2 });
  }
}
// 펜트하우스: 제 평면의 외곽선으로 세운다. of는 층마다의 모양(200은 두 층)
export const PHT = {}; for (const [t, p] of Object.entries(S.PH)) { PHT[t] = p; const of = Object.fromEntries(Object.entries(p.pl).map(([f, q]) => [f, byB[p.b].mk(...q)])); for (const i of p.l) byB[p.b].parts.push({ b: p.b, i, t, lo: p.f[0], hi: p.f[1], k: 3, m: i !== p.l[0], of }); }
export const COM = S.CO; for (const [n, b, l, f] of COM) for (const i of l) byB[b].parts.push({ b, i, t: '#' + n, lo: f, hi: f, k: 1 });
export const PART = []; for (const b of BLD) { const B = byB[b]; B.parts.sort((p, q) => p.i - q.i || p.lo - q.lo).forEach((p, n) => { p.id = (b - 100) * 100 + n; p.P = (p.of ? p.of[p.lo] : B.base[p.i]).P; PART.push(p); }); const A = [...Object.values(B.base).flatMap(o => o.P), ...B.cores.flatMap(o => o.p)], xs = A.map(p => p[0]), zs = A.map(p => p[1]); B.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; B.c = [(B.bb[0] + B.bb[2]) / 2, (B.bb[1] + B.bb[3]) / 2]; B.top = Math.max(...B.parts.map(p => p.hi)); B.R = Math.hypot(B.bb[2] - B.bb[0], B.bb[3] - B.bb[1]) / 2; B.lines = Object.keys(B.base).length;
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
  const sk = new Skin(), g = new Geo(), led = new Geo();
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
      if (r.k === 2) { terrace(g, led, B, r, E, o); continue; }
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
      for (const e of E) { if (e.L < .25) continue; const x = e.a[0] + e.r[0] * e.L / 2 + e.n[0] * .6, z = e.a[1] + e.r[1] * e.L / 2 + e.n[1] * .6, F = free(1, c.h, B.parts.filter(r => r.k !== 2 && inP(r.P, x, z)).map(r => [r.lo, r.hi])); for (const [f0, f1] of F) { if (f0 === 1) sk.seg(e, 0, e.L, 0, Y(2), 5, e.L > 1.6 ? [.3, e.L - .3, 4] : [-9, -9, 0], c.id, .3, tint); if (f1 >= 2) sk.seg(e, 0, e.L, Y(Math.max(2, f0)), Y(f1 + 1), 5, e.L > 2.4 ? [e.L / 2 - .5, e.L / 2 + .5, 5] : [-9, -9, 0], c.id, .6, tint); } sk.seg(e, 0, e.L, Y(c.h + 1), yt, 5, [-9, -9, 0], c.id, .8, tint); }
      cap(g, 'rf', c.p, yt, W1);
    }
    crown(g, led, B, G);
  }
  return { sk, g, led };
}
// 벽에서 튀어나온 살: 흰 기둥과 층띠, 남색 유리면의 가는 살, 금빛 세로줄
function relief(g, led, e, u0, u1, f0, f1, w, st, G, r, j) {
  const a = Y(f0), z = Y(f1 + 1), L = u1 - u0;
  if (st === 0 && w) { fr(g, e, u0 + .16, .32, .34, a, z, WHI); fr(g, e, u1 - .16, .32, .34, a, z, WHI); for (let f = f0; f <= f1; f++) if (f % 1 === 0) fr(g, e, (u0 + u1) / 2, L, .24, Y(f) - .2, Y(f) + .16, WHI); }
  else if (st === 1) { const n = Math.max(1, Math.round(L / 1.5)); for (let k = 0; k <= n; k++) fr(g, e, u0 + L * k / n, .06, .16, a, z, NVY); if (G === 'A') for (let f = f0; f <= f1; f++) if ((f + r.i + j) % 3 !== 1 || f < 5) fr(g, e, (u0 + u1) / 2, L, .34, Y(f) - .1, Y(f) + .1, f < 5 ? WHI : hex(0x8f99ab)); }
  else if (st === 3) { const n = Math.max(3, Math.round(L / .42)); for (let k = 0; k < n; k++) fr(g, e, u0 + L * (k + .5) / n, .14, .26, a, z, GLD); }
  if (G === 'C' && w && w[3] === 'F') for (let f = f0; f <= f1; f++) if ((f * 3 + r.i) % 4 === 0) { fr(g, e, (w[0] + w[1]) / 2, w[1] - w[0] + .3, .5, Y(f) - .16, Y(f) + .05, WHI); fr(led, e, (w[0] + w[1]) / 2, w[1] - w[0], .56, Y(f) - .13, Y(f) - .01, lc(LED.sill, r.b, .5), 'led'); }
}
// 27·28층 그린테라스: 두 층을 비운 하늘 정원. 테두리에 불빛 선
function terrace(g, led, B, r, E, o) {
  const y0 = Y(27), y1 = Y(29); cap(g, 'gd', r.P, y0 + .05, W1); cap(g, 'sf', r.P, y1 - .02, W1, 1);
  for (const e of E) { if (e.L < .9 || !free(27, 28, covered(B, r.i, e, 0, e.L)).length) { if (e.L >= .9) { const c = [e.a[0] + e.r[0] * e.L / 2 - e.n[0] * .1, e.a[1] + e.r[1] * e.L / 2 - e.n[1] * .1]; g.boxP('st', c[0], c[1], e.L, .2, Math.atan2(e.r[1], e.r[0]), y0, y1, IVO); } continue; } g.wallP('gls', e.a[0], e.a[1], e.a[0] + e.r[0] * e.L, e.a[1] + e.r[1] * e.L, y0 + .1, y0 + 1.25, -1, W1); fr(g, e, e.L / 2, e.L, .1, y0 + 1.25, y0 + 1.3, CHA); fr(g, e, e.L / 2, e.L + .3, .34, y0 - .25, y0 + .1, WHI); fr(g, e, e.L / 2, e.L + .3, .34, y1 - .1, y1 + .25, WHI);
    fr(led, e, e.L / 2, e.L + .3, .42, y0 - .3, y0 - .1, lc(LED.line, r.b, .2), 'led'); fr(led, e, e.L / 2, e.L + .3, .42, y1 + .1, y1 + .3, lc(LED.line, r.b, .2), 'led'); if (e.L > 3) for (const u of [.05, e.L - .05]) fr(led, e, u, .18, .42, y0, y1, lc(LED.line, r.b, .2), 'led'); }
  r.P.forEach((p, i) => { const e = E[i], f = E[(i + r.P.length - 1) % r.P.length]; if (e.L < 2.2 || f.L < 2.2) return; const x = p[0] - (e.n[0] + f.n[0]) * .7, z = p[1] - (e.n[1] + f.n[1]) * .7; if (inP(r.P, x, z)) g.boxP('fr', x, z, .8, .8, B.th, y0, y1, WHI); });
  for (let k = 0; k < 16; k++) { const xs = r.P.map(p => p[0]), zs = r.P.map(p => p[1]), x = Math.min(...xs) + h01(r.id, k) * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + h01(k, r.id) * (Math.max(...zs) - Math.min(...zs)); if (inP(r.P, x, z)) blob(g, x, y0 + .8 + h01(k, 3) * .8, z, .7 + h01(k, 4) * .7, hex(0x7f9a4a), k); } void o;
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
