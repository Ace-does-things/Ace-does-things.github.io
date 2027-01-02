/* Building one from a bare frame.
   A truck that isn't finished keeps a list of what nobody's picked yet: o.todo, page names off the build screen. Every one of those still has something ordinary behind it, so the physics
   always has a whole truck to work with. It just isn't drawn, doesn't count, doesn't weigh anything on the sheet, and you can't drive it.
   It stands on jack stands until the list is empty. Then it weighs whatever its pieces add up to. No drawing and no browser. */
"use strict";
/* about what a body weighs with the seats, the wiring and the glass in it, at the size it usually comes. Checked against the real trucks: add up everything on an '84 F-150 or an '85 Suburban and
   it lands within a tenth of what they weigh */
const BODYLB={pickup:1000,wagon:1050,suv:2150,runner:1500,van:2050,flatfender:480,kei:480,cabover:3300,buggy:170,cat:900,tub:330,bare:120},BODYAT={pickup:52,wagon:44,suv:42,runner:43,van:46,flatfender:42,kei:60,cabover:74,buggy:45,cat:50,tub:50,bare:48};
const Bare={
  /* what there is to pick, in the order that makes sense, and what to call one when it's missing */
  STEPS:{engine:'a motor',gears:'a gearbox','axle-f':'a front axle','axle-r':'a rear axle','susp-f':'front suspension','susp-r':'rear suspension',tires:'tires',control:'steering',body:'a body',name:'a name'},
  // what a page says when there's nothing on it yet
  ASK:{engine:'There’s room between the rails for about anything.',gears:'It has to hold whatever’s in front of it.','axle-f':'The front one steers, so there’s more of it to break.','axle-r':'This one does most of the pushing.','susp-f':'How the front’s held up, and how far it can drop.','susp-r':'The back end carries the load.',tires:'Bigger ones roll over more and break more.',control:'How hard you want to work.',body:'It only has to fit.'},
  SAY:{pickup:'A cab and a bed.',wagon:'Four doors and a roof all the way back.',flatfender:'A tub, a windshield and no roof.',kei:'You sit on top of the front axle.',suv:'Room for nine. Weighs like it.',runner:'Four doors, a full frame, and a back window that rolls down.',van:'Seven seats, two sliding doors, and no frame under any of it.',cabover:'A big square cab with the motor under it.',buggy:'Tube, and not much else.',cat:'A small house with windows.',tub:'A steel hull. Seal it up and it floats.',bare:'Seats, a hoop and a firewall. Everything’s right there when it breaks.'},
  tidy(l){return Array.isArray(l)?Object.keys(this.STEPS).filter(k=>l.includes(k)):[]},
  left(o){return o.todo||[]},
  needs(o,k){return!!o.todo&&o.todo.includes(k)},
  // the next thing to pick, going around from this page
  next(o,k){const l=this.left(o),all=Object.keys(this.STEPS),i=all.indexOf(k);return l.find(q=>all.indexOf(q)>i)||l[0]||null},
  // how far along it is
  tally(o){const n=Object.keys(this.STEPS).length;return[`${n-this.left(o).filter(k=>k!=='name').length} of ${n}`,'Things on it']},
  // where it's at, in a few words
  stage(o){return this.left(o).filter(k=>k!=='name').length?'On stands, '+this.tally(o)[0]:'Ready for the ground'},
  // what it's still missing, in a sentence
  short(o,n=3){const l=this.left(o).filter(k=>k!=='name').map(k=>this.STEPS[k]);for(const[a,b,c]of[['a front axle','a rear axle','axles'],['front suspension','rear suspension','suspension']])if(l.includes(a)&&l.includes(b)){l.splice(l.indexOf(b),1);l[l.indexOf(a)]=c}
    if(!l.length)return this.left(o).length?'Ready for the ground':'';const s=l.slice(0,l.length===n+1?n+1:n),m=l.length-s.length;return'Still needs '+(m?s.join(', ')+` and ${m} more`:s.join(', ').replace(/, ([^,]*)$/,s.length>2?', and $1':' and $1'))},

  /* ---------- what you start with: two rails, a title, and something ordinary standing in for the rest ---------- */
  start(){return{name:'Bare frame',story:'',body:{style:'pickup',color:'#5f737d',trim:'#2b2d2e',accent:'#d9632f',parts:[]},weight:3000,frontWeight:56,belly:12.5,cgHeight:26,tires:{size:29,width:8.5,wheel:15,psi:30,tread:'all',beadlock:false},steerAngle:33,steering:'assist',winch:0,tank:18,
    axles:[{name:'Dana 30 front',position:0,track:60,gear:3.73,diff:'open',steer:1,suspension:{type:'4link',up:3.5,down:5,spring:'coil'}},{name:'Chrysler 8.25 rear',position:108,track:60,gear:3.73,diff:'open',suspension:{type:'leaf',up:3.5,down:5}}],
    engine:{name:'Jeep 4.0',kind:'gas',hp:190,hpRpm:4750,torque:225,torqueRpm:4000,idle:750,redline:5300,cylinders:6},transmission:{name:'AX-15',kind:'manual',gears:[3.83,2.33,1.44,1,.79],reverse:4.22},transferCases:[{name:'Transfer case',low:2.72}],frame:{kind:'chan',deep:6,wall:.188},todo:Object.keys(this.STEPS)}},
  /* the same truck with something else behind everything that hasn't been picked. Say something to both, and whatever comes out the same on both is what you asked for */
  other(o){const d=structuredClone(o),L=this.left(o),N=d.axles.length,ax=(k,f)=>{if(L.includes(k))d.axles.forEach((a,i)=>{if(i<N/2===f)f_(a,i)})},f_=(a,i)=>{const f=i<N/2;Object.assign(a,{name:'Dana 80'+(f?' front':' rear'),shaft:12500,weight:f?640:600,diff:'lsd'});delete a.design};
    if(L.includes('engine'))Object.assign(d,{engine:{name:'Isuzu 4BD1T',kind:'diesel',hp:110,hpRpm:3000,torque:230,torqueRpm:1900,idle:700,redline:3300,cylinders:4,turbo:true},tank:33});if(L.includes('gears')){d.transmission={name:'T18',kind:'manual',gears:[6.32,3.09,1.69,1],reverse:7.44};d.transferCases=[{name:'Transfer case',low:1.96}];d.axles.forEach(a=>a.gear=4.1)}ax('axle-f',true);ax('axle-r',false);
    d.axles.forEach((a,i)=>{if(L.includes(i<N/2?'susp-f':'susp-r'))a.suspension={type:'independent',up:4,down:4,spring:'torsion'}});if(L.includes('tires')){Object.assign(d.tires,{size:27,width:7.5,tread:'street',psi:33});delete d.tires.track;d.wheels={style:'mesh',color:'#8a6239'}}if(L.includes('control'))Object.assign(d,{steering:'full hydro',steerAngle:39,brakes:'boost'});if(L.includes('body'))Object.assign(d.body,{style:'cat',color:'#5e2f35',accent:'#3a8088'});return d},

  /* what's worth saying about a change while half the truck's missing. k: which number (parts.js effects) */
  KNOWS:{clear:['axle-f','axle-r','tires'],crawl:['gears','axle-f','axle-r'],pull:['engine','gears','axle-f','axle-r','tires'],hp:['engine'],heat:['engine'],brake:['control','tires','axle-f','axle-r'],press:['tires','axle-f','axle-r'],top:['engine','gears','axle-f','axle-r','tires','body'],weak:['engine','axle-f','axle-r','tires'],flexF:['susp-f','axle-f'],flexR:['susp-r','axle-r'],tip:['axle-f','axle-r','tires','body'],break:['tires'],range:['engine','gears','axle-f','axle-r','tires','body'],width:['tires']},
  knows(o,k){return!o.todo||!(this.KNOWS[k]||[]).some(q=>o.todo.includes(q))},
  /* how far apart the tires sit on each kind of axle, the way it comes. If the other one's on already, a shop cuts this one to match */
  WIDE:{'toyota 8':56,'dana 30':59,'dana 35':59,'chrysler 8.25':59,'dana 44':63,'ford 8.8':60,'ford 9':62,'dana 60':69,'14 bolt':68,'dana 80':71,rockwell:76,portal:70},
  wide(o,ids){const N=o.axles.length,f=ids[0]<N/2,other=o.axles.find((a,i)=>i<N/2!==f);for(const i of ids)o.axles[i].track=this.needs(o,f?'axle-r':'axle-f')?this.WIDE[axleKind(o.axles[i].name)]||62:other.track},
  // the part that matters on a page, in a word or two
  what(o,k){const N=o.axles.length,a=o.axles[k?.endsWith('-r')?N-1:0],end=N>2?'s':k?.endsWith('-r')?' rear':' front';switch(k){case'frame':return Frame.line(o);case'engine':return o.engine.name;case'gears':return o.transmission.kind==='none'?'Direct drive':o.transmission.name.replace(' automatic','');case'axle-f':case'axle-r':return a.name.replace(/ (front|rear)$/,'')+end;
    case'susp-f':case'susp-r':return(a.suspension.name||SUSP[a.suspension.type].label)+end;case'tires':return o.tires.track?KITS[kitOf(o)].name:`${+o.tires.size.toFixed(1)}s`;case'control':return WHEELER[o.steering].name+(o.steering==='manual'?' steering':'');case'body':return STYLES[o.body.style].label}return''},
  // a line about what got picked, for the shop bill
  told(a,b){const l=this.left(a).filter(k=>k!=='name'&&!this.left(b).includes(k)).map(k=>this.what(b,k)),bare=o=>{const q={...o};delete q.todo;return q};if(!l.length)return whatChanged(bare(a),bare(b));return(l.length>3?`${l.slice(0,2).join(', ')} and ${l.length-2} more`:l.join(', ')).slice(0,60)},
  // what to call it if you don't say, and what gets written down about it
  called(o){const q={pickup:'Pickup',wagon:'Wagon',flatfender:'Flatfender',kei:'Kei truck',suv:'Suburban',runner:'Midsize SUV',van:'Minivan',cabover:'Cabover',buggy:'Buggy',cat:'Snowcat',tub:'Hull',bare:'Rolling chassis'}[o.body.style];return`${q} on ${o.tires.track?'tracks':+o.tires.size.toFixed(1)+'s'}`},
  story(o){const F=Frame.of(o),ax=[...new Set(o.axles.map(a=>a.name.replace(/ (front|rear)$/,'')))];return`Built from a bare frame. ${{uni:'A unibody',chan:'Open channel rails',box:'Boxed rails',tube:'A tube chassis',big:'Big truck rails'}[F.kind]}, ${o.engine.name}, ${o.transmission.kind==='none'?'no gearbox':o.transmission.name.replace(' automatic','')}, and ${ax.length>1?`a ${ax[0]} in front of a ${ax.at(-1)}`:`${ax[0]}${/s$|bolt$/i.test(ax[0])?'':'s'} at both ends`}.`},
  // the part of a page somebody could have asked for out loud
  core(o,k){const N=o.axles.length,half=o.axles.filter((a,i)=>i<N/2===!k.endsWith('-r'));switch(k){case'engine':return[o.engine.name,o.engine.design||0];case'gears':return o.transmission.name;case'axle-f':case'axle-r':return half.map(a=>axleKind(a.name));case'susp-f':case'susp-r':return half.map(a=>[a.suspension.type,a.suspension.name||0]);case'tires':return[o.tires.size,o.tires.track||0];case'control':return o.steering;case'body':return o.body.style}return null},
  /* what somebody picked by saying it. read(o) reads the same words to a truck */
  heard(o,read){const a=normalize(read(o)),b=normalize(read(normalize(this.other(o))));return this.left(o).filter(k=>k!=='name'&&JSON.stringify(this.core(a,k))===JSON.stringify(this.core(b,k)))},

  /* ---------- one page of a truck ----------
     Everything that belongs to it, so it can be looked at, or carried over to another one */
  page(o,k){const N=o.axles.length,half=f=>o.axles.filter((a,i)=>i<N/2===f);switch(k){
    case'frame':return[Frame.tidy(Frame.of(o)),o.axles.map(a=>a.position),o.body.nose];case'engine':return[o.engine,o.cooling|0,o.rad||0,o.tank];case'gears':return[o.transmission,o.transferCases,o.axles.map(a=>a.gear)];
    case'axle-f':case'axle-r':return half(k==='axle-f').map(a=>[a.name,a.shaft,a.weight,a.portal,a.diff,a.track,a.design||0]);case'susp-f':case'susp-r':return half(k==='susp-f').map(a=>a.suspension);
    case'tires':return[o.tires,o.wheels||0];case'control':return[o.steering,o.steerAngle,o.cutting||0,o.brakes||0,o.stops||0,o.axles.at(-1).steer];case'body':return[o.body.style,o.body.color,o.body.accent]}return null},
  same(a,b,k){return JSON.stringify(this.page(a,k))===JSON.stringify(this.page(b,k))},
  // makes this page of a the way it is on b
  graft(a,b,k){const N=b.axles.length,on=(k,i)=>i<N/2===k.endsWith('-f'),c=structuredClone(b),put=(d,s,l)=>{for(const q of l)if(s[q]===undefined)delete d[q];else d[q]=s[q]};if(a.axles.length!==N)return;switch(k){
    case'engine':put(a,c,['engine','cooling','rad','tank']);break;case'gears':put(a,c,['transmission','transferCases']);a.axles.forEach((x,i)=>x.gear=c.axles[i].gear);break;
    case'axle-f':case'axle-r':a.axles.forEach((x,i)=>on(k,i)&&put(x,c.axles[i],['name','shaft','weight','portal','diff','track','design']));break;case'susp-f':case'susp-r':a.axles.forEach((x,i)=>on(k,i)&&put(x,c.axles[i],['suspension']));break;
    case'tires':put(a,c,['tires','wheels']);break;case'control':put(a,c,['steering','steerAngle','cutting','brakes','stops']);a.axles.at(-1).steer=c.axles.at(-1).steer;break;case'body':{const n=a.body.nose;a.body={...c.body,parts:a.body.parts,nose:n};break}}},

  /* ---------- weight ----------
     Every piece: which page it's on, what it weighs, where it sits (100 is over the front axle, 0 over the back one), and how high off the ground */
  springs(s){return s.parts?.length?s.parts.reduce((n,p)=>n+({leaf:p.pack==='double'?190:p.pack==='main'?60:120,spring:70,link:p.pair?44:22,'track bar':18,'radius arm':60,'a-arms':120,beam:110,'swing arm':110,'sway bar':34,watts:26,'traction bar':24,'pitch lock':26,'bump stop':16}[p.part]||20),0):{leaf:125,'leaf-coupled':140,'3link':130}[s.type]||140},
  // how much more or less body there is than it usually has
  size(o){const st=STYLES[o.body.style];return(o.axles.at(-1).position+o.body.nose+o.body.tail)/(st.wb+st.nose+st.tail)*o.body.width/st.width*(.5+.5*o.body.tall/st.tall)},
  skin(o){return BODYLB[o.body.style]*this.size(o)+(['flatfender','buggy','tub','bare'].includes(o.body.style)?0:{half:-70,none:-150}[o.body.doors]||0)+({flatbed:40,canopy:155,tray:-60}[o.body.back]||0)},
  pieces(o){const l=[],N=o.axles.length,span=o.axles.at(-1).position||1,hub=o.tires.size/2,low=o.belly,bed=o.body.parts.includes('bed engine'),fk=fuelKind(o.engine),servo=o.engine.kind==='electric'||o.engine.kind==='hydraulic',add=(step,lb,front,up)=>{if(lb)l.push({step,lb,front,up})};
    add('frame',Frame.pounds(o),50,low+3);add('engine',SWAP.motor(o)+(o.engine.mods||[]).reduce((s,m)=>s+MODS[m].lb,0),bed?18:92,low+18);add('engine',(servo?18:42)+COOLING[o.cooling|0].lb,o.cooling===2?20:104,low+18);if(o.rad&&Cool.open(o)){const a=Cool.parts(o),b=Cool.parts({...o,rad:undefined});add('engine',a[0]-b[0],102,low+16);add('engine',a[1]-b[1],20,low+20)}if(o.stops&&Brake.open(o)){const a=Brake.parts(o),b=Brake.parts({...o,stops:undefined});a.forEach((v,i)=>add('control',v-b[i],[100,0,88][i],i<2?hub:low+20))}if(o.helm&&Steer.open(o))add('control',Steer.lb(o)-Steer.lb({...o,helm:undefined}),96,hub+9);add('engine',fk==='battery'?(o.tank-75)*13:fk==='reactor'?0:o.tank*6.6+20,20,low+6);
    {const c=o.transferCases.reduce((s,q,i)=>s+Box.caseLb(q,i),0);add('gears',Box.pounds(o)-c,72,low+6);add('gears',c+30,52,low+3)}
    o.axles.forEach((a,i)=>{const at=100*(1-a.position/span),e=i<N/2?'-f':'-r';add('axle'+e,a.weight,at,hub);add('susp'+e,this.springs(a.suspension),at,hub+6);add('tires',2*(o.tires.track&&(o.tires.track==='all'||i>=N/2)?podLb(o.tires):wheelLb(o.tires)),at,hub)});
    add('control',{manual:72,skid:60,'full hydro':118}[o.steering]||95,90,low+14);if(o.active)add('control',140,50,low+10);add('body',this.skin(o),BODYAT[o.body.style],low+3.5+o.body.tall*.44);
    for(const e of EXTRAS)if(o.body.parts.includes(e.part))add('bolts',e.lb,e.front,e.up==='roof'?roofOf(o)+3:e.up+low-20);return l},
  // what's on it so far
  sofar(o){const L=this.left(o);return Math.round(this.pieces(o).reduce((s,p)=>s+(L.includes(p.step)?0:p.lb),0))},
  weighs(o,k){return Math.round(this.pieces(o).reduce((s,p)=>s+(p.step===k?p.lb:0),0))},
  // a truck that's still being built weighs what it's made of, with its balance and its height to match
  settle(o){const l=this.pieces(o),W=l.reduce((s,p)=>s+p.lb,0),m=k=>l.reduce((s,p)=>s+p.lb*p[k],0)/W;o.weight=Math.max(900,Math.round(W));o.frontWeight=+clamp(m('front'),25,75).toFixed(1);o.cgHeight=+clamp(m('up'),14,150).toFixed(1);return o}
};
if(typeof module!=='undefined')module.exports={Bare,BODYLB};
