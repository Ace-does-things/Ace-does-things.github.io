/* Open country the way the game sees it: one place, as far as you want to go. No drawing in here.
   It's a Country with no edge. Underneath it's a handful of sheets (tract.js), the ones you're on and the ones you're coming up on. Every question about a spot goes to the sheet that spot is on.
   Whoever's asking never finds out. Sheets get asked for well before you reach them, built on another thread (survey.js), and let go once they're far enough behind.

   Around the rig there are five windows of ground, each four or more times coarser and wider than the last. Three are the ones every Country has: 25 cm, 1 m and 4 m. Here the third one
   moves too. Past it are two more that come straight from the atlas, 16 m out to four kilometres and 128 m out to sixteen. So the mountain on the horizon is the mountain you'll get to. */
"use strict";
// how far out sheets get built, how far out they're kept, and the most there can be
const AHEAD=1500,KEEP=2300,MOST=9;
/* one of the two far windows. Its numbers show up a strip at a time, whenever the crew's done with them */
class Vista{constructor(q,bits,l){this.q=q;this.bits=bits;const n=this.n=1<<bits;this.m=n-1;this.l=l;this.r=n/2;this.h=new Float32Array(n*n);this.b=new Uint8Array(n*n*4);this.col=new Uint8Array(n*n*4);this.nrm=new Uint8Array(n*n*4);this.i0=this.i1=this.j0=this.j1=0;this.step=n/16;this.slips=null;this.fresh=[];this.good=new Set()}
  has(x,z){const a=x/this.q,b=z/this.q;return a>=this.i0&&b>=this.j0&&a<this.i1-1&&b<this.j1-1}
  box(x,z,r=this.r){const s=this.step,i=Math.round(x/this.q/s)*s,j=Math.round(z/this.q/s)*s;return[i-r,j-r,i+r,j+r]}
  // what's missing from a square around here, as strips. small: only this much of it for now
  ask(x,z,crew,small){if(this.slips)return;const[a,b,c,d]=this.box(x,z,small||this.r),{i0,j0,i1,j1}=this;if(a===i0&&b===j0&&c===i1&&d===j1||small&&i1>i0)return;const L=[],put=(e,f,g,h)=>{for(let j=f;j<h;j+=64)for(let i=e;i<g;i+=64)L.push([i,j,Math.min(g,i+64),Math.min(h,j+64)])};if(a>=i1||c<=i0||b>=j1||d<=j0||i1===i0)put(a,b,c,d);else{if(a<i0)put(a,b,i0,d);if(c>i1)put(i1,b,c,d);const x0=Math.max(a,i0),x1=Math.min(c,i1);if(b<j0)put(x0,b,x1,j0);if(d>j1)put(x0,j1,x1,d)}
    const mx=(a+c)/2,mz=(b+d)/2;L.sort((p,q)=>Math.hypot((p[0]+p[2])/2-mx,(p[1]+p[3])/2-mz)-Math.hypot((q[0]+q[2])/2-mx,(q[1]+q[3])/2-mz));this.to=[a,b,c,d];this.slips=L.map(([i0,j0,i1,j1])=>crew.ask({do:'strip',i0,j0,i1,j1,q:this.q,l:this.l}))}
  // the next strip that's come back, written in. Nothing goes in till all of them are here, and what's about to be written over stops counting first. Says which one it was
  next_(){const S=this.slips;if(!S||!S.length||!S.every(s=>s.ready))return null;if(!this.cut_){const[a,b,c,d]=this.to;this.i0=Math.max(a,this.i0);this.j0=Math.max(b,this.j0);this.i1=Math.min(c,this.i1);this.j1=Math.min(d,this.j1);if(this.i1<=this.i0||this.j1<=this.j0)this.i0=this.i1=this.j0=this.j1=0;this.cut_=true}
    const s=S.shift();if(s.err)return this.next_();this.put_(s);return[s.i0,s.j0,s.i1,s.j1]}
  done_(){[this.i0,this.j0,this.i1,this.j1]=this.to;this.slips=null;this.cut_=false;for(const K of this.good){const[i,j]=K.split(',').map(Number);if(!this.whole(i,j))this.good.delete(K)}}
  /* the farthest window goes up quick and a little rough. After that, whenever the crew's got nothing else to do, it goes over it again properly, 64 by 64 at a time, the nearest first */
  whole(i,j){return i>=this.i0&&j>=this.j0&&i+64<=this.i1&&j+64<=this.j1}
  polish(x,z,crew){if(this.better||this.slips)return;let b=null;for(let j=Math.ceil(this.j0/64)*64;j<this.j1;j+=64)for(let i=Math.ceil(this.i0/64)*64;i<this.i1;i+=64){if(!this.whole(i,j)||this.good.has(i+','+j))continue;const d=Math.hypot((i+32)*this.q-x,(j+32)*this.q-z);if(!b||d<b.d)b={d,i,j}}if(b)this.better=crew.ask({do:'strip',i0:b.i,j0:b.j,i1:b.i+64,j1:b.j+64,q:this.q,l:this.l+1})}
  // one of those that's come back, if the window hasn't moved off it since
  polished(){const s=this.better;if(!s?.ready)return null;this.better=null;if(s.err||!this.whole(s.i0,s.j0))return null;this.good.add(s.i0+','+s.j0);this.put_(s);return[s.i0,s.j0,s.i1,s.j1]}
  put_(s){const n=this.bits,m=this.m,w=s.i1-s.i0,{h,n:N,b}=s.o;for(let j=s.j0;j<s.j1;j++)for(let i=s.i0;i<s.i1;i++){const c=i-s.i0+(j-s.j0)*w,o=(i&m)|((j&m)<<n);this.h[o]=h[c];for(let e=0;e<4;e++){this.nrm[o*4+e]=N[c*4+e];this.b[o*4+e]=b[c*4+e]}}}
  at(x,z){const u=clamp(x/this.q,this.i0,this.i1-1.001),v=clamp(z/this.q,this.j0,this.j1-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=this.h,m=this.m,B=this.bits,r0=(j&m)<<B,r1=(j+1&m)<<B,p=h[(i&m)|r0],q=h[(i&m)|r1],l=p+(h[(i+1&m)|r0]-p)*a;return l+(q+(h[(i+1&m)|r1]-q)*a-l)*b}
}
/* a window that goes wherever you go, as far as there are finished sheets under it */
class Free extends Win{
  box(x,z){const s=this.step,c=v=>Math.round(v/this.q/s)*s,i=c(x),j=c(z),W=this.C;let a=i-this.r,b=j-this.r,e=i+this.r,d=j+this.r;const q=this.q,edge=(k,up)=>Math[up?'ceil':'floor'](((k-.5)*ASPAN)/q/s)*s,I=Math.round(x/ASPAN),J=Math.round(z/ASPAN),on=(k,l)=>W.sheets.has(aKey(k,l));
    // which columns and rows of sheets it would reach into, and whether they're there yet
    const lo=v=>Math.round((v*q)/ASPAN),hi=v=>Math.round(((v-1)*q)/ASPAN);let I0=lo(a),I1=hi(e),J0=lo(b),J1=hi(d);if(!on(I,J))return[this.i0,this.j0,this.i1,this.j1];
    for(;I0<I&&!on(I0,J);)I0++;for(;I1>I&&!on(I1,J);)I1--;const row=l=>{for(let k=I0;k<=I1;k++)if(!on(k,l))return false;return true};while(J0<J&&!row(J0))J0++;while(J1>J&&!row(J1))J1--;a=Math.max(a,edge(I0,1));e=Math.min(e,edge(I1+1,0)+1);b=Math.max(b,edge(J0,1));d=Math.min(d,edge(J1+1,0)+1);return[a,b,e,d]}
  due(x,z){const[a,b,c,d]=this.box(x,z);return a!==this.i0||b!==this.j0||c!==this.i1||d!==this.j1}
  // most squares of ground are all on one sheet. Then they can ask it straight, and it goes a good deal quicker
  who(i0,j0,i1,j1){const W=this.C,q=this.q,g=8*q+3,t=W.tract((i0+i1)/2*q,(j0+j1)/2*q);return t&&i0*q-g>=t.lx-34&&j0*q-g>=t.lz-34&&i1*q+g<=t.lx+ASPAN+34&&j1*q+g<=t.lz+ASPAN+34?t:W}
}

class Wilds extends Country{
  constructor(word,was){super('open',word);const A=this.atlas=new Atlas(word);this.open_=true;this.p=A.p;this.seedN=hash(A.word+'|open|stones');this.half=Infinity;this.size=ASPAN;this.name=nameOf('open',rng(hash(this.seed+'|open')));this.sheets=new Map();this.waiting=new Map();/* some of it's burned over, and nothing's burning */this.burn=[];this.max=1e5;this.was=was||null;
    this.crew=this.hands=new Crew(A.word,A);this.wide=new Vista(16,9,3);this.vast=new Vista(128,8,1);
    const via=(k,none)=>({at:(x,z)=>{const t=this.tract(x,z);return t?t[k].at(x,z):none}});for(const[k,v]of[['steep',.4],['flat',0],['hollow',0],['woods',.5],['stand',1],['stony',0],['rim',0]])this[k]=via(k,v);
    // blocks of trees are kept on the sheet they stand on. A block's number says which
    const of=K=>{for(const t of this.sheets.values()){const j0=t.lz/32,i0=t.lx/32,i=Math.floor((K-j0)/4096);if(K-i*4096<j0+64&&i>=i0&&i<i0+64)return t.blocks}};this.blocks={get:K=>of(K)?.get(K),has:K=>!!of(K)?.has(K),set:(K,v)=>of(K)?.set(K,v),delete:K=>of(K)?.delete(K)};
    this.land={at:(x,z)=>{const t=this.tract(x,z);return t?t.land.at(x,z):this.wide.has(x,z)?this.wide.at(x,z):this.vast.at(x,z)},soft:(x,z)=>{const t=this.tract(x,z);return t?t.land.soft(x,z):this.wide.at(x,z)},slope:(x,z,d=8)=>{const L=this.land;return Math.hypot(L.at(x+d,z)-L.at(x-d,z),L.at(x,z+d)-L.at(x,z-d))/(2*d)}}}
  // the finished sheet a spot is on, if it's finished. Every sheet knows a little way past its own edge, so right along a line the one next door can answer until its neighbor's in
  tract(x,z){let t=this.last_;if(t&&x>=t.lx&&z>=t.lz&&x<t.lx+ASPAN&&z<t.lz+ASPAN)return t;t=this.sheets.get(aKey(Math.round(x/ASPAN),Math.round(z/ASPAN)));if(t)return this.last_=t;for(t of this.sheets.values())if(x>=t.lx-36&&z>=t.lz-36&&x<t.lx+ASPAN+36&&z<t.lz+ASPAN+36)return t;return null}

