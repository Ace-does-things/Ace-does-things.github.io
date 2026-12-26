"""The sound library, everything that isn't music: python3 dev/sound/sounds.py  -> sound/*.mp4 and sound/library.json
Engines and buttons are made from scratch here. Nearly everything else has a better one in in/real/ (see real.py), and the one from scratch only says how loud it should be.
Loops are drawn so the end runs into the beginning. Each file holds many sounds in a row (a sprite), so the game opens a handful of files instead of a hundred."""
import sys,os,json
from band import *
from real import have,real
OUT=os.path.join(HERE,'..','..','sound');os.makedirs(OUT,exist_ok=True)
t_=lambda s:np.arange(int(s*SR))/SR
def env(n,a,dec,hold=0):
    t=np.arange(n)/SR;return np.minimum(1,t/max(a,1e-5))*np.where(t<a+hold,1,np.exp(-(np.maximum(0,t-a-hold))/dec))
def loop(fn,secs,over=.6):
    """Make something longer than asked, then melt the extra tail over the front, so it goes round without a seam."""
    n=int(round(secs*SR));k=int(round(over*SR));x=fn(secs+over+.002);x=np.atleast_2d(x);u=np.linspace(0,1,k);y=x[:,:n].copy();y[:,:k]=x[:,:k]*np.sqrt(u)+x[:,n:n+k]*np.sqrt(1-u);return y
def slow(n,rate,sd=None):
    """A lazy wandering line between -1 and 1."""
    m=max(4,int(n/SR*rate)+4);p=rng.uniform(-1,1,m);x=np.linspace(0,m-3.001,n);i=x.astype(int);f=x-i;f=f*f*(3-2*f);return p[i]*(1-f)+p[i+1]*f
def grains(secs,per,fn,spread=.5,stereo=False):
    """Lots of little events scattered in time: gravel, rain, crackle."""
    n=int(secs*SR);o=np.zeros((2,n+SR),np.float32);k=rng.poisson(per*secs)
    for at in rng.uniform(0,secs,k):
        g=fn();p=rng.uniform(-spread,spread);i=int(at*SR);s=pan(g,p);m=min(s.shape[1],o.shape[1]-i);o[:,i:i+m]+=s[:,:m]
    return o[:,:n]
def click(f,q,dec,amp):
    n=int(dec*8*SR)+32;return wash(np.full(n,f),amp*env(n,.0004,dec),q)
def norm(x,to=-20,peakdb=-1.5):
    """Set how loud it is, without letting it clip."""
    x=np.asarray(x,np.float32);r=np.sqrt((x**2).mean())+1e-9;x=x*(db(to)/r);p=np.abs(x).max();return x*min(1,db(peakdb)/p)
def hit(x,peakdb=-3):x=np.asarray(x,np.float32);return x*(db(peakdb)/np.abs(x).max())
def tidy(x,out=.03,inn=.0008):
    x=np.atleast_2d(x).astype(np.float32).copy();a=int(inn*SR);b=int(out*SR);x[:,:a]*=np.linspace(0,1,a);x[:,-b:]*=np.linspace(1,0,b)**1.5;return x

# ====================================================================== engines
"""An engine is a row of firecrackers in a pipe. Each cylinder fires when the crank says so, no two quite alike; the bang goes down a header,
a collector and a muffler, and the block, valves and intake add their own noise. Rendered at a few speeds, light and loaded, a whole number of turns each, so every one loops."""
def pipe(x,f0,g,damp,taps=1):
    """An open pipe: the sound comes back upside down, duller each time."""
    N=int(SR/f0/2);y=np.asarray(x,np.float64).copy();L=np.zeros(N);w=0;lp_=0.0;out=np.empty(len(y))
    for i in range(len(y)):
        r=L[w];lp_+=(r-lp_)*damp;v=y[i]-g*lp_;L[w]=v;w+=1
        if w>=N:w=0
        out[i]=v+lp_*.6
    return out
SRC=r'''
#include <math.h>
#include <stdlib.h>
void pipe_(const double*x,double*o,int n,int N,double g,double damp){double*L=calloc(N,sizeof(double)),lp=0;int w=0;for(int i=0;i<n;i++){double r=L[w];lp+=(r-lp)*damp;double v=x[i]-g*lp;L[w]=v;if(++w>=N)w=0;o[i]=v+lp*.6;}free(L);}
'''
open('/tmp/pipe.c','w').write(SRC);subprocess.run(['gcc','-O3','-shared','-fPIC','-o','/tmp/pipe.so','/tmp/pipe.c','-lm'],check=True);PL=C.CDLL('/tmp/pipe.so');PL.pipe_.argtypes=[D,D,i_,i_,d,d];PL.pipe_.restype=None
def pipe(x,f0,g,damp):x=np.ascontiguousarray(x,np.float64);o=np.empty_like(x);PL.pipe_(x.ctypes.data_as(D),o.ctypes.data_as(D),len(x),max(2,int(SR/f0/2)),g,damp);return o
# cyl, firing order offsets in crank degrees out of 720, how rough each cylinder is, header/collector/muffler pitch, how bright, diesel knock, valve clatter, intake
KINDS=dict(
  v8=dict(n=8,off=[0,90,180,270,360,450,540,630],amp=[1,.68,.92,.60,1.03,.70,.86,.64],bank=[0,1,1,0,0,1,0,1],pipes=(62,118,205),br=1500,knock=0,tick=.10,intake=.30,idle=750,red=5500),
  six=dict(n=6,off=[0,120,240,360,480,600],amp=[1,.94,.98,.93,1.02,.95],bank=[0]*6,pipes=(74,150,262),br=1700,knock=0,tick=.12,intake=.26,idle=750,red=5400),
  four=dict(n=4,off=[0,180,360,540],amp=[1,.93,1.02,.95],bank=[0]*4,pipes=(86,172,300),br=1900,knock=0,tick=.15,intake=.24,idle=800,red=5400),
  five_d=dict(n=5,off=[0,144,288,432,576],amp=[1,.92,1.05,.95,.98],bank=[0]*5,pipes=(70,140,236),br=1300,knock=.75,tick=.22,intake=.14,idle=750,red=4800),
  four_d=dict(n=4,off=[0,180,360,540],amp=[1,.9,1.06,.94],bank=[0]*4,pipes=(66,128,222),br=1200,knock=.95,tick=.26,intake=.12,idle=800,red=3000),
  three_d=dict(n=3,off=[0,240,480],amp=[1,.93,1.05],bank=[0]*3,pipes=(80,164,280),br=1350,knock=.85,tick=.26,intake=.12,idle=850,red=3600),
  six_d=dict(n=6,off=[0,120,240,360,480,600],amp=[1,.93,1.04,.95,1.02,.94],bank=[0]*6,pipes=(52,104,186),br=1050,knock=1.05,tick=.24,intake=.12,idle=800,red=2900))
