/* Camp: rings of rock, the fire, sitting by it, and putting it out. Everything you do out there is one big button (foot.js) plus a few small ones beside it
   for whatever else makes sense right then. What a fire does is ember.js, what it looks like is flame.js, what you carry is wood.js.
   A camp is a spot: {x,z,pit,rocks,H the fire,at where the truck was}. What's on a map stays on it, and comes back the next time you're there. */
"use strict";
const Camp={
  R:null,all:null,key:'',trail:null,sim:null,views:new Map(),lamp:null,stale:false,saved:0,drift:false,stocked:false,gust:0,rig:null,sit:null,chips:[],hours:12,job:null,
  RING:.42,
  // one of the fire's own sounds. They're level with the rest already, and the same one twice is never quite the same
  snd(name,vol=1,rate=1,o){return Sound.play(name,{vol,rate:rate*(.93+.14*Math.random()),bus:Foot.bus(),...o})},

  wire(){Foot.offer('camp',()=>this.offers());
    // camps go on your map, next to whatever else you've marked
    const marks=Chart.marks;Chart.marks=function(g,X,Y,s){marks.call(this,g,X,Y,s);Camp.marks(g,X,Y,s)};
    // and there's one more way to start a drive on a map you've camped on
    const trip=Lay.trip;Lay.trip=function(on){trip.call(this,on);Camp.button()};const map=App.setMap;App.setMap=(m,seed)=>{const r=map(m,seed);this.button();return r};
    // the drive ending with your arms full puts it down where you stood
    const end=Foot.end;Foot.end=function(){if(this.on&&Wood.mine){this.empty();Camp.stale=true}end.call(this)};
    addEventListener('pagehide',()=>this.save());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.save()})},

  /* ---------- keeping it ---------- */
  store(){if(!this.all){const a=Store.local('camps'),obj=v=>v&&typeof v==='object'&&!Array.isArray(v);this.all={maps:obj(a?.maps)?a.maps:{},bed:obj(a?.bed)?a.bed:{}}}return this.all},
  // whatever was saved, made safe to use: only the lists, and only things with a place
  fit(r){const list=v=>Array.isArray(v)?v.filter(p=>p&&typeof p==='object'):[],at=p=>Number.isFinite(p.x)&&Number.isFinite(p.z);
    return{t:+r?.t||0,camps:list(r?.camps).filter(at).map(({run,plume,tried,kick,left,out,hope,ask,dim,...c})=>({...c,rocks:list(c.rocks).filter(at)})),loose:list(r?.loose).filter(at),stacks:list(r?.stacks).filter(at).map(s=>({...s,items:list(s.items)})),taken:Array.isArray(r?.taken)?r.taken.filter(v=>typeof v==='string'):[]}},
  save(){if(!this.R)return;this.stale=false;this.saved=0;if(this.job||Career.ghost||Career.trying)return;const all=this.store();let R=this.R;R.t=Date.now();for(const c of R.camps)c.H.ev=[];
    // what's in your arms gets written down as lying at your feet, in case you never come back to this sitting
    const l=Wood.mine?.items;if(l&&Foot.on){const x=Foot.p[0],z=Foot.p[2];R=l[0].k==='rock'?{...R,loose:[...R.loose,...l.map((p,i)=>({...p,x:x+i*.12,z,y:undefined}))]}:{...R,stacks:[...R.stacks,{x:x+Math.sin(Foot.yaw)*.6,z:z+Math.cos(Foot.yaw)*.6,yaw:Foot.yaw,items:l}]}}
    const any=R.camps.length||R.loose.length||R.stacks.length||R.taken.length;if(any)all.maps[this.key]=this.fit(R);else delete all.maps[this.key];
    this.trim(all);if(this.rig){if(Wood.bed.length)all.bed[this.rig]=Wood.bed;else delete all.bed[this.rig]}Store.local('camps',all)},
  // eight maps' worth. The one you haven't been back to longest gets grown over
  trim(all){for(const k of Object.keys(all.maps).sort((a,b)=>(all.maps[b]?.t||0)-(all.maps[a]?.t||0)).slice(8))delete all.maps[k]},
  // out of a backup. Like the rest of loading one, it only adds: a map or a truck that has something here already keeps it
  merge(m){const all=this.store(),obj=v=>v&&typeof v==='object'&&!Array.isArray(v);for(const k in obj(m?.maps)?m.maps:{})if(/^\w+\|[^|]{0,60}$/.test(k)&&obj(m.maps[k])&&!all.maps[k])all.maps[k]=this.fit(m.maps[k]);
    for(const k in obj(m?.bed)?m.bed:{})if(/^[\w-]{1,60}$/.test(k)&&Array.isArray(m.bed[k])&&!all.bed[k])all.bed[k]=m.bed[k].filter(obj).slice(0,200);this.trim(all);Store.local('camps',all)},
  // a map you've just arrived on: what you left there, with however long you've been gone run off the fires
  open(){if(this.stale)this.save();const J=App.job;this.job=J||null;this.trail=App.trail;this.key=App.map+'|'+App.seed;this.stocked=false;for(const V of this.views.values())Flame.free(V);this.views.clear();if(this.lamp&&this.lampIn!==App.trail.scene){this.lamp.removeFromParent();this.lamp=null}this.up();
    const R=this.fit(J?null:this.store().maps[this.key]);this.R=R;Wood.open(R);
    const gone=R.t&&!Trek.on/* a trip's clock stops when you do */?clamp((Date.now()-R.t)/1000,0,36000):0;for(const c of R.camps){c.H=Ember.hearth(Array.isArray(c.H?.P)?c.H:undefined);c.H.match=0;c.H.ev=[];c.out=null;c.left=0;if(gone>2)Ember.rest(c.H,gone,this.air(c,true));for(const p of c.H.P){p.a=Math.min(p.a,.5);p.fresh=0}}},
  // the land's gone, so there's nothing left to hang on to. What's worth keeping gets written down first
  forget(){if(this.stale&&this.trail)this.save();for(const V of this.views.values())Flame.free(V);this.views.clear();if(this.lamp){this.lamp.removeFromParent();this.lamp=null}this.lampIn=null;this.trail=this.sim=this.job=this.want=this.shown=null;this.key='';Wood.forget()},
  // a new truck under you, from the garage or from a job changing what's on it. A job's wood stays with the job
  truck(){if(this.stale)this.save();const S=App.sim,J=this.job;this.sim=S;Wood.cargo=null;this.rig=J?null:Shop.id;Wood.bed=J?(J.woodBed??=[]):this.store().bed[Shop.id]||[];
    if(Wood.bed.length&&App.view)Wood.weigh(S,App.view.o)},

  /* ---------- the weather a fire sits in ---------- */
  sky(){return App.trail?.L.sky||'clear'},
  hourName(h=this.hours){return h<5.2?'night':h<7.5?'dawn':h<11?'morning':h<17?'midday':h<20.5?'evening':'night'},
  temp(){const L=App.trail.L,d=App.map==='red'||App.map==='burn';return{rain:8,fog:4,snow:-4,deep:-9,smoke:24}[L.sky]??(L.hour==='night'?(d?11:5):d?29:17)},
  // metres a second, and which way it's blowing. It comes from the same side all day on the same mountain, and it gusts
  wind(t=performance.now()/1e3){const sky=this.sky(),hour=App.trail?.L.hour||'midday',dry=App.map==='red'||App.map==='burn';let v={rain:3,fog:.4,snow:2.6,deep:2,smoke:3.6,overcast:2.2}[sky]??({night:.7,dawn:.6,morning:1.2,midday:2.6,evening:1.8}[hour]||1.6);if(dry&&hour!=='night'&&hour!=='dawn')v+=1.6;
    const B=App.world?.burn?.[0];let a=B?Math.atan2(B.x,B.z):(hash(App.map+App.seed+'wind')%628)/100;a+=.35*(vn(t*.05,3,7)-.5);v*=.7+.6*vn(t*.23,9,1);return{v,x:Math.sin(a)*v,z:Math.cos(a)*v,mean:v/(.7+.6*vn(t*.23,9,1))}},
  snow(){const d=(App.trail?.L.deep||0)*AIR[81];return d>.02?d:AIR[81]>.55?.04:0},
  // what ember.js needs to know about where this one is
  air(c,away){const sky=this.sky(),w=this.wind(),ring=Math.min(1,c.rocks.length/9);let near=null;if(!away&&this.R)for(const s of this.R.stacks){const d=Math.hypot(s.x-c.x,s.z-c.z);if(d<1.6){near=s.items.filter(p=>p.k!=='rock');for(const p of near)p.far=d;break}}
    return{T:this.temp(),wind:away?w.mean:w.v,rain:sky==='rain'?3:sky==='snow'||sky==='deep'?.6:0,shelter:Math.min(.75,ring*.5+(c.pit?.3:0)),near}},

  /* ---------- camps ---------- */
  at(x,z,r=1.15){let best=null,d=r;for(const c of this.R?.camps||[]){const q=Math.hypot(c.x-x,c.z-z);if(q<d){d=q;best=c}}return best},
  make(x,z){const R=this.R,T_=this.temp(),S=App.sim.ch.x,A=App.sim.ch.R,d=Math.hypot(S[0]-x,S[2]-z),a=Math.atan2(A[2],A[8]);
    const c={x,z,pit:0,used:0,rocks:[],H:Ember.hearth({T:T_,Tg:T_,snow:this.snow()}),at:d<60?[S[0],S[2],a]:[x-Math.sin(a)*7,z-Math.cos(a)*7,a],left:0};
    // rocks already lying there are part of it, and whatever's lying where the fire goes gets kicked out of the way
    for(const p of[...R.loose])if(p.k==='rock'&&Math.hypot(p.x-x,p.z-z)<.8){R.loose.splice(R.loose.indexOf(p),1);c.rocks.push(p);Wood.dirty=true}
    for(const p of Wood.near(x,z,.5))if(p.k!=='rock'&&p.k!=='round'&&p.k!=='stump')Wood.take(p);
    R.camps.push(c);
    // three to a map. A cold old one goes back to being rocks on the ground
    while(R.camps.length>3){const o=R.camps.find(o=>o!==c&&Ember.dead(o.H))||R.camps[0];R.camps.splice(R.camps.indexOf(o),1);for(const r of o.rocks)Wood.lay(r,r.x,r.z)}
    this.stale=true;return c},

  /* ---------- rocks ---------- */
  // a rock's bottom: on the ground, or up on whatever rock is under it
  settle(p,others){let y=App.world.ground(p.x,p.z);for(const o of others){if(o===p||o.k!=='rock')continue;const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),reach=(p.r+o.r)*.78;if(d>=reach)continue;
        if(d<o.r*.6)y=Math.max(y,(o.y??App.world.ground(o.x,o.z))+o.r*.72);/* not far enough on to stay: it rolls off the side */else{const k=reach/(d||1e-3);p.x=o.x+dx*k;p.z=o.z+dz*k;y=App.world.ground(p.x,p.z)}}
    p.y=y;return p},
  // where the next one goes around a fire: the nearest open place on the circle to where you meant
  seat(c,p,x,z){let a=Math.atan2(x-c.x,z-c.z);if(Math.hypot(x-c.x,z-c.z)<.05)a=h2(p.s,c.rocks.length)*TAU;const R=this.RING+(h2(p.s,7)-.5)*.035+Math.max(0,p.r-.09)*.8,free=a=>{const u=c.x+Math.sin(a)*R,v=c.z+Math.cos(a)*R;return c.rocks.every(o=>o===p||Math.hypot(o.x-u,o.z-v)>(o.r+p.r)*.8)};
    for(let k=0;k<40;k++){const q=a+(k&1?1:-1)*Math.ceil(k/2)*.16;if(free(q)){a=q;break}}p.x=c.x+Math.sin(a)*R;p.z=c.z+Math.cos(a)*R;p.yaw=a+(h2(p.s,9)-.5)*.5;return p},
  place(p,x,z){let c=this.at(x,z,1.05);const q={...p,x,z,soot:p.soot||0};delete q.id;delete q.y;delete q.T;
    if(c){if(c.rocks.length>=22){this.say('That’s enough rock for one ring.');return false}this.seat(c,q,x,z);this.settle(q,c.rocks);q.drop=.22;c.rocks.push(q)}
    else{const L=this.R.loose;this.settle(q,L);const r=Wood.lay(q,q.x,q.z,h2(q.s,x)*TAU);r.y=q.y;
      // five close together is a ring
      const near=L.filter(o=>o.k==='rock'&&Math.hypot(o.x-r.x,o.z-r.z)<1);if(near.length>=5){const cx=near.reduce((s,o)=>s+o.x,0)/near.length,cz=near.reduce((s,o)=>s+o.z,0)/near.length,core=near.filter(o=>Math.hypot(o.x-cx,o.z-cz)<.85);if(core.length>=5){c=this.make(cx,cz);for(const o of[...core]){const i=L.indexOf(o);if(i>=0)L.splice(i,1);const j=c.rocks.indexOf(o);if(j>=0)c.rocks.splice(j,1);this.seat(c,o,o.x,o.z);this.settle(o,c.rocks);o.drop=.1;c.rocks.push(o)}Wood.dirty=true;this.say('That’s a ring.')}}}
    this.snd('rockset',clamp(.45+p.r*3,0,1),clamp(1.2-p.r*2,.75,1.1));this.stale=true;return true},

  /* ---------- the fire ---------- */
  // one piece goes on
  feed(c,p){const H=c.H;if(H.P.length>=40){this.say('No room for more until some of it burns down.');return false}const q={k:p.k,d:p.d,L:p.L,m:p.m,m0:p.m0||p.m,w:p.w,wet:p.wet||0,a:0,e:0,q:0,j:0,s:p.s,fresh:1,...(p.look?{look:p.look}:{}),...(p.f?{f:p.f,r:p.r}:{})};
    // laying on a cold one, you scrape the dirt and the wet ash aside first
    if(H.T<60&&!H.P.some(p=>p.a>0)){H.dirt=0;H.wet=0}
    Ember.add(H,q);c.used=1;c.out=null;c.dim=false;if(p.k==='split'&&this.burning(H))Feats.win('wood');const hot=H.Qf>200||H.glow>.2;if(hot&&Ember.K[q.k].tier>1)c.kick=1;
    this.snd('woodon',Ember.K[q.k].tier>1?1:.55,Ember.K[q.k].tier>1?1:1.2);this.stale=true;return true},
  light(c){const H=c.H,E=this.air(c);c.tried={t:0,off:0,on:false,had:this.have(H.P)};c.struck=(c.struck||0)+1;Ember.strike(H,E);c.used=1;c.out=null;this.snd('match');this.stale=true},
  /* What a match needs, as handfuls: something fine, twigs to catch from that, and sticks to catch from those. Leave out the twigs and it burns up and goes out before a stick's even warm.
     It goes on in any order. It only has to be there when you light it */
  NEED:{tinder:1,twigs:2,sticks:3},SAY:{tinder:'grass, needles or bark',twigs:'twigs',sticks:'sticks'},
  sort(p){const k=p.k;return Ember.K[k]?.tier===0?'tinder':k==='twig'||k==='slash'?'twigs':k==='stick'?'sticks':k==='rock'||k==='stump'?'':'wood'},
  // cones and pitch are slow to catch, and slash is a couple of handfuls of twigs by itself. What's half burned doesn't count
  have(l){const h={tinder:0,twigs:0,sticks:0,wood:0};for(const p of l)if(!(p.m<p.m0*.5)){const s=this.sort(p);if(s)h[s]+=p.k==='cone'||p.k==='pitch'?.34:p.k==='slash'?2:1}return h},
  lack(h){return Object.keys(this.NEED).find(k=>h[k]<this.NEED[k]-.02)||''},
  // too wet for a match, whatever you lay
  soaked(){return this.sky()==='rain'||Wood.snowed()},
  // would it go if you lit it now? Run on a copy, a little each frame, and again when something about it changes
  hopes(c){const H=c.H,key=[H.P.length,H.gas.toFixed(2),H.diesel.toFixed(2),c.rocks.length,c.pit,this.sky(),Math.floor(H.wet*10)].join(),t=performance.now();
    if(!H.P.length||this.taking(H)||this.going(c)){c.hope=c.ask=null;return}
    if(c.ask?.key!==key&&(c.hope?.key!==key||t-c.hope.t>2e4)){const E=this.air(c);E.wind=this.wind().mean;c.ask={key,E,...Ember.ask(H,E)}}
    if(c.ask){const r=c.ask.go(25);if(r){c.hope={...r,key,t,wind:c.ask.E.wind*(1-c.ask.E.shelter)};c.ask=null}}},
  // still working it out. A third of a second, after anything goes on
  unsure(c){return!!c.ask||!c.hope},
  ready(c){return!c.ask&&!!c.hope?.yes},
  // what's standing between this and a fire, in one line. Nothing if it's ready
  missing(c){/* something just went on, so what it said before doesn't count */const h=this.have(c.H.P),q=c.ask?null:c.hope,l=this.lack(h);if(q?.yes)return'';
    if(this.soaked()&&this.has('fuel')){if(h.twigs+h.sticks+h.wood<4)return'Needs more wood on it';return c.H.gas>0?this.unsure(c)?'':'Still too wet. Splash more gas on it':'Too wet for a match. Splash gas on it'}
    if(l)return'Needs '+this.SAY[l];if(!q)return'';
    return q.wind>2.2&&!q.caught?'Too windy. Set rocks around it'+(this.has('fuel')?' or splash gas on it':''):q.air<.45?'Packed too tight for any air':this.soaked()?'Too wet for a match':'Needs more grass, needles or bark'},
  /* What you'd reach for next out of your arms, and how many. A cold fire gets whatever it's short of. One that's going gets fed, small stuff while it's small. Nothing if it wouldn't help */
  reach(c){const l=Wood.mine?.items;if(!l?.length||l[0].k==='rock')return null;const h=this.have(c.H.P),of=k=>l.filter(p=>this.sort(p)===k),some=(k,n)=>{const q=of(k);return q.length?q.slice(0,n):null};
    if(this.going(c))return(this.young(c.H)||c.H.Qf<4e3?some('twigs',2)||some('sticks',2):null)||some('wood',1)||some('sticks',2)||l.slice(0,1);
    if(this.soaked()&&this.has('fuel')&&h.twigs+h.sticks+h.wood<4)return some('wood',2)||some('sticks',3)||some('twigs',2)||l.slice(0,1);
    for(const k in this.NEED){const o=[];for(const p of of(k)){if(h[k]>=this.NEED[k]-.02)break;h[k]+=this.have([p])[k];o.push(p)}if(o.length)return o}return null},
  WORD:{grass:'grass',needles:'needles',bark:'bark',pitch:'pitch wood',cone:'cones',shave:'shavings',twig:'twigs',stick:'sticks',slash:'slash',brush:'green brush',limb:'a limb',split:'split wood',round:'a round'},
  add(c,l=this.reach(c)||Wood.mine?.items.slice(0,1)){if(!l)return;for(const p of l){if(!this.feed(c,p))break;const h=Wood.mine.items.filter(q=>q!==p);Wood.arms(h)}Foot.ask=0},
  // back into your arms, the last things on first
  off(c){const l=[];while(c.H.P.length>1&&l.length<4)l.push(c.H.P.pop());Wood.arms(l);this.snd('sticks');this.stale=true},
  gassy(c){const H=c.H;return this.has('fuel')&&!this.burning(H)&&!this.taking(H)&&H.P.length>0&&App.sim.P.fuel?.kind!=='reactor'},
  // the closest fire, ring or pit to you, going or not
  laid(x,z,r=45){return this.at(x,z,r)},

  /* The card along the bottom: what a fire takes, what's on it so far, and where to find what's missing. It's up while you're building one, and once it's going it says how it's doing.
     Until you've had one take, it's up as soon as you pick up some wood */
  card(dt){const U=Foot.ui;if(!U)return;let C=this.cardUi;if(!C||C.box.parentElement!==U.box){const list=el('ul'),way=el('i',{textContent:'▲'}),line=el('span'),box=el('div',{id:'cfire',role:'status',hidden:true},list,el('p',{},way,line)),spot=el('b',{id:'fneed',hidden:true});U.box.append(box,spot);C=this.cardUi={box,list,way,line,spot,key:''};Foot.look('camp',(cam,W,H)=>this.point(cam,W,H))}
    const F=Foot,p=F.p,arms=Wood.mine&&Wood.mine.kind!=='rock'?Wood.mine.items:null;let c=null,rows=null,text='',to=null;
    const saw=document.getElementById('fsaw');if(F.on&&!this.sit&&!(saw&&!saw.hidden&&saw.childElementCount&&saw.offsetHeight>8)){const near=this.at(p[0],p[2],3);c=near||this.laid(p[0],p[2]);const H=c?.H,going=c&&this.going(c);if(c&&!H.P.length&&!going&&!c.out&&!(arms&&this.lack(this.have([]))))c=null;
      if(near&&c)this.hopes(c);
      if(c&&near&&c.out)text='Pour, stir and feel it, till it’s cold';else if(c&&this.taking(H)&&!going)text='Lighting it';
      else if(going)text=!near?'':!this.burning(H)?'Down to coals. Put wood on and blow on it':this.young(H)?'Catching':(c.dim||=this.low(H))?'Burning down. Put more wood on':'Burning well'+Trek.fuel(c);
      else if(c||arms&&!Coach.told?.has('took')){const h=this.have(c?H.P:arms),wet=this.soaked()&&this.has('fuel'),n=h.twigs+h.sticks+h.wood;
        const set=c&&this.ready(c),miss=c?this.missing(c):'',lack=set?'':wet?n<4?'wood':'':this.lack(h),fits=q=>wet?['twigs','sticks','wood'].includes(this.sort(q)):this.sort(q)===lack,name=wet?'wood':this.SAY[lack];
        /* if it'd go with less, that's enough */rows=(wet?[['Wood',n,4],['Gas',set?1:0,1]]:[['Tinder',h.tinder,1],['Twigs',h.twigs,2],['Sticks',h.sticks,3]]).map(r=>[...r,set]);
        if(lack&&c&&arms?.some(fits)){if(near)text='Put it on';else{text='Back to your fire';to=c}}
        else if(lack){if((this.look_=(this.look_||0)-dt)<=0||this.want?.k!==lack){this.look_=.5;let b=null,bd=24;for(const q of Wood.near(p[0],p[2],24)){if(!fits(q))continue;const d=Math.hypot(q.x-p[0],q.z-p[2]);if(d<bd){bd=d;b=q}}this.want={k:lack,q:b}}
          to=this.want.q;text=to?name[0].toUpperCase()+name.slice(1):wet?'Look for limbs under trees':lack==='tinder'?'Look for grass in the open, or needles under trees':'Look for '+name+' under trees'}
        else if(!c)text='That’s enough. Start it anywhere';else if(near)text=miss||'Ready to light';else{text='Back to your fire';to=c}}}
    if(!to||to===c||!rows)this.want=to===c?null:this.want;this.shown=rows&&to&&to!==c?to:null;
    const d=to?Math.hypot(to.x-p[0],to.z-p[2]):0,turn=to?Math.round(-(Math.atan2(to.x-p[0],to.z-p[2])-F.yaw)/DEG/5)*5:0,line=to?`${text}, ${Math.max(5,Math.round(d*3.28/5)*5)} ft`:text,/* no use saying it twice when the button's saying it */twice=!!rows&&!to&&text===Foot.o?.say,key=text?[JSON.stringify(rows),line,turn,twice].join():'';if(key===C.key)return;C.key=key;C.box.hidden=!key;if(!key)return;
    C.list.hidden=!rows;if(rows)C.list.replaceChildren(...rows.map(([t,n,of,set])=>el('li',{class:set||n>=of-.02?'on':''},el('i'),t,el('b',{class:'num',textContent:`${Math.min(of,Math.floor(n+.02))}/${of}`}))));C.line.parentElement.hidden=twice;C.way.hidden=!to;C.way.style.transform=`rotate(${turn}deg)`;C.line.textContent=line},
  // only the small stuff's alight so far
  young(H){return!H.P.some(p=>p.a>0&&['sticks','wood'].includes(this.sort(p)))&&H.coal<.03},
  // a minute or two of wood left on it
  low(H){/* a stick past half gone is mostly charcoal, and that falls in the bed */let m=0;for(const p of H.P)m+=Math.max(0,p.m-.45*p.m0);return m*11e6<clamp(H.Qf,1500,9e3)*55},
  // a mark over whatever it's telling you to go and get
  point(cam,W,H){const m=this.cardUi?.spot,q=this.shown;if(!m)return;let on=false;if(q&&Foot.on&&!(Foot.o&&Math.hypot(Foot.o.at[0]-q.x,Foot.o.at[2]-q.z)<.05)){const v=(this.v3??=new T.Vector3()).set(q.x,Wood.height(q)+.35,q.z).project(cam);if(v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1){on=true;m.style.transform=`translate(${((v.x*.5+.5)*W).toFixed(1)}px,${((.5-v.y*.5)*H).toFixed(1)}px)`}}if(m.hidden===on)m.hidden=!on},
  // a match didn't take, or it did and then the fire quit. Why, in the order it'd matter
  why(c,q){const H=c.H,fine=H.P.filter(p=>Ember.K[p.k].tier===0),E=this.air(c),l=this.lack(q.had);
    if(q.on){if(l==='twigs')return'The small stuff burned up before the sticks caught. It needs twigs too.';if(l==='sticks')return'It burned through the small stuff. It needs sticks on it before you light it.';return'It burned out. Put more grass and twigs under what’s left and light it again.'}
    if(this.soaked()&&this.has('fuel'))return'Too wet for a match. Splash some gas on it.';if(!fine.length)return'It didn’t catch. A match won’t light a stick. It needs grass, needles or bark.';if(fine.every(p=>p.w/p.m>.3||p.wet>.5))return'Too wet to catch. Birch bark or pitch wood would take.';
    if(E.wind*(1-E.shelter)>3)return'The wind took it. A ring of rock or a pit would block it.';if(H.air<.45)return'Too much on it. It can’t get air.';if(fine.every(p=>p.k==='pitch'))return'Pitch takes longer than a match lasts. Put grass, needles or bark in with it.';return'It didn’t catch. Try another match.'},
  // after a match: is it a fire yet, or is it out? This has to run even when there's nothing left alight, because that's when there's something to say
  watch(c,secs){const q=c.tried,H=c.H;if(!q)return;q.t+=secs;if(this.burning(H)){q.on=true;q.off=0;if(q.t>75&&H.Qf>400){c.tried=null;if(c.struck===1)Feats.win('match');c.struck=0;if(H.P.some(p=>p.k==='split'))Feats.win('wood');Coach.once?.('took','That’s a fire. Put bigger wood on it, and sit down by it if you like.')}}
    else if(!this.taking(H)&&!this.coals(H)&&(q.off+=secs)>2.5){c.tried=null;c.hope=null;this.say(this.why(c,q))}},
  // there's a match to it, or the first bit of it's got a flame too small to call a fire
  taking:H=>H.match>0||H.P.some(p=>p.a>0&&p.fl),
  burning:H=>H.Qf>150||H.Qg>100,
  coals:H=>H.coal>.012&&H.T>220,
  // a fire that's worth being next to
  going(c){return this.burning(c.H)||this.coals(c.H)},
  warm(J=App.job){const x=App.sim?.ch.x;return!!x&&(this.R?.camps||[]).some(c=>this.going(c)&&Math.hypot(c.x-x[0],c.z-x[2])<30)},

  /* ---------- tools. On a job you've got what you packed, and on your own time it's all in the truck ---------- */
  has(k){return App.job?App.job.has(k):true},
  water(c){const J=App.job,hot=c.H.T>90||c.H.Qf>100;c.tried=null;Ember.douse(c.H,4);if(J){J.jugged=(J.jugged||0)+4;if(J.jugged>=19){J.jugged=0;J.use('water')}}this.act('jug',1.1);Sound.play('hose',{vol:.3,rate:1.3,len:.7,bus:Foot.bus()});if(hot)this.snd('steam')},
  dirt(c){const sh=this.has('shovel');c.tried=null;Ember.bury(c.H,sh?4.5:1.2);if(sh)this.act('shovel',.7);const V=this.views.get(c);V&&Flame.puff(V,6,.15,1.2);this.snd('dirton')},
  stir(c){Ember.stir(c.H);this.act('stick',.8);const V=this.views.get(c);if(V&&c.H.coal>.01&&c.H.T>150)Flame.burst(V,14,0,.08,0,.8);this.snd('stir');this.stale=true},
  blow(c){c.H.blow=1;this.snd('blow')},
  gas(c){const S=App.sim,diesel=S.P.fuel?.kind==='diesel',flash=Ember.pour(c.H,.18,diesel);c.used=1;if(c.tried||!this.going(c))c.struck=(c.struck||0)+1;this.act('gas',.8);if(flash){this.say('It went up in your face.','hot');this.snd('gasup');const dx=Foot.p[0]-c.x,dz=Foot.p[2]-c.z,l=Math.hypot(dx,dz)||1;Foot.v[0]+=dx/l*2.5;Foot.v[1]+=dz/l*2.5;Foot.pitch=Math.min(.5,Foot.pitch+.3)}else this.say(diesel?'Diesel soaks in. It needs a flame to get going.':'Smells like gas. Now light it.')},
  // out of the back: an armload or a rock. Into the back: all of what you've got that fits
  load(){const l=Wood.mine?.items;if(!l)return;const room=Wood.room(),o=App.view.o,cap=Hold.carry(o)*1.35;let n=0;while(l.length){const p=l[0];if(Wood.used()+Wood.ft(p)>room){this.say(n?'That’s all the back will take.':'No room left in the back.');break}if(Wood.lb+Wood.kg(p)/LB>cap){this.say('The springs are on the stops. No more.');break}Wood.bed.push(l.shift());n++}
    Wood.arms(l);if(n){this.reweigh();this.snd(Wood.bed.at(-1)?.k==='rock'?'rockset':'stackwood');Coach.once?.('load','It rides in the back and it weighs what it weighs. Roll it over and it falls out.')}},
  unload(){const o=[];let kg=0;const rock=Wood.bed.at(-1)?.k==='rock';while(Wood.bed.length&&o.length<12){const p=Wood.bed.at(-1);if((p.k==='rock')!==rock||o.length&&kg+Wood.kg(p)>Wood.ARMS)break;o.push(Wood.bed.pop());kg+=Wood.kg(p)}Wood.arms(o);this.reweigh();this.snd(rock?'rockset':'sticks')},
  reweigh(){Wood.weigh(App.sim,App.view.o);Foot.wake();this.stale=true},
  say(t,cls){App.run&&(cls==='hot'?App.warn(t):App.tip(t))},

  /* something in your hands for a moment: an axe coming down, water going on */
  act(kind,secs,hit){const rig=Foot.rig;if(!rig)return hit?.();this.done();const C=Grain.hue(),g=kind==='axe'?Grain.axe():kind==='shovel'?Grain.shovel():kind==='stick'?Grain.limb(.012,.7,5,{bare:.4}):Grain.jug(kind==='gas');const m=Wood.mesh([g],false);m.matrixAutoUpdate=true;rig.add(m);this.hand={m,kind,t:0,secs,hit}},
  done(){const h=this.hand;if(!h)return;this.hand=null;Wood.free(h.m);if(h.hit&&!h.did)h.hit()},
  swing(dt){const h=this.hand;if(!h)return;h.t+=dt;const u=h.t/h.secs,m=h.m;
    if(h.kind==='axe'){const up=u<.55?smooth(0,.55,u):1-smooth(.55,.72,u)*1.9;m.position.set(-.2+.14*smooth(.55,.72,u),-.2+up*.3,.6-up*.12+.14*smooth(.55,.72,u));m.rotation.set(-up*1.5,.12,0);if(u>.72&&!h.did){h.did=true;h.hit?.()}}
    else if(h.kind==='jug'||h.kind==='gas'){const tip=smooth(0,.3,u)*(1-smooth(.8,1,u));m.position.set(-.2,-.5+.16*tip,.72);m.rotation.set(1.25*tip,0,0);}
    else if(h.kind==='shovel'){const s=smooth(.1,.5,u);m.position.set(-.22+.1*s,-.52+.18*s,.65+.3*s);m.rotation.set(.75-1.1*s,.2,0)}
    else{m.position.set(-.16+.08*Math.sin(u*PI*5),-.46,.75+.1*Math.cos(u*PI*5));m.rotation.set(.75,.2*Math.sin(u*PI*5),0)}
    if(h.t>=h.secs)this.done()},
  split(p){this.act('axe',.62,()=>{const through=Wood.split(p);this.snd(through?'split':'axestuck');if(!through)this.say('The axe stuck. Swing again.')});Coach.once?.('split','Split wood catches easier and burns hotter than a round.')},

  /* ---------- what the button says ---------- */
  offers(){const F=Foot,R=this.R;this.chips=[];if(!F.on||!R||!App.sim)return;const p=F.p,gy=F.gy,px=p[0],pz=p[2],down=F.pitch,o=[],h=Wood.mine,hands=F.hands;
    if(this.sit){const c=this.sit.c,J=App.job;if(J?.sleep)this.chips.push({t:'Wait for daylight',go:()=>this.wait()});if(Trek.going()&&Trek.late()&&this.going(c))this.chips.push({t:'Sleep',go:()=>Trek.sleep(c)});if(R.stacks.some(s=>s.items.length&&Math.hypot(s.x-c.x,s.z-c.z)<3))this.chips.push({t:'Put wood on',go:()=>this.fromStack(c)});this.chips.push({t:'Blow',go:()=>this.blow(c)});
      return{key:'up',label:'Get up',at:[px,gy+1,pz],quiet:true,go:()=>this.up()}}
    if(hands&&!h)return;
    const off=(key,label,x,y,z,q)=>o.push({key,label,at:[x,y,z],near:2,...q}),chip=(t,go)=>{if(this.chips.length<3)this.chips.push({t,go})},ground=(x,z)=>App.world.ground(x,z),sy=Math.sin(F.yaw),cy=Math.cos(F.yaw);
    // a spot on the ground where you're looking, within reach
    const reach=clamp(F.tall/Math.max(.35,Math.tan(Math.max(.05,-down))),.6,1.45),ax=px+sy*reach,az=pz+cy*reach;
    let camp=null,cd=2.5;for(const c of R.camps){const d=Math.hypot(c.x-px,c.z-pz),f=d>.3?((c.x-px)*sy+(c.z-pz)*cy)/d:1;if(d<cd&&f>.45){cd=d;camp=c}}
    // the back of the truck, from behind or either side
    const S=App.sim,o_=App.view?.o;let bed=null;if(o_){const B=Wood.floor(S.P,o_),A=[0,0,0];for(const[lx,lz]of[[0,-S.P.tail-.15],[S.P.half+.1,B.z],[-S.P.half-.1,B.z]]){S.ch.at([lx,B.y,lz],A);const d=Math.hypot(A[0]-px,A[2]-pz),f=d>.3?((A[0]-px)*sy+(A[2]-pz)*cy)/d:1;if(d<1.5&&f>.5&&(!bed||d<bed.d))bed={d,x:A[0],y:A[1],z:A[2]}}}
    const stack=R.stacks.find(s=>{const d=Math.hypot(s.x-px,s.z-pz);return s.items.length&&d<1.8&&((s.x-px)*sy+(s.z-pz)*cy)/(d||1)>.4});

    if(h&&h.kind==='rock'){const rock=h.items[0],set=()=>{if(this.place(rock,ax,az))Wood.one()};
      if(bed){off('load','Put it in the truck',bed.x,bed.y,bed.z,{near:1.6,go:()=>this.load()});chip('Set it down',set)}
      else off('set','Set it down',ax,ground(ax,az),az,{quiet:false,go:set});
      const more=down<-.7&&Wood.near(px,pz,1.3).find(q=>q.k==='rock'&&Wood.fits(q));if(more)chip('Pick up another',()=>Wood.pick(more));
      return o}

    // the thing on the ground you're looking right at, so you can pick something up from beside a fire and still get at the fire
    const aimed=q=>down<-.35&&Math.hypot(q.x-ax,q.z-az)<.5&&!(camp&&Math.hypot(q.x-camp.x,q.z-camp.z)<.6),fire=camp?.H.P.length&&Math.hypot(camp.x-ax,camp.z-az)<.5;
    if(h){const here=()=>{const l=Wood.all();Wood.stack(l,ax,az,F.yaw);this.snd('stackwood');Coach.once?.('stack','A stack stays put. Wood stacked by a fire dries out.')},lay=()=>{const c=this.make(ax,az);this.add(c)},laid=this.laid(px,pz);
      if(camp){const c=camp,H=c.H,striking=this.taking(H)&&!this.going(c),cold=!this.going(c)&&!striking,l=this.reach(c),put_='Put on '+this.WORD[(l||h.items)[0].k],go=cold&&this.ready(c),short=cold?this.missing(c):'',y=ground(c.x,c.z)+.2,at=(key,label,q)=>off(key,label,c.x,y,c.z,{near:2.4,...q});
        if(striking)at('match','Lighting it',{go:null,say:'Give it a few seconds'});else if(go||cold&&!l&&H.P.length)at('light','Light it',{go:short||this.unsure(c)?null:()=>this.light(c),say:short});else at('on',put_,{go:()=>this.add(c)});
        for(const q of Wood.near(px,pz,1.7))if(q.k!=='rock'&&q.k!=='stump'&&Wood.fits(q)&&aimed(q))off(q.id||'p'+q.s,'Pick up',q.x,Wood.height(q),q.z,{near:1.7,first:true,go:()=>Wood.pick(q),say:Wood.name(q)});
        if(short&&this.soaked()&&this.gassy(c))chip('Splash gas',()=>this.gas(c));if(go||cold&&!l&&H.P.length)chip(put_,()=>this.add(c));if(this.going(c))chip('Blow',()=>this.blow(c));if(cold&&!l&&short)chip('Light it anyway',()=>this.light(c));if(this.chips.length<2)chip('Stack it here',here)}
      else{for(const q of Wood.near(px,pz,1.7))if(q.k!=='rock'&&Wood.fits(q)&&q.k!=='stump')off(q.id||'p'+q.s,'Pick up',q.x,Wood.height(q),q.z,{near:1.7,go:()=>Wood.pick(q),say:Wood.name(q)});
        if(bed)off('load','Put it in the truck',bed.x,bed.y,bed.z,{near:1.6,go:()=>this.load()});
        else if(stack)off('stack','Stack it',stack.x,ground(stack.x,stack.z)+.2,stack.z,{go:()=>{Wood.stack(Wood.all(),stack.x,stack.z,stack.yaw);this.snd('stackwood')}});
        // with one already laid close by, the big button isn't for starting another
        const big=!bed&&!stack&&!laid&&(!o.length||down<-.8);const wet=App.world.isWater(ax,az);if(big)off('here','Start a fire here',ax,ground(ax,az),az,{go:wet?null:lay,say:wet?'Not in the water':''});else if(!wet)chip('Start a fire here',lay);chip('Stack it here',here)}
      return o}

    // empty handed
    let busy=false;
    if(camp){const c=camp,H=c.H,flame=this.burning(H),coals=this.coals(H),warm=Ember.feel(H),unlit=H.P.some(q=>!(q.a>0)),cy_=ground(c.x,c.z)+.2,main=(key,label,q)=>{off(key,label,c.x,cy_,c.z,{near:2.4,...q});busy=key},striking=this.taking(H)&&!flame&&!coals,short=this.missing(c);
      if(c.out){const sh=this.has('shovel');if(c.out==='water')this.has('water')?main('water','Pour water on it',{hold:1.2,go:()=>{this.water(c);c.out='stir'}}):main('dirt',sh?'Shovel dirt on it':'Kick dirt on it',{hold:sh?1.2:1.6,go:()=>{this.dirt(c);c.out='stir'}});
        else if(c.out==='stir')main('stir','Stir it',{hold:1.3,go:()=>{this.stir(c);c.out='feel'},say:'Turn it over so it gets to all of it'});
        else main('feel','Feel for heat',{hold:1,go:()=>this.feel(c)});
        chip('Leave it',()=>{c.out=null})}
      else{if(striking)main('match','Lighting it',{go:null,say:'Give it a few seconds'});
        else if(!flame&&H.P.length&&unlit&&!coals){/* say what it needs before you waste a match on it. You can still try */main('light','Light it',{go:short||this.unsure(c)?null:()=>this.light(c),say:short});if(short){if(this.gassy(c))chip('Splash gas',()=>this.gas(c));if(c.hope?.air<.45&&H.P.length>4)chip('Take some off',()=>this.off(c));chip('Light it anyway',()=>this.light(c))}}
        else if(flame&&H.Qf+H.Qg<2200&&unlit||coals&&!flame&&unlit)main('blow','Blow on it',{during:()=>{if(!(H.blow>.5))this.blow(c)},say:H.air<.4?'Too much on it':''});
        else if(flame||coals||warm>=2)main('sit','Sit down',{go:()=>this.down(c),say:flame?'':'Down to coals'});
        else if(warm===1)main('feel','Feel for heat',{hold:1,go:()=>this.feel(c)});
        else if(!c.pit&&this.has('shovel')&&!H.P.length)main('pit','Scrape a pit',{hold:2,go:()=>this.pit(c),say:'Blocks the wind. You can skip it'});
        if(flame||coals||warm>=2){if(Trek.going()&&Trek.late()&&(flame||coals))chip('Sleep',()=>Trek.sleep(c));if(busy!=='sit')chip('Sit',()=>this.down(c));chip('Stir',()=>this.stir(c));chip('Put it out',()=>{c.out='water';c.tried=null})}else{if(H.T>60&&H.coal>.005)chip('Stir',()=>this.stir(c));if(H.P.length&&coals)chip('Blow',()=>this.blow(c))}
        if(!short&&!striking&&this.gassy(c))chip('Splash gas',()=>this.gas(c))}
      // the ring's yours to take apart, if you look right down at it
      if(down<-.8&&!flame&&!coals&&!fire)for(const r of c.rocks)if(Wood.rockKg(r.r)<=Wood.LIFT&&(!H.P.length||Math.hypot(r.x-ax,r.z-az)<.25))off('r'+r.s+r.x.toFixed(2),'Pick up rock',r.x,r.y,r.z,{near:1.5,go:()=>{c.rocks.splice(c.rocks.indexOf(r),1);const q={...r};delete q.x;Wood.arms([{...r,soot:r.soot}]);this.stale=true}})}
    // things on the ground. With a fire going at your feet you have to mean it
    {const axe=this.has('axe');for(const q of Wood.near(px,pz,1.8)){const it=aimed(q);if(busy&&!it)continue;const kg=Wood.kg(q),key=q.id||'p'+q.s+q.x.toFixed(1),y=Wood.height(q),at=(label,x)=>off(key,label,q.x,y,q.z,{near:1.7,first:!!busy&&it,...x});
        if(q.k==='stump'){if(!Wood.taken.has(q.id+'p'))at('Break off pitch wood',{hold:axe?1:2.2,go:()=>this.pitch(q),say:'Heavy with resin. It lights wet'})}
        else if(q.k==='round'&&axe){at('Split it',{hold:.35,go:()=>this.split(q),say:q.w/q.m>.45?'Green':''});if(F.o?.key===key&&Wood.fits(q))chip('Pick it up',()=>Wood.pick(q))}
        else if(kg>Wood.LIFT)at('Too heavy to lift',{go:null});
        else at(kg>18?'Heave it up':'Pick up',{hold:kg>18?1:0,go:()=>Wood.pick(q),say:Wood.name(q)+(q.k==='rock'?'':q.w/q.m>.6?', green':q.wet>.4?', wet':'')})}
      if(stack&&(!busy||down<-.85))off('take','Take an armload',stack.x,ground(stack.x,stack.z)+.2,stack.z,{go:()=>this.fromStack()});
      if(bed&&Wood.bed.length&&(!busy||down<-.85))off('unload',Wood.bed.at(-1).k==='rock'?'Take a rock out':'Take an armload out',bed.x,bed.y,bed.z,{near:1.6,go:()=>this.unload()})}
    // a tree in front of you, or one that's down, and the axe is always along
    if(!busy&&this.has('axe')){const t=Saw.choppable();if(t)chip(t,()=>Saw.chop())}
    // bare ground and a shovel: looking straight down
    if(!o.length&&down<-1.05&&this.has('shovel')&&!this.at(ax,az,2)&&!App.world.isWater(ax,az)&&![ROCK,CONCRETE,ICE].includes(App.world.surface(ax,az)))off('dig','Scrape a pit',ax,ground(ax,az),az,{hold:2,go:()=>this.pit(this.make(ax,az))});
    return o},

  pit(c){c.pit=1;c.H.snow=0;c.used=c.used||0;this.act('shovel',1);Sound.play('dig2',{vol:.7,bus:Foot.bus()});Sound.play('dig1',{vol:.6,wait:.35,bus:Foot.bus()});Coach.once?.('pit','Bare dirt and a lip around it. It holds the wind off and keeps fire where you put it.');this.stale=true},
  pitch(q){if(!Wood.free_())return;const l=[...(Wood.mine?.items||[])];if(Wood.mine?.kind==='rock')return;for(let i=0;i<3;i++)l.push(Wood.piece('pitch',{s:q.s+i*13}));Wood.taken.add(q.id+'p');this.R.taken.push(q.id+'p');Wood.arms(l);this.snd('sticks',1,1.15);this.stale=true},
  fromStack(c){const R=this.R,p=c||{x:Foot.p[0],z:Foot.p[2]},s=R.stacks.filter(s=>s.items.length).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!s)return;
    // sitting down, you lean over and put the next one on
    if(c){const q=s.items.pop();if(!this.feed(c,q))s.items.push(q)}else{const o=[...(Wood.mine?.items||[])];let kg=Foot.hands?.kg||0;while(s.items.length&&o.length<14){const q=s.items.at(-1);if(o.length&&kg+Wood.kg(q)>Wood.ARMS)break;s.items.pop();o.push(q);kg+=Wood.kg(q)}Wood.arms(o);this.snd('sticks')}
    if(!s.items.length)R.stacks.splice(R.stacks.indexOf(s),1);Wood.dirty=true;this.stale=true},
  // the back of your hand, held over it
  feel(c){const f=Ember.feel(c.H);this.say(['Cold. It’s out.','Still warm underneath.','Still hot. It isn’t out.','It’s still burning.'][f],f>1?'hot':undefined);if(c.out)c.out=f?'water':null;if(!f){c.H.P.forEach(p=>{p.a=0;p.e=0});c.left=0;this.stale=true}},

  /* ---------- sitting by it ---------- */
  down(c){if(this.sit||!Foot.on)return;Foot.yaw=Math.atan2(c.x-Foot.p[0],c.z-Foot.p[2]);Foot.pitch=-.34;const d=Math.hypot(c.x-Foot.p[0],c.z-Foot.p[2]);this.sit={c,speed:this.sit_speed??38,from:this.hours,d};Foot.duck=.78;Foot.v[0]=Foot.v[1]=0;Foot.keys.clear();this.panel(true);Coach.once?.('sit','Slide to let the time go by. Push the stick or get up any time.')},
  up(why){if(!this.sit)return;this.sit=null;Foot.duck=0;this.panel(false);if(why)this.say(why);this.stale=true},
  // times as fast as it really goes: 1 up to about 1,200
  get rate(){return Trek.asleep?Trek.SLEEP:this.sit?Math.max(1,Math.round(Math.pow(10,this.sit.speed/100*3.08))):1},
  wait(){const J=App.job,s=J?.sleep;if(!s)return;this.up('By the fire, you hardly notice the wait.');J.do_({name:s.name,mins:s.mins,key:['sleep'],icon:'moon',go:()=>s.go()})},
  // the clock goes around, and the light goes with it
  time(secs){if(Trek.on)return Trek.time(secs);const J=App.job,was=this.hourName(),h0=this.hours;this.hours=(h0+secs/3600)%24;if(J){/* a job that's still being set up has no clock yet */if(J.run)J.run.time+=secs-secs/this.rate;return}
    const now=this.hourName();if(now!==was&&this.sit){const sky=App.hour().split('.')[1]||'clear';App.relit(now+'.'+sky)}
    if(this.sit&&h0<6&&this.hours>=6&&this.sit.from!==h0)this.up('Morning.')},
  panel(on){const U=Foot.ui;if(!U)return;let P=this.ui;if(!P){const clock=el('b',{class:'num'}),rate=el('span',{class:'num'}),slide=el('input',{type:'range',min:0,max:100,step:1,'aria-label':'How fast time goes by',on:{input:e=>{if(this.sit)this.sit_speed=this.sit.speed=+e.target.value}}}),box=el('div',{id:'csit',hidden:true},clock,slide,rate);for(const n of['pointerdown','pointermove','pointerup','touchstart'])box.addEventListener(n,e=>e.stopPropagation(),{passive:true});$('hud').append(box);P=this.ui={box,clock,rate,slide}}
    P.box.hidden=!on;if(on)P.slide.value=this.sit.speed},
  clock(h){const m=Math.floor(h*60)%1440,H=Math.floor(m/60);return`${H%12||12}:${String(m%60-m%5).padStart(2,'0')} ${H<12?'am':'pm'}`},
  row(){const U=Foot.ui;if(!U)return;let box=this.chipbox;if(!box){box=this.chipbox=el('div',{id:'fchips'});U.go.before(box);this.chipkey=''}const l=Foot.on?this.chips:[],key=l.map(c=>c.t).join('|');this.live=l;if(key===this.chipkey)return;this.chipkey=key;box.replaceChildren(...l.map((c,i)=>{const b=el('button',{class:'act',type:'button',id:'fc-'+c.t.toLowerCase().replace(/\W+/g,'-'),textContent:c.t});b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();e.stopPropagation();Hands.tick?.();this.live[i]?.go();Foot.ask=0;this.chipkey=null});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});return b}));box.hidden=!l.length},

  /* ---------- every frame of a drive ---------- */
  frame(dt){if(!App.sim||!App.world||!App.trail)return;if(App.trail!==this.trail||App.map+'|'+App.seed!==this.key||(App.job||null)!==this.job){this.open();const h=App.trail.L.hour;this.hours={dawn:5.7,morning:9,midday:13,evening:19,night:23}[h]??13;if(Trek.on)this.hours=Trek.h;this.sim=null}
    if(App.sim!==this.sim)this.truck();const R=this.R,F=Foot,S=App.sim,cam=App.cam,speed=this.rate,secs=dt*speed;
    // you got up, one way or another
    if(this.sit&&(!F.on||Math.hypot(F.stick[0],F.stick[1])>.3||Math.hypot(Pad.x,Pad.y)>.3||['KeyW','KeyA','KeyS','KeyD'].some(k=>F.keys.has(k))))this.up();
    if(this.sit){F.duck=.78;this.time(secs);if(this.sit){this.ui.clock.textContent=this.clock(this.hours);this.ui.rate.textContent=speed<2?'Real time':speed.toLocaleString('en-US')+' times'}}else this.time(Trek.asleep?secs:dt);
    this.swing(dt);
    // your hands were emptied some other way, so there's nothing to show in them
    if(Wood.view&&!Wood.mine)Wood.show();
    const w=this.wind(),heavy=Math.min(secs,30);
    for(const c of R.camps){this.watch(c,secs);const H=c.H,flames=H.match>0||H.Qg>0||H.gas>0&&H.burning||H.P.some(p=>p.a>0),active=flames||H.coal>.001||H.T>this.temp()+3||H.Tg>this.temp()+3||H.wet>.01||H.vap>0||H.P.length&&this.sky()==='rain';if(!active){H.ev.length=0;continue}
      const E=this.air(c),ev=[];if(flames){const n=Math.min(60,Math.max(1,Math.ceil(heavy/.5)));for(let i=0;i<n;i++){Ember.step(H,heavy/n,E);ev.push(...H.ev)}if(secs>heavy)Ember.rest(H,secs-heavy,E)}else{let t=secs;while(t>0){const d=Math.min(t,H.T>60?20:120);Ember.step(H,d,E);ev.push(...H.ev);t-=d}}H.ev=ev;
      if(c.kick){c.kick=0;H.ev.push(['settle',0,0])}
      for(const e of ev){if(e[0]==='settle')this.snd('logsettle',this.close(c));else if(e[0]==='whoomp')this.snd('gasup',this.close(c));}
      // a rock out of the creek has water in it
      for(let i=c.rocks.length-1;i>=0;i--){const r=c.rocks[i];if(Ember.rock(H,r,Math.min(secs,60),Math.hypot(r.x-c.x,r.z-c.z)))this.pop(c,i)}
      this.drift=true}
    for(const c of R.camps)for(const r of c.rocks)if(r.drop>0){r.drop=Math.max(0,r.drop-dt*(.8+r.drop*7))}
    this.escape(dt,w);
    // the fires near enough to see get drawn, and the nearest one throws the light
    const at=cam.position,scene=App.trail.scene;let best=null,bp=0;const L=App.trail.L,night=Trek.on?Math.max(Trek.dark(),L.sky==='clear'?0:.18):clamp(({night:1,dawn:.65,evening:.45,morning:.08,midday:0}[L.hour]??0)+(L.sky==='clear'?0:.18),0,1),/* snow throws it all back at you */white=this.snow()>0?1:0;Flame.U.t.value+=Math.min(dt,.05)*Math.min(3,speed>1?1+Math.log10(speed):1);
    (Flame.U.lean.value??=new T.Vector3()).set(w.x*.085,0,w.z*.085);
    for(const c of R.camps){const d=Math.hypot(c.x-at.x,c.z-at.z);let V=this.views.get(c);if(!V&&d<90){V=Flame.make(scene,c);this.views.set(c,V)}if(V&&d>130){Flame.free(V);this.views.delete(c);V=null}if(V){const p=Flame.update(V,dt,[w.x,w.z],night*(1-.45*white));if(p>bp){bp=p;best=V}}}
    for(const[c,V]of this.views)if(!R.camps.includes(c)){Flame.free(V);this.views.delete(c)}
    if(this.views.size)this.glow(scene);
    if(this.lamp){if(best){this.lamp.position.set(best.C.x,best.y+.75+best.size*.35,best.C.z);this.lamp.intensity=bp*lerp(.9,4,night*night)*(1-.65*white)}else this.lamp.intensity=0}
    this.card(dt);this.hear(dt,w);
    Wood.draw(scene,F.on?F.p[0]:S.ch.x[0],F.on?F.p[2]:S.ch.x[2],F.on);
    if(App.view){if(S.ch.R[4]<.25&&Wood.spill(S,App.view.o)){Wood.weigh(S,App.view.o);this.say('What was in the back is on the ground now.','hot');this.stale=true}Wood.load(App.view,App.view.o)}
    if(!F.on)this.chips.length=0;this.row();
    this.saved+=dt;if(this.stale&&this.saved>1.5||this.drift&&this.saved>12){this.drift=false;this.save()}Trek.frame(dt)},
  // one more light in a scene and everything in it has to be painted over, so on a trip it's there from the start
  glow(scene){if(!this.lamp){this.lamp=new T.PointLight('#ff9040',0,19,1.25);this.lampIn=scene;scene.add(this.lamp)}},
  /* what you hear of it. A small one snaps, a proper one roars, coals only tick, and green wood whistles. One hands over to the next as it goes */
  hear(dt,w){let small=0,big=0,coals=0,green=0,rate=1;for(const c of this.R.camps){const H=c.H,near=this.close(c),q=H.Qf+H.Qg;if(!near)continue;const flame=clamp((q-100)/900,0,1),grown=smooth(3e3,14e3,q),a=near*flame*(1-grown)*clamp(.55+q/8e3,0,1),b=near*grown*clamp(.45+Math.sqrt(q/60e3),0,1);
      small=Math.max(small,a);if(b>big){big=b;rate=.96+Math.min(.1,H.spit*25)}coals=Math.max(coals,near*(1-flame)*clamp(H.glow*1.4+(H.coal>.01&&H.T>220?.45:0),0,1));
      if(flame)green=Math.max(green,near*flame*clamp(H.P.filter(p=>p.a>0&&p.w>p.m*.35).length/3,0,1))}
    // had ready before the first one's wanted: somebody's building, or there's a camp close by
    if(!this.stocked&&Sound.ac&&(Wood.mine||small+big+coals>0||this.R.camps.some(c=>this.close(c)>.1))){this.stocked=true;Sound.stock('ring','camp')}
    Sound.bed('twigfire',small,1,.25,'sky');Sound.bed('fire',big,rate,.25,'sky');Sound.bed('coals',coals,1,.5,'sky');Sound.bed('greenwood',green,1,.4,'sky');
    // a gust gets hold of it
    this.gust=(this.gust||0)-dt;if(this.gust<=0&&big+small>.15&&w.v>2.4&&w.v>w.mean*1.15){this.gust=6+Math.random()*6;this.snd('firegust',Math.min(1,big+small),1,{bus:'sky'})}},
  // how close your ears are to it
  close(c){const p=Foot.on?Foot.p:App.sim.ch.x,d=Math.hypot(c.x-p[0],c.z-p[2]);return clamp(1.7/(1+d*.45),0,1)*(d<40?1:0)},
  pop(c,i){const r=c.rocks[i],V=this.views.get(c);c.rocks.splice(i,1);for(const s of[1,-1]){const a=Math.atan2(r.x-c.x,r.z-c.z),half={...r,r:r.r*.72,rk:r.rk,s:r.s+s,cut:1,wet:0,broke:1,x:r.x+Math.cos(a)*s*r.r*.7+Math.sin(a)*.04,z:r.z-Math.sin(a)*s*r.r*.7+Math.cos(a)*.04,yaw:r.yaw+(s>0?0:PI),drop:.1};c.rocks.push(half)}
    if(V){Flame.burst(V,30,r.x-c.x,.12,r.z-c.z,1.4);Flame.puff(V,4,1,.8,r.x-c.x,r.z-c.z)}this.snd('rockpop',this.close(c));this.say('A wet rock let go. Creek rocks have water in them.','hot');this.stale=true},

  /* ---------- left burning ----------
     Dry hills and wind and nobody there. Never on a job, never while you're by it, and you get told with time to go back */
  dry(){const sky=this.sky(),h=App.trail.L.hour;return App.world.big&&!App.job&&(sky==='clear'||sky==='smoke')&&this.snow()===0&&AIR[80]<.2&&(App.map==='red'||App.map==='burn'||h==='midday'||h==='evening')},
  escape(dt,w){const x=Foot.on?Foot.p:App.sim.ch.x;for(const c of this.R.camps){const H=c.H,live=(H.Qf>800||H.coal>.12&&H.T>420&&H.bank>.2)&&H.wet<.05&&H.dirt<1,d=Math.hypot(c.x-x[0],c.z-x[2]),need=c.pit&&c.rocks.length>=6?5:3.2;
      if(!live){c.left=0;if(c.run){c.run=null}if(c.plume){c.plume.out=App.trail.fire.t;c.plume=null}continue}
      if(c.run){this.spread(c,dt,w);continue}
      if(d<30||!this.dry()||w.mean<need){if(d<30){c.left=0;if(c.plume){c.plume.out=App.trail.fire.t;c.plume=null}}continue}
      if(d<55)continue;c.left=(c.left||0)+dt;
      if(c.left>20&&!c.plume){const tr=App.trail;tr.fire??=new Fire(tr);c.plume=tr.fire.plume(c.x,c.z,.35);this.say('You left a fire going and the wind’s up. Go put it out.','hot');Sound.play('horn2',{vol:.4,bus:'ui'});Sound.tap('no')}
      if(c.left>170){c.run={t:0,n:0,a:Math.atan2(w.x,w.z)};this.say('Your fire got away into the grass.','hot');Sound.tap('no')}}},
  // a small grass fire, walking downwind. Fire on the ground is the same fire as anywhere else in the game
  spread(c,dt,w){const r=c.run,F=App.trail.fire;r.t+=dt;if(r.n>=22||r.t<r.n*7)return;const i=r.n++,out=.8+i*.9,side=(h2(i,c.x)-.5)*(1+i*.35),x=c.x+Math.sin(r.a)*out+Math.cos(r.a)*side,z=c.z+Math.cos(r.a)*out-Math.sin(r.a)*side;if(!App.world.isWater(x,z)&&App.world.surface(x,z)!==ROCK&&!App.world.bare?.(x,z))F.light(x,z,.5+.9*h2(i,c.z),45+30*h2(i,7))},

  /* ---------- your map ---------- */
  marks(g,X,Y,s){if(!this.R||App.mode==='garage')return;for(const c of this.R.camps){if(!c.used&&c.rocks.length<5&&!c.pit)continue;const x=X(c.x),y=Y(c.z),k=s*1.15;g.save();g.translate(x,y);g.lineJoin='round';
      g.beginPath();g.moveTo(-8*k,5*k);g.lineTo(0,-9*k);g.lineTo(8*k,5*k);g.closePath();g.fillStyle=c.left>20||c.run?WAX:this.going(c)?'#d8a053':'#6b6255';g.fill();g.lineWidth=2*k;g.strokeStyle='#241d17';g.stroke();g.beginPath();g.moveTo(-2.6*k,5*k);g.lineTo(0,0);g.lineTo(2.6*k,5*k);g.fillStyle='#241d17';g.fill();g.restore()}},
  // the button on the way out: start the drive at your camp instead of the gate
  button(){const go=$('go');if(!go)return;let b=$('campgo');if(!b){b=el('button',{id:'campgo',type:'button',textContent:'Start at camp',hidden:true,on:{click:()=>{const c=this.camped();if(c)App.drive(c.at)}}});go.before(b)}b.hidden=!this.camped()||Trek.going()},
  camped(){if(App.job||!App.map)return null;const r=this.store().maps[App.map+'|'+App.seed];return r?.camps?.filter(c=>c.used).at(-1)||null}
};
