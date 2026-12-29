/* Drives the same drives with the physics as it is now and the physics as it was, and wants the same numbers to the last digit. No browser.
   node dev/same.mjs [what to compare with, a commit or a branch. The last commit if you don't say]
   For when something got faster and nothing was supposed to change. If you changed how a truck drives on purpose, this is meant to fail */
import vm from 'vm';import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';import {createHash} from 'crypto';
const here=new URL('..',import.meta.url).pathname,ref=process.argv[2]||'HEAD',files=['physics.js','axle.js','frame.js','rigs.js','suspend.js','tow.js','garage.js','parts.js','words.js','terrain.js'];
const load=read=>{const c={console,performance,structuredClone,module:undefined};vm.createContext(c);for(const f of files)vm.runInContext(read(f),c,{filename:f});vm.runInContext('Object.assign(this,{World,toPhysics,normalize,GARAGE,Sim,HZ,trailerOf});',c);return c};
const drives=[['monster','idaho',null],['monster','red','camp'],['cherokee','snow','camp']];
const drive=(c,worlds,[rig,map,tow])=>{const g=c.GARAGE.find(g=>g.id===rig)||c.GARAGE[0],P=c.toPhysics(c.normalize(g.versions.at(-1).build));let w=worlds[map];if(!w){w=worlds[map]=new c.World(map,'cedar');for(const _ of w.make());}if(tow)P.cart=c.trailerOf(tow,P,null);
  const s=new c.Sim(P,w),R=w.route,k=Math.round(R.length*.4),a=R[k],b=R[k+5],ctl={throttle:.5,brake:0,steer:0,park:false,reel:0};if(tow)s.tie(new c.Sim(P.cart,w));s.place(a[0],a[1],Math.atan2(b[0]-a[0],b[1]-a[1]),1);
  for(let i=0,n=c.HZ*6;i<n;i++){if(i%16===0)s.near=w.treesNear(s.ch.x[0],s.ch.x[2],7);ctl.steer=.35*Math.sin(i/900);ctl.throttle=i%3e3<2200?.55:.1;ctl.brake=i%3e3>2700?.5:0;s.step(ctl)}
  const all=[s,...(s.cart?[s.cart]:[])].flatMap(q=>[...q.ch.x,...q.ch.q,...q.ch.v,...q.ch.w,...q.wheels.flatMap(w=>[w.om,w.roll,w.N,w.uL,w.uB])]).concat(s.temp,s.burn,s.units[0].we);return{at:s.ch.x.map(v=>v.toFixed(3)).join(' '),sum:createHash('sha1').update(Buffer.from(Float64Array.from(all).buffer)).digest('hex').slice(0,12)}};
const now=load(f=>fs.readFileSync(path.join(here,f),'utf8')),was=load(f=>execFileSync('git',['show',`${ref}:./${f}`],{cwd:here,maxBuffer:1<<26}).toString()),A={},B={};let bad=0;
for(const d of drives){const a=drive(now,A,d),b=drive(was,B,d),ok=a.sum===b.sum;if(!ok)bad++;console.log(ok?'  ok  ':' FAIL ',d.filter(Boolean).join(', '),ok?`ends up at ${a.at}`:`now ${a.at}, was ${b.at}`)}
console.log(bad?`\n${bad} came out different from ${ref}`:'\nsame to the last digit');process.exit(bad?1:0);
