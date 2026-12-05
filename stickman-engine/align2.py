"""Align a known script (films/<slug>/script.txt) to films/<slug>/vo.wav without ASR.
1) find speech/silence spans; 2) DP-assign each silence to a word boundary (prefers punctuation)
by matching speech-time fraction to syllable fraction; 3) split spans into words by syllables + energy dips."""
import json, re, sys, subprocess, numpy as np
from pathlib import Path
slug = sys.argv[1]; d = Path(__file__).parent / 'films' / slug
raw = subprocess.run(['ffmpeg','-v','error','-i',str(d/'vo.wav'),'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
x = np.frombuffer(raw,'<i2').astype(np.float32)/32768
db = 20*np.log10(np.sqrt(np.convolve(x**2,np.ones(400)/400,'same'))[::160]+1e-6)
sp = db > -38
# speech spans, merge gaps < 0.12 s
spans=[]; i=0; n=len(sp)
while i<n:
    if sp[i]:
        j=i
        while j<n and (sp[j] or (j+16<n and sp[j:j+16].any())): j+=1
        spans.append([i/100,j/100]); i=j
    else: i+=1
def syl(w):
    w=re.sub(r'[^a-z]','',w.lower())
    if not w: return 1
    v=re.findall(r'[aeiouy]+',w); c=len(v)
    if w.endswith('e') and not w.endswith(('le','ee')) and c>1: c-=1
    if w.endswith(('ed',)) and not w.endswith(('ted','ded')) and c>1: c-=1
    return max(1,c)
text=(d/'script.txt').read_text().split()
emph=set(json.loads((d/'emph.json').read_text())) if (d/'emph.json').exists() else set()
S=[syl(w) for w in text]; cum=np.cumsum(S)/sum(S)
punct=[bool(re.search(r'[,.?!:;"]$',w)) for w in text]
sil=[(spans[k][1]+spans[k+1][0])/2 for k in range(len(spans)-1)]
tot=sum(b-a for a,b in spans); before=np.cumsum([b-a for a,b in spans])[:-1]/tot  # speech fraction before each silence
# DP: split the word list into len(spans) consecutive groups; each group's syllable rate should match the global rate,
# and group ends should fall on punctuation.
ns=len(spans); nw=len(text); dur=[b_-a_ for a_,b_ in spans]
R=sum(S)/sum(dur); cs=np.concatenate([[0],np.cumsum(S)])
def gc(j,i0,i1):  # words i0..i1-1 in span j
    r=(cs[i1]-cs[i0])/dur[j]/R
    return dur[j]*np.log(r)**2*6 + (0 if punct[i1-1] or i1==nw else 1.5)
D=np.full((ns+1,nw+1),1e18); P=np.zeros((ns+1,nw+1),int); D[0,0]=0
for j in range(1,ns+1):
    for i1 in range(j,nw-(ns-j)+1):
        best=1e18; arg=-1
        for i0 in range(max(j-1,i1-25),i1):
            v=D[j-1,i0]
            if v<1e17:
                v+=gc(j-1,i0,i1)
                if v<best: best=v; arg=i0
        D[j,i1]=best; P[j,i1]=arg
cuts=[nw]
for j in range(ns,0,-1): cuts.append(P[j,cuts[-1]])
cuts=cuts[::-1]
assign=[c-1 for c in cuts[1:-1]]
groups=[]; start=0
for b in assign: groups.append(list(range(start,b+1))); start=b+1
groups.append(list(range(start,len(text))))
words=[]
for (a,bnd),g in zip(spans,groups):
    sy=[S[k] for k in g]; t=sum(sy); bounds=[a]; acc=0
    for k in range(len(g)-1):
        acc+=sy[k]; guess=a+(bnd-a)*acc/t; lo,hi=int((guess-0.08)*100),int((guess+0.08)*100)
        seg=db[lo:hi]; bounds.append((lo+int(np.argmin(seg)))/100 if len(seg) else guess)
    bounds.append(bnd)
    if len(g)>1 and min(bounds[k+1]-bounds[k] for k in range(len(g)))<0.1:
        acc=0; bounds=[a]
        for k in range(len(g)-1): acc+=sy[k]; bounds.append(round(a+(bnd-a)*acc/t,2))
        bounds.append(bnd)
    for k,wi in enumerate(g):
        it={'w':text[wi],'t0':round(bounds[k],2),'t1':round(bounds[k+1],2)}
        if wi in emph: it['emph']=True
        words.append(it)
(d/'words.json').write_text(json.dumps(words,indent=1))
print(len(spans),'spans', len(text),'words')
for (a,bnd),g in zip(spans,groups): print(f'{a:6.2f}-{bnd:6.2f}', ' '.join(text[k] for k in g))
