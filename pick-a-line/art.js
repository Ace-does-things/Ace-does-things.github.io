/* The look. A hand-built miniature of a real place: matte paint, soft low sun, earthy colour, and haze that stacks the ridgelines.
   Shared by rigs, worlds and the garage. Uses the global T (three.js). */
"use strict";
const PI=Math.PI,TAU=PI*2,V3=(x,y,z)=>new T.Vector3(x,y,z);
const h2=(a,b=0,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,U=u*u*(3-2*u),V=v*v*(3-2*v);return lerp(lerp(h2(i,j,s),h2(i+1,j,s),U),lerp(h2(i,j+1,s),h2(i+1,j+1,s),U),V)};
const lin=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},hexy=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),blend=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();

// how the shadows of clouds are spaced over the land, in waves to the metre
const CLOUD=[[.0128,.0061],[-.0047,.0139],[.0231,-.0108],[.0092,.0203]];
/* ---------- air: one block of numbers every material can read ----------
   0 toward the sun, how thick the haze is      1 haze colour, how fast it thins with height   2 haze colour toward the sun, height it sits at
   3 the rig: where, and is there one           4 its left, half its width                     5 its nose, half its length
   6 grime colour, how dirty it is              7 time, wind, sun on the rig, gap under it     8 to 19 tires on the ground, and how wide
   20 how wet, how white with new snow, rain falling, snow falling                             21 shadow quality, how deep the snow is, how thick the mist is, how high the low ground is
   22 to 24 light off the whole sky, for dull surfaces: even, more from above, more from the sun. Their last numbers are the lens: one over how wide and how tall the picture is in dots, and how dark its corners are
   25 to 27 a trailer: where and is there one, its left and half width, its nose and half length
   28 where the rig is on the land's shadow picture, and how much bigger that is than what shows   29, 30 how to get from that picture to the rig's own small one
   31 where the clouds' shadows have gotten to   32 how dark they are, how hard it's gusting, how pink the peaks are */
const DAZE=8,AIR=new Float32Array(136),air=(i,...v)=>AIR.set(v,i*4);air(0,0,1,0,.002);/* and what it's like under water, see murk.js */const MURK=new Float32Array(16);air(6,.2,.15,.1,.25);air(7,0,1,1,.5);
/* Water, for anything that wants to know if it's in some. Everything's measured from the camera, and MURK says what's what.
   skin: how high the top of the water is out there. flat_: how far over it something is, never mind the waves. glass: how far off the front of the lens is, or the side of the cab. net: light that's come down through ripples.
   sunk: put the water in front of something. v: which way, all the way out to it. l: how far. It says no if there's none in the way */
const WADE=`uniform vec4 murk[4];
float skin(vec2 p){float t=air[7].x;vec2 w=p+cameraPosition.xz;return murk[0].x+dot(p,murk[0].yz)+.012*sin(w.x*1.7+t*1.5)+.010*sin(w.y*2.3-t*1.8+w.x);}
float flat_(vec3 v){return v.y-murk[0].x-dot(v.xz,murk[0].yz);}
float glass(vec3 d){if(murk[0].w<1.5)return murk[2].x/max(-dot(d,vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)),.2);vec3 o=cameraPosition-air[3].xyz;float a=dot(d,air[4].xyz),b=dot(d,air[5].xyz);a=abs(a)<1e-4?1e-4:a;b=abs(b)<1e-4?1e-4:b;return max(0.,min(((a>0.?murk[3].z:-murk[3].z)-dot(o,air[4].xyz))/a,((b>0.?murk[3].x:murk[3].y)-dot(o,air[5].xyz))/b));}
float net(vec2 p,float t){p+=.32*sin(p.yx*2.1+t*vec2(.7,.9));vec2 a=1.-abs(sin(p*3.6+1.1*sin(p.yx*3.1-t*vec2(1.1,.8))));a*=a;vec2 b=a*a;return .34*(b.x+b.y)+.9*a.x*a.y;}
bool sunk(inout vec3 c,vec3 v,float l){vec3 d=v/l;float t0=glass(d);if(l<t0)return false;vec3 g=d*t0;float h0=g.y-skin(g.xz),h1=flat_(v);if(murk[0].w>1.5)c=mix(c,vec3(.80,.86,.84)*murk[3].w,.30*smoothstep(.009,.002,abs(h0)));if(h0>0.)return false;
float s=(h1>0.?h0/(h0-h1):1.)*(l-t0),t=air[7].x,k=murk[1].w;vec2 lean=air[0].xz/max(air[0].y,.35);vec3 m=murk[1].rgb;
if(h1<0.)c*=(1.+murk[2].y*(1.5*net((v.xz+cameraPosition.xz-lean*h1)*.95,t)-.22)*exp(h1*.35))*exp(h1*murk[2].z);
// shafts: the same ripples, caught partway out
vec3 q=d*(t0+min(s,2.2));float hq=flat_(q);m*=exp(murk[2].z*max(hq,-7.))*(1.+murk[2].w*(net((q.xz+cameraPosition.xz-lean*hq)*.8,t*.7)-.25)*smoothstep(-.6,.5,d.y)*exp(max(hq,-7.)*.45));
c=mix(m,c*exp(-k*1.1*s*(1.-m/max(m.r,max(m.g,m.b)))),exp(-k*s));return true;}
`;
/* Two shadow pictures. One is of the land and everything standing on it. It takes in more ground than shadows show on, so it's still good after you've driven
   a few metres, and it only gets drawn again when it isn't. The other's small and holds whatever moves, and it's the one that's drawn every frame.
   show: dots across the part that shows. size: dots across all of it. only: shapes that exist just to throw a shadow. whole: rigs that are all one shape, and only part of it throws one. stale: 0 fine, 1 soon, 2 now */
const SHADE={show:2048,size:2688,small:512,depth:null,map:null,rig:null,rigMap:null,only:new Set(),whole:new Set(),stale:2,at:0,loose:[],count:0,drawn:0,redrawn:0,tris:0,calls:0};
{
  const picture=n=>{const D=new T.DepthTexture(n,n,T.UnsignedShortType);D.compareFunction=T.LessEqualCompare;D.minFilter=D.magFilter=T.LinearFilter;return D},D=SHADE.depth=picture(SHADE.size),R=SHADE.rig=picture(SHADE.small);
  // materials copy their settings when they're made. These have to stay shared
  const copy=T.UniformsUtils.clone;T.UniformsUtils.clone=u=>{const d=u.sunDepth?.value;if(d)u.sunDepth.value=u.rigDepth.value=null;const o=copy(u);if(d){u.sunDepth.value=o.sunDepth.value=D;u.rigDepth.value=o.rigDepth.value=R}return o};
  /* FINE is the top level of light: mist that lies in the low ground, sun that comes through the needles, and water that shows the sky. It's a define and not a setting the shader looks at,
     so nothing below that level carries any of it. fine() turns it on and off for everything in a scene.
     Tried and dropped: real sunbeams, sixteen looks at the shadow picture for every dot, and you couldn't tell they were there. Ripples on the water, which looked like corduroy */
  for(const k of['basic','lambert','standard','physical'])Object.assign(T.ShaderLib[k].uniforms,{air:{value:AIR},sunDepth:{value:D},rigDepth:{value:R},murk:{value:MURK}});
  const C=T.ShaderChunk,swap=(k,a,b)=>{if(!C[k].includes(a))throw Error('shader piece moved: '+k);C[k]=C[k].replace(a,()=>b)};
  // flat-shaded shapes carry no normals; without this the shadow lookup would divide by one that isn't there
  swap('shadowmap_vertex','vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );','vec3 shadowWorldNormal = dot(transformedNormal,transformedNormal)>1e-6?inverseTransformDirection(transformedNormal,viewMatrix):vec3(0.,1.,0.);');

  // rain darkens things and gives them a shine, and new snow settles on whatever faces up. DRY opts out, for surfaces that do this their own way
  C.roughnessmap_fragment+=`
#ifndef DRY
if(air[20].x+air[20].y>.002){vec3 gN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float gU=dot(gN,viewMatrix[1].xyz);diffuseColor.rgb*=1.-.30*air[20].x;roughnessFactor*=1.-.45*air[20].x*smoothstep(-.2,.6,gU);
#ifdef TUFT
float gW=.5*air[20].y;
#ifdef TAN
diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.59,.11))*vec3(1.12,.82,.47),.8*air[20].y);gW*=.28;
#endif
#else
float gW=.88*air[20].y*smoothstep(.30,.75,gU);
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.82),gW);roughnessFactor=mix(roughnessFactor,.95,gW);}
#endif
`;
  // haze: thick down low, thin up high, warmer toward the sun
  // crowds of things go by way of where they really are. In open country the whole picture gets slid back toward zero before it's drawn, and this is what keeps that from shaking
  swap('project_vertex','mvPosition = modelViewMatrix * mvPosition;','#ifdef USE_INSTANCING\nmvPosition=viewMatrix*(modelMatrix*mvPosition);\n#else\nmvPosition = modelViewMatrix * mvPosition;\n#endif');
  C.fog_pars_vertex='uniform vec4 air[34];\n#ifdef USE_FOG\nvarying vec3 vRay;\n#endif\n';C.fog_vertex='#ifdef USE_FOG\nvRay=mvPosition.xyz*mat3(viewMatrix);\n#endif\n';
  C.haze=`vec3 hazeTint(vec3 r){float s=max(dot(r,air[0].xyz),0.);s*=s;return mix(air[1].rgb,air[2].rgb,.2*s+.8*s*s*s);}
// a flat layer of cloud (billow.js): how much of the way from here to there is inside it. air[33]: its top, its bottom, and how thick it is to look through
float deck(vec3 v,float l){vec4 k=air[33];if(k.z<=0.)return 0.;float a=cameraPosition.y,s=clamp(a,k.y,k.x),f=abs(v.y)<.02?(s==a?1.:0.):abs(clamp(a+v.y,k.y,k.x)-s)/abs(v.y);return 1.-exp(-k.z*l*f);}
float hazeAmount(vec3 v,float l){float k=air[1].w,q=k*v.y,e=abs(q)<.004?1.-.5*q:(1.-exp(-q))/q;return 1.-exp(-air[0].w*l*exp(-k*max(cameraPosition.y-air[2].w,-9.))*e)*(1.-deck(v,l));}
#ifdef FINE
float mist(vec3 v,float l){const float k=.05;float q=k*v.y,e=abs(q)<.004?1.-.5*q:(1.-exp(-q))/q;return 1.-exp(-air[21].z*l*exp(-k*max(cameraPosition.y-air[21].w,-9.))*e);}
// c: what's there. v: which way, all the way out to it. l: how far
vec3 air_(vec3 c,vec3 v,float l){return mix(c,hazeTint(v/l),1.-(1.-hazeAmount(v,l))*(1.-mist(v,l)));}
#endif
`;
  // a real lens is a shade darker toward the corners. How much, and how big the picture is, come from Lens. It's zero everywhere but out driving
  C.corners='{vec2 q=gl_FragCoord.xy*vec2(air[22].w,air[23].w)-.5;gl_FragColor.rgb*=1.-air[24].w*dot(q,q);}\n';
  // is there a cloud between here and the sun? A few slow waves laid across each other, so there's nothing to look up and it's the same from any distance
  const v2=q=>`vec2(${q.join()})`,CLOUDY=`float cloudy(vec2 p){vec4 h=air[31];float a=sin(dot(p,${v2(CLOUD[0])})+h.x+1.4*sin(dot(p,${v2(CLOUD[1])})+h.y)),b=sin(dot(p,${v2(CLOUD[2])})+h.z+1.1*a+.9*sin(dot(p,${v2(CLOUD[3])})+h.w));return smoothstep(.18,.62,a*.72+b*.34);}\n`;
  C.fog_pars_fragment='uniform vec4 air[34];\n#ifdef USE_FOG\nvarying vec3 vRay;\n#define HERE (vRay+cameraPosition)\n#endif\n'+CLOUDY+C.haze+'#ifdef USE_FOG\n'+WADE+'#endif\n';C.fog_fragment='#ifdef USE_FOG\n{float l=length(vRay);if(murk[0].w<.5||!sunk(gl_FragColor.rgb,vRay,l)){\n#ifdef FINE\ngl_FragColor.rgb=air_(gl_FragColor.rgb,vRay,l);\n#else\ngl_FragColor.rgb=mix(gl_FragColor.rgb,hazeTint(vRay/l),hazeAmount(vRay,l));\n#endif\n}}\n#endif\n'+C.corners;

  // shadows with a soft edge that fade out before the map does
  {const s=C.shadowmap_pars_fragment,a=s.indexOf('float getShadow('),b=s.indexOf('vec2 cubeToUV(');C.shadowmap_pars_fragment=s.slice(0,a)+`uniform highp sampler2DShadow sunDepth,rigDepth;
// how far out from the rig this is: 0 under it, .5 where shadows stop
float shadeRim(vec2 p){vec2 e=abs(p-air[28].xy)*air[28].z;return max(e.x,e.y);}
float softShade(highp sampler2DShadow m,vec3 p,float r){float c=texture(m,p),s=c;
if(air[21].x>1.5){s=texture(m,p+vec3(r,r,0.))+texture(m,p+vec3(-r,r,0.))+texture(m,p+vec3(r,-r,0.))+texture(m,p-vec3(r,r,0.));
if(c+s>.002&&c+s<4.998)s=(s+4.*c+2.*(texture(m,p+vec3(r,0.,0.))+texture(m,p-vec3(r,0.,0.))+texture(m,p+vec3(0.,r,0.))+texture(m,p-vec3(0.,r,0.))))/16.;else s=c;}return s;}
float getShadow(sampler2D m,vec2 size,float bias,float radius,vec4 at){vec3 p=at.xyz/at.w;p.z+=bias;float edge=shadeRim(p.xy);if(edge>=.5||p.z>1.)return 1.;float s=softShade(sunDepth,p,radius/size.x);
if(air[30].w>.5&&s>.002){vec3 q=p*air[29].xyz+air[30].xyz;if(all(lessThan(abs(q-.5),vec3(.5))))s*=softShade(rigDepth,q,air[29].w);}
return mix(s,1.,smoothstep(.41,.495,edge));}
`+s.slice(b)}
  /* Everything a corner says about where it is follows from one thing: how far it is from the camera, and which way. So that's all that gets handed over, and
     each dot works out the rest. A frame is a few hundred thousand corners, and all they hand over goes out to memory and back */
  swap('shadowmap_pars_vertex','varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];','#ifndef USE_FOG\nvarying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n#endif');
  C.shadowmap_vertex='#ifndef USE_FOG\n'+C.shadowmap_vertex+'\n#endif\n';
  swap('shadowmap_pars_fragment','varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];','#ifdef USE_FOG\nvec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];\n#else\nvarying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n#endif');
  for(const k of['standard','physical']){const L=T.ShaderLib[k],put=(w,a,b)=>{if(!L[w].includes(a))throw Error('shader piece moved: '+a);L[w]=L[w].replace(a,()=>b)};
    put('vertexShader','varying vec3 vViewPosition;','#ifndef USE_FOG\nvarying vec3 vViewPosition;\n#endif');put('vertexShader','vViewPosition = - mvPosition.xyz;','#ifndef USE_FOG\nvViewPosition=-mvPosition.xyz;\n#endif');
    put('fragmentShader','varying vec3 vViewPosition;','#ifdef USE_FOG\nvec3 vViewPosition;\n#else\nvarying vec3 vViewPosition;\n#endif');
    put('fragmentShader','void main() {',`void main() {
#ifdef USE_FOG
vViewPosition=-(mat3(viewMatrix)*vRay);
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(HERE+vec3(0.,directionalLightShadows[0].shadowNormalBias,0.),1.);
#endif
#endif`)}
  // SUNLIT: how much sun reaches this spot, for shade that comes from hills and trees too far off for the shadow map
  swap('lights_fragment_begin','getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n#ifdef SUNLIT\ndirectLight.color*=SUNLIT;\n#endif\n#if defined(USE_FOG)&&defined(USE_SHADOWMAP)\nif(air[32].x>.01)directLight.color*=1.-air[32].x*cloudy(HERE.xz);\n#endif');
  // nothing to look up on a side the sun can't reach
  swap('lights_fragment_begin','directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap','directLight.color *= ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap');
  /* PLAIN: dirt, leaves, rock and grass are far too dull to show a reflection, and they cover most of the screen. They skip the reflection lookups and get
     the same light from three numbers instead. A wet one still shines. */
  C.lights_physical_pars_fragment+=`
#ifdef PLAIN
#undef RE_Direct
#undef RE_IndirectSpecular
void RE_Direct_Plain(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
vec3 e=saturate(dot(geometryNormal,directLight.direction))*directLight.color;reflectedLight.directDiffuse+=e*(RECIPROCAL_PI*material.diffuseColor+.0080);
if(air[20].x>.01)reflectedLight.directSpecular+=e*BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material);}
void RE_IndirectSpecular_Plain(const in vec3 radiance,const in vec3 irradiance,const in vec3 clearcoatRadiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
reflectedLight.indirectDiffuse+=irradiance*(RECIPROCAL_PI*material.diffuseColor+.0125);
if(air[20].x>.01){float f=1.-saturate(dot(geometryNormal,geometryViewDir));f*=f*f;reflectedLight.indirectSpecular+=irradiance*(.02+.3*f)*max(0.,1.-1.15*material.roughness);}}
#define RE_Direct RE_Direct_Plain
#define RE_IndirectSpecular RE_IndirectSpecular_Plain
#endif
`;
  C.lights_fragment_maps='#if defined(PLAIN)&&defined(USE_ENVMAP)\niblIrradiance+=PI*envMapIntensity*(air[22].rgb+air[23].rgb*dot(geometryNormal,viewMatrix[1].xyz)+air[24].rgb*saturate(dot(geometryNormal,(viewMatrix*vec4(air[0].xyz,0.)).xyz)));\n#else\n'+C.lights_fragment_maps+'\n#endif\n';
  // the grade: a gentle shoulder, colour held back a little, cool in the shade and warm in the light
  /* Headlights. A real one throws its light down the road and spills only a little at its own feet. Ours is one lamp that gets four times brighter from ten meters in to three, so whatever was in front of the bumper went pure white.
     So it tops out: past DAZE more light hardly shows, and far down the trail it's what it always was. Blades of grass face up, and a lamp at bumper height comes in flat, so half of them went black. They let some through */
  swap('lights_pars_begin','light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );','{float a=getDistanceAttenuation(lightDistance,spotLight.distance,spotLight.decay),e=a*spotLight.color.r/'+DAZE.toFixed(1)+';light.color*=a/sqrt(1.+e*e);}');
  swap('lights_fragment_begin','getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight );\n#ifdef TUFT\ndirectLight.direction=normalize(directLight.direction+geometryNormal*.7);\n#endif');
  swap('tonemapping_pars_fragment','vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;c=c*(2.05*c+.30)/(c*(1.95*c+.92)+.40);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.93);c*=mix(vec3(.975,.995,1.03),vec3(1.02,1.,.97),smoothstep(0.,.5,l));return clamp(c,0.,1.);}`);
}
// everything in a scene, up to the top level of light or back down
const fine=(scene,on)=>scene.traverse(o=>{const m=o.material;if(m&&!Array.isArray(m)&&(m.isShaderMaterial?m.name==='sky':m.fog)&&(m.defines?.FINE!=null)!==on){m.defines={...m.defines};if(on)m.defines.FINE='';else delete m.defines.FINE;m.needsUpdate=true}});
const plain=m=>{m.defines={...m.defines,PLAIN:''};return m},matte=(color,o={})=>plain(new T.MeshStandardMaterial({color,roughness:.9,metalness:0,flatShading:true,envMapIntensity:.3,...o}));
const shadeHex=(h,k)=>{const c=new T.Color(h),l={};c.getHSL(l);c.setHSL(l.h,clamp(l.s*(k<1?1.06:.94),0,1),clamp(l.l*k,0,1));return'#'+c.getHexString()};

/* ---------- shapes ---------- */
const soup=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='uv')g.deleteAttribute(k);g.morphAttributes={};return g},raw=g=>{g=soup(g);g.deleteAttribute('uv');return g};
/* Corners that match in every way become one corner that several triangles share. The picture comes out exactly the same and the chip has a third as many to work out.
   Triangles stay in the order they were in, so anything that draws the first so many of them still can */
