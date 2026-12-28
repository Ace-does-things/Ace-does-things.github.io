/* What stops it, picked a piece at a time: discs or drums at each end, how big, what squeezes them, what they're lined with, what helps your foot, and how much of it goes to the back. It works out how hard each end
   can stop, which one locks up first, and how hot they get holding a truck back down a mountain. Inches, pounds and psi in the file. Newton metres, kilos and celsius going out.
   A brake is only a way of turning motion into heat. So there are two ways to run out: not enough squeeze, or nowhere left to put the heat. */
"use strict";

/* how much it grabs cold, where it starts to let go (celsius), and where it's as good as gone. dust: nobody asked, but they'll know */
const PADS={stock:{name:'Stock pads',mu:.38,hot:310,gone:560,cost:0,tier:0,say:'Quiet, easy on the rotors, and the first thing to quit on a long hill.'},ceramic:{name:'Ceramic',mu:.40,hot:430,gone:680,cost:70,tier:0,say:'Still quiet. They’ll take a lot more heat.'},
  metal:{name:'Semi-metallic',mu:.44,hot:470,gone:740,cost:60,tier:0,say:'They bite harder and shed heat. They squeal, and they turn your wheels black.'},race:{name:'Race pads',mu:.50,cold:.62,warm:190,hot:680,gone:950,cost:210,tier:2,say:'They don’t do much until they’re hot. Then nothing stops like them.'}};
/* one side's worth of piston, in square inches, and what it weighs. Whatever pushes on one side pushes just as hard on the other */
const CALIPERS={small:{name:'Small single piston',area:4.0,lb:9,fits:9,cost:0,tier:0,say:'One piston about as big as a jar lid. What light trucks came with.'},single:{name:'Big single piston',area:6.8,lb:14,fits:10.5,cost:60,tier:0,say:'Simple, cheap, and at every parts store there is.'},
  twin:{name:'Twin piston',area:8.6,lb:19,fits:11.5,cost:180,tier:0,say:'Two pistons side by side, off a newer three-quarter ton.'},four:{name:'Four piston',area:7.4,lb:11,fits:11.5,cost:420,tier:1,even:1,say:'Two on each side, bolted solid, so both pads wear the same. Aluminum, and lighter than it looks.'},
  six:{name:'Six piston',area:10.2,lb:15,fits:13,cost:760,tier:2,even:1,say:'Three on each side. More than most trucks could ever use.'}};
const ROTORS={solid:{name:'Solid',thick:.50,lb:.62,air:1,cost:0,say:'One plate. It heats up quick and it’s cheap.'},vented:{name:'Vented',thick:1.10,lb:1,air:1.75,cost:45,say:'Two plates with fins between them. It pumps air through itself.'},thick:{name:'Thick and vented',thick:1.40,lb:1.32,air:1.95,cost:130,tier:1,say:'More iron to soak it up, and more air going through.'}};
/* what turns your foot into pressure. psi: standing on it as hard as you can */
const BOOSTS={none:{name:'Just your leg',psi:900,lb:0,cost:0,tier:0,say:'Nothing to break, and you’ll know you stopped.'},vacuum:{name:'Vacuum booster',psi:1250,lb:12,cost:90,tier:0,say:'The motor sucks on a big can, and the can pushes with you. A big cam doesn’t pull enough to run one.'},hydro:{name:'Hydroboost',psi:1900,lb:16,cost:380,tier:1,say:'It runs off the power steering pump. It’ll put you through the windshield.'},air:{name:'Air',psi:2300,lb:60,cost:900,tier:2,say:'What big trucks have. Lose the air and they clamp down by themselves.'}};
const LINES_={rubber:{name:'Rubber hoses',cost:0,say:'They swell a little when you step on it.'},steel:{name:'Braided steel',cost:85,say:'Firmer pedal, and a stick can’t pull one off.'}};
const BRAKEMAX=[8,16.5];

