/* Runs an engine. Each one was recorded at a handful of speeds, with your foot off, part way in, and down, and every recording is a whole number of turns
   of the crank. This keeps track of where the crank is and reads all of them at that same place, so the ones on either side of the speed you're at stay in
   step while they cross over. It lives on the sound thread, so a busy frame can't make an engine stutter. */
class Mill extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'rpm',defaultValue:0,minValue:0,maxValue:30000,automationRate:'k-rate'},{name:'load',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},{name:'miss',defaultValue:0,minValue:0,maxValue:12,automationRate:'k-rate'}]}
  constructor(){super();this.p=Math.random()*40;this.r=0;this.wob=0;this.port.onmessage=e=>{const d=e.data;if(d==='off'){this.off=true;return}this.pcm=d.pcm;this.cyl=d.cyl||0;this.hole=1;this.R=d.speeds;this.at=d.at;this.w=new Float32Array(d.at.length);this.to=new Float32Array(d.at.length)}}
  process(_,outs,q){if(this.off)return false;const o=outs[0][0];if(!o||!this.pcm)return true;const R=this.R,n=R.length,len=o.length,D=this.pcm,A=this.at,to=this.to,w=this.w;
    let rpm=q.rpm[0];if(rpm<20){o.fill(0);this.r=rpm;return true}
    // an engine hunts a little when it's only just ticking over
    this.wob+=(Math.random()-.5)*.06-this.wob*.012;rpm*=1+.010*this.wob*Math.min(1,Math.max(0,1.7-rpm/R[0]));
    let i=0;while(i<n-2&&rpm>R[i+1])i++;const k=Math.min(1,Math.max(0,Math.log(rpm/R[i])/Math.log(R[i+1]/R[i]))),l=q.load[0],h=l<.36?l/.36:1+(l-.36)/.64,j=h>=1?1:0,m=Math.min(1,h-j);
    // near neighbors are nearly the same sound, so their levels nearly add straight. sq puts back what little goes missing in between
    const a=[(1-k)*(1-m),(1-k)*m,k*(1-m),k*m],sq=1/Math.sqrt(.86+.14*(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]+a[3]*a[3]));to.fill(0);to[i*3+j]=a[0]*sq;to[i*3+j+1]=a[1]*sq;to[i*3+3+j]=a[2]*sq;to[i*3+4+j]=a[3]*sq;
    if(!this.r)this.r=rpm;const s0=this.r/120/sampleRate,s1=rpm/120/sampleRate,ds=(s1-s0)/len;o.fill(0);
    for(let c=0;c<A.length;c++){const g0=w[c],g1=g0+(to[c]-g0)*.4;w[c]=g1<1e-5&&!to[c]?0:g1;if(g0<1e-5&&g1<1e-5)continue;const[st,ln,N,g]=A[c],v=g/32768,per=ln/N,dg=(g1-g0)*v/len;let G=g0*v,p=this.p,s=s0,x=(p%N)*per;
      for(let f=0;f<len;f++){const b=x|0,t=x-b,y=st+b,d0=D[y-1],d1=D[y],d2=D[y+1],d3=D[y+2],c1=.5*(d2-d0),c2=d0-2.5*d1+2*d2-.5*d3,c3=.5*(d3-d0)+1.5*(d1-d2);o[f]+=G*(((c3*t+c2)*t+c1)*t+d1);G+=dg;x+=s*per;s+=ds;if(x>=ln)x-=ln}}
    // cylinders that don't fire anymore. Each has its turn, two turns of the crank apart, and nothing comes out when it does
    const gone=Math.min(this.cyl,Math.round(q.miss[0])),C=this.cyl;if(gone>0&&C>1){const a=Math.min(.5,s1*C*9);let p=this.p,s=s0,h=this.hole;for(let f=0;f<len;f++){const k=Math.floor(p%1*C),dead=Math.floor((k+1)*gone/C)>Math.floor(k*gone/C);h+=((dead?.10:1.04)-h)*a;o[f]*=h;p+=s;s+=ds}this.hole=h}
    this.p+=(s0+s1)/2*len;this.r=rpm;return true}
}
registerProcessor('mill',Mill);

