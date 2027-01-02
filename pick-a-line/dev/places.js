// The spots dev/fast.mjs measures, and the ones its pictures are taken from. Same seed, same hour, same place on the road every time, so two runs can be laid side by side.
// Needs dev/helpers.js. at(): go there. move(c): one frame's worth of something happening, for the parts of a frame that only cost when things move
(()=>{const nap=ms=>new Promise(r=>setTimeout(r,ms)),still={throttle:0,brake:1,steer:0,park:true};
// what the graphics menu's five buttons set. The first four are what they've always been, and a saved one has to keep meaning what it meant
window.LEVELS={Low:{sharp:1,shade:0,grass:1,wood:0,land:0},Medium:{sharp:1.5,shade:1,grass:1,wood:1,land:1},High:{sharp:2,shade:2,grass:2,wood:2,land:2},Max:{sharp:3,shade:2,grass:2,wood:3,land:3}};
const drive=async(rig,map,seed,hour,{tow=null,parts=[],mode=4,k=.4,brief=null}={})=>{if(App.mode==='drive'||App.mode==='pause'){App.pause(true);await App.leave();await nap(60)}if(Room?.on||Bench.on){Bench.close();await nap(60)}if(App.mode==='title'){await App.toGarage();await nap(60)}
    Shop.pick(rig);Shop.hook(tow&&{kind:tow,load:null});for(const p of parts)if(!Shop.o.body.parts.includes(p))Shop.o.body.parts.push(p);App.setMap(map,seed);App.setHour(hour);
    // a job hands the land a brief. This is how free roam gets one, for the fire
    const C0=Country;if(brief)Country=class extends C0{constructor(m,s,b){super(m,s,b||brief)}};try{await App.drive()}finally{Country=C0}if(App.mode!=='drive')throw Error('never got going: '+$('toast').textContent);
    const w=App.world,R=w.route;let n=Math.round(k*(R.length-1));
    // on the big maps, the place along the main road with the most trees around it
    if(w.big&&k==='woods'){let b=-1;for(let i=6;i<R.length-12;i++){let v=0;for(let j=-4;j<=4;j++)v+=w.woods.at(R[i+j][0],R[i+j][1]);if(v>b){b=v;n=i}}}
    n=Math.min(R.length-8,Math.max(3,n));const a=R[n],b=R[n+3];const down=()=>w.big?jump(a[0],a[1],Math.atan2(b[0]-a[0],b[1]-a[1])):parkAt(n/(R.length-1));down();App.C.mode=mode;App.act.ahead();
    // once to bring the land in, then again now that it's all there, with everything that grows planted fresh. Otherwise what's under the tires, and what's growing, depends on how busy the machine was
    calm();App.trail.at=null;App.trail.sowing=null;down();App.act.ahead();paint();return n},
  // follow the road from wherever it's parked, the way crawl() does but one frame at a time and with nothing new made along the way
  road=window.road=()=>{const c={throttle:0,brake:0,steer:0,park:false,reel:0};let k=0;return dt=>{const s=App.sim,R=App.world.route,x=s.ch.x[0],z=s.ch.x[2],f=s.ch.R;let b=1e9;for(let j=Math.max(0,k-3);j<Math.min(R.length,k+12)||b>1e8&&j<R.length;j++){const d=(R[j][0]-x)**2+(R[j][1]-z)**2;if(d<b){b=d;k=j}}const g=R[Math.min(R.length-1,k+5)],e=Math.atan2(f[8]*(g[0]-x)-f[2]*(g[1]-z),f[2]*(g[0]-x)+f[8]*(g[1]-z)),v=s.ch.v[0]*f[2]+s.ch.v[1]*f[5]+s.ch.v[2]*f[8];c.throttle=Math.max(0,Math.min(.85,(3.4-v)*1.2+.2));c.steer=Math.max(-1,Math.min(1,e*2));App.step(dt,c)}},
  idle=()=>dt=>{};
// open country, where the land comes from a second thread, so there's real waiting to do. Somewhere exact, or wherever that world starts
const out=async at=>{if(App.mode==='drive'||App.mode==='pause'){App.pause(true);await App.leave();await nap(3000)}if(App.mode==='title'){await App.toGarage();await nap(60)}Shop.pick('monster');Shop.hook(null);App.setMap('open','cedar');App.setHour('dawn.clear');await App.drive(at||undefined);App.C.mode=4;
    const fed=()=>App.world.waiting.size||App.trail.todo.length||typeof Billow!=='undefined'&&Billow.at&&Billow.k>.3&&!(Billow.deep?.n>15);await nap(1500);for(let i=0;i<1500&&(i<20||fed());i++){const x=App.sim.ch.x;App.world.follow(x[0],x[2],20);App.trail.update(.02,App.sim,App.view,App.cam);App.draw(.02);await nap(8)}calm();paint()};
/* for the first while after it opens, the game takes the garage's photos of every truck and unpacks some music, all in the background. That's a lot of memory for ten seconds or so, and then it's given back.
   Wait till it's over, or it lands on whichever level happens to be getting measured */
const quiet=async()=>{for(let i=0,ok=0;i<900&&ok<15;i++){const busy=Photo.line.length||App.mode==='garage'&&!Photo.all||[...Sound.bufs.values()].some(p=>p.job&&!p.job.b&&!p.job.tape);ok=busy?0:ok+1;await nap(100)}};
window.SPOTS={
  woods:{say:'thick woods, pulling the camp trailer',at:()=>drive('monster','forest','cedar','morning.clear',{tow:'camp',k:'woods'}),move:road},
  rock:{say:'slickrock at evening',at:()=>drive('monster','red','cedar','evening.clear',{k:.45}),move:road},
  snow:{say:'the snow pass, snowing',at:()=>drive('monster','snow','cedar','midday.snow'),move:road},
  night:{say:'rain at night with every lamp on',at:()=>drive('monster','idaho','cedar','night.rain',{parts:['roof lights','fog lights','rock lights']}),move:road},
  fire:{say:'a fire in the timber',at:async()=>{await drive('monster','forest','cedar','evening.smoke',{brief:{fire:1,burn:W=>behind(W,150)}});const F=App.trail.fire,x=App.sim.ch.x;F.tick(.1,x,App.cam);
      // up to the edge of it: the nearest stretch that's burning, from forty metres back on the side that hasn't gone yet
      let b=1e9,l=null;for(const q of F.line)if(q&&q.h>2){const d=Math.hypot(q.x-x[0],q.z-x[2]);if(d<b){b=d;l=q}}if(!l)throw Error('nothing burning');jump(l.x+l.b.x*40,l.z+l.b.z*40,Math.atan2(-l.b.x,-l.b.z));App.act.ahead();for(let i=0;i<40;i++){App.step(1/60,still);F.tick(1/60,App.sim.ch.x,App.cam)}paint()},move:()=>dt=>App.step(dt,still)},
  cab:{say:'from the driver’s seat',at:()=>drive('monster','idaho','cedar','morning.clear',{mode:1}),move:road},
  garage:{say:'the garage',at:async()=>{if(App.mode==='drive'||App.mode==='pause'){App.pause(true);await App.leave();await nap(60)}if(Bench.on){Bench.close();await nap(60)}if(App.mode==='title'){await App.toGarage();await nap(60)}Shop.pick('monster');Shop.hook(null);App.setMap('idaho','cedar');App.setHour('morning.clear');await nap(80);await quiet();App.G.idle=0;App.draw(.016)},move:idle},
  bench:{say:'the engine bench, motor cut open',at:async()=>{await SPOTS.garage.at();Bench.open('engine');await nap(200);Room.open();await nap(400);App.draw(.016)},move:idle},
  open:{say:'open country, where you start',at:()=>out(null),move:()=>dt=>App.step(dt,still)},
  peak:{say:'on the peak with the lookout, at sunrise',at:()=>out([-6466,4198,1.05]),move:()=>dt=>App.step(dt,still)},
  title:{say:'the opening screen',at:async()=>{if(App.mode!=='title'){await SPOTS.garage.at();await App.toTitle();await nap(80)}await quiet();App.draw(.016)},move:idle}};
/* let the land, the trees and the grass finish arriving. The country only gets a few thousandths of a second a frame to make more of itself, so on a busy machine it'd still be half made when a slow frame or two
   looked like nothing was happening. In here a frame always takes a sixtieth of a second however long it really took, and nothing runs out of time, so the same place comes out the same every run */
window.calm=(max=240)=>{const real=performance.now.bind(performance);let t=real(),last=-1,same=0;performance.now=()=>t;try{for(let i=0;i<max&&same<4;i++){if(App.mode==='drive')App.step(1/60,still);Meter.reset();App.draw(1/60);t+=1000/60;const k=Meter.tris[0]+Meter.draws[0]*1e7,w=App.world;same=k===last&&!App.trail?.sowing&&!App.trail?.owed&&!App.trail?.wood?.late&&!(App.mode==='drive'&&w?.big&&!w.near.has(App.sim.ch.x[0],App.sim.ch.x[2]))?same+1:0;last=k}}finally{delete performance.now}return same>=4};
// one frame, and what it asked for. shadows: 'rig' draws the small picture again, 'land' the big one
window.asked=shadows=>{if(shadows==='rig')SHADE.owner=null;if(shadows==='land')SHADE.stale=2;if(App.mode==='drive')App.step(1/60,still);Meter.reset();App.draw(1/60);const M=Meter;return{draws:M.draws.slice(),tris:M.tris.map(Math.round),n:M.n,progs:M.progs,unis:M.unis,passes:M.passes,up:M.up,ups:M.ups}};
// what's on the screen, a line for each kind of thing: how many draws, how many triangles
window.listed=()=>{const G=App.gl,real=G.renderBufferDirect,by=new Map(),S=App.mode==='drive'||App.mode==='pause'?App.trail.scene:App.stage.scene;let pass=0;const sm=G.shadowMap,rs=sm.render;sm.render=function(){pass=1;const r=rs.apply(this,arguments);pass=0;return r};
  G.renderBufferDirect=function(cam,scene,geo,mat,obj,group){const own=obj.material,m=Array.isArray(own)?own[0]:own,key=(pass?'shadow of ':'')+(obj.name||m?.name||(m?.customProgramCacheKey?.()||'')||m?.type),r=geo.drawRange,all=geo.index?geo.index.count:geo.attributes.position.count,n=Math.max(0,Math.min(all,r.start+r.count)-r.start)/3*(obj.isInstancedMesh?obj.count:1),e=by.get(key)||[0,0,0];e[0]++;e[1]+=n;e[2]+=obj.isInstancedMesh?obj.count:0;by.set(key,e);return real.apply(this,arguments)};
  SHADE.stale=2;SHADE.owner=null;App.draw(1/60);G.renderBufferDirect=real;sm.render=rs;return[...by].sort((a,b)=>b[1][1]-a[1][1]).map(([k,[d,t,i]])=>`${String(d).padStart(4)} ${String(Math.round(t)).padStart(8)} ${i?String(i).padStart(6):'      '}  ${k}`)};
})();
