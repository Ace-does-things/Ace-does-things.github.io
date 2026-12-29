/* Songs, a few seconds at a time. A phone unpacks a sound file before it plays it, and unpacked, the main theme is 72 MB. So a song stays the way it came, about 4 MB,
   and only the next ten seconds or so gets unpacked. Each piece is made into a little sound file of its own, and they overlap by a hair so you can't hear where one hands off to the next.
   Works on what dev/sound writes: one AAC track in an mp4. Tape.open hands back the whole thing unpacked if it's anything else, or if the phone won't take the pieces. */
"use strict";
class Tape{
  static SECS=10;static SEAM=.012;
  static unpack(ac,raw){return new Promise((ok,no)=>{ac.decodeAudioData(raw,ok,no)?.then?.(ok,no)})}
  // a tape with its first piece ready to go, or the plain old buffer
  static async open(ac,raw){
    // a recording being made faster than it plays can't wait on the next piece
    if(!ac.startRendering)try{const t=new Tape(ac,raw),b=await t.piece(0,t.next(0));if(Math.abs(b.b.duration-b.long)<.25){t.first=b;return t}}catch(e){console.warn('song',e?.message||e)}
    return Tape.unpack(ac,raw)}
  constructor(ac,raw){
    const D=this.raw=new DataView(raw),kids=(a,b)=>{const o={};while(a+8<=b){const n=D.getUint32(a);if(n<8||a+n>b)break;o[String.fromCharCode(...new Uint8Array(raw,a+4,4))]=[a,n];a+=n}return o},into=([a,n])=>kids(a+8,a+n);
    const top=this.top=kids(0,raw.byteLength),moov=this.moov=into(top.moov),trak=this.trak=into(moov.trak),mdia=this.mdia=into(trak.mdia),minf=this.minf=into(mdia.minf),stbl=this.stbl=into(minf.stbl),at=k=>stbl[k][0]+12;
    if(D.getUint8(mdia.mdhd[0]+8)||D.getUint32(at('stsz')))throw Error('not one of ours');
    this.ac=ac;this.rate=D.getUint32(mdia.mdhd[0]+20);
    // where every frame is. A frame is 1,024 samples
    const n=this.n=D.getUint32(at('stsz')+4),size=this.size=new Uint32Array(n),pos=this.pos=new Uint32Array(n),runs=D.getUint32(at('stsc')),run=i=>at('stsc')+4+i*12;for(let i=0;i<n;i++)size[i]=D.getUint32(at('stsz')+8+i*4);
    for(let c=0,i=0,r=0,N=D.getUint32(at('stco'));c<N;c++){while(r+1<runs&&D.getUint32(run(r+1))<=c+1)r++;let p=D.getUint32(at('stco')+4+c*4);for(let k=D.getUint32(run(r)+4);k--&&i<n;i++){pos[i]=p;p+=size[i]}}
    if(!n||!this.rate||pos[n-1]+size[n-1]>raw.byteLength)throw Error('short file');
    // encoders put a little silence on the front, and the file says how much
    const cut=trak.edts&&into(trak.edts).elst;this.skip=cut?Math.max(0,D.getInt32(cut[0]+20))/this.rate:0;this.end=n*1024/this.rate;this.duration=this.end-this.skip;this.from=this.skip;this.to=this.end}
  // go around between here and there, in seconds
  loop(a,len){this.round=true;this.back=this.skip+a;this.to=Math.min(this.end-.05,this.back+len);return this}
  // where a piece that starts at p stops
  next(p){const q=p+Tape.SECS;return this.to-q<3?this.to:q}
  // unpack p to q. A frame needs the one before it to come out right, and some phones shave a couple off the front, so it takes a few extra on both ends
  async piece(p,q){const f=v=>v*this.rate/1024,a=Math.max(0,Math.floor(f(p))-4),b=Math.min(this.n,Math.ceil(f(q+Tape.SEAM))+5);return{p,q,at:a*1024/this.rate,long:(b-a)*1024/this.rate,b:await Tape.unpack(this.ac,this.file(a,b))}}
  // frames a to b as a file: the same boxes the song came in, with a shorter list of what's inside
  file(a,b){const n=b-a,R=this.raw.buffer,old=([p,l])=>new Uint8Array(R,p,l),box=(t,...l)=>{const o=new Uint8Array(8+l.reduce((s,q)=>s+q.length,0));new DataView(o.buffer).setUint32(0,o.length);for(let i=0;i<4;i++)o[4+i]=t.charCodeAt(i);let p=8;for(const q of l){o.set(q,p);p+=q.length}return o},nums=(...l)=>{const o=new Uint8Array(l.length*4),d=new DataView(o.buffer);l.forEach((v,i)=>d.setUint32(i*4,v));return o},
      long=(k,at,v)=>{const o=old(k).slice();new DataView(o.buffer).setUint32(at,v);return o},ms=Math.round(n*1024/this.rate*this.raw.getUint32(this.moov.mvhd[0]+20)),list=nums(0,0,n,...this.size.subarray(a,b));let bytes=0;for(let i=a;i<b;i++)bytes+=this.size[i];
    const moov=at=>box('moov',long(this.moov.mvhd,24,ms),box('trak',long(this.trak.tkhd,28,ms),box('mdia',long(this.mdia.mdhd,24,n*1024),old(this.mdia.hdlr),box('minf',old(this.minf.smhd),old(this.minf.dinf),box('stbl',old(this.stbl.stsd),box('stts',nums(0,1,n,1024)),box('stsc',nums(0,1,1,n,1)),box('stsz',list),box('stco',nums(0,1,at))))))),
      ftyp=old(this.top.ftyp),head=ftyp.length+moov(0).length+8,out=new Uint8Array(head+bytes);out.set(ftyp);out.set(moov(head),ftyp.length);new DataView(out.buffer).setUint32(head-8,bytes+8);out.set([109,100,97,116],head-4);let p=head;for(let i=a;i<b;i++){out.set(new Uint8Array(R,this.pos[i],this.size[i]),p);p+=this.size[i]}return out.buffer}

