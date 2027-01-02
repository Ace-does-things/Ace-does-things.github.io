/* Up close.
   From the road, a tree made of folded leaves on a plain pole is all the tree you need. Fly the camera into it and it isn't.
   So whatever's within a few steps of the camera gets a finer cut of itself.

   A tree goes bough by bough, not all at once, and nothing on it ever gets swapped where you could see. Every cut knows exactly what the one before it looked like, starts out as that, and grows from there as you come in:
   slabs part into twigs, twigs fray into sprays, poles raise their bark, and last of all the sprays grow needles. It takes thirty feet to happen, so there's no one moment when it does.
   Plants and stones are small enough to change over whole. Those go by the same pattern of holes that clears a tree from in front of your rig. The plain one leaves exactly the holes the fine one fills.
   Either way it costs what's near you and no more, there's nothing to put back when you leave, and with nothing near it doesn't draw at all. */
"use strict";
const Upclose=(()=>{
/* By the Trees setting: how many metres off a bough starts turning into its first step, the same for the closest one, and the most boughs each will draw. SLOW: how much of that distance it takes to get there.
   Any more than that around you and the line gets pulled in closer until they fit. The closest step is only for when you're out of the rig, on foot or flying. Behind the wheel, whatever's that near has mostly been cleared out of your way anyhow */
const WOOD=[{far:2.8,top:0,most:70,best:0,trees:4},{far:3.8,top:1.5,most:110,best:14,trees:8},{far:4.8,top:2.1,most:170,best:32,trees:12},{far:5.6,top:2.5,most:260,best:52,trees:20}],SOFT=.3,SLOW=.55,SPARE=1.5,SLACK=1.8;
// the same for plants and stones, by the Grass setting: how far off grass turns, and the closest, and how many of each kind. Brush, ferns and stones are bigger, so theirs are WIDE times as far
const LOW=[{far:2,top:0,most:[0,10,8],best:[0,0,0]},{far:2.5,top:.95,most:[36,16,12],best:[5,3,2]},{far:3.4,top:1.45,most:[140,44,24],best:[24,8,5]}],WIDE=[1,1.35,1.35];
const HOLES='float holes(){vec2 q=mod(floor(gl_FragCoord.xy),4.);return fract((q.x*5.+q.y*3.+floor(q.x*.5)*2.+floor(q.y*.5)*7.)/16.)+.03;}\n';

/* ---------- cutting shapes ----------
   Every corner says how light it is (0 the dark of its color, 1 the light of it), how much shade it sits in, and what it's made of: 0 leaf, 1 wood, 2 whatever's growing on it, moss or snow.
   It can know two more places to be, and two more colors: s, where it was on the cut before this one, and l, where it goes once the next one's in. Anything round has a middle instead (c). It starts out inside there, thin, where the pole it's about to replace still covers it (thin: how thin), and swells out through it.
   Every triangle says which twig it moves with, or where its middle is */
class Cut{
  constructor(){this.p=[];this.c=[];this.r=[];this.s=[];this.l=[];this.t=[];this.o={}}
  // from: a spot behind it, so it faces away from there. Without one it faces up
  tri(a,b,d,A,B,D,from){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,ok=from?nx*(a[0]-from[0])+ny*(a[1]-from[1])+nz*(a[2]-from[2])>0:ny>=0;if(!ok){let t=b;b=d;d=t;t=B;B=D;D=t}
    const o=this.o,m=o.made||0;for(const[q,Q]of[[a,A],[b,B],[d,D]]){const c=q.c||o.at,s=q.s||(c?mixc(c,q,o.thin??(o.at?0:.72)):q),l=q.l||(o.gone?c:q),S=Q.s||Q,E=Q.l||Q;this.p.push(q[0],q[1],q[2]);this.c.push(Q[0],Q[2]??m,Q[1]);this.s.push(s[0],s[1],s[2]);this.l.push(l[0],l[1],l[2]);this.t.push(S[0],S[1],E[0],E[1]);c?this.r.push(c[0],c[1],c[2]):this.r.push(o.x0||0,o.id||0,q.k||0)}}
  quad(a,b,c,d,A,B,D,E,from){this.tri(a,b,c,A,B,D,from);this.tri(a,c,d,A,D,E,from)}
  shape(){const g=tri3(this.p);for(const[k,l,n]of[['color',this.c,3],['root',this.r,3],['was',this.s,3],['next',this.l,3],['tint',this.t,4]])g.setAttribute(k,new T.Float32BufferAttribute(l,n));return weld(g)}
}
/* ---------- boughs ----------
   Cut lying flat on the table: x runs out along one from the trunk (0) to the tip (1), y is up, z is across. Bending it, letting it droop and hanging it on a tree is the shader's job.
   The twigs are the same ones at every step, so a twig stays the same twig as you close in on it */
const HALF_=.3,lay=p=>[p[0],p[1],p[2]/HALF_],
  // the same, for a corner that was somewhere else first (s) and will be somewhere else after (l). hue: its color, all three times
  mix2=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],way=(p,s,l)=>{const q=lay(p);q.s=lay(s||p);q.l=lay(l||p);return q},hue=(c,s,l)=>{const q=[...c];q.s=s||c;q.l=l||c;return q};
const twigs=(n,len=.37)=>{const l=[];for(let i=0;i<n;i++)for(const s of[1,-1]){const u=(i+(s>0?.42:0)+.3*h2(i,s+3))/n,a=(60-24*u+8*(h2(i,s+5)-.5))*PI/180;l.push({x0:.09+.82*u,L:len*Math.min(1,.46+1.9*u)*(1.10-.80*u)*(.88+.24*h2(i,s+7)),c:Math.cos(a),d:Math.sin(a)*s,id:l.length+1,up:.10*(h2(i,s+9)-.4)})}l.push({x0:.88,L:len*.35,c:1,d:0,id:l.length+1,up:.02});return l};
// a spot q of the way along a twig, and one off to the side of a spot: f forward, w across, y up
const rib=(t,q)=>[t.x0+t.c*t.L*q,t.L*(.07*Math.sin(q*2.7)-.05*q*q+t.up*q),t.d*t.L*q],aside=(p,t,f,w,y=0)=>[p[0]+t.c*f-t.d*w,p[1]+y,p[2]+t.d*f+t.c*w];
const stem=(C,r0=.0105,r1=.002,end=.95,n=3)=>{C.o={made:1};const R=[];for(let i=0;i<=n;i++){const x=end*i/n,r=lerp(r0,r1,i/n);R.push([0,1,2].map(k=>way([x,Math.sin(k*TAU/3+PI/2)*r-.003,Math.cos(k*TAU/3+PI/2)*r],[x,-.003,0])))}
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){const j=(k+1)%3,e=k===1?.62:1,v=[.36,e];C.quad(R[i][k],R[i][j],R[i+1][j],R[i+1][k],v,v,v,v,[end*(i+.5)/n,-.003,0])}};
/* On the tree in between, each twig is one leaf folded down the middle. a and e: its two ends, s: how far out its edges are, by side. The short twigs out toward the end only get half of one (whole: which ones aren't) */
const whole=t=>t.L>.21,leafOf=(t,wide=.088,up=0)=>{const w=wide*(.7+.6*Math.min(1,t.L/.3)),lift=p=>[p[0],p[1]+up,p[2]],s={};for(const m of whole(t)?[1,-1]:[t.d<0?-1:1])s[m]=lift(aside(rib(t,.46+.16*h2(t.id,m+3)),t,0,m*w*(.8+.4*h2(t.id,m+5)),-w*(.22+.3*h2(t.id,m+7))));return{a:lift(rib(t,.02)),e:lift(rib(t,1.16)),s}},
  leafHue=t=>{const k=.84+.32*h2(t.id,1);return[[.24,.80*k],[.52,.92*k],[1.08,1.05*k]]},SNOW_=[[.4,1],[.6,1],[1,1]],
  // a corner that started out u of the way down the fold of that leaf. A bough bends, and the leaf went straight across the bend, so it has to start that much off the curve (k)
  onto=(o,p,u)=>{const q=way(p,mixc(o.a,o.e,u));q.k=u>0&&u<1?u*(1-u)*(1.14/(.02+1.14*u))**2:0;return q};
/* Step one. Each twig is a little feather with a crease down it and a ragged edge, and there's one plain dark leaf under the lot of them so you don't see through.
   A feather starts out as the leaf above, cut into teeth that all still fit together. Once there are needles it draws in to a dark ragged strip down the middle of them, to hold them together */
const feathers=(C,l,snow,teeth=3,wide=.074)=>{C.o={};{const p=[[.07,-.012,0],[.52,.004,0],[.46,-.034,.205],[.46,-.034,-.205],[.96,-.012,0]],d=[.0,.60],e=[.12,.74],f=[.34,.86],flat=[.52,-.012,0],[B,M,L,R,E]=p.map((q,i)=>way(q,snow&&i===1?flat:q,[q[0],-.012,0])),m=snow?hue(e,mix2(d,f,.506)):e;C.tri(B,L,M,d,e,m);C.tri(L,E,M,e,f,m);C.tri(E,R,M,f,e,m);C.tri(R,B,M,e,d,m)}
  for(const t of l){const H=wide*(.70+.6*Math.min(1,t.L/.3)),k0=.84+.32*h2(t.id,1),o=leafOf(t),[ca,cs,ce]=leafHue(t),tone=q=>mix2(ca,ce,q);C.o={x0:t.x0,id:t.id};
  for(let k=0;k<teeth;k++){const u=k/teeth,v=(k+1)/teeth,a=onto(o,rib(t,u),u),b=onto(o,rib(t,v),v),q=(k+.75)/teeth,z=(k+.7)/teeth;for(const m of[1,-1]){const w=H*(.60+.60*Math.sin(Math.min(1,q)*2.4))*(.8+.4*h2(t.id,k,m+3)),tip=rib(t,(k+1.0+.4*h2(t.id,k,m+5))/teeth),n=.023*(.6+.6*Math.sin(Math.min(1,z)*2.4))*(.75+.5*h2(t.id,k,m+3)),h=(u+v)/2,c=aside(tip,t,0,m*w,-w*(.22+.3*h2(t.id,k,m+7))),g=o.s[m]?way(c,o.s[m]):onto(o,c,h);g.l=lay(aside(rib(t,(k+1.05+.3*h2(t.id,k,m+5))/teeth),t,0,m*n,-.008));
    C.tri(a,b,g,hue([.20+.16*q,.76*k0],tone(u),[.02,.62]),hue([.34+.2*q,.88*k0],tone(v),[.10,.70]),hue([.62+.42*q,1.03*k0],o.s[m]?cs:tone(h),[.34+.2*z,.84*k0]))}}
  const e=rib(t,1-.62/teeth),z=rib(t,1);C.tri(way(aside(e,t,0,H*.36,-H*.1),o.e,z),way(rib(t,1.2),o.e,z),way(aside(e,t,0,-H*.36,-H*.1),o.e,z),hue([.45,.93*k0],ce),hue([1.15,1.06*k0],ce),hue([.45,.93*k0],ce))}};
// step two. Needles, standing off all around the top and sides of every twig like a bottle brush. They grow straight out of it
const needles=(C,l,each=11,long=.041)=>{for(const t of l){C.o={x0:t.x0,id:t.id};const n=Math.max(4,Math.round(each*t.L/.33)),k0=.84+.32*h2(t.id,1);
  for(let j=0;j<n*3;j++){const q=(j+.2+.6*h2(t.id,j,2))/(n*3),p=rib(t,q),g=long*(1.08-.42*q*q)*(.72+.5*h2(t.id,j,1)),v=((j*.382+h2(t.id,j,3)*.25)%1-.5)*3.9,f=.42+.5*h2(t.id,j,5),w=.0056,z=k0*(.88+.24*h2(t.id,j,4)),r=Math.sqrt(1-f*f),up=Math.cos(v);C.tri(way(aside(p,t,-w,0),p),way(aside(p,t,w,0),p),way(aside(p,t,g*f,g*r*Math.sin(v),g*r*up),p),[.2,(.66+.08*up)*z],[.25,(.70+.08*up)*z],[.70+.34*q+.12*up,(.98+.10*up)*z])}
  const f=rib(t,1);for(let j=0;j<3;j++){const v=j/3*TAU+.4;C.tri(way(aside(f,t,0,.005),f),way(aside(f,t,0,-.005),f),way(aside(f,t,long*.95,Math.cos(v)*long*.36,Math.sin(v)*long*.36),f),[.5,.9*k0],[.5,.9*k0],[1.25,1.1*k0])}}};
/* Snow lying on it: a pad on every twig and a line of them down the middle. Each pad starts out as the one leaf of snow its twig had, if it had one, and the ridge the bough had sinks in under the rest (RIDGE: its corners, and which three make each face) */
const RIDGE=[[[.05,.004,0],[.42,-.002,.085],[.93,.002,0],[.42,-.002,-.085]],[.5,.028,0]],
  pads=(C,l)=>{const pad=(a,b,w,h,o)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],dx=b[0]-a[0],dz=b[2]-a[2],q=Math.hypot(dx,dz)||1,at=(p,s)=>s?way(p,s):o?onto(o,p,.5):way(p,m),k=o?[.7,1]:[.5,1],s=(n,e)=>o?.s[n]?SNOW_[1]:k,L=at([m[0]-dz/q*w,m[1]+.002,m[2]+dx/q*w],o?.s[1]),R=at([m[0]+dz/q*w,m[1]+.002,m[2]-dx/q*w],o?.s[-1]),t=at([m[0],m[1]+h,m[2]]),A=at(a,o?.a),B=at(b,o?.e),x=hue([.35,1],o?SNOW_[0]:k),y=hue([.7,1],o?SNOW_[2]:k),u=hue([.5,1],s(1)),v=hue([.5,1],s(-1)),z=hue([1,1],k);C.tri(A,L,t,x,u,z);C.tri(L,B,t,u,y,z);C.tri(B,R,t,y,v,z);C.tri(R,A,t,v,x,z)};
  for(const t of l){C.o={x0:t.x0,id:t.id,made:2};pad(rib(t,.04),rib(t,.97),.036*(.7+.6*Math.min(1,t.L/.3)),.02,whole(t)?leafOf(t,.05,.024):null)}C.o={made:2};for(let i=0;i<5;i++)pad([.05+i*.17,.004,0],[.25+i*.175,.006,0],.034*(1-i*.13),.024);
  const[e,m]=RIDGE,sink=p=>way([p[0],.002,0],p);for(let i=0;i<4;i++)C.tri(sink(e[i]),sink(e[(i+1)%4]),sink(m),[.35,1],[.35,1],[.8,1])};
/* A pine carries its needles in tufts at the ends of bare twigs. There are 5 wide ones to a tuft on the tree in between. Each of those splits into 3, and then 25 more come up around them.
   pins: n of them. q: which way each one points, o: where it's rooted, p and c: its three corners and their colors */
