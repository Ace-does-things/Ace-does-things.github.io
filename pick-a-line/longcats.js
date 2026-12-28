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
// four corners with some thickness. t: how thick, and which way it goes from there
const slab_=(a,b,c,d,t)=>cutOut([a,b,c,d],t);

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
    for(const x of[-.52,-.26,.26,.52])K.add(cap,chunk(.036,.010,F-.42-B-.10,.004),x,up(x/x1)+.001,(F-.42+B+.10)/2);K.add(cap,cyl(.120,.020,14,.105),0,up(0)+.006,zc-.16);K.add(m.trim,cyl(.072,.070,12),0,up(0)+.041,zc-.16);K.add(cap,wheelOf([[.001,.078],[.060,.072],[.112,.052],[.122,.034],[.114,.032]],14),0,up(0),zc-.16);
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
    this.fit({nose:[P.rock-.178,this.zN],grille:[g0-.05,g1+.04,F+.03],gw:.52,roof:[yt,F-.34,B+.10,x1],tail:[yd-.10,T_-.02],belt:yb,sill:y0,door:[yf+.195,(zd1+zd0)/2],doorW:.62,doorX:x0+.016,post:[-x0-.09,yd-.02,B-.085]});if(this.has('light bar'))this.bar50(0,yt+.085,F-.36,x1*1.5,yt-.014)},
  jointed(){this.sx=.5;this.floor(.8,-1.4,-.1,.8,this.m.dark,0)},
  jointedRear(){this.floor(1.4,-1.6,-.25,.8,this.m.dark,0)},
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
