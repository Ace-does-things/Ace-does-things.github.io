/* Suspension, part by part.
   A design is a list of bars, leafs, springs and arms with a place for each end. Somebody can draw one, say one in plain
   words, or paste one in, and the physics builds exactly that. If it binds, it binds. If nothing holds the axle, it wanders.

   Points are [out, up, in] in inches: out from the centreline, up from the middle of the axle, and in toward the middle of
   the wheelbase, so the same design fits either end. `in` below zero is past the axle, toward the bumper.
   No drawing in here and no browser. */
"use strict";

/* what each kind of part is, and how it's described to a person */
const KINDS={
  'link':{name:'Link',say:'A bar with a joint at each end. It sets the path the axle can move on.'},
  'track bar':{name:'Track bar',say:'One bar across. Holds the axle side to side, and swings it a little as it moves.'},
  'watts':{name:'Watts link',say:'Holds the axle side to side on a straight path, with no swing.'},
  'leaf':{name:'Leaf springs',say:'Hold the rig up and hold the axle in place, all in one.'},
  'spring':{name:'Springs and shocks',say:'Hold the rig up. They don’t locate anything.'},
  'radius arm':{name:'Radius arms',say:'Bolted solid to the axle. Simple and strong, but they fight each other when it twists.'},
  'traction bar':{name:'Traction bar',say:'Stops the axle from winding up under gear and brakes.'},
  'pitch lock':{name:'Pitch lock',say:'Two parallel links to a floating plate. The axle can go anywhere, but it can’t wind up.'},
  'sway bar':{name:'Sway bar',say:'Holds the body up in a lean, and takes some flex away.'},
  'bump stop':{name:'Hydraulic bumps',say:'Cushion the last few inches so it doesn’t slam.'},
  'a-arms':{name:'A-arms',say:'Each wheel on its own two arms.'},
  'swing arm':{name:'Swing arms',say:'Each wheel on one arm with one hinge.'}};
const SPRINGS={ // how fast it rides (Hz), damping in and out, how much stiffer it gets near the end, default travel up and down
  coil:{hz:1.25,cb:.3,cr:.56,rise:.5,up:5,down:8,name:'coils'},coilover:{hz:1.25,cb:.32,cr:.6,rise:.6,up:5.5,down:9.5,name:'coilovers'},
  air:{hz:1.08,cb:.3,cr:.56,rise:1.5,up:5,down:8,name:'air bags'},hydro:{hz:1.3,cb:.42,cr:.74,rise:1.1,up:6,down:8.5,name:'hydraulic struts'},
  torsion:{hz:1.4,cb:.3,cr:.56,rise:.2,up:4,down:5.5,name:'torsion bars'}};
const PACKS={full:{wrap:1,rub:330,name:'a full pack'},main:{wrap:.38,rub:80,name:'just the main leaf'},double:{wrap:7,rub:520,name:'two packs, one stacked on the other'}};
const LINKED={ // ways to tie corners together
  'front sides':'Front tires share the load. One goes up, the other gets pushed down.','rear sides':'Rear tires share the load. One goes up, the other gets pushed down.',
  'ends':'Front and rear on each side share the load, like a walking beam.','corners':'All four corners are cross-linked. It’s stiff in a lean and loose in a twist.','pitch':'Front and rear are linked so the nose stays level under brakes and throttle.'};

/* ---------- reading a design somebody else wrote ---------- */
const pt3=(v,d,out=90)=>[0,1,2].map(i=>{const x=Array.isArray(v)?+v[i]:NaN;return Math.round(clamp(Number.isFinite(x)?x:d[i],i===0?-out:i===1?-24:-90,i===0?out:i===1?48:90)*4)/4});
function cleanParts(list,t=66){
  const out=[],h=t/2,seen={};
  for(const p of Array.isArray(list)?list.slice(0,24):[]){
    if(!p||typeof p!=='object')continue;const k=String(p.part||'').toLowerCase().trim(),one=['leaf','watts','pitch lock','sway bar','bump stop','spring','a-arms','swing arm'].includes(k);
    if(!KINDS[k]||one&&seen[k]||out.length>=16)continue;seen[k]=1;
    if(k==='link')out.push({part:k,frame:pt3(p.frame,[17,2,34],h),axle:pt3(p.axle,[22,-2.5,0],h),pair:p.pair!==false,rubber:!!p.rubber});
    else if(k==='track bar')out.push({part:k,frame:pt3(p.frame,[.36*t,5,-5],h),axle:pt3(p.axle,[-.36*t,2.5,-5],h)});
    else if(k==='watts')out.push({part:k,up:num(p.up,3,-10,24)});
    else if(k==='leaf')out.push({part:k,at:num(p.at,.32*t,6,h),length:num(p.length,50,20,80),shackle:pick(p.shackle,['in','out','both','none'],'out'),tied:!!p.tied,pack:pick(p.pack,Object.keys(PACKS),'full'),over:p.over!==false});
    else if(k==='spring')out.push({part:k,kind:pick(p.kind,Object.keys(SPRINGS),'coilover'),frame:pt3(p.frame,[.36*t-4,20,4],h),axle:pt3(p.axle,[.36*t,1,1],h),lever:num(p.lever,1,1,Canti.most),...(p.long&&p.lever>1?{long:true}:{})});
    else if(k==='radius arm')out.push({part:k,frame:pt3(p.frame,[.3*t,1,34],h),axle:pt3(p.axle,[.33*t,0,0],h),rubber:p.rubber!==false});
    else if(k==='traction bar')out.push({part:k,tip:pt3(p.tip,[0,3,46],h),mount:pick(p.mount,['drop link','shackle','rigid','slider'],'drop link'),pair:!!p.pair});
    else if(k==='sway bar')out.push({part:k,stiff:num(p.stiff,1,.1,3),valve:!!p.valve});
    else if(k==='a-arms')out.push({part:k,pivot:num(p.pivot,.17*t,2,h-8),lower:num(p.lower,-4,-12,4),upper:num(p.upper,6,0,16)});
    else if(k==='swing arm')out.push({part:k,a:pt3(p.a,[6,0,8],h),b:pt3(p.b,[6,0,-8],h)});
    else out.push({part:k})}
  // each wheel on its own, or a solid axle. Not both at once
  if(seen['a-arms']||seen['swing arm']){const keep=['a-arms','swing arm','spring','sway bar','bump stop'];for(let i=out.length-1;i>=0;i--)if(!keep.includes(out[i].part)||out[i].part==='swing arm'&&seen['a-arms'])out.splice(i,1)}
  if(!seen.leaf&&!seen.spring&&out.length)out.push(...cleanParts([{part:'spring'}],t));
  return out}
