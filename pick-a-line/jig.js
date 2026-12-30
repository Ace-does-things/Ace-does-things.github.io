/* The shop. Every bench in the vehicle creator gets its steel, its bolts, its bearings, its gears, its oil and the stand it's on from here, so they all look like they came out of the same place.
   The rules are in ART.md, under The shop. If a bench needs one of these to be different, it changes here for all of them. Metres. It loads before any of the benches. */
"use strict";

/* ---------- flat shapes, and what a saw leaves ---------- */
const Slice=(()=>{
  const V2=a=>a.map(p=>new T.Vector2(p[0],p[1])),SU=T.ShapeUtils;
  // a flat shape with holes in it, facing the front
  const face=(o,holes=[],z=0)=>{const c=V2(o),H=holes.map(V2);if(SU.isClockWise(c))c.reverse();for(const h of H)if(!SU.isClockWise(h))h.reverse();const a=[...c,...H.flat()],p=[];for(const[i,j,k]of SU.triangulateShape(c,H))for(const q of[i,j,k])p.push(a[q].x,a[q].y,z);return tri3(p)};
  // the side of a shape, run from z0 back to z1
  const side=(o,z0,z1,shut=true)=>{const p=[],n=o.length;for(let i=0;i<(shut?n:n-1);i++){const a=o[i],b=o[(i+1)%n];p.push(a[0],a[1],z0,a[0],a[1],z1,b[0],b[1],z1,a[0],a[1],z0,b[0],b[1],z1,b[0],b[1],z0)}return tri3(p)};
  // a line pushed sideways, corners and all
  const off=(l,t)=>l.map((p,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],d1=[p[0]-a[0],p[1]-a[1]],d2=[b[0]-p[0],b[1]-p[1]],u=d=>{const h=Math.hypot(...d);return h>1e-9?[d[0]/h,d[1]/h]:null},x=u(d1),y=u(d2),q=x&&y?u([x[0]+y[0],x[1]+y[1]])||x:x||y||[1,0],k=x&&y?1/Math.max(.45,Math.sqrt(Math.max(0,(1+x[0]*y[0]+x[1]*y[1])/2))):1,w=typeof t==='function'?t(i/(l.length-1)):t;return[p[0]-q[1]*w*k,p[1]+q[0]*w*k]});
  const curve=(a,b,c,d,n=9)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k])}),arc=(x,y,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[x+r*Math.cos(a),y+r*Math.sin(a)]}),ring=(x,y,r,n=20)=>arc(x,y,r,0,TAU,n).slice(0,-1);
  const solid=(o,z0,z1,holes=[])=>T.mergeGeometries([face(o,holes,z0),face(o,holes,z1),side(o,z0,z1),...holes.map(h=>side(h,z0,z1))]);
  // a coil spring standing on the origin, one tall, stretched to fit wherever it goes
  const coil=(r,w,turns=4.5)=>{const l=[];for(let i=0;i<=turns*9;i++){const a=i/9*TAU;l.push([Math.cos(a)*r,i/(turns*9),Math.sin(a)*r])}return pipe(l,w,4)};
  // the shortest way around a bunch of spots, the way a belt goes around pulleys
  const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=l=>{const h=[];for(const p of l){while(h.length>1&&cr(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}return h.slice(0,-1)},hull=l=>{l=l.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return[...half(l),...half(l.reverse())]};
  return{face,side,off,curve,arc,ring,solid,coil,hull}})();

/* ---------- round shapes, and teeth ---------- */
const Cog=(()=>{
  // a spot on something round. Around x: angle 0 faces +z, a quarter turn is up. Around z: angle 0 is +x, a quarter turn is up
  const X=(a,r,q)=>[a,r*Math.sin(q),r*Math.cos(q)],Z=(a,r,q)=>[r*Math.cos(q),r*Math.sin(q),a],Q=(p,A,B,C,D)=>p.push(...A,...B,...C,...A,...C,...D);
  /* spin a closed outline [along, radius] part of the way around. skin: what you'd paint. cut: the two faces a saw left. Nothing's drawn where it touches the middle, because there's nothing there */
  const turn=(poly,a0=0,a1=TAU,n=28,at=X,bend)=>{const p=[],k=poly.length,full=Math.abs(a1-a0-TAU)<1e-6,m=Math.max(3,Math.ceil(n*(a1-a0)/TAU-1e-6)),v=(i,j)=>{const[a,r]=poly[i%k],q=a0+(a1-a0)*j/m;return bend?at(...bend(a,r,q,i%k),q):at(a,r,q)};
    for(let i=0;i<k;i++){const r0=poly[i][1],r1=poly[(i+1)%k][1];if(r0<1e-7&&r1<1e-7)continue;for(let j=0;j<m;j++){const A=v(i,j),B=v(i+1,j),C=v(i+1,j+1),D=v(i,j+1);if(r1>=1e-7||bend)p.push(...A,...B,...C);if(r0>=1e-7||bend)p.push(...A,...C,...D)}}const skin=tri3(p),c=[];
    if(!full)for(const j of[0,m]){const V=poly.map(q=>new T.Vector2(q[0],q[1])),cw=T.ShapeUtils.isClockWise(V),o=cw?V.slice().reverse():V,ix=cw?i=>k-1-i:i=>i;for(const t of T.ShapeUtils.triangulateShape(o,[]))for(const q of t)c.push(...v(ix(q),j))}return{skin,cut:c.length?tri3(c):null}};
  const ring=(x0,x1,r0,r1,n=24,at=X)=>turn([[x0,r0],[x0,r1],[x1,r1],[x1,r0]],0,TAU,n,at).skin;
  // one tooth: up one side, across the top, down the other. How far around, next to one tooth, and whether that's the bottom or the top
  const F=[-.29,-.145,.145,.29],G=[-1,1,1,-1];
  /* straight or leaning teeth around the edge of a plain round gear, and as much of its two faces as reaches in to web. No web, no faces, for when something else fills them in. ends: which ends you can see, 1 the first, 2 the second. lean: how far around one end of a tooth is from the other.
     gone: teeth that broke off. only: just these ones */
  const lean=(N,r,x0,x1,{lean=0,at=X,deep=.52,gone,only,web=.80,ends=3}={})=>{const p=[],d=TAU/N,h=deep*TAU*r/N*.5,v=(c,t,x,g)=>at(x,r+(g??(G[c]>0&&gone?.(t)?-.92+.5*h2(t+c*7,3):G[c]))*h,(t+F[c])*d+lean*((x-x0)/(x1-x0)-.5)),w=(t,x)=>at(x,r*web,(t+F[0])*d+lean*((x-x0)/(x1-x0)-.5));
    for(let t=0;t<N;t++)if(!only||only(t)){for(let c=0;c<4;c++){const e=c<3?[c+1,t]:[0,t+1];Q(p,v(c,t,x0),v(...e,x0),v(...e,x1),v(c,t,x1))}
      for(const x of[x0,x1])if(ends&(x===x0?1:2)){const A=v(0,t,x),D=v(3,t,x);Q(p,A,v(1,t,x),v(2,t,x),D);if(!web)continue;const E=v(0,t+1,x);p.push(...A,...D,...E);Q(p,A,E,w(t+1,x),w(t,x))}}return tri3(p)};
  const spur=(N,r,x0,x1,o={})=>lean(N,r,x0,x1,{deep:.5,web:.7,...o,lean:0});
  // teeth on the inside of a ring. out: how thick the ring is
  const inner=(N,r,x0,x1,out,a0=0,a1=TAU)=>{const p=[],d=TAU/N,h=.5*TAU*r/N*.5,n0=Math.ceil(a0/d),n1=Math.floor(a1/d),v=(c,t,x)=>X(x,r-G[c]*h,(t+F[c])*d),w=(t,x)=>X(x,r+out,(t+F[0])*d);
    for(let t=n0;t<n1;t++){for(let c=0;c<4;c++){const e=c<3?[c+1,t]:[0,t+1];Q(p,v(c,t,x0),v(...e,x0),v(...e,x1),v(c,t,x1))}for(const x of[x0,x1]){const A=v(0,t,x),D=v(3,t,x),E=v(0,t+1,x);Q(p,A,v(1,t,x),v(2,t,x),D);p.push(...A,...D,...E);Q(p,A,E,w(t+1,x),w(t,x))}Q(p,w(t,x0),w(t+1,x0),w(t+1,x1),w(t,x1))}return tri3(p)};
  /* teeth on a cone. a, b: the inner and outer pitch radius, k: how far along the axis the pitch line runs for each bit of radius, twist: how much they curl */
  const cone=(N,a,b,k,{twist=0,hand=1,deep=.62,st=4,at=X,fat=.17,gone,only,mid=(a+b)/2}={})=>{const p=[],d=TAU/N,f=[-.31,-fat,fat,.31],w=Math.sqrt(1+k*k),nr=k/w,na=-1/w,S=[];
    for(let j=0;j<=st;j++){const r=lerp(a,b,j/st),h=deep*TAU*r/N*.5,o=hand*twist*Math.log(r/mid);S.push((c,t,g)=>{const tall=!gone?.(t)?1:h2(t,71)<.3&&(h2(t,72)<.5?j>st*.6:j<st*.4)?.15-.5*h2(t+c,j):-.99+.13*h2(t*7+c,j+3),y=(g??(G[c]>0?tall:-1))*h;return at(k*r+na*y,r+nr*y,(t+f[c])*d+o)})}
    for(let t=0;t<N;t++)if(!only||only(t)){for(let c=0;c<4;c++){const e=c<3?[c+1,t]:[0,t+1];for(let j=0;j<st;j++)Q(p,S[j](c,t),S[j](...e),S[j+1](...e),S[j+1](c,t))}
      for(const j of[0,st]){const s=S[j],A=s(0,t),D=s(3,t),E=s(0,t+1);Q(p,A,s(1,t),s(2,t),D);p.push(...A,...D,...E);Q(p,A,E,s(0,t+1,-1.7),s(0,t,-1.7))}}return tri3(p)};
  // the splines on the end of a shaft, as many as it really has. ends: which ends of it you can see, 1 the first, 2 the second
  const splines=(n,r,x0,x1,at=X,ends=3)=>{const p=[],m=n*4,v=(i,x)=>at(x,(((i+m)%m)%4<2?r:r*.915),(i+.5)/m*TAU);for(let i=0;i<m;i++){const A=v(i,x0),B=v(i+1,x0),C=v(i+1,x1),D=v(i,x1);Q(p,A,B,C,D);if(ends&1)p.push(...at(x0,0,0),...A,...B);if(ends&2)p.push(...at(x1,0,0),...D,...C)}return tri3(p)};
  return{X,Z,turn,ring,cone,spur,lean,inner,splines}})();
