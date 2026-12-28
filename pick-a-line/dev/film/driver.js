/* Whoever's driving: a person cut out of flat triangles, no clothes, no face, one gray all over. Corin picked the look from a picture of a low poly figure.
   The trunk and the head are set out corner by corner, half of each and mirrored. Arms and legs are rings pulled over a run of joints, and every other ring is turned half a step, which is where the long uneven triangles come from.
   driver(view) sits one in the seat with a hand on each side of the wheel. .turn(steer) moves the arms with it.
   arms: only those, for looking out through his eyes. hands: how far down from the top of the wheel he holds it, in radians */
"use strict";
const driver=(()=>{
const V=(...a)=>new T.Vector3(...a),{sin,cos,atan2,hypot,sqrt,PI}=Math,mix=(a,b,k)=>a+(b-a)*k;
// between two rings of the same number of corners. odd: the first one is the one that's turned
const band=(A,B,odd,out)=>{const n=A.length;for(let i=0;i<n;i++){const j=(i+1)%n;if(odd)out.push([A[i],B[i],B[j]],[A[i],A[j],B[j]]);else out.push([A[i],A[j],B[i]],[B[i],B[j],A[j]])}};
const fan=(A,p,out)=>A.forEach((a,i)=>out.push([a,A[(i+1)%A.length],p]));
/* half of a ring, front to back, in metres: across, up from the hip, ahead. Five corners start and end on the middle line, four go either side of it */
const TRUNK=[
  [[0,-.078,.062],[.088,-.080,.052],[.138,-.066,-.012],[.092,-.080,-.098],[0,-.074,-.104]],           // what's on the seat
  [[.064,.010,.110],[.154,.018,.054],[.172,.012,-.048],[.080,.004,-.130]],                               // hips
  [[0,.150,.106],[.088,.170,.084],[.128,.148,-.008],[.092,.176,-.088],[0,.158,-.082]],                   // waist
  [[.058,.322,.138],[.150,.336,.080],[.170,.350,-.032],[.076,.334,-.118]],                               // ribs
  [[0,.412,.122],[.112,.432,.132],[.186,.446,.010],[.126,.456,-.108],[0,.432,-.098]],                    // chest and shoulder blades
  [[.050,.502,.090],[.160,.520,.041],[.168,.532,-.041],[.068,.538,-.104]],                               // collarbones
  [[0,.548,.060],[.072,.580,.036],[.104,.586,-.016],[.070,.602,-.062],[0,.594,-.074]],                   // where the neck comes up out of the shoulders
  [[.032,.692,.050],[.060,.698,.010],[.054,.704,-.026],[.027,.708,-.044]]];
const HEAD=[
  [[0,-.112,.078],[.043,-.100,.050],[.060,-.090,.000],[.049,-.092,-.054],[0,-.090,-.068]],               // under the jaw
  [[.033,-.066,.094],[.068,-.048,.044],[.076,-.034,-.018],[.040,-.036,-.090]],                          // mouth, and the corner of the jaw
  [[0,-.004,.110],[.057,.016,.082],[.084,.024,.004],[.068,.018,-.069],[0,.022,-.101]],                   // nose, cheekbones
  [[.031,.080,.085],[.069,.086,.036],[.067,.093,-.037],[.033,.084,-.092]]];                              // forehead
const loop=(h,at)=>{const m=p=>[-p[0],p[1],p[2]];return(h.length===5?[...h,m(h[3]),m(h[2]),m(h[1])]:[...h,m(h[3]),m(h[2]),m(h[1]),m(h[0])]).map(p=>at(...p))};
const stack=(H,at,out,lo,hi)=>{const L=H.map(h=>loop(h,at));for(let i=1;i<L.length;i++)band(L[i-1],L[i],H[i-1].length===4,out);if(lo)fan(L[0],at(...lo),out);if(hi)fan(L[L.length-1],at(...hi),out)};
// rings: where, two ways across, and how far each way
const skin=(R,out,n=6)=>{const L=R.map((r,j)=>Array.from({length:n},(_,i)=>{const a=(i+(j&1)/2)/n*TAU,q=1+.10*(h2(i,j,r.k||1)-.5);return r.c.clone().addScaledVector(r.u,cos(a)*r.a*q).addScaledVector(r.v,sin(a)*r.b*q)}));for(let j=1;j<L.length;j++)band(L[j-1],L[j],(j-1)&1,out);const e=R[R.length-1];fan(L[0],R[0].c,out);fan(L[L.length-1],e.tip||e.c,out)};
const square=(u,d)=>u.clone().addScaledVector(d,-u.dot(d)).normalize();
/* a run of three joints, bent at the middle one. rows: [how far along (0 to 1 is the first bone, 1 to 2 the second), across the hinge, across the bend, pushed back] */
const limb=(A,B,C,hinge,rows,end=null)=>{const d1=B.clone().sub(A),d2=C.clone().sub(B),e1=d1.clone().normalize(),e2=d2.clone().normalize(),eb=e1.clone().add(e2).normalize();return rows.map(([t,a,b,o=0],i)=>{const c=t<=1?A.clone().addScaledVector(d1,t):B.clone().addScaledVector(d2,t-1),d=Math.abs(t-1)<.03?eb:t<1?e1:e2;let u=square(hinge,d);if(end&&t>1){const w=square(end,d);if(w.dot(u)<0)w.negate();u=square(u.lerp(w,t-1),d)}const v=d.clone().cross(u);c.addScaledVector(v,o);return{c,u,v,a,b,k:i+3}})};
// two bones of a given length between two points. pole: which way the joint goes
const reach=(S,B,p,q,pole)=>{const d=B.clone().sub(S),l=Math.min(d.length(),(p+q)*.985),n=d.normalize(),x=(l*l+p*p-q*q)/(2*l),y=sqrt(Math.max(0,p*p-x*x)),o=square(pole,n);return[S.clone().addScaledVector(n,x).addScaledVector(o,y),S.clone().addScaledVector(n,l)]};
const flat=l=>{const p=new Float32Array(l.length*9);let i=0;for(const t of l)for(const v of t){p[i++]=v.x;p[i++]=v.y;p[i++]=v.z}return p};
/* the skin: every triangle its own shade of the same gray */
// every triangle is its own gray, lighter the more it faces up and to the left, so you can count them even in the shade behind a windshield
const KEY=[.46,.72,.52],tone=(g,s=0)=>{const c=g.attributes.color.array,p=g.attributes.position.array;for(let i=0;i<c.length;i+=9){const n=i/9,a=p[i+3]-p[i],b=p[i+4]-p[i+1],d=p[i+5]-p[i+2],e=p[i+6]-p[i],f=p[i+7]-p[i+1],q=p[i+8]-p[i+2],N=[b*q-d*f,d*e-a*q,a*f-b*e],up=(N[0]*KEY[0]+N[1]*KEY[1]+N[2]*KEY[2])/(hypot(...N)||1),k=(.80+.40*h2(n,s,5))*(up>0?.78+.75*up:.78+.42*up),w=.03*(h2(n,s,8)-.5);for(let j=0;j<9;j+=3){c[i+j]*=k*(1+w);c[i+j+1]*=k;c[i+j+2]*=k*(1-w)}}return g};
return(v,{arms=false,color='#54524e',hands=1.35}={})=>{const c=v.chair,e=v.eye;if(!c)return null;const g=new T.Group(),M=std(color,.86),a=.15,k=clamp((Math.min(e?e[1]:9,v.yt-.25)-c[1])/.835,.74,1.02);
  const H=[c[0],c[1]+.080*k+.005,c[2]-.09],up=(x,u,f)=>V(H[0]+x*k,H[1]+(u*cos(a)+f*sin(a))*k,H[2]+(f*cos(a)-u*sin(a))*k),mesh=(l,s,to=g)=>{const K=new Kit(-1,1.2),q=tri3(flat(l));K.add(M,q);tone(q,s);K.nooks(.05);const m=new T.Mesh(q,M);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;to.add(m);return m};
  if(!arms){const L=[];stack(TRUNK,up,L,[0,-.082,-.02],[0,.71,0]);
    // knees up, feet on the floor
    const fl=v.foot??c[1]-.36;for(const s of[1,-1]){const hip=up(s*.088,-.004,.0),an=V(c[0]+s*.105*k,Math.max(fl,c[1]-.46)+.085*k,c[2]+.50*k),[kn,ft]=reach(hip,an,.415*k,.405*k,V(s*.16,1,.5)),side=V(1,0,0),r=limb(hip,kn,ft,side,[[-.10,.062,.070],[.16,.084,.088],[.62,.066,.072],[1,.051,.060],[1.34,.052,.059,-.010],[1.97,.031,.037]].map(([t,x,y,o])=>[t,x*k,y*k,(o||0)*k]));
      // the ankle, the heel and instep, the ball of the foot, the toes
      const y=V(0,1,0),z=V(0,0,1),F=(u,f)=>V(ft.x+s*f*.12*k,ft.y+u*k,ft.z+f*k),hl=F(-.078,-.056),ins=F(-.012,.066),q=ins.clone().sub(hl),n=q.length()/2;q.normalize();r.push({c:hl.clone().lerp(ins,.5),u:side,v:q,a:.036*k,b:n,k:12},{c:F(-.058,.125),u:side,v:y,a:.046*k,b:.026*k,k:13},{c:F(-.070,.185),u:side,v:y,a:.036*k,b:.014*k,k:14,tip:F(-.074,.212)});for(const w of r)if(w.v.dot(z)<-.5)w.v.negate();skin(r,L)}
    mesh(L,1);
    // the head's on its own, so it can look where it's going
    const h=v.head_=new T.Group(),Q=[];stack(HEAD,(x,y,z)=>V(x,y,z),Q,[0,-.092,0],[0,.127,-.004]);mesh(Q,2,h);h.position.copy(up(0,.772,.022));h.scale.setScalar(k*1.08);g.add(h)}
  /* the arms. Each frame they reach for wherever the wheel has gone */
  const w=v.sw,tilt=w?w.rotation.x:0,Rw=v.rw||.175,arm=st=>{const L=[];for(const s of[1,-1]){let P,ax,out,near,on;
      // what's in the hand: where, which way it runs, which way is out, and which way is back at the driver
      if(v.grips){const[t,b]=v.grips[s>0?0:1];ax=V(...t).sub(V(...b)).normalize();P=V(...t).addScaledVector(ax,-.045);out=square(V(s,0,0),ax);near=ax.clone().cross(out).multiplyScalar(-s);on=d=>[P.clone().addScaledVector(ax,d),out]}
      else{const f=s*hands+1.05*Math.tanh(st*5.5/1.05),t=tilt;P=V(w.position.x+Rw*sin(f),w.position.y+Rw*cos(f)*cos(t),w.position.z+Rw*cos(f)*sin(t));ax=V(cos(f),-sin(f)*cos(t),-sin(f)*sin(t)).multiplyScalar(-s);out=V(sin(f),cos(f)*cos(t),cos(f)*sin(t));near=V(0,sin(t),-cos(t));on=d=>{const o=out.clone().multiplyScalar(cos(d/Rw)).addScaledVector(ax,sin(d/Rw));return[P.clone().addScaledVector(out,-Rw).addScaledVector(o,Rw),o]}}
      const S0=up(s*.196,.500,-.004),far=P.distanceTo(S0),S=S0.clone().lerp(P,clamp((far-.615*k)/far,0,.09)),pole=V(s*.60,-1,-.10),r1=.292*k,r2=.262*k;
      // the wrist sits a hand's length short of the grip, on the side the arm comes from
      let B=P.clone().addScaledVector(near,.075*k);for(let i=0;i<3;i++){const[E]=reach(S,B,r1,r2,pole),d=square(E.clone().sub(P),ax);const want=near.clone().multiplyScalar(.80).addScaledVector(d,.75).addScaledVector(out,.10);B=P.clone().addScaledVector(square(want,ax),.082*k).addScaledVector(out,.012*k)}
      const[E,W]=reach(S,B,r1,r2,pole),hinge=E.clone().sub(S).cross(W.clone().sub(E)).normalize();
      const r=limb(S,E,W,hinge,[[-.13,.030,.036],[.12,.063,.066],[.60,.049,.057],[1,.041,.047],[1.34,.044,.044],[1.97,.029,.023]].map(([t,x,y])=>[t,x*k,y*k]),ax);
      // the hand goes on from there and closes round it: palm, knuckles, fingers, fingertips
      const wr=W.clone().sub(P),f0=atan2(wr.dot(out),wr.dot(near)),R=q=>near.clone().multiplyScalar(cos(q)).addScaledVector(out,sin(q));let last=r[r.length-1];
      for(const[da,rad,wd,th,sl]of[[.72,.038,.038,.015,-.002],[1.50,.036,.043,.014,.0],[2.45,.032,.040,.011,.002],[3.45,.028,.034,.009,.004]]){const q=f0+da,o=R(q),t=R(q+PI/2),m=P.clone().addScaledVector(o,rad*(da<1?k:mix(1,k,.5))).addScaledVector(ax,sl);r.push({c:m,u:last.u.dot(ax)<0?ax.clone().negate():ax.clone(),v:o,a:wd*k,b:th*k,k:20+da});last=r[r.length-1]}
      // keep each ring's corners lined up with the one before, or the skin wrings itself
      for(let i=1;i<r.length;i++){if(r[i].u.dot(r[i-1].u)<0)r[i].u.negate();const n=r[i].u.clone().cross(r[i].v),m=r[i-1].u.clone().cross(r[i-1].v),d=r[i].c.clone().sub(r[i-1].c);if(n.dot(d)*m.dot(d)<0)r[i].v.negate()}skin(r,L);
      // and a thumb that lies along it, up toward the top. on(d): d further along whatever's being held, and which way is out there
      const lay=(d,q,r)=>{const[p,o]=on(d*k);return p.addScaledVector(near,cos(q)*r).addScaledVector(o,sin(q)*r)},A=lay(.018,f0+.55,.038*k),C=lay(.044,f0+.15,.030),D=lay(.064,f0-.30,.024),th=[[A,.016],[C,.0135],[D,.009]],dd=D.clone().sub(A).normalize(),u=square(near,dd),vv=dd.clone().cross(u);skin(th.map(([c,a],i)=>({c,u,v:vv,a:a*k,b:a*k*.9,k:30+i})),L,5)}return L};
  if(w||v.grips){const m=mesh(arm(0),3),p=m.geometry.attributes.position;p.setUsage(T.DynamicDrawUsage);let was=0;g.turn=st=>{if(v.grips||Math.abs(st-was)<1e-4)return;was=st;p.array.set(flat(arm(st)));p.needsUpdate=true}}else g.turn=()=>{};
  v.body.add(g);return g}})();
