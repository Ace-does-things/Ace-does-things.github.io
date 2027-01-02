/* Worlds from a seed. Same map and seed, same mountain, every time. No drawing in here either.
   The land is a mesh of loose triangles 25 cm across. Physics feels a 12.5 cm copy of those same triangles, so what you see is what the tire touches. */
"use strict";
/* The |0 matters more than anything else in here. Divide by .25 and the answer's a whole number, but it's kept the way a decimal is, and so is everything worked out from it. Safari sees that used to look something up in a list and gives up on running the code at full speed,
   and the truck asks for the ground under it thousands of times a second. Without the |0 the physics takes four times as long and so does the land */
const MAP=256,CELL=.25,GN=MAP/CELL|0,GW=GN+1,FN=GN*2,FW=FN+1,FC=CELL/2,HALF=MAP/2;
const ROCK=0,DIRT=1,SAND=2,DUFF=3,MUD=4,SNOW=5,WOODS=6,GRAVEL=7,CONCRETE=8,ICE=9,GRASS=10; // GRASS drives like dirt with a little less bite
SURF[GRASS]={name:'grass',mu:.64,rr:.045};for(const k in TREAD)TREAD[k][GRASS]=TREAD[k][DUFF];BELT.mu[GRASS]=1.2;BELT.rr[GRASS]=.047; // and the same for a track, or it locks up solid on the first green spot
const MAPS={
  open:{name:'Open country',tag:'It never runs out. Pick a direction',peak:0,big:true,open:true},
  forest:{name:'Forest roads',tag:'Two kilometers of logging country, and a blank map',peak:0,big:true},
  burn:{name:'Burned hills',tag:'Two kilometers of last summer’s fire, and the green it missed',peak:0,big:true},
  granite:{name:'High granite',tag:'Slabs, ledges and gold larches. Hardly a road in it',peak:0,big:true},
  idaho:{name:'North Idaho',tag:'Meadow, creek, pines and granite',peak:46},
  red:{name:'Red rock',tag:'Ledges, slickrock and sand',peak:44},
  snow:{name:'Snow pass',tag:'Low grip, deep drifts',peak:27},
  yard:{name:'Test yard',tag:'Ramp, ledges, twister and hills',peak:0}};
// how often building the land stops to let the page do something else. A computer has a big loading picture to keep moving, so there it's four times as often
const BREATHS=typeof matchMedia==='function'&&!matchMedia('(pointer:coarse)').matches?4:1;
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0},rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const smooth=(a,b,x)=>{x=x<=a?0:x>=b?1:(x-a)/(b-a);return x*x*(3-2*x)};
const WORDS=['Cedar','Tamarack','Granite','Lookout','Copper','Hemlock','Badger','Larkspur','Kettle','Juniper','Saddle','Thunder','Miner','Cutthroat','Ponderosa','Blackwell','Elkhorn','Sagebrush','Hoodoo','Whiskey'],ENDS=['Ridge','Knob','Point','Butte','Mountain','Hump','Peak','Dome'];

/* ---------- what's been done to the ground ----------
   The land is how it was made. This is everything that's happened to it since: how far down each spot's been pushed, a spot every five inches, in squares of 8 metres, and only the squares somebody's been in.
   It's already taken off the ground everybody else asks about, so the tires, the frame, the camera and the picture agree. Nothing in here fills back in by itself.
   A tire that's sliding takes the loose stuff off the top and shoves it whichever way it's going, and up into a ridge on each side. Deeper than that it's slower going.
   Sand runs from about 1,100 to 5,400 kilopascals for every metre you go down in it. That's 16 to 81 on the Army's cone, and what they've poked on real beaches and dunes goes from 16 to 230. The soft end's the stuff they drove a K5 Blazer through
   by surface: how fast a spinning tire digs (metres down for every metre of tread that goes by), how far before it's too hard to, how deep the thaw goes in mud season, and how hard that pushes back */
const DIGS=[0,.003,.012,.005,.008,.010,0,.0036,0,0,.003],DOWN=[0,.14,.55,.28,.3,.3,0,.12,0,0,.18],THAW=[0,.34,0,.17,.46,0,0,.06,0,0,.25],BEARS=[0,26,0,34,19,0,0,46,0,0,32];
// how much of it's just lying there loose on top, in metres. A tire that slides takes that off in one go, and then it's down to the hard part
const LAYER=[0,.016,.05,.040,0,0,0,.032,0,0,.005];
// how much of what gets squeezed out from under a tire comes up beside it, and how steep the sides of a rut will stand
const BULGE=[0,.40,0,.14,.42],STAND=[2,2.2,1.6,3,.65];
/* how steep dirt will sit before it slides, as rise over run, and how much of what's over that goes each time it's looked at. Dry sand rests at about 33 degrees and it's there almost before you see it. Damp sand stands up a good deal steeper.
   HEAPED is loose dirt somebody piled up, by surface. WALL is the side of a hole in ground nobody's touched, which holds itself up a lot better. SAGS is the same two and how fast, for mud, a muskeg mat, snow and deep sand */
const HEAPED=[.8,.78,.65,.8,.6,1,.8,.75,.75,1,.8],WALL=[9,1.25,.68,1,1.5,2.4,9,.85,9,9,1.8],SAGS=[null,[.5,1.05,.07],[.8,9,.2],[1,3.1,.2],[.65,.68,.45]],SLIDES=.4,/* how many spots get looked at each time, at most, and how many can wait */LOOKS=260,LINE=4096;
// ground that's been pushed down once already gives again, but not as much. Go over mud eight times and it's twice as deep. Snow packs, and then it mostly holds
const MORE=[0,.26,0,.07,.40],again=(was,z,k)=>{if(was<=0)return Math.max(0,z+.35*was);const hi=was>z?was:z,lo=was>z?z:was;return hi?hi+MORE[k]*lo*lo*lo/(hi*hi):0};
class Ruts{
  constructor(W){this.W=W;this.m=new Map();this.far=new Map();this.snowed=null;this.v=1;this.deep=this.mire=this.damp=0;this.a=this.b=1e9;this.q=null;this.hit=new Set();this.n=0;this.kept=null;/* spots that might be about to slide, in a line, and the tires that are in the way */this.li=new Int32Array(LINE);this.lj=new Int32Array(LINE);this.l0=this.l1=0;this.feet=[];this.clock=0;this.up_=0}
  bed(){return new Bed(this)}
  /* what's under a spot, the way it is before anybody's been there. k: what kind of soft it is, if it is. d: how deep that goes. p: how strong it is. t: 0 when it's only deep enough to leave a mark, 1 when it's deep enough to matter.
     s: what a tire grips it like. g: what's under it. r and low: how it digs. l: how much is lying loose on top */
  // somebody's plowed the spot you start from, and dumped gravel on it. 0 is all of the bad stuff gone. In sand it's been driven on enough to pack down
  packed(x,z){const S=this.W.start;return S?lerp(.12,1,smooth(8,20,Math.hypot(x-S.x,z-S.z))):1}
  soil(x,z,o){const W=this.W,s=o.s=o.g=W.surface(x,z);o.k=FIRM;o.d=o.p=o.t=0;o.r=DIGS[s];o.low=DOWN[s];o.l=LAYER[s];if(s===WOODS)return o;if(W.logged?.(x,z)){o.r=o.l=0;return o}
    if(this.deep>.02){/* it slides off of anything much steeper than a staircase */const g=Math.hypot(W.ground(x+.5,z)-W.ground(x-.5,z),W.ground(x,z+.5)-W.ground(x,z-.5));o.d=this.deep*clamp(.72+.85*(W.n(x*.055+40,z*.055)+.4*W.n(x*.19,z*.19+9)),.12,1.45)*(1-smooth(1.1,2.2,g))*this.packed(x,z);if(o.d<.02){o.d=0;return o}o.l=0;o.k=DRIFT;o.p=26;o.t=1;o.r=.014;o.low=o.d;if(o.d>.2)o.s=SNOW;return o}
    if(W.bog?.(x,z,o))return o;const wet=s===MUD,thaw=this.mire>.02&&THAW[s]>0,rain=s===DIRT&&this.damp>.25;if(wet||thaw||rain){const a=W.n(x*.07+17,z*.07+3),b=W.n(x*.31,z*.31+60),k=clamp(1+1.1*a+.4*b,.3,1.9);let d=wet?.15*Math.min(1.4,k)*(1+.3*this.damp):rain?.035*this.damp*Math.min(1.4,k):0,p=wet?14:30;
      if(thaw){const g=Math.hypot(W.ground(x+1,z)-W.ground(x-1,z),W.ground(x,z+1)-W.ground(x,z-1))/2,e=this.mire*THAW[s]*k*(1-.92*smooth(.08,.26,g))*this.packed(x,z);if(e>d){d=e;p=BEARS[s]*lerp(2,1,smooth(.55,1.25,k))}}
      if(d>.012){o.l=0;o.k=MIRE;o.d=d;o.p=p;o.t=smooth(.06,.14,d);o.r=lerp(o.r,.009,o.t);o.low=Math.max(o.low,d+.1);/* a road in the rain has its own grip already */if(d>.07&&(wet||thaw))o.s=MUD}return o}
    if(s===SAND){/* some of it's packed and some of it isn't, and rain sets it up */const a=W.n(x*.045+31,z*.045+7),b=W.n(x*.21+5,z*.21+80),p=2800*Math.exp(clamp(1.35*a+.4*b,-.95,.65));o.k=LOOSE;o.d=.55;o.t=1;o.p=(p+Math.max(0,4600-p)*(1-this.packed(x,z)))*(1+1.5*this.damp)}else if(s===SNOW){o.k=DRIFT;o.d=o.low=.16;o.p=60}return o}

