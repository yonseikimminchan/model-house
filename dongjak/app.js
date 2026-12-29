import { buildPlate, H, stairGeo } from './build.js';
import { FIN, FH } from './ext.js';
import { EX } from './site.js';
import { Plan, css } from './plan.js';
import { Mini } from './mini.js';
import { Lifts, BR } from './lift.js';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAP = { 101: 1, 102: 1, 103: 1, 104: 1, 105: 1 }, FN = f => f < 0 ? `지하 ${-f}층` : `${f}층`, SN = f => f < 0 ? 'B' + -f : String(f), LO = { 101: 3, 102: 3, 103: 3 }, HOME = ['101', '102', '103'];
// 도면: [이름, 전용, 주거공용, 계약면적, 세대수(101·102·103동 전체), 평면 변형]
const T = [['59A', 59.86, 30.0523, 143.7281, 153, [['59A', '방 셋이 한쪽을 보는 판상형']]], ['59B', 59.81, 30.0272, 143.6081, 195, [['59B', '두 면으로 창이 난 ㄱ자형']]]];
// 1km 안팎의 주변: [이름, x, 이름표 높이, z, 거리, 카메라 방향, 설명]
const LM = [['한강철교', 420, 26, -118, 420, 2.5, '경부선·1호선이 건너는 네 줄의 철교'], ['원효대교', 560, 34, -1172, 760, .35, '1km 밖이지만 다리와 강만 이어 넣었습니다'], ['63빌딩', -140, 262, -908, 860, -.45, '지상 249m · 단지에서 약 900m'], ['금호 리첸시아', -278, 158, -853, 420, -.5, '40층 두 동 · 단지에서 약 880m'], ['노량진수산시장', -680, 58, -640, 470, -.3, '노들로 옆 현대화 시장 건물'], ['사육신공원', -62, 40, 165, 230, -.9, '단지 남쪽 언덕 공원'], ['래미안트윈파크', 68, 96, 190, 330, 1.2, '최고 29층 · 523세대'], ['유원강변아파트', 148, 88, 122, 300, 1.6, '최고 25층 · 306세대'], ['노들섬', 800, 30, 330, 520, 1.1, '한강대교 가운데 섬'], ['한강대교', 610, 28, 488, 460, 1.3, '아치 쌍둥이 다리'], ['노량진역', -540, 26, -370, 330, -.6, '1·9호선']];
const TYPE = {}; T.forEach(t => t[5].forEach(v => TYPE[v[0]] = { t, v: v[1] })); const uname = k => TYPE[k] ? TYPE[k].t[0] : SHELL[k.slice(3)] || k, TWIN = () => true;

const S = { lv: 'site', b: '102', f: 20, wide: false, u: null, view: 'orbit', cut: false, lab: true, sun: false, hour: 10.5, season: 1, around: false, cf: null, sel: null, mix: false, ho: null, door: true };
let PL, P, F, U, V, W, site, THREE, built, plate, moving = 0, pick = null, sheetMode = 0;
const cam = { tx: 0, ty: 0, tz: 0, th: .7, ph: .82, d: 40, x: 0, y: 0, z: 0, yaw: 0, pit: 0 }, goal = { ...cam };

