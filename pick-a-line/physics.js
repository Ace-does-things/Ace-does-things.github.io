/* The wheeling simulation. Plain math: no drawing, no browser, so this file is the part that moves to a game engine.
   Units: metres, kilograms, seconds, newtons, radians.
   Vehicle frame: +x left, +y up, +z forward. World: +y up.
   Every force is worked out fresh and stepped 960 times a second. */
"use strict";
const GRAV=9.81,HZ=960,H=1/HZ;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- a rigid body ---------- */
class Body{
  constructor(m,I){this.m=m;this.I=I;this.x=[0,0,0];this.q=[0,0,0,1];this.v=[0,0,0];this.w=[0,0,0];this.R=[1,0,0,0,1,0,0,0,1];this.f=[0,0,0];this.t=[0,0,0]}
  frame(){const q=this.q,x=q[0],y=q[1],z=q[2],w=q[3],R=this.R; // columns of R: the body's left, up and forward
    R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-z*w);R[2]=2*(x*z+y*w);R[3]=2*(x*y+z*w);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-x*w);R[6]=2*(x*z-y*w);R[7]=2*(y*z+x*w);R[8]=1-2*(x*x+y*y)}
  at(l,o){const R=this.R,x=this.x;o[0]=x[0]+R[0]*l[0]+R[1]*l[1]+R[2]*l[2];o[1]=x[1]+R[3]*l[0]+R[4]*l[1]+R[5]*l[2];o[2]=x[2]+R[6]*l[0]+R[7]*l[1]+R[8]*l[2];return o}
  toLocal(p,o){const R=this.R,x=this.x,a=p[0]-x[0],b=p[1]-x[1],c=p[2]-x[2];o[0]=R[0]*a+R[3]*b+R[6]*c;o[1]=R[1]*a+R[4]*b+R[7]*c;o[2]=R[2]*a+R[5]*b+R[8]*c;return o}
  vel(p,o){const x=this.x,w=this.w,v=this.v,a=p[0]-x[0],b=p[1]-x[1],c=p[2]-x[2];o[0]=v[0]+w[1]*c-w[2]*b;o[1]=v[1]+w[2]*a-w[0]*c;o[2]=v[2]+w[0]*b-w[1]*a;return o}
  push(fx,fy,fz,p){const f=this.f,t=this.t,x=this.x,a=p[0]-x[0],b=p[1]-x[1],c=p[2]-x[2];f[0]+=fx;f[1]+=fy;f[2]+=fz;t[0]+=b*fz-c*fy;t[1]+=c*fx-a*fz;t[2]+=a*fy-b*fx}
  spin(x,y,z){const t=this.t;t[0]+=x;t[1]+=y;t[2]+=z}
  step(h){const{v,w,x,f,t,R,I,q}=this,k=h/this.m;
    v[0]+=f[0]*k;v[1]+=f[1]*k-GRAV*h;v[2]+=f[2]*k;x[0]+=v[0]*h;x[1]+=v[1]*h;x[2]+=v[2]*h;
    let a=R[0]*w[0]+R[3]*w[1]+R[6]*w[2],b=R[1]*w[0]+R[4]*w[1]+R[7]*w[2],c=R[2]*w[0]+R[5]*w[1]+R[8]*w[2];
    const ta=R[0]*t[0]+R[3]*t[1]+R[6]*t[2],tb=R[1]*t[0]+R[4]*t[1]+R[7]*t[2],tc=R[2]*t[0]+R[5]*t[1]+R[8]*t[2];
    const na=a+h*(ta-(I[2]-I[1])*b*c)/I[0],nb=b+h*(tb-(I[0]-I[2])*c*a)/I[1],nc=c+h*(tc-(I[1]-I[0])*a*b)/I[2];
    w[0]=R[0]*na+R[1]*nb+R[2]*nc;w[1]=R[3]*na+R[4]*nb+R[5]*nc;w[2]=R[6]*na+R[7]*nb+R[8]*nc;
    const s=h/2,qx=q[0],qy=q[1],qz=q[2],qw=q[3];
    q[0]+=s*(w[0]*qw+w[1]*qz-w[2]*qy);q[1]+=s*(w[1]*qw+w[2]*qx-w[0]*qz);q[2]+=s*(w[2]*qw+w[0]*qy-w[1]*qx);q[3]-=s*(w[0]*qx+w[1]*qy+w[2]*qz);
    const n=1/Math.sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]+q[3]*q[3]);q[0]*=n;q[1]*=n;q[2]*=n;q[3]*=n;
    f[0]=f[1]=f[2]=t[0]=t[1]=t[2]=0;this.frame()}
}

/* A clutch, brake or stuck patch of rubber: a stiff spring until it reaches its limit, then it slips. */
const slip=(e,rel,k,c,cap)=>{e.u+=rel*H;let f=k*e.u+c*rel;if(f>cap){f=cap;e.u=Math.max(-cap/k,Math.min(e.u,(cap-c*rel)/k))}else if(f<-cap){f=-cap;e.u=Math.min(cap/k,Math.max(e.u,(-cap-c*rel)/k))}return f};

/* ---------- surfaces: grip on a mud tire at 20 psi, rolling drag ---------- */
const SURF=[
  {name:'rock',mu:.92,rr:.016},{name:'dirt',mu:.70,rr:.035},{name:'sand',mu:.52,rr:.11},{name:'duff',mu:.60,rr:.045},{name:'mud',mu:.40,rr:.11},
  {name:'snow',mu:.37,rr:.085},{name:'wood',mu:.55,rr:.02},{name:'gravel',mu:.62,rr:.04},{name:'concrete',mu:.88,rr:.013},{name:'ice',mu:.16,rr:.015}];
// what rain, and a few inches of new snow over the top, do to that grip and drag
const WET=[.80,.66,1.06,.80,.80,.86,.62,.92,.82,.75,.72],WHITE=[.60,.74,.95,.78,1,1,.55,.80,.58,.90,.74],WETRR=[1,1.55,.85,1.2,1.25,1.15,1,1.1,1,1,1.25];
// steel chains: they dig in anything soft or frozen, and skate on rock and boards
const CHAIN=[.80,1.10,1,1.18,1.60,1.75,.88,1.04,.80,3.2,1.1];
/* how it lets go. On rock the rubber holds, then it skids, and a tire that's skidding holds less. Loose ground has to get shoved before it pushes back, so there the grip builds up the more a tire slips, and it doesn't go away when it slides.
   That's why a locked tire stops shorter on loose gravel than one that's still rolling: the highway people measured 27 percent on two inches of crushed rock, and that's where the gravel number's from. The sand's from a lab that sheared some.
   SHEAR: about how far the ground has to move, in metres. LEFT: how much grip there is once it's really sliding */
const SHEAR=[0,.010,.038,.030,0,0,0,.022,0,0,.012],LEFT=[.8,.93,1,1,.8,.8,.8,1,.8,.8,.88];
const TREAD={ // how each tread changes that grip, by surface
  mud:   [1,1,1,1,1,1,1,1,1,1],
  sticky:[1.18,1.02,.98,1,.95,.95,1.1,1,1.12,1.1],
  all:   [.97,.95,.95,.94,.78,.95,.97,1,1.02,1],
  street:[.92,.78,.8,.74,.5,.68,.85,.86,1.08,.9],
  paddle:[.7,1.02,1.5,1.08,1.35,1.4,.7,.9,.62,.8],
  bog:   [.94,1.05,1.06,1.08,1.44,1.12,.93,1,.88,.95],
  snow:  [.93,.96,.95,.99,.92,1.34,.95,1,.98,1.9]};

// a rubber belt with bars across it, against what a tire would do in the same place: better on anything soft, no better on rock, and it always takes some push just to go round
const BELT={mu:[.90,1.04,1.34,1.14,1.62,1.78,.98,1.02,.96,1.7],rr:[.042,.045,.052,.046,.060,.052,.040,.044,.040,.038]};

/* ---------- ground that gives ----------
   Some ground won't hold a truck up, so down it goes until enough of it is pushing back. How deep that is comes from how much weight is on how much rubber. Everything else follows from how deep:
   what it takes to push through it, how little there is to pull against, and when the frame sits down on it and the tires quit carrying anything.
   MIRE is mud. MAT is muskeg, a mat of roots floating on peat soup: it sags and it carries you, until it tears. DRIFT is snow and LOOSE is sand. What it's like at any one spot, and what you've done to it since, is Ruts in terrain.js.
   The mud's set so eight trucks on five strengths of it sink, drag and pull what the published formulas say they should, give or take a seventh: rut depth from forest machines on soft ground, drag and pull from Wismer and Luth.
   The snow is the Army's cold lab's: how far it packs for the weight on it, and the work of packing it is the drag */
const FIRM=0,MIRE=1,MAT=2,DRIFT=3,LOOSE=4,SOUP=18,GOO=.3;
// how hard it pushes back z metres down, in kilopascals. p: how strong it is, deep: how far down it goes. Mud gives its all once you're a foot in, and its own weight helps. Sand just keeps getting harder the deeper you go, so its p is for every metre
const give=(k,p,deep,z)=>{if(z<=0)return 0;if(k===LOOSE)return p*z;if(k===MIRE){const u=z<GOO?z/GOO:1;return p*(u*(2-u)+.4*z)+17*z}if(k===MAT)return 300*z+400*z*z;const r=Math.min(.96,z/deep);return p*r/(1-r)};
// and what it takes to shove a square metre of it down that far, in kilojoules. Going forward is doing that to fresh ground the whole way, which is why mud is work
const toil=(k,p,deep,z)=>{if(z<=0)return 0;if(k===LOOSE)return p*z*z/2;if(k===MIRE){const u=z<GOO?z/GOO:1;return p*((z<GOO?GOO*(u*u-u*u*u/3):z-GOO/3)+.2*z*z)+8.5*z*z}if(k===MAT)return 150*z*z+133*z*z*z;const r=Math.min(.96,z/deep);return p*deep*(-r-Math.log(1-r))};
// half the length of a wheel that's below a line h up from the bottom of it
const chord=(R,h)=>{if(h>R)h=R;return h>0?Math.sqrt(h*(2*R-h)):0};
/* the tread that's standing on something, in square metres, z down in it where it's pushing back q. fl: how far the tire would squash on something hard, firm: how hard it takes to squash it.
   A tire that's softer than the mud goes flat on the bottom and stands on that. One that's harder than the mud goes in round. That's what airing down is for */
const tread=(o,z,q,fl,firm)=>{if(o.belt)return o.wid*o.belt.len*.92;const d=fl*(q<firm?q/firm:1);return o.wid*(1.11*chord(o.R,z+d)+Math.sqrt(2*o.R*d))};
// how long a flat spot it's standing on, in metres, squashed d
const print_=(o,d)=>o.belt?o.belt.len*.92:2*Math.sqrt(2*o.R*d);
// what it'll hold up from down there, in kilonewtons. ease: 1, or less when you're pulling hard on it. lift: how much it helps to be moving
const bears=(k,p,deep,o,z,fl,firm,ease,lift)=>{const q=give(k,p,deep,z);if(k===LOOSE){const L=print_(o,fl*(q<firm?q/firm:1));return o.wid*(q*(L+(o.belt?0:.667*chord(o.R,z)))+lift*Math.min(1,z/.04)*L)}if(k===MIRE)return tread(o,z,q,fl,firm)*(q*ease+lift*Math.min(1,z/.1));if(o.belt)return o.wid*o.belt.len*.92*q;
  // snow's hard at the bottom of the wheel and does nothing at the top of it, so add it up around the front
  const d=fl*(q<firm?q/firm:1),r=Math.max(1e-4,Math.min(.96,z/deep)),s=Math.sqrt(r*(1-r));return o.wid*(q*2*Math.sqrt(2*o.R*d)+p*chord(o.R,z+d)*(Math.atan(r/s)/s-1))};
// so how far down N kilonewtons goes. All the way to the bottom of it, if that's what it takes
const goes=(k,p,deep,o,N,fl,firm,ease,lift)=>{let lo=0,hi=Math.min(deep,1.6);if(bears(k,p,deep,o,hi,fl,firm,ease,lift)<N)return hi;for(let i=0;i<11;i++){const m=(lo+hi)/2;if(bears(k,p,deep,o,m,fl,firm,ease,lift)<N)lo=m;else hi=m}return hi};
// and how far down a whole rig goes just standing there. The manual wants to know
const sinksTo=(P,k,p,deep)=>{const o=P.axles[0].wheel,q=P.rubber,air=P.psi+(q?q.carc:5),N=P.total*GRAV/2e3/P.axles.length;return goes(k,p,deep,o,N,o.belt?0:Math.min(N/(8.5*air*(o.wid/.318)*Math.sqrt(o.R/.47)*(q?q.stiff:1)),o.R*.25),6.9*air,1,0)};
// sand with too much weight on too little rubber runs out from under it. pat: how long a flat spot it's standing on, in metres. N: kilonewtons
const floats=(p,wid,pat,N)=>1-.55*Math.exp(-.013*p*wid*pat/Math.max(.05,N));
// is this tire spinning, or only working for a living? Loose ground has to slide some before it pushes back, more of it the faster you're going, so out there it takes more than that
const loosely=(w,k)=>SHEAR[w.surf]&&w.b?k*Math.hypot(w.b.v[0],w.b.v[2]):0,spinning=(w,by=.45)=>w.slip>by+loosely(w,.22);
// how much of the ground each hard part covers, in square metres, for sitting in something soft
const SITS={frame:.16,'skid plate':.12,slider:.115,'front bumper':.08,'rear bumper':.08,diff:.04,'axle tube':.045,fender:.12,door:.25,roof:.25,'bed corner':.12};

/* what a hard hit does to each part of the body: how many newtons it shrugs off, how many more per metre of dent, and how deep it can go */
const SOFT={fender:[7e3,2.1e5,.13],roof:[8e3,2.3e5,.15],door:[6e3,1.9e5,.12],'bed corner':[8e3,2.3e5,.12],'front bumper':[3.2e4,6e5,.06],'rear bumper':[3.2e4,6e5,.06]},
  // a body that's glass fiber takes twice the hit before anything happens, and then it cracks. It doesn't fold up
  GLASS=k=>k&&!(k[0]>2e4)?[k[0]*2.1,k[1]*2.4,.05]:k;

/* ---------- the rays that feel the ground around each tire ---------- */
const RAYS=21,RC=[],RS=[];for(let i=0;i<RAYS;i++){const a=(i-10)*10*Math.PI/180;RC.push(Math.cos(a));RS.push(Math.sin(a))}
const ROWS=[-.4,0,.4],MAXC=RAYS*3;
const cN=new Float64Array(MAXC),cM=new Float64Array(MAXC),cP=new Float64Array(MAXC*3),cT=new Float64Array(MAXC*3),cB=new Float64Array(MAXC*3);
const A=[0,0,0],B=[0,0,0],C=[0,0,0],D=[0,0,0],E=[0,0,0],HUB_=[0,0,0];

// how far a spot's gone into the side or the bottom of a bridge, and which way out is. d is the deck
const SLAB=.62,slab=(d,x,y,z,eye)=>{const a=x-d.x,b=z-d.z,t=a*d.ux+b*d.uz,s=a*d.uz-b*d.ux,top=d.y+d.g*t;if(Math.abs(t)>d.l||eye>top||y<top-SLAB)return 0;const e=d.w+.15-Math.abs(s),up=y-top+SLAB;if(e<=0)return 0;if(up<e){d.nx=d.nz=0;d.ny=-1;return up}const m=s<0?-1:1;d.nx=m*d.uz;d.ny=0;d.nz=-m*d.ux;return Math.min(e,.3)};
/* ---------- what floats, and what a creek has to push on ----------
   A truck floats on the air in its cab. The motor, the frame and the gas tank only make it lighter, and so do the tires, which are mostly air themselves. That's enough to put a Nissan Patrol on its tiptoes in
   three feet of water, and it's how a university in Sydney found out: they put one in a tank and pulled on it (dev/water.mjs has their numbers).
   Everything here is an upright block: how tall it is (H), how big it is looking down on it (A), and where the bottom of it sits on the truck (l).
     rows: six spots, front to back and side to side, where it looks for the water and where the current pushes. lo, hi: how far the body runs down and up from the rocker. S, F: square metres a metre of it is, from the side and the front
     cab: what holds air until it leaks. leak: square metres of gaps and drain holes. gap, sill: where it's open, how big that is, and how far up from the floor it starts
     float: the cab and everything that's solid. tires: V is how much water each one shoves out of the way when it's all the way under.  P.shell says where the floor and the walls are (rigs.js) */
const hullOf=(P,wheels)=>{const h=P.shell||{},len=P.nose+P.tail,W=P.half*2,rows=[],cab=[],iron=[],skin=h.skin??1;
  for(let i=0;i<3;i++)for(const s of[1,-1]){const z=P.nose-len*(i+.5)/3,tall=h.z&&z<h.z[0]&&z>h.z[2]?P.roof:P.hood;rows.push({l:[s*W*.4,P.rock,z],lo:P.belly-P.rock,hi:Math.max(.1,tall-P.rock),S:len/6,F:W/6,A:len/3*W/2,skin,L:-1e9,u:0,w:0,d:1})}
  const near=(x,z)=>rows.reduce((a,b)=>(x>0)===(b.l[0]>0)&&Math.abs(b.l[2]-z)<Math.abs(a.l[2]-z)?b:a,rows[x>0?0:1]),block=(to,x,y,z,H,A,solid)=>to.push({l:[x,y,z],H,A,solid,r:near(x,z),low:0,t:1});
  if(h.z){const[a,b,c]=h.z,n=a-b>1.1?2:1;for(let i=0;i<n;i++)for(const s of[1,-1])block(cab,s*h.w*.29,h.y[0],lerp(a,b,(i+.5)/n),P.roof-h.y[0],(a-b)/n*h.w/2);if(b-c>.15)for(const s of[1,-1])block(cab,s*h.w*.24,h.y[1],(b+c)/2,P.roof-h.y[1],(b-c)*h.w*.41)}
  // all the steel in it, most of that up front, and a tank that's mostly fuel or air. Either one floats
  const steel=P.total*5.8e-5,X=P.axles,f=X[0].z-.1,r=X[X.length-1].z,up=Math.max(.2,P.hood-.1-P.belly),dn=Math.max(.15,P.rock+.12-P.belly);for(const s of[1,-1]){block(iron,s*.24,P.belly,f,up,steel*.3/up,true);block(iron,s*.24,P.belly,r,dn,steel*.2/dn,true)}
  if(P.fuel?.kind&&/gas|e85|propane|diesel|hybrid/.test(P.fuel.kind))block(iron,.01,P.belly+.05,Math.max(-P.tail+.45,Math.min(r-.5,f)),.24,Math.min(.18,P.fuel.size*.0038)/.24,true);
  const tires=wheels.map(w=>{const o=w.ax.a.wheel,K=o.belt,q=K?{V:K.long?0:.35*K.len*(K.h+K.r)*o.wid,side:K.len*(K.h+K.r)*.75,front:(K.h+K.r)*o.wid,h:K.h,r:K.r,roll:K.drive}:{V:3.14*(o.R*o.R-o.rim*o.rim)*o.wid*.94,side:2.8*o.R*o.R,front:2*o.R*o.wid,h:o.R,r:o.R,roll:o.R};return Object.assign(q,{wid:o.wid,L:-1e9,u:0,w:0,d:1})});
  return{rows,cab,float:[...cab,...iron],V:cab.reduce((v,q)=>v+q.A*q.H,0),leak:h.leak||.01,gap:h.gap||0,sill:h.sill||0,tires,pads:P.boat?P.float.map(p=>near(p[0],p[2])):null}};

// how deep the water is when it's holding up that much of a truck: half of it is .5
const floatsAt=(P,k)=>{const K=hullOf(P,P.axles.flatMap(a=>[{ax:{a}},{ax:{a}}])),up=d=>1e3*(K.float.reduce((v,q)=>v+q.A*q.H*clamp((d-P.hs-q.l[1])/q.H,0,1),0)+K.tires.reduce((v,q)=>{const s=clamp(d/(q.h+q.r),0,1);return v+q.V*s*s*(3-2*s)},0));let a=0,b=4;if(up(b)<P.total*k)return 0;for(let i=0;i<20;i++){const m=(a+b)/2;if(up(m)<P.total*k)a=m;else b=m}return b};

class Sim{
  constructor(P,world){
    this.P=P;this.world=world;this.time=0;this.ch=new Body(P.mass,P.I);this.cars=[];this.wheels=[];this.springs=[];this.links=[];this.wraps=[];this.pins=[];this.ties=P.ties?.length?P.ties:null;this.axles=[];this.units=[];
    this.skid=P.points.map(p=>({l:p.at,mu:p.mu??.42,k:p.k??1.6e5,u:[0,0,0],part:p.part,deep:0,soft:P.glass?GLASS(SOFT[p.part]):SOFT[p.part]}));this.steer=0;this.hs=P.helm?{rate:P.helm.rate[2],psi:0,shove:0,off:0,amp:0,t:0,want:0}:null;this.mode=0;this.psi=P.psi;this.events=[];this.scrape=0;this.bang=0;this.thin=1;this.oily=0;
    this.level=[0,0,0,0];this.winch={on:false,L:0,T:0,at:[0,0,0],dbl:false};this.chains=false;this.near=[];this.wet=0;this.drown=0;this.dead=false;this.sway=true;this.damp=0;this.white=0;this.burn=0;this.had=P.fuel?.kind==='reactor'||!P.fuel?.joules?Infinity:P.fuel.joules;this.temp=88;this.amb=16;this.cool=1;this.hot=1;this.brk=1;this.stop=1;this.soaked=0;this.bilge=this.spark=0;this._b=0;this._n=0;this.cart=null;this.ball={on:false,ease:0,off:[0,0,0],ang:0};this.bumps=new Map();
    if(P.lanes)this.lay(P);else P.axles.forEach((a,i)=>this.addAxle(a,i));P.units.forEach(u=>this.units.push(new Drive(u,this)));this.hull=hullOf(P,this.wheels);this.sea={on:false,bay:0,go:0,crest:0,over:0,in:-1e9,up:0,off:0};this.kBrake=clamp(P.brake*12,6e4,1.6e5);this.aired=P.axles.some(a=>!a.wheel.belt);this.setPsi(P.psi);
    // linked axles share their load in pairs, the way an equalizer or a hydraulic cross-link does
    /* the frame gives a little between the axles. tw: how far the front of it's rolled past the back. tws: how much of that each axle gets */
    this.tw=this.bow=0;this.fr=P.frame||null;if(this.fr){const z=P.axles.map(a=>a.z),f=Math.max(...z),r=Math.min(...z);this.fr.q??=H/.03;for(const a of this.axles)a.tws=(a.a.z-(f+r)/2)/Math.max(.5,f-r);for(const s of this.springs)s.out=s.b.home[0]+s.l[0]}
    if(P.linked)for(let i=0;i+1<this.axles.length;i+=2){this.axles[i].pair=this.axles[i+1];this.axles[i+1].pair=this.axles[i]}}