  /* ---------- the squares ---------- */
  // which square, as one number. Good for 80 miles any way you go
  static key(a,b){return(a&32767)<<15|b&32767}
  sq(a,b,make){const K=Ruts.key(a,b),q=this.m.get(K);if(q)return q;const z=this.far.get(K);if(!z&&!make)return null;const n={K,a,b,c:new Float32Array(4096),t:null,h:new Uint8Array(64),w:new Uint8Array(4096)};if(z){this.far.delete(K);Ruts.open(z,n)}this.m.set(K,n);return n}
  at_(a,b){if(a===this.a&&b===this.b)return this.q;this.a=a;this.b=b;return this.q=this.sq(a,b)}
  at(i,j){const q=this.at_(i>>6,j>>6);return q?q.c[i&63|(j&63)<<6]:0}
  put(i,j,v){let q=this.at_(i>>6,j>>6);if(!q)q=this.q=this.sq(i>>6,j>>6,true);const x=i&63,z=j&63,k=x|z<<6,d=v-q.c[k];if(!d)return;q.c[k]=v;this.mark(q,x,z);this.n++;this.W.dent(i,j,d);if(!q.w[k]&&this.l1-this.l0<LINE){q.w[k]=1;const e=this.l1++&LINE-1;this.li[e]=i;this.lj[e]=j}}
  // which square metres of it need drawing again, a byte for each. 1: this one. 2, 4, 8 and 16: it was close enough to that side for the next one over to show it too
  mark(q,x,z){const u=x&7,v=z&7;q.h[x>>3|z>>3<<3]|=1|(u<2?2:u>5?4:0)|(v<2?8:v>5?16:0);this.hit.add(q)}
  // how far down it's been pushed right here. Below zero is a berm
  cut(x,z){const u=x*8,v=z*8,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=this.at(i,j),q=this.at(i,j+1),l=p+(this.at(i+1,j)-p)*a;return l+(q+(this.at(i+1,j+1)-q)*a-l)*b}
  // muskeg: how close the mat is to letting go, 0 to 1
  worn(i,j){const q=this.at_(i>>6,j>>6);return q&&q.t?q.t[i&63|(j&63)<<6]:0}
  tear(i,j,d){if(!(d>0))return;let q=this.at_(i>>6,j>>6);if(!q)q=this.q=this.sq(i>>6,j>>6,true);const t=q.t??=new Float32Array(4096),x=i&63,z=j&63,k=x|z<<6,was=t[k];if((t[k]=Math.min(1,was+d))>=1&&was<1){this.mark(q,x,z);this.n++}}
  tore(x,z){return this.worn(Math.round(x*8),Math.round(z*8))>=1}

