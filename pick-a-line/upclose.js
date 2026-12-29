/* Up close.
   From the road, a tree made of folded leaves on a plain pole is all the tree you need. Fly the camera into it and it isn't.
   So whatever's within a few steps of the camera gets a finer cut of itself. First boughs turn into sprays and poles grow bark, then the sprays grow needles.

   It goes bough by bough, not tree by tree. Each one asks how far off the camera is and takes the plain cut or the fine one, and in between
   it goes by the same pattern of holes that clears a tree from in front of your rig. The plain one leaves exactly the holes the fine one fills.
   So it costs what's near you and no more, there's nothing to put back when you leave, and with nothing near it doesn't draw at all. */
"use strict";
const Upclose=(()=>{
/* By the Trees setting: how many metres off a bough turns into its first step, the same for the closest one, and the most boughs each will draw.
   Any more than that around you and the line gets pulled in closer until they fit */
const WOOD=[{far:2.8,top:0,most:90,best:0},{far:3.8,top:1.5,most:150,best:20},{far:4.8,top:2.1,most:230,best:40},{far:5.6,top:2.5,most:300,best:56}],SOFT=.3;
const HOLES='float holes(){vec2 q=mod(floor(gl_FragCoord.xy),4.);return fract((q.x*5.+q.y*3.+floor(q.x*.5)*2.+floor(q.y*.5)*7.)/16.)+.03;}\n';

/* ---------- cutting shapes ----------
   Every corner says how light it is (0 the dark of its color, 1 the light of it), how much shade it sits in, and what it's made of: 0 leaf, 1 wood, 2 whatever's growing on it, moss or snow.
   Every triangle says which twig it moves with, and which step it's for: 0 both, 1 only the first, 2 only the closest, 3 the trunk up inside the crown, that the plain cut hasn't got */
class Cut{
  constructor(){this.p=[];this.c=[];this.r=[];this.o={}}
  // in:  a spot behind it, so it faces away from there. Without one it faces up
  tri(a,b,d,A,B,D,from){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,ok=from?nx*(a[0]-from[0])+ny*(a[1]-from[1])+nz*(a[2]-from[2])>0:ny>=0;if(!ok){let t=b;b=d;d=t;t=B;B=D;D=t}
    const o=this.o,m=o.made||0;this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],d[0],d[1],d[2]);for(const q of[A,B,D])this.c.push(q[0],q[2]??m,q[1]);for(let i=0;i<3;i++)this.r.push(o.x0||0,o.id||0,o.step||0)}
  quad(a,b,c,d,A,B,D,E,from){this.tri(a,b,c,A,B,D,from);this.tri(a,c,d,A,D,E,from)}
  shape(){const g=tri3(this.p);g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('root',new T.Float32BufferAttribute(this.r,3));return weld(g)}
}

/* ---------- boughs ----------
   Cut lying flat on the table: x runs out along one from the trunk (0) to the tip (1), y is up, z is across. Bending it, letting it droop and hanging it on a tree is the shader's job.
   The twigs are the same ones at every step, so a twig stays the same twig as you close in on it */
const HALF_=.3,lay=p=>[p[0],p[1],p[2]/HALF_];
const twigs=(n,len=.37)=>{const l=[];for(let i=0;i<n;i++)for(const s of[1,-1]){const u=(i+(s>0?.42:0)+.3*h2(i,s+3))/n,a=(60-24*u+8*(h2(i,s+5)-.5))*PI/180;l.push({x0:.09+.82*u,L:len*Math.min(1,.46+1.9*u)*(1.10-.80*u)*(.88+.24*h2(i,s+7)),c:Math.cos(a),d:Math.sin(a)*s,id:l.length+1,up:.10*(h2(i,s+9)-.4)})}l.push({x0:.88,L:len*.35,c:1,d:0,id:l.length+1,up:.02});return l};
// a spot q of the way along a twig, and one off to the side of a spot: f forward, w across, y up
const rib=(t,q)=>[t.x0+t.c*t.L*q,t.L*(.07*Math.sin(q*2.7)-.05*q*q+t.up*q),t.d*t.L*q],aside=(p,t,f,w,y=0)=>[p[0]+t.c*f-t.d*w,p[1]+y,p[2]+t.d*f+t.c*w];
const stem=(C,r0=.0105,r1=.002,end=.95,n=3)=>{C.o={made:1};const R=[];for(let i=0;i<=n;i++){const x=end*i/n,r=lerp(r0,r1,i/n);R.push([0,1,2].map(k=>lay([x,Math.sin(k*TAU/3+PI/2)*r-.003,Math.cos(k*TAU/3+PI/2)*r])))}
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){const j=(k+1)%3,e=k===1?.62:1,v=[.36,e];C.quad(R[i][k],R[i][j],R[i+1][j],R[i+1][k],v,v,v,v,[end*(i+.5)/n,-.003,0])}};
// step one. Each twig is a little feather with a crease down it and a ragged edge, and there's one plain dark leaf under the lot of them so you don't see through
const feathers=(C,l,teeth=3,wide=.074)=>{C.o={step:1};{const B=lay([.07,-.012,0]),M=lay([.52,.004,0]),L=lay([.46,-.034,.205]),R=lay([.46,-.034,-.205]),E=lay([.96,-.012,0]),d=[.0,.60],e=[.12,.74],f=[.34,.86];C.tri(B,L,M,d,e,e);C.tri(L,E,M,e,f,e);C.tri(E,R,M,f,e,e);C.tri(R,B,M,e,d,e)}
  for(const t of l){const H=wide*(.70+.6*Math.min(1,t.L/.3)),k0=.84+.32*h2(t.id,1);C.o={x0:t.x0,id:t.id,step:1};
  for(let k=0;k<teeth;k++){const a=rib(t,k/teeth),b=rib(t,(k+1)/teeth),q=(k+.75)/teeth;for(const m of[1,-1]){const w=H*(.60+.60*Math.sin(Math.min(1,q)*2.4))*(.8+.4*h2(t.id,k,m+3)),tip=rib(t,(k+1.0+.4*h2(t.id,k,m+5))/teeth);C.tri(lay(a),lay(b),lay(aside(tip,t,0,m*w,-w*(.22+.3*h2(t.id,k,m+7)))),[.20+.16*q,.76*k0],[.34+.2*q,.88*k0],[.62+.42*q,1.03*k0])}}
  const e=rib(t,1-.62/teeth),f=rib(t,1.2);C.tri(lay(aside(e,t,0,H*.36,-H*.1)),lay(f),lay(aside(e,t,0,-H*.36,-H*.1)),[.45,.93*k0],[1.15,1.06*k0],[.45,.93*k0])}};
