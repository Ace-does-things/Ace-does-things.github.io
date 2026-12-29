/* The 4Runner. Corin asked for a 2018 SR5, silver, set up the way they described it, so this one's a real truck and not a kind of truck.
   Every other body is cut to fit from boxes and flat panels. This one's a skin: its shape came off photographs, a corner at a time, and it's written down here in inches from the ground up, the way it sits from the factory.
   z is how far ahead of the front axle (so the back one's at -109.8), y is up off the ground, x is out from the middle. fit() stretches all of it to the rig it's going on.
   This loads before everything else does, so nothing in here runs until somebody asks for a body called runner (STYLES in rigs.js does that) */
"use strict";
const Runner=(()=>{
const WB=109.8,HUB=15.8;                                               // wheelbase, and how high the middle of a stock wheel is

/* ---------- a surface with a flat pattern ----------
   grids: rows of corners, each [u, v, x, y, z]. u and v are where it is on the pattern, the rest is where it is on the truck. Panels get cut out of the pattern like cloth, and come out bent to the shape.
   Inside one triangle of the grid everything stays dead flat, so the only creases you see are the ones that are written down. face: roughly which way is out */
class Form{
  constructor(grids,face){const V=this.V=[],T_=this.T=[],met=new Map();for(const grid of grids){const id=grid.map(r=>r.map(p=>{const k=p[0].toFixed(3)+','+p[1].toFixed(3);if(!met.has(k))met.set(k,V.push({u:p[0],v:p[1],p:p.slice(2),n:[0,0,0]})-1);return met.get(k)}));
    for(let i=0;i<grid.length-1;i++)for(let j=0;j<grid[i].length-1;j++){const a=id[i][j],b=id[i][j+1],c=id[i+1][j+1],d=id[i+1][j],far=(p,q)=>Math.hypot(...[0,1,2].map(k=>V[p].p[k]-V[q].p[k]));T_.push(...far(a,c)<=far(b,d)?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]])}}
    this.T=T_.map(t=>{let q=t.map(i=>V[i]);const area=(q[1].u-q[0].u)*(q[2].v-q[0].v)-(q[2].u-q[0].u)*(q[1].v-q[0].v);if(Math.abs(area)<1e-7)return null;if(area<0)q=[q[0],q[2],q[1]];const e=(a,b)=>[0,1,2].map(k=>b.p[k]-a.p[k]),x=e(q[0],q[1]),y=e(q[0],q[2]);let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];if(n[0]*face[0]+n[1]*face[1]+n[2]*face[2]<0)n=n.map(k=>-k);for(const w of q)for(let k=0;k<3;k++)w.n[k]+=n[k];
      return{q,box:[Math.min(...q.map(w=>w.u)),Math.min(...q.map(w=>w.v)),Math.max(...q.map(w=>w.u)),Math.max(...q.map(w=>w.v))]}}).filter(Boolean);
    for(const w of V){const l=Math.hypot(...w.n)||1;w.n=w.n.map(k=>k/l)}}
  // how much of each corner of a triangle there is at a spot
  mix(t,u,v){const[a,b,c]=t.q,d=(b.v-c.v)*(a.u-c.u)+(c.u-b.u)*(a.v-c.v),p=((b.v-c.v)*(u-c.u)+(c.u-b.u)*(v-c.v))/d,q=((c.v-a.v)*(u-c.u)+(a.u-c.u)*(v-c.v))/d;return[p,q,1-p-q]}
  // which triangle a spot's in, or the closest one if it's off the edge
  find(u,v){let best=null,far=-1e9;for(const t of this.T){const b=t.box;if(u<b[0]-9||u>b[2]+9||v<b[1]-9||v>b[3]+9)continue;const m=Math.min(...this.mix(t,u,v));if(m>far){far=m;best=t;if(m>=0)break}}return best}
  // that spot on the truck. d: how far off the surface
  lay(t,u,v,d=0){const w=this.mix(t,u,v),o=[0,0,0],n=[0,0,0];for(let i=0;i<3;i++)for(let k=0;k<3;k++){o[k]+=w[i]*t.q[i].p[k];n[k]+=w[i]*t.q[i].n[k]}if(d){const l=Math.hypot(...n)||1;for(let k=0;k<3;k++)o[k]+=n[k]/l*d}return o}
  at(u,v,d=0){return this.lay(this.find(u,v),u,v,d)}
  // a panel: the outline, holes in it, and how far off the surface it stands. Comes back as loose triangles, in inches
  cut(loop,holes=[],d=0){const all=[loop,...holes].flat(),F=T.ShapeUtils.triangulateShape(loop.map(p=>new T.Vector2(...p)),holes.map(h=>h.map(p=>new T.Vector2(...p)))),out=[];
    for(const f of F){const t=f.map(i=>all[i]),x0=Math.min(t[0][0],t[1][0],t[2][0]),x1=Math.max(t[0][0],t[1][0],t[2][0]),y0=Math.min(t[0][1],t[1][1],t[2][1]),y1=Math.max(t[0][1],t[1][1],t[2][1]);
      for(const q of this.T){if(q.box[0]>x1||q.box[2]<x0||q.box[1]>y1||q.box[3]<y0)continue;let P=t;for(let i=0;i<3&&P.length;i++){const a=q.q[i],b=q.q[(i+1)%3],side=p=>(b.u-a.u)*(p[1]-a.v)-(b.v-a.v)*(p[0]-a.u),N=[];for(let j=0;j<P.length;j++){const p=P[j],r=P[(j+1)%P.length],s=side(p),e=side(r),S=Math.abs(s)<1e-7?0:s,E=Math.abs(e)<1e-7?0:e;if(S>=0)N.push(p);if(S*E<0){const k=S/(S-E);N.push([p[0]+(r[0]-p[0])*k,p[1]+(r[1]-p[1])*k])}}P=N}
        if(P.length<3)continue;let A=0;for(let j=1;j<P.length-1;j++)A+=Math.abs((P[j][0]-P[0][0])*(P[j+1][1]-P[0][1])-(P[j+1][0]-P[0][0])*(P[j][1]-P[0][1]));if(A<2e-5)continue;const W=P.map(p=>this.lay(q,p[0],p[1],d));for(let j=1;j<W.length-1;j++)out.push(...W[0],...W[j],...W[j+1])}}
    return out}
  // where a line from a to b crosses the creases, as shares of the way along
  marks(a,b){const l=[0,1],du=b[0]-a[0],dv=b[1]-a[1];for(const t of this.T){if(t.box[0]>Math.max(a[0],b[0])||t.box[2]<Math.min(a[0],b[0])||t.box[1]>Math.max(a[1],b[1])||t.box[3]<Math.min(a[1],b[1]))continue;for(let i=0;i<3;i++){const p=t.q[i],q=t.q[(i+1)%3],eu=q.u-p.u,ev=q.v-p.v,D=du*ev-dv*eu;if(Math.abs(D)<1e-9)continue;const k=((p.u-a[0])*ev-(p.v-a[1])*eu)/D,s=((p.u-a[0])*dv-(p.v-a[1])*du)/D;if(k>.001&&k<.999&&s>-.001&&s<1.001)l.push(k)}}return l.sort((x,y)=>x-y).filter((k,i)=>!i||k-l[i-1]>.0015)}
  // a strip between two lines with the same number of corners. da, db: how far off the surface each one is
  band(A,B,da,db,shut=true,G=this){const o=[],n=A.length;for(let i=0;i<(shut?n:n-1);i++){const a=A[i],b=A[(i+1)%n],c=B[i],d=B[(i+1)%n],m=[...new Set([...this.marks(a,b),...G.marks(c,d)])].sort((x,y)=>x-y).filter((k,j,l)=>!j||k-l[j-1]>.0015),on=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];let P=null;for(const k of m){const q=[this.at(...on(a,b,k),da),G.at(...on(c,d,k),db)];if(P)o.push(...P[0],...q[0],...q[1],...P[0],...q[1],...P[1]);P=q}}return o}
  // the same line, laid on the truck, with a corner everywhere it crosses a crease
  line(A,d=0,shut=false){const o=[],n=A.length;for(let i=0;i<(shut?n:n-1);i++){const a=A[i],b=A[(i+1)%n];for(const k of this.marks(a,b))if(k<1)o.push(this.at(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,d))}if(!shut)o.push(this.at(...A[n-1],d));return o}
}
// an outline pulled in by d all the way around, or let out if d is less than nothing
const inset=(L,d)=>{const n=L.length;let A=0;for(let i=0;i<n;i++){const a=L[i],b=L[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const s=A>0?1:-1;return L.map((p,i)=>{const a=L[(i-1+n)%n],b=L[(i+1)%n],e=(q,r)=>{const l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return[-(r[1]-q[1])/l*s,(r[0]-q[0])/l*s]},m=e(a,p),k=e(p,b),x=m[0]+k[0],y=m[1]+k[1],g=2/Math.max(.55,x*x+y*y);return[p[0]+x*g*d/1,p[1]+y*g*d/1]})};
// straight between the numbers in a list of [at, how much]
const along=(l,t)=>{const up=l[0][0]<l.at(-1)[0],L=up?l:[...l].reverse();if(t<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(t<=L[i][0])return lerp(L[i-1][1],L[i][1],(t-L[i-1][0])/(L[i][0]-L[i-1][0]));return L.at(-1)[1]};
const both=l=>{const o=l.slice();for(let i=0;i<l.length;i+=9)o.push(-l[i],l[i+1],l[i+2],-l[i+6],l[i+7],l[i+8],-l[i+3],l[i+4],l[i+5]);return o};
// a ring of corners between two outlines around the same middle, matched up by which way they are from it
const rays=(L,c,A)=>A.map(a=>{const x=Math.cos(a),y=Math.sin(a);let best=null,r=0;for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1],ex=q[0]-p[0],ey=q[1]-p[1],D=x*ey-y*ex;if(Math.abs(D)<1e-9)continue;const k=((p[0]-c[0])*ey-(p[1]-c[1])*ex)/D,s=((p[0]-c[0])*y-(p[1]-c[1])*x)/D;if(k>0&&s>=-1e-6&&s<=1+1e-6&&(!best||k<r)){r=k;best=[c[0]+x*k,c[1]+y*k]}}return best||L[Math.hypot(L[0][0]-c[0],L[0][1]-c[1])<1e-6?0:Math.abs(Math.atan2(L[0][1]-c[1],L[0][0]-c[0])-a)<Math.abs(Math.atan2(L.at(-1)[1]-c[1],L.at(-1)[0]-c[0])-a)?0:L.length-1]});
// a sheet over rows of corners. Each square's cut across its shorter way, so it follows the shape
const skin=R=>{const o=[],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);for(let i=0;i<R.length-1;i++)for(let j=0;j<R[i].length-1;j++){const a=R[i][j],b=R[i][j+1],c=R[i+1][j+1],d=R[i+1][j];if(far(a,c)<=far(b,d))o.push(...a,...b,...c,...a,...c,...d);else o.push(...a,...b,...d,...b,...c,...d)}return o};
// the part of a line where f comes out above nothing, cut off clean at the ends
const part=(L,f)=>{const o=[];L.forEach((p,i)=>{const q=L[i-1];if(q){const a=f(q),b=f(p);if(a*b<0)o.push(q.map((v,k)=>v+(p[k]-v)*a/(a-b)))}if(f(p)>=0)o.push(p)});return o};

