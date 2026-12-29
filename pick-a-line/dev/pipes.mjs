/* Go over the pipes on engines you build.
   node dev/pipes.mjs check             every layout with every header, every way of boosting it, with and without a cooler, the rest picked at random, and every motor in the catalog. About a minute and a half
   node dev/pipes.mjs check 200 7       two hundred at random from seed 7
   node dev/pipes.mjs check '{"layout":"V","cyl":8,"air":"twin"}' "Jeep 4.0"      just these
   node dev/pipes.mjs look OUT.jpg '{"d":{"air":"turbo"},"v":"f34l"}' '{"d":"Jeep 4.0","v":"right"}' ...     pictures. v: front back left right top under f34 f34l r34 r34l low34 low34l, or dir:[x,y,z], with at:[x,y,z] and size:.5 to get close (env: W, H, COLS, SITE=dir) */
import {createRequire} from 'module';import {spawn,execFileSync} from 'child_process';import fs from 'fs';import path from 'path';import os from 'os';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');const[mode,...rest]=process.argv.slice(2),E=process.env,here=path.dirname(new URL(import.meta.url).pathname),site=path.resolve(E.SITE||path.join(here,'..')),port=9100+Math.floor(Math.random()*800);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
// just enough of the game to draw an engine: every script up to boost.js, on an empty page. That opens in a second, where the whole game takes half a minute
const tags=fs.readFileSync(path.join(site,'page.html'),'utf8').match(/<script src="[^"]+"><\/script>/g),last=tags.findLastIndex(t=>/boost|plumbing|cutaway/.test(t)),blank=`<!doctype html><meta charset="utf-8"><body>${tags.slice(0,last+1).join('')}`;
const open=async()=>{const p=await(await b.newContext({viewport:{width:640,height:360}})).newPage();p.setDefaultTimeout(180000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route(/googleapis|gstatic/,r=>r.abort());await p.route('**/pipes.html',r=>r.fulfill({contentType:'text/html',body:blank}));await p.goto(`http://localhost:${port}/pipes.html`);await p.addScriptTag({content:fs.readFileSync(path.join(here,'pipes.js'),'utf8')});return p};
if(mode==='look'){const[out,...l]=rest,p=await open(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pipes-')),files=[];await p.evaluate(([w,h])=>{Pipes.setup(w,h);return 1},[+(E.W||900),+(E.H||720)]);for(const q of l)try{const f=path.join(dir,files.length+'.jpg');fs.writeFileSync(f,Buffer.from(await p.evaluate(q=>Pipes.look(q),JSON.parse(q)),'base64'));files.push(f)}catch(e){console.log('no picture of',q,e.message.slice(0,400))}
  if(files.length)execFileSync('python3',['-c',`
import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);im=[Image.open(x).convert('RGB') for x in f];w,h=im[0].size;r=(len(im)+c-1)//c;s=Image.new('RGB',(w*c+4*(c-1),h*r+4*(r-1)),'#222')
for k,i in enumerate(im):s.paste(i,((k%c)*(w+4),(k//c)*(h+4)))
s.save(o,quality=92);print(o,s.size)`,out,E.COLS||'3',...files],{stdio:'inherit'});await b.close();sv.kill();process.exit()}
const pages=await Promise.all(Array.from({length:Math.min(4,os.cpus().length)},open)),num=rest.length&&rest.every(v=>/^\d+$/.test(v));
const todo=rest.length&&!num?rest.map(v=>v[0]==='{'?JSON.parse(v):v):await pages[0].evaluate(([n,seed])=>{let s=seed;const R=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},P=l=>l[R()*l.length|0],K=o=>P(Object.keys(o)),U=(a,b)=>+(a+(b-a)*R()).toFixed(1);
  const any=o=>{const L=P(LAYOUTS),D=R()<.28,wild=R()<.25;return Forge.tidy({layout:L.layout,cyl:L.cyl,plane:P(['cross','flat']),fuel:D?'diesel':P(['87','91']),head:D?K(POTS):K(HEADS),bore:wild?U(55,140):U(80,112),stroke:wild?U(45,145):U(75,110),block:K(BLOCKS),feed:K(FEEDS),jets:P([0,1,2]),air:K(AIRS_),size:+R().toFixed(2),cooler:P([0,1,2]),intake:K(INTAKES),header:K(HEADERS),pipe:wild?U(1.25,5):U(2,3.5),dual:R()<.5,muffler:K(PIPES),...o})};
  if(n)return Array.from({length:n},()=>any());const l=Object.keys(REALS);for(const L of LAYOUTS)for(const header in HEADERS)for(const air in AIRS_)for(const cooler of air==='none'||air==='roots'||air==='screw'?[0]:[0,1+(R()<.5)])l.push(any({layout:L.layout,cyl:L.cyl,header,air,cooler,...(['roots','screw','centri'].includes(air)?{fuel:'91',head:K(HEADS)}:{})}));return l},num?[+rest[0],+(rest[1]||1)]:[0,20261227]);
const t0=Date.now(),all=[];let i=0,sick=0;await Promise.all(pages.map(async p=>{while(i<todo.length){const n=i,d=todo[i++];try{const r=await p.evaluate(d=>Pipes.check(d),d);if(r.length)sick++;for(const q of r)all.push({...q,d,n})}catch(e){sick++;all.push({what:'broke',a:e.message.split('\n').slice(0,3).join(' | ').slice(0,300),b:'',at:[],by:0,d,n})}}}));
if(E.OUT)fs.writeFileSync(E.OUT,JSON.stringify(all));
const by=new Map();for(const q of all){const k=[q.what,q.a.replace(/[-\d]+$/,''),q.b.replace(/[-\d]+$/,'')].join(' : ');(by.get(k)||by.set(k,[]).get(k)).push(q)}
console.log(`${todo.length} engines, ${sick} with something wrong, ${Math.round((Date.now()-t0)/1000)} seconds`);
for(const[k,l]of[...by].sort((a,b)=>b[1].length-a[1].length)){const n=new Set(l.map(q=>q.n)).size,w=l.reduce((a,q)=>q.by>a.by?q:a);console.log(`${String(n).padStart(4)}  ${k}   worst ${w.by} mm at ${w.at.join(' ')}`);if(!E.SHORT){const{name,...d}=typeof w.d==='string'?{}:w.d;console.log('        '+(typeof w.d==='string'?w.d:JSON.stringify(Object.fromEntries(['layout','cyl','fuel','head','bore','stroke','feed','jets','air','size','cooler','intake','header','pipe','dual','muffler'].map(k=>[k,d[k]]))) ))}}
await b.close();sv.kill();process.exit(all.length?1:0);
