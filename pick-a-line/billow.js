/* The sea of clouds under one lookout in every world of open country (Atlas.crown picks the peak). Nothing in here goes by luck: if you're up there, so are they.
   It's three things, and none of them walks through the air a step at a time the way real cloud does:
     the top       one sheet of bumps that goes wherever the camera goes, out to the horizon, lit by whatever sun there is. One thing to draw
     the inside    a flat layer in the haze everything already wears (deck, art.js). It's what makes the hills go soft where they come up through the top, and what you drive through on the way up
     the ceiling   what you see from underneath: gray, and the sun's gone till you're above it
   It comes in over the last few miles to the peak, so the rest of the world keeps its own weather. */
"use strict";
const Billow=(()=>{
/* the bumps: round on top with creases between, like the top of a cauliflower. It repeats, and it's laid down three times at three sizes so you can't tell. r: how high, g and b: which way it leans, a: finer ones */
const SIZE=256;let pic=null;
const bumps=()=>{if(pic)return pic;const N=SIZE,H=new Float32Array(N*N),F=new Float32Array(N*N),lay=(o,cells,k,s)=>{const P=[];for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)P.push(i+.15+.7*h2(i,j,s),j+.15+.7*h2(j,i,s+9),.72+.5*h2(i,j,s+5));const q=cells/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x*q,v=y*q,a=Math.floor(u),b=Math.floor(v);let m=0;for(let d=-1;d<2;d++)for(let c=-1;c<2;c++){const i=a+c,j=b+d,t=((i%cells+cells)%cells+(j%cells+cells)%cells*cells)*3,X=u-P[t]-(i-(i%cells+cells)%cells),Y=v-P[t+1]-(j-(j%cells+cells)%cells),e=1-(X*X+Y*Y)/(P[t+2]*P[t+2]);if(e>m)m=e}o[x+y*N]+=k*Math.sqrt(m)}};
  lay(H,4,.50,1);lay(H,9,.30,2);lay(H,19,.20,3);lay(F,11,.5,4);lay(F,23,.3,5);lay(F,47,.2,6);
  const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=x+y*N,at=(a,b)=>{const q=(x+a&N-1)+(y+b&N-1)*N;return H[q]};d[k*4]=255*clamp(H[k],0,1);d[k*4+1]=127.5+127.5*clamp((at(1,0)-at(-1,0))*5,-1,1);d[k*4+2]=127.5+127.5*clamp((at(0,1)-at(0,-1))*5,-1,1);d[k*4+3]=255*clamp(F[k],0,1)}
  pic=new T.DataTexture(d,N,N,T.RGBAFormat);pic.wrapS=pic.wrapT=T.RepeatWrapping;pic.magFilter=T.LinearFilter;pic.minFilter=T.LinearMipmapLinearFilter;pic.generateMipmaps=true;pic.anisotropy=4;pic.needsUpdate=true;return pic};
