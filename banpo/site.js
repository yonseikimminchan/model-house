// 단지 외관: 단위세대 외곽선(도면) × 동·호 배치 × 층수표를 그대로 세운다. 단위 m, x=동(13.9° 북), z=남
import { Geo, W1, hex, h01, blob, beam } from './geo.js';
import D from './data.js';
export const FH = 3.1, Y = f => f <= 1 ? 0 : 4.6 + (f - 2) * FH;      // 층고는 자료에 없어 3.1m(1층 필로티 4.6m)로 추정
export const NORTH = [.2407, -.9706], EAST = [.9706, .2407];
const S = D.site, T = S.T;
const AL = { '212S': '212S1' };
export const STY = { WH: 0, BL: 1, BX: 2, TP: 3, CH: 4, CORE: 5 };
export const RUN = S.R.map(([b, i, t, o, lo, hi, k, fl, r, x, z, cx, cz, s, pt], id) => ({ id, b, i, t, o, lo, hi, k, fl, r, x, z, cx, cz, s, pt }));
// 두세 호 라인을 합친 펜트하우스: '=' 줄은 왼쪽의 주인 줄(m)에 딸린다
RUN.forEach((r, n) => { if (r.t !== '=') return; for (let j = n - 1; j >= 0; j--) { const q = RUN[j]; if (q.b === r.b && q.k === 3 && q.t !== '=' && q.lo === r.lo) { r.m = q; break; } } });
// 모양 조각: 층마다 외곽이 다른 집(복층 펜트하우스, 테라스가 한 층에만 있는 집)은 나누고, 딸린 줄은 주인 줄이 함께 그린다
export const PART = RUN.flatMap(r => r.m ? [] : r.pt ? r.pt.map(([lo, hi, o, x, z, cx, cz], n) => ({ ...r, lo, hi, o, x, z, cx, cz, run: r, last: n === r.pt.length - 1 })) : [{ ...r, run: r, last: true }]);
for (const p of PART) p.cov = !p.last || RUN.some(q => q.b === p.b && q.i === p.i && q.lo === p.hi + 1); // 위에 다른 집이 얹히면 맨 위 띠는 그 집이 그린다
export const BLD = [...new Set(RUN.map(r => r.b))];
const cv2 = (r, [px, pz]) => { const a = r.r * Math.PI / 180, qx = (px - r.cx) * (r.fl ? -1 : 1), qz = pz - r.cz; return [qx * Math.cos(a) - qz * Math.sin(a) + r.x, qx * Math.sin(a) + qz * Math.cos(a) + r.z]; };
export const outline = r => r._o || (r._o = T[r.o].p.map(p => cv2(r, p)));
const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const inP = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c; } return c; };
export const byB = {}; for (const b of BLD) byB[b] = { runs: RUN.filter(r => r.b === b), parts: PART.filter(r => r.b === b), cores: S.C.filter(c => c[0] === b).map(c => ({ h: c[1], p: c[2] })) };
for (const b of BLD) { const o = byB[b], P = o.parts.flatMap(outline); const xs = P.map(p => p[0]), zs = P.map(p => p[1]); o.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; o.c = [(o.bb[0] + o.bb[2]) / 2, (o.bb[1] + o.bb[3]) / 2]; o.top = Math.max(...o.runs.map(r => r.hi)); o.lines = Math.max(...o.runs.map(r => r.i)) + 1; o.R = Math.hypot(o.bb[2] - o.bb[0], o.bb[3] - o.bb[1]) / 2; }
// 귀퉁이 삼각 나누기(귀 자르기)
export function ears(P) { const n = P.length, ix = [...Array(n).keys()], out = [], s = Math.sign(area(P)) || 1, X = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s; let g = 0; while (ix.length > 3 && g++ < 999) { let ok = false; for (let i = 0; i < ix.length; i++) { const a = ix[(i + ix.length - 1) % ix.length], b = ix[i], c = ix[(i + 1) % ix.length]; if (X(P[a], P[b], P[c]) <= 1e-7) { if (Math.abs(X(P[a], P[b], P[c])) <= 1e-7) { ix.splice(i, 1); ok = true; break; } continue; } if (ix.some(j => j !== a && j !== b && j !== c && X(P[a], P[b], P[j]) >= 0 && X(P[b], P[c], P[j]) >= 0 && X(P[c], P[a], P[j]) >= 0)) continue; out.push(a, b, c); ix.splice(i, 1); ok = true; break; } if (!ok) break; } if (ix.length === 3) out.push(...ix); return out; }
export const cap = (g, k, P, y, col, down) => g.tri(k, [P.flat(), ears(P)], y, col, down, 1);
// 변: 바깥 법선 n, 오른쪽 방향 r(바깥에서 볼 때)
export function edges(P) { const s = Math.sign(area(P)); return P.map((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [d[1] * s, -d[0] * s], r = [n[1], -n[0]], f = r[0] * d[0] + r[1] * d[1] > 0; return { i, p, q, L, d, n, f, a: f ? p : q, r }; }); } // a: 바깥에서 볼 때 왼쪽 끝
const TYC = { 59: 0x5aa7d6, 80: 0x7fc4a8, 84: 0x3f7fb8, 99: 0x9b8fd0, 114: 0xd9a441, 130: 0xc9694f, 146: 0xb85a86, 166: 0x8a5bb0, 168: 0x7a4aa0, 185: 0xa8763e, 212: 0x8b2f3b, 234: 0x5b1f2c };
export const tyCol = t => { const m = /^(\d+)/.exec(t); return m ? TYC[m[1]] || 0x888888 : t[0] === '#' ? 0xe9d9a8 : t[0] === '*' ? 0x8fb35a : 0x666666; };
const WHI = hex(0xf1efe9), CHA = hex(0x3a3d43), BRZ = hex(0x8c7355), BRD = hex(0x5d4d3f), BLU = hex(0x9fb0c4), IVO = hex(0xe4ded2);

