/* A trailer dressed up so the same code can draw it, and what a hard day does to a rig's body. The trailers themselves are in hitch.js and carts.js. */
"use strict";
// a trailer, dressed up as a build so the same drawing code can handle it
const cartLook=(kind,color)=>{const C=CARTS[kind];return{name:C.name,body:{style:C.style,color:color||C.color,trim:'#2a2c2d',accent:kind==='camp'?HUE.sea:HUE.rust,stripe:HUE.pine,parts:[],doors:'none',banner:'',badge:''},engine:{motors:'none',name:'',source:''},transferCases:[],extras:[],wheels:{color:{scout:C.color,camp:'#34383a',hauler:'#d3d2ca'}[kind]},tires:{...C.tire,tread:kind==='hauler'?'street':'mud',beadlock:false,psi:30},axles:C.axles.map(()=>({weight:C.axle,suspension:{spring:'leaf'}}))}};
const cartView=(P,load)=>{const v=new RigView(cartLook(P.kind),P,{cart:true});if(load)v.carry(load.o,load.P);return v};

// what every corner of a painted body carries
const PAINTED=['position','color','mt','mx','gw'],
  // a longer list with these on the end. It leaves room for a few more hits like it, so the next one doesn't have to copy the whole truck
  longer=(a,l,C=a.constructor)=>{const n=a.length+l.length,b=C===a.constructor&&a.byteOffset+n*C.BYTES_PER_ELEMENT<=a.buffer.byteLength?new C(a.buffer,a.byteOffset,n):new C(new ArrayBuffer((n+l.length*3)*C.BYTES_PER_ELEMENT),0,n);if(b.buffer!==a.buffer)b.set(a);b.set(l,a.length);return b},
  // more: a list for each of those
  addTo=(g,more)=>{if(more[0].length)PAINTED.forEach((k,q)=>{const a=g.attributes[k];g.setAttribute(k,new T.BufferAttribute(longer(a.array,more[q]),a.itemSize,a.normalized))})},
  // take out the triangles that start at kill (in order), and put these on the end
  swapTris=(g,kill,tris)=>{const x=longer(g.index.array,tris,g.attributes.position.count>65535?Uint32Array:Uint16Array);let w=kill.length?kill[0]:0;for(let i=0;i<kill.length;i++){const a=kill[i]+3,b=i+1<kill.length?kill[i+1]:x.length;x.copyWithin(w,a,b);w+=b-a}g.setIndex(new T.BufferAttribute(kill.length?x.subarray(0,w):x,1))};

/* The parts of a dent that go through the whole body. Each one's by itself out here, handed plain numbers, because that's what a phone gets fast at.
   A hit's a ball around x y z with a radius of r. k squashes it up and down, for a dent that's taller than it is wide */
const fromHit=(x,y,z,hx,hy,hz,k)=>{const a=x-hx,b=(y-hy)*k,c=z-hz;return Math.sqrt(a*a+b*b+c*c)};
// which triangles are close to it and too big to bend. Nearly all of them are too small, and that's quick to tell
const tooBig=(P,ix,hx,hy,hz,k,r)=>{const out=[],small=r*r*.1599,n=ix.length;for(let t=0;t<n;t+=3){const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,ax=P[a],ay=P[a+1],az=P[a+2],bx=P[b],by=P[b+1],bz=P[b+2],cx=P[c],cy=P[c+1],cz=P[c+2],ux=ax-bx,uy=ay-by,uz=az-bz,vx=bx-cx,vy=by-cy,vz=bz-cz,wx=cx-ax,wy=cy-ay,wz=cz-az;if(ux*ux+uy*uy+uz*uz<small&&vx*vx+vy*vy+vz*vz<small&&wx*wx+wy*wy+wz*wz<small)continue;
  const big=Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz),Math.hypot(wx,wy,wz)),near=Math.min(fromHit(ax,ay,az,hx,hy,hz,k),fromHit(bx,by,bz,hx,hy,hz,k),fromHit(cx,cy,cz,hx,hy,hz,k),fromHit((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3,hx,hy,hz,k));if(big>=r*.40&&near<=r+big*.75)out.push(t)}return out};
