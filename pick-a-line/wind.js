/* What's pushing air into the engine, and what that sounds like. The engine itself is a recording (audio.js). This part is made live, because it follows the boost, and the
   boost depends on how you're driving.

   A turbo is two little fans on one shaft, so nearly everything you hear is how fast that shaft's turning: a whistle every turn, a higher one each time a blade goes by, and
   air going past. How fast it has to turn comes straight out of how much boost it's making and how big the wheel is. So a small one is high and quick, and a big one is lower
   and shows up late. A blower is geared to the crank. It lets go of a pocket of air every time a pair of lobes comes around, and a few hundred of those a second is a whine.

   This half says how fast it's turning, how much air is packed in the pipe, and when that air has to get out. The other half is on the sound thread, at the bottom of mill.js, and makes the noise.
   Phones with no sound thread get a plainer version of it, at the bottom of this file. */
"use strict";
const Wind={
  // the ones that came with the game are made out of the same choices as the ones you build, so those know what's on them too
  of(E){if(E.kind!=='gas'&&E.kind!=='diesel')return null;const D=E.kind==='diesel',kit=!!E.mods?.includes('turbo');let d=E.design;if(!d){if(!E.turbo&&!kit&&!/blown|blower|supercharged/i.test(E.name+' '+(E.source||'')))return null;d=Forge.tidy(Forge.from(E))}let A=AIRS_[d.air];
    if(!A.kind){if(!E.turbo&&!kit)return null;d={...d,air:'turbo',psi:D?14:8,size:clamp(E.hp/700,.12,.8)};A=AIRS_.turbo}
    const s=d.size,B=A.kind==='turbo'?null:Forge.blower(d),L=Forge.litres(d);return{kind:A.kind,n:A.twin?2:1,D,psi:d.psi,size:s,lag:A.kind==='turbo'?Forge.lag(d)||.6:0,own:!!E.design,vent:E.design||kit?1:.55,
      wheel:A.kind==='turbo'?lerp(32,116,s)*(A.twin?.78:1):A.kind==='centrifugal'?B.wheel:0,drive:B?B.drive:0,big:clamp(L/7,.12,1)}},
  // tip speed it takes to make this much boost, in meters a second
  tip:psi=>Math.sqrt(Math.max(0,Math.pow((14.7+psi)/14.7,.2857)-1)*475400),
  // what one turn of each kind looks like to your ear: [times a turn, how much of it]
  VOICES:{turbo:[[1,.60],[2,.34],[3,.07],[4,.05],[5,.10],[6,.62],[7,.12],[12,.22]],centrifugal:[[1,.30],[2,.22],[3,.12],[5,.12],[6,.85],[7,.20],[12,.34],[18,.08]],
    // two rotors with three lobes each, and the gears that keep them from touching
    roots:[[1,.10],[2,.08],[3,.55],[6,1],[9,.30],[12,.52],[15,.12],[18,.28],[24,.17],[30,.12],[36,.05]],screw:[[1,.06],[4,.85],[5,.10],[8,.62],[12,.40],[16,.25],[20,.16],[24,.10],[28,.05]]},
  wave(ac,k){const M=ac._winds??=new Map();let w=M.get(k);if(!w){const l=this.VOICES[k],n=l.at(-1)[0]+1,re=new Float32Array(n),im=new Float32Array(n);l.forEach(([h,a],i)=>{const p=i*i*1.7+.4;re[h]=a*Math.cos(p);im[h]=a*Math.sin(p)});w=ac.createPeriodicWave(re,im,{disableNormalization:false});M.set(k,w)}return w}
};

