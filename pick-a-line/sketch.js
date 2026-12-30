/* The drawing of a suspension: a small one for the cards, and a big one you can grab and move.
   It's the same parts list the physics builds, so what you draw is what you drive. Everything is in inches.
   side: from the driver's side, front of the rig to the left. behind: from the back. above: looking down, front to the left. */
"use strict";
const SVGNS='http://www.w3.org/2000/svg',sv=(t,a={},...k)=>{const e=document.createElementNS(SVGNS,t);for(const n in a)if(a[n]!=null)e.setAttribute(n,a[n]);e.append(...k.filter(Boolean));return e};

/* how each view flattens a point [out, up, in]. f: 1 for the front axle, where "in" is toward the right of the page */
const FLAT={side:(p,f)=>[f*p[2],-p[1]],behind:p=>[-p[0],-p[1]],above:(p,f)=>[f*p[2],p[0]]};
// and which numbers a finger moves when it drags a point there
const UNFLAT={side:(p,f,x,y)=>[p[0],-y,f*x],behind:(p,f,x,y)=>[-x,-y,p[2]],above:(p,f,x,y)=>[y,p[1],f*x]};

class Sketch{
  /* d: {parts, up, down}. o: {t track, R tire radius, W tire width, front} all in inches */
  constructor(d,o){Object.assign(this,o);this.d=d;this.view='side';this.sel=-1;this.pose=null;this.f=o.front?1:-1}
  /* the axle's pose: how far it's up, how far it's twisted, and where the bars took it from there */
  at(p,axle){if(!axle||!this.pose)return p;const{u,h,r}=this.pose,K=Linkage.prototype.put,s=this.f>0?-1:1,q=K([p[0]*IN,p[1]*IN,s*p[2]*IN],u,h,r);return[q[0]/IN,q[1]/IN,s*q[2]/IN]}
  xy(p,axle){return FLAT[this.view](this.at(p,axle),this.f)}

