"""THE NORTH LINE. The campaign's theme, written to picture: python3 dev/sound/northline.py  -> /tmp/northline.npy and /tmp/northline.m4a
C sharp minor, 80 to the minute, so a bar is three seconds and every cut in the film lands on a beat. 23 bars and a tail.
It's Low Range from the other side. Same six notes (G# A B C#, B, E), same strings, but the ground under them has gone minor, and it takes the whole film to get home to E."""
import sys
from band import *
import theme as M
BEAT=.75;BAR=3.0;TAIL=5.0;LEN=23*BAR+TAIL;PRE=.0
M.LEN=LEN;M.BEAT=BEAT
t_=lambda bar,beat=0:bar*BAR+beat*BEAT
CH=['C#m','A','E','B','C#m','A','C#m','F#m','A','B','C#m',('A','B'),'C#m','A','E','B',('A','B'),'C#m9','Amaj','E/G#',('A','B'),'E','E']
VO={'C#m':[49,56,61,64],'A':[45,57,61,64],'E':[52,59,64,68],'B':[47,54,63,66],'F#m':[42,57,61,66],'C#m9':[49,56,63,64],'Amaj':[45,56,61,64],'E/G#':[44,59,64,68]}
ROOT={'C#m':37,'A':33,'E':40,'B':35,'F#m':30,'C#m9':37,'Amaj':33,'E/G#':32}
def ch(b,beat=0):
    c=CH[min(b,22)];return c if isinstance(c,str) else c[0 if beat<2 else 1]
h_=lambda s=.005:rng.normal(0,s)
# the tune, four bars of it
TUNE=[[(0,68,1.5),(1.5,69,.5),(2,71,1),(3,73,1)],[(0,76,2),(2,73,1),(3,71,1)],[(0,71,1.5),(1.5,73,.5),(2,68,2)],[(0,66,1),(1,68,1),(2,71,2)]]
def notes(bar,rows,up=0,v=1.,late=0):
    return [(t_(bar+i,b)+late+h_(),d*BEAT,m+up,v*(1.05 if b==0 else 1)) for i,r in enumerate(rows) for b,m,d in r]

def piano(m,v,secs=4.):
    """Felt between the hammer and the string."""
    f0=hz(m);n=np.arange(1,13);f=f0*n*np.sqrt(1+.0004*n*n);a=v*np.exp(-(n-1)*(.62+.012*(m-50)))*(1+.25*rng.standard_normal(12));t=np.clip(7.5*(60/m)**1.5/(n**.75),.25,9);x=modes(secs,f,a,t,burst=.0045,soft=1500+2600*v,noise=.12);k=int(.3*SR);x[-k:]*=np.linspace(1,0,k);return x
def keys():
    seed(70);t=Track(LEN)
    # somebody picking it out, alone, over the map
    for bt,m,v in[(1,68,.5),(2.5,69,.40),(3,71,.52),(4,73,.60),(6,71,.46),(7,64,.52)]:t.lay(piano(m,v,5.5),t_(0,bt)+h_(.008),p=.1);
    for bt,ms,v in[(0,(37,49),.40),(1,(56,),.24),(4,(33,45),.42),(5,(56,),.22),(6,(61,),.2)]:
        for m in ms:t.lay(piano(m,v,6),t_(0,bt)+h_(.008),p=-.15)
    for b in(2,3):
        for bt,i in((0,0),(.5,1),(1,2),(1.5,3),(2,2),(2.5,3),(3,1),(3.5,2)):t.lay(piano(VO[ch(b)][i]+(12 if i else 0),.26+.05*(bt==0),3),t_(b,bt)+h_(.006),p=.25*np.sin(bt*3))
    # out on the ice there's nobody else
    for bt,m,v in[(1,80,.30),(2.5,81,.26),(3,83,.32),(4,85,.36),(6,83,.28),(7,76,.32)]:t.lay(piano(m,v,6),t_(17,bt)+.02,p=.2);t.lay(piano(m-12,v*.6,6),t_(17,bt)+.03,p=-.1)
    for bt,m in((0,37),(0,49),(4,33),(4,45)):t.lay(piano(m,.34,7),t_(17,bt))
    for b in(19,20):
        for bt,i in((0,0),(.5,1),(1,2),(1.5,3),(2,2),(2.5,3),(3,1),(3.5,2)):t.lay(piano(VO[ch(b,bt)][i]+(12 if i else 0),.30+.10*(b==20),3.5),t_(b,bt)+h_(.006),p=.25*np.sin(bt*3))
    for k,m in enumerate((40,52,59,64,68,76,80)):t.lay(piano(m,.62-.03*k,8),t_(21)+k*.012,p=-.2+.07*k)
    for bt,m in((4,68),(4.5,69),(5,71),(6,76)):t.lay(piano(m+12,.22,5),t_(21,bt),p=.2)
    return t.b
