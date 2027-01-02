/* The stack: exhaust that goes up past the roof instead of out the back.
   It's one pipe, from the motor to the tip. Under the truck it's as fat as the truck's own. Where it turns up it gets fatter, comes through the floor of the bed, and gets a heat shield, clamps, and something to hold on to.
   No body has to say where it goes. This feels around for a clear spot behind the cab. A wagon hasn't got one, and neither has a bed with a lid or a camper on it, so there it goes up the outside of the back corner, behind the tire.
   Wherever the tip ends up is where the smoke comes out (tail_, see smoke.js). Builds on RigView, same rules: x to the left, y up from the middle of the weight, z forward. */
"use strict";
const Stack={};{
/* Feeling around in what's been drawn. A box is [x, y, z, x, y, z], low corner first. s: the sim the bolts were just worked out with, and that's how it knows where every link and shock goes when a wheel comes up. A rig on long tracks hasn't got one */
class Feel{
  constructor(V,s){const{m,P,o}=V,all=[],soft=new Set([m.glass,m.tint,m.lamp,m.led,m.tail,m.amber,m.canvas,m.seat]),A=[0,0,0],B=[0,0,0];this.P=P;this.n=0;
    // what's only along for the ride is kept apart, so a load can't talk a stack into going somewhere else
    const loads=(o.extras||[]).map(e=>{const[w,h,d]=e.size.map(v=>v*IN);if(w*h*d>1.3)return null;const g=put(chunk(w,h,d,.001),-e.at[0]*IN,e.at[1]*IN-P.hs,P.xs-e.at[2]*IN,e.turn[0]*DEG,-e.turn[1]*DEG,-e.turn[2]*DEG);g.computeBoundingBox();const{min:a,max:b}=g.boundingBox;return[a.x-.04,a.y-.5,a.z-.04,b.x+.04,b.y+.04,b.z+.04]}).filter(Boolean),
      // weak: nothing you'd want to bolt to. solid: a plain box with no way to be inside it, for what's too important to miss from in there
      add=(p,weak,solid)=>{const b=[9,9,9,-9,-9,-9];for(let i=0;i<p.length;i++){const k=i%3,v=p[i];if(v<b[k])b[k]=v;if(v>b[k+3])b[k+3]=v}all.push({p,b,weak,solid,odd:loads.some(q=>[0,1,2].every(k=>b[k]>q[k]&&b[k+3]<q[k+3])),n:0})},box=(x,y,z,w,h,d)=>add(chunk(w,h,d,.001).translate(x,y,z).attributes.position.array,1,w*h*d<.6);
    for(const k of[V.K,V.inK,V.paneK])if(k)for(const[M,gs]of k.b)for(const g of gs)add(g.attributes.position.array,k!==V.K||soft.has(M));for(const c of V.body.children)if(c.isGroup){const b=new T.Box3().setFromObject(c);if(!b.isEmpty())box(...b.getCenter(V3()),...b.getSize(V3()))}
    // links, shocks, springs and driveshafts, sitting level and with every wheel all the way up, and the axles themselves
    if(s){for(const up of[0,1]){for(const c of s.cars){c.x[1]+=up*c.axle.susp.up;c.frame()}for(const k of V.struts){if(k.knob)continue;k.geo.boundingBox||k.geo.computeBoundingBox();const r=k.geo.boundingBox.max.x*2;k.A(A);k.B(B);if(Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])>.03)add(bar(A,B,r,r).attributes.position.array,1)}}for(const c of s.cars){c.x[1]-=c.axle.susp.up;c.frame()}}
    const mid=(V.zf+V.zl)/2;for(const a of P.axles)if(!a.susp.split){const u=a.susp.up,y=a.y+(a.portal||0)+u/2;box(0,y,a.z,a.track-.2,u+.13,.14);box(a.diffX||0,y,a.z,.36,u+.34,.36);if(a.driven)box(a.diffX||0,y,a.z+(a.z>mid?-.24:.24),.15,u+.15,.14)}
    this.odd=all.some(g=>g.odd);
    // sorted by how far back they are, so finding what's in a box doesn't mean going through the whole truck
    const Z=this.Z=[];for(const g of all)for(let k=this.slot(g.b[2]);k<=this.slot(g.b[5]);k++)(Z[k]??=[]).push(g)}
  slot(z){return clamp(Math.floor((z+8)*8),0,127)}
  // how much of a box is taken up: the smallest box that fits everything in it, or nothing if it's empty. odds: count the load too. firm: only what you could bolt something to. bits: put a box around every little piece in here, for asking about a lot of heights at once, or true to stop at the first one
  in(a,odds=1,firm=0,bits){const r=[9,9,9,-9,-9,-9],n=++this.n,[x0,y0,z0,x1,y1,z1]=a;for(let s=this.slot(a[2]);s<=this.slot(a[5]);s++)for(const g of this.Z[s]||[]){if(g.n===n)continue;g.n=n;const{p,b}=g;if(b[0]>x1||b[3]<x0||b[1]>y1||b[4]<y0||b[2]>z1||b[5]<z0||g.odd&&!odds||firm&&g.weak)continue;if(g.solid){if(bits===true)return r;const t=b.map((v,i)=>i<3?Math.max(v,a[i]):Math.min(v,a[i]));if(bits)bits.push(t);for(let k=0;k<3;k++){r[k]=Math.min(r[k],t[k]);r[k+3]=Math.max(r[k+3],t[k+3])}continue}
      for(let i=0;i<p.length;i+=9){const u=p[i],v=p[i+3],w=p[i+6],e=p[i+1],f=p[i+4],h=p[i+7],l=p[i+2],m=p[i+5],o=p[i+8];if(u<x0&&v<x0&&w<x0||u>x1&&v>x1&&w>x1||e<y0&&f<y0&&h<y0||e>y1&&f>y1&&h>y1||l<z0&&m<z0&&o<z0||l>z1&&m>z1&&o>z1)continue;
        let q=[[p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]]];for(let k=0;k<6&&q.length;k++){const c=k%3,s=k>2?-1:1,L=a[k],n=[];for(let j=0;j<q.length;j++){const A=q[j],B=q[(j+1)%q.length],u=(A[c]-L)*s,v=(B[c]-L)*s;if(u>=0)n.push(A);if(u>=0!==v>=0)n.push(mid3(A,B,u/(u-v)))}q=n}
        if(!q.length)continue;if(bits===true)return r;const t=bits?[9,9,9,-9,-9,-9]:r;for(const v of q)for(let k=0;k<3;k++){if(v[k]<t[k])t[k]=v[k];if(v[k]>t[k+3])t[k+3]=v[k]}if(bits)bits.push(t)}}return r[0]>r[3]?null:r}
  // would something r thick be in the way of a tire, with the springs all the way up and the wheels turned? It runs across from x0 to x1
  tire(x0,x1,y,z,r){return this.P.axles.some(a=>{const B=a.wheel.belt,w=(B?B.wid:this.P.wid)/2+(a.steer?.11:.025)+r,c=a.track/2,h=y-r-a.y-a.susp.up;if(x1<c-w||x0>c+w)return false;return B?Math.abs(z-a.z)<B.len/2+r+.03&&h<B.h*.52+.05:Math.hypot(z-a.z,Math.max(0,h+r))<this.P.R+r+.015})}
}
/* A line through these corners, with every corner bent around a radius the way a tube bender does it. R: how wide the bends are */
const bent=(c,R,step=.36)=>{const o=[c[0]];for(let i=1;i<c.length-1;i++){const b=V3(...c[i]),u=V3(...c[i-1]).sub(b),v=V3(...c[i+1]).sub(b),l=u.length(),n=v.length();if(l<1e-4||n<1e-4)continue;u.divideScalar(l);v.divideScalar(n);const th=PI-Math.acos(clamp(u.dot(v),-1,1));if(th<.05){o.push(c[i]);continue}
    const k=Math.tan(th/2),t=Math.min(R*k,l*.49,n*.49),C=u.clone().add(v).normalize().multiplyScalar(t/k/Math.cos(th/2)).add(b),A=b.clone().addScaledVector(u,t).sub(C),B=b.clone().addScaledVector(v,t).sub(C),q=Math.max(1,Math.ceil(th/step)),s=Math.sin(th);for(let j=0;j<=q;j++){const e=j/q*th;o.push([C.x+(A.x*Math.sin(th-e)+B.x*Math.sin(e))/s,C.y+(A.y*Math.sin(th-e)+B.y*Math.sin(e))/s,C.z+(A.z*Math.sin(th-e)+B.z*Math.sin(e))/s])}}
  o.push(c[c.length-1]);return o.filter((p,i)=>!i||Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1],p[2]-o[i-1][2])>.002)};

