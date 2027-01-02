/* A plugged pipe, and what happens when you dig it out: the dirt comes out a shovel at a time, the water that was backed up behind it goes through, and it comes out the other side and runs off down the hill.
   The dirt is the same dirt tires dig in (Ruts, terrain.js), so the hole's really there, and it's still there when you come back. Only a job that has a plugged pipe in it makes any of this */
"use strict";
/* where one end of a pipe is. s: which side of the road. A creek hardly ever meets a road square on, so its pipe ends where the creek goes in under the dirt and not straight across from the other end.
   x, y and z are the middle of the last length of it, ux and uz which way it points, q how big around it is */
Country.prototype.pipeEnd=function(h,s){const K=ROADS[this.roads[h.r].kind],q=h.dry?.30:.42,nx=-h.uz*s,nz=h.ux*s;
  if(h.c&&this.creekNear(h.x,h.z)){const c=this.creeks[this.ce>>16],P=c.pts,i=this.ce&65535,a=P[i-1],b=P[i],way=(b.x-a.x)*nx+(b.z-a.z)*nz>0?1:-1;let x=h.x,z=h.z,k=way>0?i:i-1,gone=0;
    for(;gone<24&&P[k];){const p=P[k],l=Math.hypot(p.x-x,p.z-z);if(l<.4){k+=way;continue}const ux=(p.x-x)/l,uz=(p.z-z)/l;x+=ux*.4;z+=uz*.4;gone+=.4;const n=this.roadsAt(x,z);let d=1e9;for(let j=0;j<n;j++)d=Math.min(d,this.rq[j][0]-ROADS[this.rq[j][4].kind].w);if(d<1.7)continue;
      if(!this.creekNear(x,z))break;return{x,z,y:this.cy+.2,ux,uz,q,c,way,at:k}}}
  // on the uphill side there's a ditch and then a bank. It opens into the ditch, not inside the bank
  const o=K.w+(this.height(h.x+nx*(K.w+2.55),h.z+nz*(K.w+2.55))>h.h?.45:1.7),x=h.x+nx*o,z=h.z+nz*o;return{x,z,y:Math.min(h.h-.55,this.height(x,z)+q*.55),ux:nx,uz:nz,q}};

const Three_=T;
class Drain{
  static of(W,h){return W.drains?.find(d=>d.h===h)}
  // plug one up
  static plug(T,h){const W=T.w;if(!W.near||!W.ruts||this.of(W,h))return;const d=new Drain(T,h);if(!W.drains){W.drains=[];const was=W.level;/* only a place with a plugged pipe has to ask */W.level=function(x,z){let v=was.call(this,x,z);for(const d of this.drains)if(d.built&&Math.abs(x-d.cx)<d.far&&Math.abs(z-d.cz)<d.far)v=d.level(x,z,v);return v}}W.drains.push(d);return d}
  constructor(T,h){this.T=T;this.w=T.w;this.h=h;const W=T.w,A=W.pipeEnd(h,1),B=W.pipeEnd(h,-1);let up;if(A.c)up=A.way<0;else{const y=m=>{let v=0;for(const d of[2,4,6])v+=W.height(m.x+m.ux*d,m.z+m.uz*d);return v};up=y(A)>y(B)}
    this.in=up?A:B;this.out=up?B:A;for(const m of[A,B]){m.inv=m.y-m.q*.93;m.lx=m.x+m.ux*.86;m.lz=m.z+m.uz*.86}
    this.cx=(A.x+B.x)/2;this.cz=(A.z+B.z)/2;this.far=Math.hypot(A.x-B.x,A.z-B.z)/2+19;this.t=-1;this.k=0;this.built=false;this.path=[]}
  // the land as it was made, before anybody dug in it
  base(x,z){return this.w.near.at(x,z,Drain.o)}
  // how far out from the pipe's lip a spot is, and how far off to one side
  static nt(m,x,z){const a=x-m.lx,b=z-m.lz;return[a*m.ux+b*m.uz,a*m.uz-b*m.ux]}

