// 도면 데이터(cm) → 3D 형상. 재질별로 하나의 메시로 묶어 그린다.
export let H = 2.5;            // 천장고(m)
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
const FAB = { sofa: [0xbdb5aa, 0xb3aca3, 0xc6bfb4], duvet: [0xe3dfd7, 0xd5cfc6, 0xe3d8c8, 0xc9c3b8, 0xd8c9bd], chair: [0x8f867d, 0x9a9188, 0x857d75] };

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

const GREI = hex(0xb9afa2), GRED = hex(0x8f8578), BRZ = hex(0x9a7b57), MIL = hex(0xf0ece4), CHM = hex(0x4a4642);
const full = b => b.cut >= H - .001;   // 천장까지 보이는 걷기 화면인가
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
    b.soft('cloth', -w / 2, .1, -d / 2 - .01, w / 2, big ? 1.12 : .98, -d / 2 + .06, .025, big ? hex(0xa59a8a) : c); if (big) { b.soft('cloth', -w / 2 + .02, .55, d / 2 - .62, w / 2 - .02, .575, d / 2 - .1, .01, hex(0x8b6f55)); }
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
    if (n > 1) b.soft('cloth', -w / 2 + a + .06, .47, -d / 2 + .28, -w / 2 + a + .46, .8, -d / 2 + .4, .06, hex(pick([0x8a4636, 0xb59a7c, 0x9c5a44])));
  },
  lounge(b, w, d) { const c = hex(pick([0xc79a63, 0x8f9b86, 0x6c7b82, 0xb7a58c])); b.push([.97, .24, -.24, .97, 0, 0]); w = d = .66; b.soft('cloth', -w / 2, .16, -d / 2, w / 2, .42, d / 2, .05, c); b.soft('cloth', -w / 2, .3, -d / 2 - .02, w / 2, .82, -d / 2 + .16, .06, c); for (const s of [-1, 1]) b.soft('oak', s * w / 2 - .03, 0, -d / 2, s * w / 2 + .03, .56, d / 2, .02, WAL); b.pop(); },
  rug(b, w, d) { const c = hex(pick([0xe9e4da, 0xe2dcd1])); b.box('rug', -w / 2, .004, -d / 2, w / 2, .018, d / 2, c); },
  ct(b, w, d) { b.soft('matte', -w / 2, .32, -d / 2, w / 2, .37, d / 2, .015, hex(0xefece6)); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('matte', s * (w / 2 - .06) - .015, 0, t * (d / 2 - .06) - .015, s * (w / 2 - .06) + .015, .32, t * (d / 2 - .06) + .015, DRK); if (w * d > .4) { b.box('matte', -.12, .37, -.1, .12, .4, .08, hex(0xe8e0d0)); b.cyl('matte', w * .28, 0, .05, .37, .47, hex(0x9db0a8), 12, .035); } },
  tv(b, w, d) { const zz = -d / 2; b.box('marb', -w / 2, 0, zz, w / 2, H - .01, zz + .03, W1); for (const x of [-w / 6, w / 6]) b.box('metal', x - .006, 0, zz, x + .006, H - .01, zz + .034, BRZ); b.soft('oak', -w / 2 + .1, .26, zz, w / 2 - .1, .48, zz + Math.min(d, .4), .008, hex(0x8a6b4e)); b.box('lite', -w / 2 + .14, .245, zz + .05, w / 2 - .14, .252, zz + .08, W1); const tw = Math.min(1.9, w * .78); b.box('gloss', -tw / 2, .78, zz + .03, tw / 2, .78 + tw * .565, zz + .06, DRK); b.soft('gloss', -.5, .48, zz + .12, .5, .55, zz + .2, .01, DRK); plant(b, w / 2 - .35, .48, zz + .2, .9); },
  tv0(b, w, d) { const e = Math.min(d, .4), A = hex(0xddd7cc), J = hex(0xa39c91), z = -d / 2; b.box('stone2', -w / 2, 0, z, w / 2, 2.36, z + .018, A); for (let y = .56; y < 2.3; y += .6) b.box('matte', -w / 2, y, z, w / 2, y + .005, z + .0195, J); for (let x = -w / 2 + 1.1; x < w / 2 - .2; x += 1.2) b.box('matte', x, 0, z, x + .005, 2.36, z + .0195, J); // 타일 아트월과 벽걸이 장
    b.soft('panel', -w / 2, .24, z, w / 2, .52, z + e, .008, hex(0xdcd6cc)); b.box('stone2', -w / 2, .5, z, w / 2, .53, z + e + .01, hex(0xe2ddd4)); const t = Math.min(1.45, w * .75); b.box('gloss', -t / 2, .72, -d / 2 + .03, t / 2, .72 + t * .56, -d / 2 + .07, DRK); b.soft('gloss', -t * .3, .46, -d / 2 + .1, t * .3, .53, -d / 2 + .18, .01, DRK); if (w > 1.9) plant(b, w / 2 - .18, .46, -d / 2 + .2, .8); },
  lamp(b) { b.cyl('metal', 0, 0, .14, 0, .02, DRK, 16); b.cyl('metal', 0, 0, .012, .02, 1.35, DRK, 6); b.cyl('lamp', 0, 0, .18, 1.32, 1.58, hex(0xffe2b0), 16, .12); },
  dt(b, w, d, o, ctx) {
    if (full(b) && !ctx?.open?.(b.m[4], b.m[5])) { const L = Math.max(w, d) * .62, v = d > w; for (const s of [-1, 1]) b.cyl('metal', v ? 0 : s * L * .42, v ? s * L * .42 : 0, .003, 1.76, H, CHM, 5); v ? b.box('metal', -.02, 1.72, -L / 2, .02, 1.77, L / 2, BRZ) : b.box('metal', -L / 2, 1.72, -.02, L / 2, 1.77, .02, BRZ); v ? b.box('lite', -.014, 1.712, -L / 2 + .02, .014, 1.72, L / 2 - .02, W1) : b.box('lite', -L / 2 + .02, 1.712, -.014, L / 2 - .02, 1.72, .014, W1); }
    b.soft('marb', -w / 2, .7, -d / 2, w / 2, .745, d / 2, .015, W1); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('panel', s * (w / 2 - .07) - .025, 0, t * (d / 2 - .07) - .025, s * (w / 2 - .07) + .025, .7, t * (d / 2 - .07) + .025, hex(0xb7aea4));
    const c = hex(pick(FAB.chair)), ew = o.startsWith('EW'), n = (parseInt(o.slice(2)) || 4) / 2, L = ew ? d : w;
    for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * L / n; if (ew) { chair(b, -w / 2 - .12, p, -Math.PI / 2, c); chair(b, w / 2 + .12, p, Math.PI / 2, c); } else { chair(b, p, -d / 2 - .12, 0, c); chair(b, p, d / 2 + .12, Math.PI, c); } }
    b.cyl('matte', 0, 0, .07, .745, .9, hex(0xdad5c8), 12, .045); for (let i = 0; i < 3; i++) b.blob('leaf', (rnd() - .5) * .12, .98 + rnd() * .06, (rnd() - .5) * .12, .08, pick(GRN));
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = -L / 2 + (i + .5) * L / n; ew ? b.cyl('ceramic', s * (w / 2 - .2), p, .11, .745, .757, WHT, 16) : b.cyl('ceramic', p, s * (d / 2 - .2), .11, .745, .757, WHT, 16); }
  },
  chairs(b, w, d) { const c = hex(pick(FAB.chair)); for (const s of [-1, 1]) { chair(b, s * w * .25, -d / 2 + .15, 0, c); chair(b, s * w * .25, d / 2 - .15, Math.PI, c); } },
  // 주방: 브론즈 줄눈의 그레이지 하부장, 대리석 상판과 아일랜드
  kc(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .1, d / 2 - .06, CHM); b.box('panel', -w / 2, .1, -d / 2, w / 2, .81, d / 2 - .02, GREI); b.box('metal', -w / 2, .815, -d / 2, w / 2, .84, d / 2 - .03, BRZ); b.box('marb', -w / 2, .84, -d / 2, w / 2, .88, d / 2, W1); const n = Math.max(1, Math.round(w / .55)); for (let i = 1; i < n; i++) b.box('matte', -w / 2 + i * w / n - .002, .1, d / 2 - .021, -w / 2 + i * w / n + .002, .81, d / 2 - .017, CHM); b.box('marb', -w / 2, .88, -d / 2, w / 2, 1.45, -d / 2 + .012, W1); },
  up(b, w, d) { b.box('panel', -w / 2, 1.45, -d / 2, w / 2, 2.32, d / 2 - .01, MIL); b.box('lite', -w / 2 + .03, 1.44, d / 2 - .06, w / 2 - .03, 1.452, d / 2 - .04, W1); const n = Math.max(1, Math.round(w / .5)); for (let i = 1; i < n; i++) b.box('matte', -w / 2 + i * w / n - .002, 1.45, d / 2 - .011, -w / 2 + i * w / n + .002, 2.32, d / 2 - .007, GRY); },
  tall(b, w, d) { // 키큰장: 냉장고·오븐을 품은 벽면 수납
    b.box('panel', -w / 2, .08, -d / 2, w / 2, 2.36, d / 2 - .01, GRED); b.box('matte', -w / 2, 0, -d / 2, w / 2, .08, d / 2 - .06, CHM); const n = Math.max(2, Math.round(w / .6)); for (let i = 1; i < n; i++) b.box('metal', -w / 2 + i * w / n - .004, .08, d / 2 - .011, -w / 2 + i * w / n + .004, 2.36, d / 2 - .004, BRZ);
    const c = -w / 2 + (n - .5) * w / n, e = w / n / 2 - .03; b.box('gloss', c - e, .82, d / 2 - .011, c + e, 1.4, d / 2 + .004, DRK); b.box('gloss', c - e, 1.44, d / 2 - .011, c + e, 1.84, d / 2 + .004, DRK); b.box('metal', c - e + .04, 1.3, d / 2 + .004, c + e - .04, 1.32, d / 2 + .03, BRZ); b.box('metal', -w / 2 + w / n - .05, .8, d / 2 - .01, -w / 2 + w / n - .03, 1.5, d / 2 + .02, BRZ); },
  ki(b, w, d, o, ctx) { const v = d > w, L = v ? d : w, T = v ? w : d; if (v) b.push([0, 1, -1, 0, 0, 0]); b.box('marb', -L / 2, .8, -T / 2, L / 2, .9, T / 2, W1); for (const s of [-1, 1]) b.box('marb', s < 0 ? -L / 2 : L / 2 - .05, 0, -T / 2, s < 0 ? -L / 2 + .05 : L / 2, .8, T / 2, W1); b.box('panel', -L / 2 + .05, .06, -T / 2 + .03, L / 2 - .05, .8, T / 2 - .14, GRED); b.box('metal', -L / 2 + .05, .76, -T / 2 + .02, L / 2 - .05, .775, T / 2 - .13, BRZ); b.cyl('matte', L * .26, 0, .13, .9, .96, hex(0xd9d2c4), 20, .16); for (let i = 0; i < 5; i++) b.cyl('cloth', L * .26 + Math.cos(i * 1.26) * .06, Math.sin(i * 1.26) * .06, .036, .93, 1, hex([0xb7c06a, 0xc98f3a][i % 2]), 8, .028);
    if (full(b) && !ctx?.open?.(b.m[4], b.m[5])) for (let i = 0; i < 3; i++) { const x = (i - 1) * Math.min(.62, L * .27); b.cyl('metal', x, 0, .004, 1.92, H, CHM, 5); b.cyl('metal', x, 0, .05, 1.86, 1.93, BRZ, 14, .02); b.cyl('lamp', x, 0, .075, 1.66, 1.86, hex(0xffe9c8), 16, .055); } if (v) b.pop(); },
  bar(b, w, d) { const v = d > w, L = v ? d : w, n = Math.max(2, Math.round(L / .6)); for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * L / n; b.push([1, 0, 0, 1, v ? 0 : p, v ? p : 0]); b.cyl('metal', 0, 0, .19, 0, .015, BRZ, 20); b.cyl('metal', 0, 0, .02, .015, .6, BRZ, 8); b.soft('cloth', -.2, .6, -.19, .2, .69, .19, .04, hex(0xd6cdbf)); b.pop(); } },
  van(b, w, d) { // 파우더장: 상판 아래 서랍, 조명 거울, 스툴
    b.box('oak', -w / 2, .58, -d / 2, w / 2, .74, d / 2 - .01, hex(0xa98b69)); b.box('marb', -w / 2, .74, -d / 2, w / 2, .765, d / 2, W1); b.box('mirror', -w / 2 + .06, .95, -d / 2 + .005, w / 2 - .06, 1.95, -d / 2 + .02, hex(0xdfe8ea)); for (const s of [-1, 1]) b.box('lite', s * (w / 2 - .035) - .012, .95, -d / 2 + .004, s * (w / 2 - .035) + .012, 1.95, -d / 2 + .022, W1); b.cyl('cloth', 0, d / 2 - .06, .17, .06, .44, hex(0xcdbfae), 20); for (let i = 0; i < 4; i++) b.cyl('gloss', -w / 2 + .1 + i * .06, -d / 2 + .1, .018, .765, .84 + (i % 2) * .05, hex([0xc79a63, 0xe9e2d4, 0x6b5a4c][i % 3]), 10); },
  van2(b, w, d) { b.soft('oak', -w / 2, .62, -d / 2, w / 2, .74, d / 2, .012, hex(0x8a6b4e)); for (const s of [-1, 1]) b.box('metal', s * (w / 2 - .06) - .012, 0, -d / 2 + .05, s * (w / 2 - .06) + .012, .62, d / 2 - .05, BRZ); disc(b, 0, 1.28, -d / 2 + .025, .34, hex(0xdfe8ea), 'mirror'); b.cyl('cloth', 0, d / 2 + .12, .19, .05, .43, hex(0xd9cfc0), 20); plant(b, -w / 2 + .16, .74, -d / 2 + .16, .8); },
  plant(b) { b.cyl('matte', 0, 0, .15, 0, .42, hex(0xdcd5c8), 20, .19); b.noclip += full(b) ? 0 : 0; b.cyl('oak', 0, 0, .02, .4, 1.2, hex(0x7a5c44), 6); for (let i = 0; i < 10; i++) { const a = i * 2.4; b.blob('leaf', Math.cos(a) * .22, 1 + i * .09, Math.sin(a) * .22, .19, pick(GRN), 1.1); } },
  cook(b, w, d) { b.box('gloss', -w / 2, .885, -d / 2, w / 2, .9, d / 2, DRK); for (const [x, z, r] of [[-w * .24, -d * .2, .07], [w * .24, -d * .2, .085], [-w * .24, d * .22, .085], [w * .24, d * .22, .07]]) { b.cyl('metal', x, z, r, .9, .902, GRY, 18); b.cyl('gloss', x, z, r - .012, .902, .903, DRK, 18); } b.cyl('metal', w * .24, -d * .2, .085, .905, 1.01, STL, 18); },
  sink(b, w, d) { b.box('metal', -w / 2, .885, -d / 2, w / 2, .897, d / 2, STL); b.box('sinkin', -w / 2 + .04, .896, -d / 2 + .1, w / 2 - .22, .8985, d / 2 - .04, hex(0x7f8587)); b.cyl('metal', 0, -d / 2 + .05, .014, .89, 1.16, STL, 8); b.box('metal', -.012, 1.14, -d / 2 + .05, .012, 1.16, -d / 2 + .22, STL); b.cyl('metal', 0, -d / 2 + .21, .012, 1.08, 1.15, STL, 8); },
  fridge(b, w, d) { b.soft('panel', -w / 2 + .01, .03, -d / 2, w / 2 - .01, 1.86, d / 2 - .02, .012, hex(0xb9b5b3)); b.box('matte', -.004, .05, d / 2 - .021, .004, 1.84, d / 2 - .015, GRY); b.box('metal', -.05, .85, d / 2 - .02, -.03, 1.35, d / 2 + .01, STL); },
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
  basin(b, w, d) { b.soft('oak', -w / 2, .42, -d / 2, w / 2, .78, d / 2 - .02, .015, hex(0xa98b69)); b.box('lite', -w / 2, 1.1, -d / 2 + .004, w / 2, 1.115, -d / 2 + .03, W1); b.soft('ceramic', -w / 2, .78, -d / 2, w / 2, .86, d / 2, .025, WHT); b.box('sinkin', -w / 2 + .06, .8605, -d / 2 + .13, w / 2 - .06, .8625, d / 2 - .06, hex(0xc9cfd0)); b.cyl('metal', 0, -d / 2 + .07, .013, .86, 1.02, STL, 8); b.box('metal', -.012, 1, -d / 2 + .07, .012, 1.02, -d / 2 + .19, STL); b.box('mirror', -w / 2, 1.12, -d / 2 + .005, w / 2, 1.95, -d / 2 + .02, hex(0xdfe8ea)); },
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
  bay(b, w, d) { const WHT = hex(0xd8742a); b.box('gloss', -w / 2 + .05, .001, -d / 2 + .1, w / 2 - .05, .008, d / 2, hex(0xb9b6ae)); for (const x of [-w / 2, w / 2]) b.box('gloss', x - .05, .001, -d / 2, x + .05, .014, d / 2, WHT); b.box('gloss', -w / 2, .001, -d / 2, w / 2, .006, -d / 2 + .1, WHT); },
  car(b, w, d) { const c = hex(pick([0xd9dbdc, 0x2a2d31, 0x8a8f94, 0x7d1f1b, 0x2f4a6b, 0xeeeeea])); b.soft('gloss', -.92, .3, -2.25, .92, .88, 2.25, .12, c); b.soft('gloss', -.8, .84, -1.35, .8, 1.42, 1.15, .16, DRK); for (const x of [-.84, .84]) for (const z of [-1.4, 1.4]) { b.push([0, 1, -1, 0, x, z]); disc(b, 0, .32, .1, .31, DRK, 'matte'); disc(b, 0, .32, .11, .17, STL, 'metal'); b.pop(); b.push([0, -1, 1, 0, x, z]); disc(b, 0, .32, .1, .31, DRK, 'matte'); disc(b, 0, .32, .11, .17, STL, 'metal'); b.pop(); } },
  steps(b, w, d) { const n = 15; for (let i = 0; i < n; i++) { const z = d / 2 - (i + 1) * d / n; b.box('conc', -w * .42, 0, z, -w * .04, Math.min(2.6, (i + 1) * .17), z + d / n, CON); } b.box('metal', -w * .02, 0, -d / 2, 0, 1.1, d / 2, DRK); b.box('metal', -w * .46, 0, -d / 2, -w * .44, 1.1, d / 2, DRK); },
  grove(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .4, d / 2, hex(0xe4e1d8)); b.box('soil', -w / 2 + .1, .39, -d / 2 + .1, w / 2 - .1, .42, d / 2 - .1, hex(0x5c4a3a)); const nx = Math.max(1, Math.round(w / 3.2)), nz = Math.max(1, Math.round(d / 3)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) sapling(b, -w / 2 + (i + .5) * w / nx, .4, -d / 2 + (j + .5) * d / nz, 1); const m = Math.min(60, w * d * .7); for (let i = 0; i < m; i++) b.blob('leaf', (rnd() - .5) * (w - .7), .5, (rnd() - .5) * Math.max(.1, d - .7), .22 + rnd() * .14, pick(GRN)); },
  gdn(b, w, d) { F.grove(b, w, d); },
  lawn(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .02, d / 2, hex(0xd9d5ca)); b.box('f_grass', -w / 2 + .06, .015, -d / 2 + .06, w / 2 - .06, .035, d / 2 - .06, W1); },
  tbed(b, w, d) { F.grove(b, w, d); b.box('lite', -w / 2 - .012, .04, -d / 2 - .012, w / 2 + .012, .07, d / 2 + .012, W1); },
  ttree(b, w, d) { b.box('matte', -w / 2, 0, -d / 2, w / 2, .45, d / 2, hex(0xe4e1d8)); b.box('soil', -w / 2 + .1, .44, -d / 2 + .1, w / 2 - .1, .47, d / 2 - .1, hex(0x5c4a3a)); b.box('lite', -w / 2 - .012, .04, -d / 2 - .012, w / 2 + .012, .07, d / 2 + .012, W1); for (let i = 0; i < 18; i++) b.blob('leaf', (rnd() - .5) * (w - .6), .55, (rnd() - .5) * (d - .6), .24 + rnd() * .12, pick(GRN)); b.noclip++; b.cyl('oak', 0, 0, .12, .45, 2.7, hex(0x7a5c44), 12, .08); for (const a of [.6, 2.7, 4.6]) { b.push([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); b.poly('oak', [[-.03, 1.9, 0], [.03, 1.9, 0], [.75, 2.95, 0], [.7, 3, 0]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], hex(0x7a5c44)); b.pop(); } for (let i = 0; i < 34; i++) { const a = i * 2.4, q = 1.5 * Math.sqrt((i + .5) / 34); b.blob('leaf', Math.cos(a) * q, 2.75 + (1 - q / 1.6) * 1.2 + rnd() * .4, Math.sin(a) * q, .4 + rnd() * .16, pick(GRN)); } b.noclip--; },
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
function leafOf(b, a, w, fn, o = {}) { const m = b.m, g = new Batch(b.cut); g.noclip = b.noclip; g.oy = b.oy; g.m = [m[0], m[1], m[2], m[3], 0, 0]; fn(g); b.doors.push({ g: g.g, x: m[4], z: m[5], a: m[0] * m[3] - m[1] * m[2] < 0 ? a : -a, c: [m[4] + m[0] * (o.cx ?? w / 2), m[5] + m[1] * (o.cx ?? w / 2)], auto: !o.fix, vis: o.vis, near: o.near, sl: o.slide && [m[0] * o.slide, m[1] * o.slide] }); }
// 테라스·발코니로 나가는 미닫이 유리문: 폭 2.5m까지는 두 짝, 넘으면 네 짝(가운데 두 짝이 양옆으로 열린다). open: 열리는 자리(개구부 안쪽 cm)
export const slideOf = op => { const L = op[3] - op[2], n = L > 250 || op[9] === 2 ? 4 : 2, W = (L - 9) / n, a = 4.5; return { n, W, open: n === 4 ? [a + W, a + 3 * W] : op[9] === 0 ? [a, a + W] : [a + W, a + 2 * W] }; };
const FRM = hex(0x4a4642), DOORC = hex(0xeae4da), STEEL = hex(0x5a4d42);
let curt = 0;
export const OPX = {}; // remodel.js가 더하는 문·창: (b, op, 폭, 두께, 문 위 벽)
function opening(b, op, facK) {
  const [k, ax, q, r, b0, b1, side, he, sw] = op, L = (r - q) * CM, T = (b1 - b0) * CM, v = ax === 'v';
  // 지역 좌표: x=개구부를 따라, z=벽 두께 방향
  b.push(v ? [0, 1, 1, 0, b0 * CM, q * CM] : [1, 0, 0, 1, q * CM, b0 * CM]);
  if (facK === 'fac' && side !== '0') b.box(facK, -.02, -.28, side === '-' ? -.022 : T, L + .02, 0, side === '-' ? 0 : T + .022, W1); // 창 아래 슬래브 마구리
  const m = T / 2, lin = (y0, y1) => {
    const c = y1 >= Math.min(b.cut, H) - .001 ? 'cap' : 0, e = .02; b.box('wall', -e, y0, 0, L + e, y1, T, W1, c);
    if (side === '-') b.box(facK, -e, y0, -.022, L + e, y1, 0, W1, c); if (side === '+') b.box(facK, -e, y0, T, L + e, y1, T + .022, W1, c);
  };
  const frame = (y0, y1, n, slide) => {
    const FR = side === '0' || 'GSQ'.includes(k) ? FRM : hex(0xc9c1b5), z = side === '-' ? .06 : side === '+' ? T - .06 : m, t = .035;
    b.box('metal', 0, y0, z - .05, L, y0 + .05, z + .05, FR); b.box('metal', 0, y1 - .05, z - .05, L, y1, z + .05, FR);
    b.box('metal', 0, y0, z - .05, .045, y1, z + .05, FR); b.box('metal', L - .045, y0, z - .05, L, y1, z + .05, FR);
    for (let i = 0; i < n; i++) { const x0 = .02 + i * (L - .04) / n, x1 = .02 + (i + 1) * (L - .04) / n, zz = z + (slide ? (i % 2 ? .025 : -.025) : 0); if (i) b.box('metal', x0 - t / 2, y0, zz - .025, x0 + t / 2, y1, zz + .025, FR); b.box('glass', x0, y0 + .05, zz - .006, x1, y1 - .05, zz + .006, W1); }
  };
  const zr = side === '-' ? .02 : side === '+' ? T - .02 : m;
  if (op[9]?.win) OPX.win(b, op, L, T, lin); else if (OPX[k]) OPX[k](b, op, L, T, lin);
  else if (k === 'W' || k === 'F') { const wt = H - .08; lin(0, .06); lin(wt, H); frame(.06, wt, Math.max(2, Math.round(L / (k === 'F' ? 1.7 : 1.15))), 1); if (curt && side !== '0' && L > .9) { const zc = side === '-' ? T + .06 : -.06, sg = side === '-' ? 1 : -1, cw = Math.min(.42, L * .15); for (const e of [0, 1]) for (let i = 0, n = Math.round(cw / .05); i < n; i++) { const x = e ? L - (i + 1) * .05 : i * .05, dz = (i % 2) * .035 * sg; b.box('cloth', x, .015, Math.min(zc + dz - .02, zc + dz + .02), x + .052, H - .012, Math.max(zc + dz - .02, zc + dz + .02), hex(0xe4ddd0)); } } b.box('metal', 0, 1.08, zr - .012, L, 1.11, zr + .012, STL); }
  else if (k === 'K') { lin(0, 1.05); lin(2.1, H); frame(1.05, 2.1, Math.max(2, Math.round(L / .8)), 1); b.box('stone2', .01, 1.05, 0, L - .01, 1.07, T, STO); }
  else if (k === '~') { lin(0, .28); lin(2.25, H); frame(.28, 2.25, Math.max(2, Math.round(L / 1.05)), 1); b.box('stone2', .01, .28, 0, L - .01, .3, T, STO); }
  else if (k === 'Q') { lin(H - .12, H); frame(0, H - .12, Math.max(2, Math.round(L / 1.55))); }
  else if (k === 'v' || k === 'Y') { lin(2.12, H); for (const [p, q] of [[0, .05], [L - .05, L]]) b.box('metal', p, 0, 0, q, 2.12, T, hex(0x7d6850)); }
  else if (k === 'G') { lin(0, .06); lin(2.2, H); frame(.06, 2.2, Math.max(2, Math.round(L / 1)), 1); }
  else if (k === 'L') { lin(0, .1); lin(2.2, H); const z = m; for (let y = .14; y < 2.18; y += .085) b.poly('metal', [[0, y, z - .05], [0, y + .05, z + .05], [L, y + .05, z + .05], [L, y, z - .05]].map(p => [p[0], Math.min(p[1], b.cut), p[2]]), [0, .8, -.5], [[0, 0], [0, 1], [1, 1], [1, 0]], STL); for (const x of [0, L / 2 - .02, L - .04]) b.box('metal', x, .1, z - .055, x + .04, 2.2, z + .055, FRM); }
  else if (k === 'Z') { lin(2.3, H); b.box('metal', 0, 0, m - .04, L, .015, m + .04, FRM); b.box('metal', 0, 2.26, m - .05, L, 2.3, m + .05, FRM); // 접이문: 양 끝으로 접어 연 상태
    const p = Math.min(.55, L / 4); const pan = (g, x, w) => { g.box('glass', x, .05, -.008, x + w, 2.22, .008, W1); g.box('metal', x, .02, -.02, x + w, .06, .02, FRM); g.box('metal', x, 2.2, -.02, x + w, 2.25, .02, FRM); g.box('metal', x, .02, -.02, x + .035, 2.25, .02, FRM); g.box('metal', x + w - .035, .02, -.02, x + w, 2.25, .02, FRM); };
    leafOf(b, 0, L, g => { for (const e of L > 1.6 ? [0, 1] : [0]) for (let i = 0; i < 3; i++) { const x = .05 + i * .11, q = 1.25 * (i % 2 ? -1 : 1); g.push([e ? -1 : 1, 0, 0, 1, e ? L - x : x, m]); g.push([Math.cos(q), Math.sin(q), -Math.sin(q), Math.cos(q), 0, i % 2 ? p * .47 : -p * .47]); pan(g, 0, p); g.pop(); g.pop(); } }, { vis: 'open' });
    leafOf(b, 0, L, g => { const n = Math.max(2, Math.round(L / .7)); g.push([1, 0, 0, 1, 0, m]); for (let i = 0; i < n; i++) pan(g, .02 + i * (L - .04) / n, (L - .04) / n); g.pop(); }, { vis: 'shut' }); }
  else if (k === 'S') { lin(2.2, H); frame(.02, 2.2, 3, 1); }
  else if (k === 'T') {
    const h = Math.min(H - .1, 2.38), z = side === '-' ? .075 : side === '+' ? T - .075 : m, { n, W: Wc, open } = slideOf(op), W = Wc * CM, FR = hex(0x4f4841); lin(h, H);
    b.box('stone2', 0, 0, 0, L, .012, T, STO); b.box('metal', 0, .012, z - .065, L, .024, z + .065, FR); for (const q2 of [-.045, .045]) b.box('metal', .04, .024, z + q2 * .78 - .004, L - .04, .032, z + q2 * .78 + .004, STL);
    b.box('metal', 0, h - .05, z - .065, L, h, z + .065, FR); b.box('metal', 0, 0, z - .065, .045, h, z + .065, FR); b.box('metal', L - .045, 0, z - .065, L, h, z + .065, FR);
    const y0 = .034, y1 = h - .045, pan = (g, x, zz, grip) => { const e = .042; g.box('metal', x, y0, zz - .018, x + e, y1, zz + .018, FR); g.box('metal', x + W - e, y0, zz - .018, x + W, y1, zz + .018, FR); g.box('metal', x + e, y0, zz - .018, x + W - e, y0 + .06, zz + .018, FR); g.box('metal', x + e, y1 - .045, zz - .018, x + W - e, y1, zz + .018, FR); g.box('glass', x + e, y0 + .06, zz - .006, x + W - e, y1 - .045, zz + .006, W1); if (grip !== undefined) { const gx = x + (grip ? W - .021 : .021); for (const q2 of [-1, 1]) g.box('metal', gx - .009, .82, zz + q2 * .024 - .008, gx + .009, 1.22, zz + q2 * .024 + .008, STL); } };
    const zo = z + (side === '+' ? .035 : -.035), zi = z + (side === '+' ? -.035 : .035), cx = (open[0] + open[1]) / 2 * CM, left = n === 2 && op[9] === 0;
    for (const i of n === 4 ? [0, 3] : [left ? 1 : 0]) pan(b, .045 + i * W, zo);
    for (const [i, dir] of n === 4 ? [[1, -1], [2, 1]] : [left ? [0, 1] : [1, -1]]) { const x = .045 + i * W; b.push([1, 0, 0, 1, x, zi]); leafOf(b, 0, W, g => pan(g, 0, 0, n === 4 ? i === 1 : !left ? 0 : 1), { slide: dir * (W - .06), cx: cx - x, near: Math.max(1.5, W * n / 4 + .9) }); b.pop(); }
    if (curt && side !== '0' && n === 4) { const zc = side === '-' ? T + .06 : -.06, sg = side === '-' ? 1 : -1, cw = Math.min(.42, L * .13); for (const e of [0, 1]) for (let i = 0, c = Math.round(cw / .05); i < c; i++) { const x = e ? L - (i + 1) * .05 : i * .05, dz = (i % 2) * .035 * sg; b.box('cloth', x, .015, Math.min(zc + dz - .02, zc + dz + .02), x + .052, H - .012, Math.max(zc + dz - .02, zc + dz + .02), hex(0xe4ddd0)); } }
  }
  else if (k === 'P') { b.box('metal', 0, 2.1, 0, L, 2.16, T, STEEL); lin(2.16, H); for (const e of [0, 1]) { b.push([e ? -1 : 1, 0, 0, 1, e ? L - .03 : .03, m]); leafOf(b, 1.2, L / 2, g => { g.box('panel', 0, .01, -.022, L / 2 - .04, 2.09, .022, STEEL); g.box('glass', .15, 1.2, -.026, .35, 1.8, .026, W1); }); b.pop(); } }
  else if (k === 'B') { lin(2.1, H); const p = L / 2, a = .42; for (const e of [0, 1]) { b.push([e ? -1 : 1, 0, 0, 1, e ? L : 0, m]); leafOf(b, a, p, g => g.box('panel', 0, .02, -.015, p - .006, 2.08, .015, WHT), { fix: 1 }); b.pop(); } }
  else { // E·D·d 여닫이
    const D = k === 'E', h = 2.1; lin(h + .03, H); const c = D ? STEEL : k === 'd' ? hex(0xcfd3d2) : DOORC, fr = D ? FRM : WHT;
    b.box('panel', 0, 0, -.012, .035, h, T + .012, fr); b.box('panel', L - .035, 0, -.012, L, h, T + .012, fr); b.box('panel', 0, h, -.012, L, h + .035, T + .012, fr);
    if (D) b.box('stone2', .035, 0, 0, L - .035, .02, T, STO);
    const hs = he === '+' ? -1 : 1, s = sw === '+' ? 1 : -1, w = L - .08, z = sw === '+' ? T : 0, a = D ? 1.2 : 1.42;
    b.push([hs, 0, 0, s, he === '+' ? L - .04 : .04, z]); leafOf(b, a, w, g => { g.box('panel', 0, .012, -.02, w, h - .01, .02, c); if (op[9]?.in) g.box('panel', .001, .013, -.024, w - .001, h - .011, -.019, hex(0xd8d0be)); for (const q2 of [-1, 1]) { g.box('panel', w - .13, .98, q2 * .03 - .008, w - .03, 1, q2 * .03 + .008, STL); g.cyl('panel', w - .04, q2 * .025, .02, .96, 1.02, STL, 10); } });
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
function lift(b, s) {
  const [x, y, w, h, o] = s, sw = o === 'E' || o === 'W', W = (sw ? h : w) * CM, D = (sw ? w : h) * CM;
  b.push([...ROT[{ N: 'S', S: 'N', E: 'W', W: 'E' }[o]], (x + w / 2) * CM, (y + h / 2) * CM]); // 문은 +z
  const a = W / 2 - .18, c0 = -D / 2 + .3, c1 = D / 2 - .16;
  b.box('stone2', -a, 0, c0, a, .02, c1, hex(0x8f9290)); b.box('metal', -a, .02, c0, a, 2.2, c0 + .04, STL); b.box('metal', -a, .02, c0, -a + .04, 2.2, c1, STL); b.box('metal', a - .04, .02, c0, a, 2.2, c1, STL);
  b.box('mirror', -a + .1, .9, c0 + .04, a - .1, 1.9, c0 + .05, hex(0xdfe8ea)); b.box('metal', -a + .1, .8, c0 + .08, a - .1, .84, c0 + .12, STL);
  for (const [p, q] of [[-.55, -.004], [.004, .55]]) b.box('metal', p, 0, D / 2 + .02, q, 2.1, D / 2 + .06, hex(0xa87d55)); // 실내에서는 lift.js가 문이 움직이는 승강기를 세운다
  b.pop();
}
function railing(b, r, glass, h = 1.1) {
  const [x0, y0, x1, y1] = r.map(v => v * CM), v = Math.abs(x1 - x0) < Math.abs(y1 - y0), L = Math.hypot(x1 - x0, y1 - y0); if (L < .1) return;
  b.push(v ? [0, 1, 1, 0, x0, Math.min(y0, y1)] : [1, 0, 0, 1, Math.min(x0, x1), y0]);
  if (glass) { b.box('metal', 0, 0, -.04, L, .08, .04, FRM); b.box('glass', 0, .08, -.008, L, H - .08, .008, W1); b.box('metal', 0, H - .08, -.04, L, H, .04, FRM); const n = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) { const x = i * (L - .05) / n; b.box('metal', x, 0, -.045, x + .05, H, .045, FRM); } }
  else { b.box('fac', 0, -.02, -.06, L, .12, .06, W1); b.box('glass', 0, .12, -.008, L, h - .04, .008, W1); b.box('metal', 0, h - .04, -.025, L, h, .025, FRM); const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) { const x = i * (L - .03) / n; b.box('metal', x, .12, -.02, x + .03, h - .04, .02, FRM); } }
  b.pop();
}

// ── 출입구 ── (사진) 돌판과 구릿빛 세로 줄, 두 짝씩 열리는 유리문 옆의 호출기와 동·호 표지. 지하는 격자 무늬로 빛나는 천장 아래 돌 기둥과 무인택배함까지. u=문 가운데에서 벽을 따라, v=벽에서 바깥으로(m)
const signUV = i => { const c = i % 6, r = i / 6 | 0, k = 1 / 1024; return [(c * 160 + 2) * k, 1 - ((r + 1) * 208 - 2) * k, ((c + 1) * 160 - 2) * k, 1 - (r * 208 + 2) * k]; };
function portal(b, top, e, o, solid) {
  const w = e.w / 200, vm = e.ax === 'v', c0 = (e.a + e.w / 2) * CM, k0 = (e.k + e.s * 20) * CM + e.s * (e.off || 0), M = vm ? [0, 1, e.s, 0, k0, c0] : [1, 0, 0, e.s, c0, k0], fl = M[0] * M[3] - M[1] * M[2] < 0, dk = hex(0x2b2c2f), st = hex(0xf6efe4), Y1 = 2.6, S = [Math.min(3.5, e.side[0]), Math.min(3.5, e.side[1])], sg = S[1] >= S[0] ? 1 : -1, room = S[sg > 0 ? 1 : 0];
  const rc = (u0, v0, u1, v1) => { const a = apply(M, u0, v0), c = apply(M, u1, v1); return [Math.min(a[0], c[0]) * 100, Math.min(a[1], c[1]) * 100, Math.abs(a[0] - c[0]) * 100, Math.abs(a[1] - c[1]) * 100]; }, nc = f => { b.noclip++; f(); b.noclip--; };
  const plate = (i, u, v, W, h, y) => { const [a, c, d, f] = signUV(i), x0 = u - W / 2, x1 = u + W / 2; if (y + h > b.cut && !b.noclip) return; b.box('metal', x0 - .02, y - .02, v - .02, x1 + .02, y + h + .02, v - .003, dk); b.poly('sign', [[x0, y, v], [x1, y, v], [x1, y + h, v], [x0, y + h, v]], [0, 0, 1], fl ? [[d, c], [a, c], [a, f], [d, f]] : [[a, c], [d, c], [d, f], [a, f]], W1); };
  b.push(M);
  for (const q of [-1, 1]) { const L = S[q > 0 ? 1 : 0]; for (const u of [.42, .92, 1.9, 2.4, 3.3]) if (u < L - .1) b.box('brz', q * (w + u) - .028, .02, .015, q * (w + u) + .028, e.deep ? Y1 : 3.4, .036, W1); }
  if (room > .5) { const u = sg * (w + .24); b.box('metal', u - .1, 1.02, .02, u + .1, 1.5, .07, dk); b.box('gloss', u - .075, 1.27, .071, u + .075, 1.45, .074, hex(0x49657a)); for (let i = 0; i < 9; i++) b.box('metal', u - .055 + i % 3 * .045, 1.07 + (i / 3 | 0) * .05, .07, u - .025 + i % 3 * .045, 1.1 + (i / 3 | 0) * .05, .074, STL); }
  if (!e.deep) { // 1층: 얇은 처마와 표지
    if (o.ceiling) nc(() => { const d = e.D < .5 ? 2.4 : 1.5; b.box('metal', -w - Math.min(.8, S[0] + .15), 2.66, .01, w + Math.min(.8, S[1] + .15), 2.86, d, dk); b.box('lite', -w - .1, 2.645, .7, w + .1, 2.661, .75, W1); if (room > 1) plate(e.id, sg * (w + .72), .045, .46, .6, 1.5); else plate(e.id, 0, d + .02, .46, .6, 2.9); }); else if (room > 1) plate(e.id, sg * (w + .72), .045, .46, .6, .8);
    b.box('metal', -w + .3, .003, .28, w - .3, .036, 1.12, hex(0x8d8f90)); b.box('cloth', -w + .33, .004, .31, w - .33, .042, 1.09, hex(0x5d6063)); b.pop(); return; }
  // 지하: 돌 날개벽과 기둥
  const G = e.g, pil = (u0, v0, u1, v1) => { b.box('gran', u0, 0, v0, u1, Math.min(b.cut, Y1), v1, st, 'cap'); solid(rc(u0, v0, u1, v1)); for (const u of [u0 + (u1 - u0) * .33, u0 + (u1 - u0) * .67]) b.box('brz', u - .028, .02, v1, u + .028, Y1, v1 + .018, W1); const m = (v0 + v1) / 2; if (v1 - v0 > .8) for (const v of v1 - v0 > 2 ? [v0 + .7, v0 + 1.2, v1 - 1.2, v1 - .7] : [m - .2, m + .2]) for (const [a, c] of [[u0 - .018, u0], [u1, u1 + .018]]) b.box('brz', a, .02, v - .028, c, Y1, v + .028, W1); };
  if (G.wing) pil(...G.wing); if (G.pil) pil(...G.pil); const F = G.wing || G.pil; if (F && o.ceiling) nc(() => plate(e.id, (F[0] + F[2]) / 2, F[3] + .04, .5, .65, 1.5));
  if (G.lock) { const [u0, u1] = G.lock, n = 4, W = u1 - u0; b.box('matte', u0 - .04, 0, .03, u1 + .04, 2.1, .62, hex(0x17181a)); b.box('panel', u0, .06, .62, u1, 1.9, .635, hex(0xe6e4de)); b.box('gloss', u0 + .06, 1.05, .636, u0 + W / n - .04, 1.6, .65, hex(0x2f86b8)); b.box('lite', u0 + W - .32, 1.96, .621, u0 + W - .08, 2.0, .628, W1); for (let i = 0; i <= n; i++) b.box('metal', u0 + W * i / n - .004, .06, .635, u0 + W * i / n + .004, 1.9, .638, CHM); for (let j = 1; j < 6; j++) b.box('metal', u0 + W / n, .06 + j * .307, .635, u1, .066 + j * .307, .638, CHM); solid(rc(u0 - .04, 0, u1 + .04, .64)); }
  b.box('gloss', -w - .3, .001, .05, w + .3, .008, G.d + .2, hex(0xa9a49a)); // 문 앞의 밝은 바닥
  if (o.ceiling) nc(() => { const [a, c] = G.x, d = G.d; b.box('metal', a, Y1 + .02, 0, c, Y1 + .2, d, dk); b.box('metal', a - .5, Y1 + .24, 0, c + .5, Y1 + .32, d + .45, dk); const P = [[a, Y1 + .015, 0], [c, Y1 + .015, 0], [c, Y1 + .015, d], [a, Y1 + .015, d]]; b.poly('lat', P, [0, -1, 0], P.map(p => [p[0], p[2]]), W1); const nx = Math.round((c - a) / 1.2), nz = Math.round(d / 1.2); for (let i = 0; i <= nx; i++) { const u = a + (c - a) * i / nx; b.box('metal', u - .02, Y1 - .012, 0, u + .02, Y1 + .016, d, dk); } for (let j = 0; j <= nz; j++) { const v = d * j / nz; b.box('metal', a, Y1 - .012, v - .02, c, Y1 + .016, v + .02, dk); } for (const u of [a + .4, (a + c) / 2, c - .4]) for (const v of [.6, d - .3]) b.box('metal', u - .01, Y1 + .3, v - .01, u + .01, G.h, v + .01, STL); plate(23, w - .3, .06, .34, .16, 2.42); });
  b.pop();
}
// 지하주차장의 높은 천장: 배관과 전선 받침, 줄지은 등
function deep(b, top, p) {
  const h = p.hc, [x0, z0, x1, z1] = p.pk.map(v => v * CM), gr = hex(0x77736d), cut = p.inn; top.poly('conc', [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], gr); b.noclip++;
  const free = (x, z) => !cut.some(r => x > r[0] * CM - .3 && x < (r[0] + r[2]) * CM + .3 && z > r[1] * CM - .3 && z < (r[1] + r[3]) * CM + .3) && !(p.portal || []).some(e => { const [u, v] = e.uv(x, z); return u > e.g.x[0] - .7 && u < e.g.x[1] + .7 && v > -.3 && v < e.g.d + .7; });
  for (let x = x0 + 4; x < x1; x += 7.9) for (let z = z0; z < z1 - 1; z += 1) { b.box('conc', x - .2, h - .42, z, x + .2, h, Math.min(z1, z + 1), gr); } // 보
  for (const z of p.lane.map(v => v * CM)) { const run = (dz, y, r, k, c) => { let s = null; for (let x = x0; x <= x1 + .5; x += .5) { const on = x < x1 && free(x, z + dz); if (on && s === null) s = x; if (!on && s !== null) { if (x - s > 1) b.box(k, s, y - r, z + dz - r, Math.min(x, x1), y + r, z + dz + r, c); s = null; } } }; run(-1.5, h - .62, .06, 'metal', hex(0xb0b2b4)); run(-1.25, h - .6, .035, 'metal', hex(0x9b2f28)); run(1.35, h - .56, .05, 'metal', hex(0xb0b2b4)); run(1.75, h - .66, .13, 'metal', hex(0x8d9093)); for (let x = x0 + 2; x < x1 - 1; x += 3.95) if (free(x, z)) { b.box('metal', x - .72, h - .78, z - .05, x + .72, h - .74, z + .05, WHT); b.box('lite', x - .7, h - .8, z - .035, x + .7, h - .78, z + .035, W1); for (const q of [-.5, .5]) b.box('metal', x + q - .006, h - .74, z - .006, x + q + .006, h, z + .006, STL); } }
  b.noclip--;
}

// ── 동(또는 세대) 한 층 전체 ──
export { Batch, F as FURN, hex as HEX, plant, leafOf };
export function buildPlate(p, units, o) {
  seed = 7;
  H = p.H || 2.5; const cut = o.cut || H, b = new Batch(cut), fur = new Batch(cut), top = new Batch(99);
  // 5cm 격자: 충돌 판정과 바닥 음영에 함께 쓴다
  H = p.H || 2.5;
  const bb = p.bb || [0, 0, p.w * 100, p.h * 100], G = p.G || 5, px = 200 - Math.min(0, bb[0]), pz = 200 - Math.min(0, bb[1]), gw = Math.ceil((Math.max(p.w * 100, bb[2]) + px + 200) / G), gh = Math.ceil((Math.max(p.h * 100, bb[3]) + pz + 200) / G), wm = new Uint8Array(gw * gh), fm = new Float32Array(gw * gh);
  const fill = (a, r, v) => { const x0 = Math.max(0, Math.round((r[0] + px) / G)), y0 = Math.max(0, Math.round((r[1] + pz) / G)), x1 = Math.min(gw, Math.round((r[0] + r[2] + px) / G)), y1 = Math.min(gh, Math.round((r[1] + r[3] + pz) / G)); for (let y = y0; y < y1; y++) a.fill(v, y * gw + x0, y * gw + x1); };
  p.walls.forEach(r => fill(wm, r, 1)); p.ps.forEach(r => fill(wm, r, 1)); for (const q of p.ops) if ('F~LQWKY'.includes(q[0])) fill(wm, q[1] === 'h' ? [q[2], q[4], q[3] - q[2], q[5] - q[4]] : [q[4], q[2], q[5] - q[4], q[3] - q[2]], 1); for (const g of p.R) { const x = Math.min(g[0], g[2]), z = Math.min(g[1], g[3]); fill(wm, [x - 5, z - 5, Math.abs(g[2] - g[0]) + 10, Math.abs(g[3] - g[1]) + 10], 1); }
  for (const q of p.ops) if (q[0] === 'T') { const { open: [a, c] } = slideOf(q); for (const [u, v] of [[q[2], q[2] + a], [q[2] + c, q[3]]]) if (v - u > 2) fill(wm, q[1] === 'h' ? [u, q[4], v - u, q[5] - q[4]] : [q[4], u, q[5] - q[4], v - u], 1); }
  if (!p.solid) for (const g of p.rails || []) { const x = Math.min(g[0], g[2]), z = Math.min(g[1], g[3]); fill(wm, [x - 5, z - 5, Math.abs(g[2] - g[0]) + 10, Math.abs(g[3] - g[1]) + 10], 1); }
  const bm = p.solid ? new Uint8Array(gw * gh).fill(2) : null; if (bm) { for (const r of p.slab) fill(bm, [r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12], 0); for (const g of p.rails || []) { const x = Math.min(g[0], g[2]), z = Math.min(g[1], g[3]); fill(bm, [x - 6, z - 6, Math.abs(g[2] - g[0]) + 12, Math.abs(g[3] - g[1]) + 12], 3); } }
  const blocked = (x, z) => { const i = Math.round((x * 100 + px) / G), j = Math.round((z * 100 + pz) / G); return i < 0 || j < 0 || i >= gw || j >= gh ? 2 : wm[j * gw + i] || (bm ? bm[j * gw + i] : 0); };
  const ctx = { isWall: (x, z) => blocked(x, z) === 1, open: (x, z) => !!p.holes?.some(q => x * 100 > q[0] && x * 100 < q[0] + q[2] && z * 100 > q[1] && z * 100 < q[1] + q[3]) }; // 위가 뚫린 자리에는 천장등을 달지 않는다

  for (const r of p.walls) { b.box('wall', r[0] * CM, 0, r[1] * CM, (r[0] + r[2]) * CM, H, (r[1] + r[3]) * CM, W1, 'cap'); if (!r[4]) b.box('panel', r[0] * CM - .009, 0, r[1] * CM - .009, (r[0] + r[2]) * CM + .009, .075, (r[1] + r[3]) * CM + .009, MIL); }
  for (const r of p.ps) b.box('wall', r[0] * CM, 0, r[1] * CM, (r[0] + r[2]) * CM, H - .008, (r[1] + r[3]) * CM, W1, 'shaft');
  if (p.hall && o.ceiling) { // 승강기홀: 홀 쪽 벽면에 트래버틴 판, 천장에 검은 줄 홈
    const in1 = (x, z) => p.hall.some(q => x > q[0] && x < q[0] + q[2] && z > q[1] && z < q[1] + q[3]), S = 8;
    for (const [x, z, w, h] of [...p.walls, ...p.ps]) for (const [v, len, c, sg] of [[0, w, z + h, 1], [0, w, z, -1], [1, h, x + w, 1], [1, h, x, -1]]) { const n = Math.max(1, Math.round(len / S)), d = len / n; let s0 = -1; for (let i = 0; i <= n; i++) { const m = (i + .5) * d, on = i < n && [5, 14, 23].some(k => v ? !blocked((c + sg * 5) * CM, (z + m) * CM) && in1(c + sg * k, z + m) : !blocked((x + m) * CM, (c + sg * 5) * CM) && in1(x + m, c + sg * k)); if (on && s0 < 0) s0 = i; if (!on && s0 >= 0) { const a = s0 * d, e = i * d, c0 = Math.min(c, c + sg * 1.3) * CM, c1 = Math.max(c, c + sg * 1.3) * CM; v ? b.box('trav', c0, 0, (z + a) * CM, c1, H - .012, (z + e) * CM, W1) : b.box('trav', (x + a) * CM, 0, c0, (x + e) * CM, H - .012, c1, W1); s0 = -1; } } } }
  const base = -.28;
  for (const r of p.pier || []) { fill(wm, r, 1); if (!o.ceiling) b.box('gran', r[0] * CM, 0, r[1] * CM, (r[0] + r[2]) * CM, H, (r[1] + r[3]) * CM, W1, 'cap'); } // 필로티 돌 기둥: 걸을 때는 단지 모형이 그린다
  for (const e of p.portal || []) portal(b, top, e, o, r => fill(wm, r, 1));
  if (o.ceiling && p.hc) deep(b, top, p);
  if (p.clad) { // 바깥 공기에 닿는 벽면에 외장판. 하늘이 열린 테라스가 있으면 천장 위 지붕까지 막아 준다
    const CK = p.cladk || 'fac', inner = p.inn || [...p.roof, ...(p.voids || [])], inn = (x, z) => { for (const q of inner) if (x > q[0] - .3 && x < q[0] + q[2] + .3 && z > q[1] - .3 && z < q[1] + q[3] + .3) return true; return false; }, S = 12, tall = o.ceiling && (p.out.length || p.tall), top0 = p.tall || o.band || 3.07, nw = p.walls.length, nc = p.nc ?? 1e9;
    const opr = p.ops.map(q => q[1] === 'h' ? [q[2], q[4], q[3] - q[2], q[5] - q[4]] : [q[4], q[2], q[5] - q[4], q[3] - q[2]]);
    [...p.walls, ...(tall ? opr : [])].forEach(([x, z, w, h], k) => { if (k >= nc && k < nw) return; for (const [v, len, c, sg] of [[0, w, z + h, 1], [0, w, z, -1], [1, h, x + w, 1], [1, h, x, -1]]) { const n = Math.max(1, Math.round(len / S)), d = len / n; let s0 = -1; for (let i = 0; i <= n; i++) { const m = (i + .5) * d, out = i < n && !(v ? inn(c + sg * 5, z + m) : inn(x + m, c + sg * 5)); if (out && s0 < 0) s0 = i; if (!out && s0 >= 0) { const a = s0 * d - (s0 ? 0 : .2), e = i * d + (i === n ? .2 : 0), c0 = Math.min(c, c + sg * 2), c1 = Math.max(c, c + sg * 2), Q = v ? [c0, z + a, c1, z + e] : [x + a, c0, x + e, c1], put = (y0, y1, cp) => b.box(CK, Q[0] * CM, y0, Q[1] * CM, Q[2] * CM, y1, Q[3] * CM, W1, cp); if (e - a > 2) { if (k < nw) put(0, H, 'cap'); if (tall) { b.noclip++; put(H, top0); b.noclip--; } } s0 = -1; } } } });
    if (tall) { b.noclip++; for (const r of [...p.walls, ...opr]) b.box('wall', r[0] * CM, H, r[1] * CM, (r[0] + r[2]) * CM, top0, (r[1] + r[3]) * CM, W1); b.noclip--; } }
  for (const r of p.slab) b.box('fac', r[0] * CM, base, r[1] * CM, (r[0] + r[2]) * CM, -.006, (r[1] + r[3]) * CM, W1, 'conc');
  const facade = (y0, y1) => { for (const [s, a, c, l] of p.fac) { const t = .022, A = a * CM - t, C = c * CM + t, L = l * CM; if (s === 'N') b.box('fac', A, y0, L - t, C, y1, L, W1, 'cap'); if (s === 'S') b.box('fac', A, y0, L, C, y1, L + t, W1, 'cap'); if (s === 'W') b.box('fac', L - t, y0, A, L, y1, C, W1, 'cap'); if (s === 'E') b.box('fac', L, y0, A, L + t, y1, C, W1, 'cap'); } };
  facade(-.28, H);
  curt = o.ceiling ? 1 : 0; for (const q of p.ops) if (q[0] !== 'Y' || !o.ceiling) opening(b, q, 'fac');
  for (const g of p.g) railing(b, g, 1);
  for (const g of p.R) railing(b, g, 0, p.tr ? 1.2 : 1.1);
  for (const s of p.st) stairs(b, s, (o.up || 3.05) / 2, (o.dn || 3.05) / 2, o.ceiling);
  if (o.ceiling) for (const s of p.st) { // 걸어서 오르내릴 때 보이는 위·아래층 계단실 벽
    const R = [s[0] - 30, s[1] - 30, s[0] + s[2] + 30, s[1] + s[3] + 30], up = o.up || 3.05, dn = o.dn || 3.05; b.noclip++;
    for (const q of [...p.walls, ...p.ops.map(q => q[1] === 'h' ? [q[2], q[4], q[3] - q[2], q[5] - q[4]] : [q[4], q[2], q[5] - q[4], q[3] - q[2]])]) { const x0 = Math.max(q[0], R[0]), y0 = Math.max(q[1], R[1]), x1 = Math.min(q[0] + q[2], R[2]), y1 = Math.min(q[1] + q[3], R[3]); if (x1 - x0 < 4 || y1 - y0 < 4) continue; b.box('wall', x0 * CM, H, y0 * CM, x1 * CM, up + 2.5, y1 * CM, W1); b.box('wall', x0 * CM, -dn, y0 * CM, x1 * CM, 0, y1 * CM, W1); }
    const x0 = s[0] * CM, z0 = s[1] * CM, x1 = x0 + s[2] * CM, z1 = z0 + s[3] * CM, e = .02; for (const [ya, yb] of [[H, up + 2.45], [-dn - .05, -.02]]) for (const q of [[x0 - e - .03, z0 - e, x0 - e, z1 + e], [x1 + e, z0 - e, x1 + e + .03, z1 + e], [x0 - e, z0 - e - .03, x1 + e, z0 - e], [x0 - e, z1 + e, x1 + e, z1 + e + .03]]) b.box('wall', q[0], ya, q[1], q[2], yb, q[3], W1);
    b.box('ceil', s[0] * CM, up + 2.4, s[1] * CM, (s[0] + s[2]) * CM, up + 2.45, (s[1] + s[3]) * CM, W1); b.noclip--; }
  if (!o.ceiling) for (const s of p.ev) lift(b, s);
  const flat = (k, r, y, col) => { const x0 = r[0] * CM, z0 = r[1] * CM, x1 = x0 + r[2] * CM, z1 = z0 + r[3] * CM; b.poly(k, [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], [0, 1, 0], [[x0, z0], [x0, z1], [x1, z1], [x1, z0]], col); };
  for (const [m, , rs, po] of p.fl) if (!po || !o.ceiling) for (const r of rs) flat('f_' + m, r, p.sg ? .018 : 0); for (const k of p.gk || []) flat('f_' + k[5], k.slice(1, 5), 0);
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
    if (u.deco) { for (const r of u.bk) fill(wm, tr(r), 1); if (o.ceiling) top.push([M[0], M[1], M[2], M[3], M[4] * CM, M[5] * CM]); u.deco(fur, o.ceiling ? top : null, !!o.ceiling); if (o.ceiling) top.pop(); }
    fur.pop();
    const c = p => apply(M, p[1], p[2]).map(v => v * CM), lab = [];
    for (const r of rooms) { const m = r.r.reduce((a, q) => q[2] * q[3] > a[2] * a[3] ? q : a); r.c = [(m[0] + m[2] / 2) * CM, (m[1] + m[3] / 2) * CM]; if (!r.n.includes('거실')) lab.push([r.n, ...r.c]); }
    u.t.forEach(t => lab.push([t[0], ...c(t)])); u.x.forEach(e => { if (u.x.some(o => o !== e && o[0] === e[0] && o[3] * o[4] > e[3] * e[4] && o[1] < e[1] + e[3] + 3 && e[1] < o[1] + o[3] + 3 && o[2] < e[2] + e[4] + 3 && e[2] < o[2] + o[4] + 3)) return; const q = tr(e.slice(1, 5)); lab.push([e[0], (q[0] + q[2] / 2) * CM, (q[1] + q[3] / 2) * CM]); }); u.z.forEach(e => { const q = tr(e.slice(1, 5)); lab.push([e[0], (q[0] + q[2] / 2) * CM, (q[1] + q[3] / 2) * CM]); });
    const out = []; for (const e of u.x) { const q = tr(e.slice(1, 5)), g = out.find(o => o.k === e[0] && o.r.some(z => z[0] < q[0] + q[2] + 3 && q[0] < z[0] + z[2] + 3 && z[1] < q[1] + q[3] + 3 && q[1] < z[1] + z[3] + 3)); if (g) g.r.push(q); else out.push({ k: e[0], r: [q] }); } // 바깥 공간: 이어진 바닥끼리 한 곳으로 센다
    for (const o of out) { const same = out.filter(q => q.k === o.k), m = o.r.reduce((a, q) => q[2] * q[3] > a[2] * a[3] ? q : a); o.n = same.length > 1 ? `${o.k} ${same.indexOf(o) + 1}` : o.k; o.a = o.r.reduce((s, q) => s + q[2] * q[3] / 1e4, 0); o.c = [(m[0] + m[2] / 2) * CM, (m[1] + m[3] / 2) * CM]; }
    const main = u.t.find(t => t[0].includes('거실')) || [0, u.w / 2, u.h / 2]; U.push({ t, i: ui, own: !!u.deco, rooms, out, lab, c: c(main) });
  });
  for (const f of p.f) { furn(fur, f, ctx); if (f[0] !== 'lawn') fill(fm, f.slice(1, 5), .7); }
  if (o.ceiling) { const hole = (x, z) => p.holes?.some(q => x > q[0] && x < q[0] + q[2] && z > q[1] && z < q[1] + q[3]); for (const r of p.cl || p.roof || p.slab) { const x0 = r[0] * CM, z0 = r[1] * CM, x1 = x0 + r[2] * CM, z1 = z0 + r[3] * CM; top.poly(r[4] || 'ceil', [[x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); }
    const spot = (x, z) => { top.box('metal', x - .055, H - .012, z - .055, x + .055, H - .001, z + .055, WHT); top.box('lite', x - .035, H - .016, z - .035, x + .035, H - .011, z + .035, W1); };
    for (const u of U) if (!u.own) for (const r of u.rooms) if (!r.k && !r.v) { const big = r.n.includes('거실') ? r.r.reduce((a, q) => q[2] * q[3] > a[2] * a[3] ? q : a) : null; for (const q of r.r) {
      if (q[2] < 70 || q[3] < 70) continue; const x0 = q[0] * CM, z0 = q[1] * CM, x1 = x0 + q[2] * CM, z1 = z0 + q[3] * CM;
      if ((q === big || r.n === '침실1') && q[2] > 240 && q[3] > 240 && !p.holes?.some(z => q[0] < z[0] + z[2] - 5 && z[0] < q[0] + q[2] - 5 && q[1] < z[1] + z[3] - 5 && z[1] < q[1] + q[3] - 5)) { const w = q === big ? .55 : .4, y = H - .11; for (const [a, c, d, e] of [[x0, z0, x1, z0 + w], [x0, z1 - w, x1, z1], [x0, z0 + w, x0 + w, z1 - w], [x1 - w, z0 + w, x1, z1 - w]]) top.box('ceil', a, y, c, d, H - .003, e, W1); const i = w + .004; for (const [a, c, d, e] of [[x0 + i, z0 + i, x1 - i, z0 + i + .03], [x0 + i, z1 - i - .03, x1 - i, z1 - i], [x0 + i, z0 + i, x0 + i + .03, z1 - i], [x1 - i - .03, z0 + i, x1 - i, z1 - i]]) top.box('lite', a, H - .05, c, d, H - .02, e, W1); }
      const nx = Math.max(1, Math.round(q[2] / 170)), nz = Math.max(1, Math.round(q[3] / 170)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (!hole(q[0] + (i + .5) * q[2] / nx, q[1] + (j + .5) * q[3] / nz)) spot((q[0] + (i + .5) * q[2] / nx) * CM, (q[1] + (j + .5) * q[3] / nz) * CM); } }
    for (const q of p.hall || []) if (q[2] > 90 && q[3] > 90) { const v = q[3] > q[2], L = (v ? q[3] : q[2]) * CM, W = (v ? q[2] : q[3]) * CM, x0 = q[0] * CM, z0 = q[1] * CM, B = (k, a0, w0, a1, w1, y0, y1, col) => v ? top.box(k, x0 + w0, y0, z0 + a0, x0 + w1, y1, z0 + a1, col) : top.box(k, x0 + a0, y0, z0 + w0, x0 + a1, y1, z0 + w1, col); for (const t of W > 1.7 ? [.3, .7] : [.5]) { B('metal', .12, W * t - .03, L - .12, W * t + .03, H - .006, H - .001, hex(0x14120f)); for (let a = .5; a < L - .3; a += 1.15) B('lite', a - .035, W * t - .022, a + .035, W * t + .022, H - .012, H - .005, W1); } }
    for (const [m, , rs] of p.fl) if (rs !== p.hall && m !== 'deck' && m !== 'park' && m !== 'pvs') for (const q of rs) if (q[2] > 100 && q[3] > 100) for (let x = q[0] + 90; x < q[0] + q[2] - 40; x += 260) for (let z = q[1] + 70; z < q[1] + q[3] - 40; z += 260) top.box('lite', x * CM - .1, H - .02, z * CM - .1, x * CM + .1, H - .002, z * CM + .1, W1); }
  return { lux: p.units.map(q => units[q[0]].lux).find(Boolean), doors: b.doors, arch: b.g, furn: fur.g, top: top.g, units: U, blocked, ao: aoMap(wm, fm, gw, gh), grid: { gw, gh, G, px, pz } };
}

// ── 복층 세대: 아래·위 층을 포개고 계단으로 잇는다. 뚫린 자리는 위층 도면의 빈 방(오픈·계단) ──
const cutOut = (r, [a, b, c, e]) => { const [x, y, w, d] = r, X0 = Math.max(x, a), Y0 = Math.max(y, b), X1 = Math.min(x + w, a + c), Y1 = Math.min(y + d, b + e); return X1 - X0 < .5 || Y1 - Y0 < .5 ? [r] : [[x, y, w, Y0 - y], [x, Y1, w, y + d - Y1], [x, Y0, X0 - x, Y1 - Y0], [X1, Y0, x + w - X1, Y1 - Y0]].filter(q => q[2] > .5 && q[3] > .5); };
function lay(A, B, y) { for (const k in B) { const a = A[k] || (A[k] = { p: [], n: [], u: [], c: [], i: [] }), g = B[k], s = a.p.length / 3; for (let i = 0; i < g.p.length; i++) a.p.push(i % 3 === 1 ? g.p[i] + y : g.p[i]); for (const q of ['n', 'u', 'c']) for (const v of g[q]) a[q].push(v); for (const v of g.i) a.i.push(v + s); } }
export function buildDuplex(P1, P2, units, o, FH, up) { // up: 위층을 보는 중
  const holes = P2.voids, st = P1.steps, N = st.reduce((a, s) => a + s[5], 0) + 1, r = FH / N, sub = R => holes.reduce((L, h) => L.flatMap(q => cutOut(q, h)), R), W = o.ceiling;
  const A = buildPlate({ ...P1, H: W ? 2.5 : up ? 2.82 : 2.5, cl: sub(P1.roof || P1.slab), holes }, units, W ? { ...o, band: 2.82 } : up ? { cut: 2.82 } : o), B = W || up ? buildPlate({ ...P2, H: 2.5, cl: [...(P2.roof || P2.slab), ...holes] }, units, o) : null; H = 2.5;
  const s = new Batch(W || up ? 99 : o.cut || 99), tone = hex(0xf3f0ea); let k = 0; const inSt = (x, z) => st.findIndex(q => x > q[0] && x < q[0] + q[2] && z > q[1] && z < q[1] + q[3]);
  st.forEach(([x, y, w, h, d, n], si) => {
    for (let i = 0; i < n; i++) { const Y = (k + i + 1) * r, a = i / n, c = (i + 1) / n, q = d === 'L' ? [x, y, x + w, y + h] : d === 'N' ? [x, y + h * (1 - c), x + w, y + h * (1 - a)] : d === 'S' ? [x, y + h * a, x + w, y + h * c] : d === 'E' ? [x + w * a, y, x + w * c, y + h] : [x + w * (1 - c), y, x + w * (1 - a), y + h]; const e = q.map(v => v * CM); s.box('wall', e[0], 0, e[1], e[2], Y - .04, e[3], tone); s.box('oak', e[0], Y - .04, e[1], e[2], Y, e[3], WAL); s.box('lite', e[0] + .03, Y - .052, e[1] + .03, e[2] - .03, Y - .046, e[3] - .03, W1); }
    if (d !== 'L') for (const sd of [-1, 1]) { // 벽이 없는 쪽에만 유리 난간
      const v = d === 'N' || d === 'S', cx = x + w / 2, cz = y + h / 2, ox = v ? cx + sd * (w / 2 + 10) : cx, oz = v ? cz : cz + sd * (h / 2 + 10), j = inSt(ox, oz); if (A.blocked(ox * CM, oz * CM) || A.blocked((ox + (v ? sd * 6 : 0)) * CM, (oz + (v ? 0 : sd * 6)) * CM) || (j >= 0 && j < si)) continue;
      const L = v ? [ox - sd * 8, d === 'N' ? y + h : y] : [d === 'E' ? x : x + w, oz - sd * 8], M = v ? [L[0], d === 'N' ? y : y + h] : [d === 'E' ? x + w : x, L[1]], h0 = (k + .6) * r, h1 = (k + n + .6) * r, Q = (mt, a0, a1, off, c) => { const P = [[L[0] * CM + (v ? off : 0), h0 + a0, L[1] * CM + (v ? 0 : off)], [M[0] * CM + (v ? off : 0), h1 + a0, M[1] * CM + (v ? 0 : off)], [M[0] * CM + (v ? off : 0), h1 + a1, M[1] * CM + (v ? 0 : off)], [L[0] * CM + (v ? off : 0), h0 + a1, L[1] * CM + (v ? 0 : off)]], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; s.poly(mt, P, v ? [1, 0, 0] : [0, 0, 1], U, c); s.poly(mt, P.slice().reverse(), v ? [-1, 0, 0] : [0, 0, -1], U, c); };
      Q('glass', .1, .86, 0, W1); for (const f of [-.022, .022]) Q('metal', .86, .91, f, BRZ); const T = (a, b2) => [L, M].map(([p, q], i) => [[(p * CM) + (v ? a : 0), (i ? h1 : h0) + .91, (q * CM) + (v ? 0 : a)], [(p * CM) + (v ? b2 : 0), (i ? h1 : h0) + .91, (q * CM) + (v ? 0 : b2)]]); const t = T(-.022, .022), P = [t[0][0], t[0][1], t[1][1], t[1][0]]; for (const O of [P, P.slice().reverse()]) s.poly('metal', O, [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], BRZ);
    } k += n; });
  if (W || up) { for (const [x, y, w, h] of holes) { const a = x * CM, c = y * CM, e = (x + w) * CM, g = (y + h) * CM, t = .014, y0 = W ? 2.5 : 2.82; for (const q of [[a, c, e, c + t], [a, g - t, e, g], [a, c, a + t, g], [e - t, c, e, g]]) s.box('wall', q[0], y0, q[1], q[2], FH - .002, q[3], tone); } }
  if (W) { const [x, y, w, h] = holes.reduce((a, q) => q[2] * q[3] > a[2] * a[3] ? q : a), cx = (x + w / 2) * CM, cz = (y + h / 2) * CM; s.cyl('metal', cx, cz, .22, FH + 2.44, FH + 2.5, BRZ, 24); [[0, 0, 3.05], [.34, .12, 2.75], [-.3, .2, 3.4], [.1, -.34, 3.7], [-.16, -.22, 2.95], [.26, .36, 3.95]].forEach(([p, q, t]) => { s.cyl('metal', cx + p, cz + q, .004, t + .22, FH + 2.46, CHM, 5); s.cyl('lamp', cx + p, cz + q, .085, t, t + .22, hex(0xffe9c8), 18, .06); s.cyl('metal', cx + p, cz + q, .062, t + .22, t + .25, BRZ, 18); }); }
  lay(A.furn, s.g, 0); if (B) { lay(A.arch, B.arch, FH); lay(A.furn, B.furn, FH); lay(A.top, B.top, FH); }
  const step = (x, z, cur) => { let k = 0, m = null; for (const [a, b, w, h, d, n] of st) { if (x >= a - 5 && x <= a + w + 5 && z >= b - 5 && z <= b + h + 5) { const u = d === 'N' ? (b + h - z) / h : d === 'S' ? (z - b) / h : d === 'E' ? (x - a) / w : (a + w - x) / w, q = (k + (d === 'L' ? 1 : Math.min(1, Math.max(0, u)) * n + .5)) * r; if (m === null || Math.abs(q - cur) < Math.abs(m - cur)) m = q; } k += n; } return m; }, rails = P2.rails;
  const at = (x, z, cur) => { const X = x * 100, Z = z * 100, q = step(X, Z, cur); if (q !== null && Math.abs(q - cur) < .5) return q; if (cur < .5) return q !== null || A.blocked(x, z) ? null : 0; if (cur > FH - .5) return B.blocked(x, z) || holes.some(h => X > h[0] && X < h[0] + h[2] && Z > h[1] && Z < h[1] + h[3]) || rails.some(h => X > Math.min(h[0], h[2]) - 8 && X < Math.max(h[0], h[2]) + 8 && Z > Math.min(h[1], h[3]) - 8 && Z < Math.max(h[1], h[3]) + 8) ? null : FH; return null; };
  const out = { ...A, bA: A.blocked, bB: B?.blocked, doors: B ? (up && !W ? B.doors : [...A.doors, ...B.doors.map(d => ({ ...d, y: FH }))]) : A.doors, units: B ? [...A.units, ...B.units] : A.units, FH, cur: 0 }; if (up && !W) out.doors = [...A.doors, ...B.doors.map(d => ({ ...d, y: FH }))];
  if (W) { out.at = at; out.blocked = (x, z) => at(x, z, out.cur) === null; out.floor = (x, z) => { const v = at(x, z, out.cur); if (v !== null) out.cur = v; return out.cur; }; } return out;
}

// 벽·가구 밑동이 바닥에 드리우는 음영을 미리 계산
function aoMap(wm, fm, w, h) {
  const blur = (src, r) => { let a = Float32Array.from(src), b = new Float32Array(w * h); for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / (2 * r + 1); } } } return a; };
  const A = blur(wm, 6), B = blur(wm, 2), C = blur(fm, 2), o = new Uint8Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = 255 * Math.max(.3, 1 - .55 * A[i] - .25 * B[i] - .42 * C[i]);
  return o;
}
