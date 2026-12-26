/* What you watch while something loads: the electric XJ in white lines on black, going over ground, with a drone alongside.
   Every bit of it is drawn from a few hundred numbers, so there's nothing to download and nothing to wait for. It draws on its own thread wherever the
   phone allows that, so loading can't make it stutter, and it goes for as long as the loading does. Nothing here knows about the game.

   FILM is the whole film. It gets turned into text and handed to that other thread, so it can't use anything from outside itself */
const FILM=cv=>{
  const g=cv.getContext('2d',{alpha:false}),{sin,cos,hypot,atan2,max,min,floor,PI,sqrt,abs,tan,exp}=Math,mix=(a,b,k)=>a+(b-a)*k,sat=v=>v<0?0:v>1?1:v,ease=v=>v*v*(3-2*v),IN=.0254;
  let W=1,H=1,D=1,tall=false,t=0,last=0,on=false,id=0;
  const next=f=>typeof requestAnimationFrame==='function'?requestAnimationFrame(f):setTimeout(()=>f(performance.now()),16);

  /* ---------- ground ----------
     x is the way it drives, z is away from the camera. It's worked out on the same half yard grid it's drawn on, so a tire sits on the lines you see */
  const hash=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},
  noise=(x,z)=>{const i=floor(x),j=floor(z),a=ease(x-i),b=ease(z-j);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)};
  const land=(x,z)=>{const far=sat((z-5)/60),b=z<-1.6?-z-1.6:0;
    let y=1.9*noise(x*.036,z*.03+7)+.75*noise(x*.11+9,z*.10)+.22*noise(x*.33,z*.33+40)-.05*b*b*.5-.05*b;
    // rock on the trail: mostly under one side at a time, so the axles have something to do
    const r=noise(x*.62+3,z*.62+90),l=sat(1-abs(z)/4.6);y+=l*max(0,r-.5)*1.7;const q=((x+hash(floor(x/19),5)*7)%19+19)%19;y+=l*.34*sat((q-3)/.5)*sat((13-q)/7);
    return y+far*far*(-1+8*noise(x*.016,z*.02+60))};
  const S=.5,node=(i,j)=>land(i*S,j*S),lay=(x,z)=>{const u=x/S,v=z/S,i=floor(u),j=floor(v),a=u-i,b=v-j;return mix(mix(node(i,j),node(i+1,j),a),mix(node(i,j+1),node(i+1,j+1),a),b)};
  // rows of the grid, far to near, and how far apart the lines across them are
  const rows=[];for(let z=112;z>40;z-=8)rows.push([z,8]);for(let z=40;z>20;z-=4)rows.push([z,4]);for(let z=20;z>9;z-=2)rows.push([z,2]);for(let z=9;z>5;z-=1)rows.push([z,1]);for(let z=5;z>=-10;z-=.5)rows.push([z,.5]);

  /* ---------- the drone ---------- */
  const C=[0,0,0],R=[1,0,0],U=[0,1,0],F=[0,0,1];let Z=1,ox=0,oy=0;
  const X=(x,y,z)=>{const a=x-C[0],b=y-C[1],c=z-C[2],d=a*F[0]+b*F[1]+c*F[2];P[2]=d;const k=Z/(d<.3?.3:d);P[0]=ox+(a*R[0]+b*R[1]+c*R[2])*k;P[1]=oy-(a*U[0]+b*U[1]+c*U[2])*k;return P},P=[0,0,0];
  const ink=v=>{const k=Math.round(255*sat(v));return`rgb(${k},${k},${k})`};
  const poly=(l,n=l.length)=>{for(let i=0;i<n;i++){const p=l[i];i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}};

  /* ---------- the truck ----------
     Inches, from the front axle: x forward, y up from the bottom of the doors, z out to the side you see. An electric Cherokee on forties */
  const WB=106,TR=34.5,RT=20,TW=6.75,sill=27.5,side=34.5,top=29.2;
  const M=[1,0,0,0,1,0,0,0,1],O=[0,0,0];  // body: which way it's turned, and where the front axle would be with no springs
  const V=(x,y,z)=>{x=(x+WB/2)*IN;y=(y-sill+40)*IN;z=-z*IN;return X(Q[0]=O[0]+M[0]*x+M[1]*y+M[2]*z,Q[1]=O[1]+M[3]*x+M[4]*y+M[5]*z,Q[2]=O[2]+M[6]*x+M[7]*y+M[8]*z)},Q=[0,0,0];
  // can you see a face that points this way, from here?
  const seen=(p,n)=>{V(...p);const[a,b,c]=n;return(C[0]-Q[0])*(M[0]*a+M[1]*b-M[2]*c)+(C[1]-Q[1])*(M[3]*a+M[4]*b-M[5]*c)+(C[2]-Q[2])*(M[6]*a+M[7]*b-M[8]*c)>0};
  const out=(y)=>y<=24.5?side:mix(side,top,(y-24.5)/21.3);
  // a panel: its corners, and which way it points. No direction means you see it from either side
  const panel=(l,n,w=1.9,v=1)=>{if(n&&!seen(l[0],n))return false;g.beginPath();poly(l.map(p=>{const s=V(...p);return[s[0],s[1]]}));g.closePath();g.fillStyle='#000';g.fill();g.lineWidth=w*D;g.strokeStyle=ink(v);g.stroke();return true};
  const marks=(ls,w=1.15,v=.72)=>{g.beginPath();for(const l of ls)poly(l.map(p=>{const s=V(p[0],p[1],p[2]);return[s[0],s[1]]}));g.lineWidth=w*D;g.strokeStyle=ink(v);g.stroke()};
  const on_=(l,s)=>l.map(([x,y])=>[x,y,s*out(y)]),shut=l=>[...l,l[0]];
  const box=(x0,x1,y0,y1,z0,z1,w=1.5,v=.95)=>{const f=(n,...l)=>panel(l,n,w,v),a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0],e=[x0,y0,z1],h=[x1,y0,z1],i=[x1,y1,z1],j=[x0,y1,z1];f([0,-1,0],a,b,h,e);f([-1,0,0],a,d,j,e);f([1,0,0],b,c,i,h);f([0,1,0],d,c,i,j);f([0,0,1],e,h,i,j)};
  const arch=(c,o=0)=>[[c-24-o,-(o?1:0)],[c-17-o*.7,19.5+o],[c+17+o*.7,19.5+o],[c+23.5+o,-(o?1:0)]];
  const low=[[26,22.6],[-21,24.5],[-139,24.5],[-138.6,3],...arch(-WB),...[[-82,0],[-24.5,0]],...arch(0),[25.6,4]],
    high=[[-21,24.5],[-37.5,44],[-43,45.8],[-131,45.8],[-135.6,44],[-139,24.5]],
    glass=[[[-29.5,26.4],[-41.6,43],[-57.4,43],[-57.4,26.4]],[[-61,26.4],[-61,43],[-86.6,43],[-89.6,26.4]],[[-94.2,26.4],[-91.4,43],[-126.8,43],[-130.6,26.4]]],
    seams=[[[-22.6,24.5],[-25.4,1.4],[-59.2,1.4],[-59.2,44.4]],[[-59.2,1.4],[-81,1.4],[-88.4,20.6],[-91.6,24.5],[-88.8,44.4]],[[-20,15],[-82.6,15]],[[-50.4,20.6],[-56.6,20.6]],[[-80,20.6],[-86,20.6]]];

  const wheels=[{x:0,s:1},{x:0,s:-1},{x:-WB,s:1},{x:-WB,s:-1}].map(w=>({...w,y:0,hub:[0,0,0]})),ax=[{y:0,r:0},{y:0,r:0}],B={x:0,y:0,vy:0,p:0,vp:0,r:0,vr:0,go:3.4,spin:0,steer:0,yaw:0};
  // where the tire would sit on the ground under it, feeling out over its whole footprint
  const rest=(x,z)=>{const r=RT*IN;let h=-1e9;for(let i=-5;i<=5;i++){const d=i/5.5*r,c=sqrt(r*r-d*d);for(const o of[-.13,.13])h=max(h,lay(x+d,z+o)+c)}return h};
  const drive=dt=>{const wb=WB*IN,tr=TR*IN;B.steer=.10*sin(t*.41)+.05*sin(t*.93+1);B.yaw=.05*sin(t*.41-.9);B.go+=((3.5-3.1*(B.p>0?B.p:B.p*.5)*2.2)-B.go)*min(1,dt*1.6);B.x+=B.go*dt;B.spin+=B.go*dt/(RT*IN);
    for(const w of wheels){const q=rest(B.x+w.x*IN,-w.s*tr);w.y+=(q-w.y)*(w.set?1-exp(-dt*26):1);w.set=1}
    for(const i of[0,1]){const a=wheels[i*2],b=wheels[i*2+1];ax[i].y=(a.y+b.y)/2;ax[i].r=atan2(a.y-b.y,2*tr)}
    const y=(ax[0].y+ax[1].y)/2,p=atan2(ax[0].y-ax[1].y,wb),r=(ax[0].r+ax[1].r)*.46,k=62,c=5.6;if(!B.set){B.y=y;B.p=p;B.r=r;B.set=1}
    B.vy+=((y-B.y)*k-B.vy*c)*dt;B.y+=B.vy*dt;B.vp+=((p-B.p)*k-B.vp*c)*dt;B.p+=B.vp*dt;B.vr+=((r-B.r)*k*.8-B.vr*c)*dt;B.r+=B.vr*dt;
    // body: yaw, then nose up, then lean
    const cy=cos(B.yaw),sy=sin(B.yaw),cp=cos(B.p),sp=sin(B.p),cr=cos(B.r),sr=sin(B.r);
    M[0]=cp*cy;M[3]=sp;M[6]=cp*sy;M[1]=-sp*cr*cy+sr*sy;M[4]=cp*cr;M[7]=-sp*cr*sy-sr*cy;M[2]=-sp*sr*cy-cr*sy;M[5]=cp*sr;M[8]=-sp*sr*sy+cr*cy;
    const mx=B.x-WB/2*IN,h=40-sill-RT;O[0]=mx-M[1]*0;O[1]=B.y;O[2]=0;O[0]-=M[1]*(20)*IN;O[1]-=M[4]*(20)*IN;O[2]-=M[7]*(20)*IN};

  /* one tire. a: which way the axle points, so it leans with the axle and turns with the steering */
  const LUG=20,ring=(c,e,f,r,n)=>{const l=[];for(let i=0;i<n;i++){const q=i/n*2*PI,a=cos(q)*r,b=sin(q)*r,s=X(c[0]+e[0]*a+f[0]*b,c[1]+e[1]*a+f[1]*b,c[2]+e[2]*a+f[2]*b);l.push([s[0],s[1]])}return l},
  lugs=(c,e,f,r)=>{const l=[];for(let i=0;i<LUG*4;i++){const q=(((i>>2)+[.06,.5,.60,.96][i&3])/LUG)*2*PI-B.spin,k=(i&3)<2?r:r-1.25*IN,a=cos(q)*k,b=sin(q)*k,s=X(c[0]+e[0]*a+f[0]*b,c[1]+e[1]*a+f[1]*b,c[2]+e[2]*a+f[2]*b);l.push([s[0],s[1]])}return l};
  const tire=(w,i)=>{const A=ax[i>>1],st=(i<2?B.steer:0)+B.yaw,cr=cos(A.r),sr=sin(A.r),n=[-sin(st)*cr*1,sr,-cos(st)*cr],e=[cos(st),0,sin(st)*-1*-1],mx=B.x-WB/2*IN,lx=(w.x+WB/2)*IN;
    // n points out toward the camera on the near side
    e[2]=sin(st);const f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],up=f[1]<0?-1:1;for(const k of[0,1,2])f[k]*=up;
    const z=w.s*TR*IN,c=[mx+lx*cos(B.yaw)+n[0]*z,A.y+n[1]*z,lx*sin(B.yaw)+n[2]*z],see=(C[0]-c[0])*n[0]+(C[1]-c[1])*n[1]+(C[2]-c[2])*n[2]>0?1:-1,near=c.map((v,k)=>v+n[k]*TW*IN*see),back=c.map((v,k)=>v-n[k]*TW*IN*see),r=RT*IN;
    const a=lugs(near,e,f,r),b=lugs(back,e,f,r),N=a.length;
    // the tread: the band between the two outlines, blacked in, then the lugs across the part of it you can see
    g.fillStyle='#000';g.beginPath();for(let k=0;k<N;k++){const q=(k+1)%N;g.moveTo(...a[k]);g.lineTo(...a[q]);g.lineTo(...b[q]);g.lineTo(...b[k]);g.closePath()}g.fill('nonzero');
    const cx=a.reduce((s,p)=>s+p[0],0)/N,cy=a.reduce((s,p)=>s+p[1],0)/N,dx=b.reduce((s,p)=>s+p[0],0)/N-cx,dy=b.reduce((s,p)=>s+p[1],0)/N-cy;
    g.beginPath();for(let k=0;k<N;k++){const q=(k+1)%N,mx_=(a[k][0]+a[q][0])/2-cx,my=(a[k][1]+a[q][1])/2-cy;if(mx_*dx+my*dy<-.02*hypot(dx,dy)*hypot(mx_,my))continue;g.moveTo(...b[k]);g.lineTo(...b[q]);if((k&3)<2){g.moveTo(...a[k]);g.lineTo(...b[k])}}g.lineWidth=1.2*D;g.strokeStyle=ink(.62);g.stroke();
    g.beginPath();poly(a);g.closePath();g.fillStyle='#000';g.fill();g.lineWidth=2*D;g.strokeStyle='#fff';g.stroke();if(see<0&&w.s<0)return;
    g.beginPath();for(const k of[.80,.455,.40]){poly(ring(near,e,f,r*k,30));g.closePath()}g.lineWidth=1.3*D;g.strokeStyle=ink(.85);g.stroke();
    const at=(q,k)=>{const u=cos(q-B.spin)*r*k,v=sin(q-B.spin)*r*k,s=X(near[0]+e[0]*u+f[0]*v,near[1]+e[1]*u+f[1]*v,near[2]+e[2]*u+f[2]*v);return[s[0],s[1]]};
    g.beginPath();for(let k=0;k<8;k++){const q=k/8*2*PI;g.moveTo(...at(q-.1,.15));g.lineTo(...at(q-.13,.36));g.lineTo(...at(q+.13,.36));g.lineTo(...at(q+.1,.15))}for(let k=0;k<12;k++){const q=(k*2+1)/24*2*PI;g.moveTo(...at(q,.415));g.lineTo(...at(q,.44))}poly(ring(near,e,f,r*.11,12));g.closePath();g.lineWidth=1*D;g.strokeStyle=ink(.62);g.stroke()};

  // axles, links and shocks: what you see under it and through the wheel wells
  const under=()=>{const mx=B.x-WB/2*IN,G=(i,x,y,z)=>{const A=ax[i],lx=((i?-WB:0)+x+WB/2)*IN,u=z*IN,v=y*IN;const s=X(mx+lx*cos(B.yaw),A.y+sin(A.r)*u+cos(A.r)*v,lx*sin(B.yaw)-cos(A.r)*u+sin(A.r)*v);return[s[0],s[1]]},v_=(x,y,z)=>{const s=V(x,y,z);return[s[0],s[1]]};
    const rod=(p,q,w,k=.8)=>{g.lineCap='round';g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineWidth=w*D*Z/900;g.strokeStyle=ink(k);g.stroke();g.lineWidth=max(.4,w*D*Z/900-2.4*D);g.strokeStyle='#000';g.stroke();g.lineCap='butt'};
    for(const i of[0,1]){const m=i?1:-1;for(const s of[-1,1]){rod(G(i,m*2,3,s*24),v_((i?-WB:0)+m*4,22,s*22),9,.7);rod(G(i,m*1,-3,s*21),v_((i?-WB:0)+m*39,-3.4,s*15),7,.75)}rod(G(i,0,0,-29),G(i,0,0,29),11,.85);
      const c=G(i,0,0,i?0:-9),r=8.2*IN*Z/P[2];g.beginPath();g.ellipse(c[0],c[1],r,r,0,0,7);g.fillStyle='#000';g.fill();g.lineWidth=1.5*D;g.strokeStyle=ink(.9);g.stroke()}};

  const truck=()=>{const s=1;
    for(const i of[1,3])tire(wheels[i],i);under();box(-88,-20,-5.4,1,-17,17,1.3,.8);
    // rear bumper, tailgate, front end
    box(-146,-138.5,0,7,-31,31,1.5,.95);
    if(panel([[-138.6,3,-side],[-139,24.5,-side],[-135.6,44,-top],[-135.6,44,top],[-139,24.5,side],[-138.6,3,side]],[-1,.05,0]))marks([shut([[-138.4,26.5,-29],[-136,42.5,-26],[-136,42.5,26],[-138.4,26.5,29]]),[[-139,24.5,-34],[-139,24.5,34]],shut([[-138.9,13,-33],[-139,23,-33],[-139,23,-28],[-138.9,13,-28]]),shut([[-138.9,13,33],[-139,23,33],[-139,23,28],[-138.9,13,28]]),shut([[-138.8,13,-7],[-138.9,18,-7],[-138.9,18,7],[-138.8,13,7]])]);
    const nose=panel([[25.6,4,-side+1],[25.6,4,side-1],[26,22.6,side-1],[26,22.6,-side+1]],[1,0,0]);
    if(nose){const l=[shut([[26,20.8,-15.5],[26,20.8,15.5],[26,10.4,15.5],[26,10.4,-15.5]])];for(const m of[-1,1])l.push(shut([[26,20,m*18],[26,20,m*28],[26,12.6,m*28],[26,12.6,m*18]]),shut([[26,18.8,m*19.3],[26,18.8,m*26.7],[26,13.8,m*26.7],[26,13.8,m*19.3]]),shut([[26,20,m*29.4],[26,20,m*33],[26,12.6,m*33],[26,12.6,m*29.4]]));for(let i=-3;i<=3;i++)l.push([[26,19.6,i*4.2],[26,11.6,i*4.2]]);marks(l,1.1,.85)}
    if(panel([[26,22.6,-side+1],[26,22.6,side-1],[-21,24.6,side-1.5],[-21,24.6,-side+1.5]],[.04,1,0]))marks([[[26,22.8,-27],[-20,24.8,-28]],[[26,22.8,27],[-20,24.8,28]],[[24,23.2,-11],[-16,25.2,-13]],[[24,23.2,11],[-16,25.2,13]]],1.1,.6);
    if(panel([[-21,24.5,-32],[-21,24.5,32],[-37.5,44,top-.5],[-37.5,44,-top+.5]],[.76,.65,0]))marks([shut([[-22.6,26,-28.6],[-22.6,26,28.6],[-36.6,42.8,26],[-36.6,42.8,-26]]),[[-23,26.4,-3],[-27,31.4,-19]],[[-23,26.4,17],[-27,31.4,2]]],1.1,.75);
    if(panel([[-37.5,44,-top+.5],[-37.5,44,top-.5],[-43,45.8,top-.8],[-131,45.8,top-.8],[-135.6,44,top],[-135.6,44,-top],[-131,45.8,-top+.8],[-43,45.8,-top+.8]],[0,1,0]))marks([[[-48,46,-21],[-128,46,-21]],[[-48,46,-7],[-128,46,-7]],[[-48,46,7],[-128,46,7]],[[-48,46,21],[-128,46,21]]],1,.42);
    box(-43.5,-38.5,46.6,50.2,-23,23,1.5,1);marks([-1,1].map(k=>[[-41,45.6,k*20],[-41,46.6,k*20]]),1.4,.9);{const l=[];for(let i=-3;i<=3;i++)l.push([[-38.5,46.9,i*5.75],[-38.5,49.9,i*5.75]]);if(seen([-38.5,48,0],[1,0,0]))marks(l,1,.7)}
    // the near side
    panel(on_(high,s),[0,.24,1]);marks(glass.map(l=>shut(on_(l,s))),1.5,.95);panel(on_(low,s),[0,0,1]);marks(seams.map(l=>on_(l,s)),1.1,.62);
    box(-32.6,-28.6,26,31.4,side-1,side+6.5,1.3,.95);marks([shut([[-112,19.6],[-118,19.6],[-118,14.6],[-112,14.6]].map(([x,y])=>[x,y,side]))],1,.5);
    // somebody's driving
    marks([[[-52,26.4],[-51.6,31],[-49.6,33.4],[-48.6,33.8],[-49.4,36.6],[-48,39.4],[-45,39.8],[-43.2,37.6],[-43.4,34.6],[-44.6,33.6],[-43,32],[-41.6,28.6],[-38.4,27]].map(([x,y])=>[x,y,out(y)-1])],1.2,.8);
    for(const c of[0,-WB]){const a=arch(c),b=arch(c,3.2),q=[...a.map(([x,y])=>[x,y,side]),...b.map(([x,y])=>[x,y,side+4]).reverse()];panel(q,0,1.5,1)}
    box(-80,-27,-2.6,.2,side-1,side+3.2,1.4,.95);
    // the bumper: a plate, a hoop, and a winch behind it
    box(25.6,33.5,3,9.6,-30,30,1.6,1);marks([[[31,9.6,-15],[33,18.4,-12.5],[33,18.4,12.5],[31,9.6,15]]],2.6,1);if(nose)marks([shut([[33.6,4.6,-6],[33.6,4.6,6],[33.6,8.2,6],[33.6,8.2,-6]]),[[33.6,6.4,-4.4],[33.6,6.4,4.4]]],1.1,.8);
    for(const i of[0,2])tire(wheels[i],i)};

  /* ---------- things along the way ---------- */
  let turn=0,half=.5,horizon=0,wide=0;const LZ=62;let SP=62,TH=1;
  const pine=(x,z,h,k)=>{const y=lay(x,z);X(x,y,z);const d=P[2];if(d<8)return;const bx=P[0],by=P[1],u=Z/d*h;if(bx<-u*.3||bx>W+u*.3)return;const v=.8*exp(-(d-14)/34)+.05,n=d<36?6:4,s=hash(floor(x*9),floor(z*9)),q=[];for(let i=0;i<n;i++){const a=1-((i+1)/n)**.92*.94,w=(.025+.125*((i+1)/n)**.85)*(.82+.36*((s*7.3+i*.618)%1));q.push([w,a-.008],[w*.42,a+.018])}q.pop();
    g.beginPath();g.moveTo(bx,by-u);for(const[a,b]of q)g.lineTo(bx+a*u*k,by-b*u);g.lineTo(bx+.013*u,by-.05*u);g.lineTo(bx+.013*u,by+.02*u);g.lineTo(bx-.013*u,by+.02*u);g.lineTo(bx-.013*u,by-.05*u);for(let i=q.length-1;i>=0;i--)g.lineTo(bx-q[i][0]*u*k*(.86+.28*((s*3.1+i*.37)%1)),by-q[i][1]*u);g.closePath();g.fillStyle='#000';g.fill();g.lineWidth=max(.8,1.35-d/60)*D;g.strokeStyle=ink(v);g.stroke()};
  const woods=(z,z2)=>{if(z<15||z>80)return;const s=z>40?6.5:5,x0=C[0]+(z-C[2])*tan(turn-half)-4,x1=C[0]+(z-C[2])*tan(turn+half)+4;for(let i=floor(x0/s);i<=x1/s;i++){const x=(i+.1+.8*hash(i+7,floor(z*3)))*s;if(hash(i,floor(z*7))>.8*sat((noise(x*.026+3,z*.012)-.47)*6))continue;const zz=mix(z,z2,hash(i+2,floor(z)));if(abs(zz-LZ)<6)continue;pine(x,zz,4.6+4.4*hash(i,floor(z)+31),.85+.3*hash(i+3,floor(z)))}};
  // a power line going the same way you are
  const tower=(k)=>{const x=k*SP,y=land(x,LZ)-.4;X(x,y,LZ);const d=P[2];if(P[0]<-260*D||P[0]>W+260*D)return;const v=.5*exp(-(d-60)/80),q=(a,b)=>{const s=X(x+a*TH,y+b*TH,LZ);return[s[0],s[1]]},l=[[q(-2.6,0),q(-.75,15),q(-.6,25),q(0,26.6),q(.6,25),q(.75,15),q(2.6,0)]];for(const[a,b]of[[15.5,4.6],[19,3.7],[22.5,2.9]])l.push([q(-.7,a+.9),q(-b,a),q(b,a),q(.7,a+.9)]);for(let i=0;i<5;i++){const a=i*3,b=a+3,w=r=>mix(2.6,.75,r/15);l.push([q(-w(a),a),q(w(b),b)],[q(w(a),a),q(-w(b),b)])}g.beginPath();for(const p of l)poly(p);g.lineWidth=1.05*D;g.strokeStyle=ink(v);g.stroke()},
  wires=k=>{const a=k*SP,b=a+SP,y0=land(a,LZ)-.4,y1=land(b,LZ)-.4;g.beginPath();for(const[h,w]of[[15.1,4.6],[18.6,3.7],[22.1,2.9]])for(const s of[-1,1])for(let i=0;i<=10;i++){const u=i/10,p=X(mix(a,b,u),mix(y0,y1,u)+h*TH-10*TH*u*(1-u),LZ+s*w*TH);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.lineWidth=.8*D;g.strokeStyle=ink(.3);g.stroke()};
  const ridge=(d,h,s,v)=>{g.beginPath();g.moveTo(-9,H+9);const st=9*D;for(let q=-9;q<=W+st;q+=st){const a=turn+Math.atan((q-ox)/Z),x=C[0]*1+d*tan(a);let y=0,k=1,f=s;for(let i=0;i<4;i++){y+=k*(noise(x*f+i*31,d)-.35);k*=.5;f*=2.1}g.lineTo(q,oy-(horizon+y*h/d)*Z)}g.lineTo(W+9,H+9);g.closePath();g.fillStyle='#000';g.fill();g.lineWidth=1.2*D;g.strokeStyle=ink(v);g.stroke()};


  const shot=dt=>{// slow, and never the same twice: three swings that don't line up
    const a=.07+.47*sin(t*.171+.35)+.09*sin(t*.093),e=(tall?.135:.112)+.045*sin(t*.127+1.2)+.012*sin(t*.31),d=(tall?12.6:10.6)+1.2*sin(t*.109+2.4);wide+=((B.y)-wide)*(B.cam?min(1,dt*3):1);B.cam=1;
    const tx=B.x-WB*.5*IN-.05,ty=wide+.55,tz=0;C[0]=tx+sin(a)*cos(e)*d;C[1]=ty+sin(e)*d;C[2]=tz-cos(a)*cos(e)*d;C[1]=max(C[1],land(C[0],C[2])+1.1);
    let f=[tx-C[0],ty-C[1],tz-C[2]],n=hypot(...f);f=f.map(v=>v/n);F[0]=f[0];F[1]=f[1];F[2]=f[2];const h=hypot(f[0],f[2]);R[0]=f[2]/h;R[1]=0;R[2]=-f[0]/h;U[0]=F[1]*R[2]*-1*-1;U[0]=-(F[1]*R[2]-F[2]*R[1])*-1;U[0]=-(f[1]*f[0])/h;U[1]=h;U[2]=-(f[1]*f[2])/h;
    // a little lean, the way a drone does when it's working
    const ro=.022*sin(t*.23)+.012*sin(t*.61),cr=cos(ro),sr=sin(ro);for(let i=0;i<3;i++){const r=R[i],u=U[i];R[i]=r*cr+u*sr;U[i]=u*cr-r*sr}
    turn=atan2(f[0],f[2]);horizon=-f[1]/h;half=Math.atan(max(ox,W-ox)/Z)+.08};

  const draw=()=>{ox=W*(tall?.5:.56);oy=H*(tall?.50:.60);Z=tall?W*2.08:min(H*2.24,W*1.32);g.fillStyle='#000';g.fillRect(0,0,W,H);g.lineJoin='round';
    // sky: a thin moon and a few stars that stay put
    {const sky=(a,e,r)=>{let q=a-turn;q=atan2(sin(q),cos(q));return abs(q)>1.2?null:[ox+tan(q)*Z,oy-(horizon+e)*Z,r]};g.fillStyle='#888';for(let i=0;i<54;i++){const s=sky(-1.2+2.4*hash(i,1),.06+.62*hash(i,2));if(s){const k=(.6+.9*hash(i,3))*D;g.fillRect(s[0],s[1],k,k)}}const m=sky(.27,.30,0);if(m){g.beginPath();g.arc(m[0],m[1],Z*.052,0,7);g.lineWidth=1.3*D;g.strokeStyle=ink(.6);g.stroke()}}
    ridge(1500,330,.0011,.26);ridge(620,120,.0032,.32);
    let far=null,done=0;const k0=floor((C[0]+(LZ-C[2])*tan(turn-half))/SP)-1,k1=floor((C[0]+(LZ-C[2])*tan(turn+half))/SP)+1;
    for(let r=0;r<rows.length;r++){const[z,s]=rows[r],dz=z-C[2];if(!done&&z<-1.3){truck();done=1}if(dz<1.7)break;
      const e=(dz+1)*.1+1.2,x0=floor((C[0]+dz*tan(turn-half)-e)/s),x1=floor((C[0]+dz*tan(turn+half)+e)/s)+1,l=[];for(let i=x0;i<=x1;i++){const x=i*s,y=z<=5?node(Math.round(x/S),Math.round(z/S)):land(x,z);X(x,y,z);l.push([P[0],P[1],x,P[2]])}
      if(far){g.beginPath();poly(far);for(let i=l.length-1;i>=0;i--)g.lineTo(l[i][0],l[i][1]);g.closePath();g.fillStyle='#000';g.fill();
        // lines across, bright close to the truck and gone past a few truck lengths
        if(z<9){const q=new Map(far.map(p=>[p[2],p]));for(const[lo,v]of[[0,.62],[3.4,.40],[6.4,.2]]){g.beginPath();let any=0;for(const p of l){const o=q.get(p[2]),b=hypot(p[2]-B.x+1.35,z);if(o&&b>=lo&&(lo===6.4?b<11:b<lo+(lo?3:3.4))){g.moveTo(o[0],o[1]);g.lineTo(p[0],p[1]);any=1}}if(any){g.lineWidth=1*D;g.strokeStyle=ink(v*(z<-2?sat((z+8)/6):1));g.stroke()}}}
        const v=(z>0?exp(-z/24)*.8+.07:sat((z+9)/8.2)*.8);g.beginPath();poly(l);g.lineWidth=(z>12?1:1.35)*D;g.strokeStyle=ink(v);g.stroke()}
      far=l;const nx=rows[r+1]?.[0]??z;if(z>=LZ&&nx<LZ){for(let k=k0;k<=k1;k++)wires(k);for(let k=k0;k<=k1+1;k++)tower(k)}woods(z,nx)}
    if(!done)truck()};

  const step=dt=>{t+=dt;for(let n=max(1,Math.ceil(dt/.012)),i=0;i<n;i++)drive(dt/n);shot(dt)};
  const loop=now=>{if(!on)return;id=next(loop);const dt=min(.05,max(.001,(now-last)/1e3));last=now;step(dt);draw()};
  return{size(w,h,d){W=Math.round(w*d);H=Math.round(h*d);D=d;tall=h>w;TH=tall?1:.72;SP=tall?56:64;cv.width=W;cv.height=H;D=d*min(1.15,max(.8,min(w,h)/400));},
    go(at){if(at!=null)t=at;if(on)return;if(!t)t=[0,9,24,38][Math.floor(Math.random()*4)]+Math.random()*3;on=true;last=performance.now();if(!B.set)step(.001);shot(0);draw();id=next(loop)},stop(){on=false;cv.width=cv.height=1},still(at){t=at;B.set=B.cam=0;B.x=at*3.3;for(const w of wheels)w.set=0;for(let i=0;i<60;i++)step(1/60);draw()},step(dt){step(dt);draw()}}};

