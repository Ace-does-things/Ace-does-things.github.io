/* On foot. Stop, get out, and walk around seeing what you'd see from there. The truck stays where you left it, in neutral with the brake set and nobody in it,
   and it's still a truck: close by, all of it gets worked out the same as when you're driving, so if the hill's too slick for the brake, it goes.
   Left thumb walks from wherever it lands, right thumb looks, one big button does whatever's in front of you, and a small one gets you back in once
   you're beside it. On a keyboard: W A S D, drag or the arrow keys to look, Shift to run, E for the button, H to get in.
   A controller has a stick for each, A for the button and Y to get in (pad.js).

   Anything out there you can do something with makes an offer:
     Foot.offer('ring',()=>stones>5?{label:'Light it',at:[x,y,z],near:1.8,hold:1.5,go(){...},say:'Dry enough to catch'}:null)
   The function gets asked about ten times a second while you're out. It hands back one offer, a list of them, or nothing. The nearest one you're facing
   gets the button. at: where it is. near: how close your feet have to be, in metres. hold: seconds to keep the button down, 0 for a tap.
   say: one line over the button. Leave go out and the button shows but won't press, and say is why not.
   Anything you have to hold says Hold on it by itself, and letting go too soon says so.
   For tools: during(dt) runs every frame the button's down, in place of hold and go, until it gives back false. up() runs when it's let go.
   slow: how much of your walking speed is left while it's down, for something you do as you go along.
   Foot.hands is what you're carrying: {kind,n,kg}, and down(at) if it wants telling when it's been put down. Heavy things slow you down.
   Foot.rig is a group that rides with your eyes, x left, y up, z ahead, for whatever's in your hands.
   Foot.solid(id,f) and Foot.floor(id,f) add things to walk around and things to stand on. Foot.wake() if you're about to do something to the truck.
   first: this one gets the button whatever else is around.
   Foot.lead: a job that wants you in one spot, like standing at a tree with a saw. It's f(dt,ahead,left) with what your walking thumb's doing, it moves p itself, and handing back
   false lets go of you. Foot.look(id,f) gets called with the camera every picture that's drawn while you're out. That's the place to put things in your hands.
   yaw 0 looks down +z and grows to the left. pitch is up. p is where your eyes are. */
