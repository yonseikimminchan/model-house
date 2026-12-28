import { doorway } from './lift.js';
// 도면 데이터(cm) → 3D 형상. 재질별로 하나의 메시로 묶어 그린다.
export let H = 2.4;            // 천장고(m)
const CM = 0.01;

// ── 2D 배치 변환: 세대 평면을 뒤집거나 돌려 동 안에 놓는다 ──
export const OPS = {
  I: (w, h) => [1, 0, 0, 1, 0, 0], FX: (w, h) => [-1, 0, 0, 1, w, 0], FY: (w, h) => [1, 0, 0, -1, 0, h],
  R: (w, h) => [-1, 0, 0, -1, w, h], C: (w, h) => [0, 1, -1, 0, h, 0], A: (w, h) => [0, -1, 1, 0, 0, w],
  T: (w, h) => [0, 1, 1, 0, 0, 0], N: (w, h) => [0, -1, -1, 0, h, w]
};
// [a,b,c,d,e,f] : X=a*x+c*z+e, Z=b*x+d*z+f
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const apply = (m, x, z) => [m[0] * x + m[2] * z + m[4], m[1] * x + m[3] * z + m[5]];
export const rectOf = (m, r) => { const a = apply(m, r[0], r[1]), b = apply(m, r[0] + r[2], r[1] + r[3]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]; };

const hex = h => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(h >> 16), f(h >> 8 & 255), f(h & 255)]; };
const W1 = [1, 1, 1];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[rnd() * a.length | 0];
const FAB = { sofa: [0x8d948f, 0xb9ab95, 0x6f7f86, 0xa88f78, 0x7d8a78], duvet: [0xdfe3df, 0xc9d3d6, 0xe3d8c8, 0xb9c4b4, 0xd8c4b6], chair: [0x55605f, 0xb08c62, 0x8b8f8c, 0xc7b89c] };

class Batch {
  constructor(cut) { this.g = {}; this.m = [1, 0, 0, 1, 0, 0]; this.st = []; this.cut = cut; this.doors = []; this.noclip = 0; this.oy = 0; }
  push(n) { this.st.push(this.m); this.m = mul(this.m, n); }
  pop() { this.m = this.st.pop(); }
  buf(k) { return this.g[k] || (this.g[k] = { p: [], n: [], u: [], c: [], i: [] }); }
  poly(k, pts, nor, uv, col) { // 볼록 다각형 하나
    const b = this.buf(k), m = this.m, s = b.p.length / 3, flip = m[0] * m[3] - m[1] * m[2] < 0;
    for (let j = 0; j < pts.length; j++) {
      const [x, y, z] = pts[j], nn = nor.length === 3 && typeof nor[0] === 'number' ? nor : nor[j], c = col || W1;
      b.p.push(m[0] * x + m[2] * z + m[4], y + this.oy, m[1] * x + m[3] * z + m[5]);
      b.n.push(m[0] * nn[0] + m[2] * nn[2], nn[1], m[1] * nn[0] + m[3] * nn[2]);
      if (k === 'fac' && Math.abs(nn[1]) < .5) { const e = b.p.length; b.u.push(Math.abs(b.n[e - 3]) > .5 ? b.p[e - 1] : b.p[e - 3], y); } else b.u.push(uv[j][0], uv[j][1]); // 외벽 무늬는 건물 좌표로 이어 붙인다
      b.c.push(c[0], c[1], c[2]);
    }
    for (let j = 2; j < pts.length; j++) flip ? b.i.push(s, s + j, s + j - 1) : b.i.push(s, s + j - 1, s + j);
  }
  clip(y0, y1) { if (this.noclip) return y1; return y0 >= this.cut ? null : Math.min(y1, this.cut); }
  box(k, x0, y0, z0, x1, y1, z1, col, top) {
    y1 = this.clip(y0, y1); if (y1 === null || y1 <= y0) return;
    const T = top || k;
    this.poly(T, [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0], [[x0, z0], [x0, z1], [x1, z1], [x1, z0]], top ? W1 : col);
    this.poly(k, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col);
    this.poly(k, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[x1, y0], [x0, y0], [x0, y1], [x1, y1]], col);
    this.poly(k, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[z1, y0], [z0, y0], [z0, y1], [z1, y1]], col);
    this.poly(k, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], col);
    if (y0 > .03 || y0 < -.1) this.poly(k, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], col);
  }
  soft(k, x0, y0, z0, x1, y1, z1, r, col) { // 모서리를 굴린 상자
    y1 = this.clip(y0, y1); if (y1 === null || y1 <= y0) return;
    r = Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01);
    const X = [x0, x1], Y = [y0, y1], Z = [z0, z1], S = [-1, 1];
    const v = (i, j, l, ax) => [ax === 0 ? X[i] : X[i] - S[i] * r, ax === 1 ? Y[j] : Y[j] - S[j] * r, ax === 2 ? Z[l] : Z[l] - S[l] * r];
    const N = (i, j, l, ax) => [ax === 0 ? S[i] : 0, ax === 1 ? S[j] : 0, ax === 2 ? S[l] : 0];
    const q = L => { // 바깥을 향하도록 감기 방향을 맞춘다
      const P = L.map(a => v(...a)), M = L.map(a => N(...a));
      const e = [0, 1, 2].map(t => P[1][t] - P[0][t]), f = [0, 1, 2].map(t => P[2][t] - P[0][t]);
      const c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const s = M.reduce((a, n) => a + n[0] * c[0] + n[1] * c[1] + n[2] * c[2], 0);
      if (s < 0) { P.reverse(); M.reverse(); }
      this.poly(k, P, M, P.map(p => Math.abs(M[0][1]) > .5 ? [p[0], p[2]] : [p[0] + p[2], p[1]]), col);
    };
    for (const s of [0, 1]) {
      q([[s, 0, 0, 0], [s, 0, 1, 0], [s, 1, 1, 0], [s, 1, 0, 0]]);
      q([[0, s, 0, 1], [1, s, 0, 1], [1, s, 1, 1], [0, s, 1, 1]]);
      q([[0, 0, s, 2], [1, 0, s, 2], [1, 1, s, 2], [0, 1, s, 2]]);
      for (const t of [0, 1]) {
        q([[s, t, 0, 0], [s, t, 1, 0], [s, t, 1, 1], [s, t, 0, 1]]);
        q([[s, 0, t, 0], [s, 1, t, 0], [s, 1, t, 2], [s, 0, t, 2]]);
        q([[0, s, t, 1], [1, s, t, 1], [1, s, t, 2], [0, s, t, 2]]);
        for (const u of [0, 1]) q([[s, t, u, 0], [s, t, u, 1], [s, t, u, 2]]);
      }
    }
  }
  cyl(k, cx, cz, r, y0, y1, col, n = 16, r2 = r, sx = 1, sz = 1) {
    y1 = this.clip(y0, y1); if (y1 === null || y1 <= y0) return;
    const A = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; A.push([Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i < n; i++) {
      const [a, b] = A[i], [c, d] = A[i + 1];
      this.poly(k, [[cx + c * r * sx, y0, cz + d * r * sz], [cx + a * r * sx, y0, cz + b * r * sz], [cx + a * r2 * sx, y1, cz + b * r2 * sz], [cx + c * r2 * sx, y1, cz + d * r2 * sz]],
        [[c, 0, d], [a, 0, b], [a, 0, b], [c, 0, d]], [[i / n + 1 / n, y0], [i / n, y0], [i / n, y1], [i / n + 1 / n, y1]], col);
    }
    if (r2 > 0) this.poly(k, A.slice(0, n).reverse().map(([a, b]) => [cx + a * r2 * sx, y1, cz + b * r2 * sz]), [0, 1, 0], A.slice(0, n).reverse().map(([a, b]) => [cx + a * r2, cz + b * r2]), col);
  }
  blob(k, x, y, z, r, col, sy = 1) { // 잎덩어리
    if (!this.noclip && y - r * sy > this.cut) return;
    const n = 9, m = 6, P = [], j = [], K = n + 1, ru = Math.max(1, Math.round(r * 9)) / n, rv = r * 5 / m;
    for (let a = 0; a <= m; a++) for (let b = 0; b <= n; b++) {
      const t = a / m * Math.PI, p = (b % n) / n * Math.PI * 2 + a * .5; if (b < n) j[b + a * K] = .84 + rnd() * .3;
      const q = j[(b % n) + a * K], s = Math.sin(t);
      P.push([[x + s * Math.cos(p) * r * q, Math.max(y + Math.cos(t) * r * sy * q, .02), z + s * Math.sin(p) * r * q], [s * Math.cos(p), Math.cos(t), s * Math.sin(p)]]);
    }
    for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) {
      const i = a * (n + 1) + b, L = [P[i], P[i + 1], P[i + n + 2], P[i + n + 1]], sh = .72 + .5 * (1 - a / m) * (.88 + rnd() * .24);
      this.poly(k, L.map(q => q[0]), L.map(q => q[1]), [[b * ru, a * rv], [(b + 1) * ru, a * rv], [(b + 1) * ru, (a + 1) * rv], [b * ru, (a + 1) * rv]], col.map(c => c * sh));
    }
  }
}

