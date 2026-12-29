/* Makes any of the tests here run faster without changing one: nothing gets painted on the screen until a test takes a picture.
   There's no graphics chip on a test machine, so painting is most of what a test waits on, and a robot driving a truck doesn't look at it.
     node --import ./dev/quick.mjs dev/start.mjs          or for a whole run of them:  NODE_OPTIONS="--import $PWD/dev/quick.mjs"
   Everything else still happens: every shape still gets handed over, every shader still gets put together, and small pictures made off the screen (a truck's photo, the sky's reflection) still get painted.
   Leave it off for anything that times a frame (dev/cost.mjs) */
import {createRequire} from 'module';
const pw=createRequire('/opt/npm-tools/')('playwright'),real=pw.chromium.launch.bind(pw.chromium);
const hush=()=>{if(window.PAINT!==undefined)return;window.PAINT=false;const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(k,...a){const g=get.call(this,k,...a);if(!g||this.id!=='view'||g.hushed||!/webgl/.test(k))return g;g.hushed=true;let off=null;const bind=g.bindFramebuffer;g.bindFramebuffer=function(t,f){if(t!==0x8CA8)off=f;return bind.call(g,t,f)};
    // the two sun pictures are off the screen too, but nobody can tell what's in them if there's nothing on it
    const sun=()=>{try{const P=App.gl.properties,m=[SHADE.map,SHADE.rigMap];return m.some(q=>q&&P.get(q).__webglFramebuffer===off)}catch{return false}};
    for(const n of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=g[n];g[n]=function(){if(window.PAINT||off&&!sun())return f.apply(g,arguments)}}return g}};
const shown=async(p,go)=>{await p.evaluate(()=>{window.PAINT=true;try{if(typeof App!=='undefined'&&App.ready){SHADE.stale=2;SHADE.owner=null;App.draw(.001)}}catch{}}).catch(()=>{});try{return await go()}finally{await p.evaluate(()=>{window.PAINT=false}).catch(()=>{})}};
const page=p=>{const s=p.screenshot.bind(p);p.screenshot=o=>shown(p,()=>s(o));return p},context=async c=>{await c.addInitScript(hush);const n=c.newPage.bind(c);c.newPage=async()=>page(await n());return c};
pw.chromium.launch=async o=>{const b=await real(o),n=b.newContext.bind(b);b.newContext=async o=>context(await n(o));b.newPage=async o=>(await b.newContext(o)).newPage();return b};
