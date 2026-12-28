/* What pushes the air in: turbos, the one on a belt, the cooler, and every pipe between them and the engine. Same rules as plumbing.js, which has the rest of the pipes.
   A turbo is two spirals on one shaft. The iron one stands on a foot bolted to the exhaust. The alloy one is on the front of it, with the wheel showing. R is about how big
   round the middle of it is, and everything else is measured off that. */
"use strict";
Object.assign(Cutaway.prototype,{
  /* where they go. On a straight engine that's on top of a cast manifold, or hung under a header. On a V or a flat one it's the back corner, one a side if there are two.
     A header that runs all the way back puts them behind the stand */
  perch(){const{d,W,pitch}=this,twin=d.air==='twin',I=d.layout==='I',n=W.per;let R=lerp(.058,.098,d.size)*(twin?.84:1),mode=d.header==='long'?'behind':!I?'corner':d.header==='log'&&d.head!=='flat'?'top':'low',halves=false;
    // two in a row only fit if there's length enough for a downpipe between them
    if(I&&twin&&mode!=='behind'){const most=(n/2*pitch-Math.max(.052,this.R*1.55)-this.R-.006)/2.44;if(n>3&&most>.045){halves=true;R=Math.min(R,most)}else mode='behind'}
    return{mode,twin,R,halves,r:clamp(this.R*.85,.020,.034)}},
  // how far out the cover on one side sticks
  girth(B){return Math.max(...[-1,1].map(k=>Math.abs(this.P(B,B.e*this.hw*.95,this.deck+B.lid*(k>0?1:.5))[0])))},
  // how high its foot is, in the back corner
  footing(p,yk,rb){const{plan:{R},hw,ro,d,banks:[B]}=this;return Math.max(yk+rb+.022,d.layout==='F'?(d.head==='flat'?B.lidw:hw)+.06*R+.015:p[1]+ro+.012-.12*R)},

  /* from the end of every manifold to a turbo, through it, and on. Gives back where the tailpipes start */
  spool(ends,z1){const{m,d,low,plan:T}=this,{R,r,mode,twin}=T,A=Plumb,F=d.layout==='F',rb=Math.max(r*1.5,.042),feet=[],pipe_=(P,g,o)=>this.tube(m.pipe,A.way(P,rb),r,{name:'up pipe',group:'up'+g,...o}),lid=.0115;
    if(mode==='top')feet.push(...ends);
    if(mode==='low'){let l=ends,drop=.030;
      if(!twin&&ends.length>1){// a straight eight's front four run back and lean in with the rear four
        const[a,c]=ends,y=a.p[1];l=[c];drop=.175;pipe_([a.p,[a.p[0],y-.060,a.p[2]],[a.p[0],y-.060,c.p[2]+.075],[c.p[0],y-.135,c.p[2]]],'b')}
      for(const E of l){const f=[E.p[0],E.p[1]-drop,E.p[2]];this.tube(m.pipe,[A.plus(E.p,E.d,-.004),[f[0],f[1]+lid,f[2]]],r,{name:'up pipe',group:'up'+E.q});feet.push({f,up:-1,s:E.s,q:E.q})}}
    if(mode==='corner'){const z0=E=>Math.min(E.p[2]-rb-.018,F?z1-.052-1.04*R:9,d.header==='uneven'&&!F?E.loops-1.84*R:9);
      for(const E of ends){if(!twin&&E.s>0)continue;if(E.f){feet.push(E);continue}const zt=z0(E),c=A.plus(E.p,E.d,(E.p[2]-zt)/-E.d[2]),f=[c[0],this.footing(E.port,c[1],rb),zt];pipe_([A.plus(E.p,E.d,-.004),c,[f[0],f[1]-lid,f[2]]],E.q);feet.push({f,up:1,s:E.s,q:E.q,corner:this.pipes[this.pipes.length-1].P.reduce((a,v)=>v[1]<a[1]-1e-6?v:a)})}
      if(!twin){// the other side comes across under the back of the pan
        const E=ends.find(E=>E.s>0),{corner:k,cast}=feet[0],c=cast?k:[k[0],k[1]+r*.12,k[2]-r*.65],fat=this.pipes.find(p=>p.name==='collector'&&p.group==='bank'+feet[0].q)?.r||0,l=this.across(E,r,z1,c[1]-Math.max((cast?cast+.020:0)+rb+.006,fat+r+.005)),[,yc,zc]=l[l.length-1],x=c[0]-feet[0].s*.10;
        pipe_([...l,...(Math.abs(c[2]-zc)>.03?[[x,yc,zc]]:[]),[c[0],yc,c[2]],[c[0],c[1]-(cast?cast+.020:0),c[2]]],'x',{name:'crossover'});if(cast)this.plate(m.steel,[c[0],c[1]-cast-.025,c[2]],[0,-1,0],r,{ears:2})}}
    if(mode==='behind'){const zb=z1-.202-r-.024,y=Math.min(this.deepest+.012,...ends.map(E=>E.p[1]-.010)),yf=y+rb+.026,xb=Math.max(.15,this.bell*.96+.036+.48*R,...ends.map(E=>Math.abs(E.p[0]))),to=E=>{const dn=E.d[1]<-.6;return[A.plus(E.p,E.d,-.004),...(dn?[[E.p[0],y,E.p[2]+E.d[2]*(E.p[1]-y)],[E.s*xb,y,Math.min(E.p[2]-.12,z1-.06)]]:[]),[E.s*xb,y,zb]]};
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
  turbo({f,up,s,q},z1){const{K,m,plan:{R,mode}}=this,c=[f[0]+s*.82*R,f[1]+up*1.22*R,f[2]],on=(M,g,x,y,z)=>K.add(M,g,c[0]+x,c[1]+y,c[2]+z);
    // a square foot on a square flange, four bolts
    for(const k of[1,-1])K.add(k>0?m.iron:m.steel,chunk(.80*R,.0105,.95*R,.003),f[0],f[1]+k*up*.0056,f[2]);for(const x of[1,-1])for(const z of[1,-1])K.add(m.steel,cyl(.0050,.034,6),f[0]+x*.31*R,f[1],f[2]+z*.385*R);
    this.snail(m.iron,c,[0,-up],s*up,.50*R,.32*R,1.22*R-.010,.345*R,'turbine'+q);
    this.spun(m.iron,[[.24,.27],[.56,.27],[.64,.20],[.66,.06]],c,R);this.spun(m.iron,[[.66,-.06],[.60,-.22],[.47,-.31],[.435,-.36],[.435,-.58]],c,R);this.band(m.steel,[c[0],c[1],c[2]-.60*R],[0,0,1],.50*R,.075*R,{n:18});K.add(m.steel,chunk(.10*R,.13*R,.16*R,.002),c[0]+s*.50*R,c[1]+.10*R,c[2]-.60*R);
    // the middle, where the bearings are, with oil going in the top and out the bottom
    this.spun(m.dark,[[.40,.24],[.40,.33],[.27,.37],[.25,.60],[.30,.80]],c,R,16);const zo=.50*R;on(m.dark,chunk(.24*R,.12*R,.24*R,.003),0,.27*R,zo);on(m.brass,cyl(.0062,.012,6),0,.36*R,zo);on(m.dark,chunk(.30*R,.10*R,.24*R,.003),0,-.28*R,zo);(this.oily??=[]).push([c,R,zo,s,z1]);
    const o=[c[0],c[1],c[2]-.62*R],back=Math.max(.052,this.R*1.55),v=[c[0],c[1],o[2]-back],E={p:o,d:[0,0,-1],r0:.435*R,s,q,under:c[1]-1.30*R};this.comps.push({c:[c[0],c[1],c[2]+1.04*R],R,s,foot:-up});
    if(mode==='top'){const x=s*Math.max(Math.abs(c[0]),Math.abs(f[0])+this.logR+this.R+.012);E.via=[[x,c[1],v[2]]];E.k=[x,0,v[2]]}
    else if(mode==='low'){E.via=[v];const x=this.plan.halves&&+this.d.cooler?s*clamp(Math.abs(c[0])+.94*R-this.R-.047,this.xr+this.R+.012,Math.abs(c[0])):c[0];E.k=[x,c[1],v[2]-Math.abs(x-c[0])*.5]}
    else{const x=s*clamp(Math.abs(c[0]),.15,.20);E.via=[v];E.k=[x,0,v[2]-(Math.abs(c[0])-Math.abs(x))*.25]}
    return E},
  // how far out the side of the engine is at this height: the pan, or the skirt of the block above it
  panned(y){const y0=-this.yr,k=clamp((y0-y)/(y0-this.low),0,1);return y>y0?this.xr:(this.d.layout==='F'?this.sweep*.95:this.xr-.006)*(k<.3?lerp(1,.94,k/.3):lerp(.94,.80,(k-.3)/.7))},
  /* how much air there is between a path r thick and the nearest pipe to it, leaving out the first bit where it comes off what it's bolted to */
  berth(P,r,from=.045){const{less,dot,plus,far}=Plumb,S=Plumb.along(P);let m=9;for(const o of this.pipes)for(let i=1;i<o.P.length;i++){const c=o.P[i-1],v=less(o.P[i],c),vv=dot(v,v),cone=typeof o.raw==='function'&&o.P.length<3;for(let j=1;j<P.length;j++){if(S[j]<from)continue;let a=P[j-1];const b=P[j];if(S[j-1]<from)a=Plumb.mid(a,b,(from-S[j-1])/(S[j]-S[j-1]));
      // a cone's fattest at one end, so that's looked at a slice at a time
      if(cone){const u=less(b,a),uu=dot(u,u)||1;for(const t of[0,.15,.35,.6,1]){const q=plus(c,v,t),g=far(less(plus(a,u,clamp(dot(less(q,a),u)/uu,0,1)),q))-o.raw(t)-r;if(g<m)m=g}if(m<-.02)return m;continue}
      // the two nearest points of two straight pieces
      const u=less(b,a),uu=dot(u,u),q=less(a,c),uv=dot(u,v),uq=dot(u,q),vq=dot(v,q),D=uu*vv-uv*uv;let s=D>1e-12?clamp((uv*vq-vv*uq)/D,0,1):0,t=vv>1e-12?clamp((uv*s+vq)/vv,0,1):0;if(uu>1e-12)s=clamp((uv*t-uq)/uu,0,1);const d=far(less(plus(q,u,s),plus([0,0,0],v,t)))-o.r-r;if(d<m){m=d;if(m<-.02)return m}}}return m},
  // the first of these that's clear all the way, or the one that comes closest to it
  clear(l,r,from,more){let best=l[0],m=-9;const look=l=>{for(const P of l){const g=this.berth(P,r,from);if(g>m){m=g;best=P;if(g>.0015)return}}};look(l);if(more&&m<-.0022)look(more());return best},
  /* a thin steel line in the top and a fat hose out the bottom, both to the engine */
  oiling(c,R,zo,s,z1){const{K,m,d,b,xr,hw,yr,low,bell,deck,plan:{mode}}=this,A=Plumb,z=c[2]+zo,x=c[0],y=c[1]-.33*R,yt=c[1]+.36*R+.018,I=d.layout==='I',F=d.layout==='F',rd=.0062,ru=.0032,in_=v=>s*(this.panned(v)-.012),on=[x,y,z],top=[[x,yt-.012,z],[x,yt,z]],each=(...l)=>l.reduce((a,q)=>a.flatMap(v=>q.map(w=>[...v,w])),[[]]);
    // where it goes in gets a fitting
    const go=(l,r,mt,name,bend,from,more)=>{const L=A.way(this.clear(l,r,from,more),bend,.42),n=L.length,t=A.unit(A.less(L[n-1],L[n-2]));this.tube(mt,L,r,{n:7,name,group:'oil'+s+Math.round(z*1e3)});this.band(m.dark,A.plus(L[n-1],t,-.013),t,r+.0055,.010,{n:8})},drain=(l,more)=>go(l,rd,m.hose,'drain',.040,1.05*R,more),feed=(l,more)=>go(l,ru,m.steel,'oil feed',.016,undefined,more);
    if(mode==='behind'){// in through the gap between the two halves, then forward past the edge of the stand's plate and into the side of the pan, or the block above it
      const zi=z1+.034,x_=(v,o=.018)=>s*(Math.max(Math.sqrt(Math.max(0,bell*bell-v*v)),this.panned(v))+o),y0=Math.max(low+.024,-.172),down_=k=>[0,.03,.06,.09,.12,.15,.18,.21].map(v=>y0+k+v).filter((v,i)=>!i||v<y-.01&&(!F||v<-yr-.012)),down=down_(0),w=(v,yd,h,k,o)=>{const q=x_(v+h,o);return[[q,yd+h,z],[q,v+h,z+Math.max(.05,Math.abs(yd-v))],[q,v+h,zi+k],[in_(v+h),v+h,zi+k]]};
      const hose=([o,v,h])=>{const yd=Math.min(y-.03,v+h);return[on,[x,yd,z],...w(v,yd,0,0,o)]};drain(each([.018,.011],down,[.05,.02,.08]).map(hose),()=>each([.018,.030],[...down_(.01),...down_(.02)],[.05,.02]).map(hose));const e=this.pipes[this.pipes.length-1].P,v=e[e.length-1][1],yd=Math.min(y-.03,v+.05);feed(each(F?[-.024,-.036,.022]:[.026,.036,.050,-.026],[.010,.026]).map(([h,k])=>[...top,[x_(v+h),yt,z],...w(v,yd,h,k)]));return}
    if(F){// down onto the top of the block
      const yb=y-.016,flat=d.head==='flat',xe=s*(flat?Math.min(this.sweep+.05,Math.max(this.sweep+.012,deck-1.05*b)-.016):this.sweep+.05),past=(q,h)=>s*Math.max(Math.abs(xe+s*q),Math.sqrt(Math.max(0,(bell+.010)**2-(yb+h)**2))),k=[.035,.050,.065];drain(each(k,[0,-.02,-.04,.03],[0,-.014,-.021,-.028]).map(([k,q,h])=>[past(q,h),yb+h,z1+k]).map(e=>[on,[x,e[1],z],[e[0],e[1],z],e,[e[0],hw-.008,e[2]]]));
      const l=this.pipes[this.pipes.length-1].P,e=l[l.length-1];feed(each([-.022,.022,-.036],[.034,.050,.020],[0,.014]).map(([q,h,k])=>[...top,[x-s*.44*R,yt,z],[e[0]+s*q,Math.min(yt,yb+h),z],[e[0]+s*q,Math.min(yt,yb+h),e[2]+k],[e[0]+s*q,hw-.008,e[2]+k]]));return}
    if(I){const hi=mode==='top',k=[0,.02,-.02,.04,-.04,.06,-.06,.08,-.08],y1=hi?Math.min(-.012,y-.10):clamp(y-.022,low+.050,-yr-.026);drain(each(k,[0,.02,-.02]).map(([v,q])=>{const yb=clamp(y1+v,low+.020,hi?y-.05:-yr-.008);return[on,...(hi||y-.02>yb?[[x,yb,z]]:[[x,y-.020,z],[x-s*.03,y-.020,z]]),[in_(yb)+s*.03,yb,z+q],[in_(yb),yb,z+q]]}));
      const e=this.pipes[this.pipes.length-1].P,yb=e[e.length-1][1],zb=e[e.length-1][2];feed(hi?each([-.022,.022,-.04,.04],[1,-1],[0,.02,-.02]).map(([v,q,w])=>[...top,[x+s*q*.44*R,yt,z],[x+s*q*.44*R,yb+v,z],[in_(yb+v)+s*.03,yb+v,z+w],[in_(yb+v),yb+v,z+w]]):each([.024,.036,.050,.018,.070,.090],[.028,.045,.060,.012]).map(([v,w])=>[...top,[x-s*.44*R,yt,z],[in_(yb+v)+s*.03,yb+v,zb+w],[in_(yb+v),yb+v,zb+w]]),
        // under a straight eight there's more in the way. Straight up first and then in, or straight in and then up
        hi||this.plan.twin?null:()=>each([.024,.050,-.020,.080],[.045,.065,.090,.028]).map(([v,w])=>[...top,[x,yb+v,z],[in_(yb+v)+s*.030,yb+v,zb+w],[in_(yb+v),yb+v,zb+w]]).concat(each([.024,.050,-.020],[.028,0,.050],[0,.03,-.03]).map(([v,w,q])=>[...top,[s*Math.max(s*in_(yb+v),s*in_(yt))+s*.034,yt,z+q],[in_(yb+v)+s*.030,yb+v,zb+w],[in_(yb+v),yb+v,zb+w]])));return}
    // from the back corner of a V: the hose goes forward underneath, then in, wherever there's a way past the pipes. The thin one goes straight into the back of the head, or into the side of it if that's nearer
    drain(each([0,.03,-.03,.06,-.06,.09,.12],[0,.03,.06],[0,.03,.06,.09]).map(([v,q,k])=>{const yb=clamp(-yr-.030+v,low+.020,-.010),zi=Math.max(z+.055,z1+.05)+k,xd=x+s*q;return[on,...(q?[[x,yb+q,z]]:[]),[xd,yb,z],[xd,yb,zi],[in_(yb),yb,zi]]}).concat(each([0,.03,-.03,.06,-.06],[.03,.05,.07],[0,.04]).map(([v,q,k])=>{const yb=clamp(-yr-.030+v,low+.020,-.010),zi=Math.max(z+.055,z1+.05)+k,xd=x+s*q;return[on,[x,y-.020,z],[xd,y-.020-q*1.2,z],[xd,yb,z],[xd,yb,zi],[in_(yb),yb,zi]]}),each([0,.03,-.03,.06,-.06],[0,.03]).map(([v,k])=>{const yb=clamp(-yr-.030+v,low+.020,-.010),xi=s*(Math.max(Math.sqrt(Math.max(0,bell*bell-yb*yb)),this.panned(yb))+.018);return[on,[x,yb,z],[xi,yb,z],[xi,yb,z1+.034+k],[in_(yb),yb,z1+.034+k]]})));
    const B=this.banks.find(B=>(B.th>0?1:-1)===s)||this.banks[0];feed(z>z1-.012?each([.86,.95,.74,.60],[.034,.050,.022],[.44,1.36,.9]).map(([v,k,u])=>{const q=k=>[...this.P(B,B.e*(hw+k),deck+(B.hh||B.lid)*v),z],a=q(k),x_=x-s*u*R;return[...top,...(s*(x_-a[0])>.004?[[x_,yt,z],[x_,a[1]+(s*(x_-a[0]))*-Math.tan(-Math.abs(B.th)),z]]:[[a[0],yt,z]]),a,q(-.006)]}):each([0,1],[.30,.55,.05],[.35,.60,.18]).map(([low,u,v])=>{const h=this.P(B,B.e*hw*u,deck+(B.hh||B.lid)*v),x_=s*Math.min(Math.abs(h[0]),Math.abs(x)-1.36*R),xo=x-s*1.42*R;return[...top,...(low?[[xo,yt,z],[xo,h[1],z]]:[[x_,yt,z]]),[x_,h[1],z],[x_,h[1],z1+.004]]}))},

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
  belt(){const{K,m,d,hw,deck,zf,pitch}=this,F=d.layout==='F',I=d.layout==='I',V=!I&&!F,flat=d.head==='flat',odd=d.header==='uneven'&&!(flat&&I),R=lerp(.066,.098,d.size),s=I&&!odd?-1:1,B=this.banks.find(B=>B.th*s>0)||this.banks[0],z=zf-.36*R-.030-(odd&&V&&B.deep?pitch*.5:0);let x,y;
    if(I&&s<0){x=hw+1.30*R+.012;y=deck+B.lid+.30*R}else if(I){y=this.plenum.C[1]+.2*R;x=Math.max(this.plenum.C[0]+Math.max(this.plenum.pw,.062)+1.30*R+.012,this.beside(1,z,1.30*R,y-R,y+R))}else if(F){y=(flat?B.lidw:hw)+1.32*R+.030;x=Math.max(Math.abs(this.port(B,'in').p[0])+this.rr+1.32*R+.02,.28,this.beside(1,z,1.42*R,y-R,y+R,z-R))}
    else{const q=this.P(B,B.e*hw*.80,deck+B.lid*.86);x=Math.max(Math.abs(q[0])+1.30*R+.014,this.beside(1,z,1.30*R,q[1]-R*.6));y=Math.max(q[1]+.35*R,odd?this.port(B,'ex').p[1]+.45*R+.036:-9)}
    const c=[s*x,y,z];// a gearbox on the back, a grooved wheel for the belt, and an arm to the head
    this.spun(m.alloy,[[.0001,-.21],[.70,-.21],[.70,-.42],[.58,-.50],[.30,-.52]],c,R);K.add(m.alloy,cyl(.40*R,.24*R,14).rotateX(PI/2),c[0]-s*.30*R,c[1]-.22*R,c[2]-.60*R);K.add(m.steel,put(cyl(.13*R,.30*R,8),0,0,0,PI/2),c[0]-s*.30*R,c[1]-.22*R,c[2]-.80*R);const zp=c[2]-1.02*R;for(let i=0;i<5;i++)K.add(i%2?m.dark:m.black,put(cyl((i%2?.44:.40)*R,.075*R,20),0,0,0,PI/2),c[0]-s*.30*R,c[1]-.22*R,zp+(i-2)*.075*R);K.add(m.steel,put(cyl(.07*R,.05*R,6),0,0,0,PI/2),c[0]-s*.30*R,c[1]-.22*R,zp-.21*R);
    // two bars to a pad on the engine: high on the head, over the exhaust ports, or on the block where there's an intake in the way
    const zb=c[2]-.36*R,up=flat?.60:.92,e=I?s<0?[-hw,deck+B.hh*up]:[this.xr,.09]:F?[s*(deck+B.hh*(flat?.5:.90)),flat?B.lidw:hw]:this.P(B,B.e*hw,deck+B.hh*up),t=F?[1,0]:I?[0,1]:[Math.sin(B.th),Math.cos(B.th)],a=[c[0]-s*.45*R,c[1]-(F?.72:.45)*R],ze=d.cyl<3?Math.min(zb,B.z-pitch*.5+.012):Array.from({length:odd&&V?1:this.W.per-1},(_,i)=>B.z-(i+(odd&&V&&B.deep?1:.5))*pitch+(odd?0:.012)).reduce((a,v)=>Math.abs(v-zb)<Math.abs(a-zb)?v:a);
    for(const k of[1,-1])this.strut(m.dark,[a[0]+(F?s*k*.018:0),a[1]+(F?0:k*.018),zb],[e[0]+t[0]*k*.012,e[1]+t[1]*k*.012,ze],.012,.018);K.add(m.dark,F?chunk(.052,.010,.044,.002):put(chunk(.010,.052,.044,.002),0,0,0,0,0,I?0:-B.th),e[0],e[1],ze);
    return{c,R,s}},

  /* how far out a pipe this size has to stand to go up past every other pipe on that side, or along past them from z to z2. not: ones that don't count */
  beside(s,z,r,y0=-9,y1=9,z2=z,not){let x=0;for(const o of this.pipes){if(not?.test(o.name))continue;const w=o.r+r+.010;for(let i=1;i<o.P.length;i++){const a=o.P[i-1],b=o.P[i];let lo=0,hi=1;for(const[k,u,v]of[[2,Math.min(z,z2)-w,Math.max(z,z2)+w],[1,y0-w,y1+w]]){const e=b[k]-a[k];if(Math.abs(e)<1e-9){if(a[k]<u||a[k]>v)hi=-1}else{const p=(u-a[k])/e,q=(v-a[k])/e;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))}}if(lo<=hi)x=Math.max(x,s*lerp(a[0],b[0],lo)+w,s*lerp(a[0],b[0],hi)+w)}}return x},

  /* a pipe going up beside the engine turns in as soon as it can see the throttle over whatever's between them: the covers and what's on them, the intake, other pipes. How high that is */
  leaning(P,H,r,steep=.62){const{hw,deck,zf,zb,pitch,plenum:N}=this,A=Plumb,dx=P[0]-H[0],dz=P[2]-H[2],l=Math.hypot(dx,dz)||1e-6;let y=H[1]-steep*l;
    // t: how far along it is from the throttle to the pipe. top: how high something there is
    const over=(t,top)=>{if(t>.05&&t<1)y=Math.max(y,H[1]+(top-H[1])/t)};
    for(const o of this.pipes)if(o.group!=='charge')for(let i=1;i<o.P.length;i++){const a=o.P[i-1],b=o.P[i],n=Math.max(1,Math.ceil(A.far(A.less(b,a))/.02));for(let j=0;j<=n;j++){const q=A.mid(a,b,j/n),x=q[0]-H[0],z=q[2]-H[2];if(Math.abs(x*dz-z*dx)/l<o.r+r+.006)over((x*dx+z*dz)/(l*l),q[1]+o.r+r*1.18+.012)}}
    // the corners of the covers and the box. It's the side of the pipe that has to miss them, so the steeper it's climbing the more room it wants
    const y0=y;let slope=0;for(let k=0;k<3;k++){const c=v=>(r+.008)*Math.hypot(1,slope/Math.max(.03,Math.abs(v))),cx=c(dx),cz=c(dz),across=(x,top)=>{const t=(x-H[0])/(dx||1e-9),z=lerp(H[2],P[2],t);if(z>zb-r&&z<zf+r)over(t,top+cx)};y=y0;
      for(const B of this.banks)for(const[u,v]of[[1,1],[-1,1],[B.e,.62]]){const q=this.P(B,u*hw*.80,deck+B.lid*v);across(q[0],q[1]+(v===1?this.piled:0))}
      for(const s of[1,-1])across(N.C[0]+s*(N.pw+.010),N.top+.004);over((zb-H[2])/(dz||1e-9),this.lidtop+this.piled+cz);over((zb+pitch*.3-H[2])/(dz||1e-9),N.top+.004+cz);slope=Math.max(0,H[1]-y)}
    return y},

  /* from whatever's pushing, to the engine: straight there, or down through a cooler first */
  charge(to,z1){const{K,m,d,zf,hw,deck,low}=this,A=Plumb,I=d.layout==='I',F=d.layout==='F',V=d.layout==='V',cool=+d.cooler,turbo=AIRS_[d.air].kind==='turbo',D=d.fuel==='diesel';if(!turbo){this.fans=[];this.comps=[this.belt()]}const U=this.comps,two=U.length>1,r=(.0265+.006*clamp(Forge.litres(d)/6,0,1))*(two&&!cool?.90:1),bend=Math.max(.052,r*1.9);
    // how high the covers are, and how much is piled on them: a filler cap, a fuel rail, a diesel's hard lines
    this.lidtop=Math.max(...this.banks.map(B=>Math.max(...[1,-1].map(k=>this.P(B,k*hw*.80,deck+B.lid)[1]))));this.piled=D?.066:d.head==='flat'||d.feed==='direct'?.050:.020;
    const lids0=this.lidtop+this.piled+r+.012,all=I?U.every(u=>u.s===U[0].s):!two;
    // hose at each end, and one in the middle of a long straight
    const lay=(P,r1=r,r2=r,o={})=>{const L=A.way(P,bend),S=A.along(L),end=S[S.length-1];this.tube(m.alloy,L,(k,s)=>s<.05?lerp(r1,r,smooth(.02,.05,s)):end-s<.05?lerp(r2,r,smooth(.02,.05,end-s)):r,{name:'charge',group:'charge'});const n=L.length,a=A.unit(A.less(L[1],L[0])),b=A.unit(A.less(L[n-1],L[n-2]));this.joint(L[0],a,r1);if(!o.into)this.joint(L[n-1],b,r2);
      let far=0,at=0;for(let i=1;i<n;i++){const l=S[i]-S[i-1];if(l>far){far=l;at=i}}if(far>.36)this.joint(A.mid(L[at-1],L[at]),A.unit(A.less(L[at],L[at-1])),r)};
    // two of them blow into a lid with a hole in each side
    if(two&&!cool&&!to.box){const h=Math.max(.038,(I?Math.max(lids0,...this.pipes.filter(o=>/^rail/.test(o.name)).map(o=>o.P[0][1]+o.r+.034+.013)):-9)-to.y,...this.pipes.filter(o=>/^(line|jumper|highline)/.test(o.name)).flatMap(o=>o.P.filter(v=>Math.abs(v[2]-to.z)<.050).map(v=>v[1]+o.r+.034+.008-to.y)));K.add(m.alloy,cyl(I?.034:.045,h-.026,18),to.x,to.y+(h-.034)/2,to.z);K.add(m.alloy,chunk(.112,.066,.104,.015),to.x,to.y+h,to.z);for(const x of[1,-1])for(const z of[1,-1])K.add(m.steel,cyl(.005,.010,6),to.x+x*.040,to.y+h+.034,to.z+z*.036);to={x:to.x,y:to.y+h,z:to.z,r:.034,box:.056,deep:.052}}
    /* the last of it. In the side of a lid, or down through an elbow. from: which side it's coming from, 0 for the front, 2 for the back */
    const steep=to.box?.62:.22,loops_=s=>Math.max(-9,...this.pipes.filter(o=>/^(tube|rail)/.test(o.name)).flatMap(o=>o.P.filter(v=>o.name[0]==='r'?s<0:v[0]*s>0&&Math.abs(v[2]-to.z)<r+o.r+.010).map(v=>v[1]+o.r+r+.012))),land=from=>{const lids=Math.max(lids0,I&&(from===1||from===-1)?loops_(from):-9);if(!to.box){const y=Math.max(to.y+Math.max(.074,bend+.012),lids);return[[to.x,y,to.z],[to.x,to.y,to.z]]}const x=from===1||from===-1?from:0,z=x?0:from?-1:1,k=x?to.box:to.deep,P=q=>[to.x+x*q,to.y,to.z+z*q];return[...(lids>to.y+.004?[[P(k+.13)[0],lids,P(k+.13)[2]]]:[]),P(k+.026+bend*.9),P(k+.020)]},
      // how far out it has to come up to miss the box, and have room to turn in over it
      outer=(s,z,L)=>{const run=to.box?to.box+.030+bend*1.9:bend*2;return Math.max(I&&s>0?this.plenum.C[0]+this.plenum.pw+r+.022:0,s*to.x+Math.sqrt(Math.max(0,run*run-(z-to.z)**2)),to.box?s*L[L.length-2][0]+.006:-9)},
      stub=from=>{if(!to.box)return;const x=from===1||from===-1?from:0,z=x?0:from?-1:1,k=x?to.box:to.deep;this.tube(m.alloy,[[to.x+x*(k-.004),to.y,to.z+z*(k-.004)],[to.x+x*(k+.022),to.y,to.z+z*(k+.022)]],to.r,{name:'stub',group:'charge'})};
    if(!cool){U.forEach((u,i)=>{// up and over
        const front=two&&all&&u.c[2]-to.z>(to.deep||0)+r*2+.03&&u.c[2]===Math.max(...U.map(q=>q.c[2])),pair=two&&!all&&I&&u.s>0,from=front?0:pair?2:u.s,L=land(from),aim=front?[to.x,L[0][1],u.c[2]]:L[0],mode=turbo?this.plan.mode:'top',hung=mode==='low'||mode==='behind',loops=V&&mode==='corner'&&d.header==='uneven';stub(from);
        // round behind the tall pipes of an uneven header, then in
        const via=loops?[[u.s*this.girth(this.banks[0])*.72,L[0][1],u.c[2]]]:[],to_=via[0]||aim,y1=Math.max(this.leaning([u.c[0],0,u.c[2]],to_,r,steep),loops?Math.max(lids0,this.leaning(via[0],aim,r,steep)):-9);
        if(!hung&&!loops&&y1<u.c[1]+u.R){let D=A.unit([aim[0]-u.c[0],aim[1]-u.c[1],0]);for(let k=0;k<4;k++){const h=-Math.sign(D[0])||1,n=[D[1]*h*.94*u.R,-D[0]*h*.94*u.R];D=A.unit([aim[0]-u.c[0]-n[0],aim[1]-u.c[1]-n[1],0])}const e=this.squeezer(u,D,-Math.sign(D[0])||1,r);lay([e.p,A.plus(e.p,e.d,Math.min(.066,A.far(A.less(aim,e.p))*.4)),...(front?[aim]:[]),...L],r,to.r)}
        else{const out=mode==='low'||!turbo&&I&&u.s>0,e=this.squeezer(u,[0,1],out?u.s:-u.s,r),top=Math.max(L[0][1],lids0),x=out?u.s*Math.max(Math.abs(e.p[0]),I&&u.s>0?front?this.plenum.C[0]+this.plenum.pw+r+.022:outer(1,u.c[2],L):0,this.beside(u.s,u.c[2],r,e.p[1],top,u.c[2],/compressor|turbine|oil|drain|charge|stub/)):e.p[0],dx=Math.abs(x-e.p[0]),y=Math.max(e.p[1]+(dx>.004?.070+dx*1.2:0)+bend+.012,hung||out?this.leaning([x,0,e.p[2]],aim,r,steep):y1);
          lay([e.p,...(dx>.004?[[e.p[0],e.p[1]+.03,e.p[2]],[x,e.p[1]+.070+dx*1.2,e.p[2]]]:[]),[x,y,e.p[2]],...via.map(v=>[v[0],y,v[2]]),...(front?[aim]:[]),...L],r,to.r)}});return}
    // down to the cooler, through it, and back up the other side
    const C=this.cooler(cool,!all||two&&!I,r,Math.max(...U.map(u=>u.c[2]))+(all&&two?.26:.23+Math.max(0,U[0].R-.078)*4.5)),floor=Math.min(low-.40,-.62)+r+.06,
      // a big one hung low has no room to turn under it before the floor, so that one blows out sideways, off the top
      wide=u=>!(all&&two)&&u.c[1]-1.28*u.R-bend<floor,down=U.map(u=>({u,e:this.squeezer(u,wide(u)?[u.s,0]:[0,-1],-u.s,r)})).sort((a,b)=>b.u.c[2]-a.u.c[2]),k=down[down.length-1],i0=C.in(k.u.s),zq=C.back-.06;let yd=Math.max(floor,Math.min(C.y,...down.map(({e})=>e.p[1]-bend-(all&&two?.050:.006))));
    if(all&&two){// the back one steps out round the front one's downpipe, runs along under it, and picks up the other one on the way
      const f=down[0],s=k.u.s,[xk,yk,zk0]=k.e.p,x0=s*Math.max(s*xk,this.beside(s,zk0,r,yd,yk-.03,zq,/compressor|turbine|oil|drain|port|charge|stub/)),dx=Math.abs(x0-xk);if(dx>.004)yd=Math.max(floor,Math.min(yd,yk-.060-dx*1.2-bend));
      const fz=f.e.p[2],h=clamp(Math.min(f.e.p[1]-.020-yd,zq-.05-fz),.03,.10),zj=fz+h,zk=Math.max(zj+.004,Math.min(zj+.03,zq-.05));lay([k.e.p,...(dx>.004?[[xk,yk-.022,zk0],[x0,yk-.060-dx*1.2,zk0]]:[]),[x0,yd,zk0],[x0,yd,zk],[i0[0],C.y,zq],i0]);lay([f.e.p,[f.e.p[0],yd+h,fz],[x0,yd,zj]],r,r,{into:1})}
    else for(const{u,e}of down){const i=C.in(u.s),[x,y,z]=e.p;if(wide(u)){const xo=x+u.s*(bend+.016);lay([e.p,[xo,y,z],[xo,y,Math.min(z+.75*u.R+r+.03,zq-.06)],[i[0],C.y,zq],i]);continue}const x0=u.s*Math.max(u.s*x,this.beside(u.s,z,r,yd,y-.03,zq,/compressor|turbine|oil|drain|port|charge|stub|up pipe/)),dx=Math.abs(x0-x);
      lay([e.p,...(dx>.004?[[x,y-.022,z],[x0,y-.060-dx*1.2,z]]:[]),[x0,dx>.004?Math.min(yd,y-.060-dx*1.2-bend):yd,z],...(yd<C.y-.01?[[x0,yd,Math.min(z+bend*2.1,zq-.05)]]:[]),[i[0],C.y,zq],i])}
    const s=all?-U[0].s:1,z=zf-.052-r,L=land(s),x_=s*Math.max(I?s>0?this.plenum.C[0]+this.plenum.pw+r+.022:d.head==='flat'?this.xr+r+.062:hw+r+.03:F?deck+this.banks[0].lid+this.piled+r+.012:0,...(I?[]:this.banks.map(B=>this.girth(B)+r+.012)),this.beside(s,z,r,Math.min(C.y,yd),Math.max(L[0][1],lids0))),o=C.out(s);stub(s);const x=s*Math.max(s*x_,outer(s,z,L));lay([...o,[x,o[o.length-1][1],z],[x,this.leaning([x,0,z],L[0],r,steep),z],...L],r,to.r)},

  /* a cooler, down low in front where nothing's in the way. Bars across, a tank on each end, and two legs off the stand. Gives back where its pipes go on */
  cooler(size,both,r,z0){const{K,m,low,zf}=this,big=size>1,w=big?.50:.34,h=big?.19:.13,t=big?.072:.058,z=this.nose=Math.max(zf+.20,z0),y=Math.min(low-.055-h/2,-.30)-(both?.065:0),g=Math.min(low-.40,-.62)+.105,n=Math.round(h/.0185),back=z-t/2-.034,xt=w/2+.028;this.chin=y-h/2-.02;
    K.add(m.dark,chunk(w,h,t*.80,.002),0,y,z);for(let i=0;i<n;i++)K.add(m.alloy,chunk(w,.0062,t,.0012),0,y-h/2+h*(i+.5)/n,z);for(const s of[1,-1]){K.add(m.alloy,chunk(w+.02,.010,t*1.06,.002),0,y+s*(h/2+.004),z);
      // tanks, a bit fatter where the pipe goes on
      K.add(m.alloy,chunk(.056,h+.022,t*1.04,.012),s*xt,y,z);K.add(m.alloy,cyl(r*1.32,.030,14).rotateX(PI/2),s*xt,y,z-t/2+.002);this.tube(m.alloy,[[s*xt,y,z-t/2+.012],[s*xt,y,back]],r,{name:'port',group:'charge'});
      const x=s*w*.32,yb=y-h/2-.008;this.strut(m.black,[x,g-.012,z],[x,yb,z],.018,.018);K.add(m.dark,chunk(.046,.008,t*.9,.002),x,yb,z);K.add(m.dark,chunk(.040,.010,.050,.002),x,g+.003,z)}
    const yo=y+h/2+r+.022;if(both){K.add(m.alloy,chunk(.120,r*2+.022,t*.92,.012),0,yo-.004,z);this.tube(m.alloy,[[.050,yo,z],[.088,yo,z]],r,{name:'port',group:'charge'})}
    return{y,back,in:s=>[s*xt,y,back],out:s=>both?[[.088,yo,z],[.20+w*.2,yo,z]]:[[s*xt,y,back],[s*xt,y,back-.05]]}},
});
