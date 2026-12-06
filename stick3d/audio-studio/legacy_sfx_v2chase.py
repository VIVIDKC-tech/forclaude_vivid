import numpy as np, wave, json
SR=44100; D=20.6; rng=np.random.default_rng(7)
out=np.zeros(int(SR*D))
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); s=0.0
    for i,v in enumerate(x): s=a*s+(1-a)*v; y[i]=s
    return y
def hp(x,fc): return x-lp(x,fc)
def env(n,att,dec): t=np.arange(n)/SR; e=np.minimum(1,t/max(att,1e-4))*np.exp(-t/dec); return e
def add(t,x,db):
    i=int(t*SR); g=10**(db/20); x=x*g; n=min(len(x),len(out)-i)
    if n>0: out[i:i+n]+=x[:n]
def noise(n): return rng.standard_normal(n)
def tone(f,n,vib=0): t=np.arange(n)/SR; return np.sin(2*np.pi*f*t+vib*np.sin(2*np.pi*5*t))
def click(): n=int(0.05*SR); return hp(noise(n),2500)*env(n,0.0005,0.008)*0.8
def thud(f=70,dur=0.35): n=int(dur*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*(f+60*np.exp(-t*25))*t))*env(n,0.001,0.09)
def whoosh(dur,f0,f1,att=0.35):
    n=int(dur*SR); x=noise(n); y=np.zeros(n); t=np.linspace(0,1,n); 
    # sweep via time-varying one-pole lowpass
    s=0.0
    for i in range(n):
        fc=f0+(f1-f0)*t[i]; a=np.exp(-2*np.pi*fc/SR); s=a*s+(1-a)*x[i]; y[i]=s
    e=np.sin(np.pi*np.minimum(1,t/ (1.0)))**1.5
    return y*e*4
def wood_crash(dur=1.3):
    n=int(dur*SR); x=np.zeros(n)
    for k in range(34):
        t0=int(abs(rng.normal(0,0.12 if k<14 else 0.35))*SR)%n; f=rng.uniform(250,1100); m=int(rng.uniform(0.02,0.09)*SR); tt=np.arange(m)/SR
        seg=np.sin(2*np.pi*f*tt)*np.exp(-tt/rng.uniform(0.008,0.03))*rng.uniform(0.2,1.0)+hp(noise(m),1500)*np.exp(-tt/0.01)*0.4
        x[t0:t0+m]+=seg[:max(0,min(m,n-t0))]
    x+=lp(noise(n),900)*env(n,0.001,0.12)*0.9
    return x
def rumble(dur):
    n=int(dur*SR); x=lp(noise(n),110)*6; t=np.arange(n)/SR; am=1+0.35*np.sin(2*np.pi*(5+2*t/ dur)*t); e=np.minimum(1,t/1.6)*np.exp(-np.maximum(0,t-dur*0.55)/ (dur*0.35))
    clack=np.zeros(n)
    for k in np.arange(0.2,dur,0.31-0.1*np.minimum(1,np.arange(0.2,dur,0.3)/dur)[0] ):
        i=int(k*SR); m=int(0.05*SR)
        if i+m<n: clack[i:i+m]+=hp(noise(m),600)*np.exp(-np.arange(m)/SR/0.012)*0.25*np.exp(-k/ (dur*0.7))
    return x*am*e+clack
def horn(dur=0.9):
    n=int(dur*SR); t=np.arange(n)/SR; x=(tone(311,n)+0.8*tone(392,n)+0.3*tone(622,n))*np.minimum(1,t/0.04)*np.exp(-np.maximum(0,t-0.55)/0.12); return x*0.5
def beep(): n=int(0.09*SR); return tone(1150,n)*env(n,0.004,0.06)*0.6
def pop(f=520): n=int(0.07*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*np.exp(-t*30)*t)*env(n,0.001,0.02)
ev=[]
def E(t,x,db,name): add(t,x,db); ev.append((t,name,db))
import json as _j
def tick(): n=int(0.04*SR); return hp(noise(n),1800)*env(n,0.0005,0.006)*0.7
def tock(): n=int(0.05*SR); return (hp(noise(n),900)*0.6+tone(420,n)*0.4)*env(n,0.0005,0.01)
# clock: tick-tock then the minute snap (louder, with a metallic ring)
for k,t in enumerate([0.35,0.85]): E(t,tick() if k%2==0 else tock(),-14,"clock tick")
E(1.38,tock(),-8,"clock snap"); E(1.38,tone(1320,int(0.5*SR))*env(int(0.5*SR),0.001,0.18)*0.35,-22,"clock ring")
# stall crash + REAL bounce contacts from the physics sim (strongest, spaced >=0.11 s, max 9)
E(6.85,wood_crash(),-1,"stall crash"); E(6.85,thud(60,0.5),-4,"impact thud")
b=sorted(_j.load(open('bounces.json')),key=lambda e:-e['v']); picked=[]
for e in b:
    if len(picked)>=9: break
    if all(abs(e['t']-p['t'])>0.11 for p in picked): picked.append(e)
for e in sorted(picked,key=lambda e:e['t']): E(e['t'],pop(430+int(rng.uniform(-70,90))),-17+min(8,e['v']*1.6),"orange bounce")
E(11.62,whoosh(0.5,2500,600),-13,"jump whoosh")
E(13.1,whoosh(1.1,900,3500),-9,"drone swoop")
E(14.95,whoosh(0.5,2600,900),-12,"leap whoosh"); E(15.5,thud(95,0.2),-14,"landing in carriage"); E(15.72,hp(noise(int(0.15*SR)),700)*env(int(0.15*SR),0.001,0.04)*0.5,-17,"pole grab")
for k in range(3): E(15.05+0.17*k,beep(),-17,"door beep")
E(16.2,thud(90,0.3),-8,"door thunk"); E(16.19,click(),-9,"door latch")
E(16.45,rumble(4.1),-14,"train rumble"); E(16.85,horn(),-16,"train horn")
for k,t in enumerate([18.4,18.5,18.64]): E(t,hp(noise(int(0.12*SR)),500)*env(int(0.12*SR),0.001,0.03)+tone(210+40*k,int(0.12*SR))*env(int(0.12*SR),0.001,0.05)*0.5,-12-2*k,"broom clatter")
pk=np.max(np.abs(out)); out=out/pk*0.9
w=wave.open('sfx.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
json.dump(ev,open('sfx-events.json','w'),indent=1); print(len(ev),"events;",sum(1 for _ in ev)/D*20,"per 20s")
