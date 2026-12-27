"""Corin's Suno takes of the driving score, made ready for the game: python3 dev/sound/songs.py  -> sound/<name>.mp4
Only level, rumble and the ends are touched. When each one plays is in score.js. Put a new take in dev/sound/in/<name>-suno.m4a and run it again."""
import subprocess
from band import *
OUT=os.path.join(HERE,'..','..','sound')
def load(p):r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ar',str(SR),'-ac','2','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,'<f4').reshape(-1,2).T.copy()
DB=lambda q:20*np.log10(np.sqrt((q**2).mean())+1e-9)
for n in('third-gear','a-day-off','unfinished-tape'):
    x=load(f'{HERE}/in/{n}-suno.m4a');tail=[round(DB(x[:,-int((s+1)*SR):x.shape[1]-int(s*SR)])) for s in(5,4,3,2,1,0)];last=DB(x[:,-int(.1*SR):])
    y=hp(x,32)
    loud=np.abs(y).max(0)>.003;a=max(0,int(np.argmax(loud))-int(.03*SR));b=y.shape[1]-int(np.argmax(loud[::-1]));y=y[:,a:b]
    f=int((2.5 if last>-45 else .4)*SR);y[:,-f:]*=np.cos(np.linspace(0,np.pi/2,f));y[:,:240]*=np.linspace(0,1,240)
    for _ in range(3):y=np.ascontiguousarray(y*db(-18.-lufs(y)),dtype=np.float32);L,R=y[0].copy(),y[1].copy();V.limit(fp(L),fp(R),len(L),.8);y=np.stack([L,R])
    p=f'{OUT}/{n}.mp4';save(p,y,'144k');print(f'{n:16s} {y.shape[1]/SR:6.1f} s  {lufs(y):.1f} LUFS  {os.path.getsize(p)/1e6:.1f} MB  last six seconds {tail} dB, last tenth {last:.0f}')