/* Starting and stopping it. The film's thread gets made when the game opens, so it's already sitting there when something needs to load */
const Reel={cv:null,far:null,near:null,up:false,
  init(){const c=this.cv=$('reel');if(!c)return;const size=()=>{const r=this.cv.parentElement||document.body;return[r.clientWidth||innerWidth,r.clientHeight||innerHeight,Math.min(2,window.devicePixelRatio||1)]};this.size=size;
    try{if(c.transferControlToOffscreen&&typeof Worker==='function'){const u=URL.createObjectURL(new Blob([`let R;const FILM=${FILM};onmessage=e=>{const d=e.data;if(d.cv){try{R=FILM(d.cv);postMessage('ok')}catch(x){postMessage('no')}return}R?.[d.f]?.(...d.a)}`],{type:'text/javascript'})),w=new Worker(u);
      // some places won't let a page have a second thread. Then it's drawn right here
      w.onerror=()=>this.here();w.onmessage=e=>{if(e.data==='no')this.here();else this.ok=true};const o=c.transferControlToOffscreen();w.postMessage({cv:o},[o]);this.far=w;this.tell('size',...size());setTimeout(()=>{if(!this.ok)this.here()},4e3)}else this.here()}catch(e){this.here()}
    addEventListener('resize',()=>{if(this.up)this.tell('size',...size())})},
  here(){if(this.near)return;try{this.far?.terminate()}catch(e){}this.far=null;const a=this.cv,c=a.cloneNode();a.replaceWith(c);this.cv=c;try{this.near=FILM(c)}catch(e){this.near=null;return}this.tell('size',...this.size());if(this.up)this.tell('go')},
  // it's only a picture. Whatever goes wrong with it, the loading carries on
  tell(f,...a){try{if(this.far)this.far.postMessage({f,a});else this.near?.[f]?.(...a)}catch(e){this.near=null}},
  show(){if(this.up||!this.cv)return;this.up=true;this.tell('size',...this.size());if(document.body.classList.contains('still'))this.tell('still',3+Math.random()*40);else this.tell('go')},
  hide(){if(!this.up)return;this.up=false;this.tell('stop')}};
