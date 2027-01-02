/* The scenery in open country that came out of photos: rimrock, brush, cottonwoods, fences and poles, and whether any of it gets in the way of somebody driving. No browser, about half a minute.
     node dev/scenery.mjs        WORD=moose for another world */
import {game} from './fake.mjs';
const word=process.env.WORD||'cedar',c=game(),{Atlas,Tract,Wilds,ROADS}=c,run=g=>{let r;while(!(r=g.next()).done);return r.value};let bad=0;const ok=(n,v,x='')=>{if(v!==true)bad++;console.log(v===true?'  ok  ':' FAIL ',n,x)};
const A=new Atlas(word),S=[[0,0],[-1,0],[0,1],[-1,1]].map(([I,J])=>{const t=new Tract(A,I,J);run(t.make());return t}),slope=(t,x,z,d=2)=>Math.hypot(t.height(x+d,z)-t.height(x-d,z),t.height(x,z+d)-t.height(x,z-d))/2/d;

/* ---------- the rimrock ---------- */
const faces=[];let drop=0;for(const t of S)for(let z=t.lz+9;z<t.lz+2040;z+=7)for(let x=t.lx+9;x<t.lx+2040;x+=7){if(t.rim.at(x,z)<.5)continue;t.height(x,z);if(t.edge){faces.push([t,x,z]);let lo=1e9,hi=-1e9;for(let k=0;k<8;k++)for(const r of[3,6]){const y=t.height(x+Math.cos(k*.785)*r,z+Math.sin(k*.785)*r);lo=Math.min(lo,y);hi=Math.max(hi,y)}drop+=hi-lo}}
drop/=faces.length||1;ok('there are cliffs, and they’re tall ones',faces.length>150&&drop>9,`about ${(faces.length*49/2.8/1609).toFixed(1)} miles of them on ${S.length} sheets, ${(drop*3.28).toFixed(0)} ft down in the space of 40`);
let close=0,n=0;for(const t of S){const at=(x,z)=>{n++;if(t.has(x,z)&&t.rim.at(x,z)>.02)close++};for(const r of t.roads)for(const p of r.pts)for(const[a,b]of[[0,0],[9,0],[-9,0],[0,9],[0,-9]])at(p.x+a,p.z+b);for(const k of t.creeks)for(const p of k.pts)at(p.x,p.z);for(const p of[...t.pads,...t.spots])at(p.x,p.z)}ok('none of them on a road, a creek or a landing, or right beside one',close===0,`${n} spots`);
let rim=0;for(const t of S)for(let s=0;s<=2048;s+=4)for(const[x,z]of[[t.lx+s,t.lz],[t.lx+s,t.lz+2048],[t.lx,t.lz+s],[t.lx+2048,t.lz+s]])if(t.rim.at(x,z)>0)rim++;ok('none of them on the line between two sheets',rim===0);
let off=0,far=0;const o=new Float32Array(6);for(let i=0;i<faces.length;i+=3){const[t,x,z]=faces[i],top=t.height(x,z),y=A.bluff(x,z,A.coarse(x,z,3),o);off++;far+=Math.abs(y-top)}far/=off;ok('from across the valley the cliff’s where it is when you get there',far<6,`off by ${far.toFixed(1)} m`);
let trees=0,grown=0;for(let i=0;i<faces.length;i+=4){const[t,x,z]=faces[i];for(const q of t.block(Math.floor(x/32),Math.floor(z/32))){trees++;t.height(q.x,q.z);if(t.edge)grown++}}ok('no tree grows out of a face',grown===0,`${trees} trees near one`);
// somebody who parked here before there was a cliff
{let moved=0,stuck=0,most=0,kept=0,flat=0;const foot=(t,x,z)=>Wilds.prototype.footing.call({tract:()=>t,treesNear:(x,z,r)=>{const l=[];for(let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++)for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++)for(const q of t.block(i,j))if(Math.hypot(q.x-x,q.z-z)<r)l.push(q);return l}},x,z,0);
  for(let i=0;i<faces.length;i+=5){const[t,x,z]=faces[i];if(slope(t,x,z)<.9)continue;const[X,Z]=foot(t,x,z);moved++;most=Math.max(most,Math.hypot(X-x,Z-z));if(slope(t,X,Z)>.36)stuck++}
  for(let k=0;k<1500;k++){const t=S[k%S.length],x=t.lx+40+1968*((k*.754877)%1),z=t.lz+40+1968*((k*.56984)%1);if(slope(t,x,z)>.3)continue;flat++;const[X,Z]=foot(t,x,z);if(X===x&&Z===z)kept++}
  ok('a truck parked where a cliff is now gets put down on good ground',stuck<=moved*.03,`${moved} tried, ${stuck} didn’t find any, ${most.toFixed(0)} m away at the most`);ok('and nobody else’s truck moves',kept===flat,`${kept} of ${flat}`)}

/* ---------- what grows along the bottoms ---------- */
let brush=0,tall=0,inway=0,ms=[];for(const t of S)for(let j=Math.ceil(t.lz/128);j<(t.lz+2048)/128-1;j+=2)for(let i=Math.ceil(t.lx/128);i<(t.lx+2048)/128-1;i+=2){const t0=performance.now(),l=t.grove(i,j);ms.push(performance.now()-t0);for(const q of l){q.k?tall++:brush++;if(!t.vacant(q.x,q.z,.9))inway++}}
ok('brush and cottonwoods, and none of it on a road or in a creek',brush>800&&tall>60&&inway===0,`${brush} brush and ${tall} cottonwoods on a quarter of ${S.length} sheets, ${inway} in the way, ${Math.max(...ms).toFixed(1)} ms for the slowest lot`);

/* ---------- fences and poles ---------- */
let posts=0,poles=0,wet=0,shut=0,same=0,slow=0;for(const t of S){const g=t.ranch();let r,t0=performance.now();while(!(r=g.next()).done){const t1=performance.now();slow=Math.max(slow,t1-t0);t0=performance.now()}const o=r.value;for(const f of o.fences){let n=0;for(const p of f){if(!p){n=0;continue}posts++;if(++n>33)shut++;if(!t.vacant(p.x,p.z,.3))wet++}}for(const l of o.poles)for(const p of l){poles++;if(!t.vacant(p.x,p.z,1))wet++}
  const u=new Tract(new Atlas(word),t.I,t.J);if(t===S[0]){run(u.make());if(JSON.stringify(run(u.ranch()))===JSON.stringify(o))same++}}
ok('fences and poles, and none of them in a road or a creek',posts>100&&poles>10&&wet===0,`${posts} posts and ${poles} poles`);ok('there’s always a way through a fence',shut===0);ok('they’re in the same place every time',same===1);ok('laying them out never holds up a frame',slow<9,`${slow.toFixed(1)} ms at a time at the most`);
console.log(bad?`${bad} things wrong`:'all good');process.exit(bad?1:0);
