"""Corin's Suno take of the main theme, made ready for the game: python3 dev/sound/bring.py  -> sound/theme.m4a and sound/garage.m4a
It kept the key, the tempo, every chord and the tune, so it lines up with the score bar for bar. This gives it back its quiet start, tidies the very bottom,
keeps the new ending from being the loudest thing in it, and cuts the garage loop out of its first 24 bars. Put a new take in dev/sound/in/theme-suno.m4a and run it again."""
import subprocess,sys,json
from band import *
import theme as M
OUT=os.path.join(HERE,'..','..','sound');BAR=4*M.BEAT
def load(p):r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ar',str(SR),'-ac','2','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,'<f4').reshape(-1,2).T.copy()
def score():
    """My own rendering of the score, to measure against."""
    if not os.path.exists('/tmp/theme.npy'):import music;np.save('/tmp/theme.npy',music.the_theme())
    return np.load('/tmp/theme.npy')
def lift(x):
    """Every attack in every band, 375 looks a second."""
    import librosa
    S=librosa.power_to_db(librosa.feature.melspectrogram(y=x.mean(0),sr=SR,n_fft=1024,hop_length=128,n_mels=64,fmin=90,fmax=9000),top_db=70);f=np.maximum(0,S[:,3:]-S[:,:-3]).mean(0);f=np.convolve(np.pad(f,(3,0)),np.hanning(5)/2,'same');return np.maximum(0,f-np.convolve(f,np.ones(200)/200,'same'))
def lag(a,b,t,guess,w=8.,far=.16):
    """How much later b is than a just after time t, by sliding one pattern of attacks over the other."""
    q=SR/128;i=max(0,int(t*q));n=int(w*q);p=a[i:i+n];p=(p-p.mean())/p.std();best=(-9,0)
    for k in range(int((guess-far)*q),int((guess+far)*q)):
        v=b[max(0,i+k):max(0,i+k)+n]
        if i+k<0 or len(v)<n:continue
        best=max(best,(float((p*(v-v.mean())/(v.std()+1e-9)).mean()),k/q))
    return best
def env(x,s=6.):
    """Slow loudness, in dB."""
    y=np.sqrt(np.convolve((hp(x,120)**2).mean(0)[::480],np.hanning(int(s*100))/np.hanning(int(s*100)).sum(),'same')+1e-9);return 20*np.log10(y)
if __name__=='__main__':
    x=load(HERE+'/in/theme-suno.m4a');ref=score();A,B=lift(ref),lift(x);lines=[]
    g=.05
    for b in range(0,53,4):
        t=.12+b*BAR;c,k=lag(A,B,t,g);g=k if c>.25 else g;lines.append((b,t+g,c))
    print('   bar lines in the new take:',' '.join(f'{b+1}@{t:.2f}' for b,t,c in lines),'| least sure',round(min(c for _,_,c in lines),2))
    # the bottom: rumble under the lowest string goes, and the boom above it steps back
    y=hp(hp(x,34),34);y=shelf(y,78,-2.6,False);y=peak(y,250,-1.0,.9)
    # the shape: part of the way back to how the score breathes, moving slowly enough that nobody hears a hand on it
    E1,E2=env(ref),env(y);n=min(len(E1),len(E2));gain=np.zeros(len(E2));T=np.arange(len(E2))/100;d_=E1[:n]-E2[:n];d_=d_-np.median(d_[4000:12000]);gain[:n]=np.clip(d_*.62,-5,1.2);end=.12+56*BAR
    gain=np.where(T>end-9,np.interp(T,[end-9,end+3,end+30],[gain[int((end-9)*100)],-1.4,-2.4]),gain);k=np.hanning(700);k/=k.sum();gain=np.convolve(np.pad(gain,350,mode='edge'),k,'same')[350:-350];y=y*db(np.interp(np.arange(y.shape[1])/SR,T,gain)).astype(np.float32)
    def finish(y,to,top=.86):
        for _ in range(3):y=np.ascontiguousarray(y*db(to-lufs(y)),dtype=np.float32);L=y[0].copy();R=y[1].copy();V.limit(fp(L),fp(R),len(L),top);y=np.stack([L,R])
        return y
    z=finish(y,-16.);z[:,-int(1.2*SR):]*=np.cos(np.linspace(0,np.pi/2,int(1.2*SR)));save(OUT+'/theme.m4a',z,'176k');np.save('/tmp/theme-new.npy',z)
    for nm,q in(('score',ref),('as it came',x),('now',z)):print(f'   {nm:11s} {q.shape[1]/SR:6.1f} s  {lufs(q):6.1f} LUFS  peak {20*np.log10(np.abs(q).max()):5.1f}  every 12 s:',' '.join('%4.0f'%v for v in env(q)[600::1200]))
    # the garage: bars 1 to 24, round and round. Hands lift a moment early so the next chord never sneaks in, and the last one rings on over the seam
    a=lines[0][1];b=lines[6][1];pre=.030;EARLY=.125;n=int(round((b-a)*SR));i=int(round((a-pre)*SR));g=y[:,i:i+n].copy();u=n-int(EARLY*SR);f=int(.045*SR);g[:,:240]*=np.linspace(0,1,240)
    pick_=g[:,u-int(1.8*SR):u]*np.linspace(0,1,int(1.8*SR))**1.4;w=wet(np.concatenate([pick_,np.zeros((2,int(2.6*SR)),np.float32)],1),room(1.7,pre=.002,seedn=21))[:,int(1.8*SR):];w=lp(w,3600)*np.linspace(1,0,w.shape[1])**1.2
    last=np.sqrt((g[:,u-int(.4*SR):u]**2).mean());w=w*(last*.62/np.sqrt((w[:,:int(.08*SR)]**2).mean()+1e-12));w[:,:f]*=np.sin(np.linspace(0,np.pi/2,f))**2;g[:,u:u+f]*=np.cos(np.linspace(0,np.pi/2,f))**2;g[:,u+f:]=0;k=np.arange(w.shape[1]);np.add.at(g,(slice(None),(u+k)%n),w)
    g=shelf(g,4200,-3.2);g=finish(g,-20.,.7);p=int(.25*SR);save(OUT+'/garage.m4a',np.concatenate([g[:,-p:],g,g[:,:p]],1),'160k');np.save('/tmp/garage-new.npy',g);n=g.shape[1]
    r=lambda q:20*np.log10(np.sqrt((q**2).mean())+1e-9);print(f'   garage loop {n/SR:.7f} s = {n/SR/(24*BAR):.5f} of 24 bars, {lufs(g):.1f} LUFS, level in the 80 ms before the seam {r(g[:,-int(.08*SR):]):.0f} dB, after {r(g[:,:int(.08*SR)]):.0f} dB, step at the seam {np.abs(g[:,0]-g[:,-1]).max():.4f}')
    q=OUT+'/library.json';l=json.load(open(q)) if os.path.exists(q) else {};l.setdefault('music',{})['garage']=[.25,round(n/SR,7)];json.dump(l,open(q,'w'),separators=(',',':'))
