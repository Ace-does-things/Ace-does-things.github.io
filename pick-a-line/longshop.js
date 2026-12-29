/* The garage's side of anything that runs on two long tracks (rigs.js has the rest of it). There's no axle to swap and no tire to air down, and the body, the frame and the steering came as one machine, so it gets a shorter list of
   things to change. The list's built just like the one in bench.js, which everything on wheels goes by. */
"use strict";
// what the other lists look these up by. Nothing on wheels gets offered them, so they don't show when you go down the list
for(const[o,k,value]of[[WHEELER,'levers',{name:'Two levers',cost:0,tier:0,say:'Pull one and that track slows down while the other one speeds up.'}],[WHEELER,'joint',{name:'Bends in the middle',cost:0,tier:0,say:'Two rams fold the halves toward each other, and the whole rig goes around the bend.'}],
  [KITS,'long',{name:'Long tracks',track:'long',cost:0,tier:3,say:'One down each side, about as long as the rig is.'}]])Object.defineProperty(o,k,{value});
/* how far it goes back from the middle of the front half's weight, and how to get from there to the same spot on the back half: [up, forward] */
const endOfRig=P=>P.rear?P.rear.C.end-P.hitch[2]:P.tail,backHalf=P=>[P.rear.hs-P.hs,P.hitch[2]-P.rear.coupler[2]];
const isLong=o=>o?.tires?.track==='long',underOf=o=>isLong(o)?'Under the belly':'Under the diffs';

