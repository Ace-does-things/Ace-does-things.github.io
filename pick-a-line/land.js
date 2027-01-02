/* Big country from a word: two kilometres of drainage, wall to wall. No drawing in here.
   Rain cuts the hills first, so every draw runs downhill to one creek and the creek runs out the bottom. Then somebody builds roads in it.
   Everything is worked out once on a coarse grid. The ground under you is that same shape asked again at a finer spacing, a strip at a time, as you drive. */
"use strict";
const SPAN=2048,LO=-SPAN/2;
/* a heap that only deals in numbers: keep the smallest key on top */
class Heap{constructor(n){this.k=new Float64Array(n);this.v=new Int32Array(n);this.n=0}
  push(k,v){if(this.n>=this.k.length){const a=new Float64Array(this.n*2),b=new Int32Array(this.n*2);a.set(this.k);b.set(this.v);this.k=a;this.v=b}let i=this.n++;const K=this.k,V=this.v;while(i){const p=i-1>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
  pop(){const K=this.k,V=this.v,t=V[0],n=--this.n;this.key=K[0];if(n){const k=K[n],v=V[n];let i=0;for(;;){let l=2*i+1;if(l>=n)break;if(l+1<n&&K[l+1]<K[l])l++;if(K[l]>=k)break;K[i]=K[l];V[i]=V[l];i=l}K[i]=k;V[i]=v}return t}}

/* what a stretch of country is like. A contract hands one of these over with its own numbers in it */
const BRIEF={relief:250,steep:.78,wet:.5,bench:.5,peaks:.55,floor:46},HIGH={relief:300,steep:.98,floor:30,slab:1};

class Carve{
  /* rain on rock. order: every cell from the outlet up. to: the cell each one drains into. area: how much land drains through it. The outside ring is a wall */
  constructor(n,q,h,out){this.n=n;this.q=q;this.h=h;this.out=out;const N=n*n;this.order=new Int32Array(N);this.to=new Int32Array(N);this.area=new Float32Array(N);this.fill=new Float32Array(N);this.seen=new Uint8Array(N);this.heap=new Heap(N)}
  drain(){const{n,q,h,order,to,area,fill,seen,heap}=this,D=[1,-1,n,-n,n+1,n-1,-n+1,-n-1],G=.70710678;seen.fill(0);for(let i=0;i<n;i++)seen[i]=seen[i*n]=seen[i*n+n-1]=seen[i+n*n-n]=3;heap.n=0;for(const o of this.out){seen[o]=1;fill[o]=h[o];to[o]=o;heap.push(h[o],o)}let c=0;
    while(heap.n){const k=heap.pop(),f=fill[k];order[c++]=k;seen[k]=2;let r=to[k];if(r!==k){let best=0;for(let d=0;d<8;d++){const a=k+D[d];if(seen[a]!==2)continue;const s=d<4?f-fill[a]:(f-fill[a])*G;if(s>best){best=s;r=a}}to[k]=r}
      for(let d=0;d<8;d++){const a=k+D[d];if(seen[a])continue;seen[a]=1;to[a]=k;const y=h[a]>f+1e-3?h[a]:f+1e-3;fill[a]=y;heap.push(y,a)}}
    area.fill(q*q);for(let i=c-1;i>0;i--){const k=order[i],r=to[k];if(r!==k)area[r]+=area[k]}return this.count=c}
  // one stretch of time: the land comes up, the creeks cut down, and nothing stands steeper than it can hold
  age(dt,up,hard,steep,soft,base=0,again=1){const{n,q,h,order,to,area,fill}=this,c=this.drain();for(let p=0;p<again;p++)for(let i=0;i<c;i++){const k=order[i],r=to[k];if(r===k)continue;const e=Math.abs(k-r),d=e===1||e===n?q:q*1.41421,F=hard[k]*dt*Math.sqrt(area[k]+base)/d;let y=(h[k]+up[k]*dt+F*h[r])/(1+F);const m=h[r]+steep*d;if(y>m)y=m;h[k]=y}
    this.rim();for(let s=soft;s>0;s-=.2){const g=Math.min(.2,s);fill.set(h);for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=i+j*n;h[k]+=g*(fill[k-1]+fill[k+1]+fill[k-n]+fill[k+n]-4*fill[k])}for(const o of this.out)h[o]=0;this.rim()}}
  rim(){const{n,h}=this;for(let i=0;i<n;i++){h[i*n]=h[i*n+1];h[i*n+n-1]=h[i*n+n-2]}for(let i=0;i<n;i++){h[i]=h[i+n];h[i+n*n-n]=h[i+n*n-2*n]}}
}

const cubic=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
/* a square of numbers laid over the country, asked at any spot */
class Sheet{constructor(n,q,a,x=LO,z=LO){this.n=n;this.q=q;this.a=a||new Float32Array(n*n);this.lx=x;this.lz=z}
  at(x,z){const{n,q,a}=this;let u=(x-this.lx)/q,v=(z-this.lz)/q;u=u<0?0:u>n-1.001?n-1.001:u;v=v<0?0:v>n-1.001?n-1.001:v;const i=u|0,j=v|0,k=i+j*n,s=u-i,t=v-j,p=a[k]+(a[k+1]-a[k])*s;return p+(a[k+n]+(a[k+n+1]-a[k+n])*s-p)*t}
  soft(x,z){const{n,q,a}=this;let u=(x-this.lx)/q,v=(z-this.lz)/q;u=u<1?1:u>n-2.001?n-2.001:u;v=v<1?1:v>n-2.001?n-2.001:v;const i=u|0,j=v|0,s=u-i,t=v-j,r=k=>cubic(a[k-1],a[k],a[k+1],a[k+2],s),k=i+j*n;return cubic(r(k-n),r(k),r(k+n),r(k+2*n),t)}
  slope(x,z,d=this.q){return Math.hypot(this.at(x+d,z)-this.at(x-d,z),this.at(x,z+d)-this.at(x,z-d))/(2*d)}
  id(x,z){const n=this.n;return clamp(Math.round((x-this.lx)/this.q),0,n-1)+clamp(Math.round((z-this.lz)/this.q),0,n-1)*n}x(k){return k%this.n*this.q+this.lx}z(k){return(k/this.n|0)*this.q+this.lz}}

/* What a road is like: half its width in metres, how steep whoever built it was willing to go, and how it's been looked after */
const ROADS={
  main:{name:'Mainline',w:2.7,grade:.085,side:.9,wear:0,surf:GRAVEL},
  good:{name:'Logging road',w:2.2,grade:.115,side:.7,wear:.18,surf:GRAVEL},
  rough:{name:'Two-track',w:1.75,grade:.15,side:.55,wear:.55,surf:DIRT},
  old:{name:'Closed road',w:1.7,grade:.15,side:.5,wear:.8,surf:DIRT},
  jeep:{name:'Jeep trail',w:1.45,grade:.27,side:.35,wear:1,surf:DIRT}};

const RANK={jeep:0,old:1,rough:2,good:3,main:4};
// is this the end of a road that starts or stops on that one? It gives way there, however good it is, or its flat end lies across the slope and leaves a step in the other road
const ends_=(q,r)=>q[4].off===r.id&&q[1]<12||q[4].into===r.id&&q[1]>q[4].len-12,better_=(a,b)=>RANK[a.kind]-RANK[b.kind]||b.id-a.id;
// a flood comes up less where there's less creek: the head of a draw barely notices what washes out the bridges below
const swell=w=>clamp((w-.9)/1.1,.05,1);
/* triangles of water as numbers the graphics chip can draw, measured from x0, z0. l: corners, three to a triangle (what's in one is at films, below). Neighbors share theirs, so each one only goes in once */
const weave=(l,x0=0,z0=0)=>{const at=new Map(),n3=l.length;let i=new Uint32Array(n3);for(let k=0;k<n3;k++){let j=at.get(l[k]);if(j===undefined)at.set(l[k],j=at.size);i[k]=j}const n=at.size,go=n3&&l[0].length>6,w=n3&&l.some(v=>v[10])?3:1/* only where one backs up into another */,p=new Float32Array(n*3),d=new Float32Array(n),s=new Float32Array(n*w),r=go?new Float32Array(n*4):null;if(n<65536)i=Uint16Array.from(i);let top=-1e9;for(const[v,j]of at){p[j*3]=v[0]-x0;p[j*3+1]=v[1];p[j*3+2]=v[2]-z0;d[j]=v[3];s[j*w]=v[4];if(w>1){s[j*3+1]=v[10];s[j*3+2]=v[11]}if(go)for(let k=0;k<4;k++)r[j*4+k]=v[6+k];if(v[1]>top)top=v[1]}return{i,p,d,s,r,top}};
class Country{
  constructor(map,seed,brief){this.told=brief;this.touched=[];this.gouged=null;this.rush=true;this.hands=this.help=null;/* named up front, so hiring somebody halfway into a drive does not change what a Country looks like to the browser, and the tires stay quick */this.map=MAPS[map]?map:'forest';this.big=true;this.half=SPAN/2;this.size=SPAN;this.lx=this.lz=this.bx=this.bz=LO;this.bn=SPAN/16;/* the corner of the lists of what's near each 16 m square, and how many squares across */this.seed=String(seed);const r=this.R=rng(hash(this.seed+'|'+this.map));this.name=nameOf(this.map,r);this.brief={...BRIEF,...(this.map==='granite'?HIGH:null),...brief};if(this.map==='granite')this.gold=(x,z,t)=>this.n(x*.009+80,z*.009)+.5*(t-.5)>.13;if(brief?.name)this.name=brief.name;
    const p=new Uint8Array(512),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)p[i]=a[i&255];this.p=p;this.seedN=hash(this.seed+'|stones');this.blocks=new Map();this.gx=this.gz=0;this.eye=1e9;this.top=1e6;this.roads=[];this.creeks=[];this.spots=[];this.pads=[];this.builds=[]}

  /* burned country. burn is a list of fires. Each one has the way it's headed (x, z), how far along that it's got (front), and if it's one tongue and not a whole front:
     where it started (u, s), how fast it narrows (curve) and where its back end is (tail). Patches of green get skipped, the way they do. 0 is untouched, 1 is black */
  burnt(x,z){const B=this.burn;if(!B)return 0;const n=46*this.n(x*.011+7,z*.011)+15*this.n(x*.047,z*.047+3);let v=0;for(const b of B){const u=x*b.x+z*b.z-(b.u||0),s=z*b.x-x*b.z-(b.s||0),a=b.front-(b.curve||0)*s*s-u+n;if(a<-9)continue;const e=smooth(-9,9,a)*(b.tail==null?1:smooth(-9,9,u-b.tail+n*.3));if(e>v)v=e}return v?v*(1-.94*smooth(.26,.4,this.n(x*.0052+31,z*.0052-8)+.12*this.n(x*.04,z*.04+60))):0}
  kind(t){const k=treeKind(this.map,t.tone);return this.burn&&this.burnt(t.x,t.z)>.22+.5*((t.tone*31)%1)?4:k}

