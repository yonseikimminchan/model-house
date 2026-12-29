"""확대한 평면 그림에서 눈으로 읽은 대략의 칸을 벽선에 맞춰 다듬고, 벽·창·문을 cm로 뽑는다"""
import numpy as np, os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
def fur(L,p):
    k=p/100; O=[]
    def at(x,y,d,w,l,off=0):  # 벽 d에 붙은, 벽을 따라 w, 안으로 l 인 칸(cm). (x,y)는 벽 쪽 가운데(px)
        w*=k; l*=k; o=off*k
        return {'N':(x-w/2,y+o,w,l),'S':(x-w/2,y-l-o,w,l),'W':(x+o,y-w/2,l,w),'E':(x-l-o,y-w/2,l,w)}[d]
    mv=lambda x,y,d,s:(x+s*k,y) if d in 'NS' else (x,y+s*k)
    for f in L:
        t=f[0]
        if t=='B2':
            _,x,y,d,*r=f; ns=r[0] if r else 'LR'; O.append(('rug',*at(x,y,d,250,170,85),d)); O.append(('bed',*at(x,y,d,178,212),d))
            for s,c in ((-1,'L'),(1,'R')):
                if c in ns: O.append(('ns',*at(*mv(x,y,d,s*114),d,44,42),d))
        elif t=='B1': _,x,y,d=f; O.append(('bed',*at(x,y,d,112,206),d))
        elif t=='DK': _,x,y,d=f; O.append(('desk',*at(x,y,d,120,58),d)); q=at(x,y,d,48,48,62); O.append(('chair',*q,{'N':'S','S':'N','E':'W','W':'E'}[d]))
        elif t in('LV','LS'): # 소파(x,y,벽 d)와 맞은편 TV까지 거리 g(cm)
            _,x,y,d,g=f; e={'N':'S','S':'N','E':'W','W':'E'}[d]; O.append(('sofa',*at(x,y,d,275,98),d)); q=min(230,g-175); O.append(('rug',*at(x,y,d,300,q,72),'N' if d in 'EW' else 'E')); O.append(('ct',*at(x,y,d,112,58,72+q*.42),'N' if d in 'EW' else 'E')); X=at(x,y,d,0,0,g); t=='LV' and O.append(('tv',*at(X[0],X[1],e,280,42),e))
        else: O.append(tuple(f))
    return O
def refine(im,R,tol=15):
    """칸의 네 변을 어두운 벽이 시작되는 곳으로 옮긴다"""
    H,W=im.shape; out=[]
    for x0,y0,x1,y1 in R:
        e=[x0,y0,x1,y1]
        for i,(s,ax) in enumerate(((-1,0),(-1,1),(1,0),(1,1))):
            c=e[i]; a,b=(e[1],e[3]) if ax==0 else (e[0],e[2]); m=(b-a)*.14; a,b=int(a+m),int(b-m); lo,hi=int(max(0,c-tol)),int(min((W if ax==0 else H)-1,c+tol))
            if b-a<4: continue
            st=im[a:b,lo:hi+1] if ax==0 else im[lo:hi+1,a:b].T
            pr=np.percentile(st,30,axis=0); dark=pr<118; idx=range(len(pr)) if s>0 else range(len(pr)-1,-1,-1); j=None; seen=False
            for q in idx:
                if not dark[q]: seen=True
                elif seen: j=q; break
            if j is None: continue
            e[i]=lo+j if s>0 else lo+j+1
        out.append(e)
    return out
def rects(m,tol=0):
    m=m.copy(); out=[]
    H,W=m.shape
    while m.any():
        h=np.zeros(W,int); best=(0,)
        for y in range(H):
            h=np.where(m[y],h+1,0); st=[]
            for x in range(W+1):
                c=h[x] if x<W else 0; s=x
                while st and st[-1][1]>=c:
                    s,v=st.pop(); a=v*(x-s)
                    if a>best[0]: best=(a,s,y-v+1,x-s,v)
                st.append((s,c))
        if best[0]<=tol: break
        _,x,y,w,hh=best; m[y:y+hh,x:x+w]=False; out.append((x,y,w,hh))
    return out
