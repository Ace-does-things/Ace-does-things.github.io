"""Puts the players in a room, sets who's loud, and measures the result."""
import sys
from band import *
import theme as M
STEMS=dict( # loudness, how much room, left to right, and a little shaping
  guitar=(-21.0,-14,-.10,lambda x:peak(x,320,-1.5,1)),
  chime=(-27.5,-10,.45,lambda x:hp(x,240)),
  bass=(-20.0,-26,0,lambda x:peak(lp(x,4200),95,1.5,.9)),
  kit=(-24.5,-13,.05,lambda x:shelf(x,7500,1.5)),
  organ=(-29.0,-14,-.05,lambda x:x),
  whistle_part=(-18.6,-8,.0,lambda x:peak(x,2600,-2,1)),
  steel_part=(-18.4,-9,.18,lambda x:lp(x,6500)),
  cello_part=(-18.6,-11,-.22,lambda x:hp(peak(x,300,-1.5,1),85)),
  strings=(-21.6,-9,0,lambda x:peak(hp(x,120),1000,-2,.8)),
  voices=(-28.5,-6,0,lambda x:x),
  bells=(-32.0,-5,0,lambda x:x))
OCT=[31.5,63,125,250,500,1000,2000,4000,8000,16000]
def octaves(x):
    m=x.mean(0) if x.ndim==2 else x;S=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/SR);v=np.array([S[(f>=c/2**.5)&(f<c*2**.5)].sum()+1e-20 for c in OCT]);v=10*np.log10(v);return v-v.max()
def balance(x,p):
    a=np.clip(1-p,0,1) if p>0 else 1;b=np.clip(1+p,0,1) if p<0 else 1;return np.stack([x[0]*a+x[1]*0,x[1]*b])
def master(x,target=-16.0,ceil_=.86,warm=.55):
    x=hp(x,27).copy();x=x/np.abs(x).max()*.9;g=db(-20-lufs(x));x=np.ascontiguousarray(x*g,dtype=np.float32);V.comp(fp(x[0]),fp(x[1]),x.shape[1],-20,1.7,.03,.28,5)
    x=tape(x/ .9,warm)*.9 if warm else x;x=shelf(x,11000,-1.2);x=shelf(x,120,.8,False)
    for _ in range(3):
        x=np.ascontiguousarray(x*db(target-lufs(x)),dtype=np.float32);L=x[0].copy();R=x[1].copy();V.limit(fp(L),fp(R),len(L),ceil_);x=np.stack([L,R])
    return x
# a hand on the faders: who steps back when somebody else steps up. (bar, dB) pairs
RIDE=dict(guitar=[(0,1),(15,.5),(16,-1.5),(30,-2),(40,-2),(47,-.5),(49,1),(56,1)],chime=[(16,0),(56,0)],steel_part=[(0,-4),(15,-4),(16,0),(31,0),(32,-2.5),(40,-1),(56,-3)],whistle_part=[(0,-3.6),(26,-3),(28,-4),(39,-4),(40,-3),(47,-3),(48,-2),(56,-2)],strings=[(0,0),(28,0),(32,1.5),(40,0),(56,-1)],cello_part=[(0,0),(31,0),(32,-3),(56,-3)])
def desk(names,stems,ir,levels={},ride=True):
    dry=None;send=None;solo={}
    for k in names:
        lv,rv,p,fx=STEMS[k];lv=levels.get(k,lv);x=fx(stems[k]);x=x*db(lv-lufs(x))
        if ride and k in RIDE:q=RIDE[k];x=x*db(np.interp(np.arange(x.shape[1])/SR,[M._t(b*4) for b,_ in q],[v for _,v in q])).astype(np.float32)
        x=balance(x,p);solo[k]=x
        dry=x.copy() if dry is None else dry+x;send=x*db(rv) if send is None else send+x*db(rv)
    w=wet(hp(lp(send,7800),170),ir);return dry+w*1.25,solo
def report(x,name,every=None):
    print(f'{name}: {x.shape[1]/SR:.1f} s, {lufs(x):.1f} LUFS, peak {20*np.log10(np.abs(x).max()):.1f} dB, left/right match {np.corrcoef(x[0],x[1])[0,1]:.2f}, biggest jump {np.abs(np.diff(x[0])).max():.3f}')
    print('   by octave',' '.join(f'{int(c) if c>40 else 31}:{v:.0f}' for c,v in zip(OCT,octaves(x))))
    if every:print('   loudness through it',' '.join(f'{lufs(x[:,int(a*SR):int((a+every)*SR)]):.0f}' for a in np.arange(0,x.shape[1]/SR-every/2,every)))
if __name__=='__main__':
    ir=room(2.1,pre=.022,seedn=3);stems={k:np.load(f'/tmp/stem_{k}.npy') for k in STEMS}
    x,solo=desk(list(STEMS),stems,ir)
    for k,s in solo.items():print(f'{k:13s}',' '.join(f'{int(c) if c>40 else 31}:{v:.0f}' for c,v in zip(OCT,octaves(s))))
    fade=np.ones(x.shape[1],np.float32);n=int(3.2*SR);fade[-n:]=np.cos(np.linspace(0,np.pi/2,n))**1.3;x=x*fade;y=master(x);np.save('/tmp/theme.npy',y);report(y,'theme',8*4*M.BEAT)
    # can you hear the tune? lead against everything else, where the lead plays, in the band where tunes live
    LEADS=('whistle_part','steel_part','cello_part','strings');acc,_=desk([k for k in STEMS if k not in LEADS],stems,ir);lead,_=desk(LEADS,stems,ir)
    for a,b,nm in[(8,16,'whistle'),(16,24,'steel'),(24,32,'cello'),(32,40,'everybody'),(40,48,'answering'),(48,56,'going home')]:
        i,j=int(M._t(a*4)*SR),int(M._t(b*4)*SR);p=bp(lead[:,i:j],1100,.5);q=bp(acc[:,i:j],1100,.5);print(f'   {nm:11s} lead over band {10*np.log10((p**2).mean()/(q**2).mean()):+.1f} dB, whole section {lufs(y[:,i:j]):.1f} LUFS')
