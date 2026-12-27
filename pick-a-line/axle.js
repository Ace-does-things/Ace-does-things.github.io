/* Building an axle out of choices. What each housing is, what fits in it, and how much every piece takes before it lets go. The numbers are the ones people have measured:
   shafts and joints from the axle breaking machines (Bobby Long's, Randy's), ring gears from Dana's own ratings, tubes from their size and wall. No drawing and no browser.
   A design hangs on an axle as `design`. The gear ratio, the diff and the width stay where they always were, on the axle itself. */
"use strict";

/* ring: inches across the ring gear. tube: outside and wall, in inches. low pinion or high. spl: the shafts that fit it, front and then rear, what it came with first.
   ends: what's out at the wheels, front and rear. joint: what turns the corner up front, and what it takes in ft-lb with the wheels straight.
   shave: how much you can cut off the bottom. bear: how well the pinion's held. drop: the gears come out the front in one piece, or out the top */
const HOUSES={
  'toyota 8':{name:'Toyota 8 inch',ring:8,tube:[2.6,.22],spl:{f:['27','30'],r:['30']},ends:['ball','semi'],joint:['Birfield',4200],cvs:1,lugs:6,bear:1.08,build:'drop',high:1,at:[3.73,4.1,4.3,4.56,4.88,5.29,5.71],say:'Light, simple and tougher than it looks. The front ones hide a Birfield.'},
  'dana 30':{name:'Dana 30',ring:7.2,tube:[2.5,.25],spl:{f:['27','30'],r:['27']},ends:['open','semi'],joint:['297 joint',4600],lugs:5,pin:'high',high:1,at:[3.07,3.55,3.73,4.1,4.56,4.88,5.13],say:'What came under the front of every Cherokee.'},
  'dana 35':{name:'Dana 35',ring:7.58,tube:[2.63,.25],spl:{f:['27'],r:['27','30']},ends:['open','semi'],joint:['297 joint',4600],lugs:5,at:[3.07,3.55,3.73,4.1,4.56,4.88],say:'Everybody’s first broken axle.'},
  'chrysler 8.25':{name:'Chrysler 8.25',ring:8.25,tube:[3,.25],spl:{f:['29'],r:['29']},ends:['open','semi'],joint:['297 joint',4900],lugs:5,at:[3.07,3.55,3.73,4.1,4.56,4.88],say:'The good one, if yours came with it.'},
  'dana 44':{name:'Dana 44',ring:8.5,tube:[2.75,.25],spl:{f:['30','35'],r:['30','35']},ends:['open','semi'],joint:['760 joint',5400],lugs:5,high:1,shave:.5,at:[3.07,3.55,3.73,4.1,4.3,4.56,4.88,5.13,5.38,5.89],say:'The one everything else gets compared to.'},
  'ford 8.8':{name:'Ford 8.8',ring:8.8,tube:[3.25,.25],spl:{f:['31','35'],r:['31','35']},ends:['open','semi'],joint:['760 joint',6000],lugs:5,shave:.5,at:[3.07,3.55,3.73,4.1,4.56,4.88,5.13],say:'Out of an Explorer, with disc brakes already on it.'},
  'ford 9':{name:'Ford 9 inch',ring:9,tube:[3,.25],spl:{f:['31','35'],r:['31','35','40']},ends:['open','semi'],joint:['760 joint',5400],lugs:5,bear:1.08,build:'drop',high:1,shave:.6,at:[3.07,3.55,3.73,4.1,4.56,4.88,5.13,5.38,5.71],say:'The whole middle unbolts and comes out the front. The pinion’s held on both sides.'},
  'dana 60':{name:'Dana 60',ring:9.75,tube:[3.125,.4],spl:{f:['35','40'],r:['35','40']},ends:['king','full'],joint:['1480 joint',8700],lugs:8,high:1,shave:.9,at:[3.55,3.73,4.1,4.3,4.56,4.88,5.13,5.38,5.86,6.17,7.17],say:'One ton. The front ones cost more than the truck they came out of.'},
  '14 bolt':{name:'14 bolt',ring:10.5,tube:[3.5,.5],spl:{f:['c30','40'],r:['c30','40']},ends:['king','full'],joint:['1480 joint',8700],lugs:8,bear:1.1,shave:1.4,at:[3.73,4.1,4.56,4.88,5.13,5.38],say:'Heavy, cheap and nearly impossible to hurt. It hangs low until you cut the bottom off.'},
  'dana 80':{name:'Dana 80',ring:11.25,tube:[4,.5],spl:{f:['37','40'],r:['37','40']},ends:['king','full'],joint:['1550 joint',12800],lugs:8,shave:1.1,at:[3.55,3.73,4.1,4.3,4.56,4.88,5.13,5.38],say:'A dually’s back axle. You’d have to want one.'},
  rockwell:{name:'Rockwell',ring:11.5,tube:[4.5,.45],spl:{f:['16','big'],r:['16','big']},ends:['ball','full'],joint:['Rzeppa joint',21500],cvs:1,lugs:10,build:'top',at:[6.72],most:36000,say:'From under an army deuce and a half. Gears on top, two of them in a row, so there’s hardly anything hanging down.'},
  portal:{name:'Portals',ring:8.7,tube:[3.4,.4],spl:{f:['8'],r:['8']},ends:['box','box'],joint:['Joint in the box',14500],cvs:1,lugs:6,hub:2.133,at:[7.56,6.53],say:'Gears out at the wheels lift the whole axle up over them. The shafts only see half the twist.'},
  custom:{name:'Your own',ring:8.6,tube:[3,.3],spl:{f:['31','35','40'],r:['31','35','40']},ends:['open','full'],joint:['Joint',6000],lugs:6,high:1,at:[3.07,3.55,3.73,4.1,4.3,4.56,4.88,5.13,5.38,5.71]}};
