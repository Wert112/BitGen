# music bed + sound design for "X5 93", numpy only. usage: python3 mix.py voice.wav items.json out.wav
import numpy as np, json, sys, wave
SR=44100; DUR=300.0; N=int(SR*DUR)
rng=np.random.default_rng(93)
voice_path,items_path,out_path=sys.argv[1:4]
def readwav(p):
    w=wave.open(p);n=w.getnframes();ch=w.getnchannels();a=np.frombuffer(w.readframes(n),dtype=np.int16).astype(float)/32768
    return a.reshape(-1,ch)
voice=readwav(voice_path)[:N]
if voice.shape[1]==1: voice=np.repeat(voice,2,1)
V=np.zeros((N,2));V[:len(voice)]=voice
ITEMS=json.load(open(items_path))
T={o['t']:o['a'] for o in ITEMS}
mus=np.zeros((N,2)); sfx=np.zeros((N,2))
def put(buf,t,sig,g=1.0,pan=0.0):
    i=int(t*SR)
    if i>=N or i+len(sig)<0: return
    s=sig[:N-i]; l=np.cos((pan+1)*np.pi/4)*1.414; r=np.sin((pan+1)*np.pi/4)*1.414
    if s.ndim==1: buf[i:i+len(s),0]+=s*g*l; buf[i:i+len(s),1]+=s*g*r
    else: buf[i:i+len(s)]+=s*g
def tt(d): return np.arange(int(d*SR))/SR
def band(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def lp1(x,a):
    y=np.zeros_like(x);acc=0.0
    for i in range(len(x)): acc+=a*(x[i]-acc);y[i]=acc
    return y
noise=lambda d: rng.standard_normal(int(d*SR))
# ---------------- instruments
def kick(d=.42):
    t=tt(d); f=48+120*np.exp(-t*30); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*7)*1.0+band(noise(d),1000,5000)*np.exp(-t*90)*.15
def clap(d=.25):
    t=tt(d); e=np.exp(-t*25)+.5*np.exp(-np.maximum(0,t-.012)*30)*(t>.012)+.4*np.exp(-np.maximum(0,t-.024)*30)*(t>.024)
    return band(noise(d),900,6000)*e*.5
def hat(d=.06,open_=False):
    d=.22 if open_ else d; t=tt(d); return band(noise(d),7000,16000)*np.exp(-t*(14 if open_ else 70))*.35
def darbuka(d=.18,hi=True):
    t=tt(d); f=(380 if hi else 160)*(1+.4*np.exp(-t*60)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*(30 if hi else 18))*.6+band(noise(d),2000,8000)*np.exp(-t*120)*.2
def bass(f,d):
    t=tt(d); x=np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*2*f*t)+.12*np.sign(np.sin(2*np.pi*f*t))
    e=np.minimum(1,t/.005)*np.exp(-t*2.2); return x*e*.55
def pluck(f,d=.9,bright=.5):
    n=int(d*SR); p=max(2,int(SR/f)); buf=rng.uniform(-1,1,p); out=np.zeros(n)
    for i in range(n):
        out[i]=buf[i%p]; buf[i%p]=.5*(buf[i%p]+buf[(i+1)%p])*(.996-.004*(1-bright))
    return out*np.exp(-np.arange(n)/SR*1.8)*.5
def pad(fs,d):
    t=tt(d); x=sum(np.sin(2*np.pi*f*t*(1+.003*k))+.3*np.sin(2*np.pi*f*2*t) for k,f in enumerate(fs))/len(fs)
    e=np.minimum(1,t/1.0)*np.minimum(1,(d-t)/1.0); return x*e*.25
