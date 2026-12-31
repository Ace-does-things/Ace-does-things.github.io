/* Where you were. Close the game in the middle of a job and it comes back to the same spot, with the same things done and the same things wrong.
   A job is a script, and a script that's halfway through can't be written down. What can be written down is every moment that mattered: a wait that ended,
   something you did with your hands, a tree that came down. Each one keeps the time, where the truck was, and where the dice were.
   Coming back, the job starts over on the same land with nobody watching, and those moments go by again in the same order. Then the truck, the tank and the ground get set to what they were. */
"use strict";
// what's in a campaign save that a job never touches, or that's too big to copy
const HEAVY=['rigs','runs','past','odd','sheets','log'];
const Keep={
  /* ---------- the campaign, the way it was before you left ----------
     So a job can be started over like it never happened: the money, the gear, the map and the dents */
  before(S,j){const l={};for(const k in S)if(!HEAVY.includes(k))l[k]=S[k];const q=S.sheets[j.sheet];return structuredClone({/* what deck.js knew how to deal when this job began */deck:1,S:l,sheet:j.sheet,page:q?{...q,img:undefined}:null,map:Store.local('sheet-'+j.sheet),rig:Shop.id,hurt:Shop.hurt()||null})},
  // that campaign again. Pictures and anything big come from the one you have now
  as(S,s){const q={...S,...structuredClone(s.S),sheets:{...S.sheets}};for(const k in q)if(!(k in s.S)&&!HEAVY.includes(k))delete q[k];if(s.page)q.sheets[s.sheet]={...structuredClone(s.page),img:S.sheets[s.sheet]?.img};else delete q.sheets[s.sheet];return q},
  undo(S,H){const s=H.start,q=this.as(S,s);q.runs=(S.runs||[]).filter(r=>r.id!==H.run.id);if(s.map)Store.put('sheet-'+s.sheet,()=>s.map);else this.drop('sheet-'+s.sheet);const a=Shop.hurts();if(s.hurt)a[s.rig]=s.hurt;else delete a[s.rig];Store.local('hurt',a);return q},
  drop(k){try{localStorage.removeItem('line-'+k)}catch{}},clear(){this.drop('job')},
  // the job you're in the middle of, if there is one and it still belongs to this campaign
  get(S){return this.fits(Store.local('job'),S)},
  fits(h,S){return h&&h.v===1&&S&&S.v===1&&h.n===S.n&&!!h.dev===!!S.dev&&(h.survey||h.odd||JOBS.some(j=>j.id===h.id)&&!S.done[h.id])&&(h.unit||S.rigs.some(r=>r.id===h.rig))?h:null},
  def(h){return h.survey?Odd.survey(h.survey):h.odd?Odd.def(h.odd):JOBS.find(j=>j.id===h.id)},

  /* ---------- writing it down ---------- */
  // the line you drove, every five metres, as small steps
  pack(l){let s='',x=0,z=0;for(let i=0;i<l.length;i+=2){const u=Math.round(l[i]*10),v=Math.round(l[i+1]*10);let a=u-x,b=v-z;if(!i||Math.abs(a)>8000||Math.abs(b)>8000){s+=(i?'/':'')+u+','+v+':'}else s+=String.fromCharCode(8192+a,8192+b);x=u;z=v}return s},
  unpack(s){const o=[];for(const r of (s||'').split('/')){const c=r.indexOf(':');if(c<0)continue;let[x,z]=r.slice(0,c).split(',').map(Number);if(!Number.isFinite(x+z))continue;o.push(x/10,z/10);for(let i=c+1;i+1<r.length;i+=2){x+=r.charCodeAt(i)-8192;z+=r.charCodeAt(i+1)-8192;o.push(x/10,z/10)}}return o},
  plain(o,no=[]){const p={};for(const k of Object.keys(o)){const v=o[k];if(no.includes(k))continue;if(v===null||typeof v==='boolean'||typeof v==='string'||typeof v==='number'&&Number.isFinite(v))p[k]=v}return p},
  write(J){if(!J?.on||J.over||J.re||J.busy||!J.start||App.job!==J||J.sim!==App.sim)return false;const S=J.sim,c=S.ch,R=c.R,W=J.W,T=J.T,D=App.D,q=v=>Math.round(v*100)/100,F=T.fire,j=J.def,at=w=>S.wheels.indexOf(w);T.paper?.save();
    const h={v:1,at:Date.now(),id:J.id,title:J.title,goal:J.now_||'',n:J.n,dev:Career.S.dev?1:0,odd:j.odd&&!j.survey?j.odd:0,survey:j.survey?j.sheet:0,unit:j.truck||0,rig:Career.S.rig,pack0:J.pack0,start:J.start,log:J.log,goals:J.goals.map(g=>g.text).join('|'),
      job:this.plain(J,['on','re','over','busy','fx','ids','id','title','sheet','place','truck','n','still_','nextKeep','hintT','hint_']),pack:J.pack,cargo:J.cargo,bill:J.bill,said:J.said.slice(-12).map(l=>({who:l.who,text:l.text})),lines:[...(J.line?[J.line]:[]),...J.lines].map(l=>({who:l.who,text:l.text,as:l.as,secs:l.secs})),
      bad:J.bad.map(b=>[b.k,...b.T.ways.map(w=>w.done?1:0)]),late:J.late?J.late.done?2:1:0,wheel:J.wheel?at(J.wheel):-1,holed:J.holed?at(J.holed):-1,to:App.goal?[App.goal.x,App.goal.z]:null,
      run:{...J.run,line:this.pack(J.run.line)},d:{dist:D.dist,marked:D.marked,safe:D.safe.slice(-6).map(s=>s.map(q)),paved:D.paved.slice(-8).map(s=>s.map(q)),flip:D.flip},
      truck:{x:q(c.x[0]),z:q(c.x[2]),a:+Math.atan2(R[2],R[8]).toFixed(4),q:R[4]<.55?c.q.map(v=>+v.toFixed(5)):0,b:/* still coming up with the ground, so where it is right now is halfway into it */W.slack?0:[c,...S.cars].map(b=>[...b.x.map(v=>+v.toFixed(3)),...b.q.map(v=>+v.toFixed(5))]),psi:S.psi,s:this.plain(Object.fromEntries(['chains','soaked','temp','amb','cool','hot','boil','brk','had','burn','_b','dead','dry','drown','bilge','spark','sway','mode','two'].map(k=>[k,S[k]]))),w:S.wheels.map(w=>this.plain({broke:w.broke,how:w.broke?w.how:undefined,flat:w.flat,cut:w.cut,hole:w.hole,rim:w.rim||undefined,bent:w.bent,trued:w.trued||undefined,snap:w.snap,told:w.told,kp:w.kp,bt:w.stop&&w.stop.t>60?Math.round(w.stop.t):undefined})),ax:S.axles.map(a=>this.plain({locked:a.locked,on:a.on,front:a.front,strip:a.strip||undefined,free:a.free||undefined,sag:a.sag?+a.sag.toFixed(4):undefined,braced:a.braced||undefined,cut:a.cut||undefined,known:a.known})),fr:S.bow?[+S.bow.toFixed(3),S.lean,S.plated||0]:undefined,u:S.units.map(u=>this.plain({range:u.range,bent:u.bent||undefined,gone:u.gone||undefined,trued:u.trued,blown:u.blown||undefined,lost:u.lost?Object.keys(u.lost).join():undefined,warm:u.warm>.05?+u.warm.toFixed(2):undefined})),dirt:[...AIR.slice(24,28)].map(q)},
      land:{rise:W.rise||0,cut:Saw.write(),felled:(T.felled||[]).slice(-150).map(f=>[f.t.x,f.t.z,q(f.x),q(f.z),q(f.dx),q(f.dz)]),air:[AIR[3],AIR[80],AIR[81]],haze:App.haze?App.haze.t:null,mood:T.L.mood,burn:W.burn?W.burn.map(b=>this.plain(b)):null,fire:F?{t:F.t}:null,planks:W.planks?.length?{c:W.planks.c,ux:W.planks[0].ux,uz:W.planks[0].uz,at:W.planks.map(p=>[q(p.x),q(p.z)])}:null}};
    if(F)h.land.fire.lit=F.burning();
    // no room: the line you drove is the biggest thing in here that nobody would miss
    if(Store.local('job',h))return true;h.run.line='';return Store.put('job',()=>h,'This device is out of room, so your place in this job isn’t saving. Finish it before you close the game.')}
};

