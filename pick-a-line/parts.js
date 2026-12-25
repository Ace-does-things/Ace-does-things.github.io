/* The parts counter: everything that can go on a rig, what it weighs, about what it costs used, and what it does.
   tier is how far along you'd be before it makes sense: 0 junkyard, 1 trail built, 2 serious money, 3 nobody has one.
   Changing a part moves the weight and where the weight sits, so nothing here is free. No drawing and no browser. */
"use strict";

/* engines: [dressed weight in lb, the engine, {cost, tier, say, re: what people call it}] */
const ENGINES=[
  [320,{name:'Toyota 22R',kind:'gas',hp:97,hpRpm:4800,torque:129,torqueRpm:2800,idle:800,redline:5400,cylinders:4},{cost:500,tier:0,re:/\b22 ?re?\b/,say:'Slow, light, and it will outlive you.'}],
  [480,V8,{cost:1100,tier:1,re:/\b(5\.0|302|five oh|five liter)\b/,say:'Light for a V8 and parts are everywhere.'}],
  [575,{name:'Chevy 350 TBI',kind:'gas',hp:210,hpRpm:4000,torque:300,torqueRpm:2800,idle:650,redline:5000,cylinders:8},{cost:900,tier:1,re:/\b(350|small block( chevy)?|sbc|tbi|5\.7)\b/,say:'Torque right off idle.'}],
  [530,{name:'GM 5.3 LM7',kind:'gas',hp:285,hpRpm:5200,torque:325,torqueRpm:4000,idle:600,redline:6000,cylinders:8},{cost:1200,tier:1,re:/\b(5\.3|lm7|ls( swap(ped)?)?|vortec 5\.?3?00?)\b/,say:'The one everybody swaps in, for good reasons.'}],
  [515,{name:'Jeep 4.0',kind:'gas',hp:190,hpRpm:4750,torque:225,torqueRpm:4000,idle:750,redline:5300,cylinders:6},{cost:500,tier:0,re:/\b(4\.0|four liter|straight six|jeep six)\b/,say:'Heavy for what it makes. Never dies.'}],
  [560,{name:'4.0 stroker, turbo',kind:'gas',hp:330,hpRpm:4900,torque:380,torqueRpm:3400,idle:800,redline:5400,cylinders:6,turbo:true},{cost:4200,tier:2,re:/\b(stroker|4\.6|4\.7 stroker|turbo(ed)? (4\.0|six|stroker))\b/,say:'The same old six, wide awake.'}],
  [600,{name:'Twin turbo 1UZ',kind:'gas',hp:520,hpRpm:5800,torque:530,torqueRpm:4000,idle:800,redline:6800,cylinders:8,turbo:true},{cost:7500,tier:2,re:/\b(1uz|lexus v ?8|twin turbo( v ?8)?)\b/,say:'Way more than the axles want.'}],
  [500,{name:'OM617 turbo diesel',kind:'diesel',hp:123,hpRpm:4350,torque:184,torqueRpm:2400,idle:750,redline:4800,cylinders:5,turbo:true},{cost:1300,tier:1,re:/\b(om ?617|mercedes( diesel)?|benz( diesel)?|five cylinder)\b/,say:'Runs on anything. Never in a hurry.'}],
  [760,{name:'Vortec 8.1',kind:'gas',hp:325,hpRpm:4200,torque:447,torqueRpm:3200,idle:600,redline:5200,cylinders:8},{cost:1800,tier:2,re:/\b(8\.1|big block|496)\b/,say:'Pulls anything, passes nothing but gas stations.'}],
  [745,{name:'Cummins 4BT',kind:'diesel',hp:105,hpRpm:2300,torque:265,torqueRpm:1600,idle:800,redline:2800,cylinders:4,turbo:true},{cost:3800,tier:2,re:/\b(4 ?bt|four ?bt|bread truck)\b/,say:'Shakes your teeth out and sips fuel.'}],
  [1100,{name:'12-valve Cummins',kind:'diesel',hp:160,hpRpm:2500,torque:400,torqueRpm:1700,idle:800,redline:2900,cylinders:6,turbo:true},{cost:4500,tier:2,re:/\b(12 ?-?valve|twelve ?-?valve|6 ?bt|cummins)\b/,say:'Half a ton of iron over the front axle.'}],
  [330,{name:'1.9 TDI',kind:'diesel',hp:90,hpRpm:3750,torque:155,torqueRpm:1900,idle:850,redline:4500,cylinders:4,turbo:true},{cost:1500,tier:1,re:/\b(tdi|1\.9|volkswagen diesel|vw diesel)\b/,say:'Light, quiet, and forever on a tank.'}],
  [400,{name:'Kubota V2403',kind:'diesel',hp:49,hpRpm:2700,torque:117,torqueRpm:1600,idle:850,redline:2900,cylinders:4},{cost:3000,tier:1,re:/\b(kubota|tractor (motor|engine)|v2403)\b/,say:'A tractor motor. It pulls like one and it’s about as fast.'}],
  [300,{name:'Three-cylinder turbo diesel',kind:'diesel',hp:58,hpRpm:3200,torque:108,torqueRpm:1900,idle:850,redline:3600,cylinders:3,turbo:true},{cost:2200,tier:1,re:/\b(three|3)[- ]?cyl(inder)?( turbo)?( diesel)?\b/,say:'Tiny, thumpy, easy to fit anywhere.'}],
  [1150,{name:'Tesla large drive unit',kind:'electric',hp:416,hpRpm:5000,torque:443,redline:9000,source:'Battery',motors:'one'},{cost:9000,tier:3,re:/\b(tesla|electric|ev swap|drive unit)\b/,say:'All of it, right now, and no sound.'}]];
