// does the ground coming up under a parked truck throw it? Parks one in washouts, on berms and on logs, does the digging the way you would from the Get out menu, and drops a tree and a slide on it too. node dev/heave.mjs [DIR]   env TRUCK=id for a different one
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=9800+Math.floor(Math.random()*90),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'];
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),p=await(await b.newContext({viewport:{width:852,height:393},hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(180000);let bad=0;
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));
const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',n,x)};
await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',null,{timeout:240000});await p.evaluate('App.frozen=App.fast=true;1');
const on=await p.evaluate(async id=>{const nap=ms=>new Promise(r=>setTimeout(r,ms));Career.S=null;await Career.enter();await nap(900);const S=Career.S,j=JOBS.find(q=>q.id==='plugged')||JOBS[1];for(const q of JOBS){if(q.id===j.id)break;S.done[q.id]??={mins:60,net:300,broke:'',at:1}}S.step='work';const t=TRUCKS.find(t=>t.id===id)||{id:'c-test',price:0,build:normalize(buildOf(PLATFORMS.find(p=>p.id===id)))};S.rigs=[Career.record(t)];S.rig=t.id;S.cash=1500;S.gear=['tools','shovel','saw'];Career.save?.();
  $('talk').hidden=true;document.body.classList.remove('talking');$('camp').hidden=true;document.body.classList.remove('camp');for(let i=0;i<60&&App.mode==='load';i++)await nap(50);await nap(600);await Career.go(j);const J=App.job;if(!J)return App.mode;J.pack=['tools','shovel','saw'];Hands.held=true;
  const held={throttle:0,brake:1,steer:0,park:true,reel:0};window.tick=n=>{for(let i=0;i<n;i++){App.step(1/60,held);App.trail.tend(1/60)}};
  // nose down in it, dug in the way it would be after somebody drove in and gave up. back: metres short of the middle
  window.nose=(h,back,turn=0)=>{const W=App.world,T=App.trail,x=h.x-h.ux*back,z=h.z-h.uz*back;for(let i=0;i<60;i++)T.slid(W.follow(x,z,60));App.sim.near=[];App.sim.place(x,z,Math.atan2(h.ux,h.uz)+turn,1);tick(90);App.D.rolled=0};
  // watch it for three seconds, starting with whatever go does. up: how far it got over where it ended, v: the fastest it went up, tip: how close to upside down it got
  window.watch=async go=>{const S=App.sim,c=S.ch,y0=c.x[1],n0=App.run.broke.length,d0=App.run.dents||0;let hi=y0,v=0,tip=1;const t0=performance.now();await go();const ms=performance.now()-t0;for(let i=0;i<180;i++){tick(1);hi=Math.max(hi,c.x[1]);v=Math.max(v,Math.abs(c.v[1]));tip=Math.min(tip,c.R[4])}const W=App.world,low=Math.min(...S.wheels.map(w=>w.c[1]-w.ax.a.wheel.R-W.ground(w.c[0],w.c[2])));return{rose:+(c.x[1]-y0).toFixed(2),over:+(hi-Math.max(y0,c.x[1])).toFixed(2),v:+v.toFixed(2),tip:+tip.toFixed(2),dents:(App.run.dents||0)-d0,low:+(S.P.lanes?/* a track bridges dips, so its road wheels aren't a tire you can measure down from */Math.min(0,low+.18):low).toFixed(2),ms:Math.round(ms),still:Math.hypot(...c.v)<.1}};
  window.press=re=>async()=>{J.out(false);J.out(true);const b=[...$('out').querySelectorAll('button.opt')].find(b=>!b.disabled&&re.test(b.querySelector('b').textContent));if(!b)throw Error('no button like '+re+': '+$('out').textContent.slice(0,300));b.click();for(let i=0;i<400&&J.busy;i++)await nap(5)};return true},process.env.TRUCK||'c-xj');
ok('in a job with a shovel and a saw',on===true,on===true?'':on);
// a washout, a berm or a log of our own, on a flat enough stretch, with the truck on it
const fine=r=>r.over<.06&&r.v<1&&r.tip>.55&&!r.dents&&r.low>-.12&&r.still;
const once=async(name,make,back,turn,go,good=fine)=>{let r;try{r=await p.evaluate(async([make,back,turn,go])=>{const J=App.job,W=App.world,R=W.roads[0];window.spot=(window.spot||40)+34;const s=spot,h=eval(make);if(back!=null)nose(h,back,turn);App.run.dents=0;return watch(eval(go))},[make,back,turn,go])}catch(e){r={err:e.message.slice(0,300)}}ok(name,!r.err&&good(r),JSON.stringify(r))};
const dig=(a,b)=>`(()=>{const h=W.harm(R,{t:'gully',s,a:${a},b:${b},k:0});J.T.redo(h.x,h.z,10,true);return h})()`;
console.log('ramping a washout with the truck in it');
for(const[a,w,back,turn]of[[1.5,1.7,1.9,0],[1.5,1.7,1.4,.5],[1.1,1.4,1.6,-.4],[1.5,2.2,0,0],[1.5,1.7,0,1.57]])await once(`${a} m deep, ${back} m back, turned ${turn}`,dig(a,w),back,turn,'press(/^Ramp/)');
await once('and again, deeper in',dig(1.5,1.7),1.4,0,"async()=>{await press(/^Ramp the/)();await press(/^Ramp it/)()}");
console.log('the rest of what you can do with your hands');
await once('knock a berm down from on top of it',`(()=>{const h=W.harm(R,{t:'berm',s,a:.8,b:1.35});J.T.redo(h.x,h.z,10,true);return h})()`,.3,0,'press(/^Knock/)');
await once('saw up the log it’s sitting on',`J.treeDown(R,s,{fat:.2,quiet:1})`,1.2,0,'press(/^Saw the tree/)');
console.log('things that happen to it');
await once('a tree lands across the road it’s on',`W.on_(R,s)`,0,0,`async()=>{J.treeDown(R,s,{fat:.25})}`,r=>r.over<.15&&r.v<1.6&&r.tip>.55&&r.low>-.12);
await once('a slide comes down over it',`W.on_(R,s)`,0,0,`async()=>{const h=W.harm(R,{t:'slide',s,b:5});J.T.redo(h.x,h.z,17)}`,r=>r.over<.15&&r.v<1.6&&r.tip>.5);
ok('close the game while it’s still coming up, and it comes back on top of the ground',await p.evaluate(()=>{const J=App.job,W=App.world,S=App.sim,R=W.roads[0],s=spot+=34,h=W.on_(R,s);nose(h,0);const q=W.harm(R,{t:'slide',s,b:5});J.T.redo(q.x,q.z,17,true);if(!W.slack)return false;Keep.write(J);const t=JSON.parse(localStorage.getItem('line-job')).truck;while(W.slack)W.ease(.1);const same=S.as(t.b);if(!same)S.place(t.x,t.z,t.a,1.4);let v=0;for(let i=0;i<60;i++){tick(1);v=Math.max(v,Math.abs(S.ch.v[1]))}return!same&&v<1}));
ok('nothing went wrong in the page',!errs.length,errs.slice(0,3).join(' | '));
console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