def engine(kind,rpm,load,secs=1.25,sd=0):
    K=KINDS[kind];seed(1000+sd+int(rpm)+int(load*10));cyc=120/rpm;m=max(2,int(round(secs/cyc)));L=int(round(m*cyc*SR));warm=int(np.ceil(.55/(L/SR)));turns=warm+1;n=L*turns;x=np.zeros((2,n+SR//2));kn=np.zeros(n+SR//2);tk=np.zeros(n+SR//2)
    # one loop's worth of small differences from bang to bang, the same every time round so the loop closes
    jit=rng.normal(0,.010 if load<.5 else .006,(m,K['n']));lev=1+rng.normal(0,.10 if load<.5 else .06,(m,K['n']));wid=.00125*(1500/rpm)**.30*(1.35 if load<.5 else 1)
    pn=int(wid*9*SR);pt=np.arange(pn)/SR;shape=(pt/wid)*np.exp(1-pt/wid)-.36*np.exp(-((pt-wid*3.6)/(wid*1.7))**2)
    for tr in range(turns):
        for c in range(m):
            for q in range(K['n']):
                at=(tr*L)+((c+(K['off'][q]/720)+jit[c,q]*.05)/m)*L;i=int(at)+600;a=K['amp'][q]*lev[c,q]*(.42+.75*load)
                b=K['bank'][q];x[b,i:i+pn]+=shape*a
                kn[i]+=a*(.8+.4*rng.random()*0+.2*((c*7+q*3)%5)/5);tk[i+int(.22*cyc*SR/K['n'])]+=.5;tk[i+int(.61*cyc*SR/K['n'])]+=.42
    f1,f2,f3=K['pipes'];y=0
    for b in range(2 if any(K['bank']) else 1):
        z=x[b];z=pipe(z,f1*(1.0+.03*b),.56,.42);z=z*.6+.5*pipe(z,f2*(1-.025*b),.50,.5)+.32*pipe(x[b],f3,.45,.6);y=y+z
    y=lp(y.astype(np.float32),K['br']*(.55+.45*load)*(.75+.5*rpm/K['red']));y=lp(y,K['br']*2.4);sat=1.2+1.6*load;y=y/np.abs(y).max();y=tape(y,sat)
    nn=len(y);per=np.resize(lp(wash(np.full(L,760.),np.full(L,1.),.6),1900),nn);e=np.abs(lp(np.abs(y).astype(np.float32),180));y=y+per*e*(.09+.15*load)*(750/rpm)**.4         # gas rushing out with every bang
    if K['knock']:
        k=np.convolve(kn,np.exp(-np.arange(int(.03*SR))/SR/.0035)*np.cumsum(np.ones(int(.03*SR)))**0)[:nn].astype(np.float32);nz=np.resize(wash(np.full(L,2100.),np.full(L,1.),.8),nn)*k;ring=modes(.12,[620,1080,1710,2480,3350],[1,.8,.6,.5,.3],[.028,.022,.016,.012,.01],burst=.0002,soft=9000,noise=0);r=np.convolve(kn,ring)[:nn].astype(np.float32);y=y+K['knock']*(.10*nz/np.abs(nz).max()+.17*r/np.abs(r).max())*(1.25-.35*load)*(900/max(900,rpm))**.45
    ring=modes(.05,[2900,4300,6100],[1,.7,.4],[.010,.008,.006],burst=.0001,soft=14000,noise=0);r=np.convolve(tk,ring)[:nn].astype(np.float32);y=y+K['tick']*.12*(750/rpm)**.6*r/np.abs(r).max()
    fr=rpm/120*K['n'];t=np.arange(nn)/SR;inn=np.resize(lp(wash(np.full(L,300.+rpm*.04),np.full(L,1.),1.3),1500),nn)*(1+.8*np.sin(2*np.pi*np.round(fr*L/SR)/(L/SR)*t));y=y+K['intake']*.16*load*inn/np.abs(inn).max()
    z=y[warm*L:(warm+1)*L];z=hp(np.concatenate([z,z,z]).astype(np.float32),40);z=shelf(z,95,-5,False);z=peak(z,330,3.5,.8);return norm(z[L:2*L],-17 if load>.5 else -20)[None]
def turbo():
    def f(s):
        n=int(s*SR);t=np.arange(n)/SR;x=np.sin(2*np.pi*2600*t+1.5*slow(n,3))+.35*np.sin(2*np.pi*5200*t+3*slow(n,2))+wash(np.full(n,2600.),np.full(n,.5),14)+wash(np.full(n,6000.),np.full(n,.10),.8);return x
    return norm(loop(f,2.0),-22)
def motor(base=220,buzz=.25):
    """An electric drive: a stack of pole harmonics with a little inverter fizz."""
    def f(s):
        n=int(s*SR);t=np.arange(n)/SR;x=0
        for h,a in((1,.55),(2,.35),(3,.10),(6,.42),(12,.18),(18,.05),(24,.05)):x=x+a*np.sin(2*np.pi*base*h*t+h)
        for h,a in((48,.02),(54,.018),(60,.012)):x=x+a*np.sin(2*np.pi*base*h*t*.5+h)
        return (x*(1+.06*slow(n,9))+wash(np.full(n,3200.),np.full(n,.05*buzz*4),.8)).astype(np.float32)
    n=2.0;return norm(loop(f,n,.5),-20)
def pump():
    def f(s):
        n=int(s*SR);t=np.arange(n)/SR;x=0
        for h in range(1,14):x=x+np.sin(2*np.pi*148*h*t+h*h)*(.9 if h%9==0 else .55/h**.7)
        return (x*(1+.10*np.sin(2*np.pi*24*t))+wash(np.full(n,1500.),np.full(n,.55),.7)).astype(np.float32)
    return norm(loop(f,2.0,.5),-20)
def reactor():
    def f(s):
        n=int(s*SR);t=np.arange(n)/SR;x=0
        for q,a in((46,1),(69,.6),(92,.5),(138.4,.25),(207.3,.12)):x=x+a*np.sin(2*np.pi*q*t+2*slow(n,.6))*(1+.25*slow(n,1.3))
        return (x+wash(260+90*slow(n,.8),np.full(n,.22),2)).astype(np.float32)
    return norm(loop(f,5.0,1),-22)
# ====================================================================== tires on the ground
def roll_rock():
    def f(s):
        a=grains(s,46,lambda:click(rng.uniform(700,2600),1.4,rng.uniform(.004,.014),rng.uniform(.2,1)),.6);b=grains(s,9,lambda:modes(.09,[rng.uniform(260,520),rng.uniform(700,1200)],[.35,.2],[.03,.02],burst=.002,soft=3000),.5);n=a.shape[1];return a+b+wash(np.full(n,420.),.10*(1+.5*slow(n,5)),.7)
    return norm(loop(f,3.2),-23)
def roll_dirt():
    def f(s):
        n=int(s*SR);a=grains(s,150,lambda:click(rng.uniform(500,1900),.9,rng.uniform(.002,.007),rng.uniform(.1,.7)),.7);return a+np.stack([wash(300+80*slow(n,4),.30*(1+.4*slow(n,6)),.6) for _ in range(2)])+np.stack([wash(np.full(n,2300.),.035*(1+.5*slow(n,8)),.6) for _ in range(2)])
    return norm(loop(f,3.2),-23)
def roll_gravel():
    def f(s):
        a=grains(s,520,lambda:click(rng.uniform(1500,6200),1.6,rng.uniform(.0012,.005),rng.uniform(.1,1)**2),.9);b=grains(s,60,lambda:modes(.05,[rng.uniform(1200,2600),rng.uniform(2800,5200)],[.5,.3],[.012,.008],burst=.0004,soft=9000),.8);n=a.shape[1];return a+b*.8+wash(np.full(n,380.),.10*(1+.4*slow(n,6)),.6)
    return norm(loop(f,3.2),-22)
def roll_sand():
    def f(s):n=int(s*SR);return np.stack([wash(2600+500*slow(n,3),.35*(1+.35*slow(n,5)),.45)+wash(np.full(n,220.),.22*(1+.5*slow(n,4)),.6) for _ in range(2)])
    return norm(loop(f,3.2),-25)
def roll_mud():
    def blop():
        n=int(rng.uniform(.05,.13)*SR);t=np.arange(n)/SR;f0=rng.uniform(130,330);f=f0*(1+1.4*t/t[-1]);x=np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.004,.028);return (x*rng.uniform(.3,1)+wash(900+1200*t/t[-1],.35*env(n,.006,.03),1.2)).astype(np.float32)
    def f(s):n=int(s*SR);return grains(s,26,blop,.7)+np.stack([wash(520+260*slow(n,5),.30*np.clip(.4+.8*slow(n,7),0,1.3),1.0) for _ in range(2)])
    return norm(loop(f,3.4),-22)
def roll_snow():
    def crunch():
        n=int(rng.uniform(.02,.05)*SR);k=np.zeros(n,np.float32)
        for _ in range(rng.integers(4,10)):i=rng.integers(0,n-60);k[i]+=rng.uniform(.3,1)
        return (np.convolve(k,click(rng.uniform(2200,4200),1.1,.0016,1))[:n+200]).astype(np.float32)
    def f(s):n=int(s*SR);return grains(s,60,crunch,.8)+np.stack([wash(np.full(n,700.),.10*(1+.5*slow(n,6)),.6)+wash(np.full(n,5200.),.05*(1+.5*slow(n,7)),.8) for _ in range(2)])
    return norm(loop(f,3.2),-23)
def roll_grass():
    def f(s):n=int(s*SR);return np.stack([wash(3400+900*slow(n,6),.16*np.clip(.6+.7*slow(n,9),.05,2),.6)+wash(np.full(n,260.),.24*(1+.4*slow(n,5)),.6) for _ in range(2)])+grains(s,30,lambda:click(rng.uniform(2500,6000),1.5,.004,rng.uniform(.05,.3)),.8)
    return norm(loop(f,3.2),-25)
def roll_water():
    def drop():
        n=int(rng.uniform(.03,.10)*SR);t=np.arange(n)/SR;f0=rng.uniform(420,1500);return (np.sin(2*np.pi*np.cumsum(f0*(1+rng.uniform(.3,1.4)*t/t[-1]))/SR)*env(n,.002,.016)*rng.uniform(.1,.6)).astype(np.float32)
    def f(s):n=int(s*SR);return np.stack([wash(1200+700*slow(n,3),.42*np.clip(.55+.7*slow(n,4),.05,2),.5)+wash(np.full(n,320.),.22*(1+.5*slow(n,3)),.6) for _ in range(2)])+grains(s,55,drop,.9)
    return norm(loop(f,3.6),-22)
def spin_rock():
    """Rubber letting go of stone: a groan that slips and catches."""
    def f(s):
        n=int(s*SR);t=np.arange(n)/SR;p=np.cumsum(118*(1+.22*slow(n,5)))/SR;saw=2*(p%1)-1;x=lp(saw.astype(np.float32),1900);x=peak(peak(x,430,9,3),980,7,4);return (x*np.clip(.55+.6*slow(n,7),.1,1.4)+wash(1500+500*slow(n,6),.35*np.clip(.5+.7*slow(n,8),.05,2),1.3)).astype(np.float32)
    return norm(loop(f,2.4),-21)
def spin_dirt():
    def f(s):n=int(s*SR);return grains(s,420,lambda:click(rng.uniform(400,3000),1,rng.uniform(.002,.009),rng.uniform(.1,1)**1.5),.8)+np.stack([wash(650+250*slow(n,8),.45*(1+.4*slow(n,10)),.6) for _ in range(2)])
    return norm(loop(f,2.4),-20)
# ====================================================================== metal, rubber, wood
SHEET=lambda k:(np.array([88,143,211,287,356,468,590,742,905,1130,1420,1780,2260,2900])*k,np.array([1,.9,.85,.7,.65,.6,.5,.42,.36,.3,.24,.18,.13,.09]),np.array([.30,.28,.25,.21,.19,.17,.15,.13,.11,.09,.08,.06,.05,.04]))
def bang(k=1,soft=2600,dur=1.0,noise=.4,wood=0):
    f,a,t=SHEET(k*rng.uniform(.95,1.05));x=modes(dur,f*(1+.02*rng.standard_normal(14)),a*rng.uniform(.6,1.3,14),t*(.8 if wood else 1),burst=.004,soft=soft,noise=noise);n=len(x);th=np.sin(2*np.pi*np.cumsum(46+70*np.exp(-np.arange(n)/SR/.02))/SR)*env(n,.001,.07);c=wash(np.full(n,1600.),env(n,.0005,.012),.7);x=x/np.abs(x).max();return hit(tidy(x*.8+th*.8+c*.7))
def scrape():
    """Steel dragged over granite: a comb of bright rings chattering."""
    def f(s):
        n=int(s*SR);e=np.clip(.35+.8*slow(n,13)+.3*slow(n,31),.02,1.5);x=np.zeros(n,np.float32)
        for q,a in((410,.6),(733,.9),(1130,1),(1720,.8),(2540,.62),(3600,.4),(5100,.22)):x+=wash(q*(1+.03*slow(n,6)),a*e*(1+.4*slow(n,17)),9)
        return x+wash(np.full(n,3000.),.16*e,.6)+wash(np.full(n,160.),.35*e,1)
    return norm(loop(f,2.8),-20)
def creak(lo=170,hi=300,secs=.7):
    n=int(secs*SR);u=np.linspace(0,1,n);p=np.cumsum(lo+(hi-lo)*(u**1.4)+16*slow(n,9))/SR;pulses=(np.diff(np.floor(p),prepend=0)>0).astype(np.float32)*rng.uniform(.6,1,n).astype(np.float32);b=modes(.10,[520,870,1430,2100],[1,.8,.5,.25],[.03,.022,.016,.01],burst=.0002,soft=8000,noise=0);x=np.convolve(pulses,b)[:n];return hit(tidy((x*np.sin(np.pi*np.clip(u,0,1))**.6).astype(np.float32)),-6)
def clunk():x=modes(.4,np.array([118,196,342,520,810,1240])*rng.uniform(.93,1.07),[1,.8,.6,.45,.3,.2],[.09,.08,.06,.05,.035,.025],burst=.003,soft=1800,noise=.3);return hit(tidy(x),-4)
def snap():
    n=int(1.2*SR);x=np.zeros(n,np.float32);c=click(3600,.5,.0045,1);x[:len(c)]+=c*1.2;m=modes(1.1,[640,1015,1620,2480,3710,5300,7100],[1,.9,.8,.6,.5,.35,.2],[.42,.36,.30,.22,.16,.10,.07],burst=.0002,soft=16000,noise=.2);x[:len(m)]+=m/np.abs(m).max()*.6;b=bang(.8,2200,.9)[0];i=int(.018*SR);x[i:i+len(b)]+=b[:n-i]*.9;return hit(tidy(x),-1.5)
def pop():
    n=int(.9*SR);t=np.arange(n)/SR;x=np.sin(2*np.pi*np.cumsum(70+190*np.exp(-t/.012))/SR)*env(n,.0006,.05)+wash(np.full(n,1200.),1.2*env(n,.0004,.016),.6)+wash(4200*np.exp(-t/.5)+700,.5*env(n,.01,.16),.8);return hit(tidy(x),-1.5)
def glass():
    x=grains(.10,240,lambda:click(rng.uniform(4000,9500),2.5,rng.uniform(.0008,.003),rng.uniform(.2,1)),.7);y=np.zeros((2,int(.8*SR)),np.float32);y[:,:x.shape[1]]=x
    for _ in range(16):m=modes(.35,[rng.uniform(3000,9500)],[rng.uniform(.05,.25)],[rng.uniform(.05,.22)],burst=.0001,soft=18000,noise=0);i=int(rng.uniform(0,.18)*SR);y[:,i:i+len(m)]+=pan(m,rng.uniform(-.6,.6))
    c=click(2400,.6,.005,1.4);y[:,:len(c)]+=c;return hit(tidy(y),-3)
def crumple():
    y=np.zeros((2,int(.9*SR)),np.float32);b=bang(1.25,1500,.8,.6)[0];y[:,:len(b)]+=b*.8
    for _ in range(34):q=rng.uniform(.6,2.2);m=modes(.10,[310*q,620*q,1150*q,2050*q],[1,.8,.5,.3],[.03,.025,.018,.012],burst=.0008,soft=6000,noise=.5);i=int(rng.exponential(.07)*SR);i=min(i,y.shape[1]-len(m));y[:,i:i+len(m)]+=pan(m/np.abs(m).max()*rng.uniform(.1,.5),rng.uniform(-.5,.5))
    return hit(tidy(y),-2)
def tree_hit():x=modes(.7,[72,121,188,274,391],[1,.7,.5,.3,.2],[.16,.12,.08,.06,.04],burst=.008,soft=700,noise=.5);b=bang(1.1,1300,.7)[0];n=max(len(x),len(b));o=np.zeros(n);o[:len(x)]+=x/np.abs(x).max();o[:len(b)]+=b*.5;return hit(tidy(o),-2)
def splash():n=int(1.4*SR);t=np.arange(n)/SR;return hit(tidy(np.stack([wash(900+1400*np.exp(-t/.12),1.0*env(n,.012,.16),.5)+wash(np.full(n,2600.),.35*env(n,.05,.30),.5) for _ in range(2)])+grains(1.4,40,lambda:click(rng.uniform(900,2600),3,.008,rng.uniform(.05,.35)),.9)*np.exp(-t/.5)),-3)
# ====================================================================== winch, air, switches
def winch():
    def f(s):
        n=int(s*SR);t=np.arange(n)/SR;x=0
        for h,a in((1,.7),(2,.5),(3,.35),(5,.25),(8,.16)):x=x+a*np.sin(2*np.pi*92*h*t+h+.4*slow(n,5))
        g=np.maximum(0,np.sin(2*np.pi*31*t))**6;return (x*.5*(1+.3*g)+wash(np.full(n,2400.),.30*(.4+g),2.2)+wash(np.full(n,780.),.30*np.ones(n),1.4)).astype(np.float32)
    return norm(loop(f,2.5,.5),-20)
def hook():return hit(tidy(modes(.7,[1240,2010,3180,4720,6300],[1,.8,.6,.35,.2],[.22,.18,.13,.09,.06],burst=.0002,soft=15000,noise=.2)),-8)
def rope():return creak(95,150,.9)
def hiss(secs=.8,f=5200,d_=.25):n=int(secs*SR);t=np.arange(n)/SR;return hit(tidy(wash(f*(1+.25*np.exp(-t/.1)),env(n,.004,d_,secs*.25),.7)),-9)
def locker():
    n=int(.55*SR);x=np.zeros(n,np.float32);h=hiss(.3,6200,.05)[0];x[:len(h)]+=h*.7;c=clunk()[0];i=int(.055*SR);m=min(len(c),n-i);x[i:i+m]+=c[:m]*.7;return hit(tidy(x),-6)
def lever():x=np.zeros(int(.34*SR),np.float32);a=clunk()[0]*.6;x[:len(a)]+=a[:len(x)];b=click(2100,1.6,.006,.6);i=int(.05*SR);x[i:i+len(b)]+=b;return hit(tidy(x),-7)
def compressor():
    def f(s):n=int(s*SR);t=np.arange(n)/SR;p=np.maximum(0,np.sin(2*np.pi*27*t))**5;return (np.sin(2*np.pi*54*t)*.5+p*wash(np.full(n,1100.),np.ones(n),.9)*1.2+wash(np.full(n,3000.),.12*np.ones(n),.7)).astype(np.float32)
    return norm(loop(f,2.0,.4),-22)
def ratchet():
    o=np.zeros(int(.62*SR),np.float32)
    for k in range(7):c=modes(.06,[1500,2700,4100],[1,.7,.4],[.012,.009,.006],burst=.0002,soft=14000,noise=.2);i=int(k*.072*SR);o[i:i+len(c)]+=c/np.abs(c).max()*(.6+.06*k)
    return hit(tidy(o),-8)
def starter(f0=96,n=5,rate=6.2,diesel=False):
    """The starter motor leaning into each cylinder, then letting go as it catches."""
    secs=n/rate+.10;m=int(secs*SR);t=np.arange(m)/SR;ph=t*rate;lean=.5-.5*np.cos(2*np.pi*ph);p=np.cumsum(f0*(1.18-.34*lean)*np.minimum(1,t/.05))/SR
    x=(2*(p%1)-1)*.35+.5*np.sin(2*np.pi*p*2)+.3*np.sin(2*np.pi*p*5.02);x=lp(x.astype(np.float32),2400);g=wash(np.full(m,1900.),.30*(.35+.65*lean),2.4)+wash(np.full(m,3600.),.10*(.3+lean),3);th=np.sin(2*np.pi*58*t)*lean**3*(1.1 if diesel else .7)
    x=(x*(.45+.55*lean)+g+th).astype(np.float32);c=click(1500,1,.010,1.2);x[:len(c)]+=c;return hit(tidy(x,.09,.002),-6)
def door():
    n=int(.7*SR);x=np.zeros(n,np.float32);b=modes(.6,[64,97,148,214,322,505],[1,.8,.55,.35,.2,.1],[.10,.08,.06,.045,.03,.02],burst=.005,soft=900,noise=.5);x[:len(b)]+=b/np.abs(b).max();c=modes(.12,[880,1460,2300,3500],[1,.7,.45,.25],[.02,.016,.012,.008],burst=.0004,soft=9000,noise=.3);i=int(.021*SR);x[i:i+len(c)]+=c/np.abs(c).max()*.32;r=modes(.2,[410,690,1120],[1,.6,.4],[.05,.04,.03],burst=.001,soft=4000,noise=.2);i=int(.045*SR);x[i:i+len(r)]+=r/np.abs(r).max()*.12;return hit(tidy(x),-4)
def fire():
    """A small fire: a low breath, and wood letting go of itself."""
    def pop_():
        a=rng.uniform(.05,1)**2.4;x=click(rng.uniform(1600,6800),rng.uniform(.8,2.5),rng.uniform(.0006,.004),a)
        if a>.35:m=modes(.09,[rng.uniform(420,900),rng.uniform(1100,2100)],[.5,.3],[.016,.01],burst=.0004,soft=7000,noise=.2);k=max(len(x),len(m));y=np.zeros(k,np.float32);y[:len(x)]+=x;y[:len(m)]+=m*a*.6;x=y
        return x
    def f(s):
        n=int(s*SR);o=np.stack([wash(150+60*slow(n,2.2),.55*(1+.35*slow(n,3.1)),.6)+wash(620+240*slow(n,3),.11*np.clip(.6+.7*slow(n,4.4),.1,2),.6)+wash(np.full(n,4200.),.018*np.clip(.5+.9*slow(n,6),0,2),.5) for _ in range(2)]);o=o*.5+grains(s,13,pop_,.45)*.9
        for _ in range(int(s*.55)):  # a run of quick little cracks now and then
            at=rng.uniform(0,s-.5);p=rng.uniform(-.4,.4)
            for q in range(rng.integers(3,9)):
                g=pan(click(rng.uniform(2200,7000),1.4,rng.uniform(.0006,.002),rng.uniform(.15,.7)),p);i=int((at+rng.exponential(.05)*q)*SR);m=min(g.shape[1],n-i)
                if m>0:o[:,i:i+m]+=g[:,:m]
        return o
    return norm(loop(f,14,1.2),-28,-3)
def gears():
    """Straight-cut teeth meshing in a low-range case: a whine that rides on road speed."""
    def f(s):
        n=int(round(s*SR));t=np.arange(n)/SR;x=0
        for h,a in((1,1),(2,.42),(3,.2),(4,.09)):x=x+a*np.sin(2*np.pi*260*h*t+h+.10*np.sin(2*np.pi*20*t))*(1+.18*np.sin(2*np.pi*20*t+h))
        return (x+wash(np.full(n,1500.),np.full(n,.10),1)).astype(np.float32)
    return norm(loop(f,2.0,.5),-22)
# ====================================================================== out on a job
def put_(o,x,at,g=1.,p=0.):
    """Lay one sound into another at a time, a level and a place."""
    x=np.atleast_2d(x);x=pan(x[0],p) if x.shape[0]==1 else x;i=int(at*SR);m=min(x.shape[1],o.shape[1]-i)
    if m>0:o[:,i:i+m]+=x[:,:m]*g
    return o
def dense(x,k):
    """Push it into itself, so the body of it is as loud as the edges."""
    x=np.asarray(x,np.float32);return np.tanh(x/np.abs(x).max()*k)/np.tanh(k)
def outside(x,wet=.25,secs=2.4,bright=3600,sd=5):
    """The same sound with a valley around it."""
    x=np.atleast_2d(x);x=np.repeat(x,2,0) if x.shape[0]==1 else x;r=room(secs,.045,bright,sd,7,.16,1.3);n=x.shape[1];return np.stack([x[c]+wet*conv(x[c],r[c])[:n] for c in(0,1)])
def knock(q=1,dull=900):x=modes(.5,np.array([118,171,262,398,610,940])*q*rng.uniform(.93,1.07),[1,.8,.6,.4,.25,.12],[.075,.06,.045,.03,.02,.013],burst=.003,soft=dull,noise=.45);return x/np.abs(x).max()
def stick(q=1):x=modes(.22,np.array([540,910,1480,2350,3600])*q*rng.uniform(.9,1.1),[1,.8,.6,.4,.2],[.022,.018,.013,.009,.006],burst=.0004,soft=9000,noise=.5);c=click(rng.uniform(1800,4200),.8,.003,1.2);x=x/np.abs(x).max();x[:len(c)]+=c[:len(x)];return x/np.abs(x).max()
def hillside():
    """A hill letting go of a road: something gives, then everything on top of it follows, then the small stuff finds its way down."""
    S=7.6;n=int(S*SR);t=np.arange(n)/SR;o=np.zeros((2,n),np.float32);e=np.clip((t-.12)/.9,0,1)**1.4*np.exp(-np.maximum(0,t-2.3)/1.35);e=(e*(1+.28*slow(n,3.4))).astype(np.float32)
    for c in(0,1):o[c]+=wash(62+16*slow(n,2),1.5*e,.7)+wash(135+40*slow(n,3),.95*e,.6)+wash(420+160*slow(n,4),.42*e,.6)+wash(1500+500*slow(n,3),.13*e,.6)
    for at in(.0,.16,.42):put_(o,bang(.5,700,.9,.7,1),at,.8,rng.uniform(-.3,.3))
    for at in np.sort(rng.uniform(.3,5.4,64)):
        k=float(np.interp(at,[0,1,2.4,4.2,5.4],[.35,1,.95,.32,.10]));put_(o,knock(rng.uniform(.55,1.5),rng.uniform(500,1500)),at,.55*k*rng.uniform(.25,1),rng.uniform(-.8,.8))
    for at in(.55,1.05,1.32,1.9,2.6,3.1):put_(o,stick(rng.uniform(.6,1.1)),at,rng.uniform(.25,.5),rng.uniform(-.7,.7))
    g=grains(S,150,lambda:click(rng.uniform(260,2600),1.1,rng.uniform(.002,.011),rng.uniform(.1,1)**1.6),.9);o+=g*np.interp(t,[0,.5,1.8,3.4,5.6,S],[0,.35,.75,.40,.16,.0]).astype(np.float32)*.8
    return hit(tidy(dense(outside(o,.16,2.6,2600),3.4),.5),-1.2)
def treefall():
    """A fir coming down: fibers going one at a time, then all at once, a lot of air, and the ground."""
    S=3.9;n=int(S*SR);t=np.arange(n)/SR;o=np.zeros((2,n),np.float32);at=0.;d=.30
    while at<1.35:put_(o,stick(rng.uniform(.55,1.2)),at,.30+.5*at/1.35*rng.uniform(.6,1),rng.uniform(-.15,.15));at+=d*rng.uniform(.6,1.3);d*=.80;d=max(d,.022)
    c=creak(62,150,1.3)[0];put_(o,c,.12,.55);e=(np.clip((t-.95)/1.15,0,1)**2*np.where(t<2.18,1,np.exp(-(t-2.18)/.34))).astype(np.float32)
    for q in(0,1):o[q]+=wash(700+900*np.clip((t-.95)/1.2,0,1),.62*e*(1+.3*slow(n,14)),.5)+wash(np.full(n,3400.),.20*e*(1+.4*slow(n,20)),.6)
    put_(o,bang(.46,650,1.1,.7,1),2.16,1.25);put_(o,knock(.6,600),2.17,.9);put_(o,bang(.6,800,.8,.6,1),2.42,.45,.2)
    for a in 2.16+np.abs(rng.normal(0,.22,26)):put_(o,stick(rng.uniform(.8,1.8)),a,rng.uniform(.08,.34),rng.uniform(-.7,.7))
    return hit(tidy(dense(outside(o,.18,2.2,3200),2.6),.4),-1.5)
def timbers():
    """A bridge giving up: one big crack, a beat, then all of it, then the creek."""
    S=4.4;n=int(S*SR);t=np.arange(n)/SR;o=np.zeros((2,n),np.float32);put_(o,snap()[0],0,.75);put_(o,stick(.5),.02,.8);put_(o,creak(48,34,.8)[0],.10,.7)
    beam=lambda q:(lambda x:x/np.abs(x).max())(modes(.8,np.array([88,143,231,347,512,790])*q,[1,.9,.7,.5,.3,.15],[.16,.13,.10,.07,.05,.03],burst=.004,soft=1400,noise=.5))
    for a,g in((.72,1),(.86,.7),(.98,.85),(1.12,.5),(1.31,.65),(1.52,.4),(1.86,.3)):put_(o,beam(rng.uniform(.75,1.35)),a,g,rng.uniform(-.5,.5));put_(o,stick(rng.uniform(.5,1)),a+.01,g*.35,rng.uniform(-.5,.5))
    put_(o,bang(.42,600,1.1,.7,1),.74,1.0);sp=splash();put_(o,sp,1.02,.85);put_(o,splash(),1.36,.6);e=(np.clip((t-1.0)/.2,0,1)*np.exp(-np.maximum(0,t-1.3)/1.1)).astype(np.float32)
    for q in(0,1):o[q]+=wash(620+240*slow(n,4),.30*e,.6)
    return hit(tidy(dense(outside(o,.14,1.8,2800),2.6),.5),-1.2)
def groan(lo=44,hi=63,secs=2.1):
    """Long timbers under more than they were cut for. Mostly wood, and one bolt."""
    n=int(secs*SR);u=np.linspace(0,1,n);p=np.cumsum(lo+(hi-lo)*np.sin(np.pi*u)**1.5+7*slow(n,6))/SR;pl=(np.diff(np.floor(p),prepend=0)>0).astype(np.float32)*rng.uniform(.5,1,n).astype(np.float32);b=modes(.22,[142,223,361,540,880],[1,.9,.7,.45,.2],[.06,.05,.036,.025,.014],burst=.0006,soft=3000,noise=.1);x=np.convolve(pl,b)[:n]*np.sin(np.pi*u)**.5;x=x/np.abs(x).max();k=click(1900,3,.02,.35);i=int(.9*SR);x[i:i+len(k)]+=k;return hit(tidy(x.astype(np.float32),.15),-5)
def horn():
    """Somebody leaning on a station wagon's horn, a long way off, in fog."""
    S=3.2;n=int(S*SR);t=np.arange(n)/SR;g=np.zeros(n)
    for a,b in((.05,.62),(.86,1.78)):g+=np.clip((t-a)/.018,0,1)*np.clip((b-t)/.05,0,1)
    x=0
    for f,a in((342,1),(429,.85)):
        ph=np.cumsum(f*(1+.0025*slow(n,5)))/SR;w=np.sin(2*np.pi*ph)
        x=x+a*np.tanh(3.2*w+.8*np.sin(4*np.pi*ph+.6))
    x=lp(peak((x*g).astype(np.float32),1100,7,1.2),1500);o=np.zeros((2,n),np.float32);r=room(2.8,.09,2400,9,8,.22,1.2)
    for c in(0,1):o[c]=.34*x+.9*conv(x,r[c])[:n]
    return hit(tidy(o,.4),-6)
def chainsaw():
    """Two strokes: idles, then goes into the wood, three bites."""
    S=4.0;n=int(S*SR);t=np.arange(n)/SR;bite=np.zeros(n)
    for a,b in((.55,1.55),(1.75,2.75),(2.9,3.55)):bite=np.maximum(bite,np.clip((t-a)/.12,0,1)*np.clip((b-t)/.10,0,1))
    f=np.interp(t,[0,.38,.55,.8,1.5,1.62,1.8,2.7,2.82,3.0,3.5,3.7,S],[47,49,150,128,122,168,130,118,170,126,120,150,52])*(1+.025*slow(n,16));p=np.cumsum(f)/SR;pl=np.exp(-(p%1)*7.5)*(1+.22*slow(n,60));x=pipe(pl-pl.mean(),235,.62,.42).astype(np.float32);x=peak(peak(hp(x,120),880,8,1.6),2300,6,1.5);x=x/np.abs(x).max()
    ch=wash(2900+500*slow(n,9),(.20+.42*bite)*(1+.4*np.sin(2*np.pi*np.cumsum(f*3.1)/SR)),1.4)+wash(np.full(n,760.),.34*bite*(1+.4*slow(n,22)),.9);return hit(tidy(dense(outside((x*(.62+.38*bite)+ch).astype(np.float32),.12,1.8,3600),2.0),.12),-6)
def bowsaw():
    """Back and forth, and it isn't sharp."""
    S=3.3;n=int(S*SR);t=np.arange(n)/SR;ph=t/.80;k=np.abs(np.sin(np.pi*ph*1.0));e=k**.8*np.where((ph%2)<1,1,.66);tooth=1+.55*np.sign(np.sin(2*np.pi*np.cumsum(150*k+20)/SR));x=wash(1500+900*k,(e*tooth*.6).astype(np.float32),1.6)+wash(420+160*k,(e*tooth*.7).astype(np.float32),2.2)+wash(np.full(n,4200.),(e*.10).astype(np.float32),.8);return hit(tidy(x.astype(np.float32),.1),-10)
def dig(q=1):
    """A shovel going in, coming up, and letting go of it."""
    S=1.25;n=int(S*SR);t=np.arange(n)/SR;o=np.zeros((2,n),np.float32);b=np.exp(-((t-.10)/.075)**2);o+=grains(S,900,lambda:click(rng.uniform(900,5200),1.2,rng.uniform(.0008,.004),rng.uniform(.1,1)**1.4),.4)*b.astype(np.float32)*1.2
    for c in(0,1):o[c]+=wash(1700+900*slow(n,9),(.55*b).astype(np.float32),.8)
    r=modes(.4,np.array([1720,2610,3980,5300])*q,[.6,1,.6,.3],[.09,.07,.05,.03],burst=.0006,soft=12000,noise=.1);put_(o,r/np.abs(r).max(),.04,.16);put_(o,knock(.9*q,700),.05,.32);d=np.exp(-((t-.78)/.11)**2)
    o+=grains(S,420,lambda:click(rng.uniform(300,2400),1.1,rng.uniform(.002,.010),rng.uniform(.1,1)**1.4),.8)*d.astype(np.float32)*.95;put_(o,knock(.7*q,500),.72,.22);return hit(tidy(dense(o,2.2),.12),-7)
def squelch(secs=.15,up=1):
    """The radio opening up, and closing."""
    n=int(secs*SR);t=np.arange(n)/SR;e=np.minimum(1,t/.004)*np.minimum(1,(secs-t)/.010);x=wash(np.full(n,1750.),(e*(1+.35*slow(n,90))).astype(np.float32),.7);x=hp(lp(x,3300),620);c=click(1200,1,.002,.9);x[:len(c)]+=c[:n]*.6
    if not up:c=click(850,1,.003,1);x[-len(c):]+=c[:n]*.5
    return hit(tidy(x.astype(np.float32),.008),-16)
def rockroll():
    """A rock the size of a stove deciding to leave."""
    S=3.0;n=int(S*SR);t=np.arange(n)/SR;o=np.zeros((2,n),np.float32);e=(np.clip(t/.5,0,1)*np.clip((1.15-t)/.2,0,1)*np.clip(.55+.8*slow(n,11),.05,1.5)).astype(np.float32)
    for c in(0,1):o[c]+=wash(210+70*slow(n,6),1.0*e,1.3)+wash(560+200*slow(n,7),.6*e,1.1)+wash(np.full(n,2300.),.15*e,.7)
    at=1.16;g=1.;d=.34
    while at<2.8:put_(o,knock(rng.uniform(.42,.6),700),at,g,rng.uniform(-.2,.4));put_(o,bang(.4,420,.6,.6,1),at,g*.55);put_(o,stick(rng.uniform(.6,1.4)),at+.02,g*.18,.3);at+=d*rng.uniform(.8,1.25);g*=.68;d*=.93
    o+=grains(S,70,lambda:click(rng.uniform(300,2200),1.1,rng.uniform(.002,.009),rng.uniform(.1,.8)),.7)*np.interp(t,[0,.4,1.2,2.4,S],[0,.4,.8,.3,0]).astype(np.float32)*.6;return hit(tidy(dense(outside(o,.12,1.8,2400),2.8),.3),-3)
def crate():
    """A box of something heavy, slid and set down."""
    S=1.15;n=int(S*SR);t=np.arange(n)/SR;e=np.clip(t/.06,0,1)*np.clip((.46-t)/.05,0,1);x=wash(620+200*slow(n,8),(.42*e*(1+.5*slow(n,26))).astype(np.float32),1.6)+wash(np.full(n,2100.),(.12*e).astype(np.float32),.8);x=x.astype(np.float32);b=modes(.6,[104,163,247,372,590,930],[1,.9,.6,.4,.25,.12],[.10,.08,.06,.045,.03,.02],burst=.004,soft=1100,noise=.5);b=b/np.abs(b).max();i=int(.50*SR);x[i:i+len(b)]+=b[:n-i];c=stick(.7);x[i:i+len(c)]+=c*.25;return hit(tidy(x,.05),-5)
def chain():
    """Chain and binders, poured out of a box."""
    S=1.7;n=int(S*SR);t=np.arange(n)/SR;o=np.zeros((2,n),np.float32)
    for at in np.sort(np.clip(rng.gamma(2.0,.24,58),0,S-.25)):m=modes(.22,np.array([1450,2280,3340,4720,6500])*rng.uniform(.8,1.25),[1,.9,.7,.5,.3],[.045,.036,.028,.02,.012],burst=.0002,soft=14000,noise=.2);put_(o,m/np.abs(m).max(),at,rng.uniform(.12,.7)*np.exp(-at/1.1),rng.uniform(-.4,.4))
    return hit(tidy(o,.08),-9)
def squeal():
    """A fan belt that's nearly done, and then is."""
    S=2.5;n=int(S*SR);t=np.arange(n)/SR;f=1750+520*np.clip(t/1.7,0,1)+130*slow(n,5);ph=np.cumsum(f)/SR;e=np.clip(t/.10,0,1)*np.where(t<1.78,1,0)*(.55+.45*(np.sin(2*np.pi*np.cumsum(10.5+4*np.clip(t,0,2))/SR)>-.35))*(1+.25*slow(n,30));x=(np.sin(2*np.pi*ph)+.45*np.sin(4*np.pi*ph+.4)+.22*np.sin(6*np.pi*ph))*e*.5+wash(f,(.5*e).astype(np.float32),5);x=x.astype(np.float32);i=int(1.79*SR)
    for a,g in((0,1),(.06,.6),(.13,.7),(.21,.4),(.30,.3)):c=modes(.16,[230,420,760,1300],[1,.8,.5,.3],[.03,.024,.016,.01],burst=.0012,soft=3600,noise=.7);k=i+int(a*SR);x[k:k+len(c)]+=c[:n-k]/np.abs(c).max()*g
    return hit(tidy(x,.05),-8)
def river():
    """A creek that's turned into something else. You feel the rocks go by under it."""
    def f(s):
        n=int(s*SR);o=np.stack([wash(78+16*slow(n,1.2),.95*(1+.25*slow(n,1.6)),.7)+wash(230+70*slow(n,1.5),.70*(1+.25*slow(n,2.1)),.6)+wash(720+260*slow(n,2),.38*(1+.3*slow(n,2.6)),.6)+wash(2300+500*slow(n,2.4),.13*(1+.3*slow(n,3)),.6) for _ in range(2)])
        for at in rng.uniform(0,s-.6,int(s*1.5)):put_(o,knock(rng.uniform(.38,.62),420),at,rng.uniform(.15,.6),rng.uniform(-.7,.7))
        return o
    return norm(loop(f,9,1.0),-19)
def belt():
    """A rubber track going by at walking pace: every bar slaps down, every tooth lands in its hole, and one of the little wheels wants grease."""
    def f(s):
        n=int(round(s*SR));t=np.arange(n)/SR;o=np.zeros(n+SR,np.float32);per=1/16.0
        for k in range(int(s/per)):
            i=int((k*per+rng.normal(0,.0016))*SR);i=max(0,i);g=rng.uniform(.7,1);b=modes(.09,np.array([84,151,236,402])*rng.uniform(.96,1.04),[1,.8,.5,.25],[.020,.016,.012,.008],burst=.003,soft=900,noise=.6);o[i:i+len(b)]+=b/np.abs(b).max()*g*.8;c=modes(.05,np.array([690,1180,1930])*rng.uniform(.95,1.05),[1,.6,.35],[.010,.007,.005],burst=.0008,soft=4200,noise=.5);j=i+int(.021*SR);o[j:j+len(c)]+=c/np.abs(c).max()*.22*rng.uniform(.4,1)
        x=o[:n]+wash(300+60*slow(n,4),np.full(n,.22,np.float32),.7);sq=np.clip(np.sin(2*np.pi*1.5*t)-.72,0,1)*3;x=x+np.sin(2*np.pi*np.cumsum(1320+60*np.sin(2*np.pi*3*t))/SR)*sq*.045
        return x.astype(np.float32)
    return norm(loop(f,4.0,.25),-21)
# ====================================================================== the hill's on fire
def blaze():
    """A wildfire from close up. It isn't a crackle, it's a wind that eats: a wide low roar that swells and leans, with whole trees popping somewhere inside it."""
    def snap_():
        v=rng.uniform(.1,1)**2;x=click(rng.uniform(1100,5200),rng.uniform(.7,2),rng.uniform(.0008,.006),v)
        if v>.42:m=modes(.16,[rng.uniform(170,330),rng.uniform(420,760),rng.uniform(1200,1900)],[.8,.5,.25],[.030,.018,.010],burst=.0012,soft=3800,noise=.35);k=max(len(x),len(m));y=np.zeros(k,np.float32);y[:len(x)]+=x;y[:len(m)]+=m*v*.9;x=y
        return x
    def f(s):
        n=int(s*SR);swell=1+.34*slow(n,.55)+.16*slow(n,1.7);o=np.stack([(wash(62+18*slow(n,1.1),1.05*(1+.3*slow(n,1.5)),.6)+wash(165+70*slow(n,1.3),.80*(1+.35*slow(n,2.2)),.55)+wash(430+210*slow(n,1.9),.34*(1+.4*slow(n,3.1)),.55)+wash(1250+420*slow(n,2.6),.105*(1+.5*slow(n,4.2)),.6)+wash(3600+700*slow(n,3),.030*np.clip(.8+.6*slow(n,5),.1,2),.6)) for _ in range(2)])*swell
        return o*.62+np.tanh(grains(s,30,snap_,.75)*.30)
    return norm(loop(f,12,1.4),-19,-2)
def torch_():
    """One tree going up all at once: a breath in, then all of it."""
    n=int(3.1*SR);t=np.arange(n)/SR;e=np.where(t<.62,(t/.62)**2.2,np.exp(-(t-.62)/.72));c=170+760*np.exp(-((t-.66)/.42)**2)+120*np.exp(-t/1.4);o=np.stack([wash(c*(1+.1*slow(n,4)),e*(1+.3*slow(n,9)),.8)+wash(np.full(n,74.),e*.9,.7)+wash(c*3.1,e*.22,.8) for _ in range(2)]);k=grains(3.1,70,lambda:click(rng.uniform(1500,6000),1.5,rng.uniform(.0006,.003),rng.uniform(.1,.8)),.6);return hit(tidy(o+k*np.exp(-np.maximum(0,t-.7)/.8)*(t>.35)*.55,.4,.01),-3)
def hose():
    """A little gas pump getting its prime, and then a hose with somewhere to be."""
    n=int(4.6*SR);t=np.arange(n)/SR;put=np.clip((t-.25)/.5,0,1);hz=46+10*np.clip(t/.9,0,1);ph=np.cumsum(hz)/SR;b=np.sin(2*np.pi*ph)+.6*np.sin(4*np.pi*ph+.4)+.42*np.sin(6*np.pi*ph)+.3*np.sin(10*np.pi*ph);b=lp((b*(1+.12*slow(n,18))).astype(np.float32),900)*.30*np.clip(t/.2,0,1);o=np.stack([b+wash(2900+500*slow(n,3),.34*put*(1+.2*slow(n,8)),.6)+wash(820+160*slow(n,4),.24*put,.7)+wash(6400+500*slow(n,5),.12*put,.7) for _ in range(2)]);return hit(tidy(o,.5,.01),-5)
def meow():
    """Sergeant."""
    n=int(.82*SR);t=np.arange(n)/SR;u=t/.82;f0=np.interp(u,[0,.18,.42,.8,1],[560,705,690,520,430])*(1+.012*np.sin(2*np.pi*6.5*t));ph=np.cumsum(f0)/SR;F1=np.interp(u,[0,.22,.5,.85,1],[330,820,960,520,380]);F2=np.interp(u,[0,.22,.5,.85,1],[2500,1900,1450,1000,820]);x=np.zeros(n)
    for k in range(1,16):
        f=f0*k;g=1/(1+((f-F1)/170)**2)+.55/(1+((f-F2)/260)**2)+.18/(1+((f-3300)/500)**2)+.02;x+=np.sin(2*np.pi*ph*k+k*.7)*g/k**.35*(f<11000)
    e=np.interp(u,[0,.07,.3,.7,1],[0,.8,1,.6,0])**1.2;return hit(tidy(x*e+wash(np.full(n,2600.),e*.05,.7),.09,.012),-8)
# ====================================================================== buttons: small pieces of wood, brass and cloth
def tap(f=620,v=1,br=.004):x=modes(.16,[f,f*2.42,f*4.9],[1,.35,.12],[.045,.022,.012],burst=br*.35,soft=4200,noise=.25);return hit(tidy(x),-13+3*(v-1))
def two(a,b,gap=.055):
    A=tap(a)[0];B_=tap(b)[0];n=int(gap*SR)+len(B_);o=np.zeros(max(n,len(A)),np.float32);o[:len(A)]+=A;o[int(gap*SR):int(gap*SR)+len(B_)]+=B_;return o[None]
def note():
    """One bar of a small wooden marimba, E above middle C. The game plays it at other speeds to get the other notes."""
    f=hz(64);x=modes(1.1,[f,f*3.98,f*9.1,f*1.003],[1,.20,.06,.35],[.30,.085,.03,.34],burst=.0016,soft=2600,noise=.12);n=len(x);b=modes(.09,[205,410],[.5,.2],[.018,.012],burst=.002,soft=1200,noise=.6);x[:len(b)]+=b/np.abs(b).max()*np.abs(x).max()*.30;return hit(tidy(x,.2),-9)
def swish():
    n=int(.62*SR);u=np.linspace(0,1,n);e=np.sin(np.pi*u**.62)**2.2;return hit(tidy(np.stack([wash(420+1500*np.sin(np.pi*u**.8),e.astype(np.float32),.7)+wash(2600+1800*u,(e*.16).astype(np.float32),.7) for _ in range(2)])),-15)
def tick():return hit(tidy(modes(.05,[1900,3300],[1,.4],[.010,.006],burst=.0003,soft=9000,noise=.2)),-20)
def stamp():
    x=np.zeros(int(.4*SR),np.float32);b=modes(.35,[95,170,260],[1,.6,.3],[.07,.05,.03],burst=.006,soft=700,noise=.5);x[:len(b)]+=b/np.abs(b).max();c=wash(np.full(int(.05*SR),2600.),.5*env(int(.05*SR),.002,.01),.7);x[:len(c)]+=c;return hit(tidy(x),-8)
def page():n=int(.42*SR);u=np.linspace(0,1,n);return hit(tidy(wash(2600+2600*u,(np.sin(np.pi*u)**1.6*(.6+.5*slow(n,26))).astype(np.float32),.8)),-14)
def buzz():return hit(tidy(np.concatenate([tap(210)[0],tap(178)[0]])),-12)
# ====================================================================== places
def bird(k):
    """Small birds. k picks who: 0 a two-note chickadee, 1 a varied thrush's one long buzz, 2 a jay's rasp, 3 a wren's run, 4 a raven, far off"""
    if k==0:
        o=np.zeros(int(1.3*SR),np.float32)
        for at,f,du in((0,3950,.34),(.42,3420,.40)):n=int(du*SR);u=np.linspace(0,1,n);o[int(at*SR):int(at*SR)+n]+=(np.sin(2*np.pi*np.cumsum(f*(1-.02*u))/SR)*np.sin(np.pi*u)**.6*.5).astype(np.float32)
        return o
    if k==1:n=int(1.7*SR);u=np.linspace(0,1,n);f=rng.choice([2350,2790,3130,3520]);t=np.arange(n)/SR;return (np.sin(2*np.pi*f*t)*(.6+.4*np.sign(np.sin(2*np.pi*62*t)))*np.sin(np.pi*u)**.8*.35).astype(np.float32)
    if k==2:
        o=np.zeros(int(1.2*SR),np.float32)
        for j in range(3):n=int(.24*SR);u=np.linspace(0,1,n);o[int(j*.36*SR):int(j*.36*SR)+n]+=wash(2500-500*u,(np.sin(np.pi*u)**.5*.5).astype(np.float32),5)
        return o
    if k==3:
        o=np.zeros(int(2.2*SR),np.float32);at=0.
        while at<2.0:n=int(rng.uniform(.03,.085)*SR);u=np.linspace(0,1,n);f=rng.uniform(3300,6400);g=rng.uniform(-.25,.25);i=int(at*SR);m=min(n,len(o)-i);o[i:i+m]+=(np.sin(2*np.pi*np.cumsum(f*(1+g*u))/SR)*np.sin(np.pi*u)*.22*(1-.3*at/2)).astype(np.float32)[:m];at+=n/SR+rng.uniform(.006,.03)
        return o
    o=np.zeros(int(1.5*SR),np.float32)
    for j in range(rng.integers(2,4)):n=int(.30*SR);u=np.linspace(0,1,n);p=np.cumsum(480*(1-.12*u)*(1+.05*slow(n,60)))/SR;s=2*(p%1)-1;i=int(j*.46*SR);m=min(n,len(o)-i);o[i:i+m]+=(bp(s.astype(np.float32),1300,1.2)*np.sin(np.pi*u)**.5*.6)[:m]
    return o
FAR=room(2.4,pre=.05,seedn=77)
def scene(secs,layers,birds=(),gap=(3,8),wind=.12,wf=420):
    def f(s):
        n=int(s*SR);o=np.stack([wash(wf*(1+.55*slow(n,.35)+.2*slow(n,1.1)),wind*np.clip(.55+.6*slow(n,.22)+.2*slow(n,.8),.08,2),.7) for _ in range(2)])
        for l in layers:o=o+l(n)
        at=rng.uniform(.5,2);w=np.zeros((2,n),np.float32)
        while birds and at<s-2.6:b=bird(int(rng.choice(birds)));p=rng.uniform(-.8,.8);g=rng.uniform(.03,.10);i=int(at*SR);m=min(len(b),n-i);w[:,i:i+m]+=pan(b,p)[:,:m]*g;at+=rng.uniform(*gap)
        return o+w*.35+wet(w,FAR)[:,:n]*.8
    return norm(loop(f,secs,2.5),-30)
hush=lambda g=.05,f0=5200:(lambda n:np.stack([wash(f0*(1+.2*slow(n,.5)),g*np.clip(.5+.7*slow(n,.3),.05,2),.5) for _ in range(2)]))
def crickets(n):
    t=np.arange(n)/SR;o=np.zeros((2,n),np.float32)
    for f,r,p,g in((4300,2.1,-.6,.02),(4650,1.7,.5,.016),(3900,2.6,.1,.010)):c=(np.sin(2*np.pi*f*t)*np.clip(np.sin(2*np.pi*r*t),0,1)**.5*(.5+.5*np.sign(np.sin(2*np.pi*31*t)))*g).astype(np.float32);o+=pan(c,p)
    return o
def forest():return scene(26,[hush(.045)],(0,0,1,3,3,2,4),(1.6,5))
def desert():return scene(22,[hush(.02,3000)],(4,3),(7,14),.16,300)
def pass_():
    def whistle_(n):return np.stack([wash(620*(1+.35*slow(n,.5)),.06*np.clip(.3+.9*slow(n,.35),0,2),9) for _ in range(2)])
    return scene(24,[whistle_,hush(.03,3800)],(4,),(12,20),.24,360)
def evening():return scene(22,[crickets,hush(.02)],(1,),(9,16),.09)
def creek():
    def drop():
        n=int(rng.uniform(.02,.09)*SR);t=np.arange(n)/SR;f0=rng.uniform(380,1700);return (np.sin(2*np.pi*np.cumsum(f0*(1+rng.uniform(.2,1.6)*t/t[-1]))/SR)*env(n,.002,.014)*rng.uniform(.05,.5)).astype(np.float32)
    def f(s):n=int(s*SR);return grains(s,150,drop,.95)+np.stack([wash(760+240*slow(n,.8),.20*(1+.25*slow(n,1.4)),.5)+wash(np.full(n,2300.),.06*(1+.3*slow(n,2)),.6) for _ in range(2)])
    return norm(loop(f,12,1.5),-26)
def rain():
    def f(s):n=int(s*SR);return grains(s,900,lambda:click(rng.uniform(2200,8200),2.0,rng.uniform(.0008,.003),rng.uniform(.05,.7)**2),1)+np.stack([wash(np.full(n,3600.),.060*(1+.15*slow(n,.7)),.4)+wash(np.full(n,900.),.035*(1+.2*slow(n,.6)),.5) for _ in range(2)])+grains(s,26,lambda:modes(.05,[rng.uniform(900,1900)],[rng.uniform(.05,.25)],[.012],burst=.0005,soft=6000),1)
    return norm(loop(f,11,1.2),-26)
def rain_roof():
    def f(s):
        n=int(s*SR);return grains(s,230,lambda:modes(.07,np.array([310,560,940,1650,2700])*rng.uniform(.8,1.25),np.array([1,.8,.6,.35,.2])*rng.uniform(.05,.6)**1.3,[.028,.022,.016,.011,.008],burst=.0006,soft=5000,noise=.3),.9)+np.stack([wash(np.full(n,700.),.05*(1+.2*slow(n,.7)),.5) for _ in range(2)])
    return norm(loop(f,9,1.2),-25)
def thunder(k):
    seed(700+k);s=6.5;n=int(s*SR);t=np.arange(n)/SR;e=np.zeros(n)
    for _ in range(7):a=rng.uniform(0,2.4);e+=np.where(t>a,rng.uniform(.25,1)*np.exp(-(t-a)/rng.uniform(.5,1.6))*np.minimum(1,np.maximum(0,t-a)/.12),0)
    x=np.stack([wash(75+30*slow(n,1.5),e,.7)+wash(np.full(n,190.),.35*e*np.exp(-t/1.6),.6) for _ in range(2)]);return hit(tidy(x,1.2),-7)
def gust():return norm(loop(lambda s:(lambda n:np.stack([wash(500*(1+.5*slow(n,.5)),.5*np.clip(.5+.7*slow(n,.4),.05,2),.8)+wash(np.full(n,1700.),.07*np.clip(.4+.8*slow(n,.6),0,2),.7) for _ in range(2)]))(int(s*SR)),9,1.5),-26)
def cab_wind():return norm(loop(lambda s:(lambda n:np.stack([wash(np.full(n,240.),.5*(1+.15*slow(n,1.5)),.5)+wash(np.full(n,1400.),.10*(1+.2*slow(n,2)),.6) for _ in range(2)]))(int(s*SR)),4,.8),-24)

LIB={ # each entry is one file. Files hold what gets used together, so a phone never opens a sound it isn't going to play
 'ground':dict(rate='128k',loops=dict(rock=roll_rock,dirt=roll_dirt,gravel=roll_gravel,sand=roll_sand,mud=roll_mud,snow=roll_snow,grass=roll_grass,water=roll_water,spin_rock=spin_rock,spin_dirt=spin_dirt,scrape=scrape)),
 'machine':dict(rate='112k',mono=True,loops=dict(winch=winch,compressor=compressor,turbo=turbo,motor=motor,pump=pump,reactor=reactor,gears=gears,belt=belt)),
 'hits':dict(rate='128k',hits=dict(bang1=lambda:bang(1),bang2=lambda:bang(.86,2100),bang3=lambda:bang(1.18,3000),thud1=lambda:bang(.62,900,.7,.6,1),thud2=lambda:bang(.7,1100,.7,.6,1),crumple1=crumple,crumple2=crumple,tree=tree_hit,snap=snap,pop=pop,glass=glass,clunk1=clunk,clunk2=clunk,creak1=creak,creak2=lambda:creak(120,210,.9),creak3=lambda:creak(230,170,.55),splash=splash,hook=hook,rope=rope,hiss=hiss,locker=locker,lever=lever,ratchet=ratchet,crank=starter,crank_d=lambda:starter(78,6,4.6,True))),
 'work':dict(rate='112k',loops=dict(river=river),hits=dict(slide=hillside,treefall=treefall,timbers=timbers,groan=groan,horn=horn,chainsaw=chainsaw,bowsaw=bowsaw,dig1=lambda:dig(1),dig2=lambda:dig(.9),dig3=lambda:dig(1.12),open=squelch,close=lambda:squelch(.10,0),rockroll=rockroll,crate=crate,chain=chain,squeal=squeal)),
 'blaze':dict(rate='112k',loops=dict(blaze=blaze),hits=dict(torch=torch_,hose=hose,meow=meow)),
 'ui':dict(rate='96k',mono=True,hits=dict(tap=tap,ok=lambda:two(620,930),back=lambda:two(780,520),tick=tick,stamp=stamp,page=page,no=buzz,door=door,note=note,swish=swish)),
 'air':dict(rate='112k',loops=dict(creek=creek,wind=gust,cab=cab_wind)),
 'rain':dict(rate='112k',loops=dict(rain=rain,roof=rain_roof),hits=dict(thunder1=lambda:thunder(1),thunder2=lambda:thunder(2),thunder3=lambda:thunder(3))),
 'camp':dict(rate='112k',loops=dict(fire=fire)),
 'forest':dict(rate='112k',loops=dict(forest=forest)),'desert':dict(rate='112k',loops=dict(desert=desert)),'high':dict(rate='112k',loops=dict(high=pass_)),'evening':dict(rate='112k',loops=dict(evening=evening))}
STEPS=dict(v8=(750,1500,2600,4200),six=(750,1500,2600,4200),four=(800,1600,2800,4300),five_d=(750,1400,2300,3600),four_d=(800,1300,1900,2700),three_d=(850,1500,2300,3300),six_d=(800,1200,1800,2600))
def sprite(name,items,mono,rate):
    """items: (key, audio, loops?). Loops get a bit of run-up and run-out, so the player can cut inside the padding whatever the file format does to the ends."""
    PAD=.12;GAP=.06;at=.16;k0=np.zeros((1 if mono else 2,int(round(at*SR))),np.float32);c=np.hanning(13);k0[:,int(.03*SR)-6:int(.03*SR)+7]=c*.8;parts=[k0];index={}
    for k,x,lp_ in items:
        x=np.atleast_2d(x);x=x.mean(0,keepdims=True) if mono and x.shape[0]==2 else np.repeat(x,2,0) if not mono and x.shape[0]==1 else x
        if lp_:p=int(PAD*SR);n=x.shape[1];r=int(np.ceil(p/n));y=np.concatenate([x]*(2*r+1),1);y=y[:,r*n-p:(r+1)*n+p];index[k]=[round(at+PAD,5),round(n/SR,6),1]
        else:y=x;index[k]=[round(at,5),round(x.shape[1]/SR,5),0]
        parts+=[y,np.zeros((y.shape[0],int(GAP*SR)),np.float32)];at+=y.shape[1]/SR+int(GAP*SR)/SR
    z=np.concatenate(parts,1);save(f'{OUT}/{name}.mp4',z,rate);np.save(f'/tmp/lib_{name}.npy',z);return index,z.shape[1]/SR
if __name__=='__main__':
    want=sys.argv[1:] or list(LIB)+['engines'];path=OUT+'/library.json';idx=json.load(open(path)) if os.path.exists(path) else {}
    for name in want:
        if name=='engines':
            for kind,st in STEPS.items():
                it=[(f'{r}{"l" if l else "i"}',engine(kind,r,.95 if l else .25),True) for r in st for l in(0,1)];i,s=sprite('eng-'+kind,it,True,'112k');idx['eng-'+kind]=dict(steps=list(st),at=i);print(f'eng-{kind:8s} {s:5.1f} s {os.path.getsize(f"{OUT}/eng-{kind}.mp4")/1024:5.0f} KB')
            continue
        q=LIB[name];it=[]
        # the one made from scratch says how loud it should be, even when there's a better one
        for j,(k,f) in enumerate(q.get('loops',{}).items()):seed(300+j*17+len(name));x=f();it.append((k,real(k,x) if have(k) else x,True))
        for j,(k,f) in enumerate(q.get('hits',{}).items()):seed(900+j*13+len(name));x=f();it.append((k,real(k,x) if have(k) else x,False))
        i,s=sprite(name,it,q.get('mono',False),q['rate']);idx[name]=dict(at=i);print(f'{name:12s} {s:5.1f} s {os.path.getsize(f"{OUT}/{name}.mp4")/1024:5.0f} KB')
        for k,x,l in it:
            x=np.atleast_2d(x);sm=float(np.abs(x[:,0]-x[:,-1]).max());st=float(np.percentile(np.abs(np.diff(x)),99.5));bad=(l and sm>st*2.5) or not np.isfinite(x).all() or np.abs(x).max()>1;print(f'    {k:10s} {x.shape[1]/SR:5.2f} s  rms {20*np.log10(np.sqrt((x**2).mean())+1e-9):6.1f}  peak {20*np.log10(np.abs(x).max()+1e-9):6.1f}{"  seam ok" if l and not bad else ""}{"  <-- LOOK" if bad else ""}')
    idx.setdefault('music',{}) # where the garage tune goes round. bring.py writes it
    json.dump(idx,open(path,'w'),separators=(',',':'))
