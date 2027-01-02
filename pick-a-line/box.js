/* What goes between the motor and the axles, picked a piece at a time: the clutch or the converter, the gearbox and every gear in it, the transfer case, a second box ahead of it if you want one,
   and the driveshafts. No drawing and no browser.
   A design hangs on the transmission as `design`, and on each transfer case the same way. The ratios stay where they always were: gears and reverse on the transmission, low on the case.
   Tooth counts are out of the parts catalogs for the NP435, SM465, T18 and NV4500. The rest were worked out to land on the ratios those boxes really have. */
"use strict";

/* gearboxes you shift. most: what its maker says it can take in first, ft-lb off the motor. cd: how far apart its two shafts are, in mm. in: teeth on the input gear, and on the gear it turns.
   set: a pair for each gear, first gear first, the one on the top shaft and then the one under it. The gear after those is straight through. od: the pair for overdrive.
   sync: the lowest gear with a synchronizer. alloy: aluminum instead of iron. g and r: the ratios it's sold with */
const TRANS={
  'T-90 three-speed':{most:170,cd:78,in:[25,35],set:[[34,17],[31,28]],g:[2.8,1.55,1],r:3.8,sync:2,lb:140,say:'Three gears in an iron box you could carry under one arm.'},
  'Suzuki four-speed':{most:85,cd:60,in:[22,36],set:[[35,15],[34,24],[28,29]],g:[3.82,2.32,1.58,1],r:4.85,sync:1,alloy:1,lb:140,say:'About as big as a loaf of bread.'},
  'Suzuki five-speed':{most:100,cd:62,in:[24,34],set:[[36,14],[33,24],[29,29]],od:[26,46],g:[3.65,1.95,1.42,1,.8],r:3.47,sync:1,alloy:1,lb:140,say:'Fine behind sixty horsepower.'},
  'Toyota five-speed':{most:210,cd:75,in:[21,39],set:[[34,16],[30,26],[26,35]],od:[22,48],g:[3.95,2.14,1.38,1,.85],r:4.09,sync:1,alloy:1,say:'Small, light and hard to kill behind a four-cylinder.'},
  'AX-15':{most:300,cd:84,in:[23,31],set:[[37,13],[38,22],[31,29]],od:[27,46],g:[3.83,2.33,1.44,1,.79],r:4.22,sync:1,alloy:1,say:'What came behind the 4.0. It’s happy there and not much past it.'},
  NV3550:{most:300,cd:88,in:[17,37],set:[[35,19],[30,28],[23,36]],od:[19,53],g:[4.01,2.33,1.39,1,.78],r:3.57,sync:1,alloy:1,say:'What Jeep went to after the AX-15. Shifts a little stiffer.'},
  'Dodge four-speed':{most:330,cd:104,in:[23,43],set:[[41,12],[38,23],[28,31]],g:[6.4,3.09,1.69,1],r:7.82,sync:2,lb:140,say:'First gear’s for pulling stumps. You start out in second.'},
  T18:{most:380,cd:106,in:[17,43],set:[[40,16],[33,27],[24,36]],g:[6.32,3.09,1.69,1],r:7.44,sync:2,say:'An iron truck box with a first gear you hardly ever need, until you do.'},
  NP435:{most:350,cd:105,in:[17,43],set:[[37,14],[33,25],[24,34]],g:[6.69,3.34,1.79,1],r:8.26,sync:2,say:'The lowest first gear anybody put in a pickup.'},
  SM420:{most:320,cd:102,in:[17,40],set:[[39,13],[35,23],[24,33]],g:[7.05,3.58,1.71,1],r:7.05,sync:2,say:'Older and lower than the 465. Parts are getting scarce.'},
  SM465:{most:390,cd:107,in:[17,40],set:[[39,14],[35,23],[26,36]],g:[6.55,3.58,1.7,1],r:6.09,sync:2,say:'Shifts like a tractor and lasts like one.'},
  NV4500:{most:460,cd:109,in:[22,38],set:[[39,12],[37,21],[29,30]],od:[22,51],g:[5.61,3.04,1.67,1,.75],r:5.61,sync:1,say:'A low first and an overdrive in the same iron box. It weighs what you’d expect.'},
  ZF5:{most:420,cd:107,in:[21,40],set:[[39,13],[37,24],[27,32]],od:[20,50],g:[5.72,2.94,1.61,1,.76],r:5.24,sync:1,alloy:1,say:'Ford’s answer to the 4500, in aluminum.'},
  'TR-4050':{most:600,cd:109,in:[22,43],set:[[41,13],[35,22],[28,32]],od:[21,54],g:[6.16,3.11,1.71,1,.76],r:5.58,sync:1,alloy:1,say:'A brand new one. Bolts in where an NV4500 did and takes a third more.'},
  G56:{most:610,cd:122,in:[18,46],set:[[37,15],[34,25],[28,34],[20,37]],od:[17,55],g:[6.29,3.48,2.1,1.38,1,.79],r:5.74,sync:1,alloy:1,say:'Six gears, for a diesel that never revs.'}};