// a shaft's strength goes by its diameter cubed, so a little more is a lot more
const SPLINES={8:{n:8,d:1.5},16:{n:16,d:1.62},27:{n:27,d:1.16},29:{n:29,d:1.21},30:{n:30,d:1.31},31:{n:31,d:1.32},35:{n:35,d:1.5},37:{n:37,d:1.58},40:{n:40,d:1.71},c30:{n:30,d:1.56},big:{n:46,d:2}};
/* twist: how far one winds up before it breaks, in degrees. Good steel gives a long warning */
const STEELS={stock:{name:'Carbon steel',say:'What it came with. Twists a little, then it’s two shafts.',k:1,twist:38,cost:0,tier:0},cro:{name:'4340 chromoly',say:'Half again as strong. It’ll wind up like a rope before it goes.',k:1.42,twist:130,cost:460,tier:1},m300:{name:'300M',say:'What they make landing gear from. Priced like it.',k:1.75,twist:110,cost:1050,tier:2}};
/* loss: how much of it goes away with the wheels cranked all the way over. A U-joint gives up a lot. A CV hardly notices */
const CORNERS={stock:{k:1,cost:0,tier:0,say:'Holds fine straight ahead. It’s when you’re turned and wedged that they go.'},forged:{name:'760 joint',say:'Same size, forged cold. A cheap fix.',k:1.17,cost:45,tier:0},super:{name:'Bushing joint',say:'No needles in it to crush, just bronze and grease. The ears go before it does.',hold:10500,big:16000,loss:.3,lb:2,cost:480,tier:1},
  cv:{name:'Chromoly Birfield',say:'Same joint, much better steel.',hold:8200,k:1.8,loss:.15,cost:560,tier:1},rcv:{name:'CV shafts',say:'Six big balls in a cage. Turns smooth at any angle and gives up almost nothing.',hold:11500,big:19000,k:2.2,loss:.06,lb:9,cost:1400,tier:2}};
