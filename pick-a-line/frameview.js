/* The frame, drawn the way each kind is really made. bolts.js says where the rails run (rx, rs, ry) and hangs everything off them. This is what they look like.
   V: the truck being drawn */
"use strict";
// how tall it's drawn, and how far that lifts its middle so the bottom of it stays above the skid plate
const railOf=V=>{const d=Frame.of(V.o),h=d.kind==='uni'?.070:d.kind==='tube'?.050:Math.min(.205,d.deep*IN);return{d,h,up:Math.max(0,h/2-.062)}};
const frameLook=V=>{const{K,P,zf,zl,W,rx:x,ry}=V,{d,h,up}=railOf(V),m={...V.m,frame:V.m.rail??=weather(std('#3b3d3f',.72),{low:P.rock-.12,high:P.rock+.3,hold:1,fade:.3})},w=.065,Z=V.rs,a=Z[0],b=Z[Z.length-1],mid=(zf+zl)/2,at=z=>ry(clamp(z,b,a))+up;
  // a long plate that follows the rail: t thick, off out from the middle of the truck, k of its height, between z0 and z1
  const face=(mt,t,off,k=1,z0=a,z1=b)=>{const L=[z0,...Z.filter(z=>z<z0-.01&&z>z1+.01),z1].map(z=>[z,at(z)]),o=[...L.map(([z,y])=>[z,y+h*k/2]),...L.slice().reverse().map(([z,y])=>[z,y-h*k/2])];for(const s of[1,-1])K.add(mt,panel(o,t,Math.min(.007,t*.3)),s*off,0,0)};
  // and a strip laid along it, dy up from the middle
  const lip=(mt,off,wide,t,dy)=>{for(const s of[1,-1])for(let i=1;i<Z.length;i++)K.add(mt,bar([s*off,at(Z[i-1])+dy,Z[i-1]],[s*off,at(Z[i])+dy,Z[i]],wide,t))};
  // where the body sits down on it
  const pucks=()=>{if(V.o.body.style==='bare')return;for(const s of[1,-1])for(const z of[zf-.72,mid-.1,zl+.44]){if(z>a||z<b||P.axles.some(q=>Math.abs(q.z-z)<.30))continue;const y=at(z)-up,X=x+w/2+.034;K.add(m.frame,chunk(.075,.012,.10,.004),s*(X-.004),y-.006,z);K.add(m.black,cyl(.030,.030,10),s*X,y+.015,z);K.add(m.steel,cyl(.012,.012,6),s*X,y-.018,z)}};

  if(d.kind==='chan'||d.kind==='big'){const t=clamp(d.wall*IN*1.6,.007,.014);face(m.frame,t,x+w/2-t/2);lip(m.frame,x,w,t,h/2-t/2);lip(m.frame,x,w,t,-h/2+t/2);if(d.cross==='x')for(const s of[1,-1])K.add(m.frame,bar([s*(x-.01),at(zf-.62)-h*.24+s*.012,zf-.62],[-s*(x-.01),at(zl+.66)-h*.24+s*.012,zl+.66],.055,.022));pucks()}
  else if(d.kind==='box'){face(m.frame,w,x);lip(m.steel,x-w/2-.001,.004,.007,h*.30);/* the seam where the plate went on */if(d.cross==='x')for(const s of[1,-1])K.add(m.frame,pipe([[s*(x-w/2),at(zf-.62)-up-.004*s,zf-.62],[-s*(x-w/2),at(zl+.66)-up-.004*s,zl+.66]],.022,8));pucks()}
  else if(d.kind==='tube'){const r=d.deep*IN*.56,line=(...p)=>K.add(m.frame,pipe(p,r,9)),own=V.o.body.style==='buggy',top=Math.min(P.hood-.13,at(zf)+.44),rear=at(zl)+.40;
    for(const s of[1,-1]){line(...Z.map(z=>[s*x,at(z),z]));
      // rockers out by the body, and outriggers to them
      const r_=P.R+.07,z0=zf-Math.max(.52,r_-.05),z1=Math.max(zl+Math.max(.50,r_-.05),b+.2),X=W-.075,lo=P.belly+.085;if(z0-z1>.5&&X>x+.12){line([s*x,at(z0+.12),z0+.12],[s*X,lo+.01,z0-.05],[s*X,lo+.01,z1+.05],[s*x,at(z1-.12),z1-.12]);const n=Math.max(1,Math.round((z0-z1)/.7));for(let i=1;i<n;i++){const z=lerp(z0,z1,i/n);line([s*x,at(z),z],[s*X,lo+.01,z])}}
      if(!own){const f=Math.min(a-.02,zf+.40);if(top>at(zf)+.16)line([s*x,at(f),f],[s*x*.97,top-.06,Math.min(f-.03,zf+.31)],[s*x*.97,top,zf+.05],[s*x*.97,top,zf-.38],[s*x,at(zf-.72),zf-.72]);const e=Math.max(b+.02,zl-.42);line([s*x,at(zl+.42),zl+.42],[s*x*1.02,rear,zl+.13],[s*x*1.02,rear,zl-.13],[s*x,at(e),e])}
      // a gusset where the big ones meet
      for(const z of[zf-.50,zl+.54])K.add(m.steel,panel([[z-.055,at(z)+.004],[z+.055,at(z)+.004],[z,at(z)+.075]],.006,.001),s*x,0,0)}
    if(!own){if(top>at(zf)+.16){line([-x*.97,top,zf-.38],[x*.97,top,zf-.38]);line([-x*.97,top-.06,Math.min(a-.05,zf+.31)],[x*.97,top-.06,Math.min(a-.05,zf+.31)])}for(const z of[.13,-.13])line([-x*1.02,rear,zl+z],[x*1.02,rear,zl+z])}
    // corner to corner across the floor of it
    const S=[a-.10,zf-.46,mid,zl+.52,b+.10].filter((z,i,l)=>z<=a&&z>=b&&(!i||l[i-1]-z>.2));for(let i=1;i<S.length;i++){const s=i%2?1:-1;line([s*x,at(S[i-1])-.01,S[i-1]],[-s*x,at(S[i])-.01,S[i]])}}
  else{// folded up out of the floor: a hat down each side and a pinch weld along the bottom of each door
    face(m.frame,.072,x);lip(m.frame,x,.105,.006,h/2);for(const s of[1,-1]){const z0=zf-.55,z1=Math.max(b,zl+.50);if(z0-z1>.1)K.add(m.frame,chunk(.010,.034,z0-z1,.003),s*(W-(V.weld_||.055)),P.rock-.030,(z0+z1)/2)}
    if(d.plate!=='none'){const z0=Math.min(a-.02,zf+.36),z1=Math.max(b+.02,zl-.30);for(const q of[1,-1])face(m.steel,.008,x+q*.040,.94,z0,z1);for(const s of[1,-1])for(let i=0;i<11;i++){const z=lerp(z0-.06,z1+.06,i/10);K.add(m.brass,put(cyl(.011,.004,8),0,0,0,0,0,PI/2),s*(x+.0455),at(z),z)}}
    if(d.plate==='cage')for(const s of[1,-1])for(const z of[zf-.70,mid-.12,zl+.50]){if(z<b||z>a)continue;K.add(m.steel,chunk(.12,.010,.12,.003),s*(W-.17),P.rock+.078,z);K.add(m.frame,pipe([[s*(x+.02),at(z),z],[s*(W-.17),P.rock+.08,z],[s*(W-.17),P.rock+.30,z]],.022,8))}}};