/* the ones that shift themselves. sets: how many planetary sets are in there */
const AUTOS={
  'AW4 automatic':{most:300,sets:3,say:'Out of a Cherokee. Easy on everything behind it.'},
  '4L60 automatic':{most:360,sets:2,say:'Low first, overdrive, and not much patience for heat.'},
  'C6 automatic':{most:475,sets:2,say:'Three speeds. Heavy, simple, and it soaks up some power.'},
  'TH400 automatic':{most:450,sets:2,say:'Three speeds and nothing to go wrong. Half the race trucks run one.'},
  '4L80 automatic':{most:440,sets:3,say:'A 400 with an overdrive bolted on the front.'},'4L85 automatic':{most:460,sets:3,say:'A 4L80 with more gears inside each set.'},
  'Allison 1000 automatic':{most:620,sets:3,say:'What’s behind a Duramax. Big enough that you cut the floor to fit it.'},'Allison seven-speed automatic':{most:1250,sets:4,say:'Seven speeds, for something that weighs what a house does.'},'Ten-speed':{most:800,sets:4,say:'Ten of them. You won’t feel most of the shifts.'}};
/* what the motor turns first. k: how much it holds, next to what the motor makes */
const CLUTCHES={soft:{name:'Light clutch',k:1.4,cost:140,tier:0,lb:0,say:'Easy on your leg. It slips before anything behind it breaks, and sometimes before you’d like.'},stock:{name:'Stock clutch',k:2.3,cost:0,tier:0,lb:0,say:'Holds everything the motor’s got, twice over.'},
  puck:{name:'Ceramic pucks',k:3.2,cost:380,tier:1,lb:0,grab:1.5,say:'It’s on or it’s off. There isn’t much in between.'},twin:{name:'Twin disc',k:4.5,cost:950,tier:2,lb:14,say:'Two discs, so twice as much to hold on with. Whatever breaks next won’t be this.'}};
/* the fluid kind. rpm: how fast the motor can go with the tires held still. 0 is what it came with */
const STALLS={tight:{name:'Tight converter',rpm:1500,cost:420,tier:1,say:'Grabs right off idle. What you want behind a diesel.'},stock:{name:'Stock converter',rpm:0,cost:0,tier:0,say:'What it came with.'},
  loose:{name:'Loose converter',rpm:2700,cost:380,tier:1,say:'Lets the motor get up where it makes power before it has to pull.'},high:{name:'High stall',rpm:3400,cost:520,tier:2,say:'For a motor that’s asleep under three thousand. It makes a lot of heat going slow.'}};
/* what the gears are made of. k: how much more they take */
const STOCKS={stock:{name:'Stock gears',k:1,cost:0,tier:0,say:'What came in it.'},peened:{name:'Shot-peened',k:1.18,cost:260,tier:0,say:'The same gears, beat on with little steel balls. It keeps cracks from starting.'},
  forged:{name:'9310 gears',k:1.4,cost:900,tier:1,say:'New ones, out of the steel they use in helicopters.'},straight:{name:'Straight cut',k:1.62,cost:1250,tier:2,whine:1,say:'Teeth cut square across. Stronger, and you’ll hear it a mile off.'}};
const RINGS_={sync:{name:'Synchronizers',t:.22,cost:0,tier:0,say:'Brass cones that match the speeds before the gear goes in.'},dog:{name:'Dog rings',t:.10,cost:520,tier:2,say:'Big square teeth that bang into each other. No waiting on anything.'}};
// what you can do to an automatic instead
const DRUMS={stock:{name:'As it came',k:1,cost:0,tier:0,say:'Paper clutches and a stock drum.'},rebuilt:{name:'Better clutches',k:1.3,cost:480,tier:0,say:'More of them, in a tougher lining, and a cooler to go with it.'},billet:{name:'Billet drums',k:1.75,cost:1900,tier:2,say:'Everything that used to be stamped is cut out of a solid piece.'}};

/* transfer cases. chain: [inches wide, links, inches between pins]. No chain means it's gears all the way to the front. lows: the low ranges you can get for it, the way it comes first.
   gears: what low range puts out before a tooth goes. out, front: what each shaft coming out of it takes. All in ft-lb, where they are. re: how to tell one by its name */
