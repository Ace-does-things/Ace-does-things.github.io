/* One job while you're out on it: what you're supposed to do, who's on the radio, what goes wrong, what you can do about it, and the bill at the end.
   A job is a script. It says where to go and waits, says what's happening and waits. The land, the rig and the weather are the real ones. */
"use strict";
const pick1=l=>l[Math.floor(Math.random()*l.length)],hm=t=>{t=((t%1440)+1440)%1440;const h=Math.floor(t/60),m=Math.floor(t%60);return`${h}:${String(m).padStart(2,'0')}`};
// the same rolls as rng, but it can tell you where it's got to and start again from there
const dice=a=>{const f=()=>{const a=f.s=f.s+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.s=a;return f};
// something about the job just changed. keep.js wants to know, because that's a moment to write down
const stir=()=>{const J=App.job;if(J)J.fx++};
// the same for free roam, going by the sky, the hour and the place. The desert runs hot, and up in the snow it never gets over freezing
const mercury=(L,map)=>{const t=Job.prototype.warmth.call({T:{L},def:{dry:map==='red'}});return map==='snow'?Math.min(t,L.hour==='night'?-14:-3):t};
class Job{
  constructor(def,o){Object.assign(this,{def,place:`Sheet ${sheetTag(def.sheet)}, ${SHEETS[def.sheet].name}`,from:def.from,truck:def.truck,id:def.id,title:def.title,sheet:def.sheet,hour:def.hour||'morning.clear',pack:[...(o.pack||[])],cargo:structuredClone(def.cargo||[]),pack0:[...(o.pack||[])],rng:dice(hash(def.id+(o.n||0))),log:[],ids:0,fx:0,said:[],lines:[],also:[],goals:[],tasks:[],watch:[],bad:[],bill:[],
    clock:def.at??8*60,spent:0,jolt:0,jolts:0,leaks:0,drips:0,charge:1,flat:false,torch:0,each:[],marks:[],over:null,mapped0:0,n:o.n||0,dt:1/60})}
  /* ---------- the rig, with everything on it ---------- */
  load(o){const stuff=[],d=structuredClone(o),[,y,z]=Hold.bed(o),rack=o.body.parts.some(p=>p.includes('roof rack')),T=o.tires;for(const k of this.pack){const up=['boards','fuel','water','jack'].includes(k)&&rack?o.belly+3.5+o.body.tall+8:y+9;stuff.push({lb:Hold.weigh([k],T),up,back:up>y+9?undefined:z})}for(const c of this.cargo)stuff.push({lb:c.lb*(c.n||1),up:y+(c.high||16),back:z});
    d.extras=[...(d.extras||[]),...Hold.show(o,this.pack,this.cargo)].slice(0,60);this.lb=stuff.reduce((s,x)=>s+x.lb,0);const k=Hold.load(d,stuff);this.o_=k.o;return k}
  get weight(){return Math.round(this.sim.P.total/LB)}
  // what you packed, plus what's bolted to the rig and does the same thing
  has(k){return this.pack.includes(k)||{air:'onboard air',bedroll:'roof tent'}[k]&&Shop.o.body.parts.includes({air:'onboard air',bedroll:'roof tent'}[k])}
  use(k){const i=this.pack.indexOf(k);if(i>=0&&GEAR[k].once)this.pack.splice(i,1)}
  pick(l){return l[Math.floor(this.rng()*l.length)]}

  /* ---------- on the road ---------- */
  ready(){this.W=App.world;this.T=App.trail;this.sim=App.sim;this.run=App.run;this.on=true;this.mapped0=this.T.paper?this.T.paper.ink:0;this.t0=this.run.time;this.home={x:this.W.start.x,z:this.W.start.z};if(this.def.rise)this.W.rise=this.def.rise;this.sim.amb=this.warmth();if(this.def.tank)this.sim.had=this.sim.P.fuel.joules*this.def.tank;this.main={it:this.def.run(this),id:0};this.side=[];for(const h of Career.scars?.(this.sheet)||[]){const r=this.W.roads[h.road];if(r){const p=this.W.on_(r,h.s);this.W.harm(r,{...h,shut:1,known:1});this.T.bareTrees(t=>Math.hypot(t.x-p.x,t.z-p.z)<h.b+7,p.x,p.z,h.b+8);this.T.redo(p.x,p.z,h.b+15)}}if(this.re)this.turn(this.main);else this.go_(this.main)}
  // run a script up to the next thing it has to wait for
  go_(q){for(let i=0;i<40;i++){this.turn(q);if(q.over||!this.poll('!','?',q.id,q.wait))return}}
  turn(q){const r=q.it.next();if(r.done){q.over=true;q.wait=()=>false}else if(typeof r.value==='number'){const t=this.run.time+r.value;q.wait=()=>this.run.time>=t}else q.wait=typeof r.value==='function'?r.value:()=>true}
  // ask something a question. A yes is a moment worth keeping, and so is anything that changed because somebody asked
  poll(yes,no,id,f){const n=this.fx,s=this.rng.s,g=App.goal,r=f();if(r||this.fx!==n||this.rng.s!==s||App.goal!==g)this.keep(r?yes:no,id,s);return r}
  keep(k,id,s=this.rng.s,x){if(id<0||this.re)return;const c=this.sim.ch,q=v=>Math.round(v*100)/100;this.log.push([k,id,q(this.run.time),q(c.x[0]),q(c.x[2]),q(Math.atan2(c.R[2],c.R[8])*10)/10,q(c.v[0]),q(c.v[2]),this.still?1:0,s,q(this.T.fire?.t||0),this.bad.map(b=>b.k).join(),...(x?[x]:[])])}
  get x(){return this.sim.ch.x}far(p){return Math.hypot(p.x-this.x[0],p.z-this.x[2])}get still(){return this.re?!!this.still_:Hands.held||Math.hypot(this.sim.ch.v[0],this.sim.ch.v[2])<.12}
  get now(){return this.clock+(this.run?(this.run.time-this.t0)/60:0)}
  tick(dt){if(!this.on||this.over)return;const S=this.sim;this.dt=dt;App.thicken(dt);this.radio(dt);
    if(this.poll('!','?',0,this.main.wait))this.go_(this.main);for(const q of this.side)if(!q.wait){this.keep('!',q.id);this.go_(q)}else if(this.poll('!','?',q.id,q.wait))this.go_(q);this.side=this.side.filter(q=>!q.over);for(let i=this.watch.length-1;i>=0;i--){const w=this.watch[i];if(this.poll('w','u',w.id,w.when)){this.watch.splice(i,1);w.go()}}
    // slow things: a leak, a battery going flat, the ride
    if(this.look_){const g=this.look_,C=App.C;g.t-=dt;if(g.t<=0||!this.still||C.touched){this.look_=null}else{const R=S.ch.R,a=Math.atan2(g.x-this.x[0],g.z-this.x[2])-Math.atan2(R[2],R[8])-C.yaw;C.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*1.6));C.idle=0;C.pitch+=((C.mode===1?0:.12)-C.pitch)*(1-Math.exp(-dt*1.6))}}
    if(this.leaks)S.cool=Math.max(.03,S.cool-this.leaks*dt*(S.dead?.2:1));if(this.drips&&S.had<Infinity)S.had-=S.P.fuel.joules*this.drips*dt;
    this.charge=clamp(this.charge+(this.flat?-(Shop.o.body.parts.includes('second battery')?.45:1)*(.0042+(S.winch.on&&App.ctl.reel?.02:0)):.02)*dt,0,1);App.lamps?.(this.charge<.55?smooth(.02,.55,this.charge):1,this.torch);
    {const v=S.ch.v[1],a=Math.abs(v-(this.vy??v))/Math.max(dt,.008)/9.81;this.vy=v;this.jolt=Math.max(a,this.jolt*Math.exp(-dt*7));if(this.soft&&a>this.soft.g&&this.run.time-(this.lastJolt||-9)>1.1&&this.run.time-this.t0>2){this.lastJolt=this.run.time;this.jolts++;this.soft.hit?.(this.jolts,a)}}
    if(S.chains){this.fastT=Math.hypot(S.ch.v[0],S.ch.v[2])>11.6?(this.fastT||0)+dt:0;if(this.fastT>2.5){S.chains=false;S.setPsi(S.psi);this.pack=this.pack.filter(k=>k!=='chains');App.warn('Threw a chain. Too fast.');Sound.play('snap',{vol:.6})}}
    if(S.dry&&!this.told_dry){this.told_dry=1;this.say('june','You’re out of fuel? Tell me you packed a can.')}if(this.late&&this.now>this.late.at&&!this.late.done){this.keep('l',0);this.late.done=true;this.late.go()}
    for(let i=0;i<this.each.length;i++)this.poll('e','e',i,()=>void this.each[i](dt));
    if((this.hintT=(this.hintT||0)+dt)>.3){this.hintT=0;this.look();Hands.sync()}if(!(this.run.time<this.nextKeep)){this.nextKeep=this.run.time+12;Keep.write(this)}}

  /* ---------- things a script can say ---------- */
  say(who,text,o={}){this.fx++;(this.re?this.said:this.lines).push({who,text,...o});if(!this.re)Voice.ahead(this.lines)}
  radio(dt){if(this.line){this.line.t-=dt;this.page();if(this.line.t<=0)this.hush();return}const l=this.lines.shift();if(!l)return;l.t=l.secs||Math.max(2.8,1.4+l.text.split(' ').length*.31);this.line=l;this.said.push(l);const P=PEOPLE[l.who]||{};$('radio').replaceChildren(el('b',{class:'lbl',textContent:P.name||l.who},...(l.who==='you'?[]:[el('i',{class:'vu','aria-hidden':'true'})])),el('p',{textContent:l.text}));$('radio').hidden=false;$('radio').style.animation='none';this.cut_(l);document.documentElement.style.setProperty('--rh',$('radio').offsetHeight+9+'px');Way.box=null;$('radio').style.animation='';if(l.who!=='you')Sound.play('open',{vol:.55,rate:.94+.12*Math.random()});l.do?.();
    // it stays up until they've finished saying it
    Voice.say(l.who,l.as||l.text,s=>{if(this.line===l)l.t=l.all=Math.max(2.2,s+.45)});Voice.ahead(this.lines)}
  // sideways on a phone the box sits between your thumbs, and there's room for three rows before it's over the truck. A longer line gets cut at the end of a sentence, or a word if it has to be, and turns over as they get to it
  cut_(l){l.all=l.t;l.pages=null;const p=$('radio').querySelector('p');if(!Hands.touch||innerWidth<innerHeight)return;const row=parseFloat(getComputedStyle(p).lineHeight)||20,fits=t=>{p.textContent=t;return p.offsetHeight<row*3.5};if(fits(l.text))return;const w=l.text.split(' '),out=[];let i=0;while(i<w.length){let n=1;while(i+n<w.length&&fits(w.slice(i,i+n+1).join(' ')))n++;if(i+n<w.length)for(let q=n;q>n*.45;q--)if(/[.?!][”’]?$/.test(w[i+q-1])){n=q;break}out.push(w.slice(i,i+n).join(' '));i+=n}l.pages=out;l.at=0;p.textContent=out[0]}
  page(){const l=this.line,o=l.pages;if(!o)return;let k=(1-l.t/l.all)*l.text.length,i=0;while(i<o.length-1&&(k-=o[i].length+1)>=0)i++;if(i>l.at){l.at=i;$('radio').querySelector('p').textContent=o[i]}}
  hush(){if(this.line&&this.line.who!=='you'&&this.on)Sound.play('close',{vol:.45});this.line=null;$('radio').hidden=true;document.documentElement.style.setProperty('--rh','0px');Way.box=null}
  get quiet(){return()=>!this.lines.length&&!this.line}
  // what you're doing now. Crosses off the last one
  // tag: what's there, in a word or two. how: what to do about it, or a function that says. r: how close you have to stop
  goal(text,at,{tag,how='',r=0}={}){this.fx++;const g=this.goals.at(-1);if(g)g.done=true;if(text)this.goals.push({text,at});App.goal=at?{x:at.x,z:at.z}:null;this.T?.point?.(at);this.now_=text||'';this.tag=tag??(at?this.placeOf(at):'');this.how=how;this.r_=r;if(text&&this.goals.length>1)Sound.play('note',{rate:1.12,vol:.35,bus:'ui'});return g}
  // drive there. r: how close counts. stop: has to be parked
  *drive(at,text,{r=11,stop=1,tag,how}={}){this.goal(text,at,{tag,how,r:stop?r:0});yield()=>this.far(at)<r&&(!stop||this.still)}
  // something to do with your hands, once you're there
  *task(name,mins,{at,r=13,icon='wrench',need=[],text,say,sound,tag,how,short,pipe}={}){let done=false;const t={name,mins,icon,need,say,sound,short,pipe,main:1,near:()=>!at||this.far(at)<r,go:()=>{if(pipe)this.drain(pipe);done=true}};this.tasks.push(t);if(text)this.goal(text,at,{tag,how,r});yield()=>done;this.tasks=this.tasks.filter(q=>q!==t)}
  // it's dug out, and the water goes through (dig.js). Coming back to a job, it did that a while ago
  drain(h){Drain.of(this.W,h)?.open(!!this.re||!!App.fast)}
  when(when,go){this.fx++;this.watch.push({when,go,id:++this.ids})}
  // something that carries on by itself while the job goes on
  // own: it's from the dev screen and not part of the story, so nobody writes it down
  spawn(it,own){this.fx++;this.side??=[];this.side.push({it,wait:null,id:own?-1:++this.ids})}
  *weather(mood,secs=9){this.hour=mood;yield*App.shift(mood,secs);this.sim.amb=this.warmth()}
  // how warm it is out, in Celsius
  warmth(){const L=this.T.L,dry=this.def.ch===2||this.def.dry;return this.def.amb??(dry?{rain:15,fog:14,smoke:29}[L.sky]??(L.hour==='night'?17:33):{rain:8,fog:4,snow:-4,deep:-9,mud:7,smoke:24}[L.sky]??(L.hour==='night'?2:16))}
  // the creek comes up: metres, over this many seconds
  *flood(m,secs){const a=this.W.rise,t0=this.run.time;yield()=>{const k=clamp((this.run.time-t0)/secs,0,1);this.W.rise=a+(m-a)*k*k*(3-2*k);return k>=1}}

  /* ---------- things that happen to the road ---------- */
  // the hillside goes, right in front of you. keep: it's still gone next time you come to this sheet
  *slide(r,s,{b=10,a=3.2,keep}={}){const p=this.W.on_(r,s);Sound.play('slide',{vol:1});App.quake=1;this.T.dust(p.x,p.y,p.z,13,46);const h=this.W.harm(r,{t:'scar',s,b,a,shut:1,known:1,seed:1});this.T.bareTrees(t=>Math.hypot(t.x-p.x,t.z-p.z)<b+7,p.x,p.z,b+8);this.T.redo(p.x,p.z,b+15);if(keep)Career.scar?.(this.sheet,{road:r.id,t:'scar',s,b,a});
    yield()=>{if(Math.random()<.35)this.T.dust(p.x,p.y,p.z,11,5);App.quake=Math.max(App.quake,.35);return!this.T.jobs?.length};App.quake=.7;yield 1.6;return h}
  blockSlide(r,s,b=9){const p=this.W.on_(r,s),h=this.W.harm(r,{t:'scar',s,b,a:3,shut:1});this.T.bareTrees(t=>Math.hypot(t.x-p.x,t.z-p.z)<b+6,p.x,p.z,b+7);this.T.redo(p.x,p.z,b+14);return h}
  treeDown(r,s,{fat=.25,k=0,quiet}={}){const p=this.W.on_(r,s);if(r.hits.some(h=>Math.abs(h.s-s)<9&&h.t==='bridge'))return null;const h=this.W.fell(r,s,{fat,k,long:9+6*this.rng(),off:(this.rng()-.5)*2.6});this.T.layTree(h.log);if(quiet||this.re)this.T.redo(p.x,p.z,7);else{Sound.play('treefall',{vol:.9,pan:this.pan_(p)});this.T.topple(h.log,2.16,()=>{this.T.dust(p.x,p.y,p.z,6,16);App.quake=Math.max(App.quake||0,clamp(1-this.far(p)/70,.1,.5))});this.T.redo(p.x,p.z,8)}return h}
  // which ear it's in
  pan_(p){const R=this.sim.ch.R,dx=p.x-this.x[0],dz=p.z-this.x[2],d=Math.hypot(dx,dz)||1;return clamp(-(dx*R[8]-dz*R[2])/d,-1,1)*.7}
  // a culvert plugs, the creek goes over the top and takes the road with it
  // far: and it's cut the creek down on both sides of the road, too deep to just drive around the hole
  blowout(h,far){if(far&&h.c)this.T.gouge(h.x,h.z,far);const r=this.W.roads[h.r],deep=clamp((h.h-(h.y??h.h-1.2))*.92,.85,1.55),g=this.W.harm(r,{t:'gully',s:h.s,a:deep,b:1.75+.35*(h.w||.3),k:0});this.T.redo(h.x,h.z,10);return g}
  sign(h,text){this.T.board(h.x-h.ux*(h.l+5)+h.uz*4.2,h.z-h.uz*(h.l+5)-h.ux*4.2,Math.atan2(h.ux,h.uz),text)}
  // the line Walt cut: notches on the trees along it, and a brass cap somewhere with a view
  oldLine(r,cap){const p={pts:r.pts,len:r.len,road:r};p.top=r.pts.reduce((a,b)=>Math.hypot(b.x-cap[0],b.z-cap[1])<Math.hypot(a.x-cap[0],a.z-cap[1])?b:a);this.T.bareTrees(t=>{const d=Math.hypot(t.x-p.top.x,t.z-p.top.z);return d<34+16*((t.tone*7)%1)},p.top.x,p.top.z,52);this.T.blaze(p);this.T.cap(p.top.x,p.top.z);return p}
  // June finds it on the back of the sheet, so now it's on yours, in pencil
  showLine(r){r.faint=0;this.T.paper.pencil=r.pts.filter((q,i)=>i%4===0||i===r.pts.length-1).map((q,i)=>[q.x+3*Math.sin(i*1.7),q.z+3*Math.cos(i*2.3)]);this.T.paper.all()}
  // the load changed: put the same rig back down in the same spot, weighing what it weighs now
  repack(){this.fx++;if(this.re){this.sim.P=this.load(Shop.o).P;return}const at=[this.wheel,this.holed].map(w=>this.sim.wheels.indexOf(w));App.reload(this.load(Shop.o));this.sim=App.sim;['wheel','holed'].forEach((k,i)=>{if(at[i]>=0)this[k]=this.sim.wheels[at[i]]})}
  trouble(k,o={}){// nothing to puncture on tracks, so something else goes
    if((k==='tire'||k==='puncture')&&this.sim.wheels.every(w=>w.ax.a.wheel.belt)||k==='driveshaft'&&this.sim.P.lanes&&!this.sim.P.rear)k='leak';const T=TROUBLE[k];if(this.bad.some(b=>b.k===k))return;this.fx++;for(const w of T.ways)w.done=false;const b={k,T,name:T.name};this.bad.push(b);T.hit(this,o);if(!o.quiet){App.warn(T.name+'.');Sound.play(T.sound||'snap',{vol:.7})}this.run.broke.push(T.name.toLowerCase());return b}
  // you hit something hard enough to matter. What breaks is whatever was behind it
  bang(e){if(!this.on||this.run.time-this.t0<20||this.bad.length>1)return;const p=e.part,n=this.fx,s=this.rng.s,r=this.rng();const on=k=>Shop.o.body.parts.includes(k);if(['front bumper','nose'].includes(p)&&e.d>.05&&this.sim.P.fans<2&&r<(.08+e.d*1.9)*(on('grille guard')?.2:1)){this.trouble('radiator');this.say('dell','Something go through your radiator? Stop and look at it before all your coolant’s on the ground.')}else if(['bed corner','rear bumper','tail'].includes(p)&&e.d>.07&&!on('skid plate')&&r<.2){this.trouble('leak');this.say('dell','You hit pretty close to the fuel line. If you smell gas, stop.')}if(this.fx!==n&&!this.re)this.keep('b',0,s,[p,+e.d.toFixed(3)])}
  // how far along a road you are, if you're on it
  along(r){const q=this.W.roadHere(this.x[0],this.x[2]);return q&&q[4]===r&&q[0]<ROADS[r.kind].w+4?q[1]:null}

  /* ---------- get out and do something ----------
     Anything that changes the job or the road carries a key, so it can be done again by name when you come back to a job (keep.js) */
  mend_(b,w){for(const k of w.need||[])this.use(k);if(w.once)w.done=true;if(w.go(this)){this.bad=this.bad.filter(x=>x!==b);this.fixed=(this.fixed||0)+1}}
  /* moving dirt or a log with the truck sitting right there. All that digging took a while, so by the time you're back in it's already come up or gone down with the ground (happen.js) and quit rocking */
  dirt(f){const W=this.W;if(this.re||!W.heave)return f();W.heave(f,true);const e=W.slack;if(e){this.sim.sit(e.secs+.5);if(this.sim.cart)this.sim.cart.events.length=0}}
  ramp(h){this.dirt(()=>this.ramp_(h))}
  knock(h){this.dirt(()=>this.knock_(h))}
  cut(h){this.dirt(()=>this.T.cutTree(h))}
  ramp_(h){h.dug=(h.dug||0)+1;h.a*=.62;h.b*=1.3;const W=this.W;W.reach_?.(W.roads[h.r]);W.ruts.wipe(h.x,h.z,h.b+3);this.T.redo(h.x,h.z,9,true)}
  knock_(h){h.dug=(h.dug||0)+1;h.a*=.4;this.W.ruts.wipe(h.x,h.z,h.b+3);this.T.redo(h.x,h.z,9,true)}
  options(){const o=[],S=this.sim,W=this.W,R=S.ch.R,lack=n=>(n||[]).filter(k=>!this.has(k));
    for(const t of this.tasks)if(t.near())o.push(t);
    for(const b of this.bad)for(const w of b.T.ways){if(w.done||w.if&&!w.if(this))continue;o.push({name:w.name,sub:b.name,icon:b.T.icon,need:w.need,mins:typeof w.mins==='function'?w.mins(this):w.mins,key:['b',b.k,b.T.ways.indexOf(w)],go:()=>this.mend_(b,w)})}
    for(const b of BROKE(this))o.push({...b,go:()=>{for(const k of b.need||[])this.use(k);b.go()}});
    if(W.big)for(const r of W.roads)for(const h of r.hits){const d=Math.hypot(h.x-this.x[0],h.z-this.x[2]);if(d>13)continue;
      if(h.t==='log'){const l=h.log||W.logs.find(l=>l.road===r.id&&Math.hypot(l.x-h.x,l.z-h.z)<3);if(!l)continue;h.log=l;const fat=l.r>.19;o.push({name:'Saw the tree off the road',icon:'saw',need:[this.has('saw')||!this.has('bow')?'saw':'bow'],mins:this.has('saw')?(fat?6:3):(fat?48:16),sound:'saw',key:['cut',r.id,h.s],go:()=>this.cut(h)});if(fat&&S.P.winch>0)o.push({name:'Winch it out of the way',icon:'hook',need:['strap'],mins:14,sound:'winch',key:['cut',r.id,h.s],go:()=>this.cut(h)});else if(!fat)o.push({name:'Drag it off with the strap',icon:'hook',need:['strap'],mins:26,sound:'winch',key:['cut',r.id,h.s],go:()=>this.cut(h)})}
      if(h.t==='gully'&&(h.dug||0)<3&&!(h.a<.28))o.push({name:h.dug?'Ramp it some more':'Ramp the edges of the washout',icon:'shovel',need:['shovel'],mins:18,sound:'dig',key:['ramp',r.id,h.s],go:()=>this.ramp(h)});
      if(h.t==='berm'&&(h.dug||0)<2)o.push({name:'Knock the berm down',icon:'shovel',need:['shovel'],mins:12,sound:'dig',key:['berm',r.id,h.s],go:()=>this.knock(h)})}
    if(this.has('boards')){const down=W.planks?.length;if(!down&&(S.wheels.some(w=>w.surf===MUD||spinning(w,.4))||this.dug))o.push({name:'Lay the boards under the tires',icon:'boards',need:['boards'],mins:6,sound:'dig',go:()=>this.T.layBoards(S)});if(down)o.push({name:'Pick the boards up',icon:'boards',mins:4,go:()=>this.T.liftBoards()})}
    if((!W.planks?.length)&&this.has('jack')&&(S.wheels.some(w=>spinning(w,.4)||w.surf===MUD)||this.dug))o.push({name:'Jack it up and stack rocks under the tires',icon:'boards',need:['jack'],mins:24,sound:'dig',go:()=>this.T.layBoards(S,'#8d8a80',true)});
    if(S.winch.on&&!S.winch.dbl&&this.has('snatch'))o.push({name:'Run the line double',sub:'Twice the pull, half the speed',icon:'hook',need:['snatch'],mins:6,sound:'winch',go:()=>{S.winch.dbl=true;App.toastG('Line’s doubled. Take it slow, it will.')}});
    if(this.has('chains')&&S.aired)o.push(S.chains?{name:'Take the chains off',icon:'tire',mins:9,go:()=>{S.chains=false;S.setPsi(S.psi)}}:{name:'Put the chains on',sub:'For mud, snow and ice. Keep it under 25',icon:'tire',need:['chains'],mins:18,go:()=>{S.chains=true;S.setPsi(S.psi)}});
    if(!S.aired);else if(this.has('air'))o.push(S.psi<18?{name:'Air up for the road',icon:'gauge',need:['air'],mins:12,sound:'air',go:()=>App.act.air(28-S.psi,true)}:{name:'Air down for grip',icon:'gauge',mins:5,sound:'hiss',go:()=>App.act.air(12-S.psi,true)});else if(S.psi>14)o.push({name:'Air down for grip',sub:'No compressor, so it stays down',icon:'gauge',mins:5,sound:'hiss',go:()=>App.act.air(12-S.psi,true)});
    if(S.temp>104)o.push({name:'Shut it off and let it cool',icon:'temp',mins:12,go:()=>{S.temp=Math.max(S.amb+45,S.temp-34);S.boil=false}});
    if(W.big&&this.has('drone')&&(this.flown||0)<2)o.push({name:'Send up the drone',sub:this.flown?'Last battery':'Two batteries',icon:'drone',mins:3,go:()=>{this.flown=(this.flown||0)+1;App.fly()}});
    if(W.big)o.push({name:'Walk ahead',sub:'See it before you drive it',icon:'boot',go:()=>App.walk(true),now:1});
    if(W.big&&App.goal&&!this.noradio)o.push({name:'Ask June for another way',icon:'radio',mins:2,key:['ask'],go:()=>this.ask()});
    if((this.has('bedroll')||Camp.warm(this))&&this.sleep)o.push({name:this.sleep.name,icon:'moon',need:Camp.warm(this)?[]:['bedroll'],mins:this.sleep.mins,key:['sleep'],go:()=>this.sleep.go()});
    {const wet=App.D.swamped;if(wet||W.big&&(App.D.rolled>1.5||this.offRoad>3))o.push(S.P.winch>0?{name:wet?'Winch it out of the water':'Winch it back up to the road',icon:'hook',mins:20,last:.5,sound:'winch',go:()=>App.act.recover(true)}:{name:wet?'Get pulled out of the water':'Get pulled back up to the road',sub:'June finds somebody with a winch',icon:'hook',mins:40,last:.5,sound:'winch',go:()=>App.act.recover(true)})}
    if(this.bad.length||S.dead||S.all.wheels.some(w=>w.broke||w.flat)||S.all.axles.some(a=>a.strip||a.cut)||S.units.some(u=>u.lost)||App.D.rolled>1.5||this.run.rescue>1)o.push({name:'Call Dell for a tow',sub:'He’ll come get you, and that’s the job over',icon:'radio',mins:90,last:1,go:()=>{this.towed=1;this.fail('He brought the wrecker and didn’t say much.')}});
    for(const q of o){q.lack=lack(q.need);if(q.lack.length)q.off=1}return o.sort((a,b)=>(a.last||0)-(b.last||0)||(b.main||0)-(a.main||0)||(a.off||0)-(b.off||0))}
  // a road the old sheet shows, even though it's been closed for years
  sheet86(p){const w=p&&this.W.way(this.W.start,p);if(w)this.T.paper?.print(w.legs.filter(g=>g.r.kind==='old').map(g=>g.r))}
  // June looks at the old sheets and marks a way that isn't blocked by anything you've found
  ask(soft){const W=this.W,P=this.T.paper,w=W.way({x:this.x[0],z:this.x[2]},App.goal,{no:h=>h.known});if(!w){this.say('june','I don’t have another way. Every road I’ve got goes through where you just were.');return}for(const g of w.legs)for(let i=Math.min(g.a,g.b);i<=Math.max(g.a,g.b);i++)if(!P.inked[g.r.k0+i])P.spied[g.r.k0+i]=1;P.all();P.dirty=true;if(soft)return;const odd=w.legs.filter(g=>Math.abs(g.a-g.b)>6&&!P.inked[g.r.k0+Math.round((g.a+g.b)/2)]),k=odd[0]?.r;
    this.say('june',k?{jeep:'There’s a jeep trail. It’s steep. I marked it on your map.',old:'There’s an old road. It’s been closed since before I was born. I marked it on your map.'}[k.kind]||'There’s another road that’ll get you there. I marked it on your map.':'You’re already on the best road there is. Stay on it.')}
  // turn and look at something, for as long as nobody's touching the camera
  gaze(x,z,secs=5){this.look_={x,z,t:secs}}
  // hands busy: the clock runs, then it's done
  async do_(o){if(this.busy)return;$('out').hidden=true;this.hand_=null;if(o.now){o.go();return}this.busy=o;const B=$('work'),mins=o.mins||1,pit=o.pipe&&!App.fast&&Drain.of(this.W,o.pipe),show=pit?.built&&pit,secs=show?6.2:clamp(1.1+mins*.055,1.4,4.2),bars=Array.from({length:14},()=>el('i'));B.replaceChildren(el('b',{textContent:o.name}),el('div',{class:'bars'},bars),el('span',{class:'num',textContent:hm(this.now)}));B.hidden=false;const t0=performance.now(),from=this.now;
    const noise={saw:()=>beat?null:Sound.play((o.need||[]).includes('bow')?'bowsaw':'chainsaw',{vol:.6}),dig:()=>Sound.play('dig'+(1+Math.floor(Math.random()*3)),{vol:.8,rate:.92+Math.random()*.16}),winch:()=>beat?Sound.play('winch',{vol:.5}):Sound.play('hook',{vol:.4}),crate:()=>Sound.play('crate',{vol:.8,rate:.9+Math.random()*.2}),chain:()=>Sound.play('chain',{vol:.7}),air:()=>Sound.play('compressor',{vol:.35,len:.5}),hiss:()=>Sound.play('hiss',{vol:.3,len:.4}),hose:()=>beat?null:Sound.play('hose',{vol:.6}),groan:()=>beat?Sound.play('ratchet',{vol:.4}):Sound.play('groan',{vol:.5,rate:1.25})}[o.sound||{crate:'crate',drumi:'crate'}[o.icon]]||(()=>Sound.play('ratchet',{vol:.5,rate:.95+Math.random()*.15}));let beat=0;if(show)show.watch();else noise();
    await new Promise(done=>{const f=()=>{const k=Math.min(1,(performance.now()-t0)/1e3/secs);bars.forEach((b,i)=>b.classList.toggle('on',i<k*14));B.lastChild.textContent=hm(from+k*mins);if(show)show.dig(k);else if(k>beat+.24){beat=k;noise()}k<1&&this.on?App.fast?done():requestAnimationFrame(f):done()};f()});
    if(!this.on||this.over){show?.look();B.hidden=true;this.busy=null;return}{const i=this.tasks.indexOf(o);this.keep('o',0,undefined,[o.key||(i>=0?['t',i,o.name]:0),mins])}this.run.time+=mins*60;this.spent+=mins;this.T.fire?.age(mins);B.hidden=true;this.busy=null;if(!this.on)return;o.go();Sound.tap('ok');App.act.menuSync?.();this.look();Hands.sync()}
  out(on=$('out').hidden){const V=$('out');if(!on||this.busy){V.hidden=true;Hands.sync();return}const l=this.options();V.replaceChildren(el('div',{class:'ln top'},el('h2',{textContent:'What now'}),el('button',{textContent:'Get back in',on:{click:()=>this.out(false)}})),...l.map(o=>{const b=el('button',{class:'opt'+(o.main?' main':''),disabled:!!o.off,on:{click:()=>this.do_(o)}},Hands.svg(o.icon),el('span',{},el('b',{textContent:o.name}),el('small',{textContent:o.off?`You didn’t bring ${o.lack.map(k=>k==='tools'?'any tools':(/^[aeiou]/i.test(GEAR[k].name)?'an ':/s$|^Water|^Fuel/.test(GEAR[k].name)?'':'a ')+GEAR[k].name.toLowerCase()).join(' or ')}.`:o.sub||o.say||''})),o.mins?el('i',{class:'num',textContent:o.mins+' min'}):null);return b}));V.hidden=false;Hands.sync()}

  // the job on the pause screen. What's next goes above the buttons, what's done and what everybody said go under them
  sheetUi(){const g=this.goals.filter(q=>q.text),l=this.said.slice(-7),now=g.length&&!g.at(-1).done?g.pop():null,li=q=>el('li',{class:q.done?'was':''},el('span',{class:'lamp'+(q.done?' ok':' on')}),el('span',{},el('b',{textContent:q.text}),!q.done&&this.hint_?el('small',{textContent:this.hint_}):null));return[now&&el('ul',{class:'goals'},li(now))].filter(Boolean)}
  behind(){const g=this.goals.filter(q=>q.text&&q.done).slice(-4),l=this.said.slice(-7);return[g.length?el('ul',{class:'goals'},g.map(q=>el('li',{class:'was'},el('span',{class:'lamp ok'}),el('span',{},el('b',{textContent:q.text}))))):null,l.length?el('div',{class:'said'},l.map(q=>el('div',{},el('b',{textContent:PEOPLE[q.who]?.name?.split(' ')[0]||'You'}),el('span',{textContent:q.text})))):null].filter(Boolean)}

  /* ---------- how it ends ---------- */
  pay(name,usd){this.fx++;this.bill.push([name,Math.round(usd)])}
  // done with somebody still in the back, or a calf: how was the ride?
  done(){if(this.over)return;if(this.soft?.fine)this.settle('Rough ride down','Easy ride down');this.goal('');const paper=this.T.paper,map=paper?Math.max(0,paper.ink-this.mapped0):0;this.over={ok:true,time:Math.round((this.run.time-this.t0)/60),mapped:map,broke:[...new Set(this.run.broke)],dents:this.run.dents||0};Career.finish(this)}
  fail(why){if(this.over)return;this.lines.length=0;Voice.stop();if(this.line)this.hush();this.over={ok:false,why,time:Math.round((this.run.time-this.t0)/60),mapped:0,broke:[...new Set(this.run.broke)]};Career.finish(this)}
  // how far off the edge of the closest road you are
  get offRoad(){const q=this.W.roadHere(this.x[0],this.x[2]);if(q)return this.W.decks.some(d=>{const a=this.x[0]-d.x,b=this.x[2]-d.z,t=a*d.ux+b*d.uz;return Math.abs(t)<d.l&&this.x[1]<d.y+d.g*t-.4&&Math.abs(a*d.uz-b*d.ux)<d.w+8})?9:q[0]-ROADS[q[4].kind].w;return 9}
  // is there something here worth getting out for?
  get handy(){const S=this.sim;if(!S)return false;return !!App.D.swamped||this.tasks.some(t=>t.near())||this.bad.length>0||!!S.dead||S.units.some(u=>u.bent&&!u.trued||u.blown>.5)||S.temp>108||S.all.wheels.some(w=>w.broke||w.flat)||S.all.axles.some(a=>a.strip&&!a.free||a.cut==='shaft'||SAGGED(a)&&this.has('welder'))||S.units.some(u=>u.warm>1||u.lost?.c&&!u.taken)||BOWED(S)&&(S.P.winch>0||this.has('welder'))||App.light?.()===0&&!this.torch&&this.has('lamp')||!!this.W.big&&this.W.roads.some(r=>r.hits.some(h=>(h.t==='log'||(h.t==='gully'||h.t==='berm')&&!(h.dug>0)&&h.a>.3)&&Math.hypot(h.x-this.x[0],h.z-this.x[2])<11))}
  stop(){this.on=false;Voice.stop();this.meter=null;App.gauge?.();this.lines.length=0;this.line=null;document.documentElement.style.setProperty('--rh','0px');App.goal=null;for(const k of['radio','out','work'])$(k).hidden=true;App.lamps?.(1,0)}
}
