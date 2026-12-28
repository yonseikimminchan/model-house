// 동·호 배치: 층마다 놓인 세대를 세로 라인으로 묶어 호수를 매긴다.
// 도면에는 호수 번호가 없어, 평면 왼쪽 위에서 시작해 시계방향으로 1호·2호…를 붙였다.
import { OPS, rectOf } from './build.js';
export const COL = { '49A': 0x96d8c9, '49B': 0x63bdaa, '49C': 0x45a594, '59A': 0xbfd9f6, '59B': 0x9fc6ef, '59C': 0x7fb0e6, '59D': 0x86a0de, '59E': 0xb3a9e6, '59F': 0x6f98d6, '59G': 0xa8bdea, '84A': 0xfbd793, '84B': 0xf7c065, '84C': 0xeeb04a, '84D': 0xf6a878, '84E': 0xee8c5c, '84F': 0xe67a5e, '84G': 0xdf6f6a };
export const css = t => '#' + COL[t].toString(16).padStart(6, '0');
const PART = { '59E2': '59E', '84Ea': '84E', '84Fa': '84F', '84Ga': '84G' }; // 복층 위층, 212동 1층 별채: 한 세대의 나머지 부분
export const isPart = t => !!PART[t], base = t => t.slice(0, 3);
export class Plan {
  constructor(P, F, U) { this.P = P; this.F = F; this.U = U; this.c = {}; }
  rects(b, f, i, g = 10.5) { const [t, op, X, Y] = this.P[this.F[b][f]].units[i], u = this.U[t], m = OPS[op](u.w, u.h), M = [m[0], m[1], m[2], m[3], m[4] + X, m[5] + Y]; return u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r).map(r => { const q = rectOf(M, r); return [q[0] - g, q[1] - g, q[2] + 2 * g, q[3] + 2 * g]; }); }
  box(b, f, i) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of this.rects(b, f, i, 0)) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); } return [x0, y0, x1, y1]; }
  of(b) { // {n: 라인 수, fl: {층: [{i, t, line, ho, part, pair}]}}
    if (this.c[b]) return this.c[b]; const F = this.F[b], fs = Object.keys(F).map(Number).sort((a, c) => a - c), C = {}; for (const f of fs) C[f] = this.P[F[f]].units.map((u, i) => { const q = this.box(b, f, i); return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]; });
    const cnt = {}; for (const f of fs) if (f > 1 || fs.length < 3) cnt[C[f].length] = (cnt[C[f].length] || 0) + 1; const n = Math.max(0, ...Object.keys(cnt).map(Number)), ref = fs.find(f => C[f].length === n && f > 1) ?? fs.find(f => C[f].length === n);
    let O = []; if (n) { const p = this.P[F[ref]], cx = (p.bb[0] + p.bb[2]) / 2, cy = (p.bb[1] + p.bb[3]) / 2, a = c => (Math.atan2(c[1] - cy, c[0] - cx) * 180 / Math.PI + 520) % 360; O = C[ref].slice().sort((p, q) => a(p) - a(q)); }
    const fl = {}; for (const f of fs) { const us = this.P[F[f]].units, E = []; C[f].forEach((c, i) => O.forEach((o, l) => E.push([Math.hypot(c[0] - o[0], c[1] - o[1]), i, l]))); E.sort((p, q) => p[0] - q[0]); const L = {}, used = new Set(); for (const [, i, l] of E) if (!(i in L) && !used.has(l)) { L[i] = l; used.add(l); } fl[f] = us.map((u, i) => ({ i, f, t: u[0], line: L[i], ho: f * 100 + L[i] + 1, part: isPart(u[0]) })).filter(c => c.line !== undefined).sort((p, q) => p.line - q.line); }
    for (const f of fs) for (const c of fl[f]) if (c.t === '59E2') { const d = (fl[f - 1] || []).find(d => d.t === '59E' && d.line === c.line); if (d) { d.pair = c; c.low = d; c.ho = d.ho; } }
    if (b === '212') { const H = { '84E': 201, '84F': 301, '84G': 401 }; this.P[F[1]].units.forEach((u, i) => fl[1][i] = { i, f: 1, t: u[0], line: i, ho: H[base(u[0])], part: true }); for (const f of [2, 3, 4]) fl[f][0].wide = 1; return this.c[b] = { n: 3, fl, fs }; }
    return this.c[b] = { n, fl, fs };
  }
}
