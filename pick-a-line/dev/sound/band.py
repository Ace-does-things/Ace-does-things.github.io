"""Everything between the raw voices and a finished mix: notes in, stereo out. All at 48 kHz in floats."""
import ctypes as C, numpy as np, os, subprocess, sys
SR=48000
HERE=os.path.dirname(os.path.abspath(__file__));SO='/tmp/voices.so'
if not os.path.exists(SO) or os.path.getmtime(SO)<os.path.getmtime(HERE+'/voices.c'):
    subprocess.run(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',SO,HERE+'/voices.c','-lm'],check=True)
V=C.CDLL(SO);F=C.POINTER(C.c_float);D=C.POINTER(C.c_double);d=C.c_double;i_=C.c_int
V.pluck.argtypes=[F,i_,d,d,d,d,d,d,d,i_];V.slide.argtypes=[F,i_,F,F,F,d,d,d,d];V.bowed.argtypes=[F,F,i_,d,i_,d,d,i_,d,d,d,d];V.whistle.argtypes=[F,i_,F,F];V.choir.argtypes=[F,F,i_,d,i_,d,d,i_,d];V.modes.argtypes=[F,i_,D,D,D,i_,d,d,d];V.wash.argtypes=[F,i_,F,F,d];V.biq.argtypes=[F,i_,d,d,d,d,d];V.hum.argtypes=[F,i_,D,i_,d,d];V.comp.argtypes=[F,F,i_,d,d,d,d,d];V.limit.argtypes=[F,F,i_,d];V.seed.argtypes=[C.c_uint]
for f in ('pluck','slide','bowed','whistle','choir','modes','wash','biq','hum','comp','limit','seed'):getattr(V,f).restype=None
fp=lambda a:a.ctypes.data_as(F)
dp=lambda a:np.ascontiguousarray(a,dtype=np.float64).ctypes.data_as(D)
zz=lambda n:np.zeros(int(n),dtype=np.float32)
hz=lambda m:440.0*2**((m-69)/12)
db=lambda x:10**(x/20)
rng=np.random.default_rng(7)
def seed(s):
    global rng;rng=np.random.default_rng(s);V.seed(s)

# ---------- single notes, mono unless it says so
def pluck(f0,secs,t60=4,th=.6,pos=.17,soft=3200,noise=.5,vel=1,off=None):
    n=int(secs*SR);o=zz(n);V.pluck(fp(o),n,f0,t60,th,pos,soft,noise,vel,int((off or 0)*SR));return o
def modes(secs,f,a,t,burst=.0008,soft=6000,noise=.3):
    n=int(secs*SR);o=zz(n);f=np.array(f,float);a=np.array(a,float);t=np.array(t,float);V.modes(fp(o),n,dp(f),dp(a),dp(t),len(f),burst,soft,noise);return o
def wash(fc,am,q=1.2):
    n=len(am);fc=np.broadcast_to(np.asarray(fc,dtype=np.float32),(n,)).copy();am=np.asarray(am,dtype=np.float32).copy();o=zz(n);V.wash(fp(o),n,fp(fc),fp(am),q);return o

# ---------- filters (RBJ cookbook shapes)
def _bq(x,b,a):
    x=np.ascontiguousarray(x,dtype=np.float32).copy();V.biq(fp(x),len(x),b[0]/a[0],b[1]/a[0],b[2]/a[0],a[1]/a[0],a[2]/a[0]);return x
def _each(x,fn):return np.stack([fn(c) for c in x]) if x.ndim==2 else fn(x)
def hp(x,f,q=.707):
    w=2*np.pi*f/SR;c=np.cos(w);al=np.sin(w)/2/q;return _each(x,lambda c_:_bq(c_,((1+c)/2,-(1+c),(1+c)/2),(1+al,-2*c,1-al)))
def lp(x,f,q=.707):
    w=2*np.pi*f/SR;c=np.cos(w);al=np.sin(w)/2/q;return _each(x,lambda c_:_bq(c_,((1-c)/2,1-c,(1-c)/2),(1+al,-2*c,1-al)))
def bp(x,f,q=1):
    w=2*np.pi*f/SR;c=np.cos(w);al=np.sin(w)/2/q;return _each(x,lambda c_:_bq(c_,(al,0,-al),(1+al,-2*c,1-al)))
def peak(x,f,g,q=1):
    A=10**(g/40);w=2*np.pi*f/SR;c=np.cos(w);al=np.sin(w)/2/q;return _each(x,lambda c_:_bq(c_,(1+al*A,-2*c,1-al*A),(1+al/A,-2*c,1-al/A)))
def shelf(x,f,g,high=True):
    A=10**(g/40);w=2*np.pi*f/SR;c=np.cos(w);al=np.sin(w)/2*np.sqrt(2);s=2*np.sqrt(A)*al
    if high:b=(A*((A+1)+(A-1)*c+s),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-s));a=((A+1)-(A-1)*c+s,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-s)
    else:b=(A*((A+1)-(A-1)*c+s),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-s));a=((A+1)+(A-1)*c+s,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-s)
    return _each(x,lambda c_:_bq(c_,b,a))

# ---------- spaces
def conv(x,h):
    n=len(x)+len(h)-1;m=1<<int(np.ceil(np.log2(n)));return np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(h,m),m)[:n].astype(np.float32)
