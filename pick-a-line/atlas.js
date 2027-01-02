/* The lay of a whole world, from one word. No drawing in here.
   Nothing is stored and nothing has an edge. Ask about any spot, any distance out, and the answer gets worked out from the word and the numbers of that spot. Ask twice, or from
   two different directions, and it's the same answer, so country made an hour apart still fits together.

   Water comes first. Points are scattered over the world, a few kilometres apart, and each one drains to the lowest of its neighbors. Those are the rivers. Closer points drain to the
   rivers, and those are the creeks. Closer ones again are draws, and the closest are gullies. Every stretch of water knows how much country is behind it, so it knows how steep it runs
   and how wide its valley is. Hills are whatever's left: from any channel the ground climbs at the steepest slope dirt will hold, and a ridge is where two of those meet.
   A river that reaches a spot with no lower neighbor fills it up, and that's a lake.

   x runs west, z runs north, heights are metres above the sea. The world gets handed out in sheets 2048 m on a side. A sheet is named by two whole numbers, and its middle is at 2048 times those. */
"use strict";
const ASPAN=2048,AHALF=1024,A8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
// a number from 0 to 1 for a pair of whole numbers, the same every time
const aHash=(i,j,s)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1013904223)|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>13)>>>0)/4294967296},aKey=(i,j)=>(i+1048576)*2097152+j+1048576;
/* A stretch of channel is thirteen numbers: where it starts (x, z, height), how far it goes (x, z, height), one over its length squared, half the width of the flat bottom,
   how far downhill to look from beside it, how high the lake it runs to stands, how much country drains through it, which channel it is, and how much its flat bottom tips toward the water */
const ANS=13,STEEP=.86;// STEEP: nothing in the big shape is steeper than this
const CLIFF=15;// how tall the rimrock stands at its best, in metres
// the kinds of country, in the order their shares are kept
const LAND_=['forest','pine','burn','granite','red','snow'];