const BOXES=[NP435,{name:'SM465',kind:'manual',gears:[6.55,3.58,1.7,1],reverse:6.09},{name:'SM420',kind:'manual',gears:[7.05,3.58,1.71,1],reverse:7.05},AX15,{name:'NV4500',kind:'manual',gears:[5.61,3.04,1.67,1,.75],reverse:5.61},{name:'ZF5',kind:'manual',gears:[5.72,2.94,1.61,1,.76],reverse:5.24},{name:'TH400 automatic',kind:'automatic',gears:[2.48,1.48,1],reverse:2.08},{name:'4L80 automatic',kind:'automatic',gears:[2.48,1.48,1,.75],reverse:2.07}];
const BOXMORE={NP435:{lb:130,cost:350,tier:0,re:/\bnp ?435\b/},SM465:{lb:175,cost:300,tier:0,re:/\bsm ?465\b/},SM420:{lb:135,cost:450,tier:1,re:/\bsm ?420\b/},'AX-15':{lb:100,cost:400,tier:0,re:/\bax ?-?15\b/},NV4500:{lb:195,cost:1200,tier:1,re:/\bnv ?4500\b/},ZF5:{lb:160,cost:700,tier:1,re:/\bzf ?-?5( speed)?\b/},'TH400 automatic':{lb:135,cost:500,tier:1,re:/\b(th ?400|turbo ?400|automatic|auto trans(mission)?|slush ?box)\b/},'4L80 automatic':{lb:240,cost:900,tier:1,re:/\b4 ?l ?80e?\b/},'4L85 automatic':{lb:245,cost:1100,tier:1,re:/\b4 ?l ?85e?\b/}};
const DIFFS={open:'Open',lsd:'Limited slip',selectable:'Selectable locker',auto:'Lunchbox or Detroit',welded:'Welded',spool:'Spool'};
const DIFFMORE={open:{cost:0,tier:0,say:'Turns easy. Spins the tire with nothing on it.'},lsd:{cost:250,tier:0,say:'Shares some. Better than nothing, not by a lot.'},selectable:{cost:900,tier:1,say:'Locks from the cab when you want it.'},auto:{cost:300,tier:0,say:'Locked under power, lets go in turns.'},welded:{cost:0,tier:0,say:'Always locked. Free, and hard on tires.'},spool:{cost:220,tier:1,say:'Always locked and stronger than a weld.'}};
const TREADS={mud:'Mud terrain',all:'All terrain',street:'Street',sticky:'Sticky rock tire',paddle:'Sand paddle'};
const TREADMORE={mud:{cost:0,tier:0,say:'Good at everything, loud at everything.'},all:{cost:-60,tier:0,say:'Quieter. Packs up in mud.'},street:{cost:-120,tier:0,say:'Fine until it isn’t dry pavement.'},sticky:{cost:260,tier:2,say:'Grabs rock like glue and wears out while you watch.'},paddle:{cost:120,tier:1,say:'For sand. Only sand.'}};
const LOWS=[1.96,2.28,2.46,2.61,2.72,3.8,4,4.3,4.7],RINGS=[3.07,3.55,3.73,4.1,4.3,4.56,4.88,5.13,5.29,5.38,5.71],SWAPS=['Toyota 8','Dana 30','Dana 44','Ford 8.8','Ford 9','Dana 60','14 bolt','Dana 80','Rockwell'];
const AXLEMORE={'toyota 8':{cost:350,tier:0,re:/\b(toyota (axles?|8)|toy(ota)? eight|mini ?truck axles?)\b/},'dana 30':{cost:150,tier:0,re:/\b(dana ?30|d ?30)s?\b/},'dana 44':{cost:500,tier:0,re:/\b(dana ?44|d ?44)s?\b/},'ford 8.8':{cost:250,tier:0,re:/\b(ford )?8\.8s?\b/},'ford 9':{cost:450,tier:1,re:/\b(ford (9|nine)( ?-?inch)?|(9|nine)[- ]inch)\b/},'dana 60':{cost:1300,tier:1,re:/\b(dana ?60|d ?60)s?\b/},'14 bolt':{cost:350,tier:1,re:/\b(14|fourteen)[- ]?bolts?\b/},'dana 80':{cost:900,tier:2,re:/\b(dana ?80|d ?80)s?\b/},rockwell:{cost:1200,tier:2,re:/\b(rockwells?|(2\.5|2 1\/2|two and a half|deuce)[- ]?tons?)\b/},portal:{cost:6500,tier:2,re:/\bportals?( axles?)?\b/}};
/* tires by size: [inches, usual width, cost of a set used, tier] */
const RUBBER=[[29,8.5,250,0],[31,10.5,400,0],[33,12.5,600,0],[35,12.5,900,1],[37,12.5,1300,1],[39.5,13.5,1600,1],[42,14.5,2300,2],[44,18.5,2800,2],[46,19.5,3300,2],[54,21,5200,3]];
/* bolt-ons. part is the word the body looks for. front: 100 is over the front axle, 0 over the rear. up: inches off the ground, or from the roof when it's 'roof' */
const EXTRAS=[
  {id:'winch',name:'Winch',part:'winch',lb:95,front:122,up:26,cost:450,tier:0,say:'Gets you home.',re:/\bwinch\b/,on:d=>d.winch=d.winch||9000,off:d=>d.winch=0},
  {id:'stinger',name:'Stinger bumper',part:'stinger bumper',lb:85,front:122,up:27,cost:400,tier:1,say:'Keeps it from going over the nose.',re:/\bstinger\b/},
  {id:'tube',name:'Tube bumper',part:'tube bumper',lb:80,front:120,up:27,cost:250,tier:0,re:/\btube bumpers?\b/},
  {id:'sliders',name:'Rock sliders',part:'sliders',lb:110,front:50,up:19,cost:300,tier:0,say:'Doors that still open.',re:/\b(rock )?sliders?\b/},
  {id:'cage',name:'Cab cage',part:'cab cage',lb:165,front:45,up:52,cost:900,tier:1,say:'For when it goes over.',re:/\b(cab|interior|inside|roll) cage\b/},
  {id:'exo',name:'Exo cage',part:'exo cage',lb:330,front:52,up:50,cost:1500,tier:2,say:'Saves the whole body. Heavy, and up high.',re:/\bexo( ?-?cage| ?skeleton)?\b/},
  {id:'rollbar',name:'Roll bar',part:'roll bar',lb:75,front:35,up:55,cost:180,tier:0,re:/\broll ?bar\b/},
  {id:'snorkel',name:'Snorkel',part:'snorkel',lb:10,front:85,up:60,cost:120,tier:0,say:'Breathes up at the roof.',re:/\bsnorkel\b/,on:d=>d.snorkel=true,off:d=>d.snorkel=false},
  {id:'lights',name:'Light bar',part:'light bar',lb:14,front:70,up:'roof',cost:90,tier:0,re:/\blight ?bar\b/},
  {id:'ditch',name:'Ditch lights',part:'ditch lights',lb:4,front:85,up:48,cost:60,tier:0,re:/\b(ditch|a-?pillar|pod) lights?\b/},
  {id:'rack',name:'Roof rack',part:'roof rack',lb:85,front:42,up:'roof',cost:250,tier:0,say:'Room up top, weight up top.',re:/\broof ?rack\b/},
  {id:'awning',name:'Awning',part:'awning',lb:35,front:42,up:'roof',cost:150,tier:0,re:/\bawning\b/},
  {id:'spare',name:'Spare on the back',part:'spare',lb:115,front:-18,up:44,cost:150,tier:0,re:/\bspare\b/},
  {id:'toolbox',name:'Toolbox',part:'toolbox',lb:70,front:12,up:42,cost:80,tier:0,re:/\btool ?box\b/},
  {id:'flares',name:'Fender flares',part:'flares',lb:16,front:50,up:40,cost:120,tier:0,re:/\b(fender )?flares\b/},
  {id:'mirrors',name:'Mirrors',part:'mirrors',lb:8,front:75,up:50,cost:40,tier:0,re:/(?<!tow )\bmirrors\b/},
  {id:'steps',name:'Side steps',part:'steps',lb:40,front:50,up:20,cost:80,tier:0,re:/\bside steps\b/}];
