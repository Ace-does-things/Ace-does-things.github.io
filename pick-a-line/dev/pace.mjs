// The clock in the drive loop (PACE, game.js), against pretend phones. A frame costs so much however long it covers, and so much for every moment it does cover, and the screen turns over sixty times a second.
//   node dev/pace.mjs     a few seconds, no browser
import fs from 'fs';
const s=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8'),src=s.slice(s.indexOf('const LIGHT='),s.indexOf('let fpsN=0')),mk=()=>new Function('App',src+';return App.pace')({});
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
console.log(bad?`\n${bad} FAILED`:'\nall good');process.exit(bad?1:0);