const weld=g=>{const n=g.attributes.position.count;if(g.index||n<9)return g;const W=Object.values(g.attributes).map(a=>{const q=a.array,f=q instanceof Float32Array;if(f)for(let i=0;i<q.length;i++)q[i]+=0;return{s:a.itemSize,u:f?new Uint32Array(q.buffer,q.byteOffset,q.length):q}}),mask=(1<<33-Math.clz32(n))-1,slot=new Int32Array(mask+1).fill(-1),first=new Uint32Array(n),ix=new Uint32Array(n);let m=0;
  for(let i=0;i<n;i++){let h=-2128831035;for(const w of W)for(let k=0,o=i*w.s;k<w.s;k++)h=Math.imul(h^w.u[o+k],16777619);h=Math.imul(h^h>>>15,-2048144789);h^=h>>>13;for(let at=h&mask;;at=at+1&mask){const j=slot[at];if(j<0){slot[at]=m;first[m]=i;ix[i]=m++;break}const b=first[j];let same=true;for(const w of W){for(let k=0,o=i*w.s,e=b*w.s;k<w.s;k++)if(w.u[o+k]!==w.u[e+k]){same=false;break}if(!same)break}if(same){ix[i]=j;break}}}
  for(const[k,a]of Object.entries(g.attributes)){const s=a.itemSize,q=a.array,o=new q.constructor(m*s);for(let i=0;i<m;i++)for(let c=0;c<s;c++)o[i*s+c]=q[first[i]*s+c];g.setAttribute(k,new T.BufferAttribute(o,s,a.normalized))}g.setIndex(new T.BufferAttribute(m>65535?ix:Uint16Array.from(ix),1));return g};
// and back to loose triangles, for anything that needs to cut or bend them
const loosen=g=>{const ix=g.index?.array,n=ix?.length;if(!ix)return g;for(const[k,a]of Object.entries(g.attributes)){const s=a.itemSize,q=a.array,o=new q.constructor(n*s);for(let i=0;i<n;i++)for(let c=0;c<s;c++)o[i*s+c]=q[ix[i]*s+c];g.setAttribute(k,new T.BufferAttribute(o,s,a.normalized))}g.setIndex(null);return g};
// the same shape under another name. Crowds that share a shape each get their own, or the driver has to be told all over again how to read it, every crowd, every frame
const twin=g=>{const t=new T.BufferGeometry();for(const k in g.attributes)t.setAttribute(k,g.attributes[k]);t.setIndex(g.index);t.boundingSphere=g.boundingSphere;return t};
const tri3=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g};
// a piece of creek or lake (weave, land.js) as a shape
const pour=o=>{const g=new T.BufferGeometry(),put=(k,a,n)=>a&&g.setAttribute(k,new T.BufferAttribute(a,n));put('position',o.p,3);put('deep',o.d,1);put('swell',o.s,o.s.length/o.d.length);put('run',o.r,4);g.setIndex(new T.BufferAttribute(o.i,1));g.computeBoundingSphere();g.boundingSphere.radius+=3;return g};
// a box with its edges cut off, so every edge catches light
const chunk=(w,h,d,b=.02)=>{b=Math.min(b,w*.45,h*.45,d*.45);/* nobody can see an edge that small, and it's four times the triangles */if(b<.0045)return raw(new T.BoxGeometry(w,h,d));const X=w/2,Y=h/2,Z=d/2,x=X-b,y=Y-b,z=Z-b,p=[],q=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d),S=[1,-1];
  for(const s of S){const f=(...v)=>s>0?q(...v):q(...v.reverse());f([s*X,-y,-z],[s*X,y,-z],[s*X,y,z],[s*X,-y,z]);f([-x,s*Y,-z],[-x,s*Y,z],[x,s*Y,z],[x,s*Y,-z]);f([-x,-y,s*Z],[x,-y,s*Z],[x,y,s*Z],[-x,y,s*Z]);
    for(const t of S){const g=(...v)=>s*t>0?q(...v):q(...v.reverse());g([s*X,t*y,-z],[s*x,t*Y,-z],[s*x,t*Y,z],[s*X,t*y,z]);g([s*X,-y,t*z],[s*X,y,t*z],[s*x,y,t*Z],[s*x,-y,t*Z]);g([-x,s*Y,t*z],[-x,s*y,t*Z],[x,s*y,t*Z],[x,s*Y,t*z]);
      for(const u of S){const A=[s*X,t*y,u*z],B=[s*x,t*Y,u*z],C=[s*x,t*y,u*Z];s*t*u>0?p.push(...A,...B,...C):p.push(...A,...C,...B)}}}return tri3(p)};
const lug=(w,h,d,k=.8)=>{const X=w/2,Y=h/2,Z=d/2,p=[],q=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d),v=(sx,sy,sz)=>[sx*X*(sy>0?k:1),sy*Y,sz*Z*(sy>0?k:1)];q(v(-1,1,-1),v(-1,1,1),v(1,1,1),v(1,1,-1));for(const[a,b]of[[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]],[[-1,1],[1,1]]])q(v(a[0],-1,a[1]),v(b[0],-1,b[1]),v(b[0],1,b[1]),v(a[0],1,a[1]));return tri3(p)};
// long thin triangles break up when light crosses them. Any two that would be fatter cut the other way get cut the other way. rough: the plain one, for a shape that's getting cut up again anyway
{const U=T.ShapeUtils,cut=U.rough=U.triangulateShape;U.triangulateShape=(c,h)=>{const F=cut.call(U,c,h),P=h.length?c.concat(...h):c,x=(a,b,d)=>(P[b].x-P[a].x)*(P[d].y-P[a].y)-(P[b].y-P[a].y)*(P[d].x-P[a].x),ang=(p,a,b)=>{const ux=P[a].x-P[p].x,uy=P[a].y-P[p].y,vx=P[b].x-P[p].x,vy=P[b].y-P[p].y;return Math.atan2(Math.abs(ux*vy-uy*vx),ux*vx+uy*vy)};
  // E: who has each side so far. in_: those sides, in the order they went in. After a swap, only what came in since the earlier of the two gets looked at again
  const E=new Map(),in_=[];for(let n=0,i=0;i<F.length&&n<150;){const t=F[i];let back=-1;for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],k=a<b?a*4096+b:b*4096+a,o=E.get(k);if(!o){E.set(k,[i,j]);in_.push(k);continue}const u=F[o[0]],d=u[(o[1]+2)%3],e=t[(j+2)%3],s=Math.sign(x(a,b,e))||1;if(ang(e,a,b)+ang(d,a,b)>PI+.001&&x(a,d,e)*s>1e-9&&x(d,b,e)*s>1e-9){F[i]=[a,d,e];F[o[0]]=[d,b,e];back=o[0];break}}
    if(back<0){i++;continue}n++;i=back;while(in_.length&&E.get(in_[in_.length-1])[0]>=back)E.delete(in_.pop())}return F}}
