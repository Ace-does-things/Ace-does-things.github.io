/* The camera you're looking through.
   Everything else in the game is the place. This is the lens: sun that spills in from the edge of the picture, a row of faint ghosts when it hits the glass, dust on the front of it, corners a shade darker than the middle, and specks drifting
   through the sunlight between here and there. Lamps have had their own glow all along (Overlook.glows).

   None of it's a filter. Nothing gets drawn twice or read back, which is what makes this kind of thing slow. It's a few small see-through cards on top of the picture, one or two draws in all, and the corners are one line in paint that was
   getting mixed anyway (fog_fragment, art.js). Whether the sun can see the camera comes out of the shadow picture the game already has, looked up once for each corner of a card. So a tree, a hill or the cab's own roof puts the flare out, and driving under branches makes it flicker. */
"use strict";
const Lens=(()=>{
const SEEN=`uniform vec4 air[34];uniform highp sampler2DShadow sunDepth,rigDepth;uniform mat4 sunAt;uniform sampler2D gsun;uniform sampler2D gtree;uniform float big;
// how much sun gets to a spot, 0 to 1. Close in it's the shadow picture. Past the edge of that, or with shadows off, it's where the trees' shade lies on the ground
float hill(vec2 o){return texture2D(gsun,big>.5?(o+1024.)/2048.:(o+128.)/256.).r;}
float sunny(vec3 w){vec3 p=(sunAt*vec4(w,1.)).xyz;vec2 e=abs(p.xy-air[28].xy)*air[28].z;
if(air[21].x>.5&&max(e.x,e.y)<.49&&p.z<1.){float s=texture(sunDepth,vec3(p.xy,p.z-.0006));if(air[30].w>.5){vec3 q=p*air[29].xyz+air[30].xyz;if(all(lessThan(abs(q-.5),vec3(.5))))s*=texture(rigDepth,q-vec3(0.,0.,.002));}return s;}
vec2 o=w.xz-air[0].xz/max(air[0].y,.12)*2.;return big>.5?texture2D(gtree,o/256.).r:texture2D(gsun,(o+128.)/256.).g;}
`,U={air:{value:AIR},sunDepth:{value:null},rigDepth:{value:null},sunAt:{value:null},gsun:{value:null},gtree:{value:null},big:{value:0},col:{value:null},eye:{value:null},shape:{value:null}};
// a pile of cards. l: the numbers each one carries, four to a card in as many lists as you like
const cards=(lists,vs,fs,u,o={})=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);let n=0;for(const[k,l]of Object.entries(lists)){g.setAttribute(k,new T.InstancedBufferAttribute(Float32Array.from(l.flat()),4));n=l.length}g.instanceCount=n;
  const m=new T.ShaderMaterial({name:'lens',transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:u,vertexShader:vs,fragmentShader:fs,...o}),q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=50;return q};
const HASH='float grain(){return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}\n';

/* With shadows off those two pictures don't exist, and asking to read one would make it, all 14 MB, at a size the next one might not be. So this stands in, one dot of it */
const BLANK=(()=>{let b;return()=>{if(!b){b=new T.DepthTexture(1,1,T.UnsignedShortType);b.compareFunction=T.LessEqualCompare;b.needsUpdate=true}return b}})();
/* ---------- the sun on the glass ----------
   how: how far along the line from the sun through the middle of the picture (0 the sun, 1 the middle, 2 straight across), how big in heights of the picture, which shape, how bright.
   shape: 0 light spilling in, 1 the glow right around it, 2 a ray, 3 a ghost with six sides, 4 a ring, 5 a speck of dust on the glass */
