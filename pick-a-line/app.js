/* What makes the page an app. It keeps itself on the phone so it opens with no signal, offers to sit on the home screen,
   keeps the screen awake while you drive, and swaps in a new version when you aren't in the middle of something.
   Only the website loads this file. Inside Claude the game runs without it. */
"use strict";
{
const B=[$('appb'),$('appt')],alone=()=>navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches,
  ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
let ask=null,next=null,going=false,reg_=null;

/* ---------- the one button up top: a new version if there is one, otherwise the home screen ---------- */
const show=()=>{const t=next?'Update':alone()?'':ask||ios?'Add to home screen':'';for(const b of B){b.hidden=!t;b.textContent=t;b.classList.toggle('cta',!!next)}};
for(const b of B)b.onclick=async()=>{if(next){if(Shop.draft&&(Bench.on||!Shop.kept)){App.warn('Save your changes or undo them first, then update.');return}swap();return}
  if(ask){const a=ask;ask=null;a.prompt();await a.userChoice.catch(()=>{});show();return}guide()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;show()});addEventListener('appinstalled',()=>{ask=null;show()});

// iPhones won't let a page add itself, so say exactly where to tap
const SHARE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 6.5L12 2.8l4 3.7M7 10H5.5v10.5h13V10H17"/></svg>',DOTS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6"/></svg>';
const step=(...k)=>el('li',{},el('span',{},...k)),icon=h=>{const s=el('span');s.innerHTML=h;return s.firstChild},b=t=>el('b',{textContent:t});
const guide=()=>{const made=Store.backup(),some=made.rigs.length+made.runs.length+(made.more.career?1:0),say=el('p',{class:'say',role:'status'}),tell=t=>say.textContent=t,from=document.activeElement,shut=()=>{box.remove();from?.focus?.()};
  const box=el('div',{class:'veil',on:{click:e=>{if(e.target===box)shut()},keydown:e=>{if(e.key==='Escape')shut()}}},el('section',{class:'panel',role:'dialog','aria-labelledby':'apph'},el('h2',{id:'apph',textContent:'Put it on your home screen'}),el('p',{class:'say',textContent:'Then it opens full screen and runs with no signal.'}),
    el('ol',{class:'steps'},step('Tap Share ',icon(SHARE),'. In newer Safari it’s behind the ',icon(DOTS),' button.'),step('Scroll down and tap ',b('Add to Home Screen'),'.'),step('Leave ',b('Open as Web App'),' on and tap Add.')),
    el('p',{class:'say',textContent:some?'The app keeps its own garage, apart from this page. Save a backup here, then load it there from the Build file tab.':'Do it before you build anything. The app keeps its own garage, apart from this page.'}),say,
    el('div',{class:'row',style:'justify-content:flex-end'},some?el('button',{textContent:'Save a backup',on:{click:()=>Shop.keep(tell)}}):null,el('button',{class:'cta',textContent:'Got it',on:{click:shut}}))));document.body.append(box);box.querySelector('.cta').focus()};

/* ---------- on the phone for good ---------- */
const SW=navigator.serviceWorker;let left=false;const anew=()=>{if(!left){left=true;location.reload()}},
  // the old version is supposed to let go right away, but it can hang on for minutes. Leaving the page makes it, so if it hasn't, leave
  swap=()=>{going=true;next.postMessage('go');setTimeout(anew,3500)};
if(SW){SW.addEventListener('controllerchange',()=>{if(going)anew()});
  const start=()=>SW.register('sw.js').then(reg=>{reg_=reg;
    // a fresh version waits for the button, or the next time you open it. It used to go straight in if you hadn't touched anything, and all you saw was the name coming up two or three times over.
    // One that's already here when the page opens goes in before anything's on the screen (tools/ship.py)
    const got=w=>{if(!w||!SW.controller||next===w)return;next=w;show()};
    if(SW.controller)reg.update().catch(()=>{});got(reg.waiting);
    // opening the page makes the browser look for a new version by itself, and it can be halfway in before this gets to listen. So check for that one too, or it sits there until the next time
    const watch=w=>{if(!w)return;if(w.state==='installed')got(w);else w.addEventListener('statechange',()=>{if(w.state==='installed')got(w)})};watch(reg.installing);reg.addEventListener('updatefound',()=>watch(reg.installing));
    let last=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>18e5){last=Date.now();reg.update().catch(()=>{})}})}).catch(e=>console.warn('offline copy',e));
  if(document.readyState==='complete')start();else addEventListener('load',start)}

