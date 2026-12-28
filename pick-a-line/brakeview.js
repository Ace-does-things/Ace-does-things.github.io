/* All of your brakes on one stand, the way a shop class would have them: a front corner on the left, a back corner on the right, the pedal up in the middle, and the lines that join them. The near side's sawn off
   anything with something going on inside. Everything's as big as what you picked. Metres. The hubs face you, so they turn around z, and the pedal pushes from left to right. */
"use strict";
// lug nuts: how many, and how far out they are
const LUGS_={5:.0572,6:.0699,8:.0826,10:.142},LINING={stock:'#7d6b57',ceramic:'#a19b8c',metal:'#55534f',race:'#a5863c'};

class BrakeCut{
  constructor(o,d=Brake.tidy(o.stops,o)){this.o=o;this.d=d;this.root=new T.Group();this.k=this.want=0;this.th={f:0,r:.4};this.w={f:0,r:0};this.go={f:2.3,r:2.3};this.t={f:30,r:30};this.puffs=[];this.springs=[];
    const m=(c,r,q={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:0,flatShading:true,vertexColors:true,side:T.DoubleSide,envMapIntensity:.5,...q}),bright={metalness:.35,envMapIntensity:.8},coat=d.coat&&AXPAINT[d.coat][0],body=e=>m(coat||(e.kind==='disc'&&CALIPERS[e.cal].even?'#b3b6b2':'#76726a'),e.kind==='disc'&&CALIPERS[e.cal].even?.45:.7);
    this.m={cut:m('#b2503f',.72),calf:body(d.f),calr:body(d.r),plate:m(coat||'#5b6265',.7),shoe:m('#7b8a91',.55,{envMapIntensity:.7}),steel:m('#a7adb0',.34,bright),raw:m('#d2d5d3',.42,bright),dark:m('#5d6265',.5,bright),black:m('#25282a',.75),rubber:m('#2f3233',.9,{envMapIntensity:.3}),iron:m('#6b665e',.75),brass:m('#b28d4f',.42,bright),stand:m('#3a4043',.7),back:m('#4a4f52',.6),fluid:m('#d58f35',.35,{emissive:'#4a2a06',envMapIntensity:.7}),wall:m(shadeHex(o.body.color,.9),.6),can:m('#30353a',.42,{envMapIntensity:.8}),braid:m('#b9bdbc',.4,{metalness:.4,envMapIntensity:.9}),milk:new T.MeshStandardMaterial({color:'#efe9d6',roughness:.4,flatShading:true,envMapIntensity:.5,transparent:true,opacity:.62,side:T.DoubleSide,vertexColors:true,depthWrite:false}),blue:m('#5f8aa0',.5),green:m('#7d9668',.5),red:m('#a64b3c',.5),
      linef:m('#a9764a',.4,{metalness:.3,envMapIntensity:.8,emissive:'#d98a2b',emissiveIntensity:0}),liner:m('#a9764a',.4,{metalness:.3,envMapIntensity:.8,emissive:'#d98a2b',emissiveIntensity:0})};
    // each end gets its own iron, since they don't get hot together
    for(const k of['f','r']){this.m['hot'+k]=m('#85847d',.55,{metalness:.2,envMapIntensity:.7});this.m['face'+k]=m('#b4b6b2',.33,bright);this.m['pad'+k]=m(LINING[d[k].pad],.92,{envMapIntensity:.25})}
    this.build()}
  free(){this.root.traverse(o=>{o.geometry?.dispose();o.isInstancedMesh&&o.dispose()});for(const k in this.m)this.m[k].dispose();this.smoke?.material.dispose()}
  bit(fn,into=this.root,cell=.03){const g=new T.Group(),K=new Kit(-.35,.3);fn(K,g);K.nooks(cell);K.into(g);into.add(g);return g}

