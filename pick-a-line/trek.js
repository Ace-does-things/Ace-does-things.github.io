/* Trek: a camping trip across Open country. You pick somewhere a day or more away, the day goes by while you drive, it gets dark, and you need a fire to sleep by.
   The clock's in here, and so is the light that goes with it. The fire's still camp.js. Where you're parked is Roam's to remember; this keeps the rest:
   {word, to:{I,J,kind,name,x,z,r,sure}, from:[x,z], nights, T hours since midnight of the first day, sky, warm 0 to 100, slept, fires, cab, cold, miles, here, over} */
"use strict";
const Trek={
  s:null,read_:false,trail:null,L:null,asleep:null,plan:null,nights:1,open:false,t:{},
  // game seconds to a real one: driving, and on your feet. Ten in the morning to dark is about twenty minutes at the wheel
  PACE:30,WALK:10,SLEEP:2400,
  word:w=>String(w??App.seed).trim().toLowerCase(),
  get on(){const s=this.state();return!!s&&App.map==='open'&&!App.job&&!Career.trying&&s.word===this.word()},
  // on, and not finished or called off
  going(){return this.on&&!this.s.over},
  state(){if(!this.read_){this.read_=true;this.s=this.fit(Store.local('trek'))}return this.s},
  fit(s){const n=Number.isFinite,t=s?.to;return s&&typeof s==='object'&&typeof s.word==='string'&&n(s.T)&&s.T>=0&&s.T<2400&&t&&n(t.x)&&n(t.z)?{nights:1,warm:100,slept:0,fires:0,cab:0,cold:0,miles:0,from:[t.x,t.z],...s,sky:SKIES[s.sky]?s.sky:'clear',said:s.said&&typeof s.said==='object'?s.said:{},to:{r:12,...t,name:String(t.name||'Camp').slice(0,60)}}:null},
  save(){const s=this.s;this.t.save=0;Store.local('trek',s&&!s.over?s:null)},
  forget(){this.trail=this.L=this.wood_=null},
  drop(){this.s=null;this.rouse();if(App.trail)App.trail.L.mood='';this.save()},
  get h(){return this.s.T%24},get day(){return Math.floor(this.s.T/24)+1},
  mood(){return Camp.hourName(this.h)+'.'+this.s.sky},
  // the weather's yours to change on a trip. The hour isn't
  set(mood){this.s.sky=conds(mood)[1];return this.mood()},

  /* ---------- the light ---------- */
  KEYS:[[-3,'night'],[4.9,'night'],[6.1,'dawn'],[8.3,'morning'],[12,'midday'],[15,'midday'],[18,'evening'],[19.5,'dusk'],[21,'night'],[29,'night']],
  // how much you'd want your lights on
  dark(h=this.h){return h<12?1-smooth(5.4,6.7,h):smooth(18.9,20.3,h)},
  late(h=this.h){return h>=19||h<5},
  // where the sun is, or the moon. The one hands over to the other when there's next to no light from either
  UP:5.4,DOWN:20.4,
  sun(h=this.h){if(h>=this.UP&&h<this.DOWN)return[Math.max(3,50*Math.sin(PI*clamp((h-6.1)/13.7,0,1))),60+160*(h-6.1)/13.7];const k=((h-this.DOWN+24)%24)/(this.UP+24-this.DOWN);return[20+24*Math.sin(PI*k),110+130*k]},
  // clear mornings there's fog in the bottoms when you get up, and it burns off by noon. How much of it, 0 to 1, goes by the day and by where you woke up (Sunup.mist)
  misty(h=this.h){const s=this.s;/* up above the clouds it's the clouds you came for */if(Billow.k>.3)return 0;if(s.sky!=='clear'||h<=4.9||h>=12||!App.world)return 0;const k=s.word+s.to.x+'|'+this.day;if(this.fogs?.k!==k){const p=App.sim?.ch.x||[s.to.x,0,s.to.z];this.fogs={k,a:Sunup.mist(App.world,p[0],p[2],h2(this.day,s.word.length*7+s.to.x*.01|0,91))}}return this.fogs.a},
  look(h=this.h){const f=this.misty(h),K=this.KEYS;let i=0;while(i<K.length-2&&K[i+1][0]<=h)i++;const[a,A]=K[i],[b,B]=K[i+1],t=smooth(0,1,(h-a)/(b-a)),sky=k=>f&&/dawn|morning/.test(k)?Sunup.foggy('open',k,f):lookOf('open',k+'.'+this.s.sky),P=sky(A),Q=sky(B);
    for(const k of['sun','over','under','top','mid','haze','glow','cl','cd'])P[k]=blend(P[k],Q[k],t);for(const k of['key','fill','ev','dens','fall','cover'])P[k]=lerp(P[k],Q[k],t);
    P.key*=smooth(.05,.8,Math.abs(h-this.UP))*smooth(.05,.8,Math.abs(h-this.DOWN));return P},
  // the whole picture, set to what time it is. turn: move the shadows too
  put(turn){const T=App.trail,L=T.L,N=this.look(),D=T.sky.children[0]?.material.uniforms,wet=AIR[80],white=AIR[81],dens=AIR[3],hc=(u,h)=>u.value.set(...hexy(h));
    for(const k of['haze','glow','under','mid','top','over','sun','cl','cd','key','ev','fill','fall','cover','dens'])L[k]=N[k];if(turn)[L.el,L.az]=this.sun();T.breathe();AIR[80]=wet;AIR[81]=white;if(App.haze)AIR[3]=dens;
    if(D){hc(D.top,L.top);hc(D.mid,L.mid);hc(D.cl,L.cl);hc(D.cd,L.cd);hc(D.sc,L.sun);D.cover.value=L.cover;D.ks.value=L.key/4}
    const O=T.light,{sun,hemi}=O;sun.color.set(L.sun);sun.intensity=L.key;hemi.color.set(L.over);hemi.groundColor.set(L.under);hemi.intensity=L.fill;T.dull();
    if(turn){O.z.copy(SUN);O.x.set(0,1,0).cross(O.z).normalize();O.y.copy(O.z).cross(O.x);O.A=1e9;SHADE.stale=2}
    L.sky=this.misty()?'mist':this.s.sky;const m=this.mood();if(m!==L.mood){L.mood=m;L.hour=Camp.hourName(this.h)}},
  // shiny things reflect a small picture of the sky, and that gets painted again every half hour or so
  shine(){const r=App.skyAt(App.trail.L);App.trail.scene.environment=r.texture;this.env?.dispose();this.env=r;this.t.env=this.s.T},
  light(dt){const T=App.trail,t=this.t,z=!!this.asleep||Camp.rate>200;
    if(T!==this.trail||T.L!==this.L){this.trail=T;this.L=T.L;t.put=t.turn=0;this.put(true);this.shine();T.baked=null}
    t.put=(t.put||0)+dt;t.turn=(t.turn||0)+dt;if(t.put>=(z?.05:.4)){const turn=t.turn>=(z?.05:1.6);t.put=0;if(turn)t.turn=0;this.put(turn);if(Math.abs(this.s.T-t.env)>.5)this.shine()}
    // the hills' own shade is slow to work out, so it follows a couple of degrees behind
    if(!T.shading){const b=T.baked,L=T.L;if(!b)T.baked=[L.el,L.az];else if(Math.abs(L.el-b[0])+Math.abs(L.az-b[1])*Math.cos(L.el*DEG)>2.2)T.shading=T.turned([L.el,L.az])}
    if((t.lamp=(t.lamp||0)-dt)<=0){t.lamp=.15;/* nobody leaves their headlights on at camp */const camp=this.asleep||Foot.on&&Camp.warm();this.off__=clamp((this.off__||0)+(camp?.12:-.25),0,1);/* unless you've said what you want */const d=this.dark();App.lamps(App.lights.run==='on'?1:d*(1-this.off__),0,d)}},

  /* ---------- the clock ---------- */
  time(secs){const s=this.s,z=this.asleep,h0=this.h,T0=s.T,k=z||Camp.sit?1:s.over?0:Foot.on?this.WALK:this.PACE,dh=secs*k/3600;s.T+=dh;Camp.hours=this.h;if(s.over){if(Camp.sit&&h0<6&&this.h>=6)Camp.up('Morning.');return}
    const past=h=>Math.floor((T0-h)/24)<Math.floor((s.T-h)/24);
    this.warm(dh);
    if(z){const c=z.c;if(c&&Camp.low(c.H)){const l=Camp.R.stacks.find(q=>q.items.length&&Math.hypot(q.x-c.x,q.z-c.z)<3);if(l)Camp.fromStack(c)}
      if(past(z.till))this.wake(true);else if(c&&s.warm<=0){s.warm=22;s.cold++;this.wake(false,'The fire went out and you woke up cold. Get it going again, or sleep in the truck.')}return}
    if(!s.here){if(past(18))App.toast('About two hours of light left. Start looking for somewhere to camp.','',7);if(past(19.4))App.toast('The sun’s going down. Pick a spot and get wood while you can still see it.','',7)}
    if(past(20.7))App.toast(Camp.warm()?'It’s dark. Stack more wood by the fire before you sleep.':'It’s dark. You need a fire to sleep by. Or sleep in the truck, from the pause menu.','',8);
    if(past(6)){if(Camp.sit)Camp.up();App.toast(`Day ${this.day}. You were up all night.`,'',5)}},
  // how cold it is does the rest. A fire warms you up and so does the truck
  warm(dh){const s=this.s,F=Foot,k=this.asleep?.loft?0:clamp((14-Camp.temp())/9,0,2.2),x=F.on?F.p:null,by=x&&Camp.R?.camps.some(c=>Camp.going(c)&&Math.hypot(c.x-x[0],c.z-x[2])<4.5);
    const was=s.warm;s.warm=clamp(was+dh*(!x?this.asleep?0:40:by?70:k>0?-(this.asleep?20:14)*k:12),0,100);
    if(x&&!this.asleep)for(const[v,t]of[[35,'You’re getting cold. Get by the fire, or in the truck.'],[4,'You’re freezing. Get by the fire, or in the truck.']])if(was>v&&s.warm<=v)App.toast(t,'hot',5)},
  feels(){const w=this.s.warm;return w>65?'Warm':w>35?'Chilly':w>10?'Cold':'Freezing'},

  /* ---------- sleeping ---------- */
  sleep(c,loft){if(this.asleep||!this.going())return;const s=this.s;if(c){Camp.down(c);if(!Camp.sit)return}else if(Foot.on&&!loft)return;/* up at the lookout above the clouds you're always up in time for the sunrise (lookout.js) */this.asleep={c:c||null,loft,till:c||loft||Peak.here()?6:9,from:s.T,cold:s.cold};
    if(!this.zz){const t=el('b',{class:'num'}),p=el('span'),b=el('button',{type:'button',id:'zzup',textContent:'Get up',on:{click:()=>this.wake(false)}}),box=el('div',{id:'zz',hidden:true},t,p,b);for(const n of['pointerdown','touchstart'])box.addEventListener(n,e=>e.stopPropagation(),{passive:true});$('hud').append(box);this.zz={box,t,p}}
    this.zz.p.textContent=c?'Asleep by the fire':loft?'Asleep in the lookout':'Asleep in the truck';this.zz.t.textContent=Camp.clock(this.h);this.zz.box.hidden=false;$('hud').classList.add('asleep');$('toast').replaceChildren();Hands.release()},
  // awake, as far as the screen goes. You can leave in the middle of the night too, from the pause menu
  rouse(){this.asleep=null;if(this.zz)this.zz.box.hidden=true;$('hud').classList.remove('asleep')},
  wake(slept,say){const z=this.asleep,s=this.s;if(!z)return;this.rouse();if(Camp.sit)Camp.up();Object.assign(this.t,{put:9,turn:9});
    if(slept){const top=Peak.here();s.slept++;if(z.c)s.fires++;else if(z.loft)s.loft=(s.loft||0)+1;else s.cab++;s.warm=z.c||z.loft?Math.max(s.warm,60):55;const n=this.near();
      // the sun comes up over the clouds every single time. It gets a minute to itself before anything goes on top of it
      if(top){s.sky='clear';this.put(true);Peak.rise()}if(n){if(top){this.t.hold=14;s.here=1;this.save()}else this.finish();return}if(top){App.toast(`Day ${this.day}. Up with the sun, above the clouds. ${this.far()} to ${s.to.name}.`,'good',8);return}App.toast(z.c?`Day ${this.day}. You slept warm and you’re up with the sun. ${this.far()} to ${s.to.name}.`:`Day ${this.day}. You were cold and slept badly, and half the morning’s gone. ${this.far()} to ${s.to.name}.`,z.c?'good':'',8)}
    else if(say)App.toast(say,'hot',8);this.save()},
  // how many hours of fire there is, with what's stacked beside it. It burns a copy down a couple of minutes at a time, one go a frame, and starts over when something changes
  lasts(c){let q=this.wood_;const now=performance.now(),st=Camp.R.stacks.find(q=>q.items.length&&Math.hypot(q.x-c.x,q.z-c.z)<3),n=c.H.P.length*100+(st?.items.length||0);
    if(!q||q.c!==c||q.n!==n||!q.run&&now-q.t>2e4){const{ev,...rest}=c.H,H=structuredClone(rest);H.ev=[];q=this.wood_={c,n,t:now,h:q?.c===c?q.h:null,run:this.burn(H,Camp.air(c,true),st?structuredClone(st.items):[])}}
    if(q.run){const r=q.run.next();if(r.done){q.h=r.value;q.run=null;q.t=now}}return q.h},
  *burn(H,E,l){let h=0;while(h<11&&(Camp.going({H})||l.length)){while(l.length&&Camp.low(H)&&H.P.length<40){const p=l.pop();Ember.add(H,{k:p.k,d:p.d,L:p.L,m:p.m,m0:p.m0||p.m,w:p.w,wet:p.wet||0,a:0,e:0,q:0,j:0,s:p.s})}Ember.rest(H,150,E);H.ev=[];h+=1/24;yield}return h},
  // for the card by the fire, once it's getting on for night
  fuel(c){if(!this.going()||!this.late()&&this.h<18)return'';const h=this.lasts(c);if(h==null)return'';const left=(30-this.h)%24;return h>=left-.4?', enough to last till morning':h>=1.5?`, about ${Math.round(h)} hours of wood`:h>=.8?', about an hour of wood':', under an hour of wood'},

  /* ---------- every frame of it ---------- */
  frame(dt){if(!this.on)return;const s=this.s,S=App.sim,x=S.ch.x,t=this.t;this.light(dt);if(s.over)return;
    if(this.asleep){this.zz.t.textContent=Camp.clock(this.h);if(!this.asleep.c&&!this.asleep.loft&&(App.ctl.throttle>.15||Math.hypot(S.ch.v[0],S.ch.v[2])>1.5))this.wake(false)}
    if(!App.goal||App.goal.x!==s.to.x||App.goal.z!==s.to.z)App.goal={x:s.to.x,z:s.to.z};
    if(!s.to.sure&&(t.look=(t.look||0)-dt)<=0){t.look=1;this.find()}
    const d=App.D.dist;if(t.d!=null&&d>t.d)s.miles+=(d-t.d)/1609.34;t.d=d;
    // you're there once you've stopped there
    if(!this.asleep&&this.near()&&Math.hypot(S.ch.v[0],S.ch.v[2])<.6){if(this.t.hold>0)this.t.hold-=dt;else if(s.slept||s.T>=29.5)this.finish();else if(!s.here){s.here=1;Sound.bell('flag');App.toast(this.h<19.4&&s.T<24?`${s.to.name}, and it’s still light. Make camp here tonight.`:`${s.to.name}. You made it. Get a fire going.`,'good',7);this.save()}}
    if((t.save=(t.save||0)+dt)>5)this.save()},
  near(){const t=this.s.to,x=Foot.on?Foot.p:App.sim.ch.x;return Math.hypot(t.x-x[0],t.z-x[2])<(this.s.here?70:t.r+14)},
  miles(x=App.sim?.ch.x){const t=this.s.to;return x?Math.hypot(t.x-x[0],t.z-x[2])/1609.34:0},
  far(){const m=this.miles();return m<.19?Math.max(10,Math.round(m*528)*10)+' ft':n1(m)+' mi'},
  /* What was picked was off the big map. Once the sheet it's on is built, it's known for sure where that is, or that it isn't there after all */
  find(){const s=this.s,t=s.to,w=App.world,q=w.sheets?.get(aKey(t.I,t.J));if(!q)return;const L=q.spots||[],from=p=>Math.hypot(p.x-t.x,p.z-t.z),good=L.filter(p=>p.kind!=='landing');
    const p=good.find(p=>(p.what||p.kind)===t.kind)||good.sort((a,b)=>from(a)-from(b))[0]||L.sort((a,b)=>from(a)-from(b))[0],same=p&&(p.what||p.kind)===t.kind;t.sure=1;
    if(p)Object.assign(t,{x:p.x,z:p.z,r:p.r||12});else{const r=q.roads[0],o=r&&q.on_(r,r.len/2);if(o)Object.assign(t,{x:o.x,z:o.z,r:16})}
    if(!same){const was=t.name;t.name=p?.name||q.name;App.toast(`There’s no ${was.replace(/^The /,'')} out here anymore. ${t.name} is close by, so head there.`,'',7)}this.save()},
  finish(){const s=this.s,n=s.slept,one=(k,t)=>k&&k===n?n>1?`Every night ${t}`:`Slept ${t}`:k?`${plural(k,'night')} ${t}`:'';s.over=1;App.goal=null;this.save();if(n)Feats.win('slept');Sound.bell('summit');$('toast').replaceChildren();$('donet').textContent=`Made it to ${s.to.name}`;$('donev').textContent=`Day ${this.day}, ${Camp.clock(this.h)}`;
    $('dones').textContent=[`${n?plural(n,'night')+' out':'Up all night'}, ${n1(s.miles)} miles driven`,one(s.fires,'by the fire'),one(s.cab,'in the truck'),one(s.loft,'in the lookout'),s.cold?`Woke up cold ${s.cold>1?s.cold+' times':'once'}`:''].filter(Boolean).join('. ')+'.';$('donebox').hidden=false;$('keep').focus({preventScroll:true})},
  off(){this.rouse();this.s.over=1;App.goal=null;this.save()},

  /* ---------- what it says ---------- */
  title(){return`Day ${this.day}, ${Camp.clock(this.h)}`},
  left(){const h=this.h,d=20.3-h;return this.late()||d<.3?'dark':d<1?'dark within the hour':`dark in ${plural(Math.round(d),'hour')}`},
  info(){const s=this.s,t=Foot.on&&(this.late()||s.warm<65)?this.feels().toLowerCase():this.left();/* the tag over it says how far. With that turned off, this does */return(Hands.touch?Camp.clock(this.h)+', ':'')+(s.here?`at ${s.to.name}, `:Way.on?'':`${s.to.name} ${this.far()}, `)+t},
  // in the pause menu, where a job's sheet would be
  sheet(){const s=this.s,go=App.sim&&!Foot.on&&Math.hypot(App.sim.ch.v[0],App.sim.ch.v[2])<.8,off=el('button',{type:'button',id:'trekoff',textContent:'Call off the trip',on:{click:()=>{if(off.dataset.sure){this.off();App.pause(false);App.toast('Trip’s off. Stay as long as you like.','',4)}else{off.dataset.sure=1;off.textContent='Yes, call it off'}}}});
    return[el('p',{id:'treksay',textContent:`${this.title()}. ${s.here?`You’re at ${s.to.name}`:`${this.far()} to ${s.to.name}`}${this.late()?'':`, and it’s ${this.left()}`}. ${this.feels()}.`}),el('div',{class:'pg'},...(this.late()?[el('button',{type:'button',id:'treksleep',disabled:!go,textContent:'Sleep in the truck',on:{click:()=>{App.pause(false);this.sleep()}}})]:[]),off)]},

  /* ---------- picking where ---------- */
  LIKE:{lookout:1,spring:.95,cabin:.9,plane:.85,station:.8,mine:.75,wagon:.7,bus:.7,windmill:.6,corral:.55,tank:.5,pumpkin:.45,grader:.4,town:.5},
  FAR:[0,5,9,13],WAY:['north','northeast','east','southeast','south','southwest','west','northwest'],
  way(dx,dz){return this.WAY[Math.round(Math.atan2(-dx,dz)/(PI/4)+8)%8]},
  // where you'd set out from: wherever the truck was left, or the start of this world
  start(word){const a=Roam.home!==word&&Folio.of(word).at;if(a&&Number.isFinite(a.x+a.z))return[a.x,a.z];const m=this.firsts??=new Map();if(!m.has(word)){const g=Wilds.prototype.begin.call({atlas:this.atlas(word)})?.g;m.set(word,g?[g.x+g.ux*330,g.z+g.uz*330]:[0,0])}return m.get(word)},
  atlas(word){if(this.at_?.word!==word)this.at_=new Atlas(word);return this.at_},
  /* Three places about that far off, each a different way. It asks the big map, the same one the sheets get built from, so nothing has to be built to pick */
  picks(word,nights){const[x,z]=this.start(word),key=[word,nights,Math.round(x/200),Math.round(z/200)].join();if(this.plan?.key===key)return this.plan.l;const A=this.atlas(word),R=this.FAR[nights]*1609.34,o=new Float32Array(6),all=[],r=Math.ceil((R+2400)/ASPAN),[ci,cj]=A.sheetOf(x,z);
    // a couple of dozen sheets from all around is plenty to choose from
    const ring=[];for(let J=cj-r;J<=cj+r;J++)for(let I=ci-r;I<=ci+r;I++)if(Math.abs(Math.hypot(I*ASPAN-x,J*ASPAN-z)-R)<1500)ring.push([aHash(I,J,A.s+98),I,J]);ring.sort((a,b)=>a[0]-b[0]);
    for(const[,I,J]of ring.slice(0,22)){const cx=I*ASPAN,cz=J*ASPAN,m=[0,0,0,0,0,0];let wet=0;for(const[a,b]of[[0,0],[-600,-600],[600,-600],[-600,600],[600,600]]){const y=A.coarse(cx+a,cz+b,2);if(A.wet)wet++;A.kinds(cx+a,cz+b,y,o);for(let k=0;k<6;k++)m[k]+=o[k]/5}if(wet>2)continue;
      for(const p of A.places(I,J,m)){const[px,pz]=p.at||[cx,cz];all.push({I,J,kind:p.kind,name:p.kind==='lookout'?A.pick(ANAMES,I,J,70)+' Lookout':A.placeName(p.kind,I,J),x:px,z:pz,r:12,v:(this.LIKE[p.kind]||.4)+.5*aHash(I,J,A.s+97)-Math.abs(Math.hypot(px-x,pz-z)-R)/6e3})}}
    all.sort((a,b)=>b.v-a.v);const l=[];for(const gap of[1.4,.7,0])for(const p of all){if(l.length>2)break;const a=Math.atan2(p.x-x,p.z-z);if(!l.includes(p)&&l.every(q=>q.name!==p.name&&q.kind!==p.kind&&Math.abs(Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a)))>=gap)){p.a=a;l.push(p)}}
    // the lookout above the clouds is always the first one on the list, whatever the nights say
    const C=Peak.of(word,A,()=>{this.plan=null;if(this.open&&!this.on)this.box()});if(C&&Math.hypot(C.x-x,C.z-z)>600){const i=l.findIndex(p=>p.I===C.I&&p.J===C.J);if(i>=0)l.splice(i,1);else if(l.length>2)l.pop();l.unshift({I:C.I,J:C.J,kind:'lookout',name:Peak.name(C,A),x:C.x,z:C.z,r:12,top:1})}
    const pin=Folio.of(word).pin;if(pin&&Number.isFinite(pin.x+pin.z)&&Math.hypot(pin.x-x,pin.z-z)>3e3)l.push({kind:'pin',name:'Your pin',x:pin.x,z:pin.z,r:14,sure:1});
    for(const p of l)p.say=`${n1(Math.hypot(p.x-x,p.z-z)/1609.34)} miles ${this.way(p.x-x,p.z-z)}${p.top?', above the clouds':''}`;this.plan={key,l};this.pick=Math.min(this.pick||0,Math.max(0,l.length-1));return l},
  // on Where to, under the places. Shut, it's one button. Open, how many nights and where
  box(){const B=$('trekbox');if(!B)return;const s=this.state(),on=this.going(),kids=[];
    // it's always up there, whatever place is picked, so nobody has to know it's in open country to find it
    if(App.map!=='open'){this.open=false;const back=s&&!s.over;B.replaceChildren(el('button',{type:'button',id:'trekopen','aria-pressed':false,on:{click:()=>{App.setMap('open',back?s.word:undefined);if(!back){this.open=true;this.box()}$('wmid').scrollTop=0;$('trekopen')?.focus({preventScroll:true})}}},el('b',{textContent:back?`Camping trip, day ${this.day}`:'Camping trip'}),el('small',{textContent:back?`You’re on one in “${s.word}”. Go back to it`:'Drive out into open country, build a fire, sleep by it'})));return}
    if(on){this.open=false;const at=Folio.of(s.word).at;kids.push(el('div',{class:'trekon'},el('b',{textContent:`Camping trip, day ${this.day}`}),el('span',{textContent:`${Camp.clock(this.h)}, ${n1(this.miles(at&&[at.x,0,at.z]))} miles to ${s.to.name}. Drive picks it back up.`})),el('button',{type:'button',id:'trekend',textContent:'Call it off',on:{click:()=>{this.drop();App.setMap(App.map)}}}))}
    else{const w=this.word(),other=s&&!s.over&&s.word!==w?` You’re on one in “${s.word}” already, and this would replace it.`:'';kids.push(el('button',{type:'button',id:'trekopen','aria-pressed':this.open,on:{click:()=>{this.open=!this.open;this.box();if(this.open)$('wmid').scrollTop=0}}},el('b',{textContent:'Camping trip'}),el('small',{textContent:this.open?'Drive heads out at 10 in the morning.'+other:'Drive out, build a fire, sleep by it'})));
      if(this.open){const l=this.picks(w,this.nights),name=n=>plural(n,'night'),out=el('output',{textContent:name(this.nights)}),r=el('input',{id:'treknights',type:'range',min:1,max:3,step:1,value:this.nights,on:{input:e=>{const n=+e.target.value;if(n===this.nights)return;this.nights=n;out.textContent=name(n);paint();list()},change:()=>list()}}),paint=()=>r.style.setProperty('--v',(this.nights-1)*50+'%'),P=el('div',{id:'trekto',role:'group','aria-label':'Where to camp'}),
        list=()=>{const l=this.picks(w,this.nights);P.replaceChildren(...l.map((p,i)=>el('button',{type:'button',id:'trekto'+i,'aria-pressed':i===(this.pick||0),on:{click:()=>{this.pick=i;list();$('trekto'+i).focus({preventScroll:true})}}},el('b',{textContent:p.name}),el('small',{textContent:p.say}))))};paint();list();kids.push(el('div',{class:'f'},el('label',{for:'treknights',textContent:'How long'}),out,r),P)}}
    B.replaceChildren(...kids)},
  // Drive got pressed. If a trip was picked, this is when it starts
  head(){const s=this.state();if(s?.over)this.s=null;if(this.open&&App.map==='open'&&!App.job&&!Career.trying){const w=this.word(),p=this.picks(w,this.nights)[this.pick||0];if(p){const{v,a,say,top,...to}=p;this.s=this.fit({word:w,to,from:this.start(w),nights:this.nights,T:10,sky:conds(App.hour())[1]});this.save();this.new_=true}this.open=false}this.trail=null;this.rouse();this.t={}},
  // the truck's on the ground
  off_(){if(!this.going())return false;const s=this.s;App.goal={x:s.to.x,z:s.to.z};if(!this.new_){App.toast(`Day ${this.day}, ${Camp.clock(this.h)}. ${this.far()} to ${s.to.name}.`,'',5);return true}this.new_=false;App.toast(`${s.to.name} is ${this.far()} ${this.way(s.to.x-App.sim.ch.x[0],s.to.z-App.sim.ch.x[2])}. It gets dark a little after 8, and you’ll need a fire by then.`,'',8);return true},
  wire(){addEventListener('pagehide',()=>this.s&&this.save());document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.s)this.save()});const map=App.setMap,trip=Lay.trip,up=Camp.up;App.setMap=(m,w)=>{const r=map(m,w);this.box();return r};Lay.trip=function(on){trip.call(this,on);if(on)Trek.box()};
    // getting up is waking up
    Camp.up=function(why){up.call(this,why);if(Trek.asleep&&Trek.asleep.c)Trek.wake(false)}}
};