/* ---------- the side of it ----------
   ROW: the creases down the side, as [how high it is at the middle post, how much it climbs for each inch back, how far out]. BEND: how much narrower it gets toward each end */
const ROW=[[17.4,0,35.55],[21.6,0,35.75],[24.5,.018,35.10],[33,.022,35.55],[40.3,.030,35.85],[44.6,.034,35.35],[47.3,.035,34.40],[48.9,.035,33.30]],
  BEND=[[27,-4.6],[24,-2.7],[20,-1.25],[15,-.62],[9,-.35],[0,-.18],[-24,-.05],[-50,0],[-95,0],[-112,-.05],[-124,-.30],[-130,-.65],[-134.5,-1.15],[-138,-2.05],[-141,-3.6],[-144.6,-7.8]],
  ZL=[27,24,20,15,9,2,-5,-13,-22.4,-50,-76,-95,-104.5,-112,-118,-124,-130,-134.5,-138,-141,-144.6];
const rowY=(i,z)=>ROW[i][0]+ROW[i][1]*(-66-z),
  // the back fender swells a little over the wheel
  hip=(i,z)=>[0,0,0,.15,.42,.50,.25,0][i]*Math.max(0,1-Math.abs(z+113)/21),
  sideX=(i,z)=>(i===7?ROW[7][2]-LEAN*(rowY(7,z)-48.9):ROW[i][2])+along(BEND,z)+hip(i,z);
