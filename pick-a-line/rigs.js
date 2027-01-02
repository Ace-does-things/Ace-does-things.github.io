/* Build files. A rig is a plain description in shop units (inches, pounds, foot-pounds, psi, horsepower).
   normalize() fills in anything left out, toPhysics() turns it into metres and newtons, specs() works out the numbers, shopNotes() says what will go wrong. */
"use strict";
const IN=.0254,LB=.45359237,FTLB=1.35581795,HP=745.6999,LBIN=175.12684,RPM=Math.PI/30,DEG=Math.PI/180;

/* Axles by name. Shaft numbers are torque to break one shaft (ft-lb): front with the joint straight, rear.
   Toyota, Dana 44 and Dana 60 figures come from Bobby Long's axle-breaking machine; the rest are scaled from shaft size. `low` is axle centre to the bottom of the diff (in). */
const AXLES={
  'toyota 8':{f:4200,r:5000,lb:[265,225],low:6,tube:1.35},'dana 30':{f:3700,r:3700,lb:[225,200],low:5.3,tube:1.25},'dana 35':{f:3600,r:3600,lb:[210,190],low:5.4,tube:1.3},
  'chrysler 8.25':{f:4700,r:4700,lb:[230,220],low:5.8,tube:1.4},'dana 44':{f:5000,r:5400,lb:[330,260],low:5.9,tube:1.4},'ford 8.8':{f:5800,r:6500,lb:[260,245],low:6.1,tube:1.6},
  'ford 9':{f:5200,r:6200,lb:[320,285],low:6.4,tube:1.55},'dana 60':{f:8300,r:8600,lb:[520,430],low:6.9,tube:1.65},'14 bolt':{f:8200,r:8200,lb:[540,525],low:7.6,tube:1.75},
  'dana 80':{f:12500,r:12500,lb:[640,600],low:8.1,tube:2},'rockwell':{f:21000,r:21000,lb:[1020,980],low:5.6,tube:2.4},'portal':{f:14000,r:14000,lb:[620,600],low:5.5,tube:1.8},'custom':{f:9000,r:9000,lb:[380,360],low:5.6,tube:1.6}};
const axleKind=n=>{const s=String(n||'').toLowerCase();return Object.keys(AXLES).find(k=>s.includes(k))||(/toyota|birf/.test(s)?'toyota 8':/60/.test(s)?'dana 60':/44/.test(s)?'dana 44':/14.?bolt/.test(s)?'14 bolt':/portal/.test(s)?'portal':/rockwell|2\.5.?ton/.test(s)?'rockwell':'custom')};

/* Body proportions by style (in): nose/tail are past the first and last axle, tall is rocker to roof. */
const STYLES={
  pickup:    {width:64,nose:29,tail:38,tall:50,wb:102,hood:23,label:'Pickup'},
  wagon:     {width:69,nose:27,tail:34,tall:49,wb:101,hood:22,label:'Wagon'},
  flatfender:{width:59,nose:20,tail:23,tall:47,wb:80,hood:21,label:'Flatfender'},
  kei:       {width:55,nose:22,tail:26,tall:56,wb:76,hood:26,label:'Kei truck'},
  suv:       {width:79.8,nose:39,tail:50,tall:55,wb:130,hood:27,label:'Full-size SUV'},
  runner:    {width:75.8,nose:36.3,tail:44.1,tall:50.7,wb:109.8,hood:28,label:'Midsize SUV',get cab(){return typeof Runner==='undefined'?'':Runner.join()}},
  van:       {width:77.4,nose:38.7,tail:43,tall:57.75,wb:119.3,hood:30,label:'Minivan',get cab(){return typeof Van==='undefined'?'':Van.join()}},
  cabover:   {width:84,nose:44,tail:46,tall:78,wb:190,hood:40,label:'Cabover'},
  buggy:     {width:60,nose:18,tail:18,tall:48,wb:108,hood:20,label:'Buggy'},
  cat:       {width:80,nose:30,tail:36,tall:62,wb:98,hood:27,label:'Snowcat'},
  tub:       {width:62,nose:22,tail:20,tall:44,wb:78,hood:18,label:'Open hull'},
  deckcat:   {width:100,nose:22,tail:18,tall:51.5,wb:114,hood:23,label:'Two-track snowcat',whole:true},
  jointed:   {width:73.6,nose:16.5,tail:16.1,tall:59.8,wb:82.7,hood:25,label:'Jointed carrier',whole:true},
  bare:      {width:60,nose:22,tail:24,tall:46,wb:104,hood:21,label:'No body'}};
// the two on long tracks are whole machines, not bodies you could set on a frame, so they stay out of every list. So does the back half of the jointed one
for(const k of['deckcat','jointed'])Object.defineProperty(STYLES,k,{enumerable:false});
Object.defineProperty(STYLES,'jointedRear',{value:{width:73.6,nose:21.7,tail:24.4,tall:65.8,wb:82.7,hood:25,label:'Back half'}});
const SUSP={ // default travel (in), ride frequency (Hz), damping, wind-up stiffness (N m/rad)
  leaf:{up:3.5,down:6.5,hz:1.45,cb:.26,cr:.5,perch:.32,wrap:24000,friction:330,label:'Leaf springs'},
  'leaf-coupled':{up:5,down:9.5,hz:1.28,cb:.26,cr:.5,perch:.32,wrap:20000,friction:170,label:'Coupled-shackle leafs'},
  '3link':{up:5,down:8,hz:1.3,cb:.32,cr:.6,perch:.35,label:'Three-link'},'4link':{up:5.5,down:9.5,hz:1.25,cb:.32,cr:.6,perch:.36,label:'Four-link'},
  radius:{up:4.5,down:6,hz:1.35,cb:.3,cr:.58,perch:.34,label:'Radius arms'},independent:{up:5.5,down:5.5,hz:1.3,cb:.34,cr:.62,perch:.5,label:'Independent'},custom:{up:5,down:8,hz:1.3,cb:.3,cr:.58,perch:.36,label:'Your own'}};
/* What it runs on. mj: energy in a gallon (or a kilowatt-hour). work: the share of it an engine turns into push. A generator burns diesel and pays for the trip through the wires. */
const FUEL={gas:{mj:120.3,work:.335,unit:'gal',name:'Gas'},e85:{mj:88.5,work:.35,unit:'gal',name:'E85'},propane:{mj:96.4,work:.335,unit:'gal',name:'Propane'},diesel:{mj:136,work:.415,unit:'gal',name:'Diesel'},hybrid:{mj:136,work:.33,unit:'gal',name:'Diesel'},battery:{mj:3.6,work:.9,unit:'kWh',name:'Battery'},reactor:{mj:1e9,work:.55,unit:'',name:'Reactor'}};
const fuelKind=E=>{if(E.design)return{diesel:'diesel',e85:'e85',lpg:'propane'}[E.design.fuel]||'gas';const s=(E.source+' '+E.name).toLowerCase();return E.kind==='gas'||E.kind==='diesel'?E.kind:/fusion|fission|reactor|nuclear/.test(s)?'reactor':/cummins|diesel|4bt|kubota|generator|genset|turbine/.test(s)?'hybrid':'battery'};
// how many newtons of shove at the tire it takes to bend each axle's tie rod
const TIE={'toyota 8':1.75e4,'dana 30':1.45e4,'dana 35':1.4e4,'chrysler 8.25':1.8e4,'dana 44':2.1e4,'ford 8.8':2e4,'ford 9':2.2e4,'dana 60':3.5e4,'14 bolt':3.6e4,'dana 80':4.6e4,'rockwell':7e4,'portal':5e4,'custom':2.8e4};
const num=(v,d,a,b)=>{v=typeof v==='string'?parseFloat(v):v;return Number.isFinite(v)?clamp(v,a??-1e9,b??1e9):d},str=(v,d,n=80)=>typeof v==='string'&&v.trim()?v.trim().slice(0,n):d,pick=(v,list,d)=>list.includes(v)?v:d;
/* axle centre to the bottom of the diff, in inches. Less if somebody's cut the bottom off it */
const hangs=x=>typeof Axle!=='undefined'?Axle.low(x):AXLES[axleKind(x.name)].low;
const color=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v.trim())?v.trim():d;

/* what you can do to a motor without swapping it. hp, tq: times what it made. at: where in the revs it moves. heat: how much more there is to get rid of. low: what's left right off idle */
const MODS={
  turbo:{name:'Turbo kit',hp:1.42,tq:1.36,at:450,heat:1.22,low:.9,lb:58,cost:850,tier:1,ok:e=>!e.turbo,say:'A lot more, a little later. Runs hotter.'},
  blower:{name:'Supercharger',hp:1.28,tq:1.32,at:-250,heat:1.2,low:1.12,lb:72,cost:1400,tier:2,ok:e=>e.kind==='gas',say:'All of it, right off idle.'},
  cam:{name:'Cam, intake and headers',hp:1.17,tq:1.03,at:450,heat:1.03,low:.84,lb:-12,cost:420,tier:1,ok:e=>e.kind==='gas',say:'Wakes up on top. Gives some back down low.'},
  stroke:{name:'Low-end build',hp:.98,tq:1.12,at:-350,heat:1.03,low:1.2,lb:0,cost:380,tier:0,ok:e=>e.kind==='gas',say:'A mild cam and tight compression. Grunt where you crawl.'},
  tune:{name:'Tune and injectors',hp:1.1,tq:1.1,at:0,heat:1.07,low:1,lb:0,cost:260,tier:0,ok:()=>true,say:'Same motor, more fuel, better manners.'},
  propane:{name:'Propane kit',hp:1.18,tq:1.2,at:0,heat:1.14,low:1,lb:46,cost:300,tier:1,ok:e=>e.kind==='diesel',say:'A breath of it with the diesel. Old trick, still works.'}};