// a panel drawn side-on as [z,y] points, given thickness across x
const panel=(pts,thick,bevel=.014)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,thick-2*bevel),bevelEnabled:bevel>0,bevelSize:bevel,bevelOffset:-bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:1});g.translate(0,0,-(thick-2*bevel)/2);g.rotateY(-PI/2);return raw(g)};
// a surface through a grid of points, seen from both sides
const sheet=(rows,flip)=>{const p=[];for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[i].length-1;j++){const a=rows[i][j],b=rows[i][j+1],c=rows[i+1][j+1],d=rows[i+1][j];flip?p.push(...a,...c,...b,...a,...d,...c):p.push(...a,...b,...c,...a,...c,...d)}const g=tri3(p);g.thin=1;return g};
// round bar through points with few sides, like bent tube drawn by hand
const pipe=(pts,r,sides=7,closed=false,cap=true)=>{const P=pts.map(p=>V3(...p)),n=P.length,rings=[],up=V3(0,1,0);let N=null;
  for(let i=0;i<n;i++){const a=closed?P[(i-1+n)%n]:P[Math.max(0,i-1)],b=closed?P[(i+1)%n]:P[Math.min(n-1,i+1)],t1=P[i].clone().sub(a).normalize(),t2=b.clone().sub(P[i]).normalize(),t=t1.lengthSq()?t2.lengthSq()?t1.clone().add(t2).normalize():t1:t2;if(!N){N=Math.abs(t.y)>.9?V3(1,0,0):up.clone();}N=N.clone().sub(t.clone().multiplyScalar(N.dot(t)));if(N.lengthSq()<1e-6)N=V3(1,0,0);N.normalize();const B=t.clone().cross(N),k=t1.lengthSq()&&t2.lengthSq()?1/Math.max(.5,Math.sqrt((1+t1.dot(t2))/2)):1,ring=[],R=Array.isArray(r)?r[i]:r;for(let s=0;s<sides;s++){const q=s/sides*TAU+PI/sides,c=Math.cos(q)*R*k,d=Math.sin(q)*R;ring.push([P[i].x+B.x*c+N.x*d,P[i].y+B.y*c+N.y*d,P[i].z+B.z*c+N.z*d])}rings.push(ring)}
  const o=[],m=closed?n:n-1;for(let i=0;i<m;i++){const A=rings[i],B=rings[(i+1)%n];for(let s=0;s<sides;s++){const q=(s+1)%sides;o.push(...A[s],...A[q],...B[q],...A[s],...B[q],...B[s])}}
  if(cap&&!closed)for(const[R,f]of[[rings[0],1],[rings[n-1],0]])for(let s=1;s<sides-1;s++)f?o.push(...R[0],...R[s+1],...R[s]):o.push(...R[0],...R[s],...R[s+1]);return tri3(o)};
const bend=(a,b,c,n=3)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;o.push([0,1,2].map(k=>u*u*a[k]+2*u*t*b[k]+t*t*c[k]))}return o};
const bar=(a,b,w,h)=>{const A=V3(...a),B=V3(...b),d=A.distanceTo(B),g=chunk(w,h,d,Math.min(w,h)*.22),q=new T.Quaternion(),m=new T.Matrix4(),z=B.clone().sub(A).normalize(),x=Math.abs(z.y)>.95?V3(1,0,0):V3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);m.makeBasis(x,y,z);m.setPosition(A.lerp(B,.5));return g.applyMatrix4(m)};
const cyl=(r,h,n=10,r2=r)=>raw(new T.CylinderGeometry(r2,r,h,n,1)),blob=(r,d=1)=>raw(new T.IcosahedronGeometry(r,d)),wheelOf=(pts,n)=>raw(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n));
const M4=new T.Matrix4(),Q4=new T.Quaternion(),E4=new T.Euler(),S4=V3(1,1,1);
const put=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>g.applyMatrix4(M4.compose(V3(x,y,z),Q4.setFromEuler(E4.set(rx,ry,rz)),typeof s==='number'?V3(s,s,s):V3(...s)));

/* Soft shade in the nooks. Every surface is sprinkled into a coarse grid, the grid is blurred, and whatever sits close to a lot of other surface comes out darker.
   gs: [{g, thin}] in one space. Writes straight into each shape's colours. */
const nooks=(gs,cell=.085)=>{
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(const g of gs){const p=g.attributes.position.array;for(let i=0;i<p.length;i+=3){if(p[i]<x0)x0=p[i];if(p[i]>x1)x1=p[i];if(p[i+1]<y0)y0=p[i+1];if(p[i+1]>y1)y1=p[i+1];if(p[i+2]<z0)z0=p[i+2];if(p[i+2]>z1)z1=p[i+2]}}
  cell=Math.max(cell,(z1-z0)/110);const m=.62;x0-=m;y0-=m;z0-=m;const nx=Math.ceil((x1+m-x0)/cell)+1,ny=Math.ceil((y1+m-y0)/cell)+1,nz=Math.ceil((z1+m-z0)/cell)+1,D=new Float32Array(nx*ny*nz),I=1/cell,A=I*I;let seed=1;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  for(const g of gs){const p=g.attributes.position.array;for(let i=0;i<p.length;i+=9){const ax=p[i],ay=p[i+1],az=p[i+2],ux=p[i+3]-ax,uy=p[i+4]-ay,uz=p[i+5]-az,vx=p[i+6]-ax,vy=p[i+7]-ay,vz=p[i+8]-az,cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx,S=.5*Math.sqrt(cx*cx+cy*cy+cz*cz)*A,n=Math.min(900,Math.max(1,Math.ceil(S*1.6))),w=S/n;
    for(let k=0;k<n;k++){let u=n<2?.333:rnd(),v=n<2?.333:rnd();if(u+v>1){u=1-u;v=1-v}D[((ax+ux*u+vx*v-x0)*I|0)+nx*(((ay+uy*u+vy*v-y0)*I|0)+ny*((az+uz*u+vz*v-z0)*I|0))]+=w}}}
  const box=(s,r)=>{const t=new Float32Array(s.length),w=1/(2*r+1);let a=s,b=t;for(const[st,n,o1,n1,o2,n2]of[[1,nx,nx,ny,nx*ny,nz],[nx,ny,1,nx,nx*ny,nz],[nx*ny,nz,1,nx,nx,ny]]){for(let p=0;p<n1;p++)for(let q=0;q<n2;q++){const o=p*o1+q*o2;let c=0;for(let i=0;i<=r&&i<n;i++)c+=a[o+i*st];for(let i=0;i<n;i++){b[o+i*st]=c*w;if(i+r+1<n)c+=a[o+(i+r+1)*st];if(i-r>=0)c-=a[o+(i-r)*st]}}const k=a===s?new Float32Array(s.length):a;a=b;b=k}return a};
  const N=box(D,1),F=box(N,2),at=(f,x,y,z)=>{const i=(x-x0)*I|0,j=(y-y0)*I|0,k=(z-z0)*I|0;return i<0||j<0||k<0||i>=nx||j>=ny||k>=nz?0:f[i+nx*(j+ny*k)]};
  const occ=(x,y,z,a,b,c)=>Math.max(0,at(N,x+a*.15,y+b*.15,z+c*.15)-.10)*.85+Math.max(0,at(F,x+a*.27,y+b*.27,z+c*.27)-.05)*1.55+Math.max(0,at(F,x+a*.5,y+b*.5,z+c*.5)-.02)*1.35;
  for(const g of gs){const p=g.attributes.position.array,C=g.attributes.color.array;for(let i=0;i<p.length;i+=9){let ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2],vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2],a=uy*vz-uz*vy,b=uz*vx-ux*vz,c=ux*vy-uy*vx,l=Math.sqrt(a*a+b*b+c*c)||1;a/=l;b/=l;c/=l;const mx=(p[i]+p[i+3]+p[i+6])/3,my=(p[i+1]+p[i+4]+p[i+7])/3,mz=(p[i+2]+p[i+5]+p[i+8])/3;
    for(let q=0;q<9;q+=3){const x=lerp(p[i+q],mx,.12),y=lerp(p[i+q+1],my,.12),z=lerp(p[i+q+2],mz,.12);let o=occ(x,y,z,a,b,c);if(g.thin)o=Math.min(o,occ(x,y,z,-a,-b,-c));const k=1/(1+o*1.5);C[i+q]*=lerp(k,1,.02);C[i+q+1]*=lerp(k,1,.035);C[i+q+2]*=lerp(k,1,.06)}}}};

/* Collects pieces by material and joins each material into one mesh. */
class Kit{
  constructor(lo=-1,hi=1){this.b=new Map();this.lo=lo;this.hi=hi;this.n=0}
  add(m,g,...at){if(at.length)put(g,...at);const c=new Float32Array(g.attributes.position.count*3),p=g.attributes.position,t=.965+.07*h2(++this.n,3);for(let i=0;i<p.count;i++){const k=t*(.84+.16*smooth(this.lo,this.hi,p.getY(i)));c[i*3]=k*.985;c[i*3+1]=k;c[i*3+2]=k*1.01}g.setAttribute('color',new T.BufferAttribute(c,3));if(this.deep)g.deep=true;if(this.dry)g.dry=true;this.b.has(m)||this.b.set(m,[]);this.b.get(m).push(g);return this}
  both(m,f,...at){this.add(m,f(1),...at);this.add(m,f(-1),...at);return this}
  // more: other kits that get shaded along with this one, or lists of shapes that only count for the shade
  nooks(cell,...more){const l=[];for(const k of[this,...more])if(k instanceof Kit){for(const[m,gs]of k.b)if(!m.transparent)l.push(...gs)}else if(k)l.push(...k);if(l.length)nooks(l,cell);return this}
  /* Same, for rigs: paint, iron, brass and lamps all share one material, and what each corner is made of travels with it. A whole body is one draw instead of twenty */
  fuse(o,F,shadow=true){const all=[],u8=v=>Math.round(clamp(v,0,1)*255);for(const[m,gs]of this.b){const k=m.userData.grit?.value;if(!k||m.transparent)continue;this.b.delete(m);const e=m.emissive,on=m.userData.lit,mt=[m.roughness,m.metalness,k.z,k.w].map(u8),mx=[m.userData.rock?.5:m.defines.TOP!=null?1:0,m.emissiveIntensity*2,(on||m.emissiveIntensity)/2,m.envMapIntensity/2].map(u8),gw=[Math.sqrt(e.r),Math.sqrt(e.g),Math.sqrt(e.b),0].map(u8);
      for(const g of gs){const n=g.attributes.position.count,c=g.attributes.color.array;for(let i=0;i<n*3;i+=3){c[i]*=m.color.r;c[i+1]*=m.color.g;c[i+2]*=m.color.b}for(const[name,v]of[['mt',mt],['mx',mx],['gw',gw]]){const a=new Uint8Array(n*4);for(let i=0;i<n;i++)a.set(v,i*4);if(name==='gw'&&g.glass)for(let i=3;i<n*4;i+=4)a[i]=g.glass;g.setAttribute(name,new T.BufferAttribute(a,4,true))}/* under a roof, nothing lands on it */if(g.dry){const x=g.attributes.mx.array;for(let i=0;i<x.length;i+=4)x[i]=0}this.shine?.(g);all.push(g)}}
    // frame and drivetrain go first, so the shell can be shown without them and the other way around
    if(all.length){all.sort((a,b)=>(b.deep?1:0)-(a.deep?1:0));const k=new T.Mesh(weld(T.mergeGeometries(all)),F);k.userData.deep=all.reduce((n,g)=>n+(g.deep?g.attributes.position.count:0),0);k.castShadow=shadow;k.receiveShadow=true;o.add(k);o.userData.fused=k}return this.into(o,shadow)}
  // for scenery that never moves: one shape with its colours baked in, already standing where it goes
  bake(at){const l=[];for(const[m,gs]of this.b)for(const g of gs){const c=g.attributes.color.array;for(let i=0;i<c.length;i+=3){c[i]*=m.color.r;c[i+1]*=m.color.g;c[i+2]*=m.color.b}l.push(g)}return T.mergeGeometries(l).applyMatrix4(at)}
  into(o,shadow=true){for(const[m,gs]of this.b){const k=new T.Mesh(T.mergeGeometries(gs),m);k.castShadow=shadow&&!m.transparent;k.receiveShadow=true;o.add(k)}return o}}

const lettering=(text,o={})=>{const c=document.createElement('canvas'),g=c.getContext('2d'),h=o.h||96;g.font=o.font||`italic 900 ${h*.72}px Overpass, sans-serif`;c.width=Math.ceil(g.measureText(text).width+h*.5);c.height=h;g.font=o.font||`italic 900 ${h*.72}px Overpass, sans-serif`;if(o.back){g.fillStyle=o.back;g.fillRect(0,0,c.width,h)}g.fillStyle=o.color||'#f2f2ee';g.textBaseline='middle';g.textAlign='center';g.fillText(text,c.width/2,h*.54);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{map:t,ratio:c.width/h}};

/* ---------- Corin's palette. Every colour in the game starts from one of these ---------- */
const HUE={ // Corin's palette, his names and exact values. Everything outdoors is mixed from these
  // environment and world:  mountain blue    deep slate       forest green     moss             warm sand        earth brown      muted rust       steel blue
  slate:'#587b98',navy:'#354f68',forest:'#496653',moss:'#788b63',khaki:'#c2a477',earth:'#8c694f',rust:'#b96d48',blue:'#648aa8',
  // sky, water, plants:     sky blue         lake teal        sage             pale olive       dry grass        golden grass     terracotta       dusty mauve
  sky:'#91b9d0',teal:'#548c9b',sage:'#98a985',straw:'#c0b985',tan:'#d1a875',apricot:'#d99a5c',brick:'#b65d50',plum:'#887987',
  // rock, metal, shadow:    warm ivory       stone            concrete         charcoal         light tan        taupe            dark earth       deep green-gray
  bone:'#e5d7c1',stone:'#b6a99b',grey:'#92918d',coal:'#414548',sand:'#cbb394',taupe:'#9a8978',umber:'#706253',pine:'#45534e',
  // equipment, lights, UI:  golden amber     trail orange     signal red       weathered teal   deep blue        dusty violet     ice blue         pale mint
  amber:'#f0bc59',orange:'#db8145',red:'#b84f45',sea:'#649797',deep:'#365a7c',dusk:'#796e83',aqua:'#9acbd0',mint:'#a9c5a8'};
