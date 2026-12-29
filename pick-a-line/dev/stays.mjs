// what's gone stays gone: gear you used up, a gearbox you broke, and the land from a job you finished. node dev/stays.mjs [DIR]
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=8950+Math.floor(Math.random()*800);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--js-flags=--expose-gc'];
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)};
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));p.on('console',m=>m.type()==='error'&&!/GL Driver|ERR_|Failed to load/.test(m.text())&&errs.push(m.text().slice(0,300)));
await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));
const open=async()=>{await p.goto(`http://localhost:${port}/page.html?${Math.random()}#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});for(const f of['helpers.js','hand.js'])await p.addScriptTag({content:fs.readFileSync(new URL('./'+f,import.meta.url),'utf8')});
  await p.evaluate(()=>{App.frozen=App.fast=true;window.nap=ms=>new Promise(r=>setTimeout(r,ms));window.until=async f=>{for(let i=0;i<400&&!f();i++)await nap(50)};window.weigh=async()=>{for(let i=0;i<3;i++){gc();await nap(120)}const m=App.gl.info.memory;return{pictures:m.textures,shapes:m.geometries,mb:Math.round(performance.memory.usedJSHeapSize/1e6)}}})};
await open();
// a truck of your own, two jobs in, with one of everything packed that only works once
await p.evaluate(async()=>{Career.S=null;await Career.enter();await nap(900);$('talk').hidden=true;document.body.classList.remove('talking');const S=Career.S,t=TRUCKS.find(t=>t.id==='c-xj');for(const q of JOBS.slice(0,2))S.done[q.id]={mins:60,net:300,broke:'',at:1};S.step='work';S.rigs.push(Career.record(t),{...Career.record(t),id:'other'});S.rig=t.id;S.cash=1500;const g=['tools','jack','shaft','belts','water','fuel','joints'];S.gear=[...g,'saw'];S.pack={[t.id]:[...g],other:['tools','belts','saw']};Career.mount();Shop.pick(S.rig);$('camp').hidden=true;document.body.classList.remove('camp')});
const start=()=>p.evaluate(async()=>{await until(()=>App.mode!=='load');await Career.go(JOBS[2]);$('talk').hidden=true;return App.job.id});
const before=await p.evaluate('weigh()');console.log('on the job:',await start());const out=await p.evaluate('weigh()');
console.log('a broken gearbox');
const lost=await p.evaluate(async()=>{const u=App.sim.units[0];u.lost={2:true,c:true};u.warm=1.4;const J=App.job;let e='';try{App.reload(J.load(Shop.o))}catch(x){e=x.message}J.sim=App.sim;const a=JSON.stringify(App.sim.units[0].lost),w=App.sim.units[0].warm;App.sim.units[0].lost??={2:true,c:true};App.sim.units[0].warm=1.4;const saved=Keep.write(J);return{e,a,w,saved}});
ok('it’s still broken when the load changes',!lost.e&&lost.a==='{"2":true,"c":true}'&&lost.w===1.4,JSON.stringify(lost));
{const keep=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage[k]])));await p.goto(`http://localhost:${port}/manifest.webmanifest`);await p.evaluate(k=>{localStorage.clear();for(const[a,b]of Object.entries(k))localStorage.setItem(a,b)},keep);await open();const r=await p.evaluate(async()=>{await Career.enter();await until(()=>App.mode==='drive');const u=App.sim?.units[0];return u?{lost:u.lost,warm:u.warm,job:App.job?.id}:{mode:App.mode,toast:$('toast').textContent}});ok('and when you close the game and come back',JSON.stringify(r.lost)==='{"2":true,"c":true}'&&r.warm>1.2,JSON.stringify(r))}
console.log('used up');
const fin=async good=>p.evaluate(async good=>{const J=App.job,S=Career.S;for(const k of['belts','shaft','jack'])J.use(k);const n=J.pack.join();J.over={ok:good,why:'',time:30,mapped:0,broke:[],dents:0};Career.finish(J);await nap(1200);return{n,gear:S.gear.join(),pack:S.pack[S.rig].join(),other:S.pack.other.join(),bill:$('bill').textContent.slice(0,400)}},good);
const f=await fin(true);ok('belts and a shaft are gone from the shop and off both trucks',f.gear==='tools,jack,water,fuel,joints,saw'&&f.pack==='tools,jack,water,fuel,joints'&&f.other==='tools,saw',JSON.stringify(f));ok('and the bill says so',/Used up/.test(f.bill));
await p.evaluate(async()=>{$('bill').querySelector('.cta').click();await until(()=>!$('camp').hidden);await nap(300)});
console.log('the land');
const home=await p.evaluate(async()=>({...await weigh(),land:!!App.world||!!App.trail}));console.log('   before',JSON.stringify(before),'out there',JSON.stringify(out),'home',JSON.stringify(home));ok('it’s let go of once you’re home',!home.land&&home.mb<out.mb-30,`${out.mb} MB down to ${home.mb}`);
await p.evaluate(()=>{const S=Career.S;S.done={...S.done};delete S.done[JOBS[2].id];$('talk').hidden=true});
const seen=[home.pictures];for(let i=0;i<2;i++){await start();await p.evaluate(async()=>{Career.quit();await until(()=>!$('camp').hidden);await nap(300)});seen.push((await p.evaluate('weigh()')).pictures)}ok('and going out again doesn’t pile up',seen[2]-seen[1]<=2,seen.join(', ')+' pictures on the graphics chip');
ok('turning around doesn’t cost you any gear',await p.evaluate('Career.S.gear.length')===6);
ok('no errors',!errs.length,errs.slice(0,3).join(' | '));
console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