  /* ---------- every question goes to the sheet it's about ---------- */
  shape(x,z,b,q){const t=this.tract(x,z);if(!t){this.sf=GRASS;this.wl=-1e9;this.on=0;this.ro=0;return b}const y=t.shape(x,z,b,q);this.sf=t.sf;this.wl=t.wl;this.on=t.on;this.ro=t.ro;return y}
  roadsAt(x,z){const t=this.tract(x,z);if(!t)return 0;const n=t.roadsAt(x,z);this.rq=t.rq;return n}
  creekNear(x,z){const t=this.tract(x,z);if(!t||!t.creekNear(x,z))return false;this.cd=t.cd;this.cw=t.cw;this.cy=t.cy;return true}
  flow(x,z,d,o){const t=this.tract(x,z);if(t)return t.flow(x,z,d,o);o[0]=o[1]=0;return o}
  along(x,z,o){const t=this.tract(x,z);if(t)return t.along(x,z,o);o[0]=o[1]=o[2]=0;o[3]=1;return o}
  burnt(x,z){const t=this.tract(x,z);return t?t.burnt(x,z):0}
  what(x,z){const t=this.tract(x,z);return t?t.what(x,z):0}
  share(m,x,z){const t=this.tract(x,z);return t?t.share(m,x,z):0}
  kind(t){return t.k}
  // larches turn, up in the granite
  gold(x,z,t){return this.share(3,x,z)>.35&&this.n(x*.009+80,z*.009)+.5*(t-.5)>.13}
  // some of the firs and pines died standing, and hold on to their needles, gone the color of rust. Here and there, and a lot of them where the beetles got in
  rust(x,z,t){const e=(t*43.71)%1;return e<.14&&e<(.010+.12*smooth(.10,.38,this.n(x*.0071+140,z*.0071)))*(this.share(0,x,z)+this.share(1,x,z))}
  // how much of the grass is dead and tan: half of it under the pines, patches in the bottoms, and nearly all of it when there's snow on the ground
  tan(x,z){const t=this.tract(x,z);return t?Math.min(.93,.12+.45*t.share(1,x,z)+.5*smooth(-.05,.28,this.n(x*.021+9,z*.021))*smooth(.1,.5,t.flat.at(x,z))*(t.share(0,x,z)+t.share(1,x,z))+.75*smooth(.15,.7,AIR[81])):.12}
  block(i,j){const t=this.tract(i*32+16,j*32+16);if(!t)return[];const K=i*4096+j,had=t.blocks.has(K),b=t.block(i,j);if(!had&&this.down?.size)for(const q of b)if(this.down.has(Math.round(q.x*10)+','+Math.round(q.z*10)))q.down=true;return b}
  nearest(x,z,only){return(this.tract(x,z)||this.sheets.values().next().value).nearest(x,z,only)}
  rest(l){return l.y?l:l.tract?l.tract.rest(l):super.rest(l)}
  surface(x,z){for(const d of this.fine.lids){const a=x-d.x,b=z-d.z;if(Math.abs(a*d.ux+b*d.uz)<d.l&&Math.abs(a*d.uz-b*d.ux)<d.w&&!(d.y+d.g*(a*d.ux+b*d.uz)>this.eye))return WOODS}const W=this.near.has(x,z)?this.near:this.mid.has(x,z)?this.mid:this.far;return W.s[W.id(x,z)]}
  // which kinds of country are around here, and how much of each: [forest, pine, burn, granite, red, snow]
  around(x,z){const t=this.tract(x,z);if(!t)return this.mood_||[1,0,0,0,0,0];return this.mood_=[0,1,2,3,4,5].map(m=>(t.share(m,x,z)*2+t.share(m,x+90,z)+t.share(m,x-90,z)+t.share(m,x,z+90)+t.share(m,x,z-90))/6)}

