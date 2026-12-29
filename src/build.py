#!/usr/bin/env python3
"""도면 모델하우스 빌드.
  python3 src/build.py --note "무엇이 바뀌었는지 한 줄"   → 웹앱 파일(index.html, 단지/index.html, app.webmanifest, files.json)을 새로 만든다
  python3 src/build.py --artifact songpa 폴더            → 그 단지를 Claude 아티팩트에 올릴 파일로 만든다
첫 화면은 src/home.html, 단지 목록은 src/list.json, 단지 화면 틀은 src/<단지>/page.html, 모형은 <단지>/*.js 와 <단지>/data/ 에서 고친다."""
import json,os,re,hashlib,argparse,datetime,shutil,html
SRC=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(SRC)
ap=argparse.ArgumentParser(); ap.add_argument('--note',default=''); ap.add_argument('--artifact',nargs=2,metavar=('단지','폴더')); A=ap.parse_args()
rd=lambda *p:open(os.path.join(*p),encoding='utf-8').read()
def wr(t,*p): open(os.path.join(*p),'w',encoding='utf-8').write(t)
NAME,SHORT,URL='도면 모델하우스','모델하우스','https://yonseikimminchan.github.io/model-house/'
CDN='https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
# 승강기: 모델은 lift/에서 고치고, 설치한 단지에는 빌드할 때 옮긴다. 화면 틀의 /*@css 파일 [감싸는 클래스]*/ 자리에는 src/의 그 CSS가 들어간다
for a,b in (('titan',('songpa','guryong')),('hotel',('dongjak',)),('noir',('cheongdam',))):
    for c in b: shutil.copyfile(os.path.join(ROOT,'lift',a+'.js'),os.path.join(ROOT,c,'lift.js'))
def page(c): return re.sub(r'/\*@css (\S+)(?: (\.\S+))?\*/',lambda m:rd(SRC,m[1]) if not m[2] else re.sub(r'(?<![\w-])#(cop|call)\b',r':where('+m[2]+r') #\1',rd(SRC,m[1])),rd(SRC,c,'page.html'))
LIST=json.load(open(os.path.join(SRC,'list.json'),encoding='utf-8')); E=html.escape
if A.artifact:
    c,o=A.artifact; os.makedirs(os.path.join(o,'data'),exist_ok=True); wr(page(c),o,'index.html')
    for f in sorted(os.listdir(os.path.join(ROOT,c))):
        if f.endswith('.js'): wr(rd(ROOT,c,f).replace('../lib/three.module.min.js',CDN),o,f)
    for f in os.listdir(os.path.join(ROOT,c,'data')): shutil.copy(os.path.join(ROOT,c,'data',f),os.path.join(o,'data',f))
    print('아티팩트 파일 →',o); raise SystemExit
icon=lambda n,s,**k:{'src':f'icons/{n}.png','sizes':f'{s}x{s}','type':'image/png',**k}
wr(json.dumps({'id':'./','name':NAME,'short_name':SHORT,'description':'설계 도면을 치수대로 세운 아파트 3D 모형','lang':'ko','start_url':'./','scope':'./','display':'standalone','background_color':'#fbfbf8','theme_color':'#fbfbf8','categories':['lifestyle','education'],
 'icons':[icon(192,192),icon(512,512),icon('mask',512,purpose='maskable')],'shortcuts':[{'name':c['name'],'url':f"./{c['id']}/",'icons':[icon(192,192)]} for c in LIST]},ensure_ascii=False,indent=1),ROOT,'app.webmanifest')