// step two. The same twigs with needles on them, standing off all around the top and sides like a bottle brush, and a ragged dark leaf down the middle of each one to hold them together
const needles=(C,l,each=13,long=.041)=>{for(const t of l){C.o={x0:t.x0,id:t.id,step:2};const n=Math.max(4,Math.round(each*t.L/.33)),k0=.84+.32*h2(t.id,1),G=t.L>.2?3:2;
  for(let k=0;k<G;k++){const a=rib(t,k/G),b=rib(t,(k+1)/G),q=(k+.7)/G;for(const m of[1,-1]){const w=.023*(.6+.6*Math.sin(Math.min(1,q)*2.4))*(.75+.5*h2(t.id,k,m+3)),tip=rib(t,(k+1.05+.3*h2(t.id,k,m+5))/G);C.tri(lay(a),lay(b),lay(aside(tip,t,0,m*w,-.008)),[.02,.62],[.10,.70],[.34+.2*q,.84*k0])}}
  for(let j=0;j<n*3;j++){const q=(j+.2+.6*h2(t.id,j,2))/(n*3),p=rib(t,q),g=long*(1.08-.42*q*q)*(.72+.5*h2(t.id,j,1)),v=((j*.382+h2(t.id,j,3)*.25)%1-.5)*3.9,f=.42+.5*h2(t.id,j,5),w=.0050,z=k0*(.88+.24*h2(t.id,j,4)),r=Math.sqrt(1-f*f),up=Math.cos(v);C.tri(lay(aside(p,t,-w,0)),lay(aside(p,t,w,0)),lay(aside(p,t,g*f,g*r*Math.sin(v),g*r*up)),[.2,(.66+.08*up)*z],[.25,(.70+.08*up)*z],[.70+.34*q+.12*up,(.98+.10*up)*z])}
  const f=rib(t,1);for(let j=0;j<3;j++){const v=j/3*TAU+.4;C.tri(lay(aside(f,t,0,.005)),lay(aside(f,t,0,-.005)),lay(aside(f,t,long*.95,Math.cos(v)*long*.36,Math.sin(v)*long*.36)),[.5,.9*k0],[.5,.9*k0],[1.25,1.1*k0])}}};
// snow lying on it: a pad on every twig and a line of them down the middle
const pads=(C,l)=>{const pad=(a,b,w,h)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],dx=b[0]-a[0],dz=b[2]-a[2],q=Math.hypot(dx,dz)||1,L=[m[0]-dz/q*w,m[1]+.002,m[2]+dx/q*w],R=[m[0]+dz/q*w,m[1]+.002,m[2]-dx/q*w],t=lay([m[0],m[1]+h,m[2]]),A=lay(a),B=lay(b),l_=lay(L),r=lay(R);C.tri(A,l_,t,[.35,1],[.5,1],[1,1]);C.tri(l_,B,t,[.5,1],[.7,1],[1,1]);C.tri(B,r,t,[.7,1],[.5,1],[1,1]);C.tri(r,A,t,[.5,1],[.35,1],[1,1])};
  for(const t of l){C.o={x0:t.x0,id:t.id,made:2};pad(rib(t,.04),rib(t,.97),.036*(.7+.6*Math.min(1,t.L/.3)),.02)}C.o={made:2};for(let i=0;i<5;i++)pad([.05+i*.17,.004,0],[.25+i*.175,.006,0],.034*(1-i*.13),.024)};
// a pine carries its needles in tufts at the ends of bare twigs
const tufts=(C,l,step,n,long,w)=>{for(const t of l){C.o={x0:t.x0,id:t.id};const a=rib(t,0),e=rib(t,1),k0=.86+.28*h2(t.id,1);if(step<2){C.o.made=1;for(const m of[1,-1])C.tri(lay(aside(a,t,0,.005*m)),lay(aside(a,t,0,0,.008)),lay(e),[.35,.9],[.35,1],[.35,1]);C.o.made=0}C.o.step=step;
  for(let j=0;j<n;j++){const u=(j+.5)/n,y=1-1.25*u,r=Math.sqrt(Math.max(0,1-y*y)),v=j*2.39996+t.id,q=[y,Math.sin(v)*r,Math.cos(v)*r],g=long*(.8+.4*h2(j,t.id)),at=rib(t,1-.34*u),k=k0*(.8+.35*h2(j,t.id,2)),b=[-q[2]*w,0,q[0]*w];C.tri(lay(aside(at,t,-b[0],-b[2])),lay(aside(at,t,b[0],b[2])),lay(aside(at,t,q[0]*g,q[2]*g,q[1]*g*.85+g*.18)),[.12,.7*k],[.16,.74*k],[.75+.4*y,1.04*k])}
  if(step>1){C.o.step=2;C.o.made=1;for(let j=0;j<4;j++){const v=j/4*TAU,x=(j+1)/4*TAU,s=.008;C.tri(lay(aside(e,t,0,Math.cos(v)*s,Math.sin(v)*s)),lay(aside(e,t,0,Math.cos(x)*s,Math.sin(x)*s)),lay(aside(e,t,.05,0,.01)),[1.1,1],[1.1,1],[1.6,1.1],lay(e))}}}};

/* ---------- trunks ----------
   S sides, every other one a ridge. The ridges wander as they climb, and break where the bark's cracked across. axis: where the middle of it is at some height, for the ones that lean and twist */
