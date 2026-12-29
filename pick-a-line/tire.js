/* What's between the wheel and the ground, picked a piece at a time: how deep the lugs are and how much room's between them, how hard the rubber is, what the sidewall's made of, how it's held on the rim and what the
   rim is. Every kind of tire the game already had is a starting point, and one nobody's changed is exactly what it was. Depths are in 32nds of an inch, hardness is Shore A, the rest is inches, pounds and psi.
   Checked against tires people have measured: Interco's own spec sheets for depth and weight, and a 285/75R16 on a Land Cruiser that somebody measured at nine pressures from 50 down to 5. The one the game
   started with was already within 13 percent of how long that one's footprint was at every one of them. */
"use strict";

/* each kind as it comes. deep: the lugs. open: how much of it's empty. hard: the rubber. sipe: how much it's been cut */
const TREADFAM={mud:{deep:19,open:.42,hard:62,sipe:0},all:{deep:16,open:.34,hard:64,sipe:1},street:{deep:11,open:.28,hard:62,sipe:1},sticky:{deep:22,open:.40,hard:50,sipe:0},paddle:{deep:40,open:.74,hard:66,sipe:0},bog:{deep:27,open:.58,hard:60,sipe:0},snow:{deep:17,open:.38,hard:55,sipe:2,stud:1}};
/* what changing each of those does on each kind of ground, as a power of how much it's changed: rock, dirt, sand, duff, mud, snow, wood, gravel, concrete, ice */
const FEEL={deep:[-.03,.06,.05,.08,.28,.16,0,.05,-.08,-.03],open:[-.04,.07,.04,.08,.30,.14,-.06,.04,-.22,-.12],hard:[-.77,-.09,.05,0,.10,-.25,-.44,0,-.52,-.55],sipe:[.012,0,0,.01,-.02,.06,.02,.01,.01,.10],stud:[.95,1,1,1,1,1.03,.97,1,.97,1.6]};
/* carc: how stiff it is with no air in it, as if that were pressure. w: weight. cut: how hard it is to put a rock through. Six is what most truck tires are, and what they've all been up to now */
const PLIES={4:{name:'Four ply',carc:3.6,w:.92,cut:.72,bead:.92,cost:-60,tier:0,say:'Folds over anything, and a sharp rock goes right through it.'},6:{name:'Six ply',carc:5,w:1,cut:1,bead:1,cost:0,tier:0,say:'What most truck tires are.'},
  8:{name:'Eight ply',carc:6.5,w:1.07,cut:1.42,bead:1.08,cost:140,tier:0,say:'Harder to cut. You’ll have to let more air out to get it to flex.'},10:{name:'Ten ply',carc:8.5,w:1.14,cut:1.6,bead:1.15,cost:300,tier:1,say:'For something heavy. Under a light rig it’s a rock.'}};
const WHEELS_={steel:{name:'Steel',w:1,takes:7500,cost:0,tier:0,say:'Heavy and cheap. It bends before it breaks, and you can beat it back.'},alloy:{name:'Aluminum',w:.74,takes:9500,cost:280,tier:0,say:'Lighter. Hit one hard enough and it cracks.'},forged:{name:'Forged aluminum',w:.66,takes:14500,cost:1100,tier:2,say:'Squeezed into shape instead of poured. Light, and very hard to hurt.'}};
const RUBBERS=[[44,'Gum'],[53,'Sticky'],[59,'Soft'],[66,'Regular'],[99,'Hard']];

