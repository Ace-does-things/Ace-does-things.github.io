/* What comes out of the tailpipe. The motor says how much of what (breathe, in physics.js). This blows it around and draws it.
   Every puff is a ball of real smoke, not a picture of one. For each dot on the screen the graphics chip walks a few steps through it and adds up what's in the way, so it's thick in the middle, ragged at the edges,
   lit where the sun gets to it and dark where the rest of the smoke is in the way.
   Soot is black and hangs around. Oil burns blue. Coolant's thick and white. Breath on a cold morning is white too, but it's gone in a second, longer the colder it is.

   It has to stay cheap. A truck that isn't smoking draws nothing and is asked about once a frame, and one with no motor to burn anything keeps nothing on the graphics chip. When there is smoke, it's one draw. Puffs that have drifted into each other
   become one puff, thin ones get fewer steps, and REACH is the most it's ever allowed: how many looks into the fluff there can be for every dot on the screen, however much smoke there is or where you're standing in it. */
"use strict";
// Low, Medium, High and Max: looks for every dot, the most steps through one puff, and the most puffs
const REACH=[[1.4,2.3,30],[2.2,3.1,40],[3.2,4.2,54],[3.2,4.2,54]];
/* a block of fluff that repeats in every direction: big soft swells with smaller ones on them, and nothing in it you could pick out and call a dot.
   Every spot holds two numbers, how much smoke is there and how much the sun came through to get to it (sunny) */
const FLUFF=48,fluff=()=>{const n=FLUFF,sum=new Float32Array(n*n*n),out=new Uint8Array(n*n*n*2);let seed=7,all=0;const R=()=>(seed=seed*16807%2147483647)/1073741823.5-1;
  // four grids, each half the size of the last, and the biggest is what keeps a puff from looking like a ball. Every corner leans off in some direction, thick on one side and thin on the other, and that's faded out by the time it gets to the corners next door
  for(const[c,k]of[[2,.7],[4,1],[8,.5],[16,.25]]){const s=n/c,w=Float32Array.from({length:2*s},(_,i)=>{const t=1-Math.abs(i/s-1);return t*t*t*(t*(t*6-15)+10)});
    for(let i=0;i<c*c*c;i++){const X=i%c*s,Y=(i/c|0)%c*s,Z=(i/c/c|0)*s,gx=R()*k/s,gy=R()*k/s,gz=R()*k/s;
      for(let a=1;a<2*s;a++)for(let b=1;b<2*s;b++){const h=w[a]*w[b],lean=gz*(a-s)+gy*(b-s),row=((Y+b)%n+(Z+a)%n*n)*n;for(let d=1;d<2*s;d++)sum[row+(X+d)%n]+=h*w[d]*(lean+gx*(d-s))}}}
  for(const v of sum)all+=v*v;all=33/Math.sqrt(all/sum.length);for(let o=0;o<sum.length;o++)out[o*2]=clamp(127.5+all*sum[o],0,255);
  const t=new T.Data3DTexture(out,n,n,n);t.format=T.RGFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;return t};
// the second number. Three looks toward the sun, done once here instead of at every step of every dot
const sunny=(t,S)=>{const n=FLUFF,d=t.image.data,at=k=>{const f=v=>((Math.round(v*n)%n)+n)%n,x=f(S.x*k),y=f(S.y*k),z=f(S.z*k);return[x,y,z]},[a,b,c]=[.10,.21,.36].map(at);
  for(let z=0,o=1;z<n;z++){const az=(z+a[2])%n*n,bz=(z+b[2])%n*n,cz=(z+c[2])%n*n;for(let y=0;y<n;y++){const ay=((y+a[1])%n+az)*n,by=((y+b[1])%n+bz)*n,cy=((y+c[1])%n+cz)*n;for(let x=0;x<n;x++,o+=2)d[o]=.4*d[(ay+(x+a[0])%n)*2]+.36*d[(by+(x+b[0])%n)*2]+.24*d[(cy+(x+c[0])%n)*2]}}t.needsUpdate=true};
/* a: where it is and how big around. b: which way it's stretched and how far, and how much light the middle of it stops. c: what color it is, and how much tail light is on it.
   d: how much sun reaches it, how lumpy it is, where the ground is, and how many steps it gets (a part of one counts as a part). e: which piece of the fluff it's cut from, and how far it's gone from smoke to haze.
   Each one is cut next to the one before it, so the lumps run through the whole plume, and it keeps the piece it was cut from till it's gone: the lumps ride along with the smoke. Move the fluff around in there
   and it flickers. Everything that's the same all over a puff gets worked out here, four times, and not for every dot */