OPEN=[40,45,50,55,59,64]
def guitar():
    """The game's own guitar, driving now: sixteenths off the thumb."""
    seed(71);s=Track(LEN)
    SH={'C#m':[None,4,6,6,5,4],'A':[5,7,7,6,5,5],'E':[0,2,2,1,0,0],'B':[None,2,4,4,4,2],'F#m':[2,4,4,2,2,2],'E/G#':[4,None,2,1,0,0]}
    A=[1,3,2,4,3,5,2,4, 1,3,2,4,3,4,2,3];lv=np.interp(np.arange(24),[4,6,9,10,11,12,16,17,19,21,23],[.42,.62,.8,.85,.95,.9,1.,.0,.55,.9,.4])
    for b in list(range(4,17))+[19,20]:
        for q in range(16):
            if b==16 and q>=15:break
            bt=q/4;f=SH[ch(b,bt)];i=A[q];i=i if f[i] is not None else 2;m=OPEN[i]+f[i]
            if q%8==0:
                lo=0 if f[0] is not None else 1;s.lay(pluck(hz(OPEN[lo]+f[lo]),1.6,t60=3.2,th=.5,pos=.2,soft=2400,noise=.8,vel=.62*lv[b],off=1.3),t_(b,bt)+h_(.003))
            ac=1.0 if q%4==0 else .78 if q%4==2 else .55;s.lay(pluck(hz(m),.8,t60=1.7,th=.32,pos=.12,soft=2600+2600*lv[b],noise=1.0,vel=.46*ac*lv[b],off=.30 if b<19 else .7),t_(b,bt)+h_(.004),p=.12*np.sin(q))
    # one big open chord when the name comes up
    for k,(i,f) in enumerate(((0,0),(1,2),(2,2),(3,1),(4,0),(5,0))):s.lay(pluck(hz(OPEN[i]+f),7,t60=6,th=.9,pos=.16,soft=4200,noise=.7,vel=.7,off=6.5),t_(21)+k*.022,p=-.1+.04*k)
    g=(s.b[0]+s.b[1])/2.4;B=body('guitar');return shelf(peak(hp(np.stack([conv(g,B[0]),conv(g,B[1])])[:,:len(g)],75),240,-2.5,1.1),3800,2.5)
def bass():
    seed(72);t=Track(LEN)
    for b in list(range(4,17))+[20,21]:
        big=b>=10
        for bt,v,du in([(0,1,1.4),(1.5,.6,.45),(2,.85,1.4),(3.5,.55,.45)] if b not in(4,5,20,21) else [(0,.8,3.6)]):
            m=ROOT[ch(b,bt)];m=m+12 if m<31 and not big else m;x=pluck(hz(m),du*BEAT+.4,t60=2.6,th=.10,pos=.27,soft=640+500*v,noise=1.4,vel=v*(.9 if big else .7),off=du*BEAT*.93);t.lay(x,t_(b,bt)+.004)
    g=(t.b[0]+t.b[1])/2.4;B=body('bass');x=np.stack([conv(g,B[0]),conv(g,B[1])])[:,:len(g)];x=x*.3+.7*x.mean(0);return tape(hp(x,32)/np.abs(x).max()*1.1,1.5)
def low():
    """What's under everything: a held note that breathes, and the floor dropping out when we get to the ice."""
    n=int(LEN*SR);t=np.arange(n)/SR;o=np.zeros(n)
    lv=np.interp(t,[0,1.5,6,10,12,18,27,30,36,48,50.4,50.7,51,53,57,60,63,66,70,74],[0,.5,.55,.7,.35,.55,.75,.8,.5,.6,.9,0,.8,.28,.30,.6,.9,.5,.2,0])
    for b in range(23):
        for bt in(0,2) if not isinstance(CH[b],str) else(0,):
            m=ROOT[ch(b,bt)];m=m if m<=37 else m-12;t0=t_(b,bt);t1=t_(b,bt+(2 if not isinstance(CH[b],str) else 4))+(TAIL if b==22 else 0);i=int(max(0,t0-.1)*SR);j=min(n,int((t1+.25)*SR));u=t[i:j];e=np.clip((u-t0+.1)/.3,0,1)*np.clip((t1+.25-u)/.35,0,1);f=hz(m)
            for k,a in((1,1),(2,.35),(3,.10),(.5,.45)):o[i:j]+=a*np.sin(2*np.pi*f*k*u+.3*np.sin(2*np.pi*.13*u*k))*e
    x=o*lv*.2;return np.stack([x,x*(1+.06*np.sin(2*np.pi*.21*t))]).astype(np.float32)
