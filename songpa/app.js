import { buildPlate, H, stairGeo } from './build.js';
import { FIN, KIND, FH } from './ext.js';
import { Plan, css } from './plan.js';
import { Mini } from './mini.js';
import { Lifts, fonts, BR } from './lift.js';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 배치도 그림 위 동 위치 [x, y, w, h]
const MAP = { 101: [739, 74, 144, 138], 102: [960, 161, 143, 128], 218: [789, 424, 104, 123], 219: [960, 463, 182, 139], 201: [1303, 465, 185, 190], 217: [783, 618, 110, 96], 216: [947, 715, 106, 92], 202: [1162, 670, 106, 92], 203: [1362, 768, 183, 140], 215: [773, 804, 124, 95], 214: [987, 890, 105, 123], 213: [818, 959, 109, 97], 204: [1255, 1004, 123, 104], 205: [1453, 1005, 142, 134], 212: [780, 1104, 68, 77], 211: [915, 1115, 97, 72], 210: [1065, 1088, 123, 97], 209: [1112, 1267, 96, 70], 208: [1334, 1188, 116, 88], 206: [1545, 1204, 109, 96], 207: [1426, 1327, 121, 91] };
const MCOL = { metal: '#e9edf1', ceramic: '#f6f4ee', white: '#fff', stoneG: '#c9cac8', stoneD: '#989ca1', stoneR: '#b4b7b7', stoneB: '#e2d3ac', wood: '#cfae7e', brick: '#bd6a45', annex: '#ead9b6' };
// 도면 면적표: [이름, 전용, 벽체공용, 서비스, 세대수, 평면 변형]
const T = [['49A', 49.93, '3.51·3.69', 10.2, 221, [['49A', '기본형'], ['49A1', '101동 측창형']]], ['49B', 49.99, 3.69, 23.06, 2, [['49B', '선형발코니']]], ['49C', 49.92, 3.69, 14.01, 4, [['49C', '기본형']]],
  ['59A', 59.85, 4.42, 27.04, 59, [['59A', '기본형'], ['59Av1', '앞마당형'], ['59Av2', 'ㄱ자 발코니'], ['59Av3', '중앙 발코니'], ['59Av4', '코너 발코니']]], ['59B', 59.9, 4.42, 27.04, 84, [['59B', '선형발코니']]], ['59C', 59.67, 4.41, 16.21, 129, [['59C', '기본형'], ['59C1', '아웃발코니 C1'], ['59C2', '아웃발코니 C2']]],
  ['59D', 59.15, 4.37, 26.81, 10, [['59D', '기본형'], ['59Dv1', '코너 발코니'], ['59Dv2', '중앙 발코니'], ['59Dv3', 'ㄱ자 발코니']]], ['59E', 59.8, 4.41, 25.83, 13, [['59E', '복층 아래층'], ['59E2', '복층 위층']]], ['59F', 59.84, '4.21·4.42', 15.3, 249, [['59F', '기본형'], ['59F1', '주방 확장 F1'], ['59F2', '거실 확장 F2'], ['59Fv1', '긴 발코니'], ['59Fv2', '식당 앞 발코니']]], ['59G', 59.83, 4.42, 19.72, 71, [['59G', '기본형']]],
  ['84A', 84.74, 6.26, 33.07, 84, [['84A', '기본형'], ['84Av1', 'ㄱ자 발코니'], ['84Av2', '중앙 발코니'], ['84Av3', '코너 발코니']]], ['84B', 84.71, 6.25, 31.19, 22, [['84B', '기본형'], ['84Bv1', '두 면 발코니'], ['84Bv2', '나눠 둔 발코니'], ['84Bv3', 'ㄱ자 발코니']]], ['84C', 84.89, 6.27, 18.89, 6, [['84C', '기본형'], ['84C1', '아웃발코니 C1'], ['84C2', '아웃발코니 C2']]],
  ['84D', 84.86, '5.97·6.26', 28.44, 193, [['84D', '기본형'], ['84D1', '침실3 확장 D1'], ['84D2', '침실2 확장 D2'], ['84Dv1', '측면·거실 발코니'], ['84Dv2', '코너·주방 발코니'], ['84Dv3', 'ㄱ자 발코니']]], ['84E', 84.86, 6.26, 34.57, 1, [['84E', '2층'], ['84Ea', '1층 별채']]], ['84F', 84.95, 6.27, 37.58, 1, [['84F', '3층'], ['84Fa', '1층 별채']]], ['84G', 84.99, 6.27, 40.45, 1, [['84G', '4층'], ['84Ga', '1층 별채']]]];
const TYPE = {}; T.forEach(t => t[5].forEach(v => TYPE[v[0]] = { t, v: v[1] })); TYPE['49A1'].v = '측창형';
const SVC = { '59C1': 26.35, '59C2': 26.56, '84C1': 31.14, '84C2': 30.56, '84D1': 28.3, '84D2': 28.05, '59F1': 15.2, '59F2': 15.19 }, uname = k => TYPE[k] ? TYPE[k].t[0] : k;
const PDO = { 101: [2.7, 2.2], 102: [47, 19.2] }, TWIN = b => b === '101' || b === '102';

const S = { lv: 'site', b: '214', f: 10, u: null, view: 'orbit', cut: false, lab: true, sun: false, hour: 10.5, season: 1, around: false, cf: null, sel: null, mix: false, ho: null, door: true };
let PL, P, F, U, V, W, site, THREE, built, plate, moving = 0, pick = null, sheetMode = 0;
const cam = { tx: 0, ty: 0, tz: 0, th: .7, ph: .82, d: 40, x: 0, y: 0, z: 0, yaw: 0, pit: 0 }, goal = { ...cam };

// ── 층 주소: 101·102동 1·2층은 1단지 저층부 평면을 함께 쓴다 ──
const floorsOf = b => TWIN(b) ? [1, 2, ...Object.keys(F[b]).map(Number)].sort((a, c) => a - c) : Object.keys(F[b]).map(Number).sort((a, c) => a - c);
const loc = (b, f) => { const pd = TWIN(b) && f < 3, B = pd ? 'PD' : b, key = F[B][f], d = W.b[B].d; return { B, key, p: P[key], y: d.L[f], x: d.x, z: d.z, rot: d.rot, W: d.W, up: pd ? 4.5 : FH, dn: TWIN(b) && f <= 3 ? 4.5 : FH, o: pd ? PDO[b] : [0, 0], F: B }; };

async function start(saved) {
  const bar = $('bar').firstElementChild, step = (p, t) => { bar.style.width = p + '%'; if (t) $('lp').textContent = t; }, J = async (u, a, b) => { const r = await fetch(u), n = r.clone(); void n; const t = await r.json(); step(b); return t; };
  try {
    step(8); const img = new Image(), ip = new Promise((ok, no) => { img.onload = ok; img.onerror = no; }); img.src = 'data/ground.png';
    const [p, f, u, d, v, w, s] = await Promise.all([J('data/plates.json', 0, 45), J('data/floors.json', 0, 20), J('data/units.json', 0, 30), J('data/site.json', 0, 25), import('./view.js'), import('./world.js'), import('./site.js'), ip]);
    P = p; F = f; U = u; PL = new Plan(P, F, U); THREE = v.THREE; step(52, '외벽을 세우는 중'); V = new v.View($('gl')); V.cam.far = 1600; site = new s.Site(d, P, F, U); W = new w.World(V, site, THREE, img); W.plan = PL; V.wu = W.u; W.m.gl.envMap = V.skyEnv(); V.scene.add(W.root); W.root.visible = false;
    const bs = Object.keys(F); for (let i = 0; i < bs.length; i++) { W.build(bs[i]); if (i % 4 === 3) { step(52 + i / bs.length * 36, bs[i].length === 3 ? bs[i] + '동을 쌓는 중' : '저층부를 세우는 중'); await new Promise(r => setTimeout(r)); } } W.land(); step(94);
  } catch (e) { console.error(e); $('lp').textContent = '3D 화면을 열지 못했습니다. 새로고침해 주세요. (WebGL을 지원하는 브라우저가 필요합니다)'; return; }
  if (saved) for (const k of ['hour', 'season', 'cut', 'lab', 'mix', 'sun', 'around']) if (k in saved) S[k] = saved[k];
  drawMap(); drawTypes(); bind(); theme(); if (!route()) openSite();
  requestAnimationFrame(() => { $('load').hidden = true; loop(); });
}

// ── 단지 · 동 · 단층 ──
const setHash = h => { try { history.replaceState(null, '', '#' + h); } catch { } };
function openSite() { S.lv = 'site'; S.u = S.ho = null; S.view = 'orbit'; S.cf = null; mount(1); setHash('site'); }
function openB(b, cf = null) { b = String(b); if (!MAP[b]) return; S.b = b; S.lv = 'bldg'; S.u = S.ho = null; S.view = 'orbit'; S.cf = cf; S.f = cf || clamp(S.f, 1, floorsOf(b).at(-1)); mount(1); setHash('b-' + b); }
function openF(b, f, v = 'orbit', from) { b = String(b); const fs = floorsOf(b); f = fs.includes(+f) ? +f : fs.at(-1); S.b = b; S.f = f; S.lv = 'floor'; S.u = S.ho = null; S.view = v === 'walk' ? 'orbit' : v; pick = null; if (v === 'walk') { S.view = 'walk'; mount(); enter(home(from)); } else mount(1); setHash(`b-${b}-${f}`); }
function openU(u) { if (!U[u]) return; S.lv = 'floor'; S.u = u; S.ho = null; pick = null; if (S.view === 'walk' || S.view === 'fly') S.view = 'orbit'; mount(1); setHash('u-' + u.toLowerCase()); }
function route() { const h = location.hash.slice(1); let m; if (h === 'site') { openSite(); return true; } if (m = h.match(/^b-(\d{3})(?:-(\d+))?$/)) { if (MAP[m[1]]) { m[2] ? openF(m[1], +m[2]) : openB(m[1]); return true; } } if (m = h.match(/^u-(\w+)$/)) { const k = Object.keys(U).find(k => k.toLowerCase() === m[1]); if (k) { openU(k); return true; } } return false; }