// Up at the roof the side leans in, then rolls over. TOP is how high that edge is, and it runs down the windshield post too. The skin above the belt is a grid of its own, since that's where all the bends are
const LEAN=.4023,lean=y=>33.3-LEAN*(y-48.9),TOP=[[-9,48.6],[-20.2,50],[-22.4,52.3],[-24.5,54.9],[-28.4,59.4],[-32.4,63],[-36,65.2],[-39.6,66.25],[-44.4,67.05],[-52,67.55],[-60,67.75],[-145,67.75]],topY=z=>along(TOP,z),
  ZU=[-20.2,-22.4,-24.5,-28.4,-32.4,-36,-39.6,-44.4,-52,-60,-76,-95,-104.5,-112,-118,-124,-130,-134.5,-138,-141,-144.6];
// the front fender rolls over at the top and meets the hood. EDGE: [z, x, y] of the line where they meet. CREST: halfway there
const EDGE=[[23.4,30.0,42.9],[20.7,30.7,44.0],[19.1,30.7,44.8],[17,30.7,45.4],[13,30.7,45.95],[7.5,30.65,46.6],[-1,30.5,47.55],[-8.2,30.3,48.4],[-14.2,30.2,49.2],[-20.2,30.3,49.6],[-22.4,30.4,49.7]],
  CREST=[[23.4,30.9,42.7],[20.7,31.9,43.75],[17,32.45,44.85],[10,32.55,45.45],[0,32.65,46.3],[-9,32.8,47.15],[-14.2,33.0,47.65],[-18,33.3,47.9],[-20.2,33.55,47.85],[-22.4,33.95,47.4]],
  xy=(L,z)=>[along(L.map(p=>[p[0],p[1]]),z),along(L.map(p=>[p[0],p[2]]),z)],
  shoulder=z=>rowY(6,z)-along([[24,1.2],[20.7,.8],[17,.25],[10,.05],[0,0]],z),topV=z=>shoulder(z)+4;
/* ---------- the back of it ----------
   Around the corner from the tailgate to the side, seen from above: [u, x, z]. u is how far along you've gone, starting from the middle */
const CORNER=[[0,0,-148.9],[10,10,-148.5],[19,19,-147.3],[27.3,27.3,-144.7],[30.4,30.2,-143.3],[33.7,32.7,-141.1],[37,34.1,-138.1],[40.8,34.75,-134.4],[45.3,35.1,-130],[49.2,35.3,-126.1]],
  // how far in from that it is at each height
  TUCK=[[24,.9],[27.5,.75],[30,.35],[33,.1],[36,0],[40.3,0],[42.5,.12],[44.6,.6],[47.3,1.6],[49.1,2.75]],
  // the back glass, and the frame it's in: [height, z in the middle, x at the edge of the glass, x and z where the body starts]
  HATCH=[[49.1,-146.1,23.1,29.9,-140.4],[54.8,-143.6,22.6,29.1,-138.7],[60,-140.9,22,27.7,-135.5],[64.3,-138.6,21.4,26.3,-131.9]],
  // the outside of the bumper, the same way as CORNER
  BUMPER=[[0,0,-152.5],[14,14,-151.9],[24,24,-150.6],[29.5,29,-148.4],[34.4,32.7,-145],[39.5,35.1,-140.4],[44.6,36.2,-135.4],[50.2,36.7,-129.8]],
  // that curve, moved in square to itself by d
  inward=(L,d)=>L.map(([u,x,z],i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],m=i?b[1]-a[1]:1,n=i?b[2]-a[2]:0,l=Math.hypot(m,n)||1;return[u,x-n/l*d,z+m/l*d]});
const forms={
  corner:()=>new Form([TUCK.map(([y,d])=>inward(CORNER,d).map(([u,x,z])=>[u,y,x,y,z]))],[.4,0,-1]),
  hatch:()=>new Form([HATCH.map(([y,z,g,x,b])=>[0,.42,.82,1].map(t=>[t*g,y,t*g,y,z+.0058*(t*g)**2]).concat([[g+3.4,y,lerp(g,x,.55),y,lerp(z+.0058*g*g,b,.42)],[33,y,x,y,b]]))],[.2,0,-1]),
  side:()=>new Form([ZL.map(z=>ROW.map((_,i)=>[z,rowY(i,z),sideX(i,z),rowY(i,z),z])),ZU.map(z=>{const t=topY(z),b=along(BEND,z)*.9;return[[z,rowY(7,z),sideX(7,z),rowY(7,z),z],...[[1.45,0],[.55,.9],[0,2.1]].map(([d,r])=>[z,t-d,lean(t-d)-r+b,t-d,z])]})],[1,0,0]),
  fender:()=>new Form([[23.4,22,20.7,19,17,14.5,10,5,0,-5,-9,-14.2,-18,-20.2,-22.4].map(z=>{const s=shoulder(z),c=xy(CREST,z),e=xy(EDGE,z);return[...ROW.slice(0,6).map((_,i)=>[z,rowY(i,z),sideX(i,z),rowY(i,z),z]),[z,s,sideX(6,z),s,z],[z,s+2,c[0],c[1],z],[z,s+4,e[0],e[1],z]]})],[1,.3,0])
};
const F_={},form=k=>F_[k]??=forms[k]();