const make=()=>{const how=[[0,1.25,0,.27],[0,.26,1,.38]],hue=[[1,1,1,0],[1,1,1,0]],ghost=(at,big,k,c,ring)=>{how.push([at,big,ring?4:3,k]);hue.push([...hexy(c),0])};
  for(let i=0;i<3;i++){how.push([0,.40-.05*i,2,.34]);hue.push([1,1,1,.31+i*PI/3])}
  ghost(.62,.022,.20,HUE.amber);ghost(1.28,.040,.13,HUE.teal);ghost(1.42,.018,.22,HUE.apricot);ghost(1.66,.085,.085,HUE.sage);ghost(1.80,.034,.13,HUE.orange);ghost(2.12,.150,.055,HUE.slate);ghost(2.34,.30,.050,HUE.moss,1);
  for(let i=0;i<26;i++){how.push([h2(i,1)*2-1,.004+.011*Math.pow(h2(i,3),2),5,.16+.20*h2(i,4)]);hue.push([1,1,1,h2(i,2)*2-1])}
  return cards({how,hue},SEEN+`uniform vec3 eye;uniform vec4 col;uniform float shape,open;attribute vec4 how,hue;varying vec2 v;varying vec4 c;varying float k;
void main(){v=position.xy;k=how.z;vec4 s=projectionMatrix*vec4(mat3(viewMatrix)*air[0].xyz,0.);gl_Position=vec4(2.,2.,2.,1.);c=vec4(0.);if(s.w<=.02||col.a<=.001)return;
vec2 at=s.xy/s.w;float out_=max(abs(at.x),abs(at.y)),far=length(at*vec2(min(shape,1.4),1.));
// what of it gets to the front of the lens, from five spots around it
vec3 r=normalize(cross(air[0].xyz,vec3(0.,1.,0.))),u=cross(r,air[0].xyz);float see=.2*(sunny(eye)+sunny(eye+r*.32)+sunny(eye-r*.32)+sunny(eye+u*.32)+sunny(eye-u*.32))*open;if(see<=.004)return;
float a=how.w*col.a*see;vec2 p=at*(1.-how.x);float big=how.y,in_=smoothstep(1.35,.85,out_);
if(k<.5)a*=smoothstep(3.6,.5,far);else if(k<2.5)a*=smoothstep(1.5,.95,out_);else if(k<4.5){a*=in_*smoothstep(.05,.45,far);}else{p=vec2(how.x,hue.a);a*=smoothstep(1.5,.1,distance(p*vec2(shape,1.),at*vec2(shape,1.)))*smoothstep(1.7,.9,out_);}
if(a<.002)return;vec2 q=position.xy*big;if(k>1.5&&k<2.5){q=vec2(position.x*big,position.y*.0065);q=vec2(q.x*cos(hue.a)-q.y*sin(hue.a),q.x*sin(hue.a)+q.y*cos(hue.a));}
c=vec4((k>2.5&&k<4.5?hue.rgb*mix(vec3(1.),col.rgb,.5):col.rgb)*a,1.);/* the white of the sun and its rays are out there behind everything. The rest is on the glass */gl_Position=vec4(p+q*2.*vec2(1./shape,1.)*.5*2.,k>.5&&k<2.5?.99999:-1.,1.);}`,
`precision highp float;varying vec2 v;varying vec4 c;varying float k;${HASH}
void main(){float d=length(v),a;
if(k<.5){a=max(0.,1.-d);a*=a*(.45+.55*a);}else if(k<1.5){a=max(0.,1.-d);a=a*a*a*.62+.45*smoothstep(.13,.06,d);}else if(k<2.5){a=max(0.,1.-abs(v.x));a*=a*a*(1.-v.y*v.y);}
else if(k<3.5){vec2 q=abs(v);float h=max(q.x*.866+q.y*.5,q.y);a=smoothstep(.86,.80,h)*(.55+.45*h*h);}else if(k<4.5)a=smoothstep(.80,.88,d)*smoothstep(.98,.90,d);else a=smoothstep(1.,.35,d);
if(a<=0.)discard;gl_FragColor=vec4(c.rgb*a+grain(),0.);}`,{...U,col:{value:new T.Vector4()},eye:{value:new T.Vector3()},shape:{value:1},open:{value:1}})};

/* ---------- specks in the light ----------
   Pollen, dust and bugs. They only show where the sun lands on them, so in the woods they're what tells you where the light comes down through the trees. Brightest looking toward it */
