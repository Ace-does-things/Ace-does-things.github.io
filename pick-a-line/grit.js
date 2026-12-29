/* What's under the tires, and what the truck has to say about it.
   sound/grit-*.mp4 has minutes of tires on every kind of ground, and none of it's a loop. This half looks the truck over about thirty times a second and says what each corner is on,
   how fast it's rolling, how hard it's pressing and how much it's slipping. The other half is on the sound thread, at the bottom of mill.js, and does the playing.
   A kind of ground opens when a tire first touches it and closes a while after the last one's left. dev/sound/grit.py makes the files. */
"use strict";
const Grit={node:null,plain:false,desk:{},turn:Promise.resolve(),files:new Map(),bags:{},q:[],c:Array.from({length:7},()=>({K:null,v:0,g:0,s:0,p:0,pan:0,mean:1,up:0,t:0,x:0,z:0,near:1,size:1})),sp:[],M:null,
  // each kind of ground. roll: what's rolling on it like, and how loud. bits: what breaks under a tire, how loud, and every how many meters (under zero: evenly, like boards).
  // spin: what a tire slipping on it does. fling: how much of it comes up and hits the truck
  kinds(){return this.K??={
    [GRAVEL]:{roll:['gravel',1.15],bits:['gravel',.5,.055],spin:['gravel',1.1],fling:1},[DIRT]:{roll:['dirt',.85],bits:['dirt',.42,.09],spin:['dirt',1.05],fling:.35},[ROCK]:{roll:['rock',.85],bits:['rock',.48,.09],spin:['rock',.8],stone:1},
    [SAND]:{roll:['sand',.95],spin:['sand',1.1]},[DUFF]:{roll:['duff',.75],bits:['duff',.36,.09],spin:['dirt',.85],fling:.12,sticks:1},[MUD]:{roll:['mud',.95],bits:['mud',.5,.10],spin:['mud',1.3],mud:1},
    [SNOW]:{roll:['snow',1.1],bits:['snow',.48,.10],spin:['snow',1]},[ICE]:{roll:['snow',.5],bits:['ice',.4,.10],spin:['ice',.9]},[WOODS]:{roll:['wood',.85],bits:['wood',.5,-.27],spin:['rock',.65],boards:1},
    [CONCRETE]:{roll:['concrete',.6],bits:['rock',.14,.3],spin:['rock',.7]},[GRASS]:{roll:['grass',.8],bits:['grass',.34,.10],spin:['dirt',.85],fling:.05,sticks:.25},water:{roll:['water',1.05]}}},
  // what a drive starts out needing, map by map, so the first few feet aren't quiet
  FIRST:{burn:['gravel','dirt'],granite:['gravel','rock'],idaho:['gravel','duff'],forest:['gravel','duff'],open:['gravel','duff'],yard:['dirt','gravel'],red:['rock','sand'],snow:['snow','gravel']},
  WHERE:{ping:'truck',spray:'truck',clunk:'truck',stop:'truck',thump:'truck',squeak:'truck',chirp:'truck',groan:'truck',rattle:'truck',tools:'truck',knock:'truck',snap:'truck',flick:'truck',scratch:'truck',slide:'rock',splat:'mud',beam:'wood',splash:'water'},

  /* ---------- opening and closing ---------- */
  async start(){const S=Sound,ac=S.ac;if(!ac||this.ac===ac)return;this.ac=ac;this.files.clear();this.last=-9;for(const c of this.c){c.g=c.s=c.v=0;c.rb=c.sb=-1}
    const got=await S.mill;if(this.ac!==ac)return;if(this.plain=!got)return S.stock('ground');const n=this.node=new AudioWorkletNode(ac,'grit',{numberOfInputs:0,numberOfOutputs:2,outputChannelCount:[2,2]});n.connect(S.world,0);n.connect(S.low,1);this.M=new Float32Array(141);
    const[a='gravel',...l]=this.FIRST[App.map]||[];return Promise.all([a,'truck',...l].map(n=>this.open(n)))},
  leave(){this.ac=null;this.files.clear();this.sp.length=this.q.length=0;if(this.plain)Sound.shut('ground');const n=this.node;this.node=null;if(n){n.port.postMessage('off');n.disconnect()}},
  list(){return this.index??=fetch('sound/grit.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(I=>this.I=I).catch(e=>{this.index=null;throw e})},
  open(n){const ac=this.ac;let f=this.files.get(n);if(f||!this.node)return f?.job;let i=0;for(const o of this.files.values())i=Math.max(i,o.i+1);f={i,n,ok:false,t:ac.currentTime};this.files.set(n,f);
    return f.job=this.turn=this.turn.then(()=>this.read(n,f,ac)).catch(e=>{console.warn('ground sound',n,e?.message||e);setTimeout(()=>{if(this.files.get(n)===f)this.files.delete(n)},2e4)})},
  // Unpacked it's twice as big as what's kept, so it comes off the tape eight seconds at a time (tape.js), one file after another, and never holds up a frame.
  // It's unpacked at the speed it was made at, a third to a half less to hold on to than at the phone's own, and kept as short whole numbers
  async read(n,f,ac){if(this.files.get(n)!==f)return;const I=(await this.list())[n],r=await fetch('sound/grit-'+n+'.mp4');if(!r.ok)throw Error(r.status);const raw=await r.arrayBuffer(),want=I.hz||32000,S=8;let pcm,hz;
    const put=(d,from,at,k)=>{for(let i=0;i<k;i++){const v=d[from+i]*32767;pcm[at+i]=v>32767?32767:v<-32767?-32767:v}};
    try{const T=new Tape(this.desk[want]??=new(window.OfflineAudioContext||webkitOfflineAudioContext)(1,1,want),raw);hz=T.rate;pcm=new Int16Array(T.n*1024);
      for(let p=0;p<T.end;p+=S){const q=Math.min(p+S,T.end),c=await T.piece(p,q),d=c.b.getChannelData(0),from=Math.round((p-c.at)*hz),at=Math.round(p*hz);if(this.files.get(n)!==f)return;if(c.b.sampleRate!==hz||Math.abs(c.b.duration-c.long)>.25)throw Error('odd piece');put(d,from,at,Math.min(d.length-from,pcm.length-at,Math.round((q-p)*hz)))}}
    catch{const b=await Tape.unpack(ac,raw),d=b.getChannelData(0);hz=b.sampleRate;pcm=new Int16Array(d.length);for(let i=0;i<d.length;i+=196608){put(d,i,i,Math.min(196608,d.length-i));await new Promise(r=>setTimeout(r))}}
    if(this.ac!==ac||this.files.get(n)!==f)return;
    // the same tick at .03 s that every library file starts with, to find where this phone's decoder put zero
    const N=pcm.length;let m=0,k=0;for(let i=0;i<.15*hz;i++){const a=Math.abs(pcm[i]);if(a>m){m=a;k=i}}
    this.node.port.postMessage({i:f.i,pcm,hz,zero:m>9800?k-.03*hz:0,roll:I.roll,spin:I.spin,bits:I.bits},[pcm.buffer]);f.mb=N*2e-6;f.ok=true},
  // which number a kind of ground goes by, or -1 while it's still opening. Asking for it is what opens it
  at(n,t){if(!this.node)return-1;const f=this.files.get(n);if(!f){this.open(n);return-1}f.t=t;return f.ok?f.i:-1},
  // open what's coming up before a tire gets there: a truck length ahead, and wherever it'll be in three seconds
  ahead(sim,world,t){const{x,v,R}=sim.ch,K=this.K,back=v[0]*R[2]+v[2]*R[8]<-.3?-1:1;for(const[a,b]of[[x[0]+R[2]*7*back,x[2]+R[8]*7*back],[x[0]+v[0]*3,x[2]+v[2]*3]]){if(world.water!=null&&world.isWater(a,b))this.at('water',t);const u=world.surface?.(a,b),k=sim.white>.6&&u!==WOODS?K[SNOW]:K[u];if(k){this.at(k.roll[0],t);if(k.bits)this.at(k.bits[0],t)}}},
  // hold on to about 15 MB. Past that, whatever no tire's touched for the longest goes
  tidy(t){let mb=0,old=null;for(const f of this.files.values()){mb+=f.mb||0;if(f.ok&&f.n!=='truck'&&t-f.t>8&&(!old||f.t<old.t))old=f}if(old&&mb>15){this.files.delete(old.n);this.node?.port.postMessage({i:old.i,gone:true})}},

  /* ---------- one-offs ---------- */
  // one of these, never the same one twice in a row. False if it isn't open yet, so whoever asked can do something else
  hit(g,vol,rate=1,pan=0,inside=0){if(this.plain){const l=this.OLD[g];if(!l)return false;if(vol>=.012)Sound.play(l[Math.random()*l.length|0],{vol:vol*1.5,rate,pan,bus:'world'});return true}const n=this.WHERE[g],i=this.ac?this.at(n,this.ac.currentTime):-1,l=i>=0&&this.I?.[n].hits[g];if(!l||App.re)return false;if(vol<.012||this.q.length>7)return true;
    let b=this.bags[g];if(!b?.length){const was=this.was_?.[g];b=this.bags[g]=l.map((_,k)=>k).sort(()=>Math.random()-.5);if(b.length>1&&b.at(-1)===was)b.reverse()}const k=b.pop();(this.was_??={})[g]=k;this.q.push([i,l[k][0],l[k][1],vol,rate,pan,inside]);return true},
  // the frame and the body hitting something. A small one comes off a pile of different knocks. A bigger one brings something off the pile along with it, and still gets its own bang from audio.js
  knock(b,part){const r=Math.random(),vol=.22+.75*b,pan=Math.random()*.5-.25;if(part==='tree')return false;if(b<=.3&&r<.7)return this.hit(r<.4?'stop':'thump',vol*.68,(.88+.24*Math.random())*(.8+.4*r),pan);if(b>.2&&r<.6)this.hit(r<.35?'knock':'tools',vol*.3,.7+.5*Math.random(),pan);return false},

  /* ---------- thirty times a second ---------- */
  // T: the trailer, if there's one on the ball. Hands back what the rest of the sound needs to know: how fast it's rolling, how deep in water, and what the tracks are up to
  step(sim,T,cab,dt,t,cam,world){const K=this.kinds(),C=this.c,out=this.out??={},N=sim.wheels.length+(T?T.wheels.length:0),mean=(sim.P.total+(T?T.P.total:0))*GRAV/N,q=this.q,R=sim.ch.R,E=cam.matrixWorld.elements,side=(E[0]*R[0]+E[1]*R[3]+E[2]*R[6])*(cab?.55:.38),damp=sim.damp||0,any=p=>Math.random()<p*dt,rnd=Math.random;
    let run=0,wet=0,clack=0,belts=0;for(const c of C){c.g=c.s=c.v=c.n=c.top=0;c.was=c.K;c.K=null}
    for(let j=0;j<2;j++){const S=j?T:sim;if(S)for(const w of S.wheels){if(w.air>.05)continue;const o=w.ax.a.wheel,v=Math.abs(w.om)*(o.belt?.drive||o.R),x=w.c[0],z=w.c[2],p=Math.min(1.8,w.N/mean),f=p*clamp(o.wid/.32,.7,1.6)/N*4,c=C[j*4+(!j&&w.ax.a.z<=0?2:0)+(w.side>0?1:0)];
      const under=world.water!=null&&w.c[1]-o.R<world.level(x,z)-.02&&world.isWater(x,z);run+=v/N;if(o.belt){clack+=v;belts++}if(under)wet+=f*Math.min(1,.12+v*.35);
      c.n+=p;c.v=Math.max(c.v,v);c.s=Math.max(c.s,w.slip-loosely(w,.10));if(f>c.top){c.top=f;c.x=x;c.z=z;c.K=under?K.water:sim.white>.6&&w.surf!==WOODS?K[SNOW]:K[w.surf]||K[DIRT];c.size=clamp(Math.pow(.32/o.wid,.12)*Math.pow(.42/o.R,.25),.84,1.14)}c.g+=f;const cx=E[12]-x,cy=E[13]-w.c[1],cz=E[14]-z;c.d=Math.sqrt(cx*cx+cy*cy+cz*cz)}}
    out.run=run;out.wet=wet;out.clack=clack;out.belts=belts;if(!this.node&&!this.plain)return out;if((this.look=(this.look||0)-dt)<0){this.look=.4;this.ahead(sim,world,t);this.tidy(t)}
    let d0=99;for(const c of C)if(c.K)d0=Math.min(d0,c.d);const M=this.M;if(M)M.fill(0,0,85);
    for(let i=0;i<6;i++){const c=C[i],k=c.K;c.pan=(i&1?1:-1)*side;if(!k){c.up+=dt;c.mean+=(0-c.mean)*.1;if(M)M[1+i*12]=M[2+i*12]=M[3+i*12]=-1;continue}
      const v=c.v,s=c.s,fast=clamp((v-1)/7,0,1),near=1/(1+(c.d-d0)*.35),slip=clamp((s-.3)/2.4,0,1.2)*Math.min(1.3,c.n),
        // no two spots are quite alike. This is how rough it is right where the tire is, 0 to 1, and it changes over the next few truck lengths
        rough=.5+.5*Math.sin(c.x*.19+1.7*Math.sin(c.z*.11))*Math.cos(c.z*.23+1.3*Math.sin(c.x*.07)),soak=damp>.45&&(k===K[DIRT]||k===K[GRASS]||k===K[DUFF])?K[MUD]:null,go=v+Math.min(6,s*.6);
      // both tires on this side on the same thing? Then it's one sound. Two of them at once is only a blur
      let g=Math.min(2,c.g);if(i<2&&C[i+2].K===k)g=0;else if((i===2||i===3)&&C[i-2].K===k)g=Math.hypot(g,Math.min(2,C[i-2].g)*.8);
      const roll=k===K.water?g*Math.min(1,.12+v*.35):g*Math.min(1.2,Math.pow(v/6.5,.7))*(.58+.84*rough),bits=(soak||k).bits,crunch=bits?near*Math.min(2.2,c.g)*go/(go+.3)*(1-.45*clamp((go-1.5)/7,0,1))*(.5+rough):0;
      const rb=this.at(k.roll[0],t),bb=bits&&crunch>.01?this.at(bits[0],t):-1,sb=k.spin&&(slip>.01||damp>.3)?this.at(k.spin[0],t):-1,spin=k.spin?(slip+(k.fling&&damp>.3?.16*(damp-.3)*roll:0))*k.spin[1]:0;if(rb>=0)c.rb=rb;if(sb>=0)c.sb=sb;
      if(M){const o=1+i*12;M[o]=c.rb;M[o+1]=bb;M[o+2]=c.sb;M[o+3]=roll*k.roll[1];M[o+4]=bb<0?0:crunch*bits[1];M[o+5]=spin;M[o+6]=go;M[o+7]=fast;M[o+8]=rough;M[o+9]=clamp(c.pan,-1,1);M[o+10]=c.size*(1-.05*damp);M[o+11]=bits?bits[2]:1}
      c.roll=roll;c.spin=spin;
      /* ---- what the ground does to the truck, and what the truck does to the ground */
      const pan=clamp(c.pan+(rnd()-.5)*.5,-1,1),was=c.mean;c.mean+=(c.n-c.mean)*(1-Math.exp(-dt*5));
      // a tire coming back down, or taking the weight all at once
      if(t>c.t){const fell=c.up>.09?.10+Math.min(.4,c.up*.7):0,jolt=c.n-was-.42,h=Math.max(fell,jolt>0&&go>.3?.05+jolt*.24:0);if(h){c.t=t+.16+.2*rnd();this.hit(rnd()<.72?'thump':'clunk',Math.min(.5,h),c.size*(.84+.3*rnd()),c.pan);if(k.stone&&rnd()<.4)this.hit('knock',h*.6,.7+.4*rnd(),pan)}}c.up=0;
      // stones coming up off the tread and finding steel
      if(k.fling){const u=k.fling*(1-.5*damp),a=Math.max(0,v-3.2)*.17+Math.max(0,s-.8)*.5;if(a&&any(a*u))this.hit('ping',(.05+.42*Math.pow(rnd(),2.6))*(cab?1.2:1),.72+.7*rnd(),pan);if(s>2.2&&any(.9*u))this.hit('spray',.05+.10*Math.min(1,(s-2)/4),.85+.3*rnd(),pan)}
      if(k.stone||k===K[GRAVEL]){const loose=k.stone||.4;if(go>.15&&any(loose*(.10*Math.min(3,v)+.5*slip)))this.hit('knock',(.04+.14*rnd()*rnd())*Math.min(1.5,c.n),.65+.7*rnd(),pan);if(k.stone&&slip>.25&&any(.22*slip))this.hit('slide',.04+.10*rnd(),.8+.4*rnd(),pan)}
      if(k.sticks&&v>.12){const m=Math.min(6,v)*k.sticks;if(any(m*.16))this.hit('snap',.03+.20*Math.pow(rnd(),2),.75+.5*rnd(),pan);if(any(m*.12))this.hit('flick',.03+.12*rnd()*rnd(),.7+.6*rnd(),pan);if(any(m*.02))this.hit('scratch',.03+.06*rnd(),.8+.4*rnd(),pan*1.6)}
      if((k.mud||soak)&&any(Math.max(0,s-.6)*.9+Math.max(0,v-2.5)*.14))this.hit('splat',(.03+.20*Math.pow(rnd(),2))*(cab?1.2:1),.75+.5*rnd(),pan);
      if(k.boards&&v>.1&&c.n>.4&&any(.35))this.hit('beam',(.04+.12*rnd())*Math.min(1.4,c.n),.75+.4*rnd(),pan);
      if(k===K.water&&v>2.2&&any(.5))this.hit('splash',.04+.02*v,.9+.4*rnd(),pan)}
    /* ---- springs, frame and everything that's loose */
    let twist=0;const P=this.sp;sim.springs.forEach((s,i)=>{const o=P[i]??={s:s.s,v:0,top:0,t:0,on:0},v=(s.s-o.s)/dt,a=Math.abs(v);o.s=s.s;twist+=a;const end=s.s>s.up-.03?1:-s.s>s.down-.006?-1:0,pan=s.side*side*1.2;
      if(end&&end!==o.on&&a>.10&&t>o.t){o.t=t+.25;this.hit(end>0?'stop':'clunk',end>0?clamp(a*.36,.06,.5):clamp(a*.2,.03,.22),.84+.3*rnd(),pan)}o.on=end;
      // everything between the axle and the frame has a little slack in it, and it shows when a spring changes its mind in a hurry
      if(v*o.v<0){if(o.top>.45&&t>o.t&&rnd()<.6){o.t=t+.2;this.hit('clunk',Math.min(.13,(o.top-.3)*.13),.85+.45*rnd(),pan)}o.top=0}o.top=Math.max(o.top,a);o.v=v});
    const leaf=sim.P.axles[0]?.susp.type.startsWith('leaf')||sim.P.axles.some(a=>a.susp.type.startsWith('leaf'));if(twist>.3&&run<3&&!(t<this.sq)&&any(1.2+twist)){this.sq=t+(leaf?1:2.6)+rnd()*3;this.hit(rnd()<(leaf?.8:.5)?'squeak':'chirp',(leaf?.075:.035)*Math.min(1.6,twist)*(.6+.7*rnd()),.72+.5*rnd(),rnd()*.8-.4)}
    const tw=sim.tw||0,bend=Math.abs(tw-(this.tw??tw))/dt;this.tw=tw;if(bend>.02&&!(t<this.gr)&&any(1.5)){this.gr=t+4+8*rnd();this.hit('groan',Math.min(.2,.05+bend*1.2),.75+.4*rnd(),rnd()*.4-.2)}
    const up=sim.ch.v[1],g=Math.abs(up-(this.vy??up))/dt/GRAV;this.vy=up;if(g>.42&&!(t<this.rt)){this.rt=t+.12+.25*rnd();const h=(g-.3)*(.5+.7*rnd());if(cab)this.hit('rattle',Math.min(.26,h*.17),.85+.35*rnd(),rnd()*.8-.4,1);if(rnd()<(cab?.35:.7))this.hit('tools',Math.min(.2,h*.12),.85+.35*rnd(),rnd()*.4-.2)}
    // the bottom of it dragging
    const rub=Math.max(sim.scrape,T?T.scrape*.85:0),drag=rub>.05?Math.min(1.7,rub*rub*2.1):0,truck=drag?this.at('truck',t):-1;this.drag=drag;if(M){const o=73;M[o]=truck;M[o+1]=M[o+2]=-1;M[o+3]=truck<0?0:drag;M[o+7]=.6;M[o+8]=rub;M[o+10]=.72+.4*rub}
    if(this.plain)return this.plainly(),out;M[0]=q.length;for(let i=0;i<q.length;i++)for(let j=0;j<7;j++)M[85+i*7+j]=q[i][j];this.node.port.postMessage(M);q.length=0;return out},
  // no sound thread on this one. The short loops the game used to have, and a few old knocks, stand in
  OLD:{clunk:['clunk1','clunk2'],stop:['thud1','thud2'],thump:['thud1','thud2'],squeak:['creak1','creak2','creak3'],chirp:['creak1','creak3'],snap:['snap'],splash:['splash'],duff:'dirt',wood:'dirt',concrete:'rock',ice:'snow'},
  plainly(){const L=this.lv??={},up=(k,v)=>{if(v)L[k]=Math.hypot(L[k]||0,v)};for(const k in L)L[k]=0;for(let i=0;i<6;i++){const c=this.c[i],k=c.K;if(!k)continue;const n=k.roll[0];up(this.OLD[n]||n,c.roll*k.roll[1]*.4);if(k.spin)up(k.stone||k===this.K[ICE]?'spin_rock':'spin_dirt',c.spin*.22)}
    up('scrape',this.drag*.29);const q=clamp(.72+this.out.run*.075,.7,1.5);for(const k in L)if(L[k]||Sound.loops.has(k))Sound.bed(k,Math.min(.7,L[k]),q,.09)}
};