/* set a rig down the way it was lying. place() only knows how to put one on its wheels, so this starts from there, turns the whole thing over and lets it settle */
Sim.prototype.lie=function(to){const m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],ch=this.ch,l=Math.hypot(...to)||1,q=to.map(v=>v/l),Q=m(q,[-ch.q[0],-ch.q[1],-ch.q[2],ch.q[3]]),all=[ch,...this.cars],A=[0,0,0];
  for(const b of this.cars){const d=[b.x[0]-ch.x[0],b.x[1]-ch.x[1],b.x[2]-ch.x[2],0],r=m(m(Q,d),[-Q[0],-Q[1],-Q[2],Q[3]]);b.x=[ch.x[0]+r[0],ch.x[1]+r[1],ch.x[2]+r[2]];b.q=m(Q,b.q);b.frame()}ch.q=q;ch.frame();
  let low=1e9;for(const p of this.skid||[]){(p.b||ch).at(p.l,A);low=Math.min(low,A[1]-this.world.ground(A[0],A[2]))}for(const w of this.wheels){const o=w.ax.a.wheel;low=Math.min(low,w.b.x[1]-o.R-this.world.ground(w.b.x[0],w.b.x[2]))}
  for(const b of all){b.x[1]+=.03-low;b.v=[0,0,0];b.w=[0,0,0]}for(let i=0;i<1.2*HZ;i++)this.step({throttle:0,brake:1,steer:0,park:true});this.events.length=0;this.bang=0;return this};

