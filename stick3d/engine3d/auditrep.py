import json,glob
d=[]
for f in sorted(glob.glob('out/audit_*.json')): d+=json.load(open(f))
d.sort(key=lambda r:r['f'])
# subjects by time: set of actors that should be readable
SUBJ=[(10.5,14.5,'SA'),(16.3,17.3,'SA'),(17.3,25.2,'S'),(26.6,30.7,'R'),(30.7,34.6,'S'),(35.0,38.2,'R'),(41.2,45.0,'SA'),(46.6,52.8,'SA'),(55.3,59.5,'R')]
def subj(t):
    for a,b,s in SUBJ:
        if a<=t<b: return s
    return ''
bad=[]
for r in d:
    t=r['t']; s=subj(t); why=[]
    if s:
        ok=[a for a in r['acts'] if a['n'] in s and a['inF'] and not a['bl']]
        if not ok: why.append('SUBJ-MISSING' if not any(a['n'] in s and a['inF'] for a in r['acts']) else 'SUBJ-BLOCKED')
        else:
            h=max(a['hf'] for a in ok)
            if h<0.12: why.append('tiny %.2f'%h)
            if h>0.75: why.append('huge %.2f'%h)
    if r['nearFrac']>=0.35: why.append('near %.2f'%r['nearFrac'])
    if r['inside']>=2: why.append('inside')
    if why: bad.append((t,r['cam'],why))
runs=[];cur=None
for t,c,w in bad:
    if cur and t-cur['t1']<=0.31: cur['t1']=t; cur['w']|=set(x.split(' ')[0] for x in w)
    else: cur={'t0':t,'t1':t,'w':set(x.split(' ')[0] for x in w),'cam':c}; runs.append(cur)
print(len(d),'samples',len(bad),'bad=%d%%'%round(100*len(bad)/len(d)))
for r in runs: print('%5.1f-%5.1f %s cam%s'%(r['t0'],r['t1'],sorted(r['w']),r['cam']))