const isSplit=parts=>!!parts&&parts.some(p=>p.part==='a-arms'||p.part==='swing arm');

/* ---------- the long cantilever ----------
   An arm as long as the lower links lies along the frame and hangs the axle off its tip. The other side of its pivot is short, and that's what works the shock.
   So a shock you can really buy covers a lot of travel, and what's left to run out of is link. Links can't be longer than the room between them and the other axle's.
   A cantilever nobody's stretched stays the little bellcrank it always was. `long` on the spring says it's been stretched. In inches */
const Canti={most:5, /* to one. take: the shock it reaches for, short enough to tuck up by the frame */stroke:18,take:11.5,sag:.45,up:20,down:40,steep:.88, // the longest shock, and how far over a link can lean (the sine of it) before it's pulling and not holding
  of:s=>{const p=s?.parts?.find(q=>q.part==='spring'&&q.lever>1);return p&&s.parts.some(q=>q.part==='link')?p:null},
  links:(s,high)=>s.parts.filter(p=>p.part==='link'&&p.axle[1]>3===!!high),
  len:p=>Math.abs(p.frame[2]-p.axle[2]),
  span(s,high){return Math.max(0,...this.links(s,high).map(this.len))},
  // how long a link can be before it meets the ones coming the other way
  room(d,i){const n=d.axles.length,gap=Math.min(...d.axles.flatMap((a,j)=>j===i?[]:[Math.abs(a.position-d.axles[i].position)]),180);return clamp(Math.floor(n>1?gap/2-1:60),20,60)},
  droop:p=>p.frame[1]-p.axle[1]>-30?Math.hypot(p.frame[2]-p.axle[2],p.frame[1]-p.axle[1])*Canti.steep-(p.frame[1]-p.axle[1]):0,
  // the most droop there is with links that long
  far(s,L){return Math.floor(2*Math.min(this.down,...s.parts.filter(p=>p.part==='link').map(p=>this.droop({...p,frame:[p.frame[0],p.frame[1],p.axle[2]+L]}))))/2},
  reach(p,L){p.frame=[p.frame[0],p.frame[1],p.axle[2]+L]},
  // more travel takes longer links and more crank, so they come along with it
  travel(s,k,v,room){const p=this.of(s);s[k]=v;if(s.up+s.down<=34&&!p.long)return;p.long=true;
    for(const q of s.parts)if(q.part==='link')while(this.droop(q)<s.down&&this.len(q)<room)this.reach(q,Math.min(room,Math.floor(this.len(q))+1));
    p.lever=Math.max(p.lever,Math.min(this.most,Math.ceil((s.up+s.down)/this.take*20)/20));this.fit(s)},
  // and less of either takes some away
  fit(s){const p=this.of(s);p.long=true;s.down=Math.max(2,Math.min(s.down,...s.parts.filter(q=>q.part==='link').map(q=>Math.floor(this.droop(q)*2+.01)/2)));const over=s.up+s.down-p.lever*this.stroke;if(over>0){const k=1-over/(s.up+s.down);s.up=Math.max(1,Math.floor(s.up*k*2)/2);s.down=Math.max(1,Math.floor(s.down*k*2)/2)}},
  /* where the arm and the crank are. B: the mount on the axle at rest, a: the arm, up and down: travel. All [up, in] */
  lay(B,a,lever,up,down){const c=a/lever,st=(up+down)/lever,P=[12,B[1]+a],K=[P[0]-c,P[1]],y=12.5,l=Math.max(st*2+8-down/lever,12),dy=y-K[0],F=[y,K[1]-Math.sqrt(Math.max(9,l*l-dy*dy))];return{a,c,P,F,drop:P[0]-B[0]}},
  // where it goes when the axle does. b: the mount now. Gives the arm's tip and the crank's
  pose(g,b,o=[0,0,0,0]){const y=b[0]-g.P[0],z=b[1]-g.P[1],d=Math.hypot(y,z)||1,q=clamp((g.a*g.a+d*d-g.drop*g.drop)/(2*g.a*d),-1,1),h=Math.sqrt(1-q*q),uy=y/d,uz=z/d;const ty=uy*q-uz*h,tz=uz*q+uy*h;o[0]=g.P[0]+ty*g.a;o[1]=g.P[1]+tz*g.a;o[2]=g.P[0]+tz*g.c;o[3]=g.P[1]-ty*g.c;return o}};