/* every piece of it, exactly where it was: one wheel up on a rock, half on a bridge, nose down in a ditch. l is where each piece was and how it was turned, the body first.
   Says no if it's not the same truck anymore, or if the ground isn't where it used to be, and then place() has to do */
Sim.prototype.as=function(l){const all=[this.ch,...this.cars],g=this.world,A=[0,0,0];if(l?.length!==all.length||!l.every(p=>p.length===7&&p.every(Number.isFinite)))return false;this.place(l[0][0],l[0][2],0,0,1e9,true);/* true: it's only passing through, so it doesn't leave tracks here */
  all.forEach((b,i)=>{const p=l[i],n=Math.hypot(p[3],p[4],p[5],p[6])||1;b.x=p.slice(0,3);b.q=p.slice(3).map(v=>v/n);b.frame();b.v=[0,0,0];b.w=[0,0,0]});
  let low=1e9;g.eye=l[0][1];const gap=r=>low=Math.min(low,A[1]-r-g.ground(A[0],A[2]));for(const w of this.wheels){w.b.at(w.l,A);gap(w.ax.a.wheel.R)}for(const p of this.skid||[]){(p.b||this.ch).at(p.l,A);gap(0)}g.eye=1e9;return low>-.6&&low<.5};
// parked, for a moment, without anybody hearing about it
Sim.prototype.sit=function(secs){for(let i=0;i<secs*HZ;i++)this.step({throttle:0,brake:1,steer:0,park:true});this.events.length=0;this.bang=0;return this};

