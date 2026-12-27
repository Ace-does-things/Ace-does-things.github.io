/* What pushes the air in: turbos, the one on a belt, the cooler, and every pipe between them and the engine. Same rules as plumbing.js, which has the rest of the pipes.
   A turbo is two spirals on one shaft. The iron one stands on a foot bolted to the exhaust. The alloy one is on the front of it, with the wheel showing. R is about how big
   round the middle of it is, and everything else is measured off that. */
"use strict";
Object.assign(Cutaway.prototype,{
  /* where they go. On a straight engine that's on top of a cast manifold, or hung under a header. On a V or a flat one it's the back corner, one a side if there are two.
     A header that runs all the way back puts them behind the stand */
  perch(){const{d,W,pitch}=this,twin=d.air==='twin',I=d.layout==='I',n=W.per;let R=lerp(.058,.098,d.size)*(twin?.84:1),mode=d.header==='long'?'behind':!I?'corner':d.header==='log'&&d.head!=='flat'?'top':'low',halves=false;
    // two in a row only fit if there's length enough for a downpipe between them
    if(I&&twin&&mode!=='behind'){const most=(n/2*pitch-.090)/2.46;if(n>3&&most>.045){halves=true;R=Math.min(R,most)}else mode='behind'}
    return{mode,twin,R,halves,r:clamp(this.R*.85,.020,.034)}},
  // how far out the cover on one side sticks
  girth(B){return Math.max(...[-1,1].map(k=>Math.abs(this.P(B,B.e*this.hw*.95,this.deck+B.lid*(k>0?1:.5))[0])))},
  // how high its foot is, in the back corner
  footing(p,yk,rb){const{plan:{R},hw,ro,d}=this;return Math.max(yk+rb+.022,d.layout==='F'?hw+.06*R+.015:p[1]+ro+.012-.12*R)},

  /* from the end of every manifold to a turbo, through it, and on. Gives back where the tailpipes start */
  spool(ends,z1){const{m,d,low,plan:T}=this,{R,r,mode,twin}=T,A=Plumb,F=d.layout==='F',rb=Math.max(r*1.5,.042),feet=[],pipe_=(P,g,o)=>this.tube(m.pipe,A.way(P,rb),r,{name:'up pipe',group:'up'+g,...o}),lid=.0115;
    if(mode==='top')feet.push(...ends);
    if(mode==='low'){let l=ends,drop=.030;
      if(!twin&&ends.length>1){// a straight eight's front four run back and lean in with the rear four
        const[a,c]=ends,y=a.p[1];l=[c];drop=.175;pipe_([a.p,[a.p[0],y-.060,a.p[2]],[a.p[0],y-.060,c.p[2]+.075],[c.p[0],y-.135,c.p[2]]],'b')}
      for(const E of l){const f=[E.p[0],E.p[1]-drop,E.p[2]];this.tube(m.pipe,[A.plus(E.p,E.d,-.004),[f[0],f[1]+lid,f[2]]],r,{name:'up pipe',group:'up'+E.q});feet.push({f,up:-1,s:E.s,q:E.q})}}
    if(mode==='corner'){const z0=E=>Math.min(E.p[2]-rb-.012,F?z1-.016-r:9,d.header==='uneven'&&!F?E.loops-1.84*R:9);
      for(const E of ends){if(!twin&&E.s>0)continue;if(E.f){feet.push(E);continue}const zt=z0(E),c=A.plus(E.p,E.d,(E.p[2]-zt)/-E.d[2]),f=[c[0],this.footing(E.port,c[1],rb),zt];pipe_([A.plus(E.p,E.d,-.004),c,[f[0],f[1]-lid,f[2]]],E.q);feet.push({f,up:1,s:E.s,q:E.q,corner:c})}
      if(!twin){// the other side comes across under the back of the pan
        const E=ends.find(E=>E.s>0),{corner:c,cast}=feet[0],l=this.across(E,r,z1),[,yc,zc]=l[1],x=c[0]-feet[0].s*.10;
        pipe_([...l,...(Math.abs(c[2]-zc)>.03?[[x,yc,zc]]:[]),[c[0],yc,c[2]],[c[0],c[1]-(cast?cast+.020:0),c[2]]],'x',{name:'crossover'});if(cast)this.plate(m.steel,[c[0],c[1]-cast-.025,c[2]],[0,-1,0],r,{ears:2})}}
    if(mode==='behind'){const zb=z1-.202-r-.024,y=Math.min(this.deepest+.012,...ends.map(E=>E.p[1]-.010)),yf=y+rb+.026,xb=Math.max(.15,...ends.map(E=>Math.abs(E.p[0]))),to=E=>{const dn=E.d[1]<-.6;return[A.plus(E.p,E.d,-.004),...(dn?[[E.p[0],y,E.p[2]+E.d[2]*(E.p[1]-y)],[E.s*xb,y,Math.min(E.p[2]-.12,z1-.06)]]:[]),[E.s*xb,y,zb]]};
      for(const E of ends){const own=twin||E.s<0||ends.length<2;pipe_([...to(E),...(own?[[E.s*xb,yf-lid,zb]]:[[-E.s*xb,y,zb]])],E.q);if(own)feet.push({f:[E.s*xb,yf,zb],up:1,s:E.s,q:E.q})}
      // two of them off one manifold: a branch goes across behind the post
      if(twin&&ends.length<2){const s=ends[0].s;pipe_([[s*xb,y,zb],[-s*xb,y,zb],[-s*xb,yf-lid,zb]],'b',{name:'branch'});feet.push({f:[-s*xb,yf,zb],up:1,s:-s,q:1})}}
    this.comps=[];this.fans=[];return feet.map(F_=>this.turbo(F_,z1))},

  /* a spiral that goes round a wheel, thin where it starts and fat where it leaves, then straight off along D. h says which way round it winds. Gives back the end of it */
  snail(mat,c,D,h,Rd,r1,L,r2,name){const n=[D[1]*h,-D[0]*h],a1=Math.atan2(n[1],n[0]),P=[],r=[],N=20;for(let i=0;i<=N;i++){const k=i/N,q=r1*(.22+.78*Math.pow(k,.8)),a=a1-h*TAU*(1-k);P.push([c[0]+Math.cos(a)*(Rd+q),c[1]+Math.sin(a)*(Rd+q),c[2]]);r.push(q)}
    const e=P[N].slice();for(const k of[.45,1]){P.push([e[0]+D[0]*L*k,e[1]+D[1]*L*k,e[2]]);r.push(lerp(r1,r2,k))}this.tube(mat,P,r,{n:10,name,group:name});return P[P.length-1]},
  // something turned on a lathe, on the same axis as the shaft. l: [how far out, how far forward]
  spun(mat,l,c,R=1,n=20){this.K.add(mat,put(wheelOf(l.map(v=>[Math.max(.0001,v[0]*R),v[1]*R]),n),0,0,0,PI/2),...c)},

  /* the hot half, on its foot, and the shaft. The other half goes on once we know which way the air's leaving */
  turbo({f,up,s,q},z1){const{K,m,plan:{R,mode}}=this,A=Plumb,c=[f[0]+s*.82*R,f[1]+up*1.22*R,f[2]],on=(M,g,x,y,z)=>K.add(M,g,c[0]+x,c[1]+y,c[2]+z);
    // a square foot on a square flange, four bolts
    for(const k of[1,-1])K.add(k>0?m.iron:m.steel,chunk(.80*R,.0105,.95*R,.003),f[0],f[1]+k*up*.0056,f[2]);for(const x of[1,-1])for(const z of[1,-1])K.add(m.steel,cyl(.0050,.034,6),f[0]+x*.31*R,f[1],f[2]+z*.385*R);
    this.snail(m.iron,c,[0,-up],s*up,.50*R,.32*R,1.22*R-.010,.345*R,'turbine'+q);
    this.spun(m.iron,[[.24,.27],[.56,.27],[.64,.20],[.66,.06]],c,R);this.spun(m.iron,[[.66,-.06],[.60,-.22],[.47,-.31],[.435,-.36],[.435,-.58]],c,R);this.band(m.steel,[c[0],c[1],c[2]-.60*R],[0,0,1],.50*R,.075*R,{n:18});K.add(m.steel,chunk(.10*R,.13*R,.16*R,.002),c[0]+s*.50*R,c[1]+.10*R,c[2]-.60*R);
    // the middle, where the bearings are, with oil going in the top and out the bottom
    this.spun(m.dark,[[.40,.24],[.40,.33],[.27,.37],[.25,.60],[.30,.80]],c,R,16);const zo=.50*R;on(m.dark,chunk(.24*R,.12*R,.24*R,.003),0,.27*R,zo);on(m.brass,cyl(.0062,.012,6),0,.36*R,zo);on(m.dark,chunk(.30*R,.10*R,.24*R,.003),0,-.28*R,zo);
    this.oiling(c,R,zo,s,z1);
    const o=[c[0],c[1],c[2]-.62*R],back=Math.max(.052,this.R*1.55),v=[c[0],c[1],o[2]-back],E={p:o,d:[0,0,-1],r0:.435*R,s,q};this.comps.push({c:[c[0],c[1],c[2]+1.04*R],R,s,foot:-up});
    if(mode==='top'){const x=s*Math.max(Math.abs(c[0]),Math.abs(f[0])+this.logR+this.R+.012);E.via=[[x,c[1],v[2]]];E.k=[x,0,v[2]]}
    else if(mode==='low'){E.via=[v];E.k=v}
    else{const x=s*clamp(Math.abs(c[0]),.15,.20);E.via=[v];E.k=[x,0,v[2]-(Math.abs(c[0])-Math.abs(x))*.25]}
    return E},
  // how wide the pan is this far down
  panned(y){const y0=-this.yr,k=clamp((y0-y)/(y0-this.low),0,1);return(this.d.layout==='F'?this.sweep*.95:this.xr-.006)*(k<.3?lerp(1,.94,k/.3):lerp(.94,.80,(k-.3)/.7))},
  /* a thin steel line in the top and a fat hose out the bottom, both to the engine */
  oiling(c,R,zo,s,z1){const{K,m,d,xr,hw,yr,low,plan:{mode}}=this,A=Plumb,z=c[2]+zo,x=c[0],y=c[1]-.33*R,top=[x,c[1]+.36*R+.006,z],over=[top,[x,top[1]+.012,z],[x+s*.44*R,top[1]+.012,z]],I=d.layout==='I',F=d.layout==='F',side=v=>s*(this.panned(v)-.012);
    // where it goes in gets a fitting
    const go=(P,r,mt,name,bend=.02)=>{const L=A.way(P,bend,.42),n=L.length,t=A.unit(A.less(L[n-1],L[n-2]));this.tube(mt,L,r,{n:7,name,group:'oil'+s+Math.round(z*1e3)});this.band(m.dark,A.plus(L[n-1],t,-.013),t,r+.0055,.010,{n:8})};let D,U;
    if(mode==='behind'){const e=F?[s*(this.sweep+.035),-.012]:[s*.045,Math.max(low+.022,-.172)],zi=z1+.004,yb=F?y-.02:e[1]+.030,k=F?0:s*.040;D=[[x,y,z],[x,yb,z],[e[0]+k,e[1]+(F?0:.006),z1-.045],[e[0],e[1],zi]];U=[...over,[x+s*.44*R,yb-.016,z],[e[0]+k,e[1]-.018,z1-.045],[e[0],e[1]-.018,zi]]}
    else if(F){const yb=y-.016,xe=s*(this.sweep+.05),zi=z1+.035;D=[[x,y,z],[x,yb,z],[xe,yb,z],[xe,yb,zi],[xe,hw-.008,zi]];U=[top,[x,top[1]+.012,z],[x-s*.44*R,top[1]+.012,z],[xe-s*.022,hw+.075,z],[xe-s*.022,hw+.075,zi],[xe-s*.022,hw-.008,zi]]}
    else if(I){const hi=mode==='top',yb=hi?Math.min(-.012,y-.10):clamp(y-.022,low+.050,-yr-.026),xe=v=>hi?s*(xr-.012):side(v),dn=hi||y-.02>yb;D=[[x,y,z],...(dn?[[x,yb,z]]:[[x,y-.020,z],[x-s*.03,y-.020,z]]),[xe(yb),yb,z]];const y2=yb+(hi?-.022:.024);U=hi?[...over,[x+s*.44*R,y2,z],[xe(y2),y2,z]]:[top,[x,top[1]+.012,z],[x-s*.44*R,top[1]+.012,z],[xe(y2)+s*.03,y2,z],[xe(y2),y2,z]]}
    else{const yb=-yr-.030,zi=Math.max(z+.05,z1+.05);D=[[x,y,z],[x,yb+.05,z],[x-s*.05,yb,lerp(z,zi,.4)],[side(yb),yb,zi]];U=[...over,[x+s*.44*R,yb+.03,z],[x-s*.05,yb-.022,lerp(z,zi,.4)],[side(yb-.022),yb-.022,zi]]}
    go(D,.0062,m.hose,'drain',.045);go(U,.0032,m.steel,'oil feed',.016)},

  /* the cold half: a spiral with a bell on the front, and the wheel in it that you can see turning. The air leaves along D */
  squeezer({c,R,s,foot},D,h,r){const{K,m}=this,n=[D[1]*h,-D[0]*h],e=this.snail(m.alloy,c,D,h,.60*R,.34*R,1.28*R,r,'compressor'+s+Math.round(c[2]*1e3));
    this.spun(m.alloy,[[.74,.07],[.62,.27],[.53,.35],[.50,.41],[.50,.58],[.60,.66],[.63,.71],[.59,.75],[.50,.71]],c,R,22);this.spun(m.dark,[[.50,.71],[.425,.62],[.405,.52],[.400,.24],[.44,.12],[.62,-.01]],c,R,22);this.spun(m.alloy,[[.24,-.21],[.76,-.21],[.80,-.17],[.80,-.08],[.70,-.03]],c,R,22);for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;K.add(m.steel,put(cyl(.052*R,.05*R,6),0,0,0,PI/2),c[0]+Math.cos(a)*.70*R,c[1]+Math.sin(a)*.70*R,c[2]-.23*R)}
    // the wheel: a cone, a nut, and blades that start off leaning and straighten up
    const G=new T.Group(),J=new Kit(-.1,.1),p=[],put3=(t,th)=>[Math.cos(th)*t[0]*R,Math.sin(th)*t[0]*R,t[1]*R],hub=[[.085,.26],[.11,.16],[.20,.04],[.42,-.03],[.575,-.05]],tip=[[.385,.26],[.388,.17],[.425,.09],[.50,.02],[.585,-.005]],lean=[.95,.50,.18,-.06,-.34];
    J.add(m.steel,put(wheelOf([[.0001,.33],[.062,.33],[.075,.29],[.09,.20],[.15,.08],[.26,.00],[.44,-.05],[.59,-.065],[.59,-.09],[.0001,-.09]].map(v=>[v[0]*R,v[1]*R]),16),0,0,0,PI/2));J.add(m.steel,put(cyl(.055*R,.09*R,6),0,0,.37*R,PI/2));
    for(let i=0;i<9;i++){const a=i/9*TAU;for(let k=0;k<4;k++){const A=put3(hub[k],a+lean[k]),B=put3(tip[k],a+lean[k]),C=put3(tip[k+1],a+lean[k+1]),E=put3(hub[k+1],a+lean[k+1]);p.push(...A,...B,...C,...A,...C,...E)}}J.add(m.steel,tri3(p));J.into(G);G.position.set(...c);this.root.add(G);this.fans.push(G);
    // the can that lets some of the exhaust past once there's enough, on whichever side has room
    if(foot){let best=9,g=[1,0];for(let i=0;i<8;i++){const a=(i+.5)/8*TAU,v=[Math.cos(a),Math.sin(a)],k=Math.max(v[0]*(n[0]+D[0])*.75+v[1]*(n[1]+D[1])*.75,v[1]*foot-v[0]*s*.6,-v[0]*s*1.1);if(k<best){best=k;g=v}}const at=(k,z)=>[c[0]+g[0]*k*R,c[1]+g[1]*k*R,c[2]+z*R],q=1.16;
      const disc=(M,r1,l,z,r2=r1)=>K.add(M,put(cyl(r1*R,l*R,14,r2*R),0,0,0,PI/2),...at(q,z));K.add(m.alloy,bar(at(.72,-.17),at(q,-.17),.012,.005));disc(m.brass,.19,.09,-.055);disc(m.steel,.225,.035,.005);disc(m.brass,.19,.06,.05,.15);disc(m.steel,.045,.06,.11);
      K.add(m.steel,bar(at(q,-.10),at(q*.86,-1.30),.0050,.0050));K.add(m.steel,bar(at(q*.90,-1.30),at(.56,-1.30),.009,.005))}
    return{p:e,d:[D[0],D[1],0],r}},

  /* a turbo that runs off a belt, up high at the front */
  belt(){const{K,m,d,b,hw,deck,zf,pitch}=this,F=d.layout==='F',I=d.layout==='I',odd=d.header==='uneven',R=lerp(.066,.098,d.size),B=this.banks[0],s=I&&!odd?-1:1,z=zf-.36*R-.030;let x,y;
    if(I&&s<0){x=hw+1.30*R+.012;y=deck+B.lid+.30*R}else if(I){x=this.plenum.C[0]+this.plenum.pw+1.30*R+.012;y=this.plenum.C[1]+.2*R}else if(F){x=Math.max(Math.abs(this.port(B,'in').p[0])+this.rr+1.32*R+.02,.28);y=hw+1.32*R+.030}
    else{const q=this.P(B,B.e*hw*.80,deck+B.lid*.86);x=Math.max(Math.abs(q[0])+1.30*R+.014,this.beside(1,z,1.30*R,q[1]-R*.6));y=q[1]+.35*R}
    const c=[s*x,y,z],G=.62*R;// a gearbox on the back, a grooved wheel for the belt, and an arm to the head
    this.spun(m.alloy,[[.0001,-.21],[.70,-.21],[.70,-.42],[.58,-.50],[.30,-.52]],c,R);K.add(m.alloy,cyl(.40*R,.24*R,14).rotateX(PI/2),c[0]-s*.30*R,c[1]-.22*R,c[2]-.60*R);K.add(m.steel,put(cyl(.13*R,.30*R,8),0,0,0,PI/2),c[0]-s*.30*R,c[1]-.22*R,c[2]-.80*R);const zp=c[2]-1.02*R;for(let i=0;i<5;i++)K.add(i%2?m.dark:m.black,put(cyl((i%2?.44:.40)*R,.075*R,20),0,0,0,PI/2),c[0]-s*.30*R,c[1]-.22*R,zp+(i-2)*.075*R);K.add(m.steel,put(cyl(.07*R,.05*R,6),0,0,0,PI/2),c[0]-s*.30*R,c[1]-.22*R,zp-.21*R);
    const e=I?s<0?[-hw,deck+B.hh*.72]:[this.xr,.09]:F?[s*(deck+B.hh*.5),hw]:this.P(B,B.e*hw,deck+B.hh*.80),zb=c[2]-.36*R,a=[c[0]-s*.45*R,c[1]-.45*R];for(const k of[0,1]){const u=k?[e[0]+(F?s*.05:0),e[1]-(F?0:.045)]:e;K.add(m.dark,bar([a[0],a[1]+(k?-.02:.02),zb],[u[0],u[1],zb],.014,.020))}K.add(m.dark,F?chunk(.10,.010,.040,.002):put(chunk(.010,.075,.040,.002),0,0,0,0,0,I?0:-B.th),e[0]+(F?s*.025:0),e[1]-(F?0:.022),zb);
    return{c,R,s}},

  /* how far out a pipe this size has to stand to go up past every other pipe on that side */
  beside(s,z,r,y0=-9,y1=9){let x=0;for(const o of this.pipes){const w=o.r+r+.010;for(let i=1;i<o.P.length;i++){const a=o.P[i-1],b=o.P[i];let lo=0,hi=1;for(const[k,u,v]of[[2,z-w,z+w],[1,y0-w,y1+w]]){const e=b[k]-a[k];if(Math.abs(e)<1e-9){if(a[k]<u||a[k]>v)hi=-1}else{const p=(u-a[k])/e,q=(v-a[k])/e;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))}}if(lo<=hi)x=Math.max(x,s*lerp(a[0],b[0],lo)+w,s*lerp(a[0],b[0],hi)+w)}}return x},

  /* a pipe going up beside the engine turns in as soon as it can see the throttle over whatever's between them. How high that is */
  leaning(P,H,r){const{hw,deck,zf,zb,pitch,plenum:N}=this,c=r*1.18+.014,I=this.d.layout==='I',l=[];for(const B of this.banks)for(const[u,v]of[[1,1],[-1,1],[B.e,.62]]){const q=this.P(B,u*hw*.80,deck+B.lid*v);l.push([0,q[0],q[1]+(B.k?0:.012)])}for(const s of[1,-1])l.push([0,N.C[0]+s*(N.pw+.006),N.top]);l.push([2,zb,Math.max(...l.map(q=>q[2]).slice(0,-2))],[2,zb+pitch*.3,N.top]);
    let y=H[1]-.62*Math.hypot(P[0]-H[0],P[2]-H[2]);for(const[k,at,top]of l){const t=(at-H[k])/((P[k]-H[k])||1e-9),z=lerp(H[2],P[2],t);if(t<=.02||t>=1||!k&&(z<zb-r||z>zf+r))continue;y=Math.max(y,H[1]+(top+c-H[1])/t)}return Math.min(H[1],y)},

  /* from whatever's pushing, to the engine: straight there, or down through a cooler first */
  charge(to,z1){const{K,m,d,zf,hw,deck,low}=this,A=Plumb,I=d.layout==='I',F=d.layout==='F',cool=+d.cooler,turbo=AIRS_[d.air].kind==='turbo';if(!turbo){this.fans=[];this.comps=[this.belt()]}const U=this.comps,two=U.length>1,r=(.0265+.006*clamp(Forge.litres(d)/6,0,1))*(two&&!cool?.90:1),bend=Math.max(.052,r*1.9),
      lids=Math.max(...this.banks.map(B=>Math.max(...[1,-1].map(k=>this.P(B,k*hw*.80,deck+B.lid)[1]))))+.024+r+.010,all=I?U.every(u=>u.s===U[0].s):!two;
    // hose at each end, and one in the middle of a long straight
    const lay=(P,r1=r,r2=r,o={})=>{const L=A.way(P,bend),S=A.along(L),end=S[S.length-1];this.tube(m.alloy,L,(k,s)=>s<.05?lerp(r1,r,smooth(.02,.05,s)):end-s<.05?lerp(r2,r,smooth(.02,.05,end-s)):r,{name:'charge',group:'charge',...o});const n=L.length,a=A.unit(A.less(L[1],L[0])),b=A.unit(A.less(L[n-1],L[n-2]));if(!o.bare)this.joint(L[0],a,r1);if(!o.into)this.joint(L[n-1],b,r2);
      let far=0,at=0;for(let i=1;i<n;i++){const l=S[i]-S[i-1];if(l>far){far=l;at=i}}if(far>.36)this.joint(A.mid(L[at-1],L[at]),A.unit(A.less(L[at],L[at-1])),r)};
    // two of them blow into a lid with a hole in each side
    if(two&&!cool&&!to.box){K.add(m.alloy,cyl(.045,.012,18),to.x,to.y+.002,to.z);K.add(m.alloy,chunk(.112,.066,.104,.015),to.x,to.y+.038,to.z);for(const x of[1,-1])for(const z of[1,-1])K.add(m.steel,cyl(.005,.010,6),to.x+x*.040,to.y+.072,to.z+z*.036);to={x:to.x,y:to.y+.038,z:to.z,r:.034,box:.056,deep:.052}}
    /* the last of it. In the side of a lid, or down through an elbow. from: which side it's coming from, 0 for the front, 2 for the back */
    const land=from=>{if(!to.box){const y=Math.max(to.y+Math.max(.074,bend+.012),lids);return[[to.x,y,to.z],[to.x,to.y,to.z]]}const x=from===1||from===-1?from:0,z=x?0:from?-1:1,k=x?to.box:to.deep,P=q=>[to.x+x*q,to.y,to.z+z*q];return[...(lids>to.y+.03?[[P(k+.13)[0],lids,P(k+.13)[2]]]:[]),P(k+.026+bend*.9),P(k+.020)]},
      stub=from=>{if(!to.box)return;const x=from===1||from===-1?from:0,z=x?0:from?-1:1,k=x?to.box:to.deep;this.tube(m.alloy,[[to.x+x*(k-.004),to.y,to.z+z*(k-.004)],[to.x+x*(k+.022),to.y,to.z+z*(k+.022)]],to.r,{name:'stub',group:'charge'})},high=()=>land(-1)[0][1];
    if(!cool){U.forEach((u,i)=>{// up and over
        const front=two&&all&&u.c[2]-to.z>(to.deep||0)+r*2+.03&&u.c[2]===Math.max(...U.map(q=>q.c[2])),pair=two&&!all&&I&&u.s>0,from=front?0:pair?2:u.s,L=land(from),aim=front?[to.x,L[0][1],u.c[2]]:L[0],mode=turbo?this.plan.mode:'top';stub(from);
        if(mode==='top'||mode==='corner'){let D=A.unit([aim[0]-u.c[0],aim[1]-u.c[1],0]);for(let k=0;k<4;k++){const h=-Math.sign(D[0])||1,n=[D[1]*h*.94*u.R,-D[0]*h*.94*u.R];D=A.unit([aim[0]-u.c[0]-n[0],aim[1]-u.c[1]-n[1],0])}const e=this.squeezer(u,D,-Math.sign(D[0])||1,r);lay([e.p,A.plus(e.p,e.d,.045),...(front?[aim]:[]),...L],r,.034)}
        else{const out=mode==='low',e=this.squeezer(u,[0,1],out?u.s:-u.s,r),y=Math.max(L[0][1],lids),x=out?u.s*Math.max(Math.abs(e.p[0]),this.beside(u.s,u.c[2],r,e.p[1],y)):e.p[0],dx=Math.abs(x-e.p[0]);const at=front?[to.x,L[0][1],u.c[2]]:L[0],y1=this.leaning([x,0,e.p[2]],at,r);lay([e.p,...(dx>.004?[[e.p[0],e.p[1]+.03,e.p[2]],[x,e.p[1]+.05+dx*1.2,e.p[2]]]:[]),[x,y1,e.p[2]],...(front?[at]:[]),...L],r,.034)}});return}
    // down to the cooler, through it, and back up the other side
    const C=this.cooler(cool,!all||two&&!I,r),down=U.map(u=>({u,e:this.squeezer(u,[0,-1],-u.s,r)}));
    if(all&&two){const[f,k]=down.sort((a,b)=>b.u.c[2]-a.u.c[2]),x=k.e.p[0],y=C.y;lay([k.e.p,[x,y,k.e.p[2]],[C.in(k.u.s)[0],y,C.back-.06],C.in(k.u.s)]);lay([f.e.p,[f.e.p[0],y+.10,f.e.p[2]],[lerp(x,C.in(k.u.s)[0],.12),y,f.e.p[2]+.085]],r,r,{into:1})}
    else for(const{u,e}of down)lay([e.p,[e.p[0],C.y,e.p[2]],[C.in(u.s)[0],C.y,C.back-.06],C.in(u.s)]);
    const s=all?-U[0].s:1,z=zf-.052-r,L=land(s),y=Math.max(L[0][1],lids),x=s*Math.max(I?s>0?this.plenum.C[0]+this.plenum.pw+r+.022:d.head==='flat'?this.xr+r+.062:hw+r+.03:F?deck+this.banks[0].lid+r+.02:0,...(I?[]:this.banks.map(B=>this.girth(B)+r+.012)),this.beside(s,z,r,C.y,y)),o=C.out(s);stub(s);
    lay([...o,[x,o[o.length-1][1],z],[x,this.leaning([x,0,z],L[0],r),z],...L],r,.034)},

  /* a cooler, down low in front where nothing's in the way. Bars across, a tank on each end, and two legs off the stand. Gives back where its pipes go on */
  cooler(size,both,r){const{K,m,low,zf}=this,big=size>1,w=big?.50:.34,h=big?.19:.13,t=big?.072:.058,z=zf+.20,y=Math.min(low-.055-h/2,-.30)-(both?.065:0),g=Math.min(low-.40,-.62)+.105,n=Math.round(h/.0185),back=z-t/2-.034,xt=w/2+.028;
    K.add(m.dark,chunk(w,h,t*.80,.002),0,y,z);for(let i=0;i<n;i++)K.add(m.alloy,chunk(w,.0062,t,.0012),0,y-h/2+h*(i+.5)/n,z);for(const s of[1,-1]){K.add(m.alloy,chunk(w+.02,.010,t*1.06,.002),0,y+s*(h/2+.004),z);
      // tanks, a bit fatter where the pipe goes on
      K.add(m.alloy,chunk(.056,h+.022,t*1.04,.012),s*xt,y,z);K.add(m.alloy,cyl(r*1.32,.030,14).rotateX(PI/2),s*xt,y,z-t/2+.002);this.tube(m.alloy,[[s*xt,y,z-t/2+.012],[s*xt,y,back]],r,{name:'port',group:'charge'});
      const x=s*w*.32,yb=y-h/2-.008;K.add(m.black,bar([x,g-.012,z],[x,yb,z],.018,.018));K.add(m.dark,chunk(.046,.008,t*.9,.002),x,yb,z);K.add(m.dark,chunk(.040,.010,.050,.002),x,g+.003,z)}
    const yo=y+h/2+r+.022;if(both){K.add(m.alloy,chunk(.120,r*2+.022,t*.92,.012),0,yo-.004,z);this.tube(m.alloy,[[.050,yo,z],[.088,yo,z]],r,{name:'port',group:'charge'})}
    return{y,back,in:s=>[s*xt,y,back],out:s=>both?[[.088,yo,z],[.20+w*.2,yo,z]]:[[s*xt,y,back],[s*xt,y,back-.05]]}},
});
