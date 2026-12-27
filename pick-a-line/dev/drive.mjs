// physics with no picture: does it sit still, move, tow, bend and burn the way it should? node dev/drive.mjs
import vm from 'vm';import fs from 'fs';
const dir=process.argv[2]||new URL('..',import.meta.url).pathname,c={console,performance,structuredClone,module:undefined};vm.createContext(c);
vm.runInContext(['physics.js','axle.js','frame.js','rigs.js','suspend.js','tow.js','garage.js','parts.js','words.js','terrain.js'].map(f=>fs.readFileSync(dir+'/'+f,'utf8')).join('\n')+'\nObject.assign(this,{World,toPhysics,normalize,GARAGE,Sim,SURF,HZ,WET,WHITE,WETRR,trailerOf,CARTS,specs,range,FUEL,shopNotes,rng,IN,LB,GRAV,DEG,SUSP,LBIN,compose,partsOf,armOf,studyRig,cleanParts,nameDesign,tellDesign,Words,SWAP,EXTRAS,effects,weakest,whatChanged,ENGINES,BOXES,MODS,STYLES,World});',c);
const{World,toPhysics,normalize,GARAGE,Sim,HZ}=c;let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)},yaw=s=>Math.atan2(s.ch.R[2],s.ch.R[8]);
const flat=(s=1)=>({top:1e6,gx:0,gz:0,water:null,ground(){return 0},surface(){return s},isWater(){return false}});
const step=(world,top=.35,x0=6,s=0)=>({top:1e6,gx:0,gz:0,water:null,ground(x,z){this.gx=0;this.gz=0;const u=(z-x0)/.12;if(u<=0)return 0;if(u>=1)return top;this.gz=top/.12;return top*u},surface(){return s},isWater(){return false}});
const go=(s,secs,ctl,each)=>{for(let i=0;i<secs*HZ;i++){s.step(typeof ctl==='function'?ctl(s,i/HZ):ctl);if(each&&i%96===0)each(s,i/HZ)}return s},P=(id,v)=>{const g=GARAGE.find(g=>g.id===id);return toPhysics(normalize((v?g.versions.find(x=>x.v===v):g.versions[g.versions.length-1]).build))};
const fwd=s=>s.ch.v[0]*s.ch.R[2]+s.ch.v[1]*s.ch.R[5]+s.ch.v[2]*s.ch.R[8];
// every surface has every number. One missing entry once made grass as slick as nothing at all
{const s=new Sim(P('monster'),flat());for(const[d,w]of[[0,0],[1,0],[0,1]]){s.weather(d,w);ok(`grip and drag are real numbers, wet ${d} white ${w}`,[...s.grip,...s.drag].length===c.SURF.length*2&&[...s.grip,...s.drag].every(v=>v>0&&v<3))}}
for(const g of GARAGE){const p=P(g.id),s=new Sim(p,flat()).place(0,0,0,1.5),x0=[...s.ch.x];go(s,2,{throttle:0,brake:1,steer:0,park:true});const slid=Math.hypot(s.ch.x[0]-x0[0],s.ch.x[2]-x0[2]);const u=s.units;u.forEach(q=>{q.range=u[0].u.cases.length-1;q.gear=1});go(s,6,{throttle:.5,brake:0,steer:0});const far=s.ch.x[2]-x0[2];ok(`${g.id} sits still, then goes`,slid<.03&&far>1.5&&Number.isFinite(far),`slid ${(slid*100).toFixed(1)} cm, went ${far.toFixed(1)} m`)}
globalThis.K={World,toPhysics,normalize,GARAGE,Sim,HZ,P,go,flat,step,ok,yaw,fwd,c};
if(fs.existsSync(new URL('./drive2.mjs',import.meta.url)))await import('./drive2.mjs');
console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
