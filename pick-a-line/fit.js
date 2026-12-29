/* Everything else you can hang on a rig, and the ways to finish one: wheels, paint, stripes, beds, lights, racks, armor.
   Each body says where its corners are (this.fit), and the same part lands in the right place on all of them. Builds on RigView. */
"use strict";
/* stripes, two-tone and rust are painted on by the shader, so they wrap any body and follow its dents.
   st: which kind, then where it starts and stops. rustK: how far gone it is */
const LIVERY=`uniform vec4 st0;uniform vec3 stA,stB;uniform float rustK;
vec3 livery(vec3 c,float fd,vec3 p,float a){if(fd<.6)return c;vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));float s=0.;vec3 q=stA;
if(st0.x>.5){if(st0.x<1.5){float e=fwidth(p.y);s=smoothstep(st0.y-e,st0.y+e,p.y)*(1.-smoothstep(st0.z-e,st0.z+e,p.y))*step(.5,n.x);}
else if(st0.x<2.5){float u=(p.y-st0.y)/(st0.z-st0.y)*3.,e=fwidth(u),f=fract(u);if(u>0.&&u<3.){s=smoothstep(.2-e,.2+e,f)*(1.-smoothstep(1.-e,1.,f))*step(.5,n.x);q=u<1.?stB:u<2.?mix(stA,stB,.5):stA;}}
else if(st0.x<3.5){float x=abs(p.x),e=fwidth(x);s=smoothstep(st0.y-e,st0.y+e,x)*(1.-smoothstep(st0.z-e,st0.z+e,x))*step(.5,n.y);}
else{float e=fwidth(p.y);s=1.-smoothstep(st0.y-e,st0.y+e,p.y);}
c=mix(c,q,s);}
if(rustK>.01){float r=.55*g3(p*vec3(3.1,4.3,2.3)+31.)+.30*g3(p*9.+5.)+.15*g3(p*23.),low=1.-smoothstep(st0.w-.25,st0.w+.55,p.y),k=smoothstep(1.02-.62*rustK-.20*low*rustK,1.12-.62*rustK,r+.10*n.y);vec3 o=mix(vec3(.125,.058,.036),vec3(.235,.118,.072),g3(p*14.));
c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*.9+.05,.35*rustK*smoothstep(.25,.7,a));c=mix(c,o,k*.93);}
return c;}
`;
Object.assign(RigView.prototype,{
  // where each kind of stripe sits on this body, and what color. belt: the line under the windows. sill: the bottom of the doors
  livery(q){const b=this.o.body,U=this.U,S=U.st0.value,A=U.stA.value,B=U.stB.value,h=q.belt-q.sill;A.set(b.stripe||b.accent);B.set(b.accent);if(b.stripes&&b.stripe===b.accent||!b.stripe)B.set(shadeHex(b.accent,.62));const k={band:1,triple:2,hood:3,two:4}[b.stripes]||0;
    if(k===1)S.set(1,q.belt-.155,q.belt-.045,q.sill);else if(k===2)S.set(2,q.belt-.190,q.belt-.030,q.sill);else if(k===3)S.set(3,this.W*.14,this.W*.42,q.sill);else if(k===4)S.set(4,q.sill+h*.40,0,q.sill);else S.set(0,0,0,q.sill);U.rustK.value=b.patina||0},

  /* hang everything on. nose: [y,z] of the front bumper. grille: [low, high, z]. roof: [y, front z, back z, half width]. tail: [y,z]. door: [y,z]. post: [x,y,z] somewhere to clamp a pole. bed: floor of the bed if it has one */
  fit(q){const{K,m,W,P}=this,has=k=>this.has(k),[ny,nz]=q.nose,[ry,r0,r1,rx]=q.roof,[ty,tz]=q.tail,o=this.o,up=this.has('rack')?.13:.03;this.livery(q);
    if(has('skid plate')){const x=Math.min(.4,W*.52),z0=this.zl+.45,z1=this.zf-.30;K.add(m.plate,chunk(x*2.1,.016,z1-z0,.004),0,P.belly-.004,(z0+z1)/2);K.add(m.plate,put(chunk(x*2.1,.016,.42,.004),0,0,0,-.38),0,P.belly+.07,z1+.19);for(const s of[1,-1])for(let i=0;i<5;i++)K.add(m.iron,put(cyl(.016,.012,6),0,0,0),s*x*.92,P.belly-.014,lerp(z0+.08,z1-.05,i/4))}
    if(has('grille guard')){const[g0,g1,gz]=q.grille,z=Math.max(gz+.07,nz-.02),w=q.gw||W*.72;K.add(m.trim,pipe([[-w,ny+.02,z-.05],[-w,g0+.06,z+.02],[-w*.97,g1+.02,z],[-w*.8,g1+.09,z-.02],[w*.8,g1+.09,z-.02],[w*.97,g1+.02,z],[w,g0+.06,z+.02],[w,ny+.02,z-.05]],.028,7));for(const u of[-.34,.34])K.add(m.trim,pipe([[u*w,ny+.03,z],[u*w,g1+.09,z-.015]],.026,7));for(const k of[.34,.7])K.add(m.trim,pipe([[-w,lerp(g0,g1,k),z+.015],[w,lerp(g0,g1,k),z+.015]],.02,6));for(const s of[1,-1])K.add(m.trim,pipe([[s*w,lerp(g0,g1,.86),z],[s*W*.97,lerp(g0,g1,.80),z-.10],[s*W*.97,lerp(g0,g1,.18),z-.10],[s*w,lerp(g0,g1,.12),z]],.022,6))}
    if(has('fog lights'))for(const s of[1,-1]){this.lampAt(s*W*.42,ny+.12,nz+.07,.062,m.led,.07);K.add(m.iron,chunk(.03,.06,.03,.006),s*W*.42,ny+.05,nz+.05)}
    if(has('roof lights')){const y=ry+up+.10,z=r0+.05;K.add(m.trim,pipe([[-rx*.92,ry-.0,z-.02],[-rx*.86,y-.06,z-.03],[rx*.86,y-.06,z-.03],[rx*.92,ry-.0,z-.02]],.02,6));for(const u of[-.68,-.24,.24,.68]){this.lampAt(u*rx,y+.045,z,.092,m.led,.085);K.add(m.steel,put(raw(new T.TorusGeometry(.094,.007,5,18)),0,0,0),u*rx,y+.045,z+.045)}}
    if(has('rock lights')){const x=Math.min(.4,W*.52)+.04;for(const s of[1,-1])for(const z of[this.zf-.55,this.zl+.55])K.add(m.neon??=weather(std('#e8e2d2',.4,{emissive:o.body.accent,emissiveIntensity:.25}),{hold:0}),chunk(.06,.02,.11,.006),s*x,P.belly+.03,z);if(m.neon)m.neon.userData.lit=2}
    if(has('jerry can')){const c=weather(std('#8f3f33',.7),{low:this.yr,high:this.yr+.5,hold:.8,fade:.3}),y=ty+.36,z=q.bed!=null&&this.o.body.style!=='suv'?tz+.02:tz-.13;K.add(m.trim,chunk(W*1.02,.04,.2,.01),-W*.12,ty+.09,z);for(const x of[-W*.5,-W*.5+.21]){K.add(c,chunk(.17,.46,.33,.03),x,y,z);K.add(c,chunk(.03,.05,.2,.01),x,y+.25,z);K.add(m.black,chunk(.05,.05,.05,.01),x,y+.25,z-.12);K.add(m.trim,chunk(.185,.02,.345,.004),x,y+.05,z)}}
    if(has('onboard air')){const y=P.belly+.18,x=Math.min(W-.13,.62),z=(this.zf+this.zl)/2-.1;K.add(m.steel,put(cyl(.075,.5,10),0,0,0,PI/2),x,y,z);K.add(m.steel,put(blob(.074,1),0,0,0),x,y,z+.25);K.add(m.steel,put(blob(.074,1),0,0,0),x,y,z-.25);K.add(m.brass,chunk(.03,.05,.03,.006),x,y+.09,z+.1)}
    if(has('roof tent')){const y=ry+(this.has('rack')?.13:.06),l=Math.min(1.35,Math.max(.95,r0-r1-.1)),z=(r0+r1)/2-(r0-r1-l)*.0;K.add(m.black,chunk(rx*1.72,.05,l,.015),0,y+.03,z);K.add(m.canvas,sheet([[0,.06],[.06,.24],[.5,.29],[.94,.24],[1,.06]].map(([u,h])=>[-1,-.95,0,.95,1].map((x,i)=>[x*rx*.86,y+(i%4?h:.06),z+l/2-u*l]))));for(const u of[-.55,.55])K.add(m.trim,chunk(.035,.012,l*.98,.003),u*rx,y+.295,z)}
    if(has('basket')){const y=P.belly+.20,z=this.zT-.30,w=W*1.36;K.add(m.trim,chunk(.06,.06,.34,.01),0,y-.03,this.zT-.05);for(const h of[0,.12])K.add(m.trim,pipe([[-w/2,y+h,z-.22],[w/2,y+h,z-.22],[w/2,y+h,z+.22],[-w/2,y+h,z+.22],[-w/2,y+h,z-.22]],.017,5));for(let i=0;i<9;i++)K.add(m.trim,chunk(.022,.012,.44,.003),lerp(-w/2+.06,w/2-.06,i/8),y,z);for(const x of[-1,-.33,.33,1])for(const s of[1,-1])K.add(m.trim,cyl(.012,.12,5),x*w/2,y+.06,z+s*.22);K.add(m.canvas,chunk(w*.42,.2,.34,.05),-w*.2,y+.12,z);K.add(m.black,chunk(w*.3,.16,.3,.03),w*.24,y+.10,z)}
    if(has('stack')){const[x,y,z]=q.post,h=ry+.42-y;K.add(m.steel,cyl(.052,h,10),x,y+h/2,z);K.add(m.steel,put(cyl(.052,.12,10),0,0,0,.6),x,ry+.46,z-.03);for(let i=0;i<7;i++)K.add(m.black,chunk(.08,.012,.09,.003),x,lerp(y+.25,ry-.02,i/6),z);K.add(m.trim,cyl(.066,h*.5,8,.066),x,(y+ry)/2+.1,z)}
    if(has('whip')){const g=this.whip=new T.Group(),k=new Kit(0,2),x=-W*.86,h=1.75;k.add(m.black,cyl(.007,h,5,.004),0,h/2,0);k.add(m.black,cyl(.02,.09,6),0,.04,0);k.add(m.flag??=weather(std('#d9632f',.8),{hold:.2,fade:.2}),sheet([[[0,h-.02,0],[-.0,h-.05,-.16],[-.0,h-.09,-.30]],[[0,h-.24,0],[-.0,h-.21,-.16],[-.0,h-.15,-.30]]]));k.fuse(g,this.fused,false);g.position.set(...(q.whip||[x,q.belt+.01,tz+.14]));this.body.add(g);this.sway=[0,0,0,0]}
    if(o.body.door&&q.door)for(const s of[1,-1])this.sign(o.body.door,s*(q.doorX??W+.012),q.door[0],q.door[1],s*PI/2,Math.min(.17,(q.doorW||.9)*.9/(o.body.door.length*.52)),{color:q.ink||(lum(o.body.color)>.42?'#2a2c2d':'#ece4d4'),font:'750 condensed 74px Saira, Overpass, sans-serif'})},

  /* flat decks, and shells over a bed. zB: just behind the cab. zT: the back edge. yl: the stock floor. yb: the top of the sides */
  deck(zB,zT,yl,yb,x1,yt){const{K,m,W,o}=this,k=o.body.back,y=Math.max(yl+.06,this.yA+this.R+.10),l=zB-zT,z=(zB+zT)/2,w=W*1.98;
    for(const s of[1,-1])K.add(m.frame,chunk(.07,Math.max(.05,y-yl+.08),l*.96,.01),s*.36,(y+yl)/2-.05,z);for(const u of[.12,.5,.88])K.add(m.frame,chunk(w*.9,.05,.07,.01),0,y-.05,lerp(zT,zB,u));
    const n=9;for(let i=0;i<n;i++)K.add(m.wood,chunk(w/n*.955,.045,l,.006),lerp(-w/2+w/n/2,w/2-w/n/2,i/(n-1)),y,z);for(const s of[1,-1]){K.add(m.trim,chunk(.045,.10,l+.02,.012),s*(w/2+.01),y-.01,z);for(let i=0;i<4;i++)K.add(m.iron,chunk(.02,.085,.07,.006),s*(w/2+.04),y-.01,lerp(zT+.18,zB-.18,i/3));K.add(m.tail,chunk(.12,.06,.03,.008),s*W*.82,y-.09,zT-.02)}K.add(m.trim,chunk(w+.06,.12,.045,.012),0,y-.02,zT);
    // a headache rack, so nothing comes through the back window
    for(const s of[1,-1])K.add(m.trim,pipe([[s*W*.9,y,zB-.06],[s*W*.9,yt-.12,zB-.06],[s*W*.78,yt-.02,zB-.06],[0,yt-.01,zB-.06]],.028,7));for(let i=0;i<6;i++)K.add(m.trim,chunk(.022,yt-yb-.12,.02,.004),lerp(-W*.62,W*.62,i/5),(yt+yb)/2-.03,zB-.06);K.add(m.trim,pipe([[-W*.9,yb+.05,zB-.06],[W*.9,yb+.05,zB-.06]],.022,6));
    if(k==='tray')for(const s of[1,-1]){for(let i=0;i<4;i++)K.add(m.trim,chunk(.05,.5,.05,.008),s*(w/2-.02),y+.25,lerp(zT+.1,zB-.16,i/3));for(const h of[.12,.27,.42])K.add(m.wood,chunk(.026,.105,l*.96,.005),s*(w/2-.055),y+h,z-.02)}if(k==='tray'){for(const h of[.12,.27,.42])K.add(m.wood,chunk(w*.94,.105,.026,.005),0,y+h,zT+.05)}return y},
  shell(zB,zT,yb,x0,x1,yt){const{K,m}=this,t=yt-.035,z0=zT+.03,z1=zB-.01,a=[[-1.0,0],[-.985,.5],[-.93,.9],[-.8,1],[0,1.03],[.8,1],[.93,.9],[.985,.5],[1.0,0]].map(([u,v])=>[u*lerp(x0,x1,v*.7),lerp(yb,t,v)]);K.add(m.paint,sheet([[z1,0],[z1-.02,.02],[z0+.10,.02],[z0,0]].map(([z,d])=>a.map(([x,y])=>[x*(1-d*.3),y-d,z]))));
    for(const s of[1,-1]){const x=u=>s*lerp(x0,x1,u*.7)*1.006;this.glass([[x(.2),lerp(yb,t,.24),z1-.10],[x(.2),lerp(yb,t,.24),z0+.16],[x(.78),lerp(yb,t,.80),z0+.18],[x(.78),lerp(yb,t,.80),z1-.10]],true);K.add(m.trim,bar([x(.02),yb+.02,z1],[x(.02),yb+.02,z0],.03,.03))}this.glass([[-x0*.86,yb+.06,z0-.012],[x0*.86,yb+.06,z0-.012],[x1*.8,t-.09,z0+.0],[-x1*.8,t-.09,z0+.0]],true);K.add(m.trim,chunk(x0*1.9,.04,.03,.008),0,yb+.03,z0-.01)},

  /* wheels. The barrel's the same, the face is what you picked */
  spokes(K,lx,R,M,f=0){const st=this.o.wheels?.style||'steel',m=this.m,face=lx*.56-f,turn=g=>{g.rotateZ(-PI/2);return g},arm=(a,w,t,r0,r1,x0,x1,M_=M)=>{const g=put(chunk(t,r1-r0,w,Math.min(.012,w*.3)),0,(r0+r1)/2,0,0,0,(x1-x0)/(r1-r0));g.applyMatrix4(new T.Matrix4().makeRotationX(a));g.translate((x0+x1)/2-f*.85,0,0);K.add(M_,g)};
    if(st==='five')for(let i=0;i<5;i++)arm(i/5*TAU,R*.34,.045,R*.16,R*.86,lx*.36,lx*.74);
    else if(st==='wagon')for(let i=0;i<8;i++)arm(i/8*TAU,R*.20,.03,R*.18,R*.88,lx*.30,lx*.80);
    else if(st==='mesh')for(let i=0;i<14;i++)arm(i/14*TAU,R*.095,.05,R*.18,R*.87,lx*.42,lx*.72);
    else if(st==='slots'){K.add(M,turn(wheelOf([[.02,lx*.504-f],[R*.36,face],[R*.60,lx*.68-f*.85],[R*.86,lx*.80-f*.7],[R*.86,lx*.70-f*.7],[.02,lx*.28-f]],24)));for(let i=0;i<5;i++){const a=(i+.5)/5*TAU;K.add(m.black,put(chunk(.012,R*.26,R*.17,.02),0,0,0,a),lx*.695-f*.85,Math.cos(a)*R*.58,Math.sin(a)*R*.58)}}
    else if(st==='holes'){K.add(M,turn(wheelOf([[.02,lx*.448-f],[R*.40,lx*.504-f],[R*.66,lx*.62-f*.85],[R*.86,lx*.86-f*.7],[R*.86,lx*.74-f*.7],[.02,lx*.224-f]],24)));for(let i=0;i<10;i++){const a=i/10*TAU;K.add(m.black,put(cyl(R*.075,.012,10),0,0,0,0,0,PI/2),lx*.655-f*.85,Math.sin(a)*R*.66,Math.cos(a)*R*.66)}}
    return st!=='steel'}
});
const lum=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255};