/* ---------- what it's made of ---------- */
// black where the smoke leaves, brown below that, then back to bare pipe. e: the middle of the tip
const sooty=(g,e)=>{const p=g.attributes.position.array,c=g.attributes.color.array;for(let i=0;i<p.length;i+=3){const d=Math.hypot(p[i]-e.x,p[i+1]-e.y,p[i+2]-e.z),k=smooth(.05,.27,d),b=smooth(.16,.55,d);c[i]*=lerp(.13,1,k)*lerp(.98,1,b);c[i+1]*=lerp(.12,1,k)*lerp(.86,1,b);c[i+2]*=lerp(.12,1,k)*lerp(.74,1,b)}};
/* the upright: straight up, one long bend, and a slanted cut you can see down into. top: where it starts to bend. dx, dz: which way */
const upright=(V,r,x,z,y0,top,dx,dz)=>{const{K,m}=V,R=.16,th=.84,n=12,w=.0065,B=[.2,.4,.6,.8,1],side=V3(-dz,0,dx),way=k=>V3(dx*Math.sin(th*k),Math.cos(th*k),dz*Math.sin(th*k)),spot=k=>V3(x+dx*R*(1-Math.cos(th*k)),top+R*Math.sin(th*k),z+dz*R*(1-Math.cos(th*k))),d=way(1),c=V3(dx,.10,dz).normalize(),e=spot(1).addScaledVector(d,.075);
  // rings all the way up, and the last one leans back to where it's cut
  const ring=(p,t,q,cut)=>{const f=V3().crossVectors(t,side).normalize();return Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU,u=side.clone().multiplyScalar(Math.cos(a)*q).addScaledVector(f,Math.sin(a)*q),v=u.clone().add(p);if(cut)v.addScaledVector(d,-u.dot(c)/d.dot(c));return[v.x,v.y,v.z]})},wrap=L=>{const o=[];for(let i=1;i<L.length;i++)for(let s=0;s<n;s++){const j=(s+1)%n,[a,b,k,l]=[L[i-1][s],L[i-1][j],L[i][j],L[i][s]];o.push(...a,...b,...k,...a,...k,...l)}return tri3(o)},
    up=V3(0,1,0),out=[...[y0,top-.12,top].map(y=>ring(V3(x,y,z),up,r)),...B.map(k=>ring(spot(k),way(k),r)),ring(e,d,r,1)],lip=ring(e,d,r-w,1),deep=ring(e.clone().addScaledVector(d,-.10),d,r-w);
  for(const g of[wrap(out),wrap([out[out.length-1],lip])]){K.add(m.flue,g);sooty(g,e)}const cap=[];for(let s=1;s<n-1;s++)cap.push(...deep[0],...deep[s],...deep[s+1]);K.add(m.black,wrap([lip,deep]));K.add(m.black,tri3(cap));V.tail_={p:[e.x,e.y,e.z],d:[d.x,d.y,d.z],r}};
