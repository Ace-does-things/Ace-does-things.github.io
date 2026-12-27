"""Teaches the little network in guess.js what the simulator says.   python3 learn.py DIR [hidden] [passes] [--write]
DIR has x.f32, y.f32 and g.i32: what each engine was at each speed (Guess.feat), what the simulator made of it (lb-ft a litre, log of peak psi, psi of boost), and which
engine it was. feats.cjs writes those from the simulator's answers, gen.cjs makes up the engines, Sample.cs runs them. All of them are in learn/."""
import numpy as np,sys,json,time,base64,pathlib,re
A=[a for a in sys.argv[1:] if not a.startswith('--')];WRITE='--write' in sys.argv;d=pathlib.Path(A[0]);H=int(A[1]) if len(A)>1 else 64;EP=int(A[2]) if len(A)>2 else 300
rng=np.random.default_rng(1);g=np.fromfile(d/'g.i32',np.int32);X=np.fromfile(d/'x.f32',np.float32).reshape(len(g),-1);Y=np.fromfile(d/'y.f32',np.float32).reshape(len(g),3)
ids=np.unique(g);rng.shuffle(ids);te=np.isin(g,ids[:max(40,len(ids)//(25 if WRITE else 8))]);tr=~te
mu=X[tr].mean(0);sd=X[tr].std(0)+1e-6;Z=np.clip((X-mu)/sd,-6,6).astype(np.float32);T=Y.copy();T[:,2]=np.arcsinh(Y[:,2]/3);ym=T[tr].mean(0);ys=T[tr].std(0);T=((T-ym)/ys).astype(np.float32)
# a weak engine that's off by ten matters more than a strong one that is
w=np.ones_like(T);w[:,0]=1.6*np.clip(75/(np.abs(Y[:,0])+25),.45,2.2);w[:,2]=.7
nf=X.shape[1];S=lambda a,b:(rng.standard_normal((a,b))*np.sqrt(1/a)).astype(np.float32);P=[S(nf,H),np.zeros(H,np.float32),S(H,H),np.zeros(H,np.float32),S(H,3)*.3,np.zeros(3,np.float32)];M=[np.zeros_like(p) for p in P];V=[np.zeros_like(p) for p in P];E=[p.copy() for p in P]
sg=lambda x:1/(1+np.exp(-np.clip(x,-30,30)))
def fwd(P,x):
    a=x@P[0]+P[1];s1=sg(a);h=a*s1;b=h@P[2]+P[3];s2=sg(b);k=b*s2;return a,s1,h,b,s2,k,k@P[4]+P[5]
def score(P,m):
    o=fwd(P,Z[m])[-1]*ys+ym;y=Y[m];r=np.abs(o[:,0]-y[:,0])/np.maximum(25,np.abs(y[:,0]));pk=np.abs(np.exp(o[:,1])/np.exp(y[:,1])-1);q=y[:,2]>.5;bo=np.abs(np.sinh(o[:,2])*3-y[:,2])[q];return f'torque {np.median(r)*100:.1f}% (90th {np.percentile(r,90)*100:.1f}%)  pressure {np.median(pk)*100:.1f}% ({np.percentile(pk,90)*100:.1f}%)  boost {np.median(bo):.2f} ({np.percentile(bo,90):.2f}) psi'
idx=np.where(tr)[0];B=128;n=0;t0=time.time();L2=3e-4
for ep in range(EP):
    rng.shuffle(idx);lr=3e-3*.5*(1+np.cos(np.pi*ep/EP))+2e-5
    for i in range(0,len(idx)-B+1,B):
        j=idx[i:i+B];x=Z[j];a,s1,h,b,s2,k,o=fwd(P,x);e=o-T[j];hub=np.clip(e,-.6,.6)*w[j]/B
        g5=hub.sum(0);g4=k.T@hub;db=(hub@P[4].T)*(s2+b*s2*(1-s2));g3=db.sum(0);g2=h.T@db;da=(db@P[2].T)*(s1+a*s1*(1-s1));g1=da.sum(0);g0=x.T@da;n+=1
        for q,(p,gr) in enumerate(zip(P,[g0,g1,g2,g3,g4,g5])):
            if q%2==0:gr=gr+L2*p
            M[q]+=.1*(gr-M[q]);V[q]+=.001*(gr*gr-V[q]);p-=lr*(M[q]/(1-.9**n))/(np.sqrt(V[q]/(1-.999**n))+1e-8);E[q]+=(p-E[q])*(.003 if n>300 else 1)
    if ep%max(1,EP//5)==0 or ep==EP-1:print(ep,f'{time.time()-t0:.0f}s','ones it never saw:',score(E,te),flush=True)
print('ones it learned from:',score(E,tr))
if WRITE:
    q=lambda a:(lambda k:(np.round(a.ravel()/k).astype('<i2'),float(f'{k:.6g}')))(max(1e-12,float(np.abs(a).max())/32000));m,mk=q(mu);s,sk=q(sd);Q=[q(p) for p in E];head=[H,[nf,mk,sk],[float(f'{v:.6g}') for v in ym],[float(f'{v:.6g}') for v in ys],[[len(a),k] for a,k in Q]]
    f=pathlib.Path(__file__).resolve().parents[2]/'guess.js';t=f.read_text();b=base64.b64encode(b''.join(a.tobytes() for a in[m,s]+[a for a,_ in Q])).decode();t,c=re.subn(r'/\*net\*/.*?/\*net\*/',lambda _:'/*net*/'+json.dumps([head,b],separators=(',',':'))+'/*net*/',t,flags=re.S);assert c==1;f.write_text(t);print('written',len(b)//1024,'KB')