class Atlas{
  constructor(word){this.word=String(word).trim().toLowerCase()||'cedar';let h=2166136261;for(const c of this.word+'|open'){h^=c.codePointAt(0);h=Math.imul(h,16777619)}this.s=h|0;const r=rng(h>>>0),p=new Uint8Array(512),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)p[i]=a[i&255];this.p=p;
    // metres between points: rivers, creeks, draws, gullies
    this.D=[3500,980,310,112];this.k_=.6;this.forget()}
  h(i,j,k){return aHash(i,j,this.s+k)}
  // everything worked out so far can be thrown away at any time between two questions. It comes out the same again
  forget(){this.N=[0,0,0,0].map(()=>new Map());this.cells=[0,0,0,0].map(()=>new Map());this.subs=[0,0,0,0].map(()=>new Map());this.gm=new Map();this.cm=new Map();this.cc=null}
  tidy(most=10000){if(this.N[3].size>most||this.cells[3].size+this.cells[2].size+this.cells[1].size>most||this.subs[3].size>most*2)this.forget()}

  /* ---------- the lie of the land ----------
     How high the country stands before water gets to it. Ranges run north and south with gaps in them */
  lie(x,z){const u=x/1000,v=z/1000,a=u+3.2*this.n(u*.061+4,v*.061),b=v+3.2*this.n(u*.061+40,v*.061+9),range=Math.max(0,1-Math.abs(this.n(a/21+7.3,b/47+1.9))*2.3);return 900+560*this.n(a/36+.5,b/36+2.2)+520*range*range+330*this.n(a/12.5+11,b/12.5)+110*this.n(a/5.1,b/5.1+31)}
  /* How wet it is, 0 to 1. Weather comes in from the west. It rains on the way up the mountains, and there's not much left in it by the far side */
  rain(x,z,b=this.lie(x,z)){let wall=0;for(const[d,k]of[[2600,1],[5600,.85],[9500,.6]])wall=Math.max(wall,(this.lie(x+d,z)-b)*k);return clamp(.60+.60*this.n(x/19000+3.1,z/19000+8.8)+.18*this.n(x/6100,z/6100+40)-.62*smooth(60,380,wall)+.26*smooth(30,300,this.lie(x-4200,z)-b),0,1)}
  // both of those, off a grid of points 256 m apart. Leaves them in cb and cw. Then how dry it is right there (cd), how much of it is red rock (cr), and how steep dirt stands (ck)
  clim(x,z){const u=x/256,v=z/256,i=Math.floor(u),j=Math.floor(v),K=aKey(i,j);let c=this.cc;if(!c||c.K!==K){c=this.cm.get(K);if(!c){const at=(a,e)=>{const k=aKey(a,e)+.5;let o=this.cm.get(k);if(!o){const b=this.lie(a*256,e*256);this.cm.set(k,o=[b,this.rain(a*256,e*256,b)])}return o};this.cm.set(K,c={K,v:[at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1)]})}this.cc=c}
    const s=u-i,t=v-j,[a,b,d,e]=c.v,f=k=>{const p=a[k]+(b[k]-a[k])*s;return p+(d[k]+(e[k]-d[k])*s-p)*t};this.cb=f(0);this.cw=f(1);const n=this.cn=this.n(x/2300+61,z/2300),m=this.cm_=this.n(x/640,z/640+33);this.cd=this.cw+.10*n+.05*m;this.cr=(1-smooth(.20,.33,this.cd))*(1-smooth(880,1060,this.cb+70*m));this.ck=.59+.17*smooth(1080,1360,this.cb+60*n)}
  /* What kind of country, as shares that add up to one, in the order of LAND_: wet woods, dry pine, burned, high granite, red rock and sage, snow. y: how high the ground is right there */
  kinds(x,z,y,o=new Float32Array(6)){this.clim(x,z);const n=this.cn,m=this.cm_,up=y+90*n+60*m,snow=smooth(1560,1690,up),high=smooth(1190,1390,up)*(1-snow),low=1-snow-high,dry=this.cd,red=low*this.cr,left=low-red,fire=smooth(.27,.35,this.n(x/5200+9,z/5200+70)+.10*n+.05*m)*left*smooth(.16,.30,dry),pine=(left-fire)*(1-smooth(.42,.60,dry));
    o[0]=left-fire-pine;o[1]=pine;o[2]=fire;o[3]=high;o[4]=red;o[5]=snow;return o}

  /* ---------- rimrock ----------
     A long time ago lava ran down these valleys and set. Wherever a hillside has worn back into it there's a wall: dark columns, level along the top for a mile, and broken rock heaped up at the bottom.
     There's one flow, and it stands at about the same height all over, so a cliff on one side of a valley has another straight across from it. Only in the woods and the dry pine, and only in stretches.
     Nothing that gets planned ever hears about it. Creeks and roads go where they'd have gone anyway, and the cliff gets out of their way (Tract.cover), so a road drawn on somebody's map is still there */
  // how high the flow stands around here. Goes by cb, so ask clim or kinds about the spot first
  /* openings in the timber, the kind with a hard edge that hold the snow all winter: an old burn or a slide that never grew back. 1 in one, 0 in the woods */
  glade(x,z){const a=this.n(x*.0029+70,z*.0029+12);return a<-.12?0:smooth(.300,.345,a+.34*this.n(x*.0125+4,z*.0125)+.10*this.n(x*.05,z*.05+9))}
  rim(x,z){return this.cb-50+26*this.n(x/2900+5,z/2900+61)}
  /* what a cliff does to a hillside, in metres, for ground that stood u metres above where the flow is. It lets go again thirty metres up and down the hill, so past there the ground is what it always was.
     Just under the wall is a pile of rock, steeper than the hill, and then it eases off. Just over it the top's close to flat */
  static lift(u){if(u<=0){const v=-u/30;return v>=1?0:v<.23?-5-3*smooth(0,.23,v):-8*(1-smooth(.23,1,v))}const v=1-u/32;return v<=0?0:10*v*v}
  // how much of a wall there could be at a spot, 0 to about 1.2. c: how much of it is woods and pine. Nothing right where two sheets meet, so neither one has to ask the other
  wall(x,z,c){if(c<.55)return 0;const v=this.n(x/1250+17,z/1250+4)+.35*this.n(x/370,z/370+44);if(v<-.06)return 0;const e=x/ASPAN+.5,f=z/ASPAN+.5,a=Math.abs(e-Math.round(e)),b=Math.abs(f-Math.round(f));return smooth(-.06,.16,v)*smooth(.55,.85,c)*smooth(6,64,Math.min(a,b)*ASPAN)*(1+.22*this.n(x/210+70,z/210))}
  // the same cliff for the far hills and the map, where there's no sheet to ask about slopes and roads. y: how high the ground is. o: room for the shares. Leaves how much of a face this spot is in face
  bluff(x,z,y,o){this.face=0;const u=y-this.rim(x,z);if(u<-30||u>32)return y;this.kinds(x,z,y,o);const M=this.wall(x,z,o[0]+o[1]);if(!M)return y;const w=u/6,up=Atlas.lift(u);this.face=M*(w<0?smooth(-7,0,u):1-smooth(6,11,u));return y+M*(w<=0||w>=1?up:-5+(up+5)*w)}

  /* ---------- rivers ---------- */
  node(i,j){const K=aKey(i,j),M=this.N[0];let o=M.get(K);if(o)return o;const D=this.D[0],x=(i+.5+.72*(this.h(i,j,1)-.5))*D,z=(j+.5+.72*(this.h(i,j,2)-.5))*D,b=this.lie(x,z);M.set(K,o={K,i,j,x,z,b,p:b+60*(this.h(i,j,3)-.5),to:undefined,A:0,y:null});return o}
  // the next one down, or nothing if this is the bottom
  down(o){if(o.to!==undefined)return o.to;let b=null;for(const[a,c]of A8){const q=this.node(o.i+a,o.j+c);if(q.p<o.p&&(!b||q.p<b.p))b=q}return o.to=b}
  ups(o){return o.up??=A8.map(([a,c])=>this.node(o.i+a,o.j+c)).filter(q=>this.down(q)?.K===o.K)}
  // square metres of country that drain through here
  area(o){if(o.A)return o.A;let n=this.D[0]**2;for(const q of this.ups(o))n+=this.area(q);return o.A=n}
  // the biggest thing running into it. That's the one that keeps the name
  best(o){if(o.main!==undefined)return o.main;let b=null;for(const q of this.ups(o))if(!b||this.area(q)>this.area(b))b=q;return o.main=b}
  sink(o){if(o.sk)return o.sk;const d=this.down(o);return o.sk=d?this.sink(d):o}
  // how far water has cut below the lie of the land, by how much of it there is
  cut(a){return 36*Math.log2(1+a/9e5)+20}
  high(o){if(o.y!=null)return o.y;const d=this.down(o);let y=o.b-this.cut(this.area(o));if(d)y=Math.max(y,this.high(d)+Math.hypot(d.x-o.x,d.z-o.z)*.004);return o.y=y}
  // how high the lake at the bottom of all this stands
  lake(o){const s=this.sink(o);return s.lake??=this.high(s)+(7+3.4*Math.sqrt(this.area(s)/1.2e7))*(.6+.8*this.h(s.i,s.j,4))}
  tan(o){if(o.t)return o.t;const d=this.down(o),a=this.best(o)||o,b=d||o,l=Math.hypot(b.x-a.x,b.z-a.z)||1;return o.t=[(b.x-a.x)/l,(b.z-a.z)/l]}
  // a river from one point to the next, as a smooth curve: [x, z, height, country behind it] every ninety metres
  river(o){if(o.line!==undefined)return o.line;const d=this.down(o);if(!d)return o.line=null;const L=Math.hypot(d.x-o.x,d.z-o.z),t0=this.tan(o),td=this.tan(d),t1=this.best(d)?.K===o.K?td:[(d.x-o.x)/L*.6+td[0]*.5,(d.z-o.z)/L*.6+td[1]*.5],n=Math.max(8,Math.round(L/90)),y0=this.high(o),y1=this.high(d),A1=this.area(o),A0=Math.max(7e5,A1-this.D[0]**2),P=[];
    for(let k=0;k<=n;k++){const t=k/n,t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=(t3-2*t2+t)*L,c=3*t2-2*t3,e=(t3-t2)*L;P.push([a*o.x+b*t0[0]+c*d.x+e*t1[0],a*o.z+b*t0[1]+c*d.z+e*t1[1],y0+(y1-y0)*t,A0+(A1-A0)*t])}return o.line=P}

  /* ---------- everything smaller ----------
     l: 1 creeks, 2 draws, 3 gullies. Each one is laid out on top of the ground the bigger ones make */
  twig(l,i,j){const K=aKey(i,j),M=this.N[l];let o=M.get(K);if(o)return o;const D=this.D[l],x=(i+.5+.8*(this.h(i,j,l*10+1)-.5))*D,z=(j+.5+.8*(this.h(i,j,l*10+2)-.5))*D,k=this.k_;this.k_=.6;/* the same answer whoever's asking */const g=this.bare(x,z,l-1),t=Math.min(1,this.st+.4*this.sd*this.sL);this.k_=k;
    // where it would come in if it went straight there: a little way downstream of the nearest spot
    o={K,i,j,l,x,z,g,d:this.sd,cx:this.s0+this.s3*t,cz:this.s1+this.s4*t,cy:this.s2+this.s5*t,lk:this.sl,id:this.si,side:Math.sign(this.s3*(z-this.s1)-this.s4*(x-this.s0)),to:undefined,A:0,y:null};
    o.p=l===1?this.sy+.15*this.sd+95*(this.h(i,j,13)-.5):g+(l===2?14:5)*(this.h(i,j,l*10+3)-.5);if(l===1)o.b=this.lie(x,z);M.set(K,o);return o}
  twigTo(o){if(o.to!==undefined)return o.to;if(o.d<this.D[o.l]*.62)return o.to=null;let b=null;for(const[a,c]of A8){const q=this.twig(o.l,o.i+a,o.j+c);if(q.p<o.p&&(!b||q.p<b.p))b=q}
    // not across a bigger one to get to a neighbor on the other bank
    return o.to=b&&b.id===o.id&&b.side!==o.side?null:b}
  twigUps(o){return o.up??=A8.map(([a,c])=>this.twig(o.l,o.i+a,o.j+c)).filter(q=>this.twigTo(q)?.K===o.K)}
  twigArea(o){if(o.A)return o.A;let n=this.D[o.l]**2;for(const q of this.twigUps(o))n+=this.twigArea(q);return o.A=n}
  twigBest(o){if(o.main!==undefined)return o.main;let b=null;for(const q of this.twigUps(o))if(!b||this.twigArea(q)>this.twigArea(b))b=q;return o.main=b}
  // less water runs steeper
  slope(a){return Math.min(.47,29*Math.pow(a,-.45))}
  twigHigh(o){if(o.y!=null)return o.y;const d=this.twigTo(o),A=this.twigArea(o),y0=d?this.twigHigh(d):o.cy,L=d?Math.hypot(d.x-o.x,d.z-o.z):Math.hypot(o.cx-o.x,o.cz-o.z),s=this.slope(A);let y=y0+L*s;if(o.l===1)y=clamp(o.b-this.cut(A),y0+L*s*.35,y0+L*s*2.1);return o.y=Math.min(y,Math.max(y0+.5,o.g-1.5))}
  twigEnd(o){const d=this.twigTo(o);return d?[d.x,d.z,this.twigHigh(d)]:[o.cx,o.cz,o.cy]}
  // up high, the head of a creek is often a bowl with a pond in it: how wide, or 0
  tarn(o){return o.tn??=o.l===1&&!this.twigUps(o).length&&o.b>1180&&this.h(o.i,o.j,18)<.5?34+46*this.h(o.i,o.j,19):0}
  // half as wide as the flat bottom of a valley, and half as wide as the water in it
  flatOf(a){return 1.5+30*Math.sqrt(a/4e6)}
  wide(a){return .35+2.9*Math.pow(a/4e6,a>4e6?.27:.55)}

  /* ---------- the ground ----------
     All that gets laid out on a map with nothing but gentle curves in it, and then the map gets bent. bend says where a real spot is on that map, straight goes the other way */
  bend(x,z){this.wx=x+210*this.n(x*.00061+13,z*.00061)+52*this.n(x*.0027+3,z*.0027)+14*this.n(x*.0083,z*.0083+7)+3.5*this.n(x*.026+9,z*.026);this.wz=z+210*this.n(x*.00061,z*.00061+71)+52*this.n(x*.0027+90,z*.0027+3)+14*this.n(x*.0083+60,z*.0083)+3.5*this.n(x*.026,z*.026+44)}
  straight(u,v){let x=u,z=v;for(let i=0;i<11;i++){this.bend(x,z);x+=u-this.wx;z+=v-this.wz}return[x,z]}
  // every channel that could be the lowest thing anywhere in one square: a kilometre across for rivers alone, down to 128 m for everything
  cell(l,i,j){const K=aKey(i,j),M=this.cells[l];let c=M.get(K);if(c)return c;const S=1024>>l,x0=i*S,z0=j*S,x1=x0+S,z1=z0+S,out=[];
    const put=(ax,az,ay,bx,bz,by,r,w,lk,a,id)=>{if(Math.max(ax,bx)<x0-r||Math.min(ax,bx)>x1+r||Math.max(az,bz)<z0-r||Math.min(az,bz)>z1+r)return;const ux=bx-ax,uz=bz-az,L=Math.hypot(ux,uz)||1,s=clamp((ay-by)/L,0,.5);out.push(ax,az,ay,ux,uz,by-ay,1/(L*L),w,s/Math.sqrt(.36-s*s)/L,Math.min(ay,by)<lk+70?lk:-1e9,a,id,Math.max(.03,s*1.25))},
      each=(D,r,f)=>{for(let b=Math.floor((z0-r)/D);b<=Math.floor((z1+r)/D);b++)for(let a=Math.floor((x0-r)/D);a<=Math.floor((x1+r)/D);a++)f(a,b)};
    each(this.D[0],l?4600:7000,(a,b)=>{const o=this.node(a,b),P=this.river(o);if(!P)return;const lk=this.lake(o);for(let q=1;q<P.length;q++){const a=P[q-1],b=P[q],A=(a[3]+b[3])/2;put(a[0],a[1],a[2],b[0],b[1],b[2],l?1300:3600,this.flatOf(A),lk,A,o.K)}});
    for(let q=1;q<=l;q++)each(this.D[q],[0,2100,700,260][q],(a,b)=>{const o=this.twig(q,a,b),A=this.twigArea(o),y=this.twigHigh(o);put(o.x,o.z,y,...this.twigEnd(o),[0,l>1?900:1300,420,160][q],q===1?this.flatOf(A):q>2?.5:1.5,o.lk,A,o.K+q*.25);if(q===1&&l>1){const r=this.tarn(o);if(r)put(o.x,o.z,y-1.6,o.x,o.z,y-1.6,420,r,y-.3,A,o.K+.9)}});
    c=this.few(Float64Array.from(out),x0+S/2,z0+S/2,S/2);M.set(K,c);return c}
  // the ones on a list that could win somewhere in a smaller square. h: half as wide as the square
  few(s,x,z,h){const n=s.length/ANS;let v=this.v_;if(!v||v.length<n)v=this.v_=new Float64Array(n*2);let best=1e9,m=0;for(let i=0;i<n;i++){const y=v[i]=this.over(s,i*ANS,x,z);if(y<best)best=y}const lim=best+2*STEEP*h*1.4143+3;for(let i=0;i<n;i++)if(v[i]<=lim)m++;const o=new Float64Array(m*ANS);m=0;for(let i=0;i<n;i++)if(v[i]<=lim){for(let k=0;k<ANS;k++)o[m+k]=s[i*ANS+k];m+=ANS}return o}
  // how high the ground would be here if this were the only channel in the world
  over(s,k,x,z){const X=x-s[k],Z=z-s[k+1],ux=s[k+3],uz=s[k+4],w=s[k+7],K=this.k_;let t=(X*ux+Z*uz)*s[k+6];const a0=X-ux*t,b0=Z-uz*t,q=Math.sqrt(a0*a0+b0*b0)-w-8;if(q>0)t+=q*s[k+8];t=t<0?0:t>1?1:t;const a=X-ux*t,b=Z-uz*t,d=Math.sqrt(a*a+b*b),e=d-w,c=s[k+12];this.t_=t;this.d_=d;return s[k+2]+s[k+5]*t+(e<0?c*d:c*w+(e<30?K*e*e/60:K*(e-15)))}
  /* the ground on the map before it's bent. l: how fine, 0 for rivers alone up to 3 for everything. Leaves behind what won: how far off it is (sd), how high (sy), its flat (sw), its lake (sl), what drains through it (sa) and which one it is (si) */
  bare(x,z,l=3){const S=256>>l,i=Math.floor(x/S),j=Math.floor(z/S),M=this.subs[l],K=aKey(i,j);let s=this.rough?this.cell(l,i>>2,j>>2):M.get(K);/* rough: only one spot to look up in here, so don't bother narrowing it down first */if(!s){s=this.few(this.cell(l,i>>2,j>>2),(i+.5)*S,(j+.5)*S,S/2);M.set(K,s)}
    let m=1e9,q=0,T=0,D=0;for(let k=0;k<s.length;k+=ANS){const y=this.over(s,k,x,z);if(y<m){m=y;q=k;T=this.t_;D=this.d_}}
    this.s0=s[q];this.s1=s[q+1];this.s2=s[q+2];this.s3=s[q+3];this.s4=s[q+4];this.s5=s[q+5];this.st=T;this.sL=Math.sqrt(s[q+6]);this.sd=D;this.sy=s[q+2]+s[q+5]*T;this.sw=s[q+7];this.sl=s[q+9];this.sa=s[q+10];this.si=s[q+11];return m}
  /* the big shape of the ground at a real spot. High granite stands steeper than dirt does, and red rock breaks into cliffs and benches */
  at(x,z,l=3){this.clim(x,z);const red=this.cr;this.bend(x,z);this.k_=this.ck;let y=this.bare(this.wx,this.wz,l);this.k_=.6;const up=1-Math.exp(-(y-this.sy)/18);y+=up*(7*this.n(x*.0071+17,z*.0071)+2.6*this.n(x*.021,z*.021+51));
    if(red>0){const T=19,f=y/T+.5*this.n(x*.0031,z*.0031+8),b=Math.floor(f),u=f-b;y+=red*up*smooth(-.30,.12,this.n(x*.0066+30,z*.0066))*((b+smooth(.56,.86,u)*.84+u*.16)-f)*T}return y}

  /* ---------- water you can see ----------
     How much country it takes to keep a creek running all summer. In the desert, a lot */
  wetAt(x,z){this.clim(x,z);return 1.9e5+9e6*Math.pow(1-smooth(.05,.42,this.cw),2)}
  // is there water in it all summer? Once there is, there is from there down
  runs(o){return o.run??=this.twigArea(o)>=this.wetAt(o.x,o.z)||this.twigUps(o).some(q=>this.runs(q))}
  // every running creek and river that comes through a box, from the top down: {pts:[{x,z,y,w,a}],id,river,name}
  // most: how small to go. 2 is every draw, 1 stops at creeks, 0 is rivers
  water(...a){const g=this.flow(...a);for(;;){const r=g.next();if(r.done)return r.value}}
  // the same, a little at a time
  *flow(x0,z0,x1,z1,most=2){const m=60,far=330,out=[],on=(x,z,b=m)=>x>x0-b&&x<x1+b&&z>z0-b&&z<z1+b,L=new Map(),each=function*(D,r,f){for(let b=Math.floor((z0-r)/D);b<=Math.floor((z1+r)/D);b++)for(let a=Math.floor((x0-r)/D);a<=Math.floor((x1+r)/D);a++){f(a,b);yield}},near=(ax,az,bx,bz)=>Math.max(ax,bx)>x0-far&&Math.min(ax,bx)<x1+far&&Math.max(az,bz)>z0-far&&Math.min(az,bz)<z1+far;
    // the stretches: which one each runs on into, if it's the biggest thing in there
    yield*each(this.D[0],5200,(a,b)=>{const o=this.node(a,b),P=this.river(o);if(!P||!P.some((p,i)=>i&&near(...P[i-1],...p)))return;const d=this.down(o);L.set(o.K,{o,P,lk:this.lake(o),l:0,next:this.river(d)&&this.best(d).K===o.K?d.K:null,river:1,kin:[d,this.down(d),...this.ups(d),...this.ups(o)].map(q=>q?.K)})});
    for(let l=1;l<=most;l++)yield*each(this.D[l],l>1?700:1500,(a,b)=>{const o=this.twig(l,a,b),A=this.twigArea(o);if(A<1.9e5)return;const e=this.twigEnd(o);if(!near(o.x,o.z,e[0],e[1])||!this.runs(o))return;const d=this.twigTo(o);L.set(o.K+l*.25,{o,P:[[o.x,o.z,this.twigHigh(o),A],[...e,A]],lk:o.lk,l,next:d&&this.twigBest(d).K===o.K?d.K+l*.25:null,kin:[o.id,...(d?[d,...this.twigUps(d)]:[]).map(q=>q.K+l*.25)]})});
    const fed=new Set([...L.values()].map(s=>s.next));for(const[id,s0]of L){if(fed.has(id))continue;yield;let run=[],s=s0,K=id;const done=()=>{if(run.length>2)out.push({pts:run,id,river:!!s0.river,name:s0.river?this.riverName(s0.o):this.creekName(s0.o),a:run[run.length-1].a});run=[]};
      stretch:for(let first=true;s;K=s.next,s=L.get(K),first=false){const P=s.P,step=most?P[P.length-1][3]>4e6?10:6.5:28;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let t=(first&&i===1)?0:1;t<=n;t++){const f=t/n;let[x,z]=this.straight(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);if(!run.length&&!on(x,z,/* it gets picked up a little way out, because the last stretch down into a bigger one can start past the line */190))continue;const ar=a[3]+(b[3]-a[3])*f,w=this.wide(ar),m=1.6+3.4*Math.sqrt(Math.min(ar,6e7)/4e6);let y=a[2]+(b[2]-a[2])*f;
            // it's run out into the lake
            if(y<s.lk-.05){done();continue}
            // or it's in somebody else's valley. If that's the one it was headed for, they're the same water from here. If not, it goes straight down the side into it
            const g=this.at(x,z);if(g<y-1.2&&this.si!==K&&this.si%1*4<=s.l){const kin=s.kin.includes(this.si);if(!(kin&&s.next)){if(run.length){const e=this.straight(this.s0+this.s3*this.st,this.s1+this.s4*this.st),y1=this.sy,q=run[run.length-1],k=Math.max(2,Math.round(Math.hypot(e[0]-q.x,e[1]-q.z)/6));for(let c=1;c<=k;c++){const X=lerp(q.x,e[0],c/k),Z=lerp(q.z,e[1],c/k);run.push({x:X,z:Z,y:Math.min(run[run.length-1].y-.02,Math.max(y1,this.at(X,Z)-.15)),w:q.w,a:q.a})}done()}if(kin)break stretch;continue}}if(g<y)y=g;
            x+=m*this.n(x*.045,z*.045+3);z+=m*this.n(x*.045+30,z*.045);/* it fell into some draw that runs lower than it does. That's the end of this piece, and it starts over in its own bed on the other side */if(run.length&&y-run[run.length-1].y>1.2)done();run.push({x,z,y,w:w*(1+.35*this.n(x*.03+5,z*.03)),a:ar});if(!on(x,z)&&!run.some(p=>on(p.x,p.z)))run.length>1&&run.shift();else if(!on(x,z)&&run.length>3&&!on(run[run.length-3].x,run[run.length-3].z)){done()}}}}
      done()}
    for(const c of out)for(let i=1;i<c.pts.length;i++)c.pts[i].y=Math.min(c.pts[i].y,c.pts[i-1].y-.002);return out.sort((a,b)=>b.a-a.a)}

  /* ---------- where roads go through ----------
     Every sheet has roads coming in from the ones around it. Where, how high and which way they point belongs to the line between two sheets, so both sides agree before either one gets built.
     axis 0: the line on the +x side of sheet (I, J). 1: the one on its +z side. s runs along the line, from -1024 to 1024 */
  edge(I,J,axis){const K=aKey(I*2+axis,J);let E=this.gm.get(K);if(E)return E;const x0=axis?I*ASPAN:(I+.5)*ASPAN,z0=axis?(J+.5)*ASPAN:J*ASPAN,q=8,n=257,H=new Float32Array(n),A=new Float64Array(n),L=new Float32Array(n),D=new Float32Array(n),C=new Float64Array(n),X=s=>axis?x0+s:x0,Z=s=>axis?z0:z0+s;for(let i=0;i<n;i++){H[i]=this.at(X(i*q-AHALF),Z(i*q-AHALF));L[i]=this.sl;A[i]=this.sa;D[i]=this.sd;C[i]=this.si}
    E={I,J,axis,gates:[]};this.gm.set(K,E);const lows=[],near=(s,g)=>E.gates.some(o=>Math.abs(o.s-s)<g),R=k=>aHash(I*2+axis,J,this.s+40+k);for(let i=22;i<n-22;i++){let low=true;for(let k=-7;k<=7&&low;k++)if(H[i+k]<H[i]||H[i+k]===H[i]&&k<0)low=false;if(!low||H[i]<L[i]+.5)continue;let a=0,w=0;for(let k=-2;k<=2;k++)if(D[i+k]<22&&A[i+k]>a){a=A[i+k];w=C[i+k]}const up=Math.min(Math.max(...H.subarray(Math.max(0,i-60),i)),Math.max(...H.subarray(i+1,Math.min(n,i+61))))-H[i];lows.push({i,s:i*q-AHALF,a,w,y:H[i],up})}
    // which way is easiest across the line from here. A road runs dead straight for 56 m on both sides of it (tract.js), so what counts most is how far it'd be dug into the hill or standing up off it along there
    const T_=[-56,-42,-28,-14,0,14,28,42,56],h=new Float64Array(9),MOST={main:.07,good:.1,rough:.14,old:.14,jeep:.22},lay=(s,kind,wide=3)=>{const x=X(s),z=Z(s);let b=null;for(let k=-wide;k<=wide;k++){const a=k*.63/wide,ux=axis?Math.sin(a):Math.cos(a),uz=axis?Math.cos(a):Math.sin(a);let m=0,lo=1e9,hi=-1e9;for(let i=0;i<9;i++){h[i]=this.at(x+ux*T_[i],z+uz*T_[i]);m+=h[i]*(i-4)}
        const g=clamp(m/840,-MOST[kind],MOST[kind]);for(let i=0;i<9;i++){const e=h[i]-g*T_[i];if(e<lo)lo=e;if(e>hi)hi=e}const cut=(hi-lo)/2,side=Math.abs(this.at(x-uz*7,z+ux*7)-this.at(x+uz*7,z-ux*7))/14,c=Math.abs(g)*2.2+side+.35*Math.abs(a)+.22*cut;if(!b||c<b.c)b={c,ux,uz,g,side,cut,y:(hi+lo)/2+.25}}this.at(x,z);return{s,x,z,...b}},
      add=(o,kind,more)=>E.gates.push({...o,kind,id:`${I}.${J}.${axis}.${E.gates.length}`,no:String(210+Math.floor(aHash(I*2+axis,J,this.s+50+E.gates.length)*780)),...more});
    // the road beside a river, on whichever bank has room for it. Then creeks, by how much of a valley they have
    for(const o of lows.filter(o=>o.a>=8e5).sort((a,b)=>b.a-a.a)){if(E.gates.length>1)break;if(near(o.s,300)||o.a<3e6&&E.gates.length&&R(1)<.5)continue;const w=this.wide(o.a),kind=o.a>1.1e7?'main':o.a>2.6e6?'good':'rough';let b=null;for(const e of[1,-1])for(let d=w+9;d<w+92;d+=6){const s=o.s+e*d;if(Math.abs(s)>870)continue;const g=lay(s,kind,2);if(g.y<o.y+w*.10+.5||this.sl>g.y-1)continue;let c=g.c*22+Math.abs(d-w-20)*.09+(e>0?0:.5)*R(2);for(const t of[-44,-22,22,44]){this.at(g.x+g.ux*t,g.z+g.uz*t);if(this.sa>4e5)c+=Math.max(0,this.wide(this.sa)+9-this.sd)*.8}if(!b||c<b.v)b={...g,v:c}}if(b)add(b,kind,{a:o.a,river:this.nameOf(o.w)})}
    // then over the ridge, wherever it's lowest
    const pass=lows.filter(o=>o.a<8e5&&!near(o.s,330)).map(o=>({...o,v:o.y-.16*o.up+40*aHash(o.i,I*3+J*7+axis,this.s+44)})).sort((a,b)=>a.v-b.v);for(const o of pass){const n=E.gates.length;if(n>2||n&&R(3)<(n>1?.86:.38))break;const floor=Math.min(this.at(X(o.s)+(axis?0:420),Z(o.s)+(axis?420:0)),this.at(X(o.s)-(axis?0:420),Z(o.s)-(axis?420:0))),climb=o.y-floor,kind=climb<62&&R(5)<.55?'good':climb<120?'rough':R(6)<.3?'old':'jeep';let g=null;for(const d of[0,-24,24,-48,48]){if(Math.abs(o.s+d)>870)continue;const e=lay(o.s+d,kind);if(this.sl>e.y-1)continue;e.c+=.003*Math.abs(d);if(!g||e.c<g.c)g=e}if(!g||g.cut>(n?5:8))continue;add(g,kind,{pass:1,up:climb})}
    // there's always a way across. If the whole line is lake or cliff, take the best of a bad lot
    if(!E.gates.length){let b=null;for(let s=-840;s<=840;s+=40){const g=lay(s,'jeep',2);if(this.sl>g.y-1.5)continue;const c=g.c*60+g.y*.05;if(!b||c<b.v)b={...g,v:c}}if(b)add(b,'jeep',{pass:1,up:99})}
    return E}
  // the gates on all four sides of a sheet, each one pointing into it
  gates(I,J){const o=[];for(const[i,j,axis,f]of[[I,J,0,-1],[I-1,J,0,1],[I,J,1,-1],[I,J-1,1,1]])for(const g of this.edge(i,j,axis).gates)o.push({...g,ux:g.ux*f,uz:g.uz*f,g:g.g*f,axis});return o}

  /* ---------- the lookout above the clouds ----------
     One peak in every world, two to four sheets from the middle, that stands up over what's around it. There's always a lookout on it, and a sea of cloud lies below it (billow.js).
     Goes by the atlas alone, so the crew and the game agree. Nothing about the ground changes for it: {I, J, x, z, y}, and top, how high the clouds come */
  crown(){if(this.cr_)return this.cr_;const q=512,H=new Map(),was=this.rough;this.rough=true;const h=(i,j)=>{const k=i*4096+j;let v=H.get(k);if(v===undefined)H.set(k,v=this.coarse(i*q,j*q,0));return v},L=[];
    for(let J=-4;J<=4;J++)for(let I=-4;I<=4;I++){const d=Math.hypot(I,J);if(d<1.9||d>4.2)continue;let b=-1e9,i0=0,j0=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const y=h(I*4+i,J*4+j);if(y>b){b=y;i0=I*4+i;j0=J*4+j}}
      // how much of what's around it is well below it
      const o=[];for(let a=0;a<8;a++)for(const r of[2.2,4.2])o.push(h(Math.round(i0+Math.cos(a*.7854)*r),Math.round(j0+Math.sin(a*.7854)*r)));o.sort((x,y)=>x-y);L.push({I,J,i0,j0,v:Math.min(b-o[8],260)+.9*Math.min(0,b-o[14]-60)-22*d})}
    L.sort((a,b)=>b.v-a.v||a.I-b.I||a.J-b.J);let best=null;
    for(const c of L.slice(0,3)){const X=c.I*ASPAN,Z=c.J*ASPAN,f=(x,z)=>this.at(x,z,1)-.06*Math.hypot(x-X,z-Z);let x=c.i0*q,z=c.j0*q,v=f(x,z);for(let s=128;s>15;s/=2)for(let go=true;go;){go=false;for(let k=0;k<8;k++){const a=x+Math.round(Math.cos(k*.7854))*s,b=z+Math.round(Math.sin(k*.7854))*s;if(Math.max(Math.abs(a-X),Math.abs(b-Z))>AHALF-240)continue;const e=f(a,b);if(e>v+.01){v=e;x=a;z=b;go=true}}}
      const y=this.coarse(x,z,1),o=[];for(let a=0;a<12;a++)for(const r of[900,1600,2600])o.push(this.coarse(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r,1));o.sort((p,q)=>p-q);const t={I:c.I,J:c.J,x,z,m:o[18],v:y-o[18]+1.2*Math.min(0,y-o[33]-70)-22*Math.hypot(c.I,c.J)};if(!best||t.v>best.v)best=t}
    // then the very top of whatever's right there, with every draw in it
    {const X=best.I*ASPAN,Z=best.J*ASPAN,M=AHALF-210;let v=-1e9,x0=best.x,z0=best.z;this.rough=false;for(const[R,s]of[[150,30],[20,10]]){const a0=best.x,b0=best.z;for(let b=-R;b<=R;b+=s)for(let a=-R;a<=R;a+=s){const x=a0+a,z=b0+b;if(Math.max(Math.abs(x-X),Math.abs(z-Z))>M)continue;const e=this.at(x,z);if(e>v){v=e;x0=x;z0=z}}best.x=x0;best.z=z0}}
    best.y=this.at(best.x,best.z);best.top=best.y-clamp(.55*(best.y-best.m),75,120);this.rough=was;return this.cr_=best}

  /* The way from one spot to another by road, over sheets nobody's built yet: [{x, z}, a gate, a gate, ..., {x, z}], each with the sheet you cross to get to it. It only knows where the gates are, so how the road
     gets from one to the next is a guess. Nothing if it's too far to say. */
  *route(x,z,tx,tz){const[I0,J0]=this.sheetOf(x,z),[I1,J1]=this.sheetOf(tx,tz),SLOW={main:1,good:1.05,rough:1.25,old:1.6,jeep:1.75},H=(a,b)=>Math.hypot(a-tx,b-tz)*1.2,open=[{x,z,I:I0,J:J0,g:0,f:H(x,z),from:null,on:[I0,J0]}],best=new Map();let n=0;
    while(open.length){let k=0;for(let i=1;i<open.length;i++)if(open[i].f<open[k].f)k=i;const s=open.splice(k,1)[0];if(s.end){const o=[];for(let q=s;q;q=q.from)o.push({x:q.x,z:q.z,I:q.I,J:q.J});return o.reverse()}if(s.id&&best.get(s.id)<s.g)continue;if(++n>260)return null;
      const[I,J]=s.on;if(I===I1&&J===J1){const g=s.g+Math.hypot(tx-s.x,tz-s.z)*1.35;open.push({x:tx,z:tz,I,J,g,f:g,from:s,end:1});continue}
      for(const[i,j,a,di,dj]of[[I,J,0,1,0],[I-1,J,0,-1,0],[I,J,1,0,1],[I,J-1,1,0,-1]]){for(const q of this.edge(i,j,a).gates){if(q.id===s.id)continue;const g=s.g+Math.hypot(q.x-s.x,q.z-s.z)*1.35*(SLOW[q.kind]||1.5)+40;if(g>=(best.get(q.id)??1e18))continue;best.set(q.id,g);open.push({id:q.id,x:q.x,z:q.z,I,J,g,f:g+H(q.x,q.z),from:s,on:[I+di,J+dj]})}yield}}return null}

  /* ---------- reasons to go somewhere ----------
     What's worth finding on a sheet, as [{kind, at}]. The list turns as you go, so the thing next door is always a different thing. here: how much of each kind of country it is */
  places(I,J,here){const m=(a,n)=>((a%n)+n)%n,[wet,pine,burn,high,red,snow]=here,o=[],h=k=>aHash(I,J,this.s+90+k),woods=wet+pine+burn;
    // people settle where rivers meet and where one runs into a lake
    const D=this.D[0],cx=I*ASPAN,cz=J*ASPAN;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const n=this.node(Math.floor(cx/D)+a,Math.floor(cz/D)+b),end=!this.down(n);if(!end&&this.ups(n).length<2||this.h(n.i,n.j,20)>(end?.8:.5))continue;const[x,z]=this.straight(n.x,n.z);if(Math.max(Math.abs(x-cx),Math.abs(z-cz))<(end?AHALF:760)&&!o.length)o.push({kind:this.area(n)>4.5e7&&high+snow<.4?'town':'station',at:[clamp(x,cx-700,cx+700),clamp(z,cz-700,cz+700)]})}
    const r=Math.hypot(I,J),C=r>1.8&&r<4.3?this.crown():null;if(C&&C.I===I&&C.J===J){o.length=0;o.push({kind:'lookout',crown:1})}else if(m(I+2*J,3)===0&&red<.6&&h(1)<.9)o.push({kind:'lookout'});
    const fits={cabin:1-red*.7,bus:1-snow,mine:pine+high+red+.3*wet,tank:red+pine+.4*burn,wagon:1-snow,spring:1-red*.6,grader:woods,windmill:red+pine-.2,plane:high+snow+burn+.6*wet,pumpkin:burn+pine+.3*wet,corral:red+pine-.1},F=Object.keys(fits),t=m(I*2+J*5+this.s%11,11);
    for(const k of o.length?[0]:[0,4]){const f=F[(t+k)%11];if(fits[f]>.45)o.push({kind:f})}return o}
  /* A power line runs straight over everything from one end of the world to the other, one every seventeen kilometres or so. The stretch that crosses a sheet: its towers, with the next one out on each side, or nothing.
     Each tower stands on whatever's highest near where it ought to go */
  wires(I,J){const cx=I*ASPAN,cz=J*ASPAN,G=17000,lean=.31*Math.abs(cx);for(let k=Math.floor((cz-lean)/G)-1;k<=Math.ceil((cz+lean)/G)+1;k++){const z=(k+.5+.6*(aHash(k,0,this.s+80)-.5))*G,a=(aHash(k,1,this.s+81)-.5)*.6,ux=Math.cos(a),uz=Math.sin(a),off=(cz-z)*ux-cx*uz;if(Math.abs(off)>AHALF*(ux+Math.abs(uz))+20)continue;
      const s0=cx*ux+(cz-z)*uz,T_=[],in_=(x,z2,m)=>Math.abs(x-cx)<AHALF+m&&Math.abs(z2-cz)<AHALF+m;for(let j=Math.floor((s0-1800)/270);j<=Math.ceil((s0+1800)/270);j++){let b=null;for(let d=-60;d<=60;d+=12){const s=j*270+d,x=ux*s,Z=z+uz*s,y=this.at(x,Z),v=y-.0012*d*d-(this.sd<this.sw?40:0)-(this.sl>y?500:0);if(!b||v>b.v)b={v,x,z:Z,y,wet:this.sl>y}}if(!b.wet)T_.push([b.x,b.z,b.y])}
      // the ones on the sheet, and one more at each end
      const f=T_.findIndex(t=>in_(t[0],t[1],0));if(f<0)continue;let e=f;while(e<T_.length&&in_(T_[e][0],T_[e][1],0))e++;return{k,x:0,z,ux,uz,towers:T_.slice(Math.max(0,f-1),e+1),first:f>0?1:0,last:e<T_.length?1:0}}return null}

  /* ---------- names ---------- */
  pick(l,i,j,k){return l[Math.floor(aHash(i,j,this.s+k)*l.length)%l.length]}
  // a river has one name from the top of its longest fork to the bottom, and so does a creek
  head(o){return o.hd??=this.best(o)?this.head(this.best(o)):o}
  riverName(o){const h=this.head(o),a=this.area(this.stem(o));return this.pick(ANAMES,h.i,h.j,60)+(a>5e7?' River':' Fork')}
  // the bottom of it, where it runs into something bigger or into the lake
  stem(o){const d=this.down(o);return d&&this.river(d)&&this.best(d).K===o.K?this.stem(d):o}
  twigHead(o){return o.hd??=this.twigBest(o)?this.twigHead(this.twigBest(o)):o}
  creekName(o){const h=this.twigHead(o);return this.pick(ANAMES,h.i,h.j,61+o.l)+(o.l>1?' Gulch':h.b>1250&&this.h(h.i,h.j,68)<.5?' Fork':' Creek')}
  lakeName(o){const s=this.sink(o);return this.pick(ANAMES,s.i,s.j,66)+' Lake'}
  // what a channel is called, from its number
  nameOf(w){const K=Math.floor(w),l=Math.round((w-K)*4),i=Math.floor(K/2097152)-1048576,j=K%2097152-1048576;return l?this.creekName(this.twig(Math.min(l,3),i,j)):this.riverName(this.node(i,j))}
  // what goes on the map when you find something
  placeName(kind,I,J){const l=FOUND[kind];return l?this.pick(l,I,J,72).replace('{n}',this.pick(ANAMES,I*3+J,J*5-I,73)):kind}
  sheetOf(x,z){return[Math.round(x/ASPAN),Math.round(z/ASPAN)]}
  // the shape of it, small enough to carry around: how high (0 under water) at the middle of a square, for horizons and maps
  coarse(x,z,l){let y=this.at(x,z,l);if(this.wet=this.sl>y)return this.sl;
    // leave out the small draws and the hills between them come out too tall, by about this much for how far up you are from the creek. Take that off, or a mountain would shrink while you drove at it
    const up=y-this.sy;return l>2?y:l>1?y-.045*up:y-.74*Math.max(0,up-40)}
}
const FOUND={cabin:['{n} Cabin','Trapper’s cabin','Nobody’s cabin'],bus:['The {n} bus','End of the bus line'],mine:['{n} Mine','{n} No. 2'],tank:['{n} Tank','Old water tank'],wagon:['Somebody’s wagon','The {n} wagon'],grader:['The county’s grader'],pumpkin:['Helicopter dip tank'],spring:['{n} Hot Spring'],windmill:['{n} Windmill','{n} Well'],plane:['The {n} wreck'],corral:['{n} Corral'],station:['{n} Ranger Station'],town:['{n}']};
const ANAMES=['Cedar','Tamarack','Granite','Copper','Hemlock','Badger','Larkspur','Kettle','Juniper','Saddle','Thunder','Miner','Cutthroat','Ponderosa','Elkhorn','Sagebrush','Hoodoo','Whiskey','Bear','Moose','Trapper','Deadhorse','Packsaddle','Boulder','Willow','Alder','Wolf','Otter','Marten','Eagle','Raven','Cabin','Halfway','Mosquito','Coyote','Dutch Oven','Frying Pan','Sourdough','Grindstone','Whetstone','Powder','Sluice','Placer','Galena','Silver','Quartz','Basalt','Shale','Cinder','Storm','Lightning','Cold','Warm Spring','Lost','Last Chance','Crooked','Twin','Three Mile','Nine Mile','Forty Mile','Broken Axle','Wagon','Mule','Pack Rat','Porcupine','Grouse','Huckleberry','Camas','Yarrow','Chokecherry','Lantern','Anvil','Tin Cup','Stovepipe','Horsefly','Canyon','Rattler','Skillet','Sawpit','Blackwell','Snowshoe','Button','Beaver','Bluebell','Horseshoe','Hatchet','Gunsight','Corral','Ragged','Slate','Pinch','Hobo','Wildcat','Buckskin','Candle','Switchback','Shorty','Winter','August'];
for(const k of['n','fbm','ridge'])Atlas.prototype[k]=World.prototype[k];
if(typeof module!=='undefined')module.exports={Atlas};