// ── 층 주소 ──
const floorsOf = b => F[b] ? Object.keys(F[b]).map(Number).sort((a, c) => a - c) : [];
const loc = (b, f) => { const key = F[b][f], L = W.b[b].d.L, fs = floorsOf(b), i = fs.indexOf(+f), y = L[f]; return { B: b, key, p: P[key], y, x: P[key].o[0], z: P[key].o[1], rot: 0, W: 0, up: i < fs.length - 1 ? L[fs[i + 1]] - y : FH, dn: i > 0 ? y - L[fs[i - 1]] : 3.6, o: P[key].o.map(v => -v), F: b }; };
// 비행 중 부딪히는 덩어리와 들어갈 수 있는 건물: 평면 다각형 × 높이
let SOL = []; const inPoly = (Q, x, z) => { let r = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const edgeD = (Q, x, z) => { if (inPoly(Q, x, z)) return 0; let e = 1e9; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [ax, az] = Q[j], [bx, bz] = Q[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); e = Math.min(e, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return e; };
const solidAt = (x, y, z, m = 0) => SOL.some(s => y > s.y0 - 1.2 && y < s.y1 + 1 && (m ? edgeD(s.Q, x, z) < m : inPoly(s.Q, x, z)));
function solids() {
  const ring = (t, o) => { const q = []; for (let i = 0; i < t[2][0]; i++) q.push([t[0][i * 2] / 100 + o[0], t[0][i * 2 + 1] / 100 + o[1]]); return q; };
  for (const b of HOME) { const L = W.b[b].d.L, fs = floorsOf(b), one = P[F[b][1]]; for (const t of one.cv) SOL.push({ b, fs: [1], Q: ring(t, one.o), y0: 0, y1: 4.9 }); let a = 0; for (let i = 1; i <= fs.length; i++) if (i === fs.length || P[F[b][fs[i]]].no.join() !== P[F[b][fs[a]]].no.join()) { const p = P[F[b][fs[a]]], last = i === fs.length; SOL.push({ b, fs: fs.slice(a, i), Q: ring(p.ol, p.o), y0: L[fs[a]], y1: last ? L[fs.at(-1)] + 8 : L[fs[i]] + (a ? 3 : 0) }); a = i; } }
  for (const b in EX) { const d = W.b[b]; SOL.push({ b, fs: [1], Q: site.D.fp[b], y0: 0, y1: d.box[4] }); }
  CTX = site.box.map(({ P, y1 }) => { const e = site.bb(P); return { Q: P, y1, e }; });
}
let CTX = []; const inCtx = (x, y, z) => CTX.some(c => y < c.y1 + 1 && x > c.e[0] && x < c.e[2] && z > c.e[1] && z < c.e[3] && inPoly(c.Q, x, z));

async function start(saved) {
  const bar = $('bar').firstElementChild, step = (p, t) => { bar.style.width = p + '%'; if (t) $('lp').textContent = t; }, J = async (u, a, b) => { const r = await fetch(u), n = r.clone(); void n; const t = await r.json(); step(b); return t; };
  try {
    step(8); const img = new Image(), ip = new Promise((ok, no) => { img.onload = ok; img.onerror = no; }); img.src = 'data/ground.png'; const im2 = new Image(), ip2 = new Promise((ok, no) => { im2.onload = ok; im2.onerror = no; }); im2.src = 'data/around.png';
    const [p, f, u, d, v, w, s] = await Promise.all([J('data/plates.json', 0, 45), J('data/floors.json', 0, 20), J('data/units.json', 0, 30), J('data/site.json', 0, 25), import('./view.js'), import('./world.js'), import('./site.js'), ip, ip2]);
    P = p; F = f; U = u; PL = new Plan(P, F, U); THREE = v.THREE; step(52, '외벽을 세우는 중'); V = new v.View($('gl')); V.cam.far = 4600; site = new s.Site(d, P, F, U); W = new w.World(V, site, THREE, { site: img, around: im2 }); W.plan = PL; V.wu = W.u; W.m.gl.envMap = W.m.gd.envMap = W.m.bg.envMap = W.m.w_cw.envMap = V.skyEnv(); V.scene.add(W.root); W.root.visible = false;
    const bs = Object.keys(MAP); for (let i = 0; i < bs.length; i++) { W.build(bs[i]); { step(52 + i / bs.length * 36, bs[i] + '동을 쌓는 중'); await new Promise(r => setTimeout(r)); } } $('lp').textContent = '한강과 주변을 그리는 중'; await new Promise(r => setTimeout(r)); W.land(); solids(); step(94);
  } catch (e) { console.error(e); $('lp').textContent = '3D 화면을 열지 못했습니다. 새로고침해 주세요. (WebGL을 지원하는 브라우저가 필요합니다)'; return; }
  if (saved) for (const k of ['hour', 'season', 'cut', 'lab', 'mix', 'sun', 'around']) if (k in saved) S[k] = saved[k];
  drawMap(); drawTypes(); bind(); theme(); if (!route()) openSite();
  requestAnimationFrame(() => { $('load').hidden = true; loop(); });
}

// ── 단지 · 동 · 단층 ──
const setHash = h => { try { history.replaceState(null, '', '#' + h); } catch { } };
function openSite() { S.lv = 'site'; S.u = S.ho = null; S.view = 'orbit'; S.cf = null; S.wide = false; mount(1); setHash('site'); }
function openB(b, cf = null) { b = String(b); if (!MAP[b]) return; S.b = b; S.lv = 'bldg'; S.u = S.ho = null; S.view = 'orbit'; S.cf = cf; S.f = EX[b] ? 1 : cf || clamp(S.f, 1, floorsOf(b).at(-1)) || 1; mount(1); setHash('b-' + b); }
const noPlan = b => { if (!EX[b]) return false; hint(`${b}동은 군관사입니다. 평면 자료가 없어 안은 비워 두었습니다`); return true; };
function openF(b, f, v = 'orbit', from) { b = String(b); if (noPlan(b)) { if (S.lv !== 'bldg' || S.b !== b) openB(b); return; } const fs = floorsOf(b); f = fs.includes(+f) ? +f : fs.at(-1); S.b = b; S.f = f; S.lv = 'floor'; S.u = S.ho = null; S.view = v === 'walk' ? 'orbit' : v; pick = null; if (v === 'walk') { S.view = 'walk'; mount(); enter(home(from)); } else mount(1); setHash(`b-${b}-${f}`); }
function openU(u) { if (!TYPE[u]) return; if (EX[S.b]) { S.b = '101'; S.f = 10; } S.lv = 'floor'; S.u = u; S.ho = null; pick = null; if (S.view === 'walk' || S.view === 'fly') S.view = 'orbit'; mount(1); setHash('u-' + u.toLowerCase()); }
function route() { const h = location.hash.slice(1); let m; if (h === 'site') { openSite(); return true; } if (m = h.match(/^b-(\d{3})(?:-(-?\d+))?$/)) { if (MAP[m[1]]) { m[2] ? openF(m[1], +m[2]) : openB(m[1]); return true; } } if (m = h.match(/^u-(\w+)$/)) { const k = Object.keys(U).find(k => k.toLowerCase() === m[1]); if (k) { openU(k); return true; } } return false; }

const pc = new Map();
function make(key, o) { const k = key + JSON.stringify(o); if (pc.has(k)) { const v = pc.get(k); pc.delete(k); pc.set(k, v); return v; } const v = buildPlate(P[key], U, o); pc.set(k, v); if (pc.size > 5) pc.delete(pc.keys().next().value); return v; }
function mount(reset) {
  if (!LS?.swap) { TL = []; TW = null; LS = null; LI = -1; LF?.clear(); $('cop').hidden = $('call').hidden = true; $('cop').classList.remove('go'); $('wk').hidden = false; }
  const walk = S.view === 'walk', fly = S.view === 'fly', lv = S.lv; document.body.classList.toggle('fp', walk || fly); V.walk = walk; V.hour = S.hour; V.season = S.season; V.sunOn = S.sun; V.sunN = lv === 'site' || lv === 'bldg' && !S.cf; W.root.visible = false; for (const b in W.b) if (W.b[b].F) W.b[b].F.visible = false; for (const b in W.b) W.b[b].G.visible = true; W.landG.visible = true; for (const b in W.b) { if (W.b[b].M) W.b[b].M.visible = false; if (W.b[b].N) W.b[b].N.visible = false; } hl(null);
  if (lv === 'site') { V.root.visible = false; plate = built = null; W.root.visible = true; if (S.mix) for (const b of HOME) { W.mass(b).visible = true; W.b[b].G.visible = false; } V.setWorld(true); V.fit(new THREE.Vector3(-2, 42, 14), 148); }
  else if (lv === 'bldg') {
    const o = W.floors(S.b), d = o.d, cf = S.cf; o.F.visible = true; W.root.visible = S.around; if (S.around) { o.G.visible = false; }
    const mix = S.mix && !EX[S.b]; o.baseG.visible = true;
    for (const k in o.L) o.L[k].visible = !mix && (!cf || +k < cf); o.roofG.visible = !cf && !mix; if (mix) { W.massL(S.b).N.visible = true; for (const k in o.NL) o.NL[k].visible = !cf || +k < cf; }
    if (cf) { const l = loc(S.b, cf); plate = l.p; built = make(l.key, { cut: S.cut ? 1.25 : 9 }); V.show(built, plate, 'white', { x: l.x, y: l.y, z: l.z, rot: l.rot, W: l.W, world: true, keep: 1 }); } else { V.root.visible = false; plate = built = null; }
    const bx = o.box, y0 = -.32, hgt = bx[4] - y0, R = Math.hypot(bx[3] - bx[0] + 34, bx[5] - bx[2] + 34, hgt) / 2 + 4, mx = (bx[0] + bx[3]) / 2, mz = (bx[2] + bx[5]) / 2; V.setWorld(S.around); V.ensureGround(); V.ground.visible = !S.around; V.ground.scale.setScalar(R * 2.2); V.ground.position.set(mx, y0, mz);
    V.fit(new THREE.Vector3(mx, y0 + hgt / 2, mz), R);
  } else {
    const l = S.u ? null : loc(S.b, S.f), key = S.u ? 'U:' + S.u : l.key; plate = P[key]; const world = walk && !S.u;
    built = make(key, walk ? { ceiling: true, up: l ? l.up : FH, dn: l ? l.dn : FH } : { cut: S.cut ? 1.25 : 9 });
    if (world) { W.root.visible = true; const o = W.floors(l.B); W.b[l.B].G.visible = false; o.F.visible = true; for (const k in o.L) o.L[k].visible = +k !== S.f; o.roofG.visible = o.baseG.visible = true; for (const c of [W.root, o.F]) c.traverse(q => { if (q.isMesh) { q.userData.c ??= q.castShadow; q.castShadow = false; } }); } else unshade();
    V.show(built, plate, 'white', l && world ? { x: l.x, y: l.y, z: l.z, rot: l.rot, W: l.W, world: true } : { rot: l?.rot, W: l?.W }); V.doorsTo(walk && !S.door ? 0 : 1); if (walk) { mini(l); LF ??= new Lifts(THREE, V, '동작구수방사'); S.u ? LF.clear() : liftSet(); }
  }
  if (lv !== 'floor' || S.view !== 'walk') unshade(); if (reset) frameAll(); if (S.ho) markHo(); ui(); labels(); kick();
}
// 실내 미니 지도와 문 전체 여닫기
const NORTH = [Math.SQRT1_2, -Math.SQRT1_2]; let MP = null;
function mini(l) { MP ??= new Mini($('mini')); MP.set(plate, built, { rot: l?.rot, W: l?.W || 0, n: l ? NORTH : null, t2: l ? plate.t2 : null, u: (u, i) => { const c = l && hoOf(S.b, S.f, i), t = c ? css(uname(c.t)) : S.u ? css(uname(S.u)) : null; return [c ? hoName(c).replace(/^\d*(\d\d)호$/, (_, a) => +a + '호') : '', t ? `color-mix(in srgb, ${t} 38%, #fff)` : '#dfe1dc', ...u.c]; } }); $('minit').textContent = l ? `${S.b}동 ${FN(S.f)}` : `${uname(S.u)} 평면`; }
// 단층 보기의 동서남북: 모형을 돌리면 글자 자리도 함께 돈다
let ca = null; function compass() { const e = $('cmp'); if (e.hidden) { ca = null; return; } const s = Math.sin(cam.th), k = Math.cos(cam.th), a = Math.atan2(NORTH[0] * k - NORTH[1] * s, -NORTH[0] * s - NORTH[1] * k); if (a === ca) return; ca = a; e.querySelector('g').setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(1)})`); e.querySelectorAll('text').forEach((t, i) => { const q = a + i * Math.PI / 2; t.setAttribute('x', (Math.sin(q) * 34).toFixed(1)); t.setAttribute('y', (-Math.cos(q) * 34).toFixed(1)); }); }
const nearDoor = o => { // 닫아 두었을 때는 그 문으로 걸어갈 때만 열린다
  if (!o.d.auto) return 0; const dx = o.d.c[0] - cam.x, dz = o.d.c[1] - cam.z, d = Math.hypot(dx, dz), vx = goal.x - cam.x, vz = goal.z - cam.z, v = Math.hypot(vx, vz); return o.near = d < .5 || o.near && d < 1.1 || v > .03 && d < 1.5 && (dx * vx + dz * vz) / (d * v) > .82 ? 1 : 0; };
function setDoors(v) { S.door = v; for (const o of V.doors || []) o.near = 0; ui(); kick(); hint(v ? '문을 모두 열었습니다' : '문을 모두 닫았습니다. 걸어가면 앞의 문만 열립니다'); }
function unshade() { for (const c of [W.root, ...Object.values(W.b).map(o => o.F).filter(Boolean)]) c.traverse(q => { if (q.isMesh && q.userData.c !== undefined) q.castShadow = q.userData.c; }); }
// ── 동·호 ──
const hoOf = (b, f, i) => PL.of(b).fl[f]?.find(c => c.i === i), hoName = c => `${c.ho}호`;
function markHo() { // 고른 세대: 동 보기에서는 테두리, 단층에서는 바닥 표시
  const { b, f, i } = S.ho; if (S.lv === 'floor') { if (S.u || S.view === 'walk') return; pick = i; V.highlight(built.units[i].rooms.flatMap(r => r.r)); return; }
  const at = (f, i) => { const q = PL.box(b, f, i), p = W.toWorld(b, q[0] / 100, q[1] / 100), r = W.toWorld(b, q[2] / 100, q[3] / 100), y = W.b[b].d.L[f]; return [Math.min(p[0], r[0]), y, Math.min(p[1], r[1]), Math.max(p[0], r[0]), y + FH - .25, Math.max(p[1], r[1])]; }, c = hoOf(b, f, i), q = at(f, i); if (c.pair) q[4] = at(f + 1, c.pair.i)[4]; hlBox(q, .5);
}
function pickHo(b, f, i, open) { const lv = S.lv; if (lv === 'floor' && S.b === b && !S.u) { if (S.f !== f) { S.f = f; setHash(`b-${b}-${f}`); } S.ho = { b, f, i }; if (S.view === 'walk') { enterHo(); return; } mount(); } else { const re = lv !== 'bldg' || S.b !== b; if (re) openB(b); S.f = f; if (S.cf && S.cf <= f) S.cf = null; S.ho = { b, f, i }; mount(re && !open); } const c = hoOf(b, f, i); hint(`${b}동 ${hoName(c)} · ${uname(c.t)} ${TYPE[c.t].v}`); }
function enterHo() { const { b, f, i } = S.ho; S.b = b; S.f = f; S.lv = 'floor'; S.u = S.ho = null; S.view = 'walk'; pick = null; mount(); enter(facing(built.units[i])); setHash(`b-${b}-${f}`); }
function hitHo(x, y) { const d = rayDir(x, y), o = V.cam.position, D = W.b[S.b].d; let r = null, e = 1e9; const l = PL.of(S.b).fl; for (const f in l) { if (S.cf && +f >= S.cf) continue; const y0 = D.L[f]; for (const c of l[f]) for (const q of PL.rects(S.b, f, c.i)) { const a = W.toWorld(S.b, q[0] / 100, q[1] / 100), b = W.toWorld(S.b, (q[0] + q[2]) / 100, (q[1] + q[3]) / 100), t = boxHit([Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y0 + 2.65, Math.max(a[1], b[1])], o, d); if (t && t < e) { e = t; r = c; } } } return r; }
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
  if (S.lv === 'site' && S.wide) { th = por ? -.62 : -.5; ph = por ? 1.05 : 1.12; fov = 38; top = 74; bot = 80; pts = por ? bx(-430, 0, -560, 420, 60, 260) : bx(-760, 0, -900, 620, 120, 260); }
  else if (S.lv === 'site') { th = por ? -.62 : -.5; ph = por ? 1.02 : 1.1; fov = 34; top = por ? 74 : 60; bot = por ? 74 : 92; pts = [...bx(1, 0, 45, 31, 97, 79), ...bx(36, 0, 6, 77, 109, 35), ...bx(-5, 0, -38, 36, 104, -9), ...bx(-89, 0, -46, -60, 109, -21), ...bx(-59, 0, -11, -22, 103, 10)]; }
  else if (S.lv === 'bldg') { const q = W.b[S.b].box, y1 = S.cf ? loc(S.b, S.cf).y + 3 : q[4]; pts = bx(q[0] - 1, S.cf ? Math.max(-1, y1 - 9) : 0, q[2] - 1, q[3] + 1, y1, q[5] + 1); th = S.b === '102' || S.b === '101' ? -.55 : -.45; ph = S.cf ? .72 : 1.3; if (S.cf === 1) { const p = P[F[S.b][1]].bb, o = P[F[S.b][1]].o; pts = bx(p[0] / 100 + o[0], 0, p[1] / 100 + o[1], p[2] / 100 + o[0], 3, p[3] / 100 + o[1]); } }
  else { const b = plate.bb && !S.u ? plate.bb.map(v => v / 100) : [0, 0, plate.w, plate.h], rot = !S.u && loc(S.b, S.f).rot; const [x0, z0, x1, z1] = plate.sg && !S.u ? podView(b) : rot ? [b[1], plate.w - b[2], b[3], plate.w - b[0]] : b; pts = bx(x0, 0, z0, x1, S.cut ? 1.2 : 2.4, z1); th = por ? .36 : .62; ph = por ? .56 : S.u ? .7 : .76; }
  V.scene.fog = V.world && S.view !== 'plan' ? V.fog : null;  V.cam.far = S.view === 'plan' ? 9000 : 4600; if (S.view === 'plan') { th = 0; ph = .0005; fov = 8; }
  V.cam.fov = fov; const g = fitBox(pts, th, ph, fov, top, bot); Object.assign(goal, g, { th, ph }); Object.assign(cam, goal); kick();
}
const podView = b => b;
function home(from) { // 바라보던 쪽 세대의 거실, 세대가 없는 층은 승강기 앞
  const us = built.units.filter(u => u.lab.some(l => l[0].startsWith('거실'))); V.root.updateMatrixWorld(); if (!us.length) { if (from && plate.lt) { const p = V.root.worldToLocal(new THREE.Vector3(from[0], 0, from[1])), q = plate.lt.map(l => [l[0] / 100, l[1] / 100]).filter(l => !solid(...l)).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]; if (q) return look({ x: q[0], z: q[1], yaw: Math.atan2(q[0] - p.x, -(q[1] - p.z)) }); } return hall(); } const p = from ? V.root.worldToLocal(new THREE.Vector3(from[0], 0, from[1])) : null, c = u => { const l = u.lab.find(l => l[0].startsWith('거실')); return p ? Math.hypot(l[1] - p.x, l[2] - p.z) : -u.rooms.reduce((a, r) => a + r.a, 0); };
  return facing(us.sort((a, b) => c(a) - c(b))[0]);
}
function setView(v) {
  const was = S.view; if (v === 'cut') { if (noPlan(S.b)) return; S.cf = S.cf ? null : S.f; mount(1); return; } if (v === 'wide') { S.wide = !S.wide; S.view = 'orbit'; if (was === 'fly') mount(1); else frameAll(); ui(); labels(); return; } if (S.lv === 'site') S.wide = false; if (v === 'fly') { toFly(); return; } if (v === was && v !== 'walk') { if (S.lv === 'bldg' && S.cf) { S.cf = null; mount(1); } else frameAll(); return; }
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
function evs(l = loc(S.b, S.f)) { return l.p.ev; }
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
// 승강기 타기: ▲▼ 호출 → 등과 차임 → 문 열림 → 안으로 → 층 선택 → 이동 → 문 열림 → 승강기홀
// 층마다 평면의 원점이 달라 건물 기준 자리로 같은 승강기를 찾는다. 그 승강기가 서는 층만 고를 수 있다
const evAt = (l, e) => [(e[0] + e[2] / 2) / 100 - l.o[0], (e[1] + e[3] / 2) / 100 - l.o[1]], evOn = (f, p) => { const l = loc(S.b, f); return evs(l).findIndex(e => { const q = evAt(l, e); return Math.hypot(q[0] - p[0], q[1] - p[1]) < .9; }); }, stops = i => { const l = loc(S.b, S.f), e = evs(l)[i]; if (!e) return [S.f]; const p = evAt(l, e); return floorsOf(S.b).filter(f => evOn(f, p) >= 0); };
const NAMES = { 1: 'Lobby', 32: 'Sky Lounge', 33: 'Guest House' }, KNAME = { 1: () => `공동현관 · ${LOW[S.b]}`, 32: () => '스카이라운지', 33: () => '게스트하우스' }, named = () => S.b === '103' ? NAMES : { 1: 'Lobby' };
const liftSet = () => { LF.nm = named(); const v = evs(), fs = v.map((_, i) => stops(i)); LF.set(v.map(e => built.lifts[plate.ev.indexOf(e)]), fs, SN(S.f), fs.map(q => [q.at(-1) !== S.f, q[0] !== S.f])); };
let LF = null, LS = null, LI = -1, TW = null, TL = []; const after = (ms, fn) => TL.push([performance.now() + ms, fn]), inCar = () => !!LS && LS.st !== 'call', busy = () => !!TW || inCar();
const glide = (q, ms, fn) => { const d = q.yaw - cam.yaw; TW = { a: { ...cam }, b: { x: q.x, z: q.z, yaw: cam.yaw + Math.atan2(Math.sin(d), Math.cos(d)), pit: q.pit || 0 }, t0: performance.now(), ms, late: q.late || 0, fn }; kick(); };
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10), blink = (l, dir, n) => { for (let i = 0; i < n * 2; i++) after(i * 420, () => LF.lamp(l, dir, !(i % 2))); };
function liftReset() { TL = []; TW = null; LS = null; $('cop').hidden = $('call').hidden = true; if (LF) for (const l of LF.L) { l.to = 0; l.in = 0; l.dest = ''; LF.lamp(l, 0); LF.key(l, 0); LF.show(l, SN(S.f), 0); } }
function liftUi() { const c = inCar(), fs = stops(LS ? LS.i : Math.max(0, LI)), k = fs.indexOf(S.f), on = S.view === 'walk' && !S.u && !c && (LS || LI >= 0); $('call').hidden = !on; if (on) for (const b of $('call').querySelectorAll('button')) { const d = +b.dataset.call; b.hidden = d > 0 ? k === fs.length - 1 : k === 0; b.classList.toggle('on', !!LS && LS.dir === d); } $('wk').hidden = c; if (S.view === 'walk') { $('stick').hidden = c; $('mini').hidden = !!LS; } if (c) { $('act').hidden = true; $('act').dataset.t = ''; } }
function callLift(dir) { // 승강장 버튼
  if (LS || TW || LI < 0) return; const i = LI, l = LF.L[i]; LS = { st: 'call', i, dir }; ring('call'); arm('arr'); LF.key(l, dir); $('hint').hidden = true;
  let m = innerWidth <= 760 ? 2.6 : 2.15; const por = $('stage').clientWidth < 600, X = por ? .08 : -.1, [x0, z0] = LF.at(l, 0, .5); while (m > .75 && (solid(...LF.at(l, X, m)) || !clear(x0, z0, ...LF.at(l, X, m)))) m -= .05; const [x, z] = LF.at(l, X, m); glide({ x, z, yaw: LF.yaw(l, -1) + (por ? Math.max(0, Math.atan(.86 / m) - .3) : m < 1.5 ? .3 : .17), pit: m < 1.5 ? .04 : .02 }, 900); // 문과 오른쪽 표시등이 한눈에 드는 자리
  const fs = stops(i), k = fs.indexOf(S.f), from = clamp(k - dir * 4, 0, fs.length - 1), n = Math.abs(k - from); for (let q = 0; q <= n; q++) after(250 + q * 330, () => LF.show(l, SN(fs[from + Math.sign(k - from) * q]), Math.sign(k - from)));
  after(1900, () => { ring('arr'); blink(l, dir, 5); LF.show(l, SN(S.f), dir); }); after(3500, () => { l.to = 1; kick(); });
  after(4350, () => { const [a, b] = LF.at(l, 0, .6); if (Math.hypot(cam.x - l.x, cam.z - l.z) > 3.6 || !clear(cam.x, cam.z, a, b)) { const L = l; liftReset(); L.to = 1; L.t = 1; after(1500, () => { L.to = 0; kick(); }); act(); return; } board(l); }); liftUi(); kick();
}
function board(l) { LS.st = 'in'; l.in = 1; LF.key(l, 0); liftUi(); const [x, z] = LF.at(l, l.EX, l.EZ), por = $('stage').clientWidth < 600; glide({ x, z, yaw: LF.yaw(l, 1) + (por ? 0 : .3), pit: por ? -.05 : .05, late: .3 }, 2000, () => { cop(l); }); }
function cop(l) { // 카 안 조작반: 층은 아래 왼쪽부터 차례로 올려 쌓고, 이름 있는 층은 넓은 버튼으로 뺀다
  const nm = named(), fs = stops(LS.i), sm = fs.filter(f => !nm[f]), cur = f => f === S.f ? ' aria-current="true"' : ''; $('cop').classList.remove('go', 'low'); $('cop').style.setProperty('--c', sm.length < 13 ? 4 : sm.length < 19 ? 5 : 6);
  $('cop').innerHTML = `<div class="lcd"><i id="cpa"><svg viewBox="0 0 48 18"><path d="M3 16L24 4l21 12"/></svg></i><b id="cpf">${SN(S.f)}</b><em id="cpd"></em><span>${S.b}동</span></div><div class="ks">${sm.map(f => `<button class="k" data-cop="${f}"${cur(f)} aria-label="${FN(f)}"><b>${SN(f)}</b><i aria-hidden="true">${BR(SN(f))}</i></button>`).join('')}</div><div class="wd">${fs.filter(f => nm[f]).reverse().map(f => `<button class="k w" data-cop="${f}"${cur(f)} aria-label="${FN(f)} ${KNAME[f]()}"><b>${SN(f)}</b><span>${nm[f]}</span></button>`).join('')}</div><div class="ft"><button class="k" data-cop="out" aria-label="내리기"><svg viewBox="0 0 34 22"><path d="M12 3L4 11l8 8M22 3l8 8-8 8M17 3v16"/></svg></button><span aria-hidden="true">내리기</span></div>`; $('cop').hidden = false; $('cop').scrollTop = 0; $('cop').focus({ preventScroll: true }); void l;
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
  const from = S.lv, was = S.view; let q = p; if (!q) { if (from === 'site') q = { x: clamp(V.cam.position.x * .62, -900, 900), y: Math.min(V.cam.position.y, 120), z: clamp(V.cam.position.z * .62, -1100, 900), yaw: -cam.th, pit: -.12 }; else { const o = W.b[S.b].box, r = Math.max(o[3] - o[0], o[5] - o[2]) + 16; q = { x: (o[0] + o[3]) / 2 - r * .75, y: 46, z: (o[2] + o[5]) / 2 + r * .8, yaw: .75, pit: .04 }; } }
  S.lv = 'site'; S.u = null; S.cf = null; S.view = 'fly'; mount(); Object.assign(goal, q); Object.assign(cam, goal); V.cam.fov = $('stage').clientWidth < 600 ? 74 : 60; tk = 0; ui(); labels(); kick(); act(); setHash('site'); if (!p) hint(COARSE() ? '왼쪽 원으로 날고, 화면을 끌어 방향을 바꿉니다. 건물에 다가가면 들어갈 수 있습니다' : 'WASD로 비행 · 스페이스로 위 · Shift로 아래 · 건물에 다가가 E로 들어가기'); void was;
}
function outside() { // 실내에서 밖으로
  const l = loc(S.b, S.f), v = V.root.localToWorld(new THREE.Vector3(cam.x, 0, cam.z)), d = V.root.localToWorld(new THREE.Vector3(cam.x + Math.sin(cam.yaw), 0, cam.z - Math.cos(cam.yaw))).sub(v), ug = false, y = l.y + 1.6; let t = 0; while (t < 90 && solidAt(v.x + d.x * t, y, v.z + d.z * t, S.f === 1 ? 2.5 : 8)) t += .5; if (ug) { v.x = S.b === '101' ? -16 : 22; v.z = S.b === '101' ? 6 : -6; t = 0; }
  const x = v.x + d.x * t, z = v.z + d.z * t; toFly({ x, z, y: S.f <= 1 ? site.outer(x, z) + 1.65 : y, yaw: Math.atan2(d.x, -d.z) + (S.f <= 1 ? 0 : Math.PI), pit: 0 });
}
function nearB(m = 11) { let r = null, e = m; for (const s of SOL) { if (cam.y > s.y1 + 2 || cam.y < s.y0 - 3) continue; const d = edgeD(s.Q, cam.x, cam.z); if (d < e) { e = d; r = s; } } return r; }
function act() { // 상황 버튼
  const a = $('act'); let t = '', fn = null;
  if (S.view === 'fly') { const s = nearB(); if (s && EX[s.b]) { t = `${s.b}동 군관사 · 평면 자료 없음`; fn = () => noPlan(s.b); } else if (s) { const f = floorsOf(s.b).filter(f => f >= s.fs[0] && f <= s.fs.at(-1)).reduce((r, k) => loc(s.b, k).y <= cam.y ? k : r, s.fs[0]); t = `${s.b}동 ${FN(f)}으로 들어가기`; fn = () => { S.lv = 'floor'; openF(s.b, f, 'walk', [cam.x, cam.z]); }; } }
  else if (S.view === 'walk' && !S.u) { const l = loc(S.b, S.f), i = LF ? LF.L.reduce((r, q, n) => { const [x, z] = LF.at(q, 0, .1), d = Math.hypot(cam.x - x, cam.z - z); return d < r[1] && clear(cam.x, cam.z, ...LF.at(q, 0, .15)) ? [n, d] : r; }, [-1, 2.1])[0] : -1; void l; LI = i >= 0 && !inStair(cam.x, cam.z) ? i : -1; if (LI < 0 && !LS && hitUnit(cam.x, cam.z)) { t = '승강기홀로 나가기'; fn = () => enter(hall()); } }
  if (a.dataset.t !== t) { a.dataset.t = t; a.textContent = t; a.hidden = !t; } a._f = fn; if (S.view === 'walk') liftUi();
}

// ── 옆 패널 ──
function drawMap() { // 동 배치와 나란히 놓은 배치도(위쪽이 북서)
  const X = (x, z) => [((x + 118) * 4.55).toFixed(1), ((z + 74) * 4.55).toFixed(1)], pt = R => 'M' + R.map(p => X(...p).join(' ')).join('L') + 'Z', tr = (t, o) => { const q = []; for (let i = 0; i < t[2][0]; i++) q.push([t[0][i * 2] / 100 + o[0], t[0][i * 2 + 1] / 100 + o[1]]); return q; };
  const g = (b, d, x, z) => { const [u, v] = X(x, z); return `<g class="b${EX[b] ? ' ex' : ''}" data-b="${b}" tabindex="0" role="button" aria-label="${b}동${EX[b] ? ' 군관사' : ''}"><path d="${d}"/><text x="${u}" y="${v}">${b}</text></g>`; }, cap = (t, x, z, r) => { const [u, v] = X(x, z); return `<text class="cap" x="${u}" y="${v}"${r ? ` transform="rotate(${r} ${u} ${v})"` : ''}>${t}</text>`; }, one = b => P[F[b][1]].cv.map(t => pt(tr(t, P[F[b][1]].o))).join('');
  const SB = [[-88, -62.5], [-42, -52.5], [0, -52], [40, -56], [47.4, -49], [62.8, -49], [63.4, -39.6], [74.6, -35.6], [81, -10], [86, 68], [50, 76], [17, 93], ...site.D.t0.slice().reverse().slice(1).map(p => p.slice(0, 2))];
  $('map').innerHTML = `<rect class="lawn" x="0" y="0" width="1000" height="800" rx="16"/><path class="rail" d="M0 0H1000V${(-67 + 74) * 4.55}L${X(-88, -68)}L0 ${(-46 + 74) * 4.55}Z"/><path class="site" d="${pt(SB)}"/>${HOME.map(b => `<path class="pod" d="${one(b)}"/>`).join('')}${g('101', pt(tr(P[F[101][5]].ol, P[F[101][5]].o)), 16, 62)}${g('102', pt(tr(P[F[102][5]].ol, P[F[102][5]].o)), 57, 20.5)}${g('103', pt(tr(P[F[103][5]].ol, P[F[103][5]].o)), 16, -24)}${g('104', pt(site.D.fp[104]), -76, -31)}${g('105', pt(site.D.fp[105]), -45, 0)}${cap('철길 · 한강 쪽', -4, -65)}${cap('사육신공원', -72, 66)}${cap('광장', 12, 20)}${cap('상가', 66, 61)}<g class="n" transform="translate(945 742)"><path d="M0 0L30 -30M30 -30l-15 3M30 -30l-3 15"/><text x="-16" y="16">북</text></g>`;
}
const m2 = n => `${n}㎡`, count = b => { const c = {}; if (F[b]) for (const f in F[b]) for (const u of P[F[b][f]].units) if (TYPE[u[0]]) c[u[0]] = (c[u[0]] || 0) + 1; return c; };
function drawTypes() { $('types').innerHTML = T.map(t => `<button class="pill" data-u="${t[5][0][0]}" data-t="${t[0]}">${t[0]}<small>${t[4]}세대</small></button>`).join(''); }
function ui() {
  const lv = S.lv, sel = lv === 'site' ? S.sel : S.u ? null : S.b, fly = S.view === 'fly', walk = S.view === 'walk'; document.querySelectorAll('#map g.b').forEach(g => g.classList.toggle('on', g.dataset.b === sel)); document.querySelectorAll('[data-lv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lv === lv));
  document.querySelectorAll('#types .pill').forEach(b => b.setAttribute('aria-pressed', !!S.u && b.dataset.t === uname(S.u)));
  const vs = { site: [['orbit', '조감'], ['wide', '주변'], ['plan', '배치'], ['fly', '비행']], bldg: [['orbit', '외관'], ['cut', '단면'], ['fly', '비행']], floor: [['orbit', '조감'], ['plan', '평면'], ['walk', '실내']] }[lv]; $('views').innerHTML = vs.map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === 'cut' ? !!S.cf : k === 'orbit' && lv === 'bldg' ? !S.cf : k === 'wide' ? S.wide : k === 'orbit' && S.wide ? false : S.view === k}">${n}</button>`).join('');
  const opt = lv === 'site' ? [['mix', '평형 색', S.mix]] : lv === 'bldg' ? [...(EX[S.b] ? [] : [['mix', '평형 색', S.mix]]), ['around', '주변', S.around], ...(S.cf ? [['cut', '벽 낮추기', S.cut]] : [])] : walk ? [] : [['cut', '벽 낮추기', S.cut]]; if (!walk) opt.push(['lab', '이름표', S.lab]); $('opts').innerHTML = opt.map(([k, n, v]) => `<button data-o="${k}" aria-pressed="${!!v}">${n}</button>`).join(''); $('opts').hidden = !opt.length;
  $('stick').hidden = !(walk || fly); $('alt').hidden = !fly; $('exit').hidden = !(walk || fly); $('mini').hidden = $('door').hidden = !walk; $('cmp').hidden = walk || fly || !(lv === 'floor' && !S.u || lv === 'bldg' && S.cf); $('door').textContent = S.door ? '문 닫기' : '문 열기'; $('door').setAttribute('aria-label', S.door ? '문 모두 닫기' : '문 모두 열기'); $('exit').textContent = walk ? S.u ? '나가기' : '밖으로' : '조감으로'; $('tools').hidden = walk || fly; $('lvs').hidden = walk || fly; $('tag').hidden = !(walk || fly) ; if (!walk && !fly) { $('act').hidden = true; $('act').dataset.t = ''; }
  // 층 고르기 막대
  const fb = $('flr'), show = (lv === 'bldg' && !EX[S.b] || lv === 'floor' && !S.u) && !walk; fb.hidden = !show; if (show) { const fs = floorsOf(S.b), cur = lv === 'bldg' ? S.cf : S.f; fb.innerHTML = `<button data-st="1" aria-label="위층">▲</button><div class="fl">${fs.slice().reverse().map(f => `<button data-f="${f}" aria-pressed="${f === cur}">${SN(f)}</button>`).join('')}</div><button data-st="-1" aria-label="아래층">▼</button>`; const e = fb.querySelector('[aria-pressed=true]'), bx = fb.children[1]; if (e) bx.scrollTop = e.offsetTop - bx.clientHeight / 2 + 20; else bx.scrollTop = 0; }
  $('sun').setAttribute('aria-pressed', S.sun); $('sun').textContent = S.sun ? '켜짐' : '꺼짐'; $('sunb').hidden = !S.sun; document.querySelectorAll('#season button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === S.season)); $('hour').value = S.hour; $('hourv').textContent = `${S.hour | 0}:${String(Math.round(S.hour % 1 * 60)).padStart(2, '0')}`;
  $('mixs').hidden = lv !== 'site'; if (lv === 'site') mixTable(); $('info').innerHTML = S.ho ? hoInfo() : S.u ? unitInfo() : lv === 'site' && !S.sel ? siteInfo() : lv === 'floor' ? floorInfo() : bInfo(lv === 'site' ? S.sel : S.b);
}
const siteInfo = () => `<h2>전체 단지</h2><p>5개 동 556세대, 지하 3층 · 지상 최고 35층. 101·102·103동은 공공분양 263세대와 행복주택 85세대, 104·105동은 군관사 208세대입니다.</p><p style="margin-top:10px;color:var(--ink)">건물을 누르면 층 구성과 세대 배치가 나옵니다. <b>비행</b>으로 한강까지 날아가거나, 다가간 층에 바로 들어갈 수 있습니다.</p><button class="cta" data-v="fly">비행 시작</button><h3 class="hh">주변 1km</h3><div class="row lm">${LM.map((l, i) => `<button class="pill" data-lm="${i}">${l[0]}</button>`).join('')}</div><dl><div><dt>공공분양</dt><dd>263세대</dd></div><div><dt>행복주택</dt><dd>85세대</dd></div><div><dt>군관사</dt><dd>208세대</dd></div><div><dt>입주예정</dt><dd>2028.12</dd></div></dl><p class="nt">층고, 승강기 배치, 주변 건물 높이는 자료에 없어 추정했습니다. 지하층은 도면이 없어 넣지 않았습니다. 주변 지도 © OpenStreetMap contributors</p>`;
function goLm(i) { const [n, x, h, z, d, th, t] = LM[i]; if (S.lv !== 'site' || S.view !== 'orbit') { openSite(); } S.wide = true; Object.assign(goal, { tx: x, ty: Math.min(h * .4, 90), tz: z, d, th, ph: 1.16 }); hint(`${n} · ${t}`); ui(); labels(); kick(); }
// 동마다 평형별로 몇 세대인지
const SZ = ['59A', '59B'], sizes = b => { const c = count(b); return SZ.map(s => c[s] || 0); };
function mixTable() { if (!$('mixs').firstChild) $('mixs').innerHTML = mixHtml(); }
function mixHtml() { const R = HOME.map(b => [b, ...sizes(b)]), sum = SZ.map((_, i) => i + 1).map(i => R.reduce((a, r) => a + r[i], 0)), n = r => r.reduce((a, v) => a + v, 0); return `<h3>동별 평형 (세대)</h3><table class="mx"><thead><tr><th scope="col">동</th>${SZ.map(s => `<th scope="col">${s}</th>`).join('')}<th scope="col">계</th></tr></thead><tbody>${R.map(r => `<tr><th scope="row"><button data-ob="${r[0]}">${r[0]}</button></th>${r.slice(1).map((v, i) => `<td class="s${SZ[i]}${v ? '' : ' z'}">${v || '–'}</td>`).join('')}<td><b>${n(r.slice(1))}</b></td></tr>`).join('')}<tr class="t"><th scope="row">계</th>${sum.map(v => `<td>${v}</td>`).join('')}<td><b>${n(sum)}</b></td></tr></tbody></table><p class="nt">공공분양과 행복주택이 한 동에 섞여 있습니다. 104동 92세대·105동 116세대는 군관사(74형)로, 공고문에 따르면 분양하거나 임대하지 않습니다.</p>`; }
// 층×호 배치표: 칸을 누르면 그 세대가 모형에 표시된다
const SHELL = { P: 'PIT', S: '스카이라운지', G: '게스트하우스', C: '주민카페', D: '방과후돌봄', T: '커뮤니티' }, LOW = { 101: '작은도서관·멀티룸', 102: '실내놀이터·육아방', 103: '피트니스센터' };
function hoTable(b) {
  if (!F[b]) return ''; const o = PL.of(b), top = o.fs.at(-1), lo = LO[b], cur = S.ho && S.ho.b === b ? S.ho : null, h = [], row = f => top - f + 2; h.push(`<i style="grid-area:1/1">층</i>`); for (let l = 0; l < o.n; l++) h.push(`<i style="grid-area:1/${l + 2}">${l + 1}호</i>`);
  for (let f = top; f >= lo; f--) { const cs = o.fl[f] || [], used = new Set(), p = P[F[b][f]]; h.push(`<b class="${S.lv !== 'site' && (S.lv === 'floor' ? S.f : S.cf) === f ? 'on' : ''}" style="grid-area:${row(f)}/1">${f}</b>`);
    for (const c of cs) { used.add(c.line); const on = cur && cur.f === f && cur.i === c.i; h.push(`<button data-ho="${b}|${f}|${c.i}" aria-pressed="${!!on}" aria-label="${f}층 ${hoName(c)} ${c.t} 타입" style="--c:${css(c.t)};grid-area:${row(f)}/${c.line + 2}">${c.t}</button>`); }
    for (let l = 0; l < o.n; l++) if (!used.has(l)) { const i = p.no.indexOf(l + 1), k = i < 0 ? '' : SHELL[p.units[i][0].slice(3)] || ''; h.push(`<u style="grid-area:${row(f)}/${l + 2}"${k.length > 3 ? ' class="sm"' : ''}>${k}</u>`); } }
  h.push(`<b style="grid-area:${top - lo + 3}/1">1·2</b><u style="grid-area:${top - lo + 3}/2/auto/-1">${LOW[b]}</u>`);
  const c = sizes(b); return `<h3 class="hh">층·호별 평형</h3><p class="lg">${SZ.map((s, i) => c[i] ? `<span class="s${s}"><i></i>${s} ${c[i]}</span>` : '').join('')}<span><u></u>세대 없음</span></p><div class="ho" style="--n:${o.n}">${h.join('')}</div><p class="nt">층과 호수는 팸플릿의 동호배치도를 그대로 옮겼습니다. PIT는 배관·설비가 지나는 층입니다.</p>`;
}
function hoInfo() { const { b, f, i } = S.ho, c = hoOf(b, f, i), { t, v } = TYPE[c.t]; return `<button class="back" data-hx>← ${b}동 ${S.lv === 'floor' ? FN(f) : '전체'}</button><h2>${hoName(c)}</h2><p>${b}동 ${f}층 · ${t[0]} ${esc(v)} · 전용 ${m2(t[1])}</p><button class="cta" data-hin>이 세대로 들어가기</button><button class="cta alt" data-u="${c.t}">${t[0]} 평면·면적 보기</button>${hoTable(b)}`; }
const runs = a => { const o = []; for (const f of a) { const l = o.at(-1); if (l && l[1] === f - 1) l[1] = f; else o.push([f, f]); } return o.map(([p, q]) => q - p > 1 ? `${p}–${q}` : q > p ? `${p}·${q}` : p).join('·'); };
function bInfo(b) {
  if (EX[b]) return `<h2>${b}동</h2><p>군관사 · 지상 ${EX[b]}층 · ${{ 104: 92, 105: 116 }[b]}세대(74형)</p><div class="fin"><i style="background:linear-gradient(90deg,#2e3335 0 40%,#bfbaad 40% 52%,#36393f 52%)"></i><div><b>${FIN[b].n}</b><span>${FIN[b].d}</span></div></div><p style="margin-top:12px">저층부: ${{ 104: '피트니스센터, 경로당', 105: '어린이집, 주민공동시설' }[b]}. 모집공고문에 전체가 군관사이며 분양하거나 임대하지 않는다고 적혀 있습니다. 외장과 창 배열은 단지 모형 사진을 보고 옮겼습니다.</p>${S.lv === 'site' ? `<button class="cta" data-ob="${b}">${b}동 열기</button>` : ''}`;
  const c = count(b), n = Object.values(c).reduce((a, v) => a + v, 0), fs = floorsOf(b);
  return `<h2>${b}동</h2><p>지상 ${fs.at(-1)}층 · ${n}세대 (공공분양 + 행복주택)</p><div class="fin"><i style="background:linear-gradient(90deg,#3b3834 0 40%,#bfbaad 40% 52%,#3a3f4a 52%)"></i><div><b>${FIN[b].n}</b><span>${FIN[b].d}</span></div></div>
  ${S.lv === 'site' ? `<button class="cta" data-ob="${b}">${b}동 열기</button>` : `<button class="cta" data-go>${FN(S.f)} 실내로 들어가기</button><button class="cta alt" data-of>${FN(S.f)} 평면 보기</button>`}
  <div class="row" style="margin-top:14px">${Object.keys(c).sort().map(t => `<button class="pill" data-u="${t}">${t}<small>${c[t]}세대</small></button>`).join('')}</div>${hoTable(b)}`;
}
function floorInfo() {
  const l = loc(S.b, S.f), us = PL.of(S.b).fl[S.f] || [], sh = l.p.units.map(u => SHELL[u[0].slice(3)]).filter(Boolean), rm = [...new Set([...l.p.t2.map(t => t[0]), ...sh])].filter(n => !/^(화장실.*|복도|홀|PIT|커뮤니티)$/.test(n)), bare = sh.some(n => /스카이|게스트|카페|돌봄/.test(n));
  return `<button class="back" data-ob="${S.b}">← ${S.b}동 전체</button><h2>${S.b}동 ${FN(S.f)}</h2><p>${us.length ? us.length + '세대' : S.f === 1 ? '커뮤니티와 공동현관' : S.f === 2 ? '커뮤니티 상부·설비' : '공용시설'} · 바닥 높이 지반에서 ${+l.y.toFixed(2)}m</p><button class="cta" data-go>실내로 들어가기</button>
  ${us.length ? `<div class="row" style="margin-top:14px">${us.map(c => `<button class="pill" data-ho="${S.b}|${S.f}|${c.i}">${hoName(c)}<small>${c.t}</small></button>`).join('')}</div>` : ''}${rm.length ? `<p style="margin-top:12px">${rm.map(esc).join(' · ')}</p>` : ''}${bare ? '<p class="nt">평면이 공개되지 않은 시설은 빈 방으로 두었습니다.</p>' : ''}${S.f === 1 ? '<p class="nt">커뮤니티는 팸플릿 1층 평면을 옮긴 것이고, 가구와 공동현관 위치는 추정입니다.</p>' : ''}${hoTable(S.b)}`;
}
function unitInfo() {
  const { t, v } = TYPE[S.u], rs = built.units[0].rooms.filter(r => !r.v), mx = Math.max(...rs.map(r => r.a)), wh = HOME.filter(b => count(b)[S.u]);
  return `<button class="back" data-ob="${S.b}">← ${S.b}동으로</button><h2>${t[0]} 타입</h2><p>${esc(v)} · ${wh.join('·')}동</p>
    <button class="cta" data-go>실내로 들어가기</button>
    <dl><div><dt>전용면적</dt><dd>${m2(t[1])}</dd></div><div><dt>공급면적</dt><dd>${m2((t[1] + t[2]).toFixed(2))}</dd></div><div><dt>계약면적</dt><dd>${m2(t[3].toFixed(2))}</dd></div><div><dt>세대수</dt><dd>${t[4]}세대</dd></div></dl>
    <ul class="rooms">${rs.sort((a, b) => b.a - a.a).map(r => `<li><span>${esc(r.n)}</span><i class="${r.k ? 'k' : ''}" style="--w:${Math.max(3, r.a / mx * 100)}%"></i><span>${r.a.toFixed(1)}㎡</span></li>`).join('')}</ul><p class="nt">발코니 확장형 평면입니다. 방 넓이는 벽 안쪽을 잰 값으로 확장 부분을 포함합니다. 가구는 예시입니다.</p>`;
}

