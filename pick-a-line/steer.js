/* What turns the tires, picked a piece at a time: the box and how it's geared, the arms and rods between it and the wheels, the pump, a ram if there is one, and the wheel in your hands. It works out how hard that can push,
   how hard the tires push back, how many turns it takes, how long that is with the motor idling, and how tight it all goes around. Inches, pounds, psi and gallons a minute in the file. Newton metres and radians going out.
   Everything in here is a trade. Gear it lower and it's easier, but you're winding the wheel all day. Put a bigger ram on it and it'll shove a boulder out of the way, slowly, unless the pump's bigger too. */
"use strict";

/* what's at the bottom of the column. vol: cubic inches of oil it moves for every radian, which is also how many inch pounds it makes from every psi. None means it's all you.
   good: how much of what your arms put in comes out the other end. a, b: how low and how tall you can gear it. swing: how far the arm on it moves, in degrees */
const STEERBOX={cam:{name:'Cam and lever',vol:0,good:.52,a:12,b:18,of:14,swing:84,lb:17,cost:0,say:'A peg riding in a groove. It’s what they had in 1948, and the groove always wears out in the middle, right where you drive.'},
  ball:{name:'Manual box',vol:0,good:.80,a:16,b:32,of:24,swing:90,lb:21,cost:60,say:'A worm with a row of steel balls rolling in it. There’s nothing in it to leak and nothing to break. The rest is up to your arms.'},
  rack:{name:'Rack and pinion',rack:1,vol:0,good:.88,a:11,b:22,of:15,lb:13,cost:170,say:'A gear on a bar that slides side to side. It’s quick and light, and when a tire hits a rock your thumbs find out.'},
  power:{name:'Power box',vol:9.4,good:.62,a:12,b:20,of:14,swing:90,lb:33,cost:140,say:'The nut that runs up and down the worm is a piston too, so oil does most of the pushing.'},
  big:{name:'One ton box',vol:16,good:.55,a:13,b:22,of:16,swing:94,lb:49,cost:420,tier:1,say:'The same thing with a piston as big as a soup can. It pushes a lot harder, and it’s slow if the pump can’t fill it.'},
  orbit:{name:'Orbital valve',full:1,vol:0,good:0,a:4,b:16,of:9,lb:12,cost:430,tier:2,say:'Turning the wheel measures out oil to a ram. There’s nothing else between you and the tires. Lose the pump and you’ve lost all of it.'}};
/* how the push gets from the arm to the tires. up: how many inches higher the rods ride. bend: how well they put up with being hit */
const DRAGS={y:{name:'Inverted Y',bend:.9,cost:0,lb:0,say:'One long rod to the far tire, with a short one hanging off of it for the near one. Every time the axle moves, the tires toe in or out a little. Lift it and that gets a lot worse.'},
  push:{name:'Push and pull',bend:.9,cost:0,lb:0,say:'The box is out on the rail and its rod runs front to back. It came on old leaf spring trucks. Flex it and it steers itself.'},
  cross:{name:'Crossover',bend:1,cost:190,lb:9,say:'A rod straight across to the far knuckle, and one solid bar between the tires. What most people end up with.'},
  high:{name:'High steer',bend:1.1,up:5,cost:640,lb:18,tier:1,say:'Arms on top of the knuckles, so both rods are up out of the rocks and the long one runs nearly flat.'}};
/* the pump. psi: as hard as it pushes before a valve lets go. low, top: gallons a minute at an idle and wound out */
const SQUEEZE={none:{name:'No pump',psi:0,low:0,top:0,lb:0,cost:0,say:'Nothing to whine, nothing to boil over, no help.'},stock:{name:'Stock pump',psi:1250,low:1.5,top:2.6,lb:9,cost:70,say:'Made for stock tires. At an idle, against a rock, it runs out.'},
  flow:{name:'High flow pump',psi:1500,low:2.7,top:4.6,lb:11,cost:240,say:'More oil at an idle, and an idle’s where you always are when you need it.'},race:{name:'Race pump',psi:1750,low:3.4,top:6.8,lb:9,cost:620,tier:2,say:'Big rams drink a lot. This one keeps up.'},
  electric:{name:'Electric pump',psi:1350,low:3.1,top:3.1,lb:16,cost:760,tier:1,say:'It runs off the battery, so it doesn’t care if the motor’s screaming or stalled.'}};
