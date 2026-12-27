/* The frame, drawn the way each kind is really made. You see it with the body ghosted, from underneath, and on a truck that hasn't got a body yet.
   V: the truck being drawn. y, x: how high the rails run and how far out, in metres */
"use strict";
const frameLook=(V,y,x)=>{const{K,P,zN,zT,zf,zl,W}=V,m={...V.m,frame:V.m.rail??=weather(std('#3b3d3f',.72),{low:P.rock-.12,high:P.rock+.3,hold:1,fade:.3})},d=Frame.of(V.o),many=P.axles.length>2,h=d.kind==='uni'?.066:d.kind==='tube'?.05:d.deep*IN,low=P.belly+.03,yc=low+h/2,mid=(zf+zl)/2,wide=(FRAMES[d.kind].wide||2)*IN;
  // over the axles and back down between them
  const all=[[zf+.42,.035],[zf+.24,.075],[zf-.24,.075],[zf-.46,0],[zl+.56,0],[zl+.32,.10],[zl-.28,.10],[zl-.46,.05]],a=zN-.06,b=zT+.07,A=[[a,many?0:.035],...(many?[]:all.filter(([z],i)=>z<a-.05&&z>b+.05&&(i<4||z<zf-.5))),[b,many?0:.05]],up=z=>{for(let i=1;i<A.length;i++)if(z>=A[i][0]){const[p,q]=[A[i-1],A[i]];return q[1]+(p[1]-q[1])*clamp((z-q[0])/(p[0]-q[0]||1),0,1)}return A.at(-1)[1]};
  const face=(mt,t,off,k=1,dy=0,z0=1e9,z1=-1e9)=>{const L=A.filter(p=>p[0]<z0&&p[0]>z1);if(z0<1e9)L.unshift([z0,up(z0)]);if(z1>-1e9)L.push([z1,up(z1)]);const o=[...L.map(([z,u])=>[z,yc+dy+u+h*k/2]),...L.slice().reverse().map(([z,u])=>[z,yc+dy+u-h*k/2])];for(const s of[1,-1])K.add(mt,panel(o,t,Math.min(.007,t*.3)),s*off,0,0)};
  const lip=(mt,off,w,t,dy)=>{for(const s of[1,-1])for(let i=1;i<A.length;i++){const[p,q]=[A[i-1],A[i]];K.add(mt,bar([s*off,yc+p[1]+dy,p[0]],[s*off,yc+q[1]+dy,q[0]],w,t))}};
  const spots=d.cross==='few'?[a-.14,mid,b+.09]:[a-.14,zf-.55,mid,zl+.55,b+.09],bolts=(z,r=.0075,n=4)=>{for(const s of[1,-1])for(let i=0;i<n;i++)K.add(m.steel,put(cyl(r,.009,6),0,0,0,0,0,PI/2),s*(x+.004),yc+up(z)+(i%2?1:-1)*h*.24,z+(i<2?-1:1)*.028)};
  // where the body sits down on it
  const pucks=()=>{if(V.bare)return;for(const s of[1,-1])for(const z of[zf-.72,mid-.1,zl+.40]){if(z>a||z<b)continue;const q=yc+up(z)+h*.28;K.add(m.frame,chunk(.075,.012,.10,.004),s*(x+wide*.5+.03),q,z);K.add(m.black,put(cyl(.030,.034,10),0,0,0),s*(x+wide*.5+.036),q+.022,z);K.add(m.steel,put(cyl(.012,.012,6),0,0,0),s*(x+wide*.5+.036),q-.012,z)}};

  if(d.kind==='chan'||d.kind==='big'){const t=Math.max(.009,d.wall*IN*1.5),big=d.kind==='big';face(m.frame,t,x);lip(m.frame,x-wide/2,wide,t,h/2-t/2);lip(m.frame,x-wide/2,wide,t,-h/2+t/2);
    for(const z of spots){const u=yc+up(z);K.add(m.frame,chunk(2*x-t,big?h*.62:.052,.012,.003),0,u,z);for(const q of[1,-1])K.add(m.frame,chunk(2*x-t,.010,big?.075:.052,.003),0,u+q*(big?h*.31:.026),z+.024);for(const s of[1,-1])for(const q of[1,-1])K.add(m.frame,panel([[z-.10,u+q*h*.42],[z+.12,u+q*h*.42],[z+.12,u+q*h*.36],[z-.10,u+q*h*.36]],wide*1.7,.002),s*(x-wide*.95),0,0);bolts(z,big?.011:.0075)}
    if(d.cross==='x')for(const s of[1,-1])K.add(m.frame,bar([s*(x-wide*.5),yc-h*.24+(s>0?.012:-.012),zf-.62],[-s*(x-wide*.5),yc-h*.24+(s>0?.012:-.012),zl+.66],.055,.022));pucks()}
  else if(d.kind==='box'){face(m.frame,wide,x-wide/2+.006);
    // the seam where the plate went on, down the middle of the inside face
    lip(m.steel,x-wide+.004,.004,.007,h*.30);for(const z of spots){const u=yc+up(z);K.add(m.frame,put(cyl(.029,2*x-wide*1.6,12),0,0,0,0,0,PI/2),0,u,z);for(const s of[1,-1])K.add(m.steel,put(cyl(.036,.010,12),0,0,0,0,0,PI/2),s*(x-wide-.002),u,z)}
    if(d.cross==='x')for(const s of[1,-1])K.add(m.frame,pipe([[s*(x-wide),yc-.004*s,zf-.62],[-s*(x-wide),yc-.004*s,zl+.66]],.022,8));pucks()}
  else if(d.kind==='tube'){const r=d.deep*IN*.56,o=[],line=(...p)=>K.add(m.frame,pipe(p,r,9)),t=yc+.02;
    for(const s of[1,-1]){line(...A.map(([z,u])=>[s*x,t+u,z]));
      // rockers out by the body, and outriggers to them
      const z0=zf-.52,z1=Math.max(zl+.50,b+.2),X=W-.075;if(z0-z1>.5&&X>x+.12){line([s*x,t,z0+.16],[s*X,t+.02,z0-.05],[s*X,t+.02,z1+.05],[s*x,t+.01,z1-.16]);const n=Math.max(1,Math.round((z0-z1)/.7));for(let i=1;i<n;i++){const z=lerp(z0,z1,i/n);line([s*x,t,z],[s*X,t+.02,z])}}
      if(V.o.body.style!=='buggy'){const top=Math.min(P.hood-.12,t+.47);line([s*x,t+up(zf+.40),zf+.40],[s*x*.97,top-.06,zf+.31],[s*x*.97,top,zf+.05],[s*x*.97,top,zf-.38],[s*x,t,zf-.72]);line([s*x,t+up(zl+.42),zl+.42],[s*x*1.02,top-.03,zl+.13],[s*x*1.02,top-.03,zl-.13],[s*x,t+up(zl-.42),Math.max(b,zl-.42)])}}
    if(V.o.body.style!=='buggy'){const top=Math.min(P.hood-.12,t+.47);line([-x*.97,top,zf-.38],[x*.97,top,zf-.38]);for(const z of[.13,-.13])line([-x*1.02,top-.03,zl+z],[x*1.02,top-.03,zl+z]);line([-x*.97,top-.06,zf+.31],[x*.97,top-.06,zf+.31])}
    const S=[a-.02,zf+.40,zf-.46,mid+.02,zl+.52,Math.max(b+.02,zl-.42)].filter((z,i,l)=>z<=a&&z>=b&&(!i||l[i-1]-z>.12));for(const z of S)line([-x,t+up(z),z],[x,t+up(z),z]);for(let i=1;i<S.length;i++){const s=i%2?1:-1;if(S[i-1]-S[i]>.3)line([s*x,t+up(S[i-1]),S[i-1]],[-s*x,t+up(S[i]),S[i]])}
    // a gusset where the big ones meet
    for(const s of[1,-1])for(const z of[zf-.50,zl+.54])K.add(m.steel,panel([[z-.055,t+up(z)+.004],[z+.055,t+up(z)+.004],[z,t+up(z)+.075]],.006,.001),s*x,0,0)}
  else{// folded up out of the floor: a hat down each side, a pinch weld along the bottom of each door, and one crossmember that comes off with bolts
    face(m.frame,.078,x-.02);lip(m.frame,x-.02,.115,.006,h/2);for(const s of[1,-1]){const z0=zf-.55,z1=Math.max(b,zl+.45);if(z0>z1)K.add(m.frame,chunk(.010,.034,z0-z1,.003),s*(W-.055),P.rock-.012,(z0+z1)/2)}
    const z=mid-.06;K.add(m.frame,chunk(2*x+.05,.036,.17,.010),0,yc+up(z)-h*.55,z);for(const s of[1,-1])for(const q of[1,-1])K.add(m.steel,put(cyl(.010,.012,6),0,0,0),s*(x-.02),yc+up(z)-h*.55-.022,z+q*.055);K.add(m.frame,chunk(2*x,.05,.06,.01),0,yc+up(a-.14),a-.14);K.add(m.frame,chunk(2*x,.05,.06,.01),0,yc+up(b+.09),b+.09);
    if(d.plate!=='none'){const z0=Math.min(a-.02,zf+.36),z1=Math.max(b+.02,zl-.30);face(m.steel,.008,x+.024,.92,0,z0,z1);face(m.steel,.008,x-.064,.92,0,z0,z1);for(const s of[1,-1])for(let i=0;i<9;i++){const q=lerp(z0-.06,z1+.06,i/8);K.add(m.brass,put(cyl(.011,.004,8),0,0,0,0,0,PI/2),s*(x+.0295),yc+up(q),q)}}
    if(d.plate==='cage'){const top=P.rock+.30;for(const s of[1,-1])for(const q of[zf-.70,mid-.12,zl+.28]){if(q<b)continue;K.add(m.steel,chunk(.12,.010,.12,.003),s*(W-.17),P.rock+.075,q);K.add(m.frame,pipe([[s*(x+.02),yc+up(q),q],[s*(W-.17),P.rock+.08,q],[s*(W-.17),top,q]],.022,8))}}}
};
