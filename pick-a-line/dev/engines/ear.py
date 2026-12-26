"""A second pair of ears. Plays an engine the way the game does and asks a sound recognizer what it hears, plain and through a phone's little speaker, then
picks whichever exhaust and touches make it surest that it's listening to an engine in a truck. The recognizers are sherpa-onnx's CED and zipformer taggers:
https://github.com/k2-fsa/sherpa-onnx/releases/tag/audio-tagging-models   unpack both into $TAGS.    python3 ear.py ids"""
import sys,os,json,numpy as np;from voice import *
import sherpa_onnx
class Engine:
    def __init__(s,id):
        m,L,V=id;s.m=m;db={k:20*np.log10(np.sqrt(np.mean(v**2))) for k,v in V.items()};top=max(db.values());s.c={k:dict(L[k],y=np.r_[v,v[:64]],db=db[k]-top) for k,v in V.items()};s.n=s.m['n'];s.r=np.array([s.c[i,1]['rpm'] for i in range(s.n)])
        for c in s.c.values():c['rms']=np.sqrt(np.mean(c['y']**2));c['g']=10**(c['db']*.42/20)/c['rms']
    def play(s,rpm,load,seed=1):
        """rpm and load at every sample"""
        N=len(rpm);rng=np.random.default_rng(seed);w=np.interp(np.arange(N),np.arange(0,N+4000,4000),rng.standard_normal(N//4000+2));rpm=rpm*(1+.006*w*np.clip(1.6-rpm/s.m['idle'],0,1));ph=np.cumsum(rpm/120/SR);x=np.clip(np.interp(np.log(np.maximum(rpm,1)),np.log(s.r),np.arange(s.n)),0,s.n-1-1e-6);i=np.minimum(x.astype(int),s.n-2);k=x-i;q=np.clip(load,0,1);q=np.where(q<.36,q/.36,1+(q-.36)/.64);j=np.minimum(q.astype(int),1);h=q-j;out=np.zeros(N);pw=np.zeros(N);ws=[]
        for a in(0,1):
            for b in(0,1):
                u=(k if a else 1-k)*(h if b else 1-h);y=np.zeros(N);g=np.zeros(N)
                for S in range(s.n):
                    for L in(0,1,2):
                        m=(i+a==S)&(j+b==L)&(u>1e-5)
                        if not m.any():continue
                        c=s.c[S,L];p=(ph[m]%c['N'])*c['spc'];n=p.astype(int);f=p-n;Y=c['y'];y0,y1,y2,y3=Y[np.maximum(n-1,0)],Y[n],Y[n+1],Y[n+2];c1=.5*(y2-y0);c2=y0-2.5*y1+2*y2-.5*y3;c3=.5*(y3-y0)+1.5*(y1-y2);y[m]=((c3*f+c2)*f+c1)*f+y1;g[m]=c['g']
                out+=u*g*y;ws.append(u)
        sq=sum(w*w for w in ws);out/=np.sqrt(.86*1+.14*sq);return out
def curve(pts,T):t=np.arange(int(T*SR))/SR;return np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def smooth(x,tau):
    from scipy import signal
    a=1-np.exp(-1/(tau*SR));return signal.lfilter([a],[1,a-1],x,zi=[x[0]*(1-a)])[0]
def demo(id,T=11):
    e=Engine(id);I,R=e.m['idle'],e.m['red'];d=e.m['diesel'];top=R*.94
    # starts, idles, two blips, a long pull, lifts, comes back to idle
    rp=[(0,0),(.05,180),(.75,210),(.95,I*1.5),(1.5,I),(3.0,I),(3.35,I+(R-I)*.55),(3.6,I+(R-I)*.42),(4.2,I*1.05),(4.4,I*1.05),(4.75,I+(R-I)*.70),(5.0,I+(R-I)*.55),(5.75,I*1.05),(6.0,I*1.1),(8.8,top),(9.0,top*.97),(10.6,I*1.05),(T,I)]
    lo=[(0,.0),(.75,0),(.8,.7),(1.0,.2),(1.4,0),(3.0,0),(3.03,.8),(3.32,.8),(3.38,0),(4.4,0),(4.43,.85),(4.72,.85),(4.8,0),(5.9,0),(6.05,1),(8.85,1),(8.95,0),(T,0)]
    rpm=np.maximum(smooth(curve(rp,T),.05),60);load=np.clip(smooth(curve(lo,T),.03),0,1);y=e.play(rpm,load);t=np.arange(len(y))/SR;g=np.interp(t,[0,.7,.85,T-.25,T],[.30,.45,1,1,0]);return y*g,rpm,load

GOOD={'Vehicle':.6,'Engine':1,'Idling':1.2,'Medium engine (mid fre':.8,'Heavy engine (low freq':1,'Truck':1.2,'Car':.8,'Accelerating':.8,'Motor vehicle (road)':.8,'Engine starting':.6};BAD={'Synthesizer':1.5,'Music':1.5,'Chainsaw':1.2,'Siren':1.5,'Musical instrument':1,'Jackhammer':.7,'Clatter':.4,'Motorcycle':.35,'Civil defense siren':1,'Buzz':1,'Sound effect':.7,'Lawn mower':.3,'Aircraft':.6,'Propeller':.8,'Helicopter':.6,'Water':1,'Rain':1,'Stream':1,'Spray':1,'Static':1,'Steam':1,'Hiss':1,'White noise':1,'Noise':.6,'Motorboat':.4,'Boat':.4,'Rain on surface':1,'Raindrop':.8,'Slosh':.8,'Pump (liquid)':.6,'Waterfall':1,'Vacuum cleaner':1,'Coin (dropping)':.8,'Typewriter':1,'Typing':1,'Sewing machine':.8}
T=os.environ.get('TAGS','/tmp/tag')+'/';CED,ZIP=T+'sherpa-onnx-ced-base-audio-tagging-2024-04-19/',T+'sherpa-onnx-zipformer-audio-tagging-2024-04-09/'
def mk(ced):
    c=sherpa_onnx.AudioTaggingConfig(model=sherpa_onnx.AudioTaggingModelConfig(**(dict(ced=CED+'model.onnx') if ced else dict(zipformer=sherpa_onnx.OfflineZipformerAudioTaggingModelConfig(model=ZIP+'model.onnx'))),num_threads=1,provider='cpu'),labels=(CED if ced else ZIP)+'class_labels_indices.csv',top_k=9);return sherpa_onnx.AudioTagging(c)
M={}
def hear(y,sr=44100,ced=True,k=7):
    if ced not in M:M[ced]=mk(ced)
    s=M[ced].create_stream();s.accept_waveform(sample_rate=sr,waveform=(np.asarray(y)/max(1e-9,np.abs(y).max())*.6).astype(np.float32));return[(e.name.split(',')[0][:22],round(e.prob,2)) for e in M[ced].compute(s,top_k=k)]

def quiet(f,*a,**k):
    d=os.dup(2);n=os.open('/dev/null',os.O_WRONLY);os.dup2(n,2)
    try:return f(*a,**k)
    finally:os.dup2(d,2);os.close(n);os.close(d)
def score(h):return sum(GOOD.get(a,0)*p-BAD.get(a,0)*p for a,p in h)
def phone(x):return signal.sosfilt(signal.butter(3,480/(SR/2),'hp',output='sos'),x)
def judge2(id):
    y,r,l=demo(id);t=0;out=[]
    for ced,z in((True,y),(False,y),(False,phone(y))):
        A=quiet(hear,z,SR,ced,14);B=quiet(hear,z[int(1.4*SR):int(3*SR)],SR,ced,14);C=quiet(hear,z[int(6.2*SR):int(8.8*SR)],SR,ced,14);t+=score(A)+score(B)+score(C);out.append((A,B,C))
    return t/3,out

def best(id):
    m,L,fit=raw(id);d=m['diesel'];b=dict(top=12,dry=.12,intake=.3,tick=.05,roll=7000) if not d else dict(top=12,dry=.12,knock=.3,inj=.14,noise=.03,roll=7000);go=lambda o:judge2((m,L,voice(id,m,L,o)))[0];s,o=max(((go(dict(b,ir=r)),dict(b,ir=r)) for r in('warm','stock','street','race')),key=lambda q:q[0])
    for k,vs in(dict(top=(9,15),dry=(0,.25),low=(-3,1),knock=(.15,.5),hiss=(.4,.7)) if d else dict(top=(9,15),dry=(0,.25),low=(-3,1),tick=(.025,.08),hiss=(.4,.7))).items():
        for v in vs:
            q=dict(o,**{k:v});z=go(q)
            if z>s+.04:s,o=z,q
    return s,o
if __name__=='__main__':
    f=HERE/'voices.json'
    for id in sys.argv[1:]:s,o=best(id);J=json.load(open(f)) if f.exists() else {};J[id]=o;json.dump(J,open(f,'w'),indent=0);print(f'{id:9s}{s:.2f}',o,flush=True)