// ── 이름표 ──
let L = [];
function labels() {
  const box = $('labels'); box.textContent = ''; L = []; if (S.view === 'walk') return; const add = (h, x, y, z, u, d, loc_) => { const e = document.createElement('b'); e.innerHTML = h; if (u) e.className = 'u'; box.append(e); const p = new THREE.Vector3(x, y, z); if (loc_) V.root.localToWorld(p); L.push({ e, p, u, d }); }, hh = S.cut ? 1.15 : 2.1;
  if (S.lv === 'site') { if (S.wide) add('동작구수방사', 0, 122, 10, 1, 1e9); else for (const b in MAP) { const q = W.b[b].box; add(b, (q[0] + q[3]) / 2, q[4] + 4, (q[2] + q[5]) / 2, 1, 1e9); } if (S.view !== 'fly') { if (!S.wide) for (const [n, x, y, z] of [['중앙광장', 12, 7, 12], ['물놀이터', -24, 6, -34], ['피트니스센터', 24, 9, -14], ['실내놀이터', 36, 9, 11], ['작은도서관', 36, 9, 51], ['근린생활시설', 66, 11, 62], ['방음벽', -30, 17, -53], ['사육신공원', -60, 22, 70]]) add(n, x, y, z, 0, 1e9); for (const l of LM) add(l[0] + (l[0] === '원효대교' ? '<small>1.2km</small>' : ''), l[1], l[2], l[3], 0, 1e9); add('한강', 420, -8, -520, 0, 1e9); } return; }
  if (!built) return; V.root.updateMatrixWorld();
  for (const u of built.units) { if (!S.u) { let A = 0, X = 0, Z = 0; for (const r of u.rooms) for (const q of r.r) { const a = q[2] * q[3]; A += a; X += a * (q[0] + q[2] / 2); Z += a * (q[1] + q[3] / 2); } if (S.lv === 'floor' && !hoOf(S.b, S.f, u.i)) { add(SHELL[u.t.slice(3)] || '', X / A / 100, 1.6, Z / A / 100, 0, 1e9, 1); continue; } add(ho1(u), X / A / 100, S.cut ? 1.2 : 1.6, Z / A / 100, 1, 0, 1); } if (S.lv === 'floor') for (const [n, x, z] of u.lab) { const r = u.rooms.find(r => r.n === n); add(esc(n) + (S.u && r ? `<small>${r.a.toFixed(1)}㎡</small>` : ''), x, /거실|주방|식당/.test(n) || r && r.a > 14 ? hh * .6 : hh, z, 0, S.u ? 1e9 : 30, 1); } }
  if (!S.u) for (const [n, x, z] of plate.t2) add(esc(n), x / 100, S.cut ? .8 : 1.5, z / 100, 0, 1e9, 1);
}
const ho1 = u => { const c = S.lv === 'floor' || S.cf ? hoOf(S.b, S.lv === 'floor' ? S.f : S.cf, u.i) : null; return (c ? `${hoName(c)} ` : '') + uname(u.t); };
const seen = l => { const o = V.cam.position, d = new THREE.Vector3().subVectors(l.p, o), n = d.length(); d.divideScalar(n); for (const b in MAP) { const q = W.b[b].box; if (l.p.x > q[0] - 1 && l.p.x < q[3] + 1 && l.p.z > q[2] - 1 && l.p.z < q[5] + 1) continue; const t = boxHit(q, o, d); if (t > 0 && t < n - 2) return false; } return true; };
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
function hitB(cx, cy, only) { const d = rayDir(cx, cy), o = V.cam.position; let r = null, e = 1e9; for (const b in W.b) { if (only ? !only.includes(b) : !MAP[b]) continue; const t = boxHit(W.b[b].box, o, d); if (t && t < e) { e = t; r = { b, y: o.y + d.y * t }; } } return r; }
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
  document.addEventListener('click', e => { const q = e.target.closest('[data-b],[data-ob],[data-u],[data-f],[data-st],[data-of],[data-go],[data-v],[data-s],[data-o],[data-lv],[data-cop],[data-call],[data-ho],[data-hx],[data-hin],[data-lm]'); if (!q) return; const d = q.dataset; let sh = 1; if (d.call) { callLift(+d.call); return; } if (d.cop) { if (d.cop === 'out') { if (LS?.st === 'in' && !TW) leave(LF.L[LS.i]); } else goLift(+d.cop); return; } if (d.lm) { goLm(+d.lm); sheet(false); return; }
    if (d.ho) { const [b, f, i] = d.ho.split('|'); pickHo(b, +f, +i); } else if ('hx' in d) { S.ho = null; pick = null; mount(); } else if ('hin' in d) enterHo(); else if (d.lv) { d.lv === 'site' ? openSite() : d.lv === 'bldg' ? openB(S.sel || S.b) : openF(S.sel || S.b, S.f); sh = 0; } else if (d.b) S.lv === 'floor' && !S.u && !EX[d.b] ? openF(d.b, S.f) : S.lv === 'site' && S.sel !== d.b ? (hl(d.b), ui(), kick()) : openB(d.b); else if (d.ob) openB(d.ob); else if (d.u) openU(d.u); else if (d.f) floorTo(+d.f); else if (d.st) { const fs = floorsOf(S.b), i = fs.indexOf(S.lv === 'bldg' && !S.cf ? fs.at(-1) + 1 : S.f); floorTo(S.lv === 'bldg' && !S.cf ? fs.at(-1) : fs[clamp(i + +d.st, 0, fs.length - 1)]); sh = 0; } else if ('of' in d) openF(S.b, S.f); else if ('go' in d) { if (S.lv === 'bldg') openF(S.b, S.f, 'walk'); else setView('walk'); } else if (d.v) setView(d.v); else if (d.s) { S.season = +d.s; light(); sh = 0; } else if (d.o) { S[d.o] = !S[d.o]; if (d.o === 'lab') { ui(); kick(); } else mount(); sh = 0; } if (sh) sheet(false); });
  $('map').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.b) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  $('sun').onclick = () => { S.sun = !S.sun; light(); }; $('hour').oninput = e => { S.hour = +e.target.value; light(); }; $('grab').onclick = () => sheet(); $('act').onclick = () => $('act')._f?.(); $('door').onclick = () => setDoors(!S.door); $('mini').onclick = () => { MP?.toggle(); kick(); }; $('exit').onclick = () => { if (S.view === 'walk') { if (S.u) setView('orbit'); else outside(); } else { S.view = 'orbit'; mount(1); } };
  let y0 = null; $('side').addEventListener('touchstart', e => { y0 = $('side').scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true }); $('side').addEventListener('touchend', e => { if (y0 === null) return; const d = e.changedTouches[0].clientY - y0; if (d < -36) sheet(true); if (d > 60) sheet(false); }, { passive: true });
  addEventListener('resize', () => { if (S.view === 'walk') MP?.render(); V.dirty = true; kick(); }); addEventListener('hashchange', route); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