  /* ---------- working out what goes where ---------- */
  build(){const W=this.w,M=this.in,O=this.out,wet=!!M.c,top=M.inv+M.q*1.86;this.built=true;
    // how high it's backed up. As high as the low side of whatever's holding it, and never over the road
    const R0=this.R0=wet?5:2.3,bx=this.bx=M.lx+M.ux*(wet?2.5:.6),bz=this.bz=M.lz+M.uz*(wet?2.5:.6);/* where the dirt gets thrown: how far out, and how far to each side */const hn=this.hn=wet?.9:.5,ht=this.ht=wet?2.05:2.5;
    if(wet){W.creekNear(M.lx,M.lz);this.low=W.cy;this.high=W.cy+.34}else{let rim=1e9;for(const t of[-2.6,-2,-1.3,0,1.3,2,2.6])rim=Math.min(rim,this.base(M.lx+M.ux*(Math.abs(t)>1.9?.3:-.9)+M.uz*t,M.lz+M.uz*(Math.abs(t)>1.9?.3:-.9)-M.ux*t));this.low=M.inv+.13;this.high=clamp(rim-.05,this.low+.25,this.h.h-.1)}
    this.trail_();const S=this.spots=[],seen=new Map(),spot=(i,j,a,b,when,heap)=>{const k=i*65536+j,o=seen.get(k);if(o){o.a+=a;o.b+=b;return}const e={i,j,a,b,when,heap};seen.set(k,e);S.push(e)};
    const r=wet?3.6:4.7,X=M.lx+M.ux*1.6,Z=M.lz+M.uz*1.6;
    for(let j=Math.ceil((Z-r)*8);j<=(Z+r)*8;j++)for(let i=Math.ceil((X-r)*8);i<=(X+r)*8;i++){const x=i/8,z=j/8,[n,t]=Drain.nt(M,x,z),g=this.base(x,z),rough=.05*(h_(i>>1,j>>1)-.5)+.03*(h_(i,j)-.5);let y0=g,y1=g;
      // where the water's sitting, if there wasn't a creek there already
      const fade=wet?1:(1-smooth(1.3,2.5,n))*(1-smooth(2.5,3.3,Math.abs(t)));if(!wet&&n>-.4){const bowl=this.high-.30+.42*(t/2)**2+1*Math.max(0,Math.abs(n-.6)-.5)+rough;if(bowl<g)y0=y1=g-(g-bowl)*fade}
      // silt and sticks, packed in front of the pipe. Where the water can't back up very high it can't bury the pipe either
      const silt=M.inv+((wet?top-.10:Math.min(top-.10,this.high-.20))-M.inv)*(1-smooth(.5,1.9,n))*(1-smooth(.75,1.7,Math.abs(t)))+rough;if(n>-.5&&silt>y0)y0=silt;
      // and what it looks like once somebody's been in there with a shovel
      const half=.46+.10*Math.max(0,n),cut=M.inv-.02+Math.max(0,-n-.05)*1.9+(wet?Math.max(0,n-2.5)*.55:Math.max(0,n-.9)*1.2)+Math.max(0,Math.abs(t)-half)*(.95+2*Math.abs(rough))+rough*.6;y1=Math.min(y0,g-(g-cut)*fade);if(n<-.75)y1=y0;/* the land under a hole only tucks down so far (TUCK, ruts.js) */y0=Math.max(y0,g-1.05);y1=Math.max(y1,g-1.05);
      // it all goes in a pile on each side
      let heap=0;for(const s of[1,-1]){const d=Math.hypot((n-hn)/1.05,(t-s*ht)/.72);if(d<1)heap=Math.max(heap,(1-d*d)*(.40+2*rough))}if(heap>0&&y1>g-.25)y1=Math.max(y1,g+heap);else heap=0;
      const a=g-y0,b=g-y1;if(Math.abs(a)<.004&&Math.abs(b)<.004)continue;const row=clamp(Math.floor((n+.5)/.62),0,4);spot(i,j,a,b,(row*2+(t>0?1:0))/10,heap>0)}
    // a little gully for it to run down, where there wasn't a creek, or where the road's spilled over the start of one
    for(const p of this.path)if(!O.c||p.own)for(let j=Math.ceil((p.z-.75)*8);j<=(p.z+.75)*8;j++)for(let i=Math.ceil((p.x-.75)*8);i<=(p.x+.75)*8;i++){const x=i/8,z=j/8,d=Math.hypot(x-p.x,z-p.z);if(d>.75)continue;const g=this.base(x,z),c=(g-(p.y-(O.c?.2:.15)+.30*(d/.5)**2+.04*(h_(i,j)-.5)))*p.k;if(c<.006)continue;const k=i*65536+j,o=seen.get(k);if(!o)spot(i,j,c,c,0,false);else if(!o.when&&o.a===o.b&&c>o.a)o.a=o.b=c}
    // already the way it ought to be, if you're coming back to it
    const want=this.t>=0?'b':'a',R=W.ruts;let off=0,all=0;for(const e of S){const c=e[want];if(Math.abs(c)>.05){all+=Math.abs(c);off+=Math.abs(R.at(e.i,e.j)-c)}}if(off>all*.6)this.shape(this.t>=0?1:0);this.k=this.t>=0?1:0;
    this.draw_()}
  /* where it goes when it comes out. In a creek, that's the creek. Out of a dry pipe it finds its own way downhill. x, z, the top of the water, how far along, how wide, and how much of it there is by then */
  trail_(){const W=this.w,O=this.out,L=this.path=[],add=(x,z,y,s,w,k)=>L.push({x,z,y,s,w,k});if(O.c){const P=O.c.pts;let x=O.lx,z=O.lz,k=O.at,s=0;add(x,z,0,0,0,1);while(s<16&&P[k]){const p=P[k],l=Math.hypot(p.x-x,p.z-z);if(l<.4){k++;continue}x+=(p.x-x)/l*.4;z+=(p.z-z)/l*.4;s+=.4;add(x,z,0,s,0,1-smooth(9,16,s))}for(const p of L)if(W.creekNear(p.x,p.z)){p.y=W.cy;p.w=W.cw+1.2}let last=3;L.forEach((p,i)=>{if(this.base(p.x,p.z)>p.y-.15&&p.s<9)last=Math.max(last,i)});L.forEach((p,i)=>{p.own=i<=last+1});this.join=L[Math.min(L.length-1,last+3)].s;return}
    let x=O.lx,z=O.lz,ux=O.ux,uz=O.uz,y=O.inv+.13,s=0;add(x,z,y,0,.34,1);for(;s<15;){const e=.6,gx=(this.base(x+e,z)-this.base(x-e,z))/(2*e),gz=(this.base(x,z+e)-this.base(x,z-e))/(2*e),turn=s<1.2?0:3;ux-=gx*turn*.35;uz-=gz*turn*.35;const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;x+=ux*.35;z+=uz*.35;s+=.35;const g=this.base(x,z);y=Math.min(y-.006,Math.max(g-.07,y-.16));if(g-y>.6||s>1.5&&W.bare(x,z)||W.creekNear(x,z)&&W.cd<W.cw+.2)break;add(x,z,y,s,.34+.014*s,1)}for(const p of L)p.k=1-smooth(s-3.5,s,p.s)}
  // is the truck sitting on this?
  under(x,z){const S=App.sim;if(!S||S.world!==this.w)return false;for(const s of S.cart?[S,S.cart]:[S]){const c=s.ch,R=c.R,a=x-c.x[0],b=z-c.x[2],l=Math.hypot(R[2],R[8])||1,f=(a*R[2]+b*R[8])/l,t=(a*R[8]-b*R[2])/l;if(f<s.P.nose+.3&&f>-s.P.tail-.3&&Math.abs(t)<s.P.half+.35)return true}return false}
  // the ground, this much of the way from plugged to dug. Every spot goes down in two bites, one after the other, starting at the pipe. The last ones let the water in
  shape(k){const R=this.w.ruts;for(const e of this.spots){if(this.under(e.i/8,e.j/8))continue;let f=0;if(k>=1)f=1;else if(k>0)f=e.heap?smooth(.04+.5*h_(e.j,e.i),.5+.45*h_(e.j,e.i),k):.5*smooth(0,.07,k-e.when*.46)+.5*smooth(0,.07,k-.47-e.when*.46);const c=lerp(e.a,e.b,f);if(Math.abs(R.at(e.i,e.j)-c)>.002)R.put(e.i,e.j,c)}/* packed down with the back of a shovel, so it stays where it's put */R.still();R.v++}