const COOLING=[{name:'Stock radiator',k:1,cost:0,tier:0,lb:0,say:'Fine until you ask a lot of it for a long time.'},{name:'Big radiator, electric fan',k:1.5,cost:240,tier:0,lb:22,say:'Moves air when you aren’t moving. Keeps some of it going even with no fan belt.'},{name:'Radiator in the back',k:2.1,cost:560,tier:1,lb:88,say:'Two fans and all the room it wants, where nothing can poke a hole in it.'}];
const BRAKES={stock:{name:'What it came with',k:1,soak:.42,cost:0,tier:0,say:'Drums in back. They quit for a while after a creek.'},disc:{name:'Discs all around',k:1.22,soak:.88,cost:320,tier:0,say:'Stop shorter, and they don’t mind getting wet.'},boost:{name:'Hydroboost and discs',k:1.55,soak:.88,cost:620,tier:1,say:'Runs off the steering pump. Holds a heavy rig on a hill with one foot.'}};
const RIMS={steel:'Steelies',wagon:'Wagon wheels',five:'Five spoke',slots:'Slot mags',holes:'Round holes',mesh:'Turbines',get eight(){if(typeof Runner!=='undefined')Runner.join();return'Eight spoke'},get split(){if(typeof Van!=='undefined')Van.join();return'Split spoke'}},FINISH={gloss:'Gloss',satin:'Satin',primer:'Primer',flat:'Flat'},BACKS={stock:'Stock',flatbed:'Flatbed',canopy:'Canopy',tray:'Tray and stakes'};
// the motor with everything that's bolted to it
function built(E){if(!E.mods?.length)return E;const e={...E,heat:1,low:1};for(const k of E.mods){const m=MODS[k];e.hp*=m.hp;e.torque*=m.tq;e.torqueRpm+=m.at;e.hpRpm+=Math.max(0,m.at*.6);e.heat*=m.heat;e.low*=m.low}e.redline=Math.max(E.redline,e.hpRpm*1.03);e.torqueRpm=clamp(e.torqueRpm,E.idle*1.6,e.hpRpm*.95);e.turbo=E.turbo||E.mods.includes('turbo');return e}

