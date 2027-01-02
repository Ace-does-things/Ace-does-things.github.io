/* The water around the truck, up close: the wave it pushes, what the current piles up against it, the foam and mud that go off downstream, what gets inside, and what gets thrown when you hit it too fast.
   A creek is a ribbon (creekMesh, trail.js). This is a finer piece of the same water that keeps up with the truck, and the two fade into each other out at its edge.
   Its corners ride along with the current. So a wave gets carried off without ever smearing, and what goes by you is going as fast as the water that's pushing on you.
   None of it changes how anything drives. The physics says how deep it is, how fast it's going and how much has got in (Sim.swim), and this draws that */
"use strict";
class Wake{
  constructor(trail,n){const q=this.q=.25,M=n+1,N=n*n,F=k=>new Float32Array(k);this.T=trail;this.w=trail.w;this.n=n;this.i0=this.j0=0;this.ox=this.oz=0;this.par=0;this.fade=0;this.on=false;this.wait=0;this.got=0;this.U=[0,0];this.went=[0,0];this.lead=[0,0];this.o=[0,0,0,1];this.y=0;this.left=0;this.sa=[0,0,0];this.sb=[0,0,0];this.sc=[0,0,0];
    // what's there, on squares that stay put: the ground, the top of the water, and how it's moving
    this.g=F(M*M);this.L=F(M*M).fill(-1e9);this.r=F(M*M*4);
    // what's going on in it, on squares that go with the water: how far up it's been pushed, how fast it's going up, foam, mud, and how deep it is there
    this.h=F(N);this.v=F(N);this.f=F(N);this.m=F(N);this.D=F(N).fill(-1);this.a=F(N);this.b=F(N);this.c=F(N);
    const c=(n-1)/2,W=this.W=F(N),p=F(N*3);for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){W[k]=1-smooth(.70,1,Math.max(Math.abs(i-c),Math.abs(j-c))/c);p[k*3]=i*q;p[k*3+2]=j*q}
    const G=this.geo=new T.BufferGeometry(),at=(k,a)=>{const b=new T.BufferAttribute(a,4).setUsage(T.DynamicDrawUsage);G.setAttribute(k,b);return a};G.setAttribute('position',new T.BufferAttribute(p,3));this.A=at('wk',F(N*4));this.B=at('run',F(N*4));this.I=new Uint16Array((n-1)*(n-1)*6);G.setIndex(new T.BufferAttribute(this.I,1).setUsage(T.DynamicDrawUsage));G.setDrawRange(0,0);G.boundingSphere=new T.Sphere(new T.Vector3(c*q,0,c*q),c*q*1.5);
    this.mat=trail.near_??=trail.wetSkin(true);const o=this.mesh=new T.Mesh(G,this.mat);o.receiveShadow=true;o.renderOrder=2;o.visible=false;trail.scene.add(o);this.sheets();this.inside()}
  free(){for(const o of[this.mesh,this.fan,this.pool]){this.T.scene.remove(o);o.geometry.dispose()}}

  /* ---------- keeping up ---------- */
  // slide some squares over by a few, and leave nothing where there wasn't anything
  static slide(a,n,di,dj,s=1){const r=n*s;if(dj>0){a.copyWithin(0,dj*r);a.fill(0,(n-dj)*r)}else if(dj<0){a.copyWithin(-dj*r,0,(n+dj)*r);a.fill(0,0,-dj*r)}
    if(di>0)for(let j=0;j<n;j++){a.copyWithin(j*r,j*r+di*s,j*r+r);a.fill(0,j*r+r-di*s,j*r+r)}else if(di<0)for(let j=0;j<n;j++){a.copyWithin(j*r-di*s,j*r,j*r+r+di*s);a.fill(0,j*r,j*r-di*s)}}
  carry(di,dj){for(const a of[this.h,this.v,this.f,this.m])Wake.slide(a,this.n,di,dj);this.par^=(di^dj)&1;this.stale=true}
  look(i,j){const w=this.w,k=i+j*(this.n+1),x=(this.i0+i)*this.q,z=(this.j0+j)*this.q,g=w.ground(x,z);let l=w.level(x,z);if(!w.big&&l>-1e8&&g<l&&!w.isWater(x,z))l=-1e9;this.g[k]=g;this.L[k]=l;this.r.set(this.T.along(x,z,this.o),k*4)}
  all(x,z){while(!this.start(x,z,1e9));}
  // the same, some rows at a time: true when it's got them all. A whole look around takes longer than a frame, and it's on the way to the water, with nothing to show for it yet
  start(x,z,rows){const M=this.n+1,c=(this.n-1)/2;if(!this.got){this.i0=Math.round(x/this.q-c);this.j0=Math.round(z/this.q-c)}for(const e=Math.min(M,this.got+rows);this.got<e;this.got++)for(let i=0;i<M;i++)this.look(i,this.got);if(this.got<M)return false;this.got=0;for(const a of[this.h,this.v,this.f,this.m])a.fill(0);return this.stale=true}
  follow(x,z){const M=this.n+1,c=(this.n-1)/2,t=(v,o)=>{const d=v/this.q-c-o;return Math.abs(d)<1.2?0:Math.trunc(d)},di=t(x,this.i0),dj=t(z,this.j0);if(!di&&!dj)return;if(Math.abs(di)>c||Math.abs(dj)>c)return this.all(x,z);
    this.i0+=di;this.j0+=dj;Wake.slide(this.g,M,di,dj);Wake.slide(this.L,M,di,dj);Wake.slide(this.r,M,di,dj,4);this.carry(di,dj);
    for(let j=0;j<M;j++)for(let i=0;i<M;i++)if(di>0&&i>=M-di||di<0&&i<-di||dj>0&&j>=M-dj||dj<0&&j<-dj)this.look(i,j)}
  // the squares with water in them, or near enough
  lace(){const n=this.n,M=n+1,L=this.L,g=this.g,I=this.I,ok=k=>L[k]>-1e8&&L[k]-g[k]>-.25;let c=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const s=i+j*M;if(!ok(s+M+1)&&!ok(s)&&!ok(s+2)&&!ok(s+2*M)&&!ok(s+2*M+2))continue;const a=i+j*n,b=a+1,d=a+n,e=d+1;if((i+j+this.par)&1){I[c++]=a;I[c++]=d;I[c++]=b;I[c++]=b;I[c++]=d;I[c++]=e}else{I[c++]=a;I[c++]=d;I[c++]=e;I[c++]=a;I[c++]=e;I[c++]=b}}
    this.geo.index.needsUpdate=true;this.geo.setDrawRange(0,c);this.tris=c/3;this.stale=false}
  // draw one speck of everything there is to draw, so none of it gets put together the first time you hit a creek
  ready(on){this.geo.setDrawRange(0,on?3:0);for(const o of[this.mesh,this.fan,this.pool]){o.visible=on;o.frustumCulled=!on&&o!==this.fan}}
  // is there any water around here?
  any(x,z){const w=this.w;for(const r of[0,3,6.5])for(let i=0;i<(r?8:1);i++){const a=i*.7854,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(w.isWater(X,Z))return true}return false}

  step(dt,sim){const w=this.w,x=sim.ch.x,q=this.q;if(dt<=0)return;if((this.wait-=dt)<0){this.wait=.2;this.on=this.any(x[0],x[2])}
    if(!this.on&&!this.fade){this.got=0;if(this.mesh.visible){this.mesh.visible=false;this.T.poolV.value.w=0}this.after(dt,sim);return}
    // how fast the water's going around the truck
    let u=0,v=0,n=0;const K=sim.hull;for(const l of[K.rows,K.tires])for(const t of l)if(t.L>-1e8){u+=t.u;v+=t.w;n++}if(!n){const o=this.T.along(x[0],x[2],this.o);const F=w.flow?.(x[0],x[2],.3,this.fl??=[0,0]);if(F){u=F[0];v=F[1];n=1}}const e=1-Math.exp(-dt*2.5);if(n){this.U[0]+=(u/n-this.U[0])*e;this.U[1]+=(v/n-this.U[1])*e}
    // it looks a little way back along where the wake's going
    const c=sim.ch.v,lx=clamp((this.U[0]-c[0])*1.1,-2.4,2.4),lz=clamp((this.U[1]-c[2])*1.1,-2.4,2.4),k=1-Math.exp(-dt*.8);this.lead[0]+=(lx-this.lead[0])*k;this.lead[1]+=(lz-this.lead[1])*k;
    if(!this.fade){if(!this.start(x[0],x[2],6)){this.after(dt,sim);return}this.follow(x[0],x[2])}else this.follow(x[0]+this.lead[0],x[2]+this.lead[1]);this.fade=clamp(this.fade+(this.on?dt/.7:-dt/1.6),0,1);
    // carried along
    this.ox+=this.U[0]*dt;this.oz+=this.U[1]*dt;this.went[0]+=this.U[0]*dt;this.went[1]+=this.U[1]*dt;let di=Math.floor(this.ox/q),dj=Math.floor(this.oz/q);if(di||dj){this.ox-=di*q;this.oz-=dj*q;this.carry(-clamp(di,-8,8),-clamp(dj,-8,8))}
    // the tires are digging, and the creek can come up
    for(const t of sim.wheels)if(!t.air){const i=Math.round(t.c[0]/q)-this.i0,j=Math.round(t.c[2]/q)-this.j0;if(i>=0&&j>=0&&i<=this.n&&j<=this.n)this.look(i,j)}
    if(w.rise!==this.rose){this.row=(this.row||0)+1;if(this.row>this.n){this.row=0;this.rose=w.rise}else for(let i=0;i<=this.n;i++)this.look(i,this.row);this.stale=true}
    const m=Math.min(3,Math.max(1,Math.round(dt*60)));for(let i=0;i<m;i++){for(const s of sim.cart?[sim,sim.cart]:[sim])this.shove(s,dt/m);this.waves(Math.min(dt/m,.02))}this.froth(dt);
    if(this.stale)this.lace();this.write();
    const o=this.mesh,h=(this.n-1)/2*q;o.visible=true;o.position.set(this.i0*q+this.ox,0,this.j0*q+this.oz);this.geo.boundingSphere.center.y=this.y;const O=this.T.org;/* open country draws everything slid over by this much */this.T.poolV.value.set(o.position.x+h-(O?.x||0),o.position.z+h-(O?.z||0),h,this.fade);
    const S=this.mat.userData.u;if(S){S.drift.value.set(this.went[0]%512,this.went[1]%512);this.cabs(S,sim)}this.after(dt,sim)}

  // how much air gets beaten into it. Hardly any at a walk, and a lot by the time you'd call it driving
  static air(v){const u=clamp((v-.6)/2.6,0,1);return u*Math.sqrt(u)*2.4}

  /* ---------- pushing it around ----------
     Water going around something piles up in front of it by v squared over 2g, and drops in behind and down the sides. That's all this does: it holds the water right next to the truck at that height, and the waves do the rest */
  shove(s,dt){const K=s.hull,S=s.sea;if(!S?.on||s.P.boat&&!s.wet)return;const c=s.ch,P=s.P,R=c.R,q=this.q,n=this.n,h=this.h,vv=this.v,f=this.f,D=this.D,hl=Math.hypot(R[2],R[8])||1,fx=R[2]/hl,fz=R[8]/hl,lx=fz,lz=-fx,X0=this.i0*q+this.ox,Z0=this.j0*q+this.oz,U=this.U,A=this.sa,V=this.sb,V2=this.sc;
    // how far into it the body is, front, middle and back
    const imm=i=>{let k=0;for(const r of[K.rows[i],K.rows[i+1]]){if(r.L<-1e8)continue;c.at(r.l,A);const d=r.L-A[1];k+=Math.max(clamp(d/.22,0,1)*(.25+.75*r.skin),.3*clamp((d+P.rock-P.belly)/.3,0,1))/2}return k},k0=imm(0),k1=imm(2),k2=imm(4);
    if(k0+k1+k2>.02){const r=.35,hw=P.half-r,zc=(P.nose-P.tail)/2,hz=(P.nose+P.tail)/2-r,rad=Math.hypot(P.half,Math.max(P.nose,P.tail))+.7,i0=Math.max(1,Math.floor((c.x[0]-rad-X0)/q)),i1=Math.min(n-2,Math.ceil((c.x[0]+rad-X0)/q)),j0=Math.max(1,Math.floor((c.x[2]-rad-Z0)/q)),j1=Math.min(n-2,Math.ceil((c.x[2]+rad-Z0)/q)),go=1-Math.exp(-dt*16);
      c.at([0,0,P.nose],A);c.vel(A,V);c.at([0,0,-P.tail],A);c.vel(A,V2);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=i+j*n;if(D[k]<.02)continue;const x=X0+i*q-c.x[0],z=Z0+j*q-c.x[2],b=x*fx+z*fz-zc,a=x*lx+z*lz,qx=Math.abs(a)-hw,qz=Math.abs(b)-hz;if(qx>r+.6||qz>r+.6)continue;
        const ex=Math.max(qx,0),ez=Math.max(qz,0),el=Math.sqrt(ex*ex+ez*ez),d=el+Math.min(Math.max(qx,qz),0)-r;if(d>.6)continue;let na,nb;if(el>.001){na=ex/el*Math.sign(a);nb=ez/el*Math.sign(b)}else if(qx>qz){na=Math.sign(a);nb=0}else{na=0;nb=Math.sign(b)}
        const t=clamp(b/(hz+r)*.5+.5,0,1),im=t>.5?lerp(k1,k0,t*2-1):lerp(k2,k1,t*2);if(im<.02)continue;const vx=lerp(V2[0],V[0],t)-U[0],vz=lerp(V2[2],V[2],t)-U[1],s2=vx*vx+vz*vz,sp=Math.sqrt(s2)||1e-6,air=Wake.air(sp),most=.8+.27*Math.min(3,sp),co=((vx*lx+vz*lz)*na+(vx*fx+vz*fz)*nb)/sp,c2=co*co,cp=co>0?c2-(1-c2)*.42:-(1-c2)*.42-c2*.30,g=im*(1-smooth(.02,.45,d))*go;
        h[k]+=(Math.min(.55,s2/19.62)*cp-h[k])*g;vv[k]*=1-g*.6;if(d>-.12&&air)f[k]=Math.max(f[k],Math.min(most,f[k]+dt*im*air*(1-smooth(0,.4,d))*(co>0?.9+1.1*(1-c2):.45)))}}
    // and every tire that's in it. They stir up the bottom, too
    for(let y=0;y<K.tires.length;y++){const t=K.tires[y],W=s.wheels[y];if(t.L<-1e8)continue;const p=W.c,under=t.L-p[1]+t.h;if(under<.02)continue;const top=under>t.h+t.r?Math.max(0,1-(under-t.h-t.r)/.3):1;W.b.vel(p,V);const vx=V[0]-U[0],vz=V[2]-U[1],s2=vx*vx+vz*vz,sp=Math.sqrt(s2)||1e-6,R_=t.r,chord=under<t.h+R_?Math.sqrt(Math.max(.01,R_*R_-(Math.min(under,t.h+R_)-t.h)**2)):.1,ax=W.a[0],az=W.a[2],al=Math.hypot(ax,az)||1,tx=ax/al,tz=az/al,hx=-tz,hz=tx,hw=t.wid/2,rad=chord+.7;
      const slip=Math.abs(W.om*t.roll+(V[0]*tz-V[2]*tx)),slipped=Math.min(6,slip),air=Wake.air(sp),most=.8+.27*Math.min(3,sp+slipped*.5),soft=W.N>0?(Wake.soft??={[MUD]:1,[DIRT]:.8,[SAND]:.5,[DUFF]:.7,[GRASS]:.6,[GRAVEL]:.22})[this.w.surface(p[0],p[2])]??.1:0,i0=Math.max(1,Math.floor((p[0]-rad-X0)/q)),i1=Math.min(n-2,Math.ceil((p[0]+rad-X0)/q)),j0=Math.max(1,Math.floor((p[2]-rad-Z0)/q)),j1=Math.min(n-2,Math.ceil((p[2]+rad-Z0)/q)),go=1-Math.exp(-dt*14);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=i+j*n;if(D[k]<.01)continue;const x=X0+i*q-p[0],z=Z0+j*q-p[2],a=x*tx+z*tz,b=x*hx+z*hz,ex=Math.max(0,Math.abs(a)-hw),ez=Math.max(0,Math.abs(b)-chord),d=Math.sqrt(ex*ex+ez*ez);if(d>.65)continue;const ln=Math.sqrt(x*x+z*z)||1,co=(vx*x+vz*z)/(sp*ln),c2=co*co,cp=co>0?c2-(1-c2)*.4:-(1-c2)*.4-c2*.3,near=1-smooth(.05,.55,d),g=top*near*go*.8;
        h[k]+=(Math.min(.4,s2/19.62)*cp-h[k])*g*Math.min(1,s2*2);const w=near*dt*top;if(air||slipped>.5)f[k]=Math.max(f[k],Math.min(most,f[k]+w*(air+slipped*.7)));if(soft)this.m[k]=Math.min(1,this.m[k]+near*dt*soft*(Math.min(3,Math.hypot(V[0],V[2]))*.8+slipped*1.2))}}}
  /* Short waves are slow and long ones are fast, which is why a wake fans out. Three passes of the same small sum come close enough to that for anything between a foot and a half and ten feet long.
     Near the bank they lie down */
  waves(dt){const n=this.n,h=this.h,v=this.v,a=this.a,b=this.b,c=this.c,D=this.D,G=GRAV/this.q*dt,lap=(s,o)=>{for(let j=1;j<n-1;j++)for(let k=j*n+1,e=j*n+n-1;k<e;k++)o[k]=s[k-1]+s[k+1]+s[k-n]+s[k+n]-4*s[k]};lap(h,a);lap(a,b);lap(b,c);const U=Math.hypot(this.U[0],this.U[1]),calm=Math.exp(-dt*.55);
    for(let j=1;j<n-1;j++)for(let k=j*n+1,e=j*n+n-1;k<e;k++){const d=D[k];if(d<.015){v[k]=0;h[k]*=.8;continue}const s=d<.35?d/.35:1;v[k]=(v[k]+(1.471*a[k]+.4805*b[k]+.0688*c[k])*G*s)*calm*(d<.2?1-(.2-d)*.6:1);h[k]=clamp(h[k]+v[k]*dt+a[k]*.004,-d-.02,.6)}
    // a creek's never flat
    if(U>.25)for(let i=0;i<n/7;i++){const k=1+(Math.random()*(n-2)|0)+n*(1+(Math.random()*(n-2)|0));if(D[k]>.08)v[k]+=(Math.random()-.5)*Math.min(1.6,U)*.55}}
  froth(dt){const n=this.n,h=this.h,f=this.f,m=this.m,a=this.a,D=this.D,e=Math.exp(-dt*.46),g=Math.exp(-dt*.09),s=Math.min(.2,dt*1.1),t=Math.min(.2,dt*1.6),b=this.b;for(const[o,k]of[[f,s],[m,t]]){for(let j=1;j<n-1;j++)for(let i=j*n+1,z=j*n+n-1;i<z;i++)b[i]=(o[i-1]+o[i+1]+o[i-n]+o[i+n]-4*o[i])*k*.5;for(let j=1;j<n-1;j++)for(let i=j*n+1,z=j*n+n-1;i<z;i++)o[i]+=b[i]}
    for(let k=0;k<n*n;k++){const st=-a[k]-.10;f[k]=Math.max(0,f[k]*e+(st>0&&D[k]>.03?Math.min(.5,st)*dt*9:0)-dt*.035);m[k]*=g}}
  write(){const n=this.n,M=n+1,q=this.q,fx=this.ox/q,fz=this.oz/q,a=(1-fx)*(1-fz),b=fx*(1-fz),c=(1-fx)*fz,d=fx*fz,{g,L,r,h,f,m,D,W,A,B}=this,moved=this.moved!==(this.ox+this.i0*q)*3.1+this.oz+this.j0*q;let y=0,c0=0;
    for(let j=0,k=0,s=0;j<n;j++,s++)for(let i=0;i<n;i++,k++,s++){const o=k*4,l0=L[s],l1=L[s+1],l2=L[s+M],l3=L[s+M+1],G=g[s]*a+g[s+1]*b+g[s+M]*c+g[s+M+1]*d;let l;if(l0>-1e8&&l1>-1e8&&l2>-1e8&&l3>-1e8)l=l0*a+l1*b+l2*c+l3*d;else{l=Math.max(l0,l1,l2,l3);if(l<-1e8){D[k]=-1;A[o]=G-.1;A[o+1]=-1;A[o+2]=A[o+3]=0;continue}}
      const e=D[k]=l-G,u=h[k]*W[k]*(e<.12?Math.max(0,e/.12):1);A[o]=l+u;A[o+1]=e+u;A[o+2]=f[k]*W[k];A[o+3]=m[k]*W[k];y+=l;c0++;
      if(moved){const p=s*4,t=p+4,z=p+M*4,x=z+4;B[o]=r[p]*a+r[t]*b+r[z]*c+r[x]*d;B[o+1]=r[p+1]*a+r[t+1]*b+r[z+1]*c+r[x+1]*d;B[o+2]=r[p+2]*a+r[t+2]*b+r[z+2]*c+r[x+2]*d;B[o+3]=r[p+3]*a+r[t+3]*b+r[z+3]*c+r[x+3]*d}}
    if(c0)this.y=y/c0;const at=this.geo.attributes;at.wk.needsUpdate=true;if(moved){at.run.needsUpdate=true;this.moved=(this.ox+this.i0*q)*3.1+this.oz+this.j0*q}}
  // how high the top of it is right there, waves and all
  top(x,z){const n=this.n,q=this.q,i=Math.round((x-this.i0*q-this.ox)/q),j=Math.round((z-this.j0*q-this.oz)/q);if(!this.fade||i<0||j<0||i>=n||j>=n||this.D[i+j*n]<0)return this.w.isWater(x,z)?this.w.level(x,z):-1e9;return this.A[(i+j*n)*4]}
  // foam where something came down in it
  dab(x,z,k){const n=this.n,q=this.q,i=Math.round((x-this.i0*q-this.ox)/q),j=Math.round((z-this.j0*q-this.oz)/q);if(i<1||j<1||i>n-2||j>n-2)return;const c=i+j*n;if(this.D[c]<.01)return;this.f[c]=Math.min(1.5,this.f[c]+k);this.v[c]-=k*.5}

  /* ---------- the cab ----------
     The creek doesn't go through the cab. It stops at the doors, and what's leaked in stands at a level of its own */
  cabs(S,sim){let i=0;for(const s of sim.cart?[sim,sim.cart]:[sim]){const h=s.P.shell,A=S.cabA.value[i],B=S.cabB.value[i];if(!h?.z||s.P.boat){B.w=0;i++;continue}const R=s.ch.R,O=this.T.org,x=O?[s.ch.x[0]-O.x,s.ch.x[1],s.ch.x[2]-O.z]:s.ch.x,e=S.cabM.value[i].elements;/* its own frame, turned inside out */e[0]=R[0];e[4]=R[3];e[8]=R[6];e[1]=R[1];e[5]=R[4];e[9]=R[7];e[2]=R[2];e[6]=R[5];e[10]=R[8];e[12]=-(R[0]*x[0]+R[3]*x[1]+R[6]*x[2]);e[13]=-(R[1]*x[0]+R[4]*x[1]+R[7]*x[2]);e[14]=-(R[2]*x[0]+R[5]*x[1]+R[8]*x[2]);A.set(s.P.half*.93,h.z[0],h.z[2],h.z[1]);B.set(h.y[0],h.y[1],h.rail??s.P.roof-.04,1);i++}for(;i<2;i++)S.cabB.value[i].w=0}
  inside(){const g=raw(new T.PlaneGeometry(1,1,4,6).rotateX(-Math.PI/2)),m=new T.MeshStandardMaterial({color:new T.Color(X(X(HUE.teal,HUE.khaki,.55),HUE.umber,.15)).multiplyScalar(.42),roughness:.3,transparent:true,opacity:.84,flatShading:true,depthWrite:false,side:T.FrontSide/* from under it, murk.js has you under water */,envMapIntensity:.4});m.onBeforeCompile=s=>{const u=this.T.cabU;Object.assign(s.uniforms,{cabM:u.cabM,cabA:u.cabA,cabB:u.cabB});s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=.012*sin(position.x*9.+air[7].x*3.1)+.012*sin(position.z*11.-air[7].x*2.3);');s.fragmentShader=Wake.CAB+s.fragmentShader.replace('#include <color_fragment>','if(!inCab(HERE,0))discard;')};m.customProgramCacheKey=()=>'bilge';
    const o=this.pool=new T.Mesh(g,m);o.renderOrder=2;o.visible=false;this.tilt=[0,0,0,0];this.T.scene.add(o)}
  // it sloshes
  bilge(dt,sim){const o=this.pool,S=sim.sea,h=sim.P.shell;if(!(sim.bilge>.004)||!h?.z){o.visible=false;return}const c=sim.ch,R=c.R,t=this.tilt,v=this.lastv??=[0,0,0],ax=clamp((c.v[0]-v[0])/dt,-12,12),az=clamp((c.v[2]-v[2])/dt,-12,12);v[0]=c.v[0];v[2]=c.v[2];t[2]+=((-ax/9.8-t[0])*38-t[2]*2.2)*dt;t[3]+=((-az/9.8-t[1])*38-t[3]*2.2)*dt;t[0]=clamp(t[0]+t[2]*dt,-.35,.35);t[1]=clamp(t[1]+t[3]*dt,-.35,.35);
    const z=(h.z[0]+h.z[2])/2,A=c.at([0,0,z],this.sa);o.visible=true;const a=Math.atan2(R[2],R[8]),n=this.nv??=new T.Vector3();n.set(-t[0],1,-t[1]).normalize();o.quaternion.setFromUnitVectors(this.up_??=new T.Vector3(0,1,0),n).multiply((this.yq??=new T.Quaternion()).setFromAxisAngle(this.up_,a));/* where the truck is, at the height it's come to */const d=S.in-A[1],k=Math.abs(R[4])>.3?d/R[4]:0;o.position.set(A[0]+R[1]*k,S.in,A[2]+R[7]*k);o.scale.set(sim.P.half*2.6,1,(h.z[0]-h.z[2])*1.5);
    if(!this.mesh.visible){const u=this.T.cabU;this.cabs(u,sim)}}

  /* ---------- what gets thrown ----------
     A tire going fast enough throws a sheet out to the side. It's a strip that gets a new column of corners twenty four times a second, and each corner flies by itself, so it stretches, tears and comes down the way a real one does.
     The outside of it leaves first and goes the farthest, and that's the part that turns to drops */
  sheets(){const E=this.E=6,K=this.K=26,Q=this.Q=5,N=E*K*Q,F=k=>new Float32Array(k),I=[];this.sp=F(N*3);this.sv=F(N*3);this.sl=F(N*3).fill(-1);this.wob=F(E);this.gap=new Uint8Array(E).fill(2);this.col=0;for(let e=0;e<E;e++)for(let k=0;k<K-1;k++)for(let r=0;r<Q-1;r++){const a=(e*K+k)*Q+r,b=a+1,c=a+Q,d=c+1;(k+r)&1?I.push(a,b,c,b,d,c):I.push(a,b,d,a,d,c)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.sp,3).setUsage(T.DynamicDrawUsage));g.setAttribute('life',new T.BufferAttribute(this.sl,3).setUsage(T.DynamicDrawUsage));g.setIndex(I);const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.35,transparent:true,flatShading:true,side:T.DoubleSide,depthWrite:false,envMapIntensity:.5});
    // life: how much it's got left, how far out it is, and which column. The outside's white and full of holes, and the inside's still water
    m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 life;varying vec3 vLife;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;vLife=life;');s.fragmentShader='varying vec3 vLife;\n'+s.fragmentShader.replace('#include <color_fragment>',`diffuseColor.rgb=mix(${this.T.wet_(X(HUE.teal,HUE.bone,.55),1)},vec3(.80,.85,.85),smoothstep(-.1,.45,vLife.y));{vec2 p=vec2(vLife.z*.85,vLife.y*6.05),q=vec2(p.x+p.y*.577,p.y*1.155),i=floor(q),f=q-i;float h=fract(sin(dot(mod(i,97.)+step(1.,f.x+f.y)*.37,vec2(127.1,311.7)))*43758.5453);diffuseColor.a=(.70+.24*vLife.y)*smoothstep(0.,.10,vLife.x)*step(h*(.35+.75*vLife.y),vLife.x*1.25);if(diffuseColor.a<.01)discard;}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