  /* ---------- the weather ---------- */
  // true if it changed how high the ground is: snow covers up everything you did to the dirt, and when it's gone so is everything you did to the snow
  sky(damp,deep,mire){if(Math.abs(damp-this.damp)+Math.abs(deep-this.deep)+Math.abs(mire-this.mire)<.004)return false;this.damp=damp;this.deep=deep;this.mire=mire;this.v++;this.still();const on=deep>.02;if(on===!!this.snowed)return false;
    this.lift();if(on){this.snowed=[this.m,this.far];this.m=new Map();this.far=this.kept||new Map();this.kept=null}else{[this.m,this.far]=this.snowed;this.snowed=null}this.down();return true}
  each(q,fn){const c=q.c,x=q.a*64,z=q.b*64;for(let k=0;k<4096;k++)if(c[k])fn(x+(k&63),z+(k>>6),c[k])}
  // everything back the way it was made
  lift(){this.close();for(const q of this.m.values()){this.each(q,(i,j,v)=>this.W.dent(i,j,-v));this.hit.add(q)}}
  // and everything that's been done to it back again
  down(){this.a=this.b=1e9;this.q=null;this.close();for(const q of this.m.values())this.each(q,(i,j,v)=>this.W.dent(i,j,v));this.fresh=true;this.v++;this.n++}
  // unfold the ones near enough to matter. On a small map that's all of them
  close(){const N=this.W.near;for(const K of[...this.far.keys()]){const a=K<<2>>17,b=K<<17>>17;if(!N||a*32+32>N.i0&&a*32<N.i1&&b*32+32>N.j0&&b*32<N.j1)this.sq(a,b)}}
  // smooth all of it over, like nobody was ever here
  clear(){this.still();this.lift();this.m=new Map();this.far=new Map();this.kept=null;if(this.snowed)this.snowed=[new Map(),new Map()];this.down()}
  get any(){return this.m.size+this.far.size>0||!!this.snowed&&this.snowed[0].size+this.snowed[1].size>0}
  /* put away: d is the ground and s is the snow on top of it, each one string of bytes, a square after a square, newest last. It goes a couple of squares at a time, so nobody feels it. Past the most there's room for, the oldest are left out */
  *pack(most=1500){const o={v:1};for(const[k,m,far]of this.snowed?[['d',...this.snowed],['s',this.m,this.far]]:[['d',this.m,this.far]]){const l=[...far];let n=0;for(const q of[...m.values()]){const b=Ruts.fold(q);if(b)l.push([q.K,b]);if(++n%2===0)yield}const L=l.slice(-most),z=new Uint8Array(L.reduce((s,[,b])=>s+b.length+8,0)),D=new DataView(z.buffer);let at=0;for(const[K,b]of L){D.setUint32(at,K);D.setUint32(at+4,b.length);z.set(b,at+8);at+=8+b.length}o[k]=z}return o}
  static spread(z){const m=new Map();if(!(z instanceof Uint8Array))return m;const D=new DataView(z.buffer,z.byteOffset,z.length);let at=0;while(at+8<=z.length){const K=D.getUint32(at),n=D.getUint32(at+4);at+=8;if(at+n>z.length)break;m.set(K,z.slice(at,at+n));at+=n}return m}
  // back where it was. Whatever's here now goes
  back(o){this.still();this.lift();const d=Ruts.spread(o.d),s=Ruts.spread(o.s);this.m=new Map();if(this.snowed){this.snowed=[new Map(),d];this.far=s}else{this.far=d;this.kept=s.size?s:null}this.down()}
  // the big maps make the ground around you as you go. This puts back what you did to it
  lay(i0,j0,i1,j1,fn){for(let b=j0>>6;b<=j1-1>>6;b++)for(let a=i0>>6;a<=i1-1>>6;a++){const q=this.sq(a,b);if(!q)continue;const x0=Math.max(i0,a*64),x1=Math.min(i1,a*64+64),z0=Math.max(j0,b*64),z1=Math.min(j1,b*64+64);for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){const v=q.c[i&63|(j&63)<<6];if(v)fn(i,j,v)}}}
  // and rocks thrown in the hole under one that's been jacked up. k: how much of the hole's left
  fill(x,z,r,k){for(let j=Math.floor((z-r)*8);j<=(z+r)*8;j++)for(let i=Math.floor((x-r)*8);i<=(x+r)*8;i++){const v=this.at(i,j),d=Math.hypot(i/8-x,j/8-z);if(v>.02&&d<r)this.put(i,j,v*lerp(k,1,smooth(r*.7,r,d)))}this.v++}
  // shoveled out ahead of a tire that's in deep, sloping back up to the top, so a board has somewhere to go
  ramp(x,z,ux,uz,L,w){const D=this.cut(x,z),o=SOIL_,q=L+w;if(D<.05)return;for(let j=Math.floor((z-q)*8);j<=(z+q)*8;j++)for(let i=Math.floor((x-q)*8);i<=(x+q)*8;i++){const a=i/8-x,b=j/8-z,s=a*ux+b*uz,t=Math.abs(a*uz-b*ux);if(s<0||s>L||t>w+.12)continue;this.soil(i/8,j/8,o);const d=(o.t||o.r?D:0)*(1-s/L)*(1-smooth(w,w+.12,t));if(d>.01&&d>this.at(i,j))this.put(i,j,d)}this.v++}
  // smooth it over: a slide, a shovel, or a road crew
  wipe(x,z,r){for(let j=Math.floor((z-r)*8);j<=(z+r)*8;j++)for(let i=Math.floor((x-r)*8);i<=(x+r)*8;i++){const d=Math.hypot(i/8-x,j/8-z);if(d<r&&this.at(i,j)){this.put(i,j,this.at(i,j)*smooth(r*.8,r,d));const q=this.q;if(q?.t&&d<r*.9)q.t[i&63|(j&63)<<6]=0}}this.v++}
  // the ones you've left behind get folded up small
  tidy(x,z,r=60,keep){for(const q of this.m.values())if(!keep?.has(q.K)&&Math.max(Math.abs(q.a*8+4-x),Math.abs(q.b*8+4-z))>r&&!this.hit.has(q)){this.m.delete(q.K);const p=Ruts.fold(q);if(p)this.far.set(q.K,p);if(q===this.q||q.a===this.a&&q.b===this.b){this.a=this.b=1e9;this.q=null}}}
  /* one square as a short string of bytes. Each spot is written as how far off it is from what its neighbors say it ought to be, which in a rut is usually nothing, and runs of nothing are written once. step: how finely, in metres */
  static fold(q,step=.004){const v=new Int16Array(4096),o=[];let any=false;for(let k=0;k<4096;k++){const c=Math.round(q.c[k]/step);if(c){v[k]=c;any=true}}if(!any&&!q.t)return null;const num=n=>{while(n>127){o.push(n&127|128);n>>=7}o.push(n)};let run=0;
    for(let k=0;k<4096;k++){const x=k&63,l=x?v[k-1]:0,u=k>63?v[k-64]:0,c=x&&k>63?v[k-65]:0,g=c>=Math.max(l,u)?Math.min(l,u):c<=Math.min(l,u)?Math.max(l,u):l+u-c,d=v[k]-g;if(!d){run++;continue}if(run){num(0);num(run);run=0}num(d>0?d*2:-d*2-1)}if(run){num(0);num(run)}
    // muskeg: where it's torn through
    if(q.t){let on=0,n=0;for(let k=0;k<4096;k++){const t=q.t[k]>=1?1:0;if(t!==on){num(n);n=0;on=t}n++}num(n)}return Uint8Array.from(o)}
  static open(p,q,step=.004){let i=0;const num=()=>{let n=0,s=0,b;do{b=p[i++];n|=(b&127)<<s;s+=7}while(b&128);return n},v=new Int16Array(4096);
    for(let k=0,run=0;k<4096;k++){const x=k&63,l=x?v[k-1]:0,u=k>63?v[k-64]:0,c=x&&k>63?v[k-65]:0,g=c>=Math.max(l,u)?Math.min(l,u):c<=Math.min(l,u)?Math.max(l,u):l+u-c;let d=0;if(run)run--;else if(i<p.length){const n=num();if(!n)run=num()-1;else d=n&1?-(n+1)/2:n/2}v[k]=g+d;q.c[k]=v[k]*step}
    if(i<p.length){q.t=new Float32Array(4096);let k=0,on=0;while(i<p.length&&k<4096){const n=num();if(on)q.t.fill(1,k,k+n);k+=n;on=1-on}}return q}

  /* ---------- sliding ---------- */
  // nothing's waiting to slide anymore
  still(){while(this.l0<this.l1){const e=this.l0++&LINE-1,i=this.li[e],j=this.lj[e],q=this.m.get(Ruts.key(i>>6,j>>6));if(q)q.w[i&63|(j&63)<<6]=0}this.l0=this.l1=0}
  // is there a tire sitting on this spot? Dirt slides up against one, not in under it
  under(x,z){for(const f of this.feet){if(f.t<this.clock-2)continue;const a=x-f.x,b=z-f.z;if(Math.abs(a*f.fx+b*f.fz)<f.L&&Math.abs(a*f.fz-b*f.fx)<f.w)return true}return false}
  /* dirt that's sitting too steep slides down to whatever's lowest next to it, a little at a time, till it isn't. What leaves one spot lands on the next one, so there's always just as much of it. Only what somebody's dug or piled up moves. A hillside
     that was made steep stays put, because it can't slide any farther than the digging made it steeper. Runs 60 times a second, on the spots that have just changed and nothing else, so it costs nothing till you've dug something */
  slide(){this.clock++;let n=Math.min(LOOKS,this.l1-this.l0);if(!n)return;const W=this.W,o=SOIL_,li=this.li,lj=this.lj,damp=1+.6*Math.min(1,this.damp*2);
    for(;n>0;n--){const e=this.l0++&LINE-1,i=li[e],j=lj[e],q=this.at_(i>>6,j>>6);if(!q)continue;const k0=i&63|(j&63)<<6;q.w[k0]=0;const c=q.c[k0];let best=.003,I=0,J=0,down=true,tan=0,y=NaN,own=0,cn=0,rate=0;
      for(let a=0;a<8;a++){const ii=i+ROUND[a*2],jj=j+ROUND[a*2+1],d=this.at(ii,jj),f=d-c;/* f: how much lower than here it's been left, over and above how it was made */if(f<.05&&f>-.05)continue;
        if(y!==y)y=W.ground(i/8,j/8);const g=y-W.ground(ii/8,jj/8),off=f>0,run=a<4?.125:.17678,hi=off?c:d,x=off?i:ii,z=off?j:jj,drop=off?g:-g;if(drop<=run*.55)continue;
        // what's up top, and how steep that'll stand
        const s=W.surface(x/8,z/8);if(s===WOODS)continue;this.soil(x/8,z/8,o);const S=SAGS[o.k],m=hi<-.002;let t=S?S[m?0:1]:m?HEAPED[s]:WALL[s];if(s===SAND&&!S||o.k===LOOSE)t*=damp;
        const over=Math.min(drop-t*run,Math.abs(f));if(over>best){best=over;I=ii;J=jj;down=off;rate=S?S[2]:SLIDES;/* there's only so much to slide. Nothing comes off of rock but what was dumped on it, and snow stops at the ground */own=m||!S&&!DIGS[s]||o.k===MAT?Math.max(0,-hi):o.k===DRIFT?Math.max(0,o.d-hi):1;cn=d}}
      if(!rate||own<=0)continue;const u=down?I:i,v=down?J:j;if(this.under(u/8,v/8))continue;
      const amt=Math.min(own,best*.5*rate);if(amt<2e-4)continue;if(down){this.put(i,j,c+amt);this.put(I,J,cn-amt)}else{this.put(I,J,cn+amt);this.put(i,j,c-amt)}}}

  /* ---------- digging ---------- */
  /* a tire that's turning faster than it's going, or sliding along without turning, or both. It takes a little off the ground under it with every lug, and whatever comes off goes the way the tread's headed: out behind when you spin, out front when you lock
     them up, off to the outside when you slide. A pile starts there. tx, tz: how fast the tread's going over the ground, and which way. rate: how far down that takes it, for every metre. loose: how much of it's lying loose on top, and comes off a lot
     quicker than that, which is soft. q: the tire's own patch, if it has one. Says how much came out */
  dig(c,fx,fz,lx,lz,wid,L,tx,tz,rate,low,loose,soft,q,mx=0,mz=0){const sp=Math.hypot(tx,tz),n=Math.min(4,Math.ceil(Math.hypot(mx,mz)/L)||1),amt=Math.min(.02,sp*rate/n),scrape=loose>0?Math.min(.02,sp*soft/n):0,hw=wid/2,W=this.W,R=Math.hypot(L,hw+.08);let out=0;if(!(amt>0))return 0;
    for(let k=0;k<n;k++){const cx=c[0]-mx*k/n,cz=c[2]-mz*k/n;for(let j=Math.ceil((cz-R)*8);j<=(cz+R)*8;j++)for(let i=Math.ceil((cx-R)*8);i<=(cx+R)*8;i++){const x=i/8-cx,z=j/8-cz,s=(x*fx+z*fz)/L,t=Math.abs(x*lx+z*lz);if(s*s>=1||t>hw+.08||!DIGS[W.surface(i/8,j/8)])continue;
      const was=this.at(i,j),d=(was<loose?Math.min(Math.max(scrape,amt),loose-was+amt):was>low?0:amt)*(1-s*s)*(1-smooth(hw-.05,hw+.08,t));if(d<1e-6)continue;this.put(i,j,was+d);out+=d;q?.took(i,j,d)}}
    if(!out)return 0;
    // standing still and spinning, half of it's in a pile right behind you and the rest is in somebody's lap. Once you're moving most of it gets plowed off to the sides, and that's the ridge down each side of a skid
    const ux=tx/sp,uz=tz/sp,al=Math.abs(ux*fx+uz*fz),ac=Math.abs(ux*lx+uz*lz),roll=Math.min(1,Math.hypot(mx,mz)*30),got=out*(.5+.35*roll),side=got*.3*roll,e=ac*L+al*hw+.13,far=al*(L+.30)+ac*(hw+.24)-.12*roll;
    // the rest of it's in the air. It comes down in handfuls, farther back the faster the tread's going
    this.up_+=out-got;if(this.up_>.03){const a=h_(this.n,7),b=h_(this.n,11)-.5,q=far+.35+Math.min(3.2,.3*sp)*a*a,v=this.up_;this.up_=0;this.heap(c[0]+ux*q-uz*b*q*.5,c[2]+uz*q+ux*b*q*.5,.3,v)}
    this.heap(c[0]+ux*far,c[2]+uz*far,.36-.1*roll,got-2*side);if(side>0){this.heap(c[0]-uz*e,c[2]+ux*e,.2,side);this.heap(c[0]+uz*e,c[2]-ux*e,.2,side)}return out}
  // some of it comes down here, but not in under a tire. v: how much
  heap(X,Z,r,v){const l=HEAP_,W=this.W;let n=0,sum=0;for(let j=Math.ceil((Z-r)*8);j<=(Z+r)*8;j++)for(let i=Math.ceil((X-r)*8);i<=(X+r)*8;i++){const d=((i/8-X)**2+(j/8-Z)**2)/r/r,w=(1-d)*(.5+h_(i,j));if(d<1&&W.surface(i/8,j/8)!==WOODS&&!this.under(i/8,j/8)){l[n++]=i;l[n++]=j;l[n++]=w;sum+=w}}
    for(let k=0;k<n;k+=3){const was=this.at(l[k],l[k+1]);if(was>-.36)this.put(l[k],l[k+1],Math.max(-.36,was-v*l[k+2]/sum))}}
  // a pile of loose dirt goes down flat when you drive on it. k: how much of the way, this time
  tamp(c,fx,fz,lx,lz,wid,L,k){const hw=wid/2+.05,R=Math.hypot(L,hw);for(let j=Math.ceil((c[2]-R)*8);j<=(c[2]+R)*8;j++)for(let i=Math.ceil((c[0]-R)*8);i<=(c[0]+R)*8;i++){const x=i/8-c[0],z=j/8-c[2],v=this.at(i,j);if(v>-.006||Math.abs(x*lx+z*lz)>hw||Math.abs(x*fx+z*fz)>L)continue;this.put(i,j,v*(1-k))}}
  // the track you'd have left getting here: back from (x, z) the way (dx, dz) says, d deep where the soil's like s
  came(x,z,dx,dz,far,wid,d,s){const o=SOIL_,n=wid/2+.16,x1=x+dx*far,z1=z+dz*far,k=s.k;for(let j=Math.ceil((Math.min(z,z1)-n)*8);j<=(Math.max(z,z1)+n)*8;j++)for(let i=Math.ceil((Math.min(x,x1)-n)*8);i<=(Math.max(x,x1)+n)*8;i++){const a=i/8-x,b=j/8-z,u=a*dx+b*dz,m=Math.abs(a*dz-b*dx);if(u<0||u>far||m>=n||this.at(i,j)>0)continue;this.soil(i/8,j/8,o);if(o.k===k&&o.t){const v=d*Math.min(1,o.d/s.d)*(1-smooth(wid/2-.05,n,m))*(1-smooth(far*.6,far,u));if(v>.004)this.put(i,j,v)}}}
  // something hard dragged through it. down: how far it was in
  scoop(x,z,r,down){const e=r+.09;for(let j=Math.ceil((z-e)*8);j<=(z+e)*8;j++)for(let i=Math.ceil((x-e)*8);i<=(x+e)*8;i++){const d=Math.hypot(i/8-x,j/8-z);if(d<e){const was=this.at(i,j),v=down*.9*(1-smooth(r-.04,e,d));if(v>.004&&this.W.surface(i/8,j/8)!==WOODS)this.put(i,j,Math.max(was,Math.max(0,was)+v))}}}
}
/* which spot it is that's in one of a tire's 32 by 32 slots, as a whole number that's never 0 and never too big for the list it goes in. Good for forty miles any way you go, for open country */
const spot_=(i,j)=>((i>>5&32767)<<16|j>>5&65535)+1|0,h_=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},SOIL_={},HEAP_=[],ROUND=new Int8Array([1,0,-1,0,0,1,0,-1,1,1,-1,1,1,-1,-1,-1]);
/* the patch of ground right around one tire, 32 spots each way, that rolls along with it. y: how high it was made. was: how far down it had been pushed before this tire got here. e: where it stops giving, which is what the tire feels */
class Bed{
  constructor(G){const F=()=>new Float32Array(1024),U=()=>new Uint8Array(1024);this.G=G;this.y=F();this.e=F();this.was=F();this.dug=F();this.seen=F();this.d=F();this.k=U();this.s=U();this.tag=new Int32Array(1024);this.i0=this.i1=this.j0=this.j1=0;this.gx=this.gz=this.lag=0;this.eye=1e9;this.v=0;this.own=false}
  get top(){return this.G.W.top}
  // own: it's sitting in a rut it already made, like when you come back to where you left off
  clear(own){this.tag.fill(0);this.own=!!own;this.lag=0;this.i0=this.i1=this.j0=this.j1=0}
  move(ic,jc,h){const{G,tag}=this,W=G.W,sky=this.v!==G.v,o=SOIL_;this.v=G.v;this.i0=ic-h;this.i1=ic+h;this.j0=jc-h;this.j1=jc+h;
    for(let j=jc-h;j<=jc+h;j++)for(let i=ic-h;i<=ic+h;i++){const K=i&31|(j&31)<<5,T=spot_(i,j),on=tag[K]===T;if(on&&!sky)continue;const x=i/8,z=j/8;G.soil(x,z,o);this.k[K]=o.k;this.d[K]=o.d;this.s[K]=o.s;if(on)continue;tag[K]=T;const c=G.at(i,j);this.y[K]=W.ground(x,z)+c;this.was[K]=this.own?Math.min(0,c):c;this.dug[K]=0;this.seen[K]=c}this.own=false}
  // work out where it gives to, now that the tire sinks z into mud or snow and the mat sags zm
  rest(z,zm){const{G,y,e,was,dug,seen,d,k}=this;for(let j=this.j0;j<=this.j1;j++)for(let i=this.i0;i<=this.i1;i++){const K=i&31|(j&31)<<5,c=G.at(i,j),q=k[K];if(c!==seen[K]){/* some other tire's been here, or somebody filled it in */if(c>seen[K]+.002||c<seen[K]-.03){was[K]=c;dug[K]=0}seen[K]=c}
      let g=c;if(q===MAT&&G.worn(i,j)<1){const v=Math.max(0,was[K])+zm;if(v>g)g=v}else if(q!==FIRM){let v=again(was[K],z,q)+dug[K];if(v>d[K])v=d[K];if(v>g)g=v;if(q===DRIFT&&g>d[K])g=d[K]}e[K]=y[K]-g}}
  ground(x,z){const u=x*8,v=z*8,i=Math.floor(u),j=Math.floor(v);if(i<this.i0||j<this.j0||i>=this.i1||j>=this.j1){const W=this.G.W,h=W.ground(x,z);this.gx=W.gx;this.gz=W.gz;return h}
    const a=u-i,b=v-j,e=this.e,r0=(j&31)<<5,r1=(j+1&31)<<5,c0=i&31,c1=i+1&31,h0=e[c0|r0],h2=e[c0|r1],p=e[c1|r0]-h0,q=e[c1|r1]-h2,l=h0+p*a,m=h2+q*a;this.gx=(p+(q-p)*b)*8;this.gz=(m-l)*8;return l+(m-l)*b}
  surface(x,z){const i=Math.round(x*8),j=Math.round(z*8);if(i<this.i0||j<this.j0||i>this.i1||j>this.j1)return this.G.W.surface(x,z);const K=i&31|(j&31)<<5,s=this.s[K];return this.k[K]===MAT?this.G.worn(i,j)<1?GRASS:MUD:s}
  // how high it was before anybody drove on it
  fresh(x,z){const i=Math.floor(x*8),j=Math.floor(z*8),a=x*8-i,b=z*8-j,y=this.y,h=(p,q)=>y[p&31|(q&31)<<5],l=h(i,j)+(h(i+1,j)-h(i,j))*a,m=h(i,j+1)+(h(i+1,j+1)-h(i,j+1))*a;return l+(m-l)*b}
  took(i,j,d){const K=i&31|(j&31)<<5;if(this.tag[K]===spot_(i,j)){this.dug[K]+=d;this.seen[K]=this.G.at(i,j)}}
  /* leave a rut the shape of what made it. It never goes any deeper than the tire already is. flat: half the length of a track, or 0 for a tire. go: how far it's come since last time. S: how deep it's in */
  press(c,fx,fz,lx,lz,tilt,R,wid,flat,reach,go,S){const{G,y,e,k,seen,tag,was}=this,kind=k[Math.round(c[0]*8)&31|(Math.round(c[2]*8)&31)<<5],hw=wid/2,lean=Math.max(.16,S/STAND[kind]),up=S>.03?BULGE[kind]*S:0,ext=hw-.05+lean+(up?.26:0),far=(flat||reach)+go,q=Math.hypot(ext,far);
    for(let j=Math.ceil((c[2]-q)*8);j<=(c[2]+q)*8;j++)for(let i=Math.ceil((c[0]-q)*8);i<=(c[0]+q)*8;i++){const K=i&31|(j&31)<<5;if(tag[K]!==spot_(i,j)||!k[K])continue;const x=i/8-c[0],z=j/8-c[2],t=x*lx+z*lz,m=Math.abs(t);if(m>ext)continue;let s=x*fx+z*fz;s=s>0?s:s<-go?s+go:0;if(Math.abs(s)>(flat||reach))continue;
      const have=G.at(i,j),n=hw-.05+lean;if(m<n){let g=y[K]-e[K];if(!flat)g=Math.min(g,y[K]-(c[1]+t*tilt-Math.sqrt(R*R-s*s)));if(k[K]===MAT&&G.worn(i,j)<1){const w=Math.max(0,was[K]);g=w+(g-w)*.2}g*=1-smooth(hw-.05,n,m);if(g>have+5e-4){G.put(i,j,g);seen[K]=G.at(i,j)}}
      else if(up&&Math.abs(s)<reach*.6){const h=Math.min(.09,up*Math.sin(Math.PI*clamp((m-n+.05)/.31,0,1))*(.55+.9*h_(i,j)));if(have<=0&&-h<have-5e-4){G.put(i,j,-h);seen[K]=G.at(i,j)}}}}
  dig(c,fx,fz,lx,lz,wid,L,tx,tz,rate,low,loose,soft,mx,mz){return this.G.dig(c,fx,fz,lx,lz,wid,L,tx,tz,rate,low,loose,soft,this,mx,mz)}
  // each spot of the mat under the tire
  under(c,fx,fz,lx,lz,wid,L,fn){const hw=wid/2+.04,q=Math.hypot(hw,L);for(let j=Math.ceil((c[2]-q)*8);j<=(c[2]+q)*8;j++)for(let i=Math.ceil((c[0]-q)*8);i<=(c[0]+q)*8;i++){const x=i/8-c[0],z=j/8-c[2];if(Math.abs(x*lx+z*lz)<hw&&Math.abs(x*fx+z*fz)<L&&this.k[i&31|(j&31)<<5]===MAT)fn(i,j)}}
  wear(c,fx,fz,lx,lz,wid,L,d){this.under(c,fx,fz,lx,lz,wid,L,(i,j)=>this.G.tear(i,j,d))}
  torn(c,fx,fz,lx,lz,wid,L){let n=0,t=0;this.under(c,fx,fz,lx,lz,wid,L,(i,j)=>{n++;if(this.G.worn(i,j)>=1)t++});return n?t/n:0}
}

