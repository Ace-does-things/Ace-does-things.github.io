/* The bodies that go on two long tracks: a two-track snowcat with a deck behind the cab, and a carrier in two pieces with a joint between them. What's under them is in longview.js.
   Both are built the way the real ones are. The snowcat's cab is aluminum sheet riveted over a frame. The carrier's bodies are fiberglass tubs, so they're rounder and there isn't a rivet on them. */
"use strict";
{
// a row of rivet heads. l: [x, y, z]. a: which way they face, 0 for sideways, 1 for up, 2 for ahead. s: 1 or -1
const rivets_=(l,a,s,r=.0062,h=.0032)=>{const p=[],e=(P,i,v)=>{const q=[...P];q[i]+=v;return q},b=(a+1)%3,c=(a+2)%3;for(const P of l){const t=e(P,a,s*h),R=[e(P,b,r),e(P,c,r),e(P,b,-r),e(P,c,-r)];for(let i=0;i<4;i++)p.push(...t,...R[i],...R[(i+1)%4])}return tri3(p)};
// evenly spaced from one spot to another, about d apart
const along_=(A,B,d=.075)=>{const n=Math.max(1,Math.round(Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])/d));return Array.from({length:n+1},(_,i)=>[0,1,2].map(k=>lerp(A[k],B[k],i/n)))};
// a lamp in a can: the can, the ring that holds the glass, and the glass. Faces forward, or back if d is -1
const can_=(V,x,y,z,r,M,d=1,deep=.07)=>{const{K,m}=V,f=g=>put(g,0,0,0,d*PI/2);K.add(m.trim,f(wheelOf([[.001,-deep],[r*.62,-deep*.92],[r*1.02,-deep*.30],[r*1.02,.004]],18)),x,y,z);K.add(m.steel,f(wheelOf([[r*.96,-.004],[r*1.10,-.004],[r*1.13,.004],[r*1.06,.014],[r*.95,.012]],18)),x,y,z);K.add(M,f(wheelOf([[r*.97,.008],[r*.80,.015],[r*.45,.022],[.001,.025]],18)),x,y,z)};
// how far out the carrier's sides are, down low
const X0_=.905;
// where the three hoses to the back half are, side to side
const PLUGS=[-.285,-.200,-.115];
// a flat shape with some thickness, right side out whichever way around it's given. t: how thick, and which way it goes from there
const solid_=(l,t)=>{let d=0;l.forEach((a,i)=>{const b=l[(i+1)%l.length];d+=(a[1]*b[2]-a[2]*b[1])*t[0]+(a[2]*b[0]-a[0]*b[2])*t[1]+(a[0]*b[1]-a[1]*b[0])*t[2]});return cutOut(d>0?[l[0],...l.slice(1).reverse()]:l,t)},slab_=(a,b,c,d,t)=>solid_([a,b,c,d],t);