const LONGSLOTS=(()=>{
  const wheels=SLOTS.find(s=>s.id==='engine'),lay=o=>Long.LAY[o.body.style],mid=P=>(P.nose-endOfRig(P))/2,whole=(P,k)=>(P.nose+endOfRig(P))*k,
  // the same boxes on both halves
  both=(P,f)=>{const l=f(P);if(P.rear){const[y,z]=backHalf(P);for(const[c,h]of f(P.rear))l.push([[c[0],c[1]+y,c[2]+z],h])}return l},
  // a wider belt weighs more, on every corner of it
  belt=(d,v)=>{const lb=()=>{const L=Long.of(normalize(structuredClone(d)));return 2*L.beltKg/LB},was=lb();d.tires.belt=v;d.body.width=STYLES[d.body.style].width;const more=Math.round(lb()-was);if(d.rear){d.rear.weight+=more;d.weight+=more}putWeight(d,more,50,d.tires.size/2)},
  // every spring under it, front and back
  each=(k,f)=>(d,v)=>d.axles.forEach(a=>{a.suspension[k]=f?f(v):v}),first=(k,or)=>d=>d.axles[0].suspension[k]||(typeof or==='function'?or(d):or),
  stock=d=>lay(d).beam?lay(d).beam.rate[0]:lay(d).rate,
  // what bolts to each of them. The rest have nowhere to go: no bed, no diffs, and a pan that already runs the whole length
  FITS={deckcat:['winch','tube','stinger','grille','lights','pods','fogs','rack','cans','tent','whip','stack','mirrors','floats','battery'],jointed:['winch','tube','stinger','grille','lights','pods','fogs','rack','awning','tent','whip','mirrors','battery']};
  return[
  {id:'tires',name:'Tracks',now:o=>`${n1(o.tires.belt)} inch belts, ${n0(o.tires.reach)} inches of each one on the ground`,see:P=>[[P.lanes.x,P.hs*.60,mid(P)],whole(P,P.rear?.36:.47),1.02,.10],box:P=>both(P,Q=>{const W=Q.lanes.wheels,a=W[0],b=W.at(-1);return[1,-1].map(s=>[[s*Q.lanes.x,(a.y+a.r-Q.hs)/2,(a.z+b.z)/2],[Q.lanes.wid*.54,(a.y+a.r+Q.hs)/2,(a.z-b.z)/2+a.r]])}),
    sets:()=>[],dials:o=>[{name:'Belt width',a:lay(o).most[0],b:lay(o).most[1],st:o.rear?.5:1,u:' in',get:d=>d.tires.belt,set:belt}]},
  {id:'susp-f',name:'Springs',now:o=>o.rear?'Leaf springs, and a wheel on every arm':'Leaf springs, a pair of wheels at a time',see:P=>[[P.lanes.x*.92,.36,.10],1.02,1.05,.30],ghost:1,box:()=>[],sets:()=>[],
    dials:o=>[{name:'Up travel',a:1.5,b:o.rear?6:4,st:.5,u:' in',get:first('up'),set:each('up')},{name:'Droop',a:1.5,b:o.rear?6:4,st:.5,u:' in',get:first('down'),set:each('down')},{name:'Springs',a:150,b:o.rear?600:700,st:5,u:' lb/in',get:first('rate',stock),set:each('rate')},{name:'Shocks',a:.4,b:2,st:.05,u:'x',get:first('damping',1),set:each('damping')}]},
  {...wheels,see:P=>P.rear?[[0,P.hs+.05,-.10],1.05,.62,.34]:[[0,P.hs+.22,P.nose-1.35],1.10,.62,.34],box:P=>P.rear?[[[0,.05,-.10],[.34,.34,.60]]]:[[[0,.30,P.nose-.75],[.34,.42,.55]]],
    // there's no in back to put a radiator on one that bends
    sets:o=>wheels.sets(o).map(g=>o.rear&&g.name==='Cooling'?{...g,of:g.of.slice(0,2)}:g)},
  {id:'gears',name:'Gearing',now:o=>`${n0(Bench.S.crawl)}:1, ${o.transmission.name}`,see:P=>[[0,.50,P.rear?-.75:-.35],1.25,.75,.66],ghost:1,box:P=>[[[0,P.belly+.12,P.rear?-.90:-.35],[.30,.16,.55]]],
    sets:o=>[...(o.engine.motors==='one'&&o.engine.kind!=='electric'?[{name:'Transmission',now:o.transmission.name,of:BOXES.map(b=>({id:b.name,name:b.name.replace(' automatic',''),cost:BOXMORE[b.name].cost,tier:BOXMORE[b.name].tier,big:`${b.gears[0]} first, ${b.gears.length} speeds`,set:d=>SWAP.box(d,b.name)}))},
      {name:'Low range',small:1,now:o.transferCases[0]?String(o.transferCases[0].low):'0',of:[{id:'0',name:'None',set:d=>SWAP.low(d,0,0)},...[...new Set([...LOWS,...(o.transferCases[0]?[o.transferCases[0].low]:[])])].sort((a,b)=>a-b).map(v=>({id:String(v),name:v.toFixed(2),set:d=>SWAP.low(d,0,v)}))]}]:[]),
      {name:'Final gears',small:1,now:String(o.axles.find(a=>a.driven).gear),of:[...new Set([...RINGS,6.08,7.6,o.axles.find(a=>a.driven).gear])].sort((a,b)=>a-b).map(v=>({id:String(v),name:v.toFixed(2),set:d=>d.axles.forEach(a=>{if(a.driven!==false)a.gear=v})}))}]},
  {id:'control',name:'Steering and brakes',now:o=>({levers:'Two levers and a band on each side',skid:'Two levers and a pump for each track',joint:`Two rams at the joint. It bends ${o.steerAngle}°`})[o.steering],see:P=>P.rear?[[0,P.hs+P.hitch[1],P.hitch[2]],1.02,1.9,.42]:[[0,P.hs-.05,P.lanes.wheels.at(-1).z],1.15,PI-.5,.24],ghost:1,box:P=>P.rear?[[[0,P.hitch[1],P.hitch[2]],[.34,.24,.30]]]:[],
    sets:o=>[...(o.rear?[]:[{name:'Steering',now:o.steering,of:[{id:'levers',name:'A band on each side',say:'Pull a lever and that track slows down while the other one speeds up. It has to be rolling to turn.',set:d=>SWAP.steering(d,'levers')},{id:'skid',name:'A pump for each track',say:'Oil pushes each track by itself, so it can spin where it sits. It tears up whatever’s under it, too.',cost:WHEELER.skid.cost,tier:3,set:d=>SWAP.steering(d,'skid')}]}]),
      {name:'Brakes',now:o.brakes||'stock',of:Object.entries(BRAKES).map(([k,b])=>({id:k,name:b.name,say:{stock:'They fade when they’re hot, and quit for a while after a creek.',disc:'Stop shorter, and they don’t mind getting wet.',boost:'Runs off a pump. Holds all of it on a hill without leaning on it.'}[k],cost:b.cost,tier:b.tier,set:d=>SWAP.brakes(d,k)}))}],
    dials:o=>o.rear?[{name:'How far it bends',a:16,b:38,st:1,u:'°',get:d=>d.steerAngle,set:(d,v)=>d.steerAngle=v}]:[]},
  {id:'bolts',name:'Bolt-ons',now:o=>{const n=EXTRAS.filter(e=>o.body.parts.includes(e.part)).length;return n?plural(n,'thing')+' bolted on':'Nothing yet'},see:P=>[[0,(P.roof+P.hs)*.5,mid(P)],whole(P,P.rear?.50:.58),.72,.16],box:P=>[[[0,P.rock-.10,P.nose],[P.half*.9,.16,.14]],[[0,P.roof+.05,P.nose-(P.rear?1.4:1.1)],[P.half*.7,.08,.6]]],
    sets:o=>BOLTS.map(([name,ids])=>({name,many:1,now:EXTRAS.filter(e=>o.body.parts.includes(e.part)).map(e=>e.id),of:EXTRAS.filter(e=>ids.includes(e.id)&&FITS[o.body.style].includes(e.id)).map(e=>({id:e.id,name:e.name,say:e.say,cost:e.cost,tier:e.tier,set:d=>SWAP.extra(d,e,!d.body.parts.includes(e.part))}))})).filter(g=>g.of.length)},
  {id:'body',name:'Body and paint',now:o=>`${STYLES[o.body.style].label}, ${(PAINT_.find(p=>p[1]===o.body.color)||['custom paint'])[0].toLowerCase()}`,see:P=>[[0,(P.roof+P.hs)*.5,mid(P)],whole(P,P.rear?.50:.58),.82,.12],box:P=>both(P,Q=>[[[0,(Q.roof+Q.rock)/2,(Q.nose-Q.tail)/2],[Q.half*.9,(Q.roof-Q.rock)/2,(Q.nose+Q.tail)/2-.1]]]),
    sets:o=>{const l=SLOTS.find(s=>s.id==='body').sets(o),has=n=>l.find(g=>g.name===n);return[has('Paint'),{...has('Springs, beadlocks and stripe'),name:o.rear?'Fuel cans and stripe':'Wheels and stripe'},has('Stripes'),has('Stripe color'),has('Finish'),has('Inside'),has('Lights and glass')].filter(Boolean)},
    dials:SLOTS.find(s=>s.id==='body').dials,words:[['door','On the doors',12,'NORTH LINE']]}]})();
