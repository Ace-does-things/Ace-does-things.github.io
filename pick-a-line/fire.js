/* A wildfire. A ragged line of flame that walks across the hills with the wind. It climbs into the trees where they're thick, stays low in the grass, and won't cross a road or a creek by itself.
   Behind it the ground is black. It's hot to be near, and it's on your map, because somebody up in a plane is calling it in. */
"use strict";
// 1 up close, 0 far off. smooth only runs one way
const fade_=(far,near,x)=>1-smooth(near,far,x);
const FLAME=()=>{const F=raw(new T.LatheGeometry([[0,0],[.30,.08],[.44,.28],[.27,.62],[0,1]].map(q=>new T.Vector2(...q)),5));return withColor(F,(x,y,z,i,yc)=>mixc(mixc(lin('#ffe6a0'),lin('#ffab3d'),smooth(.02,.30,yc)),lin('#d9501f'),smooth(.30,.88,yc)))};
class Fire{
  constructor(tr){this.T=tr;this.w=tr.w;this.t=0;this.line=[];this.lit=[];this.last=-1e9;this.near=1e9;const s=tr.scene,add=o=>{o.frustumCulled=false;s.add(o);return o};
    this.f=add(new T.InstancedMesh(FLAME(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}),300));this.f.count=0;this.f.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // smoke, embers and glow are all flat cards that face you. kind: 0 smoke, 1 ember, 2 glow
    this.plumes=[];const N=this.N=236,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.a=new T.InstancedBufferAttribute(new Float32Array(N*4),4);this.b=new T.InstancedBufferAttribute(new Float32Array(N*4),4);for(const q of[this.a,this.b])q.setUsage(T.DynamicDrawUsage);g.setAttribute('a',this.a);g.setAttribute('b',this.b);g.instanceCount=0;this.g=g;const L=tr.L;
    this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{haze:{value:new T.Vector3(...lin(L.haze))},dark:{value:new T.Vector3(...lin(L.hour==='night'?'#241c18':'#4a413b'))},air:{value:AIR}},
      vertexShader:'attribute vec4 a,b;varying vec2 q;varying vec4 v;varying float far;void main(){q=position.xy;v=b;vec4 c=viewMatrix*vec4(a.xyz,1.);far=-c.z;float s=sin(b.w),k=cos(b.w);c.xy+=mat2(k,s,-s,k)*position.xy*a.w;gl_Position=projectionMatrix*c;}',
      fragmentShader:`varying vec2 q;varying vec4 v;varying float far;uniform vec3 haze,dark;uniform vec4 air[33];void main(){float d=length(q);if(d>1.)discard;float f=1.-exp(-far*air[0].w*1.2);
float a,o;vec3 c;
if(v.x>.2&&v.x<.4){a=o=smoothstep(1.,.15,d)*v.y*(1.-.6*f);c=mix(mix(dark,vec3(.44,.42,.39),v.z),haze,.08+.45*f);}
else if(v.x<.5){a=o=smoothstep(1.,.25,d)*v.y*(1.-.75*f);c=mix(mix(dark,haze,.22+.55*f),vec3(.95,.36,.09),v.z);}
else if(v.x<1.5){a=smoothstep(1.,.4,d)*v.y;o=a*.4;c=vec3(1.,.55,.18)*1.5;}
else{a=pow(1.-d,2.2)*v.y*(1.-.5*f);o=a*.72;c=vec3(1.,.40,.10);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
// faded last: fade it before the brightness curve and thin smoke comes out white
gl_FragColor=vec4(gl_FragColor.rgb*a,o);}`});this.cards=add(new T.Mesh(g,this.m));this.cards.renderOrder=6;
    this.lamp=tr.fireLamp||null;this.walk()}
  // where the edge of one fire is right now. s runs along it, and it bends with the same noise that decides what's black
  edge(b,s){const w=this.w,f=b.front-(b.curve||0)*s*s;let u=f;const at=u=>[(u+(b.u||0))*b.x-(s+(b.s||0))*b.z,(u+(b.u||0))*b.z+(s+(b.s||0))*b.x];for(let i=0;i<4;i++){const[x,z]=at(u);u+=.7*(f+46*w.n(x*.011+7,z*.011)+15*w.n(x*.047,z*.047+3)-u)}return[...at(u),u]}
  walk(){const w=this.w;this.line=[];for(const b of w.burn||[]){const c=b.curve||0,m=c?Math.min(1430,Math.sqrt(Math.max(1,b.front-(b.tail??-1430))/c)+30):1430;let on=null;for(let s=-m;s<=m;s+=6/Math.sqrt(1+(2*c*s)**2)){const[x,z,u]=this.edge(b,s);if(Math.max(Math.abs(x),Math.abs(z))>1018||b.tail!=null&&u<b.tail+4){if(on)this.line.push(null);on=null;continue}const q=w.roadHere(x,z),wood=clamp(w.woods.at(x,z),0,1),k=this.line.length;let h=(.8+5.6*Math.pow(wood,1.3)*(.55+.6*h2(s|0,3,5)))*(b.big??1);if(b.out||q&&q[0]<ROADS[q[4].kind].w+.9||w.creekNear(x,z)&&w.cd<w.cw+1.5||(w.burn.length>1||c)&&w.burnt(x+b.x*11,z+b.z*11)>.8)h=0;on={x,z,h,b,id:(s*1.7|0)+4000,at:w.burnt(x+b.x*11,z+b.z*11)>.8};this.line.push(on)}if(on)this.line.push(null)}}
  /* light something. h: how tall it burns, secs: how long. The drip torch uses this */
  light(x,z,h=1.4,secs=60){stir();const l={x,z,h,t:0,secs,y:this.w.height(x,z)};this.lit.push(l);if(this.lit.length>260)this.lit.shift();return l}
  /* what's burning right now, small enough to save, and putting it back. A job that's being picked up again has already lit what it could from its own notes, but those are rounded, and a torch line comes out of them
     with a few flames gone. The ones it did light stay the same ones, because the job may be holding on to them */
  burning(){const q=v=>Math.round(v*100)/100;return this.lit.filter(l=>l.t<l.secs+4).map(l=>[q(l.x),q(l.z),q(l.h),q(l.t),q(l.secs)])}
  relight(a){const old=this.lit;this.lit=[];for(const[x,z,h,t,secs]of a){let i=-1,d=1;old.forEach((l,k)=>{const e=Math.hypot(l.x-x,l.z-z)+Math.abs(l.h-h);if(e<d){d=e;i=k}});const l=i<0?this.light(x,z,h,secs):old.splice(i,1)[0];if(i>=0)this.lit.push(l);l.t=t;l.secs=secs}}
  // 0 cool, 1 you're in it
  heat(x,z){if(this.behind){this.behind=false;this.walk()}let m=0;const at=(a,b,h)=>{const d=Math.hypot(a-x,b-z);if(d<4+h*3.4)m=Math.max(m,fade_(4+h*3.4,1.2+h*.35,d)*Math.min(1,.35+h*.22))};for(const l of this.line)if(l&&l.h)at(l.x,l.z,l.h);for(const l of this.lit)if(l.t<l.secs)at(l.x,l.z,l.h*Math.min(1,l.t/3));return m}
  far(x,z){let d=1e9;for(const l of this.line)if(l&&l.h)d=Math.min(d,Math.hypot(l.x-x,l.z-z));return d}
  // jump ahead: minutes went by while you were busy
  skip(mins){for(const b of this.w.burn||[])if(b.v)b.front=Math.min(b.max??1e9,b.front+b.v*mins*b.slow_);this.last=-1e9}
  // the same time going by, all at once, with nobody looking. What it burned is worked out when somebody asks
  jump(t){const dt=t-this.t;if(!(dt>0))return;this.t=t;for(const b of this.w.burn||[])if(b.v){const m=b.max??1e9;if(b.front<m)b.front+=b.v*dt;if(b.front>=m){b.front=Math.min(b.front,m+b.v*.05);b.v=0}}for(const l of this.lit)l.t+=dt;this.behind=true}
  // a column of smoke you can see from the next ridge
  plume(x,z,h=1){const p={x,z,h,y:this.w.height(x,z),out:0};this.plumes.push(p);return p}
  // little fires burn down while you're busy too
  age(mins){for(const l of this.lit)l.t+=mins*60}
  tick(dt,p,cam){this.t+=dt;const w=this.w,t=this.t;let moved=false;for(const b of w.burn||[])if(b.v&&b.front<(b.max??1e9)){b.front+=b.v*dt;moved=true}else if(b.v){b.v=0;moved=true}
    if(moved&&t-this.last>.7){this.last=t;this.walk()}
    // what it's been over turns black: the ground a patch at a time, the trees a lot at a time
    for(const b of w.burn||[]){b.done??=b.front;if(b.front-b.done<9)continue;const jump=b.front-b.done;b.done=b.front;let n=0,i=0;for(const l of this.line){if(!l||l.b!==b||i++%3||Math.hypot(l.x-p[0],l.z-p[2])>120)continue;if(n++<14)this.T.redo(l.x-b.x*6,l.z-b.z*6,Math.min(30,13+jump*.4))}
      const W=this.T.wood;for(const[k,o]of W.lots){if(!o)continue;const i=Math.floor((k+2048)/4096),j=k-i*4096,X=i*128+64,Z=j*128+64;if(Math.hypot(X-p[0],Z-p[2])<430&&this.line.some(l=>l&&l.b===b&&Math.abs(l.x-X)<90+jump&&Math.abs(l.z-Z)<90+jump))W.lots.delete(k)}W.at=null}
    // the closest stretch of it gets drawn
    const c=cam.position,near=[];for(const l of this.line){if(!l||!l.h)continue;const d=Math.hypot(l.x-c.x,l.z-c.z);if(d<330)near.push([d,l.x,l.z,l.h*(l.up?1+1.5*smooth(0,.5,t-l.up)*fade_(3.4,1,t-l.up):1),l.id,d<95?l.y??=w.height(l.x,l.z):w.far.at(l.x,l.z,w)])}for(const l of this.lit){l.t+=dt;if(l.t>l.secs+4)continue;const d=Math.hypot(l.x-c.x,l.z-c.z);if(d<260)near.push([d,l.x,l.z,l.h*smooth(0,3.5,l.t)*fade_(l.secs+4,l.secs-6,l.t),Math.abs(Math.round(l.x*7+l.z*13)),l.y])}near.sort((a,b)=>a[0]-b[0]);
    const lite=this.T.q?.wood===0;const M=Fire.M??=new T.Matrix4(),Q=Fire.Q??=new T.Quaternion(),E=Fire.E??=new T.Euler(),V=Fire.V??=V3(),S=Fire.S??=V3();let n=0;const wind=w.burn?.at(-1),bx=wind?.x||0,bz=wind?.z||0;
    for(const[d,x,z,h,id,y0]of near){const k=lite?d<60?3:2:d<45?5:d<110?3:2;if(n+k>300)break;const y=y0-.1;for(let q=0;q<k;q++){const a=h2(id,q,2)*6.283,r=(q?.5+1.9*h2(id,q,3):0)*Math.min(1.4,.3+h*.4),ph=t*(3.6+2.2*h2(id,q,4))+id*1.7+q*2.1,tall=h*(q?.42+.4*h2(id,q,5):1)*(.78+.2*Math.sin(ph)+.14*Math.sin(ph*2.3+1)),wide=(.34+h*.20)*(q?.75:1)*(1.05-.18*Math.sin(ph));M.compose(V.set(x+Math.cos(a)*r,y,z+Math.sin(a)*r),Q.setFromEuler(E.set(.22*bz+.13*Math.sin(ph*.7),a+t*.5,-.22*bx+.13*Math.cos(ph*.9))),S.set(wide,tall,wide));this.f.setMatrixAt(n++,M)}}
    this.f.count=n;touch(this.f.instanceMatrix,0,n*16);
    // cards: glow close to the ground, smoke going up and over, embers in between
    let m=0;const put=(x,y,z,s,k,al,g,r)=>{if(m>=this.N)return;this.a.setXYZW(m,x,y,z,s);this.b.setXYZW(m,k,al,g,r);m++};
    const dark=this.T.L.hour==='night',few=near.filter((q,i)=>i%2===0).slice(0,dark?16:9);for(const[d,x,z,h,,y]of few)put(x,y+h*.45,z,2+h*1.4,2,(dark?.42:.26)*(.86+.14*Math.sin(t*9+x)),0,0);
    const src=near.filter(q=>q[3]>1.2);const step=Math.max(1,Math.floor(src.length/34));for(let i=0,c2=0;i<src.length&&c2<(lite?14:34);i+=step,c2++){const[d,x,z,h,id,yy]=src[i];for(let q=0;q<3;q++){const life=5.5+4*h2(id,q,7),u=(t/life+h2(id,q,8))%1,s=(1.1+h*.45)*(1+4.6*u),wd=u*u*17+u*4;put(x+bx*wd+Math.sin(t*.3+id+q)*1.2,yy+h*.7+u*(9+h*3.4),z+bz*wd+Math.cos(t*.27+id)*1.2,s,0,.92*smooth(0,.14,u)*(1-u)*(1-u*.3),.5*Math.max(0,1-u*4.5),id+q+t*.12)}}
    for(const p of this.plumes){const k=p.out?fade_(p.out+9,p.out,t):1;if(k<=0){p.dead=1;continue}for(let i=0;i<26;i++){const u=((t/42+(i+.5*h2(i,3,5))/26)%1),r=(1.9+21*u)*p.h**.6,wd=(9*u+58*u*u)*(.7+.3*p.h);put(p.x+(bx||.8)*wd+Math.sin(t*.13+i*2.1)*(.5+3*u),p.y+1.5+104*u**1.1*p.h**.7,p.z+(bz||.6)*wd+Math.cos(t*.11+i*1.7)*(.5+3*u),r,.3,.9*smooth(0,.04,u)*(1-u)**.55*k,smooth(0,.35,u),i*1.3+t*.05)}}if(this.plumes.some(p=>p.dead))this.plumes=this.plumes.filter(p=>!p.dead);
    const em=near.slice(0,30);for(let i=0;i<46&&em.length;i++){const[d,x,z,h,id,yy]=em[(i*7)%em.length],life=2.2+2*h2(i,1,9),u=(t/life+h2(i,2,9))%1,k=Math.floor(t/life+h2(i,2,9)),a=h2(i,k&255,4)*6.283,r=.6+2.6*u;put(x+Math.cos(a+u*3)*r+bx*u*u*9,yy+h*.5+u*(5+h*1.8),z+Math.sin(a+u*3)*r+bz*u*u*9,.035+.03*h2(i,k&255,6),1,(1-u)*smooth(0,.06,u),0,0)}
    this.g.instanceCount=m;for(const q of[this.a,this.b])touch(q,0,m*4);
    if(this.lamp){const l=near[0];this.lamp.intensity=l?(dark?80:20)*fade_(70,8,l[0])*Math.min(1.6,.3+l[3]*.3)*(.86+.1*Math.sin(t*9.1)*Math.sin(t*3.7)+.07*Math.sin(t*17.3+1)):0;if(l)this.lamp.position.set(l[1],l[5]+2.2+l[3]*.5,l[2])}
    this.near=near.length?near[0][0]:1e9;if((this.snd=(this.snd||0)+dt)>.12){this.snd=0;if(Sound.ac?.state==='running')Sound.bed('blaze',.9*fade_(210,7,this.near),1,.5,'sky');
      // every so often a whole tree goes up at once
      if(t>(this.next_||4)){this.next_=t+2.5+7*Math.random();const l=this.line[Math.floor(Math.random()*this.line.length)],d=l?Math.hypot(l.x-p[0],l.z-p[2]):1e9;if(l&&l.h>1.8&&d<240){l.up=t;const c=cam.matrixWorld.elements,s=((l.x-c[12])*c[0]+(l.z-c[14])*c[8])/Math.max(1,d);Sound.play('torch',{vol:.75*fade_(240,14,d),rate:.86+.3*Math.random(),pan:clamp(s,-1,1)*.7})}}}}
  free(){this.T.scene.remove(this.f,this.cards);this.f.dispose();this.f.geometry.dispose();this.f.material.dispose();this.g.dispose();this.m.dispose()}
  // how somebody in a plane would draw it: a red line with teeth on the side that's already burned
  chart(g,X,Y,s){g.lineJoin=g.lineCap='round';const L=this.line,run=()=>{g.beginPath();let on=0;L.forEach((l,i)=>{if(!l||l.at){on=0;return}on?g.lineTo(X(l.x),Y(l.z)):g.moveTo(X(l.x),Y(l.z));on=1})};for(const[c,lw]of[['#e8dcc4a0',7],['#b8371f',3.4]]){g.strokeStyle=c;g.lineWidth=lw*s;run();g.stroke()}
    g.lineWidth=2.4*s;g.beginPath();L.forEach((l,i)=>{if(!l||l.at||i%5)return;const q=2*(l.b.curve||0)*(l.z*l.b.x-l.x*l.b.z-(l.b.s||0)),u=l.b.x-q*l.b.z,v=l.b.z+q*l.b.x,m=7*s/Math.hypot(u,v);g.moveTo(X(l.x),Y(l.z));g.lineTo(X(l.x)+u*m,Y(l.z)+v*m)});g.stroke()}
}
