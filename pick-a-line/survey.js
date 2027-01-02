/* The survey crew. Open country gets worked out while you drive, on a second thread, so the game never waits for it.
   This file is what the crew knows how to do (WORKS), how a finished sheet gets packed small enough to hand over, how the game unpacks it a little at a time, and the crew itself (Crew).
   Some places won't let a page have a second thread. Then the same work gets done right here, a few milliseconds a frame. No drawing in here. */
"use strict";
// a Sheet that keeps its numbers as bytes. k is what one step is worth, b what zero is
class Bytes extends Sheet{constructor(n,q,a,x,z,k,b=0){super(n,q,a,x,z);this.k=k;this.b=b}at(x,z){return super.at(x,z)*this.k+this.b}
  static of(s,k,b=0){const a=new Uint8Array(s.a.length);for(let i=0;i<a.length;i++)a[i]=clamp(Math.round((s.a[i]-b)/k),0,255);return new Bytes(s.n,s.q,a,s.lx,s.lz,k,b)}}
// what gets kept that small, and how fine: steepness, flat bottoms, hollows, woods, how tall the woods are, how much it's granite, how much of a cliff there is
const SMALL={steep:[.012],flat:[1/255],hollow:[.08,-10.2],woods:[1/255],stand:[.0065],stony:[1/127,-1],rim:[1/200]};
Object.assign(Tract.prototype,{
  /* a sheet that's done, as a few flat lists of numbers and a short note. Those can change threads without being copied */
  *pack(){for(const k in SMALL){this[k]=Bytes.of(this[k],...SMALL[k]);yield .9}for(const l of this.logs)this.rest(l);yield .9;for(const q of this.spots)q.y=this.height(q.x,q.z);const lie=new Sheet(35,64,null,this.lx-64,this.lz-64);for(let j=0;j<35;j++)for(let i=0;i<35;i++)lie.a[i+j*35]=this.lie.at(clamp(lie.lx+i*64,this.lx-44,this.lx+ASPAN+44),clamp(lie.lz+j*64,this.lz-44,this.lz+ASPAN+44));this.lie=lie;
    const line=(l,f)=>{const n=l.reduce((a,r)=>a+r.pts.length,0),o=new Float64Array(n*4);let c=0;for(const r of l)for(const p of r.pts){f(p,o,c);c+=4}return o},bins=B=>{const s=new Int32Array(B.length+1);let n=0;B.forEach((l,i)=>{s[i]=n;if(l)n+=l.length});s[B.length]=n;const d=new Int32Array(n);let c=0;for(const l of B)if(l)for(const v of l)d[c++]=v;return[s,d]},lay=line(this.roads,(p,o,c)=>{o[c]=p.x;o[c+1]=p.z;o[c+2]=p.y;o[c+3]=p.s}),run=line(this.creeks,(p,o,c)=>{o[c]=p.x;o[c+1]=p.z;o[c+2]=p.y;o[c+3]=p.w}),[b0,b1]=bins(this.bin),[w0,w1]=bins(this.wbin);yield .92;const wet=yield*this.ribbons();
    const at=new Map(this.logs.map((l,i)=>[l,i])),o={I:this.I,J:this.J,word:this.atlas.word,name:this.name,no:this.no,burn:!!this.burn,land:this.land.a,mix:this.mix,lie:lie.a,pond:this.pond?.a||null,lay,run,b0,b1,w0,w1,wet,share:this.share_,
      roads:this.roads.map(r=>({id:r.id,kind:r.kind,name:r.name,no:r.no,to:r.to,off:r.off,into:r.into,len:r.len,tied:r.tied,via:r.via,dips:r.dips,hard:r.hard,n:r.pts.length,hits:r.hits.map(h=>({...h,log:h.log?at.get(h.log):undefined}))})),creeks:this.creeks.map(c=>({name:c.name,river:c.river,a:c.a,n:c.pts.length})),
      decks:this.decks,logs:this.logs,pads:this.pads,spots:this.spots,finds:this.finds||[],units:this.units,line:this.line||null,dir:this.lineDir||null,ends:this.ends_||null,gates:this.atlas.gates(this.I,this.J).map(g=>({x:g.x,z:g.z})),high:this.high?[this.high.x,this.high.z,this.high.y]:null};
    for(const k in SMALL)o[k]=this[k].a;return o},
  flatOnes:o=>[o.land,o.mix,o.lie,o.pond,o.lay,o.run,o.b0,o.b1,o.w0,o.w1,...o.wet.flatMap(w=>[w.i,w.p,w.d,w.s,w.r]),...Object.keys(SMALL).map(k=>o[k])].filter(Boolean).map(a=>a.buffer),

  /* the water, as triangles ready to draw, in squares 256 m across so the ones you can't see don't get drawn. i: three corners to a triangle. p: where a corner is, measured from the middle of the sheet. d: how deep. s: how much a flood lifts it. r: how the water's moving there */
  *ribbons(){const by=new Map(),lakes=new Map(),cx=this.cx,cz=this.cz,put=(t,sw)=>{const x=(t[0][0]+t[1][0]+t[2][0])/3,z=(t[0][2]+t[1][2]+t[2][2])/3;if(!this.has(x,z))return;const K=Math.floor(x/256)*4096+Math.floor(z/256),to=sw?by:lakes;let l=to.get(K);if(!l)to.set(K,l=[]);const n=(t[1][2]-t[0][2])*(t[2][0]-t[0][0])-(t[1][0]-t[0][0])*(t[2][2]-t[0][2]);l.push(t[0],t[n>0?1:2],t[n>0?2:1])};
    for(const _ of this.films((t,out)=>out||put(t,1),(x,z)=>this.has(x,z)))yield .93;
    // lakes: a flat sheet eight metres to the square, wherever the bottom is under it
    if(this.pond){const W=this.pond,at=(x,z,y)=>[x,y,z,y-this.height(x,z,1),0];for(let z=this.lz;z<this.lz+ASPAN;z+=8){yield .95;for(let x=this.lx;x<this.lx+ASPAN;x+=8){const y=Math.max(W.a[W.id(x,z)],W.a[W.id(x+8,z)],W.a[W.id(x,z+8)],W.a[W.id(x+8,z+8)]);if(y<-1e8)continue;const A=at(x,z,y),B=at(x+8,z,y),C=at(x+8,z+8,y),D=at(x,z+8,y);if(Math.max(A[3],B[3],C[3],D[3])<-.4)continue;if((x/8+z/8)&1){put([A,B,C],0);put([A,C,D],0)}else{put([A,B,D],0);put([B,C,D],0)}}}}
    const o=[];for(const[lake,m]of[[false,by],[true,lakes]])for(const[K,l]of m){yield .97;const a=Math.floor(K/4096+.5);o.push({...weave(l,cx,cz),lake,x:(a+.5)*256,z:(K-a*4096+.5)*256})}return o},

  // what a road surface is like changes with what it's built through, so this is asked the same way everywhere
  ground(x,z){return this.height(x,z)}
});
/* the other end: a sheet put back together. A generator, so it can be spread over a few frames */
Tract.wake=function*(o,atlas){const t=new Tract(atlas,o.I,o.J),n=257+2*RIM,x0=t.lx-RIM*8,z0=t.lz-RIM*8;Object.assign(t,{open_:true,name:o.name,no:o.no,burn:o.burn||null,mix:o.mix,share_:o.share,decks:o.decks,logs:o.logs,pads:o.pads,spots:o.spots,finds:o.finds,units:o.units,line:o.line,lineDir:o.dir,ends_:o.ends,gates:o.gates,high:o.high,posts:[],wet:o.wet});
  t.land=new Sheet(n,8,o.land,x0,z0);t.lie=new Sheet(35,64,o.lie,t.lx-64,t.lz-64);if(o.pond)t.pond=new Sheet(n,8,o.pond,x0,z0);for(const k in SMALL)t[k]=new Bytes(n,8,o[k],x0,z0,...SMALL[k]);if(o.line){const[ux,uz]=o.dir,[x,z]=o.line[0];t.lineAt=(X,Z)=>Math.abs((Z-z)*ux-(X-x)*uz)}yield;
  let c=0;t.roads=[];for(const r of o.roads){const P=new Array(r.n);for(let i=0;i<r.n;i++,c+=4)P[i]={x:o.lay[c],z:o.lay[c+1],y:o.lay[c+2],s:o.lay[c+3]};r.pts=P;for(const h of r.hits)if(h.log!==undefined){h.log=t.logs[h.log];if(h.log)h.log.hit=h}const m=Math.ceil(r.len/8)+2;r.near=Array.from({length:m},()=>null);for(const h of r.hits){const g=(h.b||1)*2.4+3;for(let i=Math.max(0,Math.floor((h.s-g)/8));i<=Math.min(m-1,Math.floor((h.s+g)/8));i++)(r.near[i]??=[]).push(h)}r.tract=t;t.roads.push(r);if(c%2000<r.n*4)yield}
  c=0;t.creeks=[];for(const r of o.creeks){const P=new Array(r.n);for(let i=0;i<r.n;i++,c+=4)P[i]={x:o.run[c],z:o.run[c+1],y:o.run[c+2],w:o.run[c+3]};r.pts=P;r.main=r.river;t.creeks.push(r);if(c%2000<r.n*4)yield}
  const bins=(s,d)=>{const B=new Array(s.length-1).fill(null);for(let i=0;i<B.length;i++)if(s[i+1]>s[i])B[i]=d.subarray(s[i],s[i+1]);return B};t.bin=bins(o.b0,o.b1);yield;t.wbin=bins(o.w0,o.w1);yield;
  t.dbin=new Map();for(const d of t.decks)for(let j=Math.floor((d.z-d.l-5)/16);j<=Math.floor((d.z+d.l+5)/16);j++)for(let i=Math.floor((d.x-d.l-5)/16);i<=Math.floor((d.x+d.l+5)/16);i++){const k=i*4096+j;t.dbin.has(k)||t.dbin.set(k,[]);t.dbin.get(k).push(d)}t.pbin=new Map();for(const p of t.pads)for(let j=Math.floor((p.z-p.r-14)/32);j<=Math.floor((p.z+p.r+14)/32);j++)for(let i=Math.floor((p.x-p.r-14)/32);i<=Math.floor((p.x+p.r+14)/32);i++){const k=i*4096+j;t.pbin.has(k)||t.pbin.set(k,[]);t.pbin.get(k).push(p)}for(const l of t.logs)l.tract=t;return t};

