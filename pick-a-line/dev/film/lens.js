/* The film camera. The game draws a frame the way it always does; this draws it several times with the lens, the shutter and the dots moved a little,
   and adds them up. That's where the focus, the blur on moving things and the clean edges come from. On top: shade in the corners, light you can see in the air,
   glow around bright things, and a color grade. Too slow for a phone, which is why the opening is a film and not a scene. */
"use strict";
const Lens={W:1920,H:804,N:4,on:false,small:.75};
{
const L=Lens,quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(fragmentShader,uniforms,o={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,depthTest:false,depthWrite:false,fog:false,toneMapped:false,...o});
const rt=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)),{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});
const U=v=>({value:v});
L.setup=(W,H)=>{L.W=W;L.H=H;const gl=App.gl;gl.setPixelRatio(1);gl.setSize(W,H,false);
  const w=L.w=Math.round(W*L.small),h_=L.h=Math.round(H*L.small);L.pic=rt(w,h_,{depthBuffer:true,depthTexture:new T.DepthTexture(w,h_,T.UnsignedIntType)});L.pic.texture.colorSpace=T.SRGBColorSpace;L.pic.isXRRenderTarget=true;
  L.sum=rt(W,H,{type:T.FloatType});L.fogs=rt(W/3,H/3,{type:T.FloatType});L.b=[2,4,8,16,32,64].map(k=>[rt(W/k,H/k),rt(W/k,H/k)]);L.rays=[rt(W/4,H/4),rt(W/4,H/4)];
  const air=U(AIR);
  // one look through the lens: spread it by how far out of focus it is and how far it moved, darken the nooks, add it to the pile
  L.add=mat(`varying vec2 u;uniform vec2 px;uniform sampler2D c,d;uniform mat4 inv,was,wasRig,rigIn;uniform vec3 box,boxAt;uniform vec4 lens;uniform vec4 spin;uniform float ao,gain,per;uniform vec3 eyeAt;uniform vec2 tx;
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}float h(vec2 p){return float(pcg(floatBitsToUint(p.x)+pcg(floatBitsToUint(p.y))))/4294967295.;}
float eye(float z){return lens.x*lens.y/(lens.y-z*(lens.y-lens.x));}
float coc(float z){return lens.w*abs(1./z-1./lens.z);}
vec3 W(vec2 q){vec4 g=inv*vec4(vec3(q,texture2D(d,q).r)*2.-1.,1.);return g.xyz/g.w;}
vec3 up(vec3 c){c=pow(max(c,0.),vec3(2.2));return c/(1.045-min(c,vec3(1.)));}
void main(){float zb=texture2D(d,u).r,z=eye(zb);vec4 w=inv*vec4(vec3(u,zb)*2.-1.,1.);w/=w.w;vec4 r=rigIn*w;bool mine=all(lessThan(abs(r.xyz-boxAt),box));vec4 q=(mine?wasRig:was)*w;vec2 v=(u-(q.xy/q.w*.5+.5));v=clamp(v,vec2(-.05),vec2(.05));
float R=coc(z)*.52,a0=6.2832*h(gl_FragCoord.xy+spin.xy*91.);float amt=max(R,length(v/px));vec3 s=up(texture2D(c,u).rgb);float n=1.;
if(amt>.7)for(int i=0;i<6;i++){float f=(float(i)+.5)/6.,a=a0+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*sqrt(f)*R*px+v*(fract(f+spin.z+h(gl_FragCoord.yx+float(i)))-.5);vec2 t=u+o;float zt=eye(texture2D(d,t).r);
 // something sharp in front doesn't smear over what's behind it
 float k=zt>=z-.02*z?1.:clamp(coc(zt)*.52/max(R,.7)+(length(v/px)>1.?.6:0.),0.,1.);s+=up(texture2D(c,t).rgb)*k;n+=k;}
s/=n;
if(ao>0.&&z<70.){vec2 sn=(floor(u*tx)+.5)/tx,e1=vec2(1./tx.x,0.),e2=vec2(0.,1./tx.y);vec3 P=W(sn),pa=W(sn+e1)-P,pb=P-W(sn-e1),pc=W(sn+e2)-P,pd=P-W(sn-e2),N=normalize(cross(dot(pa,pa)<dot(pb,pb)?pa:pb,dot(pc,pc)<dot(pd,pd)?pc:pd));if(dot(N,eyeAt-P)<0.)N=-N;float o=0.,rad=clamp(.5/z*per,3.,80.);for(int i=0;i<5;i++){float a=a0+float(i)*1.2566+spin.w,f=(float(i)+h(gl_FragCoord.xy*1.7+spin.xy))/5.;vec2 t=u+vec2(cos(a),sin(a))*rad*(.12+.88*f)*px;vec3 e=W((floor(t*tx)+.5)/tx)-P;float l=length(e)+1e-4;o+=max(0.,dot(e/l,N)-.14)*smoothstep(1.3,.1,l);}
 s*=1.-ao*clamp(o*.36,0.,.75)*smoothstep(70.,20.,z);}
gl_FragColor=vec4(s*gain,1.);}`,{c:U(L.pic.texture),d:U(L.pic.depthTexture),px:U(new T.Vector2(1/W,1/H)),inv:U(new T.Matrix4()),was:U(new T.Matrix4()),wasRig:U(new T.Matrix4()),rigIn:U(new T.Matrix4()),box:U(new T.Vector3()),boxAt:U(new T.Vector3()),lens:U(new T.Vector4()),spin:U(new T.Vector4()),ao:U(.8),gain:U(1),per:U(1000),tx:U(new T.Vector2(w,h_)),off:U(new T.Vector2()),eyeAt:U(new T.Vector3())},{vertexShader:'uniform vec2 off;varying vec2 u;void main(){u=uv+off;gl_Position=vec4(position.xy,0.,1.);}',blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,transparent:true});
  // light in the air: walk out from the lens and ask the sun's shadow at every step whether it can see you
  L.air=mat(`varying vec2 u;uniform sampler2D d;uniform highp sampler2DShadow sun;uniform mat4 inv,sunM;uniform vec3 eye;uniform vec4 spin;uniform vec4 lamp[4];uniform vec4 beam[4];uniform vec3 lampC;uniform float far,dens,low,shaft,t;uniform vec4 air[31];
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}float h(vec2 p){return float(pcg(floatBitsToUint(p.x)+pcg(floatBitsToUint(p.y))))/4294967295.;}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mix(mix(h(i.xy+i.z*17.),h(i.xy+vec2(1,0)+i.z*17.),f.x),mix(h(i.xy+vec2(0,1)+i.z*17.),h(i.xy+1.+i.z*17.),f.x),f.y),b=mix(mix(h(i.xy+i.z*17.+17.),h(i.xy+vec2(1,0)+i.z*17.+17.),f.x),mix(h(i.xy+vec2(0,1)+i.z*17.+17.),h(i.xy+1.+i.z*17.+17.),f.x),f.y);return mix(a,b,f.z);}
void main(){vec4 w=inv*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);vec3 v=w.xyz/w.w-eye;float l=length(v);v/=l;l=min(l,far);float a=0.;vec3 b=vec3(0.);float j=h(gl_FragCoord.xy+spin.xy*77.);const int M=14;for(int i=0;i<M;i++){float s=(float(i)+j)/float(M);s=s*s*l;float ds=2.*sqrt(s/l)*l/float(M);vec3 p=eye+v*s;float k=dens*exp(-max(0.,p.y-low)*.16)*(.35+1.3*n3(p*.42+vec3(t*.35,0.,t*.22)));
if(shaft>0.){vec4 q=sunM*vec4(p,1.);q.xyz/=q.w;vec2 e=abs(q.xy-.5);float o=(max(e.x,e.y)<.49)?texture(sun,q.xyz+vec3(0.,0.,-.0006)):.75;a+=o*k*ds;}
for(int m=0;m<4;m++){if(lamp[m].w<=0.)continue;vec3 e=p-lamp[m].xyz;float r=length(e);float c=dot(e/r,beam[m].xyz);b+=lampC*lamp[m].w*k*ds*smoothstep(beam[m].w,1.,c)*smoothstep(beam[m].w,1.,c)/(1.+r*r*.05);}}
float g=max(dot(v,air[0].xyz),0.);float ph=.25+1.9*pow(g,6.)+.6*g*g;gl_FragColor=vec4(b,a*ph*shaft);}`,{d:U(L.pic.depthTexture),sun:U(SHADE.depth),inv:U(new T.Matrix4()),sunM:U(new T.Matrix4()),eye:U(new T.Vector3()),spin:U(new T.Vector4()),lamp:U([0,1,2,3].map(()=>new T.Vector4())),beam:U([0,1,2,3].map(()=>new T.Vector4())),lampC:U(new T.Vector3(1,.86,.62)),far:U(60),dens:U(.02),low:U(0),shaft:U(0),t:U(0),air},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true,glslVersion:null});
  // light in the air is made from a handful of steps, each a little off, so on its own it's speckled. This smooths it, without smearing it across the edge of anything
  L.soft=mat(`varying vec2 u;uniform sampler2D c,d;uniform vec2 px;void main(){float z=log(1.000001-texture2D(d,u).r);vec4 s=vec4(0.);float n=0.;for(int i=-4;i<=4;i++){vec2 t=u+px*float(i);float w=exp(-float(i*i)*.11)*smoothstep(.5,.1,abs(log(1.000001-texture2D(d,t).r)-z));s+=texture2D(c,t)*w;n+=w;}gl_FragColor=s/n;}`,{c:U(null),d:U(L.pic.depthTexture),px:U(new T.Vector2())});L.fog2=rt(L.fogs.width,L.fogs.height,{type:T.FloatType});
  L.down=mat(`varying vec2 u;uniform sampler2D c;uniform vec2 px;uniform float first,k;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;s+=texture2D(c,u+o*px).rgb;}s*=.25*k;if(first>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(first*.6,first*1.8,l);s=min(s,vec3(14.));}gl_FragColor=vec4(s,1.);}`,{c:U(null),px:U(new T.Vector2()),first:U(0),k:U(1)});
  L.blur=mat(`varying vec2 u;uniform sampler2D c;uniform vec2 px;void main(){vec3 s=texture2D(c,u).rgb*.2270270;s+=(texture2D(c,u+px*1.3846)+texture2D(c,u-px*1.3846)).rgb*.3162162;s+=(texture2D(c,u+px*3.2308)+texture2D(c,u-px*3.2308)).rgb*.0702703;gl_FragColor=vec4(s,1.);}`,{c:U(null),px:U(new T.Vector2())});
  L.lift=mat(`varying vec2 u;uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=vec4(texture2D(a,u).rgb+texture2D(b,u).rgb*k,1.);}`,{a:U(null),b:U(null),k:U(1)});
  L.mask=mat(`varying vec2 u;uniform sampler2D c,d;uniform vec3 sun;uniform float asp;void main(){float z=texture2D(d,u).r;vec3 s=min(texture2D(c,u).rgb,vec3(6.));float r=length((u-sun.xy)*vec2(asp,1.));gl_FragColor=vec4(s*step(.9999,z)*smoothstep(.75,.0,r),1.);}`,{c:U(null),d:U(L.pic.depthTexture),sun:U(new T.Vector3()),asp:U(W/H)});
  // light spilling past an edge, toward the sun. Two passes: one with long even steps, then one that fills in between them, so there's nothing random in it to leave speckle on a dark hull
  L.ray=mat('varying vec2 u;uniform sampler2D c;uniform vec3 sun;uniform float len;void main(){vec2 v=(sun.xy-u)*len/22.,p=u;vec3 s=vec3(0.);float w=1.,n=0.;for(int i=0;i<22;i++){s+=texture2D(c,p).rgb*w;n+=w;w*=.965;p+=v;}gl_FragColor=vec4(s/n,1.);}',{c:U(null),sun:U(new T.Vector3()),len:U(.9)});
  // the lab: glow, air, exposure, color, edges, grain
  L.last=mat(`varying vec2 u;uniform sampler2D c,g,f,y;uniform vec3 airC,low,high,mul;uniform vec4 g0;uniform float n,bloom,ray,expo,con,sat,vig,grain,seed,fade,halo,asp,warm;uniform vec3 fadeC;uniform vec2 px;uniform float crisp;
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}float h(vec2 p){return float(pcg(floatBitsToUint(p.x)+pcg(floatBitsToUint(p.y))))/4294967295.;}
void main(){vec2 q=u-.5;vec3 s;float ca=.0011*dot(q,q)*4.;s.r=texture2D(c,u+q*ca).r;s.g=texture2D(c,u).g;s.b=texture2D(c,u-q*ca).b;{vec2 o=px*1.1;vec3 m=(texture2D(c,u+vec2(o.x,0.))+texture2D(c,u-vec2(o.x,0.))+texture2D(c,u+vec2(0.,o.y))+texture2D(c,u-vec2(0.,o.y))).rgb*.25;s=max(s+(s-m)*crisp,s*.5);}s/=n;vec4 a=texture2D(f,u)/n;
s=s*exp(-a.a*.10)+airC*a.a+a.rgb;vec3 b=texture2D(g,u).rgb;s+=b*bloom;s+=b*vec3(1.,.32,.10)*halo;s+=texture2D(y,u).rgb*ray;s*=mul*exp2(expo);
s*=1.-vig*smoothstep(.18,1.15,length(q*vec2(min(asp,2.4)/2.0,1.)*1.28));
s=1.045*s/(1.+s);s=pow(max(s,0.),vec3(1./2.2));float l=dot(s,vec3(.3,.59,.11));
s=mix(s,s*s*(3.-2.*s),con);s=mix(vec3(dot(s,vec3(.3,.59,.11))),s,sat);l=dot(s,vec3(.3,.59,.11));s+=low*(1.-smoothstep(0.,.55,l))+high*smoothstep(.35,1.,l);
float gr=h(gl_FragCoord.xy+seed*vec2(17.3,31.7))+h(gl_FragCoord.yx*1.13+seed*vec2(11.1,5.3))-1.;s+=gr*grain*(.35+.65*(1.-abs(2.*l-1.)));s=mix(s,fadeC,fade);s+=(h(gl_FragCoord.xy*1.7+seed)-.5)/255.;gl_FragColor=vec4(s,1.);}`,
    {c:U(L.sum.texture),g:U(null),f:U(L.fogs.texture),y:U(null),airC:U(new T.Vector3()),low:U(new T.Vector3()),high:U(new T.Vector3()),mul:U(new T.Vector3(1,1,1)),g0:U(new T.Vector4()),n:U(1),bloom:U(.1),ray:U(0),expo:U(0),con:U(.2),sat:U(1.05),vig:U(.3),grain:U(.03),seed:U(0),fade:U(0),halo:U(.02),asp:U(W/H),warm:U(0),fadeC:U(new T.Vector3()),px:U(new T.Vector2(1/W,1/H)),crisp:U(.55)});
  const c=gl.autoClear;L.pass=(m,to,clear=true)=>{quad.material=m;gl.setRenderTarget(to);gl.autoClear=clear;gl.render(qs,qc);gl.autoClear=c};L.clear=t=>{gl.setRenderTarget(t);const k=gl.getClearAlpha();gl.setClearColor(0,0);gl.clear();gl.setClearColor(0,k)};L.on=true};