def cells(M,X,Y):
    """좌표 압축 격자 → 넓은 직사각형부터"""
    m=M.copy(); out=[]; dx=np.diff(X); dy=np.diff(Y)
    while m.any():
        best=(0,)
        ny,nx=m.shape
        for j in range(ny):
            run=np.ones(nx,bool)
            for jj in range(j,ny):
                run&=m[jj]
                if not run.any(): break
                i=0
                while i<nx:
                    if run[i]:
                        k=i
                        while k<nx and run[k]: k+=1
                        a=(X[k]-X[i])*(Y[jj+1]-Y[j])
                        if a>best[0]: best=(a,j,jj+1,i,k)
                        i=k
                    else: i+=1
        _,j0,j1,i0,i1=best; m[j0:j1,i0:i1]=False; out.append((X[i0],Y[j0],X[i1]-X[i0],Y[j1]-Y[j0]))
    return out
def cut(r,z):
    x,y,w,d=r; a,b,c,e=z; X0,Y0,X1,Y1=max(x,a),max(y,b),min(x+w,a+c),min(y+d,b+e)
    if X1-X0<.5 or Y1-Y0<.5: return [r]
    return [q for q in ((x,y,w,Y0-y),(x,Y1,w,y+d-Y1),(x,Y0,X0-x,Y1-Y0),(X1,Y0,x+w-X1,Y1-Y0)) if q[2]>.5 and q[3]>.5]
def inpoly(P,x,y):
    c=False; n=len(P)
    for i in range(n):
        (a,b),(d,e)=P[i],P[(i+1)%n]
        if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a: c=not c
    return c