const pole=(C,{r,ys,S=16,deep=.13,cut=.12,wander=.8,twist=0,crack=.16,flare=.55,lobes=5,moss=0,seed=1,axis=()=>[0,0],tone=[.12,.9],jag=0,round=0,inside=9})=>{C.o={made:1};
  const wide=y=>{let i=0;while(i<r.length-2&&y>r[i+1][0])i++;return lerp(r[i][1],r[i+1][1],clamp((y-r[i][0])/(r[i+1][0]-r[i][0]),0,1))};
  const ring=ys.map((y,j)=>{const[ax,az]=axis(y),w=wide(y),l=[];for(let i=0;i<S;i++){const up=i%2===0,a=(i+(up?0:.9*(h2(i,seed)-.5))+wander*2*(vn(y*16,seed*3.1+i*.21)-.5))/S*TAU+twist*y,brk=up&&h2(i,j,seed)<crack&&j>0&&j<ys.length-1,rough=.55+.9*vn(y*26,i*3.7+seed),q=w*(1+(up&&!brk?deep*.5*rough:-cut*rough*(brk?.45:1))+flare*Math.max(0,1-(y+.02)/.055)**2*(.4+.6*Math.max(0,Math.cos(a*lobes+seed)))),low=(.70+.40*smooth(-.01,.10,y))*(.86+.28*h2(i,j,seed+4)),t=up&&!brk?tone[1]*(.8+.35*h2(i,j,seed+2)):tone[0]+.2*h2(i,j,seed+3)+(brk?.12:0),
      green=moss&&(round?vn(i*.55,y*30,seed)>.60:Math.cos(a-1.1)>.15+.5*h2(i,j,seed+6))&&y<moss*(.35+.9*vn(i*.7,seed,j*.3));l.push({p:[ax+Math.cos(a)*q,y+(jag&&j===ys.length-1?jag*(h2(i,seed+8)-.35):0),az+Math.sin(a)*q],k:green?[up?.55+.4*h2(i,j,9):.1,low,2]:[t,low]})}return{l,c:[ax,y,az]}});
  for(let j=0;j<ring.length-1;j++)for(let i=0;i<S;i++){C.o.step=ys[j]>=inside?3:0;const A=ring[j].l[i],B=ring[j].l[(i+1)%S],D=ring[j+1].l[(i+1)%S],E=ring[j+1].l[i],c=ring[j].c;if((i+j)&1){C.tri(A.p,B.p,E.p,A.k,B.k,E.k,c);C.tri(B.p,D.p,E.p,B.k,D.k,E.k,c)}else{C.tri(A.p,B.p,D.p,A.k,B.k,D.k,c);C.tri(A.p,D.p,E.p,A.k,D.k,E.k,c)}}return wide};
// bark that comes in plates. P of them around, each one so many rows tall (at least, and how many more it might be), and every one starts at its own height
const plates=(C,{r,ys,P,tall,edge,deep,rise,wander,moss=0,seed,inside})=>{const S=P*3;C.o={made:1};const wide=y=>{let i=0;while(i<r.length-2&&y>r[i+1][0])i++;return lerp(r[i][1],r[i+1][1],clamp((y-r[i][0])/(r[i+1][0]-r[i][0]),0,1))},rowsOf=[...Array(P)].map((_,p)=>{const l=[];let n=0,k=Math.floor(h2(p,seed,3)*tall[0]);for(let j=0;j<ys.length;j++){if(k<=0){l.push([1,n++]);k=tall[0]+Math.floor(h2(p,n,seed+7)*tall[1])}else l.push([0,n]);k--}return l});
  const ring=ys.map((y,j)=>{const w=wide(y),l=[];for(let i=0;i<S;i++){const p=i/3|0,e=i%3,[crack,n]=rowsOf[p][j],brk=crack&&j>1,dip=e===2||brk,a=(p+edge[e]+wander*(vn(y*13+(e===1?.4:0),p*2.3+seed)-.5)+.17*(h2(i,j,seed+9)-.5))/P*TAU,rough=.5+1.0*h2(i,j,seed),q=w*(1+(dip?-deep*(e===2?1:.9)*(.7+.6*h2(i,j,seed+1)):rise*rough)+.45*Math.max(0,1-(y+.02)/.05)**2*(.4+.6*Math.max(0,Math.cos(a*5+seed)))),low=(.70+.40*smooth(-.01,.09,y))*(.9+.2*h2(i,j,5)),green=moss&&!dip&&Math.cos(a-1.1)>.1+.6*h2(i,j,seed+6)&&y<moss*(.35+.9*vn(p*.7,seed,j*.3));
    l.push({p:[Math.cos(a)*q,y,Math.sin(a)*q],k:green?[.35+.6*h2(i,j,9),low,2]:[dip?(brk?-.08:.02)+.14*h2(i,j,6):.52+.55*h2(p,n,seed+3)+.16*(h2(i,j,seed+4)-.5),low]})}return l});
  for(let j=0;j<ring.length-1;j++)for(let i=0;i<S;i++){const A=ring[j][i],B=ring[j][(i+1)%S],D=ring[j+1][(i+1)%S],E=ring[j+1][i];C.o.step=ys[j]>=inside?3:0;C.quad(A.p,B.p,D.p,E.p,A.k,B.k,D.k,E.k,[0,ys[j],0])}};
// a limb with nothing on it, and a fork partway
const limb=(C,y,a,l,r,o={})=>{const{up=.1,bend=.25,forks=1,n=3,at=[0,0],tone=.7,seed=0}=o;C.o={made:1};const P=(q,b=0)=>{const v=a+bend*q+b;return[at[0]+Math.cos(v)*l*q,y+up*l*q+.10*l*Math.sin(q*3+seed)*(h2(seed,y*99)-.5),at[1]+Math.sin(v)*l*q]};
  const run=(A,B,ra,rb)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],q=Math.hypot(...d)||1,h=Math.hypot(d[0],d[2])||1e-6,s=[-d[2]/h,0,d[0]/h],u=[-d[0]*d[1]/(h*q),h/q,-d[2]*d[1]/(h*q)],R=(c,w)=>{const k=[];for(let i=0;i<n;i++){const v=i/n*TAU+.5;k.push([0,1,2].map(e=>c[e]+(s[e]*Math.cos(v)+u[e]*Math.sin(v))*w))}return k},a0=R(A,ra),b0=R(B,rb);for(let i=0;i<n;i++){const j=(i+1)%n,e=.75+.35*Math.max(0,Math.sin((i+.5)/n*TAU+.5));C.quad(a0[i],a0[j],b0[j],b0[i],[tone,e],[tone,e],[tone+.1,e],[tone+.1,e],[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2])}};
  const m=P(.5),e=P(1);run(P(.02),m,r,r*.62);run(m,e,r*.62,r*.12);for(let i=0;i<forks;i++){const s=i%2?1:-1,q=.45+.3*h2(i,seed,3),f=P(q),g=P(Math.min(1,q+.34),s*(.34+.2*h2(i,seed)));run(f,[g[0],g[1]+l*.1*(h2(i,seed,5)-.4),g[2]],r*.45,r*.08)}};
