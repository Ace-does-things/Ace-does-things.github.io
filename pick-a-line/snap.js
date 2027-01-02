/* Taking a picture. The drive stops where it is, you walk the camera around it, and then it draws that one moment again, slowly.
   A frame out driving gets a sixtieth of a second. This gets a few whole ones, because nothing in it is moving. It draws the same scene over and over, each time from a slightly different spot, and adds them all up:
   - a different place inside every dot, so edges come out smooth.
   - a different place on the front of the lens, so what isn't in focus really is out of focus.
   - a different place on the sun, so shadows are sharp where they touch and go soft farther off.
   - a different piece of the sky, with a shadow picture of its own. Whatever can't see much sky gets darker: under a truck, back in the trees, down in a rut. Nothing out driving can afford that one.
   It's the paint that's already mixed, so it starts right away and it can't look like a different game.
   Memory's what runs out, not time. The adding up is done in one big picture, and what gets drawn into it is a piece at a time. It all gets let go the minute it's done.
   dev/snap.mjs checks it. */
"use strict";
const Dark=(()=>{
const P=8,VS='void main(){gl_Position=vec4(position.xy,0.,1.);}',
// the grade in art.js bends light on its way to the screen. That gets straightened out before anything's added up and bent back after, so a lamp that's out of focus stays bright
TONE=`vec3 lin_(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 light(vec3 d){vec3 c=min(lin_(d),.998),a=2.05-1.95*c,b=.30-.92*c;return(sqrt(b*b+1.6*a*c)-b)/(2.*a);}
vec3 shown(vec3 x){x=max(x,0.);vec3 c=x*(2.05*x+.30)/(x*(1.95*x+.92)+.40);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
const paint=(name,fs,u,o={})=>new T.ShaderMaterial({name,depthTest:false,depthWrite:false,fog:false,toneMapped:false,blending:T.NoBlending,uniforms:u,vertexShader:VS,fragmentShader:'precision highp float;precision highp sampler2DShadow;\n'+fs,...o});
const V=(x=0)=>({value:x}),
// one look, on its way into the pile
ADD=()=>paint('snap add',TONE+`uniform sampler2D pic,dep;uniform ivec2 off;uniform vec2 size;uniform mat4 back;uniform vec3 eye,fwd,toward;uniform float focus,blur,few,turn,shade;
uniform sampler2DShadow sunDepth,rigDepth,skyDepth;uniform mat4 sunAt,skyAt;uniform vec4 s0,s1,s2;uniform vec3 sky,under,sunlit,amb;uniform vec2 haze;
vec3 at(ivec2 p){vec4 w=back*vec4((vec2(p)+.5)/size*2.-1.,texelFetch(dep,p,0).r*2.-1.,1.);return w.xyz/w.w;}
float soft(vec3 w){return blur*abs(1.-focus/max(dot(w-eye,fwd),.05));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy)-off;vec3 w=at(p),c=light(texelFetch(pic,p,0).rgb);float l=length(w-eye);
// a lot of blur out of not many looks comes out as a stack of ghosts. Each look gets smeared by about as far as the ghosts are apart, and only where it's that blurry anyway
float r=min(soft(w)*few,6.);if(r>.6){float n=1.;for(int i=0;i<6;i++){float a=turn+float(i)*2.4;ivec2 q=p+ivec2(floor(vec2(cos(a),sin(a))*r*sqrt((float(i)+.7)/6.)+.5));if(soft(at(q))*few>r*.5){c+=light(texelFetch(pic,q,0).rgb);n++;}}c/=n;}
if(shade>0.&&l<90.){vec3 x0=at(p-ivec2(1,0))-w,x1=at(p+ivec2(1,0))-w,y0=at(p-ivec2(0,1))-w,y1=at(p+ivec2(0,1))-w,X=dot(x0,x0)<dot(x1,x1)?-x0:x1,Y=dot(y0,y0)<dot(y1,y1)?-y0:y1,n=cross(X,Y);float m=length(n);if(m>0.){n/=m;if(dot(n,w-eye)>0.)n=-n;
vec3 k=(skyAt*vec4(w+n*.05+toward*.03,1.)).xyz;vec2 e=abs(k.xy-.5);float rim=smoothstep(.49,.40,max(e.x,e.y)),see=rim>0.?texture(skyDepth,vec3(k.xy,min(k.z,1.)-.0004)):1.,up=(1.+n.y)*.5,f=max(dot(n,toward),0.)*see*4./(1.08+n.y),g=.10+.16*(1.-n.y);
f=mix(1.,(up*f+g)/(up+g),rim);
// how much of what's here came off the sky, and how much straight from the sun
float s=max(dot(n,sunlit),0.);if(s>0.){vec3 q=(sunAt*vec4(w+vec3(0.,.05,0.),1.)).xyz;vec2 d=abs(q.xy-s0.xy)*s0.z;if(max(d.x,d.y)<.49&&q.z<1.){s*=texture(sunDepth,vec3(q.xy,q.z-.0004));if(s2.w>.5){vec3 v=q*s1.xyz+s2.xyz;if(all(lessThan(abs(v-.5),vec3(.5))))s*=texture(rigDepth,v-vec3(0.,0.,.001));}}}
float a=max(amb.x+amb.y*n.y+amb.z*max(dot(n,sunlit),0.)+mix(under.x,sky.x,up),.001),part=a/(a+s*under.y)*exp(-haze.x*l)*shade;
// light that gets in under there has bounced off whatever's there, so it keeps some of that color
vec3 hue=c/max(max(c.r,max(c.g,c.b)),.001);c*=mix(vec3(1.),mix(vec3(f),vec3(f)*(.86+.14*hue)+(1.-min(f,1.))*.10*hue,.9),part);}}
gl_FragColor=vec4(c,1.);}`,{pic:V(),dep:V(),off:V(new T.Vector2()),size:V(new T.Vector2()),back:V(new T.Matrix4()),eye:V(new T.Vector3()),fwd:V(new T.Vector3()),toward:V(new T.Vector3()),focus:V(8),blur:V(0),few:V(.1),turn:V(0),shade:V(0),sunDepth:V(),rigDepth:V(),skyDepth:V(),sunAt:V(new T.Matrix4()),skyAt:V(new T.Matrix4()),s0:V(new T.Vector4()),s1:V(new T.Vector4()),s2:V(new T.Vector4()),sky:V(new T.Vector3()),under:V(new T.Vector3()),sunlit:V(new T.Vector3()),amb:V(new T.Vector3()),haze:V(new T.Vector2())},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,transparent:true}),
// what's bright enough to spill, small. Then that, smeared one way and then the other
SPILL=()=>paint('snap spill',`uniform sampler2D acc;uniform float n;uniform vec2 step_;void main(){vec2 a=(gl_FragCoord.xy-.5)*step_;vec3 s=vec3(0.);for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec3 c=texelFetch(acc,min(ivec2(a+(vec2(i,j)+.5)*step_*.25),textureSize(acc,0)-1),0).rgb*n;s+=c*smoothstep(.8,2.6,max(c.r,max(c.g,c.b)));}gl_FragColor=vec4(s/16.,1.);}`,{acc:V(),n:V(1),step_:V(new T.Vector2())}),
SMEAR=()=>paint('snap smear',`uniform sampler2D pic;uniform vec2 way,px;void main(){vec2 u=gl_FragCoord.xy*px;vec3 s=vec3(0.);float n=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/50.);s+=texture2D(pic,u+way*float(i)).rgb*k;n+=k;}gl_FragColor=vec4(s/n,1.);}`,{pic:V(),way:V(new T.Vector2()),px:V(new T.Vector2())}),
// and out of the pile, the way it'll look. from, size: which part of it, and how big that part is where it's going
OUT=()=>paint('snap out',TONE+`uniform sampler2D acc,glow,lens;uniform float n,corner,flare,spill;uniform vec2 from,size;
vec3 dot_(ivec2 p){return texelFetch(acc,clamp(p,ivec2(0),textureSize(acc,0)-1),0).rgb*n;}
vec3 near(vec2 p){p-=.5;ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);if(f.x+f.y<.001)return dot_(i);return mix(mix(dot_(i),dot_(i+ivec2(1,0)),f.x),mix(dot_(i+ivec2(0,1)),dot_(i+ivec2(1,1)),f.x),f.y);}
void main(){vec2 S=vec2(textureSize(acc,0)),u=(gl_FragCoord.xy+from)/size,p=u*S;vec3 g=texture2D(glow,u).rgb*spill,c=shown(near(p)+g),b=shown(near(p+vec2(1.,0.))+g)+shown(near(p-vec2(1.,0.))+g)+shown(near(p+vec2(0.,1.))+g)+shown(near(p-vec2(0.,1.))+g);
c+=clamp((c-b*.25)*.45,-.05,.05);c+=texture2D(lens,u).rgb*flare;vec2 q=u-.5;c*=1.-corner*dot(q,q);
c+=(fract(sin(dot(gl_FragCoord.xy+from,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`,{acc:V(),glow:V(),lens:V(),n:V(1),corner:V(0),flare:V(1),spill:V(.10),from:V(new T.Vector2()),size:V(new T.Vector2())});

let kit=null;const tools=()=>kit??=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const q=new T.Mesh(g),s=new T.Scene();q.frustumCulled=false;s.add(q);s.matrixWorldAutoUpdate=false;return{q,s,cam:new T.Camera(),add:ADD(),spill:SPILL(),smear:SMEAR(),out:OUT()}})();
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
// a target the game's own paint can go straight onto. three.js mixes everything again for a plain one; this kind it takes for a screen
const film=(w,h,deep)=>{const t=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:!!deep,...(deep?{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)}:{})});t.texture.colorSpace=T.SRGBColorSpace;t.texture.internalFormat='RGBA8';t.isXRRenderTarget=true;return t},
  half=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
// n spots spread evenly over a disc, or up over the sky, in no order at all, so stopping early only costs smoothness
const mix_=(l,seed)=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(h2(i,seed,l.length)*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l},many=(n,f,seed)=>mix_(Array.from({length:n},(_,i)=>f((i+.5)/n,i*2.399963)),seed),
  disc=(u,a)=>[Math.sqrt(u)*Math.cos(a),Math.sqrt(u)*Math.sin(a)],dome=(u,a)=>{const y=.06+.94*u,r=Math.sqrt(1-y*y);return[r*Math.cos(a),y,r*Math.sin(a)]};

/* One picture being made. o: how big (w, h), how many looks (n), the most dots to draw at once (piece), and whether the sky gets its shadows too (sky: how big that picture is).
   cam: where from. focus: metres out to what's sharp. blur: how wide a far off light gets, as a part of the picture's height */
class Pile{
  constructor(gl,trail,cam,{w,h,n,piece=4.2e6,sky=0,focus=8,blur=0,mid}){const g=gl.getContext(),whole=!!gl.extensions.get('EXT_color_buffer_float')&&!!gl.extensions.get('EXT_float_blend');gl.extensions.get('EXT_color_buffer_half_float');
    Object.assign(this,{gl,trail,w,h,focus,blur,at:0,fences:[],shade:AIR[84]>0&&trail.light.sun.castShadow});this.n=whole?n:Math.min(n,64);
    this.eye=cam.clone(false);this.eye.clearViewOffset();this.eye.aspect=w/h;this.eye.updateProjectionMatrix();this.eye.updateMatrixWorld();this.home=this.eye.position.clone();const E=this.eye.matrixWorld.elements;this.X=V3(E[0],E[1],E[2]);this.Y=V3(E[4],E[5],E[6]);this.F=V3(-E[8],-E[9],-E[10]);
    this.pile=new T.WebGLRenderTarget(w,h,{type:whole?T.FloatType:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
    // cut across, so every piece is as wide as the picture
    const c=Math.max(1,Math.ceil(w*h/piece)),t=this.th=Math.ceil(h/c);this.cuts=Array.from({length:c},(_,i)=>i*t);this.look=film(w+P*2,t+P*2,true);
    const s=Math.max(8,Math.round(Math.max(w,h)/480)),a=Math.ceil(w/s),b=Math.ceil(h/s);this.glow=[half(a,b),half(a,b)];this.lens=film(Math.ceil(w/2),Math.ceil(h/2));this.lens.texture.minFilter=this.lens.texture.magFilter=T.LinearFilter;
    if(this.shade&&sky){const D=new T.DepthTexture(sky,sky,T.UnsignedShortType);D.compareFunction=T.LessEqualCompare;D.minFilter=D.magFilter=T.LinearFilter;this.sky=new T.WebGLRenderTarget(sky,sky,{format:T.RedFormat,depthTexture:D,minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.dot=film(1,1)}
    const O=this.light=trail.light;this.was={x:O.x.clone(),y:O.y.clone(),z:O.z.clone(),q:O.q/O.wide};this.mid=mid;this.deal();this.wipe();this.sun(null);this.flare()}
  deal(){const n=this.n;this.dots=many(n,(u,a)=>[u-.5,(a*.2628)%1-.5],3);/* those two together are spread out in a square */this.dots=mix_(Array.from({length:n},(_,i)=>[(.5+i*.7548777)%1-.5,(.5+i*.5698403)%1-.5]),1);this.glass=many(n,disc,2);this.suns=many(n,disc,4);this.domes=many(n,dome,5)}
  wipe(){const gl=this.gl;this.keep(()=>{gl.setRenderTarget(this.pile);gl.setClearColor(0,0);gl.clear()});this.at=0}
  // run something, then put back how the screen gets cleared
  keep(f){const gl=this.gl,c=new T.Color(),a=gl.getClearAlpha(),auto=gl.autoClear,ev=gl.toneMappingExposure,k=AIR[99];gl.getClearColor(c);try{return f()}finally{gl.setRenderTarget(null);gl.setClearColor(c,a);gl.autoClear=auto;gl.toneMappingExposure=ev;AIR[99]=k}}
  quad(m,to){const K=tools();K.q.material=m;this.gl.setRenderTarget(to);this.gl.render(K.s,K.cam)}
  // point the sun somewhere: at a spot on its own face (d), or up at a piece of the sky (s)
  aim(z){const O=this.light;O.z.copy(z);O.x.set(0,1,0);if(Math.abs(z.y)>.995)O.x.set(0,0,1);O.x.cross(z).normalize();O.y.copy(z).cross(O.x);O.follow(this.mid);SHADE.stale=2;SHADE.owner=null}
  sun(d){const W=this.was,z=W.z.clone();if(d){const r=.012;z.addScaledVector(W.x,d[0]*r).addScaledVector(W.y,d[1]*r).normalize()}this.aim(z)}
  // the flare's on the glass, not out there, so it goes on once at the end
  flare(){const S=Lens.sun,gl=this.gl;this.shine=!!(S?.visible&&Lens.on);this.keep(()=>{gl.setRenderTarget(this.lens);gl.setClearColor(0,1);gl.clear();if(!this.shine)return;const e=this.eye.clone(),s=this.trail.scene,m=S.layers.mask,lamps=[];e.layers.set(30);s.traverse(o=>{if(o.isLight)lamps.push(o)});for(const o of lamps)o.layers.enable(30);S.layers.set(30);S.material.uniforms.shape.value=this.w/this.h;
      /* it looks in the sun's shadow picture, so there has to be one, with everything in it */SHADE.eye=this.eye;try{gl.autoClear=false;gl.render(s,e)}finally{SHADE.eye=null;S.layers.mask=m;for(const o of lamps)o.layers.disable(30)}})}
  // the piece of sky this look gets: everything's shadow from up there, in a picture that isn't the sun's
  dark(d){const S=SHADE,O=this.light,gl=this.gl,s=this.trail.scene,o={map:S.map,size:S.size,show:S.show,small:S.small,live:O.live,q:O.q,wide:O.wide,ms:O.sun.shadow.mapSize.x},n=this.sky.width,lamps=this.lamps??=(()=>{const l=[];s.traverse(q=>{if(q.isLight)l.push(q)});return l})();
    this.blind??=(()=>{const c=this.eye.clone();c.layers.set(31);return c})();
    S.map=this.sky;S.size=n;S.show=n/1.3125;O.live=[];O.q=0;O.sun.shadow.mapSize.set(n,n);O.span(Math.min(24,this.wide)/(S.show/2048));this.aim(V3(...d));for(const l of lamps)l.layers.enable(31);S.eye=this.eye;
    try{gl.setRenderTarget(this.dot);gl.render(s,this.blind);tools().add.uniforms.skyAt.value.copy(O.sun.shadow.matrix)}
    finally{S.eye=null;for(const l of lamps)l.layers.disable(31);S.map=o.map;S.size=o.size;S.show=o.show;O.live=o.live;O.q=0;O.sun.shadow.mapSize.set(o.ms,o.ms);O.span(o.q/(S.show/2048));O.sun.shadow.map=S.map;S.stale=2;S.owner=null}}
  spread(v){this.wide=v;this.light.q=0;this.light.span(v)}
  // one more look
  one(){if(this.at>=this.n)return false;const i=this.at++,gl=this.gl,{w,h,eye,light:O}=this,K=tools(),U=K.add.uniforms,s=this.trail.scene,hid=[Lens.sun].filter(o=>o?.visible),ev=this.trail.L.ev;
    this.keep(()=>{AIR[99]=0;gl.toneMappingExposure=ev;Wild.dots(h);for(const o of hid)o.visible=false;try{
      const[jx,jy]=this.dots[i],[lx,ly]=this.glass[i],lens=this.blur*this.focus*Math.tan(eye.fov*DEG/2),u=lx*lens,v=ly*lens,ox=i*5&3,oy=(i*5>>2)&3,tw=w+P*2,th=this.th+P*2;eye.position.copy(this.home).addScaledVector(this.X,u).addScaledVector(this.Y,v);eye.updateMatrixWorld();
      if(this.shade){this.spread(this.wide);this.sun(this.suns[i])}
      for(const[k,y0]of this.cuts.entries()){eye.setViewOffset(w,h,-P+ox,h-(y0-P+oy)-th,tw,th);const m=eye.projectionMatrix.elements;m[8]-=m[0]*u/this.focus+2*jx/tw;m[9]-=m[5]*v/this.focus+2*jy/th;eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
        gl.autoClear=true;gl.setRenderTarget(this.look);gl.setClearColor(0,1);gl.render(s,eye);
        // with the picture done, the sun's shadows are finished with till the next look. In pieces, the sky's only gets made the once, and the sun's again after it
        U.s0.value.fromArray(AIR,112);U.s1.value.fromArray(AIR,116);U.s2.value.fromArray(AIR,120);U.sunAt.value.copy(O.sun.shadow.matrix);U.back.value.multiplyMatrices(eye.matrixWorld,eye.projectionMatrixInverse);
        U.shade.value=0;if(this.sky){if(!k)this.dark(this.domes[i]);U.shade.value=.92;U.skyDepth.value=this.sky.depthTexture;U.sunDepth.value=SHADE.depth;U.rigDepth.value=SHADE.rig;U.toward.value.set(...this.domes[i]);U.sunlit.value.copy(this.was.z);this.airs(U);if(this.cuts.length>1&&k<this.cuts.length-1)this.sun(this.suns[i])}
        else U.skyDepth.value=U.sunDepth.value=U.rigDepth.value=this.shade?SHADE.depth:blank();
        U.pic.value=this.look.texture;U.dep.value=this.look.depthTexture;U.off.value.set(-P+ox,y0-P+oy);U.size.value.set(tw,th);U.eye.value.copy(eye.position);U.fwd.value.copy(this.F);U.focus.value=this.focus;U.blur.value=this.blur*h/2;U.few.value=1.5/Math.sqrt(this.n);U.turn.value=i*1.7;
        gl.autoClear=false;const t=this.pile;t.viewport.set(0,y0,w,Math.min(this.th,h-y0));t.scissor.copy(t.viewport);t.scissorTest=true;this.quad(K.add,t);t.scissorTest=false;t.viewport.set(0,0,w,h)}
    }finally{for(const o of hid)o.visible=true;Wild.dots(gl.getDrawingBufferSize(new T.Vector2()).y)}});return true}
  // how strong the sky is next to the sun, in the same numbers the paint uses
  airs(U){const a=k=>lum(AIR[k*4],AIR[k*4+1],AIR[k*4+2])*Math.PI*.3,c=l=>lum(l.r,l.g,l.b),H=this.light.hemi,S=this.light.sun;U.amb.value.set(a(22),a(23),a(24));U.sky.value.x=c(H.color)*H.intensity;U.under.value.set(c(H.groundColor)*H.intensity,c(S.color)*S.intensity,0);U.haze.value.x=AIR[3]}
  // what there is so far, onto the screen (to: nothing) or into a strip of the finished one
  bloom(){const K=tools(),[a,b]=this.glow;this.keep(()=>{const u=K.spill.uniforms,s=K.smear.uniforms,k=this.h*.05/12;u.acc.value=this.pile.texture;u.n.value=1/this.at;u.step_.value.set(this.w/a.width,this.h/a.height);this.quad(K.spill,a);s.px.value.set(1/a.width,1/a.height);for(let i=0;i<2;i++){const f=i?.35:1;s.pic.value=a.texture;s.way.value.set(k*f/this.w,0);this.quad(K.smear,b);s.pic.value=b.texture;s.way.value.set(0,k*f/this.h);this.quad(K.smear,a)}})}
  show(to=null,W,H,y=0){const K=tools(),u=K.out.uniforms;this.keep(()=>{u.acc.value=this.pile.texture;u.n.value=1/Math.max(1,this.at);u.glow.value=this.glow[0].texture;u.lens.value=this.lens.texture;u.flare.value=this.shine?1:0;u.corner.value=Lens.on?.42:0;u.from.value.set(0,y);u.size.value.set(W,H);this.quad(K.out,to)})}
  // don't get ahead of the chip. A phone that's handed ten seconds of work at once thinks it's hung
  mark(){const g=this.gl.getContext();this.fences.push(g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0));g.flush()}
  behind(){const g=this.gl.getContext();this.fences=this.fences.filter(f=>{if(!f||g.isContextLost()||g.getSyncParameter(f,g.SYNC_STATUS)===g.SIGNALED){if(f)g.deleteSync(f);return false}return true});return this.fences.length}
  // off the chip and onto a page, a strip at a time. The parts that were only for drawing it go first, to make room
  async canvas(){const{w,h,gl}=this;this.bloom();this.thin();const c=el('canvas',{width:w,height:h}),g=c.getContext('2d'),n=Math.min(256,h),t=film(w,n),px=new Uint8Array(w*n*4);try{for(let y=0;y<h;y+=n){this.show(t,w,h,y);const k=Math.min(n,h-y);gl.readRenderTargetPixels(t,0,0,w,k,px);const im=g.createImageData(w,k),row=w*4;for(let j=0;j<k;j++)im.data.set(px.subarray(j*row,(j+1)*row),(k-1-j)*row);g.putImageData(im,0,h-y-k);await new Promise(r=>setTimeout(r,0))}}finally{t.dispose()}return c}
  thin(){for(const k of['look','sky','dot'])if(this[k]){this[k].depthTexture?.dispose();this[k].dispose();this[k]=null}const O=this.light,W=this.was;if(!W)return;O.x.copy(W.x);O.y.copy(W.y);O.z.copy(W.z);O.q=0;O.span(W.q);O.A=1e9;SHADE.stale=2;SHADE.owner=null;this.was=null}
  free(){this.thin();for(const t of[this.pile,this.lens,...this.glow])t.dispose();const g=this.gl.getContext();for(const f of this.fences)g.deleteSync(f);this.fences=[];if(kit)for(const m of[kit.add,kit.spill,kit.smear,kit.out])for(const u of Object.values(m.uniforms))if(u.value?.isTexture)u.value=null}
}
// something for the shadow slots to hold when there aren't any
const blank=(()=>{let b;return()=>{if(!b){b=new T.DepthTexture(1,1,T.UnsignedShortType);b.compareFunction=T.LessEqualCompare;b.needsUpdate=true}return b}})();
// how far off is whatever's under your finger? Draws just that one dot and reads it back
const far=(gl,scene,cam,W,H,x,y)=>{const t=film(1,1,true),o=film(1,1),e=cam.clone(false),K=tools(),m=paint('snap far','uniform sampler2D d;void main(){float z=texelFetch(d,ivec2(0),0).r;gl_FragColor=vec4(floor(z*255.)/255.,fract(z*255.),fract(z*65025.),1.);}',{d:V(t.depthTexture)}),px=new Uint8Array(4);
  try{e.setViewOffset(W,H,Math.floor(x),Math.floor(y),1,1);gl.setRenderTarget(t);gl.clear();gl.render(scene,e);K.q.material=m;gl.setRenderTarget(o);gl.render(K.s,K.cam);gl.readRenderTargetPixels(o,0,0,1,1,px)}finally{gl.setRenderTarget(null);t.depthTexture.dispose();t.dispose();o.dispose();m.dispose()}
  const z=px[0]/255+px[1]/65025+px[2]/16581375,n=e.near,f=e.far;return z>=.99999?1e3:Math.min(1e3,n*f/(f-z*(f-n)))};
return{Pile,far}})();

/* ---------- the screen ---------- */
const Snap={on:false,mm:35,soft:.45,tip:0,
  // it's on the page already, or it goes on the first time you ask
  open(){if(this.on||App.mode!=='pause'||!App.sim)return;const c=App.cam,x=App.sim.ch.x,P=App.sim.P,V=App.view;this.on=true;this.held={eyes:App.eyes,seated:V.seated,glass:V.m.glass.opacity,rig:Foot.rig?.visible,cam:c.clone(false),hole:App.trail.hole.value.clone()};
    const near=Math.hypot(c.position.x-x[0],c.position.z-x[2])<30,d=c.getWorldDirection(V3());/* on foot and a long way off, it's about whatever you were looking at */
    this.mid=near?[x[0],x[1]+.15,x[2]]:[c.position.x+d.x*7,c.position.y+d.y*7-.3,c.position.z+d.z*7];this.home=[...this.mid];this.size=near?Math.hypot(P.nose+P.tail,P.half*2)/2:3;
    const q=[c.position.x-this.mid[0],c.position.y-this.mid[1],c.position.z-this.mid[2]],r=Math.hypot(...q);this.dist=clamp(r,V.seated?this.size*2.6:1.5,40);this.yaw=V.seated?Math.atan2(q[0],q[2])+.6+Math.atan2(App.sim.ch.R[2],App.sim.ch.R[8]):Math.atan2(q[0],q[2]);this.pitch=V.seated?.16:clamp(Math.asin(clamp(q[1]/r,-1,1)),-.1,1.4);
    this.mm=35;this.soft=.45;this.tip=0;this.at=null;this.up=near?0:null;V.sit(false);V.m.glass.opacity=V.clear||.3;if(Foot.rig)Foot.rig.visible=false;App.screen('photo');this.ui();this.stir();$('snapgo').focus({preventScroll:true})},
  shut(){if(!this.on)return;this.stop();const H=this.held;this.on=false;App.eyes=H.eyes;App.view.sit(H.seated);App.view.m.glass.opacity=H.glass;if(Foot.rig)Foot.rig.visible=H.rig;{const c=App.cam,o=H.cam;c.copy(o,false);c.updateMatrixWorld();App.trail.hole.value.copy(H.hole)}this.settle();SHADE.stale=2;App.screen('pause');App.draw(.001);$('snapb').focus({preventScroll:true})},
  // anything half made gets let go
  stop(){this.busy=0;this.pile?.free();this.pile=null;if(this.rich){this.rich=false;App.trail.quality(App.gfx)}if(this.url){URL.revokeObjectURL(this.url);this.url=this.file=null}const b=$('snap');b.classList.remove('making','made');$('snapimg').removeAttribute('src')},
  back(){if(this.busy||this.url){this.stop();this.stir();this.ui();$('snapgo').focus({preventScroll:true})}else this.shut()},

  /* ---------- where the camera is ---------- */
  stir(){this.still=0;if(this.pile&&!this.busy){this.pile.free();this.pile=null}},
  turn(x,y){this.yaw-=x;this.pitch=clamp(this.pitch+y,-.35,1.5);this.stir()},near(k){this.dist=clamp(this.dist*k,1,45);this.stir()},
  slide(x,y){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),m=this.mid,h=this.home;m[0]=clamp(m[0]-c*x,h[0]-14,h[0]+14);m[2]=clamp(m[2]+s*x,h[2]-14,h[2]+14);m[1]=clamp(m[1]+y,h[1]-3,h[1]+12);this.stir()},
  place(cam){const[x,y,z]=this.mid,d=this.dist,p=this.pitch,W=App.world,c=cam.position,up=App.cam.aspect<1;c.set(x+Math.sin(this.yaw)*Math.cos(p)*d,y+Math.sin(p)*d,z+Math.cos(this.yaw)*Math.cos(p)*d);const g=W.ground(c.x,c.z)+.22;if(c.y<g)c.y=g;
    cam.up.set(0,1,0);cam.lookAt(x,y,z);cam.rotateZ(this.tip*DEG);cam.fov=2*Math.atan((up?18:12)/this.mm)/DEG;cam.near=.2;cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();
    // what the land, the trees and the grass get worked out around: a little way out in front of you
    const D=cam.getWorldDirection(V3()),k=Math.min(d*.6,10);App.eyes=[c.x+D.x*k,c.y,c.z+D.z*k];/* a tree steps aside for you when you're driving. Not for a picture */App.trail.see(cam,App.sim.ch.x,-2)},
  // how far out it's sharp: the near side of the truck till you touch something
  sharp(){const c=App.cam,D=c.getWorldDirection(V3()),q=this.at||this.mid,d=(q[0]-c.position.x)*D.x+(q[1]-c.position.y)*D.y+(q[2]-c.position.z)*D.z;return Math.max(.4,this.at?d:d-Math.min(this.size*.45,d*.3))},
  blur(){return .05*this.soft*this.soft},
  // the world around the camera, caught up to where it is. No time goes by
  settle(dt=1e-5){const t=App.trail;t.update(1e-5,App.sim,App.view,App.cam);Camp.frame(1e-5);Lens.tick(t,App.cam,App.gl);/* the sun only climbs while you're driving. This is the rays, finding the skyline from over here */Sunup.tick(t,App.cam,dt);Murk.tick(t,App.cam,0)},
  rays(){const t=App.trail;Sunup.survey(t,App.cam.position,65);Sunup.fresh=1;for(let i=0;i<2;i++)Sunup.tick(t,App.cam,1e-5)},
  reach(){return clamp(this.dist+9,App.trail.lit||15,38)},
  aim(o){const c=App.cam,D=c.getWorldDirection(V3()),k=this.dist*.72,m={x:c.position.x+D.x*k,y:this.mid[1],z:c.position.z+D.z*k},p=new Dark.Pile(App.gl,App.trail,c,{focus:this.sharp(),blur:this.blur(),mid:m,...o});return p},
  focus(px,py){const v=$('view'),r=v.getBoundingClientRect(),x=(px-r.left)/r.width,y=(py-r.top)/r.height;if(x<0||y<0||x>1||y>1)return;this.stir();const c=App.cam,d=Dark.far(App.gl,App.trail.scene,c,1000,1000/c.aspect,x*1000,y*1000/c.aspect),q=V3(x*2-1,1-y*2,.5).unproject(c).sub(c.position),D=c.getWorldDirection(V3());q.multiplyScalar(d/q.dot(D)).add(c.position);this.at=[q.x,q.y,q.z];
    const s=$('snapdot');s.style.left=x*100+'%';s.style.top=y*100+'%';s.classList.remove('go');s.offsetWidth;s.classList.add('go');if(this.soft<.05){this.soft=.35;this.ui()}Sound.tap('tick')},

  /* ---------- drawing it ----------
     While you're moving it's an ordinary frame. Hold still and a small pile starts, so the blur you're looking at is the blur you'll get. The real one's bigger, with a lot more looks in it */
  frame(dt){const gl=App.gl,cv=gl.domElement,key=cv.width+'x'+cv.height;if(key!==this.key){this.key=key;if(!this.busy&&!this.url)this.stir();else this.redo=true}if(this.url)return;if(this.busy)return this.work();
    if(!this.pile){this.place(App.cam);this.settle(dt);gl.toneMappingExposure=App.trail.L.ev;gl.render(App.trail.scene,App.cam);if(this.fingers?.size||App.trail.sowing)this.still=0;if((this.still+=dt)<.35||this.plain)return;
      const s=Math.min(1,Math.sqrt((Hands.touch?1.3e6:2.4e6)/(cv.width*cv.height)));this.pile=this.aim({w:Math.round(cv.width*s),h:Math.round(cv.height*s),n:24});this.pile.spread(App.trail.lit||15);return}
    const p=this.pile;if(p.at>=p.n||p.behind()>1)return;p.one();p.mark();if(p.at>5||p.at===p.n){if(!(p.at%4)||p.at===p.n)p.bloom();p.show(null,cv.width,cv.height)}},
  // how big, how many looks and how much of it at a time. A phone's screen is small, and so is its memory
  plan(){const c=App.cam.aspect,m=App.gl.capabilities.maxTextureSize,[long,most]=Hands.touch?[2800,3.7e6]:[3840,8.3e6],w=Math.min(c>1?long:long*c,Math.sqrt(most*c),m-32);return{w:Math.round(w/2)*2,h:Math.round(w/c/2)*2,n:Math.round((Hands.touch?72:96)*(1+1.2*this.soft)),piece:Hands.touch?1.9e6:4.2e6,sky:Hands.touch?1536:2048,...this.test}},
  async take(){if(this.busy||this.url)return;this.stir();const me=this.busy=(this.nth=(this.nth||0)+1);$('snap').classList.add('making');this.say(0);Sound.tap('clunk');const go=()=>this.busy===me,rest=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
    try{await rest();if(!go())return;
      // more of everything that's cheap to have more of, for as long as this takes. Then wait for it all to come up
      const t=App.trail,g=App.gfx;this.rich=true;t.quality({...g,wood:4,land:3,grass:Hands.touch?g.grass:Math.max(g.grass,g.grass?3:0),lay:g.grass?Hands.touch?3:4:0});const f=App.cam.fov;this.place(App.cam);App.cam.fov=f*1.06;App.cam.updateProjectionMatrix();for(let i=0;i<240&&go()&&(i<4||t.sowing);i++){this.settle();if(!(i%12))await rest()}if(!go())return;App.cam.fov=f;App.cam.updateProjectionMatrix();App.cam.updateMatrixWorld();Lens.tick(t,App.cam,App.gl);this.rays();
      this.pile=this.aim(this.plan());this.pile.spread(this.reach());this.batch=1;this.t0=performance.now();this.from=0}
    catch(e){this.lost(e)}},
  work(){const p=this.pile;if(!p||this.saving)return;try{if(p.behind()>1)return;const now=performance.now();
      // hand over about a twentieth of a second at a time, whatever that is on this machine. A slow one takes fewer looks at it, and never less than forty
      if(this.last&&p.at>3){const each=(now-this.last)/this.batch;this.batch=clamp(Math.round(50/each),1,8);if(p.at>7&&!this.cut){this.cut=true;const n=Math.round(this.wait??25e3)/((now-this.t0)/p.at);if(n<p.n){p.n=Math.max(40,Math.min(p.n,Math.round(n)));p.deal();p.wipe();this.t0=now}}}this.last=now;
      for(let i=0;i<this.batch&&p.one();i++);p.mark();const cv=App.gl.domElement;if(p.at%8<this.batch||p.at===p.n)p.bloom();p.show(null,cv.width,cv.height);this.say(p.at/p.n);if(p.at>=p.n)this.keep()}catch(e){this.lost(e)}},
  async keep(){const me=this.busy,p=this.pile;this.saving=true;this.cut=this.last=0;try{const c=await p.canvas(),b=await new Promise(r=>c.toBlob(r,'image/jpeg',.94));this.dims=[c.width,c.height];c.width=c.height=0;if(this.busy!==me)return;if(!b)throw Error('no picture came out');
      p.free();this.pile=null;this.busy=0;this.rich=false;App.trail.quality(App.gfx);const d=new Date(),n=v=>String(v).padStart(2,'0'),name=`pick-a-line-${d.getFullYear()}-${n(d.getMonth()+1)}-${n(d.getDate())}-${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}.jpg`;this.file=new File([b],name,{type:'image/jpeg'});this.url=URL.createObjectURL(b);$('snapimg').src=this.url;const s=$('snap').classList;s.remove('making');s.add('made');Sound.tap('ok');$('snapsave').focus({preventScroll:true})}
    catch(e){if(this.busy===me)this.lost(e)}finally{this.saving=false}},
  // it didn't fit, or the chip gave up on it. You're still where you were
  lost(e){console.error(e);this.cut=this.last=0;this.stop();this.stir();this.ui();App.toast('That one didn’t come out. Try it again.','hot',4)},
  say(k){$('snapbar').style.setProperty('--n',k.toFixed(3));$('snapsay').textContent=k?`Developing, ${Math.round(k*100)}%`:'Hold still'},
  /* An iPhone can't download to Photos. From the home screen a download link's worse than nothing: it opens the picture over the game with no way back. The share sheet has Save Image in it, so a phone gets that. It only opens straight from a tap, so the file's ready before the button shows up */
  async save(){const f=this.file;if(!f)return;if(Hands.touch&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')App.toast('Hold your finger on the picture to save it.','',6)}return}
    if(Hands.touch&&/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent)){App.toast('Hold your finger on the picture to save it.','',6);return}const a=el('a',{href:this.url,download:f.name});document.body.append(a);a.click();a.remove();App.toast('Saved with your downloads.','good',3)},

  /* ---------- buttons and fingers ---------- */
  ui(){const set=(id,v,t)=>{const e=$(id);e.value=v;e.style.setProperty('--v',(e.value-e.min)/(e.max-e.min)*100+'%');$(id+'o').textContent=t};set('snapmm',Math.log(this.mm),Math.round(this.mm)+' mm');set('snapblur',this.soft*100,this.soft<.03?'Off':Math.round(this.soft*100)+'%');set('snaptip',this.tip,this.tip?Math.abs(this.tip)+'° '+(this.tip>0?'left':'right'):'Level')},
  // a controller: right stick walks around it, triggers go in and out
  pad(x,y,k,dt){if(this.busy||this.url)return;if(x||y)this.turn(x*dt*1.9,y*dt*1.2);if(k)this.near(Math.exp(-k*dt*1.3))},
  wire(){const L=$('snapglass'),F=this.fingers=new Map();$('snapb').onclick=()=>this.open();$('snapback').onclick=()=>this.back();$('snapgo').onclick=()=>this.take();$('snapquit').onclick=$('snapmore').onclick=()=>this.back();$('snapsave').onclick=()=>this.save();
    for(const[id,f]of[['snapmm',v=>{this.mm=Math.exp(v)}],['snapblur',v=>{this.soft=v/100}],['snaptip',v=>{this.tip=Math.abs(v)<.6?0:Math.round(v)}]])$(id).oninput=e=>{f(+e.target.value);this.ui();this.stir()};
    const free=()=>!this.busy&&!this.url,mid=()=>{const a=[...F.values()];return[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2,Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])]};let two=null,moved=0;
    L.addEventListener('pointerdown',e=>{if(!free())return;try{L.setPointerCapture(e.pointerId)}catch{}F.set(e.pointerId,[e.clientX,e.clientY]);if(F.size===1)moved=0;two=F.size===2?mid():null});
    // one finger walks around it. Two slide the picture and pinch it closer. On a computer that's the right button, or Shift
    L.addEventListener('pointermove',e=>{const p=F.get(e.pointerId);if(!p||!free())return;const x=e.clientX-p[0],y=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.hypot(x,y);if(moved<5)return;const k=this.dist*24/(this.mm*innerHeight)*(App.cam.aspect<1?1.5:1);if(F.size===2){const m=mid();if(two){this.slide((m[0]-two[0])*k,(m[1]-two[1])*k);if(m[2]>9&&two[2]>9)this.near(two[2]/m[2])}two=m}else if(F.size===1){if(e.buttons===2||e.shiftKey)this.slide(x*k,y*k);else this.turn(x*.0055,y*.0045)}});
    for(const n of['pointerup','pointercancel','lostpointercapture'])L.addEventListener(n,e=>{const had=F.delete(e.pointerId);two=null;if(n==='pointerup'&&had&&!F.size&&moved<8&&free())this.focus(e.clientX,e.clientY)});
    L.addEventListener('wheel',e=>{e.preventDefault();if(free())this.near(Math.exp(clamp(e.deltaY,-120,120)*.0012))},{passive:false});L.addEventListener('contextmenu',e=>e.preventDefault());
    addEventListener('keydown',e=>{if(!this.on||!$('gfx').hidden||e.metaKey||e.ctrlKey||e.altKey)return;if(e.code==='Escape'){e.preventDefault();/* or the pause menu hears it too, and drives off */e.stopImmediatePropagation();if(!e.repeat)this.back();return}if(!free()||e.target.matches?.('input'))return;const d=this.dist*.03,K={ArrowLeft:()=>this.turn(-.05,0),ArrowRight:()=>this.turn(.05,0),ArrowUp:()=>this.turn(0,.04),ArrowDown:()=>this.turn(0,-.04),KeyA:()=>this.slide(d,0),KeyD:()=>this.slide(-d,0),KeyW:()=>this.slide(0,d),KeyS:()=>this.slide(0,-d),Equal:()=>this.near(.94),Minus:()=>this.near(1.06)}[e.code];if(K){e.preventDefault();K()}});
    // a phone that ran out drops everything. Let go of the picture and go back to the drive, which knows how to pick itself up
    $('view').addEventListener('webglcontextlost',()=>{if(this.on){this.pile=null;this.shut()}})}};
