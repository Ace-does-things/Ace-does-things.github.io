/* Head tracking. Runs the face model in a worker so the game keeps its frame rate, or on the page if workers are blocked.
   Headtrack.start(video, onProgress) -> then read Headtrack.pose: {x,y,z} in cm from the lens, .seen = time of the last sighting. */
"use strict";
const makeDetector=async(wasm,model)=>{ // used by both the page and worker.js
  self.Module={wasmBinary:wasm};self.ModuleFactory=self.__MF||self.ModuleFactory;self.__MF=self.ModuleFactory;
  const lm=await FaceLandmarker.createFromOptions({wasmLoaderPath:'',wasmBinaryPath:'inline.wasm'},{baseOptions:{modelAssetBuffer:model,delegate:'CPU'},runningMode:'VIDEO',numFaces:1,outputFacialTransformationMatrixes:true});
  return(img,t)=>{const r=lm.detectForVideo(img,t),p=r.faceLandmarks?.[0],m=r.facialTransformationMatrixes?.[0]?.data;
    return p&&m?{p:[468,473,10,152].map(i=>[p[i].x,p[i].y]),m:[m[6],m[10],m[14]]}:null};
};
if(typeof document!=='undefined'){
  const cl=(v,a,b)=>Math.min(b,Math.max(a,v));
  // one euro filter: steady when still, quick when moving
  const euro=(mc,beta)=>{let x=null,dx=0,t0=0;const a=(c,dt)=>1/(1+1/(2*Math.PI*c*dt));return{reset(){x=null},f(v,t){if(x===null){x=v;dx=0;t0=t;return v}const dt=Math.max(.001,t-t0);t0=t;dx+=a(1,dt)*((v-x)/dt-dx);x+=a(mc+beta*Math.abs(dx),dt)*(v-x);return x}}};
  const F=[euro(1.3,.12),euro(1.3,.12),euro(1,.06)];
  const crop=document.createElement('canvas'),cg=crop.getContext('2d');crop.width=crop.height=320;
  const spots=[[.5,.5,1],[.5,.45,.6],[0,.5,1],[1,.5,1],[.25,.45,.6],[.75,.45,.6]];
  let ask=null,vid,stream=null,box=null,hunt=0,busy=false,lastT=-1;
  const H=window.Headtrack={pose:{x:0,y:0,z:55},seen:0,eyes:null,on:false,worker:false,error:null,onstop:null};
  const load=async(url,onBytes)=>{const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);if(!r.body)return new Uint8Array(await r.arrayBuffer());
    const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;onBytes(value.length)}
    const out=new Uint8Array(n);n=0;for(const p of parts){out.set(p,n);n+=p.length}return out};
  const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error(src));document.head.append(s)});
  const viaWorker=(wasm,model)=>new Promise((ok,no)=>{
    const w=new Worker('worker.js'),die=setTimeout(()=>{w.terminate();no(Error('worker timed out'))},25000);let wait=null;
    w.onerror=e=>{clearTimeout(die);w.terminate();no(Error(e.message||'worker blocked'));wait?.no(Error('worker stopped'))};
    w.onmessage=({data:d})=>{if(d.ready){clearTimeout(die);ok(async(c,t)=>{const b=await createImageBitmap(c);return new Promise((y,n)=>{wait={y,no:n};w.postMessage({img:b,t},[b])})})}
      else if(d.fail){clearTimeout(die);w.terminate();no(Error(d.fail))}else{const q=wait;wait=null;d.err?q?.no(Error(d.err)):q?.y(d.out)}};
    w.postMessage({wasm,model})});
  const prepare=async onPart=>{if(ask)return;let got=0;const total=13.2e6,add=n=>{got+=n;onPart(Math.min(.99,got/total))};
    const[wasm,model]=await Promise.all([load('lib/vision.wasm',add),load('lib/face-model.bin',add)]);onPart(1);
    try{ask=await viaWorker(wasm,model);H.worker=true}
    catch(e){console.warn('tracking on the page instead:',e.message);await script('lib/vision-lib.js');await script('lib/vision-wasm.js');const d=await makeDetector(wasm,model);ask=async(c,t)=>d(c,t)}};
  const fit=(b,w,h)=>{const m=Math.min(w,h);b.s=cl(b.s,m*.4,m);b.x=cl(b.x,b.s/2,w-b.s/2);b.y=cl(b.y,b.s/2,h-b.s/2);return b};
  // the face model misses small faces, so feed it a square that follows the face instead of the whole frame
  H.tick=async()=>{
    if(!H.on||busy||vid.readyState<2||vid.currentTime===lastT)return;lastT=vid.currentTime;busy=true;
    const vw=vid.videoWidth,vh=vid.videoHeight,m0=Math.min(vw,vh),now=performance.now();
    if(!box){const q=spots[hunt++%spots.length];box=fit({x:q[0]*vw,y:q[1]*vh,s:q[2]*m0,n:0},vw,vh)}
    const b=box,s=b.s,x0=b.x-s/2,y0=b.y-s/2;cg.drawImage(vid,x0,y0,s,s,0,0,320,320);
    let r;try{r=await ask(crop,now)}catch(e){busy=false;if(H.on){H.error=e;H.stop('The face tracker stopped.')}return}
    busy=false;if(!H.on)return;
    if(!r){H.eyes=null;if(++b.n>2)box=null;return}
    if(now-H.seen>700)F.forEach(f=>f.reset());H.seen=now;b.n=0;
    const[A,B,top,chin]=r.p.map(p=>[x0+p[0]*s,y0+p[1]*s]),ex=(A[0]+B[0])/2,ey=(A[1]+B[1])/2;
    // lens guess: most webcams see about 68 degrees along the long side. The model assumes 63 over its own square.
    const f=Math.max(vw,vh)/2/Math.tan(34*Math.PI/180),fm=s/2/Math.tan(31.5*Math.PI/180),t=now/1000;
    const z=cl(-r.m[2]*f/fm-(r.m[0]*2.6+r.m[1]*3.6),18,180);
    H.pose={x:F[0].f(-(ex-vw/2)*z/f,t),y:F[1].f(-(ey-vh/2)*z/f,t),z:F[2].f(z,t)};
    H.eyes=[A,B].map(p=>[p[0]/vw,p[1]/vh]);
    b.x+=(ex-b.x)*.3;b.y+=(ey-b.y)*.3;b.s+=(Math.hypot(top[0]-chin[0],top[1]-chin[1])*2.4-b.s)*.08;fit(b,vw,vh)};
  H.start=async(video,say)=>{vid=video;H.error=null;
    if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error('none'),{name:'Missing'});
    say('Waiting for camera permission');
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}}});
    stream=s;s.getVideoTracks()[0].addEventListener('ended',()=>{if(stream===s)H.stop('The camera stopped.')});
    try{vid.srcObject=s;await vid.play();await prepare(p=>say(p<1?`Loading face tracker, ${Math.round(p*100)}%`:'Starting face tracker'))}catch(e){s.getTracks().forEach(t=>t.stop());stream=null;vid.srcObject=null;throw e}
    if(stream!==s)throw Object.assign(Error('cancelled'),{name:'Cancelled'});
    F.forEach(f=>f.reset());box=null;H.seen=0;H.on=true};
  H.stop=why=>{const was=H.on;H.on=false;stream?.getTracks().forEach(t=>t.stop());stream=null;if(vid)vid.srcObject=null;H.eyes=null;if(was)H.onstop?.(why||'')};
}