// ── 가구: 지역 좌표(가로 x, 세로 z, 등쪽 -z) ──
const OAK = hex(0xc9a47a), WAL = hex(0x7a5a43), WHT = hex(0xf3f1ec), GRY = hex(0x9b9f9f), DRK = hex(0x2c2f31), STL = hex(0xc4c8ca), CON = hex(0xb9b8b2), STO = hex(0xe6e3dc);
const GRN = [0x7f9a4a, 0x93a94e, 0x6b8a48, 0xa3b556, 0x5f7f45].map(hex);
function plant(b, x, y, z, s) { b.cyl('matte', x, z, .1 * s, y, y + .18 * s, WHT, 12, .12 * s); for (let i = 0; i < 3; i++) b.blob('leaf', x + (rnd() - .5) * .14 * s, y + (.3 + i * .08) * s, z + (rnd() - .5) * .14 * s, .12 * s, pick(GRN)); }
function chair(b, x, z, a, col, out) { // a: 등받이가 향하는 각도
  b.push([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, z]);
  const k = out ? 'matte' : 'cloth';
  b.soft(k, -.21, .42, -.2, .21, .49, .21, .025, col); b.soft(k, -.2, .52, -.23, .2, .84, -.18, .02, col);
  for (const [i, j] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) b.box('oak', i - .015, 0, j - .015, i + .015, j < 0 ? .56 : .42, j + .015, out ? DRK : OAK);
  b.pop();
}
function books(b, x, y, z, n) { for (let i = 0; i < n; i++) { const h = .16 + rnd() * .08; b.box('matte', x + i * .035, y, z, x + i * .035 + .028, y + h, z + .14, hex(pick([0xc9a27a, 0x6f8590, 0xe6ded0, 0x8a9b78, 0xb6694c, 0x3f4a50]))); } }
const F = {
  gym(b, w, d) { b.soft('gloss', -.36, .08, -d / 2, .36, .2, d / 2, .03, DRK); b.box('matte', -.28, .2, -d / 2 + .3, .28, .215, d / 2 - .05, hex(0x3a3d3f)); for (const s of [-1, 1]) b.box('metal', s * .33 - .025, .2, -d / 2 + .12, s * .33 + .025, 1.25, -d / 2 + .18, STL); b.box('gloss', -.36, 1.15, -d / 2 + .1, .36, 1.42, -d / 2 + .16, DRK); },
  mat(b, w, d) { b.soft('cloth', -w / 2, .004, -d / 2, w / 2, .02, d / 2, .006, hex(pick([0x7fa08c, 0x8c9db3, 0xc49a86, 0xa7a068]))); },
  bike(b, w, d) { const c = hex(pick([0xb2563c, 0x3f5f76, 0xe0ddd4, 0x4f7a5a, 0x2f3336])); for (const z of [-.5, .5]) { b.push([0, 1, 1, 0, 0, z]); b.box('matte', -.3, .02, -.012, .3, .62, .012, DRK); b.pop(); } b.box('metal', -.02, .34, -.5, .02, .4, .5, c); b.box('metal', -.02, .4, .02, .02, .9, .06, c); b.soft('matte', -.06, .88, -.08, .06, .94, .16, .02, DRK); b.box('metal', -.25, .98, -.46, .25, 1.01, -.42, STL); b.box('metal', -.012, .4, -.46, .012, .98, -.42, c); },
  kids(b, w, d) { const c = [0xf0b357, 0x7fb2cf, 0xe58d72, 0x9cbf6b].map(hex); b.cyl('cloth', 0, 0, w * .42, 0, .12, pick(c), 24); b.soft('cloth', -.45, .12, -.35, 0, .5, .1, .06, pick(c)); b.cyl('cloth', .28, .2, .2, .12, .42, pick(c), 18); },
  bed(b, w, d) {
    const c = hex(pick(FAB.duvet)), big = w > 1.3;
    b.box('oak', -w / 2, .06, -d / 2, w / 2, .26, d / 2, big ? WAL : OAK); b.soft('cloth', -w / 2 + .02, .24, -d / 2 + .06, w / 2 - .02, .48, d / 2 - .02, .05, WHT);
    b.soft('cloth', -w / 2 - .01, .3, -d / 2 + d * .32, w / 2 + .01, .535, d / 2 + .01, .06, c); b.soft('cloth', -w / 2, .5, -d / 2 + d * .3, w / 2, .56, -d / 2 + d * .42, .025, WHT);
    const n = big ? 2 : 1; for (let i = 0; i < n; i++) { const x = big ? (i - .5) * w * .48 : 0; b.soft('cloth', x - .3, .47, -d / 2 + .1, x + .3, .61, -d / 2 + .46, .06, WHT); }
    b.soft('cloth', -w / 2, .1, -d / 2 - .01, w / 2, .98, -d / 2 + .06, .025, big ? hex(0x8b8577) : c);
  },
  ns(b, w, d) { b.soft('oak', -w / 2, .1, -d / 2, w / 2, .45, d / 2, .015, OAK); b.cyl('metal', 0, 0, .05, .45, .47, DRK, 12); b.cyl('metal', 0, 0, .01, .47, .6, DRK, 6); b.cyl('lamp', 0, 0, .1, .58, .76, hex(0xffe2b0), 14, .07); },
  desk(b, w, d) {
    b.box('oak', -w / 2, .7, -d / 2, w / 2, .735, d / 2, OAK); for (const x of [-w / 2 + .02, w / 2 - .05]) b.box('matte', x, 0, -d / 2 + .03, x + .03, .7, d / 2 - .04, WHT);
    const x = Math.min(.1, w / 2 - .4); b.box('gloss', x - .3, .84, -d / 2 + .1, x + .3, 1.2, -d / 2 + .13, DRK); b.box('metal', x - .03, .735, -d / 2 + .08, x + .03, .88, -d / 2 + .11, STL); b.box('matte', x - .2, .735, -d / 2 + .3, x + .2, .75, -d / 2 + .42, GRY);
    if (w > 1.2) books(b, -w / 2 + .08, .735, -d / 2 + .05, 6);
    if (w > 2.4) b.soft('oak', -w / 2 + .04, 0, -d / 2 + .02, -w / 2 + .5, .68, d / 2 - .05, .01, WHT);
  },
  chair(b, w, d) { chair(b, 0, 0, Math.PI, hex(pick(FAB.chair))); },
  sofa(b, w, d) {
    const c = hex(pick(FAB.sofa)), n = Math.max(1, Math.round(w / .72)), a = w > .9 ? .14 : 0;
    b.soft('cloth', -w / 2, .1, -d / 2, w / 2, .34, d / 2, .04, c); b.soft('cloth', -w / 2, .12, -d / 2, w / 2, .78, -d / 2 + .2, .06, c);
    if (a) for (const s of [-1, 1]) b.soft('cloth', s < 0 ? -w / 2 : w / 2 - a, .12, -d / 2, s < 0 ? -w / 2 + a : w / 2, .58, d / 2, .05, c);
    const W = (w - 2 * a) / n; for (let i = 0; i < n; i++) { const x = -w / 2 + a + i * W; b.soft('cloth', x + .01, .33, -d / 2 + .17, x + W - .01, .47, d / 2 - .01, .05, c.map(v => v * 1.08)); b.soft('cloth', x + .02, .46, -d / 2 + .14, x + W - .02, .8, -d / 2 + .32, .06, c.map(v => v * 1.05)); }
    if (n > 1) b.soft('cloth', -w / 2 + a + .06, .47, -d / 2 + .28, -w / 2 + a + .46, .8, -d / 2 + .4, .06, hex(pick([0xd98f45, 0xdfd6c4, 0x8ea06a, 0x5d7480])));
  },
  lounge(b, w, d) { const c = hex(pick([0xc79a63, 0x8f9b86, 0x6c7b82, 0xb7a58c])); b.push([.97, .24, -.24, .97, 0, 0]); w = d = .66; b.soft('cloth', -w / 2, .16, -d / 2, w / 2, .42, d / 2, .05, c); b.soft('cloth', -w / 2, .3, -d / 2 - .02, w / 2, .82, -d / 2 + .16, .06, c); for (const s of [-1, 1]) b.soft('oak', s * w / 2 - .03, 0, -d / 2, s * w / 2 + .03, .56, d / 2, .02, WAL); b.pop(); },
  rug(b, w, d) { const c = hex(pick([0xd9d0c0, 0xc6cbc6, 0xcdbda6, 0xb8c0bd])); b.box('rug', -w / 2, .004, -d / 2, w / 2, .018, d / 2, c); },
  ct(b, w, d) { b.soft('oak', -w / 2, .32, -d / 2, w / 2, .37, d / 2, .015, WAL); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('matte', s * (w / 2 - .06) - .015, 0, t * (d / 2 - .06) - .015, s * (w / 2 - .06) + .015, .32, t * (d / 2 - .06) + .015, DRK); if (w * d > .4) { b.box('matte', -.12, .37, -.1, .12, .4, .08, hex(0xe8e0d0)); b.cyl('matte', w * .28, 0, .05, .37, .47, hex(0x9db0a8), 12, .035); } },
  tv(b, w, d) { const e = Math.min(d, .4); b.soft('oak', -w / 2, .1, -d / 2, w / 2, .46, -d / 2 + e, .012, w > 2.6 ? WHT : OAK); const t = Math.min(1.45, w * .75); b.box('gloss', -t / 2, .72, -d / 2 + .03, t / 2, .72 + t * .56, -d / 2 + .07, DRK); b.soft('gloss', -t * .3, .46, -d / 2 + .1, t * .3, .53, -d / 2 + .18, .01, DRK); if (w > 1.9) plant(b, w / 2 - .18, .46, -d / 2 + .2, .8); },
  lamp(b) { b.cyl('metal', 0, 0, .14, 0, .02, DRK, 16); b.cyl('metal', 0, 0, .012, .02, 1.35, DRK, 6); b.cyl('lamp', 0, 0, .18, 1.32, 1.58, hex(0xffe2b0), 16, .12); },
  dt(b, w, d, o) {
    b.soft('oak', -w / 2, .7, -d / 2, w / 2, .745, d / 2, .015, OAK); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('oak', s * (w / 2 - .07) - .025, 0, t * (d / 2 - .07) - .025, s * (w / 2 - .07) + .025, .7, t * (d / 2 - .07) + .025, OAK);
    const c = hex(pick(FAB.chair)), ew = o.startsWith('EW'), n = (parseInt(o.slice(2)) || 4) / 2, L = ew ? d : w;
    for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * L / n; if (ew) { chair(b, -w / 2 - .12, p, -Math.PI / 2, c); chair(b, w / 2 + .12, p, Math.PI / 2, c); } else { chair(b, p, -d / 2 - .12, 0, c); chair(b, p, d / 2 + .12, Math.PI, c); } }
    b.cyl('matte', 0, 0, .07, .745, .9, hex(0xdad5c8), 12, .045); for (let i = 0; i < 3; i++) b.blob('leaf', (rnd() - .5) * .12, .98 + rnd() * .06, (rnd() - .5) * .12, .08, pick(GRN));
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = -L / 2 + (i + .5) * L / n; ew ? b.cyl('ceramic', s * (w / 2 - .2), p, .11, .745, .757, WHT, 16) : b.cyl('ceramic', p, s * (d / 2 - .2), .11, .745, .757, WHT, 16); }
  },
  chairs(b, w, d) { const c = hex(pick(FAB.chair)); for (const s of [-1, 1]) { chair(b, s * w * .25, -d / 2 + .15, 0, c); chair(b, s * w * .25, d / 2 - .15, Math.PI, c); } },
  kc(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .1, d / 2 - .06, DRK); b.box('panel', -w / 2, .1, -d / 2, w / 2, .84, d / 2 - .02, WHT); b.box('stone2', -w / 2, .84, -d / 2, w / 2, .88, d / 2, STO); const n = Math.max(1, Math.round(w / .5)); for (let i = 1; i < n; i++) b.box('matte', -w / 2 + i * w / n - .003, .1, d / 2 - .021, -w / 2 + i * w / n + .003, .82, d / 2 - .017, GRY); b.box('matte', -w / 2, .8, d / 2 - .021, w / 2, .812, d / 2 - .017, GRY); },
  ki(b, w, d) { b.box('oak', -w / 2 + .03, 0, -d / 2 + .05, w / 2 - .03, .84, d / 2 - .05, OAK); b.box('stone2', -w / 2, .84, -d / 2, w / 2, .89, d / 2, STO); },
  cook(b, w, d) { b.box('gloss', -w / 2, .885, -d / 2, w / 2, .9, d / 2, DRK); for (const [x, z, r] of [[-w * .24, -d * .2, .07], [w * .24, -d * .2, .085], [-w * .24, d * .22, .085], [w * .24, d * .22, .07]]) { b.cyl('metal', x, z, r, .9, .902, GRY, 18); b.cyl('gloss', x, z, r - .012, .902, .903, DRK, 18); } b.cyl('metal', w * .24, -d * .2, .085, .905, 1.01, STL, 18); },
  sink(b, w, d) { b.box('metal', -w / 2, .885, -d / 2, w / 2, .897, d / 2, STL); b.box('sinkin', -w / 2 + .04, .896, -d / 2 + .1, w / 2 - .22, .8985, d / 2 - .04, hex(0x7f8587)); b.cyl('metal', 0, -d / 2 + .05, .014, .89, 1.16, STL, 8); b.box('metal', -.012, 1.14, -d / 2 + .05, .012, 1.16, -d / 2 + .22, STL); b.cyl('metal', 0, -d / 2 + .21, .012, 1.08, 1.15, STL, 8); },
  fridge(b, w, d) { b.soft('panel', -w / 2 + .01, .03, -d / 2, w / 2 - .01, 1.86, d / 2 - .02, .012, hex(0xdfe1df)); b.box('matte', -.004, .05, d / 2 - .021, .004, 1.84, d / 2 - .015, GRY); b.box('metal', -.05, .85, d / 2 - .02, -.03, 1.35, d / 2 + .01, STL); },
  washer(b, w, d) { if (Math.min(w, d) < .4) { b.box('panel', -w / 2, 0, -d / 2, w / 2, .95, d / 2, WHT); b.soft('matte', -.1, .95, -.06, .1, 1.15, .06, .02, hex(0x8fb2c2)); return; } b.soft('panel', -w / 2, .02, -d / 2, w / 2, .86, d / 2, .02, WHT); b.soft('panel', -w / 2, .88, -d / 2, w / 2, 1.7, d / 2, .02, WHT); for (const y of [.42, 1.28]) disc(b, 0, y, d / 2 + .004, .2, DRK, 'gloss'); },
  shoe(b, w, d) { b.box('panel', -w / 2, .18, -d / 2, w / 2, 2.2, d / 2 - .01, WHT); const n = Math.max(1, Math.round(w / .42)); for (let i = 1; i < n; i++) b.box('matte', -w / 2 + i * w / n - .003, .18, d / 2 - .011, -w / 2 + i * w / n + .003, 2.18, d / 2 - .006, GRY); },
  ward(b, w, d) { b.box('oak', -w / 2, 0, -d / 2, w / 2, 2.2, d / 2 - .01, hex(0xe2d6c4)); const n = Math.max(2, Math.round(w / .48)); for (let i = 1; i < n; i++) b.box('matte', -w / 2 + i * w / n - .004, .06, d / 2 - .011, -w / 2 + i * w / n + .004, 2.18, d / 2 - .005, WAL); },
  cl(b, w, d) {
    b.box('panel', -w / 2, 0, -d / 2, w / 2, .02, d / 2, WHT); b.box('panel', -w / 2, .02, -d / 2, w / 2, 2.1, -d / 2 + .02, WHT); b.box('panel', -w / 2, 1.98, -d / 2, w / 2, 2, d / 2, WHT); b.box('metal', -w / 2, 1.72, -.012, w / 2, 1.745, .012, STL);
    for (let x = -w / 2 + .06; x < w / 2 - .06; x += .055) if (rnd() > .18) { const L = .65 + rnd() * .4; b.box('cloth', x, 1.68 - L, -d / 2 + .04, x + .035, 1.68, d / 2 - .04, hex(pick([0xd8d2c6, 0x596a74, 0xa9b3ae, 0x3d4548, 0xc2a27f, 0x8c5f50, 0xe9e5dc, 0x7d8a6c]))); }
    b.soft('cloth', -w / 2 + .05, .04, -d / 2 + .05, Math.min(w / 2 - .05, -w / 2 + .5), .3, d / 2 - .04, .03, hex(0xc9b99d));
  },
  shelf(b, w, d) {
    for (const y of [.05, .5, .95, 1.4, 1.85]) b.box('oak', -w / 2, y, -d / 2, w / 2, y + .025, d / 2, WHT); for (const x of [-w / 2, w / 2 - .02]) b.box('oak', x, 0, -d / 2, x + .02, 1.9, d / 2, WHT);
    for (const y of [.075, .525, .975, 1.425]) for (let x = -w / 2 + .05; x < w / 2 - .25;) { const s = .14 + rnd() * .2; if (rnd() > .25) b.soft('matte', x, y, -d / 2 + .04, x + s, y + .14 + rnd() * .16, d / 2 - .06, .015, hex(pick([0xd9cbb4, 0xb99b74, 0xe9e4da, 0x9fb0ab, 0xc98b5a, 0x8b9a74]))); x += s + .04; }
  },
  toilet(b, w, d) { b.soft('ceramic', -.19, .3, -d / 2, .19, .78, -d / 2 + .2, .03, WHT); b.cyl('ceramic', 0, .06, .13, 0, .34, WHT, 18, .19, 1, 1.25); b.cyl('ceramic', 0, .06, .2, .34, .4, WHT, 22, .2, 1, 1.28); b.cyl('ceramic', 0, .06, .185, .4, .425, hex(0xe9e9e6), 22, .18, 1, 1.28); },
  basin(b, w, d) { b.soft('oak', -w / 2, .42, -d / 2, w / 2, .78, d / 2 - .02, .015, hex(0xd9c5a8)); b.soft('ceramic', -w / 2, .78, -d / 2, w / 2, .86, d / 2, .025, WHT); b.box('sinkin', -w / 2 + .06, .8605, -d / 2 + .13, w / 2 - .06, .8625, d / 2 - .06, hex(0xc9cfd0)); b.cyl('metal', 0, -d / 2 + .07, .013, .86, 1.02, STL, 8); b.box('metal', -.012, 1, -d / 2 + .07, .012, 1.02, -d / 2 + .19, STL); b.box('mirror', -w / 2, 1.12, -d / 2 + .005, w / 2, 1.95, -d / 2 + .02, hex(0xdfe8ea)); },
  tub(b, w, d) { const t = .07; b.box('ceramic', -w / 2, 0, -d / 2, w / 2, .54, -d / 2 + t, WHT); b.box('ceramic', -w / 2, 0, d / 2 - t, w / 2, .54, d / 2, WHT); b.box('ceramic', -w / 2, 0, -d / 2, -w / 2 + t, .54, d / 2, WHT); b.box('ceramic', w / 2 - t, 0, -d / 2, w / 2, .54, d / 2, WHT); b.box('ceramic', -w / 2 + t, .1, -d / 2 + t, w / 2 - t, .16, d / 2 - t, WHT); b.cyl('metal', 0, -d / 2 + .04, .012, .54, 1.95, STL, 8); b.box('metal', -.01, 1.93, -d / 2 + .04, .01, 1.95, -d / 2 + .3, STL); b.cyl('metal', 0, -d / 2 + .3, .1, 1.9, 1.92, STL, 16); },
  ac(b, w, d) { const W = Math.max(w, d), D = Math.min(w, d); if (w < d) b.push([0, 1, -1, 0, 0, 0]); b.soft('panel', -W / 2, .08, -D / 2, W / 2, .78, D / 2, .02, hex(0xe3e4e1)); disc(b, -W * .12, .43, D / 2 + .004, Math.min(.26, W * .28), hex(0x54595b), 'matte'); disc(b, -W * .12, .43, D / 2 + .006, .05, hex(0xc9cccb), 'matte'); if (w < d) b.pop(); },
  pl(b, w, d) {
    b.box('matte', -w / 2, 0, -d / 2, w / 2, .42, d / 2, hex(0xcfcac0)); b.box('soil', -w / 2 + .04, .4, -d / 2 + .04, w / 2 - .04, .425, d / 2 - .04, hex(0x5c4a3a));
    const L = Math.max(w, d), T = Math.min(w, d), n = Math.max(1, Math.round(L / .3)), k = Math.max(1, Math.round(T / .45));
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = -L / 2 + (i + .5) * L / n + (rnd() - .5) * .08, q = -T / 2 + (j + .5) * T / k, r = Math.min(.26, T * .52 / k + .03) * (.8 + rnd() * .5); w >= d ? b.blob('leaf', p, .52 + rnd() * .12, q, r, pick(GRN), 1.1) : b.blob('leaf', q, .52 + rnd() * .12, p, r, pick(GRN), 1.1); }
  },
  oset(b, w, d, o) {
    const c = hex(pick([0xefece4, 0xdedbd2, 0xc9b38f]));
    if (o === 'X') return F.cafe(b, w, d, o, 1);
    const v = o === 'V', L = v ? d : w, r = Math.min(.32, L * .17); b.cyl('matte', 0, 0, r, .66, .7, WHT, 22); b.cyl('metal', 0, 0, .025, .02, .66, DRK, 8); b.cyl('metal', 0, 0, r * .6, 0, .02, DRK, 18);
    const e = L / 2 - .24; if (v) { chair(b, 0, -e, 0, c, 1); chair(b, 0, e, Math.PI, c, 1); } else { chair(b, -e, 0, -Math.PI / 2, c, 1); chair(b, e, 0, Math.PI / 2, c, 1); }
  },
  cafe(b, w, d, o, out) { const c = hex(pick(out ? [0xefece4, 0xdedbd2] : [0xc79a63, 0x7e8c88, 0xe0d9cb])), s = Math.min(w, d); b.cyl(out ? 'matte' : 'oak', 0, 0, s * .27, .7, .735, out ? WHT : OAK, 26); b.cyl('metal', 0, 0, .03, .02, .7, DRK, 8); b.cyl('metal', 0, 0, s * .16, 0, .02, DRK, 18); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, r = s * .36; chair(b, Math.sin(a) * r, -Math.cos(a) * r, a, c, out); } },
  parasol(b, w, d) { F.cafe(b, w * .75, d * .75, 'X', 1); b.noclip++; b.cyl('metal', 0, 0, .025, .7, 2.35, STL, 8); b.cyl('cloth', 0, 0, w * .56, 2.02, 2.4, hex(0xf1ead9), 8, .03); b.noclip--; },
  bench(b, w, d) { b.soft('oak', -w / 2, .36, -d / 2, w / 2, .43, d / 2, .015, OAK); b.box('matte', -w / 2 + .06, 0, -d / 2 + .06, w / 2 - .06, .36, d / 2 - .06, hex(0xe4e0d7)); },
  stool(b, w, d) { const r = Math.min(w, d) / 2; b.cyl('cloth', 0, 0, r, .06, .38, hex(pick([0xf0c05a, 0x8fb6c9, 0xe58f63, 0xa8bf72, 0xf1ece1])), 20); },
  rt(b, w, d) { b.cyl('oak', 0, 0, .5, .4, .44, WHT, 32, .5, w, d); b.cyl('matte', 0, 0, .16, 0, .4, OAK, 16); },
  slide(b, w, d) { const c = hex(0xf0c05a), m = Math.max(w, d); if (w > d) b.push([0, 1, -1, 0, 0, 0]); for (let i = 0; i < 6; i++) b.box('matte', -.19, 0, -m / 2 + i * m / 6, .19, .9 - i * .14, -m / 2 + (i + 1) * m / 6, i === 0 ? hex(0x8fb6c9) : c); if (w > d) b.pop(); },
  block(b, w, d) { for (let i = 0; i < 7; i++) { const x = (rnd() - .5) * (w - .3), z = (rnd() - .5) * (d - .3), s = .16 + rnd() * .16; b.soft('matte', x - s / 2, 0, z - s / 2, x + s / 2, s, z + s / 2, .02, hex(pick([0xf0c05a, 0x8fb6c9, 0xe58f63, 0xa8bf72]))); } },
  tree(b, w, d) { const r = Math.min(w, d) / 2; b.cyl('oak', 0, 0, r, 0, .42, hex(0xd8c4a4), 28); b.cyl('soil', 0, 0, r - .08, .4, .425, hex(0x5c4a3a), 24); b.noclip++; b.cyl('oak', 0, 0, .06, .42, 1.7, hex(0x8a6a4e), 8, .04); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = r * .75 * Math.sqrt((i + .5) / 16); b.blob('leaf', Math.cos(a) * q, 1.9 + rnd() * .75, Math.sin(a) * q, .34 + rnd() * .16, pick(GRN)); } b.noclip--; for (let i = 0; i < 7; i++) { const a = i * .9; b.blob('leaf', Math.cos(a) * r * .55, .5, Math.sin(a) * r * .55, .16, pick(GRN)); } },
  car(b, w, d) { const c = hex(pick([0xd9dbdc, 0x2a2d31, 0x8a8f94, 0x7d1f1b, 0x2f4a6b, 0xeeeeea])); b.soft('gloss', -.92, .3, -2.25, .92, .88, 2.25, .12, c); b.soft('gloss', -.8, .84, -1.35, .8, 1.42, 1.15, .16, DRK); for (const x of [-.84, .84]) for (const z of [-1.4, 1.4]) { b.push([0, 1, -1, 0, x, z]); disc(b, 0, .32, .1, .31, DRK, 'matte'); disc(b, 0, .32, .11, .17, STL, 'metal'); b.pop(); b.push([0, -1, 1, 0, x, z]); disc(b, 0, .32, .1, .31, DRK, 'matte'); disc(b, 0, .32, .11, .17, STL, 'metal'); b.pop(); } },
  steps(b, w, d) { const n = 15; for (let i = 0; i < n; i++) { const z = d / 2 - (i + 1) * d / n; b.box('conc', -w * .42, 0, z, -w * .04, Math.min(2.6, (i + 1) * .17), z + d / n, CON); } b.box('metal', -w * .02, 0, -d / 2, 0, 1.1, d / 2, DRK); b.box('metal', -w * .46, 0, -d / 2, -w * .44, 1.1, d / 2, DRK); },
  grove(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .4, d / 2, hex(0xe4e1d8)); b.box('soil', -w / 2 + .1, .39, -d / 2 + .1, w / 2 - .1, .42, d / 2 - .1, hex(0x5c4a3a)); const nx = Math.max(1, Math.round(w / 3.2)), nz = Math.max(1, Math.round(d / 3)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) sapling(b, -w / 2 + (i + .5) * w / nx, .4, -d / 2 + (j + .5) * d / nz, 1); const m = Math.min(60, w * d * .7); for (let i = 0; i < m; i++) b.blob('leaf', (rnd() - .5) * (w - .7), .5, (rnd() - .5) * Math.max(.1, d - .7), .22 + rnd() * .14, pick(GRN)); },
  gdn(b, w, d) { F.grove(b, w, d); },
  bigtree(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .45, d / 2, hex(0xe4e1d8)); b.box('soil', -w / 2 + .12, .44, -d / 2 + .12, w / 2 - .12, .47, d / 2 - .12, hex(0x6d7d43)); b.noclip++; b.cyl('oak', 0, 0, .28, .45, 3.4, hex(0x7a5c44), 12, .18); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = 2.5 * Math.sqrt((i + .5) / 34); b.blob('leaf', Math.cos(a) * q, 4 + (1 - q / 2.6) * 1.8 + rnd() * .8, Math.sin(a) * q, .8 + rnd() * .3, pick(GRN)); } b.noclip--; },
  shower(b, w, d, o, ctx) { // 유리 칸막이는 벽이 없는 쪽에 세운다
    b.box('tile', -w / 2, .003, -d / 2, w / 2, .012, d / 2, hex(0xd3d6d5));
    b.cyl('metal', 0, -d / 2 + .05, .012, .9, 2.05, STL, 8); b.box('metal', -.01, 2.03, -d / 2 + .05, .01, 2.05, -d / 2 + .32, STL); b.cyl('metal', 0, -d / 2 + .32, .11, 2, 2.02, STL, 18); b.box('metal', -.12, .95, -d / 2 + .02, .12, 1, -d / 2 + .08, STL);
    const T = [[0, d / 2 + .12], [-w / 2 - .12, 0], [w / 2 + .12, 0]];
    for (let i = 0; i < 3; i++) if (!ctx.isWall(...apply(b.m, ...T[i]))) { const L = (i ? d : w) * .62; if (i === 0) { b.box('glass', -w / 2, .02, d / 2 - .01, -w / 2 + L, 1.95, d / 2, W1); b.box('metal', -w / 2, 1.95, d / 2 - .015, -w / 2 + L, 1.975, d / 2 + .005, DRK); } else { const x = i === 1 ? -w / 2 : w / 2 - .01; b.box('glass', x, .02, -d / 2, x + .01, 1.95, -d / 2 + L, W1); b.box('metal', x - .005, 1.95, -d / 2, x + .015, 1.975, -d / 2 + L, DRK); } break; }
  }
};
function sapling(b, x, y, z, s) { b.noclip++; b.cyl('oak', x, z, .05 * s, y, y + 1.5 * s, hex(0x7a5c44), 7, .03 * s); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? .5 * s : 0; b.blob('leaf', x + Math.cos(a) * q, y + (1.7 + rnd() * .7) * s, z + Math.sin(a) * q, (.4 + rnd() * .16) * s, pick(GRN)); } b.noclip--; }
function disc(b, x, y, z, r, col, k) { if (y - r > b.cut) return; const n = 22, P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P.push([x + Math.cos(a) * r, Math.min(y + Math.sin(a) * r, b.cut), z]); } b.poly(k, P, [0, 0, 1], P.map(p => [p[0], p[1]]), col); }
const ROT = { N: [1, 0, 0, 1], S: [-1, 0, 0, -1], E: [0, 1, -1, 0], W: [0, -1, 1, 0] };
const RAWDIR = { dt: 1, chairs: 1, oset: 1, cafe: 1, parasol: 1, rug: 0 };
function furn(b, f, ctx) {
  const [t, x, y, w, h, o, an] = f, fn = F[t]; if (!fn) { console.warn('가구 없음', t); return; }
  const raw = RAWDIR[t], r = raw ? ROT.N : ROT[o] || ROT.N, sw = !raw && (o === 'E' || o === 'W');
  b.push([...(an ? [Math.cos(an * Math.PI / 180), Math.sin(an * Math.PI / 180), -Math.sin(an * Math.PI / 180), Math.cos(an * Math.PI / 180)] : [1, 0, 0, 1]), (x + w / 2) * CM, (y + h / 2) * CM]); b.push([...r, 0, 0]); fn(b, (sw ? h : w) * CM, (sw ? w : h) * CM, o, ctx); b.pop(); b.pop();
}

