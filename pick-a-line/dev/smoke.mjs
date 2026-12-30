// engines that breathe, stall and get hurt, and what that looks like out the tailpipe. node dev/smoke.mjs [DIR]. ONLY=paper or game does one part. ONLY=cost prints what the smoke costs to draw
import vm from 'vm';import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {spawn} from 'child_process';
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),only=process.env.ONLY,part=k=>only?only===k:k!=='cost';let bad=0;
const ok=(t,v,x='')=>{if(v!==true)bad++;console.log(v===true?'  ok  ':' FAIL ',t,x,v===true||v===false?'':JSON.stringify(v)?.slice(0,400))};

if(part('paper')){
  const c=vm.createContext({console,Math,performance,structuredClone,atob,window:{},document:{},localStorage:{getItem(){return null}},module:undefined}),read=f=>fs.readFileSync(site+'/'+f,'utf8'),cut=(f,a,b)=>{const t=read(f),i=t.indexOf(a);return t.slice(i,b?t.indexOf(b,i):t.indexOf('\n',i))};
  vm.runInContext([...['physics.js','axle.js','frame.js','box.js','tire.js','brake.js','cool.js','steer.js','forge.js','guess.js','rigs.js','suspend.js','tow.js','garage.js','parts.js','words.js','terrain.js','story.js'].map(read),cut('career.js','const PIECETIER','const Career='),read('open.js'),'class Job{'+cut('job.js','warmth(){')+'}',cut('job.js','const mercury')].join('\n').replace(/^"use strict";/gm,'')+'\nObject.assign(this,{ENGINES,PLATFORMS,GARAGE,TRUCKS,buildOf,normalize,toPhysics,Sim,HZ,mercury});',c);
  const{ENGINES,PLATFORMS,GARAGE,TRUCKS,buildOf,normalize,toPhysics,Sim,HZ,mercury}=c;
  const flat=(sea=null)=>({sea,top:1e6,gx:0,gz:0,water:null,ground(){return 0},surface(){return 1},isWater(){return false}}),wall=(z0,h)=>({...flat(),ground(x,z){this.gx=this.gz=0;const u=(z-z0)/.12;if(u<=0)return 0;if(u>=1)return h;this.gz=h/.12;return h*u},surface(){return 0}});
  const build=id=>structuredClone(GARAGE.find(g=>g.id===id)?.versions.at(-1).build||TRUCKS.find(t=>t.id===id)?.build||buildOf(PLATFORMS.find(p=>p.id===id))),phys=b=>toPhysics(normalize(b)),motor=(name,mods)=>{const b=build('xj');b.engine=structuredClone(ENGINES.map(e=>e[1]).find(e=>e.name===name));if(mods)b.engine.mods=mods;return phys(b)};
  const mk=(p,w=flat(),amb=20)=>{const s=new Sim(p,w);s.place(0,0,0,1);s.amb=amb;s.temp=88;return s},go=(s,secs,ctl,each)=>{for(let i=0,n=Math.round(secs*HZ);i<n;i++){s.step(typeof ctl==='function'?ctl(i/HZ):ctl);if(each&&i%64===0)each(i/HZ)}return s},said=(s,k)=>s.events.filter(e=>e[0]===k);
  const SIT={throttle:0,brake:1,steer:0},GO={throttle:1,brake:0,steer:0},mph=s=>Math.hypot(s.ch.v[0],s.ch.v[2])*2.237,r1=v=>+v.toFixed(1),r2=v=>+v.toFixed(2);

  console.log('soot');{
    // floor it from a stop in high range. most: the blackest it gets. late: what's left after it's wound up
    const stomp=(name,mods)=>{const s=mk(motor(name,mods)),e=s.units[0];e.range=e.u.cases.length-1;go(s,.6,SIT);let most=0,when=0,late=0;go(s,6,GO,t=>{if(e.puff.soot>most){most=e.puff.soot;when=t}if(t>5)late=Math.max(late,e.puff.soot)});return{most,when,late}},D=['12-valve Cummins','OM617 turbo diesel','Cummins 4BT','Duramax LB7','1.9 TDI','Power Stroke 7.3'],rows=D.map(n=>[n,stomp(n),stomp(n,['tune'])]);
    console.log('       '+rows.map(([n,a,b])=>`${n} ${r1(a.most)}, turned up ${r1(b.most)}`).join('. '));
    ok('every turbo diesel throws a little when you step on it',rows.every(r=>r[1].most>.4&&r[1].most<2));ok('and rolls coal with the pump turned up',rows.every(r=>r[2].most>r[1].most*1.8),rows.map(r=>r1(r[2].most/r[1].most)+'x').join(' '));
    ok('a stock one cleans up once the boost’s in',rows.every(([,a])=>a.late<a.most*.6),rows.map(([,a])=>`${r1(a.most)} to ${r1(a.late)}`).join(', '));
    const gas=['Jeep 4.0','Ford 351'].map(n=>stomp(n).most),na=['Kubota V2403','Detroit 6.2 diesel'].map(n=>stomp(n).most);ok('gas doesn’t smoke at all',gas.every(v=>v<.05),gas.map(r2).join(' '));ok('a diesel without a turbo only hazes',na.every(v=>v>.05&&v<1.4),na.map(r1).join(' '))}

  console.log('air');{
    const at=(p,sea,x=.5)=>{const s=mk(p,flat(sea),16);go(s,.2,SIT);const e=s.units[0];e.dyno(e.u.wR*x);e.psi=e.full;return e.torqueAt(e.u.wR*x)},gas=motor('Jeep 4.0'),tur=motor('12-valve Cummins'),lose=p=>1-at(p,8000/3.281)/at(p,0);
    ok('a motor without a turbo loses 3 percent for every thousand feet',Math.abs(lose(gas)/8-.03)<.008,(lose(gas)*100).toFixed(0)+'% at 8,000 ft');ok('one with a turbo loses less than half that',lose(tur)<lose(gas)*.5,(lose(tur)*100).toFixed(0)+'%');
    // from an idle, foot to the floor in neutral gear. how long the turbo takes, and what it's got before then
    const s=mk(tur),e=s.units[0];e.range=e.u.cases.length-1;go(s,1,SIT);let t90=0;go(s,5,GO,t=>{if(!t90&&e.psi>e.full*.9&&e.full>2)t90=t});ok('a turbo takes a second or two to wake up',t90>.5&&t90<4,r1(t90)+' s');const w=e.u.wR*.5;e.dyno(w);e.psi=0;const none=e.torqueAt(w);e.psi=e.full;ok('and it pulls some before then',none>e.torqueAt(w)*.35&&none<e.torqueAt(w)*.9,(none/e.torqueAt(w)*100).toFixed(0)+'%');
    ok('the weather’s the same whether you’re on a job or not',mercury({hour:'midday',sky:'clear'},'red')===33&&mercury({hour:'midday',sky:'clear'},'idaho')===16&&mercury({hour:'midday',sky:'clear'},'snow')<0&&mercury({hour:'night',sky:'deep'},'idaho')===-9)}

  console.log('stalling');{
    const stick=['toyota','f150','willys'];
    // up to nine miles an hour, and then an 18 inch ledge. Third, if you're the one shifting
    const hit=(id,auto)=>{const s=mk(phys(build(id)),wall(18,.45)),e=s.units[0];e.auto=auto;e.range=e.u.cases.length-1;e.gear=1;s.events=[];go(s,12,t=>{if(!auto)e.gear=t<1.5?1:t<3?2:3;return{throttle:mph(s)<9?.45:.12,brake:0,steer:0}});return s},you=stick.map(id=>hit(id,false)),it=stick.map(id=>hit(id,true));
    ok('shift for yourself and a ledge in third kills it',you.every(s=>said(s,'stall').some(e=>e[2]==='lug')),you.map((s,i)=>stick[i]+' '+said(s,'stall').length).join(', '));ok('let the truck do it and it doesn’t',it.every(s=>!said(s,'stall').length),it.map((s,i)=>stick[i]+' '+said(s,'stall').length).join(', '));
    const s=mk(phys(build(stick[0]))),e=s.units[0];go(s,1,SIT);e.quit('lug');go(s,2,SIT);ok('it stays dead till you touch the gas',!!e.off&&e.we<5);let t0=0;go(s,3,{throttle:.3,brake:1,steer:0},t=>{if(!e.off&&!t0)t0=t});ok('then it catches in under two seconds',!e.off&&t0>.3&&t0<2,r1(t0)+' s');
    const calm=[...GARAGE.map(g=>g.id),...PLATFORMS.map(p=>p.id)].filter(id=>{const s=mk(phys(build(id))),e=s.units[0];if(!e.u.lungs)return false;go(s,2,SIT);go(s,3,{throttle:.6,brake:0,steer:0});go(s,2.5,SIT);return said(s,'stall').length||e.off||e.we<e.u.idle*.6});ok('nothing in the garage stalls from driving off and stopping',!calm.length,calm.join(', '))}

  console.log('carburetors, and landing on your lid');{
    // held at an angle by hand. nose: 1 is nose up
    const held=(id,deg,secs,throttle)=>{const s=mk(phys(build(id))),e=s.units[0],a=deg*Math.PI/180,b=e.breathe.bind(e);e.neutral=true;s.events=[];e.breathe=dt=>{const R=s.ch.R,k=[R[4],R[5]];R[4]=Math.cos(a);R[5]=Math.sin(a);b(dt);[R[4],R[5]]=k};let most=0;go(s,secs,{throttle,brake:1,steer:0},()=>most=Math.max(most,e.puff.soot));e.breathe=b;return{s,e,most}};
    const all=[...GARAGE.map(g=>g.id),...PLATFORMS.map(p=>p.id)],carb=all.filter(id=>new Sim(phys(build(id)),flat()).units[0].u.lungs?.tilt),inj=all.filter(id=>{const k=new Sim(phys(build(id)),flat()).units[0].u.lungs;return k&&!k.tilt});ok('some have carburetors and some don’t',carb.length>1&&inj.length>4,`${carb.length} and ${inj.length}`);
    const C=carb[0],lean=new Sim(phys(build(C)),flat()).units[0].u.lungs.tilt;ok('fine at 20 degrees',held(C,20,5,0).e.flood<.05,`${C}, which takes ${lean}`);const a=held(C,lean+14,7,0),b=held(C,lean+14,7,.35);ok('too far and it floods, and dies when you lift',a.e.off==='flood');ok('keep your foot in it and it stumbles along',!b.e.off&&b.e.miss>.2,'missing '+r2(b.e.miss));ok('and smokes black',b.most>.02,r2(b.most));
    ok('injection doesn’t care',inj.slice(0,4).every(id=>{const r=held(id,55,6,0);return!r.e.off&&!r.e.flood}));go(a.s,12,{throttle:.4,brake:1,steer:0});ok('back on its wheels, it’ll start again',!a.e.off);
    const s=mk(phys(build('xj'))),e=s.units[0];go(s,1,SIT);const b0=e.breathe.bind(e);let up=-1;e.breathe=dt=>{const R=s.ch.R,k=R[4];R[4]=up;b0(dt);R[4]=k};go(s,4,SIT);const oily=s.oily;ok('upside down, it quits',e.off==='over',said(s,'stall').length+' stall');ok('and the oil’s where it shouldn’t be',oily>20,r1(oily));up=1;go(s,3,{throttle:.3,brake:1,steer:0});const blue=e.puff.oil;ok('it smokes blue once it’s back up',!e.off&&blue>1,r1(blue));go(s,45,{throttle:.3,brake:1,steer:0});ok('till it’s burned it all off',s.oily<.1&&e.puff.oil<.05,r2(e.puff.oil))}

  console.log('cooking it');{
    const s=mk(phys(build('cherokee'))),e=s.units[0],top=s.P.rad?.boil||121,hot=(secs,over)=>go(s,secs,()=>{s.temp=top+over;return SIT});go(s,1,SIT);hot(12,4);ok('a quick boil does it no harm',!e.blown);let t=12;while(!said(s,'cooking').length&&t<200){hot(1,4);t++}const warned=t;while(!e.blown&&t<400){hot(1,4);t++}
    ok('keep it there and you get a warning, and then the head gasket goes',said(s,'cooking').length===1&&said(s,'gasket').length===1&&t>warned+8,`${warned} s, then ${t} s`);s.temp=90;go(s,1,SIT);ok('it’s down on power, but it runs',!e.off&&e.well<.95&&e.well>.6,(e.well*100).toFixed(0)+'%');
    ok('white smoke, and plenty of it',e.puff.steam>.45,r1(e.puff.steam));const w0=s.cool;go(s,60,()=>{s.temp=90;return SIT});ok('it keeps losing water',s.cool<w0-.08&&s.cool>.2,`${r2(w0)} to ${r2(s.cool)}`)}

  console.log('cold mornings, and the last of the tank');{
    const fog=amb=>{const s=mk(phys(build('cherokee')),flat(),amb);go(s,1.5,SIT);return s.units[0].puff.fog};ok('you can see it breathe when it’s cold, and not when it isn’t',fog(16)===0&&fog(-5)>.02&&fog(-25)>fog(-5),[16,-5,-25].map(fog).map(r2).join(', '));
    const s=mk(phys(build('toyota'))),e=s.units[0];go(s,1,SIT);let miss=0;s.burn=s.had*.9985;go(s,60,{throttle:.8,brake:0,steer:0},()=>miss+=e.miss>.5);ok('it coughs before it runs dry',miss>4&&s.dead,miss+' coughs')}
}

