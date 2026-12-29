// 승강기 전시장: 모델을 고르고, 부르고, 타고, 지하 4층부터 지상 59층까지 오간다
import { Lifts as Bronze } from './bronze.js';
import { Lifts as Titan, fonts as f1, BR } from './titan.js';
import { Lifts as Hotel, fonts as f2 } from './hotel.js';
import { build } from './hall.js';
const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const FS = [-4, -3, -2, -1, ...Array.from({ length: 59 }, (_, i) => i + 1)], SN = f => f < 0 ? 'B' + -f : String(f), FN = f => f < 0 ? `지하 ${-f}층` : `${f}층`;
const NM = { 59: 'Sky Lounge', 1: 'Lobby' }, KO = f => f < 0 ? '주차장' : f === 1 ? '로비' : f === 59 ? '스카이라운지' : '승강기홀', EN = f => f < 0 ? 'Parking' : NM[f] || 'Elevator Hall';
const M = {
  hotel: { n: '호텔 브론즈', s: '금빛 청동과 가죽, 대리석', C: Hotel, q: { hw: .62, T: .3, c: 0, hf: 1.05, back: -2.7, la: .45, ra: .45 }, at: ['동작구수방사 102동', '../dongjak/#b-102-20'], d: '롯데월드타워 시그니엘의 객실 승강기 영상을 보고 만든 세 번째 모델입니다.', p: [['승강장', '무늬목 벽과 회색 대리석 문틀. 오른쪽 위 유리 막대가 올라갈 때 노랗게, 내려갈 때 푸르게 켜집니다.'], ['카 안', '마름모를 눌러 새긴 녹회색 가죽 벽, 푸른 빛이 번지는 손잡이, 결을 맞댄 흰 대리석 바닥.'], ['버튼', '투명한 모서리의 검은 유리 버튼. 누르면 호박색으로 켜지고, 숫자는 1이 I처럼 생긴 옛 활자입니다.']] },
  titan: { n: '티타늄', s: '짙은 금속과 금빛 타공판', C: Titan, q: { hw: .6, T: .22, c: 0, hf: 1.0, back: -2.5, la: .45, ra: .45 }, at: ['송파 창의혁신 201동', '../songpa/#b-201-5'], d: '신축 아파트 승강기 영상을 보고 만든 두 번째 모델입니다. 구룡마을에도 있습니다.', p: [['승강장', '짙은 티타늄색 문과 깊은 문틀. 왼쪽 기둥의 세로 막대가 올라갈 때 위쪽, 내려갈 때 아래쪽이 밝습니다.'], ['카 안', '베이지 벽, 금빛 타공판, 검은 거울 뒷벽, 천장 테두리 조명.'], ['버튼', '은색 테의 회갈색 버튼과 점자. 누르면 테가 푸른 흰빛으로 켜집니다.']] },
  bronze: { n: '청동 마름모', s: '마름모 선을 넣은 청동 문', C: Bronze, q: { hw: .6, T: .11, c: 0, hf: 1.0, back: -2.5, la: .45, ra: .45 }, at: null, d: '동작구수방사에 처음 넣었던 첫 번째 모델입니다. 지금은 이 전시장에만 있습니다.', p: [['승강장', '두 문짝이 만나 마름모가 되는 청동 문. 오른쪽 위 등이 올라갈 때 초록, 내려갈 때 빨강으로 켜집니다.'], ['카 안', '베이지 금속판과 나무색 옆벽, 대리석 무늬 바닥.'], ['버튼', '홀수와 짝수를 두 줄로 엇갈려 놓은 버튼. 누르면 노란 테가 켜집니다.']] }
};
const S = { m: 'hotel', f: 1 }; let THREE, V, A = null, moving = 0, raf = 0, last = 0, tk = 0; const made = {};
const cam = { x: 0, z: 3, yaw: 0, pit: 0 }, goal = { ...cam }, PHONE = () => innerWidth <= 760, POR = () => $('stage').clientWidth < 600, LIVE = () => !PHONE() || document.body.classList.contains('fp');
const kick = () => { moving = 6; }; let ht; const hint = t => { const h = $('hint'); h.textContent = t; h.hidden = false; clearTimeout(ht); ht = setTimeout(() => h.hidden = true, 4200); };
const setHash = () => { try { history.replaceState(null, '', `#${S.m}${S.f === 1 ? '' : '-' + S.f}`); } catch { } };

