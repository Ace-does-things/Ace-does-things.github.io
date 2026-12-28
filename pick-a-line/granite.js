/* The high side: country nobody ever built a road into, and the few things up there that are more than a hill. A mine that goes clean through a ridge,
   a crack too wide to drive over, ledges, slabs, and fields of rock the size of the truck.
   All of it's still only numbers. A sheet says what's on it (brief.wild), and the ground gets worked out from that the way it always has.
   Everything here hangs off the one piece of country that asked for it, so every other map runs exactly the code it ran before. */
"use strict";
const BORE_={band:1.15,wall:6.5};
/* ---------- a mine ----------
   The hill stays whole on top. Under it there's a floor, two walls and a roof, and which one you get depends on how high up you're asking from, the same way a bridge works (see Feel).
   pts: the middle of the floor from one mouth to the other. w: half its width between the posts. h: floor to the bottom of a cap. y: how high the floor is at each mouth.
   gap: how far apart the timbers stand. bay: how far it opens out where it turns. stub: how far the old heading runs on past the corner */
class Bore{
  constructor({pts,y,w,h,gap=2.4,bay=2.7,stub=5}){Object.assign(this,{pts,w,h,gap,bay,stub,digs:[],nx:0,ny:-1,nz:0,s:0,v:0,k:0,out:false});this.y0=y[0];this.y1=y[1];let s=0;this.segs=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);this.segs.push({x:a[0],z:a[1],ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l,l,s,first:i===1,last:i===pts.length-1});s+=l}
    this.len=s;this.bays=pts.slice(1,-1).map((p,i)=>({x:p[0],z:p[1],r:bay,s:this.segs[i+1].s}));
    // a frame at the mouth, then one every so often. None where it opens out, there's nothing there to stand them on
    this.caps=[];for(const g of this.segs){const a=g.first?.14:bay+.3,b=g.last?g.l-.14:g.l-bay-.3,n=Math.max(1,Math.round((b-a)/gap));for(let i=0;i<=n;i++){const t=lerp(a,b,i/n);this.caps.push({g,t,s:g.s+t,h,x:g.x+g.ux*t,z:g.z+g.uz*t})}}
    this.lids=this.segs.map(g=>{const a=g.first?0:-bay,b=g.l+(g.last?0:Math.max(bay,stub)),m=(a+b)/2,k=(this.y1-this.y0)/s;return{bore:this,x:g.x+g.ux*m,z:g.z+g.uz*m,ux:g.ux,uz:g.uz,l:(b-a)/2,w:Math.max(w+BORE_.band-.2,bay+.6),y:this.y0+k*(g.s+m)+h+1.6,g:k}})}
  /* how far outside the open part a spot is, less than nothing if it's inside. Leaves how far along it is in s, how far off the middle in v, and out if it's past a mouth */
  look(x,z){let d=1e9;this.out=false;for(let i=0;i<this.segs.length;i++){const g=this.segs[i],a=x-g.x,b=z-g.z,t=a*g.ux+b*g.uz,v=a*g.uz-b*g.ux,u=Math.abs(v)-this.w,e=Math.max(g.first?-1e9:-t,g.last?-1e9:t-g.l-this.stub),c=u>0&&e>0?Math.sqrt(u*u+e*e):u>e?u:e;if(c<d){d=c;this.s=g.s+(t<0?0:t>g.l?g.l:t);this.v=v;this.k=i;this.t=t;this.out=g.first&&t<0||g.last&&t>g.l}}
    for(const c of this.bays){const e=Math.hypot(x-c.x,z-c.z)-c.r;if(e<d){d=e;this.s=c.s;this.k=-1;this.out=false}}return d}
  floor(s){let y=this.y0+(this.y1-this.y0)*s/this.len;for(const q of this.digs){const e=Math.abs(s-q.s);if(e<q.b)y-=q.a*(1-smooth(q.b*.55,q.b,e))}return y}
  // the floor, or the wall if you're over one. Nothing if there's only rock there
  under(C,x,z){const d=this.look(x,z);if(this.out||d>BORE_.band)return null;const y=this.floor(this.s)+.035*C.n(x*1.3,z*1.3)+.02*C.n(x*3.1+7,z*3.1);return d>0?y+Math.min(6.2,d*BORE_.wall):y}
  /* how far something at this spot is up into a cap or the rock over it. Leaves which way it gets pushed. Just over a cap's edge it's stopped, square on. Barely over, it scrapes under */
  over(x,y,z){const d=this.look(x,z);if(this.out||d>.5)return 0;const f=this.floor(this.s);if(y<f+this.h-.45)return 0;this.nx=this.nz=0;this.ny=-1;if(this.k>=0){const g=this.segs[this.k];let c=null,e=.14;for(const q of this.caps){if(q.g!==g)continue;const u=Math.abs(this.t-q.t);if(u<e){e=u;c=q}}
      if(c){const up=y-(f+c.h);if(up>0){const in_=.14-e;if(up<in_*1.25)return up;const m=this.t<c.t?-1:1;this.nx=g.ux*m;this.nz=g.uz*m;this.ny=0;return in_}return 0}}
    const up=y-(f+this.h+(this.k<0?.75:.27));return up>0?up:0}
  // the tires' own copy of the ground: how far down the mine is under the hill they'd otherwise be on
  dig(F,i0,j0,i1,j1){const C=F.C;for(const d of this.lids){const r=Math.abs(d.ux)*d.l+Math.abs(d.uz)*d.w+.3,q=Math.abs(d.uz)*d.l+Math.abs(d.ux)*d.w+.3,a=Math.max(i0,Math.floor((d.x-r)*8)),b=Math.min(i1,Math.ceil((d.x+r)*8)),c=Math.max(j0,Math.floor((d.z-q)*8)),e=Math.min(j1,Math.ceil((d.z+q)*8));for(let j=c;j<e;j++)for(let i=a;i<b;i++){const x=i/8,z=j/8,u=x-d.x,v=z-d.z;if(Math.abs(u*d.ux+v*d.uz)>d.l+.25||Math.abs(u*d.uz-v*d.ux)>d.w+.25)continue;const y=this.under(C,x,z);if(y==null)continue;const k=(i&511)|((j&511)<<9),h=F.f[k]-y;F.lid[k]=h>0?h:0}}}
  // is somebody this high up, here, in the mine and not on the hill
  has(x,y,z){return this.look(x,z)<.6&&!this.out&&y<this.floor(this.s)+this.h+1.2}
  /* where it comes out: the first place along that line with enough hill over it. a and b are the flat spots outside, c is the corner, if it has one */
  static through(C,{a,b,c,w=1.17,h=1.88,over=1.75,...o}){const L=C.land,mid=c?[c]:[],P=[a,...mid,b],mouth=(p,q,y)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let t=6;t<l-14;t+=.5){const x=lerp(p[0],q[0],t/l),z=lerp(p[1],q[1],t/l);if(L.soft(x,z)>y+h+over-.4)return[x,z]}return[lerp(p[0],q[0],.3),lerp(p[1],q[1],.3)]},ya=o.ya??L.soft(...a),yb=o.yb??L.soft(...b),A=mouth(P[0],P[1],ya),B=mouth(P[P.length-1],P[P.length-2],yb);return new Bore({...o,pts:[A,...mid,B],y:[ya,yb],w,h})}
}