/* the arms' usual length on this rig, in inches */
const armOf=(span,n)=>clamp(span/n*.62,21.5,45);
/* the parts a named kind of suspension is made of, so any of them can be opened up and changed */
function partsOf(s,t,L){
  if(s.parts)return structuredClone(s.parts);const c=SPRINGS[s.spring]?s.spring:'coilover',perch=s.type==='radius'?.34*t:s.type==='3link'?.35*t:.36*t,out=[],lowers={part:'link',frame:[.26*t,2,L],axle:[.34*t,-2.5,0]},bar={part:'track bar',frame:[.36*t,5,-5],axle:[-.36*t,2.5,-5]};
  if(s.type.startsWith('leaf')){out.push({part:'leaf',at:.32*t,length:50,shackle:s.type==='leaf'?'out':'both',tied:s.type!=='leaf',pack:s.wrap==='stacked'?'double':'full'});if(s.wrap==='traction bar')out.push({part:'traction bar',tip:[0,3,L*1.3],mount:'drop link'})}
  else if(s.type==='independent')out.push({part:'a-arms'},{part:'spring',kind:c,frame:[.32*t,18,3],axle:[.36*t,1,1]});
  else{if(s.type==='radius')out.push({part:'radius arm',frame:[.3*t,1,L],axle:[.33*t,0,0]},bar);
    if(s.type==='3link')out.push(lowers,{part:'link',frame:[.12*t,10,L*.8],axle:[.12*t,8.5,0],pair:false},bar);
    if(s.type==='4link')out.push(lowers,{part:'link',frame:[.3*t,10,L*.8],axle:[.06*t,8.5,0]});
    out.push({part:'spring',kind:c,frame:[perch-4,Math.max(18,s.up+13),4],axle:[perch,1,1]})}
  if(s.sway)out.push({part:'sway bar',stiff:s.sway});return cleanParts(out,t)}

/* ---------- from ingredients to parts ----------
   f is what somebody asked for, before anything has a size:
   {carry, leaf:{shackle,tied,pack,length}, locate, side, wrap, mount, lever, sway, valve, bump, arms, up, down, len, barlen} */
