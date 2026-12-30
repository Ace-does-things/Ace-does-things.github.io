/* Every bumper you can bolt on, on everything you can bolt it to. Does it show up, is it different from the other one, is there ever more than one, and does a tire turned all the way hit it? No browser.
   node dev/bumpers.mjs [RIG ...]     no rigs: all of them. PART=1/3 does a third of it in under a minute, so three can run at once */
import {createRequire} from 'module';const {world}=createRequire(import.meta.url)('./soft.cjs'),X=world(),[part,parts]=(process.env.PART||'1/1').split('/').map(Number);let bad=0,n=0;const ok=(v,what,more='')=>{n++;if(!v){bad++;console.log('  NO  '+what+(more?'  '+more:''))}};
// shade doesn't matter here, and only what's bolted on up front gets held against the tires
X.run(`Kit.prototype.nooks=function(){return this};{const all=Studio.parts;Studio.parts=o=>all(o).filter(q=>/outfit|bodies:\\d+:\\d+ plateBumper/.test(q.src))}
  var part=k=>EXTRAS.find(e=>e.id===k),
  // the same truck with this up front and nothing else changed, its weight included. k: bumper is one a truck came with, the rest are off the shelf
  front=(id,k)=>{const d=Studio.build(id);d.body.parts=[...d.body.parts.filter(p=>!/bumper|winch/.test(p)),...k.map(k=>k==='bumper'?k:part(k).part)];d.winch=k.includes('winch')?9000:0;return normalize(d)},
  // everything on it, a triangle at a time
  tris=o=>{const v=new RigView(o,toPhysics(o)),m=new Map();for(const g of[v.body,...v.body.children])for(const{p}of g.userData.parts||[])for(let i=0;i<p.length;i+=9){const s=p.slice(i,i+9).join();m.set(s,(m.get(s)||0)+1)}return m},
  // how many triangles b has that a doesn't
  fresh=(a,b)=>{let n=0;for(const[s,q]of b)n+=Math.max(0,q-(a.get(s)||0));return n},
  much=m=>[...m.values()].reduce((a,b)=>a+b,0)`);
const ids=(process.argv.length>2?process.argv.slice(2):X.run('[...PLATFORMS.map(p=>"new:"+p.id),...GARAGE.map(g=>g.id)]')).filter((q,i)=>i%parts===part-1);let most=0;
for(const id of ids){X.id=id;
  for(const had of[[],['bumper'],['winch']]){X.had=had;const[a,b,c,d,e]=X.run(`(()=>{const[o,t,s]=[[],['tube'],['stinger']].map(k=>tris(front(id,[...had,...k])));return[fresh(o,t),fresh(o,s),fresh(t,s),fresh(s,t),Math.max(much(t),much(s))-much(o)]})()`),w=`${id}${had.length?' with a '+had:''}: `;
    ok(a>150,w+'the tube bumper shows',a);ok(b>150,w+'the stinger shows',b);ok(c>150&&d>150,w+'you can tell which one it is',c+' '+d);ok(e<1100,w+'they’re light',e);most=Math.max(most,e)}
  // one at a time, and it all comes back off
  const s=X.run(`(()=>{const d=Studio.build(id);for(const q of['tube','stinger'])SWAP.extra(d,part(q),false);const w=d.weight,has=()=>['tube','stinger'].filter(k=>d.body.parts.includes(part(k).part)).join(),l=[];for(const k of['tube','stinger','tube']){SWAP.extra(d,part(k),true);l.push(has()===k&&Math.abs(d.weight-w-part(k).lb)<.6)}SWAP.extra(d,part('tube'),false);l.push(!has()&&Math.abs(d.weight-w)<.6);return l})()`);ok(s.every(Boolean),`${id}: one at a time`,s.join(' '));
  for(const k of['tube','stinger'])for(const steer of[1,-1]){X.k=k;X.steer=steer;const t=X.run(`Studio.stand(front(id,['winch',k]),{steer}),Studio.rub().map(q=>q.src+' '+q.deep)`);ok(!t.length,`${id}: a tire turned all the way clears the ${k}`,t.slice(0,3).join(' | '))}}
console.log(bad?`${bad} of ${n} wrong`:`all ${n} good, ${ids.length} trucks. The most either one adds is ${most} triangles`);process.exit(bad?1:0);