const BOX=15,specks=()=>{const at=[];for(let i=0;i<130;i++)at.push([h2(i,1)*BOX,h2(i,2)*7,h2(i,3)*BOX,h2(i,4)]);
  return cards({at},SEEN+`uniform vec4 col;uniform float px;attribute vec4 at;varying vec2 v;varying vec3 c;
void main(){v=position.xy;c=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);float t=air[7].x,b=at.w*6.28;vec3 box=vec3(${BOX.toFixed(1)},7.,${BOX.toFixed(1)}),w=at.xyz+vec3(t*.21*air[7].y+.35*sin(t*.5+b),.30*sin(t*.33+b*3.)-t*.02,t*.12*air[7].y+.35*cos(t*.41+b));
w=cameraPosition+mod(w-cameraPosition,box)-box*.5;vec3 d=w-cameraPosition;float l=length(d);if(l<.6)return;float s=max(dot(d/l,air[0].xyz),0.);s*=s;float a=col.a*(.16+1.1*s*s)*smoothstep(.6,1.8,l)*smoothstep(7.4,4.5,l)*(.45+.40*sin(t*(1.+at.w*2.)+b*5.));if(a<.01)return;a*=sunny(w)*hill(w.xz);if(a<.01)return;
vec4 p=viewMatrix*vec4(w,1.);float r=(.006+.007*at.w)*(1.+.5*l*.12),r0=px*-p.z;a*=min(1.,r/r0);p.xy+=position.xy*max(r,r0);gl_Position=projectionMatrix*p;c=col.rgb*a;}`,
`precision mediump float;varying vec2 v;varying vec3 c;void main(){float d=abs(v.x)+abs(v.y);if(d>1.)discard;gl_FragColor=vec4(c*(1.-.6*d),0.);}`,{...U,col:{value:new T.Vector4()},px:{value:.002}})};

/* ---------- how much of the sun you can see ----------
   The shadow picture only knows what's close. So this walks out toward the sun from wherever the camera is: the real ground near you, the big map past that, trees standing up against it, and the painted mountains behind it all.
   Three walks, left, middle and right, and each one says how much of the sun is over the skyline there. DISC: how wide the sun is, in radians from the middle to the edge */
const DISC=.026,at_=V3(),land=(tr,x,z)=>{const w=tr.w,W=!w.big?null:w.near?.has(x,z)?w.near:w.mid?.has(x,z)?w.mid:null;return W?W.at(x,z,at_):Sunup.high(tr,x,z)};
const open=(tr,c)=>{const w=tr.w,az=Math.atan2(SUN.x,SUN.z),flat=Math.hypot(SUN.x,SUN.z)||1e-6,el=Math.asin(clamp(SUN.y,-1,1)),up=SUN.y/flat,far=w.big?2600:210,sx=SUN.x/flat,sz=SUN.z/flat,rim=Sunup.rings(tr)[Math.floor((az/TAU+2)*288)%288]*PI/180;let sum=0;
  for(const o of[-.6,0,.6]){const a=az+o*DISC/Math.max(.3,flat),s=Math.sin(a),k=Math.cos(a);let e=-9;for(let d=2.5;d<far;d*=1.075){const v=(land(tr,c.x+s*d,c.z+k*d)-c.y)/d;if(v>e)e=v;if(c.y+up*d>w.max+5)break}sum+=smooth(-DISC,DISC,el-Math.max(Math.atan(e),rim))}
  let see=sum/3*Billow.sun;if(see<.02)return 0;const seen=new Set();
  const from=AIR[84]?30:6;/* closer in than that, the shadow picture's better at it. With shadows off there isn't one */
  for(let d=from+2;d<460&&see>.02;d+=14){const x=c.x+sx*d,z=c.z+sz*d,y=c.y+up*d;if(y-land(tr,x,z)>24)continue;for(const t of w.treesNear(x,z,15)){if(!t.h||seen.has(t))continue;seen.add(t);const q=(t.x-c.x)*sx+(t.z-c.z)*sz;if(q<from)continue;const off=Math.abs((t.x-c.x)*sz-(t.z-c.z)*sx),r=DISC*q,Y=(c.y+up*q-t.y)/t.h,low=t.kind==='juniper';
    // a fir's widest at the bottom, a juniper's a ball on a stick, and a dead one's all trunk
    const K=FIRS[t.k??0],y0=low?.28:K?K.y0:0,y1=low?1:K?K.y1:.95,u=clamp((Y-y0)/(y1-y0),0,1),R=!K&&!low?.016:low?.34:K.crown?K.R:K.R*Math.pow(1-u,K.pow)+.01,wide=R*t.h;
    see*=1-.94*smooth(y0-r/t.h,y0+r/t.h,Y)*(1-smooth(y1-r/t.h,y1+r/t.h,Y))*Math.min(1,wide/r)*(1-smooth(Math.max(0,wide-r),wide+r,off))*smooth(from,from*1.8,q)}}
  return see};