const rows=(a,b,c,d,e)=>{const l=[-.05,-.022,0];for(let y=a;y<b;y+=a+.004)l.push(y);for(let y=b;y<d;y+=c)l.push(y);l.push(d,e);return l};
const trunk=[
  // Douglas fir: long narrow plates with deep furrows between, moss on the shady side, dead twigs under the crown
  C=>{plates(C,{r:[[-.05,.037],[.02,.024],[.16,.0195],[.3,.0155],[.6,.0088],[.965,.002]],ys:rows(.0155,.2,.048,.62,.965),P:9,inside:.38,tall:[3,3],edge:[.24,.72,.98],deep:.17,rise:.10,wander:.7,moss:.08,seed:1});for(let i=0;i<13;i++)limb(C,.035+i*.0135,i*2.4+.6,.035+.05*h2(i,3),.0021,{up:-.12-.2*h2(i,5),seed:i,forks:1+i%2,tone:.45})},
  // hemlock: the same, finer and shallower
  C=>{plates(C,{r:[[-.05,.037],[.02,.024],[.16,.0195],[.21,.0175],[.35,.0125],[.95,.0015]],ys:rows(.0165,.2,.05,.62,.95),P:9,inside:.33,tall:[2,3],edge:[.2,.76,.98],deep:.10,rise:.07,wander:.6,moss:.11,seed:2});for(let i=0;i<8;i++)limb(C,.02+i*.012,i*2.4+.2,.03+.04*h2(i,3),.0017,{up:-.25,seed:i+20,forks:2,tone:.4})},
  // ponderosa: big orange plates with dark cracks around every one
  C=>{plates(C,{r:[[-.05,.037],[.02,.024],[.16,.0195],[.56,.014],[.93,.007],[.97,.003]],ys:rows(.0155,.23,.038,.72,.95),P:8,inside:.90,tall:[3,2],edge:[.13,.80,.965],deep:.12,rise:.075,wander:.34,seed:3});for(let i=0;i<7;i++)limb(C,.19+i*.034,i*2.3,.045+.04*h2(i,3),.0036,{up:.05-.25*h2(i,8),seed:i+40,forks:1+i%2,tone:.2,n:4})},
  // subalpine fir: thin gray skin, pale with lichen
  C=>{pole(C,{r:[[-.05,.037],[.02,.024],[.16,.0195],[.2,.018],[.335,.0125],[.98,.0015]],ys:rows(.018,.2,.055,.62,.98),S:12,deep:.05,cut:.05,crack:.34,moss:.5,round:1,tone:[.35,.95],seed:4,inside:.32})},
  // a standing dead one: silver, split down its length, broken off at the top
  C=>{const X=[[-.05,0,0],[.02,0,0],[.3,.004,.004],[.62,-.004,0],[.86,.006,.002]],axis=y=>{let i=0;while(i<3&&y>X[i+1][0])i++;const q=clamp((y-X[i][0])/(X[i+1][0]-X[i][0]),0,1);return[lerp(X[i][1],X[i+1][1],q),lerp(X[i][2],X[i+1][2],q)]};pole(C,{r:[[-.05,.036],[.02,.024],[.3,.019],[.62,.013],[.86,.008]],ys:[-.05,-.02,.004,.03,.06,.09,.12,.155,.19,.23,.27,.32,.37,.43,.49,.56,.63,.70,.77,.82,.86],S:14,deep:.09,cut:.24,crack:.03,wander:.5,twist:1.9,flare:.7,tone:[.0,.95],seed:5,axis,jag:.075});
    for(let i=0;i<9;i++){const y=.26+.55*i/9;limb(C,y,i*2.4,.05+.07*h2(i,3),.0058*(1-.3*i/9),{at:axis(y),up:.1+.3*(h2(i,4)-.4),bend:.3,seed:i,forks:2,n:5,tone:.8})}for(let i=0;i<7;i++){const y=.12+.09*i;limb(C,y,i*2.1+1,.02+.02*h2(i,6),.003,{at:axis(y),up:.2,seed:i+9,forks:0,n:4,tone:.6})}
    // where something's been after the bugs
    for(const[y,a]of[[.205,.7],[.345,.95],[.41,3.4]]){const[ax,az]=axis(y),r=.0205-.011*y,o=[ax+Math.cos(a)*r*1.05,y,az+Math.sin(a)*r*1.05],l=[];for(let i=0;i<7;i++){const v=i/7*TAU;l.push([o[0]-Math.sin(a)*Math.cos(v)*.0042,o[1]+Math.sin(v)*.0062,o[2]+Math.cos(a)*Math.cos(v)*.0042])}C.o={made:1};for(let i=0;i<7;i++)C.tri([o[0]-Math.cos(a)*.001,o[1],o[2]-Math.sin(a)*.001],l[i],l[(i+1)%7],[-.1,.3],[-.05,.5],[-.05,.5],[ax,y,az])}}];
