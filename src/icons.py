"""앱 아이콘 만들기: python3 src/icons.py (cairocffi 필요). 벽을 세운 평면도 한 칸을 비스듬히 내려다본 모양"""
import cairocffi as C,math,os
O=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'icons'); os.makedirs(O,exist_ok=True)
rgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5))
def draw(n,name,scale=1,radius=0):
    s=C.ImageSurface(C.FORMAT_ARGB32,n,n); g=C.Context(s); g.scale(n/512,n/512)
    if radius:
        r=radius; g.new_sub_path()
        for x,y,a in((512-r,r,-90),(512-r,512-r,0),(r,512-r,90),(r,r,180)): g.arc(x,y,r,math.radians(a),math.radians(a+90))
        g.close_path(); g.clip()
    p=C.LinearGradient(0,0,0,512); p.add_color_stop_rgb(0,*rgb('#33403a')); p.add_color_stop_rgb(1,*rgb('#161c19')); g.set_source(p); g.paint()
    g.translate(256,256); g.scale(scale,scale); g.translate(-256,-256); g.set_line_join(C.LINE_JOIN_ROUND)
    K=31; P=lambda x,y,z:(256+(x-y)*K*.866,152+(x+y)*K*.5-z*K)
    def face(q,c):
        g.move_to(*P(*q[0])); [g.line_to(*P(*v)) for v in q[1:]]; g.close_path(); g.set_source_rgb(*rgb(c)); g.fill_preserve(); g.set_line_width(1); g.stroke()
    def box(x0,y0,z0,x1,y1,z1,top,a,b):
        face([(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],a); face([(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)],b); face([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],top)
    W=('#ffffff','#b9c0b6','#dfe3da'); h=3.1; t=.62
    box(0,0,-.7,8,8,0,'#e8873b','#9a4c10','#bd6118')
    # 거실 바닥은 조금 밝게
    face([(4.6,t,0),(8,t,0),(8,8,0),(4.6,8,0)],'#f3a45c')
    box(0,0,0,t,8,h,*W)                                   # 왼쪽 벽
    box(t,0,0,2.1,t,h,*W); box(2.1,0,0,3.5,t,1.1,*W); box(3.5,0,0,5.5,t,h,*W); box(5.5,0,0,7.2,t,1.1,*W); box(7.2,0,0,8,t,h,*W)  # 창 두 개가 난 뒷벽
    box(4,t,0,4.6,3.1,h,*W)                                # 방과 거실 사이
    box(t,4.2,0,2.6,4.8,h,*W)                              # 문이 난 칸막이
    s.write_to_png(os.path.join(O,name))
draw(192,'192.png',1,42); draw(512,'512.png',1,112); draw(512,'mask.png',.8); draw(180,'180.png',.94)