function floorTo(f) { S.f = f; S.ho = null; if (S.lv === 'bldg') { const a = !S.cf; S.cf = f; const o = { ...goal }; mount(a); if (!a) Object.assign(goal, o, { ty: loc(S.b, f).y - 2 }); } else { pick = null; mount(); setHash(`b-${S.b}-${f}`); } }
function sheet(o) { const s = $('side'), v = o ?? !s.classList.contains('open'); s.classList.toggle('open', v); $('grab').setAttribute('aria-expanded', v); if (!v) s.scrollTop = 0; }
function theme() { const t = document.documentElement.dataset.theme; V.night = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; document.body.classList.toggle('night', V.night); if (V.sv) { V.lights(); V.invalidate(1); } }
function light() { V.sunOn = S.sun; V.hour = S.hour; V.season = S.season; V.lights(); V.invalidate(1); ui(); kick(); }
function pan(dx, dy) { const k = 2 * goal.d * Math.tan(V.cam.fov * Math.PI / 360) / V.h, s = Math.sin(goal.th), c = Math.cos(goal.th), cp = Math.cos(goal.ph), f = S.view === 'plan' ? 1 : 1 / Math.max(.35, cp); if (S.lv === 'bldg' && cp < .55) { goal.tx -= dx * c * k; goal.tz += dx * s * k; goal.ty = clamp(goal.ty + dy * k, -2, W.b[S.b].box[4] + 3); return; } goal.tx -= (dx * c + dy * f * s) * k; goal.tz -= (-dx * s + dy * f * c) * k; const B = S.lv === 'site' ? [-1000, -1200, 1050, 1000] : S.lv === 'bldg' ? [W.b[S.b].box[0] - 25, W.b[S.b].box[2] - 25, W.b[S.b].box[3] + 25, W.b[S.b].box[5] + 25] : [-12, -12, Math.max(plate.w, plate.h) + 12, Math.max(plate.w, plate.h) + 12]; goal.tx = clamp(goal.tx, B[0], B[2]); goal.tz = clamp(goal.tz, B[1], B[3]); }
function zoom(k, x, y) { // 손가락(커서)이 가리키는 곳을 향해 확대
  const f = S.view === 'plan' ? 1 / Math.tan(4 * Math.PI / 180) / 3 : 1, mx = S.lv === 'site' ? 2600 : S.lv === 'bldg' ? 420 : Math.hypot(plate.w, plate.h) * 3.5, mn = S.lv === 'site' ? 24 : S.lv === 'bldg' ? 9 : 3, d = goal.d; goal.d = clamp(goal.d * k, mn * f, mx * f); if (x !== undefined && k < 1) { const p = ray(x, y, goal.ty), q = 1 - goal.d / d; if (p && Math.hypot(p[0] - goal.tx, p[1] - goal.tz) < goal.d * 1.2) { goal.tx += (p[0] - goal.tx) * q; goal.tz += (p[1] - goal.tz) * q; } } kick();
}
function tap(x, y) {
  if (S.view === 'fly') return; if (S.view === 'walk') { if (busy()) return; const p0 = ray(x, y, V.root.position.y + cam.y); if (!p0) return; const p = local(p0); if (Math.hypot(p[0] - cam.x, p[1] - cam.z) < 14 && !built.blocked(...p) && clear(cam.x, cam.z, ...p) && !inStair(p[0], p[1]) && !inStair(cam.x, cam.z)) { goal.x = p[0]; goal.z = p[1]; kick(); } return; }
  if (S.lv === 'site') { const h = hitB(x, y); if (!h) { hl(null); ui(); kick(); return; } if (S.sel === h.b) { openB(h.b); return; } hl(h.b); ui(); hint(`${h.b}동 · 한 번 더 누르면 엽니다`); kick(); return; }
  if (S.lv === 'bldg' && S.mix && !EX[S.b]) { const c = hitHo(x, y); if (!c) { if (S.ho) { S.ho = null; hl(null); ui(); kick(); } return; } if (S.ho && S.ho.f === c.f && S.ho.i === c.i) { enterHo(); return; } const q = c.low || c; pickHo(S.b, q.f, q.i, 1); return; }
  if (S.lv === 'bldg') { if (noPlan(S.b)) return; const h = hitB(x, y, [S.b]); if (!h) return; const fs = floorsOf(S.b), f = fs.reduce((r, k) => loc(S.b, k).y <= h.y ? k : r, fs[0]); if (S.cf && f >= S.cf) { openF(S.b, S.cf); return; } floorTo(f); hint(`${FN(f)} · 한 번 더 누르면 이 층만 봅니다`); return; }
  if (S.u) return; const p0 = ray(x, y, 0); if (!p0) return; const u = hitUnit(...local(p0)); if (!u) { pick = null; S.ho = null; V.highlight([]); ui(); kick(); return; }
  if (!TYPE[u.t]) { hint(`${SHELL[u.t.slice(3)] || '공용시설'} · 평면이 공개되지 않은 곳입니다`); return; } if (pick === u.i) { openU(u.t); return; } pick = u.i; const c = hoOf(S.b, S.f, u.i); S.ho = { b: S.b, f: S.f, i: u.i }; V.highlight(u.rooms.flatMap(r => r.r)); ui(); hint(`${hoName(c)} · ${uname(u.t)} ${TYPE[u.t].v} · 한 번 더 누르면 세대만 봅니다`); kick();
}
function clear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .1); for (let i = 1; i <= n; i++) if (built.blocked(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) === 1) return false; return true; }
const solid = (x, z) => { for (let a = 0; a < 8; a++) if (built.blocked(x + Math.cos(a * .785) * .2, z + Math.sin(a * .785) * .2) === 1) return true; return false; };
// 계단실 안이면 지역 좌표와 갈 수 있는 두 높이를 준다
function inStair(x, z) { if (!plate) return null; for (const s of plate.st) { const g = stairGeo(s), dx = x - g.cx, dz = z - g.cz, lx = g.m[0] * dx + g.m[1] * dz, lz = g.m[2] * dx + g.m[3] * dz; if (Math.abs(lx) < g.W / 2 && lz > -g.D / 2 && lz < g.f0) return { lx, lz, g, t: clamp((g.f0 - lz) / (g.run * g.n), 0, 1), land: lz < g.lz + g.ld + .05 }; } return null; }
function stairY(q, y, a, b) { const c = q.lx > 0 || q.land && y > -.4 * b ? [a * q.t, -2 * b + b * q.t] : [-b * q.t, 2 * a - a * q.t]; return c.reduce((r, v) => Math.abs(v - y) < Math.abs(r - y) ? v : r); }
function stepWalk(nx, nz) {
  if (solid(nx, nz)) return false; const l = S.u ? { up: FH, dn: FH } : loc(S.b, S.f), a = l.up / 2, b = l.dn / 2, p = inStair(goal.x, goal.z), q = inStair(nx, nz); if (!q) { if (p && Math.abs(goal.y) > .5) return false; goal.x = nx; goal.z = nz; goal.y = 0; return true; }
  if (p && Math.sign(p.lx) !== Math.sign(q.lx) && !(p.land && q.land)) return false; const y = stairY(q, goal.y, a, b); if (Math.abs(y - goal.y) > .75) return false; const fs = S.u ? [1] : floorsOf(S.b); if (y < -.12 && fs[0] === S.f || y > a + .04 && fs.at(-1) === S.f || S.u) { if (!S.u && $('hint').hidden) hint(y < 0 ? '가장 아래층입니다' : '맨 위층입니다'); return false; } goal.x = nx; goal.z = nz; goal.y = y;
  if (y > a * 1.12) { goFloor(fs[fs.indexOf(S.f) + 1], 1, -2 * a); hint(FN(S.f)); } else if (y < -b * 1.12) { goFloor(fs[fs.indexOf(S.f) - 1], 1, 2 * b); hint(FN(S.f)); } return true;
}