def build(t,d,img=None,off=(0,0)):
    p=d['p']; im=np.asarray(Image.open(f"{HERE}/{img or t}.png").convert('L')).astype(int)
    keep=set(d.get('raw',())); rooms=[]; A=[]
    for r in d['rooms']: nm,m,*R=r; Q=refine(im,R) if nm not in keep else [list(q) for q in R]; rooms.append([nm,m,Q,R]); A+=Q
    SH=refine(im,d.get('sh',[])); A+=SH; XR=[list(q[2]) for q in d.get('x',[])]; A+=XR; inx=lambda x,y:any(q[0]<x<q[2] and q[1]<y<q[3] for q in XR); ol=[list(q) for q in d['ol']]; bal=[list(q) for q in d.get('out',[])]
    # 변 좌표를 가까운 것끼리 맞춘다
    def snap(ax):
        V=sorted({round(q[i]) for q in A for i in (ax,ax+2)}|{round(v[ax]) for v in ol}); G=[[V[0]]]
        for v in V[1:]:
            if v-G[-1][0]<=5: G[-1].append(v)
            else: G.append([v])
        return {v:round(sum(g)/len(g)) for g in G for v in g}
    sx,sy=snap(0),snap(1)
    for q in A: q[0]=sx[round(q[0])]; q[2]=sx[round(q[2])]; q[1]=sy[round(q[1])]; q[3]=sy[round(q[3])]
    ol=[(sx[round(a)],sy[round(b)]) for a,b in ol]
    # 개구부의 벽 두께
    def free(x,y): return any(q[0]<x<q[2] and q[1]<y<q[3] for q in A) or not inpoly(ol,x,y)
    ops=[]
    for o in d['ops']:
        k,ax,a,b,c,*r=o; he,sw=(r+['-','-'])[:2]; m=(a+b)/2; f=(lambda v:free(m,v)) if ax=='h' else (lambda v:free(v,m))
        if f(c): # 가까운 벽을 찾는다
            for s in range(1,40):
                if not f(c-s): c-=s; break
                if not f(c+s): c+=s; break
            else: print(t,'벽 없음',o); continue
        lo=c; hi=c
        while not f(lo-.5) and c-lo<90: lo-=.5
        while not f(hi+.5) and hi-c<90: hi+=.5
        lo=round(lo); hi=round(hi); ol_=lambda v:(not inpoly(ol,m,v) or inx(m,v)) if ax=='h' else (not inpoly(ol,v,m) or inx(v,m)); lo_out,hi_out=ol_(lo-3),ol_(hi+3); side='-' if lo_out else '+' if hi_out else '0'
        if k in 'DdvE' or k=='T' and not (lo_out or hi_out): side='0'
        elif side=='0': print(t,'창이 바깥에 닿지 않음',o)
        if hi-lo>75: print(t,'두꺼운 벽',o,lo,hi)
        ops.append([k,ax,a,b,lo,hi,side,he,sw]+([1] if k=='T' else []))
    X=sorted({v for q in A for v in (q[0],q[2])}|{v[0] for v in ol}|{v for o in ops for v in ((o[2],o[3]) if o[1]=='h' else (o[4],o[5]))}); Y=sorted({v for q in A for v in (q[1],q[3])}|{v[1] for v in ol}|{v for o in ops for v in ((o[2],o[3]) if o[1]=='v' else (o[4],o[5]))})
    cx=[(a+b)/2 for a,b in zip(X,X[1:])]; cy=[(a+b)/2 for a,b in zip(Y,Y[1:])]
    M=np.array([[inpoly(ol,x,y) and not any(q[0]<x<q[2] and q[1]<y<q[3] for q in A) and not any((o[2]<x<o[3] and o[4]<y<o[5]) if o[1]=='h' else (o[2]<y<o[3] and o[4]<x<o[5]) for o in ops) for x in cx] for y in cy])
    x0,y0=min(v[0] for v in ol),min(v[1] for v in ol); k=100/p
    cm=lambda r:[round((r[0]-x0)*k,1),round((r[1]-y0)*k,1),round(r[2]*k,1),round(r[3]*k,1)]; P=lambda x,y:(round((x-x0)*k,1),round((y-y0)*k,1)); wh=lambda q:(q[0],q[1],q[2]-q[0],q[3]-q[1])
    u=dict(w=round((max(v[0] for v in ol)-x0)*k,1),h=round((max(v[1] for v in ol)-y0)*k,1),walls=[r for r in (cm(q) for q in cells(M,X,Y)) if min(r[2:])>1.5],shafts=[cm(wh(q)) for q in SH])
    u['ops']=[[o[0],o[1],*[round((v-(x0 if (o[1]=='h')==(i<2) else y0))*k,1) for i,v in enumerate(o[2:6])],*o[6:]] for o in ops]; XQ=dict(zip([id(q) for q in d.get('x',[])],XR))
    # 방: 겹치는 칸은 앞의 것이 먼저
    u['rooms']=[]; done=[]
    for nm,m,Q,R in rooms:
        rs=[]
        for q in Q:
            L=[wh(q)]
            for z in done: L=[c for w in L for c in cut(w,z)]
            done.append(wh(q)); rs+=L
        u['rooms'].append(dict(n=nm,m=m,r=[cm(r) for r in rs],a=round(sum(r[2]*r[3] for r in rs)*k*k/1e4,2)))
    u['f']=[[f[0],*P(f[1],f[2]),round(f[3]*k,1),round(f[4]*k,1),f[5]] for f in fur(d['f'],p)]
    u.update(x=[[e[0],*cm(wh(XQ[id(e)])),e[1]] for e in d.get('x',[])],z=[],k=[],rail=[[*P(g[0],g[1]),*P(g[2],g[3])] for g in d.get('rail',[])],st=[[*cm(wh(q)),dr,n] for q,dr,n in d.get('st',[])],t=[[n,*P(x,y)] for n,x,y in d['t']],o=[0,0],ol=[[round((a-x0)*k/100,3),round((b-y0)*k/100,3)] for a,b in ol])
    u['_o']=(x0,y0,p); return u
