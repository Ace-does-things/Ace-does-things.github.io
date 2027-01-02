/* Under the water. What it's like with the camera below the top of a creek or a lake, or with the water up over the glass of a cab.
   You see as far as the water lets you, and everything past that goes its color. Light comes down in ripples, tires stir up the bottom, and anything with air in it lets go of bubbles.

   The water itself is worked out in the same line of paint that does the haze (sunk, art.js), from sixteen numbers in MURK, so nothing gets drawn twice and it costs nothing with the camera dry.
   Everything in MURK is measured from the camera. Three things get drawn on top of that, and only down there: the top of the water from underneath, the line it makes across the glass, and one pile of little cards for bubbles, silt and specks.
     0: how far over the camera the top of the water is, how it tips (x, z), and where the glass is: 0 dry, 1 right in front of you, 2 the sides of the cab
     1: what color, and how thick      2: how far out the glass is, how strong the ripples are, how fast it gets dark going down, how strong the shafts are      3: the cab: front, back, half its width, how bright the day is */
"use strict";
const Murk=(()=>{
const HEAD='precision highp float;uniform vec4 air[33];\n'+WADE,U={air:{value:AIR},murk:{value:MURK}},paint=(name,vs,fs,order,o={})=>({m:new T.ShaderMaterial({name,transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,uniforms:{...U,...o.u},vertexShader:HEAD+vs,fragmentShader:HEAD+fs,...o.m}),order}),
  show=({m,order},g)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;o.visible=false;return o};

/* ---------- the top of it, from below ----------
   Straight up you see out. Past about fifty degrees over it turns into a mirror of the bottom, which is what real water does, and where one turns into the other moves around with the waves */
const RINGS=[.25,.6,1.1,1.9,3.1,5,8.5,16,42,130],lid=()=>{const n=18,p=[0,0,0],ix=[];RINGS.forEach((r,j)=>{for(let i=0;i<n;i++){const a=(i+(j&1)*.5)/n*TAU;p.push(Math.cos(a)*r,0,Math.sin(a)*r);const k=1+j*n+i,m=1+j*n+(i+1)%n;if(!j)ix.push(0,k,m);else{const q=k-n,s=m-n;j&1?ix.push(q,k,s,s,k,m):ix.push(q,k,m,q,m,s)}}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  return show(paint('murk lid','varying vec3 v;void main(){v=vec3(position.x,skin(position.xz),position.z);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*v,1.);}',`uniform vec3 sky,sun;varying vec3 v;
void main(){float l=length(v);vec3 d=v/l,g=d*glass(d);if(l*l<dot(g,g)||g.y>skin(g.xz))discard;float t=air[7].x;vec2 w=v.xz+cameraPosition.xz;
vec2 n=.13*cos(w*vec2(2.1,2.9)+t*vec2(1.3,-1.1)+1.3*sin(w.yx*1.7+t*.6))+.07*cos(w.yx*vec2(5.3,4.7)+t*vec2(-1.9,1.6));float up=dot(d,normalize(vec3(n.x,1.,n.y))),out_=smoothstep(.55,.74,up),far=1.-exp(-murk[1].w*(l-length(g)));
vec3 q=d*(length(g)+min(l-length(g),2.2)),m=murk[1].rgb*exp(murk[2].z*max(q.y-skin(q.xz),-7.)),c=mix(m*(1.12+.35*net(w*.9,t)*murk[2].y),mix(sky,m,.28),out_);c+=sun*(.5*pow(max(dot(normalize(d+vec3(n.x,0.,n.y)),normalize(vec3(air[0].x,air[0].y*1.33+.45,air[0].z))),0.),70.)+.22*net(w*1.3+n,t)*(.3+.7*out_))*murk[2].y;
gl_FragColor=vec4(mix(c,m,far),max(mix(.97,.80,out_),far));}`,47,{u:{sky:{value:V3()},sun:{value:V3()}}}),g)};

/* ---------- where it crosses the glass ----------
   Water climbs up glass a little where it touches, and that edge bends the light: a pale line with a dark one under it */
const line=()=>{const n=28,p=[],ix=[];for(let i=0;i<=n;i++){p.push(i/n*2-1,-1,0,i/n*2-1,1,0);if(i<n)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  return show(paint('murk line',`varying float s;
// how far over the water a spot on the glass is
float over(vec2 q){vec3 p=vec3((q.x+projectionMatrix[2][0])/projectionMatrix[0][0],(q.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.)*murk[2].x*mat3(viewMatrix);return p.y-skin(p.xz);}
void main(){s=position.y;float x=position.x*1.02,a=over(vec2(x,0.)),k=over(vec2(x,1.))-a,y=-a/(abs(k)<1e-4?1e-4:k);y-=over(vec2(x,y))/(abs(k)<1e-4?1e-4:k);gl_Position=abs(y)>1.3?vec4(2.,2.,2.,1.):vec4(x,y+s*.030,-.999,1.);}`,`uniform vec3 sky;varying float s;
void main(){float top=exp(-pow((s-.10)*6.,2.)),low=exp(-pow((s+.34)*3.6,2.)),a=max(top*.62,low*.42)*smoothstep(1.,.7,abs(s));if(a<.01)discard;gl_FragColor=vec4(mix(murk[1].rgb*.45,mix(sky,vec3(1.),.35),top/(top+low)),a);}`,51,{u:{sky:{value:V3()}},m:{depthTest:false}}),g)};

/* ---------- bubbles, silt and specks ----------
   One pile of cards. at: where it is and how big. k: which kind (0 a speck that just hangs there, 1 a bubble, 2 silt), how much of it there is, and a number all its own */
const SPECKS=44,LIVE=72,ALL=SPECKS+LIVE,bits=()=>{const g=new T.InstancedBufferGeometry(),at=new Float32Array(ALL*4),k=new Float32Array(ALL*3);g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('at',new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage));g.setAttribute('k',new T.InstancedBufferAttribute(k,3).setUsage(T.DynamicDrawUsage));
  for(let i=0;i<SPECKS;i++){at.set([h2(i,1)*6,h2(i,2)*3,h2(i,3)*6,.004+.007*h2(i,4)],i*4);k.set([0,.35+.4*h2(i,5),h2(i,6)],i*3)}g.instanceCount=ALL;
  return show(paint('murk bits',`attribute vec4 at;attribute vec3 k;varying vec2 q;varying vec3 v,h;
void main(){q=position.xy;h=k;v=at.xyz;gl_Position=vec4(2.,2.,2.,1.);float t=air[7].x,b=k.z*6.28;if(k.y<.004)return;if(k.x<.5){vec3 box=vec3(6.,3.,6.),w=at.xyz+vec3(t*.05+.1*sin(t*.4+b),.06*sin(t*.3+b*3.)-t*.012,t*.03+.1*cos(t*.33+b));v=mod(w-cameraPosition,box)-box*.5;}
if(v.y>skin(v.xz)-at.w*.5)return;vec4 p=vec4(mat3(viewMatrix)*v,1.);if(p.z>-.25)return;vec2 c=position.xy;if(k.x<1.5&&k.x>.5)c*=1.+.14*vec2(sin(t*11.+b),-sin(t*11.+b));p.xy+=c*at.w;v+=vec3(c*at.w,0.)*mat3(viewMatrix);h.y*=exp(-murk[1].w*length(v)*.8)*smoothstep(.25,.6,-p.z);gl_Position=projectionMatrix*p;}`,`uniform vec3 sky,dirt;varying vec2 q;varying vec3 v,h;
void main(){float r=length(q);if(r>1.)discard;vec3 g=normalize(v);g*=glass(g);if(g.y>skin(g.xz))discard;vec3 c;float a;
if(h.x<.5){a=1.-r;c=mix(murk[1].rgb,sky,.55);}else if(h.x<1.5){float rim=smoothstep(.55,.92,r)*smoothstep(1.,.95,r),dot_=smoothstep(.34,.16,distance(q,vec2(-.32,.38)));a=max(max(rim*.75,dot_),.10);c=mix(murk[1].rgb*1.3,sky*1.1,max(rim*.7,dot_));}
else{float n=.5+.25*sin(q.x*3.1+h.z*40.)*sin(q.y*3.7-h.z*23.)+.25*sin(q.x*7.3-q.y*5.9+h.z*61.);a=smoothstep(1.,.15,r+.35*(1.-n));c=mix(dirt,murk[1].rgb,.45)*(.85+.25*n);}
a*=h.y;if(a<.004)discard;gl_FragColor=vec4(c,a);}`,48,{u:{sky:{value:V3()},dirt:{value:V3()}}}),g)};

const O={on:0,trail:null,all:null,live:[],next:0,thick:0,hue:null,had:0,puff:0,air_:0,
  off(){MURK[3]=0;this.on=0;if(this.all)for(const m of this.all)m.visible=false;if(this.fall){this.fall.visible=true;this.fall=null}Sound.dunk?.(0)},
  leave(){this.off();this.trail=null;this.live.length=0;if(this.all)for(const m of this.all)m.removeFromParent()},
  /* mixed and ready before you ever get wet, so the first time under isn't a hitch. They draw nothing with the camera dry */
  move(tr){this.trail=tr;this.live.length=0;this.hue=null;this.all??=[lid(),line(),bits()];for(const m of this.all){m.removeFromParent();tr.scene.add(m);m.visible=tr.w.water!=null}this.fresh=2},
  // what the water's like right here: clear and green in a creek, deeper and bluer in a lake, and a flood's mostly dirt
  kind(tr,x,z){const w=tr.w,L=tr.L,f=w.flow?.(x,z,.4,this.fl??=[0,0]),still=f?1-smooth(.05,.35,Math.hypot(f[0],f[1])):1,up=smooth(.08,.55,w.rise||0),silty=tr.kind==='red'?.5:tr.kind==='burn'?.35:0,cold=tr.kind==='snow'||tr.kind==='granite'?.45:0;
    let h=X(X(HUE.teal,HUE.moss,.42),X(HUE.teal,HUE.deep,.38),still);h=X(h,HUE.slate,cold);h=X(h,HUE.khaki,silty);h=X(h,X(HUE.khaki,HUE.umber,.42),up*.9);const s=hexy(L.haze),day=this.day=clamp((.3*s[0]+.59*s[1]+.11*s[2])*1.22,.10,1);
    return[...hexy(h).map(v=>v*day*(1.02-.25*up)),lerp(.27,.20,still)+.72*up+.22*silty+.10*AIR[80]]},
  // let something go. kind 1 a bubble, 2 silt
  let_(kind,x,y,z,s,l,vx=0,vy=0,vz=0){const e=this.live[this.next]??={};this.next=(this.next+1)%LIVE;Object.assign(e,{kind,x,y,z,s,l,t:0,vx,vy,vz,r:Math.random()})},
  // everything that stirs up the bottom or has air in it
  stir(dt,tr,sim,seen){const w=tr.w,rnd=Math.random,at=this.at??=[0,0,0];
    for(const s of sim.cart?[sim,sim.cart]:[sim]){if(seen)for(const q of s.wheels){const R=q.ax.a.wheel.R,x=q.c[0],z=q.c[2],y=q.c[1]-R,L=w.level(x,z);if(!(L>y+.05)||!w.isWater(x,z))continue;const V=q.b.v,v=Math.hypot(V[0],V[2]),slip=Math.min(6,Math.abs(q.slip||0)),go=Math.min(5,v+slip*.8);if(go<.15)continue;const soft=q.air?0:{[MUD]:1,[DIRT]:.85,[SAND]:.7,[DUFF]:.7,[GRASS]:.6,[GRAVEL]:.4}[w.surface(x,z)]??.12;
        if(rnd()<go*soft*dt*6.5)this.let_(2,x+(rnd()-.5)*.25,y+.08+.1*rnd(),z+(rnd()-.5)*.25,.16+.14*rnd(),2.2+1.6*rnd(),V[0]*.25+(rnd()-.5)*.3,.10+.12*rnd(),V[2]*.25+(rnd()-.5)*.3);
        if(rnd()<(v*.6+slip)*dt*6)this.let_(1,x+(rnd()-.5)*.35,y+R*(.3+rnd()),z+(rnd()-.5)*.35,.009+.022*rnd()*rnd(),3,V[0]*.3,.25+.2*rnd(),V[2]*.3)}}
    // the exhaust, still blowing
    if(!sim.dead&&sim.units.some(u=>u.u.lungs)&&(this.air_+=dt*(seen?26:7))>1){const n=Math.min(3,Math.floor(this.air_));this.air_%=1;for(const t of tips(App.view)){sim.ch.at(t.p,at);const L=w.level(at[0],at[2]);if(!(L>at[1]+.03)||!w.isWater(at[0],at[2]))continue;if(seen)for(let i=0;i<n;i++)this.let_(1,at[0]+(rnd()-.5)*.08,at[1],at[2]+(rnd()-.5)*.08,.016+.045*rnd()*rnd(),3,(rnd()-.5)*.35,.4+.3*rnd(),(rnd()-.5)*.35);/* and it boils up where anybody can see it */tr.wake?.dab(at[0]+(rnd()-.5)*.3,at[2]+(rnd()-.5)*.3,.22)}}
    // and what the water pushes out of the cab on its way in
    const b=sim.bilge||0,in_=b-this.had;this.had=b;const h=sim.P.shell;if(seen&&in_>1e-5&&h?.z){this.puff+=Math.min(1,in_*120+dt*9);while(this.puff>1){this.puff--;const a=rnd()<.5?-1:1;sim.ch.at([a*sim.P.half*.96,lerp(h.y[0],h.rail??sim.P.roof,rnd()),lerp(h.z[0],h.z[2],rnd())],at);this.let_(1,...at,.008+.022*rnd()*rnd(),3,0,.3+.2*rnd(),0)}}},
  // move it all along, and write it down from where the camera is
  carry(dt,w,c){const g=this.all[2].geometry,A=g.attributes.at,K=g.attributes.k,f=this.fl||[0,0],slow=Math.exp(-dt*1.6);for(let i=0;i<LIVE;i++){const e=this.live[i],o=SPECKS+i;let a=0;if(e&&e.l>0){e.t+=dt;if(e.t>e.l)e.l=0;else{e.vx=(e.vx-f[0]*.8)*slow+f[0]*.8;e.vz=(e.vz-f[1]*.8)*slow+f[1]*.8;if(e.kind===2){e.vy*=slow;e.s+=dt*.16}else e.vy+=(.30+7*e.s-e.vy)*(1-slow);const j=e.kind===1?.05*Math.sin(e.t*9+e.r*20)*dt*6:0;e.x+=e.vx*dt+j;e.y+=e.vy*dt;e.z+=e.vz*dt-j;if(e.kind===1&&e.y>w.level(e.x,e.z)-e.s)e.l=0;a=e.kind===1?.9:.62*Math.min(1,e.t*3)*(1-e.t/(e.l||1))}}
      if(e)A.array.set([e.x-c.x,e.y-c.y,e.z-c.z,e.s],o*4);K.array[o*3]=e?.kind||1;K.array[o*3+1]=e?.l>0?a:0;K.array[o*3+2]=e?.r||0}A.needsUpdate=K.needsUpdate=true},

  tick(tr,cam,dt){const w=tr.w,sim=App.sim;if(this.trail!==tr)this.move(tr);if(w.water==null)return;if(this.fresh>0&&--this.fresh===0)for(const m of this.all)m.visible=false;dt=Math.min(dt,.1);
    const c=cam.position,cab=App.C.mode===1&&!App.flight&&!App.walking&&!App.peek&&!App.eyes,shell=cab&&sim.P.shell?.z&&!sim.P.boat?sim.P.shell:null,pool=tr.wake?.pool,drowned=shell&&sim.bilge>.004&&sim.sea?.in>-1e8&&(pool?.visible?tr.wake.nv.dot(c)<tr.wake.nv.dot(pool.position)+.12/* closer than that and the lens cuts a hole in it */:sim.sea.in>c.y),reach=shell&&!drowned?1.1:.45;let l=w.level(c.x,c.z);if(pool)pool.material.visible=!drowned;
    const wet=l>c.y-reach&&l>-1e8&&w.ground(c.x,c.z)<l;if(sim.wet>.02||this.live.length)this.stir(dt,tr,sim,wet);
    if(!wet){if(this.on)this.off();return}
    const first=!this.on;this.on=1;if(first)this.live.length=0;
    // which way it tips. A creek's top isn't level, and neither's a wave
    const q=.9,e=(a,b)=>{const v=w.level(c.x+a,c.z+b);return v>-1e8&&Math.abs(v-l)<.5?v:null},s=(a,b)=>{const p=e(a,b),m=e(-a,-b);return p!=null&&m!=null?(p-m)/(2*q):0};const gx=s(q,0),gz=s(0,q);
    const mud=(()=>{const W=tr.wake;if(!W?.fade)return 0;const i=Math.round((c.x-W.i0*W.q-W.ox)/W.q),j=Math.round((c.z-W.j0*W.q-W.oz)/W.q);return i>0&&j>0&&i<W.n&&j<W.n?W.m[i+j*W.n]:0})(),k=this.kind(tr,c.x,c.z),e1=first?1:1-Math.exp(-dt*2.2);if(!this.hue)this.hue=k;else for(let i=0;i<4;i++)this.hue[i]+=(k[i]-this.hue[i])*e1;this.thick+=(mud-this.thick)*e1;
    const L=tr.L,sun=SUN.y>.05&&L.hour!=='night'?clamp((L.key-.5)/3,0,1)*AIR[30]**.5:0,clear=1/(1+2.2*Math.max(0,this.hue[3]-.3)),H=this.hue,sil=Math.min(1,this.thick),dirt=hexy(X(HUE.khaki,HUE.taupe,.45)).map(v=>v*this.day*.85);
    MURK.set([l-c.y,gx,gz,shell&&!drowned?2:1,...[0,1,2].map(i=>lerp(H[i],dirt[i],sil*.55)),H[3]+sil*.9,Math.max(.32,cam.near*1.08),(.10+.9*sun)*clear,.16,sun*clear*.55]);if(cam.near<.2)MURK[8]=Math.max(.11,cam.near*1.3);
    if(shell){const P=sim.P,m=(P.nose-P.tail)/2;MURK[12]=Math.max(shell.z[0],shell.z[2])-m;MURK[13]=Math.min(shell.z[0],shell.z[2])-m;MURK[14]=P.half*.93}MURK[15]=this.day;
    const[lid_,line_,bits_]=this.all,sky=hexy(blend(L.haze,L.mid,.35)).map(v=>Math.min(1,v*1.06)),under=l-c.y,sunny=hexy(L.sun);for(const m of this.all)m.material.uniforms.sky.value.set(...sky);lid_.material.uniforms.sun.value.set(...sunny);bits_.material.uniforms.dirt.value.set(...dirt);
    lid_.visible=true;line_.visible=MURK[3]===1&&under<reach;bits_.visible=true;this.carry(dt,w,c);
    // the lens, the rays and the weather are all up there
    if(MURK[3]===1&&under>.05){for(const m of[Lens.sun,Lens.dust,Sunup.fan,Sunup.bow,Sunup.shafts])if(m)m.visible=false;if(tr.fall?.visible){this.fall=tr.fall;tr.fall.visible=false}}else if(this.fall){this.fall.visible=true;this.fall=null}
    Sound.dunk(MURK[3]===1?smooth(-.08,.10,under):.35*smooth(-.1,.15,under))}};
return O})();
