import numpy as np, wave, json
from sfxlib import Mix, write_wav
SR=44100; D=63.2; rng=np.random.default_rng(11)
mix=Mix(D)
CNT={}
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); s=0.0
    for i,v in enumerate(x): s=a*s+(1-a)*v; y[i]=s
    return y
def hp(x,fc): return x-lp(x,fc)
def env(n,att,dec): t=np.arange(n)/SR; e=np.minimum(1,t/max(att,1e-4))*np.exp(-t/dec); return e
def add(t,x,db,pan=0.0,send=0.12): mix.add(t,x,db,pan,send)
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
def tick(): n=int(0.04*SR); return hp(noise(n),1800)*env(n,0.0005,0.006)*0.7
def tock(): n=int(0.05*SR); return (hp(noise(n),900)*0.6+tone(420,n)*0.4)*env(n,0.0005,0.01)
def creak(dur):
    n=int(dur*SR); t=np.arange(n)/SR; f=180+60*np.sin(2*np.pi*3*t)+40*t/dur*30
    x=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*0.3+hp(noise(n),1200)*0.15
    return lp(x,2500)*np.sin(np.pi*t/dur)
def hum(dur,f0,f1):
    n=int(dur*SR); t=np.linspace(0,1,n); f=f0+(f1-f0)*t; ph=2*np.pi*np.cumsum(f)/SR
    return (np.sin(ph)+0.4*np.sin(2*ph)+0.2*np.sin(3*ph))*np.sin(np.pi*np.minimum(1,t*1.0))**0.5*0.5
def zap(): n=int(0.18*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(2400-1800*t/0.18)*t)*env(n,0.001,0.05)*0.6+hp(noise(n),3000)*env(n,0.001,0.02)*0.3
def siren(dur):
    n=int(dur*SR); t=np.arange(n)/SR; f=700+220*np.sign(np.sin(2*np.pi*1.8*t)); f=lp(f,40)
    ph=2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)+0.3*np.sin(3*ph))
def dart(): n=int(0.12*SR); t=np.arange(n)/SR; return lp(noise(n),1800)*env(n,0.001,0.03)*1.2+np.sin(2*np.pi*(300-200*t/0.12)*t)*env(n,0.001,0.04)*0.5
def splat(): n=int(0.14*SR); return lp(noise(n),700)*env(n,0.001,0.04)*1.4
def boom(): n=int(1.1*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*(60+90*np.exp(-t*9))*t)*env(n,0.002,0.25))*1.0+lp(noise(n),500)*env(n,0.002,0.2)*0.6
def crackle(dur=0.9):
    n=int(dur*SR); x=np.zeros(n)
    for k in range(40):
        i=int(abs(rng.normal(0,0.3))*SR)%n; m=int(0.012*SR); x[i:i+m]+=hp(noise(min(m,n-i)),3000)[:min(m,n-i)]*rng.uniform(0.3,1)
    return x
def bell(dur=3.5,f=196):
    n=int(dur*SR); t=np.arange(n)/SR; x=0
    for r,a,d in [(1,1,2.2),(2.0,0.6,1.5),(2.76,0.5,1.2),(5.4,0.3,0.6),(8.9,0.15,0.3)]: x=x+a*np.sin(2*np.pi*f*r*t)*np.exp(-t/d)
    return x*env(n,0.002,10)*0.7
def watch_chime(): n=int(0.7*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*1568*t)+0.5*np.sin(2*np.pi*2350*t))*np.exp(-t/0.25)*0.4
ev=[]
PAN={'dart shot':0.5,'foam splat':0.6,'firework boom':0.7,'firework crackle':0.7,'laser buzz':0.6,'climb step':0.2,'clock tick':0.0}
SEND={'clock tick':0.03,'clock strike':0.35,'clock strike 2':0.35,'alarm siren':0.25,'firework boom':0.3,'firework crackle':0.25,'hatch creak':0.2,'lever click':0.05,'case latch':0.04,'treasure shimmer':0.3,'watch gone':0.3}
def E(t,x,db,name):
    k=CNT.get(name,0); CNT[name]=k+1; p=PAN.get(name,0.0)*(1 if k%2==0 else -1)
    add(t,x,db,p,SEND.get(name,0.12)); ev.append((t,name,db))
