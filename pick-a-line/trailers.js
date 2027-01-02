/* The Trailer page in Work on it: a picture of each trailer, and what's on the car hauler's deck.
   What's hooked on isn't part of the truck's build. Shop.hook keeps it for each truck, so there's nothing here to save or undo, and the campaign doesn't have it. */
"use strict";
const TRAILERPAGE={id:'trailer',name:'Trailer',
  now(){const t=Shop.towing();return t?CARTS[t.kind].name+(t.o?`, with the ${theRig(t.o)} on it`:''):Shop.P?.rear?'No room for one':'Nothing hooked on'},
  // all of it when there's something back there, and the bumper when there isn't
  see:P=>{const C=P.cart?.C;if(!C)return[[0,(P.roof+P.hs)*.42,(P.nose-endOfRig(P))/2],(P.nose+endOfRig(P))*.56,2.32,.16];const z=P.hitch[2]-C.end;return[[0,Math.max(P.roof+P.hs,P.cart.roof+P.cart.hs)*.42,(P.nose+z)/2],(P.nose-z)*.47,2.12,.17]},
  // a finger on the trailer, or on where one would go
  box:P=>{if(P.rear)return[];const c=P.cart,C=c?.C;if(!c)return[[[0,P.receiver[1],-P.tail-.16],[.16,.13,.10]]];const tall=c.roof+c.hs;return[[[0,tall/2-P.hs,P.hitch[2]-(C.front+C.end)/2],[c.half,tall/2,(C.end-C.front)/2]]]},
  hook(kind,load=Shop.tows()[Shop.id]?.load||null){Shop.hook(kind?{kind,load}:null);Sound.play(kind?'clunk1':'thud1',{vol:.5});Bench.S=Shop.S;Bench.look();Bench.render()},
  page(){if(Shop.P.rear)return[Shop.behind()[0]];const t=Shop.towing(),C=Shop.P.cart,card=(on,name,pic,more,go)=>el('button',{type:'button',class:'card plat tows','aria-pressed':on,'aria-label':name,on:{click:()=>on||go()}},pic,el('div',{},el('b',{textContent:name}),...more.map(([t,c])=>el('span',{class:c||'',textContent:t}))));
    const own=Store.list().filter(r=>r.id!==Shop.id&&!Shop.raw(r.id)).map(r=>[r.id,Shop.now(r)]),H=CARTS.hauler,lb=o=>H.empty+H.cargo+o.weight;
    return[el('div',{class:'cards one'},card(!t,'Nothing',Photo.of(Shop.build()),[],()=>this.hook('')),
        Object.entries(CARTS).map(([k,c])=>card(t?.kind===k,c.name,el('i',{class:'shot','aria-hidden':'true'},el('img',{src:`pics/t-${k}.webp`,alt:'',draggable:false})),[[`${n0(c.empty+c.cargo)} lb`]],()=>this.hook(k)))),
      C?el('p',{class:'say towsay',textContent:`${CARTS[t.kind].say} ${n0(C.total/LB)} lb all told, ${n0(C.onBall/GRAV/LB)} of it on the ball. Nothing to save, it stays hooked on until you change it.`}):null,
      C?.over?el('ul',{class:'notes'},el('li',{class:'b2'},el('span',{textContent:`That’s ${n0(Math.round(C.over/10)*10)} lb over what it’s rated to carry.`}))):null,
      t?.kind==='hauler'?[el('h3',{textContent:'On the deck'}),el('div',{class:'cards one'},card(!t.load,'Empty',el('i',{class:'shot','aria-hidden':'true'},el('img',{src:'pics/t-hauler.webp',alt:'',draggable:false})),[],()=>this.hook('hauler',null)),
        own.map(([id,b])=>{const o=normalize(b),over=lb(o)-H.rated;return card(t.load===id,o.name,Photo.of(b),[[`${n0(o.weight)} lb`],...(over>0?[['Over its limit','dn']]:[])],()=>this.hook('hauler',id))}))]:null]}};
const theRig=o=>o.name.replace(/^the /i,'');
// the truck pictures on this page get taken while you look at it. Everywhere else in the shop they wait
{const free=Photo.free;Photo.free=function(){if(!Bench.on||Bench.slot!==TRAILERPAGE)return free.call(this);const on=Bench.on;Bench.on=false;try{return free.call(this)}finally{Bench.on=on}}}
