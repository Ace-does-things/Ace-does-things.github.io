/* Driving with a friend: the panel you start it from, their name over their truck, what their motor sounds like from here, and getting back to each other. mates.js has the trucks themselves and everything that gets sent.
   One of you starts it and gets a code. The other types it in, or taps a link with it on the end. Whoever started it picks the place, the weather, and whether you can hit each other.
   Nothing in here runs until somebody asks for it. */
"use strict";
const Buddy={box:null,code:'',tag:null,
  get can(){return SITE&&!!window.RTCPeerConnection&&!!window.WebSocket},
  get url(){return location.href.split(/[?#]/)[0]+'#with='+Mates.code},

  /* ---------- where you start it from ---------- */
  // a row on Where to, and a button on the pause screen. What they say depends on what's going on
  word(){const M=Mates,m=M.friend();return m?['With '+this.who(m),'They’re out there with you']:M.p?['With a friend','Connected']:M.role?['With a friend',M.at||'Looking']:['Drive with a friend','Send them a code and go wheeling together']},
  who:m=>m?.who||'your friend',
  signs(){const[a,b]=this.word(),B=$('matebox'),P=$('mateb');if(B){B.hidden=!this.can;B.firstElementChild.replaceChildren(el('b',{textContent:a}),el('small',{textContent:b}))}if(P){P.hidden=!this.can||!Mates.free();P.textContent=a}this.draw()},

  /* ---------- the panel ---------- */
  show(code=''){if(this.box)return;this.code=code;const from=document.activeElement,shut=()=>{this.box?.remove();this.box=null;clearInterval(this.t);from?.focus?.()};this.shut=shut;
    this.box=el('div',{class:'veil phone buddy',style:'z-index:9',on:{click:e=>{if(e.target===this.box)shut()},keydown:e=>{if(e.key==='Escape'){e.stopPropagation();shut()}}}},el('section',{class:'panel',role:'dialog','aria-labelledby':'buddyh'},el('h2',{id:'buddyh',textContent:'Drive with a friend'}),el('div',{class:'phb'}),el('div',{class:'row',style:'justify-content:flex-end'},el('button',{type:'button',class:'bstop',textContent:'Stop',on:{click:()=>{Mates.quit();this.signs()}}}),el('button',{type:'button',class:'bdone',textContent:'Done',on:{click:shut}}))));
    document.body.append(this.box);this.was='';this.draw();this.t=setInterval(()=>this.draw(),1000);(this.box.querySelector('.cta')||this.box.querySelector('.bdone')).focus()},
  // only made again when something's different, so it never takes the box you're typing in away from you
  draw(){const B=this.box;if(!B)return;const M=Mates,m=M.friend(),g=M.p?.lag(),k=JSON.stringify([M.role,M.code,M.at,!!M.p,m?.who,m?.name,M.crash,App.mode,g&&Math.round(g.mid/10)]);if(k===this.was)return;this.was=k;
    const b=B.querySelector('.phb'),say=(t,o)=>el('p',{class:'say',textContent:t,...o}),btn=(t,f,c='')=>el('button',{type:'button',class:c,textContent:t,on:{click:f}}),out=App.mode==='drive'||App.mode==='pause';B.querySelector('.bstop').hidden=!M.role;
    if(!M.role){const i=el('input',{type:'text',id:'buddyin',value:this.code,autocomplete:'off',autocapitalize:'characters',autocorrect:'off',spellcheck:false,maxLength:12,placeholder:'Their code','aria-label':'Their code'}),go=()=>{const r=M.free()?M.join(i.value):'Finish the job or the trip you’re on first.';if(r)this.no(r);else this.signs()};i.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();if(e.key==='Enter')go()};
      const row=el('div',{class:'row labpw'},i,btn('Join',go,this.code?'cta':'')),start=btn('Start one, and get a code',()=>{if(!M.free())return this.no('Finish the job or the trip you’re on first.');M.host();this.signs()},this.code?'':'cta');
      b.replaceChildren(...(this.code?[el('p',{textContent:'Somebody wants to go wheeling with you. You’ll end up right next to them.'}),row]:[start,say('Or if they started one, type in the code they gave you.'),row]),say('',{class:'say bno',role:'status'}));return}
    const l=[];
    if(!M.p){if(M.role==='host')l.push(el('p',{},'Their code: ',el('b',{class:'phc',id:'buddycode',textContent:M.code.slice(0,4)+' '+M.code.slice(4)})),el('div',{class:'row'},btn(navigator.share?'Send them the link':'Copy the link',()=>this.send(),'cta')),say('The link opens the game and brings them to you. If the game’s on their home screen, they should open that and type in the code.'));
      l.push(say(M.at||'Getting ready.',{role:'status'}));if(M.role==='host')l.push(say(out?'Go ahead and drive. They’ll turn up next to you.':'Pick a place and go drive. They’ll end up wherever you are.'));b.replaceChildren(...l);return}
    l.push(el('p',{role:'status',textContent:m?`${this.who(m)[0].toUpperCase()+this.who(m).slice(1)} is out there in the ${m.name}.`:M.role==='host'&&!out?'Connected. Pick a place and go drive.':M.at||'Connected.'}));
    if(M.role==='host')l.push(el('div',{class:'ln'},el('span',{textContent:'Hitting each other'}),el('div',{class:'seg',role:'group','aria-label':'Hitting each other'},[[true,'On'],[false,'Off']].map(([v,t])=>el('button',{type:'button',textContent:t,'aria-pressed':M.crash===v,on:{click:()=>M.rules(v)}})))));
    else l.push(say(M.crash?'You can run into each other.':'You’ll drive right through each other. Whoever started it turned that off.'));
    if(m&&out)l.push(el('div',{class:'row'},btn('Bring me to them',()=>{this.shut();M.bring()})));if(g)l.push(say(`Delay, there and back: ${Math.round(g.mid)} milliseconds.`));b.replaceChildren(...l)},
  no(t){const e=this.box?.querySelector('.bno');if(e)e.textContent=t},
  async send(){const url=this.url;try{if(navigator.share)await navigator.share({title:'Pick a Line',text:'Come wheeling with me.',url});else{await navigator.clipboard.writeText(url);App.tip('Copied. Send it to them.')}}catch(e){if(e?.name!=='AbortError')App.tip('That didn’t work. Read them the code instead.')}},

  /* ---------- out there ---------- */
  // their name and how far off they are, over the roof, or at the edge of the screen on their side. Up close you can see it’s them
  mark(){const m=Mates.friend(),e=this.tag??=document.body.appendChild(el('div',{id:'matetag','aria-hidden':'true'}));let on=false;if(m&&App.mode==='drive'&&!App.flight){const x=m.s.ch.x,c=App.cam,v=(this.v??=new T.Vector3()).set(x[0],x[1]+m.P.roof+.55,x[2]).project(c);if(m.d>9&&v.z<1){on=true;v.x=Math.max(-.82,Math.min(.82,v.x));v.y=Math.max(-.5,Math.min(.44,v.y));e.style.transform=`translate(${Math.round((v.x*.5+.5)*innerWidth)}px,${Math.round((.5-v.y*.5)*innerHeight)}px) translate(-50%,-100%)`;const ft=m.d*3.2808,t=`${m.who||m.name}, ${ft<1000?Math.round(ft/10)*10+' ft':(ft/5280).toFixed(1)+' mi'}`;if(e.textContent!==t)e.textContent=t}}if(e.hidden===on)e.hidden=!on},
  // their motor, the nearest recording we've got. Quieter the farther off it is, and past a football field it isn't there
  hear(m){const S=Sound,E=m.o.engine;if(!S.ac||S.ac.state!=='running'||/electric|hydraulic/.test(E.kind))return;const x=m.s.ch.x,c=App.cam.position,d=Math.hypot(x[0]-c.x,x[1]-c.y,x[2]-c.z),u=m.s.units[0];if(d>115||!u){this.hush(m);return}
    const now=performance.now();if(now-(m.heardAt||0)<30)return;m.heardAt=now;if(!m.voice){const{design,...e}=E;m.voice=S.voice(e,E.cylinders||8)}S.run(m.voice,Math.min(u.we,u.u.wR*1.5)*30/PI,m.c.throttle,m.s.dead||u.off?0:.8/(1+Math.pow(d/10,1.7)))},
  hush(m){if(m.voice){Sound.drop(m.voice);m.voice=null}},
  // lit the way theirs is. The glow goes on at night, but it doesn't throw light on the ground: one more real light would cost every frame
  lamps(m){const L=App.trail.L,l=m.lamps||['auto',true],dark=L.sky!=='clear'||/evening|night|dawn/.test(L.hour),on=l[0]==='on'||l[0]!=='off'&&dark,k=on+'|'+l[1]+'|'+L.hour;if(m.lit===k)return;m.lit=k;m.v.lights(on,l[1]&&dark);const g=on&&L.hour==='night';if(g&&!m.glow)m.glow=Overlook.halos(m.v);if(m.glow)m.glow.visible=!!g},
  free(m){this.hush(m);const o=m.glow;if(o){o.parent?.remove(o);o.traverse(q=>{q.geometry?.dispose();q.material?.dispose()});m.glow=null}},

  wire(){Link.pass=()=>Acct.token();$('matebox').append(el('button',{type:'button',id:'mateopen',on:{click:()=>this.show()}}));$('mateb').onclick=()=>this.show();
    const trip=Lay.trip,paused=Lay.paused,hour=App.setHour;Lay.trip=function(on){trip.call(this,on);if(on)Buddy.signs()};Lay.paused=function(J){paused.call(this,J);Buddy.signs()};
    // one sky for both of you
    App.setHour=h=>{const M=Mates;if(M.p&&M.friend()&&M.role==='join'&&!M.told_){App.tip('Whoever started it picks the weather.');return}hour(h);if(M.p&&M.role==='host'&&M.here)M.p.say({t:'sky',hour:App.hour()})};
    // came in on a link. Nothing happens till you say so
    const c=location.hash.startsWith('#with=')?Link.clean(location.hash.slice(6)):'';if(!c)return;try{history.replaceState(null,'',location.href.split('#')[0])}catch{}if(!Link.good(c)||!this.can)return;const t=setInterval(()=>{if(App.ready){clearInterval(t);this.show(c)}},200)}
};
