/* A controller. Xbox, PlayStation, Switch, or the kind that clips onto a phone. Until one's plugged in and somebody presses something on it, none of this does anything.
   Driving, it's your hands and feet: this says how far down the triggers are and which way the stick's pushed, and controls.js decides what that means, same as for a thumb or a key.
   In a menu, the d-pad or the left stick moves a ring from one thing to the next, A presses it and B goes back. It works out what's next to what from where things are on the screen,
   so a new screen or a new button works without anybody telling it.
   While you're driving, the row along the bottom shows which button does what. Anything without a button of its own is one press down on the d-pad.
   Touch the screen or a key and it all goes back to how it was. */
"use strict";
/* What browsers call each button, by number:
   0 A  1 B  2 X  3 Y  4 LB  5 RB  6 LT  7 RT  8 View  9 Menu  10 left stick  11 right stick  12 up  13 down  14 left  15 right */
const Pad={on:false,seen:false,kind:'xb',at:-1,was:[],going:0,t:0,idle:0,go:0,stop:0,x:0,y:0,rx:0,ry:0,ramp:[0,0],rep:null,rest:0,layer:'',kept:new Map(),row:false,sel:null,reel:null,slid:null,zoomed:false,told:false,opt:{flip:false,steer:1},

  NAMES:{xb:['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS'],ps:['Cross','Circle','Square','Triangle','L1','R1','L2','R2','Create','Options','L3','R3'],ni:['B','A','Y','X','L','R','ZL','ZR','Minus','Plus','LS','RS'],ph:['OK','Back','X','Y','Prev','Next','LT','RT','Map','Menu','LS','RS']},
  SHAPE:{0:'<path d="M6 6l12 12M18 6L6 18"/>',1:'<circle cx="12" cy="12" r="7"/>',2:'<path d="M5.500 5.500h13v13h-13z"/>',3:'<path d="M12 4.500l8 14H4z"/>'},
  // the d-pad, with the end you'd press filled in
  CROSS:{12:'M9 3h6v6H9z',13:'M9 15h6v6H9z',14:'M3 9h6v6H3z',15:'M15 9h6v6h-6z'},
  name(i){return i>11?'D-pad '+['up','down','left','right'][i-12]:this.NAMES[this.kind][i]},
  sign(i){const k=el('kbd',{class:'gl','aria-label':this.name(i)}),svg=h=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML=h;return s};
    if(i>11)k.append(svg(`<path opacity=".5" d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/><path d="${this.CROSS[i]}" fill="currentColor"/>`));else if(this.kind==='ps'&&i<4)k.append(svg(this.SHAPE[i]));else k.textContent={Minus:'−',Plus:'+'}[this.name(i)]||this.name(i);if(i<4)k.classList.add('rnd');return k},
  // whichever words fit how you're playing right now
  how(touch,keys,pad){return this.on?pad:Hands.touch?touch:keys},

  /* ---------- finding it ---------- */
  all(){let l=[];try{l=[...navigator.getGamepads()].filter(q=>q&&q.connected&&q.buttons.length)}catch{}/* a phone, while there's a menu up (phone.js) */if(Phone.gp)l.push(Phone.gp);return l},
  val(p,i){const b=p.buttons[i];return b?b.value||(b.pressed?1:0):0},
  // some computers list things that aren't really controllers. The one somebody's pressing is the one
  find(){const l=this.all();if(l.length<2)return l[0];const b=l.find(p=>p.index!==this.at&&p.buttons.some(b=>b.pressed));if(b)this.at=b.index;return l.find(p=>p.index===this.at)||l[0]},
  brand(p){return p===Phone.gp?'ph':/dual ?(shock|sense)|playstation|054c|ps[345]\b/i.test(p.id)?'ps':/switch|joy-?con|057e|nintendo/i.test(p.id)?'ni':'xb'},
  // a stick never quite comes back to the middle, and a trigger can rest a hair down
  stick(x=0,y=0){const l=Math.hypot(x,y);if(l<.14)return[0,0];const m=Math.min(1,(l-.14)/.82)/l;return[x*m,y*m]},
  sense(p){const t=i=>{const v=this.val(p,i);return v<.06?0:Math.min(1,(v-.06)/.9)};this.go=t(7);this.stop=t(6);[this.x,this.y]=this.stick(p.axes[0],p.axes[1]);[this.rx,this.ry]=this.stick(p.axes[2],p.axes[3]);this.lx=p.axes[0]||0},
  still(){this.go=this.stop=this.x=this.y=this.rx=this.ry=this.lx=0;this.ramp=[0,0]},

  wire(){try{Object.assign(this.opt,JSON.parse(localStorage.getItem('line-pad'))||{})}catch{}this.opt.steer=clamp(+this.opt.steer||1,.5,1.5);ICON.pad='<path d="M7.500 6.500h9a5 5 0 0 1 4.900 4l1.100 5.300a2.400 2.400 0 0 1-4.200 2L16 15.500H8l-2.300 2.300a2.400 2.400 0 0 1-4.200-2l1.100-5.300a5 5 0 0 1 4.900-4z"/><path d="M8.500 9v4M6.500 11h4M15.500 9.500h.1M17.500 12.300h.1"/>';PAGESIGN.pad='pad';
    addEventListener('gamepadconnected',()=>this.start());setInterval(()=>{if(!this.going&&!document.hidden&&this.all().length)this.start()},1500);
    // a thumb on the glass or a real key, and it's that you're playing with. A press this file made up doesn't count
    addEventListener('pointerdown',e=>{if(e.isTrusted)this.leave()},true);addEventListener('keydown',e=>{if(e.isTrusted&&!e.metaKey&&!e.ctrlKey)this.leave()},true)},
  start(){if(this.going)return;this.t=performance.now();this.was=[];this.going=requestAnimationFrame(t=>this.loop(t))},
  // the first press. The thumb controls get out of the way, and the buttons say what's on the controller
  wake(p){this.on=this.seen=true;this.kind=this.brand(p);const B=document.body;B.classList.add('padin');for(const i of[0,1,2,4,5])B.style.setProperty('--b'+i,JSON.stringify(this.kind==='ps'&&i<4?'✕○□△'[i]:this.name(i)));Hands.use(false);this.drawn='';this.mark();App.awake?.(true);
    if(matchMedia('(pointer:coarse)').matches&&document.fullscreenElement)App.tip('If the triggers don’t work, leave full screen. That’s an iPhone and iPad bug.')},
  leave(){if(!this.on)return;this.on=false;this.still();this.stop_();document.body.classList.remove('padin');this.sel?.classList.remove('sel');this.sel=null;for(const{b,o}of Hands.btns){const k=b.querySelector('kbd');if(k)k.replaceWith(el('kbd',{textContent:o.key}));delete b.dataset.b}const U=Foot.ui;if(U){U.go.querySelector('kbd')?.replaceWith(el('kbd',{textContent:'E'}));U.back.querySelector('kbd')?.replaceWith(el('kbd',{textContent:'H'}))}},
  // whatever it was holding down, it isn't any more
  stop_(){if(this.reel){Hands.reelUp(this.reel);this.reel=null}if(this.push_){this.push_=null;Foot.let()}this.tapUp();this.more(false);this.settle()},
  // it ran out of battery, or walked off. Nobody's driving, so stop the clock
  gone(){cancelAnimationFrame(this.going);this.going=0;if(!this.on)return;const drove=App.mode==='drive';this.leave();if(document.hidden)return;if(matchMedia('(pointer:coarse)').matches)Hands.use(true);if(drove)App.pause(true);App.tip('Lost the controller. Press something on it to pick back up.')},

  /* ---------- every frame ---------- */
  loop(t){this.going=requestAnimationFrame(t=>this.loop(t));const dt=clamp((t-this.t)/1e3,0,.1),p=this.find();this.t=t;if(!p){this.gone();return}
    this.sense(p);const down=[],up=[];for(let i=0;i<16;i++){const d=this.val(p,i)>.5;if(d&&!this.was[i])down.push(i);else if(!d&&this.was[i])up.push(i);this.was[i]=d}
    const push=Math.max(Math.hypot(this.x,this.y),Math.hypot(this.rx,this.ry),this.go,this.stop);if(down.length||push>.45){this.idle=0;if(!this.on)this.wake(p)}else this.idle+=dt;if(!this.on){this.still();return}
    if(this.idle>180&&App.mode!=='drive')App.awake?.(false);
    if(!App.ready||document.body.classList.contains('loading'))return;
    if(App.mode==='title'&&$('title').classList.contains('wait')&&!Intro.on){if(down.length)this.begin();return}
    if((this.rest-=dt)<0||down.length){this.rest=.12;this.L=this.root();this.mark()}
    const L=this.L;if(!L&&App.mode==='drive'){this.drive(dt,down,up);return}if(this.reel||this.push_)this.stop_();if(!L)return;
    if(L.id==='chart')this.map(dt,down);else this.menu(L,dt,down)},
  // the picture's up and it's waiting for anybody to do anything. Phones only let a real touch turn the sound on
  begin(){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Gamepad',code:'Gamepad'}));setTimeout(()=>{if(this.told||!Sound.ac||Sound.ac.state==='running')return;this.told=true;App.tip(matchMedia('(pointer:coarse)').matches?'Tap the screen once to turn the sound on. After that you can put it down.':'Click once to turn the sound on.')},900)},

  /* ---------- driving ---------- */
  // what controls.js asks for before it works out the pedals
  feet(dt){const p=this.on&&this.find();if(!p)return null;this.sense(p);let{go,stop}=this;
    // Switch triggers are only ever up or down, so holding one longer asks for more, same as a key
    if(this.kind==='ni'){const r=this.ramp;go=r[0]=go?Math.min(Math.max(r[0],.3)+dt*.45,1):0;stop=r[1]=stop?Math.min(Math.max(r[1],.45)+dt*1.4,1):0}
    const a=Math.abs(this.lx);return{go,stop,st:a<.1?0:-Math.sign(this.lx)*Math.min(1,(a-.1)/.86),hold:this.val(p,1)>.5&&!this.panel()}},
  /* the front tires, for a thumb on a stick. A stick goes from one side to the other in a tenth of a second and has an inch to do it in, so it can't be the steering wheel.
     All the way over is as hard as the truck can turn at this speed: every bit of lock at a crawl, and faster than that, about where the front tires would start to plow or the truck would start to tip. Then the whole stick's good for something at any speed.
     st: how far over, -1 to 1. v: how fast, m/s. Hands back how far to turn them, and in c.quick how much faster than your own arms */
  helm(st,v,sim,c){const P=sim.P,max=P.steerMax,s=Math.abs(v),k=this.opt.steer,fast=clamp((s-3)/12,0,1),n=Math.sign(st)*Math.pow(Math.abs(st),lerp(1.2,1.5,fast)/Math.sqrt(k));let lim=clamp(1.12-s*.05,.24,1);
    if(!P.skid&&!P.lanes&&!P.joint){let L=1;for(const a of P.axles)if(a.steer)L=Math.max(L,Math.abs(a.z-P.pivot));const g=Math.min(6.2,GRAV*.72*P.axles[0].track/2/P.hs);lim=Math.atan(L*g/Math.max(s*s,.1))+lerp(.15,.07,fast)*g/6.2;
      // the back's coming around: enough to point the tires where it's really going, however fast that is
      if(v>3&&st){const ch=sim.ch,R=ch.R,V=ch.v,side=Math.atan2(V[0]*R[0]+V[1]*R[3]+V[2]*R[6],v);if(side*st>0)lim+=Math.max(0,Math.abs(side)-.05)}
      lim=Math.min(1,lim/max)}
    const to=n*lim,at=sim.steer/max;c.quick=Math.sqrt(k)*((to-at)*at<0?lerp(2.1,1.5,fast):lerp(1.7,1,fast));return to},
  /* does the gas come from a real trigger? A thumb on the glass starts partway down, so the pedal does all its creeping there. A trigger starts at nothing, and with the same rule its first third did nothing and its middle was everything.
     So aim() in controls.js spreads it out, up to 60, which is about what these can do. Less in low, because that's what low's for. The last bit's still all the way down */
  pulls(){return this.on&&this.kind!=='ni'&&this.kind!=='ph'},
  // the buttons there are right now, and what they're on. A does whatever's most pressing, so only one of those can have it
  WHERE:[['H',3],['F',2],['V',4],['G',5],['Q',4],['E',5],['L',10],['T',12],['1',14],['2',15]],
  what(){const m=new Map(),l=Hands.btns.filter(q=>q.b.parentElement?.id==='tools'&&!q.b.hidden),at=k=>l.find(q=>q.o.key===k);for(const k of['X','Enter','J','N','B'])if(at(k)){m.set(0,at(k));break}for(const[k,i]of this.WHERE)if(at(k)&&!m.has(i))m.set(i,at(k));return m},
  // put the signs on
  mark(){if(!this.on)return;if(App.mode==='pause'&&!$('keys').querySelector('.gl'))this.list_();if(App.mode!=='drive')return;if(App.walking)this.chip();const m=this.what(),key=this.kind+[...m].map(([i,q])=>i+q.o.key).join()+Hands.btns.length+!!Foot.ui;if(key===this.drawn&&$('tools').querySelector('.dn'))return;this.drawn=key;const at=new Map([...m].map(([i,q])=>[q,i]));
    for(const q of Hands.btns){const k=q.b.querySelector('kbd');if(!k)continue;const i=at.get(q);k.hidden=i==null;if(i==null)delete q.b.dataset.b;else{q.b.dataset.b=i;k.replaceWith(this.sign(i))}}
    const T=$('tools');T.querySelector('.dn')?.remove();T.append(el('span',{class:'dn'},this.sign(13),'More'));const U=Foot.ui;if(U){U.go.querySelector('kbd')?.replaceWith(this.sign(0));U.back.querySelector('kbd')?.replaceWith(this.sign(3))}},
  more(on){if(on===this.row)return;this.row=on;$('tools').classList.toggle('more',on);if(!on&&$('tools').contains(document.activeElement))document.activeElement.blur()},
  // something open on top of the drive that has buttons in it. The sticks and triggers still drive, the d-pad's for this
  panel(){for(const id of['tray','out','donebox'])if(this.up_($(id)))return $(id);return this.row?$('tools'):null},
  drive(dt,down,up){const A=App.act,C=App.C,F=App.walking,P=this.panel();
    if(!F&&(this.rx||this.ry)){const s=v=>v*Math.pow(Math.abs(v),.5),y=s(this.ry)*(this.opt.flip?-1:1);C.idle=0;if(this.was[11]){this.zoomed=true;C.zoom=clamp(C.zoom*Math.exp(s(this.ry)*dt*1.6),.42,3.2)}else{C.yaw-=s(this.rx)*dt*2.6;const seat=C.mode===1||App.flight;C.pitch=clamp(C.pitch+y*dt*1.7,seat?-1.2:-.12,1.4)}}
    for(const i of up){if(i===11&&!F){if(!this.zoomed)A.view();this.zoomed=false}if(i===0&&this.push_){this.push_=null;Foot.let()}if((i===4||i===5)&&this.reel){Hands.reelUp(this.reel);this.reel=null}if(i===2)this.tapUp()}
    for(const i of down){if(App.mode!=='drive')return;if(i===9){A.menu();this.mark();return}if(i===8){Chart.show('drive');return}
      if(P&&(i===0||i===1||i>11))continue;if(F){this.afoot(i);continue}
      if(i===13){this.more(true);this.focus(this.items(this.panel())[0]);continue}
      const q=this.what().get(i);if(i===10){if(!q&&!App.flight)A.ahead();continue}if(!q)continue;const o=q.o;Hands.tick();if(o.latch){this.reel=o.latch;Hands.reelDown(o.latch)}else o.tap()}
    if(App.mode!=='drive')return;if(P){this.hold_(dt,down,false,d=>this.step(P,d));if(!this.panel())return;const e=this.home(P);
      if(down.includes(0)&&e){this.press(e);if(this.row&&P.id==='tools')this.more(false)}else if(down.includes(1)){if(P.id==='tools')this.more(false);else(P.id==='donebox'?$('keep'):P.querySelector('.ln.top button'))?.click();document.activeElement?.blur()}
      else if(this.row&&P.id==='tools'&&!e)this.more(false)}
    else if(F)this.hold_(dt,down,false,d=>this.pick(d))},

  /* ---------- on foot ---------- */
  // foot.js asks for the sticks itself. A's the big button, and the small ones that come with a saw or a fire take turns having X
  afoot(i){if(i===13&&!this.small().length){this.more(true);this.focus(this.items(this.panel())[0])}else if(i===0){this.push_=true;Foot.press()}else if(i===3){Hands.tick();Foot.in_()}else if(i===1){const b=$('fs-away');if(b&&this.up_(b))this.poke(b,'pointerdown');else if(Camp.sit)Camp.up()}else if(i===2){const e=this.chip();if(e&&e.type!=='range'){this.held_=e;this.poke(e,'pointerdown')}}},
  small(){return['fsaw','fchips','csit'].flatMap(id=>this.up_($(id))?this.items($(id)):[])},
  // the one with the ring on it, or the same one again if they've been redrawn
  chip(){const l=this.small();let e=l.includes(this.sel)?this.sel:l.find(q=>this.sel&&q.id&&q.id===this.sel.id)||l.find(q=>q.type!=='range')||l[0]||null;if(e!==this.sel){this.sel?.classList.remove('sel');this.sel=e}e?.classList.add('sel');return e},
  pick(d){const e=this.chip();if(!e)return;if(e.type==='range'&&(d==='left'||d==='right')){this.nudge(e,d==='right'?1:-1);return}const n=this.near(e,d,this.small());if(!n)return;e.classList.remove('sel');this.sel=n;n.classList.add('sel');Sound.tap('tick')},
  poke(e,type){e.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:0,pointerId:77,pointerType:'mouse'}))},
  tapUp(){const e=this.held_;this.held_=null;if(e)this.poke(e,'pointerup')},

  /* ---------- the map ---------- */
  map(dt,down){const c=Chart;$('padx')||$('chart').append(el('b',{id:'padx','aria-hidden':'true'}));const X=$('padx');X.style.left=$('chartc').offsetLeft+c.w/2+'px';X.style.top=$('chartc').offsetTop+c.h/2+'px';
    if(this.saidmap!==c.from+c.open+c.pen){this.saidmap=c.from+c.open+c.pen;c.say()}
    if(this.x||this.y){c.x-=this.x*dt*560/c.k;c.z-=this.y*dt*560/c.k;c.hold();c.paint()}const z=this.go-this.stop;if(z)c.zoom(Math.exp(z*dt*1.7));
    // with the pencil out, A holds it to the paper
    if(c.pen&&this.was[0]){const[x,y]=[c.x,c.z].map(Math.round);if(!this.line){this.line=[x,y];c.wax.push(this.line)}else{const l=this.line;if(Math.hypot(x-l[l.length-2],y-l[l.length-1])>Math.max(1,3/c.k)&&l.length<1200)l.push(x,y)}c.paint()}else if(this.line){if(this.line.length<4)c.wax.pop();else{c.dirty();Sound.tap('tick')}this.line=null;c.say();c.paint()}
    if(down.includes(1)||down.includes(8)||down.includes(9)){c.shut();return}if(down.includes(0)&&!c.pen)c.tap(c.w/2,c.h/2);
    const l=this.items($('chart')).filter(e=>e.id!=='chartc');let e=l.includes(document.activeElement)?document.activeElement:l.find(q=>q.id===this.mapat)||l.find(q=>q.id==='chartme')||l[0];if(e&&e!==document.activeElement)e.focus({preventScroll:true});this.mapat=e?.id;
    this.hold_(dt,down,false,d=>{const n=e&&this.near(e,d,l);if(n){n.focus({preventScroll:true});this.mapat=n.id;Sound.tap('tick')}});if(down.includes(2)&&e){this.press(e);this.saidmap=''}},

  /* ---------- menus ----------
     Which screen's on top, what B does there, what LB and RB flip through, and where the ring starts. Top one first */
  LAYERS:[{id:'veil',q:'body>.veil:not([id]):not([hidden])',back:e=>e.querySelector('.cta')},{id:'hail',back:'#hail .flat',first:'#hail .cta'},{id:'feats',back:'.bk'},{id:'lab',back:()=>Lab.show(false),tabs:'.labtabs button'},{id:'book',back:()=>Book.at?Book.index():Book.shut(),flip:d=>Book.at&&Book.step(d),first:'.toc button,.words button'},{id:'gfx',back:()=>App.settings(false),tabs:'.snav button[aria-pressed]',first:'.snav [aria-pressed=true]'},
    {id:'film'},{id:'chart'},{id:'talk'},{id:'says',back:'#sayclose',first:'.ideas button'},{id:'maker',back:'#closemaker',first:'#scratch'},{id:'bill'},{id:'brief',back:'.bk',tabs:'.steps button',first:'.foot .cta'},{id:'snap',back:()=>Snap.back(),first:()=>$(Snap.url?'snapsave':Snap.busy?'snapquit':'snapgo'),snap:1},{id:'pause',back:'#resume',first:'#resume'},
    {id:'build',back:'#bdone',tabs:'#bslots button',first:()=>Pad.picked(),turn:1},{id:'camp',back:'#cback',tabs:'#ctabs button',first:'#cbody button'},{id:'trip',back:'#tripback',tabs:'#maps button',first:'#go',turn:1},
    {id:'garage',back:'#back0',tabs:()=>document.body.classList.contains('spec')?'.tabs button':'#rigs .rig',first:()=>document.body.classList.contains('spec')?'.tabs [aria-selected=true]':'#depart',turn:1},{id:'title',first:'#tmenu button'}],
  up_(e){return!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'},
  root(){for(const L of this.LAYERS){const e=L.q?document.querySelector(L.q):$(L.id);if(this.up_(e)){L.e=e;return L}}return null},
  can(e){return!e.disabled&&e.matches('button,input:not([type=hidden]),select,summary,textarea,canvas[tabindex="0"]')&&this.up_(e)},
  items(e){return e?[...e.querySelectorAll('button,input,select,summary,textarea,canvas[tabindex="0"]')].filter(q=>this.can(q)):[]},
  menu(L,dt,down){const f=v=>typeof v==='function'?v(L.e):v,go=v=>{const e=typeof v==='string'?L.e.querySelector(v):v;if(e?.click)e.click()};
    if(L.id==='film'){if(down.some(i=>i<4||i>7&&i<10))if(L.e.classList.contains('ask'))$('filmx').click();else this.poke(L.e,'pointerdown');return}
    if(L.id==='talk'){if(down.includes(0))L.e.click();else if(down.includes(1)||down.includes(9))$('talkx').click();return}
    const e=this.home(L.e,L);
    // the right stick walks around the truck, or slides the page. The triggers come in closer and back off
    if(L.turn&&(this.rx||this.ry||this.go||this.stop)){const G=App.G;G.idle=0;if(App.aim&&(this.rx||this.ry))App.aim.go=false;G.yaw-=this.rx*dt*2.4;G.pitch=clamp(G.pitch+this.ry*dt*1.3*(this.opt.flip?-1:1),.01,1.2);G.zoom=clamp(G.zoom*Math.exp((this.stop-this.go)*dt*1.4),.45,2.2)}
    else if(L.snap)Snap.pad(this.rx,this.ry,this.go-this.stop,dt);else if(this.ry&&!L.turn){const s=this.slider(e,L.e);if(s)s.scrollTop+=this.ry*dt*1100}
    this.hold_(dt,down,true,d=>this.step(L.e,d,L));
    for(const i of down){if(i===0&&e){this.press(e);return}if(i===1){Sound.tap('back');go(f(L.back));return}
      if(i===4||i===5){const d=i===5?1:-1;if(L.flip){L.flip(d);return}const l=[...L.e.querySelectorAll(f(L.tabs)||'none')].filter(q=>this.up_(q)),n=l.findIndex(q=>q.getAttribute('aria-pressed')==='true'||q.getAttribute('aria-selected')==='true'),t=l[n<0?(d>0?0:l.length-1):n+d];if(t){const on=l.includes(e);t.click();/* if the ring was on the tabs it goes along. In the builder it goes to what's picked on the new page */if(L.id==='build'&&!on)this.focus(this.picked(),true);else if(on)this.focus([...L.e.querySelectorAll(f(L.tabs))].filter(q=>this.up_(q))[n<0?0:n+d],true)}return}
      if(i===9){if(L.id==='gfx')App.settings(false);else if(L.id==='pause')App.pause(false);else go('.setb:not([id^=book]):not(#fullb)');return}}},
  // where the ring is. If the screen was redrawn under it, the same button again, or whatever's closest to where that was
  // a bench is laid over the build screen, so it's a place of its own
  place(R,L){return(L?.id||R.id)+(L?.id==='build'&&document.body.classList.contains('atbench')?' bench':'')},
  home(R,L){const a=document.activeElement,id=this.place(R,L);if(a&&a!==R&&R.contains(a)&&this.can(a)){this.layer=id;this.note(id,a);return a}const l=this.items(R);if(!l.length)return null;const m=this.kept.get(id),same=this.layer===id;let e=null;
    if(m){const far=q=>{const r=q.getBoundingClientRect();return Math.hypot(r.x+r.width/2-m.x,r.y+r.height/2-m.y)},n=l.filter(q=>q.tagName===m.tag&&this.word(q)===m.word).sort((a,b)=>far(a)-far(b)),c=same&&!n[0]?l.filter(q=>this.shows(q)).sort((a,b)=>far(a)-far(b))[0]:null;/* a whole new page isn't the same place any more */e=n[0]||(c&&far(c)<90?c:null)}
    if(!e){const f=typeof L?.first==='function'?L.first():L?.first;e=typeof f==='string'?l.find(q=>q.matches(f)):f;e=e||l.find(q=>q.matches('.cta')&&this.shows(q))||l.find(q=>this.shows(q))||l[0]}this.layer=id;this.focus(e,true);return e},
  word(e){return e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,40)},
  note(id,e){const r=e.getBoundingClientRect();this.kept.set(id,{tag:e.tagName,word:this.word(e),x:r.x+r.width/2,y:r.y+r.height/2})},
  focus(e,quiet){if(!e)return;e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'});if(!quiet)Sound.tap('tick')},
  // in the builder: whatever's already chosen on this page, or the first thing on it, or the list down the side
  picked(){const l=this.items($('bbody'));return l.find(q=>q.getAttribute('aria-pressed')==='true'&&q.closest('.cards'))||l.find(q=>q.closest('.cards'))||l[0]||this.items($('bslots'))[0]},
  // what it slides inside of, if it's inside something that slides
  slider(e,R){const ok=q=>q.scrollHeight>q.clientHeight+8&&/auto|scroll/.test(getComputedStyle(q).overflowY);for(let q=e?.parentElement;q&&q!==document.body;q=q.parentElement)if(ok(q))return q;return[R,...R.querySelectorAll('div,section,aside,nav')].filter(ok).sort((a,b)=>b.clientHeight*b.clientWidth-a.clientHeight*a.clientWidth)[0]||null},
  // the part of it that isn't slid out of sight, or nothing
  clip(e){let{left:l,top:t,right:r,bottom:b}=e.getBoundingClientRect();for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement){const s=getComputedStyle(q);if(s.overflowX==='visible'&&s.overflowY==='visible')continue;const c=q.getBoundingClientRect();l=Math.max(l,c.left);t=Math.max(t,c.top);r=Math.min(r,c.right);b=Math.min(b,c.bottom)}return r-l>4&&b-t>4?{left:l,top:t,right:r,bottom:b}:null},
  shows(e){const c=this.clip(e);return!!c&&c.right>0&&c.bottom>0&&c.left<innerWidth&&c.top<innerHeight},
  /* the next thing over that way. Straight across beats closer but off to the side. Things that slide along with this one count even while they're out of sight,
     because going to one brings it into view. Anything else has to be where you can see it */
  near(e,dir,l){const box=q=>{let a=q.parentElement;for(;a&&a!==document.body;a=a.parentElement){const s=getComputedStyle(a);if((a.scrollHeight>a.clientHeight+2&&/auto|scroll/.test(s.overflowY))||(a.scrollWidth>a.clientWidth+2&&/auto|scroll/.test(s.overflowX)))return a}return null},mine=box(e),f=e.getBoundingClientRect(),v=dir==='up'||dir==='down',s=dir==='down'||dir==='right'?1:-1;
    let best=null,low=1e9,over=null,far=1e9;for(const q of l){if(q===e||e.contains(q)||q.contains(e))continue;const own=box(q)===mine,r=own?q.getBoundingClientRect():this.clip(q);if(!r)continue;
      const[a0,a1,b0,b1,p0,p1,q0,q1]=v?[f.top,f.bottom,r.top,r.bottom,f.left,f.right,r.left,r.right]:[f.left,f.right,r.left,r.right,f.top,f.bottom,r.top,r.bottom],on=s*((b0+b1)/2-(a0+a1)/2),gap=s>0?b0-a1:a0-b1,side=Math.max(0,q0-p1,p0-q1),mid=Math.abs((q0+q1)/2-(p0+p1)/2);
      if(on<3||gap<-.5*Math.min(a1-a0,b1-b0))continue;if(!v&&side>4){/* nothing's straight across, so the closest thing that's all the way over that side, like from a list to the cards beside it */const n=gap+side*1.2;if(gap>=0&&!own&&n<far){far=n;over=q}continue}const n=Math.max(0,gap)+side*2.2+mid*.25+(own||!mine?0:40);if(n<low){low=n;best=q}}return best||over},
  step(R,d,L){const e=this.home(R,L);if(!e)return;const flat=d==='left'||d==='right';if(flat&&e.type==='range'){this.nudge(e,d==='right'?1:-1);return}if(flat&&e.tagName==='SELECT'){this.turn(e,d==='right'?1:-1);return}
    if(R.id==='tools'){const l=this.items(R),n=l[(l.indexOf(e)+(d==='right'||d==='down'?1:-1)+l.length)%l.length];this.focus(n);return}
    const n=this.near(e,d,this.items(R));if(n){this.settle();this.focus(n);this.note(this.place(R,L),n)}else if(!flat){const s=this.slider(e,R);if(s)s.scrollTop+=d==='down'?110:-110}},
  // hold a direction and it keeps going
  hold_(dt,down,stick,f){const D=['up','down','left','right'],a=Math.abs(this.x),b=Math.abs(this.y),s=stick&&Math.max(a,b)>.55?(b>a?(this.y>0?1:0):this.x>0?3:2):-1,k=[12,13,14,15].findIndex(i=>this.was[i]),n=k>=0?k:s;
    if(n<0){if(this.rep)this.settle();this.rep=null;return}if(this.rep?.n!==n){this.rep={n,t:.36,c:0};f(D[n]);return}if((this.rep.t-=dt)<0){this.rep.t=.085;this.rep.c++;f(D[n])}},
  // a slider: one notch at a time, then faster the longer you lean on it. It's told you let go when you do
  nudge(e,d){const s=+e.step||1,w=e.max-e.min,k=(this.rep?.c||0)>6?w/22:w/90,by=Math.max(s,Math.round(k/s)*s),v=clamp(+(+e.value+d*by).toFixed(6),+e.min,+e.max);if(v===+e.value)return;e.value=v;this.slid=e;e.dispatchEvent(new Event('input',{bubbles:true}))},
  settle(){const e=this.slid;this.slid=null;if(e?.isConnected)e.dispatchEvent(new Event('change',{bubbles:true}))},
  turn(e,d){const n=e.options.length;if(n<2)return;e.selectedIndex=(e.selectedIndex+d+n)%n;Sound.tap('tick');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},
  press(e){this.settle();if(e.tagName==='SELECT'){this.turn(e,1);return}if(e.type==='range')return;if(e.matches('textarea,input[type=text]')){App.tip('That one takes a keyboard.');return}e.click()},

  /* ---------- what it says about itself ---------- */
  list(){const i=(...l)=>l;return[[[7],'Gas'],[[6],'Brake. Press it again once you’ve stopped to back up'],['Left stick','Steer'],['Right stick','Look around. Click it to change the view, or hold it in and push to zoom'],[[0],'Whatever needs doing: fix it, hook up, flip it back'],[[1],'Brake and hold'],[[3],'Get out, get back in'],[[2],'Winch on or off'],[[4,5],'Let out and reel in. Tap to keep going. They shift if you’re doing the shifting'],[[12],'High or low range'],[[14,15],'Rear and front lockers'],[[13],'Everything else'],['Left stick click',App.sim?.P.cutting?'Cutting brake':'Face ahead'],[[8],'Map'],[[9],'Pause']]},
  list_(){$('keys').classList.remove('two');$('keys').replaceChildren(...this.list().flatMap(([k,t])=>[el('dt',{},...(typeof k==='string'?[k]:k.map(i=>this.sign(i)))),el('dd',{textContent:t})]))},
  tips(){const n=i=>this.name(i);return[[0,`${n(7)} is gas, ${n(6)} is brake, and the left stick steers.`],[9,`Once you stop it stays put. Let go of ${n(6)} and press it again to back up.`],[20,'No path. Read the rock and pick your own line up.'],[32,'The buttons you can use are along the bottom. D-pad down has the rest.'],[46,`Stuck? ${n(2)} hooks the winch. Tap ${n(5)} and it keeps pulling.`],[60,`${n(8)} opens the map. ${n(9)} pauses, and lists every button.`]]},
  prefs(again){if(!this.seen)return[];const save=()=>{try{localStorage.setItem('line-pad',JSON.stringify(this.opt))}catch{}},pc=()=>Math.round(this.opt.steer*100),b=el('b',{textContent:pc()}),r=el('input',{type:'range',id:'padsteer',min:50,max:150,step:5,value:pc(),'aria-label':'Stick steering, gentle to quick'});r.oninput=()=>{this.opt.steer=r.value/100;b.textContent=r.value;save()};
    return[el('div',{class:'ln vol'},el('span',{textContent:'Stick steering'}),r,b),el('div',{class:'ln'},el('span',{textContent:'Right stick up'}),el('div',{class:'seg',role:'group','aria-label':'Right stick up'},[[false,'Looks up'],[true,'Looks down']].map(([v,t])=>el('button',{type:'button',textContent:t,'aria-pressed':this.opt.flip===v,on:{click:()=>{this.opt.flip=v;save();again()}}}))))]}
};
addEventListener('DOMContentLoaded',()=>Pad.wire());
