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
  find(u,v){let best=null,far=-1e9;for(const t of this.T){const b=t.box;if(u<b[0]-9||u>b[2]+9||v<b[1]-9||v>b[3]+9)continue;const w=this.mix(t,u,v),m=Math.min(w[0]*t.h[0],w[1]*t.h[1],w[2]*t.h[2]);if(m>far){far=m;best=t;if(m>=0)break}}return best}
  // that spot on the truck. d: how far off the surface
  lay(t,u,v,d=0){const w=this.mix(t,u,v),o=[0,0,0],n=[0,0,0];for(let i=0;i<3;i++)for(let k=0;k<3;k++){o[k]+=w[i]*t.q[i].p[k];n[k]+=w[i]*t.q[i].n[k]}if(d){const l=Math.hypot(...n)||1;for(let k=0;k<3;k++)o[k]+=n[k]/l*d}return o}
  at(u,v,d=0){return this.lay(this.find(u,v),u,v,d)}
  // a panel: the outline, holes in it, and how far off the surface it stands. Comes back as loose triangles, in inches
  cut(loop,holes=[],d=0){const all=[loop,...holes].flat(),F=T.ShapeUtils.triangulateShape(loop.map(p=>new T.Vector2(...p)),holes.map(h=>h.map(p=>new T.Vector2(...p)))),out=[],by=new Map();
    for(const f of F){const t=f.map(i=>all[i]),x0=Math.min(t[0][0],t[1][0],t[2][0]),x1=Math.max(t[0][0],t[1][0],t[2][0]),y0=Math.min(t[0][1],t[1][1],t[2][1]),y1=Math.max(t[0][1],t[1][1],t[2][1]);
      for(const q of this.T){if(q.box[0]>x1||q.box[2]<x0||q.box[1]>y1||q.box[3]<y0)continue;let P=t;for(let i=0;i<3&&P.length;i++){const a=q.q[i],b=q.q[(i+1)%3],side=p=>(b.u-a.u)*(p[1]-a.v)-(b.v-a.v)*(p[0]-a.u),N=[];for(let j=0;j<P.length;j++){const p=P[j],r=P[(j+1)%P.length],s=side(p),e=side(r),S=Math.abs(s)<1e-7?0:s,E=Math.abs(e)<1e-7?0:e;if(S>=0)N.push(p);if(S*E<0){const k=S/(S-E);N.push([p[0]+(r[0]-p[0])*k,p[1]+(r[1]-p[1])*k])}}P=N}
        if(P.length>2)by.has(q.r)?by.get(q.r).push([q,P]):by.set(q.r,[[q,P]])}}
    // the same corner worked out from both sides of a line comes out a hair different, and you'd see daylight through that
    const put=(q,p)=>this.lay(q,p[0],p[1],d).map(k=>Math.round(k*2048)/2048);
    for(const l of by.values()){const w=this.sew(l,all);if(w){for(const p of w)out.push(...put(p.q,p));continue}
      for(const[q,P]of l){if(Math.abs(area2(P))<2e-5)continue;const W=P.map(p=>put(q,p));for(let j=1;j<W.length-1;j++)out.push(...W[0],...W[j],...W[j+1])}}
    return out}
  // pieces of one flat, sewn back into the fewest triangles that cover the same spot. Lines two pieces share cancel out, and what's left is the edge of it. Comes back empty if that didn't work out
  sew(l,keep){const at=[],out=[],E=new Map(),near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])<6e-4,id=(q,p)=>{let i=at.findIndex(w=>near(w,p));if(i<0){i=at.length;const w=[p[0],p[1]];w.q=q;at.push(w)}return i};let all=0,got=0;
    for(const[q,P]of l){const A=area2(P);all+=Math.abs(A);const I=P.map(p=>id(q,p)).filter((k,i,L)=>k!==L[(i+L.length-1)%L.length]);if(A<0)I.reverse();if(I.length>2)I.forEach((a,i)=>{const b=I[(i+1)%I.length],back=E.get(b);if(back?.includes(a)){back.splice(back.indexOf(a),1)}else E.has(a)?E.get(a).push(b):E.set(a,[b])})}
    const loops=[];for(const[a,L]of E)while(L.length){const P=[a];let i=L.pop();while(i!==a){P.push(i);const n=E.get(i);if(!n?.length||P.length>999)return null;const p=at[P.at(-2)],c=at[i],turn=k=>{const e=[c[0]-p[0],c[1]-p[1]],f=[at[k][0]-c[0],at[k][1]-c[1]];return Math.atan2(e[0]*f[1]-e[1]*f[0],e[0]*f[0]+e[1]*f[1])};let j=0;for(let k=1;k<n.length;k++)if(turn(n[k])>turn(n[j]))j=k;i=n.splice(j,1)[0]}
      // a corner in the middle of a straight line goes, unless it's one of the panel's own or three flats meet there
      for(let k=0;k<P.length&&P.length>3;){const p=at[P[(k+P.length-1)%P.length]],c=at[P[k]],n=at[P[(k+1)%P.length]],x=(c[0]-p[0])*(n[1]-c[1])-(c[1]-p[1])*(n[0]-c[0]);if(Math.abs(x)<4e-4*Math.hypot(n[0]-p[0],n[1]-p[1])&&!keep.some(q=>near(q,c))&&!this.V.some(w=>w.r.size>2&&near([w.u,w.v],c)))P.splice(k,1);else k++}
      loops.push(P.map(i=>at[i]))}
    const big=loops.filter(P=>area2(P)>1e-5),gone=loops.filter(P=>area2(P)<-1e-5),within=(p,L)=>{let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++)if((L[i][1]>p[1])!==(L[j][1]>p[1])&&p[0]<(L[j][0]-L[i][0])*(p[1]-L[i][1])/(L[j][1]-L[i][1])+L[i][0])c=!c;return c},v2=L=>L.map(p=>new T.Vector2(...p));
    for(const P of big){const H=gone.filter(h=>within([(h[0][0]+h[1][0])/2,(h[0][1]+h[1][1])/2],P)),a=[P,...H].flat();for(const f of T.ShapeUtils.triangulateShape(v2(P),H.map(v2))){const t=f.map(i=>a[i]),A=Math.abs(area2(t));got+=A;if(A>2e-5)out.push(...t)}}
    return Math.abs(got-all)<2e-4+all*2e-4?out:null}
  // where a line from a to b crosses the creases, as shares of the way along
  marks(a,b){const l=[0,1],du=b[0]-a[0],dv=b[1]-a[1];for(const t of this.T){if(t.box[0]>Math.max(a[0],b[0])||t.box[2]<Math.min(a[0],b[0])||t.box[1]>Math.max(a[1],b[1])||t.box[3]<Math.min(a[1],b[1]))continue;for(let i=0;i<3;i++){if(!t.bend[i])continue;const p=t.q[i],q=t.q[(i+1)%3],eu=q.u-p.u,ev=q.v-p.v,D=du*ev-dv*eu;if(Math.abs(D)<1e-9)continue;const k=((p.u-a[0])*ev-(p.v-a[1])*eu)/D,s=((p.u-a[0])*dv-(p.v-a[1])*du)/D;if(k>.001&&k<.999&&s>-.001&&s<1.001)l.push(k)}}return l.sort((x,y)=>x-y).filter((k,i)=>!i||k-l[i-1]>.0015)}
  // a strip between two lines with the same number of corners. da, db: how far off the surface each one is
  band(A,B,da,db,shut=true,G=this){const o=[],n=A.length;for(let i=0;i<(shut?n:n-1);i++){const a=A[i],b=A[(i+1)%n],c=B[i],d=B[(i+1)%n],m=[...new Set([...this.marks(a,b),...G.marks(c,d)])].sort((x,y)=>x-y).filter((k,j,l)=>!j||k-l[j-1]>.0015),on=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];let P=null;for(const k of m){const q=[this.at(...on(a,b,k),da),G.at(...on(c,d,k),db)];if(P)o.push(...P[0],...q[0],...q[1],...P[0],...q[1],...P[1]);P=q}}return o}
  // the same line, laid on the truck, with a corner everywhere it crosses a crease
  line(A,d=0,shut=false){const o=[],n=A.length;for(let i=0;i<(shut?n:n-1);i++){const a=A[i],b=A[(i+1)%n];for(const k of this.marks(a,b))if(k<1)o.push(this.at(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,d))}if(!shut)o.push(this.at(...A[n-1],d));return o}
}
// an outline pulled in by d all the way around, or let out if d is less than nothing
const inset=(L,d)=>{const n=L.length;let A=0;for(let i=0;i<n;i++){const a=L[i],b=L[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const s=A>0?1:-1;return L.map((p,i)=>{const a=L[(i-1+n)%n],b=L[(i+1)%n],e=(q,r)=>{const l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return[-(r[1]-q[1])/l*s,(r[0]-q[0])/l*s]},m=e(a,p),k=e(p,b),x=m[0]+k[0],y=m[1]+k[1],g=2/Math.max(.55,x*x+y*y);return[p[0]+x*g*d/1,p[1]+y*g*d/1]})};
// straight between the numbers in a list of [at, how much]
const along=(l,t)=>{const up=l[0][0]<l.at(-1)[0],L=up?l:[...l].reverse();if(t<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(t<=L[i][0])return lerp(L[i-1][1],L[i][1],(t-L[i-1][0])/(L[i][0]-L[i-1][0]));return L.at(-1)[1]};
// loose triangles, over on the other side of the truck. both: on this side and that one
const flip=l=>{const o=[];for(let i=0;i<l.length;i+=9)o.push(-l[i],l[i+1],l[i+2],-l[i+6],l[i+7],l[i+8],-l[i+3],l[i+4],l[i+5]);return o},both=l=>[...l,...flip(l)];
// a ring of corners between two outlines around the same middle, matched up by which way they are from it
const rays=(L,c,A)=>A.map(a=>{const x=Math.cos(a),y=Math.sin(a);let best=null,r=0;for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1],ex=q[0]-p[0],ey=q[1]-p[1],D=x*ey-y*ex;if(Math.abs(D)<1e-9)continue;const k=((p[0]-c[0])*ey-(p[1]-c[1])*ex)/D,s=((p[0]-c[0])*y-(p[1]-c[1])*x)/D;if(k>0&&s>=-1e-6&&s<=1+1e-6&&(!best||k<r)){r=k;best=[c[0]+x*k,c[1]+y*k]}}return best||L[Math.hypot(L[0][0]-c[0],L[0][1]-c[1])<1e-6?0:Math.abs(Math.atan2(L[0][1]-c[1],L[0][0]-c[0])-a)<Math.abs(Math.atan2(L.at(-1)[1]-c[1],L.at(-1)[0]-c[0])-a)?0:L.length-1]});
// a sheet over rows of corners. Each square's cut across its shorter way, so it follows the shape
const skin=R=>{const o=[],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);for(let i=0;i<R.length-1;i++)for(let j=0;j<R[i].length-1;j++){const a=R[i][j],b=R[i][j+1],c=R[i+1][j+1],d=R[i+1][j];if(far(a,c)<=far(b,d))o.push(...a,...b,...c,...a,...c,...d);else o.push(...a,...b,...d,...b,...c,...d)}return o};
// the part of a line where f comes out above nothing, cut off clean at the ends
const part=(L,f)=>{const o=[];L.forEach((p,i)=>{const q=L[i-1];if(q){const a=f(q),b=f(p);if(a*b<0)o.push(q.map((v,k)=>v+(p[k]-v)*a/(a-b)))}if(f(p)>=0)o.push(p)});return o};


/* ---------- lettering ----------
   Letters cut out of vinyl, or cast into a badge. Each one is [how wide, its outline, any holes or extra bits], in hundredths of a capital's height. They're cut out of the same pattern the panels are, so they wrap over whatever they're stuck on, and they go in with the rest of the body, so they cost nothing extra to draw.
   vinyl: Toyota's own plain capitals, drawn by hand. badge: traced from Russo One. heavy: traced from Archivo Black. Both of those are open fonts (SIL OFL 1.1) */
