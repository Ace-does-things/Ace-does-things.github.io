/* Low cloud: the gray kind that settles on a ridge until the treetops go soft and disappear into it, and the torn strips of it that hang partway up a hillside after rain.
   It's done the cheap way. Four cloud shapes get piled up out of plain round lumps once, while the map loads, drawn small, blurred, and kept as one little picture. After that a cloud is two or three flat cards with that picture on them, one behind another, so a tree that stands between two of them is half gone.
   All of them together are one thing to draw, and nobody works out any real cloud. The light on it is live, so it goes pink when the sun does.
   Where it goes is wherever the land is: on the high spots in the far window (wilds.js), the same ones every time you come by. How much of it there is goes by the weather. It thins out to nothing before you get there, so you never drive inside one. */
"use strict";
const Scud=(()=>{
/* ---------- the picture ----------
   Each shape is four times as wide as it's tall. r, g: which way that bit of it faces. b: how little cloud there is on top of it, which is how much daylight gets that far down. a: how thick it is */
const PX=256,PY=64,ROWS=4;let pic=null;
const paint=()=>{if(pic)return pic;const d=new Uint8Array(PX*PY*ROWS*4);for(let s=0;s<ROWS;s++){const D=new Float32Array(PX*PY),lump=(x,y,r,k=1)=>{r*=1.45;const x0=Math.max(0,Math.floor((x-r)*64)),x1=Math.min(PX-1,(x+r)*64),y0=Math.max(0,Math.floor((y-r)*64)),y1=Math.min(PY-1,(y+r)*64);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const u=(i+.5)/64-x,v=(j+.5)/64-y,e=1-(u*u+v*v)/(r*r);if(e>0)D[i+j*PX]+=k*e*e}},arch=(x,m,w)=>Math.max(0,1-((x-m)/w)**2);
    // a long low one with a row of puffs along the top, a heaped one with a plume going up, one with two heaps, and one that's coming to pieces
    if(s===0){for(let i=0;i<15;i++)lump(.34+3.32*i/14,.20+.03*h2(i,1),.15);for(let i=0;i<8;i++){const x=.52+2.96*i/7+.22*(h2(i,2)-.5),a=arch(x,2,2.1),r=(.13+.15*h2(i,3))*(.6+.4*a);lump(x,.22+.9*r+.12*h2(i,4)*a,r,1.1)}}
    else if(s<3)for(let i=0;i<30;i++){const x=.34+3.32*h2(i,s,3),a=s===1?Math.max(arch(x,1.35,.95),.45*arch(x,2.6,1.25)):Math.max(.72*arch(x,1.0,.8),arch(x,2.85,.95)),t=h2(i,s,4);lump(x,.19+.52*t*a,.10+.13*(1-t*.55)*(.4+.6*a)+.03*h2(i,s,5))}
    else for(let i=0;i<46;i++){const c=Math.floor(h2(i,6)*5),x=.48+.76*c+.24*(h2(c,7)-.5)+.52*(h2(i,8)-.5),y=.40+.22*(h2(c,9)-.5)+.12*(h2(i,10)-.5)+.16*(x-.48-.76*c);lump(x,y,.06+.10*h2(i,11),.75)}
    const A=new Float32Array(PX*PY),B=new Float32Array(PX*PY);for(let i=0;i<PX;i++){let over=0;for(let j=PY-1;j>=0;j--){const k=i+j*PX,a=(1-Math.exp(-1.15*D[k]))*smooth(0,9,Math.min(i*.6,(PX-1-i)*.6,j,PY-1-j));A[k]=a;over+=a/64;B[k]=Math.exp(-over*5.2)}}
    const blur=(o,r)=>{const t=new Float32Array(o.length);for(const[dx,dy]of[[1,0],[0,1]]){for(let j=0;j<PY;j++)for(let i=0;i<PX;i++){let v=0;for(let e=-r;e<=r;e++)v+=o[clamp(i+e*dx,0,PX-1)+clamp(j+e*dy,0,PY-1)*PX];t[i+j*PX]=v/(2*r+1)}o.set(t)}};blur(A,2);blur(A,1);blur(B,3);
    for(let j=0;j<PY;j++)for(let i=0;i<PX;i++){const k=i+j*PX,at=(a,b)=>A[clamp(a,0,PX-1)+clamp(b,0,PY-1)*PX],o=(k+s*PX*PY)*4;d[o]=127.5-127.5*clamp((at(i+2,j)-at(i-2,j))*1.9,-1,1);d[o+1]=127.5-127.5*clamp((at(i,j+2)-at(i,j-2))*1.9,-1,1);d[o+2]=255*clamp(B[k],0,1);d[o+3]=255*clamp(A[k],0,1)}}
  pic=new T.DataTexture(d,PX,PY*ROWS,T.RGBAFormat);pic.magFilter=pic.minFilter=T.LinearFilter;pic.needsUpdate=true;return pic};

/* ---------- the cards ----------
   Each one turns to face you and is cut into strips, and every strip knows how high the ground is under it. That's how a cloud lies down along a hill with no hard line where the two meet */
const COLS=18,V=(COLS+1)*2,U={air:{value:AIR},pic:{value:null},tx:{value:null},lit:{value:new T.Vector3()},dim:{value:new T.Vector3()},sun:{value:new T.Vector3()},warm:{value:0},gray:{value:0}},
  // which layer of its cloud a card is, front to back. The ones in front go away first with distance, when there's nothing left to see between them
  OUT=[[650,1050],[1200,1900],[3000,3650]],NEAR=[135,300],THICK=[.74,.84,.96];
const cards=n=>{const g=new T.BufferGeometry(),ix=[];for(let c=0;c<n;c++)for(let i=0;i<COLS;i++){const o=c*V+i*2;ix.push(o,o+2,o+1,o+1,o+2,o+3)}g.setIndex(ix);for(const[k,s]of[['position',3],['size',4],['q',4],['on',2]]){const a=new T.BufferAttribute(new Float32Array(n*V*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}g.setDrawRange(0,0);
  const m=new T.Mesh(g,new T.ShaderMaterial({name:'scud',fog:false,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:U,
    vertexShader:`attribute vec4 size,q;attribute vec2 on;varying vec3 w;varying vec4 c;varying vec3 e;varying vec2 r;
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec2 d=cameraPosition.xz-p.xz;float l=max(length(d),1.);d/=l;r=vec2(d.y,-d.x);p.xz+=d*size.z;float D=l-size.z;
float a=smoothstep(${NEAR.map(v=>v.toFixed(1)).join()},D)*(1.-(q.w<.5?smoothstep(${OUT[0].map(v=>v.toFixed(1)).join()},l):q.w<1.5?smoothstep(${OUT[1].map(v=>v.toFixed(1)).join()},l):smoothstep(${OUT[2].map(v=>v.toFixed(1)).join()},l)));
// looked down on from high up, a card would show that it's flat
a*=1.-smoothstep(.34,.62,(cameraPosition.y-p.y-size.y)/max(D,1.));
w=p+vec3(r.x*(q.x-.5)*size.x,q.y*size.y,r.y*(q.x-.5)*size.x);c=vec4(q.xyz,size.w);e=vec3(on.x,on.y*a,size.x);gl_Position=on.y*a<.004?vec4(0.,0.,-2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`precision highp float;uniform vec4 air[34];uniform sampler2D pic,tx;uniform vec3 lit,dim,sun;uniform float warm,gray;varying vec3 w;varying vec4 c;varying vec3 e;varying vec2 r;
${T.ShaderChunk.haze}
void main(){vec2 m=vec2(c.x*e.z,w.y);vec4 n=texture2D(tx,m*vec2(.0021,.0029)+vec2(c.w*.731+air[7].x*.0009,c.w*.37));float f=(n.r-.58)*1.1+(n.a-.45)*.6;
// the picture only knows about where there's cloud. The noise tears at it, and hardly touches the thick of it
vec4 k=texture2D(pic,vec2(c.x+(n.g-.5)*.03,(c.z+clamp(c.y+(n.b-.5)*.13+f*.05,.02,.98))*.25));
float a=smoothstep(.20,.56,k.a+f*(.80-.60*k.a))*smoothstep(.02,.16,k.a)*smoothstep(-8.,34.,w.y-e.x+f*34.)*e.y;if(a<.004)discard;
vec3 v=w-cameraPosition;float l=length(v);v/=l;vec3 s=air[0].xyz;vec2 b=k.rg*2.-1.+(n.gb-.5)*.9;float nz=sqrt(max(0.,1.-dot(b,b)));vec3 N=vec3(r.x*b.x-v.x*nz,b.y,r.y*b.x-v.z*nz);
// bright on top, gray underneath, and the side the sun's on
float day=clamp(.04+.60*k.b+.44*dot(N,s)+f*.42,0.,1.);vec3 o=mix(dim*(.80+.24*k.b),lit,day);
// on a gray day there's no telling where the top of it stops and the sky starts
o=mix(o,hazeTint(v),gray*smoothstep(.10,.62,c.y+f*.2));
// thin edges light up when the sun's behind it
float g=max(dot(v,s),0.);g*=g;o=1.-(1.-min(o,vec3(.97)))*(1.-clamp(sun*warm*g*g*(.10+.50*(1.-a)),0.,.9));
o=mix(o,hazeTint(v),hazeAmount(v*l,l));gl_FragColor=vec4(o,a);${T.ShaderChunk.corners}}`}));m.frustumCulled=false;m.renderOrder=-2;m.visible=false;return m};

/* ---------- where it sits ----------
   640 m squares. In each one: the highest spot, if it stands above what's around it, the high ground in each quarter of it, which only gray days reach down to, and a place partway up a side. need: how cloudy it has to be before this one's there */
const S=640,REACH=3650,SKY={clear:.30,overcast:.80,rain:1,snow:.92,deep:.95,fog:.5,mud:.62,smoke:0},Y=new Float32Array(100),
  find=(W,i,j)=>{let hi=-1e9,lo=1e9,b=0,mean=0;const X=e=>(i+(e%10+.5)/10)*S,Z=e=>(j+((e/10|0)+.5)/10)*S,ring=(x,z,r,n)=>{let v=0;for(let a=0;a<n;a++)v+=W.at(x+Math.cos(a*TAU/n)*r,z+Math.sin(a*TAU/n)*r)/n;return v},o=[],r=k=>h2(i,j,k);for(let e=0;e<100;e++){const y=Y[e]=W.at(X(e),Z(e));if(y>hi){hi=y;b=e}if(y<lo)lo=y}
    {const x=X(b),z=Z(b),up=hi-ring(x,z,380,8);if(up>24)o.push({x,z,y:hi,up,row:Math.floor(r(71)*2.99),w:430+300*r(72)+1.1*Math.min(up,160),h:66+52*r(73)+.20*Math.min(up,160),sink:.60,need:clamp(r(74)*1.05-.22*smooth(60,170,up),0,1),seed:r(75)*9,layers:3})}
    mean=.5*ring((i+.5)*S,(j+.5)*S,560,6)+.5*ring((i+.5)*S,(j+.5)*S,1000,8);
    for(let n=0;n<4;n++){b=-1;for(let e=0;e<100;e++)if((e%10>4)===(n%2>0)&&(e>49)===(n>1)&&(b<0||Y[e]>Y[b]))b=e;const x=X(b),z=Z(b),up=Y[b]-mean,q=n*6;if(up<34||o.some(s=>Math.hypot(s.x-x,s.z-z)<250))continue;o.push({x,z,y:Y[b],up,row:Math.floor(r(92+q)*2.99),w:400+260*r(93+q),h:62+44*r(94+q),sink:.58,need:clamp(.50+.42*r(95+q)-.20*smooth(40,130,up),.33,1),seed:r(96+q)*9,layers:3})}
    if(hi-lo>90){const u=(i+.15+.7*r(86))*S,v=(j+.15+.7*r(87))*S,y=W.at(u,v);if(y>lo+22&&y<hi-26)o.push({x:u,z:v,y:y+20,up:0,row:3,w:460+380*r(88),h:44+30*r(89),sink:.35,need:.34+.66*r(90),seed:r(91)*9,layers:2})}
    return o.map(s=>({...s,k:0}))};
const at_=V3();
const O={on:true,trail:null,mesh:null,
  leave(){this.trail=null;this.mesh?.removeFromParent();this.squares=null;this.shown=[]},
  move(tr){this.leave();this.trail=tr;const w=tr.w;if(!w.open_||!w.wide)return;U.pic.value=paint();U.tx.value=Billow.top?.material.uniforms.tx.value;/* the same bumps the sea of clouds is made of. It always goes first */const n=[12,22,36,50][tr.q?.land??2]||36;if(!this.mesh||this.n!==n){if(this.mesh){this.mesh.geometry.dispose();this.mesh.material.dispose()}this.mesh=cards(this.n=n)}this.squares=new Map();this.shown=[];this.fresh=3;this.was=null;this.mesh.geometry.setDrawRange(0,0);tr.scene.add(this.mesh)},
  // how cloudy it is down low, 0 to 1. None over the desert, and none around the lookout, which has its own
  much(tr){const L=tr.L,m=tr.mood_||[];return(SKY[L.sky]??.5)*(1-smooth(.2,.6,m[4]||0))*(1-smooth(0,.5,Billow.k))},
  tick(tr,cam,dt){if(this.trail!==tr)this.move(tr);const M=this.mesh,Q=this.squares;if(!Q||!M)return;const c=cam.getWorldPosition(at_),e=cam.matrixWorld.elements,yaw=Math.atan2(-e[8],-e[10]),half=Math.atan(Math.tan(cam.fov*DEG/2)*cam.aspect*1.25)+.20,W=tr.w.wide,L=tr.L,amt=this.on?this.much(tr):0,warm=this.fresh>0;if(warm)this.fresh--;
    // look over a square or two at a time, the closest first
    const I=Math.floor(c.x/S),J=Math.floor(c.z/S);let n=warm?40:2;if(W.i1>W.i0)for(let e=0;e<7&&n;e++)for(let j=J-e;j<=J+e&&n;j++)for(let i=I-e;i<=I+e&&n;i+=Math.abs(j-J)===e?1:Math.max(1,2*e)){const K=i+','+j;if(Q.has(K)||!W.has(i*S-400,j*S-400)||!W.has(i*S+S+400,j*S+S+400))continue;Q.set(K,find(W,i,j));n--}
    if(Q.size>420)for(const K of Q.keys()){const[i,j]=K.split(',');if(Math.abs(i-I)>8||Math.abs(j-J)>8)Q.delete(K)}
    // each one comes and goes over a few seconds
    let moving=false;const l=this.list??=[];l.length=0;for(const q of Q.values())for(const s of q){const d=s.d=Math.hypot(s.x-c.x,s.z-c.z),to=d<REACH?clamp((amt-s.need)*9,0,1):0;if(s.k!==to){s.k=warm?to:s.k+(to-s.k)*(1-Math.exp(-dt*.5));if(Math.abs(to-s.k)<.004)s.k=to;else moving=true}if(s.k>0&&d<REACH)l.push(s)}
    M.visible=warm||l.length>0;if(!M.visible)return;
    const was=this.was;if(warm||!was||was.n!==l.length||Math.hypot(c.x-was.x,c.z-was.z)>4||Math.abs(Math.sin((yaw-was.yaw)/2))>.035||half>was.half+.02){this.was={x:c.x,z:c.z,n:l.length,yaw,half};this.lay(l,W,c,yaw,half)}else if(moving)this.fade();
    if((this.t=(this.t||0)-dt)>0&&!warm&&this.L===L.sky+L.hour)return;this.t=.5;this.L=L.sky+L.hour;
    const low=1-smooth(6,26,Math.asin(SUN.y)/DEG),night=L.hour==='night'?1:0;U.lit.value.set(...hexy(blend(L.cl,L.sun,.45*low))).multiplyScalar(.97);U.dim.value.set(...hexy(blend(L.cd,L.over,.28))).multiplyScalar(1-.16*low);U.sun.value.set(...hexy(L.glow)).multiplyScalar(1-.85*night);U.warm.value=(.35+.65*low)*(1-night)*(L.key>1.5?1:.25);U.gray.value=.85*(1-smooth(.9,1.7,L.key))},
  // every card that's wanted and that you could be looking at, the farthest first. If there are too many it's the far ones that go without
  lay(l,W,c,yaw,half){const g=this.mesh.geometry,{position:P,size:Z,q:A,on:G}=g.attributes,o=[];l.sort((a,b)=>a.d-b.d);const fx=Math.sin(yaw),fz=Math.cos(yaw);for(const s of l){const a=half+Math.atan2(s.w*.5,Math.max(1,s.d-s.w*.26));if(a<Math.PI&&((s.x-c.x)*fx+(s.z-c.z)*fz)/s.d<Math.cos(a))continue;for(let y=0;y<s.layers;y++){const lay=y+3-s.layers;if(s.d>OUT[lay][1])continue;if(o.length>=this.n)break;const f=[.26,.10,-.05][lay]*s.w;if(s.d-f<NEAR[0])continue;o.push({s,lay,f,d:s.d-f})}}
    o.sort((a,b)=>b.d-a.d);this.shown=o;let v=0;for(const q of o){const s=q.s,dx=(c.x-s.x)/s.d,dz=(c.z-s.z)/s.d,x0=s.x+dx*q.f,z0=s.z+dz*q.f,y0=s.y-s.h*s.sink,row=s.row>2?3:(s.row+q.lay)%3;for(let i=0;i<=COLS;i++){const u=i/COLS,X=x0+dz*(u-.5)*s.w,Z_=z0-dx*(u-.5)*s.w,y=W.at(X,Z_);for(let t=0;t<2;t++,v++){P.array[v*3]=s.x;P.array[v*3+1]=y0;P.array[v*3+2]=s.z;Z.array[v*4]=s.w;Z.array[v*4+1]=s.h;Z.array[v*4+2]=q.f;Z.array[v*4+3]=s.seed+q.lay*2.3;A.array[v*4]=u;A.array[v*4+1]=t;A.array[v*4+2]=row;A.array[v*4+3]=q.lay;G.array[v*2]=y;G.array[v*2+1]=s.k*THICK[q.lay]}}}
    for(const a of[P,Z,A,G]){a.clearUpdateRanges();touch(a,0,v*a.itemSize)}g.setDrawRange(0,o.length*COLS*6)},
  // only how strong each one is
  fade(){const G=this.mesh.geometry.attributes.on;let v=0;for(const q of this.shown)for(let i=0;i<V;i++,v++)G.array[v*2+1]=q.s.k*THICK[q.lay];G.clearUpdateRanges();touch(G,0,v*2)}};
return O})();