/* desert juniper, the whole tree at once, since the whole tree's only as tall as a bough is long. The same seven clouds, made of sprigs */
const juniper=(step,n,long,w)=>{const C=new Cut(),lump=[];for(let i=0;i<7;i++){const a=i*2.1,r=i?.2+.05*h2(i,3):.03;lump.push([Math.cos(a)*r,.45+.38*h2(i,2)*(i?.8:1.3),Math.sin(a)*r,.17+.1*h2(i,1)])}
  if(step<2){const X=[[-.06,0,0],[.16,.04,.02],[.34,-.03,.03],[.55,.02,0]],axis=y=>{let i=0;while(i<2&&y>X[i+1][0])i++;let q=clamp((y-X[i][0])/(X[i+1][0]-X[i][0]),0,1);q=q*q*(3-2*q);return[lerp(X[i][1],X[i+1][1],q),lerp(X[i][2],X[i+1][2],q)]};pole(C,{r:[[-.06,.058],[.16,.045],[.34,.034],[.55,.02]],ys:[-.06,-.02,.02,.06,.1,.14,.18,.22,.26,.3,.34,.39,.45,.55],S:14,deep:.22,cut:.22,crack:.05,wander:.5,twist:7,flare:.5,seed:7,axis,tone:[.05,.95]});
    limb(C,.13,.4,.24,.021,{at:[.03,.02],up:1.25,bend:.2,forks:2,n:5,seed:3});limb(C,.20,2.6,.22,.017,{at:axis(.2),up:1.0,forks:2,n:5,seed:5});limb(C,.26,4.4,.24,.015,{at:axis(.26),up:.9,forks:2,n:5,seed:8});limb(C,.1,5.4,.2,.012,{at:axis(.1),up:.3,bend:.6,forks:2,n:4,seed:11,tone:1.15})}
  lump.forEach(([x,y,z,R],i)=>{if(step<2){C.o={step:0};const g=blob(R*.80,1),P=g.attributes.position;for(let k=0;k<P.count;k++){const w=.76+.44*h2(Math.round(P.getX(k)*90),Math.round(P.getY(k)*90)+i,Math.round(P.getZ(k)*90));P.setXYZ(k,x+P.getX(k)*w,y+P.getY(k)*w*.82,z+P.getZ(k)*w)}for(let k=0;k<P.count;k+=3){const c=[0,1,2].map(e=>[P.getX(k+e),P.getY(k+e),P.getZ(k+e)]),t=[.0,.52+.2*h2(k,i)];C.tri(...c,t,t,t,[x,y,z])}}
    C.o={step:step||1};for(let j=0;j<n;j++){const v=1-(j+.5)/n*1.9,r=Math.sqrt(Math.max(0,1-v*v)),a=j*2.39996+i,d=[Math.cos(a)*r,v,Math.sin(a)*r],m=.80+.30*vn(d[0]*2.2+i*3,d[2]*2.2+d[1]*2),b=[x+d[0]*R*m*.86,y+d[1]*R*m*.72,z+d[2]*R*m*.86],s=[-Math.sin(a),0,Math.cos(a)],f=[-Math.cos(a)*v,r,-Math.sin(a)*v],k=(.76+.42*h2(j,i,5))*(.72+.36*smooth(-.7,.6,v)),sun=smooth(.3,.95,b[1]),spin=h2(j,i,6)*TAU;for(let q=0;q<w;q++){const u=spin+(q+.5*(h2(j,i,q+20)-.5))/w*TAU,c=Math.cos(u),o=Math.sin(u),g=long*(.65+.7*h2(j,i,q+30)),e=[0,1,2].map(e=>d[e]*.62+(s[e]*c+f[e]*o)*.85+(e===1?.30:0)),l=Math.hypot(...e),h=[0,1,2].map(e=>(s[e]*-o+f[e]*c)*g*.34),p=(t,y=0)=>[b[0]+e[0]/l*g*t+h[0]*y,b[1]+e[1]/l*g*t+h[1]*y,b[2]+e[2]/l*g*t+h[2]*y],z0=(.88+.24*h2(j,q,i))*k;C.tri(p(-.05,1),p(-.05,-1),p(1.1),[.05+.25*sun,.72*z0],[.05+.25*sun,.72*z0],[.60+.62*sun,1.08*z0],[x,y,z])}}
    if(step>1){C.o={step,made:2};for(let j=0;j<11;j++){const v=.7-1.3*h2(j,i,11),r=Math.sqrt(1-v*v),a=h2(j,i,12)*TAU,o=[x+Math.cos(a)*r*R*.99,y+v*R*.80,z+Math.sin(a)*r*R*.99],q=.0052,p=[[q,0,0],[0,0,q],[-q,0,0],[0,0,-q]].map(e=>[o[0]+e[0],o[1],o[2]+e[2]]),u=[o[0],o[1]+q,o[2]],l=[o[0],o[1]-q,o[2]];for(let n=0;n<4;n++){C.tri(p[n],p[(n+1)%4],u,[.6,1],[.6,1],[1,1.1],o);C.tri(p[n],p[(n+1)%4],l,[.3,.8],[.3,.8],[.1,.7],o)}}}});return C.shape()};

/* ---------- where the boughs go ----------
   Exactly where the plain cut has them, read off the same numbers, plus shorter ones in the shade between, so you don't see daylight through the middle.
   Fifteen numbers each: how high, which way (cos, sin), how long, half how wide, how it bends (twice), how far its edges hang, how light, which tree, which one it is, where its tip is, and whether the plain cut has it too */
const PER=15,boughs=(kind,fill)=>{const K=FIRS[kind],l=[],W=K.W,span=K.y1-K.y0,rad=t=>K.crown?K.R*(.35+.75*Math.sin(Math.min(1,t*.92+.12)*PI)):K.R*Math.pow(1-t,K.pow)+.012,hang=(Y,a,len,w,lift,dr,lum,real)=>{const m=lift-dr*.34-.024,e=-dr*.82-.024,c=(m-.55*e)/(.3025-.55),b=e-c,edge=(.024+b*.5+c*.25)-(-dr*.42-w*.23);l.push(Y,Math.cos(a),Math.sin(a),len,w*.54,b,c,edge*(kind===1?.62:.45),lum,kind,l.length/PER,Math.cos(a)*len,Y+.024+b+c,Math.sin(a)*len,real)};
  for(let i=0;i<W;i++){const t=(i+.15)/(W-.35),y=K.y0+span*Math.pow(t,.94),R=rad(t),turn=i*2.4+kind,m=Math.max(4,Math.round(K.n*(t>.8?.72:1)));for(let s=0;s<m;s++){const j=h2(i,s,kind),a=(s+.55*(j-.5))/m*TAU+turn,len=R*(.74+.44*h2(s,i,kind+3)),w=len*K.wide*(.85+.3*h2(i,s,7)),Y=y+span*.028*(h2(i,s,5)-.5),dr=K.droop*(len/K.R)*(.7+.6*h2(s,i,9));hang(Y,a,len,w,K.lift*(1-t*.5),dr,(.74+.36*t)*(.86+.28*j),1)}
    // the ones in between. Short, and dark, because the light's all been used up by the time it gets there
    if(i<W-1){const t2=t+.52/(W-.35),y2=K.y0+span*Math.pow(t2,.94),R2=rad(t2);for(let s=0;s<fill;s++){const j=h2(i,s,kind+20),a=(s+.5+.6*(j-.5))/fill*TAU+turn+1.1,len=R2*(.50+.26*h2(s,i,kind+23)),w=len*K.wide*1.25,dr=K.droop*(len/K.R)*(.6+.5*h2(s,i,29));hang(y2+span*.03*(h2(i,s,25)-.5),a,len,w,K.lift*(1-t*.5),dr,(.62+.30*t)*(.80+.24*j),0)}}}
  return new Float32Array(l)};
