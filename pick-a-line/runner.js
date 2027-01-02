/* JT's 4Runner. It's a silver 2018 SR5 that belongs to somebody, so this one's a real truck and not a kind of truck.
   Every other body is cut to fit from boxes and flat panels. This one's a skin: its shape came off photographs of that truck and Toyota's own pictures of the same year, a corner at a time, and it's written down here in inches from the ground up, the way it sits from the factory.
   z is how far ahead of the front axle (so the back one's at -109.8), y is up off the ground, x is out from the middle. fit() stretches all of it to the rig it's going on.
   This loads before everything else does, so nothing in here runs until somebody asks for a body called runner (STYLES in rigs.js does that) */
"use strict";
const Runner=(()=>{
const WB=109.8,HUB=15.8;                                               // wheelbase, and how high the middle of a stock wheel is

/* ---------- a surface with a flat pattern ----------
   grids: rows of corners, each [u, v, x, y, z]. u and v are where it is on the pattern, the rest is where it is on the truck. Panels get cut out of the pattern like cloth, and come out bent to the shape.
   Inside one triangle of the grid everything stays dead flat, so the only creases you see are the ones that are written down. face: roughly which way is out */
// twice how much room an outline takes up. Less than nothing if it runs the other way around
const area2=P=>{let A=0;for(let i=0,n=P.length;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}return A};
class Form{
  constructor(grids,face){const V=this.V=[],T_=this.T=[],met=new Map();for(const grid of grids){const id=grid.map(r=>r.map(p=>{const k=p[0].toFixed(3)+','+p[1].toFixed(3);if(!met.has(k))met.set(k,V.push({u:p[0],v:p[1],p:p.slice(2),n:[0,0,0]})-1);return met.get(k)}));
    for(let i=0;i<grid.length-1;i++)for(let j=0;j<grid[i].length-1;j++){const a=id[i][j],b=id[i][j+1],c=id[i+1][j+1],d=id[i+1][j],far=(p,q)=>Math.hypot(...[0,1,2].map(k=>V[p].p[k]-V[q].p[k]));T_.push(...far(a,c)<=far(b,d)?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]])}}
    this.T=T_.map(t=>{let q=t.map(i=>V[i]);const area=(q[1].u-q[0].u)*(q[2].v-q[0].v)-(q[2].u-q[0].u)*(q[1].v-q[0].v);if(Math.abs(area)<1e-7)return null;if(area<0)q=[q[0],q[2],q[1]];const e=(a,b)=>[0,1,2].map(k=>b.p[k]-a.p[k]),x=e(q[0],q[1]),y=e(q[0],q[2]);let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];if(n[0]*face[0]+n[1]*face[1]+n[2]*face[2]<0)n=n.map(k=>-k);for(const w of q)for(let k=0;k<3;k++)w.n[k]+=n[k];
      // h: how tall it is over each side, so how far off a spot is can be told from how much of a corner it has
      const side=(a,b)=>Math.hypot(b.u-a.u,b.v-a.v)||1,A2=Math.abs(area);return{q,h:[A2/side(q[1],q[2]),A2/side(q[2],q[0]),A2/side(q[0],q[1])],box:[Math.min(...q.map(w=>w.u)),Math.min(...q.map(w=>w.v)),Math.max(...q.map(w=>w.u)),Math.max(...q.map(w=>w.v))]}}).filter(Boolean);
    for(const w of V){const l=Math.hypot(...w.n)||1;w.n=w.n.map(k=>k/l);w.r=new Set()}
    // Triangles side by side with no bend between them count as one flat (r). Nothing gets cut along a line you couldn't see
    const E=new Map(),key=(a,b)=>V.indexOf(a)<V.indexOf(b)?V.indexOf(a)*1e4+V.indexOf(b):V.indexOf(b)*1e4+V.indexOf(a),off=(t,w)=>{const m=this.mix(t,w.u,w.v);return Math.hypot(...[0,1,2].map(k=>m[0]*t.q[0].p[k]+m[1]*t.q[1].p[k]+m[2]*t.q[2].p[k]-w.p[k]))};let n=0;
    for(const t of this.T){t.k=t.q.map((a,i)=>key(a,t.q[(i+1)%3]));for(const k of t.k)E.has(k)?E.get(k).push(t):E.set(k,[t])}
    for(const t of this.T)if(t.r==null){const l=[t];t.r=n++;while(l.length)for(const k of l.pop().k)for(const q of E.get(k))if(q.r==null&&q.q.every(w=>off(t,w)<.008)){q.r=t.r;l.push(q)}}
    for(const t of this.T){t.bend=t.k.map(k=>E.get(k).length<2||E.get(k).some(q=>q.r!==t.r));for(const w of t.q)w.r.add(t.r)}}
  // how much of each corner of a triangle there is at a spot
  mix(t,u,v){const[a,b,c]=t.q,d=(b.v-c.v)*(a.u-c.u)+(c.u-b.u)*(a.v-c.v),p=((b.v-c.v)*(u-c.u)+(c.u-b.u)*(v-c.v))/d,q=((c.v-a.v)*(u-c.u)+(a.u-c.u)*(v-c.v))/d;return[p,q,1-p-q]}
  // which triangle a spot's in, or the closest one if it's off the edge
  find(u,v){for(const t of this.T){const b=t.box;if(u<b[0]||u>b[2]||v<b[1]||v>b[3])continue;const w=this.mix(t,u,v);if(w[0]>=0&&w[1]>=0&&w[2]>=0)return t}
    let best=null,far=-1e9;for(const t of this.T){const b=t.box;if(u<b[0]-9||u>b[2]+9||v<b[1]-9||v>b[3]+9)continue;const w=this.mix(t,u,v),m=Math.min(w[0]*t.h[0],w[1]*t.h[1],w[2]*t.h[2]);if(m>far){far=m;best=t;if(m>=0)break}}return best}
  // that spot on the truck. d: how far off the surface
  lay(t,u,v,d=0){const w=this.mix(t,u,v),o=[0,0,0],n=[0,0,0];for(let i=0;i<3;i++)for(let k=0;k<3;k++){o[k]+=w[i]*t.q[i].p[k];n[k]+=w[i]*t.q[i].n[k]}if(d){const l=Math.hypot(...n)||1;for(let k=0;k<3;k++)o[k]+=n[k]/l*d}return o}
  at(u,v,d=0){return this.lay(this.find(u,v),u,v,d)}
  // a panel: the outline, holes in it, and how far off the surface it stands. Comes back as loose triangles, in inches
  cut(loop,holes=[],d=0){const all=[loop,...holes].flat(),v2=L=>L.map(p=>new T.Vector2(...p)),U=T.ShapeUtils,out=[],by=new Map(),us=loop.map(p=>p[0]),vs=loop.map(p=>p[1]),u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs),
      // the only part of the pattern it could touch
      here=this.T.filter(q=>q.box[0]<=u1&&q.box[2]>=u0&&q.box[1]<=v1&&q.box[3]>=v0),
      // the same corner worked out from both sides of a line comes out a hair different, and you'd see daylight through that
      put=(q,p)=>this.lay(q,p[0],p[1],d).map(k=>Math.round(k*2048)/2048);
    // all of it on one flat, the way nearly every letter is: nothing to split and nothing to sew
    if(here.length&&here.every(q=>q.r===here[0].r)){const in_=all.map(p=>here.find(q=>this.mix(q,p[0],p[1]).every(k=>k>-1e-6)));if(in_.every(Boolean)){for(const f of U.triangulateShape(v2(loop),holes.map(v2)))if(Math.abs(area2(f.map(i=>all[i])))>2e-5)for(const i of f)out.push(...put(in_[i],all[i]));return out}}
    for(const f of (U.rough||U.triangulateShape).call(U,v2(loop),holes.map(v2))){const t=f.map(i=>all[i]),x0=Math.min(t[0][0],t[1][0],t[2][0]),x1=Math.max(t[0][0],t[1][0],t[2][0]),y0=Math.min(t[0][1],t[1][1],t[2][1]),y1=Math.max(t[0][1],t[1][1],t[2][1]);
      for(const q of here){if(q.box[0]>x1||q.box[2]<x0||q.box[1]>y1||q.box[3]<y0)continue;let P=t;for(let i=0;i<3&&P.length;i++){const a=q.q[i],b=q.q[(i+1)%3],side=p=>(b.u-a.u)*(p[1]-a.v)-(b.v-a.v)*(p[0]-a.u),N=[];for(let j=0;j<P.length;j++){const p=P[j],r=P[(j+1)%P.length],s=side(p),e=side(r),S=Math.abs(s)<1e-7?0:s,E=Math.abs(e)<1e-7?0:e;if(S>=0)N.push(p);if(S*E<0){const k=S/(S-E);N.push([p[0]+(r[0]-p[0])*k,p[1]+(r[1]-p[1])*k])}}P=N}
        if(P.length>2)by.has(q.r)?by.get(q.r).push([q,P]):by.set(q.r,[[q,P]])}}
    for(const l of by.values()){const w=this.sew(l,all);if(w){for(const p of w)out.push(...put(p.q,p));continue}
      for(const[q,P]of l){if(Math.abs(area2(P))<2e-5)continue;const W=P.map(p=>put(q,p));for(let j=1;j<W.length-1;j++)out.push(...W[0],...W[j],...W[j+1])}}
    return out}
  // pieces of one flat, sewn back into the fewest triangles that cover the same spot. Lines two pieces share cancel out, and what's left is the edge of it. Comes back empty if that didn't work out
  sew(l,keep){const at=[],out=[],E=new Map(),near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])<6e-4,id=(q,p)=>{let i=at.findIndex(w=>near(w,p));if(i<0){i=at.length;const w=[p[0],p[1]];w.q=q;at.push(w)}return i};let all=0,got=0;
    for(const[q,P]of l){const A=area2(P);all+=Math.abs(A);const I=P.map(p=>id(q,p)).filter((k,i,L)=>k!==L[(i+L.length-1)%L.length]);if(A<0)I.reverse();if(I.length>2)I.forEach((a,i)=>{const b=I[(i+1)%I.length],back=E.get(b);if(back?.includes(a)){back.splice(back.indexOf(a),1)}else E.has(a)?E.get(a).push(b):E.set(a,[b])})}
    const loops=[];for(const[a,L]of E)while(L.length){const P=[a];let i=L.pop();while(i!==a){P.push(i);const n=E.get(i);if(!n?.length||P.length>999)return null;const p=at[P.at(-2)],c=at[i],turn=k=>{const e=[c[0]-p[0],c[1]-p[1]],f=[at[k][0]-c[0],at[k][1]-c[1]];return Math.atan2(e[0]*f[1]-e[1]*f[0],e[0]*f[0]+e[1]*f[1])};let j=0;for(let k=1;k<n.length;k++)if(turn(n[k])>turn(n[j]))j=k;i=n.splice(j,1)[0]}
      // a corner in the middle of a straight line goes, unless it's one of the panel's own or three flats meet there
      for(let k=0;k<P.length&&P.length>3;){const p=at[P[(k+P.length-1)%P.length]],c=at[P[k]],n=at[P[(k+1)%P.length]],x=(c[0]-p[0])*(n[1]-c[1])-(c[1]-p[1])*(n[0]-c[0]);if(Math.abs(x)<4e-4*Math.hypot(n[0]-p[0],n[1]-p[1])&&!keep.some(q=>near(q,c))&&!(this.meet??=this.V.filter(w=>w.r.size>2)).some(w=>near([w.u,w.v],c)))P.splice(k,1);else k++}
      loops.push(P.map(i=>at[i]))}
    const big=loops.filter(P=>area2(P)>1e-5),gone=loops.filter(P=>area2(P)<-1e-5),within=(p,L)=>{let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++)if((L[i][1]>p[1])!==(L[j][1]>p[1])&&p[0]<(L[j][0]-L[i][0])*(p[1]-L[i][1])/(L[j][1]-L[i][1])+L[i][0])c=!c;return c},v2=L=>L.map(p=>new T.Vector2(...p));
    for(const P of big){const H=gone.filter(h=>within([(h[0][0]+h[1][0])/2,(h[0][1]+h[1][1])/2],P)),a=[P,...H].flat();for(const f of T.ShapeUtils.triangulateShape(v2(P),H.map(v2))){const t=f.map(i=>a[i]),A=Math.abs(area2(t));got+=A;if(A>2e-5)out.push(...t)}}
    return Math.abs(got-all)<2e-4+all*2e-4?out:null}
  // where a line from a to b crosses the creases, as shares of the way along
  marks(a,b){const l=[0,1],du=b[0]-a[0],dv=b[1]-a[1];for(const t of this.T){if(t.box[0]>Math.max(a[0],b[0])||t.box[2]<Math.min(a[0],b[0])||t.box[1]>Math.max(a[1],b[1])||t.box[3]<Math.min(a[1],b[1]))continue;for(let i=0;i<3;i++){if(!t.bend[i])continue;const p=t.q[i],q=t.q[(i+1)%3],eu=q.u-p.u,ev=q.v-p.v,D=du*ev-dv*eu;if(Math.abs(D)<1e-9)continue;const k=((p.u-a[0])*ev-(p.v-a[1])*eu)/D,s=((p.u-a[0])*dv-(p.v-a[1])*du)/D;if(k>.001&&k<.999&&s>-.001&&s<1.001)l.push(k)}}return l.sort((x,y)=>x-y).filter((k,i)=>!i||k-l[i-1]>.0015)}
  // a strip between two lines with the same number of corners. da, db: how far off the surface each one is. Where a crease runs across both, it gets one cut from the one line to the other, right along the crease. slack: how far it's allowed to cut a corner, for what's down in a gap
  band(A,B,da,db,shut=true,G=this,slack=0){const o=[],n=A.length,on=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];for(let i=0;i<(shut?n:n-1);i++){const a=A[i],b=A[(i+1)%n],c=B[i],d=B[(i+1)%n],s=this.marks(a,b),t=G.marks(c,d),l=Math.hypot(b[0]-a[0],b[1]-a[1]),
      m=s.length===t.length&&s.every((k,j)=>Math.abs(k-t[j])*l<2)?s.map((k,j)=>[k,t[j]]):[...new Set([...s,...t])].sort((x,y)=>x-y).filter((k,j,l)=>!j||k-l[j-1]>.0015).map(k=>[k,k]);
      let R=m.map(([k,h])=>[this.at(...on(a,b,k),da),G.at(...on(c,d,h),db)]);if(slack)for(let j=1;j<R.length-1;)[0,1].every(e=>{const x=R[j-1][e],y=R[j][e],z=R[j+1][e],u=[0,1,2].map(k=>z[k]-x[k]),w=[0,1,2].map(k=>y[k]-x[k]),L2=u[0]*u[0]+u[1]*u[1]+u[2]*u[2]||1,t=(u[0]*w[0]+u[1]*w[1]+u[2]*w[2])/L2;return Math.hypot(w[0]-u[0]*t,w[1]-u[1]*t,w[2]-u[2]*t)<slack})?R.splice(j,1):j++;
      for(let j=1;j<R.length;j++){const P=R[j-1],q=R[j];o.push(...P[0],...q[0],...q[1],...P[0],...q[1],...P[1])}}return o}
  // the same line, laid on the truck, with a corner everywhere it crosses a crease
  line(A,d=0,shut=false){const o=[],n=A.length;for(let i=0;i<(shut?n:n-1);i++){const a=A[i],b=A[(i+1)%n];for(const k of this.marks(a,b))if(k<1)o.push(this.at(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,d))}if(!shut)o.push(this.at(...A[n-1],d));return o}
}
// an outline pulled in by d all the way around, or let out if d is less than nothing
const inset=(L,d)=>{const n=L.length;let A=0;for(let i=0;i<n;i++){const a=L[i],b=L[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const s=A>0?1:-1;return L.map((p,i)=>{const a=L[(i-1+n)%n],b=L[(i+1)%n],e=(q,r)=>{const l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return[-(r[1]-q[1])/l*s,(r[0]-q[0])/l*s]},m=e(a,p),k=e(p,b),x=m[0]+k[0],y=m[1]+k[1],g=2/Math.max(.55,x*x+y*y);return[p[0]+x*g*d/1,p[1]+y*g*d/1]})};
// the same outline with fewer corners. It never gets further than e from where it was
const slim=(L,e)=>{const n=L.length;if(n<5)return L;const on=new Uint8Array(n);let b=0,far=-1;for(let i=1;i<n;i++){const d=Math.hypot(L[i][0]-L[0][0],L[i][1]-L[0][1]);if(d>far){far=d;b=i}}on[0]=on[b]=1;const go=(i,j)=>{const A=L[i%n],B=L[j%n],x=B[0]-A[0],y=B[1]-A[1],l=Math.hypot(x,y)||1e-9;let m=e,k=-1;for(let q=i+1;q<j;q++){const P=L[q%n],d=Math.abs(x*(P[1]-A[1])-y*(P[0]-A[0]))/l;if(d>m){m=d;k=q}}if(k>=0){on[k%n]=1;go(i,k);go(k,j)}};go(0,b);go(b,n);return L.filter((_,i)=>on[i])};
// straight between the numbers in a list of [at, how much]
const along=(l,t)=>{const up=l[0][0]<l.at(-1)[0],L=up?l:[...l].reverse();if(t<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(t<=L[i][0])return lerp(L[i-1][1],L[i][1],(t-L[i-1][0])/(L[i][0]-L[i-1][0]));return L.at(-1)[1]};
// loose triangles, over on the other side of the truck. both: on this side and that one
const flip=l=>{const o=[];for(let i=0;i<l.length;i+=9)o.push(-l[i],l[i+1],l[i+2],-l[i+6],l[i+7],l[i+8],-l[i+3],l[i+4],l[i+5]);return o},both=l=>[...l,...flip(l)];
// a ring of corners between two outlines around the same middle, matched up by which way they are from it
const rays=(L,c,A)=>A.map(a=>{const x=Math.cos(a),y=Math.sin(a);let best=null,r=0;for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1],ex=q[0]-p[0],ey=q[1]-p[1],D=x*ey-y*ex;if(Math.abs(D)<1e-9)continue;const k=((p[0]-c[0])*ey-(p[1]-c[1])*ex)/D,s=((p[0]-c[0])*y-(p[1]-c[1])*x)/D;if(k>0&&s>=-1e-6&&s<=1+1e-6&&(!best||k<r)){r=k;best=[c[0]+x*k,c[1]+y*k]}}return best||L[Math.hypot(L[0][0]-c[0],L[0][1]-c[1])<1e-6?0:Math.abs(Math.atan2(L[0][1]-c[1],L[0][0]-c[0])-a)<Math.abs(Math.atan2(L.at(-1)[1]-c[1],L.at(-1)[0]-c[0])-a)?0:L.length-1]});
// a sheet over rows of corners. Each square's cut across its shorter way, so it follows the shape
const skin=R=>{const o=[],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);for(let i=0;i<R.length-1;i++)for(let j=0;j<R[i].length-1;j++){const a=R[i][j],b=R[i][j+1],c=R[i+1][j+1],d=R[i+1][j];if(far(a,c)<=far(b,d))o.push(...a,...b,...c,...a,...c,...d);else o.push(...a,...b,...d,...b,...c,...d)}return o};
// a sheet from a line on a surface over to a list of corners somewhere else. It gets a corner wherever it crosses a crease, so no daylight shows along it
const hem=(F,L,R)=>{const a=[],b=[];for(let i=1;i<L.length;i++){const p=L[i-1],q=L[i],r=R[i-1],t=R[i];for(const k of F.marks(p,q)){if(i>1&&!k)continue;a.push(F.at(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k));b.push(r.map((v,j)=>v+(t[j]-v)*k))}}return skin([a,b])};
// the part of a line where f comes out above nothing, cut off clean at the ends
const part=(L,f)=>{const o=[];L.forEach((p,i)=>{const q=L[i-1];if(q){const a=f(q),b=f(p);if(a*b<0)o.push(q.map((v,k)=>v+(p[k]-v)*a/(a-b)))}if(f(p)>=0)o.push(p)});return o};


/* ---------- lettering ----------
   Letters cut out of vinyl, or cast into a badge. Each one is [how wide, its outline, any holes or extra bits], in hundredths of a capital's height. They're cut out of the same pattern the panels are, so they wrap over whatever they're stuck on, and they go in with the rest of the body, so they cost nothing extra to draw.
   vinyl: Toyota's own plain capitals, drawn by hand. cap: plain blocks, for a word you'd need to kneel down to read. badge: traced from Russo One. heavy: traced from Archivo Black. sans: traced from Montserrat. All three of those are open fonts (SIL OFL 1.1) */
const round_=(cx,cy,a,b,n=14,q=.72)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*TAU,c=Math.cos(t),s=Math.sin(t);return[Math.round(cx+a*Math.sign(c)*Math.abs(c)**q),Math.round(cy+b*Math.sign(s)*Math.abs(s)**q)]}).flat();
let FACE_;const FACE=()=>FACE_??={
  vinyl:{T:[87,[2,100,85,100,85,79,55,79,55,0,32,0,32,79,2,79]],O:[108,round_(54,50,51,52),round_(54,50,28,-30)],Y:[98,[0,100,27,100,49,64,71,100,98,100,60.5,42,60.5,0,37.5,0,37.5,42]],A:[106,[42,100,64,100,106,0,80,0,72.5,20,33.5,20,26,0,0,0],[41,39,65,39,53,72]]},
  cap:{M:[110,[0,0,0,100,30,100,55,55,80,100,110,100,110,0,84,0,84,58,62,22,48,22,26,58,26,0]],E:[84,[0,0,0,100,84,100,84,78,26,78,26,61,78,61,78,40,26,40,26,22,84,22,84,0]],T:[92,[33,0,33,78,0,78,0,100,92,100,92,78,59,78,59,0]],H:[100,[0,0,0,100,26,100,26,61,74,61,74,100,100,100,100,0,74,0,74,39,26,39,26,0]],O:[104,[18,0,0,18,0,82,18,100,86,100,104,82,104,18,86,0],[26,26,78,26,78,74,26,74]],D:[102,[0,0,0,100,80,100,102,78,102,22,80,0],[26,22,70,22,76,30,76,70,70,78,26,78]]},
  badge:{'4':[93,[37,100,66,100,31,40,56,40,56,61,81,61,81,40,91,40,91,20,81,20,81,0,56,0,56,20,3,20,3,40]],R:[103,[9,100,72,100,90,93,97,78,97,50,92,39,81,31,99,0,71,0,54,30,34,30,34,0,9,0],[70,77,65,80,34,80,34,50,68,51,71,57]],U:[107,[99,100,98,24,93,7,86,1,74,-1,34,-1,19,2,12,9,9,20,9,100,34,100,34,25,36,21,43,19,66,19,72,22,73,100]],N:[104,[96,0,69,0,34,60,34,0,9,0,9,100,36,100,70,40,70,100,96,100]],E:[91,[88,0,9,0,9,100,88,100,88,80,34,80,34,61,76,61,76,41,34,41,34,20,88,20]],S:[96,[83,100,83,80,37,80,31,77,30,69,35,61,71,60,85,53,91,36,91,19,86,7,79,1,68,-1,6,1,6,21,59,19,66,25,66,39,26,39,9,47,4,67,9,91,26,100]],'5':[86,[7,100,76,100,76,80,33,80,33,61,65,61,79,51,83,22,80,11,75,4,56,-1,3,1,3,21,51,19,57,25,57,37,52,41,7,41]]},
  sans:{O:[121,[60,-2,38,2,21,13,10,29,6,50,10,71,21,87,39,98,60,102,82,98,99,87,111,71,115,50,111,29,99,13,82,2],[60,18,73,20,83,27,89,37,92,50,89,63,83,73,73,80,60,82,48,80,38,73,31,63,29,50,31,37,38,27,48,20]],N:[115,[12,0,12,100,31,100,90,28,81,28,81,100,104,100,104,0,85,0,25,72,35,72,35,0]],F:[91,[12,0,12,100,87,100,87,81,35,81,35,55,81,55,81,36,35,36,35,0]],R:[105,[12,0,12,100,64,99,87,90,94,82,98,68,97,53,90,41,76,34,100,0,75,0,50,29,35,29,35,0],[35,48,65,48,72,53,75,64,72,74,65,79,35,81]],A:[109,[-1,0,43,100,66,100,111,0,87,0,78,21,31,21,22,0],[39,39,71,39,54.5,78]],D:[118,[12,0,12,100,69,99,86,94,99,84,110,67,112,46,108,29,97,14,83,5,69,1],[35,19,65,20,83,30,88,41,89,55,86,65,79,74,63,80,35,81]]},
  heavy:{'.':[42,[9,0,33,0,33,25,9,25]],',':[42,[9,0,17,-20,29,-20,33,0,33,25,9,25]],P:[105,[11,0,11,100,69,100,87,93,95,84,99,72,98,56,91,43,76,33,43,32,43,0],[43,56,63,58,66,64,64,73,58,76,43,76]],M:[137,[9,100,54,100,69,42,85,100,128,100,128,0,97,0,99,68,80,0,55,0,36,68,38,0,9,0]],E:[105,[11,100,97,100,97,76,43,76,43,62,89,62,89,39,43,39,43,24,98,24,98,0,11,0]],T:[105,[36,0,36,74,3,74,3,100,101,100,101,74,68,74,68,0]],H:[121,[11,100,43,100,43,64,78,64,78,100,110,100,110,0,78,0,78,38,43,38,43,0,11,0]],O:[121,[115,50,111,28,100,11,83,2,60,-2,38,2,21,11,10,28,7,50,10,72,21,89,38,98,60,102,83,98,100,89,111,72],[79,32,82,55,78,70,65,77,48,74,39,57,40,40,44,30,51,24,63,22,71,25]],D:[113,[11,0,11,100,66,99,93,88,103,72,107,50,103,28,93,12,66,1],[43,24,62,25,72,36,72,64,62,75,43,76]],R:[113,[109,0,73,0,55,36,43,36,43,0,11,0,11,100,77,100,97,91,105,77,105,63,98,49,86,42],[43,59,67,59,72,64,72,72,66,77,43,77]],A:[113,[38,100,75,100,112,0,78,0,74,14,39,14,34,0,1,0],[45,36,67,36,56,72]],C:[113,[10,28,7,44,8,67,14,81,27,94,46,101,74,100,90,93,101,81,107,59,76,59,71,73,60,78,47,74,40,62,41,36,45,27,52,23,69,25,75,31,77,41,107,41,102,19,87,4,64,-2,36,2,20,11]],W:[145,[1,100,34,100,46,43,58,100,89,100,101,43,113,100,145,100,121,0,86,0,73,61,59,0,24,0]],L:[97,[11,100,43,100,43,26,94,26,94,0,11,0]],S:[105,[11,14,6,34,37,34,40,24,49,21,63,23,67,28,62,33,28,43,14,52,8,70,15,90,31,99,53,102,74,99,90,90,95,81,97,69,67,69,64,77,56,80,45,78,41,73,44,68,82,58,95,48,100,29,91,9,74,0,50,-2,26,3]],B:[113,[11,0,11,100,79,100,97,93,104,82,104,67,98,58,88,52,100,46,106,36,107,21,100,9,82,0],[43,23,70,24,74,28,74,36,69,40,43,40],[43,61,68,62,72,66,72,73,66,78,43,78]],I:[57,[12,0,12,100,44,100,44,0]],N:[121,[11,100,39,100,81,51,81,100,110,100,110,0,82,0,40,49,40,0,11,0]],F:[97,[92,100,92,76,43,76,43,59,85,59,85,36,43,36,43,0,11,0,11,100]],G:[121,[11,23,7,44,9,67,15,81,29,94,49,101,75,101,95,94,107,82,112,64,81,64,77,73,66,78,48,74,40,62,39,43,43,32,48,26,68,23,78,28,81,35,59,35,59,56,112,56,112,0,95,0,92,10,67,-1,39,0,22,8]],o:[97,[92,38,89,21,80,9,66,1,48,-2,30,1,17,8,8,21,5,38,8,56,17,68,30,76,48,78,66,76,80,68,89,56],[59,22,63,34,61,52,55,58,42,58,34,46,36,24,45,18]],d:[97,[18,4,10,14,6,29,6,52,12,66,21,75,34,78,47,77,59,70,59,105,88,105,88,0,65,0,62,11,55,3,42,-2],[55,23,59,34,58,50,51,56,41,56,34,46,36,25,44,20]],r:[65,[9,0,9,77,32,77,34,65,46,77,64,77,64,53,47,51,39,44,38,0]],i:[48,[10,0,10,77,39,77,39,0],[10,86,10,105,39,105,39,86]],c:[97,[7,25,8,56,14,66,27,75,43,78,65,76,79,70,88,60,91,46,63,46,59,56,52,59,40,57,35,50,35,27,42,19,58,20,64,31,91,31,86,14,73,3,53,-2,30,1,14,11]],h:[97,[9,0,9,105,38,105,38,69,50,77,65,78,78,74,86,65,88,0,59,0,59,49,56,55,50,57,42,54,38,48,38,0]],n:[97,[9,0,9,77,32,77,34,65,44,74,58,78,71,77,82,71,88,53,88,0,59,0,59,49,56,55,50,57,42,54,38,48,38,0]],X:[113,[113,0,74,0,56,31,37,0,1,0,36,53,4,100,43,100,58,74,74,100,110,100,77,53]],J:[97,[14,7,6,18,3,36,33,36,37,24,50,24,54,33,54,100,86,100,86,30,80,12,70,3,50,-2,27,0]],K:[121,[118,100,82,59,119,0,81,0,60,37,43,22,43,0,11,0,11,100,43,100,43,57,78,100]],U:[121,[11,100,43,100,44,35,50,25,60,22,71,25,78,35,78,100,110,100,110,35,107,22,100,12,82,1,61,-2,39,1,21,12,14,22,11,35]],'4':[97,[80,92,80,42,94,42,94,20,80,20,80,0,52,0,52,20,3,20,3,42,19,70,31,102,60,102,48,74,23,42,52,42,52,63,67,92]],',':[48,[24,-27,9,-27,21,0,9,0,9,29,40,29,40,2]],'.':[48,[9,0,9,29,40,29,40,0]],a:[97,[6,10,5,27,14,40,31,45,57,47,56,56,49,60,38,58,35,53,7,53,8,62,14,70,30,77,51,78,69,75,82,67,86,57,87,22,89,18,96,18,96,1,73,-1,60,8,44,0,25,-1,15,1],[34,20,41,16,52,19,57,24,57,33,38,30,34,26]]}};