// every corner inside of it, and how far each one is
const nearHit=(P,hx,hy,hz,k,r)=>{const out=[],n=P.length;for(let i=0;i<n;i+=3){const a=P[i]-hx,c=P[i+2]-hz;if(a>r||a<-r||c>r||c<-r)continue;const b=(P[i+1]-hy)*k,q=Math.sqrt(a*a+b*b+c*c);if(q<=r)out.push(i,q)}return out};
// vn (art.js), number for number, for a lot of spots that are close together. It remembers what's at each crossing, up to 64 of them across, instead of working it out again
const GRAIN=new Float64Array(16384),knot=(i,j,s)=>{const k=((s-1&3)<<6|i&63)<<6|j&63,v=GRAIN[k];return v===v?v:GRAIN[k]=h2(i,j,s)},grain=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,U=u*u*(3-2*u),V=v*v*(3-2*v);return lerp(lerp(knot(i,j,s),knot(i+1,j,s),U),lerp(knot(i,j+1,s),knot(i+1,j+1,s),U),V)};
// shove them in, and dull the paint if there's any. Says which ones moved
const shove=(P,C,hx,hy,hz,nx,ny,nz,d,k,r)=>{const l=nearHit(P,hx,hy,hz,k,r),moved=[];for(let g=0;g<l.length;g+=2){const i=l[g],q=l[g+1],x=P[i],y=P[i+1],z=P[i+2],s=(x-hx)*nx+(y-hy)*ny+(z-hz)*nz;if(s<-.16)continue;const w=Math.pow(1-(q/r)*(q/r),1.6)*(1-smooth(.16,.42,s)),j=grain(x*9+z*7,y*9+3,1)-.5,m=d*w*(1+.55*j);if(m<.0015)continue;moved.push(i/3);
  P[i]+=nx*m+(grain(y*11,z*11,2)-.5)*m*.5;P[i+1]+=ny*m+(grain(x*11,z*11,3)-.5)*m*.4;P[i+2]+=nz*m+(grain(x*11,y*11,4)-.5)*m*.5;if(C){const b=.45*smooth(.35,.95,w)*smooth(.02,.08,d);C[i]=lerp(C[i],.30,b);C[i+1]=lerp(C[i+1],.29,b);C[i+2]=lerp(C[i+2],.28,b)}}return moved};
// three's own computeBoundingSphere, without a call or two for every corner
const roundUp=g=>{const P=g.attributes.position.array,n=P.length;let x0=Infinity,y0=x0,z0=x0,x1=-x0,y1=x1,z1=x1,m=0;for(let i=0;i<n;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}const x=(x0+x1)*.5,y=(y0+y1)*.5,z=(z0+z1)*.5;for(let i=0;i<n;i+=3){const a=P[i]-x,b=P[i+1]-y,c=P[i+2]-z,d=a*a+b*b+c*c;if(d>m)m=d}g.boundingSphere??=new T.Sphere();g.boundingSphere.center.set(x,y,z);g.boundingSphere.radius=Math.sqrt(m)};
/* Cuts triangles in half across their longest side, over and over, until the ones near a hit are small enough to bend. A corner that's already there gets used again.
   W: the corners being worked on, 18 numbers apiece. at: where each one is in the body's own list. A new one goes on the end, and the triangle on the other side of that edge finds it in mids */