// ── 개구부(문·창) ──
// 여닫는 문짝은 벽과 따로 모은다. 경첩을 원점으로 닫힌 모습으로 만들어 두고 화면에서는 각도(a)만 돌린다. vis: 접이문처럼 열린 모습과 닫힌 모습을 바꿔 끼우는 것
function leafOf(b, a, w, fn, o = {}) { const m = b.m, g = new Batch(b.cut); g.noclip = b.noclip; g.oy = b.oy; g.m = [m[0], m[1], m[2], m[3], 0, 0]; fn(g); b.doors.push({ g: g.g, x: m[4], z: m[5], a: m[0] * m[3] - m[1] * m[2] < 0 ? a : -a, c: [m[4] + m[0] * w / 2, m[5] + m[1] * w / 2], auto: !o.fix, vis: o.vis }); }
const FRM = hex(0x3f4548), DOORC = hex(0xefe9df), STEEL = hex(0x50585b);
function opening(b, op, facK, full, walk) {
  const [k, ax, q, r, b0, b1, side, he, sw] = op, L = (r - q) * CM, T = (b1 - b0) * CM, v = ax === 'v';
  // 지역 좌표: x=개구부를 따라, z=벽 두께 방향
  b.push(v ? [0, 1, 1, 0, b0 * CM, q * CM] : [1, 0, 0, 1, q * CM, b0 * CM]);
  if (facK === 'fac' && side !== '0') b.box(facK, -.02, -.28, side === '-' ? -.022 : T, L + .02, 0, side === '-' ? 0 : T + .022, W1); // 창 아래 슬래브 마구리
  const m = T / 2, lin = (y0, y1) => {
    const c = y1 >= Math.min(b.cut, H) - .001 ? 'cap' : 0, e = .02; b.box('wall', -e, y0, 0, L + e, y1, T, W1, c);
    if (side === '-') b.box(facK, -e, y0, -.022, L + e, y1, 0, W1, c); if (side === '+') b.box(facK, -e, y0, T, L + e, y1, T + .022, W1, c);
  };
  const frame = (y0, y1, n, slide) => {
    const z = side === '-' ? .06 : side === '+' ? T - .06 : m, t = .035;
    b.box('metal', 0, y0, z - .05, L, y0 + .05, z + .05, FRM); b.box('metal', 0, y1 - .05, z - .05, L, y1, z + .05, FRM);
    b.box('metal', 0, y0, z - .05, .045, y1, z + .05, FRM); b.box('metal', L - .045, y0, z - .05, L, y1, z + .05, FRM);
    for (let i = 0; i < n; i++) { const x0 = .02 + i * (L - .04) / n, x1 = .02 + (i + 1) * (L - .04) / n, zz = z + (slide ? (i % 2 ? .025 : -.025) : 0); if (i) b.box('metal', x0 - t / 2, y0, zz - .025, x0 + t / 2, y1, zz + .025, FRM); b.box('glass', x0, y0 + .05, zz - .006, x1, y1 - .05, zz + .006, W1); }
  };
  const zr = side === '-' ? .02 : side === '+' ? T - .02 : m;
  if (k === 'W' || k === 'F') { lin(0, .06); lin(2.3, H); frame(.06, 2.3, Math.max(2, Math.round(L / 1.05)), 1); b.box('metal', 0, 1.08, zr - .012, L, 1.11, zr + .012, STL); }
  else if (k === '~') { lin(0, .28); lin(2.25, H); frame(.28, 2.25, Math.max(2, Math.round(L / 1.05)), 1); b.box('stone2', .01, .28, 0, L - .01, .3, T, STO); }
  else if (k === 'Q') { lin(H - .12, H); frame(0, H - .12, Math.max(2, Math.round(L / 1.55))); }
  else if (k === 'v') { lin(2.12, H); for (const [p, q] of [[0, .05], [L - .05, L]]) b.box('metal', p, 0, 0, q, 2.12, T, hex(0x55524e)); }
  else if (k === 'G') { lin(0, .06); lin(2.2, H); frame(.06, 2.2, Math.max(2, Math.round(L / 1)), 1); }
  else if (k === 'L') { lin(0, .1); lin(2.2, H); const z = m; for (let y = .14; y < 2.18; y += .085) b.poly('metal', [[0, y, z - .05], [0, y + .05, z + .05], [L, y + .05, z + .05], [L, y, z - .05]].map(p => [p[0], Math.min(p[1], b.cut), p[2]]), [0, .8, -.5], [[0, 0], [0, 1], [1, 1], [1, 0]], STL); for (const x of [0, L / 2 - .02, L - .04]) b.box('metal', x, .1, z - .055, x + .04, 2.2, z + .055, FRM); }
  else if (k === 'Z') { lin(2.3, H); b.box('metal', 0, 0, m - .04, L, .015, m + .04, FRM); b.box('metal', 0, 2.26, m - .05, L, 2.3, m + .05, FRM); // 접이문: 양 끝으로 접어 연 상태
    const p = Math.min(.55, L / 4); const pan = (g, x, w) => { g.box('glass', x, .05, -.008, x + w, 2.22, .008, W1); g.box('metal', x, .02, -.02, x + w, .06, .02, FRM); g.box('metal', x, 2.2, -.02, x + w, 2.25, .02, FRM); g.box('metal', x, .02, -.02, x + .035, 2.25, .02, FRM); g.box('metal', x + w - .035, .02, -.02, x + w, 2.25, .02, FRM); };
    leafOf(b, 0, L, g => { for (const e of L > 1.6 ? [0, 1] : [0]) for (let i = 0; i < 3; i++) { const x = .05 + i * .11, q = 1.25 * (i % 2 ? -1 : 1); g.push([e ? -1 : 1, 0, 0, 1, e ? L - x : x, m]); g.push([Math.cos(q), Math.sin(q), -Math.sin(q), Math.cos(q), 0, i % 2 ? p * .47 : -p * .47]); pan(g, 0, p); g.pop(); g.pop(); } }, { vis: 'open' });
    leafOf(b, 0, L, g => { const n = Math.max(2, Math.round(L / .7)); g.push([1, 0, 0, 1, 0, m]); for (let i = 0; i < n; i++) pan(g, .02 + i * (L - .04) / n, (L - .04) / n); g.pop(); }, { vis: 'shut' }); }
  else if (k === 'S') { lin(2.2, H); frame(.02, 2.2, 3, 1); }
  else if (k === 'P') { b.box('metal', 0, 2.1, 0, L, 2.16, T, STEEL); lin(2.16, H); for (const e of [0, 1]) { b.push([e ? -1 : 1, 0, 0, 1, e ? L - .03 : .03, m]); leafOf(b, 1.2, L / 2, g => { g.box('panel', 0, .01, -.022, L / 2 - .04, 2.09, .022, STEEL); g.box('glass', .15, 1.2, -.026, .35, 1.8, .026, W1); }); b.pop(); } }
  else if (k === 'B') { lin(2.1, H); const p = L / 2, a = .42; for (const e of [0, 1]) { b.push([e ? -1 : 1, 0, 0, 1, e ? L : 0, m]); leafOf(b, a, p, g => g.box('panel', 0, .02, -.015, p - .006, 2.08, .015, WHT), { fix: 1 }); b.pop(); } }
  else { // E·D·d 여닫이
    const D = k === 'E', h = 2.1; lin(h + .03, H); const c = D ? STEEL : k === 'd' ? hex(0xcfd3d2) : DOORC, fr = D ? FRM : WHT;
    b.box('panel', 0, 0, -.012, .035, h, T + .012, fr); b.box('panel', L - .035, 0, -.012, L, h, T + .012, fr); b.box('panel', 0, h, -.012, L, h + .035, T + .012, fr);
    if (D) b.box('stone2', .035, 0, 0, L - .035, .02, T, STO);
    const hs = he === '+' ? -1 : 1, s = sw === '+' ? 1 : -1, w = L - .08, z = sw === '+' ? T : 0, a = D ? 1.2 : 1.42;
    b.push([hs, 0, 0, s, he === '+' ? L - .04 : .04, z]); leafOf(b, a, w, g => { g.box('panel', 0, .012, -.02, w, h - .01, .02, c); for (const q2 of [-1, 1]) { g.box('panel', w - .13, .98, q2 * .03 - .008, w - .03, 1, q2 * .03 + .008, STL); g.cyl('panel', w - .04, q2 * .025, .02, .96, 1.02, STL, 10); } });
    b.pop();
  }
  b.pop();
}