// 외벽 면: 창 하나당 한 조각. 무늬·창·실내 비침은 셰이더가 층 단위로 그린다
export class Skin {
  constructor() { this.p = []; this.n = []; this.a = []; this.w = []; this.c = []; this.i = []; }
  seg(e, u0, u1, y0, y1, st, win, id, sd, col) { const v = this.p.length / 3, at = u => [e.a[0] + e.r[0] * u, e.a[1] + e.r[1] * u], A = at(u0), B = at(u1); this.p.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]); for (let k = 0; k < 4; k++) { this.n.push(e.n[0], 0, e.n[1]); this.a.push(k === 0 || k === 3 ? u0 : u1, e.L, st, sd); this.w.push(win[0], win[1], win[2], id); this.c.push(...col); } this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); }
}
export function windows(r, e) { const W = T[r.o].w.filter(w => w[0] === e.i).map(([, a, b, k]) => e.f ? [a, b, k] : [e.L - b, e.L - a, k]).sort((a, b) => a[0] - b[0]); return W; }
const covered = (b, r, e, u0, u1) => { // 이 조각이 옆 세대·코어에 붙어 있는 층
  const um = (u0 + u1) / 2, x = e.a[0] + e.r[0] * um + e.n[0] * .55, z = e.a[1] + e.r[1] * um + e.n[1] * .55, iv = []; for (const q of byB[b].parts) if (q !== r && inP(outline(q), x, z)) iv.push([q.lo, q.hi]); for (const c of byB[b].cores) if (inP(c.p, x, z)) iv.push([1, c.h]); return iv;
};
const free = (lo, hi, iv) => { const F = []; let s = null; for (let f = lo; f <= hi + 1; f++) { const c = f > hi || iv.some(v => f >= v[0] && f <= v[1]); if (!c && s === null) s = f; if (c && s !== null) { F.push([s, f - 1]); s = null; } } return F; };

