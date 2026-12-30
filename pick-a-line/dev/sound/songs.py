"""Corin's Suno takes of the score, made ready for the game: python3 dev/sound/songs.py NAME TAKE  -> sound/NAME.mp4, and score.js knows it's there
Only level, rumble and the ends are touched. An ending that rings out by itself is left to: only one that's still going when the file stops gets a real fade. When each one plays is in score.js. It measures the take against what the song was written to be, since nobody here can listen.
Run tools/ship.py after. The takes themselves aren't in the repository, they're 3 MB each. python3 dev/sound/songs.py by itself lists what's made and what isn't."""
import json,re,subprocess
from band import *
OUT=os.path.join(HERE,'..','..','sound');SCORE=os.path.join(HERE,'..','..','score.js')
# speed, key and length on the music page. a-day-off is Ledge Day there, and unfinished-tape is Forty Sheets. No speed means no beat
PLAN={'two-track':(84,'E major',210),'wet-road':(72,'C# minor',210),'third-gear':(112,'E major',180),'dash-lights':(82,'C# minor',210),'bench-light':(90,'E major',180),'dyno-day':(104,'E major',180),'long-draw':(88,'E major',150),'friday':(126,'E major',28),
 'high-water':(108,'C# minor',150),'overdue':(63,'C# minor',150),'crown-fire':(66,'G# phrygian',180),'slickrock':(88,'F# dorian',180),'white-season':(96,'E major',180),'high-side':(58,'A lydian',180),'whats-left':(54,'C# minor',150),'second-place':(140,'B mixolydian',150),'stuck':(76,'C# minor',120),
 'a-day-off':(78,'E major',150),'unfinished-tape':(70,'C# minor',150),'mile-0':(118,'E major',240),'the-float':(132,'F# dorian',180),'forty-below':(0,'C# minor',210),'town-hall':(114,'E major',150),'sheet-41':(72,'E major',240)}
# songs that go around instead of ending. Where in the take it goes back to, in seconds, how many bars later it leaves from, and the take's own speed. Found by looking for the two places most alike
ROUND={'dyno-day':(29.66,28,104.15)}
def load(p):r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ar',str(SR),'-ac','2','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,'<f4').reshape(-1,2).T.copy()
DB=lambda q:20*np.log10(np.sqrt((q**2).mean())+1e-9)
def made():return re.search(r"MADE=new Set\('([^']*)'",open(SCORE).read())[1].split()
def tempo(m,want):
    """Beats a minute, from how evenly the attacks come. A song can also be felt at half or twice that, so it answers with whichever is nearest the plan."""
    h=512;n=len(m)//h-3;S=np.stack([np.abs(np.fft.rfft(m[i*h:i*h+2048]*np.hanning(2048)))for i in range(n)]);e=np.maximum(0,np.diff(np.log1p(20*S),axis=0)).sum(1);e-=e.mean();k=1<<19;F=np.abs(np.fft.rfft(e*np.hanning(len(e)),k));f=np.fft.rfftfreq(k,h/SR)*60
    b=np.arange(50,170,.05);v=sum(np.interp(b*j,f,F)for j in(1,2,4));t=b[v.argmax()];return min((t*r for r in(.5,2/3,1,1.5,2)),key=lambda q:abs(q-want))
def notes(m):
    """How much of it is each of the twelve notes, and how much sits inside the seven the score uses: E F# G# A B C# D#."""
    n=1<<14;P=sum(np.abs(np.fft.rfft(m[i:i+n]*np.hanning(n)))for i in range(0,len(m)-n,n));f=np.fft.rfftfreq(n,1/SR);ok=(f>65)&(f<2000);c=np.bincount((np.round(69+12*np.log2(f[ok]/440)).astype(int))%12,P[ok]**2,12);c/=c.sum();N='C C# D D# E F F# G G# A A# B'.split()
    return ', '.join(f'{N[i]} {c[i]:.0%}'for i in np.argsort(-c)[:4]),c[[4,6,8,9,11,1,3]].sum()
