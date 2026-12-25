/* A wildfire. A ragged line of flame that walks across the hills with the wind. It climbs into the trees where they're thick, stays low in the grass, and won't cross a road or a creek by itself.
   Behind it the ground is black. It's hot to be near, and it's on your map, because somebody up in a plane is calling it in. */
"use strict";
const FLAME=()=>{const F=raw(new T.LatheGeometry([[0,0],[.30,.08],[.44,.28],[.27,.62],[0,1]].map(q=>new T.Vector2(...q)),5));return withColor(F,(x,y,z,i,yc)=>mixc(mixc(lin('#ffe6a0'),lin('#ffab3d'),smooth(.02,.30,yc)),lin('#d9501f'),smooth(.30,.88,yc)))};
class Fire{
  constructor(tr){this.T=tr;this.w=tr.w;this.t=0;this.line=[];this.lit=[];this.sm=[];this.speed=0;this.last=-1e9;this.done=this.w.burn?.front??-1e9;this.near=0;this.grown=1;const s=tr.scene,add=o=>{o.frustumCulled=false;s.add(o);return o};
    this.f=add(new T.InstancedMesh(FLAME(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}),300));this.f.count=0;this.f.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // smoke, embers and glow are all flat cards that face you. kind: 0 smoke, 1 ember, 2 glow
    const N=this.N=190,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.a=new T.InstancedBufferAttribute(new Float32Array(N*4),4);this.b=new T.InstancedBufferAttribute(new Float32Array(N*4),4);for(const q of[this.a,this.b])q.setUsage(T.DynamicDrawUsage);g.setAttribute('a',this.a);g.setAttribute('b',this.b);g.instanceCount=0;this.g=g;const L=tr.L;
    this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{haze:{value:new T.Vector3(...lin(L.haze))},dark:{value:new T.Vector3(...lin(L.hour==='night'?'#241c18':'#5b5048'))},air:{value:AIR}},
      vertexShader:'attribute vec4 a,b;varying vec2 q;varying vec4 v;varying float far;void main(){q=position.xy;v=b;vec4 c=viewMatrix*vec4(a.xyz,1.);far=-c.z;float s=sin(b.w),k=cos(b.w);c.xy+=mat2(k,s,-s,k)*position.xy*a.w;gl_Position=projectionMatrix*c;}',
      fragmentShader:`varying vec2 q;varying vec4 v;varying float far;uniform vec3 haze,dark;uniform vec4 air[28];void main(){float d=length(q);if(d>1.)discard;float f=1.-exp(-far*air[0].w*1.2);
if(v.x<.5){float a=smoothstep(1.,.25,d)*v.y*(1.-.75*f);vec3 c=mix(mix(dark,haze,.34+.5*f),vec3(.95,.36,.09),v.z);gl_FragColor=vec4(c*a,a);}
else if(v.x<1.5){float a=smoothstep(1.,.4,d)*v.y;gl_FragColor=vec4(vec3(1.,.55,.18)*a*1.5,0.);}
else{float a=pow(1.-d,2.2)*v.y*(1.-.5*f);gl_FragColor=vec4(vec3(1.,.46,.15)*a,0.);}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});this.cards=add(new T.Mesh(g,this.m));this.cards.renderOrder=6;
    this.lamp=tr.fireLamp||null;if(this.w.burn)this.walk(true)}
  // where the line is right now. s runs along it, and it bends with the same noise that decides what's black
  edge(s,front=this.w.burn.front){const w=this.w,B=w.burn;let u=front;for(let i=0;i<4;i++){const x=u*B.x-s*B.z,z=u*B.z+s*B.x;u+=.7*(front+46*w.n(x*.011+7,z*.011)+15*w.n(x*.047,z*.047+3)-u)}return[u*B.x-s*B.z,u*B.z+s*B.x]}
  walk(all){const w=this.w,B=w.burn;this.line.length=0;this.tall=[];for(let s=-1430;s<=1430;s+=6){const[x,z]=this.edge(s);if(Math.max(Math.abs(x),Math.abs(z))>1018){this.line.push(null);this.tall.push(0);continue}this.line.push([x,z]);const q=w.roadHere(x,z),wood=clamp(w.woods.at(x,z),0,1);let h=(.8+5.6*Math.pow(wood,1.3)*(.55+.6*h2(s|0,3,5)))*this.grown;if(q&&q[0]<ROADS[q[4].kind].w+.9||w.creekNear(x,z)&&w.cd<w.cw+1.5||w.burnt(x+B.x*9,z+B.z*9)>.8)h=0;this.tall.push(h)}}
  /* light something. h: how tall it burns, secs: how long. The drip torch uses this */
  light(x,z,h=1.4,secs=60){this.lit.push({x,z,h,t:0,secs,y:this.w.height(x,z)});if(this.lit.length>260)this.lit.shift()}
  // 0 cool, 1 you're in it
  heat(x,z){let m=0;const at=(a,b,h)=>{const d=Math.hypot(a-x,b-z);if(d<4+h*3.4)m=Math.max(m,smooth(4+h*3.4,1.2+h*.35,d)*Math.min(1,.35+h*.22))};for(let i=0;i<this.line.length;i++)if(this.line[i]&&this.tall[i])at(this.line[i][0],this.line[i][1],this.tall[i]);for(const l of this.lit)if(l.t<l.secs)at(l.x,l.z,l.h*Math.min(1,l.t/3));return m}
  far(x,z){let d=1e9;for(let i=0;i<this.line.length;i++)if(this.line[i])d=Math.min(d,Math.hypot(this.line[i][0]-x,this.line[i][1]-z));return d}
  tick(dt,p,cam){this.t+=dt;const w=this.w,t=this.t,B=w.burn;if(this.speed&&B){B.front+=this.speed*dt;if(t-this.last>.7){this.last=t;this.walk()}
      // what it's been over turns black: the ground a patch at a time, the trees a lot at a time
      if(B.front-this.done>9){const from=this.done;this.done=B.front;let n=0;for(let i=0;i<this.line.length;i+=3){const l=this.line[i];if(!l||Math.hypot(l[0]-p[0],l[1]-p[2])>120)continue;if(n++<14)this.T.redo(l[0]-B.x*6,l[1]-B.z*6,13)}const W=this.T.wood;for(const[k,o]of W.lots){if(!o)continue;const i=Math.floor((k+2048)/4096),j=k-i*4096,u=(i*128+64)*B.x+(j*128+64)*B.z;if(Math.abs(u-B.front)<150&&Math.hypot(i*128+64-p[0],j*128+64-p[2])<420){this.T.scene.remove(o);o.dispose();W.lots.delete(k)}}W.at=null}}
    // the closest stretch of it gets drawn
    const c=cam.position,near=[];for(let i=0;i<this.line.length;i++){const l=this.line[i],h=this.tall[i];if(!l||!h)continue;const d=Math.hypot(l[0]-c.x,l[1]-c.z);if(d<330)near.push([d,l[0],l[1],h,i])}for(const l of this.lit){l.t+=dt;if(l.t>l.secs+4)continue;const d=Math.hypot(l.x-c.x,l.z-c.z);if(d<260)near.push([d,l.x,l.z,l.h*smooth(0,3.5,l.t)*smooth(l.secs+4,l.secs-6,l.t),9000+Math.round(l.x*7+l.z*13)])}near.sort((a,b)=>a[0]-b[0]);
    const M=Fire.M??=new T.Matrix4(),Q=Fire.Q??=new T.Quaternion(),E=Fire.E??=new T.Euler(),V=Fire.V??=V3(),S=Fire.S??=V3();let n=0;const bx=B?.x||0,bz=B?.z||0;
    for(const[d,x,z,h,id]of near){const k=d<45?5:d<110?3:2;if(n+k>300)break;const y=(id<9000?w.far.at(x,z,w):w.height(x,z))-.1;for(let q=0;q<k;q++){const a=h2(id,q,2)*6.283,r=(q?.5+1.9*h2(id,q,3):0)*Math.min(1.4,.3+h*.4),ph=t*(3.6+2.2*h2(id,q,4))+id*1.7+q*2.1,tall=h*(q?.42+.4*h2(id,q,5):1)*(.78+.2*Math.sin(ph)+.14*Math.sin(ph*2.3+1)),wide=(.34+h*.20)*(q?.75:1)*(1.05-.18*Math.sin(ph));M.compose(V.set(x+Math.cos(a)*r,y,z+Math.sin(a)*r),Q.setFromEuler(E.set(.22*bz+.13*Math.sin(ph*.7),a+t*.5,-.22*bx+.13*Math.cos(ph*.9))),S.set(wide,tall,wide));this.f.setMatrixAt(n++,M)}}
    this.f.count=n;touch(this.f.instanceMatrix,0,n*16);
    // cards: glow close to the ground, smoke going up and over, embers in between
    let m=0;const put=(x,y,z,s,k,al,g,r)=>{if(m>=this.N)return;this.a.setXYZW(m,x,y,z,s);this.b.setXYZW(m,k,al,g,r);m++};
    const few=near.filter((q,i)=>i%2===0).slice(0,16);for(const[d,x,z,h]of few)put(x,w.far.at(x,z,w)+h*.45,z,2.4+h*1.5,2,.30*(.86+.14*Math.sin(t*9+x)),0,0);
    const src=near.filter(q=>q[3]>1.2);const step=Math.max(1,Math.floor(src.length/34));for(let i=0,c2=0;i<src.length&&c2<34;i+=step,c2++){const[d,x,z,h,id]=src[i],yy=w.far.at(x,z,w);for(let q=0;q<3;q++){const life=5.5+4*h2(id,q,7),u=(t/life+h2(id,q,8))%1,s=(1.1+h*.45)*(1+4.6*u),wd=u*u*17+u*4;put(x+bx*wd+Math.sin(t*.3+id+q)*1.2,yy+h*.7+u*(9+h*3.4),z+bz*wd+Math.cos(t*.27+id)*1.2,s,0,.62*smooth(0,.14,u)*(1-u)*(1-u*.4),.5*Math.max(0,1-u*4.5),id+q+t*.12)}}
    const em=near.slice(0,30);for(let i=0;i<46&&em.length;i++){const[d,x,z,h,id]=em[(i*7)%em.length],life=2.2+2*h2(i,1,9),u=(t/life+h2(i,2,9))%1,k=Math.floor(t/life+h2(i,2,9)),a=h2(i,k&255,4)*6.283,r=.6+2.6*u;put(x+Math.cos(a+u*3)*r+bx*u*u*9,w.far.at(x,z,w)+h*.5+u*(5+h*1.8),z+Math.sin(a+u*3)*r+bz*u*u*9,.035+.03*h2(i,k&255,6),1,(1-u)*smooth(0,.06,u),0,0)}
    this.g.instanceCount=m;for(const q of[this.a,this.b])touch(q,0,m*4);
    if(this.lamp){const l=near[0];this.lamp.intensity=l?90*smooth(70,8,l[0])*Math.min(1.6,.3+l[3]*.3)*(.86+.1*Math.sin(t*9.1)*Math.sin(t*3.7)+.07*Math.sin(t*17.3+1)):0;if(l)this.lamp.position.set(l[1],w.far.at(l[1],l[2],w)+2.2+l[3]*.5,l[2])}
    this.near=near.length?near[0][0]:1e9;if((this.snd=(this.snd||0)+dt)>.12){this.snd=0;Sound.bed?.('fire',.95*smooth(130,6,this.near),.86,.5,'sky')}}
  free(){this.T.scene.remove(this.f,this.cards);this.f.dispose();this.f.geometry.dispose();this.f.material.dispose();this.g.dispose();this.m.dispose()}
  // how somebody in a plane would draw it: a red line with teeth on the side that's already burned
  chart(g,X,Y,s){const B=this.w.burn;if(!B)return;g.lineJoin=g.lineCap='round';for(const[c,lw]of[['#e8dcc4a0',7],['#b8371f',3.4]]){g.strokeStyle=c;g.lineWidth=lw*s;g.beginPath();let on=0;this.line.forEach((l,i)=>{if(!l){on=0;return}if(i%2&&on)return;on?g.lineTo(X(l[0]),Y(l[1])):g.moveTo(X(l[0]),Y(l[1]));on=1});g.stroke()}
    g.lineWidth=2.4*s;g.beginPath();this.line.forEach((l,i)=>{if(!l||i%5)return;g.moveTo(X(l[0]),Y(l[1]));g.lineTo(X(l[0])+B.x*7*s,Y(l[1])+B.z*7*s)});g.stroke()}
}
