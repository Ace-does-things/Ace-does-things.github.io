// node dev/steady.mjs   the angle and tire gauges hold still: they wait before they come out or change color, a steep lean doesn't wait, and a real rough road doesn't make them blink. SITE=dir, SHOT=file.png
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),site=process.env.SITE||new URL('..',import.meta.url).pathname,port=8300+Math.floor(Math.random()*500);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage(),errs=[];
let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)};p.on('pageerror',e=>errs.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());
for(const f of['mock.js','mine.js'])await p.addInitScript(fs.readFileSync(new URL('./'+f,import.meta.url),'utf8'));
await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});await p.evaluate('App.frozen=true;1');await p.addScriptTag({content:fs.readFileSync(new URL('./helpers.js',import.meta.url),'utf8')});
await p.evaluate(`(async()=>{await go('xj','burn','cedar');window.T1=1e6;performance.now=()=>T1;const real=setInterval;
  // gauges only, on made-up numbers. f(t) says how it's sitting
  window.pose=(secs,f)=>{const s=App.sim,out=[],D=Hands.D;for(let t=0;t<secs-1e-6;t+=.05){T1+=50;const q=f(t);D.pitch=q.pitch||0;D.roll=q.roll||0;s.wheels.forEach((w,i)=>{w.air=q.air&&!i?.2:0;w.slip=q.slip&&!i?2:0});Dash.steady(s,D.pitch,D.roll,Shop.S.back,Shop.S.tip,.05);if(Math.round(t*20)%6===0)Lay.watch();out.push([t,document.body.classList.contains('lean'),!!s.wheels[0].spun,!!s.wheels[0].hung,Dash.tone[1]])}return out};
  window.flips=(o,k)=>o.reduce((n,q,i)=>n+(i&&q[k]!==o[i-1][k]?1:0),0);window.first=(o,k,v)=>{const q=o.find(q=>v===undefined?q[k]:q[k]===v);return q?+q[0].toFixed(2):null};App.sim.axles.forEach(a=>a.locked=false)})()`);
const r=await p.evaluate(`(()=>{const tip=Shop.S.tip,o={tip},flat=()=>pose(8,()=>({}));flat();
  o.bump=pose(4,t=>({roll:t<.6?10:0})).some(q=>q[1]);flat();
  o.lean=first(pose(4,()=>({roll:10})),1);o.away=first(pose(8,()=>({})),1,false);flat();
  o.rock=flips(pose(20,t=>({roll:t%1<.7?10:4})),1);flat();
  o.steep=first(pose(2,()=>({roll:tip*.7})),1);flat();o.amber=first(pose(2,()=>({roll:tip*.7})),4,1);o.red=first(pose(2,()=>({roll:tip*.9})),4,2);o.down=first(pose(4,()=>({roll:tip*.5})),4,0);flat();
  o.blinkTone=flips(pose(20,t=>({roll:tip*(t%1<.5?.7:.66)})),4);flat();
  o.chirp=pose(5,t=>({slip:t%1<.4})).some(q=>q[2]);flat();o.spin=first(pose(4,()=>({slip:1})),2);o.grip=first(pose(4,()=>({})),2,false);flat();
  o.hop=pose(5,t=>({air:t%1<.4})).some(q=>q[3]);flat();o.hang=first(pose(4,()=>({air:1})),3);flat();
  App.sim.axles[1].locked=true;o.lock=first(pose(1,()=>({})),1);App.sim.axles[1].locked=false;return o})()`);
