// 동·호 배치: 층마다 놓인 세대를 세로 라인으로 묶어 호수를 매긴다.
// 도면에는 호수 번호가 없어, 평면 왼쪽 위에서 시작해 시계방향으로 1호·2호…를 붙였다.
import { OPS, rectOf } from './build.js';
export const COL = { '31A': 0x96d8c9, '31B': 0x63bdaa, '36A': 0xc4e08a, '36B': 0xa3c964, '49A': 0xbfd9f6, '49B': 0x9fc6ef, '59A': 0x7fa6e6, '59B': 0x8f8fdc, '59C': 0xb3a9e6, '74A': 0xfbcf83, '84A': 0xf39a68 };
export const css = t => '#' + COL[t].toString(16).padStart(6, '0');
export const isPart = () => false, base = t => t.slice(0, 3);
export class Plan {
  constructor(P, F, U) { this.P = P; this.F = F; this.U = U; this.c = {}; }
  rects(b, f, i, g = 10.5) { const [t, op, X, Y] = this.P[this.F[b][f]].units[i], u = this.U[t], m = OPS[op](u.w, u.h), M = [m[0], m[1], m[2], m[3], m[4] + X, m[5] + Y]; return u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r).map(r => { const q = rectOf(M, r); return [q[0] - g, q[1] - g, q[2] + 2 * g, q[3] + 2 * g]; }); }
  box(b, f, i) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of this.rects(b, f, i, 0)) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); } return [x0, y0, x1, y1]; }
  of(b) { // {n: 라인 수, fl: {층: [{i, t, line, ho, part, pair}]}}
    if (this.c[b]) return this.c[b]; const F = this.F[b], fs = Object.keys(F).map(Number).sort((a, c) => a - c), C = {}; for (const f of fs) C[f] = this.P[F[f]].units.map((u, i) => { const q = this.box(b, f, i); return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]; });
    const cnt = {}; for (const f of fs) if (f > 1 || fs.length < 3) cnt[C[f].length] = (cnt[C[f].length] || 0) + 1; const n = Math.max(0, ...Object.keys(cnt).map(Number)), ref = fs.find(f => C[f].length === n && f > 1) ?? fs.find(f => C[f].length === n);
    let O = []; if (n) { const p = this.P[F[ref]], cx = (p.bb[0] + p.bb[2]) / 2, cy = (p.bb[1] + p.bb[3]) / 2, a = c => (Math.atan2(c[1] - cy, c[0] - cx) * 180 / Math.PI + 520) % 360; O = C[ref].slice().sort((p, q) => a(p) - a(q)); }
    const fl = {}; for (const f of fs) { const us = this.P[F[f]].units, E = []; C[f].forEach((c, i) => O.forEach((o, l) => E.push([Math.hypot(c[0] - o[0], c[1] - o[1]), i, l]))); E.sort((p, q) => p[0] - q[0]); const L = {}, used = new Set(); for (const [, i, l] of E) if (!(i in L) && !used.has(l)) { L[i] = l; used.add(l); } fl[f] = us.map((u, i) => ({ i, f, t: u[0], line: L[i], ho: f * 100 + L[i] + 1, part: isPart(u[0]) })).filter(c => c.line !== undefined).sort((p, q) => p.line - q.line); }
    return this.c[b] = { n, fl, fs };
  }
}