const LONGGROUPS=[['tires','Tracks',['tires'],'<path d="M7 7.500h10a4.750 4.750 0 0 1 0 9.500H7a4.750 4.750 0 0 1 0-9.500z"/><circle cx="7.200" cy="12.250" r="1.900"/><circle cx="12" cy="12.250" r="1.900"/><circle cx="16.800" cy="12.250" r="1.900"/>'],...Lay.GROUPS.filter(g=>!/frame|tires|axles/.test(g[0])).map(g=>g[0]==='susp'?[g[0],g[1],['susp-f'],g[3]]:g)];
// whichever list fits what's in the shop
const slotsOf=o=>isLong(o)?LONGSLOTS:SLOTS,groupsOf=o=>isLong(o)?LONGGROUPS:Lay.GROUPS;

/* ---------- what a swap does, and what it costs ---------- */
// another motor doesn't bring a transfer case with it when there never was one. And on the carrier it sits between the seats, not up over the front sprockets
for(const k of['engine','made']){const f=SWAP[k];SWAP[k]=function(d,x){if(!isLong(d))return f.call(this,d,x);const{transferCases,weight,frontWeight,cgHeight}=d;f.call(this,d,x);d.transferCases=transferCases;if(!d.rear)return;const lb=d.weight-weight;Object.assign(d,{weight,frontWeight,cgHeight});putWeight(d,lb,48,midway(d)+8)}}
{const f=Price.quote,belts=o=>(o.rear?2:1)*(420+34*o.tires.belt),CALLED={'Knuckle work':['Rams at the joint',260],'Skid steer':['A pump for each track']};
Price.quote=function(a,b){const q=f.call(this,a,b);if(!isLong(b))return q;q.lines=q.lines.map(([n,v])=>CALLED[n]?[CALLED[n][0],CALLED[n][1]||v]:/ gears, /.test(n)?[n.replace(/,.*/,b.rear?', both halves':''),b.rear?v*2:v]:[n,v]);if(isLong(a)&&a.tires.belt!==b.tires.belt)q.lines.unshift([`${n1(b.tires.belt)} inch belts`,Math.round((belts(b)-belts(a)*.35)/5)*5]);q.usd=q.lines.reduce((s,l)=>s+l[1],0);return q}}

