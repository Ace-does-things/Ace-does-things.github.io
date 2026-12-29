// deep water, checked against people who put real trucks in it: what floats, what the current does, how long it takes to fill, what stops a motor. node dev/water.mjs [tank,push,creeks,fill,motor,yard,trucks,cost]   about 25 seconds
//   tank: the University of New South Wales put a Nissan Patrol and a Yaris in a tank, filled it a little at a time and pulled on them (WRL TR2017/07). What it takes to drag an axle says how much is left standing on it
//   push: models of an Audi Q7 in a flume, side on to the current (Xia 2014). The deeper it was the slower the water had to go to move it, and that says how hard it was pushing
//   creeks: Jarrett's formula for steep creeks with rocks in them. The USGS measured 1.2 to 1.35 m/s in ones .7 to 1 m deep (OFR 84-733)
//   fill: cars in the water float for a minute to two and a half with the windows up, and half a minute with them down. The end with the motor goes first
import fs from 'fs';import {spawn} from 'child_process';import {fileURLToPath} from 'url';
const ALL=['tank','push','creeks','fill','motor','yard','trucks'],only=process.argv[2]?.split(','),T0=performance.now();
// each part by itself, all at once, and then the one with a stopwatch in it when it's quiet
if(!only){const run=n=>new Promise(done=>{const p=spawn(process.execPath,[fileURLToPath(import.meta.url),n]);let o='';p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);p.on('close',c=>done([o.trimEnd(),c]))}),l=await Promise.all(ALL.map(run));l.push(await run('cost'));for(const[o]of l)console.log(o);const n=l.filter(q=>q[1]).length;console.log(n?n+' FAILED':'all good',((performance.now()-T0)/1e3).toFixed(0)+' s');process.exit(n?1:0)}
globalThis.Backcountry??=class{};globalThis.document??={createElement:()=>({})};globalThis.window??={};
const c=new Function(['physics.js','axle.js','frame.js','rigs.js','suspend.js','tow.js','garage.js','parts.js','words.js','gear.js','terrain.js','land.js','happen.js','trouble.js','story.js','sheets.js','jobs.js','job.js','deck.js','odd.js'].map(f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8')).join('\n')+'\nconst n0=v=>Math.round(v).toLocaleString("en-US"),plural=(n,w)=>n+" "+w+(n===1?"":"s");return{World,Country,SHEETS,TRUCKS,Sim,toPhysics,normalize,GARAGE,HZ,creekSpeed,floatsAt}')();
const{Sim,HZ,toPhysics,normalize}=c;let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)},part=(n,f)=>{if(only.includes(n)){console.log({tank:'two real ones in a tank',push:'how hard a current pushes',creeks:'how fast creeks run',fill:'floating, and filling up',motor:'what stops a motor',yard:'the crossings in the yard',trucks:'every truck',cost:'what it costs'}[n]);f()}},inch=m=>(m*39.37).toFixed(0);
// flat ground with water on it. u: how fast it's going, across the truck
const pond=(h,u=0,s=2)=>({top:1e6,gx:0,gz:0,water:h,u,ground(){this.gx=this.gz=0;return 0},surface(){return s},isWater(){return this.water>0},level(){return this.water},flow(x,z,d,o){o[0]=this.u;o[1]=0;return o}}),HOLD={throttle:0,brake:1,steer:0,park:true};
const build=id=>structuredClone(c.TRUCKS.find(t=>t.id===id)?.build||c.GARAGE.find(g=>g.id===id).versions.at(-1).build),truck=(id,w,f)=>{const b=normalize(typeof id==='string'?build(id):id);f?.(b);const s=new Sim(toPhysics(b),w);s.units.forEach(u=>{u.range=u.u.cases.length-1;u.gear=1});return s},go=(s,secs,q,each)=>{for(let i=0;i<secs*HZ;i++){s.step(typeof q==='function'?q(s):q);if(each&&i%96===0&&each(s,i/HZ))break}return s},carry=l=>l.reduce((a,b)=>a+b.N,0),speed=s=>s.ch.v[0]*s.ch.R[2]+s.ch.v[1]*s.ch.R[5]+s.ch.v[2]*s.ch.R[8];
// down a line at an easy speed: up the page at x = p, or across it (h) at z = p
const line=(v,p=0,h=0)=>q=>{const s=speed(q),R=q.ch.R;return{throttle:Math.max(0,Math.min(1,.55-(s-v)*.9)),brake:s>v+.8?.3:0,steer:Math.max(-1,Math.min(1,(h?q.ch.x[2]-p:p-q.ch.x[0])*.18-(Math.atan2(R[2],R[8])-h)*1.4))}};
const wagon=o=>normalize({engine:{kind:'diesel',hp:200,torque:320},...o}),axle=(name,position,track,type)=>({name,position,track,suspension:{type}});