/* Some styles come in more than one shape. It gets worked out once, from what the truck is, and after that it's the truck's own: calling it something else doesn't change what it looks like */
const CUTS={wagon:['cherokee','samurai'],pickup:['toyota','ford'],suv:['square','suburban']},cutOf=o=>{const b=o.body,n=(o.name||'').toLowerCase();return b.style==='wagon'?b.width<63||/samurai|sj ?4|jimny|sidekick/.test(n)?'samurai':'cherokee':b.style==='pickup'?b.width<69&&!/ford|f-?[1-4]\d0/.test(n)||/toyota|hilux|tacoma/.test(n)?'toyota':'ford':b.style==='suv'?/[’']?(7[3-9]|8\d)\b|square|blazer|k5|k10|k20/.test(n)?'square':'suburban':null};
function normalize(src){
  const b=src&&typeof src==='object'?src:{},o={};
  o.name=str(b.name,'Unnamed rig',48);o.story=str(b.story,'',400);
  const B=b.body||{},style=pick(B.style,[...Object.keys(STYLES),...Object.keys(Long.LAY)],'pickup'),st=STYLES[style];
  o.body={style,color:color(B.color,'#5f737d'),trim:color(B.trim,'#24272a'),accent:color(B.accent,'#2f62b0'),stripe:color(B.stripe,null),width:num(B.width,st.width,40,120),nose:num(B.nose,st.nose,6,110),tail:num(B.tail,st.tail,6,140),tall:num(B.tall,st.tall,20,150),
    doors:pick(B.doors,['full','half','none'],style==='flatfender'||style==='buggy'||style==='tub'||style==='bare'?'none':'full'),parts:(Array.isArray(B.parts)?B.parts:[]).filter(x=>typeof x==='string').map(x=>x.toLowerCase().slice(0,30)).filter((x,i,l)=>l.indexOf(x)===i).slice(0,80),banner:str(B.banner,'',18),badge:str(B.badge,'',8)};
  if(st.cab)o.body.cab=st.cab; // one with a file of its own brings its own inside (runner.js)
  let ax=Array.isArray(b.axles)&&b.axles.length?b.axles.slice(0,6):[{},{}];const lay=Long.LAY[style];if(lay)ax=Long.ends(ax,lay);
  o.axles=ax.map((a,i)=>{a=a||{};const n=ax.length,front=i<n/2,name=str(a.name,'Custom axle',44),K=AXLES[axleKind(name)],s=a.suspension||{},track=num(a.track,66,40,110),parts=Array.isArray(s.parts)?cleanParts(s.parts,track):[],type=parts.length?'custom':s.type==='custom'?'4link':pick(s.type,Object.keys(SUSP),'4link'),d=SUSP[type];
    return{name,position:num(a.position,i*st.wb/Math.max(1,n-1),0,520),track,gear:num(a.gear,4.1,1,40),diff:pick(a.diff,['open','lsd','selectable','auto','welded','spool'],'open'),driven:a.driven!==false,
      shaft:num(a.shaft,front?K.f:K.r,500,90000),weight:num(a.weight,front?K.lb[0]:K.lb[1],60,4000),portal:num(a.portal,0,0,10),steer:num(a.steer,i===0?1:0,-1,1),
      suspension:{type,up:num(s.up,d.up,1,20),down:num(s.down,d.down,1,parts.some(p=>p.long)?Canti.down:24),rate:num(s.rate,0,0,6000),damping:num(s.damping,1,.2,3),wrap:pick(s.wrap,['stock','stacked','traction bar'],'stock'),sway:num(s.sway,0,0,3),spring:pick(s.spring,['coil','coilover','air','hydro'],type.startsWith('leaf')?undefined:'coilover'),...(parts.length?{name:str(s.name,nameDesign(parts),40),parts}:{})}}});
  // what it all bolts to, if that's been changed from what it came with
  if(b.frame&&!lay&&typeof b.frame==='object'&&typeof Frame!=='undefined'){const f=Frame.tidy(b.frame);if(!Frame.same(f,Frame.came(o)))o.frame=f}
  // one you've built yourself: what's in it decides what it takes and what it weighs
  if(typeof Axle!=='undefined')ax.forEach((q,i)=>{if(q?.design&&!lay&&typeof q.design==='object')Axle.rig(Object.assign(o.axles[i],{design:q.design}),i<ax.length/2)});
  o.axles.sort((p,q)=>p.position-q.position);const p0=o.axles[0].position;o.axles.forEach(a=>a.position-=p0);
  for(let i=1;i<o.axles.length;i++)if(o.axles[i].position-o.axles[i-1].position<20)o.axles[i].position=o.axles[i-1].position+44;
  if(!o.axles.some(a=>a.driven))o.axles.forEach(a=>a.driven=true);if(!o.axles.some(a=>a.steer)&&b.steering!=='skid'&&!lay)o.axles[0].steer=1;
  const T=b.tires||{};o.tires={size:num(T.size,35,20,80),width:num(T.width,12.5,5,34),wheel:num(T.wheel,17,8,40),psi:num(T.psi,10,2,80),tread:pick(T.tread,Object.keys(TREAD),'mud'),beadlock:T.beadlock!==false};o.tires.wheel=Math.min(o.tires.wheel,o.tires.size*.62);if(T.design&&!lay)o.tires.design=T.design;
  // tracks that go on where the tires were. Size is still how tall it stands
  const kit=T.track==='long'?'all':T.track;if(lay)Long.shoe(o,T,lay);else if(TRACKS[kit]){o.tires.track=kit;o.tires.belt=num(T.belt,15,8,48);o.tires.reach=num(T.reach,o.tires.size*1.22,o.tires.size*.8,160)}if(o.tires.design)typeof Tire!=='undefined'?Tire.rig(o):delete o.tires.design;
  const E=b.engine||{},kind=pick(E.kind,['gas','diesel','electric','hydraulic'],'gas'),servo=kind==='electric'||kind==='hydraulic';
  o.engine={name:str(E.name,'Engine',60),kind,hp:num(E.hp,servo?300:200,5,20000),torque:num(E.torque,servo?300:250,5,60000),hpRpm:num(E.hpRpm,kind==='diesel'?3200:4500,200,20000),torqueRpm:num(E.torqueRpm,kind==='diesel'?1800:2800,100,18000),idle:servo?0:num(E.idle,750,300,2000),redline:num(E.redline,servo?6000:kind==='diesel'?3600:5400,300,24000),
    cylinders:Math.round(num(E.cylinders,servo?0:8,0,24)),motors:pick(E.motors,['one','per axle','per wheel'],'one'),source:str(E.source,'',60),turbo:!!E.turbo};if(E.design&&typeof E.design==='object'&&typeof Forge!=='undefined'&&!servo)o.engine=Forge.rig(E);else{const m=(Array.isArray(E.mods)?E.mods:[]).filter((k,i,l)=>MODS[k]&&l.indexOf(k)===i&&MODS[k].ok(o.engine)&&!servo);if(m.length)o.engine.mods=m}
  if(!o.engine.design)o.engine.redline=Math.max(o.engine.redline,o.engine.hpRpm*(servo?1:1.03));o.engine.torqueRpm=Math.min(o.engine.torqueRpm,o.engine.hpRpm*.95);
  const G=b.transmission||{},gears=(Array.isArray(G.gears)?G.gears:[]).map(x=>num(x,0)).filter(x=>x>.2&&x<40).sort((p,q)=>q-p).slice(0,18);
  o.transmission={name:str(G.name,servo?'Direct drive':'Transmission',50),kind:pick(G.kind,['manual','automatic','none'],servo&&!gears.length?'none':'manual'),gears:gears.length?gears:servo?[1]:[3.8,2.1,1.35,1],reverse:num(G.reverse,gears[0]||(servo?1:3.8),.3,40),/* always in all wheel drive, with a diff between the front and the back */...(G.center==='open'&&!servo?{center:'open'}:{})};
  o.transferCases=(Array.isArray(b.transferCases)?b.transferCases:servo?[]:[{name:'Transfer case',low:2.7}]).slice(0,3).map(c=>({name:str(c?.name,'Transfer case',40),low:num(c?.low,2.7,1,8),...(c?.design&&typeof c.design==='object'?{design:c.design}:{})})).filter(c=>c.low>1.05);if(G.design&&typeof G.design==='object'){o.transmission.design=G.design;delete o.transmission.center}if(o.transferCases.length)delete o.transmission.center;
  const N=o.axles.length,span=o.axles[N-1].position||1;
  o.tank=num(b.tank,{gas:{pickup:17,wagon:20,suv:37,runner:23,van:20,flatfender:12,kei:10,cabover:50,buggy:12,cat:40,tub:7,bare:16,deckcat:42,jointed:42}[style],diesel:{pickup:17,wagon:20,suv:37,runner:23,van:20,flatfender:12,kei:10,cabover:60,buggy:12,cat:40,tub:7,bare:16,deckcat:42,jointed:42}[style],hybrid:45,battery:75,reactor:0}[fuelKind(o.engine).replace(/e85|propane/,'gas')],0,3000);
  o.weight=num(b.weight,4200,900,180000);const least=o.axles.reduce((s,a)=>s+a.weight+2*wheelLb(o.tires),0);o.weight=Math.max(o.weight,least*1.6);
  o.frontWeight=num(b.frontWeight,N>2?50:55,25,75);o.belly=num(b.belly,Math.max(9,o.tires.size*.58),6,70);o.cgHeight=num(b.cgHeight,o.tires.size*.5+o.body.tall*.31,14,150);
  o.steerAngle=num(b.steerAngle,34,8,50);o.steering=lay?pick(b.steering,lay.steer,lay.steer[0]):pick(b.steering,['manual','assist','full hydro','skid'],'assist');if(o.steering==='skid')o.axles.forEach(a=>{a.steer=0;if(a.diff==='welded'||a.diff==='spool'||a.diff==='auto')a.diff='open'});o.winch=num(b.winch,9000,0,90000);o.active=!!b.active;o.linked=!!b.linked;
  o.ties=(Array.isArray(b.ties)?b.ties:[]).map(q=>typeof q==='string'?{link:q}:q||{}).filter((q,i,l)=>LINKED[q.link]&&l.findIndex(x=>x.link===q.link)===i).slice(0,4).map(q=>({link:q.link,valve:!!q.valve}));o.cutting=pick(b.cutting,['rear','both'],undefined);o.snorkel=!!b.snorkel;
  if(!servo&&COOLING[b.cooling|0]&&b.cooling|0)o.cooling=lay?.rear?1:b.cooling|0;if(b.rad&&typeof b.rad==='object'&&typeof Cool!=='undefined'){o.rad=b.rad;Cool.rig(o)}if(BRAKES[b.brakes]&&b.brakes!=='stock')o.brakes=b.brakes;if(b.stops&&!lay&&typeof b.stops==='object'&&typeof Brake!=='undefined'){o.stops=b.stops;Brake.rig(o)}if(b.helm&&!lay&&typeof b.helm==='object'&&typeof Steer!=='undefined'){o.helm=b.helm;Steer.rig(o)}{const W=b.wheels||{},w={};if(RIMS[W.style]&&W.style!=='steel')w.style=W.style;if(color(W.color,null))w.color=W.color;if(Object.keys(w).length)o.wheels=w}
  if(CUTS[style])o.body.cut=CUTS[style].includes(B.cut)?B.cut:cutOf(o);if(FINISH[B.finish]&&B.finish!=='satin')o.body.finish=B.finish;{const p=num(B.patina,0,0,1);if(p>.02)o.body.patina=+p.toFixed(2)}if(BACKS[B.back]&&B.back!=='stock'&&(style==='pickup'||style==='kei'))o.body.back=B.back;if(['band','triple','hood','two'].includes(B.stripes))o.body.stripes=B.stripes;if(B.amber)o.body.amber=true;{const t=str(B.door,'',12);if(t)o.body.door=t}if(B.tint)o.body.tint=pick(B.tint,['light','dark'],'dark');if(color(B.inside,null))o.body.inside=B.inside;/* stickers you've earned (feats.js) */if(Array.isArray(B.decals)){const l=[...new Set(B.decals)].filter(k=>typeof k==='string'&&/^[a-z]{2,10}$/.test(k)).slice(0,12);if(l.length)o.body.decals=l}
  o.extras=(Array.isArray(b.extras)?b.extras:[]).slice(0,60).map(e=>{const v=(x,d)=>Array.isArray(x)?[0,1,2].map(i=>num(x[i],d[i],-400,400)):d;return{shape:pick(e?.shape,['box','cylinder','sphere','cone','ring','wedge'],'box'),at:v(e?.at,[0,60,0]),size:v(e?.size,[10,10,10]).map(x=>clamp(Math.abs(x),.3,400)),turn:v(e?.turn,[0,0,0]),color:color(e?.color,'#8a8f92'),finish:pick(e?.finish,['paint','metal','glow','glass','canvas','wood'],'paint'),.../* a load: what to draw there (freight.js). The physics only wants the box */typeof e?.look==='string'?{look:e.look.slice(0,12)}:{}}});
  // still being built: what nobody's picked yet. It weighs what its pieces weigh
  if(typeof Box!=='undefined'&&(o.transmission.design||o.transferCases.some(c=>c.design)))Box.rig(o);
  if(lay)Long.settle(o,b,lay);else if(b.todo&&typeof Bare!=='undefined'){const l=Bare.tidy(b.todo);if(l.length){o.todo=l;Bare.settle(o)}}
  return o}
const TRACKS={all:'Tracks all around',rear:'Tracks in back, tires in front'};
/* one track unit, in metres and kilograms, hung on a hub h off the ground. Its outline is a list of spots: [back, down, which way it faces (2), how much of the weight it takes] */
const podLb=t=>.34*t.reach*t.belt+22;
function beltOf(o,i,h){const t=o.tires,N=o.axles.length;if(!t.track||t.track==='rear'&&i<N/2)return null;const L=t.reach*IN,wid=t.belt*IN,match=t.track==='rear'&&o.axles.some((a,j)=>a.driven&&j<N/2),drive=match?t.size/2*IN:h*.62,r=Math.min(h*.31,L*.2),X=L/2-r,Y=h-r,pts=[],n=9,k=1/(3*n);
  for(let j=0;j<n;j++)pts.push([lerp(-X,X,j/(n-1)),h,0,1,k*(j&&j<n-1?1:.8)]);for(const s of[-1,1])for(const q of[16,36,58,82,106]){const a=q*DEG;pts.push([s*(X+r*Math.sin(a)),Y+r*Math.cos(a),s*Math.sin(a),Math.cos(a),k*(q>90?.6:.85)])}
  const m=podLb(t)*LB,K=6e5*Math.min(1.8,L/1.1);return{len:L,wid,h,r,drive,pts,dig:h*.5,far:Math.hypot(L/2,h),k:K,c:K*.0105,m,I:m*(L*L/13+h*h/5),stop:t.reach>90?.16:.5,bush:t.reach>90?9e3:220,rub:18}}
const tireLb=t=>.0548*t.size*t.size*Math.pow(t.width/12.5,.7),wheelLb=t=>t.design&&typeof Tire!=='undefined'?Tire.lb(t):tireLb(t)+14+t.wheel*1.15+(t.beadlock?19:0);

/* what a spec sheet doesn't say about a motor: how it gets its air, what it does when it can't, and what comes out the back. Worked out from what's in it, so one you built and one from the store go by the same rules.
   L: liters. rich: how much of its air the fuel uses up, foot down with the turbo awake. 1 is every bit of it, and past about .7 it starts to show. stop: how far past that the pump will go when the air isn't there yet, which is how black it gets.
   psi, wake: boost, on one that didn't come off the dyno with its own. vac: how hard it holds back with your foot off, in Nm. idles: how much of its push it can use to keep itself running. snap: how quick the air follows your foot.
   tilt: how steep before a carburetor floods, in degrees. lope: how rough it idles, 0 to 1. seal: seconds of boiling over the head gasket's good for */
function lungs(E){const D=E.kind==='diesel',own=E.design,d=typeof Forge!=='undefined'?Forge.tidy(own||Forge.from(E)):null,has=k=>!!E.mods?.includes(k),T=E.torque*FTLB,L=d?Forge.litres(d):T/(E.turbo?(D?95:125):75),head=d?.head||(D?'di':'push');
  let psi=0,size=0,lag=0;if(!own&&E.turbo){const it=d&&AIRS_[d.air].kind==='turbo'&&!has('turbo');psi=it?d.psi:D?14:8;size=it?d.size:clamp(E.hp/700,.12,.8);lag=d?Forge.lag({...d,air:it?d.air:'turbo',size,cooler:it?d.cooler:0}):.8}
  // what it breathes when it's pulling hardest: so many times what it would on its own, less whatever the heat of squeezing it takes back
  const c=own&&E.curve,top=c?c.reduce((a,b)=>b[1]>a[1]?b:a)[2]||0:psi,air=(1+.95*top/14.7)*(top>1?.84+.055*(+d?.cooler||0):.97),work={idi:.33,di:.40,rail:.42}[head]||.4,pump=own&&D?d.pump:.8,rail=head==='rail';
  const rich=D?clamp(4*Math.PI*T/(L*1e-3)/(work*42.8e6)*14.5/(1.2*.88*air)*(has('tune')?1.14:1),.34,1.7):1,stop=!D?9:has('tune')?1.7:pump>=.95?1.3+(pump-.95)*2.2:!top?9:(rail?.80:.94)-.34*Math.max(0,.8-pump),carb=!D&&d&&['one','two','four'].includes(d.feed)&&d.fuel!=='lpg';
  return{D,L,rich,stop:Math.max(stop,rich*1.04),...(own?{}:{psi,lag,wake:[.16+.12*size,.16+.22*size]}),rail,vac:L*(D?5.5:7),idles:D?.75:carb?.28:.42,snap:.119*(d?{long:.85,mid:1,short:1.2}[d.intake]||1:1),tilt:carb?FEEDS[d.feed].tilt:0,lope:D?0:clamp(((d?.cam||200)-208)/46+(has('cam')?.45:0),0,1),seal:D?60:d&&(d.block!=='iron'||head!=='push'&&head!=='flat')?30:45}}

/* the part of a body that holds air, in metres from the middle of the weight. That's what floats a truck (hullOf, physics.js). z: the firewall, where the floor steps up to clear the back axle, and the back wall. y: how high the
   floor is before that and after it. w: how wide. Anything with no cab, or nothing but tubes, has nothing to float on. Doors only slow the water down, and old ones not by much */
function shellOf(st,{W,nose,tail,rock,hood,zs,R,open}){const k=st.style,f=zs[0],r=zs[zs.length-1],l=f-r;let z,y=rock,y2=rock;
  if(k==='bare'||k==='buggy')return{skin:.3};
  if(k==='pickup'){z=[f-.5,f-.5-clamp(1.35+(l-2.6)*.5,1.1,2.3)];z.push(z[1])}else if(k==='kei'||k==='cabover'||k==='deckcat'){const a=nose-.2,b=a-(k==='kei'?1.1:1.55);z=[a,b,b];y=y2=rock+(k==='cabover'?.5:k==='kei'?.12:0)}
  else if(k==='cat')z=[nose-.2,-tail+.3,-tail+.3];else if(open)z=[nose-.1,-tail+.1,-tail+.1],y=y2=rock-.04;else{const b=-tail+.12;z=[f-.5,Math.max(b,Math.min(r+R+.06,f-1.1)),b];y2=rock+.12}
  const L=z[0]-z[2],d=st.doors;return{z,y:[y,y2],w:W*(open?.9:.8),leak:.006+.0022*L+(d==='half'?.006:0),...(d==='full'||open?{}:{gap:d==='none'?.35*L:.3*L,sill:d==='none'?.12:Math.max(.3,hood-y)}),/* no doors, and nothing holds water in above the sides of the tub */...(d==='none'&&!open?{rail:hood-.05}:{})}}

/* ---------- shop units to physics ---------- */
function toPhysics(o){
  const N=o.axles.length,R=o.tires.size/2*IN,wid=o.tires.width*IN,rub=typeof Tire!=='undefined'?Tire.phys(o):null,slosh=rub?Tire.waterLb(o.tires)*LB*.8:0,mw=wheelLb(o.tires)*LB,M=(o.weight-(o.rear?o.rear.weight:0))*LB,a=o.axles.map(x=>x.position*IN),span=a[N-1]||1;
  const lane=o.tires.track==='long'?Long.of(o):null,podK=o.axles.map((x,i)=>lane?null:beltOf(o,i,1)),mws=podK.map(b=>b?b.m:mw),mu=o.axles.map((x,i)=>lane?lane.mu:x.weight*LB+2*mws[i]),Ms=M-mu.reduce((p,q)=>p+q,0),perTire=M*GRAV/(2*N),kv=8500*(o.tires.psi+(rub?rub.carc:5))*(wid/.318)*Math.sqrt(R/.47)*(rub?rub.stiff:1),hub=lane?lane.hub:R-Math.min(perTire/kv,R*.2);
  const xcg=(1-o.frontWeight/100)*span,xs=(M*xcg-mu.reduce((p,m,i)=>p+m*a[i],0))/Ms,hs=(M*o.cgHeight*IN-mu.reduce((p,m)=>p+m*hub,0))/Ms,mean=a.reduce((p,q)=>p+q,0)/N,S2=a.reduce((p,q)=>p+(q-mean)**2,0)||1;
  const st=o.body,W=st.width*IN,nose=xs+st.nose*IN,tail=span-xs+st.tail*IN,len=nose+tail,by=o.belly*IN-hs,rock=lane?lane.floor-hs:by+3.5*IN,tall=st.tall*IN,roof=rock+tall;
  const servo=o.engine.kind==='electric'||o.engine.kind==='hydraulic',bolt=k=>st.parts.some(p=>p.includes(k)),slick=bolt('skid plate')?.24:.36,guard=bolt('diff guard')?.3:undefined;
  const hl=o.helm&&typeof Steer!=='undefined'?Steer.phys(o):null;
  const long=lane?Long.rig(o,lane,xs,hs,Ms):null,axles=long?long.axles:o.axles.map((x,i)=>{const belt=beltOf(o,i,hub),s=x.suspension,own=s.parts&&(SPRINGS[s.parts.find(p=>p.part==='spring')?.kind]||{hz:s.parts.some(p=>p.part==='leaf'&&p.shackle==='both')?1.28:1.45}),F=Ms*GRAV*Math.max(.25/N,1/N+(xs-mean)*(a[i]-mean)/S2),m=F/2/GRAV,t=x.track*IN;let k=s.rate?s.rate*LBIN:m*(2*Math.PI*(own||SUSP[s.type]).hz)**2;if(!s.rate&&s.parts?.some(p=>p.long))k=Math.min(k,F/2/(s.down*Canti.sag*IN)); // springs long enough for all that droop are softer ones
   
    const S=own&&drawnToPhysics(s.parts,{t:x.track,dir:a[i]<=mean?-1:1,F,k,m,up:s.up*IN,down:s.down*IN});if(S&&s.rate)k*=S.lean;const d=S?{hz:own.hz,cb:S.spring?.cb??.3,cr:S.spring?.cr??.58,perch:S.perch/t,friction:S.rub,wrap:0}:SUSP[s.type],cc=2*Math.sqrt(k*m),K=AXLES[axleKind(x.name)],shaft=x.shaft*FTLB,front=a[i]<=xs;
    const lim=typeof Axle!=='undefined'&&o.engine.motors!=='per wheel'?Axle.limits(x,i<N/2):null;
    const up=x.portal*IN,low=hangs(x)*IN,split=S?!!(S.arms||S.hinge):s.type==='independent',solid=!split,off=!solid?0:front&&N===2?-.17*t:0,pts=!solid?[]:[{at:[off,up-low,0],part:'diff',mu:guard},{at:[off,up-low*.8,.1],part:'diff',mu:guard},{at:[off,up-low*.8,-.1],part:'diff',mu:guard},{at:[t*.3,up-K.tube*IN-.01,0],part:'axle tube'},{at:[-t*.3,up-K.tube*IN-.01,0],part:'axle tube'}];
    return{z:xs-a[i],y:hub-hs,track:t,mass:x.weight*LB,steer:x.steer,lead:i===0||(x.steer>0),crab:x.steer?Math.abs(x.steer):null,driven:x.driven,diff:x.diff,gear:x.gear,shaft:o.engine.motors==='per wheel'?1e9:shaft,shaftK:clamp(12700*Math.pow(x.shaft/5000,4/3),7000,90000),shaftC:clamp(12700*Math.pow(x.shaft/5000,4/3),7000,90000)*.009,tie:TIE[axleKind(x.name)]*(o.steering==='full hydro'?1.25:1)*(hl?.tie||1)*(lim?.rod||1),...(lim?{...(x.driven?{ring:Math.min(lim.ring,lim.diff)*FTLB}:{}),...(lim.joint!=null?{joint:lim.joint*FTLB,loss:lim.loss}:{}),...(solid?{tube:lim.tube/Math.max(.09,t/2-d.perch*t)}:{})}:{}),
      wheel:belt?{R:hub,wid:belt.wid,m:belt.m,I:.5*belt.m*.45*belt.drive**2+.6,rim:hub*.6,rated:1e9,belt}:{R,wid,m:mw,I:.78*(mw-slosh)*R*R,rim:Math.min(R*.72,o.tires.wheel*IN/2+.015),rated:4500},points:pts,portal:up,diffX:off,
      susp:{type:s.type,k,F0:F/2,cb:d.cb*cc*s.damping,cr:d.cr*cc*s.damping,up:s.up*IN,down:s.down*IN,perch:d.perch*t,friction:d.friction?d.friction*clamp(m/480,.5,3):0,wrap:(d.wrap||0)*(s.wrap==='stacked'?2.6:s.wrap==='traction bar'?14:1)*Math.max(1,m/450),sway:(S?S.sway:s.sway)*k,arm:clamp(span/N*.62,.55,1.15),split,rise:S?S.rise:.6,...(S?{drawn:S,wrap:S.wrap,bump:S.bump,offset:S.offset}:{})}}});
  const steers=axles.filter(x=>x.steer),fixed=axles.filter(x=>!x.steer),pivot=long?0:fixed.length?fixed.reduce((p,x)=>p+x.z,0)/fixed.length:axles.reduce((p,x)=>p+x.z*(1-Math.abs(x.steer)+.01),0)/axles.reduce((p,x)=>p+1-Math.abs(x.steer)+.01,0);
  // where metal can touch the ground, front to back
  const P=[],pt=(x,y,z,part,mu)=>P.push({at:[x,y,z],part,mu}),fr=Math.min(.42,W*.27),zs=axles.map(x=>x.z);
  const free=z=>!lane&&zs.every(q=>Math.abs(q-z)>R*.62);if(lane)Long.metal(lane,pt,{W,nose,tail,by,hs,rock,roof,slick});else for(let i=0;i<=10;i++){const z=lerp(-tail+.25,nose-.25,i/10);if(z>zs[N-1]-.3&&z<zs[0]+.3){pt(fr,by+.03,z,'frame',slick<.3?.3:undefined);pt(-fr,by+.03,z,'frame',slick<.3?.3:undefined)}}
  const mid=(zs[0]+zs[N-1])/2;if(!lane){pt(0,by,mid+.25,'skid plate',slick);pt(0,by,mid-.2,'skid plate',slick)}if(bolt('basket'))for(const x of[-.3,.3])pt(x*W,by+8*IN,-tail-.42,'rear bumper');
  for(let i=0;i<=8;i++){const z=lerp(zs[N-1],zs[0],i/8);if(free(z))for(const s of[1,-1])pt(s*(W/2-.02),rock,z,'slider',.36)}
  const fb=lane?lane.lip[0]-hs:by+6*IN,rb=lane?lane.lip[1]-hs:by+9*IN;for(const x of[-.44,-.15,.15,.44]){pt(x*W,fb,nose-(Math.abs(x)>.3?.1:0),'front bumper');pt(x*W,rb,-tail+(Math.abs(x)>.3?.05:0),'rear bumper')}
  const hood=rock+st.nose*0+STYLES[st.style].hood*IN*(tall/(STYLES[st.style].tall*IN)),cab=st.style==='pickup'?[zs[0]-.55,zs[0]-1.55]:st.style==='kei'||st.style==='cabover'||st.style==='cat'?[nose-.1,nose-1.6]:[zs[0]-.75,-tail+.25];
  if(!lane)for(const s of[1,-1]){pt(s*W*.46,hood,nose-.12,'fender');pt(s*W*.40,roof,cab[0]-.35,'roof');pt(s*W*.40,roof,cab[1],'roof');pt(s*W*.48,(rock+hood)/2,mid,'door');pt(s*W*.48,hood*.55+roof*.45,mid,'door');pt(s*W*.47,hood,-tail+.08,'bed corner')}
  let boxTop=0;for(const e of o.extras){if(e.shape==='wedge'||e.shape==='cone')continue;const y=(e.at[1]+e.size[1]/2)*IN-hs,z=xs-e.at[2]*IN;if(y>roof-.2&&e.size[0]*e.size[2]>300){boxTop=Math.max(boxTop,y);for(const sx of[1,-1])for(const sz of[1,-1])pt(-e.at[0]*IN+sx*e.size[0]/2*IN,y,z+sz*e.size[2]/2*IN,'roof')}}
  const flo=lane?.float?lane.float.map(p=>[p[0],p[1]-hs,xs-p[2]]):[];if(!flo.length)for(let i=0;i<5;i++)for(const s of[1,-1])flo.push([s*W*.4,rock+.12,lerp(-tail+.2,nose-.2,i/4)]);
  const lows=[1,...o.transferCases.map(c=>c.low)];let cases=[1];if(o.transferCases.length===1)cases=[1,lows[1]];if(o.transferCases.length>1){const c=o.transferCases.map(x=>x.low);const set=new Set();for(let m=0;m<1<<c.length;m++)set.add(+c.reduce((p,q,i)=>m>>i&1?p*q:p,1).toFixed(4));cases=[...set].sort((p,q)=>p-q)}
  const E=built(o.engine),T=E.torque*FTLB,idx=axles.map((x,i)=>i).filter(i=>axles[i].driven),rear=o.rear?Long.behind(o):null,fk=fuelKind(E),gain=FUEL[fk].work,mk=(ids,share)=>servo?
    {servo:E.kind==='hydraulic'?'hydro':'elec',Tmax:T,Pmax:E.hp*HP*share,wR:E.redline*RPM,wT:0,wP:E.hpRpm*RPM,gain,house:(E.kind==='hydraulic'?2200:600)/gain*share,J:clamp(T*1.4e-4,.02,2.5),Jo:.12,kp:0,gears:o.transmission.gears,reverse:o.transmission.reverse,cases,axles:ids,idle:0,drag:0}:
    {Tmax:T,Pmax:E.hp*HP,wT:E.torqueRpm*RPM,wP:E.hpRpm*RPM,wR:E.redline*RPM,...(E.curve?{curve:E.curve.map(([r,t,b])=>[r*RPM,t*FTLB,b||0]),lag:Forge.lag(E.design)}:{}),idle:E.idle*RPM,...(typeof Forge!=='undefined'&&(E.kind==='gas'||E.kind==='diesel')?(l=>({valves:l.valves*RPM,rods:l.rods*RPM,cyl:E.cylinders||8}))(Forge.limits(E)):{}),gain,low:clamp((E.kind==='diesel'?(E.turbo?.62:.4):.42)*(E.low||1),.2,.8),eff:cases.map((c,i)=>[.9,.85,.8,.77][Math.min(3,i)]),J:(.07+T*6.5e-4)*(E.kind==='diesel'?1.7:1),Jo:.12+M*2e-5,drag:6+T*.07,gov:T*.05,clutch:T*2.3,fluid:o.transmission.kind==='automatic'?T/(E.kind==='diesel'?195:230)**2:0,gears:o.transmission.gears,reverse:o.transmission.reverse,cases,axles:ids,...(lane?{eased:true}:{}),...(o.transmission.center?{center:1}:{}),...(typeof Box!=='undefined'?Box.phys(o,axles,cases,by):{})};
  if(rear)idx.push(N+rear.axles.findIndex(x=>x.driven));let units=E.motors==='per axle'||E.motors==='per wheel'?idx.map(i=>mk([i],1/idx.length)):[mk(idx,1)];if(E.motors==='per wheel')units.forEach(u=>{u.Tmax*=2;u.J*=2});
  const rad=o.rad&&typeof Cool!=='undefined'?Cool.phys(o):null;if(rad?.drag)for(const u of units)u.fan=rad.drag/u.wR/units.length;
  units.forEach(u=>{if(u.servo){u.kp=Math.min(u.Tmax/(.02*u.wR),.35*u.J/H)}});
  // anything that burns something has to breathe
  if(!servo){const l=lungs(E);for(const u of units){u.lungs=l;if(l.lag)u.lag=l.lag}}
  const Iz=Ms*(W*W*.8+tall*tall*.6)/12,Ix=Ms*(len*len*.72+tall*tall*.6)/12,Iy=Ms*(len*len*.72+W*W*.8)/12;
  return{mass:Ms,total:M,I:[Ix,Iy,Iz],axles,points:P,units,psi:o.tires.psi,tread:o.tires.tread,beadlock:o.tires.beadlock,rubber:rub,steerMax:(hl?Steer.lock(o):o.steerAngle)*DEG,...(hl?{helm:hl}:{}),...(bolt('traction control')?{tc:1}:{}),skid:o.steering==='skid',steerRate:{manual:.62,assist:.95,'full hydro':1.25,skid:2.2,levers:2.4,joint:1}[o.steering],pivot,...(long?{lanes:long.lanes}:{}),...(lane?.glass?{glass:true}:{}),...(o.steering==='levers'?{levers:lane.split}:{}),...(rear?{rear,joint:Long.joint(o)}:{}),brake:M*GRAV*1.05*(lane?lane.drive:R)/(2*N)*1.5*BRAKES[o.brakes||'stock'].k,soak:BRAKES[o.brakes||'stock'].soak,...(o.stops&&typeof Brake!=='undefined'?{stops:Brake.phys(o)}:{}),cooling:COOLING[o.cooling|0].k,heat:E.heat||1,fans:rad?rad.where==='back'?2:FANS[o.rad.fan].n?1:0:o.cooling|0,...(rad?{rad}:{}),
    half:W/2,nose,tail,roof,rock,belly:by,hood,hub,hs,cg:o.cgHeight*IN,xs,span,float:flo,drag:M*1.6,air:.6*.62*W*(tall+.35),intake:[W*.3,o.snorkel?roof:hood-4*IN,nose-.55],sealed:servo,fairlead:[0,fb+.03,nose+.04],winch:o.winch*LB*GRAV,fold:1.32,hitch:rear?[0,Long.pin(o)[0]-hs,-tail-Long.pin(o)[1]]:[0,rb-.10,-tail-.17],receiver:[0,rb-.02,-tail+.02],fuel:{kind:fk,size:o.tank,joules:o.tank*FUEL[fk].mj*1e6},ties:o.ties.map(q=>({...q,k:axles.reduce((p,x)=>p+x.susp.k,0)/N*(q.link==='pitch'?.8:1.3)})),cutting:o.cutting||null,active:o.active?2.2*Ms*GRAV/N:0,activeMax:Ms*GRAV/N*.85,linked:o.linked,...(typeof Frame!=='undefined'&&N>1&&!lane?{frame:{k:Frame.twist(o)*FTLB*180/Math.PI,bend:Frame.bend(o)*FTLB,kind:Frame.of(o).kind}}:{}),shell:shellOf(st,{W,nose,tail,rock,hood,zs,R,open:st.style==='tub'||lane?.boat}),cases,R,roll:(axles.find(x=>x.driven)||axles[0]).wheel.belt?.drive||R,wid:axles[0].wheel.wid,mw,boxTop,...(st.style==='tub'||lane?.boat||bolt('floats')?{boat:true}:{})}}

/* ---------- the numbers you'd ask about ---------- */
function specs(o,P=toPhysics(o)){
  const lane=P.lanes,total=P.total+(P.rear?P.rear.total:0),t=o.transmission.gears,low=P.cases[P.cases.length-1],g=o.axles.find(a=>a.driven).gear,R=P.R,servo=!!P.units[0].servo,circ=2*Math.PI*P.roll,mph=(rpm,ratio)=>rpm/ratio*circ*60/1609.344;
  const pow=built(o.engine).hp*HP*.86;let vp=1;while(vp<90&&P.air*vp**3+total*GRAV*(lane?.05:.018)*vp<pow)vp+=.25;const crawl=t[0]*low*g,topRatio=t[t.length-1]*g,n=o.axles.length,A=P.axles,f=A[0],r=A[n-1],hub=P.hub,gnd=-P.hs,Rl=hub,fb=lane?P.fairlead[1]-.03:P.belly+6*IN,rb=lane?P.receiver[1]+.02:P.belly+9*IN;
  const app=P.nose-f.z>R?Math.atan2(fb-gnd,Math.max(.02,P.nose-.05-f.z-R*.55)):Math.PI/2,dep=Math.atan2(rb-gnd,Math.max(.02,P.tail+r.z-R*.55));
  let brk=180;for(let i=1;i<n;i++){const half=(A[i-1].z-A[i].z)/2-R*.0,h=P.belly-gnd;if(!lane)brk=Math.min(brk,2*Math.atan2(h,half)/DEG)}
  const tip=Math.atan((P.axles[0].track/2+P.wid*.32)/P.cg)/DEG,flip=Math.atan((P.xs+(-r.z)-0+0)/P.cg)/DEG,back=Math.atan(((o.axles[n-1].position*IN)-(1-o.frontWeight/100)*P.span)/P.cg)/DEG;
  const flex=A.map((a,i)=>{const s=a.susp;return s.split?(s.up+s.down)/IN:(s.up+s.down)/(2*s.perch)*a.track/IN});
  const u=P.units[0],stall=(servo?P.units.reduce((p,x)=>p+x.Tmax*x.gears[0]*x.cases[x.cases.length-1]*A[x.axles[0]].gear,0):u.Tmax*crawl*.85)/P.roll; // N at the ground
  // how hard it presses on the ground, in psi: what decides if you're on top of the snow or in it
  let area=0;for(const a of P.rear?[...P.axles,...P.rear.axles]:P.axles){const w=a.wheel;area+=2*(w.belt?w.belt.wid*w.belt.len*.92:w.wid*2*Math.sqrt(2*P.R*Math.max(.008,P.R-P.hub))*.82)}
  return{press:total*GRAV/area/6895,crawl,idleMph:servo?0:mph(o.engine.idle,crawl),topMph:Math.min(mph(o.engine.redline,topRatio),vp*2.23694),rpm70:70*1609.344/60/circ*topRatio,clear:lane?o.belly:(P.hub+A[0].portal-hangs(o.axles[0])*IN)/IN,clearRear:lane?o.belly:(P.hub+r.portal-hangs(o.axles[n-1])*IN)/IN,belly:o.belly,approach:app/DEG,departure:dep/DEG,breakover:brk,tip,back,flexF:flex[0],flexR:flex[n-1],pull:stall/total/GRAV,weight:o.weight,ratio:crawl}}

/* ---------- how far it goes on a tank ----------
   Road: holding sixty (or as close as it gets) on the flat. Trail: a slow day of rock and hills, about two miles an hour. */
const ROLL={street:.013,all:.016,mud:.022,sticky:.028,paddle:.03,bog:.034,snow:.018};
function range(o,P=toPhysics(o)){const F=FUEL[P.fuel.kind];if(P.fuel.kind==='reactor')return{kind:'reactor'};const u=P.units[0],servo=!!u.servo,n=P.units.length,g=o.axles.find(a=>a.driven).gear,R=P.roll,G=o.transmission.gears,drag=w=>servo?0:u.drag*(.45+.75*w/u.wR)*w,cart=P.cart;
  const M=P.total+(cart?.total||0)+(P.rear?.total||0),top=specs(o,P).topMph/2.23694,v=Math.min(26.8,top*.92),need=(P.air*1.15+(cart?cart.air*.8:0))*v**3+M*GRAV*ROLL[o.tires.tread]*v,wr=Math.max(v/R*G[G.length-1]*g,u.idle*1.4),road=(need/.86+drag(wr))/u.gain+(servo?u.house*n:0);
  const vt=1,wt=clamp(vt/R*G[0]*P.cases[P.cases.length-1]*g,u.idle*1.5,u.wR*.5),trail=(M*GRAV*.13*vt/.62+drag(wt))/u.gain+(servo?u.house*n:0),J=P.fuel.joules;
  return{kind:P.fuel.kind,size:P.fuel.size,mph:v*2.23694,miles:J/road*v/1609.344,mpg:v/1609.344/(road/(F.mj*1e6)),hours:J/trail/3600,perHour:trail*3600/(F.mj*1e6),unit:F.unit}}

/* ---------- what a good shop would tell you before you built it ---------- */
function shopNotes(o,P=toPhysics(o)){
  const S=specs(o,P),n=[],add=(bad,t)=>{if(!n.some(x=>x.t===t))n.push({bad,t})},R=P.R,W=o.weight,ax=o.axles,servo=!!P.units[0].servo,ft=x=>Math.round(x/50)*50;
  // a wedged tire on one corner, plus the jolt of a clutch. Turned joints give up sooner.
  const weak=ax.filter(a=>a.driven&&o.engine.motors!=='per wheel').map(a=>{const need=Math.min(.46,1.15/ax.length)*W*(a.diff!=='open'?1:.62)*o.tires.size/24*1.02*(servo?1.1:1.35),c=a.design&&typeof Axle!=='undefined'?Axle.chain(a,ax.indexOf(a)<ax.length/2,a.steer?.57:0)[0]:null,lim=c?c[2]:a.shaft*(a.steer?.8:1);return{a,need,lim:c?c[2]:a.shaft,what:c?.[1],k:need/lim}}),over=weak.filter(x=>x.k>1.02),near=weak.filter(x=>x.k>.8&&x.k<=1.02),names=l=>l.length===ax.length&&l.length>2?'Every axle':l.map(x=>x.a.name).join(' and ');
  if(P.lanes)return Long.notes(o,P,S,n,add);if(over.length)add(2,`${over[0].what||'Shafts'} in ${names(over).replace('Every','every')} break${over[0].what&&!/s$/.test(over[0].what)?'s':''} around ${ft(over[0].lim).toLocaleString()} ft-lb. One wedged ${o.tires.size}-inch tire can ask for about ${ft(over[0].need).toLocaleString()}.`);
  if(near.length)add(1,`${names(near)} ${near.length>1&&!names(near).startsWith('Every')?'are':'is'} close to the limit on ${o.tires.size}s. Go easy when a tire is wedged and turned.`);
  // ahead of the axles
  const box=typeof Box!=='undefined'&&Box.open(o),opened=box&&Box.made(o);
  if(opened){const[,name,has,need]=Box.chain(o,P)[0],k=need/has,go=/s$/.test(name)?'':'s';if(k>.8)add(k>1.02?2:1,`${name} give${go} up around ${ft(has).toLocaleString()} ft-lb, and it could see ${ft(need).toLocaleString()}.${k>1.02?'':' Go easy on the clutch.'}`);const b=Box.bends(o,P),l=Box.limits(o);for(const q of['f','r'])if(b[q]!=null&&b[q]>l[q].bend)add(2,`The ${q==='f'?'front':'rear'} driveshaft runs out of room with that axle hanging. It has to bend ${b[q]}° and the joint stops at ${l[q].bend}.`)}
  else if(box){const T=Box.T(o),most=Box.spec(o.transmission).most;if(T>most*1.3)add(0,`That’s a lot of motor for this gearbox. Its maker says ${ft(most).toLocaleString()} ft-lb, and it’s getting ${ft(T).toLocaleString()}.`)}
  if(ax.length===2&&!servo&&!opened){const dz=(ax[1].position*IN)*.42,drop=(P.belly+.12)-(P.axles[0].y-P.axles[0].susp.down)-(ax[0].design&&typeof Axle!=='undefined'?(Axle.pinion(ax[0])+HOUSES[axleKind(ax[0].name)].ring*.17)*IN:0),ang=Math.atan(drop/dz)/DEG;if(ang>32)add(1,`The front driveshaft runs about ${Math.round(ang)}° at full droop. Plan on a double cardan or a limit strap.`)}
  if(S.tip<37)add(2,`Top heavy. It tips at about ${Math.round(S.tip)}° sideways before the springs even lean.`);else if(S.tip<41)add(1,`Tips at about ${Math.round(S.tip)}° on a side hill, so keep your lines straight up and down.`);
  if(S.back<42)add(1,`Steep climbs will lift the front. It wants to go over backward at about ${Math.round(S.back)}°.`);
  {const D=ax.filter(a=>a.driven),odd=D.find(a=>Math.abs(a.gear/D[0].gear-1)>.012);if(odd&&!servo&&o.engine.motors==='one')add(2,`The gears don’t match: ${D[0].gear.toFixed(2)} in one axle and ${odd.gear.toFixed(2)} in another. They’ll fight each other everywhere but ice.`)}
  if(!servo&&S.crawl<55)add(1,`A ${Math.round(S.crawl)}:1 crawl ratio is tall for ${o.tires.size}s. Expect to ${o.transmission.kind==='automatic'?'ride the brakes':'slip the clutch'}.`);if(o.transmission.center)add(0,`All wheel drive all the time, half to each end, and nothing locks. ${P.tc?'When a tire spins, the traction control drags its brake and the others get the push.':'So whichever tire slips easiest decides how hard the rest can push.'}`);
  if(S.pull<.62)add(2,`Not enough gear or motor. In its lowest gear it can only push ${S.pull.toFixed(2)} times its own weight, so steep rock will stall it.`);else if(S.pull<.95)add(1,`Torque is thin: it can push ${S.pull.toFixed(2)} times its own weight in low. Ledges will need a run at them.`);
  if(!servo&&S.rpm70>3000)add(0,`${Math.round(S.rpm70).toLocaleString()} rpm at 70 in top gear.`);
  {const T=o.tires,q=T.design&&typeof Tire!=='undefined'&&Tire.open(o)?Tire.low(o):null;if(q){if(q[1]&&T.psi<q[0])add(1,q[1]==='bead'?`${T.psi} psi’s too low for these tires. A hard shove sideways will roll one off the rim. ${q[0]} is about as low as they go.`:`${T.psi} psi’s too low for these tires. The rim will find the first sharp rock. ${q[0]} is about as low as they go.`)}
  else if(T.psi<=8&&!T.beadlock)add(1,`${T.psi} psi without beadlocks can roll a tire off the rim.`)}
  if(o.helm&&typeof Steer!=='undefined')for(const[k,t]of Steer.notes(o))add(k,t);
  if(o.stops&&typeof Brake!=='undefined'){const q=Brake.stop(o,Brake.holds(o)[8]),h=Brake.hill(o),d=Brake.tidy(o.stops,o);if(q.first==='r')add(1,'The back brakes lock up before the front ones. Stop hard and it’ll try to turn around on you. Send less to the back.');if(q.feet>q.best*1.2&&q.k>=1)add(1,`There isn’t enough brake for tires this tall. You’d have to stand on it, and it’d still take ${Math.round(q.feet)} feet from 60.`);if(h.gone)add(2,'Ride these brakes down a long pass and they’ll quit partway. Use a lower gear.');else if(h.hot>PADS[d.f.pad].hot*1.25)add(0,'The front brakes will fade on a long hill. A lower gear fixes that for free.')}
  if(o.rad&&typeof Cool!=='undefined'){const d=Cool.tidy(o.rad,o),r=Cool.phys(o),W=Cool.work(o,P),hot=built(o.engine).heat||1,t=id=>Cool.settle(r,W.find(q=>q.id===id),32,hot).t,bad=['crawl','road','sand','pass'].find(id=>t(id)>r.boil);if(bad)add(2,`It’ll boil over ${W.find(q=>q.id===bad).say}. It needs more radiator, or more fan.`);else if(Math.max(t('sand'),t('pass'))>112)add(1,'It’ll run hot when it’s working hard. Keep an eye on the gauge.');if(d.fan==='fixed')add(0,'Stay out of deep water with that fan. It’ll grab hold and bend into the radiator.');if(d.fan==='none'&&d.where==='front')add(1,'With no fan it only cools off when it’s moving.');if(r.ice>-12)add(0,`There isn’t much antifreeze in it. It’ll freeze at ${Cool.F(r.ice)}°.`)}
  if(S.breakover<40)add(1,`Long belly: ${Math.round(S.breakover)}° of breakover. It will hang up on crests.`);
  const c=P.cart;if(c){const t=c.total/LB,q=c.onBall/GRAV/LB,say=x=>Math.round(x/10)*10;if(c.over)add(2,`The trailer is ${say(c.over).toLocaleString()} lb over what it’s rated to carry.`);if(t>W*1.2)add(1,'The trailer weighs more than the truck. It will push you down hills, so stay in low.');if(q>W*.13)add(1,`${say(q).toLocaleString()} lb on the ball is a lot for ${W.toLocaleString()} lb of truck. The front tires will get light on climbs.`)}
  if(o.engine.kind==='hydraulic'){const v=o.engine.hp*HP*.8/(P.total*GRAV*.55)*2.23694;if(v<4)add(1,`The pump runs out at about ${v.toFixed(1)} mph on a 33° climb.`)}
  if(o.cutting){const l=ax.filter((a,i)=>(o.cutting==='both'||i>=ax.length/2)&&a.driven&&['welded','spool','auto'].includes(a.diff));if(l.length)add(1,`Cutting brakes don’t do much with a locked axle. ${l[0].name} stops both its tires together. An open diff or a locker you can turn off lets one stop by itself.`)}
  for(const a of ax)if(a.suspension.type==='radius'){add(0,'Radius arms bind when the axle twists, so this end will flex less than its shocks allow.');break}
  if(ax.some(a=>a.suspension.type.startsWith('leaf')&&a.suspension.wrap==='stock')&&o.engine.torque*S.crawl/W>7)add(0,'Leaf packs will wind up under this much gear. You can watch the pinion climb.');
  const st=ax.filter(a=>a.steer).length;if(st===ax.length&&st>1)add(0,'Every axle steers. Press Z to crab sideways.');
  if(!n.some(x=>x.bad))add(0,'Nothing scary in this one.');return n.sort((p,q)=>q.bad-p.bad).slice(0,6)}

/* ---------- tracks as long as the rig ----------
   Not a kit where a tire was. One belt down each side, and the whole machine is built around the pair of them, so its body, its tracks and its steering come as a set. lay it out in inches:
   ends: the wheel at the front of the belt, then the one at the back. How high its middle sits, and how big it is to the inside of the belt. cog: which of those is the sprocket. drive: its radius
   row: the road wheels. How many, how big, how far behind the front end the first one is, and how far ahead of the back end the last one is
   rate: pounds to push one road wheel up an inch. beam: the road wheels hang on a beam of their own, on two leaf springs
   split: how much one side slows down, and the other speeds up, with a lever all the way back
   The snowcat's numbers are a Thiokol 1202's. The carrier's are out of the operator's manual for a BV206. */
const Long={
  LAY:{
    deckcat:{size:27,wb:114,track:64,belt:36,most:[24,40],steer:['levers','skid'],ends:[[15.7,8.2],[17.7,7.1]],cog:1,drive:7.87,row:[4,10.2,24,22.5],thick:1.5,rate:320,up:3,down:3,wheel:55,lb:.04,tight:900,floor:28,lip:[21,24],split:.24,cg:26,belly:14,front:52,shaft:6200,axle:310},
    jointed:{size:30,wb:82.7,track:48.4,belt:24.4,most:[18.4,28.4],steer:['joint'],ends:[[21.7,6.6],[11,7.5]],cog:0,drive:7.17,row:[4,7.5,14.2,21.3],thick:1.2,rate:685,up:2,down:2,wheel:62,lb:.08,tight:1200,floor:30.7,lip:[24,24],boat:1,glass:1,cg:32,belly:13.8,front:53,shaft:5200,axle:260,
      beam:{lb:490,y:14.2,at:[21,62],rate:[285,285],up:4,down:4.5},rear:{weight:4400,nose:21.7,tail:24.4,tall:65.8,front:52,cg:33,rate:[340,340]},pin:[24.4,13.8],gap:27.6}},
  // a build comes in with however many axles. Only the two ends of the belt matter here
  ends(l,q){const a=l[0]||{},z=l.length>1?l[l.length-1]||{}:{};return[a,z].map((x,i)=>{const s=x.suspension||{};return{...x,name:x.name||(i===q.cog?'Sprocket end':'Idler end'),position:i?num(z.position,q.wb,q.wb*.9,q.wb*1.12):0,track:num(x.track,q.track,q.track-4,q.track+6),driven:i===q.cog,steer:0,portal:0,shaft:num(x.shaft,q.shaft,1500,90000),weight:num(x.weight,q.axle,60,900),diff:q.steer.includes('levers')?'open':x.diff,suspension:{type:'leaf',up:num(s.up,q.beam?.up??q.up,1.5,q.beam?6:4),down:num(s.down,q.beam?.down??q.down,1.5,q.beam?6:4),rate:num(s.rate,0,0,2000),damping:s.damping}}})},
  shoe(o,T,q){o.tires.track='long';o.tires.size=q.size;o.tires.wheel=Math.round(q.size*.55);o.tires.belt=num(T.belt,q.belt,...q.most);o.tires.reach=Math.round(this.flat(o,q)/IN);o.tires.psi=10;o.tires.beadlock=false;delete o.tires.design},
  // how much of the belt lies flat, in metres: the road wheels, and a little past the ones on the ends
  flat(o,q){const wb=o.axles[1].position;return(wb-q.row[2]-q.row[3]+(q.beam?22:6))*IN},
  settle(o,b,q){const w=num(b.cgHeight,q.cg,20,70);o.belly=num(b.belly,q.belly,8,24);o.cgHeight=w;o.frontWeight=num(b.frontWeight,q.front,40,62);o.active=o.linked=false;o.ties=[];delete o.cutting;o.body.doors=pick(b.body?.doors,['full','half','none'],'full');o.body.width=Math.max(o.body.width,o.axles[0].track+o.tires.belt);
    if(q.rear){const r=b.rear&&typeof b.rear==='object'?b.rear:{},d=q.rear;o.rear={weight:num(r.weight,d.weight,2600,16000),nose:num(r.nose,d.nose,14,40),tail:num(r.tail,d.tail,14,60),tall:num(r.tall,d.tall,20,90),frontWeight:num(r.frontWeight,d.front,40,62),cgHeight:num(r.cgHeight,d.cg,24,80)};o.weight=Math.max(o.weight,o.rear.weight+3600);o.steerAngle=num(b.steerAngle,32,16,38)}},
  // laid out in metres, before anybody knows where the weight is. mu: what one end of both tracks weighs, when that isn't part of the body
  of(o){const q=this.LAY[o.body.style==='jointedRear'?'jointed':o.body.style],k=IN,t=q.thick*k,wid=o.tires.belt*k,wb=o.axles[1].position*k,x=o.axles[0].track*k/2,n=q.row[0],a=q.row[2]*k,z=wb-q.row[3]*k,back=o.body.style==='jointedRear',B=q.beam,r=q.row[1]*k,
      wheels=[{at:0,up:q.ends[0][0]*k,r:q.ends[0][1]*k},...Array.from({length:n},(_,i)=>({at:lerp(a,z,i/(n-1)),up:r+t-.012,r,road:true})),{at:wb,up:q.ends[1][0]*k,r:q.ends[1][1]*k}],round=2*(wb+.9*(q.ends[0][1]+q.ends[1][1])*k),beltKg=q.lb*o.tires.belt*round/k*LB,beamKg=B?B.lb*LB+beltKg:0;
    return{q,back,x,wid,t,wb,wheels,round,beltKg,beamKg,mu:beamKg,hub:B?B.y*k:wheels[q.cog?n+1:0].up,drive:q.drive*k,floor:q.floor*k,lip:q.lip.map(v=>v*k),split:q.split,boat:!!q.boat,glass:!!q.glass,cog:q.cog,len:this.flat(o,q)}},
  /* the two ends of the belts, as axles, and everything in between. Every spring starts out holding what the rig weighs right there, so it sits level.
     xs: how far behind the front end the middle of the weight is. hs: how high */
  rig(o,L,xs,hs,Ms){const{q,wheels,wid,t}=L,k=IN,B=q.beam,W=wheels.map(w=>({z:xs-w.at,y:w.up-hs,r:w.r,road:!!w.road})),n=W.length,T=q.tight*LB*GRAV,run=j=>{const A=W[j],b=W[j+1],d=Math.hypot(b.z-A.z,b.y-A.y),s=(A.r-b.r)/d;return d*Math.sqrt(1-s*s)},lift=W.map(()=>0);
    for(let j=0;j<n-1;j++){const f=T*(W[j].y-W[j].r-W[j+1].y+W[j+1].r)/run(j);lift[j]-=f;lift[j+1]+=f}
    const side=Ms*GRAV/2,half=L.beamKg,zb=xs-L.wb/2,at=B?B.at.map(v=>xs-v*k):[0,0],leaf=B?[side*at[1]/(at[1]-at[0]),side*at[0]/(at[0]-at[1])]:[0,0],load=side+half*GRAV,turn=half*GRAV*zb;
    // the road wheels share it out in a straight line, front to back
    const row=W.map((w,j)=>j).filter(j=>W[j].road),N=row.length;let b=0,g=0,e=load,h=turn;for(const j of row){const z=W[j].z;b+=z;g+=z*z;e+=lift[j];h+=lift[j]*z}const det=N*g-b*b,F0=j=>(e*g-b*h+(N*h-b*e)*W[j].z)/det;
    const sus=o.axles.map(x=>x.suspension),kw=(B?q.rate:sus[0].rate||q.rate)*LBIN,per=load/row.length/GRAV,cc=2*Math.sqrt(kw*per),d=sus[0].damping,mw=q.wheel*LB*.5+L.beltKg*.5/n;
    // where it feels for the ground. Under a wheel the belt's backed up by rubber, and in between it's only as stiff as it is tight
    const S=1e6,spots=[],spot=(j,f,l,len)=>{const s=1/(1/(S*l)+(len?len*f*(1-f)/T:0))/3;spots.push({j,f,k:s,c:s*.0105,h:len&&f>.01?9:4})};for(const f of[.12,.4,.7,1])spot(-1,f,(W[0].r+t)*.45);for(let j=0;j<n-1;j++){const len=run(j),end=!W[j].road||!W[j+1].road;for(const f of end?[.1,.3,.5,.7,.9]:[0,1/3,2/3])spot(j,f,len/(end?5:3),len);if(j===n-3)spot(j,1,len/3)}for(const f of[.12,.4,.7,1])spot(n-1,f,(W[n-1].r+t)*.45);
    // the belt squashes a little more under some wheels than others, and the springs make up the difference
    const press=W.map(()=>0);for(const p of spots)if(p.j>0&&W[p.j].road&&(!p.f||W[p.j+1].road)){press[p.j]+=3*p.k*(1-p.f);if(p.f)press[p.j+1]+=3*p.k*p.f}
    for(const j of row)Object.assign(W[j],{F0:F0(j)+kw*((F0(j)-lift[j])/press[j]-.012),k:kw,cb:(B?.14:.62)*cc*d,cr:(B?.18:.86)*cc*d,fr:B?0:160,up:(B?q.up:sus[0].up)*k,down:(B?q.down:sus[0].down)*k,m:mw});
    const I=.5*(L.beltKg*L.drive**2+(n-2)*q.wheel*LB*.5*L.drive**2+1.2),K0=clamp(12700*Math.pow(o.axles[q.cog].shaft/5000,4/3),7000,90000),len=L.len;
    const lanes={x:L.x,wid,t,drive:L.drive,T,pitch:Math.abs(W[1].z-W[2].z),wrap:1.83,dig:.2,far:Math.max(W[0].y,W[n-1].y)+hs+.4,kz:2.1e5*Math.sqrt(wid/.62),cz:950,spots,wheels:W,cog:q.cog,
      ...(B?{beam:{m:half,I:[half*(L.wb*L.wb*1.15+.12)/12,half*(L.wb*L.wb*1.15+.3)/12,half*.075],y:B.y*k-hs,z:zb,in:.17,up:.02,at:at.map(z=>z-zb),links:[...at.flatMap(z=>[.10,-.10].map(y=>({A:[.10,B.y*k-hs+y,z],B:[-.12,y,z-zb],k:3e6}))),{A:[L.x-.2,B.y*k-hs+.02,zb+.72],B:[-.2,.02,.09],k:3e6}]}}:{})};
    const axles=o.axles.map((x,i)=>{const w=wheels[i?n-1:0],up=w.up,s=sus[i],leafK=B?(s.rate||(L.back?q.rear:B).rate[i])*LBIN:kw*row.length/2,ms=B?leaf[i]/GRAV:side/2/GRAV,c2=2*Math.sqrt(leafK*Math.max(60,ms));
      return{z:xs-w.at,y:up-hs,track:L.x*2,mass:L.mu,steer:0,lead:i===0,crab:null,driven:i===q.cog,diff:x.diff,gear:x.gear,shaft:x.shaft*FTLB,shaftK:K0,shaftC:K0*.009,tie:1e9,points:[],portal:0,diffX:0,
        wheel:{R:up,wid,m:L.beltKg/2,I,rim:w.r*.6,rated:1e9,belt:{len:len/2,wid,h:up,r:w.r,drive:L.drive,pts:[],dig:.2,far:(w.r+t)*1.25,k:S,c:S*.0105,m:L.beltKg/2,I:1,stop:.2,bush:0,rub:0,long:true}},
        susp:{type:'leaf',k:leafK,F0:B?leaf[i]:side/2,cb:.24*c2*s.damping,cr:.36*c2*s.damping,up:(B?s.up:sus[0].up)*k,down:(B?s.down:sus[0].down)*k,perch:B?L.x-.17:L.x,friction:B?260:0,wrap:0,sway:0,arm:.7,split:true,rise:.6}}});
    return{axles,lanes}},
  // what's hard enough to touch: the pan between the belts, the edges of the deck, the two ends, and the cab
  metal(L,pt,{W,nose,tail,by,hs,rock,roof,slick}){const x=L.x-L.wid/2-.07;for(let i=0;i<=8;i++){const z=lerp(-tail+.42,nose-.42,i/8);for(const s of[1,-1])pt(s*x*.85,by,z,i%2?'frame':'skid plate',slick<.3?.3:undefined)}for(let i=0;i<=6;i++)for(const s of[1,-1])pt(s*(W/2-.02),rock,lerp(-tail+.05,nose-.10,i/6),'slider',.36);
    const deck=!L.boat,w=deck?.82:W*.47,h=lerp(rock,roof,.45),back=deck?nose-1.66:-tail+.06,[zh,zr]=deck?[.16,.52]:L.back?[.04,.07]:[.54,.78];for(const s of[1,-1]){pt(s*w,h,nose-zh,'fender');if(L.boat&&!L.back)pt(s*w,lerp(rock,h,.46),nose-.11,'fender');pt(s*w*.94,roof,nose-zr,'roof');pt(s*w*.94,roof,back,'roof');pt(s*w,lerp(rock,h,.5),(nose+back)/2,'door');pt(s*w,lerp(h,roof,.45),(nose+back)/2,'door');pt(s*(W/2-.05),rock+.10,-tail+.05,'bed corner')}},
  /* ---------- a rig in two pieces ----------
     The back half gets worked out by the same code as the front half, because it's the same thing without a motor in it. Its sprockets are on the end of a driveshaft that goes through the joint */
  tail(o){const r=o.rear,b={...o.body,style:'jointedRear',nose:r.nose,tail:r.tail,tall:r.tall,doors:'full'};return{...o,rear:null,body:b,weight:r.weight,frontWeight:r.frontWeight,cgHeight:r.cgHeight,extras:[]}},
  behind(o){const b=this.tail(o),P=toPhysics(b),[h,z]=this.pin(o);Object.assign(P,{units:[],coupler:[0,h-P.hs,P.nose+this.LAY[o.body.style].gap*IN-z],kind:'back half',o:b,winch:0,steerMax:0,steerRate:1,sealed:true,fold:9,intake:[0,9,0]});const c=P.coupler[2];P.C={name:'Back half',front:c-P.nose,end:c+P.tail,box:P.half};return P},
  // the pin: how high it is, and how far behind the front half's back wall
  pin(o){return this.LAY[o.body.style].pin.map(v=>v*IN)},
  joint(o){const m=o.steerAngle*DEG;return{yaw:m+.04,nod:.60,near:.38,less:.36,roll:.70,k:4e5,c:2.4e4,T:2.6e4,rate:.42,lag:.045,cr:900,cn:1.6e4,Tn:1.4e4}},
  /* ---------- cargo ----------
     What the springs under it can take, in pounds: the same rule as anything else, down two thirds of the way to the stops. On a jointed one it goes in the middle of the back half, on four packs of leaves.
     The two-track's goes on the deck, and that's behind the middle of the belts, so the last pair of road wheels gets there first */
  carry(P){const lb=N=>Math.round(N/GRAV/LB/50)*50;if(P.rear)return lb(P.rear.axles.reduce((n,a)=>n+2*a.susp.k*a.susp.up*.66,0));const W=P.lanes.wheels.filter(w=>w.road),n=W.length,m=W.reduce((s,w)=>s+w.z,0)/n,I=W.reduce((s,w)=>s+(w.z-m)**2,0)/n,l=W[n-1],e=m-(P.nose-P.tail-65.4*IN)/2;return lb(2*l.k*l.up*.66*n/(1+e*(m-l.z)/I))},
  // where the middle of it goes: [half width, how high the floor is, how far back], in inches
  bed(o){const P=toPhysics(o),b=o.body,z=o.axles[1].position;if(!o.rear)return[b.width/2-10,(P.hs+P.rock)/IN+3.7,(z+b.tail+65.4-b.nose)/2];const B=P.rear;return[b.width/2-9,(B.hs+B.rock)/IN+3,(P.xs-P.hitch[2]+B.coupler[2])/IN]},
  stow(d,lb){const r=d.rear,k=lb/(r.weight+lb);r.frontWeight=+(r.frontWeight+(50-r.frontWeight)*k).toFixed(1);r.cgHeight=+(r.cgHeight+(40-r.cgHeight)*k).toFixed(1);r.weight=Math.round(r.weight+lb);d.weight=Math.round(d.weight+lb)},
  // the springs stay the ones it had with nothing in it, so it settles when it's loaded
  keep(P,e){for(const[a,b]of[[P,e],[P.rear,e.rear]]){if(!a)continue;a.lanes.wheels.forEach((w,j)=>{const q=b.lanes.wheels[j];for(const k of['F0','k','cb','cr'])if(q[k]!==undefined)w[k]=q[k]});a.axles.forEach((x,i)=>{for(const k of['k','F0','cb','cr'])x.susp[k]=b.axles[i].susp[k]});a.brake=b.brake}},
  // what a good shop would tell you about one of these
  notes(o,P,S,n,add){const q=this.LAY[o.body.style],W=o.weight,b=o.tires.belt;
    if(S.tip<37)add(2,`Top heavy. It tips at about ${Math.round(S.tip)}° sideways before the springs even lean.`);else if(S.tip<41)add(1,`Tips at about ${Math.round(S.tip)}° on a side hill, so keep your lines straight up and down.`);
    if(S.pull<.62)add(2,`Not enough gear or motor. In its lowest gear it can only push ${S.pull.toFixed(2)} times its own weight, and turning takes a good part of that.`);
    if(o.steering==='levers')add(0,`Pull a lever and that track slows down by ${Math.round(q.split*100)} percent while the other one speeds up. It can’t turn standing still.`);if(o.steering==='skid')add(0,'A pump for each track. It can spin where it sits, and it tears up whatever’s under it.');
    if(o.rear)add(0,'It steers by bending in the middle. The back half pushes too, and goes right where the front half went.');add(0,`${S.press.toFixed(1)} psi on the ground. You press about three times that standing in your boots.`);if(P.boat)add(0,'It floats, and the tracks paddle it along at a walk.');
    const c=P.cart;if(c&&c.over)add(2,`The trailer is ${(Math.round(c.over/10)*10).toLocaleString()} lb over what it’s rated to carry.`);return n.sort((p,q)=>q.bad-p.bad).slice(0,6)}
};
if(typeof module!=='undefined')module.exports={normalize,Long,toPhysics,specs,range,shopNotes,AXLES,STYLES,SUSP};