// a word as a list of shapes, each [outline, holes], starting from nothing, with how wide it came out
const word=(face,text,gap=0)=>{const turn=l=>{let a=0;for(let i=0,n=l.length;i<n;i+=2)a+=l[i]*l[(i+3)%n]-l[(i+2)%n]*l[i+1];return a},o=[];let x=0;for(const ch of text){if(ch===' '){x+=38;continue}const[w,...L]=FACE()[face][ch],s=turn(L[0]);for(const l of L){const P=[];for(let i=0;i<l.length;i+=2)P.push([x+l[i],l[i+1]]);if(turn(l)*s>0)o.push([P,[]]);else o.at(-1)[1].push(P)}x+=w+gap}return{w:x-gap,o}};
/* that word on a surface. at: where the middle of it goes. h: how tall. way: 1 if the pattern runs the way you read it, -1 if it runs backwards. tilt: how much it climbs. lean: how much the letters slant. thick: with sides on them, for letters cut out of something */
const spell=(F,face,text,at,h,{d=.06,way=1,tilt=0,lean=0,gap=0,wide=1,thick}={})=>{const W=word(face,text,gap),k=h/100,q=([x,y])=>{const a=(x-W.w/2+lean*(y-50))*k*wide,b=(y-50)*k;return[at[0]+way*a,at[1]+b+tilt*a]};/* small letters get fewer corners. A hair off is all it ever comes to */const e=Math.min(4,1.3/h);return W.o.flatMap(([L,H])=>{const l=slim(L,e).map(q);return[...F.cut(l,H.map(l=>slim(l,e).map(q)),d),...thick?F.band(l,l,d,0):[]]})};
/* ---------- the side of it ----------
   ROW: the creases down the side, as [how high it is at the middle post, how much it climbs for each inch back, how far out, and how much it climbs once it's past the back wheel]. BEND: how much narrower it gets toward each end. HIP: how much the back fender swells over the wheel */
const ROW=[[17.4,0,35.55,0],[21.6,0,35.75,0],[24.5,.018,35.10,.018],[33,.022,35.55,.022],[40.3,.030,35.85,.012],[44.6,.034,35.35,-.027],[47.3,.035,34.40,-.030],[48.9,.035,33.0,-.015]],
  BEND=[[27,-4.6],[24,-2.7],[20,-1.25],[15,-.62],[9,-.35],[0,-.18],[-24,-.05],[-50,0],[-104,-.02],[-118,-.1],[-129,-.4],[-138,-1.02],[-146.4,-1.15]],HIP=[[-92,0],[-98,.1],[-104,.32],[-111,.66],[-118,.84],[-124,.68],[-129,.4],[-133.5,.14],[-138,0]],
  ZL=[27,24,22,20,18,15,12,9,2,-5,-13,-22.4,-50,-76,-92,-98,-104,-111,-118,-124,-129,-133.5,-138,-146.4];
const rowY=(i,z)=>ROW[i][0]+ROW[i][1]*(-66-Math.max(z,-104))+ROW[i][3]*(-104-Math.min(z,-104)),hip=(i,z)=>[0,0,.6,1.05,1.05,.75,.4,.1][i]*along(HIP,z),
  sideX=(i,z)=>(i===7?ROW[7][2]-LEAN*(rowY(7,z)-48.9):ROW[i][2])+along(BEND,z)+hip(i,z),
  // ahead of the front wheel it swells out to meet the flare, and pulls in again up by the headlamp. How much, at each height, for a few spots along there
  CHEEK=[[7,[0,0,0,0,0,0,0,0]],[9,[0,.1,.2,.4,.3,.1,0,0]],[12,[0,.4,.6,.85,.55,.2,0,0]],[14.9,[0,.7,.9,1.1,.75,.3,-.1,-.1]],[18.4,[.3,1,1.2,1.4,.95,.3,-.3,-.35]],[20.3,[.3,.95,1.1,1,.5,-.3,-.7,-.6]],[22.1,[.3,.9,1.05,.95,.3,-.7,-1.1,-1]],[27,[.3,.9,1.05,.95,.3,-.7,-1.1,-1]]],
  cheek=(y,z)=>z<=7?0:along(CHEEK.map(([q,l])=>[q,along(l.map((v,i)=>[[17,22.5,26,32.6,34.5,36.4,39.9,43][i],v]),y)]),z),
  // the side, by height instead of by crease
  sideAt=(y,z)=>along(ROW.map((_,i)=>[rowY(i,z),sideX(i,z)]),y)+cheek(y,z),levels=(z,n)=>{const l=ROW.slice(0,n).map((_,i)=>rowY(i,z));l.splice(4,0,(l[3]+l[4])/2);return l};
// Up at the roof the side leans in, then rolls over. TOP is how high that edge is, and it runs down the windshield post too. The skin above the belt is a grid of its own, since that's where all the bends are
const LEAN=.4023,lean=y=>33.3-LEAN*(y-48.9),TOP=[[-9,48.6],[-20.2,50],[-22.4,52.3],[-24.5,55.1],[-28.4,59.7],[-32.4,63.1],[-36,65.3],[-39.6,66.5],[-44.4,67.3],[-52,67.95],[-60,68.3],[-72,68.65],[-88,68.95],[-104,69.05],[-146.4,69.05]],topY=z=>along(TOP,z),
  ZU=[-19,-20.2,-22.4,-24.5,-28.4,-32.4,-36,-39.6,-44.4,-52,-60,-72,-92,-104,-118,-129,-138,-146.4];
// the front fender rolls over at the top and meets the hood. EDGE: [z, x, y] of the line where they meet. CREST: halfway there
const EDGE=[[23.4,29.2,41.9],[20.75,29.3,43.25],[20.2,29.32,43.65],[18.9,29.42,44.42],[16.6,29.5,45.1],[14.1,29.56,45.53],[9,29.73,46.25],[3.7,29.88,46.87],[-1.8,30.02,47.38],[-7.5,30.13,47.9],[-10.5,30.15,48.25],[-14.2,30.2,48.95],[-20.2,30.3,49.6],[-22.4,30.4,49.7]],
  CREST=[[23.4,30.5,41.9],[20.7,30.9,42.75],[18.8,31.3,43.4],[17,31.6,43.95],[14,32.1,44.7],[10,32.45,45.35],[0,32.65,46.2],[-9,32.8,47.1],[-14.2,33.0,47.65],[-18,33.3,47.9],[-20.2,33.55,47.85],[-22.4,33.95,47.4]],
  xy=(L,z)=>[along(L.map(p=>[p[0],p[1]]),z),along(L.map(p=>[p[0],p[2]]),z)],
  shoulder=z=>rowY(6,z)-along([[24,2.2],[20.7,2.2],[17,2],[14,1],[10,.2],[0,0]],z),topV=z=>shoulder(z)+4;
/* ---------- the back of it ----------
   Off nine pictures at once: four of Toyota's, and five of the very truck this one's named after. [x, y, z] again, unless it says different.
   TAIL: the tail lamp, which goes around the corner. Rows of [how high, then x and z at each spot along it], and TU is how far around each spot is. GATE: the tailgate, rows of [how high, then how far back it is at each x in GX]. PILLAR: the painted frame around the back glass, from the bottom corner up, three spots across it at a time. BLADE: the ridge down the gloss strip inside of that. BACK_: the glass, as [how high, how far out it goes, how far back its edge is]. BAR: the outside of the bumper, from the front edge of the step over the top of it and under. ELBOW: the corner between the side of the bumper and the back of it */
const TU=[27.4,30.55,33.45,35.4,39.65,43.9],
  TAIL=[[49.75,[28.9,-144.85],[30.2,-143.6],[31.1,-142.5],[31.35,-141.4],[31.6,-139.2],[31.8,-136.4]],[48.9,[27.9,-145.95],[30.3,-145.35],[32.1,-144.7],[32.9,-143.4],[33,-139.5],[32.3,-135.65]],[48,[27.55,-146.75],[30.5,-146.5],[32.85,-145.8],[33.75,-144.3],[34,-140],[33,-135.6]],[46.7,[27.35,-147.5],[30.5,-147.3],[33.1,-146.25],[33.97,-144.5],[34.62,-140.3],[33.7,-135.9]],
    [45,[27.35,-147.8],[30.5,-147.6],[33.15,-146.4],[33.95,-144.6],[34.65,-140.4],[34.15,-136.2]],[42,[27.4,-147.9],[30.5,-147.5],[33.15,-146.4],[33.97,-144.6],[34.62,-140.8],[34.36,-136.4]],[39,[27.5,-147.97],[30.5,-147.42],[33.1,-146.4],[34,-144.7],[34.6,-140.6],[34.4,-136.4]],[37.8,[27.6,-148],[30.4,-147.4],[32.9,-146.4],[33.8,-144.75],[34.5,-140.6],[34.4,-136.4]]],
  GX=[0,9,14.6,19.9,24,26.2,27.9],
  GATE=[[49.35,-146.5,-146.45,-146.3,-146.15,-146,-145.9,-145.75],[48.5,-147.7,-147.65,-147.5,-147.3,-147,-146.75,-146.4],[47.5,-148.9,-148.8,-148.65,-148.4,-147.9,-147.5,-147.15],[46.2,-149.4,-149.3,-149.2,-149,-148.5,-148,-147.6],[42,-149.9,-149.8,-149.6,-149.25,-148.75,-148.3,-147.9],[37.6,-149.9,-149.85,-149.7,-149.3,-148.8,-148.35,-148.05],[35.1,-151.05,-151,-150.9,-150.75,-150.35,-149.85,-149.25],[33.4,-151.1,-151.05,-150.95,-150.8,-150.4,-149.9,-149.36],[29.6,-151.05,-151,-150.9,-150.75,-150.3,-149.8,-149.15],[28.2,-150.5,-150.45,-150.35,-150.2,-149.8,-149.35,-148.9],[25.85,-148.9,-148.85,-148.75,-148.6,-148.2,-147.95,-147.7]],
  PILLAR=[[[23.4,49.37,-146.1],[24,48.5,-147],[24.3,47.5,-147.85]],[[24.5,49.75,-145.9],[25.4,48.9,-146.65],[26.2,47.5,-147.5]],[[25.4,50.45,-145.65],[26.5,49.4,-146.15],[27.4,47.6,-147.1]],[[26.2,51.3,-145.45],[27.2,50.1,-145.75],[27.6,48.65,-146.3]],[[26.75,52.1,-145.25],[27.9,50.8,-145.35],[28.1,49.35,-145.5]],[[26.9,52.8,-145],[28.45,51.6,-144.75],[28.85,49.82,-144.85]],[[26.85,53.5,-144.7],[28.9,52.6,-144.1],[31.05,50.02,-142.5]],[[26.8,53.9,-144.5],[28.9,54,-143.6],[30.48,52.05,-142.05]],[[26.42,55.6,-143.4],[28.4,55.6,-142.7],[29.83,54.3,-141.1]],[[25.86,58,-141.85],[27.65,57.9,-141.05],[29.08,56.6,-139.9]],[[25.2,60.4,-140],[26.8,60.2,-139.2],[27.88,59.9,-137.6]],[[24.4,62.9,-138],[25.9,62.6,-137.2],[26.83,62.9,-135.25]],[[23.9,64.65,-136.6],[25.2,64.7,-135.6],[26.18,64.9,-134]]],
  BLADE=[[23.5,49.6,-146.15],[23.55,50.2,-146.1],[23.5,51,-146.1],[23.45,51.9,-146],[23.4,52.6,-145.9],[23.3,53.3,-145.7],[23.25,54,-145.5],[23.2,54.5,-145.3],[22.95,56,-144.55],[22.5,58.3,-143.25],[22,60.5,-141.65],[21.5,62.6,-139.95],[21.05,64.9,-137.85]],
  BACK_=[[49.4,23.25,-145.15],[54.5,22.9,-144.2],[58.3,22.2,-142.15],[62.6,21.2,-138.85],[66,20.6,-135.95]],
  BAR=[[[33.06,26,-148.02],[31.4,25.95,-148.55],[29.5,25.9,-149.15],[27.66,25.87,-149.75],[27,25.42,-150.25],[26.2,24.75,-150.65],[25.4,24.5,-151.15],[22.6,24.3,-152.2],[19.7,24.2,-152.85],[14,24.15,-153.2],[8,24.1,-153.35],[0,24.1,-153.4]],
    [[33,24.3,-147.95],[31.3,24,-148.65],[29.4,23.8,-149.5],[27.6,23.6,-150.35],[26.8,23.5,-150.75],[26,23.4,-151.15],[25.2,23.3,-151.5],[22.6,23.2,-152.5],[19.7,23.1,-153.1],[14,23.05,-153.5],[8,23,-153.65],[0,23,-153.7]],
    [[32.8,22.5,-147.8],[31.2,21.9,-148.6],[29.5,21.3,-149.45],[27.6,20.75,-150.2],[26.8,20.55,-150.55],[26,20.35,-150.85],[25,20.1,-151.2],[22.6,20,-152.05],[19.7,20,-152.6],[14,20,-152.95],[8,20,-153.1],[0,20,-153.15]],
    [[30.4,18.55,-146],[29.4,18.5,-147.2],[28.2,18.45,-148.2],[27,18.4,-148.9],[26.3,18.4,-149.2],[25.5,18.35,-149.6],[24.5,18.3,-149.9],[22.4,18.25,-150.5],[19.6,18.2,-151],[14,18.2,-151.3],[8,18.2,-151.45],[0,18.2,-151.5]]],
  ELBOW=[[34.35,39.75,-142.5],[34.82,38.4,-142.95],[34.7,37.2,-143.9],[34.6,35.8,-145.4],[34.5,34.9,-146],[34.45,33.2,-146.15],[34.45,30,-146.1],[34.3,28.45,-145.9],[34.1,26,-145.4],[34.1,24.5,-144.9]];
/* ---------- the front of it ----------
   Measured off six of Toyota's own press pictures of a 2018 SR5 at once, so every corner is where it is on the truck, give or take a quarter inch. All of these are [x, y, z].
   From above, this isn't one curve like most bumpers are. The grille stands out in a block of its own, the corners sweep back from it, and the fog lights sit down in the hollow in between.
   EYE: the cover over the headlamp, bottom, middle and top. FRAME: the band around the upper grille, from its outside edge to the opening. PROW: the side of the block the grille's in, going around into the hollow. COVER: the rest of the bumper, from its bottom edge up */
const EYE=[[[20.6,37.5,30.95],[22.9,37.05,29.7],[25,37.03,28.2],[27,36.88,27.05],[29.5,35.98,25.85],[31.1,36.1,24.4],[33.1,36.4,22.1],[33.8,38,20]],
    [[18.6,39.5,31.15],[21.8,39.6,29.75],[24.7,39.8,27.6],[27,39.9,25.9],[29.4,39.8,23.9],[31.2,39.8,22],[33,39.9,19.8],[34.4,39.9,17.7]],
    [[16.4,41.38,30.85],[20.6,42.1,27.8],[24.4,42.6,25.2],[27.1,42.95,23],[29.3,43.25,20.8],[31.1,43.5,18.8],[32.5,43.2,16.9],[34.1,41.5,17.7]]],
  LENS=[...EYE[2].slice(0,6),[31.95,43.43],[32.9,42.85],EYE[2][7],EYE[1][7],EYE[0][7],...EYE[0].slice(4,7).reverse(),[28.9,36.12],...EYE[0].slice(0,4).reverse()].map(p=>p.slice(0,2)),
  FRAME_=[[[0,42.33,30.85],[7.4,42.31,30.85],[12.6,42.27,30.8],[14.35,42.05,30.8],[15.6,41.6,30.8],[16.55,41.15,30.85],[18.6,39.45,31.1],[20.5,37.6,30.95]],
    [[0,41.75,32.15],[7.4,41.73,32.2],[12.4,41.65,32.35],[13.9,41.35,32.45],[14.95,40.75,32.55],[15.7,39.95,32.6],[16.8,38.75,32.65],[18.2,37.6,32.55]],
    [[0,40.9,32.6],[7.4,40.92,32.8],[12,40.89,32.9],[13.1,40.7,32.95],[13.95,40.25,33],[14.6,39.6,33.1],[15.4,38.6,33.1],[16.5,37.25,33.05]]],
  PROW=[[22,[20.4,21.4,32.7],[21.9,21.3,32],[23.11,21.2,31.01],[24.35,21.2,29.85],[26.78,23.2,27.58],[27.63,24.24,26.17]],
    [24.4,[20.36,24.21,34.04],[21.81,24.2,33.24],[23.45,24.3,31.88],[25.14,24.5,30.09],[26.97,25,27.75],[27.93,24.61,25.67]],
    [28.3,[20.08,28.3,34.27],[21.74,28.4,33.47],[23.25,28.32,32.21],[24.59,28.28,30.55],[25.96,28.27,27.81],[26.51,28.42,23.67]],
    [32,[20.09,32,34.43],[21.36,32,33.74],[22.99,32.03,32.17],[24.62,32.01,29.74],[25.79,31.99,26.7],[26.13,32.02,23.7]],
    [33.85,[19.75,33.83,34.45],[20.87,33.86,33.82],[22.52,33.88,32.16],[24.12,33.83,29.6],[25.28,33.79,26.31],[25.51,33.85,24.19]],
    [35.3,[19.04,35.16,34.22],[20.21,35.26,33.61],[21.57,35.34,32.3],[22.79,35.38,30.37],[23.51,35.42,27.95],[23.72,35.34,26.31]],
    [37.4,[16.61,37.14,33.1],[18.32,37.37,32.51],[19.53,37.47,31.72],[20.55,37.39,30.84],[21.07,37.07,30.34],[21.22,36.97,30.15]]],
  COVER=[[[20.5,16.9,30.1],[21.9,16.96,29.62],[24.07,17.07,28.17],[25.56,17.47,26.85],[26.84,17.96,25.74],[28.27,18.48,24.71],[29.66,18.94,23.93],[30.66,19.16,23.39],[31.29,19.45,23.01],[32.3,20.1,22.2],[33.5,21,21.3],[34.3,21.8,20.6]],
    [[20.4,21.4,32.7],[21.9,21.3,32],[24.35,21.2,29.85],[25.6,21.9,28.65],[26.86,22.6,27.51],[28.1,23.3,26.71],[29.42,23.99,26.13],[30.57,24.82,25.86],[31.31,26,25.76],[32.8,25.7,24.6],[34.1,25.2,23.1],[0,25,21]],
    [[31.33,28.9,25.7],[32.9,28.9,24.6],[34.1,28.9,23.2],[0,28.9,21]],
    [[31.37,32.5,25.72],[32.9,32.5,24.45],[34.05,32.5,22.9],[0,32.5,21]],
    [[31.1,34.75,25.85],[32.6,34.9,24.3],[33.95,34.6,22.6],[0,34.5,21]],
    [[30.1,36.1,25.8],[31.6,36.2,24],[33.1,36.4,22.1],[0,36.5,21]]];
const forms={
  eye:()=>new Form([EYE.map(r=>r.map(([x,y,z])=>[x,y,x,y,z]))],[.5,.3,.8]),
  prow:()=>new Form([PROW.map(([v,...r])=>r.map((p,i)=>[[20,21.7,23.2,24.6,26.3,28][i],v,...p]))],[.6,.1,.8]),
  // the bumper's flat pattern runs the same way the side's does, front to back, so the wheel opening cuts into it the same way
  cover:()=>new Form([COVER.slice(0,2).map(r=>r.slice(0,9)),COVER.map((r,i)=>[...r.slice(i>1?0:8),...[19.5,18,16.3,14.8,12,9].map((z,j)=>[0,i?r.at(-1)[1]:20.5-j*1.5,z])])].map(g=>g.map(r=>r.map(([x,y,z])=>[z,y,x||sideAt(y,z),y,z]))),[.8,0,.6]),
  lamp:()=>new Form([TAIL.map(([y,...r])=>r.map(([x,z],i)=>[TU[i],y,x,y,z]))],[.7,0,-.7]),
  gate:()=>new Form([GATE.map(([y,...r])=>r.map((z,i)=>[GX[i],y,GX[i],y,z]))],[0,0,-1]),
  glass:()=>new Form([BACK_.map(([y,x,z])=>[0,.45,.8,1].map(t=>[t*x,y,t*x,y,z-.7*(1-t*t)]))],[0,.3,-1]),
  bar:()=>new Form([BAR.map(r=>r.map(([x,y,z])=>[x,y,x,y,z]))],[0,0,-1]),
  side:()=>new Form([ZL.map(z=>levels(z,8).map(y=>[z,y,sideAt(y,z),y,z])),ZU.map(z=>{const t=topY(z),b=along(BEND,z)*.9;return[[z,rowY(7,z),sideX(7,z),rowY(7,z),z],...[[1.45,0],[.55,.9],[0,1.65]].map(([d,r])=>[z,t-d,lean(t-d)-r+b,t-d,z])]})],[1,0,0]),
  fender:()=>new Form([[23.4,22,20.7,19,17,14.5,12,9,5,0,-5,-9,-14.2,-18,-20.2,-22.4,-24].map(z=>{const s=shoulder(z),c=xy(CREST,z),e=xy(EDGE,z);return[...levels(z,6).map(y=>[z,y,sideAt(y,z),y,z]),[z,s,sideX(6,z)+cheek(43,z),s,z],[z,s+2,c[0],c[1],z],[z,s+4,e[0],e[1],z]]})],[1,.3,0])
};
const F_={},form=k=>F_[k]??=forms[k]();

/* ---------- where everything is on the side ----------
   [z, y]. Each wheel flare is a list of pairs: a spot on its outside edge, and the one across from it on the edge of the opening. Where a flare crosses a seam it's cut there too, so it's a few lists */