part('tank',()=>{
  // 2478 kilos, 1290 of it on the back axle, and the floor half a metre up
  const s=truck(wagon({name:'Patrol',body:{style:'wagon',width:72.4,nose:32,tail:46.6,tall:52},weight:2478/.4536,frontWeight:48,belly:16.2,cgHeight:29,tires:{size:30.6,width:10.4,wheel:16,psi:32,tread:'all'},axles:[axle('dana 44',0,61,'radius'),axle('dana 44',117,61.4,'radius')]}),pond(-1)).place(0,0,0,1.5);s.hull.leak=0;go(s,.5,HOLD);
  const dry=carry(s.axles[1].w),l=[[.40,8.5],[.61,6.0],[.73,4.5],[.92,2.1],[.97,0]].map(([h,kN])=>{s.world.water=h;go(s,2.5,HOLD);return[h,carry(s.axles[1].w)/dry,kN/9.45]});
  ok('the weight left on its back axle is what they measured, at every depth',l.every(([,a,b])=>Math.abs(a-b)<.12),l.map(([h,a,b])=>`${inch(h)} in: ${a.toFixed(2)}, theirs ${b.toFixed(2)}`).join('. '));
  ok('the back floats first, because the motor’s up front',carry(s.axles[0].w)>s.P.total*9.81*.1&&s.ch.R[5]<-.01,`${(carry(s.axles[0].w)/9.81).toFixed(0)} kg still on the front`);
  // 1045 kilos and a driver, 47% of it on the back, and the floor 6 inches up
  const y=truck(wagon({name:'Yaris',body:{style:'wagon',width:66.5,nose:33,tail:36,tall:46},weight:1105/.4536,frontWeight:53,belly:4.9,cgHeight:21,tires:{size:23,width:7.3,wheel:15,psi:33,tread:'all'},axles:[axle('dana 30',0,58,'independent'),axle('dana 30',100.4,57.5,'independent')],engine:{kind:'gas',hp:106,torque:103}}),pond(-1)).place(0,0,0,1);y.hull.leak=0;go(y,.8,HOLD);
  const y0=carry(y.axles[1].w),Y0=carry(y.wheels),m=[[.30,4.1,7.67],[.40,2.79,6.6],[.50,1.7,6.1],[.60,0,0]].map(([h,k,K])=>{y.world.water=h;go(y,2,HOLD);return[h,carry(y.axles[1].w)/y0,k/4.64,carry(y.wheels)/Y0,K/9.93]});
  ok('a Yaris too, and its back tires come up off the bottom in two feet',m.every(([,a,b])=>Math.abs(a-b)<.15),m.map(([h,a,b])=>`${inch(h)} in: ${a.toFixed(2)}, theirs ${b.toFixed(2)}`).join('. '));ok('all four of them together',m.slice(0,3).every(q=>Math.abs(q[3]-q[4])<.18),m.slice(0,3).map(([h,,,a,b])=>`${inch(h)} in: ${a.toFixed(2)}, theirs ${b.toFixed(2)}`).join('. '))});