  /* ---------- building ---------- */
  addAxle(a,i){
    const solid=!a.susp.split,t=a.track,s=a.susp,ax={a,i,solid,w:[],sp:[],twist:0,cu:{u:0},locked:a.diff==='welded'||a.diff==='spool'||a.diff==='auto',front:a.driven,T:0,bodies:[]};
    const mk=(m,I,x)=>{const b=new Body(m,I);b.home=[x,a.y,a.z];b.axle=a;this.cars.push(b);ax.bodies.push(b);return b};
    const wheel=(b,x)=>{const w={b,ax,l:[x,0,0],side:x+b.home[0]>0?1:-1,om:0,uL:0,uB:0,N:0,defl:0,n:[0,1,0],slip:0,air:0,surf:0,steer:0,T:0,broke:false,brake:{u:0},flat:false,c:[0,0,0],a:[1,0,0],roll:0,mudT:0,load:0,foot:{t:0,x:0,z:0,fx:0,fz:1,L:0,w:0}};this.wheels.push(w);ax.w.push(w)};
    const link=(b,A0,B0,k,z=.12,o)=>{const w=[b.home[0]+B0[0],b.home[1]+B0[1],b.home[2]+B0[2]];this.links.push({A:A0,b,B:B0,L:Math.hypot(w[0]-A0[0],w[1]-A0[1],w[2]-A0[2]),k,c:2*z*Math.sqrt(k*Math.min(b.m,180)),F:0,ax:i,slack:o?.slack||0,soft:o?.soft||0})};
    const spring=(b,l)=>{const sp={b,l,y:a.y+l[1],k:s.k,F0:s.F0,up:s.up,down:s.down,cb:s.cb,cr:s.cr,rise:s.rise??.6,bump:!!s.bump,e:0,tie:0,fr:s.friction||0,fu:{u:0},s:0,v:0,F:0,ax,side:b.home[0]+l[0]>0?1:-1};this.springs.push(sp);ax.sp.push(sp)};
    const dir=a.z>0?-1:1,Ln=s.arm;
    if(solid){
      const mw=a.wheel.m,Ih=a.mass*t*t/12,Iw=2*mw*(t*t/4)+mw*a.wheel.R*a.wheel.R*.5,b=mk(a.mass+2*mw,[a.mass*.03+3.5+a.wheel.R*4,Ih+Iw,Ih+Iw],0);
      wheel(b,t/2);wheel(b,-t/2);const x=s.perch,z0=s.offset||0;spring(b,[x,0,z0]);spring(b,[-x,0,z0]);
      const K=4e6;
      if(s.drawn){const from=this.links.length;for(const l of s.drawn.links)link(b,[l.A[0],a.y+l.A[1],a.z+l.A[2]],l.B,l.k,.12,l);this.settleLinks(b,this.links.slice(from));this.wraps.push({b,k:Math.min(s.wrap+300,.4*b.I[0]/H/H),c:Math.min(clamp(s.wrap*.03,900,2400+s.wrap*.006),.45*b.I[0]/H),ang:0})}
      else if(s.type==='leaf'||s.type==='leaf-coupled'){
        for(const q of[1,-1])link(b,[q*x,a.y+.10,a.z+dir*.62],[q*x,.06,0],1.8e6);
        link(b,[2.4,a.y+.05,a.z],[0,.05,0],8e5);this.wraps.push({b,k:s.wrap,c:Math.min(s.wrap*.03,Math.max(s.wrap*.012,2400)),ang:0})}
      else{
        if(s.type==='radius'){for(const q of[1,-1])for(const h of[.09,-.09])link(b,[q*.30*t,a.y+.03,a.z+dir*Ln],[q*.33*t,h,0],1.2e6)}
        else for(const q of[1,-1])link(b,[q*.26*t,a.y+.05,a.z+dir*Ln],[q*.34*t,-.06,0],K);
        if(s.type==='4link')for(const q of[1,-1])link(b,[q*.30*t,a.y+.25,a.z+dir*Ln*.8],[q*.06*t,.21,0],K);
        if(s.type==='3link')link(b,[.12*t,a.y+.25,a.z+dir*Ln*.8],[.12*t,.21,0],K);
        if(s.type!=='4link')link(b,[.36*t,a.y+.13,a.z-dir*.13],[-.36*t,.06,-dir*.13],K*.6)}
    }else for(const q of[1,-1]){
      const hg=s.drawn?.hinge,arm=hg?hg.reduce((p,h)=>p+Math.hypot(t/2-h[0],h[1],h[2]),0)/2:0,I0=arm*arm*5.5,b=mk(a.mass/2+a.wheel.m,[2.2+a.wheel.R+I0,2.2+a.wheel.R*2+I0,2.2+a.wheel.R*2+I0],q*t/2),K=2.4e6,xi=q*(s.drawn?.arms?.x??t*.17);
      wheel(b,0);spring(b,[-q*.1,0,0]);
      // one arm, one hinge: hold two spots on the hinge line to the frame
      if(hg){for(const h of hg){const A0=[q*h[0],a.y+h[1],a.z+h[2]],B0=[A0[0]-b.home[0],A0[1]-b.home[1],A0[2]-b.home[2]],r2=B0[0]**2+B0[1]**2+B0[2]**2,me=1/(1/b.m+r2/Math.min(...b.I)),k=9e5;this.pins.push({A:A0,b,B:B0,k,c:2*.22*Math.sqrt(k*me)})}continue}const ar=s.drawn?.arms;
      for(const z of[.2,-.2]){link(b,[xi,a.y-.10,a.z+z],[-q*.12,-.13,0],K,.2);link(b,[q*t*.2,a.y+.14,a.z+z*.8],[-q*.12,.17,0],K,.2)}
      link(b,[xi,a.y,a.z-.15],[-q*.12,0,-.15],K,.2);
      const kt=clamp(this.P.brake*14,6e4,2e5);this.wraps.push({b,k:kt,c:.7*Math.sqrt(kt*(2.2+a.wheel.R)),ang:0})} // the arms' wide base keeps the hub from winding up under brakes
    ax.pts=(a.points||[]).map(p=>({l:p.at,b:ax.bodies[0],u:[0,0,0],mu:.4,k:1.8e5,part:p.part}));this.axles.push(ax)}

  /* A bar pushing on the end of a long lever has very little to push against, so each one is damped for what it can feel, not for the whole axle.
     And however many bars somebody hangs on one axle, together they can't be stiffer than the clock can follow */
  settleLinks(b,L){let K=0,C=0;for(const l of L){const p=[b.home[0]+l.B[0]-l.A[0],b.home[1]+l.B[1]-l.A[1],b.home[2]+l.B[2]-l.A[2]],n=p.map(v=>v/(l.L||1)),r=l.B,x=r[1]*n[2]-r[2]*n[1],y=r[2]*n[0]-r[0]*n[2],z=r[0]*n[1]-r[1]*n[0];l.w=1/b.m+x*x/b.I[0]+y*y/b.I[1]+z*z/b.I[2];K+=l.k*l.w}
    const f=Math.min(1,.8/(K*H*H));for(const l of L){l.k*=f;l.c=.28*Math.sqrt(l.k/l.w);C+=l.c*l.w}const g=.9/(C*H);if(g<1)for(const l of L)l.c*=g}

  setPsi(psi){this.psi=psi;const seen=new Map(),q=this.P.rubber,carc=q?q.carc:5,stiff=q?q.stiff:1;
    for(const w of this.wheels){const o=w.ax.a.wheel,p=w.flat?q?.limp||0:psi;if(o.belt){w.kL=3e5*o.wid/.38;w.kB=2.4e5*o.wid/.38;continue}const F=4500*(o.wid/.318)*(o.R/.47);let v=seen.get(o.R*1e3+p+o.wid);
      if(!v){const kv=8500*(p+carc)*(o.wid/.318)*Math.sqrt(o.R/.47)*stiff,d=Math.min(F/kv,o.R*.25);let S=0;for(let i=0;i<RAYS;i++){const e=o.R-(o.R-d)/RC[i];if(RC[i]>.3&&e>0)S+=3*e/RC[i]}v={k:F/S,kv};seen.set(o.R*1e3+p+o.wid,v)}
      w.k=v.k;w.cN=v.k*.0055;w.kL=2.3e5*(o.wid/.318)*(.75+.25*Math.min(1,p/25));w.kB=1.6e5*(o.wid/.318)*(.55+.45*Math.min(1,p/25))*(q?q.side:1)}if(q)q.hold=q.bead(psi);
    this.firm=6.9*(psi+carc);const soft=clamp((22-(psi+carc-5))/18,-.5,1);const wk=i=>(1+(WET[i]-1)*this.damp)*(1+(WHITE[i]-1)*this.white);this.grip=SURF.map((s,i)=>wk(i)*(this.chains?CHAIN[i]:1)*s.mu*TREAD[this.P.tread][i]*(q?q.g[i]:1)*(1+(i===0||i===8?.13:i===2?0:i===5||i===4?.3:.17)*soft));
    this.gripB=SURF.map((s,i)=>Math.pow(wk(i),.6)*s.mu*(BELT.mu[i]??1));this.dragB=SURF.map((s,i)=>(BELT.rr[i]??.045)+(i===5?0:.008*this.white));
    this.drag=SURF.map((s,i)=>(1+(WETRR[i]-1)*this.damp)*(s.rr+(i===5?0:.022*this.white))*(q?q.drag:1)*(i===2||i===5||i===4?1-.45*soft:1+.35*Math.max(0,soft)))}

  // the weather's grip on things: 0 dry to 1 soaked, 0 bare to 1 white. deep: metres of loose snow. mire: 0 to 1, how far the frost's come out of the ground
  weather(damp,white,deep=0,mire=0){this.damp=damp;this.white=white;this.deep=deep;this.mire=mire;const G=this.world.ruts;if(G)this.rise(()=>G.sky(damp,deep,mire));this.setPsi(this.psi)}
  // f does something that might leave the ground higher than it was. Come up with it, don't get thrown
  rise(f){const W=this.world,all=[this,...this.cart?[this.cart]:[]],at=s=>s.wheels.map(w=>W.ground(w.c[0],w.c[2])),was=all.map(at);if(f()!==false)all.forEach((s,i)=>{const h=at(s);s.hang=Math.max(0,...h.map((v,j)=>s.wheels[j].air>.05?0:v-was[i][j]))})}
  // set down somewhere soft, it starts out about as far in as it's going to go, with the tracks behind it that it'd have left getting there. Anything else would be dropping it in
  sunk(){const G=this.world.ruts;if(!G)return;const N=this.P.total*9.81e-3/this.wheels.length,R=this.ch.R,il=1/(Math.hypot(R[2],R[8])||1),dx=-R[2]*il,dz=-R[8]*il,long=this.P.axles[0].z-this.P.axles.at(-1).z;let by=1e9;for(const w of this.wheels){const c=w.b.at(w.l,w.c),s=G.soil(c[0],c[2],w.on??={}),o=w.ax.a.wheel,cut=G.cut(c[0],c[2]);w.load=N*1e3;w.z=s.d>.012&&s.k!==MAT?goes(s.k,s.p,s.d,o,N,0,this.firm,1,0):0;by=Math.min(by,Math.max(0,w.z-Math.max(0,cut)));if(w.z>.03&&w.ax.i===0&&cut<.02)G.came(c[0],c[2],dx,dz,long+7,o.wid,w.z,s)}
    if(by>.01)for(const b of[this.ch,...this.cars])b.x[1]-=by;this.wade(1/60)}
  /* everything that's standing in something soft: how far each tire's gone down, what it's doing to the ground there, and what the ground's doing to it. Worked out 60 times a second. The tires feel the answer every step */
  wade(dt){const G=this.world.ruts;if(!G)return;if(this.hang)this.hang=Math.max(0,this.hang-dt*.3);if(!this.P.coupler&&!this.copy)this.world.ease?.(dt);for(const w of this.wheels)this.bog(w,G,dt);this.stand(G);if(!this.P.coupler&&!this.copy)G.slide();this.world.eye=this.span?this.ch.x[1]:1e9;this.wallow(G)}
  // where the tires are, so dirt that's sliding goes around them
  stand(G){for(const w of this.wheels){const f=w.foot;if(w.air>.05)continue;if(f.t<G.clock-2||!f.t||!G.feet.includes(f)){if(G.feet.length>40)G.feet=G.feet.filter(q=>q.t>=G.clock-2);if(!G.feet.includes(f))G.feet.push(f)}const a=w.a,il=1/(Math.hypot(a[0],a[2])||1),o=w.ax.a.wheel;f.t=G.clock+1;f.x=w.c[0];f.z=w.c[2];f.fx=-a[2]*il;f.fz=a[0]*il;f.L=o.belt?o.belt.len/2:Math.max(.16,chord(o.R,Math.max(0,w.sink||0)+w.defl));f.w=o.wid/2+.02}}
  bog(w,G,dt){const o=w.ax.a.wheel,K=o.belt,b=w.b,c=w.c,a=w.a,R=o.R,wid=o.wid,il=1/(Math.hypot(a[0],a[2])||1),lx=a[0]*il,lz=a[2]*il,fx=-lz,fz=lx;b.vel(c,C);const v=Math.hypot(C[0],C[2]),run=C[0]*fx+C[2]*fz,dir=run<0?-1:1,half=K?K.len/2:R,up=w.air>.05,s=w.on??={},s1=w.next??={},go=v*dt;this.world.eye=this.span?this.from(c[1],c[0],c[2]):1e9;
    G.soil(c[0],c[2],s);G.soil(c[0]+fx*dir*(half+.2),c[2]+fz*dir*(half+.2),s1);
    // how fast the tread's going by, and which way. Positive throws it out behind
    const whirl=(w.om*(K?K.drive:R)-run)*(up?0:1),claw=TREAD[this.P.tread][4]*(this.chains?1.25:1)*(this.P.rubber?.g[4]||1);
    // a tire that's sliding takes the ground with it, whichever way that is. One that's only working for a living slips a little the whole time, and that doesn't count
    const drift=C[0]*lx+C[2]*lz,plows=!up&&s.r&&w.slip>.6+.15*v&&Math.hypot(whirl,drift)>.6,sx=drift*lx-whirl*fx,sz=drift*lz-whirl*fz;
    if(s.d<.012&&s1.d<.012&&!(w.z>.004)){w.bed=null;w.z=w.zm=w.sink=w.plowF=w.plowB=w.wall=0;w.hold=w.ease=1;/* firm ground doesn't sink, but it'll still dig, and a pile somebody left on it goes down flat when you drive over it */if(plows)w.dug=Math.min(2,(w.dug||0)+G.dig(c,fx,fz,lx,lz,wid,half*.45,sx,sz,s.r*claw*dt,s.low,s.l,.12*dt,null,C[0]*dt,C[2]*dt));else if(!up&&go>.002&&G.cut(c[0],c[2])<-.006)G.tamp(c,fx,fz,lx,lz,wid,half*.4,Math.min(.6,go*3));return}
    let q=w.bed;const first=!q,mine=w.mine;if(first){q=w.bed=w.pad??=G.bed();q.clear(mine);w.z??=0;w.zm??=0}
    const fl=K?0:w.defl,N=w.load/1e3,S=w.sink=first||up?0:Math.max(0,q.fresh(c[0],c[2])-(this.hang||0)-(c[1]-R+fl)),arc=K?half*.95:chord(R,S+fl);
    // what's pushed down stays down, and some of it comes up along the sides
    if(!first&&!up&&!this.hang){q.press(c,fx*dir,fz*dir,lx,lz,a[1]*il,R,wid,K?half*.95:0,Math.min(R*.95,arc+.05),go,S);if(plows){/* a hole in sand caves in while you're digging it, and the deeper it is the more comes back in from the sides */const cave=s.k===LOOSE?1+18*Math.max(0,G.cut(c[0],c[2])):1;w.dug=Math.min(2,(w.dug||0)+q.dig(c,fx,fz,lx,lz,wid,K?half*.9:Math.max(.12,arc*.6),sx,sz,s.r*claw*dt/cave,s.low,s.l,.12*dt,C[0]*dt,C[2]*dt))}}
    let to=0,bot=1,kind=s.k,p=s.p,pat=0;const deep=s.d;
    if(kind===MAT){const L=chord(R,w.zm+fl)+Math.sqrt(2*R*fl),E=K?K.len*.92:Math.max(.2,L),D=2*wid*E/(wid+E),P=N/(wid*E),m=240/D;
      if(q.torn(c,fx,fz,lx,lz,wid,.25)<.5){/* it hangs you up by its edges, so what counts is how much weight there is for each foot around the outside of the tire. Every pass uses some of it up, sitting still lets it creep, and spinning cuts it */
        w.zm+=((up?0:(Math.sqrt(9e4+4*m*P)-300)/(2*m))-w.zm)*(1-Math.exp(-dt*(7+3*v)));w.z=w.zm;const r=N/(2*(wid+E))/p;if(!up)q.wear(c,fx,fz,lx,lz,wid,E/2,(Math.pow(r,5.5)*(v/E+.05)+Math.max(0,w.slip-.4)*.35*claw)*dt)}
      else{kind=MIRE;p=SOUP}}
    if(kind!==MAT){w.zm=0;const firm=this.firm;
      // pulling hard on mud shears it out from under you, so it holds up less
      if(N>.02&&!up&&deep>.004){const ease=kind===MIRE?clamp(1.15-.75*Math.abs(w.fL||0)/(N*1e3),.55,1):1,lift=(kind===LOOSE?.4:.3)*v*v;to=goes(kind,p,deep,o,N,fl,firm,ease,lift);/* a tire that's slipping digs itself in deeper than one that's only rolling */if(kind===LOOSE){const i=Math.min(.5,w.slip/(Math.max(Math.abs(w.om)*(K?K.drive:R),v)+.5));pat=print_(o,fl*Math.min(1,p*to/firm));to=Math.min(deep,to*(1+2.5*i))}bot=to<deep?0:clamp(1-bears(kind,p,deep,o,to,fl,firm,ease,lift)/N,0,1)}
      w.z+=(to-w.z)*(1-Math.exp(-dt*(up?8:s.k===MAT?1.4+2*v:6+3*v)))}
    const h=Math.min(15,Math.ceil((half+.08+go*.6)*8)+1),h0=(first?this.world:q).ground(c[0],c[2]);q.move(Math.round((c[0]+C[0]*dt/2)*8),Math.round((c[2]+C[2]*dt/2)*8),h);q.rest(w.z,w.zm);q.lag=mine?0:h0-q.ground(c[0],c[2]);w.mine=false;
    // what there is to pull against: how well the mud sticks together over all the tread that's in it, and whatever's under it if you got that far
    const t=s.t,g=K?this.gripB:this.grip;if(kind===MIRE){const T=claw*((K?3.9:3)*p/5.65*tread(o,S,give(MIRE,p,deep,S),fl,this.firm)/Math.max(.05,N)+.25);w.hold=lerp(1,clamp((.92*(1-Math.exp(-T/.75))*(1-bot)+bot*g[4])/g[s.s],.05,1.8),t);w.ease=lerp(1,.35,t)}else if(kind===LOOSE){/* sand with too much weight on too little rubber runs out from under it. A track's own number already has the bars biting in it */w.hold=(K?1:1.64)*floats(p,wid,pat,N);w.ease=.3}else{/* dig far enough down through snow and there's the ground again */w.hold=kind===MAT?.8:kind===DRIFT?lerp(1,g[s.g]/g[s.s],smooth(.8,.97,S/deep)*t):1;w.ease=1}
    // and what's in the way. Ground somebody's already pushed down doesn't have to be pushed down again, so it's easier in a rut, and easiest going back the way you came
    if(kind===LOOSE){/* packing it down is work. The sides of a deep rut in it hold you like a curb, and past a jog there's throwing it out of the way, too */
      const x=K?half*.95:chord(R,S),work=c=>{const was=Math.max(0,c);return Math.max(0,toil(LOOSE,p,deep,Math.min(deep,again(was,w.z,LOOSE)))-toil(LOOSE,p,deep,was))},fling=350*v*v*wid*S;
      w.plowF=1e3*wid*work(G.cut(c[0]+fx*(x+.2),c[2]+fz*(x+.2)))+fling;w.plowB=1e3*wid*work(G.cut(c[0]-fx*(x+.2),c[2]-fz*(x+.2)))+fling;const L2=K?K.len:2*chord(R,S);let H_=S;if(Math.abs(drift)>.5&&!up){/* going sideways it shoves up a bank on that side, and then it's got the bank to shove, too. That's what rolls people over */const o=(drift>0?1:-1)*(wid/2+.2),X=c[0]+lx*o,Z=c[2]+lz*o;H_+=Math.max(0,-G.cut(X,Z));G.heap(X,Z,.3,Math.min(.4,32*L2*S*Math.abs(drift)*dt))}w.wall=4e4*L2*H_*H_}
    else{/* what's ahead only has to go down as far as the tire sinks. Any deeper hole than that is a wall, and the tire can feel it */const Z=Math.min(S,w.z),W=toil(kind,p,deep,Z),x=K?half*.95:chord(R,S),f=G.cut(c[0]+fx*(x+.2),c[2]+fz*(x+.2)),r=G.cut(c[0]-fx*(x+.2),c[2]-fz*(x+.2)),L2=K?K.len:2*chord(R,S),mud=kind===MIRE;
      // past a point the tire quits going over it and starts shoving it along
      const push=1e3*t*wid*(mud?1.57:kind===DRIFT&&!K?1+.25*smooth(.5,1.1,Z/R):1),drag=mud?1e3*t*(.2*L2*S*p/5.65+.42*v*v*wid*S):0;
      w.plowF=push*Math.max(0,W-toil(kind,p,deep,Math.min(Z,f)))+drag;w.plowB=push*Math.max(0,W-toil(kind,p,deep,Math.min(Z,r)))+drag;w.wall=kind===DRIFT?.5*push*W:1e3*t*L2*(mud?.39*p*S+8.5*S*S:6*S)}}
  // what the ground does back to a tire that's down in it: a push against the way it's rolling, and a harder one against going sideways
  shove(w){const a=w.a,il=1/(Math.hypot(a[0],a[2])||1),lx=a[0]*il,lz=a[2]*il,c=w.c;w.b.vel(c,C);const f=C[2]*lx-C[0]*lz,s=C[0]*lx+C[2]*lz,F=slip(w.sF??={u:0},f,2e5,2200,f>0?w.plowF:w.plowB),S=slip(w.sS??={u:0},s,2e5,2200,w.wall);w.b.push(lz*F-lx*S,0,-lx*F-lz*S,c)}
  /* the frame, the belly and the axles once they're down in it too. They're flat and there's a lot of them, so they float the truck, and then it's the truck's whole weight you're dragging and the tires have nothing left to pull with */
  wallow(G){const W=this.world,look=(b,p)=>{b.at(p.l,A);const h=W.ground(A[0],A[2]),d=h-A[1];if(d<-.15){if(p.z>.02)G.scoop(p.ax,p.az,p.r,p.z);p.sk=p.z=0;return}const s=G.soil(A[0],A[2],p.on??={});p.sk=s.t?s.k===MAT&&G.tore(A[0],A[2])?MIRE:s.k:0;p.sp=s.k===MAT?SOUP:s.p;p.sd=s.d;p.c=Math.max(0,G.cut(A[0],A[2]));p.left=s.d-p.c;p.ar??=SITS[p.part]||.1;p.r??=Math.sqrt(p.ar)*.5;
      if(d<=0){if(p.z>.02)G.scoop(p.ax,p.az,p.r,p.z);p.z=0}else if(!p.z){p.ax=A[0];p.az=A[2]}else if((A[0]-p.ax)**2+(A[2]-p.az)**2>.0081){G.scoop(p.ax,p.az,p.r,p.z);p.z=0}};
    for(const p of this.skid)look(this.ch,p);for(const a of this.axles)for(const p of a.pts)look(p.b,p)}
  // one hard part, d down into something soft. It holds what it's holding until it's pushed deeper, and it sticks
  soak(b,p,d){const left=p.left,u=p.u;b.vel(A,C);if(d>(p.z||0)){if(!p.z){p.ax=A[0];p.az=A[2]}p.z=d}const z=Math.min(p.z,left),P=give(p.sk,p.sp,p.sd,p.c+z)*Math.min(1,z/.012)*clamp(1-(z-Math.min(d,left))/.018,0,1),N=Math.max(0,1e3*p.ar*P-2.2e4*p.ar*(C[1]<0?C[1]:C[1]*.3)),coh=p.sk===MIRE?p.sp/5.14:p.sk===MAT?3:0,cap=1e3*(p.ar*coh*Math.min(1,z/.03)+Math.sqrt(p.ar)*(toil(p.sk,p.sp,p.sd,p.c+z)-toil(p.sk,p.sp,p.sd,p.c)))+(p.sk===LOOSE?.4:.12)*N;
    u[0]+=C[0]*H;u[2]+=C[2]*H;u[1]=0;let fx=-9e4*u[0]-1200*C[0],fz=-9e4*u[2]-1200*C[2];const F=Math.sqrt(fx*fx+fz*fz);if(F>cap){const s=cap/F;fx*=s;fz*=s;u[0]=-fx/9e4;u[2]=-fz/9e4}p.hit=N;p.time=this.time;b.push(fx,N,fz,A);return d-left}

