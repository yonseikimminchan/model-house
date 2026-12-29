import json, numpy as np
from PIL import Image
im=np.asarray(Image.open('/mnt/user-data/uploads/28034b77-image.jpg').convert('RGB')).astype(int)
S=json.load(open('gen/site_raw.json')) if __import__('os').path.exists('gen/site_raw.json') else None
X={101:[22,45,69,92,115],102:[152,174,196,218,240],103:[281,302,324,345,367],104:[409,431,453,474,496,518,539],105:[23,45,64,88,110,132],106:[174,195,217,239,260],107:[303,324,347,369,391],108:[433,455,477,499],109:[542,563,586]}
def cls(b,l,f):
    y0,p=(583,14.93) if b<105 else (1213,14.94); y=y0-(f-2)*p; x=X[b][l-1]; q=im[int(y-6):int(y+6),int(x-9):int(x+9)].reshape(-1,3).astype(float); v=q.sum(1); c=np.median(q[v>=np.percentile(v,62)],0); mx,mn=c.max(),c.min()
    if mx-mn>22: return 'G'
    return 'R' if mx<232 else 'J'
def run():
    R={}; cnt={}
    for b,d in S['B'].items():
        for i,t,op,x,z,fl in d['L']:
            for lo,hi in fl:
                for f in range(lo,hi+1):
                    k=cls(int(b),i,f); cnt.setdefault(t,{}).setdefault(k,0); cnt[t][k]+=1
                    if k!='J': R.setdefault(f'{b}-{i}',{}).setdefault(k,[]).append(f)
    return R,cnt
if __name__=='__main__':
    R,c=run(); print(c); print({k:sum(v.get(k,0) for v in c.values()) for k in 'GRJ'}); json.dump(R,open('gen/alloc.json','w')); print(R)