  /* ---------- the hills ----------
     Lift the land unevenly, let water cut it down for a few million years on a 16 m grid, stir it a little so nothing lines up with the grid, then do it again at 8 m */
  *raise(){const B=this.brief,R=this.R,S=SPAN,edge=(x,z)=>smooth(760,1010,Math.max(Math.abs(x),z)),lift=(n,q)=>{const up=new Float32Array(n*n),hard=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*q+LO,z=j*q+LO,k=i+j*n;up[k]=Math.max(.25,.9+1.5*this.fbm(x*.0021+3,z*.0021,3)+.45*edge(x,z));hard[k]=.022*(1+.8*this.fbm(x*.0045+50,z*.0045,3))*(.75+.5*R())}return[up,hard]};
    let n=129,q=16,h=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*q+LO,z=j*q+LO;h[i+j*n]=8+(z-LO)*.014+30*this.fbm(x*.0036,z*.0036,4)+6*this.n(x*.017,z*.017)+5*R()+14*edge(x,z)}
    const ox=Math.round(n*(.32+.36*R()));let out=[-1,0,1].map(d=>ox+d+n);for(const o of out)h[o]=0;let C=new Carve(n,q,h,out),[up,hard]=lift(n,q);for(let i=0;i<26;i++){C.age(12,up,hard,B.steep,.25,2600);if(i%6===5)yield .02+.06*i/26}
    {const src=new Sheet(n,q,h),N=257,Q=8,o=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*Q+LO,z=j*Q+LO,e=1-smooth(880,1000,Math.max(Math.abs(x),Math.abs(z)));o[i+j*N]=src.soft(x+e*34*this.fbm(x*.0085,z*.0085+9,2),z+e*34*this.fbm(x*.0085+60,z*.0085,2))+9*this.fbm(x*.013+7,z*.013,4)}h=o;n=N;q=Q}
    out=out.map(o=>(o%129)*2+n);for(const o of out)h[o]=0;C=this.cut=new Carve(n,q,h,out);[up,hard]=lift(n,q);for(let i=0;i<8;i++){C.age(5,up,hard,B.steep+.1,.3,1300);if(i%3===2)yield .08+.06*i/8}
    let mx=0;for(const v of h)if(v>mx)mx=v;const k=B.relief/mx;for(let i=0;i<h.length;i++)h[i]*=k;C.drain();this.land=new Sheet(n,q,h);this.mouth=[(out[1]%n)*q+LO,LO+q]}

  /* creeks: where enough ground drains to one place that it runs all summer. Valleys get flat floors, wide in some spots and pinched in others */
  *water_(){const C=this.cut,{n,q,h,order,to,area}=C,W0=9e4,stem=new Uint8Array(n*n);for(let i=0;i<C.count;i++){const k=order[i];if(area[k]>W0)stem[k]=1}
    const d=new Float32Array(n*n).fill(1e9),own=new Int32Array(n*n).fill(-1),H=new Heap(n*n);for(let k=0;k<n*n;k++)if(stem[k]){d[k]=0;own[k]=k;H.push(0,k)}while(H.n){const k=H.pop(),x=k%n,z=k/n|0;if(d[k]>220)continue;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b||x+a<0||z+b<0||x+a>=n||z+b>=n)continue;const m=k+a+b*n,e=d[k]+(a&&b?1.41421:1)*q;if(e<d[m]){d[m]=e;own[m]=own[k];H.push(e,m)}}}
    this.floor=new Float32Array(n*n);const wide=k=>{const x=k%n*q+LO,z=(k/n|0)*q+LO,s=Math.sqrt(area[k]/4e6);return 1.5+12*s+(3+74*s)*this.brief.floor/46*smooth(.0,.36,this.n(x*.0042+13,z*.0042)+.2*this.n(x*.013,z*.013)+.06)};
    for(let k=0;k<n*n;k++){if(own[k]<0)continue;const o=own[k],w=wide(o),e=d[k],t=e-w,f=e<w?.03*e:.03*w+(t<30?.0108*t*t:.65*(t-15));if(h[o]+f<h[k])h[k]=h[o]+f;this.floor[k]=e<w?1:Math.max(0,1-t/16)}
    // slopes settle where they meet the flats
    {const t=new Float32Array(n*n);for(let p=0;p<7;p++){t.set(h);for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=i+j*n;if(own[k]<0||stem[k])continue;h[k]+=.2*(t[k-1]+t[k+1]+t[k-n]+t[k+n]-4*t[k])*Math.max(0,1-d[k]/235)}}}yield .16;
    // trace each creek from its head to where it meets a bigger one
    const has=new Int32Array(n*n).fill(-1),from=new Uint8Array(n*n);for(let k=0;k<n*n;k++)if(stem[k]&&to[k]!==k&&stem[to[k]])from[to[k]]++;const heads=[];for(let i=C.count-1;i>=0;i--){const k=order[i];if(stem[k]&&!from[k])heads.push(k)}
    // longest first, so the main creek keeps its name all the way up
    const run=k=>{let l=0;for(;;){l+=q;const t=to[k];if(t===k)return l;k=t}};heads.sort((a,b)=>run(b)-run(a));for(const s of heads){const p=[];let k=s;for(;;){p.push(k);if(has[k]>=0||to[k]===k)break;has[k]=this.creeks.length;k=to[k]}if(p.length<4)continue;const pts=p.map(k=>[k%n*q+LO,(k/n|0)*q+LO,h[k],area[k]]);
      for(let t=0;t<5;t++)for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i+1],c=pts[i];c[0]=(a[0]+2*c[0]+b[0])/4;c[1]=(a[1]+2*c[1]+b[1])/4}
      const o=[];for(let i=0;i<pts.length-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],e=pts[Math.min(pts.length-1,i+2)];for(let t=0;t<2;t++){const u=t/2,x=cubic(a[0],b[0],c[0],e[0],u),z=cubic(a[1],b[1],c[1],e[1],u),g=lerp(b[3],c[3],u),m=1.6+3.4*Math.sqrt(g/4e6);o.push({x:x+m*this.n(x*.045,z*.045+3),z:z+m*this.n(x*.045+30,z*.045),y:lerp(b[2],c[2],u),w:.35+2.9*Math.pow(g/4e6,.55)*(1+.35*this.n(x*.03+5,z*.03)),a:g})}}const e=pts[pts.length-1];o.push({x:e[0],z:e[1],y:e[2],w:o[o.length-1].w,a:e[3]});
      for(let i=1;i<o.length;i++)o[i].y=Math.min(o[i].y,o[i-1].y-.004);this.creeks.push({pts:o,main:!this.creeks.length,len:p.length*q})}
    this.stem=stem;this.reach=d;yield .18}

  /* ---------- roads ----------
     Laid out the way a logging outfit would: pick where they need to get to, then find a grade a loaded truck can hold.
     The search knows which way it's pointed, so it swings wide and doubles back when a hill is too steep to go straight at. 16 m squares, 16 headings. */
  net(){const L=this.land,n=129,q=16,N=n*n,h=new Float32Array(N),wet=new Uint8Array(N);for(let k=0;k<N;k++){const x=k%n*q+this.lx,z=(k/n|0)*q+this.lz;h[k]=(L.at(x,z)*2+L.at(x+5,z)+L.at(x-5,z)+L.at(x,z+5)+L.at(x,z-5))/6;let a=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const m=L.id(x+i*5,z+j*5);if(this.stem[m])a=Math.max(a,this.cut.area[m])}wet[k]=a>6e5?2:a>0?1:0}
    const D=[[1,0],[2,1],[1,1],[1,2],[0,1],[-1,2],[-1,1],[-2,1],[-1,0],[-2,-1],[-1,-1],[-1,-2],[0,-1],[1,-2],[1,-1],[2,-1]];this.g={n,q,h,wet,D,road:new Int16Array(N).fill(-1),cost:new Float32Array(N*16),from:new Int32Array(N*16),heap:new Heap(N*4),x:k=>k%n*q+this.lx,z:k=>(k/n|0)*q+this.lz,id:(x,z)=>clamp(Math.round((x-this.lx)/q),2,n-3)+clamp(Math.round((z-this.lz)/q),2,n-3)*n}}
  /* from one spot (or out of any road that's there already, if join is set) to another. Returns the squares it goes through */
  *seek(a,b,kind,join,shy){const G=this.g,{n,q,h,wet,D,road,cost,from,heap}=G,K=ROADS[kind],bx=b%n,bz=b/n|0,big=1e9;cost.fill(big);heap.n=0;const near=(x,z)=>Math.hypot(x-bx,z-bz)*q*(join?1.25:kind==='main'?1.3:1.75),put=(k,d,c,f)=>{const s=k*16+d;if(c<cost[s]){cost[s]=c;from[s]=f;heap.push(c+near(k%n,k/n|0),s)}};
    if(join){for(let k=0;k<n*n;k++)if(road[k]>=0&&ROADS[this.roads[road[k]].kind].grade<=K.grade+.05)for(let d=0;d<16;d++)put(k,d,0,-1)}else for(let d=0;d<16;d++)put(a,d,0,-1);let c=0,end=-1;
    while(heap.n){const s=heap.pop(),k=s>>4,d=s&15,g=cost[s],x=k%n,z=k/n|0;if(heap.key>g+near(x,z)+1e-3)continue;if(k===b){end=s;break}if(++c%40000===0)yield 0;if(c>(join||kind==='main'?5e5:1.6e5))break;const y=h[k];
      for(let t=-3;t<=3;t++){const e=d+t+16&15,[dx,dz]=D[e],i=x+dx,j=z+dz;if(i<3||j<2||i>n-4||j>n-4)continue;const m=i+j*n,l=Math.hypot(dx,dz)*q,gr=Math.abs(h[m]-y)/l,r=gr/K.grade;let w=1+.5*r*r+(r>1?26*(r-1):0);
        // ground falling away to one side means digging, and tight corners on a side slope mean digging a lot
        const px=-dz/Math.hypot(dx,dz),pz=dx/Math.hypot(dx,dz),mx=x+dx*.5,mz=z+dz*.5,A=(u,v)=>h[clamp(Math.round(u),0,n-1)+clamp(Math.round(v),0,n-1)*n],side=Math.abs(A(mx+px,mz+pz)-A(mx-px,mz-pz))/(2*q);w+=1.1*(side/.5)**2;const turn=Math.abs(t);let f=l*w+(turn>1?turn*turn*(2.6+16*side):0);
        if(wet[m]&&!wet[k])f+=(wet[m]>1?95:26)*(shy?12:1);else if(wet[m]>1&&wet[k]>1)f+=l*1.6;if(road[m]>=0)f*=shy?3:join?.75:.5;if(i<7||j<4||i>n-8||j>n-8)f+=l*2;put(m,e,g+f,s)}}
    if(end<0)return null;const p=[];for(let s=end;s>=0;s=from[s])p.push(s>>4);return p.reverse()}
  // squares into a road: round the corners off, set a grade it can hold, and remember which squares it took
  lay(cells,kind,more={}){const G=this.g,K=ROADS[kind],L=this.land,id=this.roads.length;let P=cells.map(k=>[G.x(k),G.z(k)]);const a0=more.start,b0=more.end;if(a0)P[0]=[...a0];if(b0)P[P.length-1]=[...b0];
    const fat=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],m=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/8));for(let t=0;t<m;t++)fat.push([lerp(a[0],b[0],t/m),lerp(a[1],b[1],t/m)])}fat.push(P[P.length-1]);P=fat;
    for(let t=0;t<7;t++){const o=P.map(p=>[...p]);for(let i=1;i<P.length-1;i++)for(let c=0;c<2;c++)P[i][c]=(o[i-1][c]+2*o[i][c]+o[i+1][c])/4}
    // nudge it along the hill toward where it wouldn't need any digging
    const pts=[];let carry=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);while(carry<=d){const t=carry/(d||1);pts.push({x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t)});carry+=4}carry-=d}const e=P[P.length-1],q=pts[pts.length-1];if(Math.hypot(q.x-e[0],q.z-e[1])>1.5)pts.push({x:e[0],z:e[1]});else{q.x=e[0];q.z=e[1]}
    const N=pts.length,nat=pts.map(p=>L.soft(p.x,p.z)),y=nat.slice();if(more.y0!=null)y[0]=more.y0;if(more.y1!=null)y[N-1]=more.y1;const fix0=more.y0!=null,fix1=more.y1!=null;
    for(let t=0;t<14;t++){const o=y.slice();for(let i=1;i<N-1;i++)y[i]=(o[i-1]+2*o[i]+o[i+1])/4}
    const lim=K.grade*1.25;for(let t=0;t<260;t++){let big=0;for(let u=1;u<N;u++){const i=t&1?N-u:u,d=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z)||.1,m=d*lim,s=y[i]-y[i-1],v=s>m?s-m:s<-m?s+m:0;if(v){big=Math.max(big,Math.abs(v));const A=i-1>0||!fix0,B=i<N-1||!fix1;if(A)y[i-1]+=B?v/2:v;if(B)y[i]-=A?v/2:v}}if(big<.01)break}
    pts.forEach((p,i)=>p.y=y[i]);let s=0;pts.forEach((p,i)=>{if(i)s+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);p.s=s});const r={id,kind,pts,len:s,...more};this.roads.push(r);for(let i=0;i<cells.length;i++){if(road_(G,cells[i])<0)G.road[cells[i]]=id}for(const p of pts){const k=G.id(p.x,p.z);if(G.road[k]<0)G.road[k]=id}return r}

  *plan(){const high=!!this.brief.slab,K_=k=>high?k==='main'?'rough':'jeep':k;this.net();const G=this.g,L=this.land,R=this.R,{n}=G,main=this.creeks[0].pts,mouth=this.mouth,H=L.a,far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    // where you come in: up the valley a little from where the creek leaves, on whichever bank has more room
    const spot=(x,z,r,f)=>{let best=null;for(let i=0;i<260;i++){const a=R()*6.283,d=Math.sqrt(R())*r,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(Math.abs(X)>930||Z<-1000||Z>930)continue;const v=f(X,Z);if(!best||v>best.v)best={v,x:X,z:Z}}return best},wetAt=(x,z)=>this.reach[L.id(x,z)];
    const at=main[Math.floor(main.length*.955)],gate=spot(at.x,at.z,70,(x,z)=>-L.slope(x,z,12)*30-Math.abs(wetAt(x,z)-26)*.08);this.gate=[gate.x,gate.z];yield .19;
    // the mainline follows the biggest creek as far as there's a valley to follow
    const up=main[Math.floor(main.length*(.30+.08*R()))],head=spot(up.x,up.z,90,(x,z)=>-L.slope(x,z,14)*30-Math.abs(wetAt(x,z)-40)*.05);let p=yield*this.seek(G.id(...this.gate),G.id(head.x,head.z),K_('main'));if(p)this.lay(p,K_('main'),{name:this.name+(high?' Trail':' Road'),start:this.gate});yield .23;
    // the lookout: a high knob with a view, not on the rim
    const tops=[];for(let j=10;j<n-10;j++)for(let i=10;i<n-10;i++){const k=i+j*n,y=G.h[k];let top=true;for(let a=-3;a<=3&&top;a++)for(let b=-3;b<=3;b++)if((a||b)&&G.h[k+a+b*n]>y){top=false;break}if(top)tops.push({k,x:G.x(k),z:G.z(k),y,v:y-.10*Math.hypot(G.x(k),G.z(k)-80)})}tops.sort((a,b)=>b.v-a.v);const top=this.high=tops[0];
    const no=1400+Math.floor(R()*9)*10+Math.floor(R()*5),tag=(()=>{let i=0;return()=>`${no}${'ABCDEFGHJKLMNP'[i++]||i}`})(),// a new road only gets built where there isn't one. It starts and ends right on the ones it meets
      snap=(k,t)=>{const r=this.roads[G.road[k]],x=G.x(t),z=G.z(t);let b=null,d=1e9;for(const p of r.pts){const e=Math.hypot(p.x-x,p.z-z);if(e<d){d=e;b=p}}return{x:b.x,z:b.z,y:b.y,r}},
      go=function*(cells,kind,more){if(!cells)return null;const runs=[];let cur=null,last=-1;for(const k of cells){if(G.road[k]>=0){if(cur){cur.push(k);runs.push(cur);cur=null}last=k}else{cur??=last>=0?[last]:[];cur.push(k)}}if(cur)runs.push(cur);let out=null;for(const c of runs){if(c.length<4)continue;const m={...more},a=c[0],b=c[c.length-1];if(G.road[a]>=0){const q=snap(a,c[1]);m.start=[q.x,q.z];m.y0=q.y;m.off=q.r.id}else if(c!==runs[0]||a!==cells[0])delete m.start;if(G.road[b]>=0){const q=snap(b,c[c.length-2]);m.end=[q.x,q.z];m.y1=q.y;m.into=q.r.id}else if(b!==cells[cells.length-1])delete m.end;const r=this.lay(c,kind,m);if(r)out=r}return out}.bind(this);this.no=no;
    p=yield*this.seek(0,top.k,K_('good'),true);yield*go(p,K_('good'),{name:high?'The way up':'Lookout Road',no:String(no+7),end:[top.x,top.z],to:'lookout'});yield .27;
    // landings: benches somebody could turn a log truck around on, spread out, each on its own spur
    const land=[],used=[[top.x,top.z],this.gate],close=(x,z,r)=>{const q=Math.ceil(r/G.q),k=G.id(x,z);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++){const m=k+a+b*n;if(G.road[m]>=0&&Math.hypot(a,b)*G.q<r)return true}return false};
    for(let t=0;t<900&&land.length<(high?6:9);t++){const x=(R()-.5)*1740,z=-880+R()*1760,s=L.slope(x,z,14),gap=land.length<5?330:240;if(s>.30||this.reach[L.id(x,z)]<34||used.some(u=>far(u,[x,z])<gap)||close(x,z,130))continue;used.push([x,z]);land.push({x,z,y:L.at(x,z)})}
    // near ones first, so far ones can branch off them
    const near=l=>{let d=1e9;for(const r of this.roads)for(let i=0;i<r.pts.length;i+=6)d=Math.min(d,Math.hypot(r.pts[i].x-l.x,r.pts[i].z-l.z));return d};let left=land.slice(),c=0;while(left.length){left.sort((a,b)=>near(a)-near(b));const l=left.shift(),kind=K_(c<2?'good':['rough','rough','old','good','rough','old'][Math.floor(R()*6)]);p=yield*this.seek(0,G.id(l.x,l.z),kind,true);const r=yield*go(p,kind,{no:tag(),end:[l.x,l.z],to:'landing'});if(r)this.pads.push({x:l.x,z:l.z,y:r.pts[r.pts.length-1].y,r:9+4*R(),kind:'landing',road:r.id});c++;yield .27+.12*c/land.length}
    // two dead ends close together but a long way around: somebody pushed a trail through
    const ends=this.roads.filter(r=>r.to==='landing').map(r=>r.pts[r.pts.length-1]);let made=0;for(let i=0;i<ends.length&&made<2;i++)for(let j=i+1;j<ends.length&&made<2;j++){const a=ends[i],b=ends[j],d=far([a.x,a.z],[b.x,b.z]);if(d<200||d>520)continue;const kind=made?'old':'jeep';p=yield*this.seek(G.id(a.x,a.z),G.id(b.x,b.z),kind);if(p&&p.length*G.q<d*2.4){const r=yield*go(p,kind,{no:tag(),start:[a.x,a.z],end:[b.x,b.z],to:'loop'});if(r)made++}}yield .42;
    // the short way up: straight from the valley to the top
    {const m=this.roads[0].pts,q=m[Math.floor(m.length*(.35+.3*R()))];p=yield*this.seek(G.id(q.x,q.z),top.k,'jeep');yield*go(p,'jeep',{name:'Shortcut',no:'Unmarked',start:[q.x,q.z],to:'top'})}yield .45;
    // a transmission line cuts straight across everything, and a rough trail follows it from tower to tower
    if(!high){const a=(R()-.5)*.9,ux=Math.cos(a),uz=Math.sin(a),cz=-120+R()*380,W=[];let s=-1010,last=null;while(s<1010){let best=null;for(let d=last==null?0:210;d<=(last==null?90:330);d+=10){const x=(s+d)*ux,z=cz+(s+d)*uz;if(Math.abs(x)>1016||Math.abs(z)>1016)continue;const y=L.at(x,z),v=y-.0009*(d-270)**2-(this.reach[L.id(x,z)]<26?60:0);if(!best||v>best.v)best={v,d,x,z,y}}if(!best)break;W.push(best);last=s+=best.d;s=last}
      this.line=W.map(t=>[t.x,t.z,t.y]);this.lineDir=[ux,uz];this.lineAt=(x,z)=>Math.abs((z-cz)*ux-x*uz);for(let i=1;i<W.length;i++){const A=W[i-1],B=W[i];if(Math.max(Math.abs(A.x),Math.abs(B.x),Math.abs(A.z),Math.abs(B.z))>930)continue;p=yield*this.seek(G.id(A.x,A.z),G.id(B.x,B.z),'jeep');if(p&&p.length*G.q<far([A.x,A.z],[B.x,B.z])*2.6)yield*go(p,'jeep',{name:'Power line trail',no:'Line',start:[A.x+uz*9,A.z-ux*9],end:[B.x+uz*9,B.z-ux*9],to:'line'})}}yield .5;
    // a way somebody went once and never told anyone about. It isn't on the map and there's no sign for it
    for(const q of this.brief.lines||[]){const pad=this.roads.find(r=>r.no===q.from),a=pad?.pts.at(-1),m=this.roads[0].pts,b=m.reduce((x,y)=>far([y.x,y.z],q.to)<far([x.x,x.z],q.to)?y:x);if(!a)continue;const u=yield*this.seek(G.id(a.x,a.z),G.id(...q.via),'old',false,true),v=u&&(yield*this.seek(G.id(...q.via),G.id(b.x,b.z),'old',false,true));if(v)this.lay([...u,...v.slice(1)],'old',{name:q.name,faint:1,to:q.to_||'line of trees',start:[a.x,a.z],end:[b.x,b.z],y0:a.y,y1:b.y,off:pad.id,into:0})}
    this.pads.push({x:this.gate[0],z:this.gate[1],y:this.roads[0].pts[0].y,r:15,kind:'gate'},{x:top.x,z:top.z,y:this.roads.find(r=>r.to==='lookout')?.pts.at(-1).y??L.at(top.x,top.z),r:8.5,kind:'top'});
    this.spots.push({id:'summit',name:'The lookout',x:top.x,z:top.z,r:9});for(const q of this.pads)if(q.road!=null)this.spots.push({id:'pad'+q.road,name:'Landing '+this.roads[q.road].no,x:q.x,z:q.z,r:9})
  }

  /* ---------- what happened to it since ----------
     Where roads meet water, and what weather, trucks and neglect have done to each one */
  *wear(){const R=this.R,L=this.land,hit=(a,b,c,d)=>{const x=b.x-a.x,z=b.z-a.z,u=d.x-c.x,v=d.z-c.z,k=x*v-z*u;if(Math.abs(k)<1e-6)return null;const t=((c.x-a.x)*v-(c.z-a.z)*u)/k,s=((c.x-a.x)*z-(c.z-a.z)*x)/k;return t>=0&&t<=1&&s>=0&&s<=1?[t,s]:null},n=this.bn,bins=()=>Array.from({length:n*n},()=>null),W=this.wbin=bins(),drop=(bin,x,z,m,v)=>{for(let j=Math.floor((z-m-this.bz)/16);j<=Math.floor((z+m-this.bz)/16);j++)for(let i=Math.floor((x-m-this.bx)/16);i<=Math.floor((x+m-this.bx)/16);i++)if(i>=0&&j>=0&&i<n&&j<n){const a=bin[i+j*n]??=[];if(a[a.length-1]!==v)a.push(v)}};this.decks=[];this.logs=[];const B=this.bin=bins();// which roads pass near each 16 m square, so nothing has to look at all of them
    this.creeks.forEach((c,q)=>{for(let i=1;i<c.pts.length;i++)drop(W,(c.pts[i].x+c.pts[i-1].x)/2,(c.pts[i].z+c.pts[i-1].z)/2,c.pts[i].w*3+9,q<<16|i)});
    for(const r of this.roads){const P=r.pts,K=ROADS[r.kind];r.hits=[];const add=(t,s,o={})=>r.hits.push({t,s,...o});
      // creeks. A road that matters gets a bridge or a pipe. The rest drive through
      for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=W[Math.floor((a.x-this.bx)/16)+Math.floor((a.z-this.bz)/16)*n];if(l)for(const v of l){const c=this.creeks[v>>16],A=c.pts[(v&65535)-1],B=c.pts[v&65535],q=hit(a,b,A,B);if(!q)continue;const w=lerp(A.w,B.w,q[1]),y=lerp(A.y,B.y,q[1]),how=this.atlas&&w>3.1||w>1.05&&(r.id||a.s>24)&&(r.kind==='main'||r.kind==='good'&&w>1.5)?'bridge':r.kind==='main'||r.kind==='good'?'pipe':'ford';if(r.hits.some(h=>h.c&&Math.abs(h.s-(a.s+q[0]*(b.s-a.s)))<14))continue;const la=Math.hypot(b.x-a.x,b.z-a.z)||1,lb=Math.hypot(B.x-A.x,B.z-A.z)||1,sn=Math.max(.42,Math.abs((b.x-a.x)*(B.z-A.z)-(b.z-a.z)*(B.x-A.x))/la/lb),l=(w+1.3)/sn+K.w*Math.sqrt(1-sn*sn)/sn+1,s=a.s+q[0]*(b.s-a.s);
        // a bridge needs a road at both ends of it. This close to a junction, or to another bridge, it's a pipe and a lot of dirt
        const crowd=how==='bridge'&&!this.brief.bridges&&(r.off!=null&&s<l+K.w+8||s>r.len-l-(r.into!=null?K.w+8:5)||r.hits.some(h=>h.t==='bridge'&&Math.abs(h.s-s)<h.l+l+9));add(crowd?'pipe':how,s,{c:1,w,y,l,x:lerp(a.x,b.x,q[0]),z:lerp(a.z,b.z,q[0])})}}
      // small draws, dry most of the year. Keep the pipe clear and nothing happens. Don't, and the road goes down the hill
      const F=this.cut;let last=-60;for(let i=4;i<P.length-4;i++){const p=P[i];if(p.s-last<34||r.tied&&!this.free(r,p.s))continue;let a=0;const k=L.id(p.x,p.z);for(const m of[k,k+1,k-1,k+L.n,k-L.n])a=Math.max(a,this.stem[m]?0:F.area[m]);if(a<7e3||this.reach[k]<20||r.faint)continue;const v=R();last=p.s;if(K.wear<.5)add('pipe',p.s,{w:.3,y:p.y-1.1,x:p.x,z:p.z,dry:1});else if(v<(r.kind==='old'?.62:.30))add('gully',p.s,{a:.45+1.0*R()*(r.kind==='old'?1.15:.8),b:.9+1.3*R(),x:p.x,z:p.z});else if(v<.8)add('mud',p.s,{a:.14+.2*R(),b:2.6+2.4*R(),x:p.x,z:p.z})}
      const at=s=>{let i=1;while(i<P.length-1&&P[i].s<s)i++;const a=P[i-1],b=P[i],t=(s-a.s)/(b.s-a.s||1);return{x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),y:lerp(a.y,b.y,t),i}},clear=(s,g)=>s>g&&s<r.len-g&&(!r.tied||this.free(r,s))&&!r.hits.some(h=>Math.abs(h.s-s)<g),many=(per,f)=>{for(let q=0,n=Math.floor(r.len/per+R());q<n;q++){const s=14+R()*(r.len-28);if(clear(s,13))f(s,at(s))}};
      if(r.faint)many(560,(s,p)=>add('log',s,{a:.14+.10*R(),k:(R()-.5)*.8,x:p.x,z:p.z}));else{
      if(r.kind==='rough')many(170,(s,p)=>add('mud',s,{a:.1+.2*R(),b:2.4+3*R(),x:p.x,z:p.z}));
      if(r.kind==='old'){if(!this.atlas)add('berm',Math.min(11,r.len*.2),{a:.5+.35*R(),b:1.35,x:at(9).x,z:at(9).z});for(let s=34+R()*20;s<r.len-20;s+=38+R()*24)if(clear(s,7))add('bar',s,{a:Math.min(this.brief.bars||1,.24+.14*R()),k:R()<.5?.5:-.5});many(150,(s,p)=>add('log',s,{a:.13+.17*R()*R()+.05*R(),k:(R()-.5)*.9,x:p.x,z:p.z}));many(520,(s,p)=>{if(L.slope(p.x,p.z)>.3)add('slide',s,{b:5+5*R(),x:p.x,z:p.z})})}
      if(r.kind==='rough')many(620,(s,p)=>{if(L.slope(p.x,p.z)>.34)add('slide',s,{b:4+3*R(),x:p.x,z:p.z})});
      // a hard one (tract.js) is mostly rock: steps up to your hubs, one side of them taller than the other so there's a line to pick, boulder gardens in between, and ruts crossed up enough to lift a wheel
      if(r.hard){let s=26;while(s<r.len-22){const t=R(),p=at(s);if(!r.tied||this.free(r,s)){if(!r.hits.some(h=>Math.abs(h.s-s)<9)){if(t<.46)add('ledge',s,{a:.30+.24*R(),b:3.2+2*R(),k:(R()<.5?-1:1)*(.35+.5*R()),x:p.x,z:p.z});else if(t<.74)add('garden',s,{b:6+5*R(),big:1.7+.9*R(),x:p.x,z:p.z});else if(t<.90)add('twist',s,{a:.20+.14*R(),b:2.3+.8*R(),x:p.x,z:p.z});else add('log',s,{a:.15+.10*R(),k:(R()-.5)*.8,x:p.x,z:p.z})}}s+=17+15*R()}}
      else if(r.kind==='jeep'){many(75,(s,p)=>add('ledge',s,{a:.18+.26*R(),b:4+4*R(),k:(R()-.5)*.7,x:p.x,z:p.z}));many(110,(s,p)=>add('garden',s,{b:5+6*R(),x:p.x,z:p.z}));many(260,(s,p)=>add('log',s,{a:.13+.12*R(),k:(R()-.5)*.8,x:p.x,z:p.z}))}}
      r.hits.sort((a,b)=>a.s-b.s);
      // the grade gives way to water: over the top of it, or down to it
      for(const h of r.hits)if(h.t==='bridge'){let i=1;while(i<P.length-1&&P[i].s<h.s)i++;const a=P[Math.max(0,i-2)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l;P.forEach((p,j)=>{if(j<1&&r.off!=null||j===P.length-1&&r.into!=null)return;const t=p.s-h.s,k=1-smooth(h.l+2,h.l+32,Math.abs(t));if(k>0){p.x=lerp(p.x,h.x+ux*t,k);p.z=lerp(p.z,h.z+uz*t,k)}})}
      const y=P.map(p=>p.y),fix=new Uint8Array(P.length);fix[0]=r.off!=null?1:0;fix[P.length-1]=r.into!=null?1:0;const flat=[];for(const[i,v]of r.hold||[]){y[i]=v;fix[i]=1;flat.push([i,v])}P.forEach((p,i)=>{for(const q of this.pads){const d=Math.hypot(p.x-q.x,p.z-q.z);if(d>=q.r+5)continue;
        // a level spot keeps its road level. But when there's a creek to drive through just past the edge of it, the road gets ten metres to come down in, and the ground goes down with it (that's in shape). Without that there's a wall four feet high at the edge
        if(d>6&&r.hits.some(h=>h.t==='ford'&&Math.abs(p.s-h.s)<h.w+11.2&&Math.hypot(h.x-q.x,h.z-q.z)>q.r)){r.dips=1;continue}
        y[i]=q.y;fix[i]=1;flat.push([i,q.y])}});// where it touches a road that was there first, leaving it, running into it or going across, it stays at that road's height until it's clear
      P.forEach((p,i)=>{for(let q=this.roadsAt(p.x,p.z)-1;q>=0;q--){const Q=this.rq[q];if(Q[0]<ROADS[Q[4].kind].w+K.w+2.6){y[i]=Q[3];fix[i]=1;flat.push([i,y[i]]);break}}});
      // and where it doubles back across itself, that's a level crossing
      for(let i=1;i<P.length;i++)for(let j=i+8;j<P.length;j++){const a=P[i-1],c=P[j-1];if(Math.abs(a.x-c.x)>9||Math.abs(a.z-c.z)>9||!hit(a,P[i],c,P[j]))continue;const v=(y[i]+y[j])/2;P.forEach((p,k)=>{if(Math.abs(p.s-P[i].s)<8||Math.abs(p.s-P[j].s)<8){y[k]=v;fix[k]=1;flat.push([k,v])}})}
      for(const h of r.hits){if(!h.c)continue;const over=h.t==='bridge'?1.35+h.w*.12:h.t==='pipe'?.85+h.w*.5:-(.10+.11*h.w),to=h.y+over,m=h.t==='ford'?h.w+.8:h.t==='bridge'?h.l+1:h.w+2.6;for(let i=0;i<P.length;i++)if(fix[i]!==1&&Math.abs(P[i].s-h.s)<=m+2){if(h.t==='ford'||y[i]<to)y[i]=to;if(!fix[i])fix[i]=2}}
      const lim=K.grade*1.5+.02;for(let t=0;t<200;t++){let big=0;for(let u=1;u<P.length;u++){const i=t&1?P.length-u:u,d=P[i].s-P[i-1].s||.1,m=d*lim,s=y[i]-y[i-1],v=s>m?s-m:s<-m?s+m:0;if(!v)continue;const a=!fix[i-1],b=!fix[i];if(!a&&!b)continue;big=Math.max(big,Math.abs(v));if(a)y[i-1]+=b?v/2:v;if(b)y[i]-=a?v/2:v}if(big<.01)break}
      // then round the humps off, so a truck at speed stays on the ground. Bridges and pipes only ever push it up
      {const n=P.length,o=new Float64Array(n);for(let t=0;t<(K.wear<.3?26:12);t++){o.set(y);for(let i=1;i<n-1;i++)y[i]=(o[i-1]+2*o[i]+o[i+1])/4;for(const h of r.hits)if(h.c){const over=h.t==='bridge'?1.35+h.w*.12:h.t==='pipe'?.85+h.w*.5:null,m=h.t==='bridge'?h.l:h.t==='ford'?h.w+1.2:1.5;for(let i=1;i<n-1;i++)if(Math.abs(P[i].s-h.s)<=m)y[i]=over==null?h.y-(.10+.11*h.w):Math.max(y[i],h.y+over)}for(const[i,v]of flat)y[i]=v}
        // a deck is one straight board, so the road lines up with it before it gets there
        const hold=new Uint8Array(n);hold[0]=hold[n-1]=1;for(const[i]of flat)hold[i]=1;for(const h of r.hits){if(h.t==='ford')for(let i=0;i<n;i++)if(Math.abs(P[i].s-h.s)<=h.w+1.2){y[i]=h.y-(.10+.11*h.w);hold[i]=1}if(h.t!=='bridge')continue;const L=h.l+2.4,I=[];for(let i=0;i<n;i++)if(Math.abs(P[i].s-h.s)<=L)I.push(i);if(I.length<2)continue;const a=I[0],b=I[I.length-1];h.g=clamp((y[b]-y[a])/(P[b].s-P[a].s||1),-.05,.05);h.top=Math.max((y[a]+y[b])/2-h.g*((P[a].s+P[b].s)/2-h.s),h.y+1.3+h.w*.12);for(const i of I){y[i]=h.top+h.g*(P[i].s-h.s);hold[i]=1}}
        for(let t=0;t<30;t++){o.set(y);for(let i=1;i<n-1;i++)if(!hold[i])y[i]=(o[i-1]+2*o[i]+o[i+1])/4}}P.forEach((p,i)=>p.y=y[i]);
      for(const h of r.hits){const p=at(h.s),a=P[Math.max(0,p.i-2)],b=P[Math.min(P.length-1,p.i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;h.x??=p.x;h.z??=p.z;h.ux=(b.x-a.x)/l;h.uz=(b.z-a.z)/l;h.h=p.y;h.r=r.id;
        if(h.t==='bridge')this.decks.push({x:h.x,z:h.z,ux:h.ux,uz:h.uz,l:h.l+.9,w:K.w+.3,y:h.top??p.y,g:h.g??0});
        if(h.t==='log'){const c=Math.cos(h.k+1.57),s2=Math.sin(h.k+1.57),ax=h.ux*c-h.uz*s2,az=h.uz*c+h.ux*s2,n=3.4+3*R();this.logs.push(h.log={x:h.x-ax*(R()-.5)*2,z:h.z-az*(R()-.5)*2,ax,az,l:n,r:h.a,road:r.id})}}
      for(let i=1;i<P.length;i++)drop(B,(P[i].x+P[i-1].x)/2,(P[i].z+P[i-1].z)/2,K.w+13,r.id<<16|i);if(this.atlas)yield .53}
    this.knit();
    this.dbin=new Map();for(const d of this.decks)for(let j=Math.floor((d.z-d.l-5)/16);j<=Math.floor((d.z+d.l+5)/16);j++)for(let i=Math.floor((d.x-d.l-5)/16);i<=Math.floor((d.x+d.l+5)/16);i++){const k=i*4096+j;this.dbin.has(k)||this.dbin.set(k,[]);this.dbin.get(k).push(d)}
    yield .52;
    for(const r of this.roads){const m=Math.ceil(r.len/8)+2;r.near=Array.from({length:m},()=>null);for(const h of r.hits){const g=(h.b||1)*2.4+3;for(let i=Math.max(0,Math.floor((h.s-g)/8));i<=Math.min(m-1,Math.floor((h.s+g)/8));i++)(r.near[i]??=[]).push(h)}}
    yield .54}

  // the closest a creek comes to a spot: how far from the edge of the water (less than nothing is in it), how high the water is there, and where
  runs(c,x,z){const P=c.pts;let o=null;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],ux=b.x-a.x,uz=b.z-a.z;let t=((x-a.x)*ux+(z-a.z)*uz)/(ux*ux+uz*uz||1);t=t<0?0:t>1?1:t;const X=a.x+ux*t,Z=a.z+uz*t,w=lerp(a.w,b.w,t),e=Math.hypot(x-X,z-Z)-w;if(!o||e<o.e)o={e,w,x:X,z:Z,y:lerp(a.y,b.y,t),i}}return o}
  /* A side creek gets all the way to the one it runs into. They're traced on 8 m squares and then smoothed, so most of them used to quit a few metres short, and the rest came in higher or lower than the water they were joining.
     The last stretch gets laid over again a metre at a time: on into the bigger creek, and down to its level by the edge of it. Every road's crossing keeps the water it was built for, which is why this waits for the roads.
     Open country does its own (mouths, tract.js) */
  knit(){if(this.atlas)return;const cross=[];for(const r of this.roads)for(const h of r.hits)if(h.c)cross.push([h.x,h.z,ROADS[r.kind].w+.7]);
    this.creeks.forEach((c,q)=>{const P=c.pts,E=P[P.length-1];if(!q||Math.max(Math.abs(E.x),Math.abs(E.z))>1012)return;let m=null,big=null;for(let j=0;j<q;j++){const o=this.runs(this.creeks[j],E.x,E.z);if(!m||o.e<m.e){m=o;big=this.creeks[j]}}if(m.e>14)return;
      // k: the last of it that's worth keeping. from: where it starts getting laid over
      const e=P.map((p,i)=>i<P.length-16?99:this.runs(big,p.x,p.z).e);let k=P.length-3;while(k>1&&e[k]<1.5)k--;/* a road that crosses down here still crosses the creek and not the place it used to be */for(const[x,z]of cross)if(Math.hypot(x-E.x,z-E.z)<40){const o=this.runs(c,x,z);if(o.e<-.5*o.w&&o.i>k)k=Math.min(P.length-2,o.i)}let from=k;while(from>1&&e[from]<7&&k-from<4)from--;if(from<1)return;
      // it goes in headed a little downstream
      const B=big.pts;let g=Math.min(3.5,.5*Math.hypot(P[k].x-m.x,P[k].z-m.z)),i=m.i,T={x:m.x,z:m.z};while(g>0&&i<B.length){const b=B[i],l=Math.hypot(b.x-T.x,b.z-T.z);if(l>g){T={x:lerp(T.x,b.x,g/l),z:lerp(T.z,b.z,g/l)};g=0}else{T={x:b.x,z:b.z};g-=l;i++}}
      const Q=[...P.slice(from-1,k+1),T],y1=P[k].y,out=[];let edge=null;for(let i=1;i<Q.length-1;i++){const a=Q[i-1],b=Q[i],c=Q[i+1],d=Q[Math.min(Q.length-1,i+2)],n=Math.max(1,Math.round(Math.hypot(c.x-b.x,c.z-b.z)));for(let t=i===1?1:0;t<n;t++){const u=t/n,/* only the new piece gets to curve */C=c===T?(p,q,r,s)=>cubic(p,q,r,s,u):(p,q,r)=>lerp(q,r,u);out.push({x:C(a.x,b.x,c.x,d.x),z:C(a.z,b.z,c.z,d.z),y:lerp(b.y,c.y??y1,u),w:lerp(b.w,c.w??b.w,u),a:b.a})}}out.push({x:T.x,z:T.z,y:y1,w:P[k].w,a:P[k].a});
      for(const p of out){p.m=this.runs(big,p.x,p.z);if(!edge&&p.m.e<.3)edge=p}if(!edge)return;const gap=Math.abs(edge.y-edge.m.y);let room=clamp(4*gap+1.2,1.6,6);for(const[x,z,w]of cross)if(Math.hypot(x-edge.x,z-edge.z)<14&&this.runs(c,x,z).e<0){const o=this.runs(big,x,z).e-w;if(o>-w)room=Math.min(room,Math.max(.8,o))}
      for(const p of out){const o=p.m;p.y=lerp(o.y,p.y,smooth(0,room,o.e));p.w*=1+.3*(1-smooth(0,3,o.e));delete p.m}c.pts=[...P.slice(0,from+1),...out];c.into=big});
    // what's near what has to be worked out over again
    const n=SPAN/16,W=this.wbin=Array.from({length:n*n},()=>null);this.creeks.forEach((c,q)=>{for(let k=1;k<c.pts.length;k++){const a=c.pts[k-1],b=c.pts[k],x=(a.x+b.x)/2,z=(a.z+b.z)/2,m=b.w*3+9;for(let j=Math.max(0,Math.floor((z-m-LO)/16));j<=Math.min(n-1,Math.floor((z+m-LO)/16));j++)for(let i=Math.max(0,Math.floor((x-m-LO)/16));i<=Math.min(n-1,Math.floor((x+m-LO)/16));i++)(W[i+j*n]??=[]).push(q<<16|k)}})}

  // the lip of a side creek: the straight line across its mouth, from the corner of one bank to the corner of the other, at the bigger one's height. pts: its last stretch. n points back up it
  lip_(c){const b=c.into,P=c.pts,n=P.length;let i=n-1;while(i>0&&this.runs(b,P[i].x,P[i].z).e<2+2*P[i].w)i--;const bank=s=>{let o=null;for(let k=i;k<n-1;k++){const a=P[k],d=P[k+1],l=Math.hypot(d.x-a.x,d.z-a.z)||1,m=Math.ceil(l/.4);for(let t=0;t<=m;t++){const f=t/m,w=lerp(a.w,d.w,f)*s,x=lerp(a.x,d.x,f)-(d.z-a.z)/l*w,z=lerp(a.z,d.z,f)+(d.x-a.x)/l*w,e=this.runs(b,x,z).e;if(e<=0){if(!o)return null;const u=o[2]/(o[2]-e),X=lerp(o[0],x,u),Z=lerp(o[1],z,u);return[X,Z,this.runs(b,X,Z)]}o=[x,z,e]}}return null},p=bank(1),q=bank(-1);if(!p||!q)return null;
    const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.2)return null;let nx=(q[1]-p[1])/l,nz=(p[0]-q[0])/l;const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;if((P[i].x-x)*nx+(P[i].z-z)*nz<0){nx=-nx;nz=-nz}return{x,z,nx,nz,r:l/2+2.5,pts:P.slice(Math.max(0,i-1)),y:(p[2].y+q[2].y)/2,/* how much it climbs from one end to the other */g:(q[2].y-p[2].y)/((q[1]-p[1])*nx-(q[0]-p[0])*nz),k:(swell(p[2].w)+swell(q[2].w))/2,/* and the same for how much of a rise it feels */h:(swell(q[2].w)-swell(p[2].w))/((q[1]-p[1])*nx-(q[0]-p[0])*nz)}}

  /* How far a rise in the creeks lifts the water at a spot, once creekNear's been asked. Little creeks don't come up as far as big ones do. So one that's up backs into every little one that runs into it: a flat sheet of water, as high as
     the bigger one is at the lip, and as far up as that's still the higher of the two */
  brim(x,z){const r=this.rise;let u=r*swell(this.cw);for(let c=this.creeks[this.ce>>16],L;L=this.lipOf(c);c=c.into)u=Math.max(u,Math.min(0,this.sill(L,x,z)-this.cy)+r*this.lk);return u}
  lipOf(c){return c.lip===undefined?c.lip=c.into?this.lip_(c):null:c.lip}
  // how high the bigger one is, going by where you are along the lip. And how much of a rise it feels, in lk
  sill(L,x,z){const a=clamp((z-L.z)*L.nx-(x-L.x)*L.nz,-L.r-6,L.r+6);this.lk=clamp(L.k+L.h*a,.05,1);return L.y+L.g*a}

  /* The water, ready to draw. A strip down every creek, as wide as the water, with how deep it is written at every corner, and every corner's worked out the way the tires' water is. Out past the bank there's another strip on
     each side for when the creeks come up. Where two of them meet they both stop at the same line, so there's never one lying on top of the other.
     Every corner knows how many seconds of water are upstream of it, too, so the foam goes by at the speed that part of the creek really runs.
     put gets three corners at a time, and whether they're one of those outside strips. A corner is x, y, z, how deep, how much of a rise it feels, a flag, the four numbers from along, and then the bigger creek backing up into this one: how much of a rise that feels, and how far below this water it is.
     here: leave out the stretches where this says no */
  *films(put,here){const mouths=new Map();for(const c of this.creeks)if(c.into){const T=c.pts[c.pts.length-1];mouths.has(c.into)||mouths.set(c.into,[]);mouths.get(c.into).push(T)}
    // in the water at a mouth, it goes by which side of the lip you're on. Everywhere else it's whoever's closest
    const lips=new Map(),lip=(o,x,z)=>{const l=lips.get(o);if(l)for(const L of l)if(Math.hypot(x-L.x,z-L.z)<L.r&&this.runs(L,x,z).e<.02)return L;return null};this.creeks.forEach((c,q)=>{const L=this.lipOf(c);if(!L)return;L.q=q;L.b=this.creeks.indexOf(c.into);for(const k of[L.q,L.b]){lips.has(k)||lips.set(k,[]);lips.get(k).push(L)}});
    const mine=(q,x,z)=>{if(!this.creekNear(x,z))return true;const o=this.ce>>16,L=lip(o,x,z);return(L?(x-L.x)*L.nx+(z-L.z)*L.nz>0?L.q:L.b:o)===q},
      // the corner on the way from a to b where one creek's water turns into the other's. Along a lip both of them put it on the very same line, at the same height, so there's nothing to see between them
      turn=(q,a,b)=>{let u=0,v=1;for(let h=0;h<9;h++){const m=(u+v)/2;if(mine(q,lerp(a[0],b[0],m),lerp(a[2],b[2],m))===a[5])u=m;else v=m}const L=lip(q,lerp(a[0],b[0],u),lerp(a[2],b[2],u)),i=L&&(a[0]-L.x)*L.nx+(a[2]-L.z)*L.nz,t=L&&i/(i-(b[0]-L.x)*L.nx-(b[2]-L.z)*L.nz),on=L&&Math.abs(t-u)<.02,o=a.map((v,h)=>lerp(v,b[h],on?t:u));o[5]=true;if(on){o[1]=this.sill(L,o[0],o[2]);o[4]=this.lk;[o[10],o[11]]=back(this.creeks[L.b],o[0],o[1],o[2])}return o},
      // of all the bigger ones downstream, the one that backs up the most here. Two feet up is what it goes by
      back=(c,x,y,z)=>{let k=0,d=0,m=-1e9;for(let L;L=this.lipOf(c);c=c.into){const e=Math.min(0,this.sill(L,x,z)-y),u=this.lk;if(e+.6*u>m){m=e+.6*u;k=u;d=e}}return[k,d]};let rows=0;
    for(let q=0;q<this.creeks.length;q++){const c=this.creeks[q],P=c.pts,S=this.ways(c),M=mouths.get(c)||[],E_=P[P.length-1],near=(x,z)=>M.some(m=>Math.hypot(m.x-x,m.z-z)<9)||c.into&&Math.hypot(E_.x-x,E_.z-z)<9;
      // a corner: where, how deep, how much of a rise it feels, and whether this creek's the one that's there
      // past the edge of the water the number drops off fast, so the white along the shore stays a line
      const corner=(x,y,z,k,out)=>{const g=this.height(x,z,.25),v=out||this.wl<-3e3?-1e9:Math.min(y,this.wl),d=v-g;return[x,g<y&&v<y?Math.max(g,v):y,z,d>.004?d:Math.min(0,y-g)*3-.05,out>1?0:k,mine(q,x,z)]},
        row=(i,t)=>{const a=P[i],b=P[Math.min(P.length-1,i+1)],o=P[Math.max(0,i-1)],n=P[Math.min(P.length-1,i+2)],W=lerp(a.w,b.w,t),y=lerp(a.y,b.y,t),x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t);let ux=lerp(b.x-o.x,n.x-a.x,t),uz=lerp(b.z-o.z,n.z-a.z,t);const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;const k=swell(W),E=W+1+.77*W,I=i*3,J=Math.min(P.length-1,i+1)*3,s=lerp(S[I],S[J],t),v=lerp(S[I+1],S[J+1],t),r=lerp(S[I+2],S[J+2],t),at=d=>{const o_=Math.abs(d)<E-.01?0:Math.abs(d)<E+.1?1:2,c=corner(x-uz*d,y,z+ux*d,k,o_);c.push(s,d,v,r,...o_>1||this.atlas?[0,0]:back(this.creeks[q],c[0],y,c[2]));return c};return[-W-4.4,-E,-W,-W*.6,0,W*.6,W,E,W+4.4].map(at)};
      let last=null,j=0;const lay=r=>{if(last)for(let k=0;k<8;k++){const A=last[k],B=last[k+1],C=r[k+1],D=r[k],out=!k||k===7;for(const t of(j+k)&1?[[A,B,C],[A,C,D]]:[[A,B,D],[B,C,D]]){const n=(t[1][2]-t[0][2])*(t[2][0]-t[0][0])-(t[1][0]-t[0][0])*(t[2][2]-t[0][2]);let f=n>0?t:[t[0],t[2],t[1]];if(!f.some(v=>v[5]))continue;
          if(!f.every(v=>v[5])){/* some of it's the other creek's. Find the line between them along each side and keep what's ours */const o=[];for(let m=0;m<3;m++){const a=f[m],b=f[(m+1)%3];if(a[5])o.push(a);if(a[5]!==b[5])o.push(turn(q,a,b))}f=o}
          for(let m=1;m<f.length-1;m++)put([f[0],f[m],f[m+1]],out)}}last=r;j++},skip=here?i=>!here(P[i].x,P[i].z)&&!(i&&here(P[i-1].x,P[i-1].z))&&!(i<P.length-1&&here(P[i+1].x,P[i+1].z)):()=>false;
      // where it gets to a lake it stops, right at the shore, and it's quit hurrying by then. If it comes out the other side it starts over
      const wet=this.pond&&P.map(p=>this.under(p.x,p.z,p.y)>0),shore=i=>{const a=P[i],b=P[i+1];let u=0,v=1;for(let h=0;h<12;h++){const m=(u+v)/2;if(this.under(lerp(a.x,b.x,m),lerp(a.z,b.z,m),lerp(a.y,b.y,m))>0===wet[i])u=m;else v=m}const r=row(i,(u+v)/2);for(const c of r)c[8]=0;return[r,u]};
      for(let i=0;i<P.length;i++){if(skip(i)){last=null;continue}const n=i<P.length-1&&near(P[i].x,P[i].z)?Math.max(1,Math.round(Math.hypot(P[i+1].x-P[i].x,P[i+1].z-P[i].z))):1,turn_=wet&&i<P.length-1&&wet[i]!==wet[i+1]?shore(i):null;
        if(wet?.[i]){last=null;if(turn_){lay(turn_[0]);for(let t=1;t<n;t++)if(t/n>turn_[1]+.02)lay(row(i,t/n))}}else{for(let t=0;t<n;t++)if(!turn_||t/n<turn_[1]-.02||!t)lay(row(i,t/n));if(turn_){lay(turn_[0]);last=null}}if(++rows%16===0)yield}yield}}

  /* ---------- what grows where ----------
     8 m sheets the fine work looks things up in: how steep, how flat the valley is, what's hollow, how thick the woods are and how tall they stand */
  *cover(){const L=this.land,{n,q,a:h}=L,mk=()=>new Sheet(n,q),st=this.steep=mk(),fl=this.flat=new Sheet(n,q,this.floor),ho=this.hollow=mk(),wo=this.woods=mk(),age=this.stand=mk(),R=this.R;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=i+j*n;st.a[k]=Math.hypot(h[k+1]-h[k-1],h[k+n]-h[k-n])/(2*q);ho.a[k]=h[k]*2-(h[k-1]+h[k+1]+h[k-n]+h[k+n])/2}for(let i=0;i<n;i++){st.a[i]=st.a[i+n];st.a[i+n*n-n]=st.a[i+n*n-2*n];st.a[i*n]=st.a[i*n+1];st.a[i*n+n-1]=st.a[i*n+n-2]}
    // every landing had trees around it once. Some units are fresh, some have come back thick and all the same height, some left a few big ones standing
    this.units=this.pads.filter(p=>p.kind==='landing').map(p=>({x:p.x+(R()-.5)*50,z:p.z+(R()-.5)*50,r:62+58*R(),s:.7+.6*R(),a:R()*3.14,kind:['fresh','young','young','seed','fresh'][Math.floor(R()*5)]}));
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=i+j*n,x=i*q+LO,z=j*q+LO,f=fl.a[k],s=st.a[k],y=h[k]/this.brief.relief;let d=.95,t=1+.35*this.fbm(x*.006+20,z*.006,2)+.18*f;d*=1-.95*smooth(.45,.95,f)*smooth(-.22,.06,this.n(x*.0062+31,z*.0062));d*=1-.5*smooth(.52,.75,s);d*=1-.55*smooth(.74,.97,y+.08*this.n(x*.012,z*.012));d*=1-.85*smooth(.2,.36,this.n(x*.0068+5,z*.0068+3)+.3*this.n(x*.02,z*.02));if(this.brief.slab){d*=.62*(1-.8*smooth(.50,.86,y))*(1-.55*smooth(-.05,.3,this.n(x*.026+60,z*.026)));t*=1.02-.4*smooth(.3,.9,y)}
      for(const u of this.units){const dx=x-u.x,dz=z-u.z,c=Math.cos(u.a),e=Math.sin(u.a),r=Math.hypot((dx*c+dz*e)*u.s,(dz*c-dx*e)/u.s)/(u.r*(1+.28*this.n(x*.02+u.x,z*.02)));if(r<1.08){const v=1-smooth(.98,1.08,r);if(u.kind==='fresh'){d=lerp(d,.03,v);t=lerp(t,.35,v)}else if(u.kind==='seed'){d=lerp(d,.10,v);t=lerp(t,1.35,v)}else{d=lerp(d,1,v);t=lerp(t,.42+.1*this.n(u.x,u.z),v)}}}
      const w=this.lineAt?this.lineAt(x,z):99;if(w<24)d*=smooth(15,21,w);wo.a[k]=clamp(d,0,1);age.a[k]=clamp(t,.25,1.6)}
    this.start={x:this.gate[0],z:this.gate[1],yaw:0};{const P=this.roads[0].pts,a=P[0],b=P[Math.min(4,P.length-1)];this.start.yaw=Math.atan2(b.x-a.x,b.z-a.z)}if(this.brief.burn)this.burn=typeof this.brief.burn==='function'?this.brief.burn(this):structuredClone(this.brief.burn);if(this.map==='burn'){const s=this.start,l=Math.hypot(s.x,s.z)||1;this.burn=[{x:-s.x/l,z:-s.z/l,front:470}]}
    this.pbin=new Map();for(const p of this.pads)for(let j=Math.floor((p.z-p.r-14)/32);j<=Math.floor((p.z+p.r+14)/32);j++)for(let i=Math.floor((p.x-p.r-14)/32);i<=Math.floor((p.x+p.r+14)/32);i++){const k=i*4096+j;this.pbin.has(k)||this.pbin.set(k,[]);this.pbin.get(k).push(p)}yield .56}

  /* the nearest bit of each road that comes past here, closest last. Fills this.rq with [distance, along, side, height, road] and says how many */
  roadsAt(x,z){const n=this.bn,i=(x-this.bx)/16|0,j=(z-this.bz)/16|0,l=i<0||j<0||i>=n||j>=n?null:this.bin[i+j*n],Q=this.rq??=[[0,0,0,0,null],[0,0,0,0,null],[0,0,0,0,null]];if(!l)return 0;let c=0;for(let v=0;v<l.length;v++){const e=l[v],r=this.roads[e>>16],P=r.pts,b=P[e&65535],a=P[(e&65535)-1],ux=b.x-a.x,uz=b.z-a.z,L2=ux*ux+uz*uz||1;let t=((x-a.x)*ux+(z-a.z)*uz)/L2;t=t<0?0:t>1?1:t;const dx=x-a.x-ux*t,dz=z-a.z-uz*t,d=dx*dx+dz*dz;let q=null;for(let m=0;m<c;m++)if(Q[m][4]===r){q=Q[m];break}if(!q){if(c<3)q=Q[c++];else{/* four roads around here. The nearest three are the ones that count, or you could be driving up one that the ground doesn't know about */q=Q[0][0]>Q[1][0]?Q[0]:Q[1];if(Q[2][0]>q[0])q=Q[2];if(d>=q[0])continue}q[4]=r;q[0]=1e9}if(d<q[0]){q[0]=d;q[1]=a.s+(b.s-a.s)*t;q[2]=dx*uz-dz*ux>0?1:-1;q[3]=a.y+(b.y-a.y)*t}}
    for(let m=0;m<c;m++)Q[m][0]=Math.sqrt(Q[m][0]);// worst road first, so where two meet, the better one keeps its shape. Between two alike, the older one does
    for(let a=0;a<c;a++)for(let b=a+1;b<c;b++)if(ends_(Q[b],Q[a][4])||!ends_(Q[a],Q[b][4])&&better_(Q[a][4],Q[b][4])>0){const t=Q[a];Q[a]=Q[b];Q[b]=t}
    // one that gave way to a worse road starts out lying on that road's slope and levels out over the next few yards, so there's no lip for whoever's turning off either
    for(let a=0;a<c;a++)for(let b=a+1;b<c;b++){const q=Q[a],o=Q[b],r=o[4],e=q[4];if(better_(e,r)>0&&ends_(q,r)){const w=ROADS[r.kind].w;q[3]+=(o[3]-q[3])*(1-smooth(w+.3,w+8,o[0]))*(1-smooth(6,12,e.off===r.id&&q[1]<12?q[1]:e.len-q[1]))}}return c}
  // the road you're closest to being on
  roadHere(x,z){const n=this.roadsAt(x,z);let b=null,d=1e9;for(let i=0;i<n;i++){const q=this.rq[i],e=q[0]-ROADS[q[4].kind].w;if(e<d){d=e;b=q}}return b}
  creekNear(x,z){const n=this.bn,i=(x-this.bx)/16|0,j=(z-this.bz)/16|0,l=i<0||j<0||i>=n||j>=n?null:this.wbin[i+j*n];if(!l)return false;let best=1e9;for(let v=0;v<l.length;v++){const e=l[v],P=this.creeks[e>>16].pts,b=P[e&65535],a=P[(e&65535)-1],ux=b.x-a.x,uz=b.z-a.z;let t=((x-a.x)*ux+(z-a.z)*uz)/(ux*ux+uz*uz||1);t=t<0?0:t>1?1:t;const dx=x-a.x-ux*t,dz=z-a.z-uz*t,w=a.w+(b.w-a.w)*t,g=best+w,dd=dx*dx+dz*dz;if(g>0&&dd<g*g){const d=Math.sqrt(dd);best=d-w;this.cd=d;this.cw=w;this.cy=a.y+(b.y-a.y)*t;this.ce=e;this.ct=t}}this.c2=0;if(l[0]>>16!==l[l.length-1]>>16&&best<0)this.meet(x,z,l);return best<1e9}
  // how freshly cut the banks are at the spot creekNear just found. 1 is straight up and down (gouge, happen.js)
  gouge_(){const C=this.gouged.get(this.ce>>16),i=this.ce&65535;return C?C[i-1]+(C[i]-C[i-1])*this.ct:0}
  /* how far under a lake a creek's water would be at a spot. More than nothing and there isn't a creek there any more, just lake. Only open country has lakes.
     The creek still has its bed on the bottom, so the ground doesn't know the difference */
  under(x,z,y){const W=this.pond;return W?W.a[W.id(x,z)]-y:-1e9}
  // true if no creek comes close enough to this square of ground to change any of it. Most don't have one, and asking at every spot was a sixth of the work
  dryland(x0,z0,x1,z1){if(!this.wbin)return false;const n=this.bn,x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x0,z1-z0)/2+.5,c=v=>clamp(v/16|0,0,n-1);for(let j=c(z0-this.bz);j<=c(z1-this.bz);j++)for(let i=c(x0-this.bx);i<=c(x1-this.bx);i++)for(const e of this.wbin[i+j*n]||[]){const P=this.creeks[e>>16].pts,b=P[e&65535],a=P[(e&65535)-1],ux=b.x-a.x,uz=b.z-a.z,t=clamp(((x-a.x)*ux+(z-a.z)*uz)/(ux*ux+uz*uz||1),0,1);if(Math.hypot(x-a.x-ux*t,z-a.z-uz*t)<r+2.2+2.7*Math.max(a.w,b.w))return false}return true}
  // in the water where two of them meet. It counts as the bigger one, and c2 is how deep the other one's bed goes there
  meet(x,z,l){const at=v=>{const e=l[v],P=this.creeks[e>>16].pts,b=P[e&65535],a=P[(e&65535)-1],ux=b.x-a.x,uz=b.z-a.z;let t=((x-a.x)*ux+(z-a.z)*uz)/(ux*ux+uz*uz||1);t=t<0?0:t>1?1:t;const w=a.w+(b.w-a.w)*t;return[Math.hypot(x-a.x-ux*t,z-a.z-uz*t),w,a.y+(b.y-a.y)*t,e,t]};let big=null,side=null;for(let v=0;v<l.length;v++){const o=at(v);if(o[0]>=o[1])continue;if(!big||(o[3]>>16)===(big[3]>>16)){if(!big||o[0]-o[1]<big[0]-big[1])big=o}else if(!side||o[0]-o[1]<side[0]-side[1])side=o}
    if(!side)return;[this.cd,this.cw,this.cy,this.ce,this.ct]=big;this.c2=side[2]-(.10+.13*side[1])*(1-(side[0]/side[1])**2*.85)}

  /* ---------- one spot of ground, exactly ----------
     b: the big shape there. q: metres between the samples being asked for, so nothing finer than that gets put in.
     Leaves the surface in this.sf and the height of any water in this.wl */
  shape(x,z,b,q){const st=this.steep.at(x,z),fl=this.flat.at(x,z),am=1-.82*fl,slab=this.stony?this.stony.at(x,z):this.brief.slab||0;let y=b+am*(1.0*this.n(x*.041,z*.041)+.42*this.n(x*.103+9,z*.103)),s=GRASS;this.wl=-1e9;this.on=0;if(q<3)y+=(.4+.6*am)*.15*this.n(x*.33,z*.33+4);if(q<.6)y+=.045*this.n(x*1.05,z*1.05+2);
    const wood=this.woods.at(x,z),ro=smooth(.10,.40,this.n(x*.026+60,z*.026)+.95*(st-.44)+.12*this.n(x*.11,z*.11)+.36*slab)*(1-fl);
    if(ro>0&&q<3){const g=1.25+.5*this.n(x*.02,z*.02+30)+.45*slab,w=.6*this.n(x*.075,z*.075)+.35*this.n(x*.19,z*.19+8),f=y/g+w,B=Math.floor(f),u=f-B;y+=ro*(.25+.75*smooth(-.22,.2,this.n(x*.13+3,z*.13)))*((B+smooth(.5,.95,u)*.8+u*.2-w)*g-y)*.75}
    const g=this.n(x*.038,z*.038+20)+.35*this.n(x*.17,z*.17);s=ro>.62?ROCK:ro>.42?GRAVEL:wood>.42?(g>.33?DIRT:DUFF):fl>.5?(g>.42?DIRT:GRASS):g>.28?DIRT:GRASS;this.ro=ro;if(this.wild){y=this.wild(x,z,y,st,fl,wood,s,q,b);s=this.ws}
    // big clean slabs, where a sheet says there are some (bore.js)
    if(this.slabs&&(y=this.slab_(x,z,y,b,q))!=null&&this.sk>.5)s=this.sS.ice?ICE:ROCK;
    // creek: a bed with stones in it, wet edges, banks that run up to the grass
    let creek=false,out=0,gash=1e9;if(!this.arid&&this.creekNear(x,z)){const d=this.cd,w=this.cw,raw=this.gouged?this.gouge_():0,B=lerp(2.2+1.7*w,1.1,raw);if(d<w+B){const dep=.10+.13*w+.05*this.n(x*.3,z*.3),bed=this.cy-dep*(1-Math.min(1,d/w)**2*.85);if(d<w){y=Math.min(y,bed+(q<.6?.05*this.n(x*1.7,z*1.7):0));creek=true;s=GRAVEL}else{const t=smooth(0,B,d-w),k=y+Math.max(0,this.cy+.10+.06*(d-w)-y)*(1-smooth(B*.45,B,d-w));y=bed+dep*.15+(k-bed-dep*.15)*t;if(d<w+.7)s=this.n(x*.2,z*.2)>0?MUD:DIRT;else if(raw>.3)s=DIRT}if(raw>.3)gash=bed+1.9*Math.max(0,d-w);if(this.c2&&y>this.c2)y=this.c2;out=d-w;this.wl=out<1+.77*w?this.cy:out<4.6?this.cy-4e3:this.wl}}
    if(this.pond){const v=this.pond.a[this.pond.id(x,z)];if(v>-1e8&&y<v+1.2){if(v>this.wl)this.wl=v;if(y<v+.3)s=y<v-1.2?MUD:GRAVEL}}
    // level spots: landings, the trailhead, the top
    let lv=0;const pl=this.pbin.get(Math.floor(x/32)*4096+Math.floor(z/32));if(pl)for(let j=0;j<pl.length;j++){const p=pl[j],d=Math.hypot(x-p.x,z-p.z)+1.2*this.n(x*.12+p.r,z*.12),e=d-p.r;if(e>13)continue;const v=p.y+.05*this.n(x*.5,z*.5);if(e<=0){y=v;lv=p.y;s=g>(p.kind==='top'?-.1:.12)?GRAVEL:DIRT;this.on=2}else{const k=this.atlas&&e>6?.5*(e-6)*(e-6):0,a=v+e*.95+k,c=v-e*.7-k;if(y>a){y=a;if(e<5)s=DIRT}else if(y<c){y=c;if(e<5)s=DIRT}if(e>7.5&&k&&(y===a||y===c))s=ROCK}}
    const c=this.roadsAt(x,z);for(let i=0;i<c;i++){const Q=this.rq[i],r=Q[4],K=ROADS[r.kind],d=Q[0],w=K.w;if(d>w+12)continue;
      // a road that runs out onto a landing just stops being one, unless it's on its way down to a creek
      if(this.on===2){if(d<w+.4)s=K.surf;const t=r.dips?smooth(.04,.3,lv-Q[3]):0;if(t>0){const o=this.bench(r,K,Q[1],d,Q[2],Q[3],y,x,z,q,creek);if(o<y){y+=(o-y)*t;if(t>.5&&this.rs>=0)s=this.rs}}continue}y=this.bench(r,K,Q[1],d,Q[2],Q[3],y,x,z,q,creek);if(this.rs>=0)s=this.rs;
      // where the hillside let go and took the road with it
      if(this.scars){const l=r.near[Q[1]/8|0];if(l)for(const h of l)if(h.t==='scar'){const g=Math.abs(Q[1]-h.s+1.5*this.n(x*.19,z*.19))/h.b;if(g>=1)continue;const G=(1-smooth(.60,1,g))*(1-smooth(w+6,w+11.5,d));y-=G*(h.a*(.86+.3*this.n(x*.16+9,z*.16))+.22*this.n(x*.9,z*.9));if(G>.12){s=this.n(x*.4,z*.4)>.12?GRAVEL:DIRT;this.on=0}}}}
    // a creek that's cut itself down went through the side of the road too, right up to the edge of it
    if(y>gash){const n=this.roadsAt(x,z);let e=9;for(let i=0;i<n;i++)e=Math.min(e,this.rq[i][0]-ROADS[this.rq[i][4].kind].w);const t=smooth(.2,1.6,e);if(t>0){y=lerp(y,gash,t);if(t>.5)s=creek?GRAVEL:DIRT}}
    // the last few feet before a bridge come up, or down, to meet the boards
    const D=this.dbin?.get(Math.floor(x/16)*4096+Math.floor(z/16));if(D)for(const d of D){const X=x-d.x,Z=z-d.z,t=X*d.ux+Z*d.uz,e=Math.abs(t)-d.l,v=Math.abs(X*d.uz-Z*d.ux);if(e<-.3||e>3.6||v>d.w+.9)continue;const to=d.y+d.g*(t<0?-d.l:d.l)-.03;y=lerp(y,to,(1-smooth(0,3.6,e))*(1-smooth(d.w-.1,d.w+.9,v)))}
    // a road cut lower than the creek beside it doesn't fill up. The water thins out over a step or two and stops
    if(out>.3&&this.wl>y)this.wl=y+(this.wl-y)*(1-smooth(.3,1+.77*this.cw,out));
    this.sf=s;return y}

  /* a road's cross-section: the surface with whatever is wrong with it, a ditch if it's been looked after, then the cut above and the fill below until they meet the hill */
  bench(r,K,at,d,side,Y,y,x,z,q,creek){const w=K.w,e=d-w-.15,ws=K.wear;this.rs=-1;let v=Y,s=-1,gone=0;
    if(e<1.6){const u=side*d,fine=q<.6,long=this.atlas?this.n(x*.03+7,z*.03+3):this.n(at*.03,r.id*7.7+3.1);if(ws<.3)v+=.05*(1-Math.min(1,d/w)**2);
      if(q<1.5){const k=(Math.abs(u)-.84)/.27,dp=.012+ws*(.045+.17*clamp(long+.32,0,1));v-=dp*Math.exp(-k*k);if(ws>.4)v+=.035*Math.exp(-u*u*3.5);if(fine)v+=(.012+.045*ws)*this.n(x*.85,z*.85)+(.008+.022*ws)*this.n(x*2.3,z*2.3)}
      s=K.surf;if(ws>.4){const mid=Math.abs(Math.abs(u)-.84);s=mid>.36&&(ws>.7||long<.15)&&this.n(x*.6,z*.6)>-.2?GRASS:DIRT}else if(d>w*.9)s=DIRT;
      const l=r.near[at/8|0];if(l)for(let i=0;i<l.length;i++){const h=l[i],t=at-h.s;switch(h.t){
        case'mud':{const g=Math.exp(-((t/h.b)**2)-((d/(w*1.05))**4));v-=h.a*g*(.7+.5*Math.exp(-(((Math.abs(u)-.84)/.4)**2)));if(g>.35)s=MUD;break}
        case'bar':{const o=t+u*h.k;if(Math.abs(o)<3){v+=h.a*Math.exp(-((o/.62)**2))-h.a*.7*Math.exp(-(((o-1.25)/.6)**2));if(Math.abs(o)<1)s=DIRT}break}
        case'berm':if(Math.abs(t)<4){v+=h.a*Math.exp(-((t/h.b)**2))*(1+.25*this.n(x*.8,z*.8))-.35*Math.exp(-(((t+2.2)/.8)**2));if(Math.abs(t)<2.4)s=DIRT}break;
        case'gully':{const o=(t+.35*u+.5*this.n(u*.7,h.s))/h.b;if(Math.abs(o)<2.4){const G=Math.exp(-(o*o)*(Math.abs(o)>.55?1.5:.55));v-=h.a*G*(1+.3*side*Math.min(1,d/w))+.12*G*this.n(x*1.3,z*1.3);if(G>.3)s=G>.75?GRAVEL:DIRT}break}
        case'slide':gone=Math.max(gone,1-smooth(h.b*.7,h.b*1.5,Math.abs(t)+1.2*this.n(x*.35,z*.35)));break;
        case'ledge':{const o=t+u*h.k+.35*this.n(u*.9,h.s);if(o>-h.b&&o<h.b){const f=o/h.b;v+=h.a*((o>0?smooth(0,.28,o):0)-.5-f*.5);if(Math.abs(o)<1.3)s=ROCK}break}
        case'garden':{const g=1-smooth(h.b*.6,h.b,Math.abs(t));if(g>0){v+=g*(h.big||1)*(.16*Math.max(0,this.n(x*1.15,z*1.15))+.10*this.n(x*.6,z*.6));if(g>.5&&this.n(x*.7,z*.7)>-.15)s=ROCK}break}
        // holes on one side and then the other, so the axles go opposite ways
        case'twist':{const g=1-smooth(h.b*1.2,h.b*2,Math.abs(t));if(g>0){v+=g*h.a*Math.sin(t*Math.PI/h.b)*clamp(u/.8,-1,1)*(1-smooth(w*.9,w+1.2,d));if(g>.5)s=DIRT}break}
        case'ford':if(Math.abs(t)<h.w+1.2)s=GRAVEL;break}}}
    let o;if(e<=0){o=v;this.on=Math.max(this.on,1)}else{const f=e<1.6?v:Y,cut=ws<.3?.95:1.15;let up=f+e*cut,dn=f-e*.66;if(ws<.3&&!this.on){const g=e<2.4?.3*Math.sin(Math.PI*Math.min(1,e/2.1))**2:0;up=y>Y?f-g+Math.max(0,e-1.5)*cut:up}/* the hills are steeper out in open country. Whatever's left of a cut or a fill eleven metres from the road gets finished off as a rock face */if(this.atlas&&e>6){const k=.5*(e-6)*(e-6);up+=k;dn-=k;if(e>7.5&&(y>up||y<dn))s=ROCK}o=y>up?up:y<dn?dn:y;if(o!==y&&s<0||e<1.35&&ws<.3)s=DIRT;if(e>=1.6&&o===y)s=-1;if(e>0&&e<1.6&&o===y&&ws>=.3)s=-1}
    // a culvert carries the creek under the road. A bridge leaves the creek alone and carries the road over
    const near=r.near[at/8|0];if(near)for(const h of near)if(h.t==='bridge'){const t=Math.abs(at-h.s)-h.l;if(t<.5){const k=smooth(-1.1,.5,t);o=lerp(Math.min(o,y),o,k);if(k<.5){s=-1;this.on=0}}}
    if(gone>0){const m=y+.35+.25*this.n(x*.5,z*.5);o=lerp(o,m,gone);if(gone>.4)s=this.n(x*.45,z*.45)>-.05?ROCK:GRAVEL}
    if(creek&&s!==-1&&e<=0&&(r.kind==='main'||r.kind==='good'))this.wl=-1e9;this.rs=s;return o}
  woodAt(x,z){return this.woods.at(x,z)*.62-.2}
  /* trees, a 32 m block at a time. They're worked out when something first looks, and they're the same ones every time */
  block(i,j){const K=i*4096+j;let b=this.blocks.get(K);if(b)return b;b=[];this.blocks.set(K,b);if(Math.abs(i*32+16)>1016||Math.abs(j*32+16)>1016)return b;const R=rng(Math.imul(i+5000,83492791)^Math.imul(j+5000,27644437)^this.seedN);
    for(let v=0;v<8;v++)for(let u=0;u<8;u++){const x=i*32+(u+R())*4,z=j*32+(v+R())*4,a=R(),big=R(),tone=R(),turn=R()*6.28,d=this.woods.at(x,z);if(a>d*.82)continue;let no=false;const Q=this.roadHere(x,z);if(Q&&Q[0]<ROADS[Q[4].kind].w+1.1+.8*big)no=true;if(no||this.creekNear(x,z)&&this.cd<this.cw+.9)continue;const l=this.pbin.get(Math.floor(x/32)*4096+Math.floor(z/32));if(l&&l.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+1.8))continue;
      const y=this.height(x,z),age=this.stand.at(x,z);if(this.ro>.55&&tone<.8)continue;const damp=this.flat.at(x,z),high=y/this.brief.relief,h=(5.8+7*big*big+2*tone)*age;
      // cedar and fir in the bottoms, pine where it's dry, thin spires up top, and a few dead ones everywhere
      let t=tone;if(age<.6)t=tone*.8;else if(damp>.4)t=tone*.62;else if(high>.72)t=.3+tone*.7;b.push({x,z,y,r:.07+.024*h,h,kind:'pine',tone:t,turn})}
    return b}
  treesNear(x,z,r){const o=[];for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++)for(let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++)for(const t of this.block(i,j))if(!t.down&&Math.hypot(t.x-x,t.z-z)<r)o.push(t);if(this.posts)for(const t of this.posts)if(Math.hypot(t.x-x,t.z-z)<r)o.push(t);return o}
  // the exact height anywhere, the slow way
  height(x,z,q=.25){return this.shape(x,z,this.land.soft(x,z),q)}

  /* ---------- the ground you're on ----------
     near: 25 cm cells out to 80 m. mid: 1 m out to 240 m. far: 4 m, the whole place, made once. fine: the 12.5 cm copy the tires feel, right around you */
  *open(x=this.start.x,z=this.start.z){this.near=new Win(this,.25,10,320);this.mid=new Win(this,1,9,240);this.far=new Win(this,4,9,256);this.fine=new Feel(this);let k=0;for(const[w,a,b]of[[this.far,0,0],[this.mid,x,z],[this.near,x,z]]){for(const p of w.move(a,b))yield .57+.1*k+.1*p;k++}this.feel(x,z);this.water=-1e9;for(const q of this.spots)q.y=this.height(q.x,q.z);let mx=0;for(const v of this.land.a)if(v>mx)mx=v;this.max=mx+4;this.route=this.roads[0].pts.filter((p,i)=>i%2===0).map(p=>[p.x,p.z]);yield .88}
  /* call every frame with where you are and how long it may take. Work left over waits for the next one */
  follow(x,z,ms=2){if(!this.job){const m=this.next_(x,z);if(m)this.start_(m,x,z)}return this.work_(x,z,ms)}
  // whose turn it is. The sharp ground goes first, but not twice in a row while something else is waiting, or going fast nothing past it would ever get made
  next_(x,z){const near=this.near.due(x,z)?this.near:null;if(near&&this.jobOf!==near)return near;return this.mid.due(x,z)?this.mid:this.open_&&this.far.due(x,z)?this.far:near}
  start_(m,x,z){this.job=m.move(x,z);this.jobOf=m;this.jobX=x;this.jobZ=z;this.jobP=0}
  /* Some of the new ground, and no more of it than there's time for. But the next strip's due sixteen metres on, so this one has to be done in eight, however fast you're going and however slow the phone is:
     every metre you drive buys an eighth of it. That comes to the same little bit in every frame, and not one long one now and then */
  work_(x,z,ms){const t=performance.now();this.feel(x,z);if(!this.job)return false;const t1=performance.now(),far=Math.hypot(x-this.jobX,z-this.jobZ)/8;for(;;){const now=performance.now();if(now-t>=ms&&(this.jobP>=far||now-t1>=Math.min(20,8+6*(far-this.jobP))))return false;this.rush=ms>10;const r=this.job.next();this.rush=true;if(r.done){const m=this.jobOf;this.job=null;this.feel(x,z);return m}if(r.value<0)return false;this.jobP=r.value}}
  // the tires' own copy only gets made from ground that's really there
  /* It reaches 26 metres each way, and a new strip's due every four. That comes in quarters, one a frame, and it's always in by the time you're six metres on. Going somewhere else altogether, it all comes at once.
     A strip only counts once it's whole, so anything that changes the ground out there before that starts it over (again) */
  feel(x,z){const N=this.near,F=this.fine;if(!N.has(x,z)){F.i0=F.i1=F.j0=F.j1=0;F.job=null;return}const off=Math.max(Math.abs(x*8-(F.i0+F.i1)/2),Math.abs(z*8-(F.j0+F.j1)/2))/8;if(F.again||F.i0===F.i1||off>12)F.job=null;F.again=false;
    if(!F.job){if(!N.has(x-29,z-29)||!N.has(x+29,z+29))return;F.job=F.move(x,z)}for(;;){const q=F.job.next();if(q.done){F.job=null;return}if(q.value<0||q.value>=(off-2)/4)return}}
  /* A bridge is over some things and under others, so the answer depends on who's asking. eye is how high up they are: a deck above that isn't their ground, the creek is.
     Left alone it's as high as the sky, and you get whatever's on top */
  below(x,z){for(const d of this.fine.lids){const a=x-d.x,b=z-d.z,t=a*d.ux+b*d.uz;if(Math.abs(t)<d.l+.2&&Math.abs(a*d.uz-b*d.ux)<d.w+.2&&d.y+d.g*t>this.eye)return true}return false}
  ground(x,z){const F=this.fine,u=x*8,v=z*8,i=Math.floor(u),j=Math.floor(v);if(i>=F.i0&&j>=F.j0&&i<F.i1-1&&j<F.j1-1){const a=u-i,b=v-j,f=F.f,r0=(j&511)<<9,r1=(j+1&511)<<9,c0=i&511,c1=i+1&511;let h0=f[c0|r0],h1=f[c1|r0],h2=f[c0|r1],h3=f[c1|r1];if(this.eye<1e8&&F.lids.length&&this.below(x,z)){const o=F.lid;h0-=o[c0|r0];h1-=o[c1|r0];h2-=o[c0|r1];h3-=o[c1|r1]}const p=h1-h0,q=h3-h2,l=h0+p*a,m=h2+q*a;this.gx=(p+(q-p)*b)*8;this.gz=(m-l)*8;return l+(m-l)*b}
    const W=this.near.has(x,z)?this.near:this.mid.has(x,z)?this.mid:this.far;return W.at(x,z,this)}
  surface(x,z){if(this.planks)for(const d of this.planks){const a=x-d.x,b=z-d.z;if(Math.abs(a*d.ux+b*d.uz)<d.l&&Math.abs(a*d.uz-b*d.ux)<d.w)return WOODS}for(const d of this.decks){const a=x-d.x,b=z-d.z;if(a*a+b*b<400&&Math.abs(a*d.ux+b*d.uz)<d.l&&Math.abs(a*d.uz-b*d.ux)<d.w&&!(d.y+d.g*(a*d.ux+b*d.uz)>this.eye))return WOODS}const W=this.near.has(x,z)?this.near:this.mid.has(x,z)?this.mid:this.far;return W.s[W.id(x,z)]}
  // somebody's road or landing, where brush doesn't get a chance
  bare(x,z){const W=this.near;return W.has(x,z)&&W.on[W.id(x,z)]>0}
  level(x,z){const W=this.near.has(x,z)?this.near:this.mid.has(x,z)?this.mid:this.far,v=W.w[W.id(x,z)];if(!(this.rise>.01))return v>-3e3?v:-1e9;if(v<-1e6)return-1e9;if(!this.creekNear(x,z))return v>-3e3?v+this.rise:-1e9;
    // creeks that are up go out over their banks, and get shallow out at the end of it
    const e=this.cd-this.cw,l=this.cy+this.brim(x,z);if(e>=4.6)return-1e9;if(e<1+.77*this.cw)return l;const g=W.h[W.id(x,z)];return g>l?l:g+(l-g)*(1-smooth(1+.77*this.cw,4.6,e))}
  isWater(x,z){return this.ground(x,z)<this.level(x,z)}
  /* which way the creek's going at a spot d metres deep, and how fast. It runs at one speed for how deep it is on the whole, less at the edges and more down the middle, and when it comes up it speeds up
     fall: which way it's headed at each point along it, and how steep that stretch is */
  fall(c){const P=c.pts,n=P.length,F=new Float32Array(n*3);for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,p=P[Math.max(0,i-4)],q=P[Math.min(n-1,i+4)];F[i*3]=(b.x-a.x)/l;F[i*3+1]=(b.z-a.z)/l;F[i*3+2]=clamp((p.y-q.y)/(Math.hypot(q.x-p.x,q.z-p.z)||1),.002,.12)}return F}
  // for the picture. At each point down a creek: how many seconds of water are above it, how fast the middle of it goes, and how smooth it runs
  ways(c){if(c.way)return c.way;const P=c.pts,n=P.length,F=c.fall??=this.fall(c),S=c.way=new Float32Array(n*3);let v0=0;for(let i=0;i<n;i++){const s=F[i*3+2],v=1.25*creekSpeed(.072+.094*P[i].w,s);S[i*3]=i?S[i*3-3]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z)*2/(v+v0):0;S[i*3+1]=v0=v;S[i*3+2]=1-smooth(.03,.10,s)}return S}
  // the same at any spot, and how many metres it is from the middle: [seconds, metres, speed, smooth]
  along(x,z,o){o[0]=o[1]=o[2]=0;o[3]=1;if(!this.creekNear(x,z))return o;const c=this.creeks[this.ce>>16],S=this.ways(c),i=this.ce&65535,t=this.ct,a=c.pts[i-1],b=c.pts[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,k=i*3;o[0]=lerp(S[k-3],S[k],t);o[1]=((z-a.z)*dx-(x-a.x)*dz)/l;o[2]=lerp(S[k-2],S[k+1],t)*(this.pond?1-smooth(0,.5,this.under(x,z,this.cy)):1);o[3]=lerp(S[k-1],S[k+2],t);return o}
  flow(x,z,d,o){o[0]=o[1]=0;if(!this.creekNear(x,z))return o;/* it runs out of push in the first couple of feet of lake */const calm=this.pond?1-smooth(0,.5,this.under(x,z,this.cy)):1;if(!calm)return o;const c=this.creeks[this.ce>>16],F=c.fall??=this.fall(c),i=(this.ce&65535)*3,t=this.ct,w=this.cw,up=this.rise*swell(w),h=.072+.094*w+up,b=this.rise>.01?h+this.brim(x,z)-up:h,/* where a bigger one's backed up into it there's more water and it's no faster, so it slows down */v=creekSpeed(h,F[i-1]+(F[i+2]-F[i-1])*t)*Math.min(1.3,Math.pow(d/b,.67))*h/b*calm;o[0]=v*(F[i-3]+(F[i]-F[i-3])*t);o[1]=v*(F[i-2]+(F[i+1]-F[i-2])*t);return o}
  // what's been done to the ground. Made the first time anything asks
  get ruts(){return this.ruts_??=new Ruts(this)}
  // somebody pushed a spot down. Under a deck, the deck stays where it is
  dent(i,j,d){const F=this.fine;if(!F)return;if(i<F.i0||j<F.j0||i>=F.i1||j>=F.j1){if(F.job)F.again=true;return}const k=(i&511)|((j&511)<<9);if(F.lid[k]>0)F.lid[k]+=d;else F.f[k]-=d}
  // a tree that's down is a log, whatever it's lying on
  logged(x,z){for(const l of this.logs){const a=x-l.x,b=z-l.z;if(a*a+b*b<(l.l+l.r)**2&&Math.abs(a*l.ax+b*l.az)<l.l&&Math.abs(a*l.az-b*l.ax)<l.r)return true}return false}

  /* loose rock, the same ones every time. Most of it is where you'd expect: under ledges, in creeks, in slides, along the roughest trails */
  stones(x0,z0,x1,z1,small){const q=5,out=[];for(let j=Math.floor((z0-3)/q);j<=Math.floor((z1+3)/q);j++)for(let i=Math.floor((x0-3)/q);i<=Math.floor((x1+3)/q);i++){const R=rng(Math.imul(i+9000,73856093)^Math.imul(j+9000,19349663)^this.seedN);for(let k=0;k<3;k++){const x=(i+R())*q,z=(j+R())*q,u=R(),v=R(),r=.2+1.45*u*u*u*u+.25*u;if(x<x0-r*1.4||z<z0-r*1.4||x>x1+r*1.4||z>z1+r*1.4||!small&&r<.7)continue;const b=this.land.soft(x,z),y=this.shape(x,z,b,.5),ro=this.ro;let p=.012+.42*ro,big=1;const c=this.creekNear(x,z);if(c&&this.cd<this.cw+1.5){p=.30;big=.5}const Q=this.roadHere(x,z);if(Q){const K=ROADS[Q[4].kind],e=Q[0]-K.w;if(e<.5+r){let ok=0;const l=Q[4].near[Q[1]/8|0];if(l)for(const h of l){const t=Math.abs(Q[1]-h.s);if(h.t==='garden'&&t<h.b)ok=.62;if(h.t==='slide'&&t<h.b)ok=.7;if(h.t==='scar'&&t<h.b)ok=.5;if(h.t==='gully'&&!h.dug&&t<h.b*1.5)/* once you've been in there with a shovel, the rocks are out of it */ok=.25}if(!ok)continue;p=ok;big=Q[4].kind==='jeep'?.55:.62}else if(e<4)p*=.4}if(this.on>1||v>p)continue;const rr=r*big;out.push({x,z,y,r:rr,h:rr*(.55+R()*.5),R})}}return out}
}
/* A square of ground cells that rides along with you. The arrays wrap around, so moving means filling in the strip you're coming up on and nothing else */
class Win{constructor(C,q,bits,r){this.C=C;this.q=q;const n=this.n=1<<bits;this.bits=bits;this.m=n-1;this.r=r;this.h=new Float32Array(n*n);this.w=new Float32Array(n*n).fill(-1e9);this.s=new Uint8Array(n*n);this.col=new Uint8Array(n*n*4);this.nrm=new Uint8Array(n*n*4);this.on=new Uint8Array(n*n);this.i0=this.i1=this.j0=this.j1=0;this.step=q<1?32:16;this.fresh=[]}
  id(x,z){return(Math.round(x/this.q)&this.m)|((Math.round(z/this.q)&this.m)<<this.bits)}
  has(x,z){const a=x/this.q,b=z/this.q;return a>=this.i0&&b>=this.j0&&a<this.i1-1&&b<this.j1-1}
  at(x,z,o){const u=clamp(x/this.q,this.i0,this.i1-1.001),v=clamp(z/this.q,this.j0,this.j1-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=this.h,m=this.m,B=this.bits,r0=(j&m)<<B,r1=(j+1&m)<<B,h0=h[(i&m)|r0],h2=h[(i&m)|r1],p=h[(i+1&m)|r0]-h0,q=h[(i+1&m)|r1]-h2,l=h0+p*a,k=h2+q*a;o.gx=(p+(q-p)*b)/this.q;o.gz=(k-l)/this.q;return l+(k-l)*b}
  box(x,z){const s=this.step,L=SPAN/2/this.q,c=v=>clamp(Math.round(v/this.q/s)*s,-L+this.r,L-this.r),i=c(x),j=c(z);return[i-this.r,j-this.r,i+this.r,j+this.r]}
  due(x,z){const b=this.box(x,z);return b[0]!==this.i0||b[1]!==this.j0}
  *move(x,z){const[a,b,c,d]=this.box(x,z),I0=this.i0,J0=this.j0,I1=this.i1,J1=this.j1,L=[];if(a>=I1||c<=I0||b>=J1||d<=J0||I1===I0)L.push([a,b,c,d]);else{if(a<I0)L.push([a,b,I0,d]);if(c>I1)L.push([I1,b,c,d]);const x0=Math.max(a,I0),x1=Math.min(c,I1);if(b<J0)L.push([x0,b,x1,J0]);if(d>J1)L.push([x0,J1,x1,d])}
    // what's about to be written over stops counting first
    this.i0=Math.max(a,I0);this.j0=Math.max(b,J0);this.i1=Math.min(c,I1);this.j1=Math.min(d,J1);if(this.i1<=this.i0||this.j1<=this.j0)this.i0=this.i1=this.j0=this.j1=0;let n=0,tot=0;for(const r of L)tot+=(r[2]-r[0])*(r[3]-r[1]);for(const r of L){for(const p of this.fill(...r)){yield p<0?p:(n+p*(r[2]-r[0])*(r[3]-r[1]))/tot}n+=(r[2]-r[0])*(r[3]-r[1]);this.fresh.push(r)}this.i0=a;this.j0=b;this.i1=c;this.j1=d}
  *fill(i0,j0,i1,j1){ // a long strip goes in pieces, so a frame never waits on the whole thing
    const P=64,L=[];for(let j=j0;j<j1;j+=P)for(let i=i0;i<i1;i+=P)L.push(this.lend(i,j,Math.min(i1,i+P),Math.min(j1,j+P)));for(let j=j0,n=0;j<j1;j+=P)for(let i=i0;i<i1;i+=P){const at=k=>((j-j0)*(i1-i0)+(i-i0+k*Math.min(P,i1-i))*Math.min(P,j1-j))/((j1-j0)*(i1-i0));for(const k of this.patch(i,j,Math.min(i1,i+P),Math.min(j1,j+P),L[n++]))yield k<0?k:at(k);yield at(1);this.after?.(i,j,Math.min(i1,i+P),Math.min(j1,j+P));yield at(1)}}
  /* It stops for breath every row. One of these is thousands of spots of ground, longer than a frame gets, and it used to go all at once: a hitch every eight metres you drove.
     So two of them can be halfway done at the same time (a washout being fixed while you drive), and each one needs its own scratch paper */
  *patch(i0,j0,i1,j1,slip){const C=this.who(i0,j0,i1,j1),q=this.q,G=q<.5?7:4,w=i1-i0+2*G,h=j1-j0+2*G,T=Win.spare.pop()||{h:new Float32Array(78*78),s:new Uint8Array(78*78),w:new Float32Array(78*78),t:new Uint8Array(78*78),r:new Uint8Array(78*78)},H=T.h,S=T.s,W=T.w,X=i0-G,Z=j0-G;
    /* the crew's working on it. That takes them a few hundredths of a second, and there's nothing for this side to do till then. If somebody can't wait, or they've gone quiet, it gets done here */
    if(slip){const t=performance.now();while(!slip.ready&&!this.C.rush&&performance.now()-t<1200)yield-1}
    const o=slip?.ready&&slip.o;if(o)for(const k in o)T[k].set(o[k]);else for(const p of C.dig(X,Z,w,h,q,T))yield p*.62;
    const keep=()=>{const n=this.bits,m=this.m;for(let j=G;j<h-G;j++)for(let i=G;i<w-G;i++){const k=i+j*w,o=(X+i&m)|((Z+j&m)<<n);this.h[o]=H[k];this.s[o]=S[k];this.w[o]=W[k];this.on[o]=T.r[k]}};
    keep();yield .65;if(C.tint)yield*C.tint(this,T,X,Z,w,h,G);yield .97;C.dirtwork?.(this,T,X,Z,w,h,G);Win.spare.push(T)}

  // whose ground this is
  who(){return this.C}
  // whether the crew can do it for us: they have to know the place, and nothing can have happened there since
  lend(i0,j0,i1,j1){const C=this.C,H=C.hands;if(!H?.w||C.rush||!C.open_&&!C.help?.ready||C.help?.err)return null;const q=this.q,G=q<.5?7:4,t=this.who(i0,j0,i1,j1);if(C.open_&&t===C)return null;for(const[x,z,r]of C.touched)if(x+r>(i0-G)*q&&x-r<(i1+G)*q&&z+r>(j0-G)*q&&z-r<(j1+G)*q)return null;return H.dig({K:C.open_?t.key:'all',X:i0-G,Z:j0-G,w:i1-i0+2*G,h:j1-j0+2*G,q})}
}
Win.spare=[];
/* where each corner of a 25 cm cell really sits. Nudged off the grid, so the land is loose triangles and not a sheet of graph paper */
const nudge=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;nudge.x=((h&1023)/1023-.5)*.62;nudge.z=((h>>>10&1023)/1023-.5)*.62};
/* The copy physics uses: the same triangles you see, sampled every 12.5 cm, plus the things you can drive on that aren't ground: bridge decks and logs.
   lid is how far a deck sits above the creek under it, so whatever's down there can still feel the creek */
