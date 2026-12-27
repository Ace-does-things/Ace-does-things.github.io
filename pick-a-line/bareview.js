/* What you see while you're building one from a bare frame. The stands it's up on, the floor of a unibody before there's a body on it, and a truck that never gets a body at all.
   Whatever's still on the list (o.todo, in bare.js) doesn't get drawn. RigView.no is that list. Builds on RigView, same rules: x across, y up from the middle of the weight, z forward. */
"use strict";
/* the pipes wait until there's a motor to hang them on. They're drawn somewhere else, and nothing in here changes how */
{const was=RigView.prototype.exhaust;RigView.prototype.exhaust=function(...a){if(!this.no.has('engine'))return was.apply(this,a)}}
Object.assign(RigView.prototype,{
  /* is the piece being strung up right now on something nobody's picked? at_ is [which axle, what it's part of] */
  gone(){const a=this.at_,no=this.no;if(!no.size||!a)return false;const e=a[0]<this.P.axles.length/2?'f':'r';return no.has('axle-'+e)||a[1]==='susp'&&no.has('susp-'+e)||a[1]==='steer'&&no.has('control')||a[1]==='shaft'&&no.has('gears')},
  // hide the axles and wheels that aren't there yet
  undress(){const{no,P}=this;if(!no.size)return;let c=0,w=0;P.axles.forEach((a,i)=>{const off=no.has('axle-'+(i<P.axles.length/2?'f':'r'));for(let k=0;k<(a.susp.split?2:1);k++)if(this.cars[c])this.cars[c++].visible=!off;for(let k=0;k<2;k++)if(this.wheels[w])this.wheels[w++].hub.visible=!no.has('tires')})},

  /* nothing on top yet. On a frame that's all there is to see. A unibody is its own floor, so you get that: the pan, the tunnel, the firewall, the wheel houses and a radiator support, in primer */
  shellless(){const d=Frame.of(this.o);this.lid=()=>9;if(d.kind!=='uni')return;this.K.deep=true;const{K,W,yr,zf,zl,tall}=this,m0=this.m,M=m0.primer??=weather(std('#857f75',.95,{envMapIntensity:.16}),{low:this.P.rock-.12,high:this.P.rock+.4,hold:.6,fade:0,top:1}),zT=this.zT+.08,yb=yr+.545*tall,yF=yb-.05,ra=this.open(yF),lo=yr+.22,zN=zf+Math.min(.55,(this.zN-zf)*.86);
    this.m={...m0,frame:M,trim:M};this.well(zf,ra,lo,yr,{front:1});this.well(zl,ra,yr,lo);this.under(zf,zl,zT,ra,lo,yb);
    // firewall and cowl, the aprons with a tower for each spring, and what the radiator hangs in
    K.add(M,chunk(W*1.80,.05,.16,.010),0,yb-.05,zf-.60);for(const s of[1,-1]){const x=this.wall(this.P.axles[0]);K.add(M,chunk(.03,yF-.10-lo,zN-zf+.52,.006),s*x,(yF-.10+lo)/2,(zN+zf-.56)/2);K.add(M,chunk(.10,.035,zN-zf+.50,.008),s*(x+.03),yF-.10,(zN+zf-.56)/2);K.add(M,put(cyl(.115,.05,14,.09),0,0,0),s*(x-.07),yF-.10,zf-.02);K.add(m0.black,put(cyl(.034,.012,10),0,0,0),s*(x-.07),yF-.070,zf-.02);
      // the pillars somebody left standing: door post stubs at each side
      for(const z of[zf-.66,Math.max(zl+ra+.12,zf-1.78)])K.add(M,chunk(.05,.34,.10,.010),s*(W-.055),yr+.20,z)}
    for(const y of[lo+.02,yF-.12])K.add(M,chunk(W*1.62,.05,.05,.008),0,y,zN-.02);for(const s of[1,-1])K.add(M,chunk(.06,yF-lo-.14,.05,.008),s*W*.62,(yF+lo)/2-.05,zN-.02);this.m=m0;K.deep=false},

  /* no body, for good. A plate to put your feet on, a firewall, two seats, a hoop, and a radiator out in the open */
  bare(){const{K,m,W,yr,yt,zf,zl,tall,rx,R,P}=this,fl=yr+.035,yd=yr+.46*tall,zw=Math.min(zf-.56,zf-R-.10),zc=Math.max(zw-1.36,Math.min(zl+.30,zw-1.0)),x=Math.min(W*.92,Math.max(rx+.12,this.wall(P.axles[0]))),line=(...p)=>K.add(m.paint,pipe(p,.024,8)),rail=z=>this.ry(clamp(z,this.rz[0]+.04,this.rz[1]-.04))+.05,B=this.block;
    this.lid=()=>9;this.sx=Math.min(W*.44,x*.56);this.dw=x*1.9;
    // the floor, on outriggers, with a hump for the gearbox if it needs one
    this.floor(zw,zc-.02,fl,x,m.plate,0);for(const z of[zw-.06,(zw+zc)/2,zc+.04])for(const s of[1,-1])K.add(m.frame,bar([s*rx*.9,Math.min(rail(z)-.01,fl-.03),z],[s*(x-.03),fl-.03,z],.045,.035));
    for(const s of[1,-1])for(let i=0;i<5;i++)K.add(m.steel,put(cyl(.009,.006,7),0,0,0),s*(x-.03),fl+.022,lerp(zw-.05,zc+.05,i/4));
    // a firewall bent out of one sheet
    K.add(m.plate,panel([[-x*.96,fl],[x*.96,fl],[x*.96,yd-.10],[x*.74,yd-.01],[-x*.74,yd-.01],[-x*.96,yd-.10]],.014,.003),0,0,zw+.02,0,PI/2);for(const s of[1,-1]){K.add(m.black,chunk(.16,.10,.09,.02),s*x*.52,yd-.12,zw+.07);line([s*x*.98,fl,zw],[s*x*.98,yd-.04,zw],[s*x*.86,yd+.03,zw-.02],[0,yd+.035,zw-.02])}
    // the hoop behind the seats, a brace across it, and two legs back to the rails
    const h=yt-.02,zb=Math.max(zl-.10,zc-1.15,this.rz[0]+.10);for(const s of[1,-1]){line([s*x*.98,fl-.02,zc+.03],[s*x*.98,yd,zc+.03],[s*x*.86,h-.09,zc-.05],[s*x*.74,h,zc-.05],[0,h+.004,zc-.05]);line([s*x*.84,h-.07,zc-.06],[s*(rx+.02),rail(zb),zb]);line([s*x*.98,yd-.04,zw],[s*x*.98,yd-.22,(zw+zc)/2],[s*x*.98,yd-.16,zc+.03])}
    line([-x*.95,yd+.02,zc+.03],[x*.95,yd+.02,zc+.03]);line([-x*.93,yd+.06,zc+.02],[x*.80,h-.05,zc-.05]);
    this.wheelAndDash(zw-.12,fl+.03,yd+.01);this.seats(zc+.28,fl+.075);
    // the radiator on two legs, a fan behind it, and a lamp on each side
    const zr=Math.min(this.rz[1]-.10,Math.max((B?.z1??zf+.1)+.15,zf+.20)),y0=rail(zr),rh=clamp(yd-y0-.12,.30,.46),yc=y0+.05+rh/2,rw=Math.min(rx*1.7,.62),e=this.o.engine,wet=e.kind==='gas'||e.kind==='diesel';for(const s of[1,-1]){K.add(m.paint,pipe([[s*rx,y0-.03,zr+.03],[s*(rw/2+.04),y0+.06,zr+.03],[s*(rw/2+.04),yc+rh/2+.03,zr+.03],[0,yc+rh/2+.034,zr+.03]],.018,7));K.add(m.paint,bar([s*(rw/2+.03),yc+.04,zr+.03],[s*(rw/2+.20),yc+.04,zr+.05],.03,.03));this.lampAt(s*(rw/2+.19),yc+.06,zr+.09,.082);K.add(m.black,put(cyl(.086,.07,14,.05),0,0,0,PI/2),s*(rw/2+.19),yc+.06,zr+.045);K.add(m.black,chunk(.014,.075,.014,.003),s*(rw/2+.19),yc-.045,zr+.052);K.add(m.amber,chunk(.05,.035,.035,.008),s*(rw/2+.19),yc-.07,zr+.06)}
    if(wet){K.add(m.iron,chunk(rw,rh,.055,.010),0,yc,zr);for(const q of[1,-1])K.add(m.steel,chunk(rw,.045,.075,.012),0,yc+q*(rh/2-.01),zr);for(let i=0;i<9;i++)K.add(m.black,chunk(.010,rh*.80,.006,.001),lerp(-rw/2+.05,rw/2-.05,i/8),yc,zr+.030);K.add(m.black,put(cyl(rh*.40,.035,14),0,0,0,PI/2),0,yc,zr-.045);K.add(m.steel,put(cyl(.028,.03,8),0,0,0),rw*.30,yc+rh/2+.025,zr);}
    // the battery sits in a tray on the rail, and two cables run off it
    {const z=zw-.22,X=-(x+.10),y=fl+.02;K.add(m.frame,chunk(.24,.018,.30,.004),X+.02,y,z);K.add(m.black,chunk(.17,.17,.25,.012),X,y+.095,z);for(const[q,M]of[[.075,m.red],[-.075,m.iron]])K.add(M,put(cyl(.013,.03,8),0,0,0),X+.045,y+.193,z+q);K.add(m.red,pipe([[X+.045,y+.205,z+.075],[X+.13,y+.215,z+.11],[-x*.92,y+.10,zw+.03]],.008,5))}
    // a few slats out back to strap things to, and the lights the law wants
    const zd=this.zT+.10,z1=Math.min(zc-.12,zl+R*.2+.35),dk=Math.max(rail(zl)+.02,P.axles.at(-1).y+P.axles.at(-1).portal+P.axles.at(-1).susp.up*.7+.16);if(z1-zd>.35){for(const s of[1,-1]){K.add(m.paint,pipe([[s*rx,dk,z1],[s*rx,dk,zd]],.020,7));for(const z of[z1-.05,zd+.10])if(dk-rail(z)>.03)K.add(m.paint,bar([s*rx,rail(z)-.02,z],[s*rx,dk,z],.035,.035))}const n=Math.max(3,Math.round((z1-zd)/.13));for(let i=0;i<=n;i++)K.add(m.wood,chunk(rx*2+.12,.020,.085,.004),0,dk+.026,lerp(z1-.02,zd+.02,i/n))}
    for(const s of[1,-1]){K.add(m.frame,chunk(.04,.09,.03,.006),s*(rx+.03),dk-.02,zd-.015);K.add(m.tail,put(cyl(.045,.03,12),0,0,0,PI/2),s*(rx+.03),dk-.02,zd-.040)}K.add(m.white,chunk(.31,.155,.006,.002),0,dk-.10,zd-.02);K.add(m.trim,chunk(rx*2.5,.10,.09,.02),0,this.ry(this.rz[0]+.05)-.01,this.zT+.05);
    this.nosing(yr+.075,this.zN);if(this.has('light bar'))this.bar50(0,h+.08,zc-.05,x*1.35,h+.01);if(this.has('snorkel')&&B)this.snork(-(x*.9),yd-.10,zw+.12,yt-.05,zw+.02,.10);if(this.has('spare')&&z1-zd>.35)this.spareAt(0,dk+.05+P.wid*.5,(z1+zd)/2,PI/2,0,.95);
    this.fit({nose:[yr+.075,this.zN],grille:[y0+.03,yc+rh/2+.03,zr+.05],gw:rw*.95,roof:[h,zc+.02,zc-.12,x*.72],tail:[dk-.05,zd],belt:yd,sill:yr,post:[x*.98,fl+.15,zc-.02],bed:dk+.03})},

  /* ---------- jack stands ----------
     Four under the frame, and two under each axle that hasn't got tires yet. Made once the truck's settled, so they come up to exactly where it is */
  stand(sim){const{no,P,o}=this;if(this.props){this.root.remove(this.props);this.props.traverse(q=>q.isMesh&&q.geometry.dispose());this.props=null}if(!no.size)return;const K=new Kit(-1,1),m=this.m,red=m.jack??=std('#9c3b2c',.62),y0=sim.ch.x[1],N=P.axles.length,gnd=(x,z)=>sim.world.ground(x,z),
      one=(x,z,top)=>{const g=gnd(x,z),h=top-g;if(h<.10)return;const b=Math.min(.27,h*.62),w=clamp(h*.34,.10,.17);for(const[a,c]of[[1,1],[1,-1],[-1,1],[-1,-1]]){K.add(red,bar([x+a*.028,g+b,z+c*.028],[x+a*w,g+.012,z+c*w],.030,.012));K.add(red,chunk(.05,.010,.05,.002),x+a*w,g+.006,z+c*w)}for(const q of[.30,.62]){const r=lerp(w,.028,q);for(const s of[1,-1]){K.add(red,chunk(r*2,.018,.006,.001),x,g+b*q,z+s*r);K.add(red,chunk(.006,.018,r*2,.001),x+s*r,g+b*q,z)}}
        K.add(red,chunk(.072,.055,.072,.008),x,g+b-.01,z);K.add(m.steel,chunk(.036,h-b+.03,.030,.004),x,g+b+(h-b)/2-.03,z);K.add(m.steel,chunk(.085,.018,.062,.004),x,top-.010,z);for(const s of[1,-1])K.add(m.steel,chunk(.012,.030,.062,.003),x+s*.040,top+.004,z);K.add(m.steel,bar([x+.034,g+b-.02,z],[x+.12,g+b+.035,z],.014,.010))};
    const{h,up}=railOf(this),F=[Math.min(this.zf-.50,this.rz[1]-.16),Math.max(this.zl+.52,this.rz[0]+.16)];if(o.body.style!=='tub')for(const z of F)for(const s of[1,-1])one(s*this.rx,z,y0+this.ry(z)+up-h/2);
    if(no.has('tires'))P.axles.forEach((a,i)=>{if(a.susp.split||no.has('axle-'+(i<N/2?'f':'r')))return;const b=sim.axles[i].bodies[0];for(const s of[1,-1])one(s*(a.track/2-.27),b.x[2],b.x[1]+a.portal-.045)});
    this.props=new T.Group();K.fuse(this.props,this.fused);this.root.add(this.props)}
});
