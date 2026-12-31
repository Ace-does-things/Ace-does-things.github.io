// The opening screen has to run smoothly: a parked truck comes to rest and stops costing anything, it doesn't move when it does, anything that changes it wakes it, and what plays while something loads isn't the page's to stop.
//   node dev/calm.mjs [DIR]     env: PIC=file.png takes the opening cover and the loading curtain
import {createRequire} from 'module';import {spawn} from 'child_process';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=8300+Math.floor(Math.random()*1600);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',n,x)};
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--expose-gc','--enable-precise-memory-info']}),p=await(await b.newContext({viewport:{width:640,height:360}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(120000);
await p.route(/googleapis|gstatic|supabase/,r=>r.abort());await p.addInitScript(()=>{try{localStorage.setItem('line-film','1')}catch{}});
await p.goto(`http://localhost:${port}/page.html`,{waitUntil:'domcontentloaded'});await p.waitForSelector('#boot');ok('a glint runs along the lamps while it opens',await p.evaluate(()=>document.body.classList.contains('first')?document.getAnimations().some(a=>a.animationName==='glint'):false));
if(process.env.PIC)await p.screenshot({path:process.env.PIC.replace('.png','-open.png')});
await p.waitForFunction('typeof App!=="undefined"&&App.ready');
const r=await p.evaluate(()=>{App.frozen=true;const S=App.stage,out=[],pose=()=>[S.sim,S.sim2,S.sim?.cart].filter(Boolean).flatMap(s=>[s.ch,...s.cars].flatMap(b=>[...b.x,...b.R])),heap=()=>performance.memory.usedJSHeapSize;
  for(const g of GARAGE){S.show(normalize(g.versions.at(-1).build));let i=0;for(;i<900&&!(S.calm>1);i++)S.step(1/60,null,true);const a=pose();for(let k=0;k<240;k++)S.step(1/60);const c=pose();out.push([g.id,+(i/60).toFixed(1),+Math.max(...a.map((v,k)=>Math.abs(v-c[k]))).toFixed(4)])}
  const f=(n,rest)=>{gc();const a=heap();for(let i=0;i<n;i++)S.step(1/60,null,rest);return(heap()-a)/n/1024};const busy=f(30,false);for(let i=0;i<900&&!(S.calm>1);i++)S.step(1/60,null,true);const calm=f(30,true);
  const woke=(S.show(Shop.o),S.calm===0);for(let i=0;i<900&&!(S.calm>1);i++)S.step(1/60,null,true);S.fall(.1);return{out,busy,calm,woke,dropped:S.calm===0}});
for(const[id,s,d]of r.out)ok(`${id} comes to rest`,s<14&&d<.006,`in ${s} s, and would have moved ${(d*1000).toFixed(1)} mm in the next four`);
ok('a parked truck throws away next to nothing',r.calm<r.busy/20,`${r.calm.toFixed(1)} KB a frame, ${r.busy.toFixed(0)} before`);ok('a different truck wakes it',r.woke);ok('so does dropping it',r.dropped);
await p.evaluate(()=>{App.frozen=false;App.swap('idaho','day.clear',()=>new Promise(r=>window.go_=r));1});await p.waitForTimeout(900);
ok('the loading picture drifts by itself, and the glint runs',await p.evaluate(()=>{const n=document.getAnimations().map(a=>a.animationName);return n.includes('drift')&&n.includes('glint')}));if(process.env.PIC)await p.screenshot({path:process.env.PIC.replace('.png','-load.png')});
await p.evaluate(()=>{go_();1});await p.waitForFunction('$("loading").hidden');ok('and both stop when it’s gone',await p.evaluate(()=>!document.getAnimations().some(a=>/drift|glint/.test(a.animationName))));
ok('no errors',!errs.length,errs.join());await b.close();sv.kill();process.exit(bad?1:0);