  /* ---------- the bits everything is drawn from ---------- */
  bar(A,a,B,b,w=1.7,c='bar'){const p=this.xy(A,a),q=this.xy(B,b);return sv('line',{x1:p[0].toFixed(2),y1:p[1].toFixed(2),x2:q[0].toFixed(2),y2:q[1].toFixed(2),class:c,'stroke-width':w})}
  dot(A,a,r=1.25,c='knob'){const p=this.xy(A,a);return sv('circle',{cx:p[0].toFixed(2),cy:p[1].toFixed(2),r,class:c})}
  link(A,a,B,b,w){return[this.bar(A,a,B,b,w),this.dot(A,a),this.dot(B,b)]}
  coil(A,B,kind){const p=this.xy(A,false),q=this.xy(B,true),dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,o=[];if(kind==='air'){for(const t of[.3,.5,.7])o.push(sv('ellipse',{cx:p[0]+dx*t,cy:p[1]+dy*t,rx:4.4,ry:L*.115,class:'bag',transform:`rotate(${(Math.atan2(-dx,dy)*57.3).toFixed(1)} ${p[0]+dx*t} ${p[1]+dy*t})`}));o.push(this.bar(A,false,B,true,1,'thin'));return o}
    if(kind==='hydro'){const m=.58,e=[p[0]+dx*m,p[1]+dy*m];return[sv('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],class:'thin','stroke-width':1.3}),sv('line',{x1:p[0],y1:p[1],x2:e[0],y2:e[1],class:'can','stroke-width':4.6})]}
    const n=7,w=3;let s=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;for(let i=0;i<n*2;i++){const t=.1+.8*(i+.5)/(n*2),k=i%2?w:-w;s+=`L${(p[0]+dx*t-uy*k).toFixed(1)} ${(p[1]+dy*t+ux*k).toFixed(1)}`}s+=`L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;o.push(this.bar(A,false,B,true,1,'thin'),sv('path',{d:s,class:'coil'}));return o}

  /* one part, both sides of it when there are two. Returns [what you see, the ends you can grab] */
  part(p){
    const g=[],h=[],V=this.view,one=V==='side',S=one?[1]:[1,-1],m=(q,s)=>[s*q[0],q[1],q[2]],ends=(k,axle)=>h.push({k,axle}),t=this.t;
    switch(p.part){
      case'link':for(const s of p.pair?S:[1])g.push(...this.link(m(p.frame,s),false,m(p.axle,s),true,p.axle[1]>3?1.5:1.9));ends('frame');ends('axle',true);break;
      case'track bar':g.push(...this.link(p.frame,false,p.axle,true));ends('frame');ends('axle',true);break;
      case'radius arm':for(const s of S)g.push(...this.link(m(p.frame,s),false,m(p.axle,s),true,3));ends('frame');ends('axle',true);break;
      case'watts':{const x=.34*t,z=-5,u=p.up;g.push(this.bar([0,u-5,z],true,[0,u+5,z],true,2.6),...this.link([x,u+4,z],false,[0,u+4,z],true),...this.link([-x,u-4,z],false,[0,u-4,z],true),this.dot([0,u,z],true,1.7));break}
      case'leaf':{const H=p.length/2,both=p.shackle==='both',sag=this.pose?this.pose.h/IN:0,z=p.pack==='double'?[0,-4.6]:[0],y0=p.over?3.4:-3.4;
        if(V==='behind'){for(const s of S)g.push(this.bar([s*p.at-1.6,y0,0],true,[s*p.at+1.6,y0,0],true,p.pack==='main'?1.4:4),this.bar([s*p.at,5,0],false,[s*p.at,9,0],false,1,'thin'));break}
        for(const s of S){const eye=e=>{const swings=both||p.shackle===(e>0?'in':'out'),k=swings?clamp(sag*(both?.17:.34)+.3,-3.4,3.4):0;return{swings,hang:[s*p.at,9.2,e*(H-.4)],eye:[s*p.at,swings?9.2-Math.sqrt(Math.max(1,30-k*k)):5.1,e*(H-.4+(swings?k:0))]}},a=eye(1),b=eye(-1);
          for(const dy of z){const A=this.xy(a.eye),B=this.xy(b.eye),C=this.xy([s*p.at,y0,0],true),d=V==='above'?0:-dy,mid=[2*C[0]-(A[0]+B[0])/2,2*(C[1]+d)-(A[1]+B[1]+2*d)/2];g.push(sv('path',{d:`M${A[0].toFixed(1)} ${(A[1]+d).toFixed(1)}Q${mid[0].toFixed(1)} ${mid[1].toFixed(1)} ${B[0].toFixed(1)} ${(B[1]+d).toFixed(1)}`,class:'leaf','stroke-width':p.pack==='main'?1.3:1.7}));
            if(p.pack!=='main'&&V==='side')for(const k of[.62,.34]){const q=e=>[lerp(C[0],e[0],k),lerp(C[1]+d,e[1]+d,k*k)+1.7*(1-k)+.9];const u=q(A),v=q(B);g.push(sv('path',{d:`M${u[0].toFixed(1)} ${u[1].toFixed(1)}Q${C[0].toFixed(1)} ${(C[1]+d+2.6).toFixed(1)} ${v[0].toFixed(1)} ${v[1].toFixed(1)}`,class:'leaf','stroke-width':1.3}))}}
          for(const e of[a,b])g.push(e.swings?this.bar(e.hang,false,e.eye,false,1.7,'bar'):null,this.dot(e.swings?e.hang:e.eye),e.swings?this.dot(e.eye,false,1):null);
          if(p.tied&&both){const T=(e,q)=>{const dz=e.eye[2]-e.hang[2],dy=e.eye[1]-e.hang[1],l=Math.hypot(dz,dy)||1;return[e.hang[0],e.hang[1]+dy/l*q,e.hang[2]+dz/l*q]},u=T(a,-3.2),v=T(b,3.4);g.push(this.bar(a.hang,false,u,false,1.5),this.bar(u,false,v,false,1,'thin'),this.dot(u,false,.9),this.dot(v,false,.9))}}break}
      case'spring':for(const s of S){const A=m(p.frame,s),B=m(p.axle,s);if(p.long){const G=Canti.lay([p.axle[1],p.axle[2]],Math.max(12,Canti.span(this.d)),p.lever,this.d.up,this.d.down),b=this.at(B,true),q=Canti.pose(G,[b[1],b[2]]),x=A=>s*(p.axle[0]+A),T=[x(-3),q[0],q[1]],K=[x(.5),q[2],q[3]],P=[x(-3),...G.P],P2=[x(.5),...G.P];g.push(...this.link(T,false,B,true,1.3),this.bar(P,false,T,false,2.4),this.bar(P,false,P2,false,2),this.bar(P2,false,K,false,2),this.dot(P,false,1.8));const pose=this.pose;this.pose=null;g.push(...this.coil([x(.5),...G.F],K,p.kind));this.pose=pose}
        else if(p.lever>1){const T=[A[0]+s*4,15.5+(this.pose?this.pose.h/IN*.8:0),A[2]],K=[A[0],20.5,A[2]+(this.pose?this.pose.h/IN*.6:0)],P=[A[0],15.5,A[2]];g.push(...this.link(T,false,B,true,1.3),this.bar(P,false,T,false,2),this.bar(P,false,K,false,2),this.dot(P,false,1.6));const q=this.at,k=this.pose;this.pose=null;g.push(...this.coil([A[0],19.5,A[2]+28],K,p.kind));this.pose=k;this.at=q}
        else if(p.kind==='torsion')g.push(this.bar([A[0]*.8,6,A[2]],false,[A[0]*.8,6,A[2]+37],false,2.2,'coil'),this.bar([A[0]*.8,6,A[2]],false,B,true,2));else g.push(...this.coil(A,B,p.kind))}if(!p.long)ends('frame');if(p.lever===1||!p.lever)ends('axle',true);break;
      case'traction bar':for(const s of p.pair?S:[1]){const T=m(p.tip,s),w=.2*t;if(p.pair)g.push(this.bar([T[0],2,0],true,T,true,1.8),this.bar([T[0],-2.6,0],true,T,true,1.8));else for(const q of[1,-1])g.push(this.bar([T[0]+q*w,V==='side'?q*1.6:0,0],true,T,true,1.8));
          if(p.mount==='slider')g.push(this.bar([T[0],T[1]+8,T[2]],false,[T[0],T[1]-8,T[2]],false,3.4,'can'));else if(p.mount==='rigid')g.push(sv('path',{d:(([x,y])=>`M${x-3} ${y-4}L${x+3} ${y-4}L${x} ${y}z`)(this.xy(T,true)),class:'plate'}));else g.push(this.bar([T[0],T[1]+5,T[2]],false,T,true,1.3),this.dot([T[0],T[1]+5,T[2]]));g.push(this.dot(T,true,1.5))}h.push({k:'tip',axle:true});break;
      case'pitch lock':{const z=22,c=this.pose?[this.pose.u[0]/IN,this.pose.h/IN]:[0,0];for(const y of[4.7,-2.4])g.push(this.bar([.1*t,y,0],true,[.1*t,y+c[1],z],false,1.5),this.dot([.1*t,y+c[1],z]),this.dot([.1*t,y,0],true));g.push(this.bar([.1*t,-3.4+c[1],z],false,[.1*t,6.2+c[1],z],false,2.8),this.bar([.1*t,6+c[1],z],false,[.1*t,14,z],false,1.2),this.dot([.1*t,14,z]));break}
      case'sway bar':for(const s of S)g.push(this.bar([s*.4*t,8,-8],false,[s*.4*t,8,3],false,1.4),this.bar([s*.4*t,8,3],false,[s*.38*t,1,1],true,1),this.dot([s*.38*t,1,1],true,.9));if(!one)g.push(this.bar([-.4*t,8,-8],false,[.4*t,8,-8],false,1.9));else g.push(this.dot([.4*t,8,-8],false,1.7));break;
      case'bump stop':for(const s of S)g.push(this.bar([s*.29*t,13,0],false,[s*.29*t,7.4,0],false,3.8,'can'));break;
      case'a-arms':for(const s of S){const x=s*p.pivot,o=s*(t/2-5);for(const[y,k]of[[p.lower,-5],[p.upper,6.7]])if(V==='behind')g.push(...this.link([x,y,0],false,[o,k,0],false,1.8));else for(const z of[8,-8])g.push(...this.link([x,y,z],false,[o,k,0],false,1.6))}break;
      case'swing arm':for(const s of S){const h0=[s*(t/2-4),0,0];for(const q of[p.a,p.b])g.push(this.bar(m(q,s),false,h0,false,2.6),this.dot(m(q,s),false,1.6))}h.push({k:'a'},{k:'b'});break}
    return[g.filter(Boolean),h]}

  /* what's there no matter what: ground, tires, frame, axle */
  ground(){const{R,W,t,f}=this,V=this.view,g=[],split=isSplit(this.d.parts);
    if(V==='above'){for(const s of[1,-1]){const c=this.xy([s*t/2,0,0],true);g.push(sv('rect',{x:c[0]-R,y:c[1]-W/2,width:R*2,height:W,rx:4,class:'tire'}));const a=this.xy([s*16,9,-60]),b=this.xy([s*16,9,75]);g.push(sv('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'rail','stroke-width':3}))}}
    else if(V==='behind'){for(const s of[1,-1]){const c=this.xy([s*t/2,0,0],true);g.push(sv('rect',{x:c[0]-W/2,y:c[1]-R,width:W,height:R*2,rx:4,class:'tire'}));g.push(sv('rect',{x:s*16-1.4,y:-13,width:2.8,height:5.4,class:'frame'}))}g.push(sv('line',{x1:-t/2-20,x2:t/2+20,y1:R,y2:R,class:'dirt'}))}
    else{const c=this.xy([t/2,0,0],true);g.push(sv('circle',{cx:c[0],cy:c[1],r:R,class:'tire'}));g.push(sv('rect',{x:-90,y:-13,width:180,height:3.6,class:'frame'}),sv('line',{x1:-90,x2:90,y1:R,y2:R,class:'dirt'}))}
    if(!split){const a=this.xy([t/2-3,0,0],true),b=this.xy([-t/2+3,0,0],true),d=this.xy([this.front?-.17*t:0,0,0],true);if(V!=='side')g.push(sv('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'tube','stroke-width':3.2}));else g.push(sv('circle',{cx:d[0],cy:d[1],r:2.6,class:'tubeend'}));const y=this.xy([this.front?-.17*t:0,0,5],true);g.push(sv('circle',{cx:d[0],cy:d[1],r:5.6,class:'diff'}),V==='behind'?null:sv('line',{x1:d[0],y1:d[1],x2:(y[0]-d[0])*1.9+d[0],y2:(y[1]-d[1])*1.9+d[1],class:'tube','stroke-width':3.4}))}
    return g.filter(Boolean)}
  box(tight){const{R,t}=this,V=this.view;if(V==='side'){let x0=-R-4,x1=R+4;for(const p of this.d.parts){const z=[p.frame?.[2],p.tip?.[2],p.a?.[2],p.b?.[2],p.part==='leaf'?p.length/2+4:0,p.part==='leaf'?-p.length/2-4:0,p.lever>1?p.frame[2]+30:0,p.part==='pitch lock'?26:0].filter(v=>v!=null);for(const v of z){x0=Math.min(x0,this.f*v-5);x1=Math.max(x1,this.f*v+5)}}const top=Math.max(25,...this.d.parts.map(p=>(p.frame?.[1]||0)+4));const far=this.pose&&Canti.of(this.d)?.long,hi=far?Math.max(top,this.d.up+R+4):top;return[x0,-hi,x1-x0,hi+R+3+(far?this.d.down:0)]}
    if(V==='behind'&&this.pose&&Canti.of(this.d)?.long)return[-t/2-this.W/2-8,-R-6-this.d.up,t+this.W+16,R*2+10+this.d.up+this.d.down];if(V==='behind')return[-t/2-this.W/2-3,-R-6,t+this.W+6,R*2+10];return[-Math.max(R+5,this.f>0?30:62),-t/2-this.W/2-3,Math.max(R+5,30)+62,t+this.W+6]}

  /* the small one, for a card */
  icon(){const b=this.box(),s=sv('svg',{viewBox:b.map(v=>v.toFixed(1)).join(' '),class:'sk mini','aria-hidden':'true'});s.append(...this.ground());for(const p of this.d.parts)s.append(sv('g',{},...this.part(p)[0]));return s}

  /* the big one. on: {pick(i), move(i, key, point), done()} */
  mount(host,on){this.on=on;this.host=host;this.svg=sv('svg',{class:'sk',tabindex:0,role:'application','aria-label':'Suspension drawing. Drag a joint to move it.'});host.replaceChildren(this.svg);
    const pos=e=>{const m=this.svg.getScreenCTM().inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);return[p.x,p.y]};
    this.svg.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-k]'),g=e.target.closest('[data-i]');if(h){e.preventDefault();this.drag={i:+h.dataset.i,k:h.dataset.k,id:e.pointerId};this.svg.setPointerCapture(e.pointerId);this.pose=null;return}this.sel=g?+g.dataset.i:-1;on.pick(this.sel);this.draw()});
    this.svg.addEventListener('pointermove',e=>{const d=this.drag;if(!d||e.pointerId!==d.id)return;e.preventDefault();const[x,y]=pos(e),p=this.d.parts[d.i],q=UNFLAT[this.view](p[d.k],this.f,x,y).map(v=>Math.round(v*2)/2);if(p.pair!==false&&p.part!=='track bar'&&p.part!=='traction bar'&&this.view!=='side'&&p[d.k][0]>=0)q[0]=Math.abs(q[0]);if(q.join()===p[d.k].join())return;on.move(d.i,d.k,q);this.draw()});
    for(const n of['pointerup','pointercancel'])this.svg.addEventListener(n,e=>{if(!this.drag||e.pointerId!==this.drag.id)return;this.drag=null;on.done();this.draw()});this.draw();return this}
  draw(){if(!this.svg)return;const b=this.box();if(!this.drag)this.vb=b;this.svg.setAttribute('viewBox',this.vb.map(v=>v.toFixed(1)).join(' '));const list=this.ground(),knobs=[];
    this.d.parts.forEach((p,i)=>{const[g,h]=this.part(p),on=i===this.sel,G=sv('g',{'data-i':i,class:on?'on':''},...g);
      // a fatter, invisible copy so a thumb can hit it
      for(const e of g)if(e.tagName==='line'||e.tagName==='path'){const c=e.cloneNode();c.setAttribute('class','hit');c.removeAttribute('stroke-width');G.prepend(c)}list.push(G);
      if(on&&!this.pose)for(const q of h){const c=this.xy(p[q.k],q.axle),k=this.drag?.k===q.k;knobs.push(sv('g',{'data-i':i,'data-k':q.k,class:'grab'+(k?' held':'')},sv('circle',{cx:c[0],cy:c[1],r:7,class:'pad'}),sv('circle',{cx:c[0],cy:c[1],r:k?3.6:2.7,class:'ring'})))}});
    this.svg.replaceChildren(...list,...knobs)}
  /* swing the axle through its travel. k goes round and round: up, down, one way, the other way */
  cycle(D,k){const S=D.susp,K=this.K?.of===S?this.K:Object.assign(new Linkage(S.drawn.links,S.drawn.wrap),{of:S});this.K=K;const lim=Math.min(.6,Math.atan((S.up+S.down)/2/S.perch)),a=k%4,q=Math.sin((a%1)*PI),h=a<1?S.up*q*.92:a<2?-S.down*q*.92:(S.up-S.down)/2*q*.6,r=a<2?0:lim*q*.9*(a<3?1:-1);K.u=K.last||[0,0,0,0];const o=K.solve(h,r);K.last=o.u;this.pose={u:o.u,h,r};this.draw()}
}