export function towers(only) {
  const sk = new Skin(), g = new Geo(), bal = {}, ring = {}, fr = (e, u, w, o, y0, y1, col, k = 'fr') => { const c = [e.a[0] + e.r[0] * u + e.n[0] * o / 2, e.a[1] + e.r[1] * u + e.n[1] * o / 2]; g.boxP(k, c[0], c[1], w, o, Math.atan2(e.r[1], e.r[0]), y0, y1, col); };
  for (const b of BLD) {
    if (only && b !== only) continue; const B = byB[b];
    for (const r of B.parts) {
      const P = outline(r), E = edges(P), st = STY[r.s], y0 = Y(r.lo), y1 = Y(r.hi + 1), sd = h01(r.b, r.i, 3), tc = hex(tyCol(r.t)), gar = r.k === 2, fac = r.k === 1;
      r.ext = []; const up = T[r.o].up, dn = T[r.o].dn; if (r.last || !up) cap(g, 'rf', P, y1, W1); else for (const q of up) cap(g, 'rf', q.map(p => cv2(r, p)), y1, W1); if (r.lo === r.run.lo || !dn) cap(g, 'sf', P, y0, W1, 1); else for (const q of dn) cap(g, 'sf', q.map(p => cv2(r, p)), y0, W1, 1); // 복층은 두 층 사이에 지붕을 두지 않고, 물러난 자리에만 지붕을 얹는다
      if (gar) { cap(g, 'gd', P, y0 + .06, W1); for (const e of E) if (e.L > 1.2) { const F = free(r.lo, r.hi, covered(b, r, e, 0, e.L)); if (!F.length) continue; g.wallP('gls', e.a[0], e.a[1], e.a[0] + e.r[0] * e.L, e.a[1] + e.r[1] * e.L, y0 + .1, y0 + 1.25, -1, W1); fr(e, e.L / 2, e.L, .06, y0 + 1.25, y0 + 1.3, CHA); } const s = Math.sign(area(P)); P.forEach((p, i) => { const e = E[i], f = E[(i + P.length - 1) % P.length], cx = p[0] - (e.n[0] + f.n[0]) * .7, cz = p[1] - (e.n[1] + f.n[1]) * .7; g.boxP('fr', cx, cz, .8, .8, r.r * Math.PI / 180, y0, y1, BRD); }); for (let k = 0; k < 14; k++) { const t = h01(r.id, k), q = h01(k, r.id), bb = [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))], x = bb[0] + t * (bb[2] - bb[0]), z = bb[1] + q * (bb[3] - bb[1]); if (inP(P, x, z)) blob(g, x, y0 + .9 + t, z, .8 + q * .7, hex(0x7f9a4a), k); } continue; }
      for (const e of E) {
        if (e.L < .12) continue; let W = fac ? [[.25, e.L - .25, 'F']] : windows(r, e); if (fac && e.L < 1.4) W = []; if (r.k === 3) W = W.map(([a, c, k]) => [Math.max(.2, a - .5), Math.min(e.L - .2, c + .5), k]);
        const cut = [0]; for (let i = 1; i < W.length; i++) cut.push((W[i - 1][1] + W[i][0]) / 2); cut.push(e.L); if (!W.length) W = [null];
        W.forEach((w, j) => { const u0 = cut[j], u1 = cut[j + 1] ?? e.L, F = free(r.lo, r.hi, covered(b, r, e, u0, u1)); for (const [f0, f1] of F) { sk.seg(e, u0, u1, Y(f0), Y(f1 + 1), st, w ? [w[0], w[1], fac ? 3 : r.k === 3 ? 2 : w[2] === 'D' ? 1 : 0] : [-9, -9, 0], r.id, h01(r.id, e.i, j), tc); r.ext.push([e, u0, u1, f0, f1, w]); } });
      }
      // 입체 틀(테라스로 난 면에는 붙이지 않는다)
      const deck = () => { const n = T[r.o].b; if (!n.length || !T[r.o].rl) return false; const w0 = r.w0 || (r.w0 = n.map(q => [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(p => cv2(r, p)))); return (x, y) => w0.some(P2 => inP(P2, x, y)); };
      for (const [e, u0, u1, f0, f1, w] of r.ext) {
        const a = Y(f0), z = Y(f1 + 1); if (fac) continue; const dk = deck(), um = w ? (w[0] + w[1]) / 2 : (u0 + u1) / 2; if (dk && dk(e.a[0] + e.r[0] * um + e.n[0] * .5, e.a[1] + e.r[1] * um + e.n[1] * .5)) continue;
        if (st === 0 || st === 4) { if (w && w[1] - w[0] > 1.3) { const c = st ? (e.i % 2 ? CHA : WHI) : WHI; fr(e, w[0] - .16, .26, .3, a, z, c); fr(e, w[1] + .16, .26, .3, a, z, c); } }
        else if (st === 1) { if (w && w[1] - w[0] > 1.2) { fr(e, w[0] - .08, .1, .2, a, z, BLU); fr(e, w[1] + .08, .1, .2, a, z, BLU); } }
        else if (st === 3) { const n = Math.floor((u1 - u0) / 1.5); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * (k + .5) / (n + 1); if (w && u > w[0] - .1 && u < w[1] + .1) continue; fr(e, u, .12, .2, a, z, BRZ); } }
        else if (st === 2) for (let f = f0; f <= f1; f++) { const y = Y(f), L = u1 - u0, odd = (f + r.i) % 2; fr(e, (u0 + u1) / 2, L, .5, y - .26, y + .26, WHI); const pit = 3.5, off = odd ? pit / 2 : 0; for (let u = u0 + .16 + off; u < u1 - .1; u += pit) fr(e, u, .34, .5, y + .26, y + FH - .26, WHI); if (f === f1) fr(e, (u0 + u1) / 2, L, .5, y + FH - .26, y + FH + .4, WHI); }
      }
      // 층마다 반복되는 가로띠와 발코니는 인스턴스
      const key = r.o + (r.fl ? 'm' : '') + '|' + r.s; if (r.s !== 'BX') (ring[key] ||= { o: r.o, fl: r.fl, s: r.s, at: [] }).at.push(r); if (T[r.o].b.length && (r.k === 0 || T[r.o].rl)) (bal[r.o + (r.fl ? 'm' : '')] ||= { o: r.o, fl: r.fl, at: [] }).at.push(r);
      // 필로티
      const low = !B.runs.some(q => q !== r.run && q.i === r.i && q.lo < r.lo) && r.lo === r.run.lo; if (low && r.lo > 1) { P.forEach((p, i) => { const e = E[i], f = E[(i + P.length - 1) % P.length]; if (e.L < 1.6 && f.L < 1.6) return; const c = [p[0] - (e.n[0] + f.n[0]) * .55, p[1] - (e.n[1] + f.n[1]) * .55]; if (inP(P, ...c)) g.boxP('st', c[0], c[1], .9, .9, r.r * Math.PI / 180, 0, y0, r.s === 'TP' ? BRD : IVO); }); const bx = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length); if (inP(P, ...bx) && r.lo <= 3) g.boxP('st', bx[0], bx[1], 5.5, 4, r.r * Math.PI / 180, 0, y0, CHA); }
      // 옥상 틀
      const top = r.last && !B.runs.some(q => q !== r.run && q.i === r.i && q.lo > r.lo); if (top) crown(g, r, E, b, y1);
    }
    for (const [ci, c] of B.cores.entries()) {
      const E = edges(c.p), yt = Y(c.h + 1) + 4.4, cx = c.p.reduce((a, p) => a + p[0], 0) / c.p.length, cz = c.p.reduce((a, p) => a + p[1], 0) / c.p.length, s = B.runs.filter(r => r.hi === c.h).sort((a, q) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(q.x - cx, q.z - cz))[0]?.s || 'WH', tint = hex({ WH: 0xd3d0c8, TP: 0x6d5a48, CH: 0x565a61, BL: 0x74849a, BX: 0xdbd8d1 }[s]);
      for (const e of E) { if (e.L < .3) continue; const f = free(1, c.h, (() => { const x = e.a[0] + e.r[0] * e.L / 2 + e.n[0] * .6, z = e.a[1] + e.r[1] * e.L / 2 + e.n[1] * .6; return B.parts.filter(r => inP(outline(r), x, z)).map(r => [r.lo, r.hi]); })()); for (const [f0, f1] of f) { const w = e.L > 2 && f0 <= 1 && f1 > 3; if (f0 === 1) { sk.seg(e, 0, e.L, 0, Math.min(Y(2), Y(f1 + 1)), 5, e.L > 1.4 ? [.2, e.L - .2, 4] : [-9, -9, 0], 1000 + ci, .3, tint); } if (f1 >= 2) sk.seg(e, 0, e.L, Y(Math.max(2, f0)), Y(f1 + 1), 5, e.L > 2 ? [e.L / 2 - .55, e.L / 2 + .55, 5] : [-9, -9, 0], 1000 + ci, .6, tint); } sk.seg(e, 0, e.L, Y(c.h + 1), yt, 5, [-9, -9, 0], 1000 + ci, .8, tint); }
      cap(g, 'rf', c.p, yt, W1);
    }
  }
  return { sk, g, bal, ring };
}
function crown(g, r, E, b, y) {
  const st = r.s, H = r.hi + 1, post = (e, u, w, h, col, y0 = y) => { const x = e.a[0] + e.r[0] * u - e.n[0] * w / 2, z = e.a[1] + e.r[1] * u - e.n[1] * w / 2; g.boxP('fr', x, z, w, w, Math.atan2(e.r[1], e.r[0]), y0, y0 + h, col); }, bar = (e, y0, y1, w, col, o = 0) => { const x = e.a[0] + e.r[0] * e.L / 2 - e.n[0] * (w / 2 - o), z = e.a[1] + e.r[1] * e.L / 2 - e.n[1] * (w / 2 - o); g.boxP('fr', x, z, e.L + (o ? .1 : 0), w, Math.atan2(e.r[1], e.r[0]), y0, y1, col); };
  const ex = new Set(r.ext.filter(q => q[4] === r.hi).map(q => q[0])); for (const e of E) { if (e.L < .4 || !ex.has(e)) continue; bar(e, y, y + 1.15, .22, st === 'TP' ? BRD : st === 'BL' ? BLU : WHI);
    if (H < 13 || e.L < 1.6 || st === 'BX') continue;
    if (st === 'BL') { const n = Math.max(1, Math.round(e.L / 1.9)); for (let i = 0; i <= n; i++) post(e, .1 + (e.L - .2) * i / n, .16, 4.8 + (i % 3 === 0 ? 1.2 : 0), WHI); bar(e, y + 3, y + 3.18, .16, WHI); bar(e, y + 4.62, y + 4.8, .16, WHI); }
    else { const h = st === 'TP' ? 4 : 5.4, c = st === 'TP' ? BRZ : WHI, n = Math.max(1, Math.round(e.L / 3.4)); for (let i = 0; i <= n; i++) post(e, .2 + (e.L - .4) * i / n, .38, h, c); bar(e, y + h - .5, y + h, .5, c); if (st !== 'TP') bar(e, y + 2.5, y + 2.75, .25, c); }
  }
}
// 118·218동 꼭대기의 청동빛 등롱
export function lanterns(g) { for (const b of [118, 218]) { const c = byB[b].cores[0]; if (!c) continue; const xs = c.p.map(p => p[0]), zs = c.p.map(p => p[1]), x0 = Math.min(...xs) - 2.5, x1 = Math.max(...xs) + 2.5, z0 = Math.min(...zs) - 1.5, z1 = Math.max(...zs) + 1.5, y = Y(36), h = 10; for (const [ax, a, q, l] of [['x', x0, x1, z0], ['x', x0, x1, z1], ['z', z0, z1, x0], ['z', z0, z1, x1]]) { for (let t = a; t <= q + .01; t += .85) { const X = ax === 'x' ? t : l, Z = ax === 'x' ? l : t; g.box('fr', X - .11, y, Z - .11, X + .11, y + h, Z + .11, BRZ); } for (const [ya, yb] of [[y, y + .5], [y + h - .9, y + h]]) ax === 'x' ? g.box('fr', a - .2, ya, l - .25, q + .2, yb, l + .25, BRZ) : g.box('fr', l - .25, ya, a - .2, l + .25, yb, q + .2, BRZ); } } }
// 한 층짜리 반복 조각(세대 중심 좌표). 가로띠와 개방형 발코니
export function ringGeo(o, fl, s) { const g = new Geo(), t = T[o], b = t.p.map(p => p), c = [(Math.max(...b.map(p => p[0])) + Math.min(...b.map(p => p[0]))) / 2, (Math.max(...b.map(p => p[1])) + Math.min(...b.map(p => p[1]))) / 2], P = b.map(p => [(p[0] - c[0]) * (fl ? -1 : 1), p[1] - c[1]]), hh = s === 'BL' ? .09 : s === 'TP' ? .12 : .16, o2 = s === 'BL' ? .16 : .13; for (const e of edges(P)) { if (e.L < .35) continue; const at = (u, k) => [e.a[0] + e.r[0] * u + e.n[0] * k, e.a[1] + e.r[1] * u + e.n[1] * k], A = at(-o2 * .9, o2), B = at(e.L + o2 * .9, o2), C = at(e.L, 0), D2 = at(0, 0); g.quad('fr', [A[0], -hh, A[1]], [B[0], -hh, B[1]], [B[0], hh, B[1]], [A[0], hh, A[1]], [e.n[0], 0, e.n[1]], [0, 0, 1, 0, 1, 1, 0, 1]); g.quad('fr', [A[0], hh, A[1]], [B[0], hh, B[1]], [C[0], hh, C[1]], [D2[0], hh, D2[1]], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1]); g.quad('fr', [D2[0], -hh, D2[1]], [C[0], -hh, C[1]], [B[0], -hh, B[1]], [A[0], -hh, A[1]], [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1]); } return g; }
export function balGeo(o, fl) { const g = new Geo(), t = T[o], xs = t.p.map(p => p[0]), zs = t.p.map(p => p[1]), c = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2], P = t.p; for (const q of t.b) { let [x0, z0, x1, z1] = [q[0] - c[0], q[1] - c[1], q[2] - c[0], q[3] - c[1]]; if (fl) [x0, x1] = [-x1, -x0]; if (t.rl) { g.box('fr', x0, -.2, z0, x1, .05, z1, hex(0xd9d0c2)); continue; } const near = (x, z) => { const X = (fl ? -x : x) + c[0], Z = z + c[1]; return inP(P, X, Z); }; g.box('fr', x0, -.2, z0, x1, .06, z1, WHI); const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; for (const [a, d, e, f, x, z] of [[x0, z0, x1, z0, mx, z0 - .5], [x1, z0, x1, z1, x1 + .5, mz], [x1, z1, x0, z1, mx, z1 + .5], [x0, z1, x0, z0, x0 - .5, mz]]) { if (near(x, z)) continue; g.wallP('gls', a, d, e, f, .06, 1.12, -1, W1); const L = Math.hypot(e - a, f - d); g.boxP('fr', (a + e) / 2, (d + f) / 2, L + .06, .07, Math.atan2(f - d, e - a), 1.12, 1.18, CHA); } } for (const q of t.rl || []) { let [a, d, e, f] = [q[0] - c[0], q[1] - c[1], q[2] - c[0], q[3] - c[1]]; if (fl) { a = -a; e = -e; } g.wallP('gls', a, d, e, f, .05, 1.08, -1, W1); g.boxP('fr', (a + e) / 2, (d + f) / 2, Math.hypot(e - a, f - d) + .06, .06, Math.atan2(f - d, e - a), 1.08, 1.13, CHA); } return g; }