const zoneP = () => { if (!plate.pf) return ''; const x = cam.x * 100, z = cam.z * 100; for (const [, n, v, ix] of plate.pf) for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 2, ix[i + 1] * 2, ix[i + 2] * 2], s = (p, q) => (v[q] - v[p]) * (z - v[p + 1]) - (v[q + 1] - v[p + 1]) * (x - v[p]), d = s(a, b), e = s(b, c), f = s(c, a); if (d >= 0 && e >= 0 && f >= 0 || d <= 0 && e <= 0 && f <= 0) return n; } return ''; };
let last = 0, tk = 0;
function loop(t = 0) {
  raf = requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const k = 1 - Math.exp(-dt * 14), c = V.cam;
  if (FP()) {
    const fly = S.view === 'fly'; let f = (keys.w || keys.arrowup || keys['ㅈ'] ? 1 : 0) - (keys.s || keys.arrowdown || keys['ㄴ'] ? 1 : 0), s = (keys.d || keys['ㅇ'] ? 1 : 0) - (keys.a || keys['ㅁ'] ? 1 : 0), u = up_ + (keys[' '] || keys.q ? 1 : 0) - (keys.shift || keys.z ? 1 : 0); goal.yaw += ((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * dt * 1.8; if (st) { s = st[0]; f = -st[1]; }
    if (fly) {
      const gy = site.outer(goal.x, goal.z) + 1.65, al = goal.y - gy, sp = al < .6 ? 5 : clamp(9 + al * .36, 9, 95); if (f || s || u) { const cp = al < .6 ? 1 : Math.cos(cam.pit), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); let nx = goal.x + (sy * f * cp + cy * s) * sp * dt, nz = goal.z + (-cy * f * cp + sy * s) * sp * dt, ny = goal.y + (al < .6 && !u ? 0 : Math.sin(cam.pit) * f * sp * dt) + u * clamp(sp * .6, 5, 20) * dt; const inB = (x, y, z) => solidAt(x, y, z) || inCtx(x, y, z), now = inB(goal.x, goal.y, goal.z); if (now || !inB(nx, goal.y, goal.z)) goal.x = clamp(nx, -1040, 1080); if (now || !inB(goal.x, goal.y, nz)) goal.z = clamp(nz, -1290, 1040); if (now || !inB(goal.x, ny, goal.z)) goal.y = ny; kick(); }
      const g2 = site.outer(goal.x, goal.z) + 1.65; goal.y = clamp(al < .6 && !u ? g2 : goal.y, g2, 460);
    } else if ((f || s) && !busy()) { const v = 2.1 * dt, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), dx = (sy * f + cy * s) * v, dz = (-cy * f + sy * s) * v; if (!stepWalk(goal.x + dx, goal.z + dz)) { stepWalk(goal.x + dx, goal.z) || stepWalk(goal.x, goal.z + dz); } kick(); if (!S.u && S.f === 1) { const b = plate.bb; if (goal.x < b[0] / 100 - .4 || goal.z < b[1] / 100 - .4 || goal.x > b[2] / 100 + .4 || goal.z > b[3] / 100 + .4) { outside(); return; } } }
    if (keys.arrowleft || keys.arrowright) kick(); if (!fly) liftTick(dt, performance.now()); if (!fly && V.doorStep(dt, o => S.door || nearDoor(o))) kick(); const ks = 1 - Math.exp(-dt * (fly ? 9 : 7)); for (const q of ['x', 'y', 'z', 'yaw', 'pit']) { const d = goal[q] - cam[q]; cam[q] += d * (q === 'yaw' || q === 'pit' ? k : q === 'y' && !fly ? 1 - Math.exp(-dt * 12) : ks); if (Math.abs(d) > .0015) kick(); }
    if (!fly) MP?.draw(cam.x, cam.z, cam.yaw); const lx = Math.sin(cam.yaw) * Math.cos(cam.pit), ly = Math.sin(cam.pit), lz = -Math.cos(cam.yaw) * Math.cos(cam.pit); if (fly) { c.near = clamp((cam.y - site.outer(cam.x, cam.z)) * .02, .25, 2); c.position.set(cam.x, cam.y, cam.z); c.lookAt(cam.x + lx, cam.y + ly, cam.z + lz); } else { c.near = .06; const a = V.root.localToWorld(new THREE.Vector3(cam.x, cam.y + 1.55, cam.z)), b = V.root.localToWorld(new THREE.Vector3(cam.x + lx, cam.y + 1.55 + ly, cam.z + lz)); c.position.copy(a); c.lookAt(b); }
    if (tk++ % 6 === 0) { act(); let a, b; if (fly) { const n = nearB(20); a = n ? n.b + '동 앞' : '동작구수방사'; b = `지면 위 ${Math.max(0, cam.y - site.outer(cam.x, cam.z) - 1.6).toFixed(0)}m`; } else { const u = hitUnit(cam.x, cam.z), r = u && u.rooms.find(r => r.r.some(q => cam.x * 100 >= q[0] && cam.x * 100 <= q[0] + q[2] && cam.z * 100 >= q[1] && cam.z * 100 <= q[1] + q[3])), z = !u && plate.fl.find(q => q[2].some(q => cam.x * 100 >= q[0] && cam.x * 100 <= q[0] + q[2] && cam.z * 100 >= q[1] && cam.z * 100 <= q[1] + q[3])); a = S.u ? uname(S.u) + ' 타입' : `${S.b}동 ${FN(LS?.st === 'go' ? LS.now : S.f)}`; b = inCar() ? '승강기' : inStair(cam.x, cam.z) ? '계단' : u ? (S.u ? '' : ho1(u) + ' · ') + (r ? r.n : '현관') : z ? z[1].replace(/_/g, ' ') : zoneP() || '공용 공간'; } if ($('tt').textContent !== a) $('tt').textContent = a; if ($('ts').textContent !== b) $('ts').textContent = b; }
  } else {
    for (const q of ['tx', 'ty', 'tz', 'th', 'ph', 'd']) { const d = goal[q] - cam[q]; cam[q] += d * k; if (Math.abs(d) > (q === 'd' ? .0006 * goal.d : q === 'th' || q === 'ph' ? .0006 : .00002 * goal.d + .0004)) kick(); else cam[q] = goal[q]; }
    compass(); const s = Math.sin(cam.ph); c.near = S.view === 'plan' ? Math.max(1, cam.d - 160) : Math.max(.15, cam.d * .02); c.position.set(cam.tx + cam.d * s * Math.sin(cam.th), cam.ty + cam.d * Math.cos(cam.ph), cam.tz + cam.d * s * Math.cos(cam.th)); if (V.fog) { const n = Math.max(900, cam.d * 1.2); if (V.fog.near !== n) { V.fog.near = n; V.fog.far = n + 2700; } } if (V.world) { const g = site.outer(c.position.x, c.position.z) + 1.5; if (c.position.y < g) c.position.y = g; } c.up.set(-Math.sin(cam.th) * (s < .1 ? 1 : 0), s < .1 ? 0 : 1, -Math.cos(cam.th) * (s < .1 ? 1 : 0)); c.lookAt(cam.tx, cam.ty, cam.tz); c.up.set(0, 1, 0);
  }
  const m = moving > 0; if (m) moving--; c.updateMatrixWorld(); if (m && S.view !== 'walk' && L.length) { V.size(); c.clearViewOffset(); c.updateProjectionMatrix(); placeLabels(); } V.frame(m);
}
window.__app = { get SOL() { return SOL; }, S, solid, inStair, stairGeo, get V() { return V; }, get W() { return W; }, cam, goal, openSite, openB, openF, openU, setView, frameAll, floorTo, mount, light, toFly, outside, enter, evs, hall, facing, stepWalk, act, callLift, goLift, stops, get lift() { return { LF, LS, LI, TW, TL }; }, step: () => { moving = 2; cancelAnimationFrame(raf); loop(last + 16); cancelAnimationFrame(raf); }, stop: () => cancelAnimationFrame(raf), get built() { return built; }, get plate() { return plate; }, floorsOf, loc };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ hour: S.hour, season: S.season, cut: S.cut, lab: S.lab, mix: S.mix, sun: S.sun, around: S.around })); hot?.ready ? hot.ready(start) : start(hot?.data);
