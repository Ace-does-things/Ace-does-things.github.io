"""LOW RANGE. The main theme for Pick a line.
E major, 84 to the minute, with a lope. The guitar part is real: E shapes slid up the neck with the top two strings left open, so a person could play it.
The tune is three steps up, one more, then a long drop home: 3 4 5 6, 5, 1. Everything in the game that rings a bell is cut from those six notes."""
import sys
from band import *
BPM=84;BEAT=60/BPM;BARS=56;TAIL=7.0;LOPE=.565;LEAD=1.2;ENDING=True
def _t(b):
    """Beats to seconds, with the off-eighths leaning back a little."""
    w=np.floor(b);f=b-w;f=f*2*LOPE if f<.5 else LOPE+(f-.5)*2*(1-LOPE);return LEAD+(w+f)*BEAT
LEN=_t(BARS*4)+TAIL
OPEN=[40,45,50,55,59,64]
CH=dict(E=[0,2,2,1,0,0],Fs=[2,4,4,3,0,0],Gsm=[4,6,6,4,0,0],A=[5,7,7,6,0,0],B=[7,9,9,8,0,0],Csm=[9,11,11,9,0,0],D=[10,12,12,11,0,0],Alow=[None,0,2,2,0,0],Blow=[None,2,4,4,0,0])
AA=['E','A','Gsm','B','Csm','A',('E','B'),'A']
SONG=['E','A','E','A','Csm','A','B','B']+AA+AA+['D','A','E','E','D','A','B','B']+AA+['Csm','A','E','B','Csm','A','B','B']+['E','A','Gsm','B','Csm','A','Alow','E']
assert len(SONG)==BARS
TUNE=[[(0,68,1.5),(1.5,69,.5),(2,71,1.5),(3.5,73,2)],[(1.5,71,.5),(2,64,2)],[(0,68,1.5),(1.5,69,.5),(2,71,1),(3,76,1)],[(0,75,1.5),(1.5,73,.5),(2,71,2)],
      [(0,73,1.5),(1.5,71,.5),(2,68,1),(3,64,1)],[(0,69,1.5),(1.5,68,.5),(2,64,1.5),(3.5,66,.5)],[(0,68,1),(1,71,1),(2,69,1.5),(3.5,66,.5)],[(0,64,3)]]
HIGH=[[(0,74,3),(3,73,1)],[(0,73,1.5),(1.5,71,.5),(2,69,2)],[(0,71,1.5),(1.5,69,.5),(2,68,1),(3,64,1)],[(0,66,1),(1,68,1),(2,71,2)],[(0,74,1.5),(1.5,76,.5),(2,78,2)],[(0,76,1.5),(1.5,73,.5),(2,71,1),(3,73,1)],[(0,76,2),(2,75,2)],[(0,78,3.4)]]
UNDER=[[(0,64,1),(1,63,1),(2,59,2)],[(0,61,2),(2,57,1),(3,59,1)],[(0,59,2),(2,63,2)],[(0,66,2),(2,63,2)],[(0,64,2),(2,61,2)],[(0,61,1),(1,59,1),(2,57,2)],[(0,59,2),(2,57,1),(3,59,1)],[(0,61,2),(2,59,2)]]
def chord(bar,beat):
    c=SONG[bar];return c if isinstance(c,str) else c[0 if beat<2 else 1]
# how hard everybody leans in, bar by bar
LOUD=np.interp(np.arange(BARS+1),[0,8,16,24,31,32,40,46,48,56],[.62,.66,.78,.80,.98,1.0,.92,.74,.60,.50])
hum=lambda s=.006:rng.normal(0,s)

