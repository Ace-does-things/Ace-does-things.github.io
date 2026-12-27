"""The sounds under the opening film, laid to picture from the game's own library: python3 dev/sound/northline_fx.py  -> /tmp/northline-fx.npy
Kept apart from the music, so a new take of the theme can go in without touching these. The paper, the pencil and the ice cracking are ElevenLabs takes, in in/film.
Every engine is the one that rig really has, out of dev/engines."""
import json,subprocess
from band import *
OUT=HERE+'/../../sound/';LIB=json.load(open(OUT+'library.json'));LEN=72.0;_c={}
def lib(f,k):
    if f not in _c:
        r=subprocess.run(['ffmpeg','-v','error','-i',OUT+f+'.mp4','-f','f32le','-ar',str(SR),'-ac','2','-'],capture_output=True,check=True).stdout;_c[f]=np.frombuffer(r,'<f4').reshape(-1,2).T.copy()
    a,d=LIB[f]['at'][k][:2];return _c[f][:,int(a*SR):int((a+d)*SR)].copy()
def loop(x,secs,xf=.25):
    n=int(secs*SR);k=int(xf*SR);o=np.zeros((2,n+x.shape[1]),np.float32);i=0;w=np.ones(x.shape[1],np.float32);w[:k]=np.sin(np.linspace(0,np.pi/2,k));w[-k:]=np.cos(np.linspace(0,np.pi/2,k))
    while i<n:o[:,i:i+x.shape[1]]+=x*w;i+=x.shape[1]-k
    return o[:,:n]
def rate(x,r):
    """r: how fast to play it, one number or a whole curve"""
    n=x.shape[1]
    if np.isscalar(r):t=np.arange(int(n/r))*r
    else:t=np.cumsum(r);t=t[t<n-1]
    return np.stack([np.interp(t,np.arange(n),c) for c in x]).astype(np.float32)
B=np.zeros((2,int(LEN*SR)),np.float32)
def put(x,at,g=1.,env=None,p=0,cut=None,low=None):
    if x.ndim==1:x=np.stack([x,x])
    n=x.shape[1]
    if env:e=np.interp(np.arange(n)/SR,[a for a,_ in env],[b for _,b in env]).astype(np.float32);x=x*e
    if cut:x=lp(x,cut)
    if low:x=hp(x,low)
    x=np.stack([x[0]*min(1,1-p),x[1]*min(1,1+p)]);i=int(at*SR);m=min(n,B.shape[1]-i)
    if m>0:B[:,i:i+m]+=x[:,:m]*g
def bed(f,k,a,b,g,fade=.05,out=None,**kw):d=b-a;put(loop(lib(f,k),d),a,g,env=[(0,0),(fade,1),(d-(out or fade),1),(d,0)],**kw)
def decode(f,ch=2):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ar',str(SR),'-ac',str(ch),'-'],capture_output=True,check=True).stdout,'<f4').reshape(-1,ch).T.copy()
def take(f):return decode(HERE+'/in/film/'+f+'.mp3')
def bell(x,f,g,q=.8):
    from scipy.signal import lfilter
    a=10**(g/40);w=2*np.pi*f/SR;k=np.sin(w)/2/q;return lfilter([1+k*a,-2*np.cos(w),1-k*a],[1+k/a,-2*np.cos(w),1-k/a],x,axis=1).astype(np.float32)