def boom(v=1.,f=38,secs=3.2):
    n=int(secs*SR);t=np.arange(n)/SR;ph=2*np.pi*np.cumsum(f*(1+1.3*np.exp(-t/.035)))/SR;x=np.sin(ph)*np.exp(-t/(secs*.26))+.35*np.sin(ph*1.51)*np.exp(-t/.22);k=lp(M.noise_hit(700,.6,.05,1.2),1500);x[:len(k)]+=k[:n];return np.tanh(x*1.5)*v*np.minimum(1,t/.0012)
def drums():
    seed(73);t=Track(LEN);T=lambda b,bt,m,v,p=0:t.lay(M.tom(m,v),t_(b,bt)+h_(.003),p=p)
    for b in(4,5):
        for bt,v in((0,.5),(.5,.28),(2,.5),(2.5,.28)):t.lay(M.kick(.5*v,f0=44,dec=.2),t_(b,bt))
    for b in range(6,10):
        for bt,v in((0,.8),(1.5,.4),(2,.7),(3.5,.42)):t.lay(M.kick(.6*v,f0=43,dec=.22),t_(b,bt))
        for bt,m,v in((.75,38,.22),(1,36,.34),(1.75,38,.24),(2.75,38,.22),(3,36,.38),(3.25,41,.24),(3.75,38,.3)):T(b,bt,m,v,.25*np.sin(m*3+bt))
    for b in list(range(10,16)):
        for bt,v in((0,1),(.75,.4),(1.5,.55),(2,.95),(2.75,.45),(3.5,.55)):t.lay(M.kick(.72*v,f0=43,dec=.24),t_(b,bt))
        for q in range(16):
            v=[.0,.16,.22,.3,.55,.18,.26,.32,.0,.2,.24,.34,.6,.24,.34,.42][q]
            if v:T(b,q/4,[38,41,36,43][q%4],v*.95,.4*np.sin(q*1.7))
        for bt in(1,3):t.lay(M.brush(.42),t_(b,bt)+.004,p=.1);t.lay(M.knock(.5),t_(b,bt),p=-.15)
        for q in range(8):t.lay(M.noise_hit(7000,.9,.020,(.10 if q%2 else .055),att=.008),t_(b,q/2),p=.4)
    for q in range(15):T(16,q/4,[36,38,41,43][q//4],.25+.045*q,.5*np.sin(q));
    for q in range(8):t.lay(M.kick(.75,f0=45,dec=.18),t_(16,q/2)) if q<7 else None
    for at,v,f in((t_(6),.7,38),(19.5,1.0,33),(25.5,.95,35),(28.5,.8,36),(t_(10),1.0,36),(t_(12),1.0,37),(t_(14),.6,38),(t_(17),1.0,31),(t_(21),.95,41)):t.lay(boom(v,f),at)
    for a,b,v in((t_(3,1),t_(4),.22),(t_(9,1),t_(10),.5),(t_(11,.5),t_(12),.6),(t_(15,1),t_(16),.35),(t_(19,3),t_(21),.6)):t.lay(M.cymbal(b-a+4.,b-a,v),a,p=.2)
    return t.b
def bows():
    """Low strings chopping eighths from the slide on, long ones over the top."""
    p=[];q=[]
    for b in range(6,17):
        v=np.interp(b,[6,9,10,12,16],[.45,.62,.8,.7,.95])
        for k in range(8):
            if b==16 and k==7:break
            r=ROOT[ch(b,k/2)]+12;m=[r,r,r+7,r,r+12,r+7,r,r+7][k];p.append((t_(b,k/2)-.02,.20,m,v*(1 if k%2==0 else .72)));p.append((t_(b,k/2)-.02,.20,m-12 if m-12>=30 else m,v*.8*(1 if k%2==0 else .7)))
    a=M.section(p,5,.03,.09,1900,4,.42,.7,81)
    for b in range(1,23):
        if b in(4,5):v=.22
        else:v=np.interp(b,[1,3,6,9,10,12,16,17,18,19,20,21,22],[.18,.34,.30,.42,.55,.62,.7,.20,.24,.36,.6,.85,.5])
        for bt in(0,2) if not isinstance(CH[b],str) else(0,):
            du=(2 if not isinstance(CH[b],str) else 4)*BEAT-(BEAT/2 if b==16 and bt==2 else 0)+(2.6 if b==22 else 0)
            for m in VO[ch(b,bt)][1:]:q.append((t_(b,bt)-.05,du*.985,m,v*.6))
            if b in(17,18):q.append((t_(b)-.05,du,VO[ch(b)][3]+24,.16));q.append((t_(b)-.05,du,VO[ch(b)][2]+24,.12))
            if b>=20 or 12<=b<=15:q.append((t_(b,bt)-.05,du*.985,VO[ch(b,bt)][3]+12,v*.4))
    c=M.section(q,7,.30,.55,2500,10,.36,.9,82)
    # everybody on the tune
    n=notes(12,TUNE,12,.95,-.03)+[(t_(16),.72,85,.8),(t_(16,1),.72,83,.8),(t_(16,2),.72,87,.9),(t_(16,3),.36,90,1.)]+notes(19,[[(0,80,1.5),(1.5,81,.5),(2,83,2)],[(0,85,2),(2,83,1),(3,87,1)]],0,.6,-.04)+[(t_(21)-.04,5.6,88,.95),(t_(21)-.04,5.6,76,.8)]
    d_=M.section(n,10,.08,.35,4300,15,.40,.75,83);return a,c,d_
def horn(out_notes,edge=2.6,br=2600,sd=90):
    seed(sd);T_=Track(LEN)
    for t0,du,m,v in out_notes:
        for k in range(4):
            n=int((du+.35)*SR);t=np.arange(n)/SR;f=hz(m)*2**((rng.normal(0,4)+9*np.sin(2*np.pi*(4.7+.3*k)*t+k)*np.clip((t-.5)/.6,0,1)-55*np.exp(-t/.035))/1200);a=np.clip(t/.085,0,1)**.8*(.80+.20*np.exp(-t/.25))*np.clip((du+.3-t)/.3,0,1);ph=2*np.pi*np.cumsum(f)/SR+k*1.3;I=edge*a*(.6+.6*v);x=np.sin(ph+I*np.sin(ph))+.4*np.sin(2*ph+I*.7*np.sin(ph)+.3);x=lp(lp((x*a*v*.25).astype(np.float32),br*(.6+.6*v)),br*1.6);T_.lay(x,t0+abs(rng.normal(0,.008)),p=-.35+.23*k)
    return hp(T_.b,90)
def horns():
    n=notes(12,TUNE,0,.85,-.02)+notes(12,TUNE,-12,.7,-.02)
    for b,v in((10,.75),(11,.85)):
        for bt in(0,2):
            for m in VO[ch(b,bt)][:2]:n.append((t_(b,bt),1.35,m,v))
    n+=[(t_(10,0),2.1,68,.7),(t_(10,3),.7,71,.7),(t_(11,0),1.4,73,.8),(t_(11,2),1.4,75,.85)]
    for at,ms in((19.5,(37,44)),(25.5,(33,45)),(28.5,(35,47))):
        for m in ms:n.append((at,1.3,m,.8))
    for q in range(7):
        for m in(VO[ch(16,q/2)][0],VO[ch(16,q/2)][1]):n.append((t_(16,q/2),.24,m,.72+.04*q))
    for m in(40,52,59,64):n.append((t_(21)-.02,4.6,m,.62))
    return horn(n)
def whistle():
    seed(74);n=[(t_(2,1),1.5*BEAT,80,.5),(t_(2,2.5),.5*BEAT,81,.45),(t_(2,3),1*BEAT,83,.55),(t_(3,0),1.9*BEAT,85,.6),(t_(3,2),.95*BEAT,83,.5),(t_(3,3),1*BEAT,76,.5)]
    n+=[(t_(17,1)+.04,1.5*BEAT,80,.55),(t_(17,2.5)+.03,.5*BEAT,81,.5),(t_(17,3)+.03,1*BEAT,83,.58),(t_(18,0)+.03,1.9*BEAT,85,.62),(t_(18,2)+.03,.95*BEAT,83,.5),(t_(18,3)+.03,1.6*BEAT,76,.5)]
    n+=[(t_(22,0),1.5*BEAT,80,.34),(t_(22,1.5),.5*BEAT,81,.32),(t_(22,2),1*BEAT,83,.34),(t_(22,3),3.2*BEAT,88,.32)]
    f,a=M.line(n,glide=.06,swell=.09,vibc=22,vibr=5.4,gap=.93,sd=6);o=zz(len(f));V.whistle(fp(o),len(f),fp(f),fp(a));return hp(o,420)
def choir():
    seed(75);t=Track(LEN)
    for b,v in((10,.55),(11,.75),(12,.8),(13,.8),(14,.8),(15,.9),(17,.42),(18,.5),(20,.6),(21,1.),(22,.6)):
        for bt in(0,2) if not isinstance(CH[b],str) else(0,):
            du=(2 if not isinstance(CH[b],str) else 4)*BEAT+(1.6 if b==22 else 0)
            for m in VO[ch(b,bt)][1:]:
                n=int((du+1.1)*SR);L=zz(n);R=zz(n);V.choir(fp(L),fp(R),n,hz(m+(12 if b in(17,18) else 0)),6,.32,.7,int(du*SR),.2*v);t.lay(np.stack([L,R]),t_(b,bt)-.08)
    return hp(t.b,170)
def steel():
    """One long slide up into the open."""
    seed(76);n=[(t_(4,2),1.6*BEAT,68,.4),(t_(5,0),3*BEAT,73,.45),(t_(19,2),2*BEAT,71,.5),(t_(20,0),1.9*BEAT,73,.55),(t_(20,2),2*BEAT,75,.6),(t_(21,0)+.02,3.4*BEAT,76,.7),(t_(22,0),4*BEAT,71,.45)]
    f,a=M.line(n,glide=.16,swell=.2,vibc=16,vibr=5.0,gap=.98,sd=9);h=zz(len(f))
    for t0,du,m,v in n:h[int(t0*SR)-300]=1.
    o=zz(len(f));V.slide(fp(o),len(f),fp(f),fp(a),fp(h),9,1.0,.13,2100);o=o*a;o=tape(o/np.abs(o).max(),1.3);o=peak(hp(o,150),420,-3,1);return np.stack([o,np.roll(o,int(.011*SR))*.85])
MIX=dict(keys=(-22.5,-9,0),guitar=(-23.5,-13,-.12),bass=(-21.5,-28,0),low=(-23.5,-24,0),drums=(-19.5,-12,0),chop=(-23.5,-13,-.1),pads=(-23.0,-8,0),tune=(-20.8,-9,.1),horns=(-21.0,-9,-.08),whistle=(-23.0,-6,.05),choir=(-26.0,-5,0),steel=(-24.0,-8,.2))
if __name__=='__main__':
    import mix as X
    ir=room(2.9,pre=.028,seedn=12,size=.07,bright=5600);a,c,d_=bows();S=dict(keys=keys(),guitar=guitar(),bass=bass(),low=low(),drums=drums(),chop=a,pads=c,tune=d_,horns=horns(),whistle=whistle(),choir=choir(),steel=steel());dry=0;send=0
    for k,x in S.items():
        if x.ndim==1:x=np.stack([x,x])
        lv,rv,p=MIX[k];x=X.balance(x*db(lv-lufs(x)),p);S[k]=x;dry=dry+x;send=send+x*db(rv)
    x=dry+wet(hp(lp(send,7600),160),ir)*1.35;i=int(50.62*SR);j=int(51*SR);x[:,i:j]*=.35+.65*np.exp(-np.linspace(0,9,j-i));e=np.ones(x.shape[1],np.float32);n=int(3.4*SR);e[-n:]=np.cos(np.linspace(0,np.pi/2,n))**1.4;x=shelf(shelf(hp(x,34),3200,4.2),80,-3.2,False);y=X.master(x*e,-15.5,warm=.6);np.save('/tmp/northline.npy',y);X.report(y,'the north line',3)
    for k,s in S.items():print(f'   {k:8s}',' '.join('%4.0f'%v for v in X.octaves(s)))
    save('/tmp/northline.m4a',y,'256k')