/* spray's lit from all over, so neither side of it's ever dark */normal=normalize(normal*.75+(viewMatrix*vec4(0.,1.,0.,0.)).xyz);`)};m.customProgramCacheKey=()=>'splash';
    const o=this.fan=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=3;o.visible=false;this.T.scene.add(o);this.tick=0;this.flying=0}
  toss(dt,sim){const{E,K,Q,sp,sv,sl}=this,N=K*Q,dr=Math.exp(-dt*1.1);let live=0;
    if(this.flying>0)for(let k=0;k<E*N;k++){const p=k*3;if(sl[p]<=0)continue;sv[p+1]-=GRAV*dt;sv[p]*=dr;sv[p+2]*=dr;sp[p]+=sv[p]*dt;sp[p+1]+=sv[p+1]*dt;sp[p+2]+=sv[p+2]*dt;sl[p]=Math.max(0,sl[p]-dt*(.75+.55*sl[p+1]));if(sv[p+1]<0){const y=this.top(sp[p],sp[p+2]),wet=y>-1e8;if(sp[p+1]<(wet?y:this.w.ground(sp[p],sp[p+2]))){if(wet&&k%Q)this.dab(sp[p],sp[p+2],.22);sl[p]=0}}if(sl[p]>0)live++}
    this.tick+=dt;if(this.tick>1/24){this.tick=Math.min(this.tick-1/24,.03);this.col=(this.col+1)%4096;const U=this.U,V=this.sb,A=this.sa,c=sim.ch,R=c.R,l=Math.hypot(R[2],R[8])||1,fx=R[2]/l,fz=R[8]/l,lx=fz,lz=-fx;let any=false;
      for(let e=0;e<E;e++){const b=e*N;/* everybody moves back one */sp.copyWithin((b+Q)*3,b*3,(b+N-Q)*3);sv.copyWithin((b+Q)*3,b*3,(b+N-Q)*3);sl.copyWithin((b+Q)*3,b*3,(b+N-Q)*3);
        let k=0,x=0,y=0,z=0,s=e&1?-1:1,fast=0,d=1;if(e<4){if(!sim.P.lanes){const i=e<2?e:sim.wheels.length-4+e,W=sim.wheels[i],t=sim.hull.tires[i];if(W&&t&&t.L>-1e8){const p=W.c,un=t.L-p[1]+t.h;s=(p[0]-c.x[0])*lx+(p[2]-c.x[2])*lz>0?1:-1;if(un>.03&&un<t.h+t.r*1.1){W.b.vel(p,V);const go=V[0]*fx+V[2]*fz;d=go<0?-1:1;fast=Math.hypot(V[0]-U[0],V[2]-U[1])+Math.min(2.5,.3*Math.abs(W.om*t.roll-go));k=clamp((fast-1.9)/4,0,1)*clamp(un/.25,.2,1)*(e<2===d>0?1:.6);x=p[0]+lx*s*t.wid*.45+fx*t.r*.5*d;y=t.L-.03;z=p[2]+lz*s*t.wid*.45+fz*t.r*.5*d}}}}
        else{const r=sim.hull.rows[e-4];if(r.L>-1e8&&sim.sea.on){c.at([r.l[0]*1.9,sim.P.belly+.1,sim.P.nose],A);if(A[1]<r.L+.05){c.vel(A,V);fast=(V[0]-U[0])*fx+(V[2]-U[1])*fz;s=r.l[0]>0?1:-1;k=clamp((fast-1.7)/3.5,0,1)*clamp((r.L+sim.sea.crest-A[1])/.35,.2,1);x=A[0];y=r.L+.02;z=A[2]}}}
        this.wob[e]+=(Math.random()-.5)*.55-this.wob[e]*.25;const big=1+clamp(this.wob[e],-.4,.4),on_=k>.02&&this.gap[e]!==1;/* two empty columns at least between one sheet and the next */this.gap[e]=on_?0:Math.min(2,this.gap[e]+1);any||=on_;
        for(let r=0;r<Q;r++){const n=b+r,p=n*3;if(!on_){sl[p]=-1;sl[p+1]=r/(Q-1);sl[p+2]=this.col;continue}const u=r/(Q-1),j=big*(1+.16*(Math.random()-.5)),q=Math.sqrt(k)*fast*j,out=q*(.16+.62*Math.pow(u,.8)),up=q*(.12+.62*u*(1.25-.5*u)),on=fast*(e<4?.46:.6)*(1-.30*u);sp[p]=x+lx*s*u*.05;sp[p+1]=y;sp[p+2]=z+lz*s*u*.05;sv[p]=lx*s*out+fx*on*d;sv[p+1]=Math.min(5.2,up);sv[p+2]=lz*s*out+fz*on*d;sl[p]=.45+.55*k;sl[p+1]=u;sl[p+2]=this.col;
          if(r>2&&Math.random()<.2+.5*k)this.T.drop_(x,y+.05,z,sv[p]*1.15+(Math.random()-.5)*1.2,sv[p+1]*1.1+Math.random()*.9,sv[p+2]*1.15+(Math.random()-.5)*1.2,.9)}}
      this.flying=any?K:Math.max(0,this.flying-1);if(this.flying)this.stitch();this.fan.geometry.attributes.position.needsUpdate=this.fan.geometry.attributes.life.needsUpdate=true}
    else if(live){this.stitch();this.fan.geometry.attributes.position.needsUpdate=this.fan.geometry.attributes.life.needsUpdate=true}this.fan.visible=live>0}
  // where there's no sheet, its corners sit on the nearest ones that have some, so nothing gets stretched across the gap
  stitch(){const{E,K,Q,sp,sl}=this,w=Q*3,put=(a,b)=>{sp[a]=sp[b];sp[a+1]=sp[b+1];sp[a+2]=sp[b+2]};for(let e=0;e<E;e++)for(let r=0;r<Q;r++){const b=(e*K*Q+r)*3;let last=-1;for(let k=0;k<K;k++){const p=b+k*w;if(sl[p]>-1){if(last<k-1)for(let j=last<0?0:k-1;j<k;j++)put(b+j*w,p);last=k}else if(last>=0)put(p,b+last*w)}}}

  /* ---------- after ----------
     It runs off for a while when you're out of it, and out from under the doors if any got in */
  after(dt,sim){this.toss(dt,sim);this.bilge(dt,sim);const c=sim.ch,P=sim.P,S=sim.sea,T_=this.T;let deep=0;for(const r of sim.hull.rows)if(r.L>-1e8)deep=Math.max(deep,r.L-c.at(r.l,this.sa)[1]);if(deep>.02)this.left=Math.min(5,this.left+dt*4);else if(this.left>0){this.left-=dt;if(Math.random()<this.left*dt*9){const s=Math.random()<.5?1:-1,A=c.at([s*P.half*(.6+.38*Math.random()),P.rock,lerp(-P.tail,P.nose,Math.random())],this.sa);T_.drop_(A[0],A[1],A[2],c.v[0]*.8,-.2,c.v[2]*.8,.5)}}
    const h=P.shell;if(sim.bilge>.01&&h?.z&&S.in>-1e8)for(const s of[1,-1]){const A=c.at([s*P.half,h.y[0],lerp(h.z[0],h.z[1],.25+.5*Math.random())],this.sa),H=S.in-A[1],o=this.top(A[0],A[2]);if(H>.02&&o<A[1]&&Math.random()<dt*70*Math.sqrt(H)){const R=c.R;T_.drop_(A[0],A[1]+.02,A[2],c.v[0]+R[0]*s*(.3+H),.05,c.v[2]+R[6]*s*(.3+H),1.1)}}
    // a hot motor, and cold water
    if(!P.lanes&&S.on&&!sim.P.boat){const u=sim.under(),y=c.at([0,lerp(P.belly,P.hood,.35),P.axles[0].z],this.sa)[1],w=u>y;if(w&&!this.doused&&sim.temp>60)this.hiss=1.8;this.doused=w;if(this.hiss>0){this.hiss-=dt;if(Math.random()<dt*22*this.hiss&&T_.P.length<150){const A=c.at([(Math.random()-.5)*P.half*1.7,P.hood-.02,P.axles[0].z+(Math.random()-.4)*.7],this.sa),g=226+24*Math.random();T_.P.push({x:A[0],y:A[1],z:A[2],vx:c.v[0]*.4+(Math.random()-.5)*.5,vy:.9+Math.random(),vz:c.v[2]*.4+(Math.random()-.5)*.5,s:.2+.3*Math.random(),t:0,l:.8+.9*Math.random(),c:[g,g,g]})}}}else this.doused=false}
}
// is a spot inside a cab? One for the truck, and one for whatever it's pulling
Wake.CAB=`uniform mat4 cabM[2];uniform vec4 cabA[2],cabB[2];
bool inCab(vec3 p,int i){vec4 a=i==0?cabA[0]:cabA[1],b=i==0?cabB[0]:cabB[1];if(b.w<.5)return false;vec3 c=((i==0?cabM[0]:cabM[1])*vec4(p,1.)).xyz;return abs(c.x)<a.x&&c.z<a.y&&c.z>a.z&&c.y>(c.z<a.w?b.y:b.x)&&c.y<b.z;}
`;
