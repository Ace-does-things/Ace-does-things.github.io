/* Rigs on two long tracks, drawn: the belts, the wheels they run on, the sprockets that turn them, and what holds it all up.
   It asks the physics where every wheel is (Sim.lane, at the end of physics.js), so nothing here can drift away from how the rig works. The bodies that go on top are in longcats.js.
   Builds on RigView, same rules: x across (left is plus), y up from the middle of the weight, z forward. */
"use strict";
/* ---------- the loop a belt makes ----------
   Around the sprocket, along to every wheel in turn, and back to where it started. It gets worked out again every frame, because the wheels under it move. The way around is the way the belt goes when you're
   rolling forward: back along the ground, up, and forward along the top. Everything's measured from the sprocket, so a tooth always lands between the same two bars.
   W: the wheels, front to back, as {z, y, r}. cog: which one's the sprocket, 0 or the last. e: how far it is from a wheel out to the middle of the belt. tops: wheels that hold up the top of it, back to front */
class BeltLoop{
  constructor(W,cog,e,tops=[]){const n=W.length,l=W.map((w,j)=>({...w,j,end:!j||j===n-1})),up=tops.map(w=>({...w,j:-1})),R=cog?[l[n-1],...up,...l.slice(0,n-1)]:[...l,...up],N=R.length,f=()=>new Float64Array(N);
    this.R=R;this.n=N;this.r=Float64Array.from(R,w=>w.r+e);this.y=f();this.a=f();this.l=f();this.arc=f();this.ref=cog?PI/2:PI*1.5;this.seg=new Float64Array((N+1)*2*8);this.i=0;this.o={z:0,y:0,nz:0,ny:0};
    // the runs along the top are the ones that hang a little
    this.hang=R.map((w,k)=>{const q=R[(k+1)%N];return(w.j<0||w.j===n-1)&&(q.j<0||q.j===0)})}
  put(len,kind,p,q,u,v,s){if(len<1e-5)return;const o=this.m*8,g=this.seg;g[o]=this.L;g[o+1]=len;g[o+2]=kind;g[o+3]=p;g[o+4]=q;g[o+5]=u;g[o+6]=v;g[o+7]=s;this.L+=len;this.m++}
  // how much of a run goes missing at a wheel that's been pushed up past the ones beside it. The two runs meet a little early there
  cut(k){k%=this.n;const c=this.arc[k];return c<0?this.r[k]*Math.tan(Math.min(1,-c/2)):0}
  run(k,sag){const c=this.cut(k),a=this.a[k],s=Math.sin(a),q=Math.cos(a),r=this.r[k];this.put(this.l[k]-c-this.cut(k+1),0,this.R[k].z-r*s-q*c,this.y[k]-r*q+s*c,q,s,this.hang[k]?sag*this.l[k]:0)}
  /* up: how far each wheel's moved. sag: how much the top hangs, for each metre of it. An angle of 0 is straight down, and it goes up from there the way the belt does: back, up, forward */
  lay(up,sag=0){const{R,n,r,y,a,l,arc}=this;for(let k=0;k<n;k++)y[k]=R[k].y+(R[k].j>=0?up[R[k].j]:0);
    for(let k=0;k<n;k++){const i=(k+1)%n,dz=R[i].z-R[k].z,dy=y[i]-y[k],d=Math.sqrt(dz*dz+dy*dy),q=r[k]-r[i];a[k]=Math.atan2(dy,-dz)+Math.asin(clamp(q/d,-1,1));l[k]=Math.sqrt(Math.max(0,d*d-q*q))}
    for(let k=0;k<n;k++){let c=a[k]-a[(k+n-1)%n];c-=TAU*Math.round(c/TAU);if(R[k].end&&c<0)c+=TAU;arc[k]=c}
    this.m=0;this.L=0;this.i=0;const out=((a[0]-this.ref)%TAU+TAU)%TAU;this.put(out*r[0],1,R[0].z,y[0],r[0],this.ref,0);this.run(0,sag);for(let k=1;k<n;k++){if(arc[k]>0)this.put(arc[k]*r[k],1,R[k].z,y[k],r[k],a[k-1],0);this.run(k,sag)}this.put((arc[0]-out)*r[0],1,R[0].z,y[0],r[0],a[n-1],0);return this}
  // the spot q metres along from the sprocket: where it is, and which way is out. Ask for them in order, it's quicker
  spot(q){const{seg,o}=this;let i=this.i;if(q<seg[i*8])i=0;while(i<this.m-1&&q>=seg[i*8+8])i++;this.i=i;const k=i*8,d=q-seg[k];if(seg[k+2]){const a=seg[k+6]+d/seg[k+5];o.nz=-Math.sin(a);o.ny=-Math.cos(a);o.z=seg[k+3]+seg[k+5]*o.nz;o.y=seg[k+4]+seg[k+5]*o.ny}
    else{const c=seg[k+5],s=seg[k+6],h=seg[k+7];o.z=seg[k+3]-c*d;o.y=seg[k+4]+s*d;o.nz=-s;o.ny=-c;if(h){const u=d/seg[k+1],t=-4*h*(1-2*u)/seg[k+1];o.y-=4*h*u*(1-u);o.nz+=t*c;o.ny-=t*s}}return o}
}
{
/* one of a crowd: number i, riding on body b at [x, y, z] of its own space, turned around its axle. c, s: how far, as a cosine and a sine. f: -1 to face the other way */
const stand_=(o,i,b,x,y,z,c,s,f=1)=>{const m=o.instanceMatrix.array,k=i*16,R=b.R,p=b.x,ux=R[1],uy=R[4],uz=R[7],fx=R[2],fy=R[5],fz=R[8];m[k]=R[0]*f;m[k+1]=R[3]*f;m[k+2]=R[6]*f;m[k+3]=0;m[k+4]=ux*c+fx*s;m[k+5]=uy*c+fy*s;m[k+6]=uz*c+fz*s;m[k+7]=0;m[k+8]=(fx*c-ux*s)*f;m[k+9]=(fy*c-uy*s)*f;m[k+10]=(fz*c-uz*s)*f;m[k+11]=0;
  m[k+12]=p[0]+R[0]*x+ux*y+fx*z;m[k+13]=p[1]+R[3]*x+uy*y+fy*z;m[k+14]=p[2]+R[6]*x+uz*y+fz*z;m[k+15]=1};
// lying on its side, so what was up points out to the left
const side_=g=>{g.rotateZ(-PI/2);return g},quads=(l)=>{const p=[];for(const[a,b,c,d]of l)p.push(...a,...b,...c,...a,...c,...d);return tri3(p)};
// a strip with nothing on its ends, for things that carry on into the next one
const strip_=(w,h,d)=>{const X=w/2,Y=h/2,Z=d/2;return quads([[[-X,Y,-Z],[-X,Y,Z],[X,Y,Z],[X,Y,-Z]],[[-X,-Y,-Z],[X,-Y,-Z],[X,-Y,Z],[-X,-Y,Z]],[[X,-Y,-Z],[X,Y,-Z],[X,Y,Z],[X,-Y,Z]],[[-X,-Y,-Z],[-X,-Y,Z],[-X,Y,Z],[-X,Y,-Z]]])};
// a bar that's narrower at the top. a, b: how much of its length and its width are left up there. It sits on something, so it has no bottom
const ridge_=(w,h,d,a,b)=>{const X=w/2,Z=d/2,v=(x,y,z)=>[x*X*(y?a:1),y*h,z*Z*(y?b:1)];return quads([[v(-1,1,-1),v(-1,1,1),v(1,1,1),v(1,1,-1)],[v(1,0,-1),v(1,1,-1),v(1,1,1),v(1,0,1)],[v(-1,0,1),v(-1,1,1),v(-1,1,-1),v(-1,0,-1)],[v(-1,0,1),v(1,0,1),v(1,1,1),v(-1,1,1)],[v(1,0,-1),v(-1,0,-1),v(-1,1,-1),v(1,1,-1)]])};
// a flat spot with n sides, and a bolt head with a point on it. Both face away along x, and s says which way
const spot_=(r,n,s=1)=>{const l=[],v=i=>[0,Math.cos(i/n*TAU)*r,Math.sin(i/n*TAU)*r*s];for(let i=1;i<n-1;i++)l.push(...v(0),...v(i),...v(i+1));return tri3(l)},stud_=(r,h,s=1,n=4)=>{const l=[],v=i=>[0,Math.cos(i/n*TAU)*r,Math.sin(i/n*TAU)*r*s];for(let i=0;i<n;i++)l.push(s*h,0,0,...v(i),...v(i+1));return tri3(l)};
/* a plate with teeth, standing on edge. r0, r1: the hole and the bottom of the teeth. tip: how far out they go. a, b: how wide a tooth is at the bottom and the top, as a share of the room it has */
const cogs_=(r0,r1,tip,n,t,a=.46,b=.22)=>{const l=[],X=t/2,at=(q,r,x)=>[x,-Math.cos(q)*r,-Math.sin(q)*r],w=TAU/n;for(let i=0;i<n;i++){const c=(i+.5)*w,q=[c-w/2,c-w*a/2,c+w*a/2,c+w/2],u=[c-w*b/2,c+w*b/2];
    for(const s of[1,-1]){const x=s*X,f=(...p)=>l.push(s>0?p:p.reverse());f(at(q[0],r0,x),at(q[3],r0,x),at(q[2],r1,x),at(q[1],r1,x));f(at(q[0],r0,x),at(q[1],r1,x),at(q[0],r1,x),at(q[0],r1,x));f(at(q[3],r0,x),at(q[3],r1,x),at(q[2],r1,x),at(q[2],r1,x));f(at(q[1],r1,x),at(q[2],r1,x),at(u[1],tip,x),at(u[0],tip,x))}
    for(const[p,r,e,g]of[[q[0],r1,q[1],r1],[q[1],r1,u[0],tip],[u[0],tip,u[1],tip],[u[1],tip,q[2],r1],[q[2],r1,q[3],r1]])l.push([at(p,r,-X),at(e,g,-X),at(e,g,X),at(p,r,X)])}return quads(l)};

// the front half, while its back half's being made. Where an arm's pivot is in the girder: how high, and how far ahead of its wheel
let lead_=null;const ARM=[-.030,.165];

Object.assign(RigView.prototype,{
  // what's on these that isn't on anything else
  shoes(){const m=this.m,d={low:-.6,high:.5};m.belt??=weather(std('#3b3937',.95,{envMapIntensity:.25}),{...d,hold:.7});m.bar??=weather(std('#7d7a75',.52,{metalness:.35}),{...d,hold:.75});m.tyre??=weather(std('#45423f',.93,{envMapIntensity:.3}),{...d,hold:.9});m.rag??=weather(std('#26272a',.96),{...d,hold:.8});return m},
  /* a lot of the same thing, in one draw. make puts one of them in a kit. Each one's put down where it is in the world, so its ball says where the rig is: that's what the shadow picture gets framed by.
     plain: there are hundreds of these, so what throws their shadow is a rougher cut than usual, with corners this close together made into one */
  crowd(n,lo,hi,make,shade=.03,plain=.06){const K=new Kit(lo,hi),g=new T.Group();make(K);if(shade)K.nooks(shade);K.fuse(g,this.fused);const k=g.userData.fused.geometry,o=new T.InstancedMesh(k,this.fused,n);k.computeBoundingSphere();o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.userData.cast=thin(k,plain);o.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(o);return o},

  /* ---------- the pieces ---------- */
  /* one bar of a snowcat's belt. Strips of rubber with gaps between them for the sprocket, a steel grouser bolted across the outside, and two horns on the inside that keep the tires from walking off.
     p: how far to the next one. e: the middle of the belt is this far out from the wheels */
  grouser(K,L,p,e){const m=this.shoes(),W=L.wid,l=p*1.03,y0=-e,y1=y0+.012,top=L.t-e,a=.145,b=W/2-.012,n=b-a>.27?2:1,w=(b-a-(n-1)*.045)/n,on=(x,q)=>{K.add(m.belt,strip_(q,y1-y0,l),x,(y0+y1)/2,0);K.add(m.steel,put(stud_(.017,.008),0,0,0,0,0,PI/2),x,y1,.020)};
    on(0,.15);for(const s of[1,-1])for(let i=0;i<n;i++)on(s*(a+w/2+i*(w+.045)),w);K.add(m.bar,ridge_(W*.985,.006,.046,.996,.9),0,y1,-.004);K.add(m.bar,ridge_(W*.975,top-y1-.006,.014,.975,.5),0,y1+.006,-.008);
    for(const s of[1,-1])K.add(m.bar,put(ridge_(.010,.050,.054,1,.5),0,0,0,PI),s*.090,y0+.001,0)},
  /* a small tire on a steel wheel. R, w: how big around and how wide. r: the rim. The dish faces the way it's going to be looked at from */
  dolly(K,R,w,r,n=16){const m=this.shoes(),h=w/2,L=(M,p)=>K.add(M,side_(wheelOf(p,n)));L(m.tyre,[[r-.004,-h*.84],[R-.020,-h*1.0],[R,-h*.58],[R,h*.58],[R-.020,h*1.0],[r-.004,h*.84]]);
    L(m.accent,[[r+.004,h*.76],[r*.94,h*.88],[r*.84,h*.34],[r*.50,h*.04],[r*.42,h*.22],[.02,h*.22]]);L(m.accent,[[.02,-h*.14],[r*.80,-h*.10],[r+.002,-h*.82]]);
    K.add(m.steel,put(cyl(r*.25,h*.62,6,r*.20),0,0,0,0,0,-PI/2),h*.42,0,0);for(let i=0;i<5;i++){const a=i/5*TAU,q=a+TAU/10,c=h*lerp(.04,.34,.30);K.add(m.steel,stud_(.011,.012),h*.10+.004,Math.sin(a)*r*.58,Math.cos(a)*r*.58);K.add(m.black,put(spot_(r*.10,6),0,0,0,0,0,.16),c+.0045,Math.sin(q)*r*.67,Math.cos(q)*r*.67)}},
  // two toothed plates on a drum, and the hub that turns them
  sprocket(K,L,x=.112){const m=this.shoes(),R=L.drive,e=R-L.wheels[L.cog?L.wheels.length-1:0].r;for(const s of[1,-1])K.add(m.bar,cogs_(R*.40,R-e-.004,R+.005,12,.015),s*x,0,0);for(let i=0;i<6;i++){const a=i/6*TAU;K.add(m.steel,stud_(.013,.014),x+.0085,Math.sin(a)*R*.54,Math.cos(a)*R*.54)}
    K.add(m.iron,side_(wheelOf([[.03,-x-.05],[R*.42,-x-.03],[R*.62,-x-.008],[R*.60,-x+.012],[R*.36,-x+.03],[R*.36,x-.03],[R*.62,x-.010],[R*.62,x+.008],[R*.42,x+.012],[R*.32,x+.070],[.02,x+.080]],12)));K.add(m.steel,put(cyl(R*.10,.02,6),0,0,0,0,0,PI/2),x+.088,0,0)},

  /* ---------- putting it together ----------
     The rest of the game counts wheels, so each belt is two of them, one for each end. They don't have anything in them to draw. All of that's in the crowds */
  tracks(){const{P}=this,L=P.lanes,G=L.beam,W=L.wheels,n=W.length,o=G?[G.y,G.z]:[0,0],c=L.cog?n-1:0,e=L.drive-W[c].r,near=W.map(w=>({...w,y:w.y-o[0],z:w.z-o[1]})),row=near.map((w,j)=>j).filter(j=>W[j].road),pitch=TAU*L.drive/12;
    const tops=G?this.top_(near,e):[],loops=[0,1].map(()=>new BeltLoop(near,L.cog,e,tops)),N=Math.round(loops[0].lay(new Float64Array(n)).L/pitch),far=near[L.cog?0:n-1],T_=this.trk={loops,N,e,row,tops,idle:far,cog:near[c],k:lead_?2:0},two=P.rear?4:2,many=(k,q,...a)=>T_[k]=lead_?lead_.trk[k]:this.crowd(q*two,...a);
    many('pads',N,-.05,.04,K=>this[G?'cleat':'grouser'](K,L,pitch,e),0,.04);many('road',row.length,-W[1].r,W[1].r*1.6,K=>this[G?'pair':'bogie'](K,L,W[1].r));many('end',1,-far.r,far.r*1.6,K=>this[G?'pair':'idler'](K,L,far.r,1));many('teeth',1,-L.drive,L.drive*1.4,K=>this.sprocket(K,L,G?.185:.112));
    if(G){for(let i=0;i<2;i++){const g=new T.Group();this.root.add(g);this.cars.push(g)}many('roll',tops.length,-.1,.16,K=>this.pair(K,L,tops[0].r,2));many('arms',row.length,-.2,.2,K=>this.swing(K));many('bars',1,-.25,.35,K=>this.girder(K,near),.05)}
    P.axles.forEach((a,i)=>{for(const side of[1,-1]){const hub=new T.Group(),spin=new T.Group(),tire=new T.Mesh(),at=()=>({value:V3()});tire.visible=false;spin.add(tire);hub.add(spin);this.root.add(hub);this.wheels.push({hub,spin,side,tire,mat:{transparent:false,opacity:1,userData:{u:{h:at(),n:at(),a:at(),d:{value:1e3}}}},belt:a.wheel.belt,lane:side>0?0:1,end:i})}});
    // the back half's a rig of its own, with nobody in it. It rides along in here, and all four tracks get drawn together
    if(P.rear&&!this.cart){lead_=this;try{this.hind=new RigView(P.rear.o,P.rear,{cart:true});this.root.add(this.hind.root)}finally{lead_=null}}},
  // a road wheel on a snowcat, with the spindle it turns on and the eye of its spring
  bogie(K,L,R){const m=this.m;this.dolly(K,R,.135,.152);K.add(m.steel,put(cyl(.021,.215,6),0,0,0,0,0,PI/2),-.1625,0,0);K.add(m.frame,put(cyl(.036,.084,8),0,0,0,0,0,PI/2),-.213,0,0)},
  idler(K,L,R){const m=this.m;this.dolly(K,R,.115,.108,16);K.add(m.steel,put(cyl(.022,.24,8),0,0,0,0,0,PI/2),-.17,0,0)},

  /* ---------- the carrier's pieces ----------
     Its belts are all rubber, with steel rods molded in across them. Each one goes around a girder. The drive comes in at the front end of that, the back end slides to pull the belt tight, and four pairs of
     wheels hang under it on arms that twist rubber. There's a horn on either side of the middle, and they run in between the two wheels of a pair, so the belt can't walk off
     This is one bar of it: the flat part, the lug across the outside, the horns, and the holes the sprocket's teeth come up through */
  cleat(K,L,p,e){const m=this.shoes(),W=L.wid,y0=-e,y1=y0+.012,top=L.t-e,hole=(x,z,d)=>{const X=.019,a=y0-.0008,b=y1+.0008;return quads([[[x-X,b,z-d],[x-X,b,z+d],[x+X,b,z+d],[x+X,b,z-d]],[[x-X,a,z-d],[x+X,a,z-d],[x+X,a,z+d],[x-X,a,z+d]]])};
    K.add(m.belt,strip_(W,y1-y0,p*1.03),0,(y0+y1)/2,0);K.add(m.tyre,ridge_(W*.985,top-y1,.044,.985,.52),0,y1,0);
    for(const s of[1,-1]){K.add(m.tyre,put(ridge_(.016,.048,.058,.62,.45),0,0,0,PI),s*.052,y0,0);K.add(m.black,hole(s*.185,p*.5-.011,.012));K.add(m.black,hole(s*.185,-p*.5+.011,.012))}},
  /* two wheels, side by side. Aluminum, with rubber around the outside. kind: 1 for the pair in back that pulls the belt tight, 2 for the little ones that hold the top of it up.
     The one on the plus side always faces out, so that's the one with the bolts and the hub cap. All you ever see of the other one is a bit of it from underneath */
  pair(K,L,R,kind){const m=this.shoes(),top=kind===2,x=top?.098:.115,h=top?.022:.040,T_=top?.012:.026;
    for(const s of[1,-1]){const out=s>0,n=top?10:out?17:13,F=(M,p)=>K.add(M,side_(wheelOf(p.map(([r,y])=>[r,y*s]),n)),s*x,0,0);F(m.tyre,out?[[R-T_,-h],[R,-h*.72],[R,h*.72],[R-T_,h]]:[[R-T_,-h],[R,-h*.72],[R,h*.80],[R-T_,h]].slice(out?0:1));if(top){F(m.iron,[[R-T_,h*.8],[R*.5,h*.3],[.012,h*.3]]);continue}
      F(m.accent,out?[[R-T_+.002,h*.98],[R*.76,h*.62],[R*.68,-h*.10],[R*.36,-h*.02],[R*.30,h*.62],[R*.095,h*.82]]:[[R-T_+.002,h*.98],[R*.68,-h*.10],[R*.32,-h*.02],[R*.24,h*.70],[.012,h*.70]]);F(m.accent,[[R-T_+.002,-h*.72],[R*.68,-h*.12]]);
      // holes, to let the snow out
      for(let i=0;i<6;i++){const a=(i+.5)/6*TAU;K.add(m.black,spot_(R*.115,out?8:6,s),s*(x-h*.06+.0022),Math.sin(a)*R*.52,Math.cos(a)*R*.52);if(!kind&&out)K.add(m.steel,stud_(.010,.010,s,6),s*(x+h*.10),Math.sin(a+TAU/12)*R*.40,Math.cos(a+TAU/12)*R*.40)}
      if(out)K.add(m.steel,put(cyl(R*.10,.016,8,R*.075),0,0,0,0,0,-s*PI/2),s*(x+h*.82+.007),0,0)}
    if(kind)K.add(m.steel,put(cyl(top?.012:.020,x*2,8),0,0,0,0,0,PI/2),0,0,0)},
  // the two arms that carry a pair, one down each side of the girder. This end stays put, and the wheel's out behind it
  swing(K){const{m}=this,l=Math.hypot(ARM[1],.122);for(const s of[1,-1]){const x=s*.0585;K.add(m.iron,panel([[.030,-.020],[.030,.020],[0,.034],[-l*.75,.024],[-l-.024,.018],[-l-.024,-.018],[-l*.75,-.024],[0,-.034]],.018,0),x,0,0);K.add(m.iron,put(cyl(.040,.030,10),0,0,0,0,0,PI/2),s*.0585,0,0);K.add(m.steel,put(cyl(.016,.008,6),0,0,0,0,0,PI/2),s*.0765,0,0);K.add(m.iron,put(cyl(.030,.034,9),0,0,0,0,0,PI/2),s*.066,0,-l)}},
  /* the girder. It's a box that swoops up in front to where the drive comes in. This is the left one, so the side it hangs from is minus x */
  girder(K,near){const m=this.shoes(),F=m.frame,C=near[0],I=near[near.length-1],G=this.P.lanes.beam,z=C.z,y=C.y,turn=(M,r,w,x=0,n=14,r2=r)=>K.add(M,put(cyl(r,w,n,r2),0,0,0,0,0,-PI/2),x,y,z);
    K.add(F,panel([[z-.075,y-.092],[z-.150,y-.225],[-.930,-.118],[-.968,-.100],[-.968,.006],[-.930,.030],[-.350,.098],[.080,.108],[.480,.180],[z-.110,y+.082]],.088,.006));
    // seams where the two halves of it are welded, and a rib pressed into each side
    for(const s of[1,-1]){K.add(F,bar([s*.046,.040,-.86],[s*.046,.044,.42],.010,.030));K.add(F,bar([s*.046,.044,.42],[s*.046,.150,.86],.010,.030))}
    // the last set of gears, right in the middle of the sprockets
    turn(m.iron,.104,.112);turn(m.iron,.088,.150);turn(m.iron,.056,.300,0,12);for(const s of[1,-1])for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;K.add(m.steel,stud_(.0095,.010,s,6),s*.056,y+Math.sin(a)*.096,z+Math.cos(a)*.096)}K.add(m.brass,cyl(.009,.012,6),0,y+.108,z-.012);
    // the end that slides, and the screw that pushes it
    K.add(m.iron,chunk(.062,.060,.200,.008),0,I.y+.004,I.z+.075);K.add(m.iron,put(cyl(.036,.110,10),0,0,0,0,0,PI/2),0,I.y,I.z);for(const s of[1,-1]){K.add(m.steel,put(cyl(.0095,.180,7),0,0,0,PI/2),s*.057,I.y+.010,I.z+.170);K.add(m.steel,put(cyl(.018,.014,6),0,0,0,PI/2),s*.057,I.y+.010,I.z+.205);K.add(F,chunk(.026,.044,.016,.003),s*.055,I.y+.010,I.z+.252)}
    // what holds the little pair up top
    for(const w of this.top_(near,0)){K.add(F,panel([[w.z-.050,.085],[w.z+.050,.085],[w.z+.020,w.y+.016],[w.z-.020,w.y+.016]],.040,.003));K.add(m.steel,put(cyl(.018,.150,8),0,0,0,0,0,PI/2),0,w.y,w.z)}
    // where the two leaf springs land, and where the rod that keeps it from sliding back hooks on
    for(const q of G.at){K.add(F,chunk(.116,.009,.110,.002),-.100,.0945,q);for(const e of[.046,-.046])K.add(F,panel([[-.005,.0],[.005,.0],[.005,.092],[-.005,.092]],.026,0),-.055,0,q+e);K.add(m.steel,chunk(.060,.009,.100,.002),-.125,.1245,q);for(const e of[.043,-.043])for(const u of[-.105,-.145])K.add(m.steel,cyl(.0065,.052,6),u,.112,q+e)}
    {const B=G.links[G.links.length-1].B;K.add(F,chunk(.150,.040,.050,.006),-.120,B[1],B[2]);K.add(m.iron,put(cyl(.026,.036,9),0,0,0,0,0,PI/2),B[0],B[1],B[2])}},
  top_(near,e){return[{z:.05,y:.182,r:.070}]},

  /* ---------- the two-track's frame ----------
     Two box rails down the middle, with the motor and the gears in between. Out past them, inside the loop each belt makes, a square tube carries the springs. Tubes run across from one to the other, over the
     bottom of the belt and under the top of it, because that's the only way in */
  ladder_(){const{K,m,P,rx}=this,L=P.lanes,W=L.wheels,n=W.length,F=m.frame,y=this.rb,[z0,z1]=this.rz,I=W[0],C=W[n-1],yb=P.belly,yt=yb+.038,X=.50,row=W.filter(w=>w.road);K.deep=true;
    for(const s of[1,-1]){K.add(F,chunk(.055,.125,z1-z0,.006),s*rx,y,(z0+z1)/2);
      // the tube the wheels hang from, capped on both ends
      K.add(F,chunk(.076,.076,I.z-.10-C.z+.16,.006),s*X,yt,(I.z-.10+C.z-.16)/2);
      for(const w of row){const z=w.z+.42;K.add(F,chunk(.205,.022,.17,.004),s*.585,yb-.011,z);K.add(F,panel([[z-.06,yb],[z+.06,yb],[z+.035,yt+.02],[z-.035,yt+.02]],.010),s*.545,0,0);for(const e of[.045,-.045]){K.add(m.steel,pipe([[s*.60-.041,yb+.012,z+e],[s*.60-.041,yb-.082,z+e],[s*.60+.041,yb-.082,z+e],[s*.60+.041,yb+.012,z+e]],.0065,4));for(const q of[-.041,.041])K.add(m.steel,cyl(.011,.012,6),s*.60+q,yb+.006,z+e)}K.add(F,chunk(.10,.010,.12,.002),s*.60,yb-.080,z)}
      // the front wheel slides on the end of it. Turn the big screw and the belt gets tight
      K.add(F,chunk(.040,.112,.30,.004),s*(X+.052),I.y,I.z-.05);K.add(m.iron,chunk(.056,.080,.085,.008),s*(X+.075),I.y,I.z);K.add(F,chunk(.056,.080,.018,.003),s*(X+.075),I.y,I.z-.185);K.add(m.steel,put(cyl(.0115,.21,8),0,0,0,PI/2),s*(X+.082),I.y,I.z-.135);for(const q of[-.165,-.205])K.add(m.steel,put(cyl(.021,.016,6),0,0,0,PI/2),s*(X+.082),I.y,I.z+q)}
    for(const w of row)this.beam_(X,yt,w.z+.42,.062);for(const z of[z1-.08,.40,-1.06,z0+.09])K.add(F,chunk(rx*2,.10,.05,.006),0,y,z);
    // legs from the rails down to the tubes that go across, so it's all one piece
    for(const w of row)for(const s of[1,-1])K.add(F,chunk(.046,y-yt-.05,.07,.004),s*rx,(y+yt)/2-.015,w.z+.42);
    // the pan it slides on, with its nose turned up
    const zp=[[C.z+.36,0],[I.z+.20,0],[z1-.02,.15]];for(const[i,t]of[0,.008].entries())K.add(m.plate,sheet(zp.map(([z,u])=>[-1,-.86,.86,1].map(q=>[q*(rx+.02),yb+t+u+(Math.abs(q)>.9?.05:0),z]))));
    for(const s of[1,-1])K.add(F,panel([[C.z+.36,yb+.05],[C.z+.36,y-.05],[z1-.02,y-.05],[z1-.02,yb+.20],[I.z+.20,yb+.05]],.006),s*(rx+.020),0,0);
    this.guts_(y,C);
    // and one that dips under the driveshaft. If a joint lets go, that's what keeps it off the ground
    {const t=this.drop_,q=this.pinion_,z=-.36,h=t?lerp(t[1],q[1],(z-t[2])/(q[2]-t[2]))-.092:y;K.add(F,pipe([[-rx,y,z],[-.150,y,z],[-.100,h,z],[.100,h,z],[.150,y,z],[rx,y,z]],.024,6));for(const s of[1,-1])K.add(F,chunk(.012,.11,.09,.003),s*(rx-.034),y,z)}
    K.deep=false},
  /* ---------- the carrier's frame ----------
     There isn't much to it. One closed steel beam runs down the middle and everything's bolted to that: the case for the front gears right on the end of it, the shaft inside where nothing can get at it, two
     packs of leaves straight across through the bottom, and four rubber mounts that the body sits on. Both halves get the same one. y and z in here are measured from the middle of a girder */
  keel_(){const{K,m,P}=this,L=P.lanes,G=L.beam,F=m.frame,C=L.wheels[0],S=[1,-1],Y=G.y,Z=G.z,y0=P.belly,y1=y0+.163,ym=(y0+y1)/2,z1=C.z-.100,z0=this.zT+(this.cart?.16:.10),x=.095,front=!this.cart;K.deep=true;
    K.add(F,chunk(x*2,.163,z1-z0,.010),0,ym,(z1+z0)/2);for(const s of S)K.add(F,chunk(.012,.030,z1-z0-.06,.003),s*(x+.004),y1-.030,(z1+z0)/2);
    // gears in front, the two stubs that come out the sides, and a skid under it
    const g=(M,r,w,u=0,n=14,r2=r)=>K.add(M,put(cyl(r,w,n,r2),0,0,0,0,0,-PI/2),u,C.y,C.z);g(m.iron,.128,.120);for(const s of S){g(m.iron,s>0?.112:.050,.060,s*.088,14,s>0?.050:.112);g(m.iron,.050,.060,s*.140,10);g(m.steel,.040,.024,s*.176,10);for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;K.add(m.steel,stud_(.009,.010,s,6),s*.060,C.y+Math.sin(a)*.119,C.z+Math.cos(a)*.119)}}
    // the shaft comes in from behind on the front half and from ahead on the back one
    K.add(m.iron,put(front?cyl(.088,.090,12,.070):cyl(.070,.090,12,.088),0,0,0,PI/2),0,C.y-.020,C.z+(front?-.140:.140));K.add(m.brass,put(cyl(.011,.016,6),0,0,0,-.5),0,C.y+.060,C.z+.118);K.add(F,chunk(.150,.150,.014,.003),0,ym+.004,z1+.004);
    const zp=[[z1-.10,0],[C.z+.040,0],[C.z+.130,.070],[C.z+.165,.150]];for(const[i,t]of[0,.009].entries())K.add(m.plate,sheet(zp.map(([z,u])=>[-.120,-.098,.098,.120].map(q=>[q,y0-.010+t+u+(Math.abs(q)>.11?.030:0),z]))));for(const s of S)K.add(F,panel([[C.z+.030,y0],[C.z+.060,y0],[C.z+.050,C.y-.075],[C.z+.020,C.y-.075]],.010,0),s*.070,0,0);
    // pockets the springs go through, with a cap bolted on underneath
    for(const q of G.at){const z=Z+q;K.add(F,chunk(.330,.112,.136,.008),0,Y+.040,z);K.add(F,chunk(.300,.014,.150,.003),0,Y-.022,z);for(const s of S)for(const e of[.055,-.055])K.add(m.steel,cyl(.0105,.012,6),s*.128,Y-.034,z+e)}
    // arms for the rods that keep the girders where they belong, front to back
    {const A=G.links[G.links.length-1].A;K.add(F,chunk((A[0]-.02)*2,.060,.060,.006),0,A[1]-.004,A[2]+.004);for(const s of S){for(const e of[.026,-.026])K.add(F,chunk(.010,.074,.080,.003),s*(A[0]+e),A[1],A[2]-.012);K.add(m.steel,put(cyl(.012,.076,6),0,0,0,0,0,PI/2),s*A[0],A[1],A[2]);K.add(F,bar([s*(x-.01),y0+.02,A[2]-.10],[s*.24,A[1]-.004,A[2]],.014,.050))}}
    // mounts
    for(const z of[Z+.50,z0+.16])for(const s of S){K.add(F,bar([s*(x-.01),y1-.050,z],[s*.215,y1-.014,z],.070,.034));K.add(m.black,cyl(.034,.026,10),s*.215,y1+.010,z);K.add(m.steel,cyl(.012,.014,6),s*.215,y1-.036,z)}
    if(front)this.haul_(y1,Z,z0);K.deep=false},
  /* What makes it go, in the front half. The motor's between the front seats, the automatic's behind it, and a set of drop gears hands it down to the shaft in the beam. That's one way to the front gears and
     the other way out the back, through the joint */
  haul_(y1,Z,z0){const{K,m}=this,o=this.o,F=m.frame,y=y1+.092,back=this.mill_(y,Z+.36,this.P.hood-.10,.560,[-.150,.262]),e=(this.block.z0+this.block.z1)/2,a=y+.075;K.deep=true;
    for(const s of[1,-1]){K.add(F,bar([s*.21,y-.02,e],[s*.080,y+.08,e],.05,.05));K.add(m.black,chunk(.05,.04,.06,.01),s*.21,y-.045,e)}
    if(o.transmission.kind!=='none'){K.add(m.steel,put(cyl(.115,.15,12,.165),0,0,0,PI/2),0,a,back-.065);K.add(m.steel,bar([0,a-.01,back-.13],[0,a-.02,back-.42],.21,.20));K.add(m.iron,chunk(.22,.04,.26,.015),0,a-.112,back-.29);for(let i=0;i<3;i++)K.add(m.steel,chunk(.222,.212,.012,.005),0,a-.012,back-.18-.10*i)}
    // the drop case goes down through the floor and sits on the beam
    const zc=back-.52;K.add(m.iron,panel([[zc-.085,y1-.090],[zc+.085,y1-.090],[zc+.105,a+.060],[zc+.060,a+.110],[zc-.060,a+.110],[zc-.105,a+.060]],.250,.018));for(const s of[1,-1]){K.add(m.iron,put(cyl(.078,.020,12),0,0,0,0,0,PI/2),s*.128,a,zc);K.add(m.iron,put(cyl(.070,.020,12),0,0,0,0,0,PI/2),s*.128,y1-.030,zc)}},
  // a tube across, from x on one side to x on the other
  beam_(x,y,z,h){this.K.add(this.m.frame,chunk(x*2,h,h,.005),0,y,z)},
  /* motor, automatic, shaft, and the big differential in back that does the steering. It's bolted down, so nothing back there moves but what's turning */
  // y0: how high its crank is. e: the middle of it, front to back. room: how tall it can stand. front: where the nose of it goes, if there's a radiator right there. tub: how high the sides of the tub it hangs down in are, and how far out. Returns where the back of it is
  mill_(y0,e,room,front,tub){const K0=this.K,k=this.K=new Kit(K0.lo,K0.hi);k.deep=true;const back=this.motor(y0,e),B=this.block={x:0,x0:9,x1:-9,top:-9,z0:9,z1:-9},all=[...k.b].flatMap(([M,l])=>l.map(g=>[M,g]));this.K=K0;
    for(const[,g]of all){g.computeBoundingBox();const b=g.boundingBox;B.x0=Math.min(B.x0,b.min.x);B.x1=Math.max(B.x1,b.max.x);B.top=Math.max(B.top,b.max.y);B.z0=Math.min(B.z0,b.min.z);B.z1=Math.max(B.z1,b.max.z)}
    const f=Math.min(1,(room-y0)/(B.top-y0)),d=front==null?0:front-B.z1;B.x=Math.max(B.x1,-B.x0);B.top=Math.min(B.top,room);B.z0+=d;B.z1+=d;for(const[M,g]of all){put(g,0,y0*(1-f),d,0,0,0,[1,f,1]);K0.b.has(M)||K0.b.set(M,[]);K0.b.get(M).push(g)}
    // pipes that hang down past the top of the tub get tucked in
    if(tub){const[Y,X]=tub,X0=X-.07,low=y=>1-clamp((y-Y)/.07,0,1),each=fn=>{for(const[,g]of all){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<Y+.07)fn(p,i,Math.abs(p.getX(i)))}};let most=X;each((p,i,x)=>{if(p.getY(i)<Y)most=Math.max(most,x)});if(most>X)each((p,i,x)=>{if(x>X0)p.setX(i,Math.sign(p.getX(i))*lerp(x,X0+(x-X0)*(X-X0)/(most-X0),low(p.getY(i))))})}
    return back+d},
  guts_(y,C){const{K,m,P,rx}=this,o=this.o,F=m.frame,y0=P.belly+.135,e=clamp(P.nose-.90,.6,1.4),back=this.mill_(y0,e,P.hood-.165);
    for(const s of[1,-1]){K.add(F,bar([s*(rx-.02),y,e],[s*.075,y0+.09,e],.05,.06));K.add(m.black,chunk(.05,.05,.07,.01),s*.18,lerp(y,y0+.09,.6),e)}
    // the gearbox gets thinner the farther back it goes
    const a=y0+.10,t=back-.72,tail=[0,y0+.06,t];if(o.transmission.kind!=='none'){K.add(m.steel,put(cyl(.125,.17,12,.185),0,0,0,PI/2),0,a,back-.075);K.add(m.steel,bar([0,a-.01,back-.15],[0,a-.02,back-.50],.24,.22));K.add(m.iron,chunk(.25,.05,.30,.02),0,a-.125,back-.34);for(let i=0;i<3;i++)K.add(m.steel,chunk(.256,.236,.014,.006),0,a-.012,back-.20-.12*i);K.add(m.steel,put(cyl(.052,.20,10,.085),0,0,0,PI/2),0,y0+.065,back-.60);K.add(F,chunk(rx*2,.045,.06,.006),0,a-.165,back-.58);K.add(m.black,chunk(.12,.04,.06,.008),0,a-.125,back-.58)}
    this.drop_=tail;
    /* a round case across the middle with a bolted cover, where the bands are. The levers pull on the two arms on top */
    const c=C.y,z=C.z,R=.142,turn=(r,l,M,x,n=14,r2=r)=>K.add(M,put(cyl(r,l,n,r2),0,0,0,0,0,-PI/2),x,c,z);turn(R,.30,m.iron,0);for(const s of[1,-1]){turn(s>0?.155:.062,.06,m.iron,s*.18,14,s>0?.062:.155);turn(.165,.018,m.iron,s*.152);turn(.047,.42,m.iron,s*.39,10);turn(.088,.018,m.iron,s*.602,12);turn(.034,.09,m.steel,s*.64,10);for(let i=0;i<8;i++){const q=(i+.5)/8*TAU;K.add(m.steel,put(cyl(.009,.016,6),0,0,0,0,0,PI/2),s*.167,c+Math.sin(q)*.148,z+Math.cos(q)*.148);if(i%2)K.add(m.steel,put(cyl(.008,.014,6),0,0,0,0,0,PI/2),s*.590,c+Math.sin(q)*.070,z+Math.cos(q)*.070)}
      K.add(F,chunk(.09,.030,.13,.004),s*rx,c+.052,z);for(const q of[.052,-.052])K.add(m.steel,pipe([[s*rx-.05,c+.075,z+q],[s*rx-.05,c-.02,z+q],[s*rx-.025,c-.052,z+q],[s*rx+.025,c-.052,z+q],[s*rx+.05,c-.02,z+q],[s*rx+.05,c+.075,z+q]],.0065,4));
      K.add(m.steel,bar([s*.075,c+.13,z+.03],[s*.075,c+.235,z+.055],.022,.014));K.add(m.steel,pipe([[s*.075,c+.225,z+.05],[s*.10,y+.085,z+.40],[s*.12,y+.085,.45]],.006,5))}
    K.add(m.iron,chunk(.24,.05,.24,.012),0,c+.125,z);K.add(m.black,cyl(.018,.03,8),.06,c+.165,z-.06);K.add(m.iron,put(cyl(.058,.15,10,.095),0,0,0,PI/2),0,c,z+.19);this.pinion_=[0,c,z+.265]},

  /* ---------- what moves between the frame and the wheels ---------- */
  unit_(k,make){return this.strutG[k]??=(()=>{const K=new Kit(-1,2);make(K);const g=new T.Group();K.fuse(g,this.fused);return g.userData.fused.geometry})()},
  springs_(sim){this.struts=[];this.rubber_=[];const{P,S,proto:q,m}=this,L=P.lanes,ch=sim.ch,no={mA:0,mB:0};if(L.beam)return this.slings_(sim);
    // half a leaf spring for every wheel. The fat end's bolted down and the wheel's on the thin end, so the long leaf is on the bottom
    q.quart??=this.unit_('quart',K=>{for(let i=0;i<5;i++){const l=1-i*.185,h=.0096*i;K.add(i%2?m.frame:m.iron,panel([[-.40,h-.0044],[l,h-.0044],[l-.02,h+.0044],[-.40,h+.0044]],.064,0))}});
    this.at_=[0,'susp'];L.wheels.forEach((w,j)=>{if(w.road)for(const h of[0,1]){const s=h?-1:1,l=sim.lanes[h];S(q.quart,k=>ch.at([s*.60,P.belly-.070,w.z+.355],k),k=>ch.at([s*.60,w.y+l.s[j],w.z],k),{flat:1,...no})}});
    if(this.drop_){this.at_=[1,'shaft'];const i=L.cog?2:0,A=k=>ch.at(this.drop_,k),B=k=>ch.at(this.pinion_,k),o={...no,spin:i,rate:-(P.axles[L.cog?1:0].gear||6)};S(q.shaft,A,B,o);S(q.yoke,A,B,{...o,cap:.085});S(q.yoke,B,A,{...o,cap:.085,back:1})}this.at_=null},
  /* The carrier's moving parts, for both halves: the leaf springs, a rod down each side, the half shafts, and everything that goes from one half to the other. It's all in the front half's list, so there's only one of each to draw */
  slings_(sim){if(this.cart)return;const{S,proto:q,m}=this,no={mA:0,mB:0};this.shoes();
    // the long leaf's on the bottom here too, since it's the ends that carry it. It bends up a little on its way out
    q.sling??=this.unit_('sling',K=>{const y=u=>.030*u*u-.030*u;for(let i=0;i<5;i++){const l=1-i*.17,h=.0098*i,A=[0,.33,.67,1].map(u=>u*l);K.add(i%2?m.frame:m.iron,panel([...A.map(u=>[u,y(u)+h]),...A.map(u=>[u,y(u)+h+.0092]).reverse()],.076,0))}});
    q.rod_??=this.unit_('rod_',K=>K.add(m.iron,put(cyl(.017,1,8),0,.5,0)));q.eye_??=this.unit_('eye_',K=>{K.add(m.iron,put(cyl(.029,.036,10),0,0,0,0,0,PI/2));K.add(m.black,put(cyl(.021,.042,8),0,0,0,0,0,PI/2))});
    const two=[[this.P,sim],...(this.P.rear?[[this.P.rear,sim.cart]]:[])];for(const[P,s]of two){const L=P.lanes,G=L.beam,C=L.wheels[0],ch=s.ch,near=[C.y-G.y,C.z-G.z],rod=G.links[G.links.length-1];for(const h of[0,1]){const f=h?-1:1,b=s.lanes[h].b;
      for(const z of G.at)S(q.sling,k=>ch.at([0,G.y+.020,G.z+z],k),k=>b.at([-f*.150,.099,z],k),{flat:1,...no});
      const A=k=>ch.at([f*rod.A[0],rod.A[1],rod.A[2]],k),B=k=>b.at([f*rod.B[0],rod.B[1],rod.B[2]],k);S(q.rod_,A,B,no);for(const[g,w]of[[A,ch],[B,b]])S(q.eye_,g,k=>{g(k);k[0]+=w.R[1];k[1]+=w.R[4];k[2]+=w.R[7];return k},{knob:1,...no});
      const U=k=>ch.at([f*.186,C.y,C.z],k),V=k=>b.at([-f*.262,near[0],near[1]],k),o={...no,spin:h,rate:f};S(q.half,U,V,o);S(q.boot,U,V,{...o,cap:.075});S(q.boot,V,U,{...o,cap:.075,back:1})}}
    if(this.P.rear)this.knuckle_(sim)},
  // nothing to work out. Everything these hang from is drawn where it goes
  bolts_(){this.tabs=[]},
  // where the rails are. The bodies ask, so what goes on top knows where to sit
  beams_(){const P=this.P,L=P.lanes,C=L.wheels[L.cog?L.wheels.length-1:0];this.rx=L.beam?.24:.29;this.rz=[-(P.tail-.05),P.nose-.09];this.rb=L.beam?P.belly+.11:C.y+.121;this.kick=[0,0];this.ry=()=>L.beam?P.belly+.165:this.rb;this.rs=[this.rz[1],this.rz[0]];this.xm=[]},
  chassis_(){return this.P.lanes.beam?this.keel_():this.ladder_()},

  // where everything is right now
  roll_(){const s=this.sim,L=this.P.lanes,{loops,N,e,row,tops,idle,cog,pads,road,end,teeth,roll,arms,bars,k}=this.trk,n=row.length;
    for(let h=0;h<2;h++){const l=s.lanes[h],b=l.b,x=l.x,f=h?-1:1,q=loops[h],a=l.ws[0].roll,u=l.s,g=k+h;
      // when it's pulling hard the top goes slack, and when it's holding you back that's the side that's tight. A sprocket in front does it the other way around
      const pull=clamp((l.pull||0)/9e3,-1,1)*(L.cog?1:-1);q.lay(u,tops.length?.012:.008+.006*pull);const d=q.L/N,at=a/TAU*12,t=(at-Math.floor(at))*d;for(let i=0;i<N;i++){const o=q.spot(i*d+t);stand_(pads,g*N+i,b,x,o.y,o.z,o.ny,o.nz)}
      const go=a*L.drive,turn=(o,i,w,y=0)=>{const c=go/(w.r+e);stand_(o,i,b,x,w.y+y,w.z,Math.cos(c),Math.sin(c),f)};for(let i=0;i<n;i++)turn(road,g*n+i,l.Q[row[i]],u[row[i]]);turn(end,g,idle);stand_(teeth,g,b,x,cog.y,cog.z,Math.cos(a),Math.sin(a),f);for(let i=0;i<tops.length;i++)turn(roll,g*tops.length+i,tops[i]);
      // the arms point at the wheels, and the girder on the right is the left one in a mirror
      if(arms)for(let i=0;i<n;i++){const w=l.Q[row[i]],y=w.y+u[row[i]]-ARM[0],d=Math.hypot(ARM[1],y);stand_(arms,g*n+i,b,x,ARM[0],w.z+ARM[1],ARM[1]/d,y/d)}if(bars){stand_(bars,g,b,x,0,0,1,0);if(h){const m=bars.instanceMatrix.array;for(let i=g*16;i<g*16+3;i++)m[i]*=-1}}}
    const at=s.ch.x;for(const o of[pads,road,end,teeth,roll,arms,bars])if(o){o.instanceMatrix.needsUpdate=true;o.geometry.boundingSphere.center.set(at[0],at[1],at[2])}},
  /* the dark spots where the belts sit on the ground. There are twelve to go around */
  under_(){const all=this.hind?.sim?[this.sim,this.sim.cart]:[this.sim];let i=0;for(const s of all)for(const l of s.lanes){const K=s.P.lanes,R=l.b.R,X=l.b.x,row=this.trk.row,m=all.length>1?3:4;for(let q=0;q<m;q++,i++){const j=row[Math.round(q/(m-1)*(row.length-1))],w=l.Q[j],k=(8+i)*4;if(l.ws[j<l.Q.length/2?0:1].air||l.F[j]<40){AIR[k+3]=0;continue}const y=w.y+l.s[j]-w.r-K.t,x=l.x;for(let c=0;c<3;c++)AIR[k+c]=X[c]+R[c*3]*x+R[c*3+1]*y+R[c*3+2]*w.z;AIR[k+3]=.46}}for(;i<12;i++)AIR[(8+i)*4+3]=0}
});