/* the ground, by surface */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),pal=(...a)=>a.map(rgb),{moss:_m,forest:_f,earth:_e,tan:_t,umber:_u,taupe:_p,stone:_s,grey:_g,rust:_r,brick:_b,apricot:_a,bone:_o,sand:_n,khaki:_k}=HUE,X=blend;
const PAINT={
  idaho:{[ROCK]:pal(X(_g,_p,.42),X(_g,_u,.34),X(_s,_g,.34),X(_g,HUE.slate,.12)),[DIRT]:pal(X(_e,_p,.36),X(_e,_u,.34),X(X(_e,_k,.40),_p,.24),X(_e,_u,.56)),[DUFF]:pal(X(_u,_e,.42),X(_u,_e,.2),X(_u,_k,.22),X(_u,_f,.34)),[GRASS]:pal(X(_m,HUE.straw,.20),X(_m,_f,.24),X(_m,HUE.sage,.48),X(_m,_k,.24)),[MUD]:pal(X(_u,HUE.coal,.42),X(_u,HUE.coal,.58)),[GRAVEL]:pal(X(_s,_p,.42),X(_p,_g,.45),X(_s,_n,.3)),[SNOW]:pal('#dfe2e2','#c9d6de','#e8e4dc'),[SAND]:pal(_n),[WOODS]:pal(X(_e,_u,.3)),[CONCRETE]:pal(_g,X(_s,_g,.6)),[ICE]:pal(X(HUE.aqua,_o,.42))},
  red:{[ROCK]:pal(X(_r,_p,.36),X(X(_r,_b,.42),_p,.24),X(X(_r,_k,.42),_s,.22),X(X(_b,_e,.5),_p,.16)),[DIRT]:pal(X(_r,_p,.50),X(_e,_p,.30)),[DUFF]:pal(X(_k,_r,.2),X(_k,_e,.35)),[GRASS]:pal(_k,X(_k,HUE.straw,.35)),[MUD]:pal(X(_r,HUE.coal,.52)),[GRAVEL]:pal(X(_k,_r,.32),X(_k,_r,.5),X(_k,_n,.4)),[SNOW]:pal('#e8e4dc'),[SAND]:pal(X(_k,_n,.40),X(_k,_s,.40),X(_n,_s,.30),X(X(_k,_r,.14),_s,.2)),[WOODS]:pal(X(_e,_u,.3)),[CONCRETE]:pal(X(_s,_g,.4)),[ICE]:pal(X(HUE.aqua,_o,.42))}};
PAINT.yard={...PAINT.idaho,[GRAVEL]:pal(X(_s,_n,.35),X(_s,_p,.4),X(_s,_g,.3))};PAINT.snow={...PAINT.idaho,[SNOW]:pal('#e0e3e3','#c8d5dd','#e8e5de','#bdcfd9'),[DUFF]:pal(X(_u,_k,.2),X(_u,_e,.35)),[GRASS]:pal(X(_k,_m,.55),X(_u,_m,.45))};
/* what grows underfoot and what the loose rock looks like: [base, tip] */
const BRUSH={idaho:{tuft:[X(_m,_u,.28),X(HUE.sage,HUE.straw,.55)],dry:[X(_k,_e,.42),X(HUE.straw,_t,.45)],bush:[X(_f,HUE.pine,.5),X(_m,HUE.sage,.3)],rock:[X(_g,_u,.34),X(_s,_p,.25)],moss:X(_m,_u,.2)},snow:{tuft:[X(_u,_k,.3),X(_k,HUE.straw,.4)],dry:[X(_u,_e,.4),HUE.straw],bush:[X(_f,HUE.pine,.5),X(_m,HUE.pine,.35)],rock:[X(_g,HUE.slate,.35),X(_s,HUE.slate,.28)],moss:'#dfe3e4'},red:{tuft:[X(_k,_e,.4),X(HUE.straw,_t,.35)],dry:[X(_k,_e,.3),X(HUE.straw,_a,.25)],bush:[X(HUE.pine,HUE.sage,.35),X(HUE.sage,HUE.mint,.35)],rock:[X(_r,_b,.5),X(_r,_k,.4)],moss:null}};BRUSH.idaho.lush=[X(_m,_f,.62),X(_m,X(HUE.sage,HUE.straw,.6),.62)];BRUSH.yard=BRUSH.idaho;

/* shade a rig throws on the ground just by sitting there: soft under the belly, dark where each tire meets the dirt */
// RIM: how far out past the sides of a rig any of it reaches, in metres. Past that it's nothing, so nothing gets worked out. dev/paint.mjs checks every rig's tires against it
T.ShaderChunk.rigshade=`#define RIM 1.8
float beside(vec3 d,vec4 l,vec4 f){return max(abs(dot(d,l.xyz))-l.w,abs(dot(d,f.xyz))-f.w);}
float underBox(vec3 d,vec4 l,vec4 f){vec2 q=abs(vec2(dot(d,l.xyz),dot(d,f.xyz)))-vec2(l.w,f.w);return smoothstep(.75,-.55,length(max(q,0.))+min(max(q.x,q.y),0.));}
float rigShade(vec3 w){if(air[3].w<.5)return 1.;vec3 d=w-air[3].xyz,e2=w-air[25].xyz;bool a=dot(d,d)<70.&&beside(d,air[4],air[5])<RIM,b=air[25].w>.5&&dot(e2,e2)<90.&&beside(e2,air[26],air[27])<RIM;if(!a&&!b)return 1.;float s=1.;if(a)s-=air[7].w*underBox(d,air[4],air[5]);if(b)s*=1.-.42*underBox(e2,air[26],air[27]);for(int i=8;i<20;i++){vec4 t=air[i];if(t.w<=0.)continue;vec3 e=w-t.xyz;s*=1.-.6*exp(-2.4*dot(e,e)/(t.w*t.w));}return s;}\n`;
const groundMat=()=>{const m=matte('#ffffff',{vertexColors:true,roughness:.97,envMapIntensity:.3});m.customProgramCacheKey=()=>'plainground';m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\n'+T.ShaderChunk.rigshade).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=rigShade(HERE);')};return m};

/* ---------- nature ----------
   Conifers are whorls of separate boughs, each a small folded leaf that catches light on one side. Same tips near and far, so nothing jumps when detail drops. */
const FIRS=[
  {y0:.1,y1:.965,R:.162,pow:.82,W:11,n:7,droop:.075,lift:.02,wide:.52,leaf:[X(_f,'#22312a',.42),X(_m,_f,.26)],bark:X(_e,_u,.45)},      // Douglas fir
  {y0:.05,y1:.95,R:.195,pow:.95,W:12,n:7,droop:.115,lift:-.004,wide:.6,leaf:[X(_f,'#20322f',.46),X(_m,HUE.sea,.34)],bark:X(_e,_u,.3)},    // hemlock
  {y0:.44,y1:.97,R:.17,crown:1,W:8,n:6,droop:.02,lift:.05,wide:.62,leaf:[X(_f,'#2e3a26',.36),X(_m,HUE.straw,.16)],bark:X(_e,_r,.12)},        // ponderosa
  {y0:.035,y1:.98,R:.098,pow:.7,W:14,n:6,droop:.05,lift:.012,wide:.66,leaf:[X(X(_f,HUE.navy,.4),'#22312a',.3),X(X(_f,_m,.45),HUE.slate,.14)],bark:X(_u,_e,.3)}];    // subalpine fir
const paintTri=(p,c)=>(a,b,d,A,B,D)=>{p.push(...a,...b,...d);c.push(...A,...B,...D)},mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],scalec=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const withColor=(g,f)=>{const P=g.attributes.position,c=new Float32Array(P.count*3);for(let i=0;i<P.count;i+=3){const y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3;for(let j=0;j<3;j++){const v=f(P.getX(i+j),P.getY(i+j),P.getZ(i+j),i/3,y);c[(i+j)*3]=v[0];c[(i+j)*3+1]=v[1];c[(i+j)*3+2]=v[2]}}g.setAttribute('color',new T.BufferAttribute(c,3));return g};
const barkOn=(g,hex,s=1)=>{const b=lin(hex);return withColor(g,(x,y,z,i)=>scalec(b,(.72+.5*h2(i,s))*(.75+.35*smooth(0,.12,y))))};
/* detail 2: up close. 1: across the draw. 0: farther. -1 to -3: hillsides of them, 30, 12 and 5 triangles each */
const firGeo=(kind,detail=2,snow=false)=>{const K=FIRS[kind],p=[],c=[],tri=paintTri(p,c),dark=lin(K.leaf[0]),lite=lin(K.leaf[1]),white=lin('#e3e5e4'),shade=lin(X(HUE.sky,'#dfe6ea',.5)),W=detail>0?K.W:[4,6,3,1][-detail],n=detail>0?K.n:[6,5,4,5][-detail],rag=detail===-1?[.58,.78]:[.8,.4],span=K.y1-K.y0;
  const rad=t=>K.crown?K.R*(.35+.75*Math.sin(Math.min(1,t*.92+.12)*PI)):K.R*Math.pow(1-t,K.pow)+.012;
  for(let i=0;i<W;i++){const t=(i+.15)/(W-.35),one=detail<-2,y=one?.13:K.y0+span*Math.pow(t,.94),R=one?K.R*.86:rad(t),turn=i*2.4+kind;
    if(detail<=0){const h=span/W*1.75,top=[0,Math.min(1,y+h),0];for(let s=0;s<n;s++){const a=s/n*TAU+turn,b=(s+1)/n*TAU+turn,q=R*1.12*(rag[0]+rag[1]*h2(i,s,kind)),r=R*1.12*(rag[0]+rag[1]*h2(i,(s+1)%n,kind)),A=[Math.cos(a)*q,y-K.droop*.6,Math.sin(a)*q],B=[Math.cos(b)*r,y-K.droop*.6,Math.sin(b)*r],e=mixc(dark,lite,.5+.3*t),f=snow?mixc(e,shade,.62):e;tri(A,top,B,scalec(f,.8),scalec(f,1.15),scalec(f,.8))}continue}
    const m=Math.max(4,Math.round(n*(t>.8?.72:1)));
    for(let s=0;s<m;s++){const j=h2(i,s,kind),a=(s+.55*(j-.5))/m*TAU+turn,len=R*(.74+.44*h2(s,i,kind+3)),w=len*K.wide*(.85+.3*h2(i,s,7)),Y=y+span*.028*(h2(i,s,5)-.5),ca=Math.cos(a),sa=Math.sin(a),at=(r,l,h)=>[ca*r-sa*l,Y+h,sa*r+ca*l],dr=K.droop*(len/K.R)*(.7+.6*h2(s,i,9)),B=at(len*.02,0,.024),M=at(len*.55,0,K.lift*(1-t*.5)-dr*.34),L=at(len*.5,w*.5,-dr*.42-w*.23),Q=at(len*.5,-w*.5,-dr*.42-w*.23),E=at(len,0,-dr*.82),lum=(.74+.36*t)*(.86+.28*j),b0=scalec(dark,.72*lum),m0=scalec(mixc(dark,lite,.55),lum),e0=scalec(lite,1.04*lum);
      if(snow){const g=scalec(dark,.9),d=at(len*1.05,0,-dr*.9-.012),l=at(len*.5,w*.56,-dr*.42-w*.23-.014),q=at(len*.5,-w*.56,-dr*.42-w*.23-.014);tri(B,l,d,g,g,scalec(lite,.8));tri(B,d,q,g,scalec(lite,.8),g);const k=.55+.45*t,a1=mixc(shade,white,k),a0=mixc(scalec(dark,1),shade,.55);if(detail>1){tri(B,L,M,a0,a1,a1);tri(L,E,M,a1,mixc(a1,lite,.25),a1);tri(E,Q,M,mixc(a1,lite,.25),a1,a1);tri(Q,B,M,a1,a0,a1)}else{tri(B,L,E,a0,a1,a1);tri(B,E,Q,a0,a1,a1)}continue}
      if(detail>1){tri(B,L,M,b0,m0,m0);tri(L,E,M,m0,e0,m0);tri(E,Q,M,e0,m0,m0);tri(Q,B,M,m0,b0,m0)}else{tri(B,L,E,b0,m0,e0);tri(B,E,Q,b0,e0,m0)}}}
  if(detail>0){// a dark heart so you don't see daylight through the middle, and a leader on top
    const s=detail>1?7:5,q=scalec(dark,.78),r0=rad(.06)*.36,yb=K.y0+.015,ym=K.crown?.72:.5;for(let i=0;i<s;i++){const a=i/s*TAU,b=(i+1)/s*TAU,P=(r,y,a)=>[Math.cos(a)*r,y,Math.sin(a)*r],rm=rad((ym-K.y0)/span)*.34;tri(P(r0,yb,a),P(rm,ym,a),P(rm,ym,b),q,q,q);tri(P(r0,yb,a),P(rm,ym,b),P(r0,yb,b),q,q,q);tri(P(rm,ym,a),[0,.95,0],P(rm,ym,b),q,scalec(dark,.8),q)}
    const e=scalec(snow?shade:lite,.9);for(let i=0;i<4;i++){const a=i/4*TAU,b=(i+1)/4*TAU;tri([Math.cos(a)*.011,.925,Math.sin(a)*.011],[.003,1,0],[Math.cos(b)*.011,.925,Math.sin(b)*.011],e,e,e)}}
  const g=tri3(p);g.setAttribute('color',new T.Float32BufferAttribute(c,3));if(detail<0)return g;const y1=K.crown?.93:K.y0+.3,wood=[detail>1?pipe([[0,-.05,0],[0,.02,0],[.003,.16,.002],[0,y1*.6,0],[0,y1,0]],[.037,.024,.0195,.014,.007],7):put(cyl(.022,y1+.05,detail?5:4,.008),0,y1/2-.025,0)];
  if(detail>1&&K.crown)for(let i=0;i<5;i++){const a=i*2.3,y=.2+i*.05;wood.push(pipe([[0,y,0],[Math.cos(a)*.05,y+.006,Math.sin(a)*.05]],[.006,.002],4))}
  return T.mergeGeometries([g,barkOn(T.mergeGeometries(wood),K.bark,kind)])};
