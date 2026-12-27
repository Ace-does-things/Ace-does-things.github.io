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