const FLARE={front:[[[-22.2,17.4],[-19,16]],[[-21.2,20.4],[-18.2,20]],[[-20.1,23.8],[-16.9,23.9]],[[-18.3,29],[-14.6,28.7]],[[-15.9,32.6],[-12.6,32]],[[-14.45,34.5],[-11.5,33]],[[-12.8,35.9],[-10.2,33.75]],[[-11.2,36.75],[-8.85,34.2]],[[-9.4,37.2],[-7.3,34.45]],[[-3.1,37.5],[-1.6,34.75]],[[5,37.3],[4,34.5]],[[10.6,36.2],[8.2,34]],[[13.4,34.8],[9.5,33.7]],[[14.75,32.75],[10.4,32.85]]],
    frontLow:[[[14.9,32.55],[10.6,32.65]],[[15.6,30.9],[12.3,31.2]],[[16.9,28.5],[14.3,28.7]],[[18.1,26.2],[16,25.9]],[[19.3,24],[17.1,23.2]],[[20.2,22.4],[17.8,21.2]]],
    door:[[[-87,17.4],[-90.2,16.8]],[[-87.9,20.9],[-91,20.1]],[[-90.1,26],[-92.8,25.6]],[[-92.8,31.6],[-94.6,30.3]],[[-96,36.2],[-97.2,34.3]],[[-99.2,38.1],[-99.8,35.45]],[[-104.75,39.2],[-104.75,36]]],
    rear:[[[-104.95,39.2],[-104.95,36]],[[-109.5,39.35],[-109.6,36.25]],[[-114.1,39.25],[-113.6,36.3]],[[-118.6,38.85],[-116.9,35.95]],[[-121.4,38.15],[-119.5,35.15]],[[-124.1,36.95],[-120.9,34.3]],[[-126.55,34.15],[-122.1,33.1]]],
    rearLow:[[[-126.65,33.95],[-122.2,32.95]],[[-128.7,30.1],[-124.3,29.9]],[[-130.1,25.7],[-126.2,26]],[[-131.3,22.4],[-127.4,22.4]],[[-132.5,20.2],[-128.3,19.4]]]};
// where the bumper stops and the fender starts, from under the headlamp back to the flare
const SPLIT=[[21.9,36],[21.5,35.2],[21.1,34.4],[20.75,33.7],[20.3,33.15],[19.6,32.8],[18.4,32.62]];
const SEAM={front:[[-22.3,47.35],[-21.5,41.7],[-21.25,35.9],[-21.65,28.3],[-22.55,22.5],[-23.8,18.6]],mid:[[-66.35,48.9],[-65.85,46.2],[-65.65,41],[-65.85,32.2],[-66.25,24.8],[-67,18.6]],back:[[-102.6,50.1],[-104,47.2],[-104.6,43],[-104.9,39.2]]};
const FRAME=[[-102.6,50.1],[-96.2,64.2],[-95,65.7],[-93.2,66.7],[-91.3,67],[-82,66.95],[-67.6,66.75],[-53,66.3],[-45,65.85],[-40.8,65.1],[-37.1,63.9],[-33.3,61.5],[-28.1,55.6],[-22.7,47.35]],   // the top edge of the door openings, back to front
  PANE={front:[[-64.5,65],[-62.7,49.35],[-32.9,48.35],[-31,55.2],[-34.9,59.4],[-38.8,62.6],[-41.7,63.9],[-45,64.5],[-53,65]],rear:[[-92.4,50.4],[-93.3,64.2],[-92.4,65.4],[-91,65.8],[-70.3,65.5],[-69.5,49.65]],vent:[[-101.6,50.7],[-94.9,63.4],[-94,50.5]],
    quarter:[[-105.6,65.6],[-105.5,66.4],[-107.2,66.95],[-126.9,66.85],[-129.1,66.3],[-130.7,65.05],[-133.7,61.4],[-136,58],[-137.1,55.9],[-137.4,54.6],[-137.1,53.9],[-135.9,52.9],[-134,52],[-132.5,51.5],[-126.6,51.3],[-120,51.15],[-117.7,51.55],[-115.3,53.1]]};
// where the hatch meets the body, then the edge of the tail lamp, then where the bumper starts, as [z, y]
const HATCH=[[-131.4,67.9],[-131.9,67.1],[-132.7,66.2],[-133.9,64.9],[-135.1,63],[-136.8,60.8],[-138.4,58.7],[-139.8,56.6],[-141,54.3],[-141.95,52.05],[-142.4,49.96]],AROUND=[[-139.2,49.7],[-136.4,49.58],[-135.7,49.1],[-135.6,48.15],[-135.9,46.9],[-136.1,45.5],[-136.35,44.4],[-137.5,43.6],[-139.6,42.1],[-141.6,40.6]],SKIRT=[[-141.9,40.3],[-141.4,38.5],[-140.8,36.5],[-140.5,35.3],[-140,34.6],[-139.2,34.4]];
// the tail lamp on its own pattern, as [how far around, how high]. LAMP is all of it, BOWL is what's inside the black edge
const LAMP=[[27.4,38.05],[27.4,49.3],[27.7,49.65],[28.9,49.8],[43.1,49.65],[43.8,49.4],[43.9,48.9],[43.9,44.6],[43.65,44.15],[42.6,43.6],[41.5,42.85],[38.5,40.4],[37.1,39.35],[35.9,38.65],[34.8,38.3],[33,38.2]],BOWL=[[28,38.8],[28,48.5],[38,48.5],[41.9,48.2],[42.5,47.75],[42.45,45.6],[42.1,45.1],[41.2,44.5],[40.15,43.2],[38.4,41.4],[36.9,40.2],[35.4,39.4],[34.3,39.1]];
const oval=(z,y,w,h,n=12)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU,c=Math.cos(a),s=Math.sin(a);return[z+w*Math.sign(c)*Math.abs(c)**.62,y+h*Math.sign(s)*Math.abs(s)**.7]});

/* ---------- what it takes to put any of this on a rig ----------
   X, Y and Z take inches on the real one to metres on the rig. The van's put together with all of this too (van.js) */
function shop(v,X,Y,Z){const{K,m,P}=v,at=([x,y,z])=>[X(x),Y(y),Z(z)];
  // a list of corners in inches to a piece of the truck. What goes on both sides goes on as one piece, so left and right come out the same
  const geo=l=>{const p=new Float32Array(l.length);for(let i=0;i<l.length;i+=3){p[i]=X(l[i]);p[i+1]=Y(l[i+1]);p[i+2]=Z(l[i+2])}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.thin=1;return g},
    // every piece of paint gets the same shade of it. Anything else can vary a little, the way the rest of the rigs do
    // Lamps go on one side at a time, so you can break the left one and still have the right one
    tone=K.n,flat=[],add=(M,l,one,even)=>{if(!one&&[m.lamp,m.led,m.tail,m.amber,m.fog].includes(M)){for(const q of[l,flip(l)])K.add(M,geo(q));return}const n=K.n,p=M===m.paint,g=geo(one?l:both(l));if(p)K.n=tone;K.add(M,g);if(p)K.n=Math.max(n,tone)+1;if(even)flat.push(g)},
    // something made from a shape in art.js, where it goes in inches. s: 1 left, -1 right, 0 both
    put_=(M,g,x,y,z,rx=0,ry=0,rz=0,s=0)=>{for(const k of s?[s]:[1,-1])K.add(M,s?g:g.clone(),k*X(x),Y(y),Z(z),rx,k*ry,k*rz)},
    // a panel: a gap around it, a rolled edge, and some depth, over something black so you can't see through the gaps
    piece=(F,L,{holes=[],gap=.13,lip=.2,deep=.7,d=0,M=m.paint,one,back=1}={})=>{const a=inset(L,gap),b=inset(L,gap+lip);add(M,F.cut(b,holes,d),one,1);add(M,[...F.band(b,a,d,d-lip*.55),...F.band(a,a,d-lip*.55,d-deep)],one);if(back){const l=slim(L,.12);add(m.black,F.band(inset(l,.9),inset(l,-.2),d-.62,d-.62,true,F,.2),one)}};
  // whatever color this truck needs that the others don't. Every one of them gets baked into the one body, so another color doesn't cost another draw
  const mat=(k,c,r,o,w)=>m[k]??=weather(std(c,r,o),{low:P.rock,high:P.rock+1,hold:.6,fade:.2,...w}),gloss=mat('gloss','#17181a',.3),flat_=mat('flat','#1f2022',.86,{},{hold:.22}),
    // a license plate, 11 and a half by 5 inside its frame, on something flat. It isn't from any state, and the number's made up
    tag_=(F,d,way,x,y,says)=>{const ink=mat('ink','#1c5f55',.5),q=(a,b)=>[x+way*a,y+b],box=(a,b,c,e)=>[q(a,b),q(c,b),q(c,e),q(a,e)];add(mat('plate_','#e4e6e0',.5),F.cut(box(-5.75,-2.55,5.75,2.55),[],d),1);add(ink,[...F.cut(box(-5.6,1.36,5.6,1.44),[],d+.03),...F.cut(box(-5.6,1.24,5.6,1.28),[],d+.03),...spell(F,'heavy','PICK A LINE',q(0,1.95),.62,{d:d+.03,way,gap:9}),...spell(F,'heavy',says,q(0,-.72),2.75,{d:d+.03,way,gap:7,wide:.52})],1);
      for(const s of[1,-1])add(ink,F.cut([[2.9,1.46],[3.5,2.1],[3.75,1.92],[4.3,2.42],[4.8,1.95],[5,2.06],[5.55,1.46]].map(([a,b])=>q(s*a,b)),[],d+.03),1)};
  // The nooks darken whatever has a lot going on near it, a corner at a time. That's right for a hinge and wrong for the middle of a door, where it looks like a smudge. So the big painted panels all share the average
  K.nooks=function(...a){const was=flat.map(g=>g.attributes.color.array.slice());Kit.prototype.nooks.apply(this,a);let s=0,n=0;const k=[0,0,0];flat.forEach((g,i)=>{const c=g.attributes.color.array,w=was[i],p=g.attributes.position.array;for(let j=0;j<c.length;j+=9){const ux=p[j+3]-p[j],uy=p[j+4]-p[j+1],uz=p[j+5]-p[j+2],vx=p[j+6]-p[j],vy=p[j+7]-p[j+1],vz=p[j+8]-p[j+2],A=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);n+=A;for(let q=0;q<3;q++)k[q]+=A*(c[j+q]/w[j+q]+c[j+3+q]/w[j+3+q]+c[j+6+q]/w[j+6+q])/3}});flat.forEach((g,i)=>{const c=g.attributes.color.array,w=was[i];for(let j=0;j<c.length;j++)c[j]=w[j]*k[j%3]/n});return this};
  // bright bits: badges, the trim on the lamps. got: whether it came with something
  const got=k=>v.o.body.parts.some(p=>p.toLowerCase().includes(k)),chrome=v.m.chrome??=weather(std('#d3d7d8',.28,{metalness:.35}),{hold:.4,fade:.15}),
    // a plain box, for whatever's too small to see a rounded edge on
    brick=(w,h,d)=>raw(new T.BoxGeometry(w,h,d)),inch=g=>g.scale(IN,IN,IN),knob=(r,h,n=12,r2=r)=>cyl(r,h,n,r2).rotateX(PI/2),
    // cut out of thick plate. slab: facing you, in inches. fin_: running front to back, one on each side of the truck, as [z, y]
    slab=(L,t,b=.1)=>panel(L,t,b).rotateY(PI/2),fin_=(M,L,x,t,b=.1)=>{const g=panel(L.map(([z,y])=>[Z(z),Y(y)]),t*IN,b*IN);K.add(M,g.clone(),X(x),0,0);K.add(M,g,-X(x),0,0)},
    disc_=(x,y,r,n=10,a0=0)=>Array.from({length:n},(_,i)=>{const a=a0+(i+.5)/n*TAU;return[x+r*Math.cos(a),y+r*Math.sin(a)]});
  return{at,geo,add,put_,piece,mat,gloss,flat_,tag_,got,chrome,brick,inch,knob,slab,fin_,disc_}}