// metres to a repeat of each size, and how tall the bumps are
const WIDE=[5300,1750,410],TALL=92,FAR_=15500;
// rings around the camera, close together near it and far apart far from it
const sheet=(rings,n)=>{const p=[],ix=[];for(let k=0;k<=rings;k++){const r=14*Math.pow(FAR_/14,k/rings);for(let i=0;i<n;i++){const a=(i+(k&1)*.5)/n*TAU;p.push(Math.cos(a)*r,0,Math.sin(a)*r);if(k){const b=(k-1)*n,c=k*n,j=(i+1)%n;k&1?ix.push(b+i,b+j,c+i,b+j,c+j,c+i):ix.push(b+i,c+j,c+i,b+i,b+j,c+j)}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g};
const U={air:{value:AIR},tx:{value:null},o0:{value:new T.Vector4()},o1:{value:new T.Vector4()},lit:{value:new T.Vector3()},dim:{value:new T.Vector3()},sun:{value:new T.Vector3()},far:{value:new T.Vector3()},k:{value:0},warm:{value:0},/* how far down the ground is under the top, close to the peak: 48 m to the dot */bed:{value:null},mid:{value:new T.Vector3()}};
const BED=128,STEP=48;
const SCALE=WIDE.map(v=>(1/v).toFixed(8)),HIGH=`uniform sampler2D tx;uniform vec4 o0,o1;
vec2 u0(vec2 p){return vec2(p.x*.82-p.y*.57,p.x*.57+p.y*.82)*${SCALE[0]}+o0.xy;}vec2 u1(vec2 p){return p*${SCALE[1]}+o0.zw;}vec2 u2(vec2 p){return p*${SCALE[2]}+o1.xy;}`;
const mat=(vs,fs,more)=>new T.ShaderMaterial({name:'billow',fog:false,toneMapped:false,transparent:true,uniforms:U,vertexShader:vs,fragmentShader:fs,...more});
const makeTop=low=>{const m=new T.Mesh(low?sheet(64,96):sheet(104,168),mat(`uniform vec4 air[34];${HIGH}varying vec3 w;varying float hi;
void main(){w=(modelMatrix*vec4(position,1.)).xyz;float l=length(position.xz),a=textureLod(tx,u0(w.xz),clamp(log2(l*${(.04*SIZE/WIDE[0]).toFixed(6)}),0.,6.)).r,b=textureLod(tx,u1(w.xz),clamp(log2(l*${(.04*SIZE/WIDE[1]).toFixed(6)}),0.,6.)).r;
hi=a*.5+b*.5;w.y=air[33].x+(hi-.60)*${TALL.toFixed(1)}*smoothstep(0.,160.,l);vec4 q=projectionMatrix*viewMatrix*vec4(w,1.);q.z=min(q.z,q.w*.99999);gl_Position=q;}`,
`precision highp float;uniform vec4 air[34];uniform vec3 lit,dim,sun,far,mid;uniform float k,warm;uniform sampler2D bed;${HIGH}varying vec3 w;varying float hi;
void main(){vec3 v=w-cameraPosition;float l=length(v);v/=l;vec2 p=w.xz;vec4 a=texture2D(tx,u0(p)),b=texture2D(tx,u1(p)),c=texture2D(tx,u2(p));
// which way this bit faces, out of all three sizes. The little ones go away with distance, or they'd sparkle
float near=exp(-l*.00045);vec2 ga=(a.gb-.5)*.4*${(SIZE/WIDE[0]).toFixed(5)},gb=(b.gb-.5)*.4*${(SIZE/WIDE[1]).toFixed(5)},gc=(c.gb-.5)*.4*${(SIZE/WIDE[2]).toFixed(5)};ga=vec2(ga.x*.82+ga.y*.57,-ga.x*.57+ga.y*.82);
vec2 g=(ga*.5+gb*.5)*${TALL.toFixed(1)}*1.5+gc*8.*near;vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 s=air[0].xyz;
// is there a taller one between here and the sun
vec2 to=normalize(s.xz+1e-5);float h=a.r*.5+b.r*.5,t1=texture2D(tx,u0(p+to*210.)).r*.5+texture2D(tx,u1(p+to*210.)).r*.5,t2=texture2D(tx,u1(p+to*85.)).r*.5+a.r*.5,low=1.-smoothstep(.12,.6,s.y);
float shut=smoothstep(.02,.26,max(t1-.10,t2)-h)*low,day=clamp(.42+(dot(n,s)-s.y)*mix(4.2,1.25,low)+(h-.66)*1.5*(1.-low),0.,1.)*(1.-.72*shut);
// light that soaks in and comes back out of the crests, most of all looking toward it
float f=max(dot(v,s),0.),soak=smoothstep(.42,.86,h+(c.r-.5)*.16*near);f*=f;
vec3 o=mix(dim*(.74+.34*soak),lit,day*(.34+.66*soak)),up=sun*(warm*(.03+.44*soak)*f*f*(1.-.8*shut)+.10*soak*day);o=1.-(1.-min(o,vec3(.97)))*(1.-clamp(up,0.,.9));
float x=1.-exp(-l*l*1.1e-8);o=mix(o,1.-(1.-far)*(1.-sun*.42*f*f*f*warm),x*.94);
float e=smoothstep(18.,120.,l);
// it thins out where it laps up on a hill, a little ragged
vec2 m=(w.xz-mid.xy)*${(1/(BED*STEP)).toFixed(8)}+.5;if(mid.z>0.&&min(min(m.x,m.y),min(1.-m.x,1.-m.y))>.004){float deep=w.y-air[33].x+texture2D(bed,m).r*120.-30.;e*=mix(1.,smoothstep(-3.,26.,deep+(c.a-.5)*22.+(b.a-.5)*10.),mid.z);}
gl_FragColor=vec4(o,k*e*smoothstep(-34.,4.,cameraPosition.y-air[33].x));}`,{side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=40;m.matrixAutoUpdate=true;return m};
const makeVeil=()=>{const m=new T.Mesh(new T.SphereGeometry(1500,24,16),mat(`varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);q.z=q.w*.99999;gl_Position=q;}`,
`precision highp float;uniform vec4 air[34];${HIGH}varying vec3 d;${T.ShaderChunk.haze}
void main(){vec3 r=normalize(d);float q=cameraPosition.y,a=deck(r*6e4,6e4);vec3 c=hazeTint(r);if(r.y>.02&&q<air[33].y){vec2 p=cameraPosition.xz+r.xz/r.y*(air[33].y-q);c*=1.+.16*(texture2D(tx,u1(p*2.)).r-.5)*smoothstep(.02,.3,r.y);}gl_FragColor=vec4(c,a);}`,{side:T.BackSide,depthWrite:false}));m.frustumCulled=false;m.renderOrder=39;return m};
const at_=V3();
const O={on:true,trail:null,k:0,under:0,at:null,was:null,bumps,
  // the peak for this world, or nothing. The crew works it out on their side, because it takes a moment
  leave(){this.trail=this.at=this.ask=this.was=null;this.k=this.under=0;AIR.fill(0,132,136);this.deep=null;U.mid.value.z=0;for(const m of[this.top,this.veil])m?.removeFromParent()},
  move(tr){this.leave();this.trail=tr;const w=tr.w;if(!w.atlas||!w.open_)return;this.ask=w.atlas.cr_?{ready:true,o:w.atlas.cr_}:w.crew.ask({do:'crown'});U.tx.value=bumps();const low=Hands.touch&&(tr.q?.land??2)<2||(tr.q?.land??2)<1;if(!this.top||this.low!==low){this.top?.geometry.dispose();this.top=makeTop(this.low=low)}this.veil??=makeVeil();for(const m of[this.top,this.veil]){tr.scene.add(m);m.visible=true}this.fresh=3},
  // how much of it there is at a spot, 0 to 1
  much(x,z){const c=this.at;return c?1-smooth(3900,6400,Math.hypot(x-c.x,z-c.z)):0},
  // how far down the ground is all around the peak, a square at a time, and only once the sheets around you are in. Till it's in, the edges are only sharper
  sound(tr){const C=this.at,w=tr.w,D=this.deep??={d:new Uint8Array(BED*BED).fill(255),n:0,i0:Math.round(C.x/STEP)-BED/2,j0:Math.round(C.z/STEP)-BED/2},s=D.slip;if(D.n>15){U.mid.value.set((D.i0+BED/2-.5)*STEP-(tr.org?.x||0),(D.j0+BED/2-.5)*STEP-(tr.org?.z||0),Math.min(1,U.mid.value.z+.02));return}
    if(!s){if(!w.waiting.size){const a=D.i0+(D.n%4)*32,b=D.j0+(D.n>>2)*32;D.slip=w.crew.ask({do:'strip',i0:a,j0:b,i1:a+32,j1:b+32,q:STEP,l:2})}return}
    if(!s.ready)return;if(!s.err)for(let j=0;j<32;j++)for(let i=0;i<32;i++)D.d[(D.n%4)*32+i+((D.n>>2)*32+j)*BED]=255*clamp((C.top-s.o.h[i+j*32]+30)/120,0,1);D.slip=null;if(++D.n>15){U.bed.value?.dispose();const t=U.bed.value=new T.DataTexture(D.d,BED,BED,T.RedFormat);t.magFilter=t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true}},
  /* How much sun gets to the camera: all of it, unless the clouds are between the two. Lens and Sunup ask */
  get sun(){return 1-this.under},
  tick(tr,cam,dt){if(this.trail!==tr)this.move(tr);if(!this.at){if(!this.ask?.ready){if(this.fresh-->0);else for(const m of[this.top,this.veil])if(m)m.visible=false;return}this.at=this.ask.o;tr.w.atlas.cr_??=this.at;if(!this.at)return}
    const c=cam.getWorldPosition(at_),L=tr.L,C=this.at,k=this.on?this.much(c.x,c.z):0,warm=this.fresh-->0,y=c.y-C.top;this.k=k;AIR[132]=C.top;AIR[133]=C.top-85;AIR[134]=.021*k*k;
    this.under=k*(1-smooth(-62,2,y));this.top.visible=warm||k>.01&&y>-36;this.veil.visible=warm||k>.01&&y<3;
    // underneath it's an overcast day. Somebody else sets the sun whenever the hour moves, so this goes by what they last set
    const s=tr.light.sun;if(this.was==null||Math.abs(s.intensity-this.was[1])>1e-6)this.was=[s.intensity,0];s.intensity=this.was[1]=this.was[0]*(1-.9*this.under);
    if(!this.top.visible&&!this.veil.visible)return;
    this.sound(tr);this.sail=(this.sail||0)+dt*2.6;const o=tr.org||{x:0,z:0},x=o.x-this.sail,z=o.z-this.sail*.45,f=(v,w)=>(v/w)%1;U.o0.value.set(f(x*.82-z*.57,WIDE[0]),f(x*.57+z*.82,WIDE[0]),f(o.x-this.sail*1.25,WIDE[1]),f(o.z-this.sail*.5,WIDE[1]));U.o1.value.set(f(o.x-this.sail*1.5,WIDE[2]),f(o.z-this.sail*.7,WIDE[2]),0,0);
    // the same colors the clouds in the sky have, brighter where the sun gets them
    const low=1-smooth(6,26,Math.asin(SUN.y)/DEG),night=L.hour==='night'?1:0;U.k.value=k;U.lit.value.set(...hexy(blend(L.cl,L.sun,.45*low))).multiplyScalar(.96);U.dim.value.set(...hexy(blend(L.cd,L.over,.45))).multiplyScalar(1-.18*low);U.far.value.set(...hexy(blend(L.haze,L.mid,.35)));U.sun.value.set(...hexy(L.glow)).multiplyScalar(1-.85*night);U.warm.value=(.35+.65*low)*(1-night);
    this.top.position.set(c.x,0,c.z);this.veil.position.set(0,0,0)}};
return O})();