// a standing dead one: silver trunk, broken top, a few limbs left
const snagGeo=(detail=2)=>{if(detail<0)return barkOn(put(cyl(.02,.95,3,.006),0,.45,0),X(_s,_g,.4),4);const n=detail>1?9:detail?6:0,w=[pipe([[0,-.05,0],[0,.02,0],[.004,.3,.004],[-.004,.62,0],[.006,.86,.002]],[.036,.024,.019,.013,.008],detail>1?7:4)];for(let i=0;i<n;i++){const a=i*2.4,y=.26+.55*i/n,l=.05+.07*h2(i,3);w.push(pipe([[0,y,0],[Math.cos(a)*l*.6,y+.004,Math.sin(a)*l*.6],[Math.cos(a+.3)*l,y+.02-.03*h2(i,4),Math.sin(a+.3)*l]],[.006,.004,.0015],4))}return barkOn(T.mergeGeometries(w),X(_s,_g,.4),4)};
const TREES={idaho:[.36,.6,.84,.95],yard:[.36,.6,.84,.95],snow:[.3,.42,.42,.93]},treeKind=(map,t)=>{const l=TREES[map];for(let i=0;i<4;i++)if(t<l[i])return i;return 4},treeGeo=(k,detail,snow)=>weld(k===4?snagGeo(detail):firGeo(k,detail,snow));
// desert juniper: a twisted trunk under a few dense, lumpy clouds of scale leaves
const juniperGeo=(detail=2)=>{const gs=[],a0=lin(X(_f,'#26301f',.35)),a1=lin(X(_m,HUE.sage,.35));for(let i=0;i<7;i++){const a=i*2.1,g=detail<-1?raw(new T.OctahedronGeometry(1.17*(.17+.1*h2(i,1)))):blob(.17+.1*h2(i,1),detail>1?1:0),P=g.attributes.position;for(let k=0;k<P.count;k++){const w=.76+.5*h2(Math.round(P.getX(k)*90),Math.round(P.getY(k)*90)+i,Math.round(P.getZ(k)*90));P.setXYZ(k,P.getX(k)*w,P.getY(k)*w*.82,P.getZ(k)*w)}const r=i?.2+.05*h2(i,3):.03;put(g,Math.cos(a)*r,.45+.38*h2(i,2)*(i?.8:1.3),Math.sin(a)*r,0,i*2,0);gs.push(withColor(g,(x,y,z,n)=>scalec(mixc(a0,a1,smooth(.3,.92,y)),.8+.4*h2(n,i))))}
  gs.push(barkOn(detail<-1?put(cyl(.055,.6,3,.03),0,.24,0):T.mergeGeometries([pipe([[0,-.06,0],[.04,.16,.02],[-.03,.34,.03],[.02,.55,0]],[.055,.045,.034,.02],6),pipe([[.03,.14,.02],[.14,.32,.06],[.18,.46,.05]],[.03,.022,.012],5)]),X(_e,_p,.35),2));return weld(T.mergeGeometries(gs))};

/* undergrowth. Colours come in as [base, tip] */
/* Where every blade in a tuft stands. The plain tuft and the one you see up close (sward, upclose.js) both go by this, so they line up.
   lush: a tuft of green meadow. It's wide enough to run into the one next to it, so a few of them make a carpet. The first CORE blades are the ones it keeps from far off */
// how many blades a green tuft has, in places that are green. Desert and snow keep the thin kind
const LUSH={idaho:27,yard:27,burn:25,forest:29,open:29,pine:20,granite:20},CORE=11,blades=(n,tall,lean,lush)=>Array.from({length:n},(_,i)=>{const a=h2(i,5)*TAU,u=h2(i,6),v=h2(i,7),f=h2(i,12)*TAU,s=.9*(h2(i,10)-.5),k=.82+.36*h2(i,11),core=!lush||i<CORE,r=lush?(core?.30:.46)*Math.sqrt(u):.27*Math.sqrt(u);
  return{x:Math.cos(a)*r,z:Math.sin(a)*r,H:lush?tall*(core?.20+.27*v*v+.05*v:.11+.17*v)*(1.12-r*.9):tall*(.1+.2*v*(1.2-r*2)),w:lush?(core?.034:.031)+.020*h2(i,8):.017+.012*h2(i,8),f,l:(lush?.06+.17*h2(i,9):.03+.1*h2(i,9))*lean,s,k,core}});
const tuftGeo=(n=14,tall=1,col=['#4a4a2c','#8a8455'],lean=1,lush=0)=>{const p=[],c=[],e=[],tri=paintTri(p,c),b0=lin(col[0]),b1=lin(col[1]);for(const{x,z,H,w,f,l,s,k,core}of blades(n,tall,lean,lush)){const b=f+PI/2+s,ux=Math.cos(b)*w,uz=Math.sin(b)*w,A=scalec(b0,k),B=scalec(b1,k);tri([x-ux,-.02,z-uz],[x+ux,-.02,z+uz],[x+Math.cos(f)*l,H,z+Math.sin(f)*l],A,A,B);const q=core?0:1;e.push(q,q,q)}
  const g=tri3(p);g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));if(lush)g.setAttribute('spare',new T.Float32BufferAttribute(e,1));return g};
const fernGeo=(n=8)=>{const p=[],c=[],tri=paintTri(p,c),a0=lin(X(_f,'#1f2c1c',.25)),a1=lin(X(_m,HUE.sage,.15));for(let i=0;i<n;i++){const a=(i+.5*h2(i,1))/n*TAU,l=.3+.16*h2(i,2),w=.075+.03*h2(i,3),ca=Math.cos(a),sa=Math.sin(a),at=(r,s,y)=>[ca*r-sa*s,y,sa*r+ca*s],h=.2+.1*h2(i,4),B=at(.015,0,.01),M=at(l*.5,0,h),L=at(l*.46,w,h-.035),R=at(l*.46,-w,h-.035),E=at(l,0,h*.42),k=.8+.4*h2(i,5),d=scalec(a0,k),m=scalec(mixc(a0,a1,.6),k),e=scalec(a1,k);tri(B,L,M,d,m,m);tri(L,E,M,m,e,m);tri(E,R,M,e,m,m);tri(R,B,M,m,d,m)}const g=tri3(p);g.setAttribute('color',new T.Float32BufferAttribute(c,3));return weld(g)};
// brush: a dark heart with loose leaves standing off it, so the outline is all small points
const bushGeo=(cols=['#2b3322','#66704a'],s=1,n=140,fine=1,big=1)=>{const a0=lin(cols[0]),a1=lin(cols[1]),p=[],c=[],tri=paintTri(p,c),core=blob(fine?.17:.186,fine);{const P=core.attributes.position;for(let k=0;k<P.count;k++){const w=.8+.4*h2(Math.round(P.getX(k)*60),Math.round(P.getY(k)*60)+s,Math.round(P.getZ(k)*60));P.setXYZ(k,P.getX(k)*w*1.15,P.getY(k)*w*.85+.13,P.getZ(k)*w*1.15)}}withColor(core,(x,y,z,i)=>scalec(mixc(a0,a1,.6*smooth(.02,.28,y)),.8+.3*h2(i,s)));
  for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.02,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+s,lob=.78+.42*vn(Math.cos(a)*1.6+s*3,Math.sin(a)*1.6+y*2),R=.215*lob*(.85+.3*h2(i,s)),x=Math.cos(a)*r*R*1.2,z=Math.sin(a)*r*R*1.2,h=.1+Math.max(-.02,y)*R*1.05,l=(.05+.035*h2(i,s+1))*big,w=(.021+.012*h2(i,s+2))*big,b=a+.9*(h2(i,s+3)-.5),up=.35+.9*Math.max(0,y)+.4*(h2(i,s+4)-.5),ca=Math.cos(b),sa=Math.sin(b),q=1/Math.hypot(1,up),t=(h2(i,s+5)-.5)*1.4,k=(.86+.45*h2(i,s+6))*(.78+.4*smooth(-.1,.9,y)),d=scalec(mixc(a0,a1,.45),k),e=scalec(a1,k*1.12);tri([x-sa*w,h-w*t,z+ca*w],[x+sa*w,h+w*t,z-ca*w],[x+ca*l*q,h+up*l*q,z+sa*l*q],d,d,e)}
  const g=tri3(p);g.setAttribute('color',new T.Float32BufferAttribute(c,3));return weld(T.mergeGeometries([core,g]))};
// Rock: a rough ball sliced by flat planes, so it breaks along faces like real granite
const boulderGeo=(seed=1,cols=['#6d7271','#8d918d'],moss=null,flat=.8,cuts=2)=>{const g=raw(new T.IcosahedronGeometry(.62,cuts)),P=g.attributes.position,cut=[[.12*(h2(seed,1)-.5),1,.3*(h2(seed,2)-.5),.3+.12*h2(seed,3)]];for(let i=0;i<8;i++){const a=(i+.9*h2(seed,i,1))/8*TAU*1.618,y=-.12+.72*h2(seed,i,2),r=Math.sqrt(1-y*y);cut.push([Math.cos(a)*r,y,Math.sin(a)*r,.27+.17*h2(seed,i,3)])}
  for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);for(let q2=0;q2<2;q2++)for(const q of cut){const d=x*q[0]+y*q[1]+z*q[2]-q[3];if(d>0){x-=q[0]*d;y-=q[1]*d;z-=q[2]*d}}P.setXYZ(i,x,Math.max(-.16,y*flat),z)}
  const a=lin(cols[0]),b=lin(cols[1]),m=moss&&lin(moss),e=lin(X(_e,_u,.5));return withColor(g,(x,y,z,i,yc)=>{const f=h2(Math.round(yc*5)+i*.013,seed,4),k=.93+.14*h2(i,seed);let v=scalec(mixc(a,b,f),k);if(m&&yc>.16)v=mixc(v,m,.75*smooth(.12,.3,yc+.16*(h2(i,seed,6)-.5)));return mixc(e,v,smooth(-.14,.04,y))})};
const stoneGeo=(k,fine)=>{const g=raw(fine?new T.IcosahedronGeometry(.5,1):new T.DodecahedronGeometry(.5,0)),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=.75+.5*h2(Math.round(x*20),Math.round(y*20)+k,Math.round(z*20));P.setXYZ(i,x*n,Math.max(-.12,y*n*.75),z*n)}return g};
const logGeo=(len=4,r=.2)=>{const e=lin(_k),b=lin(X(_u,_e,.35)),m=lin(_m),l=[-.5,-.31,-.12,.08,.29,.5].map((u,i)=>[(h2(i,3)-.5)*r*.35,(h2(i,4)-.5)*r*.2,u*len]),R=l.map((_,i)=>r*(1-.045*i)),bark=withColor(pipe(l,R,9,false,false),(x,y,z,i,yc)=>mixc(scalec(b,.75+.5*h2(i,1)),m,.8*smooth(r*.3,r*.9,yc)*(h2(Math.floor(z*1.1),3)>.4?1:.2))),end=s=>withColor(put(cyl(R[s?5:0]*.99,.012,9),l[s?5:0][0],l[s?5:0][1],l[s?5:0][2],PI/2),(x,y,z,i)=>scalec(e,.82+.3*h2(i,2))),stub=(z,a,q)=>barkOn(pipe([[0,0,z],[Math.cos(a)*r*1.9,Math.sin(a)*r*1.9,z+q]],[r*.2,r*.09],5),X(_u,_e,.35),3);return T.mergeGeometries([bark,end(0),end(1),stub(-len*.2,.9,.12),stub(len*.18,2.3,-.1)])};
const stumpGeo=()=>T.mergeGeometries([barkOn(pipe([[0,-.1,0],[0,.06,0],[.01,.42,0]],[.36,.26,.225],9),X(_u,_e,.35),5),withColor(put(cyl(.215,.02,9),.01,.42,0),(x,y,z,i)=>scalec(lin(_k),.85+.3*h2(i,1)))]);

