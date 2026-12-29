"""The ground going by, and the truck taking it. grit.js and the second half of mill.js play what this makes.
Every take in in/grit/ came from ElevenLabs, and in/grit/prompts.json has what was asked for. This takes the motor hum out of them, evens them up, gives every take of one kind
of ground the same tone, and packs each kind into one small file. Nothing in there is a loop. There's:
  roll   long steady stretches: where, how fast it sounds like it's going (0 to 1), how rough (0 to 1). A sixth number evens out swells shorter than half a second
  spin   a tire going faster than the truck is, or not turning at all
  bits   takes where one stone, one twig, one squelch at a time can be picked out. It finds them by itself
  hits   one-offs with a name: where each one starts, and how long it runs
python3 dev/sound/grit.py [gravel dirt ...]   writes sound/grit-NAME.mp4, and says where everything is in sound/grit.json"""
import json,os,subprocess,sys,numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy import ndimage,signal
HERE=os.path.dirname(os.path.abspath(__file__));SRC=HERE+'/in/grit/';OUT=os.path.abspath(HERE+'/../../sound');SR=48000;UNIT=32000   # every number in grit.json is in 32,000ths of a second
# samples a second, and kilobits. The dull ones have nothing up top worth keeping, so they take a quarter less memory
BRIGHT=(32000,40);DULL=(24000,32)
EDGE=(20,60,125,250,500,1000,2000,4000,8000,15000)   # the bands a tone is given in, dB against the strongest. snap: how much taller to stand the cracks. slip: a tone of its own for a tire that's slipping. ../real/ is where the older recordings are
BANKS=dict(
 gravel=dict(snap=.5,tone=(-12,-8,-6,-5,-2,-1,0,-1,-5),
  roll=[('gravel1',4,11,.8,.3),('gravel2',5,11.9,.8,.6),('gravel3',3.6,6.9,1,.9),('gravel4',8.8,14.4,1,.5),('gravel5',4.6,10.2,.5,.2),('gravel6',4.6,7.8,.9,.8),('gravel7',4.2,8.2,0,.3),('gravel8',4,10.5,0,.8),('gravel9',4.9,9.2,.2,.5),('gravel11',3,7.4,.9,.4)],
  bits=[('gravel9',2.2,3.4),('gravel9',11.2,13.3),('gravel10',.3,3.5),('gravel10',5.5,9.6),('gravel_spin3',6.2,9.6),('gravel3',1.5,3.5),('gravel11',7.4,8.7),('../real/gravel',.3,9.6)],
  spin=[('gravel_spin1',4.9,8.3),('gravel_spin2',4.6,9),('gravel_skid',4.2,7.6)]),
 dirt=dict(at=DULL,snap=.45,tone=(-11,-5,-2,-1,0,-2,-5,-9,-15),
  roll=[('dirt1',4,9,.8,.2),('dirt2',4.2,8.3,1,.5),('dirt3',3.5,8.7,1,.9),('dirt4',5,11.6,.4,.5),('dirt5',.4,4.2,.1,.2),('dirt6',.3,2.8,.2,.8),('dirt7',4.2,8.8,.4,.6)],
  bits=[('dirt5',4.4,9.4),('dirt4',.6,2.9),('dirt7',8.6,9.9),('dirt8',.3,9.6)],
  spin=[('dirt_spin1',3.9,5.1),('dirt_spin1',5.4,7.7),('dirt_spin1',8,10.4),('dirt_spin2',.2,2.2)]),
 rock=dict(at=DULL,snap=.4,tone=(-11,-5,-2,-2,0,-2,-5,-9,-15),slip=(-15,-9,-6,-4,0,-1,-3,-7,-12),
  roll=[('rock1',4.6,11.6,.7,.5),('rock2',4,9,.4,.3),('rock6',2.2,6.2,.2,.4),('rock4',6,8.9,.1,.5),('rock5',8.6,12,.2,.7),('../real/rock',.5,9.5,.3,.6,.25)],
  bits=[('rock4',.2,5.8),('rock4',10,11.9),('rock5',.2,5),('rock_roll',1,4),('rock6',.8,2.2),('rock6',9.6,11.3)],
  spin=[('rock_spin1',.1,2.5),('rock_spin2',1.8,4.9),('rock_spin4',.3,8)],
  hits=dict(slide=[('slide1',.9,1.6),('slide1',2.7,1.5),('slide2',3.3,1.9),('slide2',6.6,1.7)])),
 sand=dict(at=DULL,snap=.1,tone=(-9,-4,-2,-2,0,-2,-5,-9,-14),
  roll=[('sand1',3.8,10.8,.7,.3),('sand2',1.5,7.5,.5,.7)],spin=[('sand_spin',4.2,6.7),('sand_spin',8.8,11.8)]),
 mud=dict(at=DULL,snap=.35,least=.2,tone=(-10,-4,-2,-2,0,-1,-4,-8,-14),
  roll=[('mud1',3,9.5,.2,.5),('mud2',4,10,.7,.4),('mud4',.2,4.9,.5,.9)],
  bits=[('mud5',.4,8.4),('mud8',.4,10.5),('mud6',.5,3.0),('mud6',3.3,5),('mud6',8.5,11.6)],spin=[('mud_spin',5,11)],
  hits=dict(splat=[('splats',.2,.5),('splats',1.89,.5),('splats',3.79,.5),('splats',5.56,.5),('splats',7.46,.55),('splats',9.04,.16),('splats',10.27,.5),('splats',11.78,.5),('splats',13.36,.6)])),
 snow=dict(at=DULL,snap=.35,least=.2,tone=(-12,-5,-2,-1,0,-3,-6,-10,-15),
  roll=[('snow1',4.5,11.5,.3,.5),('snow2',1.6,6.9,.9,.3),('snow5',5.4,9.7,.4,.5),('snow5',2.1,5.4,.2,.7,.12),('snow6',.3,9.5,.1,.5),('snow7',.5,4.6,.5,.3),('../real/snow',.4,9.5,.3,.6)],bits=[('snow3',.2,9),('snow4',3,8.6)],spin=[('snow_spin',5.2,8.6),('snow_spin',9.2,11.8)]),
 ice=dict(snap=.4,tone=(-14,-9,-6,-4,-1,0,-2,-5,-9),
  bits=[('ice1',.1,2.3),('ice1',4.3,5.6),('ice1',6.9,11.9)],spin=[('ice_slide',3,8)]),
 grass=dict(snap=.35,tone=(-14,-11,-10,-9,-7,-4,-1,0,-2),
  roll=[('grass1',.3,2.9,.8,.5),('grass4',1.75,5,.5,.8),('grass4',7.2,9,.5,.6),('grass5',2.7,8.3,.7,.4),('grass6',4.7,7.9,.3,.5),('grass7',.4,9.6,.4,.4),('brush',4.3,7.9,.9,1)],
  bits=[('grass4',2,9.2),('../real/grass',1.5,9.6)]),
 duff=dict(at=DULL,snap=.4,tone=(-11,-5,-3,-2,-1,-1,-2,-5,-9),
  roll=[('duff1',4.4,10.9,.4,.5),('duff2',4.4,9.9,.8,.3),('duff4',2.2,8,.2,.6,.12),('../real/dirt',.3,9.6,.5,.7)],bits=[('duff3',2,9.4),('duff4',2.2,8)]),
 wood=dict(at=DULL,tone=(-4,0,0,-2,-4,-7,-12,-17,-23),
  roll=[('wood1',3.2,8.8,.3,.4),('wood2',1.4,7.4,.7,.7)],bits=[('planks',.7,3),('planks',5.4,8.2),('planks',10.3,12.6)],
  hits=dict(beam=[('beams',2.1,1.15),('beams',3.2,1.3),('beams',5.85,1.2),('beams',9.4,1.1),('beams',10.3,1.0)])),
 concrete=dict(at=DULL,snap=.1,tone=(-6,-1,0,-3,-4,-7,-13,-19,-26),roll=[('concrete',2,8,.6,.5)]),
 water=dict(snap=.15,tone=(-14,-9,-5,-3,0,-1,-3,-7,-12),
  roll=[('water1',3.4,10.6,.7,.7),('water2',.3,4.8,.2,.3),('../real/water',.2,3.8,.4,.4)],hits=dict(splash=[('splash1',5.5,1.6),('splash2',3.35,1.5),('splash2',7.98,1.5),('splash3',0,.8)])),
 # the truck itself, and what gets thrown up at it. Its roll is a plate dragging over rock. Stones knocking together and sticks breaking are in here too, since more than one kind of ground needs them and this one's always open
 truck=dict(tone=(-22,-13,-6,-2,0,-1,-3,-9,-16),
  roll=[('drag1',2.7,3.9,.6,.5),('drag1',6.45,7.6,.6,.8),('drag3',.3,4.6,.6,.3),('../real/scrape',.2,2.4,.6,.7)],
  hits=dict(ping=[('ping1',.87,.3),('ping1',2.38,.28),('ping1',3.83,.28),('ping1',5.12,.26),('ping1',6.05,.26),('ping1',7.23,.28),('ping1',8.31,.28),('ping1',9.51,.28),('ping1',10.64,.18),('ping1',11.79,.14),('ping1',12.64,.35),('ping1',13.43,.35),('ping1',14.26,.35),('ping2',1.8,.3),('ping2',4.56,.35),('ping2',7.42,.35),('ping2',10.31,.35)],
   spray=[('spray',.23,.8),('spray',3.26,.9),('spray',6.2,1),('spray',8.63,.65),('spray',10.69,1.1),('spray',13.04,.6)],
   clunk=[('clunks',1.13,.36),('clunks',1.68,.2),('clunks',2.24,.5),('clunks',2.85,.36),('clunks',7.37,.32),('clunks',7.89,.42),('clunks',8.45,.5),('clunks',11.51,.38),('clunks',11.96,.3),('clunks',12.3,.5)],
   stop=[('stops',.27,.18),('stops',3.49,.24),('stops',6.07,.2),('stops',8.44,.24),('stops',10.88,.24),('stops',13.09,.24)],
   thump=[('thumps',.97,.4),('thumps',2.47,.36),('thumps',4.77,.4),('thumps',10.14,.42),('thumps',13.3,.4)],
   squeak=[('springs',.8,.82),('springs',2.3,.34),('springs',3.08,.7),('springs',4.08,.66),('springs',5.12,.86),('springs',6.92,.42),('springs',8.9,.8),('springs',10.21,.2),('springs',10.57,.6)],
   chirp=[('bushings',8.4,.45),('bushings',8.86,.4),('bushings',10.17,.2)],
   groan=[('groans',2.6,.6),('groans',4.5,.34),('groans',6.1,1.05),('groans',7.35,.65)],
   rattle=[('rattles',1.08,.42),('rattles',1.41,.42),('rattles',2.56,.5),('rattles',3.17,.6),('rattles',7.83,.26),('rattles',8.42,.22),('rattles',9.36,.5),('rattles',10.18,.62),('rattles',12.04,.5),('rattles',12.54,.6),('rattles',13.22,.6)],
   knock=[('boulders',.97,1.3),('boulders',4.13,.24),('boulders',4.5,.4),('boulders',5.11,.4),('boulders',5.62,.4),('boulders',6.11,.5),('boulders',6.87,.3),('boulders',7.71,.35),('boulders',8.57,.4),('boulders',9.38,.42),('boulders',10.17,.5)],
   snap=[('sticks',.67,.26),('sticks',3.53,.16),('sticks',4.73,.55),('sticks',6.54,.18),('sticks',8.26,.22),('sticks',9.03,.45),('sticks',10.34,.5),('sticks',12.6,.36),('sticks',13.17,.12)],
   flick=[('twigs',.16,.2),('twigs',1.86,.14),('twigs',2.08,.1),('twigs',2.7,.14),('twigs',3.21,.14),('twigs',3.6,.15),('twigs',4.19,.13),('twigs',4.66,.12),('twigs',5.06,.14),('twigs',5.57,.13),('twigs',6.17,.12),('twigs',7.16,.12)],
   scratch=[('scratch',3.5,1.6),('scratch',6.4,1.35),('scratch',8.1,1.6)],
   tools=[('tools',1.18,.5),('tools',1.78,.6),('tools',5.11,.42),('tools',5.51,.6),('tools',6.11,.6),('tools',8.21,.5),('tools',8.72,.5),('tools',11.22,.5),('tools',11.77,.6),('toolbox',4.39,.4),('toolbox',7.49,.5),('toolbox',8.11,.55),('toolbox',9.15,.6),('toolbox',10.3,.36),('toolbox',10.68,.3)])))
