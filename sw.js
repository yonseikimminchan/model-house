/* 도면 모델하우스: 내려받아 둔 파일로 인터넷 없이도 열린다. 새 판은 모두 받은 뒤, 다음에 열거나 ‘지금 적용’을 누를 때 한꺼번에 바뀐다 */
const META = 'mh-meta', FILES = 'mh-files', BASE = new URL('./', self.location).href;
let act;
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
const man = async n => { const r = await (await caches.open(META)).match(BASE + n); return r ? r.json() : null; };
async function promote() { const c = await caches.open(META), r = await c.match(BASE + '__next'); if (!r) return; const j = await r.json(); await c.put(BASE + '__active', new Response(JSON.stringify(j))); await c.delete(BASE + '__next'); act = j; }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'fresh') act = undefined; });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(BASE) || q.url.includes('?h=')) return; // ?h= 는 새 판 내려받기
  let p = decodeURIComponent(new URL(q.url).pathname.slice(new URL(BASE).pathname.length));
  if (p === 'files.json' || p === 'sw.js') return;
  if (!p || p.endsWith('/')) p += 'index.html'; // 단지 폴더: songpa/ → songpa/index.html
  e.respondWith((async () => {
    if (q.mode === 'navigate') await promote();
    if (act === undefined) act = await man('__active');
    if (q.mode === 'navigate' && act && act.f[p + '/index.html']) return Response.redirect(BASE + p + '/', 302);
    const f = act && act.f[p]; if (!f) return fetch(q);
    const k = BASE + p + '?h=' + f[0], c = await caches.open(FILES), hit = await c.match(k); if (hit) return hit;
    const r = await fetch(k); if (r.ok) { const b = await r.clone().arrayBuffer(); if (await hex(b) === f[0]) await c.put(k, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } })); } return r;
  })());
});
