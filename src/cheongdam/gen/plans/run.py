import sys,importlib,json
from lib import *
T={'97A':'p97a','97B':'p97b','97C':'p97c','97D':'p97d','111A':'p111a','111B':'p111b','111C':'p111c','136A':'p136a','136B':'p136b','151':'p151','172':'p172','202':'p202','218':'p218','200':'p200l','200^':'p200u'}
IM={'200':'200L','200^':'200U'}
if __name__=='__main__':
    for t in sys.argv[1:] or T:
        d=importlib.import_module(T[t]).D; u=build(t,d,IM.get(t)); t=='200^' or check(t,u); draw(t,u,IM.get(t)); print(t,u['w'],u['h'],'방 합',round(sum(r['a'] for r in u['rooms']),1),{r['n']:r['a'] for r in u['rooms']})
    if not sys.argv[1:]:
        R={}
        for t in T: u=build(t,importlib.import_module(T[t]).D,IM.get(t)); u.pop('_o'); R[t]=u
        json.dump(R,open('units2.json','w'),ensure_ascii=False)
