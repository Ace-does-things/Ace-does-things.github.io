/* The opening film. It plays once, the first time you open the campaign, and again any time you ask for it in Settings.
   Every shot is this game: its trucks, its land, its physics, filmed by dev/film with more light and glass than a phone could draw live.
   The picture is silent. The music and the sounds are their own files, so they follow the sliders in Settings, and a new take of the theme can go in without touching the film. */
"use strict";
const Intro={on:false,job:null,got:null,
  FILES:['film/northline.mp4','film/music.mp4','film/sounds.mp4'],
  get due(){try{return!localStorage.getItem('line-film')&&!matchMedia('(prefers-reduced-motion:reduce)').matches}catch{return false}},
  seen(){try{localStorage.setItem('line-film','1')}catch{}},
  // get it off the shelf before it's wanted. Twenty-one megabytes, so only for somebody who hasn't seen it
  load(){return this.job??=(async()=>{const size=[],have=[];this.part=0;const all=await Promise.all(this.FILES.map(async(f,i)=>{const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);size[i]=+r.headers.get('content-length')||0;have[i]=0;if(!r.body?.getReader)return r.blob();const q=r.body.getReader(),l=[];for(;;){const{done,value}=await q.read();if(done)break;l.push(value);have[i]+=value.length;const s=size.reduce((a,b)=>a+(b||0),0);if(s)this.part=Math.min(1,have.reduce((a,b)=>a+(b||0),0)/s);this.lamps?.()}return new Blob(l,{type:'video/mp4'})}));return this.got=all})().catch(e=>{console.warn('film',e?.message||e);this.job=null;return null})},
  /* Gives back true once it's over or skipped, with the screen still dark, so whatever's next can get into place behind it. lift() raises the curtain */
  async play(){if(this.on)return false;this.on=true;const V=$('film'),v=V.querySelector('video'),x=$('filmx'),L=$('filmw'),nap=ms=>new Promise(r=>setTimeout(r,ms)),off=[],hear=(o,k,f)=>{o.addEventListener(k,f);off.push(()=>o.removeEventListener(k,f))};let done,how,snd=null,t0=0;const end=new Promise(r=>done=q=>r(how??=q));
    V.className='';V.hidden=false;V.offsetWidth;V.classList.add('in');Sound.start();Sound.music(null,{fade:1});
    // the way out shows itself for a moment, and again whenever you touch the glass
    let t;const offer=(ms=2600)=>{V.classList.add('ask');clearTimeout(t);t=setTimeout(()=>V.classList.remove('ask'),ms)};hear(x,'click',e=>{e.stopPropagation();done('skip')});hear(V,'pointerdown',()=>offer());hear(window,'keydown',e=>{if(e.key==='Escape'){e.stopPropagation();done('skip')}else offer()});
    this.lamps=()=>[...L.children].forEach((e,i)=>e.classList.toggle('on',i<(this.part||0)*10));const slow=setTimeout(()=>{V.classList.add('wait');offer(6e4)},700);
    await nap(420);App.cover=true;Sound.still?.();
    const ac=Sound.ac,open=async b=>new Promise((ok,no)=>{b.arrayBuffer().then(a=>{const q=ac.decodeAudioData(a,ok,no);q?.then?.(ok,no)},no)}),got=await Promise.race([this.load(),end,nap(3e4)]);
    if(Array.isArray(got)){const bufs=ac?await Promise.all([open(got[1]),open(got[2])]).catch(()=>null):null,url=URL.createObjectURL(got[0]);off.push(()=>{v.pause();v.removeAttribute('src');v.load();setTimeout(()=>URL.revokeObjectURL(url),500)});clearTimeout(slow);V.classList.remove('wait','ask');
      const strike=()=>{if(snd||!bufs)return;const at=v.currentTime;t0=ac.currentTime-at;snd=bufs.map((b,i)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.connect(g).connect(i?Sound.fx:Sound.mus);s.start(0,at);return{s,g}})};
      hear(v,'playing',strike);hear(v,'ended',()=>done('end'));hear(v,'error',()=>done('fail'));
      // the sound keeps time. If the picture falls behind it, the picture catches up
      hear(v,'timeupdate',()=>{if(snd&&ac.state==='running'&&!v.seeking&&!v.paused&&!v.ended){const d=v.currentTime-(ac.currentTime-t0);if(Math.abs(d)>.2)v.currentTime=Math.min(v.duration-.05,ac.currentTime-t0)}});hear(document,'visibilitychange',()=>{document.hidden?v.pause():v.play().catch(()=>{})});
      v.muted=true;v.src=url;v.play().then(()=>{V.classList.add('up');offer(3200);x.focus({preventScroll:true})},()=>done('fail'));setTimeout(()=>{if(!v.currentTime)done('fail')},8e3);await end}
    else done(got==='skip'?'skip':'fail');
    clearTimeout(slow);clearTimeout(t);V.classList.remove('up','ask','wait');if(how!=='fail')this.seen();
    // let the last chord ring out over the lake. If you left early, it leaves with you
    if(snd){const q=ac.currentTime,ring=how==='end'?Math.max(.3,snd[0].s.buffer.duration-(q-t0)):.5;for(const{s,g}of snd){if(how!=='end'){g.gain.setValueAtTime(1,q);g.gain.linearRampToValueAtTime(0,q+ring)}s.stop(q+ring+.05);s.onended=()=>g.disconnect()}setTimeout(()=>this.after(),ring*1e3-200)}else this.after();
    if(how==='skip')await nap(380);off.forEach(f=>f());this.job=this.got=this.lamps=null;App.cover=false;this.on=false;return true},
  after(){if(Sound.ac&&!Sound.tune&&['title','garage'].includes(App.mode))Sound.music('garage',{rise:3})},
  lift(){const V=$('film');V.classList.remove('in');setTimeout(()=>{if(!this.on)V.hidden=true},900)},
  // from Settings: play it, then put you back where you were
  async again(){if(await this.play())this.lift()}
};
