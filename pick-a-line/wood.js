/* Firewood, and everything else you can pick up off the ground and carry: sticks, limbs, cones, needles, dry grass, bark, pitch, rounds, splits and rocks.
   Grain makes the shapes. They sit a foot or two from your eyes, so every one has its bark, its ends and its split faces drawn in.
   Wood is where they lie, what's in your arms, the stacks you leave, splitting, and what's in the truck. What burns and how is ember.js. The fire is camp.js. */
"use strict";
const Grain={
  // every colour, mixed out of the palette once
  hue(){if(this.C)return this.C;const X=blend,H=HUE,L=h=>lin(h);return this.C={bark:L(X(H.umber,H.earth,.32)),barkDk:L(X(H.umber,H.coal,.5)),barkGy:L(X(H.taupe,H.grey,.4)),sap:L(X(H.bone,H.khaki,.4)),heart:L(X(H.tan,H.earth,.32)),ring:L(X(H.khaki,H.earth,.5)),silver:L(X(H.stone,H.grey,.3)),
    char:L(X(H.coal,'#0e1011',.6)),charHi:L(X(H.coal,H.slate,.18)),ash:L(X(H.stone,H.bone,.42)),ashDk:L(X(H.grey,H.taupe,.5)),pitch:L(X(H.amber,H.orange,.5)),pitchDk:L(X(H.orange,H.rust,.55)),birch:L(X(H.bone,'#efe9dd',.5)),birchDk:L(X(H.coal,H.umber,.35)),birchIn:L(X(H.tan,H.apricot,.35)),
    needle:L(X(H.rust,H.earth,.5)),needleLt:L(X(H.apricot,H.rust,.55)),green:L(X(H.forest,H.pine,.45)),greenLt:L(X(H.moss,H.forest,.45)),straw:L(X(H.straw,H.tan,.45)),strawDk:L(X(H.khaki,H.earth,.35)),cone:L(X(H.earth,H.umber,.3)),coneLt:L(X(H.khaki,H.earth,.45)),
    steel:L('#8b9195'),steelDk:L('#474c4f'),edge:L('#c6cccf'),haft:L(X(H.khaki,H.bone,.25)),can:L(X(H.red,H.umber,.3)),jug:L(X(H.blue,H.navy,.35)),soil:L(X(H.umber,H.coal,.3)),soilLt:L(X(H.earth,H.umber,.45))}},
  // a shape being put together: loose triangles, each one its own colour
  soup(){const p=[],c=[];return{p,c,tri(a,b,d,k,k2=k,k3=k){p.push(a[0],a[1],a[2],b[0],b[1],b[2],d[0],d[1],d[2]);c.push(k[0],k[1],k[2],k2[0],k2[1],k2[2],k3[0],k3[1],k3[2])},quad(a,b,d,e,k,q=k){this.tri(a,b,d,k);this.tri(a,d,e,q)},
    geo(){const g=tri3(p);g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}}},
  tone(k,v){return[k[0]*v,k[1]*v,k[2]*v]},

  /* A piece of a log, lying along z. a0 to a1: how much of the way around it goes, so all the way is a round, half is a half and a quarter is a split.
     The ends have their rings, the bark has ridges, and a face that was split has grain running down it. o: {bark 0 for none, age 0 fresh cut to 1 grey, birch} */
  sector(r,L,a0=0,a1=TAU,s=1,o={}){const C=this.hue(),S=this.soup(),full=a1-a0>TAU-.01,n=Math.max(2,Math.round((a1-a0)/TAU*12)),age=o.age??.25,px=r*.09*(h2(s,1)-.5),py=r*.09*(h2(s,2)-.5),z0=-L/2,z1=L/2,
      out=a=>{const k=r*(.94+.12*vn(a*1.9+s*3.1,s*1.7,3));return[Math.cos(a)*k,Math.sin(a)*k]},at=(a,f,z)=>{const q=out(a);return[px+(q[0]-px)*f,py+(q[1]-py)*f,z]},A=i=>a0+(a1-a0)*i/n,sap=mixc(C.sap,C.silver,age*.8),heart=mixc(C.heart,C.silver,age*.7),ringc=mixc(C.ring,C.barkGy,age*.6),bk=o.birch?C.birch:mixc(C.bark,C.barkGy,age*.5),bd=o.birch?C.birchDk:C.barkDk,F=[0,.13,.27,.4,.53,.66,.79,.9,o.bark===0?1:.945,1];
    // bark, in plates with dark seams between them
    for(let i=0;i<n;i++)for(let j=0;j<2;j++){const u0=z0+L*j/2,u1=z0+L*(j+1)/2,up=(i+j)&1,k=1+(up?.02:-.012),a=A(i),b=A(i+1),v=.78+.4*h2(i,j,s),col=o.bark===0?this.tone(sap,.8+.25*h2(i,j,s+2)):o.birch?h2(i,j,s+5)<.22?this.tone(bd,v):this.tone(bk,.9+.14*h2(i,j,s)):this.tone(up?bk:mixc(bk,bd,.55),v),P=(a,z)=>{const q=at(a,1,z);return[px+(q[0]-px)*k,py+(q[1]-py)*k,z]};S.quad(P(a,u0),P(b,u0),P(b,u1),P(a,u1),col,this.tone(col,.93))}
    // both ends: rings out from the pith, sapwood paler, bark around the outside
    for(const[z,flip]of[[z0,1],[z1,0]])for(let k=0;k<F.length-1;k++)for(let i=0;i<n;i++){const f0=F[k],f1=F[k+1],a=A(i),b=A(i+1),last=k===F.length-2&&o.bark!==0,inn=f1<.56,base=last?bd:k&1?mixc(inn?heart:sap,ringc,.55):inn?heart:sap,col=this.tone(base,(last?.8:.9)+.16*h2(k,i,s+(flip?7:3))),p=[at(a,f0,z),at(b,f0,z),at(b,f1,z),at(a,f1,z)];if(k===0)flip?S.tri(p[0],p[3],p[2],col):S.tri(p[0],p[2],p[3],col);else flip?S.quad(p[0],p[3],p[2],p[1],col,this.tone(col,.96)):S.quad(p[0],p[1],p[2],p[3],col,this.tone(col,.96))}
    // a check from the pith out, on a whole round that's had time to dry
    if(full&&age>.1){const a=h2(s,9)*TAU,w=.05,q=out(a),e=[px+(q[0]-px)*.82,py+(q[1]-py)*.82],d=this.tone(C.barkDk,.7);for(const[z,f]of[[z0-.0012,1],[z1+.0012,0]]){const P=[[px,py,z],[px+(e[0]-px)*.5-Math.sin(a)*r*w*.5,py+(e[1]-py)*.5+Math.cos(a)*r*w*.5,z],[e[0],e[1],z],[px+(e[0]-px)*.5+Math.sin(a)*r*w*.5,py+(e[1]-py)*.5-Math.cos(a)*r*w*.5,z]];f?S.quad(P[0],P[3],P[2],P[1],d):S.quad(P[0],P[1],P[2],P[3],d)}}
    // the faces the axe made: long strips of grain, a little proud of each other, pale against the bark
    if(!full)for(const[a,side]of[[a0,1],[a1,-1]]){const m=5,nx=-Math.sin(a)*side,ny=Math.cos(a)*side,q=out(a);for(let i=0;i<m;i++)for(let j=0;j<3;j++){const f0=i/m,f1=(i+1)/m,u0=z0+L*j/3,u1=z0+L*(j+1)/3,lift=(f,z)=>r*.022*(h2(Math.round(f*m),s+a,4)-.5)*(1+.6*Math.sin(z*17+s)),P=(f,z)=>{const l=f>0&&f<1?lift(f,z):0;return[px+(q[0]-px)*f+nx*-l,py+(q[1]-py)*f+ny*-l,z]},bark=f1>.96&&o.bark!==0,base=bark?bd:mixc(f0<.5?heart:sap,ringc,.5*h2(i,s+a,6)),col=this.tone(base,.86+.2*h2(i,j,s+a)),p=[P(f0,u0),P(f1,u0),P(f1,u1),P(f0,u1)];side>0?S.quad(p[0],p[3],p[2],p[1],col,this.tone(col,.94)):S.quad(p[0],p[1],p[2],p[3],col,this.tone(col,.94))}}
    return S.geo()},

  /* Anything that grew round and crooked: a limb, a stick, a twig. Along z, bent a little, with stubs where it branched and ends that broke instead of being cut.
     o: {n sides, bare 0 to 1 how much bark is gone, stubs, look 'char' 'silver' 'pitch' 'green'} */
  limb(r,L,s=1,o={}){const C=this.hue(),S=this.soup(),n=o.n||(r>.018?7:r>.007?5:4),m=o.m||(L>.5?5:4),bare=o.bare??.25,look=o.look,P=[],R=[];for(let i=0;i<=m;i++){const t=i/m,k=Math.sin(t*PI);P.push([r*1.6*k*(h2(s,i,1)-.5)*(L/.5),r*1.4*k*(h2(s,i,2)-.5)*(L/.5),(t-.5)*L]);R.push(r*(1.12-.3*t)*(.92+.16*h2(s,i,3)))}
    const bk=look==='silver'?C.silver:look==='pitch'?C.pitchDk:look==='green'?mixc(C.bark,C.green,.25):C.bark,wood=look==='pitch'?C.pitch:look==='silver'?mixc(C.silver,C.sap,.3):C.sap,ring=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(m,i+1)],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t),x=[1,0,0],y=[0,1,0];return Array.from({length:n},(_,q)=>{const f=q/n*TAU+s,c=Math.cos(f)*R[i],d=Math.sin(f)*R[i];return[P[i][0]+c,P[i][1]+d,P[i][2]-(c*t[0]+d*t[1])/l*.9]})},G=P.map((_,i)=>ring(i));
    for(let i=0;i<m;i++)for(let q=0;q<n;q++){const q1=(q+1)%n,off=h2(i,q,s+4)<bare,col=this.tone(off?mixc(C.silver,wood,.4):bk,(off?.9:.76)+.3*h2(i,q,s));S.quad(G[i][q],G[i][q1],G[i+1][q1],G[i+1][q],col,this.tone(col,.92))}
    // broken ends: a ragged point of bare wood
    for(const[i,d]of[[0,-1],[m,1]]){const c=[P[i][0]+r*.3*(h2(s,i,7)-.5),P[i][1]+r*.3*(h2(s,i,8)-.5),P[i][2]+d*R[i]*(.5+.9*h2(s,i,9))];for(let q=0;q<n;q++){const q1=(q+1)%n,col=this.tone(wood,.82+.3*h2(q,i,s));d<0?S.tri(G[i][q1],G[i][q],c,col):S.tri(G[i][q],G[i][q1],c,col)}}
    // where smaller ones came off it
    for(let k=0;k<(o.stubs??(r>.012?2:1));k++){const i=1+Math.floor(h2(s,k,11)*(m-1)),a=h2(s,k,12)*TAU,l=r*(1.6+2.6*h2(s,k,13))*(o.twig?4:1),b=P[i],ca=Math.cos(a),sa=Math.sin(a),tip=[b[0]+ca*(R[i]+l),b[1]+sa*(R[i]+l),b[2]+l*.7*(h2(s,k,14)-.3)],w=R[i]*.42,base=[0,1,2].map(q=>{const f=q/3*TAU;return[b[0]+ca*R[i]*.8-sa*Math.cos(f)*w,b[1]+sa*R[i]*.8+ca*Math.cos(f)*w,b[2]+Math.sin(f)*w]}),col=this.tone(bk,.7+.3*h2(k,s,15));for(let q=0;q<3;q++)S.tri(base[q],base[(q+1)%3],tip,col,col,this.tone(wood,.9))}
    return S.geo()},
  // a handful of twigs, lying more or less the same way
  twigs(s=1,L=.3){const l=[];for(let i=0;i<6;i++){const g=this.limb(.0021+.0012*h2(s,i,1),L*(.7+.4*h2(s,i,2)),s*7+i,{n:3,m:3,stubs:1,twig:1,bare:.1});put(g,(h2(s,i,3)-.5)*.045,.004+.006*(i%3),(h2(s,i,4)-.5)*.05,0,(h2(s,i,5)-.5)*.5,0);l.push(g)}return T.mergeGeometries(l)},
  // dry grass, pulled and twisted into a wad
  grass(s=1,k=1){const C=this.hue(),S=this.soup();for(let i=0;i<26;i++){const a=h2(s,i,1)*TAU,r=.05*Math.sqrt(h2(s,i,2))*k,x=Math.cos(a)*r,z=Math.sin(a)*r,f=a+2.2*(h2(s,i,3)-.5),l=(.07+.09*h2(s,i,4))*k,w=.004+.004*h2(s,i,5),up=.012+.05*h2(s,i,6)*k,c=this.tone(mixc(C.strawDk,C.straw,h2(s,i,7)),.8+.35*h2(s,i,8)),ux=Math.cos(f+PI/2)*w,uz=Math.sin(f+PI/2)*w;S.tri([x-ux,.004+.02*h2(i,s,9)*k,z-uz],[x+ux,.004+.02*h2(i,s,9)*k,z+uz],[x+Math.cos(f)*l,up,z+Math.sin(f)*l],c,c,this.tone(C.straw,1.1))}return S.geo()},
  // old needles scraped up off the duff
  needles(s=1,k=1){const C=this.hue(),S=this.soup(),n=7,rim=Array.from({length:n},(_,i)=>{const a=i/n*TAU,r=.075*k*(.75+.5*h2(s,i,1));return[Math.cos(a)*r,.003,Math.sin(a)*r]}),top=[.01*(h2(s,2)-.5),.028*k,.01*(h2(s,3)-.5)];for(let i=0;i<n;i++)S.tri(rim[i],top,rim[(i+1)%n],this.tone(C.needle,.72+.4*h2(s,i,4)));
    for(let i=0;i<16;i++){const a=h2(s,i,5)*TAU,r=.07*k*Math.sqrt(h2(s,i,6)),x=Math.cos(a)*r,z=Math.sin(a)*r,f=h2(s,i,7)*TAU,l=.025+.03*h2(s,i,8),y=.028*k*(1-r/(.08*k))+.004,c=this.tone(h2(s,i,9)<.3?C.needleLt:C.needle,.85+.3*h2(s,i,10));S.tri([x,y,z],[x+Math.cos(f)*l,y+.008+.012*h2(s,i,11),z+Math.sin(f)*l],[x+Math.cos(f+.25)*l*.5,y+.002,z+Math.sin(f+.25)*l*.5],c)}return S.geo()},
  // one cone, on its side. Scales in rows
  cone(s=1,k=1){const C=this.hue(),S=this.soup(),n=6,rows=5,L=.07*k,ring=j=>{const t=j/rows,r=.02*k*Math.sin(Math.min(1,t*1.15+.12)*PI)*(j&1?1.12:.92)+.003;return Array.from({length:n},(_,i)=>{const a=(i+(j&1)*.5)/n*TAU;return[Math.cos(a)*r,Math.sin(a)*r+.02*k,(t-.5)*L]})},G=Array.from({length:rows+1},(_,j)=>ring(j));
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const col=this.tone(j&1?C.coneLt:C.cone,.75+.35*h2(i,j,s));S.quad(G[j][i],G[j][(i+1)%n],G[j+1][(i+1)%n],G[j+1][i],col,this.tone(col,.86))}for(let i=0;i<n;i++){S.tri(G[0][(i+1)%n],G[0][i],[0,.02*k,-L/2-.006],C.cone);S.tri(G[rows][i],G[rows][(i+1)%n],[0,.02*k,L/2+.004],C.coneLt)}return S.geo()},
  cones(s=1){const l=[];for(let i=0;i<4;i++)l.push(put(this.cone(s*3+i,.85+.3*h2(s,i,1)),(h2(s,i,2)-.5)*.1,0,(h2(s,i,3)-.5)*.1,0,h2(s,i,4)*TAU,(h2(s,i,5)-.5)*.3));return T.mergeGeometries(l)},
  // birch bark: pale outside, tan inside, rolled up the way it comes off
  bark(s=1){const C=this.hue(),S=this.soup();for(let k=0;k<3;k++){const r=.012+.008*h2(s,k,1),L=.09+.05*h2(s,k,2),turn=1.1+.6*h2(s,k,3),n=6,x0=(k-1)*.036,y0=r+.002,rot=h2(s,k,4)*.8-.4,P=(i,z)=>{const a=-PI/2+i/n*TAU*turn*.5,q=r*(1+.25*i/n),x=Math.cos(a)*q,y=Math.sin(a)*q;return[x0+x*Math.cos(rot)-z*Math.sin(rot),y0+y,x*Math.sin(rot)+z*Math.cos(rot)]};
      for(let i=0;i<n;i++){const out=h2(s,k,i)<.2?this.tone(C.birchDk,.9):this.tone(C.birch,.9+.12*h2(i,k,s)),inn=this.tone(C.birchIn,.8+.25*h2(i,s,k)),a=P(i,-L/2),b=P(i+1,-L/2),c=P(i+1,L/2),d=P(i,L/2);S.quad(a,b,c,d,out);S.quad(a,d,c,b,inn)}}return S.geo()},
  // pitch wood: slivers off an old stump, heavy and orange with resin
  pitch(s=1){const l=[];for(let i=0;i<3;i++){const g=this.sector(.016+.006*h2(s,i,1),.15+.05*h2(s,i,2),0,.9+.5*h2(s,i,3),s*5+i,{bark:0,age:0});this.paint(g,(c,q)=>mixc(mixc(this.C.pitch,this.C.pitchDk,h2(q,i,s)),c,.12));put(g,(i-1)*.028,.012,(h2(s,i,4)-.5)*.02,.3*(h2(s,i,5)-.5),.4*(h2(s,i,6)-.5),h2(s,i,7)*TAU);l.push(g)}return T.mergeGeometries(l)},
  // curls off the edge of a split, for when everything else is wet
  shave(s=1){const C=this.hue(),S=this.soup();for(let k=0;k<7;k++){const x0=(h2(s,k,1)-.5)*.07,z0=(h2(s,k,2)-.5)*.07,r=.007+.006*h2(s,k,3),w=.006+.004*h2(s,k,4),f=h2(s,k,5)*TAU,n=5,P=(i,d)=>{const a=i/n*TAU*.8,x=Math.cos(a)*r,y=r+Math.sin(a)*r+.002+k*.0015;return[x0+x*Math.cos(f)-d*Math.sin(f),y,z0+x*Math.sin(f)+d*Math.cos(f)]};for(let i=0;i<n;i++){const c=this.tone(C.sap,.88+.2*h2(i,k,s));S.quad(P(i,-w),P(i+1,-w),P(i+1,w),P(i,w),c);S.quad(P(i,-w),P(i,w),P(i+1,w),P(i+1,-w),this.tone(c,.86))}}return S.geo()},
  // a limb off a cut tree with its needles gone red, or green if it came off today
  bough(s=1,green=0,L=.8){const C=this.hue(),stem=this.limb(.011,L,s,{n:4,m:4,stubs:0,bare:.05,look:green?'green':0}),S=this.soup(),a0=green?C.green:C.needle,a1=green?C.greenLt:C.needleLt;for(let i=0;i<11;i++){const t=.12+.8*i/11,z=(t-.5)*L,side=i&1?1:-1,l=(.1+.09*h2(s,i,1))*(1.15-t*.5),a=side*(1+.5*h2(s,i,2)),up=.02+.05*h2(s,i,3),w=l*.34,B=[0,.008,z],E=[Math.sin(a)*l,up,z+Math.cos(a)*l*.6],M=[Math.sin(a)*l*.5,up*.8+.012,z+Math.cos(a)*l*.3],nx=Math.cos(a)*w,nz=-Math.sin(a)*w*.6,Lp=[M[0]+nx,up*.4,M[2]+nz],Rp=[M[0]-nx,up*.4,M[2]-nz],k=.75+.4*h2(s,i,4),d=this.tone(a0,k),e=this.tone(a1,k*1.1);S.tri(B,Lp,M,d,d,e);S.tri(Lp,E,M,d,e,e);S.tri(E,Rp,M,e,d,e);S.tri(Rp,B,M,d,d,e)}return T.mergeGeometries([stem,S.geo()])},
  // an armload of brush is a few of those
  brush(s=1,green=1){const l=[];for(let i=0;i<4;i++)l.push(put(this.bough(s*3+i,green,.7+.25*h2(s,i,1)),(h2(s,i,2)-.5)*.18,.03+.045*i,(h2(s,i,3)-.5)*.12,.12*(h2(s,i,4)-.5),.7*(h2(s,i,5)-.5),0));return T.mergeGeometries(l)},
  /* A rock, flat side down. k: which one. smooth: out of a creek, with the corners worn off. cut: broken in half, the new face pale. Half a metre across until it's scaled */
  rock(k=1,cols=['#6d7271','#8d918d'],smooth_=0,cut=0){const g=raw(new T.IcosahedronGeometry(.5,1)),P=g.attributes.position,planes=[];for(let i=0;i<(smooth_?2:6);i++){const a=(i+.8*h2(k,i,1))/6*TAU*1.618,y=-.25+.9*h2(k,i,2),r=Math.sqrt(Math.max(.05,1-y*y));planes.push([Math.cos(a)*r,y,Math.sin(a)*r,.3+.14*h2(k,i,3)])}
    for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const n=.8+.34*h2(Math.round(x*9),Math.round(y*9)+k,Math.round(z*9))*(smooth_?.45:1);x*=n*(1+.25*(h2(k,7)-.5));y*=n*(.62+.2*h2(k,8));z*=n*(1+.25*(h2(k,9)-.5));for(const q of planes){const d=x*q[0]+y*q[1]+z*q[2]-q[3];if(d>0){x-=q[0]*d;y-=q[1]*d;z-=q[2]*d}}if(cut&&x>.04)x=.04+.012*h2(Math.round(y*14),Math.round(z*14),k);P.setXYZ(i,x,Math.max(-.14,y),z)}
    const a=lin(cols[0]),b=lin(cols[1]),e=this.hue().soil,pale=mixc(b,lin(HUE.bone),.45);return withColor(g,(x,y,z,i,yc)=>{const f=h2(Math.round(yc*6)+i*.011,k,4);let v=scalec(mixc(a,b,f),.9+.2*h2(i,k));if(cut){const P2=g.attributes.position,q=i*3;if(P2.getX(q)>.035&&P2.getX(q+1)>.035&&P2.getX(q+2)>.035)v=scalec(pale,.92+.14*h2(i,k,5))}return mixc(e,v,smooth(-.13,-.02,yc))})},
  // charcoal: a lump of it, cracked into blocks
  coal(k=1){const g=raw(new T.IcosahedronGeometry(.5,0)),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=.7+.6*h2(Math.round(x*7),Math.round(y*7)+k,Math.round(z*7));P.setXYZ(i,x*n,Math.max(-.2,y*n*.7),z*n)}return withColor(g,(x,y,z,i)=>this.tone(h2(i,k)<.25?this.hue().charHi:this.hue().char,.8+.5*h2(i,k,2)))},
  // an old stump gone grey, with the heart of it still full of pitch
  stump(s=1){const C=this.hue(),S=this.soup(),n=9,r=.2+.06*h2(s,1),H=.34+.2*h2(s,2),ring=(y,k,jag)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,q=r*k*(.86+.28*h2(s,i,3));return[Math.cos(a)*q,y+(jag?H*.34*h2(s,i,4):0),Math.sin(a)*q]}),A=ring(-.08,1.5),B=ring(.1,1.08),D=ring(H*.62,.92,1),top=[r*.2*(h2(s,5)-.5),H*.5,r*.2*(h2(s,6)-.5)];
    for(let i=0;i<n;i++){const j=(i+1)%n,c=this.tone(h2(s,i,7)<.3?C.barkGy:C.silver,.72+.3*h2(i,s,8));S.quad(A[i],B[i],B[j],A[j],this.tone(c,.85));S.quad(B[i],D[i],D[j],B[j],c);S.tri(D[i],top,D[j],this.tone(mixc(C.pitch,C.pitchDk,h2(i,s,9)),.75+.3*h2(s,i,10)))}return S.geo()},
  // a birch that came down years ago. The wood's gone soft and the bark hasn't noticed
  birch(s=1,L=1.5){const g=this.sector(.085+.03*h2(s,1),L,0,TAU,s,{birch:1,age:.9}),C=this.hue(),S=this.soup();for(let i=0;i<5;i++){const z=(h2(s,i,2)-.5)*L*.8,a=h2(s,i,3)*PI,r=.1,l=.05+.04*h2(s,i,4),P=(da,q)=>[Math.cos(a+da)*(r+q),Math.sin(a+da)*(r+q)+.0,z],c=this.tone(C.birch,.95),d=this.tone(C.birchIn,.9);S.quad(P(0,0),P(.25,.02),[...P(.25,.02).slice(0,2),z+l],[...P(0,0).slice(0,2),z+l],c);S.quad(P(0,0),[...P(0,0).slice(0,2),z+l],[...P(.25,.02).slice(0,2),z+l],P(.25,.02),d)}return T.mergeGeometries([g,S.geo()])},
  // run a colour through every corner of a shape. f: (what it was, which triangle) => what it is
  paint(g,f){if(!g.attributes.color)withColor(g,()=>[1,1,1]);const c=g.attributes.color.array;for(let i=0;i<c.length;i+=9){const k=f([c[i],c[i+1],c[i+2]],i/9);for(let v=0;v<9;v+=3){c[i+v]=k[0];c[i+v+1]=k[1];c[i+v+2]=k[2]}}return g},

  /* tools. Each lies along z with its working end forward, the way it sits in a hand */
  axe(){const C=this.hue(),S=this.soup(),L=.7,pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push([0,.012*Math.sin(t*PI*1.5)-.004,(t-.5)*L])}const h=this.paint(pipe(pts,[.017,.0155,.014,.0135,.014,.016,.018],6),(c,q)=>this.tone(C.haft,.82+.3*h2(q,3)));h.scale(.72,1.25,1);
    // the head, side on: poll at the back, cheeks drawn down to the bit
    const z=L/2-.055,prof=[[-.045,.032],[-.045,-.03],[.005,-.034],[.075,-.062],[.098,-.004],[.075,.056],[.005,.034]],w=y=>.0115,X=q=>q[0]>.06?.0016:q[0]>0?.0105:.0125;for(let i=0;i<prof.length;i++){const a=prof[i],b=prof[(i+1)%prof.length],k=this.tone(b[0]>.07||a[0]>.07?C.edge:C.steel,.8+.3*h2(i,5));S.quad([X(a),a[1],z+a[0]],[X(b),b[1],z+b[0]],[-X(b),b[1],z+b[0]],[-X(a),a[1],z+a[0]],k)}
    for(const sd of[1,-1])for(let i=1;i<prof.length-1;i++){const a=prof[0],b=prof[i],d=prof[i+1],k=this.tone(d[0]>.07?mixc(C.steel,C.edge,.5):C.steelDk,.85+.25*h2(i,sd,6)),P=q=>[sd*X(q),q[1],z+q[0]];sd>0?S.tri(P(a),P(d),P(b),k):S.tri(P(a),P(b),P(d),k)}
    const head=S.geo();head.rotateZ(PI/2);return T.mergeGeometries([h,head])},
  shovel(){const C=this.hue(),S=this.soup(),L=1.05,h=this.paint(pipe([[0,0,-L/2],[0,0,.02],[0,.012,.2],[0,.02,.27]],[.0165,.0155,.015,.014],6),(c,q)=>this.tone(C.haft,.8+.3*h2(q,4))),g=this.paint(pipe([[-.055,0,-L/2+.01],[.055,0,-L/2+.01]],.015,5),(c,q)=>this.tone(C.haft,.8+.25*h2(q,5)));
    // the blade: dished, with a point, and a step to put your boot on
    const rows=[[.27,.075],[.34,.098],[.44,.094],[.52,.06],[.565,.0]],at=(z,x,w)=>[x,.022-.03*(1-(x/Math.max(w,.01))**2)-(z-.27)*.05,z];for(let i=0;i<rows.length-1;i++){const[z0,w0]=rows[i],[z1,w1]=rows[i+1];for(let j=0;j<4;j++){const u0=-1+j/2,u1=-1+(j+1)/2,a=at(z0,u0*w0,w0),b=at(z0,u1*w0,w0),c=at(z1,u1*w1,w1),d=at(z1,u0*w1,w1),k=this.tone(i>2?C.edge:C.steel,.72+.3*h2(i,j,6));S.quad(a,b,c,d,k);S.quad(a,d,c,b,this.tone(C.steelDk,.9+.2*h2(j,i,7)))}}
    return T.mergeGeometries([h,g,S.geo()])},
  // twenty litres of water, and a can of whatever the truck burns
  jug(fuel){const C=this.hue(),k=fuel?C.can:C.jug,body=this.paint(withColor(chunk(.17,.33,.3,.03),()=>k),(c,q)=>this.tone(c,.86+.2*h2(q,fuel?3:5))),l=[put(body,0,.165,0)];
    if(fuel){for(const x of[-.05,0,.05])l.push(this.paint(withColor(pipe([[x,.33,-.09],[x,.375,-.07],[x,.375,.02],[x,.33,.04]],.008,4),()=>k),c=>this.tone(c,.8)));l.push(put(this.paint(withColor(cyl(.022,.05,7),()=>C.steelDk),c=>c),0,.35,.105,.5));for(const s of[1,-1])l.push(put(this.paint(withColor(chunk(.004,.2,.2,.002),()=>k),c=>this.tone(c,.78)),s*.086,.17,0,0,0,PI/4))}
    else{l.push(this.paint(withColor(pipe([[0,.33,-.08],[0,.385,-.06],[0,.385,.04],[0,.33,.06]],.011,5),()=>k),c=>this.tone(c,.85)));l.push(put(this.paint(withColor(cyl(.03,.03,8),()=>C.steelDk),c=>c),0,.345,.115))}return T.mergeGeometries(l)},
  /* one of anything, by what it is. p: a piece from ember.js, or {k, d, L, s, look}. Sticks, limbs and logs lie along z */
  of(p){const k=p.k,s=p.s||1,K=Ember.K[k];switch(k){case'grass':return this.grass(s);case'needles':return this.needles(s);case'cone':return this.cones(s);case'bark':return this.bark(s);case'pitch':return this.pitch(s);case'shave':return this.shave(s);case'twig':return this.twigs(s);case'slash':return this.bough(s,0,.9);case'brush':return this.brush(s,p.look!=='red');
      case'stick':return this.limb((p.d||K.d)/2,p.L||K.L,s,{look:p.look,bare:p.look?0:.22});case'limb':return this.limb((p.d||K.d)/2,p.L||K.L,s,{look:p.look,n:8,bare:p.look?0:.3});
      case'round':return this.sector((p.d||K.d)/2,p.L||K.L,0,TAU,s,{age:p.age??.2,birch:p.look==='birch'});case'split':{const f=p.f||4,r=p.r||(p.d||K.d)*.82;return this.sector(r,p.L||K.L,0,TAU/f,s,{age:p.age??.1})}}return this.limb(.01,.3,s)}
};