const pc = new Map();
function make(key, o) { const k = key + JSON.stringify(o); if (pc.has(k)) { const v = pc.get(k); pc.delete(k); pc.set(k, v); return v; } const v = buildPlate(P[key], U, o); pc.set(k, v); if (pc.size > 5) pc.delete(pc.keys().next().value); return v; }
function mount(reset) {
  if (!LS?.swap) { TL = []; TW = null; LS = null; LI = -1; LF?.clear(); $('cop').hidden = $('call').hidden = true; $('cop').classList.remove('go'); $('wk').hidden = false; }
  const walk = S.view === 'walk', fly = S.view === 'fly', lv = S.lv; document.body.classList.toggle('fp', walk || fly); V.walk = walk; V.hour = S.hour; V.season = S.season; V.sunOn = S.sun; W.root.visible = false; for (const b in W.b) if (W.b[b].F) W.b[b].F.visible = false; for (const b in W.b) W.b[b].G.visible = true; W.landG.visible = true; for (const b in W.b) { if (W.b[b].M) W.b[b].M.visible = false; if (W.b[b].N) W.b[b].N.visible = false; } hl(null);
  if (lv === 'site') { V.root.visible = false; plate = built = null; W.root.visible = true; if (S.mix) for (const b in MAP) { W.mass(b).visible = true; W.b[b].G.visible = false; } V.setWorld(true); V.fit(new THREE.Vector3(-25, 43, -28), 215); }
  else if (lv === 'bldg') {
    const o = W.floors(S.b), d = o.d, cf = S.cf; o.F.visible = true; W.root.visible = S.around; if (S.around) { o.G.visible = false; }
    const pd = TWIN(S.b); if (pd) { const q = W.floors('PD'); q.F.visible = !S.around; if (S.around) q.F.visible = false; if (cf && cf < 3) { if (S.around) { W.b.PD.G.visible = false; } q.F.visible = true; for (const k in q.L) q.L[k].visible = +k < cf; q.roofG.visible = false; } else { for (const k in q.L) q.L[k].visible = true; q.roofG.visible = true; } }
    for (const k in o.L) o.L[k].visible = !S.mix && (!cf || +k < cf); o.roofG.visible = !cf && !S.mix; if (S.mix) { W.massL(S.b).N.visible = true; for (const k in o.NL) o.NL[k].visible = !cf || +k < cf; }
    if (cf) { const l = loc(S.b, cf); plate = l.p; built = make(l.key, { cut: S.cut ? 1.25 : 9 }); V.show(built, plate, d.kind, { x: l.x, y: l.y, z: l.z, rot: l.rot, W: l.W, world: true, keep: 1 }); } else { V.root.visible = false; plate = built = null; }
    const hgt = o.box[4] - d.lev, R = Math.hypot(pd ? 90 : d.w, pd ? 60 : d.d, hgt) / 2 + 4; V.setWorld(S.around); if (V.ground || cf || 1) { V.ensureGround(); V.ground.visible = !S.around; V.ground.scale.setScalar(R * 2.6); V.ground.position.set(d.x + d.w / 2, d.lev - .06, d.z + d.d / 2); }
    V.fit(new THREE.Vector3(d.x + d.w / 2, d.lev + hgt / 2, d.z + d.d / 2), S.around ? Math.max(R, 60) : R);
  } else {
    const l = S.u ? null : loc(S.b, S.f), key = S.u ? 'U:' + S.u : l.key; plate = P[key]; const world = walk && !S.u;
    built = make(key, walk ? { ceiling: true, up: l ? l.up : FH, dn: l ? l.dn : FH } : { cut: S.cut ? 1.25 : 9 });
    if (world) { W.root.visible = true; const o = W.floors(l.B); W.b[l.B].G.visible = false; o.F.visible = true; for (const k in o.L) o.L[k].visible = +k !== S.f; o.roofG.visible = true; for (const c of [W.root, o.F]) c.traverse(q => { if (q.isMesh) { q.userData.c ??= q.castShadow; q.castShadow = false; } }); } else unshade();
    V.show(built, plate, S.u ? 'white' : KIND[l.B], l && world ? { x: l.x, y: l.y, z: l.z, rot: l.rot, W: l.W, world: true } : { rot: l?.rot, W: l?.W }); V.doorsTo(walk && !S.door ? 0 : 1); if (walk) { mini(l); LF ??= new Lifts(THREE, V, '송파 창의혁신'); S.u ? LF.clear() : liftSet(); }
  }
  if (lv !== 'floor' || S.view !== 'walk') unshade(); if (reset) frameAll(); if (S.ho) markHo(); ui(); labels(); kick();
}
// 실내 미니 지도와 문 전체 여닫기
const NORTH = [Math.SQRT1_2, -Math.SQRT1_2]; let MP = null;
function mini(l) { MP ??= new Mini($('mini')); MP.set(plate, built, { rot: l?.rot, W: l?.W || 0, n: l ? NORTH : null, t2: l ? plate.t2 : null, u: (u, i) => { const c = l && hoOf(S.b, S.f, i), t = c ? css(uname(c.t)) : S.u ? css(uname(S.u)) : null; return [c ? hoName(c).replace(/^\d*(\d\d)호$/, (_, a) => +a + '호') : '', t ? `color-mix(in srgb, ${t} 38%, #fff)` : '#dfe1dc', ...u.c]; } }); $('minit').textContent = l ? `${S.b}동 ${`${S.f}층`}` : `${uname(S.u)} 평면`; }
// 단층 보기의 동서남북: 모형을 돌리면 글자 자리도 함께 돈다
let ca = null; function compass() { const e = $('cmp'); if (e.hidden) { ca = null; return; } const s = Math.sin(cam.th), k = Math.cos(cam.th), a = Math.atan2(NORTH[0] * k - NORTH[1] * s, -NORTH[0] * s - NORTH[1] * k); if (a === ca) return; ca = a; e.querySelector('g').setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(1)})`); e.querySelectorAll('text').forEach((t, i) => { const q = a + i * Math.PI / 2; t.setAttribute('x', (Math.sin(q) * 34).toFixed(1)); t.setAttribute('y', (-Math.cos(q) * 34).toFixed(1)); }); }
const nearDoor = o => { // 닫아 두었을 때는 그 문으로 걸어갈 때만 열린다
  if (!o.d.auto) return 0; const dx = o.d.c[0] - cam.x, dz = o.d.c[1] - cam.z, d = Math.hypot(dx, dz), vx = goal.x - cam.x, vz = goal.z - cam.z, v = Math.hypot(vx, vz); return o.near = d < .5 || o.near && d < 1.1 || v > .03 && d < 1.5 && (dx * vx + dz * vz) / (d * v) > .82 ? 1 : 0; };
function setDoors(v) { S.door = v; for (const o of V.doors || []) o.near = 0; ui(); kick(); hint(v ? '문을 모두 열었습니다' : '문을 모두 닫았습니다. 걸어가면 앞의 문만 열립니다'); }
function unshade() { for (const c of [W.root, ...Object.values(W.b).map(o => o.F).filter(Boolean)]) c.traverse(q => { if (q.isMesh && q.userData.c !== undefined) q.castShadow = q.userData.c; }); }
// ── 동·호 ──
const hoOf = (b, f, i) => TWIN(b) && f < 3 ? null : PL.of(b).fl[f]?.find(c => c.i === i), hoName = c => `${c.ho}호`;
function markHo() { // 고른 세대: 동 보기에서는 테두리, 단층에서는 바닥 표시
  const { b, f, i } = S.ho; if (S.lv === 'floor') { if (S.u || S.view === 'walk') return; pick = i; V.highlight(built.units[i].rooms.flatMap(r => r.r)); return; }
  const at = (f, i) => { const q = PL.box(b, f, i), p = W.toWorld(b, q[0] / 100, q[1] / 100), r = W.toWorld(b, q[2] / 100, q[3] / 100), y = W.b[b].d.L[f]; return [Math.min(p[0], r[0]), y, Math.min(p[1], r[1]), Math.max(p[0], r[0]), y + FH - .25, Math.max(p[1], r[1])]; }, c = hoOf(b, f, i), q = at(f, i); if (c.pair) q[4] = at(f + 1, c.pair.i)[4]; hlBox(q, .5);
}
function pickHo(b, f, i, open) { const lv = S.lv; if (lv === 'floor' && S.b === b && !S.u) { if (S.f !== f) { S.f = f; setHash(`b-${b}-${f}`); } S.ho = { b, f, i }; if (S.view === 'walk') { enterHo(); return; } mount(); } else { const re = lv !== 'bldg' || S.b !== b; if (re) openB(b); S.f = f; if (S.cf && S.cf <= f) S.cf = null; S.ho = { b, f, i }; mount(re && !open); } const c = hoOf(b, f, i); hint(`${b}동 ${hoName(c)} · ${uname(c.t)} ${TYPE[c.t].v}`); }
function enterHo() { const { b, f, i } = S.ho; S.b = b; S.f = f; S.lv = 'floor'; S.u = S.ho = null; S.view = 'walk'; pick = null; mount(); enter(facing(built.units[i])); setHash(`b-${b}-${f}`); }
function hitHo(x, y) { const d = rayDir(x, y), o = V.cam.position, D = W.b[S.b].d; let r = null, e = 1e9; const l = PL.of(S.b).fl; for (const f in l) { if (S.cf && +f >= S.cf) continue; const y0 = D.L[f]; for (const c of l[f]) for (const q of PL.rects(S.b, f, c.i)) { const a = W.toWorld(S.b, q[0] / 100, q[1] / 100), b = W.toWorld(S.b, (q[0] + q[2]) / 100, (q[1] + q[3]) / 100), t = boxHit([Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y0 + 2.75, Math.max(a[1], b[1])], o, d); if (t && t < e) { e = t; r = c; } } } return r; }
// 건물 선택 표시
let hb = null; const hl = b => { S.sel = b; hlBox(b ? W.b[b].box : null, 1); }; function hlBox(q, g) { if (!hb) { hb = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xf08a1c, depthTest: false, fog: false })); hb.renderOrder = 8; hb.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xf08a1c, transparent: true, opacity: .3, depthTest: false, depthWrite: false, fog: false }))); hb.children[0].renderOrder = 7; V.scene.add(hb); } hb.children[0].visible = g < 1; hb.visible = !!q; if (q) { hb.position.set((q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2); hb.scale.set(q[3] - q[0] + g, q[4] - q[1] + g, q[5] - q[2] + g); } V.invalidate(); }

function fitBox(pts, th, ph, fov, top, bot) { // 점들이 화면에 꽉 차는 거리와 중심
  const st = $('stage'), asp = st.clientWidth / st.clientHeight, ty = Math.tan(fov * Math.PI / 360), tx = ty * asp, sp = Math.sin(ph), cp = Math.cos(ph), sh = Math.sin(th), ch = Math.cos(th), g = { tx: 0, ty: 0, tz: 0, d: 100 }; for (const p of pts) { g.tx += p[0] / pts.length; g.ty += p[1] / pts.length; g.tz += p[2] / pts.length; } g.d = Math.max(...pts.map(p => Math.hypot(p[0] - g.tx, p[1] - g.ty, p[2] - g.tz))) * 4;
  const T1 = 1 - 2 * top / st.clientHeight, B1 = 1 - 2 * bot / st.clientHeight, X1 = S.lv === 'site' || S.u ? 1 : 1 - 2 * 76 / st.clientWidth;
  for (let k = 0; k < 14; k++) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { const X = p[0] - g.tx, Y = p[1] - g.ty, Z = p[2] - g.tz, r = X * ch - Z * sh, f = X * sh + Z * ch, u = Y * sp - f * cp, w = g.d - (Y * cp + f * sp); x0 = Math.min(x0, r / w / tx); x1 = Math.max(x1, r / w / tx); y0 = Math.min(y0, u / w / ty); y1 = Math.max(y1, u / w / ty); } const mx = ((x0 + x1) / 2 - (X1 - 1) / 2) * g.d * tx, my = ((y0 + y1) / 2 - (T1 - B1) / 2) * g.d * ty; g.tx += mx * ch - my * cp * sh; g.tz += -mx * sh - my * cp * ch; g.ty += my * sp; g.d *= Math.max((x1 - x0) / (1 + X1) / .95, (y1 - y0) / (T1 + B1)); }
  return g;
}
function frameAll() {
  const st = $('stage'), asp = st.clientWidth / st.clientHeight, por = asp < .8, bx = (x0, y0, z0, x1, y1, z1) => { const o = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) o.push([x, y, z]); return o; }; let pts, th, ph, fov = 30, top = 86, bot = 92;
  if (S.lv === 'site') { th = por ? -.2 : -.34; ph = por ? .66 : .93; fov = 34; top = por ? 74 : 60; bot = por ? 74 : 92; pts = [...bx(-98, 38, -182, -21, 75, -130), ...bx(-93, 42, -100, 92, 62, 104)]; }
  else if (S.lv === 'bldg') { const q = W.b[S.b].box, top_ = S.cf ? W.b[S.b].d.L[S.cf] || 0 : q[4], y1 = S.cf ? loc(S.b, S.cf).y + 3 : top_; pts = bx(q[0] - 1, TWIN(S.b) ? 39 : q[1], q[2] - 1, q[3] + 1, y1, q[5] + 1); th = -.62; ph = S.cf ? .98 : 1.27; if (S.cf) pts = bx(q[0], Math.max(q[1], y1 - 9), q[2], q[3], y1, q[5]); }
  else { const b = plate.bb && !S.u ? plate.bb.map(v => v / 100) : [0, 0, plate.w, plate.h], rot = !S.u && loc(S.b, S.f).rot; const [x0, z0, x1, z1] = rot ? [b[1], plate.w - b[2], b[3], plate.w - b[0]] : b; pts = bx(x0, 0, z0, x1, S.cut ? 1.2 : 2.4, z1); th = por ? .36 : .62; ph = por ? .56 : S.u ? .7 : .76; }
  V.scene.fog = V.world && S.view !== 'plan' ? V.fog : null; V.cam.far = S.view === 'plan' ? 9000 : 1600; if (S.view === 'plan') { th = 0; ph = .0005; fov = 8; }
  V.cam.fov = fov; const g = fitBox(pts, th, ph, fov, top, bot); Object.assign(goal, g, { th, ph }); Object.assign(cam, goal); kick();
}
function home(from) { // 바라보던 쪽 세대의 거실, 세대가 없는 층은 승강기 앞
  const us = built.units.filter(u => !/^(59E2|84Ea|84Fa|84Ga)$/.test(u.t) && u.lab.some(l => l[0].startsWith('거실'))); if (!us.length) return hall(); V.root.updateMatrixWorld(); const p = from ? V.root.worldToLocal(new THREE.Vector3(from[0], 0, from[1])) : null, c = u => { const l = u.lab.find(l => l[0].startsWith('거실')); return p ? Math.hypot(l[1] - p.x, l[2] - p.z) : -u.rooms.reduce((a, r) => a + r.a, 0); };
  return facing(us.sort((a, b) => c(a) - c(b))[0]);
}
function setView(v) {
  const was = S.view; if (v === 'cut') { S.cf = S.cf ? null : S.f; mount(1); return; } if (v === 'fly') { toFly(); return; } if (v === was && v !== 'walk') { if (S.lv === 'bldg' && S.cf) { S.cf = null; mount(1); } else frameAll(); return; }
  if (v === 'walk') { const t = S.u ? built.units[0] : pick !== null && built ? built.units[pick] : null; S.view = v; mount(); enter(t ? facing(built.units[t.i]) : home()); hint(COARSE() ? '화면을 끌어 둘러보고, 바닥을 누르면 그 자리로 갑니다' : '끌어서 둘러보기 · WASD로 이동 · 계단과 승강기로 다른 층에 갈 수 있습니다'); }
  else { S.view = v; if (was === 'walk' || was === 'fly') mount(); frameAll(); ui(); labels(); }
}
const COARSE = () => matchMedia('(pointer:coarse)').matches;
// ── 실내 시작 자리 ──
const evDoor = (e, m = 1.05) => { const [x, y, w, h, o] = e, cx = (x + w / 2) / 100, cz = (y + h / 2) / 100, D = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[o], r = (D[0] ? w : h) / 200 + m; return { x: cx + D[0] * r, z: cz + D[1] * r, yaw: Math.atan2(D[0], -D[1]) }; };
function look(q) { // 가장 멀리 트인 쪽을 본다
  let best = -1, yaw = q.yaw; for (let i = 0; i < 24; i++) { const a = q.yaw + i * Math.PI / 12; let d = 0; while (d < 9 && !built.blocked(q.x + Math.sin(a) * d, q.z - Math.cos(a) * d)) d += .15; const v = d + Math.cos(a - q.yaw) * .4; if (v > best) { best = v; yaw = a; } } return { ...q, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)) };
}
const hall = i => look(hall0(i));
function hall0(i = 0) { const l = loc(S.b, S.f), ev = evs(l); let q = ev[i] || ev[0]; if (!q) { const t = plate.t2.find(t => t[0].includes('홀')) || plate.t2[0]; return { x: t[1] / 100, z: t[2] / 100, yaw: 0 }; } const o = evDoor(q); if (built.blocked(o.x, o.z)) for (const m of [.7, 1.4, .5]) { const k = evDoor(q, m); if (!built.blocked(k.x, k.z)) return k; } return o; }
function evs(l = loc(S.b, S.f)) { if (l.B !== 'PD') return l.p.ev; return l.p.ev.filter(e => S.b === '101' ? e[0] < 2300 : e[0] > 4000); }
function facing(u) { // 거실이 한눈에 들어오는 자리(4~5m 뒤)를 찾아 거실을 보고 선다
  const wall = (x, z) => built.blocked(x, z) === 1, free = (x, z) => { for (let a = 0; a < 8; a++) if (built.blocked(x + Math.cos(a * .785) * .22, z + Math.sin(a * .785) * .22)) return false; return !built.blocked(x, z); };
  const l = u.lab.find(q => q[0].startsWith('거실')) || u.lab.find(q => /쉼터|놀이|사무/.test(q[0])), L = l ? [l[1], l[2]] : u.c, R = u.rooms.filter(r => !r.v && !r.k).sort((a, b) => b.a - a.a)[0]; let best = -1e9, Q = u.c, yaw = 0;
  for (const q of R.r) for (let x = q[0] / 100 + .15; x < (q[0] + q[2]) / 100; x += .3) for (let z = q[1] / 100 + .15; z < (q[1] + q[3]) / 100; z += .3) {
    const d = Math.hypot(L[0] - x, L[1] - z); if (d < .8 || d > 7 || !free(x, z) || !clear(x, z, ...L)) continue; const dx = (L[0] - x) / d, dz = (L[1] - z) / d; let e = 0, sd = 0; while (e < 3.5 && !wall(L[0] + dx * e, L[1] + dz * e)) e += .15;
    for (const t of [-.5, .5]) { const a = Math.atan2(dx, -dz) + t; let f = 0; while (f < 5 && !wall(x + Math.sin(a) * f, z - Math.cos(a) * f)) f += .2; sd += f; } const v = -Math.abs(d - 4.4) + e * .35 + sd * .3; if (v > best) { best = v; Q = [x, z]; yaw = Math.atan2(dx, -dz); }
  } return { x: Q[0], z: Q[1], yaw };
}
function enter(q) { Object.assign(goal, { x: q.x, z: q.z, y: 0, yaw: q.yaw, pit: -.1 }); Object.assign(cam, goal); V.cam.fov = $('stage').clientWidth < 600 ? 78 : 66; tk = 0; kick(); act(); }
let ht; const hint = t => { const h = $('hint'); h.textContent = t; h.hidden = false; clearTimeout(ht); ht = setTimeout(() => h.hidden = true, 4200); };
// ── 층 옮기기(계단·승강기) ──
function goFloor(f, keep, dy = 0) { // keep: 같은 자리에 서 있기(계단)
  const a = loc(S.b, S.f), b = loc(S.b, f), sx = b.o[0] - a.o[0], sz = b.o[1] - a.o[1]; S.f = f; const g = { ...goal }, c = { ...cam }; mount(); if (keep) { for (const [o, s] of [[goal, g], [cam, c]]) Object.assign(o, s, { x: s.x + sx, z: s.z + sz, y: s.y + dy }); if (solid(goal.x, goal.z)) out: for (let r = .05; r < .7; r += .05) for (let k = 0; k < 16; k++) { const x = goal.x + Math.cos(k * .3927) * r, z = goal.z + Math.sin(k * .3927) * r; if (!solid(x, z) && inStair(x, z)) { cam.x += x - goal.x; cam.z += z - goal.z; goal.x = x; goal.z = z; break out; } } } setHash(`b-${S.b}-${f}`); V.cam.fov = $('stage').clientWidth < 600 ? 78 : 66; act();
}
// 승강기 소리: 호출음(call), 행선층 버튼음(dest), 도착음(arr). 단말기 저장분에서도 나도록 통째로 받아 둔다. 도착음은 손을 뗀 뒤에 울리므로 층을 누를 때 미리 풀어 둔다(iOS)
const SND = {}; for (const k of ['call', 'dest', 'arr']) fetch(`data/lift_${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { const a = SND[k] = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))); a.preload = 'auto'; }).catch(e => console.warn('승강기 소리', k, e));
const ring = k => { const a = SND[k]; if (!a) return; a.muted = false; a.currentTime = 0; a.play().catch(() => { }); }, arm = k => { const a = SND[k]; if (!a || a.armed) return; a.armed = 1; a.muted = true; a.play().then(() => { if (a.muted) { a.pause(); a.currentTime = 0; a.muted = false; } }).catch(() => { a.muted = false; }); };
const FN = f => `${f}층`, SN = String;
const PLACE = b => TWIN(b) ? '<p class="nt">1·2층 커뮤니티</p>' : '';
// 승강기 타기: ▲▼ 호출 → 등과 차임 → 문 열림 → 안으로 → 층 선택 → 이동 → 문 열림 → 승강기홀
// 층마다 평면의 원점이 달라 건물 기준 자리로 같은 승강기를 찾는다. 그 승강기가 서는 층만 고를 수 있다
const evAt = (l, e) => [(e[0] + e[2] / 2) / 100 - l.o[0], (e[1] + e[3] / 2) / 100 - l.o[1]], evOn = (f, p) => { const l = loc(S.b, f); return evs(l).findIndex(e => { const q = evAt(l, e); return Math.hypot(q[0] - p[0], q[1] - p[1]) < .9; }); }, stops = i => { const l = loc(S.b, S.f), e = evs(l)[i]; if (!e) return [S.f]; const p = evAt(l, e); return floorsOf(S.b).filter(f => evOn(f, p) >= 0); };
const liftSet = () => { const v = evs(), fs = v.map((_, i) => stops(i)); LF.set(v.map(e => built.lifts[plate.ev.indexOf(e)]), fs, SN(S.f), fs.map(q => [q.at(-1) !== S.f, q[0] !== S.f])); for (const o of V.doors || []) if (nearLift(o)) { o.t = 0; V.poseDoor(o); } };
let LF = null, LS = null, LI = -1, TW = null, TL = []; const after = (ms, fn) => TL.push([performance.now() + ms, fn]), inCar = () => !!LS && LS.st !== 'call', busy = () => !!TW || inCar();
const glide = (q, ms, fn) => { const d = q.yaw - cam.yaw; TW = { a: { ...cam }, b: { x: q.x, z: q.z, yaw: cam.yaw + Math.atan2(Math.sin(d), Math.cos(d)), pit: q.pit || 0 }, t0: performance.now(), ms, late: q.late || 0, fn }; kick(); };
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10), blink = (l, dir, n) => { for (let i = 0; i < n * 2; i++) after(i * 420, () => LF.lamp(l, dir, !(i % 2))); };
function liftReset() { TL = []; TW = null; LS = null; $('cop').hidden = $('call').hidden = true; if (LF) for (const l of LF.L) { l.to = 0; l.in = 0; l.dest = ''; LF.lamp(l, 0); LF.key(l, 0); LF.show(l, SN(S.f), 0); } }
function liftUi() { const c = inCar(), fs = stops(LS ? LS.i : Math.max(0, LI)), k = fs.indexOf(S.f), on = S.view === 'walk' && !S.u && !c && (LS || LI >= 0); $('call').hidden = !on; if (on) for (const b of $('call').querySelectorAll('button')) { const d = +b.dataset.call; b.hidden = d > 0 ? k === fs.length - 1 : k === 0; b.classList.toggle('on', !!LS && LS.dir === d); } $('wk').hidden = c; if (S.view === 'walk') { $('stick').hidden = c; $('mini').hidden = !!LS; } if (c) { $('act').hidden = true; $('act').dataset.t = ''; } }
function callLift(dir) { // 승강장 버튼
  if (LS || TW || LI < 0) return; const i = LI, l = LF.L[i]; LS = { st: 'call', i, dir }; ring('call'); arm('arr'); LF.key(l, dir); $('hint').hidden = true;
  let m = innerWidth <= 760 ? 2.6 : 2.15; const por = $('stage').clientWidth < 600, X = por ? -.08 : .1, [x0, z0] = LF.at(l, 0, .5); while (m > .75 && (solid(...LF.at(l, X, m)) || !clear(x0, z0, ...LF.at(l, X, m)))) m -= .05; const [x, z] = LF.at(l, X, m); glide({ x, z, yaw: LF.yaw(l, -1) - (por ? Math.max(0, Math.atan(.72 / m) - .3) : m < 1.5 ? .3 : .17), pit: m < 1.5 ? .04 : .02 }, 900); // 문과 왼쪽 표시등이 한눈에 드는 자리
  const fs = stops(i), k = fs.indexOf(S.f), from = clamp(k - dir * 4, 0, fs.length - 1), n = Math.abs(k - from); for (let q = 0; q <= n; q++) after(250 + q * 330, () => LF.show(l, SN(fs[from + Math.sign(k - from) * q]), Math.sign(k - from)));
  after(1900, () => { ring('arr'); blink(l, dir, 5); LF.show(l, SN(S.f), dir); }); after(3500, () => { l.to = 1; kick(); });
  after(4350, () => { const [a, b] = LF.at(l, 0, .6); if (Math.hypot(cam.x - l.x, cam.z - l.z) > 3.6 || !clear(cam.x, cam.z, a, b)) { const L = l; liftReset(); L.to = 1; L.t = 1; after(1500, () => { L.to = 0; kick(); }); act(); return; } board(l); }); liftUi(); kick();
}
function board(l) { LS.st = 'in'; l.in = 1; LF.key(l, 0); liftUi(); const [x, z] = LF.at(l, l.EX, l.EZ), por = $('stage').clientWidth < 600; glide({ x, z, yaw: LF.yaw(l, 1) + (por ? 0 : .3), pit: por ? -.05 : .05, late: .3 }, 2000, () => { cop(l); }); }
function cop(l) { // 카 안 조작반: 갈 수 있는 층을 아래 왼쪽부터 차례로 올려 쌓는다
  const fs = stops(LS.i), n = fs.length, c = n < 7 ? 3 : n < 13 ? 4 : n < 19 ? 5 : 6; $('cop').classList.remove('go', 'low'); $('cop').style.setProperty('--c', c);
  $('cop').innerHTML = `<div class="scr"><i id="cpa"><svg viewBox="0 0 90 30"><path d="M4 25L45 6l41 19"/></svg></i><b id="cpf">${SN(S.f)}</b><em id="cpd"></em><span>${S.b}동</span></div><div class="ks">${fs.map(f => `<button class="k" data-cop="${f}"${f === S.f ? ' aria-current="true"' : ''} aria-label="${FN(f)}"><b>${SN(f)}</b><i aria-hidden="true">${BR(SN(f))}</i></button>`).join('')}</div>${PLACE(S.b, fs)}<div class="ft"><button class="k" data-cop="out" aria-label="내리기"><svg viewBox="0 0 34 22"><path d="M12 3L4 11l8 8M22 3l8 8-8 8M17 3v16"/></svg></button><span aria-hidden="true">내리기</span></div>`; $('cop').hidden = false; $('cop').scrollTop = 0; $('cop').focus({ preventScroll: true }); void l;
}
function leave(l, ms = 1500) { const h = hall(LS.i); $('cop').hidden = true; glide({ ...h, pit: -.04, late: .35 }, ms, () => { const L = l; LS = null; ui(); act(); liftUi(); L.in = 0; after(900, () => { L.to = 0; L.dest = ''; LF.lamp(L, 0); LF.show(L, SN(S.f), 0); kick(); }); }); }
function goLift(f) { // 층 버튼
  if (!LS || LS.st !== 'in' || TW) return; let l = LF.L[LS.i]; const a = S.f; if (f === a) { hint(`지금 ${FN(a)}입니다`); return; } const dir = Math.sign(f - a), fs = stops(LS.i), i0 = fs.indexOf(a), n = Math.abs(fs.indexOf(f) - i0), T = clamp(900 + n * 105, 1300, 3800), say = (g, d) => { $('cpf').textContent = SN(g); $('cpa').className = d ? d > 0 ? 'up' : 'dn' : ''; $('cpd').textContent = l.dest; LF.show(l, SN(g), d); };
  LS.st = 'go'; LS.now = a; l.dest = SN(f); ring('dest'); arm('arr'); $('cop').classList.add('go'); $('cop').querySelector(`[data-cop="${f}"]`).classList.add('on'); say(a, dir); glide({ x: cam.x, z: cam.z, yaw: LF.yaw(l, 1) + ($('stage').clientWidth < 600 ? 0 : .3), pit: cam.pit }, 500); after(620, () => { l.to = 0; $('cop').classList.add('low'); kick(); });
  after(2000, () => { const dy = cam.yaw - LF.yaw(l, 1), pit = cam.pit, l0 = loc(S.b, a), P = evAt(l0, evs(l0)[LS.i]); LS.i = evOn(f, P); S.f = f; LS.swap = 1; mount(); LS.swap = 0; l = LF.L[LS.i]; l.in = 1; l.dest = SN(f); LF.pose(l); const [x, z] = LF.at(l, l.EX, l.EZ); Object.assign(goal, { x, z, y: 0, yaw: LF.yaw(l, 1) + dy, pit }); Object.assign(cam, goal); V.cam.fov = $('stage').clientWidth < 600 ? 78 : 66; setHash(`b-${S.b}-${f}`); say(a, dir); liftUi(); kick(); // 문이 닫힌 사이에 층을 바꿔 끼운다
    for (let q = 1; q <= n; q++) { const u = q / n, t = u < .5 ? Math.sqrt(u / 2) : 1 - Math.sqrt((1 - u) / 2); after(200 + T * t, () => { LS.now = fs[i0 + dir * q]; say(LS.now, dir); }); }
    after(200 + T - 250, () => { ring('arr'); blink(l, dir, 5); }); after(T + 900, () => { l.to = 1; LS.st = 'in'; $('cop').classList.remove('go'); $('cop').hidden = true; l.dest = ''; say(f, 0); kick(); }); after(T + 1850, () => leave(l)); });
}
function liftTick(dt, now) { // 예약해 둔 일, 문, 카메라 이동
  if (!LF) return; if (TL.length) { const due = TL.filter(q => q[0] <= now).sort((a, b) => a[0] - b[0]); if (due.length) { TL = TL.filter(q => q[0] > now); for (const q of due) q[1](); } kick(); } if (LF.step(dt)) kick();
  if (TW) { const w = TW, u = clamp((now - w.t0) / w.ms, 0, 1), k = smooth(u), r = smooth(clamp((u - w.late) / (1 - w.late), 0, 1)); for (const o of [cam, goal]) { o.x = w.a.x + (w.b.x - w.a.x) * k; o.z = w.a.z + (w.b.z - w.a.z) * k; o.y = w.a.y * (1 - k); o.yaw = w.a.yaw + (w.b.yaw - w.a.yaw) * r; o.pit = w.a.pit + (w.b.pit - w.a.pit) * r; } kick(); if (u >= 1) { TW = null; w.fn?.(); } }
  if (LS?.st === 'call' && !TW && Math.hypot(cam.x - LF.L[LS.i].x, cam.z - LF.L[LS.i].z) > 5) { liftReset(); act(); }
}
// ── 비행(단지 안을 자유롭게) ──
function toFly(p) {
  const from = S.lv, was = S.view; let q = p; if (!q) { if (from === 'site') q = { x: V.cam.position.x * .7 - 10, y: Math.min(V.cam.position.y, 105), z: Math.min(V.cam.position.z * .75, 175), yaw: -cam.th, pit: -.34 }; else { const o = W.b[S.b].box, r = Math.max(o[3] - o[0], o[5] - o[2]) + 16; q = { x: (o[0] + o[3]) / 2 - r * .55, y: Math.min(o[4], o[1] + 26) + 3, z: (o[2] + o[5]) / 2 + r, yaw: .5, pit: -.12 }; } }
  S.lv = 'site'; S.u = null; S.cf = null; S.view = 'fly'; mount(); Object.assign(goal, q); Object.assign(cam, goal); V.cam.fov = $('stage').clientWidth < 600 ? 74 : 60; tk = 0; ui(); labels(); kick(); act(); setHash('site'); if (!p) hint(COARSE() ? '왼쪽 원으로 날고, 화면을 끌어 방향을 바꿉니다. 건물에 다가가면 들어갈 수 있습니다' : 'WASD로 비행 · 스페이스로 위 · Shift로 아래 · 건물에 다가가 E로 들어가기'); void was;
}
function outside() { // 실내에서 밖으로
  const l = loc(S.b, S.f), v = V.root.localToWorld(new THREE.Vector3(cam.x, 0, cam.z)), o = W.b[l.B].box, d = V.root.localToWorld(new THREE.Vector3(cam.x + Math.sin(cam.yaw), 0, cam.z - Math.cos(cam.yaw))).sub(v); const g = S.f === 1 ? 5 : 9; let t = 0; while (t < 90 && v.x + d.x * t > o[0] - g && v.x + d.x * t < o[3] + g && v.z + d.z * t > o[2] - g && v.z + d.z * t < o[5] + g) t += .5;
  const x = v.x + d.x * t, z = v.z + d.z * t; toFly({ x, z, y: S.f === 1 ? site.outer(x, z) + 1.65 : l.y + 1.6, yaw: Math.atan2(d.x, -d.z) + (S.f === 1 ? 0 : Math.PI), pit: 0 });
}
function nearB(m = 11) { let r = null, e = m; for (const b in W.b) { const q = W.b[b].box, dx = Math.max(q[0] - cam.x, cam.x - q[3], 0), dz = Math.max(q[2] - cam.z, cam.z - q[5], 0), d = Math.hypot(dx, dz); if (cam.y > q[4] + 3 || cam.y < q[1] - 6) continue; if (d < e) { e = d; r = b; } } return r; }
function act() { // 상황 버튼
  const a = $('act'); let t = '', fn = null;
  if (S.view === 'fly') { const b = nearB(); if (b) { const B = b === 'PD' ? (cam.x < W.b[102].box[0] - 6 ? '101' : '102') : b; if (!MAP[B]) { t = b === 'K' ? '어린이집 들어가기' : '웰컴센터 들어가기'; fn = null; t = ''; } else { const fs = floorsOf(B), f = b === 'PD' ? (cam.y > 43.4 ? 2 : 1) : fs.reduce((r, k) => loc(B, k).y <= cam.y ? k : r, fs.find(k => loc(B, k).B === b) || fs[0]); t = `${B}동 ${f}층으로 들어가기`; fn = () => { S.lv = 'floor'; openF(B, f, 'walk', [cam.x, cam.z]); }; } } }
  else if (S.view === 'walk' && !S.u) { const l = loc(S.b, S.f), i = LF ? LF.L.reduce((r, q, n) => { const [x, z] = LF.at(q, 0, .1), d = Math.hypot(cam.x - x, cam.z - z); return d < r[1] && clear(cam.x, cam.z, ...LF.at(q, 0, .15)) ? [n, d] : r; }, [-1, 2.1])[0] : -1; void l; LI = i >= 0 && !inStair(cam.x, cam.z) ? i : -1; if (LI < 0 && !LS && hitUnit(cam.x, cam.z)) { t = '승강기홀로 나가기'; fn = () => enter(hall()); } }
  if (a.dataset.t !== t) { a.dataset.t = t; a.textContent = t; a.hidden = !t; } a._f = fn; if (S.view === 'walk') liftUi();
}

