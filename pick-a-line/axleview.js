/* The axle you're building, on a pair of stands with the top cut off the middle and a slot down each tube, so you can see what's turning. Everything comes from the same choices
   the physics gets: ring gear size, tooth counts, shaft size, what's in the diff, what's at the ends. Metres. The axle runs along x and the cover faces +z. */
"use strict";
/* a: the axle as the rig has it. front: which end of the truck. o: { over: how far the middle sits to one side, portal, turned } in metres */
class AxleCut extends Cutout{
  constructor(a,front,o={}){super();this.a=a;this.front=front;this.H=Axle.house(a);this.d=Axle.tidy(a.design,a);this.steers=Axle.turns(a);this.t=a.track*IN;this.dx=o.over||0;this.up=(a.portal||0)*IN;this.th=0;this.sl=this.sr=0;this.turned=o.turned||0;this.mode='go';this.spinT=0;this.twist=0;
    const paint=AXPAINT[this.d.coat]?.[0]||AXPAINT.black[0],S={stock:'#96918a',cro:'#5a6166',m300:'#8d7850'}[this.d.steel],{mat,BRIGHT}=Jig;
    this.paints({cast:mat(paint,.7),plate:mat(shadeHex(paint,1.12),.6),cover:mat(shadeHex(paint,1.3),.45,{envMapIntensity:.8}),case_:mat('#6d7174',.55,{metalness:.2,envMapIntensity:.7}),shaft:mat(S,this.d.steel==='stock'?.55:.4,BRIGHT),lock:mat('#d89a4e',.45,BRIGHT)});
    this.build()}

  build(){const{H,d,m,a,t}=this,R=this.R=H.ring*IN/2,[od,wt]=H.tube,big=clamp(R/.108,.8,1.35);this.big=big;this.rt=(od/2+(d.tubes==='heavy'?.16:0))*IN;this.wt=(d.tubes==='heavy'?Math.max(.5,wt*1.5):wt)*IN;this.rs=SPLINES[d.spl].d/2*IN;this.n=SPLINES[d.spl].n;
    const ends=H.ends[this.steers?0:1];this.ends=ends;this.box=ends==='box';this.hw=R*.95;this.off=H.build==='top'?0:(Axle.pinion(a)*IN);this.xk=t/2-(ends==='ball'?.168:ends==='box'?.150:.178)*lerp(1,big,.5);this.kb=lerp(1,big,.6);this.xe=this.steers||this.box?this.xk-(ends==='ball'||this.box?0:.075*big):t/2-.040-this.far_(this.kb)-(ends==='semi'?.020:0);
    const i=Axle.inner(a);[this.Nr,this.Np]=H.build==='top'?[45,14]:Axle.teeth(i);this.i=this.Nr/this.Np;
    this.hub=this.box?-this.up:0;this.low=-(R+.03)-(H.build==='top'?-.02:0);this.legs=.60+(this.box?.10:0);this.ground=-this.legs;
    if(H.build==='top')this.topload();else this.middle();this.tubes();for(const s of[1,-1])this.side(s);this.stands();this.chips();this.pose()}

