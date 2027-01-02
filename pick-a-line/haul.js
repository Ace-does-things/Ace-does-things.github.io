/* Hauling a rig on the car hauler: straps off, ramps down, back it off and drive it, then park it back on deck and strap it down.
   The top half is the physics: tires on a deck that's moving around under them. It's plain math and runs in node (dev/haul.mjs). The bottom half is the game's side: who's in which rig, the buttons, the ramps you see.
   While it's strapped down, a rig and its trailer are one body (trailerOf in tow.js), so towing one costs nothing extra. Loose, it's a whole truck of its own, and the deck only ever pushes on it and gets pushed on.
   Where you strap it is where its weight is. Too far back and there's nothing holding the tongue down, and the trailer finds out at speed. */
"use strict";
const Haul={
  RAMP:1.56,WIDE:.18,
  // will it go up there at all? Two rows of tires, and the middle of each has to land on the deck
  fits(P,C=CARTS.hauler){if(P.lanes||P.rear||P.boat||P.axles.some(a=>a.wheel.belt))return'That one doesn’t drive up ramps.';if(P.axles.some(a=>a.track/2>C.box-.03))return'That one’s too wide for the deck.';if(P.axles[0].z-P.axles.at(-1).z>C.end-C.front-.7)return'That one’s too long for the deck.';return''},
  // the steel there is to hit: the deck, the bar across the front, and a fender on each side unless they had to come off. In the trailer's own space, like a truck's boxes (meet.js)
  steel(t,Q){const P=t.P,C=P.C,y=v=>v-P.hs,z=u=>P.xs-u,put=(x0,x1,y0,y1,u0,u1)=>{const h=[(x1-x0)/2,(y1-y0)/2,(u1-u0)/2],b={c:[(x0+x1)/2,(y(y0)+y(y1))/2,z((u0+u1)/2)],h,r:Math.hypot(...h)};Meet.spots(b);return b},o=[put(-C.box,C.box,C.floor-.14,C.floor,C.front,C.end),put(-C.box+.1,C.box-.1,C.floor,C.floor+.29,C.front+.02,C.front+.08)];
    if(Math.max(...Q.axles.map(a=>a.track/2+a.wheel.wid/2))<C.box-.006)for(const s of[1,-1]){const a=s*C.box,b=s*C.half;o.push(put(Math.min(a,b),Math.max(a,b),C.floor-.1,.82,C.axles[0]-.42,C.axles[1]+.42))}return{o,r:C.end*.62}},
  // s: the loose rig. t: the trailer. T: whatever the trailer's behind
  start(s,t,T){const a=s.P.axles,tr=a.reduce((n,q)=>n+q.track,0)/a.length/2;return{s,t,T,down:true,x:clamp(tr,.30,t.P.C.box-this.WIDE),tip:[0,0],n:0,touch:-9,time:0,hit:Meet.pair(s,t),hulls:this.steel(t,s.P)}},
  // where the foot of each ramp comes to rest: how far down it is from the deck. Ground's only asked now and then
  foot(h){const t=h.t,P=t.P,C=P.C,D=C.floor-P.hs,z=P.xs-C.end,o=this.A;h.n=16;h.steep=0;for(const i of[0,1]){const s=i?-1:1;let a=h.tip[i]||.36;for(let k=0;k<3;k++){t.ch.at([s*h.x,D-Math.sin(a)*this.RAMP,z-Math.cos(a)*this.RAMP],o);const up=o[1]-.03-t.world.ground(o[0],o[2]);a=clamp(a+up/(this.RAMP*Math.cos(a)),-.5,.9)}h.tip[i]=a;h.steep=Math.max(h.steep,a)}},
  A:[0,0,0],B:[0,0,0],C:[0,0,0],D:[0,0,0],E:[0,0,0],
  // one tick, before anybody steps. True if they're touching
  tick(h){const{s,t}=h,x=s.ch.x,y=t.ch.x;h.time+=H;if(h.down&&--h.n<=0)this.foot(h);const dx=x[0]-y[0],dy=x[1]-y[1],dz=x[2]-y[2],far=h.hulls.r+Meet.of(s).r+2;if(dx*dx+dy*dy+dz*dz>far*far){if(h.on)for(const w of s.wheels)w.Td=0;h.on=0;return false}
    let any=0;const m=h.hit;m.t+=H;for(const q of m.hit){q.now=0;q.p=[0,0,0];q.d=[0,0,0]}let i=0;for(const u of Meet.of(s).o)for(const v of h.hulls.o)if(Meet.boxed(m,u,v,i++))any=1;if(!any&&m.shy&&m.t-m.touch>.1)m.shy=false;if(any)m.touch=m.t;Meet.bruise(m,0,s);
    h.on=0;for(const w of s.wheels)if(this.wheel(h,w)){any=1;h.on++}if(any){h.touch=h.time;if(h.T)h.T.rest=0}return!!any},
  // the closest steel to the middle of a tire, and how far into it the tire is
  wheel(h,w){const t=h.t,P=t.P,C=P.C,o=w.ax.a.wheel,R=o.R,half=o.wid/2,c=this.A,q=this.B,e=this.C,D=C.floor-P.hs,zE=P.xs-C.end,S=t.ch.R;t.ch.toLocal(w.c,c);let best=0,nx=0,ny=0,nz=0,share=1;const a=w.a;
    // a tire's a drum: a tread as wide as it is, and two flat sides. ux uy uz: which way the axle points, from the trailer's side of it
    const ux=S[0]*a[0]+S[3]*a[1]+S[6]*a[2],uy=S[1]*a[0]+S[4]*a[1]+S[7]*a[2],uz=S[2]*a[0]+S[5]*a[1]+S[8]*a[2];
    for(const k of h.hulls.o){let out=0;for(let i=0;i<3;i++){const d=c[i]-k.c[i],g=Math.max(-k.h[i],Math.min(k.h[i],d));e[i]=k.c[i]+g;out+=(d-g)*(d-g)}if(out>R*R+half*half||out<1e-8)continue;let d0=c[0]-e[0],d1=c[1]-e[1],d2=c[2]-e[2];const ad=d0*ux+d1*uy+d2*uz,over=half-Math.abs(ad);if(over<=0)continue;d0-=ad*ux;d1-=ad*uy;d2-=ad*uz;const rd=Math.hypot(d0,d1,d2);let d=R-rd;if(d<=0)continue;
      if(d<over&&rd>1e-4){d0/=rd;d1/=rd;d2/=rd}else{const g=ad<0?-1:1;d=over;d0=g*ux;d1=g*uy;d2=g*uz}
      if(d>best){best=d;nx=d0;ny=d1;nz=d2;q[0]=e[0];q[1]=e[1];q[2]=e[2];share=1}}
    // a ramp's a plank from the back of the deck to the ground. Its foot's on the ground, so the farther down it you are, the less of you the trailer's holding up
    if(h.down&&c[2]<zE+R){const i=c[0]>0?0:1,g=h.tip[i],cs=Math.cos(g),sn=Math.sin(g);if(Math.abs(Math.abs(c[0])-h.x)<this.WIDE+half*.7){const y=c[1]-D,z=zE-c[2],u=clamp(z*cs-y*sn,0,this.RAMP),py=-u*sn,pz=u*cs,ey=y-py,ez=z-pz,r=Math.hypot(ey,ez),over=y*cs+z*sn;if(over>0&&r<R&&r>1e-4){const d=R-r;if(d>best+.002){best=d;nx=0;ny=ey/r;nz=-ez/r;q[0]=c[0];q[1]=D+py;q[2]=zE-pz;share=1-u/this.RAMP}}}}
    const k=w.deck??={l:{u:0},s:{u:0},on:false};if(best<=0){k.on=false;w.Td=0;k.l.u=k.s.u=0;return false}
    // all of that in the world
    const X=S[0]*nx+S[1]*ny+S[2]*nz,Y=S[3]*nx+S[4]*ny+S[5]*nz,Z=S[6]*nx+S[7]*ny+S[8]*nz,p=this.D,v=this.E,u=this.B2??=[0,0,0];t.ch.at(q,p);const b=w.b;b.vel(p,v);t.ch.vel(p,u);let vx=v[0]-u[0],vy=v[1]-u[1],vz=v[2]-u[2];const vn=vx*X+vy*Y+vz*Z,N=Math.min(6e4,Math.max(0,1.7e5*best+(best>.1?7e5*(best-.1):0)-2.6e3*vn));
    // which way the tread's going where it touches
    const rx=p[0]-w.c[0],ry=p[1]-w.c[1],rz=p[2]-w.c[2],tx=a[1]*rz-a[2]*ry,ty=a[2]*rx-a[0]*rz,tz=a[0]*ry-a[1]*rx,sp=w.om-(b.w[0]*a[0]+b.w[1]*a[1]+b.w[2]*a[2]);vx+=sp*tx;vy+=sp*ty;vz+=sp*tz;
    let fx=a[1]*Z-a[2]*Y,fy=a[2]*X-a[0]*Z,fz=a[0]*Y-a[1]*X;const fl=Math.hypot(fx,fy,fz);let Fx=N*X,Fy=N*Y,Fz=N*Z;if(fl>.2){fx/=fl;fy/=fl;fz/=fl;const lx=Y*fz-Z*fy,ly=Z*fx-X*fz,lz=X*fy-Y*fx,cap=.78*N,A=slip(k.l,vx*fx+vy*fy+vz*fz,2e5,1800,cap),B=slip(k.s,vx*lx+vy*ly+vz*lz,1.6e5,1800,Math.sqrt(Math.max(0,cap*cap-A*A)));Fx-=A*fx+B*lx;Fy-=A*fy+B*ly;Fz-=A*fz+B*lz}k.on=true;
    b.push(Fx,Fy,Fz,p);const Q=Fx*tx+Fy*ty+Fz*tz;b.spin(-Q*a[0],-Q*a[1],-Q*a[2]);w.Td=Q;t.ch.push(-Fx*share,-Fy*share,-Fz*share,p);return true},

  // where the loose one is, in the trailer's space: how far behind the coupler, how far off the middle, how crooked, and how many tires are all the way up on deck
  where(s,t){const P=t.P,C=P.C,R=t.ch.R,S=s.ch.R,o=[0,0,0];t.ch.toLocal(s.ch.x,o);let up=0;for(const w of s.wheels){const q=[0,0,0];t.ch.toLocal(w.c,q);const u=P.xs-q[2];if(Math.abs(q[0])<C.box+.02&&u>C.front+.12&&u<C.end-.10&&Math.abs(q[1]-(C.floor-P.hs)-w.ax.a.wheel.R)<.14)up++}
    return{u:P.xs-o[2],x:o[0],y:o[1],turn:Math.acos(clamp(R[2]*S[2]+R[5]*S[5]+R[8]*S[8],-1,1)),up,all:up===s.wheels.length}},
  // the same trailer with a different weight on it, right where it was. Its springs are the ones it has when it's loaded, so it doesn't jump when the load comes off
  remake(T,load,spot,firm){const t=T.cart,O=t.P,P=trailerOf(O.kind,T.P,load,spot);if(firm)P.axles.forEach((a,i)=>{const s=firm[i].susp;for(const k of['k','F0','cb','cr'])a.susp[k]=s[k]});const n=new Sim(P,t.world),b=n.ch,c=t.ch;c.at([0,P.hs-O.hs,O.xs-P.xs],b.x);b.q=[...c.q];b.frame();c.vel(b.x,b.v);b.w=[...c.w];
    n.cars.forEach((k,i)=>{const q=t.cars[i];k.x=[...q.x];k.q=[...q.q];k.v=[...q.v];k.w=[...q.w];k.frame()});n.wheels.forEach((w,i)=>{const q=t.wheels[i];for(const k of['om','roll','broke','flat','cut','bent','rim','how','told'])if(q[k]!==undefined)w[k]=q[k];w.b.at(w.l,w.c);w.mine=true});n.near=t.near;n.time=t.time;n.copy=t.copy;n.weather(t.damp,t.white,t.deep||0,t.mire||0);n._n=0;
    if(!T.ball.on)n.skid.push({l:[0,-P.hs+.03,P.nose-.42],mu:.7,k:1.6e5,u:[0,0,0],part:'jack',deep:0,jack:true});T.cart=n;T.P.cart=P;T.rest=0;n.lead=t.lead;return n},
  // a rig standing on the deck where the straps had it
  set(s,t){const f=new Sim(s.P,{top:1e6,gx:0,gz:0,water:null,ground(){return 0},surface(){return 1},isWater(){return false}}).place(0,0,0,1.1),P=t.P;this.ride(s,t,[f.ch,...f.cars].map(b=>({x:[b.x[0],b.x[1]+P.C.floor-P.hs,b.x[2]+P.loadAt],q:[...b.q]})));return s},
  // put every piece of it where it goes on the trailer, and moving along with it
  ride(s,t,at){const c=t.ch,q=c.q;[s.ch,...s.cars].forEach((b,i)=>{const a=at[i],p=a.q;c.at(a.x,b.x);b.q=[q[3]*p[0]+q[0]*p[3]+q[1]*p[2]-q[2]*p[1],q[3]*p[1]-q[0]*p[2]+q[1]*p[3]+q[2]*p[0],q[3]*p[2]+q[0]*p[1]-q[1]*p[0]+q[2]*p[3],q[3]*p[3]-q[0]*p[0]-q[1]*p[1]-q[2]*p[2]];b.frame();c.vel(b.x,b.v);b.w=[...c.w]});for(const w of s.wheels){w.b.at(w.l,w.c);const R=w.b.R;w.a[0]=R[0];w.a[1]=R[3];w.a[2]=R[6]}},
  // and the other way: where every piece of it is now
  note(s,t){const q=t.ch.q,c=[-q[0],-q[1],-q[2],q[3]];return[s.ch,...s.cars].map(b=>{const x=[0,0,0],p=b.q;t.ch.toLocal(b.x,x);return{x,q:[c[3]*p[0]+c[0]*p[3]+c[1]*p[2]-c[2]*p[1],c[3]*p[1]-c[0]*p[2]+c[1]*p[3]+c[2]*p[0],c[3]*p[2]+c[0]*p[1]-c[1]*p[0]+c[2]*p[3],c[3]*p[3]-c[0]*p[0]-c[1]*p[1]-c[2]*p[2]]}})},
  // what part of the whole weight is on the ball. A tenth to a seventh is right
  tongue(t){return t.P.onBall/GRAV/t.P.total},

  /* ---------- in the game ----------
     g: what came along on the deck. tow, load: the two rigs (see App.trade). Whichever one you aren't in is one of Mates.all, so the two of them can bump into each other, unless it's strapped down, and then it's cargo.
     h: the loose one and the trailer, for the top half of this file. Nothing while it's strapped */
  g:null,h:null,tow:null,load:null,out:0,t_:0,
  begin(t){this.left();if(!t?.o||App.job||Career.on||Career.trying)return;const s=App.sim.cart;this.g={o:t.o,id:t.load,name:theRig(t.o)};this.load={o:t.o,P:s.P.load,id:t.load,name:t.o.name,kind:'own',c:{throttle:0,brake:1,steer:0,park:true,reel:0},t:0,safe:[]};this.tow={kind:'own',c:{throttle:0,brake:1,steer:0,park:true,reel:0},t:0};this.told=false;this.t_=0},
  left(){const v=this.load?.v;if(v&&v!==App.view&&!Mates.all.includes(this.load)){App.trail?.scene.remove(v.root);v.free()}this.g=this.h=this.tow=this.load=null;this.out=0},
  // camping trips and friends don't know about a second rig yet
  free(){return!Trek.on&&!Mates.p&&!App.walking&&!App.flight},
  slow:s=>Math.hypot(...s.ch.v)<.3,
  other(){return App.sim===this.load.s?theRig(this.tow.o):this.g.name},
  near(){if(!this.free())return false;const a=this.load.s,b=this.tow.s||App.sim,o=App.sim===a?b:a;return Math.hypot(a.ch.x[0]-b.ch.x[0],a.ch.x[2]-b.ch.x[2])<60&&!(App.world.big&&App.world.near?.has&&!App.world.near.has(o.ch.x[0],o.ch.x[2]))},
  // parked where the straps can reach: every tire on the deck, pretty straight, and not moving
  ready(){if(App.sim!==this.load.s||!this.free()||!this.slow(App.sim))return false;const w=this.where(this.h.s,this.h.t);return w.all&&Math.abs(w.x)<.22&&w.turn<.14},
  says(t,c,n){App.toast(t,c||'',n||4)},
  // straps off, ramps out, and you're in the one that was riding
  off(){const T=App.sim,t=T.cart,L=this.load,W=App.world;if(!this.g||this.h||!t||!this.free())return false;if(!T.ball.on){this.says('Hook the trailer up first. It’ll tip.');return false}if(!this.slow(T)){this.says('Stop first.','',1.6);return false}const no=this.fits(L.P,t.P.C);if(no){this.says(no);return false}
    // is there ground back there to put a ramp on?
    {const P=t.P,p=[0,0,0];t.ch.at([0,P.C.floor-P.hs,P.xs-P.C.end-1.4],p);const up=p[1]-W.ground(p[0],p[2]);if(up<-.05||up>.95||t.ch.R[4]<.94){this.says('Not here. Find somewhere flatter to put the ramps down.');return false}}
    if(!L.s){L.s=new Sim(L.P,W);this.set(L.s,t);L.v=new RigView(L.o,L.P);App.trail.scene.add(L.v.root);L.v.bind(L.s);App.mend(L.v,L.id);L.s.units.forEach(u=>u.auto=T.units[0].auto)}else this.ride(L.s,t,L.at);
    L.s.weather(T.damp,T.white,T.deep||0,T.mire||0);L.s.near=[];L.v.root.visible=true;this.remake(T,null,undefined,t.P.axles);App.recart(T,App.view);this.h=this.start(L.s,T.cart,T);this.foot(this.h);this.out=0;{const P=T.cart.P,p=[0,0,0],R=T.cart.ch.R;T.cart.ch.at([0,0,P.xs-P.C.end-this.RAMP-L.P.nose-2],p);L.safe=[[p[0],p[2],Math.atan2(R[2],R[8])]]}
    App.trade(this.tow,L);Mates.all.push(this.tow);Mates.pairs=[];Mates.on=true;Sound.play('ratchet',{vol:.6});Sound.play('clunk2',{vol:.6,wait:.5});Sound.play('clunk1',{vol:.6,wait:.9});this.says(`Straps off, ramps down. Back the ${this.g.name} off slow.`,'good',5);this.told=true;Hands.sync();return true},
  swap(){const L=this.load,a=App.sim===L.s?L:this.tow,b=a===L?this.tow:L;if(!this.slow(App.sim)){this.says('Stop first.','',1.6);return}App.trade(a,b);Mates.all=Mates.all.filter(m=>m!==b);if(!Mates.all.includes(a))Mates.all.push(a);a.still=a.far=false;a.calm=0;Mates.pairs=[];Mates.on=true;Sound.play('thud2',{vol:.5,rate:1.2});this.says(b===L?`You’re in the ${this.g.name}.`:`You’re in the ${theRig(b.o)}.`,'',2.5);Hands.sync()},
  // straps on right where it's sitting. The trailer carries it from here, and you're back in the one that's towing
  tie(){const L=this.load,G=this.tow,T=G.s;if(!this.ready())return;const w=this.where(L.s,T.cart);App.trade(L,G);Mates.all=Mates.all.filter(m=>m!==G&&m!==L);Mates.pairs=[];Mates.on=!!(Mates.all.length||Mates.p);this.h=null;const t=this.remake(T,L.P,w.u),c=App.recart(T,App.view);L.at=this.note(L.s,t);this.ride(L.s,t,L.at);c.tiedown(L.s.wheels.map(k=>{const q=[0,0,0];t.ch.toLocal(k.c,q);return{w:k,c:q}}));
    const k=this.tongue(t),lb=Math.round(Math.max(0,t.P.onBall)/GRAV/LB/10)*10;Sound.play('ratchet',{vol:.8});Sound.play('ratchet',{vol:.7,rate:1.08,wait:.7});Sound.play('clunk1',{vol:.5,wait:1.2});this.says(k<.07?`Strapped down, but it’s too far back. Only ${n0(lb)} lb on the ball, so it’ll sway if you go fast.`:k>.18?`Strapped down, but it’s pretty far forward. ${n0(lb)} lb on the ball.`:`Strapped down. ${n0(lb)} lb on the ball, and that’s right where you want it.`,k<.07?'hot':'good',6);Hands.sync()},
  // once a frame, for the one you aren't in. Once it's sat still a while, with nobody close, there's nothing to work out
  mind(m,d){const W=App.world,s=m.s,x=s.ch.x;if(!this.h)return;m.calm=this.slow(s)&&Math.hypot(...s.ch.w)<.05?(m.calm||0)+1:0;const t=this.h.t.ch.x,y=App.sim.ch.x,by=Math.min(d,m===this.tow?Math.hypot(t[0]-y[0],t[2]-y[2]):1e9);m.still=m.calm>90&&by>11&&!(this.h.on&&m===this.load)||!!W.near?.has&&W.big&&!W.near.has(x[0],x[2]);if(m.still)return;s.near=W.treesNear(x[0],x[2],7);if(s.cart){s.cart.near=W.treesNear(t[0],t[2],8);s.cart.weather&&Math.abs(s.cart.damp-s.damp)>.04&&s.cart.weather(s.damp,s.white,s.deep||0,s.mire||0);s.cart.events.length=0}},
  draw(dt){const L=this.load,c=App.cart;if(!this.told&&App.mode==='drive'&&(this.t_+=dt)>7){this.told=true;if(!Store.local('hauled')){this.says(`You can take the ${this.g.name} off and drive it. Stop somewhere flat and look in Truck setup.`,'',8);Store.local('hauled',1)}}
    if(!this.h){if(L.v&&L.at){const t=App.sim.cart||this.tow.s?.cart;if(t){this.ride(L.s,t,L.at);L.v.update(0)}}return}/* driving off with them down would only bend them, so they go back under until you stop */const h=this.h,can=this.ready();if(can!==this.can){this.can=can;Hands.sync()}const down=h.on>0||Math.hypot(...h.T.ch.v)<1;this.out=clamp(this.out+(down?dt:-dt)/1.1,0,1);h.down=this.out>.9;c.ramp(this.out,this.h.x,this.h.tip)}
};
if(typeof module!=='undefined')module.exports={Haul};
