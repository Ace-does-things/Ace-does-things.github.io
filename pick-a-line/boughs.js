/* Every kind of tree there is, and how it's put together.
   One's a unit tall, standing on 0, made of flat triangles with a color at each corner like everything else. It comes three ways. step 2: near enough to make out its twigs, which is as far as anybody looks at a tree on purpose. 1: across the draw. 0: up on the hillside.
   kind: 0 Douglas fir, 1 hemlock, 2 ponderosa, 3 subalpine fir, 4 dead, 5 desert juniper. The first three are feathered: a bough is a spine with pointed fingers down both sides. The fir up high and the juniper are limbs you can see, with leaf hung on them and daylight in between.
   The plain ones these replaced are still in art.js. They throw the shadows, since a shadow's too soft to tell, and cover the hills that are too far off for a tree to have a shape.

   A near one also keeps track of which triangles are whose (parts). Walk up to it and every finger comes apart into twigs (between, upclose.js), and that can only start out as exactly this tree if it knows where everything is.
   Two things to mind. The leaf paint does the back of a triangle at half the light, so which way around its corners go shows: wind it to face out. And it tells leaf from bark by color, so leaf has to be at least as green as it is red, and bark redder than it is green (leafMat, art.js). */
"use strict";
const Boughs=(()=>{
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mag=a=>Math.hypot(a[0],a[1],a[2]),mix=mixc,mul=scalec,unit=a=>mul(a,1/(mag(a)||1));
class Pen{
  constructor(){this.p=[];this.c=[];this.parts=[]}
  get n(){return this.p.length/9}
  tri(a,b,d,A,B=A,D=A){for(const v of[a,b,d])this.p.push(v[0],v[1],v[2]);for(const v of[A,B,D])this.c.push(v[0],v[1],v[2])}
  // the same, whichever way around it has to go to face the way f points
  face(f,a,b,d,A,B=A,D=A){const n=cross(sub(b,a),sub(d,a));n[0]*f[0]+n[1]*f[1]+n[2]*f[2]<0?this.tri(a,d,b,A,D,B):this.tri(a,b,d,A,B,D)}
  // a shape from art.js with its colors on. flip: it was wound to be looked at from inside, like a pipe is
  take(g,flip){const P=g.attributes.position.array,C=g.attributes.color.array;for(let i=0;i<P.length;i+=9)for(const e of flip?[0,6,3]:[0,3,6])for(let k=0;k<3;k++){this.p.push(P[i+e+k]);this.c.push(C[i+e+k])}}
  // everything f draws belongs together. o, and whatever f gives back: what else there is to know about it
  part(what,o,f){const s={what,at:this.n,...o};Object.assign(s,f()||{});s.n=this.n-s.at;this.parts.push(s);return s}
}
/* ---------- colors, and the outline of each kind ---------- */
// deep: back in the shade. dark and lite: the two its kind has (FIRS, art.js). tip: this year's growth, a little yellower
const tones=k=>{const K=FIRS[k];return{deep:lin(X(K.leaf[0],'#1c2a26',.25)),dark:lin(K.leaf[0]),body:mix(lin(K.leaf[0]),lin(K.leaf[1]),.55),lite:lin(K.leaf[1]),tip:mix(lin(K.leaf[1]),lin(HUE.straw),k===2?.10:.12)}},
  // how far out the crown reaches, t of the way from the bottom of it to the top
  reach=(K,t)=>K.crown?K.R*(.35+.75*Math.sin(Math.min(1,t*.92+.12)*PI)):K.R*Math.pow(Math.max(0,1-t),K.pow*.9)+.014;
// where the boughs go: W turns of them on the way up, n to a turn and fewer toward the top, none of them quite level or quite even
const spokes=(k,W,n,f)=>{const K=FIRS[k],span=K.y1-K.y0;for(let i=0;i<W;i++){const t=(i+.15)/(W-.35),y=K.y0+span*Math.pow(t,.94),R=reach(K,t),turn=i*2.4+k,m=Math.max(4,Math.round(n*(t>.85?.7:t>.6?.88:1)));for(let s=0;s<m;s++){const j=h2(i,s,k),a=(s+.62*(j-.5))/m*TAU+turn;f({i,s,t,y:y+span/W*.40*(h2(i,s,5)-.5),a,R,len:R*(.76+.42*h2(s,i,k+3)),j,j2:h2(s,i,9),j3:h2(i,s,7)})}}};
/* What a finer cut of a bough needs to know: how high it starts (y), which way it goes (a), how long and half how wide it is, how high it is halfway out and at the tip, how far its edges hang, how light it is */
const ROW=(y,a,len,wide,half,tip,hang,lum)=>({y,a,len,wide,half,tip,hang,lum});

/* ---------- what trees are made of ---------- */
/* A feathered bough: a spine, f pointed fingers down each side of it, and a point on the end, creased along the middle.
   o: len. w: how long the fingers get. drop, lift, up: how it droops, arches, and turns up at the end. hang: how much the fingers hang, sweep: how far forward they lean, notch: how deep it's cut between them, bow: how it curves off to one side. c0, c1, c2: at the trunk, in the middle, at the tips.
   Close up, all that's left of it is a narrow dark leaf under its twigs. go: where each corner ends up on that, which is a side (0 the crease, 1 and -1 the edges) and how far along. Everything between two fingers closes up, so nothing's left open */
const frond=(pen,B,az,o,go)=>{const ca=Math.cos(az),sa=Math.sin(az),{len,w,f,s:sd}=o,at=(r,l,h)=>[B[0]+ca*r-sa*l,B[1]+h,B[2]+sa*r+ca*l],H=u=>o.lift*Math.sin(PI*Math.min(1,u))-o.drop*Math.pow(u,1.5)+o.up*u*u*u*u,L0=u=>o.bow*len*u*u,prof=u=>Math.pow(Math.sin(PI*Math.pow(clamp(u,0,1),.58)),.8),S=u=>at(len*u,L0(u),H(u)),u0=.08,u1=.84,col=(u,k)=>mul(u<.45?mix(o.c0,o.c1,u/.45):mix(o.c1,o.c2,(u-.45)/.55),k),
    m=f+1>>1,past=k=>.5+.5*(k-m)/(f+1-m),crease=k=>k<=m?.5*k/m:past(k),edge=k=>k<m?.5*(k+1)/(m+1):past(k),to=go?(...l)=>go.push(...l):()=>{};
  for(const s of[1,-1])for(let k=0;k<f;k++){const a=u0+(u1-u0)*k/f,b=u0+(u1-u0)*(k+1)/f,q=(a+b)/2,j=h2(k*7+(s>0?3:0),sd,11),L=w*(prof(q)*.94+.08)*(.84+.32*j),tw=o.sweep+.16*(h2(k,sd,s+5)-.5),hang=o.hang*L,cs=Math.cos(tw),sn=Math.sin(tw),n=o.notch,
      P=S(a),Q=S(b),E=at(len*q+sn*L,L0(q)+s*cs*L,H(q)-hang),N=at(len*b+sn*L*n*.55,L0(b)+s*cs*L*n,H(b)-hang*n*.8),v=.92+.16*h2(k,sd,s+2),cp=col(a,v*.92),cq=col(b,v*.92),ce=mul(mix(col(clamp(q+.2,0,1),1),o.c2,.45),v*1.05),cn=col(clamp(b+.05,0,1),v*.95),p=[0,crease(k)],r=[0,crease(k+1)],e=[s,edge(k)],g=[s,edge(k+1)];
    if(s>0){pen.tri(P,E,N,cp,ce,cn);pen.tri(P,N,Q,cp,cn,cq);to(p,e,g,p,g,r)}else{pen.tri(P,N,E,cp,cn,ce);pen.tri(P,Q,N,cp,cq,cn);to(p,g,e,p,r,g)}}
  const Q=S(u1),E=S(1.02),lw=w*.20,Z=at(len*.90,L0(.9)+lw,H(.9)-lw*.3),R=at(len*.90,L0(.9)-lw,H(.9)-lw*.3),cq=col(u1,.95),ce=mul(o.c2,1.06),cz=col(.92,.98);pen.tri(Q,Z,E,cq,cz,ce);pen.tri(Q,E,R,cq,ce,cz);to([0,crease(f)],[1,edge(f)],[0,1],[0,crease(f)],[0,1],[-1,edge(f)]);
  return ROW(B[1],az+Math.atan(o.bow),len,w*.6,H(.5),H(1),w*.79*o.hang,o.lum)};
// what's behind the boughs: small ragged skirts of dark leaf around the trunk
const inner=(pen,k,W,n,fat,c)=>{const K=FIRS[k],span=K.y1-K.y0;pen.part('skirts',{},()=>{for(let i=0;i<W;i++){const t=(i+.55)/(W+.1),y=K.y0+span*Math.pow(t,.94),R=reach(K,t)*fat,h=span/W*1.25,g=i*1.7+k;for(let s=0;s<n;s++){const a=(s+.5*h2(i,s,k+40))/n*TAU+g,da=TAU/n*.62,r=R*(.7+.6*h2(s,i,k+41)),A=[Math.cos(a-da)*r*.42,y+h*.16,Math.sin(a-da)*r*.42],B=[Math.cos(a+da)*r*.42,y+h*.16,Math.sin(a+da)*r*.42],E=[Math.cos(a)*r,y-r*.42,Math.sin(a)*r],U=[Math.cos(a)*.006,y+h*.8,Math.sin(a)*.006],v=.78+.45*h2(i,s,k+42);pen.tri(U,E,A,mul(c,v*.7),mul(c,v*1.25),mul(c,v*.85));pen.tri(U,B,E,mul(c,v*.7),mul(c,v*.85),mul(c,v*1.25))}}})};
// the new growth right at the top. A hemlock's nods over
const leader=(pen,k,c)=>{const nod=k===1?.026:0;pen.part('leader',{},()=>{for(let i=0;i<5;i++){const a=i/5*TAU,b=(i+1)/5*TAU,r=.0085;pen.tri([Math.cos(a)*r,.915,Math.sin(a)*r],[.003+nod,1-(k===1?.014:0),0],[Math.cos(b)*r,.915,Math.sin(b)*r],c)}})};
// axis: where the middle of a trunk is at some height
const along=l=>y=>{let i=0;while(i<l.length-2&&y>l[i+1][1])i++;const q=clamp((y-l[i][1])/(l[i+1][1]-l[i][1]),0,1);return[lerp(l[i][0],l[i+1][0],q),y,lerp(l[i][2],l[i+1][2],q)]};
const bole=(pen,k,step)=>{const K=FIRS[k],l=[[0,-.05,0],[0,.02,0],[.003,.16,.002],[0,.564,0],[0,.94,0]];pen.part('trunk',{axis:along(l)},()=>pen.take(barkOn(pipe(l,[.036,.0225,.0175,.009,.002],step>1?7:5),K.bark,k),true))};
// ponderosa bark: orange plates with dark cracks between them
const plated=(pen,step)=>{const K=FIRS[2],base=lin(X(K.bark,HUE.apricot,.18)),dk=mul(lin(X(K.bark,HUE.umber,.7)),.60),ys=step>1?[-.05,.02,.07,.13,.19,.255,.325,.40,.48,.59,.74,.95]:[-.05,.02,.16,.32,.50,.95],n=step>1?7:5,crack=step>1?.24:0,rad=y=>y<.02?.024+(.02-y)*.18:.0235*Math.pow(1-(y-.02)/.98,.72)+.0015,mid=y=>.003*Math.sin(y*7),at=(y,a,k=1)=>{const r=rad(y)*k;return[Math.cos(a)*r+mid(y),y,Math.sin(a)*r]};
  pen.part('trunk',{axis:y=>[mid(y),y,0]},()=>{for(let s=0;s<n;s++){const off=(h2(s,5)-.5)*.055,Y=i=>i<2||i>ys.length-2?ys[i]:ys[i]+off,w=TAU/n,a0=s*w,a1=a0+w*(1-crack),a2=a0+w;for(let i=0;i<ys.length-1;i++){const y0=Y(i),y1=Y(i+1),v=(.80+.34*h2(i,s,3))*(.72+.35*smooth(0,.12,y1)),c=mul(mix(base,dk,.35*h2(s,i,8)),v),A=at(y0,a0),C=at(y1,a1);pen.tri(A,at(y1,a0),C,c);pen.tri(A,C,at(y0,a1),c)}
    if(crack)for(let i=0;i<ys.length-1;i+=2){const y0=ys[i],y1=ys[Math.min(ys.length-1,i+2)],k=mul(dk,(.75+.3*h2(s,i))*(.72+.35*smooth(0,.12,y1))),B=at(y0,a1,.985),F=at(y1,a2,.985);pen.tri(B,at(y1,a1,.985),F,k);pen.tri(B,F,at(y0,a2,.985),k)}}})};
// a bare stick from A to B, n sided, thinner at the end. Gives back where it is, so it can shrink down to that
const stick=(pen,A,B,r,c,n=3)=>{const at=pen.n,f=unit(sub(B,A)),s=unit(cross(Math.abs(f[1])>.9?[1,0,0]:[0,1,0],f)),u=cross(f,s),a=[],b=[];for(let e=0;e<n;e++){const g=e/n*TAU;a.push(add(add(A,s,Math.cos(g)*r),u,Math.sin(g)*r));b.push(add(add(B,s,Math.cos(g)*r*.4),u,Math.sin(g)*r*.4))}for(let e=0;e<n;e++){const g=(e+1)%n,v=mul(c,.8+.4*h2(e,Math.round(A[1]*999)));pen.tri(a[e],a[g],b[g],v);pen.tri(a[e],b[g],b[e],v)}return{at,n,A,B}};
// one small leaf folded along its middle, from B along d. Its edges hang, side*w away
const spray=(pen,B,d,side,L,w,sag,c0,c1,c2)=>{const M=add(B,d,L*.46),E=add(B,d,L);E[1]-=sag;M[1]-=sag*.30;const l=add(M,side,w),r=add(M,side,-w);l[1]-=w*.42;r[1]-=w*.42;M[1]+=w*.10;pen.tri(B,M,l,c0,c1,c1);pen.tri(l,M,E,c1,c1,c2);pen.tri(E,M,r,c2,c1,c1);pen.tri(r,M,B,c1,c1,c0)},
  // and with no more to it than two halves, for across the draw
  fold=(pen,B,d,side,L,w,sag,c0,c1,c2)=>{const M=add(B,d,L*.44),E=add(B,d,L);E[1]-=sag;M[1]-=sag*.3;const l=add(M,side,w),r=add(M,side,-w);l[1]-=w*.5;r[1]-=w*.5;pen.tri(B,E,l,c0,c2,c1);pen.tri(B,r,E,c0,c1,c2)};
// an uneven lump, any way up. few: eight sides and not twenty
const lump=(pen,C,r,flat,seed,lo,hi,few)=>{const g=few?raw(new T.OctahedronGeometry(1.12)):blob(1,0),P=g.attributes.position,e=new T.Euler(h2(seed,1)*6,h2(seed,2)*6,h2(seed,3)*6),v=V3(),o=[];for(let k=0;k<P.count;k++){v.fromBufferAttribute(P,k);const w=.80+.42*h2(Math.round(v.x*50),Math.round(v.y*50)+seed,Math.round(v.z*50));v.applyEuler(e).multiplyScalar(w*r);o.push([C[0]+v.x,C[1]+v.y*flat*(v.y<0?.8:1),C[2]+v.z])}for(let k=0;k<o.length;k+=3){const w=.86+.28*h2(k,seed,4),f=p=>mul(mix(lo,hi,smooth(-.85,.75,(p[1]-C[1])/(r*flat))),w);pen.tri(o[k],o[k+1],o[k+2],f(o[k]),f(o[k+1]),f(o[k+2]))}};
// up on the hillside: a few skirts with a ragged hem, two triangles to a point, a bright side and a dark side
const ragged=(pen,k,{W,n,cut,sag,v})=>{const K=FIRS[k],q=tones(k),span=K.y1-K.y0;for(let i=0;i<W;i++){const t=(i+.1)/(W-.2),y=K.y0+span*Math.pow(t,.95),R=reach(K,t)*1.06,h=span/W*(1.55+(i===W-1?.4:0)),top=[.02*(h2(i,k)-.5),Math.min(1,y+h),.02*(h2(k,i)-.5)],m=i>W*.6?n-1:n,g=i*2.4+k,P=[];for(let s=0;s<m;s++){const a=s/m*TAU+g,b=(s+.5)/m*TAU+g,j=h2(i,s,k+3),r=R*(.74+.48*j);P.push([[Math.cos(a)*r,y-K.droop*sag*(.35+.7*j),Math.sin(a)*r],[Math.cos(b)*R*cut*1.15,y+h*.10,Math.sin(b)*R*cut*1.15],j])}
    for(let s=0;s<m;s++){const[E,N,j]=P[s],M=P[(s+m-1)%m][1],u=(.80+.30*t)*(.84+.32*j)*v,c0=mul(q.dark,.95*u),c1=mul(q.lite,1.04*u),c2=mul(q.body,.80*u);pen.tri(top,E,M,c0,c1,c2);pen.tri(top,N,E,mul(c0,.86),mul(c2,.9),mul(c1,.86))}}
  if(K.crown)pen.take(barkOn(put(cyl(.021,.62,3,.012),0,.27,0),K.bark,k))};

/* ---------- Douglas fir and hemlock ---------- */
const fir=(k,step)=>{const pen=new Pen();if(!step){ragged(pen,k,{W:7,n:6,cut:.50,sag:1.15,v:.9});return pen}const K=FIRS[k],q=tones(k),near=step>1,W=(near?[15,16]:[11,12])[k],n=near?9:7,f=near?[3,4][k]:2;
  spokes(k,W,n,({i,s,t,y,a,len,j,j2,j3})=>{const lum=(.78+.32*t)*(.88+.24*j),L=len*1.04,go=near&&[],o={len:L,w:L*K.wide*(near?.70+.20*j3:.86+.2*j3),f:t>.88?2:f,drop:K.droop*(len/K.R)*(.75+.6*j2)*(k===1?1.3:1.1)*(1-t*.35),lift:K.lift*(1-t*.5)+.004,up:k===0?.018*(1-t)+.012*t:0,hang:k===1?.58:.36,sweep:k===1?.66:.74,notch:k===1?.42:.52,bow:.14*(j2-.5),s:i*31+s,lum,c0:mul(q.deep,.72*lum),c1:mul(q.body,lum),c2:mul(q.tip,1.04*lum)};pen.part('bough',{go,f:o.f},()=>({row:frond(pen,[Math.cos(a)*.004,y+.012,Math.sin(a)*.004],a,o,go)}))});
  inner(pen,k,near?14:8,near?6:4,.50,mul(q.dark,.62));leader(pen,k,mul(q.lite,.95));bole(pen,k,step);return pen};
/* ---------- ponderosa ----------
   Every other limb forks, and the fork goes wherever the limb does */
const pine=step=>{const pen=new Pen();if(!step){ragged(pen,2,{W:5,n:6,cut:.52,sag:2.2,v:1});return pen}const q=tones(2),near=step>1;
  spokes(2,near?10:8,near?7:6,({i,s,t,y,a,len,j,j2,j3})=>{const lum=(.82+.26*t)*(.86+.28*j),L=len*1.04,go=near&&[],o={len:L,w:L*(.46+.12*j3),f:near?4:2,drop:(.075-.035*t)*(.7+.6*j2),lift:.026,up:.030,hang:.34,sweep:.80,notch:.40,bow:.2*(j2-.5),s:i*31+s,lum,c0:mul(q.deep,.75*lum),c1:mul(q.body,lum),c2:mul(q.tip,1.05*lum)},two=near&&t<.9&&s%2;
    pen.part('bough',{go,f:4,two:two?3:0},()=>{const row=frond(pen,[0,y+.012,0],a,o,go);if(two)frond(pen,[Math.cos(a)*L*.22,y+.030,Math.sin(a)*L*.22],a+(j>.5?.55:-.55),{...o,len:L*.60,w:L*.34,f:3,drop:o.drop*.6,lift:.03,up:.02,s:i*31+s+500,c0:mul(q.dark,.8*lum)},go);return{row}})});
  inner(pen,2,near?9:6,near?6:5,.46,mul(q.dark,.66));leader(pen,2,mul(q.lite,.95));plated(pen,step);return pen};
/* ---------- subalpine fir ----------
   Limbs you can see, sprays hung along them in pairs, and daylight in between */
const spire=step=>{const k=3,K=FIRS[k],q=tones(k),pen=new Pen(),span=K.y1-K.y0,bk=lin(K.bark),near=step>1;
  // on the hillside it's loose points with sky between them
  if(!step){const W=10;for(let e=0;e<4;e++){const a=e/4*TAU+k,b=(e+1)/4*TAU+k,r=K.R*.46,c=mul(q.dark,.62+.2*(e&1));pen.tri([Math.cos(a)*r,K.y0+.01,Math.sin(a)*r],[0,.90,0],[Math.cos(b)*r,K.y0+.01,Math.sin(b)*r],c)}
    spokes(k,W,6,({t,y,a,len,j,j2})=>{const lum=(.82+.30*t)*(.84+.32*j),L=len*1.10,ca=Math.cos(a),sa=Math.sin(a),w=L*.56,dr=K.droop*(len/K.R)*1.25+.006,at=(r,l,h)=>[ca*r-sa*l,y+h,sa*r+ca*l],A=at(0,0,span/W*.62*(1.15-t*.45)),E=at(L,0,-dr),l=at(L*.36,w*(j2>.5?1:.62),-dr*.35),r=at(L*.36,-w*(j2>.5?.62:1),-dr*.35);pen.tri(A,l,E,mul(q.dark,.95*lum),mul(q.body,.95*lum),mul(q.tip,1.0*lum));pen.tri(A,E,r,mul(q.dark,.78*lum),mul(q.tip,.86*lum),mul(q.body,.74*lum))});leader(pen,k,mul(q.lite,.95));pen.take(barkOn(put(cyl(.018,.30,3,.012),0,.10,0),K.bark,k));return pen}
  spokes(k,near?19:15,near?6:5,({i,s,t,y,a,len,j,j2,j3})=>{if(h2(i*5+s,k,21)<.05)return;const lum=(.76+.30*t)*(.84+.32*j),L=len*(1.02+.10*(j3-.5)),dr=K.droop*(len/K.R)*(.7+.8*j2)*(1-.4*t),ca=Math.cos(a),sa=Math.sin(a),lift=K.lift*(1.4-t*.5)+.004,H=u=>lift*Math.sin(PI*u)-dr*Math.pow(u,1.4)+.008*t*u,D=[ca,0,sa],S=[-sa,0,ca],P=u=>[ca*L*u,y+H(u),sa*L*u],tufts=[],o={tufts,line:near&&t<.8?[P(0),P(.62)]:null,from:P};
    pen.part('limb',o,()=>{if(o.line)stick(pen,...o.line,.0042*(.5+L/K.R*.6),mul(bk,.7));const f=near?(t>.88?2:t>.7?3:t>.35?4:5):t>.8?1:2,w=L*K.wide*(near?(t>.6?.26:.21):.40),leaf=near?spray:fold;
      for(let e=0;e<f;e++){const u=.18+.64*(e+.5*(j2-.5))/Math.max(1,f-1)*.95,Q=P(u),big=(near?.54-.24*u:.66-.24*u)*(.85+.35*h2(e,i,s));for(const z of[1,-1]){const g=.85+.25*(h2(e,s,i+z)-.5),d=unit([D[0]*Math.cos(g)+S[0]*Math.sin(g)*z,-.12,D[2]*Math.cos(g)+S[2]*Math.sin(g)*z]),sd=unit(cross([0,1,0],d)),v=lum*(.86+.28*h2(e,z+2,i+s));tufts.push({at:pen.n,z,u});leaf(pen,Q,d,sd,L*big,w*(1.05-.4*u),L*.09*(.7+.6*h2(e,i,z+7)),mul(mix(q.deep,q.dark,.6),.85*v),mul(mix(q.dark,q.body,.45+.55*u),1.04*v),mul(q.tip,(.90+.2*u)*v))}}
      const Q=P(.70),v=lum*1.04,E=P(1),d=unit(sub(E,Q));tufts.push({at:pen.n,z:0,u:.7});leaf(pen,Q,d,unit(cross([0,1,0],d)),mag(sub(E,Q)),w*.9,0,mul(q.body,.85*v),mul(q.lite,.95*v),mul(q.tip,1.06*v));
      return{row:ROW(y,a,L,L*.32,H(.5),H(1),L*.13,lum)}})});
  inner(pen,k,near?15:9,near?5:4,near?.42:.50,mul(q.dark,.60));leader(pen,k,mul(q.lite,.95));bole(pen,k,step);return pen};

/* ---------- a dead one ----------
   Silver, a little crooked, broken off at the top, every limb sagging. Where it's wet they grow beards. bald: nothing grows on one that burned */
const PTS=[[0,-.05,0],[0,.02,0],[.003,.16,.001],[.004,.30,.004],[-.002,.46,.003],[-.004,.62,0],[.003,.76,.001],[.007,.87,.002]],RAD=[.036,.0245,.0205,.0185,.0155,.0125,.0095,.0070],SILVER=()=>lin(X(HUE.stone,HUE.grey,.4)),BEARD=[()=>lin(X(HUE.sage,HUE.forest,.35)),()=>lin(X(HUE.mint,HUE.straw,.35))];
const silver=(pen,pts,R,n,seed,brown=0,top=0)=>{const s0=SILVER(),s1=lin(X(HUE.taupe,HUE.grey,.45)),bb=lin(X(HUE.umber,HUE.earth,.35)),rings=pts.map((p,k)=>{const o=[];for(let e=0;e<n;e++){const a=e/n*TAU+k*.35+seed,r=R[k]*(.86+.30*h2(e,seed,1)),last=k===pts.length-1&&top;o.push([p[0]+Math.cos(a)*r,p[1]+(last?top*(h2(e,seed,9)-.25):0),p[2]+Math.sin(a)*r])}return o});
  pen.part('trunk',{axis:along(pts)},()=>{for(let k=0;k<rings.length-1;k++)for(let e=0;e<n;e++){const g=(e+1)%n,b=brown&&h2(k,e,seed+5)<brown*(1-k/rings.length*.8),v=(.66+.48*h2(e,seed,3))*(.94+.12*h2(k,e))*(.75+.30*smooth(-.02,.12,pts[k][1])),c=mul(b?bb:mix(s1,s0,h2(e,seed,4)),v),h=(e+.5)/n*TAU+k*.35+seed,f=[Math.cos(h),0,Math.sin(h)],o=b?1.07:1,big=(p,q)=>[q[0]+(p[0]-q[0])*o,p[1],q[2]+(p[2]-q[2])*o];pen.face(f,big(rings[k][e],pts[k]),big(rings[k+1][g],pts[k+1]),big(rings[k][g],pts[k]),c);pen.face(f,big(rings[k][e],pts[k]),big(rings[k+1][e],pts[k+1]),big(rings[k+1][g],pts[k+1]),c)}
    if(top){const L=rings.at(-1),p=pts.at(-1),d=mul(bb,.8);for(let e=0;e<n;e++)pen.face([0,1,0],[p[0],p[1]-top*.3,p[2]],L[e],L[(e+1)%n],d,mul(s0,.9),mul(s0,.9))}})};
// one limb: out, over and down, with a few twigs on it. Gives back its sticks, and where it ends
const bare=(pen,y,a,l,r,{rise=0,sag=0,twigs=0,n=4}={})=>{const g=mul(SILVER(),.78+.35*h2(Math.round(y*99),Math.round(a*9))),D=[Math.cos(a),0,Math.sin(a)],S=[-D[2],0,D[0]],A=[0,y,0],M=[D[0]*l*.55,y+rise*l*.5,D[2]*l*.55],E=add([D[0]*l,y+rise*l*.55-sag*l,D[2]*l],S,l*.18*(h2(a*7|0,y*50|0)-.5)),w=[stick(pen,A,M,r,g,n),stick(pen,M,E,r*.5,g)];for(let i=0;i<twigs;i++){const u=.35+.55*(i+.5)/twigs,z=i&1?1:-1,P=mix(A,E,u),L=l*(.34-.16*u)*(.8+.5*h2(i,y*70|0));w.push(stick(pen,P,add([P[0]+D[0]*L*.7,P[1]-.15*L*(i%3?1:-.6),P[2]+D[2]*L*.7],S,z*L*.8),r*.34,g))}return{w,E}};
const dead=(step,bald)=>{const pen=new Pen(),near=step>1;if(!step){silver(pen,[PTS[0],PTS[4],PTS[7]],[.024,.016,.006],3,4);for(let i=0;i<6;i++)bare(pen,.30+.1*i,i*2.4,.10,.006,{n:3,sag:.25});return pen}
  const few=l=>near?l:l.filter((_,i)=>!i||i%2),g0=BEARD[0](),g1=BEARD[1](),n=near?20:9;silver(pen,few(PTS),few(RAD),near?7:5,4,.12,.03);
  for(let i=0;i<n;i++){const t=i/n,a=i*2.4+.6,l=(.17-.09*t)*(.6+.65*h2(i,3)),y=.16+.66*t,r=.0078*(1-.45*t);const L=pen.part('bare',{i,y,a,l,r},()=>bare(pen,y,a,l,r,{rise:.02,sag:.22,twigs:near?2:0}));if(h2(i,7)>=.66||bald)continue;
    const m=near?4+Math.floor(5*h2(i,6)):2,mid=.45+.35*h2(i,4),hairs=[];pen.part('beard',{hairs},()=>{for(let k=0;k<m;k++){const u=clamp(.26+.72*(k+.9*h2(k,i,5))/m,0,1),P=mix([0,y,0],L.E,u),j=h2(k,i,8),H=(.022+.085*Math.pow(j,1.6)*(1-.9*Math.abs(u-mid))+.014)*(near?1:1.5),w=(.0045+.0075*h2(k,i,10))*(near?1:2),S=[-Math.sin(a),0,Math.cos(a)],D=[Math.cos(a),0,Math.sin(a)],v=.78+.42*h2(k,i,9),B=[P[0]+.018*H*9,P[1]-H,P[2]+.018*H*4],Q=mix(P,B,.45);P[1]+=.003;const c0=mul(g0,v),c1=mul(mix(g0,g1,.5),v),l=add(P,D,-w),q=add(Q,S,w*.9),e=add(P,D,w);hairs.push({at:pen.n,l,q,e,B,v});pen.tri(l,q,e,c0,c1,c0);pen.tri(l,B,q,c0,mul(g1,1.05*v),c1);if(near)pen.tri(q,B,e,mul(c1,.9),mul(g1,v*.95),mul(g0,v*.85))}})}return pen};

/* ---------- desert juniper ----------
   An old one that's opened up: a twisted trunk that forks low down, and leaf in separate clouds at the ends of the limbs.
   LIMBS: the trunk and everything that forks off it, and how thick each is along the way. CLOUDS: where each one is, and how big */
const LIMBS=[[[0,-.06,0],[.045,.10,.015],[.00,.24,.05],[-.10,.40,.09],[-.15,.55,.06]],[[.03,.08,.01],[.11,.20,-.02],[.20,.33,.03],[.24,.47,.10]],[[.01,.17,.03],[.02,.32,-.08],[.07,.46,-.17],[.05,.60,-.20]],[[-.02,.26,.05],[.00,.42,.04],[.03,.60,.01],[.02,.76,.02]],[[-.05,.33,.07],[-.16,.42,-.02],[-.23,.52,-.10]],[[.13,.23,-.01],[.17,.36,-.10],[.24,.45,-.16]]],THICK=[[.060,.046,.036,.024,.010],[.036,.030,.020,.008],[.030,.022,.015,.007],[.027,.020,.013,.006],[.018,.012,.005],[.018,.012,.005]],
  CLOUDS=[[-.20,.62,.08,.135],[-.30,.50,-.10,.105],[-.12,.50,.24,.100],[.27,.55,.12,.130],[.17,.40,.26,.085],[.34,.42,-.02,.090],[.05,.66,-.24,.125],[.20,.56,-.20,.110],[-.12,.60,-.20,.105],[.03,.84,.02,.125],[-.10,.76,.05,.110],[.14,.74,.08,.115],[.09,.76,-.12,.105],[-.27,.42,.10,.080]];
// which limb holds up a cloud: the end of whichever's nearest, or the joint before that
const held=([x,y,z])=>{let b=null,g0=1e9;for(const e of LIMBS.flatMap(l=>[l.at(-1),l.at(-2)])){const g=Math.hypot(e[0]-x,(e[1]-y+.06)*1.3,e[2]-z);if(g<g0){g0=g;b=e}}return b};
// a tube that follows pts, s sided and uneven. Gives back a ring of spots at every one of them
const sinew=(pts,R,s,i,k=.55)=>pts.map((p,j)=>{const a=pts[Math.max(0,j-1)],b=pts[Math.min(pts.length-1,j+1)],f=unit(sub(b,a)),sd=unit(cross(Math.abs(f[1])>.97?[1,0,0]:[0,1,0],f)),u=cross(f,sd),o=[];for(let e=0;e<s;e++){const g=e/s*TAU+j*k+i,r=R[j]*(.80+.42*h2(e,i,2));o.push(add(add(p,sd,Math.cos(g)*r),u,Math.sin(g)*r))}return o});
const twisted=(pen,step)=>{const b0=lin(X(HUE.umber,HUE.brick,.22)),b1=lin(X(HUE.taupe,HUE.earth,.35)),s=step>1?7:step?5:3,mids=[];pen.part('trunk',{mids},()=>LIMBS.slice(0,step>1?6:step?4:1).forEach((l,i)=>{const r=sinew(l,THICK[i],s,i);for(let k=0;k<r.length-1;k++)for(let e=0;e<s;e++){const g=(e+1)%s,v=.62+.55*h2(e,i,7)+.12*h2(k,e),c=mul(mix(b0,b1,h2(e,i,8)),v*(k?1:.9)),d=mul(c,1.04);pen.tri(r[k][e],r[k][g],r[k+1][g],c,c,d);pen.tri(r[k][e],r[k+1][g],r[k+1][e],c,d,d);mids.push(l[k],l[k],l[k+1],l[k],l[k+1],l[k+1])}}))};
const SCALES=()=>({deep:lin(X(HUE.forest,'#20291b',.62)),dark:lin(X(HUE.forest,'#26301f',.35)),body:lin(X(HUE.moss,HUE.forest,.42)),lite:lin(X(HUE.moss,HUE.sage,.35)),tip:lin(X(HUE.moss,HUE.straw,.26))}),sunny=y=>.80+.32*smooth(.34,.86,y);
// a leaf lying against the outside of a cloud, facing out. The near kind's folded, with a middle to it
const leaf=(pen,B,dir,out,L,w,c0,c1,c2)=>{const sd=unit(cross(dir,out)),f=unit(cross(sd,dir)),M=add(add(B,dir,L*.44),f,w*.45),E=add(B,dir,L),l=add(add(B,dir,L*.40),sd,w),r=add(add(B,dir,L*.40),sd,-w);pen.face(f,B,l,M,c0,c1,c1);pen.face(f,l,E,M,c1,c2,c1);pen.face(f,E,r,M,c2,c1,c1);pen.face(f,r,B,M,c1,c0,c1)},
  flap=(pen,B,dir,out,L,w,c0,c1,c2)=>{const sd=unit(cross(dir,out)),f=unit(cross(sd,dir)),E=add(B,dir,L),M=add(B,dir,L*.42),l=add(add(M,sd,w),f,-w*.45),r=add(add(M,sd,-w),f,-w*.45);pen.face(f,B,l,E,c0,c1,c2);pen.face(f,B,E,r,c0,c2,c1)};
// which way leaf k of n on cloud i faces, and which way it points
const perch=(k,n,i)=>{const v=1-(k+.4)/n*1.62,h=Math.sqrt(Math.max(0,1-v*v)),a=k*2.39996+i,d=[Math.cos(a)*h,v,Math.sin(a)*h];return{d,dir:unit([d[0]*.8+.7*(h2(k,i,53)-.5),.62+.2*v,d[2]*.8+.7*(h2(k,i,54)-.5)]),out:unit([d[0],v*.8+.15,d[2]])}};
const juniper=step=>{const q=SCALES(),pen=new Pen(),bk=mul(lin(X(HUE.umber,HUE.brick,.2)),.78),near=step>1;CLOUDS.slice(0,step?14:12).forEach(([x,y,z,r],i)=>{if(!step){lump(pen,[x,y,z],r*1.22,.8,i,mul(q.deep,sunny(y)),mul(q.lite,sunny(y)),true);return}
    if(near){const b=held(CLOUDS[i]),m=mix(b,[x,y-r*.35,z],.55);m[1]-=.012;pen.part('twig',{},()=>{stick(pen,b,m,.0085,bk,4);stick(pen,m,[x,y-r*.1,z],.0055,bk);stick(pen,m,[x+r*.6*(h2(i,1)-.5)*2,y,z+r*.6*(h2(i,2)-.5)*2],.004,bk)})}
    const C=[x,y-r*.04,z];pen.part('core',{C},()=>lump(pen,C,r*(near?.70:.80),.66,i,mul(q.deep,.80),mul(q.dark,1.0),!near));
    const n=near?46:22;pen.part('cloud',{i,each:near?4:2},()=>{for(let k=0;k<n;k++){const{d,dir,out}=perch(k,n,i),p=[x+d[0]*r*.80,y+d[1]*r*.58,z+d[2]*r*.80],j=h2(k,i,52),L=(near?.061:.108)*(.75+.6*j),w=sunny(y+d[1]*r)*(.80+.36*j)*(.78+.30*smooth(-.6,.6,d[1]))*(near?1:1.16);(near?leaf:flap)(pen,add(add(p,d,-.010),dir,-L*.25),dir,out,L,L*.31,mul(mix(q.dark,q.body,.35),1.1*w),mul(mix(q.body,q.lite,.4),1.2*w),mul(q.tip,1.18*w))}})});
  // one limb that died a long time ago
  if(near)pen.part('twig',{},()=>{const g=mul(SILVER(),.95);stick(pen,[.10,.20,-.02],[.25,.29,-.18],.014,g,5);stick(pen,[.25,.29,-.18],[.35,.40,-.24],.008,g);stick(pen,[.21,.265,-.14],[.32,.26,-.27],.006,g);stick(pen,[.30,.34,-.21],[.30,.45,-.30],.005,g)});twisted(pen,step);return pen};

/* ---------- snow ----------
   Whatever faces up gets a white cap sitting on it, a little smaller, so green shows around the edges and underneath. Back in the dark by the trunk there isn't any. Farther out than near, it's only painted on.
   caps: which triangle each one's sitting on, in order */
const frost=(pen,k,near)=>{const K=FIRS[k],W=lin('#e6e8e7'),S=lin(X(HUE.sky,'#dfe6ea',.5)),deep=m=>{if(!K)return false;const t=(m[1]-K.y0)/(K.y1-K.y0);return t<.88&&Math.hypot(m[0],m[2])<reach(K,clamp(t,0,1))*(near?.40:.30)},P=pen.p,C=pen.c,n=pen.n;pen.caps=[];for(let t=0;t<n;t++){const i=t*9,l=[0,3,6].map(e=>[P[i+e],P[i+e+1],P[i+e+2]]),N=cross(sub(l[1],l[0]),sub(l[2],l[0])),g=mag(N)||1,ny=N[1]/g,m=[0,1,2].map(e=>(l[0][e]+l[1][e]+l[2][e])/3),green=C[i+1]>=C[i],h=h2(Math.round(m[0]*999),Math.round(m[1]*999),Math.round(m[2]*999));if(ny<(green?.16:.45)||h<.10||g<2e-5&&near||green&&deep(m))continue;const B=mul(mix(S,W,clamp((ny-.1)*1.1+.25*h,0,1)),.93+.1*h);
    if(!near){for(let e=0;e<9;e++)C[i+e]=lerp(C[i+e],B[e%3],.80);continue}
    const c=l.map(w=>[0,1,2].map(e=>m[e]+(w[e]-m[e])*.90+N[e]/g*.0028+(e===1?.0012:0))),a=l.map(w=>mul(B,Math.hypot(w[0],w[2])>Math.hypot(m[0],m[2])?1.02:.94));pen.caps.push(t);pen.tri(...c,...a)}return pen};

/* ---------- getting one ----------
   draw: fresh off the pen, with its parts. shape: the same thing, ready to plant. They're only ever made once, and nobody's to change one */
const draw=(k,step,snow,bald)=>{const pen=k<2?fir(k,step):k===2?pine(step):k===3?spire(step):k===4?dead(step,bald):juniper(step);return snow?frost(pen,k,step>1):pen},made={};
const shape=(k,step=2,snow=false,bald=false)=>made[[k,step,snow?1:0,bald?1:0]]??=(()=>{const pen=draw(k,step,snow,bald),g=tri3(pen.p);g.setAttribute('color',new T.Float32BufferAttribute(pen.c,3));return weld(g)})();
return{shape,draw,reach,stick,sinew,held,perch,sunny,unit,add,sub,cross,mag,LIMBS,THICK,CLOUDS,PTS,RAD,BEARD,SILVER}})();