export function stairGeo(s) { // 계단실 지역 좌표: 입구 +z, 참 -z, 오른쪽(x>0)이 올라가는 쪽
  const [x, y, w, h, o] = s, sw = o === 'E' || o === 'W', W = (sw ? h : w) * CM, D = (sw ? w : h) * CM, n = 9, lz = -D / 2, ld = Math.min(1.15, D * .28), run = Math.min((D - ld - Math.min(1, Math.max(.75, D * .24))) / n, .3);
  return { m: ROT[o], cx: (x + w / 2) * CM, cz: (y + h / 2) * CM, W, D, n, lz, ld, run, f0: lz + ld + run * n };
}
function stairs(b, s, up, dn, walk) {
  const q = stairGeo(s), { W, D, n, lz, ld, run, f0 } = q, c = i => i % 2 ? CON : CON.map(v => v * .95), tread = (x0, x1, y, z1) => { b.box('conc', x0, y - .2, z1 - run, x1, y, z1, c(Math.round(y * 9))); };
  b.push([...q.m, q.cx, q.cz]); b.box('conc', -W / 2, -.2, f0, W / 2, .002, D / 2, CON);
  if (walk) b.noclip++;
  if (b.cut > up || walk) b.box('conc', -W / 2, up - .18, lz, W / 2, up, lz + ld, CON);
  for (let i = 0; i < n; i++) { tread(.04, W / 2, (i + 1) * up / n, f0 - i * run); tread(-W / 2, -.04, -(i + 1) * dn / n + dn / n * 0, f0 - i * run); }
  b.box('conc', -W / 2, -dn - .18, lz, W / 2, -dn, lz + ld, CON);
  if (walk) { for (let i = 0; i < n; i++) { tread(-W / 2, -.04, up + (n - i) * up / n, f0 - i * run); tread(.04, W / 2, -2 * dn + (i + 1) * dn / n, f0 - i * run); } b.box('conc', -W / 2, 2 * up - .2, f0, W / 2, 2 * up, D / 2, CON); b.box('conc', -W / 2, -2 * dn - .2, f0, W / 2, -2 * dn, D / 2, CON); }
  const rail = (x, y0, y1) => { for (let i = 0; i <= n; i += 3) { const t = i / n, y = y0 + (y1 - y0) * t; b.box('metal', x - .012, y, f0 - t * run * n - .012, x + .012, y + .92, f0 - t * run * n + .012, DRK); } b.poly('metal', [[x - .025, y0 + .94, f0], [x + .025, y0 + .94, f0], [x + .025, y1 + .94, f0 - run * n], [x - .025, y1 + .94, f0 - run * n]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], DRK); };
  rail(.05, 0, up); rail(-.05, 0, -dn); if (walk) { rail(-.05, 2 * up, up); }
  if (walk) b.noclip--; b.pop();
}
function lift(b, s, d) {
  const [x, y, w, h, o] = s, sw = o === 'E' || o === 'W', W = (sw ? h : w) * CM, D = (sw ? w : h) * CM;
  b.push([...ROT[{ N: 'S', S: 'N', E: 'W', W: 'E' }[o]], (x + w / 2) * CM, (y + h / 2) * CM]); // 문은 +z
  const a = W / 2 - .18, c0 = -D / 2 + .3, c1 = D / 2 - .16;
  b.box('stone2', -a, 0, c0, a, .02, c1, hex(0x8f9290)); b.box('metal', -a, .02, c0, a, 2.2, c0 + .04, STL); b.box('metal', -a, .02, c0, -a + .04, 2.2, c1, STL); b.box('metal', a - .04, .02, c0, a, 2.2, c1, STL);
  b.box('mirror', -a + .1, .9, c0 + .04, a - .1, 1.9, c0 + .05, hex(0xdfe8ea)); b.box('metal', -a + .1, .8, c0 + .08, a - .1, .84, c0 + .12, STL);
  b.pop(); // 문은 앞 벽의 뚫린 자리에 닫아 둔다. 실내에서는 lift.js가 문이 움직이는 승강기를 세운다
  if (d) { b.push([...ROT[{ N: 'S', S: 'N', E: 'W', W: 'E' }[o]], d.x, d.z]); for (const [p, q] of [[-d.hw, -.004], [.004, d.hw]]) b.box('metal', p, 0, -d.T * .5 - .02, q, 2.1, -d.T * .5 + .02, hex(0x55524e)); b.pop(); }
}
function railing(b, r, glass, h = 1.1) {
  const [x0, y0, x1, y1] = r.map(v => v * CM), v = Math.abs(x1 - x0) < Math.abs(y1 - y0), L = Math.hypot(x1 - x0, y1 - y0); if (L < .1) return;
  b.push(v ? [0, 1, 1, 0, x0, Math.min(y0, y1)] : [1, 0, 0, 1, Math.min(x0, x1), y0]);
  if (glass) { b.box('metal', 0, 0, -.04, L, .08, .04, FRM); b.box('glass', 0, .08, -.008, L, H - .08, .008, W1); b.box('metal', 0, H - .08, -.04, L, H, .04, FRM); const n = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) { const x = i * (L - .05) / n; b.box('metal', x, 0, -.045, x + .05, H, .045, FRM); } }
  else { b.box('fac', 0, -.02, -.06, L, .12, .06, W1); b.box('glass', 0, .12, -.008, L, h - .04, .008, W1); b.box('metal', 0, h - .04, -.025, L, h, .025, FRM); const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) { const x = i * (L - .03) / n; b.box('metal', x, .12, -.02, x + .03, h - .04, .02, FRM); } }
  b.pop();
}