/* Whatever's bolted to the frame goes with it when it twists. Gives back the same truck, except that asking where a spot on the frame is takes the twist into account */
const limber=(sim,give)=>{const ch=sim.ch,t=[0,0,0],at=(p,o)=>{const g=give.value;if(!g.x)return ch.at(p,o);const q=g.x*(p[2]-g.y),c=Math.cos(q),s=Math.sin(q),y=p[1]-g.z;t[0]=p[0]*c-y*s;t[1]=p[0]*s+y*c+g.z;t[2]=p[2];return ch.at(t,o)};return Object.create(sim,{ch:{value:Object.create(ch,{at:{value:at}})}})};
/* one crossmember. y: how high its middle goes. h: how tall whoever asked for it wanted it */
const crossLook=(V,y,z,h)=>{const{K,rx:x}=V,{d,h:H,up}=railOf(V),m=V.m,F=m.rail||m.frame,w=.065;
  /* a driveshaft that would go through it gets a hoop to go through instead. The rest of it is cut in two and welded to that. sides: the pieces, by how far over they start and stop */
  const yc=y+(d.kind==='tube'||d.kind==='big'?up:0),D=V.shaftAt(z),thru=D&&Math.abs(D[1]-yc)<.093,sides=e=>thru?[[-e,D[0]-.082],[D[0]+.082,e]]:[[-e,e]],round=(r,e,Y=y)=>{for(const[a,b]of sides(e))K.add(F,put(cyl(r,b-a,12),0,0,0,0,0,PI/2),(a+b)/2,Y,z)};
  if(thru){const n=12,o=D[1]+.008,r=.074;K.add(F,pipe(Array.from({length:n+1},(_,i)=>{const t=i/n*TAU;return[D[0]+Math.cos(t)*(r+.004),o+Math.sin(t)*r,z]}),.012,6));for(const s of[1,-1])K.add(F,chunk(.026,Math.max(.05,Math.abs(yc-o)+.05),.05,.004),D[0]+s*.088,(yc+o)/2,z)}
  if(d.kind==='tube'||d.kind==='box'){const r=d.kind==='tube'?d.deep*IN*.56:.029;round(r,x-(d.kind==='box'?w/2:0),y+(d.kind==='tube'?up:0));if(d.kind==='box')for(const s of[1,-1])K.add(m.steel,put(cyl(r+.007,.010,12),0,0,0,0,0,PI/2),s*(x-w/2-.004),y,z);return}
  if(d.kind==='uni'){for(const[a,b]of sides(x))K.add(F,chunk(b-a,Math.min(h,.055),.085,.012),(a+b)/2,y,z);return}
  // a channel on its side, with a gusset top and bottom and four rivets through the rail at each end
  const big=d.kind==='big',q=big?H*.32:.028,E_=x-w*.2;y+=big?up:0;for(const[a,b]of sides(E_))K.add(F,chunk(b-a,q*2,.011,.003),(a+b)/2,y,z-.02);for(const e of[1,-1]){for(const[a,b]of sides(E_))K.add(F,chunk(b-a,.010,big?.075:.052,.003),(a+b)/2,y+e*q,z+.004);for(const s of[1,-1])K.add(F,chunk(.12,.007,.19,.002),s*(x-.055),y+e*(q+.008),z)}
  // where the rail climbs over an axle, the crossmember can hang half below it. A rivet only goes where there's rail to go through
  for(let i=0;i<4;i++){const a=y+(i%2?1:-1)*q*.8,b=z+(i<2?-1:1)*.032;if(Math.abs(a-V.ry(clamp(b,V.rz[0],V.rz[1]))-up)<H/2-.014)for(const s of[1,-1])K.add(m.steel,put(cyl(big?.010:.0075,.010,6),0,0,0,0,0,PI/2),s*(x+w/2+.002),a,b)}};
