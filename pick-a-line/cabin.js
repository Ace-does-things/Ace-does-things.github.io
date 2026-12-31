/* What it's like in there. Everything a cab is made of: dashes, dials, seats, doors, levers, and what moves when you drive.
   There are two of each. One's only the big pieces (dash, seats, wheel) and goes on the truck, because that's all you can see through the glass from out there. The other has everything in it. That one gets built
   the first time you sit down (RigView.sit), and it's the only one drawn while you're in it. What goes in which truck is in cabs.js.
   Metres. Across is x, and left is plus. Up is y, forward is z, same as the rest of the truck. On anything that faces you, minus z comes toward you. */
"use strict";
/* ---------- things with writing on them ----------
   Dials, labels, radios and maps all come off one sheet. Each one's drawn once, at about the size it'll be on the screen */
class Ink{
  constructor(px=1900){this.px=px;this.of=new Map();this.q=[[],[]]}
  // a spot on the sheet. w, h: how big it is in the truck, in metres. fn(g, w, h) draws it, in points
  cell(key,w,h,fn,k=1){let c=this.of.get(key);if(!c)this.of.set(key,c={w:Math.max(8,Math.round(w*this.px*k)),h:Math.max(8,Math.round(h*this.px*k)),fn});return c}
  // where it goes: corners as [x, y, u, v], u and v from the top left of its spot. lit: comes on with the headlights
  lay(c,ring,M,lit){const v=new T.Vector3();this.q[lit?1:0].push({c,p:ring.map(([x,y,u,w])=>{v.set(x,y,0).applyMatrix4(M);return[v.x,v.y,v.z,u,w]})})}
  finish(){const l=[...this.of.values()].sort((a,b)=>b.h-a.h||b.w-a.w),pack=(W,H)=>{let x=1,y=1,h=0;for(const c of l){if(x+c.w+1>W){x=1;y+=h+2;h=0}if(c.w+2>W||y+c.h+1>H)return false;c.x=x;c.y=y;x+=c.w+2;h=Math.max(h,c.h)}return true};
    const[W,H]=[[256,256],[512,256],[512,512],[1024,512],[1024,1024],[2048,1024]].find(s=>pack(...s))||[2048,2048];if(W===2048&&H===2048)pack(W,H);const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
    for(const c of l){g.save();g.translate(c.x,c.y);g.beginPath();g.rect(-1,-1,c.w+2,c.h+2);g.clip();c.fn(g,c.w,c.h);g.restore()}
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return{map,sheets:this.q.map(q=>{if(!q.length)return null;const P=[],U=[];for(const{c,p}of q){const uv=([,,,u,v])=>[(c.x+u*c.w)/W,1-(c.y+v*c.h)/H];for(let i=1;i<p.length-1;i++)for(const a of[p[0],p[i],p[i+1]]){P.push(a[0],a[1],a[2]);U.push(...uv(a))}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();return g})}}
}
const DIAL_='Saira, Overpass, sans-serif',type_=(px,wt=600,st=80)=>`${wt} ${st<100?'condensed ':''}${px}px ${DIAL_}`;

/* ---------- everything that moves ----------
   Needles, levers, pedals and the little lamps, all in one mesh. Each piece lives in its own frame, with a rule that says where it is. A piece only gets moved when its number changes */
class Bits{
  constructor(){this.l=[];this.K=new Kit(-1,1.2)}
  finish(o,skin){if(!this.l.length)return this;this.K.fuse(o,skin,false);const g=o.userData.fused.geometry,b=g.attributes.bit.array;this.p=g.attributes.position;this.home=this.p.array.slice();this.l.forEach(q=>q.v=[]);for(let i=0;i<b.length;i++)this.l[b[i]].v.push(i*3);g.deleteAttribute('bit');this.p.setUsage(T.DynamicDrawUsage);o.userData.fused.frustumCulled=false;for(const q of this.l)this.set(q,q.at=q.rule?0:1);return this}
  set(q,v){const L=Bits.L.identity();q.pose(L,v,q);const e=Bits.M.multiplyMatrices(q.F,L).elements,h=this.home,p=this.p.array;for(const i of q.v){const x=h[i],y=h[i+1],z=h[i+2];p[i]=e[0]*x+e[4]*y+e[8]*z+e[12];p[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];p[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}this.p.needsUpdate=true}
  // now: what's going on in the truck (Cabin.now). ease: how fast it gets where it's going, in seconds
  tick(now,dt){for(const q of this.l){if(!q.rule)continue;let v=q.rule(now,q);if(q.ease&&q.was!=null)v=q.was+(v-q.was)*(1-Math.exp(-dt/q.ease));q.was=v;if(Math.abs(v-q.at)>(q.eps||.002)){q.at=v;this.set(q,v)}}}
}
Bits.L=new T.Matrix4();Bits.M=new T.Matrix4();
const TURN={x:(L,v)=>L.makeRotationX(v),y:(L,v)=>L.makeRotationY(v),z:(L,v)=>L.makeRotationZ(v),
  // there, or not there at all
  show:(L,v)=>v>.5?L:L.makeScale(0,0,0)};

/* ---------- shapes ---------- */
// a flat piece cut to any outline: [left, up]
const cutFace=(pts,t,b=.003)=>{b=Math.min(b,t*.45);const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),g=new T.ExtrudeGeometry(s,{depth:Math.max(.0005,t-2*b),bevelEnabled:b>0,bevelSize:b,bevelOffset:-b,bevelThickness:b,bevelSegments:1,curveSegments:1});g.translate(0,0,-(t-2*b)/2);return raw(g)};
// a plain box. For anything too small for you to see its edges
const crate_=(w,h,d)=>{const X=w/2,Y=h/2,Z=d/2,p=[],q=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);for(const s of[1,-1]){const f=(...v)=>s>0?q(...v):q(...v.reverse());f([s*X,-Y,-Z],[s*X,Y,-Z],[s*X,Y,Z],[s*X,-Y,Z]);f([-X,s*Y,-Z],[-X,s*Y,Z],[X,s*Y,Z],[X,s*Y,-Z]);f([-X,-Y,s*Z],[X,-Y,s*Z],[X,Y,s*Z],[-X,Y,s*Z])}return tri3(p)};
// a rectangle with its corners rounded off, for cutFace
const soft_=(w,h,r,n=2)=>{const p=[];for(const[sx,sy,a0]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=n;i++){const a=(a0+i/n)*PI/2;p.push([sx*(w/2-r)+Math.cos(a)*r,sy*(h/2-r)+Math.sin(a)*r])}return p};
/* a stuffed cushion, sewn in the middle. at(x, along, out) says where each corner of it goes. Comes back as the edges and the middle, so they can be two colors.
   w, d, h: across, along, thick. bol: how far the sides stand up. cut: how much of it is the middle. n: how many rolls it's sewn into. taper: narrower at the far end */