def room(secs=1.9,pre=.018,bright=5200,seedn=3,early=10,size=.045,low=1.15):
    """A room as an echo pattern: a handful of early bounces, then a wash that loses its top first. Two different ears."""
    r=np.random.default_rng(seedn);n=int((secs*1.35+pre)*SR);t=np.arange(n)/SR;out=[]
    bands=[(60,250,secs*low),(250,900,secs),(900,2600,secs*.82),(2600,7000,secs*.52),(7000,15000,secs*.27)];base=r.standard_normal(n)
    for ear in range(2):
        w=.35*base+.94*r.standard_normal(n);W=np.fft.rfft(w);fq=np.fft.rfftfreq(n,1/SR);y=np.zeros(n)
        for k,(a,b,T) in enumerate(bands):
            m=1/(1+(a/np.maximum(fq,1))**6)*1/(1+(fq/b)**6);y+=np.fft.irfft(W*np.sqrt(m),n)*10**(-3*t/T)*(1 if a<bright else .6)
        y*=np.clip((t-pre)/.03,0,1)**.7*(t>pre);e=np.zeros(n)
        for j in range(early):
            q=int((pre*.4+size*(j+r.random())/early*1.9)*SR);e[q]+=(.72**j)*(1 if r.random()<.5 else -1)*(.7+.6*r.random())
        e=lp(e.astype(np.float32),6500);y=y/np.sqrt((y**2).sum())+.5*e/np.sqrt((e**2).sum()+1e-9);out.append(y.astype(np.float32))
    return np.stack(out)
def wet(x,ir):
    if x.ndim==1:x=np.stack([x,x])
    a=conv(x[0]*.85+x[1]*.25,ir[0]);b=conv(x[1]*.85+x[0]*.25,ir[1]);return np.stack([a,b])[:,:x.shape[1]]
def body(kind='guitar',seedn=11):
    """What a wooden box does to a string, for a left and a right microphone."""
    r=np.random.default_rng(seedn);S=dict(guitar=([98,126,196,232,284,362,417,498,590],[1.0,.35,1.15,.5,.55,.45,.35,.42,.36],[.16,.10,.13,.08,.07,.06,.05,.05,.045],650,6000,58,.55),
        bass=([62,96,118,152,205,262,330,410],[.30,.70,.65,.6,.5,.42,.3,.25],[.07,.08,.08,.07,.07,.06,.05,.05],480,2600,30,.62),
        cello=([98,178,222,290,430,560,720,980],[.7,1.1,1.0,.8,.7,.55,.5,.4],[.10,.10,.09,.07,.05,.045,.04,.03],1050,5200,60,.3))[kind]
    out=[]
    for ear in range(2):
        f=list(S[0]);a=[v*(1+.18*r.standard_normal()) for v in S[1]];t=list(S[2])
        for q in np.geomspace(S[3],S[4],S[5]):
            f.append(q*(1+.03*r.standard_normal()));a.append(r.standard_normal()*.30*(S[3]/q)**.55);t.append(.05*(S[3]/q)**.5*(.7+.6*r.random()))
        h=modes(.32,f,a,t,burst=.00005,soft=20000,noise=0);h/=np.sqrt((h**2).sum());h*=1-S[6];h[0]+=S[6];out.append(h)
    return np.stack(out)
def pan(x,p,g=1.0):
    a=(p+1)*np.pi/4;return np.stack([x*np.cos(a)*g*1.2,x*np.sin(a)*g*1.2])
class Track:
    """A strip of tape you can lay notes on anywhere."""
    def __init__(s,secs):s.b=np.zeros((2,int(secs*SR)),dtype=np.float32)
    def lay(s,x,at,g=1.0,p=0.0):
        if x.ndim==1:x=pan(x,p)
        i=int(round(at*SR));j=max(0,-i);i=max(0,i);n=min(x.shape[1]-j,s.b.shape[1]-i)
        if n>0:s.b[:,i:i+n]+=x[:,j:j+n]*g
        return s
def tape(x,drive=1.0):
    """A little warmth: the loud parts round over, evenly."""
    k=drive;return (np.tanh(x*k+.06*x*x*k)/np.tanh(k)*1.0).astype(np.float32) if k>0 else x

# ---------- measuring, since nobody here can listen
def lufs(x):
    """Loudness the way broadcasters measure it (BS.1770, gated)."""
    y=_each(np.ascontiguousarray(x,dtype=np.float32),lambda c:_bq(_bq(c,(1.53512485958697,-2.69169618940638,1.19839281085285),(1,-1.69065929318241,.73248077421585)),(1,-2,1),(1,-1.99004745483398,.99007225036621)))
    w=int(.4*SR);h=int(.1*SR);e=(y**2).sum(0);c=np.concatenate([[0],np.cumsum(e,dtype=np.float64)]);k=np.arange(0,max(1,len(e)-w),h);p=(c[np.minimum(k+w,len(e))]-c[k])/w;l=-.691+10*np.log10(p+1e-12);a=l>-70
    if not a.any():return -99.
    r=-.691+10*np.log10(p[a].mean())-10;a&=l>r;return float(-.691+10*np.log10(p[a].mean()))
def pitch(x,guess):
    """What note is this really? Looks near a guess, to a fraction of a cent."""
    n=min(len(x),SR);s=int(.15*SR);y=np.asarray(x[s:s+n],float);y=y*np.hanning(len(y));m=1<<19;Y=np.abs(np.fft.rfft(y,m));f=np.fft.rfftfreq(m,1/SR);a=np.searchsorted(f,guess*.94);b=np.searchsorted(f,guess*1.06);k=a+int(Y[a:b].argmax());p,q,r=np.log(Y[k-1:k+2]+1e-20);return f[k]+(p-r)/(p-2*q+r)/2*(f[1])
def save(path,x,rate='192k',peakdb=None):
    x=np.asarray(x,dtype=np.float32)
    if x.ndim==1:x=x[None]
    raw=x.T.astype('<f4').tobytes();ch=x.shape[0]
    if path.endswith('.wav'):a=['-c:a','pcm_s24le']
    else:a=['-c:a','aac','-b:a',rate,'-movflags','+faststart']
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-',*a,path],input=raw,check=True)