class Cutter{
  constructor(D,S,hx,hy,hz,k,r){this.D=D;this.S=S;this.n=this.end=D[0].length/3;this.hx=hx;this.hy=hy;this.hz=hz;this.k=k;this.r=r;this.W=new Float64Array(18*2048);this.at=[];this.near=[];this.slot=new Map();this.mids=new Map();this.tris=[]}
  add(i){const s=this.at.length;this.at.push(i);if(s*18>=this.W.length){const w=new Float64Array(this.W.length*2);w.set(this.W);this.W=w}return s}
  old(i){let s=this.slot.get(i);if(s!==undefined)return s;s=this.add(i);this.slot.set(i,s);const{D,S,W}=this;let w=s*18;for(let q=0;q<5;q++)for(let c=0,d=D[q],z=S[q];c<z;c++)W[w++]=d[i*z+c];this.near.push(this.gap(W[s*18],W[s*18+1],W[s*18+2]));return s}
  gap(x,y,z){return fromHit(x,y,z,this.hx,this.hy,this.hz,this.k)}
  half(a,b){const k=a<b?a*1048576+b:b*1048576+a;let s=this.mids.get(k);if(s!==undefined)return s;s=this.add(this.end++);this.mids.set(k,s);const W=this.W,w=s*18;a*=18;b*=18;for(let c=0;c<6;c++)W[w+c]=(W[a+c]+W[b+c])/2;for(let c=6;c<18;c++)W[w+c]=Math.round((W[a+c]+W[b+c])/2);this.near.push(this.gap(W[w],W[w+1],W[w+2]));return s}
  cut(a,b,c,l){const W=this.W,N=this.near,r=this.r,i=a*18,j=b*18,k=c*18,ax=W[i],ay=W[i+1],az=W[i+2],bx=W[j],by=W[j+1],bz=W[j+2],cx=W[k],cy=W[k+1],cz=W[k+2],p=Math.hypot(ax-bx,ay-by,az-bz),q=Math.hypot(bx-cx,by-cy,bz-cz),u=Math.hypot(cx-ax,cy-ay,cz-az),big=Math.max(p,q,u);
    if(l>7||big<r*.40||Math.min(N[a],N[b],N[c],this.gap((ax+bx)/2,(ay+by)/2,(az+bz)/2),this.gap((bx+cx)/2,(by+cy)/2,(bz+cz)/2),this.gap((cx+ax)/2,(cy+ay)/2,(cz+az)/2),this.gap((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3))>r+big*.35){const at=this.at;this.tris.push(at[a],at[b],at[c]);return}
    if(q>p&&q>=u){const t=a;a=b;b=c;c=t}else if(u>p&&u>q){const t=c;c=b;b=a;a=t}const m=this.half(a,b);this.cut(a,m,c,l+1);this.cut(m,b,c,l+1)}
  // the new corners, a list for each thing a corner carries
  more(){const{S,W,at,n}=this,o=S.map(()=>[]);for(let s=0;s<at.length;s++)if(at[s]>=n)for(let q=0,w=s*18;q<5;q++)for(let c=0;c<S[q];c++)o[q].push(W[w++]);return o}}

Object.assign(RigView.prototype,{
  // places on a trailer: metres behind the coupler, height off the ground
  tz(u){return this.P.xs-u},ty(h){return h-this.P.hs},

  /* ---------- dents ----------
     Big flat panels get cut into small pieces around the hit, then the pieces get shoved in. at and n are in the rig's own space, d is how deep */
  /* Nothing gets taken apart. A body has 30,000 corners, and pulling every triangle loose and matching them all back up stopped the game for 60 ms. So only the triangles that get cut change, and a corner that's already there gets used again.
     What's left alone stays in the order it was in, with the new triangles after it */
  dent(e){const f=this.body.userData.fused,g=f?.geometry;if(!g?.index)return;const A=g.attributes,ix=g.index.array,[hx,hy,hz]=e.at,[nx,ny,nz]=e.n,r=(e.tall?.30:.34)+e.d*1.1,k=e.tall?.22:1,push=(P,C)=>shove(P,C,hx,hy,hz,nx,ny,nz,e.d,k,r);GRAIN.fill(NaN);
    const kill=tooBig(A.position.array,ix,hx,hy,hz,k,r);if(kill.length){const c=new Cutter(PAINTED.map(k=>A[k].array),PAINTED.map(k=>A[k].itemSize),hx,hy,hz,k,r);for(const t of kill)c.cut(c.old(ix[t]),c.old(ix[t+1]),c.old(ix[t+2]),0);addTo(g,c.more());swapTris(g,kill,c.tris)}
    const moved=push(A.position.array,A.color.array);worn.get(g)?.push(moved);A.position.needsUpdate=A.color.needsUpdate=true;roundUp(g);const dark=g=>{const p=g.attributes.position,t=thinned.get(g);if(t){const a=t.g.attributes.position;push(a.array);a.needsUpdate=true;t.n=p.count;t.v=p.version}};dark(g);this.body.traverse(o=>{if(o.isMesh&&o!==f&&(o.material===this.m.glass||o===this.smoked)){const p=o.geometry.attributes.position,l=push(p.array);if(l.length){p.needsUpdate=true;worn.get(o.geometry)?.push(l);dark(o.geometry)}}})},
  /* The first few times a phone runs something it's several times slower, and the first hit is the one you notice. So a copy of the body gets hit a few times while the map's loading, and thrown away */
  practice(){const g=this.body.userData.fused?.geometry,{P}=this;if(RigView.practiced||!g?.index)return;RigView.practiced=true;const c=g.clone(),m=new T.Mesh(c,this.fused),root=new T.Group();m.castShadow=true;root.add(m);
    const v=Object.create(this,{root:{value:root},wheels:{value:[]},body:{value:{userData:{fused:m},traverse(){}}}}),one=RigView.joined(v);one.tick(true);for(let i=0;i<6;i++){const b=i&2?-1:1;v.dent({at:[P.half*(i%2?.6:-.6),(P.rock+P.hood)/2,b<0?P.nose-.12:-P.tail+.05],n:[0,0,b],d:.06+.01*i,tall:i>3});const l=i>3&&this.lamps.find(l=>!l.out);if(l){v.smash([l.id]);l.out=false}one.tick(true)}one.free();c.dispose()},
  /* ---------- lamps ----------
     which ones a hit like this would take out: whatever glass is inside of what got shoved in */
  struck(e){if(e.d<.022)return[];const r=.11+e.d*2.6,[x,y,z]=e.at;return this.lamps.filter(l=>{const b=l.b;return!l.out&&Math.hypot(Math.max(b[0]-x,0,x-b[3]),Math.max(b[1]-y,0,y-b[4])*(e.tall?.22:1),Math.max(b[2]-z,0,z-b[5]))<r}).map(l=>l.id)},
  // break them. The lens goes dark, and what's left of the glass hangs on around the edge
  smash(ids){const f=this.body.userData.fused,L=this.lamps.filter(l=>!l.out&&ids.includes(l.id));if(!f||!L.length)return L;for(const l of L)l.out=true;
    const g=f.geometry,A=g.attributes,names=PAINTED,G0=A.gw.array,ix=new Uint32Array(g.index.array),box=new Map(),dead=[],apart=names.map(()=>[]),taken=new Set();let n0=A.position.count;
    // every piece of a dark lens is its own shade, so the triangles in one stop sharing corners. The first to want a corner keeps it
    for(let t=0;t<ix.length;t++){const v=ix[t],n=G0[v*4+3],p=n&&this.panes[n-1];if(!p||!L.includes(p.l))continue;dead.push(t);if(!taken.has(v)){taken.add(v);continue}names.forEach((k,q)=>{const s=A[k].itemSize;for(let c=0;c<s;c++)apart[q].push(A[k].array[v*s+c])});ix[t]=n0++}
    addTo(g,apart);const[P,C,M,X,G]=names.map(k=>A[k].array),more=names.map(()=>[]);
    for(const t of dead){const i=ix[t],n=G[i*4+3];let b=box.get(n);if(!b)box.set(n,b=[9,9,9,-9,-9,-9]);for(let j=0;j<3;j++){b[j]=Math.min(b[j],P[i*3+j]);b[j+3]=Math.max(b[j+3],P[i*3+j])}
      const k=.55+.75*h2(Math.floor(t/3),n,2);if(C[i*3]>C[i*3+2]*2.2)for(let j=0;j<3;j++)C[i*3+j]*=.38*k;else[.018,.020,.022].forEach((v,j)=>C[i*3+j]=v*k);M[i*4]=215;M[i*4+1]=0;X[i*4+1]=X[i*4+2]=0;X[i*4+3]=70}
    for(const[n,b]of box){const p=this.panes[n-1];if(p.dot)continue;const back=b[2]<0&&p.l.at[2]<0?-1:1,z=back>0?b[5]+.003:b[2]-.003,cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2,a=(b[3]-b[0])/2*.97,h=(b[4]-b[1])/2*.97,rim=(t,k)=>{const c=Math.cos(t),s=Math.sin(t),q=p.round?1:1/Math.max(Math.abs(c),Math.abs(s));return[cx+c*q*a*k,cy+s*q*h*k]},N=11,tail=p.l.name.includes('tail');
      for(let i=0;i<N;i++){if(h2(n,i,1)<.24)continue;const t=(i+.3*h2(n,i,2))/N*TAU,w=TAU/N*(.55+.5*h2(n,i,3)),tip=rim(t+w*(.2+.6*h2(n,i,4)),1-(.22+.52*h2(n,i,5)*h2(n,i,6)+.08)),u=rim(t,1),v=rim(t+w,1),k=.72+.4*h2(n,i,7);
        more[0].push(...u,z,...v,z,...tip,z-back*.012*h2(n,i,8));for(let q=0;q<3;q++){more[1].push(...(tail?[.30*k,.022*k,.018*k]:[.60*k,.67*k,.70*k]));more[2].push(50,0,0,0);more[3].push(0,0,0,150);more[4].push(0,0,0,0)}}}
    worn.get(g)?.push([...taken]);addTo(g,more);if(A.position.count>65535===g.index.array instanceof Uint32Array)g.index.array.set(ix);else g.index.array=ix;swapTris(g,[],Array.from({length:more[0].length/3},(_,i)=>n0+i));A.position.needsUpdate=A.color.needsUpdate=A.mt.needsUpdate=A.mx.needsUpdate=true;
    const t=thinned.get(g);if(t){t.n=A.position.count;t.v=A.position.version}return L},
  // a windshield with a star in it
  crack(sd=1){if(this.cracked||!this.shield)return;this.cracked=true;const[a,b,c,d]=this.shield.q.map(p=>V3(...p)),at=(u,v)=>a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v),n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();if(n.z<0)n.negate();const p=[],u0=.32+.4*h2(sd,1),v0=.35+.35*h2(sd,2),W=a.distanceTo(b),H=a.distanceTo(d),seg=(A,B,w)=>{const P=at(...A),Q=at(...B),s=Q.clone().sub(P).normalize().cross(n).multiplyScalar(w),o=n.clone().multiplyScalar(.006);P.add(o);Q.add(o);p.push(...P.clone().add(s).toArray(),...Q.toArray(),...P.clone().sub(s).toArray())},ends=[];
    for(let i=0;i<11;i++){let g=i/11*TAU+.5*h2(sd,i,3),u=u0,v=v0,l=.10+.62*h2(sd,i,4)*h2(sd,i,5)+.12,row=[];for(let k=0;k<7;k++){const q=l/7,U=u+Math.cos(g)*q/W*1.0,V=v+Math.sin(g)*q/H*1.0;if(U<.02||U>.98||V<.03||V>.97)break;seg([u,v],[U,V],.0045*(1-k/9));u=U;v=V;row.push([u,v]);g+=(h2(sd,i,k+6)-.5)*.75}ends.push(row)}for(const k of[0,1])for(let i=0;i<11;i++){const A=ends[i][k],B=ends[(i+1)%11][k];if(A&&B&&h2(sd,i,k+20)<.8)seg(A,B,.0028)}
    const o=new T.Mesh(tri3(p),new T.MeshBasicMaterial({color:'#e9eef0',transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}));o.renderOrder=4;this.body.add(o)}
});