part('push',()=>{
  const o=wagon({name:'Q7',body:{style:'wagon',width:78,nose:37,tail:45,tall:52},weight:2345/.4536,frontWeight:52,belly:8.1,cgHeight:26,tires:{size:30.4,width:10.4,wheel:18,psi:38,tread:'all'},axles:[axle('dana 44',0,65,'independent'),axle('dana 44',118.2,66,'independent')]});
  // just the current, by itself: hold it still and add up everything that pushes it sideways
  const shove=(id,h,u,yaw)=>{const s=truck(id,pond(h,0)).place(0,0,yaw,1);s.hull.leak=0;go(s,1.5,HOLD);s.world.u=u;for(let i=0;i<20;i++)s.swim(1/60);let X=0;for(const b of new Set([s.ch,...s.wheels.map(q=>q.b)]))b.push=x=>{X+=x};s.water();return X};
  // theirs slid at .551 of what was left on the tires, and it floated in .67 m. By their own formula what's left goes down in a straight line from one to the other
  const l=[[.35,3.35],[.45,2.2],[.5,1.74],[.55,1.33],[.6,.94]].map(([h,u])=>{const want=.551*9.81*2345*(1-h/.67),got=shove(o,h,u,0);return[h,u,got/want,got]});
  ok('a current side on pushes about as hard as it did on theirs',l.every(([,,k])=>k>.7&&k<1.35)&&Math.abs(l.reduce((a,q)=>a+q[2],0)/5-1)<.15,l.map(([h,u,k])=>`${inch(h)} in at ${u} m/s: ${k.toFixed(2)} of it`).join('. '));
  // four times the push for twice the speed, and a lot more of it from the side
  const a=shove('c-xj',.62,1,0),b=shove('c-xj',.62,2,0),f=shove('c-xj',.62,2,-Math.PI/2);
  ok('twice as fast is about four times the push',b/a>3&&b/a<4.6,`${(b/a).toFixed(1)} times`);ok('and there’s a lot more truck to push on from the side',b/f>1.8&&b/f<5,`${(b/4.448).toFixed(0)} lb from the side and ${(f/4.448).toFixed(0)} from the front, two feet deep`);
  // and in the yard's own words: how fast it has to go to walk a stock Cherokee sideways
  const slides=h=>{const s=truck('c-xj',pond(h)).place(0,0,0,1.2);s.hull.leak=0;for(let i=0;i<HZ*14;i++){s.world.u=i/HZ*.35;s.step(HOLD);if(Math.abs(s.ch.v[0])>.08&&i>HZ*.4)return s.world.u}return 9},q=[.4,.6,.8].map(slides);ok('the deeper it is, the less it takes to slide one',q[0]>q[1]*1.2&&q[1]>q[2]*1.2&&q[2]<2.4,`16 inches takes ${q[0].toFixed(1)} m/s, 24 takes ${q[1].toFixed(1)}, 31 takes ${q[2].toFixed(1)}`)});

part('creeks',()=>{
  const l=[[.7,.02],[.85,.025],[1,.03]].map(([d,s])=>c.creekSpeed(d,s));ok('three foot creeks run three miles an hour',l.every(v=>v>1&&v<2.4),l.map(v=>v.toFixed(2)).join(', ')+' m/s');
  // on the real maps: always downhill, never crazy, and faster when they're up
  let n=0,up=0,most=0,where='',slow=0,o=[0,0],o2=[0,0],faster=0;for(const id of[1,5,9,14,22,27]){const S=c.SHEETS[id],w=new c.Country(S.map,'sheet '+id,S);for(const _ of w.make());for(const k of w.creeks)for(let i=3;i<k.pts.length-3;i+=5){const p=k.pts[i],d=w.level(p.x,p.z)-w.ground(p.x,p.z);if(!(d>.03)||!w.isWater(p.x,p.z))continue;w.rise=0;w.flow(p.x,p.z,d,o);const v=Math.hypot(o[0],o[1]),q=k.pts[Math.min(k.pts.length-1,i+3)],r=k.pts[i-3];n++;if((q.x-r.x)*o[0]+(q.z-r.z)*o[1]<0)up++;if(v>most){most=v;where=`sheet ${id}, ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`}if(d>.1&&v<.2)slow++;w.rise=.6;w.flow(p.x,p.z,w.level(p.x,p.z)-w.ground(p.x,p.z),o2);if(Math.hypot(o2[0],o2[1])>v)faster++;w.rise=0}}
  ok('on six maps every creek runs downstream',up===0,`${n} spots`);ok('none of them faster than a real one would',most<2.2&&slow<n*.02,`${most.toFixed(2)} m/s at the most, ${where}. ${slow} spots standing still`);ok('and they run faster when they’re up',faster>n*.9,`${(100*faster/n).toFixed(0)}% of the spots. The rest are backed up behind a bigger one`)});