  /* ---------- the middle: housing, ring gear, pinion ---------- */
  middle(){const{R,hw,dx,H,d,m,rt,big,off:e,i}=this,drop=H.build==='drop',rb=rt*1.42,Rm=R+.021*big,zc=drop?1:Math.max(R*.44,rb*1.03),wall=.011*big,xs=[-1,-.9,-.75,-.55,-.3,0,.3,.55,.75,.9,1],pr=s=>rb+(Rm-rb)*Math.pow(1-Math.pow(Math.abs(s),3.4),.52),cutLow=d.shave&&H.shave?H.shave*IN:0;
    // how far out the shell goes at any spot around it. Flat across the bottom if that's been cut off
    const shape=(x,r,q)=>{const y=Math.sin(q),z=Math.cos(q);let k=drop&&z>0?1-.10*z*z:1;if(z<0)k*=1+.05*z*z;let v=r*k;if(cutLow&&y<0){const most=(Rm-cutLow*1.02)/-y;v=Math.min(v,most)}return v};
    this.shell=this.bit(K=>{const out=xs.map(s=>[s*hw,pr(s)]),n=out.length,poly=[...out,...out.slice().reverse().map(([x,r])=>[x,Math.max(rt-this.wt,r-wall)])],split=(g,f)=>{const P=g.attributes.position.array,A=[],B=[];for(let j=0;j<P.length;j+=9){const z=[P[j+2],P[j+5],P[j+8]],t=P.slice(j,j+9),put_=(L,c)=>{for(let q=2;q<9;q+=3)t[q]=c(z[(q-2)/3]);L.push(...t)};if(Math.min(...z)<zc)put_(A,v=>Math.min(v,zc));if(Math.max(...z)>zc)put_(B,v=>Math.max(v,zc))}f(A,B)};
      const q=Cog.turn(poly,PI,TAU,44,Cog.X,(x,r,q,j)=>{const o=j<n;return[x,o?shape(x,r,q):Math.min(shape(x,pr(x/hw),q)-(Math.cos(q)*pr(x/hw)>zc?.004:wall),shape(x,r,q))]});split(q.skin,(A,B)=>{K.add(m.cast,tri3(A),dx);if(B.length)K.add(m.cover,tri3(B),dx)});K.add(m.cut,q.cut,dx);
      // the flange the cover bolts to, and the bolts
      if(!drop){const o=[],f=[],w=s=>{const r=pr(s);return r>zc?Math.sqrt(r*r-zc*zc):0};let e0=.5,e1=1;for(let j=0;j<24;j++){const c=(e0+e1)/2;pr(c)>zc?e0=c:e1=c}for(let j=0;j<=20;j++){const s=e0*Math.sin(lerp(-PI/2,PI/2,j/20)),y=w(s);f.push([s*hw,-Math.min(y,cutLow?Rm-cutLow:9)])}const O=f.map(([x,y])=>[x*1.07,y*1.07-.006]),I=f.map(([x,y])=>[x*.94,y*.94]),pl=[[O[0][0],0],...O,[O.at(-1)[0],0],[I.at(-1)[0],0],...I.slice().reverse(),[I[0][0],0]];K.add(m.cast,Slice.solid(pl,zc+.0026,zc-.011*big),dx);K.add(m.cover,Slice.solid(pl,zc+.0065,zc+.0025),dx);
        const nb=H===HOUSES['14 bolt']?7:5;for(let j=0;j<nb;j++){const s=(j+.5)/nb*(O.length-1),q=Math.floor(s),u=s-q,x=lerp(O[q][0],O[q+1][0],u)*.965,y=lerp(O[q][1],O[q+1][1],u)*.965;Jig.bolt(K,[dx+x,y+.003,zc+.0065],'z',.0085)}}
      // the third member: a flange with nuts around it, and ribs running down to the pinion
      else{const z=-Rm*.62,r=Math.sqrt(Math.max(.001,(Rm*1.04)**2-z*z)),half=(r0,r1,z0,z1,mt)=>{const p=Slice.solid([...Slice.arc(0,0,r1,PI,TAU,18),...Slice.arc(0,0,r0,TAU,PI,18)],z0,z1);K.add(mt,p,dx)};half(r*.90,r*1.16,z+.008,z-.004,m.cast);half(r*.70,r*1.15,z-.0045,z-.014,m.case_);for(let j=0;j<6;j++){const q=PI+(j+.5)/6*PI;Jig.bolt(K,[dx+Math.cos(q)*r*1.07,Math.sin(q)*r*1.07,z-.014],'-z',.0085,{stud:.005})}for(let j=0;j<5;j++){const q=PI+(j+.5)/5*PI;K.add(m.case_,bar([Math.cos(q)*r*.98,Math.sin(q)*r*.98,z-.012],[Math.cos(q)*R*.50,e+Math.sin(q)*R*.46,z-R*.52],.008,.022),dx)}}
      // saddles: what holds the carrier up
      for(const s of[1,-1]){const x=s*hw*.70,ri=R*.40,ro=pr(.70+.012*big/hw)-wall*.75;const q=Cog.turn([[x-.011*big,ri],[x-.011*big,ro],[x+.011*big,ro],[x+.011*big,ri]],PI,TAU,24,Cog.X,(x,r,q)=>[x,r>ri*1.1?shape(x,r,q)-.001:r]);K.add(drop?m.case_:m.cast,q.skin,dx);K.add(m.cut,q.cut,dx);Jig.cup(K,x,R*.28,ri,.020*big,{taper:-s,a0:PI,a1:TAU,p:[dx,0,0]})}
      // the snout the pinion runs in, cut level with the pinion
      const z0=-Rm*(drop?.72:.90),L=this.L=z0-R*1.18,r1=R*.60,r2=R*.40,b1=R*.42,b2=R*.31,poly2=[[z0,r1*1.12],[lerp(z0,L,.25),r1],[lerp(z0,L,.62),r2*1.06],[L,r2],[L,b2*.78],[L+.012*big,b2*.78],[L+.012*big,b2],[L+.034*big,b2],[L+.036*big,b2*.86],[lerp(z0,L,.34),b1*.84],[lerp(z0,L,.32),b1],[z0+.001,b1]];
      const w=Cog.turn(poly2,PI,TAU,30,Cog.Z);K.add(drop?m.case_:m.cast,w.skin,dx,e);K.add(m.cut,w.cut,dx,e);this.zb1=lerp(z0,L,.20);this.zb2=L+.022*big;const rs=this.rp=Math.min(R*.235,rb*1.02),o={a0:PI,a1:TAU,at:Cog.Z,p:[dx,e,0]};Jig.cup(K,this.zb1,rs,b1,.024*big,{...o,taper:1});Jig.cup(K,this.zb2,rs*.74,b2,.019*big,{...o,taper:-1});this.ry=b2*.46;Jig.seal(K,L+.0065*big,this.ry,b2*.78,.0095*big,o);
      // gear oil, up to where the plug is
      {const y=-R*.46,zz=[],x1=hw*.62;for(let j=0;j<=12;j++){const s=lerp(-.96,.96,j/12),r=pr(s*.8)-wall-.002,h=Math.sqrt(Math.max(0,r*r-y*y));zz.push([s*x1,h])}const p=[];for(let j=0;j<12;j++){const[A,B]=[zz[j],zz[j+1]];p.push(A[0],y,A[1]*(drop?.9:1),B[0],y,B[1]*(drop?.9:1),B[0],y,-B[1],A[0],y,A[1]*(drop?.9:1),B[0],y,-B[1],A[0],y,-A[1])}K.add(m.oil,tri3(p),dx)}});
    this.gears()}
  /* the ring, the pinion, and what's bolted to the ring. gone: teeth that broke off */
  gears(gone){const{R,hw,dx,m,big,off:e,i,Nr,Np,d,a}=this,A=R*.70,tw=.74,k=1/i,mid=(A+R)/2,th=R*.17;for(const g of[this.car,this.pin])if(g){this.root.remove(g);g.traverse(o=>o.geometry?.dispose())}
    // where they touch: the pinion's off to one side of center, so it meets the ring a bit past the middle
    const zc=-Math.sqrt(mid*mid-e*e),qc=Math.atan2(e,zc),p0=qc*Nr/TAU;this.lag=(p0+.5)*TAU/Np;
    this.car=this.bit((K,g)=>{const x0=k*R,xb=x0+th;K.add(m.gear,Cog.cone(Nr,A,R,k,{twist:tw,hand:1,only:gone&&(t=>!gone(t))}));if(gone)K.add(m.raw,Cog.cone(Nr,A,R,k,{twist:tw,hand:1,gone,only:gone}));K.add(m.gear,Cog.turn([[k*A+.004,A*.985],[k*R+.004,R*.985],[x0+.006,R*.99],[xb,R*.95],[xb,A*.80],[k*A+.004,A*.80]],0,TAU,Nr).skin);const nb=R>.12?12:10;Jig.bolts(K,nb,[xb+.0118*big,0,0],A*.90,'x',.0088*big,{m:m.dark});
      this.carrier(K,g,xb);for(const s of[1,-1])Jig.race(K,s*hw*.70,R*.28,R*.40,.020*big,{taper:-s})});this.car.position.x=dx;
    this.pin=this.bit(K=>{const z=r=>-Math.sqrt(Math.max(0,r*r-e*e)),f=(ax,r,q)=>Cog.Z(-ax,r,q),ra=k*A,rb=k*R,za=z(A),zb=z(R),st=5,P=[];
      // its cone follows the ring's teeth exactly, so where they meet they roll together
      {const N=Np,D=TAU/N,F=[-.5,-.30,-.16,0,.16,.30],G=[-1,-1,.92,1,.92,-1],S=[];for(let j=0;j<=st;j++){const r=lerp(A,R,j/st),rp=k*r,h=.62*TAU*r/Nr*.5,o=tw*Math.log(r/mid)*i,zz=z(r);S.push((c,t,g)=>{const y=(g??G[c])*h;return Cog.Z(zz-y*k*.6,rp+y,(t+F[c])*D+o)})}const q=(A,B,C,D)=>P.push(...A,...B,...C,...A,...C,...D);for(let t=0;t<N;t++)for(let c=0;c<6;c++){const e=c<5?[c+1,t]:[0,t+1];for(let j=0;j<st;j++)q(S[j](c,t),S[j](e[0],e[1]),S[j+1](e[0],e[1]),S[j+1](c,t));for(const j of[0,st]){const c0=[0,0,z(j?R:A)];P.push(...S[j](c,t),...S[j](e[0],e[1]),...c0)}}}
      K.add(m.gear,tri3(P));const rs=this.rp,z1=this.zb1,z2=this.zb2,L=this.L,r1=R*.42,r2=R*.31;K.add(m.gear,Cog.turn([[zb+.002,0],[zb+.002,rb*.92],[z1+.014*big,Math.max(rs,rb*.86)],[z1+.012*big,rs],[z1-.018*big,rs],[lerp(z1,z2,.45),rs*.94],[z2,rs*.74],[L-.035*big,rs*.70],[L-.035*big,0]],0,TAU,18,Cog.Z).skin);if(this.H.bear>1&&this.H.build==='drop')K.add(m.steel,Cog.ring(za+.002,za+.022,0,ra*.62,14,Cog.Z));
      Jig.race(K,z1,rs,r1,.024*big,{taper:1,at:Cog.Z});Jig.race(K,z2,rs*.74,r2,.019*big,{taper:-1,at:Cog.Z});K.add(m.steel,Cog.ring(lerp(z1,z2,.80),lerp(z1,z2,.22),rs*.95,rs*1.12,16,Cog.Z));this.yoke(K,L,big)});this.pin.position.set(dx,e,0)}
  // where the driveshaft bolts on, and enough of the driveshaft to see that it does
  yoke(K,L,k){const{m}=this,rc=.0135*k,wd=.082*k,r=this.ry||.024*k;K.add(m.dark,Cog.ring(L-.010*k,L+.024*k,r*.5,r,18,Cog.Z));Jig.aimed(K,[0,0,L-.006*k-rc*3-.022],'-z',Q=>Jig.ujoint(Q,rc,wd,{r:.030*k,t:.0022,l:.105}))}