function compose(f,t,L){
  const out=[],leaf=f.carry==='leaf',len=f.len||L,add=p=>out.push(p),lowers={part:'link',frame:f.lowtri?[.1*t,2,len]:[.26*t,2,len],axle:[.34*t,-2.5,0]};
  if(f.arms){const w=.17*t,y=0;
    if(f.arms==='a-arms')add({part:'a-arms'});
    if(f.arms==='swing')add({part:'swing arm',a:[5,y,9],b:[5,y,-9]});               // hinged at the diff, camber and all
    if(f.arms==='beam')add({part:'swing arm',a:[-9,-2,0],b:[13,-1,len]});           // hinged past the middle, with an arm to hold it fore and aft
    if(f.arms==='trailing')add({part:'swing arm',a:[w,1,f.end==='front'?-len*.7:len*.8],b:[.4*t,1,f.end==='front'?-len*.7:len*.8]});
    if(f.arms==='leading')add({part:'swing arm',a:[w,1,f.end==='front'?len*.8:-len*.7],b:[.4*t,1,f.end==='front'?len*.8:-len*.7]});
    const c=SPRINGS[f.carry]?f.carry:'coilover';add({part:'spring',kind:c,frame:[.32*t,18,3],axle:[.36*t,1,1],lever:f.lever||1})}
  else{
    if(f.leaf){const q=f.leaf;add({part:'leaf',at:.32*t,length:q.length||(q.shackle==='both'?54:50),shackle:q.shackle||(f.end==='front'?'in':'out'),tied:!!q.tied,pack:f.wrap==='stack'?'double':q.pack||(leaf?'full':'main'),over:q.over!==false})}
    const by=f.locate;
    if(by==='4link')add(lowers),add({part:'link',frame:[.3*t,10,len*.8],axle:[.06*t,8.5,0]});
    if(by==='parallel')add({...lowers,frame:[.3*t,2,len]}),add({part:'link',frame:[.24*t,10,len*.75],axle:[.22*t,8,0]});
    if(by==='3link')add(lowers),add({part:'link',frame:[.12*t,10,len*.8],axle:[.12*t,8.5,0],pair:false});
    if(by==='radius')add({part:'radius arm',frame:[.3*t,1,len],axle:[.33*t,0,0]});
    if(by==='truck')add({part:'radius arm',frame:[.06*t,3,len*1.5],axle:[.27*t,-2,0]});
    if(by==='lowers')add(lowers);
    // who holds it side to side? Angled uppers and leafs do it themselves. Everything else needs help
    const side=f.side||(['parallel','3link','radius','truck','lowers'].includes(by)&&!(f.leaf&&f.leaf.shackle!=='both')?'track bar':null);
    if(side==='track bar')add({part:'track bar',frame:[.36*t,5,-5],axle:[-.36*t,2.5,-5]});if(side==='watts')add({part:'watts',up:3});
    if(f.wrap==='bar')add({part:'traction bar',tip:[0,3,f.barlen||Math.min(72,len*1.35)],mount:f.mount||'drop link'});
    if(f.wrap==='ladder')add({part:'traction bar',tip:[.3*t,1,f.barlen||len],mount:f.mount||'rigid',pair:true});
    if(f.wrap==='lock')add({part:'pitch lock'});
    if(!leaf){const c=SPRINGS[f.carry]?f.carry:'coilover',x=.36*t,up=f.up||SPRINGS[c].up;add({part:'spring',kind:c,frame:[x-(f.lever>1?7:4),Math.max(18,up+13),f.lever>1?16:4],axle:[x,1,1],lever:f.lever||1})}}
  if(f.sway)add({part:'sway bar',stiff:f.sway,valve:!!f.valve});if(f.bump)add({part:'bump stop'});
  const both=f.leaf&&f.leaf.shackle==='both',c=leaf?both?{up:5,down:9.5}:{up:3.5,down:6.5}:SPRINGS[f.carry]||SPRINGS.coilover,more=f.lever>1?1.2:1,split=f.arms?{up:5.5,down:f.arms==='a-arms'?5.5:7}:c;
  return{parts:cleanParts(out,t),up:r5(f.up||split.up*more),down:r5(f.down||split.down*more)}}
const r5=v=>Math.round(v*2)/2;