const pins=(t,n,long,w,by=0)=>[...Array(n)].map((_,j)=>{const u=(j+.5)/n,y=1-1.25*u,r=Math.sqrt(Math.max(0,1-y*y)),v=j*2.39996+t.id+by,q=[y,Math.sin(v)*r,Math.cos(v)*r],i=j+by*40,g=long*(.8+.4*h2(i,t.id)),o=rib(t,1-.34*u),k=(.86+.28*h2(t.id,1))*(.8+.35*h2(i,t.id,2)),b=[-q[2]*w,0,q[0]*w];return{q,o,p:[aside(o,t,-b[0],-b[2]),aside(o,t,b[0],b[2]),aside(o,t,q[0]*g,q[2]*g,q[1]*g*.85+g*.18)],c:[[.12,.7*k],[.16,.74*k],[.75+.4*y,1.04*k]]}}),
  // the twigs on a pine, and the 5 wide ones on each
  PINE=()=>twigs(5,.32),broad=t=>pins(t,5,.132,.036),
  stick=(C,t)=>{const a=rib(t,0),e=lay(rib(t,1));C.o={x0:t.x0,id:t.id,made:1};for(const m of[1,-1])C.tri(way(aside(a,t,0,.005*m),a),way(aside(a,t,0,0,.008),a),e,[.35,.9],[.35,1],[.35,1])},
  tufts=(C,l,step)=>{if(step===1){/* the stick they were on narrows down to nothing while the real one grows in it */C.o={};const on=(x,y,z)=>way([x,-.003,0],[x,y,z]),B=on(.07,-.012,0),L=on(.46,-.034,.03),M=on(.52,.004,0),R=on(.46,-.034,-.03),E=on(.96,-.012,0),d=[0,.60],e=[.12,.74],f=[.34,.86];C.tri(B,L,M,d,e,e);C.tri(L,E,M,e,f,e);C.tri(E,R,M,f,e,e);C.tri(R,B,M,e,d,e)}
    for(const t of l){const few=broad(t);if(step<2)stick(C,t);C.o={x0:t.x0,id:t.id};
    if(step>1){for(const n of pins(t,25,.125,.0045,.7))C.tri(...n.p.map(p=>way(p,n.o)),...n.c);C.o.made=1;const e=rib(t,1);for(let j=0;j<4;j++){const v=j/4*TAU,x=(j+1)/4*TAU,s=.008;C.tri(way(aside(e,t,0,Math.cos(v)*s,Math.sin(v)*s),e),way(aside(e,t,0,Math.cos(x)*s,Math.sin(x)*s),e),way(aside(e,t,.05,0,.01),e),[1.1,1],[1.1,1],[1.6,1.1],lay(e))}continue}
    // every wide one has to turn into something, so first each picks whichever's nearest, and then the rest pick theirs
    const l=pins(t,15,.122,.0135),thin=pins(t,15,.122,.006),like=(a,b)=>a.q[0]*b.q[0]+a.q[1]*b.q[1]+a.q[2]*b.q[2],from=[];for(const f of few){let k=-1;l.forEach((n,i)=>{if(!from[i]&&(k<0||like(n,f)>like(l[k],f)))k=i});from[k]=f}
    l.forEach((n,i)=>{const f=from[i]||few.reduce((a,b)=>like(n,b)>like(n,a)?b:a);C.tri(...n.p.map((p,e)=>way(p,f.p[e],thin[i].p[e])),...n.c.map((c,e)=>hue(c,f.c[e])))})}};
/* ---------- trunks ----------
   S sides, every other one a ridge. The ridges wander as they climb, and break where the bark's cracked across. axis: where the middle of it is at some height, for the ones that lean and twist */
const pole=(C,{r,ys,S=16,deep=.13,cut=.12,wander=.8,twist=0,crack=.16,flare=.55,lobes=5,moss=0,seed=1,axis=()=>[0,0],tone=[.12,.9],jag=0,round=0})=>{C.o={made:1};
  const wide=y=>{let i=0;while(i<r.length-2&&y>r[i+1][0])i++;return lerp(r[i][1],r[i+1][1],clamp((y-r[i][0])/(r[i+1][0]-r[i][0]),0,1))};
  const ring=ys.map((y,j)=>{const[ax,az]=axis(y),w=wide(y),l=[];for(let i=0;i<S;i++){const up=i%2===0,a=(i+(up?0:.9*(h2(i,seed)-.5))+wander*2*(vn(y*16,seed*3.1+i*.21)-.5))/S*TAU+twist*y,brk=up&&h2(i,j,seed)<crack&&j>0&&j<ys.length-1,rough=.55+.9*vn(y*26,i*3.7+seed),q=w*(1+(up&&!brk?deep*.5*rough:-cut*rough*(brk?.45:1))+flare*Math.max(0,1-(y+.02)/.055)**2*(.4+.6*Math.max(0,Math.cos(a*lobes+seed)))),low=(.70+.40*smooth(-.01,.10,y))*(.86+.28*h2(i,j,seed+4)),t=up&&!brk?tone[1]*(.8+.35*h2(i,j,seed+2)):tone[0]+.2*h2(i,j,seed+3)+(brk?.12:0),
      green=moss&&(round?vn(i*.55,y*30,seed)>.60:Math.cos(a-1.1)>.15+.5*h2(i,j,seed+6))&&y<moss*(.35+.9*vn(i*.7,seed,j*.3));l.push({p:Object.assign([ax+Math.cos(a)*q,y+(jag&&j===ys.length-1?jag*(h2(i,seed+8)-.35):0),az+Math.sin(a)*q],{c:[ax,y,az]}),k:green?[up?.55+.4*h2(i,j,9):.1,low,2]:[t,low]})}return{l,c:[ax,y,az]}});
  for(let j=0;j<ring.length-1;j++)for(let i=0;i<S;i++){const A=ring[j].l[i],B=ring[j].l[(i+1)%S],D=ring[j+1].l[(i+1)%S],E=ring[j+1].l[i],c=ring[j].c;if((i+j)&1){C.tri(A.p,B.p,E.p,A.k,B.k,E.k,c);C.tri(B.p,D.p,E.p,B.k,D.k,E.k,c)}else{C.tri(A.p,B.p,D.p,A.k,B.k,D.k,c);C.tri(A.p,D.p,E.p,A.k,D.k,E.k,c)}}return wide};
// bark that comes in plates. P of them around, each one so many rows tall (at least, and how many more it might be), and every one starts at its own height
const plates=(C,{r,ys,P,tall,few,edge,deep,rise,wander,moss=0,seed})=>{const S=P*3;C.o={made:1};const wide=y=>{let i=0;while(i<r.length-2&&y>r[i+1][0])i++;return lerp(r[i][1],r[i+1][1],clamp((y-r[i][0])/(r[i+1][0]-r[i][0]),0,1))},rowsOf=[...Array(P)].map((_,p)=>{const l=[];let n=0,k=Math.floor(h2(p,seed,3)*tall[0]);for(let j=0;j<ys.length;j++){if(k<=0){l.push([1,n++]);k=tall[0]+Math.floor(h2(p,n,seed+7)*tall[1])}else l.push([0,n]);k--}return l});
  const ring=ys.map((y,j)=>{const w=wide(y),l=[];for(let i=0;i<S;i++){const p=i/3|0,e=i%3,[crack,n]=rowsOf[p][j],brk=crack&&j>1&&!few,dip=e===2||brk,a=(p+edge[e]+wander*(vn(y*13+(e===1?.4:0),p*2.3+seed)-.5)+.17*(h2(i,j,seed+9)-.5))/P*TAU,rough=.5+1.0*h2(i,j,seed),q=w*(1+(dip?-deep*(e===2?1:.9)*(.7+.6*h2(i,j,seed+1)):rise*rough)+.45*Math.max(0,1-(y+.02)/.05)**2*(.4+.6*Math.max(0,Math.cos(a*5+seed)))),low=(.70+.40*smooth(-.01,.09,y))*(.9+.2*h2(i,j,5)),green=moss&&!dip&&Math.cos(a-1.1)>.1+.6*h2(i,j,seed+6)&&y<moss*(.35+.9*vn(p*.7,seed,j*.3));
    l.push({p:Object.assign([Math.cos(a)*q,y,Math.sin(a)*q],{c:[0,y,0]}),k:green?[.35+.6*h2(i,j,9),low,2]:[dip?(brk?-.08:.02)+.14*h2(i,j,6):.52+.55*h2(p,n,seed+3)+.16*(h2(i,j,seed+4)-.5),low]})}return l});
  for(let j=0;j<ring.length-1;j++)for(let i=0;i<S;i++){const A=ring[j][i],B=ring[j][(i+1)%S],D=ring[j+1][(i+1)%S],E=ring[j+1][i];C.quad(A.p,B.p,D.p,E.p,A.k,B.k,D.k,E.k,[0,ys[j],0])}};
// a limb with nothing on it, and a fork partway. thin: how thick it starts out, which is nothing if the cut before this one hasn't got it, and split: the same for its forks
const limb=(C,y,a,l,r,o={})=>{const{up=.1,bend=.25,forks=1,n=3,at=[0,0],tone=.7,seed=0,thin=0,split=thin}=o;C.o={made:1,thin};const P=(q,b=0)=>{const v=a+bend*q+b;return[at[0]+Math.cos(v)*l*q,y+up*l*q+.10*l*Math.sin(q*3+seed)*(h2(seed,y*99)-.5),at[1]+Math.sin(v)*l*q]};
  const run=(A,B,ra,rb)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],q=Math.hypot(...d)||1,h=Math.hypot(d[0],d[2])||1e-6,s=[-d[2]/h,0,d[0]/h],u=[-d[0]*d[1]/(h*q),h/q,-d[2]*d[1]/(h*q)],R=(c,w)=>{const k=[];for(let i=0;i<n;i++){const v=i/n*TAU+.5;k.push(Object.assign([0,1,2].map(e=>c[e]+(s[e]*Math.cos(v)+u[e]*Math.sin(v))*w),{c}))}return k},a0=R(A,ra),b0=R(B,rb);for(let i=0;i<n;i++){const j=(i+1)%n,e=.75+.35*Math.max(0,Math.sin((i+.5)/n*TAU+.5));C.quad(a0[i],a0[j],b0[j],b0[i],[tone,e],[tone,e],[tone+.1,e],[tone+.1,e],[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2])}};
  const m=P(.5),e=P(1);run(P(.02),m,r,r*.62);run(m,e,r*.62,r*.12);C.o.thin=split;for(let i=0;i<forks;i++){const s=i%2?1:-1,q=.45+.3*h2(i,seed,3),f=P(q),g=P(Math.min(1,q+.34),s*(.34+.2*h2(i,seed)));run(f,[g[0],g[1]+l*.1*(h2(i,seed,5)-.4),g[2]],r*.45,r*.08)}};
const rows=(a,b,c,d,e)=>{const l=[-.05,-.022,0];for(let y=a;y<b-a*.4;y+=a+.004)l.push(y);for(let y=b;y<d;y+=c)l.push(y);l.push(d,e);return l};
// something round that isn't straight, along these points, this thick at each and n sides around. It starts out as the line down the middle of itself. tone: how light, twist: how far it turns from one to the next
const tube=(C,l,R,n,{tone=.7,seed=0,twist=.2}={})=>{const{add,sub,unit,cross}=Boughs,g=[];let s=null;l.forEach((p,j)=>{const f=unit(sub(l[Math.min(l.length-1,j+1)],l[Math.max(0,j-1)]));s=unit(s?cross(cross(f,s),f):cross(Math.abs(f[1])>.9?[1,0,0]:[0,1,0],f));const u=cross(f,s),o=[];for(let i=0;i<n;i++){const a=i/n*TAU+j*twist+seed,r=R[j]*(.80+.42*h2(i,seed,2));o.push(Object.assign(add(add(p,s,Math.cos(a)*r),u,Math.sin(a)*r),{c:p}))}g.push(o)});
    for(let j=0;j<g.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=g[j][i],b=g[j][k],up=((a[1]+b[1])/2-l[j][1])/(R[j]||1e-6),e=(.76+.32*clamp(up,0,1))*(.90+.2*h2(i,j,seed)),m=tone+.5*(h2(i,seed,3)-.5);C.quad(a,b,g[j+1][k],g[j+1][i],[m,e],[m,e],[m+.08,e],[m+.08,e],mixc(l[j],l[j+1],.5))}},
  // the same points with the corners taken off, m steps from each to the next, and how thick it is at every one
  eased=(l,R,m)=>{const p=smoothly_(l,m);return[p,p.map((_,i)=>{const j=Math.min(l.length-2,i/m|0);return lerp(R[j],R[j+1],i/m-j)})]};
/* What a dead one has on it: limbs, along the same lines as the ones it had (bare, boughs.js), knuckled where they turn over, with a fork or two more than you could see from back there. And every beard comes apart into strands, hung from where it hung */
const gaunt=(C,parts)=>{for(const p of parts)if(p.what==='bare'){const[{A,B:M},{B:E}]=p.w,r=p.r,i=p.i,k=(a,b,q,s)=>mixc(a,b,q).map((v,e)=>v+.006*(h2(i,s,e)-.5));C.o={made:1,thin:0};tube(C,[A,k(A,M,.5,1),M,k(M,E,.5,2),E],[r*1.04,r*.80,r*.60,r*.40,r*.16],5,{tone:.78,seed:i});
      p.w.slice(2).forEach(({A,B},j)=>{const m=k(A,B,.55,j+3);tube(C,[A,m,B],[r*.38,r*.28,r*.10],3,{tone:.7,seed:i+j});for(const s of[1,-1])tube(C,[m,[m[0]+(B[0]-m[0])*.8+s*.011,m[1]+.012*(h2(i,j,s+9)-.3),m[2]+(B[2]-m[2])*.8-s*.011]],[r*.22,r*.07],3,{tone:.6,seed:i+j+5})})}
    else if(p.what==='beard')p.hairs.forEach(({l,e,B,v},i)=>{const at=half(l,e);C.o={made:2,at};for(let j=0;j<5;j++){const u=(j+.5)/5,a=mixc(l,e,u),q=h2(i,j,4),d=[B[0]+(e[0]-l[0])*(u-.5)*1.3+.006*(h2(i,j,5)-.5),a[1]+(B[1]-a[1])*(.62+.55*q),B[2]+(e[2]-l[2])*(u-.5)*1.3+.006*(h2(i,j,6)-.5)],w=.0011+.0006*q,m=mixc(a,d,.5),s=h2(i,j,7)*TAU,x=Math.cos(s)*w,z=Math.sin(s)*w,L=[m[0]-x*1.3,m[1],m[2]-z*1.3],R=[m[0]+x*1.3,m[1],m[2]+z*1.3],c=[.30+.3*q,.95*v],o=[.75+.5*q,1.05*v],y=[a[0],a[1],a[2]-1];C.tri([a[0]-x,a[1],a[2]-z],[a[0]+x,a[1],a[2]+z],R,c,c,c,y);C.tri([a[0]-x,a[1],a[2]-z],R,L,c,c,c,y);C.tri(L,R,d,c,c,o,y)}})};