/* The plain cut needs to know which bough each of its triangles belongs to, so it can drop one at a time. They come in the order they were cut: boughs, the dark middle, the tip, the wood.
   spot: where the bough's tip is and how high it starts. Or, where there's no bough, 0 stays put, -1 is the trunk, -2 the dark middle, which draws in toward the trunk as you come up to it, and -3 goes by the whole tree */
const mark=(g,t,per)=>{const n=g.attributes.position.count,spot=new Float32Array(n*4),ix=g.index.array,real=[];if(t)for(let i=0;i<t.length;i+=PER)if(t[i+14])real.push(i);for(let k=0;k<ix.length;k+=3){const b=Math.floor(k/3/per),r=k/3-real.length*per,q=!t?null:b<real.length?real[b]:-1;for(let e=0;e<3;e++){const o=ix[k+e]*4;if(q===null)spot[o+3]=per;else if(q>=0){spot[o]=t[q+11];spot[o+1]=t[q+12];spot[o+2]=t[q+13];spot[o+3]=t[q]}else spot[o+3]=r<21?-2:r<25?0:-1}}const o=twin(g);o.setAttribute('spot',new T.BufferAttribute(spot,4));return o};

/* ---------- how it's painted ----------
   The same leaf paint the plain trees wear, so light, haze, rain, new snow and burnt ones all come out the same. All this adds is putting the boughs on the tree, and the holes.
   nigh: how near a bough has to be for the first step, over how much it comes in, and the same for the closest one */