  /* hook a trailer on: a second set of axles and springs, tied to this one at the ball */
  tie(cart){this.cart=cart;this.ball.on=!!cart;return this}
  // how far the coupler is from the ball, and how crooked
  reach(){this.ch.at(this.P.hitch,A);this.cart.ch.at(this.cart.P.coupler,B);const R=this.ch.R,S=this.cart.ch.R;return{d:Math.hypot(A[0]-B[0],(A[1]-B[1])*.5,A[2]-B[2]),turn:Math.acos(clamp(R[2]*S[2]+R[5]*S[5]+R[8]*S[8],-1,1))}}
  // set the trailer down on its jack
  drop(){const c=this.cart,P=c.P;this.ball.on=false;c.skid.push({l:[0,-P.hs+.03,P.nose-.42],mu:.7,k:1.6e5,u:[0,0,0],part:'jack',deep:0,jack:true})}
  // ease the coupler onto the ball from wherever it is, so nothing gets yanked
  latch(){this.rest=0;this.cart.skid=this.cart.skid.filter(p=>!p.jack);const b=this.ball;this.ch.at(this.P.hitch,A);this.cart.ch.at(this.cart.P.coupler,B);const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],R=this.ch.R;b.off=[R[0]*x+R[3]*y+R[6]*z,R[1]*x+R[4]*y+R[7]*z,R[2]*x+R[5]*y+R[8]*z];b.ease=1;b.on=true}

  /* If the math ever blows up, one number that isn't a number gets into everything it touches. Putting the truck back on the road has to clear all of them out, or it blows up again
     a moment later. Anything that's gone bad goes back to what it is on a truck with nothing wrong. The real numbers stay, so whatever was broken still is */
  sane(){const lost=[this.ch,...this.cars].filter(b=>!Number.isFinite(b.x[0]+b.x[1]+b.x[2]+b.v[0]+b.v[1]+b.v[2]+b.w[0]+b.w[1]+b.w[2]+b.q[0])),fresh={temp:88,hot:1,cool:1,brk:1,stop:1,thin:1,had:this.P.fuel?.joules||Infinity},not=new Set(['P','world','near','cart','sim']),seen=new Set(),
      // only what the truck's made of. A button or a person tied to it isn't ours to clean
      ours=v=>{const q=Object.getPrototypeOf(v);return q===Object.prototype||Array.isArray(v)||ArrayBuffer.isView(v)||v instanceof Body||v instanceof Drive},
      look=(o,d)=>{seen.add(o);for(const k in o){const v=o[k];if(typeof v==='number'){if(v!==v)o[k]=d?.[k]??0}else if(v&&typeof v==='object'&&!seen.has(v)&&!not.has(k)&&ours(v))look(v)}};look(this,fresh);
    for(const b of lost){b.q=[0,0,0,1];b.v=[0,0,0];b.w=[0,0,0];b.frame()}}

  /* put the rig down at x,z facing `yaw` and let it settle on its springs. A trailer goes straight out behind */
  place(x,z,yaw,settle=1.6,eye=1e9,pass){this.sane();const P=this.P,s=Math.sin(yaw),c=Math.cos(yaw),g=this.world;let top=-1e9;g.eye=eye;
    const hs=P.axles.map(a=>[1,-1].map(q=>{const wx=q*a.track/2,h=g.ground(x+wx*c+a.z*s,z-wx*s+a.z*c);return h}));
    const n=P.axles.length,f=hs[0],r=hs[n-1],pitch=n>1?Math.atan2((f[0]+f[1]-r[0]-r[1])/2,P.axles[0].z-P.axles[n-1].z):0,roll=Math.atan2((f[0]+r[0]-f[1]-r[1])/2,P.axles[0].track);
    const Q=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
    const q=Q(Q([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],[Math.sin(-pitch/2),0,0,Math.cos(-pitch/2)]),[0,0,Math.sin(roll/2),Math.cos(roll/2)]);
    const b=this.ch;b.q=q;b.frame();b.x=[x,0,z];b.v=[0,0,0];b.w=[0,0,0];this.tw=0;
    if(P.lanes)top=this.perch(b);else P.axles.forEach(a=>{for(const w of[1,-1]){b.at([w*a.track/2,a.y,a.z],A);for(const[dx,dz]of[[0,0],[a.wheel.R*.6*s,a.wheel.R*.6*c],[-a.wheel.R*.6*s,-a.wheel.R*.6*c]])top=Math.max(top,g.ground(A[0]+dx,A[2]+dz)+a.wheel.R*(dx||dz?.8:1)-A[1])}});b.x[1]=top+.01;g.eye=1e9;
    for(const c2 of this.cars){c2.q=[...q];c2.frame();c2.v=[0,0,0];c2.w=[0,0,0];b.at(c2.home,c2.x)}
    for(const w of this.wheels){w.om=0;w.uL=w.uB=0;w.brake.u=0;w.bed=null;w.z=w.zm=w.sink=0;w.mine=true;if(w.tip!=null){w.tip=undefined;w.tv=0}}for(const a of this.axles){a.twist=0;a.cu.u=0}for(const u of this.units)u.reset();this.winch.on=false;this.winch.T=0;this.steer=0;if(this.hs)Object.assign(this.hs,{want:0,shove:0,off:0,amp:0,stuck:0});this.drown=this.bilge=this.spark=0;Object.assign(this.sea,{on:false,bay:0,go:0,crest:0,over:0,in:-1e9,up:0,off:0});this.level.fill(0);/* right side up again, but a motor that quit is still one that quit */if(this.dead)for(const u of this.units)u.we=0;
    this.scrape=0;if(this.cart&&(this.ball.on||!Number.isFinite(this.cart.ch.x[1]))&&settle){const t=this.cart,h=this.P.hitch,l=h[2]-t.P.coupler[2];t.place(x+s*l,z+c*l,yaw,0);this.latch()}
    if(!pass)this.sunk();const hold={throttle:0,brake:1,steer:0,park:true};for(let i=0;i<settle*HZ;i++)this.step(hold);this.events.length=0;this.bang=0;if(this.cart)this.cart.events.length=0;return this}

  /* ---------- one step ---------- */
  /* How warm it runs, in celsius. The coolant soaks up about as much heat as the engine sends to the wheels. At a crawl the fan does all the work, moving air helps,
     and past the top of the gauge it gives up power to save itself. cool is how well the radiator is doing: 1 is fine, 0 is a hole in it.
     The same clock watches the tank, and an engine with nothing in the tank is just weight */
  // engine heat, the tank, and wet brakes: things that change slowly, so they're worked out a few dozen times a second
  warm(dt){this._n=0;if(this.hs)this.helming(dt);this.wade(dt);this.swim(dt);
    if(this.P.stops)this.stoke(dt);const used=(this.burn-this._b)/dt;this._b=this.burn;let full=0,rev=0;for(const u of this.units){full+=u.u.Pmax/(u.u.gain||.26);rev=Math.max(rev,u.we/u.u.wR)}const v=this.ch.v,x=clamp(used/full,0,1.3),air=Math.pow(clamp(.10+.32*clamp(rev,0,1)*(this.dead?0:1)+Math.hypot(v[0],v[2])/15,0,1),.6),open=clamp((this.temp-80)/11,.06,1),rad=this.P.rad;
    if(rad)this.simmer(rad,dt,x,clamp(rev,0,1),Math.hypot(v[0],v[2]));else this.temp+=(1.12*(this.P.heat||1)*x-.0136*(this.P.cooling||1)*(this.P.fans?Math.max(air,.52):air)*open*(.06+.94*this.cool)*(this.temp-this.amb))*dt;if(this.temp<this.amb)this.temp=this.amb;const t=this.temp;this.hot=1-.7*clamp((t-120)/16,0,1);if(this.lv)this.stew(dt);const top=rad?rad.boil:121;if(t>top&&!this.boil){this.boil=true;this.events.push(['boil'])}else if(t<top-17)this.boil=false;
    if(this.burn>=this.had&&!this.dry){this.dry=true;this.dead=true;this.events.push(['dry'])}}
  /* steering somebody picked a piece at a time (steer.js). How fast the tires come around depends on the pump and the motor, and they only come around if there's more push than they're holding back.
     A tire that isn't rolling holds on a lot harder. One that's shoved back by a rock tries to turn itself, and if you can't hold it, it does.
     rate: radians a second. psi: how hard it's working, 0 to 1. shove: how fast it's being turned for you. off: what the axle moving and death wobble do to where the tires point */
  helming(dt){const P=this.P,K=P.helm,q=this.hs;let rev=0;for(const u of this.units)rev=Math.max(rev,this.dead?0:u.we/u.u.wR);rev=clamp(rev,0,1);const on=K.pump&&(K.volt||!this.dead),r=K.rate,i=rev<.45?rev/.15:rev<.7?3+(rev-.45)/.25:4+(rev-.7)/.3,j=Math.min(4,i|0);let M=0,E=0,ax=null;
    for(const w of this.wheels){const a=w.ax.a;if(!a.steer)continue;ax??=w.ax;const v=w.om*a.wheel.R;M+=(.16+.84*Math.exp(-v*v*3))*SURF[w.surf].mu*w.N*K.scrub*Math.pow(clamp(w.N/K.load,.05,6),.35);E+=(w.kp||0)*w.side*K.arm}M*=K.lock*K.cast;
    // fluid that's boiling is half air, and air doesn't push
    const J=K.juice,kw=on?lerp(J.kw[0],J.kw[1],smooth(.12,.55,rev)):0;q.hot=Math.max(0,(q.hot||0)+(q.psi*kw-J.h*(q.hot||0))/J.C*dt);if(q.hot>BOILUP&&!q.foam){q.foam=true;this.events.push(['foam'])}else if(q.foam&&q.hot<BOILUP-18)q.foam=false;const air=q.foam?.5:1;
    const have=K.hands+(on?lerp(K.oil[0],K.oil[1],clamp(rev*4,0,1))*air:0),left=clamp(q.want||0,-1,1)*P.steerMax-this.steer,go=Math.abs(left)>.004?Math.sign(left):0,need=Math.max(0,M-go*E),k=clamp((have-need)/(.22*have),0,1);
    q.rate=lerp(r[j],r[j+1],i-j)*(on||!K.pump?1:.45)*(q.foam?.6:1)*k;q.psi+=((go?clamp(need/have,.06,1):.05)*(on?1:0)-q.psi)*Math.min(1,dt*14);const over=Math.abs(E)-M-have*1.08;q.shove=over>0?Math.sign(E)*Math.min(.7,over/have*2.2):0;if(q.shove*go<=0&&q.shove)q.rate=0;
    // turning it as hard as it goes and the tires still won't come around
    q.stuck=go&&k<.06&&Math.abs(left)>.10&&Math.abs(this.ch.v[0])+Math.abs(this.ch.v[2])<.5?(q.stuck||0)+dt:0;if(q.stuck>1&&!q.said){q.said=true;this.events.push(['heavy',on||!K.pump?'':'off'])}
    // death wobble. Nothing starts it but a bump at speed, and nothing stops it but slowing down
    const R=this.ch.R,V=this.ch.v,v=V[0]*R[2]+V[1]*R[5]+V[2]*R[8];let up=0;if(ax){for(const s of ax.sp)up+=(s.s-(s.was??s.s))/dt/ax.sp.length,s.was=s.s}if(K.wob>1&&v>17.5&&v<30&&(q.amp>.004||Math.abs(up)>.28)){q.amp=Math.min(.02+.09*Math.min(1,K.wob-.75),q.amp+(.05+q.amp*4)*dt);if(q.amp>.03&&!q.shook){q.shook=true;this.events.push(['wobble'])}}else{q.amp*=Math.exp(-dt*(v<17.5?3:1.2));if(q.amp<.002){q.amp=0;q.shook=false}}
    q.t+=dt*40.2;q.off=(ax&&K.bump?clamp(K.bump*ax.sp.reduce((s,p)=>s+p.s,0)/ax.sp.length,-.09,.09):0)+(q.amp?q.amp*Math.sin(q.t):0)}
  /* the same thing for a radiator somebody's picked a piece at a time (cool.js). The fan, the wind, the thermostat and what's in it all count. A fan that's bolted on will grab deep water and bend forward into the
     core, and one with nothing but water in it can't be left out in the cold */
  simmer(r,dt,x,rev,v){if(r.belt===''&&r.fan)this.whir=this.temp>r.on||this.whir&&this.temp>r.on-5.5;const V=airThrough(r,rev,v,this.temp,this.whir,this.dead),open=clamp((this.temp-r.stat+2.2)/11,.06,1);this.temp+=(1.12*(this.P.heat||1)*x-.0136*shedding(r,V,rev)*(this.dead&&r.keep?1.5:1)*open*(.06+.94*this.cool)*(this.temp-this.amb))*r.slow*dt;
    if(r.belt==='fixed'&&!this.bit){this.chop=this.sea.on&&rev>.38&&this.ch.at([0,lerp(this.P.belly,this.P.hood,.55),this.P.nose-.42],[0,0,0])[1]<this.under()?(this.chop||0)+dt:0;if(this.chop>.5){this.bit=true;this.cool=Math.min(this.cool,.42);this.events.push(['blade'])}}}
  step(c){
    const ch=this.ch,W=this.world,R=ch.R;this.time+=H;this.span_();W.eye=this.span?ch.x[1]:1e9;if(++this._n>=16)this.warm(16*H);if(this.cart&&this.ball.on)this.tow();
    // steering box
    const max=this.P.steerMax,hs=this.hs,rate=(hs?hs.rate:this.slew??this.P.steerRate)*(c.quick||1)*H;this.steer+=clamp(clamp(c.steer,-1,1)*max-this.steer,-rate,rate);if(hs){hs.want=c.steer;if(hs.shove)this.steer=clamp(this.steer+hs.shove*H,-max,max)}
    // links
    for(const l of this.links){ch.at(l.A,A);l.b.at(l.B,B);const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],d=Math.sqrt(x*x+y*y+z*z),i=1/d;ch.vel(A,C);l.b.vel(B,D);
      const v=((D[0]-C[0])*x+(D[1]-C[1])*y+(D[2]-C[2])*z)*i;let F;if(l.slack){const e=d-l.L,o=Math.abs(e)-l.slack;F=o>0?Math.sign(e)*(l.soft*l.slack+l.k*o)+l.c*v:l.soft*e+l.c*.04*v}else F=l.k*(d-l.L)+l.c*v;const fx=F*x*i,fy=F*y*i,fz=F*z*i;l.F=F;ch.push(fx,fy,fz,A);l.b.push(-fx,-fy,-fz,B)}
    // hinges: a spot on the arm that has to stay with a spot on the frame
    for(const p of this.pins){ch.at(p.A,A);p.b.at(p.B,B);ch.vel(A,C);p.b.vel(B,D);const fx=p.k*(B[0]-A[0])+p.c*(D[0]-C[0]),fy=p.k*(B[1]-A[1])+p.c*(D[1]-C[1]),fz=p.k*(B[2]-A[2])+p.c*(D[2]-C[2]);ch.push(fx,fy,fz,A);p.b.push(-fx,-fy,-fz,B)}
    // leaf packs and A-arms resist the axle winding up
    for(const w of this.wraps){const b=w.b,S=b.R,ux=R[1],uy=R[4],uz=R[7],yx=S[1],yy=S[4],yz=S[7],xx=R[0],xy=R[3],xz=R[6];
      const ang=(uy*yz-uz*yy)*xx+(uz*yx-ux*yz)*xy+(ux*yy-uy*yx)*xz,rt=(b.w[0]-ch.w[0])*xx+(b.w[1]-ch.w[1])*xy+(b.w[2]-ch.w[2])*xz,T=w.k*ang+w.c*rt;w.ang=ang;b.spin(-T*xx,-T*xy,-T*xz);ch.spin(T*xx,T*xy,T*xz)}
    // springs, shocks, bump stops, limit straps
    const ux=R[1],uy=R[4],uz=R[7];
    for(const s of this.springs){s.b.at(s.l,A);s.s=ux*(A[0]-ch.x[0])+uy*(A[1]-ch.x[1])+uz*(A[2]-ch.x[2])-s.y;s.b.vel(A,B);ch.vel(A,C);s.v=ux*(B[0]-C[0])+uy*(B[1]-C[1])+uz*(B[2]-C[2])}
    if(this.tw)for(const s of this.springs)s.s-=this.tw*s.ax.tws*s.out;
    const ties=this.ties;if(ties)this.share(ties);
    for(const a of this.axles){if(a.shoved)a.shoved=Math.max(0,a.shoved-H*.02);if(!a.sp.length)continue;const l=a.sp[0],r=a.sp[1],bar=this.sway?a.a.susp.sway||0:0,mean=(l.s+r.s)/2;
      for(const s of a.sp){const act=this.P.active?this.level[(a.a.z>0?0:2)+(s.side>0?0:1)]:0;
        const e=a.pair?(s.s*.35+a.pair.sp[s.side>0?0:1].s*.35+s.s*.3):ties?s.e:s.s;
        let F=Math.max(0,s.F0+act+(ties?s.tie:0)+s.k*e*(e>0?1+s.rise*e/s.up:1))+(s.v>0?s.cb:s.cr)*s.v+bar*(s.s-mean);
        if(s.fr)F+=slip(s.fu,s.v,1.2e5,900,s.fr);
        if(s.bump){const q=s.s-(s.up-.11);if(q>0)F+=2.2e4*q+Math.max(0,1.1e4*s.v)*Math.min(1,q/.04)}
        const b=s.s-(s.up-.035),d=-s.s-s.down;if(b>0)F+=1.6e5*b+4.5e6*b*b+Math.max(-1.5e3,4e3*s.v);if(d>0)F-=2.4e5*d+3e6*d*d-Math.min(0,5e3*s.v);
        s.F=F;if(a.a.tube&&F>a.a.tube)this.sags(a,F/a.a.tube);s.b.at(s.l,A);ch.push(F*ux,F*uy,F*uz,A);s.b.push(-F*ux,-F*uy,-F*uz,A)}}
    /* each axle's springs try to roll their end of the frame, and the frame goes along with them until it's pushing back as hard. The weight in the middle and the axles at the ends are what bend it */
    if(this.fr){let q=0,m=0;for(const s of this.springs){q+=s.ax.tws*s.F*s.out;m+=s.F*Math.abs(s.ax.a.z)}this.tw+=clamp((q/this.fr.k-this.tw)*this.fr.q,-.01,.01);if(m*.25>this.fr.bend)this.bows(m*.25/this.fr.bend);else if(this.shook)this.shook=Math.max(0,this.shook-H*.02)}
    // hydraulic levelling: pump fluid toward the low corner
    if(this.P.active){const roll=R[3],pit=R[5],k=this.P.active*H;for(let i=0;i<4;i++){const f=i<2?1:-1,l=i%2?-1:1,err=clamp(-(roll*l*1.1+pit*f*1.1)*4,-1,1),lim=this.P.activeMax;this.level[i]=clamp(this.level[i]*(1-.05*H)+err*k,-lim,lim)}}
    // tires
    const n=this.wheels.length;for(let i=0;i<n;i++){const w=this.wheels[i];this.tire(w);if(w.bed&&!w.air)this.shove(w)}
    // engine, gears, diffs, shafts, brakes
    for(const e of this.units)if(e.crank>0){c={...c,park:true};break} // nobody lets it roll back while they're cranking it
    {const th=c.throttle;for(let i=0;i<this.units.length;i++){if(c.per)c.throttle=c.per[i];this.units[i].step(c)}c.throttle=th}
    if(this.P.skid)this.pivot(c);else if(this.P.levers)this.levers(c);
    const cut=c.cut&&this.P.cutting?c.cut:0;if(this.P.tc&&this.units[0].u.center){let s=1e9;for(const w of this.wheels)s=Math.min(s,this.sliding(w));this.spare=Math.max(0,s);this.trac=Math.max(0,(this.trac||0)-H)}for(const a of this.axles){if(!a.a.driven)a.T=0;for(const w of a.w){const wa=this.relSpin(w),cap=Math.max(w.stop&&!c.park?w.stop.cap*c.brake*this.brk:this.P.brake*(c.park?1.2:c.brake*this.brk*this.stop),cut?this.cuts(w,cut):0,this.P.tc?this.grab(w,c):0)+(a.sag?a.sag*2400:0)+(a.strip&&!a.free?170:0),b=w.brake;
      let Tb=0;if(cap>1)Tb=slip(b,wa,this.kBrake,this.kBrake*.004,cap);else b.u=0;if(w.stop)w.stop.J+=Math.abs(Tb*wa);const T=w.T-Tb+w.Tg;w.om+=T*H/w.ax.a.wheel.I;
      const S=w.b.R;w.b.spin(Tb*S[0],Tb*S[3],Tb*S[6]);if(!Number.isFinite(w.om))w.om=0;w.om=clamp(w.om,-400,400);w.roll+=w.om*H}}
    // metal on rock: skid plate, sliders, bumpers, roof, diffs
    this.scrape*=.98;if(this.span)this.bridge();for(const p of this.skid)this.touch(ch,p);for(const a of this.axles)for(const p of a.pts)this.touch(p.b,p);
    W.eye=this.span?ch.x[1]:1e9;this.trees();this.water();this.rope(c);if(this.P.slop)this.slosh();{const v=ch.v,q=this.P.air*Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);ch.f[0]-=q*v[0];ch.f[1]-=q*v[1];ch.f[2]-=q*v[2]}
    ch.step(H);for(const b of this.cars)b.step(H);W.eye=1e9;
    // the trailer has its own brakes. They come on with yours, and stay on when it's standing by itself
    if(this.cart&&!(this.rest>1)){const k=this.cc??={throttle:0,brake:0,steer:0,park:false,reel:0};if(this.P.joint){k.brake=c.brake;k.park=c.park}else k.brake=this.ball.on?Math.max(c.brake*.8,c.park?.9:0):1;this.cart.step(k);
      // left on its own long enough to stop rocking, it doesn't need working out anymore
      if(!this.ball.on){const v=this.cart.ch.v;this.rest=v[0]*v[0]+v[1]*v[1]+v[2]*v[2]<2e-5?(this.rest||0)+H:0}}}

  /* corners tied together by oil, air or a beam. `share`: two corners carry the load between them, so one can rise as the other drops.
     Corners cross-linked push back when the whole body leans, and not at all when the axles twist against each other */
  share(ties){const X=this.axles,f=X[0].sp,r=X[X.length-1].sp;for(const s of this.springs){s.e=s.s;s.tie=0}
    for(const t of ties){if(t.valve&&!this.sway)continue;
      if(t.link==='front sides'||t.link==='rear sides'){const[l,q]=t.link==='front sides'?f:r,m=(l.s+q.s)/2;l.e+=(m-l.e)*.88;q.e+=(m-q.e)*.88}
      else if(t.link==='ends')for(const i of[0,1]){const m=(f[i].s+r[i].s)/2;f[i].e+=(m-f[i].e)*.85;r[i].e+=(m-r[i].e)*.85}
      else if(t.link==='corners'){const w=(f[0].s-f[1].s+r[0].s-r[1].s)/4*t.k;f[0].tie+=w;f[1].tie-=w;r[0].tie+=w;r[1].tie-=w}
      else{const w=(f[0].s+f[1].s-r[0].s-r[1].s)/4*t.k;for(const i of[0,1]){f[i].tie+=w;r[i].tie-=w}}}}

  /* ---------- the ball ---------- */
  tow(){const t=this.cart,b=this.ball,ch=this.ch,k=t.ch,R=ch.R,S=k.R;ch.at(this.P.hitch,A);k.at(t.P.coupler,B);ch.vel(A,C);k.vel(B,D);let x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2];
    if(b.ease>0){b.ease=Math.max(0,b.ease-H/.9);const e=b.ease*b.ease*(3-2*b.ease),o=b.off;x-=e*(R[0]*o[0]+R[1]*o[1]+R[2]*o[2]);y-=e*(R[3]*o[0]+R[4]*o[1]+R[5]*o[2]);z-=e*(R[6]*o[0]+R[7]*o[1]+R[8]*o[2])}
    const K=2.2e6,V=9e3,fx=K*x+V*(D[0]-C[0]),fy=K*y+V*(D[1]-C[1]),fz=K*z+V*(D[2]-C[2]);ch.push(fx,fy,fz,A);k.push(-fx,-fy,-fz,B);b.F=[fx,fy,fz];if(this.P.joint)return this.bend(t,b);
    // it swings freely until something runs out of room: the tongue against the bumper, or the coupler against the ball
    const turn=(ax,ay,az,ang,lim)=>{const o=Math.abs(ang)-lim;if(o<=0)return;const w=(k.w[0]-ch.w[0])*ax+(k.w[1]-ch.w[1])*ay+(k.w[2]-ch.w[2])*az,T=-Math.sign(ang)*Math.min(4e4,o*1.6e5)-4e3*w;k.spin(T*ax,T*ay,T*az);ch.spin(-T*ax,-T*ay,-T*az)};
    const ux=R[1],uy=R[4],uz=R[7],px=R[2],py=R[5],pz=R[8],lx=R[0],ly=R[3],lz=R[6],qx=S[2],qy=S[5],qz=S[8];b.ang=Math.atan2(qx*lx+qy*ly+qz*lz,qx*px+qy*py+qz*pz);turn(ux,uy,uz,b.ang,this.P.fold);
    turn(px,py,pz,Math.asin(clamp(S[0]*ux+S[3]*uy+S[6]*uz,-1,1))*-1*-1,.95);turn(lx,ly,lz,-Math.asin(clamp(qx*ux+qy*uy+qz*uz,-1,1)),.62)}

  /* Brakes somebody's picked by hand. All they do is turn going fast into heat, so each one keeps track of how hot it is, and it only grabs as hard as that lets it. t: celsius. J: what went in since last time */
  stoke(dt){const S=this.P.stops,v=this.ch.v,go=Math.hypot(v[0],v[1],v[2]);let worst=0;for(const w of this.wheels){const e=S[w.ax.i<this.axles.length/2?'f':'r'],q=w.stop??={t:30,J:0,cap:0};if(w.bt!=null){/* picked up where you left it */q.t=w.bt;w.bt=null}q.t=Brake.cools(e.e,q.t,q.J*H*.95/dt,go,dt);q.J=0;if(this.soaked>.98)q.t+=(35-q.t)*Math.min(1,dt*.9);q.cap=Brake.torque(e.e,e.psi,q.t)*(1-(1-e.wet)*this.soaked);worst=Math.max(worst,(q.t-e.hot)/(e.gone-e.hot))}
    const k=worst>.55?2:worst>.02?1:0;if(k>(this.fry||0)){this.fry=k;this.events.push(['fade',k])}else if(this.fry&&worst<-.25)this.fry=0;this.reeks=clamp(worst+.35,0,1)}

  /* cutting brakes. Pull while you're turning and the inside tires stop, so it pivots around them. Pull with the wheel straight and they grab whichever tire is spinning */
  /* traction control, the kind you build out of a box of old ABS parts. When one tire on an axle's spinning a lot faster than the other, it drags that brake, and the open diff sends the work across to the one that's holding */
  grab(w,c){if(!(c.throttle>.05))return 0;if(this.spare!=null)return this.nip(w);const mate=w.ax.w[w===w.ax.w[0]?1:0],e=Math.abs(w.om)*w.ax.a.wheel.R-(mate?Math.abs(mate.om)*w.ax.a.wheel.R:0)-.5;return e>0?this.P.brake*.6*Math.min(1,e/1.2):0}
  /* with a center diff, one end of the truck can spin both its tires while the other end sits still, so every tire gets held up against whichever one's slipping least (spare). Sliding: how much faster the tread's
     going by than the truck is. In a turn they all go different speeds and none of them's slipping, and it knows that. trac: it was working a moment ago, for the light on the dash */
  sliding(w){const o=HUB_;w.b.vel(w.c,o);const a=w.a,l=Math.sqrt(a[0]*a[0]+a[2]*a[2])||1;return Math.abs(w.om)*w.ax.a.wheel.R-Math.abs(o[0]*a[2]-o[2]*a[0])/l}
  nip(w){const e=this.sliding(w)-this.spare-.5;if(!(e>0))return 0;this.trac=.3;return this.P.brake*.6*Math.min(1,e/1.2)}
  cuts(w,pull){const P=this.P,rear=w.ax.i>=this.axles.length/2;if(P.cutting!=='both'&&!rear)return 0;const st=this.steer/P.steerMax,mate=w.ax.w[w===w.ax.w[0]?1:0];
    if(Math.abs(st)>.12)return Math.sign(st)===w.side?P.brake*1.7*pull:0;const d=Math.abs(w.om)-Math.abs(mate.om);return d>.8?P.brake*pull*Math.min(1,(d-.8)/2):0}

  /* no steering axle at all. A pump on each side speeds one side up and slows the other down by the same amount, so it can turn standing still. It drags the tires sideways to do it */
  pivot(c){if(this.dead||c.park)return;const P=this.P,st=this.steer/P.steerMax,ch=this.ch,v=Math.abs(ch.v[0]*ch.R[2]+ch.v[2]*ch.R[8]);if(Math.abs(st)<.02&&v<.05)return;for(const a of this.axles){if(!a.a.driven)continue;const[l,r]=a.w,rd=l.ax.a.wheel.belt?.drive||l.ax.a.wheel.R,want=-st*(1.15+.22*v)*2/rd*(this.units[0].reverse?-1:1),top=P.total*GRAV/(2*(l.lane?1:this.axles.length))*1.15*rd,T=clamp((want-(l.om-r.om))*top*.55,-top,top);l.om+=T*H/l.ax.a.wheel.I;r.om-=T*H/r.ax.a.wheel.I}}
  relSpin(w){const f=w.b,a=w.a;return w.om-(f.w[0]*a[0]+f.w[1]*a[1]+f.w[2]*a[2])}

  // the soft stuff's only worked out 60 times a second, so in between it goes down a little at a time
  settles(w){return(this.hang||0)-(w.bed?w.bed.lag*(1-(this._n+1)/16):0)}

  /* ---------- a tire: 63 springs feeling the ground, one patch of rubber gripping it ---------- */
  tire(w){
    if(w.ax.a.wheel.belt)return w.lane?this.lane(w):this.belt(w);const o=w.ax.a.wheel,b=w.b,S=b.R,g=w.bed||this.world,Rt=o.R,sw=w.ax.a.steer?this.wheelAngle(w):this.bow&&w.ax.tws<-.4?this.bow*this.lean*.05:0;w.steer=sw;
    const cs=Math.cos(sw),sn=Math.sin(sw),a=w.a;a[0]=S[0]*cs-S[2]*sn;a[1]=S[3]*cs-S[5]*sn;a[2]=S[6]*cs-S[8]*sn;if(w.ax.sag){const q=w.ax.sag*w.side,k=1/Math.sqrt(1+q*q);a[0]=(a[0]+S[1]*q)*k;a[1]=(a[1]+S[4]*q)*k;a[2]=(a[2]+S[7]*q)*k}const c=b.at(w.l,w.c);
    let dx=a[0]*a[1],dy=a[1]*a[1]-1,dz=a[2]*a[1],q=Math.sqrt(dx*dx+dy*dy+dz*dz);if(q<.05){dx=S[1];dy=S[4];dz=S[7];q=1}dx/=q;dy/=q;dz/=q;
    const ex=a[1]*dz-a[2]*dy,ey=a[2]*dx-a[0]*dz,ez=a[0]*dy-a[1]*dx; // the way the tread moves at the bottom when rolling forward
    const wa=b.w[0]*a[0]+b.w[1]*a[1]+b.w[2]*a[2],rel=w.om-wa,sk=this.settles(w),rim=o.rim,soft=(Rt-rim)*.8,Rr=Rt-w.defl*.33; // the belt keeps its length, so a squashed tire still rolls near full radius
    w.Tg=0;let m=0,N=0,cap=0,vL=0,vB=0,nx=0,ny=0,nz=0,big=0,rr=0,sf=0,sfN=0,lip=0;g.eye=this.span?this.from(c[1],c[0],c[2]):1e9;
    if(c[1]-Rt<g.top)for(let r=0;r<3;r++){const off=ROWS[r]*o.wid,bx=c[0]+a[0]*off,by=c[1]+a[1]*off,bz=c[2]+a[2]*off;B[0]=bx;B[1]=by;B[2]=bz;b.vel(B,C);
      for(let i=0;i<RAYS;i++){const co=RC[i],si=RS[i],rx=dx*co+ex*si,ry=dy*co+ey*si,rz=dz*co+ez*si,hy=g.ground(bx+rx*Rt,bz+rz*Rt)-sk,py=by+ry*Rt;if(py>=hy)continue;
        // walk back along the ray to where it goes into the ground
        let lo=Rt*.42,hi=Rt,f=py-hy,df=ry-g.gx*rx-g.gz*rz,t=df<-.05?Rt-f/df:(lo+hi)/2,gx=g.gx,gz=g.gz;
        for(let k=0;k<5;k++){if(!(t>lo&&t<hi))t=(lo+hi)/2;f=by+ry*t-g.ground(bx+rx*t,bz+rz*t)+sk;gx=g.gx;gz=g.gz;if(f<0)hi=t;else lo=t;if(f<4e-4&&f>-4e-4)break;df=ry-gx*rx-gz*rz;t=df<-.05?t-f/df:(lo+hi)/2}
        if(t<lo)t=lo;if(t>hi)t=hi;
        const il=1/Math.sqrt(1+gx*gx+gz*gz),mx=-gx*il,my=il,mz=-gz*il,cphi=Math.max(.35,-(rx*mx+ry*my+rz*mz)),d=Rt-t,rate=-(C[0]*mx+C[1]*my+C[2]*mz)/cphi;
        let Fn=w.k*d+w.cN*rate;if(d>soft){Fn+=w.k*9*(d-soft)+w.cN*2*rate;lip+=w.k*9*(d-soft)}Fn/=cphi;if(Fn<=0)continue;
        const qx=bx+rx*t,qy=by+ry*t,qz=bz+rz*t;D[0]=qx;D[1]=qy;D[2]=qz;b.vel(D,E);
        let tx=ex*co-dx*si,ty=ey*co-dy*si,tz=ez*co-dz*si;const tn=tx*mx+ty*my+tz*mz;tx-=tn*mx;ty-=tn*my;tz-=tn*mz;
        const tl=Math.sqrt(tx*tx+ty*ty+tz*tz);if(tl<.02)continue;tx/=tl;ty/=tl;tz/=tl;const lx=ty*mz-tz*my,ly=tz*mx-tx*mz,lz=tx*my-ty*mx,sid=g.surface(qx,qz);
        const j=m*3;cN[m]=Fn;cP[j]=qx;cP[j+1]=qy;cP[j+2]=qz;cT[j]=tx;cT[j+1]=ty;cT[j+2]=tz;cB[j]=lx;cB[j+1]=ly;cB[j+2]=lz;m++;
        N+=Fn;cap+=Fn*this.grip[sid];rr+=Fn*this.drag[sid];vL+=Fn*(E[0]*tx+E[1]*ty+E[2]*tz+rel*Rr);vB+=Fn*(E[0]*lx+E[1]*ly+E[2]*lz);nx+=Fn*mx;ny+=Fn*my;nz+=Fn*mz;if(d>big)big=d;if(Fn>sfN){sfN=Fn;sf=sid}}}
    w.N=N;w.defl=big;w.load+=(N-w.load)*.02;if(!m||N<1){w.uL*=.9;w.uB*=.9;w.air+=H;w.slip*=.98;return}
    w.air=0;w.surf=sf;const iN=1/N;vL*=iN;vB*=iN;const nl=1/Math.sqrt(nx*nx+ny*ny+nz*nz);w.n[0]=nx*nl;w.n[1]=ny*nl;w.n[2]=nz*nl;
    // grip: rubber stretches, then slides. Rolling feeds in fresh rubber, which lets the stretch go.
    const vr=Math.abs(rel)*Rt,go=1-Math.min(.5,vr*H/.32),sp=Math.sqrt(vL*vL+vB*vB),shear=SHEAR[sf],left=LEFT[sf];if(left<1)cap*=left+(1-left)*Math.exp(-sp*sp*2.5);if(w.bed){cap*=w.hold;rr*=w.ease}
    w.uL=w.uL*go+vL*H;w.uB=w.uB*go+vB*H;let fL,fB;
    if(shear){/* loose ground: the ground's got to move too, and it pushes back harder the farther it's gone. The rubber's stretch is in there with it */const KL=shear+cap/w.kL,KB=shear+cap/w.kB;let a=w.uL/KL,b=w.uB/KB,q=Math.sqrt(a*a+b*b);if(q>4){a*=4/q;b*=4/q;w.uL=a*KL;w.uB=b*KB;q=4}const f=q>1e-6?cap*(1-Math.exp(-q))/q:cap,c=1500/(1+16*sp*sp);fL=-(f*a+c*vL);fB=-(f*b+c*vB);const F=Math.sqrt(fL*fL+fB*fB);if(F>cap){fL*=cap/F;fB*=cap/F}}
    else{fL=-(w.kL*w.uL+1500*vL);fB=-(w.kB*w.uB+1700*vB);const F=Math.sqrt(fL*fL+fB*fB);
    if(F>cap){const s=cap/F;fL*=s;fB*=s;const lL=-(fL+1500*vL)/w.kL,lB=-(fB+1700*vB)/w.kB,mL=cap/w.kL,mB=cap/w.kB;w.uL=clamp(lL,-mL,mL);w.uB=clamp(lB,-mB,mB)}}
    w.slip=sp;w.fL=fL;w.fB=fB;w.cap=cap;const FL=fL;fL*=iN;fB*=iN;
    let fx=0,fy=0,fz=0,tx=0,ty=0,tz=0,sx=0,sy=0,sz=0;
    for(let i=0;i<m;i++){const j=i*3,n0=cN[i],px=cP[j]-c[0],py=cP[j+1]-c[1],pz=cP[j+2]-c[2],gx=n0*(cT[j]*fL+cB[j]*fB),gy=n0*(cT[j+1]*fL+cB[j+1]*fB),gz=n0*(cT[j+2]*fL+cB[j+2]*fB);
      fx+=gx;fy+=gy;fz+=gz;sx+=py*gz-pz*gy;sy+=pz*gx-px*gz;sz+=px*gy-py*gx;
      // the push square to the ground, rebuilt from the two grip directions
      const mx=cB[j+1]*cT[j+2]-cB[j+2]*cT[j+1],my=cB[j+2]*cT[j]-cB[j]*cT[j+2],mz=cB[j]*cT[j+1]-cB[j+1]*cT[j],hx=n0*mx,hy=n0*my,hz=n0*mz;fx+=hx;fy+=hy;fz+=hz;tx+=py*hz-pz*hy;ty+=pz*hx-px*hz;tz+=px*hy-py*hx}
    tx+=sx;ty+=sy;tz+=sz;const ta=tx*a[0]+ty*a[1]+tz*a[2];b.f[0]+=fx;b.f[1]+=fy;b.f[2]+=fz;
    // the hub carries everything but the part that turns the wheel
    const X=b.x;b.spin(tx-ta*a[0]+(c[1]-X[1])*fz-(c[2]-X[2])*fy,ty-ta*a[1]+(c[2]-X[2])*fx-(c[0]-X[0])*fz,tz-ta*a[2]+(c[0]-X[0])*fy-(c[1]-X[1])*fx);
    w.Tg=FL*Rr-rr*Rt*Math.tanh(rel/.25);if(w.ax.a.steer)this.knuckle(w,-(fx*ex+fy*ey+fz*ez));
    if(this.P.rubber)return this.wear(w,Math.abs(fB)*N,N,big/soft,sp,sf,lip);
    // no beadlocks and hardly any air: a hard side load can roll the tire off the rim
    if(!this.P.beadlock&&!w.flat&&this.psi<10&&Math.abs(fB)*N>.8*cap&&N>o.rated*1.1&&sp>.25){w.bead=(w.bead||0)+H;if(w.bead>.35){w.flat=true;w.bead=0;this.setPsi(this.psi);this.events.push(['bead',w])}}else w.bead=0}

  /* what can happen to a tire somebody picked by hand. side: how hard it's being shoved over. fold: how close the rim is to the ground, 1 when it's there. lip: how hard the rim's hit it */
  wear(w,side,N,fold,sp,sf,lip){const q=this.P.rubber;if(w.flat){w.bead=w.scuff=0;return}const gone=(ev,k)=>{w.flat=true;if(k)w[k]=true;w.bead=w.scuff=0;this.setPsi(this.psi);this.events.push([ev,w])};
    if(lip>q.rim)return gone('rim','rim');if(!q.locked&&side>q.hold){w.bead=(w.bead||0)+H;if(w.bead>.22)return gone('bead')}else w.bead=0;
    // sliding across something sharp while the sidewall's folded under
    const s=sf===0&&fold>.35?N*Math.min(1.2,fold)*Math.min(1,sp/1.5)/q.cut:0;w.scuff=s>1?(w.scuff||0)+H*s:Math.max(0,(w.scuff||0)-H*.3);if(w.scuff>.6)gone('cut','cut')}

  /* ---------- a track: a belt with a flat bottom, hung on the hub ----------
     Feels the ground the way a tire does, from spots along the belt instead of spokes out of the middle. It rocks to sit flat on whatever's under it, up to its stops.
     The sprocket is small, so the same engine speed goes slower and pushes harder */
  belt(w){const K=w.ax.a.wheel.belt,b=w.b,S=b.R,g=w.bed||this.world,sw=w.ax.a.steer?this.wheelAngle(w):0;w.steer=sw;const cs=Math.cos(sw),sn=Math.sin(sw),a=w.a;a[0]=S[0]*cs-S[2]*sn;a[1]=S[3]*cs-S[5]*sn;a[2]=S[6]*cs-S[8]*sn;const c=b.at(w.l,w.c);
    let dx=a[0]*a[1],dy=a[1]*a[1]-1,dz=a[2]*a[1],q=Math.sqrt(dx*dx+dy*dy+dz*dz);if(q<.05){dx=S[1];dy=S[4];dz=S[7];q=1}dx/=q;dy/=q;dz/=q;const ex=a[1]*dz-a[2]*dy,ey=a[2]*dx-a[0]*dz,ez=a[0]*dy-a[1]*dx,wa=b.w[0]*a[0]+b.w[1]*a[1]+b.w[2]*a[2];
    // which way is down for the hub, and how far the belt has rocked away from it
    const hang=-(S[1]*ex+S[4]*ey+S[7]*ez),flat=-(S[1]*dx+S[4]*dy+S[7]*dz),home=Math.atan2(hang,flat);w.home=home;w.tip??=home;w.tv??=0;const ct=Math.cos(w.tip),st=Math.sin(w.tip),Ex=ex*ct-dx*st,Ey=ey*ct-dy*st,Ez=ez*ct-dz*st,Fx=dx*ct+ex*st,Fy=dy*ct+ey*st,Fz=dz*ct+ez*st,tw=w.tv-wa,run=(w.om-w.tv)*K.drive;
    w.Tg=0;let m=0,N=0,cap=0,vL=0,vB=0,nx=0,ny=0,nz=0,big=0,rr=0,sf=0,sfN=0;g.eye=this.span?this.from(c[1],c[0],c[2]):1e9;const G=K.dig,P=K.pts,k=K.k,cd=K.c,sk=this.settles(w);
    if(c[1]-K.far<g.top)for(let r=0;r<3;r++){const off=ROWS[r]*K.wid,bx=c[0]+a[0]*off,by=c[1]+a[1]*off,bz=c[2]+a[2]*off;
      for(let i=0;i<P.length;i++){const p=P[i],nu=p[2],nv=p[3],rx=Ex*nu+Fx*nv,ry=Ey*nu+Fy*nv,rz=Ez*nu+Fz*nv,ox=bx+Ex*p[0]+Fx*p[1]-rx*G,oy=by+Ey*p[0]+Fy*p[1]-ry*G,oz=bz+Ez*p[0]+Fz*p[1]-rz*G,hy=g.ground(ox+rx*G,oz+rz*G)-sk,py=oy+ry*G;if(py>=hy)continue;
        let lo=0,hi=G,f=py-hy,df=ry-g.gx*rx-g.gz*rz,t=df<-.05?G-f/df:G/2,gx=g.gx,gz=g.gz;
        for(let j=0;j<5;j++){if(!(t>lo&&t<hi))t=(lo+hi)/2;f=oy+ry*t-g.ground(ox+rx*t,oz+rz*t)+sk;gx=g.gx;gz=g.gz;if(f<0)hi=t;else lo=t;if(f<4e-4&&f>-4e-4)break;df=ry-gx*rx-gz*rz;t=df<-.05?t-f/df:(lo+hi)/2}
        if(t<lo)t=lo;if(t>hi)t=hi;const il=1/Math.sqrt(1+gx*gx+gz*gz),mx=-gx*il,my=il,mz=-gz*il,cphi=Math.max(.35,-(rx*mx+ry*my+rz*mz)),d=G-t,qx=ox+rx*t,qy=oy+ry*t,qz=oz+rz*t;D[0]=qx;D[1]=qy;D[2]=qz;b.vel(D,E);
        // the belt's own rocking, on top of whatever the hub is doing
        const lx0=qx-c[0],ly0=qy-c[1],lz0=qz-c[2];E[0]+=tw*(a[1]*lz0-a[2]*ly0);E[1]+=tw*(a[2]*lx0-a[0]*lz0);E[2]+=tw*(a[0]*ly0-a[1]*lx0);
        let Fn=k*p[4]*d-cd*p[4]*(E[0]*mx+E[1]*my+E[2]*mz)/cphi;if(d>.06)Fn+=k*p[4]*4*(d-.06);Fn/=cphi;if(Fn<=0)continue;
        let tx=Ex*nv-Fx*nu,ty=Ey*nv-Fy*nu,tz=Ez*nv-Fz*nu;const tn=tx*mx+ty*my+tz*mz;tx-=tn*mx;ty-=tn*my;tz-=tn*mz;const tl=Math.sqrt(tx*tx+ty*ty+tz*tz);if(tl<.02)continue;tx/=tl;ty/=tl;tz/=tl;const lx=ty*mz-tz*my,ly=tz*mx-tx*mz,lz=tx*my-ty*mx,sid=g.surface(qx,qz),j=m*3;
        cN[m]=Fn;cP[j]=qx;cP[j+1]=qy;cP[j+2]=qz;cT[j]=tx;cT[j+1]=ty;cT[j+2]=tz;cB[j]=lx;cB[j+1]=ly;cB[j+2]=lz;m++;N+=Fn;cap+=Fn*this.gripB[sid];rr+=Fn*this.dragB[sid];vL+=Fn*(E[0]*tx+E[1]*ty+E[2]*tz+run);vB+=Fn*(E[0]*lx+E[1]*ly+E[2]*lz);nx+=Fn*mx;ny+=Fn*my;nz+=Fn*mz;if(d>big)big=d;if(Fn>sfN){sfN=Fn;sf=sid}}}
    w.N=N;w.defl=big;w.load+=(N-w.load)*.02;const over=w.tip-home,Ts=-K.bush*over-K.rub*tw-(Math.abs(over)>K.stop?clamp((Math.abs(over)-K.stop)*6e4,0,3e4)*Math.sign(over)+400*tw:0);let Tp=Ts;b.spin(-Ts*a[0],-Ts*a[1],-Ts*a[2]);
    if(!m||N<1){w.uL*=.9;w.uB*=.9;w.air+=H;w.slip*=.98}
    else{w.air=0;w.surf=sf;const iN=1/N;vL*=iN;vB*=iN;const nl=1/Math.sqrt(nx*nx+ny*ny+nz*nz);w.n[0]=nx*nl;w.n[1]=ny*nl;w.n[2]=nz*nl;const go=1-Math.min(.5,Math.abs(run)*H/.32),sp=Math.sqrt(vL*vL+vB*vB);cap*=.86+.14*Math.exp(-sp*sp*2.5);if(w.bed){cap*=w.hold;rr*=w.ease}w.uL=w.uL*go+vL*H;w.uB=w.uB*go+vB*H;let fL=-(w.kL*w.uL+1500*vL),fB=-(w.kB*w.uB+1700*vB);const F=Math.sqrt(fL*fL+fB*fB);
      if(F>cap){const s=cap/F;fL*=s;fB*=s;const mL=cap/w.kL,mB=cap/w.kB;w.uL=clamp(-(fL+1500*vL)/w.kL,-mL,mL);w.uB=clamp(-(fB+1700*vB)/w.kB,-mB,mB)}
      w.slip=sp;w.fL=fL;w.fB=fB;w.cap=cap;const FL=fL;fL*=iN;fB*=iN;let fx=0,fy=0,fz=0,tx=0,ty=0,tz=0;
      for(let i=0;i<m;i++){const j=i*3,n0=cN[i],px=cP[j]-c[0],py=cP[j+1]-c[1],pz=cP[j+2]-c[2],mx=cB[j+1]*cT[j+2]-cB[j+2]*cT[j+1],my=cB[j+2]*cT[j]-cB[j]*cT[j+2],mz=cB[j]*cT[j+1]-cB[j+1]*cT[j],hx=n0*(cT[j]*fL+cB[j]*fB+mx),hy=n0*(cT[j+1]*fL+cB[j+1]*fB+my),hz=n0*(cT[j+2]*fL+cB[j+2]*fB+mz);fx+=hx;fy+=hy;fz+=hz;tx+=py*hz-pz*hy;ty+=pz*hx-px*hz;tz+=px*hy-py*hx}
      const ta=tx*a[0]+ty*a[1]+tz*a[2],X=b.x;b.f[0]+=fx;b.f[1]+=fy;b.f[2]+=fz;b.spin(tx-ta*a[0]+(c[1]-X[1])*fz-(c[2]-X[2])*fy,ty-ta*a[1]+(c[2]-X[2])*fx-(c[0]-X[0])*fz,tz-ta*a[2]+(c[0]-X[0])*fy-(c[1]-X[1])*fx);
      // what pulls on the belt pulls on the sprocket. Whatever's left over rocks the frame of it
      Tp+=ta-FL*K.drive;w.Tg=FL*K.drive-rr*K.drive*Math.tanh((w.om-w.tv)/.25);if(w.ax.a.steer)this.knuckle(w,-(fx*ex+fy*ey+fz*ez))}
    w.tv=clamp(w.tv+Tp*H/K.I,-30,30);w.tip+=w.tv*H}

  /* the springs push down on the tubes a foot in from the tires, so a hard enough landing bends the middle down and the ends up, and it stays that way. Both tires lean in at the top.
     A quick thump off the bump stops only flexes it. It has to be shoved past what it can take for a moment before any of it stays */
  sags(a,k){a.shoved=(a.shoved||0)+(k-1)*H;if(a.shoved<.006)return;const was=a.sag||0;a.sag=Math.min(.085,was+(k-1)*H*3.4);a.felt=(a.felt||0)+a.sag-was;if(a.felt>.011){a.felt=0;this.events.push(['sag',a])}}
  // the same thing, for the frame. Once it's bent the back axle doesn't sit square to the front one, and it goes down the road a little sideways
  bows(k){this.shook=(this.shook||0)+(k-1)*H;if(this.shook<.006)return;const was=this.bow;this.bow=Math.min(1,was+(k-1)*H*40);if(!this.lean)this.lean=this.springs.reduce((n,s)=>n+s.F*s.out,0)>0?1:-1;if(was<.12&&this.bow>=.12)this.events.push(['frame',this])}
  // every wheel and axle under it, the back half's too if it comes in two
  get all(){return this.both||this}
  // how much further one side's worked than the other, in metres at the tire
  flexed(a){const[l,r]=a.sp;if(!l){const[p,q]=a.w.map(w=>w.lane.s),n=p.length,h=n>>1;let m=0;for(let j=a.i?h:0;j<(a.i?n:h);j++)m=Math.max(m,Math.abs(p[j]-q[j]));return m}return Math.abs(l.s-r.s)*(a.solid?a.a.track/(2*a.a.susp.perch):1)}
  // everything wrong with the axles and the frame, put right
  right(){this.bow=this.plated=this.shook=this.lean=0;for(const a of this.all.axles){a.strip=a.free=false;a.cut=null;a.sag=a.braced=a.chew=a.felt=a.shoved=0}}
  // a wheel shoved back hard enough bends the tie rod, and from then on that tire points somewhere of its own
  knuckle(w,F){w.kp=(w.kp||0)+(F-(w.kp||0))*.05;const o=Math.abs(w.kp)/w.ax.a.tie-1;if(o<=0){w.give=Math.max(0,(w.give||0)-H*.5);return}w.give=(w.give||0)+o*H;if(w.give>.0035){w.give=-.12;const was=w.bent||0;w.bent=clamp(was-Math.sign(w.kp)*w.side*clamp(.035+.05*o,.035,.09),-.15,.15);if(Math.abs(w.bent-was)>.004)this.events.push(['bent',w])}}
  wheelAngle(w){return this.aimed(w)+(w.bent||0)+(this.hs?this.hs.off:0)}
  aimed(w){const a=w.ax.a,r=this.mode===1&&a.crab!=null?a.crab:this.mode===2?(a.lead?a.steer:0):a.steer,d=this.steer*r;if(Math.abs(d)<1e-4)return 0;
    // the inside wheel turns tighter, so every tire points around the same centre
    const L=Math.max(1,Math.abs(a.z-this.P.pivot)),inner=w.side===Math.sign(this.steer)?1:-1;return Math.sign(d)*Math.atan(1/Math.max(.35,1/Math.tan(Math.abs(d))-inner*a.track/2/L))}

  /* ---------- hard parts touching down ---------- */
  touch(b,p){b.at(p.l,A);const g=this.world;if(A[1]>g.top)return;g.eye=this.span?this.from(Math.max(A[1]+.12,Math.min(b.x[1],A[1]+.5)),A[0],A[2]):1e9;let h=g.ground(A[0],A[2])-(this.hang||0);const u=p.u;if(A[1]>=h){if(g.eye<1e8){const q=this.span,s=slab(q,A[0],A[1],A[2],g.eye);if(s>0){this.rub(b,p,s,q.nx,q.ny,q.nz);return}}u[0]=u[1]=u[2]=0;p.hit=0;return}
    const gx=g.gx,gz=g.gz,il=1/Math.sqrt(1+gx*gx+gz*gz);/* in something soft, it's only what's under that that's hard */if(p.sk){const d=this.soak(b,p,h-A[1]);if(d<=0)return;h=A[1]+d}this.rub(b,p,(h-A[1])*il,-gx*il,il,-gz*il)}
  // a hard point at A, d deep into something that pushes back along n
  rub(b,p,d,nx,ny,nz){const u=p.u;b.vel(A,C);const vn=C[0]*nx+C[1]*ny+C[2]*nz,N=Math.max(0,p.k*d+p.k*2.2*d*d*10-7e3*vn);if(N<=0)return;
    const tx=C[0]-vn*nx,ty=C[1]-vn*ny,tz=C[2]-vn*nz;u[0]+=tx*H;u[1]+=ty*H;u[2]+=tz*H;const un=u[0]*nx+u[1]*ny+u[2]*nz;u[0]-=un*nx;u[1]-=un*ny;u[2]-=un*nz;
    let fx=-9e4*u[0]-2500*tx,fy=-9e4*u[1]-2500*ty,fz=-9e4*u[2]-2500*tz;const F=Math.sqrt(fx*fx+fy*fy+fz*fz),cap=p.mu*N;if(F>cap){const s=cap/F;fx*=s;fy*=s;fz*=s;u[0]=-fx/9e4;u[1]=-fy/9e4;u[2]=-fz/9e4;this.scrape=Math.max(this.scrape,Math.min(1,Math.sqrt(tx*tx+ty*ty+tz*tz)*N/9e3))}
    if(!p.hit&&vn<-.35){this.bang=Math.max(this.bang,-vn*Math.min(1,b.m/900));}if(p.soft&&N>p.soft[0]){const e=Math.min(p.soft[2],(N-p.soft[0])/p.soft[1]);if(e>p.deep+.016){p.deep=e;const R=b.R;this.events.push(['dent',{at:p.l,n:[R[0]*nx+R[3]*ny+R[6]*nz,R[1]*nx+R[4]*ny+R[7]*nz,R[2]*nx+R[5]*ny+R[8]*nz],d:e,part:p.part}])}}p.hit=N;p.time=this.time;b.push(fx+N*nx,fy+N*ny,fz+N*nz,A)}

  /* water in a tank. It runs to the low side, gets there late, and leans on the rig after the rig has quit leaning. A full tank has nowhere to run and an empty one has nothing to run with, so half full is the worst.
     P.slop: {m: kilos of it, b, l: half the tank's width and length, h: its height, fill: 0 to 1, y, z: where the tank is from the middle of the rig, damp} */
  slosh(){const T=this.P.slop,ch=this.ch,R=ch.R,S=this.sl??={x:0,z:0,u:0,w:0,v:[...ch.v],a:[0,0,0]},k=Math.min(1,H*24);for(let i=0;i<3;i++){S.a[i]+=((ch.v[i]-S.v[i])/H-S.a[i])*k;S.v[i]=ch.v[i]}
    const fx=-S.a[0],fy=-GRAV-S.a[1],fz=-S.a[2],up=Math.max(2,-(fx*R[1]+fy*R[4]+fz*R[7])),deep=Math.max(.06,T.h*T.fill),free=Math.min(T.fill,1-T.fill)*1.25,run=(half,lat,p,v)=>{const w2=GRAV*Math.PI/(2*half)*Math.tanh(Math.PI*deep/(2*half)),most=half*free,to=clamp(lat/up*half*half/(3*deep),-most,most),a=w2*(to-p)-2*(T.damp||.07)*Math.sqrt(w2)*v;return[a,most]};
    const[ax,mx]=run(T.b,fx*R[0]+fy*R[3]+fz*R[6],S.x,S.u),[az,mz]=run(T.l,fx*R[2]+fy*R[5]+fz*R[8],S.z,S.w);S.u+=ax*H;S.w+=az*H;S.x+=S.u*H;S.z+=S.w*H;S.hit=0;if(Math.abs(S.x)>mx){S.hit=Math.abs(S.u);S.x=clamp(S.x,-mx,mx);S.u*=-.25}if(Math.abs(S.z)>mz){S.hit=Math.max(S.hit,Math.abs(S.w));S.z=clamp(S.z,-mz,mz);S.w*=-.25}
    // its weight, off to whichever side it went
    const W=T.m*up;ch.spin(W*(S.z*R[0]-S.x*R[2]),W*(S.z*R[3]-S.x*R[5]),W*(S.z*R[6]-S.x*R[8]))
    // and the shove as it gets there
    const px=clamp(-T.m*.55*ax,-9e3,9e3),pz=clamp(-T.m*.55*az,-9e3,9e3);if(px||pz){const A=ch.at([0,T.y,T.z],this.A_??=[0,0,0])||this.A_;ch.push(px*R[0]+pz*R[2],px*R[3]+pz*R[5],px*R[6]+pz*R[8],this.A_)}}
  /* a bridge from the side and from below. It's two feet of logs and planks with air under it: you can drive under one that's tall enough, and you can't climb one.
     On top, the curb log leans on a tire that wanders into it. It'll hold you at a crawl and it won't at speed */
  span_(){const L=this.world.fine?.lids;this.span=null;if(!L?.length)return;const c=this.ch.x;for(const d of L){const a=c[0]-d.x,b=c[2]-d.z,r=d.l+6;if(a*a+b*b<r*r){this.span=d;return}}}
  // how high up something's asking about the ground from, if there's a deck over it. If there isn't, it doesn't matter
  from(y,x,z){const d=this.span;return y<d.y+d.g*((x-d.x)*d.ux+(z-d.z)*d.uz)?y:1e9}
  bridge(){const d=this.span;for(const w of this.wheels){const p=w.c,o=w.ax.a.wheel,q=w.a,R=o.belt?o.belt.far*.8:o.R,x=p[0]-d.x,z=p[2]-d.z,t=x*d.ux+z*d.uz,s=x*d.uz-z*d.ux,top=d.y+d.g*t,m=s<0?-1:1,ax=Math.abs(q[0]*d.uz-q[2]*d.ux),end=d.l-Math.abs(t);
      if(p[1]>=top){if(end<=0||p[1]>top+R+.12)continue;const k=ax*o.wid/2+Math.sqrt(Math.max(0,1-ax*ax))*R*.62,e=Math.abs(s)+k-(d.w-.1);if(e<=0||Math.abs(s)>d.w)continue;const v=(w.b.v[0]*d.uz-w.b.v[2]*d.ux)*m,F=Math.min(1.5e4,Math.max(0,9e4*Math.min(e,.25)+2.5e3*v))*clamp(end/.9,0,1);w.b.push(-m*d.uz*F,0,m*d.ux*F,p);continue}
      const up=p[1]+R-(top-SLAB);if(up<=0)continue;const dy=Math.max(0,top-SLAB-p[1]),h=Math.sqrt(Math.max(0,R*R-dy*dy)),k=ax*o.wid/2+Math.sqrt(Math.max(0,1-ax*ax))*h,e=d.w+.15+k-Math.abs(s);if(e<=0||end+h*.5<=0)continue;
      if(up<e){const F=Math.min(6e4,Math.max(0,1.4e5*up+3e3*w.b.v[1]));w.b.push(0,-F,0,p)}else{const v=(w.b.v[0]*d.uz-w.b.v[2]*d.ux)*m,F=Math.min(6e4,Math.max(0,1.4e5*Math.min(e,.4)-3e3*v))*clamp((top-p[1])/.25,0,1);w.b.push(m*d.uz*F,0,-m*d.ux*F,p)}}}
  /* a small tree gives way if you hit it hard enough. How much it takes goes by how tall it is, so a sapling goes at a jog and a 26 footer wants a run at it. Anything taller stands,
     and so does a post, or a tree with a mark on it. What it took to break comes out of your speed. True if it went */
  snaps(t,v,body){if(v<1.4||!this.units.length||!t.kind||t.keep)return false;const h=t.h*(t.kind==='juniper'?2:1),c=this.ch,P=this.P,E=.5*P.total*v*v,need=3.2e4*Math.pow(h/7,2.5);if(h>8||E<need)return false;
    B[0]=t.x;B[1]=c.x[1];B[2]=t.z;c.toLocal(B,A);const s=A[0]<0?-1:1,R=c.R,V=[c.v[0],c.v[2]],k=Math.sqrt(1-.55*need/E);for(const b of[c,...this.cars]){b.v[0]*=k;b.v[2]*=k}
    t.down=true;this.bang=Math.max(this.bang,.25+.5*h/8);this.events.push(['fell',{t,v:V,out:[s*R[0],s*R[6]],gap:Math.max(.3,P.half+.45-Math.abs(A[0]))}]);
    if(body&&need>1e4&&P.soft!==false)this.events.push(['dent',{at:[clamp(A[0],-P.half+.1,P.half-.1),(P.rock+P.hood)/2,A[2]>0?P.nose-.12:-P.tail+.05],n:[0,0,A[2]>0?-1:1],d:.02+.045*need/4.5e4,part:A[2]>0?'nose':'tail',tall:true}]);return true}
  trees(){for(const t of this.near){if(t.down)continue;const c=this.ch,P=this.P;
      // the trunk against the body, as a rectangle seen from above
      B[0]=t.x;B[2]=t.z;B[1]=c.x[1];c.toLocal(B,A);const ov=Math.min(P.half+t.r-Math.abs(A[0]),A[2]>0?P.nose+t.r-A[2]:P.tail+t.r+A[2]);
      if(ov>0&&c.R[4]>.4){const side=P.half+t.r-Math.abs(A[0])<(A[2]>0?P.nose+t.r-A[2]:P.tail+t.r+A[2]),lx=side?-Math.sign(A[0]):0,lz=side?0:-Math.sign(A[2]),R=c.R;const px=t.x,pz=t.z;D[0]=px;D[1]=c.x[1];D[2]=pz;c.vel(D,C);const nx=R[0]*lx+R[2]*lz,nz=R[6]*lx+R[8]*lz,vn=C[0]*nx+C[2]*nz,F=Math.min(9e4,Math.max(0,2.2e5*ov-9e3*vn)),tx=C[0]-vn*nx,tz=C[2]-vn*nz,f=.35*F/(Math.hypot(tx,tz)+.05);if(this.snaps(t,-vn,true))continue;c.push(nx*F-tx*f,0,nz*F-tz*f,D);if(vn<-.6)this.bang=Math.max(this.bang,-vn*.8);
        if(F>9e3&&P.soft!==false){const e=Math.min(P.glass?.05:.16,(F-9e3)/3.2e5),was=this.bumps.get(t)||0;if(e>was+.016){this.bumps.set(t,e);this.events.push(['dent',{at:side?[Math.sign(A[0])*P.half,(P.rock+P.hood)/2,clamp(A[2],-P.tail+.1,P.nose-.1)]:[clamp(A[0],-P.half+.1,P.half-.1),(P.rock+P.hood)/2,A[2]>0?P.nose-.12:-P.tail+.05],n:[lx,0,lz],d:e,part:side?'side':A[2]>0?'nose':'tail',tall:true}])}}}
      for(const w of this.wheels){const p=w.c,dx=p[0]-t.x,dz=p[2]-t.z,a=w.a,l=dx*a[0]+dz*a[2],fxx=-a[2],fzz=a[0],s=dx*fxx+dz*fzz,o=w.ax.a.wheel,ex=o.wid/2+t.r-Math.abs(l),ez=o.R*.92+t.r-Math.abs(s);if(ex<=0||ez<=0)continue;
        const k=ex<ez?[a[0]*Math.sign(l),a[2]*Math.sign(l),ex]:[fxx*Math.sign(s),fzz*Math.sign(s),ez],vn=w.b.v[0]*k[0]+w.b.v[2]*k[1],F=Math.min(6e4,Math.max(0,1.4e5*k[2]-3e3*vn));if(this.snaps(t,-vn))break;w.b.push(k[0]*F,0,k[1]*F,p)}}}

  /* ---------- water ----------
     Sixty times a second it looks for how high the water is around the truck, how fast it's going, and how much has got in. The pushing happens on the fast clock, from those.
     sea: `in` how high the water inside the cab stands, `bay` how much higher or lower it is under the hood than outside, `crest` how tall a wave it's pushing, `over` how much of that goes over the hood */
  feel(q,x,z,low){const W=this.world,L=W.level?W.level(x,z):W.water;if(!(L>low)||!W.isWater(x,z)){q.L=-1e9;return false}q.d=Math.max(.02,L-W.ground(x,z));if(W.flow){W.flow(x,z,q.d,B);q.u=B[0];q.w=B[1]}else q.u=q.w=0;const e=L-q.L;q.L=e<.25&&e>-.25?q.L+e*.4:L;return true}
  swim(dt){const W=this.world,S=this.sea,K=this.hull,c=this.ch,P=this.P,uy=c.R[4],n=K.rows.length;let any=false,wheel=false,wet=0;
    if(W.water!=null){for(const q of K.rows){c.at(q.l,A);const y=A[1];if(this.feel(q,A[0],A[2],Math.min(y+q.lo*uy,y+q.hi*uy))){any=true;wet+=clamp((q.L-y-.12)/.6,0,1)}}
      for(let i=0;i<K.tires.length;i++){const q=K.tires[i],p=this.wheels[i].c;if(this.feel(q,p[0],p[2],p[1]-q.h)){any=true;if(p[1]-q.h*.3<q.L)wheel=true}}}
    // wet brakes don't stop much until they've dried out
    this.soaked=wheel?1:this.soaked*Math.exp(-dt*(.02+.075*Math.min(1,Math.hypot(c.v[0],c.v[2])/4)));this.stop=1-(1-(P.soak??1))*this.soaked;
    if(!P.boat)this.wet=wet/n;else if(!any)this.wet=0;const was=S.on;S.on=any||this.bilge>.002;if(!any)S.up=S.off=0;if(!S.on){if(was){S.in=-1e9;S.bay=S.go=S.crest=S.over=0;this.bilge=0}if(this.spark)this.spark=Math.max(0,this.spark-dt/(this.runs()?12:28));this.drown=0;return}
    if(K.cab.length&&!P.boat)this.leak(dt);if(any)this.bowwave(dt);if(!P.sealed&&!P.boat)this.choke(dt);else this.drown=0;if(any)this.adrift(dt)}
  // it's quit, and it won't start until the spark's dried out
  get damp_(){return this.spark>.55&&!this.runs()}
  runs(){return!this.dead&&this.units.some(u=>u.u.servo||!u.off)}
  // how high the water stands under the hood
  under(){const r=this.hull.rows,L=Math.max(r[0].L,r[1].L);return L<-1e8?-1e9:L+this.sea.bay}
  /* in through the seals and the holes in the floor, and back out the same way. Over the top of a half door, or where there isn't one, it just pours. The more it's got to climb, the faster it comes */
  leak(dt){const S=this.sea,K=this.hull,c=this.ch,uy=c.R[4],n=K.cab.length,k=.6*4.43/n,rt=v=>v>0?Math.sqrt(v):0;let Q=0;const In=S.in;
    for(const q of K.cab){c.at(q.l,A);const e=q.H*uy,low=e<0?A[1]+e:A[1],L=q.r.L,sill=uy>.2?A[1]+K.sill*uy:low;Q+=K.leak*k*(rt(L-Math.max(low,In))-rt(In-Math.max(low,L)));if(K.gap)Q+=K.gap*k*(rt(L-Math.max(sill,In))-rt(In-Math.max(sill,L)))}
    this.bilge=clamp(this.bilge+Q*dt,0,K.V*.999);if(this.bilge<.002){S.in=-1e9;return}
    // where it comes to, level, with the truck however it's sitting
    let a=1e9,b=-1e9;for(const q of K.cab){c.at(q.l,A);const e=q.H*uy,t=Math.max(Math.abs(e),.2);q.low=e<0?A[1]+e:A[1];q.t=t;a=Math.min(a,q.low);b=Math.max(b,q.low+t)}for(let i=0;i<16;i++){const m=(a+b)/2;let v=0;for(const q of K.cab)v+=q.A*q.H*clamp((m-q.low)/q.t,0,1);if(v<this.bilge)a=m;else b=m}S.in=(a+b)/2}
  /* the wave you push. At a walk it runs along ahead of the bumper and leaves a low spot behind it, right where the motor is. Stop, and it all comes back. Go too fast and it comes over the hood */
  bowwave(dt){const S=this.sea,P=this.P,c=this.ch,r=this.hull.rows,q=r[0].L>r[1].L?r[0]:r[1];let want=0;S.crest=S.over=0;if(q.L>-1e8){c.at([0,P.belly+.12,P.nose],A);const y=A[1],R=c.R;c.vel(A,C);const v=(C[0]-q.u)*R[2]+C[1]*R[5]+(C[2]-q.w)*R[8],k=clamp((q.L-y)/.25,0,1);
      if(v>0&&k){S.crest=Math.min(1.2,v*v/19.62)*k;c.at([0,P.hood,P.nose-.1],A);S.over=clamp(q.L+S.crest-A[1],0,.5);want=S.over>.02?S.over:-Math.min(.2,.85*S.crest)}}
    S.go+=((want-S.bay)*9-1.5*S.go)*dt;/* coming over the top it only gets in as fast as the grille lets it, about a foot a second */if(S.bay>0&&S.go>.3)S.go=.3;S.bay+=S.go*dt}
  /* what it takes to stop a motor. Water to the spark and a gas motor misses, then quits, and it'll start again once it's dry. Diesels haven't got one. Water down the intake is worse, because it doesn't squash,
     and the harder it's breathing the sooner it gets a drink */
  choke(dt){const P=this.P,c=this.ch,y=this.under(),pipe=P.intake[1]>P.hood;let rev=0,on=false;for(const u of this.units)if(!u.off&&!this.dead){on=true;rev=Math.max(rev,u.we/u.u.wR)}else if(u.crank>0)rev=Math.max(rev,.12);
    c.at(P.intake,A);const L=pipe?this.hull.rows[0].L:y;if(A[1]<L&&(rev>0||this.dead)){this.drown+=dt*(.55+1.6*Math.min(1,rev));if(this.drown>.7&&!this.dead){this.dead=true;this.events.push(['drown'])}}else this.drown=0;
    const u=this.units[0]?.u.lungs;if(!u||u.D||pipe)return;const z=P.axles[0].z;c.at([0,lerp(P.belly,P.hood,.62),z],A);c.at([0,lerp(P.belly,P.hood,.30),z],B);const k=(y-B[1])/Math.max(.05,A[1]-B[1]),into=k>=1?.55:k>0?k*k*(.1+rev)*.3:0;
    this.spark=clamp(this.spark+dt*(into||-1/(on?12:28)),0,1);if(this.spark>=1)for(const q of this.units)q.quit('wet')}
  // has it come up off the bottom, or is the creek walking it sideways? up, off: for how many seconds
  adrift(dt){const S=this.sea,R=this.ch.R,v=this.ch.v;let N=0,s=0,f=0;for(const w of this.wheels)N+=w.N;for(const q of this.hull.rows)if(q.L>-1e8){s+=(q.u*R[0]+q.w*R[6])/6;f++}const go=v[0]*R[0]+v[2]*R[6],n=N/(this.P.total*GRAV);
    if(n<.06&&f>3){const was=S.up;S.up+=dt;if(was<=.5&&S.up>.5&&!this.P.boat)this.events.push(['afloat'])}else if(n>.2)S.up=0;
    if(go*s>0&&Math.abs(go)>.3&&Math.abs(s)>.25&&n>=.06){const was=S.off;S.off+=dt;if(was<=.6&&S.off>.6)this.events.push(['swept'])}else S.off=Math.max(0,S.off-dt)}
  water(){const S=this.sea;if(!S.on)return;const c=this.ch,P=this.P,K=this.hull,R=c.R,ux=R[1],uy=R[4],uz=R[7],lb=1e3*GRAV;if(P.boat)return this.afloat();
    // the current, and the water you're shoving out of the way. Side on there's three times as much truck to push. Going fast enough, it leaves a hole behind it and only the front of it drags
    for(const q of K.rows){const L=q.L;if(L<-1e8)continue;c.at(q.l,A);const e=uy<0?Math.min(uy,-.25):Math.max(uy,.25),h=clamp((L-A[1])/e,q.lo,q.hi);let a,b,m;if(e>0){a=Math.min(h,0)-q.lo;b=Math.max(h,0);m=.35*a*(q.lo+a/2)+b*b/2}else{a=Math.max(0,-h);const t=Math.max(h,0);b=q.hi-t;m=-.175*a*a+b*(t+q.hi)/2}
      const w=.35*a+b*q.skin;if(w<.004)continue;m*=1/(.35*a+b);A[0]+=ux*m;A[1]+=uy*m;A[2]+=uz*m;c.vel(A,C);const x=C[0]-q.u,y=C[1],z=C[2]-q.w,V=Math.sqrt(x*x+y*y+z*z),k=V*(1-.5*clamp((V*V/(GRAV*Math.max(.15,q.d))-2)/10,0,1)),vs=x*R[0]+y*R[3]+z*R[6],vf=x*R[2]+y*R[5]+z*R[8],vu=x*ux+y*uy+z*uz;
      const fs=-(650*k+60)*q.S*w*vs,ff=-(550*k+60)*q.F*w*vf,fu=-(500*Math.abs(vu)+400)*q.A*Math.min(1,b*8)*vu;c.push(R[0]*fs+R[2]*ff+ux*fu,R[3]*fs+R[5]*ff+uy*fu,R[6]*fs+R[8]*ff+uz*fu,A)}
    // the lift. What's inside the cab counts against it
    for(const q of K.float){const L=q.r.L;if(L<-1e8&&(q.solid||S.in<-1e8))continue;c.at(q.l,A);const e=q.H*uy,low=e<0?A[1]+e:A[1],t=Math.max(Math.abs(e),.2),o=clamp((L-low)/t,0,1),i=q.solid?0:clamp((S.in-low)/t,0,1);if(o===i)continue;const m=(o+i)/2,h=q.H*(e<0?1-m:m);A[0]+=ux*h;A[1]+=uy*h;A[2]+=uz*h;c.push(0,lb*q.A*q.H*(o-i),0,A)}
    // the tires float too, each one a couple of hundred pounds, and spinning they're paddles. Not good ones, and worse when they're all the way under
    for(let i=0;i<K.tires.length;i++){const q=K.tires[i];if(q.L<-1e8)continue;const w=this.wheels[i],p=w.c,s=clamp((q.L-p[1]+q.h)/(q.h+q.r),0,1);if(!s)continue;const b=w.b,a=w.a,g=s*s*(3-2*s);b.vel(p,C);const x=C[0]-q.u,y=C[1],z=C[2]-q.w,V=Math.sqrt(x*x+y*y+z*z),k=V*(1-.5*clamp((V*V/(GRAV*Math.max(.15,q.d))-2)/10,0,1)),n=x*a[0]+y*a[1]+z*a[2],fa=-390*q.side*g*k,ff=-300*q.front*s*k,d=(fa-ff)*n;
      const il=1/(Math.hypot(a[0],a[2])||1),fx=-a[2]*il,fz=a[0]*il,u=w.om*q.roll-x*fx-z*fz,F=clamp(u*Math.abs(u)*95*q.wid*q.h,-420,420)*Math.min(1,s*2)*(1-.75*clamp(2*s-1,0,1));if(F)w.om-=clamp(F*q.roll*H/w.ax.a.wheel.I,-Math.abs(w.om)*.5,Math.abs(w.om)*.5);
      b.push(ff*x+d*a[0]+fx*F,lb*q.V*g+ff*y+d*a[1],ff*z+d*a[2]+fz*F,p)}}
  /* something that's meant to float. All of it holds air, and none of it leaks */
  afloat(){const c=this.ch,P=this.P,K=this.hull,R=c.R,N=P.float.length;let deep=0;
    for(let i=0;i<N;i++){const r=K.pads[i],p=P.float[i];if(r.L<-1e8)continue;c.at(p,A);const d=r.L-A[1]+.16;if(d<=0)continue;const k=Math.min(1,d/.42);deep+=k;c.vel(A,C);c.push(-(C[0]-r.u)*k*P.drag*.34/N,(P.total*GRAV*1.75*k-C[1]*k*P.drag*1.6)/N,-(C[2]-r.w)*k*P.drag*.34/N,A)}
    // afloat, the tires are paddles, and not good ones
    if(deep>1)for(let i=0;i<this.wheels.length;i++){const w=this.wheels[i],q=K.tires[i],o=w.ax.a.wheel;if(q.L<-1e8)continue;const v=(w.b.v[0]-q.u)*R[2]+w.b.v[1]*R[5]+(w.b.v[2]-q.w)*R[8],s=(w.om*(o.belt?.drive||o.R)-v),F=clamp(s*Math.abs(s)*95*o.wid*o.R,-420,420)*(w.lane?.55:1);w.b.push(R[2]*F,R[5]*F,R[8]*F,w.c);if(w.lane)w.om-=clamp(this.churn(w)*Math.sign(w.om)*H/o.I,-Math.abs(w.om),Math.abs(w.om))}
    this.wet=deep/N}

  /* ---------- winch ---------- */
  hook(at){const w=this.winch;this.ch.at(this.P.fairlead,A);w.at=[...at];w.L=Math.hypot(at[0]-A[0],at[1]-A[1],at[2]-A[2])+.05;w.on=true;w.T=0;w.dbl=false;return w.L}
  rope(c){const w=this.winch;if(!w.on){w.T=0;return}const P=this.P;this.ch.at(P.fairlead,A);const x=w.at[0]-A[0],y=w.at[1]-A[1],z=w.at[2]-A[2],d=Math.sqrt(x*x+y*y+z*z),i=1/Math.max(.01,d);this.ch.vel(A,C);
    const top=P.winch*(w.dbl?1.92:1),v=-(C[0]*x+C[1]*y+C[2]*z)*i,T=Math.max(0,1.1e5*(d-w.L)+4e3*v);w.T=T;w.d=d;const pull=c.reel||0;
    if(pull>0)w.L=Math.max(.7,w.L-(w.dbl?.17:.34)*clamp(1.25*(1-T/top),0,1)*pull*H);else if(pull<0)w.L=Math.min(38,w.L+.7*H);if(T>top*1.35)w.L+=(T-top*1.35)/1.1e5;
    if(T>0)this.ch.push(x*i*T,y*i*T,z*i*T,A)}
}

