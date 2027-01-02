/* The layout: which screen does what, how you get from one to the next, and the few choices that are still open.
   One screen, one job. Home, then where to, or the garage, or camp. Back is always top left and always goes up one step. */
"use strict";
const Lay={
  /* ---------- the calls still to make. Each one is an attribute on <html>, and layout.css does the rest ---------- */
  PICKS:{garage:['Garage',[['shelf','Along the bottom'],['side','Down the side']],'Where your list of trucks goes. Along the bottom, the one you’re looking at gets the whole screen. Down the side, you see more of them at once.'],
    parts:['Parts',[['rail','Down the left'],['row','Under the choices']],'Where the six part groups go. Down the left, the choices get more height. Under them, the truck gets more width.'],
    gauges:['Gauges',[['quiet','When they matter'],['all','Always']],'The tire and tilt gauges can stay out of the way until you’re leaning or locked.']},
  now:{garage:'shelf',parts:'rail',gauges:'quiet'},
  load(){try{Object.assign(this.now,JSON.parse(localStorage.getItem('line-layout'))||{})}catch{}this.wear()},
  wear(){for(const k in this.now)document.documentElement.dataset[k]=this.now[k]},
  choices(again){return[el('p',{class:'say',textContent:'Flip these and go look. They stay how you leave them.'}),...Object.entries(this.PICKS).map(([k,[n,l,say]])=>el('div',{class:'pick'},el('div',{class:'ln'},el('span',{textContent:n}),el('div',{class:'seg',role:'group','aria-label':n},l.map(([v,t])=>el('button',{type:'button',textContent:t,'aria-pressed':this.now[k]===v,on:{click:()=>{this.now[k]=v;try{localStorage.setItem('line-layout',JSON.stringify(this.now))}catch{}this.wear();if(Bench.on)Bench.render();App.frameRig(true);again()}}})))),el('p',{class:'say',textContent:say})))]},

  /* ---------- big monitors ----------
     The type's sized for a phone in your hand and a laptop on your knees. On anything bigger than a 1080p window, every panel grows with the window (layout.css has the list).
     The 3D picture stays as it is. z is how much, and it's 1 on every phone, tablet and laptop */
  z:1,big(){this.z=Math.round(20*clamp(Math.min(innerWidth/1720,innerHeight/980),1,2))/20;document.documentElement.style.setProperty('--z',this.z)},
  // where something is on the glass. Older Safaris answer in the panel's own units, so find out once which kind this is
  box(q){const r=q.getBoundingClientRect();if(this.z===1)return r;if(this.own==null){const p=el('div',{style:'position:fixed;width:10px;height:10px;zoom:2'});document.body.append(p);this.own=p.getBoundingClientRect().width<15;p.remove()}if(!this.own)return r;const z=this.z;return{left:r.left*z,top:r.top*z,right:r.right*z,bottom:r.bottom*z,width:r.width*z,height:r.height*z}},

  /* ---------- the part of the window the truck gets ---------- */
  rail(){const b=$('bslots');return !inRoom()&&this.now.parts==='rail'&&innerWidth>innerHeight&&b.offsetWidth?this.box(b).right:0},
  free(W,H){const c=document.body.classList,z=this.z,box=q=>this.box(q),top=52*z;
    if(c.contains('trip')){const s=box($('where'));return s.left>40?[0,top,s.left,box($('taking')).top]:[0,top,W,s.top-60*z]}
    if(c.contains('spec')){const q=$('sheet'),up=H>W;/* where it ends up, not where it is on the way */return up?[0,top,W,H-q.offsetHeight*z]:[0,top,W-q.offsetWidth*z,H-14]}
    const s=box($('shelf')),n=box($('nums'));return s.left>W*.4?[n.right*.7,top,s.left,H-12]:[W>H?n.right*.7:0,top,W,W>H?s.top-10:n.top]},

  /* ---------- the way back ----------
     Back's the same button in the same corner of every screen (.bk), and it takes you to the screen you were just on.
     up is where the garage and Where to were opened from, when that wasn't the opening screen */
  up:{garage:'',trip:''},
  signs(){const B=document.body.classList;$('back0').lastElementChild.textContent=B.contains('spec')?'Garage':this.up.garage?'Back':'Home';$('tripback').lastElementChild.textContent=this.up.trip?'Garage':'Home'},
  bk(t,go){const b=el('button',{type:'button',class:'bk',on:{click:go}},document.createElementNS('http://www.w3.org/2000/svg','svg'),el('span',{textContent:t})),s=b.firstChild;s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML='<path d="M14.5 5.5L8 12l6.5 6.5"/>';return b},
  // out of the garage: off the details, back to Where to if that's what sent you here for another truck, or home
  out(){if(document.body.classList.contains('spec'))this.spec(false);else if(this.up.garage){this.up.garage='';this.trip(true)}else App.toTitle()},
  // The garage and Where to are the same place with different panels up, so there's no curtain between them
  toTrip(){if(this.up.garage)this.up.garage='';else this.up.trip='garage';this.trip(true)},
  offTrip(){if(this.up.trip){this.up.trip='';this.trip(false)}else App.toTitle()},
  toRigs(){if(this.up.trip)this.up.trip='';else this.up.garage='trip';this.trip(false)},
  // what's on a page comes up softly when you turn to it
  // a long list of choices starts with the one you've got, so you never have to go looking for it. It's whatever you had when you got to the page, so nothing moves around under your finger
  mine(body,same){if(!same)this.had=new Map();body.querySelectorAll('.cards').forEach(c=>{const on=c.querySelectorAll('[aria-pressed=true]'),k=c.previousElementSibling?.textContent;if(c.children.length<5||c.matches('.dots')||!this.had.has(k)&&on.length!==1)return;if(!this.had.has(k))this.had.set(k,on[0].getAttribute('aria-label'));const b=[...c.children].find(b=>b.getAttribute('aria-label')===this.had.get(k));if(b&&!b.disabled)c.prepend(b)})},
  soft(e){if(e.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)e.animate([{opacity:.25},{opacity:1}],{duration:150,easing:'ease-out'})},

  /* ---------- where to ---------- */
  trip(on){this.signs();document.body.classList.toggle('trip',on);$('trip').hidden=!on;if(on){this.spec(false);this.places()}App.frameRig()},
  // the list gets redrawn whenever the place or the hour changes, so the pictures get put back after it
  later(){cancelAnimationFrame(this.q);this.q=requestAnimationFrame(()=>this.places())},
  // A phone's tiles are short and wide, so those get a view that was taken that way. The same few pictures go back up every time, so nothing blinks when you pick one
  places(){const l=[...$('maps').children],s=Math.min(innerWidth,innerHeight)<520?'s-':'p-',had=this.views??={};$('maps').classList.toggle('slim',s==='s-');Object.keys(MAPS).forEach((k,i)=>{const b=l[i],id=s+k;if(!b||b.querySelector('img,canvas'))return;b.prepend(had[id]??=this.pic([id],c=>{c.width=132;c.height=88;this.scene(c,k);had[id]=c}))});
    $('tripname').textContent=App.map==='yard'?'Test yard':placeName(App.map,App.seed);$('triptag').textContent=MAPS[App.map].tag;if(Shop.o){$('takingn').textContent=Shop.o.name;$('taking').firstElementChild.replaceWith(Photo.of(Shop.build()))}},
  /* pictures, in pics/. They're taken with the opening film's camera (node dev/film/stills.mjs). Try each one in turn, and if none of them can be had, draw something */
  pic(ids,draw){const i=el('img',{class:'pic',alt:'',draggable:false}),next=()=>{const id=ids.shift();if(id)i.src=`pics/${id}.webp`;else{const c=el('canvas',{'aria-hidden':'true'});i.replaceWith(c);draw(c)}};i.onerror=next;next();return i},
  // the picture on a job. The big ones each have their own. Anything else gets a road in the weather you'd have. The common days have three to go around, so the jobs on a board take turns
  shot(j){const[h,w]=j.hour.split('.'),sky={deep:'snow',clear:''}[w]??w,g='g-'+(h==='night'||!sky?{dawn:'morning',dusk:'evening'}[h]||h:sky),own=!j.odd&&!j.survey,T=this.turn??={};if(!own)T[j.id]??=T[g]=((T[g]??-1)+1)%(/morning|midday|overcast/.test(g)?3:1);
    return this.pic([...(own?['j-'+j.id]:T[j.id]?[`${g}-${T[j.id]+1}`]:[]),g],c=>requestAnimationFrame(()=>paintScene(c,j)))},
  // the hour and the weather, each with its little sign
  skies(n,l,now,set){return el('div',{class:'seg',role:'group','aria-label':n},Object.entries(l).sort((a,b)=>(b[0]==='dawn')-(a[0]==='dawn')).map(([k,v])=>el('button',{type:'button','aria-pressed':now===k,on:{click:()=>set(k)}},Hands.svg(k==='clear'?'midday':k),el('span',{textContent:v.name}))))},
  // what stands in for a place's picture, out of the same colors the game lights it with
  scene(c,k){const g=c.getContext('2d'),W=c.width,H=c.height,L=lookOf(k),R=rng(hash(k)+5),sky=g.createLinearGradient(0,0,0,H*.75);sky.addColorStop(0,L.top);sky.addColorStop(.6,L.mid);sky.addColorStop(1,L.glow);g.fillStyle=sky;g.fillRect(0,0,W,H);
    const land={forest:'#4d6148',open:'#5b6b4c',burn:'#4a4038',granite:'#8d9290',idaho:'#6f7f4f',red:'#a9603c',snow:'#dfe5e6',yard:'#98805c'}[k],rough={granite:15,snow:14,red:8,yard:2}[k]||9,ridge=(y,a,col,step)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+step;x+=step)g.lineTo(x,y+(R()-.5)*2*a);g.lineTo(W,H);g.fill()};
    ridge(H*.46,rough,blend(L.hills?.rock||land,L.haze,.45),16);ridge(H*.62,rough*.6,blend(land,L.haze,.25),19);g.fillStyle=land;g.fillRect(0,H*.78,W,H);
    if(k==='red'){g.fillStyle=blend(land,'#6e3423',.5);g.fillRect(W*.16,H*.42,W*.2,H*.38);g.fillRect(W*.66,H*.52,W*.12,H*.28)}
    if(k==='yard'){g.fillStyle=blend(land,'#2a2622',.45);g.beginPath();g.moveTo(W*.2,H*.84);g.lineTo(W*.72,H*.5);g.lineTo(W*.72,H*.84);g.fill()}
    if(!/red|yard/.test(k))for(let i=0;i<{forest:17,open:11,burn:15,granite:5,idaho:8,snow:8}[k];i++){const x=R()*W,h=H*(.2+.24*R()),y=H*(.8+.16*R());g.fillStyle=k==='burn'?'#231f1d':k==='granite'?'#b98f3e':blend('#2c4038',land,.25*R());if(k==='burn')g.fillRect(x,y-h*1.2,2.4,h*1.2);else{g.beginPath();g.moveTo(x-h*.24,y);g.lineTo(x,y-h);g.lineTo(x+h*.24,y);g.fill()}}},

  /* ---------- the garage ---------- */
  spec(on){document.body.classList.toggle('spec',on);this.signs();App.frameRig(true);if(on)Photo.soon(420)},
  nums(){const S=Shop.S,o=Shop.o,h=Shop.hurt(),raw=!!o.todo;$('depart').lastElementChild.textContent=!raw?'Drive':Bare.left(o).join()==='name'?'Name it':'Keep building';$('tobuild').hidden=raw;$('nums').replaceChildren(...(raw?[[n0(Bare.sofar(o)),'Pounds so far'],Bare.tally(o)]:[[n0(S.crawl)+':1','Crawl ratio'],[n1(Math.min(S.clear,S.clearRear))+' in',underOf(o)],[n0(o.weight),'Pounds'],[n0(built(o.engine).hp),'Horsepower']]).map(([b,s])=>el('div',{},el('b',{class:'num',textContent:b}),el('span',{textContent:s}))));$('details').classList.toggle('hurt',!!h);$('details').lastElementChild.textContent=h?'Damaged':'Details'},

  /* ---------- changing a truck ----------
     Twelve pages in seven groups. The ones that come in twos share a group, with a switch between them */
  GROUPS:[['frame','Frame',['frame'],'<path d="M3 8h18M3 16h18M6 8v8M12 8v8M18 8v8"/>'],['tires','Tires',['tires','stance'],'<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3.4"/><path d="M12 3.6v2M12 18.4v2M3.6 12h2M18.4 12h2"/>'],['axles','Axles',['axle-f','axle-r'],'<path d="M5 7v10M19 7v10M5 12h14"/><circle cx="12" cy="12" r="2.8"/>'],['susp','Springs',['susp-f','susp-r'],'<path d="M8 4h8M8 20h8M8.5 6.5l7 2.6-7 2.7 7 2.7-7 2.7"/>'],['power','Power',['engine','gears'],'<path d="M5 9.5h3l2-2.5h5v2.5h2.5v2.5H20v5h-2.500v1.500H9l-2-2.500H5zM12 7V4.500M9.500 4.500h5"/>'],['steer','Steering',['control'],'<circle cx="12" cy="12" r="8.400"/><circle cx="12" cy="12" r="2"/><path d="M3.800 11h6.400M13.800 11h6.400M12 14v6.400"/>'],['looks','Outside',['bolts','body'],'<path d="M3 16.500v-4.500l3-1 2.500-4h7l3 4 2.500 1v4.500z"/><path d="M6 11h12.500"/>']],
  SHORT:{frame:'Frame',tires:'Tires',stance:'Stance','axle-f':'Front','axle-r':'Rear','susp-f':'Front','susp-r':'Rear',engine:'Motor',gears:'Gearing',bolts:'Bolt-ons',body:'Paint and body'},
  parts(s){const o=Shop.o,G=groupsOf(o),raw=!!o.todo,mark=l=>raw&&l.some(k=>k==='frame'||k in Bare.STEPS)?{'data-need':l.some(k=>Bare.needs(o,k))?'y':'n'}:{};$('bslots').style.setProperty('--n',G.length);$('bslots').replaceChildren(...G.map(([id,n,l,d])=>{const v=document.createElementNS('http://www.w3.org/2000/svg','svg'),on=!!s&&l.includes(s.id);v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.innerHTML=d;return el('button',{type:'button','aria-pressed':on,...mark(l),on:{click:()=>Bench.pick(on?null:raw&&l.find(k=>Bare.needs(o,k))||l.find(k=>k===this.last?.[id])||l[0])}},v,el('span',{textContent:n}))}));
    const g=s&&G.find(g=>g[2].includes(s.id)),two=$('bpair');two.hidden=!g||g[2].length<2||!!Bench.draw;if(g)(this.last??={})[g[0]]=s.id;if(!two.hidden)two.replaceChildren(...g[2].map(id=>el('button',{type:'button',textContent:this.SHORT[id],'aria-pressed':id===s.id,...mark([id]),on:{click:()=>id!==s.id&&Bench.pick(id)}})))},
  back(t){$('bdone').lastElementChild.textContent=t||(Bench.slot?Shop.o.todo?'The list':'Truck':Career.on?'Camp':'Garage')},
  // up one step: out of the motor, off the part, then out of the shop
  step(){if(!inRoom()&&Bench.slot)Bench.pick(null);else Bench.close()},

  /* ---------- a job: what it is, what you're driving, what's in it ---------- */
  steps(part,go){return el('div',{class:'seg steps',role:'group','aria-label':'Getting ready'},[['about','The job'],['rig','The truck'],['load','The load']].map(([k,t])=>el('button',{type:'button',textContent:t,'aria-pressed':k===part,on:{click:()=>k!==part&&go(k)}})))},

  /* ---------- pause ---------- */
  // the ways out have to be on the screen without scrolling. When there's a lot wrong with the truck, they go up above the weather
  tight(){const b=$('pside');b.classList.remove('crowd');const l=b.querySelector('.pg');b.classList.toggle('crowd',l.getBoundingClientRect().bottom>b.getBoundingClientRect().bottom+1)},
  // a long name next to a long price gets a row to itself under the buttons
  title(){const t=$('btop'),over=e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+9;t.classList.remove('low');if(over($('btitle'))||over($('bsub'))){t.classList.add('low');t.style.setProperty('--past',Math.max(0,this.rail()/this.z-parseFloat(getComputedStyle(t).paddingLeft)+8)+'px')}},
  paused(J){$('elsewhere').hidden=!!J||!!Career.trying;const box=$('pcond');box.hidden=!!J;if(J)return;const[h,w]=App.hour().split('.'),to=f=>k=>{App.setHour(f(k));App.draw(.001);this.paused()};box.replaceChildren(...(Trek.going()?[]:[this.skies('Hour',MOODS,h,to(k=>k+'.'+w))]),this.skies('Weather',SKIES,w,to(k=>h+'.'+k)))},

  /* ---------- settings, one subject at a time ---------- */
  tab:'Sound',SIGNS:{Sound:'horn',Graphics:'eye',Controls:'wheel',Progress:'steps',Layout:'panes',Account:'who'},
  settings(S,shut){const names=Object.keys(S);if(!S[this.tab])this.tab=names[0];const at=$('gfxbox').querySelector('.sbody')?.scrollTop,same=this.shown===this.tab;this.shown=this.tab;$('gfxback').onclick=shut;
    $('gfxbox').replaceChildren(el('nav',{class:'snav','aria-label':'Settings'},names.map(n=>el('button',{type:'button','aria-pressed':n===this.tab,on:{click:()=>{this.tab=n;App.settings(true)}}},Hands.svg(this.SIGNS[n]),n)),el('button',{type:'button',class:'out_',on:{click:e=>Book.open(null,e.currentTarget)}},Hands.svg('book'),'Manual')),el('div',{class:'sbody'},S[this.tab]().filter(Boolean)));const b=$('gfxbox').querySelector('.sbody');if(same)b.scrollTop=at;else this.soft(b)},

  /* ---------- gauges that wait until they're needed ---------- */
  // One bump isn't leaning. It has to add up to Dash.WAIT seconds before they come out, and then they stay 4 seconds past the last of it.
  // A locker, or enough angle to turn the gauge amber, brings them out right now
  watch(){const H=Hands,s=H.sim,D=H.D,t=performance.now(),dt=Math.min(.6,(t-(this.at||t))/1e3);this.at=t;if(!s||!D||App.mode!=='drive')return;if(this.on?.deref()!==s){/* only to tell when it's a new truck, same as the dash does */this.on=new WeakRef(s);this.sum=0;this.t=-1e9}
    const p=D.pitch||0,r=D.roll||0,lean=Math.abs(p)>9||Math.abs(r)>7,now=s.axles.some(a=>a.locked)||Dash.steeps(p,r,Shop.S.back,Shop.S.tip).some(l=>l>0);
    this.sum=clamp((this.sum||0)+(lean?dt:-dt),0,Dash.WAIT);const out=t-this.t<4000;if(now||lean&&(out||this.sum>=Dash.WAIT))this.t=t;document.body.classList.toggle('lean',t-this.t<4000)},

  wire(){App.onmode=(was=>m=>{was?.(m);if(m!=='garage'||document.body.classList.contains('trip')){document.body.classList.remove('trip');$('trip').hidden=true}if(m!=='garage'){document.body.classList.remove('spec');this.up.garage=this.up.trip='';this.signs()}})(App.onmode);
    $('details').onclick=()=>this.spec(true);$('back0').onclick=()=>this.out();$('depart').onclick=()=>Shop.o.todo?Shop.onward():this.toTrip();$('tripset').onclick=e=>App.settings(true,e.currentTarget);$('tripback').onclick=()=>this.offTrip();$('taking').onclick=()=>this.toRigs();setInterval(()=>this.watch(),300)}
};
Lay.load();Lay.big();addEventListener('resize',()=>Lay.big());addEventListener('DOMContentLoaded',()=>Lay.wire());