// an outline without any corners that sit right on top of each other
const tidy=L=>L.filter((p,i)=>{const q=L[(i+L.length-1)%L.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.25});

/* ---------- putting it on a rig ---------- */
function make(v){const{K,m,W,yr,zf,zl,tall,o,P}=v,TX=W/37.9,TY=tall/50.7,kN=(v.zN-zf)/36.3,kT=(zl-v.zT)/44.1,mid=Math.max(.3,zf-zl-47.8*IN)/62,
  X=x=>x*TX,Y=y=>yr+(y-17.3)*TY,Z=z=>z>=0?zf+z*kN:z>=-24?zf+z*IN:z>=-86?zf-24*IN+(z+24)*mid:z>=-WB?zl+(z+WB)*IN:zl+(z+WB)*kT,
  // inches on the truck, for something whose size is known in metres
  up=y=>17.3+(y-yr)/TY,hub=up(v.yA),wide=v.R/IN+2.1,
  // a bigger tire, or one that sits higher up, gets a bigger hole
  big=clamp(Math.max(wide/19.2,(hub+wide-HUB)/20.4),1,1.34),grow=(p,c)=>[c+(p[0]-c)*big,HUB+(p[1]-HUB)*big],fl=Object.fromEntries(Object.entries(FLARE).map(([k,l])=>[k,l.map(q=>q.map(p=>grow(p,k.startsWith('f')?0:-WB)))])),
  rim=(...k)=>k.flatMap(q=>fl[q].map(p=>p[0])),hole=(...k)=>k.flatMap(q=>fl[q].map(p=>p[1])),
  // how far ahead of the wheel the flare is at a height
  past=y=>along([...fl.front.slice(-4),...fl.frontLow].map(p=>[p[0][1],p[0][0]]),y)+.15;
  const{at,geo,add,put_,piece,mat,gloss,flat_,tag_,got,chrome,brick,inch,knob,slab,fin_,disc_}=shop(v,X,Y,Z),S=form('side'),D=form('fender'),sill=18.7,belt=z=>rowY(7,z)-.05,rack=got('roof rack'),tent=got('roof tent'),plates=got('side panel'),
    // if somebody else builds one of these it isn't JT's, so it gets another plate
    tag=/\bJT\b/.test(o.name||'')?'JT 4RNR':'TRAIL 4';

  /* ---- doors. Where a tire needs the room, the flare wins ---- */
  {const at=(L,y)=>along(L.map(p=>[p[1],p[0]]),y),fr=rim('front').slice(0,5),ys=[47.2,41.7,35.9,28.3,22.5,sill],front=ys.map(y=>[Math.min(at(SEAM.front,y),at(fr,y)-(big>1?.2:-9)),y]),
    rr=rim('door'),low=part(rr,p=>p[1]-sill),end=low.at(-1)[1],handle=(z,y)=>oval(z,y,5.2,1.8);
    const doors=[[tidy([[-22.35,belt(-22.35)],...front,[-66.98,sill],...SEAM.mid.slice(1,5).reverse(),[-66.35,belt(-66.35)]]),[-59,42.75]],
      [tidy([[-66.35,belt(-66.35)],...SEAM.mid.slice(1,5),[-66.98,sill],[low[0][0]-.1,sill],...low.slice(1),...SEAM.back.slice(0,3).reverse().filter(p=>p[1]>end+1&&p[1]<50),[-102.6,belt(-102.6)]]),[-95.6,44]]];
    for(const[L,[z,y]]of doors){const h=handle(z,y),i=inset(h,.55);piece(S,L,{holes:[h]});add(m.paint,[...S.band(h,i,0,-1),...S.cut(i,[],-1)]);
      // the pull, standing off a little cup you can get your fingers behind
      const H=(u,w,d)=>[[u,y-w],[u,y+w]].map(p=>S.at(...p,d)),bar_=[[z+4.75,.35,-.4],[z+4.4,.62,.55],[z+2.4,.72,.95],[z-2.4,.72,.95],[z-4.4,.62,.55],[z-4.75,.35,-.4]].map(q=>H(...q)),in_=[[z+4.75,.35,-.5],[z+4.2,.6,.1],[z+2.4,.7,.5],[z-2.4,.7,.5],[z-4.2,.6,.1],[z-4.75,.35,-.5]].map(q=>H(...q));add(m.paint,[...skin(bar_),...skin(bar_.map((r,i)=>[r[1],in_[i][1]])),...skin(bar_.map((r,i)=>[r[0],in_[i][0]]))])}}
  /* ---- the back quarter, and the skin that runs up around the doors and over to the windshield ---- */
  {const q=part(rim('rear'),p=>-104.9-p[0]),L=tidy([...SEAM.back.slice(0,3).reverse().filter(p=>p[1]>q[0][1]+.6),...FRAME.slice(0,-1),[-22.55,47.18],[-19.75,49.94],...TOP.slice(1,-1),[-131.4,69.05],...HATCH,...AROUND,...SKIRT,[Math.min(-126.8,q.at(-1)[0]-.1),34],...q.slice().reverse()]);
    piece(S,L,{holes:[PANE.quarter],gap:.10})}
  /* ---- front fenders ---- */
  {const q=part([...rim('front'),...rim('frontLow')],p=>p[1]-18.72),i=q.findIndex(p=>p[0]>0&&p[1]<32.7),e=i<0?q:q.slice(0,i),f=Math.min(q[0][0]-.3,-23.76);
    piece(D,tidy([[-22.25,47.1],...SEAM.front.slice(1,5),[f,18.72],...e,...SPLIT.map(([z,y])=>[z+.1,y+.13]).filter(p=>p[0]>past(p[1])).reverse(),[22.2,36.6],[20.1,38.05],[17.75,39.9],[17.65,41.5],[17.1,shoulder(17.1)+.55],[16.95,shoulder(16.95)+1.35],[18.8,shoulder(18.8)+2],[20.7,topV(20.7)],[17,topV(17)],[10,topV(10)],[-20.2,topV(-20.2)]]))}
  /* ---- flares: a step out from the skin, a flat face, and back in to the liner ---- */
  // the front one runs out to nothing at the bottom, where it meets the bumper
  for(const k in fl){const R=[[0,-.1],[.03,.75],[.13,1.25],[.42,1.75],[.90,2.0],[1,1.75]].map(([t,d])=>fl[k].map(([a,b])=>S.at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,d>0?d*along([[9,1],[14.9,.62],[16.9,.5],[18.1,.38],[19.3,.2],[20.2,0]],a[0]/big):d)));R.push(fl[k].map(([,b])=>S.at(b[0],b[1],-1.4)));
    // the back one rolls under at the bottom, and carries on as the bottom edge of the bumper
    if(k==='rearLow')[[34.95,19.3,-134.2],[34.95,19.1,-134],[34.9,18.7,-133.5],[34.5,17.6,-132.4],[33.4,16.2,-130.5],[32.7,15.8,-129.8],[30.8,16.4,-129.5]].forEach(([x,y,z],i)=>{const q=grow([z,y],-WB);R[i].push([x,q[1],q[0]])});add(m.paint,skin(R))}
  // rocker panels, painted to match
  {const z1=Math.min(rim('front')[0][0]-.15,-22.4),z0=Math.max(rim('door')[0][0]+.15,-86.9),R=[[35.2,18.55],[36.15,18.05],[36.55,16.6],[36.1,14.7],[34.7,13.9],[31.2,13.9]];if(got('steps')){
      // boards you can stand on. They cover all of that up, so nothing under the doors is painted. The top's a rubber mat with the same shapes in it as the one on the bumper
      const a=Math.min(z1-1.1,-23.5),b=Math.max(z0-2.4,-89.3),B_=[[34.9,19.2],[35.2,18.6],[35.45,17.9],[34.6,17.2],[34.2,16.2],[34.4,15.5],[38,13.5],[38.4,13],[38.3,11.9],[37.6,11.4],[34,12.2],[31,13]],end=(z,k)=>B_.map(([x,y])=>[x-(x>36?k:0),y,z]);const mold=mat('board','#292b2d',.8,{},{hold:.3});add(mold,skin([end(a,.7),end(a-.7,0),end(b+.7,0),end(b,.7)]));for(const z of[a,b]){const e=end(z,.7);add(mold,e.slice(1).flatMap((p,i)=>[...e[i],...p,33.5,14.2,z]))}
      const M_=new Form([[a,b].map(z=>[0,1].map(t=>[z,t*4.1,lerp(38,34.4,t),lerp(13.5,15.5,t),z]))],[.4,1,0]),n=Math.max(2,Math.round((a-b)/10.8)),w=(a-b-2)/n,o=[];
      for(let i=0;i<n;i++){const q=([t,u])=>[a-1-(i+t)*w,u*4.1],go=l=>{for(let j=1;j<l.length;j++){const p=q(l[j-1]),r=q(l[j]),x=r[0]-p[0],y=r[1]-p[1],k=.11/Math.hypot(x,y),e=(g,s)=>M_.at(g[0]-y*k*s,g[1]+x*k*s,.07);o.push(...skin([1,-1].map(s=>[e(p,s),e(r,s)])))}};go([[.02,.1],[.02,.5],[.1,.86],[.32,.86],[.4,.62],[.4,.32]]);go([[.13,.1],[.13,.42],[.29,.42],[.29,.1]]);go([[.47,.62],[.47,.12],[.75,.12],[.75,.55],[.6,.55]]);go([[.84,.12],[.84,.4],[.93,.4],[.93,.12]]);go([[.55,.86],[.8,.86],[.9,.62]])}add(mat('worn','#4b4c4d',.9,{},{hold:.3}),o)}
    else add(m.paint,skin([z1,-45,-66,z0].map(z=>R.map(([x,y])=>[x,y,z]))));if(!got('steps'))for(const z of[z1,z0])add(m.black,skin([R.slice(0,3).map(([x,y])=>[x,y,z]),[R[5],R[4],R[3]].map(([x,y])=>[x,y,z])]))
    add(m.black,skin([[z1,z0].map(z=>[34.6,19.6,z]),[z1,z0].map(z=>[34.6,17.6,z])]))}
  /* ---- window frames, black, with the posts between the doors ---- */
  {const b=[[-22.75,belt(-22.75)-.2],[-66.35,belt(-66.35)-.2],[-102.4,belt(-102.4)-.2]],W_=inset([...FRAME,...b],.05);add(m.trim,[...S.cut(W_,[PANE.front,PANE.rear,PANE.vent],-.34),...S.band(PANE.front,PANE.front,-.34,-.75),...S.band(PANE.rear,PANE.rear,-.34,-.75),...S.band(PANE.vent,PANE.vent,-.34,-.75)]);
    add(m.black,S.band(PANE.quarter,inset(PANE.quarter,.75),-.2,-.42));
    // the rubber along the bottom of the glass, and the line between the two doors
    const l=(d,u)=>b.map(([z,y])=>[z,y+u]);for(const[z1,z0]of[[-24.4,-65.95],[-66.75,-102]]){const r=[[.05,.05],[.12,.42],[.92,.42],[1.05,-.2]].map(([u,d])=>[z1,z0].map(z=>S.at(z,belt(z)-.25+u,d)));add(m.trim,skin(r))}
    add(m.black,S.band([[-67.65,66.6],[-66.45,49.4]],[[-67.45,66.6],[-66.25,49.4]],-.3,-.3,false))}

  /* ---- glass ---- */
  const dark=l=>(v.paneK??=new Kit(P.belly-.15,P.belly+.75)).add(m.tint,geo(both(l)));
  add(m.glass,S.cut(PANE.front,[],-.62));dark(S.cut(PANE.rear,[],-.62));dark(S.cut(PANE.vent,[],-.62));dark(S.cut(inset(PANE.quarter,.05),[],-.4));
  /* ---- windshield: the glass, the black border baked into it, and the posts either side ---- */
  const base=[[0,48.35,-13.5],[12,48.55,-14.1],[21,49.05,-15.8],[27,49.6,-17.6],[30.3,49.95,-19.2]],top=[[0,66.25,-32.9],[10,66.15,-33.4],[17,65.95,-34.3],[21,65.8,-34.9],[24,65.6,-35.6]],
    G=t=>base.map((a,i)=>a.map((q,k)=>lerp(q,top[i][k],t)+(k?[0,.55,.62][k]*4*t*(1-t):0))),off=(r,d)=>r.map(([x,y,z])=>[x,y-d*.75,z-d*.72]),lip=(r,y,z)=>r.map(([a,b,c])=>[a,b-y,c-z]);
  {const rows=[0,.25,.5,.75,1].map(G);add(m.glass,skin(rows));v.shield={q:[rows[0][4],rows[0][4].map((q,i)=>i?q:-q),rows[4][4].map((q,i)=>i?q:-q),rows[4][4]].map(at),at:Z(-26)};
    add(m.black,skin([off(G(-.012),.25),off(G(.045),.25)]));add(m.black,skin([off(G(.955),.25),off(G(1.012),.25)]));const T5=[0,.25,.5,.75,1];add(m.black,skin(T5.map(t=>{const g=G(t),a=g[4],b=g[3];return off([a,a.map((q,i)=>lerp(q,b[i],.16))],.25)})));
    // from the edge of the glass out to the skin of the post
    const zp=[-20.3,-24.5,-28.4,-32.4,-36.4,-37.2,-39.8,-44.4],edge=[...[-.01,.31,.59,.82,1].map(t=>off([G(t)[4]],.1)[0]),[23.3,65.68,-36.1],[23.4,66.05,-40],[23.4,66.85,-44.4]];add(m.black,skin(zp.map((z,i)=>[S.at(z,topY(z)-1.1,-.5),S.at(z,topY(z)-.02,-.12),edge[i]])));
    /* ---- roof. A flat middle, a roll at each side, and a black strip in the gutter ---- */
    const rx=z=>S.at(z,topY(z)-.01)[0]-.12,xs=[[0,.55],[.34,.53],[.64,.42],[.87,.15],[1,0]],zs=[-40,-44.4,-52,-63,-80,-104,-118,-131.4],row0=top.map(([x,y,z])=>[Math.min(x,23.45),y+.16,z-.42]);
    add(m.paint,skin([lip(row0,.5,-.15),row0,...zs.map((z,i)=>xs.map(([t,c])=>[t*rx(z),topY(z)+c,z-(i<3?3*t*t*[1,.7,.3][i]:0)]))]),0,1);
    const g=[-38.6,-44.4,-52,-60,-72,-104,-131.4];add(m.trim,skin([-.1,.15].map(d=>g.map(z=>[rx(z)+d,topY(z)-.13,z]))))}
  /* ---- hood. Each line runs from the front edge to the glass: [z, x, y] ---- */
  {const LINES=[[[30.75,0,42.48],[30.15,0,43.2],[28.2,0,44.3],[24.2,0,45.55],[19.3,0,46.5],[12,0,47.5],[3,0,48.35],[-4.5,0,48.8],[-10.5,0,49]],
      [[30.75,9,42.46],[30.1,9,43.12],[28.1,9.2,44.2],[24.1,9.7,45.4],[19.2,10.2,46.35],[11.9,10.8,47.4],[2.9,11.5,48.28],[-4.6,12,48.76],[-10.8,12.4,48.98]],
      [[30.7,14.1,42.25],[29.9,14.2,42.9],[27.6,14.5,43.85],[23.6,14.9,44.85],[19,15.5,45.65],[11.8,17,46.85],[2.7,17.9,48],[-5,18.3,48.65],[-11.8,18.6,48.95]],
      [[30.85,16.4,41.45],[30.1,16.6,42],[27,17.2,43],[22.8,17.9,44.1],[18.2,18.6,45],[11.4,19.9,46.15],[2.3,20.9,47.3],[-5.4,21.5,48.1],[-12.2,22,48.75]],
      [[26.4,22.8,42.5],[25.8,22.9,42.9],[23.8,23.2,43.55],[20.4,23.8,44.45],[16.3,24.4,45.15],[10,25,46],[1.4,25.7,47],[-6.2,26.3,47.85],[-14,26.9,48.85]],
      [[20.8,29.2,43.3],[20.2,29.22,43.65],[18.9,29.32,44.42],[16.6,29.4,45.1],[13.2,29.48,45.68],[8,29.66,46.38],[1,29.84,47.1],[-6.6,30.03,47.8],[-14.8,30.05,49.1]]].map(l=>l.map(([z,x,y])=>[x,y,z])),R=LINES[0].map((_,i)=>LINES.map(l=>l[i]));
    // the front edge folds down over the grille, and back over the lamps, where it'd hang down into them
    add(got('black hood')?mat('wrap','#1c1d1f',.8,{},{hold:.25}):m.paint,skin([R[0].map(([x,y,z],i)=>[x,y-[.6,.6,.5,.25,.2,.2][i],z-[.4,.4,.6,1.2,1.3,1.2][i]]),...R]),0,1);add(m.black,skin([R.at(-1),lip(R.at(-1),.9,.1)]));add(m.black,skin([LINES[5].map(([x,y,z])=>[x+.35,y-.7,z]),LINES[5].map(([x,y,z])=>[x-.5,y-.7,z])]));
    // the tray the wipers sit in
    add(m.black,skin([lip(R.at(-1),.75,-.6),lip(R.at(-1),1,1.2).map(([x,y,z],i)=>[x,y+.1,z-i*.1]),[0,12,20,25.5,28,30.2].map((x,i)=>[x,[47.9,48.1,48.5,49,49.35,49.6][i],[-13.7,-14.3,-15.7,-17.2,-18.1,-19.2][i]])]))}

  /* ---- the 2014 and up face. L_, C_ and A_ are the headlamp's cover, the bumper and the side of the grille block, each in one piece, before anything's cut out of them ---- */
  const A_=form('prow'),C_=form('cover'),E=form('eye');
  /* ---- headlamps. A chrome strip along the top that turns down at the inside end, a high beam in a bowl, a projector in a frame, and amber around the corner ---- */
  {const L=inset(LENS,.06),I=inset(LENS,.22),disc=(u,y,r,n=14)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return[u+r*Math.cos(a),y+r*Math.sin(a)]}),tube=(M,u,y,r1,r2,d1,d2,n=14)=>add(M,E.band(disc(u,y,r1,n),disc(u,y,r2,n),d1,d2));
    const bowl=mat('bowl','#555b60',.5,{metalness:.2},{hold:.1}),q=(l,d)=>l.map(p=>E.at(...p,d)),fan=(M,l,d,p)=>add(M,l.flatMap((a,i)=>[...E.at(...a,d),...E.at(...l[(i+1)%l.length],d),...p]));
    add(m.black,[...E.band(L,I,.03,-.02),...E.band(L,L,.03,-1.2)]);add(bowl,[...E.cut(I,[],-1.9),...E.band(I,I,-.02,-1.9)]);
    // the strip: along the top, and down the inside end
    {const a=[[32,43.05],[29.2,42.8],[25,42.22],[20.9,41.6],[17.75,41.1],[19.2,39.4],[20.75,37.8]],b=[[31,42.62],[29.2,42.2],[25.2,41.45],[20.6,40.6],[18.8,40.3],[20.2,38.95],[21.6,37.8]];add(chrome,skin([q(a,-.2),q(b,-.35),q(b,-1.1)]))}
    // the high beam, a long cone with its bulb at the outside end, and three bright fins next to it
    {const h=[[21.5,39.7],[23.3,40.65],[25,41.05],[25.8,40.35],[26.35,38.9],[26.25,37.95],[24.5,37.8],[22.6,38.75]],c=E.at(25.6,39.1,-1.75);fan(chrome,h,-.45,c);add(m.lamp,E.cut(disc(25.5,39.15,.5,8),[],-1.3));for(const[x,y]of[[26.75,38.95],[27.15,38.75],[27.55,38.5]])add(chrome,E.band([[x,y],[x-.3,37.45]],[[x+.24,y-.05],[x-.02,37.4]],-.4,-.4,false))}
    // the low beam: a lens in a ring, in a bright frame that comes to a point at the bottom
    {const a=[[25.95,41.3],[26.65,39.45],[28.3,37.95],[29.75,36.98],[31.25,36.88],[31.3,40.3],[30.85,41.85]],b=[[26.95,40.8],[27.1,39.9],[28.6,38.55],[29.85,37.5],[30.8,37.5],[30.75,40.2],[30.45,41.4]];add(chrome,skin([q(a,-.65),q(a,-.35),q(b,-.45),q(b,-1.3)]));
      tube(chrome,29.3,39.4,1.68,1.35,-.5,-.75,16);tube(m.black,29.3,39.4,1.68,1.68,-1.6,-.5,16);tube(m.black,29.3,39.4,1.35,1.15,-.75,-.95,16);const O=disc(29.3,39.4,1.15,16),Q=disc(29.3,39.4,.7,16);add(m.lamp,[...E.band(O,Q,-.95,-.55),...E.cut(Q,[],-.55)])}
    // black underneath, with a bright edge
    add(m.black,E.cut([[21.95,37.72],[26.9,37.5],[28.95,36.62],[31.1,36.58],[31.5,36.75],[29.75,36.9],[28.3,37.85],[26.6,38.05],[22.3,38.05]],[],-.55));add(chrome,E.band([[22.3,38.05],[26.6,38.05],[28.1,37.6]],[[22.3,38.17],[26.65,38.17],[28.15,37.7]],-.5,-.5,false));
    // the turn signal behind clear ribs, and the marker you see from the side
    add(chrome,E.cut([[31.5,41.7],[32.35,41.35],[32.75,40.2],[33,38.1],[32.4,36.95],[31.6,36.85],[31.6,40]],[],-.62));add(m.amber,[...E.cut([[31.65,40.15],[32.6,40.05],[32.65,38.75],[31.65,38.35]],[],-.5),...E.cut([[32.6,42.35],[33.45,41.5],[33.95,40.1],[33.2,40.0],[32.75,41.1]],[],-.2)]);add(m.glass,E.cut(I,[],-.02))}
  /* ---- the painted band around the upper grille, and the grilles: a real mesh, so there's something to see into ---- */
  const mesh_=mat('mesh','#4b4e51',.8,{},{hold:.3}),strut=(F,a,b,w,d)=>{let x=b[0]-a[0],y=b[1]-a[1];const l=Math.hypot(x,y)*2/w;x/=l;y/=l;if(x<0||x===0&&y<0){x=-x;y=-y}const r=k=>[a,b].map(p=>F.at(p[0]-y*k,p[1]+x*k));return skin([[a,b].map(p=>F.at(p[0]-y,p[1]+x,-d)),r(1),r(-1)])},
    // rows: how high each line of joints is. Half the holes are between the joints, and half between the crossings
    mesh=(F,rows,h,lo,hi,end,w=.17)=>{const o=[],go=(a,b)=>{const f=p=>Math.min(end(p[1])-p[0],p[1]-lo,hi-p[1]),l=part([a,b],f);if(l.length>1)o.push(...strut(F,l[0],l.at(-1),w,.5))};
      for(let k=0;k<4;k++){const x=2.57+k*5.14;for(const y of rows)for(const i of[1,-1]){go([x+i*.3,y-.3],[x+i*.3,y+.3]);for(const j of[1,-1])if(x+i*2.57>-.1)go([x+i*.3,y+j*.28],[x+i*2.4,y+j*h/2])}}return o};
  add(m.paint,skin(FRAME_),0,1);add(m.paint,skin([FRAME_[2],FRAME_[2].map(([x,y,z])=>[x*.985,y-.05,z-1.5])]));add(flat_,skin([FRAME_[0].map(([x,y,z])=>[x,y+.02,z-.1]),FRAME_[0].map(([x,y,z],i)=>[x-(i>4?.25:0),y-(i>4?.1:.3),z-1.1])]));
  {const up_=(x,y)=>33.75-(y-37.2)*.6-.0043*x*x,U=new Form([[36,37.2,41.4].map(y=>[0,6,12,18].map(x=>[x,y,x,y,up_(x,y)]))],[0,0,1]),open=y=>along(FRAME_[2].slice(2).map(p=>[p[1],p[0]]),y)+.7,Lw=new Form([[27,34].map(y=>[0,6,12,18.4].map(x=>[x,y,x,y,33.55-.0034*x*x]))],[0,0,1]);
    add(mesh_,[...mesh(U,[38.2,39.25,40.3],1.05,37.85,41.2,open),...[37.75,37.38].flatMap(y=>strut(U,[0,y],[open(y),y],.2,.5))]);add(mesh_,[...mesh(Lw,[27.7,29.06,30.42,31.78,33.14],1.36,27.5,33.7,()=>17.75),...strut(Lw,[0,27.5],[17.85,27.5],.3,.6),...strut(Lw,[17.8,27.4],[17.8,33.8],.25,.6)]);
    add(flat_,[...U.cut([[0,41.3],[12.6,41.3],[14.6,40.3],[17.4,36.8],[0,36.8]],[],-1.5),...Lw.cut([[0,34],[18.2,34],[18.2,27],[0,27]],[],-1.1)]);add(flat_,skin([27,34].map(y=>[-.2,-1.2].map(d=>Lw.at(18.2,y,d)))));for(let i=0;i<7;i++)add(m.iron,Lw.band([[0,28.2+i*.8],[17.5,28.2+i*.8]],[[0,28.36+i*.8],[17.5,28.36+i*.8]],-1.02,-1.02,false))}
  // the bar between them. It bows out in the middle, and it's scooped out at the top to go around the badge
  {const R=[[37.25,35.4,.0103],[36.4,35.85,.0103],[35.2,35.9,.0100],[34.4,35.55,.0098],[33.95,34.9,.0085],[33.7,34.0,.005]],F=new Form([R.map(([y,z,k])=>[0,4,8,12,15.6,18.6].map(x=>[x,y,x,y,z-k*x*x])).reverse()],[0,.2,1]),n=[[0,35.55],[1.3,35.65],[2.5,36.1],[3.4,36.85],[4.0,37.25]],e=[[15.7,37.25],[16.9,36.3],[17.95,35.2],[18.4,34.4],[18.45,33.95],[18.3,33.7]];
    add(m.paint,F.cut([...n,...e,[0,33.7]],[],0),0,1);add(m.paint,[...F.band([...n,...e],[...n,...e],0,-1.3,false),...F.band([[0,33.7],[18.3,33.7]],[[0,33.7],[18.3,33.7]],0,-1,false)])}
  // the badge: three ovals standing on a black dish
  {const N=20,O=(cx,cy,a,b,z)=>Array.from({length:N+1},(_,i)=>{const q=i/N*TAU;return[cx+a*Math.cos(q),cy+b*Math.sin(q),z]}),ring=(y,a,b,t,z,d=.45)=>skin([O(0,y,a-t,b-t,z),O(0,y,a-t,b-t,z+d),O(0,y,a,b,z+d),O(0,y,a,b,z)]);
    add(m.black,skin([O(0,38.2,3.75,2.66,32.4),O(0,38.22,3.7,2.64,33.5),O(0,38.35,3.35,2.4,34.0),O(0,38.5,2.6,1.9,34.05),O(0,38.5,.01,.01,34.05)]),1);add(gloss,[...ring(38.55,2.9,2.1,.42,34),...ring(38.55,.86,1.98,.34,34.02),...ring(39.35,1.9,.8,.32,34.02)],1)}
  // four little red lights, tucked in behind the mesh
  if(got('grille light')){const red=mat('ember','#e0301f',.4,{emissive:'#ff1c0c',emissiveIntensity:.75},{hold:0});red.userData.lit=1.9;for(const x of[7.4,13.2]){put_(m.black,brick(1.9*IN,.9*IN,.5*IN),x,38.85,33.1-.0043*x*x);put_(red,brick(1.5*IN,.5*IN,.2*IN),x,38.85,33.45-.0043*x*x)}}
  /* ---- the chin, all paint: a ledge under the grille that rolls over an edge and tucks back under, with three shallow panels pressed into it ---- */
  {const R=[[27.3,33.7,.0025,18.4],[26.4,34.6,.0028,18.95],[25.2,35.5,.0033,19.7],[24.1,35.95,.0042,19.95],[22.8,36.1,.0062,19.9],[20.8,35.8,.0082,19.85],[19.3,35.25,.0092,19.9],[18.1,34.1,.0082,19.95],[16.7,32.1,.0053,20]],E_=[COVER[0][0],...PROW.slice(0,3).map(r=>r[1])].map(([x,y,z])=>[y,x,z]),F=new Form([R.map(([y,z,k,e])=>[0,.22,.42,.62,.82,.955,1].map((t,i)=>{const x=t*e;return i>5?[x,y,along(E_.map(p=>[p[0],p[1]]),y),y,along(E_.map(p=>[p[0],p[2]]),y)]:[x,y,x,y,z-k*x*x]})).reverse()],[0,.2,1]),
      P0=[[0,20.7],[4.15,20.7],[4.7,20.2],[4.35,17.5],[0,17.5]],P1=[[7.35,20.2],[7.9,20.7],[16.4,20.7],[17.1,20.1],[16.9,17.5],[7.6,17.5]],i0=[[0,20.35],[3.95,20.35],[4.35,20.05],[4.05,17.5],[0,17.5]],i1=[[7.75,20.05],[8.1,20.35],[16.2,20.35],[16.7,19.95],[16.5,17.5],[7.95,17.5]],edge=R.map(r=>[r[3],r[0]]);
    add(m.paint,F.cut([...edge,[0,16.7],...P0.slice().reverse(),[0,27.3]],[P1],0),0,1);add(m.paint,[...F.band(P0,i0,0,-.16,false),...F.cut(i0,[],-.16),...F.band(P1,i1,0,-.16),...F.cut(i1,[],-.16),...F.band(edge,edge,0,-1.1,false)]);
    add(m.black,skin([[[0,16.75,31.6],[8,16.75,31.4],[15,16.75,30.8],[20.3,16.75,29.9]],[[0,16.3,28.5],[8,16.3,28.5],[15,16.3,28.2],[20.5,16.3,27.6]],[[0,16.2,24],[8,16.2,24],[15,16.2,24],[22,16.2,24]]]))}
  /* ---- the rest of the bumper cover. First the side of the grille block, which goes around into the hollow, with a scoop cut out of it next to the fog light ---- */
  {const hi=[[24.5,28.45],[24.72,29.35],[25.2,30.05],[25.85,30.55],[26.9,30.9],[28,31]],lo=[[24.5,28.1],[24.7,27.35],[25.2,26.7],[25.9,26.2],[26.9,25.8],[28,25.5]],lay=l=>l.map(p=>A_.at(...p)),a=A_.at(24.62,28.3,-.03),e1=A_.at(28,30.15,-1.35),e2=A_.at(28,27.15,-1.35);
    add(m.paint,A_.cut([[20,22],[28,22],...lo.slice().reverse(),...hi,[28,37.4],[20,37.4]],[],0),0,1);add(m.paint,[...a,...e1,...e2,...lay(hi)[0],...lay(lo)[0],...a]);
    // the top of it and the bottom both run back to the deepest corner of the wall. That way they're all about as steep as each other, and none of them catches the sun on its own
    const cave=(L,e)=>[[a,L[0],e],...L.slice(1).map((p,i)=>[L[i],p,e])];add(m.paint,cave(lay(lo),e2).flat(2));add(m.paint,cave(lay(hi),e1).flatMap(([p,q,r])=>[...p,...r,...q]));
    // the side of the block, back to the grilles
    const e=PROW.map(r=>r[1]).slice(1).reverse(),c=[19.5,24.2,32.8];add(m.paint,skin([e,[[15.9,37.1,31.4],[17.4,35.2,31.9],[17.85,33.85,32.2],[17.95,32,32.3],[17.95,28.3,32.3],c]]));add(m.black,skin([[PROW[1][1],PROW[0][1],COVER[0][0]],[c,[19.5,21.4,31.4],[19.6,16.9,28.8]]]))}
  // the wall between the block and the fog light, up under the headlamp and back down
  const under_=[[20.9,37.45,30.8],[22.9,37.05,29.7],[25,37.03,28.2],[27,36.88,27.05],[28.2,36.4,26.5],[29.5,35.98,25.85]],slot=[[21.3,37.05,30.35],[23,36.55,29.2],[24.95,36.3,27.6],[26.8,36.05,26.8],[28.2,35.7,26.4],[29.3,35.4,26.15],[30,35,25.85],[30.35,34.2,25.55],[30.45,33.2,25.45],[30.5,31,25.4],[30.5,28.3,25.35],[30.45,26.3,25.45],[29.6,25,25.5],[28,24.45,25.6]],trim_=[[24.93,36.26,27.1],[25.9,35.7,26.75],[26.8,35.05,26.25],[27.55,34.2,25.6],[27.88,33.1,25.45],[27.95,31,25.3],[27.95,28.3,25.2],[27.9,26,25.3],[28,24.5,25.5]];
  // the painted part of it tapers off to nothing under the inside end of the lamp. From there on it's a gray plastic frame around the mesh, with the paint running in behind it
  const lip_g=mat('lip','#3d4043',.82,{},{hold:.3}),wall=[[37.4,36.4,35.3,34.6,33.85,32,30.3].map(y=>A_.at(28,y)).concat([[26.1,28.3,24]]),[slot[0],slot[1],trim_[0],[26.35,35.4,26.5],trim_[3],trim_[4],trim_[5],trim_[6]]];
  add(m.paint,skin(wall.map(r=>r.slice(0,3))));add(flat_,skin(wall.map(r=>r.slice(2,5))));add(lip_g,skin(wall.map(r=>r.slice(4))));add(m.paint,skin([under_,slot.slice(0,6)]));
  /* ---- then the corner, from the edge of the slot the fog light's in back to the wheel, and the crease that runs down out of the slot to a point ---- */
  {const f=[...rim('front').filter(p=>p[0]>0&&p[1]<33.2),...rim('frontLow')].slice(-6),tip=f.at(-1),ok=p=>p[0]>past(p[1]),out=[[25.75,26],[25.7,28.9],[25.72,32.5],[25.85,34.75],[25.84,35.95]],low=COVER[0].map(p=>[p[2],p[1]]).filter(p=>p[0]>tip[0]+.35),mid=COVER[1].slice(0,8).map(p=>[p[2],p[1]]),
      sp=SPLIT.filter(ok),L=tidy([...out.filter(ok),[24.4,36.1],[22.2,36.35],...sp,...f,...low.reverse(),...mid.filter(ok)]);
    add(m.paint,C_.cut(L,[],0),0,1);add(m.paint,C_.band(sp,sp,0,-.6,false));
    // the lip around the slot
    const lip_=[[29.5,35.98,25.85],...out.slice(0,4).reverse().map(p=>C_.at(...p))];add(m.paint,skin([[lip_[0],lip_[0],lip_[1],lip_[1],lip_[2],lip_[2],lip_[3],lip_[4]],slot.slice(5,12).concat([slot[11]])]));
    // the crease
    const T_=[24.6,25.45,26.3,28].map(u=>A_.at(u,22)),D_=[[24.6,0],[25.45,.16],[26.3,.34],[28,.5]].map(([u,d])=>A_.at(u,22,-d).map((q,i)=>i===1?q-d*.5:q)),b=COVER[1];add(m.paint,skin([[...T_,slot[13]],[...D_,slot[13]],b.slice(2,7)]));add(m.paint,skin([[slot[13],slot[12],slot[11]],b.slice(6,9)]));
    // underneath, it tucks back in to the wheel
    const u=[[33,21.9,17.95],[32.5,21.2,17.95],[31.9,20.4,18],[31,19.3,18.1],[30.2,18.2,18.2],[29.2,16.8,18.4],[28.1,15.9,18.7],[26.8,15.85,20.5],[26.1,15.95,23.2],[24.6,16.15,25.9],[22.2,16.3,27.5],[20.5,16.4,28]],w=[[35,22.4,20.2],...COVER[0].slice().reverse()].filter((_,i)=>i!==5).map((p,i)=>[p,u[i]]),k=w.filter(([p])=>p[2]>tip[0]-.05);if(k.length>1)add(m.paint,skin([k.map(q=>q[0]),k.map(([p,q])=>[q[0],q[1],Math.max(q[2],Math.min(p[2]-.2,tip[0]*.9))])]))}
  /* ---- the fog light, its bezel, and the strip of mesh over it ---- */
  {const c=[28.4,28.3,25.55],a=.38,sp=(r,d,q)=>{const x=r*Math.cos(q),y=r*Math.sin(q);return[c[0]+x*Math.cos(a)+d*Math.sin(a),c[1]+y,c[2]-x*Math.sin(a)+d*Math.cos(a)]},turn=(P,n=16)=>skin(P.map(([r,d])=>Array.from({length:n+1},(_,i)=>sp(r,d,i/n*TAU)))),fog=got('fog light')?m.fog??=weather(std('#ffcf33',.35,{emissive:'#ffb000',emissiveIntensity:.45}),{hold:0}):m.lamp;
    if(m.fog){m.fog.userData.lit=1.7;const p=sp(0,.9,0);v.fogs=[1,-1].map(k=>[X(p[0])*k,Y(p[1]),Z(p[2])])}add(lip_g,turn([[2.6,-.9],[2.62,.3],[2.4,.74],[2.0,.86],[1.7,.55]]));add(m.black,turn([[1.72,.6],[1.5,.42]]));add(fog,turn([[1.55,.4],[1.05,.74],[.01,.86]],14));
    // black behind, a gray edge down the inside of it, and the mesh
    const at_=(k,t)=>{const i=Math.min(6,Math.floor(k*7)),f=k*7-i,p=trim_[i].map((q,j)=>lerp(q,trim_[i+1][j],f)),g=slot[i+2+(i>3?1:0)],h=slot[i+3+(i>2?1:0)],r=g.map((q,j)=>lerp(q,h[j],f));return p.map((q,j)=>lerp(q,r[j],t))};
    const ks=[0,1,2,3,4,5,6,7].map(i=>i/7),back=(p,d)=>[p[0]-d*.3,p[1],p[2]-d];add(flat_,skin([[0,.5,1].map(t=>t)].flatMap(ts=>ks.map(k=>ts.map(t=>back(at_(k,t),.45))))));add(lip_g,skin([0,.24].map((t,i)=>ks.map(k=>back(at_(k,t),i*.06)))));{const l=[trim_[7],slot[10],slot[11],slot[12],slot[13],trim_[8]].map(p=>back(p,.4)),c=back([29.2,26.4,25.4],.45);add(flat_,l.flatMap((p,i)=>[...c,...p,...l[(i+1)%6]]));add(lip_g,skin([[trim_[7],trim_[8]],[[28.5,26.1,25.25],[28.55,25,25.4]]]))}add(flat_,skin([.24,.24].map((t,i)=>ks.map(k=>back(at_(k,t),.06+i*.4)))));
    // how far along it is in inches, so all of them come out the same size
    const s_=[0];for(let i=1;i<=28;i++)s_.push(s_[i-1]+Math.hypot(...at_(i/28,.6).map((q,j)=>q-at_((i-1)/28,.6)[j])));const kk=s_.map((q,i)=>[q,i/28]),g=(a,b)=>back(at_(clamp(along(kk,a),0,1),clamp(b,.24,.99)),.3),o=[],W=.115,H=.34,go=(p,q)=>{const x=q[0]-p[0],y=(q[1]-p[1])*2.1,l=.036/Math.hypot(x,y),e=(r,k)=>g(r[0]-y*l*k,r[1]+x*l*k/2.1);if(Math.max(p[0],q[0])<s_[20]&&Math.min(p[1],q[1])<.98&&Math.max(p[1],q[1])>.25)o.push(...skin([1,-1].map(k=>[e(p,k),e(q,k)])))};
    for(let c=0;c<4;c++)for(let r=0;r<17;r++){const a=.25+r*H*1.5,b=.24+(c+(r%2?.5:0))*W*2;go([a-H/2,b+W],[a+H/2,b+W]);go([a+H/2,b+W],[a+H,b]);go([a+H/2,b-W],[a+H,b])}add(mesh_,o)}

  /* ---- tailgate. One piece of metal from the step up to the spoiler, pressed out into a frame around the plate, with the glass let into it ---- */
  const B=form('gate'),H=form('glass'),Q=form('lamp'),U_=form('bar'),
    // three ovals make a Toyota badge. zf: how far back whatever it's stuck to is, by height
    ring=(M,cy,a,b,t,d,zf,n=22)=>{const O=k=>Array.from({length:n+1},(_,i)=>{const q=i/n*TAU;return[(a-k)*Math.cos(q),cy+(b-k)*Math.sin(q)]}),at=(l,e)=>l.map(([x,y])=>[x,y,zf(y)-e]);add(M,skin([at(O(t),0),at(O(t),d),at(O(0),d),at(O(0),0)]),1)};
  {const post=PILLAR.map((r,i)=>i<6?r:[r[0],r[1],S.at(r[2][2],r[2][1])]),E=[[0,25.85],[24.8,25.85],[25.9,26],[26.7,26.4],[27.2,26.95],[27.5,27.7],[27.65,29],[27.7,31.2],[27.75,33.4],[27.72,35.1],[27.65,36.6],[27.5,38],[27.32,41.5],[27.25,44],[27.2,46.5],[27.2,47.5]],
      r0=[[17.1,35.35],[16.95,38.6],[16.85,40.7],[15.5,42.9],[14.4,44.7],[13.8,45.65],[12.85,46.8],[11.3,47.2],[9.1,47.3],[3.4,47.35],[0,47.35]],
      r1=[[14.6,35.4,-150.5],[14.6,38.6,-150.4],[14.5,41.3,-150.3],[13.45,42.55,-150.2],[12.5,43.95,-150.2],[11.75,45,-150.2],[11,45.7,-150.15],[10.25,46.05,-150.1],[9.1,46.15,-150.1],[3.5,46.2,-150.05],[0,46.2,-150.05]];
    add(m.paint,B.cut([...E,[26.2,47.5],[24.3,47.5],[24,48.5],[23.4,49.35],[0,49.35],...r0.slice().reverse(),[0,35.35]],[],0),0,1);add(m.paint,[...B.band(E,E,0,-.9,false),...hem(B,r0,r1)]);
    // the gap all the way around, with something dark behind it
    {const g=E.slice(1).map(p=>B.at(...p,-.75)),o=post.slice(2).map(r=>r[2]);add(m.black,skin([g.map(([x,y,z])=>[x-.7,y,z]),g.map(([x,y,z],i)=>[x+(i>3?1.5:.4),y-(i>3?0:1),z+(i>3?.3:0)])]));add(m.paint,skin([o,o.map(([x,y,z])=>[x-.3,y-.1,z+.8])]));add(m.black,skin([o.map(([x,y,z])=>[x-.6,y-.2,z+.75]),o.map(([x,y,z],i)=>i<4?[x+.4,y+.5,z+1]:S.at(z+.9,y,-.75))]))}
    // the frame around the glass: paint, then gloss black in to a ridge, then a step down to the glass, which rolls down into the gate
    const gx=y=>along(BACK_.map(p=>[p[0],p[1]]),y),y0=50.1;add(m.paint,skin(post),0,1);add(gloss,skin([post.map(r=>r[0]),BLADE,BLADE.map(([,y])=>H.at(gx(Math.max(y,y0)),Math.max(y,y0)))]));
    dark(H.cut([[0,y0],...[y0,54.5,58.3,62.6,65.8].map(y=>[gx(y),y]),[0,65.8]],[],0));add(m.trim,skin([(x)=>[x,49.32,B.at(x,49.3)[2]-.05],x=>[x,49.75,B.at(x,49.3)[2]-.12],x=>[x,50.25,B.at(x,49.3)[2]+.12],x=>H.at(Math.min(x,gx(y0)),50.3)].map(f=>[0,9,14.6,19.9,23.45].map(f))));
    // the hollow the plate sits in
    const pz=y=>lerp(-150.55,-149.15,(y-35.5)/7),f=[[14.4,35.5],[13.2,38.5],[11.7,40.7],[10.2,42.5]].map(([x,y])=>[x,y,pz(y)]);add(m.paint,[...skin([r1.slice(0,4),f]),...skin([f.map(([,y,z])=>[0,y,z]),f]),...skin([[0,14.4,17.1].map(x=>B.at(x,35.35)),[[0,35.5,pz(35.5)],[14.4,35.5,pz(35.5)],r1[0]]])]);
    // the bar over it, and the bump in the middle of that for the badge
    const fz=(x,y)=>lerp(-151.05,-150.9,(y-42.5)/2.85)+.0014*x*x,g0=[[13.2,42.5,-150.3],[12.32,43.9,-150.3],[11.6,44.88,-150.3],[10.9,45.55,-150.25],[10.18,45.88,-150.2],[9.08,45.97,-150.2],[3.5,46.02,-150.15],[0,46.02,-150.15]],g1=[[12.1,42.5],[11.6,43.6],[11.05,44.45],[10.5,44.9],[9.7,45.2],[8.8,45.3],[3,45.35],[0,45.35]].map(([x,y])=>[x,y,fz(x,y)]),dz=y=>-150.15+(y-46.85)*.26,p0=[[3.5,46.15],[3.35,46.9],[3.2,47.5],[2.8,48.25],[1.9,48.75],[0,48.95]].map(([x,y])=>[x,y,dz(y)]);
    add(m.black,skin([[[13.5,42.5,-150.05],...r1.slice(4).map(([x,y,z])=>[x*1.005,y+.03,z+.12])],g0.map(([x,y,z])=>[x*.99,y-.05,z+.3])]));add(m.paint,[...skin([g0,g1,g1.map(([x])=>[x,42.5,fz(x,42.5)])]),...skin([[0,6,12.1,13.35].map((x,i)=>[x,42.5,i>2?-150.2:fz(x,42.5)]),[0,6,12.1,13.35].map(x=>[x,42.5,-149.15])]),...skin([p0,p0.map(([x])=>[x,46.15,dz(46.15)]),p0.map(([x])=>[x,45.35,fz(x,45.35)])])]);add(mat('hump',blend('#'+m.paint.color.getHexString(),'#2a2d30',.42),.5),skin([p0,p0.map(([x,y])=>[x*1.05,y+.1,B.at(x,y)[2]+.1])]));
    ring(gloss,46.85,2.65,1.93,.42,.5,dz);ring(gloss,46.85,.8,1.84,.34,.46,dz);ring(gloss,47.62,1.72,.72,.32,.46,dz);
    // seen from behind, so left is left
    const N=new Form([[42.5,45.35].map(y=>[-12,-6,0,6,12].map(x=>[x,y,x,y,fz(x,y)]))],[0,0,-1]);add(gloss,spell(N,'badge','4RUNNER',[0,44.05],1.5,{d:.2,way:-1,gap:4,wide:15.95/(word('badge','4RUNNER',4).w*.015),thick:1}),1);{const eye=(M,r,l)=>put_(M,put(cyl(r,l,9),0,0,0,PI/2),-8.74,43.95,-151,0,0,0,1);eye(mat('bowl','#555b60',.5,{metalness:.2},{hold:.1}),.0125,.013);eye(gloss,.0085,.018)}
    // the plate, in a black frame
    const N_=new Form([[35.5,41.75].map(y=>[-6.2,6.2].map(x=>[x,y,x,y,lerp(-150.5,-149.3,(y-35.5)/6.25)]))],[0,0,-1]),o=[[-6.2,35.8],[-5.9,35.5],[5.9,35.5],[6.2,35.8],[6.2,41.45],[5.9,41.75],[-5.9,41.75],[-6.2,41.45]],w=[[-5.7,36.2],[5.7,36.2],[5.7,41.2],[-5.7,41.2]];add(m.black,[...N_.cut(o,[w],.55),...N_.band(o,o,.55,0),...N_.band(w,w,.55,.3)],1);tag_(N_,.35,-1,0,38.7,tag)}
  /* ---- spoiler. The middle of it dips between two fins, and the ends come down to meet the body ---- */
  {const J=[[[0,69.6],[8,69.58],[13.9,69.42],[16.5,69.3],[18.1,69.22],[19.7,69.15],[21.4,69.07],[23.3,68.9]].map(([x,y])=>[x,y,-131.4]),
      [[0,69.02,-137.6],[8,69,-137.4],[13.9,68.88,-137],[16.5,68.84,-136.7],[18,68.95,-136.4],[19.5,69.16,-136.1],[21.2,69.08,-135.6],[22.9,68.85,-134.9]],
      [[0,67.75,-142.95],[8,67.75,-142.6],[13.9,67.72,-142],[16.5,67.85,-141.3],[18,68.3,-140.8],[19.5,68.89,-140.2],[21.2,68.87,-138.9],[22.6,68.72,-137.7]],
      [[0,66.95,-145],[8,66.95,-144.5],[13.9,66.93,-143.6],[16.3,66.92,-143.07],[18.5,66.9,-142.6],[20.2,66.88,-142.2],[21.9,66.86,-141.6],[24.4,67,-139.45]],
      [[0,66.3,-145.25],[8,66.3,-144.75],[13.9,66.28,-143.85],[16.3,66.27,-143.32],[18.5,66.25,-142.82],[20.2,66.22,-142.4],[21.9,66.2,-141.75],[24.33,66.45,-139.3]],
      [[0,65.1,-144.4],[8,65.1,-143.95],[13.9,65.1,-143.1],[16.3,65.1,-142.6],[18.5,65.1,-142.1],[20.2,65.1,-141.6],[21.9,65.1,-140.9],[24,65.25,-139]],
      [[0,64.75,-138.3],[8,64.75,-138.2],[13.9,64.75,-137.9],[16.3,64.74,-137.7],[18.5,64.73,-137.4],[20.2,64.72,-137.2],[21.9,64.71,-136.9],[24,64.7,-136.5]]],
      E=[[[23.3,68.9,-131.4],[24.3,67.95,-131.45],[25,67.12,-131.95],[25.6,66.2,-132.8],[26.2,64.95,-133.95]],[J[1][7],[24.05,67.95,-135],[24.75,67.2,-135.3],[25.05,66.4,-135.9],[25.07,65.73,-136.6]],[J[2][7],[23.45,67.95,-138.35],J[3][7],[24.36,66.53,-138.55],[24.36,66.53,-138.55]]];
    add(m.paint,skin(J),0,1);add(m.paint,skin(E),0,1);add(m.paint,skin([[J[5][7],J[4][7],[24.36,66.53,-138.55],[25.07,65.73,-136.6],[26.2,64.95,-133.95]],[J[6][7],J[6][7],[24.4,64.7,-136.2],[25.2,64.7,-135.6],[26.15,64.9,-134]]]));
    // the brake light in the lip of it
    const l=(x,y,d)=>[x,y,lerp(-145.2,-144.7,(66.7-y)/.9)+.0062*x*x-d];add(m.black,skin([66.85,65.62].map(y=>[0,2.7,5.5].map(x=>l(x,y,-.03)))));add(mat('pale','#c6cac8',.4,{metalness:.15}),skin([66.7,65.8].map(y=>[0,2.7,5.3].map(x=>l(x,y,.12)))));add(m.tail,skin([66.4,66.1].map(y=>[0,2.7,5.1].map(x=>l(x,y,.2)))))}
  /* ---- tail lamps. A black edge that's thick across the top, then clear over chrome with the signal in it, a pale bar under that, a smoked block with upright lines, a clear strip, and red down the outside edge and along the bottom ---- */
  {const L=inset(LAMP,.06),pale=mat('pale','#c6cac8',.4,{metalness:.15}),smoke=mat('smoke','#3d4144',.3,{metalness:.2}),lines=(M,l,d,w=.12)=>{for(const[a,b]of l){const x=b[0]-a[0],y=b[1]-a[1],n=Math.hypot(x,y)/w;add(M,Q.band([a,b],[[a[0]-y/n,a[1]+x/n],[b[0]-y/n,b[1]+x/n]],d,d,false))}};
    add(gloss,[...Q.cut(L,[BOWL],.05),...Q.band(L,L,.05,-1),...Q.band(BOWL,BOWL,.05,-.75),...Q.cut(BOWL,[],-.75)]);
    add(chrome,Q.cut([[28.05,44.95],[28.05,48.42],[37.95,48.42],[41.85,48.12],[42.42,47.7],[42.38,45.65],[42.05,45.2],[38.5,45.5]],[],-.5));lines(m.steel,[45.9,46.7,47.5].map(y=>[[42.1,y+.1],[35.9,y]]),-.44);lines(m.steel,[28.7,29.4,30.1,30.8,31.5].map(u=>[[u,45.3],[u,48.2]]),-.42,.2);
    add(m.steel,Q.cut([[32,45.35],[35.4,45.45],[35.4,48],[32,48]],[],-.44));add(m.amber,Q.cut([[33.05,45.75],[34.65,45.75],[34.95,46.3],[34.95,47.1],[34.5,47.5],[33.2,47.5],[32.75,47.1],[32.75,46.3]],[],-.4));lines(chrome,[32.3,33.1,33.9,34.7,35.4].map(u=>[[u,45.4],[u,47.95]]),-.34,.2);
    add(pale,Q.cut([[28.05,44.35],[28.05,45.05],[38.5,45.5],[42.05,45.15],[41.3,44.6],[38.9,44.5],[37.6,44.42]],[],-.28));
    add(smoke,Q.cut([[28.05,41.95],[28.05,44.28],[37.5,44.36],[36.7,43.3],[35.9,42.6],[35,42.4]],[],-.5));lines(m.steel,[28.7,29.9,31.1,32.3,33.5,34.7,35.7].map(u=>[[u,42.5],[u,44.1]]),-.44);
    add(m.steel,Q.cut([[28.05,40.2],[28.05,41.8],[33.4,41.8],[34.2,41.5],[34,40.9],[33.2,40.6]],[],-.5));lines(chrome,[40.6,41,41.4].map(y=>[[28.1,y],[33.6,y]]),-.44,.1);
    add(m.tail,Q.cut([[28.05,38.85],[28.05,40.02],[34,40.45],[34.8,40.62],[35.7,41.3],[37.5,42.9],[38.7,44.1],[39.25,44.32],[41.05,44.28],[40.15,43.25],[38.4,41.45],[36.9,40.25],[35.4,39.45],[34.3,39.15]],[],-.3));lines(m.black,[[[36.2,41.1],[37,40.35]],[[38.1,42.8],[39,42.1]]],-.26,.07);add(m.glass,Q.cut(BOWL,[],-.02))}
  /* ---- back bumper. The painted cover comes up around the corner to the lamp. There's a flat place pressed into the side of it, ahead of the corner, and everything below that stands out a little and rolls under ---- */
  {const f=[...rim('rear').slice(-1),...rim('rearLow')],fz_=y=>along(f.map(p=>[p[1],p[0]]),y)+.45,low=[[-137.2,22.6],[-141.7,23.45],[-144.3,23.95]],z0=Math.min(fz_(21.6),-131.3),at_=([z,y],d)=>S.at(z,y,d);
    add(m.paint,S.cut(tidy([[fz_(33.85),33.85],...SKIRT.slice().reverse().map(([z,y],i)=>[z-(i>1?.02:0),y-(i>1?0:.02)]),...ELBOW.map(([,y,z])=>[z,y]),...low.slice().reverse(),[z0,21.55],...f.filter(p=>p[1]<33.5&&p[1]>22).map(p=>[p[0]+.45,p[1]]).reverse()]),[],0),0,1);add(m.black,S.band(SKIRT.map(([z,y])=>[z,y]),SKIRT.map(([z,y],i)=>[z+(i<4?.5:.2),y+(i<4?0:.5)]),-.6,-.6,false));
    // below that. Rows: the edge of the flat place, the top of the part that stands out, where it rolls under, and the bottom
    const a=[[z0,21.55],...low].map(p=>at_(p,0)).concat([[34.1,24.5,-144.9],[34.1,26,-145.4],[34.25,27.4,-145.75]]),b=[[z0,21.4],...low.map(([z,y])=>[z,y-.15])].map(p=>at_(p,.4)).concat([[34.3,24.75,-145.35],[34.15,26.1,-145.95],[33.66,27.27,-146.05],BAR[0][0]]),
      c=[[34.95,19.3,-134.2],[34.95,19.6,-137.4],[34.65,20.7,-141.7],[34.3,21.3,-144.4],[34,21.6,-145.5],[33.7,21.95,-146.4],[33.35,22.2,-147.1],BAR[2][0]],d=[[32.7,15.8,-129.8],[31.2,16.85,-135.4],[30.85,17.8,-139.5],[30.7,18.2,-141.8],[30.6,18.35,-143],[30.55,18.45,-144.2],[30.5,18.5,-145.2],BAR[3][0]];
    add(m.paint,skin([a,b.slice(0,7)]));add(m.paint,skin([b,c]),0,1);add(m.paint,skin([c,d]));
    // around the back of the corner, down to the step on top of it
    {const q=[[33.9,38.43,-144.95],[33.85,34.98,-146.5],[33.66,27.27,-146.05]];add(m.paint,[...skin([[[28,37.98,-148.05],[30.4,37.98,-147.45],[32.9,38.08,-146.1],q[0]],[[28.05,35.05,-149.3],[30.4,35.05,-148.55],[32.75,35.02,-147.2],q[1]],[[27.9,27.27,-148.75],[30.25,27.27,-148],[32.55,27.27,-146.68],q[2]]]),...skin([[0,.2,.45,.75,1].map(t=>q[0].map((v,i)=>lerp(v,q[1][i],t))),ELBOW.slice(0,5).map(p=>S.at(p[2],p[1]))]),...skin([[q[1],q[2]],[S.at(-146,34.9),S.at(-145.75,27.4)]])],0,1)}
    add(m.paint,skin([[[33.66,27.27,-146.05],[32.55,27.27,-146.68],[30.25,27.27,-148],[27.9,27.27,-148.75]],BAR[0].slice(0,4)]));add(m.paint,skin([[[28,37.98,-148.05],[28.05,35.05,-149.3],[27.9,27.27,-148.75]],[[28,37.98,-147.2],[28.05,35.05,-148.4],[27.9,27.27,-147.9]]]));
    // the bar across the bottom, with a flat spot either side of the hitch, and an opening for it
    const n=[[17.25,18.22],[17.2,19.1],[17,21.3],[8.4,20.95],[8.2,19.6],[8.1,18.22]],h=[[7.2,18.22],[7.1,20],[6.5,22.3],[5.9,22.65],[0,22.65]],h1=[[4.7,18.6,-150.6],[4.6,19.6,-152],[4.2,20.6,-152.4],[3.7,20.9,-152.4],[0,20.9,-152.45]],xy=l=>l.map(p=>[p[0],p[1]]);
    add(m.paint,U_.cut([...xy(BAR[0]).reverse(),...xy([BAR[1][0],BAR[2][0]]),...xy(BAR[3].slice(0,9)),...n,...h],[],0),0,1);add(m.paint,[...skin([[n[1],n[2],n[3],n[4]].map(p=>U_.at(...p)),[[17.1,18.25,-150.75],[17,21.3,-153.25],[8.4,20.95,-153.25],[8.15,18.25,-150.9]]]),...skin([[[17,21.3,-153.25],[8.4,20.95,-153.25]],[[17.1,18.25,-150.75],[8.15,18.25,-150.9]]])]);
    add(m.paint,hem(U_,h,h1));add(m.black,skin([h1,h1.map(([x,y,z])=>[x,y+.3,z+3.4])]));add(m.black,U_.band(h,h.map(([x,y])=>[x+(x>5?.11:0),y+(y>22?.11:0)]),.03,.03,false));
    // the step: a rubber pad set down into the top of it, with a pattern you can feel through your boots
    const pad=[[0,-152.5],[12.3,-152.2],[19.5,-152],[23.3,-150.55],[23.75,-150],[24.4,-148]],front=[[23.75,-150],[23.3,-150.55],[19.5,-152],[12.3,-152.2],[8,-152.32],[0,-152.5]].map(([x,z])=>[x,24.42,z]);
    add(m.paint,skin([[BAR[0][6],BAR[0][7],BAR[0][8],BAR[0][9],BAR[0][10],BAR[0][11]],front]));add(m.paint,skin([BAR[0].slice(3,7),[[27.9,27.27,-148.75],[27.5,26.1,-148.2],[26.2,25,-148],[24.4,24.5,-148]],[[27.9,27.27,-147.8],[27.5,26.1,-147.5],[26.2,25,-147.2],[24.4,24.5,-147.2]]]));add(m.paint,skin([[BAR[0][6],BAR[0][6]],[[24.4,24.5,-148],front[0]]]));
    const G=new Form([[-152.7,-146].map(z=>[-25,25].map(x=>[x,z,x,24.6,z]))],[0,1,0]),all=[...pad,[24.6,-146.5],[0,-146.5]];add(m.trim,G.cut(all,[],0));add(m.black,G.band(pad,pad,0,-.4,false));
    const cord=l=>add(m.iron,l.slice(1).flatMap((q,i)=>{const p=l[i],x=q[0]-p[0],z=q[1]-p[1],k=.07/Math.hypot(x,z),e=(a,s,y)=>[a[0]-z*k*s,24.6+y,a[1]+x*k*s];return skin([1,.4,-.4,-1].map(s=>[e(p,s,Math.abs(s)<1?.09:0),e(q,s,Math.abs(s)<1?.09:0)]))}));
    for(const x of[0,9.2]){cord([[x+4.4,-151.5],[x+5.8,-151.4],[x+5.4,-149.4],[x+6.6,-148.2],[x+8.4,-147.9]]);cord([[x+2.1,-147.4],[x+2.9,-150.9],[x+3.9,-151],[x+3.6,-149.9],[x+2.4,-148.2],[x+.9,-147.9]]);cord([[x+4.3,-151],[x+4.9,-149.8],[x+5.6,-149.4],[x+7.4,-149.4],[x+8,-150.2],[x+7.9,-151.2]])}cord([[19.6,-150.8],[20,-148.4],[20.8,-148.1],[20.9,-150.3],[19.6,-150.8]]);cord([[21.8,-149.8],[21.6,-147.6],[22.8,-147.4],[23,-149.4],[21.8,-149.8]]);
    // underneath
    add(m.black,skin([d.slice().reverse().concat().map(p=>p),d.slice().reverse().map(([x,y,z])=>[x-3,y+3.5,z+(z<-140?5:0)])]));add(m.black,skin([BAR[3].slice(0,10),BAR[3].slice(0,10).map(([x,y,z])=>[x*.94,y+3.4,z+5.4])]))}
  /* ---- on the side: where the gas goes in, on the driver's side, and the badge ---- */
  {const o=[[-122.3,43.8],[-123.4,44.3],[-125.8,44.7],[-127.5,44.7],[-128.6,44.35],[-129.1,43.6],[-129.35,42.4],[-129.3,40.6],[-129,39.1],[-128.5,38.1],[-127.6,37.75],[-123.5,37.7],[-122.1,38.3],[-121.65,39.55],[-121.75,42.9]];if(big<1.12){add(m.black,S.band(inset(o,.06),inset(o,-.06),.03,.03),1);add(mat('shade','#5b5d5f',.7),S.cut([[-128.35,41.8],[-129.25,42.35],[-129.25,40.9],[-128.3,41.25]],[],.025),1)}}

  /* ---- mirrors: a painted cap over a black shell that comes to a point, with the turn signal wrapped around the end of it, on a black arm ---- */
  // slices from the door out, each [x, bottom, where the cap stops, top, how far forward the front of it comes]
  {const cuts=[[34.2,49,50,53.8,-26.9],[35.2,48.3,50.7,54.5,-26.2],[37,48.05,51.55,54.75,-26.2],[39.4,48.25,52.05,54.6,-27.4],[41.4,48.65,52.25,54.1,-29],[42.7,49.4,52.35,53.45,-30.7],[43.35,50.5,52.25,52.7,-32.1]],b_=-33,
      top=cuts.map(([x,b,c,t,f])=>[[x,t-.5,b_],[x,t,b_+.9],[x,t-.25,lerp(b_,f,.62)],[x,lerp(t,c,.5),lerp(b_,f,.93)],[x,c,f]]),low=cuts.map(([x,b,c,t,f])=>[[x,c-.02,f-.28],[x,lerp(c,b,.5),lerp(f,b_,.07)],[x,b+.3,lerp(f,b_,.3)],[x,b,lerp(f,b_,.6)],[x,b+.12,b_+.5],[x,b+.55,b_]]);
    add(m.paint,skin(top),0,1);add(flat_,[...skin(low),...skin([top.map(r=>r[4]),low.map(r=>r[0])])]);
    for(const i of[0,6]){const r=[...top[i],...low[i]],c=[cuts[i][0],lerp(cuts[i][1],cuts[i][3],.5),-31];add(i?m.paint:flat_,r.flatMap((p,j)=>j?[...c,...r[j-1],...p]:[]))}
    // the glass, set back a little inside a black edge
    {const r=top.map((q,i)=>[q[0],low[i][5]]),g=cuts.map(([x,b,c,t])=>{const k=clamp(x,34.8,42.6),e=k>41.5?.35:0;return[[k,t-1-e,b_+.35],[k,b+1.05+e,b_+.35]]});add(m.steel,skin(g));for(const k of[0,1])add(flat_,skin([r.map(q=>q[k]),g.map(q=>q[k])]));for(const i of[0,6])add(flat_,skin([r[i],g[i]]))}
    // the signal: a clear blade that gets taller as it goes around the end
    {const w=[[40.3,51.0,.05,-28.55],[41.4,51.3,.32,-29.45],[42.7,51.55,.6,-31.05],[43.42,51.6,.8,-32.3],[43.4,51.55,.75,-32.95]];add(mat('lens_','#dce1e2',.25),skin([w.map(([x,y,h,z])=>[x+.1,y,z+.24]),w.map(([x,y,h,z])=>[x+.12,y-h*.5,z+.3]),w.map(([x,y,h,z])=>[x+.08,y-h,z+.2])]))}
    add(flat_,skin([[33,34.6,36.9].map((x,i)=>[x,[49.6,49.75,50.1][i],[-24.7,-25.1,-26.5][i]]),[33,34.6,36.9].map((x,i)=>[x,[47.5,47.6,48.1][i],[-24.4,-24.9,-26.7][i]]),[33,34.6,36.9].map((x,i)=>[x,[47.4,47.5,48][i],[-28.5,-29.2,-31.2][i]]),[33,34.6,36.9].map((x,i)=>[x,[49.5,49.7,50][i],[-28.9,-29.6,-31.5][i]]),[33,34.6,36.9].map((x,i)=>[x,[49.6,49.75,50.1][i],[-24.7,-25.1,-26.5][i]])]))}
  /* ---- wipers, lying along the bottom of the glass, and a fin for the radio ---- */
  {const g=(x,t,d=.55)=>{const r=off(G(t),d),a=Math.abs(x);let i=1;while(i<4&&r[i][0]<a)i++;const k=(a-r[i-1][0])/(r[i][0]-r[i-1][0]);return at([Math.sign(x)*lerp(r[i-1][0],r[i][0],k)||0,lerp(r[i-1][1],r[i][1],k),lerp(r[i-1][2],r[i][2],k)])};
    for(const[a,b,p]of[[25.5,1.5,14.5],[-1.5,-21.5,-11.5]]){K.add(m.black,pipe([g(a,.035),g((a+b)/2,.05),g(b,.075)],.0075,4));K.add(m.black,pipe([g(p-5,-.035,.2),g(p-1,.02,1),g((a+b)/2,.055,.9)],.0085,5));K.add(m.black,put(cyl(.017,.02,8),0,0,0),...g(p-5,-.035,.2))}
    K.add(m.paint,panel([[.068,0],[-.045,0],[-.052,.012],[-.036,.040],[-.024,.042],[.02,.016]],.018,.005),0,Y(topY(-121)+.38),Z(-121))}
  /* ---- what's under it. Liners in the wheel openings, a floor, a firewall, and what hangs down where you can see it ---- */
  const A=P.axles,a0=A[0],a1=A.at(-1),pz=l=>l.map(([z,y])=>[Z(z),Y(y)]),fo=pz(hole('front','frontLow').reverse()),ro=pz(hole('door','rear','rearLow')),wf=clamp(v.rx-.035,.34,v.wall(a0)),wr=v.wall(a1);
  // the front wall stands behind the frame, so the shocks and springs are out in the open. The liner starts a hair farther from the wheel than the flare's inside edge does, so it's always behind it and never pokes through
  const out=(l,c)=>l.map(([z,y])=>{const a=z-c,b=y-v.yA,r=Math.hypot(a,b);return[z+a/r*.0075,y+b/r*.0075]});
  {const r=railOf(v);v.liner(out(fo,zf),X(34.6),wf,z=>Math.min(v.ry(z)+r.up+r.h/2-.03,z>zf-.28?9:v.yr+.02),m.black)}v.liner(out(ro,zl),X(34.6),wr,z=>v.yr+.02,m.black);
  {const cf=Math.max(Y(28.5),v.yr+.055+v.kick.at(-1)+.035),step=Math.min(zl+.34,ro[0][0]-.02),w=X(34.2),fw=zf-.64;v.lid=q=>q.z<(zf+zl)/2?cf-.055:9;v.hole=[ro,wr+.005];v.W=X(34.6);
    v.floor(step+.02,Z(-133),cf,X(33.5),m.frame,0);add(m.frame,skin([[-132.9,33.5],[-138,32.8],[-142,31.6],[-145.4,27.5]].map(([z,x])=>[-x,0,x].map(q=>[q,up(cf+.02),z]))),1);v.floor(fw+.03,step,v.yr+.05,w,m.frame,0);v.cargo=cf+.02;K.add(m.frame,chunk(wr*2,cf-v.yr-.03,.03,.006),0,(cf+v.yr)/2+.02,step);
    add(m.frame,skin([[17.6,34.2],[44,34.2],[47.7,33],[48.6,29]].map(([y,x])=>[-x,0,x].map(q=>[q,y,(fw-zf)/IN]))),1);v.toes(fw,X(33.6));
    // the back of the body under the gate, and trim on the walls either side of what you're hauling
    add(m.frame,skin([[up(cf+.02),-146.9],[19.5,-146.9]].map(([y,z])=>[-30,0,30].map(x=>[x,y,z+Math.abs(x)*.055]))),1);add(m.trim,skin([[up(v.cargo),31.6],[47.6,31.3],[50.9,30.2]].map(([y,x])=>[-106.5,-118,-129,-138,-144.6].map(z=>[x-along([[-144.6,4.8],[-138,2.4],[-129,0]],z),y,z]))))}
  /* ---- skid plates, and the receiver ---- */
  {const sk=(L,M)=>add(M,skin(L.map(([z,y,w])=>[-w,-w*.86,w*.86,w].map((x,i)=>[x,y+(i%3?0:.9),z]))),1);sk([[29.5,16.4,19],[22,14.9,17],[9,13.3,14],[-7,13.2,13]],m.iron);for(const z of[26,12,-3])for(const s of[1,-1])put_(m.black,put(cyl(.012,.008,6),0,0,0),s*9,along([[29.5,16.3],[22,14.8],[9,13.2],[-7,13.1]],z),z,0,0,0,1);
    const r=(x,q,z)=>[X(x),q,Z(z)];K.deep=true;K.add(m.black,pipe([r(-20,Y(20.6),-141),r(-19,Y(20.4),-145),r(19,Y(20.4),-145),r(20,Y(20.6),-141)],.030,6));K.deep=false;const t=.032,u=.026,zb=Z(-154.4),zi=Z(-146),cy=Math.min(Y(17.6),v.rb+.02);for(const[a,b,w,h]of[[0,t-.004,t*2,.008],[0,-t+.004,t*2,.008],[t-.004,0,.008,t*2],[-t+.004,0,.008,t*2]])K.add(m.black,chunk(w,h,zi-zb,.002),a,cy+b,(zb+zi)/2);K.add(m.frame,chunk(u*2,u*2,.01,.002),0,cy,zi-.01);/* two plates up to the tube it's welded under */for(const s of[1,-1])K.add(m.black,chunk(.010,Y(20.4)-cy+.03,.085,.002),s*(t+.004),(Y(20.4)+cy)/2,zi-.022);K.add(m.black,chunk(t*2+.02,t*2+.02,.018,.003),0,cy,zb+.009);for(const s of[1,-1])K.add(m.black,pipe([[s*.036,cy-.020,zb+.09],[s*.085,cy-.055,zb+.065],[s*.12,cy-.055,zb+.09],[s*.12,cy-.025,zb+.13]],.007,5));/* a trailer goes on this one (hitch.js) */v.own_={at:[cy,zb],up:[Y(20.4),Z(-145)],loops:[1,-1].map(s=>[s*.1025,cy-.055,zb+.0775])};
    // the ball mount in it: a square bar with some rust on it, a drop, the ball, and a bent pin through the lot. It's a piece by itself, because it comes out when a trailer brings one that sets it level
    if(got('ball mount')&&!v.has('basket')){const K=v.mountK=new Kit(v.K.lo,v.K.hi),rust=mat('rusty','#4b413a',.85),q=(y,z)=>[0,cy+(y-17.6)*IN,zb+(z+154.4)*IN],b=(M,g,y,z)=>K.add(M,g,...q(y,z));b(rust,chunk(2*IN,2*IN,6*IN,.003),17.6+1.2-.9,-157);b(rust,chunk(2.1*IN,3.6*IN,.6*IN,.003),17.2,-160.2);b(rust,chunk(2.7*IN,.7*IN,3.6*IN,.006),15.95,-161.7);
      b(chrome,blob(1.02*IN,2),18.5,-162.4);b(chrome,cyl(.62*IN,1*IN,10,.5*IN),17.3,-162.4);b(chrome,cyl(1*IN,.45*IN,12),16.5,-162.4);b(chrome,cyl(.72*IN,.7*IN,6),15.2,-162.4);
      const g=(x,y,z)=>[x*IN,...q(y,z).slice(1)];K.add(m.steel,pipe([g(2.6,17.7,-153.6),g(-2.2,17.7,-153.6),g(-2.5,18.6,-153.9),g(-2.4,20,-155.2),g(2.1,20,-156.4),g(2.3,19.2,-156.7)],.0072,6));K.add(m.steel,pipe([g(2.3,18.6,-153.6),g(2.35,16.8,-153.6),g(2.2,14.2,-154.1)],.003,4))}}
  v.horns(Y(22),Z(30));v.horns(v.rb,Z(-149),false);v.radFront(Z(28.5),Y(41.2));
  // where the inside goes. The rest of that's in the cab, further down
  v.glassAt={yb:Y(48.6),zw0:Z(-17.5),zw1:Z(-35.2),zr1:Z(-136),zr0:Z(-145),x0:X(33),x1:X(24.4)};v.dw=X(33.1)*2;v.sx=X(14.9);v.wheelAndDash(zf-.73,v.yr+.10,Y(47.6));v.seats(Z(-66.4)+.31,v.yr+.12);v.bench(Z(-83.5),v.yr+.24,Math.min(X(52),wr*2-.05),v.yr+.07);Object.assign(v.den,{doors:[[Z(-22.4),Z(-66.3)],[Z(-66.3),Z(-104)]],post:Z(-66.4)});
  // what covers the inside of the posts, the tops of the doors, and the shelf between the glass and the dash
  {const lin=m.in_liner??=weather(std('#bcbab4',.96),{low:P.rock-.12,high:P.rock+.45,hold:.10,fade:0}),post=[[-21.5,51.0],[-24.7,54.7],[-28.6,59.2],[-32.6,62.8],[-36.6,65.0],[-41.5,66.3]],edge=[...[.10,.31,.59,.82].map(t=>off([G(t)[4]],1.0)[0]),[24.4,64.4,-36.2],[23.4,64.9,-40.5]];
    add(lin,skin(post.map(([z,y],i)=>[[edge[i][0]-.9,edge[i][1],edge[i][2]],S.at(z,y,-1.5),S.at(z-1.9,y-2.1,-1.25)])));
    for(const[z1,z0,y0]of[[-64,-68.6,18.4],[-101.6,-106.5,hole('door').at(-1)[1]+.6]])add(m.trim,skin([y0,(y0+48.4)/2,48.4].map(y=>[[33.2,y,z1],[33.2,y,z0]])));add(m.trim,skin([-23.4,-45,-65.8,-84,-102.6].map(z=>[[32.2,47.35,z],[32.9,48.15,z],S.at(z,belt(z)+.75,-.95)])));
    add(m.trim,skin([[0,12,20,25.5,28,30.6].map((x,i)=>[x,[48.0,48.15,48.55,49.05,49.4,49.7][i]-.1,[-13.9,-14.5,-15.9,-17.4,-18.3,-19.4][i]]),[0,12,20,25.5,29,32.6].map(x=>[x,47.35,-23.2])]))}
  // and the back end of it. You only see this from the seat, so it goes in with the rest of the cab
  v.lining=C=>{const c=C.c,put=(M,l)=>C.add(M,geo(both(l))),yt=up(v.yt-.070);
    put(c.door,B.cut([[0,48.2],[26.9,48.2],[26.9,28],[0,28]],[],-2.6));put(c.pad,B.band([[0,49],[25.5,49]],[[0,47.3],[26.9,47.3]],-1.3,-2.9,false));put(c.trim,B.cut([[0,45],[9,45],[8.2,42.6],[0,42.6]],[],-2.75));put(c.trim,Q.cut([[27.4,38.1],[27.4,49.3],[43.5,49.3],[43.5,38.1]],[],-2.2));put(c.trim,S.cut([[-104.8,48.7],[-137,48.7],[-137,37],[-104.8,40]],[],-2.4));
    put(c.liner,S.cut([[-95.2,67.6],[-131.2,67.8],[-133.6,64.9],[-136.5,60.7],[-139.5,56.1],[-141.6,50.4],[-103.6,49.9]],[inset(PANE.quarter,-.05)],-1.3));put(c.liner,skin(PILLAR.map((r,i)=>[[BLADE[i][0]+.2,BLADE[i][1],BLADE[i][2]+1.6],[r[1][0]-.6,r[1][1],r[1][2]+2.2],[r[2][0]-1.6,r[2][1],r[2][2]+2]])));
    put(c.liner,skin([[0,8,16,24].map(x=>[x,yt-(x>20?.8:0),-131.4]),[0,.4,.75,1.05].map(k=>H.at(k*20.8,64.9,-.9))]))};
  /* ---------- what Corin put on it ---------- */
  // all of this came off photos of the very truck it's named after
  /* ---- the roof. Silver rails with a cap on each end and daylight under them, and two black bars across ---- */
  {const silver=mat('silver','#a3a7a9',.42);fin_(silver,[[-64.3,68.2],[-64.3,69],[-66.2,70.25],[-68.7,70.9],[-75.7,70.9],[-75.3,70],[-73.7,69.5],[-73,68.4]],20.4,2.4,.4);fin_(silver,[[-118.6,68.8],[-119.5,71],[-127.2,71],[-128.5,70.2],[-129.1,69],[-129.1,68.6]],20.4,2.4,.4);fin_(silver,[[-75,69.9],[-75,71],[-119.6,71],[-119.2,69.9]],20.6,1.7,.3);
    if(rack||tent)for(const z0 of[-78.3,-104.8]){K.add(m.black,panel([[1.3,72.3],[.8,72.75],[-.2,72.9],[-1.2,72.65],[-1.7,72.25],[-1.1,72],[.8,71.95]].map(([z,y])=>[Z(z0+z),Y(y)]),X(20)*2,.001),0,0,0);fin_(m.black,[[2,69.7],[1.4,70.8],[.8,72.1],[.2,72.8],[-2.2,72.8],[-2.9,72.1],[-2.4,70.8],[-1.8,69.7]].map(([z,y])=>[z0+z,y]),20.7,2.9,.4)}}

  /* ---- the tent: a TOPOAK, folded shut. Aluminum planks around the sides, corners cut off at a slant, and a lid with a beveled edge ---- */
  if(tent){const w=22.7,f=-52.7,b=-129.9,shell=m.shell??=weather(std('#34373a',.55),{low:P.rock,high:P.rock+1,hold:.3,fade:.3,top:1}),
      // the corners of it, d in from the outside: how far across, front and back, and how much the slant takes off
      in_=d=>[w-d,f-d,b+d,Math.max(.12,1.64-d*.586)],hoop=(y,d)=>{const[p,F,R,q]=in_(d);return[[p,y,F-q],[p,y,R+q],[p-q,y,R],[q-p,y,R],[-p,y,R+q],[-p,y,F-q],[q-p,y,F],[p-q,y,F],[p,y,F-q]]},wall=(M,L)=>add(M,skin(L.map(([y,d])=>hoop(y,d))),1),lidOf=(M,y,d)=>{const h=hoop(y,d);add(M,h.slice(2,8).flatMap((p,i,l)=>i?[...h[0],...h[i+1],...p]:[...h[0],...h[1],...p]),1)};
    // black behind all the lines, then the lip around the bottom, four planks, and the lid
    wall(m.black,[[73.5,1.5],[74.5,.3],[82.6,.3]]);lidOf(m.black,73.5,1.5);wall(shell,[[73.42,1.3],[73.5,.45],[73.85,-.05],[74.35,-.12],[74.62,.08]]);
    const planks=[[74.84,76.52],[76.66,78.46],[78.56,78.9],[78.98,82.08]];for(const[y0,y1]of planks)wall(shell,[[y0,.25],[y0,0],[y1-.26,0],[y1,.22]]);
    wall(shell,[[82.28,.25],[82.28,0],[82.9,0],[84.3,1.5],[84.3,4.6]]);wall(m.black,[[84.27,4.55],[84.27,4.8]]);lidOf(shell,84.31,4.76);
    // the corners are castings, a hair prouder than the planks
    for(const s of[1,-1])for(const e of[1,-1]){const c=(y,d)=>{const[p,F,R,q]=in_(d),z=e>0?F:R;return[[p,y,z-e*(q+2.5)],[p,y,z-e*q],[p-q,y,z],[p-q-1.3,y,z]].map(([x,y,z])=>[s*x,y,z])},o=[];for(const[y0,y1]of planks)o.push(...skin([c(y0,-.05),c(y1-.26,-.05)]));add(m.shell2??=weather(std('#3c4043',.5),{low:P.rock,high:P.rock+1,hold:.3,fade:.3,top:1}),[...o,...skin([c(82.28,-.05),c(82.9,-.05),c(84.34,1.48),c(84.34,4.5)])],1)}
    // aluminum channel it's bolted down with
    for(const s of[1,-1])K.add(m.steel,chunk(1.5*IN,.6*IN,74*IN,.002),s*X(14.5),Y(73.15),Z(-91));
    // two latches down each side, with a lock in them and a pin through each corner
    for(const z of[-113.1,-68.3])for(const s of[1,-1]){const g=(M,q,y,d,k=0)=>K.add(M,inch(q.translate(k,0,d)).rotateY(s*PI/2),s*X(w),Y(y),Z(z));g(m.black,chunk(3,3.5,1.2,.14),74.75,.5);g(m.black,chunk(2.5,2.4,.8,.1),77.25,.3);g(chrome,knob(.56,.16,10),75.4,1.16);g(m.black,knob(.3,.06,6),75.4,1.26);for(const k of[1,-1])for(const[y,d]of[[73.5,.65],[76.35,.75]])g(chrome,cyl(.2,.22,6).rotateZ(PI/2),y,d,k*1.6)}
    // a grab bar on the driver's side
    K.add(m.black,chunk(1.1*IN,.8*IN,10*IN,.004),X(w+.75),Y(76.3),Z(-90.5));K.add(m.black,chunk(1.5*IN,1.5*IN,1.7*IN,.004),X(w+.7),Y(76.35),Z(-95));K.add(m.steel,brick(.1*IN,.4*IN,.4*IN),X(w+1.5),Y(76.35),Z(-95));
    // whose it is, on the back and on the front
    for(const[z,way]of[[b-.07,-1],[f+.07,1]]){const N=new Form([[79,82].map(y=>[-5,5].map(x=>[x,y,x,y,z]))],[0,0,way]),q=l=>l.map(([x,y])=>[way*(x-3.7),y]),ink=mat('chalk','#e6e8e6',.6);add(gloss,N.cut(q([[0,79.2],[7.4,79.2],[7.4,81.6],[0,81.6]]),[],0),1);
      add(ink,[...N.cut(q([[.5,79.75],[.95,80.55],[1.3,81.1],[1.55,80.85],[1.75,81],[2.1,80.5],[2.75,79.75],[2,80.25],[1.75,80.05],[1.45,80.45],[1.15,79.75]]),[],.03),...N.cut(q([[.35,80.85],[1.2,81.12],[1.05,80.85]]),[],.03),...N.cut(q([[1.75,81.12],[2.65,81.05],[1.95,80.92]]),[],.03),...spell(N,'heavy','TOPOAK',[way*(4.8-3.7),80.55],.72,{d:.03,way,gap:9,wide:.96}),...N.cut(q([[2.55,79.86],[7.05,79.86],[7.05,80],[2.55,80]]),[],.03)],1)}}

  /* ---- Hooke Road's plates over the back windows. Each one hangs off the rail, about an inch off the glass, and it's slotted all over so you can strap things to it. on(s, z, y): a spot on one, with x to your right when you're looking at it, y up it, and z out toward you ---- */
  const lean_=Math.atan(LEAN),PX=(y,z)=>lean(y)+.95+.018*(z+104),on=(s,z,y,n=0)=>{const c=Math.cos(lean_),k=Math.sin(lean_);return new T.Matrix4().makeBasis(V3(0,0,-s),V3(-s*k,c,0),V3(s*c,k,0)).setPosition(...at([s*(PX(y,z)+n*c),y+n*k,z]))},hang=(M,g,q)=>K.add(M,inch(g).applyMatrix4(q));
  if(plates){const J=new Form([[-140,-102].map(z=>[49,71].map(y=>[z,y,PX(y,z),y,z]))],[1,.4,0]),L=[[-105,64.6],[-105,65.5],[-105.7,66.1],[-106.5,66.25],[-128.2,66.1],[-129.2,65.7],[-129.9,64.9],[-134.05,60.3],[-137.3,55.4],[-137.3,54.6],[-136.9,53.85],[-135,52.65],[-132.5,51.7],[-131,51.5],[-124,51.2],[-117.8,51.1],[-116.6,51.5],[-109.2,60.1]],
      slot=(z,y,w=1,h=.17)=>[[z+w,y],[z+w-.12,y+h],[z-w+.12,y+h],[z-w,y],[z-w+.12,y-h],[z+w-.12,y-h]],row=(y,z,n,s=3.04)=>Array.from({length:n},(_,i)=>slot(z-i*s,y)),up_=(z,y)=>[[z+.17,y+.5],[z,y+.62],[z-.17,y+.5],[z-.17,y-.5],[z,y-.62],[z+.17,y-.5]],
      H=[...row(65.7,-107.85,3,6.08),...row(63.9,-109.45,7),...row(62.05,-111.05,7),...row(60.2,-112.65,4),...row(60.2,-127.85,2,2.95),...row(58.3,-114.25,2),slot(-119.9,58.3,.6),slot(-122.6,58.3,.45),slot(-126.9,58.3,.45),...row(58.3,-129.35,2,2.95),...row(56.45,-116.2,6,2.94),...row(54.6,-117.3,6),...row(52.7,-119,5),up_(-123.7,59.9),up_(-125.85,59.9),up_(-124.1,57.65),up_(-125.95,58)];
    add(flat_,J.cut(L,H,0));add(flat_,J.band(L,L,0,-.2));add(mat('dark_','#08090a',1,{envMapIntensity:.05},{hold:.05}),J.cut(inset(L,.5),[],-.4));
    // the hanger it's bolted to, which folds over the top and in under the rail
    const h=[[-109.3,69.2],[-120.75,69.15],[-123.8,67.4],[-125.35,67.35],[-126,66.75],[-126,65.2],[-125.7,65],[-123.8,65.05],[-122.9,66],[-120.3,66.05],[-119.55,65.05],[-117.2,65.05],[-116.4,66.05],[-113.9,66.1],[-113,65.1],[-111,65],[-110.9,67.9]];add(flat_,J.cut(h,[],.14));add(flat_,J.band(h.slice(1),h.slice(1),.14,0,false));add(flat_,skin([[J.at(-109.3,69.2,.14),J.at(-120.75,69.15,.14)],[[21.6,70,-109.7],[21.6,70,-120.4]]]));
    for(const s of[1,-1]){for(const z of[-111.5,-118.2,-124.55]){hang(m.steel,knob(.42,.1,8),on(s,z,65.8,.17));hang(m.black,knob(.27,.2,6),on(s,z,65.8,.24))}
      // the thumbscrew at the back corner
      hang(m.steel,knob(.25,1,6),on(s,-133.4,55.7,.5));hang(m.iron,knob(.76,.5,12,.7),on(s,-133.4,55.7,1.1));hang(m.black,knob(.22,.06,6),on(s,-133.4,55.7,1.36))}
    // their label
    const o=Array.from({length:14},(_,i)=>{const a=i/14*TAU;return[-116.75+1.5*Math.cos(a),67+.6*Math.sin(a)]}),l=J.cut(o,[],.18),k=mat('label_','#dcd49a',.55);for(const s of[1,-1]){add(k,s>0?l:flip(l),1);const t=spell(J,'heavy','HOOKE ROAD',[-116.75,67],.36,{d:.21,way:-s,gap:7,wide:.6});add(m.black,s>0?t:flip(t),1)}}
  /* ---- gas, on the passenger's side. A pale can as tall as the plate, with its corners cut off ---- */
  if(got('gas can')&&plates){const q=on(-1,-124.75,57.7),b=(M,g,x=0,y=0,z=0,rz=0)=>hang(M,put(g,x,y,z,0,0,rz),q),can=mat('can','#cfd1ce',.55),mold=mat('mold','#a9aca9',.6);
    b(m.black,brick(7,8,.5),0,0,.25);b(can,slab([[-6.25,-6.1],[-5.1,-7.25],[5.1,-7.25],[6.25,-6.1],[6.25,5.4],[4.6,7.25],[-3.4,7.25],[-6.25,4.6]],4.2,.8),0,0,2.6);
    // pressed into the front edge of it, and across the face
    b(mold,brick(.12,8.4,1.9),6.22,-.7,2.6);b(m.black,brick(.14,.5,1.9),6.24,3.7,2.6);b(mold,slab([[-4.6,-5.2],[4.4,-5.2],[5,-4.6],[5,-.9],[-5,-.9],[-5,-4.6]],.3,.12),0,0,4.72);
    // the hole for the lock, the spout under its cap, and somewhere to get your hand through
    b(m.black,knob(1.05,.1,12),-1.25,1.4,4.7);b(m.iron,knob(.62,.5,8),-1.25,1.4,4.8);b(m.black,knob(.6,.1,10),-.25,-2.9,4.9);for(const x of[-3.2,-1.4])b(m.black,knob(.2,.1,6),x,-6.1,4.72);
    b(m.black,slab([[-2.1,-.5],[-1.7,-.75],[1.7,-.75],[2.1,-.5],[2.1,.5],[1.7,.75],[-1.7,.75],[-2.1,.5]],4.32,.02),1.9,5.4,2.6);b(m.black,cyl(1.05,.9,10),-1.9,7.55,2.6);b(can,cyl(1.3,.5,10),-1.9,7.2,2.6)}
  /* ---- propane, on the driver's side. A ten pound bottle standing in a black bracket, with a hose clamp around it. It leans a little less than the plate does ---- */
  if(got('propane')&&plates){const t=.337,c=Math.cos(t),k=Math.sin(t),tk=(r,a,v)=>[35.7-k*v+r*Math.cos(a)*c,57+c*v+r*Math.cos(a)*k,-120-r*Math.sin(a)],turn=(M,R,n=18)=>add(M,skin(R.map(([r,v])=>Array.from({length:n+1},(_,i)=>tk(r,i/n*TAU,v)))),1),tank=m.bottle??=weather(std('#e3e4e0',.36),{low:P.rock,high:P.rock+1,hold:.6,fade:.2}),r=3.77,
      a0=-1.04,spot=(g,a,v,d)=>{a+=a0;const o=V3(Math.cos(a)*c,Math.cos(a)*k,-Math.sin(a)),y=V3(-k,c,0);return inch(g).applyMatrix4(new T.Matrix4().makeBasis(y.clone().cross(o),y,o).setPosition(...at(tk(d,a,v))))};
    turn(tank,[[3.05,-5],[3.3,-5],[3.32,-3.75]]);turn(tank,[[2.4,-4.35],[3.35,-4.05],[r,-3.2],[r,1.75],[3.62,2.5],[2.95,3.25],[1.9,3.72],[.4,3.92]]);
    // the collar around the valve, with a hole through the front of it to get at the knob
    const C_=new Form([[4.05,5.6,7.4,8.45].map((v,i)=>Array.from({length:17},(_,j)=>{const a=-PI+j/16*TAU;return[a*2.9,v,...tk([2.8,2.92,2.95,2.9][i],a+a0,v)]}))],[1,.2,0]),win=[[-2.2,5.9],[-1.7,5.2],[1.7,5.2],[2.2,5.9],[2.2,6.6],[1.6,7.2],[-1.6,7.2],[-2.2,6.6]];add(tank,C_.cut([[-7.7,4.05],[7.7,4.05],[7.2,8.45],[-7.2,8.45]],[win],0),1);add(tank,C_.band([[-7.2,8.45],[7.2,8.45]],[[-7.2,8.4],[7.2,8.4]],0,-.32,false),1);
    K.add(m.brass,spot(brick(1.5,1.9,1.5),0,4.95,0));K.add(m.brass,spot(knob(.42,1.4,7),.9,5.4,1));K.add(m.black,spot(cyl(.95,.6,9),0,6.75,0));K.add(m.steel,spot(knob(.78,.3,10),-.35,6,1.5));K.add(mat('chalk','#e6e8e6',.6),spot(knob(.62,.05,10),-.35,6,1.68));
    // the clamp
    turn(chrome,[[r+.05,.72],[r+.09,.76],[r+.09,1.24],[r+.05,1.28]]);K.add(chrome,spot(chunk(1,.8,.5,.06),.08,1,r+.25));K.add(m.steel,spot(put(cyl(.22,1.3,6),0,0,0,0,0,PI/2),.08,1,r+.4));
    // the bracket. A plate, a wing on each side with three holes in it, and a shelf with a hole in it to let the rain out
    const q=on(1,-120.4,54.65),wing=new Form([[0,5].map(n=>[-5,5].map(y=>[n,y,4.1,y,n]))],[1,0,0]).cut([[0,-4.15],[3.6,-4.15],[3.6,3.1],[2.7,4.15],[0,4.15]],[-2.6,0,2.6].map(y=>disc_(1.95,y,.8,10)),0),shelf=new Form([[-5,5].map(x=>[0,9].map(n=>[x,n,x,-4.15,n]))],[0,-1,0]).cut([[-4.1,0],[4.1,0],[4.1,7.4],[3.5,8],[-3.5,8],[-4.1,7.4]],[disc_(0,4.7,2.3,12)],0);
    hang(m.black,brick(8.2,8.3,.16),q.clone().multiply(new T.Matrix4().makeTranslation(0,0,.12*IN)));for(const l of[wing,flip(wing),shelf])hang(m.black,tri3(l),q)}

  /* ---- red shackles hanging off the front of the frame. A steel bumper comes with its own ---- */
  if(got('shackles')&&!['bumper','winch'].some(k=>v.has(k))){const red=mat('shackle','#b8261d',.45),y=13.3,z=25.6;for(const s of[1,-1]){const g=l=>l.map(([a,b])=>[s*X(15.2)+a*IN,Y(y)+b*IN,Z(z)]);K.add(red,pipe(g([[-.8,1.5],[-1,.4],[-1.3,-.6],[-1.05,-1.5],[0,-1.95],[1.05,-1.5],[1.3,-.6],[1,.4],[.8,1.5]]),.36*IN,6));K.add(red,cyl(.42*IN,3.1*IN,8).rotateZ(PI/2),s*X(15.2),Y(y+1.45),Z(z));K.add(m.black,chunk(.9*IN,2.4*IN,4.4*IN,.004),s*X(15.2),Y(y+1.9),Z(z-1.4))}}
  /* ---- the plate up front, on a black wedge that's a little too wide for it. Any bumper with a job to do goes where it was ---- */
  if(!['bumper','winch','grille guard','stinger','rack bar'].some(k=>v.has(k))){const N=new Form([[19.4,26].map(y=>[-7,7].map(x=>[x,y,x,y,lerp(36.55,36.95,(y-19.4)/6.6)]))],[0,0,1]),o=[[-6,19.7],[-5.8,19.55],[5.8,19.55],[6,19.7],[6,25.45],[5.8,25.6],[-5.8,25.6],[-6,25.45]],b=[[-6.05,19.6,36.4],[6.05,19.6,36.4],[6.15,26,36.85],[-6.6,26.1,36.8]],e=[[-5.9,19.9,34.6],[5.9,19.9,34.6],[6.2,26.5,34.2],[-7.6,26.5,34.1]];
    add(flat_,[...b[0],...b[1],...b[2],...b[0],...b[2],...b[3],...skin([[...b,b[0]],[...e,e[0]]])],1);add(m.steel,[...N.cut(o,[],0),...N.band(o,o,0,-.12)],1);tag_(N,.05,1,0,22.6,tag)}
  /* ---- smoked visors over the door windows. The front one runs down the front edge of the glass ---- */
  if(got('window visor')){const smoke=mat('visor_','#17191c',.42,{},{hold:.3}),go=L=>{const r=[[-.45,.05],[-.1,.62],[1.5,.95],[1.62,.8]].map(([k,d])=>L(k).map(p=>S.at(...p,d)));add(smoke,skin(r))},lerp2=(a,b,t)=>a.map((q,i)=>lerp(q,b[i],t));
    go(k=>{const q=inset(PANE.front,k);return[lerp2(q[2],q[3],.62),q[3],q[4],q[5],q[6],q[7],q[8],lerp2(q[8],q[0],.97)]});go(k=>{const q=inset(PANE.rear,k);return[lerp2(q[4],q[3],.02),q[3],lerp2(q[3],q[2],.9),[-94.6,q[2][1]-.3]]})}

  /* ---- ditch lights: a square lamp on a bent bracket, bolted on at the hood hinge, turned out toward the ditch ---- */
  if(got('ditch')){const y=52.4,z=-13.3,x=29.2,out=.36,b=(M,g,a,h,d,rx=0)=>put_(M,inch(put(g,a,h,d,rx)).rotateY(out),x,y,z);
    b(m.black,chunk(3.0,3.0,1.5,.3),0,0,0);for(let i=0;i<5;i++)b(m.black,brick(2.7,.2,.85),0,-1.1+i*.55,-1.1);b(m.black,chunk(3.15,3.15,.4,.12),0,0,.85);b(m.led,brick(2.6,2.6,.24),0,0,1.02);b(m.black,brick(.16,2.6,.12),0,0,1.13);b(m.black,brick(2.6,.16,.12),0,0,1.13);
    for(const i of[1,-1]){b(m.black,brick(.18,2.9,.95),i*1.68,-.75,-.1);b(m.steel,cyl(.32,.2,6).rotateZ(PI/2),i*1.84,.1,-.1)}b(m.black,brick(3.54,.18,.95),0,-2.12,-.1);
    put_(m.black,brick(1.5*IN,2.0*IN,.19*IN),x-.05,49.15,z-.2,0,out,0);put_(m.black,brick(1.7*IN,.19*IN,1.9*IN),x-.5,48.55,z+.55)}

  /* ---- stickers, cut out of black vinyl. Where each one goes came off a photo: [what it says, how tall, how far back it starts and stops, how high the middle of it is, how far apart the letters are]. They climb toward the back with the lines of the truck ---- */
  if(got('sticker')){const vinyl=mat('decal','#17181b',.55),// mid: on the passenger's side it goes the other side of here, so a line of them still reads left to right
    lay=(face,t,h,z0,z1,y,gap,{tilt=.03,lean=0,M=vinyl,mid=(z0+z1)/2}={})=>{const W=word(face,t,gap),x=W.o.flatMap(([L])=>L.map(p=>p[0])),a=Math.min(...x),b=Math.max(...x),wide=(z0-z1)/((b-a)*h/100),c=((a+b)/2-W.w/2)*h/100*wide;for(const s of[1,-1]){const q=(z0+z1)/2-mid,l=spell(S,face,t,[mid+s*(q+c),y+(s<0?2*q*tilt:0)],h,{d:.05,way:-s,tilt:s*tilt,lean,gap,wide});add(M,s>0?l:flip(l),1)}};
    // behind the back tires
    lay('heavy','METHOD',1.42,-130.95,-139.35,31.66,4);lay('heavy','RACE WHEELS',.58,-130.9,-139.35,30.45,26);lay('heavy','BILSTEIN',1.47,-130.65,-139.15,28.18,4,{tilt:.015});lay('heavy','SHOCK ABSORBERS',.46,-130.95,-138.9,27.04,14,{tilt:.015});lay('heavy','BFGoodrich',1.69,-131.55,-139.93,24.75,2);
    // on the front doors, with the X cut out of a square
    if(!v.o.body.door){lay('sans','ON',2.15,-28.6,-33.5,32.78,20,{tilt:.035,mid:-44.9});lay('sans','OFFROAD',2.15,-43.8,-60.6,33.5,14,{tilt:.035,mid:-44.9});const box=[[0,0],[1,0],[1,1],[0,1]],ex=[[.661,.724],[.749,.64],[.609,.489],[.751,.35],[.661,.263],[.522,.397],[.362,.258],[.274,.348],[.416,.489],[.275,.634],[.365,.734],[.52,.587]],at=(p,s)=>[(s>0?-38.72:-51.08)-s*(p[0]-.5)*6.45,(s>0?33.12:33.4)+(p[1]-.5)*6.45+s*(p[0]-.5)*.23];for(const s of[1,-1]){const l=S.cut(box.map(p=>at(p,s)),[ex.map(p=>at(p,s))],.05);add(vinyl,s>0?l:flip(l),1)}}
    // and on the post behind the back doors
    lay('heavy','TRD',1.55,-102.2,-105.75,58.75,2,{tilt:-.03,lean:.3});lay('heavy','TRD',.12,-102.1,-105.9,59.05,2,{tilt:-.03,M:m.paint});lay('heavy','OFF',.5,-104.15,-105.9,57.55,6,{tilt:-.03,lean:.2,mid:-104});lay('heavy','ROAD',.5,-104.4,-106.8,56.9,6,{tilt:-.03,lean:.2,mid:-104});
    // two on the back glass, seen from behind so left is left: somebody who'd rather be in the mountains, and a flag
    const card=mat('chalk','#e6e8e6',.6),box_=(a,b,c,e)=>[[a,b],[c,b],[c,e],[a,e]],peel=(M,L,d,holes=[])=>add(M,H.cut(L,holes,d),1),C=[[22.35,51],[22.45,51.15],[22.45,52.6],[22.3,52.78],[18.85,52.78],[18.7,52.6],[18.72,51.1],[18.87,50.9]];
    peel(card,C,.05);peel(vinyl,inset(C,.11),.08,[inset(C,.16)]);peel(vinyl,[[22.1,52.05],[21.75,52.35],[21.6,52.28],[21.3,52.56],[21.05,52.35],[20.85,52.46],[20.3,52.05]],.08);
    add(vinyl,[...spell(H,'heavy','MOUNTAINS,',[20.58,51.78],.36,{d:.08,way:-1,gap:7,wide:.72}),...spell(H,'heavy','PLEASE.',[21.13,51.3],.36,{d:.08,way:-1,gap:7,wide:.72})],1);
    // the flag, a stripe at a time
    const F_=(k,j)=>[lerp(18.6,21.2,k)+.3*(1-j),lerp(50.63,52.46,j)],flag=(a,b,c,e)=>[F_(a,b),F_(c,b),F_(c,e),F_(a,e)],far=(M,L,d)=>add(M,flip(H.cut(L,[],d)),1);far(card,flag(0,0,1,1),.05);for(let i=0;i<7;i++)far(m.red,flag(0,i*2/13,1,(i*2+1)/13),.07);far(mat('navy','#22335c',.5),flag(0,6/13,.42,1),.09);far(card,disc_(19.25,52.02,.26,8),.11)}
  /* ---- TOYOTA across the top of the windshield, white, with nothing behind the letters ---- */
  if(got('windshield')&&!v.o.body.banner){const row=G=>{const r=G.map(([x,y,z])=>[x,y,z]),l=r.slice(1).reverse().map(([x,y,z])=>[-x,y,z]);return[...l,...r]},W_=new Form([[0,.25,.5,.75,1].map(t=>row(G(t)).map(([x,y,z])=>[x,t*26.4,x,y,z]))],[0,.7,.7]);add(m.vinyl??=weather(std('#f4f4f0',.5),{low:P.rock,high:P.rock+1,hold:.3,fade:.1}),spell(W_,'vinyl','TOYOTA',[0,22.6],3.7,{d:.05,gap:46,wide:1.2}),1)}

  /* ---------- and whatever else the shop has ----------
     The rack, the tent and the fog lights are this truck's own, so nobody else gets to draw them over the top */
  {const o_=v.o.body,name=o_.door,own=['rack','roof tent','fog lights'],has=v.has,bars=rack||tent;
    if(!v.shelfBumper(Y(22.6),v.zN+.045)&&(has.call(v,'bumper')||has.call(v,'winch')))v.plateBumper(Y(24.6),v.zN-.005);
    const f1=Z(rim('front')[0][0]),d0=Z(rim('door')[0][0]);if(v.has('slider')){const y=v.yr;v.yr=Y(15.4);v.slider(f1-.03,d0+.03);v.yr=y}
    // black flares go over the painted ones, all the way around, and far enough in that no paint shows behind them
    if(v.has('flare'))for(const l of[[...fl.front,...fl.frontLow],[...fl.door,...fl.rear,...fl.rearLow]])add(m.trim,skin([[-.18,.02],[-.12,1.2],[.1,2.1],[.5,2.75],[.95,3.0],[1.04,2.5],[1.07,-1.5]].map(([t,d])=>l.map(([a,b])=>S.at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,d)))));
    // on its feet at the front of the roof, clear of the tent
    if(v.has('light bar'))v.bar50(0,Y(70.6),Z(-39.4),X(20.5)*2,Y(66.75));
    // rolled up in its cover down the driver's side, on two brackets off the bars. Without the bars they come off the rails
    if(v.has('awning')){v.bits();const x=X(23.4)+.12,y=Y(71.2),l=80*IN,h=Y(bars?72.2:70.5);K.add(m.canvas,put(cyl(.068,l-.05,10),0,0,0,PI/2),x,y,Z(-85));K.add(m.alloy,chunk(.010,.105,l-.05,.002),x-.071,y,Z(-85));for(const e of[1,-1]){K.add(m.black,put(cyl(.072,.034,10),0,0,0,PI/2),x,y,Z(-85)+e*(l/2-.017));K.add(m.webk,put(cyl(.0695,.030,10),0,0,0,PI/2),x,y,Z(-85)+e*.52)}
      for(const z of bars?[-78.65,-105.15]:[-70,-117]){K.add(m.black,bar([X(21.4),h,Z(z)],[x-.066,h,Z(z)],.045,.007));K.add(m.black,chunk(.007,Math.abs(h-y)+.05,.045,.001),x-.079,(h+y)/2,Z(z))}}
    // molded, up the post on the passenger's side: a footing on the fender, then a trunk that bends the way the post does
    if(v.has('snorkel')){const M=v.bits().polyk,pad=[[-4.4,42.3],[-4.4,44.7],[-5.4,45.9],[-15.3,46.1],[-16.9,45],[-16.9,42],[-15.7,41],[-5.6,41]],p1=inset(pad,.35),one=l=>add(M,flip(l),1);one([...D.cut(p1,[],1.1),...D.band(p1,pad,1.1,.8),...D.band(pad,pad,.8,-.3)]);
      const L=[...[[-9.2,43.2,.7],[-12.6,44.4,1.5],[-16.6,46.4,1.9]].map(q=>D.at(...q)),...[[-21.4,50.8,1.75],[-25,55.3,1.75],[-28.7,59.7,1.75],[-32.1,62.7,1.8],[-35,64.7,1.9]].map(q=>S.at(...q)),[27.9,67.2,-36.9],[27.9,69.3,-37.3]],V=q=>new T.Vector3(...q),n0=V(S.at(-28,58,1)).sub(V(S.at(-28,58,0))).normalize();
      one(skin(L.map((q,i)=>{const t=V(L[Math.min(i+1,L.length-1)]).sub(V(L[Math.max(i-1,0)])).normalize(),b=t.clone().cross(n0).normalize(),n=b.clone().cross(t).normalize(),k=i>L.length-3?1.12:1,r=[[1,.45],[.45,1],[-.45,1],[-1,.45],[-1,-.45],[-.45,-1],[.45,-1],[1,-.45]].map(([a,c])=>V(q).addScaledVector(b,a*1.5*k).addScaledVector(n,c*1.08*k).toArray());return[...r,r[0]]})));
      v.snorkHead(M,-X(27.9),Y(69.3),Z(-37.3));for(const[z,y]of[[-14.6,44.4],[-6.4,42.2],[-6.4,44.8],[-14.8,42.2]]){const q=D.at(z,y,1.1);K.add(m.steel,put(cyl(.30*IN,.22*IN,6),0,0,0,0,0,PI/2),-X(q[0]),Y(q[1]),Z(q[2]))}
      for(const[z,y]of[[-26.6,57.3],[-33.4,63.6]]){const a=S.at(z,y,-.3),b=S.at(z,y,1.2);K.add(m.black,bar(at([-a[0],a[1],a[2]]),at([-b[0],b[1],b[2]]),.05,.018))}}
    // the spare hangs off the hatch, as close in as it'll go. The arm for it swings on a post that stands on the bumper
    if(v.has('spare')){const y=Y(46),g=Z(-150.4),z=g-.089-v.P.wid*.42;v.spareAt(0,y,z,0,PI/2,.84);v.carrier(0,y,z+.03,g,Y(24.6)-.012,X(20.6))}
    v.has=k=>!own.includes(k)&&has.call(v,k);o_.door='';v.fit({nose:[Y(20.6),v.zN-.02],grille:[Y(33.4),Y(42.3),Z(35.5)],gw:X(19),roof:[Y(67.2),Z(-45.5),Z(-130.5),X(23.4)],tail:[Y(21.5),v.zT],belt:Y(48.6),sill:v.yr,door:[Y(36),Z(-45)],post:[W+.05,v.yr+.3,zf-1.14]});if(name)o_.door=name;else delete o_.door;if(has===Object.getPrototypeOf(v).has)delete v.has;else v.has=has;
    if(name)for(const s of[1,-1])v.sign(name,s*(X(sideX(3,-45))+.012),Y(35),Z(-44),s*PI/2,Math.min(.15,.72/(name.length*.52)),{color:lum(o_.color)>.42?'#2a2c2d':'#ece4d4',font:'750 condensed 74px Saira, Overpass, sans-serif'});
    // a whip goes where there's a corner to bolt it to
    if(v.whip&&Math.abs(v.whip.position.x+W*.86)<1e-6)v.whip.position.set(-X(sideX(7,-136)-.6),Y(rowY(7,-136)),Z(-136));if(v.tip_)v.tail_=v.tip_}
}