/* ---------- what a sheet with no roads on it is made of ----------
   gate: where you come in. in: where the two-track quits. at: level spots, by name, [x, z, how big]. bore: a mine. crack, ledges, slab, rocks: see below */
const Wild={
  /* the ground, once the ordinary ground's been worked out. Each one is a circle it stays inside of and what it does to a spot in it */
  feats(C,B){const F=[],n=(x,z)=>C.n(x,z);
    // a mine's two mouths: a notch cut into the hill, and a face that stands nearly straight up with enough rock over the opening
    for(const M of C.bores||[])for(const g of[M.segs[0],M.segs[M.segs.length-1]])for(const end of[0,1]){if(end?!g.last:!g.first)continue;const x0=end?g.x+g.ux*g.l:g.x,z0=end?g.z+g.uz*g.l:g.z,ux=end?g.ux:-g.ux,uz=end?g.uz:-g.uz,y0=end?M.y1:M.y0,need=y0+M.h+1.75;
      F.push({x:x0,z:z0,r:17,f(x,z,y){const a=x-x0,b=z-z0,t=a*ux+b*uz,v=Math.abs(a*uz-b*ux);if(t<-11)return y;const side=Math.max(0,v-M.w-.5),lim=y0-Math.max(0,t)*.012+side*1.3+.25*side*n(x*.5,z*.5)+.03*n(x*1.3,z*1.3);if(t>=0){if(y>lim){y=lim;C.sf=side<1.1?GRAVEL:ROCK;C.on=2}else if(side<=0&&t<7&&y<lim)y=lerp(lim,y,smooth(4,7,t));return y}
        const top=v<M.w+2.2?Math.max(y,need+.3*n(x*.6,z*.6)-smooth(6,11,-t)*4):y;if(top>lim){y=lerp(lim,top,smooth(0,.5,-t));C.sf=ROCK;if(-t<3&&v<M.w+3)C.on=2}return y}})}
    /* a crack: straight down, and about as wide all the way along. pts: its middle. w: how wide. deep: how far down. From far off it's too thin to draw */
    for(const k of[B.crack||[]].flat()){const P=k.pts,w=k.w/2,deep=k.deep||8;let x0=0,z0=0;for(const p of P){x0+=p[0]/P.length;z0+=p[1]/P.length}const r=Math.max(...P.map(p=>Math.hypot(p[0]-x0,p[1]-z0)))+6;k.near=(x,z)=>{let d=1e9;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz),0,1),e=Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t);if(e<d){d=e;k.end=i===1&&t===0||i===P.length-1&&t===1}}return d};
      F.push({x:x0,z:z0,r,f(x,z,y,q){if(q>3)return y;const d=k.near(x,z)+(q<2?.13*n(x*.9,z*.9)+.05*n(x*2.6,z*2.6):0);if(d>w+3)return y;if(k.end&&d>.1)return y;const e=1-smooth(w-.1,w+.14,d);if(d<w+1.4)C.sf=ROCK;return e?y-e*(deep+1.1*n(x*.4,z*.4)):y+.10*(1-smooth(w,w+1.6,d))}})}
    /* ledges: shelves of rock one after another. x, z, r: where. a: the way down them. n: how many, step: how tall. Every one has a low spot in it, and they don't line up. gaps(i): how far along ledge i its low spot is */
    for(const k of[B.ledges||[]].flat()){const ux=Math.sin(k.a),uz=Math.cos(k.a),run=k.run||k.r*2/k.n,gap=k.gaps||=Array.from({length:k.n},(_,i)=>(((i*.618+(k.seed||.2))%1)-.5)*k.r*1.05);
      F.push({x:k.x,z:k.z,r:k.r+4,f(x,z,y,q){const a=x-k.x,b=z-k.z,R=Math.hypot(a,b),m=1-smooth(k.r*.72,k.r,R+2*n(x*.1,z*.1));if(m<=0||q>3)return y;const t=(a*ux+b*uz)+1.1*n(x*.13,z*.13)+.35*n(x*.5,z*.5),v=a*uz-b*ux,i=Math.floor(t/run+k.n/2),u=t/run+k.n/2-i;if(i<0||i>=k.n)return y;const g=1-smooth(1.7,4.2,Math.abs(v-gap[i])),h=k.step*(.75+.5*(Math.sin(i*2.7+(k.seed||0)*9)*.5+.5))*(1-.78*g)*m,o=u*run;if(o<2.6||o>run-.5)C.sf=ROCK;return y-h*(smooth(-.02,.22,o)-u)}})}
    // a slab: smooth rock, all at one tilt, with nothing on it to hang on to. a, b: the ends of it, the way you'd cross it. w: half as wide as it is. tilt: how much it falls off to the right going that way
    for(const k of[B.slab||[]].flat()){const[x0,z0]=k.a,l=Math.hypot(k.b[0]-x0,k.b[1]-z0),ux=(k.b[0]-x0)/l,uz=(k.b[1]-z0)/l,L=C.land,ya=L.soft(...k.a)+(k.up||0),yb=L.soft(...k.b)+(k.up||0);k.x=x0+ux*l/2;k.z=z0+uz*l/2;k.r=l/2+k.w;
      F.push({x:k.x,z:k.z,r:k.r+9,f(x,z,y){const a=x-x0,b=z-z0,t=a*ux+b*uz,v=a*uz-b*ux+1.2*n(x*.09,z*.09),m=(1-smooth(k.w*.8,k.w*1.4,Math.abs(v)))*smooth(-6,3,t)*(1-smooth(l-3,l+6,t));if(m<=0)return y;C.sf=m>.3?ROCK:C.sf;if(m>.5)C.ro=.2;return lerp(y,lerp(ya,yb,clamp(t/l,0,1))+k.tilt*v+.25*n(x*.07,z*.07)+.05*n(x*.35,z*.35),m)}})}
    return F},
  /* a field of rock. x, z, r: where. big: how big across they run. thick: how close together. lines: ways through it where nothing's taller than a tire. Same rocks every time */
  rocks(C,k){const out=[],R=rng(hash(C.seed+'|field|'+k.x)),q=k.pack||2.6,lines=k.lines||[],off=(x,z)=>{let d=1e9;for(const P of lines)for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz||1),0,1);d=Math.min(d,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t))}return d};
    for(let j=-Math.ceil(k.r/q);j<=k.r/q;j++)for(let i=-Math.ceil(k.r/q);i<=k.r/q;i++){const x=k.x+(i+R())*q,z=k.z+(j+R())*q,u=R(),v=R(),s=R()*1e9,e=Math.hypot(x-k.x,z-k.z)/k.r;if(e>1||v>(k.thick||.8)*(1-smooth(.7,1,e)))continue;let r=(k.big||1.3)*(.28+.85*u*u)*(1-.35*e);const d=off(x,z);if(d<r+1.25)r=Math.min(r,.16+.2*u);if(d<.5&&u<.5)continue;out.push([x,z,r,s])}return out}
};

