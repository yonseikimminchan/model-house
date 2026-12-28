# 승강기 버튼·표시기용 숫자 글꼴을 획으로 그려 만든다. 700 높이, 한 굵기의 기하학적 산세리프
import math
from shapely.geometry import LineString, Polygon, box, Point
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
CAP=700
def arc(cx,cy,rx,ry,a0,a1,n=72):
    n=max(6,int(n*abs(a1-a0)/360)+2); return [(cx+rx*math.cos(math.radians(a0+(a1-a0)*i/(n-1))),cy+ry*math.sin(math.radians(a0+(a1-a0)*i/(n-1)))) for i in range(n)]
def ln(p,s,cap='flat',join='mitre'): return LineString(p).buffer(s/2,cap_style={'flat':2,'round':1,'square':3}[cap],join_style={'mitre':2,'round':1}[join],mitre_limit=4,resolution=14)
def glyphs(s,gap=0,rnd=0):
    h=s/2;T=CAP-h;g={}
    # 0
    rx,ry=208-h*.35,350-h; cx=rx+h; g['0']=(ln(arc(cx,350,rx,ry,0,360)+arc(cx,350,rx,ry,0,8),s),cx*2,[box(cx-gap/2,-9,cx+gap/2,s+14),box(cx-gap/2,CAP-s-14,cx+gap/2,CAP+9)])
    # 1
    f=128; g['1']=(unary_union([box(f,0,f+s,CAP),Polygon([(f+s,CAP),(f,CAP),(0,CAP-34),(0,CAP-34-s*.96),(f+2,CAP-s*.96)])]),f+s,[])
    # 2
    r=196-h*.35; cx=r+h; cy=T-r; a=-38; e=(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))); w=2*r+s
    top=ln(arc(cx,cy,r,r,172,a),s); dx,dy=e[0]-h*.9,e[1]-h; dia=ln([e,(h*.62+4,h*.5)],s); base=box(0,0,w,s); joint=Point(e).buffer(h,resolution=16)
    g['2']=(unary_union([top,joint,dia.intersection(box(-50,0,900,900)),base]).intersection(box(0,-5,w+5,900)),w,[])
    # 3
    R=(CAP-s)/2; r1=R*.455; r2=R-r1; x1=158-h*.2; x2=196-h*.35; cx=x2+h; m=T-2*r1; g['3']=(ln(arc(cx-6,T-r1,x1,r1,160,-90)+[(cx-58,m)],s).union(ln([(cx-58,m)]+arc(cx,m-r2,x2,r2,90,-158),s)),2*x2+s,[])
    # 4
    x=318; w=x+s+66; y=158; g['4']=(unary_union([box(x,0,x+s,CAP),box(20,y,w,y+s),ln([(x+h*.9,CAP-h*.55),(h*.75,y+h*.55)],s).intersection(box(0,y,x+s,CAP))]),w,[box(x-gap,y-9,x,y+s+9)] )
    # 5
    r=222-h*.35; cx=r+h-14; cy=h+r; a=128; p=(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))); tl=(p[0]+30,T); g['5']=(unary_union([LineString([(tl[0]+4,CAP-s*.5),(p[0]+3,p[1]+4)]+arc(cx,cy,r,r,a-3,-150)).buffer(h,cap_style=2,join_style=2,mitre_limit=2.2,resolution=14),box(tl[0]+4-h*.99,CAP-s,cx+r*.72,CAP)]),cx+r+h,[])
    # 6 / 9
    r=214-h*.35; cx=r+h; cy=h+r; a=152; p=(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))); d=(math.sin(math.radians(a)),-math.cos(math.radians(a))); k=(CAP+60-p[1])/d[1]; six=unary_union([ln(arc(cx,cy,r,r,0,360)+arc(cx,cy,r,r,0,8),s),ln([p,(p[0]+d[0]*k,p[1]+d[1]*k)],s)]).intersection(box(-9,-9,999,CAP)); w=2*r+s
    G=[box(cx-gap/2,-9,cx+gap/2,s+14)]; g['6']=(six,w,G); g['9']=(affinity.rotate(six,180,origin=(w/2,350)),w,[affinity.rotate(q,180,origin=(w/2,350)) for q in G])
    # 7
    w=392; g['7']=(unary_union([box(0,CAP-s,w,CAP),Polygon([(w-s*1.14,CAP-s*.8),(w,CAP-s*.8),(118+s*1.1,0),(118,0)])]),w,[])
    # 8
    r1=158-h*.2; r2=196-h*.35; cx=r2+h; m=(T-2*r1); r2y=(m-h)/2; g['8']=(unary_union([ln(arc(cx,T-r1,r1,r1,0,360)+arc(cx,T-r1,r1,r1,0,8),s),ln(arc(cx,h+r2y,r2,r2y,0,360)+arc(cx,h+r2y,r2,r2y,0,8),s)]),2*r2+s,[box(cx-gap/2,CAP-s-14,cx+gap/2,CAP+9),box(cx-gap/2,m-h-9,cx+gap/2,m+h+9),box(cx-gap/2,-9,cx+gap/2,s+14)])
    # B
    r1=(CAP-s)*.235; m=T-2*r1; r2=(m-h)/2; x=205; g['B']=(unary_union([box(0,0,s,CAP),ln([(h,T),(x-20,T)]+arc(x-20,T-r1,r1*1.05,r1,90,-90)+[(h,m)],s),ln([(h,m),(x,m)]+arc(x,h+r2,r2*1.08,r2,90,-90)+[(h,h)],s)]),x+r2*1.08+h,[box(s,-9,s+gap,CAP+9)])
    for k,(p,w,cut) in g.items():
        if gap and cut: p=p.difference(unary_union(cut))
        if rnd: p=p.buffer(-rnd,join_style=1).buffer(rnd*2,join_style=1,resolution=8).buffer(-rnd,join_style=1)
        g[k]=(p,w)
    return g