def lap(y,a,bars,bpm):
    """Cut it off after so many bars and make the last one turn into the one before a, so going back to a is only the song carrying on. Lines the two places up by their attacks first."""
    e=np.abs(hp(y,1500)).mean(0);k=int(.002*SR);e=e[:len(e)//k*k].reshape(-1,k).mean(1);e=np.maximum(0,np.diff(np.convolve(np.log(e+1e-4),np.hanning(9)/4,'same')));bar=240/bpm;q=SR/k;i,w=int((a-bar)*q),int(2*bar*q);p=e[i:i+w];p=(p-p.mean())/p.std();best=(-9,0)
    for d in range(int((bars*bar-.06)*q),int((bars*bar+.06)*q)):v=e[i+d:i+d+w];best=max(best,(float((p*(v-v.mean())/v.std()).mean()),d))
    A,N,X=int(a*SR),best[1]*k,int(bar*SR);E=A+N;t=np.linspace(0,np.pi/2,X);was,then=y[:,E-X:E],y[:,A-X:A];up=DB(y[:,E-4*X:E])-DB(y[:,A:A+4*X]);z=y[:,:E+int(.3*SR)].copy()
    # if it left louder than it comes back, it eases down to that over the last four bars
    g=db(-up*np.linspace(0,1,4*X));z[:,E-4*X:E]*=g;z[:,E-X:E]=z[:,E-X:E]*np.cos(t)+then*np.sin(t);z[:,E:]=y[:,A:A+z.shape[1]-E]
    print(f'  goes around: {bars} bars, {N/SR:.3f} s, from {E/SR:.2f} back to {a:.2f}. The two places are {best[0]:.2f} alike and {up:+.1f} dB apart');return z,a,N/SR
def bring(n,take):
    bpm,key,secs=PLAN[n];x=load(take);tail=[round(DB(x[:,-int((s+1)*SR):x.shape[1]-int(s*SR)]))for s in(5,4,3,2,1,0)];last=DB(x[:,-int(.1*SR):]);m=x.mean(0)
    print(f'{n}: {x.shape[1]/SR:.1f} s (asked for {secs}), '+(f'{tempo(m,bpm):.1f} bpm (written at {bpm})'if bpm else'written with no beat'));top,inside=notes(m);print(f'  written in {key}. Loudest notes: {top}. {inside:.0%} of it is inside the score\'s seven notes');print('  every ten seconds, dB:',*[round(DB(x[:,i:i+10*SR]))for i in range(0,x.shape[1]-SR,10*SR)])
    y=hp(x,32);loud=np.abs(y).max(0)>.003;a=max(0,int(np.argmax(loud))-int(.03*SR));b=y.shape[1]-int(np.argmax(loud[::-1]));y=y[:,a:b]
    drop=max(DB(x[:,-int((k+1)*.1*SR):x.shape[1]-int(k*.1*SR)])for k in range(30))-last;fade=.4 if last<=-45 or drop>=16 else 1 if drop>=10 else 2.5;f=int(fade*SR);y[:,-f:]*=np.cos(np.linspace(0,np.pi/2,f));y[:,:240]*=np.linspace(0,1,240);way=None
    if n in ROUND:q=ROUND[n];y,*way=lap(y,q[0]-a/SR,*q[1:])
    for _ in range(3):y=np.ascontiguousarray(y*db(-18.-lufs(y)),dtype=np.float32);L,R=y[0].copy(),y[1].copy();V.limit(fp(L),fp(R),len(L),.8);y=np.stack([L,R])
    p=f'{OUT}/{n}.mp4';save(p,y,'128k');q=OUT+'/library.json';l=json.load(open(q));l['music'].pop(n,None);l['music'].update({n:[round(v,5)for v in way]}if way else{});json.dump(l,open(q,'w'),separators=(',',':'));print(f'  in the game: {y.shape[1]/SR:.1f} s, {lufs(y):.1f} LUFS, {os.path.getsize(p)/1e6:.1f} MB. Last six seconds of the take {tail} dB, last tenth {last:.0f}'+f', {drop:.0f} under the last loud bit. Faded over {fade} s'+(', because it was still going'if fade>1 else''))
    if n not in made():s=open(SCORE).read();open(SCORE,'w').write(re.sub(r"(MADE=new Set\('[^']*)'",lambda q:q[1]+' '+n+"'",s,count=1))
if len(sys.argv)==3 and sys.argv[1]in PLAN:bring(*sys.argv[1:])
else:
    for n,(b,k,s)in PLAN.items():print('made 'if n in made()else'  -  ',f'{n:16s}',f'{b} bpm'if b else'no beat',k,f'{s//60}:{s%60:02d}')