const TUBES={stock:{name:'As it came',say:'Fine on the ground. Not fine coming down out of the air.',k:1,lb:0,cost:0,tier:0},sleeve:{name:'Sleeved',say:'A second tube pressed inside the first. You’d never know it’s there.',k:1.55,lb:24,cost:140,tier:0},heavy:{name:'Half inch wall',say:'Cut the old tubes off and weld on thicker ones.',k:1.95,lb:46,cost:420,tier:1},truss:{name:'Trussed',say:'A bridge welded over the top. Somewhere to hang links, too.',k:3.1,lb:40,cost:260,tier:1}};
const TIERODS={stock:{name:'Stock',say:'A long skinny tube, down where the rocks are.',k:1,lb:0,cost:0,tier:0},dom:{name:'Heavy wall',say:'An inch and a half across, quarter inch wall.',k:2.2,lb:9,cost:95,tier:0},alloy:{name:'Solid aluminum',say:'Two inches of 7075. Bends like a bow and comes back.',k:3,lb:5,cost:240,tier:1}};
const PINIONS={low:{name:'Low pinion',say:'The driveshaft comes in under the middle.'},high:{name:'High pinion',say:'Turned upside down, so the driveshaft comes in up high. Up front it pushes on the strong side of the teeth, too.',cost:450,tier:1}};
// how good each kind of diff is at staying in one piece, next to the ring gear it's bolted to
const CASES={open:.9,lsd:.9,selectable:1.05,auto:1,welded:.94,spool:1.3};
const TEETH={3.07:[43,14],3.55:[39,11],3.73:[41,11],4.1:[41,10],4.3:[43,10],4.56:[41,9],4.88:[39,8],5.13:[41,8],5.29:[37,7],5.38:[43,8],5.71:[40,7],5.86:[41,7],5.89:[53,9],6.17:[37,6],7.17:[43,6]};
const AXPAINT={black:['#2b2e30','Black'],bare:['#6b6a64','Bare'],grey:['#7c8284','Gray'],red:['#8a4438','Red'],orange:['#b5633a','Orange'],yellow:['#b8923f','Yellow'],blue:['#41606f','Blue'],green:['#5d6b4b','Green']};

