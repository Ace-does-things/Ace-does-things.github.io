/* The people in the campaign, out loud. voice/ has one clip for each line, and voice/lines.json says which clip is which: who, then the words, then the file.
   A line is looked up by its words. If it's been reworded, or the clip's missing or slow to come, you just read it, same as always. One person talks at a time.
   Clips come down when a job needs them and stay on the phone after that (sw.js). New ones go in with tools/voices.py. */
"use strict";
const Voice={book:null,clips:new Map(),now:null,held:false,
  open(){return this.wait??=fetch('voice/lines.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(b=>this.book=b).catch(e=>{console.warn('voices',e?.message||e);this.wait=null;return null})},
  // one clip, ready to play. Only the last few are held open: a phone hasn't got room for everybody
  async clip(who,text){await this.open();const f=this.book?.lines[who]?.[text],ac=Sound.ac;if(!f||!ac)return null;let p=this.clips.get(f);this.clips.delete(f);
    p??=fetch(`voice/${f}.mp3`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(raw=>new Promise((ok,no)=>{ac.decodeAudioData(raw,ok,no)?.then?.(ok,no)})).catch(e=>{console.warn('voice',f,e?.message||e);this.clips.delete(f);return null});
    this.clips.set(f,p);for(const k of this.clips.keys()){if(this.clips.size<=8)break;this.clips.delete(k)}return p},
  mute(who){return!who||who==='you'||App.re||App.fast||!Sound.ac||!Sound.vol.sound},
  // the next few lines, so they're open by the time somebody says them
  ahead(l){for(const q of l.slice(0,3))if(!this.mute(q.who))this.clip(q.who,q.as||q.text)},
  // then: called when they start talking, with how many seconds are left
  say(who,text,then){this.stop();if(this.mute(who))return;const me=this.now={at:0,then},t=performance.now();
    this.clip(who,text).then(b=>{if(this.now!==me)return;if(!b||!this.held&&performance.now()-t>3e3){this.now=null;return}me.b=b;if(!this.held)this.roll(me)})},
  roll(me){const ac=Sound.ac,s=me.s=ac.createBufferSource(),g=me.g=ac.createGain();s.buffer=me.b;s.connect(g).connect(Sound.talk);if(!this.ear)(this.ear=ac.createAnalyser()).fftSize=512;g.connect(this.ear);s.start(0,me.at);me.t0=ac.currentTime-me.at;Sound.duck(true);this.meter();
    s.onended=()=>{g.disconnect();if(this.now===me&&me.s===s){this.now=null;Sound.duck(false)}};if(ac.state==='running')me.then?.(me.b.duration-me.at)},
  // the little meter by their name follows how loud they are: up at once, down in its own time
  meter(){const a=this.ear,b=new Uint8Array(a.fftSize);let v=0,t0=0;const go=t=>{const on=!!this.now?.s;if(t-t0>45){t0=t;let p=0;if(on){a.getByteTimeDomainData(b);for(const q of b)p=Math.max(p,Math.abs(q-128))}v=Math.max(Math.min(1,p/78),v*.74);if(v<.03)v=0;for(const e of document.querySelectorAll('.vu'))e.style.setProperty('--n',(Math.round(v*15)/15).toFixed(3))}if(on||v)this.vu=requestAnimationFrame(go);else this.vu=0};cancelAnimationFrame(this.vu);this.vu=requestAnimationFrame(go)},
  cut(me){if(!me?.s)return;const t=Sound.ac.currentTime,s=me.s;me.s=null;me.g.gain.setTargetAtTime(0,t,.015);s.stop(t+.09);Sound.duck(false)},
  stop(){const me=this.now;this.now=null;this.cut(me)},
  // the pause screen stops them mid-word, and they pick up from there
  hold(on){this.held=on;const me=this.now;if(on){if(me?.s){me.at=Math.max(0,Sound.ac.currentTime-me.t0);this.cut(me)}}else if(me?.b&&!me.s)this.roll(me)},
  // everything a job might say, brought down while it loads so it's there when the signal isn't. Its own lines first, then what anybody might say on any of them
  async pack(j){this.held=false;const me=this.job=j,b=await this.open();if(!b||!Sound.vol.sound)return;const o=[];
    const want=j.survey?['odd job: survey','odd job: map','odd jobs']:j.odd?['odd job: '+j.odd.k,'odd job: any','odd jobs']:['story job: '+j.id,'scene: '+j.id,...(j.land?.fire?['story job: any fire job']:[])];
    for(const w of[...want,'any job','trouble'])for(const[k,l]of Object.entries(b.sets))if(k===w||k.startsWith(w+(/^(trouble|odd jobs)$/.test(w)?'':' ')))o.push(...l);
    for(const f of new Set(o)){if(this.job!==me)return;try{const r=await fetch(`voice/${f}.mp3`);await r.arrayBuffer()}catch{return}}}
};