  /* ---------- digging ---------- */
  // k: how far along, 0 to 1. One shovelful after another
  dig(k){if(!this.built)return;this.k=k;this.shape(k);const n=Math.floor(k*20);if(n===this.bite||k>=1)return;this.bite=n;const T=this.T,M=this.in,b=n%10,out=-.2+Math.floor(b/2)*.62,side=b&1?.28:-.28,s=n&1?1:-1,at=(a,t)=>[M.lx+M.ux*a+M.uz*t,M.lz+M.uz*a-M.ux*t],[x,z]=at(out,side),y=this.w.ground(x,z)+.15,H=T.hue_(DIRT),rnd=Math.random;
    for(let i=0;i<11&&T.C.length<150;i++){const[X,Z]=at(this.hn+(rnd()-.5)*1.1,s*(this.ht+(rnd()-.5)*.8)),l=.62+.2*rnd();T.C.push({x:x+(rnd()-.5)*.25,y:y+rnd()*.15,z:z+(rnd()-.5)*.25,vx:(X-x)/l,vz:(Z-z)/l,vy:4.9*l+.1,s:.05+.11*rnd()*rnd(),t:0,l:1.5+.5*rnd(),r:rnd()*6,k:H.bits[rnd()*H.bits.length|0]})}
    Sound.play('dig'+(1+Math.floor(rnd()*3)),{vol:n%2?.45:.8,rate:.92+rnd()*.16})}
  // it lets go. now: it did that a while ago
  open(now){this.t=now?1e3:0;this.k=1;if(!this.built)return;this.shape(1);if(!now){Sound.play('splash',{vol:.55,rate:.8});this.T.at=null}this.fill()}