const wild_={plan:Country.prototype.plan,stones:Country.prototype.stones,shape:Country.prototype.shape,cover:Country.prototype.cover,surface:Country.prototype.surface};
Object.assign(Country.prototype,{
  *plan(){const B=this.brief.wild;if(!B){yield*wild_.plan.call(this);return}this.net();const G=this.g,L=this.land;this.gate=[...B.gate];const p=yield*this.seek(G.id(...B.gate),G.id(...B.in),'rough');this.lay(p?.length>1?p:[G.id(...B.gate),G.id(...B.in)],'rough',{name:B.road||'Two-track',start:this.gate,end:[...B.in]});yield .36;
    let hi=[0,0,-1e9];for(let k=0;k<L.a.length;k++)if(L.a[k]>hi[2])hi=[k%L.n*L.q+LO,(k/L.n|0)*L.q+LO,L.a[k]];this.high={x:hi[0],z:hi[1],y:hi[2]};this.no='';
    if(B.bore)this.bores=[B.bore].flat().map(b=>Bore.through(this,b));
    this.pads.push({x:this.gate[0],z:this.gate[1],y:this.roads[0].pts[0].y,r:9,kind:'gate'});for(const[id,[x,z,r=6,y]]of Object.entries(B.at||{}))this.pads.push({x,z,y:y??L.soft(x,z),r,kind:'spot',id});
    // the flat spot outside each mouth is the pile of what they dug out of it
    for(const m of this.bores||[])m.pads=[0,1].map(e=>{const g=e?m.segs[m.segs.length-1]:m.segs[0],s=e?1:-1,x=(e?g.x+g.ux*g.l:g.x)+g.ux*s*9.5,z=(e?g.z+g.uz*g.l:g.z)+g.uz*s*9.5,q={x,z,y:(e?m.y1:m.y0)-.1,r:7,kind:'spot',id:e?'far':'near'};this.pads.push(q);return q});
    this.wild=B;const F=this.feats=Wild.feats(this,B);this.fields=[B.rocks||[]].flat().map(k=>({...k,l:Wild.rocks(this,k)}));this.fbin=new Map();for(const f of F)for(let j=Math.floor((f.z-f.r)/32);j<=Math.floor((f.z+f.r)/32);j++)for(let i=Math.floor((f.x-f.r)/32);i<=Math.floor((f.x+f.r)/32);i++){const k=i*4096+j;this.fbin.has(k)||this.fbin.set(k,[]);this.fbin.get(k).push(f)}
    this.shape=this.shape_;this.stones=this.stones_;if(this.bores)this.surface=this.surface_;yield .5},
  // the ordinary ground, then whatever's special about this spot. Up here a lot of it's bald: rock the ice rubbed smooth, with grass in the low places between
  shape_(x,z,b,q){let y=wild_.shape.call(this,x,z,b,q);if(!this.on&&(this.sf===GRASS||this.sf===DIRT||this.sf===DUFF)&&this.n(x*.017+11,z*.017+40)+.32*this.n(x*.075,z*.075)+.10*this.n(x*.31,z*.31)+.5*(this.steep.at(x,z)-.25)>(this.wild.bald??.16))this.sf=ROCK;const l=this.fbin.get(Math.floor(x/32)*4096+Math.floor(z/32));if(l)for(let i=0;i<l.length;i++){const f=l[i],u=x-f.x,v=z-f.z;if(u*u+v*v<f.r*f.r)y=f.f(x,z,y,q)}return y},
  stones_(x0,z0,x1,z1,small){let o=wild_.stones.call(this,x0,z0,x1,z1,small);const B=this.bores,K=this.wild.crack&&[this.wild.crack].flat();if(B||K)o=o.filter(t=>!(B&&B.some(m=>m.look(t.x,t.z)<1.6&&(m.out?m.v<m.w+1.2:Math.abs(t.y-m.floor(m.s))<m.h+2.5)))&&!(K&&K.some(k=>k.near(t.x,t.z)<k.w/2+t.r+.2)));
    for(const F of this.fields)if(F.x+F.r+2>x0&&F.x-F.r-2<x1&&F.z+F.r+2>z0&&F.z-F.r-2<z1)for(const[x,z,r,s]of F.l){if(x<x0-r*1.4||z<z0-r*1.4||x>x1+r*1.4||z>z1+r*1.4||!small&&r<.55)continue;const R=rng(s);o.push({x,z,y:this.shape(x,z,this.land.soft(x,z),.5),r,h:r*(.72+R()*.55),R})}return o},
  surface_(x,z){if(this.eye<1e8)for(const b of this.bores)if(b.look(x,z)<.3&&!b.out&&this.eye<b.floor(b.s)+b.h+1.6)return GRAVEL;return wild_.surface.call(this,x,z)},
  *cover(){yield*wild_.cover.call(this);if(!this.wild)return;
    // nothing grows on bare rock, in a rock field, in front of a mine or in a crack
    const w=this.woods,{n,q}=w,B=this.wild,clear=(x0,z0,r,k=0)=>{for(let j=Math.max(0,Math.floor((z0-r-LO)/q));j<=Math.min(n-1,(z0+r-LO)/q+1);j++)for(let i=Math.max(0,Math.floor((x0-r-LO)/q));i<=Math.min(n-1,(x0+r-LO)/q+1);i++){const d=Math.hypot(i*q+LO-x0,j*q+LO-z0);if(d<r+q)w.a[i+j*n]*=lerp(k,1,smooth(r-2,r+q,d))}};for(const f of this.fields)clear(f.x,f.z,f.r*.96,.08);for(const k of[B.slab||[]].flat())clear(k.x,k.z,k.r*.8);for(const k of[B.ledges||[]].flat())clear(k.x,k.z,k.r*.8,.15);for(const k of[B.crack||[]].flat())for(const p of k.pts)clear(p[0],p[1],9);for(const m of this.bores||[])for(const p of m.pads)clear(p.x,p.z,11);for(const o of B.bare||[])clear(...o)}
});