# ambience: low city wind bed
n=int(D*SR); t=np.arange(n)/SR; bed=lp(noise(n),300)*(0.6+0.4*np.sin(2*np.pi*0.11*t))*1.2
add(0,bed,-30,0.0,0.05)
for k in range(8): E(0.3+k*0.5,tick() if k%2==0 else tock(),-24,"clock tick (hall)") if k<0 else None
# pre-intro: sparse clock ticks near the macro (0..5)
for k,tt in enumerate(np.arange(0.4,5.0,1.0)): E(float(tt),tick() if k%2==0 else tock(),-20,"clock tick")
E(6.5,watch_chime(),-26,"treasure shimmer")
E(14.2,click(),-8,"lever click"); E(14.25,thud(80,0.3),-6,"breaker thunk"); E(14.25,hum(1.6,220,40),-12,"power-down")
E(15.7,creak(1.2),-12,"hatch creak"); E(16.92,thud(75,0.3),-8,"hatch lands open")
E(17.3,whoosh(1.7,500,1800),-17,"rope slide hiss"); E(19.3,thud(90,0.2),-11,"landing")
E(19.2,hum(2.0,90,150),-22,"lasers online"); 
for tt in (19.3,22.0,24.5,27.0): E(tt,zap(),-24,"laser buzz")
E(21.5,whoosh(0.5,1800,700),-18,"bend"); E(22.4,whoosh(0.6,2600,900),-14,"flip"); E(23.3,whoosh(0.5,2000,700),-16,"slip"); E(23.9,thud(90,0.2),-14,"landing 2")
E(28.4,thud(60,0.2),-18,"mug set"); 
E(30.8,click(),-7,"case latch"); E(31.6,creak(0.6),-18,"glass lift"); E(33.2,watch_chime(),-14,"watch gone")
E(34.6,thud(50,0.5),-8,"alarm hit")
sir=siren(19.8); sir=sir*(np.minimum(1,np.arange(len(sir))/SR/0.3)*np.minimum(1,(19.8-np.arange(len(sir))/SR)/2.5))
E(34.6,sir,-24,"alarm siren")
for tt in [37.05,37.35,37.6,37.9,38.2,38.5,38.8,39.05,39.4,39.7,40,40.3]: E(tt,dart(),-13,"dart shot"); E(tt+0.45,splat(),-16,"foam splat")
E(41.4,whoosh(0.6,2000,800),-16,"sprint"); E(43.0,whoosh(0.9,1500,600),-15,"rope swing"); E(44.5,thud(90,0.2),-12,"landing A")
for tt in np.arange(45.6,48.0,0.4): E(float(tt),thud(110,0.1),-26,"climb step")
E(49.2,whoosh(1.6,700,3200),-11,"zip start"); E(49.3,hum(3.0,300,900),-26,"zip whirr")
for b in [50.2,50.7,51.2,51.7,52.2,52.7,53.2,58.8,59.6,60.2,60.6]: E(b,boom(),-17,"firework boom"); E(b+0.35,crackle(),-22,"firework crackle")
E(53.3,whoosh(1.2,900,3400),-12,"swoop")
E(54.8,thud(70,0.2),-16,"Rashid steps"); E(56.6,creak(0.4),-22,"paper note")
E(61.1,bell(3.0),-6,"clock strike"); E(62.0,bell(2.0,262),-12,"clock strike 2")
st=mix.render(); write_wav('../heistaudio/sfx_studio.wav',st)
json.dump(ev,open('../heistaudio/sfx-events.json','w'),indent=1); print(len(ev),"events")