/* ---------- engine to ground ----------
   One of these per engine or motor group. `out` is the shaft that leaves the last transfer case. */
// how much of the fuel finds air to burn with. All of it while there's plenty, and never more than there is
const LIT=r=>r/Math.pow(1+Math.pow(r,8),.125),w_=(w,u)=>clamp(w/u.wR,.12,1);
class Drive{
  constructor(u,sim){this.u=u;this.sim=sim;this.mend();this.ax=u.axles.map(i=>sim.axles[i]||sim.cart.axles[i-sim.axles.length]);this.gear=1;this.range=u.cases.length-1;this.reverse=false;this.neutral=false;this.reset();this.auto=true;this.wait=0}
  reset(){this.we=this.u.idle||0;this.out=0;this.G=0;this.psi=this.full=0;this.slipping=!this.u.servo;this.T=0;this.shiftT=0;this.limit=false;this.off='';this.was=this.we;this.waste=this.foot=this.fed=this.hush=0;this.told=false;this.air=this.crank=this.flood=this.miss=this.beat=this.rock=this.gas=this.over=0;this.rich=.2;this.born=9;this.grip=this.bite=this.rip=0;this.puff={soot:0,oil:0,raw:0,steam:0,fog:0,flow:0,hot:.3}}
  get ratio(){const u=this.u;return(this.reverse?-(u.reverse||u.gears[0]):u.gears[this.gear-1])*u.cases[this.range]}
  torqueAt(w){const u=this.u;if(u.servo)return Math.min(u.Tmax,u.Pmax/Math.max(1,Math.abs(w)));const T=this.dyno(w);return u.lungs?T*this.burns(1,w):T}
  // what it makes at this speed on a good day: sea level, and the boost all the way up
  dyno(w){const u=this.u,k=u.lungs;if(u.curve)return this.pulled(w);if(k?.psi)this.full=k.psi*clamp((w/u.wR-k.wake[0])/k.wake[1],0,1);
    const a=u.wT,p=u.wP,Tp=u.Pmax/p;if(w<=0)return 0;if(w<a){const q=1-w/a;return u.Tmax*(1-u.low*q*q)}if(w<p){const q=(w-a)/(p-a);return u.Tmax+(Tp-u.Tmax)*q*q}return Math.max(0,Tp*(1-.45*(w-p)/Math.max(1,u.wR-p)))}
  // one you built: what it made on the dyno, and how much boost that took. Each point is [rad/s, Nm, psi]
  pulled(w){const C=this.u.curve,n=C.length;if(w<=0)return 0;let T,B;if(w<=C[0][0]){const q=1-w/C[0][0];T=C[0][1]*(1-.6*q*q);B=C[0][2]*(1-q)}else if(w>=C[n-1][0]){T=C[n-1][1]*Math.max(0,1-3*(w/C[n-1][0]-1));B=C[n-1][2]}else{let i=1;while(C[i][0]<w)i++;const a=C[i-1],b=C[i],k=(w-a[0])/(b[0]-a[0]);T=a[1]+(b[1]-a[1])*k;B=a[2]+(b[2]-a[2])*k}this.full=B;return T}
  // how fast the motor would turn if this gear took hold of the wheels right now, and the lowest gear that keeps it under redline. 0: none do, so wait for the wheels to slow down
  would(g,range=this.range){return Math.abs(this.out)*this.u.gears[g-1]*this.u.cases[range]}
  fit(range=this.range){for(let g=1;g<=this.u.gears.length;g++)if(!this.lost?.[g]&&this.would(g,range)<this.u.wR*.92)return g;return 0}
  /* past redline. The limiter can only cut the fuel, so when it's the wheels turning the motor there's nothing to stop it. The valves can't keep up and the pistons hit them, one after
     another. Faster than that, and a rod comes apart. Where those are depends on what it's made of (Forge.limits) */
  mend(){this.bent=0;this.slap=this.pull=0;this.gone='';this.lost=null;this.sore={};this.warm=0;this.smelt=false;this.blown=this.cook=this.tick=0}
  /* ---------- between the motor and the axles ----------
     Only on one that's been opened up (box.js). Each piece counts how far past what it can take it's been pushed, and for how long. A short bang is fine. hold: what each takes, in newton metres where it sits */
  strain(G,load){const h=this.u.hold,s=this.sim,at=Math.abs(load),inn=at/Math.abs(G||1),[main,two]=h.split[this.range]||[1,0],q=this.sore,on=(k,r,fn)=>{if(r>1){q[k]=(q[k]||0)+(r-1)*H;if(q[k]>.014){q[k]=0;fn()}}else if(q[k]>0)q[k]=Math.max(0,q[k]-H*.02)},g=this.reverse?'r':this.gear,lose=(k,w)=>{(this.lost??={})[k]=true;s.events.push([w,this,k])};
    if(!this.neutral&&!this.lost?.[g])on('g'+g,inn/(this.reverse?h.reverse:h.gears[this.gear-1]),()=>{lose(g,'tooth');if(this.auto&&!this.reverse)this.shift(1)||this.shift(-1)});if(main&&!this.lost?.low)on('low',at/h.low,()=>lose('low','lows'));if(h.two&&!this.lost?.two)on('two',at/(main?h.main:1)/h.two,()=>lose('two','lows'));
    let F=0,R=0;for(const a of this.ax){const t=Math.abs(a.Td||0),e=h.ends[a.i],front=a.a.z>h.mid;if(front)F+=t;else R+=t;if(!e||a.cut)continue;
      // the farther it has to bend, the less there is holding it. Past where the ears hit, there's hardly any
      if(t>e.T*.3){const b=a.bodies[0].x,c=s.ch,dx=b[0]-c.x[0],dy=b[1]-c.x[1],dz=b[2]-c.x[2],S=c.R,y=S[1]*dx+S[4]*dy+S[7]*dz+e.pin,z=S[2]*dx+S[5]*dy+S[8]*dz,bend=Math.atan2(Math.abs(h.y-y),Math.max(.12,Math.abs(z-h.mid)-(front?.40:h.back)));a.bend=bend;on('s'+a.i,t/(e.T*(1-.65*clamp((bend/e.a-1)/.12,0,1))),()=>{a.cut='shaft';a.twist=0;s.events.push(['prop',a])})}}
    const front=k=>{for(const a of this.ax)if(a.a.z>h.mid&&!a.cut){a.cut=k;a.twist=0}s.events.push([k,this])};if(F>0)on('chain',Math.max(F/h.chain,F/h.front),()=>front(h.chain<h.front?'chain':'stub'));if(R>0)on('out',R/h.out,()=>{for(const a of this.ax)if(a.a.z<=h.mid&&!a.cut){a.cut='out';a.twist=0}s.events.push(['out',this])})}
  // nothing's connected: a gear with no teeth left, or low range with none
  get empty(){const l=this.lost;if(!l)return false;const[m,t]=this.u.hold?.split[this.range]||[0,0];return!!(l[this.reverse?'r':this.gear]||m&&l.low||t&&l.two||l.two)}
  get well(){return this.bent||this.blown?Math.max(.05,1-(1.12*this.bent+.8*this.blown)/this.u.cyl):1}
  wear(w){const u=this.u,s=this.sim;if(!u.valves||s.dead)return;if(w>u.valves){this.slap+=(w/u.valves-.97)*H;if(this.slap>.03){this.slap=0;this.bent++;if(this.bent>=Math.ceil(u.cyl*.6)){this.gone=w>u.rods*.94?'rod':'valves';s.dead=true}s.events.push([this.gone==='rod'?'rod':'valve',this])}}else if(this.slap>0)this.slap=Math.max(0,this.slap-H*.01);
    if(w>u.rods){this.pull+=(w/u.rods-.96)*H;if(this.pull>.006&&!s.dead){this.gone='rod';s.dead=true;s.events.push(['rod',this])}}else if(this.pull>0)this.pull=Math.max(0,this.pull-H*.002)}
  // mean: you know it's too low a gear for how fast you're going, and you want it anyway
  shift(d,mean){const N=this.u.gears.length;let n=clamp(this.gear+d,1,N);while(this.lost?.[n]&&n+Math.sign(d)>=1&&n+Math.sign(d)<=N)n+=Math.sign(d);if(n===this.gear||this.lost?.[n]||d<0&&this.would(n)>this.u.wR&&!mean)return false;this.gear=n;this.shiftT=this.u.quick||.22;return true}
  step(c){
    const u=this.u,s=this.sim,G=this.ratio;let load=0,Jr=0;
    // a new ratio lets go of the wheels, whoever changed it. The motor only meets them again through the clutch, never all at once
    if(G!==this.G){const w0=this.out*this.G;this.G=G;if(!u.servo)this.slipping=true;else if(Math.abs(this.out*G)>u.wR*1.1){const Jg=u.Jo/(G*G);this.out=(u.J*w0+Jg*this.out*G)/(u.J+Jg)/G}}
    // axles: shafts twist, diffs split, lockers couple
    const mid=u.center?this.middle():0;for(const a of this.ax){const A0=a.a,q=A0.gear,[L,R]=a.w,on=a.on!==false&&(a.front!==false)&&!a.strip&&!a.cut,wl=s.relSpin(L)+(a.solid?0:this.frameSpin(L)),wr=s.relSpin(R)+(a.solid?0:this.frameSpin(R)),K=A0.shaftK;
      if(!on){a.twist=0;a.T=a.Td=0;L.T=R.T=0;const Tc=this.couple(a,wl-wr,0);L.T=-Tc;R.T=Tc;continue}
      const inn=(mid?this.out+(a.i<s.axles.length/2?mid:-mid):this.out)/q;let TL=0,TR=0,T=0;
      if(!L.broke&&!R.broke){a.twist+=(inn-(wl+wr)/2)*H;T=2*K*a.twist+A0.shaftC*(inn-(wl+wr)/2);const Tc=this.couple(a,wl-wr,T);TL=T/2-Tc;TR=T/2+Tc}
      else if(L.broke&&R.broke){a.twist=0}
      else{const w=L.broke?R:L,ww=L.broke?wr:wl,cap=this.lockCap(a,0);a.twist+=(inn-ww)*H;T=K*a.twist+A0.shaftC*(inn-ww);if(Math.abs(T)>cap){T=clamp(T,-cap,cap);a.twist=T/K}if(L.broke)TR=T;else TL=T}
      L.T=TL;R.T=TR;a.T=T;const Td=a.Td=T/q;load+=Td+(a.pull||0)/q;
      // both shafts pull on the one ring gear. Put stronger shafts in it and this is what's next
      if(A0.ring){const r=Math.abs(T)/A0.ring;a.strain=r;if(r>1){a.chew=(a.chew||0)+(r-1)*H;if(a.chew>.016){a.strip=true;a.chew=a.twist=0;s.events.push(['ring',a])}}else if(a.chew>0)a.chew=Math.max(0,a.chew-H*.02)}
      for(const w of a.w){const c=Math.min(1,Math.abs(w.steer)/.6),j=A0.joint?A0.joint*(1-A0.loss*c):A0.shaft*(1-.35*c),lim=Math.min(A0.shaft,j),t=Math.abs(w.T)/lim;w.stress=t;if(t>1&&!w.broke){w.snap=(w.snap||0)+(t-1)*H;if(w.snap>.018){w.broke=true;w.how=A0.joint&&j<A0.shaft?'joint':'shaft';a.twist=0;s.events.push(['snap',w])}}else w.snap=Math.max(0,(w.snap||0)-H*.02)}
      // torque reactions: the housing (or the frame) twists against the wheels, the frame against the driveshaft
      const b=a.solid?a.bodies[0]:(a.own||s).ch,S=b.R,F=s.ch.R;b.spin(-T*S[0],-T*S[3],-T*S[6]);if(a.solid||a.own){b.spin(-Td*F[2],-Td*F[5],-Td*F[8]);s.ch.spin(Td*F[2],Td*F[5],Td*F[8])}}
    this.load=load;this.shiftT=Math.max(0,this.shiftT-H);if(u.hold)this.strain(G,load);
    if(u.servo)return this.motor(c,G,load);
    const th=s.dead||this.off?0:c.throttle,rpmOut=this.out*G,w=this.we,idle=u.idle;this.wear(w);if(!(++this.tick&15))this.breathe(16*H);
    // spin the crank up and the whole truck leans the other way. The mounts take the sharp edges off it
    {const F=s.ch.R;this.rock+=(clamp((w-this.was)*u.J*HZ,-4e3,4e3)-this.rock)*H/.014;this.was=w;s.ch.spin(this.rock*F[2],this.rock*F[5],this.rock*F[8])}
    let T=s.dead?-u.drag*Math.tanh(w/5)*2:this.off?this.start(c,w):this.fire(c,w,th);
    // between gears the driver matches revs, so the next gear goes in without a lurch
    if(this.shiftT>0&&(!u.fluid||u.eased)&&!s.dead&&!this.off)T=clamp((Math.min(u.wR*.97,Math.max(idle,Math.abs(rpmOut)))-w)*u.J*16,-u.Tmax*2.5,u.Tmax*.9);
    if(!s.dead&&!this.off){const q=(Math.max(0,T+(T>0?u.drag*(.45+.75*w/u.wR)*th*.6:0))+u.drag*(.45+.75*w/u.wR)*(T>0||w<idle*1.25?1:0)+this.waste)*w/u.gain;s.burn+=q*H;this.gas+=(q/4.3e4-this.gas)*H*20}else this.gas=0;
    if(T>0)T*=u.eff[this.range]||.8;this.T=T;let cap;
    if(this.neutral||this.shiftT>0||this.lost&&this.empty)cap=0;
    else if(u.fluid){ // torque converter. Both sides are solved together, because a big motor at high rpm makes this stiffer than one step can follow
      const w1=Math.max(1,w),sr=rpmOut/w1,d=w1-rpmOut,full=u.fluid*w1*w1,g=sr<1?Math.min(3.2*u.fluid*w1,full/d):Math.min(6*u.fluid*w1,full/Math.max(1e-6,-d)),mul=sr<1?1+1.1*clamp(1-Math.max(0,sr)/.86,0,1):1,Jq=u.Jo+.004*G*G;
      const x=(w-rpmOut+T*H/u.J+G*load*H/Jq)/(1+g*H*(1/u.J+mul*G*G/Jq)),pump=g*x;
      this.we+=(T-pump)*H/u.J;this.out+=(pump*mul*G-load)*H/Jq;this.guard();return this.autoShift(c)}
    else if(this.off)cap=this.crank>0?0:u.clutch; // it died in gear, and that holds it. The clutch is in while it's cranking
    else{ // taking off with your foot in it, you let it rev before you let it bite
      this.bite+=((this.slipping?.5*clamp((th-.35)/.6,0,1):0)-this.bite)*H*8;const stall=idle*.55,at=.72+this.bite;cap=w<stall||s.dead?0:c.brake>.25&&rpmOut<idle*1.15&&th<.05?0:rpmOut>idle*(at+.1)?u.clutch:u.clutch*clamp((w-this.rip-idle*at)/(idle*.55)*(u.grab||1),0,1)*(th>.02||c.brake<.05?1:.3);if(u.cook)cap*=this.cooked(cap,w-rpmOut);if(!s.dead&&!this.auto)cap=this.pedal(c,cap,w,rpmOut)}
    const Jt=u.J*G*G+u.Jo;
    if(!this.slipping&&cap>0){const acc=(T*G-load)/Jt,need=T-u.J*acc*G;if(Math.abs(need)>cap)this.slipping=true;else{this.out+=acc*H;this.we=this.out*G;this.guard();return this.autoShift(c)}}
    if(cap<=0)this.slipping=true;
    const d=w-rpmOut,Tc=cap*Math.sign(d);this.we+=(T-Tc)*H/u.J;this.out+=(Tc*G-load)*H/u.Jo;
    if(cap>0&&(this.we-this.out*G)*d<=0){const Jg=u.Jo/(G*G),m=(u.J*this.we+Jg*this.out*G)/(u.J+Jg);this.we=m;this.out=m/G;this.slipping=false}
    this.guard();this.autoShift(c)}
  /* ---------- a center diff ----------
     For one that's always in all wheel drive. The front and the back get half each, the same way one open diff gives both its tires half, so whichever end turns easier sets how much there is for both of them.
     All that holds it is a little friction. It gets worked out along with the shafts, since they'd ring if it came a step late: how fast does each end have to turn for both to push back the same? Comes back
     as how much faster the front's going than the middle of the two. F, B: each end's push is a + b times how fast it's turning */
  middle(){const s=this.sim,n=s.axles.length/2,O=this.out,keep=10+.06*Math.abs(this.load||0);let d=0;
    for(let go=0;go<3;go++){let Fa=0,Fb=0,Ba=0,Bb=0,held=false;
      for(const a of this.ax){const A0=a.a,q=A0.gear,[L,R]=a.w;if(a.on===false||a.front===false||a.strip||a.cut||L.broke&&R.broke)continue;const f=a.i<n,fl=w=>s.relSpin(w)+(a.solid?0:this.frameSpin(w)),one=L.broke||R.broke,K=one?A0.shaftK:2*A0.shaftK,at=one?fl(L.broke?R:L):(fl(L)+fl(R))/2,k=K*H+A0.shaftC;let x=(K*a.twist-k*at)/q,y=k/q/q;
        // with one shaft broken, that end's diff only has its own friction to push with
        if(one){const top=this.lockCap(a,0)/q,t=x+y*(O+(f?d:-d));if(Math.abs(t)>top){x=Math.sign(t)*top;y=0;held=true}}
        if(f){Fa+=x;Fb+=y}else{Ba+=x;Bb+=y}}
      const D=Fa+Fb*O-Ba-Bb*O,was=d;d=Math.abs(D)<=keep||Fb+Bb<1e-9?0:-(D-Math.sign(D)*keep)/(Fb+Bb);if(!held&&!go||Math.abs(d-was)<1e-6)break}
    return Number.isFinite(d)?d:0}
  /* a clutch that's slipping turns all of it into heat. About a minute of that and you can smell it. Two and it won't hold. warm: 1 is when you'd notice, 2 is burnt */
  cooked(cap,d){if(this.slipping&&this.shiftT<=0)this.warm+=Math.min(cap,Math.abs(this.T)+40)*Math.abs(d)*H/(4.2e5*this.u.cook);this.warm=Math.min(2.6,this.warm*(1-H/70));if(this.warm>1&&!this.smelt){this.smelt=true;this.sim.events.push(['clutch',this])}else if(this.warm<.6)this.smelt=false;if(this.warm>2&&!this.lost?.c){(this.lost??={}).c=true;this.sim.events.push(['burnt',this])}return this.lost?.c?.38:1-.35*clamp(this.warm-1,0,1)}
  /* ---------- the motor itself ----------
     What it does in between the numbers on its spec sheet: how it gets its air, what it does when it can't, when it quits, and what comes out the back. u.lungs (rigs.js) is what's in it */

