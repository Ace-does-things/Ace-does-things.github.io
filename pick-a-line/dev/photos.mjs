// Truck photos stay on the phone through an update unless trucks look different (looks in tools/ship.py). This takes one of every truck in the game before and after your change, and checks that they only differ when ship.py says to take them again.
// When only art.js or physics.js changed and every photo's the same, it says so in tools/looks.json, and people keep the photos they have. Run ship.py before it, and again after if it says to.
//   node dev/photos.mjs [REF]     REF: what to compare with, origin/main unless you say. About a minute
import {createRequire} from 'module';import {spawn,execFileSync} from 'child_process';import path from 'path';import fs from 'fs';import os from 'os';
let pw;try{pw=createRequire('/opt/npm-tools/')('playwright')}catch{pw=createRequire('/')('playwright')}
const HERE=path.resolve(new URL('..',import.meta.url).pathname),ref=process.argv[2]||'origin/main',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'photos-'));let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',n,x)};
execFileSync('tar',['-x','-C',tmp],{input:execFileSync('git',['archive',ref,'pick-a-line'],{cwd:path.dirname(HERE),maxBuffer:2**30})});
const OLD=tmp+'/pick-a-line',read=d=>{try{return JSON.parse(fs.readFileSync(d+'/tools/looks.json','utf8'))}catch{return{}}},was=read(OLD),now=read(HERE);
// scripts ship.py leaves out that still have a hand in taking one: the page's own plumbing, music that happens to be playing, and little helpers. Anything else that turns up belongs with the ones that count
const FINE=new Set('game pad layout reel shop longshop open terrain bore tape audio score'.split(' ')),NOT=new Set(/NOT = set\("""([^"]*)"""/.exec(fs.readFileSync(HERE+'/tools/ship.py','utf8'))[1].split(/\s+/));
const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),servers=[];
const run=async(dir,look)=>{const port=8300+Math.floor(Math.random()*1600);servers.push(spawn('python3',['-m','http.server',String(port),'-d',dir],{stdio:'ignore'}));await new Promise(r=>setTimeout(r,600));
  const p=await(await b.newContext({viewport:{width:640,height:360}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(240000);await p.route(/googleapis|gstatic|supabase/,r=>r.abort());for(const f of['mock.js','mine.js'])await p.addInitScript(fs.readFileSync(HERE+'/dev/'+f,'utf8'));
  await p.goto(`http://localhost:${port}/page.html`);await p.waitForFunction('typeof App!=="undefined"&&App.ready');await p.evaluate(()=>{Photo.soon=()=>{};Photo.ahead=()=>{};App.toGarage();1});await p.waitForFunction('App.mode==="garage"&&$("loading").classList.contains("gone")');
  await p.evaluate(()=>{App.frozen=true;1});await p.waitForTimeout(400);
  let c;if(look){c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.startPreciseCoverage',{callCount:true,detailed:false});await c.send('Profiler.takePreciseCoverage')}
  const shots=await p.evaluate(async()=>{Photo.free=()=>true;const out={};for(const[n,x]of[...GARAGE.map(g=>[g.id,g.versions.at(-1).build]),...PLATFORMS.map(q=>['new '+q.id,buildOf(q)])]){const c=await Photo.take(x),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s='';for(let i=0;i<d.length;i+=8192)s+=String.fromCharCode(...d.subarray(i,i+8192));out[n]=[JSON.stringify(x),btoa(s)]}return out});
  const who={};if(look)for(const s of(await c.send('Profiler.takePreciseCoverage')).result){const l=s.functions.filter(f=>f.ranges[0].count&&f.functionName).map(f=>f.functionName);if(l.length&&s.url.includes(':'+port+'/'))who[new URL(s.url).pathname.slice(1).replace(/\.js$/,'')]=l.slice(0,5).join(' ')};return{shots,ran:Object.keys(who),who,errs}};
try{
const[A,B]=await Promise.all([run(OLD),run(HERE,true)]);
// how far off the worst dot is, for the trucks that are the same build in both. A changed build asks for its own photo anyway
const off=[];let same=0;for(const k in B.shots){const a=A.shots[k],z=B.shots[k];if(!a||a[0]!==z[0])continue;const p=Buffer.from(a[1],'base64'),q=Buffer.from(z[1],'base64');let m=0,n=0;for(let i=0;i<p.length;i++){const d=Math.abs(p[i]-q[i]);if(d>m)m=d;if(d>2)n++}if(m>2)off.push(`${k} (${n} dots, by up to ${m})`);else same++}
ok('every truck got its photo taken',!A.errs.length&&!B.errs.length&&Object.keys(B.shots).length>20,[...A.errs,...B.errs].join());
const odd=B.ran.filter(f=>NOT.has(f)&&!FINE.has(f));ok('nothing ship.py leaves out has a hand in a photo',!odd.length,odd.map(f=>f+': '+B.who[f]).join('; '));
console.log(`      ${same} look the same${off.length?', and these don’t: '+off.join(', '):''}`);
if(!was.look)console.log('      '+ref+' is from before photos were kept, so there’s nothing to keep');
else if(was.look===now.look)ok('photos are kept, and they’re all still right',!off.length);
else if(was.truck!==now.truck)console.log('      something that only draws trucks changed, so photos get taken again');
else if(off.length)console.log('      trucks look different, so photos get taken again');
else if(!bad){fs.writeFileSync(HERE+'/tools/looks.json',JSON.stringify({...now,look:was.look})+'\n');console.log('      art.js or physics.js changed and no photo did, so people keep theirs. Run tools/ship.py again')}
}finally{await b.close();for(const s of servers)s.kill();fs.rmSync(tmp,{recursive:true,force:true})}
process.exit(bad?1:0);