  /* what's in the diff. Half its case is cut off so you can see what kind it is */
  carrier(K,g,xb){const{R,hw,m,big,a,n,rs}=this,k=a.diff,rc=R*.56,x0=-R*.44,x1=Math.min(xb+.004,R*.62),rn=R*.28,wall=.010*big,half=PI*.74;
    if(k==='spool'){K.add(m.steel,Cog.turn([[-hw*.78,rs*1.04],[-hw*.78,rn],[-R*.20,rn],[-R*.12,R*.40],[xb-.006,R*.44],[xb,R*.68],[xb+.012*big,R*.68],[xb+.014*big,rn],[hw*.78,rn],[hw*.78,rs*1.04]],0,TAU,30).skin);for(let j=0;j<6;j++)K.add(m.black,put(cyl(R*.075,.002,12),0,0,0,0,0,PI/2),...Cog.X(xb+.0135*big,R*.54,j/6*TAU+.3));this.spiders=null;return}
    const q=Cog.turn([[x0-.02,rn],[x0-.004,rc*.80],[x0+.012,rc],[x1-.012,rc*1.02],[xb,R*.70],[xb+.011*big,R*.72],[xb+.012*big,rn],[xb+.012*big,rs*1.6],[xb+.002,rs*1.6],[xb+.002,rc-wall],[x0+.010,rc-wall],[x0+.006,rs*1.6],[x0-.02,rs*1.6]],-half/2+PI/2,half/2+PI/2,30);K.add(k==='selectable'?m.dark:m.case_,q.skin);K.add(m.cut,q.cut);for(const s of[1,-1])K.add(m.case_,Cog.ring(s>0?xb+.01*big:-hw*.78,s>0?hw*.78:x0-.018,rs*1.3,R*.28,20));K.add(m.black,put(cyl(rs*1.02,.0006,18),0,0,0,0,0,PI/2),hw*.7805,0,0);
    const c=this.cx=(x0+x1)/2-.002,ro=rc*.76,ri=ro*.52,Ns=16,Nd=10,kk=Nd/Ns;this.sg={c,ro,ri,Ns,Nd,kk};
    if(k==='auto'){// no spiders at all: a driver in the middle with dogs on both faces, and a clutch each side that jumps out when its tire wants to go faster
      K.add(m.dark,Cog.turn([[c-.012*big,rs*1.35],[c-.012*big,ro*.98],[c+.012*big,ro*.98],[c+.012*big,rs*1.35]],0,TAU,26).skin);for(const s of[1,-1])for(let j=0;j<16;j++){const u=j/16*TAU;K.add(m.dark,put(chunk(.009*big,ro*.10,ro*.30,.001),0,0,0,-u+PI/2),...Cog.X(c+s*.0155*big,ro*.80,u))}for(let j=0;j<4;j++)K.add(m.steel,put(cyl(ro*.10,rc*.36,8),0,0,0,-(j/4*TAU)+PI/2),...Cog.X(c,rc*.80,j/4*TAU));this.spiders=null}
    else{// two little gears on a pin. They're why one tire can turn faster than the other
      K.add(m.steel,put(cyl(rs*.52,rc*1.98,12),0,0,0,PI/2),c,0,0);this.spiders=[0,1].map(j=>this.bit(Q=>{const f=(ax,r,q)=>[r*Math.cos(q),r*Math.sin(q),(j?-1:1)*ax];Q.add(m.gear,Cog.cone(Nd,ri*kk,ro*kk,1/kk,{at:f,st:2,deep:.55}));Q.add(m.gear,Cog.turn([[ri+.002,rs*.56],[ri+.002,ri*kk*.80],[ro+.001,ro*kk*.92],[ro+.010*big,ro*kk*.70],[ro+.010*big,rs*.56]],0,TAU,18,f).skin);if(k==='welded')for(let u=0;u<14;u++)Q.add(m.weld,blob(.0062*big*(.8+.5*h2(u,4)),0),...f(lerp(ri,ro,.3+.6*h2(u,7)),lerp(ri,ro,.5)*kk*1.08,u/14*TAU))},g));for(const s of this.spiders)s.position.x=c;
      if(k==='lsd')for(const s of[1,-1])for(let j=0;j<4;j++)K.add(j%2?m.steel:m.brass,Cog.ring(c+s*(ro*kk+.0075*big+j*.0032*big),c+s*(ro*kk+.0098*big+j*.0032*big),rs*1.7,ro*(j%2?1.0:.93),24));
      if(k==='selectable'){this.slide=this.bit(Q=>{Q.add(m.lock,Cog.ring(-.007*big,.007*big,ro*.80,rc-wall*1.15,26));for(let j=0;j<22;j++){const u=j/22*TAU;Q.add(m.lock,put(chunk(.013*big,.0055*big,.006*big,.001),0,0,0,-u),...Cog.X(0,ro*.785,u))}},g);this.slide.position.x=c+ro*kk+.016*big;this.slideAt=[c+ro*kk+.020*big,c+ro*kk+.006*big]}else this.slide=null}}

  /* ---------- Rockwell: the gears sit on top, and there are two steps ---------- */
  topload(){const{R,dx,m,rt,big}=this,hw=this.hw=R*.80,Rb=R*.74,yb=R*.92,rs=this.rs,N2=14,r2=R*N2/45,ri=R*.52,Np=11,Nb=23,kb=Np/Nb;this.i2=[45/14,Nb/Np];const wall=.012*big,pr=s=>rt*1.35+(R*.72-rt*1.35)*Math.pow(1-Math.pow(Math.abs(s),3.2),.5),xs=[-1,-.86,-.6,-.3,0,.3,.6,.86,1];this.low=-R*.74;
    this.shell=this.bit(K=>{// a shallow pan of a housing with a flange on top
      const o=xs.map(s=>[s*hw,pr(s)]),poly=[...o,...o.slice().reverse().map(([x,r])=>[x,Math.max(rt-this.wt,r-wall)])],q=Cog.turn(poly,PI*1.0,TAU,34);K.add(m.cast,q.skin,dx);K.add(m.cut,q.cut,dx);for(const s of[1,-1]){K.add(m.cast,chunk(.018,.05,R*1.5,.004),dx+s*hw*.72,-.022,0);Jig.cup(K,dx+s*hw*.72,rs*1.35,R*.34,.022*big,{taper:-s,a0:PI,a1:TAU})}
      // the hat, with this side of it sawn off
      const y0=.004,y1=yb+Rb*.82,z=R*1.02;K.add(m.cast,chunk(hw*2.2,.016,z*2.02,.004),dx,y0,0);K.add(m.black,chunk(hw*1.62,.018,z*1.70,.002),dx,y0,0);for(const s of[1,-1])for(let i=0;i<4;i++)Jig.bolt(K,[dx+s*hw*1.02,y0+.008,lerp(-z*.86,z*.86,i/3)],'y',.0085);
      K.add(m.case_,chunk(hw*1.55,y1,.014,.004),dx,y1/2,-z*.80);const yj=R*.66+R*.66*N2/45,xw=hw*.76;for(const s of[1,-1]){const o=[[-z*.80,.01],[-z*.80,y1],[-z*.25,y1],[z*.42,yb*.72],[z*.42,.01]],w=(g,mt)=>K.add(mt,put(g,0,0,0,0,-PI/2),dx),a=s*xw+.007,b=s*xw-.007;w(Slice.face(o,[],a),m.case_);w(Slice.face(o,[],b),m.case_);w(Slice.side(o.slice(0,3),a,b,false),m.case_);w(Slice.side(o.slice(2),a,b,false),m.cut);
        // the ends of the cross shaft run in bosses, with a cap over each
        K.add(m.case_,Cog.turn([[s*xw,0],[s*xw,R*.27],[s*(xw+.022),R*.25],[s*(xw+.022),R*.21],[s*(xw+.028),R*.20],[s*(xw+.028),0]],0,TAU,20).skin,dx,yj);Jig.bolts(K,6,[dx+s*(xw+.022),yj,0],R*.235,s>0?'x':'-x',.0052)}
      K.add(m.case_,chunk(hw*1.52,.014,z*.56,.002),dx,y1,-z*.52);K.add(m.cut,chunk(hw*1.515,.0136,.0016,.0002),dx,y1,-z*.24);
      K.add(m.case_,Cog.turn([[-z*.80,.027],[-z*.80,R*.36],[-z*1.20,R*.29],[-z*1.22,.027]],0,TAU,22,Cog.Z).skin,dx+hw*.18,yj);Jig.bolts(K,6,[dx+hw*.18,yj,-z*.80-.013],R*.385,'-z',.0062);K.add(m.case_,Cog.ring(-z*.80-.013,-z*.80,.03,R*.44,22,Cog.Z),dx+hw*.18,yj)});
    // big gear on the diff, small one above it on the same shaft as the bevel
    this.Nr=45;this.car=this.bit((K,g)=>{K.add(m.gear,Cog.spur(45,R*.66,-.026*big,.026*big));K.add(m.gear,Cog.ring(-.020*big,.020*big,R*.40,R*.60,40));for(const e of[1,-1])Jig.bolts(K,10,[e*.020*big,0,0],R*.50,e>0?'x':'-x',.0085*big,{m:m.dark});this.small=1;const keep=[this.R,this.hw];this.R=R*.62;this.carrier(K,g,.026*big);[this.R,this.hw]=keep;for(const s of[1,-1])Jig.race(K,s*hw*.72,rs*1.35,R*.34,.022*big,{taper:-s})});this.car.position.x=dx;
    const rd=R*.66*N2/45;this.jack=this.bit(K=>{K.add(m.gear,Cog.spur(N2,rd,-.028*big,.028*big));K.add(m.gear,Cog.ring(-.026*big,.026*big,0,rd*.86,18));K.add(m.steel,put(cyl(rd*.42,hw*1.50,12),0,0,0,0,0,PI/2));const A=Rb*.46,B=Rb*.72,x=hw*.18;K.add(m.gear,put(Cog.cone(Nb,A,B,kb,{twist:.6,hand:1}),x,0,0));K.add(m.gear,Cog.turn([[x+kb*A+.003,rd*.4],[x+kb*A+.003,A*.98],[x+kb*B+.003,B*.98],[x+kb*B+.020,B*.93],[x+kb*B+.020,rd*.4]],0,TAU,26).skin)});this.jack.position.set(dx,R*.66+rd,0);const yj=R*.66+rd;
    this.pin=this.bit(K=>{const A=Rb*.46,B=Rb*.72,f=(ax,r,q)=>Cog.Z(-ax,r,q);K.add(m.gear,Cog.cone(Np,A*kb,B*kb,1/kb,{at:f,twist:.6/kb,hand:1}));K.add(m.gear,Cog.turn([[-A,0],[-A,A*kb*.9],[-B,B*kb*.9],[-B-.012,B*kb*.8],[-B-.014,.022],[-R*1.42,.021],[-R*1.42,0]],0,TAU,16,Cog.Z).skin);this.yoke(K,-R*1.24,big)});this.pin.position.set(dx+hw*.18,yj,0);this.lag=PI/Np;this.off=yj}