const PAINT_=[['Olive','#5f6548'],['Slate','#5f737d'],['Navy','#2f4560'],['Forest','#33503f'],['Sage','#8f9f86'],['Sand','#b9a27c'],['Cream','#e4dac4'],['Bone','#efe9dc'],['Rust','#9c5338'],['Burnt orange','#b96a3c'],['Mustard','#c39a45'],['Brick','#8b3d35'],['Burgundy','#5e2f35'],['Brown','#6a5140'],['Charcoal','#3c4144'],['Black','#26282a'],['Silver','#a9adac'],['Sky','#8aa9ba']];
const HUES=[[/\bolive( drab| green)?\b/,'Olive'],[/\b(slate|gr[ae]y( blue)?)\b/,'Slate'],[/\bnavy( blue)?\b/,'Navy'],[/\b(forest|dark|hunter) ?green\b/,'Forest'],[/\bsage( green)?\b/,'Sage'],[/\b(sand|tan|khaki|desert tan)\b/,'Sand'],[/\bcream\b/,'Cream'],[/\b(white|bone)\b/,'Bone'],[/\brust(y| red| orange)?\b/,'Rust'],[/\b(burnt )?orange\b/,'Burnt orange'],[/\b(mustard|yellow)\b/,'Mustard'],[/\b(brick( red)?|red)\b/,'Brick'],[/\b(burgundy|maroon|wine)\b/,'Burgundy'],[/\bbrown\b/,'Brown'],[/\bcharcoal\b/,'Charcoal'],[/\bblack\b/,'Black'],[/\bsilver\b/,'Silver'],[/\b(sky|light|baby) ?blue\b/,'Sky'],[/\bblue\b/,'Navy'],[/\bgreen\b/,'Forest']];
const WHEELER={manual:{name:'Manual',cost:0,tier:0,say:'Honest, heavy at a crawl.'},assist:{name:'Hydro assist',cost:350,tier:1,say:'A ram helps you turn big tires.'},'full hydro':{name:'Full hydraulic',cost:900,tier:2,say:'No steering shaft at all. Turns anything, numb on the road.'}};

