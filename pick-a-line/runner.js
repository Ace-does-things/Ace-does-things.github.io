/* The 4Runner. Corin asked for a 2018 SR5, silver, set up the way they described it, so this one's a real truck and not a kind of truck.
   Every other body is cut to fit from boxes and flat panels. This one's a skin: its shape came off photographs, a corner at a time, and it's written down here in inches from the ground up, the way it sits from the factory.
   z is how far ahead of the front axle (so the back one's at -109.8), y is up off the ground, x is out from the middle. fit() stretches all of it to the rig it's going on.
   This loads before everything else does, so nothing in here runs until somebody asks for a body called runner (STYLES in rigs.js does that) */
"use strict";
const Runner=(()=>{
const WB=109.8,HUB=15.8;                                               // wheelbase, and how high the middle of a stock wheel is

/* ---------- a surface with a flat pattern ----------
   grid: rows of corners, each [u, v, x, y, z]. u and v are where it is on the pattern, the rest is where it is on the truck. Panels get cut out of the pattern like cloth, and come out bent to the shape.
   Inside one triangle of the grid everything stays dead flat, so the only creases you see are the ones that are written down. face: roughly which way is out */
class Form{
  constructor(grid,face){const V=this.V=[],T_=this.T=[],id=grid.map(r=>r.map(p=>V.push({u:p[0],v:p[1],p:p.slice(2),n:[0,0,0]})-1));
    for(let i=0;i<grid.length-1;i++)for(let j=0;j<grid[i].length-1;j++){const a=id[i][j],b=id[i][j+1],c=id[i+1][j+1],d=id[i+1][j],far=(p,q)=>Math.hypot(...[0,1,2].map(k=>V[p].p[k]-V[q].p[k]));T_.push(...far(a,c)<=far(b,d)?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]])}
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

/* ---------- the side of it ----------
   ROW: the creases down the side, as [how high it is at the middle post, how much it climbs for each inch back, how far out]. BEND: how much narrower it gets toward each end */
const ROW=[[17.4,0,35.55],[21.6,0,35.75],[24.5,.018,35.10],[33,.022,35.55],[40.3,.030,35.85],[44.6,.034,35.35],[47.3,.035,34.40],[48.9,.035,33.30]],
  BEND=[[27,-4.6],[24,-2.7],[20,-1.25],[15,-.62],[9,-.35],[0,-.18],[-24,-.05],[-50,0],[-95,0],[-112,-.05],[-124,-.30],[-130,-.65],[-134.5,-1.15],[-138,-2.05],[-141,-3.6],[-144.6,-7.8]],
  ZS=[27,24,20,15,9,2,-5,-13,-22.4,-34,-45,-56,-66,-76,-86,-95,-104.5,-112,-118,-124,-130,-134.5,-138,-141,-144.6],LEAN=.4023;
const rowY=(i,z)=>ROW[i][0]+ROW[i][1]*(-66-z),
  // the back fender swells a little over the wheel
  hip=(i,z)=>[0,0,0,.15,.42,.50,.25,0][i]*Math.max(0,1-Math.abs(z+113)/21),
  sideX=(i,z)=>(i===7?ROW[7][2]-LEAN*(rowY(7,z)-48.9):ROW[i][2])+along(BEND,z)+hip(i,z);
const TOP=[[66.3,26.3],[67.2,25.05],[67.75,23.6]];
const forms={
  side:()=>new Form(ZS.map(z=>[...ROW.map((_,i)=>[z,rowY(i,z),sideX(i,z),rowY(i,z),z]),...TOP.map(([y,x])=>[z,y,x+along(BEND,z)*.9,y,z])]),[1,0,0])
};
const F_={},form=k=>F_[k]??=forms[k]();

/* ---------- where everything is on the side ----------
   [z, y]. FLARE: the outside edge of each wheel flare. ARCH: the opening itself */
const FLARE={f:[[-22.2,17.4],[-20.1,23.8],[-18.3,29.0],[-15.9,32.6],[-12.8,35.9],[-9.6,37.2],[-3.1,37.5],[5.0,37.3],[10.6,36.2],[13.4,34.8],[15.4,32.3],[18.2,26.5],[20.4,21.3],[21.8,16.6]],r:[[-130.9,17.6],[-130.1,24.8],[-128.3,30.4],[-125.9,34.5],[-123.2,37.6],[-119.7,38.9],[-114.1,39.3],[-104.8,39.2],[-99.2,38.1],[-96.0,36.2],[-92.8,31.6],[-90.1,26.0],[-87.9,20.9],[-87.0,17.4]]},
  ARCH={f:[[-19.0,16.0],[-18.2,20.0],[-16.5,25.0],[-13.5,30.8],[-10.0,33.9],[-5.4,34.8],[2.8,34.6],[9.4,33.8],[11.4,32.7],[14.2,28.9],[16.5,23.1],[18.7,16.4]],r:[[-127.4,17.0],[-126.9,21.2],[-125.5,25.8],[-123.5,30.9],[-120.6,34.9],[-116.8,36.1],[-106.6,36.1],[-99.1,35.3],[-96.4,33.9],[-94.6,30.3],[-92.8,25.6],[-91.0,20.1],[-90.2,16.8]]};
const FRAME=[[-94.9,64.6],[-92.3,66.25],[-81.1,66.2],[-67.6,66.0],[-45.9,65.7],[-40.0,64.5],[-35.3,61.9],[-28.1,54.4],[-22.7,47.4]],   // the top edge of the door openings, back to front
  PANE={front:[[-64.5,64.3],[-62.7,49.35],[-32.9,48.35],[-31.6,56.2],[-36.4,62.2],[-41.1,63.9]],rear:[[-92.6,50.35],[-93.4,63.6],[-92.0,64.9],[-70.3,64.9],[-69.5,49.65]],vent:[[-100.5,50.55],[-94.7,62.6],[-94.0,50.4]],
    quarter:[[-127.7,65.7],[-105.6,65.8],[-104.5,65.2],[-109.2,58.9],[-114.2,53.0],[-116.9,51.2],[-130.5,51.2],[-133.6,52.4],[-135.5,54.2],[-135.0,56.2],[-129.7,64.0]]};

/* ---------- putting it on a rig ---------- */
function make(v){const{K,m,W,yr,zf,zl,tall,o,P}=v,TX=W/37.9,TY=tall/50.7,kN=(v.zN-zf)/36.3,kT=(zl-v.zT)/44.1,mid=Math.max(.3,zf-zl-(24+23.8)*IN)/62,
  X=x=>x*TX,Y=y=>yr+(y-17.3)*TY,Z=z=>z>=0?zf+z*kN:z>=-24?zf+z*IN:z>=-86?zf-24*IN+(z+24)*mid:z>=-WB?zl+(z+WB)*IN:zl+(z+WB)*kT,
  // big tires get a bigger hole
  big=Math.max(1,(v.R+.055)/(19.2*IN)),grow=(L,c)=>big>1?L.map(([z,y])=>[c+(z-c)*big,HUB+(y-HUB)*big]):L,fl={f:grow(FLARE.f,0),r:grow(FLARE.r,-WB)},ar={f:grow(ARCH.f,0),r:grow(ARCH.r,-WB)};
  // inches in, a piece of the truck out. one: what goes on both sides goes on as one piece, so left and right match
  const out=l=>{const p=new Float32Array(l.length);for(let i=0;i<l.length;i+=3){p[i]=X(l[i]);p[i+1]=Y(l[i+1]);p[i+2]=Z(l[i+2])}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.thin=1;return g},
    paint0=K.n,add=(M,l,one)=>{const n=K.n;if(M===m.paint)K.n=paint0;K.add(M,out(one?l:both(l)));if(M===m.paint)K.n=Math.max(n,paint0)+1},at=([x,y,z])=>[X(x),Y(y),Z(z)],
    // a panel with a gap around it, a rolled edge, and some depth
    panel=(F,L,{holes=[],gap=.13,lip=.2,deep=.7,d=0,M=m.paint,one}={})=>{const a=inset(L,gap),b=inset(L,gap+lip);add(M,[...F.cut(b,holes,d),...F.band(b,a,d,d-lip*.55),...F.band(a,a,d-lip*.55,d-deep)],one)};
  const S=form('side'),sill=18.7;

  /* ---- doors ---- */
  const belt=z=>rowY(7,z)-.05,doorF=[[-22.6,belt(-22.6)],[-21.6,41.7],[-21.4,35.9],[-21.8,28.3],[-22.7,22.5],[-23.9,sill],[-66.9,sill],[-66.15,24.8],[-65.75,32.2],[-65.55,41.0],[-65.75,46.2],[-66.25,belt(-66.25)]],
    fr=fl.r.filter(([z,y])=>z>-105&&y>sill),doorR=[[-66.45,belt(-66.45)],[-65.95,46.2],[-65.75,41.0],[-65.95,32.2],[-66.35,24.8],[-67.1,sill],[Math.max(...fl.r.filter(p=>p[1]<21).map(p=>p[0]))-.35,sill],...fr.slice().reverse(),[-104.7,43.0],[-104.1,47.2],[-102.7,belt(-102.7)]].filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.3);
  panel(S,doorF);panel(S,doorR);
  /* ---- the back quarter, and the skin that runs up around the door openings and over to the windshield ---- */
  const quarter=[fl.r.find(p=>p[0]>=-105)||[-104.8,39.2],[-104.7,43.0],[-104.1,47.2],[-102.6,50.15],...FRAME.slice(),[-20.4,49.6],[-28.4,58.9],[-35.9,64.9],[-39.6,66.3],[-44.4,67.1],[-52,67.55],[-63.3,67.75],[-129.0,67.75],[-131.9,64.3],[-135.5,60.0],[-138.7,54.8],[-140.4,50.0],[-139.6,49.1],[-135.4,48.9],[-133.7,47.9],[-133.0,44.8],[-134.3,43.2],[-138.3,40.1],[-140.4,39.2],[-140.2,38.2],[-139.5,35.4],[-138.1,34.6],[-126.2,34.0],...fl.r.filter(([z,y])=>z<-105&&y>34.2)];
  panel(S,quarter,{holes:[inset(PANE.quarter,-.35)],gap:.10});
}

return{Form,form,inset,along,both,rays,ROW,rowY,sideX,make,
  // called the first time anything asks for this body. By then everything else has loaded
  join(){if(!RigView.prototype.runner)RigView.prototype.runner=function(){make(this)};return'runner'}}})();
