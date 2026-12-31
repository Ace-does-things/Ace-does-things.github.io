/* Saves that follow your account. The first device you sign in on puts its save there, and every one after that loads it.
   A device never throws its own save away to do that: if there was anything in it, it's set aside here first, and you can go back to it from the Account page.
   Nothing here runs while you're driving. It saves in the garage, on the menus, when you pause and when you leave. */
"use strict";
const Cloud={BOX:'pal-save',
  // the drawers that are you: rigs, drives, the campaign, maps. How this device is set up (graphics, sound, controls) stays with the device
  MINE:/^(rigs|runs|rig|where|career|career-copy|job|hurt|tow|camps|trek|feats|maps|worlds|cuts|drafts|taught|tips2|read|(sheet|map)-[\w-]+|(open|page\/-?\d+,-?\d+)\/.+)$/,
  // these change just from looking around, so they go along but aren't a reason to save
  SOFT:/^(rig|where|drafts|taught|tips2|read)$/,
  said:'',at:0,busy:false,asking:false,
  state(v){try{if(v===undefined){const s=JSON.parse(localStorage.getItem(this.BOX));return s?.id?s:null}v?localStorage.setItem(this.BOX,JSON.stringify(v)):localStorage.removeItem(this.BOX)}catch{return null}},
  take(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('line-')&&this.MINE.test(k.slice(5)))o[k]=localStorage.getItem(k)}return o},
  async mark(o){const t=Object.keys(o).filter(k=>!this.SOFT.test(k.slice(5))).sort().map(k=>k+'\n'+o[k]).join('\n\n'),b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].slice(0,12).map(v=>v.toString(16).padStart(2,'0')).join('')},
  same(a,b){const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(q=>a[q]===b[q])},
  much(o){return Open.much({drawer:o})},
  // is there anything in it at all? A campaign you've only just started, a map you've drawn on or a fire you built doesn't count for much, but it's still yours
  any(o){if(this.much(o))return true;const d=k=>{try{return JSON.parse(o['line-'+k]||'null')}catch{return null}},n=v=>v&&typeof v==='object'?Object.keys(v).length:0,c=d('career'),f=d('camps');
    return!!(c?.v===1&&Career.begun(c))||n(f?.maps)+n(f?.bed)+n(d('trek'))+n(d('feats'))+n(d('maps'))+n(d('worlds'))+n(d('cuts'))>0},

  /* ---------- squeezing it ---------- */
  async pack(o){const s=JSON.stringify({v:1,drawer:o});if(typeof CompressionStream==='undefined')return'j'+s;const b=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return'z'+btoa(t)},
  async unpack(t){let s=t.slice(1);if(t[0]==='z')s=await new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();const o=JSON.parse(s),d={};if(o?.v!==1||!o.drawer)throw Error('That save isn’t one this version can read.');for(const k in o.drawer)if(k.startsWith('line-')&&this.MINE.test(k.slice(5))&&typeof o.drawer[k]==='string')d[k]=o.drawer[k];return d},

  /* ---------- set aside on this device ---------- */
  async shelf(){return(await Vault.get('aside').catch(()=>null))||[]},
  async aside(o){if(!this.any(o))return;/* trying again and again with no signal or no room mustn't fill the shelf with copies of the same one */const l=(await this.shelf()).filter(q=>!this.same(q.drawer,o));l.unshift({at:Date.now(),drawer:o});await Vault.put('aside',l.slice(0,5))},
  async back(i){const l=await this.shelf(),o=l[i];if(!o)return;const now=this.take();l.splice(i,1);if(this.any(now))l.unshift({at:Date.now(),drawer:now});await Vault.put('aside',l.slice(0,5));this.wear(o.drawer,this.state(),'Your old save’s back.')},

  /* ---------- putting one on ----------
     All of it goes in or none of it does. Then the game starts over with it */
  wear(o,state,say){const old=this.take(),put=d=>{for(const k in this.take())localStorage.removeItem(k);for(const k in d)localStorage.setItem(k,d[k])};
    if(App.job){App.job.stop?.();App.job=null}Open.busy=true;
    try{put(o)}catch(e){put(old);Open.busy=false;throw Error('no room')}
    this.state(state);Vault.drop('rut-job').catch(()=>{});try{sessionStorage.removeItem('line-head');sessionStorage.setItem('pal-say',say);Storage.prototype.setItem=()=>{}}catch{}location.reload()},
  // not in the middle of anything
  idle(){return App.ready&&['garage','title'].includes(App.mode)&&!(Shop.draft&&(Bench.on||!Shop.kept))&&$('maker').hidden&&$('gfx').hidden},
  async quiet(){for(let i=0;i<200&&!this.idle();i++)await new Promise(r=>setTimeout(r,1500));return this.idle()},

  /* ---------- keeping in step ---------- */
  async sync(now=false){if(!Acct.ready||!Acct.me||this.busy||this.asking||Open.busy||!crypto?.subtle)return;this.busy=true;
    try{const id=Acct.me.id;let s=this.state();const here=this.take();
      // looking is cheap. Only work out the fingerprint when something's different from last time
      if(!now&&s?.id===id&&this.last&&s.h===this.last.h&&this.same(here,this.last.o))return;const h=await this.mark(here);
      if(!now&&s?.id===id&&s.h===h){this.last={o:here,h};return}
      const token=await Acct.token(),[m]=await Acct.ask('/rest/v1/saves?select=rev,at',{method:'GET',token});if(Acct.me?.id!==id)return;
      const other=s&&s.id!==id;if(other)s=null;
      if(!m){if(!this.any(here))return;
        // somebody else's save is on this device, and this account hasn't got one
        if(other&&!s){const v=await this.pick('Whose save is this?',`The save on this device goes with a different account. ${Acct.me.name} doesn’t have one yet.`,[['use','Use this one'],['new','Start fresh']]);if(!v)return;if(v==='new'){await this.aside(here);return this.wear({},{id,rev:0,h:''},'A fresh start.')}}
        return await this.up(here,h,0,id,token)}
      if(s?.rev===m.rev){if(s.h!==h)await this.up(here,h,m.rev,id,token);else this.at=Date.parse(m.at);return}
      // the account's has moved on. If this one hasn't, or this device is new to the account, the account's goes on
      if(s&&s.h!==h&&(this.was??h)!==s.h&&this.any(here)){const v=await this.pick('Two different saves','You’ve played on this device and on another one since they were last in step. Which one do you want to keep going with? The other gets set aside on this device.',[['acct','The one from my account'],['here','The one on this device']]);if(!v)return;
        if(v==='here'){const[r]=await Acct.ask('/rest/v1/saves?select=data',{method:'GET',token:await Acct.token()});await this.aside(await this.unpack(r.data));return await this.up(here,h,m.rev,id,await Acct.token())}}
      if(!$('gfx').hidden)Acct.say('Your account’s save loads when you close Settings.',false);if(!await this.quiet())return;const[r]=await Acct.ask('/rest/v1/saves?select=rev,data',{method:'GET',token:await Acct.token()});if(!r||Acct.me?.id!==id)return;const o=await this.unpack(r.data),mine=this.take(),k=await this.mark(mine);
      // a device that hasn't updated yet doesn't know about achievements and sends the save back without them
      if(s&&mine['line-feats'])o['line-feats']=JSON.stringify({...JSON.parse(o['line-feats']||'{}'),...JSON.parse(mine['line-feats'])});
      if(!s||k!==s.h||this.much(o)<this.much(mine))await this.aside(mine);
      this.wear(o,{id,rev:r.rev,h:await this.mark(o)},'Loaded the save from your account.')}
    catch(e){if(e.code!=='offline'&&e.code!=='out')console.warn('sync',e);this.said=e.message==='no room'?'There isn’t room on this device for the save on your account.':e.code==='23514'?'This save’s too big for your account, so it’s only on this device.':e.code==='offline'?'No signal, so this is only on this device for now.':'That didn’t save to your account. It’ll try again.'}
    finally{this.busy=false}},
  async up(o,h,rev,id,token){const n=await Acct.ask('/rest/v1/rpc/put_save',{token,wait:60000,body:{base:rev,save:await this.pack(o)}});if(!n)return;/* another device got there first. The next look sorts it out */this.state({id,rev:n,h});this.was=null;this.at=Date.now();this.said=''},
  pick(h,t,l){this.asking=true;return this.quiet().then(q=>q?new Promise(ok=>{const v=el('div',{class:'veil',style:'z-index:9'},el('section',{class:'panel',role:'dialog','aria-label':h},el('h2',{textContent:h}),el('p',{class:'say',textContent:t}),el('div',{class:'row'},l.map(([k,n],i)=>el('button',{type:'button',class:i?'':'cta',textContent:n,on:{click:()=>{v.remove();ok(k)}}})))));document.body.append(v);v.querySelector('.cta').focus()}):null).finally(()=>this.asking=false)},

  wire(){if(!Acct.ready)return;try{const t=sessionStorage.getItem('pal-say');if(t){sessionStorage.removeItem('pal-say');setTimeout(()=>Lab.say(t),2500)}}catch{}
    // what was here before this visit changed anything, so just opening the game doesn't look like playing it
    this.mark(this.take()).then(h=>{this.was=h;setTimeout(()=>this.was=null,45000);return this.sync(true)});
    setInterval(()=>{if(App.mode==='drive')this.was=null;if(App.ready&&App.mode!=='drive'&&!document.hidden)this.sync()},20000);
    document.addEventListener('visibilitychange',()=>this.sync(!document.hidden&&App.mode!=='drive'))},
  // the lines on the Account page
  lines(){const box=el('div',{class:'acct'}),when=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}),draw=async()=>{const l=await this.shelf();box.replaceChildren(el('p',{class:'say',textContent:this.said||(this.at?`Saved to your account ${when(this.at)}.`:'Your save goes to your account once there’s something in it.')}),...l.map((o,i)=>el('div',{class:'ln'},el('span',{textContent:when(o.at)}),el('button',{type:'button',textContent:'Use this older save',on:{click:e=>{e.currentTarget.disabled=true;this.back(i).catch(()=>Acct.say('That didn’t work, so nothing was changed.'))}}}))))};draw();this.sync().then(()=>box.isConnected&&draw());return box}
};