const TCASES={
  np231:{name:'NP231',chain:[1,62,.5],lows:[2.72,4],gears:3100,out:3200,front:2900,lb:75,alloy:1,cost:180,tier:0,re:/231/,say:'Under nearly every Cherokee and Wrangler. The front runs off a chain an inch wide.'},
  np208:{name:'NP208',chain:[1.25,72,.5],lows:[2.61],gears:3500,out:3600,front:3200,lb:85,alloy:1,cost:160,tier:0,re:/208/,say:'Cheap, because they’re everywhere.'},
  np241:{name:'NP241',chain:[1.25,72,.5],lows:[2.72,4],gears:5500,out:5000,front:4200,lb:92,alloy:1,cost:650,tier:1,re:/24[13]/,say:'A 231 that grew up. Wider chain, thicker shafts.'},
  np263:{name:'NP263',chain:[1.5,72,.5],lows:[2.72],gears:5700,out:5600,front:4600,lb:100,alloy:1,cost:800,tier:1,re:/26[13]|27[13]/,say:'Out of a one-ton. A chain an inch and a half wide.'},
  dana18:{name:'Dana 18',lows:[2.46,3.15],gears:2300,out:2400,front:2400,lb:85,cost:220,tier:0,re:/dana 18|spicer 18/,say:'What every flatfender had. Gears, iron, and a good deal of noise.'},
  dana20:{name:'Dana 20',lows:[2.03,3.15],gears:2700,out:2600,front:2600,lb:80,cost:260,tier:0,re:/dana 20/,say:'Short and stout. Low isn’t very low.'},
  dana300:{name:'Dana 300',lows:[2.62,4],gears:3400,out:2700,front:3000,lb:85,cost:600,tier:0,re:/dana 300/,say:'All gears and an iron case. The shaft out the back is the weak spot.'},
  toyota:{name:'Toyota gear case',lows:[2.28,4.7],gears:2700,out:2900,front:2700,lb:62,alloy:1,cost:300,tier:0,re:/toyota/,say:'Little, all gears, and there’s a 4.7 low for it that people swear by.'},
  suzuki:{name:'Suzuki case',lows:[2.27,4.16,5.14,6.4],gears:1500,out:1500,front:1400,lb:44,alloy:1,cost:200,tier:0,re:/suzuki|samurai/,say:'Sits by itself in the middle of the truck. You can get gears for it lower than anybody needs.'},
  np205:{name:'NP205',lows:[1.96,3],gears:6800,out:6500,front:5200,lb:150,cost:500,tier:1,re:/205|dodge case/,say:'Cast iron, with gears as wide as your hand. Nobody breaks these. Low isn’t very low.'},
  atlas:{name:'Atlas',lows:[2,3,3.8,4.3,5],gears:6200,out:7000,front:6400,lb:140,alloy:1,twin:1,cost:2600,tier:2,re:/atlas/,say:'Made for this and nothing else. Pick the low you want, and it comes with two sticks.'},
  big:{name:'Two-speed box',lows:[2.05,2.3],gears:12000,out:12000,front:9500,lb:260,cost:1500,tier:2,re:/two-speed/,say:'Out of an army truck. It would fit in a bathtub, barely.'}};
/* a second low range, ahead of the first one. takes: ft-lb out the back of it */
const DOUBLES={
  range:{name:'NP203 range box',lows:[2.01],takes:5200,lb:106,cost:450,tier:1,re:/203|range/,say:'The front half of a dead 203 with an adapter on it. Iron.'},
  crawl:{name:'Planetary box',lows:[2.72,4],takes:3300,lb:45,alloy:1,cost:1150,tier:1,re:/planet|crawl|klune/,say:'The low half of a 231 in a case of its own. Short, so your rear driveshaft doesn’t get any steeper.'},
  toyota:{name:'Second Toyota case',lows:[2.28,4.7],takes:2700,lb:48,alloy:1,cost:620,tier:1,re:/toyota/,say:'Two of them, one behind the other. People have been doing it since the eighties.'}};
/* driveshaft joints. takes: ft-lb before it comes apart, about half again what it's rated for. bend: how far it can turn before the ears hit, by itself and in a double joint */
const UJOINTS={1310:{takes:2400,bend:[30,36],lb:0,cost:0,tier:0,say:'What’s on nearly everything. Bends a long way.'},1330:{takes:2780,bend:[20,30],lb:1,cost:60,tier:0,say:'The same caps on a wider cross.'},1350:{takes:3390,bend:[20,30],lb:4,cost:170,tier:1,say:'Forty percent more to break. It doesn’t bend nearly as far.'},
  1410:{takes:4050,bend:[35,40],lb:7,cost:290,tier:1,say:'Big caps, spread wide enough to bend. This is the one to get.'},1480:{takes:4950,bend:[20,32],lb:11,cost:380,tier:2,say:'One ton and up.'},1550:{takes:7600,bend:[20,30],lb:19,cost:620,tier:2,say:'Off a dump truck. Bigger than most people’s fists.'}};
const SHAFTS_={stock:{name:'Thin wall',takes:2900,lb:0,cost:0,tier:0,say:'A tube like a coffee can. Straight, light, and it folds up on a rock.'},heavy:{name:'Quarter inch wall',takes:6200,lb:15,cost:130,tier:0,say:'You can set the truck down on it and drive off.'}};
// how much of the load the little end of a tooth can stand, by how many teeth there are. A gear with eleven has skinny roots
const lewis=n=>.485-2.87/n;
// what a truck that size comes with
const jointFor=o=>o.weight>15000?1550:o.weight>10500?1480:o.weight>7600?1410:o.weight>6000&&o.tires.size<36?1330:1310;

