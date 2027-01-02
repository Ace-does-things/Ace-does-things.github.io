// The clock in the drive loop (PACE, game.js), against pretend phones. A frame costs so much however long it covers, and so much for every moment it does cover, and the screen turns over sixty times a second.
//   node dev/pace.mjs     a few seconds, no browser
import fs from 'fs';
const s=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8'),src=s.slice(s.indexOf('const LIGHT='),s.indexOf('let fpsN=0')).replace(/^const GLIDE=[^]*?App\.glide=.*$/m,''),mk=()=>new Function('App','pref',src+';return App.pace')({},()=>null);
let bad=0;const ok=(n,v,say='')=>{if(!v)bad++;console.log(`${v?'  ok  ':' FAIL '} ${n}  ${say}`)};
// all: what a frame costs at sixty, in ms. A third of it or so goes by the time it covers. nz: how uneven it is. Every four seconds something else takes 25 ms
const go=(all,nz,pace,secs=90,seed=1)=>{let a=seed;const rnd=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296},load=Array.from({length:400},()=>1+nz*(rnd()+rnd()+rnd()-1.5)),P=all*.35,R=all-P;let t=0,raw=1/60,n=0,g=0,most=0,big=0;
  while(t<secs){const dt=Math.min(.05,raw),use=pace?pace.take(dt,t):dt;g+=use-dt;if(pace)most=Math.max(most,pace.owe);big=Math.max(big,use);const w=(R+P*use*60)*load[Math.floor(t*3.3)%400]+(Math.floor(t/4)!==Math.floor((t-raw)/4)?25:0);raw=Math.max(1,Math.ceil(w/16.667))/60;t+=raw;n++}return{fps:n/t,off:g,most,big}};