const trunk=[
  // Douglas fir: long narrow plates with deep furrows between, moss on the shady side, dead twigs under the crown
  (C,few)=>{const r=[[-.05,.037],[.02,.024],[.16,.0195],[.3,.0155],[.6,.0088],[.965,.002]];if(few)return pole(C,{r,ys:[-.05,0,.07,.17,.38,.62,.965],S:18,deep:.20,cut:.15,crack:.1,wander:.6,moss:.08,seed:1,tone:[.10,.95]});plates(C,{r,ys:rows(.0155,.2,.048,.62,.965),P:9,tall:[3,3],edge:[.24,.72,.98],deep:.17,rise:.10,wander:.7,moss:.08,seed:1});for(let i=0;i<13;i++)limb(C,.035+i*.0135,i*2.4+.6,.035+.05*h2(i,3),.0021,{up:-.12-.2*h2(i,5),seed:i,forks:1+i%2,tone:.45})},
  // hemlock: the same, finer and shallower
  (C,few)=>{const r=[[-.05,.037],[.02,.024],[.16,.0195],[.21,.0175],[.35,.0125],[.95,.0015]];if(few)return pole(C,{r,ys:[-.05,0,.07,.17,.33,.6,.95],S:18,deep:.14,cut:.10,crack:.1,wander:.6,moss:.11,seed:2,tone:[.12,.95]});plates(C,{r,ys:rows(.0165,.2,.05,.62,.95),P:9,tall:[2,3],edge:[.2,.76,.98],deep:.10,rise:.07,wander:.6,moss:.11,seed:2});for(let i=0;i<8;i++)limb(C,.02+i*.012,i*2.4+.2,.03+.04*h2(i,3),.0017,{up:-.25,seed:i+20,forks:2,tone:.4})},
  // ponderosa: big orange plates with dark cracks around every one
  (C,few)=>{plates(C,{r:[[-.05,.037],[.02,.0255],[.16,.0228],[.3,.0202],[.56,.015],[.72,.0113],[.93,.0052],[.97,.0035]],ys:few?[-.05,-.012,.03,.09,.16,.25,.36,.50,.68,.90,.95]:rows(.0155,.23,.038,.72,.95),P:8,few,tall:few?[1,2]:[3,2],edge:[.13,.80,.965],deep:.12,rise:.075,wander:.34,seed:3});if(!few)for(let i=0;i<7;i++)limb(C,.19+i*.034,i*2.3,.045+.04*h2(i,3),.0036,{up:.05-.25*h2(i,8),seed:i+40,forks:1+i%2,tone:.2,n:4})},
  // subalpine fir: thin gray skin, pale with lichen
  (C,few)=>{pole(C,{r:[[-.05,.037],[.02,.024],[.16,.0195],[.2,.018],[.335,.0125],[.98,.0015]],ys:few?[-.05,0,.07,.17,.32,.6,.98]:rows(.018,.2,.055,.62,.98),S:12,deep:.05,cut:.05,crack:.34,moss:.5,round:1,tone:[.35,.95],seed:4})},
  // a standing dead one: silver, split down its length, broken off at the top
  (C,few,parts)=>{const{PTS:X,RAD:R}=Boughs,mid=parts.find(p=>p.what==='trunk').axis,axis=y=>{const p=mid(y);return[p[0],p[2]]},top=X.at(-1)[1];pole(C,{r:X.map((p,i)=>[p[1],R[i]*1.02]),ys:few?[-.05,0,.05,.12,.21,.32,.45,.60,.75,top]:[-.05,-.02,.004,.03,.06,.09,.12,.155,.19,.23,.27,.32,.37,.43,.49,.56,.63,.70,.77,.82,top],S:few?12:14,deep:.09,cut:.24,crack:.03,wander:.5,twist:1.9,flare:.7,tone:[.0,.95],seed:5,axis,jag:.05});
    if(few)return;gaunt(C,parts);for(let i=0;i<7;i++){const y=.12+.09*i;limb(C,y,i*2.1+1,.02+.02*h2(i,6),.003,{at:axis(y),up:.2,seed:i+9,forks:0,n:4,tone:.6})}
    // where something's been after the bugs
    for(const[y,a]of[[.205,.7],[.345,.95],[.41,3.4]]){const[ax,az]=axis(y),r=.0205-.011*y,o=[ax+Math.cos(a)*r*1.05,y,az+Math.sin(a)*r*1.05],l=[];for(let i=0;i<7;i++){const v=i/7*TAU;l.push([o[0]-Math.sin(a)*Math.cos(v)*.0042,o[1]+Math.sin(v)*.0062,o[2]+Math.cos(a)*Math.cos(v)*.0042])}C.o={made:1,at:o};for(let i=0;i<7;i++)C.tri([o[0]-Math.cos(a)*.001,o[1],o[2]-Math.sin(a)*.001],l[i],l[(i+1)%7],[-.1,.3],[-.05,.5],[-.05,.5],[ax,y,az])}}];
/* desert juniper, the whole tree at once, since the whole tree's only as tall as a bough is long. There's a sprig wherever the near one has a leaf (perch, boughs.js), and more between them from right up close. The trunk's the same one too, every fork of it, with its bark in strips.
   step: 0 the first one, 2 the closest, 3 only the trunk, for the tree in between */
const juniper=(C,step)=>{const few=step===3,{LIMBS,THICK,CLOUDS,perch,sunny,unit,cross}=Boughs;if(step!==2)LIMBS.forEach((l,i)=>{const[p,R]=eased(l,THICK[i],few?2:4);C.o={made:1};tube(C,p,R.map(r=>r*1.03),(few?[9,6]:[13,8])[i?1:0],{tone:.55,seed:i,twist:few?.28:.16})});if(few)return C;
  const n=step?150:46,w=step?3:8;CLOUDS.forEach(([x,y,z,r],i)=>{const c=[x,y-r*.04,z];for(let k=0;k<n;k++){const{d,dir,out}=perch(k,n,i),j=h2(k,i,52),g=(step?.040:.061)*(.75+.6*j),b=[x+d[0]*(r*.80-.010)-dir[0]*g*.25,y+d[1]*(r*.58-.010)-dir[1]*g*.25,z+d[2]*(r*.80-.010)-dir[2]*g*.25],s=unit(cross(dir,out)),u=(.80+.36*j)*(.78+.30*smooth(-.6,.6,d[1])),sun=(sunny(y+d[1]*r)-.80)/.32;C.o={at:b,gone:!step};
      // little ones down both sides of a twig, and one at the end of it
      for(let q=0;q<w;q++){const last=q===w-1,t=last?.62:.72*(q+.3)/w,a=last?.1:(q&1?-1:1)*(.55+.4*h2(k,i,q+20)),o=.05+.5*(h2(k,i,q+40)-.3),e=unit([0,1,2].map(e=>dir[e]+s[e]*a+out[e]*o)),v=unit(cross(e,out)),L=g*.46*(.8+.5*h2(k,i,q+30)),p=(x,y=0)=>[0,1,2].map(m=>b[m]+dir[m]*g*t+e[m]*L*x+v[m]*L*.24*y),h=(.86+.28*h2(k,q,i))*u;C.tri(p(0,1),p(0,-1),p(1),[.22+.22*sun,.98*h],[.22+.22*sun,.98*h],[.80+.50*sun,1.18*h],c)}}
    if(step)for(let j=0;j<6;j++){const{d}=perch(j*7+3,48,i),o=[x+d[0]*r*.86,y+d[1]*r*.62+.004,z+d[2]*r*.86],q=.0052,p=[[q,0,0],[0,0,q],[-q,0,0],[0,0,-q]].map(e=>[o[0]+e[0],o[1],o[2]+e[2]]),u=[o[0],o[1]+q,o[2]],l=[o[0],o[1]-q,o[2]];C.o={at:o,made:2};for(let n=0;n<4;n++){C.tri(p[n],p[(n+1)%4],u,[.6,1],[.6,1],[1,1.1],o);C.tri(p[n],p[(n+1)%4],l,[.3,.8],[.3,.8],[.1,.7],o)}}});return C};

/* ---------- where the boughs go ----------
   Right where the near tree has them, since that wrote each one down as it drew it (row, boughs.js).
   Fourteen numbers each: how high, which way (cos, sin), how long, half how wide, how it bends (twice), how far its edges hang, how light, which tree, which one it is, and where its tip is */
const PER=14,boughs=(kind,parts)=>Float32Array.from(parts.filter(p=>p.row).flatMap(({row:r},i)=>{const c=Math.cos(r.a),s=Math.sin(r.a),b=4*r.half-r.tip;return[r.y-.024,c,s,r.len,r.wide,b,r.tip-b,r.hang,r.lum,kind,i,c*r.len,r.y+r.tip,s*r.len]}));

/* ---------- the one in between ----------
   The tree you see from about 35 feet on in. It gets drawn instead of the near one as soon as you're close enough for it to matter, and it holds the finer cuts together: they grow out of it, and what they don't cover is still this.
   Every corner knows two places to be, where it is on the near tree and where it belongs on a better one (grown), and the same for its color (tone). So from 35 feet it is the near tree, and nobody can tell it got swapped.
   From there in every finger of a feathered bough comes apart into twigs. They all start out lying right on it, the same color, so there's nothing to see until they spread. What was between the fingers draws in to a narrow dark leaf under the lot of them, and the dark middle shrinks until there's a trunk. A limb with its leaf in pairs already has most of its twigs, so those just turn into the ones they're nearest to.
   A bough goes by how far off it is as well as the tree, so it's always done by the time a finer cut wants to start on it.
   Trunks have a different number of sides at every step, so those can't turn into each other. The better one starts out thin, inside the near one, and comes up through it, and once it's out the near one shrinks away in there. The same goes for the finest one.
   spot: which bough a corner's on, by where the bough's tip is and how high it starts (w, more than 0). Anything else says where the middle of it is, and in w what becomes of it:
   0 nothing. -1 to -2 it comes up early, and draws back in by that much (0 to 1) once the finer cut's here. -3 it goes, late. 10 less than any of those is the same, neither early nor late */
const REACH=10.7,trunkOff=(c,m)=>{const x=m[12]-c.x,y=m[13]-c.y,z=m[14]-c.z,u=m[4],v=m[5],w=m[6],k=clamp(-(x*u+y*v+z*w)/(u*u+v*v+w*w||1),0,1);return Math.hypot(x+u*k,y+v*k,z+w*k)};
// three even numbers for each twig on each bough. The shader rolls the very same ones, so when the finer cut takes over, a twig's right where it was
const dice=(a,b)=>{let n=Math.imul(a,1597334677)^Math.imul(b,3812015801);n=Math.imul(n^n>>>15,2246822519);n^=n>>>13;return[n&1023,n>>>10&1023,n>>>20&1023].map(v=>v/1023)};
// where a corner cut lying flat on the table ends up once its bough's on the tree. t, q: the bough's numbers. x0, id: the twig it's on
const hung=(t,q,[x,y,z],x0,id)=>{if(id){const r=dice(t[q+10],id),a=(r[0]-.5)*.5,l=.74+.46*r[1],c=Math.cos(a)*l,s=Math.sin(a)*l,u=x-x0,v=z*HALF_,X=u*c-v*s,Z=u*s+v*c;x=x0+X;y=y*l+(r[2]-.5)*.24*Math.hypot(X,Z);z=Z/HALF_}
  const X=x*t[q+3],Z=z*t[q+4],h=t[q]+.024+t[q+5]*x+t[q+6]*x*x-t[q+7]*Math.abs(z)+y*t[q+3];return[t[q+1]*X-t[q+2]*Z,h,t[q+2]*X+t[q+1]*Z]};
class Grown{
  constructor(kit,kind){this.kit=kit;this.kind=kind;this.n=0;this.a=new Float32Array(16*8192);this.ix=[]}
  // out of the shader's own box of paint (kit). m: dark to light, made: what of, k: how much shade it sits in
  tint([m,made,k],lum=1){const i=this.kind*6+(made>1.5?4:made>.5?2:0),a=this.kit[i],b=this.kit[i+1],q=k*(made>.5?1:lum);return[Math.max(0,lerp(a.x,b.x,m))*q,Math.max(0,lerp(a.y,b.y,m))*q,Math.max(0,lerp(a.z,b.z,m))*q]}
  // one more corner. a: where it is on the near one, b: where it ends up. c, d: its color both times. s, w: its spot
  at(a,b,c,d,s,w){const i=this.n*16;if(i+16>this.a.length){const o=this.a;this.a=new Float32Array(o.length*2);this.a.set(o)}const A=this.a;A[i]=a[0];A[i+1]=a[1];A[i+2]=a[2];A[i+3]=b[0];A[i+4]=b[1];A[i+5]=b[2];A[i+6]=c[0];A[i+7]=c[1];A[i+8]=c[2];A[i+9]=d[0];A[i+10]=d[1];A[i+11]=d[2];A[i+12]=s[0];A[i+13]=s[1];A[i+14]=s[2];A[i+15]=w;return this.n++}
  // triangles, by which corner. from: where counting starts
  face(l,from=0){for(const i of l)this.ix.push(from+i)}
  // a tree's one tall and its colors stop at one, so all but the spots go down to half the size, in steps of about a fortieth of an inch
  shape(){const g=new T.BufferGeometry(),n=this.n,A=this.a,q=new Int16Array(n*16),s=new Float32Array(n*4),b=new T.InterleavedBuffer(q,16);for(let i=0,j=0;i<n*16;i+=16,j+=4)for(let e=0;e<4;e++){for(let k=0;k<3;k++)q[i+e*4+k]=Math.round(clamp(A[i+e*3+k],-1,1)*32767);s[j+e]=A[i+12+e]}
    ['position','grown','color','tone'].forEach((k,e)=>g.setAttribute(k,new T.InterleavedBufferAttribute(b,3,e*4,true)));g.setAttribute('spot',new T.BufferAttribute(s,4));g.setIndex(new T.BufferAttribute(n>65535?Uint32Array.from(this.ix):Uint16Array.from(this.ix),1));return g}
}
const ZERO=[0,0,0],pick3=(a,i)=>[a[i*3],a[i*3+1],a[i*3+2]],half=(a,b)=>mixc(a,b,.5),
  // which corners of a cut are really the same one. at: the first of each, ix: which of those each corner is
  once=C=>{const seen=new Map(),at=[],ix=[];for(let i=0;i<C.p.length/3;i++){const k=[...pick3(C.p,i),...pick3(C.c,i),...pick3(C.r,i)].join();let j=seen.get(k);if(j===undefined){seen.set(k,j=at.length);at.push(i)}ix.push(j)}return{at,ix}},
  // who starts out where. spots, l: how far along the bough each place is, and each one that needs a place. Every place gets whichever's nearest, so none of them's left empty, and then the rest go to the place nearest them. Gives back each one's place, and whether it got picked for it
  seat=(spots,l)=>{const to=[];spots.forEach((x,k)=>{let b=-1;l.forEach((v,i)=>{if(!to[i]&&(b<0||Math.abs(v-x)<Math.abs(l[b]-x)))b=i});if(b>=0)to[b]=[k,true]});return l.map((v,i)=>to[i]||[spots.reduce((a,x,k)=>Math.abs(v-x)<Math.abs(v-spots[a])?k:a,0),false])};
