/* Two trucks touching, and keeping somebody else's truck where it really is. No drawing and no network in here, so it runs in plain node. dev/meet.mjs checks it.
   Playing together works like this: every device runs the whole physics for both trucks. You're always right about yours. The other one is a copy, driven by your friend's own pedals, and it gets nudged
   to wherever their device says it was. So you hit a real truck right now, not a picture of where one used to be.
   A truck is three boxes here: what's between the rockers and the hood, the cab, and the frame underneath. Tires are their own thing, because a tire can climb. Trailers don't count yet. */
"use strict";
const Meet={
  /* ---------- what there is to hit ---------- */
  // in the truck's own space: the middle of each box, and half of how big it is
  boxes(P){const o=[],put=(x,y0,y1,z0,z1)=>{if(y1-y0>.04&&z1-z0>.1){const h=[x,(y1-y0)/2,(z1-z0)/2];o.push({c:[0,(y0+y1)/2,(z0+z1)/2],h,r:Math.hypot(...h)})}},s=P.shell?.z,top=Math.max(P.roof,P.boxTop||0);
    put(P.half,P.rock,P.hood,-P.tail,P.nose);if(s)put(P.half*.9,P.hood,P.roof,Math.max(-P.tail,s[2]),Math.min(P.nose,s[0]));else put(P.half*.8,P.hood,P.roof,-P.tail*.7,P.nose*.25);
    if(P.boxTop>P.hood+.3&&s)put(P.half*.95,P.hood,P.boxTop,-P.tail,Math.min(s[0],s[1]+.2));put(Math.min(.45,P.half*.6),P.belly,P.rock,-P.tail+.2,P.nose-.2);
    // spots all over each one, about a foot apart, that can be inside of somebody else
    o.forEach(Meet.spots);
    return{o,r:Math.hypot(P.half+.4,Math.max(top,-P.belly)+P.hs*.5,Math.max(P.nose,P.tail))+.3}},
  spots(b){const n=b.h.map(h=>Math.max(1,Math.min(14,Math.ceil(h*2/.34)))),l=[];for(let i=0;i<=n[0];i++)for(let j=0;j<=n[1];j++)for(let k=0;k<=n[2];k++)if(!i||!j||!k||i===n[0]||j===n[1]||k===n[2])l.push(b.c[0]+b.h[0]*(2*i/n[0]-1),b.c[1]+b.h[1]*(2*j/n[1]-1),b.c[2]+b.h[2]*(2*k/n[2]-1));b.pts=new Float64Array(l)},
  of(s){return s.hulls??=this.boxes(s.P)},

  /* ---------- one tick of two trucks ----------
     Called before either of them steps. True if they're touching. m: what this pair remembers from one tick to the next */
  pair(a,b){return{a,b,axis:new Map(),hit:[this.blank(),this.blank()],touch:-9,t:0,shy:false}},
  blank(){return{N:0,done:false,at:[0,0,0],n:[0,0,0]}},
  A:[0,0,0],B:[0,0,0],C:[0,0,0],D:[0,0,0],E:[0,0,0],F:[0,0,0],
  tick(m){const{a,b}=m,x=a.ch.x,y=b.ch.x,p=this.of(a),q=this.of(b),dx=y[0]-x[0],dy=y[1]-x[1],dz=y[2]-x[2],far=p.r+q.r;m.t+=H;m.N=0;for(const h of m.hit){h.now=0;h.p=[0,0,0];h.d=[0,0,0]}
    const near=dx*dx+dy*dy+dz*dz<far*far;let any=false;
    if(near){let i=0;for(const u of p.o)for(const v of q.o)any=this.boxed(m,u,v,i++)||any;for(const[s,o,h]of[[a,b,q],[b,a,p]])for(const w of s.wheels)for(const k of h.o)any=this.rolls(m,s,w,o,k)||any;
      for(const w of a.wheels)for(const k of b.wheels)any=this.tires(w,k)||any}
    // it was put down on top of somebody. Easy does it, until they're apart
    if(!any&&m.shy&&m.t-m.touch>.1)m.shy=false;if(any)m.touch=m.t;this.bruise(m,0,a);this.bruise(m,1,b);return any},
  // where a box is, and which way it's facing. The columns of R are its left, up and forward
  boxed(m,u,v,key){const a=m.a.ch,b=m.b.ch,R=a.R,S=b.R,P=this.A,Q=this.B;a.at(u.c,P);b.at(v.c,Q);const dx=Q[0]-P[0],dy=Q[1]-P[1],dz=Q[2]-P[2],far=u.r+v.r;if(dx*dx+dy*dy+dz*dz>far*far){m.axis.delete(key);return false}
    // the way out is whichever side they're the least far into each other. nx ny nz points from a to b
    const h=u.h,k=v.h,was=m.axis.get(key);let best=1e9,ax=-1,old=-1;
    for(let i=0;i<6;i++){const M=i<3?R:S,c=i%3,X=M[c],Y=M[c+3],Z=M[c+6],d=Math.abs(dx*X+dy*Y+dz*Z),ra=i<3?h[c]:h[0]*Math.abs(R[0]*X+R[3]*Y+R[6]*Z)+h[1]*Math.abs(R[1]*X+R[4]*Y+R[7]*Z)+h[2]*Math.abs(R[2]*X+R[5]*Y+R[8]*Z),rb=i>2?k[c]:k[0]*Math.abs(S[0]*X+S[3]*Y+S[6]*Z)+k[1]*Math.abs(S[1]*X+S[4]*Y+S[7]*Z)+k[2]*Math.abs(S[2]*X+S[5]*Y+S[8]*Z),o=ra+rb-d;if(o<=0){m.axis.delete(key);return false}if(i===was)old=o;if(o<best){best=o;ax=i}}
    // once it's shoving one way it keeps shoving that way, unless another way's a lot shorter
    if(old>0&&best>old*.5){best=old;ax=was}else if(old<0&&best>.3&&m.t-m.touch>.1)m.shy=true;
    const first=ax<3,M=first?R:S,c=ax%3;let nx=M[c],ny=M[c+3],nz=M[c+6];if(nx*dx+ny*dy+nz*dz<0){nx=-nx;ny=-ny;nz=-nz}
    // the other one's spots, against the face that's in the way
    const ref=first?a:b,rc=first?P:Q,rh=first?h:k,lim=rh[c],s=first?1:-1,inn=first?b:a,pts=first?v.pts:u.pts,T=first?R:S,I=inn.R,ix=inn.x,L=this.hold??=new Float64Array(4*900);let n=0,sum=0;
    for(let i=0;i<pts.length;i+=3){const p=pts[i],q=pts[i+1],r=pts[i+2],X=ix[0]+I[0]*p+I[1]*q+I[2]*r,Y=ix[1]+I[3]*p+I[4]*q+I[5]*r,Z=ix[2]+I[6]*p+I[7]*q+I[8]*r,ex=X-rc[0],ey=Y-rc[1],ez=Z-rc[2];
      if(Math.abs(T[0]*ex+T[3]*ey+T[6]*ez)>rh[0]||Math.abs(T[1]*ex+T[4]*ey+T[7]*ez)>rh[1]||Math.abs(T[2]*ex+T[5]*ey+T[8]*ez)>rh[2])continue;const d=lim-s*(ex*nx+ey*ny+ez*nz);if(d<=0)continue;const j=n++*4;L[j]=X;L[j+1]=Y;L[j+2]=Z;L[j+3]=d;sum+=d;if(n>=900)break}
    if(!n){/* corner to corner, and neither has a spot inside. It will in a moment */return false}m.axis.set(key,ax);const up=Math.abs(ny)>.7,C=this.C,D=this.D;
    for(let i=0;i<n;i++){const j=i*4,p=this.E;p[0]=L[j];p[1]=L[j+1];p[2]=L[j+2];const d=L[j+3];a.vel(p,C);b.vel(p,D);const vx=D[0]-C[0],vy=D[1]-C[1],vz=D[2]-C[2],vn=-(vx*nx+vy*ny+vz*nz);
      // sheet metal folds and stays folded: it shoves back hard on the way in and hardly at all on the way out. Past eight inches it's frame on frame
      let N=(8e5*d+(d>.2?3.2e6*(d-.2):0))/n*(up?.5:1)*(vn>0?Math.min(1.5,1+.15*vn):Math.max(.1,1+2.5*vn));if(m.shy)N=Math.min(N,Math.max(0,1.2e4+1.5e4*vn)/n);
      const tx=vx+vn*nx,ty=vy+vn*ny,tz=vz+vn*nz,f=Math.min(.35*N/(Math.hypot(tx,ty,tz)+1e-6),2e4/n),fx=N*nx-tx*f,fy=N*ny-ty*f,fz=N*nz-tz*f;b.push(fx,fy,fz,p);a.push(-fx,-fy,-fz,p);
      for(const[h,g]of[[m.hit[0],-1],[m.hit[1],1]]){h.now+=N;h.p[0]+=p[0]*N;h.p[1]+=p[1]*N;h.p[2]+=p[2]*N;h.d[0]+=g*N*nx;h.d[1]+=g*N*ny;h.d[2]+=g*N*nz}if(vn>.5)for(const q of[m.a,m.b])q.bang=Math.max(q.bang,Math.min(1.6,vn*.3))}
    return true},
  // the spot on a box that's closest to a tire. How far that tire reaches toward it depends on whether it's the tread or the sidewall
  rolls(m,s,w,o,k){const c=w.c,b=o.ch,l=this.A,q=this.B,K=w.ax.a.wheel,R=K.belt?K.belt.far*.8:K.R,wid=K.wid/2;b.toLocal(c,l);let out=0;const e=this.C;for(let i=0;i<3;i++){const d=l[i]-k.c[i],g=Math.max(-k.h[i],Math.min(k.h[i],d));e[i]=k.c[i]+g;out+=(d-g)*(d-g)}if(out>R*R+wid*wid)return false;
    let nx,ny,nz,d;const S=b.R;
    if(out<1e-8){/* the whole hub's in there. Out the nearest side */let t=1e9,ax=0;for(let i=0;i<3;i++){const g=k.h[i]-Math.abs(l[i]-k.c[i]);if(g<t){t=g;ax=i}}const g=l[ax]<k.c[ax]?-1:1;nx=S[ax]*g;ny=S[ax+3]*g;nz=S[ax+6]*g;d=t+wid;b.at(l,q)}
    else{b.at(e,q);const r=Math.sqrt(out);nx=(c[0]-q[0])/r;ny=(c[1]-q[1])/r;nz=(c[2]-q[2])/r;const a=nx*w.a[0]+ny*w.a[1]+nz*w.a[2];d=R*Math.sqrt(Math.max(0,1-a*a))+wid*Math.abs(a)-r;if(d<=0)return false}
    return this.rubber(s,w,o,q,nx,ny,nz,d,m.shy)},
  // a tire against something at p, d deep, that pushes it out along n. The tread grabs, so a big enough one will walk right up
  rubber(s,w,o,p,nx,ny,nz,d,shy){const C=this.C,D=this.D,b=w.b,a=w.a,c=w.c;b.vel(p,C);(o.ch||o).vel(p,D);let vx=C[0]-D[0],vy=C[1]-D[1],vz=C[2]-D[2];const rx=p[0]-c[0],ry=p[1]-c[1],rz=p[2]-c[2],tx=a[1]*rz-a[2]*ry,ty=a[2]*rx-a[0]*rz,tz=a[0]*ry-a[1]*rx,sp=w.om-(b.w[0]*a[0]+b.w[1]*a[1]+b.w[2]*a[2]);vx+=sp*tx;vy+=sp*ty;vz+=sp*tz;
    const vn=vx*nx+vy*ny+vz*nz;let N=Math.max(0,1.6e5*d+(d>.12?6e5*(d-.12):0)-2.6e3*vn);if(shy)N=Math.min(N,4e3);if(N<=0)return true;const sx=vx-vn*nx,sy=vy-vn*ny,sz=vz-vn*nz,f=Math.min(.7*N/(Math.hypot(sx,sy,sz)+1e-6),4e3),fx=N*nx-sx*f,fy=N*ny-sy*f,fz=N*nz-sz*f;b.push(fx,fy,fz,p);(o.ch||o).push(-fx,-fy,-fz,p);
    // what the tread's pulling on turns the wheel, and not the axle it's on
    const T=-(sx*tx+sy*ty+sz*tz)*f;b.spin(-T*a[0],-T*a[1],-T*a[2]);w.om+=T*H/w.ax.a.wheel.I;return true},
  tires(w,k){const a=w.c,b=k.c,x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],A=w.ax.a.wheel,B=k.ax.a.wheel,R=A.R+B.R,r2=x*x+y*y+z*z;if(r2>R*R+.3||r2<1e-4)return false;const r=Math.sqrt(r2),nx=x/r,ny=y/r,nz=z/r,reach=(w,K)=>{const c=nx*w.a[0]+ny*w.a[1]+nz*w.a[2];return K.R*Math.sqrt(Math.max(0,1-c*c))+K.wid/2*Math.abs(c)},q=reach(k,B),d=reach(w,A)+q-r;if(d<=0)return false;const p=this.E;p[0]=b[0]+nx*q;p[1]=b[1]+ny*q;p[2]=b[2]+nz*q;return this.rubber(null,w,k.b,p,nx,ny,nz,d)},

  /* ---------- what it did to them ----------
     One hit's one dent: it waits for the worst of it to be over. A copy doesn't get dents of its own. Whoever's truck it is says what happened to it, so you both see the same ones */
  bruise(m,i,s){const h=m.hit[i],N=h.now;if(h.done){/* still leaning on it, but that one's been counted. It takes a fresh hit to start another */h.N=Math.min(h.N,N);if(N<h.N*2.5+2.5e4)return;h.done=false;h.N=0}
    if(N>h.N){h.N=N;const q=this.A,p=this.F;p[0]=h.p[0]/N;p[1]=h.p[1]/N;p[2]=h.p[2]/N;s.ch.toLocal(p,q);h.at=[...q];const R=s.ch.R,d=h.d,l=Math.hypot(...d)||1;h.n=[0,1,2].map(c=>(R[c]*d[0]+R[c+3]*d[1]+R[c+6]*d[2])/l)}
    else if(h.N>0&&N<h.N*.35){const e=m.shy||s.told||s.P.soft===false?0:this.deep(h.N,s.P.glass);if(e>.016)s.events.push(['dent',this.place(s.P,h.at,h.n,e)]);h.done=true;h.N=N}},
  deep(N,glass){return N<2.5e4?0:(glass?.05:.16)*(1-Math.exp(-(N-2.5e4)/1.7e5))},
  // on the skin of it, straight in. The same way a tree does it (physics.js)
  place(P,at,n,d){const[x,y,z]=at,cl=(v,a,b)=>v<a?a:v>b?b:v,c=[Math.abs(n[0]),Math.abs(n[1]),Math.abs(n[2])],k=c[1]>.75?1:c[0]>c[2]?0:2,s=n[k]<0?1:-1,mid=cl(y,P.rock+.1,P.hood-.05);
    if(k===1)return{at:[cl(x,-P.half+.1,P.half-.1),s>0?y>P.hood+.2?P.roof:P.hood:P.rock,cl(z,-P.tail+.1,P.nose-.1)],n:[0,-s,0],d:d*.7,part:s>0?'roof':'slider'};
    if(k===0)return{at:[s*P.half,mid,cl(z,-P.tail+.1,P.nose-.1)],n:[-s,0,0],d,part:'side',tall:true};return{at:[cl(x,-P.half+.1,P.half-.1),mid,s>0?P.nose-.12:-P.tail+.05],n:[0,0,-s],d,part:s>0?'nose':'tail',tall:true}},

  /* ---------- keeping a copy honest ----------
     say: everything about a truck that matters to the next second of it. hear: the other end of that.
     What you get told is always old. So it isn't compared with where the copy is, it's compared with where the copy was back then, and whatever's different gets added on a little at a time. If the copy's been doing what the real one did, nothing moves at all */
  say(s,c){const b=s.ch,r=(v,k=1e3)=>Math.round(v*k)/k,u=s.units[0];return{x:b.x.map(v=>r(v)),q:b.q.map(v=>r(v,1e4)),v:b.v.map(v=>r(v)),w:b.w.map(v=>r(v)),s:r(s.steer),o:s.wheels.map(w=>r(w.om,100)),c:[r(c.throttle||0,100),r(c.brake||0,100),r(c.steer||0,100),c.park?1:0,r(c.cut||0,10)],g:u?[u.gear,u.range,u.reverse?1:0,u.neutral?1:0,s.dead?1:0,s.two?1:0]:null,p:r(s.psi,10),l:s.mode|0}},
  // is that really a truck? It came from somebody else's device
  fair(o,s){const l=(v,n,m)=>Array.isArray(v)&&v.length===n&&v.every(k=>typeof k==='number'&&Number.isFinite(k)&&Math.abs(k)<=m);return!!o&&l(o.x,3,1e6)&&l(o.q,4,1.01)&&Math.abs(Math.hypot(...o.q)-1)<.02&&l(o.v,3,120)&&l(o.w,3,60)&&l(o.o,s.wheels.length,400)&&l(o.c,5,1)&&l([o.s,o.p,o.l],3,90)&&(o.g===null||l(o.g,6,40))},
  past(s){return s.past_??={l:[],off:null}},
  // remember where it is right now. t: this device's own clock, in seconds
  note(s,t){const P=this.past(s),l=P.l,e=l.length>90?l.shift():{x:[0,0,0],q:[0,0,0,1],v:[0,0,0],w:[0,0,0],o:[]},b=s.ch;e.t=t;for(const k of['x','q','v','w'])for(let i=0;i<e[k].length;i++)e[k][i]=b[k][i];s.wheels.forEach((w,i)=>e.o[i]=w.om);l.push(e)},
  // o: what it said. t: when that was, on this clock. Gives back how far off it was, in metres
  hear(s,o,t){const P=this.past(s),l=P.l;if(!l.length)return 0;let i=l.length-1;while(i>0&&l[i].t>t)i--;const a=l[i],b=l[Math.min(i+1,l.length-1)],k=b.t>a.t?clamp((t-a.t)/(b.t-a.t),0,1):0,mix=n=>a[n].map((v,j)=>v+(b[n][j]-v)*k),x=mix('x'),v=mix('v'),w=mix('w'),om=mix('o'),q=mix('q'),/* ahead of anything it remembers: nobody's told it about right now yet */ahead=clamp(t-l.at(-1).t,0,.25);
    if(a.q[0]*b.q[0]+a.q[1]*b.q[1]+a.q[2]*b.q[2]+a.q[3]*b.q[3]<0)for(let j=0;j<4;j++)q[j]=a.q[j];const n=Math.hypot(...q);for(let j=0;j<4;j++)q[j]/=n;
    // the turn that takes one to the other
    const[c0,c1,c2,c3]=[-q[0],-q[1],-q[2],q[3]],[p0,p1,p2,p3]=o.q;let r=[p3*c0+p0*c3+p1*c2-p2*c1,p3*c1-p0*c2+p1*c3+p2*c0,p3*c2+p0*c1-p1*c0+p2*c3,p3*c3-p0*c0-p1*c1-p2*c2];if(r[3]<0)r=r.map(v=>-v);
    const d=o.x.map((v,j)=>v-x[j]-o.v[j]*ahead),off=P.off={x:d,r:[2*r[0],2*r[1],2*r[2]],v:o.v.map((z,j)=>z-v[j]),w:o.w.map((z,j)=>z-w[j]),o:o.o.map((z,j)=>z-om[j])};
    const g=o.g;if(g)for(const u of s.units){if(u.u.gears[g[0]-1])u.gear=g[0];if(u.u.cases[g[1]])u.range=g[1];u.reverse=!!g[2];u.neutral=!!g[3]}if(g){s.dead=!!g[4];if(!!s.two!==!!g[5]){s.two=!!g[5];for(const a of s.axles)if(a.a.z>0&&a.a.driven!==false){a.front=!s.two;a.twist=0}}}if(Math.abs(o.p-s.psi)>.4&&s.aired)s.setPsi(clamp(o.p,2,60));s.mode=clamp(o.l|0,0,2);s.steer+=(o.s-s.steer)*.3;
    return Math.hypot(...d)},
  /* a bit closer. touching: lean on it gently, or the nudge turns into a shove on whoever it's up against. True if it was so far off it just got moved */
  ease(s,dt,touching){const P=this.past(s),f=P.off;if(!f)return false;const d=Math.hypot(...f.x),far=d>4||Math.hypot(...f.r)>1.1,k=far?1:1-Math.exp(-dt/(touching?.22:.09)),kv=far?1:1-Math.exp(-dt/(touching?.16:.07));let kx=k;if(!far){const most=(touching?1.2:6)*dt;if(d*k>most)kx=most/d;if(d<.004)kx=0}
    this.move(s,f.x.map(v=>v*kx),f.r.map(v=>v*k),f.v.map(v=>v*kv),f.w.map(v=>v*kv));s.wheels.forEach((w,i)=>{const e=f.o[i]*kv;w.om+=e;f.o[i]-=e;for(const h of P.l)h.o[i]+=e});
    for(let i=0;i<3;i++){f.x[i]*=1-kx;f.r[i]*=1-k;f.v[i]*=1-kv;f.w[i]*=1-kv}return far},
  // the whole truck at once, axles and all, and everything it remembers along with it
  move(s,x,r,v,w){const c=s.ch,l=Math.hypot(...r),q=l>1e-9?[...r.map(k=>k/l*Math.sin(l/2)),Math.cos(l/2)]:null,turn=p=>{const[a,b,d,e]=q,[X,Y,Z,W]=p;p[0]=e*X+a*W+b*Z-d*Y;p[1]=e*Y-a*Z+b*W+d*X;p[2]=e*Z+a*Y-b*X+d*W;p[3]=e*W-a*X-b*Y-d*Z;const n=1/Math.hypot(p[0],p[1],p[2],p[3]);for(let i=0;i<4;i++)p[i]*=n},spin=p=>{const[a,b,d,e]=q,[X,Y,Z]=p,t0=2*(b*Z-d*Y),t1=2*(d*X-a*Z),t2=2*(a*Y-b*X);p[0]=X+e*t0+b*t2-d*t1;p[1]=Y+e*t1+d*t0-a*t2;p[2]=Z+e*t2+a*t1-b*t0};
    const ox=[...c.x];for(const b of[c,...s.cars]){const p=[b.x[0]-ox[0],b.x[1]-ox[1],b.x[2]-ox[2]];if(q){spin(p);turn(b.q);b.frame()}for(let i=0;i<3;i++)b.x[i]=ox[i]+p[i]+x[i];b.v[0]+=v[0]+w[1]*p[2]-w[2]*p[1];b.v[1]+=v[1]+w[2]*p[0]-w[0]*p[2];b.v[2]+=v[2]+w[0]*p[1]-w[1]*p[0];for(let i=0;i<3;i++)b.w[i]+=w[i]}
    for(const k of s.wheels)k.b.at(k.l,k.c);for(const h of this.past(s).l){for(let i=0;i<3;i++){h.x[i]+=x[i];h.v[i]+=v[i];h.w[i]+=w[i]}if(q)turn(h.q)}},
  // too far off to bother with the physics: it's just put where it says it is. age: how old that is
  carry(s,o,age){const b=s.ch,g=Math.min(age,.5);this.past(s).l.length=0;this.past(s).off=null;const q=b.q,c=[-q[0],-q[1],-q[2],q[3]],p=o.q;let r=[p[3]*c[0]+p[0]*c[3]+p[1]*c[2]-p[2]*c[1],p[3]*c[1]-p[0]*c[2]+p[1]*c[3]+p[2]*c[0],p[3]*c[2]+p[0]*c[1]-p[1]*c[0]+p[2]*c[3],p[3]*c[3]-p[0]*c[0]-p[1]*c[1]-p[2]*c[2]];if(r[3]<0)r=r.map(v=>-v);const l=Math.hypot(r[0],r[1],r[2]),a=l>1e-9?2*Math.atan2(l,r[3])/l:0;
    this.move(s,o.x.map((v,i)=>v+o.v[i]*g-b.x[i]),[r[0]*a,r[1]*a,r[2]*a],[0,0,0],[0,0,0]);for(const k of[b,...s.cars])for(let i=0;i<3;i++){k.v[i]=o.v[i];k.w[i]=0}for(let i=0;i<s.wheels.length;i++){const w=s.wheels[i];w.om=o.o[i];w.roll+=w.om/60;w.uL=w.uB=0}},

  /* Whose clock? They don't match, and nobody has to fix that. The quickest note in the last few seconds was late by about half of the quickest round trip, and that's all there is to know */
  clock(){return{l:[],off:null,hear(sent,now,trip){this.l.push([now,now-sent]);while(this.l.length>200||this.l[0][0]<now-6)this.l.shift();let m=1e18;for(const e of this.l)if(e[1]<m)m=e[1];const o=m-Math.max(0,trip)/2;this.off=this.off==null||Math.abs(o-this.off)>.1?o:this.off+(o-this.off)*.1;return sent+this.off}}}
};