class Feel{constructor(C){this.C=C;this.f=new Float32Array(512*512);this.lid=new Float32Array(512*512);this.lids=[];this.i0=this.i1=this.j0=this.j1=0}
  *move(x,z){const s=16,R=208,c=v=>Math.round(v*4/s)*s,ci=c(x),cj=c(z),a=ci*2-R,b=cj*2-R,e=ci*2+R,d=cj*2+R;if(a===this.i0&&b===this.j0&&this.i1)return;const I0=this.i0,J0=this.j0,I1=this.i1,J1=this.j1,L=[];if(a>=I1||e<=I0||b>=J1||d<=J0||I1===I0){this.C.slack=null;this.fill(a,b,e,d)}else{const go=(u,v,p,q)=>{for(let k=0;k<4;k++)if(p-u>q-v)L.push([u+(p-u)*k/4,v,u+(p-u)*(k+1)/4,q]);else L.push([u,v+(q-v)*k/4,p,v+(q-v)*(k+1)/4])};if(a<I0)go(a,b,I0,d);if(e>I1)go(I1,b,e,d);const x0=Math.max(a,I0),x1=Math.min(e,I1);if(b<J0)go(x0,b,x1,J0);if(d>J1)go(x0,J1,x1,d);
      for(let n=0;n<L.length;n++){const N=this.C.near;while(!N.has(a/8-1,b/8-1)||!N.has(e/8+1,d/8+1))yield-1;this.fill(...L[n]);if(n<L.length-1)yield(n+1)/L.length}}this.i0=a;this.j0=b;this.i1=e;this.j1=d;this.lids=this.C.decks.filter(q=>{const r=q.l+q.w+1;return q.x+r>a/8&&q.x-r<e/8&&q.z+r>b/8&&q.z-r<d/8})}
  fill(i0,j0,i1,j1){const f=this.f,lid=this.lid,W=this.C.near,h=W.h,m=W.m,n=W.bits,put=(x,z,v)=>{f[(x&511)|((z&511)<<9)]=v},tri=(ax,az,ah,bx,bz,bh,cx,cz,ch)=>{const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)return;const x0=Math.max(i0,Math.ceil(Math.min(ax,bx,cx)-1e-4)),x1=Math.min(i1-1,Math.floor(Math.max(ax,bx,cx)+1e-4)),z0=Math.max(j0,Math.ceil(Math.min(az,bz,cz)-1e-4)),z1=Math.min(j1-1,Math.floor(Math.max(az,bz,cz)+1e-4)),e=-1e-3;for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(u>=e&&v>=e&&w>=e)put(x,z,u*ah+v*bh+w*ch)}};
    const g=(i,j)=>h[(i&m)|((j&m)<<n)],P=[0,0,0,0,0,0,0,0,0,0,0,0];for(let j=(j0>>1)-1;j<=(j1>>1);j++)for(let i=(i0>>1)-1;i<=(i1>>1);i++){for(let c=0;c<4;c++){const a=i+(c===1||c===2),b=j+(c>1);nudge(a,b);P[c*3]=2*(a+nudge.x);P[c*3+1]=2*(b+nudge.z);P[c*3+2]=g(a,b)}const[ax,az,ah,bx,bz,bh,cx,cz,ch,dx,dz,dh]=P;if(i+j&1){tri(ax,az,ah,bx,bz,bh,cx,cz,ch);tri(ax,az,ah,cx,cz,ch,dx,dz,dh)}else{tri(ax,az,ah,bx,bz,bh,dx,dz,dh);tri(bx,bz,bh,cx,cz,ch,dx,dz,dh)}}
    // whatever you've done to it since
    this.C.ruts.lay(i0,j0,i1,j1,(i,j,v)=>{f[(i&511)|((j&511)<<9)]-=v});
    const X0=i0/8,Z0=j0/8,X1=i1/8,Z1=j1/8,over=(x,z,r,fn,up)=>{if(x+r<X0||x-r>X1||z+r<Z0||z-r>Z1)return;for(let j=Math.max(j0,Math.floor((z-r)*8));j<Math.min(j1,Math.ceil((z+r)*8));j++)for(let i=Math.max(i0,Math.floor((x-r)*8));i<Math.min(i1,Math.ceil((x+r)*8));i++){const k=(i&511)|((j&511)<<9),v=fn(i/8-x,j/8-z);if(v>f[k]){if(up)lid[k]+=v-f[k];f[k]=v}}};
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)lid[(i&511)|((j&511)<<9)]=0;
    for(const d of this.C.decks)over(d.x,d.z,Math.hypot(d.l,d.w)+.1,(a,b)=>{const t=a*d.ux+b*d.uz;return Math.abs(t)<d.l&&Math.abs(a*d.uz-b*d.ux)<d.w?d.y+d.g*t:-1e9},1);
    for(const l of this.C.logs){this.C.rest(l);over(l.x,l.z,l.l+l.r,(a,b)=>{const t=a*l.ax+b*l.az,u=a*l.az-b*l.ax;if(Math.abs(t)>l.l||Math.abs(u)>=l.r)return -1e9;return this.C.lie(l,t)+Math.sqrt(l.r*l.r-u*u)})}}
}
/* A tree across a road lies on the road. The bank it came down is steeper than the road is, so going by its two ends would leave the middle hanging a yard in the air,
   and everything under it counts as solid. This finds the road under it, tips it to match, and cuts off whatever would be sticking out over nothing */