/* a band clamp: a strap all the way around, and the bolt that pulls it tight. a: which side the bolt's on, 0 for the left and a quarter turn for the back */
const band=(V,x,y,z,r,a=.8,h=.022)=>{const{K,m}=V,q=r+.0035,c=Math.cos(a),s=-Math.sin(a);K.add(m.steel,cyl(q,h,12),x,y,z);K.add(m.iron,put(chunk(.018,h*1.05,.030,.002),0,0,0,0,a),x+c*(q+.007),y,z+s*(q+.007));K.add(m.steel,put(put(cyl(.0042,.052,6),0,0,0,PI/2),0,0,0,0,a),x+c*(q+.010),y,z+s*(q+.010))};
/* the heat shield: sheet metal bent most of the way around, held off the pipe, with slots down every flat. a: which way it faces */
const guard=(V,s,x,z,y0,y1,a)=>{const{K,m}=V,n=s>.1?12:8,w=TAU/n/1.5,h=y1-y0;if(h<.2)return;const at=(i,y,q)=>{const t=a+(i-n/2)*w;return[x+Math.cos(t)*q,y,z-Math.sin(t)*q]};K.add(m.guard,sheet([[y0,s+.005],[y0+.016,s],[y1-.016,s],[y1,s+.005]].map(([y,q])=>Array.from({length:n+1},(_,i)=>at(i,y,q)))));
  const rows=Math.floor((h-.10)/.075),step=(h-.10)/rows,f=s*Math.cos(w/2)+.0016,half=s*Math.sin(w/2)*.52,o=[];for(let i=0;i<n;i++){const t=a+(i+.5-n/2)*w,c=Math.cos(t),q=-Math.sin(t);for(let j=0;j<rows-i%2;j++){const y=y0+.05+(j+.5+(i%2)*.5)*step,k=step*.31,v=(e,u)=>[x+c*f-q*half*e,y+k*u,z+q*f+c*half*e];o.push(...v(-1,-1),...v(1,-1),...v(1,1),...v(-1,-1),...v(1,1),...v(-1,1))}}K.add(m.black,tri3(o));
  for(const y of[y0+.030,y1-.030])band(V,x,y,z,s,a,.014)};
// where it comes through a floor: a plate with four bolts in it, and a rubber boot up against the pipe
const flange=(V,x,y,z,r)=>{const{K,m}=V,w=r*2+.085;K.add(m.trim,chunk(w,.010,w,.002),x,y+.004,z);K.add(m.black,cyl(r+.022,.034,12,r+.004),x,y+.025,z);for(const a of[1,-1])for(const b of[1,-1])K.add(m.steel,cyl(.0085,.009,6),x+a*(w/2-.017),y+.013,z+b*(w/2-.017))};

/* ---------- where it starts ---------- */
// how fat the pipe under the truck was to start with
const THIN=.026;
/* Where the exhaust comes off the motor, going by how motor() draws one. A V has headers on both sides, so a pipe goes under the back of the block and joins them up. A straight one has its manifold on the right, or a turbo sitting on it, so the pipe comes down behind that and goes under the block to get to the left. There's just enough room for it behind the oil pan and ahead of the bellhousing, and if a driveshaft's in the way it goes lower. A motor in the bed is turned around, and there it's on the left already.
   p: the pipe as far as it's worked out here. over: the one that joins two sides. ends: where the headers come together. aft: out the other end of the manifold instead, for a pipe that's headed out the back */