// the places the crew's keeping, to work out ground from. Only the ones on a second thread bother
const HELD=new Map();
const WORKS={
  // one whole sheet
  *sheet(A,{I,J}){A.tidy();const t=new Tract(A,I,J);yield*t.make();const o=yield*t.pack();HELD.on&&HELD.set(aKey(I,J),structuredClone(o));return{o,move:t.flatOnes(o)}},
  // the way somewhere, gate by gate (Atlas.route)
  *route(A,{x,z,tx,tz}){A.tidy();return{o:yield*A.route(x,z,tx,tz),move:[]}},
  // which peak the lookout above the clouds is on (Atlas.crown)
  *crown(A){const o=A.crown();A.tidy();return{o,move:[]}},
  // a whole Country, the same one the game has, to work out ground from
  *country(A,{map,seed,told}){const w=new Country(map,seed,told);yield*w.build_();w.g=w.cut=null;HELD.set('all',w);return{o:1,move:[]}},
  // one square of exact ground, out of a place the crew already knows. K: which sheet
  *ground(A,{K='all',X,Z,w,h,q}){let L=HELD.get(K);if(L&&!L.dig){const g=Tract.wake(L,A);let r;while(!(r=g.next()).done);HELD.set(K,L=r.value)}if(!L)return{o:null,move:[]};const n=w*h,o={h:new Float32Array(n),s:new Uint8Array(n),w:new Float32Array(n),t:new Uint8Array(n),r:new Uint8Array(n)};for(const _ of L.dig(X,Z,w,h,q,o));return{o,move:Object.values(o).map(a=>a.buffer)}},
  /* a piece of the view, for land too far off to need a sheet: cells i0 to i1 by j0 to j1, q metres apart. For each one how high (h), which way it leans (n), and four bytes about it (b): what kind of country, how thick the trees are, rock, and whether it's water */
  *strip(A,{i0,j0,i1,j1,q,l}){A.tidy();const w=i1-i0,d=j1-j0,W=w+2,h=new Float32Array(W*(d+2)),k=new Float32Array(6),H=new Float32Array(w*d),n=new Uint8Array(w*d*4),b=new Uint8Array(w*d*4),wet=new Uint8Array(W*(d+2)),face=new Float32Array(W*(d+2)),far=q>40?6:0;A.rough=q>40;
    for(let j=0;j<d+2;j++){for(let i=0;i<W;i++){const o=i+j*W;const X=(i0+i-1)*q,Z=(j0+j-1)*q,y=A.coarse(X,Z,l);wet[o]=A.wet?1:0;h[o]=A.wet?y:q>40?y-far:A.bluff(X,Z,y,k);if(!A.wet)face[o]=q>40?0:A.face;if(q>40&&i%12===11){A.rough=false;yield j/(d+2);A.rough=true}}A.rough=false;yield j/(d+2);A.rough=q>40}A.rough=false;
    for(let j=0;j<d;j++)for(let i=0;i<w;i++){const o=i+1+(j+1)*W,c=i+j*w,x=(i0+i)*q,z=(j0+j)*q,sx=(h[o+1]-h[o-1])/(2*q),sz=(h[o+W]-h[o-W])/(2*q),st=Math.sqrt(sx*sx+sz*sz),e=1+3*face[o],f=127.5/Math.sqrt(1+st*st*e*e);H[c]=h[o];n[c*4]=127.5-sx*e*f;n[c*4+1]=127.5+f;n[c*4+2]=127.5-sz*e*f;n[c*4+3]=255;
      A.kinds(x,z,h[o],k);/* patches a few cells across, or it's only speckles from this far off */let r=clamp(.5+.66*A.n(x*.2/q+11,z*.2/q)+.20*A.n(x*.6/q,z*.6/q+5),0,.999),m=0;for(const e of MIXED){r-=k[e];if(r<0){m=e;break}}const F=m<2?face[o]:0;/* eight more than what kind it is means the rock here is rimrock */b[c*4]=m+(F>.05?8:0);b[c*4+1]=wet[o]?0:255*clamp(canopy(A,x,z,h[o],st,m)*(1-.9*F),0,1);b[c*4+2]=255*clamp(Math.max((st-.52)*2.4+.5*k[3]*A.n(x*.012,z*.012)+(m===3?.25:0),1.2*F),0,1);b[c*4+3]=wet[o]*255}
    return{o:{h:H,n,b},move:[H.buffer,n.buffer,b.buffer]}},
  // the bare bones of a square of country, for the map: how high it is and how thick the trees are at 129 spots each way, q metres apart, and its creeks
  *page(A,{x,z,q}){A.tidy();const n=129,h=new Float32Array(n*n),t=new Uint8Array(n*n),k=new Float32Array(6),big=q>20,S=(n-1)*q;A.rough=big;for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=x+i*q,Z=z+j*q,y0=A.coarse(X,Z,big?2:3),y=A.wet||big?y0:A.bluff(X,Z,y0,k);h[i+j*n]=y;if(A.wet){t[i+j*n]=255;continue}A.kinds(X,Z,y,k);let c=0;for(let m=0;m<6;m++)if(k[m]>.04)c+=k[m]*canopy(A,X,Z,y,0,m);t[i+j*n]=200*clamp(c,0,1)}A.rough=false;yield j/n;A.rough=big}A.rough=false;
    const C=(yield*A.flow(x,z,x+S,z+S,big?0:2)).map(c=>({a:c.a,pts:Float32Array.from(c.pts.flatMap((p,i,l)=>i%(big?4:2)&&i<l.length-1?[]:[p.x-x,p.z-z]))}));return{o:{h,t,creeks:C},move:[h.buffer,t.buffer,...C.map(c=>c.pts.buffer)]}}
};
// about how much of the ground trees hide, from far enough off that nobody's counting
const canopy=(A,x,z,y,st,m)=>{const n1=A.n(x*.0068+5,z*.0068+3)+.3*A.n(x*.02,z*.02),up=clamp(.42+(y-A.cb)/430,0,1);return(1-.5*smooth(.52,.75,st))*(1-.55*smooth(.74,.97,up))*(1-.85*smooth(.2,.36,n1))*(1-.9*A.glade(x,z))*[.95,.46,.55,.50*(1-.8*smooth(.5,.86,up)),.10,.14][m]};