/* ---------- the inside ----------
   Off Toyota's own picture of a 2018 SR5's dash: a silver frame around the vents and the screen, a big silver knob at the top of each leg of it, a brushed band across the passenger's side, and silver down both sides of the wheel */
// silver from the thumb pads down to the bottom of the rim, one piece a side, and the badge in the middle
const wheel=(C,r,t)=>{const c=C.c,p=[],n=C.all?34:22,f=r/.19,q=L=>L.map(([x,y])=>[x*f,y*f]);for(let i=0;i<n;i++){const a=i/n*TAU;p.push([-Math.sin(a)*r,Math.cos(a)*r,0])}C.rod(c.grip,p,t,C.all?8:7,true);
  for(const s of[1,-1]){C.cut(c.bright,q([[s*.176,.030],[s*.150,.034],[s*.086,.038],[s*.078,-.034],[s*.074,-.096],[s*.050,-.114],[s*.062,-.180],[s*.106,-.158],[s*.113,-.098],[s*.114,-.050],[s*.150,-.030],[s*.178,-.026]]),.014,0,0,.005,.003);
    C.plate(c.black,.054*f,.050*f,.004,s*.119*f,.002,-.0035,.012,0);C.at([s*.119*f,.002,-.0060],[0,0,PI/4],()=>C.plate(c.trim,.027,.027,.002,0,0,0,.004,0));C.box(c.black,.022,.012,.003,s*.104*f,-.038*f,-.0030,0)}
  C.cut(c.hub,q([[-.066,.046],[.066,.046],[.086,.036],[.085,-.046],[.074,-.088],[.050,-.108],[-.050,-.108],[-.074,-.088],[-.085,-.046],[-.086,.036]]),.046,0,0,.008,.014);
  for(const[y,a,b]of[[.006,.031,.0205],[.0125,.019,.0075],[.006,.0085,.0200]])C.rod(c.bright,Array.from({length:14},(_,i)=>[a*Math.cos(i/14*TAU),y+b*Math.sin(i/14*TAU),-.0158]),.0016,3,true)},
