# 도면 모델하우스

설계 도면을 치수대로 세운 아파트 3D 모형 웹앱입니다. 단지를 날아다니고, 원하는 층에 들어가 집 안을 걸어 봅니다.

- 앱 주소: https://yonseikimminchan.github.io/model-house/
- 홈 화면에 추가하면 인터넷 없이도 볼 수 있습니다. 새 판은 바뀐 파일만 받아 자동으로 바뀝니다.
- 계정은 없고, 어떤 정보도 보내지 않습니다.
- 개인이 만든 비공식 모형입니다. 분양 안내가 아닙니다.

| 단지 | 폴더 | 근거 |
| --- | --- | --- |
| 송파 창의혁신 공공주택 | `songpa/` | 2023년 설계공모 당선안 도면(서울시 PROJECT SEOUL 공개, 설계 (주)피에이씨건축사사무소 외) |
| 개포 구룡마을 주상복합(F2) | `guryong/` | 2026년 설계공모 당선안 도면 |
| 동작구수방사 공공주택 | `dongjak/` | LH 공공분양 팸플릿과 입주자모집공고문, 주변 1km는 지도 자료 © OpenStreetMap contributors(ODbL) |
| 디에이치 반포124(반포주공1단지 1·2·4주구) | `banpo/` | 재건축 조합의 설명 자료(배치도, 단위세대 평면, 동호배치표, 분양면적표, 커뮤니티 계획), 주변 1km는 지도 자료 © OpenStreetMap contributors(ODbL) |

설계 저작권은 각 설계자에게 있습니다. `dongjak/data/`의 `around.png`와 `site.json` 가운데 주변 땅·건물·다리 자료, `banpo/data/`의 `around.png`·`hmap.png` 전체와 `ground.png`의 단지 바깥, `site.json`의 주변 건물(`X`)은 [OpenStreetMap](https://www.openstreetmap.org/copyright)에서 옮긴 것으로 ODbL을 따릅니다. 도면 원본은 이 저장소에 없습니다. 추정한 부분은 각 단지 화면의 ‘도면 근거’에 적었습니다.

## 고치는 곳

| 무엇을 | 어디서 |
| --- | --- |
| 첫 화면 | `src/home.html` |
| 단지 목록(이름, 소개, 바로 가기) | `src/list.json`, 표지 사진 `thumbs/<단지>.jpg` |
| 단지 화면 틀 | `src/<단지>/page.html` |
| 실내·외관·단지 모형 | `<단지>/build.js`, `ext.js`, `site.js`, `world.js` |
| 조작과 안내 | `<단지>/app.js`, 카메라와 빛은 `view.js`, 동·호 배치는 `plan.js`, 실내 미니 지도는 `mini.js`, 승강기 문과 카 내부는 `lift.js` |
| 평면·층·배치 자료 | `<단지>/data/` |
| 반포124의 커뮤니티 시설 | `banpo/comm.js`(수영장·볼링장·하늘층 등), `banpo/comm2.js`(피트니스·사우나·독서실·다이닝 등), 제목 글꼴 `banpo/data/gowun.woff2`(고운바탕, OFL, `lib/gowun-batang-OFL.txt`) |
| 오프라인·업데이트·설치 안내 | `web.js`, `sw.js`, `src/web.css`, `src/complex.css` |
| 아이콘 | `src/icons.py` |
| 송파·구룡 승강기 숫자 글꼴 | `src/font/lift_font.py`(획으로 그려 `data/lift_*.woff2`를 만든다) |

`index.html`, `<단지>/index.html`, `app.webmanifest`, `files.json`은 자동으로 만들어지므로 직접 고치지 않습니다.

새 단지는 `<단지>/`에 모형 파일을, `src/<단지>/page.html`에 화면 틀을 넣고 `src/list.json`에 한 항목을 더하면 됩니다.

## 새 판 내기

```
python3 src/build.py --note "무엇이 바뀌었는지 한 줄"
python3 src/test/offline_update.py
git add -A && git commit -m "…" && git push
```

`main`에 올리면 GitHub Pages가 게시합니다. `--note`에 적은 문장이 앱의 업데이트 알림에 나옵니다. Claude 아티팩트에 올릴 파일은 `python3 src/build.py --artifact songpa 폴더`로 만듭니다.

3D 엔진은 [three.js](https://threejs.org) r170(MIT, `lib/three-LICENSE.txt`)입니다.
