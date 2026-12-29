/* The first few minutes. A hint sits on the control it's about, one or two at a time, and it's gone for good once you've done the thing.
   Touch only: with a keyboard there's nothing on the screen to point at. */
"use strict";
const Coach={known:null,up:new Map(),time:{},clock:0,
  wire(h){this.pref=h.pref;const k=h.pref('taught');this.known=new Set(Array.isArray(k)?k:(h.pref('tips2')||[]).includes('touch')?['steer','gas','back','look','winch']:[])},
  /* at: which control. want: is this the moment? doing: are they doing it? secs: how long until it's learned. show: how long to wait for them before letting it go */
  list(){const H=Hands,D=App.D,S=App.sim,v=Math.abs(D.v||0),wheel=H.opt.steer==='wheel',go=D.dist||0;return[
    {id:'steer',at:wheel?'rim':'pad',move:wheel?'':'x',text:wheel?'Turn it with your thumb':'Slide to steer',want:1,doing:Math.abs(H.ctl.steer)>.2,secs:1.1},
    {id:'gas',at:'gas',move:'y',text:'Push up for more gas',want:1,doing:H.feet.go>.08,secs:1.6},
    {id:'back',at:'brk',slim:1,text:'Press again to back up',want:H.ready&&go>30&&!S.units[0].reverse&&!App.walking,doing:S.units[0].reverse&&v>.3,secs:.4,show:7},
    {id:'map',at:'mini',under:1,text:'Tap it to spread it out',want:S.world.big&&go>140&&v>1,doing:Chart.open,secs:0,show:8},
    {id:'look',at:'',text:'Drag the view to look around. Double-tap to face ahead.',want:go>70&&v>.6&&!(go>140&&!this.known.has('map')&&S.world.big),doing:App.C.idle<.3,secs:.5,show:7},
    {id:'winch',at:'lacts .act[aria-label="Winch"]',text:'Hooks the nearest tree',want:S.P.winch>0&&!S.winch.on&&!H.held&&H.feet.go>.3&&v<.25&&(this.stuck=(this.stuck||0)+.1)>3,doing:S.winch.on,secs:0,show:9}]},
  find(q){if(!q)return null;const[i,...r]=q.split(' '),b=$(i);return r.length?b?.querySelector(r.join(' ')):b},
  tick(dt){if(!this.known||(this.clock+=dt)<.1)return;const d=this.clock;this.clock=0;if(this.known.size>=6&&!this.up.size)return;if(Math.abs(App.D.v||0)>.5)this.stuck=0;let n=this.up.size;
    for(const c of this.list()){if(this.known.has(c.id)){this.drop(c.id);continue}const T=this.time[c.id]??={did:0,shown:0},on=this.up.get(c.id);if(c.doing)T.did+=d;if(T.did>=c.secs&&(c.doing||T.did>0)){this.learn(c.id);continue}
      const first=c.id==='steer'||c.id==='gas',want=c.want&&(first||this.known.has('steer')&&this.known.has('gas'));if(on){T.shown+=d;if(!want&&!first||c.show&&T.shown>c.show){if(c.show&&T.shown>c.show*.6)this.learn(c.id);else this.drop(c.id)}else this.place(on,c)}else if(want&&(first||!n)){n++;this.put(c)}}},
  put(c){const b=el('div',{class:'coach'+(c.under?' under':'')+(c.slim?' slim':'')+(c.at?'':' free')},el('b',{textContent:c.text})),t=c.move?el('i',{class:'thumb '+c.move}):null,o={b,t};this.up.set(c.id,o);this.place(o,c);$('hud').append(...[t,b].filter(Boolean))},
  place(o,c){const e=this.find(c.at),h=$('hud').getBoundingClientRect();if(!c.at)return;if(!e||e.hidden){o.b.style.display='none';return}o.b.style.display='';const r=e.getBoundingClientRect(),w=o.b.offsetWidth||150,x=r.left+r.width/2-h.left,m=clamp(x,w/2+8,h.width-w/2-8);o.b.style.left=m+'px';o.b.style.setProperty('--tip',(x-m).toFixed(0)+'px');o.b.style.top=(c.under?r.bottom+10:r.top-11)-h.top+'px';if(o.t){o.t.style.left=x+'px';o.t.style.top=r.top+r.height*(c.move==='y'?.6:.5)-h.top+'px'}},
  drop(id){const o=this.up.get(id);if(!o)return;o.b.remove();o.t?.remove();this.up.delete(id)},
  learn(id){this.drop(id);if(this.known.has(id))return;this.known.add(id);this.pref('taught',[...this.known])},
  clear(){for(const id of[...this.up.keys()])this.drop(id)},
  // one plain line the first time something comes up, anywhere. True if it got said
  once(id,text,secs=8){if(!this.pref)return false;const l=this.told??=new Set(this.pref('told')||[]);if(l.has(id))return false;l.add(id);this.pref('told',[...l]);App.tip(text);return true}};
