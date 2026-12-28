/* The page's half of dev/pipes.mjs. Builds an engine, remembers what drew every piece of it, and goes over the pipes: does one run through something solid or through another pipe,
   does it kink, does it stop short of what it's for, is anything floating, does one hang in front of the cut */
const Pipes={};{const Q=Pipes,stack=[],A=Plumb,add=Kit.prototype.add;let view,list=null,mine=null,gl=null,was='';
Kit.prototype.add=function(m,g,...at){add.call(this,m,g,...at);if(list&&mine&&this===mine.K)list.push({g,by:stack.slice(),m});return this};
for(const k of Object.getOwnPropertyNames(Cutaway.prototype)){const f=Cutaway.prototype[k];if(k==='constructor'||typeof f!=='function')continue;
  Cutaway.prototype[k]=function(...a){if(!list)return f.apply(this,a);mine=this;if(k==='strut')Q.struts.push(a);stack.push(k);const n=list.length;try{return f.apply(this,a)}finally{stack.pop();if(k==='tube')for(let i=n;i<list.length;i++)list[i].pipe=this.pipes[this.pipes.length-1]}}}
Q.build=d=>{view?.free();list=[];Q.struts=[];stack.length=0;mine=null;try{view=new Cutaway(typeof d==='string'?Forge.from({name:d,mods:[]}):d)}finally{Q.parts=list;list=null}Q.view=view;return view};

// the space around an engine, in boxes: small ones to see what touches what, bigger ones to find the metal near a pipe
const X0=-.8,Y0=-.85,Z0=-2.3,V=.006,NX=267,NY=317,NZ=535,one=new Int16Array(NX*NY*NZ),two=new Int16Array(NX*NY*NZ),C=.03,MX=54,MY=64,MZ=107;let used=[];
const small=(x,y,z)=>{const i=Math.floor((x-X0)/V),j=Math.floor((y-Y0)/V),k=Math.floor((z-Z0)/V);return i<1||j<1||k<1||i>=NX-1||j>=NY-1||k>=NZ-1?-1:i+NX*(j+NY*k)};
// how far a point is from a triangle
const reach=(px,py,pz,a,i)=>{const ax=a[i],ay=a[i+1],az=a[i+2],ux=a[i+3]-ax,uy=a[i+4]-ay,uz=a[i+5]-az,vx=a[i+6]-ax,vy=a[i+7]-ay,vz=a[i+8]-az,to=(s,t)=>Math.hypot(px-ax-ux*s-vx*t,py-ay-uy*s-vy*t,pz-az-uz*s-vz*t),wx=px-ax,wy=py-ay,wz=pz-az,d1=ux*wx+uy*wy+uz*wz,d2=vx*wx+vy*wy+vz*wz;if(d1<=0&&d2<=0)return to(0,0);
  const bx=wx-ux,by=wy-uy,bz=wz-uz,d3=ux*bx+uy*by+uz*bz,d4=vx*bx+vy*by+vz*bz;if(d3>=0&&d4<=d3)return to(1,0);const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return to(d1/(d1-d3),0);
  const cx=wx-vx,cy=wy-vy,cz=wz-vz,d5=ux*cx+uy*cy+uz*cz,d6=vx*cx+vy*cy+vz*cz;if(d6>=0&&d5<=d6)return to(0,1);const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return to(0,d2/(d2-d6));
  const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));return to(1-w,w)}const k=1/(va+vb+vc);return to(vb*k,vc*k)};
// what a pipe is allowed to be up against along its whole length: what it bolts to, and what's wrapped round it
const TRIM=new Set(['band','plate','joint','scorch','lay','pads']),FINE=[[/head pipe|branch|crossover/,/hang/],[/tail|link|head pipe/,/muffler/],[/port/,/cooler/],[/turbine|compressor|drain|oil feed|up pipe/,/turbo|squeezer/],[/stub|charge/,/bonnet|charge$/],[/supply|feed/,/filter/],[/line|jumper|highline|feed|crossover/,/squirt/],[/rail/,/squirt/],[/runner/,/chest|squirters$/],[/elbow|filter|cap/,/coneFilter|mouthful/],[/compressor/,/belt/],[/feed/,/carbs/],[/strut/,/strut$|cooler|squeezer/]];