const Axle={
  kind:a=>axleKind(a.name),
  house(a){return HOUSES[this.kind(a)]||HOUSES.custom},
  // can you build this one yourself? Needs one housing across, with a shaft in it
  open:a=>a.driven!==false&&a.suspension.type!=='independent'&&!a.suspension.parts?.some(p=>p.part==='a-arms'||p.part==='swing arm'||p.part==='beam'),
  // does it steer? If it does there's a joint at each end
  turns:a=>!!a.steer,
  shafts(a){return this.house(a).spl[this.turns(a)?'f':'r']},
  joints(a){const H=this.house(a);return H.cvs?['stock','cv','rcv']:H.joint[0]==='297 joint'?['stock','forged','super','rcv']:['stock','super','rcv']},
  /* keeps every choice possible for the housing it's in. base: a shaft and a weight that weren't the usual ones for its kind */
  tidy(q,a){const H=this.house(a),d=q&&typeof q==='object'?q:{},o={spl:this.shafts(a).includes(String(d.spl))?String(d.spl):this.shafts(a)[0],steel:d.steel in STEELS?d.steel:'stock',tubes:d.tubes in TUBES?d.tubes:'stock',pin:H.high&&d.pin in PINIONS?d.pin:H.pin||'low'};
    if(this.turns(a)){o.joint=this.joints(a).includes(d.joint)?d.joint:'stock';o.rod=d.rod in TIERODS?d.rod:'stock'}if(H.shave&&d.shave)o.shave=true;if(d.coat in AXPAINT)o.coat=d.coat;if(Array.isArray(d.base)&&d.base.length===2&&d.base.every(v=>v>0&&v<1e5))o.base=d.base.map(Number);return o},
  // the stock numbers for this kind of axle at this end: one shaft in ft-lb, and what it weighs
  came(a,front){const K=AXLES[this.kind(a)];return[front?K.f:K.r,K.lb[front?0:1]]},
  /* a design for an axle that hasn't got one, the way it is right now */
  from(a,front){const c=this.came(a,front),d={};if(Math.abs(a.shaft-c[0])>1||Math.abs(a.weight-c[1])>1)d.base=[a.shaft,a.weight];return this.tidy(d,a)},
  plain(d,a){const s=this.tidy({base:d.base},a);return Object.keys({...d,...s}).every(k=>k==='coat'||JSON.stringify(d[k])===JSON.stringify(s[k]))},
  teeth(g){const t=TEETH[g];if(t)return t;let b=[41,10],e=9;for(let p=17;p>4;p--){const r=Math.round(g*p);if(r>54||r<33)continue;const x=Math.abs(r/p-g)+Math.abs(r-41)*.0015;if(x<e){e=x;b=[r,p]}}return b},
  // the ring and pinion inside a set of portals or a two-step Rockwell only do part of the gearing
  inner(a){return a.gear/this.outer(a)},
  // how much of it happens after the shafts. Anything past about seven to one has gears out at the hubs, whatever it's called
  outer(a){const H=this.house(a);return H.hub||(H.build==='top'?1:a.gear>7.3?a.gear>14?4:2.2:1)},

  /* ---------- how much each piece takes ----------
     All in ft-lb at the wheel, except tube (the bending it takes, in newton metres) and tie (newtons of shove at the tire).
     shaft: one shaft. joint: with the wheels straight, and `loss` is the share that goes away at full lock. ring and diff: what the whole axle can put out */
  limits(a,front){const H=this.house(a),d=a.design?this.tidy(a.design,a):null,s0=d?.base?.[0]??(a.design?this.came(a,front)[0]:a.shaft),q=d||{},S=STEELS[q.steel||'stock'],spl=this.shafts(a),d0=SPLINES[spl[0]].d,dd=SPLINES[q.spl||spl[0]].d,shaft=s0*Math.pow(dd/d0,3)*S.k,o={shaft,twist:S.twist};
    if(this.turns(a)){const kind=q.joint||'stock',J=CORNERS[kind],j0=Math.max(s0*1.04,H.joint[1]),big=j0>7000;o.joint=J.hold&&!H.cvs?Math.max(big?J.big:J.hold,j0*1.25):J.hold&&H.ring<8.5?Math.max(J.hold*(kind==='rcv'?.84:1),j0*1.25):j0*J.k;o.loss=J.loss??1-.65*s0/j0}
    const D=H===HOUSES.custom?Math.cbrt(Math.max(shaft*2.3,3e3)/14.5):H.ring,k=H.most||14.5*D**3*(H.bear||1)*this.outer(a),N=H.build==='top'?10:this.teeth(this.inner(a))[1],pin=q.pin||H.pin||'low',cut=H.build==='top'||H.hub?1:(front?pin==='high':pin==='low')?1:.83;
    o.ring=k*Math.pow(Math.min(N,15)/10,.6)*cut;o.diff=k*(CASES[a.diff]??1);const[od,w]=H.tube,Z=Math.PI*(od**4-(od-2*w)**4)/(32*od);o.tube=Z*7e4*.112985*TUBES[q.tubes||'stock'].k*(H===HOUSES.custom?clamp(a.weight/300,.3,4):1);o.rod=TIERODS[q.rod||'stock'].k;o.low=AXLES[this.kind(a)].low-(q.shave?H.shave:0);return o},
  /* what the hardest thing it's likely to see is: one tire wedged, and the jolt when it catches */
  asks(o,a){const n=o.axles.length,servo=o.engine.kind==='electric'||o.engine.kind==='hydraulic';return Math.min(.46,1.15/n)*o.weight*(a.diff!=='open'?1:.62)*o.tires.size/24*1.02*(servo?1.1:1.35)},
  /* everything in the way of that, weakest first, all as what one tire gets. turned: how far over the wheels are, 0 to 1.
     An open diff can't give one tire anything it doesn't give the other, so by then the ring gear's carrying twice that. Clutches are somewhere in between */
  chain(a,front,turned=0){const l=this.limits(a,front),r=[['shaft',a.steer?'Shafts':'Axle shafts',l.shaft]];if(this.turns(a))r.push(['joint',this.corner(a),l.joint*(1-l.loss*turned)]);const k={open:.5,lsd:.72}[a.diff]||1;r.push(['ring','Ring and pinion',l.ring*k],['diff',{open:'Spider gears',lsd:'Clutch pack',selectable:'Locker',auto:'Locker',welded:'Welds',spool:'Spool'}[a.diff],l.diff*k]);return r.sort((p,q)=>p[2]-q[2])},
  corner(a){const j=a.design?.joint||'stock',H=this.house(a);return j==='stock'?H.joint[0]:H.cvs&&j==='rcv'?'300M joint':CORNERS[j].name},
  low(a){return AXLES[this.kind(a)].low-(a.design?.shave&&this.house(a).shave||0)},
  // how far the middle of the driveshaft sits above or below the middle of the axle, in inches
  pinion(a){const H=this.house(a);return H.build==='top'?6:H.hub?0:((a.design?.pin||H.pin||'low')==='high'?1:-1)*H.ring*.17},

  /* ---------- weight and money ---------- */
  pounds(a,front){const d=this.tidy(a.design,a),spl=this.shafts(a),lb=d.base?.[1]??this.came(a,front)[1],k=(SPLINES[d.spl].d/SPLINES[spl[0]].d)**2-1;return Math.round(lb+TUBES[d.tubes].lb+(d.rod?TIERODS[d.rod].lb:0)+(d.joint?CORNERS[d.joint].lb||0:0)+36*k-(d.shave?14:0))},
  parts(a){const d=this.tidy(a.design,a),l=[],add=(n,c)=>{if(c)l.push([n,c])},H=this.house(a),up=this.shafts(a).indexOf(d.spl);add(STEELS[d.steel].name+' shafts',STEELS[d.steel].cost*(H.ring>9.5?1.3:1));if(up>0)add(`${SPLINES[d.spl].n} spline shafts`,180+140*up);if(d.joint)add(d.joint==='stock'?'':this.corner({...a,design:d}),CORNERS[d.joint].cost);add(TUBES[d.tubes].name,TUBES[d.tubes].cost);if(d.shave)add('Shaved',160);if(d.pin==='high'&&H.pin!=='high')add('High pinion',PINIONS.high.cost);if(d.rod)add(TIERODS[d.rod].name+' tie rod',TIERODS[d.rod].cost);return l.map(([n,c])=>[n,Math.round(c/5)*5])},
  bill(a,b){const A=new Map(a.design?this.parts(a):[]),L=[];for(const[n,c]of b.design?this.parts(b):[]){const w=A.get(n);if(w===undefined)L.push([n,c]);A.delete(n)}for(const[n,c]of A)L.push([`Took off: ${n.toLowerCase()}`,-Math.round(c*.35/5)*5]);if((a.design?.coat||'')!==(b.design?.coat||''))L.push(['Axle paint',15]);return L},
  // what has to be open to you first. Anything that's tier 0 always is
  needs(a){if(!a.design)return[];const d=this.tidy(a.design,a),l=[],add=(k,t,n)=>{if(t)l.push({k:'ax:'+k,tier:t,name:n})};add('steel-'+d.steel,STEELS[d.steel].tier,STEELS[d.steel].name);const up=this.shafts(a).indexOf(d.spl);if(up>0)add('spline-'+up,up>1||SPLINES[d.spl].d>1.6?2:1,'Bigger shafts');if(d.joint)add('joint-'+d.joint,CORNERS[d.joint].tier,CORNERS[d.joint].name||'');add('tube-'+d.tubes,TUBES[d.tubes].tier,TUBES[d.tubes].name+' tubes');if(d.shave)add('shave',1,'Shaved housings');if(d.pin==='high'&&this.house(a).pin!=='high')add('high',1,'High pinions');if(d.rod)add('rod-'+d.rod,TIERODS[d.rod].tier,'Aluminum tie rods');return l},
  // what's different about it, in a few words, for the name of a saved version
  told(a,b){const x=a.design?this.tidy(a.design,a):this.tidy({},a),y=b.design?this.tidy(b.design,b):this.tidy({},b),l=[];{const st=x.steel!==y.steel,sp=x.spl!==y.spl;if(st||sp)l.push(`${sp?SPLINES[y.spl].n+' spline ':''}${st?y.steel==='stock'?'stock ':STEELS[y.steel].name.replace('4340 ','')+' ':''}shafts`)}if((x.joint||0)!==(y.joint||0)&&y.joint)l.push(y.joint==='stock'?'stock joints':this.corner({...b,design:y}).toLowerCase().replace(/joint$/,'joints').replace('birfield','Birfields').replace('cv shafts','CV shafts'));if(x.tubes!==y.tubes)l.push({stock:'plain tubes',sleeve:'sleeved tubes',heavy:'thick tubes',truss:'a truss'}[y.tubes]);if(!x.shave!==!y.shave)l.push(y.shave?'shaved diff':'unshaved diff');if(x.pin!==y.pin)l.push(y.pin+' pinion');if((x.rod||0)!==(y.rod||0)&&y.rod)l.push(y.rod==='stock'?'stock tie rod':TIERODS[y.rod].name.toLowerCase()+' tie rod');if(!l.length&&(x.coat||'')!==(y.coat||''))l.push('axle paint');return l},
  /* what a build file keeps of one. The numbers always come from the choices */
  rig(a,front){const d=this.tidy(a.design,a);a.design=d;if(this.plain(d,a)&&!d.coat){if(d.base){a.shaft=d.base[0];a.weight=d.base[1]}else[a.shaft,a.weight]=this.came(a,front);delete a.design;return a}a.weight=this.pounds(a,front);a.shaft=Math.round(this.limits(a,front).shaft);return a}
};
if(typeof module!=='undefined')module.exports={Axle,HOUSES,SPLINES,STEELS,CORNERS,TUBES,TIERODS,PINIONS,AXPAINT};