// a pipe with its corners rounded off
const smoothly_=(l,n=5)=>{const c=new T.CatmullRomCurve3(l.map(p=>V3(...p)),false,'centripetal');return c.getPoints((l.length-1)*n).map(p=>[p.x,p.y,p.z])};
// a piece that moves on its own never goes through a Kit, so it needs its colour given to it. Without one it comes out black
const bare=g=>withColor(g,()=>[1,1,1]);

/* ---------- the shop's one way of doing things ---------- */
const Jig=(()=>{const{X,Z,turn,ring}=Cog,Y=V3(0,1,0),WAY={x:[1,0,0],'-x':[-1,0,0],y:[0,1,0],'-y':[0,-1,0],z:[0,0,1],'-z':[0,0,-1]},BRIGHT={metalness:.35,envMapIntensity:.8},
  mat=(c,r,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:0,flatShading:true,vertexColors:true,side:T.DoubleSide,envMapIntensity:.5,...o});
  /* What everything's made of. A bench only makes its own paint for what's painted. These get made once, all of them share, and nobody throws them out */
  let M=null;const stock=()=>M??={
    cut:mat('#a5513f',.74),                       // wherever the saw went, on anything, moving or not. Rubber stays black
    steel:mat('#a7adb0',.34,BRIGHT),              // bolts, pins, shafts, tube
    raw:mat('#d4d8d7',.40,BRIGHT),                // ground or polished: balls, rollers, rods with a seal around them, plungers
    dark:mat('#5d6265',.50,BRIGHT),               // forged, and not cleaned up
    iron:mat('#6b6459',.78),                      // cast, and never painted
    alloy:mat('#b4b8b4',.50,{envMapIntensity:.7}),// cast aluminum
    brass:mat('#b28d4f',.42,BRIGHT),              // fittings, bushings, shift forks
    gear:mat('#8b8a80',.40,{metalness:.3,envMapIntensity:.85}),
    hot:mat('#d0964a',.40,{metalness:.25,envMapIntensity:.8}), // the gears that are doing the work right now
    weld:mat('#7b716c',.42,BRIGHT),
    black:mat('#25282a',.72),                     // painted, or plastic
    rubber:mat('#2d3032',.90,{envMapIntensity:.3}),
    stripe:mat('#e3a13c',.55,{envMapIntensity:.2}), // a line of paint on something round, so you can see it turn
    stand:mat('#3a4043',.70),                     // every stand there is
    oil:mat('#9a6a2c',.30,{transparent:true,opacity:.80}),
    swept:mat('#b4b6b2',.33,BRIGHT),              // iron a brake pad rubs on
    bored:mat('#85847d',.55,{metalness:.2,envMapIntensity:.7}), // iron that's been cut on a lathe and nothing since
    face:mat('#20262a',.60),cream:mat('#e6dcc4',.60),amber:mat('#dca047',.50),green:mat('#7f9b73',.50),red:mat('#a64b3c',.50)}; // dials

  /* Cold to hot, and nothing behind it to all it's got. The same few colors either way, for water and for oil. Red's only ever trouble */
  const RAMP=['#3a6d95','#4890a4','#86ad8c','#dcb45e','#e07a2e','#db3a22','#e32a1c'].map(c=>new T.Color(c)),at_=(c,u)=>{u=clamp(u,0,RAMP.length-1.001);const i=u|0;return c.copy(RAMP[i]).lerp(RAMP[i+1],u-i)},
    WARM=[20,58,78,92,108,121,140],warmth=(t,c)=>{let i=0;while(i<WARM.length-2&&t>WARM[i+1])i++;return at_(c,i+clamp((t-WARM[i])/(WARM[i+1]-WARM[i]),0,1))},
    // w: 0 on its way home, 1 as hard as it can push
    push=(w,c)=>c.copy(RAMP[1]).lerp(RAMP[3],smooth(.01,.14,w)).lerp(RAMP[4],smooth(.10,.85,w));

  /* ---------- small things ---------- */
  // turn something that stands on the origin so it stands on p, pointing d instead
  const on=(g,p,d='y',spin=0)=>{const v=V3(...(WAY[d]||d)).normalize();if(spin)g.rotateY(spin);return g.applyMatrix4(new T.Matrix4().compose(V3(...p),new T.Quaternion().setFromUnitVectors(Y,v),V3(1,1,1)))};
  // spun around y with a lid on it and nothing underneath, because whatever it's sitting on is there. p: [out, up]
  const knob=(p,n)=>{const o=[],v=(i,j)=>[Math.cos(j/n*TAU)*p[i][0],p[i][1],Math.sin(j/n*TAU)*p[i][0]];for(let i=1;i<p.length;i++)for(let j=0;j<n;j++){const A=v(i-1,j),B=v(i,j),C=v(i,j+1),D=v(i-1,j+1);if(p[i][0]>1e-7)o.push(...A,...B,...C);if(p[i-1][0]>1e-7)o.push(...A,...C,...D)}
    const l=p.length-1;if(p[l][0]>1e-7)for(let j=1;j<n-1;j++)o.push(...v(l,0),...v(l,j+1),...v(l,j));return tri3(o)};
  /* The one bolt. d: which way its head points. r: half of how far it is across the corners. washer: one under it. stud: it's a nut, and this much of what it's on sticks out of it */
  const bolt=(K,p,d='z',r=.0080,{h=r*.80,washer=0,stud=0,m,spin=0}={})=>{const S=stock(),w=washer?.0016:0;m??=S.steel;if(washer)K.add(m,on(knob([[r*1.42,0],[r*1.42,w]],10),p,d));K.add(m,on(knob([[r,w],[r,w+h*.80],[r*.84,w+h]],6),p,d,spin));if(stud)K.add(S.dark,on(knob([[r*.52,w],[r*.52,w+h+stud*.86],[r*.40,w+h+stud]],7),p,d))};
  // a bunch of them in a circle around c. a: where the first one is
  const bolts=(K,n,c,R,d='z',r,o={})=>{const v=V3(...(WAY[d]||d)).normalize(),u=Math.abs(v.y)>.9?V3(1,0,0):Y.clone().cross(v).normalize(),w=v.clone().cross(u);for(let i=0;i<n;i++){const q=(o.a??.5/n*TAU)+i/n*TAU;bolt(K,[0,1,2].map(k=>c[k]+R*(u.getComponent(k)*Math.cos(q)+w.getComponent(k)*Math.sin(q))),d,r,{...o,spin:q})}};
  // where a weld went, around something round. x: along it, r: how far out it sits
  const bead=(K,x,r,w=.005,{a0=0,a1=TAU,n=26,at=X,m,p=[]}={})=>{const q=turn([[x-w,r-.0008],[x-w*.45,r+w*.62],[x+w*.45,r+w*.62],[x+w,r-.0008]],a0,a1,n,at);K.add(m||stock().weld,q.skin,...p);if(q.cut)K.add(stock().cut,q.cut,...p)};

  /* ---------- bearings and seals ----------
     The outside of one stays in the housing and gets sawn with it. The inside, the cage and what rolls go around with the shaft.
     c: how far along, r0 to r1: the shaft to the housing, w: how wide. taper: 0 for balls, 1 or -1 for tapered rollers, with their fat ends that way */
  const lay=(r0,r1,w,t)=>{const H=r1-r0,L=w*.74,k=.21,rm=r0+H*.50,a=H*.165,b=H*.215;return{H,L,k,rm,a,b,q0:rm-L/2*k-a,q1:rm+L/2*k-b,R0:rm-L/2*k+a,R1:rm+L/2*k+b}};
  const cup=(K,c,r0,r1,w,{taper=0,a0=0,a1=TAU,n=24,at=X,p=[]}={})=>{const S=stock(),H=r1-r0,q=lay(r0,r1,w),s=taper||1,P=taper?[[-q.L*.50,r1],[-q.L*.50,q.R0+.0002],[q.L*.44,q.R1],[q.L*.44,r1]]:[[-w/2,r1],[-w/2,r1-H*.30],[-w*.26,r1-H*.30],[0,r1-H*.20],[w*.26,r1-H*.30],[w/2,r1-H*.30],[w/2,r1]],g=turn(P.map(([a,r])=>[c+a*s,r]),a0,a1,n,at);K.add(S.raw,g.skin,...p);if(g.cut)K.add(S.cut,g.cut,...p)};
  const BALL=r=>raw(new T.SphereGeometry(r,6,3)),race=(K,c,r0,r1,w,{taper=0,at=X,n,p=[]}={})=>{const S=stock(),H=r1-r0,side=(m,P,N)=>{const o=[];for(let i=1;i<P.length;i++)for(let j=0;j<N;j++){const f=(i,j)=>at(c+P[i][0]*(taper||1),P[i][1],j/N*TAU),A=f(i-1,j),B=f(i,j),C=f(i,j+1),D=f(i-1,j+1);o.push(...A,...B,...C,...A,...C,...D)}K.add(m,tri3(o),...p)};
    if(!taper){const rm=(r0+r1)/2,b=H*.30,N=n||clamp(Math.round(TAU*rm/(b*2.45)),7,10);side(S.steel,[[-w/2,r0],[-w/2,r0+H*.31],[w/2,r0+H*.31],[w/2,r0]],18);side(S.dark,[[-w*.30,rm-H*.10],[-w*.30,rm+H*.05],[w*.30,rm+H*.05],[w*.30,rm-H*.10]],N+4);for(let i=0;i<N;i++)K.add(S.raw,BALL(b),...at(c,rm,(i+.5)/N*TAU).map((v,k)=>v+(p[k]||0)));return}
    const q=lay(r0,r1,w),N=n||clamp(Math.round(TAU*q.rm/(q.b*2.42)),10,20),L=q.L/2;side(S.steel,[[-w/2,r0],[-w/2,q.q0+H*.05],[-L,q.q0+H*.05],[-L,q.q0],[L,q.q1],[L,q.q1+H*.15],[w/2,q.q1+H*.15],[w/2,r0]],20);side(S.dark,[[-L*1.12,q.rm-L*q.k-H*.05],[-L*1.12,q.rm-L*q.k+H*.05],[L*1.02,q.rm+L*q.k+H*.05],[L*1.02,q.rm+L*q.k-H*.05]],N);
    const o=[],n6=6;for(let i=0;i<N;i++){const a=(i+.5)/N*TAU,f=(u,j)=>{const r=u<0?q.a:q.b,t=j/n6*TAU,e=q.rm+u*q.k+Math.cos(t)*r,g=Math.sin(t)*r;return at(c+u*(taper||1),Math.hypot(e,g),a+Math.atan2(g,e))};for(let j=0;j<n6;j++)o.push(...f(-L,j),...f(L,j),...f(L,j+1),...f(-L,j),...f(L,j+1),...f(-L,j+1));for(const u of[-L,L])for(let j=1;j<n6-1;j++)o.push(...f(u,0),...f(u,j),...f(u,j+1))}K.add(S.raw,tri3(o),...p)};
  // a steel ring with a rubber lip. way: which side the wet is on
  const seal=(K,c,r0,r1,w,{way=1,a0=0,a1=TAU,n=24,at=X,p=[]}={})=>{const S=stock(),H=r1-r0,f=(m,P,saw)=>{const g=turn(P.map(([a,r])=>[c+a*way,r]),a0,a1,n,at);K.add(m,g.skin,...p);if(g.cut)K.add(saw,g.cut,...p)};f(S.dark,[[-w/2,r1],[w/2,r1],[w/2,r1-H*.20],[-w*.28,r1-H*.20],[-w*.28,r0+H*.42],[-w/2,r0+H*.42]],S.cut);f(S.rubber,[[-w*.27,r1-H*.24],[w*.10,r1-H*.24],[w*.10,r0+H*.40],[w*.42,r0+H*.24],[w*.30,r0+.0002],[-w*.27,r0+H*.36]],S.rubber)};
  /* A gear and the middle of it. bore: what it sits on. w: how wide. Big ones are thinner in the middle and have holes in them, to save weight. gone: teeth that broke off */
  const gear=(K,m,N,r,x,w,bore,{lean=0,gone,thin,fresh,at=X}={})=>{const a=x-w/2,b=x+w/2;K.add(m,Cog.lean(N,r,a,b,{lean,at,web:0,only:gone&&(t=>!gone(t))}));if(gone)K.add(fresh||stock().raw,Cog.lean(N,r,a,b,{lean,at,gone,web:0,only:gone}));const h=Math.max(bore*1.35,r*.42),d=r>.045&&!thin?w*.26:0,n=Math.max(12,Math.min(18,N)),e1=r*(1-.52*PI/N)*(1+4.9/n/n),f=(l,n)=>{const o=[];for(let i=1;i<l.length;i++)for(let j=0;j<n;j++){const v=(i,j)=>at(l[i][0],l[i][1],j/n*TAU),A=v(i-1,j),B=v(i,j),C=v(i,j+1),D=v(i-1,j+1);o.push(...A,...B,...C,...A,...C,...D)}K.add(m,tri3(o))};
    if(!d){f([[a,bore],[a,e1]],n);f([[b,e1],[b,bore]],n);return}for(const[e,s]of[[a,1],[b,-1]]){f([[e,bore],[e,h],[e+s*d,h*1.05],[e+s*d,r*.70],[e,r*.76],[e,e1]],n);for(let i=0;i<6;i++){const q=(i+.5)/6*TAU,[u,v,t]=at(e+s*(d-.0004),(h*1.05+r*.70)/2,q);K.add(stock().black,on(knob([[r*.085,0]],8),[u,v,t],at===X?s>0?'-x':'x':s>0?'-z':'z'))}}};

  /* ---------- what it all stands on ----------
     Two inch square tube, welded. Two runners with a crosspiece at each end, up on four round feet that screw up and down, because nobody's floor is flat. Posts go up from there, with a gusset on the sides they'd lean
     toward. What's on top is in a saddle, on a pad or bolted to a plate. A truck motor gets three inch. Nothing gets a different color */
  const FOOT=.044,TUBE=.050,beam=(a,b,w,h=w,e=.0055)=>{const A=V3(...a),B=V3(...b),l=A.distanceTo(B),z=B.clone().sub(A).normalize(),x=Math.abs(z.y)>.95?V3(1,0,0):Y.clone().cross(z).normalize(),y=z.clone().cross(x),m=new T.Matrix4().makeBasis(x,y,z);m.setPosition(A.lerp(B,.5));return chunk(w,h,l,e).applyMatrix4(m)},
    tube=(K,a,b,w=TUBE,h=w)=>{K.add(stock().stand,beam(a,b,w,h))};
  // g: the floor. y: the bottom of what it's holding up
  const foot=(K,x,z,g,y=g+FOOT)=>{const S=stock();K.add(S.rubber,on(knob([[.034,0],[.034,.008],[.025,.013]],12),[x,g,z]));K.add(S.steel,on(knob([[.0078,.012],[.0078,y-g+.002]],8),[x,g,z]));bolt(K,[x,y,z],'-y',.0150,{h:.010})};
  // a corner of plate, welded in where a post meets a runner. d: which way it goes from there
  const gusset=(K,x,y,z,d,s=.085,h=s*1.3,t=.007)=>K.add(stock().stand,put(Slice.solid([[-.001,-.001],[s,-.001],[s,.012],[.012,h],[-.001,h]],t/2,-t/2),x,y,z,0,{x:0,'-x':PI,z:-PI/2,'-z':PI/2}[d]));
  // the bottom of every stand. Runs along x, or along z if you say so. a: along it, b: across, lift: how far up the feet hold it. Gives back how high the top of it is
  const sled=(K,{a0,a1,b0,b1,g,w=TUBE,way='x',cross=[],feet,lift=FOOT}={})=>{const P=(a,b,y)=>way==='x'?[a,y,b]:[b,y,a],y=g+lift+w/2;for(const b of[b0,b1])tube(K,P(a0,b,y),P(a1,b,y),w);for(const a of[a0+w/2,...cross,a1-w/2])tube(K,P(a,b0+w/2-.001,y),P(a,b1-w/2+.001,y),w,w*.98);for(const[a,b]of feet||[[a0+w*.7,b0],[a0+w*.7,b1],[a1-w*.7,b0],[a1-w*.7,b1]]){const[x,,z]=P(a,b,0);foot(K,x,z,g,g+lift)}return y+w/2};
  // on: which sides get a gusset. slide: the bottom half's a sleeve up to here, and the top half slides in it with a pin through both
  const post=(K,x,z,y0,y1,{w=TUBE,on:l=[],s,slide}={})=>{const S=stock();if(slide&&slide<y1-.02){const v=w*.76;tube(K,[x,y0-.001,z],[x,slide,z],w);tube(K,[x,slide-.06,z],[x,y1,z],v);const y=slide-w*.42;K.add(S.steel,put(cyl(.0052,w+.030,8),0,0,0,PI/2),x,y,z);K.add(S.steel,put(raw(new T.TorusGeometry(.0105,.0018,4,10)),0,0,0,0,PI/2),x,y-.0095,z+w/2+.013)}else tube(K,[x,y0-.001,z],[x,y1,z],w);for(const d of l){const e=w/2-.001;gusset(K,x+(d==='x'?e:d==='-x'?-e:0),y0,z+(d==='z'?e:d==='-z'?-e:0),d,s)}};
  /* what a round thing sits in, and the strap over the top of it. c: the middle of what it's holding, r: how far out that is, way: which way that runs. The neck's as wide as the post under it.
     Gives back where the bottom of the neck is */
  const saddle=(K,c,r,{way='x',w=TUBE,long=w*.94,strap=true}={})=>{const S=stock(),t=.0075,e=.030,q=Math.asin(.009/(r+t)),R=r+t,hw=Math.min(w/2,R*.92),a=Math.asin(hw/R),dn=-(R+.022),n=8,E=strap?[[-r-e,-.0008],[-r-e,-.009]]:[[-R,-.0008]],lo=[...E,...Slice.arc(0,0,R,PI+q,PI*1.5-a,4),[-hw,dn],[hw,dn],...Slice.arc(0,0,R,PI*1.5+a,TAU-q,4),...E.slice().reverse().map(([a,b])=>[-a,b]),...Slice.arc(0,0,r+.0002,TAU-.001,PI+.001,n+4)],up=[[r+e,.0008],[r+e,.009],...Slice.arc(0,0,R,q,PI-q,n+2),[-r-e,.009],[-r-e,.0008],...Slice.arc(0,0,r+.0002,PI-.001,.001,n+4)],turn_=way==='x'?PI/2:0;
    for(const o of strap?[lo,up]:[lo])K.add(S.stand,put(Slice.solid(o,long/2,-long/2),c[0],c[1],c[2],0,turn_));if(strap)for(const s of[1,-1]){const u=s*(r+e*.60),p=v=>way==='x'?[c[0],c[1]+v,c[2]+u]:[c[0]+u,c[1]+v,c[2]];bolt(K,p(.009),'y',.0085,{washer:1});bolt(K,p(-.009),'-y',.0085,{stud:.004})}return c[1]+dn};
  // what the round bottom of something that's been sawn in half sits on: a block cut to fit it, with rubber in between. a0 to a1: how much of it, counted the way Cog.X does. The post goes under the middle of that
  const chock=(K,c,r,{a0=PI*1.25,a1=PI*1.75,w=TUBE*.94}={})=>{const S=stock(),A=Slice.arc(0,0,r+.0034,a0,a1,8),B=Slice.arc(0,0,r-.0006,a1,a0,8),lo=c[1]-(r+.030),q=[...A,[A.at(-1)[0],-r-.030],[A[0][0],-r-.030]],f=(m,o,w)=>K.add(m,put(Slice.solid(o,w/2,-w/2),c[0],c[1],c[2],0,-PI/2));f(S.stand,q,w);f(S.rubber,[...A,...B],w-.004);return lo};
  // what a flat thing sits on. y: the bottom of what's on it. Gives back where the post stops
  const pad=(K,x,y,z,w=.12,d=.12)=>{const S=stock();K.add(S.rubber,chunk(w-.008,.0075,d-.008,.002),x,y-.0033,z);K.add(S.stand,chunk(w,.010,d,.0025),x,y-.0120,z);return y-.0165};
  // a plate that something's bolted to through its corners. p: the middle of its face, d: which way that faces
  const plate=(K,p,d,w,h,{t=.010,r=.0080,in_=.016,m,heads=true}={})=>{const v=V3(...(WAY[d]||d)).normalize(),u=Math.abs(v.y)>.9?V3(1,0,0):Y.clone().cross(v).normalize(),q=v.clone().cross(u),g=chunk(w,h,t,.0025).applyMatrix4(new T.Matrix4().makeBasis(u,q,v));K.add(m||stock().stand,g,p[0]-v.x*t/2,p[1]-v.y*t/2,p[2]-v.z*t/2);if(heads)for(const a of[1,-1])for(const b of[1,-1])bolt(K,[0,1,2].map(k=>p[k]+u.getComponent(k)*a*(w/2-in_)+q.getComponent(k)*b*(h/2-in_)),d,r)};

  /* ---------- joints ----------
     A cross with a cap on each end of it, and two forks that hold on to the caps. rc: how big the caps are, wd: how wide it is across them. Along x */
  // two ears with caps in them. x0: where they come from. ax: 0 stands them up and down, 1 lays them front to back
  const ears=(K,m,rc,wd,x0,ax)=>{const S=stock(),h=wd/2,s=Math.sign(x0)||1,R=rc*1.32,t=rc*1.05,o=[[x0,-R],...Slice.arc(0,0,R,s>0?-PI/2:PI/2,s>0?-PI*1.5:-PI/2,8),[x0,R]].map(([a,b])=>[a,b]);for(const q of[1,-1]){const g=Slice.solid(s>0?o:o.map(([a,b])=>[a,b]),t/2,-t/2),lift=q*(h-rc*.34);K.add(m,ax?put(g,0,0,lift):put(g,0,lift,0,PI/2));const d=ax?q>0?'z':'-z':q>0?'y':'-y',c=v=>ax?[0,0,q*v]:[0,q*v,0];K.add(S.raw,on(knob([[rc,0],[rc,rc*.62],[rc*.90,rc*.70]],12),c(h-rc*.34),d));K.add(S.dark,on(knob([[rc*.60,0],[rc*.60,rc*.74]],10),c(h-rc*.34),d))}},
    cross=(K,rc,wd)=>{const S=stock();K.add(S.steel,cyl(rc*.60,wd*.90,10));K.add(S.steel,put(cyl(rc*.60,wd*.90,10),0,0,0,PI/2));K.add(S.steel,blob(rc*1.15,1))},
    // the tube past it: a neck, the weld, a line of paint, and where it's sawn off. s: which way it goes, x0: where the neck starts, r and t: how big around and how thick
    tail=(K,s,x0,rc,r,t,l=.115,m)=>{const S=stock();m??=S.black;K.add(S.dark,turn([[s*x0,0],[s*x0,rc*1.7],[s*(x0+.010),rc*2.0],[s*(x0+.026),r],[s*(x0+.032),r],[s*(x0+.032),0]],0,TAU,20).skin);bead(K,s*(x0+.032),r,.0042,{n:20});const a=x0+.030,e=a+l;K.add(m,turn([[s*a,r-t],[s*a,r],[s*e,r],[s*e,r-t]],0,TAU,22).skin);K.add(S.cut,ring(Math.min(s*e,s*(e+.0008)),Math.max(s*e,s*(e+.0008)),r-t,r,22));K.add(S.stripe,chunk(l-.012,.0012,.008,.0002),s*(a+l/2+.003),r+.0004,0)};
  // the half that's bolted to something: a collar, a flare, two ears and a nut down the middle. s: which way the joint is from there
  const fork=(K,s,rc,wd,ax=0)=>{const S=stock(),L=rc*3,h=wd/2;K.add(S.dark,turn([[-s*(L+.022),.010],[-s*(L+.022),rc*1.9],[-s*(L+.002),rc*2.1],[-s*(L-.004),h*.98],[-s*(L-.012),h*.94],[-s*(L-.014),.010],[-s*(L-.014),0],[-s*(L+.010),0]],0,TAU,20).skin);ears(K,S.dark,rc,wd,-s*L*.86,ax);bolt(K,[-s*(L-.014),0,0],s>0?'x':'-x',.0125,{h:.010})},
    // and the half with the tube on it
    forked=(K,s,rc,wd,ax=1)=>{const S=stock(),L=rc*3,h=wd/2;ears(K,S.dark,rc,wd,s*L*.86,ax);K.add(S.dark,turn([[s*(L-.012),0],[s*(L-.012),h*.94],[s*(L-.004),h*.98],[s*(L+.004),rc*1.8],[s*(L+.004),0]],0,TAU,20).skin)},
    // a whole one, straight, that isn't going to bend
    ujoint=(K,rc,wd,{r=.030,t=.0022,l=.115}={})=>{fork(K,1,rc,wd);cross(K,rc,wd);forked(K,1,rc,wd);tail(K,1,rc*3+.002,rc,r,t,l)};
  // build it along x, then stand it on p and point it along d. spin: around itself
  const aimed=(K,p,d,f,spin=0)=>{const J=new Kit(-1,1);f(J);const v=V3(...(WAY[d]||d)).normalize(),q=new T.Quaternion().setFromUnitVectors(V3(1,0,0),v).multiply(new T.Quaternion().setFromAxisAngle(V3(1,0,0),spin)),M4_=new T.Matrix4().compose(V3(...p),q,V3(1,1,1));for(const[m,l]of J.b)for(const g of l){g.deleteAttribute('color');K.add(m,g.applyMatrix4(M4_))}};

  /* ---------- what a wheel bolts to ----------
     Built along +x with the face the wheel sits on at 0. Stand it wherever with aimed */
  // n: how many studs, r: how far out they are. kind: lock is one you turn by hand to let the wheel coast, cap is a dust cap, full has the shaft bolted to the end of it, semi is just the shaft
  const hub=(K,{n,r,kind='full',k=1,nuts=true})=>{const S=stock(),f=(m,P,N=24)=>K.add(m,turn(P,0,TAU,N).skin);for(let i=0;i<n;i++){const p=X(0,r,(i+.5)/n*TAU);K.add(S.dark,on(knob([[.0062,-.004],[.0062,.036],[.0046,.040]],8),p,'x'));if(nuts){K.add(S.steel,on(knob([[.0082,0],[.0112,.0045]],10),p,'x'));bolt(K,[p[0]+.0045,p[1],p[2]],'x',.0112,{h:.011})}}
    if(kind==='lock'){f(S.raw,[[0,0],[0,.037*k],[.016,.037*k],[.019,.034*k],[.040,.0335*k],[.044,.029*k],[.044,0]],26);f(S.dark,[[.0438,0],[.0438,.021*k],[.0470,.020*k],[.0470,0]],20);K.add(S.red,chunk(.0040,.0070,.032*k,.001),.0488,0,0);bolts(K,6,[.0190,0,0],.0352*k-.0006,'x',.0030,{h:.0026,m:S.dark})}
    else if(kind==='cap')f(S.raw,[[0,0],[0,.031*k],[.012,.031*k],[.026,.027*k],[.033,.017*k],[.035,0]],22);
    else if(kind==='full'){f(S.dark,[[0,0],[0,.036*k],[.010,.036*k],[.013,.032*k],[.013,0]]);bolts(K,8,[.0112,0,0],.0265*k,'x',.0046,{h:.006})}
    else{f(S.dark,[[0,0],[0,.030*k],[.004,.029*k],[.004,0]]);f(S.black,[[.0038,0],[.0038,.011*k],[.0044,.011*k],[.0044,0]],16)}},
  // a disc and the hat that holds it, with the face of the hat at 0 and the disc behind it. hat: how far out that goes, at: how far back the middle of the disc is, th: how thick
  disc=(K,{R,hat,back,th,bore=.030,fins=26})=>{const S=stock(),f=(m,P,N=40)=>K.add(m,turn(P,0,TAU,N).skin),a=-back+th/2,b=-back-th/2,t=th*.30;f(S.iron,[[0,bore],[0,hat-.003],[-.003,hat],[a-t*.6,hat],[a-t*.6,hat-.007],[-.007,hat-.007],[-.007,bore]]);for(const[e,s]of[[a,-1],[b,1]]){f(S.bored,[[e,hat-.007],[e,R-.0012],[e+s*.0012,R],[e+s*t,R],[e+s*t,hat-.007]]);K.add(S.swept,ring(Math.min(e,e-s*.0005),Math.max(e,e-s*.0005),R-(R-hat)*.88,R-.0024,40))}
    const l=R-hat-.004,m=(R+hat)/2;for(let i=0;i<fins;i++){const q=(i+.5)/fins*TAU;K.add(S.bored,put(raw(new T.BoxGeometry(th-2*t+.0004,.0042,l)),0,0,0,-q),...X(-back,m,q))}},
  /* what squeezes it. Doesn't turn. s: which way is out. q: where around it, w: how far it reaches each way, arm: how far in from there it's bolted to something */
  caliper=(K,{x=0,R,th,s=1,q=0,k=1,w=.36,arm=.056,m,y=0})=>{const S=stock(),c=l=>l.map(([a,r])=>[x+s*a,r]),h=th/2,f=(m,P,a=w,n=22)=>{const g=turn(c(P),q-a,q+a,n);K.add(m,g.skin,0,y,0);K.add(m,g.cut,0,y,0)},O=h+.026,I=-h-.032,at=(a,r,u)=>{const p=X(x+s*a,r,u);return[p[0],p[1]+y,p[2]]};m??=S.iron;
    f(m,[[O,R-.044*k],[O,R+.004],[O-.009,R+.014],[I+.010,R+.014],[I,R+.004],[I,R-.050*k],[-h-.0125,R-.050*k],[-h-.0125,R+.0040],[h+.0125,R+.0040],[h+.0125,R-.044*k]]);for(const e of[1,-1]){f(S.black,[[e*(h+.0008),R-.042*k],[e*(h+.0008),R-.002],[e*(h+.0075),R-.002],[e*(h+.0075),R-.042*k]],w*.80,16);f(S.dark,[[e*(h+.0075),R-.043*k],[e*(h+.0075),R],[e*(h+.0122),R],[e*(h+.0122),R-.043*k]],w*.84,16)}
    // the piston's in the part on the inside. A screw to bleed it, and where the hose goes in
    const r=R-.026*k,d=s>0?'-x':'x';K.add(m,on(knob([[.0275*k,-.002],[.0275*k,.012],[.0215*k,.020]],16),at(I,r,q),d));K.add(S.brass,on(knob([[.0072,0],[.0072,.010]],6),at(I-.0185,r+.006,q),d));K.add(S.steel,on(knob([[.0036,-.002],[.0036,.011],[.0024,.014]],7),at(I+.006,R+.0135,q-w*.55),at(0,1,q-w*.55).map((v,i)=>v-[x,y,0][i])));
    // two pins it slides on, in a bracket that's bolted to whatever doesn't turn
    f(S.iron,[[I-.0005,R-.058*k],[I-.0005,R-.036*k],[I-.0115,R-.036*k],[I-.0115,R-.058*k]],w+.10,18);for(const e of[1,-1]){const u=q+e*(w+.05),p=at(I-.012,R-.047*k,u);K.add(S.rubber,on(knob([[.0085,.0110],[.0085,.0225],[.0065,.0240]],10),p,s>0?'x':'-x'));bolt(K,p,d,.0090);if(arm!=null){const v=q+e*w*.80,A=at(I-.006,R-.050*k,v),B=at(I-.006,arm*k,q+e*w*1.15);K.add(S.iron,beam(A,B,.024,.011,.002))}}},

  /* ---------- the end of a front axle ----------
     The steering axis stands on 0 and the axle's off toward -s. h: how far up and down the ball joints are, k: how big it all is, king: it has kingpins instead */
  // what's welded on the tube. xb: where the tube stops, rt: how big around that is
  cee=(K,m,s,{xb,rt,h,k=1})=>{K.add(m,turn([[xb-s*.030,rt*.99],[xb-s*.030,rt*1.22],[xb+s*.004,rt*1.30],[xb+s*.010,rt*1.24],[xb+s*.010,rt*.80],[xb-s*.004,rt*.76]],0,TAU,24).skin);for(const u of[1,-1]){K.add(m,Slice.solid([[xb-s*.024,u*rt*.9],[xb-s*.020,u*(h*.72)],[-s*.034*k,u*(h+.012)],[s*.018*k,u*(h+.012)],[s*.018*k,u*(h-.010)],[-s*.022*k,u*(h-.012)],[xb+s*.012,u*rt*.9]],.026*k,-.026*k));K.add(m,cyl(.027*k,.026,16),0,u*h,0)}},
  // what turns in it, and what the wheel rides on. F: how far out the face is that the brake bolts to, xh: where the wheel's face is
  knuckle=(K,m,s,{h,k=1,F,xh,king})=>{const S=stock(),y=h-.024*k,f0=Math.min(.034*k,F-.010);K.add(m,Slice.solid([[s*.052*k,-y-.004],[s*.052*k,y+.004],[s*.018*k,y+.012],[-s*.016*k,y+.010],[-s*.016*k,y-.012],[s*.012*k,y-.016],[s*.028*k,y-.034*k],[s*.028*k,-y+.034*k],[s*.012*k,-y+.016],[-s*.016*k,-y+.012],[-s*.016*k,-y-.010],[s*.018*k,-y-.012]],.030*k,-.030*k));K.add(m,ring(Math.min(s*f0,s*F),Math.max(s*f0,s*F),.030*k,.064*k,24));
    for(const u of[1,-1]){if(king){K.add(m,cyl(.034*k,.040*k,16,.026*k),0,u*(h+.012+.020*k),0);K.add(S.steel,cyl(.036*k,.007,16),0,u*(h+.013),0);for(const z of[1,-1])for(const w of[1,-1])bolt(K,[w*.017*k,u*(h+.012+.040*k),z*.017*k],u>0?'y':'-y',.0070)}else{K.add(S.steel,cyl(.010*k,.050*k,10,.013*k),0,u*(h-.012),0);K.add(S.black,cyl(.018*k,.012,12,.012*k),0,u*(y+.020),0);bolt(K,[0,u*(h+.0125),0],u>0?'y':'-y',.0130*k,{stud:.006})}}
    K.add(m,turn([[s*(F-.002),.026*k],[s*(F-.002),.044*k],[s*(F+.007),.044*k],[s*(F+.008),.036*k],[s*(xh-.054*k),.031*k],[s*(xh-.054*k),.026*k]],0,TAU,20).skin);bolts(K,6,[s*F,0,0],.054*k,s>0?'x':'-x',.0072)},
  /* ---------- rods ----------
     A ball in a cup on each end, a boot over it, and a stud with a nut on it through whatever it's holding. Lies along x with its middle at 0. up: which way the studs go, 1 or -1, or z if it's on its side, or 0 for no stud at all. grip: how thick what they go through is. A rod takes one of each, or two: the +x end, then the other */
  rodEnd=(K,x,s,{up=1,r=.0140,grip=.020})=>{const S=stock(),d=typeof up==='string'?up:up>0?'y':'-y',far=d[0]==='-'?d[1]:'-'+d,W=WAY[d];if(!up){/* no stud: a ball in a cup that points straight at you, inside of a boot */K.add(S.dark,put(cyl(.0150,.030,12),0,0,0,0,0,PI/2),x-s*.008,0,0);K.add(S.steel,blob(.0125,1),x+s*.006,0,0);return}K.add(S.dark,on(knob([[.0130,-.0125],[.0168,-.0085],[.0168,.0070],[.0120,.0115]],12),[x,0,0],d));K.add(S.dark,on(knob([[.0130,.0125],[.0100,.0140]],12),[x,0,0],far));K.add(S.rubber,on(knob([[.0118,.0112],[.0132,.0150],[.0078,.0212]],10),[x,0,0],d));K.add(S.steel,on(knob([[.0062,.020],[.0062,.024+grip+.013]],8),[x,0,0],d));bolt(K,[x+W[0]*(.0220+grip),W[1]*(.0220+grip),W[2]*(.0220+grip)],d,.0118,{h:.0095});K.add(S.dark,put(cyl(r*.80,.034,10),0,0,0,0,0,PI/2),x-s*.030,0,0)},
  rod=(K,len,r,m,{up=1,grip=.020,clamp=true}={})=>{const S=stock(),h=len/2;K.add(m,put(cyl(r,len-.076,14),0,0,0,0,0,PI/2));for(const s of[1,-1]){rodEnd(K,s*h,s,{up:Array.isArray(up)?up[s>0?0:1]:up,r,grip:Array.isArray(grip)?grip[s>0?0:1]:grip});/* it screws in and out of the rod, and this stops it */if(clamp){K.add(S.dark,ring(s*(h-.054)-.008,s*(h-.054)+.008,r,r+.0035,16));bolt(K,[s*(h-.054),-(r+.0075),-.009],'-z',.0052,{h:.004});K.add(S.dark,raw(new T.BoxGeometry(.013,.011,.016)),s*(h-.054),-(r+.0070),0);bolt(K,[s*(h-.054),-(r+.0075),.008],'z',.0052,{h:.004})}else bolt(K,[s*(h-.036),0,0],s>0?'x':'-x',r*1.12,{h:.010})}};

  /* ---------- hoses ----------
     Out of one fitting and into another. a, b: [where the hole is, which way it faces]. mid: anywhere it has to go on the way. Both ends get a nut and a crimp that line up with the hole. Gives back the line down the middle */
  const end=(K,[p,d],r)=>{const S=stock(),v=V3(...(WAY[d]||d)).normalize(),at=k=>p.map((q,i)=>q+v.getComponent(i)*k),w=Math.max(r*1.55,.0072);K.add(S.brass,on(knob([[w,-.001],[w,.011],[w*.80,.013]],6),at(0),d));K.add(S.steel,on(knob([[r*1.32,0],[r*1.32,.020],[r*1.08,.022]],9),at(.0125),d));return at(.030)},
    hose=(K,a,b,mid=[],r=.0078,{m,n=8,step=.022,run=.050}={})=>{const go=([p,d],k)=>{const v=V3(...(WAY[d]||d)).normalize();return p.map((q,i)=>q+v.getComponent(i)*k)},P=[go(a,.012),go(a,run),...mid,go(b,run),go(b,.012)].map(p=>V3(...p)),c=new T.CatmullRomCurve3(P,false,'centripetal',.5),l=c.getSpacedPoints(Math.max(8,Math.round(c.getLength()/step))).map(q=>q.toArray());K.add(m||stock().rubber,pipe(l,r,n));for(const e of[a,b])end(K,e,r);return c};

  /* ---------- a dial ----------
     Faces you. arcs: [from, to, paint], from 0 to 1. Gives back how to turn a number from 0 to 1 into an angle, for the needle */
  const dial=(K,[x,y,z],r,arcs=[],{n=10,big=2}={})=>{const S=stock(),A=u=>(210-240*clamp(u,0,1))*DEG;K.add(S.dark,put(cyl(r+.0050,.022,30),0,0,0,PI/2),x,y,z-.012);K.add(S.face,put(cyl(r,.0010,30),0,0,0,PI/2),x,y,z);K.add(S.raw,put(turn([[-.0015,r-.0006],[-.0015,r+.0056],[.0022,r+.0040],[.0022,r-.0006]],0,TAU,34,Z).skin,x,y,z));for(const[a,b,m]of arcs)if(b>a)K.add(m,put(turn([[.0006,r*.80],[.0006,r*.90],[.0010,r*.90],[.0010,r*.80]],A(b),A(a),30,Z).skin,x,y,z));
    for(let i=0;i<=n;i++){const q=A(i/n),k=r*(i%big?.09:.18);K.add(S.cream,put(chunk(k,r*.038,.0006,.0002),0,0,0,0,0,q),x+Math.cos(q)*(r*.76-k/2),y+Math.sin(q)*(r*.76-k/2),z+.0008)}return A},
    // it points along +x. Put it in a group of its own at the middle of the dial, and turn that
    needle=(K,r)=>{const S=stock();K.add(S.amber,Slice.solid([[-r*.21,-r*.045],[-r*.21,r*.045],[r*.73,r*.017],[r*.73,-r*.017]],.0036,.0024));K.add(S.black,put(cyl(r*.115,.0040,14),0,0,0,PI/2),0,0,.0036)};

  /* What's on the bench shades the floor it's on, the way a rig does, and the rig that isn't there doesn't. now: what's up there. feet: where it touches */
  /* ---------- where you're standing when you get there ----------
     Same spot for every bench, all of it in the picture, and a moment later you walk up to whatever the first page is about. Nothing jumps from one to the next, because they all start here */
  const DOOR={at:[0,.56,-.03],r:.68,w:.88,yaw:.46,pitch:.20},walkUp=R=>{R.door=true;clearTimeout(R.doorT);R.doorT=setTimeout(()=>{R.door=false;if(R.on)R.look()},700)},
    // s: what the page wants. Pages count from the middle of what's on the stand, and this counts from the floor
    from=(R,s)=>R.door?{...DOOR,at:[DOOR.at[0],DOOR.at[1]+R.view.ground,DOOR.at[2]]}:s;
  const J={DOOR,walkUp,from,mat,stock,chock,get m(){return stock()},BRIGHT,WAY,warmth,push,on,knob,bolt,bolts,bead,cup,race,seal,gear,BALL,FOOT,TUBE,beam,tube,foot,gusset,sled,post,saddle,pad,plate,ears,cross,tail,fork,forked,ujoint,aimed,cee,knuckle,hub,disc,caliper,rodEnd,rod,end,hose,dial,needle};return J})();