Country.prototype.rest=function(l){if(l.y)return l;const g=t=>this.height(l.x+l.ax*t,l.z+l.az*t),r=this.roads[l.road];let c=0,w=1.7;
  if(r){let d=1e9;for(let t=-3;t<=3;t+=.25){const n=this.roadsAt(l.x+l.ax*t,l.z+l.az*t);for(let i=0;i<n;i++)if(this.rq[i][4]===r&&this.rq[i][0]<d){d=this.rq[i][0];c=t}}const a=this.nearest(l.x+l.ax*c,l.z+l.az*c,q=>q===r),p=this.on_(r,r.pts[a.i].s);w=ROADS[r.kind].w*.95/Math.max(.5,Math.abs(l.ax*p.uz-l.az*p.ux))}
  const a=c-w,b=c+w,ya=g(a),k=(g(b)-ya)/(b-a);let up=0;for(let t=a;t<=b;t+=.3)up=Math.max(up,g(t)-ya-k*(t-a));const line=t=>ya+k*(t-a)+Math.min(up,.14),end=(from,to,s)=>{let e=to;for(let t=from+s*.3;s*t<s*to;t+=s*.3){const o=line(t)-g(t);if(o>.45||o<-l.r*2.6){e=t;break}}return e},lo=end(a,-Math.max(l.l,w-c+.3),-1),hi=end(b,Math.max(l.l,w+c+.3),1),m=(lo+hi)/2;
  l.y=[line(lo),line(m),line(hi)];l.x+=l.ax*m;l.z+=l.az*m;l.l=(hi-lo)/2;return l};
