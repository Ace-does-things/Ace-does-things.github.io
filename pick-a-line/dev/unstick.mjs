// the buttons on the dev screen for a frame rate that's fallen and won't come back (Lab.TRY), and holding on to the last picture. node dev/unstick.mjs [PICTURES]
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),pics=process.argv[2];
const site=path.resolve(new URL('..',import.meta.url).pathname),port=9500+Math.floor(Math.random()*200),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']}),p=await(await b.newContext({viewport:{width:852,height:393},hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(120000);
let bad=0;const errs=[],ok=(n,v,x='')=>{if(v!==true)bad++;console.log(v===true?'  ok  ':' FAIL ',n,v===true?x:JSON.stringify(v)?.slice(0,300))};p.on('pageerror',e=>errs.push(e.message));
await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));
const open=async()=>{await p.goto('about:blank');await p.goto(`http://localhost:${port}/page.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready');await p.evaluate(()=>{App.setGfx({...App.SETS.Low,glow:0});App.setMap('idaho','cedar');App.drive()});await p.waitForFunction('App.mode==="drive"&&$("loading").classList.contains("gone")')};
await open();const nap=ms=>p.waitForTimeout(ms);
ok('nobody sees any of it without the password',await p.evaluate(async()=>{Lab.row=true;for(let i=0;i<4;i++)Lab.beat(true);const r=!Lab.on&&!$('labt')&&!App.gl.getContext().getContextAttributes().preserveDrawingBuffer;Lab.row=false;return r}));
await p.evaluate(()=>{Lab.on=true;Lab.tab='nums';Lab.show()});await p.waitForFunction('App.mode==="pause"');const seg=(n,t)=>p.evaluate(([n,t])=>{const l=[...$('labbox').querySelectorAll('.ln')].find(e=>e.textContent.startsWith(n));[...l.querySelectorAll('button')].find(b=>b.textContent===t).click();return 1},[n,t]);
if(pics){await p.evaluate('[...$("labbox").querySelectorAll("h3")].find(e=>/drops/.test(e.textContent)).scrollIntoView()');await p.screenshot({path:pics+'/page.png'})}
await seg('Buttons while','On');ok('they wait until you’re driving',await p.evaluate('!$("labt")||$("labt").hidden'));await p.evaluate('Lab.show(false);App.pause(false)');await p.waitForFunction('$("labt")&&!$("labt").hidden');ok('then they’re on the screen, all three',await p.evaluate('$("labt").querySelectorAll("button").length===3'));
if(pics)for(const[n,w,h]of[['wide',852,393],['tall',393,852],['mac',1280,800]]){await p.setViewportSize({width:w,height:h});await nap(900);await p.screenshot({path:`${pics}/${n}.png`})}await p.setViewportSize({width:852,height:393});await nap(500);
// a real press. Watches when frames get drawn
await p.evaluate(()=>{window.F=[];const d=App.draw;App.draw=dt=>{F.push([performance.now(),dt]);d(dt)};1});
await p.evaluate(()=>{window.T0_=performance.now();$('labt').querySelector('[data-k=rest]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});await nap(1500);
ok('Rest stops everything for about a third of a second',await p.evaluate(()=>{const l=F.filter(q=>q[0]>T0_);return l.length>1&&l[0][0]-T0_>300&&l[0][0]-T0_<900||l.map(q=>q[0]-T0_)}));ok('and the truck doesn’t jump after it',await p.evaluate('Math.max(...F.map(q=>q[1]))<.07||Math.max(...F.map(q=>q[1]))'));
ok('one at a time',await p.evaluate('$("labt").querySelector("button").disabled&&(Lab.attempt("push"),!Lab.pushing)'));await p.waitForFunction('Lab.tries.length===1');ok('it writes down before and after',await p.evaluate('/^Rest: \\d+ to \\d+$/.test(Lab.tried(Lab.tries[0]))&&$("labt").textContent.includes(Lab.tried(Lab.tries[0]))'),await p.evaluate('Lab.tried(Lab.tries[0])'));
await p.evaluate('window.W0=App.gl.domElement.width;1');await p.dispatchEvent('#labt [data-k=soft]','pointerdown');ok('Softer draws fewer pixels, right away',await p.evaluate('Math.abs(App.gl.domElement.width/W0-.6)<.01||[App.gl.domElement.width,W0]'));
await p.evaluate('App.pause(true)');await p.waitForFunction('$("labt").hidden');ok('a pause puts them away and doesn’t leave half a try behind',await p.evaluate('!Lab.trial&&!!App.soft'));await p.evaluate('App.pause(false)');await p.waitForFunction('!$("labt").hidden');
await p.dispatchEvent('#labt [data-k=soft]','pointerdown');ok('and again makes it sharp',await p.evaluate('App.gl.domElement.width===W0'));
// by itself, with pretend frame rates
await p.evaluate(()=>{App.frozen=true;Lab.trial=null;Lab.gap=-1e9;Lab.lately=[];Lab.tries=[];window.feed=(v,n)=>{for(let i=0;i<n;i++){App.fps=v;Lab.beat(true)}};1});
await p.evaluate('Lab.show();1');await seg('Or by itself','Rest');await p.evaluate('Lab.show(false);App.pause(false);App.mode');
ok('by itself, it leaves a phone that’s always slow alone',await p.evaluate('feed(30,40),!Lab.trial&&!Lab.tries.length'));ok('and a single hiccup',await p.evaluate('feed(60,20),feed(30,2),feed(60,6),!Lab.trial'));ok('but steps in when sixty turns into thirty and stays there',await p.evaluate('feed(30,5),Lab.trial?.k==="rest"&&Lab.hold>0'));
ok('and says what it did',await p.evaluate('feed(60,9),Lab.tried(Lab.tries.at(-1))==="Rest by itself: 30 to 60"||Lab.tries'));ok('it’s in the bug report',await p.evaluate('Lab.report().then(t=>t.includes("Rest by itself: 30 to 60")||t)'));
ok('Push gives up by itself',await p.evaluate(()=>{Lab.hold=0;Lab.trial=null;Lab.attempt('push');const a=performance.now();Lab.push(a);const d=performance.now()-a;Lab.pushing=1;Lab.push(a);return d>12&&d<25&&!Lab.pushing||d}));
// locking it, or leaving
await p.evaluate('Lab.trial=null;Lab.soften(true);Lab.on=false;Lab.beat(true);1');ok('locking the screen takes it all away',await p.evaluate('$("labt").hidden&&!App.soft&&App.gl.domElement.width===W0'));
// the last picture
await p.evaluate('App.frozen=false;localStorage["line-holdpic"]="true";1');const seen=()=>p.evaluate(async()=>{App.frozen=true;await new Promise(r=>setTimeout(r,250));const g=App.gl.getContext(),q=new Uint8Array(4);g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(g.drawingBufferWidth>>1,g.drawingBufferHeight>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,q);return q[0]+q[1]+q[2]});
const before=await seen();await open();const after=await seen();ok('holding the last picture works from the next time you open it',before===0&&after>0||[before,after]);
ok('no errors',errs.length?errs:true);console.log(bad?`\n${bad} FAILED`:'\nall good');await b.close();sv.kill();process.exit(bad?1:0);
