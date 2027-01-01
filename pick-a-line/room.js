/* The engine room. The motor comes out and goes on a stand, cut open so you can see in, and you pick what it's made of. Every choice says what it would do before you make it
   (guess.js), and a second after you stop touching things the real simulator pulls it on the dyno (sim/). What it makes there is what it makes in the truck. */
"use strict";

/* ---------- the dyno ----------
   One simulator, on a thread of its own. A pull is always more urgent than a recording, so it pushes one aside, and the recording starts over when the pull's done */
const Dyno={w:null,id:0,off:false,now:null,later:[],waking:false,
  boot(){if(this.w||this.off)return!!this.w;try{const w=this.w=new Worker('sim/bench.js',{type:'module'});w.addEventListener('message',e=>this.hear(e.data));w.addEventListener('error',e=>{e.preventDefault?.();this.quit('error')})}catch{this.quit('none')}return!!this.w},
  // no simulator here, or it fell over. The guesses still work, so nothing else has to stop
  quit(why){this.off=true;this.waking=false;this.w?.terminate();this.w=null;const l=[this.now,...this.later].filter(Boolean);this.now=null;this.later=[];for(const j of l)j.err?.(why);clearTimeout(this.slow)},
  hear(m){if(m.waking||m.awake){this.waking=!!m.waking;clearTimeout(this.slow);if(m.waking)this.slow=setTimeout(()=>this.quit('slow'),90000);Room.draw();return}const j=this.now;if(!j||m.id!==j.id)return;
    if(m.err){this.now=null;/fetch|import|load|wasm|network/i.test(m.err)&&!this.up?this.quit(m.err):j.err?.(m.err);this.go();return}this.up=true;
    if(m.at!==undefined&&m.rpm){j.curve.push([m.rpm,m.torque,m.boost||0]);j.point?.(m,j.curve);return}if(m.pulled){this.now=null;j.done?.({curve:j.curve,peak:m.peak});this.go();return}
    if(m.took||m.mixed){j.step?.((m.took?.82*m.took/m.of:.82+.18*m.mixed/m.of));return}if(m.sound){this.now=null;j.done?.(m.sound);this.go()}},
  send(j){j.id=++this.id;this.now=j;if(j.kind==='pull')j.curve=[];this.w.postMessage({id:j.id,cmd:j.kind,spec:Forge.spec(j.d),n:j.n||12,voice:Forge.voice(j.d)})},
  pull(d,cb){if(!this.boot()){cb.err?.('off');return}if(this.now?.kind==='record')this.later.unshift(this.now);this.send({kind:'pull',d,...cb})},
  record(d,cb){if(!this.boot()){cb.err?.('off');return}this.later.push({kind:'record',d,...cb});this.go()},
  go(){if(!this.now&&this.w&&this.later.length)this.send(this.later.shift())},
  // whatever's being pulled, never mind
  drop(){if(this.now?.kind==='pull'){this.now=null;this.w?.postMessage({id:++this.id,cmd:'stop'});this.go()}}};

/* ---------- recordings of the ones you've built ----------
   Same idea as the engines that come with the game, made on your phone. They're kept, so each one only has to be recorded once */
const Takes={have:new Map(),busy:new Map(),
  async get(d){const k=Forge.key(d);let r=this.have.get(k);if(!r){r=await Vault.get('take-'+k).catch(()=>null);if(r)this.keep(k,r)}return r||null},
  keep(k,r){this.have.set(k,r);while(this.have.size>3)this.have.delete(this.have.keys().next().value)},
  make(d,step){const k=Forge.key(d);let j=this.busy.get(k);if(!j){j={steps:new Set(),at:0};j.p=new Promise((ok,no)=>Dyno.record(Forge.tidy(d),{step:q=>{j.at=q;j.steps.forEach(f=>f(q))},done:s=>{this.busy.delete(k);this.keep(k,s);Vault.put('take-'+k,s).then(()=>this.room(k)).catch(()=>{});ok(s)},err:e=>{this.busy.delete(k);no(Error(e))}}));this.busy.set(k,j)}if(step){j.steps.add(step);step(j.at)}return j.p},
  // a dozen engines' worth is plenty. The oldest goes first, and it can always be recorded again
  async room(k){const l=(Store.local('takes')||[]).filter(x=>x!==k);l.push(k);while(l.length>12)await Vault.drop('take-'+l.shift());Store.local('takes',l)}};

/* ---------- what you can choose ----------
   see: where the camera goes, [height up the engine, how wide, which way, how high]. line: one true thing about how it is now */