/* what's on the touchscreen: what's playing, and how far it's leaned */
tray=[n=>[Math.round(n.roll*57.3/2),Math.round(n.pitch*57.3/2),n.lit].join(),(g,w,h,n)=>{g.fillStyle='#0d1318';g.fillRect(0,0,w,h);g.fillStyle='#1a242c';g.fillRect(0,0,w,h*.15);g.textBaseline='middle';g.fillStyle='#d6e2ea';g.font=type_(h*.092,600);g.textAlign='left';g.fillText('HOME',w*.04,h*.082);g.textAlign='right';g.fillText('72°',w*.96,h*.082);
  const box=(x,y,W,H)=>{g.fillStyle='#18222a';g.fillRect(w*x,h*y,w*W,h*H)};box(.03,.21,.45,.74);box(.52,.21,.45,.74);g.textAlign='left';g.fillStyle='#8fb6cc';g.font=type_(h*.080,600);g.fillText('FM 1',w*.07,h*.31);g.fillStyle='#eef4f8';g.font=type_(h*.25,650);g.fillText('98.9',w*.07,h*.52);g.fillStyle='#4f7f99';for(let i=0;i<9;i++){const k=[.4,.7,.5,.9,.6,.8,.35,.65,.45][i]*h*.15;g.fillRect(w*(.07+.040*i),h*.86-k,w*.024,k)}
  // from behind and from the side
  const lean=(x,a,t,f)=>{g.save();g.translate(w*x,h*.50);g.rotate(a);g.fillStyle='#dfe8ee';f(h*.0105);g.restore();g.strokeStyle='#4f7f99';g.lineWidth=h*.012;g.beginPath();g.moveTo(w*(x-.085),h*.655);g.lineTo(w*(x+.085),h*.655);g.stroke();g.textAlign='center';g.fillStyle='#eef4f8';g.font=type_(h*.125,650);g.fillText(Math.round(Math.abs(t)/2)*2+'°',w*x,h*.81)};
  lean(.635,n.roll,n.roll*57.3,q=>{g.fillRect(-7*q,-4*q,14*q,7*q);g.beginPath();g.moveTo(-6*q,-4*q);g.lineTo(-4.6*q,-10*q);g.lineTo(4.6*q,-10*q);g.lineTo(6*q,-4*q);g.fill();g.fillRect(-7*q,3*q,3*q,4*q);g.fillRect(4*q,3*q,3*q,4*q)});
  lean(.855,-n.pitch,n.pitch*57.3,q=>{g.fillRect(-10*q,-3*q,20*q,6*q);g.beginPath();g.moveTo(-10*q,-3*q);g.lineTo(-9*q,-8.5*q);g.lineTo(1*q,-8.5*q);g.lineTo(4.5*q,-3*q);g.fill();for(const x of[-5.8,6]){g.beginPath();g.arc(x*q,3.4*q,3*q,0,TAU);g.fill()}})}],