const cushion=(w,d,h,at,{n=6,bol=.02,cut=.60,rib=.005,round=.030,taper=0,crown=.008,flat=0}={})=>{const X=w/2,r=round,m=X*cut,L=[[-X,0,1],[-X,-r,0],[-X+r*.7,bol*.8,0],[lerp(-X+r*.7,-m,.55),bol,0],[-m,-rib,0]],mid=[[-m,-rib,0]];for(let i=0;i<n;i++){const a=lerp(-m,m,i/n),b=lerp(-m,m,(i+1)/n);mid.push([(a+b)/2,rib,0],[b,-rib,0])}
  const R=L.map(([x,y,e])=>[-x,y,e]).reverse(),sew=d>.3?.082:.05,along=[[0,-1,1],[0,-r,0],[r*.7,-r*.12,0],[d*.30,crown,0],[d*.62,crown*.6,0],[d-sew-.004,0,0],[d-sew,-.004,0,1],[d-r*.8,-r*.10,0,1],[d,-r,0,1],[d,-1,1,1]],/* the rolls stop at a seam before the far edge */grid=C=>along.map(([v,y,e,s])=>C.map(([x,q,f])=>at(x*(1-taper*(v/d)**1.6),v,e||f?flat:h+y+(s&&Math.abs(x)<=m+.001?0:q)*(v<r*.5?.35:1))));return[[grid(L),grid(R)],grid(mid)]};
// a strap that lies flat. dir: which way across it is
const strap_=(pts,w,dir=[1,0,0])=>sheet(pts.map(p=>[-.5,.5].map(k=>[p[0]+dir[0]*w*k,p[1]+dir[1]*w*k,p[2]+dir[2]*w*k])));
// a coil of cord between two spots, hanging a little
const curl=(a,b,r,turns,sag=.05,n=8)=>{const p=[];for(let i=0;i<=turns*n;i++){const t=i/(turns*n),q=t*turns*TAU,s=-4*sag*t*(1-t);p.push([lerp(a[0],b[0],t)+Math.cos(q)*r,lerp(a[1],b[1],t)+s+Math.sin(q)*r*.6,lerp(a[2],b[2],t)+Math.sin(q)*r])}return p};

