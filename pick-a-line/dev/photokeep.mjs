// Goes through two updates the way a phone does, on a copy of the game. After one that has nothing to do with trucks the garage's photos have to be there already, and after one that does they have to be taken again.
//   node dev/photokeep.mjs     about a minute
import {createRequire} from 'module';import {spawn,execFileSync} from 'child_process';import path from 'path';import fs from 'fs';import os from 'os';
let pw;try{pw=createRequire('/opt/npm-tools/')('playwright')}catch{pw=createRequire('/')('playwright')}
const HERE=path.resolve(new URL('..',import.meta.url).pathname),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'keep-')),D=tmp+'/pick-a-line',port=8300+Math.floor(Math.random()*1600);let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',n,x)};
fs.cpSync(HERE,D,{recursive:true});const ship=()=>execFileSync('python3',[D+'/tools/ship.py']),change=f=>{fs.appendFileSync(`${D}/${f}`,'\n// changed\n');ship()};ship();
const sv=spawn('python3',['-m','http.server',String(port),'-d',tmp],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await(await b.newContext({viewport:{width:900,height:500}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(90000);
await p.route(/googleapis|gstatic|supabase/,r=>r.abort());for(const f of['mock.js','mine.js'])await p.addInitScript(fs.readFileSync(HERE+'/dev/'+f,'utf8'));
const url=`http://localhost:${port}/pick-a-line/`,version=()=>p.evaluate(()=>/v=(\w+)/.exec(document.querySelector('script[src^="photo.js"]').src)[1]),ready=()=>p.waitForFunction('typeof App!=="undefined"&&App.ready');
const boxes=()=>p.evaluate(async()=>{const o={};for(const n of await caches.keys())if(n.startsWith('line-shots-'))o[n]=(await(await caches.open(n)).keys()).length;return o});
// opens the garage. Gives back which photos came off the phone and which got taken, once there's n of them
const garage=async n=>{await p.evaluate(()=>{window.took=[];const t=Photo.keep;Photo.keep=function(q,c){took.push(q);return t.call(this,q,c)};App.toGarage();1});await p.waitForFunction(n=>Photo.shots.size>=n&&$('loading').classList.contains('gone'),n);await p.waitForTimeout(1500);return p.evaluate(()=>({took:[...took],had:[...Photo.shots.keys()].filter(k=>!took.includes(k))}))};
const update=async()=>{const v=await version();await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();for(let i=0;i<300&&!r.waiting;i++)await new Promise(q=>setTimeout(q,100))});await p.goto('about:blank');await p.goto(url);await p.waitForFunction(v=>{const s=document.querySelector('script[src^="photo.js"]');return s&&!s.src.includes(v)&&typeof App!=='undefined'&&App.ready},v)};
try{
await p.goto(url);await ready();await p.waitForFunction('navigator.serviceWorker.controller');const one=await garage(4);ok('the first time, photos get taken',one.took.length>=4&&!one.had.length,one.took.length+' taken');const was=Object.keys(await boxes())[0];
change('score.js');await update();const two=await garage(one.took.length),again=two.took.filter(k=>one.took.includes(k));ok('after an update that leaves trucks alone, they’re all there already',!again.length&&one.took.every(k=>two.had.includes(k)),`${two.had.length} kept, ${again.length} taken again`);
change('rigview.js');await update();const three=await garage(3),now=await boxes();ok('after one that changes trucks, they get taken again',three.took.length>=3&&!three.had.length,`${three.took.length} taken, ${three.had.length} old ones used`);ok('and the old ones are gone',!(was in now)&&Object.keys(now).length===1,JSON.stringify(now));
ok('no errors',!errs.length,errs.join());
}finally{await b.close();sv.kill();fs.rmSync(tmp,{recursive:true,force:true})}
process.exit(bad?1:0);
