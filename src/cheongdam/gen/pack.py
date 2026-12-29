import json,shutil,os
G='/home/claude/vid/gen/'; O='/home/claude/model-house/cheongdam/data/'
U=json.load(open(G+'units_all.json')); S=json.load(open(G+'site_raw.json')); A=json.load(open(G+'alloc.json')); C=json.load(open(G+'cherry.json'))
r=lambda v:round(v,1) if isinstance(v,float) else v
def rr(o):
    if isinstance(o,float): v=round(o,1); return int(v) if v==int(v) else v
    if isinstance(o,list): return [rr(q) for q in o]
    if isinstance(o,dict): return {k:(v if k in('ol','a','c','th','R') else rr(v)) for k,v in o.items()}
    return o
S['A']=A; S['cherry']=C
json.dump(rr(U),open(O+'units.json','w'),ensure_ascii=False,separators=(',',':')); json.dump(rr(S),open(O+'site.json','w'),ensure_ascii=False,separators=(',',':'))
for f in('ground.png','around.png'): shutil.copy(G+f,O+f)
print({f:os.path.getsize(O+f) for f in os.listdir(O)})