def mill(kind,a,b,g,revs,load=.8,**kw):
    """An engine, read by where its crank is, the way mill.js plays them. revs and load: one number, or [(seconds in, value), ...]"""
    L=LIB['eng-'+kind];R=np.array(L['steps'],float);d=b-a;n=int(d*SR);t=np.arange(n)/SR;c=lambda v:np.full(n,float(v)) if np.isscalar(v) else np.interp(t,[q for q,_ in v],[q for _,q in v])
    if kind not in _c:
        x=decode(OUT+'eng-'+kind+'.mp4',1)[0];_c[kind]=(x,int(np.argmax(np.abs(x[:int(.12*SR)])))/SR-.03)   # there's a tick at .03 s to find zero by
    x,zero=_c[kind];rpm=c(revs);rpm=rpm*(1+.006*np.interp(t,np.arange(0,d+1,.09),rng.normal(0,1,len(np.arange(0,d+1,.09)))));ld=c(load);i=np.clip(np.searchsorted(R,rpm,side='right')-1,0,len(R)-2);k=np.clip(np.log(rpm/R[i])/np.log(R[i+1]/R[i]),0,1)
    h=np.where(ld<.36,ld/.36,1+(ld-.36)/.64);j=(h>=1).astype(int);m=np.clip(h-j,0,1);w=[(1-k)*(1-m),(1-k)*m,k*(1-m),k*m];sq=1/np.sqrt(.86+.14*sum(q*q for q in w));W=np.zeros((len(L['at']),n))
    for q,o in zip(w,[i*3+j,i*3+j+1,i*3+3+j,i*3+4+j]):np.add.at(W,(o,np.arange(n)),q*sq)
    p=np.cumsum(rpm/120/SR)+rng.random()*40;y=np.zeros(n)
    for q,(st,ln,N,gn) in enumerate(L['at']):
        if W[q].max()<1e-5:continue
        u=(st+zero)*SR+(p%N)*(ln/N)*SR;v=u.astype(int);f=u-v;y+=(x[v]*(1-f)+x[v+1]*f)*gn*lp(W[q].astype(np.float32),40)
    put(y.astype(np.float32),a,g,env=[(0,0),(.04,1),(d-.05,1),(d,0)],**kw)
def ice(f,at,peak,g,f0=1900,f1=70,p=0):
    """a crack off the lake. The take is the crack itself, set in a lot of open air, with the falling ring real ice makes a long way down underneath"""
    x=take(f);q=int(peak*SR);x=hp(x,60);put(wet(np.pad(x,((0,0),(0,SR))),room(3.6,pre=.06,seedn=9,size=.14)),at-peak,g*1.5,p=p)
    n=int(2.2*SR);t=np.arange(n)/SR;f_=f1+(f0-f1)*(1+t/.012)**-1.25;y=np.sin(2*np.pi*np.cumsum(f_)/SR)*np.exp(-t/.5)*np.minimum(1,t/.001);y=np.stack([y,np.roll(y,190)*.8]);put(wet(y.astype(np.float32),room(3.4,pre=.05,seedn=9,size=.12)),at,g*.30,p=p)
