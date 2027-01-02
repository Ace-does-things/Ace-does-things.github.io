// the three plugged pipes: is there water sitting behind each one, does the real button dig it out and let the water through, and is it all still that way after you close the game? node dev/dig.mjs [DIR]   env SHOT=dir for pictures, TALL=1 for a phone held upright
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=9700+Math.floor(Math.random()*90),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'],viewport=process.env.TALL?{width:393,height:852}:{width:852,height:393};
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),p=await(await b.newContext({viewport,hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(180000);let bad=0;
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));
const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',n,x)},shot=async n=>{if(process.env.SHOT){await p.evaluate('for(let i=0;i<5;i++)App.draw(.03);1');await p.screenshot({path:`${process.env.SHOT}/${n}.png`})}};
const open=async()=>{await p.goto(`http://localhost:${port}/page.html?${Math.random()}#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',null,{timeout:240000});await p.evaluate(()=>{App.frozen=App.fast=true;const held={throttle:0,brake:1,steer:0,park:true,reel:0};window.nap=ms=>new Promise(r=>setTimeout(r,ms));
  window.tick=n=>{for(let i=0;i<n;i++){App.step(1/60,held);App.trail.tend(1/60)}};
  // park just short of a pipe and wait for the ground around it
  window.park=i=>{const d=App.world.drains[i],h=d.h,W=App.world,x=h.x-h.ux*6,z=h.z-h.uz*6;for(let i=0;i<200;i++)App.trail.slid(W.follow(x,z,60));App.sim.near=[];App.sim.place(x,z,Math.atan2(h.ux,h.uz),1);App.D.rolled=0;tick(90);for(let j=0;j<80&&!d.built;j++){App.trail.slid(W.follow(x,z,60));App.draw(.05);tick(3)}return d.built};
  // the ground at the mouth, how deep the water is there, and how deep it is at a few spots down the far side
  window.look=i=>{const d=App.world.drains[i],W=App.world,m=d.in,x=m.lx+m.ux*.35,z=m.lz+m.uz*.35,wet=(x,z)=>{const l=W.level(x,z);return l>-1e5?Math.max(0,l-W.ground(x,z)):0},own=d.path.filter(q=>q.k>.75)/* the last few feet of it soak into the ground */;return{floor:+W.ground(x,z).toFixed(2),pond:+wet(d.bx,d.bz).toFixed(2),out:own.length?own.filter((q,i)=>i%5===2).map(q=>+wet(q.x,q.z).toFixed(2)):null,top:+W.level(d.bx,d.bz).toFixed(2),t:d.t>=0,k:d.k}}})};
await open();
const on=await p.evaluate(async()=>{Career.S=null;await Career.enter();await nap(900);const S=Career.S,j=JOBS.find(q=>q.id==='plugged');for(const q of JOBS){if(q.id===j.id)break;S.done[q.id]??={mins:60,net:300,broke:'',at:1}}S.step='work';const t=TRUCKS.find(t=>t.id==='c-xj');S.rigs=[Career.record(t)];S.rig=t.id;S.cash=1500;S.gear=['tools','shovel','saw'];Career.save?.();
  $('talk').hidden=true;document.body.classList.remove('talking');$('camp').hidden=true;document.body.classList.remove('camp');for(let i=0;i<60&&App.mode==='load';i++)await nap(50);await nap(600);await Career.go(j);const J=App.job;if(!J)return App.mode;J.pack=['tools','shovel','saw'];Hands.held=true;return App.world.drains?.length});
ok('three pipes are plugged',on===3,on);
const was=[];
for(const i of[0,1]){const built=await p.evaluate(i=>park(i),i),a=await p.evaluate(i=>look(i),i);ok(`pipe ${i+1}: water’s sitting behind it and none’s coming out`,built&&a.pond>.1&&!a.t,JSON.stringify(a));
  const r=await p.evaluate(async()=>{const J=App.job;App.fast=false;const c=App.sim.ch,y=c.x[1];J.out(false);J.out(true);const b=[...$('out').querySelectorAll('button.opt')].find(b=>!b.disabled&&/^Dig out the pipe/.test(b.querySelector('b').textContent));if(!b)return{none:$('out').textContent.slice(0,200)};b.click();return{peek:!!App.peek,y}});ok('the button’s there, and it goes and looks',r.peek,JSON.stringify(r));
  let n=0,v=0;for(;;){const s=await p.evaluate(()=>{const J=App.job;tick(2);return{busy:!!J.busy,v:Math.hypot(...App.sim.ch.v),k:App.peek?.d.k}});v=Math.max(v,s.v);if(process.env.SHOT&&s.k>n*.24+.02){await shot(`${i+1}-${n}-dig`);n++}if(!s.busy)break;await new Promise(r=>setTimeout(r,20))}
  const t=await p.evaluate(()=>{App.draw(.01);tick(150);App.draw(.01);return{out:App.peek?.out}});await shot(`${i+1}-5-out`);
  const e=await p.evaluate(()=>{for(let i=0;i<200&&App.peek;i++){tick(6);App.draw(.1)}tick(60*26);App.fast=true;return!App.peek});await shot(`${i+1}-6-back`);
  const q=was[i]=await p.evaluate(i=>look(i),i);ok('the hole’s dug, the water’s gone down and it’s coming out the far side',q.floor<a.floor-.2&&q.t&&q.top<a.top-.1&&(!q.out||q.out.every(d=>d>.01)),JSON.stringify(q));ok('it looked at the far end, then went back to the truck, and the truck stayed put',t.out&&e&&v<.5,`${v.toFixed(2)} m/s`);
}
// close it with two dug and one not
await p.evaluate(async()=>{await Keep.write(App.job);await nap(300)});await open();
const back=await p.evaluate(async()=>{await Career.enter();for(let i=0;i<300&&App.mode!=='drive';i++)await nap(50);Hands.held=true;return App.job?App.world.drains?.length:App.mode});ok('back in the same job',back===3,back);
for(const i of[0,1,2]){await p.evaluate(i=>park(i),i);const q=await p.evaluate(i=>look(i),i),w=was[i];if(w)ok(`pipe ${i+1}’s still dug out and running`,q.t&&Math.abs(q.floor-w.floor)<.06&&Math.abs(q.pond-w.pond)<.08,JSON.stringify(q));else ok(`pipe ${i+1}’s still plugged`,!q.t&&q.pond>.1,JSON.stringify(q));await shot(`back-${i+1}`)}
ok('nothing went wrong in the page',!errs.length,errs.slice(0,3).join(' | '));
console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
