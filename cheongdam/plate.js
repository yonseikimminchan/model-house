// 층 평면: 그 층에 있는 세대들과 승강기홀을 한 장으로 잇는다(cm, 동 좌표)
import { OPS, rectOf } from './build.js';
import * as S from './site.js';
import D from './data.js';
const UN = D.units, FL = { '+': 1, '-': -1 };
export const M = L => { const u = UN[L[1]], m = OPS[L[2]](u.w, u.h); return [m[0], m[1], m[2], m[3], m[4] + L[3], m[5] + L[4]]; };
export const opRect = o => o[1] === 'h' ? [o[2], o[4], o[3] - o[2], o[5] - o[4]] : [o[4], o[2], o[5] - o[4], o[3] - o[2]];
export function opT(m, o) { // 개구부를 뒤집거나 돌린다: 바깥쪽·경첩·여는 쪽 부호도 함께
  const r = rectOf(m, opRect(o)), h = o[1] === 'h', al = h ? [m[0], m[1]] : [m[2], m[3]], ac = h ? [m[2], m[3]] : [m[0], m[1]], H = Math.abs(al[0]) > .5, sl = H ? al[0] : al[1], sc = H ? ac[1] : ac[0], fl = (s, k) => FL[s] ? (FL[s] * k > 0 ? '+' : '-') : s;
  return H ? [o[0], 'h', r[0], r[0] + r[2], r[1], r[1] + r[3], fl(o[6], sc), fl(o[7], sl), fl(o[8], sc), ...o.slice(9)] : [o[0], 'v', r[1], r[1] + r[3], r[0], r[0] + r[2], fl(o[6], sc), fl(o[7], sl), fl(o[8], sc), ...o.slice(9)];
}
const BALC = { '103-3': [3, 6], '103-4': [3, 6, 9] }; // 개방형 발코니가 붙은 세대(303·603호, 304·604·904호)
export const hasBal = (b, i, f) => !!BALC[`${b}-${i}`]?.includes(f);
for (const [t, w] of [['84C', 'h'], ['84B', 'v']]) { // 발코니가 있는 변형: 침실2 창이 드나드는 유리문이 된다
  const u = UN[t], [x, y, W, H] = u.bal, j = u.ops.findIndex(o => o[0] === 'W' && o[1] === w && (w === 'h' ? o[2] > x - 30 && o[3] < x + W + 30 && o[6] === '+' : o[2] > y - 30 && o[3] < y + H + 30)); const ops = u.ops.map((o, i) => i === j ? ['T', ...o.slice(1, 9), 1] : o); UN[t + '@'] = { ...u, ops, x: [['개방형 발코니', x, y, W, H, 'tile']], rail: w === 'h' ? [[x, y, x, y + H], [x + W, y, x + W, y + H], [x, y + H, x + W, y + H]] : [[x, y, x + W, y], [x, y + H, x + W, y + H], [x, y, x, y + H]] };
}
const slabOf = u => [...u.walls, ...u.shafts, ...u.rooms.filter(r => r.m !== 'void').flatMap(r => r.r), ...u.ops.map(opRect)];
const railsOf = (u, m) => u.rail.map(g => { const a = rectOf(m, [Math.min(g[0], g[2]), Math.min(g[1], g[3]), Math.abs(g[2] - g[0]), Math.abs(g[3] - g[1])]); return [a[0], a[1], a[0] + a[2], a[1] + a[3]]; });
// 외곽선만 남긴 빈 집: 펜트하우스가 평면이 있는 라인 위에 놓일 때 쓴다
const cut = ([x, y, w, d], [a, b, c, e]) => { const X0 = Math.max(x, a), Y0 = Math.max(y, b), X1 = Math.min(x + w, a + c), Y1 = Math.min(y + d, b + e); return X1 - X0 < .5 || Y1 - Y0 < .5 ? [[x, y, w, d]] : [[x, y, w, Y0 - y], [x, Y1, w, y + d - Y1], [x, Y0, X0 - x, Y1 - Y0], [X1, Y0, x + w - X1, Y1 - Y0]].filter(q => q[2] > .5 && q[3] > .5); };
function shell(t) {
  const k = t + '~'; if (UN[k]) return k; const u = UN[t], O = u.ol.map(p => [p[0] * 100, p[1] * 100]), T = 25, n = O.length, W = [], ins = (x, y) => S.inP(O, x, y), ops = [];
  for (let i = 0; i < n; i++) { const a = O[i], c = O[(i + 1) % n], h = Math.abs(a[1] - c[1]) < 1, lo = h ? Math.min(a[0], c[0]) : Math.min(a[1], c[1]), hi = h ? Math.max(a[0], c[0]) : Math.max(a[1], c[1]), p = h ? a[1] : a[0], m = (lo + hi) / 2, s = (h ? ins(m, p + 3) : ins(p + 3, m)) ? 0 : -T, z = h ? [lo, p + s, hi - lo, T] : [p + s, lo, T, hi - lo]; W.push(z); for (const o of u.ops) if ('FWKLE'.includes(o[0]) && (o[1] === 'h') === h && o[2] > lo - 5 && o[3] < hi + 5 && Math.abs((o[4] + o[5]) / 2 - p) < 45) ops.push([o[0], o[1], o[2], o[3], p + s, p + s + T, o[6], '-', '-']); }
  const X = [...new Set(O.flatMap(p => [p[0] - T, p[0], p[0] + T]))].sort((a, c) => a - c), Y = [...new Set(O.flatMap(p => [p[1] - T, p[1], p[1] + T]))].sort((a, c) => a - c), R = [], inW = (x, y) => W.some(q => x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3]);
  for (let j = 0; j + 1 < Y.length; j++) { let s = -1; for (let i = 0; i < X.length; i++) { const on = i + 1 < X.length && ins((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2) && !inW((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2); if (on && s < 0) s = i; if (!on && s >= 0) { R.push([X[s], Y[j], X[i] - X[s], Y[j + 1] - Y[j]]); s = -1; } } }
  let L = W; for (const o of ops) L = L.flatMap(w => cut(w, opRect(o))); UN[k] = { ...u, walls: L, shafts: [], ops, rooms: [{ n: '평면 자료 대기', m: 'conc2', r: R, a: R.reduce((a, q) => a + q[2] * q[3], 0) / 1e4 }], f: [], x: [], z: [], k: [], rail: [], st: [], t: [], sh: 1 }; return k;
}
export const typeAt = (b, i, f) => { const L = S.DATA.B[b].L.find(l => l[0] === i), q = S.partAt(b, i, f); if (q?.k === 3) return S.PHT[q.t].pl[f][0]; if (q?.k === 1 && !UN[L[1]].sh) return shell(L[1]); return hasBal(b, i, f) ? L[1] + '@' : L[1]; };
// 그 층에서 라인 자리에 놓이는 평면: [호, 타입, 방향, X, Z]. 펜트하우스는 제 자리를 따로 갖는다
export const placeOf = (b, L, f) => { const q = S.partAt(b, L[0], f); return q?.k === 3 ? [L[0], ...S.PHT[q.t].pl[f]] : [L[0], typeAt(b, L[0], f), ...L.slice(2, 5)]; };
// 복층 200: 아래층 계단 자리에 꺾인 계단을 놓고, 위층 바닥을 그만큼 튼다
const DUP = (() => { const [x, y, w, h] = UN['200'].st[0]; UN['200'].st = []; const a = w * .57, c = (h - 12) / 2; return { r: [x, y, w, h], st: [[x, y, a, c, 'E', 7], [x + a, y, w - a, h, 'L', 1], [x, y + h - c, a, c, 'W', 7]] }; })();
const DV = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] }, dirT = (m, d) => { if (d === 'L') return d; const [x, z] = DV[d], q = [m[0] * x + m[2] * z, m[1] * x + m[3] * z]; return Object.keys(DV).find(k => DV[k][0] === Math.round(q[0]) && DV[k][1] === Math.round(q[1])); };
export function duplex(op, X, Z, pl) { // 아래층 자리(op, X, Z) → { steps, up: 위층 한 장 }
  const u = UN['200'], m = OPS[op](u.w, u.h); m[4] += X; m[5] += Z; const [t, o2, x2, z2] = pl, v = UN[t], n = OPS[o2](v.w, v.h); n[4] += x2; n[5] += z2; const tr = r => rectOf(n, r), s = slabOf(v).map(tr), voids = [rectOf(m, DUP.r), ...v.rooms.filter(r => r.n === '오픈').flatMap(r => r.r).map(tr)];
  let x1 = 0, y1 = 0; for (const r of s) { x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); }
  return { steps: DUP.st.map(q => [...rectOf(m, q.slice(0, 4)), dirT(m, q[4]), q[5]]), up: { t, H: 2.5, solid: 0, clad: 1, out: [], units: [[t, o2, x2, z2]], fl: [], ev: [], st: [], ps: [], g: [], v: [], R: [], f: [], ops: v.ops.map(o => opT(n, o)), walls: v.walls.map(tr), fac: [], voids, rails: railsOf(v, n), steps: [], slab: [...s, ...v.x.map(e => tr(e.slice(1, 5)))].flatMap(r => cut(r, voids[0])), roof: s, w: x1 / 100, h: y1 / 100, bb: [Math.min(...s.map(r => r[0])), Math.min(...s.map(r => r[1])), x1, y1] } };
}
// 두 라인을 합친 집: 맞닿은 벽을 튼다
function join(A, B, fl) { const out = [[], []]; const hit = (a, c) => { for (const i of [0, 1]) { const j = 1 - i; if (a[2 + i] > 45 || c[2 + i] > 45) continue; const gap = Math.max(a[i], c[i]) - Math.min(a[i] + a[2 + i], c[i] + c[2 + i]), lo = Math.max(a[j], c[j]), hi = Math.min(a[j] + a[2 + j], c[j] + c[2 + j]); if (gap < 32 && hi - lo > 100) { const s = Math.min(a[i], c[i]), e = Math.max(a[i] + a[2 + i], c[i] + c[2 + i]); return i ? [lo, s, hi - lo, e - s] : [s, lo, e - s, hi - lo]; } } return null; }; const Z = []; for (const a of A) for (const c of B) { const z = hit(a, c); if (z) Z.push(z); } for (const z of Z) fl.push(z); [A, B].forEach((L, k) => { for (const w of L) { let q = [w]; for (const z of Z) q = q.flatMap(r => cut(r, z)); out[k].push(...q); } }); return out; }
// 승강기홀마다 다니는 층이 다르다: 자료의 사각형이 어느 홀에 딸린 것인지 찾아 둔다
const CO = {}; const coreOf = (b, f) => CO[S.DATA.B[b].corex?.[f] ? b + '|' + f : b] ||= (() => { const B = S.byB[b], C = S.DATA.B[b].corex?.[f] || S.DATA.B[b].core, at = r => { const x = (r[0] + r[2] / 2) / 100, z = (r[1] + r[3] / 2) / 100; let k = 0, e = 1e9; B.cores.forEach((c, i) => { const d = S.inP(c.lp, x, z) ? 0 : Math.min(...c.lp.map(p => Math.hypot(p[0] - x, p[1] - z))); if (d < e) { e = d; k = i; } }); return k; }, o = {}; for (const k of ['hall', 'walls', 'w1', 'ps', 'ev', 'st']) o[k] = C[k].map(r => [r, at(r)]); o.ops = C.ops.map(r => [r, at(opRect(r))]); o.at = r => B.cores[at(r)].h;
  // 승강기 문: 바로 앞에 덧댄 얇은 벽까지 문틀로 삼고, 옆의 벽을 그 두께에 맞춘 뒤 문 자리를 비운다
  const all = () => ['walls', 'w1', 'ps'].flatMap(k => o[k].map(q => q[0]));
  o.ops = o.ops.map(([e, n]) => { if (e[0] !== 'Y') return [e, n]; const q = e.slice(), i = e[1] === 'v' ? 0 : 1, j = 1 - i, v = C.ev.reduce((r, c) => { const d = Math.hypot(c[0] + c[2] / 2 - (i ? (e[2] + e[3]) / 2 : e[4]), c[1] + c[3] / 2 - (i ? e[4] : (e[2] + e[3]) / 2)); return d < r[1] ? [c, d] : r; }, [0, 1e9])[0], s = 'ES'.includes(v[4]) ? 1 : -1, m = (e[2] + e[3]) / 2; for (const r of all()) if (r[2 + i] < 16 && r[j] < m && r[j] + r[2 + j] > m) { if (s > 0 && Math.abs(r[i] - e[5]) < 3) q[5] = Math.max(q[5], r[i] + r[2 + i]); if (s < 0 && Math.abs(r[i] + r[2 + i] - e[4]) < 3) q[4] = Math.min(q[4], r[i]); } return [q, n]; });
  const Y = o.ops.map(q => q[0]).filter(e => e[0] === 'Y'); for (const k of ['walls', 'w1', 'ps']) o[k] = o[k].flatMap(([r, n]) => { const q = r.slice(), v = Y.find(e => { const i = e[1] === 'v' ? 0 : 1, j = 1 - i; return r[2 + i] < 16 && r[i] >= e[4] - 2 && r[i] + r[2 + i] <= e[5] + 2 && r[j] < e[3] + 120 && r[j] + r[2 + j] > e[2] - 120; }); if (v) { const i = v[1] === 'v' ? 0 : 1; q[i] = v[4]; q[2 + i] = v[5] - v[4]; } let L = [q]; for (const e of Y) { const z = opRect(e); L = L.flatMap(w => cut(w, z)); } return L.map(w => [w, n]); }); return o; })();