Object.assign(Job.prototype,{
  /* ---------- coming back ----------
     say: how far along, for the loading bar. It hands back a promise, so the screen can draw */
  async again(H,say){const real=Career.S,W=App.world,T=App.trail,S=App.sim,P=S.P,m0=T.L.mood,from=this.def.from?.(W)||[W.start.x,W.start.z,W.start.yaw];App.re=this.re=true;Career.ghost=true;const dug=await Tracks.get('rut-job');
    try{Career.S=Keep.as(real,H.start);this.sim=S;this.W=W;this.pose(from[0],from[1],from[2]);this.ready();let t=performance.now();
      for(let i=0;i<H.log.length;i++){this.moment(H.log[i]);if(performance.now()-t>28){await say(i/H.log.length);t=performance.now()}}
      // new wording since then is fine. A different number of steps means the job itself got rewritten, and there's no going back into that
      if((this.now_||'')!==H.goal&&this.goals.length!==(H.goals?H.goals.split('|').length:0))throw Error(`came back to “${this.now_}” and not “${H.goal}”`);
      // the ground goes back last, after every slide and washout has had its turn at it
      if(dug?.id===H.run.id)W.ruts.back(dug);
      this.lay(H,P,m0)}
    finally{Career.S=real;Career.ghost=false;App.re=this.re=false}
    this.back=null;return this},
  pose(x,z,a,vx=0,vz=0){const c=this.sim.ch;c.q=[0,Math.sin(a/2),0,Math.cos(a/2)];c.frame();c.x=[x,this.W.height(x,z)+.6,z];c.v=[vx,0,vz];c.w=[0,0,0]},
  // one of them, the way it was
  moment([k,id,t,x,z,a,vx,vz,st,s,ft,bad,v]){const F=this.T.fire,lost=w=>{throw Error(`no ${w} ${id} to pick up again`)};App.thicken(Math.max(0,t-this.run.time));this.run.time=t;F?.jump(ft);this.pose(x,z,a,vx,vz);this.still_=st;this.wrong(bad?bad.split(','):[]);this.rng.s=s;
    if(k==='!'||k==='?'){const q=id?this.side.find(q=>q.id===id):this.main;if(!q||q.over)lost('script');q.wait?.();if(k==='!'){this.turn(q);if(id&&q.over)this.side=this.side.filter(o=>o!==q)}}
    else if(k==='w'||k==='u'){const i=this.watch.findIndex(w=>w.id===id);if(i<0)lost('watch');const w=this.watch[i];w.when();if(k==='w'){this.watch.splice(i,1);w.go()}}
    else if(k==='e')this.each[id]?.(1/60);
    else if(k==='l'){if(this.late){this.late.done=true;this.late.go()}}
    else if(k==='b')this.bang({part:v[0],d:v[1]});
    else if(k==='d'){this.had=(this.had||[]).filter(q=>q!==v[0]);this.deal({to:App.goal,on:true,r:14},v[1],[v[0]])}
    else if(k==='o'){const[key,mins]=v;this.run.time+=mins*60;this.spent+=mins;F?.age(mins);if(key)this.did(key)}},
  // what's wrong with it right now, without making it go wrong again
  wrong(l){this.bad=[...this.bad.filter(b=>l.includes(b.k)),...l.filter(k=>TROUBLE[k]&&!this.bad.some(b=>b.k===k)).map(k=>({k,T:TROUBLE[k],name:TROUBLE[k].name}))]},
  did([k,a,b]){const hit=t=>this.W.roads[a]?.hits.find(h=>h.t===t&&Math.abs(h.s-b)<.6);
    if(k==='t'){const t=this.tasks[a]?.name===b?this.tasks[a]:this.tasks.find(t=>t.name===b);if(!t)throw Error(`nothing here called “${b}”`);t.go()}
    else if(k==='b'){const q=this.bad.find(q=>q.k===a);if(q)try{this.mend_(q,q.T.ways[b])}catch{this.bad=this.bad.filter(x=>x!==q)}}
    else if(k==='cut'){const h=hit('log');if(h){h.log??=this.W.logs.find(l=>l.road===a&&Math.hypot(l.x-h.x,l.z-h.z)<3);if(h.log)this.cut(h)}}
    else if(k==='ramp'){const h=hit('gully');if(h)this.ramp(h)}else if(k==='berm'){const h=hit('berm');if(h)this.knock(h)}
    else if(k==='ask')this.ask();else if(k==='sleep')this.sleep?.go()},
  /* everything a moment can't say: what's in the truck, how hot it is, how high the creek is */
  lay(H,P,m0){const S=this.sim,W=this.W,T=this.T,g=H.land,t=H.truck,F=T.fire;App.thicken(Math.max(0,H.run.time-this.run.time));if(F&&g.fire)F.jump(g.fire.t);
    if(P!==S.P){if(S.P.slop)P.slop=S.P.slop;else delete P.slop;S.P=P}
    Object.assign(this,H.job);this.pack=[...H.pack];this.cargo=H.cargo;this.bill=H.bill;this.said=H.said;this.lines=H.lines;if(this.late)this.late.done=H.late===2;this.wrong(H.bad.map(b=>b[0]));for(const[k,...d]of H.bad)TROUBLE[k]?.ways.forEach((w,i)=>w.done=!!d[i]);
    if(App.haze&&g.haze!=null)App.haze.t=g.haze;W.rise=g.rise;if(g.burn&&W.burn)g.burn.forEach((b,i)=>{if(W.burn[i])Object.assign(W.burn[i],b,{done:b.front})});if(F){F.last=-1e9;F.walk();F.behind=false}
    // the real light goes up once. All those moments only changed what the weather was called
    if(g.mood!==m0)App.relit(g.mood);else T.L=T.L.mood===m0?T.L:lookOf(W.map,m0);[AIR[3],AIR[80],AIR[81]]=g.air;t.dirt.forEach((v,i)=>AIR[24+i]=v);T.tend(9);T.P.length=0;App.quake=0;this.look_=null;T.paper?.all();
    // the truck goes down in the same spot. If it was on its side, that's how it comes back
    for(const[x,z,...lie]of g.felled||[]){const k=W.treesNear(x,z,.2)[0];if(k)T.fell(k,{lie})}if(g.cut)Saw.read(g.cut);
    if(g.fire?.lit)F?.relight(g.fire.lit);
    W.feel(t.x,t.z);S.near=[];const same=S.as(t.b);if(!same){S.place(t.x,t.z,t.a,t.q?0:1.4);if(t.q)S.lie(t.q)}Object.assign(S,t.s);t.w.forEach((w,i)=>S.wheels[i]&&Object.assign(S.wheels[i],w));t.ax.forEach((a,i)=>S.axles[i]&&Object.assign(S.axles[i],a));t.u.forEach((u,i)=>{if(S.units[i]){S.units[i].range=Math.min(u.range,S.units[i].u.cases.length-1);S.units[i].gear=1;for(const k of['bent','gone','trued','warm','blown'])if(u[k])S.units[i][k]=u[k];if(u.lost)S.units[i].lost=Object.fromEntries(u.lost.split(',').map(k=>[k,true]))}});if(t.fr)[S.bow,S.lean,S.plated=0]=t.fr;S.setPsi(t.psi);if(S.dead)S.units.forEach(u=>u.we=0);if(same)S.sit(.15);
    this.wheel=S.wheels[H.wheel]||null;this.holed=S.wheels[H.holed]||null;if(g.planks)T.boards(g.planks.at,g.planks.ux,g.planks.uz,g.planks.c);
    Object.assign(this.run,H.run,{line:Keep.unpack(H.run.line)});Object.assign(App.D,H.d,{saved:H.run.time,lineAt:null});App.goal=H.to?{x:H.to[0],z:H.to[1]}:null;this.log=H.log;this.nextKeep=this.run.time+3}
});
