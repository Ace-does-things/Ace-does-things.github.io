// node dev/shot.mjs OUT.png WxH "js step" "js step" ...   (env: Q= opens on the opening screen instead of the garage, TOUCH=1, MOCK=file, SITE=dir, COLS=n, HUD=0 to hide the interface, SCALE=1, HOLD=1 keep going on error)
import {createRequire} from 'module';import {spawn,execFileSync} from 'child_process';import fs from 'fs';import path from 'path';import os from 'os';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const [out,wh,...steps]=process.argv.slice(2),[w,h]=wh.split('x').map(Number),E=process.env,site=path.resolve(E.SITE||new URL('..',import.meta.url).pathname),port=8100+Math.floor(Math.random()*800);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}).catch(()=>chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}));
const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:+(E.SCALE||1),...(E.TOUCH?{hasTouch:true,isMobile:true}:{})}),p=await ctx.newPage();p.setDefaultTimeout(180000);
p.on('console',m=>/error|warn/.test(m.type())&&!/GL Driver|GPU stall|AudioContext|ERR_|Failed to load resource/.test(m.text())&&console.log(m.type(),m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n').slice(1,4).join(' | ')));
await p.route(/googleapis|gstatic/,r=>r.abort());
await p.addInitScript(fs.readFileSync(E.MOCK||new URL('./mock.js',import.meta.url),'utf8'));await p.addInitScript(fs.readFileSync(new URL('./mine.js',import.meta.url),'utf8'));if(E.SEEDJS)await p.addInitScript(E.SEEDJS);
const t0=Date.now();await p.goto(`http://localhost:${port}/${E.PAGE||'page.html'}${E.Q??'#garage'}`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});await p.evaluate('App.frozen=true;1');if(E.V)console.log('ready',Date.now()-t0);
await p.addScriptTag({content:fs.readFileSync(new URL('./helpers.js',import.meta.url),'utf8')});if(E.HUD==='0')await p.addStyleTag({content:'body>*:not(#view){visibility:hidden!important}body>*:not(#view) *{visibility:hidden!important}'});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shot-')),files=[];let i=0;
for(const s of steps){const t=Date.now();try{const r=await p.evaluate(s);if(r!==undefined&&r!==1&&r!==null)console.log(i,JSON.stringify(r).slice(0,1200));if(!s.includes('/*noshot*/')){const f=path.join(dir,i+'.png');await p.screenshot({path:f});files.push(f)}}catch(e){console.log('STEP',i,e.message.slice(0,900))}if(E.V)console.log('step',i,Date.now()-t,'ms');i++}
await b.close();sv.kill();
if(files.length)execFileSync('python3',['-c',`
import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);im=[Image.open(x).convert('RGB') for x in f];w=max(i.width for i in im);h=max(i.height for i in im);r=(len(im)+c-1)//c;s=Image.new('RGB',(w*c+6*(c-1),h*r+6*(r-1)),'#111')
for k,i in enumerate(im):s.paste(i,((k%c)*(w+6),(k//c)*(h+6)))
s.save(o);print(o,s.size)`,out,E.COLS||'2',...files],{stdio:'inherit'});
process.exit()