// how high the middle of it is, t along from the center
Country.prototype.lie=(l,t)=>{const g=(l.y[2]-l.y[0])/(2*l.l),m=(l.y[0]+l.y[2])/2,up=Math.max(0,l.y[1]-m);return m+up+g*t+l.r*.72};
const road_=(G,k)=>G.road[k];
for(const k of['n','fbm','ridge'])Country.prototype[k]=World.prototype[k];
/* The exact ground for one square, with the rocks on it: how high (h), what it's made of (s), water (w), how light the rock is (t), and whether it's road (r). Most of what new ground costs is right here, so out driving the crew does it (survey.js).
   The work's in functions of its own, because a browser never speeds up a loop that's right inside something that can stop halfway */
Country.prototype.dig=function*(X,Z,w,h,q,T){
    const land=this.land,H=T.h,S=T.s,W=T.w,arid=this.dryland(X*q,Z*q,(X+w)*q,(Z+h)*q),row=j=>{this.arid=arid;for(let i=0;i<w;i++){const k=i+j*w,x=(X+i)*q,z=(Z+j)*q;H[k]=this.shape(x,z,land.soft(x,z),q);S[k]=this.sf;W[k]=this.wl;T.t[k]=128;T.r[k]=this.on}this.arid=false},rocks=()=>{for(const t of this.stones(X*q,Z*q,(X+w)*q,(Z+h)*q,q<.5)){const R=t.R,r=t.r,K=5+Math.floor(R()*3),a0=R()*6.28,str=.72+R()*.5,side=[],tops=[];for(let k=0;k<K;k++){const a=a0+(k+(R()-.5)*.5)/K*6.283,st=1.5+R()*2.4;side.push([Math.cos(a),Math.sin(a)*str,r*(.74+R()*.3),st])}for(let k=0;k<3;k++)tops.push([(R()-.5)*.6,(R()-.5)*.6,t.h*(.82+R()*.22)]);const base=t.y-r*.1,tone=60+Math.floor(R()*150),e=r*1.35;
      for(let j=Math.max(0,Math.floor((t.z-e)/q)-Z);j<=Math.min(h-1,Math.ceil((t.z+e)/q)-Z);j++)for(let i=Math.max(0,Math.floor((t.x-e)/q)-X);i<=Math.min(w-1,Math.ceil((t.x+e)/q)-X);i++){const dx=(X+i)*q-t.x,dz=(Z+j)*q-t.z;let v=1e9;for(const p of tops)v=Math.min(v,p[2]+p[0]*dx+p[1]*dz);for(const p of side)v=Math.min(v,(p[2]-dx*p[0]-dz*p[1])*p[3]);const k=i+j*w;if(v>0&&base+v>H[k]){H[k]=base+v;S[k]=ROCK;T.t[k]=tone}}}};
    for(let j=0;j<h;j++){row(j);yield(j+1)/h}if(q<=1)rocks()};
Country.prototype.build_=function*(){yield*this.raise();yield*this.water_();yield*this.plan();yield*this.wear();yield*this.cover()};
Country.prototype.make=function*(){yield*this.build_();yield*this.open()};
if(typeof module!=='undefined')module.exports={Country};
