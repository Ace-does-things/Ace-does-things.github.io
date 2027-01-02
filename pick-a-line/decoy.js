/* Trees far enough away that you can't tell are pictures of trees.
   Each kind stands for its photo when a map opens: the whole tree, every finger on it, from WAYS sides and from two heights. A card that always faces the camera wears whichever photo was taken from nearest to where you are.
   Two pictures of each: what color it is, and which way every leaf faces. So the sun, the shade, the haze and the rain fall on a card the way they would on the tree, and it's still right when the hour changes.
   The second one also keeps how far forward each dot sits, so between one photo and the next the near boughs slide across the far ones, and then one melts into the other.

   Nothing swaps in one go. Whatever's coming shows up over the top of what's there, and only once it's all there does the old one go away underneath (fade). It's done with the samples inside each dot, so there's no speckle to see.
   near, here: a distance from the rig, in metres. */
"use strict";
const Decoy=(()=>{
const WAYS=8,RISE=[3,34].map(a=>a*PI/180),LO=-.06,HI=1.04,TALL=1.24,CW=128,CH=256,HALFWAY=3.5;
/* how wide the card has to be at the bottom, the middle and the top, so it doesn't cover any more sky than it has to. And how wide the photo is */
const outline=g=>{const P=g.attributes.position.array,mid=(LO+HI)/2,w=[0,0,.03],pts=[];for(let i=0;i<P.length;i+=3){const r=Math.hypot(P[i],P[i+2]);for(const e of RISE)pts.push([r,P[i+1]*Math.cos(e)+(HI-LO)*.5*(1-Math.cos(e)),r*Math.sin(e)])}
  // leaning back, near boughs come down the card and far ones go up it
  const all=[];for(const[r,y,s]of pts)all.push([r,y-s*.5],[r,y+s*.5],[r*.7,y-s*.7],[r*.7,y+s*.7]);
  for(const[r,y]of all)if(y>mid)w[1]=Math.max(w[1],Math.min(r*1.3,(r-w[2]*(y-mid)/(HI-mid))/Math.max(.25,1-(y-mid)/(HI-mid))));for(const[r,y]of all)if(y<=mid){const t=(mid-y)/(mid-LO);w[1]=Math.max(w[1],t<.1?r:0);w[0]=Math.max(w[0],t>.1?(r-w[1]*(1-t))/t:0)}
  const most=Math.max(...all.map(a=>a[0]));return{w:w.map(v=>Math.min(v+.012,most+.012)),most:most+.014}};
/* the photos. Colors get stored times how much of the dot is tree, so a smaller copy never picks up what's behind it */
const shoot=(gl,shapes)=>{const W=WAYS*CW,rows=shapes.length*RISE.length,H=rows*CH,film=(w,h,srgb,o)=>new T.WebGLRenderTarget(w,h,{colorSpace:srgb?T.SRGBColorSpace:T.NoColorSpace,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o}),mips={generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter},
    /* A phone's short on memory right when a map opens. So one row at a time gets taken with smooth edges, on a small piece of film, and printed onto the sheet. Which way the leaves face doesn't need to be as sharp */
    A=film(W,H,true,mips),B=film(W/2,H/2,false,mips),strip=[film(W,CH,true,{samples:4,depthBuffer:true}),film(W,CH,false,{samples:4,depthBuffer:true})],scene=new T.Scene(),cam=new T.OrthographicCamera(),size=shapes.map(outline);
  const mat=what=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{out_:{value:V3()},right:{value:V3()},up_:{value:V3()},wide:{value:1}},vertexShader:`attribute vec3 color;varying vec3 vC,vP;void main(){vC=color;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 out_,right,up_;uniform float wide;varying vec3 vC,vP;void main(){${what?`vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));n*=sign(dot(n,out_)+1e-5);gl_FragColor=vec4(vec3(dot(n,right),dot(n,up_),clamp(dot(vP,out_)/wide,-1.,1.))*.5+.5,1.);`:`gl_FragColor=vec4(vC*(gl_FrontFacing?1.:.52),1.);`}}`}),mats=[mat(0),mat(1)],mesh=new T.Mesh(shapes[0],mats[0]);mesh.frustumCulled=false;scene.add(mesh);
  const print=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{from:{value:null}},vertexShader:'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D from;varying vec2 vU;void main(){gl_FragColor=texture2D(from,vU);}'}),sheet=new T.Mesh(new T.PlaneGeometry(2,2),print),room=new T.Scene();sheet.frustumCulled=false;room.add(sheet);
  const was=gl.getRenderTarget(),auto=gl.autoClear,col=gl.getClearColor(new T.Color()),al=gl.getClearAlpha(),on=gl.shadowMap.enabled;gl.shadowMap.enabled=false;gl.autoClear=false;gl.setClearColor(0,0);const c=(LO+HI)/2;
  shapes.forEach((g,k)=>RISE.forEach((e,r)=>{const row=k*RISE.length+r,w=size[k].most;mesh.geometry=g;[A,B].forEach((F,q)=>{const f=strip[q],M=mesh.material=mats[q],U=M.uniforms;f.scissorTest=false;f.viewport.set(0,0,W,CH);gl.setRenderTarget(f);gl.clear();
    for(let a=0;a<WAYS;a++){const th=a/WAYS*TAU,out=V3(Math.cos(th)*Math.cos(e),Math.sin(e),Math.sin(th)*Math.cos(e)),right=V3(Math.sin(th),0,-Math.cos(th));U.out_.value.copy(out);U.right.value.copy(right);U.up_.value.copy(out).cross(right);U.wide.value=w;M.uniformsNeedUpdate=true;
      cam.left=-w;cam.right=w;cam.bottom=-TALL/2;cam.top=TALL/2;cam.near=0;cam.far=8;cam.updateProjectionMatrix();cam.position.set(0,c,0).addScaledVector(out,4);cam.lookAt(0,c,0);cam.updateMatrixWorld();f.scissorTest=true;f.viewport.set(a*CW,0,CW,CH);f.scissor.copy(f.viewport);gl.setRenderTarget(f);gl.render(scene,cam)}
    const z=q?2:1,last=row===rows-1;print.uniforms.from.value=f.texture;F.texture.generateMipmaps=last;F.viewport.set(0,row*CH/z,W/z,CH/z);gl.setRenderTarget(F);if(!row){F.viewport.set(0,0,W/z,H/z);gl.setRenderTarget(F);gl.clear();F.viewport.set(0,0,W/z,CH/z);gl.setRenderTarget(F)}gl.render(room,cam);F.viewport.set(0,0,W/z,H/z)})}));
  gl.setRenderTarget(was);gl.autoClear=auto;gl.setClearColor(col,al);gl.shadowMap.enabled=on;for(const o of[...strip,...mats,print,sheet.geometry])o.dispose();return{A,B,size,rows}};

