/* The build screen while a truck's still up on stands (bare.js has what that means). A list of what it's missing, the next thing to pick, and a name for it when there's nothing left. */
"use strict";
Object.assign(Bench,{
  // what's written along the top
  raw(dirty){const o=this.o;if(!dirty||!Career.on){$('bsub').textContent=Career.on?`$${n0(Career.S.cash)} to spend`:Bare.left(o).join()==='name'?'Ready for the ground':'Up on stands';$('bsave').hidden=true}},
  // the numbers, but only the ones that mean something yet
  tally(){const o=this.o,P=toPhysics(o),S=this.S||specs(o,P),L=Bare.left(o),has=(...k)=>!k.some(q=>L.includes(q)),w=has('engine','axle-f','axle-r','tires')?weakest(o,P):null,l=[[n0(Bare.sofar(o)),'Pounds so far'],Bare.tally(o),has('engine')?[n0(built(o.engine).hp)+' hp',o.engine.name]:null,has('gears','axle-f','axle-r')?[n0(S.crawl)+':1','Crawl ratio']:null,has('axle-f','axle-r','tires')?[n1(Math.min(S.clear,S.clearRear))+' in','Under the diffs']:null,w?[w.k>1.02?'Breaks':w.k>.8?'Close':'Holds',w.what[0].toUpperCase()+w.what.slice(1),w.k>1.02?'bad2':w.k>.8?'bad1':'']:null].filter(Boolean);
    $('bstat').replaceChildren(...(l.length>4?[l[0],...l.slice(-3)]:l).map(([b,t,c])=>el('div',{class:c||''},el('b',{textContent:b}),el('span',{textContent:t}))))},
  // everything there is to pick, and what you've picked
  steps(go){const o=this.o||Shop.o;return el('ol',{class:'tolist'},['frame',...Object.keys(Bare.STEPS)].filter(k=>k!=='name').map(k=>{const s=SLOTS.find(q=>q.id===k),need=Bare.needs(o,k);return el('li',{},el('button',{type:'button',class:need?'need':'',on:{click:()=>go(k)}},el('i'),el('b',{textContent:s.name}),el('span',{textContent:need?'Pick one':Bare.what(o,k)})))}))},
  checklist(){const o=this.o,done=Bare.left(o).join()==='name';return[
    done?el('div',{class:'named'},el('h2',{textContent:'That’s all of it'}),el('p',{class:'say',textContent:`${n0(Bare.sofar(o))} lb, and nobody else has one. What do you call it?`}),el('input',{type:'text',id:'tname',maxLength:40,value:/^Bare frame( \d+)?$/.test(o.name)?'':o.name,placeholder:Bare.called(o),'aria-label':'Name',autocomplete:'off',on:{keydown:e=>{if(e.key==='Enter')this.finish()}}}),el('button',{class:'cta wide',textContent:'Put it on the ground',disabled:Career.on&&this.dirty(),on:{click:()=>this.finish()}})):null,
    this.steps(k=>this.pick(k))]},
  // the button in the corner of a page: on to the next one
  onward(s,fresh){const o=this.o,k=Bare.next(o,s.id),q=SLOTS.find(x=>x.id===k);return fresh?null:el('button',{class:'x cta',textContent:q?`Next: ${q.name.toLowerCase()}`:'Finish it',on:{click:()=>this.pick(q?k:null)}})},
  // it's written down as you go. Closing the game in the middle of one doesn't lose anything
  stash(quick){clearTimeout(this.later);this.later=0;if(Career.on)return;if(quick){this.later=setTimeout(()=>this.stash(),600);return}if(this.dirty())Shop.inplace(Shop.draft);Shop.draft=null},
  /* off the stands */
  async finish(){const o=this.o;if(Bare.left(o).join()!=='name'||Career.on&&this.dirty())return;const name=$('tname')?.value.trim()||Bare.called(o),b=structuredClone(o);delete b.todo;Object.assign(b,{name,story:Bare.story(o)});await Shop.inplace(normalize(b),'Built from a bare frame');this.past=[];this.close();App.stage.show(Shop.o,Shop.extra(),.24);App.frameRig();Sound.play('thud2',{vol:.8,wait:.16});Sound.play('clunk1',{vol:.45,wait:.24});Sound.play('ratchet',{vol:.25,wait:.5});App.toastG(`${name} is on the ground. ${n0(Shop.o.weight)} lb, and you know where every bolt is.`)},
  // said out loud, it can be six things at once. Anything that got asked for counts as picked, even if it's what was standing in for it already
  caught(r,t){const o=this.o,got=Bare.heard(o,x=>Words.read(t,x,{end:this.end}).build);if(!got.length)return false;const n=normalize(r.build);n.todo=Bare.left(o).filter(k=>!got.includes(k));const no=this.cant(n);if(no){$('sayout').className='say bad';$('sayout').textContent=no;return true}$('says').hidden=true;this.pick(null);this.heard=null;const at=got.map(k=>Bare.what(n,k));this.change(d=>{for(const k in d)delete d[k];Object.assign(d,n)});this.look();App.toastG(`${at.slice(0,4).join(', ')}${at.length>4?` and ${at.length-4} more`:''}.${r.missed.length?` I didn’t get “${r.missed.slice(0,2).join('” or “')}”.`:''}`);return true},
  // what the garage says about one you haven't finished
  standing(){const o=Shop.o,L=Bare.left(o);return[el('p',{class:'say',textContent:L.join()==='name'?'Everything’s on it. All it needs is a name.':`${n0(Bare.sofar(o))} lb of it so far.`}),el('button',{class:'cta wide',textContent:L.join()==='name'?'Name it':'Keep building',on:{click:()=>Shop.onward()}}),this.steps(k=>Bench.open(k))]}
});
