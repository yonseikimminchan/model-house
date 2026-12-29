"""웹앱 시험: 첫 화면 → 저장 → 서버를 끄고 단지 열기 → 새 판 받기 → 적용 → 다시 오프라인. python3 src/test/offline_update.py (playwright, Chrome 필요)"""
import http.server,json,functools,os,shutil,subprocess,sys,tempfile,threading
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); TMP=tempfile.mkdtemp(); S=TMP+'/www'; D=S+'/model-house'; SH=os.environ.get('SHOTS',TMP); U='http://127.0.0.1:8125/model-house/'
IG=shutil.ignore_patterns('.git','node_modules','__pycache__')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.webmanifest':'application/manifest+json','.js':'text/javascript'}
    def end_headers(s): s.send_header('Cache-Control','max-age=600'); super().end_headers()
    def log_message(s,*a): pass
def serve():
    v=http.server.ThreadingHTTPServer(('127.0.0.1',8125),functools.partial(H,directory=S)); threading.Thread(target=v.serve_forever,daemon=True).start(); return v
def deploy(p): shutil.rmtree(D,ignore_errors=True); shutil.copytree(p,D,ignore=IG)
IDS=[c['id'] for c in json.load(open(R+'/src/list.json',encoding='utf-8'))]
bad=0
def ok(c,t):
    global bad; print('통과' if c else '실패',t,flush=True); bad+=not c
deploy(R); sv=serve(); errs=[]; READY='window.__app&&__app.V&&document.getElementById("load").hidden'
def model(pg): pg.wait_for_function(READY,timeout=240000); pg.evaluate('__app.stop()')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1); pg=cx.new_page(); pg.set_default_timeout(120000)
    pg.on('pageerror',lambda e:errs.append('E '+str(e))); pg.on('console',lambda m:errs.append(m.type+' '+m.text[:200]) if m.type in('error','warning') and 'GPU stall' not in m.text else None)
    pg.goto(U); pg.wait_for_function("document.querySelector('#appst')?.innerText.includes('저장했습니다')"); ok(pg.is_visible('#appbar'),'설치 안내 줄: '+pg.inner_text('#appbar p')); print(pg.inner_text('#appst').replace('\n',' | '))
    pg.click('#appbar [data-app=how]'); ok('홈 화면에 추가' in pg.inner_text('#appst'),'설치 방법'); pg.click('#appbar [data-app=x]'); ok(not pg.is_visible('#appbar'),'안내 닫기')
    ext=[]; pg.on('request',lambda r:ext.append(r.url) if not r.url.startswith(('http://127.0.0.1','data:','blob:')) else None)
    # 서버를 끄고
    cx.set_offline(True); sv.shutdown(); sv.server_close(); pg.goto(U); ok(pg.inner_text('h1')=='도면 모델하우스','오프라인 첫 화면'); ok(pg.evaluate("document.querySelector('.pic img').decode().then(()=>1,()=>0)")==1,'오프라인 표지 사진'); ok(not pg.is_visible('#appbar'),'닫은 안내는 다시 안 뜸')
    pg.click('.go >> nth=0'); model(pg); ok(pg.inner_text('#info h2')=='전체 단지','오프라인 단지 열기 '+pg.url); ok(not ext,f'바깥 주소를 쓰지 않음 {ext[:2]}')
    pg.evaluate("__app.openF('216',7)"); ok('216동 7층' in pg.inner_text('#info h2'),'오프라인 층 보기'); pg.click('#side .home'); pg.wait_for_selector('.house'); ok(True,'단지 목록으로 돌아가기'); pg.click('.go >> nth=1'); model(pg); ok('guryong' in pg.url and pg.inner_text('#info h2')!='','오프라인 두 번째 단지 열기 '+pg.inner_text('#side h1')); pg.goto(U)
    pg.goto(U+'dongjak/#b-102-20'); model(pg); ok('102동 20층' in pg.inner_text('#info h2'),'오프라인 세 번째 단지 층 보기 '+pg.inner_text('#side h1')); pg.goto(U)
    pg.goto(U+'banpo/#b-115-20'); model(pg); ok('115동' in pg.inner_text('#hd') and '20층' in pg.inner_text('.pick'),'오프라인 네 번째 단지 층 보기 '+pg.inner_text('.pick').split(chr(10))[0]); pg.evaluate("__app.toUnit('84B','walk')"); ok('84B' in pg.inner_text('#hd'),'오프라인 세대 걷기'); pg.click('header h1'); pg.click('header .home'); pg.wait_for_selector('.house'); ok(True,'네 번째 단지에서 목록으로')
    pg.goto(U+'lift/#titan-12'); pg.wait_for_function(READY,timeout=240000); ok('티타늄' in pg.inner_text('#side') and '12층' in pg.inner_text('#tag'),'오프라인 엘리베이터 모델 '+pg.inner_text('#tag').replace(chr(10),' ')); pg.goto(U)
    pg.goto(U+'songpa'); pg.wait_for_url(U+'songpa/'); ok(True,'주소 끝 / 빠져도 열림'); model(pg); pg.goto(U)
    # 새 판
    V=TMP+'/v2'; shutil.copytree(R,V,ignore=IG); f=V+'/songpa/app.js'; t=open(f).read(); assert t.count('<h2>전체 단지</h2>')==1; open(f,'w').write(t.replace('<h2>전체 단지</h2>','<h2>전체 단지(새 판)</h2>')); print(subprocess.run([sys.executable,V+'/src/build.py','--note','시험용 새 판입니다.'],capture_output=True,text=True).stdout.strip())
    deploy(V); sv=serve(); q=[]; pg.on('request',lambda r:q.append(r.url)); cx.set_offline(False)
    pg.wait_for_selector('#appbar [data-app=go]',state='attached'); print('알림:',pg.inner_text('#appbar p')); got=sorted(u.split('model-house/')[1].split('?')[0] for u in q if '?h=' in u); ok(got==sorted(['index.html','songpa/app.js']+[c+'/index.html' for c in IDS]),f'바뀐 파일만 받음 {got}')
    pg.click('#appbar [data-app=go]'); pg.wait_for_timeout(2500); ok(not pg.is_visible('#appbar'),'적용 뒤 알림이 사라짐'); sv.shutdown(); sv.server_close(); cx.set_offline(True); pg.goto(U+'songpa/'); model(pg); ok('새 판' in pg.inner_text('#info h2'),'새 판도 오프라인으로 열림')
    print('저장 파일',pg.evaluate("caches.open('mh-files').then(c=>c.keys()).then(k=>k.length)")); b.close()
print('오류',[e for e in errs if 'ERR_INTERNET' not in e and 'ERR_CONN' not in e and 'Failed to fetch' not in e][:8],'| 실패',bad); sys.exit(bad)