def check(t,u):
    """방마다 문이 닿는지, 칸이 겹치는지"""
    import itertools
    R=[(r['n'],q) for r in u['rooms'] for q in r['r']]
    for (a,p),(b,q) in itertools.combinations(R,2):
        w=min(p[0]+p[2],q[0]+q[2])-max(p[0],q[0]); h=min(p[1]+p[3],q[1]+q[3])-max(p[1],q[1])
        if w>1 and h>1: print(t,'겹침',a,b,round(w,1),round(h,1))
    G=4; W,H=int(u['w']/G)+30,int(u['h']/G)+30; g=np.zeros((H,W),np.uint8); S=lambda r,v:g.__setitem__((slice(int((r[1])/G)+15,int((r[1]+r[3])/G)+15),slice(int(r[0]/G)+15,int((r[0]+r[2])/G)+15)),v)
    for r in u['walls']+u['shafts']: S(r,1)
    for o in u['ops']:
        r=[o[2],o[4],o[3]-o[2],o[5]-o[4]] if o[1]=='h' else [o[4],o[2],o[5]-o[4],o[3]-o[2]]; S(r,1 if o[0] in 'FWKLE' else 0)
    from scipy import ndimage as nd
    e=next(r for r in u['rooms'] if r['n']=='현관')['r'][0]; f=nd.binary_erosion(g==0,np.ones((9,9))); lab,_=nd.label(f); s=lab[int((e[1]+e[3]/2)/G)+15,int((e[0]+e[2]/2)/G)+15]
    if not s: print(t,'현관 막힘')
    for r in u['rooms']:
        ok=any((lab[int(q[1]/G)+16:int((q[1]+q[3])/G)+15,int(q[0]/G)+16:int((q[0]+q[2])/G)+15]==s).any() for q in r['r'])
        if not ok: print(t,'못 들어감',r['n'],r['a'])
def draw(t,u,img=None):
    from PIL import ImageDraw
    im=Image.open(f"{HERE}/{img or t}.png").convert('RGB'); d=ImageDraw.Draw(im,'RGBA'); x0,y0,p=u['_o']; q=lambda x,y:(x*p/100+x0,y*p/100+y0); C={'stone':(150,110,220,110),'btile':(30,120,255,110),'wood':(255,190,90,70),'tile':(255,80,160,110)}
    bx=lambda r,**k:d.rectangle([*q(r[0],r[1]),*q(r[0]+r[2],r[1]+r[3])],**k)
    for r in u['rooms']:
        for c in r['r']: bx(c,fill=C.get(r['m'],(80,200,80,90)),outline=(200,120,0,255))
    for r in u['walls']: bx(r,fill=(255,0,0,120))
    for r in u['shafts']: bx(r,fill=(90,90,90,150))
    for o in u['ops']:
        r=[o[2],o[4],o[3]-o[2],o[5]-o[4]] if o[1]=='h' else [o[4],o[2],o[5]-o[4],o[3]-o[2]]; bx(r,fill={'E':(255,0,255,200),'D':(0,180,0,200),'d':(0,180,0,200),'v':(120,220,0,200)}.get(o[0],(0,200,255,200)))
        if o[0] in 'DdE': # 문짝
            L=o[3]-o[2]; h=o[3] if o[7]=='+' else o[2]; c=(o[4]+o[5])/2; e=c+(L if o[8]=='+' else -L); a,b=((h,c),(h,e)) if o[1]=='h' else ((c,h),(e,h)); d.line([q(*a),q(*b)],fill=(0,120,0,255),width=5)
    for r in u['x']: bx(r[1:5],fill=(120,80,40,150))
    for r in u['st']: bx(r[:4],fill=(255,255,0,120))
    for g in u['rail']: d.line([q(g[0],g[1]),q(g[2],g[3])],fill=(0,0,255,255),width=6)
    for f in u['f']: bx(f[1:5],outline=(0,0,0,255)); d.text(q(f[1]+3,f[2]+3),f[0],fill=(0,0,0,255))
    im.save(f"{HERE}/o_{t}.png")
