// does a repair's button go away once you've done it? Breaks everything that can break in a job, presses each button in the Get out menu, and looks again. node dev/mends.mjs [DIR]
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=9900+Math.floor(Math.random()*90),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'];
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),p=await(await b.newContext({viewport:{width:852,height:393},hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(180000);let bad=0;
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));
const ok=(n,v)=>{if(v!==true)bad++;console.log(v===true?'  ok  ':' FAIL ',n,v===true?'':JSON.stringify(v)?.slice(0,400))};
await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',null,{timeout:240000});await p.evaluate('App.frozen=App.fast=true;1');
const on=await p.evaluate(async()=>{const nap=ms=>new Promise(r=>setTimeout(r,ms));Career.S=null;await Career.enter();await nap(900);const S=Career.S,j=JOBS.find(q=>q.id==='plugged')||JOBS[1];for(const q of JOBS){if(q.id===j.id)break;S.done[q.id]??={mins:60,net:300,broke:'',at:1}}S.step='work';const t=TRUCKS.find(t=>t.id==='c-xj');S.rigs=[Career.record(t)];S.rig=t.id;S.cash=1500;S.gear=['tools'];Career.mount();Shop.pick(S.rig);S.pack={[S.rig]:['tools']};
  $('talk').hidden=true;document.body.classList.remove('talking');$('camp').hidden=true;document.body.classList.remove('camp');for(let i=0;i<60&&App.mode==='load';i++)await nap(50);await nap(600);await Career.go(j);const J=App.job;if(!J)return App.mode;
  window.roll=n=>{for(let i=0;i<n;i++)App.step(1/60,{throttle:0,brake:1,steer:0,park:true,reel:0})};roll(120);Hands.held=true;
  // the buttons somebody would really see, by name, with the ones you can't press left out
  window.menu=()=>{J.out(false);J.out(true);return[...$('out').querySelectorAll('button.opt')].filter(b=>!b.disabled)};window.offered=r=>menu().map(b=>b.querySelector('b').textContent).filter(t=>r.test(t));
  // press the first one that matches until there isn't one. Gives back how many times it took
  window.press=async(r,most=6)=>{let n=0;for(;n<most;n++){const b=menu().find(b=>r.test(b.querySelector('b').textContent));if(!b)break;b.click();for(let i=0;i<200&&J.busy;i++)await nap(10);await nap(20);roll(30)}return n};
  // everything put right, and what's in the back
  window.clean=(...gear)=>{Lab.heal();App.sim.bow=0;J.wheel=J.holed=null;J.torch=0;J.pack=gear;J.fixed=0;App.sim.setPsi(App.sim.psi)};return true});ok('in a job, stopped, and out of the truck',on);
const once=async(name,gear,brk,re,more='true')=>{const r=await p.evaluate(async([gear,brk,re,more])=>{clean(...gear);const S=App.sim,J=App.job,w=S.wheels[0],a=S.axles[0];eval(brk);const n=await press(new RegExp(re)),m=eval(more);return n===1&&m===true||{pressed:n,more:m,left:offered(/./)}},[gear,brk,re,more]);ok(name,r)};

console.log('tie rods');
for(const v of[.035,.05,.09,.15])await once(`bent ${v}, straightened by hand`,['tools'],`w.bent=${v}`,'tie rod',`Math.abs(w.bent)<=${v}*.36`);
await once('bent as far as it goes, with a welder',['tools','welder'],'w.bent=-.15','tie rod','w.bent===0');
await once('and the welder still gets what your hands left',['tools'],'w.bent=.15','tie rod','J.pack.push("welder"),offered(/tie rod/).length===1');
ok('two bent, two buttons, and each one only takes its own',await p.evaluate(async()=>{clean('tools');const w=App.sim.wheels;w[0].bent=.12;w[1].bent=-.12;const a=offered(/tie rod/).length;const n=await press(/tie rod/);return a===2&&n===2||[a,n]}));
ok('hit it again and the button’s back',await p.evaluate(async()=>{clean('tools');const S=App.sim,w=S.wheels[0],tie=w.ax.a.tie,hit=()=>{w.kp=tie*2.5;w.give=0;for(let i=0;i<9&&w.give>=0;i++)S.knuckle(w,tie*2.5);w.kp=0};hit();const a=offered(/tie rod/).length;await press(/tie rod/);const b=offered(/tie rod/).length;hit();const c=offered(/tie rod/).length;return a===1&&b===0&&c===1||[a,b,c,w.bent]}));
ok('still gone after you close the game and come back',await p.evaluate(async()=>{clean('tools');const S=App.sim,w=S.wheels[0],a=S.axles[0];w.bent=.1234567;a.sag=.0834567;S.bow=.9;App.job.pack.push('welder','strap');for(const r of[/brace/,/plate|Chain/])await press(r);App.job.pack=['tools'];await press(/tie rod/);Keep.write(App.job);const raw=JSON.parse(localStorage.getItem('line-job')),t=raw.truck||raw.g?.truck||Object.values(raw).find(v=>v?.truck)?.truck;if(!t)return Object.keys(raw);for(const q of[w,a])for(const k of['trued','braced'])delete q[k];delete S.plated;t.w.forEach((q,i)=>Object.assign(S.wheels[i],q));t.ax.forEach((q,i)=>Object.assign(S.axles[i],q));if(t.fr)[S.bow,S.lean,S.plated]=t.fr;App.job.pack=['tools'];const l=offered(/tie rod/);App.job.pack=['welder','strap'];return !l.length&&!offered(/brace|plate|Chain/).length||[l,offered(/brace|plate|Chain/)]}));

console.log('everything else that only gets put mostly right');
for(const v of[.02,.05,.085])await once(`axle sagging ${v}, braced`,['welder'],`a.sag=${v}`,'brace','a.sag>0&&!J.handy');
for(const v of[.15,.4,1])await once(`frame bent ${v}, plated`,['welder'],`S.P.winch=0;S.bow=${v}`,'plate','S.bow>0&&!J.handy');
for(const v of[.15,.4,1])await once(`frame bent ${v}, winched`,['strap'],`S.P.winch=9000;S.bow=${v}`,'Chain it','!J.handy');
ok('bend the frame some more and it’s worth another plate',await p.evaluate(async()=>{clean('welder');const S=App.sim;S.P.winch=0;S.bow=.5;await press(/plate/);const a=offered(/plate/).length;S.bow+=.2;return!a&&offered(/plate/).length===1||[a,S.bow]}));

console.log('tires, with the same trouble listed twice');
const T=`App.sim.wheels.every(w=>!w.flat)&&!J.bad.length&&!offered(/spare|Plug|rim/).length`;
await once('a cut sidewall',['tools','spare'],"J.trouble('tire',{quiet:1})",'spare',T);
await once('a nail, plugged',['plugs','air'],"J.trouble('puncture',{quiet:1})",'Plug',T);
await once('a cut sidewall on a bent rim',['tools','spare'],"J.trouble('tire',{quiet:1});J.wheel.rim=true",'spare',T);
await once('a cut sidewall on a bent rim, from the other button',['tools','spare'],"J.trouble('tire',{quiet:1});J.wheel.rim=true",'spare on the',T);await once('a nail on a bent rim, from the other button',['tools','spare'],"J.trouble('puncture',{quiet:1});J.holed.rim=true",'spare on the',T);
await once('a nail in a tire on a bent rim',['tools','spare'],"J.trouble('puncture',{quiet:1});J.holed.rim=true",'spare',T);

console.log('and the rest');
await once('snapped shaft',['tools','shaft'],"w.broke=true;w.how='shaft'",'shaft');await once('snapped joint',['tools','joints'],"w.broke=true;w.how='joint'",'joint');await once('shaft, welded',['welder'],"w.broke=true;w.how='shaft'",'shaft');
await once('tire off the rim',['tools','air'],'w.flat=true','Seat');await once('bent rim',['tools','spare'],'w.flat=w.rim=true','spare|rim');await once('stripped gears',['tools'],'a.strip=true','Pull the');await once('driveshaft',['tools','joints'],"a.cut='shaft'",'driveshaft');
await once('hot clutch',[],'S.units[0].warm=1.2','clutch cool');await once('worn clutch',['tools'],'(S.units[0].lost??={}).c=true;S.units[0].taken=false','slack');await once('pushrods',['tools'],'S.units[0].trued=false;S.units[0].bent=3','pushrods');await once('head gasket',['patch','water'],'S.units[0].blown=1','stop leak');await once('drowned',['tools'],'S.dead=true','plugs and clear');
for(const[k,gear,re]of[['belt',['tools','belts'],'spare belt'],['radiator',['patch','water'],'Patch it'],['alternator',['tools','alternator'],'Bolt on'],['driveshaft',['tools','joints'],'new joints'],['brakes',['tools','lines'],'Patch the line'],['leak',['tools','lines'],'Cut out']])await once(k,gear,`J.trouble('${k}',{quiet:1})`,re,'!J.bad.length');
ok('no errors',!errs.length||errs);console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