/* Whoever's doing the work: a second thread, when there is one. Until it shows up, or if it never does, the work gets done here a little at a time, in whatever tick gives it.
   ask gives back a slip: {ready, o, err}. Sheets and the view get done in the order they were asked for, and the map gets what's left */
class Crew{
  constructor(word,atlas){this.word=word;this.atlas=atlas;this.slips=[];this.digs=new Map();this.no=0;this.now_=null;this.boot()}
  static FILES=['physics.js','terrain.js','land.js','bore.js','happen.js','atlas.js','tract.js','survey.js'];
  async boot(){try{if(typeof Worker!=='function')throw 0;const src=f=>document.querySelector(`script[src^="${f}"]`)?.src||f,text=await Promise.all(Crew.FILES.map(f=>fetch(src(f)).then(r=>{if(!r.ok)throw Error(f);return r.text()})));if(this.gone)return;
      const u=URL.createObjectURL(new Blob(['class Backcountry{}\n',...text.map(t=>t+'\n;\n'),`let atlas_=null;HELD.on=1;const Q=[],go=new MessageChannel(),turn=()=>{let k=Q.findIndex(j=>j.m.do==='ground');if(k<0)k=0;const j=Q[k];if(!j)return;const m=j.m,t=performance.now();let r;try{if(m.word&&(!atlas_||atlas_.word!==m.word))atlas_=new Atlas(m.word);j.g??=WORKS[m.do](atlas_,m);do r=j.g.next();while(!r.done&&performance.now()-t<6);if(r.done)postMessage({no:m.no,o:r.value.o},r.value.move)}catch(x){r={done:true};postMessage({no:m.no,err:String(x&&x.stack||x)})}if(r.done)Q.splice(k,1);if(Q.length)go.port2.postMessage(0)};go.port1.onmessage=turn;onmessage=e=>{const m=e.data;if(m.do==='forget'){HELD.delete(m.K);return}Q.push({m});if(Q.length===1)go.port2.postMessage(0)};postMessage({up:1})`],{type:'text/javascript'})),w=new Worker(u);
      w.onmessage=e=>{const d=e.data;if(d.up){this.w=w;URL.revokeObjectURL(u);if(this.now_){this.now_.run=null;this.now_=null}this.next();return}const D=this.digs.get(d.no);if(D){this.digs.delete(d.no);D.o=d.o;D.ready=true;if(d.err)console.error(d.err);return}const s=this.slips.find(s=>s.no===d.no);this.busy=null;if(s){this.slips.splice(this.slips.indexOf(s),1);s.o=d.o;s.err=d.err;s.ready=true;if(d.err)console.error(d.err)}this.next()};w.onerror=e=>{e.preventDefault?.();console.warn('No second thread: '+(e.message||'it stopped'));this.here()};this.maybe=w}catch{this.here()}}
  // it's not coming, or it quit. Whatever it had goes back in the pile
  here(){this.maybe?.terminate();this.w=this.maybe=this.busy=null}
  ask(job){const s={...job,word:this.word,no:++this.no,ready:false};this.slips.push(s);this.next();return s}
  // ground to drive on goes ahead of whatever they're in the middle of
  dig(job){const s={ready:false,o:null},no=++this.no;this.digs.set(no,s);this.w.postMessage({do:'ground',word:this.word,no,...job});return s}
  forget(K){this.w?.postMessage({do:'forget',K})}
  drop(s){if(s!==this.busy)this.slips=this.slips.filter(q=>q!==s)}
  first(){return this.slips.find(s=>s.do!=='page')||this.slips[0]}
  next(){if(!this.w||this.busy||!this.slips.length)return;const s=this.busy=this.first();const{ready,run,...m}=s;this.w.postMessage(m)}
  tick(ms){if(this.w||this.gone)return;const t=performance.now();while(this.slips.length&&performance.now()-t<ms){const s=this.now_&&this.slips.includes(this.now_)?this.now_:this.now_=this.first(),out=()=>{this.slips.splice(this.slips.indexOf(s),1);this.now_=null;s.run=null;s.ready=true};s.run??=WORKS[s.do](this.atlas,s);try{const r=s.run.next();if(r.done){s.o=r.value.o;out()}}catch(e){console.error(e);s.err=String(e);out()}}}
  free(){this.gone=true;this.w?.terminate();this.maybe?.terminate();this.w=null;this.slips=[]}
}
/* a Country's all made before you drive it, so its crew only has the one job: make the same place over again on their side, and from then on work out the ground ahead of you */
Country.prototype.hire=function(){if(this.hands)return;try{const told=this.told&&structuredClone(this.told),c=this.hands=new Crew(null,null);this.help=c.ask({do:'country',map:this.map,seed:this.seed,told})}catch{this.help=null}};
if(typeof module!=='undefined')module.exports={WORKS,Crew};
