"""Turns the simulator's recordings into loops the game can play: whole crank cycles, lined up with each other, played through an exhaust, with the
parts of an engine a tailpipe doesn't carry (a diesel's knock, the valvetrain, the intake) hung on the same crank. Then packs them up.
    SIM=/path/to/engine-sim-unity RAW=/tmp/raw python3 voice.py [ids]     writes sound/eng-*.mp4 and their lines in sound/library.json"""
import numpy as np,json,sys,os,re,subprocess,wave,pathlib
from scipy import signal
HERE=pathlib.Path(__file__).resolve().parent;SOUND=HERE.parent.parent/'sound';SIM=os.environ.get('SIM','/home/claude/nexstead-games/engine-sim-unity');RAW=os.environ.get('RAW','/tmp/raw')+'/';SR=44100
# engine-sim's exhaust recordings, straight out of its own files
def ir(f):h=re.search(r'samples: ([0-9a-f]+)',open(f'{SIM}/Packages/com.nexstead.enginebench/Presets/ImpulseResponses/{f}.asset').read())[1];x=np.frombuffer(bytes.fromhex(h),'<i2').astype(float);return x/np.sqrt(np.sum(x**2))
IRS={k:ir(f) for k,f in dict(straight='1-straight-pipe',race='2-race',sport='3-sport',street='4-street',stock='5-stock',comfort='6-comfort',muffled='7-muffled',warm='warm',roomy='muffled-roomy').items()}
BASE=dict(ir='stock',top=8,topf=900,low=-1.5,tick=.05,tickf=1,knock=.6,knockf=1,inj=.05,intake=1,noise=.0,dry=0,hiss=1,roll=9000)
def bq(kind,f,q=.707,db=0,sr=SR):
    A=10**(db/40);w=2*np.pi*f/sr;c,s=np.cos(w),np.sin(w);a=s/(2*q)
    if kind=='hs':b=[A*((A+1)+(A-1)*c+2*np.sqrt(A)*a),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-2*np.sqrt(A)*a)];d=[(A+1)-(A-1)*c+2*np.sqrt(A)*a,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-2*np.sqrt(A)*a]
    if kind=='pk':b=[1+a*A,-2*c,1-a*A];d=[1+a/A,-2*c,1-a/A]
    if kind=='hp':b=[(1+c)/2,-(1+c),(1+c)/2];d=[1+a,-2*c,1-a]
    if kind=='lp':b=[(1-c)/2,1-c,(1-c)/2];d=[1+a,-2*c,1-a]
    if kind=='bp':b=[a,0,-a];d=[1+a,-2*c,1-a]
    return np.array(b)/d[0],np.array(d)/d[0]