const tap=(V,F)=>{const{o,block:B,cast_:c,no}=V,E=o.engine,n=E.cylinders||0;if(!c||!B||no.has('engine')||!/^(gas|diesel)$/.test(E.kind))return null;
  const big=clamp(Math.sqrt(E.torque/(n||8)/36),.82,1.22),vee=n>=8||n===6&&E.kind!=='diesel'&&!/jeep|4\.0|ford 300|straight|inline|stroker/i.test(E.name),L=(vee?n/2*.125:n*.112)*big+.09,f=(B.top-c.y)/(c.top-c.y),d=V.has('bed engine')||o.body.style==='kei'?-1:1,
    // over from the middle, up from the bottom, back from the middle, before it got squeezed to fit under the hood
    at=(x,y,z)=>[x*d,c.y+y*f,c.z+z*d],under=c.y+.02*f-THIN-.004,ys=[under,Math.min(under-.05,V.rb-.005),Math.min(under-.10,V.rb-.05)],X=V.rx-.125;
  if(vee){const zc=-.45*L,e=s=>at(s*.27*big,.056,zc),over=y=>[[.19*d,y,c.z+zc*d],[-.19*d,y,c.z+zc*d]];return{p:[at(d*.27*big,.060,-.41*L),at(d*.27*big,.050,zc),d>0?[X,under,c.z-.5*L-.05]:at(d*.27*big,.050,-.5*L-.05)],ends:[e(1),e(-1)].map(p=>[p,d]),over:[e(1),...over(F&&ys.find(y=>room(F,over(y),.022))||under),e(-1)]}}
  const x=-.2*big-(E.turbo?.064:0),y=.02+(E.turbo?.47:.34)*big,p=E.turbo?[at(-.25*big,y,-.05),at(-.25*big,y,-.11)]:[at(x,y,-.30*L)];if(d<0)return{p:[...p,at(E.turbo?-.25*big:x,y,E.turbo?-.17:-.5*L-.05)],aft:!E.turbo&&[at(x,y,.30*L),at(x,y,.5*L+.05)]};
  // and if that won't go either, straight out the side of it and down past the driveshaft, further up
  const ways=[-.4*L-THIN-.008,...E.turbo?[-.2]:[-.4*L-.012,-.36*L,-.30*L,-.22*L,-.12*L]].flatMap((q,i)=>ys.flatMap(l=>(i?[.10,.12,.15]:[0,.05,.10]).map(k=>{const h=at(x-k,y,q);return[...i&&!E.turbo?[at(x,y,q)]:p,h,[h[0],l,h[2]],[X,l,h[2]]]})));const fits=r=>ways.find(w=>{const[a,b,c]=w.slice(-3);return room(F,[[a[0],a[1]-.06,a[2]],b,c],r)});return{p:fits(THIN)||fits(THIN*.6)||ways[0]}};

// where the headers come together on each side, and the pipe that joins the two sides
const join=(V,t)=>{if(!t?.over)return;const{K,m}=V;for(const[p,d]of t.ends)K.add(m.exh,put(cyl(.027,.09,9,.042),0,0,0,d*PI/2),p[0],p[1],p[2]+d*.005);K.add(m.exh,pipe(bent(t.over,.05),.022,8))};
/* The same start for a plain pipe on a motor in the back, with no stack: off the motor and out behind it. A turbo and a set of headers point at the cab back there, so from those it has to come around. c: where it's headed */
Stack.back=(V,c)=>{const t=tap(V);if(!t)return c;join(V,t);const[x,y,z]=t.p.at(-1);return bent([...t.aft||[...t.p,[x+.075,y,z],[x+.075,y-.01,z-.09]],...c],.05)};

/* And for a plain pipe on a motor up front: off the headers or the manifold, and down to where it runs along the frame. The body isn't on yet, so the only thing to stay clear of is a driveshaft */
Stack.front=V=>{const t=tap(V,{in:([a,b,c,d,e,f])=>{const q=V.shaftAt((c+f)/2);return!!q&&q[0]>a-.05&&q[0]<d+.05&&q[1]>b-.05&&q[1]<e+.05}});if(!t)return;join(V,t);const[x,y,z]=t.p.at(-1),z1=Math.max(z-.14,(V.zf+V.zl)/2-.20);return bent([...t.p,...z1<z-.05?[[x,V.rb-.005,z1]]:[]],.085)};