/* ---------- in plain words ---------- */
function tellPart(p,front){
  const y=q=>q.map(v=>Math.round(v*2)/2),len=(a,b)=>Math.round(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  switch(p.part){
    case'leaf':return`Leaf springs, ${PACKS[p.pack].name}, ${Math.round(p.length)} inches long. `+(p.shackle==='both'?p.tied?'Shackles on both ends, tied together so they swing opposite ways.':'Shackles on both ends, free to swing.':p.shackle==='none'?'Bolted down at both ends.':`One shackle, at the ${(p.shackle==='in')===front?'back':'front'}.`);
    case'spring':return(p.lever>1?`A pair of ${SPRINGS[p.kind].name} laid over and worked by a bellcrank${p.long?`, ${+p.lever.toFixed(2)} to one`:''}.`:`A pair of ${SPRINGS[p.kind].name}.`);
    case'link':{const tri=Math.abs(p.frame[0]-p.axle[0])>7,high=p.axle[1]>3;return`${p.pair?'Two':'One'} ${high?'upper':'lower'} ${p.pair?'links':'link'}, ${len(p.frame,p.axle)} inches${p.pair&&tri?', angled in to hold it side to side':''}.`}
    case'track bar':return`A track bar across, ${len(p.frame,p.axle)} inches.`;
    case'watts':return'A Watts link, so it moves straight up and down.';
    case'radius arm':return`Radius arms, ${len(p.frame,p.axle)} inches, solid to the axle.`;
    case'traction bar':return(p.pair?`Two ladder bars, ${Math.round(Math.abs(p.tip[2]))} inches`:`A triangulated traction bar, ${Math.round(Math.abs(p.tip[2]))} inches`)+({'drop link':', hung from a drop link.',shackle:', on a shackle.',rigid:', pinned straight to the frame.',slider:', sliding through a pivot at the crossmember.'}[p.mount]);
    case'pitch lock':return'A pitch lock: two parallel links to a floating plate.';
    case'sway bar':return`A ${p.stiff>1.6?'stiff ':p.stiff<.7?'light ':''}sway bar${p.valve?' you can let go from the cab':''}.`;
    case'bump stop':return'Hydraulic bump stops.';
    case'a-arms':return'Upper and lower A-arms, each wheel on its own.';
    case'swing arm':{const x=p.a[0]-p.b[0],z=p.a[2]-p.b[2];return Math.abs(z)<4?`Each wheel on a ${(p.a[2]>0)===front?'leading':'trailing'} arm.`:p.a[0]<0||p.b[0]<0?'Twin beams. Each wheel’s beam hinges on the far side.':'Swing axles, hinged at the diff.'}}
  return KINDS[p.part].name}
const tellDesign=(parts,front)=>parts.map(p=>tellPart(p,front));
/* a short name for one nobody has named yet */
function nameDesign(parts){const has=k=>parts.find(p=>p.part===k),l=has('leaf'),n=parts.filter(p=>p.part==='link').reduce((a,p)=>a+(p.pair?2:1),0),tb=has('traction bar'),out=[];
  if(has('a-arms'))out.push('A-arms');else if(has('swing arm')){const a=has('swing arm');out.push(Math.abs(a.a[2]-a.b[2])<4?'Swing arms':a.a[0]<0||a.b[0]<0?'Twin beams':'Swing axles')}
  else if(l&&(!n||l.pack!=='main'))out.push(l.shackle==='both'?l.tied?'Coupled leaf':'Floating leaf':l.pack==='double'?'Stacked leaf':'Leaf');if(n)out.push(n===4&&has('track bar')?'Five-link':{2:'Two',3:'Three',4:'Four',5:'Five'}[n]?`${{2:'Two',3:'Three',4:'Four',5:'Five'}[n]}-link`:'Links');if(has('radius arm'))out.push(has('radius arm').frame[0]<9?'Truck arms':'Radius arms');
  const s=has('spring');if(s&&s.lever>1)out.push('cantilever');else if(s&&['air','hydro','torsion'].includes(s.kind))out.push(SPRINGS[s.kind].name);if(tb)out.push(tb.pair?'ladder bars':'wishbone');if(has('pitch lock'))out.push('pitch lock');if(has('watts'))out.push('Watts');
  const q=out.slice(0,3);return(q.length>1?q.slice(0,-1).join(', ')+' and '+q.at(-1):q[0]||'Suspension').replace(/ and (\w)/,(m,c)=>' and '+c.toLowerCase()).replace(/, (\w)/g,(m,c)=>', '+c.toLowerCase()).replace(/watts/g,'Watts')}

/* ---------- from parts to physics ----------
   Everything in metres, from the axle's middle: [left, up, forward]. dir is which way the middle of the rig is.
   F is what this end carries, k the spring rate at each side, m half of F as a mass. */
function drawnToPhysics(parts,{t,dir,F,k,m,up,down}){
  const I=IN,links=[],show=[],S={links,show,wrap:0,rub:0,sway:0,hinge:null,arms:null,rise:.6,bump:false,perch:.36*t*I,offset:0,lean:1},P=(q,s)=>[s*q[0]*I,q[1]*I,dir*q[2]*I],sides=[1,-1];
  const bar=(A,B,K,o={})=>links.push({A,B,k:K,...o}),see=(k,a,A,b,B,o={})=>show.push({k,a,A,b,B,...o});   // a, b: 0 the frame, 1 the axle
  parts.forEach((p,n)=>{const n0=show.length;switch(p.part){
    case'link':for(const s of p.pair?sides:[1]){const A=P(p.frame,s),B=P(p.axle,s);bar(A,B,p.rubber?1.5e6:4e6);see('link',0,A,1,B)}break;
    case'track bar':{const A=P(p.frame,1),B=P(p.axle,1);bar(A,B,2.4e6);see('link',0,A,1,B);break}
    case'watts':{const y=p.up*I,x=.34*t*I,z=-dir*.12;bar([5,y,0],[0,y,0],2.2e6);show.push({k:'watts',y,x,z});break}
    case'leaf':{const h=p.length/2*I,e=h*.75,k0=PACKS[p.pack],x=p.at*I,both=p.shackle==='both';S.perch=x;S.leaf={h,...p,x,k:k0};S.rub+=k0.rub;S.wrap+=2*k*h*h*k0.wrap*(both?.8:1);
      for(const s of sides){const B=[s*x,.06,0];
        if(p.shackle==='none'){bar([s*x,.10,e],B,1.8e6);bar([s*x,.10,-e],B,1.8e6)}
        else if(!both)bar([s*x,.10,(p.shackle==='in'?-dir:dir)*e],B,1.8e6);
        // shackled both ends it moves straight up and down. Tied, nothing lets it wander. Untied, only the hang of the shackles does
        else bar([s*x,.06,dir*4],B,1.2e6,p.tied?{}:{slack:.085,soft:F/2/.13})}
      bar([2.4,.05,0],[0,.05,0],(both?3.4e5:8e5)*(p.pack==='main'?.6:1));show.push({k:'leaf',leaf:S.leaf});break}
    case'spring':{const c=SPRINGS[p.kind],A=P(p.frame,1),B=P(p.axle,1),d=Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])||1,cos=Math.abs(A[1]-B[1])/d;S.lean=p.lever>1?1:clamp(cos*cos,.12,1);S.rise=c.rise+(p.lever>1?.7:0);S.perch=B[0];S.offset=B[2];S.spring=c;S.lever=p.lever;show.push({k:'spring',kind:p.kind,A,B,lever:p.lever,...(p.long?{long:Canti.lay([p.axle[1],p.axle[2]],Math.max(12,Canti.span({parts})),p.lever,up/I,down/I)}:{})});if(p.long)S.long=true;break}
    case'radius arm':for(const s of sides){const A=P(p.frame,s),B=P(p.axle,s);for(const h of[.09,-.09])bar(A,[B[0],B[1]+h,B[2]],p.rubber?1.2e6:3e6);see('link',0,A,1,[B[0],B[1]+.07,B[2]]);see('link',0,A,1,[B[0],B[1]-.07,B[2]])}break;
    case'traction bar':for(const s of p.pair?sides:[1]){const T0=P(p.tip,s),[x,y,z]=T0,g=.13;
      if(p.mount==='slider')S.wrap+=4e5;else{bar([x,y+(p.mount==='rigid'?1.2:g),z],T0,1.6e6);if(p.mount!=='drop link')bar([x+1.5,y,z],T0,8e5);if(p.mount==='rigid')bar([x,y,z+Math.sign(z||1)*1.2],T0,1.6e6)}
      if(p.pair){see('link',1,[x,.05,0],1,T0);see('link',1,[x,-.07,0],1,T0)}else for(const q of sides)see('link',1,[x+q*.2*t*I,0,0],1,T0);
      if(p.mount==='slider')show.push({k:'post',at:T0});else see(p.mount==='rigid'?'thin':'link',0,[x,y+(p.mount==='rigid'?.05:g),z],1,T0)}break;
    case'pitch lock':{S.wrap+=4.5e5;const z=dir*.56,q=.10*t*I;for(const y of[.12,-.06])see('link',1,[q,y,0],2,[q,y,z],{plate:z});show.push({k:'plate',at:[q,.03,z]});break}
    case'sway bar':S.sway=p.stiff;S.valve=p.valve;show.push({k:'sway',x:.4*t*I,z:-dir*.2});break;
    case'bump stop':S.bump=true;break;
    case'a-arms':S.arms={x:p.pivot*I,lo:p.lower*I,hi:p.upper*I};break;
    case'swing arm':S.hinge=[P(p.a,1),P(p.b,1)];S.hingeAt=n;break}
    for(let j=n0;j<show.length;j++)show[j].i=n});
  if(S.leaf&&!parts.some(p=>p.part==='spring')){S.spring={hz:S.leaf.shackle==='both'?1.28:1.45,cb:.26,cr:.5};S.rise=.6}
  // nothing can go farther than this before it hits something, however little is holding it
  if(!S.arms&&!S.hinge){// a long link swings the axle in a long way under the truck at the bottom of its droop, and that's fine
    let far=.13;if(S.long)for(const l of links){const y=l.B[1]-l.A[1],z=Math.abs(l.B[2]-l.A[2]),L=Math.hypot(y,z);if(z>.3)for(const h of[up,-down])far=Math.max(far,.12+Math.abs(z-Math.sqrt(Math.max(0,L*L-(y+h)**2))))}
    bar([0,.02,dir*5],[0,.02,0],9e5,{slack:far,soft:900});bar([5,.02,0],[0,.02,0],9e5,{slack:.13,soft:900})}
  return S}