/* D: the near tree and its parts (draw, boughs.js). t: its boughs, as numbers */
const between=(kind,D,t,snow,kit)=>{const G=new Grown(kit,kind),P=D.p,K=D.c,plain=D.n-(D.caps?.length||0),pine=kind===2,
  // the snow that's lying on a triangle, if there is any
  over=new Map((D.caps||[]).map((b,i)=>[b,plain+i])),at=(i,e)=>[P[i*9+e*3],P[i*9+e*3+1],P[i*9+e*3+2]],hue_=(i,e)=>[K[i*9+e*3],K[i*9+e*3+1],K[i*9+e*3+2]],tri=i=>[0,1,2].map(e=>[at(i,e),hue_(i,e)]),
  // triangles that stay triangles, and the snow on them. to: where a corner goes, w and spot: what becomes of it after that. Each gets asked where the corner is, which triangle it's on, and which corner of that it is. hue: another color, if it ends up one
  keep=({at:i0,n},to=a=>a,w=0,spot=()=>ZERO,hue)=>{for(let i=0;i<n;i++)for(const j of over.has(i0+i)?[i0+i,over.get(i0+i)]:[i0+i])for(let e=0;e<3;e++){const a=at(j,e),c=hue_(j,e);G.ix.push(G.at(a,to(a,i,e),c,hue||c,spot(a,i,e),w))}},
  // a bare stick thins out to the line down the middle of it once there's a better one. Its triangles go around it in pairs
  thin=s=>keep({at:s.at,n:s.n*2},a=>a,-12,(a,i,e)=>e===0||e===1&&!(i&1)?s.A:s.B),
  // a cut that's on its way in. w: what becomes of it after
  come=(f,w)=>{const C=new Cut();f(C);const{at,ix}=once(C),z=G.n;for(const i of at){const b=pick3(C.p,i),c=pick3(C.r,i),q=G.tint(pick3(C.c,i));G.at(mixc(c,b,.75),b,q,q,c,w)}G.face(ix,z)};
  /* Every twig a bough ends up with, lying flat: its corners and their colors on the better one, how far out its point is, and which side it's on (0 and 1, and 2 for the one at the very end). a, e: its two ends. On a pine it's every needle there is, and then x, y are the two at the foot of it */
  const l=t?pine?PINE().flatMap(t=>{const z=new Cut();z.o={x0:t.x0,id:t.id};return broad(t).map(n=>{z.p.length=z.c.length=0;z.tri(...n.p.map(lay),...n.c);const p=[0,1,2].map(i=>pick3(z.p,i)),c=[0,1,2].map(i=>pick3(z.c,i)),o=p.findIndex(v=>v.join()===lay(n.p[2]).join()),r=[0,1,2].map(i=>(o+1+i)%3);/* foot, foot, point, still going around the same way */return{t,p:r.map(i=>p[i]),c:r.map(i=>c[i]),x:n.p[2][0],side:t.d?n.p[2][2]>0?0:1:2}})})
    :twigs(8).map(t=>{const o=leafOf(t),h=leafHue(t),s=snow&&whole(t)?leafOf(t,.05,.024):null;return{t,o,h:h.map(([m,k])=>[m,0,k]),s,x:t.x0+t.c*t.L*1.16,side:t.d?t.d>0?0:1:2}}):[],
    bySide=f=>{const to=new Map();for(const s of[0,1]){const q=l.filter(w=>w.side===s);seat(f,q.map(w=>w.x)).forEach((k,i)=>to.set(q[i],k))}return to},seats={},
    seated=(n,f)=>seats[n]??=bySide(f()),
    // the narrow leaf that's under all of them: trunk end, one edge, middle, tip, other edge. And how the snow lies on that, the same way around
    w=pine?.03:.205,UNDER=[[[.07,-.012,0],[0,0,.60]],[[.46,-.034,w],[.12,0,.74]],snow&&!pine?[[.52,-.012,0],[.172,0,.732]]:[[.52,.004,0],[.12,0,.74]],[[.96,-.012,0],[.34,0,.86]],[[.46,-.034,-w],[.12,0,.74]]].map(([p,c])=>[lay(p),c]),LIES=[RIDGE[0][0],RIDGE[0][1],RIDGE[1],RIDGE[0][2],RIDGE[0][3]].map((p,i)=>[lay(p),[i===2?.8:.35,2,1]]),
    // x: how far along the fold of it, 0 to 1
    fold=(u,x)=>[0,1].map(i=>x<=.5?mixc(u[0][i],u[2][i],x*2):mixc(u[2][i],u[3][i],x*2-1)),both=(a,b)=>[half(a[0],b[0]),half(a[1],b[1])];
  const bough=(p,q)=>{const s=[t[q+11],t[q+12],t[q+13]],y=t[q],lum=t[q+8],end=([v,c],x0=0,id=0)=>[hung(t,q,v,x0,id),G.tint(c,lum)],go=(a,b)=>G.at(a[0],b[0],a[1],b[1],s,y),u=UNDER.map(v=>end(v)),lies=snow&&LIES.map(v=>end(v)),
      // snow that isn't there yet, at some spot on the near one
      none=(a,b)=>[a[0],b[1]];
    /* a twig's leaf. a, e: where its two ends start out, and by side, where its edges do. Its snow's the same */
    const twig=(w,a,e,by,caps)=>{const{t:T_,o,h,s:S}=w,z=G.n,k=Object.keys(o.s);go(a,end([lay(o.a),h[0]],T_.x0,T_.id));go(e,end([lay(o.e),h[2]],T_.x0,T_.id));k.forEach((m,i)=>{go(by[m],end([lay(o.s[m]),h[1]],T_.x0,T_.id));G.face(m>0?[0,2+i,1]:[0,1,2+i],z)});if(!S)return;
      const g=G.n,[A,M,E]=SNOW_.map(([m,k])=>[m,2,k]),c=caps||{},to=(v,c)=>end([lay(v),c],T_.x0,T_.id),f=(b,v)=>go(b||none(a,v),v);f(c.a,to(S.a,A));f(c.e,to(S.e,E));f(c[1],to(S.s[1],M));f(c[-1],to(S.s[-1],M));G.face([0,2,1,0,1,3],g)};
    if(p.what==='bough'){const f=p.f,m=f+1>>1,crease=k=>k<=m?.5*k/m:.5+.5*(k-m)/(f-m),to=seated(f,()=>Array.from({length:f},(_,k)=>.30+.76*(k+.5)/f)),spot=w=>w.side>1?p.at+4*f:p.at+w.side*2*f+2*to.get(w)[0];
      // between two fingers, and the far half of the point. Snow comes in with it, wherever there wasn't any
      const web=(j,to)=>{const c=tri(j);G.ix.push(...c.map((a,e)=>go(a,to[e](u))));if(lies){const o=over.has(j)?tri(over.get(j)):null,g=both(c[0],both(c[1],c[2]));G.ix.push(...to.map((f,e)=>{const v=f(lies);return go(o?o[e]:none(g,v),v)}))}};
      for(const s of[0,1])for(let k=0;k<f;k++){const a=u=>fold(u,crease(k)),b=u=>fold(u,crease(k+1)),n=u=>u[s?4:1];web(p.at+s*2*f+2*k+1,s?[a,b,n]:[a,n,b])}
      const tip=u=>u[3],last=p.at+4*f;{const c=tri(last+1);G.ix.push(...c.map(a=>go(a,u[3])))}
      // where its fingers were, there are twigs now. Two halves of a leaf split a finger down the middle, and half of one has it all to itself
      const near=new Set();for(const w of l){const j=spot(w),c=tri(j),[p0,e,n]=w.side===0?c:w.side===1?[c[0],c[2],c[1]]:[c[1],c[2],c[0]];if(pine){const z=w.side===1?[p0,n,e]:[n,p0,e];G.ix.push(...z.map((a,i)=>go(a,end([w.p[i],w.c[i]],w.t.x0,w.t.id))));continue}
        const two=whole(w.t),o=over.has(j)?tri(over.get(j)):null,put=([p0,e,n])=>two?{a:both(p0,n),e,1:w.side===1?n:p0,[-1]:w.side===1?p0:n}:{a:n,e,1:p0,[-1]:p0},b=put([p0,e,n]),[q0,qe,qn]=!o?[]:w.side===0?o:w.side===1?[o[0],o[2],o[1]]:[o[1],o[2],o[0]];if(two&&o)near.add(j);twig(w,b.a,b.e,b,two&&o?put([q0,qe,qn]):null)}
      // snow on a finger that none of those took with them goes away into the point
      for(let j=p.at;j<p.at+4*f+2;j++){const web_=j<last&&(j-p.at)%2;if(over.has(j)&&!web_&&!near.has(j))G.ix.push(...tri(over.get(j)).map(a=>go(a,[u[3][0],a[1]])))}return}
    // a limb with its leaf in pairs. Each of those is a twig already, four triangles to it: both ends, the middle, both edges
    const f=(p.tufts.length-1)/2,to=seated(f,()=>Array.from({length:f},(_,k)=>{const u=.18+.61*k/Math.max(1,f-1);return u+(.54-.24*u)*.7})),line=x=>p.from(x);
    for(const w of l){const[k,own]=w.side>1?[0,true]:to.get(w),j=(w.side>1?p.tufts.at(-1):p.tufts[k*2+w.side]).at,c=[0,1,2,3].map(i=>tri(j+i)),[B,M,r]=c[0],E=c[1][2],L=c[2][2],T_=w.t,o=w.o,h=w.h;if(!own){twig(w,M,E,{1:L,[-1]:r});continue}
      const leaf=(o,h)=>{const g=(v,c)=>end([lay(v),c],T_.x0,T_.id),a=g(o.a,h[0]),e=g(o.e,h[2]),m=[mixc(a[0],e[0],.46),mixc(a[1],e[1],.46)],s=n=>o.s[n]?g(o.s[n],h[1]):m;return[a,m,s(-1),e,s(1)]},z=G.n,v=leaf(o,h);[B,M,r,E,L].forEach((a,i)=>go(a,v[i]));const faces=[[0,1,2],[2,1,3],[3,1,4],[4,1,0]];G.face(faces.flat(),z);
      if(snow){const S=w.s?leaf(w.s,SNOW_.map(([m,k])=>[m,2,k])):null;faces.forEach((n,i)=>{const o=over.has(j+i)?tri(over.get(j+i)):null;if(!S&&!o)return;G.ix.push(...n.map((e,x)=>S?go(o?o[x]:none(M,S[e]),S[e]):go(o[x],[v[1][0],o[x][1]])))})}}
    const sliver=(u,x0,x1)=>{const z=G.n,m=line(.5);[line(x0),m,m,line(x1),m].forEach((a,i)=>go([a,u[i][1]],u[i]));G.face([0,1,2,1,3,2,3,4,2,4,0,2],z)};sliver(u,.07,.96);if(lies)sliver(lies,.05,.93);
    if(p.line)thin({at:p.at,n:3,A:p.line[0],B:p.line[1]})};
  let q=0;for(const p of D.parts){if(p.row){bough(p,q);q+=PER}
    // far enough in to be inside the trunk
    else if(p.what==='skirts')keep(p,a=>{const k=Math.min(.22,.014*(1.02-a[1])/(Math.hypot(a[0],a[2])||1));return[a[0]*k,a[1],a[2]*k]});
    else if(p.what==='trunk'){const mid=p.mids?(a,i,e)=>p.mids[i*3+e]:a=>p.axis(a[1]);keep(p,(a,i,e)=>mixc(mid(a,i,e),a,.6),-3,mid)}
    else if(p.what==='bare')p.w.forEach(thin);
    // a beard draws up to where it hangs from, once there are strands of it
    else if(p.what==='beard')keep(p,a=>a,-12,(a,i)=>half(p.hairs[i/3|0].l,p.hairs[i/3|0].e));
    else if(p.what==='core')keep(p,a=>mixc(p.C,a,.94),-11.3,()=>p.C);
    /* On a juniper every leaf's four triangles turn into four little ones down a twig, right where it lay. Each points the way the corner of it that stuck out did */
    else if(p.what==='cloud')for(let j=p.at;j<p.at+p.n;j+=4){const c=[0,1,2,3].map(i=>tri(j+i)),[B,L]=c[0].map(v=>v[0]),E=c[1][1][0],{add,sub,unit,cross,mag}=Boughs,d=sub(E,B),g=mag(d),f=unit(d),s=unit(sub(sub(L,B),add(ZERO,f,.40*g))),o=cross(s,f);
        c.forEach((v,i)=>{const a=[.72,.34,-.06,-.66][i],b=g*[.54,.58,.52,.54][i],u=[0,1,2].map(e=>f[e]*Math.cos(a)+s[e]*Math.sin(a)+o[e]*[.10,.04,.12,.06][i]),n=unit(cross(o,u)),F=add(B,f,g*[.06,.34,.54,.20][i]),at=x=>x?add(F,n,x*b*.30):add(F,u,b),x=[[-1,0,1],[-1,0,1],[0,1,-1],[0,1,-1]][i];v.forEach(([a,c],e)=>G.ix.push(G.at(a,at(x[e]),c,x[e]?scalec(c,.9):scalec(c,1.1),B,-12)))})}
    // the twigs that hold up its clouds go the same color as the rest of it
    else if(p.what==='twig')keep(p,a=>a,0,()=>ZERO,G.tint([.35,1,.9]))
    else keep(p)}
  if(kind===5)come(C=>juniper(C,3),-1.28);else come(C=>trunk[kind](C,1,D.parts),-1.28);
  return G.shape()};
/* ---------- plants and stones ----------
   These are small enough to change over whole. The beds they grow in have nothing in them that can leave a hole, on purpose, since holes cost a phone on every blade of grass there is.
   So a bed drops a plant the moment it's in reach, and the same plant gets drawn here instead: the plain shape and the finer ones together, sharing out the dots.
   step: 0 the plain shape, 1 only the first step, 2 only the closest, 3 both of those, 4 the closest again but lying on the ground. Grass is lit like the ground, so it says which way it faces (up). The rest work it out from their triangles */