  /* ---------- which sheets ---------- */
  // everything a square this big around here touches, closest first
  reach(x,z,r){const o=[];for(let J=Math.round((z-r)/ASPAN);J<=Math.round((z+r)/ASPAN);J++)for(let I=Math.round((x-r)/ASPAN);I<=Math.round((x+r)/ASPAN);I++)o.push([I,J,Math.hypot(Math.max(0,Math.abs(I*ASPAN-x)-AHALF),Math.max(0,Math.abs(J*ASPAN-z)-AHALF))]);return o.sort((a,b)=>a[2]-b[2])}
  want(x,z,vx=0,vz=0){// look a little farther the way you're headed
    const lead=Math.hypot(vx,vz)>2?14:0;for(const[I,J]of this.reach(x+vx*lead,z+vz*lead,AHEAD)){const K=aKey(I,J);if(this.sheets.has(K)||this.waiting.has(K))continue;if(this.sheets.size+this.waiting.size>=MOST)break;this.waiting.set(K,{slip:this.crew.ask({do:'sheet',I,J}),I,J})}
    let gone=false;const far=(I,J)=>Math.max(Math.abs(I*ASPAN-x),Math.abs(J*ASPAN-z))-AHALF;for(const[K,t]of this.sheets)if(far(t.I,t.J)>KEEP-AHALF){this.sheets.delete(K);this.crew.forget(K);if(this.last_===t)this.last_=null;this.onleave?.(t);gone=true}for(const[K,w]of this.waiting)if(far(w.I,w.J)>KEEP-AHALF){this.crew.drop(w.slip);this.waiting.delete(K)}if(gone)this.gather()}
  // one that's back from the crew gets put together over a few frames
  settle(ms){const t0=performance.now();for(const[K,w]of this.waiting){if(!w.slip.ready)continue;if(w.slip.err){this.waiting.delete(K);continue}w.wake??=Tract.wake(w.slip.o,this.atlas);for(;;){const r=w.wake.next();if(r.done){this.waiting.delete(K);this.sheets.set(K,r.value);this.gather();this.onarrive?.(r.value);return true}if(performance.now()-t0>ms)return true}}return false}
  // the lists other code goes through. Whatever somebody else put in one stays in it
  gather(){this._web=null;const S=[...this.sheets.values()];for(const k of['roads','creeks','pads','decks','logs','spots','posts','units']){const mine=(this[k]||[]).filter(q=>!q.tract&&!q.sheet_);this[k]=mine;for(const t of S)for(const q of t[k]||[]){if(k==='logs'&&q.hit&&q.hit.log!==q)continue;/* somebody cut that one up */if(k==='posts'||k==='spots')q.sheet_=1;else q.tract=t;this[k].push(q)}}
    // whoever goes from a log or a washout to its road does it by number, and that's its place in this list
    let n=0;for(const t of S){t.roads.forEach((r,i)=>{for(const h of r.hits)h.r=n+i});for(const l of t.logs)l.road=n+(l.rd??=l.road);n+=t.roads.length}}