part('fill',()=>{
  // five feet of water, engine off, and somebody's inside
  const down=id=>{const s=truck(id,pond(1.6)).place(0,0,0,-.35);s.dead=true;let on=0,nose=0,when=300;go(s,300,HOLD,(q,t)=>{if(t>6&&!nose)nose=q.ch.R[5];on=carry(q.wheels)>q.P.total*9.81*.25?on+.1:0;if(on>2){when=t-2;return true}});return[when,nose]};
  const a=down('c-xj'),b=down('c-sub'),o=down('c-willys');
  ok('a stock Cherokee floats for a minute or two before it’s on the bottom',a[0]>45&&a[0]<190,`${a[0].toFixed(0)} s`);ok('and a Suburban',b[0]>45&&b[0]<200,`${b[0].toFixed(0)} s`);ok('nose down, because that’s where the motor is',a[1]<-.02&&b[1]<-.02,`${(Math.asin(-a[1])*57.3).toFixed(0)} and ${(Math.asin(-b[1])*57.3).toFixed(0)} degrees`);
  ok('with half doors it’s over before it starts',o[0]<30,`${o[0].toFixed(0)} s`)});

part('motor',()=>{
  const at=(id,h,secs,f)=>{const s=truck(id,pond(h),f).place(0,0,0,.6);const e=[];go(s,secs,{throttle:0,brake:1,steer:0},q=>{for(const v of q.events.splice(0))e.push(v[0]+(v[2]?' '+v[2]:''))});return[s,e]};
  const hs=id=>{const P=toPhysics(normalize(build(id)));return P.hs},P=toPhysics(normalize(build('c-xj'))),spark=P.hs+P.belly+(P.hood-P.belly)*.62,air=P.hs+P.intake[1];
  {const[s]=at('c-xj',.5,20);ok('sitting in 20 inches of water doesn’t bother it',!s.dead&&!s.units[0].off&&s.spark<.2)}
  {const[s,e]=at('c-xj',(spark+air)/2,12);ok('over the plug wires it quits, and nothing’s hurt',!s.dead&&s.units[0].off==='wet'&&s.damp_,`wires at ${inch(spark)} inches, air at ${inch(air)}`);s.world.water=-1;let t=0;go(s,60,{throttle:.4,brake:1,steer:0},(q,T)=>{t=T;return!q.units[0].off});ok('dry it off and it starts',t>5&&t<40,`${t.toFixed(0)} s`)}
  {const[s,e]=at('c-xj',air+.1,6);ok('over the intake and it’s full of creek',s.dead&&e.includes('drown'))}
  {const[s]=at('c-xj',air+.1,10,b=>b.snorkel=true);ok('not with a snorkel on it',!s.dead&&!s.units[0].off)}
  {const s=truck('c-xj',pond((spark+air)/2),b=>b.engine={kind:'diesel',hp:140,torque:260}).place(0,0,0,.6);go(s,12,{throttle:0,brake:1,steer:0});ok('a diesel hasn’t got a spark to get wet',!s.dead&&!s.units[0].off&&!s.spark)}
  // through a hole just deep enough to be trouble, at a walk and at a run
  const hole=(v,d)=>{const w=pond(0);w.water=0;w.ground=function(x,z){this.gx=0;const t=Math.max(0,Math.min(1,(z-6)/4)),u=Math.max(0,Math.min(1,(26-z)/4)),k=Math.min(t,u);this.gz=k<1&&k>0?(t<u?-d/4:d/4):0;return-d*k};w.isWater=(x,z)=>z>6&&z<26;const s=truck('c-xj',w).place(0,-4,0,1);for(const b of[s.ch,...s.cars])b.v[2]=v;for(const q of s.wheels)q.om=v/q.ax.a.wheel.R;go(s,30,line(v),q=>q.ch.x[2]>30);return s},slow=hole(1.4,.74),fast=hole(5.5,.74);
  ok('29 inches at a walk is fine',!slow.dead&&!slow.units[0].off&&slow.ch.x[2]>28,`spark ${slow.spark.toFixed(2)}`);ok('and at a run it gets wet',fast.spark>slow.spark+.15||fast.dead,fast.dead?'drowned':`spark ${fast.spark.toFixed(2)}`)});

