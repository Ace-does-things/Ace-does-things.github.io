"""Corin's Suno take of "The North Line", made ready for the opening film: python3 dev/sound/bring_northline.py  -> film/music.mp4
It kept the key and every bar of the score, so this only has to put it on the cuts. It ran a tenth of a second late at the start and a tenth early by the title,
so it plays in two pieces, each at one steady speed a hair off the original (3 cents, then 16), with the join hidden in the silence when the tree comes down.
Put a new take in dev/sound/in/northline-suno.m4a, measure where its bars start, and change PARTS."""
import subprocess
from band import *
from scipy.signal import resample_poly
LEN=72.5
# film seconds from, to, and which two moments in the take land on which two moments in the film
PARTS=[(0,50.66,(0,.115),(48,48.055)),(50.985,LEN,(51,51.0),(63,62.892))]
def load(p):r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ar',str(SR),'-ac','2','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,'<f4').reshape(-1,2).T.copy()
def at(up,t):
    """The take at any moment, read off a copy with four times the detail so nothing goes dull."""
    q=np.clip(t*SR*4,0,up.shape[1]-2);i=q.astype(np.int64);f=(q-i).astype(np.float32);return up[:,i]*(1-f)+up[:,i+1]*f
if __name__=='__main__':
    x=load(HERE+'/in/northline-suno.m4a')[:,:int(76*SR)];up=resample_poly(x,4,1,axis=1).astype(np.float32);n=int(LEN*SR);T=np.arange(n)/SR;y=np.zeros((2,n),np.float32);dry=np.zeros_like(y)
    for a,b,(f0,t0),(f1,t1) in PARTS:
        i,j=int(a*SR),min(n,int(b*SR));t=t0+(T[i:j]-f0)*(t1-t0)/(f1-f0);p=at(up,t);k=int(.006*SR);p[:,:k]*=np.linspace(0,1,k);k=int((.05 if b<LEN else .01)*SR);p[:,-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2;y[:,i:j]+=p;print(f'   {a} to {b}: {1200*np.log2((t1-t0)/(f1-f0)):+.1f} cents')
    # everything stops when the tree lands, and what's left is the room
    e=int(50.66*SR);s=y[:,e-int(1.1*SR):e]*np.linspace(0,1,int(1.1*SR))**2;tail=wet(np.pad(s,((0,0),(0,int(3.2*SR)))).astype(np.float32),room(2.6,pre=.01,seedn=4));tail=tail[:,s.shape[1]:];y[:,e:e+tail.shape[1]]+=.5*tail[:,:n-e]*np.minimum(1,np.arange(tail.shape[1])/200)
    # the ice is the quiet part, and the title is the big one. The take keeps them closer together than the picture does
    g=np.interp(T,[0,50.9,51,51.6,58.5,62.7,62.9,65,66.5],[0,0,-1.2,-3.2,-2.6,-.6,1.2,1.0,0]);y=y*db(g).astype(np.float32)
    # it carries on into another verse from here, so it leaves while the picture does
    y*=np.where(T<66.2,1,np.cos(np.clip((T-66.2)/(LEN-.3-66.2),0,1)*np.pi/2)**1.6).astype(np.float32);y=hp(y,30)
    for _ in range(3):y=np.ascontiguousarray(y*db(-15.5-lufs(y)),dtype=np.float32);L=y[0].copy();R=y[1].copy();V.limit(fp(L),fp(R),n,.84);y=np.stack([L,R])
    np.save('/tmp/northline-take.npy',y);save(HERE+'/../../film/music.mp4',y,'176k');print('music',round(n/SR,1),'s',round(lufs(y),1),'LUFS, peak',round(float(20*np.log10(abs(y).max())),1),'dB')
