// do people talk when they should? node dev/voices.mjs   The website copy on a pretend iPhone: the opening scene, a job's radio, pausing, a missing clip and no signal
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import os from 'os';import path from 'path';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=fs.mkdtempSync(path.join(os.tmpdir(),'line-'))+'/';fs.cpSync(new URL('..',import.meta.url).pathname,ROOT+'pick-a-line',{recursive:true});
const port=8300+Math.floor(Math.random()*500),base=`http://localhost:${port}/pick-a-line/`,sv=spawn('python3',['-m','http.server',String(port),'-d',ROOT],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage();
let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)},errs=[],got=[];p.on('pageerror',e=>errs.push(e.message));c.on('request',r=>/voice\/.*mp3/.test(r.url())&&got.push(r.url().split('/').pop()));
await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));await p.goto(base);await p.waitForFunction('typeof App!=="undefined"&&App.ready',null,{timeout:120000});
await p.waitForFunction('navigator.serviceWorker.controller',null,{timeout:90000});ok('no clips come down with the game',got.length===0,got.length+' of them');
// who's talking right now, by listening in on what gets started and stopped
await p.evaluate(()=>{App.frozen=true;window.V_LIVE=new Set();window.V_MOST=0;window.V_SAID=[];const r=Voice.roll,k=Voice.cut;Voice.roll=function(m){r.call(this,m);V_LIVE.add(m.s);V_MOST=Math.max(V_MOST,V_LIVE.size);V_SAID.push([+m.at.toFixed(2),+m.b.duration.toFixed(2)]);const s=m.s;s.addEventListener('ended',()=>V_LIVE.delete(s))};Voice.cut=function(m){if(m?.s)V_LIVE.delete(m.s);k.call(this,m)}});
await p.touchscreen.tap(200,20);await p.evaluate('Career.enter();1');
const talking=()=>p.waitForFunction('Voice.now?.s',null,{timeout:8000}).then(()=>true,()=>false);
await p.waitForFunction('!$("talk").hidden',null,{timeout:60000});ok('the caption at the start has no voice',await p.evaluate('!Voice.now'));
await p.click('#talk',{position:{x:60,y:20}});ok('Marlene says her line',await talking(),await p.evaluate('$("talkt").textContent.slice(0,40)'));if(process.env.OUT)await p.screenshot({path:process.env.OUT});
for(let i=0;i<3;i++){await p.click('#talk',{position:{x:60,y:20}});await p.waitForTimeout(250)}ok('skipping ahead never has two people talking',await p.evaluate('V_MOST===1&&V_LIVE.size<=1'),await p.evaluate('V_SAID.length+" started"'));
await p.evaluate('$("talkx").click();1');ok('Skip shuts them up',await p.evaluate('!Voice.now&&!V_LIVE.size'));
// a job, with its radio run on a real clock and nothing drawn
await p.evaluate(async()=>{Career.S.step='first';$('title').className='';while(App.mode==='load')await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,700));await Career.go(JOBS[0])});await p.waitForFunction('App.mode==="drive"&&App.job?.on',null,{timeout:120000});
await p.evaluate(()=>{const J=App.job;App.C.touched=0;window.V_LOG=[];J.lines.length=0;J.line&&J.hush();J.say('june','Unit 4, Long Draw. This is June. I draw the maps, you drive them.');J.say('june','What was that?',{secs:2.4});J.say('you','The hillside let go. The road just left.');J.say('dell','Nobody recorded this one.');J.say('june','That’s the bridge up ahead. The limit’s four thousand pounds, and you’re at 4,512.',{as:'That’s the bridge up ahead. The limit’s four thousand pounds.'});
  let t=performance.now(),was=null,at=0;window.V_TICK=setInterval(()=>{const n=performance.now(),dt=(n-t)/1e3;t=n;if(App.mode!=='drive')return;J.radio(dt);if(J.line!==was){if(was)V_LOG.push([was.who,+at.toFixed(1),was.voiced||0,was.early||0]);was=J.line;at=0}at+=dt;if(was&&Voice.now?.s)was.voiced=1;if(was&&!Voice.now&&V_LIVE.size)was.early=1},33)});
ok('June comes on the radio',await talking());await p.waitForTimeout(900);await p.evaluate('App.pause(true);1');const q=await p.evaluate('[!!Voice.now?.b,!Voice.now?.s,V_LIVE.size,Voice.now?.at]');await p.waitForTimeout(700);ok('pausing stops her mid-word',q[0]&&q[1]&&!q[2]&&q[3]>.5,q.join());
await p.evaluate('App.pause(false);1');ok('and she picks up from there',await p.evaluate(a=>!!Voice.now?.s&&Math.abs(V_SAID.at(-1)[0]-a)<.02,q[3]));
await p.waitForFunction('V_LOG.length>=5',null,{timeout:60000});const L=await p.evaluate('V_LOG');ok('the lines with clips get said, and the others are just read',L.map(l=>l[2]).join('')==='11001',JSON.stringify(L));ok('still only one at a time, the whole way',await p.evaluate('V_MOST===1'));
// a gain nobody's playing through doesn't move, so play something quiet through both
await p.evaluate(()=>{for(const g of[Sound.low,Sound.under]){const s=Sound.ac.createConstantSource();s.offset.value=1e-5;s.connect(g);s.start()}});ok('music and truck come back up after',await p.waitForFunction('Sound.low.gain.value>.9&&Sound.under.gain.value>.9',null,{timeout:8000}).then(()=>true,()=>false));
// everything for this job is on the phone before anybody says it
const need=await p.evaluate(()=>[...new Set(['story job: first','scene: first'].flatMap(k=>Voice.book.sets[k]))]),kept=()=>p.evaluate(async()=>{const n=(await caches.keys()).find(k=>k.startsWith('line-voice-'));return n?(await(await caches.open(n)).keys()).map(r=>r.url.split('/').pop().replace('.mp3','')):[]});
await p.waitForTimeout(1500);const have=await kept();ok('the job’s lines are kept on the phone',need.every(f=>have.includes(f)),`${need.length} needed, ${have.length} kept`);
sv.kill();await c.setOffline(true);ok('they talk with no signal',await p.evaluate(async f=>{Voice.clips.clear();for(const[w,l]of Object.entries(Voice.book.lines))for(const[t,n]of Object.entries(l))if(n===f){Voice.say(w,t);await new Promise(r=>setTimeout(r,900));return!!Voice.now?.s}},need.at(-1)));
ok('and a clip that isn’t there is quiet, not broken',await p.evaluate(async()=>{const[t]=Object.entries(Voice.book.lines.cole).at(-1);Voice.say('cole',t);await new Promise(r=>setTimeout(r,900));return!Voice.now}));
await p.evaluate('clearInterval(V_TICK);App.leave(()=>{});1');ok('leaving is quiet',await p.evaluate('!Voice.now&&!Voice.held'));ok('no errors',!errs.length,errs.join(' | '));
console.log(bad?bad+' FAILED':'all good');await b.close();fs.rmSync(ROOT,{recursive:true});process.exit(bad?1:0);