"use strict";
// what a boot sounds like on each kind of ground: which recording and how loud
const UNDER={[ROCK]:['rock',.85],[DIRT]:['dirt',.8],[SAND]:['sand',1],[DUFF]:['dirt',.62],[MUD]:['mud',1.1],[SNOW]:['snow',1],[WOODS]:['dirt',.7],[GRAVEL]:['gravel',1],[CONCRETE]:['rock',.35],[ICE]:['snow',.5],[GRASS]:['grass',1]};
const Foot={on:false,p:[0,0,0],yaw:0,pitch:0,hands:null,why:'',tall:1.66,r:.26,v:[0,0],far:0,by:false,duck:0,reel:0,rig:null,
  keys:new Set(),stick:[0,0],lead:null,looks:new Map(),offers:new Map(),solids:new Map(),floors:new Map(),list:[],o:null,held:0,down:false,

  offer(id,f){f?this.offers.set(id,f):this.offers.delete(id)},
  look(id,f){f?this.looks.set(id,f):this.looks.delete(id)},
  // f(q,r,y): q is [x,z] of somebody r wide whose feet are at y. Move q out of whatever it's in
  solid(id,f){f?this.solids.set(id,f):this.solids.delete(id)},
  // f(x,z,y): how high something you can stand on is there, for feet that are at y now. Nothing there: don't give anything back
  floor(id,f){f?this.floors.set(id,f):this.floors.delete(id)},

  /* ---------- getting out and back in ---------- */
  // could you get out right now? If not, why says why not
  can(){const S=App.sim,J=App.job;this.spot=null;this.why=!S||App.mode!=='drive'?'Not from here.':this.on?'You’re already out.':App.flight?'Bring the drone back first.':J?.busy||J?.over?'Not in the middle of that.':!Hands.held&&Math.hypot(S.ch.v[0],S.ch.v[2])>.15?'Stop first.':(this.spot=this.door())?'':this.why_;return!this.why},
  // half as wide as the truck is where a person has to go around it: the body, or the tires if they stick out
  wide(S){const A=[0,0,0];let w=S.P.half;for(const q of S.wheels){S.ch.toLocal(q.c,A);w=Math.max(w,Math.abs(A[0])+q.ax.a.wheel.wid/2)}return w},
  edge(W){return W.open_?1e9:W.big?1000:W.half-2},
  // somewhere to stand beside it: the driver's door if there's room to open it, then the other side, then either end
  door(){const S=App.sim,P=S.P,c=S.ch,W=App.world,e=App.view?.eye||[P.half*.5,0,0],s=e[0]<0?-1:1,hw=(this.hw=this.wide(S))+.5,A=[0,0,0],eye=c.x[1]+.5,y0=this.under(c.x[0],c.x[2],eye);let wet=false;this.soaked=false;
    for(const[lx,lz]of[[s*hw,e[2]],[s*hw,e[2]-.9],[s*hw,e[2]+.9],[-s*hw,e[2]],[-s*hw,e[2]-.9],[-s*hw,e[2]+.9],[0,P.nose+.75],[0,-P.tail-.75],[s*(hw+.7),e[2]],[-s*(hw+.7),e[2]]]){c.at([lx,0,lz],A);const x=A[0],z=A[2];if(Math.max(Math.abs(x),Math.abs(z))>this.edge(W))continue;
      const y=this.under(x,z,eye);if(Math.abs(y-y0)>1.9)continue;if(this.wet(x,z,y)>.75){wet=true;continue}const q=[x,z];this.shove(q,y,true);if(Math.hypot(q[0]-x,q[1]-z)>.04)continue;return[x,y,z]}
    this.soaked=wet;this.why_=wet?'The water’s too deep to get out here.':'No room to open a door here.';return null},
  out(){if(!this.can()){Hands.say?.(this.why);return false}const S=App.sim,R=S.ch.R,[x,y,z]=this.spot,c=Hands.ctl;this.wire();Hands.release();Hands.held=true;
    Object.assign(this,{on:true,yaw:Math.atan2(R[2],R[8]),pitch:0,v:[0,0],far:0,by:true,o:null,held:0,hint:0,down:false,list:[],ask:0,calm:0,asleep:false,stride:0,sway:0,foot:1,gy:y,duck:0,low:0,reel:0,told:0,rolling:false});
    this.p[0]=x;this.p[1]=y+this.tall;this.p[2]=z;this.keys.clear();this.stick[0]=this.stick[1]=0;this.ptr.clear();this.thumb=null;
    // nobody's in it: out of gear, off the pedals, wheels where they were, brake set
    Object.assign(c,{throttle:0,brake:0,park:true,steer:clamp(S.steer/S.P.steerMax,-1,1),reel:0,cut:0,want:null,per:null});for(const u of S.units)u.neutral=true;
    App.walking=this;App.eyes=[x,y,z];(this.rig??=new T.Group()).visible=true;App.trail.scene.add(this.rig);this.show(true);Hands.sync();Sound.play('door',{vol:.5,bus:'ui'});
    Coach.once?.('afoot',Pad.how('Left thumb walks. Right thumb looks around.','W A S D walks. Drag to look around.','Left stick walks. Right stick looks around.'));return true},
  // back in, when you're beside it. any: from wherever you are
  in_(any){if(!this.on)return false;if(!any&&!this.by){Hands.say?.('Walk back to the truck first.');return false}const S=App.sim,C=App.C;this.let();this.empty();if(App.roam===this.p){App.roam=null;App.homing?.()}this.end();
    if(S){for(const u of S.units)u.neutral=false;C.tx=null;C.arm.on=false;Hands.held=true;Hands.sync();Sound.play('door',{vol:.5,bus:'ui'})}return true},
  // the drive's over, or you're back in: nothing of this is left on the screen or in anybody's ears
  end(){const was=this.on;this.on=false;this.lead=null;this.by=false;this.o=null;this.down=false;this.reel=0;this.keys.clear();this.ptr?.clear();this.stick[0]=this.stick[1]=0;if(App.walking===this)App.walking=App.eyes=null;if(App.roam===this.p)App.roam=null;this.asleep=false;
    if(this.rig){this.rig.visible=false;this.rig.removeFromParent()}this.show(false);this.ears(false);if(was&&!App.walking)this.hands=null},
  // the game's stopping for a minute. Whatever your thumbs were doing, they aren't any more
  rest(){if(!this.ui)return;this.let();this.ptr.clear();this.keys.clear();this.stick[0]=this.stick[1]=0;this.thumb=null;this.pad()},
  // put down whatever you've got
  empty(){const h=this.hands;this.hands=null;h?.down?.([this.p[0],this.gy,this.p[2]])},
  // something's about to happen to the truck, so it had better be awake for it
  wake(){this.stir=2},

  /* ---------- the ground, for somebody on it ---------- */
  // how high the ground is under a spot, for eyes at this height: a bridge is a floor to someone on it and a roof to someone under it
  under(x,z,eye){const W=App.world;W.eye=eye;let y=W.ground(x,z);W.eye=1e9;
    if(W.big){for(const d of W.decks||[]){const a=x-d.x,b=z-d.z;if(a*a+b*b>(d.l+d.w)*(d.l+d.w))continue;const t=a*d.ux+b*d.uz,h=d.y+d.g*t;if(Math.abs(t)<d.l&&Math.abs(a*d.uz-b*d.ux)<d.w&&h<=eye&&h>y)y=h}
      for(const l of W.logs||[]){const a=x-l.x,b=z-l.z;if(a*a+b*b>(l.l+l.r)*(l.l+l.r))continue;const t=a*l.ax+b*l.az,u=a*l.az-b*l.ax;if(Math.abs(t)>l.l||Math.abs(u)>=l.r||!l.y)continue;const h=W.lie(l,t)+Math.sqrt(l.r*l.r-u*u);if(h>y)y=h}}
    for(const f of this.floors.values()){const h=f(x,z,eye-1);if(h>y&&h<=eye)y=h}return y},
  // how deep the water is there
  wet(x,z,y){const W=App.world;if(W.water==null)return 0;const l=W.level(x,z);return l>y&&W.isWater(x,z)?l-y:0},
  // out of trees and posts, the truck, a trailer, and whatever else has said it's solid. True if it had to move
  shove(q,y,fresh){const W=App.world,S=App.sim,r=this.r,x0=q[0],z0=q[1],A=this.A_??=[0,0,0],B=this.B_??=[0,0,0];
    for(let n=0;n<2;n++){for(const t of W.treesNear(q[0],q[1],1.6)){const m=r+(t.kind?Math.min(t.r,.023*t.h+.02):t.r),dx=q[0]-t.x,dz=q[1]-t.z,d=Math.hypot(dx,dz);if(d<m&&(t.h==null||t.y+t.h>y+.4)){const k=d>1e-4?m/d:0;q[0]=t.x+(k?dx*k:m);q[1]=t.z+dz*k}}
      if(S&&!fresh){this.box(q,y,S.ch,-this.hw,this.hw,-S.P.tail,S.P.nose,S.P.belly-S.P.hub*.4,Math.max(S.P.roof,S.P.boxTop||0));const T=S.cart;if(T){const C=T.P.C,z=T.P.xs;this.box(q,y,T.ch,-C.half,C.half,z-C.end,z-C.front,-9,9)}}
      for(const f of this.solids.values())f(q,r,y)}return Math.abs(q[0]-x0)+Math.abs(q[1]-z0)>1e-5},
  // one truck or trailer: a box that goes wherever the thing does, right way up or not
  box(q,y,b,x0,x1,z0,z1,y0,y1){const r=this.r,A=this.A_,B=this.B_,R=b.R;A[0]=q[0];A[1]=y+1;A[2]=q[1];b.toLocal(A,B);const e=[B[0]-x0+r,x1+r-B[0],B[2]-z0+r,z1+r-B[2]];if(e[0]<=0||e[1]<=0||e[2]<=0||e[3]<=0||B[1]<y0-1.1||B[1]>y1+1.1)return;
    let k=0;for(let i=1;i<4;i++)if(e[i]<e[k])k=i;const s=k&1?1:-1,c=k<2?0:2;let nx=R[c]*s,nz=R[6+c]*s,l=Math.hypot(nx,nz);if(l<.3){nx=q[0]-b.x[0];nz=q[1]-b.x[2];l=Math.hypot(nx,nz)||1;q[0]+=nx/l*.06;q[1]+=nz/l*.06;return}q[0]+=nx/l*e[k]/l;q[1]+=nz/l*e[k]/l},
  // can a person get from where they are to there on their feet? Not up a cliff or a ledge past the knee, not off a drop, not out into deep water
  goes(x,z,nx,nz){const p=this.p,eye=p[1]-.6,y=this.gy,d=Math.hypot(nx-x,nz-z);if(d<1e-5)return true;const ux=(nx-x)/d,uz=(nz-z)/d,W=App.world;if(Math.max(Math.abs(nx),Math.abs(nz))>this.edge(W))return false;
    const a=this.under(nx,nz,eye),b=this.under(x+ux*.5,z+uz*.5,eye);if(a-y>.5||b-y>.62)return false;if(y-this.under(x+ux*.7,z+uz*.7,eye)>1.8)return false;const w=this.wet(nx,nz,a);return!(w>.75&&w>this.wet(x,z,y))},

  /* ---------- every frame ---------- */
  walk(dt){if(!this.on)return;const S=App.sim,W=App.world,p=this.p;
    // thumbs, keys and a controller all come to the same thing: how hard ahead, how hard to the left, and where you're looking
    const k=q=>this.keys.has(q),run=k('ShiftLeft')||k('ShiftRight'),sw=Hands.opt.swap?-1:1;
    let mz=((k('KeyW')||k('ArrowUp')?1:0)-(k('KeyS')||k('ArrowDown')?1:0))*(run?1:.66)-this.stick[1]+(Hands.feet.go-Hands.feet.stop)-Pad.y,mx=((k('KeyA')?1:0)-(k('KeyD')?1:0))*(run?1:.66)-this.stick[0]-Pad.x;
    this.yaw+=((k('ArrowLeft')?1:0)-(k('ArrowRight')?1:0)-Pad.rx*1.25+(Phone.on?Hands.wheel:0))*1.9*dt;this.pitch=clamp(this.pitch-Pad.ry*(Pad.opt.flip?-1:1)*1.7*dt,-1.45,1.45);
    {const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}}
    if(this.lead){if(this.lead(dt,mz,mx)===false)this.lead=null;else{mx=mz=0;this.v[0]=this.v[1]=0}}
    // how fast: an easy jog flat out. Slower backing up, loaded, climbing, wading, or in snow
    const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),gy=this.gy,deep=this.wet(p[0],p[2],gy),snow=(App.trail.L.deep||0)*AIR[81],load=(this.down&&this.o?.slow||1)/(1+(this.hands?.kg||0)/38);
    let tx=(sy*mz*(mz<0?.6:1)+cy*mx*.8)*2.9,tz=(cy*mz*(mz<0?.6:1)-sy*mx*.8)*2.9;{const l=Math.hypot(tx,tz);if(l>.01){const e=p[1]-.6,up=(this.under(p[0]+tx/l*.6,p[2]+tz/l*.6,e)-gy)/.6,q=load*(1-.62*smooth(.08,.75,deep))*(1-.6*smooth(0,.7,snow))/(1+2.6*Math.max(0,up)+1.2*Math.max(0,-up-.3))*(W.surface(p[0],p[2])===MUD?.8:1);tx*=q;tz*=q}}
    const e=1-Math.exp(-dt*9),v=this.v;v[0]+=(tx-v[0])*e;v[1]+=(tz-v[1])*e;if(Math.hypot(v[0],v[1])<.02&&!tx&&!tz)v[0]=v[1]=0;
    // go there, unless something's in the way. Then slide along it
    if(v[0]||v[1]){const q=[p[0]+v[0]*dt,p[2]+v[1]*dt];this.shove(q,gy);let ok=this.goes(p[0],p[2],q[0],q[1]);if(!ok){const a=[q[0],p[2]],b=[p[0],q[1]];if(Math.abs(v[0])>.05&&this.goes(p[0],p[2],a[0],a[1])){q[1]=p[2];v[1]*=.5;ok=true}else if(Math.abs(v[1])>.05&&this.goes(p[0],p[2],b[0],b[1])){q[0]=p[0];v[0]*=.5;ok=true}}
      if(ok){const d=Math.hypot(q[0]-p[0],q[1]-p[2]);p[0]=q[0];p[2]=q[1];this.step_(d,dt)}else v[0]=v[1]=0}
    // even standing still, something can come at you. Nobody gets run over: you get out of its way
    if(!this.lead){const q=[p[0],p[2]];if(this.shove(q,gy)&&this.goes(p[0],p[2],q[0],q[1])){p[0]=q[0];p[2]=q[1]}}
    // eyes ride over the ground without the bumps: a ledge is a step, not a jolt
    this.gy=this.under(p[0],p[2],p[1]-.6);this.low+=(this.duck-this.low)*(1-Math.exp(-dt*7));{const y=this.gy+this.tall-this.low,d=y-p[1];p[1]+=Math.abs(d)>2.5?d:d*(1-Math.exp(-dt*(d<0?12:10)))}
    App.eyes[0]=p[0];App.eyes[1]=this.gy;App.eyes[2]=p[2];
    this.truck(dt);this.pick(dt);this.ears(true);
    if(W.big&&App.run&&!(App.run.time<this.scan)){this.scan=App.run.time+.5;for(const[what,r]of App.trail.paper.look(p[0],p[2]))if(what!=='Ford'&&what!=='Bridge')App.tip(`${what} on ${r.name||r.no}. It’s on your map now.`)}},
  /* the truck while you're away from it. Close by it's all still worked out, 960 times a second. Out past where the ground under it is kept sharp,
     it sleeps where it sat, and the ground comes back under it before it wakes up */
  truck(dt){const S=App.sim,W=App.world,x=S.ch.x,p=this.p,c=Hands.ctl,A=this.A_??=[0,0,0],B=this.B_??=[0,0,0],sp=Math.hypot(S.ch.v[0],S.ch.v[1],S.ch.v[2]),d=Math.hypot(x[0]-p[0],x[2]-p[2]);this.far=Math.max(this.far,d);
    A[0]=p[0];A[1]=this.gy+1;A[2]=p[2];S.ch.toLocal(A,B);this.by=Math.max(Math.abs(B[0])-this.hw,B[2]-S.P.nose,-S.P.tail-B[2])<1.5&&Math.abs(this.gy-(x[1]-S.P.hs))<2.6;
    c.throttle=0;c.brake=0;c.park=true;c.cut=0;c.want=null;c.per=null;c.reel=S.winch.on?this.reel:0;this.reel=0;for(const u of S.units)u.neutral=true;
    this.calm=sp<.03&&!c.reel&&!(this.stir>0)?this.calm+dt:0;if(this.stir>0)this.stir-=dt;
    if(W.big){if(!this.asleep&&d>27&&this.calm>1.2){this.asleep=true;App.roam=p}else if(this.asleep&&(d<23||this.stir>0)){if(App.roam===p)App.roam=null;const N=W.near;if(!N?.has||!W.job&&N.has(x[0]-29,x[2]-29)&&N.has(x[0]+29,x[2]+29)){if((this.back=(this.back||0)+1)>2){W.feel?.(x[0],x[2]);this.asleep=false;this.back=0}}}}
    if(this.asleep){App.run.time+=dt;App.job?.tick(dt)}else App.step(dt,c);
    if(sp>.6&&!this.rolling){this.rolling=true;App.warn('The truck’s rolling.')}else if(sp<.1)this.rolling=false},
  // one more stretch of ground covered: a little sway, and a foot comes down on whatever's there
  step_(d,dt){const sp=d/Math.max(dt,1e-3),len=clamp(.55+sp*.17,.5,1.15);this.sway+=d/len*PI;this.stride+=d;if(this.stride>len){this.stride%=len;this.foot=-this.foot;this.tread(sp)}},
  tread(sp){const W=App.world,p=this.p,s=W.surface(p[0],p[2]),G=this.wet(p[0],p[2],this.gy)>.04?['water',1.2]:AIR[81]>.6&&s!==WOODS?UNDER[SNOW]:UNDER[s]||UNDER[DIRT];this.slice(G[0],{vol:clamp(.16+sp*.09,.1,.5)*G[1]*(1+.25*Math.min(1,(this.hands?.kg||0)/30)),rate:.9+.3*Math.random()+(G[0]==='water'?.3:0),len:.13+.05*Math.random(),pan:this.foot*.12})},

  /* ---------- what you see ---------- */
  see(cam,W,H){const p=this.p,still=this.calmer??=matchMedia('(prefers-reduced-motion:reduce)').matches,sp=Math.hypot(this.v[0],this.v[1]),k=still?0:clamp(sp/1.6,0,1),s=Math.sin(this.sway)*k,sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),cp=Math.cos(this.pitch),sn=Math.sin(this.pitch),lx=cy*s*.011,lz=-sy*s*.011;
    // a slight sway from one foot to the other. Nothing goes up and down, so there's nothing to see bobbing
    cam.up.set(cy*s*.0035,1,-sy*s*.0035);cam.position.set(p[0]+lx,p[1],p[2]+lz);cam.lookAt(p[0]+lx+sy*cp,p[1]+sn,p[2]+lz+cy*cp);cam.fov=W<H?66:56;cam.near=this.rig?.children.length||this.hands||this.lead?.05:.1;cam.aspect=W/H;cam.clearViewOffset();cam.updateProjectionMatrix();
    const g=App.view?.m?.glass;if(g)g.opacity=App.view.clear||.3;
    if(this.rig){const M=this.rig.matrix,L=[cy,0,-sy],D=[sy*cp,sn,cy*cp],U=[D[1]*L[2]-D[2]*L[1],D[2]*L[0]-D[0]*L[2],D[0]*L[1]-D[1]*L[0]];this.rig.matrixAutoUpdate=false;M.set(L[0],U[0],D[0],p[0]+lx,L[1],U[1],D[1],p[1],L[2],U[2],D[2],p[2]+lz,0,0,0,1);this.rig.matrixWorldNeedsUpdate=true;for(const f of this.looks.values())f(cam,W,H)}
    this.mark(cam,W,H)},
  // a small ring on whatever the button's about
  mark(cam,W,H){const m=this.ui?.mark,o=this.o;if(!m)return;let on=false;if(o?.at&&!o.quiet){const v=(this.v3??=new T.Vector3()).set(o.at[0],o.at[1],o.at[2]).project(cam);if(v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1){on=true;m.style.transform=`translate(${((v.x*.5+.5)*W).toFixed(1)}px,${((.5-v.y*.5)*H).toFixed(1)}px)`}}if(m.hidden===on)m.hidden=!on},

  /* ---------- what you hear ---------- */
  // sounds you make yourself don't go through the truck's side of the mixer
  bus(){const S=Sound,ac=S.ac;if(!ac)return'fx';if(S.hand?.context!==ac){S.hand=ac.createGain();S.hand.connect(S.low)}return'hand'},
  // a short piece out of the middle of one of the long sounds, with a soft start and a quick end. Footsteps are these, cut from what the tires roll on
  slice(name,{vol=1,rate=1,len=.14,at,pan=0}={}){const S=Sound,ac=S.ac;if(!ac||ac.state!=='running'||App.re)return;const w=S.where?.[name],f=w&&S.ready(w.f);if(!f){if(w)S.open(w.f).catch(()=>{});return}
    const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime,o=at??Math.random()*Math.max(0,w.len-len*rate-.1);s.buffer=f.b;s.playbackRate.value=rate;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.setTargetAtTime(0,t+len*.35,len*.22);
    let out=g;if(pan&&ac.createStereoPanner){out=ac.createStereoPanner();out.pan.value=clamp(pan,-1,1);g.connect(out)}s.connect(g);out.connect(S[this.bus()]);s.start(t,f.zero+w.at+o,len*rate+.12);s.stop(t+len+.2)},
  // the truck is over there now: quieter the farther off, duller past a few lengths, and on whichever side it's on
  ears(on){const S=Sound,ac=S.ac;if(!ac||!S.cab)return;let E=this.ear;if(on&&E?.f.context!==ac){const f=ac.createBiquadFilter(),g=ac.createGain(),q=ac.createStereoPanner?ac.createStereoPanner():null;f.type='lowpass';f.Q.value=.3;f.frequency.value=18000;f.connect(g);if(q){g.connect(q);q.connect(S.low)}else g.connect(S.low);E=this.ear={f,g,q,on:false}}
    if(!E)return;if(on!==E.on){E.on=on;S.cab.disconnect();S.cab.connect(on?E.f:S.low)}if(!on||!App.sim)return;const x=App.sim.ch.x,p=this.p,dx=x[0]-p[0],dz=x[2]-p[2],d=Math.hypot(dx,dz,x[1]-p[1]+.8),t=ac.currentTime,h=Math.hypot(dx,dz)||1;
    E.g.gain.setTargetAtTime(clamp(7/d,0,1.2),t,.08);E.f.frequency.setTargetAtTime(clamp(18000/(1+d/22),1400,18000),t,.1);E.q?.pan.setTargetAtTime(clamp(-(dx*Math.cos(this.yaw)-dz*Math.sin(this.yaw))/h,-1,1)*Math.min(.8,h/5),t,.08)},

  /* ---------- the button ---------- */
  // ask everybody what they've got, about ten times a second, and give the button to the nearest one you're facing
  pick(dt){const o=this.o;if(this.hint>0)this.hint-=dt;if(o&&this.down){if(o.during){if(o.during(dt)===false)this.let()}else if(o.go&&o.hold>0&&!this.fired){this.held+=dt;if(this.held>=o.hold){this.fired=true;this.held=0;Hands.tick?.();o.go()}}}
    if((this.ask-=dt)>0){this.draw();return}this.ask=.1;const p=this.p,sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),l=[];for(const[id,f]of this.offers){let r;try{r=f()}catch(e){console.error(e)}if(!r)continue;for(const q of Array.isArray(r)?r:[r])if(q?.at){q.id=id;l.push(q)}}
    let best=null;for(const q of l){const dx=q.at[0]-p[0],dz=q.at[2]-p[2],d=Math.hypot(dx,dz),c=d>.01?(dx*sy+dz*cy)/d:1;if(d>(q.near??2)||Math.abs(q.at[1]-this.gy-.9)>2.6||!q.first&&c<.3&&d>.7)continue;q.s=q.first?-9:d+(1-c)*1.4-(this.o&&q.id===this.o.id&&(q.key??q.label)===(this.o.key??this.o.label)?.25:0);if(!best||q.s<best.s)best=q}
    this.list=l;if(this.down&&o){const same=l.find(q=>q.id===o.id&&(q.key??q.label)===(o.key??o.label));if(same){o.label=same.label;o.say=same.say}else if(!o.during)this.let()}else this.o=best;this.draw()},
  press(){const o=this.o;if(!this.on||this.down||!o)return;if(!o.go&&!o.during){Sound.tap('no');return}this.down=true;this.held=0;this.fired=false;Hands.tick?.();if(!o.during&&!(o.hold>0)){this.fired=true;o.go()}this.draw()},
  let(){if(!this.down)return;const o=this.o;this.down=false;/* a tap on something that wants holding looks like a button that doesn't work */if(o?.go&&!o.during&&o.hold>0&&!this.fired)this.hint=1.6;this.held=0;if(o?.during)o.up?.();this.draw()},
  draw(){const U=this.ui;if(!U)return;const o=this.o,B=U.go,t=o?.label||'',H=!!o&&!!(o.during||o.go&&o.hold>0),s=H&&this.hint>0?'Hold it down':o?typeof o.say==='function'?o.say():o.say||'':'',off=!!o&&!o.go&&!o.during,k=!o||!this.down||o.during||!(o.hold>0)?0:this.fired?1:clamp(this.held/o.hold,0,1),key=`${t}|${s}|${H}|${off}|${this.down}|${k.toFixed(2)}|${this.by}|${!!this.lead}`;if(key===this.drawn)return;this.drawn=key;
    B.hidden=!o;U.label.textContent=t;U.hold.hidden=!H;U.say.textContent=s;U.say.hidden=!s;B.classList.toggle('off',off);B.classList.toggle('down',this.down&&!!o);B.style.setProperty('--p',k.toFixed(2));U.back.hidden=!this.by||!!this.lead},

  /* ---------- thumbs and keys ---------- */
  show(on){const U=this.ui;/* it has different things in it from out here */if(!$('tray').hidden)Hands.tray(false);if(!U)return;U.box.hidden=!on;$('hud').classList.toggle('afoot',on);this.drawn=null;if(on){U.go.hidden=true;U.say.hidden=true;U.mark.hidden=true;U.back.hidden=false;this.pad()}},
  pad(){const U=this.ui,t=this.thumb;if(!U)return;U.pad.classList.toggle('on',!!t);if(t){U.pad.style.transform=`translate(${t.x0.toFixed(0)}px,${t.y0.toFixed(0)}px)`;U.knob.style.transform=`translate(${(this.stick[0]*t.R).toFixed(1)}px,${(this.stick[1]*t.R).toFixed(1)}px)`}else U.pad.style.transform=U.knob.style.transform=''},
  wire(){if(this.ui)return;const knob=el('i'),pad=el('div',{id:'fpad'},knob),mark=el('b',{id:'fmark',hidden:true}),say=el('p',{id:'fsay',hidden:true}),label=el('span'),hold_=el('small',{textContent:'Hold',hidden:true}),go=el('button',{id:'fdo',class:'act cta',type:'button',hidden:true},el('i'),hold_,label,el('kbd',{textContent:'E'})),back=el('button',{id:'fin',class:'act',type:'button','aria-label':'Get back in'},Hands.svg('cab'),el('span',{class:'s',textContent:'Get in'}),el('kbd',{textContent:'H'})),box=el('div',{id:'afoot',hidden:true},pad,mark,el('div',{id:'fhand'},back,say,go));
    this.ui={box,pad,knob,mark,say,go,label,back,hold:hold_};this.ptr=new Map();$('hud').prepend(box);
    // the half your walking thumb's on is the stick, planted wherever the thumb comes down. Anywhere else is looking around
    const off=id=>{const q=this.ptr.get(id);if(!q)return;this.ptr.delete(id);if(q===this.thumb){this.thumb=null;this.stick[0]=this.stick[1]=0;this.pad()}};
    box.addEventListener('pointerdown',e=>{if(e.target!==box||e.button>0)return;e.preventDefault();if(!$('tray').hidden)Hands.tray(false);try{box.setPointerCapture(e.pointerId)}catch{}const r=box.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,left=e.pointerType!=='mouse'&&(Hands.opt.swap?u>.56:u<.44)&&e.clientY-r.top>r.height*.2,q={x:e.clientX,y:e.clientY};
      if(left&&!this.thumb){q.x0=e.clientX-r.left;q.y0=e.clientY-r.top;q.R=(innerWidth>innerHeight?54:46)*(Hands.k||1);this.thumb=q;this.pad()}this.ptr.set(e.pointerId,q)});
    box.addEventListener('pointermove',e=>{const q=this.ptr.get(e.pointerId);if(!q)return;const dx=e.clientX-q.x,dy=e.clientY-q.y;if(q===this.thumb){let x=dx/q.R,y=dy/q.R;const l=Math.hypot(x,y),m=l<.14?0:Math.min(1,(l-.14)/.86);if(l>0){x*=m/l;y*=m/l}this.stick[0]=x;this.stick[1]=y;this.pad();return}
      q.x=e.clientX;q.y=e.clientY;const k=e.pointerType==='mouse'?.0042:.0056;this.yaw-=dx*k;this.pitch=clamp(this.pitch-dy*k*.8,-1.45,1.45)});
    for(const n of['pointerup','pointercancel','lostpointercapture'])box.addEventListener(n,e=>off(e.pointerId));box.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});box.addEventListener('contextmenu',e=>e.preventDefault());
    const hold=(b,dn,up)=>{b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}dn()});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>up?.());b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})};
    hold(go,()=>this.press(),()=>this.let());hold(back,()=>{Hands.tick?.();this.in_()});
    // keys. The menu and the dev screen still work. Anything else that would drive the truck doesn't, with nobody in it
    addEventListener('keydown',e=>{if(!this.on||App.mode!=='drive'||e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input,textarea,select')||/^(Escape|KeyP|KeyM|KeyO|Backquote)$/.test(e.code))return;e.stopImmediatePropagation();const c=e.code;if(/^(Key[WASD]|Arrow\w+|Shift\w+|KeyE|KeyH|Enter|Space|Tab)$/.test(c))e.preventDefault();Hands.use(false);
      if(/^(Key[WASD]|Arrow\w+|Shift\w+)$/.test(c)){this.keys.add(c);return}if(e.repeat)return;if(c==='KeyE'||c==='Enter'||c==='Space')this.press();else if(c==='KeyH')this.in_()},true);
    addEventListener('keyup',e=>{this.keys.delete(e.code);if(this.on&&/^(KeyE|Enter|Space)$/.test(e.code))this.let()},true);addEventListener('blur',()=>{this.keys.clear();if(this.on)this.let()})}
};
