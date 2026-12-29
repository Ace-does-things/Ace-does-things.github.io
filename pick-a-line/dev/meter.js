// What a frame asks the graphics chip for, counted at the chip's own door. dev/fast.mjs loads this before the page, so it's there when the game opens its 3D.
// There's no graphics chip on the test machine, so nothing in here is a time. It's all counts: commands, draws, triangles, bytes handed over, bytes held.
// Meter.n commands. draws, tris: [on the screen, into other pictures such as shadows]. up: bytes handed over this frame, in ups goes. buf, tex, rb: bytes it's holding for us
(()=>{if(window.Meter)return;
const M=window.Meter={n:0,draws:[0,0],tris:[0,0],up:0,ups:0,progs:0,unis:0,passes:0,buf:new Map(),tex:new Map(),rb:new Map(),gl:null,off:0,
  reset(){M.n=M.up=M.ups=M.progs=M.unis=M.passes=0;M.draws=[0,0];M.tris=[0,0]},
  // megabytes held on the chip. The picture on the screen is four samples of colour and depth and one finished copy
  held(){let b=0,t=0,r=0;for(const v of M.buf.values())b+=v;for(const e of M.tex.values())t+=size(e);for(const v of M.rb.values())r+=v;const c=M.gl?.canvas,s=c?c.width*c.height*(M.gl.getContextAttributes().antialias?36:8):0,mb=v=>Math.round(v/1048576*10)/10;return{buf:mb(b),tex:mb(t),rb:mb(r),screen:mb(s),all:mb(b+t+r+s)}}};
const BPP={0x8058:4,0x8C43:4,0x8051:4,0x8C41:4,0x8229:1,0x822B:2,0x881A:8,0x8814:16,0x881B:8,0x8815:16,0x822D:2,0x822E:4,0x822F:4,0x8230:8,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8CAD:8,0x1908:4,0x1907:4,0x1909:1,0x190A:2,0x1903:1,0x1902:4,0x8C3A:4,0x8056:2,0x8057:2,0x8D62:2},bpp=f=>BPP[f]||4,
  CH={0x1908:4,0x1907:3,0x1903:1,0x8227:2,0x1902:1,0x1909:1,0x190A:2,0x84F9:1,0x8D94:1,0x8D99:4,0x8D98:3},TY={0x1401:1,0x1400:1,0x1403:2,0x1402:2,0x1405:4,0x1404:4,0x1406:4,0x140B:2,0x8D61:2,0x84FA:4,0x8033:.5,0x8034:.5,0x8363:.667},px=(f,t)=>(CH[f]||4)*(TY[t]||1),
  size=e=>e.store??[...e.lv.values()].reduce((a,b)=>a+b,0)*(e.mip&&e.lv.size<2?4/3:1),side=s=>[s.width||s.videoWidth||s.naturalWidth||0,s.height||s.videoHeight||s.naturalHeight||0];
const attach=g=>{M.gl=g;const cur={},P=WebGL2RenderingContext.prototype,W1=WebGLRenderingContext.prototype;let ct=null,cr=null;
  const tex=()=>{let e=M.tex.get(ct);if(!e)M.tex.set(ct,e={lv:new Map(),mip:false});return e},tris=(mode,n,k=1)=>{M.draws[M.off]++;M.tris[M.off]+=(mode===4?n/3:mode===5||mode===6?Math.max(0,n-2):0)*k},
  bytes=(d,o,l)=>d==null?0:typeof d==='number'?d:l?l*(d.BYTES_PER_ELEMENT||1):d.byteLength-(o||0)*(d.BYTES_PER_ELEMENT||1),sent=b=>{if(b>0){M.up+=b;M.ups++}};
  const S={
    bindBuffer(t,b){cur[t]=b},bufferData(t,d,u,o,l){const b=bytes(d,o,l);M.buf.set(cur[t],b);if(typeof d!=='number')sent(b)},bufferSubData(t,at,d,o,l){sent(bytes(d,o,l))},deleteBuffer(b){M.buf.delete(b)},
    bindTexture(t,x){ct=x},deleteTexture(x){M.tex.delete(x)},generateMipmap(){tex().mip=true},
    texStorage2D(t,n,f,w,h){let b=0;for(let i=0;i<n;i++)b+=Math.max(1,w>>i)*Math.max(1,h>>i)*bpp(f);tex().store=b*(t===0x8513?6:1)},texStorage3D(t,n,f,w,h,d){let b=0;for(let i=0;i<n;i++)b+=Math.max(1,w>>i)*Math.max(1,h>>i)*d*bpp(f);tex().store=b},
    texImage2D(t,lv,f,a,b,c,fmt,ty,d){const src=arguments.length<8,[w,h]=src?side(c):[a,b];tex().lv.set(t*64+lv,w*h*bpp(f));if(src)sent(w*h*4);else if(d!=null&&typeof d!=='number')sent(w*h*px(fmt,ty))},
    texSubImage2D(t,lv,x,y,a,b,c,ty,d){if(arguments.length<9){const[w,h]=side(c);sent(w*h*4)}else if(d!=null)sent(a*b*px(c,ty))},texSubImage3D(t,lv,x,y,z,w,h,d,f,ty,s){if(s!=null)sent(w*h*d*px(f,ty))},
    bindRenderbuffer(t,r){cr=r},deleteRenderbuffer(r){M.rb.delete(r)},renderbufferStorage(t,f,w,h){M.rb.set(cr,w*h*bpp(f))},renderbufferStorageMultisample(t,n,f,w,h){M.rb.set(cr,w*h*bpp(f)*Math.max(1,n))},
    bindFramebuffer(t,f){const o=f?1:0;if(t!==0x8CA8&&o!==M.off)M.passes++;if(t!==0x8CA8)M.off=o},useProgram(){M.progs++},
    drawElements(m,n){tris(m,n)},drawArrays(m,f,n){tris(m,n)},drawElementsInstanced(m,n,t,o,k){tris(m,n,k)},drawArraysInstanced(m,f,n,k){tris(m,n,k)},drawRangeElements(m,a,b,n){tris(m,n)}};
  for(const k of new Set([...Object.getOwnPropertyNames(P),...Object.getOwnPropertyNames(W1)])){let f;try{f=g[k]}catch{continue}if(typeof f!=='function'||k==='constructor')continue;const s=S[k],u=k.startsWith('uniform');
    g[k]=s?function(){M.n++;s.apply(g,arguments);return f.apply(g,arguments)}:u?function(){M.n++;M.unis++;return f.apply(g,arguments)}:function(){M.n++;return f.apply(g,arguments)}}
  // several draws in one go, where the browser has it
  const ext=g.getExtension;g.getExtension=function(n){const e=ext.call(g,n);if(e&&n==='WEBGL_multi_draw'&&!e.metered){e.metered=true;const a=e.multiDrawElementsWEBGL,b=e.multiDrawElementsInstancedWEBGL;if(a)e.multiDrawElementsWEBGL=function(m,c,co,t,o,oo,k){M.n++;M.draws[M.off]++;for(let i=0;i<k;i++)M.tris[M.off]+=c[co+i]/3;return a.apply(e,arguments)};if(b)e.multiDrawElementsInstancedWEBGL=function(m,c,co,t,o,oo,ic,io,k){M.n++;M.draws[M.off]++;for(let i=0;i<k;i++)M.tris[M.off]+=c[co+i]/3*ic[io+i];return b.apply(e,arguments)}}return e}};
const real=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){const g=real.call(this,k,...a);if(g&&this.id==='view'&&/webgl/.test(k)&&!g.metered&&!window.NOMETER){g.metered=true;attach(g)}return g};
})();