  /* ---------- getting going ---------- */
  // a good place to start: on the mainline in the woods, as close to the middle of the world as there is one
  begin(){const A=this.atlas,o=new Float32Array(6);let best=null;for(let r=0;r<7&&!(best&&best.v>.8);r++)for(let J=-r;J<=r;J++)for(let I=-r;I<=r;I++){if(Math.max(Math.abs(I),Math.abs(J))!==r)continue;A.clim(I*ASPAN,J*ASPAN);if(A.cw<.5||A.cb>1120||A.cb<560)continue;for(const g of A.gates(I,J)){if(g.kind!=='main'&&g.kind!=='good')continue;A.kinds(g.x,g.z,g.y,o);const v=o[0]+.35*o[1]+(g.kind==='main'?.25:0)-.03*r;if(!best||v>best.v)best={v,I,J,g}}}return best}
  *make(){let x,z;if(this.was){x=this.was.x;z=this.was.z;this.start={x,z,yaw:this.was.a||0}}else{const b=this.begin();yield .02;x=b?b.g.x+b.g.ux*330:0;z=b?b.g.z+b.g.uz*330:0;this.gate=b?.g}
    // the ground right here first, then as much of the view as there's time for
    const t0=performance.now(),here=()=>this.reach(x,z,260);for(const[I,J]of here()){const K=aKey(I,J);this.waiting.set(K,{slip:this.crew.ask({do:'sheet',I,J}),I,J})}this.vast.ask(x,z,this.crew);const n=this.waiting.size;while(here().some(([I,J])=>!this.sheets.has(aKey(I,J)))){this.crew.tick(12);this.settle(8);const k=1-this.waiting.size/n;yield .04+.44*Math.max(k,1-Math.exp(-(performance.now()-t0)/5e3))}
    if(!this.was){const t=this.tract(x,z)||this.sheets.values().next().value,r=t.roads.find(r=>r.via?.includes(this.gate?.id))||t.roads[0];let s=0;if(r){const near=r.via?.[1]===this.gate?.id?r.len-480:480;s=clamp(near,30,r.len-30)}const p=r?t.on_(r,s):{x,z,ux:0,uz:1},back=r&&r.via?.[1]===this.gate?.id?-1:1;this.start={x:p.x,z:p.z,yaw:Math.atan2(p.ux*back,p.uz*back)}}
    yield .5;yield*this.open()}
  *open(x=this.start.x,z=this.start.z){this.near=new Free(this,.25,10,320);this.mid=new Free(this,1,9,240);this.far=new Free(this,4,9,256);this.fine=new Feel(this);let k=0;for(const w of[this.far,this.mid,this.near]){for(const p of w.move(x,z))yield .57+.1*k+.1*p;k++}this.feel(x,z);this.water=-1e9;this.route=[[x,z],[x+1,z+1]];while(!this.vast.slips.every(s=>s.ready)){this.crew.tick(12);yield .87}yield .88}

