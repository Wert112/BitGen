# synthesized sound design (numpy only) -> sfx.wav ; mixed quietly under the original track
import numpy as np, wave
SR=44100; DUR=62.4; N=int(SR*DUR); out=np.zeros((N,2))
rng=np.random.default_rng(7)
def env(n,a,r): 
    e=np.ones(n); A=max(1,int(a*SR)); R=max(1,int(r*SR)); e[:A]=np.linspace(0,1,A); e[-R:]*=np.linspace(1,0,R)**2; return e
def band(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def put(t,sig,g=1.0,pan=0.0):
    i=int(t*SR); s=sig[:max(0,N-i)]
    if len(s)==0: return
    l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    out[i:i+len(s),0]+=s*g*l*1.41; out[i:i+len(s),1]+=s*g*r*1.41
def whoosh(d=.45,up=True,lo=300,hi=5000):
    n=int(d*SR); x=rng.standard_normal(n); seg=8; y=np.zeros(n); L=n//seg
    for k in range(seg):
        fr=k/(seg-1); c=lo+(hi-lo)*(fr if up else 1-fr)
        y[k*L:(k+1)*L]=band(x[k*L:(k+1)*L],c*.5,c*1.6)
    sh=np.sin(np.linspace(0,np.pi,n))**2; return y/ (np.abs(y).max()+1e-9)*sh
def boom(f0=90,d=.7):
    n=int(d*SR); t=np.arange(n)/SR; f=f0*np.exp(-t*4)+30; ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*5)+band(rng.standard_normal(n),80,1500)*np.exp(-t*25)*.6
def pop(f=900,d=.08):
    n=int(d*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t*(1+t*8))*np.exp(-t*45)
def beep(f=1500,d=.09):
    n=int(d*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t)*env(n,.005,.03)
def click(d=.03):
    n=int(d*SR); return band(rng.standard_normal(n),1500,9000)*np.exp(-np.arange(n)/SR*200)
def ding(f=1800,d=1.0):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.76*t))*np.exp(-t*5)
def shatter(d=.9):
    n=int(d*SR); y=np.zeros(n)
    for k in range(40):
        i=int(rng.uniform(0,.5)*SR*(k/40)**.5); m=int(.05*SR); s=band(rng.standard_normal(m),2000,12000)*np.exp(-np.arange(m)/SR*80)
        y[i:i+m]+=s[:len(y[i:i+m])]*rng.uniform(.3,1)
    return y/np.abs(y).max()
def buzz(d=1.7):
    n=int(d*SR); t=np.arange(n)/SR; am=(np.sin(2*np.pi*6*t)>0)*1.0; return np.sign(np.sin(2*np.pi*150*t))*.5*am*env(n,.02,.1)
def riser(d=.7):
    n=int(d*SR); t=np.arange(n)/SR; f=200+2000*(t/d)**2; return (np.sin(2*np.pi*np.cumsum(f)/SR)*.3+band(rng.standard_normal(n),2000,9000)*.5)*(t/d)**1.5
for t,u in [(8.45,True),(17.0,True),(21.75,False),(25.2,True),(30.35,False),(34.45,True),(37.15,False),(39.35,True),(41.55,True),(47.75,False),(50.5,True),(56.35,True),(58.9,False)]:
    put(t,whoosh(.45,u),.55,pan=rng.uniform(-.5,.5))
put(31.15,riser(.75),.5)
for t,f in [(5.93,80),(7.17,70),(46.47,60),(55.45,50),(58.25,70),(61.25,90),(62.0,60)]: put(t,boom(f),.8)
put(55.45,shatter(),.5,.4)
put(23.5,buzz(1.7),.12,-.4)
put(30.45,click(),.7); put(31.9,click(),.7)
for k in range(10): put(32.8+k*.16,beep(900+k*40,.03),.12,.3)
put(36.4,beep(1600),.35); put(36.55,beep(2100),.35)
put(40.25,ding(2400,.6),.18,.3); put(41.1,pop(600,.06),.3,.4)
put(58.25,ding(1300,.8),.2)
# soft word pops
words=[9.0,9.75,10.25,11.0,11.25,12.25,13.5,13.75,14.25,14.75,15.5,17.75,18.5,19.25,20.0,21.5,22.5,23.5,24.5,25.0,25.25,28.0,28.25,28.75,29.25,29.5,29.75,30.5,30.75,31.25,31.5,32.0,32.75,33.0,33.4,34.0,34.75,35.25,35.75,36.0,37.3,37.75,38.25,39.0,39.5,40.25,40.75,41.0,42.0,42.5,43.25,43.5,43.75,44.0,45.0,45.75,47.0,48.0,48.25,49.25,51.0,52.25,53.0,53.5,54.25,55.0,56.5,57.5,57.75,59.0,59.5,59.75,60.25,61.25]
for i,t in enumerate(words): put(t,pop(700+(i%5)*120),.16,pan=((i%3)-1)*.35)
out=out/max(1,np.abs(out).max()/.9)
w=wave.open('sfx.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close(); print('ok')
