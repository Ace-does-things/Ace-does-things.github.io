/* Every pipe on the engine you're building: how the air gets in, how the exhaust gets out, fuel lines, mufflers. Turbos and coolers are in boost.js.
   A pipe is a list of places it goes through. It runs straight from one to the next and turns on a true radius, the way a bender makes one, so nothing is squashed or
   kinked. Exhaust and intake tubes have a wall, and whatever would stick out in front of the cut is sliced off with the rest of the engine.
   Metres, the same way round as cutaway.js: x across, y up, the front of the engine at +z. */
"use strict";
const Plumb=(()=>{
  const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],less=(a,b)=>plus(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],far=a=>Math.sqrt(dot(a,a)),gap=(a,b)=>far(less(a,b)),unit=a=>{const l=far(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},
    cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mid=(a,b,k=.5)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];

  /* Straight runs joined by real bends of radius R, or as near to it as the straights on either side have room for. A place can carry its own radius as a fourth number */
  const way=(P,R,step=.26)=>{P=P.filter((p,i)=>!i||far(less(p,P[i-1]))>1e-6);const n=P.length,o=[P[0].slice(0,3)],C=[];
    for(let i=1;i<n-1;i++){const a=unit(less(P[i],P[i-1])),b=unit(less(P[i+1],P[i])),q=Math.acos(clamp(dot(a,b),-1,1));C[i]={a,b,q,t:q>.02?(P[i][3]??R)*Math.tan(Math.min(q,3)/2):0,k:1}}
    for(let i=1;i<n;i++){const l=far(less(P[i],P[i-1])),x=C[i-1],y=C[i],s=(x?.t||0)+(y?.t||0);if(s>l*.999){const k=l*.999/s;if(x)x.k=Math.min(x.k,k);if(y)y.k=Math.min(y.k,k)}}
    for(let i=1;i<n-1;i++){const{a,b,q,t,k}=C[i];if(q<=.02){o.push(P[i].slice(0,3));continue}const T_=t*k,r=T_/Math.tan(q/2),s=plus(P[i],a,-T_),w=unit(less(b,plus([0,0,0],a,dot(a,b)))),m=Math.max(2,Math.ceil(q/step));
      for(let j=0;j<=m;j++){const g=q*j/m,p=plus(plus(s,w,r*(1-Math.cos(g))),a,r*Math.sin(g));if(far(less(p,o[o.length-1]))>1e-5)o.push(p)}}
    const e=P[n-1].slice(0,3);if(far(less(e,o[o.length-1]))>1e-5)o.push(e);return o};
  // how far along each place is
  const along=P=>{let s=0;return P.map((p,i)=>i?s+=far(less(p,P[i-1])):0)};

  /* hoops around a line, turning with it and never twisting. r is a size, a list of sizes, or a size for how far along it is */
  const hoops=(P,r,n=12,shape)=>{const m=P.length,S=along(P),L=S[m-1]||1,D=[];for(let i=0;i<m-1;i++)D.push(unit(less(P[i+1],P[i])));let N=null,t0=null;
    return P.map((p,i)=>{const a=D[Math.max(0,i-1)],b=D[Math.min(m-2,i)],t=unit(plus(a,b)),c=Math.max(.5,Math.sqrt((1+dot(a,b))/2)),g=less(b,a),gl=far(g);
      if(!N){const u=Math.abs(t[2])<.9?[0,0,1]:[0,1,0];N=unit(less(u,plus([0,0,0],t,dot(u,t))))}
      else{const v=less(p,P[i-1]),c1=dot(v,v),nl=plus(N,v,-2/c1*dot(v,N)),tl=plus(t0,v,-2/c1*dot(v,t0)),w=less(t,tl),c2=dot(w,w);N=c2>1e-12?plus(nl,w,-2/c2*dot(w,nl)):nl;N=unit(less(N,plus([0,0,0],t,dot(N,t))))}
      t0=t;const B=cross(t,N),R=typeof r==='function'?r(S[i]/L,S[i]):Array.isArray(r)?r[i]:r,o=[],G=gl>1e-6?[g[0]/gl,g[1]/gl,g[2]/gl]:null;
      for(let j=0;j<n;j++){const q=(j+.5)/n*TAU,f=shape?R*shape(S[i]/L,q):R,x=Math.cos(q)*f,y=Math.sin(q)*f;let v=[N[0]*x+B[0]*y,N[1]*x+B[1]*y,N[2]*x+B[2]*y];if(G)v=plus(v,G,dot(v,G)*(1/c-1));o.push(plus(p,v))}return o})};
  // the skin over a set of hoops, facing out, or in
  const skin=(H,flip,shut=true)=>{const o=[],n=H[0].length,m=shut?n:n-1;for(let i=0;i<H.length-1;i++){const A=H[i],B=H[i+1];for(let s=0;s<m;s++){const q=(s+1)%n;flip?o.push(...A[s],...B[q],...A[q],...A[s],...B[s],...B[q]):o.push(...A[s],...A[q],...B[q],...A[s],...B[q],...B[s])}}return o};
  const lid=(h,flip)=>{const o=[],c=h.reduce((a,p)=>plus(a,p,1/h.length),[0,0,0]);for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length];flip?o.push(...c,...b,...a):o.push(...c,...a,...b)}return o};
  const rim=(a,b)=>skin([a,b]);

  // throw away whatever sticks out in front of the cut
  const behind=(p,Z)=>{const o=[];for(let i=0;i<p.length;i+=9){const a=p[i+2]<=Z+1e-7,b=p[i+5]<=Z+1e-7,c=p[i+8]<=Z+1e-7;if(a&&b&&c){for(let k=0;k<9;k++)o.push(p[i+k]);continue}if(!a&&!b&&!c)continue;const v=[p.slice(i,i+3),p.slice(i+3,i+6),p.slice(i+6,i+9)],f=[a,b,c],q=[];
      for(let j=0;j<3;j++){const A=v[j],B=v[(j+1)%3];if(f[j])q.push(A);if(f[j]!==f[(j+1)%3])q.push(mid(A,B,(Z-A[2])/(B[2]-A[2])))}for(let j=1;j<q.length-1;j++)o.push(...q[0],...q[j],...q[j+1])}return o};
  // and the cut edge itself: wherever the wall between two sets of hoops crosses the cut
  const edge=(O,I,Z)=>{const o=[],n=O[0].length,E=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]];for(let i=0;i<O.length-1;i++)for(let s=0;s<n;s++){const q=(s+1)%n;for(const w of[[O[i][s],O[i][q],O[i+1][q],I[i][s],I[i][q],I[i+1][q]],[O[i][s],O[i+1][q],O[i+1][s],I[i][s],I[i+1][q],I[i+1][s]]]){let up=0;for(const v of w)if(v[2]>Z+1e-7)up++;if(!up||up===6)continue;const P=[];for(const[a,b]of E){const A=w[a],B=w[b];if(A[2]>Z+1e-7!==B[2]>Z+1e-7)P.push(mid(A,B,(Z-A[2])/(B[2]-A[2])))}if(P.length<3)continue;
      let x=0,y=0;for(const v of P){x+=v[0]/P.length;y+=v[1]/P.length}P.sort((a,b)=>Math.atan2(a[1]-y,a[0]-x)-Math.atan2(b[1]-y,b[0]-x));for(let j=1;j<P.length-1;j++)o.push(P[0][0],P[0][1],Z,P[j][0],P[j][1],Z,P[j+1][0],P[j+1][1],Z)}}return o};

  // the line pulled tight around a bundle of tubes, and a round one with as many corners, so a sheet can run from one to the other
  const hug=(l,r,n=24)=>Array.from({length:n},(_,i)=>{const q=(i+.5)/n*TAU,c=Math.cos(q),s=Math.sin(q);let m=-1e9,o=l[0];for(const k of l){const v=k[0]*c+k[1]*s;if(v>m+1e-9){m=v;o=k}}return[o[0]+c*r,o[1]+s*r]}),
    round=(r,n=24)=>hug([[0,0]],r,n);
  // which way is across and which is up, for something pointing along d
  const square=(d,x)=>{d=unit(d);let X=x||(Math.abs(d[1])<.9?cross([0,1,0],d):[1,0,0]);X=unit(less(X,plus([0,0,0],d,dot(X,d))));return[X,cross(d,X),d]};
  // turn something built standing on the origin and facing +z so it faces along d at p
  const face=(g,p,d,x)=>{const[X,Y,Z]=square(d,x),m=new T.Matrix4();m.set(X[0],Y[0],Z[0],p[0],X[1],Y[1],Z[1],p[1],X[2],Y[2],Z[2],p[2],0,0,0,1);return g.applyMatrix4(m)};

  /* how a bundle is stacked where it goes into a collector, front tube first: [out from the engine, down towards the front], in tube widths.
     Off to one end, the front tube is the lowest and each one after it lies on top. With the collector in the middle they come in from both sides */
  const END={1:[[0,0]],2:[[0,.5],[0,-.5]],3:[[.5,.43],[-.5,.43],[0,-.43]],4:[[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]],5:[[.5,.93],[-.5,.93],[.5,-.07],[-.5,-.07],[0,-.93]],6:[[.5,1],[-.5,1],[.5,0],[-.5,0],[.5,-1],[-.5,-1]],8:[[1,.93],[0,.93],[-1,.93],[1,-.07],[0,-.07],[-1,-.07],[.5,-.93],[-.5,-.93]]},
    MIDDLE={1:END[1],2:END[2],3:[[.29,.5],[-.58,0],[.29,-.5]],4:[[.5,.5],[-.5,.5],[-.5,-.5],[.5,-.5]],5:[[.43,1],[-.43,.5],[.43,0],[-.43,-.5],[.43,-1]],6:[[.5,1],[-.5,1],[.5,0],[-.5,0],[-.5,-1],[.5,-1]]};
  return{plus,less,dot,far,gap,unit,cross,mid,way,along,hoops,skin,lid,rim,behind,edge,hug,round,square,face,END,MIDDLE}})();