/* everything about one engine that's wrong. What by the size of it: millimetres deep, or how many of its own radiuses a kink turns on */
Q.check=d=>{const v=Q.build(d),out=[],say=(what,a,b,at,by)=>out.push({what,a,b,at:at.map(x=>+x.toFixed(3)),by:+(by*1000).toFixed(1)});
  const pipes=v.pipes.map((p,i)=>{const S=A.along(p.P),L=S[S.length-1],pts=[],n=Math.max(2,Math.ceil(L/.006)),raw=p.raw??p.r;let j=1;
    for(let q=0;q<=n;q++){const s=L*q/n;while(j<S.length-1&&S[j]<s)j++;const t=(s-S[j-1])/((S[j]-S[j-1])||1);pts.push({p:A.mid(p.P[j-1],p.P[j],t),s,r:Array.isArray(raw)?lerp(raw[j-1],raw[j],t):typeof raw==='number'?raw:raw(s/L,s)})}
    return{...p,i,L,S,pts,box:pts.reduce((b,q)=>b.map((x,k)=>k<3?Math.min(x,q.p[k]-q.r):Math.max(x,q.p[k-3]+q.r)),[9,9,9,-9,-9,-9])}});
  for(const p of pipes)if(!p.pts.every(q=>q.p.every(Number.isFinite)&&Number.isFinite(q.r))){say('not a number',p.name,'',[0,0,0],0);return out}

  // a bend tighter than the pipe is fat: how far it turns over about its own width
  for(const p of pipes){if(/turbine|compressor/.test(p.name)||p.L<.02)continue;let worst=null;const dir=s=>{let j=1;while(j<p.S.length-1&&p.S[j]<s)j++;return A.unit(A.less(p.P[j],p.P[j-1]))};for(const o of p.pts){const w=o.r*1.1,a=Math.max(0,o.s-w),b=Math.min(p.L,o.s+w),q=Math.acos(clamp(A.dot(dir(a),dir(b)),-1,1));if(q<.3)continue;const f=(b-a)/q/o.r;if(f<1.12&&(!worst||f<worst.f))worst={f,at:o.p}}if(worst)say('kink',p.name,'',worst.at,worst.f/1000)}

  // one pipe through another. Where one ends on the other, or carries on from it, is a joint and not a hit
  const CAST=/^(log|arm|neck|outlet|boss)\d*$/,dir=(p,i)=>A.unit(A.less(p.pts[Math.min(i+1,p.pts.length-1)].p,p.pts[Math.max(i-1,0)].p)),
    near=(o,x)=>{let m=9;for(const y of x.pts)m=Math.min(m,A.far(A.less(o,y.p))-y.r);return m},
    // how far inside q a point is. Past the end of it is outside
    inside=(o,q)=>{let m=9,k=0;q.pts.forEach((y,i)=>{const f=A.far(A.less(o,y.p));if(f<m){m=f;k=i}});const t=dir(q,k),x=A.dot(A.less(o,q.pts[k].p),t);if(k===0&&x<-.001||k===q.pts.length-1&&x>.001)return-1;return q.pts[k].r-Math.sqrt(Math.max(0,m*m-x*x))};
  const hit=(p,q)=>{for(let k=0;k<3;k++)if(p.box[k]>q.box[k+3]||q.box[k]>p.box[k+3])return null;if(p.group===q.group&&CAST.test(p.name)&&CAST.test(q.name))return null;const ends=[];for(const[a,b]of[[p,q],[q,p]])for(const e of[0,a.pts.length-1]){if(near(a.pts[e].p,b)<.004)ends.push(a.pts[e].p);for(const f of[0,b.pts.length-1]){const g=A.less(b.pts[f].p,a.pts[e].p),l=A.far(g);if(l<Math.max(.06,p.r+q.r)&&(l<p.r+q.r||Math.abs(A.dot(A.unit(g),dir(a,e)))>.97)&&Math.abs(A.dot(dir(a,e),dir(b,f)))>.94)ends.push(a.pts[e].p,b.pts[f].p)}}const keep=2.1*(p.r+q.r)+.006;let worst=null;
    const skip=o=>ends.some(e=>A.far(A.less(o,e))<keep);for(const[a,b]of[[p,q],[q,p]])a.pts.forEach((o,i)=>{if(near(o.p,b)>=o.r-.0022||skip(o.p))return;const[X,Y]=A.square(dir(a,i));for(let j=0;j<12;j++){const g=j/12*TAU,f=inside(A.plus(A.plus(o.p,X,Math.cos(g)*o.r),Y,Math.sin(g)*o.r),b);if(f>.0022&&(!worst||f>worst.by))worst={by:f,at:o.p}}});return worst};
  for(let i=0;i<pipes.length;i++)for(let j=i+1;j<pipes.length;j++){const p=pipes[i],q=pipes[j];if(p.name===q.name&&/turbine|compressor/.test(p.name))continue;const h=hit(p,q);if(h)say('through a pipe',p.name,q.name,h.at,h.by)}

  // pipes through metal, and the brackets that hold them. First, which boxes has one got anything to do with, and what metal is in them
  const solid=[...pipes,...Q.struts.map(([,a,b,w,h])=>{const L=A.far(A.less(b,a)),n=Math.max(2,Math.ceil(L/.006)),r=Math.min(w,h)/2;return{name:'strut',r,L,pts:Array.from({length:n+1},(_,i)=>({p:A.mid(a,b,i/n),s:L*i/n,r}))}})];
  const G=new Array(MX*MY*MZ),cell=(v,o)=>Math.floor((v-o)/C),parts=[];
  for(const p of solid)for(const o of p.pts){const R=o.r;for(let z=cell(o.p[2]-R,Z0);z<=cell(o.p[2]+R,Z0);z++)for(let y=cell(o.p[1]-R,Y0);y<=cell(o.p[1]+R,Y0);y++)for(let x=cell(o.p[0]-R,X0);x<=cell(o.p[0]+R,X0);x++)G[x+MX*(y+MY*z)]??=[]}
  Q.parts.forEach((o,n)=>{if(o.pipe||o.by.some(k=>TRIM.has(k)))return;const a=o.g.attributes.position.array;parts[n]={a,by:o.by.filter(k=>k!=='breathing'&&k!=='out'&&k!=='build').join('.')||'build'};
    for(let i=0;i<a.length;i+=9){const x0=cell(Math.min(a[i],a[i+3],a[i+6]),X0),x1=cell(Math.max(a[i],a[i+3],a[i+6]),X0),y0=cell(Math.min(a[i+1],a[i+4],a[i+7]),Y0),y1=cell(Math.max(a[i+1],a[i+4],a[i+7]),Y0),z0=cell(Math.min(a[i+2],a[i+5],a[i+8]),Z0),z1=cell(Math.max(a[i+2],a[i+5],a[i+8]),Z0);for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)G[x+MX*(y+MY*z)]?.push(n,i)}});
  for(const p of solid){const worst=new Map();for(const o of p.pts){const e=Math.min(o.s,p.L-o.s);if(e<o.r*1.25+(o.r<.008?.026:.012))continue;const R=o.r-Math.max(Math.min(.0022,o.r*.35),o.r*.05),[x_,y_,z_]=o.p;if(R<=0)continue;for(let z=cell(z_-R,Z0);z<=cell(z_+R,Z0);z++)for(let y=cell(y_-R,Y0);y<=cell(y_+R,Y0);y++)for(let x=cell(x_-R,X0);x<=cell(x_+R,X0);x++){const l=G[x+MX*(y+MY*z)];if(l)for(let i=0;i<l.length;i+=2){const t=parts[l[i]],f=reach(x_,y_,z_,t.a,l[i+1]);if(f<R&&!(worst.get(t.by)?.by>=o.r-f))worst.set(t.by,{by:o.r-f,at:o.p})}}}
    for(const[by,w]of worst)if(!FINE.some(([a,b])=>a.test(p.name)&&b.test(by)))say('through',p.name,by,w.at,w.by)}

  // what's touching what: every piece is dropped into the small boxes, and two in the same box or next door are joined
  for(const c of used)one[c]=two[c]=0;used=[];const up=Q.parts.map((_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  Q.parts.forEach((o,n)=>{o.n=n;const a=o.g.attributes.position.array;for(let k=0;k<a.length;k+=9){const ux=a[k+3]-a[k],uy=a[k+4]-a[k+1],uz=a[k+5]-a[k+2],vx=a[k+6]-a[k],vy=a[k+7]-a[k+1],vz=a[k+8]-a[k+2],l=Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz),Math.hypot(ux-vx,uy-vy,uz-vz)),m=Math.max(1,Math.ceil(l/.0055));
    for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const s=i/m,t=j/m,c=small(a[k]+ux*s+vx*t,a[k+1]+uy*s+vy*t,a[k+2]+uz*s+vz*t);if(c<0)continue;if(!one[c]){one[c]=n+1;used.push(c)}else if(one[c]!==n+1){if(!two[c])two[c]=n+1;const x=top(n),y=top(one[c]-1);if(x!==y)up[x]=y}}}});
  for(const c of used)for(const dz of[0,NX*NY])for(const dy of[-NX,0,NX])for(const dx of[-1,0,1]){const t=one[c+dx+dy+dz];if(t){const x=top(t-1),y=top(one[c]-1);if(x!==y)up[x]=y}}
  // ends that stop short of anything
  for(const p of pipes)for(const e of[0,p.pts.length-1]){if(p.name==='tail'&&e)continue;const o=p.pts[e],own=new Set(Q.parts.filter(q=>q.pipe&&q.pipe.P===p.P).map(q=>q.n+1)),n=Math.ceil((o.r+.003)/V),c=small(...o.p);let ok=false;if(c>=0)for(let x=-n;x<=n&&!ok;x++)for(let y=-n;y<=n&&!ok;y++)for(let z=-n;z<=n;z++)if(x*x+y*y+z*z<=(n+.5)**2){const i=c+x+NX*(y+NY*z);if(one[i]&&!own.has(one[i])||two[i]&&!own.has(two[i])){ok=true;break}}if(!ok)say('stops short',p.name,e?'far end':'near end',o.p,0)}
  // anything with no way back to the block
  const home=top(0),lost=new Map();Q.parts.forEach((o,i)=>{if(!o.g.attributes.position.count)return;const t=top(i);if(t!==home)(lost.get(t)||lost.set(t,[]).get(t)).push(o)});for(const l of lost.values()){const o=l[0];o.g.computeBoundingSphere();say('floating',o.pipe?.name||o.by.slice(-2).join('.'),`${l.length} pieces`,o.g.boundingSphere.center.toArray(),0)}

  // the air going up into the sky and back down again
  for(const p of pipes)if(p.name==='charge'){const o=p.pts.reduce((a,q)=>q.p[1]>a.p[1]?q:a),h=o.p[1]-Math.max(v.plenum.top,...(v.comps||[]).map(u=>u.c[1]+u.R))-.25;if(h>0)say('goes way up',p.name,'',o.p,h)}

  // in front of the cut, or on the floor
  const Z=Math.max(...v.banks.map(B=>B.z)),w=Math.max(...v.banks.map(B=>v.d.layout==='F'?v.deck+B.lid:Math.max(v.hw,v.girth(B))));for(const p of pipes){const o=!p.cut&&p.pts.find(o=>o.p[2]+o.r>Z+.03&&Math.abs(o.p[0])-o.r<w*.9&&o.p[1]+o.r>v.low);if(o)say('in front of the cut',p.name,'',o.p,0);const u=p.pts.find(o=>o.p[1]-o.r<v.ground+.02);if(u)say('on the floor',p.name,'',u.p,0)}
  return out};

