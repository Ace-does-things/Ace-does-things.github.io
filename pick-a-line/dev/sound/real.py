"""Recorded-sounding pieces made with ElevenLabs, cleaned up and set to sit where the old ones sat. sounds.py asks here first and only makes a sound from scratch if there's nothing here.
The takes that got picked live in in/real/, named NAME.mp3, with what was asked for in in/real/prompts.json. Engines, the starter, the turbo and the electric motors stay the way they were."""
import subprocess
from band import *
SRC=os.path.join(HERE,'in','real')
# one-shots: start and end trim in seconds from where the sound begins (None: work it out), longest it may run, a low cut in Hz, and dB on top of matching the old one
HITS=dict(bang1={},bang2={},bang3={},thud1={},thud2={},crumple1=dict(top=1.1),crumple2=dict(top=1.1),tree={},snap=dict(top=1.2),pop=dict(top=1.1),glass=dict(top=.9),clunk1=dict(top=.45),clunk2=dict(top=.45),creak1=dict(at=.16,cut=90),creak2=dict(cut=60),creak3=dict(cut=120),
  splash=dict(top=1.4),hook=dict(top=.8),rope=dict(cut=70),hiss=dict(top=.8,cut=200),locker=dict(top=.6,cut=60),lever=dict(at=.32,top=.5),ratchet=dict(top=.7,cut=90),
  slide=dict(top=7.8,out=.8),treefall=dict(at=.16,top=4.6,out=.8),timbers=dict(top=4.4,out=.5),groan=dict(top=2.4,out=.3),horn=dict(top=3,out=.7,cut=120),chainsaw=dict(top=3.6,out=.35,cut=60),bowsaw=dict(top=3,out=.12,cut=110),dig1=dict(cut=70),dig2=dict(cut=70),dig3=dict(cut=70),
  open=dict(at=.38,top=.32,cut=250),close=dict(top=.2,cut=250),rockroll=dict(top=3,out=.4),crate={},chain=dict(cut=70),squeal=dict(top=2.6,out=.4,cut=180),torch=dict(at=.69,top=2.3,out=.6),hose=dict(top=4.5,out=.4,cut=90),meow=dict(top=1,cut=160),
  stamp=dict(top=.45),page=dict(at=.36,top=.6,cut=150),door=dict(top=.9),thunder1=dict(top=7,out=1.4),thunder2=dict(top=7,out=1.4),thunder3=dict(top=7,out=1.4))
# loops: how long, a low cut, how many copies laid over each other (ground comes in crunches; four of them out of step make a steady roll), and how hard to even out the level
LOOPS=dict(rock=dict(secs=4.2,cut=95,lay=4,even=.8),dirt=dict(secs=4.2,cut=80,lay=4,even=.8),gravel=dict(secs=4.2,cut=95,lay=4,even=.8),sand=dict(secs=4.2,cut=120,lay=2,even=.9),mud=dict(secs=4.2,cut=85,lay=4,even=.8),snow=dict(secs=4.2,cut=100,lay=4,even=.8),grass=dict(secs=4.2,cut=130,lay=4,even=.8),water=dict(secs=4.2,cut=110,lay=2,even=.7),
  spin_rock=dict(secs=3.4,cut=80,lay=2,even=.8),spin_dirt=dict(secs=3.4,cut=100,lay=2,even=.8),scrape=dict(secs=3.6,cut=110,lay=2,even=.8),winch=dict(secs=3.2,cut=60,lay=1,even=.5),compressor=dict(secs=3.2,cut=70,lay=1,even=.5),
  river=dict(secs=10,cut=40,even=.4),blaze=dict(secs=11,cut=35,even=.4),creek=dict(secs=11,cut=130,even=.5),wind=dict(secs=11,cut=45,even=.6),cab=dict(secs=8,cut=45,even=.7),rain=dict(secs=11,cut=90,even=.5),roof=dict(secs=11,cut=70,even=.5),fire=dict(secs=11,cut=60,even=.3),
  forest=dict(secs=18.6,cut=90,even=.35),desert=dict(secs=18.6,cut=60,even=.4),high=dict(secs=18.6,cut=60,even=.4),evening=dict(secs=18.6,cut=110,even=.35))
