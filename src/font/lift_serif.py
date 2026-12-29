"""호텔형 승강기의 숫자·이름 글꼴. Alegreya(OFL)에서 필요한 글자만 옮기고, 1은 옛 활자처럼 작은 대문자 I 꼴로 바꾼다.
python3 src/font/lift_serif.py <@fontsource 폴더>  → lift/data/lift_num.woff2, lift/data/lift_it.woff2"""
import sys,os
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.cu2quPen import Cu2QuPen
A=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','lift','data'); os.makedirs(OUT,exist_ok=True)
def draw(font,ch,sc,dx=0,dy=0):
    gs=font.getGlyphSet(); n=font.getBestCmap()[ord(ch)]; r=DecomposingRecordingPen(gs); gs[n].draw(r); t=TTGlyphPen(None); q=Cu2QuPen(t,1.0,reverse_direction='CFF ' in font); r.replay(TransformPen(q,(sc,0,0,sc,dx,dy))); return t.glyph(),round(gs[n].width*sc)
def build(name,path,items,style='Regular'):
    names=['.notdef','space']; cm={32:'space'}; gl={'.notdef':TTGlyphPen(None).glyph(),'space':TTGlyphPen(None).glyph()}; ad={'.notdef':400,'space':230}
    for cp,(g,w) in items.items(): n='u%04X'%cp; names.append(n); cm[cp]=n; gl[n]=g; ad[n]=w
    fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cm); fb.setupGlyf(gl); fb.setupHorizontalMetrics({n:(ad[n],gl[n].xMin if gl[n].numberOfContours else 0) for n in names}); fb.setupHorizontalHeader(ascent=900,descent=-250); fb.setupNameTable({'familyName':name,'styleName':style,'copyright':'Derived from Alegreya, Copyright 2011 The Alegreya Project Authors. SIL Open Font License 1.1'}); fb.setupOS2(sTypoAscender=900,sTypoDescender=-250,usWinAscent=900,usWinDescent=250); fb.setupPost(); fb.font.flavor='woff2'; fb.save(os.path.join(OUT,path))
F=lambda p:TTFont(os.path.join(A,p))
r=F('alegreya/files/alegreya-latin-500-normal.woff2'); sc=F('alegreya-sc/files/alegreya-sc-latin-500-normal.woff2'); it=F('alegreya/files/alegreya-latin-500-italic.woff2'); k=TTFont(os.path.join(OUT,'lift_key.woff2')); u=lambda f:1000/f['head'].unitsPerEm
I={ord(c):draw(r,c,u(r)) for c in '023456789B'}; I[ord('1')]=draw(sc,'i',u(sc))
for cp in k.getBestCmap():
    if cp>=0x2800: I[cp]=draw(k,chr(cp),1)
build('MH Lift Num','lift_num.woff2',I)
T={ord(c):draw(it,c,u(it)) for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&·.,-'}; T[32]=draw(it,' ',u(it)); T.pop(32); build('MH Lift It','lift_it.woff2',T,'Italic')