/* ---------- melting one into another ---------- */
/* band: where it comes in (x, over y metres) and where it goes out (z, over w). A whole tree in this paint goes by how far it's standing from the rig */
const melt=(s,band)=>{s.uniforms.band=band;s.vertexShader=s.vertexShader.replace('#include <clipping_planes_pars_vertex>','#include <clipping_planes_pars_vertex>\nuniform vec4 band;varying float vFade;').replace('#include <project_vertex>',`{float r=distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,air[3].xz);vFade=min(smoothstep(band.x,band.x+band.y,r),1.-smoothstep(band.z,band.z+band.w,r));if(vFade<=0.)transformed*=0.;}
#include <project_vertex>`);s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\nvarying float vFade;float some(float a){\n#ifdef HARD\nreturn step(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.98+.01,a);\n#endif\nreturn a>=.99?1.:clamp(a+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.25*step(.01,a),0.,1.);}')};
/* How solid a dot is only says how many of its samples get painted. It mustn't end up in the picture, or the page behind shows through there */
const kept=o=>{o.onBeforeRender=g=>g.getContext().colorMask(true,true,true,false);o.onAfterRender=g=>g.getContext().colorMask(true,true,true,true);return o};
/* With smooth edges turned off there's only the one sample, so it has to be speckle after all */
const hard=m=>{if(!App.gl.getContextAttributes().antialias)m.defines={...m.defines,HARD:''};return m};
const fading=(m,band)=>{hard(m).alphaToCoverage=true;const own=m.userData.more;m.userData.more=s=>{own?.(s);melt(s,band);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=some(vFade);if(gl_FragColor.a<.01)discard;')};const key=m.customProgramCacheKey;m.customProgramCacheKey=function(){return key.call(this)+'melt'};return m};

/* ---------- the card ----------
   Way out there you can't tell one tree from the next, so there are fewer of them and each one's wider. Every tree has its own distance it bows out at, and it melts away when you get there.
   left: how much of the woods is still standing that far off. kind: which tree, and after the decimal point, how soon it goes */
const LEFT=[[110,170],[140,220],[190,300],[260,420],[1e6,2e6]],THIN=.42,left=(R,a)=>1-(1-THIN)*smooth(a[0],a[1],R);
const cardGeo=()=>{const p=[],ix=[0,1,2,2,1,3,2,3,4,4,3,5],g=new T.BufferGeometry();for(const y of[0,.5,1])p.push(-1,y,0,1,y,0);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g};
const paint=(R,band,thin)=>{const n=R.size.length,m=matte('#ffffff',{roughness:.96,side:T.DoubleSide,envMapIntensity:.35});hard(m).alphaToCoverage=true;const U={shotA:{value:R.A.texture},shotB:{value:R.B.texture},girth:{value:R.size.map(s=>new T.Vector4(...s.w,s.most))}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{thin});melt(s,band);s.vertexShader=s.vertexShader.replace('#include <clipping_planes_pars_vertex>',`#include <clipping_planes_pars_vertex>
attribute float kind;uniform vec2 thin;uniform vec4 girth[${n}];varying vec4 vAt;flat varying vec4 vPick,vTurn;flat varying vec3 vMix;varying float vStay;`).replace('#include <begin_vertex>',`
vec3 transformed;{float K=floor(kind),far_=smoothstep(thin.x,thin.y,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,air[3].xz));vec4 gi=girth[int(K+.5)];mat3 M=mat3(instanceMatrix);vec3 mid=vec3(0.,${((LO+HI)/2).toFixed(3)},0.),c=(modelMatrix*(instanceMatrix*vec4(mid,1.))).xyz,to=cameraPosition-c;
// which way the camera is, the way the tree sees it
vec3 v=vec3(dot(to,M[0])/dot(M[0],M[0]),to.y/M[1].y,dot(to,M[2])/dot(M[2],M[2]));float flat_=max(length(v.xz),1e-4),el=clamp(atan(v.y,flat_),-.5,1.1),az=atan(v.z,v.x),ce=cos(el),se=sin(el);vec2 d=v.xz/flat_;vec3 right=vec3(d.y,0.,-d.x),out_=vec3(d.x*ce,se,d.y*ce),up=vec3(-d.x*se,ce,-d.y*se);
float y=position.y,w=y<.25?gi.x:y<.75?gi.y:gi.z,h=(y-.5)*(${(HI-LO).toFixed(3)}*ce+2.*gi.w*abs(se));h=clamp(h,-${(TALL/2).toFixed(3)},${(TALL/2).toFixed(3)});w=min(w,gi.w);transformed=mid+right*position.x*w*(1.+.45*far_)+up*h;vStay=smoothstep(0.,.07,1.-${(1-.42).toFixed(2)}*far_-fract(kind)*.93);
{float a=air[7].x*1.1+instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;transformed.xz+=vec2(sin(a),cos(a*.83))*.0120*air[7].y*(1.+air[32].y*(1.6+2.2*sin(instanceMatrix[3].x*.045+instanceMatrix[3].z*.03-air[7].x*1.5)))*y*y;}
// the photo to either side of that, and how far past each one you are
float u=az*${(WAYS/TAU).toFixed(6)},a0=floor(u),f=u-a0,k=smoothstep(.5-MELT,.5+MELT,f);float a1=a0+1.,e=clamp((el-${RISE[0].toFixed(4)})/${(RISE[1]-RISE[0]).toFixed(4)},0.,1.);
float row=K*${RISE.length}.;vAt=vec4(position.x*w/gi.w*.5+.5,h/${TALL.toFixed(3)}+.5,gi.w,dot(to.xz,to.xz)<1e4?1.:0.);vPick=vec4(mod(a0,${WAYS}.),mod(a1,${WAYS}.),row,gi.w*2./${TALL.toFixed(3)});
vMix=vec3(k,smoothstep(.5-MELT,.5+MELT,e),f);vTurn=vec4(normalize(vec2(M[0].x,M[0].z)),el,az);}`);
    s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>',`#include <clipping_planes_pars_fragment>
uniform sampler2D shotA,shotB;varying vec4 vAt;flat varying vec4 vPick,vTurn;flat varying vec3 vMix;varying float vStay;vec4 lA;vec3 face;float solid;
const vec2 GRID=vec2(${WAYS}.,${R.rows}.);
// one photo. off: how far around from it you've come, and how far above it
void shot(float way,float row,vec2 off,float much){if(much<=.002)return;vec2 uv=vAt.xy,dx=dFdx(uv)/GRID,dy=dFdy(uv)/GRID,cell=vec2(way,row);
vec2 q=(cell+clamp(uv,.004,.996))/GRID;vec4 b;
// past a hundred metres that slide is less than a dot
if(vAt.w>.5){b=textureGrad(shotB,q,dx,dy);float deep=b.a>.02?(b.z/b.a*2.-1.):0.;uv-=vec2(deep*.5*off.x,-deep*.5*vPick.w*off.y);q=(cell+clamp(uv,.004,.996))/GRID;}lA+=textureGrad(shotA,q,dx,dy)*much;b=textureGrad(shotB,q,dx,dy);
float az=(way)*${(TAU/WAYS).toFixed(6)},el=mod(row,2.)<.5?${RISE[0].toFixed(4)}:${RISE[1].toFixed(4)};vec3 n=vec3(b.xyz*2.-b.a);n.z=sqrt(max(0.,b.a*b.a-dot(n.xy,n.xy)));
vec2 d=vec2(cos(az),sin(az));float ce=cos(el),se=sin(el);face+=(vec3(d.y,0.,-d.x)*n.x+vec3(-d.x*se,ce,-d.y*se)*n.y+vec3(d.x*ce,se,d.y*ce)*n.z)*much;}`).replace('#include <color_fragment>',`
{lA=vec4(0.);face=vec3(0.);float ta=${(TAU/WAYS).toFixed(6)},E0=clamp(vTurn.z-${RISE[0].toFixed(4)},-.3,.35),E1=clamp(vTurn.z-${RISE[1].toFixed(4)},-.35,.4);vec2 o0=vec2(sin(vMix.z*ta),sin(E0)),o1=vec2(sin((vMix.z-1.)*ta),sin(E0));
shot(vPick.x,vPick.z,o0,(1.-vMix.x)*(1.-vMix.y));shot(vPick.y,vPick.z,o1,vMix.x*(1.-vMix.y));shot(vPick.x,vPick.z+1.,vec2(o0.x,sin(E1)),(1.-vMix.x)*vMix.y);shot(vPick.y,vPick.z+1.,vec2(o1.x,sin(E1)),vMix.x*vMix.y);
float a=lA.a;
#ifdef HARD
a=step(.5,a)*some(vFade*vStay);
#else
a=clamp((a-.5)/max(fwidth(a),.02)+.5,0.,1.)*some(vFade*vStay);
#endif
if(a<.01)discard;
vec3 c=lA.rgb/max(lA.a,.01);bool gold=vColor.r>2.1;diffuseColor.rgb=gold&&c.r>c.g?c*.9:c*vColor;solid=a;/* new snow on it would fill this in, if it were left in the color */
face=normalize(face+1e-5);face.xz=vec2(face.x*vTurn.x-face.z*vTurn.y,face.x*vTurn.y+face.z*vTurn.x);}`).replace('#include <roughnessmap_fragment>',T.ShaderChunk.roughnessmap_fragment.replace('vec3 gN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)))','vec3 gN=(viewMatrix*vec4(face,0.)).xyz')).replace('#include <normal_fragment_begin>',`vec3 normal=normalize((viewMatrix*vec4(face,0.)).xyz);vec3 nonPerturbedNormal=normal;float faceDirection=1.;`).replace('#include <opaque_fragment>',`
#if defined(FINE)&&NUM_DIR_LIGHTS>0
{float t=saturate(-dot(geometryNormal,directLight.direction)),a=max(dot(normalize(vRay),air[0].xyz),0.);outgoingLight+=diffuseColor.rgb*vec3(1.25,1.15,.55)*directLight.color*t*(.04+.20*a*a*a)*smoothstep(.0,.02,diffuseColor.g-diffuseColor.r);}
#endif
#include <opaque_fragment>
gl_FragColor.a=solid;`);for(const k of['vertexShader','fragmentShader'])s[k]=s[k].replaceAll('MELT','.16')};m.customProgramCacheKey=()=>'decoy'+n;return m};
/* ---------- planting them ----------
   on: every way a tree can be drawn, and how far out each one goes. turf: where one hands over to the next, by the Trees setting: the whole tree, then a plainer one, then its picture.
   A picture's only good until you'd see its dots, so a big sharp screen keeps real ones out farther (sharp) */
const H=HALFWAY,SLACK=2,/* the last of them, where the stand-ins take over */EDGE=424,TURF=[[0,18,20],[14,26,40],[30.5,38,62],[50,58,92],[91.5,140,140]];
class Cards{
  constructor(tr){const W=tr.wood,most=W.lots?9000:W.all.length+W.out.length+8;this.tr=tr;this.W=W;this.a={value:new T.Vector4(-9,.01,30,H)};this.b={value:new T.Vector4(27,H,60,H)};this.c={value:new T.Vector4(57,H,1e8,1)};this.d={value:new T.Vector4(EDGE,34,1e8,1)};
    const like=(o,m)=>{const q=new T.InstancedMesh(o.geometry,m,Math.min(o.instanceMatrix.count,260));q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(q.instanceMatrix.count*3),3);q.frustumCulled=false;q.count=0;q.instanceMatrix.setUsage(T.DynamicDrawUsage);tr.scene.add(q);return q},m=b=>inShade(fading(leafMat({},.012),b),tr.tsun,1),ma=m(this.a),mb=m(this.b);if(W.lots){this.c.value.z=EDGE+4;this.c.value.w=36;this.far_=m(this.d)}this.na=W.near.map(o=>like(o,ma));this.mb=W.mid.map(o=>like(o,mb));
    this.shots=shoot(App.gl,W.near.map(o=>o.geometry));const g=cardGeo();g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(most),1));const card=this.card=new T.InstancedMesh(g,inShade(paint(this.shots,this.c,this.thin={value:new T.Vector2(1e6,2e6)}),tr.tsun,1),most);card.instanceColor=new T.InstancedBufferAttribute(new Float32Array(most*3),3);card.frustumCulled=false;card.count=0;card.renderOrder=2;tr.scene.add(card);this.all=[...this.na,...this.mb,card].map(kept);this.line=Array.from({length:64},()=>[])}
  start(){const q=this.tr.q.wood,[near,mid,most]=TURF[q],px=App.gl.getDrawingBufferSize(this.v??=new T.Vector2()).y,
      // how far off a 13 m tree is no taller than its picture
      fair=13*px/(2*Math.tan(App.cam.fov*PI/360))/(CH/TALL*1.5);this.near=near;this.fewer=LEFT[q];if(this.W.lots)this.thin.value.set(...this.fewer);this.far=Math.max(mid,Math.min(most,fair));if(this.far<this.near+8)this.far=this.near;this.two=this.far===this.near;this.a.value.z=this.near;this.b.value.set(this.near-H,H,this.far,H);this.c.value.x=this.far-H;for(const o of this.all)o.count=0}
  // R: how far it is from the rig
  place(t,R){const k=t.k,W=this.W,N=this.near,D=this.far,f=(o,t)=>{if(o.count>=o.instanceMatrix.count)return;o.instanceMatrix.array.set(t.m,o.count*16);o.instanceColor.array.set(t.c,o.count*3);o.count++};
    if(R<N-SLACK)f(W.near[k],t);else if(R<N+H+SLACK)f(this.na[k],t);if(!this.two){if(R>N-H-SLACK&&R<D+H+SLACK)f(R>N+SLACK&&R<D-SLACK?W.mid[k]:this.mb[k],t)}if(R>D-H-SLACK&&!(t.o*.93>left(R-SLACK,this.fewer))){const b=this.line[Math.min(63,Math.sqrt(R*9))|0];b.push(t)}}
  // nearest first, so a tree that's hidden behind another never gets colored in
  done(){const c=this.card,M=c.instanceMatrix.array,C=c.instanceColor.array,K=c.geometry.attributes.kind.array,most=c.instanceMatrix.count;let n=0;for(const b of this.line){for(const t of b){if(n>=most)break;M.set(t.m,n*16);C.set(t.c,n*3);K[n++]=t.k+Math.min(.999,t.o>=0?t.o:0)}b.length=0}c.count=n;
    for(const o of this.all){o.visible=o.count>0;touch(o.instanceMatrix,0,o.count*16);touch(o.instanceColor,0,o.count*3)}const a=this.card.geometry.attributes.kind;touch(a,0,this.card.count)}
  free(){for(const o of this.all){this.tr.scene.remove(o);o.dispose()}for(const o of[...this.na,...this.mb,this.card])o.material.dispose();this.far_?.dispose();this.card.geometry.dispose();this.shots.A.dispose();this.shots.B.dispose()}
}
// on: from the dev screen, till somebody's sure of it
let on=null;const want=()=>on??=(()=>{try{return JSON.parse(localStorage.getItem('line-treepics'))===true}catch{return false}})();
const plant=tr=>{if(want()&&tr.wood&&!tr.cards_)tr.cards_=new Cards(tr)},/* one or the other, without taking the pictures again. For timing them (lab.js) */flip=(tr,C)=>{const was=tr.cards_,f=tr.wood.far?.[3];if(was&&!C)for(const o of was.all)o.visible=false;tr.cards_=C;if(f?.o)f.o.material=C?C.far_:tr.leaf;tr.wood.at=null},swap=v=>{on=v;const tr=App.trail;if(!tr?.wood)return;if(v)plant(tr);else if(tr.cards_){tr.cards_.free();tr.cards_=null;const f=tr.wood.far?.[3];if(f?.o)f.o.material=tr.leaf}tr.wood.at=null};
/* the chip forgot everything, photos too. Only ever seen when a phone takes it away for a while */
const again=()=>{const tr=App.trail;if(tr?.cards_){tr.cards_.free();tr.cards_=null;plant(tr);tr.wood.at=null}};
const hook=()=>{const A=Trail.prototype,B=Backcountry.prototype,near=A.forest,wild=B.forest,done=A.free;A.forest=function(){near.call(this);plant(this)};B.forest=function*(){yield*wild.call(this);plant(this)};A.free=function(){this.cards_?.free();this.cards_=null;done.call(this)}};
return{hook,plant,kept,swap,flip,want,again,EDGE,Cards,shoot,paint,cardGeo,fading,outline,WAYS,CW,CH,HALFWAY,RISE,LO,HI}})();