const inch=mm=>mm/25.4,opt=(T,k,f)=>Object.entries(T).filter(([id,v])=>!f||f(id,v)).map(([id,v])=>({id,name:v.name,say:v.say,big:v.big,set:d=>{d[k]=id}})),lay=d=>d.layout+d.cyl;
const BAY=[
  {id:'block',name:'Block',see:[0,.9,.62,.09],line:d=>`${n0(Forge.cubes(d))} cubic inches, ${Forge.litres(d).toFixed(1)} liters`,
    sets:d=>[{name:'Layout',now:lay(d),of:LAYOUTS.map(l=>({id:l.id,name:l.name,say:l.say,set:q=>{const L=Forge.litres(q);q.layout=l.layout;q.cyl=l.cyl;q.dual=l.layout!=='I'&&l.cyl>5;// keep each cylinder about the size a real one would be
        const k=Math.cbrt(clamp(L/Forge.litres(q),.5,2)),b=q.bore*k;q.bore=clamp(b,68,112);q.stroke=clamp(q.stroke*k,58,125)}}))},
      ...(lay(d)==='V8'?[{name:'Crank',small:1,now:d.plane,of:[{id:'cross',name:'Cross-plane',say:'The V8 sound. Smooth.',set:q=>{q.plane='cross'}},{id:'flat',name:'Flat-plane',say:'Two fours sharing a crank. Screams, and shakes.',set:q=>{q.plane='flat'}}]}]:[]),
      {name:'Made of',now:d.block,of:opt(BLOCKS,'block')},{name:'Paint',dots:1,now:d.coat||'paint',of:Object.entries(ENAMEL).map(([k,[c,n]])=>({id:k,color:c,name:n,set:q=>{q.coat=k}}))}],
    dials:d=>[{name:'Bore',a:60,b:132,st:.5,get:q=>q.bore,set:(q,v)=>q.bore=v,f:v=>inch(v).toFixed(2)+' in'},{name:'Stroke',a:50,b:140,st:.5,get:q=>q.stroke,set:(q,v)=>q.stroke=v,f:v=>inch(v).toFixed(2)+' in'}]},
  {id:'inside',name:'Inside',see:[-.10,.66,.2,.05],line:(d,R)=>{const s=Forge.strain(d,R.peak),p=s.find(q=>q.what==='the pistons'&&q.why==='pressure');return s[0]===p?`${GUTS[d.guts].name} crank, rods and pistons`:`${n0(R.peak)} psi on every piston, good for ${n0(R.peak/p.k)}`},
    sets:()=>[{name:'Crank, rods and pistons',of:opt(GUTS,'guts'),key:'guts'}],
    dials:d=>[{name:'Compression',a:d.fuel==='diesel'?14:d.head==='flat'?5.5:6.5,b:d.fuel==='diesel'?24:d.head==='flat'?7.4:14.5,st:.1,get:q=>q.cr,set:(q,v)=>q.cr=v,f:v=>v.toFixed(1)+' to 1'}],
    note:d=>{if(d.fuel==='diesel')return'';const m=Forge.spare(d);return m<0?`That’s more squeeze than ${FUELS[d.fuel].name.toLowerCase()} can take. The spark has to come out to stop it knocking, which costs ${Math.round(Forge.pulled(d)*100)} percent.`:m>1.4?`${FUELS[d.fuel].name} could take a good bit more squeeze than this.`:`About right for ${FUELS[d.fuel].name.toLowerCase()}.`}},
  {id:'top',name:'Top end',see:[.2,.66,.45,.5],line:d=>`Each intake port flows ${n0(Forge.spec(d).cfm)} cfm`,
    sets:d=>[{name:d.fuel==='diesel'?'Head':'Heads',now:d.head,of:opt(d.fuel==='diesel'?POTS:HEADS,'head').map(o=>({...o,set:q=>{q.head=o.id;const h=d.fuel==='diesel'?POTS[o.id]:HEADS[o.id];if(d.fuel==='diesel')q.cr=h.cr;else if(o.id==='flat')q.cr=Math.min(q.cr,7);const m=Forge.floats(Forge.tidy(q));q.red=clamp(q.red,m*.78,m*.97)}}))},{name:'Intake',small:1,now:d.intake,of:opt(INTAKES,'intake')}],
    dials:d=>[{name:'Cam',a:174,b:d.fuel==='diesel'?200:250,st:2,get:q=>q.cam,set:(q,v)=>q.cam=v,f:v=>`${v}°, ${v<192?'all grunt':v<208?'mild':v<222?'warm':v<236?'hot':'barely idles'}`}]},
  {id:'fuel',name:'Fuel',see:[.24,.68,.55,.42],line:d=>d.fuel==='diesel'?'A pump, a line to every cylinder, no spark':Forge.squirts(d)?`Injectors good for about ${n0(Forge.fed(d,[[5252,1]]).most)} hp`:`${FEEDS[d.feed].cfm} cfm, and it floods past about ${FEEDS[d.feed].tilt}°`,
    sets:d=>[{name:'What it burns',now:d.fuel,of:Object.entries(FUELS).map(([id,v])=>({id,name:v.name,big:v.big,say:v.say,set:q=>{const was=q.fuel==='diesel';q.fuel=id;if(id==='diesel'&&!was)Object.assign(q,{head:'di',cr:17.5,air:'turbo',psi:14,size:.45,cam:182,red:3000,pump:.8});if(id!=='diesel'&&was)Object.assign(q,{head:'push',cr:9,air:'none',feed:'four',cam:202,red:5000})}}))},
      ...(d.fuel==='diesel'?[]:[{name:'How it gets in',now:d.feed,of:opt(FEEDS,'feed').map(o=>({...o,big:['one','two','four'].includes(o.id)?FEEDS[o.id].cfm+' cfm':''}))},...(Forge.squirts(d)?[{name:'Injectors and pump',small:1,now:String(d.jets||0),of:Object.entries(SQUIRTS).map(([id,v])=>({id,name:v.name,big:`${n0(v.k*Forge.litres(d)*(d.fuel==='e85'?.72:1))} hp`,set:q=>{q.jets=+id}}))}]:[])])],
    dials:d=>d.fuel==='diesel'?[{name:'Pump',a:.4,b:1.2,st:.02,get:q=>q.pump,set:(q,v)=>q.pump=v,f:v=>`${Math.round(v*100)}%, ${v<.7?'clean':v<.95?'a little haze':'rolling coal'}`}]:[]},
  {id:'air',name:'Boost',see:[.06,.95,-.72,.24],line:(d,R)=>{const A=AIRS_[d.air];if(!A.kind)return'Breathing on its own';const c=R.curve,m=Math.max(...c.map(p=>p[2]||0)),i=c.findIndex(p=>(p[2]||0)>m*.8);return m<1?'Not making any boost to speak of':`${n0(m)} psi${A.kind==='centrifugal'?', and most of it up top':`, most of it by ${n0(Math.round(c[Math.max(0,i)][0]/100)*100)}`}`},
    sets:d=>[{name:'How it breathes',now:d.air,of:opt(AIRS_,'air',id=>d.fuel!=='diesel'||['none','turbo','twin','roots'].includes(id)).map(o=>({...o,set:q=>{const was=q.air;q.air=o.id;if(was==='none'&&o.id!=='none'){q.psi=q.fuel==='diesel'?14:7;if(q.fuel!=='diesel')q.cr=Math.min(q.cr,8.6)}}}))},...(d.air==='none'?[]:[{name:'Intercooler',small:1,now:String(d.cooler),of:opt(COOLERS,'cooler').map(o=>({...o,set:q=>{q.cooler=+o.id}}))}])],
    dials:d=>d.air==='none'?[]:[{name:'Boost',a:2,b:{roots:16,screw:20,centri:22}[d.air]||(d.fuel==='diesel'?45:30),st:.5,get:q=>q.psi,set:(q,v)=>q.psi=v,f:v=>v.toFixed(1)+' psi'},{name:AIRS_[d.air].kind==='turbo'?'Turbo size':'Blower size',a:0,b:1,st:.05,get:q=>q.size,set:(q,v)=>q.size=v,f:v=>v<.2?'Tiny':v<.4?'Small':v<.6?'Middling':v<.8?'Big':'Huge'}],
    note:d=>{if(AIRS_[d.air].kind!=='turbo')return'';const s=Forge.lag(d);return`It takes about ${n1(s)} second${n1(s)==='1'?'':'s'} to come up when you get on it. ${s<.7?'You’d hardly notice.':s<1.1?'Enough to notice.':'Plan ahead.'}`}},
  {id:'pipes',name:'Exhaust',see:[-.04,.98,-1.0,.06],line:d=>`${d.dual?'Two':'One'} ${n1(d.pipe)} inch pipe${d.dual?'s':''}`,
    sets:d=>[{name:'Off the heads',now:d.header,of:opt(HEADERS,'header',id=>id!=='uneven'||d.layout!=='I'||d.cyl>3)},{name:'Muffler',now:d.muffler,of:opt(PIPES,'muffler')},...(d.layout==='I'?[]:[{name:'Pipes',small:1,now:d.dual?'y':'n',of:[{id:'n',name:'Into one',set:q=>{q.dual=false}},{id:'y',name:'One each side',set:q=>{q.dual=true}}]}])],
    dials:()=>[{name:'Pipe',a:1.25,b:5,st:.25,get:q=>q.pipe,set:(q,v)=>q.pipe=v,f:v=>v.toFixed(2)+' in'}]},
  {id:'tune',name:'Tune',see:[0,.9,.62,.09],line:d=>`It won’t rev itself past ${n0(d.red)}`,sets:()=>[],
    dials:d=>{const h=Forge.head(d);return[{name:'Redline',a:Math.round(h.rev*.5/50)*50,b:Math.round(Forge.floats(d)*1.12/50)*50,st:50,get:q=>q.red,set:(q,v)=>q.red=v,f:v=>n0(v)+' rpm'},...(d.fuel==='diesel'?[]:[{name:'Spark',a:-12,b:12,st:1,get:q=>q.advance,set:(q,v)=>q.advance=v,f:v=>v===0?'Where it wants it':`${Math.abs(v)}° ${v>0?'early':'late'}`}]),{name:'Idle',a:450,b:1200,st:10,get:q=>q.idle,set:(q,v)=>q.idle=v,f:v=>n0(v)+' rpm'}]},note:d=>{const l=Forge.limits({design:d,redline:d.red});return`Past ${n0(Math.round(l.valves/50)*50)} the valves start hitting the pistons, and at ${n0(Math.round(l.rods/50)*50)} it throws a rod. The limiter keeps it off both, unless the wheels are what’s turning it.`},named:1}];