const halton=(i,b)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r};
const vp=new T.Matrix4(),old=new T.Matrix4(),oldRig=new T.Matrix4(),rigM=new T.Matrix4(),inv=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3();
/* look: what the camera's set to. aperture in metres, focus in metres. o.rig: a matrix and box for the thing that moves by itself */
L.begin=()=>{L.clear(L.sum);L.clear(L.fogs);L.k=0;L.hist=null;L.frame=(L.frame||0)+1};
L.shoot=(scene,cam,k={})=>{const gl=App.gl,i=L.k++,N=k.n||L.N,pm=cam.projectionMatrix,e=pm.elements,save=[...e],pos=cam.position.clone(),q=L.frame*N+i;cam.updateMatrixWorld();
  // where everything was a moment ago, before the lens moves
  vp.multiplyMatrices(pm,cam.matrixWorldInverse);const now=vp.clone(),rig=k.rig?rigM.fromArray(k.rig.m).clone():null;
  const a=6.28318*(i/N+halton(L.frame%64+1,3)),r=Math.sqrt((((i*3)%N)+.5)/N)*(k.ap||0),dx=Math.cos(a)*r,dy=Math.sin(a)*r,zf=k.focus||10;X.setFromMatrixColumn(cam.matrixWorld,0);Y.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(X,dx).addScaledVector(Y,dy);e[8]-=e[0]*dx/zf;e[9]-=e[5]*dy/zf;
  const jx=(halton(i+1,2)-.5),jy=(halton(i+1,3)-.5);e[8]+=2*jx/L.w;e[9]+=2*jy/L.h;cam.projectionMatrixInverse.copy(pm).invert();cam.updateMatrixWorld();
  gl.setRenderTarget(L.pic);gl.render(scene,cam);vp.multiplyMatrices(pm,cam.matrixWorldInverse);inv.copy(vp).invert();
  const u=L.add.uniforms;u.off.value.set(-jx/L.w,-jy/L.h);u.inv.value.copy(inv);if(L.hist){// carry this moment's lens over to the last one, so only real movement counts
    const f=vp.clone().multiply(now.clone().invert());u.was.value.multiplyMatrices(f,L.hist.vp);if(rig){u.rigIn.value.copy(rig).invert();u.wasRig.value.multiplyMatrices(u.was.value,L.hist.rig).multiply(u.rigIn.value);u.box.value.set(...k.rig.box);u.boxAt.value.set(...k.rig.at)}else u.box.value.set(-1,-1,-1)}else{u.was.value.copy(vp);u.box.value.set(-1,-1,-1)}
  L.hist={vp:now,rig};u.lens.value.set(cam.near,cam.far,zf,(k.ap||0)*save[0]*L.W/2/Math.sqrt(N)*1.25);u.spin.value.set(halton(q+1,2),halton(q+1,3),halton(q+1,5),6.28*halton(q+1,7));u.ao.value=k.ao??.8;u.per.value=save[5]*L.H/2;u.eyeAt.value.copy(cam.position);L.pass(L.add,L.sum,false);
  if(k.air){const v=L.air.uniforms,A=k.air;v.inv.value.copy(inv);v.eye.value.copy(cam.position);v.spin.value.copy(u.spin.value);v.far.value=A.far||60;v.dens.value=A.dens||.02;v.low.value=A.low||0;v.shaft.value=A.shaft||0;v.t.value=A.t||0;if(k.sun){v.sunM.value.copy(k.sun.shadow.matrix)}for(let m=0;m<4;m++){const l=A.lamps?.[m];if(l){v.lamp.value[m].set(...l.at,l.k);v.beam.value[m].set(...l.dir,l.cos??.93)}else v.lamp.value[m].w=0}if(A.lampC)v.lampC.value.set(...A.lampC);L.pass(L.air,L.fogs,false)}
  for(let j=0;j<16;j++)e[j]=save[j];cam.projectionMatrixInverse.copy(pm).invert();cam.position.copy(pos);cam.updateMatrixWorld()};