const Box={
  /* ---------- what's in there now ---------- */
  // can you build this one? One motor, with gears behind it that somebody could take apart. Not when the gearbox, the front diff and the one in the middle are all one piece, sideways under the hood
  open:o=>o.engine.motors==='one'&&!o.transmission.center&&o.transmission.kind!=='none'&&o.engine.kind!=='electric'&&o.engine.kind!=='hydraulic'&&!/belt|cvt|vw/i.test(o.transmission.name)&&o.transmission.gears.length>1&&o.body.style!=='tub'&&o.tires.track!=='long',
  auto:o=>o.transmission.kind==='automatic',
  // what kind it is. One nobody's heard of gets worked out from its ratios
  spec(t){const k=TRANS[t.name];if(k&&t.kind!=='automatic')return k;if(t.kind==='automatic')return AUTOS[t.name]||{most:Math.max(300,t.most||0),sets:Math.min(4,Math.ceil(t.gears.length/2)+1),say:'An automatic.'};return this.solve(t.design?.base?.[0]||t.gears,t.design?.base?.[1]||t.reverse)},
  solve(g,r){const key=g.join()+r;this.known??=new Map();if(this.known.has(key))return this.known.get(key);const one=g.findIndex(x=>Math.abs(x-1)<.02),low=(one<0?g.slice(0,-1):g.slice(0,one)).slice(0,5),od=one>=0?g[one+1]:null,pair=(x,k,S,lo)=>{let b=[20,20],e=9;for(let c=lo;c<S-9;c++)for(const s of[S,S-1,S+1]){const q=Math.abs(k*(s-c)/c/x-1);if(q<e){e=q;b=[s-c,c]}}return[b,e]};let best=null;
    for(let a=17;a<27;a++)for(let d=30;d<45;d++){const k=d/a;if(a+d<54||a+d>66||low[0]/k>3.6)continue;const P=low.map((x,i)=>pair(x,k,i?59:52,11)),O=od?pair(od,k,72,18):null,e=Math.max(0,...P.map(p=>p[1]),O?O[1]:0);if(!best||e<best.e)best={e,in:[a,d],set:P.map(p=>p[0]),od:O?.[0]}}
    const s={most:300,cd:92,in:best?.in||[21,36],set:best?.set||[[36,16]],od:best?.od||undefined,g,r,sync:1,own:1,say:'The one it came with.'};this.known.set(key,s);return s},
  // which transfer case this is, by what it's called, or else by its low range
  which(c,i=0){const n=(c.name||'').toLowerCase();if(i){for(const k in DOUBLES)if(DOUBLES[k].re.test(n))return k;return c.low<2.15?'range':Math.abs(c.low-2.28)<.03||Math.abs(c.low-4.7)<.05?'toyota':'crawl'}
    if(c.design?.case in TCASES)return c.design.case;for(const k in TCASES)if(TCASES[k].re.test(n))return k;const q=[[1.96,'np205'],[2,'atlas'],[2.03,'dana20'],[2.28,'toyota'],[2.46,'dana18'],[2.62,'dana300'],[2.72,'np231'],[3,'atlas'],[3.8,'atlas'],[4,'np241'],[4.3,'atlas'],[4.7,'toyota'],[5,'atlas']];return q.reduce((a,b)=>Math.abs(b[0]-c.low)<Math.abs(a[0]-c.low)?b:a)[1]},

  /* ---------- the choices, cleaned up ----------
     d: what hangs on the transmission. Anything it doesn't have is the way it came */
  tidy(q,o){const t=o.transmission,S=this.spec(t),d=q&&typeof q==='object'?q:{},A=this.auto(o),r={},pr=(p,s)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>8&&n<70)&&p[0]+p[1]===s[0]+s[1]?p.slice():s.slice(),P=k=>{const x=d[k]&&typeof d[k]==='object'?d[k]:{};return{u:String(x.u)in UJOINTS?+x.u:jointFor(o),cv:x.cv===undefined?k==='f':!!x.cv,tube:x.tube in SHAFTS_?x.tube:'stock'}};
    if(A){r.stall=d.stall in STALLS?d.stall:'stock';r.pack=d.pack in DRUMS?d.pack:'stock'}else{r.clutch=d.clutch in CLUTCHES?d.clutch:'stock';r.steel=d.steel in STOCKS?d.steel:'stock';r.rings=d.rings in RINGS_?d.rings:'sync';r.in=pr(d.in,S.in);if(Math.abs(r.in[0]-S.in[0])>3)r.in=S.in.slice();r.set=S.set.map((s,i)=>pr(d.set?.[i],s));if(S.od)r.od=pr(d.od,S.od);/* and if they don't step down one after another, somebody's been in the file. Back to how it came */if(this.ratios(r,S).gears.some((v,i,l)=>i&&v>=l[i-1]*.99)){r.in=S.in.slice();r.set=S.set.map(s=>s.slice());if(S.od)r.od=S.od.slice()}if(S.own)r.base=d.base||[S.g,S.r]}
    r.f=P('f');r.r=P('r');if(d.coat in AXPAINT)r.coat=d.coat;if(d.own)r.own=true;return r},
  // one for a transfer case. i: 0 for the case itself, 1 for a second box ahead of it
  tidyCase(q,c,i=0){const d=q&&typeof q==='object'?q:{},T=i?DOUBLES:TCASES,k=d.case in T?d.case:this.which(c,i),C=T[k],r={case:k};if(d.own)r.own=true;if(!i){if(C.chain)r.chain=d.chain==='wide'?'wide':'stock';r.out=d.out==='big'?'big':'stock';r.sticks=C.twin||(d.sticks?d.sticks==='two':k==='np205')?'two':'one'}return r},
  // a design for a truck that hasn't got one, the way it is right now
  from(o){return this.tidy(o.transmission.design,o)},
  // every gear in order, as a pair of teeth. The one that goes straight through is null
  pairs(d,S){return[...d.set,null,...(d.od?[d.od]:[])]},
  // the ratio each one comes to. One nobody's changed keeps the number it's sold with
  ratios(d,S){const k=d.in[1]/d.in[0],same=(p,q)=>p[0]===q[0]&&p[1]===q[1],at=(p,s,g)=>same(p,s)&&same(d.in,S.in)?g:+(k*p[0]/p[1]).toFixed(2),n=S.set.length;return{gears:[...d.set.map((p,i)=>at(p,S.set[i],S.g[i])),1,...(d.od?[at(d.od,S.od,S.g[n+1])]:[])],reverse:same(d.in,S.in)?S.r:+(S.r*k/(S.in[1]/S.in[0])).toFixed(2)}},
  /* how few and how many teeth the little gear can have in each spot. They're all a set distance apart, so a bigger one on one shaft means a smaller one on the other. Two gears that come out
     nearly the same are no use to anybody, so each one stays a step away from the next */
  room(d,S,i){if(i==='in'){/* the pair up front changes all of them at once, so it can't go so far that third's no better than going straight through */const sum=S.in[0]+S.in[1],n=S.set.length,l=[];for(let v=S.in[0]-3;v<=S.in[0]+3;v++){const R=this.ratios({...d,in:[v,sum-v]},S).gears;if(R[n-1]>=1.1&&(!S.od||R[n+1]<.95))l.push(v)}return[Math.min(d.in[0],...l),Math.max(d.in[0],...l),sum]}
    const P=this.pairs(d,S),R=this.ratios(d,S).gears,p=P[i],n=S.set.length,k=d.in[1]/d.in[0],over=i>n,sum=over?S.od[0]+S.od[1]:S.set[i][0]+S.set[i][1],l=[];for(let c=over?15:11;c<=(over?34:Math.floor(sum*.66));c++){const q=over?k*c/(sum-c):k*(sum-c)/c;if(!over&&i&&q>R[i-1]/1.12||!over&&q<R[i+1]*1.12||over&&(q>.94||q<.5))continue;l.push(c)}const now=over?p[0]:p[1];return[Math.min(now,...l),Math.max(now,...l),sum]},

  /* ---------- how much each piece takes ----------
     gears: for each one, the most the motor can put into the box, in ft-lb. low, chain, out, front: at the back of the transfer case. f and r: the driveshafts */
  T:o=>built(o.engine).torque,
  limits(o){const t=o.transmission,S=this.spec(t),A=this.auto(o),d=this.tidy(t.design,o),T=this.T(o),l={};
    if(A){l.gears=t.gears.map(()=>S.most*2.2*2.1*DRUMS[d.pack].k);l.reverse=l.gears[0];l.stall=STALLS[d.stall].rpm||(o.engine.kind==='diesel'?1862:2196);l.kick=T*2.1}
    else{/* the push on a tooth goes by how far out it is, how thick its root is and how many there are around the same circle. All of it against stock first gear, which is what the maker's number is for */
      const f=(p,k)=>p[1]*lewis(Math.min(...p))/(p[0]+p[1])**2/k,f0=f(S.set[0],S.in[1]/S.in[0]),k=d.in[1]/d.in[0],top=S.most*2.2*STOCKS[d.steel].k,whole=S.most*6;l.gears=this.pairs(d,S).map(p=>Math.round(p?Math.min(whole,top*f(p,k)/f0):whole));l.reverse=Math.round(top*.92*(S.in[1]/S.in[0])/k);l.hold=Math.round(Math.max(T,60)*CLUTCHES[d.clutch].k);l.kick=l.hold}
    const c=o.transferCases[0],q=c&&this.tidyCase(c.design,c),C=q&&TCASES[q.case];
    if(C){const deep=c.low/C.lows[0];l.low=Math.round(C.gears*(deep>1.05?C.chain?.86:.94:1));if(C.chain){const[w,n,p]=C.chain;l.chain=Math.round(w*(q.chain==='wide'?1.25:1)*2550*(p<.45?.62:1)*Math.sqrt(n/62)/10)*10}l.out=Math.round(C.out*(q.out==='big'?1.5:1));l.front=Math.round(C.front*(q.out==='big'?1.35:1))}else l.low=l.out=l.front=1e5;
    if(o.transferCases[1]){const D=o.transferCases[1];l.second=DOUBLES[this.tidyCase(D.design,D,1).case].takes}
    for(const k of['f','r']){const j=UJOINTS[d[k].u];l[k]={takes:Math.min(j.takes,SHAFTS_[d[k].tube].takes),bend:j.bend[d[k].cv?1:0],tube:SHAFTS_[d[k].tube].takes<j.takes}}return l},
  /* how far each driveshaft has to bend, in degrees, with that axle hanging all the way down. k: or only part of the way. It leaves the case about level, so all of it's in the joint at the top */
  bends(o,P=toPhysics(o),k=1){const A=P.axles,z=(A[0].z+A.at(-1).z)/2,y=P.belly+.075,one=a=>{const i=A.indexOf(a),x=o.axles[i],dz=Math.abs(a.z-z)-(a.z>z?.24:.20)-(o.transferCases.length>1&&a.z<z?.10:0)-.16,down=a.y-a.susp.down*k+(Axle.open(x)?Axle.pinion(x)*IN:0);return Math.round(Math.abs(Math.atan2(y-down,Math.max(.12,dz)))/DEG)},F=A.filter(a=>a.driven&&a.z>z&&!a.susp.split),R=A.filter(a=>a.driven&&a.z<=z&&!a.susp.split);return{f:F.length?one(F.at(-1)):null,r:R.length?one(R[0]):null}},
  /* the hardest thing each of them is likely to see: one tire wedged and the other one pulling, with the motor's worst kick behind it */
  asks(o,l=this.limits(o)){const N=o.axles.length,t=o.transmission,lo=o.transferCases.reduce((s,c)=>s*c.low,1),all=l.kick*t.gears[0]*lo,end=f=>{const a=o.axles.filter((a,i)=>a.driven&&(i<N/2)===f);return Math.min(all*.8,a.reduce((s,a)=>s+1.5*Axle.asks(o,a)/a.gear,0))},f=end(true),r=end(false);return{gears:l.kick,all,low:Math.min(all,(f+r)*.85),second:Math.min(all/(o.transferCases[0]?.low||1),(f+r)*.85/(o.transferCases[0]?.low||1)),f,r}},
  /* all of it, the closest to breaking first: [id, what to call it, what it takes, what it could see]. A joint that has to bend farther than it can doesn't take much of anything */
  chain(o,P){const l=this.limits(o),q=this.asks(o,l),b=this.bends(o,P),L=[],c=o.transferCases[0],C=c&&TCASES[this.tidyCase(c.design,c).case],A=this.auto(o),bind=(k)=>b[k]!=null&&b[k]>l[k].bend?.35:1;L.push(['gear',A?'First gear’s clutches':'First gear',l.gears[0],q.gears]);
    if(C){L.push(['low','Low range',l.low,q.low]);if(b.f!=null&&l.chain)L.push(['chain','Chain',l.chain,q.f]);if(b.r!=null)L.push(['out','Rear output',l.out,q.r])}if(l.second)L.push(['second','Doubler',l.second,q.second]);
    if(b.f!=null)L.push(['f','Front driveshaft',l.f.takes*bind('f'),q.f]);if(b.r!=null)L.push(['r','Rear driveshaft',l.r.takes*bind('r'),q.r]);return L.sort((x,y)=>x[2]/x[3]-y[2]/y[3])},

  /* ---------- weight and money ---------- */
  boxLb:t=>t.kind==='none'?0:BOXMORE[t.name]?.lb??TRANS[t.name]?.lb??140,
  caseLb(c,i){return(i?DOUBLES:TCASES)[this.tidyCase(c.design,c,i).case].lb},
  // everything in here, next to the plain numbers the rest of the game used before you could open it up
  pounds(o){const t=o.transmission,d=t.design?this.tidy(t.design,o):null;let s=this.boxLb(t)+o.transferCases.reduce((n,c,i)=>n+this.caseLb(c,i),0);if(d){s+=CLUTCHES[d.clutch]?.lb||0;for(const k of['f','r'])s+=UJOINTS[d[k].u].lb+SHAFTS_[d[k].tube].lb+(d[k].cv?5:0);s-=5}return s},
  // what's been done to it, and what that costs. The gearbox itself is priced where it always was
  // all: count a transfer case nobody's opened too, so swapping one for itself is free
  parts(o,all){const l=[],add=(n,c)=>{if(c)l.push([n,Math.round(c/5)*5])},t=o.transmission;if(t.design){const d=this.tidy(t.design,o),S=this.spec(t),same=(a,b)=>a[0]===b[0]&&a[1]===b[1];if(this.auto(o)){add(STALLS[d.stall].name,STALLS[d.stall].cost);add(DRUMS[d.pack].name,DRUMS[d.pack].cost)}else{add(CLUTCHES[d.clutch].name,CLUTCHES[d.clutch].cost);add(STOCKS[d.steel].name,STOCKS[d.steel].cost);add(RINGS_[d.rings].name,RINGS_[d.rings].cost);if(!same(d.in,S.in))add('Input gears',210);
        d.set.forEach((p,i)=>{if(!same(p,S.set[i]))add(ORDER[i]+' gear',240)});if(d.od&&!same(d.od,S.od))add('Overdrive gear',240)}
      for(const k of['f','r']){const n=k==='f'?'front':'rear';add(`${d[k].u} joints, ${n}`,UJOINTS[d[k].u].cost);if(k==='r'&&d[k].cv)add('Double joint, rear',240);if(k==='f'&&!d[k].cv)add('Single joint, front',30);add(`${SHAFTS_[d[k].tube].name} driveshaft, ${n}`,SHAFTS_[d[k].tube].cost)}}
    o.transferCases.forEach((c,i)=>{if(!c.design&&!all)return;const q=this.tidyCase(c.design,c,i),C=(i?DOUBLES:TCASES)[q.case],low=c.design?c.low:C.lows.reduce((p,v)=>Math.abs(v-c.low)<Math.abs(p-c.low)?v:p);add(C.name,C.cost);if(Math.abs(low-C.lows[0])>.02&&!C.twin)add(`${low.toFixed(2)} low gears`,380);if(q.chain==='wide')add('Wider chain',190);if(q.out==='big')add('Bigger output shafts',420);if(q.sticks==='two'&&!C.twin&&q.case!=='np205')add('Twin sticks',160)});return l},
  bill(a,b){const A=new Map(this.parts(a,1)),L=[];for(const[n,c]of this.parts(b,1)){if(!A.has(n))L.push([n,c]);A.delete(n)}for(const[n,c]of A)L.push([`Took out: ${n.replace(/^[A-Z](?=[a-z])/,m=>m.toLowerCase())}`,-Math.round(c*.35/5)*5]);if((a.transmission.design?.coat||'')!==(b.transmission.design?.coat||''))L.push(['Case paint',15]);return L},
  // what has to be open to you first
  needs(o){const l=[],add=(k,t,n)=>{if(t)l.push({k:'bx:'+k,tier:t,name:n})},t=o.transmission;if(t.design){const d=this.tidy(t.design,o),S=this.spec(t);if(this.auto(o)){add('stall-'+d.stall,STALLS[d.stall].tier,STALLS[d.stall].name+'s');add('pack-'+d.pack,DRUMS[d.pack].tier,DRUMS[d.pack].name)}else{add('clutch-'+d.clutch,CLUTCHES[d.clutch].tier,CLUTCHES[d.clutch].name+(d.clutch==='twin'?'s':''));add('steel-'+d.steel,STOCKS[d.steel].tier,STOCKS[d.steel].name+(d.steel==='straight'?' gears':''));add('rings-'+d.rings,RINGS_[d.rings].tier,RINGS_[d.rings].name);if(JSON.stringify([d.in,d.set,d.od])!==JSON.stringify([S.in,S.set,S.od]))add('cut',1,'Gears cut to order')}
      for(const k of['f','r']){add('joint-'+d[k].u,UJOINTS[d[k].u].tier,d[k].u+' joints')}}
    o.transferCases.forEach((c,i)=>{if(!c.design)return;const q=this.tidyCase(c.design,c,i),C=(i?DOUBLES:TCASES)[q.case];add('case-'+q.case+(i?'-2':''),C.tier,C.name);if(q.out==='big')add('out',1,'Bigger output shafts')});return l},
  // what comes on a truck, as far as what you're allowed to use on another one
  has(o){if(!this.open(o))return[];const d=this.tidy(o.transmission.design,o);return[...o.transferCases.map((c,i)=>'bx:case-'+this.tidyCase(c.design,c,i).case+(i?'-2':'')),'bx:joint-'+d.f.u,'bx:joint-'+d.r.u]},
  // what's different, in a few words, for the name of a saved version
  told(a,b){const l=[],D=o=>this.tidy(o.transmission.design,o),J=JSON.stringify;if(a.transmission.name===b.transmission.name){const x=D(a),y=D(b);if(this.auto(b)){if(x.stall!==y.stall)l.push(STALLS[y.stall].name.toLowerCase());if(x.pack!==y.pack)l.push(DRUMS[y.pack].name.toLowerCase())}else{if(x.clutch!==y.clutch)l.push(CLUTCHES[y.clutch].name.toLowerCase());if(x.steel!==y.steel)l.push(STOCKS[y.steel].name.toLowerCase().replace(/^straight cut$/,'straight cut gears').replace(/^shot-peened$/,'peened gears'));if(x.rings!==y.rings)l.push(RINGS_[y.rings].name.toLowerCase());if(J([x.in,x.set,x.od])!==J([y.in,y.set,y.od]))l.push(`${b.transmission.gears[0].toFixed(2)} first`)}for(const k of['f','r'])if(J(x[k])!==J(y[k]))l.push(`${y[k].u} ${k==='f'?'front':'rear'} shaft`);if(!l.length&&(x.coat||'')!==(y.coat||''))l.push('case paint')}
    if(a.transferCases[1]&&!b.transferCases[1])l.push('no doubler');b.transferCases.forEach((c,i)=>{const w=a.transferCases[i],y=this.tidyCase(c.design,c,i),C=(i?DOUBLES:TCASES)[y.case],odd=Math.abs(c.low-C.lows[0])>.03?` with ${c.low.toFixed(2)} gears`:'';if(!w){l.push(C.name+odd);return}const x=this.tidyCase(w.design,w,i);if(x.case!==y.case)l.push(C.name+odd);else if(Math.abs(w.low-c.low)>.03)l.push(c.low.toFixed(2)+' low');else if(x.out!==y.out||x.chain!==y.chain||x.sticks!==y.sticks)l.push(x.sticks!==y.sticks?y.sticks==='two'?'twin sticks':'one stick':x.out!==y.out?'output shafts':'a wider chain')});return l},

  /* ---------- keeping it ----------
     is there anything in here that isn't the way it came? */
  plain(o){const d=o.transmission.design;if(!d)return true;if(d.own)return false;const J=JSON.stringify,{base,...x}=this.tidy(d,o),{base:_,...y}=this.tidy({},o);return J(x)===J(y)},
  plainCase(c,i){if(c.design?.own)return false;const x=this.tidyCase(c.design,c,i),y=this.tidyCase(null,c,i);return JSON.stringify(x)===JSON.stringify(y)},
  /* what a build file keeps. The ratios always come from the teeth. A box that's back how it came is just a box again */
  rig(o){const t=o.transmission;if(t.kind==='none'||!this.open(o)){delete t.design;for(const c of o.transferCases)delete c.design;return o}
    if(t.design){t.design=this.tidy(t.design,o);if(!this.auto(o)){const q=this.ratios(t.design,this.spec(t));t.gears=q.gears;t.reverse=q.reverse}if(this.plain(o))delete t.design}
    o.transferCases.forEach((c,i)=>{if(!c.design)return;const j=Math.min(i,1);c.design=this.tidyCase(c.design,c,j);const C=(j?DOUBLES:TCASES)[c.design.case];if(!C.lows.some(v=>Math.abs(v-c.low)<.025))c.low=C.lows.reduce((p,v)=>Math.abs(v-c.low)<Math.abs(p-c.low)?v:p);if(this.plainCase(c,j))delete c.design});return o},

  /* ---------- for the physics ----------
     Only for one somebody's opened up. In newton metres and radians */
  made:o=>!!(o.transmission.design||o.transferCases.some(c=>c.design)),
  phys(o,axles,cases,belly){if(!this.made(o)||!this.open(o))return{};const l=this.limits(o),A=this.auto(o),d=this.tidy(o.transmission.design,o),N=axles.length,mid=(axles[0].z+axles[N-1].z)/2,ends=axles.map((a,i)=>{if(a.susp.split||!a.driven)return null;const e=a.z>mid?l.f:l.r;return{T:e.takes*FTLB,a:e.bend*DEG,pin:Axle.open(o.axles[i])?Axle.pinion(o.axles[i])*IN:0}}),c=o.transferCases[0],big=1e9,
      // which of the boxes is in low for each range on the lever: [the transfer case, the one ahead of it]
      L=o.transferCases.map(q=>q.low),split=cases.map(v=>{for(let m=0;m<1<<L.length;m++)if(Math.abs(L.reduce((p,q,i)=>m>>i&1?p*q:p,1)-v)<2e-3)return[m&1,m>>1&1];return[0,0]});
    return{...(A?{fluid:this.T(o)*FTLB/(l.stall*RPM)**2}:{clutch:l.hold*FTLB,grab:CLUTCHES[d.clutch].grab||1,cook:{soft:.8,stock:1,puck:1.7,twin:2.2}[d.clutch]}),quick:A?.22:RINGS_[d.rings].t,whine:!A&&d.steel==='straight',hold:{gears:l.gears.map(v=>v*FTLB),reverse:l.reverse*FTLB,low:c?l.low*FTLB:big,main:c?.low||1,two:l.second?l.second*FTLB:0,chain:l.chain?l.chain*FTLB:big,out:l.out*FTLB,front:l.front*FTLB,ends,split,mid,y:belly+.075,back:.36+(L.length>1?.10:0)}}}
};
const ORDER=['First','Second','Third','Fourth','Fifth','Sixth'];
if(typeof module!=='undefined')module.exports={Box,TRANS,AUTOS,TCASES,DOUBLES,CLUTCHES,STALLS,STOCKS,RINGS_,DRUMS,UJOINTS,SHAFTS_,ORDER};