const RAMBORE=[1.5,3.5];
// how much hotter than the day the fluid can get before it foams up, in degrees C
const BOILUP=110;
// where you'd be asking for it. mu: how hard the ground holds on. still: how much of the scrubbing you're doing, next to turning them standing still. wedge: one tire's shoved up against something
const ASKING=[{id:'roll',name:'Rolling',say:'rolling along',mu:.72,still:.16},{id:'dirt',name:'Sitting on dirt',say:'sitting still on dirt',mu:.60,still:1},{id:'rock',name:'Sitting on rock',say:'sitting still on rock',mu:.92,still:1},{id:'jam',name:'Wedged',say:'wedged against a rock',mu:.92,still:1,wedge:1}];

const Steer={
  // a skid steer hasn't got any, and tracks and floating tubs turn some other way
  open:o=>o.steering!=='skid'&&!/all|long/.test(o.tires.track)&&o.body.style!=='tub'&&o.axles.some(a=>a.steer),made:o=>!!o.helm,
  // the axle it turns, how long the arms on its knuckles are, and what one front tire's carrying
  axle:o=>o.axles.find(a=>a.steer>0)||o.axles.find(a=>a.steer)||o.axles[0],arm(o){return{'toyota 8':6,'dana 30':6,'dana 44':6.5,'dana 60':7.25,rockwell:9,portal:7.5,'dana 80':7.5}[axleKind(this.axle(o).name)]||6.5},
  turned:o=>o.axles.filter((a,i)=>a.steer&&(i<o.axles.length/2)),on(o){const n=Math.ceil(o.axles.length/2);return o.weight*o.frontWeight/100/n/2},
  /* what a truck like this would've come with. of: which of the ones on the truck's own page it is */
  from(o){const of=o.steering,s=o.body.style,lb=this.on(o),t=o.tires.size,A=this.axle(o),arm=this.arm(o),volt=o.engine.kind==='electric'||o.engine.kind==='hydraulic',split=A.suspension.type==='independent',leaf=A.suspension.type.startsWith('leaf');
    const box=of==='full hydro'?'orbit':of==='manual'?s==='flatfender'?'cam':s==='kei'||s==='buggy'||split?'rack':'ball':split&&lb<900?'rack':lb>1900?'big':'power',d={of,box,ratio:STEERBOX[box].of,pit:arm,drag:t>=35||A.portal?'cross':leaf&&(s==='pickup'||s==='flatfender')?'push':'y',pump:of==='manual'?'none':volt?'electric':of==='full hydro'||t>=37?'flow':'stock',ram:of==='full hydro'?2.5:0,wheel:s==='buggy'?13:s==='cabover'?19:s==='flatfender'?17:15,cast:6,damp:of==='assist'&&(t>=33||s!=='kei'&&box!=='rack')};
    if(STEERBOX[box].rack||STEERBOX[box].full)delete d.drag;
    // whoever built it put in as much ram as it takes to turn the tires sitting still
    if(of!=='manual')while(d.ram<RAMBORE[1]&&this.push(o,{},d)<this.takes(o,'rock',d)*1.1)d.ram=d.ram?d.ram+.25:RAMBORE[0];if(box==='orbit')d.ratio=clamp(Math.round(d.ram*d.ram*1.75),4,16);return d},
  tidy(q,o){const S=this.from(o),d=q&&typeof q==='object'&&(!q.of||q.of===S.of)?q:{},num=(v,a,b,c,st)=>Number.isFinite(v)?+(Math.round(clamp(v,b,c)/st)*st).toFixed(2):a,box=d.box in STEERBOX?d.box:S.box,B=STEERBOX[box],arm=this.arm(o),r={...(d.coat in AXPAINT&&d.coat!=='bare'?{coat:d.coat}:{}),of:S.of,box,ratio:num(d.ratio,box===S.box?S.ratio:B.of,B.a,B.b,.5)};
    if(!B.full&&!B.rack)r.pit=num(d.pit,S.pit??arm,arm-1.5,arm+2.5,.25);if(!B.full&&!B.rack)r.drag=d.drag in DRAGS?d.drag:S.drag||'cross';if(r.drag==='high'&&!this.flat(o))r.drag='cross';r.pump=d.pump in SQUEEZE?d.pump:S.pump;r.ram=d.ram===0?0:num(d.ram,S.ram,RAMBORE[0],RAMBORE[1],.25);if(B.full){if(!r.ram)r.ram=S.ram||2.5;if(r.pump==='none')r.pump='stock'}else if(r.pump==='none')r.ram=0;/* and a pump with nothing to push doesn't get bolted on */else if(!B.vol&&!r.ram)r.pump='none';
    r.wheel=num(d.wheel,S.wheel,10,20,.5);r.cast=num(d.cast,S.cast,0,12,.5);if(!B.full){if(d.damp??S.damp)r.damp=true;/* taking one off that it came with has to be written down */else if(S.damp)r.damp=false}if(d.cool)r.cool=true;return r},
  // the knuckles that have a flat place on top to bolt an arm to
  flat(o){const k=axleKind(this.axle(o).name);return this.axle(o).suspension.type!=='independent'&&!['dana 30','dana 35'].includes(k)},
  // which one of the truck's own page this counts as
  kind:d=>STEERBOX[d.box].full?'full hydro':d.pump==='none'?'manual':'assist',
  plain(o){return JSON.stringify(this.tidy(o.helm,o))===JSON.stringify(this.tidy({},o))},
  // normalize calls this. One that's how it came doesn't need writing down
  rig(o){if(!o.helm)return;if(!this.open(o)){delete o.helm;return}o.helm=this.tidy(o.helm,o);if(this.plain(o))delete o.helm},

  /* ---------- what's between you and the tires ----------
     k: how much shorter the arm on the box is than the ones on the knuckles. That multiplies the push, and the box has to swing that much farther */
  gear(o,d=this.tidy(o.helm,o)){const B=STEERBOX[d.box],arm=this.arm(o),k=B.rack||B.full?1:arm/d.pit;return{B,arm,k,all:B.full?0:d.ratio*k,/* square inches of ram, less its own rod. Every axle that steers up front has one */area:d.ram?d.ram*d.ram*.785*(B.full?.66:.86)*Math.max(1,this.turned(o).length):0}},
  // how far it really turns, in degrees. A box can only swing its arm so far
  lock(o,d=this.tidy(o.helm,o)){const{B,k}=this.gear(o,d);return B.swing?Math.min(o.steerAngle,B.swing/2/k):o.steerAngle},
  // turns of the wheel from one side all the way to the other
  turns(o,d=this.tidy(o.helm,o)){const{B,arm,all,area}=this.gear(o,d),a=this.lock(o,d)*2;return B.full?a*DEG*area*arm/d.ratio:a*all/360},
  /* foot pounds at the knuckles, both together. rev: how far up the tach. off: the motor's not running. arms: how hard you're pulling, in pounds */
  push(o,{rev=0,off=false,arms=45}={},d=this.tidy(o.helm,o)){const{B,arm,k,all,area}=this.gear(o,d),P=SQUEEZE[d.pump],psi=off&&d.pump!=='electric'?0:P.psi*(d.pump==='electric'?1:lerp(.86,1,clamp(rev/.25,0,1))),you=B.full?0:arms*d.wheel/24*all*(B.vol&&!psi?B.good*.62:B.good);return you+psi*B.vol*k*.92/12+psi*area*arm*.93/12},
  /* and how much of it the tires take. A tire that isn't rolling has to be scrubbed around in place, so what counts is how much is sitting on it, how big the flat spot is, and how well it's stuck down.
     Lock the front axle and the two of them fight each other too */
  // how far out from the middle of the flat spot the scrubbing happens, on average, in inches
  flatspot(o,psi=o.tires.psi){const W=this.on(o),[,L,w]=Tire.print(o.tires,psi,W);return .27*Math.hypot(L,w)*Math.sqrt(clamp(W/(psi+3)/(L*w),.12,1))},
  takes(o,id,d=this.tidy(o.helm,o),psi=o.tires.psi){const q=ASKING.find(a=>a.id===id)||ASKING[2],n=Math.max(1,this.turned(o).length),W=this.on(o),R=o.tires.size/2,r=this.flatspot(o,psi),lock=['welded','spool','auto'].includes(this.axle(o).diff)?1.25:1,one=q.mu*W*r/12*q.still*lock*(1+.02*(d.cast-6))+W*.02;return n*2*one+(q.wedge?W*.9*R*.42/12:0)},
  // how fast the tires come around, in radians a second. It goes as fast as you can wind it or as fast as the pump can fill it, whichever's slower
  speed(o,rev=0,d=this.tidy(o.helm,o)){const{B,arm,k,all,area}=this.gear(o,d),P=SQUEEZE[d.pump],gpm=lerp(P.low,P.top,smooth(.12,.55,rev)),oil=B.vol*k+area*arm,wind=3*Math.PI*Math.sqrt(15/d.wheel),you=B.full?wind/2/Math.PI*d.ratio/(area*arm):wind/all*(d.pump==='none'?clamp(1-this.takes(o,'roll',d)/Math.max(1,this.push(o,{},d)),.25,1)*.92:1);return oil&&P.psi?Math.min(you,gpm*3.85/oil):you},
  // seconds from one side to the other
  secs(o,rev=0,d=this.tidy(o.helm,o)){return this.lock(o,d)*2*DEG/this.speed(o,rev,d)},
  // feet across, from the outside of the tire that goes the farthest around
  circle(o,d=this.tidy(o.helm,o),P){P??=toPhysics(o);const a=P.axles.find(q=>q.steer>0)||P.axles[0],L=Math.abs(a.z-P.pivot),r=this.lock(o,d)*DEG,c=1/Math.tan(r)+a.track/2/L;return 2*(L*Math.sqrt(1+c*c)+P.wid/2)/.3048},
  /* how many degrees the tires turn themselves for every inch the axle moves. The rod and the axle swing in different circles, and the steeper the rod is the worse they disagree */
  bump(o,d=this.tidy(o.helm,o)){if(!d.drag)return 0;const A=this.axle(o),leaf=A.suspension.type.startsWith('leaf'),R=o.tires.size/2,up=Math.max(0,o.belly+3-R-(DRAGS[d.drag].up||0)),L=d.drag==='push'?20:36,rod=up/L,bar=leaf?0:rod*.72,k={y:1.35,push:1.1,cross:.75,high:.75}[d.drag];return Math.abs(rod-bar)*k/this.arm(o)/DEG*.55+(d.drag==='push'?.35:0)},
  /* how close it is to death wobble. Past 1, something'll set it off on the highway: big heavy tires, not enough caster, loose old rods and no damper */
  wobble(o,d=this.tidy(o.helm,o)){const A=this.axle(o),rod=A.design?.rod,c=d.cast,B=STEERBOX[d.box];if(B.full)return .3;return .64*Math.pow(wheelLb(o.tires)/62,.55)*Math.sqrt(o.tires.size/31)*(c<5?1+(5-c)*.11:c>8?1+(c-8)*.07:1)*(d.damp?.66:1)*(B.rack?.8:{y:1.14,push:1.12,cross:1,high:.92}[d.drag])*(rod==='dom'?.94:rod==='alloy'?.9:1.03)},

  /* all the push that isn't turning anything turns into heat. kw: how much of it, idling and wound out, with the pump against its valve. C: how much there is to warm up. h: how fast it cools off */
  juice(o,d=this.tidy(o.helm,o)){const P=SQUEEZE[d.pump],a=this.gear(o,d).area,race=d.pump==='race';return{kw:[P.low,P.top].map(g=>P.psi*g*.000435),C:3.6+a*.45+(race?1.6:0),h:.0125+(race?.003:0)+(d.cool?.036:0)}},
  // how many minutes you could hold it against the stop before the fluid boils. 0 if it never would
  boils(o,d=this.tidy(o.helm,o),rev=.3){const q=this.juice(o,d),up=lerp(q.kw[0],q.kw[1],smooth(.12,.55,rev))/q.h;return up>BOILUP?-q.C/q.h*Math.log(1-BOILUP/up)/60:0},

  /* what the sim needs, in its own units. Only for ones somebody's opened up. The rest go the way they always have.
     rate: how fast it can come around, idling and wound out, sped up by as much as the ones on the truck's page are */
  phys(o,was={manual:.62,assist:.95,'full hydro':1.25}[o.steering]){if(!o.helm||!this.open(o))return null;const d=this.tidy(o.helm,o),S=this.tidy({},{...o,helm:null}),k=was/this.speed(o,.45,S),f=1.35582,G=this.gear(o,d),W=this.on(o),hands=this.push(o,{off:true},{...d,pump:d.pump==='electric'?'none':d.pump,ram:0}),r=this.flatspot(o)*IN;
    return{rate:[0,.15,.3,.45,.7,1].map(q=>Math.max(.10,this.speed(o,q,d)*k)),hands:hands*f,oil:[(this.push(o,{},d)-(G.B.full?0:this.push(o,{},{...d,pump:'none',ram:0})))*f,(this.push(o,{rev:1},d)-(G.B.full?0:this.push(o,{},{...d,pump:'none',ram:0})))*f].map(v=>Math.max(0,v)),volt:d.pump==='electric',pump:d.pump!=='none',juice:this.juice(o,d),scrub:r,load:W*4.44822,lock:['welded','spool','auto'].includes(this.axle(o).diff)?1.25:1,arm:.085+.02*Math.max(0,o.tires.width-10)/2.5,cast:1+.02*(d.cast-6),bump:Math.max(0,this.bump(o,d)-this.bump(o,S))*DEG/IN,wob:this.wobble(o,d),tie:(d.drag?DRAGS[d.drag].bend/DRAGS[S.drag||'cross'].bend:1)}},

  // what somebody at the shop would say about it. How bad, and what
  notes(o,d=this.tidy(o.helm,o)){const l=[],B=STEERBOX[d.box],rock=this.takes(o,'rock',d),idle=this.push(o,{},d),s=this.secs(o,0,d),w=this.wobble(o,d);if(w>1)l.push([w>1.25?2:1,`It’ll get death wobble past 45 or so. ${d.cast<5?'More caster':d.damp?'Lighter tires':'A damper'} would settle it down.`]);if(idle<this.takes(o,'dirt',d))l.push([2,'You can’t turn these tires sitting still. You’d have to roll it a little every time.']);else if(idle<rock)l.push([1,d.pump==='none'?'Sitting still on rock, you won’t be able to turn it. Roll a little first.':'At an idle it can’t turn the tires on rock. Rev it, or put more pump on it.']);
    if(s>4.2&&SQUEEZE[d.pump].psi)l.push([1,`At an idle it takes ${s.toFixed(1)} seconds to go from one side to the other. That ram wants a bigger pump.`]);if(this.bump(o,d)>.9)l.push([1,'Every time the front axle moves, it steers itself. A flatter drag link would stop that.']);if(B.full&&d.pump!=='electric')l.push([0,'If the motor quits, so does the steering.']);return l},

  /* ---------- what it weighs, what it's called, what it costs ---------- */
  parts(d){const B=STEERBOX[d.box];return B.lb+(d.drag?DRAGS[d.drag].lb+12:0)+SQUEEZE[d.pump].lb+(d.ram?5+d.ram*d.ram*(B.full?2.7:1.6):0)+(d.damp?4:0)+(d.cool?6:0)+d.wheel*.26},lb(o,d=this.tidy(o.helm,o)){return this.parts(d)},
  line(d){const B=STEERBOX[d.box];return B.full?`Full hydraulic, ${+d.ram.toFixed(2)} inch ram`:`${B.name}, ${+d.ratio} to 1${d.ram?`, ${+d.ram.toFixed(2)} inch ram`:''}`},
  told(a,b){const l=[],A=this.tidy(a.helm,a),B=this.tidy(b.helm,b),X=STEERBOX[B.box];if(A.box!==B.box)l.push(X.full?'full hydraulic steering':`${/^One/.test(X.name)?'a one ton':'a '+X.name.toLowerCase().replace(/ box$/,'')} ${X.rack?'':'steering box'}`.trim());if(A.ratio!==B.ratio&&A.box===B.box)l.push(X.full?`${+B.ratio} cubic inch valve`:`${+B.ratio} to 1 steering`);if((A.pit||0)!==(B.pit||0)&&A.pit&&B.pit)l.push(`${+B.pit} inch pitman arm`);
    if((A.drag||0)!==(B.drag||0)&&B.drag)l.push(DRAGS[B.drag].name.toLowerCase().replace(/^push and pull$/,'push and pull steering'));if(A.pump!==B.pump)l.push(B.pump==='none'?'no steering pump':(B.pump==='stock'?'stock steering pump':DRAGS&&SQUEEZE[B.pump].name.toLowerCase().replace('pump','steering pump')));if(A.ram!==B.ram)l.push(B.ram?`${+B.ram.toFixed(2)} inch ram`:'no ram');if(A.wheel!==B.wheel)l.push(`${+B.wheel} inch steering wheel`);if(A.cast!==B.cast)l.push(`${+B.cast}° caster`);if(!!A.damp!==!!B.damp)l.push(B.damp?'steering damper':'no steering damper');if(!!A.cool!==!!B.cool)l.push(B.cool?'steering cooler':'no steering cooler');if((A.coat||'')!==(B.coat||''))l.push(B.coat?`${AXPAINT[B.coat][1].toLowerCase()} steering rods`:'bare steering rods');return l},
  bill(a,b){const S=this.tidy(a.helm,a),d=this.tidy(b.helm,b),l=[],add=(n,c)=>{if(c>0)l.push([n,Math.round(c)])},B=STEERBOX[d.box];if(d.box!==S.box)add(B.name,B.cost||40);else if(d.ratio!==S.ratio)add(B.full?'Different valve':'Different gears in the box',130);if(d.pit&&S.pit&&d.pit!==S.pit)add('Pitman arm',55);if(d.drag&&d.drag!==S.drag)add(DRAGS[d.drag].name+' steering',DRAGS[d.drag].cost||60);if(d.pump!==S.pump)add(SQUEEZE[d.pump].name,SQUEEZE[d.pump].cost);if(d.ram&&d.ram!==S.ram)add(`${+d.ram.toFixed(2)} inch ram`,(B.full?210:120)+d.ram*d.ram*(B.full?34:26));if(d.wheel!==S.wheel)add('Steering wheel',70);if(d.cast!==S.cast)add('New caster',90);if(d.damp&&!S.damp)add('Steering damper',60);if(d.cool&&!S.cool)add('Fluid cooler',85);if(d.coat!==S.coat&&d.coat)add('Paint on the rods',15);return l},
  needs(o){if(!o.helm)return[];const d=this.tidy(o.helm,o),S=this.tidy({},{...o,helm:null}),l=[],add=(k,t,n)=>{if(t)l.push({k:'st:'+k,tier:t,name:n})};if(d.box!==S.box)add('box-'+d.box,STEERBOX[d.box].tier,STEERBOX[d.box].name);if(d.drag!==S.drag&&d.drag)add('drag-'+d.drag,DRAGS[d.drag].tier,DRAGS[d.drag].name);if(d.pump!==S.pump)add('pump-'+d.pump,SQUEEZE[d.pump].tier,SQUEEZE[d.pump].name);if(d.ram>S.ram)add('ram-'+(d.ram>2.5?'big':'small'),d.ram>2.5?2:1,d.ram>2.5?'Big steering rams':'Steering rams');return l}
};
if(typeof module!=='undefined')module.exports={Steer,STEERBOX,DRAGS,SQUEEZE};