/* leaves and needles: darker underneath, and they move a little in the wind */
const leafMat=(o={},sway=.011)=>{const m=matte('#ffffff',{vertexColors:true,roughness:.96,side:T.DoubleSide,envMapIntensity:.35,...o});m.userData.sway=sway;const own=m.onBeforeCompile;m.onBeforeCompile=s=>{s.uniforms.dew=DEW;s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
// a larch turns gold, and a dead fir turns to rust. Their trunks don't
if(instanceColor.r>2.1&&color.r>color.g)vColor.xyz=color.xyz*.9;
#endif`).replace('#include <begin_vertex>',`vec3 transformed=position;
#ifdef USE_INSTANCING
{float a=air[7].x*1.1+instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;transformed.xz+=vec2(sin(a),cos(a*.83))*${sway.toFixed(4)}*air[7].y*(1.+air[32].y*(1.6+2.2*sin(instanceMatrix[3].x*.045+instanceMatrix[3].z*.03-air[7].x*1.5)))*position.y*position.y;}
#endif`);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb*=.52;').replace('#include <opaque_fragment>',`
#if defined(FINE)&&NUM_DIR_LIGHTS>0
// the sun behind a bough comes through it, yellower than it went in. It doesn't come through a trunk
{float t=saturate(-dot(geometryNormal,directLight.direction)),a=max(dot(normalize(vRay),air[0].xyz),0.);outgoingLight+=diffuseColor.rgb*vec3(1.25,1.15,.55)*directLight.color*t*(.04+.20*a*a*a)*smoothstep(.0,.02,vColor.g-vColor.r);}
#endif
#include <opaque_fragment>`);m.userData.more?.(s)};m.customProgramCacheKey=()=>'leaf'+sway+(m.userData.more?'+':'');return m};
/* grass is lit like the ground it grows from, and grows in and out with distance so patches never pop.
   A meadow isn't all one green, so it drifts from deep to pale over ten steps or so. Gusts cross it in long slow waves, and the tips catch the light as they lay over.
   spare: a blade it can do without. Those have all drawn in by the distance where the plainer tuft takes over (THIN), so nobody sees it happen */
// how much dew there is to glint (sunup.js)
const DEW={value:0};
const THIN={value:15},grassMat=(reach=1e4,green=1)=>{const m=plain(new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,envMapIntensity:.3}));m.defines.TUFT='';m.customProgramCacheKey=()=>'grass'+reach+green;m.onBeforeCompile=s=>{s.uniforms.thin=THIN;s.vertexShader='attribute float spare;uniform float dew,thin;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;{vec4 g=modelMatrix*vec4(instanceMatrix[3].xyz,1.);float k=1.-smoothstep(${(reach*.66).toFixed(1)},${reach.toFixed(1)},distance(g.xz,air[3].xz)),a=air[7].x*1.9+g.x*.55+g.z*.41;if(spare>.5)k*=1.-smoothstep(thin*.5,thin-.8,length((viewMatrix*g).xyz));transformed*=k;
float m=.5+.3*sin(g.x*.19+1.8*sin(g.z*.13))+.2*sin(g.z*.31+g.x*.11),b=sin(g.x*.17+g.z*.09-air[7].x*1.25+1.3*sin(g.z*.05)),h=position.y*k;b*=b*b*step(0.,b)*(1.+.9*air[32].y);
vColor.rgb*=${green?'mix(vec3(.80,.94,.76),vec3(1.16,1.08,.98),m)':'(.90+.2*m)'}*(1.+.9*b*air[7].y*position.y);
if(dew>.01){vec3 q=vec3(mod(g.xz,61.),position.x*31.+position.z*17.);float r=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453),c=fract(r*13.+dot(cameraPosition.xz-g.xz,vec2(.31,.23))*(.4+r)+air[7].x*.05);vColor.rgb+=dew*vec3(7.,6.2,4.6)*step(.72,r)*step(.45*k,h)*(1.-smoothstep(0.,.10,abs(c-.5)));}
transformed.xz+=(vec2(sin(a)+.4*sin(a*2.3),cos(a*.8))*.05+vec2(.34,.18)*b)*air[7].y*h;}`);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m};
/* small things that shrink away at the edge of the patch around you */
/* leaves that dissolve when they get between the camera and the rig. hole: where on the screen, how deep, how wide.
   A tree the camera has backed into, or a trunk right up against it, goes away whole instead, and doesn't get drawn at all. Not from the cab, where there's nothing behind you to see past */
const seeThrough=(m,hole)=>{m.userData.more=s=>{s.uniforms.hole=hole;s.vertexShader=s.vertexShader.replace('#include <clipping_planes_pars_vertex>','#include <clipping_planes_pars_vertex>\nuniform vec4 hole;varying float vClear;').replace('#include <project_vertex>',`vClear=1.;
#ifdef USE_INSTANCING
if(hole.z>0.){float r=.6+.2*length(instanceMatrix[0].xyz);vClear=smoothstep(r,r+.5,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,cameraPosition.xz));if(vClear<=0.)transformed*=0.;}
#endif
#include <project_vertex>`);s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\nuniform vec4 hole;varying float vClear;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{float d=vViewPosition.z,k=1.;if(hole.z>0.&&d<hole.z)k=smoothstep(.55,1.25,length(-vViewPosition.xy/d-hole.xy)/hole.w);k=min(min(k,vClear),hole.z<-1.5?1.:smoothstep(.7,2.4,d));/* on foot a tree in your face is a tree in your face */if(k<1.){vec2 q=mod(floor(gl_FragCoord.xy),4.);float b=fract((q.x*5.+q.y*3.+floor(q.x*.5)*2.+floor(q.y*.5)*7.)/16.);if(k<b+.03)discard;}}`)};return m};
const nearMat=(m,reach)=>{const own=m.userData.more;m.userData.more=s=>{own?.(s);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;').replace('#include <project_vertex>',`#ifdef USE_INSTANCING
transformed*=1.-smoothstep(${(reach*.66).toFixed(1)},${reach.toFixed(1)},distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,air[3].xz));
#endif
#include <project_vertex>`)};if(!m.userData.sway){m.onBeforeCompile=s=>m.userData.more(s);m.customProgramCacheKey=()=>'near'+reach}else{const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>k()+reach}return m};

/* ---------- times of day ----------
   el/az: where the sun is, degrees up and degrees round from straight ahead. key/fill: sun and sky strength. dens/fall: how thick the haze is and how fast it thins with height. */
const MOODS={ // warm sun, cool shade. The haze is blue-gray and only warms up toward the sun
  morning:{name:'Morning',el:25,az:62,sun:'#ffe2bd',key:4.35,over:'#a4bfd3',under:'#8b7b62',fill:2.0,top:'#537fa3',mid:HUE.sky,haze:'#b6c8d3',glow:'#ecd8b6',dens:.0015,fall:.019,cover:.5,cl:'#f0e5d3',cd:'#a6b6c4',ev:1.28},
  midday:{name:'Midday',el:47,az:78,sun:'#fff0d9',key:4.1,over:'#a5c0d2',under:'#8e8067',fill:1.9,top:'#4a7ba5',mid:'#84b0cb',haze:'#aac2d0',glow:'#d6dbd2',dens:.0010,fall:.013,cover:.55,cl:'#efe8dc',cd:'#a4b5c4',ev:1.04},
  evening:{name:'Evening',el:17,az:112,sun:'#ffcc9c',key:4.5,over:'#98a9c8',under:'#877062',fill:2.05,top:'#4a688f',mid:X(HUE.plum,HUE.sky,.38),haze:'#b3b3bf',glow:'#ecc193',dens:.0014,fall:.016,cover:.49,cl:'#eec8a0',cd:'#8c8499',ev:1.36}};
/* The sky sits on top of the hour: t is how much of the hour's own color it covers. The rest multiply the light, or set how wet and white things get. */
const SKIES={
  clear:{name:'Clear'},
  overcast:{name:'Cloudy',t:.88,sun:'#e8edef',key:.34,over:'#b7c8d2',under:'#8c8776',fill:1.75,top:'#7991a2',mid:'#9cb1bc',haze:'#aebec6',glow:'#c0c9c8',dens:2.4,fall:1.2,cover:.22,cl:'#c4cdd0',cd:'#8b9ca7',ev:1.10},
  rain:{name:'Rain',t:.92,sun:'#dfe6ea',key:.20,over:'#a6b9c6',under:'#7b7b70',fill:1.7,top:'#667d8e',mid:'#8599a7',haze:'#97a9b4',glow:'#a6b4b9',dens:4.4,fall:1.2,cover:.08,cl:'#a9b5bc',cd:'#70828d',ev:1.08,wet:1,rain:1},
  fog:{name:'Fog',t:.86,sun:'#f0ede6',key:.34,over:'#bdcacf',under:'#93907f',fill:1.85,top:'#a2b2ba',mid:'#b9c5c8',haze:'#c0cacd',glow:'#dadbd2',dens:25,fall:1.15,cover:.14,cl:'#cdd4d4',cd:'#a6b3b8',ev:1.0,wet:.4},
  snow:{name:'Snow',t:.9,sun:'#e9eef2',key:.27,over:'#bfcdd8',under:'#99a2a6',fill:1.75,top:'#8799a8',mid:'#a8b8c3',haze:'#becbd4',glow:'#cad4d9',dens:6,fall:1.2,cover:.1,cl:'#ccd5da',cd:'#94a4af',ev:1.0,white:1,flakes:1},
  deep:{name:'Deep snow',t:.9,sun:'#e9eef2',key:.27,over:'#bfcdd8',under:'#99a2a6',fill:1.75,top:'#8799a8',mid:'#a8b8c3',haze:'#becbd4',glow:'#cad4d9',dens:6,fall:1.2,cover:.1,cl:'#ccd5da',cd:'#94a4af',ev:1.0,white:1,flakes:.55,deep:.62},
  mud:{name:'Mud season',t:.6,sun:'#f3ebda',key:.62,over:'#afc3cf',under:'#857a64',fill:1.25,top:'#6a8ba3',mid:'#93abb9',haze:'#b0c0c6',glow:'#cfd2c6',dens:2.2,fall:1.1,cover:.42,cl:'#d8d9d3',cd:'#8d9ca6',ev:1.06,wet:.62,mire:1},
  smoke:{name:'Smoke',t:.86,sun:'#ff9d5c',key:.5,over:'#c2a98c',under:'#7d6853',fill:1.6,top:'#8d7f6c',mid:'#b0926f',haze:'#b99a75',glow:'#e2a062',dens:11,fall:1.05,cover:.08,cl:'#b89c7a',cd:'#86705a',ev:1.0,ash:1}};
// 'evening.rain' is an hour and a sky. Old saves only had the hour
const conds=k=>{const[h,s]=String(k||'').split('.');return h==='overcast'?['midday','overcast']:[MOODS[h]?h:'midday',SKIES[s]?s:'clear']},saySky=k=>{const[h,s]=conds(k);return MOODS[h].name+(s==='clear'?'':', '+SKIES[s].name.toLowerCase())};
const PLACES={ // what each place does to the light, and what stands on its horizon
  idaho:{best:'morning',hills:{rock:X(HUE.stone,HUE.slate,.62),wood:X(HUE.forest,HUE.navy,.46),snow:'#e2e5e5',snowAt:.5}},
  yard:{best:'midday',hills:{rock:X(HUE.stone,HUE.slate,.62),wood:X(HUE.forest,HUE.navy,.46),snow:'#e2e5e5',snowAt:.5}},
  red:{best:'evening',sits:-2,haze:['#cbbcb2',.38],under:[HUE.rust,.42],mid:['#a3adb6',.2],hills:{rock:X(HUE.rust,HUE.plum,.34),wood:X(HUE.khaki,HUE.plum,.2),woodTo:.16,snow:null,mesa:true,band:X(HUE.apricot,HUE.stone,.45)}},
  snow:{best:'midday.overcast',haze:['#c6d5df',.5],under:['#b4c6d3',.85],mid:['#a5bfce',.3],cool:.25,hills:{rock:X(HUE.grey,HUE.slate,.6),wood:X(HUE.forest,HUE.navy,.4),snow:'#e3e7e9',snowAt:.12}}};
const lookOf=(map,mood)=>{const P=PLACES[map]||PLACES.idaho,[hour,sky]=conds(mood||P.best),S=SKIES[sky],L={...MOODS[hour]},mix=(k,m,s=1)=>{if(m)L[k]=blend(L[k],m[0],m[1]*s)};mix('haze',P.haze);mix('glow',P.haze,.5);mix('under',P.under);mix('mid',P.mid);if(P.cool){L.sun=blend(L.sun,'#eef3f8',P.cool);L.key*=.86;L.ev*=.9}if(S.t){for(const k of['sun','over','under','top','mid','haze','glow','cl','cd'])L[k]=blend(L[k],S[k],S.t);L.key*=S.key;L.fill*=S.fill;L.dens*=S.dens;L.fall*=S.fall;L.cover=S.cover;L.ev=lerp(L.ev,S.ev,.85)}if(hour==='night'&&S.t){for(const k of['sun','over','under','top','mid','haze','glow','cl','cd'])L[k]=blend(L[k],(sky==='smoke'?{sun:'#d08c58',over:'#57423a',under:'#2a1e19',top:'#1a1312',mid:'#3a251c',haze:'#4a2d1f',glow:'#94491f',cl:'#4a3228',cd:'#241916'}:{sun:'#9fb2cf',over:'#3b4d69',under:'#1b212b',top:'#0c131f',mid:'#18222f',haze:'#1b2531',glow:'#222e3e',cl:'#27313f',cd:'#10161f'})[k],.9);L.fill=MOODS.night.fill*1.1;L.key=MOODS.night.key*.35;L.ev=1.35}L.wet=S.wet||0;L.white=S.white||0;L.deep=S.deep||0;L.mire=S.mire||0;L.rain=S.rain||0;L.flakes=S.flakes||0;L.ash=S.ash||0;L.hour=hour;L.sky=sky;L.hills=P.hills;L.sits=P.sits||0;L.map=map;L.mood=hour+'.'+sky;return L};
let SUN=V3(.5,.64,.6).normalize();
/* point everything at one sky. Call before building a scene, and again when you come back to it */
const breathe=(L,turn=0)=>{const e=L.el*DEG,a=(L.az+turn)*DEG;SUN=V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));air(0,SUN.x,SUN.y,SUN.z,L.dens);air(1,...hexy(L.haze),L.fall);air(2,...hexy(L.glow),L.sits||0);air(20,L.wet,L.white,L.rain,L.flakes);
  const up=mixc(lin(L.mid),lin(L.top),.4),lo=lin(L.under),hz=lin(L.haze),half=d=>{const s=[0,0,0];for(let i=0;i<24;i++){const y=(i+.5)/24,c=mixc(hz,d>0?up:lo,Math.min(1,y*(d>0?1.6:4)));for(let k=0;k<3;k++)s[k]+=c[k]*.8*2*y/24}return s},u=half(1),d=half(-1),s=scalec(lin(L.sun),.068*L.key);air(22,...u.map((v,i)=>(v+d[i])/2),0);air(23,...u.map((v,i)=>(v-d[i])/2),0);air(24,...s,0)};