/* ---------- the tires' side of it ---------- */
{const move0=Feel.prototype.move,fill0=Feel.prototype.fill;
Feel.prototype.move=function*(x,z){yield*move0.call(this,x,z);const B=this.C.bores;if(B&&!this.lids.bored){const L=this.lids=[...this.lids];for(const b of B)for(const d of b.lids){const r=d.l+d.w+1;if(d.x+r>this.i0/8&&d.x-r<this.i1/8&&d.z+r>this.j0/8&&d.z-r<this.j1/8)L.push(d)}L.bored=true}};
Feel.prototype.fill=function(i0,j0,i1,j1){fill0.call(this,i0,j0,i1,j1);const C=this.C;if(C.bores)for(const b of C.bores)b.dig(this,i0,j0,i1,j1);if(C.ladders)for(const l of C.ladders){const r=l.l+l.w+.2;for(let j=Math.max(j0,Math.floor((l.z-r)*8));j<Math.min(j1,Math.ceil((l.z+r)*8));j++)for(let i=Math.max(i0,Math.floor((l.x-r)*8));i<Math.min(i1,Math.ceil((l.x+r)*8));i++){const a=i/8-l.x,b=j/8-l.z,t=a*l.ux+b*l.uz;if(Math.abs(t)>l.l||Math.abs(a*l.uz-b*l.ux)>l.w)continue;const k=(i&511)|((j&511)<<9),y=l.y+l.g*t;if(y>this.f[k])this.f[k]=y}}}}

/* ---------- the truck's side of it ----------
   In a mine the ground already does the floor and the walls. This is the roof: every hard point on the truck gets asked if it's up in the timber */
{const span0=Sim.prototype.span_,touch0=Sim.prototype.touch,bridge0=Sim.prototype.bridge,in_=function(b,p){const h=this.hole;if(h){b.at(p.l,A);const d=h.over(A[0],A[1],A[2]);if(d>0){this.rub(b,p,d,h.nx,h.ny,h.nz);this.capped=this.time;return}}touch0.call(this,b,p)};
Sim.prototype.span_=function(){span0.call(this);const W=this.world;if(!W.bores)return;const d=this.span,x=this.ch.x;this.hole=d&&d.bore&&x[1]<d.y+d.g*((x[0]-d.x)*d.ux+(x[2]-d.z)*d.uz)?d.bore:null;if(this.touch!==in_){this.touch=in_;this.bridge=function(){if(!this.span.bore)bridge0.call(this)}}}}
if(typeof module!=='undefined'&&module)module.exports={Bore,Wild};