  /* ---------- the tubes, the truss, the shafts in them ---------- */
  tubes(){const{rt,wt,hw,dx,xe,m,d,big}=this,A0=-.10,A1=1.70;this.pipes=this.bit(K=>{for(const s of[1,-1]){const xa=dx+s*hw*(.97),xb=s*xe,o=s>0?1:-1,l=Math.abs(xb-xa),slot=xb-s*Math.min(.085,l*.25),wall=(r1,r0,x0,x1,a0,a1,mt,cut)=>{const q=Cog.turn([[x0,r0],[x0,r1],[x1,r1],[x1,r0]],a0,a1,26);K.add(mt,q.skin);if(q.cut)K.add(cut||m.cut,q.cut)};
        // most of it has a quarter missing. The last few inches are whole
        wall(rt,rt-wt,xa,slot,A1,TAU+A0,m.cast);wall(rt,rt-wt,slot,xb,0,TAU,m.cast);{const e=Cog.turn([[slot-s*.0010,rt-wt],[slot-s*.0010,rt],[slot,rt],[slot,rt-wt]],A0,A1,12);K.add(m.cut,e.skin)}
        if(d.tubes==='sleeve'){const r=rt-wt-.0004,w=.0062;wall(r,r-w,xa,slot-s*.004,A1+.10,TAU+A0-.10,m.steel,m.raw)}
        // weld where it goes into the middle
        Jig.bead(K,xa+s*.007,rt,.0052,{a0:A1,a1:TAU+A0});
        if(d.tubes==='truss'){// a plate on edge with holes in it, boxed in along the top
          const h=.070*big,z=-rt*.18,x0=xa+s*.004,x1=slot-s*.012,y0=rt*.96,L=Math.abs(x1-x0),pts=[[0,0],[0,h*1.12],[L*.10,h*1.12],[L*.86,h*.72],[L,.004],[L,0]],holes=[],n=Math.max(1,Math.round((L-.06)/.105));for(let j=0;j<n;j++){const c=L*.06+(j+.5)*(L*.80)/n,hh=lerp(1.0,.66,c/L)*h,r=Math.min(hh*.29,.021);holes.push(Slice.ring(c,hh*.50+.002,r,14))}for(const u of[1,-1])K.add(m.plate,put(Slice.solid(pts,.0024,-.0024,holes),0,0,0,0,s>0?0:PI),x0,y0,z+u*rt*.46);
          K.add(m.plate,sheet([0,1].map(u=>[[0,h*1.12],[L*.10,h*1.12],[L*.86,h*.72],[L,.004]].map(([x,y])=>[x0+s*x,y0+y+.001,z+(u?1:-1)*rt*.52]))));K.add(m.cut,chunk(.0025,h*1.12,rt*.97,.0004),x0-s*.001,y0+h*.56,z)}}});
    // left and right turn on their own
    this.half=[1,-1].map(s=>{const g=new T.Group();this.root.add(g);g.position.x=0;this.shaftIn(g,s);return g})}
  // the inner shaft on one side: splines, a neck, a long run, and a line of paint down it so you can see it turn and see it twist
  shaftIn(g,s){const{rs,n,m,dx,a,big,box}=this,end=this.steers&&!box?this.xk-.030*big:box?this.xk+.004:this.t/2-(this.ends==='semi'?.046:.028),c=this.cx||0,xi=dx+s*(a.diff==='spool'?.006:.020*big)+(a.diff==='spool'?0:c),x1=s*end;g.clear();
    const old=this.steers?1:1,L=Math.abs(x1-xi),X0=xi,K=new Kit(-.1,.1),sp=Math.min(.062*big,L*.3),neck=xi+s*(sp+.004),body=(p,q)=>K.add(m.shaft,Cog.turn([[p,0],[p,rs*.90],[p+s*.012,rs*.985],[q-s*.012,rs*.985],[q,rs*.96],[q,0]],0,TAU,16).skin);
    if(this.snapped===s){const f=s*Math.max(s*neck+.012,s*dx+this.hw+.035);K.add(m.shaft,Cog.splines(n,rs,Math.min(xi,neck),Math.max(xi,neck)));K.add(m.shaft,Cog.ring(Math.min(neck,f),Math.max(neck,f),0,rs*.95,16));this.jag(K,f,s,1);K.nooks(.03);const g1=g.userData.stub=new T.Group();K.into(g1);g.add(g1);const g2=this.loose=new T.Group();const J=new Kit(-.1,.1),b=f+s*.016;J.add(m.shaft,Cog.turn([[b,0],[b,rs*.90],[b+s*.012,rs*.985],[x1-s*.012,rs*.985],[x1,rs*.96],[x1,0]],0,TAU,16).skin);this.jag(J,b,-s,2);J.nooks(.03);J.into(g2);g.add(g2);this.paint(g2,b+s*.004,x1-s*.012,s,true);this.hold(g,s);return}
    K.add(m.shaft,Cog.splines(n,rs,Math.min(xi,neck),Math.max(xi,neck)));body(neck,x1);K.nooks(.03);K.into(g);this.paint(g,neck+s*.014,x1-s*.012,s);this.hold(g,s)}
  // what the shaft's splined into: a side gear, or half of a locker
  hold(g,s){const{m,a,rs,dx,sg,big}=this;if(a.diff==='spool'||!sg)return;const{c,ro,ri,Ns,kk}=sg,f=(ax,r,q)=>[dx+c+s*ax,r*Math.sin(q),r*Math.cos(q)],K=new Kit(-.1,.1),dead=a.diff==='auto';
    if(dead){K.add(m.gear,Cog.turn([[.021*big,rs*1.02],[.021*big,ro*.97],[.040*big,ro*.92],[.046*big,rs*1.5],[.052*big,rs*1.02]],0,TAU,26,f).skin);for(let j=0;j<16;j++){const u=(j+.5)/16*TAU;K.add(m.gear,put(chunk(.008*big,ro*.10,ro*.28,.001),0,0,0,-u+PI/2),...f(.0175*big,ro*.80,u))}}
    else{const gone=this.stripped==='diff'&&s>0?t=>t%5<2:undefined;K.add(m.gear,Cog.cone(Ns,ri,ro,kk,{at:f,st:2,deep:.55,gone}));K.add(m.gear,Cog.turn([[ri*kk+.002,rs*1.02],[ri*kk+.002,ri*.92],[ro*kk+.002,ro*.95],[ro*kk+.008*big,ro*.90],[ro*kk+.012*big,rs*1.5],[ro*kk+.026*big,rs*1.4],[ro*kk+.026*big,rs*1.02]],0,TAU,26,f).skin);if(a.diff==='selectable'&&s>0)for(let j=0;j<22;j++){const u=j/22*TAU;K.add(m.gear,put(chunk(.006*big,.0055*big,.006*big,.001),0,0,0,-u),...f(ro*kk+.007*big,ro*.90,u))}}
    K.nooks(.03);const q=new T.Group();K.into(q);g.add(q);g.userData.end=q}
  jag(K,x,s,seed){const{rs,m}=this,p=[],n=14,v=i=>Cog.X(x+s*(.002+.010*h2(i%n,seed)),rs*(.70+.18*h2(i%n,seed+4)),i/n*TAU),c=Cog.X(x+s*.006,0,0);for(let i=0;i<n;i++)p.push(...v(i),...v(i+1),...c,...Cog.X(x,rs*.9,i/n*TAU),...Cog.X(x,rs*.9,(i+1)/n*TAU),...v(i+1),...Cog.X(x,rs*.9,i/n*TAU),...v(i+1),...v(i));K.add(m.raw,tri3(p))}
  // the line of paint. It's drawn again whenever the shaft's wound up a different amount
  paint(g,x0,x1,s,loose){const n=36,geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*54),3));geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*54).fill(.95),3));const k=new T.Mesh(geo,this.m.stripe);k.frustumCulled=false;g.add(k);const w={k,x0,x1,n,s,loose};(this.lines??=[])[s>0?0:1]=w;this.wind(w,0)}
  wind(w,deg){const P=w.k.geometry.attributes.position,p=P.array,r=this.rs*.985+.0006,h=.0052/r,tw=-deg*DEG,v=(i,e)=>{const u=i/w.n,q=PI/2+tw*(1-u)+h*(e/1.5-1);return Cog.X(lerp(w.x0,w.x1,u),r,q)};let o=0;for(let i=0;i<w.n;i++)for(let c=0;c<3;c++)for(const[j,e]of[[i,c],[i+1,c],[i+1,c+1],[i,c],[i+1,c+1],[i,c+1]]){const q=v(j,e);p[o++]=q[0];p[o++]=q[1];p[o++]=q[2]}P.needsUpdate=true;w.k.geometry.computeVertexNormals()}

  /* ---------- what's at the ends ---------- */
  side(s){if(this.box)return this.portal(s);if(this.steers)return this.ends==='ball'?this.closed(s):this.open_(s);return this.straight(s)}
  // from the face the wheel sits on back to the face the brake's bolted to
  far_(k){return .034*k+.012*k+.043}
  // the hub and the disc on it, with the wheel's face at x. kind: what's in the middle of it. Goes on whatever turns
  hub_(K,s,x,k,kind){const{m,H}=this,n=H.lugs,r=Math.min({5:.0571,6:.0698,8:.0826}[n]||.088,.0700*k+.006),hat=r+.021;Jig.aimed(K,[x,0,0],s>0?'x':'-x',Q=>{Jig.hub(Q,{n,r,kind,k:lerp(1,k,.6),nuts:false});Jig.disc(Q,{R:.150*k,hat,back:.034*k,th:.024*k,bore:.030});Q.add(m.dark,Cog.turn([[-.0068,0],[-.0068,r+.012],[-.017,r+.012],[-.021,.046],[-.056*k,.042],[-.056*k,0]],0,TAU,24).skin)})}
  // the part of the brake that stays put. arm: how far out from the middle whatever it's bolted to is
  calip_(K,s,x,k,{y=0,arm=.052}={}){Jig.caliper(K,{x:x-s*.034*k,y,R:.150*k,th:.024*k,s,q:PI-.30,k,arm})}
  straight(s){const{m,rt,wt,xe,t,rs,ends,kb:k}=this,x=s*(t/2-.040),i=s>0?0:1,xf=x-s*this.far_(k);
    this.bit(K=>{const xb=s*xe;if(ends==='semi'){// one bearing right behind the flange
        K.add(m.cast,Cog.turn([[xb-s*.018,rt*.9],[xb-s*.012,.049*k],[xf,.050*k],[xf,.038*k],[xb-s*.010,.036*k]],0,TAU,24).skin);K.add(m.cast,put(chunk(.012,.124*k,.124*k,.006),0,0,0,PI/4),xf-s*.0062,0,0);K.add(m.dark,Cog.turn([[xf,rs*1.12],[xf,.058*k],[xf+s*.004,.058*k],[xf+s*.007,.030*k],[xf+s*.007,rs*1.12]],0,TAU,24).skin);Jig.bolts(K,4,[xf+s*.0038,0,0],.0490*k,s>0?'x':'-x',.0085,{a:0})}
      else{// the tube carries the wheel and the shaft only turns it
        K.add(m.cast,Cog.turn([[xb-s*.020,rt*.92],[xb-s*.012,.062*k],[xb,.062*k],[xb,.040*k],[x-s*.052*k,.034*k],[x-s*.052*k,rs*1.25],[xb-s*.016,rs*1.25]],0,TAU,24).skin);Jig.bolts(K,8,[xb-s*.012,0,0],.053*k,s>0?'-x':'x',.0075)}
      this.calip_(K,s,x,k,{arm:.055})});
    // the hub turns with its shaft
    const g=this.bit(K=>this.hub_(K,s,x,k,ends==='semi'?'semi':'full'),this.half[i]);g.userData.keep=true;(this.hubs??=[])[i]=g}

  /* an open knuckle: a C on the end of the tube, a joint you can see, and a hub that swings */
  open_(s){const{m,rt,big,xe,xk,t,ends,d}=this,i=s>0?0:1,k=lerp(1,big,.75),king=ends==='king',h=(king?.112:.098)*k,X=s*xk,xh=s*(t/2-.036),J=this.jt=(big>1.05?.041:.0335);
    this.bit(K=>{// inner C
      const xb=s*xe;K.add(m.cast,Cog.turn([[xb-s*.030,rt*.99],[xb-s*.030,rt*1.22],[xb+s*.004,rt*1.30],[xb+s*.010,rt*1.24],[xb+s*.010,rt*.80],[xb-s*.004,rt*.76]],0,TAU,24).skin);for(const u of[1,-1]){K.add(m.cast,Slice.solid([[xb-s*.024,u*rt*.9],[xb-s*.020,u*(h*.72)],[X-s*.034*k,u*(h+.012)],[X+s*.018*k,u*(h+.012)],[X+s*.018*k,u*(h-.010)],[X-s*.022*k,u*(h-.012)],[xb+s*.012,u*rt*.9]],.026*k,-.026*k));K.add(m.cast,cyl(.027*k,.026,16),X,u*h,0)}});
    const g=new T.Group();g.position.set(X,0,0);this.root.add(g);(this.knuckles??=[])[i]=g;
    this.bit(K=>{// the knuckle, in its own space with the steering axis through the middle
      const y=h-.024*k,p=[[s*.052*k,-y-.004],[s*.052*k,y+.004],[s*.018*k,y+.012],[-s*.016*k,y+.010],[-s*.016*k,y-.012],[s*.012*k,y-.016],[s*.028*k,y-.034*k],[s*.028*k,-y+.034*k],[s*.012*k,-y+.016],[-s*.016*k,-y+.012],[-s*.016*k,-y-.010],[s*.018*k,-y-.012]];K.add(m.iron,Slice.solid(p,.030*k,-.030*k));const F=Math.abs(xh-X)-this.far_(k),f0=Math.min(.034*k,F-.010);K.add(m.iron,Cog.ring(Math.min(s*f0,s*F),Math.max(s*f0,s*F),.030*k,.064*k,24));for(const u of[1,-1]){if(king){K.add(m.iron,cyl(.034*k,.040*k,16,.026*k),0,u*(h+.012+.020*k),0);K.add(m.steel,cyl(.036*k,.007,16),0,u*(h+.013),0);for(const z of[1,-1])for(const w of[1,-1])Jig.bolt(K,[w*.017*k,u*(h+.012+.040*k),z*.017*k],u>0?'y':'-y',.0070)}else{K.add(m.steel,cyl(.010*k,.050*k,10,.013*k),0,u*(h-.012),0);K.add(m.black,cyl(.018*k,.012,12,.012*k),0,u*(y+.020),0);Jig.bolt(K,[0,u*(h+.0125),0],u>0?'y':'-y',.0130*k,{stud:.006})}}
      K.add(m.iron,Cog.turn([[s*(F-.002),.026*k],[s*(F-.002),.044*k],[s*(F+.007),.044*k],[s*(F+.008),.036*k],[s*(Math.abs(xh-X)-.054*k),.031*k],[s*(Math.abs(xh-X)-.054*k),.026*k]],0,TAU,20).skin);Jig.bolts(K,6,[s*F,0,0],.054*k,s>0?'x':'-x',.0072);
      // the arm the tie rod pulls on
      this.arm=[-s*.018,-.112*k,-.158*k];K.add(m.iron,bar([s*.022*k,-.060*k,-.018],[s*.012,-.104*k,-.090*k],.030*k,.024*k));K.add(m.iron,bar([s*.012,-.104*k,-.084*k],this.arm,.030*k,.020*k));K.add(m.iron,cyl(.0175*k,.024*k,12),...this.arm);this.grip=.022*k;this.calip_(K,s,xh-X,k,{arm:.056})},g);
    // the outer half: yoke, stub, hub
    const o=this.bit(K=>{this.hub_(K,s,xh-X,k,'lock');this.stub(K,s,.030*big,xh-X)},g);(this.outer??=[])[i]=o;this.joint(s,i,X,o,g);if(s<0)this.rod(xk,k)}
  stub(K,s,x0,x1){const{m,rs}=this;K.add(m.shaft,Cog.turn([[s*x0,0],[s*x0,rs*.96],[x1-s*.01,rs*.9],[x1-s*.01,0]],0,TAU,16).skin)}
  // a U-joint, or a CV. Each side of it belongs to a different shaft
  joint(s,i,X,outer,knuckle){const{m,d,big,rs}=this,kind=d.joint||'stock',J=this.jt,q=(this.joints??=[])[i]={s,kind,X};
    if(kind==='rcv'){const R=this.jt*1.28;q.R=R;// a cup with grooves on the outer shaft, a star on the inner one, six balls between them in a cage
      this.bit(K=>{K.add(m.dark,Cog.turn([[s*R*.92,0],[s*R*.92,R*.50],[s*R*.62,R*.93],[s*.0,R],[-s*R*.38,R*.96],[-s*R*.38,R*.84],[0,R*.86],[s*R*.52,R*.70],[s*R*.74,0]],-1.15,PI+.55,30).skin);const e=Cog.turn([[s*R*.92,0],[s*R*.92,R*.50],[s*R*.62,R*.93],[s*.0,R],[-s*R*.38,R*.96],[-s*R*.38,R*.84],[0,R*.86],[s*R*.52,R*.70],[s*R*.74,0]],-1.15,PI+.55,30);if(e.cut)K.add(m.cut,e.cut);K.add(m.dark,Cog.ring(Math.min(s*R*.9,s*R*1.15),Math.max(s*R*.9,s*R*1.15),0,rs*1.25,16))},outer);
      q.star=this.bit(K=>{K.add(m.steel,Cog.turn([[X-s*R*.44,rs*.9],[X-s*R*.36,R*.50],[X,R*.60],[X+s*R*.36,R*.50],[X+s*R*.40,0],[X-s*R*.44,0]],0,TAU,24).skin);K.add(m.black,Cog.turn([[X-s*R*1.6,rs*1.2],[X-s*R*1.5,rs*1.5],[X-s*R*1.3,rs*1.3],[X-s*R*1.1,R*.62],[X-s*R*.9,R*.52],[X-s*R*.68,R*.70]],0,TAU,22).skin)},this.half[i]);
      q.cage=this.bit(K=>{for(const u of[1,-1])K.add(m.brass,Cog.ring(u*R*.19-R*.045,u*R*.19+R*.045,R*.62,R*.76,28));for(let j=0;j<6;j++){K.add(m.raw,blob(R*.185,1),...Cog.X(0,R*.70,j/6*TAU));K.add(m.brass,put(chunk(R*.34,R*.12,R*.16,.0006),0,0,0,-(j+.5)/6*TAU+PI/2),...Cog.X(0,R*.69,(j+.5)/6*TAU))}});q.cage.position.x=X;return}
    const cap=(kind==='super'?.0175:.0152)*(big>1.05?1.18:1),ear=(K,sg,mt)=>{// a fork, opening toward the middle of the joint
      K.add(mt,Cog.turn([[-sg*J*1.30,0],[-sg*J*1.30,rs*1.12],[-sg*J*1.05,J*.78],[-sg*J*.80,J*.86],[-sg*J*.74,J*.60],[-sg*J*.80,0]],0,TAU,18).skin);for(const u of[1,-1]){K.add(mt,chunk(J*.88,.0135,cap*2.1,.003),-sg*J*.42,u*J*.93,0);K.add(mt,cyl(cap*1.45,.0145,16),0,u*J*.93,0);K.add(m.steel,cyl(cap,.0150,14),0,u*J*.94,0);K.add(m.black,cyl(cap*.72,.0156,12),0,u*J*.94,0)}};
    q.in_=this.bit(K=>{ear(K,s,m.shaft)});q.in_.position.x=X;q.out=this.bit(K=>{ear(K,-s,m.shaft)});q.out.position.x=X;q.cross=this.bit(K=>{const w=kind==='super'?1.5:1.12,c=kind==='super'?m.brass:kind==='forged'?m.steel:m.dark;K.add(c,cyl(cap*.62*w,J*1.84,10));K.add(c,put(cyl(cap*.62*w,J*1.84,10),0,0,0,PI/2));K.add(c,blob(cap*1.12*w,1))});q.cross.position.x=X}

  /* a closed one: a polished ball on the end of the housing, with the joint living in oil inside it */
  closed(s){const{m,rt,wt,big,xe,xk,t,d}=this,i=s>0?0:1,k=lerp(1,big,.8),R=this.Rb=.070*k,X=s*xk,xh=s*(t/2-.036),A0=-.10,A1=1.70;
    this.bit(K=>{const prof=[];for(let j=0;j<=9;j++){const q=lerp(2.62,.62,j/9);prof.push([X+s*R*Math.cos(q),R*Math.sin(q)])}const inn=prof.slice().reverse().map(([x,r])=>[X+(x-X)*.92,r*.92]),q=Cog.turn([...prof,...inn],A1,TAU+A0,30);K.add(m.raw,q.skin);K.add(m.cut,q.cut);for(const u of[1,-1])K.add(m.steel,cyl(.013*k,.026*k,12),X,u*R*1.02,0)});
    const g=new T.Group();g.position.set(X,0,0);this.root.add(g);(this.knuckles??=[])[i]=g;
    this.bit(K=>{// the outer shell clamps the ball top and bottom, and wipes it clean as it turns
      const o=R*1.30,n=R*1.10,pf=[];const P=[[s*R*.95,o*.60],[s*R*.62,o*.94],[-s*R*.02,o],[-s*R*.30,o*.97],[-s*R*.30,n*.95],[0,n],[s*R*.56,n*.84],[s*R*.84,n*.52]],q=Cog.turn(P,A1,TAU+A0,30);K.add(m.cast,q.skin);K.add(m.cut,q.cut);const w=Cog.turn([[-s*R*.30,n*.90],[-s*R*.30,o*1.02],[-s*R*.36,o*1.02],[-s*R*.36,n*.92]],A1,TAU+A0,30);K.add(m.black,w.skin);for(const u of[1,-1]){K.add(m.cast,chunk(R*.74,.020*k,R*.74,.005),0,u*o*1.03,u>0?-R*.12:0);for(const z of[1,-1])for(const x of[1,-1])Jig.bolt(K,[x*R*.27,u*(o*1.03+.0098*k),z*R*.27-(u>0?R*.12:0)],u>0?'y':'-y',.0070)}
      K.add(m.cast,Cog.ring(Math.min(s*R*.90,s*R*1.06),Math.max(s*R*.90,s*R*1.06),R*.36,R*.84,26));Jig.bolts(K,8,[s*R*1.06,0,0],R*.70,s>0?'x':'-x',.0070);K.add(m.iron,Cog.turn([[s*R*1.04,R*.34],[s*R*1.04,R*.54],[s*(R*1.04+.062*k),.030*k],[s*(R*1.04+.062*k),R*.34]],0,TAU,20).skin);
      this.arm=[-s*.010,-o*1.06,-.158*k];K.add(m.cast,bar([0,-o*1.05,-R*.20],this.arm,.034*k,.018*k));K.add(m.cast,cyl(.0190*k,.020*k,12),...this.arm);this.grip=.019*k;this.calip_(K,s,xh-X,k,{arm:.080})},g);
    const o=this.bit(K=>{this.hub_(K,s,xh-X,k,'lock');this.stub(K,s,R*.70,xh-X)},g);(this.outer??=[])[i]=o;this.birf(s,i,X,o,R*.80);if(s<0)this.rod(xk,k)}
  // a Birfield: the same idea as a CV shaft, small enough to hide in there
  birf(s,i,X,outer,R){const{m,rs,d}=this,q=(this.joints??=[])[i]={s,kind:'cv',X,R},steel=d.joint==='stock'||!d.joint?m.dark:d.joint==='cv'?m.shaft:m.lock,P=[[s*R*.90,0],[s*R*.88,R*.46],[s*R*.60,R*.88],[0,R*.96],[-s*R*.30,R*.92],[-s*R*.30,R*.80],[0,R*.82],[s*R*.50,R*.66],[s*R*.70,0]];
    this.bit(K=>{const e=Cog.turn(P,-1.15,PI+.55,30);K.add(steel,e.skin);if(e.cut)K.add(m.cut,e.cut)},outer);q.star=this.bit(K=>K.add(m.steel,Cog.turn([[X-s*R*.42,rs*.9],[X-s*R*.34,R*.48],[X,R*.57],[X+s*R*.34,R*.48],[X+s*R*.38,0],[X-s*R*.42,0]],0,TAU,24).skin),this.half[i]);
    q.cage=this.bit(K=>{for(const u of[1,-1])K.add(m.brass,Cog.ring(u*R*.19-R*.045,u*R*.19+R*.045,R*.59,R*.73,28));for(let j=0;j<6;j++){K.add(m.raw,blob(R*.18,1),...Cog.X(0,R*.67,j/6*TAU));K.add(m.brass,put(chunk(R*.34,R*.12,R*.16,.0006),0,0,0,-(j+.5)/6*TAU+PI/2),...Cog.X(0,R*.66,(j+.5)/6*TAU))}});q.cage.position.x=X}
  // the tie rod, from one knuckle to the other. It hangs under the arms with its studs up through them
  rod(xk,k){const{m,d}=this,A=this.arm,L=2*(xk-Math.abs(A[0])),r={stock:.0145,dom:.0195,alloy:.0255}[d.rod||'stock'],grip=this.grip,y=A[1]-.0215-grip/2;this.link=this.bit(K=>Jig.rod(K,L,r,d.rod==='alloy'?m.alloy:d.rod==='dom'?m.dark:m.iron,{grip}));this.link.position.set(0,y,A[2]);this.rodAt=[y,A[2],Math.hypot(A[0],A[2])]}

  /* gears at the wheel: the shaft comes in on top, the hub goes out underneath */
  portal(s){const{m,rt,big,xk,t,rs,up}=this,i=s>0?0:1,h=Math.max(.09,up),X=s*xk,xh=s*(t/2-.036),Na=15,Nb=32,sum=h/(Na+Nb),ra=sum*Na,rb=sum*Nb,w=.030,g=new T.Group();g.position.set(X,0,0);this.root.add(g);if(this.steers)(this.knuckles??=[])[i]=g;const o=1.14,wide=.040;
    this.bit(K=>{K.add(m.cast,Cog.turn([[X-s*.070,rt*.98],[X-s*.070,rt*1.3],[X-s*.040,rt*1.42],[X-s*.034,rt*1.42],[X-s*.034,rs*1.3]],0,TAU,22).skin)});
    this.bit(K=>{// the box, open toward the front so you can see them turn
      const out=[],Rt=ra*o+.012,Rl=rb*o+.012;for(let j=0;j<=10;j++){const q=PI*j/10;out.push([Math.cos(q)*Rt,Math.sin(q)*Rt])}for(let j=0;j<=16;j++){const q=PI+PI*j/16;out.push([Math.cos(q)*Rl,-h+Math.sin(q)*Rl])}const inn=out.map(([a,b])=>[a*.90,b+(b>-h/2?-.007:.007)]);const back=put(Slice.solid(out,.005,-.005,[Slice.ring(0,0,rs*1.35,16),Slice.ring(0,-h,.030,18)]),0,0,0,0,PI/2),rim=put(Slice.solid(out,wide,-.0,[inn]),0,0,0,0,PI/2);
      K.add(m.cast,back,-s*wide*.9);const q=rim.attributes.position,A=[];for(let j=0;j<q.count;j+=3){const z=(q.getZ(j)+q.getZ(j+1)+q.getZ(j+2))/3,y=(q.getY(j)+q.getY(j+1)+q.getY(j+2))/3;if(z>.02&&y>-h*1.2)continue;for(let c=0;c<3;c++)A.push(q.getX(j+c),q.getY(j+c),q.getZ(j+c))}K.add(m.cast,tri3(A),s>0?-wide*.9:-wide*.1);K.add(m.iron,Cog.turn([[s*.012,.036],[s*.012,.058],[s*.070,.040],[s*.070,.034]],0,TAU,20).skin,0,-h);if(this.steers){this.arm=[-s*.020,-h*.2,-.165];K.add(m.cast,bar([0,-h*.3,-Rl*.8],this.arm,.032,.022));K.add(m.cast,cyl(.0190,.022,12),...this.arm);this.grip=.020}this.calip_(K,s,xh-X,1.02,{y:-h,arm:.080})},g);
    // top gear on the shaft, bottom one on the hub
    const top=this.bit(K=>{K.add(m.gear,Cog.spur(Na,ra,X-w/2,X+w/2));K.add(m.gear,Cog.ring(X-w/2,X+w/2,rs*.9,ra*.84,20))},this.half[i]);top.userData.keep=true;const lowG=new T.Group();lowG.position.y=-h;g.add(lowG);const b=this.bit(K=>{K.add(m.gear,Cog.spur(Nb,rb,-w/2,w/2));K.add(m.gear,Cog.turn([[-w/2,.026],[-w/2,rb*.86],[-w*.2,rb*.80],[-w*.2,rb*.40],[w*.2,rb*.40],[w*.2,rb*.80],[w/2,rb*.86],[w/2,.026]],0,TAU,28).skin);for(let j=0;j<6;j++)K.add(m.black,put(cyl(rb*.13,w*.44,12),0,0,0,0,0,PI/2),...Cog.X(0,rb*.60,j/6*TAU));this.hub_(K,s,xh-X,1.02,'full');K.add(m.steel,put(cyl(.024,Math.abs(xh-X),14),0,0,0,0,0,PI/2),(xh-X)/2,0,0)},lowG);(this.drop??=[])[i]={g:lowG,k:Na/Nb,off:PI/Nb};if(this.steers&&s<0)this.rod(xk,1)}

  /* ---------- what it's standing on ---------- */
  stands(){const{t,rt,dx,hw}=this,g=this.ground;this.bit(K=>{const X=[1,-1].map(s=>s*Math.max(t*.27,(s===Math.sign(dx)?Math.abs(dx):0)+hw+.075)),y=Jig.sled(K,{a0:X[1]-.075,a1:X[0]+.075,b0:-.17,b1:.17,g,cross:X});for(const x of X)Jig.post(K,x,0,y,Jig.saddle(K,[x,0,0],rt,{strap:false}),{on:['z','-z'],slide:g+.36})})}

  /* ---------- bits that fly off ---------- */
  chips(){const n=26,g=raw(new T.TetrahedronGeometry(.0075,0)),I=this.dust=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:'#b9bcba',roughness:.4,metalness:.3,flatShading:true}),n);I.frustumCulled=false;I.castShadow=true;I.count=0;this.root.add(I);this.fly=[]}
  burst(p,n=22,v=2.2){for(let i=0;i<n;i++){const q=h2(i,3)*TAU,u=h2(i,5);this.fly.push({p:[p[0]+(h2(i,8)-.5)*.02,p[1],p[2]+(h2(i,9)-.5)*.02],v:[Math.cos(q)*v*(.3+.7*u)*.6,v*(.35+.8*h2(i,6)),Math.sin(q)*v*(.3+.7*u)],r:h2(i,7)*6,w:8+20*h2(i,2),s:.5+1.1*h2(i,1)})}if(this.fly.length>26)this.fly.splice(0,this.fly.length-26)}

  /* ---------- moving ----------
     th: how far the ring's gone around, sl and sr: how far each shaft has on top of that, turned: -1 to 1 of full lock */
  pose(){const{i,lag}=this,w=this.wound||0,th=this.th,go=th+w;if(this.car)this.car.rotation.x=this.stripped==='ring'?th:go;if(this.jack){this.jack.rotation.x=-go*this.i2[0]+PI/14;this.pin.rotation.z=-go*this.i2[0]*this.i2[1]+(this.lag||0)}else if(this.pin)this.pin.rotation.z=i*go+lag;
    const on=this.stripped==='ring'?0:w,L=[th+this.sl,th+this.sr].map((v,j)=>this.free_(j)?v+on:v);this.half.forEach((g,j)=>{const slack=this.limp===j;g.rotation.x=L[j]+(slack?w:0);for(const k of['end','stub'])if(g.userData[k])g.userData[k].rotation.x=slack||this.stripped||this.free_(j)?0:w});if(this.spiders)this.spiders.forEach((g,j)=>g.rotation.z=(j?-1:1)*this.sl*this.sg.Ns/this.sg.Nd);
    if(this.slide){const w=this.locked_??=0;this.slide.position.x=lerp(...this.slideAt,w)}
    const st=this.turned*.60;for(const j of[0,1]){const s=j?-1:1,a=st,k=this.knuckles?.[j],q=this.joints?.[j];if(k)k.rotation.y=a;if(!q){const p=this.drop?.[j];if(p)p.g.rotation.x=-L[j]*p.k+p.off;continue}
      // the line of paint is on top at zero. in: which way the inner fork's ears point. out: square to that, and square to the outer shaft
      const y=L[j]+(this.limp===j?w:0),A=this.v1??=V3(),B=this.v2??=V3(),U=this.v3??=V3(),W=this.v4??=V3(),M=this.m4??=new T.Matrix4();A.set(0,Math.cos(y),Math.sin(y));U.set(Math.cos(a),0,-Math.sin(a));
      if(q.in_){B.copy(U).cross(A).normalize();q.in_.quaternion.setFromAxisAngle(this.ex??=V3(1,0,0),y);if(q.sp)q.in_.position.x=q.X;
        // the cross holds both pairs of ears
        W.copy(A).cross(B).normalize();q.cross.quaternion.setFromRotationMatrix(M.makeBasis(W,A,B));if(q.free==null){W.copy(U).cross(B).normalize();q.out.quaternion.setFromRotationMatrix(M.makeBasis(U,B,W))}const e=B;if(q.free==null)this.outer[j].rotation.x=Math.atan2(e.z*Math.cos(a)+e.x*Math.sin(a),e.y)-PI/2}
      else{if(q.free==null)this.outer[j].rotation.x=y;q.cage.quaternion.setFromAxisAngle(this.ey??=V3(0,1,0),a/2);q.cage.quaternion.multiply(this.q2??=new T.Quaternion().identity());q.cage.children[0]&&q.cage.children.forEach(c=>c.rotation.x=y)}}
    if(this.link){const[y,z,r]=this.rodAt;this.link.position.set(Math.sin(st)*z,y,z*Math.cos(st))}}
  /* mode: go straight, turn, or with one tire in the air. What each shaft does about it depends on what's in the diff */
  step(dt,rate=1){const k=this.a.diff,w=1.35*rate,m=this.mode,lock={spool:1,welded:1,auto:m==='turn'?0:1,selectable:m==='turn'?0:1,lsd:m==='turn'?0:.72,open:0}[k];this.locked_=(this.locked_??0)+((k==='selectable'&&m!=='turn'&&m!=='go'?1:0)-(this.locked_??0))*(1-Math.exp(-dt*7));this.spinT+=dt;this.th+=w*dt;const d=m==='go'?0:m==='turn'?.26*w*(k==='auto'?1:1):w*(1-lock);
    const free=m==='turn'&&lock?0:d;this.sl+=free*dt;this.sr-=(k==='auto'&&m==='turn'?0:free)*dt;this.pose();this.dusty(dt)}
  dusty(dt){const l=this.fly;if(!l.length&&!this.dust.count)return;const M=this.dm??=new T.Matrix4(),Q=this.dq??=new T.Quaternion(),E=this.de??=new T.Euler(),P=V3(),S=V3();l.forEach((f,i)=>{f.v[1]-=9.8*dt;for(let c=0;c<3;c++)f.p[c]+=f.v[c]*dt;f.r+=f.w*dt;if(f.p[1]<this.ground+.006){f.p[1]=this.ground+.006;f.v[1]*=-.32;f.v[0]*=.55;f.v[2]*=.55;f.w*=.4}Q.setFromEuler(E.set(f.r,f.r*.7,0));this.dust.setMatrixAt(i,M.compose(P.set(...f.p),Q,S.setScalar(f.s)))});this.dust.count=l.length;this.dust.instanceMatrix.needsUpdate=true}

  /* ---------- breaking it ---------- */
  // wound up this many degrees, on the side that's going to go
  load(deg,j){this.twist=deg;this.wound=deg*DEG;this.held=this.a.diff==='open'||this.a.diff==='lsd'?null:j;(this.lines||[]).forEach((w,i)=>{if(w&&!w.loose)this.wind(w,this.free_(i)?0:deg)})}
  // the other tire isn't up against anything, so with the diff locked it just goes around
  free_(j){return this.held!=null&&this.held!==j}
  smash(what,j){const s=j?-1:1,{dx,R}=this,was=this.wound;this.load(0,j);this.wound=was;if(what==='shaft'){this.snapped=s;const g=this.half[j],keep=g.children.filter(c=>c.userData.keep);for(const c of keep)g.remove(c);const star=this.joints?.[j]?.star;if(star)g.remove(star);g.traverse(o=>o.geometry?.dispose());this.shaftIn(g,s);for(const c of[...keep,...(star?[star]:[])])g.add(c);this.burst([dx+s*(R*.75),.02,.02],18,1.7);return}
    if(what==='joint'){const q=this.joints?.[j];this.limp=j;if(!q){this.burst([s*this.xk,.03,.05],24,2.1);return}q.free=1;if(q.cross){q.cross.visible=false;q.out.position.x=q.X+s*.007;q.out.position.y=-.004;this.ears(q)}else{q.cage.position.y=-.004;q.cage.scale.setScalar(.96)}this.burst([q.X,.02,.03],24,2.1);return}
    if(what==='ring'){this.stripped='ring';const at=Math.round((Math.atan2(this.off,-Math.sqrt(Math.max(1e-6,(R*.85)**2-this.off**2)))+this.th)*this.Nr/TAU),N=this.Nr;if(!this.jack)this.gears(t=>{const u=((t-at)%N+N)%N;return u<3||u>N-10});this.burst([dx+.02,this.off*.5,-R*.8],26,2.4);return}
    this.stripped='diff';this.burst([dx,.03,.03],24,2)}
  // with nothing to push against, it spins a bit before whoever's running it lets off
  coast(t,dt){this.wound+=3.4*Math.exp(-1.5*t)*dt}
  ears(q){q.in_.scale.set(1,1.10,1);q.out.scale.set(1,1.10,1)}

  /* where to stand for each page: [what to look at, how tall and how wide a piece, which way from, how high] */
  see(id){const{dx,R,t,xk}=this,far=(this.steers||this.box?xk:t/2-.1),near=dx>0?-1:1;return({
    house:{at:[0,.01,0],r:.30,w:t/2+.04,yaw:.42,pitch:.42},tubes:{at:[dx*.4+near*far*.42,.03,0],r:.21,w:.40,yaw:.34*near,pitch:.36},gears:{at:[dx+R*.10,0,-R*.50],r:R*1.10,w:R*1.55,yaw:-1.16,pitch:.88},strip:{at:[dx+R*.16,R*.12,-R*.52],r:R*.66,w:R*.98,yaw:-1.04,pitch:.70},wind:{at:[dx+near*(this.hw+far*.16),0,0],r:.095,w:.33,yaw:.22*near,pitch:.50},diff:{at:[dx,0,0],r:R*1.12,w:R*1.75,yaw:.30,pitch:.50},shafts:{at:[0,.01,0],r:.24,w:t/2-.02,yaw:.20,pitch:.40},joint:{at:[near*far,.0,0],r:.135,w:.175,yaw:-.62*near,pitch:.26},steer:{at:[0,.0,-.03],r:.30,w:t/2+.06,yaw:PI-.45,pitch:.46},paint:{at:[0,.01,0],r:.30,w:t/2+.04,yaw:-.5,pitch:.24}})[id]}
}