// ── 옆 패널 ──
function drawMap() {
  const g = b => { const [x, y, w, h] = MAP[b]; return `<g class="b" data-b="${b}" tabindex="0" role="button" aria-label="${b}동, ${FIN[KIND[b]].n}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" style="--f:${MCOL[KIND[b]]}"/><text x="${x + w / 2}" y="${y + h / 2}">${b}</text></g>`; };
  $('map').innerHTML = `<path class="lawn" d="M722 78 738 64H1092L1106 80V306L1092 320H738L722 306Z"/><path class="lawn" d="M752 425 785 385 1560 354 1588 374 1712 1424 1694 1446H774L752 1426Z"/>
  <path class="grn" d="M1070 420q90-40 130 30t-30 130q-60 40-100 10V420ZM1310 700q-60 60-150 170 40 60 110 20 60-60 40-190ZM1100 900q90 10 100 90t-90 110-30-90 20-110ZM1255 1130q-70 90-40 190t110 60 0-120-70-130ZM1420 930q120 30 170-30v60q-60 70-170 30Z"/>
  <path class="way" d="M1240 380q-60 170-90 300t60 240-10 300 60 210M765 640q160 60 250 0t240 20M770 1320q160-200 420-230"/>
  <rect class="etc" x="826" y="1304" width="88" height="88"/><rect class="etc" x="940" y="1212" width="72" height="126"/><text class="cap" x="1124" y="110">1단지</text><text class="cap" x="1624" y="420">2단지</text>${Object.keys(MAP).map(g).join('')}`;
}
const m2 = n => `${n}㎡`, count = b => { const c = {}; for (const f in F[b]) for (const u of P[F[b][f]].units) { if (['59E2', '84Ea', '84Fa', '84Ga'].includes(u[0])) continue; const k = uname(u[0]); c[k] = (c[k] || 0) + 1; } return c; };
function drawTypes() { $('types').innerHTML = T.map(t => `<button class="pill" data-u="${t[5][0][0]}" data-t="${t[0]}">${t[0]}<small>${t[4]}세대</small></button>`).join(''); }
const balc = b => { const k = KIND[b]; return k === 'wood' ? '선형발코니' : k === 'brick' || k === 'white' ? '아웃발코니' : k === 'annex' ? '테라스' : k === 'ceramic' && (b === '203' || b === '219') ? '셋백·돌출 혼합' : '셋백발코니'; };
function ui() {
  const lv = S.lv, sel = lv === 'site' ? S.sel : S.u ? null : S.b, fly = S.view === 'fly', walk = S.view === 'walk'; document.querySelectorAll('#map g.b').forEach(g => g.classList.toggle('on', g.dataset.b === sel)); document.querySelectorAll('[data-lv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lv === lv));
  document.querySelectorAll('#types .pill').forEach(b => b.setAttribute('aria-pressed', !!S.u && b.dataset.t === uname(S.u)));
  const vs = { site: [['orbit', '조감'], ['plan', '배치'], ['fly', '비행']], bldg: [['orbit', '외관'], ['cut', '단면'], ['fly', '비행']], floor: [['orbit', '조감'], ['plan', '평면'], ['walk', '실내']] }[lv]; $('views').innerHTML = vs.map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === 'cut' ? !!S.cf : k === 'orbit' && lv === 'bldg' ? !S.cf : S.view === k}">${n}</button>`).join('');
  const opt = lv === 'site' ? [['mix', '평형 색', S.mix]] : lv === 'bldg' ? [['mix', '평형 색', S.mix], ['around', '주변', S.around], ...(S.cf ? [['cut', '벽 낮추기', S.cut]] : [])] : walk ? [] : [['cut', '벽 낮추기', S.cut]]; if (!walk) opt.push(['lab', '이름표', S.lab]); $('opts').innerHTML = opt.map(([k, n, v]) => `<button data-o="${k}" aria-pressed="${!!v}">${n}</button>`).join(''); $('opts').hidden = !opt.length;
  $('stick').hidden = !(walk || fly); $('alt').hidden = !fly; $('exit').hidden = !(walk || fly); $('mini').hidden = $('door').hidden = !walk; $('cmp').hidden = walk || fly || !(lv === 'floor' && !S.u || lv === 'bldg' && S.cf); $('door').textContent = S.door ? '문 닫기' : '문 열기'; $('door').setAttribute('aria-label', S.door ? '문 모두 닫기' : '문 모두 열기'); $('exit').textContent = walk ? S.u ? '나가기' : '밖으로' : '조감으로'; $('tools').hidden = walk || fly; $('lvs').hidden = walk || fly; $('tag').hidden = !(walk || fly) ; if (!walk && !fly) { $('act').hidden = true; $('act').dataset.t = ''; }
  // 층 고르기 막대
  const fb = $('flr'), show = (lv === 'bldg' || lv === 'floor' && !S.u) && !walk; fb.hidden = !show; if (show) { const fs = floorsOf(S.b), cur = lv === 'bldg' ? S.cf : S.f; fb.innerHTML = `<button data-st="1" aria-label="위층">▲</button><div class="fl">${fs.slice().reverse().map(f => `<button data-f="${f}" aria-pressed="${f === cur}">${f}</button>`).join('')}</div><button data-st="-1" aria-label="아래층">▼</button>`; const e = fb.querySelector('[aria-pressed=true]'), bx = fb.children[1]; if (e) bx.scrollTop = e.offsetTop - bx.clientHeight / 2 + 20; else bx.scrollTop = 0; }
  $('sun').setAttribute('aria-pressed', S.sun); $('sun').textContent = S.sun ? '켜짐' : '꺼짐'; $('sunb').hidden = !S.sun; document.querySelectorAll('#season button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === S.season)); $('hour').value = S.hour; $('hourv').textContent = `${S.hour | 0}:${String(Math.round(S.hour % 1 * 60)).padStart(2, '0')}`;
  $('mixs').hidden = lv !== 'site'; if (lv === 'site') mixTable(); $('info').innerHTML = S.ho ? hoInfo() : S.u ? unitInfo() : lv === 'site' && !S.sel ? siteInfo() : lv === 'floor' ? floorInfo() : bInfo(lv === 'site' ? S.sel : S.b);
}
const siteInfo = () => `<h2>전체 단지</h2><p>1단지 2개 동, 2단지 19개 동. 도면 세대수 1,150세대</p><p style="margin-top:10px;color:var(--ink)">건물을 누르면 외장재와 층 구성이 나옵니다. <b>비행</b>으로 단지 안을 날아다니다가 아무 층에나 들어갈 수 있습니다.</p><button class="cta" data-v="fly">비행 시작</button>`;
// 동마다 49·59·84㎡가 몇 세대인지
const SZ = ['49', '59', '84'], sizes = b => { const c = count(b); return SZ.map(s => Object.keys(c).reduce((a, t) => a + (t.startsWith(s) ? c[t] : 0), 0)); };
function mixTable() { if (!$('mixs').firstChild) $('mixs').innerHTML = mixHtml(); }
function mixHtml() { const bs = Object.keys(MAP), R = bs.map(b => [b, ...sizes(b)]), sum = [1, 2, 3].map(i => R.reduce((a, r) => a + r[i], 0)), n = r => r[0] + r[1] + r[2]; return `<h3>동별 평형 (이 모형의 세대수)</h3><table class="mx"><thead><tr><th scope="col">동</th>${SZ.map(s => `<th scope="col">${s}㎡</th>`).join('')}<th scope="col">계</th></tr></thead><tbody>${R.map(r => `<tr><th scope="row"><button data-ob="${r[0]}">${r[0]}</button></th>${r.slice(1).map((v, i) => `<td class="s${SZ[i]}${v ? '' : ' z'}">${v || '–'}</td>`).join('')}<td><b>${n(r.slice(1))}</b></td></tr>`).join('')}<tr class="t"><th scope="row">계</th>${sum.map(v => `<td>${v}</td>`).join('')}<td><b>${n(sum)}</b></td></tr></tbody></table>`; }
// 층×호 배치표: 칸을 누르면 그 세대가 모형에 표시된다
function hoTable(b) {
  const o = PL.of(b), top = o.fs.at(-1), lo = TWIN(b) ? 3 : 1, cur = S.ho && S.ho.b === b ? S.ho : null, h = [], row = f => top - f + 2; h.push(`<i style="grid-area:1/1">층</i>`); for (let l = 0; l < o.n; l++) h.push(`<i style="grid-area:1/${l + 2}">${l + 1}호</i>`);
  for (let f = top; f >= lo; f--) { const cs = o.fl[f] || [], used = new Set(); h.push(`<b class="${S.lv !== 'site' && (S.lv === 'floor' ? S.f : S.cf) === f ? 'on' : ''}" style="grid-area:${row(f)}/1">${f}</b>`);
    if (!cs.length) { h.push(`<u style="grid-area:${row(f)}/2/auto/-1">커뮤니티</u>`); continue; }
    for (const c of cs) { used.add(c.line); if (c.low) continue; const t = uname(c.t), on = cur && cur.f === f && cur.i === c.i; h.push(`<button data-ho="${b}-${f}-${c.i}" aria-pressed="${!!on}" aria-label="${f}층 ${hoName(c)} ${t} 타입${c.pair ? ' 복층' : c.part ? ' 1층 별채' : ''}" style="--c:${css(t)};grid-area:${row(f) - (c.pair ? 1 : 0)}/${c.wide ? '2/auto/-1' : `${c.line + 2}/span ${c.pair ? 2 : 1}`}">${t}${c.pair ? '<small>복층</small>' : c.part ? '<small>별채</small>' : ''}</button>`); }
    if (!cs[0].wide) for (let l = 0; l < o.n; l++) if (!used.has(l)) h.push(`<u style="grid-area:${row(f)}/${l + 2}"></u>`); }
  if (lo === 3) h.push(`<b style="grid-area:${top}/1">1–2</b><u style="grid-area:${top}/2/auto/-1">저층부 시설</u>`);
  const c = sizes(b); return `<h3 class="hh">층·호별 평형</h3><p class="lg">${SZ.map((s, i) => c[i] ? `<span class="s${s}"><i></i>${s}㎡ ${c[i]}</span>` : '').join('')}<span><u></u>라운지·로비</span></p><div class="ho" style="--n:${o.n}">${h.join('')}</div><p class="nt">호수 번호는 도면에 없어 평면 왼쪽 위에서 시계방향으로 붙였습니다.</p>`;
}
function hoInfo() { const { b, f, i } = S.ho, c = hoOf(b, f, i), { t, v } = TYPE[c.t]; return `<button class="back" data-hx>← ${b}동 ${S.lv === 'floor' ? f + '층' : '전체'}</button><h2>${hoName(c)}</h2><p>${b}동 ${c.pair ? `${f}–${f + 1}층 복층` : f + '층'} · ${t[0]} ${esc(v)} · 전용 ${m2(t[1])}</p><button class="cta" data-hin>이 세대로 들어가기</button><button class="cta alt" data-u="${c.t}">${t[0]} 평면·면적 보기</button>${hoTable(b)}`; }
const runs = a => { const o = []; for (const f of a) { const l = o.at(-1); if (l && l[1] === f - 1) l[1] = f; else o.push([f, f]); } return o.map(([p, q]) => q - p > 1 ? `${p}–${q}` : q > p ? `${p}·${q}` : p).join('·'); };
function bInfo(b) {
  const k = KIND[b], c = count(b), n = Object.values(c).reduce((a, v) => a + v, 0), fs = floorsOf(b), same = Object.keys(MAP).filter(x => x !== b && KIND[x] === k), lo = fs.filter(f => { const l = loc(b, f); return f > 1 && l.B === b && l.p.t2.some(t => /라운지|쉼터|정원|테라스/.test(t[0])); });
  return `<h2>${b}동</h2><p>지상 ${fs.at(-1)}층 · ${n}세대 · ${balc(b)}</p><div class="fin"><i style="background:${MCOL[k]}"></i><div><b>${FIN[k].n}</b><span>${FIN[k].d}${same.length ? `. 같은 마감: ${same.join('·')}동` : ''}</span></div></div>
  ${S.lv === 'site' ? `<button class="cta" data-ob="${b}">${b}동 열기</button>` : `<button class="cta" data-go>${S.f}층 실내로 들어가기</button><button class="cta alt" data-of>${S.f}층 평면 보기</button>`}
  <div class="row" style="margin-top:14px">${Object.keys(c).map(t => `<button class="pill" data-u="${T.find(q => q[0] === t)[5][0][0]}">${t}<small>${c[t]}세대</small></button>`).join('')}</div>${lo.length ? `<p style="margin-top:12px">라운지·정원이 있는 층: ${runs(lo)}층</p>` : ''}${hoTable(b)}`;
}
function floorInfo() {
  const l = loc(S.b, S.f), us = l.p.units, rm = [...new Set(l.p.t2.map(t => t[0]))]; return `<button class="back" data-ob="${S.b}">← ${S.b}동 전체</button><h2>${S.b}동 ${S.f}층</h2><p>${us.length ? us.length + (S.b === '212' && S.f === 1 ? '개 별채' : '세대') : '커뮤니티 층'} · 바닥 높이 +${(l.y - (TWIN(S.b) ? 39 : W.b[S.b].d.lev)).toFixed(1)}m</p><button class="cta" data-go>실내로 들어가기</button>
  ${us.length ? `<div class="row" style="margin-top:14px">${PL.of(S.b).fl[S.f].map(c => `<button class="pill" data-ho="${S.b}-${S.f}-${c.i}">${hoName(c)}<small>${uname(c.t)} ${esc(TYPE[c.t].v)}</small></button>`).join('')}</div>` : ''}${rm.length ? `<p style="margin-top:12px">${rm.map(esc).join(' · ')}</p>` : ''}${hoTable(S.b)}`;
}
function unitInfo() {
  const { t, v } = TYPE[S.u], sv = SVC[S.u] ?? t[3], rs = built.units[0].rooms.filter(r => !r.v), mx = Math.max(...rs.map(r => r.a)), wh = Object.keys(MAP).filter(b => Object.values(F[b]).some(k => P[k].units.some(u => u[0] === S.u)));
  return `<button class="back" data-ob="${S.b}">← ${S.b}동으로</button><h2>${t[0]} 타입</h2><p>${esc(v)}${wh.length ? ` · ${wh.join('·')}동` : ''}</p>${t[5].length > 1 ? `<div class="row" style="margin-top:12px">${t[5].map(x => `<button class="pill" data-u="${x[0]}" aria-pressed="${x[0] === S.u}">${esc(x[1])}</button>`).join('')}</div>` : ''}
    <button class="cta" data-go>실내로 들어가기</button>
    <dl><div><dt>전용면적</dt><dd>${m2(t[1])}</dd></div><div><dt>서비스면적</dt><dd>${m2(sv)}</dd></div><div><dt>벽체공용</dt><dd>${m2(t[2])}</dd></div><div><dt>세대수</dt><dd>${t[4]}세대</dd></div></dl>
    <ul class="rooms">${rs.sort((a, b) => b.a - a.a).map(r => `<li><span>${esc(r.n)}</span><i class="${r.k ? 'k' : ''}" style="--w:${Math.max(3, r.a / mx * 100)}%"></i><span>${r.a.toFixed(1)}㎡</span></li>`).join('')}</ul>`;
}

// ── 이름표 ──
let L = [];
function labels() {
  const box = $('labels'); box.textContent = ''; L = []; if (S.view === 'walk') return; const add = (h, x, y, z, u, d, loc_) => { const e = document.createElement('b'); e.innerHTML = h; if (u) e.className = 'u'; box.append(e); const p = new THREE.Vector3(x, y, z); if (loc_) V.root.localToWorld(p); L.push({ e, p, u, d }); }, hh = S.cut ? 1.15 : 2.1;
  if (S.lv === 'site') { for (const b in MAP) { const q = W.b[b].box; add(b, (q[0] + q[3]) / 2, q[4] + 4, (q[2] + q[5]) / 2, 1, 1e9); } if (S.view !== 'fly') { for (const [n, b] of [['어린이집', 'K'], ['웰컴센터', 'WC']]) { const q = W.b[b].box; add(n, (q[0] + q[3]) / 2, q[4] + 2, (q[2] + q[5]) / 2, 0, 1e9); } } return; }
  if (!built) return; V.root.updateMatrixWorld();
  for (const u of built.units) { if (!S.u) { let A = 0, X = 0, Z = 0; for (const r of u.rooms) for (const q of r.r) { const a = q[2] * q[3]; A += a; X += a * (q[0] + q[2] / 2); Z += a * (q[1] + q[3] / 2); } add(ho1(u), X / A / 100, S.cut ? 1.2 : 1.6, Z / A / 100, 1, 0, 1); } if (S.lv === 'floor') for (const [n, x, z] of u.lab) { const r = u.rooms.find(r => r.n === n); add(esc(n) + (S.u && r ? `<small>${r.a.toFixed(1)}㎡</small>` : ''), x, /거실|주방|식당/.test(n) || r && r.a > 14 ? hh * .6 : hh, z, 0, S.u ? 1e9 : 30, 1); } }
  if (!S.u) for (const [n, x, z] of plate.t2) add(esc(n), x / 100, S.cut ? .8 : 1.5, z / 100, 0, 1e9, 1);
}
const ho1 = u => { const c = S.lv === 'floor' || S.cf ? hoOf(S.b, S.lv === 'floor' ? S.f : S.cf, u.i) : null; return (c ? `${hoName(c)} ` : '') + uname(u.t); };
const seen = l => { const o = V.cam.position, d = new THREE.Vector3().subVectors(l.p, o), n = d.length(); d.divideScalar(n); for (const b in W.b) { const q = W.b[b].box; if (l.p.x > q[0] - 1 && l.p.x < q[3] + 1 && l.p.z > q[2] - 1 && l.p.z < q[5] + 1) continue; const t = boxHit(q, o, d); if (t > 0 && t < n - 2) return false; } return true; };
function placeLabels() {
  const w = V.w, h = V.h, v = new THREE.Vector3(), near = S.view === 'plan' ? cam.d * Math.tan(4 * Math.PI / 180) < 9 : cam.d < 27, used = [], site_ = S.lv === 'site';
  for (const l of L) { let on = S.lab && (l.u ? site_ || !near : l.d > 1e8 || near); if (on) { v.copy(l.p).project(V.cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; on = v.z < 1 && x > -40 && x < w + 40 && y > -20 && y < h + 20; if (on && site_) on = seen(l); if (on && !site_) for (const q of used) if (Math.abs(q[0] - x) < 46 && Math.abs(q[1] - y) < (S.u ? 30 : 19)) { on = false; break; } if (on) { used.push([x, y]); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; } } l.e.style.display = on ? '' : 'none'; }
}

// ── 조작 ──
const keys = {}, PT = new Map(); let raf = 0, st = null, up_ = 0, down = null;
const kick = () => { moving = 6; };
function rayDir(cx, cy) { const r = $('gl').getBoundingClientRect(); return new THREE.Vector3((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2, .5).unproject(V.cam).sub(V.cam.position).normalize(); }
function ray(cx, cy, Y = 0) { const v = rayDir(cx, cy), t = (Y - V.cam.position.y) / v.y; return t > 0 ? [V.cam.position.x + v.x * t, V.cam.position.z + v.z * t] : null; }
function boxHit(q, o, d) { let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { const p = o.getComponent(i), v = d.getComponent(i) || 1e-9, t0 = (q[i] - p) / v, t1 = (q[i + 3] - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } return a < b ? a : 0; }
function hitB(cx, cy, only) { const d = rayDir(cx, cy), o = V.cam.position; let r = null, e = 1e9; for (const b in W.b) { if (!MAP[b] || only && b !== only) continue; const t = boxHit(W.b[b].box, o, d); if (t && t < e) { e = t; r = { b, y: o.y + d.y * t }; } } return r; }
function hitUnit(x, z) { x *= 100; z *= 100; return built.units.find(u => u.rooms.some(r => r.r.some(q => x >= q[0] - 12 && x <= q[0] + q[2] + 12 && z >= q[1] - 12 && z <= q[1] + q[3] + 12))); }
const local = p => { const v = V.root.worldToLocal(new THREE.Vector3(p[0], 0, p[1])); return [v.x, v.z]; }, FP = () => S.view === 'walk' || S.view === 'fly';
function bind() {
  const c = $('gl');
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); PT.set(e.pointerId, [e.clientX, e.clientY, e.button === 2 || e.shiftKey && !FP()]); down = PT.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; });
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointermove', e => {
    const a = PT.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) down = null;
    if (PT.size === 1) { if (FP()) { goal.yaw -= dx * .0042; goal.pit = clamp(goal.pit + dy * .0036, -1.3, 1.2); } else if (S.view === 'plan' || a[2]) pan(dx, dy); else { goal.th -= dx * .0062; goal.ph = clamp(goal.ph - dy * .0052, .04, 1.5); } }
    else if (PT.size === 2) { const o = [...PT.entries()].find(q => q[0] !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (!FP()) { zoom(d0 / Math.max(d1, 1), (e.clientX + o[0]) / 2, (e.clientY + o[1]) / 2); pan(dx / 2, dy / 2); const t = Math.atan2(e.clientY - o[1], e.clientX - o[0]) - Math.atan2(a[1] - o[1], a[0] - o[0]); if (Math.abs(t) < .5) goal.th += t; } }
    a[0] = e.clientX; a[1] = e.clientY; kick();
  });
  const up = e => { if (down && performance.now() - down[2] < 350 && PT.size === 1 && e.type === 'pointerup') tap(e.clientX, e.clientY); PT.delete(e.pointerId); down = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); if (FP()) return; zoom(Math.exp(clamp(e.deltaY, -60, 60) * .0034), e.clientX, e.clientY); }, { passive: false });
  addEventListener('keydown', e => { if (/INPUT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); keys[k] = 1; if (FP() && (e.key.startsWith('Arrow') || e.key === ' ')) e.preventDefault(); if (FP() && (k === 'e' || k === 'ㄷ') && !$('act').hidden) $('act').click(); if (S.view === 'walk' && !e.repeat) { if ((k === 'f' || k === 'ㄹ') && !inCar()) setDoors(!S.door); if (!$('call').hidden) { const u = $('call').querySelector('[data-call="1"]'), n = $('call').querySelector('[data-call="-1"]'); if (k === 'pageup' || (k === 'e' || k === 'ㄷ') && !u.hidden) callLift(1); else if (k === 'pagedown' || k === 'q' || k === 'ㅂ' || k === 'e' || k === 'ㄷ') callLift(-1); } if (k === 'escape' && LS?.st === 'in' && !TW) leave(LF.L[LS.i]); } if (!FP() && document.activeElement === c) { const s = { ArrowLeft: ['th', .12], ArrowRight: ['th', -.12], ArrowUp: ['ph', -.08], ArrowDown: ['ph', .08] }[e.key]; if (s) { goal[s[0]] += s[1]; goal.ph = clamp(goal.ph, .04, 1.5); e.preventDefault(); } if (e.key === '+' || e.key === '=') zoom(.88); if (e.key === '-') zoom(1.14); } kick(); });
  addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  const s = $('stick'), knob = s.firstElementChild, mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 42, y = (e.clientY - r.top - 58) / 42, d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } st = [x, y]; knob.style.transform = `translate(${x * 32}px,${y * 32}px)`; kick(); };
  s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); mv(e); }); s.addEventListener('pointermove', e => st && mv(e)); for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { st = null; knob.style.transform = ''; });
  for (const b of $('alt').children) { const v = +b.dataset.a; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); up_ = v; kick(); }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => up_ = 0); }
  document.addEventListener('click', e => { const q = e.target.closest('[data-b],[data-ob],[data-u],[data-f],[data-st],[data-of],[data-go],[data-v],[data-s],[data-o],[data-lv],[data-cop],[data-call],[data-ho],[data-hx],[data-hin]'); if (!q) return; const d = q.dataset; let sh = 1; if (d.call) { callLift(+d.call); return; } if (d.cop) { if (d.cop === 'out') { if (LS?.st === 'in' && !TW) leave(LF.L[LS.i]); } else goLift(+d.cop); return; }
    if (d.ho) { const [b, f, i] = d.ho.split('-'); pickHo(b, +f, +i); } else if ('hx' in d) { S.ho = null; pick = null; mount(); } else if ('hin' in d) enterHo(); else if (d.lv) { d.lv === 'site' ? openSite() : d.lv === 'bldg' ? openB(S.sel || S.b) : openF(S.sel || S.b, S.f); sh = 0; } else if (d.b) S.lv === 'floor' && !S.u ? openF(d.b, S.f) : S.lv === 'site' && S.sel !== d.b ? (hl(d.b), ui(), kick()) : openB(d.b); else if (d.ob) openB(d.ob); else if (d.u) openU(d.u); else if (d.f) floorTo(+d.f); else if (d.st) { const fs = floorsOf(S.b), i = fs.indexOf(S.lv === 'bldg' && !S.cf ? fs.at(-1) + 1 : S.f); floorTo(S.lv === 'bldg' && !S.cf ? fs.at(-1) : fs[clamp(i + +d.st, 0, fs.length - 1)]); sh = 0; } else if ('of' in d) openF(S.b, S.f); else if ('go' in d) { if (S.lv === 'bldg') openF(S.b, S.f, 'walk'); else setView('walk'); } else if (d.v) setView(d.v); else if (d.s) { S.season = +d.s; light(); sh = 0; } else if (d.o) { S[d.o] = !S[d.o]; if (d.o === 'lab') { ui(); kick(); } else mount(); sh = 0; }  if (sh) sheet(false); });
  $('map').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.b) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  $('sun').onclick = () => { S.sun = !S.sun; light(); }; $('hour').oninput = e => { S.hour = +e.target.value; light(); }; $('grab').onclick = () => sheet(); $('act').onclick = () => $('act')._f?.(); $('door').onclick = () => setDoors(!S.door); $('mini').onclick = () => { MP?.toggle(); kick(); }; $('exit').onclick = () => { if (S.view === 'walk') { if (S.u) setView('orbit'); else outside(); } else { S.view = 'orbit'; mount(1); } };
  let y0 = null; $('side').addEventListener('touchstart', e => { y0 = $('side').scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true }); $('side').addEventListener('touchend', e => { if (y0 === null) return; const d = e.changedTouches[0].clientY - y0; if (d < -36) sheet(true); if (d > 60) sheet(false); }, { passive: true });
  addEventListener('resize', () => { if (S.view === 'walk') MP?.render(); V.dirty = true; kick(); }); addEventListener('hashchange', route); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