def head(up,title,desc,img,path): return f'''<link rel="manifest" href="{up}app.webmanifest">
<link rel="icon" href="{up}icons/192.png"><link rel="apple-touch-icon" href="{up}icons/180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="{SHORT}">
<meta name="theme-color" content="#fbfbf8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#1b2022" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{URL}{img}"><meta property="og:url" content="{URL}{path}">
<script>if(navigator.standalone)document.documentElement.classList.add('ios')</script>'''
SB='<div id="sb" aria-hidden="true"></div>'
script=lambda up:f'<script>window.MH_V="@V@"</script>\n<script src="{up}web.js" defer></script>'
def one(w,a,b): assert w.count(a)==1,(a,w.count(a)); return w.replace(a,b)
# 첫 화면
card=lambda i,c:f'''<article class="house">
  <a class="pic" href="{c['id']}/" tabindex="-1" aria-hidden="true"><img src="thumbs/{c['id']}.jpg" width="1400" height="1050" alt=""{' loading="lazy"' if i else ' fetchpriority="high"'}></a>
  <div><h2>{E(c['name'])}</h2><p class="f">{E(c['place'])} · {E(c['facts'])}</p><p class="b">{E(c['basis'])}</p>
    <a class="go" href="{c['id']}/">들어가기</a>
    <div class="sc">{''.join(f'<a href="{E(u)}">{E(t)}</a>' for t,u in c['links'])}</div></div>
</article>'''
D='설계 도면을 치수대로 세운 아파트 3D 모형. 단지를 날아다니고, 집 안에 들어가 걸어 봅니다.'
w=rd(SRC,'home.html')
for a,b in (('@HEAD@',head('',NAME,D,'thumbs/og.jpg','')),('@CSS@',rd(SRC,'web.css')),('@SB@',SB),('@LIST@','\n'.join(card(i,c) for i,c in enumerate(LIST))),('@SCRIPT@',script(''))): w=one(w,a,b)
P={'index.html':w}
# 단지 화면: 아티팩트용 쪽에 앱에 필요한 것을 넣는다
for c in LIST:
    w=page(c['id']); m=re.search(r'<meta name="claude:search" content="([^"]*)">',w); assert m
    d=c.get('desc') or f"{c['name']} 설계 도면을 치수대로 세운 3D 모형. {c['facts']}. 단지 전체, 동, 층을 오가며 보고 집 안을 걸어 봅니다."
    w=one(w,m[0],f'<meta name="description" content="{E(d)}">'); w=one(w,'maximum-scale=1">','maximum-scale=1,viewport-fit=cover">')
    w=one(w,'</head>',head('../',c['name']+' · '+NAME,d,'thumbs/og.jpg',c['id']+'/')+'\n</head>'); w=one(w,'<body>\n','<body>\n'+SB+'\n')
    w=re.sub(r'(<header><h1>.*?</h1>)',r'\1<a class="home" href="../">단지 목록</a>',w,count=1); assert 'class="home"' in w
    # 모든 단지는 한 앱이다: 어느 단지에서든 다른 단지로 바로 건너간다
    w=one(w,'</header>','<nav class="cx" aria-label="다른 단지로 이동">'+''.join(f'<a href="../{q["id"]}/"'+(' aria-current="page"' if q is c else '')+f'>{E(q["short"])}</a>' for q in LIST)+'</nav></header>')
    w=re.sub(r'<title>.*?</title>',f'<title>{E(c["name"])} · {NAME}</title>',w,count=1); w=one(w,'<div id="load"><h1>',f'<div id="load"><b class="ap">{NAME}</b><h1>')
    w=one(w,'<script type="module" src="app.js"></script>','<style>\n'+rd(SRC,'complex.css')+'</style>\n'+script('../')+'\n<script type="module" src="app.js"></script>'); P[c['id']+'/index.html']=w
files=['web.js','app.webmanifest','lib/three.module.min.js']+['icons/'+f for f in sorted(os.listdir(os.path.join(ROOT,'icons')))]+['thumbs/'+c['id']+'.jpg' for c in LIST]
for c in LIST: files+=sorted(f"{c['id']}/{f}" for f in os.listdir(os.path.join(ROOT,c['id'])) if f.endswith('.js'))+sorted(f"{c['id']}/data/{f}" for f in os.listdir(os.path.join(ROOT,c['id'],'data')))
h=lambda b:hashlib.sha256(b).hexdigest()[:16]; F={}
for f in files: b=open(os.path.join(ROOT,f),'rb').read(); F[f]=[h(b),len(b)]
v=h(json.dumps([F,[h(t.encode()) for t in P.values()]]).encode())[:10]; G={}
for f,t in P.items(): t=t.replace('@V@',v); wr(t,ROOT,f); b=t.encode(); G[f]=[h(b),len(b)]
F={**G,**F}
old=json.load(open(os.path.join(ROOT,'files.json'))) if os.path.exists(os.path.join(ROOT,'files.json')) else {}
if old.get('v')==v and not A.note: print('바뀐 것이 없습니다',v)
else:
    now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))); stamp=f'{now.year}. {now.month}. {now.day}. {now:%H:%M}'
    wr(json.dumps({'v':v,'b':stamp,'note':A.note,'f':F},ensure_ascii=False,separators=(',',':')),ROOT,'files.json')
    print('판',v,stamp,'파일',len(F),f'{sum(x[1] for x in F.values())/1048576:.2f}MB','바뀐 파일',[f for f in F if old.get('f',{}).get(f,[0])[0]!=F[f][0]])