/* ---------- where it goes ---------- */
// is there room for a pipe r thick along these corners?
const room=(F,c,r)=>c.every((b,i)=>{const a=c[i-1]||b,n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/Math.min(.045,r*2));for(let k=i&&1;k<=n;k++){const[x,y,z]=mid3(a,b,n?k/n:0);if(F.in([x-r,y-r,z-r,x+r,y+r,z+r],0,0,true))return false}return true});
// a height where a pipe r thick can get across from x0 to x1 at z without going through anything or touching a tire. ys: the ones worth trying, best first. also: what else has to be true, and if it isn't, there's no sense asking again an inch over
const across=(F,x0,x1,z,r,ys,also)=>{const a=Math.min(x0,x1),b=Math.max(x0,x1),q=r+.004,bits=[];let no=9;if(!ys.length)return;F.in([a-r,Math.min(...ys)-q,z-q,b+r,Math.max(...ys)+q,z+q],0,0,bits);return ys.find(y=>{if(Math.abs(y-no)<.045||bits.some(t=>t[1]<y+q&&t[4]>y-q)||F.tire(a,b,y,z,r))return false;if(!also||also(y))return true;no=y;return false})};
// the same for getting over the frame: right on top of the rail and up from there, or if there's no room, right under it and down from there
const past=(V,z,r,top,low)=>{const{h,up}=railOf(V),e=[-r-.01,0,r+.01].map(d=>V.ry(clamp(z+d,...V.rz))+up),a=Math.max(...e)+h/2+r+.011,b=Math.min(...e)-h/2-r-.011,l=[];for(let y=a;y<top-r-.004;y+=.012)l.push(y);const n=l.length;for(let y=b;y>low;y-=.012)l.push(y);l.over=n;return l};
/* A few distances in from the rail where a pipe could run along the inside of the frame, and how much it'd have to go through on the way back to z: brackets, springs, gearbox mounts. Crossmembers don't count, the stock one goes through those too. Best lane first */
const lanes=(V,F,r)=>{const y=V.rb-.005,l=[.125,.16,.195,.10].map((d,i)=>{const x=V.rx-d,hit=[];if(V.pipe_)for(let z=V.pipe_[2];z>V.zT;z-=.04){const at=w=>F.in([x-w,y-r,z-r,x+w,y+r,z+r],0),h=at(r);if(!h)continue;const w=at(.1);if(w[0]>x-.095||w[3]<x+.095)hit.push([z,(h[3]-h[0])*(h[4]-h[1])*(h[5]-h[2])/(8*r*r*r)])}return{x,bad:z=>hit.reduce((n,[a,b])=>a>z?n+b:n,i*.04)}});return z=>l.map(l=>[l.bad(z),l.x]).sort((a,b)=>a[0]-b[0]).map(a=>a[1])};
/* From low along the frame up to where it crosses, and across. It stays down until it's out from under the cab. sharp: straight up at the end, for when there's a crossmember in the way of the slope */
const rise=(V,q,X,x,z,yc,sharp)=>{const za=sharp?z:Math.min(z+.36,V.pipe_[2]-.02,q.roof[2]-.15);return[[X,V.rb-.005,za],...sharp?[]:[[X,yc,Math.min(z+.16,za-.12)]],[X,yc,z],[x,yc,z]]};
/* A spot behind the cab where a pipe can come up with nothing over it, a floor all the way around it, and no tire or link under it. Tries every one, the best ones first, and stops once nothing further off could beat what it's got */
const through=(V,F,q,{r,rf,s,L})=>{const{W,rx,P}=V,[roof,,back]=q.roof,g=s+.017,top=roof+.40,rail=railOf(V),X0=rx-.125,l=[],ring=Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*(r+.02),Math.sin(i*PI/4)*(r+.02)]);for(let z=back-.10;z>Math.max(q.tail[1]+.16,back-1.2);z-=.03)for(let x=W-.07;x>.2;x-=.03)l.push([Math.abs(x-W*.74)*1.1+Math.abs(back-.31-z),x,z]);l.sort((a,b)=>a[0]-b[0]);
  let best=null,least=9;for(const odds of F.odd?[1,0]:[1]){for(const e of l){const[c,x,z]=e;if(c>=least)break;const f=e[3]??=F.in([x-.02,P.belly,z-.02,x+.02,top,z+.02],0,1)||0;if(!f)continue;const y=f[4];if(y>(V.deck_??q.bed??roof-.57)+.07||F.in([x-g,y+.03,z-g,x+g,top,z+g],odds,0,true)||Math.abs(x-rx)<.034+r&&y<V.ry(z)+rail.up+rail.h/2+.10)continue;
      // the floor, all the way around, and how thick it is
      let low=-9;if(ring.some(([u,v])=>{const h=F.in([x+u-.004,y-.14,z+v-.004,x+u+.004,y+.03,z+v+.004],0,1);if(!h||h[4]<y-.022)return true;low=Math.max(low,h[1]);return false}))continue;
      // how it gets there: which lane, and whether it has to go up sharp
      const ys=past(V,z,rf,y-.04,P.belly-.10),by=yc=>{if(!V.pipe_)return[X0,0];for(const X of L(z))for(const k of[0,1])if(room(F,rise(V,q,X,x,z,yc,k),rf))return[X,k];return null};let how=null;
      const yc=across(F,X0,x,z,rf,ys,y=>how=by(y));if(yc==null||F.tire(x,x,yc,z,r))continue;
      // and nothing hanging under it where the pipe comes up
      const u=F.in([x-rf,yc,z-rf,x+rf,y-.01,z+rf],0);if(u&&u[1]<low-.012)continue;const n=c+(ys.indexOf(yc)<ys.over?0:.25);if(n<least){least=n;best={x,y,z,yc,c:n,X:how[0],sharp:how[1]}}}if(best)return best}return null};
/* No floor back there, or not a good one: up through the daylight between the cab and whatever's behind it, like a big truck with a camper on it. The pipe climbs up inside the frame, goes over the rail, and stands on its own elbow. If the daylight's only between the rails it doesn't have to go over anything */
const gap=(V,F,q,{rf,s,L})=>{const{W,rx}=V,[roof,,back]=q.roof,top=roof+.40,rail=railOf(V),g=s+.012,xs=L(0);for(let x=W-.07;x>rx+.06;x-=.03)xs.push(x);let best=null,least=1;for(let z=back-.10;z>Math.max(q.tail[1]+.16,back-1.2);z-=.03)for(const x of xs){const c=.35+Math.abs(x-W*.74)*1.1+Math.abs(back-.31-z);if(c>=least)continue;
    const a=V.ry(z)+rail.up+rail.h/2,h=F.in([x-g,a,z-g,x+g,top,z+g],0),y=Math.max(a+rf+.03,h?h[4]+rf+.02:-9);if(y>roof-.60||F.tire(x,x,y,z,rf)||F.tire(x,x,y+.18,z,s))continue;
    const X=L(z).find(X=>(x>rx||X===x)&&!F.in([X-rf-.004,a-rail.h-.02,z-rf-.004,X+rf+.004,y+rf,z+rf+.004],0,0,true)&&!F.in([X-rf,y-rf-.004,z-rf-.004,x+rf,y+rf,z+rf+.004],0,0,true));if(X==null)continue;least=c;best={x,y,z,yc:y,c,X,off:1}}return best};

/* Up the outside of the back corner, for anything with a roof all the way to its tail. The pipe comes over the axle, gets out from under the truck behind the tire, and turns up.
   Only where there's a gap to do it in: past the tire, ahead of the bumper, clear of the springs, and under the edge of the body. Where there's no gap it goes under the bumper */
