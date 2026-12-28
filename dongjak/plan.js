// 동·호 배치: 팸플릿 동호배치도의 호수와 평형을 층 평면에 잇는다.
import { OPS, rectOf } from './build.js';
export const COL = { '59A': 0x4fb3e8, '59B': 0xf29bbf };
export const css = t => '#' + COL[t].toString(16).padStart(6, '0');
export const isPart = () => false, base = t => t.slice(0, 3);
export class Plan {
  constructor(P, F, U) { this.P = P; this.F = F; this.U = U; this.c = {}; }
  rects(b, f, i, g = 10.5) { const [t, op, X, Y] = this.P[this.F[b][f]].units[i], u = this.U[t], m = OPS[op](u.w, u.h), M = [m[0], m[1], m[2], m[3], m[4] + X, m[5] + Y]; return u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r).map(r => { const q = rectOf(M, r); return [q[0] - g, q[1] - g, q[2] + 2 * g, q[3] + 2 * g]; }); }
  box(b, f, i) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of this.rects(b, f, i, 0)) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); } return [x0, y0, x1, y1]; }
  of(b) { // 동호배치도의 실제 호수(1~4호)를 쓴다. 세대가 아닌 칸(설비층·커뮤니티)은 뺀다
    if (this.c[b]) return this.c[b]; const F = this.F[b] || {}, fs = Object.keys(F).map(Number).sort((a, c) => a - c), fl = {}; for (const f of fs) { const p = this.P[F[f]]; fl[f] = p.units.map((u, i) => ({ i, f, t: u[0], line: p.no[i] - 1, ho: f * 100 + p.no[i] })).filter(c => COL[c.t]).sort((p, q) => p.line - q.line); } return this.c[b] = { n: 4, fl, fs };
  }
}
