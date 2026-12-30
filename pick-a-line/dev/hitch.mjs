// Which frames of a drive take too long, and what they were doing. It drives a road by itself and lists the slow ones, longest first, with what each part took and what ran the most.
//   node dev/hitch.mjs     env: MAP=forest SECS=30 THR=8 (milliseconds) TOP=22 VIEW=4 RIG=monster HOUR=morning.clear LV=High DESK=1 THROTTLE=4 (a slower processor) SITE=dir
//   PAINT=1 draws it for real and says how dark every frame came out, to look for black ones. PICS=dir keeps the ones that jump
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const E=process.env,paintAll=E.PAINT==='1',site=path.resolve(E.SITE||new URL('..',import.meta.url).pathname);
if(!paintAll)await import(site+'/dev/quick.mjs');
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),here=f=>fs.readFileSync(site+'/dev/'+f,'utf8'),port=8300+Math.floor(Math.random()*1600);
const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,600));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--js-flags=--expose-gc']});
const phone=E.DESK!=='1',[w,h]=(E.WH||(paintAll?'334x188':'667x375')).split('x').map(Number);
const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:phone,isMobile:phone}),p=await ctx.newPage(),errs=[];p.setDefaultTimeout(1200000);
p.on('pageerror',e=>errs.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());
for(const f of['mock.js','mine.js','meter.js'])await p.addInitScript(here(f));
await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready');await p.evaluate('App.frozen=true;1');
for(const f of['helpers.js','places.js'])await p.addScriptTag({content:here(f)});
await p.addStyleTag({content:'body>*:not(#view){visibility:hidden!important}body>*:not(#view) *{visibility:hidden!important}'});
const cfg={map:E.MAP||'forest',secs:+(E.SECS||60),mph:+(E.MPH||22),thr:+(E.THR||8),view:+(E.VIEW||4),rig:E.RIG||'monster',hour:E.HOUR||'morning.clear',lv:E.LV||'High',paint:paintAll,road:+(E.ROAD||0),pics:!!E.PICS};
await p.evaluate(async c=>{App.setGfx({glow:0,...App.SETS[c.lv],sharp:c.paint?1:App.SETS[c.lv].sharp});Shop.pick(c.rig);App.setMap(c.map,'cedar');App.setHour(c.hour);await App.drive();App.C.mode=c.view;App.act.ahead()},cfg);
const cdp=await ctx.newCDPSession(p);if(E.THROTTLE)await cdp.send('Emulation.setCPUThrottlingRate',{rate:+E.THROTTLE});
if(!paintAll){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:400});await cdp.send('Profiler.start')}
const r=await p.evaluate(async c=>{function __mark__(){const t=performance.now();let k=0;while(performance.now()-t<30)k++;return t}const mark=__mark__();
 const T_={},stack=[],wrap=(o,k,name)=>{if(!o||typeof o[k]!=='function')return;const f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{const d=performance.now()-t;T_[name]=(T_[name]||0)+d}}};
 const t=App.trail,W=App.world;
 const names=['soil','falling','pick','scatter','show','sortTrees','track','crush','reek','steam','spray','wakes','tend','slid','box','drift_','slideTo','better','acrossFrom','casts','singe'];
 for(const n of names)wrap(t,n,n);wrap(W,'follow','follow');wrap(t.cuts,'tick','cuts');wrap(t.paper,'work','paper.work');wrap(App.gl,'render','gl.render');wrap(App.gl.shadowMap,'render','(shadow)');wrap(App.view,'update','view.update');wrap(Sound,'update','sound');wrap(Score,'tick','score');wrap(Hands,'sync','hands');wrap(Way,'tick','way');wrap(App,'step','STEP');
 const ev=[],g=App.gl.getContext();for(const n of['linkProgram','texStorage2D','texImage2D','readPixels','generateMipmap','renderbufferStorage','framebufferTexture2D']){const f=g[n];g[n]=function(...a){ev.push(n+(n.startsWith('tex')?`(${a[n==='texStorage2D'?3:3]}x${a[4]})`:''));return f.apply(g,a)}}
 const roads=W.roads||[];const main=W.route&&!W.big?W.route.map((q,i,l)=>({x:q[0],z:q[1]})):(roads.filter(r=>r.pts.length>40).sort((a,b)=>b.len-a.len)[c.road]?.pts||roads[0].pts);
 let s=0;const P=main.map((q,i)=>{if(i)s+=Math.hypot(q.x-main[i-1].x,q.z-main[i-1].z);return{x:q.x,z:q.z,s}});
 const a=P[4],bb=P[8];if(W.big&&!W.open_)jump(a.x,a.z,Math.atan2(bb.x-a.x,bb.z-a.z));else{const x=App.sim.ch.x;let k=0,d=1e9;P.forEach((q,i)=>{const e=Math.hypot(q.x-x[0],q.z-x[2]);if(e<d){d=e;k=i}});P.splice(0,Math.min(k,P.length-60))}
 const man=wheelman(P,1),out=[],all=[],lum=[],lt=[];new PerformanceObserver(l=>{for(const e of l.getEntries())lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({entryTypes:['longtask']});
 const slow=[],N=c.secs*60;let pn=App.gl.info.programs.length,ids=new Set(App.gl.info.programs.map(q=>q.id));let prevL=null,px=null,out_=0;const x0=[...App.sim.ch.x],pics=[];
 for(let i=0;i<N;i++){await new Promise(r=>{const m=new MessageChannel();m.port1.onmessage=r;m.port2.postMessage(0)});if(i%4===0)await new Promise(r=>setTimeout(r,0));
  for(const k in T_)T_[k]=0;ev.length=0;Meter.reset();const m=man(App.sim,c.mph);if(m.done)break;
  // stuck: put it back a little farther on
  if(Math.abs(m.v)<.3)out_++;else out_=0;if(out_>240||m.off>9){const q=P[Math.min(P.length-3,m.k+6)],q2=P[Math.min(P.length-1,m.k+8)];App.sim.place(q.x,q.z,Math.atan2(q2.x-q.x,q2.z-q.z),1);out_=0}
  const t0=performance.now();App.step(1/60,m.c);const t1=performance.now();App.draw(1/60);const t2=performance.now(),d=t2-t0;all.push(d);
  if(c.paint){const w=g.drawingBufferWidth,h=g.drawingBufferHeight;px??=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let L=0,dark=0,n=0;for(let j=0;j<px.length;j+=52){const v=(px[j]+px[j+1]+px[j+2])/3;L+=v;if(v<24)dark++;n++}L/=n;lum.push([+L.toFixed(1),+(dark/n).toFixed(3)]);if(prevL!=null&&(Math.abs(L-prevL)>18||dark/n>.35)&&pics.length<24){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),im=x.createImageData(w,h);for(let j=0;j<h;j++)im.data.set(px.subarray((h-1-j)*w*4,(h-j)*w*4),j*w*4);for(let j=3;j<im.data.length;j+=4)im.data[j]=255;x.putImageData(im,0,0);pics.push([i,+prevL.toFixed(0),+L.toFixed(0),cv.toDataURL('image/jpeg',.8)])}prevL=L}
  for(const q of App.gl.info.programs)if(!ids.has(q.id)){ids.add(q.id);ev.push('NEW['+q.name+' '+q.cacheKey.slice(0,40).replace(/\s+/g,' ')+' ~ '+q.cacheKey.slice(-160)+']')}
  if(d>c.thr)slow.push([t0,t2,i]);if(d>c.thr||ev.some(e=>/link|readP|texSt|renderb/.test(e)&&!(c.paint&&e==='readPixels')))out.push({i,ms:+d.toFixed(1),x:App.sim.ch.x.map(v=>+v.toFixed(0)).join(),up:Math.round(Meter.up/1024),ev:[...new Set(ev)].join(' ').slice(0,420),by:Object.entries(T_).filter(q=>q[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,7).map(q=>q[0]+' '+q[1].toFixed(1)).join(', ')})}
 const q=[...all].sort((a,b)=>a-b),at=k=>+q[Math.floor(q.length*k)].toFixed(1);return{mark,slow,n:all.length,dist:Math.round(Math.hypot(App.sim.ch.x[0]-x0[0],App.sim.ch.x[2]-x0[2])),mid:at(.5),p95:at(.95),p99:at(.99),max:q.at(-1),over:[8,12,16,25,40].map(v=>v+':'+all.filter(d=>d>v).length).join(' '),out,lum,pics,lt:lt.filter(q=>q[1]>50).slice(0,30)}},cfg);
const why={};if(!paintAll){const{profile:P}=await cdp.send('Profiler.stop'),id=new Map(P.nodes.map(q=>[q.id,q])),par=new Map();for(const q of P.nodes)for(const c of q.children||[])par.set(c,q.id);let t=P.startTime,off=null;const S=P.samples.map((s,i)=>{t+=P.timeDeltas[i];return[t/1e3,s]});for(const[t,s]of S){let q=s;while(q){if(id.get(q).callFrame.functionName==='__mark__')break;q=par.get(q)}if(q){off=t-r.mark;break}}
 const nm=c=>(c.functionName||'anon')+'@'+c.url.split('/').pop().split('?')[0]+':'+(c.lineNumber+1);let k=0;for(const[a,b2,i]of r.slow){while(k<S.length&&S[k][0]<a+off)k++;const m=new Map();let j=k;for(;j<S.length&&S[j][0]<b2+off;j++){const d=(S[j+1]?.[0]??S[j][0])-S[j][0],seen=new Set();for(let q=S[j][1];q;q=par.get(q)){const n=nm(id.get(q).callFrame);if(seen.has(n)||/evaluate|^anon@:|root|draw@game|update@smoke|anon@$/.test(n))continue;seen.add(n);m.set(n,(m.get(n)||0)+d)}}why[i]=[...m].sort((x,y)=>y[1]-x[1]).slice(0,9).map(([n,v])=>n+' '+v.toFixed(0)).join(' < ')}
 globalThis.GC=1}
console.log(cfg.map,cfg.lv,cfg.hour,'frames',r.n,'dist',r.dist,'mid',r.mid,'p95',r.p95,'p99',r.p99,'max',r.max.toFixed(1),'over',r.over,'errs',errs.slice(0,3));
if(cfg.paint){const L=r.lum.map(q=>q[0]);console.log('lum min',Math.min(...L),'max',Math.max(...L),'dark max',Math.max(...r.lum.map(q=>q[1])));if(E.PICS){fs.mkdirSync(E.PICS,{recursive:true});for(const[i,a,b2,d]of r.pics){fs.writeFileSync(`${E.PICS}/${cfg.map}-${i}-${a}-${b2}.jpg`,Buffer.from(d.split(',')[1],'base64'));console.log('jump at',i,a,'->',b2)}}}
for(const o of r.out.sort((a,b)=>b.ms-a.ms).slice(0,+(E.TOP||22)))console.log(o.i,o.ms+'ms','up',o.up+'K',o.x,'|',o.by,'|',o.ev,'\n      ',why[o.i]);
await b.close();sv.kill();process.exit(0);
