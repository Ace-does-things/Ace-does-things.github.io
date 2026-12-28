/* What comes out of the tailpipe. The motor says how much of what (breathe, in physics.js). This blows it around and draws it.
   Every puff is a ball of real smoke, not a picture of one. For each dot on the screen the graphics chip walks a few steps through it and adds up what's in the way, so it's thick in the middle, ragged at the edges,
   lit where the sun gets to it and dark where the rest of the smoke is in the way.
   Soot is black and hangs around. Oil burns blue. Coolant's thick and white. Breath on a cold morning is white too, but it's gone in a second, longer the colder it is. */
"use strict";
// a block of fluff that repeats in every direction: big round lumps with little ones on them
const fluff=()=>{const n=48,out=new Uint8Array(n*n*n),sum=new Float32Array(n*n*n);let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const[c,k]of[[4,.60],[8,.40]]){const s=n/c,r=Math.ceil(s*1.05),near=new Float32Array(n*n*n);for(let i=0;i<c*c*c;i++){const x=(i%c+R())*s,y=((i/c|0)%c+R())*s,z=((i/c/c|0)+R())*s,X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let d=-r;d<=r;d++){const u=X+d-x,v=Y+b-y,w=Z+a-z,q=1-Math.sqrt(u*u+v*v+w*w)/(s*1.05);if(q<=0)continue;const o=(X+d+n)%n+((Y+b+n)%n+(Z+a+n)%n*n)*n;if(q>near[o])near[o]=q}}for(let o=0;o<sum.length;o++)sum[o]+=k*near[o]}
  let lo=9,hi=0;for(const v of sum){if(v<lo)lo=v;if(v>hi)hi=v}for(let o=0;o<out.length;o++)out[o]=255*(sum[o]-lo)/(hi-lo);
  const t=new T.Data3DTexture(out,n,n,n);t.format=T.RedFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;return t};
/* a: where it is and how big around. b: which way it's stretched and how far, and how much light the middle of it stops. c: what color it is, and how much tail light is on it.
   d: how much sun reaches it, how ragged it's got, and where the ground is. e: which piece of the fluff it's cut from. Each one is cut right next to the one before it, so the lumps run through the whole plume */
const SMOKE_V=`attribute vec4 a,b,c,d,e;varying vec3 P;flat varying vec4 A,B,C,D,E;
void main(){A=a;B=b;C=c;D=d;E=e;vec3 V=cameraPosition-a.xyz;float far=length(V);V/=far;float L=length(b.xyz);vec3 n=b.xyz/L,u=n-V*dot(n,V);float l=length(u);u=l>.02?u/l:normalize(cross(V,vec3(.01,1.,.02)));vec3 g=cross(V,u);
  // big enough to cover it from here, and pulled a little toward you so it doesn't cut off flat where it meets the ground
  float ne=dot(n,u),h=sqrt(a.w*a.w+(L*L-a.w*a.w)*ne*ne),near=min(a.w*.6,far*.4),big=(1.-near/far)/sqrt(max(.06,1.-h*h/(far*far)));
  P=a.xyz+V*near+(u*position.x*h+g*position.y*a.w)*big;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const SMOKE_F=`precision highp sampler3D;varying vec3 P;flat varying vec4 A,B,C,D,E;uniform sampler3D fluff;uniform vec3 haze,sun,sky,dirt,lamp;uniform vec4 air[31];uniform float grain;