/* put weight on a rig somewhere, or take it off, and let the balance and height follow */
function putWeight(d,lb,front,up){const W=d.weight,n=Math.max(900,W+lb),k=lb/n;d.frontWeight=+clamp(d.frontWeight+(front-d.frontWeight)*k,25,75).toFixed(1);d.cgHeight=+clamp(d.cgHeight+(up-d.cgHeight)*k,14,150).toFixed(1);d.weight=Math.round(n)}
const roofOf=d=>d.belly+3.5+d.body.tall,midway=d=>d.belly+10;
/* ---------- the ways to change a rig. Each takes a build and changes it in place ---------- */
const SWAP={
  tires(d,v,w){const k=v-d.tires.size,was=wheelLb(d.tires)*2*d.axles.length;d.tires.size=v;if(w)d.tires.width=w;else{const r=RUBBER.find(r=>r[0]===v);if(r)d.tires.width=r[1]}d.belly=+clamp(d.belly+k/2,6,70).toFixed(1);d.cgHeight=+clamp(d.cgHeight+k/2,14,150).toFixed(1);d.weight=Math.round(d.weight+wheelLb(d.tires)*2*d.axles.length-was)},
  axle(d,ids,v){const N=d.axles.length;for(const k of ids){const a=d.axles[k],front=k<N/2,K=AXLES[axleKind(v)],lb=K.lb[front?0:1];putWeight(d,lb-a.weight,front?100:0,d.tires.size/2);a.weight=lb;a.shaft=front?K.f:K.r;a.name=v+(front?' front':' rear');a.portal=axleKind(v)==='portal'?4.5:0}},
  engine(d,name){const b=ENGINES.find(e=>e[1].name===name);if(!b)return;const a=ENGINES.find(e=>e[1].name===d.engine.name),was=fuelKind(normalize(d).engine),bed=d.body.parts.includes('bed engine');putWeight(d,b[0]-(a?a[0]:d.engine.kind==='diesel'?700:520),bed?18:92,midway(d)+8);d.engine={...b[1],motors:'one'};if(fuelKind(normalize(d).engine)!==was)delete d.tank;
    // a motor on its own needs no gearbox. Anything with pistons does
    if(b[1].kind==='electric'){d.transmission={name:'Direct drive',kind:'none',gears:[1],reverse:1}}else if(d.transmission.kind==='none')d.transmission=structuredClone(BOXES[0]);if(!d.transferCases.length&&b[1].kind!=='electric')d.transferCases=[{name:'Transfer case',low:2.72}]},
  box(d,name){const b=BOXES.find(x=>x.name===name);if(!b)return;putWeight(d,BOXMORE[name].lb-(BOXMORE[d.transmission.name]?.lb??140),72,midway(d));d.transmission=structuredClone(b)},
  low(d,i,v){const had=!!d.transferCases[i];if(+v)d.transferCases[i]={name:i?'Second case':'Transfer case',low:+v};else d.transferCases.splice(i,1);d.transferCases=d.transferCases.filter(Boolean);const has=!!d.transferCases[i];if(had!==has)putWeight(d,has?85:-85,52,midway(d))},
  extra(d,e,on){const has=d.body.parts.includes(e.part);if(on===has)return;const up=e.up==='roof'?roofOf(d)+3:e.up+d.belly-20;putWeight(d,on?e.lb:-e.lb,e.front,up);d.body.parts=on?[...d.body.parts,e.part]:d.body.parts.filter(p=>p!==e.part);(on?e.on:e.off)?.(d)},
  style(d,v){const st=STYLES[v],o=STYLES[d.body.style];Object.assign(d.body,{style:v,width:st.width,nose:st.nose,tail:st.tail,tall:st.tall,doors:v==='flatfender'||v==='buggy'?'none':'full'});d.cgHeight=+(d.cgHeight+(st.tall-o.tall)*.31).toFixed(1)},
  susp(d,ids,type){for(const k of ids){const s=d.axles[k].suspension;d.axles[k].suspension={type,up:SUSP[type].up,down:SUSP[type].down,damping:s.damping,sway:s.sway}}},
  design(d,ids,q){for(const k of ids){const s=d.axles[k].suspension;d.axles[k].suspension={type:'custom',name:q.name,parts:structuredClone(q.parts),up:q.up??s.up,down:q.down??s.down,rate:q.rate||0,damping:s.damping||1}}},
  tie(d,link,on,valve){d.ties=(d.ties||[]).filter(t=>t.link!==link);if(on)d.ties.push({link,valve:!!valve})}};

