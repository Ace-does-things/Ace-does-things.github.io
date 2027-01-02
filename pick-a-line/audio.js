/* Everything you hear. The files in sound/ were all made from scratch in dev/sound: no samples from anywhere.
   A file opens when it's needed and closes when it isn't, so a phone never holds the whole library. If one can't be read, a plain live-made engine and some noise stand in. */
"use strict";
const AIRS={burn:'desert',granite:'high',idaho:'forest',yard:'desert',red:'desert',snow:'high'};
const Sound={ac:null,lib:null,bufs:new Map(),loops:new Map(),vol:{music:.7,sound:.8,loud:false},eng:null,tune:null,E:null,here:'',last:{},

  /* ---------- waking up. Phones keep a page silent until you touch it ---------- */
  start(){if(this.ac){this.wake();return this.ac}try{const S=navigator.audioSession;if(S)S.type=this.vol.loud?'playback':'ambient'}catch{}
    try{return this.build(new(window.AudioContext||window.webkitAudioContext)())}catch(e){console.warn('no sound',e);this.ac=null}},
  build(ac){this.ac=ac;const gain=(to,v=1)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g},c=ac.createDynamicsCompressor();c.threshold.value=-9;c.knee.value=9;c.ratio.value=9;c.attack.value=.004;c.release.value=.16;c.connect(ac.destination);
    this.out=gain(c,1);this.under=gain(this.out);this.mus=gain(this.under,0);this.fx=gain(this.out,0);this.ui=gain(this.fx);this.talk=gain(this.fx,1.6);this.low=gain(this.fx);this.sky=gain(this.low);const f=this.cab=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=18000;f.Q.value=.3;f.connect(this.low);this.world=gain(f);this.levels(0);
    const n=this.noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.library();
    this.mill=ac.audioWorklet?ac.audioWorklet.addModule('mill.js').then(()=>true,()=>false):Promise.resolve(false);return ac},
  wake(){const a=this.ac;if(a&&a.state!=='running'&&!document.hidden)a.resume?.()?.catch?.(()=>{})},
  // the truck, the weather and the music step back while somebody's talking, and don't come up between one line and the next
  duck(on){if(!this.ac)return;const t=this.ac.currentTime;for(const[g,v]of[[this.low.gain,.5],[this.under.gain,.45]]){g.cancelScheduledValues(t);g.setTargetAtTime(on?v:1,on?t:t+.7,on?.08:.4)}},
  // your ears are under (1), or only the truck is (something less). Everything out there goes through it, and it's only there while it's needed
  dunk(k){const ac=this.ac;if(!ac||!this.low||k===0&&!this.wetted)return;let f=this.wetted;const t=ac.currentTime;if(!f){f=this.wetted=ac.createBiquadFilter();f.type='lowpass';f.Q.value=.5;f.frequency.value=18000;this.low.disconnect();this.low.connect(f);f.connect(this.fx);f.k=0}if(k===0){if(f.k!==0){f.k=0;f.frequency.cancelScheduledValues(t);f.frequency.setTargetAtTime(18000,t,.07);f.done=t+.7}else if(t>f.done){this.wetted=null;this.low.disconnect();f.disconnect();this.low.connect(this.fx)}return}if(Math.abs(k-f.k)>.02){f.k=k;f.frequency.cancelScheduledValues(t);f.frequency.setTargetAtTime(18000*Math.pow(.021,k),t,.06)}},
  sleep(){if(this.ac?.state==='running')this.ac.suspend?.()?.catch?.(()=>{})},
  // sliders run 0 to 1. Ears work in ratios, so the middle of the slider is a quarter of the power
  levels(k=.05){if(!this.ac)return;const t=this.ac.currentTime,v=this.vol;this.mus.gain.setTargetAtTime(v.music*v.music*1.25,t,k||.001);this.fx.gain.setTargetAtTime(v.sound*v.sound*1.05,t,k||.001)},
  setVol(o){Object.assign(this.vol,o);if('loud'in o)try{navigator.audioSession.type=o.loud?'playback':'ambient'}catch{}this.levels()},

  /* ---------- files ---------- */
  library(){return this.wait??=fetch('sound/library.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(l=>{for(const k in this.TAKEN)l[k]??=this.TAKEN[k];const w=this.where={};for(const[f,o]of Object.entries(l))if(o.at)for(const[k,v]of Object.entries(o.at))if(!f.startsWith('eng-'))w[k]={f,at:v[0],len:v[1]};this.lib=l;return l}).catch(e=>{console.warn('sound library',e);this.wait=null;return null})},
  // one file, opened once however many things ask for it. Library files start with a tick at .03 s, which shows where this phone's decoder put zero
  open(n){let p=this.bufs.get(n);if(p)return p;const job={b:null,zero:0};p=(async()=>{const r=await fetch('sound/'+n+'.mp4');if(!r.ok)throw Error(n+' '+r.status);const raw=await r.arrayBuffer(),b=await(raw.byteLength>6e5&&!this.lib?.[n]?Tape.open(this.ac,raw):Tape.unpack(this.ac,raw));if(b instanceof Tape){job.tape=b;return job}
      if(this.lib?.[n]){const d=b.getChannelData(0),sr=b.sampleRate;let m=0,k=0;for(let i=0;i<.15*sr;i++){const a=Math.abs(d[i]);if(a>m){m=a;k=i}}if(m>.3)job.zero=k/sr-.03}job.b=b;return job})();p.job=job;this.bufs.set(n,p);p.catch(e=>{console.warn('sound',n,e?.message||e);setTimeout(()=>this.bufs.delete(n),2e4)});return p},
  shut(n){this.bufs.delete(n)},ready(n){const j=this.bufs.get(n)?.job;return j?.b?j:null},
  // have these on hand before they're wanted
  async stock(...l){if(!this.ac)return;await this.library();for(const n of l)if(n)this.open(n).catch(()=>{})},

  /* ---------- one-shots and loops ---------- */
  play(name,{vol=1,rate=1,pan=0,wait=0,len=0,bus='fx'}={}){const ac=this.ac;if(App.re||!ac||ac.state!=='running')return null;const w=this.where?.[name];if(!w){this.library();return null}const f=this.ready(w.f);if(!f){this.open(w.f).catch(()=>{});return null}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=f.b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);let o=g;if(pan&&ac.createStereoPanner){o=ac.createStereoPanner();o.pan.value=clamp(pan,-1,1);g.connect(o)}o.connect(this[bus]);s.start(ac.currentTime+wait,f.zero+w.at,len||w.len);if(len){const t=ac.currentTime+wait+len/rate;g.gain.setTargetAtTime(0,t-.12,.04)}return s},
  // a loop runs only while it can be heard. Nudge it every frame with how loud and how fast
  bed(name,vol,rate=1,k=.07,bus='world'){let l=this.loops.get(name);const ac=this.ac,t=ac.currentTime;
    if(!l){if(vol<.003)return;const w=this.where?.[name],f=w&&this.ready(w.f);if(!f){if(w)this.open(w.f).catch(()=>{});return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=f.b;s.loop=true;s.loopStart=f.zero+w.at;s.loopEnd=s.loopStart+w.len;s.playbackRate.value=rate;g.gain.value=0;s.connect(g).connect(this[bus]);s.start(t,s.loopStart+Math.random()*w.len);l={s,g,bus,v:0,r:rate,off:0};this.loops.set(name,l)}
    if(Math.abs(vol-l.v)>.002+.03*l.v){l.v=vol;l.g.gain.setTargetAtTime(vol,t,k)}if(Math.abs(rate-l.r)>.004*l.r){l.r=rate;l.s.playbackRate.setTargetAtTime(rate,t,Math.min(k,.06))}
    if(vol<.003){l.off||=t;if(t-l.off>2){l.s.stop();l.s.disconnect();l.g.disconnect();this.loops.delete(name)}}else l.off=0},
  still(bus){if(!this.ac)return;const t=this.ac.currentTime;for(const[k,l]of this.loops)if(!bus||l.bus===bus){l.g.gain.cancelScheduledValues(t);l.g.gain.setTargetAtTime(0,t,.09);l.s.stop(t+.7);l.s.onended=()=>l.g.disconnect();this.loops.delete(k)}},

  /* ---------- buttons. Little pieces of wood, and every one plays a note from the same key as the music ---------- */
  tap(kind='tap',i=0){if(!this.ac)return;if(kind==='note'){this.play('note',{rate:Math.pow(2,[-5,-3,0,2,4,7,9,12,14,16,19][clamp(Math.round(i),0,10)]/12),vol:.55,bus:'ui'});return}this.play(kind,{vol:{tap:.8,ok:1,back:.8,tick:.8,stamp:1,page:.9,no:1,carstart:.4,swish:.8}[kind]||1,rate:kind==='tick'?.94+.12*Math.random():1,bus:'ui'})},

  /* ---------- music ---------- */
  spots:{},
  // answers false only when the song couldn't be had. Something else coming on, or being told to stop, isn't that
  async music(n,{fade=1.8,rise=.02,vol=1,resume=false}={}){if(!this.ac||this.tune?.n===n)return;const old=this.tune,me=this.tune=n?{n}:null;if(old)this.hush(old,fade);if(!n)return;await this.library();const f=await this.open(n).catch(()=>null);if(this.tune!==me){/* something else came on while it was loading */if(this.tune?.n!==n)this.shut(n);return}if(!f){this.tune=null;return false}
    const ac=this.ac,t=ac.currentTime,s=f.tape?.reel()||ac.createBufferSource(),g=ac.createGain(),L=this.lib?.music?.[n];if(f.tape){if(L)s.loop(...L)}else{s.buffer=f.b;if(L){s.loop=true;s.loopStart=L[0];s.loopEnd=L[0]+L[1]}}g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.max(.02,rise));s.connect(g).connect(this.mus);let at=resume&&f.tape&&this.spots[n]||0;if(L){if(n==='garage')at=0;else if(at>L[0]+L[1])at=L[0]+(at-L[0])%L[1]}else if(!(at<f.tape?.duration-20))at=0;f.tape?s.start(t,at):s.start(t);Object.assign(me,{s,g,vol,t0:t-at});s.onended=()=>{g.disconnect();if(this.tune===me){delete this.spots[n];this.tune=null;this.shut(n);this.over?.(n)}}},
  hush(o,fade){if(!o.s)return;const t=this.ac.currentTime,p=o.g.gain;this.spots[o.n]=t-o.t0;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+fade);o.s.onended=()=>o.g.disconnect();try{o.s.stop(t+fade+.05)}catch{}setTimeout(()=>{if(this.tune?.n!==o.n)this.shut(o.n)},fade*1e3+400)},
  lean(v,k=.6){const o=this.tune;if(o?.g){o.g.gain.cancelScheduledValues(0);o.g.gain.setTargetAtTime(v,this.ac.currentTime,k)}},
  // the short pieces: a flag, the summit, something new. Everything else steps back for a moment
  async bell(n){if(!this.ac)return;const f=await this.open(n).catch(()=>null);if(!f)return;const ac=this.ac,t=ac.currentTime,s=ac.createBufferSource();s.buffer=f.b;const g=ac.createGain();g.gain.value=1.1;s.connect(g).connect(this.mus);s.start(t);const w=this.world.gain,d=f.b.duration;w.setTargetAtTime(.45,t,.12);w.setTargetAtTime(1,t+d*.7,.6)},

  /* ---------- engines ----------
     Every one is the real engine, run in a simulation of what goes on inside it (engine-sim-unity, see CREDITS.md): its own bore, stroke, firing order, cam and
     pipes, tuned until it made the power the real one makes. Then it was recorded at every speed, foot off, part way and down. mill.js plays them back.
     A name picks the engine. Anything we don't have borrows the closest one, by fuel and cylinders */
  MILLS:[['toy22r',/22 ?r/],['suz13',/suzuki|1\.3/],['sub25',/subaru|boxer|flat four/],['honk24',/honda|k-?24/],['toy34',/toyota 3\.4|5vz/],['toy40',/1gr/],['gm3800',/3800/],['ford300',/300 six|ford 300/],['ford351',/351/],['chev454',/454/],['vort81',/8\.1/],['gm53',/5\.3|lm7/],['strk46',/stroker/],['uz1tt',/1uz/],['ls3',/\bls\d?|6\.2 ls/],['coyote',/coyote/],['c6bt',/12.valve|24.valve|6bt|5\.9/],['c4bt',/4bt/],['d62',/detroit|6\.2/],['i4bd',/4bd1|isuzu/],['r28',/r2\.8/],['ps73',/7\.3|power ?stroke/],['lb7',/duramax|lb7/],['tdi19',/tdi/],['v2403',/kubota|perkins/],['om617',/om617|five.cylinder/],['kei3',/three.cylinder/],['godevil',/go ?devil|flathead|willys/],['chev350',/350/],['jeep40',/4\.0/],['ford302',/ford 5\.0|\b302\b|5\.0/]],
  LUMPS:{toy22r:4,suz13:4,sub25:4,honk24:4,toy34:6,toy40:6,gm3800:6,ford300:6,strk46:6,jeep40:6,c6bt:6,om617:5,kei3:3,c4bt:4,i4bd:4,r28:4,tdi19:4,v2403:4,godevil:4},
  // recorded since on the game's own bench (dev/engines/take.mjs). They're listed here so adding one doesn't touch the library's one long line
  TAKEN:{carstart:{at:{carstart:[.16,3.6,0]}},'eng-toy40':{steps:[650,893,1227,1685,2315,3180,4368,6000],at:[[0.215873,1.486077,7,0.1358],[1.733696,1.486077,7,0.1715],[3.251519,1.486077,7,0.3032],[4.769342,0.743039,7,0.1575],[5.544127,0.743039,8,0.2365],[6.318912,0.743039,7,0.3077],[7.093696,0.743039,7,0.2277],[7.868481,0.743039,7,0.3153],[8.643265,0.743039,7,0.3401],[9.41805,0.743039,8,0.2449],[10.192834,0.743039,9,0.2827],[10.967619,0.743039,8,0.3494],[11.742404,0.743039,12,0.3576],[12.517188,0.743039,12,0.3844],[13.291973,0.743039,12,0.5402],[14.066757,0.743039,16,0.3928],[14.841542,0.743039,16,0.4416],[15.616327,0.743039,16,0.5421],[16.391111,0.743039,23,0.4153],[17.165896,0.743039,23,0.3919],[17.94068,0.743039,23,0.4854],[18.715465,0.743039,31,0.4543],[19.490249,0.743039,31,0.3776],[20.265034,0.743039,31,0.6619]]}},
  kind(E){const s=(E.name+' '+(E.source||'')).toLowerCase(),d=E.kind==='diesel'||E.kind!=='gas',n=E.cylinders||(/cummins|4bt|kubota|perkins/.test(s)?4:8),m=this.MILLS.find(([k,re])=>re.test(s));if(m)return m[0];
    return d?n>=8?'ps73':n>=6?(E.redline||3e3)>4e3?'om617':'c6bt':n===5?'om617':n===4?(E.redline||3000)>3400?'tdi19':'c4bt':'kei3':n>=8?(E.redline||5e3)>6200?'ls3':'chev350':n>=5?'jeep40':(E.redline||5e3)>6800?'honk24':'toy22r'},
  voice(E,cyl){const kind=this.kind(E),own=this.MILLS.some(([k,re])=>re.test((E.name+' '+(E.source||'')).toLowerCase())),v={g:this.ac.createGain(),s:[],cyl,q:1,load:0};v.g.gain.value=0;v.g.connect(this.world);
    const stock=()=>this.library().then(l=>l&&this.open('eng-'+kind)).then(async f=>{if(v.dead||v.mine)return;if(!f)throw 0;const S=this.lib['eng-'+kind],sr=f.b.sampleRate;await this.load(v,{buf:f.b,steps:S.steps,at:S.at.map(w=>[(f.zero+w[0])*sr,w[1]*sr,w[2],w[3]])},E.design?1:own?1:cyl/(this.LUMPS[kind]||8));if(v.m)this.shut('eng-'+kind)}).catch(()=>{if(!v.dead&&!v.mine)this.plainVoice(v,E.kind!=='gas')});
    // one you built has its own recording. Until that's made, the nearest one stands in for it
    if(E.design)Takes.get(E.design).then(async r=>{if(!r){stock();r=await Takes.make(E.design)}if(v.dead)return;v.mine=true;await this.load(v,r,1)}).catch(()=>{});else stock();return v},
  // hand a voice its recordings, and let go of any it had. r: {pcm or buf, steps, at: [start, length, turns, how loud], in samples}
  async load(v,r,q){const ac=this.ac,sr=r.buf?.sampleRate||44100,old={s:v.s,m:v.m},mill=await this.mill;if(v.dead)return;
    if(mill){// read out of short whole numbers: half the memory, and it's all this has in it anyway
      let pcm;if(r.pcm)pcm=r.pcm.slice();else{const d=r.buf.getChannelData(0);pcm=new Int16Array(d.length);for(let i=0;i<d.length;i++)pcm[i]=Math.max(-32767,Math.min(32767,d[i]*32767))}const m=new AudioWorkletNode(ac,'mill',{numberOfInputs:0,outputChannelCount:[1]});m.port.postMessage({pcm,cyl:v.cyl,speeds:r.steps,at:r.at.map(w=>[Math.round(w[0]),w[1],w[2],w[3]])},[pcm.buffer]);m.connect(v.g);v.m=m}
    else{let b=r.buf;if(!b){b=ac.createBuffer(1,r.pcm.length,sr);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=r.pcm[i]/32767}const t0=ac.currentTime+.02;v.s=r.at.map((w,c)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=w[0]/sr;s.loopEnd=s.loopStart+w[1]/sr;g.gain.value=0;s.connect(g).connect(v.g);s.start(t0,s.loopStart);return{s,g,i:c/3|0,l:c%3,r:r.steps[c/3|0],k:w[3]}})}
    v.steps=r.steps;v.q=q;if(old.m){old.m.port.postMessage('off');old.m.disconnect()}for(const s of old.s)if(!v.s.includes(s)){s.s.stop();s.g.disconnect()}},
  // let one go, running down as it does
  drop(v){v.dead=true;const t=this.ac.currentTime;v.g.gain.setTargetAtTime(0,t,.12);if(v.m){const m=v.m;m.parameters.get('rpm').setTargetAtTime(90,t,.25);setTimeout(()=>{m.port.postMessage('off');m.disconnect()},1100)}for(const s of v.s){s.s.playbackRate.setTargetAtTime(.3,t,.25);s.s.stop(t+.9)}setTimeout(()=>v.g.disconnect(),1200)},
  // cylinders thumping, made on the spot. Only for when the real one can't be read
  plainVoice(v,D){const ac=this.ac,sr=ac.sampleRate,cyl=Math.max(1,v.cyl||8),ref=900,len=Math.round(sr*120/ref*4),b=ac.createBuffer(1,len,sr),d=b.getChannelData(0),body=D?[72,155,390]:cyl>=8?[62,118,240]:[84,170,330];for(let p=0;p<cyl*4;p++){const at=Math.floor(p/(cyl*4)*len),a=.8+.3*h2(p%cyl,3);for(let i=0;i<sr*.07;i++){const t=i/sr,e=Math.exp(-t*50);d[(at+i)%len]+=a*(e*(Math.sin(TAU*body[0]*t)+.6*Math.sin(TAU*body[1]*t)+.28*Math.sin(TAU*body[2]*t))+(D?.5*Math.exp(-t*260)*(Math.random()*2-1):0))}}let m=0;for(const x of d)m=Math.max(m,Math.abs(x));for(let i=0;i<len;i++)d[i]*=.35/m;
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.connect(g).connect(v.g);s.start();v.steps=[ref];v.q=1;v.s=[{s,g,i:0,l:0,r:ref}]},
  run(v,rpm,load,vol,miss=0){if(!v.steps)return;const t=this.ac.currentTime,S=v.steps,x=Math.max(30,rpm)*v.q,n=S.length;load=clamp(load,0,1);v.g.gain.setTargetAtTime(vol,t,.05);
    if(v.m){v.m.parameters.get('rpm').setTargetAtTime(x,t,.028);v.m.parameters.get('load').setTargetAtTime(load,t,.03);if(miss!==v.miss){v.miss=miss;v.m.parameters.get('miss').setValueAtTime(miss,t)}return}
    // no sound thread here: the same recordings, crossed over by hand. They all start on the same beat and speed up together, so they stay in step this way too
    let i=0;while(i<n-2&&x>S[i+1])i++;const k=n<2?0:clamp(Math.log(x/S[i])/Math.log(S[i+1]/S[i]),0,1),h=load<.36?load/.36:1+(load-.36)/.64,j=h>=1?1:0,m=Math.min(1,h-j);
    for(const s of v.s){const w=n<2?1:(s.i===i?1-k:s.i===i+1?k:0)*(s.l===j?1-m:s.l===j+1?m:0)*(s.k||1);if(w!==s.w){s.w=w;s.g.gain.setTargetAtTime(w,t,.03)}s.s.playbackRate.setTargetAtTime(clamp(x/s.r,.05,8),t,.028)}},
  engine(o){this.stopEngine();if(!this.ac)return;const E=this.E=o.engine,s=(E.source+' '+E.name).toLowerCase(),servo=E.kind==='electric'||E.kind==='hydraulic',e=this.eng={servo,load:0,born:this.ac.currentTime,flare:servo?0:1};
    if(!servo){e.v=this.voice(E,E.cylinders||8);const a=Wind.of(E);if(a)e.wind=new Breath(this,a)}else{e.whine=E.kind==='hydraulic'?'pump':'motor';if(/fusion|reactor|fission/.test(s))e.hum='reactor';else if(/diesel|cummins|4bt|gas|generator|turbine|kubota/.test(s))e.v=this.voice(E,E.cylinders||4)}
    this.stock('machine','hits','ui','air');Grit.start();if(!servo){this.world.gain.cancelScheduledValues(0);const D=E.kind==='diesel';e.born+=D?.95:.62;this.play(D?'crank_d':'crank',{vol:.55,bus:'world'})}},
  stopEngine(){const e=this.eng;if(!e)return;this.eng=null;if(e.v)this.drop(e.v);e.wind?.stop();for(const k of['motor','pump','reactor','gears','belt'])if(this.loops.has(k))this.bed(k,0,1,.12)},

  /* ---------- the drive ---------- */
  // it caught. It revs up a little when it does
  fires(){const e=this.eng;if(e&&this.ac&&!e.servo){e.born=this.ac.currentTime;e.flare=Math.max(e.flare||0,.35)}},
  rest(on){Voice.hold(on);if(this.ac)this.world.gain.setTargetAtTime(on?0:1,this.ac.currentTime,.08)}, // pause: the rig goes quiet, the place doesn't
  update(sim,c,cab,dt,cam,world,L){const ac=this.ac;if(!ac||ac.state!=='running')return;this.tk=(this.tk||0)+dt;if(this.tk<.028)return;dt=this.tk;this.tk=0;const t=ac.currentTime,u=sim.units[0],e=this.eng,Z=this.last,set=(n,v,r,k,b)=>this.bed(n,v,r,k,b);
    if(Z.cab!==cab){Z.cab=cab;this.cab.frequency.setTargetAtTime(cab?2600:18000,t,.08)}
    if(e){const dead=sim.dead||!!u.off,v2=dead?0:c.throttle||0;e.load+=(v2-e.load)*(1-Math.exp(-dt*9));const r=clamp(u.we/u.u.wR,0,1.1),out=Math.abs(u.out||0),low=u.u.cases?.[u.range]||1;
      if(e.v&&!e.servo){const age=t-e.born,fl=age<0?0:e.flare*Math.exp(-age/.32)*1.1,rpm=Math.min(u.we,u.u.wR*1.55)*30/PI*(1+fl)*(1+.006*Math.sin(t*3.1)*Math.sin(t*1.3)),vol=age<0||dead?0:cab?1.0:.92;this.run(e.v,rpm,e.load+fl*.4,vol,Math.min(u.u.cyl||8,(u.bent||0)+(u.blown>.5?1:0)+(u.miss>.2?Math.ceil(u.miss*(u.u.cyl||8)*.6):0)));
        // valves that can't keep up clatter, and it's not a good sound
        if(u.u.valves&&u.we>u.u.valves*.985&&!sim.dead&&!(t<Z.clat)){Z.clat=t+.045+.02*Math.random();this.play('clunk1',{vol:.10+.08*Math.random(),rate:3+1.2*Math.random(),len:.08,bus:'world'})}
        e.wind?.step(dt,{rpm,red:u.u.wR*30/PI,load:e.load,thr:v2,ask:dead?0:c===Hands.ctl?Hands.ask:v2,psi:u.u.lag?u.psi:u.u.curve?u.full*e.load:null,shut:u.shiftT>0&&!u.u.fluid,off:dead||age<0})}
      else if(e.servo){const w=clamp(u.we/u.u.wR,0,1),q=clamp(Math.abs(u.T)/u.u.Tmax,0,1);if(e.whine==='motor')set('motor',(.05+.30*q)*Math.min(1,w*16),.10+2.7*w);else set('pump',.10+.26*q,.82+.22*q+.12*w);if(e.hum)set('reactor',.30+.22*q,1+.05*q);if(e.v){e.rpm=(e.rpm||1100)+((1050+1500*Math.pow(clamp(Math.abs(u.T*u.we)*sim.units.length/(u.u.Pmax*sim.units.length+1),0,1),.6))-(e.rpm||1100))*(1-Math.exp(-dt*1.4));this.run(e.v,e.rpm,.12+.7*q,t<e.born?0:.55)}}
      // a steering pump up against its valve
      if(sim.hs&&sim.P.helm.pump&&e.whine!=='pump'){const q=sim.hs.psi;set('pump',q>.45?.20*Math.pow((q-.45)/.55,1.6):0,.84+.50*(sim.P.helm.volt?.4:clamp(u.we/u.u.wR,0,1))+(sim.hs.foam?.25:0))}
      // and so does the one that bends a jointed rig, when the ground's holding the back half where it is
      if(sim.P.joint&&e.whine!=='pump'){const q=clamp(Math.abs(sim.ball.T||0)/sim.P.joint.T/.4-.75,0,1);set('pump',.18*Math.pow(q,1.3),.80+.50*clamp(u.we/u.u.wR,0,1))}
      // straight-cut gears sing in low range. A gearbox full of them sings all the time, except when it's going straight through
      const teeth=out*low/TAU*29,lo=teeth<30?0:Math.min(.13,(low>1.5?.10:.022)*(.35+.8*e.load)*Math.min(1,teeth/240)),cog=u.u.whine?u.we/TAU*23:0,own=cog&&!sim.dead?Math.min(1,cog/300)*(.030+.095*e.load)*(u.empty?.3:u.u.gears[u.gear-1]===1?.4:1):0;own>lo?set('gears',own,clamp(cog/420,.3,3.2)):set('gears',lo,clamp(teeth/260,.12,3.4))}
    // what the tires are on, what comes off of it, and the springs and the frame: that's all grit.js
    const T=sim.cart&&sim.ball.on?sim.cart:null,{run,wet,clack,belts}=Grit.step(sim,T,cab,dt,t,cam,world);
    // tracks slap down one bar at a time
    if(belts||this.loops.has('belt')){const v=belts?clack/belts:0;set('belt',v<.06?0:Math.min(.5,.14+.05*v+.10*Math.min(4,belts)/4)*(sim.deep?.6:1)*(cab?.7:1),clamp(v/1.47,.22,3.4),.06)}
    if(sim.cart){sim.bang=Math.max(sim.bang,sim.cart.bang*.8);sim.cart.bang=0}
    // the coupler takes up its slack when the load goes from pulling to pushing. A joint that's bolted together hasn't got any
    if(T&&!sim.P.joint&&sim.ball.F){const F=sim.ball.F,R=sim.ch.R,p=F[0]*R[2]+F[1]*R[5]+F[2]*R[8],s=p>350?1:p<-350?-1:0;if(s&&s!==Z.slack){if(Z.slack)this.play('clunk'+(s>0?1:2),{vol:clamp(Math.abs(p-(Z.pull||0))/14000,.05,.30),rate:.78+.1*Math.random(),bus:'world'});Z.slack=s}Z.pull=p}
    // things that knock, creak and splash
    if(sim.bang>.3&&!(t<Z.knock)){const b=Math.min(1,sim.bang*.42);Z.knock=t+.11;Grit.knock(b,Z.part)||this.knock(b,Z.part)}sim.bang=0;if(wet>.8&&run>1.2&&!(Z.wet>.8)&&!(t<Z.splash)){Z.splash=t+1.2;const vol=Math.min(.8,.25+run*.09);Grit.hit('splash',vol*.8,.88+.26*Math.random())||this.play('splash',{vol,bus:'world'})}Z.wet=wet;
    // the winch leans into its load
    const W=sim.winch,k=clamp(W.T/(sim.P.winch||1),0,1);set('winch',W.on&&c.reel?.30+.10*k:0,(c.reel<0?1.18:1.05)-.34*k,.05);if(W.on&&k>.35&&!(t<Z.rope)&&Math.random()<dt*.9*k){Z.rope=t+2.2;this.play('rope',{vol:.16*k,rate:.85+.3*Math.random(),bus:'world'})}
    Z.deep=App.eyes?0:sim.wet;this.place(world,L,cab,dt,App.eyes||sim.ch.x,App.eyes?0:Math.hypot(...sim.ch.v))},
  knock(b,part){const soft=part==='tree',n=soft?'tree':b>.75?'crumple'+(1+Math.floor(Math.random()*2)):b>.3?'bang'+(1+Math.floor(Math.random()*3)):'thud'+(1+Math.floor(Math.random()*2));this.play(n,{vol:.22+.75*b,rate:.88+.24*Math.random(),pan:Math.random()*.5-.25,bus:'world'})},

  /* ---------- the place: birds and wind, rain on the leaves and on the roof, water you can walk toward ---------- */
  place(world,L,cab,dt,x,v=0,k=1){const Z=this.last,t=this.ac.currentTime,r=L.rain||0,s=L.flakes||0,fog=L.sky==='fog'||L.sky==='mist',hush=1-.75*Math.max(r,s*.8),name=(L.hour==='evening'||L.hour==='dusk')&&(world?.map||L.map)!=='snow'?'evening':AIRS[world?.map||L.map]||'forest',set=(n,g,q=1,a=.6)=>this.bed(n,g*k,q,a,'sky');
    if(this.here!==name){const was=this.here;this.here=name;if(was)this.bed(was,0,1,.8,'sky');this.stock(name)}
    if(world&&this.loops.has('fire'))set('fire',0);set(name,(cab?.34:.8)*hush);if(r){set('rain',r*(cab?.20:.62));set('roof',r*(cab?.85:.10),1,.3);if((Z.boom=(Z.boom??9)-dt)<0){Z.boom=20+40*Math.random();this.play('thunder'+(1+Math.floor(Math.random()*3)),{vol:.35+.4*Math.random(),rate:.8+.3*Math.random(),pan:Math.random()-.5,bus:'sky'})}}else{set('rain',0);set('roof',0)}
    const high=world?.sum&&x?clamp((x[1]-world.spots?.[0]?.y*.45)/14,0,1):0;set('wind',Math.max(s*.75,fog?.12:0,(world?.map==='snow'?.36:.20)*high,world?.map==='red'?.10:0)*(cab?.5:1),1,.9);set('cab',Math.min(.42,v*v*.0011)*(cab?1.3:.7),clamp(.7+v*.03,.7,1.4),.2);
    // the creek gets louder as you come up on it, and the faster it's running there the more it has to say. Still water doesn't say anything. With the truck in it up to the doors, you hear it through the floor
    if(world?.water!=null&&x&&(Z.look=(Z.look||0)-dt)<0){Z.look=.35;let d=40,X=0,Y=0;for(const q of[0,3,6,10,15,21,28])for(let i=0;i<(q?10:1)&&q<d;i++){const a=i/10*TAU+q;X=x[0]+Math.cos(a)*q;Y=x[2]+Math.sin(a)*q;if(world.isWater(X,Y))d=q}const o=d<30&&world.flow?.(X,Y,.4,Z.flow??=[0,0]),v=o?Math.hypot(o[0],o[1]):.6;Z.creek=d>30||v<.05?0:Math.pow(1-d/32,1.7)*Math.min(1.15,.25+1.25*v)}{const k=(world?.water!=null?(Z.creek||0):0)*(cab?.35+.3*(Z.deep||0):.75),up=clamp(((world?.rise||0)-.15)/.5,0,1);set('creek',k*(1-up),1,.5);set('river',Math.min(1,k*up*1.25),1,.5)}},
  // standing around: the opening and the garage
  camp(dt,L,fire){const a=this.ac;if(!a||a.state!=='running')return;this.tk=(this.tk||0)+dt;if(this.tk<.1)return;dt=this.tk;this.tk=0;this.place(null,L,false,dt,null,0,.6);this.bed('fire',fire?.62:0,1,.6,'sky')},
  leave(){Voice.stop();Voice.hold(false);this.stopEngine();this.still();this.here='';this.last={};if(this.ac){this.world.gain.cancelScheduledValues(0);this.world.gain.setTargetAtTime(1,this.ac.currentTime,.1)}Grit.leave();/* everything but the buttons and what you'd hear standing in the garage */const keep=['ui','camp','music','evening',AIRS[App.map]||'forest'];for(const n of[...this.bufs.keys()])if(this.lib?.[n]&&!keep.includes(n))this.shut(n)}
};