void main(){vec3 O=cameraPosition,d=normalize(P-O),o=O-A.xyz;float L=length(B.xyz);vec3 n=B.xyz/L;
  // squash the long way down until it's a ball again
  float kr=1./A.w,kl=1./L,on=dot(o,n),dn=dot(d,n);vec3 p=(o-n*on)*kr+n*on*kl,v=(d-n*dn)*kr+n*dn*kl;
  float a=dot(v,v),b=dot(p,v),h=b*b-a*(dot(p,p)-1.);if(h<=0.)discard;h=sqrt(h);float t0=max((-b-h)/a,.05),t1=(-b+h)/a;if(d.y<-.001)t1=min(t1,(D.z-O.y)/d.y);if(t1<=t0)discard;
  vec3 S=air[0].xyz;float sn=dot(S,n);vec3 s=normalize((S-n*sn)*kr+n*sn*kl);
  // a grain of noise in where the steps start, so you can't see the steps
  float dt=(t1-t0)/float(STEPS),t=t0+dt*mix(.5,fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),grain),k=B.w*dt*.5*kr,see=1.;vec3 sum=vec3(0.),off=E.xyz-vec3(0.,air[7].x*.03,0.),go=d*kr*.5,at=o*kr*.5+off,up=S*.21;
  float white=dot(C.rgb,vec3(.33)),fw=.5+.5*dot(d,S),B4=min(B.w,3.4);
  for(int i=0;i<STEPS;i++){vec3 q=p+v*t,z=at+go*t;float e=1.-dot(q,q);if(e>0.){float f=texture(fluff,z).r;
#ifdef FINE
      f=f*.72+.28*texture(fluff,z*2.6).r;
#endif
      float m=clamp(e*(1.6+D.y)-(1.-f)*D.y*1.9,0.,1.);
      if(m>.004){float u=dot(q,s),way=-u+sqrt(u*u+e),f2=texture(fluff,z+up).r,e2=1.-dot(q+s*.42,q+s*.42),m2=clamp(max(e2,0.)*(1.6+D.y)-(1.-f2)*D.y*1.9,0.,1.);
        // how much smoke the sun came through to get here. White smoke passes a lot of it along, black keeps it
        float w=B4*(way*.24+m2*.62),lit=mix(exp(-w),.55*exp(-w)+.45*exp(-w*.22),white),x=1.-exp(-m*k);
        vec3 amb=mix(dirt,sky,.5+.5*clamp(q.y+.25,-1.,1.))*(.35+.65*exp(-B4*(.14+.5*m2)));
        sum+=see*x*(C.rgb*(sun*D.x*lit*(.72+.75*fw*fw*fw*(1.-.6*white*(1.-exp(-B.w))))+amb)+(C.rgb*.7+.05)*lamp*C.w);see*=1.-x;if(see<.02)break;}}
    t+=dt;}
  float o1=1.-see;if(o1<.003)discard;float f=1.-exp(-t0*air[0].w*1.2);
  gl_FragColor=vec4(mix(sum/o1,haze,f),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*o1,o1);}`;
/* Where a rig's pipes end, in its own frame, and which way they point. The part that draws each pipe says so, since it's the one that knows */
{const pipe0=RigView.prototype.exhaust,fit0=RigView.prototype.fit;
  RigView.prototype.exhaust=function(...a){pipe0.apply(this,a);const end=this.zT-.03;this.tail_={p:[this.rx-.095,this.ry(end)-.093,end-.035],d:[0,-.06,-1],r:.034}};
  RigView.prototype.fit=function(q){fit0.call(this,q);this.hung=q;const B=this.block,{K,m}=this;if(this.tail_||!B||this.o.body.style!=='buggy'||this.cart||this.no.has('engine')||!/^(gas|diesel)$/.test(this.o.engine.kind))return;
    // a motor hanging out in the open at the back gets a stinger
    const x=B.x1+.075,y=B.top-.30,z=this.zT-.12,p=[x-.06,y+.20,z],n=[x-.02,y+.10,z+.30];K.add(m.exh,pipe([[B.x1-.03,y+.02,B.z1-.12],[x,y-.02,B.z1-.18],[x,y-.02,B.z0+.02],n],.024,7));K.add(m.exh,put(cyl(.026,Math.hypot(p[0]-n[0],p[1]-n[1],p[2]-n[2]),9,.046),(p[0]+n[0])/2,(p[1]+n[1])/2,(p[2]+n[2])/2,Math.atan2(p[2]-n[2],p[1]-n[1])));K.add(m.black,put(cyl(.040,.004,9),...p,Math.atan2(p[2]-n[2],p[1]-n[1])));
    const l=Math.hypot(p[1]-n[1],p[2]-n[2]);this.tail_={p,d:[0,(p[1]-n[1])/l,(p[2]-n[2])/l],r:.040}}}
const tips=v=>v.tips??=(()=>{const o=v.o,e=o.engine,P=v.P,q=v.hung,up=q&&o.body.parts.includes('stack');if(up){const[x]=q.post,ry=q.roof[0],z=q.post[2];return[{p:[x,ry+.53,z-.06],d:[0,.88,-.47],r:.050}]}
  // one that sits in the bed has its own stack, straight up off the turbo
  if(!v.tail_&&q&&o.body.style==='kei'&&(e.kind==='gas'||e.kind==='diesel')&&v.no&&!v.no.has('engine')){const big=clamp(Math.sqrt(e.torque/(e.cylinders||8)/36),.82,1.22);return[{p:[.27*big,Math.max(q.belt+.62,v.rb+1.13)+.02,v.zl+.31],d:[0,1,0],r:.036}]}
  return[v.tail_||{p:[P.half*.6,P.belly+.10,-P.tail+.02],d:[0,-.06,-1],r:.034}]})();

const floorAt=(w,x,z)=>w.height?w.height(x,z):w.ground(x,z);
const SOOT=[.062,.054,.046],OILY=[.60,.67,.76],MILK=[.86,.87,.88],BREATH=[.93,.94,.95];
class Smoke{
  constructor(tr){this.tr=tr;this.P=[];this.pipes=new Map();this.id=0;const N=this.N=132,g=this.g=new T.InstancedBufferGeometry(),L=tr.L;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    this.at=['a','b','c','d','e'].map(k=>{const q=new T.InstancedBufferAttribute(new Float32Array(N*4),4);q.setUsage(T.DynamicDrawUsage);g.setAttribute(k,q);return q});g.instanceCount=0;const v=()=>({value:new T.Vector3()});
    this.u={fluff:{value:Smoke.fluff??=fluff()},haze:v(),sun:v(),sky:v(),dirt:v(),lamp:{value:new T.Vector3(1,.10,.045)},air:{value:AIR},grain:{value:.8}};this.cards=null;this.quality(tr.q||{});this.light()}
  // more steps through each puff looks better and costs more. The graphics menu decides
  quality(q){const s=q.shade??2,k=s>2?[11,1]:s>1?[8,1]:s>0?[6,0]:[5,0];if(this.cards&&this.k===k.join())return;this.k=k.join();const old=this.cards;this.most=s>1?this.N-6:s>0?90:64;
    const m=new T.ShaderMaterial({defines:{STEPS:k[0],...(k[1]?{FINE:1}:{})},transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:this.u,vertexShader:SMOKE_V,fragmentShader:SMOKE_F});
    const c=this.cards=new T.Mesh(this.g,m);c.frustumCulled=false;c.renderOrder=6;c.visible=false;this.tr.scene.add(c);if(old){this.tr.scene.remove(old);old.material.dispose()}}
  // the same sun and sky everything else is standing in
  light(){const L=this.tr.L,k=1/Math.PI,on=(u,h,s)=>u.value.set(...lin(h).map(v=>v*s));on(this.u.haze,L.haze,1);on(this.u.sun,L.sun,L.key*k*1.15);on(this.u.sky,L.over,L.fill*k*1.5);on(this.u.dirt,L.under,L.fill*k*1.1);this.L=L}
  // one puff. m: square meters of shadow in it, by kind: soot, oil, milk (coolant and raw fuel), breath
  add(o){this.P.push(o);if(this.P.length>this.most){let w=0,low=1e9;this.P.forEach((p,i)=>{const v=(p.m[0]+p.m[1]+p.m[2]+p.m[3])/(p.r*p.r)+(p.t<.5?9:0);if(v<low){low=v;w=i}});this.P.splice(w,1)}return o}
  /* everything coming out of every pipe on this rig. A jet slows down as fast as it spreads out: how fast it's going times how wide it is stays the same the whole way */
  blow(dt,sim,view){const c=sim.ch,F=c.R,V=c.v,T0=tips(view),w=this.tr.w;let n=-1;for(const e of sim.units){if(!e.u.lungs)continue;const tip=T0[Math.min(++n,T0.length-1)],q=e.puff,A=[q.soot,q.oil,q.raw+q.steam,q.fog],all=A[0]+A[1]+A[2]+A[3];let k=this.pipes.get(e);if(!k)this.pipes.set(e,k={f:0,id:++this.id,last:null,cut:true});
      const p=k.p=c.at(tip.p,k.p||[0,0,0]),d=tip.d,D=k.d=[F[0]*d[0]+F[1]*d[1]+F[2]*d[2],F[3]*d[0]+F[4]*d[1]+F[5]*d[2],F[6]*d[0]+F[7]*d[1]+F[8]*d[2]];k.r=tip.r;k.v=c.vel(p,k.v||[0,0,0]);k.A=A;
      // under water it only bubbles
      const wet=w.water!=null&&w.isWater(p[0],p[2])&&p[1]<(w.level?w.level(p[0],p[2]):w.water);if(all<.006||wet){k.cut=true;k.f=0;k.on=false;continue}
      if(k.cut){k.last=null;k.cut=false;k.f=.4}k.on=true;const K=k.K=clamp(q.flow/(Math.PI*tip.r)*.62,.05,3.4),rate=k.rate=clamp(9+14*K,10,32);k.f+=dt*rate;k.age=0;
      while(k.f>=1){k.f-=1;const t=(k.f+.5)/rate,r=Math.sqrt(tip.r*tip.r+.34*K*t),x=(r-tip.r)/.17,j=.9+.2*Math.random(),wob=()=>(Math.random()-.5)*.16;
        const o={x:p[0]+D[0]*x-k.v[0]*(k.f/rate),y:p[1]+D[1]*x-k.v[1]*(k.f/rate),z:p[2]+D[2]*x-k.v[2]*(k.f/rate),d:[D[0]+wob(),D[1]+wob(),D[2]+wob()],K:K*j,r,r0:tip.r,a:[k.v[0],k.v[1],k.v[2]],up:0,hot:q.hot,m:A.map(v=>v/rate*(.75+.5*Math.random())),t,seed:Math.random()*9,of:e,prev:null,sun:AIR[30],g:floorAt(w,p[0],p[2])};
        const l=k.last;if(l?.off&&!l.dead){const q=1/(l.r+o.r);o.off=[l.off[0]-(l.x-o.x)*q,l.off[1]-(l.y-o.y)*q,l.off[2]-(l.z-o.z)*q]}else o.off=[o.seed,o.seed*7.3,o.seed*3.1];if(l)l.prev=o;k.last=o;this.add(o)}}}
  // steam off the motor, or anything else that isn't coming out of a pipe
  waft(x,y,z,v,m,r=.16,hot=.5,K=.16){return this.add({x,y,z,d:[(Math.random()-.5)*.7,1,(Math.random()-.5)*.7],K,r,r0:r,a:[v[0]*.4,v[1]*.4,v[2]*.4],up:0,hot,m,t:0,seed:Math.random()*9,off:[Math.random()*9,Math.random()*9,Math.random()*9],of:null,prev:null,sun:AIR[30],g:floorAt(this.tr.w,x,z)})}
  drift(dt,sim){const c=sim.ch,F=c.R,V=c.v,P=sim.P,w=this.tr.w,G=AIR[29],b=w.burn?.at(-1),wx=(b?.x??.8)*G*.75,wz=(b?.z??.6)*G*.75,time=AIR[28],cold=clamp((12-sim.amb)/24,0,1),gone=Math.exp(-dt/lerp(.40,2.6,cold)),old=Math.exp(-dt/7.5),mid=(P.nose-P.tail)/2,len=(P.nose+P.tail)/2,top=(P.roof||1)+.05,low=(P.belly||0)-.1;let n=0;
    for(const p of this.P){p.t+=dt;const s=p.K/p.r,dx=p.x-c.x[0],dy=p.y-c.x[1],dz=p.z-c.x[2],X=F[0]*dx+F[3]*dy+F[6]*dz,Z=F[2]*dx+F[5]*dy+F[8]*dz,back=-P.tail-Z;
      // air behind a moving truck gets dragged along with it for a few lengths
      const drag=back>-1&&back<14&&Math.abs(X)<P.half*2.2?.55*Math.exp(-Math.max(0,back)/4.5)*(1-Math.abs(X)/(P.half*2.2)):0,ease=1-Math.exp(-dt*3.2),turn=.10+.16*Math.min(1,p.r),i=p.seed;
      const ax=wx+V[0]*drag+turn*Math.sin(p.z*1.9+time*1.7+i*5),ay=V[1]*drag*.5+turn*.6*Math.sin(p.x*2.1+time*1.3+i*3),az=wz+V[2]*drag+turn*Math.sin(p.x*1.7-time*1.5+i*7);p.a[0]+=(ax-p.a[0])*ease;p.a[1]+=(ay-p.a[1])*ease;p.a[2]+=(az-p.a[2])*ease;
      // hot goes up, until it's mixed with so much cold air that it isn't
      p.up+=dt*(9.8*p.hot/(1+p.hot)*p.r0/p.r-p.up*(.9+.25*s/p.r));p.x+=dt*(p.d[0]*s+p.a[0]);p.y+=dt*(p.d[1]*s+p.a[1]+p.up);p.z+=dt*(p.d[2]*s+p.a[2]);
      p.r+=dt*(.17*s+.16+.05*Math.hypot(wx,wz)+.10*drag*Math.hypot(V[0],V[2])*.3);
      if((p.n=(p.n||0)+1)%4===1)p.g=floorAt(w,p.x,p.z);const f=p.g+p.r*.5;if(p.y<f)p.y+=(f-p.y)*Math.min(1,dt*9);
      p.m[0]*=old;p.m[1]*=old;p.m[2]*=Math.exp(-dt/lerp(2.6,6,cold));p.m[3]*=gone;p.thick=.8*(p.m[0]+p.m[1]+p.m[2]+p.m[3])/(p.r*p.r);if(p.thick>.012&&p.t<11)this.P[n++]=p;else p.dead=true}
    this.P.length=n}
  draw(sim,view,cam){const Q=this.P,c=sim.ch,F=c.R,P=sim.P,ce=cam.position,S=SUN,list=this.list??=[],[a,b,cc,d,f]=this.at.map(q=>q.array);list.length=0;
    // the first bit, from the end of the pipe to the newest puff. There's always some of it there while it's running
    for(const k of this.pipes.values()){if(!k.on||!k.last||k.last.dead)continue;const l=k.last,x=l.x-k.p[0],y=l.y-k.p[1],z=l.z-k.p[2],h=Math.hypot(x,y,z);if(h<.01)continue;for(let i=0;i<3;i++){const u=(i+.5)/3,r=lerp(k.r,l.r,u),m=k.A.map(v=>v*Math.min(l.t,1.5/k.rate)/3),L=h*.42;list.push({x:k.p[0]+x*u,y:k.p[1]+y*u,z:k.p[2]+z*u,r,m,L:L>r?[x/h*L,y/h*L,z/h*L]:null,len:L,off:l.off&&[l.off[0]-x*(1-u)/r*.5,l.off[1]-y*(1-u)/r*.5,l.off[2]-z*(1-u)/r*.5],sun:l.sun,g:l.g,t:.02,thick:.8*(m[0]+m[1]+m[2]+m[3])/(r*r),root:true})}}
    const lamps=view.U?.lit.value>.5,braking=(App.ctl?.brake||0)>.1;
    for(const p of Q){// stretch each one back to the one behind it, so a fast jet is a rope and not a string of beads. The newest one reaches for the end of the pipe. A quarter longer than the gap is what lies flattest
      const y=p.prev&&!p.prev.dead?p.prev:null,k=y?null:this.pipes.get(p.of);p.L=null;if(y||k?.on&&k.last===p){const e=y?[y.x,y.y,y.z]:k.p,x=e[0]-p.x,h=e[1]-p.y,z=e[2]-p.z,l=Math.hypot(x,h,z),gap=y?l:l/Math.max(.5,p.t*k.rate),u=clamp(p.t*2.5,0,1),want=gap*(1.25-.35*u)+p.r*.35*u;if(want>p.r*1.02&&gap<5&&l>.01){const q=want/l;p.L=[x*q,h*q,z*q];p.len=want}}list.push(p)}
    for(let i=Q.length-1;i>=0;i--){const p=Q[i],y=p.prev&&!p.prev.dead&&p.prev.off?p.prev:null;if(y){const k=1/(p.r+y.r);p.off=[y.off[0]+(p.x-y.x)*k,y.off[1]+(p.y-y.y)*k,y.off[2]+(p.z-y.z)*k]}}
    for(const p of list){p.far=(p.x-ce.x)**2+(p.y-ce.y)**2+(p.z-ce.z)**2;
      // is the truck in the way of the sun
      const X=p.x-c.x[0],Y=p.y-c.x[1],Z=p.z-c.x[2],o=[F[0]*X+F[3]*Y+F[6]*Z,F[1]*X+F[4]*Y+F[7]*Z,F[2]*X+F[5]*Y+F[8]*Z],q=[F[0]*S.x+F[3]*S.y+F[6]*S.z,F[1]*S.x+F[4]*S.y+F[7]*S.z,F[2]*S.x+F[5]*S.y+F[8]*S.z];let t0=0,t1=40;for(let i=0;i<3;i++){const lo=[-P.half*.95,P.belly||0,-P.tail+.1][i],hi=[P.half*.95,(P.roof||1)*.9,P.nose-.2][i],v=Math.abs(q[i])<1e-4?1e-4:q[i],u=(lo-o[i])/v,w=(hi-o[i])/v;t0=Math.max(t0,Math.min(u,w));t1=Math.min(t1,Math.max(u,w))}
      const want=AIR[30]*(t1>t0?.12:1);p.sun+=(want-p.sun)*(p.root?1:.2)}
    // and the rest of the smoke
    const n=Math.min(list.length,this.N);for(let i=0;i<n;i++){const p=list[i];let w=0;for(let j=0;j<n;j++){if(i===j)continue;const q=list[j],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,s=x*S.x+y*S.y+z*S.z;if(s<=q.r*.2)continue;const e=x*x+y*y+z*z-s*s,R=q.r*q.r;if(e<R)w+=q.thick*(1-e/R)*Math.min(1,s/(q.r+p.r*.5))}p.dim=.12*Math.exp(-w*.25)+.88*Math.exp(-w*.8)}
    list.sort((p,q)=>q.far-p.far);let m=0;const zT=-P.tail+.04,yL=lerp(P.belly||0,P.roof||1,.34);
    for(const p of list){if(m>=this.N)break;const far=Math.sqrt(p.far),R=p.L&&p.len>p.r?p.len:p.r;
      // nobody wants to look at the inside of a cloud. It thins out right in front of your face
      const face=smooth(p.r*.9+.25,p.r*1.6+1.7,far),k=p.thick*(p.L?p.r/p.len:1)*face*2.1;if(k<.012)continue;const s=p.m[0]+p.m[1]+p.m[2]+p.m[3]||1,C=i=>(SOOT[i]*p.m[0]+OILY[i]*p.m[1]+MILK[i]*p.m[2]+BREATH[i]*p.m[3])/s;let glow=0;
      if(lamps)for(const e of[1,-1]){const X=c.at([e*P.half*.72,yL,zT],[0,0,0]),x=p.x-X[0],y=p.y-X[1],z=p.z-X[2],l=x*x+y*y+z*z,back=-(x*F[2]+y*F[5]+z*F[8])/Math.sqrt(l+.01);glow+=clamp(back*1.6+.2,0,1)*(braking?.62:.20)/(.10+l)}
      const i=m*4;a[i]=p.x;a[i+1]=p.y;a[i+2]=p.z;a[i+3]=p.r;if(p.L){b[i]=p.L[0];b[i+1]=p.L[1];b[i+2]=p.L[2]}else{b[i]=0;b[i+1]=p.r;b[i+2]=0}b[i+3]=Math.min(k,14);cc[i]=C(0);cc[i+1]=C(1);cc[i+2]=C(2);cc[i+3]=Math.min(glow,3);d[i]=p.sun*p.dim;d[i+1]=clamp(.75+p.t*.45,.75,1.8);d[i+2]=p.g;d[i+3]=0;f[i]=p.off[0];f[i+1]=p.off[1];f[i+2]=p.off[2];m++}
    this.g.instanceCount=m;this.cards.visible=m>0;if(m)for(const q of this.at){q.clearUpdateRanges?.();q.addUpdateRange?.(0,m*4);q.needsUpdate=true}}
  update(dt,sim,view,cam){if(this.L!==this.tr.L)this.light();if(dt>0){this.blow(Math.min(dt,.1),sim,view);this.drift(Math.min(dt,.1),sim)}this.draw(sim,view,cam)}
  clear(){this.P.length=0;this.pipes.clear();this.g.instanceCount=0;if(this.cards)this.cards.visible=false}
  free(){this.tr.scene.remove(this.cards);this.cards.material.dispose();this.g.dispose()}
}
// it goes wherever the ground goes: made with it, moved with it, put away with it
{const{update,free,quality}=Trail.prototype;Trail.prototype.update=function(dt,sim,view,cam){update.call(this,dt,sim,view,cam);if(view)(this.smoke??=new Smoke(this)).update(dt,sim,view,cam)};
  Trail.prototype.free=function(){this.smoke?.free();this.smoke=null;free.call(this)};Trail.prototype.quality=function(q){quality.call(this,q);this.smoke?.quality(q)}}