/* ---------- what goes first ----------
   For each thing that can break: how hard the worst it'll see is, next to what it takes. Under one and it holds */
function weakest(o,P){const servo=!!P.units[0].servo,W=o.weight,n=o.axles.length,l=[];if(o.engine.motors!=='per wheel')o.axles.forEach((a,i)=>{if(!a.driven)return;const need=Math.min(.46,1.15/n)*W*(a.diff!=='open'?1:.62)*o.tires.size/24*1.02*(servo?1.1:1.35);l.push({what:n>2?`axle ${i+1} shafts`:i<n/2?'front shafts':'rear shafts',k:need/(a.shaft*(a.steer?.8:1)),need,has:a.shaft})});
  P.axles.forEach((a,i)=>{if(a.steer)l.push({what:i<n/2?'tie rod':'rear tie rod',k:.55*W*LB*GRAV/a.tie})});return l.sort((p,q)=>q.k-p.k)[0]||{what:'nothing',k:0}}
const holds=k=>k>1.02?'will break':k>.8?'is close':'is fine';
/* everything that changed between two builds, worst news and best news first. good: 1 better, -1 worse, 0 just different */
function effects(a,b,PA=toPhysics(a),PB=toPhysics(b)){
  const A=specs(a,PA),B=specs(b,PB),out=[],r1=v=>(Math.round(v*10)/10).toLocaleString('en-US'),r0=v=>Math.round(v).toLocaleString('en-US'),sg=v=>v>0?'+':'−',add=(big,good,t,k)=>out.push({big,good,t,k});
  const c0=Math.min(A.clear,A.clearRear),c1=Math.min(B.clear,B.clearRear),dc=c1-c0;if(Math.abs(dc)>=.1)add(Math.abs(dc)*1.6,Math.sign(dc),`${sg(dc)}${r1(Math.abs(dc))} in under the diffs`,'clear');
  const dw=b.weight-a.weight;if(Math.abs(dw)>=8)add(Math.abs(dw)/a.weight*22,-Math.sign(dw),`${sg(dw)}${r0(Math.abs(dw))} lb`,'weight');
  const g=B.crawl/A.crawl;if(Math.abs(g-1)>.02)add(Math.abs(Math.log(g))*4,g>1?1:-1,`${r0(B.crawl)}:1 crawl`,'crawl');
  const p=B.pull/A.pull;if(Math.abs(p-1)>.05&&Math.abs(g-1)<=.02)add(Math.abs(Math.log(p))*3,p>1?1:-1,`${p>1?'+':'−'}${r0(Math.abs(p-1)*100)}% push in low`,'pull');
  const h=b.engine.hp-a.engine.hp;if(Math.abs(h)>=5)add(Math.abs(h)/60,Math.sign(h),`${sg(h)}${r0(Math.abs(h))} hp`,'hp');
  const v=B.topMph/A.topMph;if(Math.abs(v-1)>.05)add(Math.abs(Math.log(v))*2,v>1?1:-1,`${r0(B.topMph)} mph flat out`,'top');
  const wa=weakest(a,PA),wb=weakest(b,PB);if(Math.abs(wb.k/wa.k-1)>.05||wa.what!==wb.what){const m=wa.k/wb.k,cap=wb.what[0].toUpperCase()+wb.what.slice(1);add(Math.abs(Math.log(m))*3.4+(wb.k>1.02!==wa.k>1.02?2:0),m>1?1:-1,wb.k>1.02?`${cap} will break`:wb.k>.8?`${cap}: close to the limit`:m>1?`${m>=1.95?r1(m)+'x':'+'+r0((m-1)*100)+'%'} stronger where it counts`:`${cap} go first now`,'weak')}
  for(const[k,n]of[['flexF','front'],['flexR','rear']]){const d=B[k]-A[k];if(Math.abs(d)>=1)add(Math.abs(d)*.45,Math.sign(d),`${sg(d)}${r0(Math.abs(d))} in of ${n} flex`,k)}
  const t=B.tip-A.tip;if(Math.abs(t)>=.6)add(Math.abs(t)*.7,Math.sign(t),`Tips ${r1(Math.abs(t))}° ${t>0?'later':'sooner'}`,'tip');
  const q=B.breakover-A.breakover;if(Math.abs(q)>=2)add(Math.abs(q)*.2,Math.sign(q),`${sg(q)}${r0(Math.abs(q))}° breakover`,'break');
  const ra=range(a,PA),rb=range(b,PB);if(ra.hours&&rb.hours&&Math.abs(rb.hours/ra.hours-1)>.08)add(Math.abs(Math.log(rb.hours/ra.hours))*1.3,rb.hours>ra.hours?1:-1,`${r0(rb.hours)} h on a tank`,'range');
  if(b.tires.width!==a.tires.width&&!out.length)add(.4,0,`${r1(b.tires.width)} in wide`,'width');
  return out.sort((x,y)=>y.big-x.big)}

