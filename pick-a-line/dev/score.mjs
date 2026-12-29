// node dev/score.mjs   which song plays when: gravel, a day off, the survey cap, night, rain, June on the radio, and the quiet after a song ends
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),site=new URL('..',import.meta.url).pathname,port=8100+Math.floor(Math.random()*800),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await(await b.newContext({viewport:{width:480,height:270}})).newPage();p.setDefaultTimeout(180000);const bad=[];p.on('pageerror',e=>bad.push(String(e)));
await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});await p.evaluate('App.frozen=true;Sound.start();void 0');
const r=await p.evaluate(async()=>{const out=[],ok=(n,v,x='')=>out.push([v?'ok  ':'FAIL',n,x]),nap=t=>new Promise(r=>setTimeout(r,t)),until=async f=>{for(let i=0;i<150&&!f();i++)await nap(100);return f()};
  await Sound.library();const sim=(v,surf)=>({ch:{v:[v,0,0]},wheels:[0,1,2,3].map(()=>({air:0,surf}))}),day={hour:'midday',sky:'clear'};
  const trip=async(secs,v,surf,map,L,J)=>{Sound.music(null,{fade:.02});await nap(60);const run={},s=sim(v,surf);for(let t=0;t<secs;t+=.1)Score.tick(.1,run,s,map,L,J);const n=Sound.tune?.n;return{n,run,s}};
  let q=await trip(8,12,GRAVEL,'idaho',day);ok('fast gravel plays Third Gear',q.n==='third-gear',q.n);
  ok('it really decodes and starts',await until(()=>Sound.tune?.g),Math.round(Sound.bufs.get('third-gear')?.job.tape?.duration)+' s, in pieces');
  const J={line:{who:'june'}};Score.tick(.1,q.run,q.s,'idaho',day,J);ok('steps back for the radio',Score.low);Score.tick(.1,q.run,q.s,'idaho',day,{});ok('and comes back',!Score.low);
  Score.enter();ok('coming back from pause keeps it',Sound.tune?.n==='third-gear');
  Sound.tune.s.stop();await until(()=>!Sound.tune);for(let i=0;i<700;i++)Score.tick(.1,q.run,q.s,'idaho',day);ok('70 quiet seconds after it ends',!Sound.tune);for(let i=0;i<600;i++)Score.tick(.1,q.run,q.s,'idaho',day);ok('then music again',Sound.tune?.n==='third-gear');
  q=await trip(30,3,GRAVEL,'idaho',day);ok('nothing at a crawl',!q.n,q.n);q=await trip(30,12,GRAVEL,'idaho',{...day,hour:'night'});ok('nothing at night',!q.n,q.n);q=await trip(30,12,GRAVEL,'idaho',{...day,rain:.6});ok('nothing in rain',!q.n,q.n);
  q=await trip(20,2,ROCK,'red',day);ok('red rock with no job plays A Day Off',q.n==='a-day-off',q.n);q=await trip(20,2,ROCK,'red',day,{});ok('not on a job',!q.n,q.n);
  Score.cue('unfinished-tape');ok('the survey cap plays Unfinished Tape',Sound.tune?.n==='unfinished-tape'&&!!await until(()=>Sound.tune?.g));Score.enter();App.screen('garage');ok('the garage takes over',Sound.tune?.n==='garage',Sound.tune?.n);return out});
for(const x of r)console.log(...x);console.log('page errors:',bad.length?bad:'none');await b.close();sv.kill();process.exit(r.some(x=>x[0]==='FAIL')||bad.length?1:0);
