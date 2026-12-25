"""Renders the music from the score. python3 dev/sound/music.py  -> the four little pieces in sound/
The theme and the garage loop in the game come from Corin's Suno take of this score (bring.py). Ask for them by name to hear mine: they land in /tmp."""
import sys,os
from band import *
import theme as M,mix as X
OUT=os.path.join(HERE,'..','..','sound');os.makedirs(OUT,exist_ok=True)
def record(names):
    o={}
    for k in names:x=getattr(M,k)();o[k]=x if x.ndim==2 else np.stack([x,x])
    return o
def the_theme():
    ir=room(2.1,pre=.022,seedn=3);x,_=X.desk(list(X.STEMS),record(X.STEMS),ir);x=x[:,int((M.LEAD-.12)*SR):];f=np.ones(x.shape[1],np.float32);n=int(3.2*SR);f[-n:]=np.cos(np.linspace(0,np.pi/2,n))**1.3;return X.master(x*f)
def garage():
    """The same tune with nobody singing it: guitar, a little bass, a hand on the box, organ way back, the steel answering now and then. Goes round without a seam."""
    M.SONG=['E','A','E','A','Csm','A','B','B']+M.AA+['D','A','E','E','D','A','B','B'];M.BARS=24;M.LEN=M._t(96)+6;M.ENDING=False;M.LOUD=np.interp(np.arange(25),[0,8,14,20,24],[.62,.66,.72,.70,.62]);keep=M.SONG[:]
    seed(41);st={'guitar':M.guitar(bars=range(24),sd=9)}
    b=Track(M.LEN);K=Track(M.LEN)
    for bar in range(24):
        L=M.LOUD[bar]
        if bar>=8:
            for beat,m,du,v in[(0,M.ROOT[M.chord(bar,0)],1.7,.8),(2,M.ROOT[M.chord(bar,2)],1.6,.6)]:b.lay(pluck(hz(m),du*M.BEAT+.5,t60=2.4,th=.09,pos=.27,soft=620+300*v,noise=1.6,vel=v*L,off=du*M.BEAT*.93),M._t(bar*4+beat)+.008+M.hum(.005))
        for beat in(1,3):K.lay(M.knock(.40*L),M._t(bar*4+beat)+.006+M.hum(),p=-.15)
        n=int(4*M.BEAT*SR);u=np.arange(n)/SR/M.BEAT;K.lay(wash(3900+900*np.sin(np.pi*u),.020*L*(.35+.65*np.clip(np.sin(np.pi*(u%2-.45)/1.35),0,1)**1.6),.55),M._t(bar*4),p=.18)
    g=(b.b[0]+b.b[1])/2.4;B=body('bass');x=np.stack([conv(g,B[0]),conv(g,B[1])])[:,:len(g)];x=hp(x*.3+.7*x.mean(0),34);st['bass']=tape(x/np.abs(x).max(),1.3);st['kit']=K.b
    n=int(M.LEN*SR);t=np.arange(n)/SR;o=np.zeros(n)
    for bar in range(24):
        for h in(0,2) if not isinstance(M.SONG[bar],str) else(0,):
            t0=M._t(bar*4+h);t1=M._t(bar*4+h+(2 if not isinstance(M.SONG[bar],str) else 4));i=int((t0-.05)*SR);j=min(n,int((t1+.25)*SR));u=t[i:j]-t0;e=np.clip((u+.05)/.3,0,1)*np.clip((t1+.25-t0-u)/.3,0,1)
            for k,m in enumerate(M.VO[M.chord(bar,h)]):
                for q,a in((1,1),(1.5,.25),(2,.35)):o[i:j]+=a*np.sin(2*np.pi*hz(m)*q*t[i:j]+k*1.7+q)*e
    ph=2*np.pi*.8*t;st['organ']=lp(hp(np.stack([o*(1+.15*np.sin(ph)),o*(1+.15*np.sin(ph+1.6))]).astype(np.float32),110),2600)
    r=lambda bar,beat,du,m,v:(M._t(bar*4+beat),du*M.BEAT,m,v);N=sorted([r(3,.4,3,73,.5),r(7,0,3.4,66,.45),r(9,2,.8,68,.5),r(9,2.75,.8,69,.5),r(9,3.5,1.6,71,.55),r(11,1,3,63,.45),r(15,1,.8,71,.5),r(15,1.75,.8,69,.5),r(15,2.5,1.4,64,.5),r(16,1,3.2,66,.5),r(17,.5,3,64,.5),r(20,1,.8,74,.5),r(20,2,.8,76,.5),r(20,3,2,78,.55),r(21,1.5,2.4,73,.5),r(23,.2,3.4,71,.45)])
    f,a=M.line(N,glide=.13,swell=.28,vibc=16,vibr=5.0,gap=.98,sd=8);h=zz(len(f))
    for t0,du,m,v in N:h[int(t0*SR)-int(.01*SR)]=1.0
    s=zz(len(f));V.slide(fp(s),len(f),fp(f),fp(a),fp(h),9,1.0,.13,2000);s=s*a;s=tape(s/np.abs(s).max(),1.2);s=peak(hp(s,150),420,-3,1);st['steel_part']=np.stack([s,np.roll(s,int(.011*SR))*.85])
    x,_=X.desk(list(st),st,room(1.9,pre=.02,seedn=6),dict(guitar=-20,bass=-23,kit=-30,organ=-31,steel_part=-25),ride=False)
    L=int(round(96*M.BEAT*SR));z=int(M.LEAD*SR);y=x[:,z:z+L].copy();tail=x[:,z+L:];y[:,:tail.shape[1]]+=tail;y[:,-z:]+=x[:,:z];m=np.concatenate([y,y,y],1);m=X.master(m,-20);return m[:,L:2*L]