class Cabin{
  /* all: every last thing, or only what shows from outside */
  constructor(v,all){const P=v.P,d=v.den;this.v=v;this.o=v.o;this.P=P;this.all=all;this.K=all?new Kit(P.belly-.15,P.belly+.75):v.inK;this.M=[new T.Matrix4()];if(all){this.ink=new Ink();this.bits=new Bits();this.K.dry=this.bits.K.dry=v.roofed}
    // b: the top of the dash. z: the middle of it. x: where the driver is. s: which side that's on, 1 for left. f: the floor
    Object.assign(this,{b:d.top,z:d.z,x:d.x,s:d.x<0?-1:1,f:d.f,W:v.W,hw:v.dw?v.dw/2:v.W-.052,yt:v.yt,g:v.glassAt,m:v.m,c:{}})}
  fine(f){if(this.all)f();return this}
  // how high the floor comes up in the middle, at some spot
  hump(z){const v=this.v,f=v.fy;if(!v.humpAt)return this.f;v.fy=this.f;const h=v.humpAt(z);v.fy=f;return h}
  // is it one of the ones that's been through a few people
  get worn(){return(this.o.body.patina||0)>.12}
  /* ---------- putting things in ---------- */
  add(M,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){if(x||y||z||rx||ry||rz)put(g,x,y,z,rx,ry,rz);if(this.M.length>1)g.applyMatrix4(this.M.at(-1));if(this.bit!=null)g.setAttribute('bit',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(this.bit),1));this.K.add(M,g);return this}
  // everything f puts in goes in this frame
  at(p,r,f){const m=new T.Matrix4().compose(V3(...p),new T.Quaternion().setFromEuler(new T.Euler(...(r||[0,0,0]))),V3(1,1,1));this.M.push(this.M.at(-1).clone().multiply(m));f.call(this);this.M.pop();return this}
  box(M,w,h,d,x,y,z,b=.006,rx=0,ry=0,rz=0){return this.add(M,b<.0022||Math.min(w,h,d)<.0055||Math.max(w,h,d)<.016?crate_(w,h,d):chunk(w,h,d,b),x,y,z,rx,ry,rz)}
  rod(M,p,r,n=6,closed=false){return this.add(M,pipe(p,r,n,closed))}
  // round, with its flat side at you
  disc(M,r,h,x=0,y=0,z=0,n=16,r2=r){return this.add(M,put(cyl(r,h,n,r2),0,0,0,-PI/2),x,y,z)}
  cut(M,pts,t,x=0,y=0,z=0,b=.003){return this.add(M,cutFace(pts,t,b),x,y,z)}
  plate(M,w,h,t,x=0,y=0,z=0,r=.008,b=.002){return this.add(M,cutFace(soft_(w,h,r),t,b),x,y,z)}
  skin(M,rows){return this.add(M,sheet(rows))}
  // a ring around something, with its flat side at you
  hoop(M,r,t,d,x=0,y=0,z=0,n=20){return this.add(M,put(wheelOf([[r,-d/2],[r+t,-d/2],[r+t*.8,d/2],[r+t*.15,d/2],[r,-d/2]],n),0,0,0,-PI/2),x,y,z)}
  sew(edge,mid,w,d,h,at,o){const[E,m]=cushion(w,d,h,at,o);for(const e of E)this.skin(edge,e);return this.skin(mid,m)}
  /* something that moves. rule(now): a number. pose: what that number does, one of TURN or a function of (matrix, number) */
  move(p,r,rule,pose,f,o={}){if(!this.all)return this;const F=new T.Matrix4().compose(V3(...p),new T.Quaternion().setFromEuler(new T.Euler(...(r||[0,0,0]))),V3(1,1,1)).premultiply(this.M.at(-1)),K=this.K,M=this.M;this.bits.l.push({F,rule,pose,...o});this.K=this.bits.K;this.M=[new T.Matrix4()];this.bit=this.bits.l.length-1;f.call(this);this.bit=null;this.K=K;this.M=M;return this}
  // everything f puts in goes in this kit, in a frame of its own
  into(k,f){const K=this.K,M=this.M;this.K=k;this.M=[new T.Matrix4()];f.call(this);this.K=K;this.M=M;return k}
  /* writing, facing you. t: the words, or a function that draws it */
  print(t,w,h,x=0,y=0,z=0,{color='#e5d7c1',back,lit,wt=600,k=1,size=.74,round,key,turn=0}={}){if(!this.all||this.bit!=null)return this;const fn=typeof t==='function'?t:(g,W,H)=>{if(back){g.fillStyle=back;g.fillRect(-1,-1,W+2,H+2)}g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';let px=H*size;g.font=type_(px,wt);const m=g.measureText(t).width;if(m>W*.95)g.font=type_(px*=W*.95/m,wt);g.fillText(t,W/2,H*.54)};
    const c=this.ink.cell(key||(typeof t==='string'?`${t}|${w}|${h}|${color}|${back||''}|${size}`:'fn'+this.ink.of.size),w,h,fn,k),M=this.M.at(-1).clone().multiply(new T.Matrix4().makeTranslation(x,y,z));if(turn)M.multiply(new T.Matrix4().makeRotationZ(turn));
    const ring=round?Array.from({length:round},(_,i)=>{const a=i/round*TAU,s=Math.sin(a),q=Math.cos(a);return[-s*w/2,q*h/2,.5+s/2,.5-q/2]}):[[w/2,h/2,0,0],[-w/2,h/2,1,0],[-w/2,-h/2,1,1],[w/2,-h/2,0,1]];this.ink.lay(c,ring,M,lit);return this}

  /* ---------- color ----------
     Each cab says what its pieces are made of. name: [color, how rough, how much metal]. What you picked for the inside goes on the seats, and the rest leans that way */
  tones(t){const{v,c}=this,low=this.P.rock-.12,high=this.P.rock+.45,own=this.o.body.inside,to={seat:0,weave:.28,door:.30,rug:.55};for(const k in t){let[q,r=.82,l=0,hold=.10]=[].concat(t[k]);if(own&&k in to)q=k==='seat'?own:k==='weave'?blend(shadeHex(own,.80),q,.20):blend(own,q,k==='rug'?.62:.45);c[k]=v.m['in_'+k]??=weather(std(q,r,l?{metalness:l}:{}),{low,high,hold,fade:0})}
    c.dash??=this.m.black;c.pad??=c.dash;c.trim??=this.m.black;c.steel=this.m.steel;c.black=this.m.black;c.iron=this.m.iron;c.brass=this.m.brass;c.paint=this.m.paint;return this}
  /* Whatever's lit up in here at night throws a little of it on what's close by: your knees, the back of the wheel, the edge of the seat. There's no real lamp for it. It gets worked out once, corner by corner,
     goes in with the colors, and comes on with the headlights. x, y, z: where, in the frame we're in. k: color. power: how much. out: which way it points, or null for every way */
  shines(x,y,z,k,power,out=[0,0,-1]){if(!this.all)return this;const M=this.M.at(-1),p=V3(x,y,z).applyMatrix4(M),n=out&&V3(...out).transformDirection(M),l=this.lights_??=[],q=l.find(q=>q.k===k&&!q.n===!n&&q.p.distanceTo(p)<.12);if(q){q.p.lerp(p,power/(q.w+power));q.w+=power}else l.push({p,n,k,c:lin(k),w:power});return this}
  // a function that puts that light on a piece. F: the frames, for pieces that move
  lamplight(){const l=this.lights_;if(!l?.length)return null;const S=l.map(q=>[q.p.x,q.p.y,q.p.z,q.n?q.n.x:0,q.n?q.n.y:0,q.n?q.n.z:0,q.c[0]*q.w,q.c[1]*q.w,q.c[2]*q.w,q.n?1:0]),v=new Float32Array(9);
    return(g,F)=>{const P=g.attributes.position.array,C=g.attributes.color.array,X=g.attributes.mx.array,W=g.attributes.gw.array,b=g.attributes.bit?.array;if(W[0]||W[1]||W[2])return;for(let i=0;i<P.length;i+=9){if(b){const e=F[b[i/3]].F.elements;for(let k=0;k<9;k+=3){const x=P[i+k],y=P[i+k+1],z=P[i+k+2];v[k]=e[0]*x+e[4]*y+e[8]*z+e[12];v[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];v[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}}else for(let k=0;k<9;k++)v[k]=P[i+k];
        const ax=v[3]-v[0],ay=v[4]-v[1],az=v[5]-v[2],bx=v[6]-v[0],by=v[7]-v[1],bz=v[8]-v[2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const L=Math.hypot(nx,ny,nz)||1;nx/=L;ny/=L;nz/=L;for(let k=0;k<3;k++){let r=0,h=0,u=0;for(const s of S){const x=s[0]-v[k*3],y=s[1]-v[k*3+1],z=s[2]-v[k*3+2],d=x*x+y*y+z*z;if(d>2.6)continue;const q=Math.sqrt(d)||1,out=s[9]?-(x*s[3]+y*s[4]+z*s[5])/q:1;if(out<=0)continue;let on=(x*nx+y*ny+z*nz)/q;if(on<0)on*=g.thin?-1:-.18;const e=on*out/(d+.012);r+=s[6]*e;h+=s[7]*e;u+=s[8]*e}
          const j=i/3+k,c=j*3,w=j*4;W[w]=Math.min(255,Math.sqrt(r*C[c])*255);W[w+1]=Math.min(255,Math.sqrt(h*C[c+1])*255);W[w+2]=Math.min(255,Math.sqrt(u*C[c+2])*255);X[w+1]=0;X[w+2]=128}}}}
  // a lamp in the dash. It's its own light, whatever time it is
  glow(k){const C={red:'#ff4a36',amber:'#ffab3d',green:'#7fe08a',blue:'#6fb4ff',white:'#fff0d4',teal:'#58d3d8'}[k];return this.v.m['lamp_'+k]??=(()=>{const m=weather(std(blend(C,'#ffffff',.15),.4,{emissive:C,emissiveIntensity:.95}),{hold:0});m.userData.lit=1.9;return m})()}

  /* ---------- the dash ----------
     side: the outline from the windshield down to the bottom of it, as [ahead of the middle, above the top]. xs: where to cut it, from one end to the other, as how far out toward the driver's side.
     fn(x, i, [z, y]): move a corner of it. Returns a way to find a spot on it */
  dash(M,side,xs,fn,o={}){const X=xs.map(k=>k*this.s),rows=X.map(x=>side.map((p,i)=>{const q=fn?.(x*this.s,i,p)||p;return[x,this.b+q[1],this.z+q[0]]}));this.skin(M,o.split?rows.map(r=>r.slice(0,o.split+1)):rows);if(o.split)this.skin(o.low,rows.map(r=>r.slice(o.split)));
    // the ends
    for(const r of[rows[0],rows.at(-1)]){const c=[r[0][0],r.reduce((s,p)=>s+p[1],0)/r.length,r.reduce((s,p)=>s+p[2],0)/r.length];this.skin(o.low||M,[r,r.map(()=>c)])}return this}
  /* a flat place to put things: from the top edge to the bottom edge, both as [ahead, up] like the outline. f draws on it from its middle, with 0 on the surface and minus toward you */
  face(x,a,b,f){const y=(a[1]+b[1])/2,z=(a[0]+b[0])/2;return this.at([x*this.s,this.b+y,this.z+z],[Math.atan2(a[0]-b[0],a[1]-b[1]),0,0],f)}

  /* ---------- on the dash ---------- */
  /* a dial. what: which number it shows. a0, a1: where the needle starts and stops, clockwise from straight up, in degrees */
  dial(x,y,r,what,o={}){const q=Dials.of(this,what,o),S=this.look_=Object.assign({},this.dials||{},o),{a0=-135,a1=135}=q,z=o.z??0;if(!this.all)return this.disc(this.c.black,r,.006,x,y,z-.003,14);if(!S.dull)this.shines(x,y,z-.02,this.lamp||'#ffe2b0',r*r*11);
    this.print((g,w)=>Dials.face(g,w,q,S),r*2,r*2,x,y,z-.0012,{round:S.square?0:28,lit:!S.dull,key:`${what}|${r}|${JSON.stringify(o)}`,k:o.k||1.15});
    if(S.square)for(const k of[1,-1]){this.box(S.rim||this.c.trim,.006,r*2+.012,.012,x+k*(r+.003),y,z-.004,.001);this.box(S.rim||this.c.trim,r*2,.006,.012,x,y+k*(r+.003),z-.004,.001)}else if(S.rim!==0)this.hoop(S.rim||this.c.trim,r*.985,S.rt||.005,.012,x,y,z-.004,24);const n=S.needle||'orange',l=r*(S.long||.78),M=this.needle(n);
    if(q.read)this.move([x,y,z-.0050],null,q.read,(L,k)=>L.makeRotationZ(lerp(a0,a1,clamp(k,-.03,1.04))*DEG),()=>{this.add(M,tri3([-r*.022,-l*.24,0,r*.022,-l*.24,0,0,l,0]));this.disc(this.c.black,r*.13,.004,0,0,-.0005,8)},{ease:q.ease||.09,eps:.0025});return this}
  needle(k){const C={orange:'#e8743a',red:'#d8483a',white:'#f0e6d2',black:'#23262a',amber:'#f0bc59',teal:'#62cfd0'}[k]||k;return this.v.m['needle_'+k]??=(()=>{const m=weather(std(C,.55,{emissive:C,emissiveIntensity:.20}),{hold:0});m.userData.lit=1.1;return m})()}
  // a lamp that comes on when something's going on. on(now)
  tell(x,y,w,h,k,on,t,z=0){this.plate(this.c.black,w,h,.003,x,y,z-.0012,Math.min(w,h)*.2);this.move([x,y,z-.0034],null,q=>on(q)?1:0,TURN.show,()=>this.plate(this.glow(k),w*.86,h*.80,.002,0,0,0,Math.min(w,h)*.18));if(t)this.print(t,w*.92,h*.62,x,y,z-.0052,{color:'#20262a',size:.86,wt:750});return this}
  vent(x,y,w,h,n=4,M=this.c.trim,z=0){this.plate(M,w,h,.010,x,y,z-.003,Math.min(w,h)*.12);this.plate(this.c.black,w-.012,h-.012,.004,x,y,z-.0075,.003);return this.fine(()=>{for(let i=0;i<n;i++)this.box(M,w-.014,.0035,.012,x,y+lerp(-1,1,(i+.5)/n)*(h/2-.008),z-.0085,.001,.55);for(const u of[-.2,.2])this.box(M,.0025,h-.014,.006,x+u*w,y,z-.0125,.0008)})}
  roundVent(x,y,r,M=this.c.trim,z=0){this.hoop(M,r*.80,r*.24,.016,x,y,z-.006,18);this.disc(this.c.black,r*.82,.004,x,y,z-.002,16);return this.fine(()=>{for(let i=-1;i<2;i++)this.box(M,Math.sqrt(1-(i*.45)**2)*r*1.56,.003,.010,x,y+i*r*.42,z-.008,.001,.5);this.disc(M,r*.16,.006,x,y,z-.013,8)})}
  // a knob with a flat side to grab and a mark on it. turn: how far around, in degrees
  knob(x,y,r,M=this.c.black,turn=0,z=0,d=.018){return this.fine(()=>this.at([x,y,z],[0,0,turn*DEG],()=>{this.disc(M,r,d*.55,0,0,-d*.28,12,r*.92);this.box(M,r*.42,r*1.7,d*.5,0,0,-d*.75,.002);this.box(this.c.mark||this.m.white,r*.09,r*.7,.001,0,r*.42,-d*1.005,.0002)}))}
  // one you pull
  pull(x,y,r=.012,t='',M=this.c.black,z=0){return this.fine(()=>{this.disc(this.c.steel,r*.8,.003,x,y,z-.001,10);this.disc(this.c.steel,r*.26,.024,x,y,z-.012,6);this.disc(M,r,.010,x,y,z-.028,10,r*.82);if(t)this.print(t,.034,.009,x,y-r*1.9,z-.0008,{size:.8})})}
  button(x,y,w,h,M=this.c.trim,t='',z=0){return this.fine(()=>{this.plate(M,w,h,.006,x,y,z-.003,Math.min(w,h)*.14,.0014);if(t)this.print(t,w*.88,h*.60,x,y,z-.0066,{size:.8,lit:true})})}
  /* a switch that does what the button on your screen does. on(now). kind: toggle or rocker. k: the color of its light */
  toggle(x,y,t,on,k='amber',z=0,kind='toggle'){return this.fine(()=>{if(kind==='rocker'){this.plate(this.c.black,.024,.044,.006,x,y,z-.003,.003);this.move([x,y,z-.007],null,q=>on?.(q)?1:-1,(L,v)=>L.makeRotationX(v*.20),()=>{this.plate(this.c.trim,.019,.037,.007,0,0,0,.002)},{ease:.04})}
      else{this.disc(this.c.steel,.0085,.004,x,y,z-.002,6);this.disc(this.c.iron,.0058,.006,x,y,z-.005,8);this.move([x,y,z-.007],null,q=>on?.(q)?1:-1,(L,v)=>L.makeRotationX(v*.42),()=>{this.disc(this.c.steel,.0026,.022,0,0,-.011,6,.0036);this.add(this.c.steel,blob(.0042,0),0,0,-.023)},{ease:.04})}
      if(on)this.move([x,y+.026,z-.002],null,q=>on(q)?1:0,TURN.show,()=>this.disc(this.glow(k),.0045,.004,0,0,-.001,8));this.disc(this.c.black,.0050,.002,x,y+.026,z-.0008,8);if(t)this.print(t,.036,.010,x,y-.0225-(kind==='rocker'?.008:0),z-.0008,{size:.82,lit:true})})}
  // two slides and the words under them, or three knobs. What it's set to is up to whoever parked it
  heat(x,y,w=.19,kind='slide',z=0){this.plate(this.c.trim,w,.062,.006,x,y,z-.002,.006);return this.fine(()=>{if(kind==='knob')for(const[i,a]of[-60,20,80].entries()){this.print((g,W)=>{g.strokeStyle='#d8cdb8';g.lineWidth=W*.05;g.beginPath();g.arc(W/2,W/2,W*.44,PI*.8,PI*2.2);g.stroke()},.052,.052,x+(i-1)*w*.31,y,z-.0056,{lit:true,round:20,key:'arc'+i});this.knob(x+(i-1)*w*.31,y,.0165,this.c.black,a,z-.005,.020)}
      else{for(const[i,u]of[.62,.30].entries()){const yy=y+.012-i*.024;this.box(this.c.black,w*.80,.0045,.002,x+w*.04,yy,z-.0052,.0005);this.box(this.c.steel,.007,.017,.013,x+w*(.44-.80*u),yy,z-.011,.002);this.box(i?this.c.blue_:this.c.red_,.010,.0035,.001,x+w*.40,yy+.0068,z-.0054,.0003)}this.print('OFF   VENT   HEAT   DEF',w*.74,.0085,x+w*.03,y+.0245,z-.0054,{size:.85,lit:true,color:'#c9bda8'});this.print('COLD            HOT',w*.74,.0085,x+w*.03,y-.0245,z-.0054,{size:.85,lit:true,color:'#c9bda8'})}})}
  /* kind: am (two knobs and five buttons), tape, disc */
  radio(x,y,kind='tape',z=0,w=.182,h=.054){this.plate(this.c.black,w,h,.008,x,y,z-.003,.004);return this.fine(()=>{const f=z-.0072,am=kind==='am';
      this.print((g,W,H)=>{g.fillStyle=am?'#d9c9a4':'#10201c';g.fillRect(-1,-1,W+2,H+2);if(am){g.fillStyle='#3a3630';g.font=type_(H*.36,650);g.textAlign='center';'54 60 70 80 100 120 160'.split(' ').forEach((t,i)=>g.fillText(t,W*(.07+.143*i),H*.42));g.fillRect(W*.02,H*.56,W*.96,H*.05);for(let i=0;i<30;i++)g.fillRect(W*(.03+.0325*i),H*.61,1.5,H*(i%5?.12:.22));g.fillStyle='#c8452f';g.fillRect(W*.43,H*.08,Math.max(2,W*.012),H*.86)}else{g.fillStyle='#8fe3b4';g.font=type_(H*.80,650);g.textAlign='right';g.textBaseline='middle';g.fillText('98.9',W*.70,H*.55);g.font=type_(H*.36,650);g.textAlign='left';g.fillText('FM',W*.76,H*.36);g.fillText('ST',W*.76,H*.74)}},am?w*.52:w*.36,am?.022:.017,x-(am?0:w*.17),y+h*.19,f-.0008,{lit:true,key:'radio'+kind});
      if(am){for(const s of[1,-1]){this.knob(x+s*w*.38,y+h*.02,.0125,this.c.steel,s*30,f,.022);this.hoop(this.c.black,.0125,.003,.003,x+s*w*.38,y+h*.02,f-.001,14)}for(let i=0;i<5;i++)this.box(this.c.steel,w*.088,.010,.012,x+(i-2)*w*.104,y-h*.24,f-.005,.002)}
      else{for(const s of[1,-1])this.knob(x+s*w*.435,y+h*.16,.0085,this.c.trim,s*20,f,.013);for(let i=0;i<6;i++)this.box(this.c.trim,w*.066,.0075,.004,x+w*(.33-.082*i),y-h*.33,f-.001,.001);if(kind==='tape'){this.box(this.c.trim,w*.56,h*.27,.003,x+w*.02,y-h*.07,f-.0006,.001);this.box(this.c.black,w*.50,h*.15,.002,x+w*.02,y-h*.07,f-.0024,.0005)}else this.box(this.m.iron,w*.62,.0028,.003,x,y-h*.05,f-.001,.0005)}})}
  glovebox(x,y,w,h,M=this.c.dash,z=0,lock=true){return this.fine(()=>{this.plate(this.c.black,w+.006,h+.006,.002,x,y,z-.0006,.010,.0005);this.plate(M,w,h,.012,x,y,z-.003,.009,.003);if(lock){this.disc(this.c.steel,.0095,.008,x,y+h*.32,z-.011,10);this.box(this.c.black,.0018,.009,.001,x,y+h*.32,z-.0155,.0004)}})}
  /* a hood over the dials, so the sun stays off them. x: its middle. w, h, d: how big. y: where it sits. Then the dials go on this.face */
  hood(x,w,h,d,M=this.c.pad,o={}){const{b,z,s}=this,X=x*s,y0=o.y??0,t=o.t??.012,z0=o.z??-.10,lean=o.lean??.05,back=z0+d,row=(k,y,q)=>[X+k*w/2,b+y0+y,z+q];
    const over=[[-1,-.02,0],[-1+lean*.5,h*.72,0],[-1+lean*1.6,h,0],[-.4,h+.004,0],[.4,h+.004,0],[1-lean*1.6,h,0],[1-lean*.5,h*.72,0],[1,-.02,0]],L=q=>over.map(([k,y])=>row(k,y,q)),I=q=>over.map(([k,y])=>row(k*(1-t*2/w),y-(y>0?t:0),q));
    // the top falls off toward the glass, so it doesn't come through it
    const fall=(l,k)=>l.map(p=>[p[0]*1,b+y0+(p[1]-b-y0)*k-(1-k)*.0,p[2]]);this.skin(M,[I(z0+.045),I(z0+.004),L(z0),L(z0+.012),L(z0+d*.45),fall(L(back),o.fall??.35)]);return this}
  // the shelf a dial sits in: a dark plate, a little way back in there
  well(x,y0,y1,w,z0,z1,f,M=this.c.black){return this.face(x,[z1,y1],[z0,y0],()=>{this.plate(M,w,Math.hypot(y1-y0,z1-z0),.006,0,0,.003,.010);f.call(this)})}
}

/* ---------- what the dials say ---------- */
const Dials={
  // the numbers come from Cabin.now, already worked out. max: the top of the dial
  of(C,what,o={}){const P=C.P,u=P.units?.[0],E=C.o.engine,top=(v,l)=>l.find(q=>q>=v)??l.at(-1),q={
      speed:()=>{const m=o.max||top(C.fast()*1.12,[30,40,60,85,100,120]);return{t:'MPH',max:m,big:m>60?20:10,small:m>60?10:5,read:n=>n.mph/m}},
      rpm:()=>{const m=o.max||top(E.redline*1.12/1000,[4,5,6,7,8,10,12,16]);return{t:'RPM x1000',max:m,big:m>8?2:1,small:.5,red:[E.redline/1000,m],read:n=>n.rpm/1000/m,ease:.05}},
      fuel:()=>({t:'FUEL',ends:['E','F'],half:'½',read:n=>n.fuel,red:[0,.12],ease:.9}),charge:()=>({t:'CHARGE',ends:['0','100'],half:'50',read:n=>n.fuel,red:[0,.12],ease:.9}),
      temp:()=>({t:'TEMP',ends:['C','H'],read:n=>n.hot,red:[.84,1],ease:.7}),oil:()=>({t:'OIL',ends:['0','80'],half:'40',read:n=>n.oil,red:[0,.12],ease:.25}),
      volts:()=>({t:'VOLTS',ends:['8','18'],half:'13',read:n=>n.volts,ease:.35}),amps:()=>({t:'AMPS',ends:['−60','+60'],half:'0',read:n=>n.amps,ease:.3}),
      boost:()=>{const m=o.max||top(Math.max(14,...(u?.curve||[]).map(q=>q[2]||0))*1.12,[15,20,30,40,60]);return{t:'BOOST PSI',max:m,big:m/(m>20?4:3),small:m/(m>20?8:6),read:n=>n.psi/m,ease:.06}},vac:()=>({t:'VACUUM',ends:['0','30'],half:'15',read:n=>n.vac,ease:.12}),
      egt:()=>({t:'EGT x100',max:16,big:4,small:2,red:[12.5,16],read:n=>n.egt,ease:1.3}),press:()=>({t:'PSI x1000',max:6,big:1,small:.5,red:[5,6],read:n=>n.load*.62+.22,ease:.12}),
      power:()=>({t:'kW',max:o.max||top(E.hp*.7457*1.05,[100,200,300,400,600,800,1200,2400]),of:4,read:n=>n.load,ease:.07}),air:()=>({t:'AIR PSI',max:150,big:50,small:25,read:()=>.78,red:[0,.0]}),hours:()=>({t:'HOURS',odo:1})}[what]();return{what,a0:o.a0??(q.ends?-52:-135),a1:o.a1??(q.ends?52:135),...q,...(o.t?{t:o.t}:{}),...(o.ends?{ends:o.ends,half:o.half??q.half}:{})}},
  /* one face. S: how this truck's look. face, ink, zone: colors. num: how big the numbers are. ring: a line around the edge */
  face(g,w,q,S){const c=w/2,R=c*.97,ink=S.ink||'#e9dfca',at=(a,r)=>[c+Math.sin(a*DEG)*r,c-Math.cos(a*DEG)*r],small=!!q.ends;g.fillStyle=S.face||'#16191b';g.fillRect(-1,-1,w+2,w+2);g.lineCap='butt';
    const tick=(a,r0,r1,l,s=ink)=>{g.strokeStyle=s;g.lineWidth=l;g.beginPath();g.moveTo(...at(a,r0));g.lineTo(...at(a,r1));g.stroke()},arc=(k0,k1,col,r=.90,l=.07)=>{g.strokeStyle=col;g.lineWidth=R*l;g.beginPath();g.arc(c,small?c+0:c,R*r,(lerp(q.a0,q.a1,k0)-90)*DEG,(lerp(q.a0,q.a1,k1)-90)*DEG);g.stroke()};
    if(S.ring){g.strokeStyle=S.ring;g.lineWidth=R*.03;g.beginPath();g.arc(c,c,R*.95,0,TAU);g.stroke()}if(q.red&&q.red[1]>q.red[0]){const m=q.max||1;arc(q.red[0]/m,q.red[1]/m,S.zone||'#c8452f',.88,.085)}
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';const num=S.num||1;
    if(q.max&&!q.of){const n=Math.round(q.max/q.small);for(let i=0;i<=n;i++){const v=i*q.small,big=Math.abs(v/q.big-Math.round(v/q.big))<1e-6,a=lerp(q.a0,q.a1,v/q.max);tick(a,R*(big?.74:.82),R*.93,R*(big?.050:.026));if(big){const[x,y]=at(a,R*.54);g.font=type_(R*.27*num,650);g.fillText(String(+(+v).toFixed(1)),x,y+R*.015)}}if(q.small<q.big&&q.max/q.small<14)for(let i=0;i<n*2;i++)tick(lerp(q.a0,q.a1,(i+.5)/(n*2)),R*.87,R*.93,R*.016)}
    else if(q.of){for(let i=0;i<=q.of*2;i++){const a=lerp(q.a0,q.a1,i/q.of/2),big=!(i%2);tick(a,R*(big?.74:.83),R*.93,R*(big?.05:.026));if(big){const[x,y]=at(a,R*.53);g.font=type_(R*.24*num,650);g.fillText(String(q.max*i/q.of/2),x,y)}}}
    else if(q.ends){for(let i=0;i<=8;i++){const big=!(i%4);tick(lerp(q.a0,q.a1,i/8),R*(big?.60:.72),R*.90,R*(big?.075:.036))}g.font=type_(R*.40*num,700);const[x0,y0]=at(q.a0-9,R*.56),[x1,y1]=at(q.a1+9,R*.56);g.fillText(q.ends[0],x0-(q.ends[0].length>1?-R*.10:0),y0+R*.24);g.fillText(q.ends[1],x1-(q.ends[1].length>1?R*.10:0),y1+R*.24)}
    if(q.odo){g.font=type_(R*.30,650);g.fillStyle='#0c0e0f';g.fillRect(c-R*.62,c-R*.17,R*1.24,R*.36);g.fillStyle=ink;g.fillText('0 4 1 7 2',c,c+R*.03)}
    g.fillStyle=ink;g.font=type_(R*(small?.30:.165)*(S.word||1),650);g.fillText(q.t,c,c+R*(small?.66:q.odo?-.45:.60));
    if(q.what==='speed'&&!S.plain){g.fillStyle='#0c0e0f';g.fillRect(c-R*.31,c+R*.26,R*.62,R*.17);g.fillStyle=ink;g.font=type_(R*.155,600);g.fillText(S.miles||'184062',c,c+R*.352)}}
};

/* ---------- what's going on ----------
   Read once a frame and handed to everything that moves */
Object.assign(Cabin.prototype,{
  // as fast as it'd go flat out in top gear
  fast(){const P=this.P,u=P.units?.[0],a=P.axles.find(q=>q.driven);if(!u||!a)return 60;const G=(u.gears?.at(-1)||1)*Math.min(...u.cases)*(a.gear||4);return clamp(u.wR/G*(P.lanes?.drive??a.wheel.R)*2.237,12,120)},
  now(s,dt){const n=this.n??={mph:0,rpm:0,fuel:1,hot:.45,oil:0,volts:.6,amps:.5,psi:0,vac:.6,egt:0,load:0,lx:0,lz:0},c=s.ch,R=c.R,u=s.units[0],h=Hands.ctl,run=!s.dead&&!u?.off;n.s=s;n.u=u;n.c=h;n.dt=dt;n.t=(n.t||0)+dt;n.run=run;
    n.mph=Math.abs(c.v[0]*R[2]+c.v[1]*R[5]+c.v[2]*R[8])*2.237;n.rpm=u?Math.abs(u.we)*9.549:0;const k=u?clamp(u.we/u.u.wR,0,1.2):0,th=run?h.throttle||0:0;n.fuel=s.had<Infinity?clamp(1-s.burn/s.had,0,1):1;const boil=s.P.rad?.boil||121;n.hot=clamp((s.temp-45)/(boil-45)*.88,0,1.05);n.boil=!!s.boil||s.temp>boil-4;
    n.oil=run?.24+.46*Math.min(1,k*1.7)-.08*clamp((s.temp-95)/25,0,1):0;const pull=(s.winch.on&&h.reel?.16:0)+(this.v.U.lit.value?.02:0);n.volts=run?.62-pull:.40-pull;n.amps=run?.54-pull*1.6:.44-pull;/* one from the store doesn't keep track of its boost, so go by your foot and how fast it's turning */if(!u)n.psi=0;else if(u.u.lag)n.psi=u.psi;else if(u.u.curve)n.psi=(u.full||0)*th;else{const want=this.o.engine.turbo?14*th*smooth(.22,.62,k):0;n.psi+=(want-n.psi)*(1-Math.exp(-dt/(want>n.psi?.75:.18)))}n.vac=run?clamp(.70-.66*th+.1*k,0,1):0;
    n.load=u?clamp(Math.abs(u.T||0)*u.we/(u.u.Pmax||1),0,1.05):0;/* the more fuel there is for the air, the hotter it is coming out */n.egt=run?clamp(.20+.62*n.load+.12*k+(u?.u.lungs?.D?.30*clamp((u.rich-.6)/.7,0,1)*n.load:0),0,1):.08;n.gas=th;n.brake=h.brake||0;n.clutch=u&&!u.u.fluid&&!u.u.servo&&(u.shiftT>0||u.neutral)?1:0;n.low=u?.range||0;n.two=!!s.two;n.lit=!!this.v.U.lit.value;n.rock=!!this.v.U.rock.value;n.cutting=h.cut||0;n.park=!!h.park;n.talk=!!(typeof Voice!=='undefined'&&Voice.now?.s);
    // which way is down, as it feels from the seat. Whatever hangs in here hangs that way
    const g=9.81,ax=n.vx!=null?(c.v[0]-n.vx)/Math.max(dt,.004):0,ay=n.vx!=null?(c.v[1]-n.vy)/Math.max(dt,.004):0,az=n.vx!=null?(c.v[2]-n.vz)/Math.max(dt,.004):0;n.vx=c.v[0];n.vy=c.v[1];n.vz=c.v[2];const D=[-clamp(ax,-20,20)*.6,-g-clamp(ay,-8,20)*.5,-clamp(az,-20,20)*.6],lx=R[0]*D[0]+R[3]*D[1]+R[6]*D[2],ly=R[1]*D[0]+R[4]*D[1]+R[7]*D[2],lz=R[2]*D[0]+R[5]*D[1]+R[8]*D[2];
    n.roll=Math.atan2(R[1]*-1,R[4]);n.pitch=Math.asin(clamp(R[7],-1,1));{const w=62,q=2.2,sx=Math.atan2(lx,-ly),sz=Math.atan2(lz,-ly);let e=Math.min(dt,.05)/4;for(let i=0;i<4;i++){n.wx=(n.wx||0)+(w*(sx-n.lx)-q*(n.wx||0))*e;n.lx+=n.wx*e;n.wz=(n.wz||0)+(w*(sz-n.lz)-q*(n.wz||0))*e;n.lz+=n.wz*e}n.lx=clamp(n.lx,-1.5,1.5);n.lz=clamp(n.lz,-1.5,1.5)}
    return n}
});
const LOCKED_=(n,front)=>n.s.axles.some(a=>a.a.diff==='selectable'&&a.locked&&(a.a.z>0)===front);

/* ---------- on the truck ---------- */
Object.assign(RigView.prototype,{
  /* each body says where its dash and seats go, and the cab gets put in once the rest of it's there */
  wheelAndDash(z,y,top){this.den={...this.den,z,y,top,f:this.fy??y,x:this.sx??this.W*.44}},
  furnish(){if(this.den?.top==null)return;const k=this.cabKind=CABS[Cabin.kind(this.o)]?Cabin.kind(this.o):'cherokee',A=CABS[k];if(A.rhd&&this.den.x>0){this.den.x*=-1;this.sx=-(this.sx??this.W*.44)}const C=new Cabin(this,false);A.make.call(C,C);this.eye=C.eye_();this.nod=A.nod??.10},
  /* sit down in it, or get out */
  sit(on){this.seated=on;this.driver?.sit(on);if(!this.den||this.riding||!this.room_)return;const all=on||!!CABS[this.cabKind].open;if(all&&!this.inn){const C=this.inn=new Cabin(this,true);CABS[this.cabKind].make.call(C,C);C.finish()}if(this.inn)this.inn.o_.visible=all;this.room_.visible=!all;if(this.smoked)this.smoked.material=on?this.m.smoke??=new T.MeshStandardMaterial({color:'#20282c',roughness:.2,transparent:true,opacity:.40,side:T.DoubleSide,flatShading:true,depthWrite:false,envMapIntensity:.6}):this.skin}
});
Object.assign(Cabin.prototype,{
  // where your eyes are
  eye_(){const A=CABS[this.v.cabKind],[up=.33,back=.80]=A.eye||[];return[this.x,Math.min(this.b+up,this.yt-(A.head??.16)),this.z-back]},
  finish(){const v=this.v,g=this.o_=new T.Group();
    // the walls count for the shade in the corners, even though they're drawn with the truck
    const occ=[],G=this.g,w=v.W-.05,q=(...p)=>occ.push(Object.assign(tri3([...p[0],...p[1],...p[2],...p[0],...p[2],...p[3]]),{thin:1})),z1=G?G.zw0:this.z+.12,z0=G?Math.max(G.zr0,this.z-2.2):this.z-1.4,f=this.f;q([-w,f,z1],[w,f,z1],[w,f,z0],[-w,f,z0]);if(this.o.body.doors!=='none')for(const s of[1,-1])q([s*w,f,z1],[s*w,this.b,z1],[s*w,this.b,z0],[s*w,f,z0]);if(G)q([-G.x1,v.yt-.05,G.zw1],[G.x1,v.yt-.05,G.zw1],[G.x1,v.yt-.05,G.zr1],[-G.x1,v.yt-.05,G.zr1]);for(const o of occ)o.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(18).fill(1),3));
    // some of it comes back off your shirt, onto the wheel and the front of the dash
    if(this.lights_)this.shines(this.x,this.b+.04,this.z-.66,this.lamp||'#ffe2b0',.034,null);const lit=this.lamplight();if(lit){this.K.shine=lit;this.bits.K.shine=g=>lit(g,this.bits.l)}this.K.nooks(.040,occ).fuse(g,v.skin,!v.roofed);for(const o of occ)o.dispose();this.bits.finish(this.moving=new T.Group(),v.skin);g.add(this.moving);
    const{map,sheets}=this.ink.finish();this.sheet=map;this.mats=sheets.map((q,i)=>{if(!q)return null;const m=new T.MeshStandardMaterial({map,roughness:.72,side:T.DoubleSide,envMapIntensity:.4,transparent:true,depthWrite:false});if(i){m.emissiveMap=map;m.emissive.set(this.lamp||'#ffe2b0');m.emissiveIntensity=0}const k=new T.Mesh(q,m);k.receiveShadow=true;k.renderOrder=1;g.add(k);return m});for(const q of this.glass_||[])g.add(q.mesh);v.body.add(g);return this},
  // from outside you can't tell if a needle moves every frame or every third one
  tick(s){if(!this.o_?.visible||!this.v.seated&&(this.nap=((this.nap||0)+1)%3))return;const dt=clamp(s.time-(this.t0??s.time),0,.05);this.t0=s.time;const n=this.now(s,Math.max(dt,.0001));this.bits.tick(n,dt);for(const q of this.glass_||[])q.draw(n);const m=this.mats?.[1];if(m){const k=n.lit?(this.bright??1.0):0;if(m.emissiveIntensity!==k)m.emissiveIntensity=k}},
  free(){this.sheet?.dispose();for(const m of this.mats||[])m?.dispose();for(const q of this.glass_||[]){q.map.dispose();q.mat.dispose()}},
  /* a screen that's really on. fn(g, w, h, now) draws it, but only when say(now) has changed */
  screen(x,y,w,h,what,z=0,px=1500){const c=this.c;this.plate(c.black,w+.018,h+.018,.010,x,y,z-.003,.008);if(!this.all)return this;this.shines(x,y,z-.02,'#a5dde0',w*h*.55);const[say,fn]=SCREENS[what],cv=document.createElement('canvas');cv.width=Math.round(w*px);cv.height=Math.round(h*px);const g=cv.getContext('2d'),map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const k=tri3([w/2,h/2,0,-w/2,h/2,0,-w/2,-h/2,0,w/2,h/2,0,-w/2,-h/2,0,w/2,-h/2,0]);k.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,1,1,0,0,0],2));k.applyMatrix4(this.M.at(-1).clone().multiply(new T.Matrix4().makeTranslation(x,y,z-.0088)));const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,color:'#d8d8d8'});(this.glass_??=[]).push({map,mat,mesh:new T.Mesh(k,mat),was:null,t:0,draw:n=>{const q=this.glass_.find(e=>e.map===map),s=say(n,this);if(s===q.was)return;q.was=s;fn(g,cv.width,cv.height,n,this);map.needsUpdate=true}});return this}
});