  /* ---------- the water ---------- */
  // how high it's standing behind the pipe
  get pool(){return this.t<0?this.high:this.low+(this.high-this.low)*Math.exp(-this.t/2.1)}
  // how much has got this far down the other side. 1 is all of it
  run(s){return this.t<0?0:clamp((this.t-.55-s/2.7)*1.9,0,1)}
  surge(s){const a=this.t-.55-s/2.7;return this.t<0||a<0||a>20?0:.09*Math.exp(-a/2.6)*Math.min(1,a*3)}
  top(x,z){const d=Math.hypot(x-this.bx,z-this.bz);return this.pool-Math.max(0,d-this.R0)*.35}
  near(x,z){let b=null,d=1e9;for(const p of this.path){const e=(p.x-x)**2+(p.z-z)**2;if(e<d){d=e;b=p}}return b&&d<(b.w+.35)**2?b:null}
  // what W.level says around here. v: what it would have said
  level(x,z,v){if(Math.hypot(x-this.bx,z-this.bz)<this.R0+1.4&&Drain.nt(this.in,x,z)[0]>-.5){const y=this.top(x,z);if(y>v&&(!this.in.c||this.t<9))v=y}const p=this.near(x,z);if(!p)return v;const f=this.run(p.s);if(this.out.c)return v>-1e8&&f<1?v-.4*(1-f)*p.k:v;return f>.05&&p.k>.2?Math.max(v,p.y+this.surge(p.s)):v}