part('yard',()=>{
  const w=new c.World('yard','x');for(const _ of w.make());
  const over=(id,i,v=1.4)=>{const z0=36.75+i*7.5,s=truck(id,w).place(20,z0,Math.PI/2,1.2);let far=0,light=1;const W=s.P.total*9.81;go(s,45,line(v,z0,Math.PI/2),q=>{far=Math.max(far,q.ch.x[2]-z0);if(q.sea.on)light=Math.min(light,carry(q.wheels)/W);return q.ch.x[0]>50});return{across:s.ch.x[0]>50,s,far,light}};
  const a=['c-xj','c-toy','c-sam','c-sub'].map(id=>over(id,0)),b=['c-xj','c-toy','c-sam','c-sub'].map(id=>over(id,1)),d=over('c-xj',3);
  ok('anything stock gets across the foot deep one, and two feet',[...a,...b].every(q=>q.across&&!q.s.dead),`two feet leaves ${b.map(q=>(100*q.light).toFixed(0)+'%').join(', ')} of the weight on the tires`);
  ok('four feet takes a stock Cherokee with it',!d.across&&d.far>2,`${d.far.toFixed(0)} m downstream`);
  const boat=over('amphib',3,2.2);ok('the puddle jumper goes right across',boat.across,`${boat.far.toFixed(0)} m downstream`)});

part('trucks',()=>{
  // nothing blows up, whatever it's in and however it went in
  const ids=[...c.TRUCKS.map(t=>t.id),...c.GARAGE.map(g=>g.id)];let worst=0,who='';const lost=[];for(const id of ids)for(const[h,yaw,flip]of[[.6,.3,0],[1.5,1.2,0],[2.6,2,1]]){const w=pond(h,1.6),s=truck(id,w).place(0,0,yaw,.8);if(flip){s.ch.w[2]=6}for(const b of[s.ch,...s.cars])b.v[2]=4;go(s,5,{throttle:.7,brake:0,steer:.3},q=>{const v=Math.hypot(...q.ch.v);if(!(v<30)){lost.push(id+' '+h);return true}if(v>worst){worst=v;who=id+' in '+inch(h)+' inches'}})}
  ok(`all ${ids.length} of them, thrown in at an angle, right way up and rolling`,!lost.length,lost.length?lost.join(', '):`${worst.toFixed(1)} m/s at the most, ${who}`);
  const l=ids.map(id=>{const P=toPhysics(normalize(build(id)));return P.boat?null:[id,c.floatsAt(P,.5)]}).filter(q=>q&&q[1]);ok('every one that floats takes at least two feet to lose half its weight',l.every(([,d])=>d>.5&&d<2.2),l.sort((a,b)=>a[1]-b[1]).slice(0,3).map(([i,d])=>`${i} ${inch(d)}`).join(', ')+' inches are the lowest')});

part('cost',()=>{
  const time=(id,h)=>{const s=truck(id,pond(h,.8)).place(0,0,0,1);go(s,1.5,HOLD);let b=1e9;for(let k=0;k<7;k++){const t=performance.now();go(s,1,{throttle:.3,brake:.2,steer:0});b=Math.min(b,performance.now()-t)}return b/60};time('c-xj',-1);const a=time('c-xj',-1),b=time('c-xj',.6);ok('up to its doors in a creek, a frame of physics is less than half again as long',b<a*1.5+.05,`${b.toFixed(2)} ms, ${a.toFixed(2)} dry`)});
process.exit(bad?1:0);