class Sod{
  constructor(){this.p=[];this.c=[];this.s=[];this.n=[];this.step=0;this.up=null}
  tri(a,b,d,A,B,D,from){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(from?nx*(a[0]-from[0])+ny*(a[1]-from[1])+nz*(a[2]-from[2])<0:ny<0){let t=b;b=d;d=t;t=B;B=D;D=t}
    this.p.push(...a,...b,...d);this.c.push(...A,...B,...D);for(let i=0;i<3;i++){this.s.push(this.step);if(this.up)this.n.push(...this.up)}}
  // the plain one, as it is
  take(g){const k=g.index?.array,P=g.attributes.position,C=g.attributes.color,N=g.attributes.normal,n=k?k.length:P.count;for(let i=0;i<n;i++){const v=k?k[i]:i;this.p.push(P.getX(v),P.getY(v),P.getZ(v));this.c.push(C.getX(v),C.getY(v),C.getZ(v));this.s.push(0);if(this.up)this.n.push(N.getX(v),N.getY(v),N.getZ(v))}return this}
  shape(){const g=tri3(this.p);g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('part',new T.Float32BufferAttribute(this.s,1));if(this.up)g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));return weld(g)}
}
// one blade of grass: up out of the ground, over, and down to a point. One edge of it's lighter than the other, like it's folded
const blade=(C,x,z,f,H,l,w,A,B,n,spin=0,drop=.3)=>{const cf=Math.cos(f),sf=Math.sin(f),b=f+PI/2+spin,ux=Math.cos(b),uz=Math.sin(b),q=1/Math.hypot(1,.3);C.up=[cf*.3*q,q,sf*.3*q];let L,R,u,v;for(let i=0;i<=n;i++){const t=i/n,o=l*Math.pow(t,1.8),y=-.02+(H+.02)*t*(1+drop-drop*t),W=w*(.7+.9*t)*Math.pow(1-t,.55),X0=x+cf*o,Z0=z+sf*o,c=mixc(A,B,Math.pow(t,.85)),l1=[X0-ux*W,y,Z0-uz*W],r1=[X0+ux*W,y,Z0+uz*W],a=scalec(c,1.10),e=scalec(c,.88);if(i===n)C.tri(L,R,l1,u,v,c);else if(i){C.tri(L,R,l1,u,v,a);C.tri(R,r1,l1,v,e,a)}L=l1;R=r1;u=a;v=e}return[x+cf*l,H,z+sf*l]};
/* A tuft. Every wide blade in the plain one comes apart into a few narrow ones, still standing where it stood, and some of them have gone to seed.
   n, tall, col and lean are the numbers its plain one was cut with (tuftGeo) */
const sward=(C,n,tall,col,lean,heads,lush=0)=>{const A=scalec(lin(col[0]),.86),B=lin(col[1]),old=lin(X(HUE.straw,HUE.khaki,.4)),seed=lin(X(HUE.khaki,HUE.umber,.3));
  for(const[i,{x,z,H,w,f,l,s,k,core}]of blades(n,tall,lean,lush).entries()){
    for(const[step,m,thin,seg]of core?[[1,3,.52,2],[2,8,.24,3]]:[[1,1,.72,2],[2,3,.36,2]]){C.step=step;for(let j=0;j<m;j++){const u=h2(i,j,31),v=h2(i,j,32),q=h2(i,j,33),o=j?.010+.055*u:0,g=j*2.4+i,K=k*(.84+.32*v);blade(C,x+Math.cos(g)*o,z+Math.sin(g)*o,f+(j?(v-.5)*3.6:0),H*(j?.50+.62*q:1.04),l*(j?.5+1.5*u:1.1),w*thin*(j?.7+.5*u:1),scalec(A,K),scalec(q>.84?old:B,K),seg,s*(j?-1:1),.2+.5*u)}}
    if(i<heads){const g=f+2,h=H*1.32+.03;for(const[step,seg]of[[1,2],[2,3]]){C.step=step;const[tx,ty,tz]=blade(C,x,z,g,h,l*.8,.0026,scalec(A,k),scalec(old,k),seg,s,.12),dx=Math.cos(g)*.35,dz=Math.sin(g)*.35;
      if(step<2){const m=[tx-dx*.05,ty-.045,tz-dz*.05],e=[tx+dx*.03,ty+.012,tz+dz*.03],y=scalec(seed,k);C.tri([m[0]-dz*.018,m[1]+.02,m[2]+dx*.018],[m[0]+dz*.018,m[1]+.02,m[2]-dx*.018],e,y,scalec(y,.8),scalec(old,k*1.1));C.tri([m[0]-dz*.018,m[1]+.02,m[2]+dx*.018],[m[0]+dz*.018,m[1]+.02,m[2]-dx*.018],m,y,scalec(y,.8),y)}
      else for(let j=0;j<9;j++){const t=j/9,p=[tx-dx*.05*(1-t),ty-.058*(1-t),tz-dz*.05*(1-t)],v=j*2.4+i,c=Math.cos(v),o=Math.sin(v),L=.021*(1.1-.6*t),y=scalec(mixc(seed,old,h2(i,j,7)),k*(.85+.3*h2(j,i,8)));C.tri([p[0]-o*.0032,p[1],p[2]+c*.0032],[p[0]+o*.0032,p[1],p[2]-c*.0032],[p[0]+c*L*.55,p[1]+L,p[2]+o*L*.55],scalec(y,.8),scalec(y,.8),y)}}}}
  // what's left of last year's, lying at the bottom of it
  C.step=2;C.up=[0,1,0];for(let i=0;i<16;i++){const a=h2(i,41)*TAU,r=.24*Math.sqrt(h2(i,42)),x=Math.cos(a)*r,z=Math.sin(a)*r,b=h2(i,43)*TAU,L=.03+.05*h2(i,44),c=Math.cos(b),s=Math.sin(b),k=.6+.4*h2(i,45);C.tri([x-s*.003,.004,z+c*.003],[x+s*.003,.004,z-c*.003],[x+c*L,.004+.02*h2(i,46),z+s*L],scalec(A,k),scalec(A,k),scalec(old,k))}};
/* A fern. Each folded leaf of the plain one turns into a stem with little leaves down both sides, and then those get teeth. Two brown ones are lying down under the rest */
const ferns=(C,n)=>{const a0=lin(X(_f,'#1f2c1c',.25)),a1=lin(X(_m,HUE.sage,.15)),rust=scalec(lin(X(_u,_r,.18)),.8),tan=lin(X(_k,_u,.42));
  const frond=(a,l,w,h,k,A,B,step,pairs)=>{const ca=Math.cos(a),sa=Math.sin(a),b=3.58*h-.03,c=.02-3.16*h,Y=t=>.01+b*t+c*t*t,at=(t,s,y=0)=>[ca*l*t-sa*s,Y(t)+y,sa*l*t+ca*s],stem=scalec(mixc(A,rust,.35),k);C.step=step;
    for(let i=0;i<5;i++){const t=i/5,u=(i+1)/5,p=.0048*(1-t*.8),q=.0048*(1-u*.8);C.tri(at(t,p,.002),at(t,-p,.002),at(u,q,.002),stem,stem,stem);C.tri(at(t,-p,.002),at(u,-q,.002),at(u,q,.002),stem,stem,stem)}
    for(let i=0;i<pairs;i++){const t=.10+.86*(i+.5)/pairs,L=w*1.30*Math.pow(t<.32?.5+t/.64:(1.02-t)/.70,.85),hw=.43/pairs*1.22;for(const s of[1,-1]){const j=h2(i,s+2,a*9|0),o=Math.min(1,t+(.30*L+.02*(j-.5))/l),T_=at(o,s*L*(.9+.2*j),Y(t)-Y(o)-L*(.22+.25*j)),K=k*(.86+.28*j)*(s>0?1.04:.94),d=scalec(mixc(A,B,.25+.3*t),K),e=scalec(B,K*1.05);
      if(step!==2){C.tri(at(t-hw,0),at(t+hw,0),T_,d,d,e);continue}
      const P=at(t,0),W=.43/pairs*l*1.25,m=3;for(let q=0;q<m;q++){const A0=mixc(P,T_,q/m),A1=mixc(P,T_,(q+1)/m),x=(q+.95)/m,M=mixc(P,T_,Math.min(1,x)),f=W*(1.05-.72*q/m),dd=scalec(mixc(A,B,.2+.2*q),K),ee=scalec(B,K*(.92+.12*q));for(const u of[1,-1])C.tri(A0,A1,[M[0]+ca*f*u,M[1]-.004,M[2]+sa*f*u],dd,mixc(dd,ee,.6),ee)}}}};
  for(let i=0;i<n;i++){const a=(i+.5*h2(i,1))/n*TAU,l=.3+.16*h2(i,2),w=.075+.03*h2(i,3),h=.2+.1*h2(i,4),k=.8+.4*h2(i,5);frond(a,l*1.02,w,h,k,a0,a1,1,9);frond(a,l*1.02,w,h,k,a0,a1,2,13)}
  for(let i=0;i<2;i++)frond(2.1+i*2.7,.32+.07*i,.055,.05+.02*i,.9,rust,tan,3,11);
  // new ones coming up in the middle, still curled
  C.step=2;for(let i=0;i<3;i++){const a=i*2.3+.7,ca=Math.cos(a),sa=Math.sin(a),h=.075+.03*i,g=scalec(mixc(a0,a1,.8),1.05);let p=null;for(let j=0;j<=11;j++){const u=Math.max(0,j-4)/7,v=u*7.2,r=.016*(1-.72*u),x=.018+.004*i+(j<4?.012*j/4:.012+r*Math.sin(v)-.0),y=j<4?h*j/4:h+.016-r*Math.cos(v),w=.0042*(1-.5*u),q=[[ca*x-sa*w,y,sa*x+ca*w],[ca*x+sa*w,y,sa*x-ca*w]];if(p){const k=scalec(g,.75+.5*j/11);C.tri(p[0],p[1],q[0],k,k,k);C.tri(p[1],q[1],q[0],k,k,k)}p=q}}};
/* Brush. Every loose leaf on the plain one turns into a sprig of folded ones that lies against the outside of the bush, on stems you can see, around a dark middle.
   thin: sage, whose leaves are narrow and stand up. cols, s and n are what its plain one was cut with (bushGeo) */
const shrub=(C,cols,s,n,thin)=>{const a0=lin(cols[0]),a1=lin(cols[1]),wood=lin(thin?X(_u,_g,.45):X(_u,_e,.4)),mid=[0,.12,0];C.step=3;
  if(!thin){const g=blob(.17,1),P=g.attributes.position,at=[],R=.94;for(let k=0;k<P.count;k++){const w=R*(.82+.30*h2(Math.round(P.getX(k)*60),Math.round(P.getY(k)*60)+s,Math.round(P.getZ(k)*60)));at.push([P.getX(k)*w*1.15,P.getY(k)*w*.85+.14,P.getZ(k)*w*1.15])}for(let k=0;k<at.length;k+=3){const c=scalec(mixc(a0,a1,.12*smooth(.05,.28,at[k][1])),.42+.16*h2(k,s));C.tri(at[k],at[k+1],at[k+2],c,c,c,[0,.14,0])}}
  for(let i=0;i<7;i++){const a=i*2.4+s,r=.03+.03*h2(i,s),R=.15+.07*h2(i,s+1),top=.12+.11*h2(i,s+2),P=[[Math.cos(a)*r*.6,-.03,Math.sin(a)*r*.6],[Math.cos(a+.25)*(r+R)*.55,top*.55,Math.sin(a+.25)*(r+R)*.55],[Math.cos(a+.1)*R,top,Math.sin(a+.1)*R]],w=[.0085,.006,.003],k=.75+.5*h2(i,s+3);for(let j=0;j<2;j++)for(let e=0;e<3;e++){const o=(q,e)=>{const v=e/3*TAU+a;return[P[q][0]+Math.cos(v)*w[q],P[q][1],P[q][2]+Math.sin(v)*w[q]]},c=scalec(wood,k*(.7+.25*e));C.tri(o(j,e),o(j,(e+1)%3),o(j+1,(e+1)%3),c,c,c,P[j]);C.tri(o(j,e),o(j+1,(e+1)%3),o(j+1,e),c,c,c,P[j])}}
  // one leaf. o: where it starts, d: which way, u: across it, v: up off it
  const leaf=(o,d,u,v,L,w,A,B,fine)=>{const at=(t,x,y)=>[0,1,2].map(e=>o[e]+d[e]*L*t+u[e]*w*x+v[e]*L*y),b=at(0,0,0),e=at(1,0,-.10),m=at(.5,0,.02),l=at(.44,1,.09),r=at(.44,-1,.09),M=mixc(A,B,.55),hi=scalec(M,1.10),lo=scalec(M,.86);if(fine){C.tri(b,l,m,A,hi,M,mid);C.tri(l,e,m,hi,B,M,mid);C.tri(b,m,r,A,M,lo,mid);C.tri(m,e,r,M,scalec(B,.9),lo,mid)}else{C.tri(b,l,e,A,hi,B,mid);C.tri(b,e,r,A,scalec(B,.9),lo,mid)}};
  const N=Math.round(n*1.25),mul=(a,k)=>a.map(v=>v*k),plus=(...l)=>[0,1,2].map(e=>l.reduce((s,v)=>s+v[e],0)),unit=v=>mul(v,1/(Math.hypot(...v)||1)),across=(a,b)=>unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);
  // sage is open enough to see into, so its middle's more of the same, short and dark
  if(thin){C.step=3;for(let i=0;i<18;i++){const a=i*2.4+s,t=.15+.75*h2(i,s,61),O=[Math.cos(a),0,Math.sin(a)],D=unit([O[0]*t,1,O[2]*t]),E=[-O[2],0,O[0]],P=mul(D,.045),len=.13+.10*h2(i,s,62),k=.55+.35*h2(i,s,63),A=scalec(mixc(a0,wood,.35),k*.8),B=scalec(mixc(a0,a1,.35),k);for(let j=0;j<5;j++){const d=unit(plus(D,mul(E,(j%2?1:-1)*(j===4?.1:.55)),mul(O,.25*(h2(i,j,64)-.3))));leaf(plus(P,mul(D,len*(j+.4)/5)),d,across(O,d),O,.085,.0135,A,B)}}}
  for(let i=0;i<N;i++){const y=1-(i+.5)/N*1.04,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+s,ca=Math.cos(a),sa=Math.sin(a),lob=.78+.42*vn(ca*1.6+s*3,sa*1.6+y*2),R=.215*lob*(.85+.3*h2(i,s)),h=.1+Math.max(-.02,y)*R*1.05,l=.05+.035*h2(i,s+1),k=(.80+.45*h2(i,s+6))*(.74+.40*smooth(-.1,.9,y)),
    // O: straight out of the bush here. Its twig lies along the skin, headed more or less up, and the leaves come off it by turns
    O=[ca*r,y,sa*r],S=[-sa,0,ca],U=[-ca*y,r,-sa*y],g=(h2(i,s+5)-.5)*(thin?1.6:3.4),D=unit(plus(mul(U,Math.cos(g)),mul(S,Math.sin(g)),mul(O,thin?.75:.40),[0,thin?.5:.12,0])),E=across(O,D),len=l*(thin?1.7:1.9),P=plus([ca*r*R*1.17,h,sa*r*R*1.17],mul(D,-len*.42),mul(O,l*.10)),A=scalec(mixc(a0,a1,.30),k*.90),B=scalec(mixc(a1,a0,.15+.40*h2(i,s+7)),k*1.06);
    for(const[step,m]of thin?[[1,6],[2,10]]:[[1,5],[2,8]]){C.step=step;if(step>1){const w=.0022,c=scalec(wood,.8);C.tri(plus(P,mul(E,w)),plus(P,mul(E,-w)),plus(P,mul(D,len)),c,c,c,mid)}
      for(let j=0;j<=m;j++){const last=j===m,q=last?.94:(j+.35)/m,e=h2(i,j,s+31),v=h2(i,j,s+32),side=(j%2?1:-1)*(last?.12:thin?.42+.3*e:.75+.5*e),d=unit(plus(mul(D,thin?1:.62),mul(E,side),mul(O,.05+.45*v))),u=across(O,d),L=l*(last?.95:.62+.42*v)*(thin?1.05:.98)*(step>1?.86:1),K=.86+.28*h2(j,i,s+9);leaf(plus(P,mul(D,len*q)),d,u,across(d,u),L,L*(thin?.13:.30+.06*e),scalec(A,K),scalec(B,K),step>1)}}}
  if(!thin){C.step=2;const b0=lin(X(HUE.navy,HUE.plum,.4)),b1=lin(X(HUE.slate,HUE.plum,.5));for(let i=0;i<9;i++){const a=h2(i,s,51)*TAU,v=-.1+.9*h2(i,s,52),r=Math.sqrt(1-v*v)*.235,c=[Math.cos(a)*r,.115+v*.22,Math.sin(a)*r],q=.0075;const E=[[q,0,0],[0,0,q],[-q,0,0],[0,0,-q]].map(e=>[c[0]+e[0],c[1],c[2]+e[2]]);for(let j=0;j<4;j++){C.tri(E[j],E[(j+1)%4],[c[0],c[1]+q,c[2]],b0,b0,b1,c);C.tri(E[j],E[(j+1)%4],[c[0],c[1]-q,c[2]],b0,b0,b0,c)}}}};
