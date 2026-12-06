"""Word timings for lefty-righty: speech spans (energy) mapped to known text (from a partial Gemini transcript),
words split inside each span by syllables, snapped to energy dips. The VO file is only read."""
import json, re, subprocess, numpy as np
from pathlib import Path
d = Path(__file__).parent
raw = subprocess.run(['ffmpeg','-v','error','-i',str(d/'vo.wav'),'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
x = np.frombuffer(raw,'<i2').astype(np.float32)/32768
db = 20*np.log10(np.sqrt(np.convolve(x**2,np.ones(320)/320,'same'))[::160]+1e-6)  # 100 Hz
SP = [(0.11,1.98,"In this town, you're either a Lefty"),(2.16,2.78,"or a Righty."),(3.34,3.98,"LEFTY!"),(4.40,5.21,"RIGHTY!"),
 (5.86,8.00,"Lefties walk on the left side of the street."),(8.32,9.36,"Righties walk on the right."),
 (9.79,14.76,"They shop at different stores. They sit on different sides of class. Even the dogs pick a side."),
 (15.28,15.98,"LEFTY!"),(16.40,16.99,"RIGHTY!"),(17.61,19.79,"Every morning, someone flips the one-way sign."),
 (20.46,21.53,"Then a new kid moves to town."),(21.99,22.67,"His name is Max."),(23.09,24.43,"Nobody knows what he is."),
 (24.83,27.23,"On his first day, both sides line up to watch."),(27.43,28.14,"LEFTY!"),(28.32,28.82,"RIGHTY!"),(29.04,29.55,"LEFTY!"),(29.71,30.22,"RIGHTY!"),
 (30.55,32.65,"Whoever he picks wins the town forever."),(33.63,34.56,"The ground starts shaking."),(35.08,36.06,"Max looks left."),(36.38,37.40,"Max looks right."),
 (38.01,38.56,"Silence."),(39.26,41.55,"Then he walks straight down the middle of the road."),(41.90,44.58,"A horn blasts. A truck screeches to a stop."),
 (45.08,46.71,"The driver slowly rolls down his window…"),(47.74,48.24,"Middly?"),(49.24,50.61,"Wait… there's a THIRD side?!"),
 (51.55,53.60,"Comment Lefty, Righty or Middly."),(53.86,55.15,"Most comments wins Part 2.")]
def syl(w):
    w=re.sub(r'[^a-z0-9]','',w.lower())
    if w.isdigit(): return 1
    v=re.findall(r'[aeiouy]+',w); c=len(v) or 1
    if w.endswith('e') and not w.endswith(('le','ee')) and c>1: c-=1
    return c
words=[]
for a,b,text in SP:
    ws=text.split(); S=np.array([syl(w)+(0.6 if re.search(r'[.,?!…]$',w) else 0) for w in ws],float)
    cum=np.concatenate([[0],np.cumsum(S)/S.sum()])
    bounds=[a+(b-a)*c for c in cum]
    for k in range(1,len(ws)):  # snap inner boundaries to the lowest energy within +-0.09 s
        i0,i1=int((bounds[k]-0.09)*100),int((bounds[k]+0.09)*100); seg=db[i0:i1]
        if len(seg): bounds[k]=(i0+int(np.argmin(seg)))/100
    for k,w in enumerate(ws):
        words.append({'w':w,'t0':round(bounds[k],2),'t1':round(bounds[k+1],2),'chant':w.isupper() and len(ws)==1})
(d/'words.json').write_text(json.dumps(words,indent=0))
print(len(words),'words')