// 311–312동을 잇는 굽은 다리의 중심선
export function cloudPath() { const p0 = [byB[311].bb[2] - 9, byB[311].bb[3] - 7], p2 = [byB[312].bb[0] + 9, byB[312].bb[1] + 7], p1 = [p2[0] + 3, p0[1] - 3], n = 14, Q = []; for (let i = 0; i <= n; i++) { const t = i / n; Q.push([0, 1].map(k => (1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * p1[k] + t * t * p2[k])); } return Q; }
export const DECK15 = () => [byB[119].bb[2] - 2, -65, byB[219].bb[0] + 2, -57.5];
// 하늘다리 두 곳(안을 걸을 때는 숨긴다)
export function skyways() { const g = new Geo(), w = WHI;
  { // 119–219동 스카이브리지(15층)
    const y = Y(15), a = byB[119].bb[2] - 2, b = byB[219].bb[0] + 2, z0 = -65, z1 = -57.5; g.box('fr', a, y - .9, z0, b, y - .1, z1, w); g.box('fr', a, y + FH, z0, b, y + FH + .7, z1, w); g.box('gd', a, y + FH + .7, z0 + .6, b, y + FH + .76, z1 - .6, W1, 0); for (const z of [z0 + .15, z1 - .15]) { g.box('gls', a, y - .1, z - .02, b, y + FH, z + .02, W1); for (let x = a; x <= b; x += 1.5) g.box('fr', x - .06, y - .1, z - .12, x + .06, y + FH, z + .12, w); } }
  { // 311–312동 클라우드 리버(14층)와 옥상정원: 두 동의 옥상을 잇는 굽은 다리
    const y = Y(14), Q = cloudPath(), n = Q.length - 1; for (let i = 0; i < n; i++) { const a = Q[i], b = Q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2; g.boxP('fr', cx, cz, L + .5, 8.4, an, y - .8, y, w); g.boxP('fr', cx, cz, L + .5, 8.4, an, y + FH, y + FH + .6, w); g.boxP('gd', cx, cz, L + .3, 6.8, an, y + FH + .6, y + FH + .68, W1); for (const s of [-1, 1]) { const ox = -Math.sin(an) * 4 * s, oz = Math.cos(an) * 4 * s; g.boxP('gls', cx + ox, cz + oz, L + .3, .05, an, y, y + FH, W1); g.boxP('fr', cx + ox, cz + oz, .16, .2, an, y, y + FH, w); } } }
  return g; }
// 다리·저층 시설·상가·학교
export function extras() {
  const g = new Geo(), w = WHI, deck = (x0, z0, x1, z1, y, h, col) => { g.box('fr', x0, y - .6, z0, x1, y, z1, col || w); g.box('gd', x0 + .3, y, z0 + .3, x1 - .3, y + .05, z1 - .3, W1, 0); };
  lanterns(g);
  // 옥상정원: 113·311·312·119·219
  for (const [b, f] of [[113, 13], [311, 15], [312, 15], [119, 16], [219, 16]]) for (const r of byB[b].parts) if (r.hi + 1 === f || (r.hi === 14 && f === 15)) { const y = Y(r.hi + 1); cap(g, 'gd', outline(r).map(p => { const c = [r.x, r.z]; return [c[0] + (p[0] - c[0]) * .9, c[1] + (p[1] - c[1]) * .9]; }), y + .08, W1); for (let k = 0; k < 10; k++) { const x = r.x + (h01(r.id, k) - .5) * 9, z = r.z + (h01(k, r.id) - .5) * 9; if (inP(outline(r), x, z)) blob(g, x, y + 1 + h01(k, 2) * .6, z, .9, hex(0x86a24e), k); } }
  const I = (X, Z) => [X / 2 - 480, (Z - 50) / 2 - 150]; // 배치도 화소 → 단지 좌표
  const vol = (X0, Z0, X1, Z1, n, o = {}) => { const [x0, z0] = I(X0, Z0), [x1, z1] = I(X1, Z1), h = n * (o.h || 3.9); g.box(o.m || 'lo', x0, 0, z0, x1, h, z1, hex(o.c || 0xe9e6de)); g.box('fr', x0 - .15, h, z0 - .15, x1 + .15, h + .5, z1 + .15, hex(o.t || 0xd8d4ca)); if (o.g) g.box('gd', x0 + 2, h + .5, z0 + 2, x1 - 2, h + .6, z1 - 2, W1, 0); };
  vol(669, 556, 745, 600, 3, { g: 1 }); vol(1150, 556, 1256, 600, 3, { g: 1 }); vol(1851, 558, 1934, 600, 2, { g: 1 }); // 어린이집 1·2·3
  vol(1318, 675, 1592, 722, 5, { g: 1, c: 0xd9d4ca }); vol(1318, 768, 1592, 816, 5, { g: 1, c: 0xd9d4ca }); vol(1318, 731, 1420, 757, 3, { g: 1 }); vol(1480, 731, 1592, 757, 3, { g: 1 }); vol(1617, 668, 1666, 822, 6, { c: 0xcfd3d4 }); // 주구중심 A-9BL, 공공청사
  vol(1148, 801, 1246, 822, 3, { c: 0xd9d4ca, g: 1 }); vol(893, 668, 932, 772, 5, { c: 0xd9d4ca, g: 1 }); // 주구중심 A-8·A-6BL
  const slab = (X, Z, W, D2, a, n, c) => { const [x, z] = I(X, Z); g.boxP('lo', x, z, W / 2, D2 / 2, a, 0, n * 3.6, hex(c || 0xdcd8d0)); g.boxP('fr', x, z, W / 2 + .4, D2 / 2 + .4, a, n * 3.6, n * 3.6 + .6, hex(0xbdb9b0)); };
  slab(600, 662, 170, 34, -.18, 5); slab(515, 700, 34, 76, -.42, 5); slab(780, 648, 60, 34, 0, 4); slab(655, 835, 92, 46, -.5, 4); slab(735, 765, 90, 34, -.5, 5); slab(800, 800, 30, 150, -.5, 5); // 신설 초·중학교
  vol(1735, 640, 1795, 720, 4, { h: 3.6 }); vol(1805, 640, 1900, 668, 4, { h: 3.6 }); vol(1870, 668, 1900, 735, 4, { h: 3.6 }); vol(1740, 728, 1790, 790, 3, { h: 3.6 }); vol(1935, 640, 1998, 720, 4, { h: 3.6 }); vol(2005, 640, 2100, 668, 4, { h: 3.6 }); vol(2070, 668, 2100, 735, 4, { h: 3.6 }); vol(1937, 728, 1985, 790, 3, { h: 3.6 }); // 반포초·반포중
  // 정원 속 유리 건물(배치도에 흰 지붕으로 그려진 자리). 지붕은 떠 있는 흰 판
  const pav = (X, Z, W, D2, a = 0) => { const [x, z] = I(X, Z), w2 = W / 2, d2 = D2 / 2; g.boxP('gls', x, z, w2 * .8, d2 * .75, a, .1, 4, W1); g.boxP('fr', x, z, w2, d2, a, 4, 4.45, w); g.boxP('fr', x, z, w2 * .85, d2 * .8, a, 0, .14, IVO); for (const s of [-1, 1]) for (const t of [-1, 1]) { const q = [s * w2 * .4, t * d2 * .37]; g.boxP('fr', x + q[0] * Math.cos(a) - q[1] * Math.sin(a), z + q[0] * Math.sin(a) + q[1] * Math.cos(a), .25, .25, a, 0, 4, CHA); } };
  pav(497, 315, 78, 40); { const [x, z] = I(478, 322); g.cyl('fr', x, z, 9, 4.4, 5.6, w, 30); }
  for (const [X, Z] of [[655, 315], [1265, 315]]) for (const a of [0, 2.1, 4.2]) { const c = [X + Math.cos(a) * 20, Z + Math.sin(a) * 14]; pav(c[0], c[1], 46, 15, a); }
  pav(520, 425, 60, 14); pav(1415, 320, 70, 26); { const [x, z] = I(1413, 348); g.cyl('fr', x, z, 5.5, 0, 4.4, w, 26); } pav(1575, 290, 24, 24); pav(1955, 250, 40, 60); pav(1860, 205, 30, 12); pav(1980, 500, 20, 20, .4);
  return g;
}
export function bridge(g) { // 동작대교: 아치 형태의 강교(간략)
  const A = [-262, -560], B = [-26, -1160], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]), n = 12, y = 13, U = [Math.cos(a), Math.sin(a)], N = [-U[1], U[0]], at = (t, o = 0) => [A[0] + (B[0] - A[0]) * t + N[0] * o, A[1] + (B[1] - A[1]) * t + N[1] * o], BL = hex(0x7fa3c4), CO = hex(0xc9c8c2);
  const box = (t0, t1, o, w, y0, y1, col, k = 'fr') => { const p = at((t0 + t1) / 2, o); g.boxP(k, p[0], p[1], (t1 - t0) * L, w, a, y0, y1, col); };
  box(-.28, 1.5, 0, 38, y - 1.6, y, CO); box(-.28, 1.5, 0, 9, y, y + .5, hex(0x8a8d90)); for (const o of [-19, 19]) box(-.28, 1.5, o, .3, y, y + 1.1, BL); for (let i = 0; i < 20; i++) { const t = -.24 + i * .085, p = at(t); for (const o of [-13, 13]) { const q = at(t, o); g.boxP('st', q[0], q[1], 3, 5, a, -8, y - 1.6, CO); } void p; }
  for (const o of [-19.5, 19.5]) for (let i = 1; i < 9; i++) { const t0 = i * .1 - .02, m = 8; for (let k = 0; k < m; k++) { const f = x => y + 9 * 4 * x * (1 - x), p = at(t0 + .1 * k / m, o), q = at(t0 + .1 * (k + 1) / m, o); beam(g, 'fr', [p[0], f(k / m), p[1]], [q[0], f((k + 1) / m), q[1]], .9, .9, BL); if (k) g.boxP('fr', p[0], p[1], .3, .3, a, y, f(k / m), BL); } }
  return g;
}
export { S as DATA, T as TYPES, hex };