/* ---------- Check for update, in settings ----------
   Looks the same way the game does by itself when it opens, and says what it found */
const look=async say=>{if(next)return'ready';if(!reg_||navigator.onLine===false)return'no';const late=new Promise((_,no)=>setTimeout(()=>no(Error('slow')),2e4));try{await Promise.race([reg_.update(),late])}catch{return next?'ready':'no'}
  const w=reg_.installing;if(w){say('There’s a new one. Getting it now.');await new Promise(ok=>{const f=()=>{if(w.state!=='installing')ok()};w.addEventListener('statechange',f);f()});if(w.state==='redundant')return'no'}if(reg_.waiting&&SW.controller){next=reg_.waiting;show()}return next?'ready':'now'};
App.updates=()=>{const says={now:'You’re up to date.',no:'Couldn’t check. Make sure you’re online and try again.'},line=el('p',{class:'say',role:'status'}),b=el('button',{type:'button',on:{click:async()=>{if(next){B[0].onclick();return}b.disabled=true;b.textContent='Checking';line.textContent='';const r=await look(t=>line.textContent=t);b.disabled=false;tell(r)}}}),
    // putting it in starts the page over, so not in the middle of a drive
    out=()=>['title','garage'].includes(App.mode),tell=r=>{const on=r==='ready'&&out();b.hidden=r==='ready'&&!on;b.classList.toggle('cta',on);b.textContent=on?'Update':'Check for update';line.textContent=r==='ready'?on?'An update’s ready. It starts the game over, and your saves stay.':'An update’s ready. Go back to the garage to put it in.':says[r]||''};
  tell(next?'ready':'');return[el('div',{class:'ln'},el('span',{textContent:'Updates'}),b),line]};
if(alone())navigator.storage?.persist?.().catch(()=>{});

/* ---------- the strip along the bottom ----------
   Open a home screen app with the phone already sideways and iOS 27 leaves room for the status bar it would have had upright. The page comes out short by that much, and
   nothing can be drawn where it stops (WebKit bug 336512). Turning the phone upright and back is what gets it back. So: try everything a page is able to try, and if the phone
   won't have it, say how, and make the strip the color of the ground so it isn't a gray bar */