/* ---------- cycling it on the bench ----------
   Holds the frame still and moves the axle through its travel, letting the bars decide everything else: where it walks, how far the pinion rolls, and how hard the parts fight each other. */
class Linkage{
  constructor(links,wrap){this.wrap=wrap;this.l=links.map(l=>({...l,L:Math.hypot(l.B[0]-l.A[0],l.B[1]-l.A[1],l.B[2]-l.A[2])}));this.u=[0,0,0,0]}
  // where a spot on the axle ends up. u: slid left, slid forward, pinion roll, steer. h: up. r: twist
  put(B,u,h,r){const[x,z,p,y]=u,cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y);let a=B[0],b=B[1],c=B[2],t=b*cp-c*sp;c=b*sp+c*cp;b=t;t=a*cr-b*sr;b=a*sr+b*cr;a=t;t=a*cy+c*sy;c=-a*sy+c*cy;return[t+x,b+h,c+z]}
  // how far each bar is from the length it wants to be, as the root of the energy in it
  bend(u,h,r){const o=[];for(const l of this.l){const q=this.put(l.B,u,h,r),e=Math.hypot(q[0]-l.A[0],q[1]-l.A[1],q[2]-l.A[2])-l.L;let s=e*Math.sqrt(l.k);if(l.slack){const a=Math.abs(e);s=Math.sign(e)*(a<l.slack?a*Math.sqrt(l.soft):Math.sqrt(l.soft*l.slack*l.slack+l.k*(a-l.slack)**2))}o.push(s)}o.push(u[2]*Math.sqrt(this.wrap+50),u[3]*40);return o}
  solve(h,r,push){let u=this.u.slice(),lam=1e-6;const E=v=>{let s=0;for(const x of this.bend(v,h,r))s+=x*x/2;if(push)s-=push[0]*v[0]+push[1]*v[1]+push[2]*v[2]+push[3]*v[3];return s};let best=E(u);
    for(let it=0;it<24;it++){const b=this.bend(u,h,r),J=[];for(let j=0;j<4;j++){const v=u.slice(),d=j<2?1e-5:2e-5;v[j]+=d;const c=this.bend(v,h,r);J.push(c.map((x,i)=>(x-b[i])/d))}
      const M=[],g=[];for(let i=0;i<4;i++){M.push([]);for(let j=0;j<4;j++){let s=0;for(let k=0;k<b.length;k++)s+=J[i][k]*J[j][k];M[i].push(s)}let s=0;for(let k=0;k<b.length;k++)s+=J[i][k]*b[k];g.push(-s+(push?push[i]:0))}
      let go=false;for(let tr=0;tr<18;tr++){const A=M.map((r2,i)=>r2.map((x,j)=>i===j?x*(1+lam)+1e-3:x)),d=solve4(A,g),v=u.map((x,i)=>x+d[i]),e=E(v);if(e<best-1e-12){const gain=best-e;u=v;best=e;lam=Math.max(1e-9,lam*.2);go=gain>1e-7*(1+best);break}lam=lam*9+1e-6}
      if(!go)break}
    this.u=u;return{u,E:best}}}