# ---------------- groove
BPM=100; B=60/BPM; T0=T['Карбюратор']
# D phrygian-ish
D=73.42; sc=[0,1,3,5,7,8,10]
note=lambda deg,oct=0: D*2**((sc[deg%7]+12*(deg//7))/12+oct)
basspat=[(0,0),(0,1.5),(3,2),(4,2.75),(0,4),(5,5.5),(4,6),(3,7)]   # (degree, beat) over 2 bars (8 beats)
melA=[(7,0),(8,.5),(10,1),(9,1.5),(8,2),(7,3),(5,3.5),(7,4)]
melB=[(10,0),(11,.5),(12,1),(11,1.75),(10,2.5),(9,3),(8,3.5),(7,4)]
stops=[(118.42,T['ABS']),(T['пуля со смещенным центром тяжести'],162.2),(292.42,300)]
def stopped(t): return any(a<=t<b for a,b in stops)
disco=(T['clap your hands']-.05,216.4)
nb=int((292.4-T0)/B)+1
for i in range(nb):
    t=T0+i*B; bi=i%8; bar=i//4
    if stopped(t): continue
    dsc=disco[0]<=t<disco[1]
    if bi in (0,3,4) or dsc or (bi==6 and bar%2): put(mus,t,kick(),.9)
    if bi%2==1: put(mus,t,clap(),.55,.1)
    for k in range(4):
        th=t+k*B/4
        if not stopped(th): put(mus,th,hat(open_=(dsc and k==2)),.5 if k%2 else .28,.35)
    for k,(hi,off) in enumerate([(True,.5),(False,.75),(True,.25)]):
        if (i+k)%3==0: put(mus,t+off*B,darbuka(hi=hi),.35,-.3)
for i in range(0,nb,8):
    t=T0+i*B
    for deg,bt in basspat:
        th=t+bt*B
        if not stopped(th) and th<292.4: put(mus,th,bass(note(deg),B*.9),.7)
    phrase=(i//8)%4
    if phrase in (1,3):
        for deg,bt in (melA if phrase==1 else melB):
            th=t+bt*B
            if not stopped(th) and th<292.4: put(mus,th,pluck(note(deg,1),.8),.42,.25)
# pads per section (chords)
secs=[5.66,32.0,52.5,92.2,118.5,128.1,142.3,152.5,163.1,191.9,196.6,217.5,227.7,237.0,246.9,257.4,266.1,286.3,292.4]
chords=[[0,4,7],[3,7,10],[5,8,12],[0,3,7],[4,8,11]]
for k in range(len(secs)-1):
    a,b=secs[k],secs[k+1]; fs=[note(d,1) for d in chords[k%len(chords)]]
    put(mus,a,pad(fs,b-a),.55)
# intro drone + riser
put(mus,0.2,pad([D,D*1.5,D*2],5.4),.9)
t=tt(3.0); put(mus,2.66,(band(noise(3.0),1500,9000)*(t/3)**2*.25+np.sin(2*np.pi*np.cumsum(200+1400*(t/3)**2)/SR)*(t/3)**2*.12),.8)
# tape stops
def tapestop(seg_t,d=.6):
    i=int(seg_t*SR); n=int(d*SR); src=mus[max(0,i-n):i].copy()
    if len(src)<n: return
    r=np.cumsum(np.linspace(1,0,n))
    idx=np.clip((r/r[-1]*(n-1)).astype(int),0,n-1)
    out=src[idx]*np.linspace(1,0,n)[:,None]; mus[i:i+n]+=out
tapestop(118.42,.5); tapestop(292.42,.8)
# ---------------- SFX
def thunk(f=180,d=.2):
    t=tt(d); return np.sin(2*np.pi*np.cumsum(f*(1+1.5*np.exp(-t*40)))/SR)*np.exp(-t*22)*.8+band(noise(d),800,4000)*np.exp(-t*80)*.2
def pop(f=900,d=.09):
    t=tt(d); return np.sin(2*np.pi*f*t*(1+t*10))*np.exp(-t*45)
def whoosh(d=.6,up=True):
    n=int(d*SR); x=noise(d); y=np.zeros(n); seg=10; L=n//seg
    for k in range(seg):
        fr=k/(seg-1); c=400+5000*(fr if up else 1-fr); y[k*L:(k+1)*L]=band(x[k*L:(k+1)*L],c*.5,c*1.6)
    return y/(np.abs(y).max()+1e-9)*np.sin(np.linspace(0,np.pi,n))**2
def boom(f0=70,d=1.2):
    t=tt(d); f=f0*np.exp(-t*3)+28; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*3.5)+band(noise(d),60,900)*np.exp(-t*6)*.5
def crackle(d=1.4):
    n=int(d*SR); y=np.zeros(n)
    for k in range(70):
        i=int(rng.uniform(0,d*.9)*SR); m=int(.012*SR); s=band(rng.standard_normal(m),2000,10000)*np.exp(-np.arange(m)/SR*300)
        y[i:i+m]+=s[:len(y[i:i+m])]*rng.uniform(.2,1)
    return y*.8
def beep(f=1500,d=.08):
    t=tt(d); return np.sin(2*np.pi*f*t)*np.minimum(1,np.minimum(t,d-t)/.005)*.5
def screech(d=1.6):
    t=tt(d); f=2400-600*t/d+60*np.sin(t*40); return (np.sin(2*np.pi*np.cumsum(f)/SR)*.4+band(noise(d),2000,6000)*.5)*np.minimum(1,t/.03)*np.exp(-t*1.4)
def roar(d=1.2):
    t=tt(d); return band(noise(d),40,1800)*np.minimum(1,t/.05)*np.exp(-np.maximum(0,t-.7)*5)*1.2
def whiz(d=1.0):
    t=tt(d); f=3200*np.exp(-t*1.2)+400; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**2*.4+band(noise(d),3000,9000)*np.sin(np.pi*t/d)**3*.2
def squeak(d=.5):
    t=tt(d); f=500+900*t/d+80*np.sin(t*90); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)*.35
def cheer(d=3.5):
    t=tt(d); x=band(noise(d),300,3500); am=1+.4*np.sin(2*np.pi*3.3*t)*np.sin(2*np.pi*.7*t); return x*am*np.minimum(1,t/.4)*np.minimum(1,(d-t)/1.2)*.7
def clop():
    t=tt(.07); return band(noise(.07),600,3000)*np.exp(-t*90)*.9+np.sin(2*np.pi*300*t)*np.exp(-t*60)*.4
def click(d=.03):
    t=tt(d); return band(noise(d),1500,9000)*np.exp(-t*220)
def glitch(d=.9):
    n=int(d*SR); y=np.zeros(n); k=0
    while k<n:
        L=int(rng.uniform(.01,.06)*SR); y[k:k+L]=np.sign(np.sin(2*np.pi*rng.uniform(80,1600)*np.arange(len(y[k:k+L]))/SR))*rng.uniform(.1,.5); k+=L
    return y
def chime(f=880,d=2.5):
    t=tt(d); return sum(np.sin(2*np.pi*f*m*t)*np.exp(-t*(2+m)) for m in (1,1.5,2,3))*.25
def buzz(d=1.6):
    t=tt(d); return np.sin(2*np.pi*55*t)*(.6+.4*np.sign(np.sin(2*np.pi*18*t)))*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.1)*.5
def flutter(d=1.6):
    t=tt(d); return band(noise(d),200,2500)*(.5+.5*np.abs(np.sin(2*np.pi*11*t)))*np.sin(np.pi*t/d)*.5
# signs: thunk on rise + soft pop on emoji
for i,o in enumerate(ITEMS):
    a=o['a']
    if a<5.5 or 91.5<a<117.8: continue
    if o.get('h'):
        put(sfx,a-.4,whoosh(.7),.5,0); put(sfx,a,boom(60,.9),.45); continue
    put(sfx,a-.35,thunk(150+(i%5)*25),.28,(-.4 if i%2==0 else .4)); put(sfx,a-.2,pop(700+(i%7)*90,.07),.12,(-.3 if i%2==0 else .3))
# UI beeps (S4)
for o in ITEMS:
    if 91.5<o['a']<117.8: put(sfx,o['a'],beep(1200+(hash_:=int(o['a']*7)%5)*150,.06),.22,.1)
put(sfx,91.2,whoosh(.7),.5); put(sfx,117.4,whoosh(.7,False),.5)
# intro
for k in range(6): put(sfx,2.58+k*.1,beep(900 if k%2 else 700,.08),.25,(-.6 if k%2 else .6))
put(sfx,2.9,click(),.8); put(sfx,3.0,click(),.6); put(sfx,3.2,boom(80,1.0),.7); put(sfx,3.78,boom(55,1.2),.8); put(sfx,5.66,boom(50,1.4),.7)
put(sfx,5.0,whoosh(.8),.4)
# rumba hops
for w in ['румба','сальса','танго','манго']: put(sfx,T[w],squeak(.25),.35); put(sfx,T[w]+.42,thunk(90,.25),.5)
# fireworks (delayed thump)
for w,dl in [('Новый год',0),('Новый год',.25),('Новруз Байрам',0),('Новруз Байрам',.3),('День независимости',0),('День независимости',.35),('День независимости',.7)]+[('Праздник святого Патрика',k*.28) for k in range(5)]:
    put(sfx,T[w]+dl,boom(90,1.0),.3,-.6); put(sfx,T[w]+dl+.15,crackle(1.4),.25,-.5)
# roof gags
for w in ['наверху-внизу люк','панорама','балкон','фасад','смотровая площадка']: put(sfx,T[w],pop(500,.12),.4); put(sfx,T[w]+.05,thunk(120,.3),.4)
put(sfx,52.5,whoosh(.8,False),.4)
# discs
put(sfx,T['Затем DVD'],whoosh(.5),.3); put(sfx,T['VCD'],whoosh(.5),.3)
# brake
put(sfx,118.5,screech(1.8),.55); put(sfx,118.42,boom(70,.8),.3)
# weave + balloons + plane
for k in range(4): put(sfx,128.3+k*1.65,whoosh(.9,k%2==0),.3,(-.5 if k%2 else .5))
for w in ['Airbag','air-баллон','air-банка','air-бутылка']: put(sfx,T[w],squeak(.6),.45)
t=tt(3.5); put(sfx,T['Turan Air']-.5,band(noise(3.5),150,2500)*np.sin(np.pi*t/3.5)**2*.7,.5,0)
put(sfx,142.35,boom(60,.8),.6)
for w in ['Сцепление','тормоз','газ']: put(sfx,T[w],click(.05),.6)
# gear / rocket / bullet
for w in ['стептроник','типтроник','электроник','автомат']: put(sfx,T[w],click(.05),.7); put(sfx,T[w]+.03,thunk(220,.15),.4)
for k in range(13): put(sfx,T['пулемет']+k*.0625,pop(180,.06)+click(.06)*.5,.45,(-.3 if k%2 else .3))
put(sfx,T['самонаводящаяся ракета']-.8,whoosh(.9),.4); put(sfx,159.88,roar(1.1),.8); put(sfx,159.88,boom(45,1.2),.6)
put(sfx,T['пуля со смещенным центром тяжести'],whiz(1.5),.55,.3)
# colours / gym / skyscraper
for w in ['Цвет «металлика»','механика','аэробика','фитнес','бодибилдинг']: put(sfx,T[w],chime(1200,.6),.12)
for k in range(6): put(sfx,165.6+k*.455,thunk(100,.2),.35)
put(sfx,T['Empire State Building'],boom(40,1.8),.6); put(sfx,T['Empire State Building'],whoosh(1.3),.35)
# motor / champions
put(sfx,T['Мотор 3.0:'],thunk(70,.5),.6); put(sfx,T['Мотор 3.0:']+.1,roar(.9),.35)
cA=T['в пользу Франции хозяева поля стали чемпионами']+1.9; put(sfx,cA,cheer(4.0),.6); [put(sfx,cA+k*.22,boom(90,.8),.25,-.3) for k in range(5)]
# herd gallop
for g0,dur in [(T['300 лошадиных сил'],9.0),(T['250 ослиных сил'],7.4),(T['четыре пьяные макаки'],5.6)]:
    k=0
    while k*.28<dur:
        for q in (0,.07,.14): put(sfx,g0+k*.28+q,clop(),.12,rng.uniform(-.6,.6))
        k+=1
# disco: extra claps on words
for o in ITEMS:
    if 212.4<=o['a']<216.4:
        for w,ts in o['w']: put(sfx,ts,clap(),.25)
# fuel / gas station
put(sfx,T['100 км —'],click(.05),.5)
for w in ['80 л','чисто 76','93','95','97']: put(sfx,T[w],beep(2000,.05),.3); put(sfx,T[w]+.08,beep(2600,.05),.3)
put(sfx,T['Windows 98'],chime(660,2.0),.35)
# cloths, massage, forsage
for w in ['клеенка','скатерть','простыня','наволочка','занавеска']: put(sfx,T[w]-.3,flutter(1.8),.35,rng.uniform(-.5,.5))
put(sfx,258.0,buzz(1.7),.35); put(sfx,259.68,roar(.9),.7); put(sfx,259.68,whoosh(.8),.4)
# keyboard
for w in ['Enter','Caps Lock','Shift','Del','Alt','обновить','скопировать']: put(sfx,T[w],click(.04),.9); put(sfx,T[w]+.02,thunk(300,.08),.3)
put(sfx,T['перезагрузить']+.15,glitch(.95),.35)
# boot + end
for k in range(12): put(sfx,293.7+k*.26,beep(1800 if k else 1000,.05),.18)
put(sfx,297.3,chime(440,2.6),.4); put(sfx,297.3,boom(45,2.0),.5)
# ---------------- mix: duck music under voice
venv=np.abs(V).mean(1); k=int(.03*SR); venv=np.convolve(venv,np.ones(k)/k,'same')
venv=venv/np.percentile(venv,95); duck=1-.5*np.clip(venv,0,1)
# smooth duck (attack/release)
dd=np.zeros_like(duck); acc=1.0
step=int(SR/200)
for i in range(0,N,step):
    target=duck[i:i+step].min(); a=.35 if target<acc else .04; acc+=a*(target-acc); dd[i:i+step]=acc
mus*=dd[:,None]
mus/=np.abs(mus).max()+1e-9; sfx/=np.abs(sfx).max()+1e-9
vpk=np.abs(V).max()
out=V*.95/vpk*.9+mus*.9+sfx*.95
r=lambda x:20*np.log10(np.sqrt((x[int(10*SR):int(100*SR)]**2).mean())+1e-9)
print('voice',r(V*.95/vpk*.9),'music',r(mus*.9),'sfx',r(sfx*.95))
pk=np.abs(out).max(); out=np.tanh(out/pk*1.3)/np.tanh(1.3)*.95
w=wave.open(out_path,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close(); print('ok',out_path)