/* One engine's worth of it, for as long as the engine's running */
class Breath{
  constructor(S,A,to=S.world){this.A=A;this.S=S;this.hz=20;this.psi=0;this.pipe=0;this.foot=this.open=0;this.gone=false;this.fell=0;this.rest=0;this.cut=false;this.v=null;this.q=[];this.wait=Promise.resolve(S.mill).then(got=>{if(!this.dead)this.v=got&&A.kind?new Blow(S,A,to):new Reed(S,A,to)}).catch(()=>{if(!this.dead)this.v=new Reed(S,A,to)})}
  /* every frame. rpm and red: the engine. load: your foot, smoothed out, 0 to 1. thr: how far open the throttle is this instant. ask: the pedal itself, which isn't the same thing when the game's finding the
     throttle for you. psi: boost, if whoever's asking already knows. shut: the throttle's closed for a shift */
  step(dt,{rpm,red,load,thr=load,ask=thr,psi,shut,off}){const A=this.A,x=clamp(rpm/red,0,1.2),T=A.kind==='turbo';if(off){load=thr=ask=0;psi=0;this.pipe=this.foot=this.open=0}
    if(psi==null){if(T){const w=A.psi*clamp((x-.16-.12*A.size)/(.16+.22*A.size),0,1)*clamp(load*1.25-.12,0,1),was=this.psi;psi=was+(w-was)*(1-Math.exp(-dt/(w>was?A.lag*Math.max(.35,1.55-1.15*x):.16)))}else{const w=A.psi*load*clamp(.35+.65*x,0,1);psi=this.psi+(w-this.psi)*(1-Math.exp(-dt/.09))}}this.psi=psi;
    this.vent(dt,thr,ask,psi,!!shut);const v=this.v;
    if(T){const spin=Math.hypot(Wind.tip(psi),38+165*x*(.22+.78*load)),want=spin/(Math.PI*A.wheel/1e3);this.hz+=(want-this.hz)*(1-Math.exp(-dt/(want>this.hz?.07+.10*A.size:.32+1.15*A.size)));const U=this.hz*Math.PI*A.wheel/1e3,flow=x*(.18+.82*load)*(14.7+psi)/14.7;
      v?.set(this.hz,.044*Math.pow(clamp(U/330,0,1.35),2.1)*(A.D?1:.75)*(.65+.35*A.vent),.055*Math.pow(clamp(flow/1.9,0,1.3),1.5)*(A.D?1:.8),900+3300*clamp(U/360,0,1.2),clamp(psi/12,0,1.4));return}
    // geared to the crank. With your foot off, a valve lets the air go around in circles, and it goes quiet
    this.hz=Math.max(0,rpm/60*A.drive);const c=A.kind==='centrifugal',push=clamp(psi/12,0,1.4);
    v?.set(this.hz,off?0:c?.068*Math.pow(clamp(this.hz/750,0,1.3),1.2)*(.35+.65*push):(A.kind==='roots'?.060:.056)*Math.pow(clamp(this.hz/170,0,1.6),.8)*(.16+.84*Math.min(1,push*1.25)),off?0:.045*Math.pow(x,1.4)*(.25+.75*push),700+(c?3600:1900)*x,push)}
  /* When the air has to get out. pipe is how many psi are packed between the wheel and the throttle. It fills behind the boost, and the moment the throttle shuts on it, it all has to go somewhere.
     You letting go of the pedal always counts, however far down it was. So does a shift. When the game eases the throttle shut under a foot that hasn't moved (that's how it holds a speed), it has to stay shut a
     moment first, or every bump would set it off */
  vent(dt,thr,ask,psi,shut){const was=this.foot,wide=this.open,easing=ask<this.last-dt*2;this.last=ask;this.foot=Math.max(ask,was*Math.exp(-dt/.3));this.open=Math.max(thr,wide*Math.exp(-dt/.3));this.rest-=dt;if(this.live&&(this.live-=dt)>0&&thr>.3&&ask>.3&&!shut){this.live=0;this.say('take',0)}
    const let_=was-ask>.10&&ask<was*.6&&(ask<.1||!easing),shift=shut&&!this.cut,fall=!shut&&ask>.1&&wide>.22&&thr<.06;this.cut=shut;this.fell=fall?this.fell+dt:0;
    if(this.gone){if(thr>.06&&!shut&&!let_)this.gone=false;else{this.pipe=0;return}}
    if(let_||shift||this.fell>.14&&this.rest<0){const p=this.pipe;if(let_)this.foot=ask;this.gone=true;this.pipe=this.fell=0;if(p>.35){this.rest=1.4;this.lift(p,let_&&ask<.1||shift)}return}
    this.pipe+=(psi-this.pipe)*(1-Math.exp(-dt/(psi>this.pipe?.07+.25*this.A.size:.35)))}
  /* all: the throttle's all the way shut. A gas motor's plate slams on the air, and that pulls a valve open to let it out. Under a few psi, or with the throttle only part shut, there isn't enough to open it, and the air
     goes back out through the wheel instead: the wheel stalls, burps, catches and stalls again, a little slower every time. That's flutter. A diesel hasn't got a plate or a valve, so it's always that.
     A blower has a flap that sends the air back around, and all you hear is a sigh */
  lift(psi,all){const A=this.A,p=clamp(.08+psi/18,0,1.25);if(A.kind==='roots'||A.kind==='screw')return this.say('sigh',p);if(A.D)return this.say('flutter',all?p:p*.7);const k=all?clamp((psi-2)/3,0,1):0;if(k)this.say('valve',p*(.6+.4*k));if(k<1)this.say('flutter',p*(1-k)*(all?1:.8))}
  // back on the gas, and the wheel's got its bite again: whatever was still fluttering stops
  say(what,p){this.live=what==='take'?0:2.5;this.v?.[what](p)}
  stop(){this.dead=true;this.v?.stop()}
}