const corner=(V,F,q,{s})=>{const{W,rx,P,zT}=V,rail=railOf(V),[roof]=q.roof,tz=q.tail[1],rf=THIN,X=rx-.135,mid=rx+.08,top=roof+.40,low=P.belly-.12,Y=[];for(let y=V.yr+.30;y>low;y-=.007)Y.push(y);
  const outs=[];for(let z=tz+.36;z>zT-.02;z-=.02){const yb=across(F,mid,W+.05,z,rf,z>tz+.03?Y:Y.filter(y=>y<V.yr+.06));if(yb==null)continue;const h=F.in([X-rf,V.ry(clamp(z,...V.rz))+rail.up+rail.h/2+.004,z-rf,mid,roof,z+rf],0),ya=across(F,X,mid,z,rf,past(V,z,rf,h?h[1]:roof,low));if(ya!=null)outs.push({z,ya,yb,c:Math.max(0,V.yr+.12-yb)*1.2+Math.abs(ya-yb)*.35})}
  let best=null,least=9;for(let z=tz+.40;z>tz-.13;z-=.02){const bits=[];if(outs.length)F.in([W*.5,low,z-s-.012,W+1.2,top,z+s+.012],1,0,bits);for(const o of outs){const c0=Math.abs(z-tz-.16)*.8+Math.abs(o.z-z)*.6+o.c;if(c0>=least)continue;const x=bits.reduce((x,t)=>t[4]>o.yb&&t[3]>x?t[3]:x,W)+s+.018,c=c0+(x-W)*1.6;if(c>=least||F.tire(x,x,o.yb,z,s))continue;least=c;best={x,z,out:o}}}
  // nothing's clear anywhere: out under the tail no matter what's there, so there's always a pipe
  if(!best){const z=tz-.05,y=Math.min(V.yr,V.rb)-.06;best={x:W+s+.02,z,out:{z,ya:y,yb:y}}}return best};
/* A motor that's out in the open, in a bed or in the back of a sand rail: out of the turbo or the manifold, and up as soon as there's room to go straight up between the bars */
const beside=(V,F,q,{r,rf,tap:t})=>{const P=t.p.at(-1),y=P[1],up=q.roof[0]+.40,g=r+.025;if(y>q.roof[0]-.45)return null;let best=null,least=9;for(let x=P[0]-.04;x<P[0]+.42;x+=.02)for(let z=P[2]+.06;z<P[2]+.5;z+=.02){const c=Math.abs(x-P[0])*1.5+(z-P[2]);if(c>=least||F.in([x-g,y-.05,z-g,x+g,up,z+g],0,0,true)||!room(F,[P,[x,y,z]],rf))continue;least=c;best={x,y,z}}return best};
/* Something to hold on to. Looks straight out from the pipe for anything you could put a bolt in, and runs a strap to whatever's closest. ys: the heights worth trying, best first. ways: which directions, as [0 for across or 2 for along, plus or minus]. r: how fat the thing it's clamped around is */
const brace=(V,F,x,ys,z,r,ways,reach=.42)=>{const{K,m}=V;for(const y of ys){const c=[x,y,z];let b=null;for(const[a,s]of ways)for(const off of[0,.04,-.04,.08,-.08,.12,-.12,.16,-.16]){const o=a?0:2,lo=[x-.012,y-.012,z-.012],hi=[x+.012,y+.012,z+.012];lo[o]+=off;hi[o]+=off;if(s>0){lo[a]=c[a]+r;hi[a]=c[a]+reach}else{hi[a]=c[a]-r;lo[a]=c[a]-reach}const h=F.in([...lo,...hi],0,1);if(!h)continue;const at=s>0?h[a]:h[a+3],d=Math.abs(at-c[a])+Math.abs(off)*1.3;if(!b||d<b.d)b={d,a,s,at,off}}
    if(!b)continue;const p=[x,y,z],e=[x,y,z],o=b.a?0:2;e[b.a]=b.at-b.s*.006;e[o]+=b.off;const L=Math.hypot(e[0]-x,e[2]-z)||1;for(const k of[0,2])p[k]+=(e[k]-c[k])/L*r*.96;K.add(m.trim,bar(p,e,.034,.012));K.add(m.trim,b.a?chunk(.060,.075,.012,.002):chunk(.012,.075,.060,.002),...e);const f=b.at-b.s*.015;for(const v of[.024,-.024])K.add(m.steel,put(cyl(.0075,.010,6),0,0,0,b.a?PI/2:0,0,b.a?0:PI/2),b.a?e[0]:f,y+v,b.a?f:e[2]);
    band(V,x,y,z,r,b.a?(b.s>0?-.6:.6):(b.s>0?PI+.8:.8));return y}return null};

