/* Pictures of your trucks, for the rows you pick them from and the angles on the spec sheet. It's the same model the garage shows, stood in a plain lit room and photographed once.
   They get taken one at a time while nothing else is going on, and they stay on the phone after that, so the next time you open the game they're already there. A new version of the game keeps them, unless something that draws trucks changed (looks in tools/ship.py). Then they all get taken again. */
"use strict";
const Photo={W:324,H:196,shots:new Map(),line:[],
  // a frame for this build. It fills itself in when the picture's done
  of(b){const f=el('i',{class:'shot','aria-hidden':'true'});this.want({k:JSON.stringify(b),f,make:()=>this.take(b),put:c=>f.append(this.copy(c)),lost:()=>f.append(Open.shape(b))});return f},
  // the same truck square on from the side, to go under a drawing of it. how: the drawing's size, how many of its dots make a metre, and where the nose and the ground are. Those wait until somebody's looking
  side(b,f,how,put){this.want({k:'side '+JSON.stringify([b,how]),f,make:()=>this.take(b,how),put:c=>put(c.url??=c.toDataURL()),wait:true})},
  want(q){const c=this.shots.get(q.k);if(c)return q.put(c);this.line=this.line.filter(o=>o.f.isConnected||o.k!==q.k);this.line.push(q);this.kept(q.k).then(c=>c?this.done(q.k,c):this.soon())},
  copy(c){const n=el('canvas',{width:c.width,height:c.height});n.getContext('2d').drawImage(c,0,0);return n},
  done(k,c){this.shots.set(k,c);if(this.shots.size>64)this.shots.delete(this.shots.keys().next().value);for(const q of this.line)if(q.k===k){q.f.classList?.add('new');q.put(c)}this.line=this.line.filter(q=>q.k!==k)},
  // where they're kept: on their own, under a name that only changes when trucks look different. The worker throws the old ones out. Not everywhere the game runs has somewhere to keep them
  box:(async v=>{try{if(!v)return null;const c=await caches.open('line-shots-'+v),l=await c.keys();for(const q of l.slice(0,-140))c.delete(q);return c}catch{return null}})(window.LINE_LOOK),
  at:k=>new URL(`shot/${hash(k).toString(36)}-${hash(k.length+k).toString(36)}`,document.baseURI).href,
  async kept(k){try{const r=await(await this.box)?.match(this.at(k));if(!r)return null;const p=await createImageBitmap(await r.blob()),c=this.copy(p);p.close?.();return c}catch{return null}},
  keep(k,c){this.box.then(x=>x&&c.toBlob(b=>b&&x.put(this.at(k),new Response(b)).catch(()=>{}),'image/webp',.92))},
  // not while there's a finger down, a curtain up, a film on, settings open, or you're out driving or in the middle of building something.
  // And not on the opening screen. There's nowhere to see one there, and with a dozen trucks the campfire froze for a moment every couple of seconds, all over again after every update
  held:false,
  free(){return App.ready&&App.stage&&!this.held&&$('gfx').hidden&&!Intro.on&&!Bench.on&&App.mode==='garage'&&$('loading').classList.contains('gone')},
  // and never two in a row without a breath
  soon(ms=260){clearTimeout(this.t);if(this.at_)return;this.t=setTimeout(async()=>{this.line=this.line.filter(q=>q.f.isConnected);if(!this.line.length)return this.ahead();if(!this.free())return this.soon(700);
    // whatever's on the screen goes first. The ones off the edge can wait
    const seen=q=>{const r=q.f.getBoundingClientRect();return r.width&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight},now=this.line.find(seen),q=now||this.line.find(q=>!q.wait);if(!q)return this.ahead();let c=this.shots.get(q.k);if(!c)try{this.at_=true;c=await q.make();if(!c){this.at_=false;return this.soon(700)}this.keep(q.k,c)}catch(e){console.error(e);for(const o of this.line)o.lost?.();this.line=[];return}finally{this.at_=false}
    this.done(q.k,c);this.soon(now?120:420)},ms)},
  // when the row's all done, the ones in New rig, so they're there the first time it opens
  ahead(){if(this.all||App.mode!=='garage')return;this.all=true;const f={isConnected:true,getBoundingClientRect:()=>({})};for(const p of PLATFORMS){const b=buildOf(p);this.want({k:JSON.stringify(b),f,make:()=>this.take(b),put(){}})}},
  /* the room. Its own light and its own air, whatever the weather's doing outside.
     A picture's a lot of work, so it's done a piece at a time with a frame of the garage in between. The air gets traded for the room's own just for as long as a piece takes. Gives back nothing if you've gone off somewhere else in the middle of it */
  async take(b,how){const gl=App.gl,W=how?how.w*2:this.W,H=how?how.h*2:this.H,o=normalize(structuredClone(b)),P=toPhysics(o);let air=null,sun=SUN,s,light,flat,m,v,end,floor,cam,rt,L,all=null,own;
    const inside=f=>{const a=AIR.slice(),q=SUN,wet=MURK[3];MURK[3]=0;if(air){AIR.set(air);SUN=sun}try{return f()}finally{air=AIR.slice();sun=SUN;AIR.set(a);SUN=q;MURK[3]=wet;SHADE.stale=2;SHADE.owner=null}},
      breath=async()=>{do await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));while(App.mode==='garage'&&!this.free()&&await new Promise(r=>setTimeout(()=>r(true),150)));return App.mode==='garage'},
      done=()=>{rt?.dispose();v?.free();floor?.geometry.dispose();floor?.material.dispose()};
    try{
    inside(()=>{L=lookOf('idaho','midday.clear');breathe(L,40);AIR[3]=0;AIR.fill(0,32,80);v=new RigView(o,P)});if(!await breath())return null;
    inside(()=>{s=new T.Scene(),light=makeLight(s,L);flat={top:1e6,gx:0,gz:0,water:null,ground(){return 0},surface(){return 1},isWater(){return false}};m=new Sim(P,flat).place(0,0,0,1.1);end=P.rear?endOfRig(P):P.tail;s.fog=new T.Fog(L.haze,1,2);s.environment=App.env(L);v.guest=true;v.bind(m);v.sit(false);v.update(0);s.add(v.root);v.root.traverse(q=>{if(q.isMesh)q.castShadow=true});
    floor=new T.Mesh(new T.CircleGeometry(16,40).rotateX(-PI/2),matte('#4f5b60',{roughness:1}));floor.receiveShadow=true;s.add(floor);light.span(P.rear?14:8);light.follow({x:0,y:1,z:P.rear?(P.nose-end)/2:0});
    if(how){const k=how.s;cam=new T.OrthographicCamera(-how.x/k-P.nose,(how.w-how.x)/k-P.nose,how.g/k,(how.g-how.h)/k,1,60);cam.position.set(20,0,0);cam.lookAt(0,0,0);cam.updateMatrixWorld()}else{
    // from far enough back that it looks like a photo and not a peephole, with every corner of it just inside the frame
    const top=Math.max(P.roof+P.hs,(P.boxTop||0)+P.hs,P.rear?P.rear.roof+P.rear.hs:0),mid=(P.nose-end)/2,yaw=.66,tip=.13,tv=Math.tan(7*DEG),th=tv*W/H,D=V3(Math.sin(yaw)*Math.cos(tip),Math.sin(tip),Math.cos(yaw)*Math.cos(tip)),X=V3(Math.cos(yaw),0,-Math.sin(yaw)),Y=D.clone().cross(X),at=V3(0,top*.5,mid),q=V3();let d=0;for(const x of[-P.half,P.half])for(const y of[0,top])for(const z of[-end,P.nose]){q.set(x,y,z).sub(at);d=Math.max(d,Math.abs(q.dot(X))/th+q.dot(D),Math.abs(q.dot(Y))/tv+q.dot(D))}cam=new T.PerspectiveCamera(14,W/H,1,90);cam.position.copy(at).addScaledVector(D,d*1.04);cam.lookAt(at);cam.updateMatrixWorld()}});if(!await breath())return null;
    // once on its own, and once with the floor under it. The floor's picture gets faded out at the edges and the truck goes back on top
    const w=W*2,h=H*2;rt=new T.WebGLRenderTarget(w,h);rt.texture.colorSpace=T.SRGBColorSpace;rt.texture.internalFormat='RGBA8';rt.isXRRenderTarget=true;
    const shoot=async on=>{const px=new Uint8Array(w*h*4),x=gl.getContext(),B=x.createBuffer();let S;inside(()=>{const c0=new T.Color(),a0=gl.getClearAlpha(),ev=gl.toneMappingExposure;gl.getClearColor(c0);gl.setClearColor(0,0);gl.toneMappingExposure=L.ev;gl.setRenderTarget(rt);floor.visible=on;try{gl.clear();gl.render(s,cam);x.bindBuffer(x.PIXEL_PACK_BUFFER,B);x.bufferData(x.PIXEL_PACK_BUFFER,px.length,x.STREAM_READ);x.readPixels(0,0,w,h,x.RGBA,x.UNSIGNED_BYTE,0);S=x.fenceSync(x.SYNC_GPU_COMMANDS_COMPLETE,0);x.flush()}finally{x.bindBuffer(x.PIXEL_PACK_BUFFER,null);gl.setRenderTarget(null);gl.setClearColor(c0,a0);gl.toneMappingExposure=ev}});
      /* asking for the dots straight out would stand here until they're all drawn, so it asks and comes back for them */const t=performance.now();let there;do there=await breath();while(there&&x.getSyncParameter(S,x.SYNC_STATUS)!==x.SIGNALED&&performance.now()-t<5e3);
      if(there){x.bindBuffer(x.PIXEL_PACK_BUFFER,B);x.getBufferSubData(x.PIXEL_PACK_BUFFER,0,px);x.bindBuffer(x.PIXEL_PACK_BUFFER,null)}x.deleteSync(S);x.deleteBuffer(B);if(!there)return null;const c=el('canvas',{width:w,height:h}),g=c.getContext('2d'),im=g.createImageData(w,h),to=im.data;/* it comes back upside down, with the edges already mixed into the dark */for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4,a=px[j+3];if(!a)continue;for(let k=0;k<3;k++)to[i+k]=Math.min(255,px[j+k]*255/a);to[i+3]=a}g.putImageData(im,0,0);return c};if(!how){all=await shoot(true);if(!all||!await breath())return null}own=await shoot(false);if(!own||!await breath())return null;}finally{done()}
    const c=el('canvas',{width:W,height:H}),g=c.getContext('2d'),fade=g.createRadialGradient(0,0,0,0,0,1);[[0,1],[.45,.9],[.78,.35],[1,0]].forEach(([k,a])=>fade.addColorStop(k,`rgba(0,0,0,${a})`));g.imageSmoothingQuality='high';if(how){g.drawImage(own,0,0,W,H);return c}g.drawImage(all,0,0,W,H);g.globalCompositeOperation='destination-in';g.setTransform(W*.56,0,0,H*.46,W*.5,H*.74);g.fillStyle=fade;g.fillRect(-2,-3,4,6);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.drawImage(own,0,0,W,H);return c}
};
for(const n of['pointerdown','touchstart'])addEventListener(n,()=>{Photo.held=true},{capture:true,passive:true});
for(const n of['pointerup','touchend','touchcancel','blur'])addEventListener(n,e=>{Photo.held=!!e.touches?.length;Photo.soon(500)},{capture:true,passive:true});