ok('one bump doesn’t bring the gauges out',!r.bump);ok('a real lean does, after a second or two',r.lean>=1&&r.lean<=2,r.lean+' s');ok('they stay about 4 seconds after',r.away>3&&r.away<5,r.away+' s');ok('rocking back and forth, they come out once and stay',r.rock<=1,r.rock+' changes in 20 s');
ok('a steep lean doesn’t wait',r.steep!=null&&r.steep<=.3,`${r.steep} s at ${(r.tip*.7).toFixed(0)}°, tips at ${r.tip.toFixed(0)}°`);ok('amber and red come on right away',r.amber===0&&r.red===0);ok('and take a while to go',r.down>=1&&r.down<=2,r.down+' s');ok('teetering on the edge of amber doesn’t blink',r.blinkTone<=1,r.blinkTone+' changes in 20 s');
ok('a chirp doesn’t turn a tire orange',!r.chirp);ok('real wheelspin does, after a second or two',r.spin>=1&&r.spin<=2,r.spin+' s');ok('and it stays as long after',r.grip>=1&&r.grip<=2,r.grip+' s');ok('a hop doesn’t turn a tire red',!r.hop);ok('hanging one does',r.hang>=1&&r.hang<=2,r.hang+' s');ok('lockers bring the gauges out right away',r.lock===0);
const m=await p.evaluate(`(()=>{const c=document.createElement('canvas');c.width=108;c.height=66;document.body.append(c);const red=()=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]===0xc0&&d[i+1]===0x67&&d[i+2]===0x5a)n++;return n};
  Dash.tilt(c,0,2,46,38);const a=red();Dash.tilt(c,0,36,46,38);const b=red();Dash.fits.delete(c);c.remove();return[a,b]})()`);ok('the manual’s gauge still goes red on its own',!m[0]&&m[1]>20,m.join(' then '));
// the real thing: half throttle up the hill, next to what the old rules would have done with the same drive
const d=await p.evaluate(`(()=>{parkAt(.3);const s=App.sim,D=Hands.D,n={out:[0,0],tire:[0,0],tone:[0,0]},was={};s.axles.forEach(a=>a.locked=false);let t4=-1e9,secs=0;const see=(k,i,v)=>{const id=k+i;if(id in was&&was[id]!==v)n[k.split('_')[0]][i]++;was[id]=v};
  const gr=App.gl.render;App.gl.render=()=>{};const R=App.world.route;for(let i=0;i<60*60;i++){T1+=1000/60;secs+=1/60;const x=s.ch.x[0],z=s.ch.x[2],f=s.ch.R;let b=1e9,k=0;for(let j=0;j<R.length;j++){const q=Math.hypot(R[j][0]-x,R[j][1]-z);if(q<b){b=q;k=j}}if(k>R.length-9)break;const g=R[k+5],e=Math.atan2(f[8]*(g[0]-x)-f[2]*(g[1]-z),f[2]*(g[0]-x)+f[8]*(g[1]-z));
    App.step(1/60,{throttle:.55,brake:0,steer:Math.max(-1,Math.min(1,e*2))});if(i%3===0){D.pitch=Math.asin(Math.max(-1,Math.min(1,f[5])))/DEG;D.roll=Math.asin(Math.max(-1,Math.min(1,f[3])))/DEG;Dash.steady(s,D.pitch,D.roll,Shop.S.back,Shop.S.tip,.05);
      s.wheels.forEach((w,j)=>{see('tire_'+j+'_',0,w.air>.06?2:w.slip>.45?1:0);see('tire_'+j+'_',1,(w.hung?2:0)+(w.spun?1:0))});const o=Dash.steeps(D.pitch,D.roll,Shop.S.back,Shop.S.tip);o.forEach((l,j)=>{see('tone_'+j+'_',0,l);see('tone_'+j+'_',1,Dash.tone[j])})}
    if(i%18===0){Lay.watch();const need=Math.abs(D.pitch)>9||Math.abs(D.roll)>7;if(need)t4=T1;see('out',0,need||T1-t4<4000);see('out',1,document.body.classList.contains('lean'))}}App.gl.render=gr;return{...n,secs:Math.round(secs)}})()`);
console.log(`  a real climb, ${d.secs} s. Changes before and after: gauges in or out ${d.out.join(' and ')}, tire colors ${d.tire.join(' and ')}, angle colors ${d.tone.join(' and ')}`);ok('tires change color far less on a real climb',d.tire[1]<d.tire[0]/3);
if(process.env.SHOT){await p.evaluate('App.sim.wheels[0].spun=true;Dash.tone=[0,1];document.body.classList.add("lean");Dash.fits.forEach(r=>r.key="");Dash.train($("tiresc"),App.sim);Dash.tilt($("tiltc"),6,34,Shop.S.back,Shop.S.tip,Dash.tone);1');await p.waitForTimeout(600);await p.screenshot({path:process.env.SHOT})}
ok('no errors',!errs.length,errs.join(' | '));console.log(bad?bad+' FAILED':'all good');await b.close();sv.kill();process.exit(bad?1:0);