/* ---------- where everything is on the side ----------
   [z, y]. Each wheel flare is a list of pairs: a spot on its outside edge, and the one across from it on the edge of the opening. Where a flare crosses a seam it's cut there too, so it's a few lists */
const FLARE={front:[[[-22.2,17.4],[-19,16]],[[-21.2,20.4],[-18.2,20]],[[-20.1,23.8],[-16.9,23.9]],[[-18.3,29],[-14.6,28.7]],[[-15.9,32.6],[-12.6,32]],[[-12.8,35.9],[-10.2,33.8]],[[-9.4,37.2],[-7.3,34.45]],[[-3.1,37.5],[-1.6,34.75]],[[5,37.3],[4,34.5]],[[10.6,36.2],[8.2,34]],[[13.4,34.8],[9.5,33.7]],[[14.85,33.3],[10.3,33.3]]],
    frontLow:[[[14.95,33.1],[10.5,33.1]],[[15.5,32.2],[11.6,32.2]],[[16.9,29.3],[13.9,29.2]],[[18.2,26.5],[15.3,26]],[[19.4,23.8],[16.6,22.9]],[[20.5,21.1],[17.7,19.6]],[[21.8,16.7],[18.7,16.4]]],
    door:[[[-87,17.4],[-90.2,16.8]],[[-87.9,20.9],[-91,20.1]],[[-90.1,26],[-92.8,25.6]],[[-92.8,31.6],[-94.6,30.3]],[[-96,36.2],[-97.2,34.3]],[[-99.2,38.1],[-99.8,35.45]],[[-104.75,39.2],[-104.75,36]]],
    rear:[[[-104.95,39.2],[-104.95,36]],[[-109.5,39.3],[-109.6,36.1]],[[-114.1,39.3],[-113.6,36.1]],[[-119.7,38.9],[-117.6,35.9]],[[-123.2,37.6],[-120,35.1]],[[-126.05,34.15],[-121.2,34.15]]],
    rearLow:[[[-126.2,33.95],[-121.4,33.95]],[[-128.3,30.4],[-123.6,30.7]],[[-130.1,24.8],[-125.5,25.8]],[[-130.7,21.1],[-126.9,21.2]],[[-130.9,17.6],[-127.4,17]]]};
const SEAM={front:[[-22.3,47.35],[-21.5,41.7],[-21.25,35.9],[-21.65,28.3],[-22.55,22.5],[-23.8,18.6]],mid:[[-66.35,48.9],[-65.85,46.2],[-65.65,41],[-65.85,32.2],[-66.25,24.8],[-67,18.6]],back:[[-102.6,50.1],[-104,47.2],[-104.6,43],[-104.9,39.2]]};
const FRAME=[[-102.5,50.1],[-94.9,64.6],[-92.3,66.25],[-81.1,66.2],[-67.6,66],[-45.9,65.7],[-40,64.5],[-35.3,61.9],[-28.1,54.4],[-22.7,47.35]],   // the top edge of the door openings, back to front
  PANE={front:[[-64.5,64.3],[-62.7,49.35],[-32.9,48.35],[-31.6,56.2],[-36.4,62.2],[-41.1,63.9]],rear:[[-92.6,50.4],[-93.4,63.6],[-92,64.9],[-70.3,64.9],[-69.5,49.65]],vent:[[-100.3,50.7],[-94.7,62.4],[-94,50.5]],
    quarter:[[-127.7,65.7],[-105.6,65.8],[-104.5,65.2],[-109.2,58.9],[-114.2,53],[-116.9,51.2],[-130.5,51.2],[-133.6,52.4],[-135.5,54.2],[-135,56.2],[-129.7,64]]};
// on the back corner, as [u, y]. LAMP is the tail lamp, GATE the tailgate, WRAP the piece of bumper that comes up around the side
const LAMP=[[27.5,38.75],[27.5,47.1],[28.2,48.35],[29.6,49.0],[39.6,48.95],[41.4,47.9],[42.2,44.8],[40.9,43.2],[36.6,39.9],[35,38.75]],WRAP=[[27.5,38.5],[34.7,38.5],[35.3,36],[36.1,34.95],[37.2,34.45],[49.1,33.85]];
const oval=(z,y,w,h,n=12)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU,c=Math.cos(a),s=Math.sin(a);return[z+w*Math.sign(c)*Math.abs(c)**.62,y+h*Math.sign(s)*Math.abs(s)**.7]});