// ── 저층부·주차장: 선분 벽, 다각형 바닥 ──
function triP(b, k, t, y, col, down) { const [v, ix] = t; for (let i = 0; i < ix.length; i += 3) { let q = [ix[i], ix[i + 1], ix[i + 2]].map(j => [v[j * 2] * CM, y, v[j * 2 + 1] * CM]); const A = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]); if ((A < 0) === !!down) q = [q[0], q[2], q[1]]; b.poly(k, q, [0, down ? -1 : 1, 0], q.map(p => [p[0], p[2]]), col); } }
function podium(b, p, wm, g, top, o) {
  const seg = (x0, z0, x1, z1, t) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / (g.G * .5)) + 1, m = Math.ceil(t / (g.G * .7)), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const s = L * i / n, w = t * (j / m - .5), x = Math.round((x0 + ux * s - uz * w + g.px) / g.G), y = Math.round((z0 + uz * s + ux * w + g.pz) / g.G); if (x >= 0 && y >= 0 && x < g.gw && y < g.gh) wm[y * g.gw + x] = 1; } };
  const at = (q, fn) => { const x0 = q[0] * CM, z0 = q[1] * CM, dx = q[2] * CM - x0, dz = q[3] * CM - z0, L = Math.hypot(dx, dz); if (L < .02) return; b.push([dx / L, dz / L, -dz / L, dx / L, x0, z0]); fn(L); b.pop(); };
  for (const [m, , v, ix] of p.pf) triP(b, 'f_' + m, [v, ix], 0, W1);
  for (const [v, ix, e] of p.sp) { triP(b, 'conc', [v, ix], -.3, W1, 1); let a = 0; for (const q of e) { for (let i = a; i < q; i++) { const j = i + 1 < q ? i + 1 : a, x0 = v[i * 2] * CM, z0 = v[i * 2 + 1] * CM, x1 = v[j * 2] * CM, z1 = v[j * 2 + 1] * CM, L = Math.hypot(x1 - x0, z1 - z0) || 1, n = [-(z1 - z0) / L, 0, (x1 - x0) / L]; for (const s of [1, -1]) { const P = [[x0, -.3, z0], [x1, -.3, z1], [x1, 0, z1], [x0, 0, z0]]; b.poly('conc', s > 0 ? P : P.reverse(), n.map(c => c * s), [[0, 0], [L, 0], [L, .3], [0, .3]], W1); } } a = q; } }
  for (const q of p.sg) { const t = q[4] * CM, k = q[5], h = q[6] ? Math.min(H, q[6] * CM) : H;
    if (k !== 'rl') seg(q[0], q[1], q[2], q[3], Math.max(q[4], g.G)); else seg(q[0], q[1], q[2], q[3], g.G);
    at(q, L => {
      if (k === 'w' || k === 'p') b.box('wall', -Math.min(t / 2, .1), 0, -t / 2, L + Math.min(t / 2, .1), h, t / 2, W1, 'cap');
      else if (k === 'g') { const n = Math.max(1, Math.round(L / 1.5)); b.box('metal', 0, 0, -.06, L, .07, .06, FRM); b.box('metal', 0, h - .1, -.06, L, h, .06, FRM); if (h > 3) b.box('metal', 0, 2.6, -.045, L, 2.66, .045, FRM); for (let i = 0; i <= n; i++) { if (L < .7 && i) break; const x = Math.min(L - .05, i * L / n); b.box('metal', x, .07, -.05, x + .05, h - .1, .05, FRM); } b.box('glass', 0, .07, -.008, L, h - .1, .008, W1); }
      else { b.box('metal', 0, 1.08, -.02, L, 1.12, .02, FRM); b.box('glass', 0, .08, -.008, L, 1.08, .008, W1); b.box('metal', 0, 0, -.03, L, .08, .03, FRM); }
    }); }
  for (const q of p.dr) at(q, L => { const t = q[4] * CM / 2, k = q[5], h = k === 'D' ? 2.1 : 2.4; b.box(k === 'D' ? 'wall' : 'metal', 0, h, -t, L, h + (k === 'D' ? H - h : .1), t, k === 'D' ? W1 : FRM, k === 'D' && b.cut >= H ? 'cap' : 0); if (k !== 'D') { b.box('glass', 0, h + .1, -.008, L, H - .1, .008, W1); b.box('metal', 0, H - .1, -.06, L, H, .06, FRM); } for (const x of [0, L - .05]) b.box(k === 'D' ? 'panel' : 'metal', x, 0, -t - .01, x + .05, h, t + .01, k === 'D' ? WHT : FRM);
    const pn = (g, w) => { k === 'D' ? g.box('panel', 0, .01, -.02, w, h - .01, .02, DOORC) : g.box('glass', 0, .01, -.01, w, h - .02, .01, W1); if (k !== 'D') { g.box('metal', w - .04, .01, -.02, w, h - .02, .02, FRM); g.box('metal', 0, .01, -.02, .04, h - .02, .02, FRM); } }, leaf = (x, w, a, s) => { b.push([s, 0, 0, 1, x, 0]); leafOf(b, a, w, g => pn(g, w)); b.pop(); };
    if (k === 'Z') { leafOf(b, 0, L, g => { for (const e of [0, 1]) for (let i = 0; i < 3; i++) { const s = e ? -1 : 1; g.push([s * Math.cos(1.25), Math.sin(1.25), -Math.sin(1.25) * s, Math.cos(1.25), e ? L - .08 - i * .14 : .08 + i * .14, 0]); pn(g, .8); g.pop(); } }, { vis: 'open' }); leafOf(b, 0, L, g => { const n = Math.max(2, Math.round(L / .8)); for (let i = 0; i < n; i++) { g.push([1, 0, 0, 1, .03 + i * (L - .06) / n, 0]); pn(g, (L - .06) / n); g.pop(); } }, { vis: 'shut' }); } else if (L > 1.5) { leaf(.05, L / 2 - .06, 1.2, 1); leaf(L - .05, L / 2 - .06, 1.2, -1); } else leaf(.05, L - .1, 1.25, 1); });
  for (const c of p.cl) { b.cyl('conc', c[0] * CM, c[1] * CM, c[2] * CM, 0, H - .01, W1, 24); seg(c[0] - c[2] * .7, c[1], c[0] + c[2] * .7, c[1], c[2] * 1.5); }
  for (const [x, z, L, w, a] of p.stall || []) { const r = a * Math.PI / 180; b.push([Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), x * CM, z * CM]); const l = L * CM / 2, d = w * CM / 2; b.poly('f_conc2', [[-l, .012, -d], [-l, .012, d], [l, .012, d], [l, .012, -d]], [0, 1, 0], [[0, 0], [0, 2.4], [5, 2.4], [5, 0]], W1); for (const q of [[-l, -d, l, -d + .08], [-l, d - .08, l, d], [-l, -d, -l + .08, d]]) b.poly('matte', [[q[0], .02, q[1]], [q[0], .02, q[3]], [q[2], .02, q[3]], [q[2], .02, q[1]]], [0, 1, 0], [[0, 0], [0, 1], [1, 1], [1, 0]], WHT); b.box('matte', -l + .8, .012, -d * .7, -l + .95, .11, d * .7, DRK); b.pop(); }
  if (o.ceiling) { for (const t of p.cv) triP(top, 'ceil', t, H, W1, 1); for (const [x, z] of p.lt) top.box('lite', x * CM - .3, H - .05, z * CM - .3, x * CM + .3, H - .004, z * CM + .3, W1); }
}