/* A stone. The same faces, with the corners knocked off them, cracks, lichen, and grit lying around the foot. seed, cols and flat are what its plain one was cut with (boulderGeo) */
const cobble=(C,seed,cols,flat,moss)=>{const cut=[[.12*(h2(seed,1)-.5),1,.3*(h2(seed,2)-.5),.3+.12*h2(seed,3)]];for(let i=0;i<8;i++){const a=(i+.9*h2(seed,i,1))/8*TAU*1.618,y=-.12+.72*h2(seed,i,2),r=Math.sqrt(1-y*y);cut.push([Math.cos(a)*r,y,Math.sin(a)*r,.27+.17*h2(seed,i,3)])}
  const a=lin(cols[0]),b=lin(cols[1]),e=lin(X(_e,_u,.5)),li=lin(X(cols[1],HUE.sage,.55)),pale=lin(X(cols[1],'#d9d6c4',.5)),m=moss&&lin(moss);
  for(const[step,n]of[[1,3],[2,6]]){C.step=step;const g=raw(new T.IcosahedronGeometry(.62,n)),P=g.attributes.position,V=[],key=new Map();for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i),near=1,two=1;for(let q2=0;q2<2;q2++)for(const q of cut){const d=x*q[0]+y*q[1]+z*q[2]-q[3];if(d>0){x-=q[0]*d;y-=q[1]*d;z-=q[2]*d}}for(const q of cut){const d=Math.abs(x*q[0]+y*q[1]+z*q[2]-q[3]);if(d<near){two=near;near=d}else if(d<two)two=d}
      // two: how far to the edge between two faces. Edges get worn, and faces get a little unevenness of their own
      const rag=vn(x*9+seed,y*9+z*7),w=1-.075*(1-smooth(0,.045,two))*rag-.028*vn(x*17+3,z*17+y*13)*(n>4?1.2:.8),crack=n>3&&Math.abs(vn(x*3.1+7,z*3.1+y*2.3)-.5)<.022?.955:1;x*=w*crack;y*=w*crack;z*=w*crack;V.push([x,Math.max(-.16,y*flat),z,crack<1?1:0])}
    for(let i=0;i<V.length;i+=3){const t=[V[i],V[i+1],V[i+2]],yc=(t[0][1]+t[1][1]+t[2][1])/3,xc=(t[0][0]+t[1][0]+t[2][0])/3,zc=(t[0][2]+t[1][2]+t[2][2])/3,f=h2(Math.round(yc*5)+(i/3)*.013,seed,4),patch=vn(xc*6.5+seed,zc*6.5+yc*5),spot=vn(xc*13+2,zc*13+yc*11);let v=scalec(mixc(a,b,.25+.5*f),.95+.10*h2(i,seed));if(spot>.72&&patch>.4)v=mixc(v,li,.45);else if(patch>.74)v=mixc(v,pale,.35);if(m&&yc<.14&&patch<.52&&yc>-.05)v=mixc(v,scalec(m,.75+.5*h2(i,5)),.8*smooth(.2,.04,yc+.1*(spot-.5)));v=mixc(e,v,smooth(-.14,.02,yc));const c=t.map(q=>scalec(v,q[3]?.55:1));C.tri(t[0].slice(0,3),t[1].slice(0,3),t[2].slice(0,3),...c,[0,-.02,0])}}
  C.step=4;for(let i=0;i<14;i++){const a_=i*2.4+h2(i,3),r=.40+.24*h2(i,4),x=Math.cos(a_)*r,z=Math.sin(a_)*r,q=.018+.035*h2(i,5)**2,c=scalec(mixc(a,b,h2(i,6)),.75+.4*h2(i,7)),y=-.03,E=[...Array(4)].map((_,j)=>{const v=j/4*TAU+i;return[x+Math.cos(v)*q*(.8+.5*h2(i,j,8)),y,z+Math.sin(v)*q*(.8+.5*h2(i,j,9))]}),t=[x+q*.2,y+q*.9,z];for(let j=0;j<4;j++)C.tri(E[j],E[(j+1)%4],t,c,c,c,[x,y-1,z])}};

/* ---------- how it's painted ----------
   The same leaf paint the plain trees wear, so light, haze, rain, new snow and burnt ones all come out the same. All this adds is putting the boughs on the tree, and growing them.
   nigh: how near something has to be for the first step, over how much it comes in, and the same for the closest one. offLine: how far the camera is from a stretch of the tree. off: from one spot on it */