const SMOKE_V=()=>`${Lens.SEEN}attribute vec4 a,b,c,d,e;varying vec3 v,go;flat varying vec4 at,k1,k2;flat varying vec3 p,s,hot,top,low,red;uniform vec3 sun,sky,dirt,lamp;uniform vec4 beam;uniform float dot1;
void main(){vec3 o=cameraPosition-a.xyz;float far=length(o),L=length(b.xyz),kr=1./a.w,kl=1./L;vec3 V=o/far,n=b.xyz*kl,u=n-V*dot(n,V);float l=length(u);u=l>.02?u/l:normalize(cross(V,vec3(.01,1.,.02)));vec3 g=cross(V,u);
  // big enough to cover it from here, and pulled a little toward you so it doesn't cut off flat where it meets the ground
  float ne=dot(n,u),h=sqrt(a.w*a.w+(L*L-a.w*a.w)*ne*ne),near=min(a.w*.6,far*.4),big=(1.-near/far)/sqrt(max(.06,1.-h*h/(far*far)));
  vec3 P=a.xyz+V*near+(u*position.x*h+g*position.y*a.w)*big,r=P-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  // squash the long way down until it's a ball again, one across. p is your eye from in there and v is where you're looking
  float on=dot(o,n),rn=dot(r,n);p=(o-n*on)*kr+n*on*kl;v=(r-n*rn)*kr+n*rn*kl;go=r*kr*.5;at=vec4(o*kr*.5+e.xyz-vec3(0.,air[7].x*.03,0.),max(0.,log2(far*dot1*kr*${(FLUFF/2).toFixed(1)}))+e.w*.4);
  vec3 S=air[0].xyz;float sn=dot(S,n);s=normalize((S-n*sn)*kr+n*sn*kl);
  float white=dot(c.rgb,vec3(.33)),fw=.5-.5*dot(V,S);k1=vec4(d.w,b.w/(1.+.5/(d.w*d.w)),min(b.w,3.4),white);k2=vec4(mix(2.4,1.5,e.w),d.y*2.25,(d.z-cameraPosition.y)*kr*.5,1.-exp(-max(0.,far-near)*air[0].w*1.2));
  // where there's light in the air, it's only lit where the sun gets down through the trees, and it glows with the sun behind it (sunup.js)
  float gl=beam.w>.02?mix(1.,sunny(a.xyz)*hill(a.xz)*(1.+1.8*pow(max(0.,1.-fw),6.)),min(1.,beam.w*1.4)):1.;hot=c.rgb*sun*d.x*gl*(.72+.75*fw*fw*fw*(1.-.6*white*(1.-exp(-b.w))));top=c.rgb*sky;low=c.rgb*dirt;red=c.rgb*lamp*c.w;}`;
const SMOKE_F=`precision highp sampler3D;varying vec3 v,go;flat varying vec4 at,k1,k2;flat varying vec3 p,s,hot,top,low,red;uniform sampler3D fluff;uniform vec3 haze;
void main(){float a=dot(v,v),b=dot(p,v),h=b*b-a*(dot(p,p)-1.);if(h<=0.)discard;h=sqrt(h);float t0=max((-b-h)/a,0.),t1=(-b+h)/a;if(go.y<0.)t1=min(t1,k2.z/go.y);if(t1<=t0)discard;
  float dt=(t1-t0)/k1.x,st=dt*length(go),k=k1.y*st,see=1.;vec3 sum=vec3(0.);
  // look at the fluff no closer than the steps are apart. Anything smaller falls between two of them, comes out different every frame, and twinkles
  float mip=max(at.w,log2(st*8.+.001));
  for(int i=0;i<6;i++){float part=min(1.,k1.x-float(i));if(part<.02)break;float t=t0+dt*(float(i)+.5*part);vec3 q=p+v*t;float e=1.-dot(q,q);vec2 f=textureLod(fluff,at.xyz+go*t,mip).rg;
    float m=clamp((e-.5)*k2.x+.5+(f.r-.5)*k2.y*min(e*5.,1.),0.,1.);if(m<.004)continue;
    // how much smoke the sun came through to get here. White smoke passes a lot of it along, black keeps it
    float u=dot(q,s),m2=clamp((e-.84*u-.676)*k2.x*.45+.5+(f.g-.5)*k2.y*.7,0.,1.),w=k1.z*((sqrt(u*u+e)-u)*.24+m2*.62),x=1.-exp(-m*k*part);
    vec3 lit=hot*mix(exp(-w),1./(1.+w*(.62+.05*w)),k1.w)+mix(low,top,.5+.5*clamp(q.y+.25,-1.,1.))*(.35+.65/(1.+k1.z*(.16+.62*m2)))+red;sum+=see*x*lit;see*=1.-x;if(see<.03)break;}
  float o=1.-see;if(o<.004)discard;gl_FragColor=vec4(mix(sum/o,haze,k2.w),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*o,o);}`;
