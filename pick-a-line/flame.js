/* What a campfire looks like. The wood lies where it was put and chars from the end that's in the fire, the coals breathe, and the flames stand on whatever's
   actually burning, as tall as the heat says. How it burns is ember.js. Everything here only draws what that worked out. */
"use strict";
const Flame={
  N:26,S:90,M:40,
  // soft cards that face you but stay upright: the flame, the smoke and the glow are all these
  quad(n){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('a',a);g.setAttribute('b',b);g.instanceCount=0;return{g,a,b}},
  // open country slides everything it draws back toward zero, so where a card is has to go through modelMatrix like anything else, or it's drawn miles off
  card(q,vs,fs,u){const m=new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,uniforms:u,vertexShader:vs,fragmentShader:`${fs}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,o);}`}),o=new T.Mesh(q.g,m);o.frustumCulled=false;return o},
  NOISE:'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}',
  // one shared clock, so they all move on the same time
  U:{t:{value:0},lean:{value:null}},
  flames(){const q=this.quad(this.N),u={t:this.U.t,lean:this.U.lean,soot:{value:0}};const o=this.card(q,`attribute vec4 a,b;uniform vec3 lean;uniform float t;varying vec2 q;varying vec4 v;void main(){q=position.xy;v=b;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float y=position.y;
vec3 w=(modelMatrix*vec4(a.xyz,1.)).xyz+r*position.x*b.x+vec3(0.,y*b.y,0.)+lean*y*y*b.y+r*sin(t*2.3+a.w*7.+y*3.)*b.x*.18*y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `uniform float t,soot;varying vec2 q;varying vec4 v;${this.NOISE}void main(){float y=q.y,s=v.w,up=t*(2.6+.5*fract(s*.37));
float n1=ns(vec2(q.x*1.7+s,y*2.6-up)),n2=ns(vec2(q.x*4.1-s*2.,y*5.5-up*1.9)),n3=ns(vec2(q.x*9.+s,y*11.-up*3.3));
float x=q.x+(n1-.5)*1.15*(y+.15)+(n2-.5)*.45*y;
float wid=pow(max(0.,1.-y),.62)*smoothstep(-.02,.2,y+.04);
float body=1.-smoothstep(.34,1.,abs(x)/max(wid,.001));
float tear=smoothstep(y*.92-.34,y*.92+.06,n1*.45+n2*.38+n3*.17-.06);
float heat=body*tear*(1.-smoothstep(.72,1.,y));
float core=heat*(1.-smoothstep(.05,.62,y))*(1.-smoothstep(.1,.75,abs(x)));
vec3 c=mix(vec3(.55,.045,.004),vec3(1.,.27,.018),smoothstep(.08,.55,heat));c=mix(c,vec3(1.,.56,.09),smoothstep(.45,.95,heat)*(1.-y*.6));c=mix(c,vec3(1.,.86,.46),smoothstep(.45,.95,core));
c=mix(c,vec3(.12,.05,.03),soot*smoothstep(.3,.9,y));
float a=clamp(heat*1.5,0.,1.)*v.z,o=a*(.58+.2*soot);c*=1.02+.55*core;`,u);o.renderOrder=6;return{...q,o,u}},
  /* it catches the sun coming through the trees (sunup.js) */smoke(){const q=this.quad(this.M),u={t:this.U.t,dim:{value:1},air:{value:AIR},...Sunup.G};const o=this.card(q,`${Lens.SEEN}uniform vec4 beam;attribute vec4 a,b;varying vec2 q;varying vec4 v;varying vec3 su;void main(){su=vec3(0.);vec3 w=(modelMatrix*vec4(a.xyz,1.)).xyz;if(beam.w>.02){float s=max(dot(normalize(w-cameraPosition),air[0].xyz),0.);su=beam.rgb*beam.w*sunny(w)*hill(w.xz)*(.25+1.3*s*s*s*s);}q=vec2(position.x,position.y*2.-1.);v=b;vec4 c=viewMatrix*vec4(w,1.);float s=sin(a.w),k=cos(a.w);c.xy+=mat2(k,s,-s,k)*q*b.x;gl_Position=projectionMatrix*c;}`,
      `uniform float dim;varying vec2 q;varying vec4 v;varying vec3 su;${this.NOISE}void main(){float d=length(q)+(ns(q*2.3+v.w)-.5)*.75+(ns(q*5.-v.w)-.5)*.3;if(d>1.)discard;float a=smoothstep(1.,.2,d)*v.y,o=a;vec3 c=mix(vec3(.19,.17,.155),vec3(.62,.62,.61),v.z)*dim+su*(.35+.65*v.z);`,u);o.renderOrder=5;return{...q,o,u}},
  glow(){const q=this.quad(1),u={t:this.U.t};const o=this.card(q,`attribute vec4 a,b;varying vec2 q;varying vec4 v;void main(){q=vec2(position.x,position.y*2.-1.);v=b;vec4 c=modelViewMatrix*vec4(a.xyz,1.);c.xy+=q*b.x;c.z+=.35;gl_Position=projectionMatrix*c;}`,
      `varying vec2 q;varying vec4 v;void main(){float d=length(q);float a=pow(max(0.,1.-d),2.4)*v.y,o=0.;vec3 c=vec3(1.,.36,.075);`,u);o.renderOrder=7;return{...q,o,u}},
  sparks(){const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(this.S*3),3),c=new T.BufferAttribute(new Float32Array(this.S*3),3);p.setUsage(T.DynamicDrawUsage);c.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p);g.setAttribute('color',c);
    const o=new T.Points(g,new T.PointsMaterial({size:.022,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}));o.frustumCulled=false;o.renderOrder=8;return{g,p,c,o,l:Array.from({length:this.S},()=>({t:0,life:0,x:0,y:-99,z:0,vx:0,vy:0,vz:0})),n:0,owe:0}},
  // wood and coals are lit like everything else, and give off their own where they're burning
  hot(name){const m=matte('#ffffff',{vertexColors:true,roughness:.92,side:T.DoubleSide}),heat={value:0},t=this.U.t;m.userData.heat=heat;m.onBeforeCompile=s=>{s.uniforms.uHeat=heat;s.uniforms.uT=t;
      s.vertexShader='attribute float gl;varying float vGl;varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=gl;\n#ifdef USE_INSTANCING\nvAt=(instanceMatrix*vec4(position,1.)).xyz;\n#else\nvAt=position;\n#endif');
      s.fragmentShader='uniform float uHeat,uT;varying float vGl;varying vec3 vAt;\n'+this.NOISE+'\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n{float n=ns(vAt.xz*46.+vec2(vAt.y*37.,0.)),b=ns(vAt.xz*13.+vec2(uT*.55,-uT*.4)),h=vGl*uHeat*smoothstep(.42,.88,n*.62+b*.55);totalEmissiveRadiance+=mix(vec3(.4,.012,.0),vec3(1.15,.26,.018),smoothstep(.45,1.1,h*(.55+.8*b)))*h*1.15;}')};
    m.customProgramCacheKey=()=>'ember';return m},

  make(scene,C){const V={scene,C,g:new T.Group(),bits:new Map(),t:0,puff:0},W=App.world,y=W.ground(C.x,C.z);V.g.position.set(C.x,y,C.z);scene.add(V.g);V.y=y;
    V.wood=this.hot();V.ember=this.hot();V.f=this.flames();V.sm=this.smoke();V.gw=this.glow();V.sp=this.sparks();for(const q of[V.f,V.sm,V.gw,V.sp])scene.add(q.o);
    // the bed of coals
    const cg=Grain.coal(3);cg.deleteAttribute('uv');cg.computeVertexNormals();cg.setAttribute('gl',new T.Float32BufferAttribute(new Float32Array(cg.attributes.position.count).fill(1),1));V.coals=new T.InstancedMesh(cg,V.ember,54);V.coals.count=0;V.coals.frustumCulled=false;V.g.add(V.coals);
    {const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();for(let i=0;i<54;i++){const a=i*2.399,r=.022*Math.sqrt(i+.5)*(1+.2*h2(i,1)),s=.028+.035*h2(i,2)*(1-i/90),x=Math.cos(a)*r,z=Math.sin(a)*r;V.coals.setMatrixAt(i,M.compose(V3(x,this.lie(C,x,z,y)+.034+s*.2+.022*Math.max(0,1-r/.16),z),Q.setFromEuler(E.set(h2(i,3)*.8,h2(i,4)*6,h2(i,5)*.8)),V3(s*(.8+.8*h2(i,6)),s*.75,s)))}}
    return V},
  // the ground inside the ring, relative to the middle of it
  lie(C,x,z,y){return App.world.ground(C.x+x,C.z+z)-y},
  free(V){if(!V)return;V.g.removeFromParent();V.g.traverse(o=>{o.geometry?.dispose?.()});V.coals.dispose?.();for(const q of[V.f,V.sm,V.gw,V.sp]){q.o.removeFromParent();q.o.geometry.dispose();q.o.material.dispose()}V.wood.dispose();V.ember.dispose()},

  /* the ground it's on: spoil around a scraped pit, the black patch under a fire, and the ash in the middle of it */
  floor(V){const C=V.C,H=C.H,ash=Math.min(1,H.ash*9),used=C.used?1:0,key=`${C.pit}|${used}|${ash.toFixed(1)}`;if(V.floorKey===key)return;V.floorKey=key;if(V.ground){V.ground.removeFromParent();V.ground.geometry.dispose()}V.ground=null;if(!C.pit&&!used&&ash<.05)return;
    const S=Grain.soup(),hue=Grain.hue(),n=18,soil=hue.soil,scorch=Grain.tone(hue.char,1.05),pale=hue.ashDk,y=V.y,at=(a,r,up)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;return[x,this.lie(C,x,z,y)+up,z]},
      disc=(r,up,mid,edge,wob,k)=>{for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,ra=r*(1+wob*(h2(i%n,k)-.5)),rb=r*(1+wob*(h2((i+1)%n,k)-.5)),p=at(a,ra,up),q=at(b,rb,up),p2=at(a,ra*.55,up+.004),q2=at(b,rb*.55,up+.004),m=at(0,0,up+.012);S.tri(m,q2,p2,mid,Grain.tone(mid,.9+.2*h2(i,k,2)),Grain.tone(mid,.9+.2*h2(i,k,3)));S.tri(p2,q2,q,mid,mid,edge);S.tri(p2,q,p,mid,edge,edge)}};
    if(C.pit){disc(.56,.012,soil,Grain.tone(hue.soilLt,.9),.16,1);for(let i=0;i<26;i++){const a=i/26*TAU+h2(i,5)*.2,r=.57+.08*h2(i,6),c=at(a,r,0),s=.035+.04*h2(i,7),top=[c[0],c[1]+s*.85,c[2]],ring=[0,1,2,3].map(k=>{const b=k/4*TAU+a;return[c[0]+Math.cos(b)*s*1.7,c[1]+.004,c[2]+Math.sin(b)*s*1.7]});for(let k=0;k<4;k++)S.tri(ring[k],top,ring[(k+1)%4],Grain.tone(hue.soilLt,.75+.45*h2(i,k,8)))}}
    if(used){disc(.33,.016,Grain.tone(scorch,1.5),C.pit?soil:Grain.tone(hue.soil,.95),.5,2);disc(.24,.024,scorch,Grain.tone(scorch,1.5),.45,4)}
    if(ash>.05)disc(.07+.11*ash,.03,Grain.tone(hue.ash,.45),Grain.tone(pale,.35),.55,3);
    const g=S.geo();g.computeVertexNormals();const m=this.flat??=matte('#ffffff',{vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});V.ground=new T.Mesh(g,m);V.ground.receiveShadow=true;V.g.add(V.ground)},

  /* the ring. Black up the side that faces the fire, as much as it's been through */
  rocks(V){const C=V.C,key=C.rocks.map(r=>`${r.x.toFixed(2)},${r.z.toFixed(2)},${Math.round((r.soot||0)*8)},${r.broke||0},${(r.drop||0).toFixed(2)}`).join(';');if(V.rockKey===key)return;V.rockKey=key;if(V.ring){V.ring.removeFromParent();V.ring.geometry.dispose()}V.ring=null;if(!C.rocks.length)return;
    const l=C.rocks.map(r=>{const g=Wood.geo(r);const soot=r.soot||0;g.rotateY(r.yaw||0);g.translate(r.x-C.x,0,r.z-C.z);
        if(soot>.02){const P=g.attributes.position,c=g.attributes.color,k=Grain.hue().char;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),d=Math.hypot(x,z),dr=Math.hypot(r.x-C.x,r.z-C.z),in_=clamp((dr-d)/r.r*.9+.35,0,1),f=clamp(soot*1.5*in_*(.75+.5*h2(i*.31,r.s)),0,.94);c.setXYZ(i,lerp(c.getX(i),k[0],f),lerp(c.getY(i),k[1],f),lerp(c.getZ(i),k[2],f))}}
        g.translate(0,(r.y??V.y)-V.y+r.r*.24+(r.drop||0),0);return g});
    V.ring=Wood.mesh(l);if(V.ring)V.g.add(V.ring)},

  /* ---------- the wood ---------- */
  // a long one gets broken over your knee before it goes on
  fit:p=>p.k==='limb'&&p.L>.55?{...p,L:.55}:p,
  // where one goes when it's put on: tinder in the middle, sticks leaned in over it, the big stuff crossed around the outside
  pose(p,H){const K=Ember.K[p.k],n=H.P.filter(q=>q!==p&&q.pose&&Ember.K[q.k].tier===K.tier).length,r=(i)=>h2(p.s,i,n);
    if(K.tier===0)return p.pose=[(r(1)-.5)*.15,.004*n%.05,(r(2)-.5)*.15,r(3)*TAU,0];
    if(p.k==='brush'||p.k==='slash')return p.pose=[(r(1)-.5)*.1,.1+.03*(n%3),(r(2)-.5)*.1,r(3)*TAU,(r(4)-.5)*.2];
    if(p.k==='round'){const a=n*2.3+1;return p.pose=[Math.cos(a)*.17,p.d*.45,Math.sin(a)*.17,-a,.04]}
    if(K.tier===1||p.k==='limb'&&n<5){const a=n*2.399+r(1)*.5,L=this.fit(p).L||.25,tilt=K.tier===1?.62+.2*r(2):.45+.2*r(2),h=Math.cos(tilt)*L/2,base=K.tier===1?.0:.02;return p.pose=[Math.cos(a)*h*.75,base+Math.sin(tilt)*L*.42,Math.sin(a)*h*.75,Math.atan2(-Math.cos(a),-Math.sin(a)),tilt]}
    // crossed, two one way and two the other, climbing
    const m=n%4,course=(n/2|0),o=(m&1?1:-1)*(.1+.02*r(1)),turn=course&1?PI/2:0;return p.pose=[turn?(r(2)-.5)*.05:o,.035+course*.055,turn?o:(r(2)-.5)*.05,turn+(r(3)-.5)*.25+(m>1?PI:0),(r(4)-.5)*.1]},
  // its shape, with every corner knowing how far it is from the end that's in the fire
  bit(V,p){const g=Wood.geo(this.fit(p));for(const k in g.attributes)if(k!=='position'&&k!=='color')g.deleteAttribute(k);g.computeVertexNormals();const P=g.attributes.position;g.computeBoundingBox();const b=g.boundingBox,len=Math.max(.02,b.max.z-b.min.z),f=new Float32Array(P.count),small=Ember.K[p.k].tier===0;for(let i=0;i<P.count;i++)f[i]=small?h2(i/3|0,p.s):clamp((b.max.z-P.getZ(i))/len,0,1);
      g.setAttribute('gl',new T.Float32BufferAttribute(new Float32Array(P.count),1));const m=new T.Mesh(g,V.wood);m.castShadow=false;m.receiveShadow=true;const o={m,f,base:g.attributes.color.array.slice(),key:''};V.g.add(m);return o},
  char(o,p){const burnt=1-p.m/p.m0,on=p.a>0?clamp(p.a/(p.A||p.a),0,1):0,c=Math.max(burnt,on*.55,p.scorch||0),key=`${Math.round(c*14)}|${p.a>0?p.fl?2:1:0}`;if(o.key===key)return;o.key=key;p.scorch=c;
    const g=o.m.geometry,C=g.attributes.color,G=g.attributes.gl,hue=Grain.hue(),k=hue.char,ash=hue.ash,hi=hue.charHi;for(let i=0;i<C.count;i++){const t=(i/3|0),f=o.f[i]+(h2(t,p.s,3)-.5)*.22,black=clamp((c*2.3-f*1.25)*1.6,0,1),white=smooth(.55,.95,c)*(h2(t,p.s,5)<.45?.8:.1)*black,ck=h2(t,p.s,7)<.2?hi:k,q=i*3;
        for(let j=0;j<3;j++){let v=lerp(o.base[q+j],ck[j],black);v=lerp(v,ash[j],white);C.array[q+j]=v}G.array[i]=p.a>0?black*(p.fl?1:.75):black*.25*(c>.3?1:0)}C.needsUpdate=G.needsUpdate=true},
  fuel(V,dt){const H=V.C.H,seen=new Set(),y=V.y;for(const p of H.P){seen.add(p);let o=V.bits.get(p);if(!o){o=this.bit(V,p);V.bits.set(p,o);if(!p.pose)this.pose(p,H);o.fall=p.fresh?.14:0;delete p.fresh}
      const[x,py,z,yaw,tilt]=p.pose,left=clamp(p.m/p.m0,0,1),sag=1-left,thick=Ember.K[p.k].sv?.35+.65*left:Math.sqrt(.2+.8*left),long=1-.3*sag*sag;o.fall=Math.max(0,o.fall-dt*(.5+o.fall*6));
      const m=o.m,t=tilt*(1-.7*sag),lift=py*(1-.75*sag*sag);m.position.set(x*(1-.25*sag),this.lie(V.C,x,z,y)+lift+(Ember.K[p.k].tier?(p.d||.02)*.45:.004)+o.fall,z*(1-.25*sag));m.rotation.set(-t,yaw,0,'YXZ');m.scale.set(thick,thick,long);this.char(o,p)}
    for(const[p,o]of V.bits)if(!seen.has(p)){o.m.removeFromParent();o.m.geometry.dispose();V.bits.delete(p)}},

  burst(V,n,x=0,y=.15,z=0,up=1){const S=V.sp;for(let i=0;i<n;i++){const s=S.l[S.n=(S.n+1)%this.S],a=Math.random()*TAU,v=.1+.55*Math.random();s.t=0;s.life=.5+1.6*Math.random();s.x=V.C.x+x+(Math.random()-.5)*.1;s.y=V.y+y;s.z=V.C.z+z+(Math.random()-.5)*.1;s.vx=Math.cos(a)*v*.5;s.vz=Math.sin(a)*v*.5;s.vy=(.4+1.3*Math.random())*up}},
  puff(V,n,pale,size=1,x=0,z=0){for(let i=0;i<n;i++)(V.puffs??=[]).push({t:-i*.12,life:3+2.5*Math.random(),x:x+(Math.random()-.5)*.2,y:.15+Math.random()*.15,z:z+(Math.random()-.5)*.2,pale,size:size*(.7+.6*Math.random()),a:.55,r:Math.random()*6});while(V.puffs.length>this.M)V.puffs.shift()},

  /* ---------- every frame ----------
     wind: [x, z] in metres a second. night: 0 midday, 1 dark. Gives back how much light it's throwing */
  update(V,dt,wind,night){const C=V.C,H=C.H,y=V.y,q=Math.min(dt,.05);V.t+=q;const t=this.U.t.value;
    this.floor(V);this.rocks(V);this.fuel(V,q);
    const Q=H.Qf+H.Qg,glow=H.glow,hot=clamp((H.T-250)/550,0,1.1),breath=1+.22*Math.sin(t*2.1+C.x)+.14*Math.sin(t*5.3)+1.2*H.blow;
    V.wood.userData.heat.value=clamp(Math.max(glow*1.1,Q>100?.85:0,hot*.7)+H.blow*.5,0,1.6)*(H.wet>.1?.1:1);V.ember.userData.heat.value=clamp((glow*1.5+hot*.75)*breath,0,1.7)*(H.wet>.05?.05:1)*Math.exp(-H.dirt*.7);
    V.coals.count=H.coal>.003?Math.min(54,Math.ceil(8+H.coal*95)):0;
    // the flames: a tongue or two on every piece that's alight, and one big one over the middle of it
    const F=V.f,a=F.a.array,b=F.b.array;let n=0;const put=(x,py,z,w,h,k,s)=>{if(n>=this.N)return;a[n*4]=C.x+x;a[n*4+1]=y+py;a[n*4+2]=C.z+z;a[n*4+3]=s;b[n*4]=w;b[n*4+1]=h;b[n*4+2]=k;b[n*4+3]=s;n++};
    const size=Q>60?H.tall:0;V.size=(V.size||0)+(size-(V.size||0))*(1-Math.exp(-q*3.5));const tall=V.size;
    if(tall>.03){const wob=k=>.84+.16*Math.sin(t*(5.1+k)+k*2.7)*Math.sin(t*(2.3+k*.7)+k);
      put(0,.035,0,.05+tall*.17+H.wide*.13,tall*1.12*wob(1),.95,1.3);if(tall>.25){put(-.06,.03,.03,.05+tall*.15,tall*.72*wob(2),.85,5.1);put(.065,.03,-.04,.05+tall*.14,tall*.66*wob(3),.85,9.7)}
      const lit=H.P.filter(p=>p.a>0&&p.fl&&p.pose).sort((p,q)=>q.q-p.q),each=Math.max(1,lit.length?this.N-n:1);let i=0;
      for(const p of lit){if(n>=this.N)break;const share=clamp(p.q/Math.max(Q,1),0,1),[x,py,z,yaw,tilt]=p.pose,k=Ember.K[p.k].tier,L=p.L||.1,sx=Math.sin(yaw),sz=Math.cos(yaw),m=k?Math.min(3,1+(p.a/(p.A||1)*2|0)):1,h=clamp(tall*(.2+.75*Math.pow(share,.35))*(.45+.9*h2(p.s,5)),.04,tall*.9);
        for(let j=0;j<m&&n<this.N;j++,i++){const u=(.34-j*.3)*L*(k?1:.3);put((x+sx*u*Math.cos(tilt))*.72,Math.max(.01,py-Math.sin(tilt)*u+(p.d||.02)*.4),(z+sz*u*Math.cos(tilt))*.72,.018+h*.14+(p.d||.02)*.5,h*wob(i)*(j?.75:1),.55+.35*share,(p.s%17)+j*3.3+i*.7)}}}
    else if(glow>.3&&H.coal>.02){for(let i=0;i<3;i++){const k=smooth(.55,.95,vn(t*.8,i*7,4))*glow;if(k>.02)put((h2(i,2)-.5)*.2,.03,(h2(i,3)-.5)*.2,.025,.07+.05*k,k*.55,i*4.1)}}
    F.g.instanceCount=n;F.a.needsUpdate=F.b.needsUpdate=true;F.u.soot.value=H.soot||0;
    // things that happened
    for(const e of H.ev){if(e[0]==='settle'){this.burst(V,14,0,.16,0);}else if(e[0]==='gone'&&e[2]>0){this.burst(V,9)}else if(e[0]==='whoomp'){this.burst(V,40,0,.2,0,1.9);this.puff(V,5,0,1.5);V.flash=1}else if(e[0]==='steam'&&e[1]>.02){this.puff(V,10,1,1.3)}}
    // sparks: a few all the time, more out of wet wood and pitch, a shower when something shifts
    const S=V.sp;S.owe+=q*(Q>200?Math.min(14,1+Q/5000+H.spit*900):glow>.4?.25:0)*(1+H.blow*8);while(S.owe>=1){S.owe--;this.burst(V,1,(Math.random()-.5)*.14,.08+Math.random()*(tall*.5),(Math.random()-.5)*.14,.8)}
    const P=S.p.array,K=S.c.array;for(let i=0;i<this.S;i++){const s=S.l[i];if(s.t<s.life){s.t+=q;const drag=Math.exp(-q*1.1);s.vx=(s.vx-wind[0])*drag+wind[0]+(Math.random()-.5)*3*q;s.vz=(s.vz-wind[1])*drag+wind[1]+(Math.random()-.5)*3*q;s.vy=s.vy*drag+(Q>200?.9:.1)*q*(1-s.t/s.life)-.25*q;s.x+=s.vx*q;s.y+=s.vy*q;s.z+=s.vz*q}const u=s.t<s.life?1-s.t/s.life:0,f=u*(.7+.5*Math.sin(s.t*31+i));P[i*3]=s.x;P[i*3+1]=u?s.y:-999;P[i*3+2]=s.z;K[i*3]=2.6*f;K[i*3+1]=1.15*f*u;K[i*3+2]=.25*f*u*u}S.p.needsUpdate=S.c.needsUpdate=true;
    // smoke, leaning with the wind. Steam is white
    const thick=clamp(H.smoke*.34+H.steam*380+(H.coal>.01&&Q<200&&H.T>150?.12:0),0,3);V.puff+=q*thick*3.2;const white=clamp(H.steam*500/(thick+.01),0,1);while(V.puff>=1){V.puff--;const p={t:0,life:3.5+2.5*Math.random(),x:(Math.random()-.5)*.1,y:.12+tall*.75,z:(Math.random()-.5)*.1,pale:white,size:.8+.5*Math.random(),a:clamp(.12+thick*.2,0,.5),r:Math.random()*6};(V.puffs??=[]).push(p);if(V.puffs.length>this.M)V.puffs.shift()}
    const M=V.sm,A=M.a.array,B=M.b.array;let m=0;V.puffs=(V.puffs||[]).filter(p=>(p.t+=q)<p.life);for(const p of V.puffs){if(p.t<0)continue;const u=p.t/p.life;p.x+=(wind[0]*.55*Math.min(1,p.t*.7)+Math.sin(t*.9+p.r*5)*.06)*q;p.z+=(wind[1]*.55*Math.min(1,p.t*.7)+Math.cos(t*.8+p.r*3)*.06)*q;p.y+=(.75-.3*u)*q;
      A[m*4]=C.x+p.x;A[m*4+1]=y+p.y;A[m*4+2]=C.z+p.z;A[m*4+3]=p.r+p.t*.25;B[m*4]=(.07+.55*u)*p.size;B[m*4+1]=p.a*smooth(0,.12,u)*(1-u);B[m*4+2]=p.pale;B[m*4+3]=p.r*3;m++}M.g.instanceCount=m;M.a.needsUpdate=M.b.needsUpdate=true;M.u.dim.value=lerp(1,.32,night)+Math.min(.45,Q/90000)*night;
    // what it throws on everything else
    V.flash=Math.max(0,(V.flash||0)-q*1.6);const flick=.84+.1*Math.sin(t*9.1+C.x)*Math.sin(t*3.7)+.08*Math.sin(t*17.3)+.1*(vn(t*7,C.z,2)-.5),power=(Math.pow(Math.min(30000,Q)/12000,.55)+Math.min(1,glow*H.coal*3)*.22+V.flash*2.5)*flick;
    const gw=V.gw;gw.a.array.set([C.x,y+.18+tall*.35,C.z,0]);gw.b.array.set([.45+tall*1.3,Math.min(.55,power*.3)*(.12+.88*night),0,0]);gw.g.instanceCount=power>.02?1:0;gw.a.needsUpdate=gw.b.needsUpdate=true;
    V.power=power;return power}
};