  /* ---------- playing it ----------
     Looks enough like a buffer source that nobody has to know: start, stop, connect, onended. at: how far in to start, in seconds */
  // one play of it. The same tape can be going out on one and coming in on another
  reel(){const q=Object.create(this);q.first=this.first;this.first=null;return q}
  connect(to){this.out=to;return to}
  start(when=0,at=0){this.live=new Set();this.t=Math.max(when,this.ac.currentTime);this.p=this.skip+at;this.fill()}
  // two pieces are always down: the one you hear and the one after it
  async fill(){if(this.busy)return;this.busy=true;try{while(!this.done&&this.p!=null&&this.live.size<2)await this.lay()}catch(e){console.warn('song',e?.message||e);this.p=null}this.busy=false;if(!this.live.size)this.over()}
  // put the next one down right behind the last
  async lay(){const ac=this.ac,p=this.p,f=this.first;this.first=null;const c=f&&p<f.q-2?f:await this.piece(p,this.next(p));if(this.done)return;
    // the phone got busy and the last one ran out. Pick up from now
    if(this.t<ac.currentTime)this.t=ac.currentTime+.03;
    const X=Tape.SEAM,s=ac.createBufferSource(),g=ac.createGain(),t=this.t,end=t+c.q-p,turn=c.q>=this.to,last=turn&&!this.round;s.buffer=c.b;s.connect(g).connect(this.out);if(this.begun){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+X)}if(!last){g.gain.setValueAtTime(1,end);g.gain.linearRampToValueAtTime(0,end+X)}
    s.start(t,p-c.at,c.q-p+(last?0:X));this.begun=true;this.live.add(s);this.t=end;this.p=last?null:turn?this.back:c.q;s.onended=()=>{g.disconnect();this.live.delete(s);this.fill()}}
  over(){if(this.gone)return;this.gone=true;this.onended?.()}
  stop(t=0){this.done=true;if(!this.live?.size){this.over();return}for(const s of this.live)s.stop(t)}
}