if(part('game')||part('cost')){
  const{chromium}=createRequire('/opt/npm-tools/')('playwright'),port=9900+Math.floor(Math.random()*90),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
  const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'],b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),p=await(await b.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true})).newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));p.on('console',m=>m.type()==='error'&&!/GL Driver|ERR_|Failed to load/.test(m.text())&&errs.push(m.text().slice(0,300)));await p.route(/googleapis|gstatic/,r=>r.abort());
  for(const f of['mock.js','mine.js'])await p.addInitScript(fs.readFileSync(new URL('./'+f,import.meta.url),'utf8'));await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});await p.evaluate('App.frozen=App.fast=true;1');
  await p.evaluate(()=>{
    window.SIT_={throttle:0,brake:1,steer:0,park:true,reel:0};window.GO_={throttle:1,brake:0,steer:0,park:false,reel:0};
    // drive without drawing it. Only the smoke's own sums get done, and the picture's left out
    window.run_=(secs,ctl,each)=>{const r=App.gl.render;App.gl.render=()=>{};for(let i=0;i<secs*30;i++){App.step(1/60,ctl);App.step(1/60,ctl);App.draw(1/30);each&&each()}App.gl.render=r;return 1};
    window.off_=async()=>{if(App.mode!=='garage'){App.leave();for(let i=0;i<900&&!(App.mode==='garage'&&$('loading').classList.contains('gone'));i++)await new Promise(r=>setTimeout(r,60))}};
    window.go_=async(rig,map='yard',hour='midday.clear')=>{await off_();Shop.pick(rig);App.setMap(map,'cedar');App.setHour(hour);await App.drive();App.frozen=true;run_(1.2,SIT_);return App.mode==='drive'};
    // a fixed amount of it, whatever the motor thinks
    window.fake_=q=>{for(const e of App.sim.units)if(e.u.lungs)e.breathe=()=>Object.assign(e.puff,q)};window.COAL_={soot:5,oil:0,raw:0,steam:0,fog:0,flow:.24,hot:1.5};window.said_=()=>[...$('toast').children].map(e=>e.textContent).join(' | ');window.smoke_=()=>App.trail.smoke});
  const ev=(t,f,...a)=>p.evaluate(f,...a).then(v=>ok(t,v),e=>ok(t,e.message.slice(0,300)));

  if(part('game')){
    console.log('every truck’s pipe');const ids=await p.evaluate('[...GARAGE,...TRUCKS].map(g=>g.id).filter(id=>Shop.rigs?.some?.(r=>r.id===id)??true)').catch(()=>[]);
    // on the stand: where the smoke says the pipe ends has to be where a pipe got drawn
    await ev('the smoke starts at the end of a pipe that’s really there',async()=>{const out=[],m=new T.Matrix4(),A=new T.Vector3(),seen=new Set();let n=0;for(const g of[...GARAGE.map(g=>[g.id,g.versions.at(-1).build]),...TRUCKS.map(t=>[t.id,t.build]),...PLATFORMS.map(p=>[p.id,buildOf(p)])]){const o=normalize(structuredClone(g[1]));if(!/^(gas|diesel|propane)$/.test(o.engine.kind)&&!toPhysics(o).units?.[0]?.lungs)continue;if(seen.has(g[0]))continue;seen.add(g[0]);const v=new RigView(o,toPhysics(o)),t=tips(v);n++;v.root.updateMatrixWorld(true);let ok=true;for(const q of t){let near=9;const c=new T.Vector3(...q.p);v.root.traverse(k=>{if(!k.isMesh||!k.geometry?.attributes.position)return;const P=k.geometry.attributes.position;m.copy(k.matrixWorld);const step=Math.max(1,P.count>4e5?2:1);for(let i=0;i<P.count;i+=step){A.fromBufferAttribute(P,i).applyMatrix4(m);const d=(A.x-c.x)**2+(A.y-c.y)**2+(A.z-c.z)**2;if(d<near)near=d}});if(!(Math.sqrt(near)<.09)||!q.p.every(Number.isFinite))ok=Math.sqrt(near).toFixed(2)}if(ok!==true)out.push(g[0]+' '+ok);v.free?.()}window.n_=n;return out.length?out.join(', '):true});
    console.log('       '+await p.evaluate('n_')+' trucks');

    console.log('driving');ok('off we go in a gas truck',await p.evaluate('go_("f150")'));
    await ev('one that’s fine draws nothing, and has its smoke ready for the day it does',()=>{run_(3,{...GO_,throttle:.7});return!!smoke_()?.cards&&!smoke_().cards.visible&&!smoke_().live.length||[smoke_()?.live.length,App.sim.units[0].puff]});
    await ev('blow the head gasket and it steams, the Fix button comes up, and it’s an hour and a half to fix',async()=>{$('toast').replaceChildren();App.sim.units[0].pop();run_(3,SIT_);const s=smoke_();if(!s?.cards?.visible||!s.live.length)return'no smoke';if(!/head gasket/.test(said_()))return said_();const S=App.sim;if(!(S.cool<.9))return'cool '+S.cool;const t=App.run.time;App.act.fix();const m=(App.run.time-t)/60;return!App.sim.units[0].blown&&m>=94||[m,App.sim.units[0].blown]});
    await ev('a different load doesn’t fix it, and neither does fixing the gearbox',()=>{const o=normalize(structuredClone(Shop.o)),u=App.sim.units[0];u.pop();App.reload({o,P:toPhysics(o)});const v=App.sim.units[0],kept=v!==u&&v.blown===1;v.lost={2:true};const t=App.run.time;App.act.fix();const m=Math.round((App.run.time-t)/60);return kept&&m>=95+190&&!v.blown||[kept,m,v.blown]});
    await ev('and once it’s fixed the air clears',()=>{run_(16,SIT_);const s=smoke_();return!s.live.length&&!s.cards.visible||s.live.length});
    await ev('it says STALL when it quits, and starts when you touch the gas',()=>{$('toast').replaceChildren();const w=[],r=Dash.word;Dash.word=(c,t,...a)=>{w.push(t);return r.call(Dash,c,t,...a)};App.sim.units[0].quit('lug');run_(1,SIT_);const said=said_();run_(2.2,{...SIT_,throttle:.4});Dash.word=r;return w.includes('STALL')&&/Stalled it/.test(said)&&!App.sim.units[0].off||[w[0],said,App.sim.units[0].off]});
    await ev('under water it only bubbles',()=>{const w=App.world,s=smoke_(),k=[w.water,w.isWater,w.level];fake_(COAL_);w.water=99;w.isWater=()=>true;w.level=()=>99;s.clear();for(let i=0;i<20;i++)s.blow(1/30,App.sim,App.view);const n=s.live.length;[w.water,w.isWater,w.level]=k;return n===0||n});

    console.log('coal');ok('a diesel',await p.evaluate('go_("xj")'));ok('has its smoke ready before you set off',await p.evaluate('!!smoke_()?.cards'));
    await ev('turn the pump up, step on it, and it goes black',()=>{const e=App.sim.units[0];e.u.lungs.stop=1.7;e.u.lungs.rich*=1.3;let most=0;run_(2,GO_,()=>most=Math.max(most,e.puff.soot));const s=smoke_();return most>1.5&&s.cards.visible&&s.live.length>6||[most,s.live.length]});
    // the two things that made it flicker: every puff got cut from somewhere else in the fluff every frame, and new ones popped out of the pipe whole. So with the same smoke coming out the whole time, look at every frame
    await ev('nothing in it flickers: a puff keeps the piece it was cut from, and the stream off the pipe holds steady',()=>{const s=smoke_(),r=App.gl.render,A=[0,0,0],was=new Map(),one=()=>{App.step(1/60,SIT_);App.draw(1/60)};let cut=0,puffs=0,worst=0,last=0;App.gl.render=()=>{};s.clear();fake_({...COAL_,soot:2});for(let i=0;i<150;i++)one();
      for(let i=0;i<150;i++){one();for(const q of s.live){const k=was.get(q);if(k&&q.t>k[0]){puffs++;if(Math.abs(q.ox-k[1])+Math.abs(q.oy-k[2])+Math.abs(q.oz-k[3])>1e-6)cut++}was.set(q,[q.t,q.ox,q.oy,q.oz])}
        // how much smoke there is by the pipe, going by what got sent to the graphics chip
        App.sim.ch.at(tips(App.view)[0].p,A);const o=s.b.array;let near=0;for(let j=0;j<s.g.instanceCount*20;j+=20)near+=o[j+7]*o[j+3]*Math.hypot(o[j+4],o[j+5],o[j+6])*Math.exp(-2*((o[j]-A[0])**2+(o[j+1]-A[1])**2+(o[j+2]-A[2])**2));if(i)worst=Math.max(worst,Math.abs(near-last)/Math.max(near,last));last=near}
      App.gl.render=r;return puffs>500&&!cut&&worst<.05||[puffs,cut,worst]});
    await ev('it blows around fine where the land’s burnt and nothing’s lit',()=>{const w=App.world,k=w.burn,s=smoke_();fake_(COAL_);w.burn=true;try{run_(1,SIT_)}finally{w.burn=k}return s.live.length>3&&s.live.every(p=>Number.isFinite(p.x+p.z))||s.live.length});
    for(const q of[0,1,2])await ev(`never costs more than it’s allowed, on ${['Low','Medium','High'][q]}`,q=>{App.setGfx({...App.gfx,shade:q});fake_({...COAL_,soot:30,steam:20,flow:.5});const s=smoke_();s.clear();let worst=0,most=0,cards=0;const look=()=>{worst=Math.max(worst,s.cost);most=Math.max(most,s.live.length);cards=Math.max(cards,s.g.instanceCount)};run_(5,SIT_,look);
      // and standing in the middle of it
      const c=App.cam,A=[0,0,0];App.sim.ch.at([0,.4,-App.sim.P.tail-3],A);for(let i=0;i<40;i++){App.step(1/60,SIT_);c.position.set(A[0],A[1]+.5,A[2]);c.lookAt(...App.sim.ch.x);c.updateMatrixWorld();App.trail.update(1/60,App.sim,App.view,c);look()}return worst<=REACH[q][0]*1.02&&most<=REACH[q][2]&&cards<=64||[worst,most,cards]},q);
    await ev('it draws in one go, with the shader the phone gets',()=>{App.setGfx({...App.gfx,shade:2});const s=smoke_(),i=App.gl.info,n=on=>{s.cards.visible=on;i.autoReset=false;i.reset();App.gl.render(App.trail.scene,App.cam);i.autoReset=true;return i.render.calls};run_(1,SIT_);n(false);const a=n(false),b=n(true);return b-a===1&&App.gl.getContext().getError()===0||[a,b]});
    await ev('if the math blows up, the smoke’s fine again as soon as the truck is',()=>{const s=smoke_(),S=App.sim,x=S.ch.x[0],go=n=>{for(let i=0;i<n;i++)s.update(1/30,S,App.view,App.cam)};fake_(COAL_);go(30);S.ch.x[0]=NaN;go(4);S.ch.x[0]=x;go(20);const l=s.live;return l.length>3&&l.every(p=>Number.isFinite(p.x+p.y+p.z+p.r+p.L+p.ox+p.oy+p.oz+p.sun+p.dim+p.all))||[l.length,l.find(p=>!Number.isFinite(p.x+p.ox+p.dim))]});
    await ev('nothing piles up behind it',()=>{const s=smoke_(),i=App.gl.info.memory,a=[i.geometries,i.textures],m=s.spare.length+s.live.length;run_(8,GO_);return s.spare.length+s.live.length<=REACH[2][2]+1&&i.geometries-a[0]<40&&App.trail.scene.children.filter(c=>c===s.cards).length===1||[m,s.spare.length+s.live.length]});

    console.log('put away and brought back');
    await ev('cold ground: they all breathe',async()=>{const v=await go_('willys','snow','midday.clear');run_(2,SIT_);const s=smoke_();return v&&App.sim.amb<0&&s?.cards?.visible&&App.sim.units[0].puff.fog>.01||[App.sim.amb,App.sim.units[0].puff]});
    await ev('a different map puts the old smoke away',async()=>{const s=smoke_();await go_('xj','yard','midday.clear');return smoke_()!==s&&s.cards===null&&!!smoke_()?.cards||[smoke_()===s,!!s.cards]});
    await ev('the manual has a page on the smoke and one on stalling, for every truck',()=>{const out=[];Book.open();for(const id of['smoke','stall']){Book.show(id);if(!$('book').textContent.includes(MANUAL.flatMap(s=>s[1]).find(m=>m.id===id)?.name))out.push('won’t open '+id)}for(const k of['black','blue','white','cold']){Fig.smoke(document.createElement('canvas').getContext('2d'),1,k,Object.assign((n,to)=>to,{sum:()=>1}))}Book.index();[...$('bookt').querySelectorAll('button')].at(-1).click();for(const id of['smoke','stall']){const g=MANUAL.flatMap(s=>s[1]).find(m=>m.id===id);if(!g){out.push('no '+id);continue}for(const r of GARAGE){const o=normalize(structuredClone(r.versions.at(-1).build)),t=g.mine(o,toPhysics(o));if(!t||/undefined|NaN/.test(t))out.push(r.id+' '+t)}}return!out.length||out.join(', ')});
  }
  ok('no errors',!errs.length,[...new Set(errs)].slice(0,3).join(' | '));await b.close();sv.kill();
}
console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
