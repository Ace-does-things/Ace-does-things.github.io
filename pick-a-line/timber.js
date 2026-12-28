/* What a tree weighs, how it stands, what your cuts do to it, and where it goes. No drawing in here, so it runs in plain node. dev/tree.mjs checks it.
   Lengths in metres, forces in newtons, angles in radians. A tree stands on a spot with its trunk along y. A cut has its own two directions: s runs toward where you
   want it to go, b runs to the left of that. The middle of the trunk is 0, 0.

   Standing, the wood you haven't cut is a beam holding the tree up. Its strength comes from its shape: width times thickness squared over six for a plain hinge.
   The tree's weight times how far its middle hangs past the hinge is what pulls on it. When the pull beats the wood, it goes.
   Going, it's a stiff pole on a hinge. The hinge keeps it from swinging sideways, a bit less the farther over it gets, until the face closes and it breaks.
   After that nothing's steering. */
"use strict";
/* rho: green, bark and all, kg a cubic metre. bend: what clear green wood breaks at, Pa. E: how stiff. limb: limbs and needles as a share of the trunk. What the usual tables give for green lumber */
const WOODS_={fir:{name:'Douglas fir',rho:620,bend:53e6,E:10.4e9,limb:.2,y1:.94},hemlock:{name:'Hemlock',rho:660,bend:46e6,E:9e9,limb:.24,y1:.94},pine:{name:'Ponderosa',rho:720,bend:35e6,E:6.9e9,limb:.16,y1:.93},alpine:{name:'Subalpine fir',rho:500,bend:34e6,E:7.2e9,limb:.18,y1:.95},
  larch:{name:'Larch',rho:770,bend:53e6,E:10.1e9,limb:.1,y1:.94},snag:{name:'Dead snag',rho:420,bend:40e6,E:8.5e9,limb:.03,y1:.86},juniper:{name:'Juniper',rho:580,bend:48e6,E:4.5e9,limb:.5,y1:.6}};
