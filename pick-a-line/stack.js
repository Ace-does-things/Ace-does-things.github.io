/* The stack: exhaust that goes up past the roof instead of out the back.
   It's one pipe, from the motor to the tip. Under the truck it's as fat as the truck's own. Where it turns up it gets fatter, comes through the floor of the bed, and gets a heat shield, clamps, and something to hold on to.
   No body has to say where it goes. This feels around for a clear spot behind the cab. A wagon hasn't got one, and neither has a bed with a lid or a camper on it, so there it goes up the outside of the back corner, behind the tire.
   Wherever the tip ends up is where the smoke comes out (tail_, see smoke.js). Builds on RigView, same rules: x to the left, y up from the middle of the weight, z forward. */
"use strict";
{
/* Feeling around in what's been drawn so far. A box is [x, y, z, x, y, z], low corner first */
class Feel{
  constructor(V){const{m,P,o,den}=V,l=this.l=[],odds=this.odds=[],add=(p,to,M)=>{const b=[9,9,9,-9,-9,-9];for(let i=0;i<p.length;i++){const k=i%3,v=p[i];if(v<b[k])b[k]=v;if(v>b[k+3])b[k+3]=v}to.push({p,b,M})},box=(x,y,z,w,h,d)=>add(chunk(w,h,d,.001).translate(x,y,z).attributes.position.array,l);
    this.P=P;this.weak=new Set([m.glass,m.tint,m.lamp,m.led,m.tail,m.amber,m.canvas,m.seat]);for(const k of[V.K,V.inK])for(const[M,gs]of k.b)for(const g of gs)add(g.attributes.position.array,l,M);
    // seats, campers, springs and spares get put in later, but this has to know about them now. What's only along for the ride is kept apart, so a load can't talk a stack into going somewhere else
    if(den?.seat){const{z,y,n}=den.seat,x=V.sx??V.W*.44;for(const e of n===1?[0]:[x,-x])box(e,y+.34,z-.07,.50,.84,.64)}for(const r of den?.rears||[])box(0,r.y+.30,r.z-.05,r.w,.70,.56);
    for(const e of o.extras||[]){const[w,h,d]=e.size.map(v=>v*IN);add(put(chunk(w,h,d,.001),-e.at[0]*IN,e.at[1]*IN-P.hs,P.xs-e.at[2]*IN,e.turn[0]*DEG,-e.turn[1]*DEG,-e.turn[2]*DEG).attributes.position.array,w*h*d>1.3?l:odds)}
    for(const a of P.axles)if(a.susp.type.startsWith('leaf')||a.susp.drawn?.leaf){const L=a.susp.drawn?.leaf,x=L?.x??a.susp.perch,y=a.y+.13,s=a.z>0?1:-1,out=L?L.h:Math.min(.62,Math.max(.34,s>0?V.rz[1]-.045-a.z:a.z-V.rz[0]-.045)),e=a.z+s*out;for(const k of[x,-x]){box(k,y,(a.z+e)/2,.10,.07,out);box(k,y+.05,e+s*.01,.14,.20,.13)}}
    for(const c of V.body.children)if(c.isGroup){const b=new T.Box3().setFromObject(c);if(!b.isEmpty())box(...b.getCenter(V3()),...b.getSize(V3()))}}
  // how much of a box is taken up: the smallest box that fits everything in it, or nothing if it's empty. odds: count the load too. firm: only what you could bolt something to
  in(a,odds=1,firm=0){const r=[9,9,9,-9,-9,-9];for(const l of odds?[this.l,this.odds]:[this.l])for(const{p,b,M}of l){if(b[0]>a[3]||b[3]<a[0]||b[1]>a[4]||b[4]<a[1]||b[2]>a[5]||b[5]<a[2]||firm&&this.weak.has(M))continue;
      for(let i=0;i<p.length;i+=9){let q=0;for(let k=0;k<3&&!q;k++){const u=p[i+k],v=p[i+3+k],w=p[i+6+k];if(u<a[k]&&v<a[k]&&w<a[k]||u>a[k+3]&&v>a[k+3]&&w>a[k+3])q=1}if(q)continue;
        q=[[p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]]];for(let k=0;k<6&&q.length;k++){const c=k%3,s=k>2?-1:1,L=a[k],n=[];for(let j=0;j<q.length;j++){const A=q[j],B=q[(j+1)%q.length],u=(A[c]-L)*s,v=(B[c]-L)*s;if(u>=0)n.push(A);if(u>=0!==v>=0)n.push(mid3(A,B,u/(u-v)))}q=n}
        for(const v of q)for(let k=0;k<3;k++){if(v[k]<r[k])r[k]=v[k];if(v[k]>r[k+3])r[k+3]=v[k]}}}return r[0]>r[3]?null:r}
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
const guard=(V,s,x,z,y0,y1,a)=>{const{K,m}=V,n=8,w=TAU/12,h=y1-y0;if(h<.2)return;const at=(i,y,q)=>{const t=a+(i-n/2)*w;return[x+Math.cos(t)*q,y,z-Math.sin(t)*q]};K.add(m.guard,sheet([[y0,s+.005],[y0+.016,s],[y1-.016,s],[y1,s+.005]].map(([y,q])=>Array.from({length:n+1},(_,i)=>at(i,y,q)))));
  const rows=Math.floor((h-.10)/.075),step=(h-.10)/rows,f=s*Math.cos(w/2)+.0016,half=s*Math.sin(w/2)*.52,o=[];for(let i=0;i<n;i++){const t=a+(i+.5-n/2)*w,c=Math.cos(t),q=-Math.sin(t);for(let j=0;j<rows-i%2;j++){const y=y0+.05+(j+.5+(i%2)*.5)*step,k=step*.31,v=(e,u)=>[x+c*f-q*half*e,y+k*u,z+q*f+c*half*e];o.push(...v(-1,-1),...v(1,-1),...v(1,1),...v(-1,-1),...v(1,1),...v(-1,1))}}K.add(m.black,tri3(o));
  for(const y of[y0+.030,y1-.030])band(V,x,y,z,s,a,.014)};
// where it comes through a floor: a plate with four bolts in it, and a rubber boot up against the pipe
const flange=(V,x,y,z,r)=>{const{K,m}=V,w=r*2+.085;K.add(m.trim,chunk(w,.010,w,.002),x,y+.004,z);K.add(m.black,cyl(r+.022,.034,12,r+.004),x,y+.025,z);for(const a of[1,-1])for(const b of[1,-1])K.add(m.steel,cyl(.0085,.009,6),x+a*(w/2-.017),y+.013,z+b*(w/2-.017))};

/* ---------- where it goes ---------- */
// how fat the pipe under the truck was to start with
const THIN=.026;
// a height where a pipe r thick can get across from x0 to x1 at z without going through anything or touching a tire. ys: the ones worth trying, best first
const across=(F,x0,x1,z,r,ys)=>ys.find(y=>!F.in([Math.min(x0,x1)-r,y-r-.004,z-r-.004,Math.max(x0,x1)+r,y+r+.004,z+r+.004],0)&&!F.tire(Math.min(x0,x1),Math.max(x0,x1),y,z,r));
// the same for getting over the frame: right on top of the rail and up from there, or if there's no room, right under it and down from there
const past=(V,z,r,top,low)=>{const{h,up}=railOf(V),e=[-r-.01,0,r+.01].map(d=>V.ry(clamp(z+d,...V.rz))+up),a=Math.max(...e)+h/2+r+.011,b=Math.min(...e)-h/2-r-.011,l=[];for(let y=a;y<top-r-.004;y+=.012)l.push(y);const n=l.length;for(let y=b;y>low;y-=.012)l.push(y);l.over=n;return l};
/* A spot behind the cab where a pipe can come up with nothing over it and no tire under it. Tries every one, the best ones first, and stops once nothing further off could beat what it's got */
const through=(V,F,q,{r,rf})=>{const{W,rx,P}=V,[roof,,back]=q.roof,g=r+.030,top=roof+.40,rail=railOf(V),X=rx-.125,L=[];for(let z=back-.10;z>Math.max(q.tail[1]+.16,back-1.2);z-=.03)for(let x=W-.07;x>.2;x-=.03)L.push([Math.abs(x-W*.74)*1.1+Math.abs(back-.31-z),x,z]);L.sort((a,b)=>a[0]-b[0]);
  let best=null,least=9;for(const odds of[1,0]){for(const[c,x,z]of L){if(c>=least)break;const f=F.in([x-.02,P.belly,z-.02,x+.02,top,z+.02],0,1);if(!f)continue;const y=f[4];if(y>(q.bed!=null?q.bed+.07:roof-.50)||F.in([x-g,y+.03,z-g,x+g,top,z+g],odds))continue;
      // flat all the way around, and not somewhere the frame is right underneath
      if([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>{const X=x+u*r*.85,Z=z+v*r*.85,h=F.in([X-.006,y-.06,Z-.006,X+.006,y+.03,Z+.006],odds);return!h})||Math.abs(x-rx)<.034+r&&y<V.ry(z)+rail.up+rail.h/2+.10)continue;
      const ys=past(V,z,rf,y-.04,P.belly-.10),yc=across(F,X,x,z,rf,ys);if(yc==null||F.tire(x,x,yc,z,r))continue;const n=c+(ys.indexOf(yc)<ys.over?0:.25);if(n<least){least=n;best={x,y,z,yc}}}if(best)return best}return null};

/* Up the outside of the back corner, for anything with a roof all the way to its tail. The pipe comes over the axle, gets out from under the truck behind the tire, and turns up.
   Only where there's a gap to do it in: past the tire, ahead of the bumper, clear of the springs, and under the edge of the body. Where there's no gap it goes under the bumper */
const corner=(V,F,q,{s})=>{const{W,rx,P,zT}=V,rail=railOf(V),[roof]=q.roof,tz=q.tail[1],rf=THIN,X=rx-.135,mid=rx+.08,top=roof+.40,low=P.belly-.12,Y=[];for(let y=V.yr+.30;y>low;y-=.007)Y.push(y);
  const outs=[];for(let z=tz+.36;z>zT-.02;z-=.02){const yb=across(F,mid,W+.05,z,rf,z>tz+.03?Y:Y.filter(y=>y<V.yr+.06));if(yb==null)continue;const h=F.in([X-rf,V.ry(clamp(z,...V.rz))+rail.up+rail.h/2+.004,z-rf,mid,roof,z+rf],0),ya=across(F,X,mid,z,rf,past(V,z,rf,h?h[1]:roof,low));if(ya!=null)outs.push({z,ya,yb,c:Math.max(0,V.yr+.12-yb)*1.2+Math.abs(ya-yb)*.35})}
  let best=null,least=9;for(let z=tz+.40;z>tz-.13;z-=.02)for(const o of outs){const c0=Math.abs(z-tz-.16)*.8+Math.abs(o.z-z)*.6+o.c;if(c0>=least)continue;const k=F.in([W*.5,o.yb,z-s-.012,W+1.2,top,z+s+.012]),x=Math.max(W,k?k[3]:0)+s+.018,c=c0+(x-W)*1.6;if(c>=least||F.tire(x,x,o.yb,z,s))continue;least=c;best={x,z,out:o}}return best};
/* Right beside a motor that's out in the open: a bed, or the back of a sand rail. As close as it can stand and still go straight up between the bars */
const beside=(V,F,q,{r,rf})=>{const{x1,top,z0,z1}=V.block,up=q.roof[0]+.40,y=lerp(V.rb,top,.62);let best=null,least=9;for(let x=x1+rf+.03;x<x1+.36;x+=.02)for(let z=z1-.10;z>z0;z-=.02){const c=(x-x1)*2+Math.abs(z-lerp(z0,z1,.4));if(c>=least||F.in([x-r-.012,y-.05,z-r-.012,x+r+.012,up,z+r+.012],0))continue;least=c;best={x,y,z}}return best};
/* Something to hold on to. Looks straight out from the pipe for anything you could put a bolt in, and runs a strap to whatever's closest. ys: the heights worth trying, best first. ways: which directions, as [0 for across or 2 for along, plus or minus]. r: how fat the thing it's clamped around is */
const brace=(V,F,x,ys,z,r,ways,reach=.42)=>{const{K,m}=V;for(const y of ys){const c=[x,y,z];let b=null;for(const[a,s]of ways)for(const off of[0,.04,-.04,.08,-.08,.12,-.12,.16,-.16]){const o=a?0:2,lo=[x-.012,y-.012,z-.012],hi=[x+.012,y+.012,z+.012];lo[o]+=off;hi[o]+=off;if(s>0){lo[a]=c[a]+r;hi[a]=c[a]+reach}else{hi[a]=c[a]-r;lo[a]=c[a]-reach}const h=F.in([...lo,...hi],0,1);if(!h)continue;const at=s>0?h[a]:h[a+3],d=Math.abs(at-c[a])+Math.abs(off)*1.3;if(!b||d<b.d)b={d,a,s,at,off}}
    if(!b)continue;const p=[x,y,z],e=[x,y,z],o=b.a?0:2;e[b.a]=b.at-b.s*.006;e[o]+=b.off;const L=Math.hypot(e[0]-x,e[2]-z)||1;for(const k of[0,2])p[k]+=(e[k]-c[k])/L*r*.96;K.add(m.trim,bar(p,e,.034,.012));K.add(m.trim,b.a?chunk(.060,.075,.012,.002):chunk(.012,.075,.060,.002),...e);const f=b.at-b.s*.015;for(const v of[.024,-.024])K.add(m.steel,put(cyl(.0075,.010,6),0,0,0,b.a?PI/2:0,0,b.a?0:PI/2),b.a?e[0]:f,y+v,b.a?f:e[2]);
    band(V,x,y,z,r,b.a?(b.s>0?-.6:.6):(b.s>0?PI+.8:.8));return y}return null};

Object.assign(RigView.prototype,{
  stack(q){const{K,m,W,P,rx,rb,block:B}=this,E=this.o.engine,F=new Feel(this),dirt={low:P.rock-.12,high:P.rock+Math.min(.72,this.tall*.42)},[roof,,back]=q.roof,M=m.exh,st=this.o.body.style;
    // pipe that's been hot a while, and the shield, which hasn't
    m.flue??=weather(std('#84817c',.46,{metalness:.42}),{...dirt,hold:.6,fade:.2});m.guard??=weather(std('#a9adae',.38,{metalness:.40}),{...dirt,hold:.6,fade:.2});
    // aft: the motor's behind you, under the bed or up through it. open: you can walk up and touch it
    const r=clamp(.022+.0019*Math.sqrt(E.torque||0),.036,.070)*(st==='tub'?.68:1),rf=clamp(r*.66,.022,.034),S={r,rf,s:r+.013},s=S.s,top=roof+.19,X=rx-.125,aft=B&&!this.pipe_&&!this.no.has('engine')&&/^(gas|diesel)$/.test(E.kind),open=aft&&this.has('bed engine')&&B.top>(q.bed??-9),
      /* fat: how far out it starts getting bigger, and where it's done, if it does */run=(c,fat)=>{const p=bent(c,.085);K.add(M,pipe(p,fat?p.map(v=>lerp(THIN,rf,smooth(...fat,v[0]))):rf,8))},hold=(x,z,lo,hi,ways)=>{brace(this,F,x,lo,z,s,ways);return brace(this,F,x,hi,z,s,ways)},
      by=open?beside(this,F,q,S):null,at=by||st==='tub'||back<q.tail[1]+.45?null:through(this,F,q,S),up=at||by||st==='tub'?null:corner(this,F,q,S);K.deep=true;
    this.dbg_=at;this.dbgC_=up;this.dbgF_=F;this.dbgB_=by;
    // straight up off the lid over the motor
    if(st==='tub'){const[x,y,z]=this.pipe_||[-this.hw*.55,q.belt-.06,q.tail[1]+.36];flange(this,x,y,z,r);upright(this,r,x,z,y-.03,top,0,-1);guard(this,s,x,z,y+.12,roof-.06,PI*.5);hold(x,z,[],[roof,roof-.01,roof+.01],[[2,1]])}
    // off the side of the motor
    else if(by){const{x,y,z}=by;run([[B.x1-.03,y+.01,B.z1-.10],[x,y,B.z1-.14],[x,y,z],[x,y+.12,z]]);K.add(M,cyl(rf,.06,12,r),x,y+.145,z);upright(this,r,x,z,y+.17,top,0,-1);band(this,x,y+.19,z,r);guard(this,s,x,z,y+.26,roof-.06,PI*.5);hold(x,z,[y+.32],[roof-.12,roof-.02,roof-.22],[[0,1],[2,1],[2,-1],[0,-1]])}
    // up through a floor
    else if(at){const{x,y,z,yc}=at,ways=[[0,1],[2,1],[0,-1]];
      if(aft){const xa=B.x1+rf+.02,zm=(B.z0+B.z1)/2,ym=lerp(rb,B.top,.6);run([[B.x1-.04,ym,zm],[xa,ym,zm],[xa,yc,Math.min(z-.12,zm+.30)],[xa,yc,z],[x,yc,z],[x,y-.03,z]])}
      else if(this.pipe_){const[e,y0]=this.pipe_,za=Math.min(z+.36,e-.44),zb=Math.min(z+.16,za-.10);run([[.17,y0+.10,e-.05],[.23,y0,e-.16],[X,rb-.005,e-.40],[X,rb-.005,za],[X,yc,zb],[X,yc,z],[x,yc,z],[x,y-.03,z]])}
      flange(this,x,y,z,r);upright(this,r,x,z,y-.05,top,0,-1);guard(this,s,x,z,y+.15,roof-.10,PI*.5);band(this,x,y+.095,z,r);hold(x,z,[Math.max(q.belt-.01,y+.30)],[roof-.17,roof-.12,roof-.24],ways)}
    // up the back corner
    else if(up){const{x,z,out:o}=up,y1=o.yb+.13;if(this.pipe_)run([...this.toAxle(...this.pipe_),[X-.01,o.ya,o.z],[rx+.08,o.ya,o.z],[W-.12,o.yb,o.z],[x,o.yb,z],[x,y1,z]],[rx+.08,x-.05]);
      K.add(M,cyl(rf,.06,12,r),x,y1+.028,z);upright(this,r,x,z,y1+.055,top,0,-1);band(this,x,y1+.075,z,r);guard(this,s,x,z,q.belt-.16,roof-.06,0);hold(x,z,[q.belt-.10],[roof-.13],[[0,-1]])}
    K.deep=false}
})}
