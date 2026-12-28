/* node dev/film/stills.mjs                 takes every picture the menus use and puts them in pics/. A few minutes
   node dev/film/stills.mjs p-red,j-first    just those. They're set up in stills.js
   env: OUT somewhere else to put them, SMALL=1 for a quick look, N how many slices each is added up from */
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),E=process.env,here=path.dirname(new URL(import.meta.url).pathname),site=path.resolve(here,'../..'),out=E.OUT||site+'/pics',port=8100+Math.floor(Math.random()*1800);fs.mkdirSync(out,{recursive:true});
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await(await b.newContext({viewport:{width:800,height:800}})).newPage();let bad=0;
p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
// the same sharper shadows and softer leaves the film gets
await p.route(/\/art\.js/,async r=>{let s=fs.readFileSync(site+'/art.js','utf8');for(const[a,b]of[['show:2048,size:2688','show:3072,size:4096'],['shadowNormalBias,0.),1.);','shadowNormalBias,0.)+normalize(cross(dFdx(vRay),dFdy(vRay)))*.035,1.);'],['float b=fract((q.x*5.+q.y*3.+floor(q.x*.5)*2.+floor(q.y*.5)*7.)/16.);','float b=hole.y;']]){if(!s.includes(a))throw Error('art.js moved: '+a);s=s.replace(a,b)}r.fulfill({body:s,contentType:'text/javascript'})});
await p.addInitScript(fs.readFileSync(site+'/dev/mine.js','utf8'));await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',null,{timeout:240000});await p.evaluate('App.frozen=true;1');
for(const f of['../helpers.js','lens.js','driver.js','film.js','shots.js','stills.js'])await p.addScriptTag({content:fs.readFileSync(path.join(here,f),'utf8')});
const all=await p.evaluate(()=>Object.keys(Film.SHOTS).filter(k=>/^[psjg]-/.test(k))),want=process.argv[2]?process.argv[2].split(','):all;
for(const id of want)try{const t=Date.now(),[w,h]=(id==='s-yard'?[1280,150]:{p:[720,300],s:[896,204]}[id[0]]||[640,800]).map(v=>E.SMALL?v/2:v);
  // the window's the picture's shape too, so nothing in the game puts the canvas back to some other size
  await p.setViewportSize({width:w,height:h});await p.evaluate(id=>Film.start(id).then(()=>1),id);
  const d=await p.evaluate(([w,h,N])=>{const c=App.gl.domElement;if(w!==Lens.W||h!==Lens.H||c.width!==w||c.height!==h)Lens.setup(w,h);Film.dress(.03);Film.frame(true,N);return App.gl.domElement.toDataURL('image/webp',.82).slice(23)},[w,h,+(E.N||7)]),f=path.join(out,id+'.webp');fs.writeFileSync(f,Buffer.from(d,'base64'));console.log(id.padEnd(12),Math.round(fs.statSync(f).size/1024)+' KB',((Date.now()-t)/1e3).toFixed(0)+'s')}catch(e){bad++;console.log('MISSED',id,e.message.slice(0,400))}
await b.close();sv.kill();process.exit(bad?1:0);