/* Something on a bench. The things every one of them does: a lump of parts that moves together, half of something round, a spring from here to there, and cleaning up after itself */
class Cutout{
  constructor(){this.root=new T.Group();this.own=[]}
  // the shop's stuff, and whatever paint only this one needs
  paints(more){this.own.push(...Object.values(more));return this.m=Object.assign(Object.create(Jig.stock()),more)}
  free(){this.flag(null,0);this.root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.userData.own)o.material.dispose()}});for(const m of this.own)m.dispose()}
  /* light up whatever would let go first, and say where it is. lvl: 0 leave it alone, 1 it's close, 2 it breaks. The paint's a copy, because the shop's steel is on everything.
     Each stand's own part(what) says which pieces that is (on) and where to point (at). With no at, it's the middle of the first one */
  flag(what,lvl){const h=this.hot;if(h?.what===what&&h.lvl===lvl)return;if(h){for(const[o,m]of h.was)o.material=m;for(const m of h.mats)m.dispose()}this.hot=null;if(!lvl)return;
    const q=this.hot={what,lvl,was:new Map(),mats:[]},seen=new Map(),paint=m=>{let c=seen.get(m);if(!c){c=m.clone();c.color.lerp(new T.Color(lvl>1?'#c4200c':'#d08a34'),lvl>1?.78:.5);c.emissive?.set(lvl>1?'#ff2a08':'#d8842c');c.clippingPlanes=m.clippingPlanes;c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;seen.set(m,c);q.mats.push(c)}return c};
    for(const g of this.part(what)?.on||[])g?.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!q.was.has(o)){q.was.set(o,o.material);o.material=paint(o.material)}});this.glow(0)}
  // it breathes, slowly
  glow(t){const h=this.hot;if(h)for(const m of h.mats)m.emissiveIntensity=h.lvl>1?this.loud*(1+.5*Math.sin(t*3.2)):.18}
  aims(what){const p=this.part(what);if(!p)return[];if(p.at)return p.at;const g=p.on.find(Boolean);if(!g)return[];this.root.updateMatrixWorld(true);const c=new T.Box3().setFromObject(g).getCenter(V3());this.root.worldToLocal(c);return[c.toArray()]}
  get loud(){return .26}
  part(){return null}
  // every piece of this that's painted one of these
  painted(g,...m){const l=[];g?.traverse(o=>{if(o.isMesh&&m.includes(o.material))l.push(o)});return l}
  // a lump of parts that moves together. cell: how finely the shade in its corners is worked out
  bit(fn,into=this.root,cell=.03){const g=new T.Group(),K=new Kit(-.3,.35);fn(K,g);K.nooks(cell);K.into(g);into.add(g);return g}
  /* outlines are [along, out from the middle]. An outline spun part of the way around something that runs along x or z, sawn ends and all */
  spun(K,m,poly,a0,a1,n,at,bend,cut){const q=Cog.turn(poly,a0,a1,n,at,bend);K.add(m,q.skin);if(q.cut)K.add(cut||this.m.cut,q.cut)}
  // the half that's away from you of something lying along x, at this height and this far back. cut: what the sawn face is, if it isn't red
  back(K,m,poly,y=0,z=0,cut,n=30){const q=Cog.turn(poly,PI/2,PI*1.5,n);K.add(m,q.skin,0,y,z);K.add(cut||this.m.cut,q.cut,0,y,z)}
  along(K,m,poly,y=0,z=0,n=24){K.add(m,Cog.turn(poly,0,TAU,n).skin,0,y,z)}
  // a spring from here to there
  coil(K,m,a,b,r,w,turns){const A=V3(...a),B=V3(...b),L=A.distanceTo(B),g=Slice.coil(r,w,turns),q=new T.Quaternion().setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize()),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*L);K.add(m,g.applyMatrix4(new T.Matrix4().compose(A,q,V3(1,1,1))))}
  // a bolt that faces you
  bolt(K,x,y,z,r=.008,h=.007,m){Jig.bolt(K,[x,y,z-h/2],'z',r,{h,m})}
}