/* a picture of it, plain light, no perspective, so things can be measured by eye */
Q.setup=(w,h)=>{gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gl.setSize(w,h,false);gl.toneMapping=T.NoToneMapping;Q.W=w;Q.H=h};
Q.look=q=>{const k=JSON.stringify([q.d,q.turn]);if(k!==was){Q.build(q.d);was=k;view.turn(q.turn||0)}const v=view,sc=new T.Scene();sc.background=new T.Color('#c9d3da');sc.add(new T.HemisphereLight('#ffffff','#b9b2a6',2));for(const[c,i,...at]of[['#ffffff',2.4,3,5,4],['#dfe8ff',1,-4,-1,-3]]){const l=new T.DirectionalLight(c,i);l.position.set(...at);sc.add(l)}sc.add(v.root);
  const D={front:[0,0,1],back:[0,0,-1],left:[1,0,0],right:[-1,0,0],top:[0,1,.001],under:[0,-1,.001],f34:[.75,.35,1],f34l:[-.75,.35,1],r34:[.8,.35,-1],r34l:[-.8,.35,-1],low34:[.8,-.45,1],low34l:[-.8,-.45,1]}[q.v]||q.dir||[.75,.35,1],c=new T.Vector3(...(q.at||[0,(v.low+v.plenum.top)/2,(v.zf+v.zb)/2])),s=q.size||1.2,a=Q.W/Q.H,cam=new T.OrthographicCamera(-s*a/2,s*a/2,s/2,-s/2,.01,20);cam.position.copy(c).add(new T.Vector3(...D).normalize().multiplyScalar(5));if(q.v==='top'||q.v==='under')cam.up.set(0,0,-1);cam.lookAt(c);
  if(v.dots)v.dots.visible=!!q.air;gl.render(sc,cam);return gl.domElement.toDataURL('image/jpeg',.92).slice(23)}}