/* The ground going by. Nothing in here goes around in a circle. Every corner of the truck reads the recordings of whatever it's on for itself: a piece a few seconds long from
   anywhere in them, and before that runs out, one from somewhere else, crossed over. On top of that, every few inches a tire rolls, something breaks under it. That's one crack out
   of a hundred or so, dealt off a shuffled pile. Most are small and a few aren't. Go slow and you hear each one. Go fast and they run together.
   grit.js says what's under each corner about thirty times a second. If it stops, this goes quiet by itself */
const PER=12,CORNERS=7,CROSS=.28,TURN=Math.PI/2;
// read n samples out of a recording from p on, going r at a time, while its loudness goes from a to b, and add them to both sides
const lay=(D,p,r,n,a,b,l,q,L,R)=>{let g=a/32768;const dg=(b-a)/32768/n;for(let f=0;f<n;f++){const i=p|0,t=p-i,d0=D[i-1],d1=D[i],d2=D[i+1],d3=D[i+2],y=g*((((.5*(d3-d0)+1.5*(d1-d2))*t+(d0-2.5*d1+2*d2-.5*d3))*t+.5*(d2-d0))*t+d1);L[f]+=y*l;R[f]+=y*q;p+=r;g+=dg}return p};
class Grit extends AudioWorkletProcessor{
  constructor(){super();this.B=[];this.last=-9;this.M=new Float32Array(1+CORNERS*PER);const S=()=>({g:0,i:0,h:[0,1,2].map(()=>({b:null,p:0,end:0,r:1,e:0,up:false,k:0}))});
    this.C=Array.from({length:CORNERS},()=>({roll:S(),spin:S(),pan:0,left:.02,wait:0}));this.V=Array.from({length:32},()=>({b:null,p:0,end:0,r:1,g:0,l:0,q:0,out:0,fade:1,e:0}));
    this.port.onmessage=e=>{const d=e.data;if(d==='off')this.off=true;else if(d instanceof Float32Array){this.M=d;this.last=currentTime;for(let i=0,k=1+CORNERS*PER;i<d[0];i++,k+=7)this.hit(this.B[d[k]],d[k+1],d[k+2],d[k+3],d[k+4],d[k+5],d[k+6],0)}else if(d.gone)this.B[d.i]=null;else this.take(d)}}
  // a new kind of ground. k: how its samples line up with the numbers in grit.json, which are for 32,000 a second and a file that starts right on time
  take(d){const k=d.hz/32000,z=d.zero,far=d.pcm.length-8,fix=l=>(l||[]).map(w=>{const a=Math.max(2,Math.round(w[0]*k+z));return[a,Math.min(far-a,Math.round(w[1]*k)),w[2]??-1,w[3]??-1]}),bits=(d.bits||[]).slice();
    for(let i=0;i<bits.length;i+=4){bits[i]=Math.max(2,Math.round(bits[i]*k+z));bits[i+1]=Math.round(bits[i+1]*k);bits[i+2]=Math.round(bits[i+2]*k)}
    this.B[d.i]={d:d.pcm,k,z,far,hz:d.hz,step:d.hz/sampleRate,roll:fix(d.roll),spin:fix(d.spin),bits,n:0,bag:Uint16Array.from({length:bits.length>>2},(_,i)=>i),was:new Float64Array(8),w:0}}
  // one thing, once. at and len are the numbers in grit.json
  hit(b,at,len,g,rate,pan,out,deal){if(!b)return;let v=null;for(const q of this.V)if(!q.b){v=q;break}if(!v)return;if(!deal){at=Math.max(2,at*b.k+b.z);len*=b.k}v.b=b;v.p=at;v.end=Math.min(b.far,at+len);v.r=rate*b.step;v.g=g;const a=(Math.max(-1,Math.min(1,pan))+1)*Math.PI/4;v.l=Math.cos(a);v.q=Math.sin(a);v.out=out;v.e=0;v.fade=deal?len*.8:b.hz*.004}
  // deal the next crack off the pile. slow: a tire that's only just moving takes its time over it, so you get more of what comes after
  bit(b,g,rate,pan,slow){const n=b.bag.length;if(!n)return;if(!b.n||b.n>=n){const last=b.bag[n-1];for(let i=n-1;i>0;i--){const j=Math.random()*(i+1)|0,t=b.bag[i];b.bag[i]=b.bag[j];b.bag[j]=t}if(b.bag[0]===last&&n>1){b.bag[0]=b.bag[n-1];b.bag[n-1]=last}b.n=0}
    const i=b.bag[b.n++]*4,Q=b.bits,more=Math.min(Q[i+2],b.hz*(.05+.05*Math.random()+.16*slow*Math.random()));this.hit(b,Q[i],Q[i+1]+more,g*Math.pow(10,(70-Q[i+3])*.00275+(16*Math.pow(Math.random(),2.4)-11)/20),rate*(.86+.30*Math.random()),pan+(Math.random()-.5)*.3,0,1)}
  // a fresh piece for one corner: one that suits how fast it's going and how rough it is here, and well away from anywhere that's been read lately
  hop(s,b,kind,pace,rough,rate,quick){const l=b[kind];let w=null,p=0,top=-1e9;for(let k=0;k<6;k++){const c=l[Math.random()*l.length|0],x=c[0]+Math.random()*Math.max(0,c[1]-1.1*b.hz);let far=5;for(const q of b.was)if(q)far=Math.min(far,Math.abs(q-x)/b.hz);const z=(c[2]<0?0:-2.6*Math.abs(c[2]-pace))-(c[3]<0?0:1.2*Math.abs(c[3]-rough))+far*.3+Math.random()*.6;if(z>top){top=z;w=c;p=x}}
    b.was[b.w=(b.w+1)%8]=p;for(const h of s.h)h.up=false;s.i=(s.i+1)%3;const h=s.h[s.i];h.b=b;h.p=p;h.end=Math.min(w[0]+w[1],p+(1.3+2.3*Math.random())*b.hz);h.r=rate*(.95+.1*Math.random())*b.step;h.e=0;h.up=true;h.k=1/((quick?.10:CROSS)*sampleRate)}
  // keep one corner's rolling or spinning going. to: how loud it should be now
  run(s,b,kind,to,pace,rough,rate,l,q,L,R,n){const g0=s.g;let g1=g0+(to-g0)*(to>g0?.10:.055);if(g1<2e-4&&to<2e-4)g1=0;s.g=g1;if(!g0&&!g1){for(const h of s.h)h.b=null;return}
    const c=s.h[s.i],on=b&&b[kind].length&&to>0;if(on){if(!c.b||!c.up)this.hop(s,b,kind,pace,rough,rate,true);else if(c.b!==b){if(c.e>=.999)this.hop(s,b,kind,pace,rough,rate,true)}else if(c.end-c.p<(CROSS+.01)*sampleRate*c.r)this.hop(s,b,kind,pace,rough,rate,false)}
    for(const h of s.h){if(!h.b)continue;const e0=h.e,e1=h.e=Math.max(0,Math.min(1,e0+(h.up?n:-n)*(h.up?h.k:s.h[s.i].k)));if(h.p>=h.end&&!on)h.up=false;if(h.p+h.r*n>=h.b.far){h.b=null;continue}h.p=lay(h.b.d,h.p,h.r,n,g0*Math.sin(e0*TURN),g1*Math.sin(e1*TURN),l,q,L,R);if(!e1&&!h.up)h.b=null}}
  process(_,outs){if(this.off)return false;const L=outs[0][0],R=outs[0][1]||L,n=L.length,dt=n/sampleRate,M=this.M,live=currentTime-this.last<.3;
    for(let i=0;i<CORNERS;i++){const c=this.C[i],o=1+i*PER,g=live?M[o+3]:0,sg=live?M[o+5]:0,bg=live?M[o+4]:0;if(!g&&!sg&&!bg&&!c.roll.g&&!c.spin.g)continue;c.pan+=(M[o+9]-c.pan)*.06;const a=(c.pan+1)*Math.PI/4,l=Math.cos(a),q=Math.sin(a),pace=M[o+7],rough=M[o+8],rate=M[o+10];
      this.run(c.roll,this.B[M[o]],'roll',g,pace,rough,rate*(.92+.16*pace),l,q,L,R,n);this.run(c.spin,this.B[M[o+2]],'spin',sg,pace,rough,rate,l,q,L,R,n);
      const b=this.B[M[o+1]],v=M[o+6];if(bg>.003&&b&&v>.02){c.wait-=dt;c.left-=v*dt;if(c.left<=0&&c.wait<=0){this.bit(b,bg,rate*(.94+.1*pace),c.pan,Math.max(0,1-v/1.6));const e=M[o+11];c.left=e<0?-e*(.88+.24*Math.random()):e*Math.min(3.2,.15-Math.log(1-.97*Math.random()));c.wait=.028+.04*Math.random()}}}
    for(const v of this.V){if(!v.b)continue;const o=outs[v.out]||outs[0],e0=v.e,left=v.end-v.p-v.r*n,e1=v.e=left<=0?0:Math.min(1,left/v.fade);v.p=lay(v.b.d,v.p,v.r,n,v.g*e0*e0,v.g*e1*e1,v.l,v.q,o[0],o[1]||o[0]);if(left<=0)v.b=null}
    // a crack that would've stuck out past everything else gets its top rounded off, so it doesn't push the rest of the sound down
    for(let f=0;f<n;f++){const x=L[f],y=R[f];if(x>.4)L[f]=.4+.45*(1-Math.exp((.4-x)/.45));else if(x<-.4)L[f]=-.4-.45*(1-Math.exp((.4+x)/.45));if(y>.4)R[f]=.4+.45*(1-Math.exp((.4-y)/.45));else if(y<-.4)R[f]=-.4-.45*(1-Math.exp((.4+y)/.45))}
    return true}
}
registerProcessor('grit',Grit);

