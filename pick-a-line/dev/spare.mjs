/* Work that got skipped, and you can't tell. About a minute:
     node dev/spare.mjs    MAP=open or forest
   1  grass: sow keeps the dice every spot rolled. Plants the same ground with and without them, and it has to come out the same
   2  glass: both programs of a two sided window get kept (bothSides in lib/three-lib.js). Same picture as working them out again, and none get worked out while nothing changes */
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';
let bad=0;const ok=(n,g,x='')=>{console.log((g?'  ok   ':' FAIL  ')+n+(x?'  '+x:''));if(!g)bad++};
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),site=process.env.SITE||new URL('..',import.meta.url).pathname,dev=site+'/dev/',port=8100+Math.floor(Math.random()*800),map=process.env.MAP||'open';
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await(await b.newContext({viewport:{width:560,height:260},deviceScaleFactor:1,hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(280000);p.on('pageerror',e=>ok('no errors',false,e.message));await p.route(/googleapis|gstatic|supabase/,r=>r.abort());
for(const f of['mock.js','mine.js','meter.js'])await p.addInitScript(fs.readFileSync(dev+f,'utf8'));await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready');
await p.evaluate(async m=>{App.frozen=true;App.setGfx({...App.SETS.High,sharp:.5,glow:0});Shop.pick('monster');App.setMap(m,'cedar');App.setHour('morning.clear');await App.drive();App.C.mode=4;App.act.ahead()},map);
const grass=await p.evaluate(()=>{const t=App.trail,x=App.sim.ch.x[0],z=App.sim.ch.x[2],plant=(x,z)=>{t.sowing=t.sow(x,z);while(t.sowing)t.sowing.next();const B=t.plan;return JSON.stringify([[...B.n],B.p.map((a,i)=>[...a.subarray(0,B.n[i]*5)])])};let same=0,n=0,plants=0;
  for(let i=0;i<12;i++){const a=x+i*2.3,b=z+i*(i>8?5:1.1);const A=plant(a,b);t.dice.i.fill(2e9);const C=plant(a,b);n++;plants+=t.plan.n.reduce((a,b)=>a+b);if(A===C)same++}return{same,n,plants}});
ok('grass: comes out exactly the same',grass.same===grass.n&&grass.plants>1000,`${grass.plants} plants, ${grass.same} of ${grass.n} plantings`);
const glass=await p.evaluate(()=>{const S=App.trail.scene,G=App.gl,g=G.getContext(),seen=new Set(),two=[];let n=0;S.traverse(o=>{const m=o.material;if(m&&!Array.isArray(m)&&m.transparent&&m.side===2&&!m.forceSinglePass&&!seen.has(m)){seen.add(m);two.push(m);const k=m.customProgramCacheKey;m.customProgramCacheKey=function(){n++;return k.call(m)}}});
  const snap=()=>{G.render(S,App.cam);const w=g.drawingBufferWidth,h=g.drawingBufferHeight,d=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,d);return d},diff=(a,b)=>{let k=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])k++;return k};
  const fresh=()=>{for(const m of two)m.needsUpdate=true;return snap()};const A=fresh();snap();n=0;const B=snap(),idle=n;let d=diff(A,B);
  // a new color, and then a different kind of material, both have to show up
  const vis=two.filter(m=>m.color);const was=vis.map(m=>m.color.getHex());for(const m of vis){m.color.set('#ff2000');m.opacity=.9}const C=snap();const moved=diff(B,C);d+=diff(C,fresh());vis.forEach((m,i)=>m.color.setHex(was[i]));for(const m of vis){m.flatShading=!m.flatShading;m.needsUpdate=true}const D=snap();d+=diff(D,fresh());d+=diff(D,snap());return{two:two.length,idle,d,moved}});
ok('glass: nothing worked out again while nothing changes',glass.idle===0,`${glass.two} see-through materials`);ok('glass: same picture, also after it changes',glass.d===0&&(glass.moved>0),`${glass.d} different, ${glass.moved} moved by a new color`);
await b.close();sv.kill();process.exit(bad?1:0);