Object.assign(RigView.prototype,{
  /* ---------- the two-track ----------
     F: the face of the cab. B: its back wall. yd: the top of the deck */
  deckcat(){const{K,m,W,yr,yt,P,rx}=this,L=P.lanes,F=this.zN-.16,B=this.zN-1.66,T_=this.zT,yb=P.hood,x0=.82,x1=.77,yd=yr+.093,y0=yr+.062,rail=this.rb+.0625,O=this.block,zc=(F+B)/2,xs=y=>y<=yb?x0:lerp(x0,x1,(y-yb)/(yt-.05-yb)),S=[1,-1],cap=m.cap??=weather(std(this.o.body.accent,.56),{low:P.rock-.12,high:P.rock+.5,hold:1,fade:1,top:1}),lid=yt-.055;
    this.glassAt={yb,zw0:F-.075,zw1:F-.335,zr1:B+.03,zr0:B+.02,x0,x1};this.dw=1.55;
    /* channels across the frame, and everything sits on those. The motor's in the way of one, so that one's in two pieces */
    for(const z of[F-.10,F-.58,B+.05,-.26,-.82,-1.38,T_+.06]){const cut=O&&z<O.z1+.04&&z>O.z0-.04?rx+.03:0;for(const s of S){if(cut)K.add(m.frame,chunk(W-.03-cut,.058,.052,.006),s*(W-.03+cut)/2,yr+.031,z);K.add(m.frame,chunk(.060,yr+.006-rail,.095,.006),s*rx,(yr+.006+rail)/2,z)}if(!cut)K.add(m.frame,chunk(W*2-.06,.058,.052,.006),0,yr+.031,z)}
    /* somewhere to walk beside the cab: tread plate on top of the belts, turned down over the front of them */
    const wx=(W+x0)/2-.006,ww=W-x0+.012,wl=F-.03-B;for(const s of S){K.add(m.plate,chunk(ww,.008,wl,.002),s*wx,yr+.064,(F-.03+B)/2);K.add(m.frame,chunk(.010,.075,wl+.05,.002),s*(W-.005),yr+.034,(F-.05+B)/2);for(let i=0;i<9;i++)K.add(m.steel,put(lug(.13,.004,.011,.6),0,0,0,0,(i%2?1:-1)*.62),s*(wx+(i%2?.075:-.075)),yr+.070,lerp(B+.09,F-.12,i/8));
      const xi=L.x-L.wid/2+.03,row=[[F-.032,.066],[F+.022,.054],[F+.058,.014],[F+.068,-.055]];for(const d of[0,.007])K.add(d?m.frame:m.paint,sheet(row.map(([z,y])=>[xi,x0,W].map(x=>[s*x,yr+y-d,z-d*.6]))));K.add(m.frame,bar([s*(xi+.05),yr+.045,F-.09],[s*(xi+.05),yr-.03,F+.055],.03,.03));K.add(m.frame,bar([s*(W-.05),yr+.045,F-.09],[s*(W-.05),yr-.03,F+.055],.03,.03));K.add(m.black,chunk(W-xi,.012,.018,.004),s*(W+xi)/2,yr-.055,F+.066)}

    /* ---------- the cab ----------
       Below the windows it's flat sheet with a pressed panel in the doors. The front's one big opening with the radiator behind it */
    const zd1=F-.215,zd0=F-.905,zp=F-.955,yf=.115,g0=yr+.150,g1=yb-.115,gx=.37;
    const col=[[-x0,-.135],[-x0+.05,-.045],[-x0+.12,0],[-gx,0],[gx,0],[x0-.12,0],[x0-.05,-.045],[x0,-.135]],row=[[y0,-.045],[y0+.075,-.004],[g0,0],[g1,-.004],[yb-.055,-.022],[yb-.012,-.052],[yb,-.074]],at=([x,dz],[y,z])=>[x,y,F+z+dz];
    for(const[a,b]of[[0,3],[4,7]])K.add(m.paint,sheet(row.map(r=>col.slice(a,b+1).map(c=>at(c,r)))));for(const[a,b]of[[0,2],[3,6]])K.add(m.paint,sheet(row.slice(a,b+1).map(r=>[col[3],[0,0],col[4]].map(c=>at(c,r)))));
    // the opening has a lip that goes in, then the core, its tanks, and slats across the front
    for(const s of S)K.add(m.paint,slab_([s*gx,g0,F],[s*gx,g1,F-.004],[s*gx,g1,F-.06],[s*gx,g0,F-.06],[-s*.006,0,0]));K.add(m.paint,chunk(gx*2,.006,.058,.002),0,g0+.002,F-.030);K.add(m.paint,chunk(gx*2,.006,.056,.002),0,g1-.002,F-.034);
    const rz=F-.110;K.add(m.black,chunk(.70,g1-g0+.05,.045,.006),0,(g0+g1)/2,rz);for(let i=0;i<15;i++)K.add(m.trim,chunk(.006,g1-g0+.01,.005,.001),lerp(-.33,.33,i/14),(g0+g1)/2,rz+.024);K.add(m.brass,chunk(.72,.055,.075,.018),0,g1+.045,rz);K.add(m.brass,chunk(.72,.045,.075,.016),0,g0-.040,rz);K.add(m.frame,chunk(.75,.030,.10,.006),0,y0-.002,rz);for(const s of S)K.add(m.frame,chunk(.022,g1-g0+.14,.085,.005),s*.366,(g0+g1)/2,rz);
    for(let i=0;i<7;i++)K.add(m.steel,put(chunk(gx*2-.010,.030,.0045,.0015),0,0,0,-.62),0,lerp(g0+.022,g1-.020,i/6),F-.020);for(const x of[-.125,.125])K.add(m.steel,chunk(.012,g1-g0-.006,.010,.002),x,(g0+g1)/2,F-.036);
    for(const s of S){K.add(m.trim,chunk(.020,g1-g0+.052,.014,.004),s*(gx+.012),(g0+g1)/2,F+.004);K.add(m.trim,chunk(gx*2+.044,.020,.014,.004),0,s>0?g1+.014:g0-.014,F+.004)}
    for(const s of S){can_(this,s*.575,yr+.355,F+.006,.088,m.lamp);can_(this,s*.575,yr+.185,F+.004,.040,m.amber,1,.05)}
    // an apron under it, with holes for more air
    K.add(m.paint,slab_([-.36,y0+.004,F-.046],[.36,y0+.004,F-.046],[.33,yr-.085,F-.062],[-.33,yr-.085,F-.062],[0,0,-.010]));for(let i=0;i<5;i++)K.add(m.black,chunk(.085,.016,.004,.001),(i-2)*.125,yr-.012,F-.0505);
    // sides: ahead of the door, the door, behind the door
    const side=(s,z1,z0,M=m.paint,out=0,lo=y0,hi=yb)=>K.add(M,panel([[z1,lo],[z1,hi],[z0,hi],[z0,lo]],.030,.005),s*(x0-.015+out),0,0);
    for(const s of S){side(s,F-.130,zd1+.006);side(s,zd1-.004,zd0+.004,m.paint,.004,y0+.034,yb-.003);side(s,zd0-.006,B);K.add(m.dark,chunk(.030,.030,zd1-zd0+.02,.005),s*(x0-.015),y0+.014,(zd1+zd0)/2);K.add(m.black,chunk(.012,yb-y0-.02,zd1-zd0+.03,.002),s*(x0-.034),(yb+y0)/2,(zd1+zd0)/2);
      // the pressed panel, its hinges, the handle, and the step you put your boot on
      const zm=(zd1+zd0)/2,dl=zd1-zd0;K.add(m.paint,chunk(.010,.30,dl-.17,.0045),s*(x0+.006),yf+.045+.15,zm);K.add(m.dark,chunk(.004,.245,dl-.225,.001),s*(x0+.0105),yf+.195,zm);
      for(const y of[y0+.09,yb-.075]){K.add(m.steel,chunk(.012,.070,.055,.002),s*(x0+.008),y,zd1-.030);K.add(m.steel,cyl(.0085,.078,7),s*(x0+.013),y,zd1+.001);K.add(m.steel,chunk(.010,.066,.032,.002),s*(x0+.004),y,zd1+.022)}
      K.add(m.trim,chunk(.012,.048,.098,.004),s*(x0+.008),yb-.085,zd0+.085);K.add(m.steel,cyl(.011,.03,8),s*(x0+.02),yb-.085,zd0+.115,0,0,PI/2);K.add(m.steel,bar([s*(x0+.034),yb-.085,zd0+.124],[s*(x0+.034),yb-.090,zd0+.026],.013,.020));
      // something to pull yourself up with
      K.add(m.trim,pipe([[s*(x0-.004),yb-.33,zp+.012],[s*(x0+.050),yb-.33,zp+.002],[s*(x0+.050),yb-.045,zp-.002],[s*(x0-.004),yb-.045,zp+.008]],.0115,7));
      K.add(m.steel,rivets_([...along_([s*x0,y0+.018,F-.155],[s*x0,yb-.022,F-.155]),...along_([s*x0,y0+.018,B+.022],[s*x0,yb-.022,B+.022]),...along_([s*x0,y0+.018,B+.09],[s*x0,y0+.018,zd0-.05]),...along_([s*x0,yb-.022,B+.09],[s*x0,yb-.022,zd0-.05])],0,s));
      K.add(m.trim,chunk(.030,.026,F-.12-B,.006),s*(x0-.004),yb+.006,(F-.12+B)/2);
      // the corner that meets the face
      K.add(m.steel,rivets_(along_([s*(x0-.085),y0+.12,F-.023],[s*(x0-.085),yb-.09,F-.030],.085),2,1))}

    /* ---------- glass ----------
       Two flat panes in front with a post between them. The door windows slide */
    const w0=[yb+.012,F-.078],w1=[lid-.035,F-.332],wz=y=>lerp(w0[1],w1[1],(y-w0[0])/(w1[0]-w0[0])),xw=[.735,.695];
    this.glass([[-xw[0],w0[0],w0[1]],[xw[0],w0[0],w0[1]],[xw[1],w1[0],w1[1]],[-xw[1],w1[0],w1[1]]]);
    K.add(m.paint,chunk(x0*2-.10,.030,.055,.008),0,yb-.002,F-.098);K.add(m.black,bar([-xw[0],w0[0],w0[1]+.006],[xw[0],w0[0],w0[1]+.006],.020,.022));K.add(m.black,bar([-xw[1],w1[0],w1[1]+.006],[xw[1],w1[0],w1[1]+.006],.020,.022));K.add(m.paint,bar([0,w0[0]-.01,w0[1]-.004],[0,w1[0]+.02,w1[1]-.004],.034,.030));K.add(m.black,bar([0,w0[0],w0[1]+.016],[0,w1[0],w1[1]+.016],.050,.014));
    for(const s of S){K.add(m.black,bar([s*xw[0],w0[0],w0[1]+.006],[s*xw[1],w1[0],w1[1]+.006],.020,.022));
      // the corner post, in two flats so it follows the corner of the face
      const A=[[x0-.075,-.078],[x0-.050,-.094],[x0-.004,-.170]],Q=[[x1-.070,-.334],[x1-.045,-.350],[x1-.004,-.426]],r=(l,y)=>l.map(([x,z])=>[s*x,y,F+z]);for(const[M,k]of[[m.paint,0],[m.trim,.030]])K.add(M,sheet([r(A,yb-.004).map(p=>[p[0]-s*k,p[1],p[2]-k*.6]),r(Q,lid).map(p=>[p[0]-s*k,p[1],p[2]-k*.6])]));K.add(m.trim,slab_([s*(x0-.004),yb,F-.170],[s*(x1-.004),lid,F-.426],[s*(x1-.034),lid,F-.426],[s*(x0-.034),yb,F-.170],[0,0,-.004]));
      // door frame, the post behind it, and the back corner
      const X=(y,o=0)=>s*(xs(y)-.018+o),dT=lid-.030,fz=y=>lerp(F-.232,F-.470,(y-yb)/(dT-yb)),rr=(a,b,w=.030,h=.026,M=m.paint,o=0)=>K.add(M,bar([X(a[0],o),...a],[X(b[0],o),...b],w,h));
      rr([yb+.006,fz(yb)],[dT,fz(dT)]);rr([dT,fz(dT)+.012],[dT,zd0+.004]);rr([yb+.006,zd0+.017],[dT,zd0+.017]);K.add(m.paint,slab_([X(yb,-.012),yb,F-.160],[X(lid,-.012),lid,F-.410],[X(lid,-.012),lid,F-.480],[X(yb,-.012),yb,F-.240],[-s*.010,0,0]));K.add(m.paint,slab_([X(yb,.016),yb,zd0+.004],[X(lid,.016),lid,zd0+.004],[X(lid,.016),lid,zp-.058],[X(yb,.016),yb,zp-.058],[-s*.034,0,0]));K.add(m.paint,slab_([X(yb,.016),yb,B+.088],[X(lid,.016),lid,B+.088],[X(lid,.016),lid,B],[X(yb,.016),yb,B],[-s*.034,0,0]));
      K.add(m.paint,bar([X(lid,-.004),lid+.004,F-.36],[X(lid,-.004),lid+.004,B+.004],.040,.050));
      // two panes in the door, one ahead of the other in its own track, and one behind that doesn't open
      const zm=(fz(yb)+zd0)/2-.05,pane=(a,b,o,top=dT-.016,lean=0)=>this.glass([[X(yb,o),yb+.018,a],[X(yb,o),yb+.018,b],[X(top,o),top,b],[X(top,o),top,a+lean]]);pane(fz(yb)-.018,zm-.02,.004,dT-.016,fz(dT)-fz(yb));pane(zm+.02,zd0+.034,-.007);rr([yb+.018,zm],[dT-.014,zm],.012,.034,m.black,-.001);for(const y of[yb+.018,dT-.018])rr([y,(y>1?fz(dT):fz(yb))-.012],[y,zd0+.032],.020,.014,m.black);rr([yb+.02,fz(yb)-.016],[dT-.016,fz(dT)-.016],.016,.014,m.black);rr([yb+.02,zd0+.036],[dT-.016,zd0+.036],.016,.014,m.black);K.add(m.black,chunk(.012,.050,.016,.003),X(yb+.30,.010),yb+.30,zm-.030);
      const q1=zp-.062,q0=B+.092,qT=lid-.050;pane(q1,q0,.002,qT);for(const y of[yb+.020,qT])rr([y,q1+.008],[y,q0-.008],.022,.020,m.black,.004);for(const z of[q1,q0])rr([yb+.020,z],[qT,z],.022,.020,m.black,.004);K.add(m.paint,slab_([X(qT,.013),qT,zp-.040],[X(lid,.013),lid,zp-.040],[X(lid,.013),lid,B+.07],[X(qT,.013),qT,B+.07],[-s*.022,0,0]));
      K.add(m.steel,rivets_([...along_([X(yb+.05,.016),yb+.05,zp-.022],[X(lid-.05,.016),lid-.05,zp-.022],.10),...along_([X(yb+.05,.016),yb+.05,B+.038],[X(lid-.05,.016),lid-.05,B+.038],.10)],0,s));
      // the gutter over the doors
      K.add(m.trim,sheet([F-.33,B-.02].map(z=>[[s*(x1+.004),lid+.026,z],[s*(x1+.030),lid+.012,z],[s*(x1+.036),lid+.024,z]])));K.add(m.trim,sheet([F-.33,B-.02].map(z=>[[s*(x1+.004),lid+.018,z],[s*(x1+.030),lid+.004,z],[s*(x1+.036),lid+.024,z]])))}
    // the back wall and its window
    {const q=[.57,yb+.035,lid-.075],h=(a,b,c,d)=>K.add(m.paint,slab_(a,b,c,d,[0,0,.028])),X=y=>xs(y)-.004;h([-X(yb),y0,B],[X(yb),y0,B],[X(yb),q[1],B],[-X(yb),q[1],B]);h([-X(lid),q[2],B],[X(lid),q[2],B],[X(lid),lid+.006,B],[-X(lid),lid+.006,B]);for(const s of S)h([s*q[0],q[1],B],[s*X(yb),q[1],B],[s*X(q[2]),q[2],B],[s*q[0],q[2],B]);this.glass([[q[0],q[1],B+.012],[-q[0],q[1],B+.012],[-q[0],q[2],B+.012],[q[0],q[2],B+.012]]);
      for(const s of S){K.add(m.black,chunk(.024,q[2]-q[1]+.024,.018,.005),s*q[0],(q[1]+q[2])/2,B-.004);K.add(m.black,chunk(q[0]*2+.024,.024,.018,.005),0,s>0?q[1]:q[2],B-.004)}for(const y of[y0+.16,y0+.31])K.add(m.paint,chunk(1.30,.026,.010,.004),0,y,B-.003);K.add(m.steel,rivets_([...along_([-x0+.05,y0+.02,B],[x0-.05,y0+.02,B],.10),...along_([-x0+.05,yb+.012,B],[x0-.05,yb+.012,B],.10)],2,-1))}
    // a lid with some crown to it and beads pressed in, a vent, and lights so somebody sees you coming
    const up=u=>yt-.016+.016*(1-u*u),rx_=[-1.012,-1,-.955,-.5,0,.5,.955,1,1.012],skin=(z,d)=>rx_.map((u,i)=>[u*(x1+.012),i%8===0?lid+.012:(i%6===1?up(1)-.020:up(u))-d,z]);K.add(cap,sheet([[F-.262,.046],[F-.268,.022],[F-.292,.006],[F-.36,0],[zc-.1,0],[B+.03,0],[B-.018,.010],[B-.030,.028],[B-.028,.046]].map(([z,d])=>skin(z,d).map(p=>[p[0],Math.max(p[1],lid+.004),p[2]]))));K.add(m.trim,slab_([-x1+.01,lid+.006,F-.272],[x1-.01,lid+.006,F-.272],[x1-.01,lid+.006,B-.022],[-x1+.01,lid+.006,B-.022],[0,-.008,0]));
    for(const x of[-.52,-.26,.26,.52])K.add(cap,chunk(.036,.010,F-.42-B-.10,.004),x,up(x/x1)+.001,(F-.42+B+.10)/2);if(this.has('rack'))this.rack(B+.26,F-.50,yt+.012,.60);else if(this.has('roof tent'))this.feet_(yt-.010,(F-.24+B)/2,.60,.067);else{K.add(cap,cyl(.120,.020,14,.105),0,up(0)+.006,zc-.16);K.add(m.trim,cyl(.072,.070,12),0,up(0)+.041,zc-.16);K.add(cap,wheelOf([[.001,.078],[.060,.072],[.112,.052],[.122,.034],[.114,.032]],14),0,up(0),zc-.16)}
    for(const x of[-.66,-.115,0,.115,.66]){K.add(m.trim,chunk(.070,.016,.040,.004),x,up(x/x1)-.001,F-.322);K.add(m.amber,chunk(.056,.024,.028,.009),x,up(x/x1)+.016,F-.321)}
    K.add(m.trim,cyl(.058,.022,12,.050),-.46,up(.6)+.009,B+.16);K.add(m.amber,wheelOf([[.046,.018],[.046,.070],[.034,.094],[.001,.102]],12),-.46,up(.6),B+.16);
    // wipers hang from the top on these, out of the snow
    for(const s of S){const y1=w1[0]-.02,y=w1[0]-.36,x=s*.365;K.add(m.trim,put(cyl(.013,.030,8),0,0,0,PI/2),x,y1+.012,wz(y1)+.022);K.add(m.black,pipe([[x,y1+.010,wz(y1)+.034],[x-s*.055,y+.16,wz(y+.16)+.030],[x-s*.085,y+.10,wz(y+.10)+.022]],.0065,5));K.add(m.black,pipe([[x-s*.040,y+.30,wz(y+.30)+.014],[x-s*.125,y-.06,wz(y-.06)+.014]],.008,4))}

    /* ---------- the deck ----------
       Fir planks front to back on those channels, with a steel edge and pockets for stakes */
    const zf=B-.075,zr=T_+.035,l=zf-zr,zm=(zf+zr)/2,n=10,pw=(W*2-.05)/n;for(let i=0;i<n;i++)K.add(m.wood,chunk(pw-.008,.032,l-.02,.005),lerp(-W+.025+pw/2,W-.025-pw/2,i/(n-1)),yd-.016,zm);for(const z of[-.26,-.82,-1.38])K.add(m.steel,rivets_(Array.from({length:n*2},(_,i)=>[lerp(-W+.09,W-.09,i/(n*2-1)),yd,z]),1,1,.009,.003));
    for(const s of S){K.add(m.frame,chunk(.014,.098,l+.03,.003),s*(W-.007),yd-.044,zm);K.add(m.frame,chunk(.045,.010,l+.03,.003),s*(W-.022),yd+.003,zm);for(let i=0;i<4;i++)K.add(m.frame,chunk(.040,.078,.072,.006),s*(W+.014),yd-.046,lerp(zr+.13,zf-.13,i/3));}
    K.add(m.frame,chunk(W*2-.01,.108,.045,.008),0,yd-.050,zr-.008);K.add(m.frame,chunk(W*2-.02,.040,.012,.003),0,yd-.016,zf+.008);
    // the back edge: lamps, reflectors, flaps
    for(const s of S){can_(this,s*(W-.17),yd-.050,zr-.030,.040,m.tail,-1,.04);can_(this,s*(W-.29),yd-.050,zr-.030,.036,m.tail,-1,.04);K.add(m.white,chunk(.075,.040,.006,.002),s*(W-.42),yd-.050,zr-.033);const xf=L.x+.0;K.add(m.black,chunk(L.wid-.10,.30,.012,.003),s*xf,yr-.17,zr+.020);K.add(m.steel,chunk(L.wid-.12,.030,.006,.002),s*xf,yr-.040,zr+.012);K.add(m.steel,chunk(L.wid-.12,.022,.018,.003),s*xf,yr-.310,zr+.020)}
    this.load_(zf,zr,yd);this.lips_(yd);

    /* ---------- inside ---------- */
    this.sx=.50;this.floor(F-.13,B+.03,y0+.012,x0-.036,m.dark,0);this.wheelAndDash(F-.235,this.fy,yb+.030);this.toes(F-.150,x0-.045,null,x0-.045);this.seats(F-.985,this.fy+.27);this.doghouse(m.plate,B+.10);Object.assign(this.den,{doors:[[zd1-.01,zd0+.012]],back:B+.03,x1:x0-.045});
    this.mirror(x0-.030,yb+.22,F-.215);
    this.fit({nose:[P.rock-.178,this.zN],grille:[g0-.05,g1+.04,F+.03],gw:.52,roof:[yt,F-.34,B+.10,x1],tail:[yd-.10,T_-.02],belt:yb,sill:y0,door:[yf+.195,(zd1+zd0)/2],doorW:.62,doorX:x0+.016,post:[-x0-.09,yd-.02,B-.085],whip:[-W+.10,yd,T_+.12]});this.radFront(F-.030,g1+.05);this.radBack(yd,zr+.62,1.10,.80);if(this.has('light bar'))this.bar50(0,yt+.085,F-.36,x1*1.5,yt-.014)},
  /* ---------- the carrier ----------
     Both halves are the same kind of box: fiberglass, laid up in one piece, so every edge is rolled over and there isn't a flat seam on it. A narrow tub hangs down between the tracks to carry the floor, and
     that's what floats it. This makes the skin. It's one sheet that goes up the front, over the top and down the back, then one for each side.
     rows: [y, z, up, ahead], a spot along the middle and which way it's facing there. y1: where the sides start to lean in. xm: how far out the windows in the ends go. holes: which rows have one after them */
  skin_(rows,y1,xm,holes){const{K,m}=this,X0=.905,X=this.lean_=y=>y<=y1?X0:lerp(X0,.845,(y-y1)/(1.145-y1)),R=.14,C=[[X0,R],[.880,.060],[.815,.012],[xm,0],[0,-.008],[-xm,0],[-.815,.012],[-.880,.060],[-X0,R]],at=([y,z,u,a],[x,d])=>[x*X(y-R*u)/X0,y-d*u,z-d*a],p=[];
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<8;j++){const h=holes[i];if(h&&j>=h&&j<8-h)continue;const[a,b,c,d]=[at(rows[i],C[j]),at(rows[i],C[j+1]),at(rows[i+1],C[j+1]),at(rows[i+1],C[j])];p.push(...a,...b,...c,...a,...c,...d)}const g=tri3(p);g.thin=1;K.add(m.paint,g);return{X,at,C}},
  /* a flat piece of a side, leaning the way the side leans. l: corners as [z, y]. o: how far it stands out. t: how thick */
  flat_(M,l,o=0,t=.026,S=[1,-1]){for(const s of S)this.K.add(M,solid_(l.map(([z,y])=>[s*(this.lean_(y)+o),y,z]),[-s*t,0,0]))},
  /* one side window: rubber all the way around with the corners filled in, and two panes that slide past each other. a, b: its front edge at the bottom and at the top. c: its back edge */
  slide_(a,b,c,y0,y1,S=[1,-1]){const{K,m}=this,X=this.lean_,w=.020,mid=(lerp(a,b,.5)+c)/2;for(const s of S){const P=(z,y,o=-.004)=>[s*(X(y)+o),y,z],rod=(p,q,u=w,h=.022)=>K.add(m.black,bar(P(...p),P(...q),h,u));rod([a,y0],[c,y0]);rod([b,y1],[c,y1]);rod([a,y0],[b,y1]);rod([c,y0],[c,y1]);
      for(const[z,y,dz,dy]of[[a,y0,-.055,.055],[b,y1,-.055,-.055],[c,y0,.055,.055],[c,y1,.055,-.055]])K.add(m.black,solid_([P(z,y,.004),P(z+dz,y,.004),P(z,y+dy,.004)],[-s*.016,0,0]));
      this.glass([P(a,y0,-.006),P(mid-.015,y0,-.006),P(mid-.015,y1,-.006),P(b,y1,-.006)]);this.glass([P(mid+.015,y0,-.015),P(c,y0,-.015),P(c,y1,-.015),P(mid+.015,y1,-.015)]);rod([mid,y0+.01],[mid,y1-.01],.026,.026);K.add(m.trim,chunk(.012,.060,.016,.003),s*(X(lerp(y0,y1,.45))+.008),lerp(y0,y1,.45),mid+.022)}},
  /* a door. It stands out a little, with a dark line all the way around it. z: its front edge down low, at the bottom of the window, and at the top, then its back edge */
  door_([a,b,d,c],y0,ys,yw,S=[1,-1]){const{K,m}=this,X=this.lean_,top=yw[1]+.040;for(const[M,q,o,t]of[[m.black,.010,.0015,.006],[m.paint,0,.007,.012]]){const k=M===m.black?.010:.030,y=top+q*.6,A=[b+q,ys],B=[d+q,y],C=[c-q,y],D=[c-q,ys];
      this.flat_(M,[[c-q,y0+.045-q],[a+q,y0+.045-q],[a+q,ys-.130+q*.4],A,D],o,t,S);for(const r of[[A,B,[B[0]-k*1.2,B[1]-.002],[A[0]-k*1.2,A[1]]],[B,C,[C[0],C[1]-k],[B[0]-.01,B[1]-k]],[C,D,[D[0]+k,D[1]],[C[0]+k,C[1]]]])this.flat_(M,r,o,t,S)}
    for(const s of S){const x=X(y0);for(const y of[y0+.115,ys-.165]){K.add(m.trim,chunk(.014,.060,.050,.003),s*(x+.010),y,a-.012);K.add(m.trim,cyl(.010,.068,7),s*(x+.015),y,a+.014)}
      // the handle's in a cup, so nothing sticks out to catch a branch. And something behind it to pull yourself up with
      K.add(m.black,chunk(.006,.080,.150,.002),s*(x+.0095),ys-.095,c+.115);K.add(m.trim,chunk(.016,.022,.125,.005),s*(x+.018),ys-.085,c+.115);const h=[.040,.065,.450,.475].map(q=>yw[0]+q);K.add(m.trim,pipe(h.map((y,i)=>[s*(X(y)+(i%3?.048:-.002)),y,c-.052]),.011,6))}},
  // the tub, and the bottom of the part that sticks out over the tracks. yb: how low it goes. yo: how high the overhang is
  hull_(F,B,yb,yo){const{K,m}=this,S=[1,-1],C=this.P.lanes.wheels[0],zb=C.z-.342,row=[[F-.046,yo-.010],[lerp(F-.046,zb,.5),lerp(yo-.010,yb,.52)],[zb,yb],[B+.03,yb],[B,yb+.03]].map(([z,y])=>[[-.28,yo],[-.28,Math.min(yo,y+.045)],[-.238,y],[.238,y],[.28,Math.min(yo,y+.045)],[.28,yo]].map(([x,h])=>[x,h,z]));K.add(m.paint,sheet(row));K.add(m.paint,chunk(.556,yo-yb-.02,.014,.003),0,(yo+yb)/2+.012,B+.008);
    for(const s of S){K.add(m.dark,solid_([[.273,F-.045],[.800,F-.045],[.882,F-.130],[.882,B+.130],[.800,B+.045],[.273,B+.045]].map(([x,z])=>[s*x,yo+.008,z]),[0,-.012,0]));K.add(m.dark,chunk(.024,.034,F-B-.300,.006),s*.886,yo-.004,(F+B)/2);
      // rubber down to the tracks along the outside, and a flap in back
      K.add(m.rag,chunk(.007,.052,F-B-.310,.001),s*.895,yo-.040,(F+B)/2);K.add(m.rag,chunk(.545,.250,.009,.002),s*.580,yo-.118,B+.064);K.add(m.steel,chunk(.530,.028,.006,.002),s*.580,yo-.014,B+.057)}},
  jointed(){const{K,m,W,yt,P}=this;this.shoes();const S=[1,-1],F=this.zN-.100,B=this.zT+.047,Y=1.145,R=.14,y0=-.140,ys=.420,O=this.block,hn=[.786,.619],wn=[.280,.960],ws=y=>lerp(.852,.630,(y-.440)/.760);
    const rows=[[y0-.026,F-.030,0,1],[y0,F-.002,0,1],[.023,F,0,1],[.084,F-R+.126,.438,.899],[.133,F-R+.0867,...hn],[.415,.870,...hn],[.440,ws(.440),...wn],[Y+R*wn[0],ws(Y+R*wn[0]),...wn],[1.250,.501+R*.66,.75,.66],[1.285,.501,1,0],[1.285,B+R,1,0],[1.244,B+.041,.707,-.707],[Y,B,0,-1],[1.040,B,0,-1],[.500,B,0,-1],[ys,B,0,-1],[y0,B,0,-1],[y0-.026,B+.030,0,-1]];
    this.skin_(rows,ys,.42,{6:2,13:3});const X=this.lean_,zf=y=>lerp(.7126,.501,(y-ys)/(Y-ys));this.hull_(F,B,P.belly+.173,y0-.010);
    this.glassAt={yb:.440,zw0:ws(.440),zw1:ws(1.184),zr1:B+.05,zr0:B+.03,x0:.875,x1:.815};this.dw=1.60;
    // each side: one piece up to the windows, then posts, and a strip over the top
    const zb=B+R,w1=[.623,.451,.125],w2=[-.045,-.045,-.665],w3=[-.800,-.800,zb+.050],yw=[.480,1.060];
    this.flat_(m.paint,[[zb,y0],[F-R,y0],[F-R,.023],[.783,.305],[.718,.401],[zf(ys),ys],[zb,ys]]);this.flat_(m.paint,[[zf(ys),ys],[zf(yw[0]),yw[0]],[zb,yw[0]],[zb,ys]]);this.flat_(m.paint,[[zf(yw[1]),yw[1]],[zf(Y),Y],[zb,Y],[zb,yw[1]]]);
    this.flat_(m.paint,[[zf(yw[0]),yw[0]],[zf(yw[1]),yw[1]],[w1[1],yw[1]],[w1[0],yw[0]]]);for(const[a,b]of[[w1[2],w2[0]],[w2[2],w3[0]],[w3[2],zb]])this.flat_(m.paint,[[a,yw[0]],[a,yw[1]],[b,yw[1]],[b,yw[0]]]);for(const w of[w1,w2,w3])this.slide_(...w,...yw);
    // doors. The front ones follow the windshield
    this.door_([.700,.652,.452,.085],y0,ys,yw);this.door_([-.005,-.005,-.005,-.700],y0,ys,yw);
    // a rail where the side starts to lean, and a gutter over the windows
    this.flat_(m.trim,[[.640,ys-.012],[.630,ys+.016],[zb-.02,ys+.016],[zb-.02,ys-.012]],.013,.013);for(const s of S)K.add(m.trim,sheet([.480,zb+.02].map(z=>[[s*(X(Y)-.004),Y+.030,z],[s*(X(Y)+.024),Y+.008,z],[s*(X(Y)+.028),Y+.020,z]])));

    /* ---------- the front ----------
       Two flat panes in rubber with a post between them. The hood comes off in three pieces, and the middle one has the air intake in it */
    const w0=[.452,ws(.452)-.006],wt=[1.176,ws(1.176)-.006],xw=[.798,.752];for(const s of S)this.glass([[s*.028,w0[0],w0[1]],[s*xw[0],w0[0],w0[1]],[s*xw[1],wt[0],wt[1]],[s*.028,wt[0],wt[1]]]);this.shield={q:[[-xw[0],...w0],[xw[0],...w0],[xw[1],...wt],[-xw[1],...wt]],at:9};
    for(const s of S){K.add(m.black,bar([s*xw[0],w0[0]-.008,w0[1]+.006],[s*xw[1],wt[0]+.008,wt[1]+.006],.034,.020));K.add(m.black,bar([s*.022,w0[0],w0[1]+.004],[s*.022,wt[0],wt[1]+.004],.018,.020))}K.add(m.paint,bar([0,w0[0]-.012,w0[1]],[0,wt[0]+.012,wt[1]],.034,.024));for(const[y,z,x]of[[w0[0]-.006,w0[1]+.006,xw[0]],[wt[0]+.006,wt[1]+.006,xw[1]]])K.add(m.black,bar([-x,y,z],[x,y,z],.030,.020));
    const h=(x,u,o)=>[x,.133+u*.619+o*hn[0],F-R+.0867-u*hn[0]+o*hn[1]],lid=(x0,x1,u0,u1,o,t,M=m.paint)=>K.add(M,slab_(h(x0,u0,o),h(x1,u0,o),h(x1,u1,o),h(x0,u1,o),[0,-t*hn[0],-t*hn[1]]));
    lid(-.345,.345,.022,.425,.0175,.020);for(const s of S)lid(s*.362,s*.790,.022,.425,.0135,.020);lid(-.80,.80,.014,.434,.0045,.006,m.black);
    {const u0=.105,u1=.375,x=.262,a=.018,b=.074,c=.032;K.add(m.paint,sheet([[h(-x,u0,b),h(x,u0,b)],[h(-x,u1,c),h(x,u1,c)]]));for(const s of S)K.add(m.paint,slab_(h(s*x,u0,a),h(s*x,u0,b),h(s*x,u1,c),h(s*x,u1,a),[-s*.008,0,0]));K.add(m.paint,slab_(h(-x,u1,a),h(x,u1,a),h(x,u1,c),h(-x,u1,c),[0,.004,.003]));K.add(m.black,slab_(h(-x+.006,u0+.030,a),h(x-.006,u0+.030,a),h(x-.006,u0+.030,b-.008),h(-x+.006,u0+.030,b-.008),[0,.004,-.005]));for(let i=0;i<3;i++)K.add(m.trim,bar(h(-x+.006,u0+.012,a+.012+.016*i),h(x-.006,u0+.012,a+.012+.016*i),.010,.004));for(const e of[-.5,0,.5])K.add(m.trim,bar(h(x*e,u0+.006,a),h(x*e,u0+.006,b-.004),.008,.010))}
    // rubber straps that hold the three pieces down
    for(const x of[-.62,-.22,.22,.62]){K.add(m.black,bar(h(x,-.012,.010),h(x,.052,.030),.026,.010));K.add(m.steel,bar(h(x,.044,.026),h(x,.062,.026),.034,.012))}
    // lamps: a big one and a turn signal on each side, and two with hoods on them for when you don't want to be seen
    for(const s of S){K.add(m.trim,chunk(.215,.156,.012,.004),s*.655,-.056,F+.002);can_(this,s*.655,-.056,F+.014,.068,m.lamp,1,.06);K.add(m.trim,chunk(.090,.066,.020,.004),s*.480,-.040,F+.006);K.add(m.amber,chunk(.074,.050,.018,.006),s*.480,-.040,F+.020);
      K.add(m.trim,put(cyl(.026,.040,10),0,0,0,PI/2),s*.375,-.040,F+.018);K.add(m.trim,chunk(.056,.008,.034,.002),s*.375,-.016,F+.046);K.add(m.steel,chunk(.030,.007,.006,.001),s*.375,-.036,F+.038);K.add(m.amber,chunk(.012,.034,.074,.004),s*(X(0)+.004),-.050,F-R-.070)}
    K.add(m.paint,chunk(.560,.120,.012,.005),0,-.050,F+.006);for(const s of S){K.add(m.trim,chunk(.034,.050,.012,.003),s*.215,-.002,F+.014);K.add(m.steel,chunk(.012,.034,.008,.002),s*.215,-.002,F+.022)}
    // wipers, parked
    for(const s of S){const x=s*.62;K.add(m.trim,put(cyl(.014,.034,8),0,0,0,.3),x,.436,ws(.436)+.012);K.add(m.black,pipe([[x,.446,ws(.446)+.030],[x-s*.18,.486,ws(.486)+.026],[x-s*.30,.500,ws(.50)+.020]],.0065,5));K.add(m.black,pipe([[x-s*.09,.482,ws(.482)+.014],[x-s*.52,.505,ws(.505)+.014]],.0075,4))}
    /* a bumper on two brackets, with rubber between it and the body so the tracks don't throw snow up the windshield */
    const by=P.rock-.170,q=[[-.905,-.105],[-.62,-.016],[0,-.010],[.62,-.016],[.905,-.105]],zn=this.zN;if(this.has('stinger')||this.has('bumper')||this.has('winch'))this.nosing(by,zn);else{const pr=[[.058,-.056],[.062,-.004],[.054,0],[-.054,0],[-.062,-.004],[-.058,-.056]];for(const[M,d]of[[m.trim,0],[m.frame,.007]])K.add(M,sheet(q.map(([x,dz])=>pr.map(([e,f])=>[x,by+e*(1-d*4),zn+dz+f-d]))));for(const s of S){K.add(m.trim,slab_([s*.905,by+.058,zn-.161],[s*.905,by+.062,zn-.109],[s*.905,by-.062,zn-.109],[s*.905,by-.058,zn-.161],[-s*.007,0,0]));K.add(m.red,pipe([[s*.42,by+.018,zn-.006],[s*.42,by+.022,zn+.050],[s*.42,by-.004,zn+.078],[s*.42,by-.034,zn+.062],[s*.42,by-.034,zn+.030]],.0125,6));K.add(m.steel,chunk(.055,.05,.014,.003),s*.42,by+.016,zn-.009)}}
    for(const s of S){K.add(m.frame,bar([s*.245,-.300,1.020],[s*.245,by+.020,zn-.050],.050,.080));K.add(m.frame,chunk(.070,.100,.014,.003),s*.245,by+.010,zn-.022)}K.add(m.rag,sheet([[y0-.020,F-.026,.880],[lerp(y0-.02,by+.06,.55),F+.018,.885],[by+.055,zn-.058,.890]].map(([y,z,x],i)=>q.map(([a,dz])=>[a/.905*x,y,z+dz*(i/2)]))));
    // somewhere to pull it from
    K.add(m.iron,chunk(.150,.110,.030,.006),0,by-.010,zn+.006);for(const s of S)K.add(m.iron,panel([[zn+.010,by-.050],[zn+.010,by+.030],[zn+.075,by+.014],[zn+.075,by-.034]],.016,.003),s*.036,0,0);K.add(m.steel,put(cyl(.013,.116,8),0,0,0,0,0,PI/2),0,by-.010,zn+.052);K.add(m.steel,put(cyl(.022,.010,8),0,0,0,0,0,PI/2),.058,by-.010,zn+.052);
    // mirrors on bent tube, far enough out to see past the back half
    for(const s of S){K.add(m.trim,pipe([[s*.860,.300,.800],[s*.985,.420,.880],[s*1.030,.560,.880],[s*1.030,.930,.850],[s*.985,1.020,.800],[s*.800,1.080,.630]],.0125,7));K.add(m.trim,chunk(.190,.300,.046,.012),s*1.030,.740,.862);K.add(m.steel,chunk(.164,.274,.006,.002),s*1.030,.740,.836);for(const y of[.30,1.08])K.add(m.trim,chunk(.030,.050,.050,.006),s*(y<1?.862:.798),y,y<1?.798:.624)}

    /* ---------- the top ---------- */
    for(const s of S)for(const x of[.215,.610])K.add(m.paint,chunk(.050,.014,1.620,.005),s*x,1.289-.008*(x/.6)**2,-.420);
    // two hatches. The one on the right's over whoever's looking for the trail
    for(const[x,z]of[[-.410,-.200],[.410,-1.020]]){K.add(m.trim,chunk(.470,.030,.470,.010),x,1.292,z);K.add(m.paint,chunk(.440,.034,.440,.014),x,1.318,z);for(const e of[-.12,.12]){K.add(m.trim,chunk(.050,.022,.060,.004),x+e,1.312,z-.235);K.add(m.steel,put(cyl(.010,.056,7),0,0,0,0,0,PI/2),x+e,1.326,z-.232)}K.add(m.trim,pipe([[x-.07,1.333,z+.14],[x-.07,1.358,z+.14],[x+.07,1.358,z+.14],[x+.07,1.333,z+.14]],.008,5))}

    /* ---------- the back wall ---------- */
    {const r=[.385,.500,1.040],z=B;for(const s of S){K.add(m.black,chunk(.024,r[2]-r[1]+.024,.026,.005),s*r[0],(r[1]+r[2])/2,z);K.add(m.black,chunk(r[0]*2+.024,.024,.026,.005),0,s>0?r[1]:r[2],z)}this.glass([[r[0],r[1],z],[-r[0],r[1],z],[-r[0],r[2],z],[r[0],r[2],z]]);for(const s of S)K.add(m.paint,chunk(.060,r[2]-r[1],.012,.002),s*.408,(r[1]+r[2])/2,z+.005)}
    // a shovel, a pick and a pry bar, in clips
    {const x=.640,z=B-.034;K.add(m.wood,pipe([[x-.07,.180,z],[x-.07,.930,z]],.016,6));K.add(m.wood,pipe([[x-.115,.930,z],[x-.025,.930,z]],.014,6));K.add(m.steel,sheet([[.180,.045],[.140,.105],[.000,.112],[-.075,.085],[-.105,.01]].map(([y,w])=>[-1,-.5,0,.5,1].map(u=>[x-.07+u*w,y,z+.006+Math.abs(u)**2*.026]))));K.add(m.wood,pipe([[x+.075,-.060,z],[x+.075,.870,z]],.018,6));K.add(m.iron,pipe([[x-.120,.770,z-.004],[x-.02,.842,z-.004],[x+.075,.860,z-.004],[x+.145,.838,z-.004]],.013,5));for(const y of[.30,.66])for(const e of[-.07,.075])K.add(m.black,chunk(.052,.026,.044,.004),x+e,y,z+.008)}
    // the exhaust goes up the other corner behind a guard
    {const E=this.o.engine.kind,x=-.640,z=B-.075,M=m.exh;if((E==='gas'||E==='diesel')&&O){K.deep=true;K.add(M,pipe([[O.x0+.03,O.top-.20,O.z0+.10],[O.x0-.03,y0-.02,O.z0-.02],[-.262,y0-.080,-.45],[-.262,y0-.080,B-.02],[-.34,y0-.050,z],[x+.08,y0-.030,z],[x,y0+.04,z],[x,y0+.215,z]],.028,7));K.deep=false;K.add(m.black,put(cyl(.046,.012,10),0,0,0,PI/2),-.262,y0-.080,B-.002);K.add(M,cyl(.030,1.30,9),x,.70,z);K.add(m.steel,cyl(.060,.44,10),x,.36,z);for(const e of[.235,-.235])K.add(m.steel,cyl(e>0?.060:.034,.03,10,e>0?.034:.060),x,.36+e,z);K.add(M,put(cyl(.030,.10,9),0,0,0,-.62),x,1.385,z-.020);
        K.add(m.trim,sheet([.640,1.250].map(y=>Array.from({length:8},(_,i)=>{const a=lerp(-2.3,2.3,i/7);return[x+Math.sin(a)*.056,y,z-Math.cos(a)*.056]}))));for(let i=0;i<5;i++)for(const a of[-1.1,0,1.1])K.add(m.black,put(chunk(.018,.060,.004,.001),0,0,0,0,-a),x+Math.sin(a)*.0565,.72+.112*i,z-Math.cos(a)*.0565);for(const y of[.12,.66,1.22]){K.add(m.steel,chunk(.030,.022,.080,.003),x,y,z+.040);K.add(m.steel,cyl(y>.5?.057:.040,.018,12),x,y,z)}}}
    // where the lines to the back half plug in: air for its brakes, power for its lamps, heat for whoever's back there
    this.plug_(.130,B-.004,-1);
    // gas goes in on both sides
    for(const s of S){K.add(m.black,put(cyl(.072,.010,14),0,0,0,0,0,PI/2),s*(X(0)+.001),.200,-1.100);K.add(m.trim,put(cyl(.050,.026,12,.046),0,0,0,0,0,-s*PI/2),s*(X(0)+.012),.200,-1.100);K.add(m.trim,chunk(.012,.014,.070,.003),s*(X(0)+.028),.200,-1.100)}

    /* the front half of the joint. Two plates come up off the beam under the floor, and two ears hold a pin above and a pin below, so the shaft can go right through the middle */
    {const[,jy,jz]=P.hitch,F_=m.frame,b=P.belly,e=.139,zr=this.zT+.10;K.deep=true;for(const s of S)K.add(F_,panel([[zr+.080,b+.004],[zr+.080,b+.158],[zr-.070,b+.158],[jz+.250,jy+e+.011],[jz+.130,jy+e+.011],[jz+.130,jy-e-.011],[jz+.330,b+.004]],.014,.002),s*.085,0,0);
      for(const u of[e,-e]){K.add(F_,chunk(.184,.022,u>0?.250:.180,.003),0,jy+u,jz+(u>0?.165:.130));K.add(F_,cyl(.078,.022,14),0,jy+u,jz);K.add(F_,solid_([[-.092,jy+u-.011,jz+.050],[.092,jy+u-.011,jz+.050],[.070,jy+u-.011,jz-.034],[-.070,jy+u-.011,jz-.034]],[0,.022,0]));K.add(m.steel,cyl(.034,.062,12),0,jy+u,jz);K.add(m.iron,cyl(.048,.012,12),0,jy+u+Math.sign(u)*.016,jz);for(let i=0;i<4;i++)K.add(m.steel,cyl(.0065,.010,6),Math.cos(i*PI/2+.78)*.040,jy+u+Math.sign(u)*.025,jz+Math.sin(i*PI/2+.78)*.040)}
      // what the rams push on, and somewhere to put your foot when you climb over
      for(const s of S){for(const u of[.040,-.050])K.add(F_,solid_([[.090,.135],[.090,.300],[.238,.384],[.300,.384],[.316,.368],[.316,.338],[.292,.318],[.160,.235]].map(([x,z])=>[s*x,jy+u,jz+z]),[0,.010,0]));K.add(m.steel,cyl(.015,.112,8),s*.280,jy,jz+.360);K.add(m.steel,cyl(.022,.010,6),s*.280,jy+.054,jz+.360)}
      K.add(m.plate,chunk(.420,.007,.200,.002),0,jy+e+.052,jz+.180);for(const s of S)K.add(F_,chunk(.012,.046,.170,.002),s*.078,jy+e+.029,jz+.180);for(let i=0;i<8;i++)K.add(m.steel,put(lug(.050,.004,.009,.6),0,0,0,0,(i%2?1:-1)*.62),(i%4-1.5)*.095,jy+e+.057,jz+(i<4?.225:.135));K.deep=false}

    /* ---------- inside ---------- */
    this.sx=.475;this.floor(F-.050,B+.03,y0+.020,.860,m.dark,0);this.wheelAndDash(.700,this.fy,.455);this.toes(F-.070,.80,null,.80);this.seats(-.235,this.fy+.30);this.bench(B+.42,this.fy+.30,1.50,this.fy);this.doghouse(m.plate,-.62);Object.assign(this.den,{doors:[[.640,.100],[-.020,-.690]],back:B+.035,x1:X0_-.045});
    this.fit({nose:[by,zn],grille:[-.12,.10,F+.02],gw:.60,roof:[1.296,.42,B+.16,.80],tail:[.05,B-.02],belt:ys,sill:y0,door:[.130,.400],doorW:.56,doorX:X0_+.010,post:[-.780,.44,B-.05],whip:[-.68,1.294,B+.10]});if(this.has('roof tent'))this.feet_(1.296,(.42+B+.16)/2,.70,.057);this.radFront(.72,.385);if(this.has('light bar'))this.bar50(0,1.375,.440,1.30,1.293)},
  jointedRear(){const{K,m,P}=this;this.shoes();const S=[1,-1],F=this.zN-.020,B=this.zT+.040,Y=1.145,R=.14,y0=-.300,ys=.263,yw=[.323,.903],xd=.29,wf=[yw[0]+.04,yw[1]-.04],wb=[yw[0]+.10,yw[1]-.02];
    this.chassis_();
    this.skin_([[y0-.026,F-.030,0,1],[y0,F,0,1],[ys,F,0,1],[wf[0],F,0,1],[wf[1],F,0,1],[Y,F,0,1],[1.244,F-.041,.707,.707],[1.285,F-R,1,0],[1.285,B+R,1,0],[1.244,B+.041,.707,-.707],[Y,B,0,-1],[wb[1],B,0,-1],[wb[0],B,0,-1],[ys,B,0,-1],[y0,B,0,-1],[y0-.026,B+.030,0,-1]],ys,xd,{3:3,11:3});const X=this.lean_;this.hull_(F,B,P.belly+.173,y0-.010);
    // four windows down each side. On the right the first one's in a door
    const z1=F-R,z0=B+R,n=4,bay=(z1-z0)/n,win=i=>[z1-bay*i-.055,z1-bay*i-.055,z1-bay*(i+1)+.055];
    this.flat_(m.paint,[[z0,y0],[z1,y0],[z1,yw[0]],[z0,yw[0]]]);this.flat_(m.paint,[[z1,yw[1]],[z1,Y],[z0,Y],[z0,yw[1]]]);for(let i=0;i<=n;i++){const a=i?win(i-1)[2]:z1,b=i<n?win(i)[0]:z0;this.flat_(m.paint,[[a,yw[0]],[a,yw[1]],[b,yw[1]],[b,yw[0]]])}for(let i=0;i<n;i++)this.slide_(...win(i),...yw);
    {const[a,,c]=win(0);this.door_([a+.036,a+.036,a+.036,c-.036],y0,ys,yw,[-1])}
    this.flat_(m.trim,[[z1-.01,ys-.012],[z1-.01,ys+.016],[z0+.02,ys+.016],[z0+.02,ys-.012]],.013,.013,[1]);{const c=win(0)[2]-.05;this.flat_(m.trim,[[c,ys-.012],[c,ys+.016],[z0+.02,ys+.016],[z0+.02,ys-.012]],.013,.013,[-1])}for(const s of S)K.add(m.trim,sheet([z1-.02,z0+.02].map(z=>[[s*(X(Y)-.004),Y+.030,z],[s*(X(Y)+.024),Y+.008,z],[s*(X(Y)+.028),Y+.020,z]])));
    // on the left there's a locker that opens from outside, for chains and wet rope
    this.flat_(m.black,[[-.255,y0+.055],[.655,y0+.055],[.655,ys-.075],[-.255,ys-.075]],.0015,.006,[1]);this.flat_(m.paint,[[-.245,y0+.065],[.645,y0+.065],[.645,ys-.085],[-.245,ys-.085]],.007,.012,[1]);for(const z of[-.05,.45]){K.add(m.trim,chunk(.014,.058,.050,.003),X0_+.014,ys-.100,z);K.add(m.steel,chunk(.008,.040,.016,.002),X0_+.023,ys-.094,z)}
    for(const s of S){K.add(m.amber,chunk(.012,.034,.074,.004),s*(X0_+.004),y0+.100,z1-.060);K.add(m.tail,chunk(.012,.034,.074,.004),s*(X0_+.004),y0+.100,z0+.060)}

    /* ---------- the ends ---------- */
    const pane=(z,[a,b],d)=>{for(const s of S){K.add(m.black,chunk(.022,b-a+.020,.026,.005),s*xd*.992,(a+b)/2,z);K.add(m.black,chunk(xd*2+.012,.022,.026,.005),0,s>0?a:b,z)}this.glass([[xd,a,z-d*.004],[-xd,a,z-d*.004],[-xd,b,z-d*.004],[xd,b,z-d*.004]])};pane(F,wf,1);pane(B-.004,wb,-1);
    // two cans of diesel on the front, where they're out of the brush, and the plate the lines plug in to
    for(const x of[.120,.330]){const y=-.140,z=F+.104;K.add(m.accent,chunk(.165,.420,.150,.020),x,y+.210,z);for(const u of[-.045,.045])K.add(m.accent,chunk(.020,.036,.100,.005),x+u,y+.434,z);K.add(m.accent,chunk(.120,.016,.090,.004),x,y+.456,z);K.add(m.trim,cyl(.024,.028,8),x,y+.436,z+.050);for(const s of S)K.add(m.accent,put(chunk(.018,.330,.006,.002),0,0,0,0,0,s*.42),x,y+.205,z+.076)}K.add(m.trim,chunk(.440,.014,.190,.003),.225,-.146,F+.100);for(const x of[.010,.225,.440])K.add(m.trim,chunk(.014,.200,.012,.002),x,-.040,F+.006);for(const x of[.010,.440])K.add(m.trim,bar([x,-.142,F+.186],[x,-.040,F+.006],.012,.010));K.add(m.black,chunk(.440,.026,.004,.001),.225,.130,F+.184);for(const x of[.007,.443])K.add(m.black,chunk(.004,.026,.176,.001),x,.130,F+.096);this.plug_(-.027,F+.004,1);
    /* the back's mostly door. The hinges are on the left, and there's a step on the hitch */
    {const x=.365,y1=1.065,z=B-.010,lo=y0+.045,f=(l,o,t,M)=>K.add(M,solid_(l.map(([a,b])=>[a,b,z-o]),[0,0,t]));for(const[M,q,o,t]of[[m.black,.010,-.0045,.004],[m.paint,0,.004,.012]]){const k=M===m.black?.012:x-xd-.004,c=.045+q*.4,X_=x+q,T_=y1+q;f([[-X_,lo-q],[X_,lo-q],[X_,wb[0]-.006],[-X_,wb[0]-.006]],o,t,M);f([[-X_,wb[1]+.006],[X_,wb[1]+.006],[X_,T_-c],[X_-c,T_],[-X_+c,T_],[-X_,T_-c]],o,t,M);for(const s of S)f([[s*X_,wb[0]-.006],[s*X_,wb[1]+.006],[s*(X_-k),wb[1]+.006],[s*(X_-k),wb[0]-.006]],o,t,M)}
      K.add(m.paint,chunk(.560,.330,.010,.004),0,.040,z-.007);K.add(m.trim,chunk(.050,.090,.012,.003),-.300,.300,z-.010);K.add(m.trim,bar([-.300,.310,z-.030],[-.190,.310,z-.030],.018,.016));K.add(m.trim,cyl(.012,.034,8),-.300,.310,z-.020,PI/2);for(const y of[lo+.13,.330,y1-.14]){K.add(m.trim,chunk(.070,.050,.010,.003),x-.030,y,z-.009);K.add(m.trim,cyl(.011,.064,7),x+.012,y,z-.008)}
      for(const s of S)K.add(m.trim,pipe([[s*.455,.020,B+.002],[s*.455,.045,B-.052],[s*.455,.700,B-.052],[s*.455,.725,B+.002]],.0125,6))}
    // lamps, stacked up in the corners, and a white one on the left for backing up
    for(const s of S){K.add(m.trim,chunk(.130,.250,.016,.005),s*.700,-.090,B-.002);can_(this,s*.700,-.030,B-.012,.044,m.tail,-1,.03);can_(this,s*.700,-.140,B-.012,.036,m.amber,-1,.03);K.add(m.tail,chunk(.060,.030,.008,.002),s*.700,-.196,B-.012)}K.add(m.trim,chunk(.100,.080,.014,.004),.545,-.090,B-.004);can_(this,.545,-.090,B-.012,.032,m.white,-1,.03);
    // bumper, rubber, and what it's hung on
    const by=.610-P.hs,zb=this.zT,q=[[-.900,.045],[-.62,.008],[.62,.008],[.900,.045]],pr=[[.054,.056],[.058,.004],[.050,0],[-.050,0],[-.058,.004],[-.054,.056]];for(const[M,d]of[[m.trim,0],[m.frame,.007]])K.add(M,sheet(q.map(([x,dz])=>pr.map(([e,f])=>[x,by+e*(1-d*4),zb+dz+f+d]))));for(const s of S){K.add(m.trim,slab_([s*.900,by+.054,zb+.101],[s*.900,by+.058,zb+.049],[s*.900,by-.058,zb+.049],[s*.900,by-.054,zb+.101],[-s*.007,0,0]));K.add(m.frame,bar([s*.230,P.belly+.215,B+.120],[s*.230,by,zb+.030],.050,.080))}
    K.add(m.rag,sheet([[y0-.020,B+.028],[by+.052,zb+.055]].map(([y,z],i)=>q.map(([x,dz])=>[x*.98,y,z+dz*i*.6]))));
    {const h=P.hitch,a=zb+.004,b=P.belly;K.deep=true;K.add(m.frame,panel([[this.zT+.200,b+.006],[this.zT+.200,b+.156],[zb+.020,h[1]+.085],[zb+.004,h[1]+.085],[zb+.004,h[1]-.075]],.150,.004),0,0,0);K.deep=false;K.add(m.iron,chunk(.130,.140,.034,.010),0,h[1],a-.012);K.add(m.iron,bar([0,h[1],a-.02],[0,h[1]-.006,h[2]+.055],.056,.060));K.add(m.iron,pipe([[0,h[1]-.02,h[2]+.060],[0,h[1]-.036,h[2]+.012],[0,h[1]-.024,h[2]-.030],[0,h[1]+.022,h[2]-.034]],.020,7));K.add(m.steel,bar([0,h[1]+.060,h[2]+.066],[0,h[1]+.034,h[2]-.034],.034,.024));for(const s of S)for(const u of[.050,-.050])K.add(m.steel,put(cyl(.012,.02,6),0,0,0,PI/2),s*.046,h[1]+u,a-.034);
      // the step swings down when you need it. Tonight it's down
      for(const s of S)K.add(m.trim,bar([s*.240,by+.040,zb+.006],[s*.240,by+.066,zb-.225],.034,.010));K.add(m.plate,chunk(.520,.008,.170,.002),0,by+.070,zb-.150);for(let i=0;i<6;i++)K.add(m.steel,put(lug(.06,.004,.009,.6),0,0,0,0,(i%2?1:-1)*.62),(i-2.5)*.080,by+.075,zb-.150)}

    /* ---------- the top ---------- */
    for(const s of S)for(const x of[.215,.610])K.add(m.paint,chunk(.050,.014,z1-z0-.10,.005),s*x,1.289-.008*(x/.6)**2,(z1+z0)/2);{const x=.410,z=-.980;K.add(m.trim,chunk(.470,.030,.470,.010),x,1.292,z);K.add(m.paint,chunk(.440,.034,.440,.014),x,1.318,z);for(const e of[-.12,.12]){K.add(m.trim,chunk(.050,.022,.060,.004),x+e,1.312,z-.235);K.add(m.steel,put(cyl(.010,.056,7),0,0,0,0,0,PI/2),x+e,1.326,z-.232)}K.add(m.trim,pipe([[x-.07,1.333,z+.14],[x-.07,1.358,z+.14],[x+.07,1.358,z+.14],[x+.07,1.333,z+.14]],.008,5))}
    K.add(m.trim,cyl(.064,.050,12),-.410,1.310,.980);K.add(m.paint,wheelOf([[.001,.066],[.052,.060],[.100,.042],[.110,.026],[.102,.024],[.062,.034]],14),-.410,1.292,.980);
    if(this.has('rack'))this.rack(z0+.05,z1-.05,1.320,.700);if(this.has('awning')){const z=(z0+z1)/2;K.add(m.canvas,put(cyl(.070,2.0,9),0,0,0,PI/2),.800,1.390,z);for(const q of[-.70,0,.70]){K.add(m.trim,bar([.700,1.300,z+q],[.810,1.312,z+q],.040,.012));K.add(m.black,chunk(.150,.150,.022,.040),.800,1.390,z+q+.05)}}

    /* ---------- inside ----------
       Two long benches facing each other, and the back of whoever's truck this was still in there */
    K.dry=true;this.floor(F-.05,B+.05,y0+.020,.860,m.dark,0);const fy=this.fy,L_=z1-z0-.10,zc=(z1+z0)/2,door=win(0)[2]-.10;for(const s of S){const l=s>0?L_:door-z0-.05,z=s>0?zc:(door+z0)/2+.02,x=s*.630;K.add(m.seat,chunk(.400,.070,l,.016),x,fy+.420,z);K.add(m.trim,chunk(.380,.022,l,.004),x,fy+.375,z);K.add(m.seat,chunk(.060,.300,l,.016),s*.818,fy+.600,z);for(let i=0;i<4;i++){const q=lerp(z-l/2+.12,z+l/2-.12,i/3);K.add(m.trim,pipe([[x-s*.150,fy,q],[x-s*.150,fy+.370,q],[x+s*.150,fy+.370,q],[x+s*.150,fy,q]],.013,5))}}
    K.add(m.wood,chunk(.420,.300,.620,.008),.020,fy+.150,.860);for(const u of[-.2,.2])K.add(m.trim,chunk(.430,.306,.030,.002),.020,fy+.152,.860+u);K.add(m.canvas,put(cyl(.150,.760,10),0,0,0,PI/2),.055,fy+.150,.020);K.add(m.canvas,put(cyl(.135,.680,10),0,0,0,PI/2),-.170,fy+.135,-.080);K.add(m.black,put(cyl(.153,.030,10),0,0,0,PI/2),.055,fy+.150,.200);K.dry=false;

    /* ---------- the joint, this side of it ----------
       The frame comes forward under the gears and back up in front of them, and holds a bearing as big around as a dinner plate. The fork turns in it, and that's what lets one half lean without the other */
    {const[,cy,cz]=P.coupler,b=P.belly,C=P.lanes.wheels[0],F_=m.frame;K.deep=true;for(const s of S)K.add(F_,panel([[C.z-.320,b+.004],[C.z-.320,b+.150],[C.z-.090,C.y-.070],[C.z+.090,C.y-.070],[C.z+.300,cy+.100],[cz-.345,cy+.100],[cz-.345,cy-.112],[cz-.500,b+.020],[cz-.640,b+.004]],.014,.002),s*.135,0,0);
      K.add(F_,chunk(.270,.010,cz-.345-C.z-.290,.002),0,cy+.098,(cz-.345+C.z+.290)/2);K.add(F_,bar([0,b+.010,cz-.640],[0,cy-.108,cz-.350],.270,.010));K.add(F_,chunk(.276,.216,.018,.003),0,cy-.006,cz-.345);
      const turn=(M,r,w,z,n=18)=>K.add(M,put(cyl(r,w,n),0,0,0,PI/2),0,cy,z);turn(m.iron,.150,.024,cz-.326);turn(m.iron,.128,.080,cz-.280);for(let i=0;i<10;i++){const a=(i+.5)/10*TAU;K.add(m.steel,put(cyl(.0095,.014,6),0,0,0,PI/2),Math.cos(a)*.138,cy+Math.sin(a)*.138,cz-.310)}K.add(m.brass,cyl(.008,.016,6),0,cy+.134,cz-.280);K.deep=false}},
  /* Everything that goes across the middle. The ring swings on two pins, one over the shaft and one under it. The fork behind it nods on two more, and it can turn in the bearing on the back half.
     The rams only push on the fork, so it doesn't matter to them how far the back half's leaning */
  knuckle_(sim){const{S,proto:q,m,P}=this,no={mA:0,mB:0},R=P.rear,h=P.hitch,c=R.coupler,F=sim.ch,K_=sim.cart.ch,U=[0,0,0],V=[0,0,0],Z=[0,0,0],T_=[0,0,0];this.at_=[2,'hitch'];
    // which way the ring's pins point (U), up through the fork (V), and straight ahead for the back half (Z)
    const aim=()=>{const f=F.R,k=K_.R;Z[0]=k[2];Z[1]=k[5];Z[2]=k[8];U[0]=f[4]*Z[2]-f[7]*Z[1];U[1]=f[7]*Z[0]-f[1]*Z[2];U[2]=f[1]*Z[1]-f[4]*Z[0];const l=1/(Math.hypot(...U)||1);U[0]*=l;U[1]*=l;U[2]*=l;V[0]=Z[1]*U[2]-Z[2]*U[1];V[1]=Z[2]*U[0]-Z[0]*U[2];V[2]=Z[0]*U[1]-Z[1]*U[0]},
      fork=p=>k=>{aim();K_.at(c,k);for(let i=0;i<3;i++)k[i]+=U[i]*p[0]+V[i]*p[1]+Z[i]*p[2];return k},ahead=p=>k=>F.at(p,k),mid=ahead(h);
    q.ring??=this.unit_('ring',K=>{K.add(m.iron,pipe(Array.from({length:12},(_,i)=>{const a=(i+.5)/12*TAU;return[0,Math.cos(a)*.072,Math.sin(a)*.072]}),.0185,6,true));for(const s of[1,-1]){K.add(m.iron,put(cyl(.036,.050,10),0,0,0,PI/2),0,0,s*.100);K.add(m.iron,cyl(.030,.022,10),0,s*.082,0);K.add(m.steel,cyl(.020,.236,10),0,0,0)}});
    q.fork??=this.unit_('fork',K=>{const o=1;K.add(m.iron,put(cyl(.112,.022,18),0,0,0,PI/2),0,0,o-.226);K.add(m.iron,put(cyl(.074,.050,14),0,0,0,PI/2),0,0,o-.196);for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;K.add(m.steel,put(cyl(.008,.012,6),0,0,0,PI/2),Math.cos(a)*.094,Math.sin(a)*.094,o-.210)}
      for(const s of[1,-1]){K.add(m.frame,panel([[o-.216,-.060],[o+.018,-.052],[o+.044,-.026],[o+.044,.026],[o+.018,.052],[o-.216,.060]],.015,.002),s*.1015,0,0);K.add(m.steel,put(cyl(.027,.010,10),0,0,0,0,0,PI/2),s*.1135,0,o);
        for(const u of[.040,-.050])K.add(m.frame,solid_([[.106,-.214],[.106,-.090],[.160,-.158],[.296,-.292],[.316,-.308],[.316,-.340],[.300,-.354],[.262,-.354],[.170,-.214]].map(([x,z])=>[s*x,u,o+z]),[0,.010,0]));K.add(m.steel,cyl(.015,.112,8),s*.280,0,o-.330);K.add(m.steel,cyl(.022,.010,6),s*.280,.054,o-.330)}});
    S(q.ring,mid,k=>{aim();mid(k);for(let i=0;i<3;i++)k[i]+=U[i];return k},{knob:1,...no});S(q.fork,fork([0,0,-1]),fork([0,0,0]),{flat:1,...no});
    // two rams. The barrel's pinned to the front half and the rod's pinned to the fork
    q.jack_??=this.unit_('jack_',K=>{const c_=(M,r,a,b,n=12)=>K.add(M,cyl(r,b-a,n),0,(a+b)/2,0);K.add(m.iron,put(cyl(.026,.056,10),0,0,0,PI/2),0,0,0);c_(m.iron,.020,.012,.050,8);c_(m.trim,.036,.046,.420);c_(m.iron,.040,.404,.440);for(const[y,s]of[[.085,1],[.380,1]]){K.add(m.steel,put(cyl(.012,.040,7),0,0,0,PI/2),0,y,.044);K.add(m.steel,put(cyl(.015,.014,6),0,0,0,PI/2),0,y,.062)}});
    q.push_??=this.unit_('push_',K=>{K.add(m.iron,put(cyl(.026,.056,10),0,0,0,PI/2),0,0,0);K.add(m.steel,cyl(.0175,.400,10),0,.212,0)});
    for(const s of[1,-1]){const A=ahead([s*.280,h[1],h[2]+.360]),B=fork([s*.280,0,-.330]);S(q.jack_,A,B,{knob:1,...no});S(q.push_,B,A,{knob:1,...no})}
    // the shaft goes right through the middle of the ring
    this.at_=[2,'shaft'];const a=ahead([0,P.belly+.095,-P.tail+.105]),b=k=>K_.at([0,c[1],c[2]-.215],k),o={...no,spin:0,rate:-(P.axles[0].gear||5)};S(q.shaft,a,mid,o);S(q.shaft,mid,b,o);S(q.yoke,mid,a,{...o,cap:.075,back:1});S(q.yoke,mid,b,{...o,cap:.075});S(q.yoke,a,mid,{...o,cap:.075});
    // hoses. They're as long as they are, so they hang lower when the halves come together
    this.at_=[2,'hitch'];const n=5;PLUGS.forEach((x,j)=>{const g=j===1?.0165:.0115,l=.92+.025*j,G=q['line'+j]??=this.unit_('line'+j,K=>K.add(m.black,put(cyl(g,1,7),0,.5,0))),A=ahead([x,.130-.012,-P.tail+.043-.046]),B=k=>K_.at([x,-.027-.012,R.nose-.020+.050],k),
        p=i=>k=>{A(k);B(T_);const u=i/n,d=Math.hypot(T_[0]-k[0],T_[1]-k[1],T_[2]-k[2]),y=d*Math.sqrt(Math.max(0,.375*(l/d-1)))*4*u*(1-u);k[0]+=(T_[0]-k[0])*u;k[1]+=(T_[1]-k[1])*u-y;k[2]+=(T_[2]-k[2])*u;return k};for(let i=0;i<n;i++)S(G,p(i),p(i+1),{past:.004,...no})});this.at_=null},
  // a plate with three plugs in it. s: which way it faces
  plug_(y,z,s){const{K,m}=this;K.add(m.trim,chunk(.300,.110,.020,.005),-.200,y,z+s*.010);PLUGS.forEach((x,i)=>{K.add(i===1?m.steel:m.brass,put(cyl(i===1?.026:.018,.034,10),0,0,0,PI/2),x,y-.012,z+s*.034);K.add(m.black,chunk(.050,.012,.040,.003),x,y+.026,z+s*.030)})},
  // what's tied down on it, right behind the cab: a rack to keep it out of your back window, the gas tank under a steel cover, a tool box, and a spare
  load_(zf,zr,yd){const{K,m,W,yt,P}=this,S=[1,-1],z=zf-.045,X=.70,top=yt-.10;
    for(const s of S){K.add(m.trim,pipe([[s*X,yd-.01,z],[s*X,top-.07,z],[s*(X-.05),top-.01,z],[0,top,z]],.024,8));K.add(m.frame,chunk(.11,.010,.10,.002),s*X,yd+.003,z);for(const q of[-.034,.034])K.add(m.steel,cyl(.010,.012,6),s*(X+q),yd+.012,z-.034);K.add(m.trim,pipe([[s*X,yd+.62,z],[s*X,yd+.01,z-.40]],.018,6))}
    for(const y of[yd+.50,top-.20])K.add(m.trim,pipe([[-X,y,z],[X,y,z]],.015,6));for(let i=0;i<9;i++)K.add(m.trim,cyl(.0075,top-.02-yd-.50,5),lerp(-X+.14,X-.14,i/8),(top-.02+yd+.50)/2,z);
    // gas, on the left. The cap's on top where you can get a can to it
    {const w=.86,h=.36,d=.50,x=.60,zc=z-.075-d/2-.02,y=yd+h/2;K.add(m.plate,chunk(w,h,d,.018),x,y,zc);for(const u of[-.28,.28])K.add(m.trim,pipe([[x+u*w,yd,zc+d/2+.008],[x+u*w,yd+h+.008,zc+d/2+.004],[x+u*w,yd+h+.008,zc-d/2-.004],[x+u*w,yd,zc-d/2-.008]],.009,4));K.add(m.steel,cyl(.046,.035,12),x+.20,yd+h+.014,zc+.05);K.add(m.black,cyl(.054,.020,12,.048),x+.20,yd+h+.040,zc+.05);K.add(m.brass,cyl(.010,.030,6),x-.05,yd+h+.012,zc-.10);for(let i=0;i<10;i++)K.add(m.steel,put(lug(.075,.004,.010,.6),0,0,0,0,(i%2?1:-1)*.62),x+((i%5)-2)*.16,yd+h+.001,zc+(i<5?-.12:.14))}
    // tools, on the right
    {const w=.80,h=.36,d=.46,x=-.62,zc=z-.075-d/2-.02;K.add(m.steel,chunk(w,h-.05,d,.012),x,yd+(h-.05)/2,zc);K.add(m.steel,chunk(w+.022,.052,d+.022,.010),x,yd+h-.028,zc);K.add(m.black,chunk(w-.01,.006,d-.004,.001),x,yd+h-.053,zc);for(const u of[-.27,.27]){K.add(m.trim,chunk(.058,.075,.012,.003),x+u*w,yd+h-.080,zc-d/2-.008);K.add(m.iron,chunk(.030,.040,.014,.003),x+u*w,yd+h-.070,zc-d/2-.016)}for(const s of S)K.add(m.trim,pipe([[x+s*(w/2),yd+.17,zc+.07],[x+s*(w/2+.035),yd+.17,zc+.06],[x+s*(w/2+.035),yd+.17,zc-.06],[x+s*(w/2),yd+.17,zc-.07]],.008,5))}
    /* another road wheel, on a stud with a wing nut */
    {const g=new Kit(this.K.lo,this.K.hi),R=P.lanes.wheels[1].r,x=-.78,zc=-.98;this.dolly(g,R,.135,.152);for(const[M,l]of g.b)for(const q of l){put(q,0,0,0,0,0,PI/2);K.add(M,q,x,yd+.069,zc)}K.add(m.steel,cyl(.011,.17,7),x,yd+.090,zc);K.add(m.steel,cyl(.075,.008,10),x,yd+.118,zc);K.add(m.steel,cyl(.022,.022,6),x,yd+.132,zc);K.add(m.steel,chunk(.095,.024,.010,.003),x,yd+.147,zc)}
    // a scoop shovel and a six foot bar along the left edge, in clips
    {const x=W-.19,y=yd+.030;K.add(m.wood,pipe([[x,y+.010,-.602],[x,y+.004,-1.42]],.015,6));K.add(m.wood,pipe([[x-.045,y+.010,-.60],[x+.045,y+.010,-.60]],.014,6));K.add(m.steel,cyl(.020,.13,7,.017),x,y+.004,-1.46,PI/2);K.add(m.steel,sheet([[-1.49,.004,.05],[-1.53,-.012,.125],[-1.66,-.022,.135],[-1.80,-.026,.125]].map(([z,h,w])=>[-1,-.55,0,.55,1].map(u=>[x+u*w,y+h+Math.abs(u)**2*.034,z]))));K.add(m.iron,pipe([[x-.185,y-.012,-.58],[x-.185,y-.012,-1.88]],.013,6));for(const q of[-.78,-1.30])for(const e of[0,-.185]){K.add(m.black,chunk(.052,.040,.022,.004),x+e,y-.012,q)}}
    // the exhaust comes up beside the cab, behind a guard so you don't grab it. The flap on top keeps the snow out
    {const E=this.o.engine.kind,x=-.905,zs=zf+.005,y1=yt+.17;if((E==='gas'||E==='diesel')&&this.block){const b=this.block,yq=P.rock+.034,M=m.exh;K.deep=true;K.add(M,pipe([[b.x0+.045,b.top-.17,b.z0+.10],[b.x0-.010,b.top-.26,b.z0-.03],[-.33,yq+.03,b.z0-.10],[-.42,yq,zs+.13],[-.70,yq,zs+.10],[x+.02,yq+.004,zs+.04],[x,yq+.05,zs],[x,yd+.06,zs]],.026,7));K.deep=false;
      K.add(M,cyl(.028,y1-yd-.02,9),x,(y1+yd)/2+.01,zs);K.add(m.steel,cyl(.055,.40,10),x,yd+.42,zs);for(const e of[.215,-.215])K.add(m.steel,cyl(e>0?.055:.034,.03,10,e>0?.034:.055),x,yd+.42+e,zs);const h0=yd+.68,h1=yt-.03;K.add(m.trim,sheet([h0,h1].map(y=>Array.from({length:8},(_,i)=>{const a=lerp(-2.4,2.4,i/7);return[x-Math.cos(a)*.050,y,zs+Math.sin(a)*.050]}))));for(let i=0;i<5;i++)for(const a of[-1.1,0,1.1])K.add(m.black,put(chunk(.004,.050,.016,.001),0,0,0,0,a),x-Math.cos(a)*.0505,lerp(h0+.06,h1-.06,i/4),zs+Math.sin(a)*.0505);
      for(const y of[h0+.03,h1-.03]){K.add(m.steel,bar([x,y,zs],[-.80,y,zs+.030],.014,.030));K.add(m.steel,cyl(.049,.016,9),x,y,zs)}K.add(m.steel,put(cyl(.034,.006,10),0,0,0,-.42),x,y1+.012,zs+.004);K.add(m.steel,chunk(.012,.030,.020,.003),x,y1-.002,zs-.030);
      // a U-bolt where it goes through the plate
      K.add(m.frame,cyl(.050,.010,10),x,yd-.024,zs)}}},
  // two bars across the roof, up on feet, for a tent to sit on
  feet_(y,z,x,h){const{K,m}=this;for(const e of[-.28,.28]){K.add(m.trim,chunk(x*2+.10,.026,.046,.006),0,y+h-.005,z+e);for(const s of[1,-1])K.add(m.black,chunk(.060,h,.070,.008),s*x,y+h/2-.010,z+e)}},
  // the bumpers, what a blade would hang on, and something to pull with
  lips_(yd){const{K,m,W,P,rx}=this,S=[1,-1],y=P.rock-.178,z=this.zN,yb=P.belly,zr=this.zT;
    if(this.has('stinger')||this.has('bumper')||this.has('winch'))this.nosing(y,z);
    else{const q=[[-1.115,-.115],[-.70,-.018],[0,-.012],[.70,-.018],[1.115,-.115]],pr=[[.062,-.060],[.066,-.004],[.058,0],[-.058,0],[-.066,-.004],[-.062,-.060]];for(const[M,d]of[[m.trim,0],[m.frame,.007]])K.add(M,sheet(q.map(([x,dz])=>pr.map(([h,e])=>[x,y+h*(1-d*4),z+dz+e-d]))));for(const s of S){K.add(m.trim,slab_([s*1.115,y+.062,z-.175],[s*1.115,y+.066,z-.119],[s*1.115,y-.066,z-.119],[s*1.115,y-.062,z-.175],[-s*.007,0,0]));K.add(m.trim,bar([s*(rx+.03),y+.02,z-.30],[s*.80,y,z-.06],.045,.07));
        // tow hooks
        K.add(m.red,pipe([[s*.42,y+.018,z-.008],[s*.42,y+.022,z+.052],[s*.42,y-.004,z+.082],[s*.42,y-.034,z+.066],[s*.42,y-.034,z+.034]],.0125,6));K.add(m.steel,chunk(.055,.05,.014,.003),s*.42,y+.016,z-.011)}this.horns(y,z-.020)}
    // two ears for a blade, with nothing on them right now
    for(const s of S){const e=s*(rx+.005);for(const g of[.045,-.045])K.add(m.frame,panel([[z-.36,this.rb-.05],[z-.20,this.rb-.05],[z-.075,yb+.115],[z-.085,yb+.055],[z-.135,yb+.040],[z-.36,yb+.15]],.012),e+g,0,0);K.add(m.steel,put(cyl(.018,.125,8),0,0,0,0,0,PI/2),e,yb+.090,z-.125)}
    // in back: a step across, and a pintle hook on a plate
    const h=P.hitch||[0,P.rock-.2,zr-.17],yz=yd-.045-.12;this.horns(P.rock-.10,zr+.05,false);K.add(m.trim,chunk(1.40,.105,.075,.012),0,P.rock-.10,zr+.030);K.add(m.plate,chunk(1.30,.008,.13,.002),0,P.rock-.045,zr+.005);for(let i=0;i<9;i++)K.add(m.steel,put(lug(.07,.004,.010,.6),0,0,0,0,(i%2?1:-1)*.62),(i-4)*.14,P.rock-.040,zr+.005);
    K.add(m.frame,chunk(.24,Math.max(.14,P.rock-.10-h[1]+.10),.018,.004),0,(P.rock-.06+h[1]-.05)/2,zr-.016);for(const s of S)for(const u of[.045,-.045])K.add(m.steel,put(cyl(.012,.02,6),0,0,0,PI/2),s*.085,h[1]+u,zr-.032);const q=h[2],a=zr-.024;K.add(m.iron,chunk(.10,.12,.04,.012),0,h[1],a-.018);K.add(m.iron,bar([0,h[1],a-.02],[0,h[1]-.006,q+.055],.056,.060));K.add(m.iron,pipe([[0,h[1]-.02,q+.060],[0,h[1]-.036,q+.012],[0,h[1]-.024,q-.030],[0,h[1]+.022,q-.034]],.020,7));K.add(m.steel,bar([0,h[1]+.060,q+.066],[0,h[1]+.034,q-.034],.034,.024));K.add(m.steel,put(cyl(.011,.080,7),0,0,0,0,0,PI/2),0,h[1]+.050,q+.062)}
});