function floorTo(f) { S.f = f; S.ho = null; if (S.lv === 'bldg') { const a = !S.cf; S.cf = f; const o = { ...goal }; mount(a); if (!a) Object.assign(goal, o, { ty: loc(S.b, f).y - 2 }); } else { pick = null; mount(); setHash(`b-${S.b}-${f}`); } }
function sheet(o) { const s = $('side'), v = o ?? !s.classList.contains('open'); s.classList.toggle('open', v); $('grab').setAttribute('aria-expanded', v); if (!v) s.scrollTop = 0; }
function theme() { const t = document.documentElement.dataset.theme; V.night = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; document.body.classList.toggle('night', V.night); if (V.sv) { V.lights(); V.invalidate(1); } }
function light() { V.sunOn = S.sun; V.hour = S.hour; V.season = S.season; V.lights(); V.invalidate(1); ui(); kick(); }
function pan(dx, dy) { const k = 2 * goal.d * Math.tan(V.cam.fov * Math.PI / 360) / V.h, s = Math.sin(goal.th), c = Math.cos(goal.th), cp = Math.cos(goal.ph), f = S.view === 'plan' ? 1 : 1 / Math.max(.35, cp); if (S.lv === 'bldg' && cp < .55) { goal.tx -= dx * c * k; goal.tz += dx * s * k; goal.ty = clamp(goal.ty + dy * k, W.b[S.b].box[1] - 2, W.b[S.b].box[4] + 3); return; } goal.tx -= (dx * c + dy * f * s) * k; goal.tz -= (-dx * s + dy * f * c) * k; const B = S.lv === 'site' ? [-190, -200, 120, 130] : S.lv === 'bldg' ? [W.b[S.b].box[0] - 25, W.b[S.b].box[2] - 25, W.b[S.b].box[3] + 25, W.b[S.b].box[5] + 25] : [-12, -12, Math.max(plate.w, plate.h) + 12, Math.max(plate.w, plate.h) + 12]; goal.tx = clamp(goal.tx, B[0], B[2]); goal.tz = clamp(goal.tz, B[1], B[3]); }
function zoom(k, x, y) { // 손가락(커서)이 가리키는 곳을 향해 확대
  const f = S.view === 'plan' ? 1 / Math.tan(4 * Math.PI / 180) / 3 : 1, mx = S.lv === 'site' ? 620 : S.lv === 'bldg' ? 420 : Math.hypot(plate.w, plate.h) * 3.5, mn = S.lv === 'site' ? 24 : S.lv === 'bldg' ? 9 : 3, d = goal.d; goal.d = clamp(goal.d * k, mn * f, mx * f); if (x !== undefined && k < 1) { const p = ray(x, y, goal.ty), q = 1 - goal.d / d; if (p && Math.hypot(p[0] - goal.tx, p[1] - goal.tz) < goal.d * 1.2) { goal.tx += (p[0] - goal.tx) * q; goal.tz += (p[1] - goal.tz) * q; } } kick();
}
function tap(x, y) {
  if (S.view === 'fly') return; if (S.view === 'walk') { if (busy()) return; const p0 = ray(x, y, V.root.position.y + cam.y); if (!p0) return; const p = local(p0); if (Math.hypot(p[0] - cam.x, p[1] - cam.z) < 14 && !built.blocked(...p) && clear(cam.x, cam.z, ...p) && !inStair(p[0], p[1]) && !inStair(cam.x, cam.z)) { goal.x = p[0]; goal.z = p[1]; kick(); } return; }
  if (S.lv === 'site') { const h = hitB(x, y); if (!h) { hl(null); ui(); kick(); return; } if (S.sel === h.b) { openB(h.b); return; } hl(h.b); ui(); hint(`${h.b}동 · ${FIN[KIND[h.b]].n} · 한 번 더 누르면 엽니다`); kick(); return; }
  if (S.lv === 'bldg' && S.mix) { const c = hitHo(x, y); if (!c) { if (S.ho) { S.ho = null; hl(null); ui(); kick(); } return; } if (S.ho && S.ho.f === c.f && S.ho.i === c.i) { enterHo(); return; } const q = c.low || c; pickHo(S.b, q.f, q.i, 1); return; }
  if (S.lv === 'bldg') { const h = hitB(x, y, S.b); if (!h) return; const fs = floorsOf(S.b), f = fs.reduce((r, k) => loc(S.b, k).y <= h.y ? k : r, fs[0]); if (S.cf && f >= S.cf) { openF(S.b, S.cf); return; } floorTo(f); hint(`${f}층 · 한 번 더 누르면 이 층만 봅니다`); return; }
  if (S.u) return; const p0 = ray(x, y, 0); if (!p0) return; const u = hitUnit(...local(p0)); if (!u) { pick = null; S.ho = null; V.highlight([]); ui(); kick(); return; }
  if (pick === u.i) { openU(u.t); return; } pick = u.i; const c = hoOf(S.b, S.f, u.i); S.ho = { b: S.b, f: S.f, i: u.i }; V.highlight(u.rooms.flatMap(r => r.r)); ui(); hint(`${hoName(c)} · ${uname(u.t)} ${TYPE[u.t].v} · 한 번 더 누르면 세대만 봅니다`); kick();
}
function clear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .1); for (let i = 1; i <= n; i++) if (built.blocked(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) === 1) return false; return true; }
const solid = (x, z) => { for (let a = 0; a < 8; a++) if (built.blocked(x + Math.cos(a * .785) * .2, z + Math.sin(a * .785) * .2) === 1) return true; return false; };
// 계단실 안이면 지역 좌표와 갈 수 있는 두 높이를 준다
function inStair(x, z) { if (!plate) return null; for (const s of plate.st) { const g = stairGeo(s), dx = x - g.cx, dz = z - g.cz, lx = g.m[0] * dx + g.m[1] * dz, lz = g.m[2] * dx + g.m[3] * dz; if (Math.abs(lx) < g.W / 2 && lz > -g.D / 2 && lz < g.f0) return { lx, lz, g, t: clamp((g.f0 - lz) / (g.run * g.n), 0, 1), land: lz < g.lz + g.ld + .05 }; } return null; }
function stairY(q, y, a, b) { const c = q.lx > 0 || q.land && y > -.4 * b ? [a * q.t, -2 * b + b * q.t] : [-b * q.t, 2 * a - a * q.t]; return c.reduce((r, v) => Math.abs(v - y) < Math.abs(r - y) ? v : r); }
function stepWalk(nx, nz) {
  if (solid(nx, nz)) return false; const l = S.u ? { up: FH, dn: FH } : loc(S.b, S.f), a = l.up / 2, b = l.dn / 2, p = inStair(goal.x, goal.z), q = inStair(nx, nz); if (!q) { if (p && Math.abs(goal.y) > .5) return false; goal.x = nx; goal.z = nz; goal.y = 0; return true; }
  if (p && Math.sign(p.lx) !== Math.sign(q.lx) && !(p.land && q.land)) return false; const y = stairY(q, goal.y, a, b); if (Math.abs(y - goal.y) > .75) return false; const fs = S.u ? [1] : floorsOf(S.b); if (y < -.12 && fs[0] === S.f || y > a + .04 && fs.at(-1) === S.f || S.u) { if (!S.u && $('hint').hidden) hint(y < 0 ? '가장 아래층입니다' : '맨 위층입니다'); return false; } goal.x = nx; goal.z = nz; goal.y = y;
  if (y > a * 1.12) { goFloor(fs[fs.indexOf(S.f) + 1], 1, -2 * a); hint(`${S.f}층`); } else if (y < -b * 1.12) { goFloor(fs[fs.indexOf(S.f) - 1], 1, 2 * b); hint(`${S.f}층`); } return true;
}