  /* ---------- drawing it ---------- */
  draw_(){const T=this.T,M=this.in,O=this.out,wet=!!M.c,half=this.R0+1.3,q=wet?.45:.3,n=Math.ceil(half*2/q),L=this.at=[],I=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const e=i&&j&&i<n&&j<n?q*.4:0,x=this.bx-half+i*q+(h2(i,j,1)-.5)*e,z=this.bz-half+j*q+(h2(i,j,2)-.5)*e;L.push({x,z,n:Drain.nt(M,x,z)});if(i&&j){const c=i+j*(n+1),b=c-1,d=c-n-1,a=d-1;(i+j)&1?I.push(a,b,d,d,b,c):I.push(a,b,c,a,c,d)}}this.pond=I.length;
    // the corners of the real creek that are downstream of it, and where they go when it's running
    this.brook=[];if(O.c||wet)for(const m of T.brooks||[]){const b=m.geometry.boundingSphere;if(Math.min(Math.hypot(b.center.x-O.x,b.center.z-O.z),Math.hypot(b.center.x-M.x,b.center.z-M.z))>b.radius+18)continue;const P=m.geometry.attributes.position.array,D=m.geometry.attributes.deep.array,l=[];for(let i=0;O.c&&i<D.length;i++){const x=P[i*3],z=P[i*3+2];if(Math.abs(x-O.x)>18||Math.abs(z-O.z)>18)continue;let b=null,d=36;for(const p of this.path){const e=(p.x-x)**2+(p.z-z)**2;if(e<d){d=e;b=p}}if(b&&Drain.nt(O,x,z)[0]>-3)l.push([i,P[i*3+1],D[i],b.s,b.k])}for(let i=0;wet&&i<D.length;i++){/* and the ones with the pond standing on top of them */const x=P[i*3],z=P[i*3+2],y=P[i*3+1];if(Math.hypot(x-this.bx,z-this.bz)<this.R0+2&&Drain.nt(M,x,z)[0]>-1.5&&this.high-Math.max(0,Math.hypot(x-this.bx,z-this.bz)-this.R0)*.35>y+.03)l.push([i,y,D[i],-1,1])}l.sort((a,b)=>a[0]-b[0]);if(l.length)this.brook.push([m.geometry,P,D,l])}
    // the real creek starts showing wherever its first corners are that have water over them
    if(O.c){let s=9;for(const b of this.brook)for(const[,,e,f]of b[3])if(f>=this.join-.8&&e>.1)s=Math.min(s,f);this.join=s+.8}
    // from back inside the pipe, out over the lip and away. In a creek it only has to get as far as the creek
    const rows=[],iy=O.inv+.16;for(const s of[-.6,-.25])rows.push({x:O.lx+O.ux*s,z:O.lz+O.uz*s,y:iy,s,w:O.q*.62,k:1});for(const p of this.path){if(O.c&&p.s>this.join)break;rows.push(O.c?{...p,y:p.y+.03,w:lerp(O.q*.62,.95,Math.min(1,p.s/2.5)),k:1-smooth(this.join-.9,this.join,p.s)}:{...p,w:p.s<.9?lerp(O.q*.62,p.w,p.s/.9):p.w})}
    rows.forEach((p,r)=>{const a=rows[Math.max(0,r-1)],b=rows[Math.min(rows.length-1,r+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l;for(let i=-2;i<=2;i++){const o=i/2*(p.w+(p.s>.5?.12:0));L.push({x:p.x-uz*o,z:p.z+ux*o,o,p});if(r&&i<2){const c=L.length-1,d=c-5;I.push(d,d+1,c,c,d+1,c+1)}}});
    // the right way up, whichever way it was laid
    for(let k=0;k<I.length;k+=3){const a=L[I[k]],b=L[I[k+1]],c=L[I[k+2]];if((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)<0){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}}
    const g=this.geo=new Three_.BufferGeometry(),N=L.length,put=(k,s)=>{const a=new Three_.BufferAttribute(new Float32Array(N*s),s);a.setUsage(Three_.DynamicDrawUsage);g.setAttribute(k,a);return a.array};this.p=put('position',3);this.d=put('deep',1);put('swell',3);this.r=put('run',4);L.forEach((v,i)=>{this.p[i*3]=v.x;this.p[i*3+2]=v.z});g.setIndex(I);g.boundingSphere=new Three_.Sphere(V3(this.cx,M.y,this.cz),this.far+4);
    const o=this.mesh=new Three_.Mesh(g,T.wmat);o.receiveShadow=true;o.renderOrder=2;o.matrixAutoUpdate=false;T.scene.add(o);
    // what washed down and got stuck: a few branches across the front of it
    const wood=[];const bark=lin(X(HUE.umber,HUE.taupe,.35));for(let i=0;i<9;i++){const l=.5+.75*h2(i,3),w=withColor(pipe([[0,0,-l/2],[.05*(h2(i,9)-.5),.03,0],[0,0,l/2]],.010+.013*h2(i,4),5),(x,y,z,j)=>scalec(bark,.6+.6*h2(i,j)));w.applyMatrix4(new Three_.Matrix4().makeRotationFromEuler(new Three_.Euler((h2(i,5)-.5)*.5,PI/2+(h2(i,6)-.5)*1.5,0,'YXZ')).setPosition((h2(i,7)-.5)*.9,.03*i,(h2(i,8)-.5)*.7));wood.push(w)}
    const s=this.sticks=new Three_.Mesh(Three_.mergeGeometries(wood),T.propMat??=matte('#ffffff',{vertexColors:true,side:Three_.DoubleSide,envMapIntensity:.5}));s.castShadow=s.receiveShadow=true;T.scene.add(s);for(const w of wood)w.dispose();this.fill();this.toss()}
  // the sticks come out first, in one armful
  toss(){const M=this.in,f=this.t>=0?1:smooth(.04,.16,this.k),n=lerp(.45,this.hn+.2,f),t=(this.ht+.2)*f*(this.side||1),x=M.lx+M.ux*n+M.uz*t,z=M.lz+M.uz*n-M.ux*t;this.sticks.position.set(x,this.w.ground(x,z)+.04+1.1*Math.sin(f*PI),z);this.sticks.rotation.y=Math.atan2(M.ux,M.uz)+1.2*f*(this.side||1)}
  // put every corner where the water is right now
  fill(){const{p,d,r}=this,W=this.w,wet=!!this.in.c,L=this.at,on=this.t>=0,y0=this.pool,thin=wet&&on?smooth(0,.16,y0-this.low):1;
    for(let i=0;i<L.length;i++){const v=L[i],g=W.ground(v.x,v.z);let y,e,a=0,b=0,c=0,s=1;if(v.p){const q=v.p,f=this.run(q.s);y=q.y+this.surge(q.s)-.4*(1-f);e=(q.s<.2?.16:Math.max(y-g,Math.abs(v.o)>q.w*.9?-.05:.02))*f*q.k-(f<=0||q.k<=0?.1:0);a=q.s/1.5;b=v.o;c=1.5*f;s=.12}
      else{y=this.top(v.x,v.z);e=(y-g)*thin-(thin<=0?.1:0);if(v.n[0]<-.9)e=-.3;if(on){a=-v.n[0]/1.1;b=v.n[1];c=1.1*(1-smooth(1.5,4,v.n[0]))*(1-smooth(.6,1.4,Math.abs(v.n[1])));s=.35}}
      p[i*3+1]=y;d[i]=e;r[i*4]=a;r[i*4+1]=b;r[i*4+2]=c;r[i*4+3]=s}
    for(const k of['position','deep','run'])this.geo.attributes[k].needsUpdate=true;
    for(const[G,P,D,l]of this.brook){for(const[i,y,e,s,k]of l){const o=s<0?.6*thin:.4*(1-this.run(s))*k-this.surge(s)*k;P[i*3+1]=y-o;D[i]=e-o}const a=l[0][0],n=l[l.length-1][0]-a+1;touch(G.attributes.position,a*3,n*3);touch(G.attributes.deep,a,n)}
    // a wake remembers how high the water was
    const K=this.T.wake;if(K)K.rose=NaN}
  tick(dt){const x=this.T.mid||App.sim.ch.x,W=this.w,M=this.in,d=Math.hypot(x[0]-this.cx,x[2]-this.cz);if(this.mesh)this.mesh.visible=this.sticks.visible=d<90;if(!this.built){if(d<62&&!W.job&&W.near.has(this.cx-this.far,this.cz-this.far)&&W.near.has(this.cx+this.far,this.cz+this.far))this.build();return}
    if(this.k>0&&this.k<1){this.toss();this.fill()}else if(this.k===1&&!this.set){this.set=true;this.toss()}
    if(this.t<0||this.t>24)return;this.t+=dt;this.fill();if(this.t>24)this.t=1e3;this.spit(dt)}
  // what gets thrown up where it comes out, and by the front of it on its way down
  spit(dt){const T=this.T,O=this.out,a=this.t-.55,rnd=Math.random;if(a<0||a>7)return;const c=[214,236,244],hard=Math.exp(-a/3),go=(x,y,z,v)=>{if(T.C.length<170)T.C.push({x:x+(rnd()-.5)*.4,y,z:z+(rnd()-.5)*.4,vx:O.ux*v+(rnd()-.5)*.9,vy:.5+1.3*rnd()*hard,vz:O.uz*v+(rnd()-.5)*.9,s:.025+.05*rnd(),t:0,l:.7,c,r:rnd()*6})};this.owe=(this.owe||0)+dt*46*hard;
    for(;this.owe>1;this.owe--){go(O.lx+O.ux*.25,O.inv+.22,O.lz+O.uz*.25,1.2);const p=this.path[Math.min(this.path.length-1,Math.floor(a*2.7/(this.path[1]?.s||.4)))];if(p&&p.k>.3&&rnd()<.6)go(p.x,p.y+.08,p.z,.7)}}

  /* ---------- watching it ----------
     The camera comes down off the truck for it: the front of the pipe while you dig, then the other end when the water gets there */
  watch(){let w=App.peek={d:this,out:false,t:0};w.p=this.stand(this.in,this.in.c?1.0:.5);this.side=w.p.k>0?-1:1;w.q=this.stand(this.out,1.5);const quit=()=>{if(w&&performance.now()-w.t0>500&&w.out)this.look()};w.t0=performance.now();$('hud').classList.add('peek');w.off=()=>{$('hud').classList.remove('peek');removeEventListener('pointerdown',quit,true);removeEventListener('keydown',quit,true)};addEventListener('pointerdown',quit,true);addEventListener('keydown',quit,true)}
  look(){if(App.peek?.d===this){App.peek.off();App.peek=null;App.C.tx=null;App.C.arm.on=false}}
  // somewhere to watch from: nothing in the way, not down in a hole, and not in the truck
  stand(m,out){const W=this.w,ditch=m===this.in&&!m.c,x=m.lx+m.ux*out,z=m.lz+m.uz*out,y=Math.max(m.y,W.ground(x,z))+.05,far=innerWidth<innerHeight?7.6:5.6,a0=Math.atan2(m.ux,m.uz),wood=W.treesNear(x,z,12).filter(t=>!t.down&&t.h>1);let b=null;
    for(const r of[far,far*.78])for(const k of[.55,-.55,.85,-.85,.25,-.25,1.2,-1.2,1.6,-1.6])for(const e of[.42,.62,.85]){const a=a0+k,c=[x+Math.sin(a)*Math.cos(e)*r,y+Math.sin(e)*r,z+Math.cos(a)*Math.cos(e)*r];let s=Math.abs(Math.abs(k)-(ditch?1.2:.6))*.5+Math.abs(e-(ditch?.68:.42))*1.5+(far-r)*.3;for(let i=3;i<=11;i++){const u=i/10,X=lerp(x,c[0],u),Y=lerp(y,c[1],u),Z=lerp(z,c[2],u);if(W.ground(X,Z)>Y-.25)s+=3;if(this.under(X,Z)&&Y<W.ground(X,Z)+2.4)s+=4;/* a fir's as wide as a third of how tall it is, down low */for(const t of wood){const q=t.h*.24*(1-clamp((Y-t.y)/t.h,0,1))+.5,d=Math.hypot(t.x-X,t.z-Z);if(d<q)s+=1+2*(1-d/q)}}if(!b||s<b.s)b={s,k,c,at:[x,y,z]}}return b}
  see(cam,W2,H2,dt){const w=App.peek,o=w.out?w.q:w.p;w.t+=dt;if(this.t>.35&&!w.out){w.out=true;w.t=0}if(w.out&&this.t>6||!this.T.w.drains||App.sim&&Math.hypot(App.sim.ch.v[0],App.sim.ch.v[2])>.6){this.look();return false}const k=1-.02*Math.min(6,w.t),a=.05*Math.min(6,w.t),dx=(o.c[0]-o.at[0])*k,dz=(o.c[2]-o.at[2])*k;cam.up.set(0,1,0);cam.position.set(o.at[0]+dx*Math.cos(a)+dz*Math.sin(a),o.at[1]+(o.c[1]-o.at[1])*k,o.at[2]+dz*Math.cos(a)-dx*Math.sin(a));const g=this.w.ground(cam.position.x,cam.position.z)+.4;if(cam.position.y<g)cam.position.y=g;cam.lookAt(o.at[0],o.at[1]+(W2>H2?.5:0),o.at[2]);cam.fov=W2<H2?50:41;cam.near=.2;cam.aspect=W2/H2;cam.clearViewOffset();cam.updateProjectionMatrix();this.T.see(cam,o.at,-1);return true}
}
Drain.o={gx:0,gz:0};

