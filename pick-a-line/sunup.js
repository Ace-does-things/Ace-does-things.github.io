/* Light worth stopping for: the sun coming up through fog, rays off the ridges and down through the trees, a rainbow when it rains with the sun out.
   Every bit of it's faked, and none of it's a filter. Real sunbeams mean walking through the air for every dot on the screen, and this does about none of that. What it does instead:
     the fog       is the same haze there's always been, turned up and set down in the low ground, so it costs nothing. Climb out of it and you're looking down on it
     the rays      over the mountains are one fan around the sun. The skyline between you and it gets measured a little at a time, and a ray comes through wherever it dips
     the shafts    in the woods are thin cards that run straight at the sun. Every spot on one of them gets the same dot of the shadow picture the game already has, so a few looks at each one says where the sun comes through a gap
     the sun       moves. Pick Sunrise and it starts out just behind whatever hill is in its way, and by the time it's morning the fog's burned off
   Dust and smoke look up that same sun (trail.js, smoke.js, flame.js), and wet grass glints in it (grassMat, art.js). All of it hangs on Settings, Graphics, Sun rays. */
"use strict";
SKIES.mist={name:'Low fog',t:.34,sun:'#ffe3bd',key:.96,over:'#b3bccb',under:'#8b8074',fill:1.12,top:'#6f8fb0',mid:'#c0b7bd',haze:'#c4c3c9',glow:'#ffd9a6',dens:9,fall:3.2,cover:.56,cl:'#fbe0c2',cd:'#a5a3b3',ev:1.2,low:1};
SKIES.shower={name:'Sun shower',t:.5,sun:'#ffe6bd',key:.80,over:'#94a7b8',under:'#80796a',fill:1.05,top:'#4d6276',mid:'#8399a9',haze:'#a2b0b8',glow:'#efd6a6',dens:3.2,fall:1.1,cover:.30,cl:'#ead9bd',cd:'#5d6b7b',ev:1.2,wet:.7,rain:.55};
const Sunup=(()=>{
// how much there is to see at each hour, and under each sky
const HOUR={dawn:1,morning:.6,midday:.10,evening:.62,dusk:.9,night:0},SKY={clear:.5,mist:1,after:.8,shower:.75,smoke:.7,fog:.45,mud:.35};
// the sun's pictures, shared by everything that asks whether it's in the sun. Lens has its own set
const G={sunDepth:{value:Lens.blank()},rigDepth:{value:Lens.blank()},sunAt:{value:new T.Matrix4()},gsun:{value:null},gtree:{value:null},big:{value:0},/* what color the light in the air is, and how much of it there is */beam:{value:new T.Vector4()}};
const v3=()=>({value:new T.Vector3()}),RAD=PI/180;
const lit=(g,vs,fs,u,order)=>{const m=new T.Mesh(g,new T.ShaderMaterial({name:'sunup',transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:u,vertexShader:vs,fragmentShader:fs}));m.frustumCulled=false;m.renderOrder=order;return m};
const GRAIN='float grain(){return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}\n';

/* ---------- rays over the ridge ----------
   rings of corners around the sun, out to FAN[last] radians. It stands REACH_ metres off, so trees and hills closer than that are dark in front of it and the mountains behind wash out in it */
const N=96,FAN=[0,.02,.05,.09,.145,.22,.32,.46,.66],REACH_=130;
const web=(rings,n)=>{const at=[],ix=[];rings.forEach((r,k)=>{for(let i=0;i<=n;i++){const a=i/n*TAU;at.push(Math.cos(a),Math.sin(a),r);if(k&&i<n){const b=(k-1)*(n+1)+i,c=k*(n+1)+i;ix.push(b,c,b+1,b+1,c,c+1)}}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(ix);return g};
const AROUND=`uniform vec4 air[34];uniform vec3 to;vec4 around(vec3 q,float far){vec3 x=normalize(cross(vec3(0.,1.,0.),to)),y=cross(to,x);vec3 d=to*cos(q.z)+(x*q.x+y*q.y)*sin(q.z);return projectionMatrix*viewMatrix*vec4(cameraPosition+d*far,1.);}`;
const makeFan=()=>{const g=web(FAN,N);g.setAttribute('k',new T.BufferAttribute(new Float32Array(FAN.length*(N+1)),1).setUsage(T.DynamicDrawUsage));
  return lit(g,AROUND+`attribute float k;varying float a;void main(){a=k;gl_Position=around(position,${REACH_.toFixed(1)});}`,`precision highp float;uniform vec4 beam;varying float a;${GRAIN}void main(){gl_FragColor=vec4(beam.rgb*a+grain(),0.);}`,{air:{value:AIR},to:v3(),beam:{value:new T.Vector4()}},46)};
/* ---------- the rainbow ---------- 42 degrees around the spot straight across from the sun, red on the outside, and a faint one outside of that the other way around */
const makeBow=()=>{const C=[[.0,.0,.0],[.30,.10,.42],[.12,.22,.62],[.10,.50,.38],[.55,.56,.10],[.72,.36,.06],[.62,.08,.06],[0,0,0]],r=[],c=[];C.forEach((v,i)=>{r.push((39.6+i*.52)*RAD);c.push(v)});[...C].reverse().forEach((v,i)=>{r.push((50+i*.7)*RAD);c.push(v.map(x=>x*.30))});const g=web(r,96),l=[];for(const v of c)for(let i=0;i<=96;i++)l.push(...v);g.setAttribute('hue',new T.Float32BufferAttribute(l,3));
  return lit(g,AROUND+'attribute vec3 hue;varying vec3 c;void main(){c=hue;gl_Position=around(position,170.);}',`precision highp float;uniform float k;varying vec3 c;${GRAIN}void main(){gl_FragColor=vec4(c*k+grain(),0.);}`,{air:{value:AIR},to:v3(),k:{value:0}},46)};

/* ---------- shafts through the trees ----------
   The cards stand on a grid laid out the way the sun looks at the ground, CELL metres to a square, around the rig. The grid's pinned to a spot on the land, so they stay where they are when you drive by.
   One only shows if the sun gets down it and doesn't get down what's around it. Out in a meadow that's none of them */
const NX=18,NY=9,CELL=2.1,STEPS=9,makeShafts=()=>{const p=[],ix=[],at=[];for(let i=0;i<=STEPS;i++){p.push(-1,i/STEPS,0,1,i/STEPS,0);if(i<STEPS){const o=i*2;ix.push(o,o+1,o+2,o+2,o+1,o+3)}}for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)at.push(i-NX/2,j-NY/2);
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(at),2));g.instanceCount=NX*NY;
  return lit(g,Lens.SEEN+`uniform vec3 X,Y,Z,pin;uniform vec4 mid,dust,beam;attribute vec2 at;varying vec4 c;varying float side;
float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gap(vec3 p){return texture(sunDepth,vec3(p.xy,p.z-.0006));}
void main(){c=vec4(0.);side=position.x;gl_Position=vec4(2.,2.,2.,1.);
vec2 id=floor(mid.xy)+at,n=mod(id+mid.zw,512.),o=(id+.5+.8*(vec2(h(n),h(n+7.7))-.5))*${CELL.toFixed(2)};float r=h(n+3.1);
vec2 rim=abs((id+.5-mid.xy)/vec2(${(NX/2).toFixed(1)},${(NY/2).toFixed(1)}));float a=smoothstep(1.,.72,max(rim.x,rim.y));if(a<=0.)return;
float t=dot(cameraPosition-pin,Z)+mix(-24.,52.,position.y);vec3 w=pin+X*o.x+Y*o.y+Z*t,v=w-cameraPosition;
// one that's right on top of you is only a glare
vec3 off=cross(Z,v);float near=length(off);a*=smoothstep(.9,3.4,near)*smoothstep(0.,.16,position.y)*smoothstep(1.,.55,position.y);if(a<=.001)return;
vec3 q=(sunAt*vec4(w,1.)).xyz,ex=(sunAt*vec4(X,0.)).xyz,ey=(sunAt*vec4(Y,0.)).xyz;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)>.49||q.z>1.||q.z<0.)return;
float in_=.25*(gap(q+ex*.13)+gap(q-ex*.13)+gap(q+ey*.13)+gap(q-ey*.13));if(in_<=.02)return;
float by=.125*(gap(q+ex*.8)+gap(q-ex*.8)+gap(q+ey*.8)+gap(q-ey*.8)+gap(q+(ex+ey)*1.1)+gap(q-(ex+ey)*1.1)+gap(q+(ex-ey)*1.1)+gap(q-(ex-ey)*1.1));
float s=max(dot(v/length(v),Z),0.),d=distance(w,dust.xyz);a*=hill(w.xz)*in_*(1.-.92*by*by)*(.42+1.1*s*s*s)*(1.25-.8*r)*(1.+dust.w*exp(-d*d*.045));
a*=.86+.14*sin(air[7].x*(.25+.3*r)+r*40.);if(a<.004)return;
w+=off/near*position.x*(.16+.42*r*r)*(1.+.012*max(0.,t));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);c=vec4(beam.rgb*beam.w*a,1.);}`,
`precision highp float;varying vec4 c;varying float side;${GRAIN}void main(){float a=1.-side*side;gl_FragColor=vec4(c.rgb*a*a+grain(),0.);}`,{air:{value:AIR},...G,beam:{value:new T.Vector4()},X:v3(),Y:v3(),Z:v3(),pin:v3(),mid:{value:new T.Vector4()},dust:{value:new T.Vector4()}},45)};

const S_=65,WIDE=1.25,at_=V3();
const O={on:true,G,trail:null,L:null,line:new Float32Array(S_),next:0,power:0,rise:null,
  leave(){this.trail=this.L=this.sky=this.lowOf=this.rise=this.baking=null;this.first={};for(const m of[this.fan,this.bow,this.shafts])m?.removeFromParent();G.gsun.value=G.gtree.value=null},
  move(tr){this.trail=tr;this.pinned=false;this.next=0;this.fan??=makeFan();this.bow??=makeBow();this.shafts??=makeShafts();for(const m of[this.fan,this.bow,this.shafts]){m.removeFromParent();tr.scene.add(m);m.visible=true}this.fresh=3},

  /* ---------- the skyline ----------
     How high the land stands, in degrees, every degree and a quarter for 40 degrees either side of the sun. A few of them get done each frame. The painted mountains only have to be measured once */
  high(tr,x,z){const w=tr.w;if(w.big){if(w.wide?.i1>w.wide?.i0&&Math.hypot(x-tr.mid[0],z-tr.mid[2])>950)return w.wide.at(x,z);return w.far.at(x,z,at_)}return Math.max(Math.abs(x),Math.abs(z))>HALF?-1e3:w.ground(x,z)},
  rings(tr){const s=tr.sky;if(this.sky===s)return this.ring;this.sky=s;const B=this.ring=new Float32Array(288).fill(-9);for(const m of s.children){if(!m.material?.vertexColors||!m.geometry?.attributes.position)continue;const p=m.geometry.attributes.position.array;for(let i=0;i<p.length;i+=3){const k=Math.floor((Math.atan2(p[i],p[i+2])/TAU+1)*288)%288,e=Math.atan2(p[i+1],Math.hypot(p[i],p[i+2]))/RAD;if(e>B[k])B[k]=e}}const c=B.slice();for(let i=0;i<288;i++)if(c[i]<0)B[i]=Math.max(c[(i+1)%288],c[(i+287)%288]);return B},
  look(tr,c,az){let e=-6;const s=Math.sin(az),k=Math.cos(az),bare=/red|granite|snow|yard/.test(tr.w.map);for(let d=30;d<(tr.w.big?2600:210);d*=1.11){const x=c.x+s*d,z=c.z+k*d,y=this.high(tr,x,z)+(bare?0:2+9*h2(Math.round(x/5),Math.round(z/5)));const v=(y-c.y)/d;if(v>e)e=v}e=Math.atan(e)/RAD;const B=this.rings(tr);return Math.max(e,B[Math.floor((az/TAU+2)*288)%288])},
  survey(tr,c,n){const az=Math.atan2(SUN.x,SUN.z);for(;n>0;n--){const i=this.next;this.line[i]=this.look(tr,c,az+(i-32)*WIDE*RAD);this.next=(i+1)%S_}},
  sky_(a){const u=clamp(a/WIDE+32,0,S_-1.001),i=u|0;return lerp(this.line[i],this.line[i+1],u-i)},
  // how bright each corner of the fan is
  weave(t,dt){const el=Math.asin(SUN.y)/RAD,up=el-this.line[32],K=this.fan.geometry.attributes.k,k=K.array,X=this.cross??=new Float32Array(N),ce=Math.max(.4,Math.cos(el*RAD)),hid=up<0,g=(up<0?smooth(-10,-.4,up):lerp(1,.30,smooth(1,17,up)))*this.power;
    // how far out along each one you get before it crosses the skyline. Behind a hill that's where it comes out over the top, and out in the open it's where it goes in
    for(let i=0;i<N;i++){const a=i/N*TAU,ca=Math.cos(a)/ce,sa=Math.sin(a);let q=0;for(;q<30;q+=.75)if((el+sa*q>this.sky_(-ca*q))===hid)break;X[i]=q}
    const e=this.fresh>0?1:1-Math.exp(-dt*3);
    for(let i=0;i<=N;i++){const j=i%N,a=j/N*TAU,ca=Math.cos(a),sa=Math.sin(a);let b=0;for(let o=-6;o<=6;o++)b+=X[(j+o+N)%N];const dip=clamp((b/13-X[j])*.22,-.5,.5),n=vn(ca*3.4+9+t*.010,sa*3.4+9,3)*.55+vn(ca*8.5+20,sa*8.5+20+t*.022,4)*.45,st=clamp(.40+dip*1.3+(n-.5)*1.1,0,1.2);
      for(let r=0;r<FAN.length;r++){const q=FAN[r]/RAD,over=el+sa*q-this.sky_(-ca/ce*q),show=hid?smooth(-.3,1.6,over):over>0?1:.62,f=FAN[r]/.66,o=r*(N+1)+i,v=r===FAN.length-1?0:g*show*(1-f)*(1-f)*(r<2?.45:.20+.86*st*st);k[o]+=(v-k[o])*e}}
    K.needsUpdate=true;return g},

  /* ---------- the sun coming up ----------
     Only when you're out on your own. A job's hour is the hour it says. */
  mine(){return App.mode&&!App.job&&!Career.trying&&!(typeof Trek!=='undefined'&&Trek.on)},
  // how much fog there is on a clear morning at a spot: 0 is none, 1 is all of it. Nearly everywhere gets some, and it's never the same two days running. Out in the desert it's one morning in five, and thin. r: the day's roll
  mist(w,x,z,r){if(w.map==='yard'||r>=1)return 0;const A=w.atlas;let dry=w.map==='red'?1:0;if(A){A.clim(x,z);dry=smooth(.35,.65,A.cr)}const a=lerp(1-.55*r,r<.2?.4:0,dry);return a>.08?a:0},
  // what the light's like with that much of it
  foggy(kind,hour,a){const N=lookOf(kind,hour+'.mist');if(a>=1)return N;const P=lookOf(kind,hour+'.clear');for(const k of['sun','over','under','top','mid','haze','glow','cl','cd'])N[k]=blend(P[k],N[k],a);for(const k of['key','fill','ev','dens','fall','cover'])N[k]=lerp(P[k],N[k],a);return N},
  begin(tr,c,first){const L=tr.L;this.rise=null;if(!this.mine()||L.hour!=='dawn'&&!(first&&L.hour==='morning'))return;
    // head out on a clear morning and there's fog lying in the bottoms. Pick Clear once you're out there and you get clear
    const p=App.sim?.ch.x||tr.mid||[0,0,0],luck=first&&L.sky==='clear'&&!(Billow.k>.3)?this.mist(tr.w,p[0],p[2],this.luck??Math.random()):0;if(L.hour==='morning'&&!luck)return;
    const s=this.rise={sky:luck?'mist':L.sky,mist:luck||1,el:L.el,az:L.az,put:0,turn:0,hour:L.hour};if(luck){const N=this.foggy(tr.kind,L.hour,luck);for(const k of['sky','dens','fall','wet'])L[k]=N[k]}
    if(L.hour==='dawn'){this.survey(tr,c,S_);s.el=clamp(this.line[32]-2.6,1.4,11)}this.put(tr,true);s.baked=[L.el,L.az];this.bake(tr)},
  // everything that has to know where the sun is and what color it's gotten to
  put(tr,turn){const s=this.rise,L=tr.L,look=h=>s.sky==='mist'?this.foggy(tr.kind,h,s.mist):lookOf(tr.kind,h+'.'+s.sky),A=look(s.hour),B=look('morning'),t=smooth(7,23,s.el),low=1-smooth(1,8,s.el),D=tr.sky.children[0]?.material.uniforms,hc=(u,h)=>u.value.set(...hexy(h)),wet=AIR[80],white=AIR[81];
    for(const k of['sun','over','under','top','mid','haze','glow','cl','cd'])L[k]=blend(A[k],B[k],t);for(const k of['key','fill','ev','dens','fall','cover'])L[k]=lerp(A[k],B[k],t);L.sun=blend(L.sun,'#ff9a5e',.5*low);L.key*=1-.3*low;L.fill*=1-.16*low;
    // it burns off
    s.off=s.sky==='mist'?smooth(13,30,s.el):0;if(s.sky==='mist')L.dens*=1-.80*s.off;if(turn){L.el=s.el;L.az=s.az}tr.breathe();AIR[80]=wet;AIR[81]=white;this.hue=L.haze;
    if(D){hc(D.top,L.top);hc(D.mid,L.mid);hc(D.cl,L.cl);hc(D.cd,L.cd);hc(D.sc,L.sun);D.cover.value=L.cover;D.ks.value=L.key/4}
    // the painted mountains got their light when they were made, so all they get is a tint
    const l0=this.first??={};if(l0.sky!==tr.sky){l0.sky=tr.sky;l0.c=lin(A.sun).map((v,i)=>v*A.key+lin(A.over)[i]*A.fill)}{const c=lin(L.sun).map((v,i)=>(v*L.key+lin(L.over)[i]*L.fill)/l0.c[i]);for(const m of tr.sky.children)if(m.material?.vertexColors)m.material.color.setRGB(...c)}
    const o=tr.light,{sun,hemi}=o;sun.color.set(L.sun);sun.intensity=L.key;hemi.color.set(L.over);hemi.groundColor.set(L.under);hemi.intensity=L.fill;tr.dull?.();if(tr.smoke?.cards)tr.smoke.light();
    if(turn){o.z.copy(SUN);o.x.set(0,1,0).cross(o.z).normalize();o.y.copy(o.z).cross(o.x);o.A=1e9;SHADE.stale=2}},
  // the shade the hills throw, all at once. Only when the hour changes, and then there's already a wait
  bake(tr){if(tr.w.big){if(tr.farShade)tr.sunOver();else for(const _ of tr.turned());}else{const g=shadeAgain(tr);while(!g.next().done);}this.baking=null},
  dawning(dt,tr){const s=this.rise,L=tr.L;if(!s)return;if(this.hue!==L.haze&&!App.haze)this.put(tr);if(App.mode!=='drive'||s.done)return;
    const d=dt*(s.el<13?.036:.055);s.el+=d;s.az+=d*.55;s.put+=dt;s.turn+=dt;if(s.el>=25){s.done=true;s.turn=9}
    if(s.put>.35){s.put=0;const turn=s.turn>(s.el<8?.9:1.5);if(turn)s.turn=0;this.put(tr,turn)}if(s.el>17)L.hour='morning';
    // the hills' shade is slow to work out, so it runs a step behind, a strip at a time
    if(this.baking){if(this.baking.next().done){this.baking=null}}else if(!tr.shading&&s.el-s.baked[0]>(s.el<13?.9:2)){s.baked=[s.el,s.az];if(tr.farShade)tr.shading=tr.turned(s.baked);else this.baking=tr.w.big?tr.turned():shadeAgain(tr)}},

  // about how high the low ground is around here. It follows you from one valley to the next, slowly
  bottoms(tr,c,dt){if(this.lowOf!==tr){this.lowOf=tr;this.low=null;this.lows=[]}const l=this.lows,n=this.low==null?24:1;for(let q=0;q<n;q++){const i=this.li=((this.li??-1)+1)%24,a=i*2.4,r=(tr.w.big?60+16*i:20+4*i),y=this.high(tr,tr.mid[0]+Math.cos(a)*r,tr.mid[2]+Math.sin(a)*r);l[i]=y<-500?null:y}
    if(this.low==null||!this.li){const s=l.filter(v=>v!=null).sort((a,b)=>a-b);this.want=(s[2]??c.y)+6}this.low=this.low==null?this.want:this.low+(this.want-this.low)*Math.min(1,dt*.25);return this.low},

  tick(tr,cam,dt){const c=cam.position;let first=false;if(this.trail!==tr){this.move(tr);first=true}
    if(this.L!==tr.L){this.L=tr.L;this.baking=null;this.begin(tr,c,first);this.survey(tr,c,S_);this.fresh=3}
    this.dawning(dt,tr);const L=tr.L,off=!AIR[84],org=tr.org,ox=org?.x||0,oz=org?.z||0;
    // fog lies in the low ground, wherever that is around here
    if(SKIES[L.sky]?.low&&!App.haze)AIR[11]=this.bottoms(tr,c,dt);
    G.sunDepth.value=off?Lens.blank():SHADE.depth;G.rigDepth.value=off?Lens.blank():SHADE.rig;G.sunAt.value=tr.light.sun.shadow.matrix;const near=tr.tsun.near;G.gsun.value=tr.tsun.value;G.gtree.value=(near||tr.tsun).value;G.big.value=near?1:0;
    const fresh=this.fresh-->0,want=this.on&&SUN.y>0?(HOUR[L.hour]??0)*(SKY[L.sky]??0)*(this.rise?1-.45*(this.rise.off||0):1)*Billow.sun:0;this.power+=(want-this.power)*(fresh?1:1-Math.exp(-dt));const P=this.power,glow=hexy(blend(L.glow,L.sun,.45));
    G.beam.value.set(...lin(blend(L.glow,L.sun,.5)),P);DEW.value=this.on&&!off?(L.hour==='dawn'?1:L.hour==='morning'?.5:0)*(L.sky==='mist'||L.sky==='clear'?1:0)*(AIR[81]>.2||tr.kind==='red'?0:1)*(this.rise?1-(this.rise.off||0):1):0;
    const e=cam.matrixWorld.elements,face=-(e[8]*SUN.x+e[9]*SUN.y+e[10]*SUN.z),{fan,bow,shafts}=this;
    fan.visible=fresh||P>.02&&face>.35;if(P>.02||fresh){this.survey(tr,c,3);if(fan.visible){const g=this.weave(tr.t||0,dt);if(!fresh&&g<.01)fan.visible=false;const u=fan.material.uniforms;u.to.value.copy(SUN);u.beam.value.set(...glow,1).multiplyScalar(.46)}}
    {const k=this.on&&L.rain&&SUN.y>.02&&SUN.y<.67?clamp((L.key-1)/2.6,0,1):0,u=bow.material.uniforms;u.to.value.copy(SUN).negate();u.k.value=k*.23;bow.visible=fresh||k>.02&&face<.45}
    shafts.visible=fresh||!off&&P>.05&&!App.C.top;if(shafts.visible){const u=shafts.material.uniforms,o=tr.light,p=tr.mid||[c.x,c.y,c.z],pin=u.pin.value;u.X.value.copy(o.x);u.Y.value.copy(o.y);u.Z.value.copy(o.z);
      // pinned to a spot on the land. When you've left it behind it moves up by whole squares, and the count goes with it so nothing changes places
      const px=p[0]-ox,pz=p[2]-oz;if(!this.pinned||this.org!==ox*7+oz||pin.distanceToSquared(at_.set(px,p[1],pz))>9e3){if(!this.pinned||this.org!==ox*7+oz){pin.set(px,p[1],pz);this.di=this.dj=0;this.pinned=true;this.org=ox*7+oz}else{at_.sub(pin);const i=Math.round(at_.dot(o.x)/CELL),j=Math.round(at_.dot(o.y)/CELL),k=at_.dot(o.z);pin.addScaledVector(o.x,i*CELL).addScaledVector(o.y,j*CELL).addScaledVector(o.z,k);this.di+=i;this.dj+=j}}
      at_.set(px,p[1]+3.4,pz).sub(pin);u.mid.value.set(at_.dot(o.x)/CELL,at_.dot(o.y)/CELL,((this.di%512)+512)%512,((this.dj%512)+512)%512);
      let n=0,x=0,y=0,z=0;for(const q of tr.P||[]){const a=(q.a??1)*(1-q.t/q.l);n+=a;x+=q.x*a;y+=q.y*a;z+=q.z*a}if(n>.01)u.dust.value.set(x/n-ox,y/n,z/n-oz,Math.min(2.6,n*.09));else u.dust.value.w=0;u.beam.value.set(...glow,P*.34)}}};
return O})();

/* The same shade bakeShade works out (trail.js), for the small maps, a bit at a time while you drive */
function*shadeAgain(tr){const was=tr.tsun.value,g=bakeShadeBy(tr.w,tr.L);let r;while(!(r=g.next()).done)yield;tr.tsun.value=r.value;was?.dispose()}
