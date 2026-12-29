// 자료 읽기: site.json(동별 호 라인·승강기홀·분양 구분), units.json(세대 실내. sh가 붙은 타입은 평면을 받기 전의 빈 집), 지면 지도 두 장
const at = f => new URL('data/' + f, import.meta.url).href, J = f => fetch(at(f)).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); });
const [site, units] = await Promise.all([J('site.json'), J('units.json')]);
export default { site, units, img: { ground: at('ground.png'), around: at('around.png') } };