// 활짝 열어 두면 승강기 앞을 가리는 문은 평소에 닫아 두고, 사람이 다가갈 때만 연다
const nearLift = o => o.lk === LF?.L ? o.lf : (o.lk = LF?.L, o.lf = !!LF && !o.d.vis && LF.L.some(l => { const e = o.d, dx = (e.c[0] - e.x) * 2, dz = (e.c[1] - e.z) * 2, c = Math.cos(e.a), s = Math.sin(e.a); for (let k = .2; k <= 1.01; k += .2) { const X = e.x + (dx * c + dz * s) * k - l.x, Z = e.z + (dz * c - dx * s) * k - l.z, [a, b] = l.D, u = b * X - a * Z, v = a * X + b * Z; if (u > -1.05 && u < .8 && v > -.1 && v < 1.6) return true; } return false; }));
let last = 0, tk = 0;
function loop(t = 0) {
  raf = requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const k = 1 - Math.exp(-dt * 14), c = V.cam;
  if (FP()) {
    const fly = S.view === 'fly'; let f = (keys.w || keys.arrowup || keys['ㅈ'] ? 1 : 0) - (keys.s || keys.arrowdown || keys['ㄴ'] ? 1 : 0), s = (keys.d || keys['ㅇ'] ? 1 : 0) - (keys.a || keys['ㅁ'] ? 1 : 0), u = up_ + (keys[' '] || keys.q ? 1 : 0) - (keys.shift || keys.z ? 1 : 0); goal.yaw += ((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * dt * 1.8; if (st) { s = st[0]; f = -st[1]; }
    if (fly) {
      const gy = site.outer(goal.x, goal.z) + 1.65, al = goal.y - gy, sp = al < .6 ? 5 : clamp(9 + al * .32, 9, 42); if (f || s || u) { const cp = al < .6 ? 1 : Math.cos(cam.pit), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); let nx = goal.x + (sy * f * cp + cy * s) * sp * dt, nz = goal.z + (-cy * f * cp + sy * s) * sp * dt, ny = goal.y + (al < .6 && !u ? 0 : Math.sin(cam.pit) * f * sp * dt) + u * clamp(sp * .6, 5, 20) * dt; const inB = (x, y, z) => { for (const b in W.b) { const q = W.b[b].box; if (x > q[0] - 1 && x < q[3] + 1 && z > q[2] - 1 && z < q[5] + 1 && y > q[1] - 6 && y < q[4] + 1.4) return true; } return false; }, now = inB(goal.x, goal.y, goal.z); if (now || !inB(nx, goal.y, goal.z)) goal.x = clamp(nx, -330, 260); if (now || !inB(goal.x, goal.y, nz)) goal.z = clamp(nz, -330, 280); if (now || !inB(goal.x, ny, goal.z)) goal.y = ny; kick(); }
      const g2 = site.outer(goal.x, goal.z) + 1.65; goal.y = clamp(al < .6 && !u ? g2 : goal.y, g2, 260);
    } else if ((f || s) && !busy()) { const v = 2.1 * dt, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), dx = (sy * f + cy * s) * v, dz = (-cy * f + sy * s) * v; if (!stepWalk(goal.x + dx, goal.z + dz)) { stepWalk(goal.x + dx, goal.z) || stepWalk(goal.x, goal.z + dz); } kick(); if (!S.u && S.f === 1) { const b = plate.bb; if (goal.x < b[0] / 100 - .4 || goal.z < b[1] / 100 - .4 || goal.x > b[2] / 100 + .4 || goal.z > b[3] / 100 + .4) { outside(); return; } } }
    if (keys.arrowleft || keys.arrowright) kick(); if (!fly) liftTick(dt, performance.now()); if (!fly && V.doorStep(dt, o => !nearLift(o) && S.door || !LS && nearDoor(o))) kick(); const ks = 1 - Math.exp(-dt * (fly ? 9 : 7)); for (const q of ['x', 'y', 'z', 'yaw', 'pit']) { const d = goal[q] - cam[q]; cam[q] += d * (q === 'yaw' || q === 'pit' ? k : q === 'y' && !fly ? 1 - Math.exp(-dt * 12) : ks); if (Math.abs(d) > .0015) kick(); }
    if (!fly) MP?.draw(cam.x, cam.z, cam.yaw); const lx = Math.sin(cam.yaw) * Math.cos(cam.pit), ly = Math.sin(cam.pit), lz = -Math.cos(cam.yaw) * Math.cos(cam.pit); if (fly) { c.near = .3; c.position.set(cam.x, cam.y, cam.z); c.lookAt(cam.x + lx, cam.y + ly, cam.z + lz); } else { c.near = .06; const a = V.root.localToWorld(new THREE.Vector3(cam.x, cam.y + 1.55, cam.z)), b = V.root.localToWorld(new THREE.Vector3(cam.x + lx, cam.y + 1.55 + ly, cam.z + lz)); c.position.copy(a); c.lookAt(b); }
    if (tk++ % 6 === 0) { act(); let a, b; if (fly) { const n = nearB(20); a = n && MAP[n] ? n + '동 앞' : n === 'PD' ? '1단지 저층부' : '송파 창의혁신'; b = `지면 위 ${Math.max(0, cam.y - site.outer(cam.x, cam.z) - 1.6).toFixed(0)}m`; } else { const u = hitUnit(cam.x, cam.z), r = u && u.rooms.find(r => r.r.some(q => cam.x * 100 >= q[0] && cam.x * 100 <= q[0] + q[2] && cam.z * 100 >= q[1] && cam.z * 100 <= q[1] + q[3])), z = !u && plate.fl.find(q => q[2].some(q => cam.x * 100 >= q[0] && cam.x * 100 <= q[0] + q[2] && cam.z * 100 >= q[1] && cam.z * 100 <= q[1] + q[3])); a = S.u ? uname(S.u) + ' 타입' : `${S.b}동 ${FN(LS?.st === 'go' ? LS.now : S.f)}`; b = inCar() ? '승강기' : inStair(cam.x, cam.z) ? '계단' : u ? (S.u ? '' : ho1(u) + ' · ') + (r ? r.n : '현관') : z ? z[1].replace(/_/g, ' ') : '공용 공간'; } if ($('tt').textContent !== a) $('tt').textContent = a; if ($('ts').textContent !== b) $('ts').textContent = b; }
  } else {
    for (const q of ['tx', 'ty', 'tz', 'th', 'ph', 'd']) { const d = goal[q] - cam[q]; cam[q] += d * k; if (Math.abs(d) > (q === 'd' ? .0006 * goal.d : q === 'th' || q === 'ph' ? .0006 : .00002 * goal.d + .0004)) kick(); else cam[q] = goal[q]; }
    compass(); const s = Math.sin(cam.ph); c.near = S.view === 'plan' ? Math.max(1, cam.d - 160) : Math.max(.15, cam.d * .02); c.position.set(cam.tx + cam.d * s * Math.sin(cam.th), cam.ty + cam.d * Math.cos(cam.ph), cam.tz + cam.d * s * Math.cos(cam.th)); if (V.fog) { const n = Math.max(330, cam.d * 1.15); if (V.fog.near !== n) { V.fog.near = n; V.fog.far = n + 1170; } } if (V.world) { const g = site.outer(c.position.x, c.position.z) + 1.5; if (c.position.y < g) c.position.y = g; } c.up.set(-Math.sin(cam.th) * (s < .1 ? 1 : 0), s < .1 ? 0 : 1, -Math.cos(cam.th) * (s < .1 ? 1 : 0)); c.lookAt(cam.tx, cam.ty, cam.tz); c.up.set(0, 1, 0);
  }
  const m = moving > 0; if (m) moving--; c.updateMatrixWorld(); if (m && S.view !== 'walk' && L.length) { V.size(); c.clearViewOffset(); c.updateProjectionMatrix(); placeLabels(); } V.frame(m);
}
window.__app = { S, solid, inStair, stairGeo, get V() { return V; }, get W() { return W; }, cam, goal, openSite, openB, openF, openU, setView, frameAll, floorTo, mount, light, toFly, outside, enter, evs, hall, facing, stepWalk, act, callLift, goLift, stops, get lift() { return { LF, LS, LI, TW, TL }; }, step: () => { moving = 2; cancelAnimationFrame(raf); loop(last + 16); cancelAnimationFrame(raf); }, stop: () => cancelAnimationFrame(raf), get built() { return built; }, get plate() { return plate; }, floorsOf, loc };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ hour: S.hour, season: S.season, cut: S.cut, lab: S.lab, mix: S.mix, sun: S.sun, around: S.around })); hot?.ready ? hot.ready(start) : start(hot?.data);
