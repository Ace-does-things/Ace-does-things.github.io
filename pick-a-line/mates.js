/* Other trucks out there with you. Either they're yours to run into, or one of them's a friend's, on a device of their own (link.js connects the two, meet.js does the hitting and keeps the copies honest).
   Trucks by themselves come from the dev screen. Driving with a friend starts from buddy.js. Nothing in here runs until somebody asks for a truck.
   You're always right about your own truck, and your friend's about theirs. What gets sent: thirty times a second, where yours is and what your feet are doing; and once each, the build, every dent, and anything that broke. */
"use strict";
const Mates={on:false,crash:true,all:[],pairs:[],p:null,role:'',code:'',at:'',pick:'',NEAR:70,n:0,cost:null,
  // {o: the build, P, s: the truck, v: what you see, c: its pedals, ai: a practice truck's driver}
  add(o,at,kind){const P=toPhysics(o=normalize(o)),s=new Sim(P,App.world),S=App.sim;s.copy=s.guest=true;s.told=kind==='friend';s.weather(S.damp,S.white,S.deep||0,S.mire||0);s.near=[];s.place(at[0],at[1],at[2],1);const v=new RigView(o,P);v.guest=true;App.trail.scene.add(v.root);v.bind(s);Driver.board(v);v.update(0);
    const m={o,P,s,v,kind,c:{throttle:0,brake:1,steer:0,park:true,reel:0},t:0,name:o.name};this.all.push(m);this.pairs=[];this.on=true;return m},
  drop(m){Buddy.free(m);this.all=this.all.filter(q=>q!==m);this.pairs=[];App.trail?.scene.remove(m.v.root);m.v.free();this.on=!!(this.all.length||this.p)},
  // the land's going, so everybody on it goes too (gone() in game.js)
  left(){for(const m of[...this.all])this.drop(m);if(this.p&&this.here)this.p.say({t:'left'});this.here=null;this.sent=''},
  // everybody against everybody. Made again whenever somebody comes or goes, or you're in a different truck
  meet(){const S=App.sim;if(this.mine!==S||!this.pairs.length&&this.all.length){this.mine=S;const l=[S,...this.all.map(m=>m.s)];this.pairs=l.flatMap((a,i)=>l.slice(i+1).map(b=>Object.assign(Meet.pair(a,b),{pal:a.told||b.told})))}return this.pairs},

  /* ---------- every frame ---------- */
  before(){const W=App.world,S=App.sim,now=this.now();if(this.p&&this.here!==W)this.arrive();this.meet();
    for(const m of this.all){const x=m.s.ch.x,d=Math.hypot(x[0]-S.ch.x[0],x[2]-S.ch.x[2]);m.d=d;if(Math.abs(m.s.damp-S.damp)+Math.abs(m.s.white-S.white)>.04)m.s.weather(S.damp,S.white,S.deep||0,S.mire||0);
      if(m.ai)m.ai(m);if(m.kind==='friend')this.follow(m,now);/* close enough to hit, it gets the whole physics. Farther off it just goes where it's told. The ground out there isn't even the same, on a big map */m.far=m.kind==='friend'&&(d>(m.far?this.NEAR-8:this.NEAR)||!!W.near?.has&&W.big&&!W.near.has(x[0],x[2]));m.s.near=m.far?[]:W.treesNear(x[0],x[2],7)}},
  // one tick, ahead of your own truck's
  step(){for(const q of this.pairs)if(this.crash||!q.pal)Meet.tick(q);for(const m of this.all){if(m.far||m.still)for(const b of[m.s.ch,...m.s.cars])b.f[0]=b.f[1]=b.f[2]=b.t[0]=b.t[1]=b.t[2]=0;else m.s.step(m.c)}},
  after(dt,c){const now=this.now();for(const m of this.all){const s=m.s;if(!Number.isFinite(s.ch.x[0]+s.ch.x[1]+s.ch.x[2])){const x=App.sim.ch.x;s.place(x[0]+6,x[2]+6,0,0)}
      for(const[ev,w]of s.events.splice(0)){if(ev==='fell')App.trail.fell(w.t,w);else if(ev==='dent'&&m.kind!=='friend')this.dented(m,w)}
      if(m.kind==='friend'&&!m.far&&!m.still){const q=this.pairs.find(q=>q.a===App.sim&&q.b===s);Meet.ease(s,dt,!!q&&q.t-q.touch<.3);Meet.note(s,now)}}
    if(this.p&&this.here&&++this.n%2===0){this.sentAt=now;this.p.fast({...Meet.say(App.sim,App.walking?{brake:1,park:true}:c),t:Math.round(now*1e4)/1e4,z:0});if(this.n%20===0)this.broke()}},
  draw(){for(const m of this.all)if(m.d<500){m.v.root.visible=true;if(m.kind==='friend')Buddy.lamps(m);m.v.update(0)}else m.v.root.visible=false;const f=this.friend();if(f)Buddy.hear(f)},
  dots(g,X,Y,q){for(const m of this.all){const R=m.s.ch.R;g.save();g.translate(X(m.s.ch.x[0]),Y(m.s.ch.x[2]));g.rotate(Math.atan2(-R[2],R[8]));g.beginPath();g.moveTo(0,-11*q);g.lineTo(8*q,9*q);g.lineTo(-8*q,9*q);g.closePath();g.lineWidth=5;g.strokeStyle=INST.well;g.stroke();g.fillStyle=INST.teal;g.fill();g.restore()}},
  now:()=>performance.now()/1e3,
  dented(m,e){m.v.dent(e);m.v.smash(m.v.struck(e))},

  /* ---------- a friend's truck ---------- */
  // what came in since the last frame. Old news gets dropped on the way here (link.js), so there's one to look at
  follow(m,now){const k=this.ck,q=m.got;if(q&&q!==m.did){m.did=q;const o=q.o,t=k.hear(o.t,q.at,this.trip());m.still=!!o.z;m.age=now-t;m.heard=q.at;if(!m.far&&!m.still){m.off=Meet.hear(m.s,o,t);m.most=Math.max((m.most||0)*.98,m.off)}this.wreck(m);const c=o.c;Object.assign(m.c,{throttle:clamp(c[0],0,1),brake:clamp(c[1],0,1),steer:clamp(c[2],-1,1),park:!!c[3],cut:clamp(c[4],0,1)})}
    if(m.far&&m.did)Meet.carry(m.s,m.did.o,m.still?0:now-m.heard+m.age);/* gone quiet: feet off, and stop */if(m.heard&&now-m.heard>.4)Object.assign(m.c,{throttle:0,brake:1})},
  trip(){const l=this.p?.trips;return l?.length?Math.min(...l)/1e3:.03},
  // what's broken on it is whatever they say is broken
  wreck(m){const b=m.broke;if(b)m.s.wheels.forEach((w,i)=>{const q=b.w[i]|0,flat=!!(q&2);w.broke=!!(q&1);if(w.flat!==flat){w.flat=flat;m.s.setPsi(m.s.psi)}w.snap=w.bead=w.give=0;w.bent=b.b[i]});for(const a of m.s.axles)a.strip=false;if(!m.did?.o.g?.[4])m.s.dead=false},
  broke(){const s=App.sim,o={t:'broke',w:s.wheels.map(w=>(w.broke?1:0)+(w.flat?2:0)),b:s.wheels.map(w=>Math.round((w.bent||0)*100)/100),l:[App.lights.run,!!App.lights.rock]},k=JSON.stringify(o);if(k!==this.sent){this.sent=k;this.p.say(o)}},
  hurt(e,d){if(this.p&&!e.back)this.p.say({t:'dent',at:e.at,n:e.n,d,tall:!!e.tall})},
  friend(){return this.all.find(m=>m.kind==='friend')},

  /* ---------- finding each other ---------- */
  say_(s){this.at=s;Buddy.signs();if(!$('lab')?.hidden&&Lab.tab==='mates')Lab.draw()},
  host(){this.quit();this.role='host';this.code=Link.code();this.open()},
  join(c){c=Link.clean(c);if(!Link.good(c))return'That code’s eight letters and numbers.';this.quit();this.role='join';this.code=c;this.open()},
  open(){clearTimeout(this.tired);/* a phone in a pocket shouldn't wait by the door all day */this.tired=setTimeout(()=>{if(!this.p&&this.role){this.quit();Buddy.signs();App.tip('Nobody came, so that code’s done. Start another whenever you want.')}},18e5);const on={peer:p=>this.met(p),state:s=>this.say_({offline:'No signal. Trying again.',room:this.role==='host'?'Waiting for them.':'Looking for them.',knock:'Somebody’s here. Connecting.',found:'Found them. Connecting.',nobody:'Nobody’s answering that code yet.',blocked:'Found each other, but the two networks won’t connect. Try the same Wi-Fi.',old:'This one needs an update first.',behind:'Theirs needs an update first.'}[s]||'')};this.wait=this.role==='host'?Link.host(this.code,on):Link.join(this.code,on);this.say_('Connecting.')},
  met(p){if(this.p){p.end();return}this.wait?.stop();this.wait=null;this.p=p;this.on=true;this.ck=Meet.clock();this.here=null;this.sent='';p.on={fast:o=>this.news(o),say:o=>this.told(o).catch(e=>{console.error(e);this.say_('That didn’t work.')}),gone:()=>this.lost()};
    // stopped on the pause screen, or looking at something else: they should know you're only sitting there
    clearInterval(this.tick);this.tick=setInterval(()=>{if(this.p&&this.here&&App.sim&&this.now()-(this.sentAt||0)>.18)this.p.fast({...Meet.say(App.sim,{brake:1,park:true}),t:this.now(),z:1})},120);
    for(const m of[...this.all])this.drop(m);this.say_('Connected.');if(App.mode==='drive'||App.mode==='pause')this.arrive()},
  // dropped. Leave the door open, or go knock again
  lost(){clearInterval(this.tick);this.p=null;const m=this.friend();if(m)this.drop(m);this.on=!!this.all.length;App.tip('Lost the other truck. Trying to get it back.');if(this.role)this.open();Buddy.signs()},
  quit(){clearTimeout(this.tired);this.crash=true;clearInterval(this.tick);this.wait?.stop();this.wait=null;const p=this.p;this.p=null;if(p){p.on={};p.end()}const m=this.friend();if(m)this.drop(m);this.role=this.code=this.at='';this.here=null;this.on=!!this.all.length},

  /* ---------- what gets said once ---------- */
  free(){return!App.job&&!Career.on&&!Trek.on&&!Career.trying},
  // you're on some land. The one who started it says which land, and the other one goes there
  arrive(){this.here=App.world;if(!this.free())return;this.sent='';if(this.role==='host'){const S=App.sim,x=S.ch.x,R=S.ch.R;this.p.say({t:'place',map:App.map,seed:App.seed,hour:App.hour(),crash:this.crash,at:[x[0],x[2],Math.atan2(R[2],R[8])]})}else this.p.say({t:'where'});this.mine_()},
  mine_(){const h=Shop.hurt(App.run.rig);this.p.say({t:'rig',who:Acct.me?.name||'',map:App.map,seed:App.seed,o:App.rigNow(),d:(h?.d||[]).filter(e=>!e[8])})},
  news(o){const m=this.friend();if(!m||typeof o.t!=='number'||!Number.isFinite(o.t)||!Meet.fair(o,m.s))return;m.got={o,at:this.now()}},
  async told(o){const n=(v,k,most=1e6)=>Array.isArray(v)&&v.length===k&&v.every(q=>typeof q==='number'&&Number.isFinite(q)&&Math.abs(q)<=most);
    if(o.t==='left'){const m=this.friend();if(m)this.drop(m);this.on=true;this.say_('They’re not out there right now.')}
    else if(o.t==='where'){if(this.role==='host'&&this.here)this.arrive()}
    else if(o.t==='place'&&this.role==='join'&&Object.hasOwn(MAPS,o.map)&&typeof o.seed==='string'&&n(o.at,3)){if(!this.free()){this.say_('Finish what you’re doing first, then join again.');return}
      const here=this.here&&App.map===o.map&&App.seed===o.seed.trim().slice(0,24);if(here)return;const[h,s]=String(o.hour).split('.');$('lab').hidden=true;this.crash=o.crash!==false;Buddy.shut?.();if(App.sim&&(App.mode==='drive'||App.mode==='pause')){if(App.mode==='drive')App.pause(true);await new Promise(r=>App.leave(r))}App.setMap(o.map,o.seed);if(Object.hasOwn(MOODS,h)&&Object.hasOwn(SKIES,s))App.setHour(h+'.'+s);const a=o.at[2],q=o.map==='yard'?[5,0]:[0,-8.5];await App.drive([o.at[0]+Math.cos(a)*q[0]+Math.sin(a)*q[1],o.at[1]-Math.sin(a)*q[0]+Math.cos(a)*q[1],a]);if(App.sim)this.settle([o.at[0],this.high(o.at[0],o.at[1]),o.at[1]],a);if(this.p&&App.sim&&this.here!==App.world)this.arrive()}
    else if(o.t==='rules'&&this.role==='join'){this.crash=o.crash!==false;this.pairs=[];App.tip(this.crash?'You can run into each other now.':'You can’t run into each other now.');Buddy.signs()}
    else if(o.t==='sky'&&this.role==='join'&&this.here){const[h,s]=String(o.hour).split('.');if(Object.hasOwn(MOODS,h)&&Object.hasOwn(SKIES,s)&&App.hour()!==h+'.'+s){this.told_=true;try{App.setHour(h+'.'+s)}finally{this.told_=false}}}
    else if(o.t==='rig'){const old=this.friend();if(old)this.drop(old);this.on=true;if(!this.here||o.map!==App.map||o.seed!==App.seed||!o.o||typeof o.o!=='object')return;const x=App.sim.ch.x,m=this.add(o.o,[x[0]+6,x[2],0],'friend');m.far=true;if(typeof o.who==='string')m.who=o.who.replace(/[^\w .-]/g,'').trim().slice(0,20);
      if(Array.isArray(o.d))mend(m.v,{d:o.d.filter(e=>Array.isArray(e)&&n(e.slice(0,8),8,20)).slice(0,26)});if(!old)App.tip(`${m.who||m.name} is here.`);this.say_('Connected.');if(!this.replied||this.replied!==App.world){this.replied=App.world;this.mine_()}}
    else if(o.t==='dent'){const m=this.friend();if(m&&n(o.at,3,20)&&n(o.n,3,1.01)&&n([o.d],1,.3)&&o.d>0){this.dented(m,{at:o.at,n:o.n,d:o.d,tall:!!o.tall});if(o.d>.045&&m.d<60)Sound.play('crumple1',{vol:clamp(.1+o.d*2.5,0,.5),rate:1,bus:'world'})}}
    else if(o.t==='broke'){const m=this.friend(),k=m?.s.wheels.length;if(m&&n(o.w,k,3)&&n(o.b,k,.2)){m.broke={w:o.w,b:o.b};if(Array.isArray(o.l)&&/^(auto|on|off)$/.test(o.l[0]))m.lamps=[o.l[0],o.l[1]!==false]}}},

  // the one who started it says whether you can hit each other
  rules(v){this.crash=!!v;this.pairs=[];if(this.p)this.p.say({t:'rules',crash:this.crash});Buddy.signs()},
  // somewhere flat and dry with no tree in it, close to a truck at x that's facing a.
  high:(x,z)=>{const W=App.world;return W.height?W.height(x,z):W.ground(x,z)},
  spot(x,a,half=1,long=2.4){const W=App.world,P=App.sim.P,c=Math.cos(a),s=Math.sin(a),g=P.half+half+1.6,l=P.nose+long+2.4;let best=null;
    for(const[u,v]of[[0,-l],[g,0],[-g,0],[0,l],[g,-l],[-g,-l],[0,-l-4],[g+4,0],[-g-4,0],[g,l],[-g,l]]){const X=x[0]+c*u+s*v,Z=x[2]-s*u+c*v,h=this.high(X,Z),q=(i,j)=>this.high(X+c*i+s*j,Z-s*i+c*j)-h;let bad=Math.abs(h-x[1])*.5+(Math.abs(q(1,0)-q(-1,0))+Math.abs(q(0,2)-q(0,-2))*.6+Math.abs(q(1,2)+q(-1,-2)))+Math.hypot(u,v)*.03;if(W.treesNear(X,Z,Math.max(P.nose,P.tail)+.4).length)bad+=6;if(W.water!=null&&W.isWater(X,Z))bad+=Math.max(0,W.level(X,Z)-h)*6;if(!best||bad<best.bad)best={bad,at:[X,Z,a],y:h}}return best},
  settle(x,a){const b=this.spot(x,a),S=App.sim;S.near=[];S.place(b.at[0],b.at[1],a,1);App.D.safe=[[b.at[0],b.at[1],a]];App.C.tx=null;App.C.head=a},
  // next to them, wherever they've got to. If that's off the ground that's built, go there the long way
  bring(){const m=this.friend();if(!m||!App.sim)return;const x=m.s.ch.x,R=m.s.ch.R,a=Math.atan2(R[2],R[8]),W=App.world;if(App.walking||App.flight){App.tip('Get back in your truck first.');return}if(App.mode==='pause')App.pause(false);
    if(W.big&&!(W.near.has(x[0]-40,x[2]-40)&&W.near.has(x[0]+40,x[2]+40))){const f=[x[0]-Math.sin(a)*8.5,x[2]-Math.cos(a)*8.5,a],was=[...x];return App.anew(f).then(()=>{if(App.sim)this.settle(was,a)})}this.settle(x,a);this.pairs=[]},

  /* ---------- by yourself ---------- */
  // the truck you picked for them, or one like yours
  which(){const r=this.pick&&Store.rigs.get(this.pick);if(!r)return App.rigNow();return(r.versions.find(v=>v.v===r.cur)||r.versions.at(-1)).build},
  spawn(kind){if(this.p)return'Not while somebody’s connected.';if(this.all.length>2)return'Three’s the most.';const S=App.sim,x=S.ch.x,R=S.ch.R,l=Math.hypot(R[2],R[8])||1,f=[R[2]/l,R[8]/l],a=Math.atan2(f[0],f[1]),k=this.all.length,d=kind==='parked'?14+k*7:-16-k*7,m=this.add(this.which(),[x[0]+f[0]*d,x[2]+f[1]*d,kind==='parked'?a+Math.PI/2:a],kind);if(kind==='parked')Object.assign(m.c,{brake:0,park:true});else m.ai=this.chase;return null},
  // drives at you. If it can't get there, it backs off and has another go
  chase(m){const s=m.s,S=App.sim,t=s.time,R=s.ch.R,lead=Math.min(1,m.d/14),x=S.ch.x[0]+S.ch.v[0]*lead-s.ch.x[0],z=S.ch.x[2]+S.ch.v[2]*lead-s.ch.x[2],l=Math.hypot(x,z)||1,ahead=(x*R[2]+z*R[8])/l,left=(x*R[0]+z*R[6])/l,go=s.ch.v[0]*R[2]+s.ch.v[2]*R[8],u=s.units[0],k=m.k??={back:0,stuck:0},c=m.c;c.park=false;
    if(Math.abs(go)<.5&&!k.back)k.stuck+=1/60;else k.stuck=Math.max(0,k.stuck-1/120);if(k.stuck>1.4){k.back=t+2.2;k.stuck=0}if(k.back&&t>k.back)k.back=0;const rev=!!k.back;for(const q of s.units)q.reverse=rev;
    c.steer=rev?clamp(-left*2,-1,1):ahead<0?Math.sign(left||1):clamp(left*2.2,-1,1);c.throttle=rev?.55:go>11||Math.abs(c.steer)>.8&&go>4?.1:.8;c.brake=Math.abs(c.steer)>.8&&go>6?.5:0;s.dead=false},
  /* how much of a frame it takes to work out one truck, two, three and four, here, on this device. All the same as the one you're in, off to the side, nose to tail */
  async measure(){const S=App.sim,W=App.world,n0_=S.ch.x,out=[],k=16,l=[];for(let i=0;i<4;i++){const s=new Sim(S.P,W);s.copy=s.told=true;s.near=W.treesNear(n0_[0],n0_[2],7);s.weather(S.damp,S.white,S.deep||0,S.mire||0);s.place(n0_[0]+(i%2?4:-4),n0_[2]+(i<2?6:-6),0,.6);l.push(s);await new Promise(r=>setTimeout(r,20));const P=l.flatMap((a,i)=>l.slice(i+1).map(b=>Meet.pair(a,b))),c={throttle:.35,brake:0,steer:.2},go=f=>{for(let j=0;j<f*k;j++){for(const q of P)Meet.tick(q);for(const q of l)q.step(c)}};go(i?12:90);const t=performance.now();go(60);out.push((performance.now()-t)/60)}return this.cost=out}
};
/* the page on the dev screen */
Lab.mates_=function(){const M=Mates,live=this.live(),out=[];if(!live)out.push(this.p('Start driving first. The test yard’s the best place for this.'));
  if(live&&!M.p)out.push(this.h('By yourself'),el('div',{class:'ln'},el('span',{textContent:'Their truck'}),(()=>{const s=el('select',{'aria-label':'Their truck'},el('option',{value:'',textContent:'One like yours'}),...Store.list().map(r=>el('option',{value:r.id,textContent:(r.versions.find(v=>v.v===r.cur)||r.versions.at(-1)).build.name,selected:r.id===M.pick})));s.onchange=()=>{M.pick=s.value};return s})()),
    this.grid(this.act('Park one in front of me',()=>M.spawn('parked')),this.act('Send one after me',()=>M.spawn('chaser')),M.all.length&&this.btn('Take them away',()=>{for(const m of[...M.all])M.drop(m)})));
  out.push(this.h('With a friend'));if(M.role){out.push(el('p',{class:'say',role:'status',textContent:M.at}));if(!M.p&&M.role==='host')out.push(el('p',{},'Code: ',el('b',{class:'num',id:'matecode',textContent:M.code.slice(0,4)+' '+M.code.slice(4)})),this.p('They open this same page on their device and type it in. Then they end up next to you.'));
      const m=M.friend(),g=M.p?.lag();if(m)out.push(el('dl',{class:'facts'},[['Their truck',m.name],['There and back',g?`${Math.round(g.mid)} ms, ${Math.round(g.bad)} on a bad one`:'Not yet'],['How far off our copy gets',m.most!=null?`${(m.most*39.37).toFixed(0)} in`:'Not yet']].flatMap(([a,b])=>[el('dt',{textContent:a}),el('dd',{textContent:b})])));out.push(this.grid(this.btn('Stop',()=>M.quit())))}
  else if(!window.RTCPeerConnection||!SITE)out.push(this.p('This only works on the website.'));else{const i=el('input',{type:'text',id:'matein',autocomplete:'off',autocapitalize:'characters',autocorrect:'off',spellcheck:false,placeholder:'Code','aria-label':'Their code'}),go=()=>{const r=M.join(i.value);if(r)this.say(r);else this.draw()};i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')go()};out.push(this.grid(live&&this.btn('Start one here',()=>M.host())),el('div',{class:'row labpw'},i,el('button',{type:'button',textContent:'Join',on:{click:go}})))}
  if(live)out.push(this.h('What it costs'),this.p('Works out one, two, three and four trucks, and says how much of each frame that takes. The game stops for a few seconds.'),this.grid(this.btn('Time the trucks',async()=>{await M.measure()})),M.cost&&el('dl',{class:'facts',id:'matecost'},M.cost.flatMap((v,i)=>[el('dt',{textContent:i?i+1+' trucks':'1 truck'}),el('dd',{class:'num',textContent:v.toFixed(1)+' ms'})])));return out};