  /* how much of its best it can do right now, 0 to 1. ask: how far your foot's down.
     A gas motor burns whatever air it can get, so thin air or a turbo that's still asleep costs it just that much. A diesel gets its fuel first and finds out about the air after. There's nearly always enough air
     to burn most of it, so it pulls before the boost shows up, and whatever it can't burn goes out the back black. keep: write down how rich it was, for the smoke */
  burns(ask,keep){const k=this.u.lungs,thin=this.sim.thin,B=.95*this.full/14.7,need=1+B,got=this.u.lag?thin+Math.min(.95*this.psi/14.7,B):need*thin;if(!k.D){if(keep){this.fed=ask;this.rich=1}return ask*got/need}
    const f=Math.min(ask,k.stop*got/(k.rich*need)),r=f*k.rich*need/got;if(keep){this.fed=f;this.rich=r}return LIT(r)/LIT(k.rich)*got/need}
  // th: your foot. What comes out is what's left for the wheels, in Nm
  fire(c,w,th){const u=this.u,s=this.sim,k=u.lungs,idle=u.idle,x=w/u.wR,n=u.cyl||8,rub=u.drag*(.45+.75*x),full=this.dyno(w);let go;
    // a turbo only spins up on exhaust, so it takes a second to build, and the harder the motor's already working the quicker it goes. Off the gas it dumps
    if(u.lag){const want=this.full*clamp(th*1.25-.12,0,1);this.psi+=(want-this.psi)*(1-Math.exp(-H/(want>this.psi?u.lag*(1.55-1.15*Math.min(1,x)):.16)))}
    // a throttle plate takes a moment to fill up what's behind it, longer the slower it's turning. A diesel hasn't got one. What it's got is a governor, and that eases the fuel off as it gets to the top instead of cutting it
    if(k.D){const lid=clamp((1.03-x)/(k.rail?.04:.07),0,1);this.air=th;this.limit=lid<.5;go=this.burns(Math.min(th,lid),true)}
    else{this.air+=(th-this.air)*Math.min(1,H*(3+w*k.snap));this.limit=w>u.wR?true:w<u.wR*.965?false:this.limit;go=this.burns(this.limit?0:this.air,true)}
    // slower than it idles, it's hardly a motor at all
    const alive=w<idle*.8?clamp((w/idle-.3)/.5,0,1):1,fit=s.hot*this.well*(1-this.miss)*alive;let T=go*full*fit;this.foot=th;this.waste=k.D?Math.max(0,this.fed-go)*full:.4*this.flood*go*full;if(this.limit&&!k.D)T=-u.drag;
    // every push is one cylinder. Turning fast they blur together. Down at the bottom you can feel each one, and at any speed you can feel the ones that aren't there.
    // rip: how much of its speed right now is only that, so your foot on the clutch doesn't chase it
    this.beat=(this.beat+w*H*n/2)%(6.2831853*n);const slow=clamp((idle*1.45-w)/(idle*.6),0,1),gone=(this.bent+.8*this.blown)/n+.5*this.miss;this.rip=0;if(slow){const a=T*slow*Math.min(1.2,3.6/n);T+=a*Math.sin(this.beat);this.rip-=a*Math.cos(this.beat)/(u.J*Math.max(w,20)*n/2)}if(gone){const a=1.3*Math.min(.6,gone)*(go*full+rub);T-=a*Math.cos(this.beat/n);this.rip-=a*Math.sin(this.beat/n)/(u.J*Math.max(w,20)/2)}
    // keeping itself running. It idles up cold, it hunts with a big cam in it, and it feels the winch
    const cold=clamp((70-s.temp)/50,0,1),want=idle*(1+.3*cold)*(1+.045*k.lope*(.6*Math.sin(s.time*11.3)+.4*Math.sin(s.time*7.1+1)));T+=clamp((want-w)*u.gov,0,u.Tmax*k.idles+rub)*this.well*(1-.7*this.miss)*alive;if(!alive)this.quit('lug');
    T-=rub*(1-th*.6)*Math.tanh(w/8);if(u.fan)T-=u.fan*x*x;if(s.winch.on&&c.reel)T-=Math.min(u.Tmax*.14,3200*(.35+.65*clamp(s.winch.T/(s.P.winch||1),0,1))/Math.max(w,60));
    // foot off, and the wheels are turning it: now it's an air pump, and it holds you back
    return T-k.vac*(1-this.air)*clamp((w-idle*1.05)/(idle*.65),0,1)*(.75+.35*x)}
  // the head gasket lets go, and some of the coolant leaves with it
  pop(){this.blown=1;this.sim.cool=Math.min(this.sim.cool,.86);this.sim.events.push(['gasket',this])}
  // it quit. why: lug, flood, over
  quit(why){if(this.off||this.sim.dead||this.u.servo)return;this.off=why;this.crank=0;this.hush=.45;this.sim.events.push(['stall',this,why])}
  // touch the gas and the starter turns it over until it catches. One that's full of gas takes a while. One the wheels are already turning catches by itself. Stopped in gear, it holds the truck like a brake, up to a point
  start(c,w){const u=this.u,s=this.sim,D=u.lungs.D;this.waste=this.air=this.foot=0;this.psi*=1-H*6;this.hush=Math.max(0,this.hush-H);const up=s.ch.R[4]>.3&&!this.hush,damp=!D&&s.spark>.55,roll=up&&!damp&&this.flood<.8&&!this.crank&&!this.slipping&&!this.neutral&&w>u.idle*.6;
    if(roll||up&&(this.crank>0||c.throttle>.05)){if(!this.crank&&!roll)s.events.push(['crank',this]);this.crank+=H;/* it'll turn over all day with a wet spark. It won't start */if(damp&&this.crank>1.7){this.crank=0;this.hush=1.1;return 0}if(roll||!damp&&this.crank>(D?.95:.62)*(1+2*this.flood)){this.off='';this.crank=this.born=0;s.events.push(['fires',this]);this.we=Math.max(this.we,u.idle*.95);return u.Tmax*.3}return clamp((24-w)*u.J*40,0,u.Tmax*.4)}
    return-u.drag*2.4*Math.tanh((this.slipping?w:this.out*this.G)/3)}
  /* your left foot, when you're the one shifting. Taking off and stopping, it's slipped for you. Once it's hooked up it stays hooked up, so too tall a gear lugs, and if a ledge stops the wheels short
     the motor's dead before the clutch is in */
  pedal(c,cap,w,out){const idle=this.u.idle;if(this.slipping||c.brake>.25&&c.throttle<.05){this.grip=0;return cap}if(out>idle*.55)this.grip=Math.min(.56,this.grip+H);else if(this.grip>.4){this.grip-=H;if(w<idle*.4)this.quit('lug')}else this.grip=0;return this.grip>.4?this.u.clutch:cap}
  /* sixty times a second: gas, oil and water getting to where they shouldn't be, and what that looks like out the back.
     puff: square meters of shadow a second (how much light it stops, spread out thin), for each kind of smoke. flow: cubic meters of exhaust a second. hot: how many times hotter than outside, less one */
  breathe(dt){const u=this.u,s=this.sim,k=u.lungs,up=s.ch.R[4],on=!s.dead&&!this.off,n=u.cyl||8,top=s.P.rad?.boil||121,p=this.puff;this.born+=dt;
    // the higher up you are, the less there is to breathe. The world says how far above the sea it starts
    if(s.world.sea!=null)s.thin=Math.pow(1-2.25577e-5*clamp(s.world.sea+s.ch.x[1],0,6e3),4.256)*Math.sqrt(289/(273+s.amb));
    // a carburetor's a cup of gas with a lid on it. Lean it over far enough and it pours
    if(k.tilt){const o=clamp((Math.acos(clamp(up,-1,1))*57.3-k.tilt)/12,0,1),to=o*o*(3-2*o);this.flood+=(to-this.flood)*dt*(to>this.flood?on?1:.3:.5);if(on&&this.flood>.93&&this.foot<.2)this.quit('flood')}
    // on its lid the oil runs up into the cylinders, and it'll burn every bit of that when it's back on its wheels
    if(up<.3){s.oily=Math.min(45,s.oily+dt*(up<-.1?14:3));if(up<-.1){this.over+=dt;if(on&&this.over>1.6)this.quit('over')}}else this.over=0;
    // the last of the tank comes in gulps
    const last=s.had<Infinity?clamp((1-s.burn/s.had)/.005,0,1):1,f=clamp((this.flood-.2)/.8,0,1),gulp=last<1&&Math.sin(s.time*9)+Math.sin(s.time*5.3)>1.2*last?.8:0;const wet=k.D?0:clamp((s.spark-.35)/.6,0,1);this.miss=on?Math.max(.6*f*f*(3-2*f),gulp,wet*wet*(3-2*wet)*(.66+.2*Math.sin(s.time*13)*Math.sin(s.time*5.3))):0;
    // it'll boil for a while and forgive you. Keep it there and the head moves, and then it's drinking its own coolant
    if(on&&s.temp>top){this.cook+=dt*clamp((s.temp-top)/5,.15,1.6);if(this.cook>k.seal*.55&&!this.told){this.told=true;s.events.push(['cooking',this])}if(this.cook>k.seal&&this.blown<1)this.pop()}else{this.cook=Math.max(0,this.cook-dt*.25);if(!this.cook)this.told=false}
    if(on&&this.blown>.5)s.cool=Math.min(s.cool,Math.max(.24,s.cool-dt*.0021));
    if(!on||this.born<0){for(const q in p)p[q]*=Math.exp(-dt*(q==='hot'?.05:5));return}
    // fuel, in grams a second, and how much of the motor's working
    const g=this.gas,x=w=>clamp(w,0,1),load=x(g*4.3e4*u.gain/u.Pmax),oil=Math.min(1.5,s.oily/5);s.oily=Math.max(0,s.oily-oil*dt);const dead=this.bent/n,wake=Math.exp(-this.born/.45);
    // soot: nothing to speak of until the fuel's using most of the air, and then a lot. One gram blocks nearly nine square meters. An old truck from the lot throws a little gray puff when you stomp it. One with the pump turned up throws a black one
    const z=k.D?x((this.rich-.42)/1.1):0;p.soot=g*(k.D?.12*Math.pow(z,2.1)*(this.fed>.04?1:.3)+.035*wake:.02*f*(s.ch.R[5]<-.2?.2:1))*8.7;
    p.oil=(oil+(this.bent?.05+.05*this.bent:0)*(.4+w_(this.we,u))+.10*x((s.temp-top+3)/8))*1.2;p.raw=(k.D?g*(dead*.45+.05*wake)+.10*wake:g*dead*.10)*2.1;
    p.steam=this.blown*(.42+(1.25+3.8*load)*w_(this.we,u))+(s.soaked>.5?.06:0);const c=x((12-s.amb)/20);p.fog=g*1.25*c*c*(3-2*c);
    p.flow=k.L*5e-4*(this.we/6.2832)*.88*(k.D?s.thin+.95*this.psi/14.7:Math.max(.28,this.air)*(s.thin+.95*(u.lag?this.psi:0)/14.7))*(1.35+1.15*load);p.hot=.35+1.15*load}
  guard(){if(this.we<0)this.we=0;if(!Number.isFinite(this.out))this.out=0;if(!Number.isFinite(this.we))this.we=this.u.idle}
  // electric and hydraulic drive: full torque from a stop, and letting off holds the rig still
  motor(c,G,load){const u=this.u,s=this.sim,wm=this.out*G,av=this.torqueAt(wm)*s.hot,J=u.J*G*G+u.Jo,dead=s.dead;let T;this.we=Math.abs(wm);
    if(u.servo==='hydro'){const want=c.throttle*u.wR;T=clamp((want-wm)*u.kp,-av,av)}
    else{T=c.throttle>.02?c.throttle*av*(1-clamp((Math.abs(wm)-u.wR*.96)/(u.wR*.04),0,1)):clamp(-wm*u.kp,-av*.8,av*.8)}
    if(dead||this.neutral)T=0;if(c.brake>.4&&c.throttle<.05)T*=.3;{const q=T*wm;s.burn+=((q>0?q/u.gain:q*.7*u.gain)+u.Pmax*.05*(T/u.Tmax)**2/u.gain+u.house)*H} // slowing down puts some back
    T*=.92;this.T=T;this.out+=(T*G-load)*H/J;this.guard();this.autoShift(c)}
  frameSpin(w){const f=w.b,c=(w.ax.own||this.sim).ch,a=w.a;return(f.w[0]-c.w[0])*a[0]+(f.w[1]-c.w[1])*a[1]+(f.w[2]-c.w[2])*a[2]}
  lockCap(a,T){const d=a.a.diff;if(a.locked)return d==='auto'?(Math.abs(T)>120||Math.abs(this.sim.steer)<.12?1e5:220):1e5;return d==='lsd'?160+.32*Math.abs(T):25+.02*Math.abs(T)}
  couple(a,d,T){const cap=this.lockCap(a,T);return slip(a.cu,d,a.a.shaftK/2,a.a.shaftC/2,cap)}
  autoShift(c){if(this.off)return;/* a gear with no teeth on it isn't one you'd leave it in */if(this.lost?.[this.gear]&&!this.reverse&&this.auto){const N=this.u.gears.length;for(let g=1;g<=N;g++)if(!this.lost[g]&&(g>this.gear||g===N)){this.gear=g;this.shiftT=.22;break}}if(!this.auto||this.u.gears.length<2||this.shiftT>0)return;this.wait-=H;if(this.wait>0||this.reverse)return;const u=this.u,g=this.gear,r=this.we/u.wR;
    // the wheels are turning the motor faster than it should go, down a hill. Holding it back only goes so far
    if(g<u.gears.length&&r>.985&&c.throttle<.2&&(u.fluid||!this.slipping)){this.shift(1);this.wait=.5}
    else if(g<u.gears.length&&r>(c.throttle>.7?.86:.62)&&(u.fluid||!this.slipping)&&this.ready(c)){this.shift(1);this.wait=.9}else if(g>1&&(this.we<Math.max(u.idle*1.35,u.wR*(c.throttle>.6?.42:.26))||u.eased&&Math.abs(this.out*this.G)<u.idle)){this.shift(-1);this.wait=.5}}
  // is the next gear up a good idea? Judged by ground speed, so wheelspin doesn't fool it
  ready(c){const u=this.u,s=this.sim,g=this.gear,ch=s.ch,A=this.ax[0].a,v=Math.abs(ch.v[0]*ch.R[2]+ch.v[1]*ch.R[5]+ch.v[2]*ch.R[8]),G=u.gears[g]*u.cases[this.range]*A.gear,nose=ch.R[5];
    // nothing under the belts but water: they go by how hard the belts are to pull through it
    if(s.P.boat&&A.wheel.belt?.long&&s.all.wheels.every(w=>w.N<1)){let n=0;for(const a of this.ax)for(const w of a.w)n+=s.churn(w);return n/(G*.85)<this.torqueAt(this.we*u.gears[g]/u.gears[g-1])*.85}
    if(v/(A.wheel.belt?.drive||A.wheel.R)*G<Math.max(u.idle*1.5,u.wR*.3))return false;
    if(nose<-.09&&(c.want!=null?c.want<v*1.05:c.throttle<.35))return false; // heading down with a light foot: stay low and let the engine hold it back
    let rr=0,n=0;for(const a of this.ax)for(const w of a.w){rr+=s.drag[w.surf];n++}
    const need=((s.P.total+(s.P.rear?s.P.rear.total:0))*GRAV*(Math.max(0,nose)+rr/n)+s.P.air*v*v)*(A.wheel.belt?.drive||A.wheel.R)/(G*.85*s.units.length);return need<this.torqueAt(this.we*u.gears[g]/u.gears[g-1])*.85} // heading up: only if that gear could carry it, or it would hunt
}

