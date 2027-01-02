/* High went from 2x sharp to 1.5x. Who moves over, who doesn't, and that it only happens once.
     node dev/sharper.mjs     half a minute */
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import {fileURLToPath} from 'url';
const site=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,''),{chromium}=createRequire('/opt/npm-tools/')('playwright'),port=9200+Math.floor(Math.random()*300);let bad=0;const ok=(n,g,x='')=>{console.log((g?'  ok   ':' FAIL  ')+n+(x?'  '+x:''));if(!g)bad++};
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errs=[];
const old={sharp:2,shade:2,grass:2,wood:2,land:2,glow:0,lens:1,fps:true,cap:60};
const go=async(saved,then)=>{const c=await b.newContext({viewport:{width:600,height:300},deviceScaleFactor:3}),p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errs.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());for(const f of['mock.js','mine.js'])await p.addInitScript(fs.readFileSync(site+'/dev/'+f,'utf8'));
  await p.goto(`http://localhost:${port}/dev/mock.js`);if(saved)await p.evaluate(s=>localStorage.setItem('line-gfx',JSON.stringify(s)),saved);const load=async()=>{await p.goto('about:blank');await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready');return p.evaluate('({...App.gfx,wide:App.gl.domElement.width})')};
  let g=await load();if(then){await p.evaluate(o=>App.setGfx(o),then);g=await load()}await c.close();return g};
let g=await go(null);ok('somebody new gets 1.5x',g.sharp===1.5&&g.wide===900,`${g.wide} dots across 600`);
g=await go(old);ok('somebody on plain High moves over, and nothing else of theirs changes',g.sharp===1.5&&g.fps===true&&g.shade===2&&g.cap===60);
g=await go(old,{sharp:2});ok('pick 2x after that and it stays',g.sharp===2&&g.wide===1200);
g=await go({...old,shade:3});ok('somebody who set their own is left alone',g.sharp===2);
g=await go({...old,sharp:3,wood:3,land:3});ok('so is Max',g.sharp===3);
ok('nothing went wrong on the page',!errs.length,errs[0]||'');await b.close();sv.kill();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