// land that goes all the way around you, cut like a pie so the slices behind you don't get drawn
const slices=(p,c,m,n=8)=>{const l=Array.from({length:n},()=>[[],[]]);for(let i=0;i<p.length;i+=9){const o=l[Math.floor((Math.atan2(p[i+2]+p[i+5]+p[i+8],p[i]+p[i+3]+p[i+6])/TAU+.5)*n)%n];for(let k=0;k<9;k++){o[0].push(p[i+k]);o[1].push(c[i+k])}}return l.filter(o=>o[0].length).map(o=>{const g=tri3(o[0]);g.setAttribute('color',new T.Float32BufferAttribute(o[1],3));return new T.Mesh(g,m)})};
/* a line of hills that knows where the sun is. Nearer ones carry trees */
const hills=o=>{const{dist,depth,tall,seg,rows,freq,seed,low,pow,L,crest=0,bare=0,small=1,air=0}=o,H={...L.hills,...(bare?{woodTo:.34}:{snow:null,woodTo:L.hills.mesa?L.hills.woodTo:2})},p=[],c=[],key=L.key/3.2,sun=scalec(lin(L.sun),key),sky=scalec(lin(L.over),L.fill/3.2),gnd=scalec(lin(L.under),L.fill/3.4),rock=lin(H.rock),wood=lin(H.wood),snow=H.snow&&lin(H.snow),band=H.band&&lin(H.band),hz=scalec(lin(L.haze),.8/L.ev);
  const top=a=>{let x=Math.cos(a)*freq+seed*7.1,y=Math.sin(a)*freq-seed*3.3;if(H.mesa){const v=vn(x,y,seed)*.62+vn(x*2.3,y*2.3,seed+1)*.38;return tall*(low+(1-low)*(.24*smooth(.3,.4,v)+.42*smooth(.47,.505,v)+.34*smooth(.6,.63,v)))}let s=0,w=1,t=0;for(let i=0;i<4;i++){const q=1-Math.abs(2*vn(x,y,i+seed)-1);s+=w*q*q;t+=w;w*=.48;x=x*2.1+3;y=y*2.1+5}return tall*(low+(1-low)*Math.pow(s/t,pow))};
  const prof=H.mesa?t=>t<.42?t*.72:t<.55?.302+(t-.42)*3.4:.744+(t-.55)*.569:t=>Math.pow(t,1.12);
  const at=(i,k)=>{i=(i+seg)%seg;const t=k/(rows-1),inside=k&&k<rows-1,a=(i+(inside?(h2(i,k,seed+4)-.5)*.75:0))/seg*TAU,h=top(a),sp=(vn(a*seg*.075*freq/2,t*2.2,seed+9)-.5)*4*t*(1-t),y=h*prof(t)+(H.mesa?sp*tall*.05:sp*h*.3)+(inside?(h2(i,k,seed+5)-.5)*h*.05:0),r=dist-depth*Math.pow(1-t,1.15)*(.45+.55*h/tall)-sp*depth*.32+(inside?(h2(i,k,seed+6)-.5)*depth*.06:0);return[Math.cos(a)*r,y-24,Math.sin(a)*r]};
  const light=(b,n)=>{const l=Math.max(0,n.dot(SUN)),u=.5+.5*n.y;return[0,1,2].map(i=>lerp(b[i]*(sun[i]*l+sky[i]*u+gnd[i]*(1-u)),hz[i],air))};
  for(let i=0;i<seg;i++)for(let k=0;k<rows-1;k++){const A=at(i,k),B=at(i+1,k),C=at(i+1,k+1),D=at(i,k+1);for(const t of h2(i,k,seed+7)>.5?[[A,B,C],[A,C,D]]:[[A,B,D],[B,C,D]]){const n=V3(t[1][0]-t[0][0],t[1][1]-t[0][1],t[1][2]-t[0][2]).cross(V3(t[2][0]-t[0][0],t[2][1]-t[0][1],t[2][2]-t[0][2])).normalize();if(n.y<0)n.negate();const y=((t[0][1]+t[1][1]+t[2][1])/3+24)/tall,j=h2(i,k,seed+8)-.5;
      let b=mixc(rock,wood,1-smooth(H.woodTo-.12,H.woodTo+.1,y+j*.24+(.55-n.y)*.5));if(band&&y>.2)b=mixc(b,band,.55*smooth(.35,.65,.5+.5*Math.sin(y*46+j)));if(snow)b=mixc(b,snow,smooth(H.snowAt-.04,H.snowAt+.1,y+j*.3-(.62-n.y)*.55));const v=light(scalec(b,.88+.26*h2(k,i,seed+3)),n);for(const w of t){p.push(...w);c.push(...v)}}}
  for(let q=0;q<crest;q++){const row=q%3,a=(q+h2(q,seed,1))/crest*TAU*1.0001,t=row?1-.17*row-.1*h2(q,seed,2):1,h=top(a);if(!H.mesa&&h/tall<.2)continue;const r=dist-depth*Math.pow(1-t,1.15)*(.45+.55*h/tall)-3,y=h*prof(t)-24-2.5,s=(9+9*h2(q,seed,3))*(dist/620)*small,w=s*(.15+.05*h2(q,seed,4)),ca=Math.cos(a),sa=Math.sin(a),lean=(h2(q,seed,5)-.5)*w*.5,v=light(scalec(wood,.55+.35*h2(q,seed,6)),V3(-ca,.5,-sa).normalize()),v2=light(scalec(wood,.8+.4*h2(q,seed,7)),V3(-ca*.6+sa*.8,.5,-sa*.6-ca*.8).normalize()),P=(l,u)=>[ca*r-sa*l,y+u,sa*r+ca*l];p.push(...P(-w,0),...P(lean,s),...P(w*.1,0),...P(w*.1,0),...P(lean,s),...P(w,0));c.push(...v,...v,...v,...v2,...v2,...v2)}
  return[p,c]};
/* big: there's four kilometres of real land out there, so the painted hills stand ten times farther off and ten times taller. From the ground they look just the same,
   and no real hill is ever behind one. The nearest row stays home: real hills do that job */
/* The last light goes up the mountains as the sun goes down, and comes down them when it rises. Strongest across from the sun, where you're looking at the side it's on */
const peaks=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
if(air[32].z>.01){vec3 d=normalize(position);float s=.5-.5*dot(normalize(d.xz),normalize(air[0].xz)),l=dot(vColor.rgb,vec3(.3,.6,.1));vColor.rgb=mix(vColor.rgb,vec3(1.22,.47,.46)*(l*.95+.08),air[32].z*(.25+.68*s)*smoothstep(.045,.15,d.y));}`)};m.customProgramCacheKey=()=>'peaks';return m};
function makeSky(L,big){
  const g=new T.Group(),hc=h=>({value:new T.Vector3(...hexy(h))}),dome=new T.Mesh(new T.SphereGeometry(1900,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,name:'sky',uniforms:{air:{value:AIR},top:hc(L.top),mid:hc(L.mid),cl:hc(L.cl),cd:hc(L.cd),sc:hc(L.sun),cover:{value:L.cover},ks:{value:L.key/4},disc:{value:L.disc||0}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec4 air[34];uniform vec3 top,mid,cl,cd,sc;uniform float cover,ks,disc;varying vec3 d;
${T.ShaderChunk.haze}
float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){return .5*n(p)+.27*n(p*2.1+7.)+.15*n(p*4.3+3.)+.08*n(p*8.7+1.);}
void main(){vec3 r=normalize(d);vec3 k=mix(mid,top,smoothstep(.0,.62,r.y));float s=max(dot(r,air[0].xyz),0.);
k+=sc*ks*(.10*pow(s,5.)+.16*pow(s,28.));
if(r.y>.015){vec2 p=r.xz/(r.y+.11)*vec2(.62,1.25)+vec2(air[7].x*.0035,3.);float a=f(p),c=smoothstep(cover,cover+.15,a),lit=clamp(.5+(a-f(p+air[0].xz*vec2(.16,.3)))*3.4,0.,1.);k=mix(k,mix(cd,cl,lit*.8+.2*s),c*.88*smoothstep(.015,.17,r.y));}
if(disc>0.)k=mix(k+vec3(1.,.62,.34)*(.13*pow(s,220.)+.09*pow(s,22.)),vec3(1.,.965,.88),smoothstep(disc,disc+.00010,s));else k+=sc*ks*(smoothstep(.99955,.99985,s)*.55+.22*pow(s,420.));

#ifdef FINE
k=air_(k,r*(r.y>0.?1500.:1e5),r.y>0.?1500.:1e5);
#else
k=mix(k,hazeTint(r),hazeAmount(r*1e5,1e5));
#endif
k+=(h(gl_FragCoord.xy*.37)-.5)/255.;gl_FragColor=vec4(k,1.);${T.ShaderChunk.corners}}`}));dome.renderOrder=9;dome.frustumCulled=false;g.add(dome);if(L.hills.real){/* the mountains out there are real ones, so the sky goes behind them */dome.scale.setScalar(12);g.rings=[];return g}
  const M=L.hills.mesa,far=hills({L,dist:1500,depth:460,tall:M?215:400,seg:230,rows:10,freq:2.6,seed:2,low:.12,pow:1.35,bare:1,air:big?.05:0}),mid=hills({L,dist:1010,depth:300,tall:M?135:190,seg:big?300:190,rows:big?11:8,freq:3.1,seed:5,low:.2,pow:1.15,crest:M||L.disc||big?0:420,air:big?.13:0}),near=big?[[],[]]:hills({L,dist:700,depth:150,tall:M?62:82,seg:170,rows:6,freq:3.7,seed:8,low:.24,pow:1,crest:M?0:L.disc?1500:560,small:L.disc?.5:1});/* the opening camp turns each ridgeline on its own, to line them up behind the lake, so there they stay apart */if(L.map==='title'){const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});g.rings=[far,mid,near].map((q,i)=>slices(q[0],q[1],m).map(o=>{o.renderOrder=8-i;g.add(o);return o}));return g}/* all three ridgelines in one shape, nearest first, and cut like a pie */const p=[],c=[];for(const[a,b]of[near,mid,far]){for(const v of a)p.push(v);for(const v of b)c.push(v)}for(const m of slices(p,c,peaks(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))){m.renderOrder=6;g.add(m)}if(big)g.scale.setScalar(10);return g}

/* light rig that follows whatever you're looking at. It moves in whole shadow dots, so edges hold still while you drive */
function makeLight(scene,L){const dir=SUN.clone(),sun=new T.DirectionalLight(L.sun,L.key),hemi=new T.HemisphereLight(L.over,L.under,L.fill),S=SHADE.size,K=S/SHADE.show;sun.castShadow=true;sun.shadow.mapSize.set(S,S);sun.shadow.bias=-.00035;sun.shadow.normalBias=.05;sun.shadow.radius=1.9;
  sun.shadow.map=SHADE.map;sun.back=80;scene.add(sun,sun.target,hemi);
  const z=dir,x=V3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),at=V3(),
  // aim a sun at a spot, given how far across, how far up and how far toward it that is
  put=(l,a,b,c)=>{l.target.position.set(0,0,0).addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,c);l.position.copy(l.target.position).addScaledVector(dir,l.back);l.target.updateMatrixWorld();l.updateMatrixWorld()};
  // f: where the rig was when that happened. h: which way it's been going since the time before, one long. The picture goes down ahead of the rig, so it lasts nearly twice as far
  // a b c: where the rig is. A B C: where the land's picture was last drawn, over the spot X Z. t: metres to a dot. live: what's moving
  const O={sun,hemi,x,y,z,put,q:0,t:1,a:0,b:0,c:0,A:1e9,B:0,C:0,X:0,Z:0,fx:0,fz:0,hx:0,hz:0,live:[],cast:null,
    // v: how far out from the middle shadows show, in metres
    span(v){O.wide=SHADE.show/2048;v*=O.wide;if(v===O.q)return;O.q=v;O.t=2*v/SHADE.show;const c=sun.shadow.camera;c.left=c.bottom=-v*K;c.right=c.top=v*K;c.near=1;c.far=150;c.updateProjectionMatrix();SHADE.stale=2},
    follow(p){const t=O.t*4;at.set(p.x,p.y,p.z);O.a=Math.round(at.dot(x)/t)*t;O.b=Math.round(at.dot(y)/t)*t;O.c=at.dot(z);if(O.A>1e8)put(sun,O.a,O.b,O.c);else if(Math.hypot(p.x-O.X,p.z-O.Z)>4.4)SHADE.stale=2;O.px=p.x;O.pz=p.z}};
  O.span(15);sun.userData.light=O;SHADE.stale=2;return O}

/* To throw a shadow, a rig doesn't need its bolts. Corners within a couple of centimetres of each other become one, and whatever that flattens is gone */
// worn: the corners a hit moved, for joined.js, until it's picked them up
const worn=new WeakMap(),thinned=new WeakMap(),thin=(g,cell=.02)=>{const P=g.attributes.position,p=P.array,n=P.count,was=thinned.get(g);if(was&&was.n===n&&was.v===P.version)return was.g;
  const ix=g.index?.array,m=ix?ix.length:n,key=new Map(),seen=new Set(),out=[],tri=[],of=new Int32Array(n).fill(-1),id=i=>{if(ix)i=ix[i];if(of[i]>=0)return of[i];const k=((Math.round(p[i*3]/cell)+2048)*4096+Math.round(p[i*3+1]/cell)+2048)*4096+Math.round(p[i*3+2]/cell)+2048;let v=key.get(k);if(v===undefined){key.set(k,v=out.length/3);out.push(p[i*3],p[i*3+1],p[i*3+2])}return of[i]=v};
  for(let i=0;i<m;i+=3){const a=id(i),b=id(i+1),c=id(i+2);if(a===b||b===c||a===c)continue;const lo=Math.min(a,b,c),hi=Math.max(a,b,c),k=(lo*65536+a+b+c-lo-hi)*65536+hi;if(seen.has(k))continue;seen.add(k);tri.push(a,b,c)}
  was?.g.dispose();const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(out,3));q.setIndex(new(out.length/3>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute)(tri,1));q.boundingSphere=g.boundingSphere??(g.computeBoundingSphere(),g.boundingSphere);if(!was)g.addEventListener('dispose',()=>thinned.get(g)?.g.dispose());thinned.set(g,{g:q,v:P.version,n});return q};

