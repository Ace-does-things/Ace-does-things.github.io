/* What's going on out there besides you: a real night sky, cloud shadows crossing the valleys, gusts of wind with leaves in them, fireflies, birds and elk, and peaks that go pink.
   Same rule as sunup.js. All of it's faked, each one's a single draw, the graphics chip does the moving, and none of it's there when there's nothing to see.
     the shadows of clouds  are worked out right where the sun's light is, in art.js (cloudy), from the numbers in AIR 31 and 32
     the gust               is one number, AIR 32.y. Trees, grass, dust and smoke all lean on the same one
     pink peaks             are the painted mountains taking on color from the top down, also in art.js, AIR 32.z */

// one where it's rained and quit: everything's dark and shiny, puddles have the sky in them, and mist comes up off the low ground
SKIES.after={name:'After rain',t:.22,sun:'#ffe9c8',key:.92,over:'#a3b8c6',under:'#80776a',fill:1.04,top:'#4f7fa8',mid:'#9db7c4',haze:'#c2ccce',glow:'#f0dcb4',dens:4.2,fall:3,cover:.44,cl:'#f1e6d4',cd:'#7f8f9e',ev:1.1,wet:.95,low:1};

const Wild=(()=>{
const RAD=PI/180,v3=(...a)=>({value:new T.Vector3(...a)}),num=v=>({value:v});
const glowing=(vs,fs,u,order,o={})=>new T.ShaderMaterial({name:'wild',transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{air:{value:AIR},...u},vertexShader:vs,fragmentShader:fs,...o});
const show=(o,order)=>{o.frustumCulled=false;o.renderOrder=order;o.visible=false;return o},buf=(g,k,a,n)=>g.setAttribute(k,new T.Float32BufferAttribute(a,n));
/* ---------- the night ----------
   far: put something in a direction, behind everything else there is. clear: is there a cloud in front of it? That's the same sum the sky does for its clouds (makeSky), done once a star */
const FAR=`uniform vec4 air[33];uniform vec2 deck;uniform float k;
vec4 far(vec3 d){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);p.z=p.w*.999999;return p;}
float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float clear(vec3 r){if(r.y<.02)return 0.;vec2 p=r.xz/(r.y+.11)*vec2(.62,1.25)+vec2(air[7].x*.0035,3.);float a=.5*n(p)+.27*n(p*2.1+7.)+.15*n(p*4.3+3.)+.04;return smoothstep(.02,.24,r.y)*(1.-smoothstep(deck.x-.03,deck.x+.11,a));}
`,GRAIN='float grain(){return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}\n';
// the Milky Way stands up out of the southwest and goes over a bit off to one side
const POLE=V3(.80,.42,.43).normalize(),AX=V3(0,1,0).cross(POLE).normalize(),AY=POLE.clone().cross(AX),onBand=(a,off,v=V3())=>v.set(0,0,0).addScaledVector(AX,Math.cos(a)*Math.cos(off)).addScaledVector(AY,Math.sin(a)*Math.cos(off)).addScaledVector(POLE,Math.sin(off));
const makeStars=()=>{const N=1900,p=[],c=[],v=V3();for(let i=0;i<N;i++){if(i<1050){const y=h2(i,1,31),a=h2(i,2,31)*TAU,r=Math.sqrt(1-y*y);v.set(Math.cos(a)*r,y,Math.sin(a)*r)}else{/* most of the faint ones are in the band */const g=(h2(i,3,31)+h2(i,4,31)+h2(i,5,31)-1.5)*.42;onBand(h2(i,6,31)*TAU,g,v);if(v.y<0)v.multiplyScalar(-1)}
    const m=Math.pow(h2(i,7,31),i<1050?9:22),t=h2(i,8,31),q=t<.22?[1,.80,.60]:t<.5?[1,.96,.88]:[.78,.88,1];p.push(v.x,v.y,v.z);c.push(...q.map(x=>x*(.16+1.5*m)),1+2.3*m+.5*h2(i,9,31))}
  const g=new T.BufferGeometry();buf(g,'position',p,3);buf(g,'c',c,4);
  return show(new T.Points(g,glowing(FAR+`uniform float px;attribute vec4 c;varying vec3 v;void main(){float t=air[7].x,q=clear(position)*k;v=c.rgb*q*(1.-.35*(1.-position.y)*(.5+.5*sin(t*(1.6+c.a)+position.x*900.)));gl_Position=q<.01?vec4(2.,2.,2.,1.):far(position);gl_PointSize=c.a*px;}`,`precision highp float;varying vec3 v;void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(v*max(0.,1.-dot(q,q)),0.);}`,{deck:{value:new T.Vector2(.5)},k:num(0),px:num(1)})),-6)};
const makeBand=()=>{const A=150,B=14,p=[],c=[],ix=[],v=V3();for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const a=i/A*TAU,o=(j/B-.5)*.86,w=vn(a*3.1+5,o*6,61),w2=vn(a*9+2,o*17,62),core=.55+.45*Math.cos(a-1.05),b=Math.exp(-Math.pow(o/(.13+.05*core),2)),rift=Math.exp(-Math.pow((o-.03-.09*(vn(a*2.3,4,63)-.5))/.045,2))*smooth(.25,.7,vn(a*3.7+3,7,64)),k=b*(.45+.9*w*w2+.35*w)*(1-.72*rift)*(.4+.9*core);onBand(a,o,v);p.push(v.x,v.y,v.z);const e=j===0||j===B?0:k;c.push(e*lerp(.60,1,core*b),e*lerp(.72,.88,core*b),e*lerp(1.05,.86,core*b));if(i<A&&j<B){const q=i*(B+1)+j;ix.push(q,q+B+1,q+1,q+1,q+B+1,q+B+2)}}
  const g=new T.BufferGeometry();buf(g,'position',p,3);buf(g,'c',c,3);g.setIndex(ix);return show(new T.Mesh(g,glowing(FAR+'attribute vec3 c;varying vec3 v;void main(){v=c*clear(position)*k*.085;gl_Position=far(position);}',`precision highp float;varying vec3 v;${GRAIN}void main(){gl_FragColor=vec4(v+grain(),0.);}`,{deck:{value:new T.Vector2(.5)},k:num(0)})),-7)};
/* the moon, with a face. A bit bigger than it ought to be, the way it looks when you're out in it */
const makeMoon=()=>show(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({name:'moon',transparent:true,depthWrite:false,fog:false,toneMapped:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{air:{value:AIR},deck:{value:new T.Vector2(.5)},k:num(0)},vertexShader:FAR+`varying vec2 q;varying float a;void main(){vec3 z=air[0].xyz,x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);q=position.xy*3.;a=k*mix(.25,1.,clear(z));gl_Position=far(normalize(z+(x*position.x+y*position.y)*.066));}`,
  fragmentShader:`precision highp float;varying vec2 q;varying float a;${GRAIN}float s(vec2 c,float r){return 1.-smoothstep(r*.55,r,length(q-c));}
void main(){float r=length(q),disc=1.-smoothstep(.955,1.,r),m=.30*s(vec2(-.32,.34),.44)+.26*s(vec2(.18,.42),.34)+.24*s(vec2(.44,.14),.32)+.22*s(vec2(-.52,-.08),.42)+.16*s(vec2(-.12,-.40),.30)+.12*s(vec2(.62,.40),.18);
vec3 c=vec3(.93,.94,.90)*(1.-min(.42,m))*(1.-.16*r*r*r);c+=.10*s(vec2(.08,-.66),.13);float g=.20*exp(-(r-1.)*2.6)*smoothstep(3.,1.6,r)*(1.-disc);gl_FragColor=vec4((c*disc+vec3(.60,.72,.92)*g)*a+grain(),disc*a);}`})),-5);
// a shooting star. from: where it starts. to: where it's headed. u: how far along it is
const makeStreak=()=>{const g=new T.BufferGeometry();buf(g,'position',[0,-1,0, 0,1,0, 1,-1,0, 1,1,0],3);g.setIndex([0,1,2,2,1,3]);return show(new T.Mesh(g,glowing(FAR+`uniform vec3 from,to;uniform float u;varying vec2 q;void main(){q=vec2(position.x,position.y);float e=u-position.x*.42;vec3 d=normalize(mix(from,to,clamp(e,0.,1.))),s=normalize(cross(to-from,d));gl_Position=far(normalize(d+s*position.y*.0022*(1.-position.x*.8)));}`,`precision highp float;varying vec2 q;uniform float k,u;void main(){float a=(1.-q.x);gl_FragColor=vec4(vec3(1.,.97,.9)*a*a*(1.-q.y*q.y)*k*sin(3.1416*clamp(u,0.,1.))*1.3,0.);}`,{deck:{value:new T.Vector2(.5)},k:num(0),u:num(0),from:v3(0,1,0),to:v3(1,1,0)})),-4)};
/* Northern lights: two curtains hanging in the north, folded over themselves. Green along the bottom edge, going to violet where it's thin */
const makeLights=()=>{const N=150,p=[],ix=[];for(let c=0;c<2;c++)for(let i=0;i<=N;i++)for(let j=0;j<=5;j++){p.push(i/N,j/5,c);if(i<N&&j<5){const q=c*(N+1)*6+i*6+j;ix.push(q,q+6,q+1,q+1,q+6,q+7)}}const g=new T.BufferGeometry();buf(g,'position',p,3);g.setIndex(ix);
  return show(new T.Mesh(g,glowing(FAR+`varying vec3 q;varying float e;void main(){float t=air[7].x*.05,u=position.x,c=position.z,w=u*9.+c*2.7;
float az=(u-.5)*(2.3-.5*c)+.34*sin(w+t*1.3)*.5+.10*sin(w*2.7-t*2.1)+c*.35,lo=(8.+7.*c+5.*sin(u*5.+t+c*2.)+2.2*sin(u*13.-t*1.7))*.01745,tall=(15.+7.*sin(u*7.3+t*.9+c))*.01745;
float el=max(.02,lo+position.y*position.y*tall);vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));q=vec3(w,position.y,c);
e=smoothstep(0.,.14,u)*smoothstep(1.,.82,u)*(.35+.65*smoothstep(-.3,.8,sin(u*6.1-t*2.3+c*1.9)))*mix(.4,1.,clear(normalize(d+vec3(0.,.02,0.))))*k*(1.-.45*c);gl_Position=far(d);}`,
`precision highp float;uniform vec4 air[33];varying vec3 q;varying float e;${GRAIN}void main(){float t=air[7].x,r=.62+.22*sin(q.x*17.+t*.8)+.16*sin(q.x*41.-t*1.3),y=q.y,a=smoothstep(0.,.10,y)*pow(1.-y,1.6)*(1.+1.2*exp(-y*9.))*mix(1.,r,.35+.65*y);
gl_FragColor=vec4(mix(vec3(.10,.72,.36),vec3(.34,.16,.62),smoothstep(.12,.8,y))*a*e*.62+grain(),0.);}`,{deck:{value:new T.Vector2(.5)},k:num(0)})),-6.5)};