# ---------- guitar one: thumb keeps the road going, fingers answer it
STR_T=[5.2,4.8,4.4,4.0,3.5,3.0];STR_H=[.55,.60,.66,.74,.80,.84]
def guitar(which='pick',bars=range(BARS),sd=1):
    seed(sd);strings=[Track(LEN) for _ in range(6)];last=[None]*6;ev=[]
    PAT=[[(0,5),(0,0),(.5,3),(1,2),(1.5,4),(2,1),(2.5,3),(3,2),(3.5,5)],[(0,0),(.5,4),(1,2),(1.5,3),(2,1),(2,5),(2.5,4),(3,2),(3.5,3)],[(0,5),(0,0),(.5,3),(1,2),(1.5,4),(2,1),(2.5,3),(3,2),(3.25,4),(3.5,5)],[(0,0),(0,4),(.5,3),(1,2),(1.5,5),(2,1),(2.5,3),(3,2),(3.5,4)]]
    for b in bars:
        for beat,s in PAT[(b*5+b//4)%4]:
            c=CH[chord(b,beat)];f=c[s];s2=s
            if f is None:s2=1;f=c[1]
            thumb=s<3;v=(.80 if thumb else .66)*(1.10 if beat==0 else 1)*(.93 if beat%1 else 1)*LOUD[b]*(1+rng.normal(0,.07));ev.append((_t(b*4+beat)+hum(.005),s2,OPEN[s2]+f,v,thumb))
        c=chord(b,0)
        # the oldest trick there is: hammer the third on
        if c=='E' and b%2==0:t=_t(b*4+.5);ev.append((t-.075,3,OPEN[3],.34*LOUD[b],False))
    # last chord rolled slowly
    if ENDING and BARS-1 in bars:
        ev=[e for e in ev if e[0]<_t((BARS-1)*4)-.02]
        for k,(s,m) in enumerate([(0,40),(1,47),(2,52),(3,56),(4,59),(5,64)]):ev.append((_t((BARS-1)*4)+k*.085,s,m,.62-.03*k,False))
        for k,(s,m) in enumerate([(5,76),(4,71),(5,76)]):ev.append((_t((BARS-1)*4+2)+k*.62,s,m,.26,False))
    ev.sort()
    for k,(t,s,m,v,thumb) in enumerate(ev):
        nx=next((e[0] for e in ev[k+1:] if e[1]==s),LEN);dur=min(nx-t+.02,STR_T[s]*1.4);x=pluck(hz(m)*2**(rng.normal(0,1.6)/1200),dur+.05,t60=STR_T[s]*(1-.012*max(0,m-OPEN[s])),th=STR_H[s],pos=(.20 if thumb else .15)*(1+.12*rng.standard_normal()),soft=(2300 if thumb else 3600)+3400*v*v,noise=.7,vel=v*(1.15-.004*(m-40)),off=dur-.012);strings[s].lay(x,t)
    g=sum(q.b[0]+q.b[1] for q in strings)/2.4
    # fingers sliding on wound strings when the hand moves
    sq=Track(LEN)
    for b in bars:
        if b+1<BARS and b+1 in bars and chord(b,3)!=chord(b+1,0) and rng.random()<.55:
            n=int(.11*SR);u=np.linspace(0,1,n);a=np.sin(np.pi*u)**1.5*.012;sq.lay(wash(1900+rng.random()*500+900*u*(1 if rng.random()<.5 else -1),a,6),_t(b*4+3.86)-.02)
    g=(g+sq.b.sum(0)).astype(np.float32);V.hum(fp(g),len(g),dp([hz(m) for m in OPEN]),6,2.6,.0035)
    B=body('guitar');out=np.stack([conv(g,B[0]),conv(g,B[1])])[:,:len(g)];out=hp(out,62);out=peak(out,240,-2.5,1.1);return shelf(out,3800,3.5)
# ---------- guitar two: chiming up high, then strumming when it opens up
def chime():
    seed(5);t=Track(LEN)
    TOP=dict(E=[64,68,71,76],A=[64,69,73,76],Gsm=[63,68,71,76],B=[63,66,71,76],Csm=[64,68,73,76],D=[66,69,74,76],Alow=[64,69,73,76])
    for b in list(range(16,32))+list(range(40,48)):
        for k,(beat,i) in enumerate([(.5,1),(1,2),(1.5,3),(2.5,2),(3,1),(3.5,3)]):
            if rng.random()<.12:continue
            m=TOP[chord(b,beat)][i];v=.34*LOUD[b]*(1+rng.normal(0,.12));t.lay(pluck(hz(m),2.4,t60=2.8,th=.75,pos=.11,soft=4200,noise=.8,vel=v,off=1.9),_t(b*4+beat)+hum(.007))
    STR=[(0,1,.95),(1,1,.72),(1.5,-1,.45),(2.5,-1,.5),(3,1,.8),(3.5,-1,.42)]
    for b in range(32,40):
        for beat,di,v in STR:
            c=CH[chord(b,beat)];o=[(s,OPEN[s]+f) for s,f in enumerate(c) if f is not None and s>0][::di]
            for k,(s,m) in enumerate(o):t.lay(pluck(hz(m+12 if s<2 else m),1.6,t60=2.2,th=.6,pos=.13,soft=3600,noise=1.0,vel=.30*v*(1-.05*k),off=.95),_t(b*4+beat)+k*.011+hum(.004))
    g=(t.b[0]+t.b[1])/2.4;B=body('guitar',29);return hp(np.stack([conv(g,B[0]),conv(g,B[1])])[:,:len(g)],180)
# ---------- upright bass
ROOT=dict(E=40,A=33,Gsm=32,B=35,Csm=37,D=38,Alow=33)
def bass():
    seed(6);t=Track(LEN)
    for b in range(12,55):
        r=ROOT[chord(b,0)];r2=ROOT[chord(b,2)];nx=ROOT[chord(b+1,0)] if b+1<BARS else 40;big=b>=16 and b<46
        hits=[(0,r,1.45,1.0)]+([(1.5,r+7 if r<38 else r-5,.45,.62),(2,r2,1.3,.85)] if big else [(2,r2,1.6,.7)])
        if big and nx!=r2 and b%2==1:hits.append((3.5,nx+(-1 if nx>r2 else 2 if nx!=40 else -1),.45,.66))
        if 32<=b<40:hits.append((3,r2+12,.4,.55))
        for beat,m,du,v in hits:
            v*=.9*LOUD[b]*(1+rng.normal(0,.05));x=pluck(hz(m),du*BEAT+.5,t60=2.4,th=.09,pos=.27,soft=620+500*v,noise=1.6,vel=v,off=du*BEAT*.93);t.lay(x,_t(b*4+beat)+.008+hum(.005))
    t.lay(pluck(hz(28),6,t60=5,th=.09,pos=.3,soft=600,noise=1,vel=.7),_t(55*4)+.02)
    g=(t.b[0]+t.b[1])/2.4;B=body('bass');x=np.stack([conv(g,B[0]),conv(g,B[1])])[:,:len(g)];x=x*.3+.7*x.mean(0);x=hp(x,34);x=x/np.abs(x).max();L=x[0].copy();R=x[1].copy();V.comp(fp(L),fp(R),len(L),-19,4,.012,.16,4);x=np.stack([L,R]);x=tape(x/np.abs(x).max()*1.1,1.4);return peak(x,700,2.5,.8)
# ---------- brushes, a soft kick, a hand on the guitar box, toms
def noise_hit(f,q,dec,amp,n=None,att=.002):
    n=int((dec*7+att)*SR);t=np.arange(n)/SR;return wash(f,amp*np.minimum(1,t/att)*np.exp(-t/dec),q)
def kick(v=1,f0=47,sweep=62,dec=.15):
    n=int(.7*SR);t=np.arange(n)/SR;ph=2*np.pi*np.cumsum(f0+sweep*np.exp(-t/.016))/SR;x=np.sin(ph)*np.exp(-t/dec)*np.minimum(1,t/.0015);return (x*v+lp(noise_hit(900,.8,.007,.35*v),1800)[:n].sum()*0+np.pad(lp(noise_hit(900,.8,.007,.5*v),1800),(0,max(0,n)))[:n]).astype(np.float32)
def tom(m,v=1):
    n=int(1.4*SR);t=np.arange(n)/SR;f=hz(m);ph=2*np.pi*np.cumsum(f*(1+.22*np.exp(-t/.03)))/SR;x=np.sin(ph)*np.exp(-t/.26)+.4*np.sin(ph*1.59)*np.exp(-t/.12)+.2*np.sin(ph*2.14)*np.exp(-t/.08);k=lp(noise_hit(1400,.7,.02,.5),3000);x[:min(n,len(k))]+=k[:n];return (x*np.minimum(1,t/.001)*v).astype(np.float32)
def brush(v=1):
    a=noise_hit(3300,.6,.045*(1+.2*rng.standard_normal()),.9*v);b=noise_hit(7200,.7,.03,.5*v);c=modes(.3,[188,331,412],[.30*v,.16*v,.08*v],[.10,.07,.05],burst=.002,soft=2500);n=max(map(len,(a,b,c)));o=zz(n);o[:len(a)]+=a;o[:len(b)]+=b;o[:len(c)]+=c;return o
def knock(v=1):return modes(.5,[92,131,204,287,421,560],np.array([1,.5,.6,.35,.2,.12])*v,[.16,.12,.09,.07,.05,.04],burst=.006,soft=900,noise=.35)
def cymbal(secs,rise,v=1):
    n=int(secs*SR);r=np.random.default_rng(4);f=np.sort(r.uniform(340,11000,110));a=r.uniform(.3,1,110)/np.sqrt(f/340);t=np.arange(n)/SR;x=np.zeros(n)
    for q,g in zip(f,a):x+=g*np.sin(2*np.pi*q*t+r.random()*6.3)*(1+.5*np.sin(2*np.pi*r.uniform(.5,7)*t+r.random()*6))
    e=np.where(t<rise,(t/rise)**2.6,.75*np.exp(-(t-rise)/(secs-rise)*4.2)+.25*np.exp(-(t-rise)/.09));br=np.clip(t/rise,0,1);y=x/110;y=y*.5+wash(6500,np.full(n,.22),.6);y=y*(1-br*.0);return hp((y*e*v).astype(np.float32),420)
def kit():
    seed(8);t=Track(LEN)
    for b in range(8,56):
        L=LOUD[b]
        if 8<=b<16:
            for beat in(1,3):t.lay(knock(.42*L),_t(b*4+beat)+.006+hum(),p=-.15)
        if 12<=b<48:
            n=int(4*BEAT*SR);u=np.arange(n)/SR/BEAT;sw=.028*L*(.35+.65*np.clip(np.sin(np.pi*(u%2-.45)/1.35),0,1)**1.6);t.lay(wash(3900+900*np.sin(np.pi*u),sw,.55),_t(b*4),p=.18)
        if 16<=b<48:
            for beat,v in[(0,1),(2,.86)]+([(1.5,.5)] if b%2 else [(3.5,.42)]):t.lay(kick(.62*v*L),_t(b*4+beat)+.004+hum(.004))
            for beat,v in[(1,1),(3,1.04)]+([(2.75,.22)] if b%4==1 else [(1.75,.2),(3.75,.26)] if b%4==3 else []):t.lay(brush(.36*v*L),_t(b*4+beat)+.007+hum(.005),p=.12)
        if 20<=b<48:
            for q in range(8):
                v=(.5 if q%2 else .26)*(1.25 if q in(3,7) else 1);t.lay(noise_hit(6800,.9,.022,.085*v*L,att=.012),_t(b*4+q/2)-.010+hum(.004),p=.42)
        if 32<=b<40:
            for beat in(0,1,2,3):t.lay(knock(.50*L),_t(b*4+beat)+.002+hum(.004),p=-.3)
    for k in range(12):t.lay(tom([45,45,43,43,41,41,40,40,38,38,40,41][k],.16+.036*k),_t(30*4+1+k*.25)+hum(.004),p=-.35+.06*k)
    r=_t(32*4)-_t(30*4+.5);t.lay(cymbal(r+5.2,r,.80),_t(30*4+.5),p=.2);t.lay(cymbal(6.4,2.2,.40),_t(40*4)-2.2,p=-.25);t.lay(cymbal(7,2.6,.30),_t(55*4)-2.6,p=.1);return t.b
# ---------- organ: three drawbars and a slow turning speaker
VO=dict(E=[52,59,64,68],A=[52,57,61,64],Gsm=[51,56,59,63],B=[54,59,63,66],Csm=[52,56,61,64],D=[50,57,62,66],Alow=[52,57,61,64])
def organ(a=4,b_=52,lv=1.0):
    n=int(LEN*SR);t=np.arange(n)/SR;out=np.zeros((2,n),np.float32);segs=[]
    for b in range(a,b_):
        for h in(0,2):
            c=chord(b,h)
            if segs and segs[-1][0]==c:segs[-1][2]=_t(b*4+h+2)
            else:segs.append([c,_t(b*4+h),_t(b*4+h+2)])
    dry=np.zeros(n)
    for c,t0,t1 in segs:
        i=int((t0-.02)*SR);j=min(n,int((t1+.12)*SR));u=t[i:j]-t0;e=np.clip((u+.02)/.09,0,1)*np.clip((t1+.12-t0-u)/.14,0,1);x=np.zeros(j-i)
        for k,m in enumerate(VO[c]):
            for h,g in((.5,.55),(1,1),(1.5,.28),(2,.42),(3,.10),(4,.07)):x+=g*np.sin(2*np.pi*hz(m)*h*t[i:j]+k*1.7+h)
        dry[i:j]+=x*e
    sw=np.interp(t,[_t(q*4) for q in(4,8,16,24,31,33,40,47,52)],[.0,.55,.62,.7,1,1,.85,.6,.0])*(1+.10*np.sin(2*np.pi*t/(8*BEAT)));dry=dry*sw*.05
    for e in range(2):ph=2*np.pi*.82*t+e*1.6;dl=(np.sin(ph)*.00042+.0006)*SR;k=np.arange(n)-dl;k=np.clip(k,0,n-1);out[e]=np.interp(k,np.arange(n),dry)*(1+.16*np.sin(ph+.7))
    return lp(hp(out,110),3600)*lv
# ---------- one line at a time: whistle, steel, cello
def line(notes,glide=.07,swell=.10,vibc=22,vibr=5.4,gap=.93,sd=2):
    """notes: (start seconds, length seconds, midi, loudness). Gives back pitch and loudness for every sample."""
    r=np.random.default_rng(sd);n=int(LEN*SR);f=np.full(n,440.,np.float32);a=np.zeros(n,np.float32);prev=None;ends=0
    for k,(t0,du,m,v) in enumerate(notes):
        i=int(t0*SR);legato=prev is not None and t0-ends<.09;e=t0+du*(1 if k+1<len(notes) and notes[k+1][0]-(t0+du)<.03 else gap);j=min(n,int(e*SR)+int(.16*SR));u=np.arange(j-i)/SR
        bend=np.where(u<glide,(1-(.5-.5*np.cos(np.pi*np.clip(u/glide,0,1)))),0)*((prev-m)*100 if legato else -r.uniform(35,80));vd=vibc*np.clip((u-.22)/.45,0,1)*min(1,du/.7);cents=bend+vd*np.sin(2*np.pi*vibr*(1+.05*np.sin(1.3*u))*u+r.random())+6*np.sin(2*np.pi*.4*u+r.random()*6);f[i:j]=hz(m)*2**(cents/1200)
        at=swell*(.55 if legato else 1);en=np.clip(u/at,0,1);en=en*en*(3-2*en);L=e-t0;rl=np.clip((L+.05-u)/.11,0,1);sh=.84+.16*np.sin(np.pi*np.clip(u/max(L,.01),0,1));q=v*(en if not legato else .62+.38*en)*rl*sh
        a[i:j]=np.maximum(a[i:j],q) if legato else q;prev=m;ends=t0+du
    k=int(.004*SR);a=np.convolve(a,np.ones(k)/k,'same').astype(np.float32);return f,a
def tune(bar,rows,up=0,v=1.0,late=.012,skip=()):
    out=[]
    for i,row in enumerate(rows):
        for beat,m,du in row:
            if (i,beat) in skip:continue
            t=_t((bar+i)*4+beat);e=_t((bar+i)*4+beat+du);out.append((t+late+hum(.006),e-t,m+up,v*LOUD[min(BARS-1,bar+i)]*(1.06 if beat==0 else 1)*(1+.012*(m-68))))
    return out
def whistle_part():
    seed(12);n=tune(8,TUNE,12,.9)+tune(28,HIGH[4:],0,.75)+tune(40,[TUNE[0],TUNE[1]],12,.75)+tune(44,[TUNE[0],TUNE[1]],12,.62)
    end=[(_t(48*4)+.05,1.6*BEAT,80,.5),(_t(48*4+1.75),.6*BEAT,81,.48),(_t(48*4+2.5),1.5*BEAT,83,.52),(_t(49*4+.1),2.0*BEAT,85,.5),(_t(49*4+2.3),.8*BEAT,83,.42),(_t(49*4+3.2),3.4*BEAT,76,.40)];n=sorted(n+end);f,a=line(n,glide=.055,swell=.07,vibc=24,vibr=5.6,gap=.9,sd=3);o=zz(len(f));V.whistle(fp(o),len(f),fp(f),fp(a));return hp(o,420)
def steel_part():
    seed(14);ans=[[(2,71,.75),(2.75,73,.75),(3.5,76,1.4)],[(1,75,.75),(1.75,73,.6),(2.5,71,1.5)]];sw=[(_t(2*4+.5),3.2*BEAT,71,.5),(_t(3*4+.2),3.4*BEAT,73,.55),(_t(6*4+.3),3.3*BEAT,66,.5),(_t(7*4),3.6*BEAT,71,.45)]
    n=sw+tune(16,TUNE,0,.95)+tune(32,TUNE,0,.80)+tune(42,ans,0,.8)+tune(46,ans,-12,.65)+[(_t(50*4+1),2.8*BEAT,63,.4),(_t(51*4),3.6*BEAT,66,.42),(_t(53*4),3.6*BEAT,61,.4)];n=sorted(n)
    f,a=line(n,glide=.12,swell=.17,vibc=17,vibr=5.1,gap=.98,sd=5);h=zz(len(f))
    for t0,du,m,v in n:h[int(t0*SR)-int(.01*SR)]=1.0
    o=zz(len(f));V.slide(fp(o),len(f),fp(f),fp(a),fp(h),9,1.0,.13,2100);o=o*a;o=tape(o/np.abs(o).max(),1.3);o=peak(peak(hp(o,150),420,-3,1),1500,2.5,.8)
    t=np.arange(len(o))/SR;tr=1+.10*np.sin(2*np.pi*4.6*t);return np.stack([o*tr,np.roll(o,int(.011*SR))*(2-tr)*.8])
def section(parts,v,att,rel,br,vib,amp,width,sd):
    seed(sd);T_=Track(LEN)
    for t0,du,m,g in parts:
        n=int((du+rel+.25)*SR);L=zz(n);R=zz(n);V.bowed(fp(L),fp(R),n,hz(m),v,att,rel,int(du*SR),br,vib,amp*g,width);T_.lay(np.stack([L,R]),t0)
    return T_.b
def cello_part():
    n=tune(24,HIGH,-12,1.0)+tune(32,UNDER,0,.8)+tune(40,UNDER[:4],0,.62);x=section([(a-.03,b*.99,m,v) for a,b,m,v in n],3,.10,.18,2300,17,.5,.22,21);B=body('cello');y=np.stack([conv(x[0],B[0]),conv(x[1],B[1])])[:,:x.shape[1]];return .55*x+.45*y*np.sqrt((x**2).mean()/(y**2).mean())
def strings():
    p=[]
    for b in range(22,50):
        v=np.interp(b,[22,24,31,32,39,41,49],[.25,.5,.95,1,.95,.6,.3])
        for h in(0,2) if not isinstance(SONG[b],str) else(0,):
            du=(2 if not isinstance(SONG[b],str) else 4)*BEAT
            for m in VO[chord(b,h)][:3]:p.append((_t(b*4+h)-.06,du*.98,m,v*.55))
            if b>=24:p.append((_t(b*4+h)-.06,du*.98,VO[chord(b,h)][3]+(12 if 28<=b<44 else 0),v*.42))
    a=section(p,7,.34,.42,2500,11,.36,.85,23);hi=tune(28,HIGH[4:],0,.55)+tune(32,TUNE,12,.80)+tune(36,[],0);b=section([(x-.05,y*1.0,m,v) for x,y,m,v in hi],9,.10,.22,4200,15,.42,.7,24);return peak(a+b*1.05,420,-1.5,1)
def voices():
    seed(31);t=Track(LEN)
    for b in range(28,44):
        v=np.interp(b,[28,31,32,39,43],[.35,.9,1,.9,.3])
        for h in(0,2) if not isinstance(SONG[b],str) else(0,):
            du=(2 if not isinstance(SONG[b],str) else 4)*BEAT
            for m in VO[chord(b,h)][1:]:
                n=int((du+.9)*SR);L=zz(n);R=zz(n);V.choir(fp(L),fp(R),n,hz(m),5,.30,.5,int(du*SR),.2*v);t.lay(np.stack([L,R]),_t(b*4+h)-.08)
    return hp(t.b,180)
def bells():
    seed(33);t=Track(LEN)
    def ding(m,v):f=hz(m);return modes(2.6,[f,f*2.756,f*5.404,f*8.93],[v,v*.42,v*.16,v*.05],[2.2,1.0,.45,.2],burst=.0009,soft=7000,noise=.1)
    for i,row in enumerate(TUNE):
        for beat,m,du in row:
            if beat in(0,2,3.5):t.lay(ding(m+24,.10),_t((32+i)*4+beat)+hum(.005),p=.5*np.sin(i*2+beat))
    for b in range(4,8):t.lay(ding([88,92,95,83][b-4],.05),_t(b*4+2.5),p=.4)
    t.lay(ding(88,.05),_t(55*4+3.4),p=-.3);return t.b