function solve4(A,b){const n=4,M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];const d=M[i][i]||1e-9;for(let j=i+1;j<n;j++){const f=M[j][i]/d;for(let k=i;k<=n;k++)M[j][k]-=f*M[i][k]}}const x=[0,0,0,0];for(let i=n-1;i>=0;i--){let s=M[i][n];for(let k=i+1;k<n;k++)s-=M[i][k]*x[k];x[i]=s/(M[i][i]||1e-9)}return x}

/* run one end of a rig through everything and write down what happened. a: that axle in physics units, rear: does it push from behind */
function study(a,{R,M,h,wb,rear}){
  const S={...a.susp,...a.susp.drawn,up:a.susp.up,down:a.susp.down,perch:a.susp.perch},W=S.F0*2,LB_=LB*GRAV,deg=x=>x/DEG,inch=x=>x/IN,out={flex:(S.up+S.down)/(2*S.perch)*a.track/IN};
  if(S.split){ // one wheel on its own: follow it up and down
    const q=S.hinge;if(!q)return{...out,split:true,flex:(S.up+S.down)/IN,camber:3,walk:.4,notes:[{bad:0,t:'Each wheel moves on its own, so one going up doesn’t tip the other.'},{bad:0,t:'The diff stays up out of the way, but it doesn’t rise when you put a tire on a rock.'}]};
    const c=[a.track/2,0,0],ax=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],n=Math.hypot(...ax)||1,e=ax.map(v=>v/n),turn=(p,g)=>{const v=[p[0]-q[0][0],p[1]-q[0][1],p[2]-q[0][2]],C=Math.cos(g),s=Math.sin(g),d=v[0]*e[0]+v[1]*e[1]+v[2]*e[2],k=[e[1]*v[2]-e[2]*v[1],e[2]*v[0]-e[0]*v[2],e[0]*v[1]-e[1]*v[0]];return v.map((x,i)=>q[0][i]+x*C+k[i]*s+e[i]*d*(1-C))};
    const reach=g=>turn(c,g)[1],find=y=>{let lo=-1.2,hi=1.2;if(reach(hi)<reach(lo))[lo,hi]=[hi,lo];for(let i=0;i<40;i++){const m=(lo+hi)/2;reach(m)<y?lo=m:hi=m}return(lo+hi)/2},cam=g=>{const v=turn([c[0]+1,0,0],g),w=turn(c,g);return deg(Math.atan2(v[1]-w[1],v[0]-w[0]))},A=find(S.up),B=find(-S.down),lever=Math.abs(reach(.01)-reach(-.01))/.02,camber=Math.abs(cam(A)-cam(B)),walk=Math.abs(turn(c,A)[2]-turn(c,B)[2])/IN;
    const notes=[{bad:0,t:'Each wheel moves on its own, so one going up doesn’t tip the other.'}];if(lever<.12)notes.unshift({bad:2,t:'That hinge can’t let the wheel move up. Put it farther from the tire.'});if(camber>9)notes.push({bad:1,t:`The tires lean ${Math.round(camber)}° from full bump to full droop. That’s a lot to ask of the tread.`});else if(camber<2)notes.push({bad:0,t:'The tires stay straight up through the whole stroke.'});if(walk>2.5)notes.push({bad:1,t:`The wheel swings ${walk.toFixed(1)} inches fore and aft as it cycles.`});return{...out,split:true,flex:(S.up+S.down)/IN,camber,walk,lever,notes}}
  const K=new Linkage(S.links,S.wrap),path=[],N=8;let u0;
  // straight up and straight down
  for(const s of[1,-1]){K.u=[0,0,0,0];for(let i=0;i<=N;i++){const y=(s>0?S.up:-S.down)*i/N,q=K.solve(y,0);path.push({y,...q})}}path.sort((p,q)=>p.y-q.y);const lift=(i,j)=>(path[j].E-path[i].E)/(path[j].y-path[i].y||1);
  const pin=path.map(p=>deg(p.u[2])),side=path.map(p=>inch(p.u[0])),shift=path.map(p=>inch(p.u[1])),span=v=>Math.max(...v)-Math.min(...v);out.pinion=span(pin);out.walk=span(side);out.shift=span(shift);out.path=path;
  out.fightUp=Math.max(Math.abs(lift(0,1)),Math.abs(lift(path.length-2,path.length-1)))/LB_;
  // twisted as far as the shocks let it
  const lim=Math.min(.7,Math.atan((S.up+S.down)/2/S.perch)),tw=[];K.u=[0,0,0,0];const mid=(S.up-S.down)/2;for(let i=0;i<=N;i++){const r=lim*i/N,q=K.solve(mid*i/N,r);tw.push({r,...q})}const last=tw[N],prev=tw[N-1];out.twist=deg(lim);out.steer=Math.abs(deg(last.u[3]));out.fightTwist=Math.abs((last.E-prev.E)/(last.r-prev.r))/(a.track/2)/LB_;out.tw=tw;
  // lean on it: sideways, fore and aft, and with the torque of a tire that won't turn
  const give=push=>{K.u=[0,0,0,0];return K.solve(0,0,push).u};out.slopSide=inch(Math.abs(give([W*.8,0,0,0])[0]));out.slopFore=inch(Math.abs(give([0,W*.8,0,0])[1]));const drive=W*.8;out.windup=Math.abs(deg(give([0,drive,-drive*R,0])[2]));
  // what pushing does to the body. The bars carry the shove, and any of them that slope carry some of it up or down
  {K.u=[0,0,0,0];const f=[0,drive,-drive*R,0],u=K.solve(0,0,f).u,n=1e-4,E=y=>{let s=0;for(const x of K.bend(u,y,0))s+=x*x/2;return s},lift=(E(n)-E(-n))/(2*n),need=drive*h/wb;out.squat=(rear?lift:-lift)/need*100}
  // and what that means
  const N_=[],add=(bad,t)=>N_.push({bad,t}),lb=x=>(Math.round(x/10)*10).toLocaleString('en-US'),carry=W/LB_;
  if(out.slopSide>2)add(2,'Nothing holds the axle side to side. It needs a track bar, a Watts link, or angled uppers.');else if(out.slopSide>.45)add(1,`It moves ${out.slopSide.toFixed(1)} inches sideways when you lean on it. Loose, but it’ll steer.`);
  if(out.slopFore>2)add(2,'Nothing holds the axle fore and aft. Tie the shackles together or add arms.');else if(out.slopFore>.6)add(1,`It shuffles ${out.slopFore.toFixed(1)} inches fore and aft under power.`);
  if(out.windup>16)add(2,'Nothing stops the axle from winding up. The pinion will climb until something breaks.');else if(out.windup>7)add(1,`It winds up about ${Math.round(out.windup)}° with a tire wedged. A traction bar would stop that.`);else if(out.windup<2.5)add(0,'It won’t wind up under gear.');
  if(out.fightTwist>carry*.45)add(2,`It binds. The parts fight each other hard before it gets to full twist, about ${lb(out.fightTwist)} lb at each tire.`);else if(out.fightTwist>carry*.12)add(1,`It fights itself a little when it twists, about ${lb(out.fightTwist)} lb at each tire.`);else add(0,'It twists without anything fighting.');
  if(out.fightUp>carry*.5)add(1,`It’s stiff straight up and down. The parts push back with ${lb(out.fightUp)} lb by the end of the stroke.`);
  if(out.pinion>9)add(1,`The pinion rolls ${Math.round(out.pinion)}° from bump to droop. Hard on U-joints.`);else if(out.pinion<2.2)add(0,'The pinion angle barely changes.');
  if(out.walk>1.2)add(1,`The axle walks ${out.walk.toFixed(1)} inches sideways as it cycles.`);if(out.steer>2.5)add(1,`It steers itself ${out.steer.toFixed(0)}° at full twist.`);
  if(rear&&out.slopFore<2&&out.windup<=16){const q=out.squat;if(q>150)add(1,`Hard on the throttle, the back end stands up. That’s when it hops (${Math.round(q)}% anti-squat).`);else if(q<20)add(1,`The back end squats when you get on it (${Math.round(q)}% anti-squat).`);else add(0,`It stays fairly level on the throttle (${Math.round(q)}% anti-squat).`)}
  out.notes=N_.sort((p,q)=>q.bad-p.bad);return out}
/* the same, straight from a build */
function studyRig(o,i,P=toPhysics(o)){if(!P.axles[i].susp.drawn){o=structuredClone(o);const s=o.axles[i].suspension;s.parts=partsOf(s,o.axles[i].track,armOf(o.axles.at(-1).position,o.axles.length));P=toPhysics(normalize(o))}
  const a=P.axles[i],mid=(P.axles[0].z+P.axles.at(-1).z)/2;return study(a,{R:P.hub,M:P.total,h:P.cg,wb:P.span,rear:a.z<=mid})}
if(typeof module!=='undefined')module.exports={KINDS,Canti,cleanParts,partsOf,compose,tellDesign,nameDesign,study,studyRig,Linkage};