const tips=v=>v.tips??=(()=>{const o=v.o,e=o.engine,P=v.P,q=v.hung;
  // one that sits in the bed has its own stack, straight up off the turbo
  if(!v.tail_&&q&&o.body.style==='kei'&&v.has('bed engine')&&(e.kind==='gas'||e.kind==='diesel')&&!v.no?.has('engine')){const big=clamp(Math.sqrt(e.torque/(e.cylinders||8)/36),.82,1.22);return[{p:[.27*big,Math.max(q.belt+.62,v.rb+1.13)+.02,v.zl+.31],d:[0,1,0],r:.036}]}
  return[v.tail_||{p:[P.half*.6,P.belly+.10,-P.tail+.02],d:[0,-.06,-1],r:.034}]})();

const floorAt=(w,x,z)=>w.height?w.height(x,z):w.ground(x,z);
const /* what color a thick cloud of each is. They mix the way paint does, not the way light does: a little black in the white and it's gray. So what gets added up is how much each one soaks up for what it bounces */
  soaks=c=>c.map(v=>(1-v)*(1-v)/(2*v)),SOOT=soaks([.062,.054,.046]),OILY=soaks([.36,.46,.62]),MILK=soaks([.86,.87,.88]),BREATH=soaks([.93,.94,.95]);