  /* ---------- shapes ---------- */
  // an outline [along z, out from the middle] swept part of the way around. sawn: paint for the end that got cut, which is the first one. The other end's just the end of it
  sweep(K,mat,poly,a0,a1,n,{sawn,at=Cog.Z}={}){const q=Cog.turn(poly,a0,a1,n,at);K.add(mat,q.skin);if(!q.cut)return;const p=q.cut.attributes.position.array,h=p.length/2;if(sawn!==null)K.add(sawn||this.m.cut,tri3(Array.from(p.slice(0,h))));K.add(mat,tri3(Array.from(p.slice(h))))}
  // half of something round standing at [x,y], with the right side gone. Both halves of the cut face you if you stand off to the right
  half(K,mat,poly,x,y,cut,n=30){const q=Cog.turn(poly,PI/2,PI*1.5,n,(a,r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t),a]);K.add(mat,q.skin);K.add(cut||mat,q.cut)}
  whole(K,mat,poly,x=0,y=0,n=30){K.add(mat,Cog.turn(poly,0,TAU,n,(a,r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t),a]).skin)}
  // the same for things that lie along x, with the near side gone
  back(K,mat,poly,y,z,cut,n=30){const q=Cog.turn(poly,PI/2,PI*1.5,n);K.add(mat,q.skin,0,y,z);K.add(cut||mat,q.cut,0,y,z)}
  along(K,mat,poly,y=0,z=0,n=24){K.add(mat,Cog.turn(poly,0,TAU,n).skin,0,y,z)}
  // a flat face at x=0, for a cut with holes in it. Points are [z, height]
  flat(K,mat,poly,x=.0002){K.add(mat,put(Slice.face(poly.map(([z,y])=>[-z,y])),x,0,0,0,PI/2))}
  // a coil spring from here to there
  coil(K,mat,a,b,r,w,turns){const A=V3(...a),B=V3(...b),L=A.distanceTo(B),g=Slice.coil(r,w/1,turns),q=new T.Quaternion().setFromUnitVectors(V3(0,1,0),B.clone().sub(A).normalize()),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*L);K.add(mat,g.applyMatrix4(new T.Matrix4().compose(A,q,V3(1,1,1))))}
  bolt(K,x,y,z,r=.008,h=.007,mat=this.m.steel){K.add(mat,put(cyl(r,h,6),0,0,0,PI/2),x,y,z)}

  build(){const{o,d}=this,n=Math.ceil(o.axles.length/2),ax={f:o.axles[0],r:o.axles.at(-1)},big=k=>d[k].size/2*IN+(d[k].kind==='drum'?.016:0);this.R={f:big('f'),r:big('r')};const Rm=this.Rm=Math.max(this.R.f,this.R.r);this.xf=-(.085+this.R.f*1.16);this.xr=.085+this.R.r*1.16;this.ground=-(Rm+.17);
    for(const k of['f','r']){const lug=Axle.house(ax[k])?.lugs||(o.weight>9000?10:o.weight>5600?8:o.weight>3600?6:5),pcd=LUGS_[lug]||LUGS_[lug>8?10:lug>6?8:6],C=this[k]={k,e:d[k],lugs:lug,g:new T.Group(),turn:new T.Group(),drive:ax[k].driven,front:k==='f'};C.g.position.x=k==='f'?this.xf:this.xr;/* the front one's cut on the other side, so nothing's in the way when you lean in and look */C.g.scale.x=C.way=k==='f'?-1:1;C.pcd=Math.min(pcd,this.R[k]-(d[k].kind==='drum'?.062:.071),d[k].kind==='drum'&&d.boost==='air'?this.R[k]*.40:1);C.g.add(C.turn);this.root.add(C.g);d[k].kind==='drum'?this.drum(C):this.disc(C)}
    this.pedal();this.stand();this.plumb();this.puffer();this.root.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh){const on=!q.material.transparent;q.castShadow=q.receiveShadow=on}});this.pose()}

  /* ---------- the middle of a hub: what the wheel bolts to ---------- */
  hub(C,K,z=0){const{m}=this,r=C.pcd,n=C.lugs;for(let i=0;i<n;i++){const q=(i+.5)/n*TAU,x=Math.cos(q)*r,y=Math.sin(q)*r;K.add(m.dark,put(cyl(.0060,.044,8),0,0,0,PI/2),x,y,z+.014);K.add(m.steel,put(cyl(.0104,.011,6),0,0,0,PI/2),x,y,z+.0062);K.add(m.steel,put(cyl(.0084,.005,10,.0070),0,0,0,PI/2),x,y,z+.0142)}
    const k=clamp(r/.0572,1,1.8);if(C.front&&C.drive){// one you turn by hand to let the wheel coast
      this.whole(K,m.raw,[[z,0],[z,.037*k],[z+.016,.037*k],[z+.019,.034*k],[z+.040,.0335*k],[z+.044,.029*k],[z+.044,0]],0,0,26);this.whole(K,m.dark,[[z+.044,0],[z+.044,.021*k],[z+.047,.020*k],[z+.047,0]],0,0,20);K.add(m.red,chunk(.032*k,.0068,.0050,.001),0,0,z+.0492);for(let i=0;i<6;i++){const q=i/6*TAU;this.bolt(K,Math.cos(q)*.0315*k,Math.sin(q)*.0315*k,z+.0205,.0032,.004,m.dark)}}
    else if(C.front)this.whole(K,m.raw,[[z,0],[z,.031*k],[z+.012,.031*k],[z+.026,.027*k],[z+.033,.017*k],[z+.035,0]],0,0,22);
    else{this.whole(K,m.dark,[[z,0],[z,.036*k],[z+.010,.036*k],[z+.013,.032*k],[z+.013,0]],0,0,24);for(let i=0;i<8;i++){const q=(i+.5)/8*TAU;this.bolt(K,Math.cos(q)*.0265*k,Math.sin(q)*.0265*k,z+.0155,.0043,.006)}}}

  /* ---------- a disc ----------
     The caliper's sawn down the middle of a piston and the right half's gone, so you can see what the fluid's pushing on. A window's cut in the front of the rotor to show it's two plates with fins between them */
  disc(C){const{e,g,turn,k}=C,{m}=this,Q=ROTORS[e.rotor],R=e.size/2*IN,th=Q.thick*IN,hot=m['hot'+k],face=m['face'+k],rh=C.rh=Math.min(C.pcd+.0185,R-.048),zc=C.zc=-(.030+th/2+.010),z1=C.z1=zc+th/2,z0=C.z0=zc-th/2,vent=e.rotor!=='solid',tp=vent?th*.33:th,ph=C.ph=clamp((R-rh)*.86,.032,.060);C.R=R;
    this.bit(K=>{this.hub(C,K);this.whole(K,m.iron,[[0,.026],[0,rh-.003],[-.003,rh],[z0+tp*.5,rh],[z0+tp*.5,rh-.007],[-.008,rh-.007],[-.008,.026]],0,0,48);
      const ring=(a,b,r0,r1,mt,a0=0,a1=TAU)=>{const q=Cog.turn([[a,r0],[a,r1-.0012],[a+Math.sign(b-a)*.0012,r1],[b-Math.sign(b-a)*.0012,r1],[b,r1-.0012],[b,r0]],a0,a1,64,Cog.Z);K.add(mt,q.skin);if(q.cut)K.add(m.cut,q.cut)},w0=vent?.42:0,w1=vent?1.46:0,rub=(z,s,a0,a1)=>K.add(face,Cog.turn([[z,R-ph-.004],[z,R-.0022],[z+s*.0005,R-.0026],[z+s*.0005,R-ph-.0036]],a0,a1,64,Cog.Z).skin);
      if(vent){ring(z0,z0+tp,rh-.007,R,hot);ring(z1-tp,z1,rh,R,hot,w1,w0+TAU);rub(z1,1,w1,w0+TAU);rub(z0,-1,0,TAU);const N=e.rotor==='thick'?44:36,L=R-rh-.005,r=(R+rh)/2-.001;for(let i=0;i<N;i++){const q=(i+.5)/N*TAU;K.add(hot,put(chunk(L,.0042,th-2*tp+.0006,.0007),0,0,0,0,0,q),Math.cos(q)*r,Math.sin(q)*r,zc)}}
      else{ring(z0,z1,rh-.007,R,hot);rub(z1,1,0,TAU);rub(z0,-1,0,TAU);for(let i=0;i<3;i++){const q=i/3*TAU+.5;K.add(m.dark,put(cyl(.0040,.0012,10),0,0,0,PI/2),Math.cos(q)*(R-ph*.5),Math.sin(q)*(R-ph*.5),z1+.0004)}}
      // slots, to let the gas out from under a race pad
      if(e.rotor==='thick')for(let i=0;i<8;i++){const q=(i+.5)/8*TAU;if(q>w0-.08&&q<w1+.08)continue;K.add(m.black,put(chunk(ph*.86,.0022,.0006,.0002),0,0,0,0,0,q+.42),Math.cos(q)*(R-ph*.52),Math.sin(q)*(R-ph*.52),z1+.0007)}},turn);
    // what it rides on
    C.back=z0-.075;this.bit(K=>{this.whole(K,m.dark,[[z0-.004,.020],[z0-.004,.040],[z0-.030,.044],[z0-.034,.062],[z0-.046,.062],[z0-.050,.040],[-.150,.036],[-.150,.020]],0,0,26);for(let i=0;i<6;i++){const q=(i+.5)/6*TAU;this.bolt(K,Math.cos(q)*.053,Math.sin(q)*.053,z0-.031,.0055,.006)}},g);
    CALIPERS[e.cal].even?this.fixed(C):this.slider(C)}

  // how a caliper's laid out: where the pads are, and where each piston goes along them
  lay(C,N){const{e,R,z0,z1,ph}=C,U=CALIPERS[e.cal],c=.0024,tl=.0112,tb=.0056,rp=Math.sqrt(U.area/N/PI)*IN,ru=R-.0022,rl=ru-ph,rm=(ru+rl)/2-(rp>.030?.003:0),step=(2*rp+.0075)/rm,off=(N-1)/2*step,half=Math.max((N-1)/2*(2*rp+.0075)+rp*.98+.006,.046)/rm;return{U,N,c,tl,tb,rp,ru,rl,rm,step,off,a0:PI/2,a1:PI/2+off+half,zO:z1+c,zI:z0-c,at:j=>{const a=PI/2+j*step;return[Math.cos(a)*rm,Math.sin(a)*rm]}}}
  // a pad: something that grabs, glued to a steel plate. way: 1 for the one on your side
  pad(C,L,way,into){const{m}=this,{ru,rl,tl,tb,a0,a1}=L,z=way>0?L.zO:L.zI,s=way,lin=m['pad'+C.k],A=a1-.035;return this.bit(K=>{const q=[[z,rl+.002],[z,ru],[z+s*tl,ru],[z+s*tl,rl+.002]];this.sweep(K,lin,q,a0,A-.03,22,{sawn:lin});this.sweep(K,m.dark,[[z+s*tl,rl],[z+s*tl,ru+.001],[z+s*(tl+tb),ru+.001],[z+s*(tl+tb),rl]],a0,A,22,{sawn:m.raw});
      // what's in it, where the saw went through
      const p=C.e.pad,sp=p==='metal'?m.raw:p==='ceramic'?m.brass:p==='race'?m.dark:m.black;for(let i=0;i<(p==='metal'?22:12);i++)K.add(sp,chunk(.0007,.0013+.001*h2(i,5),.0011+.001*h2(i,6),.0002),.0004,lerp(rl+.005,ru-.003,h2(i,3+way)),z+s*tl*(.12+.76*h2(i,9+way)));
      const t=a1-.030,r=ru-.006;K.add(m.dark,chunk(.014,.010,tb*.9,.002),Math.cos(t)*r-.004,Math.sin(t)*r,z+s*(tl+tb/2))},into)}
  // a piston: a steel cup with the open end against the pad
  cup(K,L,x,y,z,way,sawn,long){const{m}=this,r=L.rp,s=-way,w=Math.min(.0062,r*.24),p=[[z,r-w],[z,r-.0008],[z+s*.0008,r],[z+s*(long-.001),r],[z+s*long,r-.001],[z+s*long,0],[z+s*(long-.006),0],[z+s*(long-.006),r-w]];sawn?this.half(K,m.steel,p,x,y,m.raw):this.whole(K,m.steel,p,x,y)}

  /* one that slides. The piston's only on the inside. It pushes that pad into the rotor, and then the whole caliper gets pulled the other way and brings the outside pad with it */
  slider(C){const{e,g,R,z0,k}=C,{m}=this,N=e.cal==='twin'?2:1,L=C.L=this.lay(C,N),{c,tl,tb,rp,rl,rm,a0,a1,zO,zI}=L,cal=m['cal'+k],G=new T.Group(),F=C.float=new T.Group(),air=this.d.boost==='air';G.rotation.z=-L.off;g.add(G);G.add(F);C.cal=G;
    const zf=zO+tl+tb,zp=C.zp=zI-tl-tb,zh1=zp-.004,zh0=zh1-.044,zb=zh0+.0085,ro=rp+.0085,rb=rp+.0003,B0=R+.0056,B1=B0+.0128+(N>1?.002:0),long=.0325,mid=rm+rp*.15;C.zh0=zh0;
    this.bit(K=>{this.sweep(K,cal,[[zf,rl+.007],[zf,B0],[zh1-.013,B0],[zh1-.013,B1-.005],[zh1-.008,B1],[zf+.008,B1],[zf+.0142,B1-.007],[zf+.0142,rl+.011],[zf+.0112,rl+.007]],a0,a1,22);
      // the wall on the inside, from where the cylinder stops
      this.sweep(K,cal,[[zh1,mid],[zh1,B0+.0004],[zh1-.013,B0+.0004],[zh1-.013,mid]],a0+Math.asin(Math.min(.95,ro*.96/rm)),a1,16,{sawn:cal});
      // two ribs down the outside, and the ends of the clip that holds the pad
      for(const q of[a0+(a1-a0)*.30,a0+(a1-a0)*.74])this.sweep(K,cal,[[zf+.0140,rl+.014],[zf+.0140,B1-.0095],[zf+.0162,B1-.0125],[zf+.0162,rl+.017]],q-.020,q+.020,3,{sawn:cal});{const q=a0+(a1-a0)*.52,r=rl+.010;K.add(m.steel,put(chunk(.016,.0060,.0022,.0006),0,0,0,0,0,q-PI/2),Math.cos(q)*r,Math.sin(q)*r,zf+.0142)}
      for(let j=0;j<N;j++){const[x,y]=L.at(j),bar_=[[zh1,rb],[zh1,ro],[zh0+.005,ro],[zh0,ro-.005],[zh0,0],[zb,0],[zb,rb],[zh1-.0155,rb],[zh1-.0155,rb+.0034],[zh1-.0098,rb+.0034],[zh1-.0098,rb]],seal=[[zh1-.0153,rp],[zh1-.0153,rb+.0032],[zh1-.0100,rb+.0032],[zh1-.0100,rp]],boot=[[zh1-.001,rp+.0052],[zh1+.0016,rp+.0056],[zh1+.0030,rp+.0006],[zh1+.0008,rp+.0004]];j?this.whole(K,cal,bar_,x,y):this.half(K,cal,bar_,x,y,m.cut);if(j)this.whole(K,m.rubber,boot,x,y);else{this.half(K,m.rubber,seal,x,y);this.half(K,m.rubber,boot,x,y)}}
      // the screw you bleed it with, and where the hose goes in
      const[x,y]=L.at(N-1);K.add(m.steel,put(cyl(.0042,.016,8),0,0,0,0,0,.35),x-.35*ro-.003,y+.94*ro+.004,zh0+.012);K.add(m.steel,put(cyl(.0062,.005,6),0,0,0,0,0,.35),x-.35*ro-.002,y+.94*ro+.001,zh0+.012);K.add(m.rubber,put(cyl(.0050,.009,8,.0038),0,0,0,0,0,.35),x-.35*ro-.0065,y+.94*ro+.0145,zh0+.012);
      const hx=x-ro*.80,hy=y-ro*.16;C.port=[hx-.010,hy,zh0+.014];K.add(m.brass,put(cyl(.0085,.012,6),0,0,0,0,0,PI/2),hx-.004,hy,zh0+.014);
      // the ear it slides on
      const q=a1+.075,pr=R-.004,px=C.pinx=Math.cos(q)*pr,py=C.piny=Math.sin(q)*pr;K.add(cal,bar([Math.cos(a1-.03)*(B0+.005),Math.sin(a1-.03)*(B0+.005),zh1-.0065],[px,py,zh1-.0065],.013,.020));K.add(cal,put(cyl(.0125,.013,14),0,0,0,PI/2),px,py,zh1-.0065);
      if(air){K.add(m.black,put(cyl(.066,.050,26),0,0,0,PI/2),x*.5,y*.94,zh0-.030);K.add(m.black,put(cyl(.066,.040,26,.052),0,0,0,-PI/2),x*.5,y*.94,zh0-.074);K.add(m.steel,put(cyl(.0695,.012,26),0,0,0,PI/2),x*.5,y*.94,zh0-.055)}},F);
    // the pins and what holds them stay put
    this.bit(K=>{const x=C.pinx,y=C.piny,q=Math.atan2(y,x);K.add(m.steel,put(cyl(.0062,.060,10),0,0,0,PI/2),x,y,zh1-.026);this.bolt(K,x,y,zh1+.0065,.0095,.006);for(let i=0;i<4;i++)K.add(m.rubber,put(cyl(i%2?.0098:.0118,.0046,12),0,0,0,PI/2),x,y,zh1-.0165-i*.0044);
      const z=zh1-.048;K.add(m.iron,put(cyl(.0140,.026,14),0,0,0,PI/2),x,y,z);K.add(m.iron,bar([x,y,z],[Math.cos(q)*.050,Math.sin(q)*.050,z],.020,.030));K.add(m.iron,bar([Math.cos(q)*.052,Math.sin(q)*.052,z],[Math.cos(q)*.030,Math.sin(q)*.030,z],.024,.050))},G);
    C.padO=this.pad(C,L,1,G);C.padI=this.pad(C,L,-1,G);C.pist=this.bit(K=>{for(let j=0;j<N;j++)this.cup(K,L,...L.at(j),zp,1,!j,long)},G);
    // what's pushing on it. It gets longer as the piston goes out
    C.wet=[this.bit(K=>{const[x,y]=L.at(0),f=[[0,0],[0,rb-.0002],[1,rb-.0002],[1,0]];this.half(K,m.fluid,f,x,y)},F)];C.wet[0].position.z=zb;C.gap=u=>zp-long-zb+u;C.press=u=>{const s=c*u;F.position.z=C.padO.position.z=-s;C.padI.position.z=C.pist.position.z=s;C.wet[0].scale.z=C.gap(2*s)}}

  /* one that's bolted down solid, with pistons on both sides squeezing the same */
  fixed(C){const{e,g,R,z0,z1,k}=C,{m}=this,N=e.cal==='six'?3:2,L=C.L=this.lay(C,N),{c,tl,tb,rp,rl,rm,a0,a1,zO,zI}=L,cal=m['cal'+k],G=new T.Group();G.rotation.z=-L.off;g.add(G);C.cal=G;const deep=.0235,leg=.0300,long=.0185,B0=R+.0058,B1=B0+.0150,lo=Math.min(rl+.002,rm-rp-.0055),rb=rp+.0003,hi=Math.max(B1-.0005,rm+rp+.006),arc=.115;C.zh0=0;C.wet=[];C.pi=[];
    for(const w of[1,-1]){const zp=w>0?zO+tl+tb:zI-tl-tb,za=zp+w*.0014,ze=za+w*leg,zb=za+w*deep;if(w<0)C.zh0=ze;
      this.bit(K=>{const q=[[za,lo],[za,hi],[ze-w*.0060,hi],[ze,hi-.0080],[ze,lo+.0075],[ze-w*.0050,lo]];this.sweep(K,cal,q,a0,a1,26,{sawn:null});this.flat(K,m.cut,[[za,lo],[za,rm-rb],[zb,rm-rb],[zb,rm+rb],[za,rm+rb],[za,hi],[ze-w*.0060,hi],[ze,hi-.0080],[ze,lo+.0075],[ze-w*.0050,lo]]);
        this.half(K,cal,[[za,rb],[zb,rb],[zb,0],[zb+w*.0004,0],[zb+w*.0004,rb+.0004],[za,rb+.0004]],0,rm,cal);this.half(K,m.rubber,[[za+w*.0058,rp],[za+w*.0058,rb+.0030],[za+w*.0105,rb+.0030],[za+w*.0105,rp]],0,rm);
        // a raised band down the middle of it and a bolt at each end, so it isn't just a block
        this.sweep(K,cal,[[ze-w*.001,rm-.010],[ze-w*.001,rm+.010],[ze+w*.0022,rm+.0075],[ze+w*.0022,rm-.0075]],a0+.02,a1-.16,22,{sawn:cal});for(const[q,r]of[[a1-.055,B0+.002],[a1-.055,lo+.017]])this.bolt(K,Math.cos(q)*r,Math.sin(q)*r,ze+w*.002,.0072,.0062)},G);
      C.pi.push([w,this.bit(K=>{for(let j=0;j<N;j++)this.cup(K,L,...L.at(j),zp,-w,!j,long)},G)]);const f=this.bit(K=>{this.half(K,m.fluid,[[0,0],[0,rb-.0002],[1,rb-.0002],[1,0]],0,rm)},G);f.position.z=zb;C.wet.push(f);f.userData={w,g0:deep-long-.0014}}
    // the bridge over the top, open in the middle so you can get the pads out
    this.bit(K=>{const zl=zI-tl-tb-.004,zr=zO+tl+tb+.004,q=[[zl,B0],[zr,B0],[zr,B1-.001],[zl,B1-.001]];this.sweep(K,cal,q,a0,a0+arc,6);this.sweep(K,cal,q,a1-arc,a1,6,{sawn:cal});const mid=(a0+a1+L.off)/2;if(N>2)this.sweep(K,cal,q,mid-.05,mid+.05,4,{sawn:cal});K.add(m.steel,pipe([[Math.cos(a0+arc)*(B1-.004),Math.sin(a0+arc)*(B1-.004),z0+.004],[Math.cos(a1-arc)*(B1-.004),Math.sin(a1-arc)*(B1-.004),z0+.004]],.0024,6));
      // fluid gets to the other side through a tube around the end
      const a=a1+.05,r=rm+.006;K.add(m.steel,pipe(smoothly_([[Math.cos(a1-.02)*r,Math.sin(a1-.02)*r,C.zh0+.010],[Math.cos(a)*r,Math.sin(a)*r,C.zh0+.014],[Math.cos(a+.015)*r,Math.sin(a+.015)*r,(z0+z1)/2-.02],[Math.cos(a+.015)*r,Math.sin(a+.015)*r,z1+.022],[Math.cos(a)*r,Math.sin(a)*r,z1+.034],[Math.cos(a1-.02)*r,Math.sin(a1-.02)*r,z1+.036]]),.0026,6));
      for(const w of[z0-.026,z1+.028]){const q=a1-.17;K.add(m.steel,put(cyl(.0036,.015,8),0,0,0),Math.cos(q)*B1,Math.sin(q)*B1+.006,w);K.add(m.rubber,put(cyl(.0046,.008,8,.0036),0,0,0),Math.cos(q)*B1,Math.sin(q)*B1+.0155,w)}
      const hx=Math.cos(a1-.30)*(rm+.004),hy=Math.sin(a1-.30)*(rm+.004);C.port=[hx,hy,C.zh0-.014];K.add(m.brass,put(cyl(.0085,.014,6),0,0,0,PI/2),hx,hy,C.zh0-.006);
      // bolted straight to the knuckle
      for(const q of[a0+.10,a1-.12]){const x=Math.cos(q)*(lo+.008),y=Math.sin(q)*(lo+.008),z=C.zh0+.004;K.add(m.iron,bar([x,y,z],[x*.42,y*.42,z-.008],.024,.020))}
      if(this.d.boost==='air'){const[x,y]=L.at(N>2?1:.5);K.add(m.black,put(cyl(.066,.050,26),0,0,0,PI/2),x,y*.96,C.zh0-.034);K.add(m.black,put(cyl(.066,.040,26,.052),0,0,0,-PI/2),x,y*.96,C.zh0-.078);K.add(m.steel,put(cyl(.0695,.012,26),0,0,0,PI/2),x,y*.96,C.zh0-.059)}},G);
    C.padO=this.pad(C,L,1,G);C.padI=this.pad(C,L,-1,G);C.press=u=>{const s=c*u;C.padO.position.z=-s;C.padI.position.z=s;for(const[w,q]of C.pi)q.position.z=-w*s;for(const f of C.wet)f.scale.z=-f.userData.w*(f.userData.g0+s)}}

  /* ---------- a drum ----------
     The face of it's cut off, so what's left is the part the shoes push on. A little cylinder at the top shoves them out, and the drum turning drags them in tighter */
  drum(C){const{e,g,turn,k}=C,{m}=this,R=C.R=e.size/2*IN,w=C.wide=e.wide*IN,hot=m['hot'+k],lin=m['pad'+k],air=this.d.boost==='air',big=C.big=clamp(R/.127,.85,1.55),t=.0055+.0020*big*big,za=-.010,zb=za-w-.006,zc=C.zc=(za+zb)/2;C.z1=za;
    this.bit(K=>{const o=[[za,R],[za,R+t]];for(let i=0;i<5;i++){const z=lerp(za-.004,zb+.013,i/4.6);o.push([z,R+t],[z-.0012,R+t+.0040],[z-.0040,R+t+.0040],[z-.0052,R+t])}o.push([zb+.009,R+t],[zb+.008,R+t+.0065],[zb,R+t+.0065],[zb,R]);K.add(hot,Cog.turn(o,0,TAU,72,Cog.Z).skin);K.add(m['face'+k],Cog.turn([[za-.004,R-.0002],[zb+.003,R-.0002],[zb+.003,R],[za-.004,R]],0,TAU,72,Cog.Z).skin);K.add(m.cut,Cog.turn([[za+.0004,R+.0002],[za+.0004,R+t-.0002],[za,R+t-.0002],[za,R+.0002]],0,TAU,72,Cog.Z).skin);
      // little weights somebody welded on to balance it. They're also how you can tell it's turning
      for(const q of[.3,2.5,4.4])K.add(m.steel,put(chunk(.0065,.026*big,.017,.0015),0,0,0,0,0,q),Math.cos(q)*(R+t+.0055),Math.sin(q)*(R+t+.0055),lerp(za,zb,.32));
      // the end of the axle
      const f=C.pcd+.0135;this.whole(K,m.iron,[[-.010,.020],[-.010,f-.002],[-.008,f],[-.002,f],[0,f-.002],[0,.020]],0,0,36);this.hub(C,K)},turn);
    this.bit(K=>{const rr=R+t+.0035;this.whole(K,m.plate,[[zb-.0060,.036],[zb-.0060,rr],[zb-.0010,rr],[zb-.0010,rr-.0022],[zb-.0036,rr-.0030],[zb-.0036,.036]],0,0,60);this.whole(K,m.dark,[[-.016,.018],[-.016,.034*Math.min(1.3,big)],[zb-.012,.036*Math.min(1.3,big)],[zb-.014,.062],[zb-.026,.062],[zb-.030,.044],[-.150,.040],[-.150,.018]],0,0,28);for(let i=0;i<4;i++){const q=(i+.5)/4*TAU;this.bolt(K,Math.cos(q)*.050,Math.sin(q)*.050,zb-.0015,.0062,.005)}},g);
    const lt=(air?.0165:.0062)*(air?1:big),gap=.0030,Rl=R-gap,Rs=Rl-lt,web=.0052*big,deep=(air?.030:.034)*big,tab=.0036*big,yT=C.yT=(air?.68:.70)*R,yB=-(air?.80:.72)*R,G0=C.shoes=[];
    // the shoes. The one that gets dragged in harder has more on it
    for(const s of[1,-1]){const S=new T.Group();S.position.set(air?s*.016*big:0,air?yB:-R*.80,zc);g.add(S);G0.push([s,S]);const y0=S.position.y,x0=S.position.x,aT=Math.asin(clamp((yT+.004)/(Rs-deep*.30),-1,.96)),aB=-Math.asin(clamp((Math.abs(yB)-.004)/(Rs-deep*.35),-1,.96)),A=(q,r)=>[s*Math.cos(q)*r-x0,Math.sin(q)*r-y0];
      this.bit(K=>{const n=18,out=[],inn=[];for(let i=0;i<=n;i++){const u=i/n,q=lerp(aB,aT,u),d=deep*(.42+.58*Math.pow(Math.sin(PI*clamp(u*.94+.03,0,1)),.6));out.push(A(q,Rs-tab));inn.push(A(q,Rs-tab-d))}const holes=[[.30,.0085],[.70,.0085]].map(([u,r])=>{const c=A(lerp(aB,aT,u),Rs-tab-deep*.52);return Slice.ring(c[0],c[1],r*big,12)}),P=[...out,...inn.reverse()];for(const z of air?[w*.24,-w*.24]:[0])K.add(m.shoe,put(Slice.solid(P,web/2,-web/2,holes),0,0,z));
        const arc=(mt,r0,r1,q0,q1,z,h,N=26)=>{const f=(a,r,q)=>{const p=A(q,r);return[p[0],p[1],a]},q=Cog.turn([[z-h/2,r0],[z-h/2,r1],[z+h/2,r1],[z+h/2,r0]],q0,q1,Math.ceil(N*TAU/(q1-q0)),f);K.add(mt,q.skin);K.add(mt,q.cut)},wide=w*.90;arc(m.shoe,Rs-tab,Rs,aB+.02,aT-.02,0,wide);
        const more=s>0?0:.16;if(air){const mid=(aB+aT)/2;arc(lin,Rs,Rl,aB+.07,mid-.025,0,wide*.98,16);arc(lin,Rs,Rl,mid+.025,aT-.07,0,wide*.98,16)}else arc(lin,Rs,Rl,aB+.10+more*.6,aT-.10-more,0,wide*.97);
        // rivets, down in their holes
        for(let i=0;i<(air?6:5);i++)for(const z of[-.27,.27]){const q=lerp(aB+.22+more*.5,aT-.24-more,i/(air?5:4)),p=A(q,Rl-.0004);K.add(m.brass,put(cyl(.0030*big,.0014,8),0,0,0,0,0,(s>0?q:PI-q)+PI/2),p[0],p[1],wide*z)}
        // the spring and cup that hold it against the plate
        if(!air){const c=A(.05,Rs-tab-deep*.50);this.coil(K,m.steel,[c[0],c[1],web/2],[c[0],c[1],web/2+.013*big],.0058*big,.0011,4);this.whole(K,m.raw,[[web/2+.012*big,0],[web/2+.012*big,.0085*big],[web/2+.0150*big,.0098*big],[web/2+.0165*big,.0070*big],[web/2+.0165*big,0]],c[0],c[1],16);K.add(m.dark,chunk(.0085*big,.0024,.0022,.0004),c[0],c[1],web/2+.0175*big)}
        else{const c=A(aT-.02,Rs-tab-deep*.62);K.add(m.steel,put(cyl(.0125*big,w*.62,16),0,0,0,PI/2),c[0],c[1],0);const b=A(aB+.02,Rs-tab-deep*.6);K.add(m.dark,put(cyl(.0100*big,w*.66,14),0,0,0,PI/2),b[0],b[1],0)}},S)}
    air?this.scam(C,yT,yB,big,zb):this.cylinder(C,yT,yB,big,zb,Rs,deep)}
  /* two little pistons back to back, sawn open */
  cylinder(C,y,yB,k,zb,Rs,deep){const{m}=this,{g,R,zc}=C,r=.0118*k,L=.0265*k,ro=r+.0052*k,z=zc,xs=Math.sqrt(Math.max(0,(Rs-deep*.62)**2-y*y));C.cyl=[];
    this.bit(K=>{this.back(K,m.iron,[[-L,r],[-L,ro],[-L*.30,ro],[-L*.26,ro+.0022],[L*.26,ro+.0022],[L*.30,ro],[L,ro],[L,r]],y,z,m.cut,24);K.add(m.iron,chunk(L*1.1,ro*1.5,.016,.003),0,y,(z+zb)/2-.004);
      // the pin everything pulls back against
      const ya=Math.min(R*.90,y+ro+.0130*k);K.add(m.steel,put(cyl(.0095*k,Math.abs(zb)-.004,14),0,0,0,PI/2),0,ya,(zb-.006)/2-.002);K.add(m.dark,put(Slice.solid([[-.020*k,-.004],[-.012*k,.010*k],[.012*k,.010*k],[.020*k,-.004],[0,-.0125*k]],.0016,-.0016),0,0,0),0,ya,zc+.0085*k);this.bolt(K,0,ya,zc+.0130*k,.0085*k,.006,m.steel);
      // two springs pulling the shoes back in, and one across the bottom
      for(const[s,mt]of[[1,m.blue],[-1,m.green]]){const q=1.02,rr=Rs-.005-deep*.52,x=s*Math.cos(q*.62)*rr,yy=Math.sin(q*.62)*rr,a=[s*.006*k,ya-.001,zc+.0125*k],b=[x,yy,zc+.0065*k],at=u=>[0,1,2].map(i=>lerp(a[i],b[i],u));K.add(m.steel,pipe([a,at(.26)],.0014,5));this.coil(K,mt,at(.24),at(.82),.0050*k,.0013,9);K.add(m.steel,pipe([at(.80),b,[b[0],b[1],zc]],.0014,5))}
      const yy=yB-.012*k;this.coil(K,m.steel,[-.030*k,yy,zc+.0075*k],[.030*k,yy,zc+.0075*k],.0044*k,.0012,10);
      // the star wheel you turn to take up the slack
      const xb=Math.sqrt(Math.max(0,(Rs-deep*.55)**2-yB*yB));this.along(K,m.steel,[[-xb,0],[-xb,.0062*k],[xb*.1,.0062*k],[xb*.1,.0045*k],[xb,.0045*k],[xb,0]],yB,zc,14);{const p=[],N=18;for(let i=0;i<N*2;i++){const a=i/N/2*TAU,q=(i%2?.0145:.0110)*k;p.push([Math.cos(a)*q,Math.sin(a)*q])}K.add(m.raw,put(Slice.solid(p,.0028*k,-.0028*k),0,0,0,0,PI/2),xb*.16,yB,zc)}
      // the strut the parking brake pushes on
      const ys=y-ro-.0125*k,xt=Math.sqrt(Math.max(0,(Rs-deep*.80)**2-ys*ys));K.add(m.dark,chunk(xt*2,.0105*k,.0032,.001),0,ys,zc-.0065*k);this.coil(K,m.red,[-xt*.98,ys,zc-.0065*k],[-xt*.76,ys,zc-.0065*k],.0072*k,.0012,4)},g);
    for(const s of[1,-1]){const q=this.bit(K=>{const p=[[s*L*.36,0],[s*L*.36,r-.0003],[s*L*.88,r-.0003],[s*L*.88,.0045*k],[s*L*.62,.0045*k],[s*L*.62,0]];this.back(K,m.raw,p,y,z,m.raw,20);this.back(K,m.rubber,[[s*L*.20,r-.0004],[s*L*.36,r-.0004],[s*L*.36,0],[s*L*.31,0],[s*L*.28,r*.62]],y,z,m.rubber,20);K.add(m.steel,put(cyl(.0036*k,Math.max(.01,xs-L*.55),8),0,0,0,0,0,PI/2),s*(xs+L*.62)/2,y,z);this.along(K,m.rubber,[[s*L*.94,ro-.001],[s*L*1.06,ro+.0008],[s*L*1.16,.0060*k],[s*L*1.24,.0072*k],[s*L*1.32,.0038*k],[s*L*1.24,.0038*k]],y,z,16)},g);C.cyl.push([s,q])}
    const f=this.bit(K=>{this.back(K,m.fluid,[[-1,0],[-1,r-.0004],[1,r-.0004],[1,0]],0,0,m.fluid,18)},g);f.position.set(0,y,z-.0003);this.bit(K=>this.coil(K,m.steel,[-L*.20,y,z],[L*.20,y,z],r*.62,.0009,5),g);C.port=[0,y,zb-.014];
    this.bit(K=>{K.add(m.brass,put(cyl(.0080,.013,6),0,0,0,PI/2),0,y,zb-.010);K.add(m.steel,put(cyl(.0036,.014,8),0,0,0,PI/2),.014*k,y+.006,zb-.010)},g);
    C.press=u=>{const s=.0026*u;f.scale.x=L*.21+s;for(const[w,q]of C.cyl)q.position.x=w*s;for(const[w,S]of C.shoes){S.rotation.z=-w*s/(y+R*.80);S.position.x=w*s*.55}}}
  /* a big one that runs on air. The can turns an S, and the S wedges the shoes apart */
  scam(C,y,yB,k,zb){const{m}=this,{g,R,zc,wide}=C,z1=zc+wide*.40;C.port=[.10*k,R+.085,zb-.10];const S=this.bit(K=>{const p=[],q=[];for(let i=0;i<=16;i++){const a=i/16*2.5,r=(.0085+.0125*Math.pow(i/16,.9))*k;p.push([Math.cos(a+.35)*r,Math.sin(a+.35)*r]);q.push([-Math.cos(a+.35)*r,-Math.sin(a+.35)*r])}K.add(m.raw,Slice.solid([...p,...q],wide*.36,-wide*.36));K.add(m.dark,put(cyl(.0125*k,.012,16),0,0,0,PI/2),0,0,wide*.38);K.add(m.steel,put(cyl(.0135*k,Math.abs(zb-zc)+.10,16),0,0,0,PI/2),0,0,(zb-zc)/2-.05);K.add(m.iron,put(chunk(.026*k,.150*k,.020,.005),0,0,0,0,0,-.9),.056*k,.036*k,zb-zc-.075)},g);S.position.set(0,y,zc);
    this.bit(K=>{for(const s of[1,-1])K.add(m.steel,put(cyl(.0150*k,.010,16),0,0,0,PI/2),s*.016*k,yB,z1);K.add(m.dark,chunk(.064*k,.030*k,.008,.004),0,yB,z1-.006);const yy=y-.040*k;for(const z of[wide*.10,-wide*.16])this.coil(K,m.steel,[-.050*k,yy,zc+z],[.050*k,yy,zc+z],.0078*k,.0019,12);for(const s of[1,-1])K.add(m.steel,put(cyl(.0055*k,wide*.6,10),0,0,0,PI/2),s*.053*k,yy,zc);
      // the can
      const x=.10*k,yc=R+.060,z=zb-.078;K.add(m.black,put(cyl(.070,.052,28),0,0,0,0,0,PI/2),x,yc,z);K.add(m.black,put(cyl(.070,.070,28,.056),0,0,0,0,0,-PI/2),x+.060,yc,z);K.add(m.steel,put(cyl(.0740,.012,28),0,0,0,0,0,PI/2),x+.024,yc,z);K.add(m.steel,put(cyl(.0075,.095,10),0,0,0,0,0,PI/2),x-.060,yc-.004,z);K.add(m.iron,chunk(.020,.11,.050,.006),x-.030,yc-.050,z)},g);
    C.press=u=>{S.rotation.z=.10+.30*u;for(const[w,Q]of C.shoes)Q.rotation.z=-w*.0032*u/(y-yB)}}

  /* ---------- the pedal, and what helps your foot ----------
     It all lies along x: your foot, the firewall, whatever does the helping, and then two pistons in a row, one for each end of the truck */
  pedal(){const{m,d,Rm}=this,B=d.boost,y=this.yP=Rm+.225,g=this.ped=new T.Group(),near=B==='none'?.050:.078,pv=[-.082,near];g.position.set(-.050,y,.015);this.root.add(g);this.pv=pv;
    // the firewall and the bracket the pedal hangs from
    this.bit(K=>{K.add(m.wall,chunk(.0055,.250,.200,.002),0,-.004,0);K.add(m.wall,chunk(.010,.012,.200,.003),0,.123,0);for(const z of[.028,-.028])K.add(m.dark,put(Slice.solid([[0,-.030],[0,near+.040],[pv[0]-.018,near+.030],[pv[0]-.018,near-.014],[pv[0]+.012,near-.018],[-.030,-.030]],.0016,-.0016),0,0,z));K.add(m.steel,put(cyl(.0062,.070,10),0,0,0,PI/2),pv[0],pv[1],0);for(const s of[1,-1])this.bolt(K,pv[0],pv[1],s*.036,.0092,.006);for(const[a,b]of[[.105,.080],[.105,-.080],[-.105,.080],[-.105,-.080]])K.add(m.steel,put(cyl(.0065,.005,6),0,0,0,0,0,PI/2),-.005,a,b)},g);
    this.arm=this.bit(K=>{const l=[[0,0],0,0,0,[-.060,-.214]],L=Slice.curve(l[0],[.016,-.10],[-.004,-.150],l[4],14);K.add(m.black,put(Slice.solid([...Slice.off(L,u=>.0085-.0025*u),...Slice.off(L,u=>-.0085+.0025*u).reverse()],.0055,-.0055),0,0,0));K.add(m.dark,put(cyl(.0125,.044,14),0,0,0,PI/2));K.add(m.dark,put(cyl(.0085,.018,12),0,0,0,PI/2),0,-near,0);
      const t=-.42;K.add(m.black,put(chunk(.0060,.052,.082,.002),0,0,0,0,0,t),-.066,-.222,0);K.add(m.rubber,put(chunk(.0090,.056,.086,.003),0,0,0,0,0,t),-.0725,-.2195,0);for(let i=0;i<5;i++)K.add(m.black,put(chunk(.0030,.0035,.074,.001),0,0,0,0,0,t),-.0778+(i-2)*.0044,-.2172+(i-2)*.0098,0)},g);this.arm.position.set(...pv,0);
    this.rod=this.bit(K=>{K.add(m.steel,put(cyl(.0050,.082,10),0,0,0,0,0,PI/2),pv[0]+.041,0,0);K.add(m.steel,chunk(.018,.017,.022,.003),pv[0]+.004,0,0)},g);
    this.moves=[];let x0=.003;
    if(B==='vacuum'){const R=.118,x1=.108;this.bit(K=>{const w=.0028,o=[[.003,.020],[.003,.060],[.010,.066],[.022,R-.010],[.036,R-.002],[.050,R],[.056,R+.005],[.062,R+.005],[.066,R-.001],[.084,R-.010],[.100,.060],[x1,.046],[x1,.018]],i=o.map(([x,r],j)=>[x+(j<6?w:j>8?-w:0),r-(j>3&&j<10?w*1.2:w*.6)]).reverse();i[0][1]=.018;i.at(-1)[1]=.020;this.back(K,m.can,[...o,...i],0,0,m.cut,44);
        // where the motor sucks on it
        K.add(m.rubber,put(cyl(.011,.012,12),0,0,0,0,0,PI/2),.100,.074,-.030);K.add(m.black,put(cyl(.0075,.022,10),0,0,0,0,0,PI/2),.112,.074,-.030);K.add(m.rubber,pipe(smoothly_([[.120,.074,-.030],[.150,.078,-.032],[.176,.104,-.044],[.186,.142,-.062],[.190,.170,-.095]]),.0088,9))},g);
      this.moves.push([1,this.bit(K=>{this.back(K,m.rubber,[[.0400,R-.0040],[.0550,R-.0010],[.0560,R-.0030],[.0432,R-.0065],[.0350,R*.80],[.0320,R*.80],[.0350,R-.0060]],0,0,m.rubber,44);this.back(K,m.raw,[[.0350,.022],[.0350,R*.82],[.0372,R*.82],[.0372,.022]],0,0,m.raw,44);this.back(K,m.back,[[.008,.010],[.008,.018],[.030,.018],[.030,.024],[.046,.024],[.046,.010]],0,0,m.back,24);K.add(m.steel,put(cyl(.0058,.080,10),0,0,0,0,0,PI/2),.070,0,0)},g)]);
      const s=this.spr=this.bit(K=>{const l=[];for(let i=0;i<=5*11;i++){const u=i/55,a=u*5*TAU,r=lerp(.062,.036,u);l.push([u,Math.sin(a)*r,Math.cos(a)*r])}const q=pipe(l.map(([u,a,b])=>[u*.066,a,b]),.0021,5);K.add(m.steel,q)},g);s.position.x=.038;this.squash=[s,.038,.104,.066];x0=x1}
    else if(B==='hydro'){this.bit(K=>{this.back(K,m.back,[[.003,.013],[.003,.036],[.012,.040],[.018,.034],[.098,.034],[.104,.040],[.114,.040],[.114,.013]],0,0,m.cut,24);K.add(m.back,chunk(.070,.030,.050,.006),.058,.036,-.018);K.add(m.can,put(cyl(.0265,.074,20),0,0,0,0,0,PI/2),.064,-.062,-.012);K.add(m.can,put(cyl(.0265,.012,20,.016),0,0,0,0,0,-PI/2),.107,-.062,-.012);K.add(m.back,chunk(.024,.034,.030,.004),.036,-.040,-.012);
        for(const[x,q]of[[.038,0],[.064,1],[.088,2]]){K.add(m.steel,put(cyl(.0085,.012,6),0,0,0),x,.058,-.018);K.add(m.rubber,pipe(smoothly_([[x,.062,-.018],[x+.004,.092,-.022],[x+.024,.122+q*.006,-.040],[x+.044,.150,-.070],[x+.050,.168,-.100]]),q===1?.0082:.0065,8))}},g);
      this.moves.push([1,this.bit(K=>{this.back(K,m.raw,[[.008,0],[.008,.0125],[.046,.0125],[.046,.0095],[.054,.0095],[.054,.0125],[.082,.0125],[.082,0]],0,0,m.raw,18);K.add(m.steel,put(cyl(.0055,.040,10),0,0,0,0,0,PI/2),.098,0,0)},g)]);this.moves.push([0,this.bit(K=>this.back(K,m.fluid,[[.083,0],[.083,.0124],[.098,.0124],[.098,0]],0,0,m.fluid,16),g)]);x0=.114}
    if(B==='air')this.treadle(g);else this.master(g,x0);this.xm=x0}
  /* two pistons in one bore. If one end of the truck springs a leak, the other one still works */
  master(g,x0){const{m}=this,L=.168,r=.0128,ro=.0205,X=x=>x0+x;this.bit(K=>{this.back(K,m.iron,[[X(0),r],[X(0),.034],[X(.008),.034],[X(.010),ro],[X(L-.004),ro],[X(L),ro-.004],[X(L),0],[X(L-.010),0],[X(L-.010),r]],0,0,m.cut,24);
        // the jug on top, and the two holes it feeds through
        for(const x of[.050,.116])K.add(m.iron,put(cyl(.0105,.018,12),0,0,0),X(x),ro+.005,-.004)},g);
    this.bit(K=>{K.add(m.milk,chunk(.128,.038,.052,.008),X(.083),ro+.034,-.004)},g);this.bit(K=>{K.add(m.fluid,chunk(.119,.021,.043,.005),X(.083),ro+.028,-.004);for(const x of[.050,.116]){K.add(m.black,put(cyl(.0175,.012,18),0,0,0),X(x),ro+.0600,-.004);for(let i=0;i<9;i++){const q=i/9*TAU;K.add(m.black,chunk(.0030,.011,.0030,.0006),X(x)+Math.cos(q)*.0178,ro+.0600,-.004+Math.sin(q)*.0178)}}},g);
    // each piston, with a cup on the front of it and a spring ahead of that
    const one=(x,k)=>this.moves.push([k,this.bit(K=>{this.back(K,m.raw,[[X(x),0],[X(x),r-.0004],[X(x+.006),r-.0004],[X(x+.006),.0085],[X(x+.022),.0085],[X(x+.022),r-.0004],[X(x+.028),r-.0004],[X(x+.028),0]],0,0,m.raw,18);this.back(K,m.rubber,[[X(x+.0285),0],[X(x+.0285),r-.0003],[X(x+.0345),r-.0003],[X(x+.0325),r*.6],[X(x+.0325),0]],0,0,m.rubber,18)},g)]);one(.006,1);one(.078,.52);this.ch=[];
    for(const[a,b,k]of[[.0405,.078,0],[.1125,L-.010,1]]){const f=this.bit(K=>this.back(K,m.fluid,[[0,0],[0,r-.0004],[1,r-.0004],[1,0]],0,0,m.fluid,18),g);this.ch.push([f,X(a),X(b),k]);const s=this.bit(K=>{const l=[];for(let i=0;i<=40;i++){const q=i/40*4.5*TAU;l.push([i/40*(b-a),Math.sin(q)*.0074,Math.cos(q)*.0074])}K.add(m.steel,pipe(l,.0011,4))},g);this.springs.push([s,X(a),X(b),b-a,k])}
    this.ports=[[X(.066),-ro,.004],[X(.138),-ro,.004]];this.bit(K=>{for(const[x,y,z]of this.ports){K.add(m.brass,put(cyl(.0078,.011,6),0,0,0),x,y-.004,z)}},g)}
  /* with air there's nothing to push. The pedal's a valve, and the tank does the work */
  treadle(g){const{m}=this;this.bit(K=>{this.back(K,m.back,[[.003,.014],[.003,.046],[.012,.046],[.018,.038],[.060,.038],[.064,.044],[.076,.044],[.080,.038],[.118,.034],[.122,.026],[.122,0],[.112,0],[.112,.014]],0,0,m.cut,26);for(const x of[.044,.098])K.add(m.brass,put(cyl(.0095,.014,6),0,0,0),x,-.040,.004)},g);this.moves.push([1,this.bit(K=>{this.back(K,m.raw,[[.006,0],[.006,.0135],[.030,.0135],[.030,.007],[.052,.007],[.052,.0135],[.060,.0135],[.060,.007],[.088,.007],[.088,.0135],[.096,.0135],[.096,0]],0,0,m.raw,18)},g)]);this.ports=[[.044,-.046,.004],[.098,-.046,.004]]}

  /* ---------- the stand it's all on ---------- */
  stand(){const{m,xf,xr,ground:G,yP,Rm}=this,W=.040,z=-.170,y0=G+.030;this.bit(K=>{const a=xf-.035,b=xr+.035;for(const zz of[z,.110])K.add(m.stand,chunk(b-a+.10,W*.8,W,.004),(a+b)/2,y0,zz);for(const x of[a,b,0])K.add(m.stand,chunk(W,W*.7,.110-z,.004),x,y0,(z+.110)/2);for(const x of[a-.035,b+.035])for(const zz of[z,.110]){K.add(m.dark,chunk(.030,.010,.030,.002),x,y0-.018,zz);K.add(m.rubber,put(cyl(.0145,.014,14),0,0,0,PI/2),x,G+.0145,zz)}
      for(const x of[xf,xr]){K.add(m.stand,chunk(W,-G+.020,W,.004),x,G/2+.012,z);K.add(m.stand,chunk(.095,.095,.012,.003),x,0,z+.022);for(const[p,q]of[[1,1],[1,-1],[-1,1],[-1,-1]])this.bolt(K,x+p*.036,q*.036,z+.031,.0068,.007);K.add(m.stand,put(Slice.solid([[0,0],[.085,0],[0,.115]],.003,-.003),0,0,0),x+W/2,y0+.014,z);K.add(m.stand,put(Slice.solid([[0,0],[-.085,0],[0,.115]],.003,-.003),0,0,0),x-W/2,y0+.014,z)}
      const x=this.ped.position.x,top=yP-.115;K.add(m.stand,chunk(W,top-G-.03,W,.004),x,(top+G+.03)/2,z+.04);K.add(m.stand,chunk(W,W,.150,.004),x,top-.012,-.055);K.add(m.stand,chunk(.075,.008,.170,.002),x,top+.006,.010);
      if(this.d.boost==='air'){// the tank, and a gauge so you know
        const y=G+.030+.095,r=.072,l=.40;K.add(m.can,put(cyl(r,l,30),0,0,0,0,0,PI/2),0,y,-.045);for(const s of[1,-1]){K.add(m.can,put(cyl(r,.030,30,r*.72),0,0,0,0,0,-s*PI/2),s*(l/2+.015),y,-.045);K.add(m.steel,put(cyl(r+.0022,.022,30),0,0,0,0,0,PI/2),s*l*.30,y,-.045)}K.add(m.brass,put(cyl(.0065,.020,8),0,0,0),.05,y-r-.006,-.045);K.add(m.raw,put(cyl(.024,.012,22),0,0,0,PI/2),-.05,y+.010,-.045+r+.008);K.add(m.black,chunk(.0022,.018,.002,.0004),-.046,y+.015,-.045+r+.0152)}})}

  /* ---------- the lines ----------
     The front ones go straight there. The back one goes through a valve first, and that's where you decide how much gets through */
  plumb(){const{m,xf,xr,ped,Rm,d}=this,p=ped.position,air=d.boost==='air',at=q=>[q[0]+p.x,q[1]+p.y,q[2]+p.z],[A,B]=this.ports.map(at),zb=-.118,yl=Rm+.090,rr=air?.0046:.0034,spot=C=>{const G=C.cal,q=C.port,a=G?G.rotation.z:0;return[C.g.position.x+C.way*(q[0]*Math.cos(a)-q[1]*Math.sin(a)),q[0]*Math.sin(a)+q[1]*Math.cos(a),q[2]]},drop=(C,x)=>{const s=spot(C);return{s,e:[x,Math.max(yl-.020,s[1]+.050),zb-.010]}},F=drop(this.f,xf+(this.f.cal?.085:.010)),R=drop(this.r,xr+(this.r.cal?-.085:.010));this.drops=[F,R];
    const vx=B[0]+.030,vy=yl+.010,vz=-.020;this.valve=[vx,vy,vz];
    this.bit(K=>{K.add(m.linef,pipe(smoothly_([A,[A[0],A[1]-.030,A[2]],[A[0]-.012,yl+.018,-.010],[A[0]-.060,yl+.004,-.060],[xf*.55,yl+.004,zb+.014],[F.e[0]+.030,yl+.004,zb+.004],[F.e[0]+.004,F.e[1]+.026,zb],F.e]),rr,7));
      K.add(m.linef,pipe(smoothly_([B,[B[0],B[1]-.022,B[2]],[B[0]+.004,vy+.040,vz+.006],[vx-.012,vy+.030,vz],[vx-.012,vy+.010,vz]]),rr,7));K.add(m.liner,pipe(smoothly_([[vx+.022,vy,vz],[vx+.045,vy-.002,vz-.010],[lerp(vx,xr,.55),yl,zb+.020],[R.e[0]+(R.e[0]<vx+.09?.02:-.030),yl+.002,zb+.004],[R.e[0]-.004,R.e[1]+.026,zb],R.e]),rr,7));
      // nuts, clips, and where the hard line turns into hose
      for(const q of[A,B])K.add(m.steel,put(cyl(.0060,.012,6),0,0,0),q[0],q[1]-.010,q[2]);for(const{e}of[F,R]){K.add(m.steel,chunk(.030,.004,.034,.001),e[0],e[1]-.002,e[2]);K.add(m.brass,cyl(.0072,.016,6),e[0],e[1]+.004,e[2])}
      K.add(m.stand,chunk(.012,.030,.150,.003),F.e[0]+.020,F.e[1]-.014,zb-.045);K.add(m.stand,chunk(.012,.030,.150,.003),R.e[0]+.020,R.e[1]-.014,zb-.045);for(const e of[F.e,R.e])K.add(m.stand,chunk(.030,Math.max(.03,e[1]+.02),.030,.003),e[0]+.020,(e[1]-.02)/2,-.150);
      // the valve, and the bracket it's on
      K.add(m.brass,chunk(.044,.028,.030,.004),vx,vy,vz);K.add(m.brass,put(cyl(.0085,.012,6),0,0,0,0,0,PI/2),vx+.026,vy,vz);K.add(m.brass,put(cyl(.0085,.010,6),0,0,0),vx-.012,vy+.017,vz);K.add(m.stand,bar([vx,vy-.010,vz-.012],[p.x+.004,vy-.010,-.060],.018,.010))});
    this.knob=this.bit(K=>{K.add(m.black,put(cyl(.0165,.014,18),0,0,0,PI/2));for(let i=0;i<12;i++){const q=i/12*TAU;K.add(m.black,put(chunk(.003,.0045,.013,.0006),0,0,0,0,0,q),Math.cos(q)*.0165,Math.sin(q)*.0165,0)}K.add(m.raw,chunk(.0026,.0125,.0014,.0004),0,.0085,.0076)});this.knob.position.set(vx,vy,vz+.024);this.knob.rotation.z=-(d.bal-.65)*4.2;
    // hoses have to bend, because the wheels go up and down
    this.bit(K=>{const mt=d.line==='steel'?m.braid:m.rubber;for(const{s,e}of[F,R]){const h=e[1]-s[1],o=e===F.e?1:-1,l=smoothly_([e,[e[0]+o*.002,e[1]-.022,e[2]],[lerp(e[0],s[0],.25)+o*.018,s[1]+h*.30,lerp(e[2],s[2],.35)-.012],[lerp(e[0],s[0],.7)+o*.012,s[1]-.004,lerp(e[2],s[2],.75)-.016],s]);K.add(mt,pipe(l,air?.0078:.0056,8));if(d.line==='steel')for(let i=2;i<l.length-1;i+=1)K.add(m.steel,put(cyl(.0060,.0012,8),0,0,0),...l[i]);K.add(m.steel,cyl(.0072,.014,8),e[0],e[1]-.012,e[2])}})}

  /* ---------- smoke ---------- */
  puffer(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(.6,'rgba(255,255,255,.3)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=this.mist=new T.CanvasTexture(c),I=this.smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,color:'#c9c6bf',transparent:true,opacity:.30,depthWrite:false}),60);I.frustumCulled=false;I.count=0;I.renderOrder=4;this.root.add(I)}
  puff(k,n=1){const C=this[k],R=this.R[k];for(let i=0;i<n;i++){const a=C.e.kind==='drum'?Math.random()*TAU:PI/2+(Math.random()-.35)*.9;this.puffs.push({p:[C.g.position.x+Math.cos(a)*R*.95,Math.sin(a)*R*.95,C.zc+(Math.random()-.5)*.03],t:-Math.random()*.1,s:.6+.8*Math.random(),v:[(Math.random()-.5)*.05,.14+.12*Math.random(),(Math.random()-.5)*.04]})}if(this.puffs.length>60)this.puffs.splice(0,this.puffs.length-60)}
  drift(dt){const I=this.smoke;if(!this.puffs.length&&!I.count)return;const M=this.M_??=new T.Matrix4(),P=V3(),Z=V3(),cam=App.cam?.quaternion||(this.Q_??=new T.Quaternion());this.puffs=this.puffs.filter(p=>(p.t+=dt)<1.9);this.puffs.forEach((p,i)=>{for(let j=0;j<3;j++)p.p[j]+=p.v[j]*dt;const u=clamp(p.t/1.9,0,1),s=.052*p.s*(1+2.4*u)*Math.min(1,u*8)*Math.min(1,(1-u)*2.2);M.compose(P.set(...p.p),cam,Z.setScalar(Math.max(1e-4,s)));I.setMatrixAt(i,M)});I.count=this.puffs.length;I.instanceMatrix.needsUpdate=true}

  /* ---------- moving ---------- */
  pose(){const u=this.k,{m}=this;this.f.press(u);this.r.press(u);this.f.turn.rotation.z=-this.th.f;this.r.turn.rotation.z=-this.th.r;
    const x=.0125*u;this.arm.rotation.z=x/Math.max(.03,this.pv[1]);this.rod.position.x=x;for(const[k,g]of this.moves||[])g.position.x=x*k;if(this.squash){const[s,a,b,l]=this.squash;s.position.x=a+x;s.scale.x=(b-a-x)/l}
    for(const[f,a,b,k]of this.ch||[]){const l=a+x*(k?.52:1),r=b+(k?0:x*.52);f.position.x=l;f.scale.x=r-l}for(const[s,a,b,l,k]of this.springs){const p=a+x*(k?.52:1),q=b+(k?0:x*.52);s.position.x=p;s.scale.x=(q-p)/l}
    // the lines light up with how hard they're being pushed on
    m.linef.emissiveIntensity=.85*u;m.liner.emissiveIntensity=.85*u*Math.pow(this.d.bal,1.6);m.fluid.emissiveIntensity=1+1.5*u;
    // iron starts to glow around 900 fahrenheit. Dull red first, then cherry, then orange. What it was painted by the light goes away as it makes its own
    for(const k of['f','r']){const v=clamp((this.t[k]-490)/420,0,1.2);if(v===this.was_?.[k])continue;(this.was_??={})[k]=v;for(const n of['hot','face']){const q=m[n+k],c=q.userData.cold??=q.color.clone();q.color.copy(c).lerp(BrakeCut.INK??=new T.Color('#2b1713'),Math.min(1,v*7));q.emissive.setRGB(Math.min(1,v*2.6)*(.34+.66*Math.min(1,v)),.30*v*v+.012*Math.min(1,v*4),.045*v*v*v);q.emissiveIntensity=1.15}}}
  step(dt){dt=Math.min(.05,dt);this.k+=(this.want-this.k)*(1-Math.exp(-dt*(this.want>this.k?11:7)));if(Math.abs(this.want-this.k)<.002)this.k=this.want;for(const k of['f','r']){const go=this.go[k];this.w[k]+=(go-this.w[k])*(1-Math.exp(-dt*(Math.abs(go)<Math.abs(this.w[k])?9:3)));this.th[k]+=this.w[k]*dt}this.pose();this.drift(dt)}

  /* ---------- where to look at it from ---------- */
  see(id){const{xf,xr,Rm,R,yP,ground}=this,cor=k=>{const C=this[k],x=C.g.position.x,r=R[k],dr=C.e.kind==='drum';return{at:[x,dr?0:.012,-.035],r:r*.94,w:r*1.02,yaw:(dr?.22:.60)*C.way,pitch:dr?.09:.17}},close=k=>{const C=this[k],x=C.g.position.x,L=C.L;if(!L){const r=C.R;return{at:[x,r*.60,C.zc],r:r*.44,w:r*.64,yaw:.16*C.way,pitch:.12}}const a=PI/2-L.off,q=L.rm+.004;return{at:[x+C.way*Math.cos(a)*q,Math.sin(a)*q,C.zc-.010],r:.047+.007*(L.N-1),w:.060+.009*(L.N-1),yaw:.80*C.way,pitch:.66}},both={at:[(xf+xr)/2,.022,-.03],r:Rm*.92,w:((xr-xf)/2+Math.max(R.f,R.r))*.94,yaw:.05,pitch:.12},all={at:[(xf+xr)/2,(yP+.10-Rm)/2,-.03],r:(yP+.10+Rm)/2+.02,w:(xr-xf)/2+Math.max(R.f,R.r)+.02,yaw:.05,pitch:.11};
    return({front:cor('f'),rear:cor('r'),pads:close('f'),lining:close('r'),pedal:{at:[.020,yP-.030,0],r:.150,w:.205,yaw:.16,pitch:.13},line:{at:[.045,yP-.085,0],r:.15,w:.19,yaw:.12,pitch:.08},both,all})[id]||all}
}
// a pipe with its corners rounded off
const smoothly_=(l,n=5)=>{const c=new T.CatmullRomCurve3(l.map(p=>V3(...p)),false,'centripetal');return c.getPoints((l.length-1)*n).map(p=>[p.x,p.y,p.z])};

/* what shows through the wheels: the same size they'd be on the stand, and painted if you painted them. i: which axle. s: which side. x: where the wheel bolts on. False if this truck stops some other way */
const truckBrake=(K,m,o,i,s,x)=>{if(!Brake.open(o))return false;const d=Brake.tidy(o.stops,o),front=i<o.axles.length/2,e=front?d.f:d.r,R=e.size/2*IN,turn=(r,w,n)=>put(cyl(r,w,n),0,0,0,0,0,PI/2),coat=d.coat&&(m.stops??=std(AXPAINT[d.coat][0],.62));
  if(e.kind==='drum'){const w=Math.max(.040,e.wide*IN);K.add(coat||m.frame,turn(R+.009,w,20),x-s*(w/2-.006),0,0);K.add(m.frame,turn(R+.015,.011,20),x-s*(w-.008),0,0);K.add(m.steel,turn(.052,.016,12),x+s*.010,0,0);return true}
  const th=ROTORS[e.rotor].thick*IN,xr=x-s*.022,U=CALIPERS[e.cal],q=front?PI-.42:.42,r=R-.016,k=U.even?1.15:e.cal==='twin'?1.1:.92;K.add(m.steel,turn(R,th,24),xr,0,0);K.add(m.frame,turn(Math.max(.050,R-.064),.036,16),xr+s*.012,0,0);K.add(coat||(U.even?m.rim:m.dark),put(chunk(.078+th*.6,.120*k,.054,.012),0,0,0,-q),xr,Math.sin(q)*r,Math.cos(q)*r);if(!U.even)K.add(coat||m.dark,put(cyl(.032*k,.040,12),0,0,0,0,0,PI/2),xr-s*.052,Math.sin(q)*(r-.008),Math.cos(q)*(r-.008));return true};
// hot enough to see. A ring just outside the rotor, only there while it's glowing. s: which side of the truck
const glowing=(v,o,i,s,t)=>{const k=clamp((t-470)/420,0,1);if(!k){if(v.ember)v.ember.visible=false;return}if(!v.ember){const d=Brake.tidy(o.stops,o),e=i<o.axles.length/2?d.f:d.r,R=e.size/2*IN,g=raw(new T.RingGeometry(e.kind==='drum'?R*.80:R*.58,R*1.004,30,1));v.ember=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));v.ember.renderOrder=2;v.ember.rotation.y=PI/2;v.ember.position.x=v.disc+s*(e.kind==='drum'?.009:-.003);v.hub.add(v.ember)}v.ember.visible=true;v.ember.material.color.setRGB(.22+.70*k,.015+.19*k*k,.010+.02*k*k);v.ember.material.opacity=Math.min(.96,k*4)};
