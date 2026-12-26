/* What's pushing air into the engine, and what that sounds like. The engine itself is a recording (audio.js). This part is made live, because it follows the boost, and the
   boost depends on how you're driving.

   A turbo is two little fans on one shaft, so nearly everything you hear is how fast that shaft's turning: a whistle every turn, a higher one each time a blade goes by, and
   air going past. How fast it has to turn comes straight out of how much boost it's making and how big the wheel is. So a small one is high and quick, and a big one is lower
   and shows up late. A blower is geared to the crank. It lets go of a pocket of air every time a pair of lobes comes around, and a few hundred of those a second is a whine. */
"use strict";
const Wind={
  // the ones that came with the game are made out of the same choices as the ones you build, so those know what's on them too
  of(E){if(E.kind!=='gas'&&E.kind!=='diesel')return null;const D=E.kind==='diesel',kit=!!E.mods?.includes('turbo');let d=E.design;if(!d){if(!E.turbo&&!kit&&!/blown|blower|supercharged/i.test(E.name+' '+(E.source||'')))return null;d=Forge.tidy(Forge.from(E))}let A=AIRS_[d.air];
    if(!A.kind){if(!E.turbo&&!kit)return null;d={...d,air:'turbo',psi:D?14:8,size:clamp(E.hp/700,.12,.8)};A=AIRS_.turbo}
    const s=d.size,B=A.kind==='turbo'?null:Forge.blower(d),L=Forge.litres(d);return{kind:A.kind,n:A.twin?2:1,D,psi:d.psi,size:s,lag:A.kind==='turbo'?Forge.lag(d)||.6:0,own:!!E.design,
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
  constructor(S,A,to=S.world){this.A=A;const ac=this.ac=S.ac,g=(v,to)=>{const q=ac.createGain();q.gain.value=v;q.connect(to);return q},f=(type,hz,q,to)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=hz;b.Q.value=q;b.connect(to);return b};
    this.out=g(1,to);this.S=S;this.hz=20;this.psi=0;this.high=0;this.set=0;this.wob=[0,0];this.live=[];
    // the case it's bolted into takes the edge off
    this.soft=f('lowpass',A.kind==='turbo'?A.D?5600:4600:A.kind==='centrifugal'?8500:6000,.5,this.out);const into=A.kind==='roots'||A.kind==='screw'?f('peaking',A.kind==='roots'?760:1500,.9,this.soft):this.soft;if(into!==this.soft)into.gain.value=5;
    this.tones=Array.from({length:A.n},(_,i)=>{const o=ac.createOscillator();o.setPeriodicWave(Wind.wave(ac,A.kind));o.frequency.value=20;const v=g(0,into);o.connect(v);o.start();this.live.push(o);return{o,v}});
    // the air going past
    const n=ac.createBufferSource();n.buffer=S.noise;n.loop=true;this.band=f('bandpass',1800,.75,this.rush=g(0,this.out));n.connect(this.band);n.start(0,Math.random());this.live.push(n)}
  /* every frame. rpm and red: the engine. load: your foot, 0 to 1. psi: boost, if whoever's asking already knows. shut: the throttle's closed for a shift */
  step(dt,{rpm,red,load,psi,shut,off}){const A=this.A,ac=this.ac,t=ac.currentTime,x=clamp(rpm/red,0,1.2),k=(p,v,q=.035)=>p.setTargetAtTime(v,t,q);if(off){this.high=0;load=0;psi=0}
    if(A.kind==='turbo'){const was=this.psi;if(psi==null){const w=A.psi*clamp((x-.16-.12*A.size)/(.16+.22*A.size),0,1)*clamp(load*1.25-.12,0,1);psi=was+(w-was)*(1-Math.exp(-dt/(w>was?A.lag*Math.max(.35,1.55-1.15*x):.16)))}this.psi=psi;
      // foot off with boost in the pipe: it has to go somewhere
      this.high=Math.max(this.high*Math.exp(-dt/.5),psi);if(load<.16||shut){if(this.high>2.6&&this.armed&&!off){this.armed=false;this.lift(this.high);this.high=0}}else if(load>.42)this.armed=true;
      const spin=Math.hypot(Wind.tip(psi),38+165*x*(.22+.78*load)),want=spin/(Math.PI*A.wheel/1e3);this.hz+=(want-this.hz)*(1-Math.exp(-dt/(want>this.hz?.07+.10*A.size:.32+1.15*A.size)));const U=this.hz*Math.PI*A.wheel/1e3,a=Math.pow(clamp(U/330,0,1.35),2.3)*(A.D?1:.62)*(A.own?1:.8);
      this.tones.forEach((q,i)=>{this.wob[i]+=(Math.random()-.5)*.35*Math.sqrt(dt)-this.wob[i]*dt*1.6;const h=this.hz*(1+.016*(i?1:0)+.010*this.wob[i]);k(q.o.frequency,Math.max(18,h),.03);if(!(t<this.hold))k(q.v.gain,.080*a/Math.sqrt(A.n)*(1+.25*this.wob[i]))});
      const flow=x*(.18+.82*load)*(14.7+psi)/14.7;k(this.band.frequency,900+3300*clamp(U/360,0,1.2),.06);k(this.rush.gain,.055*Math.pow(clamp(flow/1.9,0,1.3),1.5)*(A.D?1:.7),.05);return}
    // geared to the crank. With your foot off, a valve lets it go around in circles, and it goes quiet
    const w=psi==null?A.psi*load*clamp(.35+.65*x,0,1):psi;this.psi+=(w-this.psi)*(1-Math.exp(-dt/.09));this.hz=Math.max(0,rpm/60*A.drive);const c=A.kind==='centrifugal',push=clamp(this.psi/12,0,1.4),q=this.tones[0];this.wob[0]+=(Math.random()-.5)*.3*Math.sqrt(dt)-this.wob[0]*dt*2;
    k(q.o.frequency,Math.max(5,this.hz*(1+.004*this.wob[0])),.028);k(q.v.gain,(c?.085*Math.pow(clamp(this.hz/750,0,1.3),1.2)*(.35+.65*push):(A.kind==='roots'?.105:.085)*Math.pow(clamp(this.hz/170,0,1.6),.8)*(.16+.84*push))*(off?0:1));
    k(this.band.frequency,700+(c?3600:1900)*x,.06);k(this.rush.gain,(off?0:.045)*Math.pow(x,1.4)*(.25+.75*push),.05);
    this.high=Math.max(this.high*Math.exp(-dt/.5),this.psi);if(c){if(load<.16||shut){if(this.high>3&&this.armed&&!off){this.armed=false;this.lift(this.high);this.high=0}}else if(load>.42)this.armed=true}}
  lift(psi){const p=clamp(psi/18,.12,1.25);if(this.A.D)this.flutter(p);else this.valve(p)}
  // a gas motor's throttle slams shut on it, so there's a valve to let it out. The factory ones send it back around and you hardly hear them
  valve(p){const ac=this.ac,t=ac.currentTime,A=this.A,loud=A.own?1:.45,n=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter(),h=ac.createBiquadFilter(),len=.10+.30*p*(.6+.8*A.big);n.buffer=this.S.noise;n.loop=true;n.playbackRate.value=.9+.2*Math.random();
    b.type='bandpass';b.Q.value=.55;b.frequency.setValueAtTime((A.own?5200:3000)*(1.15-.35*A.size),t);b.frequency.exponentialRampToValueAtTime((A.own?1900:1100)*(1.1-.3*A.size),t+len*2.2);h.type='highpass';h.frequency.value=420;
    const v=.20*Math.pow(p,.75)*loud;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.setValueAtTime(v,t+.02);g.gain.setTargetAtTime(v*.42,t+.03,len*.35);g.gain.setTargetAtTime(0,t+len,len*.33);
    // it chatters shut
    if(p>.35){let s=t+len*1.35,z=v*.16;for(let i=0;i<3;i++){g.gain.setTargetAtTime(z,s,.006);g.gain.setTargetAtTime(0,s+.022,.010);s+=.055+.012*i;z*=.62}}
    n.connect(b);b.connect(h);h.connect(g);g.connect(this.out);n.start(t,Math.random());n.stop(t+len*3+.6);n.onended=()=>g.disconnect()}
  // a diesel hasn't got a throttle to slam. The wheel keeps shoving air at an engine that quit taking it, so it stalls, burps, catches, and does it again, slower each time
  flutter(p){const ac=this.ac,t=ac.currentTime,A=this.A,N=Math.round(2+7*p*(.5+.8*A.size));if(N<3&&p<.3)return;const n=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter(),l=ac.createBiquadFilter();n.buffer=this.S.noise;n.loop=true;b.type='bandpass';b.Q.value=.8;b.frequency.setValueAtTime(1500-600*A.size,t);b.frequency.linearRampToValueAtTime(820-300*A.size,t+N*.07);l.type='lowpass';l.frequency.value=3600;
    let s=t+.03,rate=(25-9*A.size)*(.95+.1*Math.random()),v=.17*Math.pow(p,.8);g.gain.setValueAtTime(0,t);for(let i=0;i<N;i++){g.gain.setTargetAtTime(v,s,.005);g.gain.setTargetAtTime(v*.06,s+.34/rate,.16/rate);for(const q of this.tones){q.v.gain.setTargetAtTime(.012*p,s,.006);q.v.gain.setTargetAtTime(.05*p*Math.pow(.86,i),s+.5/rate,.10/rate)}s+=1/rate;rate*=.955;v*=.84}g.gain.setTargetAtTime(0,s,.03);
    this.hold=s;n.connect(b);b.connect(l);l.connect(g);g.connect(this.out);n.start(t,Math.random());n.stop(s+.3);n.onended=()=>g.disconnect()}
  stop(){const t=this.ac.currentTime;this.out.gain.setTargetAtTime(0,t,.14);for(const q of this.tones)q.o.frequency.setTargetAtTime(20,t,.5);for(const n of this.live)n.stop(t+1);this.live[0].onended=()=>this.out.disconnect()}
}