// how fast it spreads out, for every meter it goes. How much of the first stretch shows, from the pipe on out, since the puffs come in along the far end of it. And the faintest one worth drawing
const WIDEN=.25,STREAM=[1,1,.85,.7],FAINT=.022;
class Smoke{
  constructor(tr){this.tr=tr;this.wx=this.wz=0;this.live=[];this.spare=[];this.pipes=[];this.shown=[];this.cards=null;this.thin=FAINT;this.beat=0;this.v=[0,0,0];this.lamps=[[0,0,0],[0,0,0]];this.quality(tr.q||{})}
  quality(q){[this.reach,this.steps,this.most]=REACH[clamp(q.shade??2,0,3)]}
  // what goes on the graphics chip. None of it's there until there's something to draw, or a truck with a tailpipe
  ready(){if(this.cards)return this.cards;const N=this.N=64,g=this.g=new T.InstancedBufferGeometry(),b=this.b=new T.InstancedInterleavedBuffer(new Float32Array(N*20),20);b.setUsage(T.DynamicDrawUsage);this.sent={start:0,count:0};
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);['a','b','c','d','e'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(b,4,i*4)));g.instanceCount=0;const v=()=>({value:new T.Vector3()});
    this.u={fluff:{value:Smoke.fluff??=fluff()},haze:v(),sun:v(),sky:v(),dirt:v(),lamp:{value:new T.Vector3(1,.10,.045)},air:{value:AIR},...Sunup.G,dot1:{value:.002}};
    const c=this.cards=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:this.u,vertexShader:SMOKE_V(),fragmentShader:SMOKE_F}));
    c.frustumCulled=false;c.renderOrder=6;c.visible=false;c.matrixAutoUpdate=false;this.tr.scene.add(c);this.light();App.gl.initTexture(Smoke.fluff);App.gl.compile(c,App.cam,this.tr.scene);return c}
  // while the map's still loading: anything with a tailpipe gets it all put together now, so the first puff isn't the one that waits. It takes a tenth of a second, which is six frames, and sooner or later they all smoke
  static warm(tr,sim){if(sim.units.some(e=>e.u.lungs))(tr.smoke??=new Smoke(tr)).ready()}
  // one speck of it, too small to see, for the loading screen to draw (Trail.rehearse)
  speck(on){if(this.cards){this.cards.visible=on;this.g.instanceCount=on?1:0}}
  // the same sun and sky everything else is standing in
  light(){const L=this.L=this.tr.L,k=1/Math.PI,on=(u,h,s)=>u.value.set(...lin(h).map(v=>v*s));on(this.u.haze,L.haze,1);on(this.u.sun,L.sun,L.key*k*1.15);on(this.u.sky,L.over,L.fill*k*1.5);on(this.u.dirt,L.under,L.fill*k*1.1);sunny(Smoke.fluff,SUN)}
  // every number a puff needs, there from the start. Nothing gets made while you're driving
  make(){return{x:.1,y:.1,z:.1,dx:.1,dy:.1,dz:.1,K:.1,r:.1,r0:.1,ax:.1,ay:.1,az:.1,up:.1,hot:.1,soot:.1,oil:.1,milk:.1,fog:.1,all:.1,had:.1,t:.1,ox:.1,oy:.1,oz:.1,s:.1,Lx:.1,Ly:.1,Lz:.1,L:.1,sun:.1,dim:.1,sun1:.1,dim1:.1,quick:.1,g:.1,far:.1,k:.1,wide:.1,steps:.1,n:0,rank:0,going:false,pipe:null,to:null,from:null}}
  // one nobody's using, or the faintest one there is
  puff(){const l=this.live;if(!this.spare.length){if(l.length<this.most)return this.make();let w=0;for(let i=1;i<l.length;i++)if(l[i].all/l[i].r<l[w].all/l[w].r)w=i;this.drop(l[w],w)}return this.spare.pop()}
  // take one out of the line, and let the ones on either side of it find each other
  drop(p,i=this.live.indexOf(p)){const l=this.live;if(p.to)p.to.from=p.from;if(p.from)p.from.to=p.to;if(p.pipe?.last===p)p.pipe.last=null;p.to=p.from=p.pipe=null;for(let j=i+1;j<l.length;j++)l[j-1]=l[j];l.length--;this.spare.push(p)}
  /* everything coming out of every pipe on this rig. A jet slows down as fast as it spreads out: how fast it's going times how wide it is stays the same the whole way.
     It comes out in one stream, so the first stretch gets drawn as one (link) and the puffs fade in as they come out the far end of it. Have them pop out of the pipe whole, ten times a second, and it looks like a strobe */
  blow(dt,sim,view){const c=sim.ch,F=c.R,T0=tips(view),w=this.tr.w,ease=1-Math.exp(-dt*22);let n=0;for(const e of sim.units){if(!e.u.lungs)continue;const i=n++,tip=T0[Math.min(i,T0.length-1)],q=e.puff,d=tip.d,k=this.pipes[i]??={x:[0,0,0],v:[0,0,0],d:[0,0,0],f:0,id:0,r:0,K:.05,rate:9,on:false,last:null,soot:0,oil:0,milk:0,fog:0,gust:[0,0,0,0,0],parts:STREAM.map(()=>this.make())};
      k.soot+=(q.soot-k.soot)*ease;k.oil+=(q.oil-k.oil)*ease;k.milk+=(q.raw+q.steam-k.milk)*ease;k.fog+=(q.fog-k.fog)*ease;const all=k.soot+k.oil+k.milk+k.fog,X=k.x[0],Z=k.x[2],x=c.at(tip.p,k.x),v=c.vel(x,k.v),D=k.d;D[0]=F[0]*d[0]+F[1]*d[1]+F[2]*d[2];D[1]=F[3]*d[0]+F[4]*d[1]+F[5]*d[2];D[2]=F[6]*d[0]+F[7]*d[1]+F[8]*d[2];k.r=tip.r;k.K+=(clamp(q.flow/(Math.PI*tip.r)*.42,.05,2)-k.K)*ease;
      // under water it only bubbles. And a truck that's fallen out of the world hasn't got a pipe to blow it out of
      if(!(all>=.006)||k.K!==k.K||x[0]!==x[0]||w.water!=null&&w.isWater(x[0],x[2])&&x[1]<(w.level?w.level(x[0],x[2]):w.water)){k.on=false;k.last=null;if(all!==all||k.K!==k.K){k.soot=k.oil=k.milk=k.fog=0;k.K=.05}continue}
      if(!k.on||Math.abs(x[0]-X)+Math.abs(x[2]-Z)>4){k.on=true;k.f=1;k.last=null}const rate=k.rate=clamp(7+6*k.K,8,15);k.f+=dt*rate;
      // about how wide it'll be when you can see it best, and how far apart they'll be by then, so the lumps in one line up with the lumps in the next
      const wide=Math.sqrt(tip.r*tip.r+1.2*WIDEN*k.K)+.12,h=.5/(wide*rate);
      while(k.f>=1){k.f-=1;const p=this.puff(),t=k.f/rate,r=Math.sqrt(tip.r*tip.r+2*WIDEN*k.K*t),go=(r-tip.r)/WIDEN,l=k.last,g=k.gust;
        // no two are the same, so it wanders and never quite makes a ball. But each one takes after the one before it, or they'd bunch up and leave holes
        for(let j=0;j<5;j++)g[j]+=(Math.random()-.5-g[j])*.4;const u=(1+.9*g[0])/rate;
        p.x=x[0]+D[0]*go;p.y=x[1]+D[1]*go;p.z=x[2]+D[2]*go;p.dx=D[0]+.8*g[2];p.dy=D[1]+.8*g[3];p.dz=D[2]+.8*g[4];p.K=k.K*(1+.35*g[1]);p.r=r;p.r0=tip.r;p.ax=v[0];p.ay=v[1];p.az=v[2];p.up=0;p.hot=q.hot;
        p.soot=k.soot*u;p.oil=k.oil*u;p.milk=k.milk*u;p.fog=k.fog*u;p.t=t;p.quick=rate;p.all=all*u;p.s=Math.random()*9;p.g=floorAt(w,p.x,p.z);p.n=k.id;p.sun=p.sun1=l?l.sun:AIR[30]*.4;p.dim=p.dim1=l?l.dim:1;p.going=false;p.pipe=k;p.rank=31-Math.clz32(++k.id&-k.id);p.Lx=D[0]*r;p.Ly=D[1]*r;p.Lz=D[2]*r;p.L=r;
        if(l){p.ox=l.ox-(D[0]*k.K/wide-v[0]*.55)*h;p.oy=l.oy-(D[1]*k.K/wide-v[1]*.55)*h;p.oz=l.oz-(D[2]*k.K/wide-v[2]*.55)*h;l.to=p;p.from=l}else{p.ox=Math.random()*9;p.oy=Math.random()*9;p.oz=Math.random()*9;p.from=null}p.to=null;k.last=p;this.live.push(p)}}}
  // the wind it blows around in comes off the last fire, if anything's burning. burn is a list of fires, or just true where the land's burnt and nothing's lit
  drift(dt,sim){const c=sim.ch,F=c.R,V=c.v,P=sim.P,w=this.tr.w,l=this.live,b=w.burn?.at?.(-1),G=AIR[29]*.75,wx=this.wx=(b?.x??.8)*G,wz=this.wz=(b?.z??.6)*G,breeze=.05*Math.hypot(wx,wz),time=AIR[28],cold=clamp((12-sim.amb)/24,0,1),gone=Math.exp(-dt/lerp(.40,2.6,cold)),old=Math.exp(-dt/4),milk=Math.exp(-dt/lerp(2.2,6,cold)),last=Math.exp(-dt*1.5),ease=1-Math.exp(-dt*3.2),
      half=P.half*1.25,roof=(P.roof||1)+.1,tall=roof-(P.belly||0),fast=Math.hypot(V[0],V[2]);
    for(let i=l.length-1;i>=0;i--){const p=l[i],s=p.K/p.r,dx=p.x-c.x[0],dy=p.y-c.x[1],dz=p.z-c.x[2],X=Math.abs(F[0]*dx+F[3]*dy+F[6]*dz),Y=F[1]*dx+F[4]*dy+F[7]*dz,back=-P.tail-F[2]*dx-F[5]*dy-F[8]*dz;p.t+=dt;
      /* the air right behind a truck gets dragged along with it and rolls up the back of it, which is why the tailgate's always filthy. How much of that this one's in */
      const in_=back>-.6&&X<half&&Y<roof+.5?(1-X/half*X/half)*clamp((roof+.5-Y)*2,0,1):0,tow=in_*.78/(1+Math.max(0,back-tall*.8)/2.2),roll=in_*fast*.62*clamp(1.2-back/(tall*1.7),0,1)*clamp((roof-Y)/(tall*.4),0,1),turn=.10+.30*Math.min(1.2,p.r),q=p.s;
      p.ax+=(wx+(V[0]-wx)*tow+turn*Math.sin(p.z*1.9+time*1.7+q*5)-p.ax)*ease;p.ay+=(V[1]*tow*.5+roll+turn*.6*Math.sin(p.x*2.1+time*1.3+q*3)-p.ay)*ease;p.az+=(wz+(V[2]-wz)*tow+turn*Math.sin(p.x*1.7-time*1.5+q*7)-p.az)*ease;
      // hot goes up, until it's mixed with so much cold air that it isn't
      const warm=p.hot*p.r0/p.r;p.up+=dt*(19*warm/(1+warm)-p.up*(.7+.25*s/p.r));p.x+=dt*(p.dx*s+p.ax);p.y+=dt*(p.dy*s+p.ay+p.up);p.z+=dt*(p.dz*s+p.az);
      // it pulls in the air around it. The bigger it gets, the bigger the swirls that can get hold of it, so it comes apart faster and faster
      p.r+=dt*(WIDEN*s+(.22+.75*breeze)*Math.sqrt(p.r)+.17*tow*fast);
      if(p.n++%6===0)p.g=floorAt(w,p.x,p.z);const f=p.g+p.r*.55;if(p.y<f)p.y+=(f-p.y)*Math.min(1,dt*9);
      p.soot*=old;p.oil*=old;p.milk*=milk;p.fog*=gone;if(p.t>8){p.soot*=last;p.oil*=last;p.milk*=last;p.fog*=last}
      // two that have drifted into each other don't need to be two. The junior one gives its smoke to its neighbors a bit at a time, and then it's gone
      const A=p.to,B=p.from;p.all=p.soot+p.oil+p.milk+p.fog;if(p.t>.3&&(A||B&&!(p.pipe.on&&p.pipe.last===p))&&(!A||A.rank>p.rank)&&(!B||B.rank>p.rank)){const a=A?Math.hypot(A.x-p.x,A.y-p.y,A.z-p.z):1e9,e=B?Math.hypot(B.x-p.x,B.y-p.y,B.z-p.z):1e9;if(!p.going&&Math.min(a,e)<p.r*(.62+.9*smooth(.5,2,p.t))){p.going=true;p.had=p.all}
        if(p.going){const g=p.all<p.had*.04?1:1-Math.exp(-dt*(5+6*smooth(.5,1.5,p.t))),h=e/(a+e);if(A)this.give(p,A,g*(B?h:1));if(B)this.give(p,B,g*(A?1-h:1));if(g===1){this.drop(p,i);continue}const o=1-g;p.soot*=o;p.oil*=o;p.milk*=o;p.fog*=o;p.all*=o}}
      if(p.t>13||p.x!==p.x||p.t>.4&&p.all*1.25<FAINT*.7*p.r*p.r)this.drop(p,i)}}
  give(p,q,k){q.soot+=p.soot*k;q.oil+=p.oil*k;q.milk+=p.milk*k;q.fog+=p.fog*k;q.all+=p.all*k}
  // how each one lies next to the one ahead of it, and what's between it and the sun
  link(dt,sim){const l=this.live,c=sim.ch,F=c.R,P=sim.P,S=SUN,sx=F[0]*S.x+F[3]*S.y+F[6]*S.z,sy=F[1]*S.x+F[4]*S.y+F[7]*S.z,sz=F[2]*S.x+F[5]*S.y+F[8]*S.z,soft=1-Math.exp(-dt*7),glow=1-Math.exp(-dt*8);this.beat^=1;
    for(let i=l.length-1;i>=0;i--){const p=l[i],k=p.pipe,A=p.to?.going?p.to.to:p.to,on=!A&&k.on&&k.last===p;let x=p.Lx,y=p.Ly,z=p.Lz,d=p.L,want=0;
      // stretch it toward the next one, so a fast jet is a rope and not a string of beads. The newest one reaches for the end of the pipe. A quarter longer than the gap is what lies flattest
      if(A||on){const X=A?A.x-p.x:k.x[0]-p.x,Y=A?A.y-p.y:k.x[1]-p.y,Z=A?A.z-p.z:k.x[2]-p.z,h=Math.hypot(X,Y,Z);if(h>.01&&h<6){x=X;y=Y;z=Z;d=h;const u=clamp(p.t*2.5,0,1);want=h*(1.25-.35*u)+p.r*.35*u}}
      const m=Math.max(p.r,want)/d*(x*p.Lx+y*p.Ly+z*p.Lz<0?-1:1),e=p.t<.3?1:soft;p.Lx+=(x*m-p.Lx)*e;p.Ly+=(y*m-p.Ly)*e;p.Lz+=(z*m-p.Lz)*e;p.L=Math.hypot(p.Lx,p.Ly,p.Lz);if(p.L<p.r){const g=p.r/Math.max(p.L,1e-6);p.Lx*=g;p.Ly*=g;p.Lz*=g;p.L=p.r}
      // half of them get a fresh look at the sun each frame, and they all ease toward the last thing they saw
      p.sun+=(p.sun1-p.sun)*glow;p.dim+=(p.dim1-p.dim)*glow;if((i&1)!==this.beat)continue;
      // is the truck in the way of the sun
      const dx=p.x-c.x[0],dy=p.y-c.x[1],dz=p.z-c.x[2];let t0=0,t1=40;for(let j=0;j<3;j++){const o=F[j]*dx+F[3+j]*dy+F[6+j]*dz,s=j?j===1?sy:sz:sx,v=Math.abs(s)<1e-4?1e-4:s,a=((j?j===1?P.belly||0:.1-P.tail:P.half*-.95)-o)/v,b=((j?j===1?(P.roof||1)*.9:P.nose-.2:P.half*.95)-o)/v;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))}p.sun1=AIR[30]*(1-.88*clamp((t1-t0)/(p.r*2+.15),0,1));
      // and the rest of the smoke
      let w=0;for(let j=0;j<l.length;j++){const q=l[j];if(q===p)continue;const X=q.x-p.x,Y=q.y-p.y,Z=q.z-p.z,s=X*S.x+Y*S.y+Z*S.z;if(s<=q.r*.2)continue;const e=X*X+Y*Y+Z*Z-s*s,R=q.r*q.r;if(e<R)w+=.8*q.all/R*(1-e/R)*Math.min(1,s/(q.r+p.r*.5))}p.dim1=.12*Math.exp(-w*.25)+.88*Math.exp(-w*.8)}
    // the first stretch, before it breaks up into puffs. It stays put on the end of the pipe, bends with the wind, and thins out where the puffs come in
    for(const k of this.pipes){const q=k.last;if(!k.on||!q)continue;const n=STREAM.length,len=(Math.sqrt(k.r*k.r+3.6*WIDEN*k.K/k.rate)-k.r)/WIDEN,D=k.d,v=k.v,all=k.soot+k.oil+k.milk+k.fog,lift=q.hot*k.r/(k.r+WIDEN*len*.5);for(let i=0;i<n;i++){const p=k.parts[i],s=len*(i+.5)/n,r=p.r=k.r+WIDEN*s,L=p.L=Math.max(r,len*1.7/n),m=len/n*r/k.K*STREAM[i],u=(r*r-k.r*k.r)/(2*WIDEN*k.K),uu=u*u;
        p.x=k.x[0]+D[0]*s+.8*uu*(this.wx-v[0]);p.y=k.x[1]+D[1]*s+uu*(9.5*lift/(1+lift)-.8*v[1]);p.z=k.x[2]+D[2]*s+.8*uu*(this.wz-v[2]);p.Lx=D[0]*L;p.Ly=D[1]*L;p.Lz=D[2]*L;p.soot=k.soot*m;p.oil=k.oil*m;p.milk=k.milk*m;p.fog=k.fog*m;p.all=all*m;p.ox=q.ox;p.oy=q.oy;p.oz=q.oz;p.sun=q.sun;p.dim=q.dim;p.g=q.g;p.t=0;p.quick=0}}}
  // how much each one stops, with the faint ones let go, and what the whole lot costs: looks for every dot on the screen. most: the most steps any of them gets
  tally(l,n,most){const lo=this.thin;let sum=0;for(let i=0;i<n;i++){const p=l[i];if(p.k<=lo*1.4){p.steps=0;continue}const o=1-Math.exp(-1.2*p.k*smooth(lo,lo*3,p.k));p.steps=1+(most-1)*smooth(.12,.8,o);sum+=p.wide*p.steps}return sum}
  draw(sim,view,cam){const c=sim.ch,F=c.R,P=sim.P,l=this.shown,ce=cam.position,W=cam.matrixWorldInverse.elements,M=cam.projectionMatrix.elements,e0=M[0],e5=M[5],kx=1/Math.hypot(e0,1),ky=1/Math.hypot(e5,1),lit=view.U?.lit.value>.5,tint=(App.ctl?.brake||0)>.1?.13:.035;let n=0;
    if(lit){const y=lerp(P.belly||0,P.roof||1,.34),v=this.v;v[1]=y;v[2]=.04-P.tail;v[0]=P.half*.72;c.at(v,this.lamps[0]);v[0]=-v[0];c.at(v,this.lamps[1])}
    for(const p of this.live)l[n++]=p;for(const k of this.pipes)if(k.on&&k.last)for(const p of k.parts)l[n++]=p;
    const all=n;n=0;for(let j=0;j<all;j++){const p=l[j],x=p.x-ce.x,y=p.y-ce.y,z=p.z-ce.z,D=x*x+y*y+z*z,far=p.far=Math.sqrt(D);
      // nobody wants to look at the inside of a cloud. It thins out in front of your face. And a new puff fades in while it's still in the stream
      const k=p.k=1.25*p.all/(p.r*p.L)*smooth(p.r*1.3+.4,p.r*2.2+2.6,far)*(p.quick?smooth(.3,2.6,p.t*p.quick):1);if(k<FAINT)continue;
      // off the edge of the screen, or behind you
      const X=W[0]*x+W[4]*y+W[8]*z,Y=W[1]*x+W[5]*y+W[9]*z,Z=W[2]*x+W[6]*y+W[10]*z,R=p.L;if(Z>R||(Math.abs(X)*e0+Z)*kx>R||(Math.abs(Y)*e5+Z)*ky>R)continue;
      const a=(p.Lx*x+p.Ly*y+p.Lz*z)/far,near=Math.max(.06*D,D-p.r*p.r);p.wide=Math.min(1,.785*p.r*Math.sqrt(Math.max(p.r*p.r,R*R-a*a))*e0*e5/near);
      // farthest first. They hardly ever change places, so it's quicker to slide each one in than to sort
      let i=n++;while(i>0&&l[i-1].far<far){l[i]=l[i-1];i--}l[i]=p}
    // the limit. Over it, everything gets fewer steps, and past that the faintest ones go, a little more each frame until it fits
    this.thin=Math.max(FAINT,this.thin*.97);let cost=this.tally(l,n,this.steps),less=1;for(let i=0;i<4&&cost>this.reach*2;i++){this.thin*=1.35;cost=this.tally(l,n,this.steps)}if(cost>this.reach){less=this.reach/cost;if(less<.6)this.thin=Math.min(.6,this.thin*1.06)}this.cost=cost*less;
    /* open country draws everything slid over by this much, so that's where it has to go on the graphics chip */const O=this.tr.org,ox=O?.x||0,oz=O?.z||0,o=this.b.array;let m=0;for(let i=0;i<n&&m<this.N;i++){const p=l[i];if(!p.steps)continue;const s=1/p.all,q=p.soot*s,a=p.oil*s,w=p.milk*s,f=p.fog*s,j=m++*20;let glow=0;if(lit)for(const X of this.lamps){const x=p.x-X[0],y=p.y-X[1],z=p.z-X[2],d=x*x+y*y+z*z;glow+=clamp(.2-1.6*(x*F[2]+y*F[5]+z*F[8])/Math.sqrt(d+.01),0,1)*tint/(.10+d)}
      o[j]=p.x-ox;o[j+1]=p.y;o[j+2]=p.z-oz;o[j+3]=p.r;o[j+4]=p.Lx;o[j+5]=p.Ly;o[j+6]=p.Lz;o[j+7]=Math.min(14,p.k*smooth(this.thin,this.thin*3,p.k));
      for(let e=0;e<3;e++){const x=SOOT[e]*q+OILY[e]*a+MILK[e]*w+BREATH[e]*f;o[j+8+e]=1+x-Math.sqrt(x*x+2*x)}o[j+11]=Math.min(glow,3);o[j+12]=p.sun*p.dim;o[j+13]=.35+1.05*smooth(0,.25,p.t);o[j+14]=p.g;o[j+15]=Math.max(1,p.steps*less);o[j+16]=p.ox;o[j+17]=p.oy;o[j+18]=p.oz;o[j+19]=.6-.6*smooth(0,.2,p.t)+smooth(.8,4.5,p.t)}
    this.u.dot1.value=2/(e5*App.gl.domElement.height);this.g.instanceCount=m;this.cards.visible=m>0;if(m){const b=this.b;this.sent.count=m*20;b.updateRanges.length=0;b.updateRanges.push(this.sent);b.needsUpdate=true}}
  update(dt,sim,view,cam){const U=sim.units;let on=this.live.length>0;for(let i=0;!on&&i<U.length;i++){const q=U[i].puff;on=!!q&&q.soot+q.oil+q.raw+q.steam+q.fog>.006}if(!on){if(this.cards)this.cards.visible=false;return}
    this.ready();if(this.L!==this.tr.L)this.light();if(dt>0){dt=Math.min(dt,.1);this.drift(dt,sim);this.blow(dt,sim,view);this.link(dt,sim)}this.draw(sim,view,cam)}
  clear(){while(this.live.length)this.drop(this.live.at(-1),this.live.length-1);this.pipes.length=0;this.thin=FAINT;if(this.cards)this.cards.visible=false}
  free(){if(!this.cards)return;this.tr.scene.remove(this.cards);this.cards.material.dispose();this.g.dispose();this.cards=null}
}
/* This file loads ahead of nearly everything, which keeps it off the lines everybody else is changing. So the parts that hang on something wait until it's here, and game.js says when */
Smoke.hook=()=>{
  // where a rig's pipes end, in its own frame, and which way they point. The part that draws each pipe says so, since it's the one that knows
  const pipe0=RigView.prototype.exhaust,fit0=RigView.prototype.fit;
  RigView.prototype.exhaust=function(...a){pipe0.apply(this,a);const end=this.zT-.03;this.tail_={p:[this.rx-.095,this.ry(end)-.093,end-.035],d:[0,-.06,-1],r:.034}};
  RigView.prototype.fit=function(q){fit0.call(this,q);this.hung=q;const B=this.block,{K,m}=this,st=this.o.body.style;if(this.tail_||!B||this.has('stack')||this.cart||this.no.has('engine')||!/^(gas|diesel)$/.test(this.o.engine.kind))return;
    // a little one with the motor under its bed gets a short pipe out the back
    if(st==='kei'&&!this.has('bed engine')){const x=this.rx-.07,z=this.zT-.02,y=this.ry(z)-.055;K.add(m.exh,pipe(Stack.back(this,[[x,this.rb,this.zl-.12],[x,y,z+.18],[x,y,z]]),.019,7));K.add(m.black,put(cyl(.0165,.004,8),x,y,z-.0005,PI/2));this.tail_={p:[x,y,z],d:[0,-.04,-1],r:.019}}if(st!=='buggy')return;
    // a motor hanging out in the open at the back gets a stinger
    const x=B.x1+.075,y=B.top-.30,z=this.zT-.12,p=[x-.06,y+.20,z],n=[x-.02,y+.10,z+.30];K.add(m.exh,pipe(Stack.back(this,[[x,y-.02,B.z0+.02],n]),.024,7));K.add(m.exh,put(cyl(.026,Math.hypot(p[0]-n[0],p[1]-n[1],p[2]-n[2]),9,.046),(p[0]+n[0])/2,(p[1]+n[1])/2,(p[2]+n[2])/2,Math.atan2(p[2]-n[2],p[1]-n[1])));K.add(m.black,put(cyl(.040,.004,9),...p,Math.atan2(p[2]-n[2],p[1]-n[1])));
    const l=Math.hypot(p[1]-n[1],p[2]-n[2]);this.tail_={p,d:[0,(p[1]-n[1])/l,(p[2]-n[2])/l],r:.040}}
  // it goes wherever the ground goes: made with it, moved with it, put away with it. In free roam the sky says how warm it is, too. A job says for itself
  const{update,free,fresh,quality}=Trail.prototype;Trail.prototype.update=function(dt,sim,view,cam){update.call(this,dt,sim,view,cam);if(!view)return;if(this.L!==this.L_){this.L_=this.L;if(!App.job)sim.amb=mercury(this.L,App.map)}(this.smoke??=new Smoke(this)).update(dt,sim,view,cam)};
  Trail.prototype.fresh=function(...a){this.smoke?.clear();return fresh.apply(this,a)};Trail.prototype.free=function(){this.smoke?.free();this.smoke=null;free.call(this)};Trail.prototype.quality=function(q){quality.call(this,q);this.smoke?.quality(q)}};