/* What's pushing the air in. wind.js says how fast it's turning, how much air is going through, and when the air has to get out. This makes the sound of it, all from nothing.
   A whistle isn't one steady note. It wanders a little, it breathes, and there's air rushing around it. A blower is a string of puffs, one every time a lobe comes by, ringing in the case they're in. The case never
   changes, so the same puffs sound different at every speed, and that's what makes it sound like a thing and not an organ.
   Flutter is worked out one burp at a time. Every burp: the air comes back out through the wheel all at once, the whistle drops out from under it, and then the wheel catches and takes a new bite */
const near=(f,at,q)=>1/Math.sqrt(1+q*q*(f/at-at/f)**2);
// a filter that can move while it's running. b is what's near f, l is what's under it
class Ring{constructor(){this.l=this.b=0}at(f,q){this.f=Math.min(1.2,2*Math.sin(Math.PI*Math.min(f,sampleRate/6)/sampleRate));this.q=1/q;return this}go(x){const h=x-this.l-this.q*this.b;this.b+=this.f*h;this.l+=this.f*this.b;return this.b*this.q}}
// hz: where the note sits. rise: how long it takes to swell, in seconds. gone: how quick it fades. slide: how far each note falls. fall: how much lower the next one is. pace: how much sooner (or later) it comes. mild: how often one comes half as hard
const FLUTTERS=[
  {rate:12.5,pace:.988,hz:1450,q:3.0,rise:.028,gone:4.6,slide:.28,fall:.972,fade:.82,loose:.08,mild:.16,blur:.5,breath:.22,tone:.72,hiss:.13,push:.20,duck:.50,bend:.045},
  {rate:15.5,pace:.962,hz:1600,q:2.5,rise:.020,gone:4.8,slide:.34,fall:.965,fade:.82,loose:.07,mild:.12,blur:.35,breath:.18,tone:.68,hiss:.17,push:.20,duck:.55,bend:.05},
  {rate:10.5,pace:1.022,hz:1350,q:5.0,rise:.036,gone:4.0,slide:.22,fall:.965,fade:.80,loose:.10,mild:.20,blur:.6,breath:.25,tone:.86,hiss:.08,push:.18,duck:.42,bend:.07}];