const NEAR=`uniform vec4 nigh;
vec3 out_(vec3 p){return(modelMatrix*instanceMatrix*vec4(p,1.)).xyz-cameraPosition;}
float off(vec3 p){return length(out_(p));}
float offLine(vec3 a,vec3 b){vec3 A=out_(a),d=out_(b)-A;return length(A+d*clamp(-dot(A,d)/max(dot(d,d),1e-5),0.,1.));}
float inside(float d,vec2 e){return 1.-smoothstep(e.x-e.y,e.x,d);}
// what's coming gets a head start on what's going, so there's never a moment with half of both and it all looks thin
float early(float k){return min(1.,k*1.7);}
float late(float k){return max(0.,k*1.7-.7);}
// a larch turns gold, all but its bark, and the way the paint tells is that bark's more red than green (leafMat, art.js). Gray bark isn't always
void bark(inout vec3 c){
#ifdef USE_INSTANCING_COLOR
if(instanceColor.r>2.1)c.r=max(c.r,c.g*1.001+1e-5);
#endif
}
vec3 dice(float a,float b){uint n=uint(a+.5)*1597334677u^uint(b+.5)*3812015801u;n=(n^n>>15u)*2246822519u;n^=n>>13u;return vec3(n&1023u,n>>10u&1023u,n>>20u&1023u)/1023.;}
`;
// how close something can get to the camera before it starts to dissolve. That's a lot closer when you're out of the rig (lens)
const nearer=s=>{s.fragmentShader=s.fragmentShader.replace('smoothstep(.7,2.4,d)','smoothstep(lens.x,lens.y,d)').replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\nuniform vec2 lens;')};
// The finer cuts. iC.w is 2 on the closest one, which only has the one change to make.
const paint=(m,nigh,lens,kit)=>{const own=m.userData.more,key=m.customProgramCacheKey;m.userData.more=s=>{own?.(s);Object.assign(s.uniforms,{nigh,lens,kit});
  s.vertexShader=s.vertexShader.replace('void main() {',`${NEAR}attribute vec4 iA,iB,iC,tint;attribute vec3 root,was,next;uniform vec3 kit[36];vec3 at_,tone_;
void main() {
{bool on=iA.w>0.;float d=on?offLine(vec3(0.,iA.x,0.),vec3(iA.y*iA.w,iA.x+.024+iB.y+iB.z,iA.z*iA.w)):off(root),a=inside(d,nigh.xy),b=inside(d,nigh.zw),air_=a;if(iC.w>1.5){a=early(b);b=0.;}else{if(!on)a=early(a);b=late(b);}
int k=int(iC.y+.5)*6+(color.g>1.5?4:color.g>.5?2:0);vec2 c=mix(mix(tint.xy,color.rb,a),tint.zw,b);tone_=max(mix(kit[k],kit[k+1],c.x),0.)*c.y*(color.g>.5?1.:iC.x);if(color.g>.5)bark(tone_);at_=mix(mix(was,position,a),next,b);
if(on){if(root.y>.5){vec3 r=dice(iC.z,root.y);vec2 d=vec2(at_.x-root.x,at_.z*${HALF_.toFixed(2)});float t=(r.x-.5)*.5,l=.74+.46*r.y;d=l*vec2(d.x*cos(t)-d.y*sin(t),d.x*sin(t)+d.y*cos(t));at_=vec3(root.x+d.x,at_.y*l+(r.z-.5)*.24*length(d),d.y/${HALF_.toFixed(2)});}
float x=at_.x,X=x*iA.w,Z=at_.z*iB.x,h=iA.x+.024+iB.y*x+iB.z*(x*x+(1.-a)*root.z*(x-root.x)*(x-root.x))-iB.w*abs(at_.z)+at_.y*iA.w;h+=sin(air[7].x*2.3+iC.z*1.7+root.y*2.1+x*2.)*air[7].y*iA.w*.011*x*air_;at_=vec3(iA.y*X-iA.z*Z,h,iA.z*X+iA.y*Z);}
if(d>nigh.x+1e-4)at_=on?vec3(0.):root;}
#define position at_
#define color tone_
`);
  nearer(s)};m.customProgramCacheKey=function(){return key.call(this)+'upclose'};return m};
/* The one in between. e: how far off the tree is, d: how far off the bough. A bough's part way along when it's part way between where the tree starts (reach.y) and where the finer cut would take over from it.
   Once one does, it's gone from here, since the finer one starts out as exactly this */
const grow=(m,nigh,lens,reach)=>{const own=m.userData.more,key=m.customProgramCacheKey;m.userData.more=s=>{own?.(s);Object.assign(s.uniforms,{nigh,lens,reach});nearer(s);
  s.vertexShader=s.vertexShader.replace('void main() {',`${NEAR}uniform vec2 reach;attribute vec3 grown,tone;attribute vec4 spot;vec3 at_,tone_;
void main() {
{float e=offLine(vec3(0.),vec3(0.,1.,0.)),w=spot.w,near=max(reach.x,nigh.x+.2),k=1.-smoothstep(near,reach.y,e),in_=0.;bool gone=false;
if(w>0.){float d=offLine(vec3(0.,w,0.),spot.xyz),u=max(0.,d-near),v=max(0.,reach.y-e);k=smoothstep(0.,1.,v/max(u+v,1e-4));gone=d<=nigh.x;}
else if(w<-.5){bool even=w<-5.;if(even)w+=10.;bool go=w<-2.5;if(!even)k=go?late(k):early(k);if(go)gone=k>=1.;else if(w<-1.)in_=(-1.-w)*late(inside(off(spot.xyz),nigh.xy));}
at_=gone?w>0.?vec3(0.):spot.xyz:mix(mix(position,grown,k),spot.xyz,in_);tone_=mix(color,tone,k)*(1.-1.2*min(in_,.25));if(w<-.5&&w>-2.5)bark(tone_);}
#define position at_
#define color tone_
`)};m.customProgramCacheKey=function(){return key.call(this)+'nigh'};return m};
// plants and stones. far: how much farther out a bigger one of these turns, since a pebble needs you right down on it. RISE: how far up one its middle is
const RISE=.15,FAR_=`float farOff(){vec4 o=modelMatrix*instanceMatrix*vec4(0.,${RISE},0.,1.);return distance(o.xyz,cameraPosition)`;
/* The beds grow in and out around the middle of the patch that's planted. That's wherever you're looking from, and it isn't always the rig, but the rig is what their paint goes by.
   Fly off from it, or get out and walk, and the grass and brush went missing with their shadows still lying there. plot: where the middle really is, from the camera */
const PLOT={value:{x:0,y:0}},planted=s=>{s.uniforms.plot=PLOT;s.vertexShader='uniform vec2 plot;\n'+s.vertexShader.replace(/(distance\((?:g\.xz|\(modelMatrix\*vec4\(instanceMatrix\[3\]\.xyz,1\.\)\)\.xz),)air\[3\]\.xz\)/,'$1cameraPosition.xz+plot)')};
const reachOf=big=>FAR_+(big?'/clamp(length(instanceMatrix[0].xyz)*3.2,.15,1.)':'')+';}\n';
// lean: which way the ground tips under it. The plain ones all stand level, and up close you'd see daylight under the downhill side. give: how much of the ground's tip it takes on
const sprout=(m,nigh,big,give)=>{const own=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=s=>{own.call(m,s);s.uniforms.nigh=nigh;planted(s);
  s.vertexShader=s.vertexShader.replace('void main() {',NEAR+reachOf(big)+`attribute float part;attribute vec2 lean;flat varying vec3 vCut;
void main() {
float off_=0.;{float d=farOff();vCut=vec3(inside(d,nigh.xy),inside(d,nigh.zw),part>3.5?2.:part);off_=(part<.5?d>=nigh.x||vCut.x>=1.:part<1.5?vCut.x<=0.||vCut.y>=1.:part<2.5||part>3.5?vCut.y<=0.:vCut.x<=0.)?1.:0.;}
`).replace('#include <project_vertex>',`if(off_>.5)transformed*=0.;else if(part>.5)transformed.y+=dot(lean,transformed.xz)*(part>3.5?1.:${give.toFixed(2)});\n#include <project_vertex>`);
  s.fragmentShader=s.fragmentShader.replace('void main() {','flat varying vec3 vCut;\n'+HOLES+'void main() {').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float b=holes(),n=length(vViewPosition);if((vCut.z<.5?vCut.x>=b:vCut.z<1.5?vCut.x<b||vCut.y>=b:vCut.z<2.5?vCut.y<b:vCut.x<b)||n<.45&&smoothstep(.12,.45,n)<b)discard;}')};m.customProgramCacheKey=function(){return key.call(this)+'sprout'+(big?1:0)+give};return m};
const standAside=(m,nigh,big)=>{const own=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=s=>{own.call(m,s);s.uniforms.nigh=nigh;planted(s);s.vertexShader=s.vertexShader.replace('void main() {',NEAR+reachOf(big)+'void main() {').replace('#include <project_vertex>','if(farOff()<nigh.x)transformed*=0.;\n#include <project_vertex>')};m.customProgramCacheKey=function(){return key.call(this)+'aside'+(big?1:0)};return m};

/* ---------- boulders, ledges and bare ground ----------
   These are all the ground itself, so there's nothing to swap and nothing more to draw. What changes is how finely it's cut: every face breaks up into smaller ones, each tipped a little by how high its corners stand, the way a chisel leaves it.
   Each little face goes by how far off it is, and each dot of it picks the plain ground or the fine by the same holes as everything else. SHARDS and land() go in the ground's own paint (groundCloth, trail.js), and count from the same place its facets do (flatly), so if the land's ever slid along under the camera these go with it.
   crag: how close rock has to be, and dirt and grass, by the Ground setting. Rock has a second, smaller cut for when you're right up on it, and the ground's own big facets each lean their own way (t1), so what you saw from farther off is still there. Snow lying on any of it softens it.
   shard: which triangle a spot's in, out of a net of uneven ones. Gives which way it's tipped, how high it stands, and mid, where its middle is. A corner can wander outside its own patch of the net, so if the spot turns out to be over an edge it steps across to the next one. px: how wide a dot is there. Edges blend over one dot, so nothing crawls */
const CRAG={value:{x:0,y:0}},SHARDS=`uniform vec2 crag;
vec3 peg(vec2 i){vec3 q=fract(i.xyx*vec3(.1031,.1137,.0973)+.37);q+=dot(q,q.yzx+33.33);q=fract((q.xxy+q.yzz)*q.zyx);return vec3(i-dot(i,vec2(.2113249))+(q.xy-.5)*.62,q.z);}
float over(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
vec3 tilt(vec3 A,vec3 B,vec3 D){vec3 u=B-A,v=D-A;float q=over(u.xy,v.xy);q=abs(q)<.15?(q<0.?-.15:.15):q;return vec3(vec2(u.z*v.y-v.z*u.y,v.z*u.x-u.z*v.x)/q,A.z+(u.z+v.z)/3.);}
vec3 shard(vec2 p,float px,out vec2 mid){vec2 a=floor(p+dot(p,vec2(.3660254))),x=p-a+dot(a,vec2(.2113249)),d=a+1.,b=a+(x.x>x.y?vec2(1.,0.):vec2(0.,1.));vec3 A=peg(a),B=peg(b),D=peg(d),e;
for(int n=0;n<4;n++){vec2 u=B.xy-A.xy,v=D.xy-B.xy,w=A.xy-D.xy;e=vec3(over(u,p-A.xy),over(v,p-B.xy),over(w,p-D.xy));if(over(w,u)<0.)e=-e;if(e.x<0.){d=a+b-d;D=peg(d);}else if(e.y<0.){a=b+d-a;A=peg(a);}else if(e.z<0.){b=a+d-b;B=peg(b);}else{e*=inversesqrt(vec3(dot(u,u),dot(v,v),dot(w,w)));break;}}
mid=(A.xy+B.xy+D.xy)/3.;vec3 f=tilt(A,B,D);float r=max(0.,min(e.x,min(e.y,e.z)));if(r<px)f=mix(e.x<=r?tilt(A,B,peg(a+b-d)):e.y<=r?tilt(D,B,peg(b+d-a)):tilt(A,D,peg(a+d-b)),f,.5+.5*r/px);return f;}
${HOLES}`;
const land=(s,red)=>{s.uniforms.crag=CRAG;const c=h=>`vec3(${lin(h).map(v=>v.toFixed(3))})`;return`
{vec3 ex=dFdx(vRay),ey=dFdy(vRay);float n=length(vRay);bool rk=hard>.5;if(n<(rk?crag.x:crag.y)&&(rk||a1.a<.15)){
vec3 G=normalize(cross(ex,ey)),an=abs(G);if(G.y<0.)G=-G;float pm=max(length(ex),length(ey)),S=rk?6.:4.6;int A=wall?(abs(sn.x)>abs(sn.z)?1:2):an.y>.62?0:an.x>an.z?1:2;
#define FLAT(v) (A==0?vec3((v).x,0.,(v).y):A==1?vec3(0.,(v).y,(v).x):vec3((v).xy,0.))
#define NEARBY(R,S) (1.-smoothstep(0.,.3,length(vRay+FLAT(o-p*S)/S)-(R)*(.74+.26*r)+.3)>holes())
vec3 at=vec3((flatly-500.)/1.42,wq.y);vec2 p=A==0?at.xy:A==1?at.yz:at.xz,o;vec3 f=shard(p*S,pm*S,o);float r=hq(floor(o*9.));
if(NEARBY(rk?crag.x:crag.y,S)){
if(rk){vec2 tip=f.xy*${red?'.13':'.26'}+vec2(t1-.5,.5-abs(2.*t1-1.))*${red?'.32':'.85'};float tone=${red?'.875+.26':'.875+.30'}*f.z;
${red?`if(an.y<.75){float y=wq.y*15.+1.6*nq(p*1.3);tone*=.95+.10*hq(vec2(floor(y),7.));}`:`float l=nq(o/S*2.3+40.);if(l+.16*r>.77)gc=mix(gc,${c(X(HUE.sage,_s,.45))}*(.85+.4*f.z),.4);`}
if(n<crag.x*.45){f=shard(p*15.,pm*15.,o);r=hq(floor(o*9.));if(NEARBY(crag.x*.45,15.)){tip+=f.xy*${red?'.09':'.22'};tone*=${red?'.93+.14':'.90+.20'}*f.z;}}
tip*=1.-.7*air[20].y*smoothstep(.2,.6,G.y);fn=cn=normalize((wall?fn:normalize(mix(fn,G,.6)))-FLAT(tip));gc*=tone;
}else{float w=(1.-smoothstep(.36,.62,max(gc.r,gc.b)))*(1.-.6*air[20].y);vec3 q=FLAT(f.xy)*.14*w;fn=normalize(fn-q);cn=normalize(cn-q);gc*=1.+(.26*f.z-.13)*w;}}}}`};

/* ---------- one land's worth of it ---------- */
class Upclose{
  constructor(tr){this.tr=tr;this.nigh={value:new T.Vector4(0,1,0,1)};this.lens={value:new T.Vector2(.7,2.4)};this.reach_={value:new T.Vector2(4.8,REACH)};this.seen=null;this.all=[]}
  // a crowd of one shape. Each one also carries where it goes on its tree
  crowd(g,m,n){const t=twin(g),b=new T.InstancedInterleavedBuffer(new Float32Array(n*12),12);b.setUsage(T.DynamicDrawUsage);['iA','iB','iC'].forEach((k,i)=>t.setAttribute(k,new T.InterleavedBufferAttribute(b,4,i*4)));const o=new T.InstancedMesh(t,m,n);o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.instanceColor.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;o.receiveShadow=true;o.renderOrder=-1;o.b=b;o.count=1;this.tr.scene.add(o);this.all.push(o);return o}
  put(o,a,i,c,t,q,kind=0,last=0){const n=o.count;if(n>=o.b.count)return;const M=o.instanceMatrix.array,C=o.instanceColor.array,B=o.b.array;for(let e=0,s=i*16,d=n*16;e<16;e++)M[d+e]=a[s+e];C[n*3]=c[i*3];C[n*3+1]=c[i*3+1];C[n*3+2]=c[i*3+2];const d=n*12;if(t){for(let e=0;e<8;e++)B[d+e]=t[q+e];B[d+8]=t[q+8];B[d+9]=t[q+9];B[d+10]=t[q+10]}else{B.fill(0,d,d+12);B[d+8]=1;B[d+9]=kind}B[d+11]=last;o.count=n+1}
  trees(){const tr=this.tr,W=tr.wood,snow=tr.kind==='snow',red=tr.kind==='red',kit=this.kit(snow),near=W.close.map((o,k)=>{const i=red?5:k;return Boughs.draw(i,2,snow,i===4&&!!tr.w.burn)}),m=paint(inShade(seeThrough(leafMat({},.012),tr.hole),tr.tsun,1),this.nigh,this.lens,{value:kit});grow(W.close[0].material,this.nigh,this.lens,this.reach_);
    const cut=(...f)=>{const C=new Cut();for(const g of f)g(C);return C.shape()},fir=twigs(8),pine=PINE(),most=WOOD[3].most,best=WOOD[3].best,spare=n=>Math.ceil(n*SPARE);
    this.spray=red?null:this.crowd(cut(C=>stem(C),C=>feathers(C,fir,snow),...(snow?[C=>pads(C,fir)]:[])),m,spare(most));this.spine=red?null:this.crowd(cut(C=>needles(C,fir)),m,spare(best));
    this.pom=red?null:this.crowd(cut(C=>stem(C,.015,.004,.9),C=>tufts(C,pine,1)),m,spare(most));this.quill=red?null:this.crowd(cut(C=>tufts(C,pine,2)),m,spare(best));
    this.poles=W.close.map((o,k)=>red||k===5?this.crowd(cut(C=>juniper(C,0)),m,8):this.crowd(cut(C=>trunk[k](C,0,near[k].parts)),m,20));this.sprigs=red||W.close.length>5?this.crowd(cut(C=>juniper(C,2)),m,4):null;
    this.kind=W.close.map((o,k)=>red||k===5?5:k);this.table=W.close.map((o,k)=>red||k>3?null:boughs(k,near[k].parts));this.wide=this.table.map((t,k)=>{let r=this.kind[k]===5?.46:0;if(t)for(let i=0;i<t.length;i+=PER)r=Math.max(r,t[i+3]);return r});this.pick=new Float32Array(3*4096);this.near=new Float32Array(4096);
    // the plain ones again, in the paint that dissolves. That paint grows things, so it wants to know what they grow into: themselves
    W.clear=W.close.map(o=>{const g=twin(o.geometry),A=g.attributes;g.setAttribute('grown',A.position);g.setAttribute('tone',A.color);g.setAttribute('spot',new T.Float32BufferAttribute(new Float32Array(A.position.count*4),4));const c=new T.InstancedMesh(g,o.material,40);c.instanceColor=new T.InstancedBufferAttribute(new Float32Array(120),3);c.instanceMatrix.setUsage(T.DynamicDrawUsage);c.instanceColor.setUsage(T.DynamicDrawUsage);c.frustumCulled=c.visible=false;c.receiveShadow=true;c.count=0;this.tr.scene.add(c);return c});
    W.close.forEach((o,k)=>{o.geometry=between(this.kind[k],near[k],this.table[k],snow,kit)})}
  /* the beds, once they're laid out (and again whenever they are). In three lots, since that's how they share their paint: grass, then brush and ferns, then stones */
  beds(){const tr=this.tr,B=BRUSH[tr.kind],K=tr.beds,W=tr.wood?.brush,thin=tr.kind==='red';if(!K)return;for(const l of this.low||[])for(const o of l.o){tr.scene.remove(o);o.geometry.dispose();o.dispose()}for(const m of this.wet||[])m.dispose();this.reach??=[0,1,2].map(()=>({value:new T.Vector4(0,1,0,1)}));this.low=[];this.wet=[];
    const paints=[()=>grassMat(tr.reachR,LUSH[tr.kind]?1:0),()=>nearMat(leafMat({},.05),tr.reachR),()=>nearMat(matte('#ffffff',{vertexColors:true,roughness:.95}),tr.reachR)].map((f,i)=>{const m=sprout(inShade(f(),tr.tsun),this.reach[i],i===2,[1,.6,.45][i]);this.wet.push(m);return m}),done=this.done_??=new WeakSet(),aside=(o,i)=>{if(!done.has(o.material)){done.add(o.material);standAside(o.material,this.reach[i],i===2);o.material.needsUpdate=true}};
    const two=(o,i,f,tint)=>{aside(o,i);const make=(g,n)=>{const q=new T.InstancedMesh(g,paints[i],n);if(tint)q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);g.setAttribute('lean',q.lean=new T.InstancedBufferAttribute(new Float32Array(n*2),2).setUsage(T.DynamicDrawUsage));q.instanceMatrix.setUsage(T.DynamicDrawUsage);q.frustumCulled=false;q.receiveShadow=true;q.renderOrder=-1;q.count=1;tr.scene.add(q);return q},cut=(...f)=>{const C=new Sod();for(const g of f)g(C);return C},whole=cut(C=>{if(!i)C.up=[0,1,0];C.take(o.geometry)},f),part=k=>{const C=new Sod();for(let v=0;v<whole.s.length;v+=3)if(k(whole.s[v])){for(let e=v*3;e<v*3+9;e++){C.p.push(whole.p[e]);C.c.push(whole.c[e]);if(!i)C.n.push(whole.n[e])}for(let e=0;e<3;e++)C.s.push(whole.s[v])}if(!i)C.up=1;return C.shape()};
      const l={i,src:o,tint,o:[make(part(s=>s!==2&&s!==4),LOW[2].most[i]),make(part(s=>s===2||s===4),LOW[2].best[i])]};this.low.push(l);return l};
    two(K[0],0,C=>sward(C,LUSH[tr.kind]||15,1.05,B.lush||B.tuft,1,2,LUSH[tr.kind]?1:0));two(K[1],0,C=>sward(C,11,1.15,B.dry,1.3,5));two(K[2],1,C=>shrub(C,B.bush,2,64,thin));two(K[3],1,C=>ferns(C,7));two(K[4],2,C=>cobble(C,7,B.rock,.7,B.moss));
    if(W)two(W.at[0],1,C=>shrub(C,B.bush,1,70,thin),true).brush=1;this.plan=null}
  // which plants are in reach. The beds know what's growing in every square, so only the squares around the camera get asked
  plants(cam){const tr=this.tr,L=this.low,Q=LOW[Math.min(2,tr.q.grass|0)],c=cam.position,F=tr.lens(cam,.12).planes,slack=.35,G=[0,1,2].map(i=>({far:Q.far*WIDE[i]+slack,top:App.eyes&&Q.top&&tr.q.wood?Q.top*WIDE[i]+slack:0,l:[]}));for(const l of L)for(const o of l.o)o.count=0;
    const ask=(l,m,b,k)=>{const g=G[l.i],x=m[b+12],y=m[b+13]+m[b+5]*RISE,z=m[b+14],s=Math.hypot(m[b],m[b+1],m[b+2]);if(s<1e-3)return;const d=Math.hypot(x-c.x,y-c.y,z-c.z)/(l.i===2?clamp(s*3.2,.15,1):1);if(d>g.far)return;for(let f=0;f<4;f++){const N=F[f].normal;if(N.x*x+N.y*y+N.z*z+F[f].constant<-.5*s-.1)return}g.l.push({l,m,b,d,k})};
    const B=tr.plan,q=.62,W=tr.side,r=Math.ceil(G[1].far/q)+1,ci=Math.floor(c.x/q)-B.i0,cj=Math.floor(c.z/q)-B.j0;for(let j=Math.max(0,cj-r);j<=Math.min(W-1,cj+r);j++)for(let i=Math.max(0,ci-r);i<=Math.min(W-1,ci+r);i++)for(let e=0,g=(i+j*W)*tr.lay;e<tr.lay;e++){const v=B.grid[g+e];if(v>=0)ask(L[v>>20],B.m[v>>20],(v&0xfffff)*16)}
    for(const l of L)if(l.brush){const o=l.src,a=o.instanceMatrix.array;for(let i=0;i<o.count;i++)ask(l,a,i*16,i*3)}
    G.forEach((g,i)=>{g.l.sort((a,b)=>a.d-b.d);const most=Q.most[i],best=Q.best[i],lim=g.l.length>most?Math.min(g.far,g.l[most].d):g.far,near=g.l.filter(p=>p.d<g.top),top=near.length>best?near[best].d:g.top;this.reach[i].value.set(Math.max(.01,lim-slack),SOFT,Math.max(0,top-slack),SOFT);
      for(const p of g.l){if(p.d>=lim)break;const M=p.m,b=p.b,w=tr.w;w.ground(M[b+12],M[b+14]);const gx=clamp(w.gx||0,-1.2,1.2)/(M[b+5]||1),gz=clamp(w.gz||0,-1.2,1.2)/(M[b+5]||1);for(const k of p.d<top?[0,1]:[0]){const o=p.l.o[k],n=o.count;if(n>=o.instanceMatrix.count)continue;for(let e=0;e<16;e++)o.instanceMatrix.array[n*16+e]=M[b+e];o.lean.array[n*2]=gx*M[b]+gz*M[b+2];o.lean.array[n*2+1]=gx*M[b+8]+gz*M[b+10];if(p.l.tint)for(let e=0;e<3;e++)o.instanceColor.array[n*3+e]=p.l.src.instanceColor.array[p.k+e];o.count=n+1}}});
    for(const l of L)for(const o of l.o){const n=o.count;o.visible=n>0;if(!n)continue;o.instanceMatrix.clearUpdateRanges();touch(o.instanceMatrix,0,n*16);o.lean.clearUpdateRanges();touch(o.lean,0,n*2);if(l.tint){o.instanceColor.clearUpdateRanges();touch(o.instanceColor,0,n*3)}}}
  // the colors of every kind of tree: dark leaf, light leaf, what's down in the cracks, bark, and what grows on it
  kit(snow){const l=[],add=(...h)=>l.push(...h.map(c=>new T.Vector3(...lin(c))));for(const[k,crack,lite,moss]of[[0,.34,1.28,1],[1,.42,1.2,1],[2,.22,0,0],[3,.30,.80,2]]){const K=FIRS[k],b=lin(k===3?X(K.bark,_g,.45):k===2?K.bark:X(K.bark,_p,.22));add(...K.leaf);if(k===2){l.push(new T.Vector3(b[0]*.24,b[1]*.20,b[2]*.19),new T.Vector3(b[0]*1.30,b[1]*1.16,b[2]*1.10))}else l.push(new T.Vector3(...scalec(b,crack)),new T.Vector3(...scalec(b,lite)));if(snow)add(X(HUE.sky,'#dfe6ea',.5),'#e3e5e4');else moss===2?add(X(_g,_m,.45),X(_s,_m,.25)):add(X(_f,_u,.35),X(_m,HUE.moss||_m,.3))}
    const dead=lin(X(_s,_g,.4));add(_f,_m);l.push(new T.Vector3(...scalec(dead,.30)),new T.Vector3(...scalec(dead,1.2)),...Boughs.BEARD.map(c=>new T.Vector3(...c())));add(X(_f,'#26301f',.35),X(_m,HUE.sage,.35));l.push(new T.Vector3(...scalec(lin(X(_u,HUE.brick,.22)),.50)),new T.Vector3(...scalec(lin(X(HUE.taupe,_e,.35)),1.15)));add(X(HUE.navy,HUE.dusk,.4),X(HUE.slate,HUE.sky,.45));return l}
  /* Which trees get the shape that grows. Every few feet you go, all the trees in the picture get sorted (sortTrees), and each one asks here first. t.m: where it is and which way its trunk goes, t.o: the pile it's lying in, if it got knocked down.
     ask: start over, from here. takes: this one's within 35 feet and a bit, or it could be standing in front of your rig, so it's spoken for. share: the nearest get the shape that grows, as many as the Trees setting lets in, and the line comes in to where they stop, a few steps at a time like it does for the boughs. The others stay plain, in the paint that dissolves (W.clear) if they're in your way.
     SLACK: how far you could get before they're sorted again, and a bit. hides: could it be between you and the rig? */
  ask(p,cam){this.p=p;this.cam=cam;this.asked=[]}
  takes(t){const d=trunkOff(this.cam.position,t.m),near=d<REACH+SLACK;if(!near&&!t.live&&!this.hides(t.m))return false;this.asked.push({t,d,near});return true}
  hides(m){const p=this.p,c=this.cam.position,E=this.cam.matrixWorld.elements,H=this.tr.hole.value.z,x=m[12]-c.x,y=m[13]-c.y,z=m[14]-c.z,u=m[4],v=m[5],w=m[6];if(H<0||-(x*E[8]+y*E[9]+z*E[10])-Math.max(0,u*E[8]+v*E[9]+w*E[10])>H+2+.24*Math.hypot(u,v,w))return false;const X=p[0]-c.x,Z=p[2]-c.z,a=x+u*.5,b=z+w*.5,q=clamp((a*X+b*Z)/(X*X+Z*Z||1),0,1);return Math.hypot(a-X*q,b-Z*q)<10+Math.hypot(u,w)*.5}
  share(){const tr=this.tr,W=tr.wood,Q=WOOD[Math.min(3,tr.q.wood|0)],c=this.cam.position,s=this.last,r=this.reach_.value,l=this.asked.sort((a,b)=>a.d-b.d),to=n=>clamp((l[Math.floor(n)]?.d??99)-SLACK,Math.max(r.x,Q.far+.2)+.8,REACH),full=o=>o.count>=o.instanceMatrix.count;r.x=Math.min(4.8,Q.far+.4);r.y=!s||s.Q!==Q||Math.hypot(c.x-s.x,c.y-s.y,c.z-s.z)>3?to(Q.trees):Math.min(to(Q.trees*SPARE),lerp(r.y,to(Q.trees),.2));this.last={Q,x:c.x,y:c.y,z:c.z};for(const o of W.clear)o.count=0;
    l.forEach(({t,d,near},i)=>{let o=t.o?.own?t.o:W.close[t.k];if(t.live||near&&i+1<=Q.trees*SPARE&&d<r.y+SLACK&&!full(o)){if(o===t.o)t.at=o.count}else{o=W.clear[t.k];if(full(o)||near&&!this.hides(t.m))o=W.near[t.k]}W.fill(o,t)});this.asked=null;for(const o of W.clear){o.visible=o.count>0;o.instanceMatrix.clearUpdateRanges();touch(o.instanceMatrix,0,o.count*16);o.instanceColor.clearUpdateRanges();touch(o.instanceColor,0,o.count*3)}}
  update(p,cam){const tr=this.tr,W=tr.wood,q=Math.min(3,tr.q.wood|0),Q=WOOD[q],c=cam.position,E=cam.matrixWorld.elements,s=this.seen,N=this.nigh.value,out=!!App.eyes;this.lens.value.set(...out?[.22,.75]:[.7,2.4]);const g=Math.min(3,(tr.q.land??2)|0);CRAG.value.x=[2.4,3.2,4,4.6][g];CRAG.value.y=[0,2.2,3,3.4][g];PLOT.value.x=p[0]-c.x;PLOT.value.y=p[2]-c.z;
    let lain=0;for(const o of W.lain||[])if(o.parent)lain++;const same=s&&s.at===W.at&&s.q===Q&&s.out===out&&s.lain===lain&&Math.hypot(c.x-s.x,c.y-s.y,c.z-s.z)<.3&&E[8]*s.a+E[9]*s.b+E[10]*s.c>.9982;if(this.low?.length&&tr.plan&&(!same||this.plan!==tr.plan||this.i0!==tr.plan.i0||this.j0!==tr.plan.j0)){this.plan=tr.plan;this.i0=tr.plan.i0;this.j0=tr.plan.j0;this.plants(cam)}
    const live=!!(tr.going?.length||tr.felled?.some(f=>f.live));if(same&&!live&&!this.live)return;this.live=live;this.seen={at:W.at,q:Q,out,lain,x:c.x,y:c.y,z:c.z,a:E[8],b:E[9],c:E[10]};
    for(const o of this.all)o.count=0;const F=tr.lens(cam,.12).planes,slack=.35,far=Q.far+slack,P=this.pick,D=this.near;let n=0;const from=this.from??=[];from.length=0;
    // standing, knocked down by a bumper, or lying across the road
    const at=o=>o.matrixAutoUpdate?o.instanceMatrix.array:new T.Matrix4().multiplyMatrices(o.matrix,new T.Matrix4().fromArray(o.instanceMatrix.array)).elements,piles=W.close.concat(W.down||[]).map((o,x)=>[o,x%W.close.length]);for(const o of W.lain||[])if(o.parent){const l=trunkOff(c,at(o))<REACH+SLACK?W.close:W.near;o.geometry=l[1].geometry;o.material=l[1].material;if(l===W.close)piles.push([o,1])}
    piles.forEach(([o,k])=>{if(!o||!o.count)return;const A=at(o),t=this.table[k];for(let i=0;i<o.count;i++){const b=i*16,X0=A[b],X1=A[b+1],X2=A[b+2],Y0=A[b+4],Y1=A[b+5],Y2=A[b+6],Z0=A[b+8],Z1=A[b+9],Z2=A[b+10],rx=c.x-A[b+12],ry=c.y-A[b+13],rz=c.z-A[b+14],yy=Y0*Y0+Y1*Y1+Y2*Y2,xx=X0*X0+X1*X1+X2*X2;if(!yy)continue;
        const u=clamp((rx*Y0+ry*Y1+rz*Y2)/yy,0,1),S=Math.sqrt(yy),R=Math.sqrt(xx),d=Math.hypot(rx-Y0*u,ry-Y1*u,rz-Y2*u);if(d>far+this.wide[k]*R)continue;const T_=from.length;from.push({A,o,i,k,d,S,R});if(!t)continue;
        // how the tree's three sides lie to each other and to the camera, so asking about each bough only takes a few multiplies. A tree that leans isn't square: its boughs stay level
        const rX=rx*X0+ry*X1+rz*X2,rY=rx*Y0+ry*Y1+rz*Y2,rZ=rx*Z0+ry*Z1+rz*Z2,rr=rx*rx+ry*ry+rz*rz,zz=Z0*Z0+Z1*Z1+Z2*Z2,xy=X0*Y0+X1*Y1+X2*Y2,yz=Y0*Z0+Y1*Z1+Y2*Z2,zx=Z0*X0+Z1*X1+Z2*X2;
        for(let q=0;q<t.length&&n<4096;q+=PER){const y=t[q],ex=t[q+11],ey=t[q+12]-y,ez=t[q+13],we=ex*rX+ey*rY+ez*rZ-y*(ex*xy+ey*yy+ez*yz),ee=ex*ex*xx+ey*ey*yy+ez*ez*zz+2*(ex*ey*xy+ey*ez*yz+ez*ex*zx),h=clamp(we/ee,0,1),e=Math.sqrt(Math.max(0,rr-2*y*rY+y*y*yy-2*h*we+h*h*ee));if(e>far)continue;
          const mx=t[q+11]*.5,my=(t[q+12]+t[q])*.5,mz=t[q+13]*.5,wx=A[b+12]+X0*mx+Y0*my+Z0*mz,wy=A[b+13]+X1*mx+Y1*my+Z1*mz,wz=A[b+14]+X2*mx+Y2*my+Z2*mz,r=-.62*t[q+3]*R;let ok=true;for(let f=0;f<4&&ok;f++){const m=F[f].normal;if(m.x*wx+m.y*wy+m.z*wz+F[f].constant<r)ok=false}if(!ok)continue;D[n]=e;P[n*3]=T_;P[n*3+1]=q;P[n*3+2]=e;n++}}});
    /* More than it's allowed? Then only the nearest, and the line comes in to where they stop. It takes several steps to get there instead of jumping, for as long as there's room for the extra, so turning to look at a thicker patch doesn't make everything around you shrink back at once.
       line: where both lines are now. want: where they should be. hard: as far out as there's room for */
    const cap=(most,lim)=>{let m=0;for(let i=0;i<n;i++)if(P[i*3+2]<lim)m++;return m<=most?lim:Math.min(lim,(all??=D.slice(0,n).sort())[Math.floor(most)])},reach=(k,most,r)=>{const want=r?cap(most,r+slack)-slack:0,hard=r?cap(most*SPARE,r+slack)-slack:0;return this.line[k]=Math.max(0,Math.min(far-slack,hard,fresh?want:lerp(this.line[k],want,.2)))};let all=null;
    const fresh=!this.line||!s||s.q!==Q||Math.hypot(c.x-s.x,c.y-s.y,c.z-s.z)>3;this.line??=[0,0];const nx=reach(0,Q.most,Q.far),nz=Math.min(reach(1,Q.best,out?Q.top:0),nx*(1-SLOW)*1.1),lim=nx+slack,top=nz>.05?nz+slack:0;N.set(Math.max(.01,nx),Math.max(.01,nx)*SLOW,top?nz:0,Math.max(.01,nz*SLOW));
    for(let i=0;i<n;i++){const e=P[i*3+2];if(e>=lim)continue;const f=from[P[i*3]],q=P[i*3+1],t=this.table[f.k],a=f.A,C=f.o.instanceColor.array,pine=f.k===2;this.put(pine?this.pom:this.spray,a,f.i,C,t,q);if(e<top)this.put(pine?this.quill:this.spine,a,f.i,C,t,q,0,2)}
    for(const f of from){const k=this.kind[f.k],J=k===5,a=f.A,C=f.o.instanceColor.array,d=f.d-(J?this.wide[f.k]*f.R:.05*f.S);if(d>lim)continue;this.put(this.poles[f.k],a,f.i,C,null,0,k);if(J&&d<top)this.put(this.sprigs,a,f.i,C,null,0,5,2)}
    for(const o of this.all){const n=o.count;o.visible=n>0;if(!n)continue;o.instanceMatrix.clearUpdateRanges();touch(o.instanceMatrix,0,n*16);o.instanceColor.clearUpdateRanges();touch(o.instanceColor,0,n*3);o.b.clearUpdateRanges();touch(o.b,0,n*12)}}
}
Object.assign(Upclose,{Cut,Sod,WOOD,LOW,SLOW,PER,CRAG,SHARDS,land});
/* This loads early, on a line of its own, so it stays off the lines everybody else is changing. game.js says when the parts it hangs on are here */
Upclose.hook=()=>{const near=t=>t.nigh_??=new Upclose(t),A=Trail.prototype,B=Backcountry.prototype,forest=A.forest,wild=B.forest,sort=A.sortTrees,far=B.sortTrees;
  A.forest=function(){forest.call(this);near(this).trees()};B.forest=function*(){yield*wild.call(this);near(this).trees()};
  A.sortTrees=function(p,cam){sort.call(this,p,cam);this.nigh_?.update(p,cam)};B.sortTrees=function(p,cam){far.call(this,p,cam);this.nigh_?.update(p,cam)};
  // a tree that comes down across the road partway through a job is a hemlock like any other, so it can wear what they wear, which is mixed already
  const drop=B.layTree;if(drop)B.layTree=function(l){const g=drop.call(this,l),W=this.wood,o=l.top,K=W?.close?.[1];if(o&&K&&this.nigh_){o.geometry=K.geometry;o.material=K.material;o.receiveShadow=true;o.instanceColor=new T.InstancedBufferAttribute(new Float32Array([1,1,1]),3);(W.lain??=[]).push(o);W.at=null}return g};
  const lay=A.scatterKit,flat=A.flatten;A.scatterKit=function(){lay.call(this);near(this).beds()};/* a tire's been over one, so it isn't how it was */A.flatten=function(...a){flat.apply(this,a);if(this.nigh_)this.nigh_.plan=null}};
return Upclose})();