if __name__=='__main__':
    seed(5)
    # 1. a quiet room, a map, a pencil
    bed('air','cab',0,6.1,.10,1.2,cut=900);x=take('paper')[:,int(1.85*SR):int(3.05*SR)];x=hp(x,160);put(x,.05,db(-10-20*np.log10(np.abs(x).max())),env=[(0,0),(.05,1),(.85,1),(1.2,0)])
    # the tip touches down .38 s into the take. After that it's as loud as the line is fast
    x=bell(bell(hp(take('pencil'),140),2300,6),11000,-7,.5)[:,:int(5.35*SR)];n=x.shape[1];t=np.arange(n)/SR+.50;w=np.clip((t-.9)/(5.75-.9),0,1);w=w*w*(3-2*w);w=np.where(w<.5,2*w*w,1-(2-2*w)**2/2);v=np.gradient(w,1/SR);v=v/v.max();e=np.where(t<.95,1,.35+.65*np.clip(v,0,1)**.6)*np.clip((5.86-t)/.10,0,1);x=x*e.astype(np.float32);put(x*db(-31-20*np.log10(np.sqrt(np.mean(x[:,int(.5*SR):int(4.8*SR)]**2)))),.50,1.,p=.06)
    # 2. the air
    bed('air','wind',5.9,12,.30,.4,.1);bed('forest','forest',6,18,.22,1.2,.2);mill('ford300',6.2,12,.07,[(0,1500),(2.6,1900),(2.8,1420),(5.8,1750)],[(0,.6),(2.55,.7),(2.62,.05),(2.85,.6)],cut=1600)
    # 3, 4. on the road
    mill('ford300',12,15,.26,[(0,1350),(1.6,1650),(1.95,1500),(3,1900)],[(0,.55),(1.6,.7),(1.9,.95),(3,.9)]);bed('ground','dirt',12,15,.22);bed('ground','grass',12,15,.12);put(lib('hits','splash'),13.75,.55);put(lib('hits','splash'),14.0,.34,p=.4)
    mill('ford300',15,18,.28,[(0,1950),(1.35,2500),(1.55,1780),(3,2300)],[(0,.9),(1.3,.95),(1.36,.05),(1.56,.05),(1.68,.95),(3,.95)]);bed('ground','gravel',15,18,.34)
    # 5. the hill
    mill('ford300',18,22.5,.20,[(0,1850),(1.35,1980),(1.95,860),(2.6,680),(4.5,650)],[(0,.6),(1.32,.6),(1.40,0),(4.5,0)]);bed('ground','gravel',18,19.6,.28,.05,.2);bed('ground','scrape',19.35,20.1,.10,.03,.4);put(lib('work','slide'),18.55,.95);put(lib('work','treefall'),18.7,.55,p=-.4);put(lib('work','treefall'),19.5,.42,p=.2);put(lib('work','rockroll'),20.0,.5,p=-.2);put(lib('hits','creak1'),20.3,.3)
    # 6. the bridge
    bed('rain','rain',22.4,27.05,.42,.05,.1);bed('work','river',22.5,27,.34);mill('ford300',22.5,27,.22,[(0,1650),(1.4,1750),(2.9,2050),(4.5,2350)],[(0,.55),(1.6,.6),(2.7,1),(4.5,1)],p=.1);bed('hits','creak3',23.2,23.7,.0);put(lib('work','groan'),23.7,.55);put(lib('work','timbers'),25.42,1.0);put(lib('hits','splash'),25.9,.8);put(lib('hits','splash'),26.08,.6,p=-.3);put(lib('rain','thunder1'),25.24,.6)
    # 7. the tower
    bed('air','wind',27,30.05,.5);mill('ford300',27,30,.30,[(0,1150),(1.4,1350),(1.7,1280),(3,1700)],[(0,.95),(3,1)]);bed('ground','rock',27,30,.2);put(lib('rain','thunder2'),28.5,.95)
    # 8. fire
    bed('blaze','blaze',29.9,36.05,.62,.1,.1);mill('vort81',30,36,.27,[(0,2250),(2.5,3300),(2.72,2300),(6,3350)],[(0,1),(2.48,1),(2.55,.35),(2.8,1),(6,1)]);bed('ground','gravel',30,36,.24);put(lib('work','treefall'),33.2,.30,p=.5)
    # 10 to 13
    mill('ford302',36,39,.36,[(0,900),(.7,1000),(1.15,1750),(1.7,1050),(2.2,1250),(3,1900)],[(0,.3),(.7,.45),(.95,1),(1.4,.25),(2.1,.5),(2.5,.95),(3,.9)]);bed('ground','rock',36,39,.30);put(lib('hits','clunk1'),37.1,.5);put(lib('hits','creak2'),37.9,.35)
    bed('air','wind',39,42,.34);bed('desert','desert',39,42,.2);bed('machine','motor',39,42,.14);mill('c4bt',39,42,.05,1500,.45,cut=1800);bed('ground','sand',39,42,.24)
    bed('air','wind',42,45,.62);mill('c4bt',42,45,.30,[(0,1500),(3,2150)],.9);bed('ground','snow',42,45,.30);bed('machine','belt',42,45,.16)
    bed('ground','water',45,48,.28,.15);bed('evening','evening',45,48,.22,.3);mill('v2403',45,48,.15,[(0,2050),(3,2200)],.55,cut=2600)
    # the quick ones, one hit to a cut
    q=.375
    put(lib('hits','lever'),48.02,.6);bed('rain','rain',48,48+q,.3,.02);mill('ford302',48,48+q,.3,770,0);mill('om617',48+q,48+2*q,.42,[(0,1300),(q,2000)],1);bed('ground','spin_rock',48+q,48+2*q,.3,.02);put(lib('hits','clunk2'),48+q,.5)
    put(lib('hits','splash')[:,:int(.42*SR)],48+2*q,.8);mill('v2403',48+2*q,48+3*q,.38,[(0,2350),(q,2700)],1);bed('ground','sand',48+3*q,48+4*q,.5,.02);bed('machine','motor',48+3*q,48+4*q,.3,.02);put(lib('hits','thud1'),48+3*q,.6)
    bed('machine','belt',48+4*q,48+5*q,.4,.02);bed('air','wind',48+4*q,48+5*q,.6,.02);mill('c4bt',48+4*q,48+5*q,.36,[(0,1900),(q,2150)],1);bed('blaze','blaze',48+5*q,50.66,.75,.02);mill('vort81',48+5*q,48+6*q,.36,[(0,3000),(q,3300)],1,cut=1500);put(lib('work','treefall')[:,int(1.72*SR):],48+6*q-.1,.8,env=[(0,0),(.05,1),(.42,1),(.46,0)]);put(lib('hits','tree'),50.62,.9);put(lib('hits','bang3'),50.62,.7)
    # 14. the ice
    bed('high','high',51,57.05,.34,.6,.15);bed('air','wind',51,57.05,.20,.8,.1,cut=1400);bed('machine','reactor',51,57,.13,.4,.5,cut=1600);bed('ground','snow',51,57,.10,.3);ice('ice-1',52.9,.62,.30,p=-.4);ice('ice-2',55.2,.17,.20,1400,55,p=.5)
    # 16. the top. It pulls in, shuts off, and then there's nothing but morning
    bed('evening','evening',57,72,.20,.8,3.,low=500);bed('air','wind',57,72,.20,1.,3.);mill('ford300',57,62.45,.22,[(0,1700),(2.6,1350),(3.9,950),(4.5,690),(5.05,660),(5.4,200)],[(0,.6),(2.4,.35),(3.4,.1),(4.2,0),(5.4,0)]);bed('ground','gravel',57,61.4,.26,.2,.8);put(lib('hits','ratchet'),61.7,.5);put(lib('hits','clunk1'),62.4,.35)
    x=hp(B,30)
    # how loud each three seconds should sit, so a map on a desk and a hillside can live in the same film
    want=[-27.5,-26.5,-29,-28,-25,-25,-17.5,-20,-20,-21,-20,-21,-25,-26,-23,-28,-20.5,-28,-30,-29,-31,-35,-35,-36];have=[max(-50,lufs(x[:,int(a*3*SR):int((a*3+3)*SR)])) for a in range(24)];g=np.array(want)-np.array(have);c=np.repeat(np.arange(24)*3.,2)+np.tile([.25,2.75],24);x=(x*db(np.interp(np.arange(x.shape[1])/SR,c,np.repeat(g,2)))).astype(np.float32)
    x=np.ascontiguousarray(x,np.float32);L=x[0].copy();R=x[1].copy();V.limit(fp(L),fp(R),len(L),.7);x=np.stack([L,R]);np.save('/tmp/northline-fx.npy',x)
    print('sounds',round(x.shape[1]/SR,1),'s',round(lufs(x),1),'LUFS, every 3 s:',' '.join('%.0f'%lufs(x[:,int(a*SR):int((a+3)*SR)]) for a in np.arange(0,70,3)))