/* ---------- on the spec sheet ---------- */
{const plain={behind:Shop.behind,angles:Shop.angles},shape=Open.shape;
Shop.behind=function(){return this.P.rear?[el('p',{class:'say',textContent:'There’s already half a truck back there, so it can’t pull a trailer too.'})]:plain.behind.call(this)};
// nose, tail and what's in between, from the side, with the front of it at 0 and the ground at 0
const side=P=>{const l=[[P,0,0]];if(P.rear){const[y,z]=backHalf(P);l.push([P.rear,y,z])}return l.map(([Q,y,z])=>({Q,X:q=>P.nose-q-z,Y:q=>q+P.hs+y,z}))},
  // the outline of one half, as [forward, up], and the loop each belt makes
  skin=(Q,style)=>{const N=Q.nose,B=-Q.tail,r=Q.rock,h=Q.hood,t=Q.roof;return style==='deckcat'?[[N-.10,r],[N-.16,h],[N-.52,t],[N-1.60,t],[N-1.66,h],[N-1.66,r+.10],[B,r+.10],[B,r]]:style==='jointed'?[[N-.10,r],[N-.06,h-.30],[N-.42,h],[N-.80,t],[B+.10,t],[B,h],[B,r]]:[[N,r],[N,t-.08],[N-.08,t],[B+.08,t],[B,t-.08],[B,r]]},
  loop=Q=>{const W=Q.lanes.wheels,k=Q.lanes.t,a=W[0],b=W.at(-1),p=W[1],q=W.at(-2),R=a.r+k,S=b.r+k;return[[a.z+R*.5,a.y+R*.87],[a.z+R,a.y],[a.z+R*.6,a.y-R*.8],[p.z+p.r*.3,-Q.hs],[q.z-q.r*.3,-Q.hs],[b.z-S*.6,b.y-S*.8],[b.z-S,b.y],[b.z-S*.5,b.y+S*.87]]};
/* Three angles for something on tires. Two for this: a belt's flat on the ground the whole way, so there's no hump to hang up on. They start where it comes up off the ground */
Shop.angles=function(){const{P,S}=this;if(!P.lanes)return plain.angles.call(this);const W=320,all=P.nose+endOfRig(P),s=232/all,H=side(P),high=Math.max(...H.map(h=>h.Y(h.Q.roof))),g=Math.max(104,Math.ceil(high*s)+6),n=v=>v.toFixed(1),ns='http://www.w3.org/2000/svg',mk=(t,a,k)=>{const e=document.createElementNS(ns,t);for(const q in a)e.setAttribute(q,a[q]);if(k)e.textContent=k;return e},
  v=mk('svg',{viewBox:`0 0 ${W} ${g+8}`,id:'angles',role:'img','aria-label':`Approach ${n0(S.approach)}, departure ${n0(S.departure)} degrees`}),ghost=mk('g',{class:'ghost_'}),put=(h,l)=>l.map(p=>n(44+h.X(p[0])*s)+','+n(g-h.Y(p[1])*s)).join(' ');for(const[i,h]of H.entries())ghost.append(mk('polygon',{points:put(h,skin(h.Q,i?'jointedRear':this.o.body.style))}),mk('polygon',{points:put(h,loop(h.Q))}));
  let ft='';for(let x=44%(.3048*s);x<W;x+=.3048*s)ft+=`M${n(x)} ${g+1}v3.500`;v.append(ghost,mk('path',{class:'ft_',d:`M0 ${g+.7}H${W}`+ft}));
  const F=H[0],B=H.at(-1),ax=44+F.X(F.Q.lanes.wheels[1].z)*s,dx=44+B.X(B.Q.lanes.wheels.at(-2).z)*s,l=54,arm=(x,a,d)=>[mk('path',{class:'gap_',d:`M${n(x)} ${g}L${n(x+d*l)} ${g}A${l} ${l} 0 0 ${d<0?1:0} ${n(x+d*Math.cos(a)*l)} ${n(g-Math.sin(a)*l)}Z`}),mk('path',{class:'arm_',d:`M${n(x)} ${g}L${n(x+d*Math.cos(a)*(l+7))} ${n(g-Math.sin(a)*(l+7))}`})];
  v.append(...arm(ax,S.approach*DEG,-1),...arm(dx,S.departure*DEG,1),mk('text',{x:2,y:g-6},n0(S.approach)+'°'),mk('text',{x:W-2,y:g-6,'text-anchor':'end'},n0(S.departure)+'°'));
  Photo.side(this.build(),v,{w:W,h:g+8,s,x:44,g},u=>ghost.replaceWith(mk('image',{href:u,width:W,height:g+8})));return v};
// what holds its place until there's a picture
Open.shape=function(b){const o=normalize(b);if(!isLong(o))return shape.call(this,b);const P=toPhysics(o),W=150,H=side(P),all=P.nose+endOfRig(P),s=Math.min(134/all,46/Math.max(...H.map(h=>h.Y(h.Q.roof)))),x0=(W-all*s)/2,ns='http://www.w3.org/2000/svg',mk=(t,a)=>{const e=document.createElementNS(ns,t);for(const q in a)e.setAttribute(q,a[q]);return e},v=mk('svg',{viewBox:'0 0 150 58','aria-hidden':'true',class:'shape'});
  for(const[i,h]of H.entries())for(const[l,c]of[[skin(h.Q,i?'jointedRear':o.body.style),'var(--c)'],[loop(h.Q),'#16191a']])v.append(mk('polygon',{points:l.map(p=>(x0+h.X(p[0])*s).toFixed(1)+','+(56-h.Y(p[1])*s).toFixed(1)).join(' '),fill:c,'stroke-linejoin':'round',stroke:c,'stroke-width':2}));v.style.setProperty('--c',o.body.color);return v}}