// ── 소리: 호출음(call), 층 버튼음(dest), 도착음(arr). 통째로 받아 두고, 도착음은 층을 누를 때 미리 풀어 둔다(iOS) ──
const SND = {}; for (const k of ['call', 'dest', 'arr']) fetch(`data/lift_${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { const a = SND[k] = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))); a.preload = 'auto'; }).catch(e => console.warn('승강기 소리', k, e));
const ring = k => { const a = SND[k]; if (!a) return; a.muted = false; a.currentTime = 0; a.play().catch(() => { }); }, arm = k => { const a = SND[k]; if (!a || a.armed) return; a.armed = 1; a.muted = true; a.play().then(() => { if (a.muted) { a.pause(); a.currentTime = 0; a.muted = false; } }).catch(() => { a.muted = false; }); };

// ── 모델과 층 ──
function model(m, f = S.f) { // 모델을 세운다
  if (!M[m]) m = 'hotel'; reset(); S.m = m; S.f = FS.includes(f) ? f : 1; const o = M[m]; if (!made[m]) { const Q = { x: 0, z: 0, D: [0, 1], o: 'S', v: 1, ...o.q }, H = build(m, THREE, V, Q, o.n), L = new o.C(THREE, V, '엘리베이터 모델'); L.nm = NM; made[m] = { Q, H, L }; } A = made[m]; V.stage(A.H.G, new THREE.Vector3(0, 1.2, A.H.D / 2 - 1), 4.6); $('stage').className = 'm-' + m; floor(S.f); stand(); ui(); setHash();
}
function floor(f) { S.f = f; for (const l of A.L.L) V.root.remove(l.G); A.L.set([A.Q], [FS], SN(f), [[f !== FS.at(-1), f !== FS[0]]]); A.H.sign(f, { k: KO(f), e: EN(f) }); V.invalidate(1); }
const lift = () => A.L.L[0]; function stand() { const p = POR(); Object.assign(goal, { x: p ? .1 : .16, z: p ? 3.5 : 3.0, yaw: p ? .02 : .05, pit: p ? -.06 : -.04 }); Object.assign(cam, goal); fov(); kick(); } const fov = () => { V.cam.fov = POR() ? 78 : 66; };
const HM = .28, solid = (x, z) => { const h = A.H; return Math.abs(x) > h.W - HM || z < HM || z > h.D - HM || h.block.some(b => x > b[0] - .2 && x < b[2] + .2 && z > b[1] - .2 && z < b[3] + .2); }, clear = (x0, z0, x1, z1) => { for (let i = 1; i < 12; i++) { const x = x0 + (x1 - x0) * i / 12, z = z0 + (z1 - z0) * i / 12; if (A.H.block.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3])) return false; } return true; };

// ── 승강기 타기: ▲▼ 호출 → 등과 차임 → 문 열림 → 안으로 → 층 선택 → 이동 → 문 열림 → 승강장 ──
let LS = null, near = false, TW = null, TL = []; const after = (ms, fn) => TL.push([performance.now() + ms, fn]), inCar = () => !!LS && LS.st !== 'call', busy = () => !!TW || inCar();
const glide = (q, ms, fn) => { const d = q.yaw - cam.yaw; TW = { a: { ...cam }, b: { x: q.x, z: q.z, yaw: cam.yaw + Math.atan2(Math.sin(d), Math.cos(d)), pit: q.pit || 0 }, t0: performance.now(), ms, late: q.late || 0, fn }; kick(); }, blink = (l, dir, n) => { for (let i = 0; i < n * 2; i++) after(i * 420, () => A.L.lamp(l, dir, !(i % 2))); };
function reset() { TL = []; TW = null; LS = null; $('cop').hidden = $('call').hidden = $('fold').hidden = true; $('cop').classList.remove('go', 'low', 'min'); if (A) for (const l of A.L.L) { l.to = 0; l.in = 0; l.dest = ''; A.L.lamp(l, 0); A.L.key(l, 0); A.L.show(l, SN(S.f), 0); } }
function liftUi() { const c = inCar(), on = !c && (LS || near) && LIVE(); $('call').hidden = !on; if (on) for (const b of $('call').querySelectorAll('button')) { const d = +b.dataset.call; b.hidden = S.f === (d > 0 ? FS.at(-1) : FS[0]); b.classList.toggle('on', !!LS && LS.dir === d); } $('stick').hidden = c || !LIVE(); $('exit').hidden = c; $('fold').hidden = !c || $('cop').hidden; $('fold').textContent = $('cop').classList.contains('min') ? '버튼판 펴기' : '버튼판 접기'; $('fold').setAttribute('aria-pressed', $('cop').classList.contains('min')); }
function callLift(dir) { // 승강장 버튼
  if (LS || TW || !near) return; const l = lift(), L = A.L; LS = { st: 'call', dir }; ring('call'); arm('arr'); L.key(l, dir); $('hint').hidden = true; const por = POR(), rt = S.m === 'titan' ? -1 : 1, m = por ? 2.7 : 2.25, X = por ? .08 * rt : -.1 * rt; glide({ x: X, z: m, yaw: por ? .02 * rt : .14 * rt, pit: .02 }, 900);
  const k = FS.indexOf(S.f), from = clamp(k - dir * 4, 0, FS.length - 1), n = Math.abs(k - from); for (let q = 0; q <= n; q++) after(250 + q * 330, () => L.show(l, SN(FS[from + Math.sign(k - from) * q]), Math.sign(k - from)));
  after(1900, () => { ring('arr'); blink(l, dir, 5); L.show(l, SN(S.f), dir); }); after(3500, () => { l.to = 1; kick(); }); after(4350, () => { if (Math.hypot(cam.x, cam.z) > 4 || !clear(cam.x, cam.z, 0, .5)) { reset(); l.to = l.t = 1; after(1500, () => { l.to = 0; kick(); }); act(); return; } board(l); }); liftUi(); kick();
}
function board(l) { LS.st = 'in'; l.in = 1; A.L.key(l, 0); liftUi(); const [x, z] = A.L.at(l, l.EX, l.EZ), por = POR(); glide({ x, z, yaw: Math.PI + (por ? 0 : .3), pit: por ? -.05 : .05, late: .3 }, 2000, cop); }
const OUT = '<svg viewBox="0 0 34 22"><path d="M12 3L4 11l8 8M22 3l8 8-8 8M17 3v16"/></svg>', cur = f => f === S.f ? ' aria-current="true"' : '';
const COP = { // 모델마다 다른 조작반
  bronze() { const btn = f => `<button class="k" data-cop="${f}"${cur(f)} aria-label="${FN(f)}" style="order:${-f}">${SN(f)}</button>`, wide = f => `<button class="k w" data-cop="${f}"${cur(f)}><b>${SN(f)}</b><span>${KO(f)}</span></button>`, mid = FS.filter(f => !NM[f]), h = 16, bank = q => `<div class="bank">${[0, 1].map(o => `<div>${q.filter((_, i) => i % 2 === o).reverse().map(btn).join('')}</div>`).join('')}</div>`; return `<div class="led"><i id="cpa"></i><b id="cpf">${SN(S.f)}</b><span id="cpd"></span></div>${wide(59)}<div class="bks">${[0, 1, 2, 3].map(i => bank(mid.slice(i * h, i * h + h))).join('')}</div>${wide(1)}<div class="ft"><button data-cop="out"><svg viewBox="0 0 34 20"><path d="M12 3L4 10l8 7zM22 3l8 7-8 7zM17 2v16"/></svg>내리기</button></div>`; },
  titan() { $('cop').style.setProperty('--c', POR() ? 7 : 8); return `<div class="scr"><i id="cpa"><svg viewBox="0 0 90 30"><path d="M4 25L45 6l41 19"/></svg></i><b id="cpf">${SN(S.f)}</b><em id="cpd"></em><span>전시장</span></div><div class="ks">${FS.map(f => `<button class="k" data-cop="${f}"${cur(f)} aria-label="${FN(f)}"><b>${SN(f)}</b><i aria-hidden="true">${BR(SN(f))}</i></button>`).join('')}</div><p class="nt">B4~B1 주차장 · 1 로비 · 59 스카이라운지</p><div class="ft"><button class="k" data-cop="out" aria-label="내리기">${OUT}</button><span aria-hidden="true">내리기</span></div>`; },
  hotel() { $('cop').style.setProperty('--c', POR() ? 7 : 8); return `<div class="lcd"><i id="cpa"><svg viewBox="0 0 48 18"><path d="M3 16L24 4l21 12"/></svg></i><b id="cpf">${SN(S.f)}</b><em id="cpd"></em></div><div class="ks">${FS.filter(f => !NM[f]).map(f => `<button class="k" data-cop="${f}"${cur(f)} aria-label="${FN(f)}"><b>${SN(f)}</b><i aria-hidden="true">${BR(SN(f))}</i></button>`).join('')}</div><div class="wd">${[59, 1].map(f => `<button class="k w" data-cop="${f}"${cur(f)} aria-label="${FN(f)} ${KO(f)}"><b>${SN(f)}</b><span>${NM[f]}</span></button>`).join('')}</div><div class="ft"><button class="k" data-cop="out" aria-label="내리기">${OUT}</button><span aria-hidden="true">내리기</span></div>`; }
};
function cop() { const c = $('cop'); c.classList.remove('go', 'low', 'min'); c.innerHTML = COP[S.m](); c.hidden = false; c.scrollTop = 0; c.focus({ preventScroll: true }); liftUi(); }
function leave(l, ms = 1500) { $('cop').hidden = true; $('fold').hidden = true; glide({ x: 0, z: 1.9, yaw: Math.PI, pit: -.04, late: .35 }, ms, () => { LS = null; act(); l.in = 0; after(900, () => { l.to = 0; l.dest = ''; A.L.lamp(l, 0); A.L.show(l, SN(S.f), 0); kick(); }); }); }
function goLift(f) { // 층 버튼
  if (!LS || LS.st !== 'in' || TW) return; let l = lift(); const a = S.f, L = A.L; if (f === a) { hint(`지금 ${FN(a)}입니다`); return; } const dir = Math.sign(f - a), i0 = FS.indexOf(a), n = Math.abs(FS.indexOf(f) - i0), T = clamp(900 + n * 105, 1300, 7000), say = (g, d) => { $('cpf').textContent = SN(g); $('cpa').className = d ? d > 0 ? 'up' : 'dn' : ''; $('cpd').textContent = l.dest; L.show(l, SN(g), d); };
  LS.st = 'go'; LS.now = a; l.dest = SN(f); ring('dest'); arm('arr'); $('cop').classList.add('go'); $('cop').querySelector(`[data-cop="${f}"]`).classList.add('on'); say(a, dir); glide({ x: cam.x, z: cam.z, yaw: Math.PI + (POR() ? 0 : .3), pit: POR() ? -.05 : .05 }, 500); after(620, () => { l.to = 0; $('cop').classList.add('low'); kick(); });
  after(2000, () => { floor(f); l = lift(); l.in = 1; l.dest = SN(f); L.pose(l); setHash(); say(a, dir); liftUi(); kick(); // 문이 닫힌 사이에 층을 바꾼다
    for (let q = 1; q <= n; q++) { const u = q / n, t = u < .5 ? Math.sqrt(u / 2) : 1 - Math.sqrt((1 - u) / 2); after(200 + T * t, () => { LS.now = FS[i0 + dir * q]; say(LS.now, dir); }); }
    after(200 + T - 250, () => { ring('arr'); blink(l, dir, 5); }); after(T + 900, () => { l.to = 1; LS.st = 'in'; $('cop').classList.remove('go'); $('cop').hidden = true; $('fold').hidden = true; l.dest = ''; say(f, 0); $('from').value = f; kick(); }); after(T + 1850, () => leave(l)); });
}
function tick(dt, now) { // 예약해 둔 일, 문, 카메라 이동
  if (TL.length) { const due = TL.filter(q => q[0] <= now).sort((a, b) => a[0] - b[0]); if (due.length) { TL = TL.filter(q => q[0] > now); for (const q of due) q[1](); } kick(); } if (A.L.step(dt)) kick();
  if (TW) { const w = TW, u = clamp((now - w.t0) / w.ms, 0, 1), k = smooth(u), r = smooth(clamp((u - w.late) / (1 - w.late), 0, 1)); for (const o of [cam, goal]) { o.x = w.a.x + (w.b.x - w.a.x) * k; o.z = w.a.z + (w.b.z - w.a.z) * k; o.yaw = w.a.yaw + (w.b.yaw - w.a.yaw) * r; o.pit = w.a.pit + (w.b.pit - w.a.pit) * r; } kick(); if (u >= 1) { TW = null; w.fn?.(); } }
}
function act() { near = Math.hypot(cam.x, cam.z) < 3.75 && clear(cam.x, cam.z, 0, .4); liftUi(); }

// ── 화면 ──
function ui() {
  const o = M[S.m]; for (const b of $('models').children) b.setAttribute('aria-pressed', b.dataset.m === S.m); $('from').value = S.f;
  $('info').innerHTML = `<h2>${o.n}</h2><p>${o.d}</p><button class="cta" data-ride>타 보기</button>${o.at ? `<a class="go" href="${o.at[1]}">${o.at[0]}에서 보기</a>` : ''}<dl>${o.p.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
}
function ride() { // 승강기 앞에 서서 바로 부른다
  sheet(false); if (PHONE()) document.body.classList.add('fp'); if (LS) return; V.dirty = true; stand(); requestAnimationFrame(() => { act(); hint(matchMedia('(pointer:coarse)').matches ? '오른쪽 아래 버튼으로 승강기를 부르세요. 화면을 끌면 둘러봅니다' : '오른쪽 아래 버튼으로 승강기를 부르세요. 끌어서 둘러보고 WASD로 걷습니다'); });
}
function sheet(o) { const s = $('side'), v = o ?? !s.classList.contains('open'); s.classList.toggle('open', v); $('grab').setAttribute('aria-expanded', v); if (!v) s.scrollTop = 0; }

// ── 조작 ──
const keys = {}, PT = new Map(); let st = null, down = null;
function tap(x, y) { // 바닥을 누르면 그 자리로
  if (busy() || !LIVE()) return; const r = $('gl').getBoundingClientRect(), v = new THREE.Vector3((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, .5).unproject(V.cam).sub(V.cam.position).normalize(), t = -V.cam.position.y / v.y; if (t <= 0) return; let X = V.cam.position.x + v.x * t, Z = V.cam.position.z + v.z * t; X = clamp(X, -A.H.W + .4, A.H.W - .4); Z = clamp(Z, .7, A.H.D - .4); if (!solid(X, Z) && clear(cam.x, cam.z, X, Z)) { goal.x = X; goal.z = Z; kick(); }
}
function bind() {
  const c = $('gl'); c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); PT.set(e.pointerId, [e.clientX, e.clientY]); down = PT.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; }); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointermove', e => { const a = PT.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) down = null; if (PT.size === 1) { goal.yaw -= dx * .0042; goal.pit = clamp(goal.pit + dy * .0036, -1.3, 1.2); } a[0] = e.clientX; a[1] = e.clientY; kick(); });
  const up = e => { if (down && performance.now() - down[2] < 350 && PT.size === 1 && e.type === 'pointerup') tap(e.clientX, e.clientY); PT.delete(e.pointerId); down = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); keys[k] = 1; if (e.key.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) { if (!$('call').hidden) { if (k === 'pageup' || (k === 'e' || k === 'ㄷ') && S.f !== FS.at(-1)) callLift(1); else if (k === 'pagedown' || k === 'q' || k === 'ㅂ' || k === 'e' || k === 'ㄷ') callLift(-1); } if (k === 'escape' && LS?.st === 'in' && !TW) leave(lift()); } kick(); });
  addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  const s = $('stick'), knob = s.firstElementChild, mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 42, y = (e.clientY - r.top - 58) / 42, d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } st = [x, y]; knob.style.transform = `translate(${x * 32}px,${y * 32}px)`; kick(); };
  s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); mv(e); }); s.addEventListener('pointermove', e => st && mv(e)); for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { st = null; knob.style.transform = ''; });
  document.addEventListener('click', e => { const q = e.target.closest('[data-call],[data-cop],[data-m],[data-ride]'); if (!q) return; const d = q.dataset; if (d.call) callLift(+d.call); else if (d.cop) { if (d.cop === 'out') { if (LS?.st === 'in' && !TW) leave(lift()); } else goLift(+d.cop); } else if (d.m) { model(d.m); act(); } else ride(); });
  $('from').innerHTML = FS.slice().reverse().map(f => `<option value="${f}">${FN(f)}${f === 1 || f === 59 ? ' ' + KO(f) : ''}</option>`).join(''); $('from').onchange = e => { reset(); floor(+e.target.value); stand(); setHash(); act(); };
  $('fold').onclick = () => { $('cop').classList.toggle('min'); liftUi(); kick(); }; $('exit').onclick = () => { reset(); document.body.classList.remove('fp'); V.dirty = true; stand(); act(); }; $('grab').onclick = () => sheet();
  let y0 = null; $('side').addEventListener('touchstart', e => { y0 = $('side').scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true }); $('side').addEventListener('touchend', e => { if (y0 === null) return; const d = e.changedTouches[0].clientY - y0; if (d < -36) sheet(true); if (d > 60) sheet(false); }, { passive: true });
  addEventListener('resize', () => { fov(); V.dirty = true; act(); kick(); }); addEventListener('hashchange', route);
}
function route() { const m = location.hash.match(/^#(\w+?)(?:-(-?\d+))?$/); model(m && M[m[1]] ? m[1] : 'hotel', m && m[2] ? +m[2] : 1); act(); }
function loop(t = 0) {
  raf = requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || .016), c = V.cam; last = t; let f = (keys.w || keys.arrowup || keys['ㅈ'] ? 1 : 0) - (keys.s || keys.arrowdown || keys['ㄴ'] ? 1 : 0), s = (keys.d || keys['ㅇ'] ? 1 : 0) - (keys.a || keys['ㅁ'] ? 1 : 0); goal.yaw += ((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * dt * 1.8; if (keys.arrowright || keys.arrowleft) kick(); if (st) { s = st[0]; f = -st[1]; }
  if ((f || s) && !busy()) { const v = 2.1 * dt, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), x = goal.x + (sy * f + cy * s) * v, z = goal.z + (-cy * f + sy * s) * v; if (!solid(x, goal.z)) goal.x = x; if (!solid(goal.x, z)) goal.z = z; kick(); }
  tick(dt, performance.now()); const k = 1 - Math.exp(-dt * 14), ks = 1 - Math.exp(-dt * 7); for (const q of ['x', 'z', 'yaw', 'pit']) { const d = goal[q] - cam[q]; cam[q] += d * (q === 'yaw' || q === 'pit' ? k : ks); if (Math.abs(d) > .0015) kick(); }
  c.near = .05; c.position.set(cam.x, 1.55, cam.z); c.lookAt(cam.x + Math.sin(cam.yaw) * Math.cos(cam.pit), 1.55 + Math.sin(cam.pit), cam.z - Math.cos(cam.yaw) * Math.cos(cam.pit));
  if (tk++ % 6 === 0) { act(); const a = FN(LS?.st === 'go' ? LS.now : S.f), b = inCar() ? '승강기' : KO(S.f); if ($('tt').textContent !== a) $('tt').textContent = a; if ($('ts').textContent !== b) $('ts').textContent = b; }
  const m = moving > 0; if (m) moving--; c.updateMatrixWorld(); V.frame(m);
}
async function start() {
  const bar = $('bar').firstElementChild; try { bar.style.width = '20%'; const v = await import('./view.js'); await Promise.all([f1(), f2()]); THREE = v.THREE; bar.style.width = '55%'; await new Promise(r => setTimeout(r)); V = new v.View($('gl')); $('models').innerHTML = Object.entries(M).map(([k, o]) => `<button data-m="${k}"><img src="data/m_${k}.jpg" width="276" height="210" alt=""><span><b>${o.n}</b><small>${o.s}</small></span></button>`).join(''); bind(); route(); bar.style.width = '100%'; }
  catch (e) { console.error(e); $('lp').textContent = '3D 화면을 열지 못했습니다. 새로고침해 주세요. (WebGL을 지원하는 브라우저가 필요합니다)'; return; }
  requestAnimationFrame(() => { $('load').hidden = true; $('tag').hidden = false; loop(); });
}
window.__app = { S, cam, goal, FS, solid, model, floor, stand, ride, callLift, goLift, act, get V() { return V; }, get A() { return A; }, get lift() { return { LF: A.L, LS, LI: near ? 0 : -1, TW, TL }; }, step: () => { moving = 2; cancelAnimationFrame(raf); loop(last + 16); cancelAnimationFrame(raf); }, stop: () => cancelAnimationFrame(raf) };
start();