# getting out with a saw, and a fire of your own. Nothing was ever made from scratch for these, so loud says how loud: the loudest moment of a one-shot, the middle of a loop
HITS.update(sawbog=dict(top=2,out=.3,cut=60,loud=-15),sawstart=dict(top=2.2,out=.25,cut=60,loud=-15),wedge1=dict(top=.7,cut=60,loud=-15),wedge2=dict(top=.7,cut=60,loud=-15),hinge1=dict(top=2.1,out=.2,cut=60,loud=-18),hinge2=dict(top=2.1,out=.2,cut=60,loud=-18),
  hingebreak=dict(top=1.8,out=.3,cut=50,loud=-12),treeair=dict(top=5,out=.12,cut=60,loud=-16),treelandbig=dict(top=4,out=.9,cut=28,loud=-8.5),treeland=dict(top=2.2,out=.5,cut=32,loud=-11),treebrush=dict(top=3,out=.35,cut=90,loud=-14),barber=dict(top=2.2,out=.3,cut=36,loud=-8.5),
  limb1=dict(top=1,out=.15,cut=80,loud=-17),limb2=dict(top=1,out=.15,cut=80,loud=-17),round1=dict(top=1,out=.12,loud=-17),round2=dict(top=1,out=.12,loud=-17),
  match=dict(top=2,out=.6,cut=160,loud=-20),split=dict(top=1,out=.15,cut=50,loud=-12),axestuck=dict(top=.6,out=.1,cut=50,loud=-15),sticks=dict(top=1,out=.15,cut=130,loud=-21),stackwood=dict(top=1,out=.15,cut=80,loud=-18),woodon=dict(top=1,out=.25,cut=70,loud=-21),logsettle=dict(top=2,out=.5,cut=60,loud=-21),
  rockset=dict(top=.8,out=.1,cut=60,loud=-18),rockpop=dict(top=1,out=.2,cut=45,loud=-10),steam=dict(top=2.2,out=.8,cut=170,loud=-15),dirton=dict(top=1.8,out=.4,cut=60,loud=-17),stir=dict(top=2,out=.4,cut=110,loud=-20),blow=dict(top=1,out=.3,cut=120,loud=-21),gasup=dict(top=2.2,out=.8,cut=30,loud=-11),firegust=dict(top=2.2,out=.6,cut=40,loud=-17))
# setting off on a free roam. No truck in particular, so the top's rolled off like it's heard through a wall, and it fades before you could name it
HITS.update(carstart=dict(at=.27,top=3.6,out=1.6,cut=45,lid=2200,loud=-20))
LOOPS.update(sawidle=dict(secs=3.6,cut=60,even=.3,loud=-22),sawrev=dict(secs=3.2,cut=70,even=.6,loud=-16),sawcut=dict(secs=3.6,cut=60,even=.5,loud=-15),logdrag=dict(secs=3.8,cut=50,lay=2,even=.7,loud=-23),
  greenwood=dict(secs=4,cut=250,lay=2,even=.6,loud=-36),twigfire=dict(secs=10.6,cut=90,even=.3,loud=-35),coals=dict(secs=10.6,cut=90,even=.2,loud=-42))
def have(k):return (k in HITS or k in LOOPS) and os.path.exists(f'{SRC}/{k}.mp3')
def read(k):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{SRC}/{k}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout;return np.frombuffer(r,np.float32).reshape(-1,2).T.copy()
def heard(x,win=.06):
    """How loud its loudest moment is, to an ear: K-weighted, over a sixteenth of a second. For a loop, the middle of all its moments."""
    y=_each(np.ascontiguousarray(np.atleast_2d(x),dtype=np.float32),lambda c:_bq(_bq(c,(1.53512485958697,-2.69169618940638,1.19839281085285),(1,-1.69065929318241,.73248077421585)),(1,-2,1),(1,-1.99004745483398,.99007225036621)))
    e=(y**2).mean(0);w=max(1,min(len(e),int(win*SR)));c=np.concatenate([[0],np.cumsum(e,dtype=np.float64)]);p=(c[w:]-c[:-w])/w;return 10*np.log10(p+1e-14)