/* develop it. g: the grade */
L.print=(cam,g={})=>{const gl=App.gl,n=L.k,b=L.b,d=L.down.uniforms,l=L.blur.uniforms,f=L.lift.uniforms;
  {const u=L.soft.uniforms;for(const[a,z,x,y]of[[L.fogs,L.fog2,1,0],[L.fog2,L.fogs,0,1]]){u.c.value=a.texture;u.px.value.set(x/a.width,y/a.height);L.pass(L.soft,z)}}
  d.c.value=L.sum.texture;d.px.value.set(.5/L.W,.5/L.H);d.first.value=g.from??1.4;d.k.value=1/n;L.pass(L.down,b[0][0]);d.first.value=0;d.k.value=1;for(let i=1;i<b.length;i++){d.c.value=b[i-1][0].texture;d.px.value.set(.5/b[i-1][0].width,.5/b[i-1][0].height);L.pass(L.down,b[i][0])}
  for(let i=1;i<b.length;i++){l.c.value=b[i][0].texture;l.px.value.set((g.wide||1)/b[i][0].width,0);L.pass(L.blur,b[i][1]);l.c.value=b[i][1].texture;l.px.value.set(0,1/b[i][0].height);L.pass(L.blur,b[i][0])}
  for(let i=b.length-2;i>=0;i--){f.a.value=b[i][0].texture;f.b.value=b[i+1][0].texture;f.k.value=.9;L.pass(L.lift,b[i][1]);[b[i][0],b[i][1]]=[b[i][1],b[i][0]]}
  let ray=0;if(g.ray){const s=new T.Vector3(SUN.x,SUN.y,SUN.z).multiplyScalar(1e4).add(cam.position).project(cam),front=cam.getWorldDirection(new T.Vector3()).dot(SUN);if(front>.05){const S=[s.x*.5+.5,s.y*.5+.5,0];L.mask.uniforms.c.value=b[0][0].texture;L.mask.uniforms.sun.value.set(...S);L.pass(L.mask,L.rays[0]);L.ray.uniforms.c.value=L.rays[0].texture;L.ray.uniforms.sun.value.set(...S);const len=g.rayLen||.8;L.ray.uniforms.len.value=len;L.pass(L.ray,L.rays[1]);L.ray.uniforms.c.value=L.rays[1].texture;L.ray.uniforms.len.value=len/22;L.pass(L.ray,L.rays[0]);ray=g.ray*smooth(.05,.4,front)}}
  const u=L.last.uniforms;u.g.value=b[0][0].texture;u.y.value=L.rays[0].texture;u.ray.value=ray;u.n.value=n;for(const[k,v]of Object.entries({bloom:.05,expo:0,con:.22,sat:1.06,vig:.34,grain:.028,fade:0,halo:.012}))u[k].value=g[k]??v;const V=(k,v)=>u[k].value.set(...(g[k]||v));V('airC',[.9,.8,.62]);V('low',[-.006,.002,.014]);V('high',[.018,.006,-.012]);V('mul',[1,1,1]);V('fadeC',[.012,.014,.016]);u.seed.value=(L.frame*.6180339)%1*97;L.pass(L.last,null);gl.setRenderTarget(null)};
}