const round_=(cx,cy,a,b,n=14,q=.72)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*TAU,c=Math.cos(t),s=Math.sin(t);return[Math.round(cx+a*Math.sign(c)*Math.abs(c)**q),Math.round(cy+b*Math.sign(s)*Math.abs(s)**q)]}).flat();
let FACE_;const FACE=()=>FACE_??={
  vinyl:{T:[87,[2,100,85,100,85,79,55,79,55,0,32,0,32,79,2,79]],O:[108,round_(54,50,51,52),round_(54,50,28,-30)],Y:[98,[0,100,27,100,49,64,71,100,98,100,60.5,42,60.5,0,37.5,0,37.5,42]],A:[106,[42,100,64,100,106,0,80,0,72.5,20,33.5,20,26,0,0,0],[41,39,65,39,53,72]]},
  badge:{'4':[93,[37,100,66,100,31,40,56,40,56,61,81,61,81,40,91,40,91,20,81,20,81,0,56,0,56,20,3,20,3,40]],R:[103,[9,100,72,100,90,93,97,78,97,50,92,39,81,31,99,0,71,0,54,30,34,30,34,0,9,0],[70,77,65,80,34,80,34,50,68,51,71,57]],U:[107,[99,100,98,24,93,7,86,1,74,-1,34,-1,19,2,12,9,9,20,9,100,34,100,34,25,36,21,43,19,66,19,72,22,73,100]],N:[104,[96,0,69,0,34,60,34,0,9,0,9,100,36,100,70,40,70,100,96,100]],E:[91,[88,0,9,0,9,100,88,100,88,80,34,80,34,61,76,61,76,41,34,41,34,20,88,20]],S:[96,[83,100,83,80,37,80,31,77,30,69,35,61,71,60,85,53,91,36,91,19,86,7,79,1,68,-1,6,1,6,21,59,19,66,25,66,39,26,39,9,47,4,67,9,91,26,100]],'5':[86,[7,100,76,100,76,80,33,80,33,61,65,61,79,51,83,22,80,11,75,4,56,-1,3,1,3,21,51,19,57,25,57,37,52,41,7,41]]},
  heavy:{P:[105,[11,0,11,100,69,100,87,93,95,84,99,72,98,56,91,43,76,33,43,32,43,0],[43,56,63,58,66,64,64,73,58,76,43,76]],M:[137,[9,100,54,100,69,42,85,100,128,100,128,0,97,0,99,68,80,0,55,0,36,68,38,0,9,0]],E:[105,[11,100,97,100,97,76,43,76,43,62,89,62,89,39,43,39,43,24,98,24,98,0,11,0]],T:[105,[36,0,36,74,3,74,3,100,101,100,101,74,68,74,68,0]],H:[121,[11,100,43,100,43,64,78,64,78,100,110,100,110,0,78,0,78,38,43,38,43,0,11,0]],O:[121,[115,50,111,28,100,11,83,2,60,-2,38,2,21,11,10,28,7,50,10,72,21,89,38,98,60,102,83,98,100,89,111,72],[79,32,82,55,78,70,65,77,48,74,39,57,40,40,44,30,51,24,63,22,71,25]],D:[113,[11,0,11,100,66,99,93,88,103,72,107,50,103,28,93,12,66,1],[43,24,62,25,72,36,72,64,62,75,43,76]],R:[113,[109,0,73,0,55,36,43,36,43,0,11,0,11,100,77,100,97,91,105,77,105,63,98,49,86,42],[43,59,67,59,72,64,72,72,66,77,43,77]],A:[113,[38,100,75,100,112,0,78,0,74,14,39,14,34,0,1,0],[45,36,67,36,56,72]],C:[113,[10,28,7,44,8,67,14,81,27,94,46,101,74,100,90,93,101,81,107,59,76,59,71,73,60,78,47,74,40,62,41,36,45,27,52,23,69,25,75,31,77,41,107,41,102,19,87,4,64,-2,36,2,20,11]],W:[145,[1,100,34,100,46,43,58,100,89,100,101,43,113,100,145,100,121,0,86,0,73,61,59,0,24,0]],L:[97,[11,100,43,100,43,26,94,26,94,0,11,0]],S:[105,[11,14,6,34,37,34,40,24,49,21,63,23,67,28,62,33,28,43,14,52,8,70,15,90,31,99,53,102,74,99,90,90,95,81,97,69,67,69,64,77,56,80,45,78,41,73,44,68,82,58,95,48,100,29,91,9,74,0,50,-2,26,3]],B:[113,[11,0,11,100,79,100,97,93,104,82,104,67,98,58,88,52,100,46,106,36,107,21,100,9,82,0],[43,23,70,24,74,28,74,36,69,40,43,40],[43,61,68,62,72,66,72,73,66,78,43,78]],I:[57,[12,0,12,100,44,100,44,0]],N:[121,[11,100,39,100,81,51,81,100,110,100,110,0,82,0,40,49,40,0,11,0]],F:[97,[92,100,92,76,43,76,43,59,85,59,85,36,43,36,43,0,11,0,11,100]],G:[121,[11,23,7,44,9,67,15,81,29,94,49,101,75,101,95,94,107,82,112,64,81,64,77,73,66,78,48,74,40,62,39,43,43,32,48,26,68,23,78,28,81,35,59,35,59,56,112,56,112,0,95,0,92,10,67,-1,39,0,22,8]],o:[97,[92,38,89,21,80,9,66,1,48,-2,30,1,17,8,8,21,5,38,8,56,17,68,30,76,48,78,66,76,80,68,89,56],[59,22,63,34,61,52,55,58,42,58,34,46,36,24,45,18]],d:[97,[18,4,10,14,6,29,6,52,12,66,21,75,34,78,47,77,59,70,59,105,88,105,88,0,65,0,62,11,55,3,42,-2],[55,23,59,34,58,50,51,56,41,56,34,46,36,25,44,20]],r:[65,[9,0,9,77,32,77,34,65,46,77,64,77,64,53,47,51,39,44,38,0]],i:[48,[10,0,10,77,39,77,39,0],[10,86,10,105,39,105,39,86]],c:[97,[7,25,8,56,14,66,27,75,43,78,65,76,79,70,88,60,91,46,63,46,59,56,52,59,40,57,35,50,35,27,42,19,58,20,64,31,91,31,86,14,73,3,53,-2,30,1,14,11]],h:[97,[9,0,9,105,38,105,38,69,50,77,65,78,78,74,86,65,88,0,59,0,59,49,56,55,50,57,42,54,38,48,38,0]],n:[97,[9,0,9,77,32,77,34,65,44,74,58,78,71,77,82,71,88,53,88,0,59,0,59,49,56,55,50,57,42,54,38,48,38,0]],X:[113,[113,0,74,0,56,31,37,0,1,0,36,53,4,100,43,100,58,74,74,100,110,100,77,53]],a:[97,[6,10,5,27,14,40,31,45,57,47,56,56,49,60,38,58,35,53,7,53,8,62,14,70,30,77,51,78,69,75,82,67,86,57,87,22,89,18,96,18,96,1,73,-1,60,8,44,0,25,-1,15,1],[34,20,41,16,52,19,57,24,57,33,38,30,34,26]]}};
// a word as a list of shapes, each [outline, holes], starting from nothing, with how wide it came out
const word=(face,text,gap=0)=>{const turn=l=>{let a=0;for(let i=0,n=l.length;i<n;i+=2)a+=l[i]*l[(i+3)%n]-l[(i+2)%n]*l[i+1];return a},o=[];let x=0;for(const ch of text){if(ch===' '){x+=38;continue}const[w,...L]=FACE()[face][ch],s=turn(L[0]);for(const l of L){const P=[];for(let i=0;i<l.length;i+=2)P.push([x+l[i],l[i+1]]);if(turn(l)*s>0)o.push([P,[]]);else o.at(-1)[1].push(P)}x+=w+gap}return{w:x-gap,o}};
/* that word on a surface. at: where the middle of it goes. h: how tall. way: 1 if the pattern runs the way you read it, -1 if it runs backwards. tilt: how much it climbs. lean: how much the letters slant */
const spell=(F,face,text,at,h,{d=.06,way=1,tilt=0,lean=0,gap=0,wide=1}={})=>{const W=word(face,text,gap),k=h/100,q=([x,y])=>{const a=(x-W.w/2+lean*(y-50))*k*wide,b=(y-50)*k;return[at[0]+way*a,at[1]+b+tilt*a]};return W.o.flatMap(([L,H])=>F.cut(L.map(q),H.map(l=>l.map(q)),d))};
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
  ZU=[-19,-20.2,-22.4,-24.5,-28.4,-32.4,-36,-39.6,-44.4,-52,-60,-76,-95,-104.5,-112,-118,-124,-130,-134.5,-138,-141,-144.6];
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
/* ---------- the front of it ----------
   The bumper from above, the same way as CORNER. SET: how far back from there the face leans at each height, for each of those spots */
const NOSE=[[0,0,36.3],[9,9,36.2],[17,17,35.2],[24.3,24,33.2],[29.3,28.5,31],[34,31.8,27.6],[38.9,33.9,23.2],[43.7,34.9,18.5],[50.2,35.3,12]],
  SET=[[45,[7.4,7.4,8.1,8.5,8.4,6.7,4.6,1.6,1.1]],[42.5,[5.2,5.2,5.6,6.4,6.4,4.6,2.7,.9,.5]],[40.5,[4,4,4.3,5.2,5,3.5,1.9,.5,.2]],[37.5,[2.6,2.6,2.9,3.8,3.6,2.3,1,.2,.1]],[34,[1.4,1.4,1.6,2.2,2,1.2,.5,.1,0]],[31,[.35,.35,.5,.9,.8,.5,.2,0,0]],[28,[0,0,0,0,0,0,0,0,0]],[23,[0,0,0,0,0,0,0,0,0]],[20.5,[.6,.6,.6,.6,.55,.45,.3,.15,.1]],[18.6,[2.2,2.2,2.2,2.1,1.9,1.6,1.1,.6,.4]],[17,[5,5,5,4.8,4.4,3.6,2.6,1.7,1.2]]];