Object.assign(RigView.prototype,{
  // the name on the doors. These cabs are narrower than the belts, so it goes by where the door is and not by how wide the rig is
  named_(x,y,z,w){const o=this.o,n=o.body.door;if(n)for(const s of[1,-1])this.sign(n,s*x,y,z,s*PI/2,Math.min(.17,w*.9/(n.length*.52)),{color:lum(o.body.color)>.42?'#2a2c2d':'#ece4d4',font:'750 condensed 74px Saira, Overpass, sans-serif'})},
  // a whip stands on the deck here, or on the roof. If there's an outfit() it's already found something to clamp it to
  flag_(...p){if(this.whip&&!this.outfit)this.whip.position.set(...p)}
});
/* ---------- where it hooks in ----------
   Anything that would've drawn axles and tires draws tracks instead, if that's what's under there */
for(const[k,mine]of Object.entries({rails:'beams_',frame:'chassis_',string:'springs_',bolt:'bolts_',gear:'tracks'})){const f=RigView.prototype[k];RigView.prototype[k]=function(...a){return this.P.lanes?this[mine](...a):f.apply(this,a)}}
{const f=RigView.prototype.runBelt;RigView.prototype.runBelt=function(v,w){if(v.lane==null)return f.call(this,v,w);if(!v.lane&&!v.end)this.roll_()}}
// the back half's shade is measured from the ball, the way its floor and walls are
{const f=RigView.prototype.shade;RigView.prototype.shade=function(s){const P=this.P,x=P.xs;if(!P.lanes||!P.coupler)return f.call(this,s);P.xs=P.coupler[2];f.call(this,s);P.xs=x}}
// whatever happens to the front half happens to the back half too
for(const[k,mine]of Object.entries({bind(sim){const h=this.hind;if(!h)return;if(!h.named){h.named=true;const had=new Set(this.lamps.map(l=>l.id));for(const l of h.lamps){for(let n=2;had.has(l.id);n++)l.id=l.name+' '+n;had.add(l.id)}}h.bind(sim.cart)},update(t){if(this.hind?.sim)this.hind.update(t);if(this.P.lanes&&!this.cart&&!this.guest)this.under_()},lights(...a){this.hind?.lights(...a)},ghost(...a){this.hind?.ghost(...a)},free(){this.hind?.free()}})){const f=RigView.prototype[k];RigView.prototype[k]=function(...a){f.apply(this,a);mine.apply(this,a)}}
/* The little picture of what each tire's carrying, with belts instead. Each one's filled in from the middle out, as far as that end of it is loaded, and a rig that bends shows how far it's bent */
{const f=Dash.train;Dash.train=function(c,sim){if(!sim.P.lanes)return f.call(this,c,sim);const g=this.fit(c,54,66),two=!!sim.P.joint,H_=two?25:46,w=two?11:12,x=two?14.5:16,gray='#8d8878',one=(s,y)=>{const st=s.P.total*GRAV/4,cog=s.cog;g.strokeStyle=gray;g.lineWidth=1.6;g.beginPath();g.moveTo(-x,y(cog.i));g.lineTo(x,y(cog.i));g.stroke();
      g.fillStyle=cog.strip||cog.cut?INST.red:INST.well;g.strokeStyle=cog.strip||cog.cut?INST.red:gray;g.beginPath();g.rect(-3.6,y(cog.i)-3.6,7.2,7.2);g.fill();g.stroke();
      for(const[h,l]of s.lanes.entries()){const X=h?x:-x,bad=l.ws.some(w=>w.broke),off=l.ws.every(w=>w.air>.06);g.fillStyle=INST.bg;g.beginPath();g.roundRect(X-w/2,y(0)-4,w,y(1)-y(0)+8,w*.42);g.fill();g.save();g.clip();const m=(y(0)+y(1))/2,half=(y(1)-y(0))/2+4;
        l.ws.forEach((q,i)=>{if(q.air>.06)return;const k=clamp(q.load/st/2,0,1)*half;g.fillStyle=bad?INST.red:spinning(q)?INST.orange:INST.green;g.fillRect(X-w/2,i?m:m-k,w,k)});g.restore();g.lineWidth=1.3;g.strokeStyle=bad||off?INST.red:'#b9ae98';g.beginPath();g.roundRect(X-w/2,y(0)-4,w,y(1)-y(0)+8,w*.42);g.stroke()}};
    g.save();g.translate(27,33);if(!two)one(sim,i=>i?H_/2-4:4-H_/2);else{g.strokeStyle=gray;g.lineWidth=1.6;g.beginPath();g.moveTo(0,-18);g.lineTo(0,0);g.stroke();one(sim,i=>i?-7.5:-26);g.rotate(-(sim.ball.ang||0));g.beginPath();g.moveTo(0,0);g.lineTo(0,18);g.stroke();one(sim.cart,i=>i?26:7.5);g.fillStyle=INST.ink;g.beginPath();g.arc(0,0,2.2,0,7);g.fill()}g.restore()}}
}