const NX=new Float64Array([1,-1,1,-1,.7,.7,-.7,-.7]),NY=new Float64Array([.7,.7,-.7,-.7,1,-1,1,-1]);
// what a word turns into, without raising the whole mountain to find out
/* How fast a mountain creek runs, in metres a second: d is how deep, s is how steep. This is Jarrett's, from measuring creeks in the Colorado Rockies. Deep water runs a lot faster than shallow, because less of it is dragging on rocks.
   Steep hardly matters, because a steep creek is mostly rocks */
const creekSpeed=(d,s)=>3.11*Math.pow(.9*d,.83)*Math.pow(s,.12);
const nameOf=(map,r)=>map==='yard'?'Test yard':map==='open'?WORDS[Math.floor(r()*WORDS.length)]+[' Country',' Range',' Country'][Math.floor(r()*3)]:map==='granite'?WORDS[Math.floor(r()*WORDS.length)]+[' Basin',' Crags',' Divide',' Basin',' Lakes'][Math.floor(r()*5)]:map==='forest'||map==='burn'?WORDS[Math.floor(r()*WORDS.length)]+[' Creek',' Creek',' Creek',' Fork',' Gulch'][Math.floor(r()*5)]:WORDS[Math.floor(r()*WORDS.length)]+' '+ENDS[Math.floor(r()*ENDS.length)],placeName=(map,seed)=>nameOf(map,rng(hash(String(seed)+'|'+map)));
class World{
  constructor(map,seed){this.map=MAPS[map]?map:'idaho';this.seed=String(seed);const r=rng(hash(this.seed+'|'+this.map));this.R=r;this.name=nameOf(this.map,r);
    const p=new Uint8Array(512),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)p[i]=a[i&255];this.p=p;
    this.h=new Float32Array(GW*GW);this.surf=new Uint8Array(GW*GW);this.shade=new Uint8Array(GW*GW).fill(128);this.jx=new Float32Array(GW*GW);this.jz=new Float32Array(GW*GW);this.f=new Float32Array(FW*FW);
    this.gx=0;this.gz=0;this.top=1e6;this.water=null;this.half=HALF;this.size=MAP;this.trees=[];this.plants=[];this.spots=[];this.route=[];this.grid=new Map();this.builds=[]}
  // some places only want the noise it rolls, and not 30 MB of empty land to go with it
  noiseOnly(){for(const k of['h','surf','shade','jx','jz','f'])this[k]=null;return this}
  n(x,y){const p=this.p,X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=X&255,b=Y&255,U=u*u*u*(u*(u*6-15)+10),V=v*v*v*(v*(v*6-15)+10),A=p[a]+b,B=p[a+1&255]+b,h0=p[A&511]&7,h1=p[B&511]&7,h2=p[A+1&511]&7,h3=p[B+1&511]&7,u1=u-1,v1=v-1,l0=NX[h0]*u+NY[h0]*v,l2=NX[h2]*u+NY[h2]*v1,m=l0+U*(NX[h1]*u1+NY[h1]*v-l0);return m+V*(l2+U*(NX[h3]*u1+NY[h3]*v1-l2)-m)}
  fbm(x,y,o){let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=a*this.n(x+i*17.3,y-i*9.1);t+=a;a*=.5;x*=2.03;y*=2.03}return s/t}
  ridge(x,y,o){let s=0,a=1,t=0;for(let i=0;i<o;i++){const q=1-Math.abs(this.n(x+i*31.7,y+i*11.9))*1.75;s+=a*q*q;t+=a;a*=.5;x*=2.1;y*=2.1}return s/t}
  // what's been done to the ground. Made the first time anything asks
  get ruts(){return this.ruts_??=new Ruts(this)}
  // somebody pushed a spot down
  dent(i,j,d){i+=GN;j+=GN;if(i>=0&&j>=0&&i<FW&&j<FW)this.f[i+j*FW]-=d}
  // ground that's deep all the way down, whatever the weather. o: what Ruts.soil fills in
  bog(x,z,o){for(const b of this.bogs||[]){const e=Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z);if(e<=0)continue;const u=(z-b.z0)/(b.z1-b.z0),q=1+.10*this.n(x*.5+7,z*.5);o.k=b.k;o.d=lerp(b.d[0],b.d[1],smooth(0,.7,u))*smooth(0,.9,e);o.p=lerp(b.p[0],b.p[1],u)*q;o.t=smooth(.06,.14,o.d);if(b.k===MIRE){o.s=MUD;o.r=.009;o.low=o.d+.1}else{o.s=GRASS;o.r=.002;o.low=.3}return true}return false}

  /* ---------- what physics asks ---------- */
  ground(x,z){let u=(x+HALF)/FC,v=(z+HALF)/FC;u=u<0?0:u>FN-.001?FN-.001:u;v=v<0?0:v>FN-.001?FN-.001:v;const i=u|0,j=v|0,a=u-i,b=v-j,k=i+j*FW,f=this.f,h0=f[k],h1=f[k+1],h2=f[k+FW],h3=f[k+FW+1],p=h1-h0,q=h3-h2;this.gx=(p+(q-p)*b)/FC;const l=h0+p*a,m=h2+q*a;this.gz=(m-l)/FC;return l+(m-l)*b}
  surface(x,z){const i=clamp(Math.round((x+HALF)/CELL),0,GN),j=clamp(Math.round((z+HALF)/CELL),0,GN);return this.surf[i+j*GW]}
  level(){return this.water??-1e9} // how high the water stands at a spot
  // which way the water's going at a spot d metres deep, and how fast, in metres a second. The pit in the yard just sits there
  flow(x,z,d,o){o[0]=o[1]=0;const r=this.race;if(r){if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)o[1]=creekSpeed(d,.03)*(.5+.5*smooth(r.z0,r.z0+3,z))}else if(this.map==='idaho'){const k=(this.creekAt(x+2)-this.creekAt(x-2))/4,v=creekSpeed(d,.012)/Math.sqrt(1+k*k);o[0]=v;o[1]=v*k}return o}
  isWater(x,z){return this.water!=null&&this.ground(x,z)<this.water}
  treesNear(x,z,r){const o=[];for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){const c=this.grid.get(i+','+j);if(c)for(const t of c)if(!t.down&&Math.hypot(t.x-x,t.z-z)<r)o.push(t)}if(this.posts)for(const t of this.posts)if(Math.hypot(t.x-x,t.z-z)<r)o.push(t);return o}

  /* ---------- the long shape of the land, usable past the edge of the map for scenery ---------- */
  macro(x,z){const m=this.map,s=this.sum,wx=x+24*this.n(x*.0115,z*.0115+5)+6*this.n(x*.03,z*.03+5),wz=z+22*this.n(x*.0115+40,z*.0115)+6*this.n(x*.03+40,z*.03),d=Math.hypot((wx-s.x)*this.sx,wz-s.z),P=MAPS[m].peak,u=clamp(1-d/168,0,1),up=smooth(-92,-46,z+7*this.n(x*.03,3.3));
    let h=P*Math.pow(u,1.32);const rough=clamp(h/P*2.2,0,1);
    if(m==='red'){h+=rough*4.2*this.fbm(x*.022,z*.022,3)+rough*1.8*(this.ridge(x*.045,z*.045,2)-.5)}
    else{h+=rough*(m==='snow'?3.2:6)*this.fbm(x*.021,z*.021,3)+rough*(m==='snow'?1.6:3.4)*(this.ridge(x*.034+9,z*.034,3)-.5)}
    h=h*up+(1-up)*.25;h+=.9*this.fbm(x*.03+70,z*.03,2)*(1-rough*.5)+.6;return h}
  *make(){
    const m=this.map,r=this.R;this.sum={x:(r()-.5)*64,z:52+r()*22};this.sx=.82+r()*.36;this.start={x:(r()-.5)*50,z:-106,yaw:0};
    if(m==='yard'){yield*this.yard()}else{yield*this.land();yield*this.rocks()}
    yield .53;if(m!=='yard')yield*this.line();yield .7;this.growAO();yield .78;yield*this.fine();yield .92;this.life();this.places();this.top=this.max+.5;yield 1}

  *land(){
    const m=this.map,h=this.h,S=this.surf,r=this.R,creek=m==='idaho'?-64+r()*8:null,cw=r()*50;this.creekAt=x=>creek==null?1e9:creek+9*Math.sin(x*.035+cw)+4*this.n(x*.05,8.8);if(creek!=null)this.water=.12;
    for(let j=0;j<GW;j++){for(let i=0;i<GW;i++){const k=i+j*GW,edge=i===0||j===0||i===GN||j===GN,jx=edge?0:(r()-.5)*.62*CELL,jz=edge?0:(r()-.5)*.62*CELL;this.jx[k]=jx;this.jz[k]=jz;const x=i*CELL-HALF+jx,z=j*CELL-HALF+jz;
        let y=this.macro(x,z),s=GRASS;const near=smooth(8,20,Math.hypot(x-this.start.x,z-this.start.z)),pk=Math.hypot(x-this.sum.x,z-this.sum.z),hill=smooth(3,12,y);
        if(m==='red'){
          // cliff bands with gaps in them, then small ledges, then smooth slickrock
          const cl=smooth(-.12,.28,this.n(x*.026+3,z*.026))*hill*smooth(7,20,pk),lg=smooth(-.05,.3,this.n(x*.043,z*.043+50))*hill;
          if(cl>0){const st=4.6,f=y/st+.12*this.n(x*.06,z*.06),b=Math.floor(f),u=f-b;y+=cl*((b+smooth(.7,.97,u)*.86+u*.14-.12*this.n(x*.06,z*.06))*st-y)*.55}
          const dome=smooth(.0,.3,this.n(x*.02+80,z*.02))*hill;if(dome>0)y+=dome*1.9*Math.abs(this.n(x*.07,z*.07+7));
          if(lg>0){const st=.5+.16*this.n(x*.02,z*.02+30),w=.35*this.n(x*.11,z*.11),f=y/st+w,b=Math.floor(f),u=f-b;y+=lg*((b+smooth(.62,.93,u)-w)*st-y)*.9}
          const slope=this.n(x*.055+20,z*.055),edgy=y+5*this.n(x*.028+90,z*.028)+1.6*this.n(x*.11,z*.11),sand=edgy<5.5?smooth(-.2,.15,slope)+(1-smooth(2.5,8,edgy)):smooth(.32,.5,slope);s=sand>.55&&lg<.55&&cl<.5?SAND:ROCK;if(s===SAND)y+=.045*Math.sin(x*1.9+z*.7+4*this.n(x*.2,z*.2))*(1-lg);if(s===SAND&&y>5&&sand<.8)s=GRAVEL}
        else{
          const out=smooth(.02,.3,this.n(x*.03+60,z*.03)+.16*smooth(12,40,y)-(m==='snow'?.1:.04))*hill*smooth(4,10,pk);
          if(out>0){const st=1.15+.5*this.n(x*.02,z*.02+30),w=.45*this.n(x*.08,z*.08),f=y/st+w,b=Math.floor(f),u=f-b;y+=out*((b+smooth(.55,.95,u)*.8+u*.2-w)*st-y)*.8}
          const g=this.n(x*.038,z*.038+20)+.3*this.n(x*.17,z*.17),hi=y+7*this.n(x*.03+15,z*.03)+2*this.n(x*.13,z*.13);s=out>.6?ROCK:out>.38?GRAVEL:hi>33?(g>.2?ROCK:GRAVEL):hi>11?(g>.2?DIRT:DUFF):g>.2?DIRT:GRASS;
          y+=(.055*this.n(x*.5,z*.5)+.03*this.n(x*1.3,z*1.3))*(1-out);if(m==='idaho'&&hi>35&&this.n(x*.06+44,z*.06)+.3*this.n(x*.2,z*.2)>.16-.012*(hi-35))s=SNOW;
          if(m==='snow'){const wind=this.n(x*.045+7,z*.045)+.12*smooth(10,24,y);if(s!==ROCK||wind<.05){if(wind<.3||y<6){const drift=.34*(1-smooth(-.4,.2,wind));y+=drift;s=SNOW}}}
          if(creek!=null){const c=this.creekAt(x),d=Math.abs(z-c),w=3.4+1.1*this.n(x*.09,2.2);if(d<w+11){const bed=-.34+.1*this.n(x*.3,z*.3),bank=smooth(w-1.4,w+10.5,d);y=bed+(Math.max(y,.42)-bed)*bank;if(d<w+.4)s=GRAVEL;else if(d<w+2.4)s=this.n(x*.12,z*.12)>.05?MUD:DIRT}else if(y<.42)y=.42}}
        // a gentle pad to start on, and room to park at the top
        if(near<1){const f=this.padH??=this.macro(this.start.x,this.start.z);y=f+(y-f)*near;if(near<.6&&m!=='red'&&m!=='snow')s=this.n(x*.3,z*.3)>0?DIRT:GRASS}
        if(pk<9){const f=this.sumH??=Math.max(this.macro(this.sum.x,this.sum.z),MAPS[m].peak*.93),q=smooth(3.5,9,pk);y=f+(y-f)*q}
        h[k]=y;S[k]=s}if(j%(64/BREATHS)===0)yield .02+.33*j/GW}}

  /* boulders: chunky blocks cut by flat planes, dropped on the hill */
  stamp(cx,cz,r,ht,flat=.3,surf=ROCK){const R=this.R,h=this.h,ci=(cx+HALF)/CELL,cj=(cz+HALF)/CELL,q=Math.ceil(r*1.35/CELL),i0=Math.max(1,Math.floor(ci-q)),i1=Math.min(GN-1,Math.ceil(ci+q)),j0=Math.max(1,Math.floor(cj-q)),j1=Math.min(GN-1,Math.ceil(cj+q));if(i0>=i1||j0>=j1)return;
    const K=5+Math.floor(R()*3),a0=R()*6.28,side=[],tops=[],str=.72+R()*.5;for(let k=0;k<K;k++){const a=a0+(k+(R()-.5)*.5)/K*6.283,st=1.5+R()*2.4;side.push([Math.cos(a),Math.sin(a)*str,r*(.74+R()*.3),st])}for(let k=0;k<3;k++)tops.push([(R()-.5)*2*flat,(R()-.5)*2*flat,ht*(.82+R()*.22)]);
    const base=h[Math.round(ci)+Math.round(cj)*GW]-r*.1,tone=60+Math.floor(R()*150);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=i+j*GW,dx=i*CELL-HALF+this.jx[k]-cx,dz=j*CELL-HALF+this.jz[k]-cz;let v=1e9;for(const t of tops)v=Math.min(v,t[2]+t[0]*dx+t[1]*dz);for(const p of side)v=Math.min(v,(p[2]-dx*p[0]-dz*p[1])*p[3]);if(v>0&&base+v>h[k]){h[k]=base+v;this.surf[k]=surf;this.shade[k]=tone}}}
  *rocks(){const R=this.R,m=this.map,N=m==='red'?1500:m==='snow'?900:1500;this.garden={x:0,z:0};
    // the boulder garden sits part way up, off to one side
    const a=(R()-.5)*1.5,q=.38+R()*.2;this.garden={x:clamp(lerp(this.sum.x,this.start.x,q)+Math.sin(a)*42,-95,95),z:lerp(this.sum.z,this.start.z,q)};
    for(let i=0;i<(m==='snow'?14:26);i++){const x=(R()-.5)*230,z=-50+R()*165;if(Math.hypot(x-this.sum.x,z-this.sum.z)<12)continue;this.stamp(x,z,3+R()*4.5,.5+R()*1.3,.12)}
    for(let i=0;i<N;i++){const x=(R()-.5)*244,z=(R()-.5)*244,d=this.n(x*.04+11,z*.04)+.22*smooth(-60,0,z);if(d<.05+R()*.22&&R()<.86)continue;if(Math.hypot(x-this.start.x,z-this.start.z)<13||Math.hypot(x-this.sum.x,z-this.sum.z)<7||Math.abs(z-this.creekAt(x))<2)continue;const u=R(),r=.2+1.55*u*u*u*u+.25*u;this.stamp(x,z,r,r*(.55+R()*.5));if(i%300===0)yield .38+.08*i/N}
    for(let i=0;i<150;i++){const t=R()*6.28,d=Math.sqrt(R())*15,x=this.garden.x+Math.cos(t)*d*1.25,z=this.garden.z+Math.sin(t)*d,r=.32+R()*R()*.85;this.stamp(x,z,r,r*(.6+R()*.4))}
    if(m==='idaho')for(let i=0;i<40;i++){const x=(R()-.5)*240,z=this.creekAt(x)+(R()-.5)*8;const r=.18+R()*.4;this.stamp(x,z,r,r*.7)}yield .5}

  /* ---------- prove there is a way up ----------
     Find the cheapest line from the start to the top on a 1 m grid, counting steepness against the grip there, side slope and steps.
     Then grade that one line: cap how steep it gets and how tall its ledges are. The rest of the mountain stays as rough as it came out. */
  solve(){const n=MAP,W=n+1,H=new Float32Array(W*W),st=new Float32Array(W*W),mu=new Float32Array(W*W),ss=this.start,sm=this.sum,h=this.h,S=this.surf;
    for(let j=0;j<W;j++)for(let i=0;i<W;i++){let s=0,lo=1e9,hi=-1e9,g=0;const ci=clamp(i*4,3,GN-3),cj=clamp(j*4,3,GN-3);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const y=h[ci+a+(cj+b)*GW];s+=y;if(a*a+b*b<=5){if(y<lo)lo=y;if(y>hi)hi=y}}for(const a of[-2,0,2])for(const b of[-2,0,2])g+=SURF[S[ci+a+(cj+b)*GW]].mu;const k=i+j*W;H[k]=s/49;st[k]=hi-lo;mu[k]=g/9}
    const cost=new Float64Array(W*W).fill(1e9),from=new Int32Array(W*W).fill(-1),heap=[],push=(c,k)=>{let i=heap.length;heap.push(0);while(i){const p=i-1>>1;if(heap[p][0]<=c)break;heap[i]=heap[p];i=p}heap[i]=[c,k]},pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let l=2*i+1;if(l>=heap.length)break;if(l+1<heap.length&&heap[l+1][0]<heap[l][0])l++;if(heap[l][0]>=e[0])break;heap[i]=heap[l];i=l}heap[i]=e}return t};
    const id=(x,z)=>Math.round(x+HALF)+Math.round(z+HALF)*W,s0=id(ss.x,ss.z+4),s1=id(sm.x,sm.z);cost[s0]=0;push(0,s0);
    while(heap.length){const[c,k]=pop();if(c>cost[k])continue;if(k===s1)break;const i=k%W,j=k/W|0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const x=i+a,y=j+b;if(x<6||y<6||x>n-6||y>n-6)continue;const q=x+y*W,d=a&&b?1.4142:1,gr=(H[q]-H[k])/d,rel=Math.abs(gr)/(mu[q]*.72),sl=Math.hypot(H[q+1]-H[q-1],H[q+W]-H[q-W])/2,side=Math.max(0,sl-Math.abs(gr)),step=Math.max(0,st[q]-sl*1.15);
        const e=c+d*(1+3*rel*rel*rel*rel+25*Math.max(0,rel-.9)+(side/.36)**4+(step/.34)**3+(mu[q]<.45&&this.map!=='snow'?1.2:0));if(e<cost[q]){cost[q]=e;from[q]=k;push(e,q)}}}
    const path=[];for(let k=s1;k>=0;k=from[k])path.push(k);path.reverse();const N=path.length,xy=path.map(k=>[k%W-HALF,(k/W|0)-HALF]);
    return path.map((k,i)=>{let x=0,z=0,c=0;for(let j=Math.max(0,i-3);j<=Math.min(N-1,i+3);j++){x+=xy[j][0];z+=xy[j][1];c++}return{x:x/c,z:z/c,mu:mu[k]}})}
  avg(i,j){const h=this.h;let s=0;for(const a of[-6,-3,0,3,6])for(const b of[-6,-3,0,3,6])s+=h[clamp(i+a,0,GN)+clamp(j+b,0,GN)*GW];return s/25}
  *line(){const tough=.86+this.R()*.34,lim=.1+.09*(tough-.86)/.34;let pts=this.solve();yield .57;
    // resample every half metre, then relax the profile until nothing is too steep
    const P=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(d/.5));for(let k=0;k<n;k++){const t=k/n;P.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),mu:lerp(a.mu,b.mu,t)})}}P.push(pts[pts.length-1]);
    const N=P.length,y=new Float64Array(N),r0=new Float64Array(N);for(let i=0;i<N;i++)r0[i]=this.avg(Math.round((P[i].x+HALF)/CELL),Math.round((P[i].z+HALF)/CELL));for(let i=0;i<N;i++){let s=0,c=0;for(let j=Math.max(0,i-4);j<=Math.min(N-1,i+4);j++){s+=r0[j];c++}y[i]=s/c}
    for(let k=0;k<900;k++){let big=0;for(let q=1;q<N;q++){const i=k&1?N-q:q,d=Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z)||.01,m=d*P[i].mu*(this.map==="snow"?.6:.52)*tough,e=y[i]-y[i-1],o=e>m?e-m:e<-m?e+m:0;if(o){big=Math.max(big,Math.abs(o));if(i-1>0)y[i-1]+=o/2;if(i<N-1)y[i]-=o/2}}if(big<.002)break}
    yield .6;
    const h=this.h,best=new Map(),Q=Math.ceil(5.4/CELL);for(let i=0;i<N;i++){const ci=Math.round((P[i].x+HALF)/CELL),cj=Math.round((P[i].z+HALF)/CELL);for(let b=-Q;b<=Q;b++)for(let a=-Q;a<=Q;a++){const u=ci+a,v=cj+b;if(u<4||v<4||u>GN-4||v>GN-4)continue;const d=Math.hypot(u*CELL-HALF-P[i].x,v*CELL-HALF-P[i].z);if(d>5.4)continue;const k=u+v*GW,o=best.get(k);if(!o||d<o[0])best.set(k,[d,y[i]])}}
    const out=[];for(const[k,[d,t]]of best){const i=k%GW,j=k/GW|0,w=1-smooth(2,5.4,d),det=clamp(h[k]-this.avg(i,j),-lim,lim);out.push(k,h[k]+(t+det-h[k])*w)}for(let i=0;i<out.length;i+=2)h[out[i]]=out[i+1];yield .66;
    pts=this.solve();this.route=pts.map(p=>[p.x,p.z]);
    let steep=0,ledge=0,len=0;const at=(x,z)=>h[clamp(Math.round((x+HALF)/CELL),0,GN)+clamp(Math.round((z+HALF)/CELL),0,GN)*GW];for(let i=2;i<pts.length-2;i++){const a=pts[i-2],b=pts[i+2],d=Math.hypot(a.x-b.x,a.z-b.z)||1,g=(this.avg(Math.round((b.x+HALF)/CELL),Math.round((b.z+HALF)/CELL))-this.avg(Math.round((a.x+HALF)/CELL),Math.round((a.z+HALF)/CELL)))/d;steep=Math.max(steep,Math.atan(g)*57.3);len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);
      const ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;for(const o of[-.75,.75]){const x=pts[i].x-uz*o,z=pts[i].z+ux*o;ledge=Math.max(ledge,at(x+ux*.3,z+uz*.3)-at(x-ux*.3,z-uz*.3)-Math.max(0,g)*.6)}}
    this.rate={steep,ledge:ledge*39.37,length:len,score:clamp(Math.round((steep-13)*.24+(ledge*39.37-7)*.26+(this.map==='snow'?2:0)),1,10)}}

  /* soft shadow in the creases */
  growAO(){const h=this.h,b=new Float32Array(GW*GW),t=new Float32Array(GW*GW),q=5,w=2*q+1;for(let j=0;j<GW;j++){let s=0;for(let i=-q;i<=q;i++)s+=h[clamp(i,0,GN)+j*GW];for(let i=0;i<GW;i++){t[i+j*GW]=s/w;s+=h[Math.min(GN,i+q+1)+j*GW]-h[Math.max(0,i-q)+j*GW]}}/* up and down gets done a row at a time, with a running total for every column. The same sums in the same order, and the computer doesn't have to go looking for every number */const S=new Float64Array(GW);for(let j=-q;j<=q;j++)for(let i=0,o=clamp(j,0,GN)*GW;i<GW;i++)S[i]+=t[i+o];for(let j=0;j<GW;j++)for(let i=0,o=j*GW,a=Math.min(GN,j+q+1)*GW,z=Math.max(0,j-q)*GW;i<GW;i++){b[i+o]=S[i]/w;S[i]+=t[i+a]-t[i+z]}
    this.ao=new Uint8Array(GW*GW);let mx=-1e9;for(let k=0;k<b.length;k++){this.ao[k]=255*clamp(.92+(h[k]-b[k])*1.05,.5,1.12)/1.12;if(h[k]>mx)mx=h[k]}this.max=mx}
  /* copy the triangles onto the fine grid physics uses */
  *fine(){const f=this.f,h=this.h,jx=this.jx,jz=this.jz,I=1/FC;const tri=(ax,az,ah,bx,bz,bh,cx,cz,ch)=>{const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)return;const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-1e-4)),x1=Math.min(FN,Math.floor(Math.max(ax,bx,cx)+1e-4)),z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-1e-4)),z1=Math.min(FN,Math.floor(Math.max(az,bz,cz)+1e-4)),e=-1e-3;for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(u>=e&&v>=e&&w>=e)f[x+z*FW]=u*ah+v*bh+w*ch}};
    for(let j=0;j<GN;j++){for(let i=0;i<GN;i++){const a=i+j*GW,b=a+1,c=a+GW+1,d=a+GW,ax=2*i+jx[a]*I,az=2*j+jz[a]*I,bx=2*i+2+jx[b]*I,bz=2*j+jz[b]*I,cx=2*i+2+jx[c]*I,cz=2*j+2+jz[c]*I,dx=2*i+jx[d]*I,dz=2*j+2+jz[d]*I;if(i+j&1){tri(ax,az,h[a],bx,bz,h[b],cx,cz,h[c]);tri(ax,az,h[a],cx,cz,h[c],dx,dz,h[d])}else{tri(ax,az,h[a],bx,bz,h[b],dx,dz,h[d]);tri(bx,bz,h[b],cx,cz,h[c],dx,dz,h[d])}}if(j%(96/BREATHS)===0)yield .78+.14*j/GN}}

  /* ---------- trees and brush ---------- */
  life(){const R=this.R,m=this.map,near=(x,z)=>{for(const p of this.route)if(Math.abs(p[0]-x)<2.9&&Math.abs(p[1]-z)<2.9)return true;return false},steep=(x,z)=>{this.ground(x,z);return Math.hypot(this.gx,this.gz)},add=t=>{this.trees.push(t);const k=Math.floor(t.x/8)+','+Math.floor(t.z/8);this.grid.has(k)||this.grid.set(k,[]);this.grid.get(k).push(t)};
    const want=m==='red'?70:m==='yard'?60:m==='snow'?430:620;let tries=0;while(this.trees.length<want&&tries++<want*26){const x=(R()-.5)*250,z=(R()-.5)*250,s=this.surface(x,z),den=this.n(x*.025+33,z*.025);
      if(m==='yard'?Math.abs(x)<78&&Math.abs(z)<84:Math.hypot(x-this.start.x,z-this.start.z)<13||Math.hypot(x-this.sum.x,z-this.sum.z)<11)continue;if(m!=='yard'&&(den<-.12+R()*.3||s===ROCK&&R()<.9||s===CONCRETE))continue;if(steep(x,z)>.72||this.isWater(x,z)||Math.abs(z-this.creekAt?.(x))<4)continue;if(m!=='yard'&&near(x,z)||this.treesNear(x,z,m==='red'?6:3.7).length)continue;
      const big=R();add({x,z,y:this.ground(x,z),r:m==='red'?.13+.1*big:.13+.17*big,h:m==='red'?2.2+1.6*big:5.5+7*big*big+2*R(),kind:m==='red'?'juniper':'pine',tone:R(),turn:R()*6.28})}
    const P=m==='red'?900:0;for(let i=0;i<P;i++){const x=(R()-.5)*250,z=(R()-.5)*250;if(this.surface(x,z)===ROCK&&R()<.75||steep(x,z)>.6||Math.hypot(x-this.sum.x,z-this.sum.z)<5)continue;this.plants.push({x,z,y:this.ground(x,z),s:.5+R()*.9,tone:R(),turn:R()*6.28})}}

  /* ---------- places worth finding ---------- */
  places(){const S=this.spots,add=(id,name,x,z,r=5)=>S.push({id,name,x,z,y:this.ground(x,z),r});if(this.map==='yard')return;
    add('summit',this.name+' summit',this.sum.x,this.sum.z,5);add('garden','Boulder garden',this.garden.x,this.garden.z,5);
    if(this.map==='idaho'){let b=1e9,bx=0;for(const p of this.route){const d=Math.abs(p[1]-this.creekAt(p[0]));if(d<b){b=d;bx=p[0]}}const x=clamp(bx+(this.R()<.5?-1:1)*(22+this.R()*16),-100,100);add('creek','Creek crossing',x,this.creekAt(x),4.5)}
    // a second high point away from the summit
    let best=null;for(let i=0;i<900;i++){const x=(this.R()-.5)*200,z=-30+this.R()*140,y=this.ground(x,z);if(Math.hypot(x-this.sum.x,z-this.sum.z)<46||Math.hypot(x-this.garden.x,z-this.garden.z)<24)continue;const v=y-.5*Math.max(this.ground(x+9,z),this.ground(x-9,z),this.ground(x,z+9),this.ground(x,z-9));if(!best||v>best.v)best={x,z,v}}if(best)add('overlook','Overlook',best.x,best.z);
    // the biggest climbable step on the hill
    let led=null;for(let i=0;i<5000;i++){const x=(this.R()-.5)*190,z=-30+this.R()*110,y=this.ground(x,z),up=this.ground(x+(this.sum.x-x)/Math.hypot(this.sum.x-x,this.sum.z-z)*.7,z+(this.sum.z-z)/Math.hypot(this.sum.x-x,this.sum.z-z)*.7)-y;if(up<.55||up>.95||S.some(s=>Math.hypot(s.x-x,s.z-z)<26))continue;const v=-Math.abs(up-.75);if(!led||v>led.v)led={x,z,v,up}}if(led)add('ledge','The '+Math.round(led.up*39.37)+' inch ledge',led.x,led.z,4)}

  /* ---------- the test yard: everything flat, square and measured ---------- */
  *yard(){const h=this.h,S=this.surf;this.start={x:0,z:-62,yaw:0};this.sum={x:0,z:0};this.water=-.28;const T=Math.tan,d=Math.PI/180,B=this.builds=[];
    const box=(name,x0,x1,z0,z1,f,s=CONCRETE)=>B.push({name,x0,x1,z0,z1,f,s});
    box('Flex ramp, 20 degrees',-29,-28,-22,-14.6,(x,z)=>Math.min(2.7,(z+22)*T(20*d)));
    [12,18,24,30,36].forEach((n,i)=>box(n+' inch ledge',-10+i*7,-4.6+i*7,-24,-14,(x,z)=>z<-17?n*IN:n*IN*clamp((-14-z)/3,0,1)));
    [25,35,45].forEach((a,i)=>box(a+' degree climb',-34+i*8,-28+i*8,20,64,(x,z)=>{const u=z-20,top=7,run=top/T(a*d);return u<run?u*T(a*d):u<run+6?top:Math.max(0,top-(u-run-6)*.36)}));
    for(let i=0;i<10;i++){const l=i%2;box('Frame twister',14+(l?0:1.25),15.15+(l?0:1.25),16+i*1.9,17.9+i*1.9,(x,z)=>.52*Math.sin((z-16-i*1.9)/1.9*Math.PI),DIRT)}
    box('Side hill, 20 to 38 degrees',36,44,-24,24,(x,z)=>(x-36)*T((20+18*clamp((z+24)/44,0,1))*d)*smooth(-24,-19,z)*(1-smooth(20,24,z)),DIRT);
    for(let i=0;i<12;i++)box('Whoops',-46,-40,-24+i*4,-20+i*4,(x,z)=>.42*Math.sin((z+24-i*4)/4*Math.PI)**2,DIRT);
    box('Stairs',26,30.5,-24,-12,(x,z)=>clamp(Math.floor((z+24)/.29)+1,0,10)*.178);
    box('Water pit, 34 inches',-20,-9,-52,-38,(x,z)=>-1.14*smooth(0,3.2,Math.min(z+52,-38-z))*smooth(0,1.2,Math.min(x+20,-9-x)),MUD);
    /* Four crossings side by side on one creek, each a foot deeper than the last, and it runs as fast as a real one that deep. Gravel all the way across, and banks anything can climb. It comes out of one pipe and goes down another,
       and whoever doesn't make it across ends up on the bar at the bottom end. You drive these across the yard instead of up it, so the signs are around on that side. x: the middle of it */
    const r=this.race={x0:27,x1:47,z0:30,z1:69,x:37},deep=(x,z)=>{const t=(z-36.75)/7.5,i=Math.floor(t),p=1-smooth(1,2.2,Math.abs(x-r.x));return z<33?lerp(lerp(-11,9,p),12,(z-30)/3):z>62.5?lerp(48,lerp(-12,9,p),(z-62.5)/6.5):12+12*clamp(i+smooth(.25,.75,t-i),0,3)},bed=(x,z)=>Math.min(0,-.28-deep(x,z)*IN+Math.max(0,Math.abs(x-r.x)-2.5)*.27+.05*this.n(x*.8,z*.8));
    for(let i=0;i<4;i++){const z0=33+i*7.5,n=`Running water, ${12+i*12} inches`;box(n,r.x0,r.x1,i?z0:r.z0,i<3?z0+7.5:r.z1,bed,GRAVEL);B[B.length-1].sign=[r.x0-1,z0+1.5,Math.PI/2,.36,1.3]}
    // where the shop goes (yard.js). Pull up to it and there's a button to go back in (controls.js)
    this.shop={x0:3,x1:15,z0:54.5,z1:62.5};
    // that's all the water there is. Anything else that gets dug that far down is just a hole
    this.isWater=(x,z)=>(x>-21&&x<-8&&z>-53&&z<-37||x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)&&World.prototype.isWater.call(this,x,z);
    // two places to get stuck on purpose. The mud's a foot deep where you drive in and better than two at the far end, and softer the farther you go. The muskeg holds you up until it doesn't
    this.bogs=[{x0:-36,x1:-26,z0:-60,z1:-36,k:MIRE,d:[.30,.66],p:[42,30]},{x0:31,x1:41,z0:-60,z1:-36,k:MAT,d:[1.2,1.2],p:[5,5]}];for(const[b,n]of[[this.bogs[0],'Mud pit, 1 to 2 feet'],[this.bogs[1],'Muskeg']])box(n,b.x0,b.x1,b.z0,b.z1,(x,z)=>(-.055+.02*this.n(x*.9,z*.9))*smooth(0,.6,Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z)),b.k===MAT?GRASS:MUD);
    for(let j=0;j<GW;j++){for(let i=0;i<GW;i++){const x=i*CELL-HALF,z=j*CELL-HALF,k=i+j*GW,lot=Math.max(Math.abs(x)-56,Math.abs(z)-70),g=smooth(0,10,lot);let y=g*(1.1*this.fbm(x*.03,z*.03,3)+.5),s=lot>1.5+2*this.n(x*.1,z*.1)?(this.n(x*.08,z*.08)>.1?DIRT:GRASS):GRAVEL;if(lot<0)y+=.012*this.n(x*.9,z*.9);for(const b of B)if(x>=b.x0-1e-6&&x<=b.x1+1e-6&&z>=b.z0-1e-6&&z<=b.z1+1e-6){const v=b.f(x,z);if(v>.004||v<-.01){y=v;s=b.s}}h[k]=y;S[k]=s}if(j%128===0)yield .1+.3*j/GW}
    this.water=-.28;this.stones=[];for(let i=0;i<70;i++){const x=12+this.R()*15,z=-46+this.R()*14,r=.25+this.R()*.42,t=r*(.65+this.R()*.4);this.stones.push([x,z,r,t]);this.stamp(x,z,r,t)}}
}
if(typeof module!=='undefined')module.exports={World,MAPS};