const forms={
  nose:()=>new Form([SET.map(([y,l])=>[0,9,17,20.6,24.3,29.3,34,38.9,43.7,50.2].map(u=>{const d=along(NOSE.map((p,i)=>[p[0],l[i]]),u),L=NOSE.map(([a,x,z],i)=>{const p=NOSE[Math.max(0,i-1)],q=NOSE[Math.min(NOSE.length-1,i+1)],m=i?q[1]-p[1]:1,n=i?q[2]-p[2]:0,h=Math.hypot(m,n);return[a,x+n/h*d,z-m/h*d]});return[u,y,along(L.map(p=>[p[0],p[1]]),u),y,along(L.map(p=>[p[0],p[2]]),u)]}))],[.4,.3,1]),
  corner:()=>new Form([TUCK.map(([y,d])=>inward(CORNER,d).map(([u,x,z])=>[u,y,x,y,z]))],[.4,0,-1]),
  hatch:()=>new Form([HATCH.map(([y,z,g,x,b])=>[0,.42,.82,1].map(t=>[t*g,y,t*g,y,z+.0058*(t*g)**2]).concat([[g+3.4,y,lerp(g,x,.55),y,lerp(z+.0058*g*g,b,.42)],[33,y,x,y,b]]))],[.2,0,-1]),
  side:()=>new Form([ZL.map(z=>ROW.map((_,i)=>[z,rowY(i,z),sideX(i,z),rowY(i,z),z])),ZU.map(z=>{const t=topY(z),b=along(BEND,z)*.9;return[[z,rowY(7,z),sideX(7,z),rowY(7,z),z],...[[1.45,0],[.55,.9],[0,2.1]].map(([d,r])=>[z,t-d,lean(t-d)-r+b,t-d,z])]})],[1,0,0]),
  fender:()=>new Form([[23.4,22,20.7,19,17,14.5,10,5,0,-5,-9,-14.2,-18,-20.2,-22.4,-24].map(z=>{const s=shoulder(z),c=xy(CREST,z),e=xy(EDGE,z);return[...ROW.slice(0,6).map((_,i)=>[z,rowY(i,z),sideX(i,z),rowY(i,z),z]),[z,s,sideX(6,z),s,z],[z,s+2,c[0],c[1],z],[z,s+4,e[0],e[1],z]]})],[1,.3,0])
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
    // Lamps go on one side at a time, so you can break the left one and still have the right one
    tone=K.n,flat=[],add=(M,l,one,even)=>{if(!one&&[m.lamp,m.led,m.tail,m.amber,m.fog].includes(M)){for(const q of[l,flip(l)])K.add(M,geo(q));return}const n=K.n,p=M===m.paint,g=geo(one?l:both(l));if(p)K.n=tone;K.add(M,g);if(p)K.n=Math.max(n,tone)+1;if(even)flat.push(g)},
    // something made from a shape in art.js, where it goes in inches. s: 1 left, -1 right, 0 both
    put_=(M,g,x,y,z,rx=0,ry=0,rz=0,s=0)=>{for(const k of s?[s]:[1,-1])K.add(M,s?g:g.clone(),k*X(x),Y(y),Z(z),rx,k*ry,k*rz)},
    // a panel: a gap around it, a rolled edge, and some depth, over something black so you can't see through the gaps
    piece=(F,L,{holes=[],gap=.13,lip=.2,deep=.7,d=0,M=m.paint,one,back=1}={})=>{const a=inset(L,gap),b=inset(L,gap+lip);add(M,F.cut(b,holes,d),one,1);add(M,[...F.band(b,a,d,d-lip*.55),...F.band(a,a,d-lip*.55,d-deep)],one);if(back)add(m.black,F.band(inset(L,.9),inset(L,-.2),d-.62,d-.62),one)};
  // The nooks darken whatever has a lot going on near it, a corner at a time. That's right for a hinge and wrong for the middle of a door, where it looks like a smudge. So the big painted panels all share the average
  K.nooks=function(...a){const was=flat.map(g=>g.attributes.color.array.slice());Kit.prototype.nooks.apply(this,a);let s=0,n=0;const k=[0,0,0];flat.forEach((g,i)=>{const c=g.attributes.color.array,w=was[i],p=g.attributes.position.array;for(let j=0;j<c.length;j+=9){const ux=p[j+3]-p[j],uy=p[j+4]-p[j+1],uz=p[j+5]-p[j+2],vx=p[j+6]-p[j],vy=p[j+7]-p[j+1],vz=p[j+8]-p[j+2],A=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);n+=A;for(let q=0;q<3;q++)k[q]+=A*(c[j+q]/w[j+q]+c[j+3+q]/w[j+3+q]+c[j+6+q]/w[j+6+q])/3}});flat.forEach((g,i)=>{const c=g.attributes.color.array,w=was[i];for(let j=0;j<c.length;j++)c[j]=w[j]*k[j%3]/n});return this};
  // bright bits: badges, the trim on the lamps
  const got=k=>v.o.body.parts.some(p=>p.toLowerCase().includes(k)),chrome=v.m.chrome??=weather(std('#d3d7d8',.28,{metalness:.35}),{hold:.4,fade:.15}),S=form('side'),D=form('fender'),sill=18.7,belt=z=>rowY(7,z)-.05,tidy=L=>L.filter((p,i)=>{const q=L[(i+L.length-1)%L.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.25});

  /* ---- doors. Where a tire needs the room, the flare wins ---- */
  {const at=(L,y)=>along(L.map(p=>[p[1],p[0]]),y),fr=rim('front').slice(0,5),ys=[47.2,41.7,35.9,28.3,22.5,sill],front=ys.map(y=>[Math.min(at(SEAM.front,y),at(fr,y)-(big>1?.2:-9)),y]),
    rr=rim('door'),low=part(rr,p=>p[1]-sill),end=low.at(-1)[1],handle=(z,y)=>oval(z,y,5.2,1.8);
    const doors=[[tidy([[-22.35,belt(-22.35)],...front,[-66.98,sill],...SEAM.mid.slice(1,5).reverse(),[-66.35,belt(-66.35)]]),[-59,42.75]],
      [tidy([[-66.35,belt(-66.35)],...SEAM.mid.slice(1,5),[-66.98,sill],[low[0][0]-.1,sill],...low.slice(1),...SEAM.back.slice(0,3).reverse().filter(p=>p[1]>end+1&&p[1]<50),[-102.6,belt(-102.6)]]),[-95.6,44]]];
    for(const[L,[z,y]]of doors){const h=handle(z,y),i=inset(h,.55);piece(S,L,{holes:[h]});add(m.paint,[...S.band(h,i,0,-1),...S.cut(i,[],-1)]);
      // the pull, standing off a little cup you can get your fingers behind
      const H=(u,w,d)=>[[u,y-w],[u,y+w]].map(p=>S.at(...p,d)),bar_=[[z+4.75,.35,-.4],[z+4.4,.62,.55],[z+2.4,.72,.95],[z-2.4,.72,.95],[z-4.4,.62,.55],[z-4.75,.35,-.4]].map(q=>H(...q)),in_=[[z+4.75,.35,-.5],[z+4.2,.6,.1],[z+2.4,.7,.5],[z-2.4,.7,.5],[z-4.2,.6,.1],[z-4.75,.35,-.5]].map(q=>H(...q));add(m.paint,[...skin(bar_),...skin(bar_.map((r,i)=>[r[1],in_[i][1]])),...skin(bar_.map((r,i)=>[r[0],in_[i][0]]))])}}
  /* ---- the back quarter, and the skin that runs up around the doors and over to the windshield ---- */
  {const q=part(rim('rear'),p=>-104.9-p[0]),L=tidy([...SEAM.back.slice(0,3).reverse().filter(p=>p[1]>q[0][1]+.6),...FRAME.slice(0,-1),[-22.55,47.18],[-19.75,49.94],...TOP.slice(1,-1),[-129,67.75],[-131.9,64.3],[-135.5,60],[-138.7,54.8],[-140.4,50],[-139.6,49.1],[-135.4,48.9],[-133.7,47.9],[-133,44.8],[-134.3,43.2],[-138.3,40.1],[-140.4,39.2],[-140.2,38.2],[-139.5,35.4],[-138.1,34.6],[Math.min(-126.3,q.at(-1)[0]),34],...q.slice().reverse()]);
    piece(S,L,{holes:[PANE.quarter],gap:.10})}
  /* ---- front fenders ---- */
  {const q=part([...rim('front'),...rim('frontLow')],p=>p[1]-18.72),i=q.findIndex(p=>p[0]>0&&p[1]<33.35),e=i<0?q:q.slice(0,i),f=Math.min(q[0][0]-.3,-23.76);
    piece(D,tidy([[-22.25,47.1],...SEAM.front.slice(1,5),[f,18.72],...e,...(big>1.12?[]:[[14.9,33.3],[19.3,33.3],[20.7,33.75],[21.8,34.9],[22.3,36.8]]),[20.4,38.2],[19,39.6],[17.8,41.3],[17,shoulder(17)+.05],[18.8,shoulder(18.8)+1.9],[20.7,topV(20.7)],[17,topV(17)],[10,topV(10)],[-20.2,topV(-20.2)]]))}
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
    const zp=[-20.3,-24.5,-28.4,-32.4,-36.4,-37.2,-39.8,-44.4],edge=[...[-.01,.31,.59,.82,1].map(t=>off([G(t)[4]],.1)[0]),[23.3,65.68,-36.1],[23.4,66.05,-40],[23.4,66.85,-44.4]];add(m.black,skin(zp.map((z,i)=>[S.at(z,topY(z)-1.1,-.5),S.at(z,topY(z)-.02,-.12),edge[i]])));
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
    // the front edge folds down over the grille, and back over the lamps, where it'd hang down into them
    add(m.paint,skin([R[0].map(([x,y,z],i)=>[x,y-[1,1,.4,.1,.1,.1][i],z-[.5,.5,.8,1.4,1.4,1.2][i]]),...R]),0,1);add(m.black,skin([R.at(-1),lip(R.at(-1),.9,.1)]));add(m.black,skin([LINES[5].map(([x,y,z])=>[x+.35,y-.7,z]),LINES[5].map(([x,y,z])=>[x-.5,y-.7,z])]));
    // the tray the wipers sit in
    add(m.black,skin([lip(R.at(-1),.75,-.6),lip(R.at(-1),1,1.2).map(([x,y,z],i)=>[x,y+.1,z-i*.1]),base.length&&[0,12,20,25.5,28,30.2].map((x,i)=>[x,[47.9,48.1,48.5,49,49.35,49.6][i],[-13.7,-14.3,-15.7,-17.2,-18.1,-19.2][i]])]))}

  /* ---- the 2014 and up face. E is all of it in one piece, before anything's cut out of it ---- */
  const E=form('nose'),zu=z=>along(NOSE.map(p=>[p[2],p[0]]),z);
  const LENS=[[17.3,42.35],[21.3,42.0],[25.5,42.35],[29.6,42.9],[34.3,43.45],[39,43.9],[45,44.1],[44.4,41.3],[43.2,39.6],[41.8,38.2],[39.8,37.0],[36.4,36.45],[31.4,35.7],[27,34.6],[23.6,33.35],[18,33.1],[16.4,34.6],[17.4,38]],
    POCKET=[[22.9,31.2],[27.5,32.2],[33.4,32.6],[37.2,30.6],[37.6,26],[36.9,21.6],[33.4,20.1],[25.9,20.1],[24.2,24.5]];
  /* ---- headlamps: a dark dish with a projector and a high beam in it, amber at the outside end, and a clear cover over all of it ---- */
  {const L=inset(LENS,.10),I=inset(LENS,.42);add(m.black,[...E.band(L,I,.05,-.02),...E.band(L,L,.05,-1.2),...E.band(I,I,-.02,-1.6)]);add(m.trim,E.cut(I,[],-1.6));
    const disc=(M,u,y,r,d,n=14,k=1)=>{const O=Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return[u+r*Math.cos(a)*k,y+r*Math.sin(a)]});add(M,E.cut(O,[],d));return O},tube=(M,u,y,r1,r2,d1,d2,n=14)=>{const O=r=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return[u+r*Math.cos(a),y+r*Math.sin(a)]});add(M,E.band(O(r1),O(r2),d1,d2))};
    // the projector
    tube(chrome,31.2,39.5,2.35,1.75,-.55,-.8);tube(m.black,31.2,39.5,2.5,2.35,-1.6,-.55);disc(m.lamp,31.2,39.5,1.75,-.75,14);
    // the high beam, a shiny bowl with the bulb in the bottom of it
    tube(chrome,24.4,38.6,2.3,1.35,-.5,-1.35);tube(m.black,24.4,38.6,2.42,2.3,-1.6,-.5);disc(m.lamp,24.4,38.6,1.35,-1.3,12);
    // trim that runs along the bottom, down into the toe by the grille
    add(chrome,E.band([[18.3,34.0],[23.2,34.25],[27,35.6],[31.2,36.6],[36.2,37.25]],[[18.1,34.45],[23,34.8],[26.7,36.15],[31,37.15],[36,37.75]],-.7,-1,false));
    add(m.amber,E.cut([[38.9,42.7],[43.9,42.95],[43.5,41.4],[42.4,39.9],[39.3,39.6]],[],-.75));add(chrome,E.band([[36.4,42.4],[36.6,38.2]],[[37.9,42.6],[38.0,38.5]],-.8,-.8,false));add(m.glass,E.cut(I,[],-.02))}
  /* ---- grille. Black slats, and a painted bar across the middle with the badge on it ---- */
  {const G=[[0,42.45],[16.95,42.2],[17.05,38],[16.05,34.7],[15.2,33.35],[0,33.35]],e=G.slice(1,5);add(m.black,[...E.cut(G,[],-2.2),...E.band(G.slice(0,5),G.slice(0,5),0,-2.2,false)]);add(m.trim,E.band(e,e.map(([u,y])=>[u-.55,y]),.02,-.35,false));
    for(const y of[41.4,40.2,35.5,34.4]){const u=along([[33,14.6],[34.7,15.6],[38,16.6],[43,16.6]],y);add(m.trim,skin([[y+.22,-1.9],[y+.12,-.75],[y-.24,-.8],[y-.3,-1.9]].map(([q,d])=>[0,9,u].map(k=>E.at(k,q,d)))))}for(const u of[3.4,6.8,10.2,13.6])add(m.black,E.band([[u-.14,42.2],[u-.14,33.5]],[[u+.14,42.2],[u+.14,33.5]],-1.5,-1.5,false));
    const R=[[39.35,-1.5],[39.25,.15],[38.9,.5],[36.75,.55],[36.35,.2],[36.2,-1.5]],us=[0,9,16,17.2];add(m.paint,skin(R.map(([y,d])=>us.map((u,i)=>E.at(u-(i>2?Math.abs(y-37.8)*.18:0),y,i>2&&d>0?d-.35:d)))));
    const ring=(x,y,a,b,t,d)=>{const O=Array.from({length:20},(_,i)=>{const q=(i+.5)/20*TAU;return[x+a*Math.cos(q),y+b*Math.sin(q)]}),I=O.map(([p,q])=>[x+(p-x)*(1-t/a),y+(q-y)*(1-t/b)]),at=(L,e)=>[...L,L[0]].map(([p,q])=>{const r=E.at(Math.abs(p),q,e);return[p,q,r[2]]});return skin([at(I,.4),at(I,d),at(O,d),at(O,-.4)])};
    add(m.black,skin([[41.1,.3],[34.75,.45]].map(([y,d])=>[-3.6,0,3.6].map(x=>[x*(y>38?.72:.72),y,E.at(Math.abs(x),y,d)[2]]))),1);add(chrome,[...ring(0,37.85,3.35,2.3,.5,1.15),...ring(0,37.85,1.0,2.2,.42,1.1),...ring(0,38.9,2.15,.88,.4,1.1)],1)}
  /* ---- bumper cover, all paint: a bar under the grille, a leg down each side of the mouth, and around the corner to the flare ---- */
  {const f=[...rim('front').filter(p=>p[0]>0&&p[1]<33.6),...rim('frontLow')],end=y=>zu(along(f.map(p=>[p[1],p[0]]),y)),side=[33.2,31,28,25.5,23,21,19.1].map(y=>[end(y),y]),mouth=[[19.4,19.1],[18.7,21],[17.1,26.9],[16.2,28.2],[0,28.2]];
    const top=[[0,33.2],[15.2,33.2],[16.2,34.4],[17.9,32.95],[23.65,33.2],[27.05,34.45],[31.45,35.55],[36.45,36.3],[39.75,36.85]],seam=[[40.25,34.95],[41.35,33.85],[42.85,33.42],[end(33.35),33.4]],L=tidy([...top,...seam.slice(0,3),...side,...mouth]);
    add(m.paint,E.cut(L,[POCKET],0),0,1);add(m.paint,[...E.band(top,top,0,-1,false),...E.band([top.at(-1),...seam],[top.at(-1),...seam],0,-.6,false),...E.band(mouth,mouth,0,-1.6,false)]);add(m.black,E.band([[39.4,36.9],[39.9,34.7],[41.1,33.5],[42.75,33.05],[end(33),33]],[[40.3,37.3],[40.75,35.3],[41.7,34.3],[43,33.9],[end(33.8),33.8]],-.55,-.55,false));
    // the mouth, with slats in it
    add(m.black,[...E.cut([[0,28.3],[16.3,28.3],[17.2,26.9],[19.5,19],[0,19]],[],-1.7),...E.band([[0,19],[19.5,19]],[[0,19],[19.5,19]],-1.7,-.2,false)]);for(const y of[26.3,24.1,21.9]){const u=along([[19,19.2],[21,18.5],[26.9,16.9]],y);add(m.trim,skin([[y+.35,-1.7],[y+.22,-.7],[y-.3,-.75],[y-.4,-1.7]].map(([q,d])=>[0,9,u].map(k=>E.at(k,q,d)))))}
    // the pockets the fog lights sit in, black, with fins across the top half
    const P2=inset(POCKET,.9);add(m.trim,[...E.band(POCKET,P2,0,-1.9),...E.cut(P2,[],-1.9)]);for(const[y,a,b]of[[30.2,25.2,35.4],[28.6,25.3,36.3]])add(m.black,skin([[y+.3,-1.9],[y+.2,-.9],[y-.3,-1],[y-.4,-1.9]].map(([q,d])=>[a,lerp(a,b,.5),b].map(k=>E.at(k,q,d)))));
    const O=(r,n=14)=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return[30.2+r*Math.cos(a),24.2+r*Math.sin(a)]});add(m.black,[...E.band(O(2.75),O(2.75),-1.9,-.6),...E.band(O(2.75),O(2.1),-.6,-.75)]);const fog=got('fog light')?m.fog??=weather(std('#ffcf33',.35,{emissive:'#ffb000',emissiveIntensity:.45}),{hold:0}):m.lamp;if(m.fog){m.fog.userData.lit=1.7;const p=E.at(30.2,24.2);v.fogs=[1,-1].map(k=>[X(p[0])*k,Y(p[1]),Z(p[2])])}add(fog,[...E.band(O(2.1),O(1.25),-.8,-.42),...E.cut(O(1.25),[],-.42)]);
    // a lip along the bottom, painted, then the black tray that runs back under the motor
    const us=[0,9,17,20.6,24.3,29.3,34,38.9,41.2],V=[[19.25,-.4],[19.2,.35],[18.6,.55],[17.6,.3],[16.9,-.6]];add(m.paint,skin(V.map(([y,d])=>us.map((u,i)=>E.at(Math.min(u,end(19)-.1),y,i>7?d-.3:d)))),0,1);add(m.black,skin([[16.95,-.6],[16.3,-3.5],[15.9,-9]].map(([y,d])=>[0,17,24.3,29.3,34].map(u=>{const p=E.at(u,17,d);return[p[0],y,p[2]]}))))}

  /* ---- tailgate ---- */
  const B=form('corner'),H=form('hatch'),xg=y=>along(HATCH.map(h=>[h[0],h[2]]),y),plan=(u,d)=>{const L=inward(CORNER,-d),f=k=>along(L.map(p=>[p[0],p[k]]),u);return[f(1),f(2)]},off_=(u,d,y)=>{const[x,z]=plan(u,d);return[x,y,z]};
  {const top=48.75,low=27.65,E=[[0,top],[26.55,top],[26.95,top-.35],[26.95,low+.35],[26.6,low],[0,low]],P1=[[0,42],[12.6,42],[14.4,35.2],[0,35.2]],P2=[[0,41.3],[11.9,41.3],[13.2,36.1],[0,36.1]];
    // the plate sits in a hollow, so half of the gate goes around that
    add(m.paint,B.cut([...E,...P1.slice().reverse()],[],0),0,1);add(m.paint,[...B.band(P1,P2,0,-1,false),...B.cut(P2,[],-1),...B.band(E,E,0,-.8,false)]);
    add(m.black,B.band([[26.7,48.6],[26.7,27.3]],[[28.2,48.6],[28.2,27.3]],-.6,-.6,false));add(m.black,B.band([[0,48.4],[27,48.4],[34.9,48.7]],[[0,50.1],[25,50.1],[32.4,50.1]],-.6,-.5,false,H));
    // the bar over the plate. It's got the name on it, and the camera at one end
    const N=new Form([[42.5,45].map((y,i)=>[-14,-6.5,0,6.5,14].map(x=>{const p=B.at(Math.abs(x),y,[1,.92][i]);return[x,y,Math.sign(x)*p[0]||0,p[1],p[2]]}))],[0,0,-1]),t=[[-13.2,42.5],[13.2,42.5],[12.35,45],[-12.35,45]];
    add(m.steel,[...N.cut(t,[],0),...N.band(t,[[-13.4,42.2],[13.4,42.2],[12.2,45.5],[-12.2,45.5]],0,-1.1)],1);
    // seen from behind, so left is left
    add(m.black,spell(N,'badge','4RUNNER',[.35,43.7],1.6,{d:.05,way:-1,lean:.06,wide:1.3,gap:5}),1);put_(m.black,put(cyl(.013,.014,10),0,0,0,PI/2),-11.5,43.7,-149.2,0,0,0,1);
    // the plate
    add(m.white,skin([35.9,41.2].map(y=>[0,6].map(x=>[x,y,B.at(x,y,-.8)[2]]))));add(m.black,B.band([[6.1,35.8],[6.1,41.3]],[[6.35,35.8],[6.35,41.3]],-.85,-.85,false));
    // the three ovals
    const ring=(x,y,a,b,t,d)=>{const O=Array.from({length:20},(_,i)=>{const q=(i+.5)/20*TAU;return[x+a*Math.cos(q),y+b*Math.sin(q)]}),I=O.map(([p,q])=>[x+(p-x)*(1-t/a),y+(q-y)*(1-t/b)]),at=(L,e)=>[...L,L[0]].map(([p,q])=>{const r=B.at(Math.abs(p),Math.min(q,48.7),e);return[p,q,r[2]]});return skin([at(I,0),at(I,d),at(O,d),at(O,0)])};
    add(chrome,[...ring(0,47.0,2.75,1.88,.42,.55),...ring(0,47.0,.82,1.78,.34,.5),...ring(0,47.85,1.75,.72,.32,.5)],1)}
  /* ---- the back glass, with a gray blade down each side and a strip under it ---- */
  {const L=[[0,49.7],[xg(49.7),49.7],[xg(54.8),54.8],[xg(60),60],[xg(64.4),64.4],[0,64.4]],e=L.slice(1,5),w=e.map(([u,y])=>[u+2.9,y]);dark(H.cut([[0,49.7],[xg(49.7)+2.8,49.7],...w.slice(1).map(([u,y])=>[u-.1,y]),[0,64.4]],[],-.12));
    // the glass goes on up behind the spoiler. From above you'd see daylight over the top of it otherwise
    add(m.black,skin([64.1,65.9].map(y=>[0,9.5,19,27.1].map(x=>H.at(x,y,-.16)))));
    // the blade: thick along the inside, and it runs out to nothing near the top
    const T_=[[49.75,0,2.85],[51,-.35,2.85],[54.8,-.1,2.8],[60,.55,2.75],[62.3,1.3,2.7],[62.9,2.1,2.65]];add(m.iron,skin(T_.map(([y,a,b])=>[H.at(xg(y)+a,y,-.1),H.at(xg(y)+a+.12,y,.5),H.at(xg(y)+b-.35,y,.3),H.at(xg(y)+b,y,-.1)])));
    add(m.trim,skin([[49.05,-.3],[49.15,.32],[49.75,.38],[49.95,-.1]].map(([y,d])=>[0,.42,.82,1.13].map(k=>H.at(k*xg(y),y,d)))));
    // the painted part either side of it, out to where the body starts
    const o=[[xg(49.2)+2.95,49.15],...w,[xg(65)+2.95,65],[32.2,65],[32.2,49.6],[31.4,49.15]];add(m.paint,H.cut(o,[],0),0,1);add(m.paint,[...H.band([[32.2,65],[32.2,49.6],[31.4,49.15]],[[32.2,65],[32.2,49.6],[31.4,49.15]],0,-.8,false),...H.band(w,w,0,-.6,false)]);add(m.black,H.band([[31.9,65],[31.9,49]],[[33.4,65],[33.4,49]],-.6,-.75,false))}
  /* ---- spoiler. Its back edge bows, and the ends come down to meet the gate ---- */
  {const J=[[[0,68.2,-129.1],[9,68.2,-129.1],[15,68.1,-129.1],[20.4,67.87,-129.1],[23.5,67.74,-129.1],[25.2,67.25,-129.1],[26.35,66.3,-129.15],[27.2,64.3,-131.8]],
      [[0,68.35,-134],[9,68.3,-133.9],[15,68.15,-133.7],[20.4,67.95,-133.3],[23.8,67.6,-132.7],[25.8,67,-132.1],[26.95,65.8,-131.8],[27.35,64.3,-131.95]],
      [[0,67.75,-139.9],[9,67.65,-139.6],[15,67.5,-139.0],[20.4,67.2,-138.0],[24.1,66.8,-136.4],[26,66.2,-134.6],[27.1,65.2,-132.9],[27.4,64.25,-132.0]],
      [[0,66.95,-140.75],[9,66.85,-140.45],[15,66.7,-139.85],[20.4,66.45,-138.85],[24.2,66.05,-137.2],[26.15,65.5,-135.1],[27.15,64.8,-133.1],[27.4,64.2,-132.05]],
      [[0,65.75,-140.6],[9,65.65,-140.3],[15,65.5,-139.7],[20.4,65.25,-138.7],[24.1,64.95,-137.1],[26.05,64.65,-135.1],[27.05,64.4,-133.15],[27.4,64.15,-132.1]],
      [[0,64.7,-138.5],[9,64.65,-138.1],[15,64.6,-137.3],[20.4,64.5,-136.1],[23.8,64.4,-135.2],[25.6,64.35,-134.4],[26.8,64.3,-133.2],[27.4,64.1,-132.1]]];add(m.paint,skin(J),0,1);
    const l=(x,k)=>[x,lerp(66.8,65.9,k),lerp(-140.78,-140.66,k)+.0037*x*x];add(m.black,skin([-.06,1.06].map(k=>[0,2.5,4.9].map(x=>{const p=l(x,k);p[2]-=.03;return p}))));add(m.tail,skin([.08,.92].map(k=>[0,2.4,4.7].map(x=>{const p=l(x,k);p[2]-=.09;return p}))))}
  /* ---- tail lamps. A black rim that's thick on top, then a clear strip with the signal in it, a smoked block under that, and red around the outside corner ---- */
  {const L=inset(LAMP,.10),I=[[28.05,39.3],[28.05,47.2],[28.5,47.6],[40.3,47.45],[41.1,46.7],[41.6,45],[40.4,43.6],[36.3,40.35],[34.85,39.3]];
    add(m.black,[...B.cut(L,[I],.05),...B.band(L,L,.05,-1),...B.band(I,I,.05,-.9),...B.cut(I,[],-.9)]);
    // the shiny part goes across the top and runs down between the smoked block and the red
    add(chrome,B.cut([[28.1,44.6],[28.1,47.15],[28.55,47.55],[40.25,47.4],[41.05,46.65],[41.5,45.05],[38.7,44.55],[36.3,42.2],[34.7,40.75],[33.9,40.85],[34.9,42.2],[35.3,43.9],[35,44.6]],[],-.45));
    for(let i=0;i<3;i++)add(m.steel,B.band([[28.3,45.15+i*.72],[40.6-i*.1,45.2+i*.7]],[[28.3,45.3+i*.72],[40.6-i*.1,45.35+i*.7]],-.36,-.36,false));
    add(m.amber,B.cut([[32.6,45.0],[34.6,44.9],[35.5,45.5],[35.55,46.5],[34.8,47.2],[32.8,47.2],[32.1,46.5],[32.05,45.6]],[],-.3));
    add(v.m.smoke??=weather(std('#43474a',.35,{metalness:.2}),{hold:.4,fade:.2}),B.cut([[28.1,40.8],[28.1,44.4],[34.8,44.4],[35.1,43.8],[34.6,42.1],[33.8,40.85]],[],-.35));for(let i=0;i<4;i++)add(m.steel,B.band([[28.5,41.25+i*.75],[33.2+i*.35,41.25+i*.75]],[[28.5,41.38+i*.75],[33.2+i*.35,41.38+i*.75]],-.3,-.3,false));
    add(m.tail,[...B.cut([[28.1,39.35],[28.1,40.6],[34.7,40.6],[36.5,42.05],[38.85,44.35],[41.45,44.85],[40.3,43.65],[36.25,40.4],[34.8,39.35]],[],-.3)]);add(m.glass,B.cut(I,[],-.02))}
  /* ---- back bumper. The painted cover comes up around the corner to the lamp. It's got a shallow panel pressed into the side of it, and between the corners there's a low step with a rubber pad ---- */
  {const us=[27.5,30.4,32.7,33.6,37,40.8,45.3,49.2,54],YD=[[38.6,[0,0,0,0,0,0,0,0,0]],[36.6,[.15,.15,.15,0,0,0,0,0,0]],[34,[.5,.5,.5,0,0,0,0,0,0]],[30.9,[1,.95,.85,.1,.05,0,0,0,0]],[30.2,[1.7,1.5,1.05,.12,.06,0,0,0,0]],[29.4,[3.2,2.6,1.3,.15,.08,0,0,0,0]],[28.2,[4.1,3.4,1.6,.2,.1,.05,.05,.05,.05]],[24.6,[4.5,3.8,2.3,.4,.2,.12,.1,.1,.1]],[23.4,[4.5,3.8,2.6,1.1,.6,.4,.35,.35,.35]],[22.5,[4.5,3.8,2.95,2.5,2.05,1.8,1.7,1.65,1.65]],[21.2,[4.2,3.5,2.75,2.4,1.95,1.7,1.6,1.55,1.55]],[19.7,[3.1,2.5,1.9,1.6,1.25,1,.9,.85,.85]],[18.7,[1,.6,.2,0,-.3,-.5,-.6,-.6,-.6]]],
      C=F_.bump??=new Form([YD.map(([y,l])=>us.map((u,i)=>[u,y,...off_(Math.min(u,49.2),l[i],y).map((q,k)=>k===2&&u>49.2?q+u-49.2:q)]))],[.4,0,-1]),edge=[...rim('rear').slice(-1),...rim('rearLow')],end=y=>49.2+along(edge.map(p=>[p[1],p[0]]),y)+126.1,top=[[27.55,38.55],[34.6,38.55],[35.28,35.75],[35.95,35.05],[37.0,34.6],[end(33.9),33.97]],
      side=[33.9,30.4,27,24.6,23.4,22.5,21.2,19.7,18.72].map(y=>[end(y),y]);
    add(m.paint,C.cut(tidy([...top,...side,[27.5,18.72],[27.5,30.9],[27.55,31]]),[],0),0,1);add(m.paint,[...C.band(top,top,0,-.6,false),...C.band([[27.55,31],[27.55,38.55]],[[27.55,31],[27.55,38.55]],0,-.8,false)]);add(m.black,B.band([[27.4,38.2],[34.2,38.2],[34.9,35.7],[35.9,34.5],[37.2,34],[end(33.5),33.5]],[[27.4,39.4],[35.6,39.4],[36.1,36.4],[36.7,35.6],[37.6,35.1],[end(34.5),34.5]],-1.3,-1.3,false));
    // the middle of it. dm: how far out it is along there
    const cols=[[0,3.6],[9,3.65],[18,3.95],[24.4,4.4],[26.3,4.5]],mid_=[[26.95,()=>-3.2,30.9,.4],[26.95,()=>-1.2,30.9,1],[26.95,d=>d-1.15,30.2,1.7],[26.65,d=>d-.45,29.4,3.2],[25.8,d=>d-.1,28.2,4.1],[24.6,d=>d,24.6,4.5],[22.5,d=>d,22.5,4.5],[21.2,d=>d-.3,21.2,4.2],[19.7,d=>d-1.4,19.7,3.1],[18.7,d=>d-3.5,18.7,1]],R=mid_.map(([y,f,Y,D],i)=>[...cols.map(([u,d],j)=>off_(u,f(d),y+(j===4&&i<5?.35:0))),off_(27.5,D,Y)]);add(m.paint,skin(R),0,1);
    add(m.black,skin([[-2.9,26.7],[-2.4,29.5]].map(([d,y])=>[0,9,18,24.4,27.4].map(u=>off_(u,d,y)))));add(m.paint,skin([38.5,36.6,34,30.9].map(y=>[C.at(27.55,y),B.at(27.35,y,-.7)])));
    // the line around the part of the cover that comes off by itself
    const ln=(a,b,w=.09)=>skin([a,b].map(q=>q)),on=(u,y,e=.03)=>off_(u,along(cols,u)+along([[18.7,-3.5],[19.7,-1.4],[21.2,-.3],[22.5,0],[24.6,0],[25.8,-.1],[26.65,-.45]],y)+e,y);add(m.black,skin([25.05,25.2].map(y=>[0,9,18,24.4].map(u=>on(u,y)))));add(m.black,skin([25.2,24.6,22.5,21.2,19.7,18.75].map((y,i)=>[on(24.4-i*.22,y),on(24.55-i*.22,y)])));
    add(m.trim,skin([[...cols.map(([u,d])=>off_(u,d-3.5,18.75)),off_(27.5,1,18.75),off_(33.6,0,18.75)],[0,9,18,24.4,26.3,27.5,33.6].map(u=>off_(u,-6,19.8))]));
    // the pad, with ribs you can feel through your boots
    const pad=(u,k)=>lerp(-.75,along(cols,u)-1.3,k),xs=[0,9,18,25.4];add(m.trim,skin([[0,26.9],[.02,27.3],[.98,27.3],[1,26.9]].map(([k,y])=>[...xs,25.5].map((u,i)=>off_(u,pad(u,k),i>3?26.9:y)))));for(let i=0;i<4;i++)add(m.black,skin([.14+i*.21,.24+i*.21].map(k=>xs.map(u=>off_(u*.97,pad(u,k),27.36)))))}
  /* ---- on the side: where the gas goes in, on the driver's side, and the badge ---- */
  {const o=[[-121.9,43.4],[-122.5,44.1],[-128.6,44.35],[-129.3,43.7],[-129.35,38.7],[-128.7,38.0],[-122.6,37.8],[-121.95,38.4]];if(big<1.12){add(m.black,S.band(inset(o,.07),inset(o,-.07),.03,.03),1);add(m.black,S.cut([[-128.5,41.6],[-129.2,41.9],[-129.25,40.6],[-128.5,40.8]],[],.03),1)}
    for(const s of[1,-1]){const l=spell(S,'badge','SR5',[-108.2,52.05],1.05,{d:.12,way:-s,tilt:s*.03,lean:.25,wide:1.15,gap:4});add(chrome,s>0?l:flip(l),1);const k=spell(S,'badge','SR5',[-108.2,51.97],1.12,{d:.05,way:-s,tilt:s*.03,lean:.25,wide:1.2,gap:3});add(m.black,s>0?k:flip(k),1)}}

  /* ---- mirrors: a painted shell on a black foot ---- */
  // slices from the door out, each [x, bottom, top, how far forward the front of it comes]
  {const cuts=[[36.2,50.2,53.3,-26.6],[37.1,48.95,54.3,-25.1],[39.4,48.55,55.05,-24.25],[42.2,48.75,55.2,-24.6],[44.0,49.6,54.7,-26.0],[44.95,51.1,53.5,-28.2]],back=x=>-30.2-(x-38)*.12,
      R=cuts.map(([x,b,t,f])=>{const g=back(x),c=(b+t)/2,z=k=>lerp(g,f,k);return[[t-.12,0],[t,.12],[t-.05,.42],[lerp(t,c,.26),.80],[lerp(t,c,.66),1],[lerp(b,c,.55),.98],[lerp(b,c,.14),.74],[b,.40],[b,.12],[b+.12,0]].map(([y,k])=>[x,y,z(k)])});
    add(m.paint,skin(R));for(const r of[R[0],R.at(-1)])add(m.paint,skin([0,1,2,3,4].map(i=>[r[i],r[9-i]])));
    // the glass, set back a little inside a black edge
    const rim_=R.map(r=>[r[0],r[9]]),in_=cuts.map(([x,b,t])=>{const q=clamp(x,36.75,44.4),d=.5*(1-Math.abs(x-40.6)/9);return[[q,t-d,back(x)+.3],[q,b+d,back(x)+.3]]});add(m.steel,skin(in_));add(m.black,skin([rim_.map(r=>r[0]),in_.map(r=>r[0])]));add(m.black,skin([rim_.map(r=>r[1]),in_.map(r=>r[1])]));for(const i of[0,cuts.length-1])add(m.black,skin([rim_[i],in_[i]]));
    add(m.trim,skin([[-24.6,49.7],[-25.6,48.55],[-30.6,48.55],[-30.6,50.2],[-26.6,50.9],[-24.6,49.7]].map(([z,y])=>[[33.3,y-.25,z],[36.3,y+.15,z-.4],[39.6,lerp(y,49.4,.55)+.3,lerp(z,-28.2,.35)]])))}
  /* ---- wipers, lying along the bottom of the glass, and a fin for the radio ---- */
  {const g=(x,t,d=.55)=>{const r=off(G(t),d),a=Math.abs(x);let i=1;while(i<4&&r[i][0]<a)i++;const k=(a-r[i-1][0])/(r[i][0]-r[i-1][0]);return at([Math.sign(x)*lerp(r[i-1][0],r[i][0],k)||0,lerp(r[i-1][1],r[i][1],k),lerp(r[i-1][2],r[i][2],k)])};
    for(const[a,b,p]of[[25.5,1.5,14.5],[-1.5,-21.5,-11.5]]){K.add(m.black,pipe([g(a,.035),g((a+b)/2,.05),g(b,.075)],.0075,4));K.add(m.black,pipe([g(p-5,-.035,.2),g(p-1,.02,1),g((a+b)/2,.055,.9)],.0085,5));K.add(m.black,put(cyl(.017,.02,8),0,0,0),...g(p-5,-.035,.2))}
    if(!v.has('rack')){K.add(m.paint,panel([[.068,0],[-.045,0],[-.052,.012],[-.036,.040],[-.024,.042],[.02,.016]],.018,.005),0,Y(topY(-121)+.38),Z(-121));for(const s of[1,-1]){const x=X(21.9),R=[[-44.6,68.0],[-46.4,69.6],[-49,70.35],[-57,70.7],[-95,70.75],[-106,70.6],[-110,70],[-112.4,68.0]];
      // factory rails, gray, with a foot at each end
      K.add(m.steel,panel(R.slice(2,6).map(([z,y])=>[Z(z),Y(y)+.012]).concat([[Z(-106),Y(69.85)],[Z(-49),Y(69.75)]]),.038,.008),s*x,0,0);for(const e of[[[-44.4,67.9],[-46.6,69.7],[-49.4,70.6],[-54.4,70.8],[-55.4,69.6],[-55.6,67.95]],[[-101.6,67.95],[-101.8,69.7],[-102.8,70.8],[-107,70.7],[-110.6,69.8],[-112.8,67.9]]])K.add(m.iron,panel(e.map(([z,y])=>[Z(z),Y(y)]),.046,.010),s*x,0,0);K.add(m.iron,panel([[-76.5,67.95],[-76.9,69.9],[-80.1,69.9],[-80.5,67.95]].map(([z,y])=>[Z(z),Y(y)]),.036,.008),s*x,0,0)}}}
  /* ---- what's under it. Liners in the wheel openings, a floor, a firewall, and what hangs down where you can see it ---- */
  const A=P.axles,a0=A[0],a1=A.at(-1),pz=l=>l.map(([z,y])=>[Z(z),Y(y)]),fo=pz(hole('front','frontLow').reverse()),ro=pz(hole('door','rear','rearLow')),wf=clamp(v.rx-.035,.34,v.wall(a0)),wr=v.wall(a1);
  // the front wall stands behind the frame, so the shocks and springs are out in the open. The liner starts a hair farther from the wheel than the flare's inside edge does, so it's always behind it and never pokes through
  const out=(l,c)=>l.map(([z,y])=>{const a=z-c,b=y-v.yA,r=Math.hypot(a,b);return[z+a/r*.0075,y+b/r*.0075]});
  {const r=railOf(v);v.liner(out(fo,zf),X(34.6),wf,z=>Math.min(v.ry(z)+r.up+r.h/2-.03,z>zf-.28?9:v.yr+.02),m.black)}v.liner(out(ro,zl),X(34.6),wr,z=>v.yr+.02,m.black);
  {const cf=Math.max(Y(28.5),v.yr+.055+v.kick.at(-1)+.035),step=Math.min(zl+.34,ro[0][0]-.02),w=X(34.2),fw=zf-.64;v.lid=q=>q.z<(zf+zl)/2?cf-.055:9;v.hole=[ro,wr+.005];v.W=X(34.6);
    v.floor(step+.02,Z(-133),cf,X(33.5),m.frame,0);add(m.frame,skin([[-132.9,33.5],[-137.5,32.6],[-141,30.2],[-144.4,26]].map(([z,x])=>[-x,0,x].map(q=>[q,up(cf+.02),z]))),1);v.floor(fw+.03,step,v.yr+.05,w,m.frame,0);v.cargo=cf+.02;K.add(m.frame,chunk(wr*2,cf-v.yr-.03,.03,.006),0,(cf+v.yr)/2+.02,step);
    add(m.frame,skin([[17.6,34.2],[44,34.2],[47.7,33],[48.6,29]].map(([y,x])=>[-x,0,x].map(q=>[q,y,(fw-zf)/IN]))),1);v.toes(fw,X(33.6));
    // the back of the body under the gate, and trim on the walls either side of what you're hauling
    add(m.frame,skin([[up(cf+.02),-144.4],[19.5,-144.4]].map(([y,z])=>[-30,0,30].map(x=>[x,y,z+Math.abs(x)*.09]))),1);add(m.trim,skin([[up(v.cargo),31.6],[47.6,31.3],[50.9,30.2]].map(([y,x])=>[-106.5,-118,-129,-137.5].map(z=>[x-(z<-130?3.2:0),y,z]))))}
  /* ---- mud flaps, skid plates, and the receiver ---- */
  if(big<1.12){for(const[z,y1,y0]of[[-21.3,19.4,11.6],[-129.7,19.8,12.4]])put_(m.black,put(panel([[0,(y1-y0)/2],[0,-(y1-y0)/2]].flatMap(([,y])=>y>0?[[-5.1,y],[5.0,y]]:[[4.6,y],[-4.4,y]]).map(([a,b])=>[a*IN,b*IN]),.012,.003),0,0,0,0,PI/2),31.3,(y1+y0)/2,z,.05)}
  {const sk=(L,M)=>add(M,skin(L.map(([z,y,w])=>[-w,-w*.86,w*.86,w].map((x,i)=>[x,y+(i%3?0:.9),z]))),1);sk([[29.5,16.4,19],[22,14.9,17],[9,13.3,14],[-7,13.2,13]],m.iron);for(const z of[26,12,-3])for(const s of[1,-1])put_(m.black,put(cyl(.012,.008,6),0,0,0),s*9,along([[29.5,16.3],[22,14.8],[9,13.2],[-7,13.1]],z),z,0,0,0,1);
    const r=(x,q,z)=>[X(x),q,Z(z)];K.deep=true;K.add(m.black,pipe([r(-22,v.rb,-143),r(-21,v.rb-.02,-147),r(21,v.rb-.02,-147),r(22,v.rb,-143)],.030,6));K.deep=false;const t=.034,u=.026,zb=Z(-153.4),zi=Z(-146);for(const[a,b,w,h]of[[0,t-.004,t*2,.008],[0,-t+.004,t*2,.008],[t-.004,0,.008,t*2],[-t+.004,0,.008,t*2]])K.add(m.black,chunk(w,h,zi-zb,.002),a,v.rb-.02+b,(zb+zi)/2);K.add(m.frame,chunk(u*2,u*2,.01,.002),0,v.rb-.02,zi-.01);K.add(m.black,chunk(t*2+.02,t*2+.02,.018,.003),0,v.rb-.02,zb+.009);for(const s of[1,-1])K.add(m.black,pipe([[s*.036,v.rb-.040,zb+.09],[s*.085,v.rb-.075,zb+.065],[s*.12,v.rb-.075,zb+.09],[s*.12,v.rb-.045,zb+.13]],.007,5))}
  v.horns(Y(22),Z(30));v.horns(v.rb,Z(-149),false);v.radFront(Z(28.5),Y(41.2));
  // where the inside goes. The rest of that's in the cab, further down
  v.glassAt={yb:Y(48.6),zw0:Z(-17.5),zw1:Z(-35.2),zr1:Z(-133),zr0:Z(-143),x0:X(33),x1:X(24.4)};v.dw=X(33.1)*2;v.sx=X(14.9);v.wheelAndDash(zf-.73,v.yr+.10,Y(47.6));v.seats(Z(-66.4)+.31,v.yr+.12);v.bench(Z(-83.5),v.yr+.24,Math.min(X(52),wr*2-.05),v.yr+.07);Object.assign(v.den,{doors:[[Z(-22.4),Z(-66.3)],[Z(-66.3),Z(-104)]],post:Z(-66.4)});
  // what covers the inside of the posts, the tops of the doors, and the shelf between the glass and the dash
  {const lin=m.in_liner??=weather(std('#bcbab4',.96),{low:P.rock-.12,high:P.rock+.45,hold:.10,fade:0}),post=[[-21.5,51.0],[-24.7,54.7],[-28.6,59.2],[-32.6,62.8],[-36.6,65.0],[-41.5,66.3]],edge=[...[.10,.31,.59,.82].map(t=>off([G(t)[4]],1.0)[0]),[24.4,64.4,-36.2],[23.4,64.9,-40.5]];
    add(lin,skin(post.map(([z,y],i)=>[[edge[i][0]-.9,edge[i][1],edge[i][2]],S.at(z,y,-1.5),S.at(z-1.9,y-2.1,-1.25)])));
    for(const[z1,z0,y0]of[[-64,-68.6,18.4],[-101.6,-106.5,hole('door').at(-1)[1]+.6]])add(m.trim,skin([y0,(y0+48.4)/2,48.4].map(y=>[[33.2,y,z1],[33.2,y,z0]])));add(m.trim,skin([-23.4,-45,-65.8,-84,-102.6].map(z=>[[32.2,47.35,z],[32.9,48.15,z],S.at(z,belt(z)+.75,-.95)])));
    add(m.trim,skin([[0,12,20,25.5,28,30.6].map((x,i)=>[x,[48.0,48.15,48.55,49.05,49.4,49.7][i]-.1,[-13.9,-14.5,-15.9,-17.4,-18.3,-19.4][i]]),[0,12,20,25.5,29,32.6].map(x=>[x,47.35,-23.2])]))}
  // and the back end of it. You only see this from the seat, so it goes in with the rest of the cab
  v.lining=C=>{const c=C.c,put=(M,l)=>C.add(M,geo(both(l))),u=y=>xg(y)+2.2;
    put(c.door,B.cut([[0,48.2],[26.9,48.2],[26.9,28],[0,28]],[],-2.4));put(c.pad,B.band([[0,49.2],[27,49.2]],[[0,47.3],[27,47.3]],-1,-2.7,false));put(c.trim,B.cut([[0,45],[9,45],[8.2,42.6],[0,42.6]],[],-2.55));put(c.trim,B.cut([[26.8,48.4],[49,48.4],[49,28],[26.8,28]],[],-2.2));
    put(c.liner,S.cut([[-94.7,65.3],[-129.2,66.1],[-131.4,63.6],[-134.9,59.4],[-138.1,54],[-139.2,49.9],[-103.6,49.9]],[inset(PANE.quarter,.25)],-1.3));put(c.liner,H.cut([[u(49.5),49.5],[u(54.8),54.8],[u(60),60],[u(64.2),64.2],[32.6,64.2],[32.6,49.5]],[],-1.5));
    put(c.liner,skin([[0,8,16,24.3].map(x=>[x,up(v.yt-.070)-(x>20?.8:0),-131.4]),[0,.4,.75,1.1].map(k=>H.at(k*xg(64.2),64.2,-1.1))]))};
  /* ---------- what Corin put on it ---------- */
  // brick: a plain box, for whatever's too small to see a rounded edge on
  const brick=(w,h,d)=>raw(new T.BoxGeometry(w,h,d)),rack=got('roof rack'),plates=got('side panel'),inch=g=>g.scale(IN,IN,IN),knob=(r,h,n=12,r2=r)=>cyl(r,h,n,r2).rotateX(PI/2);
  /* ---- the rack: two slotted plates down the edges of the roof, eight aluminum slats between them, and a slotted wind deflector across the front. 92 by 46 and a half, a little over three inches tall ---- */
  if(rack){const RX=23.25,R=new Form([[-132.6,-36.5].map(z=>[66,72].map(y=>[z,y,RX,y,z]))],[1,0,0]),L=[[-37.6,67.15],[-40.4,69.6],[-42.6,70.9],[-44.4,71.2],[-130.4,71.2],[-131.8,70.5],[-131.9,68.7],[-131,68.2],[-52,68.0],[-45.5,67.6],[-41,66.75],[-39.2,66.7]],H=[];
    for(let i=0;i<15;i++){const z=-48.2-i*5.72,w=2.0,h=.62;H.push([[z+w,69.75],[z+w-.42,69.75+h],[z-w+.42,69.75+h],[z-w,69.75],[z-w+.42,69.75-h],[z+w-.42,69.75-h]])}
    add(m.trim,R.cut(L,H,0));for(const h of H)add(m.trim,R.band(h,h,0,-.5));add(m.trim,R.band(L,L,0,-.5));
    // the lip folded in along the top, and the feet it stands on
    add(m.trim,skin([[RX,71.2],[RX-1.1,71.2]].map(([x,y])=>[-44.4,-130.4].map(z=>[x,y,z]))));for(const z of[-50.5,-84,-123]){put_(m.trim,brick(.24*IN,2.9*IN,3.4*IN),RX-.62,69.35,z);put_(m.trim,brick(2.6*IN,.24*IN,3.4*IN),RX-1.8,68.12,z);for(const q of[.85,-.85])put_(m.steel,put(cyl(.0085,.005,6),0,0,0,0,0,PI/2),RX+.1,68.75,z+q)}
    for(let i=0;i<8;i++){const z=-45.8-i*11.85;K.add(m.trim,chunk(X(22.9)*2,.8*IN,3.2*IN,.004),0,Y(70.5),Z(z))}
    // the deflector
    const F=new Form([[0,1].map(t=>[-23.1,0,23.1].map(x=>[x,t*6,x,lerp(67.05,71.15,t),lerp(-36.9,-41.7,t)-(x?1.7*(1-t):0)]))],[0,.7,.7]),o=[[-22.9,.1],[22.9,.1],[22.9,4.6],[21.4,5.95],[-21.4,5.95],[-22.9,4.6]],q=[];for(let i=0;i<9;i++){const x=-18.8+i*4.7;q.push([[x-1.55,2.5],[x-.95,3.9],[x+1.75,3.9],[x+1.15,2.5]])}
    add(m.trim,F.cut(o,q,0),1);add(m.trim,F.band(o,o,0,-.35),1);for(const h of q)add(m.trim,F.band(h,h,0,-.35),1)}

  /* ---- the tent: a hard shell, folded shut. An aluminum tray, a line of canvas where it closes, and the lid. The front of the lid slopes so it doesn't howl ---- */
  if(got('roof tent')){const base=rack?70.95:70.75,U=y=>y+base-70.95,w=26.6,box=(M,a,b,c,x,y,z,q)=>K.add(M,chunk(a*IN,b*IN,c*IN,q*IN),X(x),Y(U(y)),Z(z)),shell=m.shell??=weather(std('#3a3e41',.62),{low:P.rock,high:P.rock+1,hold:.8,fade:.35,top:1});
    if(!rack)for(const z of[-56,-100])K.add(m.black,chunk(X(23.6)*2,1.1*IN,2*IN,.006),0,Y(70.2),Z(z));
    for(const s of[1,-1])box(m.steel,1.7,.9,82,s*17,71.4,-85.4,.1);box(m.black,w*2-.6,1.5,84.2,0,72.6,-85.4,.35);box(m.trim,w*2,1.15,85,0,73.4,-85.4,.3);box(m.canvas,w*2-.9,.9,84,0,74.2,-85.4,.3);
    // across it: [how far out, how far up]. Along it: [z, how tall, how far in the sides are]
    const across=[[1,0],[1.004,.10],[.992,.58],[.945,.88],[.87,.985],[.45,1.0],[0,1.006]],len=[[-43.0,.02,.6],[-42.9,2.6,.15],[-45.6,5.3,0],[-49.8,6.9,0],[-60,7.7,0],[-96,8.35,0],[-121.5,8.35,0],[-125.6,7.4,0],[-127.7,4.4,.1],[-128,.02,.6]];
    add(shell,skin(len.map(([z,h,i])=>across.map(([x,k])=>[x*(w-i),U(74.55)+k*h,z]))));
    // ribs pressed into the top
    for(const x of[0,9.6,18.6])for(const s of x?[1,-1]:[1])add(shell,skin([[-62,7.75],[-64,8.22],[-94,8.72],[-116.5,8.78],[-118.5,8.35]].map(([z,h],i)=>[-2.6,-2.0,2.0,2.6].map((d,j)=>[s*(x+d),U(74.55)+(j%3?h:h-.45-(i?0:.05)),z]))),1);
    // the seam it closes on, the hinge across the front, two latches on the back and one down each side
    add(m.trim,skin([[w+.05,74.5],[w+.5,74.75],[w+.5,75.25],[w-.05,75.5]].map(([x,y])=>[-43.6,-127.4].map(z=>[x,U(y),z]))));for(const z of[-42.7,-128.25])box(m.trim,w*2-1,.8,.7,0,75,z,.2);K.add(m.black,put(cyl(.62*IN,46*IN,8),0,0,0,0,0,PI/2),0,Y(U(74.3)),Z(-42.6));
    const latch=(x,z,ry)=>{const g=(M,a,b,c,y,d)=>K.add(M,put(brick(a*IN,b*IN,c*IN),0,0,d*IN).rotateY(ry),X(x),Y(U(y)),Z(z));g(m.black,2.2,3.4,.5,74.3,.2);g(m.steel,1.3,2.5,.4,74.5,.6);g(m.black,1.7,.5,.7,73.2,.65)};for(const s of[1,-1]){latch(s*17,-128.2,PI);latch(s*(w+.1),-70,s*PI/2);latch(s*(w+.1),-112,s*PI/2)}
    // a strap to pull it shut with
    K.add(m.black,pipe([[-3.2,74.9,-128.4],[-2.6,72.6,-129.3],[0,71.6,-129.6],[2.6,72.6,-129.3],[3.2,74.9,-128.4]].map(([x,y,z])=>at([x,U(y),z])),.0075,5))}

  /* ---- the plates over the back windows. Each one hangs off the rack and stands an inch and a half off the glass. on(s, z, y): a spot on one, with x to your right when you're looking at it, y up it, and z out toward you ---- */
  const lean_=Math.atan(LEAN),stand=1.45,PX=y=>lean(y)+stand,on=(s,z,y,n=0)=>{const c=Math.cos(lean_),k=Math.sin(lean_);return new T.Matrix4().makeBasis(V3(0,0,-s),V3(-s*k,c,0),V3(s*c,k,0)).setPosition(...at([s*(PX(y)+n*c),y+n*k,z]))},hang=(M,g,q)=>K.add(M,inch(g).applyMatrix4(q));
  if(plates){const Q=new Form([[-140,-98].map(z=>[49,68].map(y=>[z,y,PX(y),y,z]))],[1,.4,0]),L=[[-105.4,66.7],[-103.5,65.6],[-104.2,64.5],[-108.6,58.6],[-113.7,52.7],[-116.6,50.55],[-131,50.55],[-134.2,51.8],[-136.3,53.8],[-135.9,56.4],[-130.6,64.4],[-128.6,66.6]],H=[],lo=inset(L,.62),inside=p=>{let c=false;for(let i=0,j=lo.length-1;i<lo.length;j=i++){const a=lo[i],b=lo[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
    for(let r=0;r<6;r++)for(let i=0;i<13;i++){const y=52.5+r*2.42,z=-104.6-i*2.62-(r%2?1.31:0),w=.98,h=.52,q=[[z+w,y],[z+w-.34,y+h],[z-w+.34,y+h],[z-w,y],[z-w+.34,y-h],[z+w-.34,y-h]];if(q.every(inside))H.push(q)}
    add(m.trim,Q.cut(L,H,0));add(m.trim,Q.band(L,L,0,-.6));
    for(const s of[1,-1]){for(const z of[-109,-117.5,-126.5]){const a=at([s*(PX(66.2)-.15),66.2,z]),b=at([s*23.28,rack?68.7:68.0,z]);K.add(m.trim,bar(a,b,1.5*IN,.2*IN));K.add(m.steel,put(cyl(.0085,.005,6),0,0,0,0,0,PI/2),s*X(23.6),b[1],b[2]);hang(m.steel,knob(.33,.2,6),on(s,z,65.9,.1))}
      // a rubber foot against the glass at each end
      for(const z of[-118.6,-130.4])hang(m.black,knob(.85,1.2,8,.5),on(s,z,52.2,-.62))}}
  /* ---- gas. A flat red can, four gallons, locked on with a knob through the middle of it ---- */
  if(got('gas can')&&plates){const s=-1,q=on(s,-121.6,58.6),b=(M,g,x=0,y=0,z=0,rz=0)=>hang(M,put(g,x,y,z,0,0,rz),q),can=m.can??=weather(std('#a93226',.62),{low:P.rock,high:P.rock+1,hold:.6,fade:.4});
    b(m.black,brick(7,7,.6),0,0,.3);b(can,chunk(19.2,12.8,4.7,1.25),0,0,3.0);b(can,chunk(17.2,4.3,.9,.38),0,-3.6,5.3);for(const i of[1,-1]){b(can,chunk(7.0,4.9,.9,.38),i*5.1,3.3,5.3);b(can,chunk(.9,8.6,5.3,.35),i*9.35,0,3.0)}
    b(m.black,knob(1.75,.9,14,1.6),0,0,5.75);b(m.black,chunk(4.4,1.15,.95,.32),0,0,6.55,.62);b(m.steel,knob(.42,.3,8),0,0,7.1);b(m.black,cyl(1.15,1.5,10,1.05),-7.6,6.9,3.0,.55);b(can,cyl(1.45,1.1,10),-7.25,6.1,3.0,.55);
    b(m.black,tri3(spell(new Form([[-7,-1].map(y=>[-9,9].map(x=>[x,y,x,y,5.75]))],[0,0,1]),'heavy','GASOLINE',[0,-4.0],1.55,{gap:9,d:.04})))}
  /* ---- propane. A little white bottle in a bracket, with two straps around it ---- */
  if(got('propane')&&plates){const s=1,q=on(s,-118.8,58.6),b=(M,g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>hang(M,put(g,x,y,z,rx,ry,rz),q),c=4.75,r=3.95,tank=m.bottle??=weather(std('#dcdcd6',.42),{low:P.rock,high:P.rock+1,hold:.6,fade:.2});
    b(m.black,brick(5.4,10.5,.35),0,-.6,.3);for(const y of[-3.1,1.3])b(m.black,brick(4.4,1.1,1.0),0,y,.85);
    b(tank,wheelOf([[.02,-5.0],[2.6,-4.9],[3.55,-4.3],[r,-3.3],[r,1.7],[3.6,2.75],[2.5,3.45],[1.1,3.75],[.02,3.8]].slice(1,-1),18),0,0,c);b(tank,wheelOf([[3.05,-6.2],[3.25,-6.2],[3.25,-4.4]],16),0,0,c);
    // the collar around the valve, open at the front so you can get at it
    b(tank,sheet([[2.85,3.0],[2.95,5.7],[3.12,5.95],[3.12,5.6],[3.05,3.0]].map(([R_,y])=>Array.from({length:15},(_,i)=>{const a=lerp(.62,TAU-.62,i/14);return[Math.sin(a)*R_,y,Math.cos(a)*R_]}))),0,0,c);
    b(m.black,tri3(spell(new Form([[-2.4,.6].map(y=>Array.from({length:13},(_,i)=>{const a=lerp(-1.25,1.25,i/12);return[a*r,y,Math.sin(a)*r,y,c+Math.cos(a)*r]}))],[0,0,1]),'heavy','PROPANE',[0,-.9],1.0,{gap:9,d:.04})));
    b(m.brass,brick(1.1,1.7,1.1),0,4.4,c);b(m.brass,knob(.5,1.6,7),0,4.55,c+.9);b(m.black,knob(.62,.5,7),0,4.55,c+1.8);b(m.black,cyl(1.0,.55,8,.85),0,5.5,c);
    for(const y of[-3.1,1.3]){b(m.black,wheelOf([[r+.09,y-.55],[r+.09,y+.55]],18),0,0,c);b(m.steel,brick(1.5,1.3,.4),1.4,y,c+r+.02,0,.33)}}

  /* ---- ditch lights: a square lamp on a bent bracket, bolted on at the hood hinge, turned out toward the ditch ---- */
  if(got('ditch')){const y=52.1,z=-13.3,x=29.5,out=.36,b=(M,g,a,h,d,rx=0)=>put_(M,inch(put(g,a,h,d,rx)).rotateY(out),x,y,z);
    b(m.black,chunk(3.0,3.0,1.5,.3),0,0,0);for(let i=0;i<5;i++)b(m.black,brick(2.7,.2,.85),0,-1.1+i*.55,-1.1);b(m.black,chunk(3.15,3.15,.4,.12),0,0,.85);b(m.led,brick(2.6,2.6,.24),0,0,1.02);b(m.black,brick(.16,2.6,.12),0,0,1.13);b(m.black,brick(2.6,.16,.12),0,0,1.13);
    for(const i of[1,-1]){b(m.black,brick(.18,2.9,.95),i*1.68,-.75,-.1);b(m.steel,cyl(.32,.2,6).rotateZ(PI/2),i*1.84,.1,-.1)}b(m.black,brick(3.54,.18,.95),0,-2.12,-.1);
    put_(m.black,brick(1.5*IN,2.0*IN,.19*IN),x-.05,49.15,z-.2,0,out,0);put_(m.black,brick(1.7*IN,.19*IN,1.9*IN),x-.5,48.55,z+.55)}

  /* ---- stickers. Names in plain letters, cut out of black vinyl ---- */
  const both_=(M,F,face,text,p,h,q)=>{for(const s of[1,-1]){const l=spell(F,face,text,p,h,{...q,way:-s});add(M,s>0?l:flip(l),1)}};
  if(got('sticker')){if(!v.o.body.door){both_(m.black,S,'heavy','onX',[-43.5,33.6],5.4,{d:.05,gap:3});both_(m.black,S,'heavy','OFFROAD',[-43.5,29.0],1.75,{d:.05,gap:9})}
    // behind the back tires, on the side of the bumper
    const C=F_.bump,w=(t,g)=>word('heavy',t,g).w/100;for(const[t,y,l,g]of[['METHOD',32.25,10.2,5],['RACE WHEELS',30.95,10.2,7],['BILSTEIN',29.05,9.5,5],['BFGoodrich',27.05,8.9,3]])both_(m.black,C,'heavy',t,[41.0-(33-y)*.05,y],l/w(t,g),{d:.05,gap:g})}
  /* ---- TOYOTA across the top of the windshield, white, with nothing behind the letters ---- */
  if(got('windshield')&&!v.o.body.banner){const row=G=>{const r=G.map(([x,y,z])=>[x,y,z]),l=r.slice(1).reverse().map(([x,y,z])=>[-x,y,z]);return[...l,...r]},W_=new Form([[0,.25,.5,.75,1].map(t=>row(G(t)).map(([x,y,z])=>[x,t*26.4,x,y,z]))],[0,.7,.7]);add(m.vinyl??=weather(std('#f4f4f0',.5),{low:P.rock,high:P.rock+1,hold:.3,fade:.1}),spell(W_,'vinyl','TOYOTA',[0,22.6],3.7,{d:.05,gap:46,wide:1.2}),1)}

  /* ---------- and whatever else the shop has ----------
     The rack, the tent and the fog lights are this truck's own, so nobody else gets to draw them over the top */
  {const o_=v.o.body,name=o_.door,own=['rack','roof tent','fog lights'],has=v.has,top=rack?71.2:66.9;
    if(has.call(v,'bumper')||has.call(v,'winch'))v.plateBumper(Y(24.6),v.zN-.005);
    const f1=Z(rim('front')[0][0]),d0=Z(rim('door')[0][0]);if(v.has('slider')){const y=v.yr;v.yr=Y(15.4);v.slider(f1-.03,d0+.03);v.yr=y}
    if(v.has('step'))for(const s of[1,-1]){K.add(m.black,pipe([[s*X(35),Y(14.4),f1-.02],[s*X(39.6),Y(13.8),f1-.12],[s*X(39.6),Y(13.8),d0+.12],[s*X(35),Y(14.4),d0+.02]],.038,8));for(const z of[-44.5,-76.5])K.add(m.trim,chunk(.10,.010,.30,.003),s*X(39.6),Y(13.8)+.036,Z(z));for(const t of[.15,.5,.85])K.add(m.black,bar([s*.42,Y(16),lerp(f1,d0,t)],[s*X(39),Y(13.9),lerp(f1,d0,t)],.035,.05))}
    if(v.has('flare'))for(const k in fl){const R=[[-.18,.02],[-.12,1.2],[.1,2.1],[.5,2.75],[.95,3.0],[1.04,2.5],[1.04,-.6]].map(([t,d])=>fl[k].map(([a,b])=>S.at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,d)));add(m.trim,skin(R))}
    if(v.has('light bar'))v.bar50(0,Y(rack?73.4:70.6),Z(rack?-40.6:-39.4),X(20.5)*2,Y(rack?71.1:67.4));
    if(v.has('awning')){const y=rack?70.4:70.2;K.add(m.canvas,put(cyl(.070,80*IN,9),0,0,0,PI/2),X(23.4)+.12,Y(y)+.02,Z(-85));for(const z of[-56,-114])K.add(m.trim,bar([X(22.5),Y(y),Z(z)],[X(23.4)+.12,Y(y)-.05,Z(z)],.04,.012))}
    // up the post on the passenger's side
    if(v.has('snorkel')){const q=(z,y,d)=>{const p=S.at(z,y,d);return at([-p[0],p[1],p[2]])},p=D.at(-9,42.6,1.3);K.add(m.black,pipe([at([-33,42.4,-8]),at([-p[0],p[1],p[2]]),at([-(D.at(-13.5,44.6,1.5)[0]),45.4,-14]),q(-20.6,49.8,1.7),q(-28.4,59.4,1.7),q(-35,64.6,1.9),at([-27.9,69,-37.6])],.036,8));K.add(m.black,chunk(4.4*IN,5*IN,5.6*IN,.02),...at([-27.9,71.4,-37.2]));K.add(m.trim,chunk(3.6*IN,3.4*IN,.01,.002),...at([-27.9,71.5,-34.35]));for(const[z,y]of[[-25.4,55.9],[-33.2,63.4]]){const a=S.at(z,y,-.2),b=S.at(z,y,1.5);K.add(m.trim,bar(at([-a[0],a[1],a[2]]),at([-b[0],b[1],b[2]]),.05,.02))}}
    if(v.has('spare')){const y=Y(46);v.spareAt(0,y,v.zT-.14,0,PI/2,.84);v.carrier(0,y,v.zT-.11,Z(-148.9),Y(27.3),X(24))}
    v.has=k=>!own.includes(k)&&has.call(v,k);o_.door='';v.fit({nose:[Y(20.6),v.zN-.02],grille:[Y(33.4),Y(42.3),Z(34)],gw:X(21.5),roof:[Y(top),Z(rack?-43:-45.5),Z(-130.5),X(23.4)],tail:[Y(21.5),v.zT],belt:Y(48.6),sill:v.yr,door:[Y(36),Z(-45)],post:[W+.05,v.yr+.3,zf-1.14]});if(name)o_.door=name;else delete o_.door;if(has===Object.getPrototypeOf(v).has)delete v.has;else v.has=has;
    if(name)for(const s of[1,-1])v.sign(name,s*(X(sideX(3,-45))+.012),Y(35),Z(-44),s*PI/2,Math.min(.15,.72/(name.length*.52)),{color:lum(o_.color)>.42?'#2a2c2d':'#ece4d4',font:'750 condensed 74px Saira, Overpass, sans-serif'});
    // a whip goes where there's a corner to bolt it to
    if(v.whip&&Math.abs(v.whip.position.x+W*.86)<1e-6)v.whip.position.set(-X(sideX(7,-136)-.6),Y(rowY(7,-136)),Z(-136));if(v.tip_)v.tail_=v.tip_}
}

/* ---------- the inside ----------
   Graphite cloth and black plastic, three round dials with silver rims, a touchscreen, three big heat knobs, a silver strip down each side of the middle, and a second lever for the transfer case */
// two spokes with buttons on them, and two silver ones that come down to the bottom of the rim
const wheel=(C,r,t)=>{const c=C.c,dir=a=>[-Math.sin(a*DEG),Math.cos(a*DEG)],p=[],n=C.all?34:32;for(let i=0;i<n;i++){const[x,y]=dir(i/n*360);p.push([x*r,y*r,0])}C.rod(c.grip,p,t,C.all?8:7,true);
  const spoke=(M,a,b,r0,w0,w1,q,z0,z1)=>{const[x,y]=dir(a),[u,v]=dir(b);C.add(M,blade([x*r0,y*r0,z0],[u*r,v*r,z1],w0,w1,q,[-y,x,0]))};
  for(const s of[1,-1]){spoke(c.hub,s*88,s*88,.055,.064,.044,.015,.014,0);spoke(c.bright,s*140,s*152,.050,.026,.021,.012,.016,.001);
    // sound on one side, the rest on the other
    C.fine(()=>{C.plate(c.black,.044,.040,.004,s*.120,.004,.0015,.010,.001);C.plate(c.trim,.036,.010,.003,s*.120,.013,-.0014,.004,.0006);C.plate(c.trim,.036,.010,.003,s*.120,-.005,-.0014,.004,.0006)})}
  C.cut(c.hub,[[-.046,.066],[.046,.066],[.076,.046],[.084,.010],[.074,-.032],[.044,-.060],[-.044,-.060],[-.074,-.032],[-.084,.010],[-.076,.046]],.046,0,0,.008,.014);C.fine(()=>C.disc(c.trim,.021,.002,0,.004,-.0156,18))},
/* what's on the touchscreen: what's playing, and how far it's leaned */
tray=[n=>[Math.round(n.roll*57.3/2),Math.round(n.pitch*57.3/2),n.lit].join(),(g,w,h,n)=>{g.fillStyle='#0d1318';g.fillRect(0,0,w,h);g.fillStyle='#1a242c';g.fillRect(0,0,w,h*.15);g.textBaseline='middle';g.fillStyle='#d6e2ea';g.font=type_(h*.092,600);g.textAlign='left';g.fillText('HOME',w*.04,h*.082);g.textAlign='right';g.fillText('72°',w*.96,h*.082);
  const box=(x,y,W,H)=>{g.fillStyle='#18222a';g.fillRect(w*x,h*y,w*W,h*H)};box(.03,.21,.45,.74);box(.52,.21,.45,.74);g.textAlign='left';g.fillStyle='#8fb6cc';g.font=type_(h*.080,600);g.fillText('FM 1',w*.07,h*.31);g.fillStyle='#eef4f8';g.font=type_(h*.25,650);g.fillText('98.9',w*.07,h*.52);g.fillStyle='#4f7f99';for(let i=0;i<9;i++){const k=[.4,.7,.5,.9,.6,.8,.35,.65,.45][i]*h*.15;g.fillRect(w*(.07+.040*i),h*.86-k,w*.024,k)}
  // from behind and from the side
  const lean=(x,a,t,f)=>{g.save();g.translate(w*x,h*.50);g.rotate(a);g.fillStyle='#dfe8ee';f(h*.0105);g.restore();g.strokeStyle='#4f7f99';g.lineWidth=h*.012;g.beginPath();g.moveTo(w*(x-.085),h*.655);g.lineTo(w*(x+.085),h*.655);g.stroke();g.textAlign='center';g.fillStyle='#eef4f8';g.font=type_(h*.125,650);g.fillText(Math.round(Math.abs(t)/2)*2+'°',w*x,h*.81)};
  lean(.635,n.roll,n.roll*57.3,q=>{g.fillRect(-7*q,-4*q,14*q,7*q);g.beginPath();g.moveTo(-6*q,-4*q);g.lineTo(-4.6*q,-10*q);g.lineTo(4.6*q,-10*q);g.lineTo(6*q,-4*q);g.fill();g.fillRect(-7*q,3*q,3*q,4*q);g.fillRect(4*q,3*q,3*q,4*q)});
  lean(.855,-n.pitch,n.pitch*57.3,q=>{g.fillRect(-10*q,-3*q,20*q,6*q);g.beginPath();g.moveTo(-10*q,-3*q);g.lineTo(-9*q,-8.5*q);g.lineTo(1*q,-8.5*q);g.lineTo(4.5*q,-3*q);g.fill();for(const x of[-5.8,6]){g.beginPath();g.arc(x*q,3.4*q,3*q,0,TAU);g.fill()}})}],
cab={nod:.10,eye:[.295,.80],head:.15,make(C){const o=C.o,D=Math.abs(C.x),H=C.hw,d=C.v.den,auto=o.transmission.kind==='automatic';
  C.tones({...COMMON_,dash:['#3b3e41',.88],pad:['#242628',.92],trim:['#1a1c1d',.60],seat:['#3a3d40',.95],weave:['#50555a',.97],rug:['#232527',.97],door:['#3c3f42',.88],liner:['#bcbab4',.96],visor:['#b1afa9',.95],hide:['#2a2c2e',.62],bright:['#a9aeb1',.36,.55],grip:['#1e2021',.56],hub:['#26282a',.74]});const c=C.c;C.lamp='#dbe9ff';C.dials={face:'#0c0e10',ink:'#eef3f7',needle:'red',rim:c.bright,rt:.0036,miles:'068412',num:1.02};
  // the dash. It dips where the dials go
  const a=D-.205,b=D+.205,side=[[.262,-.030],[.150,-.002],[-.020,.010],[-.084,.006],[-.108,-.012],[-.110,-.040],[-.098,-.056],[-.084,-.200],[-.106,-.214],[-.098,-.288],[-.050,-.338],[.060,-.344]],cave=[[.262,-.030],[.150,-.002],[.020,.012],[-.012,.006],[-.026,-.016],[-.034,-.060],[-.084,-.096],[-.084,-.200],[-.106,-.214],[-.098,-.288],[-.050,-.338],[.060,-.344]];
  C.dash(c.pad,side,[-H,-H+.024,-.60,-.40,-.20,-.150,0,.150,a-.008,a,D-.10,D,D+.10,b,b+.008,H-.024,H],(x,i,q)=>{if(x>a-.004&&x<b+.004)return cave[i];const k=Math.abs(x)>H-.01?.88:1,mid=i>0&&i<5?.012*smooth(.30,.14,Math.abs(x)):0;return[q[0]*k,q[1]+mid-(k<1?.012:0)]},{split:6,low:c.dash});
  C.hood(D,.440,.072,.200,c.pad,{y:.004,z:-.132,lean:.16,t:.013,fall:.12});
  C.well(D,-.092,.058,.398,-.082,-.030,()=>{C.dial(0,.004,.0585,'speed',{a0:-130,a1:130});C.dial(.1245,-.002,.0465,'rpm',{a0:-130,a1:130});C.dial(-.1245,-.002,.0465,'fuel',{a0:-60,a1:60,rim:c.bright});
    // the little one that says how hot it is sits low in the same ring
    C.fine(()=>{C.print((g,W,h)=>{g.strokeStyle='#eef3f7';g.lineWidth=h*.10;g.beginPath();g.moveTo(W*.06,h*.62);g.quadraticCurveTo(W*.5,h*.98,W*.94,h*.62);g.stroke();g.fillStyle='#eef3f7';g.font=type_(h*.44,650);g.textBaseline='middle';g.textAlign='left';g.fillText('C',0,h*.26);g.textAlign='right';g.fillText('H',W,h*.26)},.044,.016,-.1245,-.026,-.0022,{lit:true,key:'cold'})});C.move([-.1245,-.0275,-.0040],null,n=>n.hot,(L,k)=>L.makeTranslation(lerp(.018,-.018,clamp(k,0,1.03)),0,0),()=>C.add(C.needle('red'),tri3([-.0024,-.0052,0,.0024,-.0052,0,0,.0052,0])),{ease:.7});
    C.tell(.062,.050,.020,.010,'green',n=>!n.two,'4WD');C.tell(-.062,.050,.020,.010,'amber',n=>n.low>0,'4LO');C.tell(-.066,-.052,.020,.010,'red',n=>n.boil||!n.run,'HOT')});
  C.helm('runner',{r:.190,t:.0145,y:-.046,z:-.300,tilt:.42,key:1});
  // down the middle: the screen with a tall vent on each side, then the heat, then the plugs
  C.face(0,[-.124,.006],[-.112,-.372],()=>{C.plate(c.trim,.306,.378,.052,0,0,.0205,.016,.006);for(const s of[1,-1]){C.cut(c.bright,[[s*.156,.186],[s*.143,.186],[s*.134,-.187],[s*.150,-.187]],.014,0,0,-.009,.003);C.vent(s*.1165,.112,.036,.128,8,c.black,-.004)}
    C.plate(c.black,.186,.140,.008,0,.110,-.008,.008);C.screen(0,.120,.136,.078,'tray',-.0112);C.fine(()=>{for(const s of[1,-1]){C.hoop(c.bright,.0135,.0022,.006,s*.070,.055,-.0135,16);C.knob(s*.070,.055,.0132,c.black,s*25,-.012,.017)}for(let i=0;i<5;i++)C.box(c.trim,.0180,.0088,.004,(i-2)*.0212,.055,-.0135,.001);C.box(c.black,.120,.0024,.002,0,.172,-.0125,.0004);
      C.plate(c.trim,.030,.013,.005,0,.034,-.010,.003);C.print((g,W,h)=>{g.strokeStyle='#e0503c';g.lineWidth=h*.12;g.lineJoin='round';g.beginPath();g.moveTo(W/2,h*.14);g.lineTo(W*.5+h*.42,h*.86);g.lineTo(W*.5-h*.42,h*.86);g.closePath();g.stroke()},.016,.010,0,.034,-.0128,{key:'hazard',lit:true})});
    C.plate(c.black,.252,.098,.006,0,-.030,-.006,.012);C.fine(()=>{for(const[i,q]of[-58,14,72].entries()){const x=(1-i)*.083;C.print((g,W)=>{g.lineWidth=W*.05;for(const[k,u,v]of[['#5f9fd0',.75,1.5],['#d8685a',1.5,2.25]]){g.strokeStyle=i===1?'#dbe5ec':k;g.beginPath();g.arc(W/2,W/2,W*.45,PI*u,PI*v);g.stroke()}},.078,.078,x,-.026,-.0094,{lit:true,round:24,key:'hot'+(i%2)});C.hoop(c.bright,.0268,.0024,.010,x,-.026,-.013,22);C.knob(x,-.026,.0262,c.trim,q,-.011,.026)}});
    C.fine(()=>{for(const[i,t]of['A/C','','REAR'].entries())C.button((1-i)*.083,-.071,.034,.012,c.trim,t,-.0088);C.plate(c.black,.236,.062,.006,0,-.134,-.006,.010);C.disc(c.trim,.0145,.008,.082,-.134,-.012,14);C.print('12V 120W',.034,.007,.082,-.157,-.0094,{lit:true});C.box(c.trim,.030,.015,.006,.030,-.134,-.011,.002);C.box(c.black,.013,.0056,.002,.030,-.134,-.0145,.0006);
      // the switches that got added
      for(const[i,[t,k]]of[['DITCH','white'],['FOG','amber']].entries())if(C.has(['ditch','fog'][i]))C.toggle(-.030-.052*i,-.128,t,n=>n.lit,k,-.0095,'rocker')})});
  // his side, and the other side
  C.face(H-.082,[-.110,-.040],[-.084,-.200],()=>{C.vent(0,.028,.088,.066,5,c.trim,-.002);C.fine(()=>{C.plate(c.black,.100,.036,.004,0,-.040,-.001,.006);C.knob(.028,-.040,.0105,c.trim,20,-.003,.014);for(let i=0;i<2;i++)C.button(-.006-.026*i,-.040,.021,.020,c.trim,i?'VSC':'DIM',-.003)})});
  C.face(-H+.082,[-.110,-.040],[-.084,-.200],()=>C.vent(0,.028,.088,.066,5,c.trim,-.002));
  C.face(-.500,[-.110,-.040],[-.084,-.200],()=>{C.glovebox(0,-.026,.430,.112,c.dash,-.002,false);C.fine(()=>{C.plate(c.black,.084,.026,.004,.150,.012,-.0085,.006);C.box(c.trim,.070,.014,.010,.150,.010,-.014,.003)})});C.fine(()=>{for(let i=0;i<9;i++)C.box(c.black,.62,.0012,.005,0,C.b+.0085,C.z+.075+i*.010,.0003,.10)});
  // the console: a shifter, a short lever for the transfer case beside it, two cups and somewhere to put your elbow
  const y=C.f+.235,z1=C.z-.085,z0=C.z-1.02;C.box(c.dash,.252,y-C.f,z1-z0,0,(y+C.f)/2,(z1+z0)/2,.024);C.box(c.dash,.232,.090,.330,0,y+.040,z0+.165,.018);C.box(c.hide,.236,.052,.322,0,y+.108,z0+.166,.022);
  C.fine(()=>{const g=(w,l,x,z,M,h,t=.004)=>C.at([x,y+h,z],[PI/2,0,0],()=>C.plate(M,w,l,t,0,0,0,.022,.0012));g(.196,.300,0,C.z-.300,c.trim,.002);g(.082,.200,-.036,C.z-.292,c.bright,.0045);g(.070,.188,-.036,C.z-.292,c.black,.0060);
    for(const z of[C.z-.500,C.z-.596]){C.add(c.black,cyl(.040,.005,18),0,y+.003,z);C.add(c.bright,put(wheelOf([[.040,0],[.045,0],[.045,.006],[.040,.006],[.040,0]],18),0,0,0),0,y+.001,z)}});C.mug(0,y+.002,C.z-.596,c.trim);
  C.sticks({x:auto?-.036:-.010,z:-.300,h:auto?.262:.300,shift:{y:y+.005,boot:'leather',knob:auto?'flat':'ball',K:c.hide,wide:.026,lean:[0,.045]},case:{x:.060,z:.040,y:y+.004,h:.150,side:1,boot:'leather',knob:'ball',K:c.hide,wide:.024,lean:[0,.030]},gap:0});C.pedals();
  // cloth seats, then a bench for three
  const ys=C.f+.300,zs=C.track(d.seat.z-.200);for(const s of[1,-1])C.seat('bucket',s*D,ys,zs,{w:.520,d:.50,h:.625,th:.145,n:5,bol:.034,lean:.23});for(const r of d.rears||[])C.seat('bench',0,r.y+.115,r.z-.200,{w:r.w,d:.47,h:.585,heads:[.335,0,-.335],floor:r.floor,lean:.24,n:12});
  C.closed({door:{power:1,arm:.03},over:{grab:2,mirror:1,lamp:.46}});C.fine(()=>C.v.lining?.(C));
  // two lamps to read a map by, and a door for your sunglasses
  C.fine(()=>{const Z=C.g.zw1-.215;C.box(c.liner,.190,.030,.210,0,C.yt-.084,Z,.012);C.box(c.visor,.130,.006,.090,0,C.yt-.101,Z-.036,.003);for(const s of[1,-1])C.box(c.lens_??=C.v.m.in_lens??=weather(std('#e9e3d2',.35),{hold:.05}),.046,.006,.034,s*.050,C.yt-.101,Z+.052,.003)});C.map(-.50*C.s,C.b+.0185,C.z+.002,.12,.21,.135,.04);if(C.blown())C.pods(['boost','egt'])}};


/* ---------- the wheels ----------
   Flat black, seven spokes with a groove down the middle of each one, and a step just inside the lip. Same x, y, z as every other wheel here: x is out toward you.
   Each spoke, from the hub to the lip: [how far out, half as wide as it is, how far toward you, how deep]. The first two are shares of the wheel, the next one's a share of half its width, and the last is in metres */
const SPOKE=[[.30,.150,.49,.050],[.47,.118,.555,.044],[.64,.100,.655,.038],[.80,.112,.765,.036],[.875,.150,.815,.036],[.915,.178,.830,.036]],LIP=[[1.034,.945],[1.026,.992],[.950,.992],[.925,.925],[.893,.900],[.862,.30],[.880,-.90],[.99,-1]];
const spin=(L,n)=>wheelOf(L,n).rotateZ(-PI/2),
  // front, deep: where the face of a spoke is at each of those stops, and how deep it is
  seven=(R,front,deep)=>{const o=[];for(let i=0;i<7;i++){const a=(i+.5)/7*TAU,c=Math.cos(a),s=Math.sin(a),rows=SPOKE.map(([r,w],j)=>{const X=front(j),d=deep(j),W=w*R,q=.0065,g=j>0&&j<5?.0050:0,u=W*.44;return[[X-d,-W*.86],[X-q,-W],[X,-W+q],[X,-u],[X-g,-u+.004],[X-g,u-.004],[X,u],[X,W-q],[X-q,W],[X-d,W*.86]].map(([x,t])=>[x,c*r*R-s*t,s*r*R+c*t])});o.push(sheet(rows))}return o};
// all of it, for a rig. m: what it's made of
function rimSeven(v,hub){const R=v.P.axles[0].wheel.rim,lx=v.P.wid*.44,K=new Kit(-R,R),{m}=v,f=clamp((v.o.tires.design?.out||0)*IN,-lx*.42,lx*.8),x0=lx*.47-f*.85,nut=.0699,
  // black wheels have to read as black, so dust doesn't take to these the way it does to a steel one
  M=m.seven??=weather(std(v.o.wheels.color||'#26282a',.42,{metalness:.3}),{hold:.15}),hole=m.pit??=weather(std('#0f0f10',.95),{hold:.15});K.add(M,spin(LIP.map(([r,x])=>[r*R,x*lx]),28));for(const g of seven(R,j=>lx*SPOKE[j][2]-f*(j>3?.7:.85),j=>SPOKE[j][3]))K.add(M,g);
  // the hub: a dished face the spokes grow out of, holes for the nuts, and a cap. bare: it's a spare, so there's nothing in the holes
  K.add(M,spin([[R*.40,x0-.046],[R*.415,x0-.010],[R*.385,x0+.0035],[R*.215,x0+.0035],[R*.205,x0+.013],[R*.148,x0+.015]],21));
  K.add(M,spin([[.001,x0+.0235],[R*.128,x0+.0230],[R*.152,x0+.0140]],16));
  for(let i=0;i<6;i++){const a=(i+.25)/6*TAU,y=Math.cos(a)*nut,z=Math.sin(a)*nut;K.add(hole,raw(new T.CircleGeometry(.0165,9)).rotateY(PI/2),x0+.0052,y,z);if(hub!=='bare')K.add(M,put(cyl(.0100,.024,6,.0088),0,0,0,0,0,-PI/2),x0+.0140,y,z)}
  // the valve
  K.add(m.black,put(cyl(.0046,.034,6),0,0,0,0,0,PI/2),lx*.86,-R*.868,0);
  if(v.o.tires.beadlock){K.add(m.accent,spin([[R*.80,lx*.93],[R*.82,lx*1.06],[R*1.05,lx*1.06],[R*1.09,lx*.88]],30));for(let i=0;i<20;i++){const a=i/20*TAU;K.add(m.brass,put(cyl(.0085,.014,6),0,0,0,0,0,PI/2),lx*1.065,Math.sin(a)*R*.94,Math.cos(a)*R*.94)}}return K}
return{Form,form,inset,along,both,rays,ROW,rowY,sideX,make,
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
    if(typeof Overlook!=='undefined'){const G=Overlook.glows;Overlook.glows=function(view){G.apply(this,arguments);const q=this.glow?.children[0];if(q&&view.fogs)for(const p of view.fogs){if(view.lamps?.some(l=>l.out&&/fog/.test(l.name)&&l.at[0]*p[0]>0))continue;const h=q.clone(),M=h.material=q.material.clone();h.geometry=q.geometry.clone();M.uniforms.c.value.set(.05,.05);M.uniforms.s.value.set(.39,.35);M.fragmentShader=M.fragmentShader.replace('1.,.86,.62','1.,.68,.12');h.position.set(...p);this.glow.add(h)}}}
    // seven spokes, for any rig that wants them, and in the room where you pick tires
    const rim=R.rimGeo;R.rimGeo=function(...a){return this.o.wheels?.style==='seven'?rimSeven(this,...a):rim.apply(this,a)};
    if(typeof TireCut!=='undefined'){const C=TireCut.prototype,face=C.faceOn;C.faceOn=function(K,st,ra,xh,k,t){if(st!=='seven')return face.apply(this,arguments);const{m}=this;
      for(const g of seven(ra*1.106,j=>xh+t+[.004,.012,.027,.043,.051,.053][j]*k,()=>.034*k))K.add(m.rim,g);K.add(m.rim,this.turned([[xh-.010*k,.030],[xh+t+.007*k,.030],[xh+t+.007*k,.40*ra],[xh+t*.6,.45*ra],[xh-.010*k,.45*ra]],40))}}
    return'runner'}}})();