/* Draws the two pictures. draw is three's own shadow pass, handed one light and one set of things at a time */
const sunPass=(gl,draw)=>{const sm=gl.shadowMap,rig=new T.DirectionalLight(),cam2=rig.shadow.camera,every={test:()=>true},stand={visible:true,layers:every,children:[]},on=[],was=[],kids=[];rig.castShadow=true;rig.back=20;cam2.near=1;cam2.far=100;const NONE=[],ONE=[null];let last=new Float32Array(640),nth=0,alike=true;
  // the same things throwing shadows as last time, in the same order? It asks without making a list of them, because it nearly always is
  const count=(o,live)=>{if(!o.visible||live.includes(o))return;if(o.castShadow&&o.geometry&&!o.userData.from&&SHADE.loose[nth++]?.o!==o)alike=false;const l=o.children;for(let i=0;i<l.length;i++)count(l[i],live)},sameOnes=(scene,live)=>{nth=0;alike=true;count(scene,live);return alike&&nth===SHADE.loose.length};
  const casts=(o,l)=>{if(!o.visible)return l;if(o.castShadow&&o.geometry&&o.count!==0&&o.layers.mask)l.push(o);for(const c of o.children)casts(c,l);return l},dot=(v,x,y,z)=>v.x*x+v.y*y+v.z*z;
  const pass=(lights,scene,cam)=>{const S=SHADE,O=lights[0]?.userData.light;if(!O)return;/* a picture that's only after the shadows looks at nothing (snap.js), so it says whose eyes to use */cam=S.eye||cam;depthOnly(gl,S.map);depthOnly(gl,S.rigMap);const K=S.size/S.show,now=performance.now(),{x:X,y:Y,z:Z,live}=O,slack=O.q*(K-1)-.3;
    // whatever throws a shadow and isn't one of the movers gets watched. If it comes, goes or shifts, the land's picture is out of date
    if((!(S.count++&7)||S.scene!==scene||S.stale>1)&&!sameOnes(scene,live)){const l=[],find=o=>{if(!o.visible||live.includes(o))return;if(o.castShadow&&o.geometry&&!o.userData.from)l.push(o);for(const c of o.children)find(c)};find(scene);const old=new Map(S.loose.map(q=>[q.o,q]));if(l.length!==S.loose.length||l.some(o=>!old.has(o)))S.stale=Math.max(S.stale,1);S.loose=l.map(o=>old.get(o)||{o,r:o.isInstancedMesh?3:Math.min(4,(o.geometry.boundingSphere??(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)).radius),e:Float32Array.from(o.matrixWorld.elements)})}
    if(S.stale<2)for(const q of S.loose){const e=q.o.matrixWorld.elements,k=q.e;let d=0;for(let i=0;i<11;i++){const v=Math.abs(e[i]-k[i]);if(v>d)d=v}d=d*q.r+Math.abs(e[12]-k[12])+Math.abs(e[13]-k[13])+Math.abs(e[14]-k[14]);if(d<.004||Math.abs(dot(X,e[12],e[13],e[14])-O.a)>O.q+4||Math.abs(dot(Y,e[12],e[13],e[14])-O.b)>O.q+4)continue;S.stale=Math.max(S.stale,d>.12?2:1)}
    if(S.scene!==scene||S.lamp!==O||Math.abs(O.a-O.A)>slack||Math.abs(O.b-O.B)>slack||Math.abs(O.c-O.C)>9)S.stale=2;
    if(S.stale>1||S.stale&&now-S.at>120){S.scene=scene;S.lamp=O;S.stale=0;S.at=now;S.drawn++;const gx=O.px-O.fx,gz=O.pz-O.fz,g=Math.hypot(gx,gz),far=Math.max(0,Math.min(3.4,slack*.77)),t=O.t*4;if(g>1){O.hx=g<14?gx/g:0;O.hz=g<14?gz/g:0}O.fx=O.px;O.fz=O.pz;const ax=O.hx*far,az=O.hz*far;O.A=O.a+Math.round(dot(X,ax,0,az)/t)*t;O.B=O.b+Math.round(dot(Y,ax,0,az)/t)*t;O.C=O.c+dot(Z,ax,0,az);O.X=O.px+ax;O.Z=O.pz+az;O.put(O.sun,O.A,O.B,O.C);O.sun.shadow.map=S.map;for(const q of S.loose)q.e.set(q.o.matrixWorld.elements);
      const back=O.cast?.(slack,ax,az),hid=live.filter(o=>o.visible);for(const o of hid)o.visible=false;for(const o of S.only)o.visible=true;for(const o of S.whole)o.geometry.setDrawRange(0,o.userData.rest.some(q=>q.castShadow)?o.userData.all??Infinity:o.userData.throws);draw.call(sm,[O.sun],scene,cam);for(const o of S.whole)o.geometry.setDrawRange(0,o.userData.all??Infinity);for(const o of S.only)o.visible=false;for(const o of hid)o.visible=true;back?.();}
    AIR[112]=.5+(O.a-O.A)/(2*O.q*K);AIR[113]=.5+(O.b-O.B)/(2*O.q*K);AIR[114]=K;
    // now the movers. How much room do they take up, seen from the sun?
    on.length=0;for(const o of live)casts(o,on);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9,d0=1e9,d1=-1e9,m=0,far=S.moving!==on.length||S.owner!==O;S.moving=on.length;S.owner=O;if(last.length<on.length*18){last=new Float32Array(on.length*18);far=true}
    for(const o of on){const e=o.matrixWorld.elements,g=o.geometry;for(let i=0;i<16;i++,m++)if(Math.abs(last[m]-e[i])>3e-4){last[m]=e[i];far=true}const v=o.isInstancedMesh?o.instanceMatrix.version:o.userData.turned??g.attributes.position.version;if(last[m]!==o.id){last[m]=o.id;far=true}m++;if(last[m]!==v){last[m]=v;far=true}m++;
      for(const w of o.userData.from||(o.isInstancedMesh?NONE:(ONE[0]=o,ONE))){const e=w.matrixWorld.elements,g=w.geometry,s=g.boundingSphere??(g.computeBoundingSphere(),g.boundingSphere),c=s.center,r=s.radius*Math.hypot(e[0],e[1],e[2]),x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],y=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13],z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14],a=dot(X,x,y,z),b=dot(Y,x,y,z),d=dot(Z,x,y,z);if(a-r<a0)a0=a-r;if(a+r>a1)a1=a+r;if(b-r<b0)b0=b-r;if(b+r>b1)b1=b+r;if(d<d0)d0=d;if(d>d1)d1=d}}
    if(a1<a0||a0>O.a+O.q||a1<O.a-O.q||b0>O.b+O.q||b1<O.b-O.q){AIR[123]=0;S.owner=null;return}
    if(far){const t=O.t,room=Math.max(a1-a0,b1-b0)/t+10;if(room>S.small||room<S.small*.55){S.small=clamp(Math.ceil(room*1.12/64)*64,192,2048);S.rigMap.setSize(S.small,S.small);depthOnly(gl,S.rigMap)}const q=S.small*t/2,a=S.a=Math.round((a0+a1)/2/t)*t,b=S.b=Math.round((b0+b1)/2/t)*t;S.d=(d0+d1)/2;cam2.left=cam2.bottom=-q;cam2.right=cam2.top=q;cam2.updateProjectionMatrix();rig.shadow.mapSize.set(S.small,S.small);rig.shadow.map=S.rigMap;O.put(rig,a,b,S.d);S.redrawn++;
      on.forEach((o,i)=>{was[i]=o.geometry;kids[i]=o.children;o.children=[];o.geometry=o.userData.cast||(o.isInstancedMesh?o.geometry:thin(o.geometry))});stand.children=on;draw.call(sm,[rig],stand,cam);on.forEach((o,i)=>{o.geometry=was[i];o.children=kids[i]});stand.children=[]}
    // from a spot in the big picture to the same spot in the small one. They look the same way, so it's only a stretch and a shift
    const W=2*O.q*K,w=S.small*O.t;AIR[116]=AIR[117]=W/w;AIR[118]=149/99;AIR[119]=1.9/S.small;AIR[120]=.5-.5*W/w+(O.A-S.a)/w;AIR[121]=.5-.5*W/w+(O.B-S.b)/w;AIR[122]=(rig.back-O.sun.back+S.d-O.C)/99;AIR[123]=1};
  // three starts its count over after this, so the shadows' share gets kept here
  return(...a)=>{const i=gl.info.render,t=i.triangles,c=i.calls;pass(...a);/* these lists are only for working in. Anything left in one keeps its whole truck in memory, and the land it was on */ONE[0]=null;on.length=was.length=kids.length=0;SHADE.tris=i.triangles-t;SHADE.calls=i.calls-c}};
// pm: one to keep using, for a sky that gets painted over and over
const skyPainter=gl=>{const pm=new T.PMREMGenerator(gl),whole=pm._setSize;pm._setSize=()=>whole.call(pm,128);return pm};
function skyEnv(gl,L,keep){const s=new T.Scene(),g=new T.SphereGeometry(20,20,14),p=g.attributes.position,c=[],up=new T.Color(L.mid).lerp(new T.Color(L.top),.4),lo=new T.Color(L.under),hz=new T.Color(L.haze);for(let i=0;i<p.count;i++){const y=p.getY(i)/20,k=y>0?hz.clone().lerp(up,Math.min(1,y*1.6)):hz.clone().lerp(lo,Math.min(1,-y*4)).multiplyScalar(.8);c.push(k.r,k.g,k.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,toneMapped:false,fog:false})));const w=lin(L.sun),b=new T.Mesh(new T.SphereGeometry(3,10,8),new T.MeshBasicMaterial({color:new T.Color(...scalec(w,1.7*L.key)),toneMapped:false,fog:false}));b.position.copy(SUN).multiplyScalar(15);s.add(b);/* it's a soft sky and a round sun, so a quarter of the usual size shows no difference. And nobody needs its depths once it's drawn */const pm=keep||skyPainter(gl),r=pm.fromScene(s,.04);if(!keep)pm.dispose();{const g=gl.getContext(),q=gl.properties.get(r);if(q.__webglDepthbuffer){gl.setRenderTarget(r);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,null);g.deleteRenderbuffer(q.__webglDepthbuffer);q.__webglDepthbuffer=undefined;gl.setRenderTarget(null)}}g.dispose();return r}
/* A shadow picture only needs its depths, two bytes a dot. three wants a colour picture alongside, so that comes off as soon as it's made, and one dot stands in for it: a third of the memory, and nothing to store.
   They don't get made at all until something throws a shadow, and with shadows off they're let go */
const depthOnly=(gl,m)=>{const P=gl.properties,f=P.get(m).__webglFramebuffer;if(f&&f===m.bare)return;/* whatever was being drawn on carries on after. It isn't always the screen */const had=gl.getRenderTarget();gl.setRenderTarget(m);const g=gl.getContext(),q=P.get(m);m.bare=q.__webglFramebuffer;g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,null,0);g.drawBuffers([g.NONE]);const c=P.get(m.texture),t=g.createTexture();g.deleteTexture(c.__webglTexture);c.__webglTexture=t;gl.state.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);gl.clear();gl.setRenderTarget(had)},
  // a wider picture for the longest shadows. The dots stay the same size, there are only more of them
  farShade=(on,...lights)=>{const n=on?3072:2048;if(SHADE.show!==n){SHADE.show=n;SHADE.size=n/2048*2688;SHADE.map.setSize(SHADE.size,SHADE.size);SHADE.map.bare=null;SHADE.stale=2}for(const O of lights)if(O&&O.sun.shadow.mapSize.x!==SHADE.size){O.sun.shadow.mapSize.set(SHADE.size,SHADE.size);const v=O.q/O.wide;O.q=0;O.span(v)}},
  noShade=()=>{for(const m of[SHADE.map,SHADE.rigMap])if(m?.bare){m.dispose();m.bare=null}SHADE.stale=2;SHADE.owner=null};
function setupRenderer(gl){gl.outputColorSpace=T.SRGBColorSpace;gl.toneMapping=T.CustomToneMapping;gl.toneMappingExposure=1;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;SHADE.stale=2;SHADE.owner=null;if(!gl.shadowMap.mine){gl.shadowMap.mine=true;const film=(n,d)=>new T.WebGLRenderTarget(n,n,{format:T.RedFormat,depthTexture:d,minFilter:T.NearestFilter,magFilter:T.NearestFilter});SHADE.map=film(SHADE.size,SHADE.depth);SHADE.rigMap=film(SHADE.small,SHADE.rig);gl.shadowMap.render=sunPass(gl,gl.shadowMap.render)}for(const m of[SHADE.map,SHADE.rigMap])m.bare=null;try{const e=gl.getContext().getExtension('WEBGL_provoking_vertex');e&&e.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL)}catch{}}

/* Rain and snow: one box of drops that wraps around the camera. The graphics chip moves all of it, so it costs one draw */
const makeFall=L=>{if(!L.rain&&!L.flakes&&!L.ash)return null;const ash=!L.rain&&!L.flakes,snow=!!L.flakes||ash,n=ash?340:snow?1500:1000,seed=new Float32Array(n*12),k=new Float32Array(n*8),ix=[];for(let i=0;i<n;i++){const a=[h2(i,1,7),h2(i,2,7),h2(i,3,7)];for(let v=0;v<4;v++){seed.set(a,(i*4+v)*3);k[(i*4+v)*2]=v&1?1:-1;k[(i*4+v)*2+1]=v&2?1:-1}ix.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*12),3));g.setAttribute('seed',new T.BufferAttribute(seed,3));g.setAttribute('k',new T.BufferAttribute(k,2));g.setIndex(ix);const c=lin(ash?blend(L.haze,'#f4ece2',.5):blend(L.haze,'#ffffff',snow?.62:.45));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{air:{value:AIR},col:{value:new T.Vector3(...c)}},vertexShader:`attribute vec3 seed;attribute vec2 k;uniform vec4 air[34];varying float vA;varying vec2 vK;void main(){float t=air[7].x;vK=k;
${snow?`vec3 box=vec3(20.,11.,20.),vel=vec3(${ash?'1.5,-.42,.6':'.8,-1.35,.35'});vec3 p=mod(seed*box+vel*t+.35*vec3(sin(t*.9+seed.x*40.),0.,cos(t*.7+seed.y*37.))-cameraPosition+box*.5,box)-box*.5;
vec3 w=p+cameraPosition+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*k.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*k.y)*(${ash?'.006+.012':'.011+.016'}*seed.z);`
:`vec3 box=vec3(22.,13.,22.),vel=vec3(1.3,-9.4,.6);vec3 p=mod(seed*box+vel*t-cameraPosition+box*.5,box)-box*.5,d=normalize(vel),side=normalize(cross(p,d));vec3 w=p+cameraPosition+side*k.x*(.0035+.0012*length(p)*.5)+d*k.y*(.14+.13*seed.z);`}
vA=smoothstep(1.,2.6,length(p))*(1.-smoothstep(box.x*.34,box.x*.5,length(p.xz)))*(1.-smoothstep(box.y*.38,box.y*.5,abs(p.y)));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform vec3 col;varying float vA;varying vec2 vK;void main(){float a=vA*${snow?'(1.-smoothstep(.45,1.,length(vK)))*.9':'(1.-abs(vK.x))*(1.-vK.y*vK.y)*.46'};gl_FragColor=vec4(col,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;return o};