const root=document.documentElement,edge=document.querySelector('meta[name="theme-color"]'),snooze=ms=>new Promise(r=>setTimeout(r,ms));
const missing=()=>{if(!alone()||!ios)return 0;const a=Math.min(screen.width,screen.height),b=Math.max(screen.width,screen.height),d=(innerWidth>innerHeight?a:b)-innerHeight;return d>24&&d<120?d:0};
let healing=false,told=false,due=0,asked=null,was=null;const heal=async()=>{if(healing||!missing())return;healing=true;const V=document.querySelector('meta[name=viewport]'),was=V.content,flat=innerWidth>innerHeight;
  root.classList.add('named');/* taking the page away and putting it back would write the name out all over again */
  for(const go of[()=>{root.style.display='none';root.offsetHeight;root.style.display=''},()=>{V.content=was.replace('cover','auto');root.offsetHeight},()=>{V.content=was;root.offsetHeight},flat&&screen.orientation?.lock&&(async()=>{await screen.orientation.lock('portrait');await snooze(450);screen.orientation.unlock()})]){if(!go)continue;try{await go()}catch{}await snooze(240);if(!missing())break}V.content=was;healing=false;due=0;
  if(missing()&&flat&&!told){told=true;while(!App.ready)await snooze(300);await snooze(1800);if(missing())App.tip('Turn your phone upright and back, and the picture fills the screen.')}},
  // what color the very bottom of the picture is
  match=()=>{const m=missing();if(!m){if(root.style.getPropertyValue('--strip')){root.style.removeProperty('--strip');if(edge)edge.content='#252b2d'}due=performance.now()+3000;return}due=performance.now()+(App.mode==='drive'?2500:900);try{const g=App.gl.getContext(),w=g.drawingBufferWidth;
    // asking for a dot back makes the page stand there until the whole frame's been drawn, and this comes around every couple of seconds while you're driving. So it asks, and picks up the answer a few frames later
    if(asked)return;const b=g.createBuffer();g.bindBuffer(g.PIXEL_PACK_BUFFER,b);g.bufferData(g.PIXEL_PACK_BUFFER,w*4,g.STREAM_READ);g.readPixels(0,1,w,1,g.RGBA,g.UNSIGNED_BYTE,0);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);asked={g,b,w,s:g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0),t:performance.now()};g.flush()}catch{}},
  // painting that color paints the whole page again, so it's only for a change you'd see
  answer=()=>{const{g,b,w,s,t}=asked;if(g.getSyncParameter(s,g.SYNC_STATUS)!==g.SIGNALED){if(performance.now()-t>2e3){asked=null;g.deleteSync(s);g.deleteBuffer(b)}return}asked=null;try{const p=new Uint8Array(w*4),c=[0,0,0],n=9;g.bindBuffer(g.PIXEL_PACK_BUFFER,b);g.getBufferSubData(g.PIXEL_PACK_BUFFER,0,p);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.deleteSync(s);g.deleteBuffer(b);
    /* nothing's been drawn, so there's no color to match, and this would turn the page black */if(!p.some((v,i)=>i%4<3&&v))return;for(let i=0;i<n;i++)for(let k=0,o=Math.floor(w*(i+.5)/n)*4;k<3;k++)c[k]+=p[o+k]/n;if(was&&root.style.getPropertyValue('--strip')&&Math.abs(c[0]-was[0])+Math.abs(c[1]-was[1])+Math.abs(c[2]-was[2])<45)return;was=c;Lab.jotted('strip color');const h='#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');root.style.setProperty('--strip',h);if(edge)edge.content=h}catch{}};
if(ios&&alone()){const draw=App.draw;App.draw=dt=>{draw(dt);if(asked)answer();else if(performance.now()>due)match()};(async()=>{while(!App.ready)await snooze(100);await snooze(300);heal()})();document.addEventListener('visibilitychange',()=>{if(!document.hidden){told=true;setTimeout(heal,500)}});addEventListener('resize',()=>due=0)}

/* ---------- in the Dock on a Mac ----------
   Safari's web apps can run the page right up under the red, yellow and green buttons, and don't say so (the safe area stays at nothing). So work it out: it's Safari on a Mac,
   it's its own window, and the page is as tall as the window, which leaves no title bar for them to sit in. Everything along the top moves down past them (--tb in ui.css).
   Full screen puts the buttons away, so then it moves back */
const mac=!ios&&/^Mac/.test(navigator.platform)&&/Apple/.test(navigator.vendor)&&!navigator.maxTouchPoints,lights=()=>{const was=root.classList.contains('lights'),on=mac&&alone()&&outerHeight-innerHeight<20&&innerHeight<screen.height-4;if(was!==on){root.classList.toggle('lights',on);dispatchEvent(new Event('resize'))}};
if(mac){lights();addEventListener('resize',lights)}

/* ---------- the screen stays on while you drive ---------- */
let lock=null;const awake=async on=>{try{if(on&&!lock){lock=await navigator.wakeLock?.request('screen');lock?.addEventListener('release',()=>lock=null)}else if(!on&&lock){const l=lock;lock=null;await l.release()}}catch{lock=null}};
App.onmode=m=>awake(m==='drive'||Pad.on);App.awake=awake; // nobody's touching the glass with a controller, so it'd go dark in the garage
document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake(App.mode==='drive')});
show();
}