/* ---------- tracks as long as the rig ----------
   One belt down each side, around a sprocket at one end and an idler at the other, with a row of road wheels in between holding everything up. The belt's what touches, so it feels for the ground at spots all
   the way around its outside, and every spot hands its load to the wheels on either side of it. Between two wheels there's only the belt being tight, so that part's soft.
   It grips in patches, one under each wheel. In a turn the front of a long track slides one way while the back slides the other, and that's most of the work of turning it. Nothing here adds that on. It
   comes out of the patches.
   The rest of the game counts wheels, so each belt answers as two, its front end and its back end. They always turn together.
   P.lanes: x (middle of the rig to the middle of a belt), wid, t (how thick), drive (the sprocket's radius), T (how tight), pitch (between road wheels), wrap (how far around the ends it feels), spots, and
   wheels, front to back: z, y, r, and for the ones on springs F0, k, cb, cr, fr, up, down, m. beam: when each side's wheels hang on a beam of their own */
const LN=132,lN=new Float64Array(LN),lP=new Float64Array(LN*3),lT=new Float64Array(LN*3),lB=new Float64Array(LN*3),lM=new Float64Array(LN*3),lF=new Float64Array(LN),lX=new Float64Array(LN),lJ=new Int8Array(LN),lZ=new Int8Array(LN);
const ZN=12,zAll=new Float64Array(ZN*14),[zN,zC,zL,zB,zR,zS,zQ,zX,zP,zMx,zMy,zMz,zD,zTop]=Array.from({length:14},(_,i)=>zAll.subarray(i*ZN,i*ZN+ZN)),zSf=new Int8Array(ZN);
Object.assign(Sim.prototype,{
  lay(P){const K=P.lanes,G=K.beam,on=[],last=P.axles.length-1;if(P.levers)this.lv={u:0,J:0,t:62};
    if(P.rear){this.cart=new Sim(P.rear,this.world);this.cart.after=this;this.ball.on=true;for(const a of this.cart.axles)a.own=this.cart}
    for(const q of[1,-1]){if(!G){on.push(this.ch);continue}const b=new Body(G.m,G.I),l=[];b.home=[q*K.x,G.y,G.z];b.axle=P.axles[0];this.cars.push(b);on.push(b);
      for(const p of G.links){const A0=[q*p.A[0],p.A[1],p.A[2]],B0=[q*p.B[0],p.B[1],p.B[2]];l.push({A:A0,b,B:B0,L:Math.hypot(b.home[0]+B0[0]-A0[0],b.home[1]+B0[1]-A0[1],b.home[2]+B0[2]-A0[2]),k:p.k,c:0,F:0,ax:0,slack:0,soft:0})}this.links.push(...l);this.settleLinks(b,l)}
    P.axles.forEach((a,i)=>{const s=a.susp,ax={a,i,solid:false,w:[],sp:[],twist:0,cu:{u:0},locked:a.diff==='welded'||a.diff==='spool'||a.diff==='auto',front:a.driven,T:0,bodies:G?on.slice():[],pts:[]};
      [1,-1].forEach((q,h)=>{const b=on[h],w={b,ax,l:G?[0,a.y-G.y,a.z-G.z]:[q*K.x,a.y,a.z],side:q,om:0,uL:0,uB:0,N:0,defl:0,n:[0,1,0],slip:0,air:0,surf:0,steer:0,T:0,broke:false,brake:{u:0},flat:false,c:[0,0,0],a:[1,0,0],roll:0,mudT:0,load:0,Tg:0,foot:{t:0,x:0,z:0,fx:0,fz:1,L:0,w:0}};this.wheels.push(w);ax.w.push(w);
        if(G){const l=[-q*G.in,G.up,G.at[i]],sp={b,l,y:b.home[1]+l[1],k:s.k,F0:s.F0,up:s.up,down:s.down,cb:s.cb,cr:s.cr,rise:s.rise??.6,bump:false,e:0,tie:0,fr:s.friction||0,fu:{u:0},s:0,v:0,F:0,ax,side:q};this.springs.push(sp);ax.sp.push(sp)}});this.axles.push(ax)});
    const n=K.wheels.length,o=G?[G.y,G.z]:[0,0],f=()=>new Float64Array(n);
    this.lanes=on.map((b,h)=>{const L={b,x:G?0:(h?-1:1)*K.x,Q:K.wheels.map(w=>({...w,y:w.y-o[0],z:w.z-o[1]})),ws:[this.axles[0].w[h],this.axles[last].w[h]],s:f(),v:f(),F:f(),uL:f(),uB:f(),nz:f(),ny:f(),z0:f(),y0:f(),len:f(),pull:0,fu:K.wheels.map(()=>({u:0})),at:new Float64Array(K.spots.length*3).fill(-1),nap:new Uint8Array(K.spots.length*3),on:new Uint8Array(K.spots.length*3)};for(const w of L.ws)w.lane=L;return L});this.cog=this.axles.find(a=>a.a.driven);if(P.rear)this.both={wheels:this.wheels.concat(this.cart.wheels),axles:this.axles.concat(this.cart.axles)}},
  // how high the rig has to sit so the lowest wheel's just touching
  perch(b){const K=this.P.lanes,g=this.world;let t=-1e9;for(const q of[1,-1])for(const w of K.wheels){b.at([q*K.x,w.y,w.z],A);t=Math.max(t,g.ground(A[0],A[2])+w.r+K.t-A[1])}return t},

  lane(w){const L=w.lane,f=L.ws[0],r=L.ws[1];if(w!==f)return;const K=this.P.lanes,b=L.b,S=b.R,X=b.x,g=this.world,Q=L.Q,n=Q.length,s=L.s,v=L.v,uL=L.uL,uB=L.uB,G=K.dig;
    if(f.tip==null||r.tip==null){f.tip=r.tip=0;s.fill(0);v.fill(0);uL.fill(0);uB.fill(0);L.pull=0;L.at.fill(-1);L.nap.fill(0);for(const q of L.fu)q.u=0}
    const om=(f.om+r.om)/2;f.om=r.om=om;r.roll=f.roll;
    const ax=S[0],ay=S[3],az=S[6],ux=S[1],uy=S[4],uz=S[7],px=S[2],py=S[5],pz=S[8],rel=om-(b.w[0]*ax+b.w[1]*ay+b.w[2]*az),run=rel*K.drive;
    for(const q of L.ws){q.a[0]=ax;q.a[1]=ay;q.a[2]=az;q.Tg=0;b.at(q.l,q.c)}
    // the bottom of the belt, now that the road wheels have moved: a straight run from each wheel to the next
    for(let j=0;j<n-1;j++){const F=Q[j],R=Q[j+1],ya=F.y+s[j],dz=R.z-F.z,dy=R.y+s[j+1]-ya,d=Math.sqrt(dz*dz+dy*dy),ez=dz/d,ey=dy/d,sb=(F.r-R.r)/d,cb=Math.sqrt(1-sb*sb),nz=-ey*cb+ez*sb,ny=ez*cb+ey*sb;L.nz[j]=nz;L.ny[j]=ny;L.z0[j]=F.z+(F.r+K.t)*nz;L.y0[j]=ya+(F.r+K.t)*ny;L.len[j]=d*cb}
    const fa=Math.atan2(L.nz[0],-L.ny[0]),ba=Math.atan2(L.nz[n-2],-L.ny[n-2]),fs=this.settles(f),rs=this.settles(r),zm=(Q[0].z+Q[n-1].z)/2;
    zAll.fill(0);let m=0;g.eye=this.span?this.from(Math.max(f.c[1],r.c[1]),X[0],X[2]):1e9;
    /* most of the belt is nowhere near the ground, and it can't get there in one step. So a spot that's clear of it takes a nap, for as long as it would take to get there or to go the width of your thumb */
    const at=L.at,nap=L.nap,on=L.on;let bump=0;for(let j=0;j<n;j++)bump=Math.max(bump,Math.abs(v[j]));const X0=X[0],X1=X[1],X2=X[2],V0=b.v[0],V1=b.v[1],V2=b.v[2],w0=b.w[0],w1=b.w[1],w2=b.w[2],vm=Math.sqrt(V0*V0+V1*V1+V2*V2),wm=Math.sqrt(w0*w0+w1*w1+w2*w2),gripB=this.gripB,dragB=this.dragB,wide=K.wid,near=1/(H*(vm*2.5+wm*5+bump+1)),most=Math.min(12,.02/(H*(vm+wm*1.5+.1)))|0;let si=-3;
    if(Math.min(f.c[1],r.c[1])-K.far<g.top)for(const p of K.spots){si+=3;if(nap[si]&&nap[si+1]&&nap[si+2]){nap[si]--;nap[si+1]--;nap[si+2]--;continue}const j=p.j,e=p.f;let nz,ny,z,y,z_,J=j,fr=e;
      if(j<0){const a=fa+(K.wrap-fa)*e;nz=Math.sin(a);ny=-Math.cos(a);z=Q[0].z+(Q[0].r+K.t)*nz;y=Q[0].y+(Q[0].r+K.t)*ny;z_=J=fr=0}
      else if(j===n-1){const a=ba-(K.wrap+ba)*e;nz=Math.sin(a);ny=-Math.cos(a);z=Q[j].z+(Q[j].r+K.t)*nz;y=Q[j].y+(Q[j].r+K.t)*ny;z_=j;J=n-2;fr=1}
      else{nz=L.nz[j];ny=L.ny[j];const q=e*L.len[j];z=L.z0[j]+q*ny;y=L.y0[j]-q*nz;z_=e<.5?j:j+1}
      // rx: straight out of the belt. tx: the way it moves there when you're rolling forward
      const rx=px*nz+ux*ny,ry=py*nz+uy*ny,rz=pz*nz+uz*ny,Tx=px*ny-ux*nz,Ty=py*ny-uy*nz,Tz=pz*ny-uz*nz,fore=z>zm,sk=fore?fs:rs,G_=(fore?f:r).bed||g,vs=(1-fr)*v[J]+fr*v[J+1],bx=X0+ax*L.x+ux*y+px*z-rx*G,by=X1+ay*L.x+uy*y+py*z-ry*G,bz=X2+az*L.x+uz*y+pz*z-rz*G;
      for(let i=0;i<3;i++){const k=si+i;if(nap[k]){nap[k]--;continue}const xo=ROWS[i]*wide,ox=bx+ax*xo,oy=by+ay*xo,oz=bz+az*xo,fresh=at[k]<0;
        // out along the spot from inside the belt to where the dirt is, starting from where it was last time. G is the outside of the belt
        let lo=0,hi=G,t=fresh?G:at[k],edge=false,h=0,gx=0,gz=0;
        for(let q=0;q<6;q++){h=oy+ry*t-G_.ground(ox+rx*t,oz+rz*t)+sk;gx=G_.gx;gz=G_.gz;if(t===G){if(h>=0){lo=9;break}edge=true}if(h<4e-4&&h>-4e-4)break;if(h<0)hi=t;else lo=t;const df=ry-gx*rx-gz*rz;t=df<-.05?t-h/df:(lo+hi)/2;if(t>=G&&!edge)t=G;else if(!(t>lo&&t<hi))t=(lo+hi)/2}
        if(lo>1){at[k]=-1;nap[k]=Math.min(most,h*near);continue}at[k]=t;const il=1/Math.sqrt(1+gx*gx+gz*gz),mx=-gx*il,my=il,mz=-gz*il,cphi=Math.max(.35,-(rx*mx+ry*my+rz*mz)),d=G-t,qx=ox+rx*t,qy=oy+ry*t,qz=oz+rz*t,ex=qx-X0,ey=qy-X1,ez=qz-X2,e0=V0+w1*ez-w2*ey+ux*vs,e1=V1+w2*ex-w0*ez+uy*vs,e2=V2+w0*ey-w1*ex+uz*vs;
        let Fn=p.k*d-p.c*(e0*mx+e1*my+e2*mz)/cphi;if(d>.05)Fn+=p.k*p.h*(d-.05);Fn/=cphi;if(Fn<=0)continue;
        const tn=Tx*mx+Ty*my+Tz*mz;let tx=Tx-tn*mx,ty=Ty-tn*my,tz=Tz-tn*mz;const tl=Math.sqrt(tx*tx+ty*ty+tz*tz);if(tl<.02)continue;tx/=tl;ty/=tl;tz/=tl;const lx=ty*mz-tz*my,ly=tz*mx-tx*mz,lz=tx*my-ty*mx,c=m*3;
        // what it's standing on doesn't change in four thousandths of a second
        if(fresh||(k+this._n&3)===0)on[k]=G_.surface(qx,qz);const sid=on[k];lN[m]=Fn;lP[c]=qx;lP[c+1]=qy;lP[c+2]=qz;lT[c]=tx;lT[c+1]=ty;lT[c+2]=tz;lB[c]=lx;lB[c+1]=ly;lB[c+2]=lz;lM[c]=mx;lM[c+1]=my;lM[c+2]=mz;lJ[m]=J;lF[m]=fr;lX[m]=xo;lZ[m]=z_;m++;
        zN[z_]+=Fn;zC[z_]+=Fn*gripB[sid];zR[z_]+=Fn*dragB[sid];zL[z_]+=Fn*(e0*tx+e1*ty+e2*tz+run);zB[z_]+=Fn*(e0*lx+e1*ly+e2*lz);zMx[z_]+=Fn*mx;zMy[z_]+=Fn*my;zMz[z_]+=Fn*mz;if(d>zD[z_])zD[z_]=d;if(Fn>zTop[z_]){zTop[z_]=Fn;zSf[z_]=sid}}}
    /* grip, a patch at a time. The belt carries whatever it's been stretched back with it to the next patch, and the first one in line gets fresh belt. That's why a track that's only just slipping still pulls
       hardest at the back */
    const go=Math.min(.5,Math.abs(run)*H/K.pitch);if(run>0)for(let j=n-1;j>=0;j--){uL[j]+=go*((j?uL[j-1]:0)-uL[j]);uB[j]+=go*((j?uB[j-1]:0)-uB[j])}else for(let j=0;j<n;j++){uL[j]+=go*((j<n-1?uL[j+1]:0)-uL[j]);uB[j]+=go*((j<n-1?uB[j+1]:0)-uB[j])}
    let FL=0,rr=0;const kL=K.kz,kB=K.kz*.8,cz=K.cz,half=n>>1;for(const q of L.ws)q.N=q.cap=q.fL=q.fB=q.slip=q.defl=q.uL=q.uB=0;
    for(let j=0;j<n;j++){const N=zN[j];if(N<1){uL[j]=uB[j]=0;zL[j]=zB[j]=0;continue}const q=j<half?f:r,iN=1/N,vL=zL[j]*iN,vB=zB[j]*iN,sp=Math.sqrt(vL*vL+vB*vB);let cap=zC[j]*(.86+.14*Math.exp(-sp*sp*2.5));if(q.bed)cap*=q.hold;
      uL[j]+=vL*H;uB[j]+=vB*H;let fL=-(kL*uL[j]+cz*vL),fB=-(kB*uB[j]+cz*vB);const F=Math.sqrt(fL*fL+fB*fB);if(F>cap){const k=cap/F;fL*=k;fB*=k;const a=cap/kL,c=cap/kB;uL[j]=clamp(-(fL+cz*vL)/kL,-a,a);uB[j]=clamp(-(fB+cz*vB)/kB,-c,c)}
      FL+=fL;rr+=zR[j]*(q.bed?q.ease:1);zL[j]=fL*iN;zB[j]=fB*iN;if(N>zS[q===f?0:1]){zS[q===f?0:1]=N;q.surf=zSf[j];q.uL=uL[j];q.uB=uB[j]}q.N+=N;q.cap+=cap;q.fL+=fL;q.fB+=fB;q.slip+=N*sp;if(zD[j]>q.defl)q.defl=zD[j]}
    // what each spot pushes with. The up part goes through the road wheels it's between, everything else goes straight to whatever they hang on
    let Fx=0,Fy=0,Fz=0,tx=0,ty=0,tz=0;for(let i=0;i<m;i++){const c=i*3,z_=lZ[i],N=lN[i],a=zL[z_],e=zB[z_],J=lJ[i],k1=lF[i];let hx=N*(lT[c]*a+lB[c]*e+lM[c]),hy=N*(lT[c+1]*a+lB[c+1]*e+lM[c+1]),hz=N*(lT[c+2]*a+lB[c+2]*e+lM[c+2]);const up=hx*ux+hy*uy+hz*uz,a0=Q[J].k?up*(1-k1):0,a1=Q[J+1].k?up*k1:0,k=a0+a1;
      zQ[J]+=a0;zX[J]+=a0*lX[i];zQ[J+1]+=a1;zX[J+1]+=a1*lX[i];hx-=k*ux;hy-=k*uy;hz-=k*uz;const x=lP[c]-X0,y=lP[c+1]-X1,z=lP[c+2]-X2;Fx+=hx;Fy+=hy;Fz+=hz;tx+=y*hz-z*hy;ty+=z*hx-x*hz;tz+=x*hy-y*hx}
    // a tight belt pulls a wheel that's lower than its neighbors back up, and pulls the neighbors down. Pulling hard makes it tighter behind, and holding back makes it tighter in front
    const push=(xo,j,F)=>{const x=ax*(L.x+xo)+ux*Q[j].y+px*Q[j].z,y=ay*(L.x+xo)+uy*Q[j].y+py*Q[j].z,z=az*(L.x+xo)+uz*Q[j].y+pz*Q[j].z,hx=F*ux,hy=F*uy,hz=F*uz;Fx+=hx;Fy+=hy;Fz+=hz;tx+=y*hz-z*hy;ty+=z*hx-x*hz;tz+=x*hy-y*hx};
    const pull=L.pull+=(-FL-L.pull)*.02;let kink=0;for(let j=0;j<n-1;j++){const e=(j+.5)/(n-1),q=(K.T+(pull>0?pull*e:-pull*(1-e)))*(Q[j].y+s[j]-Q[j].r-Q[j+1].y-s[j+1]+Q[j+1].r)/L.len[j];zP[j]-=q;zP[j+1]+=q;kink+=q*(Q[j].z-Q[j+1].z)}
    // it pulls along its own length, so between them two wheels never turn the rig. This is the part that isn't up and down
    tx-=kink*ax;ty-=kink*ay;tz-=kink*az;
    for(let j=0;j<n;j++){const q=Q[j];if(!q.k){push(0,j,zP[j]);continue}const e=s[j];let F=Math.max(0,q.F0+q.k*e*(e>0?1+.6*e/q.up:1)+(v[j]>0?q.cb:q.cr)*v[j]);if(q.fr)F+=slip(L.fu[j],v[j],1.5e5,250,q.fr);const hi=s[j]-q.up,lo=-s[j]-q.down;if(hi>0)F+=Math.max(0,5e5*hi+1.2e7*hi*hi+4e3*v[j]);if(lo>0)F-=Math.max(0,2.4e5*lo-3e3*v[j]);
      L.F[j]=F;push(zQ[j]>1?clamp(zX[j]/zQ[j],-.4*K.wid,.4*K.wid):0,j,F);v[j]=clamp(v[j]+(zQ[j]+zP[j]-F)/q.m*H,-12,12);s[j]+=v[j]*H}
    // the sprocket gets what the belt's pulling, and the rig gets the rest of the twist
    const rub=rr*K.drive*Math.tanh(rel/.25),Tg=FL*K.drive-rub;b.f[0]+=Fx;b.f[1]+=Fy;b.f[2]+=Fz;b.spin(tx-Tg*ax,ty-Tg*ay,tz-Tg*az);f.Tg=r.Tg=Tg/2;
    for(const q of L.ws){const N=q.N;q.load+=(N-q.load)*.02;if(N<1){q.air+=H;q.slip=0;continue}q.air=0;q.slip/=N;let x=0,y=0,z=0;for(let j=q===f?0:half,e=q===f?half:n;j<e;j++){x+=zMx[j];y+=zMy[j];z+=zMz[j]}const l=1/Math.sqrt(x*x+y*y+z*z||1);q.n[0]=x*l;q.n[1]=y*l;q.n[2]=z*l}},

  /* Two levers and a differential that can't quite let go. Pull one and a band grabs a drum in there, and that side has to turn slower than the other by the same share, whatever the speed. The slow side
     never stops, both of them keep pulling, and it won't turn standing still. Whatever one side loses the other gets, through the gears, so the motor feels it.
     Pull it all the way and the drum stops, and it's all gears. Hold it part way and the drum's still going around in there with a band dragging on it, and that turns into heat in the oil.
     split: how much slower, and how much faster. With neither one pulled it's an open diff */
  levers(){const a=this.cog,[l,r]=a.w,P=this.P,K=P.lanes,st=this.steer/P.steerMax,e=this.lv;a.pull=0;if(Math.abs(st)<.02||l.broke||r.broke){e.u=0;return}
    const I=l.ax.a.wheel.I,W=(l.om+r.om)/2,T=slip(e,l.om-r.om+2*P.levers*st*W,6400*I,.25*I/H,P.total*GRAV*.62*K.drive*Math.min(1,.25+Math.abs(st))),q=2*P.levers*Math.abs(T);l.om-=T*H/I;r.om+=T*H/I;a.pull=q*Math.tanh(W*2);e.J+=q*Math.abs(W)*(1-Math.sign(T*st*W)*Math.abs(st))*H},
  // what it takes to turn one end of a belt in the water. It's going both ways at once in there, and most of what the motor puts in only stirs
  churn(w){const o=w.ax.a.wheel,v=w.om*o.belt.drive;return 35*o.wid*v*v*o.belt.drive},
  /* how hot that oil is, in celsius. The bands are what stop it too, so the brakes go in there as well, and so does what the gears waste. It's about 80 kilos of iron and oil's worth of heat to warm up, and only the wind cools it.
     Sixty five or so is about right. Past eighty you ought to let it rest */
  stew(dt){const e=this.lv,u=this.units[0],v=this.ch.v;let J=e.J;e.J=0;for(const w of this.cog.w)J+=Math.abs(this.kBrake*w.brake.u*this.relSpin(w))*dt;if(u&&!this.dead)J+=.035*Math.abs((u.T||0)*u.we)*dt;e.t+=(J-(14+2*Math.hypot(v[0],v[2]))*(e.t-this.amb)*dt)/82000},

  /* The joint in the middle. A pair of rams swing the back half around and that's all the steering there is. They only push as hard as the oil lets them, so a back half that's wedged against a stump
     stays wedged, and the pump's slower at an idle. It's free to nod and to roll, up to the stops, so all four tracks can stay down on ground that isn't flat */
  bend(t,b){const J=this.P.joint,c=this.ch,k=t.ch,R=c.R,S=k.R,ux=R[1],uy=R[4],uz=R[7],px=R[2],py=R[5],pz=R[8],lx=R[0],ly=R[3],lz=R[6],qx=S[2],qy=S[5],qz=S[8],wx=k.w[0]-c.w[0],wy=k.w[1]-c.w[1],wz=k.w[2]-c.w[2];
    const both=(x,y,z,T)=>{k.spin(T*x,T*y,T*z);c.spin(-T*x,-T*y,-T*z)},ang=b.ang=Math.atan2(qx*lx+qy*ly+qz*lz,qx*px+qy*py+qz*pz),w=wx*ux+wy*uy+wz*uz;let rev=0;for(const u of this.units)rev=Math.max(rev,this.dead?0:u.we/u.u.wR);
    // with the motor dead there's a little hand pump's worth left in it
    this.slew=J.rate*(this.dead?.25:clamp(.5+1.2*(rev-.17),.5,1));const e=ang+this.steer;if(Math.abs(e)>J.lag)this.steer=Math.sign(e)*J.lag-ang;const go=(this.steer-(b.was??this.steer))/H;b.was=this.steer;
    let T=clamp(-J.k*(ang+this.steer)-J.c*(w+clamp(go,-1,1)),-J.T,J.T);const o=Math.abs(ang)-J.yaw;if(o>0)T-=Math.sign(ang)*Math.min(9e4,o*5e5)+4e3*w;b.T=T;both(ux,uy,uz,T);
    const free=(x,y,z,a,lim,D,w,o=Math.abs(a)-lim)=>both(x,y,z,-D-(o>0?Math.sign(a)*Math.min(9e4,o*4e5)+5e3*w:0)),spin=(x,y,z)=>wx*x+wy*y+wz*z;
    b.roll=Math.asin(clamp(S[0]*ux+S[3]*uy+S[6]*uz,-1,1));b.nod=-Math.asin(clamp(qx*ux+qy*uy+qz*uz,-1,1));const wr=spin(px,py,pz),wn=spin(lx,ly,lz),D=J.cn*wn;free(px,py,pz,b.roll,J.roll,J.cr*wr,wr);
    // a cylinder of oil slows the nodding, or it would fold up in the middle every time you stopped hard. There's a valve in it that lets go at J.Tn.
    // going up, the two roofs meet before anything else runs out of room, and sooner when it's turned
    free(lx,ly,lz,b.nod,b.nod>0?J.near-J.less*Math.abs(ang):J.nod,D/Math.sqrt(1+(D/J.Tn)**2),wn)}
});
if(typeof module!=='undefined')module.exports={Sim,Drive,Body,SURF,TREAD,clamp,HZ,H};