/* ---------- putting it on a rig ---------- */
function make(v){const{K,m,W,yr,zf,zl,tall,o,P}=v,TX=W/37.9,TY=tall/50.7,kN=(v.zN-zf)/36.3,kT=(zl-v.zT)/44.1,mid=Math.max(.3,zf-zl-47.8*IN)/62,
  X=x=>x*TX,Y=y=>yr+(y-17.3)*TY,Z=z=>z>=0?zf+z*kN:z>=-24?zf+z*IN:z>=-86?zf-24*IN+(z+24)*mid:z>=-WB?zl+(z+WB)*IN:zl+(z+WB)*kT,at=([x,y,z])=>[X(x),Y(y),Z(z)],
  // inches on the truck, for something whose size is known in metres
  up=y=>17.3+(y-yr)/TY,hub=up(v.yA),wide=v.R/IN+2.1,
  // a bigger tire, or one that sits higher up, gets a bigger hole
  big=clamp(Math.max(wide/19.2,(hub+wide-HUB)/20.4),1,1.34),grow=(p,c)=>[c+(p[0]-c)*big,HUB+(p[1]-HUB)*big],fl=Object.fromEntries(Object.entries(FLARE).map(([k,l])=>[k,l.map(q=>q.map(p=>grow(p,k.startsWith('f')?0:-WB)))])),
  rim=(...k)=>k.flatMap(q=>fl[q].map(p=>p[0])),hole=(...k)=>k.flatMap(q=>fl[q].map(p=>p[1]));
  // a list of corners in inches to a piece of the truck. What goes on both sides goes on as one piece, so left and right come out the same
  const geo=l=>{const p=new Float32Array(l.length);for(let i=0;i<l.length;i+=3){p[i]=X(l[i]);p[i+1]=Y(l[i+1]);p[i+2]=Z(l[i+2])}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.thin=1;return g},
    // every piece of paint gets the same shade of it. Anything else can vary a little, the way the rest of the rigs do
    tone=K.n,flat=[],add=(M,l,one,even)=>{const n=K.n,p=M===m.paint,g=geo(one?l:both(l));if(p)K.n=tone;K.add(M,g);if(p)K.n=Math.max(n,tone)+1;if(even)flat.push(g)},
    // something made from a shape in art.js, where it goes in inches. s: 1 left, -1 right, 0 both
    put_=(M,g,x,y,z,rx=0,ry=0,rz=0,s=0)=>{for(const k of s?[s]:[1,-1])K.add(M,k<0&&!s?g.clone():g,k*X(x),Y(y),Z(z),rx,k*ry,k*rz)},
    // a panel: a gap around it, a rolled edge, and some depth, over something black so you can't see through the gaps
    panel=(F,L,{holes=[],gap=.13,lip=.2,deep=.7,d=0,M=m.paint,one,back=1}={})=>{const a=inset(L,gap),b=inset(L,gap+lip);add(M,F.cut(b,holes,d),one,1);add(M,[...F.band(b,a,d,d-lip*.55),...F.band(a,a,d-lip*.55,d-deep)],one);if(back)add(m.black,F.band(inset(L,.9),inset(L,-.2),d-.62,d-.62),one)};
  // The nooks darken whatever has a lot going on near it, a corner at a time. That's right for a hinge and wrong for the middle of a door, where it looks like a smudge. So the big painted panels all share the average
  K.nooks=function(...a){const was=flat.map(g=>g.attributes.color.array.slice());Kit.prototype.nooks.apply(this,a);let s=0,n=0;const k=[0,0,0];flat.forEach((g,i)=>{const c=g.attributes.color.array,w=was[i],p=g.attributes.position.array;for(let j=0;j<c.length;j+=9){const ux=p[j+3]-p[j],uy=p[j+4]-p[j+1],uz=p[j+5]-p[j+2],vx=p[j+6]-p[j],vy=p[j+7]-p[j+1],vz=p[j+8]-p[j+2],A=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);n+=A;for(let q=0;q<3;q++)k[q]+=A*(c[j+q]/w[j+q]+c[j+3+q]/w[j+3+q]+c[j+6+q]/w[j+6+q])/3}});flat.forEach((g,i)=>{const c=g.attributes.color.array,w=was[i];for(let j=0;j<c.length;j++)c[j]=w[j]*k[j%3]/n});return this};
  const S=form('side'),D=form('fender'),sill=18.7,belt=z=>rowY(7,z)-.05,tidy=L=>L.filter((p,i)=>{const q=L[(i+L.length-1)%L.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.25});

  /* ---- doors. Where a tire needs the room, the flare wins ---- */
  {const at=(L,y)=>along(L.map(p=>[p[1],p[0]]),y),fr=rim('front').slice(0,5),ys=[47.2,41.7,35.9,28.3,22.5,sill],front=ys.map(y=>[Math.min(at(SEAM.front,y),at(fr,y)-(big>1?.2:-9)),y]),
    rr=rim('door'),low=part(rr,p=>p[1]-sill),end=low.at(-1)[1],handle=(z,y)=>oval(z,y,5.2,1.8);
    const doors=[[tidy([[-22.35,belt(-22.35)],...front,[-66.98,sill],...SEAM.mid.slice(1,5).reverse(),[-66.35,belt(-66.35)]]),[-59,42.75]],
      [tidy([[-66.35,belt(-66.35)],...SEAM.mid.slice(1,5),[-66.98,sill],[low[0][0]-.1,sill],...low.slice(1),...SEAM.back.slice(0,3).reverse().filter(p=>p[1]>end+1&&p[1]<50),[-102.6,belt(-102.6)]]),[-95.6,44]]];
    for(const[L,[z,y]]of doors){const h=handle(z,y),i=inset(h,.55);panel(S,L,{holes:[h]});add(m.paint,[...S.band(h,i,0,-1),...S.cut(i,[],-1)]);
      // the pull, standing off a little cup you can get your fingers behind
      const H=(u,w,d)=>[[u,y-w],[u,y+w]].map(p=>S.at(...p,d)),bar_=[[z+4.75,.35,-.4],[z+4.4,.62,.55],[z+2.4,.72,.95],[z-2.4,.72,.95],[z-4.4,.62,.55],[z-4.75,.35,-.4]].map(q=>H(...q)),in_=[[z+4.75,.35,-.5],[z+4.2,.6,.1],[z+2.4,.7,.5],[z-2.4,.7,.5],[z-4.2,.6,.1],[z-4.75,.35,-.5]].map(q=>H(...q));add(m.paint,[...skin(bar_),...skin(bar_.map((r,i)=>[r[1],in_[i][1]])),...skin(bar_.map((r,i)=>[r[0],in_[i][0]]))])}}
  /* ---- the back quarter, and the skin that runs up around the doors and over to the windshield ---- */
  {const q=part(rim('rear'),p=>-104.9-p[0]),L=tidy([...SEAM.back.slice(0,3).reverse().filter(p=>p[1]>q[0][1]+.6),...FRAME,...TOP.slice(1,-1),[-129,67.75],[-131.9,64.3],[-135.5,60],[-138.7,54.8],[-140.4,50],[-139.6,49.1],[-135.4,48.9],[-133.7,47.9],[-133,44.8],[-134.3,43.2],[-138.3,40.1],[-140.4,39.2],[-140.2,38.2],[-139.5,35.4],[-138.1,34.6],[Math.min(-126.3,q.at(-1)[0]),34],...q.slice().reverse()]);
    panel(S,L,{holes:[PANE.quarter],gap:.10})}
  /* ---- front fenders ---- */
  {const q=[...rim('front'),...rim('frontLow')].filter(p=>p[1]>19.4),i=q.findIndex(p=>p[0]>0&&p[1]<33.35),e=i<0?q:q.slice(0,i),f=Math.min(q[0][0]-.3,-22.6);
    panel(D,tidy([[-22.25,47.1],...SEAM.front.slice(1,5),[f,19.4],...e,...(big>1.12?[]:[[14.9,33.3],[19.3,33.3],[20.7,33.75],[21.8,34.9],[22.3,36.8]]),[20.4,38.2],[19,39.6],[17.8,41.3],[17,shoulder(17)+.05],[18.8,shoulder(18.8)+1.9],[20.7,topV(20.7)],[17,topV(17)],[10,topV(10)],[-20.2,topV(-20.2)]]))}
  /* ---- flares: a step out from the skin, a flat face, and back in to the liner ---- */
  for(const k in fl){const R=[[0,-.1],[.03,.75],[.13,1.25],[.42,1.75],[.90,2.0],[1,1.75]].map(([t,d])=>fl[k].map(([a,b])=>S.at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,d)));R.push(fl[k].map(([,b])=>S.at(b[0],b[1],-1.4)));add(m.paint,skin(R))}
  // rocker panels, painted to match
  {const z1=Math.min(rim('front')[0][0]-.15,-22.4),z0=Math.max(rim('door')[0][0]+.15,-86.9),R=[[35.2,18.55],[36.15,18.05],[36.55,16.6],[36.1,14.7],[34.7,13.9],[31.2,13.9]];add(m.paint,skin([z1,-45,-66,z0].map(z=>R.map(([x,y])=>[x,y,z]))));for(const z of[z1,z0])add(m.black,skin([R.slice(0,3).map(([x,y])=>[x,y,z]),[R[5],R[4],R[3]].map(([x,y])=>[x,y,z])]))
    add(m.black,skin([[z1,z0].map(z=>[34.6,19.6,z]),[z1,z0].map(z=>[34.6,17.6,z])]))}
  /* ---- window frames, black, with the posts between the doors ---- */
  {const b=[[-22.75,belt(-22.75)-.2],[-66.35,belt(-66.35)-.2],[-102.4,belt(-102.4)-.2]],W_=inset([...FRAME,...b],.05);add(m.trim,[...S.cut(W_,[PANE.front,PANE.rear,PANE.vent],-.34),...S.band(PANE.front,PANE.front,-.34,-.75),...S.band(PANE.rear,PANE.rear,-.34,-.75),...S.band(PANE.vent,PANE.vent,-.34,-.75)]);
    add(m.black,S.band(PANE.quarter,inset(PANE.quarter,.75),-.2,-.42));
    // the rubber along the bottom of the glass, and the line between the two doors
    const l=(d,u)=>b.map(([z,y])=>[z,y+u]);for(const[z1,z0]of[[-24.4,-65.95],[-66.75,-102]]){const r=[[.05,.05],[.12,.42],[.92,.42],[1.05,-.2]].map(([u,d])=>[z1,z0].map(z=>S.at(z,belt(z)-.25+u,d)));add(m.trim,skin(r))}
    add(m.black,S.band([[-67.62,65.8],[-66.45,49.4]],[[-67.42,65.8],[-66.25,49.4]],-.3,-.3,false))}

  /* ---- glass ---- */
  const dark=l=>(v.paneK??=new Kit(P.belly-.15,P.belly+.75)).add(m.tint,geo(both(l)));
  add(m.glass,S.cut(PANE.front,[],-.62));dark(S.cut(PANE.rear,[],-.62));dark(S.cut(PANE.vent,[],-.62));dark(S.cut(inset(PANE.quarter,.05),[],-.4));
  /* ---- windshield: the glass, the black border baked into it, and the posts either side ---- */
  const base=[[0,48.35,-13.5],[12,48.55,-14.1],[21,49.05,-15.8],[27,49.6,-17.6],[30.3,49.95,-19.2]],top=[[0,66.25,-32.9],[10,66.15,-33.4],[17,65.95,-34.3],[21,65.8,-34.9],[24,65.6,-35.6]],
    G=t=>base.map((a,i)=>a.map((q,k)=>lerp(q,top[i][k],t)+(k?[0,.55,.62][k]*4*t*(1-t):0))),off=(r,d)=>r.map(([x,y,z])=>[x,y-d*.75,z-d*.72]),lip=(r,y,z)=>r.map(([a,b,c])=>[a,b-y,c-z]);
  {const rows=[0,.25,.5,.75,1].map(G);add(m.glass,skin(rows));v.shield={q:[rows[0][4],rows[0][4].map((q,i)=>i?q:-q),rows[4][4].map((q,i)=>i?q:-q),rows[4][4]].map(at),at:Z(-26)};
    add(m.black,skin([off(G(-.012),.25),off(G(.045),.25)]));add(m.black,skin([off(G(.955),.25),off(G(1.012),.25)]));const T5=[0,.25,.5,.75,1];add(m.black,skin(T5.map(t=>{const g=G(t),a=g[4],b=g[3];return off([a,a.map((q,i)=>lerp(q,b[i],.16))],.25)})));
    // from the edge of the glass out to the skin of the post
    const post=[[-20.3,50.1],[-24.5,54.9],[-28.4,59.4],[-32.4,63],[-36.4,65.35]].map(([z,y])=>S.at(z,y-.02,-.1)),edge=[0,.31,.59,.82,1].map(t=>off([G(t)[4]],.1)[0]);add(m.black,skin(post.map((p,i)=>[p,edge[i]])));
    /* ---- roof. A flat middle, a roll at each side, and a black strip in the gutter ---- */
    const xs=[[0,.45],[8,.45],[15,.35],[20.4,.12],[23.45,0]],zs=[-40,-44.4,-52,-63,-80,-104,-128.9],row0=top.map(([x,y,z],i)=>[Math.min(x,23.45),y+.16,z-.42]);
    add(m.paint,skin([lip(row0,.5,-.15),row0,...zs.map((z,i)=>xs.map(([x,c])=>[x,topY(z)+c-(z<-115?(z+115)**2*.0012:0),z-(i<3?3*(x/24)**2*[1,.7,.3][i]:0)]))]),0,1);
    const g=[-38.6,-44.4,-52,-60,-128.9];add(m.trim,skin([23.35,23.6].map((x,i)=>g.map(z=>[x,topY(z)-.13,z]))))}
  /* ---- hood. Each line runs from the front edge to the glass: [z, x, y] ---- */
  {const LINES=[[[30.9,0,43.1],[29.9,0,44.0],[27.4,0,45.0],[23.6,0,46.1],[19,0,46.95],[12,0,47.75],[3,0,48.35],[-4.5,0,48.7],[-10.5,0,48.95]],
      [[30.8,9,43.0],[29.8,9,43.9],[27.3,9.3,44.95],[23.5,9.7,46.05],[18.9,10.2,46.9],[11.9,10.8,47.7],[2.9,11.5,48.3],[-4.6,12,48.66],[-10.8,12.4,48.93]],
      [[30.3,15.5,42.65],[29.4,15.7,43.5],[27,16.2,44.5],[23.2,16.9,45.65],[18.6,17.9,46.55],[11.7,19,47.4],[2.6,20.4,48.1],[-5,21.4,48.55],[-11.8,22.2,48.9]],
      [[29.2,18.7,42.05],[28.5,18.9,42.55],[26.3,19.5,43.4],[22.6,20.3,44.45],[18.1,21.4,45.35],[11.3,22.7,46.3],[2.2,24.1,47.3],[-5.6,25.2,48.1],[-13,26,48.85]],
      [[25.6,24.7,42.95],[25,24.8,43.35],[23.3,25.2,43.95],[20.4,25.6,44.7],[16.2,26.2,45.5],[9.8,26.9,46.4],[1.2,27.7,47.4],[-6.4,28.2,48.25],[-14.2,28.6,49.1]],
      [[20.85,30.5,43.95],[20.4,30.5,44.2],[19.1,30.55,44.75],[17,30.55,45.38],[13,30.55,45.93],[7.5,30.5,46.58],[-1,30.35,47.53],[-8.2,30.15,48.38],[-15.4,30.05,49.3]]].map(l=>l.map(([z,x,y])=>[x,y,z])),R=LINES[0].map((_,i)=>LINES.map(l=>l[i]));
    add(m.paint,skin([lip(R[0],1,.5),...R]),0,1);add(m.black,skin([R.at(-1),lip(R.at(-1),.9,.1)]));add(m.black,skin([LINES[5].map(([x,y,z])=>[x+.35,y-.7,z]),LINES[5].map(([x,y,z])=>[x-.5,y-.7,z])]));
    // the tray the wipers sit in
    add(m.black,skin([lip(R.at(-1),.75,-.6),lip(R.at(-1),1,1.2).map(([x,y,z],i)=>[x,y+.1,z-i*.1]),base.length&&[0,12,20,25.5,28,30.2].map((x,i)=>[x,[47.9,48.1,48.5,49,49.35,49.6][i],[-13.7,-14.3,-15.7,-17.2,-18.1,-19.2][i]])]))}

  /* ---- tailgate ---- */
  const B=form('corner'),H=form('hatch');
  {const G=[[27.15,48.9],[27.15,27.6],[0,27.6],[-27.15,27.6],[-27.15,48.9],[0,48.9]],half=[[0,48.95],[27.15,48.95],[27.15,27.5],[0,27.5]],P1=[[0,42.0],[12.6,42.0],[14.4,35.2],[0,35.2]],P2=[[0,41.2],[11.8,41.2],[13.4,36],[0,36]];
    // half of it at a time. The plate sits in a hollow
    const edge=[[0,48.8],[26.8,48.8],[27,48.6],[27,27.9],[26.8,27.65],[0,27.65]],cut=(L,h,d)=>B.cut(L,h,d);
    add(m.paint,[...cut([[0,48.8],[26.8,48.8],[27,48.6],[27,27.9],[26.8,27.65],[0,27.65],[0,35.2],[14.4,35.2],[12.6,42],[0,42]],[],0)],0,1);
    add(m.paint,[...B.band(P1,P2,0,-1.1,false),...cut(P2,[],-1.1)]);
    add(m.paint,B.band(edge.slice(1,5),edge.slice(1,5),0,-.8,false));add(m.black,B.band([[27.1,49.2],[27.1,27.4]],[[28,49.2],[28,27.4]],-.6,-.6,false));
    // the bar over the plate, with its name on it, and the badge
    const bar_=[[13.4,42.35],[12.3,45.3]].map(([u,y])=>[u,y]);add(m.steel,[...B.band([[0,42.35],[13.4,42.35]],[[0,42.7],[13,42.7]],-.1,1.0,false),...B.band([[0,42.7],[13,42.7]],[[0,45.0],[12.1,45.0]],1.0,.95,false),...B.band([[0,45],[12.1,45]],[[0,45.4],[12.2,45.4]],.95,-.1,false),...B.band([[13.4,42.35],[12.2,45.4]],[[13,42.7],[12.1,45]],-.1,1,false)]);
    add(m.white,skin([[0,35.95+.15],[0,40.9]].map(([,y])=>[0,6].map(x=>[x,y,-148.75+.0058*x*x+(y>38?.15:0)]))))}
  /* ---- the glass, the black either side of it, and the gutter it rolls down into ---- */
  {const xg=y=>along(HATCH.map(h=>[h[0],h[2]]),y),L=[[0,49.6],[xg(49.6),49.6],[xg(54.8),54.8],[xg(60),60],[xg(64),64],[0,64]];dark(H.cut(L,[],-.12));
    const e=L.slice(1,5),w=e.map(([u,y])=>[u+2.9,y]);add(m.trim,[...H.band(e,w,.12,.12,false),...H.band(e,e,.12,-.4,false)]);add(m.trim,H.band([[0,49.15],[xg(49.2),49.15]],[[0,49.7],[xg(49.7),49.7]],.2,.05,false));add(m.black,H.band([[0,63.9],[xg(64)+2.9,63.9]],[[0,64.3],[xg(64.3)+2.9,64.3]],-.1,-.1,false));
    const o=[...w,[31.6,64.3],[31.6,60],[31.6,54.8],[31.7,49.5],[29,49.5]].map(p=>p);add(m.paint,H.cut([[xg(49.3)+2.9,49.3],...w,[xg(64.3)+2.95,64.3],[31.9,64.3],[31.9,49.3]],[],0),0,1);add(m.paint,H.band([[31.9,64.3],[31.9,49.3]],[[31.9,64.3],[31.9,49.3]],0,-.8,false));add(m.black,H.band([[31.7,64.3],[31.7,49.3]],[[33.3,64.3],[33.3,49.3]],-.6,-.75,false))}
  /* ---- spoiler ---- */
  {const xs=[0,9,18,24.2,27.4],R=[[-129.15,67.9,0],[-133,68.0,0],[-136.4,67.7,0],[-138.1,66.7,0],[-138.2,65.9,0],[-137,65.5,0],[-134.4,64.4,0]].map(([z,y])=>xs.map(x=>{const k=(x/27.4)**2,e=x>27?1:0;return[x-(e&&y<67.6?.0:0),y-.35*k-(x>20?(x-20)*.16*(z>-131?.6:1):0),z+(z<-130?2.6*k:0)]}));add(m.paint,skin(R),0,1);
    // the ends of it come down to meet the gate
    const e=R.map(r=>r[4]);add(m.paint,skin([e.slice(0,4),[e[6],e[6],e[5],e[4]]]));add(m.red,skin([[-138.32,66.55],[-138.36,66.0]].map(([z,y])=>[0,4.2].map(x=>[x,y,z+.003*x*x]))))}
  /* ---- tail lamps: a black dish, a clear strip across the top, smoked in the middle, red along the outside, and one clear cover ---- */
  {const L=inset(LAMP,.12),I=inset(LAMP,.6);add(m.black,[...B.cut(L,[],-1.5),...B.band(L,L,0,-1.5),...B.band(L,I,0,-.12)]);
    const clip=(P,f)=>{const o=[];P.forEach((p,i)=>{const q=P[(i+1)%P.length],a=f(p),b=f(q);if(a>=0)o.push(p);if(a*b<0)o.push(p.map((v,k)=>v+(q[k]-v)*a/(a-b)))});return o},top=clip(clip(I,p=>p[1]-44.7),p=>48.2-p[1]),low=clip(I,p=>44.35-p[1]),inn=clip(clip(low,p=>38.2-.0-p[0]+(p[1]-41.2)*.75),p=>p[1]-40.9),red=low;
    add(m.lamp,B.cut(top,[],-.55));add(m.tail,B.cut(red,[],-.7));add(m.tint_??=weather(std('#4b5054',.3),{hold:.5,fade:.3}),[...B.cut(inn,[],-.42),...B.band(inn,inn,-.42,-.75)]);add(m.amber,B.cut([[33.5,45.3],[36.6,45.3],[37,46.4],[36.4,47.5],[33.7,47.5],[33.2,46.4]],[],-.45));add(m.glass,B.cut(I,[],-.05));
    // little ribs you can see through the cover
    for(let i=0;i<4;i++){const y=41.6+i*.66;add(m.steel,B.band([[28.6,y],[33.8+i*.45,y]],[[28.6,y+.2],[33.9+i*.45,y+.2]],-.36,-.36,false))}}
  /* ---- bumper. The top of it wraps up around the corner to the lamp, then there's a step, then the part that sticks out ---- */
  {const f=rim('rearLow').filter(p=>p[1]>27),up=f.map(([z,y])=>[49.1+(-126.2-z)*1.0*-1,y]),end=y=>49.1+(along(f.map(p=>[p[1],p[0]]),y)+126.2),L=tidy([[27.5,38.5],...WRAP.slice(1,-1),[end(33.9),33.9],[end(30.4),30.4],[end(27),27],[27.5,27]]);panel(B,L,{gap:.09,lip:.15});
    const row=(d,y,k=0)=>inward(BUMPER,d).map(([u,x,z])=>[x,y-(u<22?0:k*Math.min(1,(u-22)/9)),z]),base=inward(CORNER,.6),ub=BUMPER.map(p=>p[0]*49.2/50.2),in_=ub.map(u=>[along(base.map(q=>[q[0],q[1]]),u),27.05,along(base.map(q=>[q[0],q[2]]),u)]);
    const R=[in_,row(1.15,26.9,-.12),row(.35,26.5,-.1),row(0,25.6),row(-.1,23.2),row(.35,21.2),row(1.2,19.6),row(3.4,18.7)];
    // it stops where the flare starts
    const cap=r=>r.map(p=>p);add(m.paint,skin(R.map(cap)),0,1);add(m.trim,skin([row(3.4,18.75),row(9,19.6)]));
    // the pad you stand on
    const pad=[[0,0],[13.5,0],[25,0],[26.3,0]],P0=[0,9,18,25.6],z=(x,t)=>lerp(along(base.map(q=>[q[1],q[2]]),x)-.35,along(inward(BUMPER,1.05).map(q=>[q[1],q[2]]),x),t);add(m.black,skin([0,.02,.98,1].map((t,i)=>P0.map(x=>[x,27.02+(i%3?.22:0),z(x,t)]))));for(const t of[.25,.5,.75])add(m.trim,skin([t-.05,t+.05].map(k=>P0.map(x=>[x*.96,27.3,z(x*.96,k)]))))}
}

return{Form,form,inset,along,both,rays,ROW,rowY,sideX,make,
  // called the first time anything asks for this body. By then everything else has loaded
  join(){if(!RigView.prototype.runner)RigView.prototype.runner=function(){make(this)};return'runner'}}})();