def little(kind):
    """The bells the game rings. All cut from the tune."""
    M.LEN=9;M.LEAD=.05;seed(51);t=Track(9);g=Track(9);B=body('guitar');ding=lambda m,v,s=2.2:modes(s,[hz(m),hz(m)*2.756,hz(m)*5.404],[v,v*.42,v*.16],[s*.8,s*.4,s*.18],burst=.0009,soft=7000,noise=.1)
    def pick(m,at,v=.6,ring=2.6):g.lay(pluck(hz(m),ring,t60=3.4,th=.7,pos=.14,soft=4200,noise=.8,vel=v),at)
    if kind=='flag':
        for k,m in enumerate((68,69,71)):pick(m,.02+k*.13,.55);t.lay(ding(m+12,.05),.02+k*.13,p=-.3+.3*k)
        for k,m in enumerate((52,59,64,68,76)):pick(m,.45+k*.018,.5,3)
        t.lay(ding(88,.06),.46,p=.3);end=3.4
    elif kind=='unlock':
        for k,m in enumerate((64,68,71,76,80)):pick(m,.02+k*.09,.42);t.lay(ding(m+12,.05),.03+k*.09,p=-.4+.2*k)
        for k,m in enumerate((57,64,69,73,76)):pick(m,.62+k*.02,.5,3)
        end=3.6
    elif kind=='paid':
        for k,(m,at) in enumerate(((71,0),(76,.12))):pick(m,.02+at,.5,1.6);t.lay(ding(m+12,.05,1.4),.02+at)
        end=1.9
    elif kind=='summit':
        q=60/112;at=lambda b:.05+b*q;tune_=[(0,68,1),(1,69,.5),(1.5,71,1.5),(3,73,1.5),(4.5,71,.5),(5,64,4)];s=[]
        for b,m,du in tune_:s.append((at(b),du*q,m,.8))
        f,a=M.line(s,glide=.08,swell=.09,vibc=18,vibr=5.3,gap=.98,sd=5);h=zz(len(f))
        for t0,du,m,v in s:h[max(0,int(t0*SR)-240)]=1
        o=zz(len(f));V.slide(fp(o),len(f),fp(f),fp(a),fp(h),9,1,.13,2300);o=o*a;t.lay(peak(hp(o/np.abs(o).max()*.30,150),420,-3,1),0,p=.12);f2=f*2;w=zz(len(f));V.whistle(fp(w),len(f),fp(f2.astype(np.float32)),fp(a));t.lay(hp(w,420)*.10,0,p=-.12)
        for b,c in((0,'E'),(3,'A'),(5,'E'),(7,'E')):
            for beat,di in((0,1),(1,1),(1.5,-1)) if b<5 else((0,1),):
                for k,(st_,fr) in enumerate([(i,v) for i,v in enumerate(M.CH[c]) if v is not None][::di]):pick(M.OPEN[st_]+fr,at(b+beat)+k*.012,.55,3.4)
            t.lay(M.kick(.30),at(b));t.lay(M.brush(.10),at(b+1),p=.1)
            for k,m in enumerate(M.VO[c]):
                n=int(4*SR);L=zz(n);R=zz(n);V.bowed(fp(L),fp(R),n,hz(m),6,.12,.6,int((2*q if b<5 else 1.6)*SR),2600,11,.05,.8);t.lay(np.stack([L,R]),at(b)-.03)
        t.lay(M.cymbal(4.6,.05,.09),at(5)-.05,p=.2);end=6.6
    x=g.b.sum(0)/2.4;x=np.stack([conv(x,B[0]),conv(x,B[1])])[:,:t.b.shape[1]];x=x/np.abs(x).max()*.5+t.b;x=x+wet(hp(x,200)*db(-10),room(1.6,pre=.015,seedn=8));n=int(end*SR);x=x[:,:n];k=int(.5*SR);x[:,-k:]*=np.cos(np.linspace(0,np.pi/2,k));return X.master(x,-17,warm=.3)
if __name__=='__main__':
    want=sys.argv[1:] or['flag','unlock','paid','summit']
    if 'theme' in want:x=the_theme();np.save('/tmp/theme.npy',x);X.report(x,'theme',8*4*M.BEAT);save('/tmp/score-theme.m4a',x,'176k')
    keep=(M.LEN,M.LEAD)
    for k in('flag','unlock','paid','summit'):
        if k in want:x=little(k);np.save(f'/tmp/{k}.npy',x);X.report(x,k);save(f'{OUT}/{k}.mp4',x,'160k')
    M.LEN,M.LEAD=keep
    if 'garage' in want:
        x=garage();np.save('/tmp/garage.npy',x);X.report(x,'garage',8*4*M.BEAT);print('   seam',round(float(np.abs(x[:,0]-x[:,-1]).max()),4),'against a usual step of',round(float(np.abs(np.diff(x)).mean()),4))
        # a little of each end is repeated past the seam, so the player can cut anywhere inside and still go round clean
        p=int(.25*SR);save('/tmp/score-garage.m4a',np.concatenate([x[:,-p:],x,x[:,:p]],1),'144k');print('   loop is',x.shape[1]/SR,'s, starts .25 s in')