const O={on:true,open,trail:null,sun:null,/* for sunup.js, which asks the same question */SEEN,blank:BLANK,
  // everything goes in one drive's scene and gets handed on to the next one, so the paint's only mixed once
  /* hang on to nothing of a place you've left, it's a hundred megabytes */leave(){this.trail=this.was=null;for(const m of[this.sun,this.dust])if(m){m.removeFromParent();const u=m.material.uniforms;u.gsun=u.gtree={value:null}}},
  move(tr){this.trail=tr;this.sun??=make();this.dust??=specks();for(const m of[this.sun,this.dust]){m.removeFromParent();tr.scene.add(m);m.visible=true}this.fresh=3;this.was=null;
    const near=tr.tsun.near;for(const m of[this.sun,this.dust]){const u=m.material.uniforms;u.sunAt.value=tr.light.sun.shadow.matrix;u.gsun=tr.tsun;u.gtree=near||tr.tsun;u.big.value=near?1:0}},
  // the corners. Off anywhere but out driving
  corners(gl,on){const g=gl.domElement;AIR[91]=1/(g.width||1);AIR[95]=1/(g.height||1);AIR[99]=on&&this.on?.42:0},
  tick(tr,cam,gl){this.corners(gl,true);if(!this.on){if(this.trail)for(const m of[this.sun,this.dust])m.visible=false;return}if(this.trail!==tr)this.move(tr);
    const L=tr.L,first=this.fresh-->0,col=hexy(L.sun),clear=clamp((L.key-.8)/3.4,0,1.1),k=SUN.y>.02?clear*(L.hour==='night'?0:1):0,wet=Math.max(AIR[80],AIR[81]),S=this.sun,D=this.dust;for(const m of[S,D]){const u=m.material.uniforms,off=!AIR[84];u.sunDepth.value=off?BLANK():SHADE.depth;u.rigDepth.value=off?BLANK():SHADE.rig}
    {const u=S.material.uniforms,e=cam.matrixWorld.elements,f=-(e[8]*SUN.x+e[9]*SUN.y+e[10]*SUN.z);u.col.value.set(...col,k);u.shape.value=cam.aspect;/* from the driver's seat, count from out in front of your hat */const q=App.C.mode===1&&!App.eyes?.5:0;u.eye.value.set(cam.position.x-e[8]*q-(tr.org?.x||0),cam.position.y-e[9]*q,cam.position.z-e[10]*q-(tr.org?.z||0));S.visible=first||k>.02&&f>-.05;
      // only when there's something new to look at
      if(S.visible){const c=cam.position,w=this.was??=[1e9,0,0,0,0];if(first||Math.hypot(c.x-w[0],c.y-w[1],c.z-w[2])>.12||Math.abs(SUN.y-w[3])+Math.abs(SUN.x-w[4])>.0004){this.was=[c.x,c.y,c.z,SUN.y,SUN.x];u.open.value=open(tr,c)}}}
    {const u=D.material.uniforms,a=k*(1-Math.min(1,wet*1.6))*(L.deep?0:1)*.62;u.col.value.set(...col,a);u.px.value=1.1*Math.tan(cam.fov*DEG/2)*2/(gl.domElement.height||1);D.visible=first||a>.02}}};
return O})();