const NEAR=`uniform vec4 nigh;
float offLine(vec3 a,vec3 b){vec3 A=(modelMatrix*instanceMatrix*vec4(a,1.)).xyz-cameraPosition,d=(modelMatrix*instanceMatrix*vec4(b,1.)).xyz-cameraPosition-A;return length(A+d*clamp(-dot(A,d)/max(dot(d,d),1e-5),0.,1.));}
float inside(float d,vec2 e){return 1.-smoothstep(e.x-e.y,e.x,d);}
`;
const paint=(m,nigh,lens,kit)=>{const own=m.userData.more,key=m.customProgramCacheKey;m.userData.more=s=>{own?.(s);Object.assign(s.uniforms,{nigh,lens,kit});
  s.vertexShader=s.vertexShader.replace('void main() {',`${NEAR}attribute vec4 iA,iB,iC;attribute vec3 root;uniform vec3 kit[36];flat varying vec3 vCut;vec3 at_,tone_;
void main() {
{int k=int(iC.y+.5)*6+(color.g>1.5?4:color.g>.5?2:0);tone_=max(mix(kit[k],kit[k+1],color.r),0.)*color.b*(color.g>.5?1.:iC.x);at_=position;vCut=vec3(root.z>2.5?-2.:-1.,0.,root.z>2.5?0.:root.z);
if(iC.w>.5){float d=offLine(vec3(0.),vec3(0.,1.,0.));vCut.xy=vec2(inside(d,nigh.xy),inside(d,nigh.zw));}
else if(iA.w>0.){float d=offLine(vec3(0.,iA.x,0.),vec3(iA.y*iA.w,iA.x+.024+iB.y+iB.z,iA.z*iA.w));vCut.xy=vec2(inside(d,nigh.xy),inside(d,nigh.zw));
if(root.y>.5){vec3 r=fract(sin(vec3(root.y*12.99+iC.z*7.823,root.y*39.35+iC.z*11.14,root.y*73.16+iC.z*5.224))*437.5855);vec2 d=vec2(at_.x-root.x,at_.z*${HALF_.toFixed(2)});float t=(r.x-.5)*.5,l=.74+.46*r.y;d=l*vec2(d.x*cos(t)-d.y*sin(t),d.x*sin(t)+d.y*cos(t));at_=vec3(root.x+d.x,at_.y*l+(r.z-.5)*.24*length(d),d.y/${HALF_.toFixed(2)});}
float x=at_.x,X=x*iA.w,Z=at_.z*iB.x,h=iA.x+.024+iB.y*x+iB.z*x*x-iB.w*abs(at_.z)+at_.y*iA.w;h+=sin(air[7].x*2.3+iC.z*1.7+root.y*2.1+x*2.)*air[7].y*iA.w*.011*x;at_=vec3(iA.y*X-iA.z*Z,h,iA.z*X+iA.y*Z);}
if(vCut.x==0.||root.z>1.5&&vCut.y<=0.||root.z>.5&&root.z<1.5&&vCut.y>=1.)at_=vec3(0.);}
#define position at_
#define color tone_
`);
  s.fragmentShader=s.fragmentShader.replace('smoothstep(.7,2.4,d)','smoothstep(lens.x,lens.y,d)').replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\nuniform vec4 nigh;uniform vec2 lens;flat varying vec3 vCut;\n'+HOLES).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{float k=vCut.x<0.?1.-(vCut.x<-1.5?smoothstep(nigh.x*1.25,nigh.x*1.5,length(vViewPosition)):smoothstep(nigh.x-nigh.y,nigh.x,length(vViewPosition))):vCut.x;if(k<1.||vCut.z>.5){float b=holes();if(k<b||vCut.z>1.5&&vCut.y<b||vCut.z>.5&&vCut.z<1.5&&vCut.y>=b)discard;}}`)};m.customProgramCacheKey=function(){return key.call(this)+'upclose'};return m};
// and the plain cut stands aside for it
const giveWay=(m,nigh)=>{const own=m.userData.more,key=m.customProgramCacheKey;m.userData.more=s=>{own?.(s);s.uniforms.nigh=nigh;
  s.vertexShader=s.vertexShader.replace('void main() {',`${NEAR}attribute vec4 spot;flat varying float vCut;
void main() {
vCut=spot.w>0.?inside(offLine(vec3(0.,spot.w,0.),spot.xyz),nigh.xy):spot.w<-2.5?inside(offLine(vec3(0.),vec3(0.,1.,0.)),nigh.xy):spot.w<-1.5?0.:spot.w;
`).replace('#include <project_vertex>','if(vCut>=1.)transformed*=0.;else if(spot.w<-1.5&&spot.w>-2.5)transformed.xz*=mix(.22,1.,smoothstep(nigh.x*1.1,nigh.x*1.8,distance((modelMatrix*instanceMatrix*vec4(0.,position.y,0.,1.)).xyz,cameraPosition)));\n#include <project_vertex>');
  s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\nuniform vec4 nigh;flat varying float vCut;\n'+HOLES).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{float k=vCut<0.?1.-smoothstep(nigh.x-nigh.y,nigh.x,length(vViewPosition)):vCut;if(k>0.&&k>=holes())discard;}`)};m.customProgramCacheKey=function(){return key.call(this)+'nigh'};return m};

/* ---------- one land's worth of it ---------- */
class Upclose{
  constructor(tr){this.tr=tr;this.nigh={value:new T.Vector4(0,1,0,1)};this.lens={value:new T.Vector2(.7,2.4)};this.seen=null;this.all=[]}
  // a crowd of one shape. Each one also carries where it goes on its tree
  crowd(g,m,n){const t=twin(g),b=new T.InstancedInterleavedBuffer(new Float32Array(n*12),12);b.setUsage(T.DynamicDrawUsage);['iA','iB','iC'].forEach((k,i)=>t.setAttribute(k,new T.InterleavedBufferAttribute(b,4,i*4)));const o=new T.InstancedMesh(t,m,n);o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.instanceColor.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;o.receiveShadow=true;o.renderOrder=-1;o.b=b;o.count=1;this.tr.scene.add(o);this.all.push(o);return o}
  put(o,a,i,c,j,t,q,kind,whole){const n=o.count;if(n>=o.b.count)return;const M=o.instanceMatrix.array,C=o.instanceColor.array,B=o.b.array;for(let e=0,s=i*16,d=n*16;e<16;e++)M[d+e]=a[s+e];C[n*3]=c[i*3];C[n*3+1]=c[i*3+1];C[n*3+2]=c[i*3+2];const d=n*12;if(t){for(let e=0;e<8;e++)B[d+e]=t[q+e];B[d+8]=t[q+8];B[d+9]=t[q+9];B[d+10]=t[q+10]+j*37.7}else{B.fill(0,d,d+12);B[d+8]=1;B[d+9]=kind;B[d+11]=whole}o.count=n+1}
  trees(){const tr=this.tr,W=tr.wood,snow=tr.kind==='snow',red=tr.kind==='red',m=paint(inShade(seeThrough(leafMat({},.012),tr.hole),tr.tsun,1),this.nigh,this.lens,{value:this.kit(snow)});giveWay(W.close[0].material,this.nigh);
    const cut=(...f)=>{const C=new Cut();for(const g of f)g(C);return C.shape()},fir=twigs(8),pine=twigs(4,.30),most=WOOD[3].most,best=WOOD[3].best;
    this.spray=red?null:this.crowd(cut(C=>stem(C),C=>feathers(C,fir),...(snow?[C=>pads(C,fir)]:[])),m,most);this.spine=red?null:this.crowd(cut(C=>needles(C,fir)),m,best);
    this.pom=red?null:this.crowd(cut(C=>stem(C,.015,.004,.9),C=>tufts(C,pine,1,15,.115,.0095)),m,most>>1);this.quill=red?null:this.crowd(cut(C=>tufts(C,pine,2,40,.125,.0045)),m,best);
    this.poles=W.close.map((o,k)=>red||k===5?this.crowd(juniper(0,104,.056,4),m,8):this.crowd(cut(trunk[k]),m,20));this.sprigs=red||W.close.length>5?this.crowd(juniper(2,280,.031,3),m,4):null;
    this.kind=W.close.map((o,k)=>red||k===5?5:k);this.table=W.close.map((o,k)=>red||k>3?null:boughs(k,k===2?3:FIRS[k].n-1));this.wide=this.table.map((t,k)=>{let r=0;if(t)for(let i=0;i<t.length;i+=PER)r=Math.max(r,t[i+3]);return r});this.pick=new Float32Array(3*4096);this.near=new Float32Array(4096);
    W.close.forEach((o,k)=>{o.geometry=mark(o.geometry,this.table[k],this.kind[k]===5?-3:this.kind[k]===4?-1:snow?6:4)})}
  // the colors of every kind of tree: dark leaf, light leaf, what's down in the cracks, bark, and what grows on it
  kit(snow){const l=[],add=(...h)=>l.push(...h.map(c=>new T.Vector3(...lin(c))));for(const[k,crack,lite,moss]of[[0,.34,1.28,1],[1,.42,1.2,1],[2,.22,0,0],[3,.30,.80,2]]){const K=FIRS[k],b=lin(k===3?X(K.bark,_g,.45):k===2?K.bark:X(K.bark,_p,.22));add(...K.leaf);if(k===2){l.push(new T.Vector3(b[0]*.24,b[1]*.20,b[2]*.19),new T.Vector3(b[0]*1.30,b[1]*1.16,b[2]*1.10))}else l.push(new T.Vector3(...scalec(b,crack)),new T.Vector3(...scalec(b,lite)));if(snow)add(X(HUE.sky,'#dfe6ea',.5),'#e3e5e4');else moss===2?add(X(_g,_m,.45),X(_s,_m,.25)):add(X(_f,_u,.35),X(_m,HUE.moss||_m,.3))}
    const dead=lin(X(_s,_g,.4));add(_f,_m);l.push(new T.Vector3(...scalec(dead,.30)),new T.Vector3(...scalec(dead,1.2)));add(_f,_m);const j=lin(X(_e,_p,.35));add(X(_f,'#26301f',.35),X(_m,HUE.sage,.35));l.push(new T.Vector3(...scalec(j,.34)),new T.Vector3(...scalec(j,1.25)));add(X(HUE.navy,HUE.dusk,.4),X(HUE.slate,HUE.sky,.45));return l}
  update(p,cam){const tr=this.tr,W=tr.wood,Q=WOOD[tr.q.wood],c=cam.position,E=cam.matrixWorld.elements,s=this.seen,N=this.nigh.value;const lens=App.eyes?[.22,.75]:[.7,2.4];this.lens.value.set(...lens);
    if(s&&s.at===W.at&&s.q===Q&&Math.hypot(c.x-s.x,c.y-s.y,c.z-s.z)<.3&&E[8]*s.a+E[9]*s.b+E[10]*s.c>.9982&&!tr.felled?.some(f=>f.live))return;this.seen={at:W.at,q:Q,x:c.x,y:c.y,z:c.z,a:E[8],b:E[9],c:E[10]};
    for(const o of this.all)o.count=0;const F=tr.lens(cam,.12).planes,slack=.35,far=Q.far+slack,P=this.pick,D=this.near;let n=0;const from=this.from??=[];from.length=0;
    W.close.concat(W.down||[]).forEach((o,x)=>{if(!o||!o.count)return;const k=x<W.close.length?x:x-W.close.length,A=o.instanceMatrix.array,t=this.table[k];for(let i=0;i<o.count;i++){const b=i*16,X0=A[b],X1=A[b+1],X2=A[b+2],Y0=A[b+4],Y1=A[b+5],Y2=A[b+6],Z0=A[b+8],Z1=A[b+9],Z2=A[b+10],rx=c.x-A[b+12],ry=c.y-A[b+13],rz=c.z-A[b+14],yy=Y0*Y0+Y1*Y1+Y2*Y2,xx=X0*X0+X1*X1+X2*X2;if(!yy)continue;
        const u=clamp((rx*Y0+ry*Y1+rz*Y2)/yy,0,1),S=Math.sqrt(yy),R=Math.sqrt(xx),d=Math.hypot(rx-Y0*u,ry-Y1*u,rz-Y2*u);if(d>far+this.wide[k]*R)continue;const T_=from.length;from.push({o,i,k,d,S});if(!t)continue;
        // into the tree's own frame, so asking about each bough only takes a few multiplies
        const lx=(rx*X0+ry*X1+rz*X2)/R,ly=(rx*Y0+ry*Y1+rz*Y2)/S,lz=(rx*Z0+ry*Z1+rz*Z2)/R;for(let q=0;q<t.length&&n<4096;q+=PER){const ex=t[q+11]*R,ey=(t[q+12]-t[q])*S,ez=t[q+13]*R,ay=ly-t[q]*S;if(Math.abs(ay)>far+1.5)continue;const h=clamp((lx*ex+ay*ey+lz*ez)/(ex*ex+ey*ey+ez*ez),0,1),e=Math.hypot(lx-ex*h,ay-ey*h,lz-ez*h);if(e>far)continue;
          const mx=t[q+11]*.5,my=(t[q+12]+t[q])*.5,mz=t[q+13]*.5,wx=A[b+12]+X0*mx+Y0*my+Z0*mz,wy=A[b+13]+X1*mx+Y1*my+Z1*mz,wz=A[b+14]+X2*mx+Y2*my+Z2*mz,r=-.62*t[q+3]*R;let ok=true;for(let f=0;f<4&&ok;f++){const m=F[f].normal;if(m.x*wx+m.y*wy+m.z*wz+F[f].constant<r)ok=false}if(!ok)continue;D[n]=e;P[n*3]=T_;P[n*3+1]=q;P[n*3+2]=e;n++}}});
    // more than it's allowed? Then only the nearest, and the line comes in to where they stop
    const cap=(most,lim)=>{let m=0;for(let i=0;i<n;i++)if(P[i*3+2]<lim)m++;if(m<=most)return lim;return Math.min(lim,D.slice(0,n).sort()[most])},lim=cap(Q.most,far),top=Q.top?cap(Q.best,Q.top+slack):0;N.set(Math.max(.01,lim-slack),SOFT,Math.max(0,top-slack),SOFT);
    for(let i=0;i<n;i++){const e=P[i*3+2];if(e>=lim)continue;const f=from[P[i*3]],q=P[i*3+1],t=this.table[f.k],a=f.o.instanceMatrix.array,C=f.o.instanceColor.array,pine=f.k===2;this.put(pine?this.pom:this.spray,a,f.i,C,f.i,t,q);if(e<top)this.put(pine?this.quill:this.spine,a,f.i,C,f.i,t,q)}
    for(const f of from){const k=this.kind[f.k],J=k===5,a=f.o.instanceMatrix.array,C=f.o.instanceColor.array;if(f.d-(J?0:.05*f.S)>lim)continue;this.put(this.poles[f.k],a,f.i,C,f.i,null,0,k,J?1:0);if(J&&f.d<top)this.put(this.sprigs,a,f.i,C,f.i,null,0,5,1)}
    for(const o of this.all){const n=o.count;o.visible=n>0;if(!n)continue;o.instanceMatrix.clearUpdateRanges();touch(o.instanceMatrix,0,n*16);o.instanceColor.clearUpdateRanges();touch(o.instanceColor,0,n*3);o.b.clearUpdateRanges();touch(o.b,0,n*12)}}
}
Upclose.Cut=Cut;Upclose.WOOD=WOOD;
/* This loads early, on a line of its own, so it stays off the lines everybody else is changing. game.js says when the parts it hangs on are here */
Upclose.hook=()=>{const near=t=>t.nigh_??=new Upclose(t),A=Trail.prototype,B=Backcountry.prototype,forest=A.forest,wild=B.forest,sort=A.sortTrees,far=B.sortTrees;
  A.forest=function(){forest.call(this);near(this).trees()};B.forest=function*(){yield*wild.call(this);near(this).trees()};
  A.sortTrees=function(p,cam){sort.call(this,p,cam);this.nigh_?.update(p,cam)};B.sortTrees=function(p,cam){far.call(this,p,cam);this.nigh_?.update(p,cam)}};
return Upclose})();