  /* call every frame with where you are and how long it may take */
  follow(x,z,ms=2){const t=performance.now(),v=this.pace_??={x,z,t,vx:0,vz:0},dt=(t-v.t)/1e3;if(dt>.4){const k=Math.min(1,dt);v.vx+=((x-v.x)/dt-v.vx)*k;v.vz+=((z-v.z)/dt-v.vz)*k;if(Math.hypot(v.vx,v.vz)>45)v.vx=v.vz=0;v.x=x;v.z=z;v.t=t;this.want(x,z,v.vx,v.vz);this.vast.ask(x,z,this.crew);if(!this.waiting.size){this.wide.ask(x,z,this.crew,this.wide.i1>this.wide.i0?0:128);if(!this.wide.slips&&!this.vast.slips)this.vast.polish(x,z,this.crew)}}
    this.crew.tick(ms*1.6);if(!this.job){/* a sheet that's come back goes first. It only takes a few milliseconds, and nothing else can go past its edge until it's in */if(this.settle(ms)){this.feel(x,z);return false}const w=this.next_(x,z);if(w)this.start_(w,x,z)}
    return this.work_(x,z,ms)}
  // is the ground here ready to be driven on?
  ready(x,z,r=60){return this.reach(x,z,r).every(([I,J])=>this.sheets.has(aKey(I,J)))}
  /* Where a truck goes back down. There were camps and parked trucks out here before there were cliffs, and about one spot in a thousand off the road has a wall through it now. Anything parked there goes to the nearest good ground. Everywhere else it's right where it was */
  footing(x,z,a){const t=this.tract(x,z),st=(x,z)=>Math.hypot(t.height(x+2,z)-t.height(x-2,z),t.height(x,z+2)-t.height(x,z-2))/4;if(!t||t.rim.at(x,z)<.2||st(x,z)<.9)return[x,z,a];for(let r=4;r<=80;r+=4)for(let i=0;i<r;i++){const k=i/r*TAU,X=x+Math.cos(k)*r,Z=z+Math.sin(k)*r;if(t.has(X,Z)&&st(X,Z)<.35&&Math.max(st(X+3,Z),st(X-3,Z),st(X,Z+3),st(X,Z-3))<.6&&!(t.creekNear(X,Z)&&t.cd<t.cw+2)&&!this.treesNear(X,Z,3).length)return[X,Z,a]}return[x,z,a]}
  free(){this.crew.free();this.sheets.clear();this.waiting.clear()}
}
if(typeof module!=='undefined')module.exports={Wilds};