/* Nothing up there to strap it to: two legs from a clamp halfway up, down to whatever's flat, spread as wide as they'll go. floor: what the pipe's standing on */
const legs=(V,F,x,y,z,r,floor)=>{const{K,m}=V,l=[],top=(X,Z)=>F.in([X-.006,floor-.12,Z-.006,X+.006,y-.24,Z+.006],0,1)?.[4];for(let i=0;i<18;i++){const a=i/18*TAU,u=Math.cos(a),w=Math.sin(a);for(const d of[.36,.30,.24,.42]){const X=x+u*d,Z=z+w*d,Y=top(X,Z);if(Y==null||[[.03,0],[-.03,0],[0,.03],[0,-.03]].some(([i,j])=>!(Math.abs(top(X+i,Z+j)-Y)<.006)))continue;
      const A=V3(x+u*r,y,z+w*r),B=V3(X,Y+.01,Z);if(!room(F,[A.clone().lerp(B,.10).toArray(),A.clone().lerp(B,.94).toArray()],.013))continue;l.push({a,A,B});break}}
  let b=null,most=-9;for(const p of l)for(const q of l){const d=Math.abs((q.a-p.a+3*PI)%TAU-PI),s=-Math.abs(d-1.9)-.25*(Math.sin(p.a)+Math.sin(q.a))-.5*(Math.abs(p.B.y-q.B.y)>.05);if(d>1.2&&s>most){most=s;b=[p,q]}}
  if(!b)return null;for(const{a,A,B}of b){K.add(m.trim,pipe([[A.x,A.y,A.z],[B.x,B.y+.01,B.z]],.010,6));K.add(m.trim,put(chunk(.075,.010,.055,.002),0,0,0,0,-a),B.x,B.y-.005,B.z);for(const s of[.024,-.024])K.add(m.steel,cyl(.0075,.010,6),B.x+Math.cos(a)*s,B.y+.005,B.z+Math.sin(a)*s)}band(V,x,y,z,r,PI*.5);return y};

/* Like the smoke, this loads ahead of nearly everything, so it stays off the lines everybody else is changing. game.js says when it's all here */
Stack.hook=()=>{const R=RigView.prototype,{bolt,deck,motor}=R;
  // it goes on last, once everything it has to miss is there. bolt() is where the sim comes from. A body with a pipe of its own, that nobody's told about this one, keeps the one it's got
  R.bolt=function(){let sim;const{string}=this;if(this.flue_)this.string=function(q){sim=q;string.call(this,q)};bolt.call(this);if(!this.flue_)return;delete this.string;if(this.K&&(sim||this.riser_||!this.tail_))this.stack(this.flue_,sim)};
  // a flatbed's deck sits higher than the bed it took the place of, and this is the only one who says how high
  R.deck=function(...a){return this.deck_=deck.apply(this,a)};
  // where the motor stood, and how tall it was before it got squeezed to fit under the hood
  R.motor=function(y,z){const b=motor.call(this,y,z);let top=-9;for(const[,l]of this.K.b)for(const g of l){g.computeBoundingBox();top=Math.max(top,g.boundingBox.max.y)}this.cast_={y,z,top};return b};
  R.stack=stack};