cab={nod:.10,eye:[.295,.80],head:.15,make(C){const o=C.o,D=Math.abs(C.x),H=C.hw,d=C.v.den,auto=o.transmission.kind==='automatic';
  C.tones({...COMMON_,dash:['#36393b',.90],pad:['#2c2e30',.92],trim:['#1c1e1f',.62],seat:['#2f3235',.94],weave:['#6d7071',.95],rug:['#232527',.97],door:['#36393b',.90],liner:['#bcbab4',.96],visor:['#b1afa9',.95],hide:['#2a2c2e',.62],bright:['#a6a8a7',.44,.40],brush:['#737576',.42,.45],grip:['#212324',.56],hub:['#292b2d',.74]});const c=C.c;C.lamp='#dbe9ff';C.dials={face:'#0b0c0e',ink:'#f1f5f8',needle:'red',rim:c.black,rt:.0030,miles:'068412',num:.92,ring:'#dfe6ea'};
  // the dash. It dips where the dials go. On either side of them it comes forward over a band
  const a=D-.205,b=D+.205,side=[[.262,-.030],[.150,-.002],[-.020,.010],[-.084,.006],[-.106,-.010],[-.114,-.086],[-.098,-.094],[-.090,-.172],[-.104,-.180],[-.096,-.292],[-.050,-.338],[.060,-.344]],cave=[[.262,-.030],[.150,-.002],[.020,.012],[-.012,.006],[-.026,-.016],[-.034,-.060],[-.084,-.096],[-.090,-.172],[-.104,-.180],[-.096,-.292],[-.050,-.338],[.060,-.344]];
  C.dash(c.pad,side,[-H,-H+.024,-.60,-.40,-.20,-.150,0,.150,a-.008,a,D-.10,D,D+.10,b,b+.008,H-.024,H],(x,i,q)=>{if(x>a-.004&&x<b+.004)return cave[i];const k=Math.abs(x)>H-.01?.88:1,mid=i>0&&i<5?.012*smooth(.30,.14,Math.abs(x)):0;return[q[0]*k,q[1]+mid-(k<1?.012:0)]},{split:6,low:c.dash});
  C.hood(D,.440,.072,.200,c.pad,{y:.004,z:-.132,lean:.16,t:.013,fall:.12});
  // two big dials with a blue screen between them, and how hot and how much gas above that
  C.well(D,-.092,.058,.398,-.082,-.030,()=>{const blue=(x,y,r,a0,a1,k)=>C.fine(()=>C.print((g,W)=>{const c=W/2,w=g.createRadialGradient(c,c,W*.27,c,c,W*.39);w.addColorStop(0,'#1c4f86');w.addColorStop(1,'#4fa3e6');g.strokeStyle=w;g.lineWidth=W*.055;g.beginPath();g.arc(c,c,W*.34,(a0-90)*DEG,(a1-90)*DEG);g.stroke()},r*2,r*2,x,y,-.0016,{lit:true,round:24,key:'blue'+k}));
    C.dial(.0985,-.014,.0590,'rpm',{a0:-108,a1:108});blue(.0985,-.014,.0590,-104,72,1);C.dial(-.0985,-.014,.0590,'speed',{a0:-112,a1:112,plain:1});blue(-.0985,-.014,.0590,-108,108,2);C.dial(.0222,.0370,.0195,'temp',{a0:-52,a1:52,ring:null});C.dial(-.0222,.0370,.0195,'fuel',{a0:-52,a1:52,ring:null});
    C.fine(()=>{C.plate(c.trim,.060,.060,.003,0,-.025,-.0005,.004,.001);C.print((g,W,h)=>{g.fillStyle='#16467e';g.fillRect(-1,-1,W+2,h+2);g.fillStyle='#e8f1fa';g.textAlign='center';g.textBaseline='middle';g.font=type_(h*.115,600);g.fillText('AVERAGE',W/2,h*.17);g.font=type_(h*.235,650);g.fillText('17.2',W*.42,h*.42);g.font=type_(h*.11,600);g.fillText('MPG',W*.80,h*.45);g.fillRect(W*.08,h*.62,W*.84,h*.012);g.textAlign='left';g.fillText('ODO',W*.09,h*.80);g.textAlign='right';g.fillText('68412',W*.92,h*.80)},.052,.052,0,-.025,-.0028,{lit:true,key:'trip'})});
    C.tell(.0125,-.0645,.021,.010,'green',n=>!n.two,'4WD');C.tell(-.0125,-.0645,.021,.010,'amber',n=>n.low>0,'4LO');C.tell(.170,-.062,.021,.010,'red',n=>n.boil||!n.run,'HOT')});
  C.helm('runner',{r:.190,t:.0145,y:-.046,z:-.300,tilt:.42,key:1});
  // down the middle, laid out from the picture. X and V turn a spot in it into a spot on the dash
  C.face(0,[-.120,.010],[-.148,-.372],()=>{const X=p=>(565-p)*.00031,V=p=>.191-(p-60)*.000287,on=L=>L.map(([p,q])=>[X(p),V(q)]),two=f=>{for(const s of[1,-1])f(s,p=>s>0?p:1130-p)};C.plate(c.trim,.312,.384,.052,0,0,.0205,.012,.006);
    // the top half of the frame, with the clock in a notch, then a leg down each side
    C.cut(c.bright,on([[64,80],[86,62],[1044,62],[1066,80],[1071,598],[850,668],[792,692],[338,692],[280,668],[59,598]]),.012,0,0,-.0085,.003);two((s,P)=>C.cut(c.bright,on([[57,628],[264,696],[290,728],[302,1386],[170,1386],[134,1240],[94,935],[58,880],[46,780]].map(([p,q])=>[P(p),q])),.018,0,0,-.0055,.003));
    C.plate(c.black,.298,.0465,.006,0,V(187),-.0145,.006);two((s,P)=>C.vent(X(P(308)),V(187),.110,.0435,4,c.black,-.0110));
    C.cut(c.black,on([[288,296],[842,296],[838,566],[797,597],[333,597],[292,566]]),.006,0,0,-.0150,.002);C.screen(0,V(466),.126,.066,'tray',-.0130);
    C.fine(()=>{two((s,P)=>C.box(c.bright,.030,.0036,.005,X(P(312)),V(186),-.0245,.0012));C.plate(c.trim,.026,.037,.008,0,V(187),-.0170,.004);C.print((g,W,h)=>{g.strokeStyle='#ec5a44';g.lineWidth=h*.10;g.lineJoin='round';for(const k of[1,.5]){g.beginPath();g.moveTo(W/2,h*(.55-.42*k));g.lineTo(W*.5+h*.44*k,h*(.55+.34*k));g.lineTo(W*.5-h*.44*k,h*(.55+.34*k));g.closePath();g.stroke()}},.015,.013,0,V(182),-.0213,{key:'hazard',lit:true});
      C.plate(c.black,.198,.0105,.005,0,V(73),-.0135,.002);C.print('7:42',.040,.0080,X(560),V(73),-.0163,{lit:true,back:'#1f5fae',color:'#dff0ff'});C.box(c.trim,.156,.0072,.004,0,V(320),-.0185,.001);C.box(c.black,.118,.0022,.002,0,V(320),-.0210,.0004);
      // the keys on each side of the screen, and a knob over them
      two((s,P)=>{const x=X(P(208));C.plate(c.black,.0405,.0680,.003,x,V(486),-.0140,.004);for(const[i,t]of(s>0?['AUDIO','APPS','HOME']:['SEEK','TRACK','TUNE']).entries()){const y=V(414+i*75);C.plate(c.bright,.0385,.0202,.005,x,y,-.0160,.002,.0012);C.print(t,.026,.0068,x,y,-.0188,{color:'#24282b',wt:700})}C.disc(c.black,.0198,.005,X(P(155)),V(362),-.0160,20);C.disc(c.bright,.0168,.018,X(P(155)),V(362),-.0250,18,.0158)});
      // a big silver knob at the top of each leg: how fast it blows, and how warm
      two((s,P)=>{const x=X(P(165)),y=V(785);C.disc(c.trim,.0310,.006,x,y,-.0160,26);C.print((g,W)=>{const m=W/2;for(let i=0;i<11;i++){const a=lerp(-140,140,i/10)*DEG;g.strokeStyle=s>0?'#e6edf1':i<4?'#5fb0ec':i>6?'#ec6a55':'#e6edf1';g.lineWidth=W*(s>0?.012+.0035*i:.035);g.beginPath();g.moveTo(m+Math.sin(a)*W*.375,m-Math.cos(a)*W*.375);g.lineTo(m+Math.sin(a)*W*.445,m-Math.cos(a)*W*.445);g.stroke()}},.062,.062,x,y,-.0194,{lit:true,round:26,key:'heat'+s});C.hoop(c.bright,.0300,.0030,.012,x,y,-.0170,26);C.disc(c.trim,.0200,.004,x,y,-.0205,20);C.knob(x,y,.0185,c.bright,s>0?-38:24,-.0200,.024)});
      // which way it blows, with the A/C button in the middle of it
      C.disc(c.black,.0330,.009,X(560),V(842),-.0090,26);C.print((g,W)=>{const m=W/2;g.fillStyle='#dfe8ee';for(let i=0;i<5;i++){const a=lerp(-96,40,i/4)*DEG;g.beginPath();g.arc(m+Math.sin(a)*W*.40,m-Math.cos(a)*W*.40,W*.028,0,TAU);g.fill()}},.066,.066,X(560),V(842),-.0138,{lit:true,round:26,key:'way'});C.hoop(c.bright,.0178,.0030,.012,X(560),V(842),-.0165,22);C.disc(c.trim,.0180,.012,X(560),V(842),-.0165,18);C.print('A/C',.020,.0085,X(560),V(850),-.0230,{lit:true});C.box(C.glow('amber'),.0070,.0024,.001,X(560),V(818),-.0230,.0002);
      two((s,P)=>{C.plate(c.trim,.031,.038,.008,X(P(358)),V(838),-.0080,.004);C.box(C.glow('white'),.010,.0012,.001,X(P(358)),V(792),-.0125,.0002)});C.print('REAR',.024,.0072,X(772),V(850),-.0126,{lit:true});C.print((g,W,h)=>{g.strokeStyle='#dfe8ee';g.lineWidth=h*.13;g.beginPath();g.moveTo(W*.1,h*.75);g.lineTo(W*.2,h*.45);g.lineTo(W*.38,h*.2);g.lineTo(W*.66,h*.2);g.lineTo(W*.86,h*.5);g.lineTo(W*.92,h*.75);g.closePath();g.stroke()},.018,.009,X(358),V(850),-.0126,{key:'recirc',lit:true});
      C.box(c.trim,.156,.0048,.016,0,V(962),-.0110,.001);C.plate(c.black,.034,.0185,.003,X(916),V(997),-.0155,.002);C.print('OFF',.014,.0080,X(904),V(1002),-.0174,{lit:true,color:'#ffb13c'});
      // two cubbies, with the plugs over on the right and the switches that got added next to them
      C.plate(c.black,.152,.0400,.003,0,V(1064),-.0066,.004);C.plate(c.black,.152,.0420,.003,0,V(1238),-.0066,.004);C.box(c.trim,.156,.0062,.022,0,V(1152),-.0130,.0015);C.box(c.trim,.156,.0080,.026,0,V(1322),-.0150,.002);C.plate(c.trim,.0170,.0240,.004,X(655),V(1066),-.0090,.002);for(const y of[1052,1080])C.box(c.black,.0100,.0042,.002,X(655),V(y),-.0114,.0004);C.disc(c.trim,.0118,.006,X(752),V(1066),-.0095,14);
      for(const[i,[t,k]]of[['DITCH','white'],['FOG','amber']].entries())if(C.has(['ditch','fog'][i]))C.toggle(X(388+112*i),V(1060),t,n=>n.lit,k,-.0085,'rocker')})});
  // a vent at each end, his switches, and on the other side the brushed band with the glovebox under it
  for(const s of[1,-1])C.face(s*(H-.080),[-.107,-.014],[-.114,-.084],()=>C.vent(0,-.002,.104,.056,5,c.trim,-.003));
  C.face(H-.082,[-.098,-.094],[-.090,-.172],()=>C.fine(()=>{C.plate(c.black,.104,.050,.004,0,0,-.001,.006);C.knob(.030,.004,.0110,c.trim,20,-.003,.014);for(let i=0;i<2;i++)C.button(-.004-.027*i,.004,.022,.022,c.trim,i?'VSC':'DIM',-.003)}));
  {const x1=-.160,x0=-H+.016,R=[[-.094,-.092],[-.118,-.097],[-.127,-.114],[-.124,-.156],[-.112,-.166],[-.088,-.172]],cut=(x,k)=>R.map(([z,y])=>[x,C.b+y-(y<-.12?-1:1)*(1-k)*.004,C.z+z+(1-k)*.006]);C.skin(c.brush,[cut(x1-.030,.6),cut(x0+.036,.6)]);for(const[p,q]of[[x1,x1-.032],[x0+.038,x0]]){const L=[cut(p,.6),cut(p+(q-p)*.12,1.25),cut(p+(q-p)*.88,1.25),cut(q,.6)];C.skin(c.bright,L)}
    C.face((x0+x1)/2,[-.104,-.180],[-.096,-.292],()=>{const w=x1-x0;C.glovebox(-.004,.002,w-.034,.100,c.dash,-.002,false);C.fine(()=>{C.plate(c.trim,.030,.036,.004,w/2-.036,.030,-.0095,.004);C.disc(c.steel,.0065,.004,w/2-.038,.024,-.0120,12)})})}
  C.fine(()=>{for(let i=0;i<9;i++)C.box(c.black,.62,.0012,.005,0,C.b+.0085,C.z+.075+i*.010,.0003,.10)});
  // the console: a shifter, a short lever for the transfer case beside it, two cups and somewhere to put your elbow
  const y=C.f+.235,z1=C.z-.085,z0=C.z-1.02;C.box(c.dash,.252,y-C.f,z1-z0,0,(y+C.f)/2,(z1+z0)/2,.024);C.box(c.dash,.232,.090,.330,0,y+.040,z0+.165,.018);C.box(c.hide,.236,.052,.322,0,y+.108,z0+.166,.022);
  C.fine(()=>{const g=(w,l,x,z,M,h,t=.004)=>C.at([x,y+h,z],[PI/2,0,0],()=>C.plate(M,w,l,t,0,0,0,.022,.0012));g(.196,.300,0,C.z-.300,c.trim,.002);g(.082,.200,-.036,C.z-.292,c.bright,.0045);g(.070,.188,-.036,C.z-.292,c.black,.0060);
    for(const z of[C.z-.500,C.z-.596]){C.add(c.black,cyl(.040,.005,18),0,y+.003,z);C.add(c.bright,put(wheelOf([[.040,0],[.045,0],[.045,.006],[.040,.006],[.040,0]],18),0,0,0),0,y+.001,z)}});C.mug(0,y+.002,C.z-.596,c.trim);
  C.sticks({x:auto?-.036:-.010,z:-.300,h:auto?.262:.300,shift:{y:y+.005,boot:'leather',knob:auto?'flat':'ball',K:c.hide,wide:.026,lean:[0,.045]},case:{x:.060,z:.040,y:y+.004,h:.150,side:1,boot:'leather',knob:'ball',K:c.hide,wide:.024,lean:[0,.030]},gap:0});C.pedals();
  // cloth seats, then a bench for three
  const ys=C.f+.300,zs=C.track(d.seat.z-.200);for(const s of[1,-1])C.seat('bucket',s*D,ys,zs,{w:.520,d:.50,h:.625,th:.145,n:C.all?5:3,bol:.034,lean:.23});for(const r of d.rears||[])C.seat('bench',0,r.y+.115,r.z-.200,{w:r.w,d:.47,h:.585,heads:[.335,0,-.335],floor:r.floor,lean:.24,n:C.all?12:4});
  C.closed({door:{power:1,arm:.03,mid:c.hide},over:{grab:2,mirror:1,lamp:.46}});C.fine(()=>C.v.lining?.(C));
  // two lamps to read a map by, and a door for your sunglasses
  C.fine(()=>{const Z=C.g.zw1-.215;C.box(c.liner,.190,.030,.210,0,C.yt-.084,Z,.012);C.box(c.visor,.130,.006,.090,0,C.yt-.101,Z-.036,.003);for(const s of[1,-1])C.box(c.lens_??=C.v.m.in_lens??=weather(std('#e9e3d2',.35),{hold:.05}),.046,.006,.034,s*.050,C.yt-.101,Z+.052,.003)});C.map(-.50*C.s,C.b+.0185,C.z+.002,.12,.21,.135,.04);if(C.blown())C.pods(['boost','egt'])}};


