// plays the campaign by itself, with no picture: can every job be finished, and does what's supposed to go wrong go wrong? node dev/career.mjs [DIR] [job,job]   env WARP=1 checks the story and skips the driving
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),only=process.argv[3]?.split(','),port=8950+Math.floor(Math.random()*800),V=process.env.V;
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'];
const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(180000);let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)};
const errs=[];p.on('pageerror',e=>{errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' '))});p.on('console',m=>m.type()==='error'&&!/GL Driver|ERR_|Failed to load/.test(m.text())&&errs.push(m.text().slice(0,300)));
await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));
await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',null,{timeout:240000});await p.addScriptTag({content:fs.readFileSync(new URL('./helpers.js',import.meta.url),'utf8')});await p.addScriptTag({content:fs.readFileSync(new URL('./hand.js',import.meta.url),'utf8')});await p.addScriptTag({content:fs.readFileSync(new URL('./lines.js',import.meta.url),'utf8')});
await p.evaluate('App.frozen=App.fast=true;1');
const JOBSX=await p.evaluate('JOBS.map(j=>j.id)');
for(const id of only||JOBSX){const t=Date.now();errs.length=0;let r;try{r=await p.evaluate(([id,limit,warp,line])=>playJob(id,{limit,warp,built:JOBS.find(j=>j.id===id).ch>1,line:line||Object.keys(window.LINES[id]||{})[0]}),[id,+process.env.LIMIT||240,!!process.env.WARP,process.env.LINE||''])}catch(e){r={err:e.message.slice(0,400)}}
  ok(id,r.done&&!errs.length&&r.helped<=4,`${((Date.now()-t)/1e3).toFixed(0)}s `+JSON.stringify({...r,said:undefined,log:undefined}).slice(0,900));if(V||!r.done){for(const l of (r.log||[]).slice(-70))console.log('        ',l);}for(const e of errs)console.log('     error',e)}
console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