/* ---------- on the wind ---------- leaves and needles, in a box that goes around with you the way the rain does. off: how far the wind's carried them */
const LEAF={red:['#a88a5c','#8f7a50'],burn:['#3b3531','#6d5a48'],yard:['#a88a5c','#8f7a50']},makeLeaves=kind=>{const n=90,s=[],k=[],c=[],ix=[],C=(LEAF[kind]||['#c9973f','#b7702f','#8d7a45','#6d7c49','#d3b061']).map(lin);for(let i=0;i<n;i++){const a=[h2(i,1,71),h2(i,2,71),h2(i,3,71)],q=C[i%C.length],l=i%3?1:.35;for(let v=0;v<4;v++){s.push(...a);k.push(v&1?1:-1,v&2?1:-1,l);c.push(...q)}ix.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3)}
  const g=new T.BufferGeometry();buf(g,'position',new Array(n*12).fill(0),3);buf(g,'seed',s,3);buf(g,'k',k,3);buf(g,'c',c,3);g.setIndex(ix);
  return show(new T.Mesh(g,new T.ShaderMaterial({name:'leaves',depthWrite:true,fog:false,side:T.DoubleSide,uniforms:{air:{value:AIR},off:v3(),go:num(0),sun:v3(),sky:v3()},vertexShader:`attribute vec3 seed,k,c;uniform vec4 air[33];uniform vec3 off,sun,sky;uniform float go;varying vec3 v;void main(){vec3 box=vec3(30.,8.,30.);float t=air[7].x*(2.+3.*seed.z)+seed.x*50.;
vec3 p=mod(seed*box+off*(.7+.6*seed.y)+vec3(.5*sin(t*.31),.35*sin(t*.43+seed.z*9.),.5*cos(t*.27))-cameraPosition+box*.5,box)-box*.5;
float s=step(seed.z*.96+.02,go)*smoothstep(15.,10.,length(p.xz))*smoothstep(4.,3.,abs(p.y))*smoothstep(1.2,2.6,length(p));vec3 x=vec3(cos(t),sin(t*.7),sin(t)),y=normalize(cross(x,vec3(sin(t*.53),.4,cos(t*.61))));
x=normalize(x);vec3 n=cross(x,y);v=c*(sky+sun*(.25+.75*abs(dot(n,air[0].xyz))));gl_Position=s<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p+cameraPosition+(x*k.x*.036*k.z+y*k.y*.052)*s,1.);}`,
  fragmentShader:'varying vec3 v;void main(){gl_FragColor=vec4(v,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})),0)};
/* ---------- fireflies ---------- each one lights up, drifts while it's lit, and goes dark somewhere else */
const makeFlies=()=>{const n=60,p=[];for(let i=0;i<n;i++)p.push(h2(i,1,81),h2(i,2,81),h2(i,3,81));const g=new T.BufferGeometry();buf(g,'position',p,3);
  return show(new T.Points(g,glowing(`uniform vec4 air[33];uniform float k,px,low;varying float a;void main(){vec3 s=position;float t=air[7].x*(.16+.10*s.y)+s.z*7.,i=floor(t),u=t-i;vec2 j=fract(sin(vec2(i*1.7+s.x*91.,i*2.3+s.z*57.))*vec2(4358.5,2734.7)),b=vec2(44.);
vec2 q=mod((s.xz+j)*b-cameraPosition.xz+b*.5,b)-b*.5;vec3 w=vec3(q.x+cameraPosition.x+1.4*u,low+.4+2.1*s.y+.5*sin(u*3.),q.y+cameraPosition.z+sin(u*4.+s.x*6.));a=k*smoothstep(.1,.22,u)*smoothstep(.62,.34,u)*smoothstep(22.,14.,length(q))*smoothstep(1.5,3.,length(q));
vec4 m=viewMatrix*vec4(w,1.);gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*m;gl_PointSize=clamp(px*150./-m.z,3.,60.);}`,`precision highp float;varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),g=max(0.,1.-r);gl_FragColor=vec4((vec3(.62,.80,.16)*g*g*.55+vec3(1.,1.,.55)*smoothstep(.22,.08,r))*a,0.);}`,{k:num(0),px:num(1),low:num(0)})),44)};
/* ---------- birds ---------- up out of the trees in front of you, all at once, then strung out and gone. at: the treetop. go: which way. u: seconds since */
const BIRDS=13,GONE=11,makeBirds=()=>{const p=[],k=[];for(let i=0;i<BIRDS;i++)for(const d of[1,-1])for(const q of[[0,.0,.16],[0,0,-.13],[d*.20,.02,.0],[d*.20,.02,.03],[0,0,-.13],[d*.46,0,-.10],[0,.0,.05],[0,0,-.12],[d*.05,0,-.27]]){p.push(...q);k.push(i,h2(i,1,91),h2(i,2,91))}const g=new T.BufferGeometry();buf(g,'position',p,3);buf(g,'k',k,3);
  return show(new T.Mesh(g,new T.ShaderMaterial({name:'birds',fog:false,side:T.DoubleSide,uniforms:{air:{value:AIR},at:v3(),go:v3(),u:num(0),col:v3()},vertexShader:`attribute vec3 k;uniform vec4 air[33];uniform vec3 at,go;uniform float u;varying vec3 vR;void main(){float t=max(0.,u-k.y*1.1),f=sin(t*(17.-4.*smoothstep(2.,5.,t))+k.z*6.3),a=(k.y-.5)*1.7*exp(-t*.25);vec3 g=normalize(vec3(go.x*cos(a)-go.z*sin(a),0.,go.x*sin(a)+go.z*cos(a))),x=vec3(g.z,0.,-g.x);
vec3 w=at+vec3((k.z-.5)*5.,-1.5*k.y,(fract(k.z*7.3)-.5)*5.)+g*(1.5*t+.62*t*t*(1.-.035*t))+vec3(0.,4.2*(1.-exp(-t*.8))+1.05*t,0.)+x*sin(t*1.1+k.z*6.)*.8;
vec3 q=position;q.y+=abs(q.x)*(.85*f+.15);q*=1.15*step(.001,t);w+=x*q.x+g*q.z+vec3(0.,q.y,0.);vR=w-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform vec4 air[33];uniform vec3 col;varying vec3 vR;${T.ShaderChunk.haze}void main(){float l=length(vR);gl_FragColor=vec4(mix(col,hazeTint(vR/l),hazeAmount(vR,l)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})),0)};
/* ---------- elk ---------- a bull and a few cows, a long way off. head: 0 is grazing, 1 is looking at you */
const elkGeo=(bull,up)=>{const hide=lin('#a07a50'),mane=lin('#4a3424'),pale=lin('#d6bd92'),leg=lin('#3d2c20'),horn=lin('#cbb592'),parts=[],dye=(g,c)=>parts.push(withColor(raw(g),(x,y,z,i)=>scalec(c,.90+.2*h2(i,3,5))));
  dye(pipe([[0,1.18,-.92],[0,1.24,-.62],[0,1.16,-.1],[0,1.18,.42],[0,1.26,.72]],[.17,.30,.33,.33,.22],8),hide);dye(put(new T.SphereGeometry(.17,6,5),0,1.22,-.93),pale);
  const H=up?[[0,1.28,.62],[0,1.62,.90],[0,1.93,1.02]]:[[0,1.22,.66],[0,.86,1.06],[0,.45,1.30]],e=H[2],f=up?[0,1.86,1.42]:[0,.12,1.46];dye(pipe(H,[.24,.17,.12],7),mane);dye(pipe([[e[0],e[1]+(up?.03:.05),e[2]-.04],f],[.125,.06],6),mane);for(const d of[1,-1])dye(pipe([[d*.08,e[1]+.07,e[2]-.03],[d*.24,e[1]+(up?.17:.10),e[2]-.12]],[.05,.015],4),hide);
  for(const[x,z,b]of[[.16,.58,0],[-.16,.50,.08],[.17,-.70,.10],[-.17,-.62,0]]){const back=z<0;dye(pipe([[x,1.12,z],[x*.95,.62,z+(back?-.10:.02)+b],[x*.95,.30,z+(back?-.02:0)+b*.6],[x*.95,0,z+b]],[back?.15:.11,.055,.038,.045],5),leg)}
  if(bull)for(const d of[1,-1]){const o=[d*.07,e[1]+.10,e[2]-.05],b=up?[[...o],[d*.34,e[1]+.42,e[2]-.28],[d*.52,e[1]+.86,e[2]-.62],[d*.44,e[1]+1.18,e[2]-1.0]]:[[...o],[d*.36,e[1]+.40,e[2]+.10],[d*.55,e[1]+.86,e[2]-.10],[d*.48,e[1]+1.22,e[2]-.42]];dye(pipe(b,[.036,.032,.026,.010],5),horn);for(const[i,l]of[[0,.34],[1,.36],[2,.34]]){const q=b[i];dye(pipe([[q[0],q[1],q[2]],[q[0]+d*.07,q[1]+l*.75,q[2]+l*.65]],[.024,.007],4),horn)}}
  return T.mergeGeometries(parts)};

const at_=V3(),at2=V3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const O={on:true,trail:null,gust:0,sky:0,luck:null,t:{},made:null,
  leave(){this.trail=this.L=null;this.herd=null;AIR.fill(0,128,132);for(const m of this.all||[])m.removeFromParent()},
  move(tr){this.trail=tr;if(!this.all){this.stars=makeStars();this.band=makeBand();this.moon=makeMoon();this.streak=makeStreak();this.lights=makeLights();this.flies=makeFlies();this.birds=makeBirds();const m=matte('#ffffff',{vertexColors:true,roughness:.95});this.elk=[elkGeo(1,1),elkGeo(1,0),elkGeo(0,1),elkGeo(0,0)].map(g=>new T.Mesh(g,m));this.over=[this.stars,this.band,this.moon,this.streak,this.lights]}
    if(this.kind!==tr.kind){this.kind=tr.kind;this.leaves?.geometry.dispose();this.leaves?.material.dispose();this.leaves=makeLeaves(tr.kind)}
    this.all=[...this.over,this.flies,this.birds,this.leaves];for(const m of this.all){m.removeFromParent();tr.scene.add(m);m.visible=true}this.fresh=3;this.wait=20;this.herd=null;this.seen=0;this.flock=null;this.t.bird=12;this.t.star=9},
  // which sky it is tonight. Up north or in the snow you get the lights about one clear night in three, anywhere else it's one in eleven
  roll(tr,L){const cold=/snow/.test(tr.w.map)||tr.kind==='snow';this.north=(this.luck??Math.random())<(cold?.34:.09)},

  wind(dt,L){const t=AIR[28],q=vn(t*.085,3,51),g=smooth(.52,.86,q)*({clear:1,after:.8,shower:.8,smoke:1,overcast:1,mud:.8,rain:.7,mist:.12,fog:.1}[L.sky]??.6)*({midday:1,morning:.8,evening:.9,dawn:.45,dusk:.6,night:.5}[L.hour]??.8);this.gust+=(g-this.gust)*Math.min(1,dt*1.2);const s=this.still?0:this.gust;AIR[129]=s;if(!this.still)AIR[29]=.8+1.5*s;
    this.off??=V3();this.off.x+=dt*(1.1+7.5*s);this.off.z+=dt*(.8+5.2*s);this.off.y-=dt*(.35-.2*s);
    const l=this.leaves,go=smooth(.08,.8,s)*(L.rain||L.white||L.hour==='night'?0:1);l.visible=this.fresh>0||go>.03;if(l.visible){const u=l.material.uniforms;u.go.value=go;u.off.value.copy(this.off);u.sun.value.set(...lin(L.sun)).multiplyScalar(L.key*.30*AIR[30]);u.sky.value.set(...lin(L.over)).multiplyScalar(L.fill*.34)}},

  clouds(dt,L,ox,oz){const want=!AIR[84]?0:({clear:.52,after:.5,shower:.5,mud:.4}[L.sky]||0)*({midday:1,morning:.9,evening:.8,dawn:.35,dusk:.5,night:.45}[L.hour]??.8);AIR[128]+=(want-AIR[128])*(this.fresh>0?1:Math.min(1,dt*.6));
    this.sail=(this.sail||0)+dt*(5+5*this.gust);const x=ox-this.sail*.83,z=oz-this.sail*.56;for(let i=0;i<4;i++)AIR[124+i]=(x*CLOUD[i][0]+z*CLOUD[i][1])%TAU},

  night(dt,tr,L,gl){const el=Math.asin(SUN.y)/RAD,want=L.hour==='night'?({clear:1,mist:.8,smoke:.12,after:.8}[L.sky]||0):L.hour==='dusk'&&L.sky==='clear'?.16:0;this.sky+=(want-this.sky)*(this.fresh>0?1:Math.min(1,dt*.7));const k=this.sky,on=k>.01||this.fresh>0,px=gl.getDrawingBufferSize(at_).y/760;for(const m of this.over){m.visible=on;m.material.uniforms.k.value=k;m.material.uniforms.deck.value.x=L.cover}
    if(!on)return;this.stars.material.uniforms.px.value=Math.max(.8,px)*1.25;this.moon.visible=L.hour==='night';
    this.lights.visible=this.fresh>0||this.north&&L.hour==='night';if(this.lights.visible)this.lights.material.uniforms.k.value=k*(.55+.45*Math.sin(AIR[28]*.021+1));
    const s=this.streak,u=s.material.uniforms;if(this.shot!=null){this.shot+=dt/.75;u.u.value=this.shot*1.42;if(this.shot>1)this.shot=null}else if((this.t.star-=dt)<0&&L.hour==='night'){this.t.star=14+40*Math.random();this.shot=0;/* somewhere up in front of you */const e=App.cam.matrixWorld.elements,a=Math.atan2(-e[8],-e[10])+(Math.random()-.5)*1.1,h=.35+.4*Math.random(),d=Math.random()<.5?-1:1;u.from.value.set(Math.sin(a),h,Math.cos(a)).normalize();u.to.value.set(Math.sin(a+d*.5),h-.10-.15*Math.random(),Math.cos(a+d*.5)).normalize()}s.visible=this.fresh>0||this.shot!=null},

  fireflies(dt,tr,L,gl){const m=this.flies,u=m.material.uniforms,want=/forest|idaho|open/.test(tr.w.map)&&!L.rain&&!L.white&&/clear|mist|after/.test(L.sky)?L.hour==='dusk'?1:L.hour==='night'?.7:0:0;u.k.value+=(want-u.k.value)*Math.min(1,dt*.5);m.visible=this.fresh>0||u.k.value>.02;if(m.visible){u.low.value=tr.w.ground(tr.mid?tr.mid[0]:App.sim.ch.x[0],tr.mid?tr.mid[2]:App.sim.ch.x[2]);u.px.value=gl.getDrawingBufferSize(at_).y/760}},

  // birds go up when you come along, never on their own
  flush(dt,tr,L,ox,oz){const m=this.birds,u=m.material.uniforms,f=this.flock;if(f){f.u+=dt;if(f.u>GONE){this.flock=null;m.visible=this.fresh>0;return}m.visible=true;u.u.value=f.u;u.at.value.set(f.x-ox,f.y,f.z-oz);return}
    m.visible=this.fresh>0;if((this.t.bird-=dt)>0||!/dawn|morning|midday|evening/.test(L.hour)||L.rain||L.white||App.mode!=='drive'||App.walking)return;const c=App.sim.ch,v=Math.hypot(c.v[0],c.v[2]);if(v<1.5){this.t.bird=1;return}this.t.bird=1.5;
    const dx=c.v[0]/v,dz=c.v[2]/v,d=26+16*Math.random(),x=c.x[0]+dx*d,z=c.x[2]+dz*d;let b=null;for(const t of tr.w.treesNear?.(x,z,13)||[]){const y=t.h??0;if(y>6&&(!b||y>b.h))b=t}if(!b)return;
    const s=Math.random()<.5?1:-1;this.flock={u:0,x:b.x,y:(b.y??tr.w.ground(b.x,b.z))+b.h*.82,z:b.z};u.go.value.set(dx*.55+dz*s*.83,0,dz*.55-dx*s*.83).normalize();u.col.value.set(...lin('#2b2a2c')).multiplyScalar(.5+.5*L.fill);this.t.bird=70+90*Math.random()},

  /* A herd stands somewhere open that you can see, off past where you'd hear them. They graze, look up when you get closer, and turn and go when you're too close.
     The looking takes a while, so it's a couple of spots a frame */
  herds(dt,tr,L,cam,ox,oz){const H=this.herd,w=tr.w,x=App.sim.ch.x;if(!H){if(!w.big||!/dawn|morning|evening|dusk/.test(L.hour)||L.rain||(this.wait-=dt)>0||App.job)return;for(let n=0;n<2;n++){const a=Math.random()*TAU,d=75+95*Math.random(),X=x[0]+Math.sin(a)*d,Z=x[2]+Math.cos(a)*d,y=w.far.at(X,Z,at2);
        // not where you're looking, or they'd come out of nowhere
        const e=cam.matrixWorld.elements,fx=-e[8],fz=-e[10],q=(Math.sin(a)*fx+Math.cos(a)*fz)/Math.hypot(fx,fz);if(q>.35||y<w.far.at(x[0],x[2],at2)-4)continue;if(Math.abs(w.far.at(X+5,Z,at2)-w.far.at(X-5,Z,at2))>3.4||Math.abs(w.far.at(X,Z+5,at2)-w.far.at(X,Z-5,at2))>3.4||w.isWater?.(X,Z)||w.treesNear(X,Z,6).length)continue;
        let see=true;for(let s=.12;s<.93&&see;s+=.09)if(w.far.at(lerp(x[0],X,s),lerp(x[2],Z,s),at2)>lerp(x[1]+1.5,y+1.4,s))see=false;if(!see)continue;
        this.herd={x:X,z:Z,t:0,l:Array.from({length:3+Math.floor(3*Math.random())},(_,i)=>({x:X+(i?(h2(i,Z)-.5)*17:0),z:Z+(i?(h2(i,X)-.5)*17:0),a:Math.random()*TAU,s:i?.88+.1*h2(i,7):1.06,bull:!i,up:i%2,t:2+6*Math.random(),go:0}))};this.herd.l.forEach(q=>{q.o=[0,1].map(u=>{const m=this.elk[(q.bull?0:2)+(1-u)].clone();m.visible=false;tr.scene.add(m);return m})});return}this.wait=.12;return}
    const d=Math.hypot(H.x-x[0],H.z-x[2]);H.t+=dt;if(d<48||H.run)H.run=(H.run||0)+dt;if(d>330||H.run>14||!/dawn|morning|evening|dusk/.test(L.hour)){for(const q of H.l)for(const m of q.o)m.removeFromParent();this.herd=null;this.wait=H.run?160:90;return}
    for(const q of H.l){if(H.run){const t=H.run-q.s*.6;if(t>0){const to=Math.atan2(q.x-x[0],q.z-x[2]),v=Math.min(8,t*4);q.a+=wrap(to-q.a)*Math.min(1,dt*3);q.x+=Math.sin(q.a)*v*dt;q.z+=Math.cos(q.a)*v*dt;q.go+=v*dt}q.up=1}else if((q.t-=dt)<0){q.t=3+7*Math.random();q.up=d<95?1:Math.random()<.35?1:0}
      const y=w.far.at(q.x,q.z,at2),hop=H.run?Math.abs(Math.sin(q.go*.9+q.s*9))*.22:0;for(let i=0;i<2;i++){const m=q.o[i];m.visible=(i===1)===!!q.up;if(!m.visible)continue;m.position.set(q.x-ox,y-.05+hop,q.z-oz);m.rotation.set(H.run?Math.sin(q.go*.9+q.s*9)*.10:0,q.a,0);m.scale.setScalar(q.s)}}},

  tick(tr,cam,dt,gl){if(this.trail!==tr)this.move(tr);const L=tr.L,org=tr.org,ox=org?.x||0,oz=org?.z||0;if(this.L!==L){this.L=L;this.roll(tr,L);if(this.fresh<3&&this.fresh>-9e9)this.fresh=Math.max(this.fresh,1)}
    this.wind(dt,L);this.clouds(dt,L,ox,oz);this.night(dt,tr,L,gl);this.fireflies(dt,tr,L,gl);this.flush(dt,tr,L,ox,oz);this.herds(dt,tr,L,cam,ox,oz);
    // the last of the light and the first of it, up on the peaks
    const el=Math.asin(SUN.y)/RAD;AIR[130]=/clear|mist|after/.test(L.sky)?L.hour==='dusk'?1:L.hour==='dawn'||L.hour==='evening'?smooth(17,5,el):L.hour==='morning'?smooth(17,8,el)*.6:0:0;this.fresh--}};
return O})();