/* ---------- the wheels ----------
   Method's, off the photos: flat black, eight windows, a deep lip, and the middle of it sunk in behind the spokes with the lug nuts down in there. Same x, y, z as every other wheel here: x is out toward you.
   PORT: one window, in inches on a seventeen: [how far out, how far around]. LIP is in shares of the wheel, out from the middle and out toward you */
const RIM_=9.09,PORT=[[4.05,-.5],[4.05,.5],[4.5,.9],[6.5,1.55],[6.95,1.25],[6.95,-1.25],[6.5,-1.55],[4.5,-.9]],LIP=[[1.034,.945],[1.026,.992],[.952,.992],[.936,.955],[.912,.94],[.893,.88]];
const spin=(L,n)=>wheelOf(L,n).rotateZ(-PI/2),
  // the front of it: a plate R across from the middle with the windows and the middle cut out, standing at x, d thick. The edge of every window's rolled over a little so it catches the light
  eight=(R,x,d,out=.872,eye=.4)=>{const k=R/RIM_,b=.09*k,ring=(r,n)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return[r*Math.cos(a),r*Math.sin(a)]}),W=Array.from({length:8},(_,i)=>{const a=i/8*TAU,c=Math.cos(a),s=Math.sin(a);return PORT.map(([r,t])=>[(c*r-s*t)*k,(s*r+c*t)*k])}),L=ring(out*R,32),H=[ring(eye*R,16),...W.map(w=>inset(w,-b))],all=[L,...H].flat(),V=l=>l.map(p=>new T.Vector2(...p)),o=[];
    for(const f of T.ShapeUtils.triangulateShape(V(L),H.map(V)))for(const i of f)o.push(x,...all[i]);
    W.forEach((w,j)=>{const e=H[j+1],q=[e.map(p=>[x,...p]),w.map(p=>[x-b,...p]),w.map(p=>[x-d,...p])].map(l=>[...l,l[0]]);o.push(...skin(q))});return tri3(o)};
// all of it, for a rig. m: what it's made of
function rimEight(v,hub){const R=v.P.axles[0].wheel.rim,lx=v.P.wid*.44,K=new Kit(-R,R),{m}=v,k=R/RIM_,f=clamp((v.o.tires.design?.out||0)*IN,-lx*.42,lx*.8),x=lx*.992-1.4*k-f*.7,
  // black wheels have to read as black, so dust doesn't take to these the way it does to a steel one
  M=m.eight??=weather(std(v.o.wheels.color||'#26282a',.5,{metalness:.25}),{hold:.15});
  K.add(M,spin([...LIP.map(([r,q])=>[r*R,q*lx]),[.884*R,x+.12*k],[.872*R,x]],30));K.add(M,spin([[.884*R,x-.05*k],[.88*R,-.9*lx],[.99*R,-lx]],24));K.add(M,eight(R,x,.85*k));
  // down in the middle: the wall, the floor the nuts sit on, and a cap with their name across it
  K.add(M,spin([[.4*R,x],[.385*R,x-.08*k],[.372*R,x-1.45*k],[2.2*k,x-1.5*k]],18));K.add(M,spin([[2.36*k,x-1.5*k],[2.36*k,x-.8*k],[2.2*k,x-.68*k],[.01,x-.66*k]],20));
  if(hub!=='bare'){const chrome=m.chrome??=weather(std('#d3d7d8',.28,{metalness:.35}),{hold:.4,fade:.15});for(let i=0;i<6;i++){const a=(i+.25)/6*TAU;K.add(chrome,put(cyl(.4*k,.72*k,6,.36*k),0,0,0,0,0,-PI/2),x-1.12*k,Math.cos(a)*2.78*k,Math.sin(a)*2.78*k)}}
  else for(let i=0;i<6;i++){const a=(i+.25)/6*TAU;K.add(m.pit??=weather(std('#0f0f10',.95),{hold:.15}),raw(new T.CircleGeometry(.4*k,9)).rotateY(PI/2),x-1.46*k,Math.cos(a)*2.78*k,Math.sin(a)*2.78*k)}
  {const W=word('cap','METHOD',12),h=.0052*k;K.add(m.mark??=weather(std('#e9ebe9',.6),{hold:.15}),tri3(W.o.flatMap(([L,H])=>{const l=[L,...H].flat();return T.ShapeUtils.triangulateShape(L.map(p=>new T.Vector2(...p)),H.map(q=>q.map(p=>new T.Vector2(...p)))).flatMap(t=>t.flatMap(i=>[x-.64*k,(l[i][1]-50)*h,(W.w/2-l[i][0])*h]))})))}
  // the valve
  K.add(m.black,put(cyl(.0046,.034,6),0,0,0,0,0,PI/2),lx*.86,-R*.868,0);
  if(v.o.tires.beadlock){K.add(m.accent,spin([[R*.80,lx*.93],[R*.82,lx*1.06],[R*1.05,lx*1.06],[R*1.09,lx*.88]],30));for(let i=0;i<20;i++){const a=i/20*TAU;K.add(m.brass,put(cyl(.0085,.014,6),0,0,0,0,0,PI/2),lx*1.065,Math.sin(a)*R*.94,Math.cos(a)*R*.94)}}return K}
return{Form,form,inset,along,both,rays,ROW,rowY,sideX,make,
  // what the van borrows
  kit:{slim,flip,skin,hem,part,word,spell,tidy,shop,spin},
  /* called the first time anything asks for this body. By then everything else has loaded */
  join(){const R=RigView.prototype;if(R.runner)return'runner';R.runner=function(){make(this)};if(typeof CABS!=='undefined'){CABS.runner=cab;HELMS.runner=wheel;SCREENS.tray=tray}
    const mine=v=>v.o.body.style==='runner',rails=R.rails,exhaust=R.exhaust;
    // the frame stops short of the bumpers on this one, since they're only plastic
    R.rails=function(...a){if(!mine(this))return rails.apply(this,a);const P=this.P;this.P={...P,nose:P.nose-.20,tail:P.tail-.13};rails.apply(this,a);this.P=P};
    // and the tailpipe comes out on the other side: behind the passenger's back tire, turned out a little
    R.exhaust=function(e,y0){if(!mine(this))return exhaust.apply(this,arguments);const{K,m,zl,rx,P}=this,y=this.rb,mid=(this.zf+zl)/2,a=P.axles.at(-1),x=-(rx-.125),z1=mid-.20,z2=Math.max(z1-.55,zl+.52),over=Math.max(this.ry(zl)-.005,a.y+a.portal+.075+Math.min(.10,a.susp.up*.6)),T_=this.W/37.9/IN,out=-24*IN*T_,end=this.zT+.135,yt=this.yr+.012,rail=railOf(this),low=Math.min(yt,this.ry(zl-.75)+rail.up-rail.h/2-.036),M=m.exh;
      K.add(M,pipe([[-.17,y0+.10,e-.05],[-.23,y0,e-.16],[x,y-.005,e-.40],[x,y-.005,z1+.01]],.026,6));if(z1-z2>.12){K.add(M,put(cyl(.085,z1-z2,12),0,0,0,PI/2,0,0,[1.25,1,.72]),x,y-.002,(z1+z2)/2);for(const z of[z1-.03,z2+.03])K.add(m.frame,chunk(.19,.12,.016,.03),x,y-.002,z)}
      K.add(M,pipe([[x,y-.005,z2+.02],[x,lerp(y,over,.3),Math.max(zl+.36,z2-.06)],[x+.016,over,zl+.16],[x+.016,over,zl-.14],[x+.004,over,zl-.54],[x-.05,low,zl-.68],[lerp(x,out,.62),low,lerp(zl-.68,end,.55)],[out,yt,end]],.028,7));
      const d=[-.16,-.10,-1],l=Math.hypot(...d),q=k=>[out+d[0]/l*k,yt+d[1]/l*k,end+d[2]/l*k];this.tip_=this.tail_={p:q(.055),d:d.map(k=>k/l),r:.030};K.add(m.chrome??=weather(std('#d3d7d8',.28,{metalness:.35}),{hold:.4,fade:.15}),pipe([q(-.10),q(.05)],.036,10));K.add(m.black,pipe([q(.045),q(.0512)],.030,10));K.add(m.frame,bar([out,yt+.02,end+.10],[-rx,this.ry(end+.12)-.03,end+.12],.02,.012))};
    // Bilstein 5100s are bare zinc with a blue label, and Old Man Emu's coils are black
    const tools=R.tools;R.tools=function(){tools.apply(this,arguments);if(!mine(this))return;const{m}=this,q=this.proto,make=f=>{const K=new Kit(-1,2),g=new T.Group();f(K);K.fuse(g,this.fused);return g.userData.fused.geometry},ring=(M,r,y,h,n=10,cap)=>K=>K.add(M,put(cap?cyl(r,h,n):raw(new T.CylinderGeometry(r,r,h,n,1,true)),0,y,0)),W_=this.o.axles[0].suspension?.name||'';
      if(!/bilstein/i.test(W_))return;const blue=m.label??=weather(std('#1f4f9c',.5),{hold:.7,fade:.3}),gold=m.gold??=weather(std('#e8b92c',.5),{hold:.7,fade:.3});
      q.shU=this.strutG.shU=make(K=>{ring(m.accent,.0285,.5,1)(K);ring(blue,.0292,.52,.34)(K);for(const y of[.34,.70])ring(gold,.0294,y,.03)(K);ring(m.black,.0315,.975,.05,10,1)(K);ring(m.steel,.040,.045,.05,8,1)(K)});
      // wound at the length it sits at, so stretching it to fit doesn't squash the wire flat
      const p=[],L=.38;for(let i=0;i<=49;i++){const k=i/49*TAU*7;p.push([Math.cos(k)*.056,i/49*L,Math.sin(k)*.056])}q.coil=this.strutG.coil=make(K=>K.add(m.trim,put(pipe(p,.0085,4),0,0,0,0,0,0,[1,1/L,1])))};
    // yellow fog lights count as fog lights. For as long as it takes to read them off, they're in with the rest of the LEDs
    const tag=R.tagLamps;R.tagLamps=function(){const{K,m}=this,F=m.fog&&K.b.get(m.fog);if(!F)return tag.apply(this,arguments);const L=K.b.get(m.led),n=L?.length;if(L)L.push(...F);else K.b.set(m.led,[...F]);tag.call(this);if(L)L.length=n;else K.b.delete(m.led)};
    // and at night they get a halo like the other lamps do, only yellow
    if(typeof Overlook!=='undefined'){const G=Overlook.glows;Overlook.glows=function(view){G.apply(this,arguments);if(this.glow&&view.o.body.style==='runner')for(const h of this.glow.children){const m=h.material;
      // the headlamps sit back from the bumper, so theirs comes a foot closer to you or the bumper cuts it off. And as you come around to the side a glow fades out, where it used to squash into a thin line
      if(h.position.z>view.zN-.45)m.vertexShader=m.vertexShader.replace('*.12;','*.36;');
      m.vertexShader='varying float f;'+m.vertexShader.replace('c.xyz+=r*q.x*.92+','f=smoothstep(.05,.6,r.x);c.x+=q.x*(.5*sign(r.x)+.45*r.x);c.xyz+=');m.fragmentShader='varying float f;'+m.fragmentShader.replace('*a*','*a*f*')}
      const q=this.glow?.children[0];if(q&&view.fogs)for(const p of view.fogs){if(view.lamps?.some(l=>l.out&&/fog/.test(l.name)&&l.at[0]*p[0]>0))continue;const h=q.clone(),M=h.material=q.material.clone();h.geometry=q.geometry.clone();M.uniforms.c.value.set(.05,.05);M.uniforms.s.value.set(.39,.35);M.fragmentShader=M.fragmentShader.replace('1.,.86,.62','1.,.68,.12');h.position.set(...p);this.glow.add(h)}}}
    // the ball mount goes on once the body's done, and comes off when there's a trailer
    const gear=R.gear,rec=R.receiver;R.gear=function(){const k=this.mountK;if(k){this.body.add(this.mount_=k.nooks(.05).fuse(new T.Group(),this.skin));delete this.mountK}gear.call(this)};R.receiver=function(){if(this.mount_)this.mount_.visible=false;rec.call(this)};
    // the wheels, for any rig that wants them, and in the room where you pick tires
    const rim=R.rimGeo;R.rimGeo=function(...a){return this.o.wheels?.style==='eight'?rimEight(this,...a):rim.apply(this,a)};
    if(typeof TireCut!=='undefined'){const C=TireCut.prototype,face=C.faceOn;C.faceOn=function(K,st,ra,xh,k,t){if(st!=='eight')return face.apply(this,arguments);const{m}=this,x=xh+t+.012*k;K.add(m.rim,eight(ra*1.13,x,.024*k));K.add(m.rim,this.turned([[x,.452*ra],[x-.034*k,.43*ra],[x-.036*k,.29*ra],[x-.016*k,.29*ra],[x-.013*k,.27*ra],[x-.013*k,.030],[xh-.010*k,.030],[xh-.010*k,.46*ra],[x-.02*k,.47*ra]],32))}}
    return'runner'}}})();
