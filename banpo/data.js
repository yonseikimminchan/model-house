// 자료 읽기: site.json(외곽선·동별 배치·주변 건물), units.json(44개 타입 실내. 이름 뒤 ^는 위층), 지면 지도 세 장
const at = f => new URL('data/' + f, import.meta.url).href, J = f => fetch(at(f)).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); });
const [site, units] = await Promise.all([J('site.json'), J('units.json')]);
export default { site, units, off: Object.fromEntries(Object.entries(units).map(([k, u]) => [k, u.o])), img: { ground: at('ground.png'), around: at('around.png'), h: at('hmap.png') } };