const f=v=>v.toFixed(1);
for(const all of[13,14,15]){const a=go(all,.02),p=mk(),b=go(all,.02,p);ok(`${all} ms a frame: a hiccup doesn't leave it at thirty`,a.fps<40&&b.fps>58&&!p.lost,`${f(a.fps)} without, ${f(b.fps)} with`)}
for(const all of[8,12,16,17,19,22,28,40])for(const nz of[.02,.15,.3]){let a=0,b=0,most=0,off=0;for(let k=1;k<7;k++){const u=go(all,nz,null,90,k),v=go(all,nz,mk(),90,k);a+=u.fps/6;b+=v.fps/6;most=Math.max(most,v.most);off=Math.max(off,Math.abs(v.off))}if(b<a-.5||most>.14||off>.14)ok(`${all} ms, unevenness ${nz}: no slower, and never far behind`,false,`${f(a)} then ${f(b)}, behind ${most.toFixed(3)} s`)}
ok('everywhere else it’s no slower, and the truck’s never more than a seventh of a second behind',!bad);
{const p=mk();let g=0;for(let i=0;i<600;i++)g+=p.take(1/60,i/60);ok('a steady sixty goes straight through',Math.abs(g-10)<1e-9&&!p.tries&&!p.owe)}
{const p=mk();let g=0;for(let i=0;i<600;i++)g+=p.take(1/120,i/120);ok('so does a hundred and twenty',Math.abs(g-5)<1e-9&&!p.tries)}
{const p=mk();let t=0,g=0;for(let i=0;i<1800;i++){t+=1/30;g+=p.take(1/30,t)}ok('a phone that only does thirty keeps real time, and it stops asking so often',Math.abs(g-60)<.15&&p.tries<12&&p.lost<=p.tries,`${p.tries} tries in a minute`)}
ok('thirty a second on purpose is left alone, and a pause starts it over',/App\.mode==='drive'&&gfx\.cap!==30\)dt=PACE\.take\(dt,t\/1e3\);else PACE\.rest\(\)/.test(s));
// the rest it takes by itself when a phone's gone slow and stayed there (WAKE). fps(t,rests) is the pretend phone
const nap=(fps,secs)=>{const A={mode:'drive'};new Function('App','pref',src)(A,()=>null);const w=A.wake,at=[];for(let t=0;t<secs;t+=.5)if(w.beat(fps(t,at),true,t)==='rest')at.push(t);return{at,w}};
{const u=nap((t,at)=>at.length||t<30?59:19,900);ok('sixty that falls to nineteen: a rest, two seconds in',u.at.length===1&&u.at[0]>=31&&u.at[0]<=32.5&&u.w.won===1,u.at.join(' '));ok('if it never falls again, the clock works that out and stops',!u.w.clock&&u.w.timed===20,`${u.w.timed} on the clock`)}
{const u=nap(()=>25,600);ok('a phone that’s only ever slow gets two and then it’s left alone',u.at.length===2&&!u.w.won,u.at.join(' '))}
{const u=nap(()=>30,600);ok('so does one saving its battery at thirty',u.at.length===2)}
{const u=nap(t=>t%20<9?59:22,600);ok('thirty busy stretches in ten minutes that a rest can’t help get fewer than one a minute',u.at.length<10,u.at.join(' '))}
{const u=nap(t=>t%10<1.5?30:59,600);ok('a short dip doesn’t set it off',!u.at.length)}
{const A={mode:'drive'};new Function('App','pref',src)(A,()=>null);const w=A.wake;for(let t=0;t<9;t+=.5)w.beat(59,true,t);let t=9;while(w.beat(19,true,t)!=='rest')t+=.5;ok('it’s a third of a second, and a pause ends it',w.resting(t*1e3+300)&&!w.resting(t*1e3+340)&&(w.hold=1e9,A.mode='pause',!w.resting(0)&&!w.hold))}
// a phone that drops so long after every rest. works: the shortest rest that does anything. lasts(len): how long that one holds
const learn=(works,lasts,secs=1200,D,more)=>{const A={mode:'drive',D,...more};new Function('App','pref',src)(A,()=>null);const w=A.wake,l=[],gaps=[];let good=18,slow=0,was=0,drops=0;for(let t=0;t<secs;t+=.5){const f=t<good?59:19;if(f<20)slow+=.5;if(w.beat(f,true,t)==='rest')drops++;if(w.hold){const n=Math.round(w.hold/10-t*100)/100;w.hold=0;l.push(n);gaps.push(t-was);was=t;if(n>=works-.006&&!(more?.bad&&w.drift&&w.won))good=t+lasts(n)}}return{l,slow,w,gaps,drops}};
{const u=learn(.33,()=>18);ok('a phone that lasts eighteen seconds: a rest every fifteen, and a drop every few minutes at most',u.gaps.slice(1).filter(g=>Math.abs(g-15)<=.5).length>u.gaps.length*.9&&u.slow/1200<.01,`${u.l.length} rests, ${u.drops} drops, ${u.slow} s slow in twenty minutes`);ok('and it goes back to the full one when that’s all that works',u.l.filter(n=>n<.33).length<=2,u.l.slice(0,8).join(' '))}
{const u=learn(.15,()=>18);ok('it finds the shortest rest that works and stays with it',u.l.slice(-10).every(n=>n===.15)&&u.l.filter(n=>n===.1).length<=2,u.l.slice(0,12).join(' '))}
{const u=learn(.1,n=>n<.2?9:18);ok('one that wears off early isn’t worth it',u.l.slice(-10).every(n=>n===.22),u.l.slice(0,12).join(' '))}
{const u=learn(.33,()=>12);ok('one that only lasts twelve gets them closer together',u.w.every>=8&&u.w.every<12&&u.slow/1200<.02,`every ${u.w.every}, ${u.slow} s slow`)}
{const u=learn(.33,()=>18,200,{v:0});ok('standing still, it goes a little early',u.gaps.slice(2).every(g=>g<=15),u.gaps.slice(0,6).join(' '))}
{const glide=()=>{},a=learn(.15,()=>18,1200,null,{glide}),b=learn(.15,()=>18,1200,null,{glide,bad:1});ok('the glide stays when it does no harm',a.w.drift&&a.l.slice(-5).every(n=>n===.15));ok('and goes when it spoils the rest',!b.w.drift&&b.w.spoiled&&b.l.slice(-5).every(n=>n===.15)&&!b.w.miss,`${b.slow} s slow, ${b.l.slice(0,8).join(' ')}`)}
{const go=w=>learn(.33,()=>18,200,{v:5},{sim:{ch:{w}}}).gaps.slice(2);ok('straight and level it goes two seconds early, and in a turn it waits',go([0,.01,0]).every(g=>g<=13.5)&&go([0,.5,0]).some(g=>g>=15))}
{const u=nap(()=>59,1800);ok('a device that never drops never gets one',!u.at.length&&!u.w.timed&&!u.w.hold)}
{const glide=()=>{};let i=0;const a=learn(.33,()=>[18,9,7,6,5,8][i++%6],600,null,{glide});ok('a warm phone that drops sooner and sooner doesn’t cost it the glide',a.w.drift&&!a.w.spoiled&&a.w.every===8,`every ${a.w.every} s, ${a.drops??''}`)}
// the glide, looked at from the driver's seat: how fast the middle distance comes at you, frame by frame, before, during and after
for(const[len,v]of[[.1,4],[.15,6],[.33,6]]){const g=s.slice(s.indexOf('const GLIDE='),s.indexOf('const LENS=')),A={};let clock=0,from=0,anim=null;const cv={style:{},animate(k,o){from=clock;const z=parseFloat(k[1].transform.slice(6))-1;return anim={get currentTime(){return(clock-from)*1e3},cancel(){anim=null},z}}};
  new Function('App','cv','D','C','still','clamp',g)(A,cv,{v},{yaw:0},false,(v,a,b)=>Math.min(b,Math.max(a,v)));const G=A.gliding,seen=[];let x=0,was=null,rest=0;for(let i=0;i<120;i++){clock=i/60;if(clock>=rest-1e-9)x+=G.take(1/60)*v;if(i===20){G.start(len);rest=clock+len+1/60}const sc=anim?anim.z*(clock-from):cv.style.transform?parseFloat(cv.style.transform.slice(6))-1:0,at=x*.014+sc;if(was!==null)seen.push((at-was)/(v*.014/60));was=at}
  ok(`${len} s at ${Math.round(v*2.24)} mph: no jerk, and no time lost`,Math.min(...seen)>.9&&Math.max(...seen)<1.1&&Math.abs(x-2*v)<v*.02&&!G.on&&!cv.style.transform,`speed stays between ${f(Math.min(...seen)*100)} and ${f(Math.max(...seen)*100)} percent`)}
ok('thirty a second on purpose doesn’t get any',/WAKE\.beat\(App\.fps,on&&gfx\.cap!==30&&/.test(s));
console.log(bad?`\n${bad} FAILED`:'\nall good');process.exit(bad?1:0);