def gain(n,*l):
    """what a string of filters does to each frequency of a loop n samples long, so a loop stays a loop"""
    w=np.exp(-2j*np.pi*np.arange(n//2+1)/n);h=np.ones(n//2+1,complex)
    for k in l:b,a=bq(*k);h*=(b[0]+b[1]*w+b[2]*w*w)/(a[0]+a[1]*w+a[2]*w*w)
    return h
def through(x,h):return np.fft.irfft(np.fft.rfft(x)*h,len(x))
def room(x,ir):
    n=len(x);k=np.zeros(n);
    for i in range(0,len(ir),n):q=ir[i:i+n];k[:len(q)]+=q
    return np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(k),n)
def metal(seed,lo,hi,mid,dec,n=900,modes=70):
    """how a lump of iron answers a knock: a lot of short rings at once, strongest around the middle"""
    r=np.random.default_rng(seed);f=np.exp(r.uniform(np.log(lo),np.log(hi),modes));g=np.exp(-.5*(np.log(f/mid)/.55)**2)*(.5+r.random(modes));t=np.arange(n)/SR;d=dec/1000*(mid/f)**.5*(.6+.8*r.random(modes));y=np.sum([a*np.exp(-t/q)*np.sin(2*np.pi*v*t+p) for v,a,q,p in zip(f,g,d,r.uniform(0,6.28,modes))],0);return y/np.sqrt(np.sum(y**2))
def raw(id):
    m=json.load(open(RAW+id+'.json'));L={};C={}
    for c in m['cells']:
        f=f"{RAW}{id}-{c['s']}-{c['l']}";a=np.fromfile(f+'.au','<f4').astype(np.float64)/c['gain'];st=np.fromfile(f+'.st','<f4').reshape(-1,3).astype(np.float64);ang=np.unwrap(st[:,0],period=4*np.pi)/(4*np.pi);ang=-ang if ang[-1]<ang[0] else ang
        fi=np.fromfile(f+'.fi','<f4').astype(np.float64)/c['gain'] if os.path.exists(f+'.fi') else np.zeros(len(a));t=np.arange(len(a))/SR;ph=np.interp(t*m['hz'],np.arange(len(ang)),ang-np.floor(ang[0]));C[c['s'],c['l']]=dict(c,a=a,fi=fi,pin=np.interp(t*m['hz'],np.arange(len(st)),st[:,2]),ph=ph,spc=SR/np.polyfit(t,ph,1)[0])
    n,cyl=m['n'],m['cyl']
    def shape(c):
        b,a=signal.butter(2,min(.9,(c['rpm']/60*cyl/2*3.2)/(SR/2)));y=signal.filtfilt(b,a,c['a']);ph=c['ph'];i=np.arange(int(np.ceil(ph[0])),int(ph[-1])-1);g=np.arange(2048)/2048;return np.mean([np.interp(j+g,ph,y) for j in i],0)
    def lag(a,b):
        A,B=np.fft.rfft(a-a.mean()),np.fft.rfft(b-b.mean());r=np.fft.irfft(np.conj(A)*B);w=int(2048*.62/cyl);j=np.r_[np.arange(0,w),np.arange(2048-w,2048)];k=j[np.argmax(r[j])];return(k if k<1024 else k-2048)/2048,r[k]/(np.sqrt(np.sum((a-a.mean())**2)*np.sum((b-b.mean())**2))+1e-12)
    S={k:shape(c) for k,c in C.items()};off={(0,1):0.};fit=[]
    for s in range(n):
        if s:d,q=lag(S[s-1,1],S[s,1]);off[s,1]=off[s-1,1]+d;fit.append(q)
        for l in(0,2):d,q=lag(S[s,1],S[s,l]);off[s,l]=off[s,1]+d;fit.append(q)
    for k,c in C.items():
        ph,spc=c['ph'],c['spc'];p0=np.ceil(ph[0]-off[k])+off[k]
        while p0<ph[0]+.02:p0+=1
        i0=np.interp(p0,ph,np.arange(len(ph)));F=int(spc*.8);N=int((len(ph)-i0-F-8)/spc);ln=int(round(N*spc));i0=int(round(i0));w=np.arange(F)/F;o=dict(rpm=c['rpm'],torque=c['torque'],spc=ln/N,N=N,off=off[k],n=ln)
        for v in('a','fi','pin'):x=c[v];y=x[i0:i0+ln].copy();y[:F]=np.sqrt(w)*y[:F]+np.sqrt(1-w)*x[i0+ln:i0+ln+F] if v!='pin' else w*y[:F]+(1-w)*x[i0+ln:i0+ln+F];o[v]=y-y.mean()
        L[k]=o
    return m,L,fit
def voice(id,m,L,o):
    """everything you'd hear standing beside it, at its true loudness"""
    o={**BASE,**o};cyl=m['cyl'];ir=IRS[o['ir']];ref=np.sqrt(np.mean(room(L[0,0]['a'],ir)**2));V={};h=sum(map(ord,id))
    common=metal(h,700*o['knockf'],5200*o['knockf'],1650*o['knockf'],2.6);own=[metal(h+7*c+1,700*o['knockf'],5200*o['knockf'],1650*o['knockf'],2.4) for c in range(cyl)];tick=[metal(h+11*c+2,1600*o['tickf'],8200,3600*o['tickf'],.9,400,50) for c in range(cyl)];inj=[metal(h+13*c+3,2600,9000,4600,.8,400,50) for c in range(cyl)]
    for(s,l),c in L.items():
        n,N,spc=c['n'],c['N'],c['spc'];rng=np.random.default_rng(h+s*7+l);x=room(c['a'],ir);rms=np.sqrt(np.mean(x**2));sp=c['rpm']/m['idle'];lo=l/2
        if o['dry']:d=c['a']*rms/np.sqrt(np.mean(c['a']**2));x=x*(1-o['dry'])+d*o['dry']
        def hang(kits,phase,jit,var,also=None,mixin=.55):
            y=np.zeros(n)
            for k in range(N*cyl):
                p=((k/cyl+phase-c['off'])%N)*spc+jit*SR/1000*rng.standard_normal();g=max(.1,1+var*rng.standard_normal());z=kits[k%cyl]*g if also is None else also*g*mixin+kits[k%cyl]*(1-mixin)*max(.1,1+1.6*var*rng.standard_normal());i=(int(p)+np.arange(len(z)))%n;np.add.at(y,i,z)
            return y
        if m['diesel']:
            k=o['knock']*(1-.55*lo);y=hang(own,.008,.10,.22,common);y/=np.sqrt(np.mean(y**2));x=x+ref*(1+.75*(sp-1))*(1+.9*lo)*k*y;y=hang(inj,-.012,.05,.2);y/=np.sqrt(np.mean(y**2));x=x+ref*(1+.6*(sp-1))*o['inj']*y
        else:
            y=hang(tick,.31,.12,.35)+.8*hang(tick,.61,.12,.35);y/=np.sqrt(np.mean(y**2));x=x+ref*sp**.8*o['tick']*y
            p=through(np.gradient(c['pin']),gain(n,('hp',90),('pk',330,1.1,6),('pk',760,1.4,4),('lp',2600)));q=np.sqrt(np.mean(p**2))
            if q>1e-12:x=x+p/q*rms*[.05,.12,.24][l]*o['intake']
        if o['noise']:w=rng.standard_normal(n);e=np.abs(signal.hilbert(x));w=through(w,gain(n,('hp',400),('lp',3500)));x=x+w/np.sqrt(np.mean(w**2))*e*o['noise']
        x=x+c['fi']*(.9 if id=='gm3800' else 0);h_=gain(n,('hp',38),('hs',o['topf'],.6,o['top']),('pk',150,.8,o['low']),('lp',o['roll'],.6))
        # whatever comes round the same every turn is the engine. The rest, up high, is hiss
        k=np.arange(n//2+1);f=k*SR/n;h_=h_*np.where(k%N==0,1,1-(1-o['hiss'])*np.clip((f-500)/500,0,1));V[s,l]=through(x,h_)
    return V
PAD=700;SPREAD=.30;TOP=-16.6
def loud(x):
    """how loud it sounds, not how big it is. Half of it as heard on a phone's own speaker"""
    b=[1.5308412300,-2.6509799952,1.1690790799];a=[1,-1.6636551132,.7125954280];y=signal.lfilter(b,a,np.tile(x,3));y=signal.lfilter([1,-2,1],[1,-1.9891696736,.9891990357],y)[len(x):2*len(x)];p=signal.sosfilt(signal.butter(2,260/(SR/2),'hp',output='sos'),np.tile(y,3))[len(x):2*len(x)];return 10*np.log10(np.mean(y**2)+1e-12),10*np.log10(np.mean(p**2)+1e-12)
def pack(id,m,L,V,rate='72k'):
    """a tick to find zero by, then every loop with a bit of itself on both ends. How much louder it is flat out than ticking over is squeezed, or you'd never hear it idle"""
    db={k:20*np.log10(np.sqrt(np.mean(v**2))) for k,v in V.items()};top=max(db.values());tick=np.zeros(int(.2*SR));k=int(.03*SR);tick[k-1:k+2]=[.35,.95,.35];out=[tick];at=[];pos=len(tick)
    for s,l in sorted(V):
        y=V[s,l];n=len(y);y=y/np.abs(y).max()*.72;a,p=loud(y);g=10**((TOP+(db[s,l]-top)*SPREAD-(a*.5+(p+3.5)*.5))/20);yy=np.r_[y[-PAD:],y,y[:PAD]];at.append([round((pos+PAD)/SR,6),round(n/SR,6),int(L[s,l]['N']),round(float(g),4)]);out.append(yy);pos+=len(yy)
    w=np.clip(np.concatenate(out+[np.zeros(3000)]),-1,1);f=f'/tmp/eng-{id}.wav'
    with wave.open(f,'wb') as h:h.setnchannels(1);h.setsampwidth(2);h.setframerate(SR);h.writeframes((w*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-c:a','aac','-b:a',rate,'-movflags','+faststart',str(SOUND/f'eng-{id}.mp4')],check=True);return dict(steps=[round(L[s,1]['rpm']) for s in range(m['n'])],at=at)
if __name__=='__main__':
    how=json.load(open(HERE/'voices.json'));ids=sys.argv[1:] or list(how);p=SOUND/'library.json';lib=json.load(open(p));lib={k:v for k,v in lib.items() if not k.startswith('eng-') or k[4:] in how}
    for id in ids:m,L,fit=raw(id);lib['eng-'+id]=pack(id,m,L,voice(id,m,L,how[id]));print(f"{id:9s}{m['n']} speeds  {os.path.getsize(SOUND/f'eng-{id}.mp4')/1024:4.0f} KB  lined up {np.mean(fit):.2f}")
    json.dump(lib,open(p,'w'),separators=(',',':'))