/* the parts of it you can see from the ground: its paint, a truss, a fatter tie rod, a flat bottom. K has this axle's own pieces in it and nothing else yet */
const axleLook=(K,m,x,a)=>{const d=x.design;if(!d)return;const L=K.b.get(m.iron)||[],up=a.portal,dx=a.diffX,t=a.track,box=g=>{const p=g.attributes.position.array,b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(let i=0;i<p.length;i++){const c=i%3*2;if(p[i]<b[c])b[c]=p[i];if(p[i]>b[c+1])b[c+1]=p[i]}return b},paint=d.coat&&AXPAINT[d.coat]?std(AXPAINT[d.coat][0],.68):null,keep=[],coat=[];
  for(const g of L){const b=box(g),wide=b[1]-b[0],long=wide>t*.55,rod=long&&Math.abs(b[4]+b[5])>.12,disc=wide<.04;if(rod&&d.rod&&d.rod!=='stock'){const k=d.rod==='alloy'?1.65:1.35,p=g.attributes.position.array,y=(b[2]+b[3])/2,z=(b[4]+b[5])/2;for(let i=0;i<p.length;i+=3){p[i+1]=y+(p[i+1]-y)*k;p[i+2]=z+(p[i+2]-z)*k}}
    // the bottom of the middle, cut off flat
    if(d.shave&&!long&&Math.abs((b[0]+b[1])/2-dx)<.05){const p=g.attributes.position.array,y=up-Axle.low(x)*IN;for(let i=1;i<p.length;i+=3)if(p[i]<y)p[i]=y}(rod||disc||!paint?keep:coat).push(g)}
  if(paint){K.b.set(m.iron,keep);if(coat.length)K.b.set(paint,coat)}
  if(d.tubes==='truss'){const r=x.weight>420?.052:.043,h=.062,mt=paint||m.frame;for(const s of[1,-1]){const x0=dx+s*.15,x1=s*t*.33,L=Math.abs(x1-x0);if(L<.1)continue;K.add(mt,put(Slice.solid([[0,0],[0,h],[L*.85,h*.7],[L,0]],.022,-.022),0,0,0,0,s>0?0:PI),x0,up+r*.85,0)}K.add(mt,chunk(.32,.018,.044,.004),dx,up+r*.85+h+.06,0);for(const s of[1,-1])K.add(mt,bar([dx+s*.15,up+r*.85+h*.9,0],[dx+s*.10,up+r*.85+h+.055,0],.044,.012))}
  if(d.tubes==='heavy')K.add(paint||m.iron,put(cyl(.052,t*.62,10),0,0,0,0,0,PI/2),0,up,0)};