LEVEL=-26.  # how loud every stretch is made, in LUFS. That leaves room on top for the cracks, and the cracks are the whole point. How loud each kind of ground is against the others is grit.js's business

# ---------- reading and cleaning
PROMPTS=json.load(open(SRC+'prompts.json'))
def env(x,win):n=int(win*SR);x=x[:len(x)//n*n].reshape(-1,n);return np.sqrt((x**2).mean(1)+1e-14)
def dehum(x,top=900,win=8192,hop=1024):
    """A motor is a line that holds still in pitch, and tires aren't. Whatever stands over its neighbors in pitch and lasts gets pulled down to them"""
    f=np.fft.rfftfreq(win,1/SR);k=int(np.searchsorted(f,top));fade=np.clip((top-f[:k])/(top*.25),0,1)[:,None];_,_,S=signal.stft(x,SR,nperseg=win,noverlap=win-hop);S=S.copy();A=np.abs(S[:k]);H=ndimage.median_filter(A,size=(1,15));P=ndimage.median_filter(A,size=(17,1))
    S[:k]*=1-fade*(1-np.minimum(1,2*P**2/(H**2+P**2+1e-20)));return signal.istft(S,SR,nperseg=win,noverlap=win-hop)[1][:len(x)]
def flat(x,secs=.5,most=18):
    """Even out slow swells, and leave every crack and pop alone"""
    h=480;k=len(x)//h;e=ndimage.gaussian_filter1d((x[:k*h]**2).reshape(k,h).mean(1),secs*SR/h/2.5,mode='nearest');r=np.sqrt(e+1e-14);ref=np.percentile(r,70);return x*np.interp(np.arange(len(x)),np.arange(k)*h+h/2,ref/np.maximum(r,ref*10**(-most/20)))
def kweigh(x):return signal.lfilter((1,-2,1),(1,-1.99004745483398,.99007225036621),signal.lfilter((1.53512485958697,-2.69169618940638,1.19839281085285),(1,-1.69065929318241,.73248077421585),x))
def lufs(x):return -.691+10*np.log10((kweigh(x)**2).mean()+1e-14)
def loudest(x,win=.05):return -.691+20*np.log10(env(np.pad(kweigh(x),(0,int(win*SR))),win).max())
HELD={}
def take(name,clean=True):
    """One recording as a single channel. in/grit/ only has the part that gets used, and `from` says where that part started, so every time in the table above is a time in the whole take"""
    if (name,clean) in HELD:return HELD[name,clean]
    r=subprocess.run(['ffmpeg','-v','error','-i',SRC+name+'.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout;x=np.frombuffer(r,np.float32).reshape(-1,2).T.astype(np.float64);m=x.mean(0)
    # two microphones that don't agree cancel out when they're added up. Then it's better to have just the one
    if (m**2).mean()<.42*(x**2).mean():m=x[int((x[1]**2).sum()>(x[0]**2).sum())]
    if clean:m=dehum(m)
    HELD[name,clean]=np.concatenate([np.zeros(int(round(PROMPTS.get(name,{}).get('from',0)*SR))),m]);return HELD[name,clean]
def tone(x,want,how=.8,most=12):
    """Pull a take's tone most of the way to the one its ground should have, so nobody hears where one recording takes over from the next"""
    f,P=signal.welch(x,SR,nperseg=4096);lv=np.array([10*np.log10(P[(f>=a)&(f<b)].sum()+1e-14) for a,b in zip(EDGE,EDGE[1:])]);d=np.array(want,float)-lv;d-=np.average(d,weights=(0,.3,1,1,1,1,1,.6,.2));d=np.clip(d*how,-most,most);mid=np.sqrt(np.array(EDGE[:-1])*np.array(EDGE[1:]))
    F=np.linspace(0,SR/2,1025);g=10**(np.interp(np.log(np.maximum(F,8)),np.log(mid),d)/20)*np.clip(F/28,0,1)**2;return signal.fftconvolve(x,signal.firwin2(2047,F,g,fs=SR),'same')
def busy(x):
    """How much the sound comes and goes 5 to 25 times a second. A steady hiss is near .1, and stones going one at a time are over .4"""
    e=env(signal.sosfiltfilt(signal.butter(3,(800,7000),'bp',fs=SR,output='sos'),x),.005);f,P=signal.welch(e/e.mean()-1,200,nperseg=min(len(e),512));return np.sqrt(P[(f>=5)&(f<25)].sum()*(f[1]-f[0]))
def stand(x,how,a,b,most=7):
    e=lambda w:np.sqrt(ndimage.uniform_filter1d(x**2,int(w*SR),mode='nearest')+1e-12);g=np.clip(20*np.log10(e(a)/e(b))*how,-most*.6,most);return x*10**(ndimage.gaussian_filter1d(g,.0004*SR)/20)
def snap(x,how,least=.3):
    """Stand every crack up a little taller against what's right next to it. Two tires playing at once fill in the quiet between cracks, and this puts it back.
    Looking further out than 15 thousandths of a second swells whole crunches, five or ten a second. A take that's all one hiss needs some of that or it turns into rain, and one that isn't doesn't, or it turns into a horse walking on gravel"""
    if how>.3:
        for w in(0,.1,.2,.3,.4,.5,.6):
            y=stand(x,w,.003,.14) if w else x
            if busy(y)>=least:break
        x=y
    return stand(x,how,.002,.03)
def hold(x,top=.94):
    """Turn down just the peaks that go over"""
    a=np.abs(x)
    if a.max()<=top:return x
    n=int(.004*SR);g=ndimage.minimum_filter1d(np.minimum(1,top/np.maximum(a,1e-9)),2*n+1);k=np.hanning(n);return x*np.convolve(np.pad(g,(n,n),mode='edge'),k/k.sum(),'same')[n:-n]
def ends(x,a=.004,b=.004):x=x.copy();i=int(a*SR);j=int(b*SR);x[:i]*=np.linspace(0,1,i);x[-j:]*=np.cos(np.linspace(0,np.pi/2,j))**2;return x

# ---------- finding every separate crack, knock and squelch
def cuts(m,up=8,down=20,least=.03,most=.6,pre=.005,gap=.05):
    """start, length, and how loud it gets"""
    h=.002;e=20*np.log10(env(signal.sosfiltfilt(signal.butter(2,90,'hp',fs=SR,output='sos'),m),h));s=ndimage.gaussian_filter1d(e,1.);floor=ndimage.percentile_filter(s,20,size=int(1/h),mode='nearest');n=len(s);out=[];last=-1
    for p in signal.find_peaks(s,prominence=up*.75,distance=int(.02/h))[0]:
        if s[p]<floor[p]+up or p<=last:continue
        a=p
        while a>0 and p-a<int(.03/h) and s[a-1]<s[a]+.3 and s[a]>floor[p]+1.5:a-=1
        b=p;top=s[p]
        while b<n-1:
            b+=1
            if s[b]>top and b-p<int(.04/h):top=s[b]
            if s[b]<max(floor[p]+3,top-down) or (b-a)*h>most:break
            if b-p>int(gap/h) and b+3<n and s[b:b+4].max()>s[max(p,b-int(.02/h)):b].min()+8 and s[b:b+4].max()>top-14:break   # the next one, landing on its tail
        L=(b-a)*h
        if L>=least:out.append((max(0,a*h-pre),L+pre+.01));last=b
    return out

# ---------- packing
def bank(name):
    q=BANKS[name];tick=np.zeros(int(.16*SR));i=int(.03*SR);tick[i-6:i+7]=np.hanning(13)*.8;parts=[tick];at=len(tick);O={}
    k=UNIT/SR;hz,kbps=q.get('at',BRIGHT);put=lambda v:int(round(v*k))
    def lay(x,quiet=.02):
        nonlocal at
        z=np.concatenate([x,np.zeros(int(quiet*SR))]);parts.append(z);a=at;at+=len(z);return a
    def picked(x,a,least_db=None):
        """every separate piece of a stretch that's been laid down at a: where, how long, how much more there is after it, and how loud it is in tenths of a dB against the rest"""
        out=[]
        for s,l in cuts(x):
            i=int(s*SR);j=min(len(x),i+int(l*SR));out+=[put(a+i),put(j-i),put(max(0,min(int(.32*SR),len(x)-j-int(.01*SR)))),int(round(10*(loudest(x[i:j],.02)-LEVEL)))]
        return out
    bits=[]
    for kind in('roll','spin'):
        for r in q.get(kind,[]):
            n,a,b=r[:3];x=snap(tone(flat(take(n)[int(a*SR):int(b*SR)],*r[5:]),q.get('slip',q['tone']) if kind=='spin' else q['tone']),q.get('snap',.3),q.get('least',.3));x=ends(hold(x*10**((LEVEL-lufs(x))/20)));s=lay(x);O.setdefault(kind,[]).append([put(s+.006*SR),put(len(x)-.012*SR),*r[3:5]])
            if kind=='roll' and r[3]<.35:bits+=picked(x,s)
    for n,a,b in q.get('bits',[]):
        x=flat(take(n)[int(a*SR):int(b*SR)],.35,14);x=snap(tone(x,q['tone'],.7),q.get('snap',.3),q.get('least',.3));c=cuts(x);assert c,f'nothing to pick out of {n} between {a} and {b}';lv=np.median([loudest(x[int(s*SR):int((s+l)*SR)],.02) for s,l in c]);x=ends(hold(x*10**((LEVEL+7-lv)/20)));bits+=picked(x,lay(x))
    if bits:O['bits']=bits
    for g,l in q.get('hits',{}).items():
        for n,a,d in l:
            x=take(n,False);i=int(max(0,a-.004)*SR);x=signal.sosfiltfilt(signal.butter(2,45,'hp',fs=SR,output='sos'),x[max(0,i-SR//10):i+int((d+.1)*SR)])[min(i,SR//10):][:int(d*SR)];x=ends(x,.0015,min(.35*d,.16));x=hold(x*10**((-13-loudest(x))/20));s=lay(x);O.setdefault('hits',{}).setdefault(g,[]).append([put(s),put(len(x))])
    z=np.concatenate(parts+[np.zeros(int(.1*SR))]).astype('<f4');p=f'{OUT}/grit-{name}.mp4'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar',str(hz),'-c:a','aac','-b:a',f'{kbps}k','-movflags','+faststart','-map_metadata','-1','-fflags','+bitexact','-flags:a','+bitexact',p],input=z.tobytes(),check=True)
    if hz!=UNIT:O['hz']=hz
    return name,O,len(z)/SR,os.path.getsize(p)
if __name__=='__main__':
    want=sys.argv[1:] or list(BANKS);path=OUT+'/grit.json';I=json.load(open(path)) if os.path.exists(path) else {}
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        T=S=0
        for n,O,secs,size in ex.map(bank,want):
            I[n]=O;T+=secs;S+=size;print(f"{n:9}{secs:6.1f} s {size/1e3:6.0f} KB  {secs*O.get('hz',UNIT)*2/1e6:4.1f} MB open   {len(O.get('roll',[]))} rolls, {len(O.get('spin',[]))} spins, {len(O.get('bits',[]))//4} bits, {sum(map(len,O.get('hits',{}).values()))} hits")
    json.dump({k:I[k] for k in BANKS if k in I},open(path,'w'),separators=(',',':'));print(f'{T:.0f} s, {S/1e3:.0f} KB, and {os.path.getsize(path)/1e3:.0f} KB to say where it all is')
