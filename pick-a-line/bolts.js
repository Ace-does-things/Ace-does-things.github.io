/* Everything that holds one thing to another: frame rails that climb over the axles, link brackets, spring hangers, shackles, shock towers, yokes, boots, wheel wells, and feet for whatever's sitting on top.
   It asks the physics where every bar, shock and spring really ends, then puts steel there, so nothing here can drift away from how the rig works. Nothing here changes how it drives.
   Builds on RigView, same rules: x across (left is plus), y up from the middle of the weight, z forward. */
"use strict";
// a flat plate cut to any outline without a dent in it, off thick
const cutOut=(P,off)=>{const p=[],n=P.length,Q=P.map(a=>[a[0]+off[0],a[1]+off[1],a[2]+off[2]]);for(let i=1;i<n-1;i++){p.push(...P[0],...P[i],...P[i+1]);p.push(...Q[0],...Q[i+1],...Q[i])}for(let i=0;i<n;i++){const j=(i+1)%n;p.push(...P[i],...Q[i],...Q[j],...P[i],...Q[j],...P[j])}return tri3(p)};
// a line's height all the way along, boiled down to as few points as will do. f: how high it is at z
const trace=(f,z1,z0,n=72,tol=.0035)=>{const p=Array.from({length:n+1},(_,i)=>{const z=lerp(z1,z0,i/n);return[z,f(z)]}),keep=new Set([0,n]),go=(a,b)=>{let m=0,k=0;for(let i=a+1;i<b;i++){const u=(p[i][0]-p[a][0])/(p[b][0]-p[a][0]),d=Math.abs(p[i][1]-lerp(p[a][1],p[b][1],u))/Math.hypot(1,(p[b][1]-p[a][1])/(p[b][0]-p[a][0]));if(d>m){m=d;k=i}}if(m>tol){keep.add(k);go(a,k);go(k,b)}};go(0,n);return p.filter((_,i)=>keep.has(i))};
const mid3=(a,b,k=.5)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
Object.assign(RigView.prototype,{
  /* ---------- the frame ----------
     Two rails, low in the middle and up over any solid axle that needs the room. ry(z) is how high the rail is at any spot */
  rails(){const P=this.P,A=P.axles,n=A.length,base=P.belly+.085,x=this.rx=Math.min(.4,this.W*.52),near=.36,far=.68;this.rz=[-(P.tail-.05),P.nose-.09];this.rb=base;
    const up=this.kick=A.map(a=>a.susp.split||this.cart?0:clamp(a.y+a.portal+.055+Math.min(.13,a.susp.up*.8)-(base-.055),0,.24));
    this.ry=z=>{let k=0;for(let i=0;i<n;i++){const d=z-A[i].z,o=i===0&&d>0||i===n-1&&d<0;k=Math.max(k,up[i]*(o?1:clamp((far-Math.abs(d))/(far-near),0,1)))}return base+k};
    const zs=[...this.rz];A.forEach((a,i)=>{if(up[i]>.004)for(const d of[near,far,-near,-far])zs.push(a.z+d)});this.rs=[...new Set(zs.map(z=>+clamp(z,...this.rz).toFixed(4)))].sort((a,b)=>b-a).filter((z,i,l)=>!i||l[i-1]-z>.02);this.xm=[]},
  // a crossmember, or the one that's already there
  cross(z,y,h=.07){const{K,m,rx}=this,q=this.xm.find(c=>Math.abs(c[0]-z)<.10&&Math.abs(c[1]-(y??this.ry(z)))<.05);if(q)return q;const c=[z,y??this.ry(z)];this.xm.push(c);crossLook(this,c[1],z,h);return c},
  frame(){const{K,m,P,zN,zT,zf,zl,rx}=this,o=this.o,ry=this.ry,y=this.rb,E=o.engine,mid=(zf+zl)/2;if(o.body.style==='tub')return;K.deep=true;
    frameLook(this);for(const[i,z]of[this.rz[1]-.10,(zf+zl)/2-.16,zl+(this.kick[this.kick.length-1]>.02?.80:.55),this.rz[0]+.10].entries())if(i!==2||Frame.of(o).cross!=='few')this.cross(z);if(P.axles.length>2)for(let i=1;i<P.axles.length;i++)this.cross((P.axles[i-1].z+P.axles[i].z)/2);
    if(E.motors==='one'){const st=o.body.style,kei=st==='kei',out=this.has('bed engine'),bed=out||kei,zc=this.zN-.08-Math.min(1.75,this.tall*1.05),aft=st==='cabover'&&zc-.95>mid+.30,e=kei?zl+.10:bed?zl+.35:aft?zc-.48:zf-.18,nc=o.transferCases.length,lift=kei?out?.16:.02:bed?.44:Math.min(.08,ry(e)-y),y0=y+lift,
        // how tall it can be: under the hood, under the bed, or as tall as it likes
        room=out?1e9:kei?this.bedAt()-.05:aft?1e9:st==='cabover'?this.yr+.24:P.hood-.05,turn=bed?-1:1;
      // built on its own first, then squeezed to fit under the hood it's going in
      const K0=this.K,k=this.K=new Kit(K0.lo,K0.hi);k.deep=true;const b0=this.motor(y0,e),back=bed?2*e-b0:b0,big=clamp(Math.sqrt(E.torque/(E.cylinders||8)/36),.82,1.22),f=!E.cylinders?1:clamp((room-y0)/(.03+.56*big),st==='cabover'?.38:.5,1),B=this.block={x:0,x0:9,x1:-9,top:-9,z0:9,z1:-9};this.K=K0;for(const[M,gs]of k.b)for(const g of gs){put(g,0,y0*(1-f),0,0,0,0,[1,f,1]);if(bed){put(g,0,0,-e);put(g,0,0,e,0,PI)}g.computeBoundingBox();const b=g.boundingBox;B.x0=Math.min(B.x0,b.min.x);B.x1=Math.max(B.x1,b.max.x);B.x=Math.max(B.x1,-B.x0);B.top=Math.max(B.top,b.max.y);B.z0=Math.min(B.z0,b.min.z);B.z1=Math.max(B.z1,b.max.z);if(this.no.has('engine'))continue;K0.b.has(M)||K0.b.set(M,[]);K0.b.get(M).push(g)}
      if(!this.no.has('engine'))for(const s of[1,-1]){if(bed)for(const q of[.17,-.17]){K.add(m.frame,bar([s*rx*.92,ry(e+q)+.02,e+q],[s*.07,y0+.10,e+q],.045,.045));K.add(m.frame,chunk(.1,.05,.1,.01),s*rx*.92,ry(e+q)+.045,e+q)}else{K.add(m.frame,bar([s*(rx-.01),ry(e)+.01,e],[s*.075,y0+.07,e],.05,.06));K.add(m.black,chunk(.05,.05,.07,.01),s*.19,lerp(ry(e)+.01,y0+.07,.68),e)}}
      // bellhousing, gearbox, and a case for every low range it has, one straight behind the other
      const d=turn,front=mid+d*(.0775+Math.max(0,nc-1)*.13);const box=!this.no.has('gears');if(o.transmission.kind!=='none'){const L=Math.max(.16,d*(back-front)),b=Math.min(.2,L*.4),at=q=>lerp(y0+.09,y+.05,clamp(q,0,1));if(box){K.add(m.iron,put(cyl(.13,b,10,.2),0,0,0,d*PI/2),0,at(0),back-d*(b/2-.005));K.add(m.iron,bar([0,at(.15),back-d*(b-.01)],[0,y+.045,front+d*.03],.22,.23));for(let i=0;i<4;i++){const q=.2+.15*i;K.add(m.iron,chunk(.242,.03,.02,.004),0,lerp(at(.15),y+.045,q)+(i%2?.06:-.05),lerp(back-d*b,front,q))}K.add(m.iron,put(cyl(.075,.10,9),0,0,0,PI/2),.0,y+.035,front+d*.02)}
        // the tunnel over all that: high at the front for the bellhousing, then down along the gearbox to the case
        if(!bed&&!aft){const z1=back-b-.02,z2=Math.min(z1-.02,front);this.hump=[[back+.02,y0+.315],[z1,y0+.245],[z2,Math.min(y0+.24,y+.185)],[Math.min(z2-.02,mid-.075),y+.150]]}}
      if(box)for(let i=0;i<Math.max(1,nc);i++){const w=i?.29:.35;K.add(m.steel,chunk(w,.24,.122,.03),.04,y+.015,mid+d*(.02+i*.13));K.add(m.iron,put(cyl(.07,.03,9),0,0,0,PI/2),.13,y,mid+d*(.02+i*.13+.07))}
      this.tc=box?[0,y-.01,mid]:null;const D=!box?[]:P.axles.filter(a=>a.driven&&!a.susp.split),f0=D.filter(a=>a.z>mid),r0=D.filter(a=>a.z<mid);if(f0.length){const X=f0[f0.length-1].diffX*.5+.02;K.add(m.iron,put(cyl(.052,.16,9),0,0,0,PI/2),X,y-.01,mid+.10);K.add(m.steel,chunk(.17,.15,.07,.02),X+.05,y-.0,mid+.045)}if(r0.length)K.add(m.iron,put(cyl(.052,.13,9),0,0,0,PI/2),r0[0].diffX*.5+.02,y-.01,mid-.09);
      // and something under it all to slide on
      if(box)K.add(m.black,chunk(rx*2.06,.022,.62,.006),0,P.belly+.012,mid+.05);if(!bed&&(E.kind==='gas'||E.kind==='diesel'))this.exhaust(e,y0)}
    else{const l=Math.max(.4,(zf-zl)*.4);K.add(m.iron,chunk(.5,.2,l,.05),0,y+.02,mid);for(const q of[-.36,.36])this.cross(mid+l*q,y-.03);K.add(m.black,chunk(rx*2.06,.022,.7,.006),0,P.belly+.012,mid+.05)}
    if(this.W<=.95&&o.tank>0&&E.kind!=='electric'&&!this.no.has('engine')){const z=lerp(mid,zl,.46);K.add(m.iron,chunk(.27,.17,.50,.045),-(rx-.165),y+.012,z);for(const q of[-.15,.15])K.add(m.steel,chunk(.278,.178,.022,.045),-(rx-.165),y+.012,z+q)}K.deep=false},
  // how high the floor of a kei truck's bed is: over the tops of the tires
  bedAt(){const{P,yr,tall}=this,a=P.axles[P.axles.length-1];return Math.min(yr+.5*tall-.10,Math.max(yr+.3,a.y+this.R+a.susp.up+.045))},
  // down off the motor, a muffler, up over the back axle and out under the bumper
  exhaust(e,y0){const{K,m,zf,zl,rx,P}=this,y=this.rb,mid=(zf+zl)/2,a=P.axles[P.axles.length-1],X=rx-.125,z1=mid-.26,z2=Math.max(z1-.42,zl+.50),end=this.zT-.03,over=Math.max(this.ry(zl)-.005,a.y+a.portal+.075+Math.min(.10,a.susp.up*.6)),yt=this.ry(end)-.085,M=m.exh;
    K.add(M,pipe([[.17,y0+.10,e-.05],[.23,y0-.0,e-.16],[X,y-.005,e-.40],[X,y-.005,z1+.01]],.026,6));if(z1-z2>.12){K.add(M,put(cyl(.072,z1-z2,10),0,0,0,PI/2,0,0,[1.12,1,.86]),X,y-.002,(z1+z2)/2);for(const z of[z1-.03,z2+.03])K.add(m.frame,chunk(.17,.13,.016,.03),X,y-.002,z)}
    K.add(M,pipe([[X,y-.005,z2+.02],[X,lerp(y,over,.3),Math.max(zl+.36,z2-.06)],[X-.01,over,zl+.14],[X-.01,over,zl-.14],[X+.02,yt,Math.max(zl-.46,end+.16)],[X+.03,yt-.005,end]],.026,6));K.add(m.steel,pipe([[X+.03,yt-.005,end+.10],[X+.03,yt-.008,end-.03]],.034,8));K.add(m.black,put(cyl(.027,.004,8),0,0,0,PI/2),X+.03,yt-.008,end-.0315);K.add(m.frame,bar([X+.02,yt+.02,end+.12],[X+.06,this.ry(end+.12)-.03,end+.12],.02,.012))},

  /* ---------- plates and bolts ---------- */
  // two plates with a bolt through them, and a bushing between. p: the bolt. q: where the plates start. axis: 0 for a bolt that runs side to side, 2 for front to back
  ears(K,p,q,axis,{w=.11,gap=.036,e=.032,t=.011,r=.026,M=this.m.frame}={}){const a=axis?[0,0,1]:[1,0,0],d=[p[0]-q[0],p[1]-q[1],p[2]-q[2]];d[axis]=0;let L=Math.hypot(...d);if(L<.01){d[0]=d[2]=0;d[1]=1;L=.0001}const u=d.map(v=>v/(L>.001?L:1)),n=axis?[-u[1],u[0],0]:[0,-u[2],u[1]],at=(l,c,g)=>[0,1,2].map(i=>(i===axis?p[i]+g:q[i])+u[i]*l+n[i]*c);
    for(const g of[gap,-gap-t]){K.add(M,cutOut([at(0,-w/2,g),at(L,-e,g),at(L+e*.85,-e*.55,g),at(L+e*.85,e*.55,g),at(L,e,g),at(0,w/2,g)],a.map(v=>v*t)))}this.pin(K,p,axis,gap*2-.004,r,gap*2+t*2+.022)},
  pin(K,p,axis,l,r=.026,bolt=0){const{m}=this,turn=axis?[PI/2,0,0]:[0,0,PI/2];if(l)K.add(m.black,put(cyl(r,l,8),0,0,0,...turn),...p);if(bolt)K.add(m.steel,put(cyl(.0105,bolt,6),0,0,0,...turn),...p)},
  /* bolt something to the frame at p. u: which way it leaves from there. k: link runs front to back, lat side to side, up stands on the axle, eye is a spring's eye, pin the top of a shackle, seat the top of a coil */
  lug(p,u,k,r=.03){const{K,m,rx}=this,s=Math.sign(p[0])||1,ax=Math.abs(p[0]),z=clamp(p[2],this.rz[0]+.04,this.rz[1]-.04),F=m.frame;let y=this.ry(z);
    const beam=(zb,yb=this.ry(zb))=>{K.add(F,chunk(Math.max(.115,Math.abs(ax-rx)+.085),.075,.095,.01),s*(ax+rx)/2,yb,zb);return[p[0],yb,zb]};
    if(k==='link'||k==='eye'){const level=Math.abs(p[1]-y)<.055,zb=clamp(z-(level?Math.sign(u[2]||1)*.085:0),this.rz[0]+.03,this.rz[1]-.03),g=k==='eye'?{gap:.040,e:.038,r:.03}:{};
      if(ax<rx-.13){y=this.ry(zb);const c=this.cross(zb,clamp(p[1]+(p[1]>y?-.06:.06),y-.02,y+.10));this.ears(K,p,[p[0],c[1],c[0]],0,g)}else this.ears(K,p,beam(zb),0,{w:.12,...g})}
    else if(k==='pin'){K.add(F,bar([s*rx,y,z],[p[0]-s*.0,p[1],z],.075,.085));K.add(F,chunk(.062,.075,.075,.014),p[0],p[1],p[2]);this.pin(K,p,0,0,0,.135)}
    else if(k==='lat'){if(ax<rx-.1){const c=this.cross(z,clamp(p[1]+.05,y-.03,y+.05));this.ears(K,p,[p[0],c[1],z],2)}else this.ears(K,p,[s*(rx+.02),clamp(p[1],y-.03,y+.03),z],2,{w:.10})}
    else if(k==='seat'){K.add(F,put(cyl(.088,.018,12),0,0,0),p[0],p[1]+.008,p[2]);K.add(F,put(cyl(.05,.05,10),0,0,0),p[0],p[1]-.012,p[2]);K.add(F,bar([s*rx,y,z],[p[0]-s*.03,p[1]+.014,p[2]],.10,.05))}
    else{// a tower: a folded plate off the side of the rail with two ears at the top
      const off=r+.024,x1=Math.max(ax-off,.05),x0=ax-off<rx-.03?rx-.0:rx+.0325,h=p[1]-y;if(h<.085){this.ears(K,p,ax<rx-.13?(c=>[p[0],c[1],c[0]])(this.cross(z,Math.min(y+.05,p[1]-.05))):[s*clamp(ax,rx-.05,rx+.02),y,z],ax<rx-.13?0:2,{gap:Math.max(.036,r*.9),w:.12});return}
      const g=Math.max(.034,r*.92),t=Math.max(.052,g+.012),rows=[[x0,y-.045,.12],[lerp(x0,x1,.12),y+.06,.105],[lerp(x0,x1,.72),lerp(y,p[1],.70),Math.max(.062,t)],[x1,p[1]+.032,t]];K.add(F,sheet(rows.map(([x,yy,w])=>[[s*x,yy,p[2]-w],[s*x,yy,p[2]+w]])));for(const e of[1,-1])K.add(F,sheet(rows.map(([x,yy,w])=>[[s*x,yy,p[2]+e*w],[s*(x-Math.min(.05,x*.5)),yy,p[2]+e*w]])));K.add(F,sheet([[[s*x1,p[1]+.032,p[2]-t],[s*x1,p[1]+.032,p[2]+t]],[[s*(x1-.045),p[1]+.028,p[2]-t],[s*(x1-.045),p[1]+.028,p[2]+t]]]));this.ears(K,p,[s*(x1-.004),p[1],p[2]],2,{gap:g,w:.066,e:.026,r:Math.min(.024,r)})}},
  // the same, for the end that rides on an axle. a: the axle. p is in the axle's own space
  tab(K,p,u,k,a,g={}){const{m}=this,up=a.portal,F=m.frame,rt=.045,s=Math.sign(p[0])||1;if(k==='ball'){K.add(m.iron,blob(.036,1),...p);K.add(m.iron,bar([p[0]-s*.01,lerp(p[1],.02,.35),p[2]],p,.05,.05));return}
    if(k==='arm'){K.add(m.iron,bar([p[0],p[1],p[2]*.25],p,.036,.034));K.add(m.iron,blob(.028,1),...p);return}if(k==='knob'){K.add(m.iron,blob(.028,1),...p);K.add(m.iron,cyl(.016,.07,6),p[0],p[1]-.03,p[2]);return}
    if(k==='up'){this.ears(K,p,[p[0],up,0],0,{gap:.032,w:.082,e:.026,r:.022,...g});return}
    if(k==='lat'){K.add(F,bar([p[0],up,0],[p[0],p[1],p[2]-Math.sign(p[2])*.02],.06,.055));this.ears(K,p,[p[0],p[1]-.03,p[2]],2,{w:.06});return}
    const hub=Math.abs(p[0]-a.diffX)<.13;this.ears(K,p,[p[0],hub?up+.05:up,0],0,{w:p[1]-up>.12?.17:.092,...g})},

  /* ---------- what's strung between the frame and the axles ----------
     Everything that moves. sim: a running one, or one standing still just to see where things go */
  string(sim){this.struts=[];this.rubber_=[];const{P,S,proto:q,o,rx}=this,ch=sim.ch,at=(b,l)=>k=>b.at(l,k),tub=o.body.style==='tub';
    if(tub)return this.hull(sim);
    for(const l of sim.links){const a=l.b.axle,t=a.susp.type;this.at_=[P.axles.indexOf(a),'susp'];if(Math.abs(l.A[0])>2||t.startsWith('leaf')||a.susp.drawn&&!a.susp.drawn.arms)continue;let A=l.A,B=[l.b.home[0]+l.B[0],l.b.home[1]+l.B[1],l.b.home[2]+l.B[2]];
      if(a.susp.split){const tie=Math.abs(l.B[1])<.02,low=l.B[1]<0,s=Math.sign(l.b.home[0]);
        // an arm that would run through the rail starts at the outside of it
        const k=(rx+.075-Math.abs(A[0]))/(Math.abs(B[0])-Math.abs(A[0])),h=lerp(A[1],B[1],clamp(k,0,1)),y=this.ry(A[2]);if(!low&&k>0&&k<.7&&Math.abs(h-y)<.10)A=mid3(A,B,k);if(tie&&o.steering!=='skid'){const w=sim.wheels.find(w=>w.b===l.b),z=l.B[2],t=()=>w?.steer||0,rack=e=>k=>ch.at([e+z*Math.sin(t()),A[1],A[2]],k);if(s>0)S(q.shL,rack(rx+.05),rack(-rx-.05),{mA:0,mB:0});S(q.half,rack(s*(rx+.05)),k=>l.b.at([l.B[0]+z*Math.sin(t()),l.B[1],z*Math.cos(t())],k),{mA:0,mB:'arm'});continue}if(tie)continue;S(low?q.arm:q.link,at(ch,A),at(l.b,l.B),{mA:low?'cradle':'lat',mB:'ball'})}
      else S(q.link,at(ch,A),at(l.b,l.B))}
    sim.axles.forEach((ax,i)=>{this.at_=[i,'susp'];const a=ax.a,t=a.susp.type,d=a.z>0?-1:1,hy=o.axles[i].suspension?.spring==='hydro',lid=this.lid?.(a)??1e9;
      if(a.susp.drawn)this.drawn(ax,a.susp.drawn,sim);
      else if(t.startsWith('leaf')){// long as it can be without running off the frame or into the next axle's
        const next=e=>P.axles.reduce((q,o)=>e*(o.z-a.z)>.01?Math.min(q,Math.abs(o.z-a.z)/2-.075):q,.62),out=a.z>0?this.rz[1]-.045-a.z:a.z-this.rz[0]-.045;this.leaves(ax,sim,{x:a.susp.perch,out:Math.min(next(-d),Math.max(.34,out)),inn:next(d)});
        for(const sp of ax.sp){const s=sp.side,x=a.susp.perch,T=Math.min(a.y+Math.max(.46,a.susp.up+.32),lid),lean=T-a.y<.40?.16:.05,A=[s*(x-lean),T,a.z+d*.13],B=[s*(x+(this.cart?0:.085)),a.portal-.075,d*.055];S(q.shU,at(ch,A),at(sp.b,B),{part:[0,.52],mA:'up',mB:'up'});S(q.shL,at(ch,A),at(sp.b,B),{part:[.5,1]})}}
      else for(const sp of ax.sp){const s=sp.side;let A,B;
        if(ax.solid){const x=Math.abs(sp.b.home[0]+sp.l[0]),T=Math.min(a.y+Math.max(.52,a.susp.up+.38),lid);A=[s*(x-(T-a.y<.42?.13:.08)),T,a.z+d*.10];B=at(sp.b,[s*x,a.portal+.085,0])}
        else{// it stands on the lower arm, inboard of the tire
          const r=hy?.07:.05,xi=Math.abs(this.armIn(a)),xo=a.track/2-.12,xm=Math.min(a.track/2-P.wid/2-r-.05,lerp(xi,xo,.72)),k=clamp((xm-xi)/(xo-xi),.35,.85),T=Math.min(a.y+Math.max(.50,a.susp.up+.36),lid),I=[s*xi,a.y-.10,a.z],U=[0,0,0],W=[0,0,0];A=[s*Math.max(rx+r+.055,Math.min(xm-.02,rx+.17)),T,a.z];B=e=>{ch.at(I,U);sp.b.at([-s*.12,-.13,0],W);const R=ch.R;for(let j=0;j<3;j++)e[j]=lerp(U[j],W[j],k)+R[j*3+1]*.055;return e};const leg=z=>e=>{ch.at([I[0],I[1],a.z+z],U);sp.b.at([-s*.12,-.13,0],W);for(let j=0;j<3;j++)e[j]=lerp(U[j],W[j],k);return e};S(q.arm,leg(.2),leg(-.2),{mA:0,mB:0});const seat=e=>{leg(.0)(e);return e};S(q.shL,seat,B,{mA:0,mB:0});S(q.knob,B,e=>{B(e);e[1]+=.1;return e},{knob:.8})}
        const F=at(ch,A),oA={mA:'up',mB:ax.solid?'up':'perch',r:hy?.07:.055};if(hy){S(q.hyd,F,B,{part:[0,.6],...oA});S(q.shU,F,B,{part:[.55,1]})}else{S(q.shU,F,B,{part:[0,.5],...oA});S(q.shL,F,B,{part:[.45,1]});S(q.coil,F,B,{part:[.09,.88]})}}
      // steering: an arm on each knuckle and a bar between them. Then either a ram on the axle, or a box on the left rail with a bar across to the far knuckle
      if(a.steer&&ax.solid&&!this.cart&&o.steering!=='skid'){this.at_=[i,'steer'];const f=a.z>0?1:-1,z=f*this.reach(o.axles[i]),X=this.king(a),b=ax.bodies[0],h=a.portal,no={mA:0,mB:0},turn=s=>ax.w.find(w=>w.side===s)?.steer||0,end=(s,y=.02)=>k=>{const t=turn(s);return b.at([s*X+z*Math.sin(t),h+y,z*Math.cos(t)],k)},ball=(f,k=.8)=>S(q.knob,f,o=>{f(o);o[1]+=.1;return o},{knob:k,...no});
        for(const s of[1,-1]){S(q.slip,at(b,[s*X,h+.005,0]),end(s),no);ball(end(s))}S(q.tie[o.axles[i].design?.rod]||q.half,end(1),end(-1),no);
        if(o.steering!=='full hydro'){const y=Math.min(this.ry(a.z+f*.34)-.13,a.y+h+.17),zb=a.z+f*.28,P0=k=>ch.at([rx-.035+z*Math.sin(turn(-1)),y,zb],k);S(q.half,P0,end(-1,.066),{mA:'pitman',mB:0});ball(end(-1,.066),.7);ball(P0,.7);S(q.slip,at(ch,[rx-.035,this.ry(zb)-.085,zb]),P0,no)}}});
    this.shafts(sim);this.at_=null;if(P.ties?.length&&!this.no.size)this.plumbing(sim)},
  // a boat with wheels: every axle goes straight in through the side
  hull(sim){const{S,proto:q}=this,ch=sim.ch,w=this.hw;for(const ax of sim.axles)for(const s of[1,-1]){const b=ax.solid?ax.bodies[0]:ax.bodies.find(b=>Math.sign(b.home[0])===s),a=ax.a;S(q.slip,k=>ch.at([s*(w-(ax.solid?.02:.10)),a.y,a.z],k),k=>b.at([s*((ax.solid?a.track/2:0)-.045),0,0],k),{mA:0,mB:0,spin:ax.i*2+(s>0?0:1),rate:s})}},
  // how far ahead of the axle its tie rod runs: past the cover on the diff, with a finger to spare
  reach(x){return .14*(x.weight>420?1.2:1)+.076},
  // how far out a solid axle's steering arms sit: inside the tire, with room for it to turn
  king(a){return a.track/2-this.P.wid*(a.wheel.belt?.24:.64)-(a.wheel.belt?.10:.012)},
  // where an independent axle's lower arms hinge
  armIn(a){return a.susp.drawn?.arms?.x??a.track*.17},
  /* driveshafts, with a joint at each end. An axle that's behind another one gets its shaft from that one */
  shafts(sim){const{S,proto:q,o}=this,ch=sim.ch,at=(b,l)=>k=>b.at(l,k),D=sim.axles.filter(x=>x.a.driven);if(!this.cart&&o.engine.motors==='one'&&this.tc)for(const f of[1,-1]){let last=null;for(const ax of D.filter(x=>x.solid&&(x.a.z>this.tc[2]?1:-1)===f).sort((p,r)=>f*(p.a.z-r.a.z))){this.at_=[ax.i,'shaft'];const a=ax.a,A=last?at(last.bodies[0],[last.a.diffX,last.a.portal,f*.28]):at(ch,[a.diffX*.5+.02,this.tc[1],this.tc[2]+(f>0?.175:-.15)]),B=at(ax.bodies[0],[a.diffX,a.portal,-f*.285]),i=ax.i*2,no={mA:0,mB:0,spin:i};S(q.shaft,A,B,no);S(q.yoke,A,B,{...no,cap:.085});S(q.yoke,B,A,{...no,cap:.085,back:1});S(q.slip,A,B,{...no,cap:.20,off:.07});last=ax}}
    for(const ax of D)if(!ax.solid&&o.engine.motors!=='per wheel')for(const b of ax.bodies){this.at_=[ax.i,'half'];const s=Math.sign(b.home[0]),a=ax.a,A=at(ch,[s*.185,a.y+a.portal*.5,a.z]),B=at(b,[-s*.12,0,0]),i=ax.i*2+(s>0?0:1),no={mA:0,mB:0,spin:i};S(q.half,A,B,{...no,rate:s});S(q.boot,A,B,{...no,rate:s,cap:.12});S(q.boot,B,A,{...no,rate:s,cap:.12,back:1})}},
  /* leaf springs. out, inn: how far the eyes are from the axle, toward the bumper and toward the middle. The outside end hangs on a shackle that swings as the spring gets longer */
  leaves(ax,sim,{x,out,inn,swing='out',pack='full',G=.10,tied=0}){const{S,proto:q}=this,ch=sim.ch,a=ax.a,d=a.z>0?-1:1,h=a.portal,g=pack==='main'?q.leaf1:q.leaf,both=swing==='both',E=.13;
    for(const s of[1,-1]){const sp=ax.sp[s>0?0:1],X=s*x,b=ax.bodies[0],eyes={},grow=()=>clamp((sp.s+.02)*(both?.17:.34),-.6*G,.6*G)/G;
      for(const e of[1,-1]){const inner=e===d,L=inner?inn:out,z=a.z+e*L,sw=both||(swing==='in')===inner&&swing!=='none',H=[X,a.y+E+G*.96,z-e*.01],eye=sw?k=>{const r=grow();return ch.at([X,H[1]-G*Math.cos(r),H[2]+e*G*Math.sin(r)],k)}:k=>ch.at([X,a.y+E,z],k);
        for(const y of pack==='double'?[0,-.115]:[0]){const end=y?k=>{eye(k);const R=ch.R;k[0]+=R[1]*y;k[1]+=R[4]*y;k[2]+=R[7]*y;return k}:eye;S(g,k=>b.at([X,h+.12+y,0],k),end,{flat:1,mA:0,mB:sw||y?0:'eye'});if(y)S(q.plate,end,eye,{mA:0,mB:0})}
        if(sw){for(const w of[.049,-.049])S(q.shack,k=>ch.at([X+w,H[1],H[2]],k),k=>{eye(k);const R=ch.R;k[0]+=R[0]*w;k[1]+=R[3]*w;k[2]+=R[6]*w;return k},{mA:w>0?'pin':0,mB:0,pin:H,past:.03});S(q.barrel,eye,k=>{eye(k);const R=ch.R;k[0]+=R[0]*.1;k[1]+=R[3]*.1;k[2]+=R[6]*.1;return k},{knob:1,mA:0,mB:0});
          if(tied){const T=r=>k=>{const w=grow();return ch.at([X-s*.09,H[1]+r*Math.cos(w),H[2]-e*r*Math.sin(w)],k)};eyes[e]=T(e>0?.1:-.1);S(q.shL,k=>ch.at([X-s*.09,H[1],H[2]],k),eyes[e],{mA:0,mB:0})}}}
      if(eyes[1]&&eyes[-1]){S(q.shL,eyes[1],eyes[-1],{mA:0,mB:0});for(const e of[1,-1])S(q.knob,eyes[e],k=>{eyes[e](k);k[1]+=.1;return k},{knob:1,mA:0,mB:0})}}},

  /* ---------- working out where the steel goes ----------
     Stand the rig up with nobody in it, string everything, and look at both ends of every piece */
  bolt(){if(!this.K)return;const P=this.P,flat={top:1e6,gx:0,gz:0,water:null,ground(){return 0},surface(){return 1},isWater(){return false}},s=new Sim(P,flat),K=this.K,zero=b=>{b.q=[0,0,0,1];b.frame()};s.ch.x=[0,0,0];zero(s.ch);for(const c of s.cars){c.x=[...c.home];zero(c)}this.tabs=s.cars.map(()=>[]);this.string(s);const seen=new Set(),A=[0,0,0],B=[0,0,0],C=[0,0,0];K.deep=true;
    const rides=(f,p)=>{s.ch.x[1]+=1;f(C);s.ch.x[1]-=1;if(Math.abs(C[1]-p[1]-1)<.01)return-1;for(let i=0;i<s.cars.length;i++){s.cars[i].x[1]+=1;f(C);s.cars[i].x[1]-=1;if(Math.abs(C[1]-p[1]-1)<.01)return i}return-2};
    for(const k of this.struts){if(k.knob&&k.mA==null||k.geo===this.proto.hose||k.geo===this.proto.plate&&k.mA==null)continue;k.A(A);k.B(B);const L=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])||1,u=[0,1,2].map(i=>(B[i]-A[i])/L),pt=k.part||[0,1];
      for(const[f,p,v,mk,ok]of[[k.A,A,u,k.mA,pt[0]<.02],[k.B,B,u.map(q=>-q),k.mB,pt[1]>.98]]){if(mk===0||!ok&&mk==null||k.cap)continue;const q=k.pin&&mk==='pin'?k.pin:[...p],key=q.map(c=>Math.round(c*50)).join();if(seen.has(key))continue;const on=rides(f,p),kind=mk||(Math.abs(v[1])>.62?'up':Math.abs(v[2])>=Math.abs(v[0])?'link':'lat');if(kind==='perch'){seen.add(key);continue}if(on===-2)continue;seen.add(key);
        if(on===-1){if(kind==='cradle')continue;if(kind==='pitman'){const F=this.m.frame,y=this.ry(q[2]);K.add(this.m.iron,chunk(.11,.135,.15,.025),this.rx-.045,y-.0075,q[2]);K.add(this.m.iron,cyl(.032,.06,8),this.rx-.035,y-.08,q[2]);continue}this.lug(q,v,kind,k.r||(k.geo===this.proto.hyd?.07:k.geo===this.proto.bag?.09:.036))}
        else{const b=s.cars[on],l=[q[0]-b.home[0],q[1]-b.home[1],q[2]-b.home[2]];this.tabs[on].push([l,v,kind,b.axle])}}}
    for(const[i,a]of P.axles.entries())if(a.susp.split&&!this.cart&&!this.no.has('axle-'+(i<P.axles.length/2?'f':'r'))&&this.o.body.style!=='tub'&&!a.susp.drawn?.hinge)this.cradle(a);
    K.deep=false},
  // what an independent axle hangs from: two tubes across, legs up to the rails, and the gears in the middle
  cradle(a){const{K,m,rx}=this,x=this.armIn(a),y=a.y-.10,F=m.frame,one=this.o.engine.motors;if(a.steer){const z=a.z-.15;K.add(m.iron,put(cyl(.026,rx*2+.10,8),0,0,0,0,0,PI/2),0,a.y,z);K.add(m.iron,put(cyl(.038,.34,9),0,0,0,0,0,PI/2),-.08,a.y,z);for(const s of[1,-1]){K.add(m.black,put(cyl(.034,.12,8,.024),0,0,0,0,0,-s*PI/2),s*(rx-.02),a.y,z);K.add(F,bar([s*rx*.72,a.y,z],[s*(rx-.005),this.ry(z)-.03,z],.045,.05))}}for(const z of[.2,-.2]){K.add(F,chunk(x*2+.05,.055,.06,.01),0,y,a.z+z);for(const s of[1,-1]){const top=this.ry(a.z+z);K.add(F,bar([s*x,y-.01,a.z+z],[s*rx,top-.02,a.z+z],.055,.06));this.pin(K,[s*(x+.012),y,a.z+z],2,.075,.032,.12)}}for(const s of[1,-1])K.add(F,chunk(.045,.05,.36,.008),s*x,y,a.z);
    if(a.driven&&one!=='per wheel'){const c=a.y+a.portal*.5;K.add(m.iron,put(blob(.5,1),0,0,0,0,0,0,[.27,.25,.27]),0,c,a.z);for(const s of[1,-1]){K.add(m.iron,put(cyl(.052,.10,10),0,0,0,0,0,PI/2),s*.135,c,a.z);K.add(m.steel,put(cyl(.058,.014,10),0,0,0,0,0,PI/2),s*.182,c,a.z);K.add(F,bar([s*.06,c-.02,a.z+.03*s],[s*.06,y,a.z+.2*s],.045,.045))}K.add(m.iron,put(cyl(.05,.18,8),0,0,0,PI/2),0,c,a.z+(a.z>0?-1:1)*.17);if(one==='per axle')K.add(m.steel,put(cyl(.12,.24,12),0,0,0,PI/2),0,c+.05,a.z+(a.z>0?-1:1)*.30)}},

  /* ---------- wheel wells ----------
     A liner that follows the opening and a wall behind it, so you can't see through a wheel into the cab. x: how far in the wall is */
  well(zc,ra,yF,yB,o={}){const{K,m,W,P}=this,a=P.axles.reduce((p,q)=>Math.abs(q.z-zc)<Math.abs(p.z-zc)?q:p),x=o.x??this.wall(a),xo=(o.out??W)-.034,pts=this.arch(zc,ra+.010,yF,yB,o.zMax,9),M=o.M||m.frame,n=pts.length,[z,y]=pts[0],b=o.front?Math.max(this.yr,y-.16):1e9,yf=Math.min(yF,o.lowF??1e9,b),yb_=yB,lowAt=z=>lerp(yb_,yf,clamp((z-pts[n-1][0])/(pts[0][0]-pts[n-1][0]),0,1));
    this.liner(pts,xo,x,lowAt,M);
    // ahead of a front wheel it comes down behind the bumper, with its outside corner cut away so it doesn't hang out past the end
    if(y-b>.03)for(const s of[1,-1])K.add(M,sheet([[0,0],[.12,.4],[.45,.8],[.7,1]].map(([k,q])=>[[s*lerp(xo,x,k),lerp(y,b,q),z],[s*x,lerp(y,b,q),z]])))},
  // pts: the opening, front to back. xo, x: the skin and the wall. low: how far down the wall goes at any spot
  liner(pts,xo,x,low,M=this.m.frame){const{K}=this;for(const s of[1,-1]){K.add(M,sheet([pts.map(([z,y])=>[s*xo,y,z]),pts.map(([z,y])=>[s*x,y,z])]));const w=[];for(let i=1;i<pts.length;i++){const[p,q]=[pts[i-1],pts[i]],a=Math.min(p[1],low(p[0])),b=Math.min(q[1],low(q[0]));w.push(s*x,p[1],p[0],s*x,q[1],q[0],s*x,b,q[0],s*x,p[1],p[0],s*x,b,q[0],s*x,a,p[0])}const g=tri3(w);g.thin=1;K.add(M,g)}},
  // how high a wheel opening is at z. A long way down if z isn't in one
  over(z,zc,ra){const d=(z-zc)/1.02,q=ra*ra-d*d;return q>0?this.yA+.05+Math.sqrt(q):-9},
  // a door seam that stops where the wheel opening starts
  seam(x,z,y1,y0,ra){const y=Math.max(y0,...[this.zf,this.zl].map(c=>this.over(z,c,ra)+.012));if(y1-y>.04)this.K.add(this.m.black,chunk(.008,y1-y,.009,.001),x,(y1+y)/2,z)},
  /* a cab that sits over the front wheels. Its bottom edge goes up and over every wheel it meets, even one that's half behind it.
     Then the liner, the wall, a shelf inside over each wheel, a rubber edge, a box over anything standing up beside the seats, and a floor that goes over the frame wherever that comes up. Returns the edge, front to back */
  house({zN,zC,lo,fl,rc,lid,zi=zN-.30}){const{K,m,W,yr,rx,P}=this,A=P.axles,rise=z=>Math.max(...A.map(a=>this.over(z,a.z,rc))),low=z=>Math.max(z>this.zf?lo:yr,rise(z)),cut=trace(low,zN-.02,zC),hood=cut.filter(([z,y])=>rise(z)>=y-.002),z1=hood[0][0],wall=this.wall(A[0]),top=Math.max(...hood.map(p=>p[1]))+.022,ahead=zN-.05-z1,rail=Math.max(...[zN,...this.rs.filter(z=>z<zN&&z>zC),zC].map(z=>this.ry(z)))+.055;const sill=fl-.01;if(rail>fl+.015)fl=rail;
    this.sx=Math.min(W*.44,wall-W*.28-.02);this.lid=a=>a.z>zC-.1?lid:this.lidBack??1e9;this.liner(hood,W-.024,wall,()=>sill);if(ahead>.03){K.add(m.frame,chunk(W*1.7,.03,ahead,.006),0,lo+.005,z1+ahead/2);if(ahead>.13)K.add(m.frame,chunk(W*1.92,.03,ahead-.10,.006),0,lo+.005,z1+(ahead-.10)/2)}
    for(const s of[1,-1]){const x=wall-.012;if(ahead>.03&&lo>fl)K.add(m.frame,chunk(.022,lo-fl+.03,ahead,.004),s*(wall-.01),(lo+fl)/2,z1+ahead/2);K.add(m.dark,chunk(W-.04-x,.022,zi-zC-.03,.006),s*(W-.04+x)/2,top,(zi+zC)/2+.015);K.add(m.dark,chunk(.022,top-fl,zi-zC-.03,.006),s*x,(top+fl)/2,(zi+zC)/2+.015);K.add(m.trim,pipe(hood.map(([z,y])=>[s*(W+.004),y,z]),.016,5));
      if(lid+.025>fl)for(const a of A)if(a.z>zC-.1){const xi=Math.min(rx-.03,a.susp.split?9:a.susp.perch-.24);K.add(m.frame,chunk(wall-xi,lid+.045-fl,.34,.012),s*(wall+xi)/2,(lid+.045+fl)/2,a.z)}}
    this.floor(zN-.06,zC+.02,fl,wall,m.frame,0);return{low,cut,wall,top,yk:low(zC)}},
  // the wall behind a cab like that, narrow at the bottom if there's a wheel beside it
  bulkhead(z,y1,yk,wall,M,t=.05){const{K,W,yr}=this;K.add(M,chunk(W*1.96,y1-yk,t,.012),0,(y1+yk)/2,z);if(yk>yr+.03)K.add(M,chunk(wall*2+.03,yk-yr+.05,t,.012),0,(yk+yr)/2+.005,z)},
  /* where your feet go: a board that leans back off the firewall and covers whatever the frame has coming up behind it. y1: there's no firewall here yet, so draw one, up to there. Beside a front wheel it's only as wide as wall, up to top */
  toes(z,w,y1,wall=w,top=-9){const f=this.fy-.008,k=f+.25,go=l=>this.K.add(this.m.frame,sheet(l.map(([y,z,x])=>[[-x,y,z],[x,y,z]])));if(y1!=null){go([[y1,z,w],[Math.max(top,f),z,w]]);if(top>k)go([[top,z,wall],[k,z,wall]])}go([[k,z+(y1==null?.012:0),wall],[f+.18,z-.07,wall],[f,z-.24,wall]])},
  // a cover over the motor, for anything you sit beside it in, or on top of. Returns how high that comes up
  doghouse(M=this.m.dark,back=-9){const b=this.block,{K}=this,f=this.fy;if(!b||f==null||b.top<f+.01||b.z1<back+.05)return f;const h=b.top+.03-f,z0=Math.max(b.z0-.03,back),z1=b.z1+.03;K.add(M,chunk(b.x1-b.x0+.05,h+.02,z1-z0,.035),(b.x0+b.x1)/2,f+h/2-.01,(z0+z1)/2);return f+h},
  // how far in from the middle the wall behind a wheel stands
  wall(a){return Math.max(this.rx+.06,Math.min(this.W-.16,a.track/2-this.P.wid/2-(a.steer?.075:.045)))},
  // a rolled edge around a wheel opening
  lip(zc,ra,yF,yB,M=this.m.paint,w=.020,zMax,W=this.W){const a=this.arch(zc,ra-.006,yF,yB,zMax),b=this.arch(zc,ra+w,yF,yB,zMax),{K}=this;for(const s of[1,-1])K.add(M,sheet([b.map(([z,y])=>[s*(W-.006),y,z]),a.map(([z,y])=>[s*(W+.013),y,z]),a.map(([z,y])=>[s*(W-.05),y,z])]))},
  // what a back wheel's liner takes out of a floor at y: front, back, and how wide the floor still is between them. It has to end right where the liner comes up through it, or you can see the ground
  bite(y){if(!this.hole)return[];const[p,x]=this.hole,z=[];p.forEach((b,i)=>{const a=p[i-1];if(a&&(a[1]-y)*(b[1]-y)<0)z.push(lerp(a[0],b[0],(y-a[1])/(b[1]-a[1])));if(b[1]>y)z.push(b[0])});return z.length>1?[[Math.max(...z),Math.min(...z),x]]:[]},
  // a floor that reaches the sides, and the sill it's welded to
  floor(z1,z0,y,w=this.W-.02,M=this.m.frame,sill=1){const{K}=this,H=this.hump;this.fy=y+.02;const top=z=>{let i=1;while(i<3&&z<H[i][0])i++;const[a,b]=[H[i-1],H[i]];return lerp(b[1],a[1],clamp((z-b[0])/(a[0]-b[0]),0,1))};if(H&&H[3][0]<z1-.05&&H[0][0]>z0&&top(Math.min(z1,H[0][0]))>this.fy+.02){const a=Math.min(z1,H[0][0]);let h=Math.max(z0,H[3][0]);for(let i=3;i;i--){const[p,q]=[H[i-1],H[i]];if(q[1]<this.fy&&p[1]>this.fy)h=Math.max(h,lerp(q[0],p[0],(this.fy-q[1])/(p[1]-q[1])))}const end=.10;this.humpAt=z=>z>a?this.fy:lerp(Math.max(this.fy,top(Math.max(z,h))),this.fy,clamp((h-z)/end,0,1));const row=(z,k=1)=>[-.235,-.20,-.13,.21,.27,.305].map((x,i)=>[x,i%5?Math.max(y+.02,lerp(y+.02,top(z)-(i===1||i===4?.03:0),k)):y+.01,z]);K.add(M,sheet([row(a),...H.slice(1,3).filter(p=>p[0]<a-.01&&p[0]>h+.01).map(p=>row(p[0])),row(h),row(h-end,.0)]))}let q=[[z1,z0,w]];for(const[a,b,x]of this.bite(y+.02))q=q.flatMap(([f,r,k])=>b>=f||a<=r?[[f,r,k]]:[[f,Math.min(f,a),k],[Math.min(f,a),Math.max(r,b),Math.min(k,x)],[Math.max(r,b),r,k]].filter(e=>e[0]-e[1]>.01));for(const[f,r,k]of q){K.add(M,chunk(k*2,.04,f-r,.006),0,y,(f+r)/2);if(sill&&k===w)for(const s of[1,-1])K.add(M,chunk(.06,.085,f-r,.012),s*(w-.03),y-.03,(f+r)/2)}},
  // under a wagon: a floor at the sill, a step up over the back axle, and nothing you can see daylight through
  under(zf,zl,zT,ra,lo,yb){const{K,m,W,yr}=this,A=this.P.axles,a=A[A.length-1],up=Math.max(lo+.03,yr+.055+this.kick[A.length-1]+.035),step=zl+Math.min(.30,ra*.6);this.lid=q=>q.z<(zf+zl)/2?up-.055:9;this.hole=[this.arch(zl,ra+.010,yr,lo-.02,1e9,9),this.wall(a)+.005];
    this.floor(step+.02,zT+.03,up,W-.04,m.frame,0);this.floor(zf-.6,step,yr+.05,W-.04);this.cargo=up+.02;K.add(m.frame,chunk(this.wall(a)*2,up-yr-.03,.03,.006),0,(up+yr)/2+.02,step);K.add(m.frame,chunk(W*2-.09,yb-yr-.05,.03,.006),0,(yb+yr)/2-.02,zf-.63);this.toes(zf-.63,W-.045);
    K.add(m.trim,chunk(W*1.86,.12,.05,.012),0,lo-.035,zT+.045);for(const s of[1,-1])K.add(m.frame,chunk(.05,.10,Math.max(.05,zl-ra-zT-.02),.01),s*(W-.085),lo+.0,(zl-ra+zT)/2)},
  // steel from the frame out to a bumper
  horns(y,z,front=true){if(this.o.body.style==='tub')return;const{K,m,rx}=this,e=front?this.rz[1]:this.rz[0],r=this.ry(e),d=front?1:-1;K.deep=true;for(const s of[1,-1]){K.add(m.frame,bar([s*rx,r,e-d*.06],[s*rx,lerp(r,y,.5),e+d*.01],.074,.12));K.add(m.frame,bar([s*rx,lerp(r,y,.4),e-d*.01],[s*rx,y,z],.074,.095))}K.deep=false},
  // how far back the end of a front bumper can go before it's in the tire's way
  clearOf(z){return Math.max(z,this.zf+this.R+.075)},
  /* anything sitting on top of the rig that isn't quite touching it gets feet */
  feet(E,K=this.K){const{m}=this,box=g=>{g.computeBoundingBox();return g.boundingBox},all=[];for(const[M,gs]of K.b)if(!M.transparent)for(const g of gs)if(!E.includes(g))all.push([g,box(g)]);const hit=(x,y,z,skip)=>{let best=-1e9;const try_=(g,b)=>{if(x<b.min.x-.001||x>b.max.x+.001||z<b.min.z-.001||z>b.max.z+.001||b.min.y>y||b.max.y<best)return;const p=g.attributes.position.array;for(let i=0;i<p.length;i+=9){const ax=p[i],az=p[i+2],bx=p[i+3],bz=p[i+5],cx=p[i+6],cz=p[i+8],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(u<0||v<0||w<0)continue;const h=u*p[i+1]+v*p[i+4]+w*p[i+7];if(h<=y+.004&&h>best)best=h}};for(const[g,b]of all)try_(g,b);for(const g of E)if(g!==skip)try_(g,g.boundingBox);return best};
    for(const g of E)box(g);for(const g of E){const b=g.boundingBox,w=b.max.x-b.min.x,l=b.max.z-b.min.z;if(w<.16||l<.16)continue;const y=b.min.y,q=[];for(const u of[.14,.86])for(const v of[.14,.86]){const x=lerp(b.min.x,b.max.x,u),z=lerp(b.min.z,b.max.z,v);q.push([x,z,hit(x,y,z,g)])}const gaps=q.map(r=>y-r[2]);if(Math.min(...gaps)<.006||Math.min(...gaps)>.40)continue;for(const[x,z,h]of q)if(y-h>.005&&y-h<.40)K.add(m.frame,chunk(Math.min(.08,w*.2),y-h+.03,Math.min(.08,l*.2),.008),x,(y+h)/2,z)}}
});