const Brake={
  // tracks, hydraulic motors and skid steer stop themselves some other way
  open:o=>o.axles.length>1&&o.engine.kind!=='hydraulic'&&o.steering!=='skid'&&o.tires.track!=='all',made:o=>!!o.stops,
  // the biggest rotor or drum that'll go inside a wheel this size
  room:(o,kind)=>Math.floor((o.tires.wheel-(kind==='drum'?2.4:2.1))*4)/4,
  // how much of it's sitting on each end, in pounds
  on:(o,k)=>o.weight*(k==='f'?o.frontWeight:100-o.frontWeight)/100,
  /* what a truck like this would've come with. of: which of the three on the truck's own page it is */
  from(o){const of=o.brakes||'stock',n=Math.ceil(o.axles.length/2),end=k=>{const lb=this.on(o,k)/n,heavy=lb>5200,t=lb<1050?[9.75,'small','solid',9,1.75]:lb<1750?[11,'small','vented',10,2]:lb<2700?[11.75,'single','vented',11,2.25]:lb<5200?[12.75,'twin','vented',12,3]:[15,'twin','thick',16.5,6],drum=heavy||k==='r'&&of==='stock',r={kind:drum?'drum':'disc',size:Math.min(this.room(o,drum?'drum':'disc'),drum?t[3]:t[0]),pad:'stock'};if(drum)r.wide=t[4];else{r.cal=t[1];r.rotor=t[2];if(of==='boost'&&r.cal==='single')r.cal='twin'}return r},f=end('f'),r=end('r');return{of,f,r,boost:this.on(o,'f')/n>5200?'air':of==='boost'?'hydro':o.weight<2300?'none':'vacuum',bal:r.kind==='drum'?.8:.7,line:'rubber'}},
  tidy(q,o){const S=this.from(o),d=q&&typeof q==='object'&&(!q.of||q.of===S.of)?q:{},num=(v,a,b,c,st)=>Number.isFinite(v)?+(Math.round(clamp(v,b,c)/st)*st).toFixed(2):a,end=k=>{const s=S[k],e=d[k]&&typeof d[k]==='object'?d[k]:{},kind=e.kind==='disc'||e.kind==='drum'?e.kind:s.kind,top=this.room(o,kind),r={kind,size:Math.min(Math.max(top,BRAKEMAX[0]),num(e.size,kind===s.kind?s.size:kind==='disc'?Math.min(top,s.size+1):Math.min(top,s.size-1),BRAKEMAX[0],BRAKEMAX[1],.25)),pad:e.pad in PADS?e.pad:'stock'};if(kind==='drum')r.wide=num(e.wide,s.wide||2.25,1.5,7,.25);else{r.cal=e.cal in CALIPERS?e.cal:s.cal||'single';r.rotor=e.rotor in ROTORS?e.rotor:s.rotor||'vented'}return r};return{of:S.of,f:end('f'),r:end('r'),boost:d.boost in BOOSTS?d.boost:S.boost,bal:num(d.bal,S.bal,.3,1,.05),line:d.line in LINES_?d.line:S.line}},
  plain(o){return JSON.stringify(this.tidy(o.stops,o))===JSON.stringify(this.tidy({},o))},
  // normalize calls this. Ones that are how they came don't need writing down
  rig(o){if(!o.stops)return;if(!this.open(o)){delete o.stops;return}o.stops=this.tidy(o.stops,o);if(this.plain(o))delete o.stops},

  /* ---------- what it weighs ---------- */
  // the part that gets hot, in pounds
  iron(e){return e.kind==='drum'?Math.PI*e.size*e.wide*.36*.26+Math.PI/4*e.size*e.size*.26*.20:Math.PI/4*(e.size*e.size-6.2*6.2)*ROTORS[e.rotor].thick*(e.rotor==='solid'?1:.66)*.26+4.2},
  endLb(e){return this.iron(e)+(e.kind==='drum'?6+e.size*.55+e.wide*2:CALIPERS[e.cal].lb+3)},
  lb(o,d=this.tidy(o.stops,o)){const n=Math.ceil(o.axles.length/2),m=o.axles.length-n;return 2*n*this.endLb(d.f)+2*m*this.endLb(d.r)+BOOSTS[d.boost].lb},

  /* ---------- how hard it stops ----------
     The squeeze is pressure times piston, and it grabs both sides of the rotor. A drum drags its own shoes in tighter as it turns, so it gets a lot out of a little cylinder. That's why they lasted so long, and why
     they come and go with heat and water: whatever happens to the lining happens to it three times over */
  mu(p,c){const P=PADS[p],k=P.warm?lerp(P.cold,1,clamp((c-20)/(P.warm-20),0,1)):1;return P.mu*k*(c<=P.hot?1:lerp(1,.34,clamp((c-P.hot)/(P.gone-P.hot),0,1)))},
  // newton metres at one wheel, with this much pressure on it
  torque(e,psi,c=60){const u=this.mu(e.pad,c),p=psi*6894.76,I=.0254,A=6.4516e-4;if(e.kind==='drum'){const cyl=(e.size<9.6?.60:e.size<10.6?.69:e.size<11.6?.785:e.size<13?.99:2.0)*A;return 3.3*Math.pow(u/.38,1.7)*Math.pow(e.wide/2.25,.12)*p*cyl*e.size/2*I}const C=CALIPERS[e.cal];return 2*u*p*C.area*A*(C.even?1.05:1)*(e.size/2-1.05)*I},
  // front and back, at one wheel, for this much pedal
  pair(o,k=1,cf=60,cr=60,d=this.tidy(o.stops,o)){const psi=BOOSTS[d.boost].psi*(d.line==='steel'?1.03:1)*k;return[this.torque(d.f,psi,cf),this.torque(d.r,psi*d.bal,cr)]},
  /* How it goes on some kind of ground. mu: what the tires hold there. Stop hard and the weight goes to the front, so the back needs less and less.
     g: the hardest it can stop before anything slides. first: which end would go first. feet: from this fast */
  stop(o,mu,mph=35,d=this.tidy(o.stops,o)){const N=o.axles.length,n=Math.ceil(N/2),m=N-n,W=o.weight*4.44822,wf=o.frontWeight/100,L=Math.max(1,(o.axles.at(-1).position-o.axles[0].position)*.0254),h=o.cgHeight*.0254,R=o.tires.size/2*.0254,on=(o.weight+0)*4.44822,need=g=>[clamp(wf+g*h/L,0,1),clamp(1-wf-g*h/L,0,1)],at=k=>{const[f,r]=this.pair(o,k,60,60,d);return[2*n*f/R/on,2*m*r/R/on]};
    // push harder until an end lets go, or there's no more pedal
    let g=0,first='',k=1;for(let i=1;i<=200;i++){const q=at(i/200),a=q[0]+q[1],w=need(a);if(q[0]>w[0]*mu){first='f';break}if(q[1]>w[1]*mu){first='r';break}g=a;k=i/200}const v=mph*.44704;return{g,first,pedal:k,feet:g>.01?v*v/(2*9.81*g)*3.28084:999,full:at(1),need:need(g).map(x=>x*mu),best:mu}},

  /* ---------- where the heat goes ---------- */
  // watts for every degree it's hotter than the air, at this speed
  air(e,v){const I=.0254,A=e.kind==='drum'?Math.PI*e.size*e.wide*I*I*1.1:Math.PI/4*(e.size*e.size-36)*2*I*I;return A*(16+9.5*Math.pow(Math.max(0,v),.78))*(e.kind==='drum'?1.05:ROTORS[e.rotor].air)+.8},
  soak_:e=>Brake.iron(e)*.45359*470,
  /* down a mountain with your foot on it the whole way. grade: how steep. Comes back with how far, and how hot each end is, all the way down. held: how fast it's going at the bottom, if it got away from you.
     What the brakes hold back has to go somewhere, and past a point they can't hold it */
  hill(o,{grade=.10,miles=5,mph=35,low=false,tow=0}={},d=this.tidy(o.stops,o)){const N=o.axles.length,n=Math.ceil(N/2),m=N-n,M=(o.weight+tow)*.45359,R=o.tires.size/2*.0254,l=[];let v=mph*.44704,want=v,x=0,cf=40,cr=40,gone=0;const far=miles*1609.34,dt=1;for(let t=0;x<far&&t<3600;t+=dt){const pull=M*9.81*(grade-.016)-.5*1.2*1.7*v*v-(low?M*9.81*.055:0),F=Math.max(0,pull+(v-want)*M*.5),[f,r]=this.pair(o,1,cf,cr,d),most=(2*n*f+2*m*r)/R,k=most>0?Math.min(1,F/most):0,q=this.pair(o,k,cf,cr,d),hold=(2*n*q[0]+2*m*q[1])/R;v+=(pull-hold)/M*dt;v=clamp(v,want*.8,44);x+=v*dt;const H=(e,T,c)=>c+(T*v/R*.95-this.air(e,v)*(c-16)-(c>320?5.67e-8*.8*.06*(Math.pow(c+273,4)-Math.pow(289,4)):0))/this.soak_(e)*dt;cf=Math.min(1100,H(d.f,q[0],cf));cr=Math.min(1100,H(d.r,q[1],cr));if(k>=1&&!gone&&v>want*1.12)gone=x/1609.34;l.push([x/1609.34,cf,cr,v/.44704])}return{l,gone,hot:Math.max(...l.map(q=>q[1])),back:Math.max(...l.map(q=>q[2])),mph:l.at(-1)[3]}},
  // where the lining at this end starts to give up
  fades:e=>PADS[e.pad].hot,

  /* ---------- what it's called, what it costs ---------- */
  F:c=>Math.round((c*1.8+32)/10)*10,
  line(e){return e.kind==='drum'?`${+e.size.toFixed(2)} by ${+e.wide.toFixed(2)} drums`:`${+e.size.toFixed(2)} inch ${e.rotor==='solid'?'solid ':''}discs`},
  told(a,b){const l=[],A=this.tidy(a.stops,a),B=this.tidy(b.stops,b),J=JSON.stringify;for(const[k,n]of[['f','front'],['r','rear']]){const x=A[k],y=B[k];if(x.kind!==y.kind||x.size!==y.size||x.wide!==y.wide)l.push(`${this.line(y)} ${n==='front'?'up front':'in back'}`);else if(x.rotor!==y.rotor)l.push(`${ROTORS[y.rotor].name.toLowerCase()} ${n} rotors`);if(y.kind==='disc'&&x.cal!==y.cal&&x.kind===y.kind)l.push(`${CALIPERS[y.cal].name.toLowerCase()} ${n} calipers`);if(x.pad!==y.pad&&!(k==='r'&&A.f.pad!==B.f.pad&&B.f.pad===y.pad))l.push(`${PADS[y.pad].name.toLowerCase().replace(/ pads$/,'')} ${k==='f'&&A.r.pad!==B.r.pad&&B.r.pad===y.pad?'':n+' '}pads`)}if(A.boost!==B.boost)l.push(B.boost==='none'?'no brake booster':BOOSTS[B.boost].name.toLowerCase());if(A.line!==B.line)l.push(B.line==='steel'?'braided brake lines':'rubber brake lines');if(Math.abs(A.bal-B.bal)>.01)l.push(B.bal>A.bal?'more brake in back':'less brake in back');return l},
  cost(o){const d=this.tidy(o.stops,o),end=e=>(e.kind==='drum'?90+e.size*7+e.wide*18:130+Math.max(0,e.size-9)*34+CALIPERS[e.cal].cost+ROTORS[e.rotor].cost)+PADS[e.pad].cost;return Math.round((end(d.f)*Math.ceil(o.axles.length/2)+end(d.r)*Math.floor(o.axles.length/2)+BOOSTS[d.boost].cost+LINES_[d.line].cost)/5)*5},
  needs(o){const l=[];if(!o.stops)return l;const d=this.tidy(o.stops,o),S=this.from(o),add=(k,t,n)=>{if(t&&!l.some(q=>q.k===k))l.push({k,tier:t,name:n})};for(const e of[d.f,d.r]){add('br:'+e.pad,PADS[e.pad].tier,PADS[e.pad].name);if(e.kind==='disc'){add('br:'+e.cal,CALIPERS[e.cal].tier,CALIPERS[e.cal].name+' calipers');add('br:'+e.rotor,ROTORS[e.rotor].tier,'Thick rotors')}}if(d.boost!==S.boost)add('br:'+d.boost,BOOSTS[d.boost].tier,BOOSTS[d.boost].name);return l},

  /* ---------- for the physics ----------
     Only for ones somebody's changed. wet: how much of it's left with water in it */
  phys(o){if(!o.stops||!this.open(o))return null;const d=this.tidy(o.stops,o),psi=BOOSTS[d.boost].psi*(d.line==='steel'?1.03:1),end=(e,p)=>({e,psi:p,wet:e.kind==='drum'?.42:e.pad==='race'?.8:.9,J:this.soak_(e),hot:PADS[e.pad].hot,gone:PADS[e.pad].gone});return{f:end(d.f,psi),r:end(d.r,psi*d.bal),line:d.line}}
};
if(typeof module!=='undefined')module.exports={Brake,PADS,CALIPERS,ROTORS,BOOSTS,LINES_};