const CHOKES={heads:'The heads are flowing all they can',carb:'The carb’s too small for it',throttle:'The throttle body’s too small for it',exhaust:'It can’t get its exhaust out',knock:'It’s knocking, so the spark’s pulled back',fuel:'It runs out of fuel'};

/* ---------- what gives out first ----------
   The same three things on every bench: a line under the numbers, a tag on the part and a light on it. Each room's tell() says what it is and how bad:
   lvl 0 it holds, 1 it's close, 2 it doesn't. k: how much of what it takes it's getting, or nothing if there's no such number. go: the page that does something about it */
const Weak={v:null,q:false,new:false,beat:0,at:[],box:null,was:null,
  pct:k=>k>1?`${n0(Math.max(1,(k-1)*100))}% too much`:`${n0(Math.max(0,(1-k)*100))}% to spare`,
  // an engine's being pulled when it's lit. Anything else is, whenever there's a test going
  busy:r=>r===Room?!!r.fire_:!!(r.test||r.run),
  // the numbers, and then this. It can get a line taller when there's something to say, and whatever slider your thumb's on stays under it
  put(r,tiles){const box=$('bstat'),tall=box.offsetHeight;box.replaceChildren(...tiles.map(([b,l,i,cl])=>el('div',{class:cl||''},el('b',{},b,i),el('span',{textContent:l}))),...[this.line(r)].filter(Boolean));if((r.held||Bench.grip)&&tall&&box.offsetHeight!==tall)$('bbody').scrollTop+=box.offsetHeight-tall;this.tag(r)},
  // it stays put under the numbers. Press it and you're on the page that does something about it
  line(r){const s=r.tell();if(!s)return null;const l=r.pages(),i=s.lvl&&r.sec.id!==s.go?l.findIndex(q=>q.id===s.go):-1,q=l[i],hit=s.lvl>1&&r.lvl<2;r.lvl=s.lvl;
    const b=el('button',{type:'button',class:'first'+['',' near',' over'][s.lvl]+(hit?' hit':''),on:{click:()=>q&&$('bslots').children[i]?.click()}},el('b',{textContent:s.title}),el('em',{textContent:s.much||''}),s.k==null?null:el('i'),el('span',{},s.say,q?el('u',{textContent:` ${q.tab||(typeof q.name==='function'?q.name(r):q.name)} ›`}):null));b.style.setProperty('--k',clamp((s.k||0)/1.4,0,1)*100+'%');b.style.setProperty('--lim',100/1.4+'%');return b},
  // the same thing, stuck to the part it's about. Not while something's being tested, because then you're watching what really happens
  tag(r){const v=r.view,g=$('btag');if(!v)return;const s=r.tell(),q=this.q=this.busy(r),b=g.lastElementChild;this.v=v;if(!s){v.flag(null,0);g.hidden=true;return}v.flag(s.id,q&&r!==Room?0:s.lvl);this.at=v.aims(s.id);g.dataset.s=s.lvl;b.replaceChildren(s.tag[0],el('small',{textContent:s.tag[1]}));g.hidden=q||!this.at.length;this.new=true},
  // under the heading, however many lines that takes. It's a frame later because the heading isn't done yet when the numbers are
  sit(){const b=$('btag').lastElementChild;if(!this.eye){this.eye=new ResizeObserver(()=>this.new=true);for(const i of['btop','btitle','bsub'])this.eye.observe($(i))}this.new=false;b.style.top=Math.max($('btop').offsetHeight-10,...['btitle','bsub'].map(i=>Lay.box($(i)).bottom+5))+'px';this.box=[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight];this.was=null},
  // every frame. If what's on the stand got built over, it needs its light back
  keep(r,dt){const v=r.view;if(!v)return;if(v!==this.v||this.busy(r)!==this.q)this.tag(r);if(this.new)this.sit();this.beat+=dt;v.glow((this.calm??=matchMedia('(prefers-reduced-motion:reduce)').matches)?0:this.beat);this.point(v)},
  point(v){const g=$('btag'),B=this.box;if(g.hidden||!B)return;let p=null;for(const q of this.at){const r=App.glass(q[0],q[1]+v.root.position.y,q[2]);if(!p||r[0]<p[0])p=r}const w=this.was;if(!p||w&&Math.abs(w[0]-p[0])+Math.abs(w[1]-p[1])<.4)return;this.was=p;
    const x=clamp(p[0],B[0]+14,B[0]+B[2]),y=B[1]+B[3],dx=p[0]-x,dy=p[1]-y,l=Math.max(1,Math.hypot(dx,dy)-5);g.children[0].style.transform=`translate(${x.toFixed(1)}px,${y}px) rotate(${Math.atan2(dy,dx).toFixed(4)}rad) scaleX(${(l/100).toFixed(4)})`;g.children[1].style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`}};
/* what lets go first. page: where you'd go to do something about it. ok: how close it is, in its own numbers. no: what's wrong and what helps. s is one line of Forge.strain */
const psi_=s=>[n0(s.k*s.most),n0(s.most)],FIRST={
  pressure:{page:'inside',ok:s=>`${psi_(s)[0]} psi on every piston, good for ${psi_(s)[1]}.`,no:s=>`${psi_(s)[0]} psi, and ${s.what==='the block'?'it’s':'they’re'} good for ${psi_(s)[1]}. ${s.what==='the block'?'A stronger one':'Stronger ones'}, less boost or less squeeze.`},
  knock:{page:'fuel',ok:()=>'It’s knocking some, so the spark’s pulled back.',no:()=>'That’ll put a hole in one. Better fuel, less squeeze or less boost.'},
  speed:{page:'tune',ok:(s,d)=>`At ${n0(d.red)} rpm. They’re good to ${n0(d.red/s.k)}.`,no:(s,d)=>`Good to ${n0(d.red/s.k)} rpm, and you’re at ${n0(d.red)}. Lower redline, shorter stroke or better rods.`},
  revs:{page:'tune',ok:(s,d)=>`At ${n0(d.red)} rpm. They keep up to ${n0(d.red/s.k)}.`,no:(s,d)=>`They can’t keep up past ${n0(d.red/s.k)} rpm. Bring the redline down or change the heads.`},
  spin:{page:'air',ok:s=>`Turning ${n0(s.v)} rpm. It lives to ${n0(s.v/s.k)}.`,no:s=>`Turning ${n0(s.v)} rpm, and it lives to ${n0(s.v/s.k)}. A bigger one, or less boost.`}};

/* ---------- what else a choice changed ----------
   Some of them bring other things along: a turbo takes squeeze out, and a diesel's a different motor nearly all the way through. [what it's called, how to say it, when there is one] */
const ALONG=[['head','heads',(v,d)=>(d.fuel==='diesel'?POTS:HEADS)[v].name.toLowerCase()],['bore','bore',v=>inch(v).toFixed(2)],['stroke','stroke',v=>inch(v).toFixed(2)],['cr','compression',v=>v.toFixed(1)],['air','air',v=>AIRS_[v].name.toLowerCase()],['psi','boost',v=>n1(v)+' psi',d=>d.air!=='none'],
  ['feed','fuel',v=>FEEDS[v].name.toLowerCase(),d=>d.fuel!=='diesel'],['cam','cam',v=>v+'°'],['red','redline',v=>n0(v)+' rpm'],['idle','idle',v=>n0(v)+' rpm']];
const along=(a,b,id)=>ALONG.map(([k,name,f,has])=>{if(String(b[k])===String(id)||has&&!(has(a)&&has(b)))return null;const x=f(a[k],a),y=f(b[k],b);return x===y?null:/^(head|air|feed)$/.test(k)?`${name} to ${y}`:`${name} ${x.replace(/ (rpm|psi)$/,'')} to ${y}`}).filter(Boolean);

const Room={on:false,d:null,sec:BAY[0],est:null,run:null,old:null,view:null,spin:0,speed:0,key:'',

  /* ---------- in and out ---------- */
  open(){const o=Bench.o;if(this.on||o.engine.motors!=='one'||o.engine.kind!=='gas'&&o.engine.kind!=='diesel')return;this.on=true;this.sec=BAY[0];this.tab='';this.old=this.run=null;this.turned=0;document.body.classList.add('atbench');$('dyno').hidden=false;Bench.heard=null;App.stage.flex(0);Jig.walkUp(this);this.sync(true);Dyno.boot();if(!this.run)this.soon(60);this.look();Bench.render();$('bbody').scrollTop=0},
  close(){if(!this.on)return;this.on=false;clearTimeout(this.wait);Dyno.drop();this.hush();document.body.classList.remove('atbench');$('dyno').hidden=true;this.strike();const E=Shop.o.engine;if(E.design&&E.peak&&!Forge.weak(E))Takes.get(E.design).then(r=>{if(!r&&!Dyno.off)Takes.make(E.design).catch(()=>{})});Bench.put(Shop.draft||normalize(Shop.ver().build),{quiet:true,keep:true});Bench.pick('engine')},
  // the design that's in the truck right now, whatever changed it: you, undo, or typing
  sync(first){const E=Shop.o.engine,k=E.design?Forge.key(E.design)+(E.design.coat||'')+E.name:'cat:'+E.name;if(!first&&k===this.key)return;this.key=k;this.also=null;this.d=Forge.tidy(E.design||Forge.from(E));this.run=E.design&&E.peak&&!E.guess?{curve:E.curve,peak:E.peak}:null;if(first)this.off=null;if(this.run)this.learn(this.d,this.run);this.est=this.guess(this.d);this.why=undefined;this.stand()},
  now(){return this.run||this.est},
  // the guess is off by about the same amount from one change to the next, so whatever the dyno said last time corrects it this time. Not across a different head or layout, though
  sort:d=>lay(d)+d.head+(d.fuel==='diesel'),
  learn(d,r){const n=r.curve.length;if(n<8)return;const q=d.pulley?Forge.tidy({...d,pulley:0}):d,g=Guess.run(q,n),G=Forge.fed(q,g.curve).curve,C=Forge.fed(d,r.curve).curve;this.off={k:this.sort(d),t:C.map((p,i)=>clamp(p[1]/Math.max(5,G[i][1]),.6,1.7)),b:C.map((p,i)=>(p[2]||0)-(G[i][2]||0)),p:clamp(r.peak/Math.max(50,g.peak),.6,1.7)}},
  guess(d,n=12,s){const R=Guess.run(d,n,s),o=this.off;if(!o||o.k!==this.sort(d))return R;const m=o.t.length-1,at=(l,i)=>{const x=i/(n-1)*m,a=Math.min(m-1,x|0);return l[a]+(l[a+1]-l[a])*(x-a)};return{...R,peak:R.peak*o.p,curve:R.curve.map(([r,t,b],i)=>[r,t>0?t*at(o.t,i):t,b>.3?Math.max(0,b+at(o.b,i)):b])}},

  /* ---------- changing it ---------- */
  change(fn,{quick,id}={}){const d=structuredClone(this.d);fn(d);let n=Forge.tidy(d);this.also=id===undefined?null:along(this.d,n,id);
    // paint and a name don't make it a different engine. Anything else and the blower gets a fresh look at its pulley
    const same=!!this.run&&Forge.key(n)===Forge.key(this.d);if(!same&&n.pulley){delete n.pulley;n=Forge.tidy(n)}if(!quick||!this.old||!this.held)this.old=this.now();this.held=quick;this.d=n;if(!same){this.est=this.guess(n);this.run=null;this.why=undefined}const E=Forge.engine(n,this.now());this.key=Forge.key(n)+(n.coat||'')+E.name;Bench.change(b=>SWAP.made(b,E),{quick,quiet:true});if(!quick)Sound.play(['clunk1','ratchet','clunk2'][this.turned++%3],{vol:.42,rate:.95+.1*Math.random()});this.stand(quick);if(!same)this.soon(quick?800:420)},
  // once you've stopped for a moment, find out for real
  soon(ms){clearTimeout(this.wait);Dyno.drop();this.live=null;if(Dyno.off)return;this.wait=setTimeout(()=>this.pull(),ms)},
  pull(){if(!this.on||this.run)return;const d=this.d,mine=()=>this.on&&this.d===d,err=()=>{this.live=null;this.belt=false;if(this.on)Bench.render()},point=(m,c)=>{if(!mine())return;this.live=c;this.speed=Math.max(this.speed,.35+.65*m.at/m.of);this.draw()},
      all=q=>Dyno.pull(q,{point,done:r=>{this.live=null;if(!mine())return;this.run=r;this.learn(q,r);if(q!==d)this.d=q;this.settle(q,r)},err}),
      // a blower gets tried at a few speeds first, and if it isn't making the boost you asked for it gets another pulley
      fit=(q,k)=>{this.belt=k>0;Dyno.pull(q,{n:4,point,done:r=>{if(!mine())return;const p=Forge.refit(q,r);if(p&&k<3)fit(p,k+1);else{this.belt=false;all(q.pulley?q:Forge.tidy({...q,pulley:Forge.pulley(q)}))}},err})};
    this.live=[];if(Forge.blower(d)&&!d.pulley)fit(d,0);else all(d);this.draw()},
  // the real numbers go in the truck, without it counting as another change
  settle(d,r){const b=Shop.draft,k=q=>Forge.key({...q,pulley:0});if(b?.engine?.design&&k(b.engine.design)===k(d)){b.engine={...Forge.engine(d,r),motors:'one'};Shop.o=normalize(b);Bench.S=specs(Shop.o);this.key=Forge.key(d)+(d.coat||'')+Shop.o.engine.name}this.why=undefined;Bench.render();this.draw()},
  busy(){return this.on&&!this.run&&!Dyno.off&&!!Shop.draft?.engine?.design},

  /* ---------- the stand ---------- */
  stand(quick){const t=performance.now();if(quick&&t-(this.built||0)<130){clearTimeout(this.again);this.again=setTimeout(()=>this.on&&this.stand(),140);return}clearTimeout(this.again);this.built=t;const S=App.stage,was=this.view;S.group.visible=false;const v=this.view=new Cutaway(this.d);v.root.position.y=-v.ground;v.root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true});S.scene.add(v.root);if(was){v.turn(was.crank);S.scene.remove(was.root);was.free()}SHADE.stale=2;this.look(true);Weak.tag(this)},
  strike(){clearTimeout(this.again);$('btag').hidden=true;const v=this.view,S=App.stage;this.view=null;S.group.visible=true;if(v){v.root.parent?.remove(v.root);v.free()}SHADE.stale=2},
  // stand back far enough to see the part this page is about, whatever shape the engine is
  look(keep){const v=this.view;if(!v)return;const[up,near,yaw,pitch]=this.fire_?[0,.96,.62,.12]:this.sec.see,b=v.box??=(()=>{const q=new T.Box3().setFromObject(v.root);q.min.y=v.low-.03-v.ground;q.min.x=Math.max(q.min.x,-.52);q.max.x=Math.min(q.max.x,.52);q.min.z=Math.max(q.min.z,v.zb-.06);return q})(),lo=this.sec.id==='air'&&!this.fire_&&v.chin?v.chin-v.ground:b.min.y,h=b.max.y-lo,w=b.max.x-b.min.x,l=b.max.z-b.min.z,s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw));App.aim={...(this.door?Jig.DOOR:{at:[(b.min.x+b.max.x)/2,(lo+b.max.y)/2+up*h,(b.min.z+b.max.z)/2+(1-near)*l*.42*Math.sign(Math.cos(yaw)||1)],r:(h*Math.cos(pitch)+(l*c+w*s)*Math.sin(pitch))/2*near*1.08,w:(w*c+l*s)/2*near*1.06,yaw,pitch}),go:!keep};App.frameRig(true)},
  tick(dt){const v=this.view;if(!v)return;const fast=this.fire_?clamp(this.fire_.rpm/900,.3,5):this.live?1.1+2.4*this.live.length/12:.55;this.speed+=(fast-this.speed)*(1-Math.exp(-dt*3));v.step(Math.min(40,dt*430*this.speed));if(this.fire_)this.rev(dt)},

  /* ---------- the panel ---------- */
  render(){const d=this.d,R=this.now(),s=this.sec;$('btitle').textContent=Shop.o.engine.name;Lay.back('Motor');this.place();if(!Career.on&&!Forge.weak(Shop.o.engine)&&!this.busy())$('bsub').textContent=`${inch(d.bore).toFixed(2)} by ${inch(d.stroke).toFixed(2)}, ${d.cr.toFixed(1)} to 1`;
    $('bslots').replaceChildren(...BAY.map(q=>el('button',{type:'button',textContent:q.name,'aria-pressed':q===s,on:{click:()=>this.turnTo(q)}})));if(this.tab!==s.id){const c=$('bslots').querySelector('[aria-pressed=true]');$('bslots').scrollTo({left:c.offsetLeft-($('bslots').clientWidth-c.offsetWidth)/2,behavior:this.tab?'smooth':'auto'});this.tab=s.id}
    this.stats();this.shy=false;const body=$('bbody'),strips=[...body.querySelectorAll('.cards')].map(c=>c.scrollLeft),same=body.dataset.slot==='room-'+s.id;body.dataset.slot='room-'+s.id;const note=s.note?.(d,R),bad=this.first();if(this.why===undefined)this.why=Forge.choke(d);const w=this.why;
    body.replaceChildren(...[el('div',{class:'bh'},el('div',{},el('h2',{textContent:s.name}),el('p',{textContent:s.line(d,R)}))),
      s.named?this.name():null,...s.sets(d).map(g=>this.group(g)),...s.dials(d).map(q=>this.dial(q)),note?el('p',{class:'say about',textContent:note}):null,
      w&&w.k>.9&&bad.lvl<2?el('p',{class:'say about'},el('b',{textContent:'What’s holding it back. '}),`${CHOKES[w.what]}${w.at?` past ${n0(Math.round(w.at/100)*100)}`:''}.${w.gain>4?` ${w.how} worth about ${n0(Math.round(w.gain/5)*5)} hp.`:''}`):null,this.shy&&!Career.on?el('p',{class:'say more',textContent:'More of these open up as you work through the campaign.'}):null,
      this.also?.length?el('div',{class:'also',role:'status'},el('p',{},el('b',{textContent:'Also changed: '}),this.also.join(', ')+'.'),el('button',{type:'button',textContent:'Undo',on:{click:()=>Bench.undo()}})):null].flat(3).filter(Boolean));
    Lay.mine(body,same);body.querySelectorAll('.cards').forEach((c,i)=>{if(same&&strips[i]!=null)c.scrollLeft=strips[i];else{const n=c.querySelector('[aria-pressed=true]');if(n)c.scrollLeft=n.offsetLeft-16}});requestAnimationFrame(()=>{this.place();App.frameRig(true);this.draw()})},
  // the first thing that would go. lvl: 0 it holds, 1 it's close, 2 it breaks. Breaking's the same line saving goes by
  first(){const s=Forge.strain(this.d,this.now().peak)[0];return{...s,lvl:s.k>1.005?2:s.k>.9?1:0}},
  tell(){const s=this.first(),F=FIRST[s.why],many=/s$/.test(s.what),n=s.what.slice(4),over=s.lvl>1;return{id:s.what,lvl:s.lvl,k:s.k,title:`T${s.what.slice(1)} ${over?many?'break':'breaks':many?'go first':'goes first'}`,
    much:s.why==='knock'?over?'Knocking hard':'Knocking':Weak.pct(s.k),say:F[over?'no':'ok'](s,this.d),go:F.page,tag:[n[0].toUpperCase()+n.slice(1),over?many?'Break':'Breaks':many?'Go first':'Goes first']}},
  pages:()=>BAY,
  turnTo(q){if(q!==this.sec)this.also=null;if(q!==this.sec)Sound.tap('note',BAY.indexOf(q));this.sec=q;this.look();Bench.render();$('bbody').scrollTop=0},
  name(){const i=el('input',{type:'text',maxLength:40,value:this.d.name||'',placeholder:Forge.called(this.d),'aria-label':'Name it',autocomplete:'off',spellcheck:false,on:{change:e=>{const t=e.target.value.trim();this.change(d=>{if(t)d.name=t;else delete d.name})},keydown:e=>{if(e.key==='Enter')e.target.blur()}}});return el('label',{class:'word'},el('span',{textContent:'Call it'}),i)},
  top(R,d=this.d){const c=Forge.fed(d,R.curve).curve;let hp=0,at=0,tq=0,tt=0;for(const[r,t]of c){const h=r*t/5252;if(h>hp){hp=h;at=r}if(t>tq){tq=t;tt=r}}return{hp,at,tq,tt}},
  stats(){const d=this.d,R=this.now(),q=this.top(R),was=Bench.saved().engine,E=was.design?{hp:was.hp,tq:was.torque,lb:Forge.pounds(was.design)}:{hp:built(was).hp,tq:built(was).torque*SWAP.count(Bench.saved()),lb:SWAP.motor(Bench.saved())},lb=Forge.pounds(d),s=this.first(),touched=!!Shop.o.engine.design&&Bench.dirty(),x=(v,flip)=>!touched||Math.abs(v)<1?null:el('i',{class:(v>0)!==!!flip?'up':'dn',textContent:(v>0?'+':'−')+n0(Math.abs(v))}),n=touched||was.design?q:E;
    Weak.put(this,[[n0(n.hp),'Horsepower',x(q.hp-E.hp)],[n0(n.tq),'Pound-feet',x(q.tq-E.tq)],[n0(lb),'Pounds',x(lb-E.lb,1)]])},
  // what one more choice would do, next to what it is now. Both are guesses, so they're off by the same amount
  effect(q){const d=Forge.tidy(q),a=this.g0??=this.sum(this.d),b=this.sum(d),l=[],add=(v,w,t,good)=>{if(Math.abs(v)>=w)l.push({k:Math.abs(v)/w,t:(v>0?'+':'−')+n0(Math.abs(v))+t,good:good*Math.sign(v)})};add(b.hp-a.hp,2.5,' hp',1);add(b.tq-a.tq,4,' lb-ft',1);add(b.lb-a.lb,8,' lb',-1);l.sort((p,q)=>q.k-p.k);if(b.s.k>1&&a.s.k<=1)l.unshift({t:{pressure:`${b.s.what==='the block'?'Cracks the block':'Breaks pistons'}`,knock:'Knocks',speed:'Throws a rod',revs:'Floats the valves',spin:'Overspins the blower'}[b.s.why],good:-1});else if(b.s.k<=1&&a.s.k>1)l.unshift({t:'Holds together',good:1});return l},
  sum(q){const d=q.pulley?Forge.tidy({...q,pulley:0}):q,s=Forge.spec(d),R=this.guess(d,8,s),t=this.top(R,d);return{hp:t.hp,tq:t.tq,lb:Forge.pounds(d),s:Forge.strain(d,R.peak)[0]}},
  group(g){const o=Shop.o,gate=Career.on||!Store.dev(),now=g.now??this.d[g.key];this.g0=null;const rows=g.of.map(c=>{const d=structuredClone(this.d);c.set(d);const n=Forge.tidy(d),on=now===c.id,as=gate&&!on?{...o,engine:{...o.engine,name:'your engine',design:n}}:null,no=as?Open.locked(as,o).filter(q=>q.k.startsWith('forge:')):[];return{c,n,on,as,no}});if(gate)rows.sort((a,b)=>!!a.no.length-!!b.no.length);
    return[el('h3',{textContent:g.name}),el('div',{class:'cards'+(g.small?' small':g.dots?' dots':'')},rows.map(({c,n,on,as,no})=>{const b=el('button',{type:'button',class:'card'+(no.length?' locked':''),disabled:!!no.length,'aria-pressed':on,'aria-label':c.name,on:{click:()=>{if(!on)this.change(c.set,{id:c.id})}}});if(g.dots){b.style.setProperty('--c',c.color);b.title=c.name;return b}b.append(el('b',{textContent:c.name}));if(no.length){b.append(el('span',{textContent:Open.when(no)}));this.shy=true;return b}
      if(as&&Career.on){const q=Price.quote(o.engine.design?o:{...o,engine:{...o.engine,design:this.d}},as).usd;b.append(el('i',{class:'cost num',textContent:q<0?`Back $${n0(-q)}`:q?`$${n0(q)}`:'Free'}))}if(c.big)b.append(el('span',{textContent:c.big}));if(on){b.append(el('span',{textContent:c.say&&!g.small?c.say:'On it now'}));return b}
      const e=this.effect(n).slice(0,g.small?1:2);for(const x of e)b.append(el('i',{class:x.good>0?'up':'dn',textContent:x.t}));if(c.say&&(!g.small||!e.length)&&e.length<2||c.say&&!e.length)b.append(el('span',{textContent:c.say}));return b}))]},
  dial(q){const get=()=>q.get(this.d),out=el('output',{textContent:q.f(get())}),id='r-'+q.name.replace(/\W+/g,'-').toLowerCase();return el('div',{class:'f'},el('label',{textContent:q.name,htmlFor:id}),out,el('input',{type:'range',id,min:q.a,max:q.b,step:q.st,value:get(),on:Shop.slide((v,go)=>{out.textContent=q.f(v);if(go)this.change(d=>{q.set(d,v)},{quick:true})})}))},

  // upright, the dyno sits on top of the panel, however tall that is
  // it sits on top of the tray. The tray slides in and out, so go by how tall it is, not where it is right now
  place(){const c=$('dyno'),t=$('btray');c.style.bottom=t.getBoundingClientRect().left>40||this.fire_?'':t.offsetHeight+8+'px'},
  // while it's running, the panel gets out of the way so you can watch it
  aside(on){$('build').classList.toggle('running',on);$('btag').hidden=on;this.place();this.look();if(!on)setTimeout(()=>{if(this.on){this.place();App.frameRig(true);this.draw()}},400)},

  /* ---------- the curve ---------- */
  draw(){const c=$('dyno');if(!this.on||!c||c.hidden)return;const cv=$('dynoc'),W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;const k=Math.min(3,(window.devicePixelRatio||1)*Lay.z);if(cv.width!==Math.round(W*k)||cv.height!==Math.round(H*k)){cv.width=Math.round(W*k);cv.height=Math.round(H*k)}const g=cv.getContext('2d');g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,W,H);
    const say=this.fire_?'':this.taping!=null?`Recording it, ${Math.round(this.taping*100)}%`:Dyno.waking?'Warming up the dyno':this.belt?'Swapping the pulley':this.live?'On the dyno':this.run?'':Dyno.off?'Worked out, not dynoed':''; // the word in the corner gets a line to itself, clear of the numbers on the peaks
    const d=this.d,fed=R=>Forge.fed(d,R.curve).curve,E=fed(this.est),real=this.run?fed(this.run):this.live?.length?fed({curve:this.live}):null,old=this.old?.curve,L=34,Rr=10,T=say?26:9,B=19,x1=Math.max(d.red,old?old.at(-1)[0]:0)*1.03,all=[...E,...(real||[]),...(old||[])],top=Math.max(60,...all.map(p=>Math.max(p[1],p[0]*p[1]/5252)))*(H<125?1.32:1.12),X=r=>L+(W-L-Rr)*r/x1,Y=v=>H-B-(H-T-B)*Math.max(0,v)/top,line=(l,f,s,w,dash)=>{if(l.length<2)return;g.beginPath();l.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(f(p))):g.moveTo(X(p[0]),Y(f(p))));g.strokeStyle=s;g.lineWidth=w;g.setLineDash(dash||[]);g.lineJoin='round';g.stroke();g.setLineDash([])},hp=p=>p[0]*p[1]/5252,tq=p=>p[1];
    const stepY=[25,50,100,200,250,500,1000].find(s=>top/s<4.6)||2000,stepX=x1>5200?2000:1000;g.font=Dash.type(11.5,600);g.textBaseline='middle';g.textAlign='right';g.fillStyle=INST.soft;g.strokeStyle='#e5d8bd17';g.lineWidth=1;for(let v=0;v<top;v+=stepY){const y=Math.round(Y(v))+.5;g.beginPath();g.moveTo(L,y);g.lineTo(W-Rr,y);g.stroke();if(v)g.fillText(n0(v),L-6,y)}g.textAlign='center';g.textBaseline='alphabetic';for(let r=stepX;r<x1;r+=stepX)g.fillText(n0(r),X(r),H-5);
    // where it stops being safe to turn
    g.fillStyle='#a85c5026';g.fillRect(X(d.red),T,Math.max(2,W-Rr-X(d.red)),H-T-B);if(old){line(old,tq,'#e5d8bd30',1.6);line(old,hp,'#d89a4e36',1.6)}const S=real&&this.run?real:E,ghost=!this.run;line(E,tq,ghost?'#e5d8bd'+(real?'55':'cc'):'#0000',1.8,[5,4]);line(E,hp,ghost?'#d89a4e'+(real?'55':'cc'):'#0000',1.8,[5,4]);if(real){line(real,tq,INST.ink,2.4);line(real,hp,INST.amber,2.4)}
    if(this.fire_){const r=clamp(this.fire_.rpm,0,x1),x=X(r),s=`${n0(Math.round(r/50)*50)} rpm`;g.strokeStyle=INST.ink;g.lineWidth=1.5;g.beginPath();g.moveTo(x,T);g.lineTo(x,H-B);g.stroke();g.font=Dash.type(12.5,700);const w=g.measureText(s).width+10,l=x>W-w-20;g.fillStyle='#1a1f20e6';g.fillRect(l?x-w-3:x+3,H-B-21,w,17);g.fillStyle=INST.ink;g.textAlign='left';g.textBaseline='middle';g.fillText(s,(l?x-w-3:x+3)+5,H-B-12)}
    const t=this.top({curve:S},{...d,feed:'four'}),tag=(r,v,s,c,up)=>{const x=clamp(X(r),L+30,W-Rr-30),y=Y(v);g.fillStyle=c;g.beginPath();g.arc(X(r),y,2.8,0,TAU);g.fill();g.font=Dash.type(12.5,700);g.textAlign='center';g.textBaseline=up?'alphabetic':'top';const w=g.measureText(s).width;g.fillStyle='#1a1f20b8';g.fillRect(x-w/2-4,up?y-20:y+6,w+8,16);g.fillStyle=c;g.fillText(s,x,up?y-8:y+8)};if(!this.live?.length||this.run){tag(t.tt,t.tq,n0(t.tq)+' lb-ft',INST.ink,t.tt<5252);tag(t.at,t.hp,n0(t.hp)+' hp',INST.amber,t.at>5252)}else if(real?.length){const p=real.at(-1);g.strokeStyle='#e5d8bd55';g.lineWidth=1;g.beginPath();g.moveTo(X(p[0]),T);g.lineTo(X(p[0]),H-B);g.stroke()}
    if($('dynos').textContent!==say)$('dynos').textContent=say;const F=$('dynof');F.disabled=!!Forge.weak(Shop.o.engine.design?Shop.o.engine:null)||Dyno.off&&!Takes.have.size||this.taping!=null;const w=this.fire_?'Shut it off':'Fire it up';if(F.textContent!==w)F.textContent=w},

  /* ---------- hearing it ---------- */
  async fire(){if(this.fire_){this.hush();this.draw();return}const d=this.d;await Sound.start?.();let r=await Takes.get(d);if(!r){this.taping=0;this.draw();try{r=await Takes.make(d,q=>{this.taping=q;this.draw()})}catch{r=null}this.taping=null;this.draw();if(!r||!this.on||Forge.key(this.d)!==Forge.key(d)){if(!r)App.toastG('Couldn’t record that one here.');return}}if(!this.on)return;
    const v=Sound.voice({...Forge.engine(d,this.now()),design:d},d.cyl);const a=Wind.of({...Forge.engine(d,this.now()),design:d});this.fire_={v,w:a&&new Breath(Sound,a),t:0,n:0,rpm:d.idle*.4,load:0};this.aside(true);this.draw()},
  // idle, a blip, then all the way up and let go
  rev(dt){const f=this.fire_,d=this.d,D=d.fuel==='diesel';f.t+=dt;const t=f.t,plan=[[.0,d.idle,0],[1.3,d.idle,0],[1.7,d.idle+(d.red-d.idle)*.45,.9],[2.0,d.idle+(d.red-d.idle)*.42,0],[3.0,d.idle,0],[3.4,d.idle,0],[D?6.6:6.2,d.red,1],[D?7.0:6.6,d.red,1],[8.6,d.idle,0],[10.2,d.idle,0]];let i=1;while(i<plan.length-1&&plan[i][0]<t)i++;const a=plan[i-1],b=plan[i],k=clamp((t-a[0])/(b[0]-a[0]),0,1);f.rpm+=((a[1]+(b[1]-a[1])*k)-f.rpm)*(1-Math.exp(-dt*9));f.load+=(b[2]-f.load)*(1-Math.exp(-dt*10));Sound.run(f.v,f.rpm,f.load,t>10?0:.95);f.w?.step(dt,{rpm:f.rpm,red:d.red,load:f.load,off:t>10});if(t>10.4){this.hush();this.draw()}else if(++f.n%3===0)this.draw()},
  hush(){const f=this.fire_;if(!f)return;this.fire_=null;Sound.drop(f.v);f.w?.stop();this.aside(false)}
};