/* ---------- a line about what's different, for the name of a saved version ---------- */
function whatChanged(a,b){const l=[],N=b.axles.length,F=i=>N>2?` ${i+1}`:i<N/2?' front':' rear',n1_=x=>String(Math.round(x*10)/10),kind=x=>SWAPS.find(q=>axleKind(q)===axleKind(x.name))||(axleKind(x.name)==='portal'?'Portals':x.name.replace(/ (front|rear)$/,''));
  if(a.tires.size!==b.tires.size)l.push(n1_(b.tires.size)+'s');if(a.tires.tread!==b.tires.tread)l.push(TREADS[b.tires.tread].toLowerCase()+(b.tires.tread==='sticky'?'s':'s'));if(a.tires.beadlock!==b.tires.beadlock)l.push(b.tires.beadlock?'beadlocks':'no beadlocks');
  if(a.engine.name!==b.engine.name)l.push(b.engine.name);if(a.transmission.name!==b.transmission.name)l.push(b.transmission.name);if(JSON.stringify(a.transferCases.map(c=>c.low))!==JSON.stringify(b.transferCases.map(c=>c.low)))l.push(b.transferCases.length>a.transferCases.length?'doubler':b.transferCases.map(c=>c.low.toFixed(2)).join(' and ')+' low');
  if(N===a.axles.length){const ch=b.axles.map((x,i)=>kind(x)!==kind(a.axles[i])?i:-1).filter(i=>i>=0);if(ch.length===N&&ch.every(i=>kind(b.axles[i])===kind(b.axles[0])))l.push(kind(b.axles[0])+'s');else for(const i of ch)l.push(kind(b.axles[i])+F(i));
    if(a.axles[0].gear!==b.axles[0].gear)l.push(b.axles[0].gear.toFixed(2)+' gears');const df=b.axles.map((x,i)=>x.diff!==a.axles[i].diff?i:-1).filter(i=>i>=0);const dn={open:'open diffs',lsd:'limited slips',selectable:'lockers',auto:'lunchbox lockers',welded:'welded',spool:'spools'};if(df.length===N&&df.every(i=>b.axles[i].diff===b.axles[0].diff))l.push(dn[b.axles[0].diff]);else for(const i of df)l.push(DIFFS[b.axles[i].diff].toLowerCase()+F(i));
    const sn=s=>s.name||SUSP[s.type].label,sc=b.axles.map((x,i)=>JSON.stringify([x.suspension.type,x.suspension.parts,x.suspension.wrap,x.suspension.spring])!==JSON.stringify([a.axles[i].suspension.type,a.axles[i].suspension.parts,a.axles[i].suspension.wrap,a.axles[i].suspension.spring])?i:-1).filter(i=>i>=0);if(sc.length===N&&sc.every(i=>sn(b.axles[i].suspension)===sn(b.axles[0].suspension)))l.push(sn(b.axles[0].suspension));else for(const i of sc)l.push(sn(b.axles[i].suspension)+F(i));
    if(!sc.length&&b.axles.some((x,i)=>x.suspension.up!==a.axles[i].suspension.up||x.suspension.down!==a.axles[i].suspension.down||x.suspension.rate!==a.axles[i].suspension.rate))l.push('retuned suspension')}
  else l.push(N*2+' wheels');
  for(const e of EXTRAS){const x=a.body.parts.includes(e.part),y=b.body.parts.includes(e.part);if(x!==y)l.push((y?'':'no ')+e.name.toLowerCase())}if(a.steering!==b.steering)l.push(WHEELER[b.steering].name.toLowerCase());if((a.cutting||'')!==(b.cutting||''))l.push(b.cutting?'cutting brakes':'no cutting brakes');if(a.active!==b.active)l.push(b.active?'self-leveling':'no leveling');if(JSON.stringify(a.ties)!==JSON.stringify(b.ties))l.push(b.ties.length?'tied corners':'corners untied');
  if(a.body.style!==b.body.style)l.push(STYLES[b.body.style].label.toLowerCase()+' body');if(a.body.color!==b.body.color)l.push(((PAINT_.find(p=>p[1]===b.body.color)||['new'])[0].toLowerCase())+' paint');if(a.axles.at(-1).position!==b.axles.at(-1).position)l.push(n1_(b.axles.at(-1).position)+' in wheelbase');if(a.tank!==b.tank&&a.engine.kind===b.engine.kind)l.push(n1_(b.tank)+' gal tank');if(!l.length&&a.belly!==b.belly)l.push(n1_(b.belly)+' in belly');if(!l.length&&a.tires.psi!==b.tires.psi)l.push(b.tires.psi+' psi');
  const s=l.slice(0,3).join(', ')+(l.length>3?` and ${l.length-3} more`:'');return(s?s[0].toUpperCase()+s.slice(1):'Tuned in the garage').slice(0,60)}
if(typeof module!=='undefined')module.exports={ENGINES,BOXES,SWAP,EXTRAS,effects,weakest,whatChanged};