// ── 동(또는 세대) 한 층 전체 ──
export function buildPlate(p, units, o) {
  seed = 7;
  H = p.H || 2.4; const cut = o.cut || H, b = new Batch(cut), fur = new Batch(cut), top = new Batch(99);
  // 5cm 격자: 충돌 판정과 바닥 음영에 함께 쓴다
  H = p.H || 2.4;
  const bb = p.bb || [0, 0, p.w * 100, p.h * 100], G = p.G || 5, px = 200 - Math.min(0, bb[0]), pz = 200 - Math.min(0, bb[1]), gw = Math.ceil((Math.max(p.w * 100, bb[2]) + px + 200) / G), gh = Math.ceil((Math.max(p.h * 100, bb[3]) + pz + 200) / G), wm = new Uint8Array(gw * gh), fm = new Float32Array(gw * gh);
  const fill = (a, r, v) => { const x0 = Math.max(0, Math.round((r[0] + px) / G)), y0 = Math.max(0, Math.round((r[1] + pz) / G)), x1 = Math.min(gw, Math.round((r[0] + r[2] + px) / G)), y1 = Math.min(gh, Math.round((r[1] + r[3] + pz) / G)); for (let y = y0; y < y1; y++) a.fill(v, y * gw + x0, y * gw + x1); };
  p.walls.forEach(r => fill(wm, r, 1)); p.ps.forEach(r => fill(wm, r, 1)); for (const q of p.ops) if ('F~LQv'.includes(q[0])) fill(wm, q[1] === 'h' ? [q[2], q[4], q[3] - q[2], q[5] - q[4]] : [q[4], q[2], q[5] - q[4], q[3] - q[2]], 1); for (const g of p.R) { const x = Math.min(g[0], g[2]), z = Math.min(g[1], g[3]); fill(wm, [x - 5, z - 5, Math.abs(g[2] - g[0]) + 10, Math.abs(g[3] - g[1]) + 10], 1); }
  if (p.sg) podium(b, p, wm, { G, px, pz, gw, gh }, top, o);
  const blocked = (x, z) => { const i = Math.round((x * 100 + px) / G), j = Math.round((z * 100 + pz) / G); return i < 0 || j < 0 || i >= gw || j >= gh ? 2 : wm[j * gw + i]; };
  const ctx = { isWall: (x, z) => blocked(x, z) === 1 };

  for (const r of p.walls) b.box('wall', r[0] * CM, 0, r[1] * CM, (r[0] + r[2]) * CM, H, (r[1] + r[3]) * CM, W1, 'cap');
  for (const r of p.ps) b.box('wall', r[0] * CM, 0, r[1] * CM, (r[0] + r[2]) * CM, H - .008, (r[1] + r[3]) * CM, W1, 'shaft');
  const base = -.28;
  for (const r of p.slab) b.box('fac', r[0] * CM, base, r[1] * CM, (r[0] + r[2]) * CM, -.006, (r[1] + r[3]) * CM, W1, 'conc');
  const facade = (y0, y1) => { for (const [s, a, c, l] of p.fac) { const t = .022, A = a * CM - t, C = c * CM + t, L = l * CM; if (s === 'N') b.box('fac', A, y0, L - t, C, y1, L, W1, 'cap'); if (s === 'S') b.box('fac', A, y0, L, C, y1, L + t, W1, 'cap'); if (s === 'W') b.box('fac', L - t, y0, A, L, y1, C, W1, 'cap'); if (s === 'E') b.box('fac', L, y0, A, L + t, y1, C, W1, 'cap'); } };
  facade(-.28, H);
  for (const q of p.ops) { opening(b, q, 'fac'); }
  for (const g of p.g) railing(b, g, 1);
  for (const g of p.R) railing(b, g, 0);
  for (const s of p.st) stairs(b, s, (o.up || 3.05) / 2, (o.dn || 3.05) / 2, o.ceiling);
  if (o.ceiling) for (const s of p.st) { // 걸어서 오르내릴 때 보이는 위·아래층 계단실 벽
    const R = [s[0] - 30, s[1] - 30, s[0] + s[2] + 30, s[1] + s[3] + 30], up = o.up || 3.05, dn = o.dn || 3.05; b.noclip++;
    for (const q of [...p.walls, ...p.ops.map(q => q[1] === 'h' ? [q[2], q[4], q[3] - q[2], q[5] - q[4]] : [q[4], q[2], q[5] - q[4], q[3] - q[2]])]) { const x0 = Math.max(q[0], R[0]), y0 = Math.max(q[1], R[1]), x1 = Math.min(q[0] + q[2], R[2]), y1 = Math.min(q[1] + q[3], R[3]); if (x1 - x0 < 4 || y1 - y0 < 4) continue; b.box('wall', x0 * CM, H, y0 * CM, x1 * CM, up + 2.5, y1 * CM, W1); b.box('wall', x0 * CM, -dn, y0 * CM, x1 * CM, 0, y1 * CM, W1); }
    const x0 = s[0] * CM, z0 = s[1] * CM, x1 = x0 + s[2] * CM, z1 = z0 + s[3] * CM, e = .02; for (const [ya, yb] of [[H, up + 2.45], [-dn - .05, -.02]]) for (const q of [[x0 - e - .03, z0 - e, x0 - e, z1 + e], [x1 + e, z0 - e, x1 + e + .03, z1 + e], [x0 - e, z0 - e - .03, x1 + e, z0 - e], [x0 - e, z1 + e, x1 + e, z1 + e + .03]]) b.box('wall', q[0], ya, q[1], q[2], yb, q[3], W1);
    b.box('ceil', s[0] * CM, up + 2.4, s[1] * CM, (s[0] + s[2]) * CM, up + 2.45, (s[1] + s[3]) * CM, W1); b.noclip--; }
  const rects = [...p.walls, ...p.ps], lifts = p.ev.map(e => { const n = rects.filter(r => r[0] < e[0] + e[2] + 120 && r[0] + r[2] > e[0] - 120 && r[1] < e[1] + e[3] + 120 && r[1] + r[3] > e[1] - 120); return doorway(p, e, (x, y) => n.some(r => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) || !!p.sg && blocked(x * CM, y * CM) === 1); });
  p.ev.forEach((s, i) => { const d = lifts[i]; if (d && !d.v) { b.push([...ROT[{ N: 'S', S: 'N', E: 'W', W: 'E' }[s[4]]], d.x, d.z]); b.box('wall', -d.hw, 2.12, -d.T, d.hw, H, 0, W1, H <= b.cut + .001 ? 'cap' : 0); b.pop(); } if (!o.ceiling) lift(b, s, d); });
  const flat = (k, r, y, col) => { const x0 = r[0] * CM, z0 = r[1] * CM, x1 = x0 + r[2] * CM, z1 = z0 + r[3] * CM; b.poly(k, [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], [0, 1, 0], [[x0, z0], [x0, z1], [x1, z1], [x1, z0]], col); };
  for (const [m, , rs] of p.fl) for (const r of rs) flat('f_' + m, r, p.sg ? .018 : 0); for (const k of p.gk || []) flat('f_' + k[5], k.slice(1, 5), 0);
  const U = [];
  p.units.forEach(([t, op, X, Y], ui) => {
    const u = units[t], M0 = OPS[op](u.w, u.h), M = [M0[0], M0[1], M0[2], M0[3], M0[4] + X, M0[5] + Y], tr = r => rectOf(M, r), rooms = [];
    for (const rm of u.rooms) { const rs = rm.r.map(tr); if (rm.m !== 'void') rs.forEach(r => flat('f_' + rm.m, r, 0)); rooms.push({ n: rm.n, a: rm.a, r: rs, v: rm.m === 'void' }); }
    u.shafts.forEach(r => { const q = tr(r); fill(wm, q, 1); b.box('wall', q[0] * CM, 0, q[1] * CM, (q[0] + q[2]) * CM, H - .008, (q[1] + q[3]) * CM, W1, 'shaft'); });
    for (const e of u.x) flat('f_' + e[5], tr(e.slice(1, 5)), .004);
    for (const e of u.k) { const q = tr(e.slice(1, 5)); flat('f_' + e[5], q, .001); rooms.push({ n: e[0], a: Math.round(e[3] * e[4] / 100) / 100, r: [q], k: 1 }); }
    b.push([M[0], M[1], M[2], M[3], M[4] * CM, M[5] * CM]); for (const g of u.rail) railing(b, g, 0); b.pop();
    fur.push([M[0], M[1], M[2], M[3], M[4] * CM, M[5] * CM]);
    for (const s of u.st) { const [x, y, w, h, d, n] = s, k = d === 'E' || d === 'W'; fur.push([...ROT[d], (x + w / 2) * CM, (y + h / 2) * CM]); const WW = (k ? h : w) * CM, DD = (k ? w : h) * CM, y0 = s === u.st[1] ? n * .19 : 0; for (let i = 0; i < n + 1; i++) fur.box('oak', -WW / 2, y0 + i * .19, DD / 2 - (i + 1) * DD / (n + 1), WW / 2, y0 + (i + 1) * .19, DD / 2 - i * DD / (n + 1), OAK); fur.pop(); }
    for (const f of u.f) { furn(fur, f, ctx); if (f[0] !== 'rug' && f[0] !== 'shower') fill(fm, tr(f.slice(1, 5)), .7); }
    fur.pop();
    const c = p => apply(M, p[1], p[2]).map(v => v * CM), lab = [];
    for (const r of rooms) { const m = r.r.reduce((a, q) => q[2] * q[3] > a[2] * a[3] ? q : a); r.c = [(m[0] + m[2] / 2) * CM, (m[1] + m[3] / 2) * CM]; if (!r.n.includes('거실')) lab.push([r.n, ...r.c]); }
    u.t.forEach(t => lab.push([t[0], ...c(t)])); u.x.forEach(e => { const q = tr(e.slice(1, 5)); lab.push([e[0], (q[0] + q[2] / 2) * CM, (q[1] + q[3] / 2) * CM]); }); u.z.forEach(e => { const q = tr(e.slice(1, 5)); lab.push([e[0], (q[0] + q[2] / 2) * CM, (q[1] + q[3] / 2) * CM]); });
    const main = u.t.find(t => t[0].includes('거실')) || [0, u.w / 2, u.h / 2]; U.push({ t, i: ui, rooms, lab, c: c(main) });
  });
  for (const f of p.f) { furn(fur, f, ctx); fill(fm, f.slice(1, 5), .7); }
  if (o.ceiling) { for (const r of p.slab) { const x0 = r[0] * CM, z0 = r[1] * CM, x1 = x0 + r[2] * CM, z1 = z0 + r[3] * CM; top.poly('ceil', [[x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); }
    for (const u of U) for (const r of u.rooms) if (!r.k && !r.v) for (const q of r.r) { if (q[2] < 90 || q[3] < 90) continue; const nx = Math.max(1, Math.round(q[2] / 260)), nz = Math.max(1, Math.round(q[3] / 260)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (q[0] + (i + .5) * q[2] / nx) * CM, z = (q[1] + (j + .5) * q[3] / nz) * CM; top.box('lite', x - .28, H - .03, z - .28, x + .28, H - .002, z + .28, W1); } }
    for (const [, , rs] of p.fl) for (const q of rs) if (q[2] > 100 && q[3] > 100) for (let x = q[0] + 90; x < q[0] + q[2] - 40; x += 260) for (let z = q[1] + 70; z < q[1] + q[3] - 40; z += 260) top.box('lite', x * CM - .1, H - .02, z * CM - .1, x * CM + .1, H - .002, z * CM + .1, W1); }
  const ao = aoMap(wm, fm, gw, gh); p.ev.forEach((e, i) => { const d = lifts[i]; if (!d) return; const [a, c] = d.D, f = (a + c) * 100, X = [d.x * 100 + (a ? -a * (d.T + .3) * 100 : -d.hw * 100), d.x * 100 + (a ? 0 : d.hw * 100)], Y = [d.z * 100 + (c ? -c * (d.T + .3) * 100 : -d.hw * 100), d.z * 100 + (c ? 0 : d.hw * 100)]; void f; fill(wm, [Math.min(...X), Math.min(...Y), Math.abs(X[1] - X[0]), Math.abs(Y[1] - Y[0])], 1); }); // 닫힌 문으로는 걸어 들어가지 않는다
  return { doors: b.doors, arch: b.g, furn: fur.g, top: top.g, units: U, blocked, ao, lifts, grid: { gw, gh, G, px, pz } };
}

// 벽·가구 밑동이 바닥에 드리우는 음영을 미리 계산
function aoMap(wm, fm, w, h) {
  const blur = (src, r) => { let a = Float32Array.from(src), b = new Float32Array(w * h); for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / (2 * r + 1); } } } return a; };
  const A = blur(wm, 6), B = blur(wm, 2), C = blur(fm, 2), o = new Uint8Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = 255 * Math.max(.3, 1 - .55 * A[i] - .25 * B[i] - .42 * C[i]);
  return o;
}