// q: what the body told fit. sim: see Feel. A body that draws a pipe up past its roof anyway can set riser_ instead of drawing it: the pipe from inside the motor to the spot where it turns straight up, as a list of points. The rest of it goes on from there
function stack(q,sim){const{K,m,W,P,rx,rb}=this,E=this.o.engine,F=new Feel(this,sim),dirt={low:P.rock-.12,high:P.rock+Math.min(.72,this.tall*.42)},[roof,,back]=q.roof,M=m.exh,st=this.o.body.style,own=this.riser_,tub=!own&&st==='tub';
    // pipe that's been hot a while, and the shield, which hasn't
    m.flue??=weather(std('#84817c',.46,{metalness:.42}),{...dirt,hold:.6,fade:.2});m.guard??=weather(std('#a9adae',.38,{metalness:.40}),{...dirt,hold:.6,fade:.2});
    // t: where it leaves the motor. aft: the motor's behind you, under the bed or up through it
    const r=clamp(.022+.0019*Math.sqrt(E.torque||0),.036,.070)*(tub?.68:1),rf=clamp(r*.66,THIN,.034),top=roof+.19,lo=rb-.005,t=own||tub?null:tap(this,F),aft=t&&!this.pipe_,deck=!own&&!tub&&back>=q.tail[1]+.45;
    // pipe_[2]: how far back it is by the time it's running straight along the frame
    if(this.pipe_&&t)this.pipe_[2]=t.p.at(-1)[2]-.14;else if(!tub)this.pipe_=null;
    // where. A big truck gets a muffler as fat as your leg, if there's room for one
    const L=lanes(this,F,rf);let can=st==='cabover'&&deck?.112:0,s,at=null,by=null,up=null;for(;;){s=(can||r)+.013;const S={r,rf,s,L,tap:t};if(aft&&this.has('bed engine'))by=beside(this,F,q,S);if(deck&&!by){at=through(this,F,q,S);const g=at?.c<=.35?null:gap(this,F,q,S);if(g&&!(at?.c<=g.c))at=g}if(at||!can)break;can=0}
    const X=at?.X??rx-.125;if(!own&&!at&&!by&&!tub)up=corner(this,F,q,{s});K.deep=true;
    join(this,t);
    /* fat: which way it's going when it gets fatter (0 across, 2 along), where that starts and where it's done */const run=(c,fat=t&&this.pipe_&&[2,this.pipe_[2]+.05,this.pipe_[2]-.12])=>{const p=bent(c,.085);K.add(M,pipe(p,fat?p.map(v=>{const[k,a,b]=fat;return lerp(THIN,rf,a<b?smooth(a,b,v[k]):1-smooth(b,a,v[k]))}):rf,8))},cone=(x,y,z)=>K.add(M,cyl(rf,.06,12,r),x,y,z),
      // from the motor to z, along the inside of the frame. From a motor in the bed it might have to double back. With nothing to hook it up to it's only there for looks, so it stops right there with a plug in it
      feed=(z,y=lo)=>{if(this.pipe_)return[...t.p,[X,lo,this.pipe_[2]],[X,lo,z]];if(aft){const p=t.p.at(-1);return z>p[2]+.1?[...t.p,[X,y,Math.min(p[2]+.24,z-.01)],[X,y,z]]:[...t.p,[lerp(p[0],X,.5),lerp(p[1],y,.55),p[2]+.11],[X,y,p[2]-.06],[X,y,z]]}K.add(m.iron,put(cyl(rf+.005,.016,8),0,0,0,PI/2),X,y,z);return[[X,y,z]]},
      // what's around it on the way up: the shield, and inside that the muffler. On a short one it goes on past the roof
      wrap=(x,z,a,b,face)=>{b=Math.max(b,Math.min(a+.30,top-.03));if(can){const y0=a+.02,y1=b-.02;K.add(m.flue,cyl(r,.07,14,can),x,y0-.035,z);K.add(m.flue,cyl(can,y1-y0,14),x,(y0+y1)/2,z);K.add(m.flue,cyl(can,.07,14,r),x,y1+.035,z);a+=.05;b-=.05}guard(this,s,x,z,a,b,face)},
      // two straps, one low and one high. fl: the floor, if there's one to run legs down to
      hold=(x,z,a,b,ways,fl)=>{brace(this,F,x,a,z,s,ways);if(brace(this,F,x,b,z,s,ways)==null&&fl!=null)legs(this,F,x,lerp(q.belt,roof,.5),z,s,fl)},high=[.17,.12,.24,.30,.36].map(d=>roof-d);
    // the body's already got its own way from the motor to the foot of it
    if(own){const[x,y,z]=own.at(-1);run(own);cone(x,y+.025,z);upright(this,r,x,z,y+.05,top,0,-1);band(this,x,y+.07,z,r);wrap(x,z,y+.16,roof-.06,PI*.5);hold(x,z,[Math.max(q.belt-.01,y+.30)],high,[[0,1],[0,-1],[2,1],[2,-1]])}
    // straight up off the lid over the motor
    else if(tub){const[x,y,z]=this.pipe_||[-this.hw*.55,q.belt-.06,q.tail[1]+.36];flange(this,x,y,z,r);upright(this,r,x,z,y-.03,top,0,-1);guard(this,s,x,z,y+.12,roof-.06,PI*.5);hold(x,z,[],[roof,roof-.01,roof+.01],[[2,1]])}
    // off a motor that's out in the open
    else if(by){const{x,y,z}=by;run([...t.p,[x,y,z],[x,y+.12,z]]);cone(x,y+.145,z);upright(this,r,x,z,y+.17,top,0,-1);band(this,x,y+.19,z,r);wrap(x,z,y+.23,roof-.06,PI*.5);hold(x,z,[],high,[[0,1],[2,1],[2,-1],[0,-1]],y-.3)}
    // over the frame and up through a gap
    else if(at?.off){const{x,y,z}=at;run([...feed(z),[X,y,z],[x,y,z],[x,y+.12,z]]);cone(x,y+.145,z);upright(this,r,x,z,y+.17,top,0,-1);band(this,x,y+.19,z,r);wrap(x,z,y+.26,roof-.10,PI*.5);hold(x,z,[Math.max(q.belt-.01,y+.38)],high,[[2,1],[0,1],[0,-1]])}
    // up through a floor
    else if(at){const{x,y,z,yc}=at,up=this.pipe_&&rise(this,q,X,x,z,yc,at.sharp);run([...up?[...feed(up[0][2]),...up.slice(1)]:[...feed(z+(aft?0:.10),yc),[X,yc,z],[x,yc,z]],[x,y-.03,z]]);
      K.add(M,cyl(rf,.05,12,r),x,y-.075,z);flange(this,x,y,z,r);upright(this,r,x,z,y-.05,top,0,-1);wrap(x,z,y+.15,roof-.10,PI*.5);band(this,x,y+.075,z,r);hold(x,z,[Math.max(q.belt-.01,y+.30)],high,[[0,1],[2,1],[0,-1]],y)}
    // up the back corner
    else if(up){const{x,z,out:o}=up,y1=o.yb+.13;run([...this.pipe_?this.toAxle(...this.pipe_.slice(0,2),bent(feed(this.pipe_[2]-.03),.085)):feed(o.z+.14,o.ya),[X-.01,o.ya,o.z],[rx+.08,o.ya,o.z],[W-.12,o.yb,o.z],[x,o.yb,z],[x,y1,z]],[0,rx+.08,x-.05]);
      cone(x,y1+.028,z);upright(this,r,x,z,y1+.055,top,0,-1);band(this,x,y1+.075,z,r);guard(this,s,x,z,q.belt-.16,roof-.06,0);
      // under the glass and just under the roof. With no body there to strap it to, lower down, to the bumper or the frame
      const w=[[0,-1]],l=[];for(let y=y1+.16;y<q.belt-.12;y+=.04)l.push(y);const a=brace(this,F,x,[q.belt-.10,...l],z,s,w);if(brace(this,F,x,[roof-.13],z,s,w)==null&&a!=null)brace(this,F,x,l.filter(y=>y>a+.09),z,s,w)}
    K.deep=false}
}