class Blow extends AudioWorkletProcessor{
  constructor(o){super();const A=this.A=o.processorOptions;this.to=new Float32Array(5);this.v=new Float32Array(5);
    // [times a turn, how much of it]. Six blades on a turbo's wheel, three lobes on each of a Roots blower's two rotors, four on a twin screw's
    this.P={turbo:[[1,1],[2,.30],[3,.05],[6,.42],[12,.12]],centrifugal:[[1,.32],[2,.22],[3,.10],[5,.10],[6,.85],[7,.18],[12,.34],[18,.08]],roots:[[1,.05],[2,.07],[3,.20],[4,.05],[5,.05],[6,1],[9,.12],[12,.62],[18,.42],[24,.30],[30,.20],[36,.13],[42,.09],[48,.06]],screw:[[1,.04],[2,.03],[4,1],[8,.55],[12,.42],[16,.26],[20,.17],[24,.11],[28,.07]]}[A.kind];
    this.beat=A.kind==='roots'?6:A.kind==='screw'?4:0;this.R=Array.from({length:A.n||1},(_,i)=>({i,w:0,j:0,z:0,ph:i*.37,s:this.P.map((_,k)=>Math.sin(k*k*1.7+.4)),c:this.P.map((_,k)=>Math.cos(k*k*1.7+.4)),g:new Float32Array(this.P.length),halo:new Ring}));
    this.air=new Ring;this.f1=new Ring;this.f2=new Ring;this.f3=new Ring;this.note=1200;this.v1=new Ring;this.v2=new Ring;this.v3=new Ring;this.soft=this.dul=0;this.bup=null;this.pop=null;this.gate=1;this.bend=0;
    this.port.onmessage=e=>{const d=e.data;if(d==='off')this.off=true;else if(d instanceof Float32Array)this.to=d;else this[d[0]](d[1])}}
  /* rate: notes a second. People who've put a gauge on a surging turbo get 8 to 23, and the pressure goes up and down in a round wave, so nothing about it snaps. Every note's a little different from the last: some come
     half as hard, none land right on the beat, and by the end they've run together into a breath */
  flutter(p){const F=FLUTTERS[this.A.take||0],A=this.A;this.bup={F,P:p,r:F.rate*(1.18-.42*A.size)*(A.D?.94:1.06)*(.95+.1*Math.random()),u:.72,k:-1,a:0,b:0,hz:F.hz*(1.25-.6*A.size)*(.95+.1*Math.random()),f:1,tilt:1}}
  // P: what's in the pipe. out: how long it takes most of it to leave. Then the valve slaps shut a few times
  valve(p,soft){const A=this.A;this.pop={P:p,p,out:(.055+.12*p)*(.65+.55*A.big+.35*A.size),t:-.018,up:0,v:Math.pow(p,.7)*(soft?.55:A.vent*.86),dull:soft||A.vent<.9,snap:3+Math.floor(3*Math.random()),n:0,q:0}}
  sigh(p){this.valve(p*.8,true)}
  // back on the gas
  take(){if(this.bup)this.bup.end=true;if(this.pop)this.pop.out*=.35}
  process(_,outs){if(this.off)return false;const o=outs[0][0];if(!o)return true;const n=o.length,dt=n/sampleRate,A=this.A,V=this.v,k=1-Math.exp(-dt/.03);for(let i=0;i<5;i++)V[i]+=(this.to[i]-V[i])*k;const[hz,tone,rush,at,push]=V;o.fill(0);
    const B=this.bup,Q=this.pop;if(tone<1e-5&&rush<1e-5&&!B&&!Q)return true;let gate=1,bend=0,burp=0,back=0,note=0;
    if(B){const F=B.F;B.u+=dt*B.r*B.tilt;if(B.u>=1){B.u-=1;B.k++;if(B.k)B.P*=B.end?.35:F.fade+.08*(Math.random()-.5);B.r*=F.pace;B.hz*=F.fall;B.tilt=1+F.loose*(Math.random()*2-1);B.b=B.a;B.a=Math.pow(B.P,.62)*(Math.random()<F.mild&&B.k?.5:1)*(.86+.28*Math.random());B.f=1+.07*(Math.random()*2-1)}
      if(B.P<.02)this.bup=null;else if(B.k>=0){// one note: it swells in, lets go, and the next one starts before it's all the way gone
        const u=B.u,rise=F.rise*B.r,die=z=>Math.exp(-F.gone*z*z/(z+.15)),e=u<rise?.5-.5*Math.cos(Math.PI*u/rise):die(u-rise),old=B.b*die(1+u-rise),blur=F.blur*(1-Math.min(1,B.P*2.5));burp=Math.max(B.a*(e*(1-blur)+blur*.45),old);back=B.a*F.breath*(.5-.5*Math.cos(2*Math.PI*u));note=B.hz*B.f*(1.10-F.slide*Math.min(1,u*1.6));gate=1-F.duck*Math.min(1,burp*1.3);bend=-F.bend*burp}}
    // the whistle, or the whine
    const top=sampleRate*.42,cut=A.kind==='turbo'?A.D?5200:4600:A.kind==='centrifugal'?8500:7000,lobe=this.beat;
    for(const r of this.R){r.w+=(Math.random()-.5)*.55*Math.sqrt(dt)-r.w*dt*1.6;r.j+=((Math.random()-.5)-r.j)*Math.min(1,dt*70);const f0=Math.max(4,hz*(1+.005*r.i+.010*r.w*(lobe?.35:1)+.006*r.j*(lobe?.5:1))*(1+bend)),breath=1+.28*r.w+.55*r.j,lev=tone*(r.i?.5:1)/(A.n>1?1.12:1)*breath*gate;
      for(let h=0;h<this.P.length;h++){const[m,a0]=this.P[h],f=f0*m;let a=0;if(f<top){a=a0/(1+(f/cut)**4);if(lobe)a*=(.30+.95*near(f,820,1.1)+.75*near(f,2300,2.2)+.35*near(f,4300,3))*(m>lobe?Math.pow(.35+.65*Math.min(1,push),Math.min(3,m/lobe-1)*.6):1);else if(m>1)a*=Math.min(1,f0/700)}
        const to=lev*a,g0=r.g[h],dg=(to-g0)/n;if(g0<1e-6&&to<1e-6){r.g[h]=0;continue}const w=2*Math.PI*f/sampleRate,cw=Math.cos(w),sw=Math.sin(w);let s=r.s[h],c=r.c[h],g=g0;for(let i=0;i<n;i++){const s1=s*cw+c*sw;c=c*cw-s*sw;s=s1;o[i]+=s*g;g+=dg}const l=1/Math.sqrt(s*s+c*c);r.s[h]=s*l;r.c[h]=c*l;r.g[h]=to}
      // the air that's whistling along with it
      if(!lobe){r.halo.at(Math.max(60,f0),14);const z0=r.z,z1=lev*1.7,q=(z1-z0)/n;let z=z0;for(let i=0;i<n;i++){o[i]+=r.halo.go(Math.random()*2-1)*z;z+=q}r.z=z1}
      r.ph0=r.ph;r.ph=(r.ph+f0*Math.max(1,lobe)*dt)%1;r.st=f0*Math.max(1,lobe)/sampleRate}
    // air going through. In a blower it comes in puffs
    {this.air.at(at,.8);const g1=rush*gate,g0=this.ag||0,q=(g1-g0)/n,r=this.R[0];let g=g0,p=r.ph0;for(let i=0;i<n;i++){let a=g;if(lobe){p+=r.st;if(p>=1)p-=1;const u=1-p;a*=.45+1.5*u*u*u}o[i]+=this.air.go(Math.random()*2-1)*a;g+=q}this.ag=g1}
    if(burp||back||this.b0){const F=B?B.F:this.F;this.F=F;if(note)this.note=note;const f=this.note;this.f1.at(f,F.q);this.f2.at(f*2.35,F.q*.7);this.f3.at(170-60*A.size,1.1);const b0=this.b0||0,c0=this.c0||0;for(let i=0;i<n;i++){const e=i/n,b=b0+(burp-b0)*e,c=c0+(back-c0)*e,x=Math.random()*2-1;this.dul+=(this.f1.go(x)*(b*F.tone+c*.25)+this.f2.go(x)*b*b*F.hiss-this.dul)*.33;o[i]+=this.dul+this.f3.go(x)*b*F.push}this.b0=burp;this.c0=back}
    if(Q){Q.t+=dt;let to=0;if(Q.t>0){Q.P*=Math.exp(-dt/Q.out);const x=Q.P/Q.p;to=Q.v*Math.pow(x,.85)*Math.min(1,Q.t/.007);
        // nearly empty, and the spring starts winning
        if(x<.13){const T=.030+.006*Q.n;Q.q+=dt;if(Q.q>T){Q.q-=T;Q.n++}to=Q.n>=Q.snap?0:Q.v*.17*Math.pow(.72,Q.n)*(Q.q<T*.42?1:.06);if(Q.n>=Q.snap&&Q.g<1e-4)this.pop=null}
        const f=Math.sqrt(x),d=Q.dull?.55:1,s=1.12-.32*A.size;this.v1.at((1300+3300*f)*d*s,.7);this.v2.at((900+1500*f)*d*s,3.2);this.v3.at((380+260*f)*s,1.3)}
      else{this.v1.at(3000,.7);this.v2.at(1500,3.2);this.v3.at(500,1.3)}
      const g0=Q.g||0,q=(to-g0)/n,lp=Q.dull?.22:.75;let g=g0;for(let i=0;i<n;i++){const x=Math.random()*2-1,y=(this.v1.go(x)*.42+this.v2.go(x)*.34+this.v3.go(x)*.20)*g;this.soft+=(y-this.soft)*lp;o[i]+=this.soft;g+=q}Q.g=to}
    return true}
}
registerProcessor('blow',Blow);