const Timber=(()=>{
  const G=9.81,TAU_=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b,c)=>{let h=Math.imul(Math.round(a*64),374761393)^Math.imul(Math.round(b*64),668265263)^Math.imul(c+7,1274126177);h=Math.imul(h^h>>>13,1103515245);h^=h>>>16;return(h>>>0)/4294967296};
  // a hinge is short, crooked fibres with a saw cut at both edges, so it breaks at a bit over half of what a clean stick does
  const HINGE=.55,KERF=.009,SLACK=.0015,SPLIT=560,ROWS=24;
  // the trunk, the same one you see: how fat it is at any height, as a share of how tall it is
  const TAPER=[[-.05,.037],[0,.027],[.02,.024],[.16,.0195],[.55,.0135],[.94,.0055],[1,.0015]],JUNI=[[-.05,.06],[0,.055],[.16,.045],[.34,.034],[.6,.018],[1,.004]];
  const fat=(t,y)=>{const u=y/t.h,P=t.wood==='juniper'?JUNI:TAPER;let i=1;while(i<P.length-1&&P[i][0]<u)i++;const a=P[i-1],b=P[i];return t.h*(a[1]+(b[1]-a[1])*cl((u-a[0])/(b[0]-a[0]),0,1))};
  // how a tree stands. Most are near enough straight, a few lean hard. Always the same for the same tree. [x, z], how far the top is off for each metre up
  const lean=(x,z)=>{const u=hash(x,z,1),a=hash(x,z,2)*TAU_,d=(.8+3.9*u+(u>.88?(u-.88)*50:0))*Math.PI/180;return[Math.sin(a)*d,Math.cos(a)*d]};
  // which side the big limbs are on, metres off the middle
  const heavy=(x,z)=>{const u=hash(x,z,3),a=hash(x,z,4)*TAU_,d=.15+.75*u*u;return[Math.sin(a)*d,Math.cos(a)*d]};

  /* a tree, weighed. t: {x,z,y,h}. wood: one of the kinds above */
  const weigh=(t,wood,o={})=>{const W=WOODS_[wood],T={x:t.x,z:t.z,y:t.y,h:t.h,wood,W,lean:o.lean||lean(t.x,t.z),heavy:o.heavy||heavy(t.x,t.z)};let m=0,my=0,I=0,cr=0;const n=60;
    for(let i=0;i<n;i++){const y=(i+.5)/n*T.h,r=fat(T,y),q=Math.PI*r*r*T.h/n*W.rho;m+=q;my+=q*y;I+=q*y*y}T.trunk=m;const L=m*W.limb;T.limbs=L;for(let i=0;i<n;i++){const u=(i+.5)/n,k=2*(1-u),y=T.h*(.18+.8*u),q=L*k/n;m+=q;my+=q*y;I+=q*y*y;cr+=q}
    T.m=m;T.hc=my/m;T.I=I;T.off=[T.heavy[0]*L/m,T.heavy[1]*L/m];T.sail=T.h*T.h*(W.limb>.05?.11:.03);return T};

  /* ---------- cuts ----------
     yf: how high the face is. aim: which way, as a yaw. depth: how far in the face goes, share of the trunk. open: how wide it's opened.
     flat, slope: how much of each of the face's two cuts is done. up: how far the back cut sits above the floor of the face. back: how far in it's come, from the back edge.
     skew: -1 to 1, thicker on one side. Positive is more wood on the left. bore: the plunge cut: {from,to}. trip: the strap at the back's been cut */
  const cuts=(T,aim,o={})=>{const yf=o.yf??.5,R=fat(T,yf);return{aim,yf,R,depth:.22,open:.9,flat:0,slope:0,up:.05,back:0,skew:0,bore:null,wedge:0,...o}};
  const side=C=>[Math.sin(C.aim),Math.cos(C.aim),Math.cos(C.aim),-Math.sin(C.aim)]; // s in x and z, then b in x and z
  const apex=C=>C.R*(1-2*C.depth);
  // where the back edge of the hinge is, b across. Skewed, one end of the bar is ahead of the other
  const edge=(C,b)=>-C.R+C.back+C.skew*-.06*b;
  // the wood that's left, a row at a time across the trunk: [b, from, to, from, to...]
  const rows=C=>{const R=C.R,out=[],sf=C.flat>0?R-(R-apex(C))*C.flat:R,db=2*R/ROWS;for(let i=0;i<ROWS;i++){const b=-R+(i+.5)*db,c=Math.sqrt(R*R-b*b);let a=-c,z=Math.min(c,sf);if(C.back>0)a=Math.max(a,edge(C,b));const r=[b];if(z<=a){out.push(r);continue}
      if(C.bore&&C.bore.to>C.bore.from){const u=C.bore.from+C.skew*-.06*b,v=C.bore.to+C.skew*-.06*b;if(u>a)r.push(a,Math.min(z,u));if(v<z)r.push(Math.max(a,v),z)}else r.push(a,z);out.push(r)}return out};
  // what that shape is worth. s0, b0: its middle. I: how stiff it is front to back. lo, hi: its back and front edges
  const section=C=>{const R=C.R,db=2*R/ROWS,L=rows(C);let A=0,S=0,B=0,J=0,lo=9,hi=-9,wide=0,one=0;for(const r of L){let k=0;if(r.length===3)one+=(r[2]-r[1])*(r[2]-r[1])/6*db;for(let i=1;i<r.length;i+=2){const a=r[i],z=r[i+1];if(z-a<5e-4)continue;k=1;A+=(z-a)*db;S+=(z*z-a*a)/2*db;J+=(z*z*z-a*a*a)/3*db;B+=(z-a)*db*r[0];lo=Math.min(lo,a);hi=Math.max(hi,z)}wide+=k*db}
    if(A<1e-7)return{A:0,I:0,s0:apex(C),b0:0,lo:0,hi:0,wide:0,thick:0,L};const s0=S/A;return{A,s0,b0:B/A,I:Math.max(0,J-A*s0*s0),lo,hi,wide,thick:hi-lo,L,one:L.every(r=>r.length<4)?one:0}};
  // the same, for a plain hinge this wide and this thick: what it takes to bend it past what it'll stand
  const hinge=(wood,w,t)=>WOODS_[wood].bend*HINGE*w*t*t/6;

  /* ---------- standing there half cut ----------
     push: what's leaning on it besides its own weight: [newton metres toward the face, newton metres to the left].
     load: how close it is to going, 1 is gone. shut: how much the back cut has closed on the bar, metres */
  const hold=(T,C,push=[0,0])=>{const[sx,sz,bx,bz]=side(C),q=section(C),W=T.W,a0=T.lean[0]*sx+T.lean[1]*sz,b0=T.lean[0]*bx+T.lean[1]*bz,oa=T.off[0]*sx+T.off[1]*sz,ob=T.off[0]*bx+T.off[1]*bz,hc=T.hc-C.yf,w=T.m*G;
    const o={q,a0,b0,oa,ob,hc,lift:0,load:0,shut:0,gap:0,wedge:0,back:false,loose:q.A<=0,split:false};if(o.loose){o.Ma=w*(hc*a0+oa)+push[0];o.Mb=w*(hc*b0+ob)+push[1];return o}
    const s=W.bend*HINGE,k=W.E*q.I/Math.max(.1,q.thick*.6+.08),arm=q.s0+C.R,th=C.wedge>0?Math.max(0,C.wedge-KERF)/arm:0,M=e=>w*(hc*(a0+e)+oa-q.s0)+push[0],top=q.one?s*q.one:s*q.I/Math.max(1e-4,q.s0-q.lo),bot=s*q.I/Math.max(1e-4,q.hi-q.s0);
    o.k=k;o.arm=arm;o.top=top;const m0=M(th);o.Ma=m0;o.Mb=w*(hc*b0+ob-q.b0)+push[1];
    // the wedge pushes the tree over whatever the hinge doesn't want to give
    if(th>0)o.wedge=Math.max(0,Math.min(k*th,top)-m0)/arm;o.lift=th;
    if(m0>0||th>0){const bent=Math.max(th,m0/k);o.gap=bent*arm;o.load=m0/top;if(o.load>=1)o.split=q.thick*s*s/(6*W.E)>SPLIT&&C.back>0}
    else{const bent=-m0/k;o.shut=Math.min(KERF,bent*arm);o.gap=-o.shut;o.load=-m0/bot;o.back=true}
    o.pinch=o.shut>SLACK;return o};
  // one good swing at a wedge. It goes in a little less every time the tree gets heavier on it. Two stacked is as far as they go
  const tap=(C,o)=>{const F=Math.max(1500,o.wedge||(-Math.min(0,o.Ma)/Math.max(.05,o.arm||.3)));C.wedge=Math.min(.05,Math.max(C.wedge,KERF)+Math.min(.007,24/F));return C.wedge};

  /* ---------- going over ----------
     th: how far over toward the aim. la: how far off to the left. Both start wherever the tree was leaning. env: wind [x,z] m/s at the crown, ground(x,z), others [{x,z,y,h,r}] standing near,
     pull {f:[x,y,z], at: how high up}, body(x,y,z,v) newtons something hard pushes back with */
  const start=(T,C,o,how='hinge')=>{const f={how,T,C,o,th:o.a0+o.lift,la:o.b0,dt:0,dl:0,t:0,from:o.a0,held:how==='hinge',wide:o.q.wide,hung:false,down:false,took:[],s0:o.q.A?o.q.s0:0,broke:how==='hinge'?0:.001};f.h0=C.up/(2*C.R);return f};
  // nothing's holding it to the aim any more, so follow the way it's really headed: where it leans, where it's pulled and how it was already moving
  const turn=f=>{const k=Math.sqrt(f.T.m*G*f.o.hc/f.T.I),x=f.th+(f.o.oa-f.s0)/f.o.hc+f.dt/k,y=f.la+f.o.ob/f.o.hc+f.dl/k;if(Math.abs(y)<.25*Math.abs(x)&&x>0)return;const a=Math.atan2(y,x),c=Math.cos(a),s=Math.sin(a),o=f.o,T=f.T;f.C={...f.C,aim:f.C.aim+a};f.dir=null;
    [f.th,f.la]=[f.th*c+f.la*s,f.la*c-f.th*s];[f.dt,f.dl]=[f.dt*c+f.dl*s,f.dl*c-f.dt*s];f.o={...o,oa:(o.oa-f.s0)*c+o.ob*s,ob:o.ob*c-(o.oa-f.s0)*s,a0:o.a0*c+o.b0*s,b0:o.b0*c-o.a0*s};f.s0=0;f.from=f.o.a0;f.th=Math.max(f.th,.01)};
  const windOn=(T,v,u)=>.5*1.2*.42*T.sail*v*Math.abs(v)*T.h*.6*u;
  const step=(f,dt,env)=>{const{T,C,o}=f,hc=o.hc,I=T.I,K=T.m*G*hc/I,[sx,sz,bx,bz]=f.dir||=side(C),wv=env.wind||[0,0],W=T.W;f.t+=dt;const ct=Math.cos(f.th),st=Math.sin(f.th),cl_=Math.cos(f.la),sl=Math.sin(f.la);
    const da=(o.oa-f.s0)/hc,db=(o.ob-(f.held?o.q.b0:0))/hc;let a=K*Math.sin(f.th+da)/Math.max(.3,cl_)+2*Math.tan(f.la)*f.dl*f.dt,b=K*Math.sin(f.la+db)*Math.max(0,ct)-sl*cl_*f.dt*f.dt;
    a+=windOn(T,wv[0]*sx+wv[1]*sz-f.dt*T.h*.6,Math.max(0,ct))/I;const wb=windOn(T,wv[0]*bx+wv[1]*bz-f.dl*T.h*.6,1);
    if(env.pull){const[x,y,z]=env.pull.f,h=env.pull.at,fs=x*sx+z*sz,fb=x*bx+z*bz;a+=h*(fs*ct-y*st)/I;b+=h*(fb*cl_-y*sl*ct)/I}
    if(f.held){const bent=Math.max(.004,f.th-f.from),q=o.q,R=C.R,wid=2*R/ROWS,s=W.bend*HINGE,give=.0157*(.6+4*cl(f.h0,0,.25))/bent;let M=0,cap=0,pull=0,left=0;
      for(const r of q.L){let t=0;for(let i=1;i<r.length;i+=2)t+=Math.max(0,r[i+1]-r[i]);t=Math.min(t,give);M+=s*wid*t*t/6;cap+=.4*s*t*wid*Math.abs(r[0]-q.b0);pull+=.3*s*t*wid*r[0];left+=t*wid}
      M*=.85;/* once it's started to tear it never gets all of it back */const net=T.m*G*hc*Math.sin(f.la+db)+wb+(env.pull?env.pull.at*(env.pull.f[0]*bx+env.pull.f[2]*bz):0)+pull,u=net/Math.max(1,cap);f.strain=Math.abs(u);a-=Math.sign(f.dt||1)*Math.min(M/I,Math.abs(a)+Math.abs(f.dt)/dt);
      if(Math.abs(u)>1||bent>=Math.max(.02,C.flat>=1&&C.slope>=1?C.open:0)||left<1e-5){f.held=false;f.broke=Math.max(.001,bent);f.tore=Math.abs(u)>1;turn(f)}else{f.dl=f.dt*.8*u*Math.abs(u);b=0}}
    else b+=wb/I;
    // whatever's in the way. Limbs drag on limbs, more the nearer the two trunks are, and that can be enough to stop it
    let drag=0,shove=0;const tilt=Math.acos(cl(cl_*ct,-1,1)),head=Math.atan2(sl,cl_*st),px=T.x,pz=T.z;f.tilt=tilt;f.head=head;
    if(tilt>.06)for(const q of env.others||[]){if(q.down)continue;const dx=q.x-px,dz=q.z-pz,u=dx*sx+dz*sz,v=dx*bx+dz*bz,d=Math.hypot(u,v),an=Math.atan2(v,u)-head,al=d*Math.cos(an),lt=d*Math.sin(an);if(al<.6)continue;const L=al/Math.sin(tilt);if(L>T.h)continue;const y=T.y+C.yf+L*Math.cos(tilt)-q.y;if(y>q.h||y<0)continue;
        const wid=.13*q.h*(1-y/q.h)+.06*(T.h-L)+.2;if(Math.abs(lt)>wid)continue;const p=1-Math.abs(lt)/wid,big=q.h>8;let F=p*(big?230*q.h:90*q.h);if(Math.abs(lt)<(q.r||.2)+.12){if(!big&&.5*I*f.dt*f.dt>3.2e4*Math.pow(q.h/7,2.5)*.25){q.down=true;f.took.push(q);f.dt*=.85;continue}F*=big?2.2:1.6}drag+=F*L/I;shove-=(Math.sign(lt)||1)*F*.35*L/I*Math.min(1,Math.abs(lt)*4);f.touch=q}
    // something hard, like a truck
    if(env.body)for(let L=.6;L<T.h;L+=.35){const c=side(C),X=px+(sx*st*cl_+bx*sl)*L,Z=pz+(sz*st*cl_+bz*sl)*L,Y=T.y+C.yf+L*ct*cl_-fat(T,C.yf+L)*.9,F=env.body(X,Y,Z,L*f.dt,L);if(F)a-=F*L/I}
    const free=a*dt+f.dt;if(f.held&&Math.abs(free)<1e-4){f.still=(f.still||0)+dt;f.stalled=f.still>.5}else f.still=0;f.dl+=b*dt+(f.held?0:shove*dt*(Math.abs(f.dt)>.02?1:0));f.dt=Math.sign(free)*Math.max(0,Math.abs(free)-drag*dt);if(drag&&!f.held){const k=Math.max(0,1-drag*dt/Math.max(.05,Math.abs(f.dt)+Math.abs(f.dl)));f.dl*=k}
    f.th+=f.dt*dt;f.la=cl(f.la+f.dl*dt,-1.5,1.5);if(drag&&Math.abs(f.dt)<.004){f.quiet=(f.quiet||0)+dt;f.hung=f.quiet>.4}else{f.quiet=0;f.hung=false}
    // the ground
    if(env.ground){const e=dirOf(f);for(const u of[.35,.6,.85]){const L=u*(T.h-C.yf),y=T.y+C.yf+e[1]*L;if(y<=env.ground(px+e[0]*L,pz+e[2]*L)+.012*T.h*(T.W.limb>.05?1:.2)){f.down=true;f.hit=f.dt*L;break}}}
    if(f.th-f.from<-.5&&!env.ground||f.t>60)f.down=true;return f};
  // which way the trunk points right now
  const dirOf=f=>{const[sx,sz,bx,bz]=f.dir||=side(f.C),a=Math.cos(f.la)*Math.sin(f.th),b=Math.sin(f.la);return[sx*a+bx*b,Math.cos(f.la)*Math.cos(f.th),sz*a+bz*b]};
  const headOf=f=>{const d=dirOf(f);return Math.atan2(d[0],d[2])};

  /* let go of altogether, it sits on the stump as long as its weight does. Past the edge, over it goes, whichever way that is. Gives back a yaw, or null */
  const tips=(T,C,push=[0,0])=>{const o=hold(T,{...C,back:9},push),lim=T.m*G*C.R*.85,M=Math.hypot(o.Ma,o.Mb);if(M<lim)return null;const[sx,sz,bx,bz]=side(C);return Math.atan2(sx*o.Ma+bx*o.Mb,sz*o.Ma+bz*o.Mb)};
  // the same tree going that way with nothing holding it
  const loose=(T,C,yaw,how='loose')=>{const D={...C,aim:yaw,back:9,skew:0},o=hold(T,D),f=start(T,D,o,how);f.held=false;f.s0=C.R*.8;f.th=Math.max(f.th,.02);f.from=o.a0;f.dt=.12;return f};

  /* what'll happen if you carry on like this: which way, how sure, and how thin the hinge gets before it goes. back: it won't, it's sitting the wrong way.
     It tries the real thing a few times over with the wind at its lightest and its worst */
  const plan=(T,C,env)=>{const D={...C,flat:1,slope:1};if(C.bore)D.bore=null;const w=env.wind||[0,0],[sx,sz,bx,bz]=side(C),push=k=>[windOn(T,(w[0]*sx+w[1]*sz)*k,1),windOn(T,(w[0]*bx+w[1]*bz)*k,1)],full=apex(C)+C.R;let go=null;
    if(C.bore)D.back=C.bore.to+C.R;else for(let t=Math.min(full-C.back,.3*C.R*2);t>.003;t*=.93){D.back=full-t;const h=hold(T,D,push(1));if(h.load>=1&&!h.back){go=h;break}}
    if(C.bore){go=hold(T,D,push(1));if(go.back||go.load<1)go=null}if(!go){const h=hold(T,{...D,back:full-.03},push(1));return{back:true,Ma:h.Ma,yaw:C.aim+Math.PI}}
    const yaws=[];for(const k of[1,.3,1.7]){const f=start(T,D,hold(T,D,push(1)),'hinge');const E={wind:[w[0]*k,w[1]*k],ground:null,others:k===1?(env.others||[]).map(q=>({...q})):[]};while(!f.down&&!f.hung&&f.th<1.5&&f.t<14)step(f,1/50,E);yaws.push(headOf(f));if(k===1)go.f=f}
    const wrap_=a=>Math.atan2(Math.sin(a),Math.cos(a)),mid=yaws[0];return{yaw:mid,spread:.03+Math.max(...yaws.map(y=>Math.abs(wrap_(y-mid))))+(go.f.broke&&go.f.broke<.5?.12*(1-go.f.broke/.5):0),thick:D.back?full-D.back:0,split:go.split,hung:go.f.hung,q:go.f.touch}};

  /* ---------- a log on the ground ----------
     g: heights under it, evenly spaced, already holding it up by its own thickness. c: where its middle of weight is, 0 to 1. The straight line it lies along, and the two spots it's sitting on */
  const rest=(g,c)=>{const n=g.length-1,m=c*n;let best=null;for(let i=0;i<=n;i++)for(let j=i+1;j<=n;j++){if(i>m||j<m)continue;const k=(g[j]-g[i])/(j-i),y=g[i]+k*(m-i);if(!best||y>best.y+1e-9||Math.abs(y-best.y)<1e-9&&j-i>best.j-best.i)best={y,k,i,j}}
    if(!best)best={y:g[0],k:(g[n]-g[0])/n,i:0,j:n};return{a:best.y-best.k*m,b:best.y+best.k*(n-m),p:best.i/n,q:best.j/n}};
  // bending in a log sitting on two spots, x along from its butt, newton metres. Plus sags, so the top's squeezed. Minus hangs, so the bottom is
  const bend=(ws,L,p,q,x)=>{const n=ws.length,d=L/n;let W=0,Mo=0;for(let i=0;i<n;i++){W+=ws[i];Mo+=ws[i]*(i+.5)*d}const P=p*L,Q=q*L,Rq=Q-P>.05?(Mo-W*P)/(Q-P):W/2,Rp=W-Rq;let M=0;if(x>P)M+=Rp*(x-P);if(x>Q)M+=Rq*(x-Q);for(let i=0;i<n;i++){const u=(i+.5)*d;if(u<x)M-=ws[i]*(x-u)}return M};
  /* partway through one. top, bot: how deep you've cut from each side. shut: how far the side that's being squeezed has closed up, metres */
  const buck=(wood,r,M,top,bot)=>{const W=WOODS_[wood],D=2*r,t=Math.max(0,D-top-bot);if(t<.004)return{t:0,shut:0,bent:0,off:true,side:M>0?'top':'under'};const c=(top-bot)/2,w=2*Math.sqrt(Math.max(1e-5,r*r-c*c)),J=w*t*t*t/12,bent=Math.min(.3,Math.abs(M)*(t*.6+.06)/(W.E*J)),deep=M>0?top:bot,s=6*Math.abs(M)/(w*t*t);
    return{t,bent,shut:deep>.03?bent*(deep+t/2):0,off:s>W.bend*HINGE,side:M>0?'top':'under',load:s/(W.bend*HINGE)}};
  // how much a stretch of trunk weighs. limbs: how much of its limbs it still has, 0 to 1
  const slice=(T,a,b,limbs=0)=>{const n=6;let m=0;for(let i=0;i<n;i++){const y=a+(b-a)*(i+.5)/n,r=fat(T,y),u=y/T.h;m+=Math.PI*r*r*(b-a)/n*T.W.rho+(u>.18?limbs*T.limbs*2*Math.max(0,1-(u-.18)/.8)*(b-a)/n/(.8*T.h):0)}return m};
  return{G,KERF,SLACK,HINGE,SPLIT,ROWS,TAPER,JUNI,fat,lean,heavy,weigh,cuts,side,apex,edge,rows,section,hinge,hold,tap,start,step,dirOf,headOf,tips,loose,turn,plan,rest,bend,buck,slice,windOn,hash}})();
if(typeof module!=='undefined')module.exports={Timber,WOODS_};
