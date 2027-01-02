// a creek that runs into a lake should quit being a creek: no creek water drawn on top of the lake or under it, nothing pushing on a truck, and the water coming right up to the shore before it stops. node dev/lakes.mjs   env WORDS=cedar,moose N=4 sheets of each
import {game} from './fake.mjs';
const c=game(),{ASPAN}=c,run=g=>{let r;while(!(r=g.next()).done);return r.value};let bad=0,shores=0,deep=0;const o=[0,0],ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',n,x)};
const over=[],push=[],short=[],lines=[];
for(const word of(process.env.WORDS||'cedar,moose').split(',')){const A=new c.Atlas(word),L=[];
  for(let J=-6;J<=6;J++)for(let I=-6;I<=6;I++){let n=0;for(let b=0;b<16;b++)for(let a=0;a<16;a++){const x=(I-.5+(a+.5)/16)*ASPAN,z=(J-.5+(b+.5)/16)*ASPAN;if(A.at(x,z)<A.sl)n++}if(n>1&&n<250)L.push([I,J])}
  for(const[I,J]of L.slice(0,+(process.env.N||4))){const t=new c.Tract(A,I,J);run(t.raise());run(t.water_());run(t.plan());run(t.wear());run(t.cover());if(!t.pond)continue;
    const at=new Map(),K=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);for(const _ of t.films(f=>{for(const v of f){const k=K(v[0],v[2]);at.has(k)||at.set(k,[]);at.get(k).push(v)}}));
    const near=(x,z,r)=>{for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const v of at.get(K(x+i*8,z+j*8))||[])if(Math.hypot(v[0]-x,v[2]-z)<r)return true;return false};
    for(const k of t.creeks){const P=k.pts,u=P.map(p=>t.under(p.x,p.z,p.y)),w=u.map(v=>v>0),tag=`${word} ${I},${J} ${k.name}`;
      for(let i=1;i<P.length-1;i++){const p=P[i];if(w[i]&&!w[i-1]&&i>1&&t.creekNear(p.x,p.z)&&t.creeks[t.ce>>16]===k){shores++;const q=P[i-1];if(!near((p.x+q.x)/2,(p.z+q.z)/2,p.w+4))short.push(tag+' '+i)}
        if(u.slice(Math.max(0,i-3),i+4).every(v=>v>.5)){deep++;if(near(p.x,p.z,Math.min(p.w*.6,3)))over.push(tag+' '+i);t.flow(p.x,p.z,1,o);if(Math.hypot(...o)>.01)push.push(tag+' '+i+' '+Math.hypot(...o).toFixed(2))}}}}}
ok(`looked at ${deep} spots where a creek's under a lake, and ${shores} places one runs in`,deep>50&&shores>3);
ok('no creek water in the lake',!over.length,over.length+' '+over.slice(0,4).join(' | '));ok('no current out there either',!push.length,push.length+' '+push.slice(0,4).join(' | '));ok('the creek gets all the way to the shore',!short.length,short.length+' '+short.slice(0,4).join(' | '));
console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