/* Where it lies, what's in your arms and what's in the back. An item is a piece from ember.js with a spot on the ground: {k,x,z,yaw,s,m,d,L,w,wet,look},
   and a rock has r and rk instead. What lies around is worked out from the word the mountain was made from, ten metres at a time, so it's the same every time
   and only what you've taken needs remembering. R is the record for this map, and camp.js keeps it. */
const Wood={
  CELL:10,cells:new Map(),R:null,taken:new Set(),bed:[],seed:0,
  // heavier than this and it stays where it is. An armload is this much
  LIFT:45,ARMS:13,
  ROCKS:{red:['#9a5f45','#b7835f'],idaho:['#6d7271','#9a9d98'],granite:['#767a78','#a9aca6'],burn:['#4c4a47','#77736c']},
  cols(){return this.ROCKS[App.world?.map]||this.ROCKS.idaho},
  rockKg:r=>Math.round(4/3*PI*r*r*r*2650*.7*10)/10,
  // loose items weigh what's in them plus their water
  kg(p){return p.k==='rock'?this.rockKg(p.r):p.m+(p.w||0)},
  // cubic feet in the back, stacked the way people stack things
  ft(p){return this.kg(p)/(p.k==='rock'?1600:p.k==='round'||p.k==='split'?280:130)*35.3},
  is:{wood:p=>p.k!=='rock',tinder:p=>Ember.K[p.k]?.tier===0},
  name(p){return p.k==='rock'?p.r>.14?'big rock':'rock':Ember.K[p.k]?.name||'wood'},

  /* ---------- what's on the ground ---------- */
  open(R){this.R=R;R.taken||=[];R.loose||=[];R.stacks||=[];this.taken=new Set(R.taken);this.drop_cells();this.seed=hash(App.map+'|'+App.seed);this.dirty=true},
  drop_cells(){for(const c of this.cells.values())this.free(c.mesh);this.cells.clear()},
  forget(){this.drop_cells();this.free(this.loose);this.loose=this.scene=null;this.dirty=true},
  free(m){if(!m)return;m.removeFromParent();m.geometry.dispose()},
  // snow that's deep enough to lose a stick in
  snowed(){return AIR[81]>.55||(App.trail?.L.deep||0)*AIR[81]>.03},
  hidden(p){return this.snowed()&&!['limb','round','stump','rock'].includes(p.k)||p.k==='rock'&&p.r<.09&&this.snowed()},
  // a piece, as wet as the day is
  piece(k,o={}){const hour=App.trail?.L.hour||'midday',D=Ember.damp(k,clamp(AIR[80],0,1),hour,this.snowed()?1:0),mc=o.mc??D.mc*(.85+.3*((o.s||1)*.618%1));return{...Ember.piece(k,{...o,mc}),wet:o.wet??D.wet}},
  cell(i,j){const K=i+','+j;let c=this.cells.get(K);if(c)return c;const W=App.world,R=rng((this.seed^Math.imul(i+7919,73856093)^Math.imul(j+104729,19349663))>>>0),S=this.CELL,x0=i*S,z0=j*S,L=[];c={items:L,mesh:null,i,j};this.cells.set(K,c);
    const lim=W.open_?1/0:W.big?1000:W.half-3,red=W.map==='red'||W.open_&&W.what(x0+S/2,z0+S/2)===4,yard=W.map==='yard';if(yard||Math.abs(x0+S/2)>lim||Math.abs(z0+S/2)>lim)return c;
    let n=0;
    const put=(k,x,z,o={})=>{const id=K+','+(n++),a=R(),b=R();if(this.taken.has(id))return;const s=W.surface(x,z);if(W.water!=null&&W.isWater(x,z)||s===CONCRETE||s===ICE)return;if(k!=='rock'&&(s===ROCK&&(red||a<.8)||W.bare?.(x,z)))return;const p=k==='rock'?{k,r:o.r,rk:o.rk,smooth:o.smooth,wet:o.wet||0,s:1+Math.floor(a*997),m:0,w:0}:k==='stump'?{k,s:1+Math.floor(a*997),m:40,w:6}:this.piece(k,{...o,s:1+Math.floor(a*997)});p.id=id;p.x=x;p.z=z;p.yaw=b*TAU;L.push(p)};
    const spot=()=>[x0+R()*S,z0+R()*S],burnt=W.burn?W.burnt(x0+S/2,z0+S/2):0,char=burnt>.35?'char':undefined,
      unit=W.units?.find(u=>Math.hypot(x0+S/2-u.x,z0+S/2-u.z)<u.r*.9),cut=unit?.kind,damp=!red&&W.flat?W.flat.at(x0+S/2,z0+S/2):0;
    // under the trees: what they've let go of
    let trees=0;for(const t of W.treesNear(x0+S/2,z0+S/2,S*.71)){if(t.x<x0||t.x>=x0+S||t.z<z0||t.z>=z0+S||trees++>6)continue;const many=3+Math.floor(R()*4);for(let q=0;q<many;q++){const a=R()*TAU,r=.45+R()*R()*2.6,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r,v=R();
        if(v<.34)put('stick',x,z,{look:char,L:.35+.45*R(),d:.014+.016*R()});else if(v<.56)put('twig',x,z,{look:char});else if(v<.66)put(char?'stick':'cone',x,z,{look:char});else if(v<.77)put(char||red?'stick':'needles',x,z,{look:char});else if(v<.94)put('limb',x,z,{look:char||(v<.82?'silver':undefined),L:.55+.5*R(),d:.035+.035*R()});else if(v<.965&&!char&&!red)put('bark',x,z);else put('pitch',x,z)}}
    if(burnt>.3){const many=Math.floor(3+burnt*6*R());for(let q=0;q<many;q++){const[x,z]=spot(),v=R();put(v<.45?'limb':'stick',x,z,{look:'char',mc:.08})}}
    if(cut==='fresh'){for(let q=0,m=6+R()*7;q<m;q++){const[x,z]=spot(),v=R();put(v<.36?'slash':v<.7?'stick':v<.93?'limb':'pitch',x,z,v<.36?{mc:.22+.3*R()}:{})}if(R()<.5)put('stump',...spot())}
    else if(cut){for(let q=0,m=R()*(cut==='young'?3:4);q<m;q++){const[x,z]=spot(),v=R();put(v<.4?'stick':v<.7?'limb':v<.86?'twig':'pitch',x,z,{look:v<.7?'silver':undefined})}if(R()<.3)put('stump',...spot())}
    {const[x,z]=spot(),s=W.surface(x,z),wet=W.creekNear?.(x,z)&&W.cd<W.cw+4;
      // grass in the open, a stick here and there anywhere, an old round or a stump now and then
      if(s===GRASS)for(let q=0,m=1+R()*3;q<m;q++)put('grass',x+R()*4-2,z+R()*4-2);for(let q=0,m=red?R()+.3:1+R()*2.5;q<m;q++)put(R()<.75?'stick':'limb',...spot(),{look:red?'silver':char,L:.35+.4*R(),d:undefined});if(R()<.035&&!red)put('round',...spot(),{d:.2+.1*R(),look:R()<.3?'silver':undefined,mc:.18+.25*R()});if(R()<.05)put('stump',...spot());if(damp>.3&&R()<.1){const q=spot();put('limb',q[0],q[1],{look:'birch',d:.09,L:1.1});put('bark',q[0]+.4,q[1]+.3)}
      // rocks: thick in gravel and along the water, few in the duff
      const many=Math.floor((wet?5:s===GRAVEL?4.5:s===ROCK?2.5:s===MUD||s===DUFF?.8:1.6)*R()+(wet?1:.25));for(let q=0;q<many;q++){const v=R(),r=v<.6?.055+.035*R():v<.9?.1+.05*R():.15+.05*R(),px=x+R()*6-3,pz=z+R()*6-3,creek=W.creekNear?.(px,pz)&&W.cd<W.cw+2.5;put('rock',px,pz,{r,rk:1+Math.floor(R()*23),smooth:creek?1:0,wet:creek?1:0})}}
    return c},
  take(p){if(p.id){this.taken.add(p.id);this.R.taken.push(p.id);if(this.R.taken.length>1500)this.taken.delete(this.R.taken.shift());const c=this.cells.get(p.id.split(',').slice(0,2).join(','));if(c){const i=c.items.indexOf(p);if(i>=0)c.items.splice(i,1);this.free(c.mesh);c.mesh=null}}else{const i=this.R.loose.indexOf(p);if(i>=0)this.R.loose.splice(i,1);this.dirty=true}this.save()},
  save(){Camp.stale=true},
  // set something down to stay. Too many lying around and the oldest goes
  lay(p,x,z,yaw=p.yaw||0){const q={...p,x,z,yaw};delete q.id;delete q.y;q.a=0;q.e=0;this.R.loose.push(q);while(this.R.loose.length>90)this.R.loose.shift();this.dirty=true;this.save();return q},
  // everything you could put your hands on near a spot
  near(x,z,r=2){const o=[],S=this.CELL;for(let i=Math.floor((x-r)/S);i<=Math.floor((x+r)/S);i++)for(let j=Math.floor((z-r)/S);j<=Math.floor((z+r)/S);j++)for(const p of this.cell(i,j).items)if(Math.hypot(p.x-x,p.z-z)<r&&!this.hidden(p))o.push(p);for(const p of this.R.loose)if(Math.hypot(p.x-x,p.z-z)<r)o.push(p);return o},
  // where its bottom rests
  height(p){if(p.y!=null)return p.y;const W=App.world,y=W.ground(p.x,p.z);/* only remembered once the ground there is the sharp kind */if(this.sharp(p.x,p.z))p.y=y;return y},
  sharp(x,z){const W=App.world;return!W.big||W.near.has(x,z)},

  /* ---------- drawing ---------- */
  mat(){return this.M??=matte('#ffffff',{vertexColors:true,roughness:.93,side:T.DoubleSide})},
  geo(p){const g=p.k==='rock'?Grain.rock(p.rk||1,this.cols(),p.smooth,p.cut).scale(p.r*2,p.r*2,p.r*2):p.k==='stump'?Grain.stump(p.s):p.look==='birch'&&p.k==='limb'?Grain.birch(p.s,p.L):Grain.of(p);return g},
  // how far up off the ground its middle goes
  lift(p){return p.k==='rock'?p.r*.24:p.k==='stick'?p.d*.55:p.k==='limb'?p.d*.6:p.k==='round'?p.L/2:p.k==='split'?(p.d||.085)*.25:p.k==='pitch'?.008:p.k==='slash'||p.k==='brush'?.03:0},
  // one shape out of a lot of them. Colours and corners are all any of them need
  fuse(l){if(!l.length)return null;for(const g of l)for(const k in g.attributes)if(k!=='position'&&k!=='color')g.deleteAttribute(k);const g=T.mergeGeometries(l.map(q=>q.index?q.toNonIndexed():q));g.computeVertexNormals();return g},
  // on the ground at a spot, tipped the way the ground is
  place(g,p,x=p.x,y,z=p.z){const W=App.world,up=V3((W.ground(x-.25,z)-W.ground(x+.25,z))*2,1,(W.ground(x,z-.25)-W.ground(x,z+.25))*2).normalize(),Q=new T.Quaternion().setFromUnitVectors(V3(0,1,0),up),Y=new T.Quaternion().setFromAxisAngle(V3(0,1,0),p.yaw||0);if(p.k==='round'&&!p.flat){Y.multiply(new T.Quaternion().setFromAxisAngle(V3(1,0,0),PI/2))}
    return g.applyMatrix4(new T.Matrix4().compose(V3(x,y??this.height(p)+this.lift(p)*(this.snowed()?.4:1),z),Q.multiply(Y),V3(1,1,1)))},
  mesh(l,shadow=true){const g=this.fuse(l);if(!g)return null;const m=new T.Mesh(g,this.mat());m.castShadow=false;m.receiveShadow=shadow;m.matrixAutoUpdate=false;g.computeBoundingSphere();return m},
  // the litter around you while you're on foot, and everything that's been set down, always
  draw(scene,x,z,afoot){if(this.scene!==scene){this.drop_cells();this.free(this.loose);this.loose=null;this.scene=scene;this.dirty=true}
    const white=this.snowed();if(white!==this.white){this.white=white;this.drop_cells();this.dirty=true}
    if(afoot){const S=this.CELL,r=23,need=[];for(let i=Math.floor((x-r)/S);i<=Math.floor((x+r)/S);i++)for(let j=Math.floor((z-r)/S);j<=Math.floor((z+r)/S);j++)if(Math.hypot((i+.5)*S-x,(j+.5)*S-z)<r&&this.sharp((i+.5)*S,(j+.5)*S)){const c=this.cells.get(i+','+j);if(!c||!c.mesh&&c.items.length)need.push([Math.hypot((i+.5)*S-x,(j+.5)*S-z),i,j])}
      // a couple a frame, nearest first, so getting out doesn't stall
      need.sort((a,b)=>a[0]-b[0]);for(const[,i,j]of need.slice(0,2)){const c=this.cell(i,j);if(!c.mesh&&c.items.length){c.mesh=this.mesh(c.items.filter(p=>!this.hidden(p)).map(p=>this.place(this.geo(p),p)));if(c.mesh)scene.add(c.mesh)}}
      for(const[k,c]of this.cells)if(Math.hypot((c.i+.5)*S-x,(c.j+.5)*S-z)>r+14){this.free(c.mesh);this.cells.delete(k)}}
    else if(this.cells.size)this.drop_cells();
    if(this.rough?.some(p=>this.sharp(p.x,p.z)))this.dirty=true;
    if(this.dirty&&this.R){this.dirty=false;this.free(this.loose);/* what's far off sits on the rough ground, and gets set again when the sharp ground reaches it */this.rough=this.R.loose.filter(p=>!this.sharp(p.x,p.z)).concat(this.R.stacks.filter(s=>!this.sharp(s.x,s.z)));const l=this.R.loose.map(p=>this.place(this.geo(p),p));for(const s of this.R.stacks)this.pile(l,s);this.loose=this.mesh(l);if(this.loose)scene.add(this.loose)}},

  /* ---------- stacks ---------- */
  // where each one sits: rows of them, every other course turned across the last
  pile(out,s){const W=App.world,y0=W.ground(s.x,s.z);let y=y0,i=0,course=0;const l=s.items;while(i<l.length){const d=Math.max(.05,...l.slice(i,i+4).map(p=>this.thick(p))),row=l.slice(i,i+Math.max(2,Math.min(6,Math.floor(.5/d)))),turn=(s.yaw||0)+(course&1?PI/2:0),ux=Math.cos(turn),uz=-Math.sin(turn);row.forEach((p,k)=>{const o=(k-(row.length-1)/2)*d*1.06,g=this.geo(p);g.applyMatrix4(new T.Matrix4().makeRotationY(turn));g.translate(s.x+ux*o,y+d*.5,s.z+uz*o);out.push(g)});y+=d*.92;i+=row.length;course++}s.top=y-y0},
  thick(p){return p.k==='round'?p.d:p.k==='split'?p.d||.085:p.k==='limb'?p.d*1.3:p.k==='stick'?p.d*2.2:.07},
  stack(items,x,z,yaw){const R=this.R;let s=R.stacks.find(s=>Math.hypot(s.x-x,s.z-z)<1.1);if(!s){s={x,z,yaw,items:[]};R.stacks.push(s);while(R.stacks.length>6)R.stacks.shift()}for(const p of items){const q={...p};delete q.id;delete q.x;delete q.z;delete q.y;s.items.push(q)}while(s.items.length>60)s.items.shift();this.dirty=true;this.save();return s},

  /* ---------- your arms ---------- */
  get mine(){const h=Foot.hands;return h?.wood?h:null},
  free_(){return!Foot.hands||!!Foot.hands.wood},
  // will this go in with what you've got already?
  fits(p){const h=this.mine;if(Foot.hands&&!h)return false;const kg=this.kg(p);if(!h)return kg<=this.LIFT;if((h.kind==='rock')!==(p.k==='rock'))return false;return h.kg+kg<=this.ARMS&&h.items.length<24},
  arms(items){if(!items.length){Foot.hands=null;this.show();return}const kg=items.reduce((s,p)=>s+this.kg(p),0),rock=items[0].k==='rock';
    // tinder on top, then sticks, then the heavy stuff, so what goes on the fire first is what you'd reach for first
    if(!rock)items.sort((a,b)=>Ember.K[a.k].tier-Ember.K[b.k].tier||this.kg(a)-this.kg(b));
    Foot.hands={wood:true,kind:rock?'rock':'wood',n:items.length,kg,items,down:at=>this.down(at)};this.show()},
  // put the lot down where you're standing
  down(at){const l=this.mine?.items||Foot.hands?.items||this.held||[];if(!l.length)return;const rock=l[0].k==='rock';if(rock)for(const p of l)this.lay(p,at[0]+(Math.random()-.5)*.5,at[2]+(Math.random()-.5)*.5);else this.stack(l,at[0]+Math.sin(Foot.yaw)*.6,at[2]+Math.cos(Foot.yaw)*.6,Foot.yaw);Foot.hands=null;this.show()},
  // pick something up, and whatever else like it is lying right there
  pick(p){if(p.k==='stump')return;const tier=q=>q.k==='rock'?q.r>.09?9:8:Ember.K[q.k].tier,l=[...(this.mine?.items||[])];if(!this.fits(p))return;this.take(p);l.push(p);
    let kg=l.reduce((s,q)=>s+this.kg(q),0);if(tier(p)<9)for(const q of this.near(p.x,p.z,p.k==='rock'?.4:.8)){if(q.k==='stump'||tier(q)!==tier(p)||l.length>=(p.k==='rock'?6:14)||kg+this.kg(q)>this.ARMS)continue;this.take(q);l.push(q);kg+=this.kg(q)}
    this.arms(l);Camp.snd(p.k==='rock'?'rockset':'sticks',p.k==='rock'?.6:1,p.k==='rock'?1.15:1);Coach.once?.(p.k==='rock'?'rock':'wood',p.k==='rock'?'Set rocks down close together and they make a ring.':'A fire takes grass or needles, then twigs, then sticks. Start it anywhere.')},
  // hand over one, off the top
  one(){const h=this.mine;if(!h)return null;const l=[...h.items],p=l.shift();this.arms(l);return p},
  all(){const h=this.mine;if(!h)return[];const l=h.items;Foot.hands=null;this.show();return l},
  // what you see in your arms
  show(){const rig=Foot.rig;if(this.view){this.free(this.view);this.view=null}const h=this.mine;this.held=h?.items||null;if(!h||!rig)return;const l=[],rock=h.kind==='rock';
    h.items.slice(0,9).forEach((p,i)=>{const g=this.geo(p);if(rock)g.translate((h.n>1?(i%3-1)*p.r*1.7:0),(i/3|0)*p.r*1.2-Math.max(0,p.r-.1),(i%2)*.05);else{g.rotateY(PI/2+(h2(i,p.s)-.5)*.5);g.translate((h2(p.s,i,2)-.5)*.14,(i/3|0)*.055+(i%3)*.012,(i%3-1)*.075)}l.push(g)});
    const m=this.mesh(l,false);if(!m)return;m.position.set(-.05,rock?-.37:-.35,rock?.7:.76);m.rotation.set(0,rock?0:-.15,0);m.matrixAutoUpdate=true;rig.add(m);this.view=m},

  /* ---------- cutting it up, over in the trees ---------- */
  // rounds or brush off a felled tree. kg: what all of it weighs, green
  drop(kind,n=1,kg,at,mc=.4){if(!this.R||!at)return;const x0=at[0]??at.x,z0=at[2]??at.z;n=clamp(Math.round(n)||1,1,24);const each=(kg||n*(kind==='rounds'?9:6))/n;
    for(let i=0;i<n;i++){const a=i*2.4+h2(i,x0)*.6,r=.25+.22*Math.sqrt(i),s=1+Math.floor(h2(i,x0,z0)*997);
      if(kind==='rounds'){const L=.4,d=clamp(Math.sqrt(each/(1+mc)/(430*L*PI/4)),.1,.6);this.lay({...Ember.piece('round',{d,L,mc,s}),...(mc>.3?{green:1}:{})},x0+Math.cos(a)*r,z0+Math.sin(a)*r,h2(i,7,s)*TAU)}
      else this.lay({...Ember.piece('brush',{m:each/2.05,mc:1.05,s}),green:1},x0+Math.cos(a)*r,z0+Math.sin(a)*r,h2(i,7,s)*TAU)}},
  // how many swings this round wants
  swings(p){return 1+(p.d>.23?1:0)+(p.w/p.m>.45?1:0)+(p.d>.34?1:0)+(h2(p.s,3)<.25?1:0)},
  // one swing of the axe. True when it goes through: the round's gone and there are splits where it stood
  split(p){p.hit=(p.hit||0)+1;if(p.hit<this.swings(p)){this.save();return false}this.take(p);const n=p.d>.3?8:p.d>.15?4:2,x=p.x,z=p.z;
    for(let i=0;i<n;i++){const a=(i+.5)/n*TAU+(p.yaw||0),m=p.m/n,q={...Ember.piece('split',{d:Math.max(.04,p.d*Math.sqrt(1.27/n)*.8),L:p.L,m:m/(1+0),mc:p.w/p.m,s:p.s*11+i,look:p.look}),wet:p.wet*.3,f:n,r:p.d/2};q.m=q.m0=m;q.w=p.w/n;const R=p.d*.5+.14;this.lay(q,x+Math.cos(a)*R,z+Math.sin(a)*R,-a+PI/2+(h2(p.s,i)-.5)*.6)}
    return true},

  /* ---------- in the back ---------- */
  // cubic feet the bed will take, less what you packed
  room(){const o=App.view?.spec||Shop.o;return Math.max(4,Hold.room(o)-(App.job?Hold.space(App.job.pack,o.tires):0))},
  used(l=this.bed){return l.reduce((s,p)=>s+this.ft(p),0)},
  get lb(){return this.bed.reduce((s,p)=>s+this.kg(p),0)/LB},
  // the floor of it, in the truck's own metres
  floor(P,o){const[hw,y,z]=Hold.bed(o);return{hw:Math.max(.3,hw*IN),y:y*IN-P.hs,z:P.xs-z*IN}},
  open_(o){return['pickup','kei','flatfender','buggy','cat','tub','bare'].includes(o.body.style)||o.body.parts.some(p=>p.includes('roof rack'))},
  /* the weight of it, on the truck you've got right now: its mass goes on, and gravity pulls on it where it sits. The springs are the same springs, so it squats */
  weigh(S,o){let G=S.hauling;const kg=this.bed.reduce((s,p)=>s+this.kg(p),0);if(!G){if(!kg)return;G=S.hauling={kg:0,l:[0,0,0],m0:S.ch.m,I0:[...S.ch.I]};const step=S.step,A=[0,0,0];S.step=function(c){const H=this.hauling;if(H.kg){const x=this.ch.x,F=H.kg*GRAV;this.ch.at(H.l,A);this.ch.push(0,-F,0,A);this.ch.push(0,F,0,x)}return step.call(this,c)}}
    const F=this.floor(S.P,o);G.kg=kg;G.l=[0,F.y+.2,F.z];S.ch.m=G.m0+kg;const[,y,z]=G.l;S.ch.I=[G.I0[0]+kg*(y*y+z*z),G.I0[1]+kg*(z*z+.1),G.I0[2]+kg*(y*y+.1)]},
  // and the look of it: whatever it is, stacked from the front of the bed back
  load(view,o){if(this.cargo&&this.cargo.parent!==view.body){this.free(this.cargo);this.cargo=null}const key=this.bed.length+':'+this.bed.reduce((s,p)=>s+this.kg(p),0).toFixed(1);if(this.cargo&&this.cargo.key===key)return;this.free(this.cargo);this.cargo=null;if(!this.bed.length)return;
    const F=this.floor(view.P,o),l=[];let x=-F.hw+.08,y=0,zed=0,row=0;for(const p of this.bed.slice(-60)){const d=p.k==='rock'?p.r*1.7:this.thick(p)*1.1,L=p.k==='rock'?d:p.k==='round'?p.d:Math.min(.55,p.L||.4);if(x+d>F.hw-.04){x=-F.hw+.08;y+=row*.9;row=0;if(y>.34){y=0;zed+=.45}}const g=this.geo(p);g.translate(x+d/2,F.y+y+d*(p.k==='rock'?.2:.5),F.z-zed+(h2(p.s,4)-.5)*.06);x+=d;row=Math.max(row,d);l.push(g)}
    const m=this.mesh(l);if(!m)return;m.key=key;view.body.add(m);this.cargo=m},
  // over she goes, and it goes with her: out on the ground beside the truck
  spill(S,o){if(!this.bed.length||!this.open_(o))return false;const R=S.ch.R,x=S.ch.x,side=R[3]<0?1:-1,hx=R[0]*side,hz=R[6]*side,l=Math.hypot(hx,hz)||1;let i=0;for(const p of this.bed){const d=S.P.half+.5+h2(i,p.s)*1.8,along=(h2(p.s,i,2)-.5)*2.4;this.lay(p,x[0]+hx/l*d-hz/l*along,x[2]+hz/l*d+hx/l*along,h2(i,3,p.s)*TAU);i++}this.bed.length=0;this.save();return true}
};
