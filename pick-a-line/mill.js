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