export const evStops = (b, e) => { const h = S.byB[b].cores[coreOf(b).ev.find(q => q[0][0] === e[0] && q[0][1] === e[1])?.[1] ?? 0].h, o = [-4, -3, -2, -1]; for (let f = 1; f <= h; f++) o.push(f); return o; };
const cache = new Map();
export function floorPlate(b, f) {
  const B = S.byB[b], CC = coreOf(b, f), C = Object.fromEntries(Object.entries(CC).filter(q => q[0] !== 'at').map(([k, v]) => [k, v.filter(q => f <= B.cores[q[1]].h).map(q => q[0])])), on = S.DATA.B[b].L.filter(L => { const q = f > 1 && S.partAt(b, L[0], f); return q && q.k !== 2 && !(q.k === 3 && q.m); }); const key = b + '|' + B.cores.map(c => f <= c.h ? 1 : 0).join('') + (f < 0 ? 'P' + f : f === 1 ? 1 : on.map(L => L[0] + typeAt(b, L[0], f) + (S.partAt(b, L[0], f).k || '')).join() + (S.terrAt(b, f)?.lo === f ? 'T' : ''));
  if (cache.has(key)) return cache.get(key);
  // 그린테라스가 있는 층: 현관 앞 홀 자락은 테라스에 내주고, 그 자리에 큰 유리 미닫이문(위층은 여닫지 않는 유리창)을 낸다
  const T = f > 1 ? S.terrAt(b, f) : null, up = T && f > T.lo; if (T) C.hall = C.hall.filter(r => !T.give.some(g => g[0] === r[0] && g[1] === r[1]));
  const p = { t: '', H: 2.5, solid: 0, clad: f >= 1, out: [], units: [], fl: [['stone', '승강기홀', C.hall]], hall: C.hall, ev: C.ev, st: C.st, ps: [], g: [], v: [], R: [], f: [], ops: C.ops.map(o => o.slice()), walls: [], fac: [], voids: [], rails: [], steps: [], slab: [], roof: [], no: [], pt: [] };
  if (f > 1) {
    const UW = [], jf = []; for (const L0 of on) { const L = placeOf(b, L0, f), t = L[1], u = UN[t], m = M(L), tr = r => rectOf(m, r), q = S.partAt(b, L[0], f); p.units.push([t, L[2], L[3], L[4]]); p.no.push(L[0]); p.pt.push(q); UW.push(u.walls.map(tr)); p.ops.push(...u.ops.map(o => opT(m, o))); const s = slabOf(u).map(tr); p.roof.push(...s); p.slab.push(...s, ...u.x.map(e => tr(e.slice(1, 5)))); p.rails.push(...railsOf(u, m)); p.voids.push(...u.rooms.filter(r => r.m === 'void').flatMap(r => r.r).map(tr)); if (t === '200') { p.dup = duplex(L[2], L[3], L[4], S.PHT[200].pl[35]); p.steps = p.dup.steps; } }
    p.pt.forEach((q, i) => { if (q.k === 1) for (let j = 0; j < i; j++) if (p.pt[j].t === q.t) [UW[j], UW[i]] = join(UW[j], UW[i], jf); }); p.walls.push(...UW.flat());
    { const Z = p.ops.filter(o => o[0] === 'E').map(o => { const r = opRect(o), i = o[1] === 'h' ? 1 : 0; r[i] -= 25; r[2 + i] += 50; r[1 - i] += 1; r[3 - i] -= 2; return r; }), clr = L => Z.reduce((a, z) => a.flatMap(w => cut(w, z)), L); p.walls.push(...clr(C.walls)); p.ps.push(...clr(C.ps)); } // 현관문 앞에 걸친 얇은 벽은 비운다
    if (jf.length) p.fl.push(['conc2', '평면 자료 대기', jf]);
    // 세대가 없는 라인(낮은 층수·그린테라스): 현관 자리를 막는다
    for (const L of S.DATA.B[b].L) if (!on.includes(L) && S.partAt(b, L[0], f)?.k !== 3 && L[0] !== T?.i) { const m = M(L), u = UN[L[1]], e = u.ops.find(o => o[0] === 'E'), r = rectOf(m, opRect(e)), g = 14; if (CC.at(r) >= f) p.walls.push([r[0] - g, r[1] - g, r[2] + 2 * g, r[3] + 2 * g]); }
    if (T) {
      const D = T.door, dr = D[0] === 'h' ? [D[1], D[3], D[2] - D[1], D[4] - D[3]] : [D[3], D[1], D[4] - D[3], D[2] - D[1]], isect = (a, c) => { const x = Math.max(a[0], c[0]), z = Math.max(a[1], c[1]), w = Math.min(a[0] + a[2], c[0] + c[2]) - x, h = Math.min(a[1] + a[3], c[1] + c[3]) - z; return w > 1 && h > 1 ? [[x, z, w, h]] : []; }, near = r => T.R.some(q => r[0] < q[0] + q[2] + 12 && q[0] < r[0] + r[2] + 12 && r[1] < q[1] + q[3] + 12 && q[1] < r[1] + r[3] + 12);
      p.walls.push(...C.w1.flatMap(r => T.R.flatMap(q => isect(r, q))), ...p.ps.filter(near)); p.ps = p.ps.filter(r => !near(r)); for (const z of [dr, D[0] === 'h' ? [dr[0], dr[1] - 60, dr[2], 60] : [dr[0] - 60, dr[1], 60, dr[3]], ...(T.clr || [])]) { // 문과 그 앞을 비운다
        p.walls = p.walls.flatMap(w => cut(w, z)); p.ps = p.ps.flatMap(w => cut(w, z)); C.walls = C.walls.flatMap(w => cut(w, z)); C.w1 = C.w1.flatMap(w => cut(w, z)); C.ps = C.ps.flatMap(w => cut(w, z)); }
      p.ops.push([up ? 'Q' : 'T', ...D, '0', '-', '-', 1]); p.ter = T; p.slab.push(dr); p.roof.push(dr);
      if (!up) { const cm = v => Math.round(v * 1000) / 10; p.tr = p.out = T.R; p.fl.push(['deck', '그린테라스', T.R]); p.slab.push(...T.R); p.f.push(...T.f); p.walls.push(...T.cols.map(([x, z]) => [cm(x - .35), cm(z - .35), 70, 70])); for (const e of T.open) p.R.push([[e.p, 0], [e.q, 0]].flatMap(([v]) => [cm(v[0] - e.n[0] * .12), cm(v[1] - e.n[1] * .12)])); }
    }
  } else { p.walls.push(...C.w1); }
  const core = [...C.hall, ...C.walls, ...C.ps, ...C.w1, ...C.ops.map(opRect), ...C.ev.map(e => e.slice(0, 4))]; p.slab.push(...core); p.roof.push(...core, ...C.st.map(e => e.slice(0, 4)));
  if (f < 0) parking(p, B, C, f);
  if (f === 1) { // 1층 로비: 홀 둘레에 유리문 자리 하나와 화분
    const h = C.hall.reduce((a, q) => q[2] * q[3] > a[2] * a[3] ? q : a); p.f.push(['plant', h[0] + 14, h[1] + 14, 44, 44, 'N'], ['plant', h[0] + h[2] - 58, h[1] + 14, 44, 44, 'N']); }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of p.slab) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); } p.bb = [x0, y0, x1, y1]; p.w = x1 / 100; p.h = y1 / 100;
  cache.set(key, p); if (cache.size > 12) cache.delete(cache.keys().next().value); return p;
}
function parking(p, B, C, f) { // 지하주차장(모식): 홀 문 밖으로 기둥과 주차 칸
  const R = [...C.hall, ...C.st, ...C.ev], x0 = Math.min(...R.map(r => r[0])) - 1500, y0 = Math.min(...R.map(r => r[1])) - 1300, x1 = Math.max(...R.map(r => r[0] + r[2])) + 1500, y1 = Math.max(...R.map(r => r[1] + r[3])) + 1300, T = 30; p.walls.push([x0 - T, y0 - T, x1 - x0 + 2 * T, T], [x0 - T, y1, x1 - x0 + 2 * T, T], [x0 - T, y0, T, y1 - y0], [x1, y0, T, y1 - y0]);
  const hit = (x, y, w, h, m = 40) => [...C.hall, ...C.st, ...C.ev, ...C.w1].some(r => x < r[0] + r[2] + m && r[0] - m < x + w && y < r[1] + r[3] + m && r[1] - m < y + h);
  // 홀마다 바깥벽 한 곳을 자동문으로 튼다
  const seen = []; for (const h of C.hall) { if (h[2] < 260 && h[3] < 260) continue; let best = null; for (const [ax, c, a, d, s] of [['h', h[1] + h[3], h[0], h[0] + h[2], 1], ['h', h[1] - 20, h[0], h[0] + h[2], -1], ['v', h[0] + h[2], h[1], h[1] + h[3], 1], ['v', h[0] - 20, h[1], h[1] + h[3], -1]]) for (let q = a + 20; q + 180 < d; q += 20) { const o = ax === 'h' ? [q, s > 0 ? c : c - 300, 180, 320] : [s > 0 ? c : c - 300, q, 320, 180], z = ax === 'h' ? [q, c, 180, 20] : [c, q, 20, 180]; const out = ax === 'h' ? [q, s > 0 ? c + 22 : c - 200, 180, 178] : [s > 0 ? c + 22 : c - 200, q, 178, 180]; void o; if (hit(...out, 0)) continue; best = [ax, q, q + 180, c, c + 20, z]; break; } if (best && !seen.some(s => Math.hypot(s[5][0] - best[5][0], s[5][1] - best[5][1]) < 900)) { seen.push(best); p.ops.push(['P', best[0], best[1], best[2], best[3], best[4], '0', '-', '-']); const z = best[5]; p.walls = p.walls.flatMap(w => cut(w, z)); } }
  p.fl.push(['park', '지하주차장', [[x0, y0, x1 - x0, y1 - y0]]]); p.slab.push([x0 - T, y0 - T, x1 - x0 + 2 * T, y1 - y0 + 2 * T]); p.roof.push([x0, y0, x1 - x0, y1 - y0]);
  // 주차 줄: 두 벽을 따라 한 줄씩, 가운데는 등을 맞댄 두 줄. 세 칸마다 기둥
  const rows = [[y0 + 15, 'N'], [y1 - 515, 'S']], mid = y1 - y0 - 1030; for (let k = 1, n = Math.floor((mid - 600) / 1600); k <= n; k++) { const c = y0 + 515 + (mid - n * 1000) / (n + 1) * k + 1000 * (k - 1); rows.push([c, 'S'], [c + 500, 'N']); }
  for (let x = x0 + 60; x < x1 - 600; x += 790) for (const [y, o] of rows) { if (!hit(x - 45, y + 220, 60, 60)) p.walls.push([x - 45, y + (o === 'N' ? 430 : 10), 60, 60]); for (let k = 0; k < 3; k++) { const c = x + 20 + k * 250; if (c + 250 > x1 || hit(c, y, 250, 500, 30)) continue; p.f.push(['bay', c, y, 250, 500, o]); if (Math.abs(Math.sin(c * 12.9 + y * 7.3 + f * 3.1) * 43758.5) % 1 > .42) p.f.push(['car', c + 30, y + 15, 190, 470, o]); } }
}
export function unitPlate(t, L) { // 세대 하나. 그 집이 놓인 방향 그대로
  const u = UN[t], op = L ? L[2] : 'I', m = OPS[op](u.w, u.h), tr = r => rectOf(m, r), T = Math.abs(m[1]) > .5, s = slabOf(u).map(tr); void T;
  return { t, solid: 1, clad: 1, H: 2.5, out: [], w: (T ? u.h : u.w) / 100, h: (T ? u.w : u.h) / 100, units: [[t, op, 0, 0]], no: [L ? L[0] : 1], fl: [], ev: [], st: [], ps: [], g: [], v: [], R: [], f: [], ops: u.ops.map(o => opT(m, o)), walls: u.walls.map(tr), fac: [], voids: u.rooms.filter(r => r.m === 'void').flatMap(r => r.r).map(tr), rails: railsOf(u, m), steps: [], slab: [...s, ...u.x.map(e => tr(e.slice(1, 5)))], roof: s };
}