/* what's on the screens. First: what it's showing, boiled down to a string, so it only gets drawn again when that's different */
const SCREENS={
  // a battery truck: how full it is, how far that goes, and what's hot
  pack:[n=>[Math.round(n.fuel*100),Math.round(n.load*20),Math.round(n.hot*20),n.low].join(),(g,w,h,n,C)=>{g.fillStyle='#10181c';g.fillRect(0,0,w,h);const o=C.o,pc=Math.round(n.fuel*100),kw=Math.round(n.load*o.engine.hp*.7457);g.textBaseline='alphabetic';g.fillStyle='#8fd0d6';g.font=type_(h*.42,650);g.textAlign='left';g.fillText(pc,w*.06,h*.50);const x=w*.06+g.measureText(pc).width;g.font=type_(h*.18,600);g.fillText('%',x+w*.012,h*.50);
    // the truck from the side, with the pack in it filled up as far as it is
    g.fillStyle='#24343a';g.fillRect(w*.06,h*.60,w*.40,h*.13);g.fillStyle=pc<12?'#d8563f':'#8fd0d6';g.fillRect(w*.06+2,h*.60+2,(w*.40-4)*n.fuel,h*.13-4);g.fillStyle='#e5d7c1';g.font=type_(h*.125,600);g.fillText(`${Math.round(o.tank*n.fuel)} of ${Math.round(o.tank)} kWh`,w*.06,h*.90);
    const bar=(y,t,k,v,hot)=>{g.fillStyle='#a49a88';g.font=type_(h*.115,600);g.textAlign='left';g.fillText(t,w*.54,y);g.textAlign='right';g.fillStyle='#e5d7c1';g.fillText(v,w*.94,y);g.fillStyle='#24343a';g.fillRect(w*.54,y+h*.045,w*.40,h*.06);g.fillStyle=hot?'#e08a4a':'#8fd0d6';g.fillRect(w*.54,y+h*.045,w*.40*clamp(k,0,1),h*.06)};bar(h*.20,'Power',n.load,kw+' kW',n.load>.8);bar(h*.49,'Motor',n.hot,Math.round(90+n.hot*150)+'°',n.hot>.75);bar(h*.78,'Range',n.low?1:.35,n.low?'Low':'High',false)}],
  // what you'd want in front of you: how fast, how much it's making, which way it's leaned
  helm:[n=>[n.mph<10?n.mph.toFixed(1):Math.round(n.mph),Math.round(n.load*24),Math.round(n.roll*57.3/2),Math.round(n.pitch*57.3/2),n.boil,n.lit].join(),(g,w,h,n,C)=>{SCREENS.sky(g,w,h);g.textBaseline='alphabetic';g.fillStyle='#d9f3f4';g.font=type_(h*.62,650);g.textAlign='right';g.fillText(n.mph<10?n.mph.toFixed(1):Math.round(n.mph),w*.33,h*.66);g.font=type_(h*.15,600);g.fillStyle='#7fa8ad';g.fillText('MPH',w*.33,h*.88);
    // which way's up
    const x=w*.52,y=h*.50,r=h*.40;g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();g.translate(x,y);g.rotate(n.roll);const p=clamp(n.pitch*57.3/40,-1,1)*r;g.fillStyle='#24505a';g.fillRect(-r*2,-r*2+p,r*4,r*2);g.fillStyle='#4a3b2c';g.fillRect(-r*2,p,r*4,r*2);g.strokeStyle='#d9f3f4';g.lineWidth=h*.014;g.beginPath();g.moveTo(-r*2,p);g.lineTo(r*2,p);for(const k of[-20,-10,10,20]){const q=p-k/40*r;g.moveTo(-r*.22,q);g.lineTo(r*.22,q)}g.stroke();g.restore();g.strokeStyle='#ffb35c';g.lineWidth=h*.026;g.beginPath();g.moveTo(x-r*.62,y);g.lineTo(x-r*.24,y);g.moveTo(x+r*.24,y);g.lineTo(x+r*.62,y);g.stroke();g.strokeStyle='#3c565c';g.lineWidth=h*.02;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
    // how hard it's working
    const N=16,X=w*.70,W=w*.25;for(let i=0;i<N;i++){g.fillStyle=i/N<n.load?i>N*.8?'#e0713c':'#62cfd0':'#1d3036';g.fillRect(X+W*i/N,h*(.62-.38*(i+1)/N),W/N*.72,h*.38*(i+1)/N)}g.font=type_(h*.15,600);g.textAlign='left';g.fillStyle='#7fa8ad';g.fillText('LOAD',X,h*.82);g.textAlign='right';g.fillStyle='#d9f3f4';g.fillText(Math.round(n.load*100)+'%',X+W,h*.82)}],
  // the reactor. It's a ring, and it's either a good color or it isn't
  core:[n=>[Math.round(n.load*20),Math.round(n.hot*24),Math.round(n.t*4)%8,n.run].join(),(g,w,h,n)=>{SCREENS.sky(g,w,h);const x=w*.24,y=h*.50,r=h*.31,k=Math.round(n.t*4)%8;for(let i=0;i<8;i++){const a=i/8*TAU+.1;g.strokeStyle=n.boil?'#e0503c':i===k||i===(k+4)%8?'#c9fbff':'#3aa7b4';g.lineWidth=h*(.075+.05*n.load);g.beginPath();g.arc(x,y,r,a,a+TAU/8*.78);g.stroke()}g.fillStyle='#d9f3f4';g.font=type_(h*.20,700);g.textAlign='center';g.textBaseline='middle';g.fillText((6+12.8*n.load).toFixed(1),x,y-h*.02);g.font=type_(h*.10,600);g.fillStyle='#7fa8ad';g.fillText('MW',x,y+h*.13);
    const row=(i,t,v,q,hot)=>{const Y=h*(.20+.225*i);g.textAlign='left';g.fillStyle='#7fa8ad';g.font=type_(h*.115,600);g.fillText(t,w*.48,Y);g.textAlign='right';g.fillStyle=hot?'#ff9a5c':'#d9f3f4';g.fillText(v,w*.95,Y);g.fillStyle='#1d3036';g.fillRect(w*.48,Y+h*.075,w*.47,h*.040);g.fillStyle=hot?'#e0713c':'#62cfd0';g.fillRect(w*.48,Y+h*.075,w*.47*clamp(q,0,1),h*.040)};row(0,'CORE',Math.round(98+22*n.load)+' MK',.6+.3*n.load);row(1,'COOLANT',Math.round(90+n.hot*160)+'°',n.hot,n.hot>.8);row(2,'PUMPS',(1.9+3.4*n.load).toFixed(1)+' ksi',.25+.7*n.load);row(3,'FIELD',n.run?'HOLDING':'DOWN',n.run?1:0,!n.run)}],
  // where every wheel is, from above
  struts:[n=>n.s.axles.map(a=>a.sp.map(p=>Math.round((p.s||0)*50)).join()).join(';')+Math.round(n.roll*30)+n.s.wheels.map(q=>q.air>.1?1:0).join(''),(g,w,h,n)=>{SCREENS.sky(g,w,h);const A=n.s.axles,N=A.length,x0=w*.12,x1=w*.88;g.fillStyle='#22373d';g.fillRect(x0-w*.04,h*.39,x1-x0+w*.08,h*.17);A.forEach((a,i)=>{const x=lerp(x1,x0,N>1?i/(N-1):.5),W=Math.min(w*.10,(x1-x0)/N*.62);a.w.forEach((q,j)=>{const up=q.side<0,p=a.sp[j]||a.sp[0],k=clamp(.5+(p?.s||0)/((p?.up||.1)+(p?.down||.1)),0,1),y=up?h*.10:h*.63,H=h*.27;g.fillStyle='#1d3036';g.fillRect(x-W/2,y,W,H);g.fillStyle=q.air>.1?'#e0713c':k>.92||k<.08?'#ffb35c':'#62cfd0';g.fillRect(x-W/2,y+H*(1-k),W,Math.max(2,H*k))})});g.fillStyle='#7fa8ad';g.font=type_(h*.105,600);g.textAlign='center';g.textBaseline='middle';g.fillText('STRUTS',w*.5,h*.475)}],
  sky(g,w,h){g.fillStyle='#0c1417';g.fillRect(0,0,w,h);g.fillStyle='#132126';for(let i=1;i<6;i++)g.fillRect(0,h*i/6,w,1)},
  // what gear it's in
  gear:[n=>{const u=n.u;return!u?'':u.reverse?'R':u.neutral?'N':u.u.gears.length<2?'D':'D '+u.gear},(g,w,h,n)=>{const u=n.u;g.fillStyle='#120c08';g.fillRect(0,0,w,h);g.fillStyle='#ff8a3c';g.font=type_(h*.86,700);g.textAlign='center';g.textBaseline='middle';g.fillText(!u?'--':u.reverse?'R':u.neutral?'N':u.u.gears.length<2?'D':'D '+u.gear,w/2,h*.55)}],
};
