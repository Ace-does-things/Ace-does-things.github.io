// the loading picture stops drawing ahead of a page that's too busy to take its frames, on an iPhone and on a Mac, and carries on after. node dev/reel.mjs [DIR]
// In Safari every frame waiting is a copy in memory. Chrome doesn't keep them like that, so this counts frames and says it's Safari to get the limit turned on
import {createRequire} from 'module';import {spawn} from 'child_process';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=8300+Math.floor(Math.random()*900);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)};
for(const[name,most,o]of[['iPhone',44,{viewport:{width:874,height:402},deviceScaleFactor:3,hasTouch:true,isMobile:true}],['Mac',280,{viewport:{width:1792,height:1080},deviceScaleFactor:2}]]){
  const c=await b.newContext(o),p=await c.newPage();await p.route(/googleapis|gstatic|pics.road/,r=>r.abort());/* no pieces, so it's the drawn one */await p.addInitScript(()=>Object.defineProperty(Navigator.prototype,'vendor',{get:()=>'Apple Computer, Inc.'}));
  await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});
  const r=await p.evaluate(async()=>{App.frozen=true;const nap=ms=>new Promise(r=>setTimeout(r,ms)),[w,h,d]=Reel.size(),mb=w*d*h*d*4/1048576;let n=0;const t=Reel.tell;Reel.tell=function(f,...a){if(f==='seen')n++;return t.call(this,f,...a)};
    Reel.hide();await nap(200);Reel.show();await nap(1500);const before=n;n=0;const e=performance.now()+4000;while(performance.now()<e);/* everything that piled up comes in at once, ahead of anything new */await nap(0);const held=n;await nap(1500);return{thread:!!Reel.far,before,held,mb:Math.round(held*mb),after:n-held}});
  ok(`${name}: it's on its own thread, and moving`,r.thread&&r.before>3,JSON.stringify(r));ok(`${name}: four seconds of a busy page leaves no more than ${most} MB waiting`,r.held>0&&r.mb<=most,r.mb+' MB');ok(`${name}: and it picks up again`,r.after>3,r.after+' frames');await c.close()}
console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