Object.assign(Cutaway.prototype,{
  /* one tube. o: in (size inside, for one that's cut or left open), cut (where the slice is), lining, n (sides), open (see into the end), shut (cap the ends) */
  tube(mat,P,r,o={}){const{K,m}=this,A=Plumb,n=o.n||12,O=A.hoops(P,r,n,o.shape);const L=A.along(P),l=L[L.length-1]||1;(this.pipes??=[]).push({P,r:typeof r==='number'?r:Array.isArray(r)?Math.max(...r):Math.max(...[0,.25,.5,.75,1].map(k=>r(k,k*l))),raw:r,cut:o.cut!=null,name:o.name||'',group:o.group||''});
    if(o.cut!=null){const I=A.hoops(P,o.in,n,o.shape);const a=A.behind(A.skin(O),o.cut),b=A.behind(A.skin(I,true),o.cut),c=A.edge(O,I,o.cut);if(a.length)this.last=this.lay(mat,a,o);if(b.length)K.add(o.lining||m.burnt,tri3(b));if(c.length)K.add(m.cut,tri3(c));return O}
    const p=A.skin(O);if(o.shut)p.push(...A.lid(O[0],true),...A.lid(O[O.length-1]));if(o.open){const e=O.length-1,q=P[e],d=A.unit(A.less(q,P[e-1])),I=A.hoops([A.plus(q,d,-o.open),q],o.in,n);p.push(...A.rim(O[e],I[1]));K.add(o.lining||m.burnt,tri3([...A.skin(I,true),...A.lid(I[0])]))}
    this.last=this.lay(mat,p,o);return O},
  // put it down, and colour it if it's been hot
  lay(mat,p,o){const g=tri3(p);this.K.add(mat,g);if(o.hot)this.scorch(g,o.hot[0],o.hot[1]);return g},
  /* bare steel goes straw, then blue, near where the fire comes out */
  scorch(g,q,L){const p=g.attributes.position.array,c=g.attributes.color.array,A=[1.02,.84,.60],B=[.80,.86,1.0];for(let i=0;i<p.length;i+=3){const k=Math.hypot(p[i]-q[0],p[i+1]-q[1],p[i+2]-q[2])/L;if(k>=1)continue;for(let j=0;j<3;j++)c[i+j]*=k<.5?lerp(A[j],B[j],smooth(.1,.5,k)):lerp(B[j],1,smooth(.5,1,k))}},
  // a plate with a hole's worth of pipe through it: round, with ears for the bolts
  plate(mat,p,d,r,o={}){const{K,m}=this,k=o.ears??3,t=o.t||.009,w=o.w||.014,n=k*8,x=o.x,l=Array.from({length:n},(_,i)=>{const a=i/n*TAU,e=Math.max(0,Math.cos(a*k))**3,q=r+.007+w*e;return[Math.cos(a+(o.turn||0))*q,Math.sin(a+(o.turn||0))*q]});
    K.add(mat,Plumb.face(Slice.solid(l,t/2,-t/2),p,d,x));for(let i=0;i<k;i++){const a=i/k*TAU+(o.turn||0),q=r+.006+w*.45;for(const s of o.one?[1]:[1,-1])K.add(m.steel,Plumb.face(put(cyl(.0052,.006,6),Math.cos(a)*q,Math.sin(a)*q,s*(t/2+.0025),PI/2),p,d,x))}},
  // a band around a pipe: a weld, a clamp, a seam
  band(mat,p,d,r,w,o={}){const{K,m}=this;K.add(mat,Plumb.face(put(cyl(r,w,o.n||14),0,0,0,PI/2),p,d,o.x));if(o.screw)K.add(m.steel,Plumb.face(put(chunk(.010,.008,w*1.25,.0015),0,r+.003,0,0,0,0),p,d,o.x))},

  // a flat bar from one place to another, to hold something up
  strut(mat,a,b,w,h){this.K.add(mat,bar(a,b,w,h))},

  /* a piece of rubber hose over a joint, with a clamp at each end */
  joint(p,d,r,l=.046){this.band(this.m.hose,p,d,r+.0045,l);for(const s of[1,-1])this.band(this.m.steel,Plumb.plus(p,d,s*(l/2-.008)),d,r+.0062,.007,{screw:1})},

  /* ---------- the way in ---------- */
  breathing(z1){const z=(this.zf+z1)/2,A=AIRS_[this.d.air];this.pipes=[];this.oily=[];this.chest(z1);this.squirters(z1);const to=this.mouthful(z1,z);this.out(z1);if(A.kind&&to)this.charge(to,z1);for(const q of this.oily)this.oiling(...q)},

  /* a box with an arm to every cylinder. Each side of it is cut off where that side's front cylinder is, so you can see the air going to both */
  chest(z1){const{K,m,d,b,W,pitch,zf}=this,gulp=this.gulp=clamp(b/.088,.74,1),S=Slice,A=Plumb,k=b/.1,t=.005,I=d.layout==='I',F=d.layout==='F',V=!I&&!F,long=d.intake==='long',short=d.intake==='short',slim=this.banks[0].slim,rr=this.rr=slim?slim-t:b*(d.head==='flat'?.14:.185)*(short?1.06:long?.94:1),ro=rr+t,c=.006*k,th=Math.abs(this.banks[0].th),
      // where a direct injection rail goes: under the arms, and in a V no lower than leaves room for the other side's. If that's not enough, in closer to its own head
      under=this.banks[0].in.end[1]-ro-.012,most=Math.max(.014,under),railu=this.railu=V?clamp(((this.deck+most)*Math.sin(th)-.0125)/Math.cos(th),this.hw+.034,this.hw+.047):this.hw+.047,railv=this.railv=this.deck+Math.max(Math.min(.014,under),V?Math.min((railu*Math.cos(th)+.0125)/Math.sin(th)-this.deck,most):-9),G=this.banks.map(B=>({B,...this.port(B,'in')})),p0=G[0].p,px=Math.abs(p0[0]),lean=slim?.045*k:0;
    let pw=I?.040*k:V&&d.fuel==='diesel'?.045*k:V&&short?clamp(px-.070*k,.052*k,.076*k):.052*k,x0=0;const ph=Math.max(.031*k,rr+c+.001),
      // with no room to come in from the side, they come up through the floor
      up=I?long:V&&px-pw<(long?.085:.05)*k;if(up&&V){x0=slim?px+Math.abs(G[0].e[0])*lean:Math.max(ro+.0015,Math.min(px-.030*k,.048*k));pw=x0+ro+c+.002}
    let rise=I?(long?.180:short?0:.050)*k:F?(long?.165:short?.070:.105)*k:up?(slim?Math.abs(G[0].e[1])*lean:(px-x0)*Math.abs(G[0].e[1]/G[0].e[0]))+(long?.165:short?.060:.085)*k+ph:long?.165*k:Math.min(clamp(px-pw-.026*k,.03*k,(short?.055:.105)*k),(px-pw-.010*k)*Math.abs(G[0].e[1]/G[0].e[0]));const x1=I?p0[0]+(short?Math.max(.085*k,.084):(long?.100:.130)*k):0;if(d.feed==='direct'&&d.fuel!=='diesel'&&d.head!=='flat')for(const B of this.banks){const[x,y]=this.P(B,-B.e*railu,railv);if(Math.abs(x-x1)<pw+t+.014)rise=Math.max(rise,y+.0105+.007+ph+t-p0[1]);else if(V&&!up)rise=Math.max(rise,y+.0105+ro+.004-p0[1])}if(I&&d.head==='flat')rise=Math.max(rise,ph+t+.032-.52*b);if(F&&d.fuel==='diesel')rise=Math.max(rise,this.hw+.104+ph+t-p0[1]);
    // how far under the middle of the box's side they go in, where there isn't the length to turn level first
    const C=[x1,p0[1]+rise],dip=V&&!up&&!long?clamp(rise-(px-pw)*Math.abs(G[0].e[1]/G[0].e[0]),0,ph-c-rr):0;this.plenum={C,pw,ph,top:C[1]+ph+t,x0:up&&V?x0:null};
    const line=g=>{const{p,e}=g,s=I?1:Math.sign(p[0])||g.B.e;if(I)return up?[p,[C[0],p[1]],[C[0],C[1]-ph]]:short?[p,[C[0]-pw,C[1]]]:[p,[p[0]+.030*k,p[1]],[p[0]+.066*k,C[1]],[C[0]-pw,C[1]]];if(F)return[p,[p[0],C[1]],[s*pw,C[1]]];
        if(up)return[p,[s*x0,p[1]+(slim?e[1]*lean:Math.max(.004,(px-x0)*Math.abs(e[1]/e[0])))],[s*x0,C[1]-ph]];if(long){const q=[p[0]+e[0]*.036*k,p[1]+e[1]*.036*k];return[p,q,[q[0],C[1]],[s*pw,C[1]]]}const x=p[0]+e[0]/Math.abs(e[1])*rise;return s*x<pw+.006?[p,[s*pw,C[1]-dip]]:[p,[x,C[1]],[s*pw,C[1]]]},bendy=F?.075*k:rr*2.3;
    this.runs=G.map((g,q)=>{const l=line(g),B=g.B,z=Array.from({length:W.per},(_,i)=>B.z-i*pitch);this.pads(g,z,m.alloy,ro,ro*(slim?2.1:2.9),ro*3.1,.009);let front;
      z.forEach((Z,i)=>{const P=A.way(l.map(v=>[v[0],v[1],Z]),bendy);this.tube(m.alloy,P,ro,{name:'runner'+i,group:'in'+q,...(i?{}:{cut:B.z,in:rr,lining:m.air})});if(!i)front=P.map(v=>[v[0],v[1]]);else{const e=P[P.length-1],dn=A.unit(A.less(e,P[P.length-2]));this.band(m.alloy,A.plus(e,dn,-t-.003),dn,ro+.004,.007)}});return front});
    // the box itself: a skin inside, a skin outside, and red where it's cut
    const back=z1+pitch*.30,deep=Math.min(...this.banks.map(B=>B.z))-pitch*.72,half=(w,h)=>[[0,h],[w-c,h],[w,h-c],[w,c-h],[w-c,-h],[0,-h]],whole=(w,h)=>[[w-c,h],[w,h-c],[w,c-h],[w-c,-h],[c-w,-h],[-w,c-h],[-w,h-c],[c-w,h],[w-c,h]],flip=(l,s)=>l.map(v=>[C[0]+s*v[0],C[1]+v[1]]);
    const sheet_=(a,e,Z,zb,o)=>{const l=Math.hypot(e[0]-a[0],e[1]-a[1]),u=[(e[0]-a[0])/l,(e[1]-a[1])/l],D=Z-zb,q=[[0,0]];if(o!=null){for(let i=0;i<=8;i++){const g=i/8*PI;q.push([o-rr*Math.cos(g),rr*Math.sin(g)])}}q.push([l,0],[l,D],[0,D]);const g=S.face(q),x=g.attributes.position.array;for(let i=0;i<x.length;i+=3){const s=x[i],y=x[i+1];x[i]=a[0]+u[0]*s;x[i+1]=a[1]+u[1]*s;x[i+2]=Z-y}return g};
    const shell=(li,lo,Z,j,o)=>{for(let i=0;i<li.length-1;i++){const a=li[i],e=li[i+1],a2=lo[i],e2=lo[i+1],l=Math.hypot(e[0]-a[0],e[1]-a[1]),u=[(e[0]-a[0])/l,(e[1]-a[1])/l],on=i===j,o2=on?o+(a[0]-a2[0])*u[0]+(a[1]-a2[1])*u[1]:null,at=(v,s)=>[v[0]+u[0]*s,v[1]+u[1]*s];K.add(m.air,sheet_(a,e,Z,deep,on?o:null));K.add(m.alloy,sheet_(a2,e2,Z,back,o2));
        if(on){K.add(m.cut,S.face([a2,at(a2,o2-ro),at(a,o-ro),a],[],Z));K.add(m.cut,S.face([at(a2,o2+ro),e2,e,at(a,o+ro)],[],Z))}else K.add(m.cut,S.face([a2,e2,e,a],[],Z))}};
    if(I)shell(flip(whole(pw,ph),1),flip(whole(pw+t,ph+t),1),zf,up?3:5,up?pw-c:ph-c);
    else{for(const g of G){const s=Math.sign(g.p[0])||g.B.e;shell(flip(half(pw,ph),s),flip(half(pw+t,ph+t),s),g.B.z,up?4:2,up?pw-c-x0:ph-c+dip)}
      // one side is cut a little further back than the other. This is the step between them
      const z=this.banks.map(B=>B.z),hi=Math.max(...z),lo=Math.min(...z);if(hi>lo)for(const s of[1,-1]){const y=C[1]+s*ph,g=S.face([[lo,y],[hi,y],[hi,y+s*t],[lo,y+s*t]]);g.rotateY(-PI/2);K.add(m.cut,g,C[0],0,0)}}
    const all=(w,h,Z,M)=>K.add(M,S.face(flip(whole(w,h).slice(0,-1),1),[],Z));all(pw,ph,deep,m.air);all(pw+t,ph+t,back,m.alloy);
    for(let i=0;i<3;i++)K.add(m.alloy,chunk((pw+t)*1.72,.006,.011,.002),C[0],C[1]+ph+t+.002,lerp(zf-pitch*.55,back+pitch*.2,i/2));this.shelf=[zf-pitch*.55,back+pitch*.2]},

  /* ---------- fuel ---------- */
  // a line comes in off a filter on the stand's post. This is where it leaves from
  filter(z1){const{K,m}=this,x=.057,y=-.035,z=z1-.167;K.add(m.alloy,cyl(.017,.062,12),x,y,z);for(const s of[1,-1]){K.add(m.dark,cyl(.0185,.008,12),x,y+s*.027,z);K.add(m.brass,cyl(.0065,.014,6),x,y+s*.037,z)}K.add(m.dark,chunk(.026,.014,.040,.003),x-.014,y,z);
    this.line([[x,y-.042,z],[x,y-.10,z],[x+.012,y-.15,z+.014]],.0055,m.hose,{name:'supply'});K.add(m.brass,cyl(.0085,.020,8),x+.013,y-.155,z+.015);return[x,y+.043,z]},
  // the way home for one: back along the engine, over the top of the stand's plate, and down to the filter
  homeward([x,y,z0],z1,f){const h=Math.max(y,this.bell+.016),z=Math.min(z0,z1+.014);return[[x,y,z0],...(h>y+.002?[...(z0-z>.03?[[x,y,z]]:[]),[x,h,z,.018]]:[]),[x,h,z1-.055],[f[0],Math.max(.17,f[1]+.06),f[2]],f]},
  line(P,r,mat,o={}){const L=Plumb.way(P,o.bend||.022,.42);this.tube(mat,L,r,{n:7,group:'fuel',...o});return L},
  // how high a line from here has to be in the middle to get over the top of a flathead V: the corner of the cover, and the edge of the block. In a tight V that's a ridge down the middle
  ridge(x,y,r){const B=this.banks[0],P=(u,v)=>this.P(B,-B.e*u,v);return Math.max(-9,...[[...P(B.lidw,this.deck+B.lid),.012],[...(B.tight?[0,this.deck/Math.cos(B.th)]:P(1.38*this.b,this.deck)),.007]].map(([a,h,g])=>{const k=Math.abs(a/x);return k<.85?y+(h+r+g-y)/(1-k):-9}))},
  squirters(z1){const{K,m,d,b,W,deck,hw,pitch}=this,A=Plumb,k=b/.1,I=d.layout==='I',F=d.layout==='F',D=d.fuel==='diesel';if(D||d.feed==='direct')return this.squirt(z1);if(d.feed!=='port')return;
    // one in every arm, leaning back from the valve it's aimed at, and a rail along the top of them
    const ends=this.banks.map((B,q)=>{const R=this.runs[q].map(v=>[v[0],v[1],0]),S=A.along(R),at=Math.max(.026*k,.024);let i=1;while(i<R.length-1&&S[i]<at)i++;const u=A.unit(A.less(R[i],R[i-1])),c=A.plus(R[i-1],u,at-S[i-1]),s=Math.sign(c[0])||1;let n=[-u[1],u[0],0];if(F||!I&&Math.abs(u[1])>Math.abs(u[0])?n[0]*s<0:n[1]<0)n=[-n[0],-n[1],0];
      const r=.0085,top=.060,o=A.plus(c,n,this.rr*.86),N=this.plenum,wide=d.head==='flat'?B.lidw:hw,
        // how much room there is round the rail if they lean this much: the head and its cover on one side, the box, an arm going up to it or the throttle on the other, and a flathead's plugs underneath
        room=t=>{const a=A.unit(A.plus(n,u,t)),x=o[0]+a[0]*(top+r*.6),y=o[1]+a[1]*(top+r*.6),U=-B.e*(x*Math.cos(B.th)-y*Math.sin(B.th))-wide,V=x*Math.sin(B.th)+y*Math.cos(B.th)-deck-B.lid-.006,w=Math.max(0,Math.abs(x-N.C[0])-N.pw-.005),h=Math.max(0,Math.abs(y-N.C[1])-N.ph-.005);return Math.min(V>0?Math.hypot(Math.max(0,U),V):U,Math.hypot(w,h),I&&d.intake==='long'?Math.abs(x-N.C[0])-this.rr-.005:9,I&&y>N.top-.01?Math.abs(x-N.C[0])-.043*this.gulp:9,d.head==='flat'?Math.min(Math.hypot(U+wide-b*.72,Math.max(0,V-.046))-.0095,I||F?9:Math.abs(x)-.002,N.x0?Math.abs(Math.abs(x)-N.x0)-this.rr-.005:9):9)-r-.004},
        up0=I&&d.intake==='short'?.05:!I&&!F&&d.angle<80?.10:.57,up=[0,-.1,.1,-.2,.2,-.35,.35,-.5,.5,.7,.9,1.2,2,3].map(v=>up0+v).reduce((a,v)=>room(a)>=0||room(v)<=room(a)?a:v),ax=A.unit(A.plus(n,u,up)),on=(t,z)=>[o[0]+ax[0]*t,o[1]+ax[1]*t,z],zl=B.z-(W.per-1)*pitch;
      for(let j=0;j<W.per;j++){const z=B.z-j*pitch-(j?0:.0005);K.add(m.steel,pipe([on(0,z),on(.020,z)],.0058,7));K.add(m.black,pipe([on(.016,z),on(.020,z),on(.040,z),on(.043,z)],[.007,.0095,.0095,.007],8));K.add(m.steel,pipe([on(.040,z),on(top,z)],.0055,7));K.add(m.black,chunk(.011,.009,.016,.002),...on(.031,z-.013))}
      const c0=on(top+r*.6,0),R0=[c0[0],c0[1],B.z+.010],R1=[c0[0],c0[1],zl-.034];this.tube(m.amber,[R0,R1],r,{n:8,shut:1,name:'rail'+q,group:'fuel'});for(const e of[R0,R1])this.band(m.steel,e,[0,0,1],r+.0015,.006,{n:8});
      for(const t of[.5,W.per-1.5>.5?W.per-1.5:null])if(t!=null&&W.per>1){const z=B.z-t*pitch,h=d.head==='flat'?this.P(B,-B.e*(B.lidw-.014),deck+B.lid+.002):this.P(B,-B.e*hw*.985,deck+B.hh*.80);this.strut(m.steel,[c0[0],c0[1],z],[h[0],h[1],z],.012,.004)}return R1});
    const f=this.filter(z1),zb=z1+(F?.008:.016);
    if(ends.length>1){const[a,c]=ends,yc=F?(d.head==='flat'?this.banks[0].lidw:hw)+.016:0,yv=!F&&d.head==='flat'?this.ridge(a[0],a[1],.0055):-9;this.line([a,[a[0],a[1],zb],...(F?[[a[0]*.86,yc,zb],[c[0]*.86,yc,zb]]:yv>a[1]+.004?[[0,yv,zb]]:[]),[c[0],c[1],zb],c],.0055,m.steel,{name:'crossover',bend:.03});const t=[0,F?yc:Math.max(yv,(a[1]+c[1])/2),zb];K.add(m.brass,chunk(.016,.013,.013,.002),...t);this.line(this.homeward(t,z1,f),.0055,m.hose,{name:'feed',bend:.05})}
    else{const a=ends[0];this.line(this.homeward(a,z1,f),.0055,m.hose,{name:'feed',bend:.05})}},

  /* squirted straight into the cylinder: the squirters, and either a hard line to each one from a pump or a rail they all share */
  squirt(z1){const{K,m,d,b,W,deck,hw,pitch,xr,zf}=this,A=Plumb,D=d.fuel==='diesel',I=d.layout==='I',F=d.layout==='F',idi=d.head==='idi',flat=d.head==='flat',rail=d.head==='rail'||!D,th=Math.abs(this.banks[0].th),w3=(B,u,v,z)=>[...this.P(B,u,v),z],rails=[];
    // where the pump goes: on the side of a straight block, down in the valley of a V. A big bore on a short stroke brings the intake arms down over that, so there it's a smaller pump with its lines tucked in close
    const V=D&&!I&&!F,n=d.cyl,half=(D?.022+.0085*(rail?3:n):0),N=this.plenum,bare=(x,y)=>Math.min(Math.hypot(Math.max(0,Math.abs(x)-N.pw-.005),Math.max(0,N.C[1]-N.ph-.005-y)),Math.min(...this.runs.flatMap(R=>R.slice(1).flatMap((e,i)=>[.25,.5,.75,1].map(t=>Math.hypot(lerp(R[i][0],e[0],t)-x,lerp(R[i][1],e[1],t)-y)))))-this.rr-.005),
      seat=(w,h)=>Math.max((w+.006+hw/Math.cos(th))/Math.tan(th),this.valley+.014)+h/2,tuck=y=>[.011,.0095,.008,.0065].find(x=>bare(x,y)>.0045)||.005,rise=h=>h<.06?.012:.016,
      [pw,h]=!V?[.030,F?.044:.060]:[[.030,.060],[.026,.050],[.022,.042],[.019,.036]].find(([w,h],i)=>{const y=seat(w,h)+h/2,t=y+rise(h)+(rail?0:Math.ceil(W.per/2)-1)*.0075;return i>2||bare(w,y)>.002&&bare(tuck(t),t)>.0045}),
      // where a line turns up beside the head: level with where it left the valley, so it never dips
      hip=(B,u,y)=>V?clamp((y-.004-this.P(B,u,0)[1])/Math.cos(th),deck+b*.22,deck+B.lid):deck+b*.22,
      pump=!D?null:I?[xr+pw+.012,.062,zf-pitch*.62-half]:F?[0,hw+.036,(zf+z1)/2]:[0,seat(pw,h),(zf+z1)/2+.01],f=this.filter(z1);
    if(pump){const[x,y,z]=pump;K.add(m.alloy,chunk(pw*2,h,half*2,.007),x,y,z);for(const s of[1,-1])K.add(m.dark,put(cyl(pw*.92,.018,14),0,0,0,PI/2),x,y-.002,z+s*(half+.007));if(I){K.add(m.dark,chunk(.012,h+.026,.014,.003),x-pw-.004,y,z+half*.7);K.add(m.dark,chunk(.012,h+.026,.014,.003),x-pw-.004,y,z-half*.7)}else K.add(m.dark,chunk(pw*1.5,.020,half*1.6,.004),x,y-h/2-.007,z);
      const x_=x+(I?.010:0),y_=y-.004,xo=Math.max(x_,Math.sqrt(this.bell**2-y_*y_)+.014);const zo=z-half-.014,za=Math.min(zo-.016,z1+.060+(xo-x_));this.line(I?[[x_,y_,zo],...(xo-x_>.004?[[x_,y_,za],[xo,y_,Math.min(z1+.030,za-(xo-x_))]]:[]),[xo,y_,z1-.050],[f[0],f[1]+.055,f[2]],f]:F&&zo<z1+.012?[[pw-.002,y_,z-half*.55],...this.homeward([pw+.026,y_,z-half*.55],z1,f)]:this.homeward([x_,y_,zo],z1,f),.0055,m.hose,{name:'feed',bend:.05})}
    const room=I?Math.min(.036,(N.C[0]-N.pw-.005-hw)/2):F?.036:Math.min(.036,...[1,-1].map(k=>{const x=N.pw+.005,y=N.C[1]+k*(N.ph+.005),v=x*Math.sin(th)+y*Math.cos(th);return v>deck-.02&&v<deck+this.banks[0].lid+.06?(y*Math.sin(th)-x*Math.cos(th)-hw)/2:9}));this.banks.forEach((B,q)=>{const s=-B.e,top=deck+B.lid+.032,side=s*(hw+room),ends=[];
      for(let i=0;i<W.per;i++){const z=B.z-i*pitch,a=D?[idi?B.e*b*.40:0,deck+(idi?b*.33:.004)]:flat?[0,deck+b*.07]:[s*b*.43,deck+b*.03],c=D?[i?0:a[0],top]:flat?[0,deck+B.lid+.028]:F?[s*(hw+.018),deck+.004]:[s*(this.railu-.017),this.railv-.002];
        if(!i||!D)K.add(m.brass,this.at(B,pipe([[a[0],a[1],0],[lerp(a[0],c[0],.10),lerp(a[1],c[1],.10),0],[lerp(a[0],c[0],.12),lerp(a[1],c[1],.12),0],[lerp(a[0],c[0],.62),lerp(a[1],c[1],.62),0],[c[0],c[1],0]],[.0028,.0036,.0072,.0090,.0080],8),0,0,z+(i?0:.004)));if(!i)B.tip=a;
        if(D){K.add(m.steel,this.at(B,cyl(.0062,.012,6),c[0],c[1]+.002,z+(i?0:.004)))}ends.push([c,z+(i?0:.004)])}
      if(!rail){// a hard line each: up off the pump, along the engine, up through the gap beside its own intake arm, over the cover and down. The ones with furthest to go run lowest, so none of them cross
        const[x,y,Z]=pump,at=ends.map((_,i)=>[Z+((W.per-1)/2-i)*(half*2-.024)/Math.max(1,W.per-1),B.z-i*pitch-pitch*.5]),rank=at.map((_,i)=>i).sort((i,j)=>Math.abs(at[j][0]-at[j][1])-Math.abs(at[i][0]-at[i][1])),lift=rise(h);
        // in a V, the ones going forward and the ones going back can run at the same heights
        ends.forEach(([c,z],i)=>{const[zo,g]=at[i],lv=V?g>zo?i:W.per-1-i:rank.indexOf(i),yo=y+h/2,yl=I?yo+.030+lv*.0085:yo+lift+lv*.0075,lx=I?x:(V?tuck(yl):.011)*Math.sign(B.th),o=[lx,yo,zo];K.add(m.steel,cyl(.0062,lift,6),o[0],o[1]+lift/2-.002,o[2]);
          this.line([o,[lx,yl,zo],[lx,yl,g],w3(B,side,hip(B,side,yl),g),w3(B,side,top+.014,g),w3(B,c[0]+side*.12,top+.030,z),w3(B,c[0],c[1]+.006,z)],.0032,m.steel,{name:'line'+i,bend:I?.011:.020,n:6})});
        if(I&&W.per>2)for(const k of[.36,.80]){const l=rank.filter(i=>Math.min(...at[i])<lerp(at[0][1],at[W.per-1][1],k)&&Math.max(...at[i])>lerp(at[0][1],at[W.per-1][1],k)).map(i=>rank.indexOf(i));if(l.length>1){const a_=Math.min(...l),e=Math.max(...l),y0=y+.030+.030;K.add(m.black,chunk(.012,(e-a_)*.0085+.014,.010,.002),x,y0+(a_+e)/2*.0085,lerp(at[0][1],at[W.per-1][1],k))}}}
      else{const u=D?s*hw*.60:flat?0:s*(F?hw+.0235:this.railu),v=D?deck+B.lid+.0185:flat?deck+B.lid+.041:F?deck-.012:this.railv,zl=B.z-(W.per-1)*pitch,r=.0105,a=w3(B,u,v,B.z+.010),e=w3(B,u,v,zl-(D&&W.per<2?pitch*.45+.014:D||flat?.036:this.rr+.026));this.tube(m.amber,[a,e],r,{n:8,shut:1,name:'rail'+q,group:'fuel'});for(const x of[a,e])this.band(m.steel,x,[0,0,1],r+.0015,.006,{n:8});rails.push(e);
        if(D){for(const t of[.5,W.per-1.5])if(W.per>1&&t>=.5)K.add(m.dark,this.at(B,chunk(.016,.016,.014,.003),u,v-.013,B.z-t*pitch));for(const[c,z]of ends)this.line([w3(B,u,v+r*.6,z-.013),w3(B,u,v+.034,z-.013),w3(B,c[0],top+.030,z),w3(B,c[0],c[1]+.006,z)],.0032,m.steel,{name:'jumper',bend:.012,n:6})}}});
    if(!rail)return;const B=this.banks[0],s=-B.e;
    if(D){const[x,y,z]=pump;this.banks.forEach((B,q)=>{const s=-B.e,g=B.z-pitch*(W.per>1?.5:.45),e=[I?x:x+.012*Math.sign(B.th),y+h/2+.004,z+(I?0:q?-.012:.012)],up=F?.024:V?[.036,.030,.024,.018].find(q=>bare(.012,e[1]+q)>.0045)||.012:.036;K.add(m.steel,cyl(.0062,.016,6),...e);
        this.line([[e[0],e[1]+.002,e[2]],[e[0],e[1]+up,e[2]],...(V?[[e[0],e[1]+up,g]]:[]),w3(B,s*(hw+room),hip(B,s*(hw+room),e[1]+up),g),w3(B,s*(hw+room),deck+B.lid+.040,g),w3(B,s*hw*.60,deck+B.lid+.040,g),w3(B,s*hw*.60,deck+B.lid+.024,g)],.0036,m.steel,{name:'highline',bend:.018,n:6})})}
    else{// the high pressure pump sits on the cam cover and runs off the cam
      const e=rails[0],zp=F&&flat?B.z-(W.per-1)*pitch-pitch*.26:Math.min(B.z-(W.per-1)*pitch-pitch*.42,z1+pitch*.30-.020,I?e[2]-.024:9),up=F&&!flat,c=up?w3(B,s*(hw+.022),deck+B.hh*.62,zp):w3(B,flat?s*b*.60:0,deck+B.lid+.020,zp),dn=up?[0,1,0]:[Math.sin(B.th),Math.cos(B.th),0];K.add(m.dark,Plumb.face(put(cyl(.019,.034,12),0,0,0,PI/2),c,dn));K.add(m.alloy,Plumb.face(chunk(.044,.030,.012,.003),A.plus(c,dn,-.014),dn));K.add(m.steel,Plumb.face(put(cyl(.011,.014,8),0,0,0,PI/2),A.plus(c,dn,.022),dn));
      this.line([A.plus(c,dn,.006),...(flat?[w3(B,s*b*.60,deck+B.lid+.062,zp),w3(B,0,deck+B.lid+.066,e[2]+.012)]:[up?[c[0],c[1]+.036,zp]:w3(B,s*(hw+.030),deck+B.lid+.026,zp),...(I?[w3(B,s*this.railu,deck+.075,zp),w3(B,s*this.railu,this.railv,zp)]:up?[w3(B,s*(hw+.0235),deck+.026,e[2]+.010)]:[w3(B,s*this.railu,deck+.085,zp),w3(B,s*this.railu,clamp(this.railv+(N.C[1]-N.ph-.0112-e[1])/Math.cos(th),this.railv+.0095,this.railv+.030),zp)])]),flat?w3(B,0,deck+B.lid+.048,e[2]+.012):I?w3(B,s*this.railu,this.railv,e[2]+.002):w3(B,s*(F?hw+.0235:this.railu),F?deck-.006:this.railv+.006,e[2]+.010)],.0036,m.steel,{name:'highline',bend:.016,n:6});
      if(up){const y=hw+(AIRS_[d.air].kind==='turbo'?.081:.054),k=Math.sign(c[0]);this.line([[c[0]-k*.012,c[1],zp],[c[0]-k*.050,y,zp],[f[0]+.022,y,Math.max(zp-.006,z1+.011)],...this.homeward([f[0],y,z1+.010],z1,f)],.0055,m.hose,{name:'feed',bend:.03})}
      // back past the end of the block, in to the middle before it gets to anything a turbo has in the corner, and down to the filter
      else{const y=Math.min(.17,Math.max(c[1],f[1]+.055)),k=Math.sign(c[0]);this.line([A.plus(c,[0,0,-1],.012),[c[0],c[1],z1-.050],...(I?[]:[[k*(F?.10:.075),lerp(c[1],y,F?.5:.35),z1-.062]]),[f[0],y,f[2]],f],.0055,m.hose,{name:'feed',bend:.04})}}
    // joined up round the back. On a flat one that means up and over the block
    if(rails.length>1&&!D){const[a,c]=rails,zb=z1+(F?.008:.020),rim=flat&&!F?this.P(B,s*B.lidw,deck+B.lid):null,y=F?(flat?B.lidw+.030:hw+.016):rim?Math.max(a[1],rim[1]+.016):a[1];this.line([a,[a[0],a[1],zb],...(F?[[a[0],y,zb],[c[0],y,zb]]:y>a[1]+.004?[a,c].map(v=>[Math.sign(v[0])*Math.abs(rim[0]),y,zb]):[]),[c[0],c[1],zb],c],.0036,m.steel,{name:'crossover',bend:.025,n:6})}},

  /* what the box breathes through: a carburetor, a throttle, a blower. Gives back where a pipe from a turbo would go on */
  mouthful(z1,z){const{K,m,d}=this,D=d.fuel==='diesel',A=AIRS_[d.air],blown=A.kind==='roots'||A.kind==='screw',{C,top}=this.plenum,x=C[0],n=D?0:{one:1,two:2,four:4,tbi:2}[d.feed]||0;
    if(blown){this.blower(z1,top+.001,n);return null}
    if(n){const y=this.carbs(x,top,z,n);if(A.kind)return this.bonnet(x,y,z,n);this.cleaner(x,y,z,n);return null}
    // injected, or a diesel: a throttle and an elbow
    const g=this.gulp;K.add(m.alloy,chunk(.088*g,.009,.088*g,.003),x,top+.0045,z);K.add(m.alloy,cyl(.036*g,.034,14),x,top+.024,z);if(!D){K.add(m.black,chunk(.022,.026,.034,.004),x+.036*g+.007,top+.024,z);K.add(m.dark,put(cyl(.017,.005,12),0,0,0,0,0,PI/2),x-.036*g-.004,top+.024,z);K.add(m.steel,put(cyl(.004,.090*g,6),0,0,0,0,0,PI/2),x,top+.024,z)}
    const y=top+.041;if(A.kind)return{x,y,z,r:.034*g};this.coneFilter(x,y,z);return null},
  coneFilter(x,y,z){const{m,d,gulp:g}=this,s=d.layout==='I'?.30:0,A=Plumb,L=A.way([[x,y-.010,z],[x,y+.010+.052*g,z],[x+s*.13*g,y+.010+.052*g,z-.13*g]],.052*g),e=L[L.length-1],t=A.unit(A.less(e,L[L.length-2])),paper=m.red??=this.paper('#b0563f');this.tube(m.hose,L,.0385*g,{name:'elbow',group:'inlet',n:12});this.band(m.steel,[x,y+.004,z],[0,1,0],.0385*g+.0017,.008,{screw:1,x:[1,0,0]});this.band(m.steel,A.plus(e,t,-.008),t,.0385*g+.0017,.008,{screw:1});
    const q=k=>A.plus(e,t,k*g),fat=k=>lerp(.0535,.040,k)*g;this.band(m.black,q(.006),t,.055*g,.016*g,{n:18});this.tube(paper,[q(.012),q(.118)],fat,{n:18,name:'filter',group:'inlet'});for(let i=0;i<5;i++)this.band(m.steel,q(.026+i*.019),t,fat((.014+i*.019)/.106)+.0012,.0022,{n:18});this.tube(m.steel,[q(.116),q(.124),q(.130)],[.042*g,.041*g,.026*g],{n:18,shut:1,name:'cap',group:'inlet'})},
  paper(c){return new T.MeshStandardMaterial({color:c,roughness:.95,flatShading:true,vertexColors:true,side:T.DoubleSide,envMapIntensity:.3})},
  cleaner(x,y,z,n){const{K,m}=this,R=n===4?.150:n===1?.105:.128,h=.044;K.add(m.black,cyl(R*.62,.010,24,R*.94),x,y+.003,z);K.add(m.black,cyl(R*.96,.007,26),x,y+.011,z);K.add(m.pap??=this.paper('#d9cba8'),cyl(R*.93,h,26),x,y+.014+h/2,z);K.add(m.cover,cyl(R,.011,26,R*.95),x,y+.019+h,z);K.add(m.cover,cyl(R*.30,.005,20,R*.26),x,y+.027+h,z);K.add(m.steel,cyl(.009,.012,6),x,y+.034+h,z);K.add(m.steel,chunk(.030,.004,.007,.001),x,y+.041+h,z)},
  /* a carburetor, and the line that feeds it. Gives back how high it stands */
  carbs(x,y,z,n){const{K,m,d,xr,hw,deck,pitch,zf,zb}=this,tb=d.feed==='tbi',w=n===1?.056:n===2?.086:.098,l=n===4?.112:.070,h=tb?.030:.050,I=d.layout==='I',flat=d.head==='flat';K.add(m.black,chunk(w+.022,.005,l+(n===4?.052:.026),.001),x,y+.0025,z);K.add(m.alloy,chunk(w+.018,.010,l+(n===4?.048:.022),.002),x,y+.009,z);K.add(m.alloy,chunk(w,h,l*.92,.008),x,y+.013+h/2,z);
    const side=I&&flat&&AIRS_[d.air].kind==='turbo'?-1:1,bowl=side<0&&+d.cooler?-1:1,bowls=tb?[]:n===4?[1,-1]:[bowl],yh=y+.013+h;for(const s of bowls){K.add(m.alloy,chunk(w*.90,h*.66,.034,.006),x,y+.016+h*.45,z+s*(l*.46+.014));for(const q of[1,-1])K.add(m.brass,put(cyl(.0045,.004,6),0,0,0,PI/2),x+q*w*.33,y+.016+h*.45,z+s*(l*.46+.032))}
    if(tb)for(const s of[1,-1]){K.add(m.black,cyl(.0135,.026,10),x+s*.021,yh+.010,z);K.add(m.black,chunk(.012,.010,.018,.002),x+s*.021,yh+.024,z+.008)}
    // the throat on top, the levers down the side
    const tr=n===1?.030:n===2?.039:.050,yt=yh+(tb?.034:.016);K.add(m.alloy,cyl(tr*1.06,yt-yh+.004,20,tr),x,(yh+yt)/2,z);K.add(m.steel,chunk(.004,.030,.034,.001),x-w/2-.006,y+.024,z-.010);K.add(m.steel,put(cyl(.0035,.018,6),0,0,0,0,0,PI/2),x-w/2-.004,y+.016,z+.012);
    // the line goes in the end that's away from where a turbo's pipe comes over: that's in front if it's been down to a cooler
    const ip=[x+side*(w*.45+.008),y+.018+h*.55,z+(tb?l*.30:bowl*(l*.46+.014))];K.add(m.brass,put(cyl(.0065,.018,6),0,0,0,0,0,PI/2),ip[0],ip[1],ip[2]);const out=[ip[0]+side*.022,ip[1],ip[2]],P=this.plenum,wide=Math.max(P.pw+.012,this.boxed||0)+.012;
    if(I&&!tb&&!(flat&&side>0)){// a pump on the side of the block, worked by the cam
      const px=side*xr,py=.004,pz=zf-pitch*(side<0?clamp(Math.round((zf-ip[2])/pitch-.5),0,d.cyl-2)+.5:d.cyl>3&&d.air==='centri'?2.5:d.cyl>2?1.5:d.air==='centri'?1.42:.62);K.add(m.alloy,chunk(.012,.052,.062,.003),px+side*.004,py,pz);K.add(m.steel,put(cyl(.027,.026,14),0,0,0,0,0,PI/2),px+side*.022,py,pz);K.add(m.brass,put(cyl(.029,.005,14),0,0,0,0,0,PI/2),px+side*.028,py,pz);K.add(m.alloy,put(cyl(.021,.014,14),0,0,0,0,0,PI/2),px+side*.040,py,pz);K.add(m.brass,cyl(.0060,.016,6),px+side*.024,py+.032,pz);
      const x1=side>0?Math.max(x+wide,out[0]+.004):-(hw+.026),y1=side>0?P.C[1]:deck+.13;this.line([[px+side*.024,py+.034,pz],[px+side*.024,py+.075,pz],...(side>0?[[x1,Math.max(py+.15,P.C[1]-.09),pz],[x1,ip[1],pz],[x1,ip[1],ip[2]+.001]]:[[x1,py+.12,pz],[x1,y1-.10,pz],[x1,y1,ip[2]],[out[0]-.03,y1,ip[2]],[out[0]-.03,ip[1],ip[2]]]),ip],.0045,m.amber,{name:'feed',bend:.026})}
    else{// or a line in over the back, with a filter in it
      const f=this.filter(this.zb),xs=x+side*wide,cover=I?null:this.banks.map(B=>this.P(B,-B.e*hw*.80,deck+B.lid)).find(q=>q[0]>0),ya=Math.max(Math.min(P.top+.010,ip[1]),I&&flat&&side<0?deck+this.banks[0].lid+.060:d.layout==='V'&&xs>cover[0]-.012?cover[1]+.012:-9),yo=Math.max(ya,this.bell+.014),L=[f,[f[0],Math.max(.17,f[1]+.1),f[2]],[xs,yo,zb-.045],[xs,yo,zb+.012],...(yo>ya+.002?[[xs,ya,zb+.012+yo-ya]]:[]),[xs,ya,z+l*.2-.05],[xs,ip[1],z+l*.2-.01],...(Math.abs(xs-out[0])>.02?[[xs,ip[1],ip[2]]]:[]),ip];this.line(L,.0045,m.amber,{name:'feed',bend:.028});const zq=lerp(zb-.02,z,.42);K.add(m.steel,put(cyl(.0105,.046,10),0,0,0,PI/2),xs,ya,zq);for(const s of[1,-1])K.add(m.brass,put(cyl(.0115,.006,10),0,0,0,PI/2),xs,ya,zq+s*.021)}
    return yt},
  // the lid that lets a carburetor be blown into
  bonnet(x,y,z,n){const{K,m}=this,w=n===1?.080:.108,l=n===4?.128:.100;K.add(m.alloy,cyl(n===4?.056:.044,.012,18),x,y+.004,z);K.add(m.alloy,chunk(w,.058,l,.014),x,y+.036,z);K.add(m.steel,cyl(.007,.012,6),x,y+.069,z);return{x,y:y+.036,z,r:.032,box:w/2,deep:l/2}},

  /* a blower is a box with two rotors in it. The slice goes right through them */
  blower(z1,y,n){const{K,m,d,zf}=this,S=Slice,screw=d.air==='screw',R=.040+.012*clamp(Forge.litres(d)/6,0,1)+.022*d.size,cx=this.plenum.C[0],gap=R*(screw?1.62:1.50),x=gap/2,back=Math.max(z1+.04,zf-(.62+.3*d.size)*(zf-z1)),Z=Math.min(...this.banks.map(B=>B.z)),y0=y;
    for(const p of this.pipes)if(p.group==='fuel')p.P.forEach((e,i)=>{for(let t=0;i&&t<=1;t+=.125){const v=Plumb.mid(p.P[i-1],e,t);if(Math.abs(v[0]-cx)<x+R+.024&&v[2]>back-.02)y=Math.max(y,v[1]+p.r+.005)}});if(d.layout==='I'&&cx-x-R-.020<this.hw*.9)y=Math.max(y,this.deck+this.banks[0].lid+.008);
    if(y>y0+.002){const w=Math.min(this.plenum.pw,x+R*.6,...this.pipes.filter(p=>p.group==='fuel').flatMap(p=>p.P.filter(v=>v[1]+p.r>y0-.004&&v[1]-p.r<y&&v[2]>back-.02).map(v=>Math.abs(v[0]-cx)-p.r-.004)).filter(v=>v>.018)),q=(u,a,e)=>[[cx-u,a],[cx+u,a],[cx+u,e],[cx-u,e]];K.add(m.alloy,S.side(q(w,y0-.002,y+.001),Z,back));K.add(m.alloy,S.face(q(w,y0-.002,y+.001),[],back));for(const s of[1,-1])K.add(m.cut,S.face([[cx+s*w,y0-.002],[cx+s*w,y],[cx+s*(w-.006),y],[cx+s*(w-.006),y0-.002]],[],Z));K.add(m.air,S.side(q(w-.006,y0-.002,y),Z,Z-.05));K.add(m.air,S.face(q(w-.006,y0-.002,y),[],Z-.05))}
    const cy=y+R+.012,a=Math.acos(clamp(x/R,-1,1)),hole=(r,g)=>{const c=Math.acos(clamp(g/r,-1,1));return[...S.arc(g,0,r,-(PI-c),PI-c,16),...S.arc(-g,0,r,c,TAU-c,16)]},inn=hole(R,x),out=[[-x-R-.012,-R-.014],[x+R+.012,-R-.014],[x+R+.016,-R*.2],[x+R*.86,R+.012],[-x-R*.86,R+.012],[-x-R-.016,-R*.2]],mv=l=>l.map(([u,v])=>[u+cx,v+cy]);
    K.add(m.cut,S.face(mv(out),[mv(inn)],Z));K.add(m.alloy,S.side(mv(out),Z,back));K.add(m.alloy,S.face(mv(out),[],back));K.add(m.dark,S.side(mv(inn),Z,Z-.09));K.add(m.dark,S.face(mv(inn),[],Z-.09));
    // fins round the case, and the plate it's bolted down through
    for(let i=0;i<8;i++)K.add(m.alloy,chunk((x+R)*2+.032-(i>5?.02:0),(R+.012)*1.7,.006,.002),cx,cy-.004,lerp(Z-.03,back+.02,i/7));K.add(m.alloy,chunk((x+R+.020)*2,.010,Z-back,.003),cx,y+.004,(Z+back)/2);for(const s of[1,-1])for(let i=0;i<4;i++)K.add(m.steel,cyl(.0052,.008,6),cx+s*(x+R+.013),y+.012,lerp(Z-.03,back+.02,(i+.5)/4));
    this.rotors={x,cx,cy,R,z:Z-.012,screw};this.boxed=x+R+.016;const zm=lerp(Z,back,.52),top=cy+R+.012;if(n){const yt=this.carbs(cx,top+.001,zm,n===4?4:2);K.add(m.black,cyl(.052,.008,18),cx,yt+.003,zm);this.scoop(cx,yt+.006,zm)}else{K.add(m.alloy,chunk(.12,.018,.13,.005),cx,top+.008,zm);this.scoop(cx,top+.017,zm)}},
  scoop(x,y,z){const{K,m}=this;K.add(m.cover,panel([[-.085,0],[.070,0],[.115,.050],[.112,.095],[.02,.088],[-.075,.040]],.13,.008),x,y,z);for(const s of[-1,0,1])K.add(m.dark,put(cyl(.0215,.012,14),0,0,0,PI/2+.05),x+s*.0425,y+.071,z+.112)},

  /* ---------- the way out ---------- */
  /* everything the exhaust goes through on the way out */
  out(z1){const{d,b,W,low}=this,A=AIRS_[d.air],R=d.pipe*.0254/2,kind=d.header;this.outs=[];this.R=R;
    this.t=.0035;this.re=clamp(b*.165,.012,.023);this.ro=this.re+this.t;this.deepest=low-R-.020;const T=this.plan=A.kind==='turbo'?this.perch():null;
    const ends=this.banks.map((B,q)=>{const{p,e}=this.port(B,'ex'),s=Math.sign(p[0]+e[0]*.02)||-1,g={B,q,p,e,s,z:Array.from({length:W.per},(_,i)=>B.z-(i+(B.deep?.5:0))*this.pitch)};return kind==='log'?this.cast(g,z1):this.header(g,z1,kind)}).flat();
    this.tails(T?this.spool(ends,z1):ends,z1)},

  /* where a port comes out of the head, and which way it's pointing */
  port(B,w){const l=B[w],q=Math.sign(l.end[0])||1;return{p:this.P(B,l.end[0],this.deck+l.end[1]),e:l.e||[q*Math.cos(B.th),-q*Math.sin(B.th)]}},
  // the pads something is bolted to the head with, one at each place in z. h tall, w long, th thick, with a pipe of size r through them. If the front one's cut, it's a piece over the pipe and a piece under it
  pads({p,e},z,mat,r,h,w,th,cut=true){const{K,m}=this,S=Slice,a=Math.atan2(e[1],e[0]),n=z.length,on=(M,G,u,v,Z)=>K.add(M,put(put(G,u,v,0),p[0],p[1],Z,0,0,a)),bolt=(v,Z)=>on(m.steel,put(cyl(.0062,.008,6),0,0,0,0,0,PI/2),th+.003,v,Z);
    if(cut)for(const s of[1,-1]){on(mat,chunk(th,h/2-r*.85,w/2,.002),th/2,s*(h/4+r*.425),z[0]-w/4);on(m.cut,S.face([[0,s*r*.98],[th,s*r*.98],[th,s*h/2],[0,s*h/2]],[],0),0,0,z[0]+.0004)}
    for(let i=0;i<n;i++){const front=cut&&!i;if(!front)on(mat,chunk(th,h,w,.004),th/2,0,z[i]);for(const s of front?[-1]:[1,-1])bolt(s*h*.31*(i%2?-1:1),z[i]+s*w*.36)}},

  /* bent tube: one from every port to where they meet. The front one goes lowest and furthest out, so each passes under the next and none of them touch */
  header(g,z1,kind){const{K,m,W,ro}=this,{B,z,p,e}=g,n=W.per,th=this.th=.008,q=B.deep?0:ro;this.pads(g,z,m.steel,ro,ro*3.5,ro*3.4,th,!B.deep);if(n>1)K.add(m.steel,chunk(th,ro*1.5,z[0]-z[n-1]-q,.002),p[0]+e[0]*th/2,p[1]+e[1]*th/2,(z[0]+z[n-1]-q)/2-.002,0,0,Math.atan2(e[1],e[0]));
    // a straight eight is two fours, unless it's all going out the back
    const k=Math.ceil(n/2);return(n===8&&kind!=='long'||this.plan?.halves?[[0,k],[k,n]]:[[0,n]]).map(([a,c])=>this.gather(g,z1,kind,a,c-a))},
  gather(g,z1,kind,i0,n){const{m,d,b,W,ro,re,R,xr,th,plan:T}=this,A=Plumb,{B,q,p,e,s}=g,z=g.z.slice(i0,i0+n),I=d.layout==='I',V=d.layout==='V',F=d.layout==='F',rb=ro*2.9,od=ro*2+.0015,long=kind==='long',side=I&&B.deep,odd=kind==='uneven'&&!F&&!side,x0=Math.abs(p[0]),zl=z[n-1],zm=(z[0]+zl)/2,mids=I&&!long&&!(side&&kind==='uneven'&&!T),slots=(mids?A.MIDDLE:A.END)[n].map(([a,o])=>[F&&long&&x0>.205?-a:a,o]),name={group:'bank'+q},
      // a turbo in the back corner wants it pointing straight back. The side that has to come across wants it early
      nook=T?.mode==='corner'&&(T.twin||s<0),cross=T?.mode==='corner'&&!nook||F&&!T&&kind==='uneven'&&s>0,flat_=nook&&V&&!odd,laid=V&&!long&&(n>4||cross&&n>2&&!odd);
    // uneven ones: whichever's nearest goes straight in, and the rest go up and over first, outside the valve cover, higher the further off they are. The simulator says how long each one is
    const wide=odd?(I?x0+rb:this.girth(B)+ro+.016):0,over=od*(I?1.4:1.05),far=i=>mids?Math.ceil(Math.abs(i-(n-1)/2)-.5):n-1-i,inches=[...new Set(W.s.exhaust.headers.slice(0,W.per))].sort((a,b)=>a-b);
    const rows=Math.max(...slots.map(q=>Math.abs(q[1]))),lag=o=>od*.34*(rows-o);let tilt,E;
    if(long){tilt=80*DEG;E=[s*(F?Math.max(.205,xr*.6,x0):Math.max(xr+od*(n>6?1.5:1)+.014,x0+ro*2.4+od*Math.max(...slots.map(q=>Math.abs(q[0]))))),this.deepest+(F?.014:.024)+ro*.3,z1-.05];
      // under a flat one there isn't much height to lose, so it's only as steep as the front port lets it be
      if(F)tilt=PI/2-clamp(Math.atan2(p[1]-.055+rows*od-E[1],z[0]-E[2]),3*DEG,10*DEG)}
    else if(I){tilt=T?.mode==='low'?0:(mids?10:50)*DEG;E=[s*Math.max(xr+R+.012,odd?wide+over+od/2:x0+rb+ro),p[1]-ro*9.4,mids?zm-.012:zl-ro*2.2*Math.sin(tilt)-slots[n-1][1]*od*Math.cos(tilt)]}
    else if(V){tilt=(flat_?88:laid?78:cross?20:45)*DEG;const x=Math.max(odd?wide+over+od/2:x0+Math.abs(e[0])*ro*2.6+ro,nook?this.girth(B)+.40*T.R+.012:0);E=[s*x,flat_?p[1]+e[1]*(x-x0)/Math.abs(e[0])-od*rows:laid?p[1]-ro*6-od*rows-(z[0]-zl)*.2126:p[1]-ro*7.6,zl-(odd&&!laid?.05:flat_?rb*1.1:laid?rb*(odd?1.5:1.1):.012)]}
    else{tilt=(nook?88:82)*DEG;E=[s*x0,p[1]-rb*1.15-(n>1?ro:0),zl-rb*1.1]}
    const c=[0,-Math.cos(tilt),-Math.sin(tilt)],w=[0,-Math.sin(tilt),Math.cos(tilt)];
    for(let i=0;i<n;i++){const[a,o]=slots[i],S=A.plus(A.plus(E,[s,0,0],a*od),w,o*od),X=S[0],Z=z[i],P0=[p[0],p[1],Z],P=[P0],tight=ro*1.75;
      if(odd&&far(i)){const u=s*wide,k=Math.abs(e[0])>.99?0:(wide-x0)/Math.abs(e[0]),low=p[1]+e[1]*k,dx=Math.abs(X-u),dz_=Math.max(I?od*.94:0,Math.sqrt(Math.max(0,(tight*2)**2-dx*dx)))*(I?Math.sign(zm-Z+1e-4):-1),dz=I?clamp(dz_,-Math.abs(Z-S[2]),Math.abs(Z-S[2])):dz_,
          last=laid?[A.plus(S,c,(Z+dz-S[2])/c[2])]:[[X,I?S[1]+ro*5:n===3&&i?S[1]+ro*3:p[1]-ro*.5,Z+dz],A.plus(S,c,-ro*2.2-(I?0:lag(o)))],least=Math.max(p[1]+ro*2.6,low+ro*7),rest=A.gap(P0,[u,low,Z])+Math.hypot(dx,dz)+last.reduce((a,v,j)=>a+A.gap(v,last[j+1]||S),0),top=clamp((inches[far(i)]*.0254-rest+low+last[0][1])/2,least+.026*(far(i)-1),least+.24);P.push([u,low,Z,ro*2.2],[u,top,Z,tight],[X,top,Z+dz,tight],...last)}
      else if(long||flat_||laid||odd&&V)P.push(F?[p[0],p[1]-.034,Z]:I?[X,p[1],Z]:[p[0]+e[0]*rb*.95,p[1]+e[1]*rb*.95,Z],A.plus(A.plus(S,c,(Z-S[2])/c[2]),[s,0,0],F&&long&&n===3&&!i?a*od*.6:0));
      else if(I)P.push([X,p[1],Z],[X,p[1]-ro*2.4,Z],...(mids?[A.plus(S,c,-ro*2.2)]:c[2]<-.3&&Math.abs(Z-S[2]+c[2]*ro*2.2)<ro*1.6?[A.plus(S,c,(Z-S[2])/c[2])]:[[X,Math.min(p[1]-ro*2.4-.004,S[1]+(Z-S[2])*.62),Z],A.plus(S,c,-ro*2.2)]));
      else if(V)P.push([X,p[1]+e[1]*(Math.abs(X)-x0)/Math.abs(e[0]),Z],A.plus(S,c,-ro*2-lag(o)));
      else P.push([X,A.plus(S,c,(Z-S[2])/c[2])[1],Z]);
      P.push(A.plus(S,c,.012));const L=A.way(P,rb),front=!i&&!i0&&!B.deep,E3=[e[0],e[1],0];if(B.deep)this.outs[q]=[[p[0],p[1]]];
      this.tube(m.pipe,L,ro,{hot:[P0,b*2.1],name:'tube'+(i0+i),...name,...(front?{cut:B.z,in:re}:{})});if(front)this.outs[q]=L.filter(v=>Math.abs(v[2]-B.z)<.004).map(v=>[v[0],v[1]]);else this.band(m.steel,A.plus(P0,E3,th+.001),E3,ro+.0022,.004)}
    return Object.assign(this.meet(g,E,c,[s,0,0],slots,T&&!long||T&&T.mode==='behind'?T.r:R,nook||cross&&F),{port:p,loops:zl-ro*4.5-.012})},

  /* where they all come together: a cone off the end of the bundle, then a flange */
  meet(g,E,c,x,slots,R,plain){const{K,m,ro}=this,A=Plumb,od=ro*2+.0015,n=slots.length,[X,Y]=A.square(c,x),L=n>1?plain?Math.max(.058,ro*(n>4?4.8:3.6)):Math.max(.075,ro*(n>4?5.4:4.4)):.02,r0=ro+.0025,h=A.hug(slots.map(([a,o])=>[a*od,-o*od*(A.dot(Y,[0,-1,0])>0?-1:1)]),r0),f=A.round(R),ring=(k,t)=>h.map((v,i)=>{const u=lerp(v[0],f[i][0],t),w=lerp(v[1],f[i][1],t);return A.plus(A.plus(A.plus(E,c,k),X,u),Y,w)});
    if(n>1){const H=[ring(-.004,0),ring(.016,0),...[.2,.4,.6,.8,1].map(k=>ring(.016+(L-.016)*k,smooth(0,1,k)))],p=[...A.skin(H),...A.lid(H[0],true)];K.add(m.pipe,tri3(p));const fat=Math.max(...h.map(v=>Math.hypot(v[0],v[1])));this.pipes.push({P:[E,A.plus(E,c,L)],r:Math.max(R,fat),raw:k=>lerp(fat,R,smooth(.15,1,k)),name:'collector',group:'bank'+g.q})}
    const o=A.plus(E,c,L),q=A.plus(o,c,.016);if(plain){this.band(m.steel,A.plus(o,c,.001),c,R+.0022,.005);return{p:o,d:c,r:R,s:g.s,q:g.q}}this.tube(m.pipe,[A.plus(o,c,-.002),A.plus(q,c,.004)],R,{name:'neck',group:'bank'+g.q});this.plate(m.steel,A.plus(q,c,.0045),c,R,{x:X,turn:PI/2});this.plate(m.steel,A.plus(q,c,.0145),c,R,{x:X,turn:PI/2});
    return{p:A.plus(q,c,.018),d:c,r:R,s:g.s,q:g.q}},

  /* iron, poured. The front port's arm turns the corner and becomes the big pipe, and the rest sweep into it on the way past */
  cast(g,z1){const{m,b,W,plan:T}=this,n=W.per,k=Math.ceil(n/2),ro=clamp(b*.165,.012,.023)+.0062;this.pads(g,g.z,m.iron,ro,ro*3.1,ro*3.3,.011,!g.B.deep);return(T?.halves?[[0,k],[k,n]]:[[0,n]]).map(([a,c])=>this.pour(g,z1,a,c-a))},
  pour(g,z1,i0,n){const{m,d,re,R,xr,plan:T}=this,A=Plumb,{B,q,p,e,s}=g,z=g.z.slice(i0,i0+n),I=d.layout==='I',F=d.layout==='F',w=.0062,ro=re+w,RR=re*1.42,Ro=this.logR=RR+w,th=.011,reach=th+Ro*1.55,L=[p[0]+e[0]*reach,p[1]+e[1]*reach],zl=z[n-1],zm=(z[0]+zl)/2,name={group:'bank'+q},
      // with a turbo: a neck out of the top of it on a straight engine, or it runs on back and turns up into the foot in the corner of a V
      top=T?.mode==='top',nook=T?.mode==='corner'&&(T.twin||s<0),cross=T?.mode==='corner'&&!nook,xf=nook?Math.max(Math.abs(L[0]),F?0:this.girth(B)+.40*T.R+.012):0,zt=nook?Math.min(zl-reach*1.15-Ro*1.5-.03,F?z1-.052-1.04*T.R:9):0,rf=T?.36*T.R+.003:0;
    // round where it meets the head, and a bit square after that, the way castings are
    const box=(t,a)=>lerp(1,.93/Math.pow(Math.abs(Math.cos(a))**3+Math.abs(Math.sin(a))**3,1/3),smooth(.0,.12,t)),sag=I?Ro*(top?-.45:B.deep?.9:.5)*clamp((n-1)/3,0,1):0,at=z_=>[L[0]+(nook?s*(xf-Math.abs(L[0]))*clamp((zl-z_)/(zl-zt),0,1):0),L[1]-sag*(1-Math.min(1,Math.abs(z_-zm)/Math.max(.01,(z[0]-zl)/2))),z_],P0=i=>[p[0],p[1],z[i]];
    const far_=I&&n>1?[at(zl),P0(n-1)]:null,f0=zl-reach-Ro*.7,c=A.unit(I?[0,-1,0]:cross?F?[-s*.8,-.5,-.3]:[-s*.04,-.97,-.24]:F?[0,-.45,-.9]:[-s*.10,-.86,-.5]),foot=nook?[s*xf,this.footing(p,L[1],Ro*1.5),zt]:null,lid=.0115,
      P=I?n>1?[P0(0),at(z[0]),...(n>2?[at(zm)]:[]),...far_]:[P0(0),at(z[0])]:nook?[P0(0),at(z[0]),at(zl),at(zt),[foot[0],foot[1]-lid,zt]]:[P0(0),at(z[0]),at(f0),A.plus(at(f0),c,Ro*2.7)],way=A.way(P,Ro*1.5),S=A.along(way),end=S[S.length-1],tip=nook?rf:R+w*.8;
    const size=(k,at_)=>{const a=clamp(at_/(reach*2.2),0,1),v=lerp(ro,Ro,smooth(.1,1,a))*(1+.20*Math.max(0,1-at_/(ro*1.3))**2);if(I){const y=clamp((end-at_)/(reach*2.2),0,1);return n>1?Math.min(v,lerp(ro,Ro,smooth(.1,1,y)))*(1+.20*Math.max(0,1-(end-at_)/(ro*1.3))**2):v}return lerp(v*lerp(1,1.1,smooth(.1,.7,k)),tip,smooth(end-Ro*2.2,end,at_))};
    this.tube(m.iron,way,size,{...(i0||B.deep?{}:{cut:B.z,in:(k,a)=>lerp(re,RR,smooth(.1,1,clamp(a/(reach*2.2),0,1)))}),n:14,shape:box,name:'log',...name});
    if(!i0)this.outs[q]=B.deep?[[p[0],p[1]]]:way.filter(v=>Math.abs(v[2]-B.z)<.004).map(v=>[v[0],v[1]]);
    for(let i=1;i<(I?n-1:n);i++){const t=I?Math.sign(zm-z[i]+1e-4):-1,h=[p[0]+e[0]*reach*.66,p[1]+e[1]*reach*.66,z[i]],y=A.way([P0(i),h,at(z[i]+t*reach*1.15)],Ro*1.3);this.tube(m.iron,y,k=>lerp(ro,Ro*.93,smooth(.25,1,k))*(1+.20*Math.max(0,1-k/.35)**2),{n:14,shape:box,name:'arm'+i,...name})}
    if(nook){if(!T.twin)this.tube(m.iron,[[s*xf,L[1]+.004,zt],[s*xf,L[1]-Ro-.018,zt]],k=>lerp(Ro,T.r+w*.8,k),{n:14,name:'boss',...name});return{f:foot,up:1,s,q,corner:at(zt),cast:Ro}}
    if(!I)return this.flanged(g,P[P.length-1],c,R,2);
    const y0=at(zm)[1];if(top){const zt=n<3?Math.min(zm,zl+Ro*1.4):zm,f=[L[0],y0+Ro+.034,zt];this.tube(m.iron,[[L[0],y0,zt],[L[0],y0+Ro*.9,zt],[f[0],f[1]-lid-.008,zt],[f[0],f[1]-lid,zt]],[Ro*1.05,Ro*.98,rf,rf],{n:14,name:'neck',...name});return{f,up:1,s,q}}
    const x=s*Math.max(xr+R+.014,Math.abs(L[0])),o=[L[0],y0-Ro*.1,zm],k1=[x,y0-Ro*1.8,zm],k2=[x,y0-Ro*3,zm],dn=A.unit(A.less(k2,k1));this.tube(m.iron,A.way([o,k1,k2],Ro),k=>lerp(Ro*1.12,R+w*.8,smooth(.1,.8,k)),{n:14,shape:(t,a)=>box(1-t,a),name:'outlet',...name});return this.flanged(g,k2,dn,R,2)},
  flanged(g,f,c,R,ears){const{m}=this,A=Plumb,x=[g.s,0,0];this.plate(m.iron,A.plus(f,c,.005),c,R+.003,{ears,x,t:.011,w:.020});this.plate(m.steel,A.plus(f,c,.0155),c,R+.002,{ears,x,t:.009,w:.018});return{p:A.plus(f,c,.018),d:c,r:R,s:g.s,q:g.q}},

  /* the way down from one side to where it can cross under the back of the pan, in front of the stand's brace and below its plate */
  across(E,r,z1,top=9){const g=Math.min(this.low-.40,-.62),yc=Math.min(this.low-r-.012,-(this.bell+r+.008),E.p[1]-.014,top),brace=Math.min(z1-.117+(-.16-(yc-r))/(-.16-g-.10)*.19+r+.004,z1+.03),k=(E.p[1]-yc)/-E.d[1];
    // one that's pointing back comes round in a bend first
    if(E.d[1]>-.5){const A=Plumb,R=Math.max(r*2.4,.052);let u=R*1.1,l;for(let i=0;i<4;i++){const q=A.plus(E.p,E.d,u),to=[E.s*Math.min(.12,Math.abs(E.p[0])*.5),yc,Math.max(brace,Math.min(q[2]+.02,z1+.04))];l=[E.p,q,to];u=Math.max(u,R*Math.tan(Math.acos(clamp(A.dot(E.d,A.unit(A.less(to,q))),-1,1))/2)+.006)}return l}
    return[E.p,[E.p[0]+E.d[0]*k,yc,clamp(E.p[2]+E.d[2]*k,brace,z1+.04)]]},

  /* from the flange down to where it all runs back, past the stand, to the muffler */
  tails(ends,z1){const{m,d,R}=this,A=Plumb,rb=Math.max(R*2.4,.05),post=.045+R,zp=z1-.215,pair=ends.length>1&&ends[0].s===ends[1].s,floor=Math.min(this.low-.40,-.62)+.12+R;
      // low enough to go under everything. The front one of two on the same side has to get past the back one, turbo and all
      let y=Math.max(floor,Math.min(this.deepest,ends.length>1&&!d.dual&&!pair?-.196-R:9,...ends.map(E=>E.p[1]-(E.k?rb*.62+Math.max(.052,R*1.55):rb*Math.tan(Math.acos(clamp(-E.d[2],0,1))/2)*-E.d[1]+.006)),pair?(ends[1].under??ends[1].p[1]-R-.02)-R-.010:9));
      // straight on from the flange until it's down there. One that comes off a turbo already knows where that is
      const down=E=>E.k?[E.k[0],y,E.k[2]]:A.plus(E.p,E.d,clamp((E.p[1]-y)/Math.max(.05,-E.d[1]),.012,E.d[1]<-.3?9:.10)),run=(E,P,g)=>{const L=A.way([E.p,...(E.via||[]),...P],rb);this.tube(m.pipe,L,E.r0?(k,s)=>lerp(E.r0,R,smooth(.003,.050,s)):R,{name:'head pipe',group:g});return L},
      // how far back it takes to come round the corner at the bottom and step sideways by x, without a kink
      step=x=>x<.003?0:Math.max(x*1.35,rb+.6*Math.sqrt(rb*x));
    // both of a straight engine's are on the same side, so the back one leans into the front one
    if(pair){const[a,b]=ends;let z0;if(b.k){// off a turbo it comes straight down first if it's got a long way to go
          const[xv,yv,zv]=b.via[b.via.length-1],x=a.k[0],u=.085+R,tall=yv-y>u+rb*1.6,z=zv-Math.abs(x-xv)*.5;z0=z-(tall?u:yv-y)-.012;run(b,[...(tall?[[xv,y+u,zv]]:[]),[x,y,z0+.012],[x,y,z0]],'ends0')}else{const[x,h,z]=b.p,u=clamp(h-y-.012,.02,.085+R*.5);z0=z-.016-u;run(b,[[x,y+u,z-.004],[x,y,z0+.012],[x,y,z0]],'ends0')}a.till=z0-.02;ends=[a]}
    if(ends.length>1&&d.layout==='F'&&d.header==='uneven'&&!this.plan){// one side comes all the way across under the pan to meet the other, which is what gives these their uneven beat
      const a=ends.find(E=>E.s<0),b=ends.find(E=>E.s>0);
      if(d.head==='flat'){// a flathead's come out so near the middle there's no room to turn in front of the post, so it crosses behind it
        const x=Math.max(.15,post),[ka,kb]=[a,b].map(down),u=step(Math.abs(x-Math.abs(kb[0]))),zc=Math.min(kb[2]-u-.02,z1-.216-R+x),zm=zc-x*2,L=A.way([b.p,kb,[x,y,kb[2]-u-.004],[x,y,zc],[-x,y,zm]],rb);this.tube(m.pipe,L,R,{name:'crossover',group:'ends1'});this.hang(L,z1);a.via=[ka,[-x,y,ka[2]-u-.004]];a.k=[-x,y,zm-.03];ends=[a]}
      else{const l=this.across(b,R,z1),[,yc,zc]=l[l.length-1],k=(a.p[1]-yc)/Math.max(.05,-a.d[1]),K=[a.p[0],yc,a.p[2]-Math.max(.05,Math.min(.10,k))],x=-clamp(Math.abs(K[0]),Math.max(.15,post),.20),zs=K[2]-step(Math.abs(K[0]-x))-.004,zm=Math.min(zc-.14,K[2]-.02),t=clamp((zm-K[2])/(zs-K[2]),0,1);
        this.tube(m.pipe,A.way([...l,[-.075,yc,zc],[lerp(K[0],x,t),yc,zm]],rb),R,{name:'crossover',group:'ends1'});a.via=[K];a.k=[x,yc,zs];ends=[a];y=yc}}
    if(ends.length>1&&!d.dual){// two into one, right behind the post
      const xm=R*.96,K=ends.map(down),f=K.map(k=>(post-xm)/Math.max(.02,Math.abs(k[0])-xm)),zy=Math.min(z1-.30,...K.map((k,i)=>Math.min(k[2]-(Math.abs(k[0])-xm)*1.35,(zp-clamp(f[i],0,.8)*k[2])/(1-clamp(f[i],0,.8)))));
      ends.forEach((E,i)=>this.hang(run(E,[[K[i][0],y,K[i][2]],[E.s*xm,y,zy],[E.s*xm,y,zy-.035]],'ends'+i),z1));
      const h=A.hug([[xm,0],[-xm,0]],R+.0025),f1=A.round(R),ring=(k,t)=>h.map((v,i)=>[lerp(v[0],f1[i][0],t),y+lerp(v[1],f1[i][1],t),zy-.022-k]),H=[ring(0,0),ring(.012,0),...[.25,.5,.75,1].map(k=>ring(.012+.075*k,smooth(0,1,k)))];this.K.add(m.pipe,tri3([...A.skin(H,true),...A.lid(H[0])]));this.muffler(0,y,zy-.105,R);return}
    if(ends.length<2&&d.dual){// one turbo, two pipes: the second one leaves at a slant and crosses over behind the post
      const E=ends[0],k=down(E),x=.17*E.s,zb=Math.min(z1-.15,k[2]-step(Math.abs(k[0]-x))-.05),z0=zb-.34-.07;this.hang(run(E,[k,[x,y,zb+.03],[x,y,z0]],'ends0'),z1);this.tube(m.pipe,A.way([[x,y,zb],[-x,y,zb-.34],[-x,y,z0]],rb),R,{name:'branch',group:'ends0'});this.band(m.steel,[x-E.s*R*1.5,y,zb-R*1.5],[-E.s*.707,0,-.707],R+.0022,.005);for(const s of[1,-1])this.muffler(x*s,y,z0,R);return}
    for(const E of ends){const k=down(E),x=clamp(Math.abs(k[0]),Math.max(.15,post),.20)*E.s,dx=Math.abs(x-k[0]),from=E.till??9,zs=Math.min(k[2]-step(dx)-.004,from-step(dx),z1-.10),z0=Math.min(z1-.245,zs-.04,k[2]-rb-.02);this.hang(run(E,[[k[0],y,k[2]],...(dx>.003?[...(from<9?[[k[0],y,from]]:[]),[x,y,zs]]:[]),[x,y,z0]],'ends'+E.q),z1);this.muffler(x,y,z0,R)}},
  // held up by an arm off the post: over the top of one that's running back past it, or out to the side of one that's on its way down
  hang(L,z1){const{K,m,R}=this,A=Plumb,z=z1-.192;let q=null;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],t=A.unit(A.less(b,a));
      if(a[2]>z&&b[2]<=z){const p=A.mid(a,b,(a[2]-z)/(a[2]-b[2])),up=p[1]+R+.016;if(up<.02&&Math.abs(p[0])>.06){const s=Math.sign(p[0]);this.band(m.dark,p,t,R+.0035,.016);this.strut(m.black,[s*.03,up,z],[p[0]+s*.012,up,z],.016,.010);K.add(m.dark,chunk(.014,.020,.014,.003),p[0],up-.008,z);return}}
      if(t[1]<-.86){const y=clamp(-.06,b[1],a[1]),p=A.mid(a,b,(a[1]-y)/(a[1]-b[1]));if(y<.01&&Math.abs(p[0])>.06+R&&(!q||Math.abs(y+.06)<Math.abs(q.p[1]+.06)))q={p,t}}}
    if(!q)return;const{p,t}=q,s=Math.sign(p[0]),o=[s*.030,p[1],clamp(p[2],z,z1-.142)],u=A.unit(A.less(p,o));this.band(m.dark,p,t,R+.0035,.018);this.strut(m.black,o,A.plus(p,u,-R),.012,.016);K.add(m.dark,chunk(.012,.044,.026,.003),o[0]+s*.007,o[1],o[2])},
  muffler(x,y,z,R){const{K,m,d}=this,k=d.muffler,A=Plumb;
    // a can: a shell with rolled ends, wider than it's tall if it's that kind
    const can=(r0,l,mt,wide=1)=>{const r=Math.max(r0,R+.012),q=[[R*1.02,0],[R*1.06,.012],[r*.80,.024],[r*.97,.030],[r,.040],[r,l-.040],[r*.97,l-.030],[r*.80,l-.024],[R*1.06,l-.012],[R*1.02,l]].map(v=>[v[0],v[1]]),g=wheelOf(q,18);K.add(mt,put(g,0,0,0,-PI/2),x,y,z,0,0,0,[wide,1,1]);for(const s of[.036,l-.036])K.add(m.steel,put(cyl(r+.0022,.007,18),0,0,0,PI/2),x,y,z-s,0,0,0,[wide,1,1]);return l},
      hw=k==='comfort'?.42:k==='muffled'?.24:k==='street'?.28:k==='race'?.22:.36;let l=0;
    if(k==='race')l=can(.052,hw,m.steel);else if(k==='warm')l=can(.045,hw,m.cut);else if(k==='street')l=can(.058,hw,m.pipe,1.5);else if(k==='stock')l=can(.060,hw,m.iron,1.6);else if(k==='comfort')l=can(.074,hw,m.iron,1.7);
    else if(k==='muffled'){l=can(.056,hw,m.iron,1.5);this.tube(m.pipe,[[x,y,z-l+.004],[x,y,z-l-.036]],R,{name:'link'});z-=l+.032;l=can(.056,hw,m.iron,1.5)}
    // and out, turned down a little so the rain stays out
    const e=z-l,L=A.way([[x,y,e+.004],[x,y,e-.075],[x,y-.026,e-.135]],Math.max(R*3,.10));this.tube(m.pipe,L,R,{open:.05,in:R*.88,name:'tail'});this.tailz=[x,y-.026,e-.135,R]},
});