/* ---------- what's in there ----------
   The oil in the steering differential gets a gauge of its own, because it's the one thing on these you can cook. In the old numbers, fahrenheit */
const of_=Dials.of;Dials.of=(C,what,o={})=>what==='gears'?{what,t:'DIFF °F',ends:['100','220'],red:[.667,1],a0:-52,a1:52,read:n=>((n.s.lv?.t??62)*1.8-68)/120,ease:.8}:of_(C,what,o);
// anything that comes as a set has a cab of its own
const kind_=Cabin.kind;Cabin.kind=o=>STYLES[o.body.style]?.whole&&CABS[o.body.style]&&!CABS[o.body.cab]?o.body.style:kind_(o);
Object.assign(CABS,{
  /* ---------- the two-track ----------
     Twenty winters on a ski hill. Flat steel, a motor between the seats, and two levers where the wheel ought to be */
  deckcat:{nod:.19,eye:[.46,.80],head:.18,make(C){const o=C.o,v=C.v,D=Math.abs(C.x),H=C.hw,d=v.den,f=C.f,s=C.s;C.tones({...COMMON_,dash:['#878e8a',.60,.15],pad:['#26282a',.92],trim:['#232527',.86],seat:['#94714a',.74],weave:['#a58158',.74],rug:['#2c2e30',.98],door:['#8c928f',.62],liner:['#cfc8b6',.92],visor:['#8f8a7c',.95],hide:'#5a4230',grip:['#1b1d1e',.7],hub:['#232527',.8],band:['#cf5f2c',.86]});
    const c=C.c;C.lamp='#ffdca0';C.dials={face:'#15181a',ink:'#efe7d2',needle:'white',rim:c.steel,rt:.0045,miles:'004172'};
    const a=[-.070,-.044],b=[-.062,-.196],F=(x,g)=>C.face(x,a,b,g);
    C.dash(c.pad,[[.156,-.012],[.125,-.003],[.040,0],[-.040,-.002],[-.066,-.012],[-.074,-.030],a,b,[-.070,-.208],[-.058,-.226],[.060,-.230]],[-H,-H+.02,0,H-.02,H],(x,i,q)=>Math.abs(x)>H-.01?[q[0]*.90,q[1]-.006]:null,{split:6,low:c.dash});
    // one black panel in front of you, held on with six screws, and one for the thing that gets hot
    F(D,()=>{C.plate(c.trim,.410,.138,.005,0,0,-.001,.010);C.dial(.056,.002,.052,'rpm',{z:-.003});C.dial(-.056,.002,.052,'speed',{z:-.003,max:30,big:10,small:5});for(const[x,y,w]of[[.150,.034,'oil'],[.150,-.034,'amps'],[-.150,.034,'temp'],[-.150,-.034,'fuel']])C.dial(x,y,.0285,w,{z:-.003});C.fine(()=>{for(const x of[-.196,0,.196])for(const y of[-.060,.060])C.disc(c.steel,.0045,.003,x,y,-.005,6)})});
    F(D-.283,()=>{C.plate(c.trim,.126,.138,.005,0,0,-.001,.010);C.dial(0,.020,.038,'gears',{z:-.003});C.tag(0,-.044,.108,.032,['STEERING OIL','140 to 160. Rest it at 180'],-.003,{back:'#b9bcba'})});
    F(D-.470,()=>{C.fine(()=>C.plate(c.trim,.206,.060,.005,0,.034,-.001,.006));for(const[i,[t,g,k]]of[['LIGHTS',n=>n.lit,'green'],['BEACON',n=>n.lit,'amber'],['WIPE',null],['HEAT',n=>n.run,'teal'],['TILLER',null]].entries())C.toggle(.080-.040*i,.032,t,g,k,-.003);C.pull(.075,-.032,.013,'CHOKE');C.pull(.025,-.032,.013,'THROTTLE');C.fine(()=>{C.disc(c.steel,.014,.010,-.030,-.032,-.004,12);C.box(c.steel,.0022,.020,.018,-.030,-.036,-.016,.0008);C.disc(C.m.red,.011,.012,-.078,-.032,-.006,10,.009)})});
    F(-H+.290,()=>{C.tag(.215,.036,.108,.046,['PULL ONE TO TURN','pull both to stop'],0,{back:'#b9bcba'});C.fine(()=>{/* the hill it came off of. Somebody taped it up there so the new kid would quit asking */
      C.print((g,W,Q)=>{g.fillStyle='#e8e9e4';g.fillRect(-1,-1,W+2,Q+2);g.fillStyle='#b9cdd8';g.fillRect(W*.03,Q*.05,W*.94,Q*.90);g.fillStyle='#f6f5ef';g.beginPath();g.moveTo(W*.03,Q*.95);g.lineTo(W*.22,Q*.48);g.lineTo(W*.36,Q*.58);g.lineTo(W*.56,Q*.13);g.lineTo(W*.72,Q*.42);g.lineTo(W*.80,Q*.36);g.lineTo(W*.97,Q*.70);g.lineTo(W*.97,Q*.95);g.fill();g.fillStyle='#5d7a68';for(let i=0;i<34;i++){const x=W*(.07+.86*h2(i,3)),y=Q*(.60+.32*h2(i,8));g.beginPath();g.moveTo(x,y-Q*.05);g.lineTo(x+W*.012,y+Q*.02);g.lineTo(x-W*.012,y+Q*.02);g.fill()}
        g.lineWidth=W*.010;for(const[k,l]of[['#3f7d4a',[.55,.18,.44,.40,.34,.62,.40,.80,.52,.92]],['#33619a',[.56,.16,.58,.38,.52,.56,.60,.74,.56,.92]],['#23272a',[.57,.16,.68,.42,.70,.62,.64,.80,.60,.92]],['#33619a',[.80,.38,.84,.58,.76,.76,.66,.92]]]){g.strokeStyle=k;g.beginPath();g.moveTo(W*l[0],Q*l[1]);for(let i=2;i<l.length;i+=2)g.lineTo(W*l[i],Q*l[i+1]);g.stroke()}g.strokeStyle='#a83a2c';g.lineWidth=W*.006;for(const[x0,y0,x1,y1]of[[.50,.93,.55,.17],[.70,.93,.79,.38]]){g.beginPath();g.moveTo(W*x0,Q*y0);g.lineTo(W*x1,Q*y1);g.stroke()}},.210,.126,-.020,.004,-.0016,{key:'hill',k:1.2});
      for(const e of[1,-1])for(const y of[1,-1])C.box(C.m.white,.030,.012,.0008,-.020+e*.103,.004+y*.061,-.0022,.0002,0,0,e*y*.7)})});
    // the levers. A trigger down the front of each one lets go of a ratchet at the bottom, and with both of them pulled back that's your parking brake
    const zl=C.z-.262,yl=f+.045,h=.625,back=-.150,at=.098;v.grips=[1,-1].map(e=>[[C.x+e*at,yl+h,zl+back],[C.x+e*at,yl,zl]]);
    for(const e of[1,-1]){const X=C.x+e*at,p=[[0,0,0],[0,h*.30,back*.16],[0,h*.80,back*.80],[0,h,back]];C.box(c.iron,.052,.050,.150,X,f+.022,zl-.010,.008);if(!C.all){C.rod(c.iron,p.map(q=>[X,yl+q[1],zl+q[2]]),.0125,6);C.add(c.grip,put(chunk(.034,.135,.034,.012),0,0,0,-.22),X,yl+h-.02,zl+back+.004)}
      C.fine(()=>{const n=9,l=[];for(let i=0;i<=n;i++){const q=lerp(-.95,.30,i/n);l.push([Math.sin(q)*.112,Math.cos(q)*.112])}for(const k of[1,-1])C.at([X+e*.018,yl-.030,zl],[0,-PI/2*k,0],()=>k>0&&C.cut(c.steel,[...l.map(q=>[q[0],q[1]]),[.030,0],[-.070,0]],.005,0,0,0,.0006))});
      C.move([X,yl,zl],null,m=>-.24*clamp((m.s.steer||0)*e*2.2,0,1)-.20*m.brake*.6-(m.park&&m.mph<1?.12:0),(L,q)=>L.makeRotationX(q),()=>{C.rod(c.iron,p,.0125,8);C.add(c.grip,put(chunk(.034,.135,.034,.012),0,0,0,-.22),0,h-.02,back+.004);for(let i=0;i<4;i++)C.box(c.grip,.038,.008,.038,0,h-.066+.030*i,back+.014-.0066*i,.003,-.22);C.disc(C.m.red,.0105,.010,0,h+.052,back-.010,8);C.rod(c.steel,[[0,h+.030,back+.038],[0,h-.062,back+.054],[0,h*.80,back*.80+.030],[0,.12,.020]],.0042,5);C.box(c.steel,.016,.030,.014,0,.115,.016,.003);C.disc(c.steel,.020,.034,0,0,-.0,10)},{ease:.05})}
    // the only pedal there is
    C.move([C.x-.190*s,f+.020,v.toe_.z-.105],null,m=>m.gas,(L,q)=>L.makeRotationX(q*.20),()=>{C.box(c.black,.062,.190,.014,0,.100,-.050,.004,.55);for(let i=0;i<8;i++)C.box(c.iron,.050,.0028,.002,0,.030+.020*i,-.092+.0123*i,.0004,.55)},{ease:.04});C.fine(()=>C.box(c.iron,.080,.016,.040,C.x-.190*s,f+.012,v.toe_.z-.100,.004));
    // the motor's right there beside your knee, under a lid with a pad on it. The shifter comes up through the back of it
    const top=(v.block?.top??.40)+.030,xg=.125*s;C.cover({quilt:c.pad,stuff:0});if(o.transmission.kind==='automatic'){const z=C.z-.700,y=top+.030;C.box(c.trim,.110,.056,.230,xg,y-.008,z,.010);C.fine(()=>{C.box(c.black,.012,.003,.170,xg,y+.0205,z-.004,.0005);C.at([xg-.034*s,y+.0208,z],[PI/2,0,0],()=>C.print((g,W,Q)=>{g.fillStyle='#e9e2d0';g.textAlign='center';g.textBaseline='middle';'P R N D 2 1'.split(' ').forEach((t,i)=>{g.font=type_(Q*.115,700);g.fillText(t,W/2,Q*(.10+.16*i))})},.020,.160,0,0,-.0004,{lit:true,key:'prnd21'}))});C.stick(xg,z,.235,{y:y-.012,knob:'tee',boot:'none',what:'auto',lean:[0,.02],rule:m=>{const u=m.u;return u?u.reverse?.20:u.neutral?.08:m.park&&m.mph<1?.34:-.06:0}})}else C.sticks({x:xg,z:-.700,h:.34,shift:{y:top+.010}});
    C.fine(()=>{const z=C.z-.330;C.pad(-.02*s,top+.014,z-.040,.32);C.gloves(-.115*s,top+.016,C.z-.560,.9);C.torch(.150*s,top+.014,C.z-.375,.5)});
    // heat goes to your boots, and up two hoses to the glass
    const xh=-.500*s;C.heater(xh,f+.180,C.z-.128,{w:.360,h:.210,M:c.trim,hoses:0});C.fine(()=>{for(const e of[1,-1]){const x=xh+e*.110;C.rod(c.black,[[x,f+.270,C.z-.035],[x+e*.012,f+.330,C.z-.020],[x+e*.020,C.b-.200,C.z+.020]],.030,9);C.hoop(c.steel,.0305,.003,.012,0,0,0,10)}for(const x of[-.50,-.17,.17,.50])C.box(c.black,.240,.005,.022,x,C.b-.0040,C.z+.110,.001,-.08)});
    // something to hang on to on the other side
    C.fine(()=>C.grab([-(H-.10)*s,C.b-.228,C.z-.095],[-(H-.42)*s,C.b-.228,C.z-.095],.045,c.trim,.0105));
    const ys=f+.300,zs=C.track?C.track(d.seat.z-.170):d.seat.z-.170;C.seat('bucket',C.x,ys,zs,{w:.450,h:.56,n:5,rib:.004,lean:.17,heads:0});C.seat('bucket',-C.x,ys,d.seat.z-.170,{w:.450,h:.56,n:5,rib:.004,lean:.17,heads:0});
    // where the seat split and somebody fixed it for good
    C.fine(()=>{C.box(c.steel,.120,.0012,.046,C.x+.05,ys+.0235,zs+.300,.0003,-.03,.35);C.box(c.steel,.090,.0012,.046,C.x+.035,ys+.0245,zs+.285,.0003,-.03,-.5)});
    C.W=d.x1+.0465;C.closed({kind:'skinDoor',belts:0,over:{visor:'board',paper:0,mirror:1,lamp:.40,grab:2}});
    // steel bows hold the lid up
    C.fine(()=>{for(const u of[.27,.64])C.box(c.dash,C.g.x1*1.9,.018,.045,0,C.yt-.080,lerp(C.g.zw1,C.g.zr1,u),.004)});
    C.cb(-.045*s,top+.052,C.z-.165,{ry:.10,mic:[-.115,.012,-.030]});
    // a cowbell, off somebody's race
    C.move(C.hook||[0,C.yt-.2,C.g.zw1],null,(n,q)=>{q.a=n.lx;q.b=n.lz;return n.lx*3.1+n.lz*1.7},(L,k,q)=>L.makeRotationFromEuler(new T.Euler(-(q.b||0),0,q.a||0)),()=>{C.rod(c.band,[[0,.012,0],[0,-.050,0]],.0030,4);C.add(c.brass,put(cyl(.026,.050,4,.016),0,0,0,0,PI/4),0,-.080,0);C.box(c.brass,.006,.012,.004,0,-.052,0,.001);C.add(c.iron,blob(.0065,0),0,-.108,0)},{eps:.004});
    // behind the seats: a bottle for a fire, and the trail rope
    C.extinguisher(-.02,f+.01,d.back+.115);C.fine(()=>{const z=d.back+.130;for(let i=0;i<4;i++)C.add(c.yellow_,raw(new T.TorusGeometry(.105-.006*(i%2),.011,5,16)).rotateX(PI/2),.40*s+(i%2)*.008,f+.020+.021*i,z);C.box(C.m.red,.200,.150,.130,-.42*s,f+.080,z,.030);C.box(C.m.white,.074,.022,.003,-.42*s,f+.085,z+.0655,.0005);C.box(C.m.white,.022,.074,.003,-.42*s,f+.085,z+.0655,.0005)})}}
});
}
