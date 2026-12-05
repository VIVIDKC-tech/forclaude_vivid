"""Transcribe each pause-delimited span of films/<slug>/vo.wav separately with Gemini (via the proxy key)."""
import json, sys, subprocess, base64, re, numpy as np
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
slug=sys.argv[1]; d=Path(__file__).parent/'films'/slug
raw=subprocess.run(['ffmpeg','-v','error','-i',str(d/'vo.wav'),'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
x=np.frombuffer(raw,'<i2').astype(np.float32)/32768
db=20*np.log10(np.sqrt(np.convolve(x**2,np.ones(400)/400,'same'))[::160]+1e-6); sp=db>-38
spans=[];i=0;n=len(sp)
while i<n:
    if sp[i]:
        j=i
        while j<n and (sp[j] or (j+16<n and sp[j:j+16].any())): j+=1
        spans.append([i/100,j/100]); i=j
    else: i+=1
def asr(k):
    a,b=spans[k]
    wav=subprocess.run(['ffmpeg','-v','error','-ss',str(max(0,a-0.05)),'-to',str(b+0.05),'-i',str(d/'vo.wav'),'-f','wav','-'],capture_output=True).stdout
    body={"model":"gemini-3.5-flash","messages":[{"role":"user","content":[{"type":"text","text":"Transcribe this short audio clip exactly. Output only the words, nothing else."},{"type":"input_audio","input_audio":{"data":base64.b64encode(wav).decode(),"format":"wav"}}]}]}
    for _ in range(3):
        r=subprocess.run(['curl','-sS','https://generativelanguage.googleapis.com/v1beta/openai/chat/completions','-H','Authorization: Bearer proxy-injected','-H','Content-Type: application/json','-d','@-'],input=json.dumps(body),capture_output=True,text=True)
        try:
            dd=json.loads(r.stdout); dd=dd[0] if isinstance(dd,list) else dd
            return dd['choices'][0]['message']['content'].strip()
        except Exception: pass
    return '??'
with ThreadPoolExecutor(6) as ex: texts=list(ex.map(asr,range(len(spans))))
out=[{'t0':a,'t1':b,'text':t} for (a,b),t in zip(spans,texts)]
(d/'spans.json').write_text(json.dumps(out,indent=1))
for o in out: print(f"{o['t0']:6.2f}-{o['t1']:6.2f} {o['text']}")