const Tire={
  // there has to be a tire on it somewhere
  open:o=>!!o.tires&&!/all|long/.test(o.tires.track),made:o=>!!o.tires.design,fam:t=>TREADFAM[t.tread]||TREADFAM.mud,
  tidy(q,t){const F=this.fam(t),q0=q&&typeof q==='object'?q:{},/* a different kind of tread starts over with its own lugs and rubber, on the same sidewall */d=q0.of&&q0.of!==t.tread?{...q0,deep:undefined,open:undefined,hard:undefined,sipe:undefined,stud:undefined}:q0,n=(v,a,b,c,k=1)=>Number.isFinite(v)?+(Math.round(clamp(v,b,c)*k)/k).toFixed(3):a,r={of:t.tread,deep:n(d.deep,F.deep,8,56),open:n(d.open,F.open,.18,.80,100),hard:n(d.hard,F.hard,40,74),sipe:[0,1,2].includes(d.sipe)?d.sipe:F.sipe,stud:d.stud===undefined?!!F.stud:!!d.stud,ply:d.ply in PLIES?+d.ply:6,bias:!!d.bias,rim:d.rim in WHEELS_?d.rim:'steel',inner:!!d.inner&&!!t.beadlock,out:n(d.out,0,-2,3,4),water:!!d.water};return r},
  plain(t){return JSON.stringify(this.tidy(t.design,t))===JSON.stringify(this.tidy({},t))},
  // normalize calls this. One that's how it came doesn't need writing down
  rig(o){const t=o.tires;if(!t.design)return;t.design=this.tidy(t.design,t);if(!this.open(o)||this.plain(t))delete t.design},

  /* ---------- what it weighs ---------- */
  // how wide an axle is by itself, without what the wheels stick out
  hubs:(o,x)=>x.track-2*(o.tires.design?.out||0),
  // how much air is in one, in gallons
  gallons(t){const h=(t.size-t.wheel)/2,A=.80*h*t.width*.92;return Math.PI*(t.size+t.wheel)/2*A/231},
  waterLb(t){return this.tidy(t.design,t).water?this.gallons(t)*.5*8.34:0},
  lb(t){const d=this.tidy(t.design,t),F=this.fam(t),meat=d.deep*(1-d.open)/(F.deep*(1-F.open));return tireLb(t)*(1+.17*(meat-1))*PLIES[d.ply].w*(d.bias?.92:1)+(14+t.wheel*1.15)*WHEELS_[d.rim].w+(t.beadlock?19:0)+(d.inner?16:0)+this.waterLb(t)},

  /* ---------- how it grips ---------- */
  // next to one of the same kind that nobody's touched
  feel(t){const d=this.tidy(t.design,t),F=this.fam(t),n=!!d.stud-!!F.stud,l=FEEL.deep.map((_,i)=>Math.pow(d.deep/F.deep,FEEL.deep[i])*Math.pow(d.open/F.open,FEEL.open[i])*Math.pow(d.hard/F.hard,FEEL.hard[i])*Math.pow(1+FEEL.sipe[i],d.sipe-F.sipe)*(n?Math.pow(FEEL.stud[i],n):1)*(d.bias&&i===0?.98:1));l[10]=l[3];return l},
  // stiff sides are like more air. It's what the sim goes by too
  soft(t,psi){return clamp((22-(psi+PLIES[this.tidy(t.design,t).ply].carc-5))/18,-.5,1)},
  // lb: how much is on it. Leave that out and sand's only the rubber against the sand, with nothing sinking
  grips(t,psi=t.psi,lb=0){const g=this.feel(t),s=this.soft(t,psi);return SURF.map((S,i)=>{const v=S.mu*TREAD[t.tread][i]*g[i];return i===2?lb?this.sand(t,psi,lb,v):v:v*(1+(i===0||i===8?.13:i===5||i===4?.3:.17)*s)})},
  /* what a tire's got left in loose sand with this many pounds on it, once it's done pushing the sand out of its own way. Let some air out and it stands on more of it, so it sinks less and there's more to push against.
     The same thing the sim does, on sand that's about in the middle, with the tire slipping a fifth of the time the way it does when it's working. v: how well it'd grip if it didn't sink */
  sand(t,psi,lb,v){const P=2800,N=lb*4.448e-3,R=t.size/2*IN,wid=t.width*IN,o={R,wid},fl=Math.min(N*1e3/this.kv(t,psi),R*.25),firm=6.9*(psi+PLIES[this.tidy(t.design,t).ply].carc),z=goes(LOOSE,P,.55,o,N,fl,firm,1,0);return Math.max(.02,1.16*v*floats(P,wid,print_(o,fl*Math.min(1,P*z/firm)),N)-toil(LOOSE,P,.55,1.25*z)*wid/N)},

  /* ---------- how it sits ----------
     The same 63 springs the sim feels the ground with. k: what one of them pushes back with, for every metre */
  kv(t,psi){const d=this.tidy(t.design,t);return 8500*(psi+PLIES[d.ply].carc)*(t.width*IN/.318)*Math.sqrt(t.size/2*IN/.47)*(d.bias?1.06:1)},
  spring(t,psi){const R=t.size/2*IN,w=t.width*IN,kv=this.kv(t,psi),F=4500*(w/.318)*(R/.47),d=Math.min(F/kv,R*.25);let S=0;for(let i=0;i<RAYS;i++){const e=R-(R-d)/RC[i];if(RC[i]>.3&&e>0)S+=3*e/RC[i]}return F/S},
  rim(t){const R=t.size/2*IN;return Math.min(R*.72,t.wheel*IN/2+.015)},
  // pushed down on something until it's this far off the middle of it. shape(x,z): how high that is. Comes back with how hard it's pushing and how far the worst of it's gone in
  press(t,k,h,shape){const R=t.size/2*IN,w=t.width*IN,rim=this.rim(t),soft=(R-rim)*.8;let N=0,big=0;for(let r=0;r<3;r++)for(let i=0;i<RAYS;i++){const x=ROWS[r]*w,c=RC[i],s=RS[i];if(c<.05)continue;let lo=R*.42,hi=R;if(h-R*c>=shape(x,R*s))continue;for(let q=0;q<11;q++){const m=(lo+hi)/2;if(h-m*c<shape(x,m*s))hi=m;else lo=m}const d=R-(lo+hi)/2;N+=(k*d+(d>soft?k*9*(d-soft):0))/Math.max(.35,c);if(d>big)big=d}return{N,big,soft}},
  // how high the middle of it ends up with this much on it, in newtons
  sit(t,psi,load,shape=()=>0){const k=this.spring(t,psi),R=t.size/2*IN;let lo=this.rim(t)*.8,hi=R+.30;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(this.press(t,k,m,shape).N>load)lo=m;else hi=m}return(lo+hi)/2},
  // how much of it's on flat ground, all the way around the outside of it: [square inches, inches long, inches wide]
  print(t,psi,lb){const R=t.size/2,d=Math.max(.02,R-this.sit(t,psi,lb*LBF_)/IN),L=1.57*Math.sqrt(Math.max(.01,2*R*d-d*d)),W=.80*t.width*clamp(.80+.22*d,0,1.02);return[L*W*.92,L,W]},
  // the heaviest corner of the truck, in pounds
  corner(o){const n=o.axles.length,f=o.frontWeight/100;return n===2?o.weight*Math.max(f,1-f)/2:o.weight/n/2*1.08},

  /* ---------- what it takes ----------
     bead: how hard you can shove it sideways before it comes off the rim. The law says a new truck tire has to take 2,500 lb of that at full pressure, and most of what holds it there is the air */
  bead(t,psi){const d=this.tidy(t.design,t);return t.beadlock||d.inner?1e5:(700+110*psi)*PLIES[d.ply].bead*(d.bias?1.06:1)*Math.pow(t.size*t.width/437,.8)},
  // how much of the truck can come down on one sharp rock before the rim gets there
  pinch(t,psi){const R=t.size/2*IN,k=this.spring(t,psi),soft=(R-this.rim(t))*.8,rock=(x,z)=>{const q=(x*x+z*z)/.0100;return q>=1?-.4:.17*Math.sqrt(1-q)};let lo=this.rim(t)*.7,hi=R+.18;for(let i=0;i<18;i++){const m=(lo+hi)/2;if(this.press(t,k,m,rock).big>soft)lo=m;else hi=m}return this.press(t,k,hi,rock).N/LBF_},
  rimTakes(t){const d=this.tidy(t.design,t);return WHEELS_[d.rim].takes*(t.beadlock?1.35:1)*Math.sqrt(17/t.wheel)},
  // how little air you can get away with: [psi, what stops you]
  low(o){const t=o.tires,c=this.corner(o),least=ok=>{if(ok(1))return 1;let a=1,b=60;if(!ok(b))return b;for(let i=0;i<8;i++){const m=(a+b)/2;if(ok(m))b=m;else a=m}return b},b=least(p=>this.bead(t,p)>=this.grips(t,p)[0]*1.5*c),r=least(p=>this.pinch(t,p)>=.9*c),v=Math.max(b,r);return[Math.ceil(v*2-.05)/2,v<=1?'':b>=r?'bead':'rim',b,r]},

  /* ---------- what it's called ---------- */
  soft_:h=>RUBBERS.find(r=>h<=r[0])[1],
  told(a,b){const l=[],A=this.tidy(a.design,a),B=this.tidy(b.design,b),same=a.tread===b.tread;if(same&&A.deep!==B.deep)l.push(`${B.deep}/32 lugs`);if(same&&Math.abs(A.open-B.open)>.005)l.push(B.open>A.open?'more open tread':'closer tread');if(A.hard!==B.hard&&(same||B.hard!==this.fam(b).hard))l.push(`${B.hard} durometer rubber`);if(A.sipe!==B.sipe&&(same||B.sipe!==this.fam(b).sipe))l.push(B.sipe?'siped':'no sipes');if(A.stud!==B.stud&&(same||B.stud!==!!this.fam(b).stud))l.push(B.stud?'studs':'no studs');if(A.bias!==B.bias)l.push(B.bias?'bias ply':'radials');if(A.ply!==B.ply)l.push(PLIES[B.ply].name.toLowerCase());if(A.rim!==B.rim)l.push(WHEELS_[B.rim].name.toLowerCase()+' wheels');if(A.inner!==B.inner)l.push(B.inner?'inner air locks':'no inner locks');if(A.out!==B.out)l.push(`wheels ${+Math.abs(B.out-A.out).toFixed(2)} in farther ${B.out>A.out?'out':'in'}`);if(A.water!==B.water)l.push(B.water?'water in the tires':'no water in the tires');return l},
  // what it costs for the set, on top of a set that came that way
  cost(t){const d=this.tidy(t.design,t),F=this.fam(t);return Math.round((PLIES[d.ply].cost+WHEELS_[d.rim].cost+(d.hard<F.hard?(F.hard-d.hard)*16:0)+Math.max(0,d.sipe-F.sipe)*40+(d.stud&&!F.stud?90:0)+Math.max(0,d.deep-F.deep)*5+(d.inner?560:0)+(d.out?60+40*Math.abs(d.out):0)+(d.water?20:0))/5)*5},
  // what has to be opened up before you can buy it: [key, tier, what to call it]
  needs(t){const l=[];if(!t.design)return l;const d=this.tidy(t.design,t),F=this.fam(t);if(d.hard<54&&F.hard>=54)l.push(['tr:gum',2,'Sticky rubber']);if(PLIES[d.ply].tier)l.push(['tr:ply'+d.ply,PLIES[d.ply].tier,PLIES[d.ply].name+' tires']);if(WHEELS_[d.rim].tier)l.push(['tr:'+d.rim,WHEELS_[d.rim].tier,WHEELS_[d.rim].name+' wheels']);if(d.inner)l.push(['tr:inner',2,'Inner air locks']);if(d.deep>36&&F.deep<=36)l.push(['tr:deep',1,'Lugs that deep']);return l},

  /* ---------- for the physics ----------
     Only for one somebody's changed. Newtons, metres and radians */
  phys(o){const t=o.tires;if(!t.design||!this.open(o))return null;const d=this.tidy(t.design,t),G=PLIES[d.ply];return{g:this.feel(t),carc:G.carc,stiff:d.bias?1.06:1,side:d.bias?1.08:1,drag:(d.bias?1.12:1)*(1+.15*(d.deep/this.fam(t).deep-1)),locked:!!t.beadlock,/* flat, it's still riding on the little one inside */limp:d.inner?11:0,bead:p=>this.bead(t,p)*LBF_,rim:this.rimTakes(t)*LBF_,cut:G.cut*9200*Math.pow(t.size*t.width/437,.5),bends:d.rim==='steel'}}
};
const LBF_=4.4482216;
if(typeof module!=='undefined')module.exports={Tire,TREADFAM,FEEL,PLIES,WHEELS_,RUBBERS};