def font(name,path,g,side,braille=0):
    names=['.notdef','space']+[{'B':'B'}.get(k,'n'+k) for k in g]; cmap={32:'space',**{ord(k):('B' if k=='B' else 'n'+k) for k in g}}; pen=TTGlyphPen(None); gl={'.notdef':pen.glyph(),'space':TTGlyphPen(None).glyph()}; adv={'.notdef':(400,0),'space':(200,0)}
    def put(nm,p,w,dx,adv_):
        t=TTGlyphPen(None); p=p.simplify(.35)
        for q in (p.geoms if hasattr(p,'geoms') else [p]):
            if q.area<30: continue
            for i,r in enumerate([q.exterior,*q.interiors]):
                c=[(round(x+dx),round(y)) for x,y in r.coords[:-1]]; A=sum(c[j][0]*c[(j+1)%len(c)][1]-c[(j+1)%len(c)][0]*c[j][1] for j in range(len(c)))
                if (A>0)==(i==0): c=c[::-1]
                t.moveTo(c[0]); [t.lineTo(v) for v in c[1:]]; t.closePath()
        gl[nm]=t.glyph(); adv[nm]=(round(adv_),0)
    W=max(w for k,(p,w) in g.items() if k!='B')
    for k,(p,w) in g.items():
        a=w+2*side; put('B' if k=='B' else 'n'+k,p,w,side,a)
    if braille:
        D={'1':1,'2':3,'3':9,'4':25,'5':17,'6':11,'7':27,'8':19,'9':10,'0':26,'#':60,'B':3}
        for k,v in D.items():
            nm='br'+('N' if k=='#' else k); names.append(nm); cmap[0x2800+v]=nm if (0x2800+v) not in cmap else cmap[0x2800+v]
            put(nm,unary_union([Point(60+130*(i//3),300-130*(i%3)).buffer(38,resolution=5) for i in range(6) if v>>i&1]),0,0,330)
    fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(gl); fb.setupHorizontalMetrics({n:(adv[n][0],gl[n].xMin if hasattr(gl[n],'xMin') and gl[n].numberOfContours else 0) for n in names}); fb.setupHorizontalHeader(ascent=850,descent=-150); fb.setupNameTable({'familyName':name,'styleName':'Regular'}); fb.setupOS2(sTypoAscender=850,sTypoDescender=-150,usWinAscent=850,usWinDescent=150,sCapHeight=700); fb.setupPost(); fb.font.flavor='woff2'; fb.save(path)
if __name__=='__main__':
    font('MH Lift Key','lift_key.woff2',glyphs(96,20,9),44,1); font('MH Lift Led','lift_led.woff2',glyphs(60),40)