def follow(x,secs):
    n=int(secs*SR)|1;e=(np.atleast_2d(x)**2).mean(0);c=np.concatenate([[0],np.cumsum(np.pad(e,(n//2,n//2),mode='edge'),dtype=np.float64)]);return np.sqrt((c[n:]-c[:-n])/n)+1e-9
def hold(x,ceil_=.94):
    p=np.abs(x).max()
    if p<=ceil_:return x
    e=np.abs(x).max(0);g=np.minimum(1,ceil_/np.maximum(e,1e-9));n=int(.004*SR);from_=np.lib.stride_tricks.sliding_window_view(np.pad(g,(n,n),constant_values=1),2*n+1).min(1);k=np.hanning(n);k/=k.sum();return (x*np.convolve(np.pad(from_,(n,n),mode='edge'),k,'same')[n:-n]).astype(np.float32)
from band import _each,_bq
def one(k,like):
    q=HITS[k];x=read(k);x=hp(x,q.get('cut',38));x=lp(x,q['lid']) if 'lid' in q else x;e=follow(x,.004);p=e.max();a=int(np.argmax(e>p*.03)) if 'at' not in q else int(q['at']*SR);a=max(0,a-int(.003*SR));x=x[:,a:a+int(q.get('top',1.0)*SR)]
    # where it's died away to almost nothing
    e=follow(x,.02);t=np.nonzero(e>max(p*.004,min(np.percentile(e,4)*1.6,p*.06)))[0];n=min(x.shape[1],(t[-1] if len(t) else 0)+int(.05*SR));x=x[:,:max(n,int(.08*SR))].copy();b=min(x.shape[1]//2,int(q.get('out',.05)*SR));x[:,-b:]*=np.cos(np.linspace(0,np.pi/2,b))**1.3;i=int(.0015*SR);x[:,:i]*=np.linspace(0,1,i)
    return hold((x*db(q.get('loud',0 if like is None else heard(like).max())-heard(x).max()+q.get('up',0))).astype(np.float32))
def round_(k,like):
    q=LOOPS[k];x=hp(read(k),q['cut']);e=follow(x,.35);n=int(q['secs']*SR);f=min(int(.6*SR),x.shape[1]-n-1)
    if f<int(.12*SR):raise ValueError(f'{k} is too short to go around')
    # the stretch of it that changes the least
    best=None
    for s in range(0,x.shape[1]-n-f,int(.1*SR)):
        w=20*np.log10(e[s:s+n+f:400]);v=w.std()+max(0,np.median(20*np.log10(e))-w.min())*.12
        if best is None or v<best[0]:best=(v,s)
    s=best[1];x=x[:,s:s+n+f];g=follow(x,.45);x=x*(np.median(g)/g)**q['even'];u=np.linspace(0,1,f);y=x[:,:n].copy();y[:,:f]=x[:,:f]*np.sqrt(u)+x[:,n:n+f]*np.sqrt(1-u)
    L=q.get('lay',1);z=np.zeros_like(y)
    for j in range(L):c=np.roll(y,int(n*(j*.618%1)),1);z+=(c[::-1] if j%2 else c)*(1-.12*j)
    d=lambda x:10*np.log10((10**(heard(x,.4)/10)).mean());return hold((z*db(q.get('loud',0 if like is None else d(like))-d(z)+q.get('up',0))).astype(np.float32))
def real(k,like):return (round_ if k in LOOPS else one)(k,None if like is None else np.atleast_2d(like))