/* the sound thread's half, from this side */
class Blow{
  constructor(S,A,to){const ac=this.ac=S.ac;this.out=ac.createGain();this.out.connect(to);this.n=new AudioWorkletNode(ac,'blow',{numberOfInputs:0,outputChannelCount:[1],processorOptions:{kind:A.kind,n:A.n,D:A.D,size:A.size,big:A.big,vent:A.vent}});this.n.connect(this.out);this.m=new Float32Array(5)}
  set(hz,tone,rush,at,push){const m=this.m;m[0]=hz;m[1]=tone;m[2]=rush;m[3]=at;m[4]=push;this.n.port.postMessage(m)}
  valve(p){this.n.port.postMessage(['valve',p])}flutter(p){this.n.port.postMessage(['flutter',p])}sigh(p){this.n.port.postMessage(['sigh',p])}take(){this.n.port.postMessage(['take',0])}
  stop(){const t=this.ac.currentTime;this.out.gain.setTargetAtTime(0,t,.14);setTimeout(()=>{this.n.port.postMessage('off');this.n.disconnect();this.out.disconnect()},1100)}
}

/* the same thing out of the parts every phone has. Only for when there's no sound thread */
class Reed{
  constructor(S,A,to){this.A=A;const ac=this.ac=S.ac,g=(v,to)=>{const q=ac.createGain();q.gain.value=v;q.connect(to);return q},f=(type,hz,q,to)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=hz;b.Q.value=q;b.connect(to);return b};
    this.out=g(1,to);this.S=S;this.wob=[0,0];this.live=[];
    // the case it's bolted into takes the edge off
    this.soft=f('lowpass',A.kind==='turbo'?A.D?5600:4600:A.kind==='centrifugal'?8500:6000,.5,this.out);const into=A.kind==='roots'||A.kind==='screw'?f('peaking',A.kind==='roots'?760:1500,.9,this.soft):this.soft;if(into!==this.soft)into.gain.value=5;
    this.tones=Array.from({length:A.n},(_,i)=>{const o=ac.createOscillator();o.setPeriodicWave(Wind.wave(ac,A.kind));o.frequency.value=20;const v=g(0,into);o.connect(v);o.start();this.live.push(o);return{o,v}});
    // the air going past
    const n=ac.createBufferSource();n.buffer=S.noise;n.loop=true;this.band=f('bandpass',1800,.75,this.rush=g(0,this.out));n.connect(this.band);n.start(0,Math.random());this.live.push(n)}
  set(hz,tone,rush,at){const t=this.ac.currentTime,k=(p,v,q)=>p.setTargetAtTime(v,t,q);this.tones.forEach((q,i)=>{this.wob[i]+=(Math.random()-.5)*.06-this.wob[i]*.05;k(q.o.frequency,Math.max(5,hz*(1+.005*(i?1:0)+.010*this.wob[i])),.03);if(!(t<this.hold))k(q.v.gain,tone/Math.sqrt(this.A.n)*(1+.25*this.wob[i]),.035)});k(this.band.frequency,at,.06);k(this.rush.gain,rush,.05)}
  sigh(p){this.valve(p*.4)}
  take(){}
  valve(p){const ac=this.ac,t=ac.currentTime,A=this.A,loud=A.vent,n=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter(),h=ac.createBiquadFilter(),len=.10+.30*p*(.6+.8*A.big);n.buffer=this.S.noise;n.loop=true;n.playbackRate.value=.9+.2*Math.random();
    b.type='bandpass';b.Q.value=.55;b.frequency.setValueAtTime((A.vent>.9?5200:3000)*(1.15-.35*A.size),t);b.frequency.exponentialRampToValueAtTime((A.vent>.9?1900:1100)*(1.1-.3*A.size),t+len*2.2);h.type='highpass';h.frequency.value=420;
    const v=.20*Math.pow(p,.75)*loud;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.setValueAtTime(v,t+.02);g.gain.setTargetAtTime(v*.42,t+.03,len*.35);g.gain.setTargetAtTime(0,t+len,len*.33);
    // it chatters shut
    if(p>.35){let s=t+len*1.35,z=v*.16;for(let i=0;i<3;i++){g.gain.setTargetAtTime(z,s,.006);g.gain.setTargetAtTime(0,s+.022,.010);s+=.055+.012*i;z*=.62}}
    n.connect(b);b.connect(h);h.connect(g);g.connect(this.out);n.start(t,Math.random());n.stop(t+len*3+.6);n.onended=()=>g.disconnect()}
  // the same notes as the sound thread's (FLUTTER in mill.js): each one swells, sags and runs into the next
  flutter(p){const ac=this.ac,t=ac.currentTime,A=this.A,n=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter(),l=ac.createBiquadFilter();n.buffer=this.S.noise;n.loop=true;b.type='bandpass';b.Q.value=3;l.type='lowpass';l.frequency.value=3200;
    let s=t+.03,rate=10.5*(1.18-.42*A.size),hz=1350*(1.25-.6*A.size),P=p;g.gain.setValueAtTime(0,t);b.frequency.setValueAtTime(hz,t);for(let i=0;P>.03&&i<16;i++){const T=(.92+.16*Math.random())/rate,v=.34*Math.pow(P,.62)*(i&&Math.random()<.2?.5:1),f=hz*(.94+.12*Math.random());b.frequency.setTargetAtTime(f*1.1,s,.012);b.frequency.setTargetAtTime(f*.88,s+.03,T*.4);g.gain.setTargetAtTime(v,s,.013);g.gain.setTargetAtTime(v*.18,s+.04,T*.28);
      for(const q of this.tones){q.v.gain.setTargetAtTime(.022*p,s,.015);q.v.gain.setTargetAtTime(.045*p*Math.pow(.86,i),s+.5*T,.3*T)}s+=T;rate*=1.022;hz*=.965;P*=.80}g.gain.setTargetAtTime(0,s,.05);
    this.hold=s;n.connect(b);b.connect(l);l.connect(g);g.connect(this.out);n.start(t,Math.random());n.stop(s+.4);n.onended=()=>g.disconnect()}
  stop(){const t=this.ac.currentTime;this.out.gain.setTargetAtTime(0,t,.14);for(const q of this.tones)q.o.frequency.setTargetAtTime(20,t,.5);for(const n of this.live)n.stop(t+1);this.live[0].onended=()=>this.out.disconnect()}
}
