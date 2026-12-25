/* What makes the page an app. It keeps itself on the phone so it opens with no signal, offers to sit on the home screen,
   keeps the screen awake while you drive, and swaps in a new version when you aren't in the middle of something.
   Only the website loads this file. Inside Claude the game runs without it. */
"use strict";
{
const B=[$('appb'),$('appt')],alone=()=>navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches,
  ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
let ask=null,next=null,touched=false,going=false;
for(const n of['pointerdown','keydown'])addEventListener(n,()=>touched=true,{capture:true,once:true});

/* ---------- the one button up top: a new version if there is one, otherwise the home screen ---------- */
const show=()=>{const t=next?'Update':alone()?'':ask||ios?'Add to home screen':'';for(const b of B){b.hidden=!t;b.textContent=t;b.classList.toggle('cta',!!next)}};
for(const b of B)b.onclick=async()=>{if(next){if(Shop.draft){App.warn('Save your changes or undo them first, then update.');return}swap(true);return}
  if(ask){const a=ask;ask=null;a.prompt();await a.userChoice.catch(()=>{});show();return}guide()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;show()});addEventListener('appinstalled',()=>{ask=null;show()});

// iPhones won't let a page add itself, so say exactly where to tap
const SHARE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 6.5L12 2.8l4 3.7M7 10H5.5v10.5h13V10H17"/></svg>',DOTS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6"/></svg>';
const step=(...k)=>el('li',{},el('span',{},...k)),icon=h=>{const s=el('span');s.innerHTML=h;return s.firstChild},b=t=>el('b',{textContent:t});
const guide=()=>{const made=Store.backup(),some=made.rigs.length+made.runs.length,say=el('p',{class:'say',role:'status'}),tell=t=>say.textContent=t,from=document.activeElement,shut=()=>{box.remove();from?.focus?.()};
  const box=el('div',{class:'veil',on:{click:e=>{if(e.target===box)shut()},keydown:e=>{if(e.key==='Escape')shut()}}},el('section',{class:'panel',role:'dialog','aria-labelledby':'apph'},el('h2',{id:'apph',textContent:'Put it on your home screen'}),el('p',{class:'say',textContent:'Then it opens full screen and runs with no signal.'}),
    el('ol',{class:'steps'},step('Tap Share ',icon(SHARE),'. In newer Safari it’s behind the ',icon(DOTS),' button.'),step('Scroll down and tap ',b('Add to Home Screen'),'.'),step('Leave ',b('Open as Web App'),' on and tap Add.')),
    el('p',{class:'say',textContent:some?'The app keeps its own garage, apart from this page. Save a backup here, then load it there from the Build file tab.':'Do it before you build anything. The app keeps its own garage, apart from this page.'}),say,
    el('div',{class:'row',style:'justify-content:flex-end'},some?el('button',{textContent:'Save a backup',on:{click:()=>Shop.keep(tell)}}):null,el('button',{class:'cta',textContent:'Got it',on:{click:shut}}))));document.body.append(box);box.querySelector('.cta').focus()};

/* ---------- on the phone for good ---------- */
const SW=navigator.serviceWorker,idle=()=>App.ready&&(App.mode==='garage'||App.mode==='title')&&!Shop.draft&&$('maker').hidden,mine=document.querySelector('script[src*="game.js"]')?.src.match(/v=(\w+)/)?.[1]||'',
  // the old version is supposed to let go right away, but it can hang on for minutes. Leaving the page makes it, so if it hasn't, leave. Once, or a bad update would go around in circles
  swap=asked=>{going=true;next.postMessage('go');let tried='';try{tried=sessionStorage.getItem('line-from');sessionStorage.setItem('line-from',mine)}catch{}if(asked||tried!==mine)setTimeout(()=>location.reload(),3500)};
if(SW){SW.addEventListener('controllerchange',()=>{if(going)location.reload()});
  const start=()=>SW.register('sw.js').then(reg=>{
    // a fresh version that lands before you've touched anything goes straight in. After that it waits for the button, or the next time you open it
    const got=w=>{if(!w||!SW.controller||next===w)return;next=w;show();let t0=Date.now();const wait=setInterval(()=>{if(!App.ready)t0=Date.now();if(touched||Date.now()-t0>2e4)clearInterval(wait);else if(idle()){clearInterval(wait);swap()}},200)};
    if(SW.controller)reg.update().catch(()=>{});got(reg.waiting);
    // opening the page makes the browser look for a new version by itself, and it can be halfway in before this gets to listen. So check for that one too, or it sits there until the next time
    const watch=w=>{if(!w)return;if(w.state==='installed')got(w);else w.addEventListener('statechange',()=>{if(w.state==='installed')got(w)})};watch(reg.installing);reg.addEventListener('updatefound',()=>watch(reg.installing));
    let last=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>18e5){last=Date.now();reg.update().catch(()=>{})}})}).catch(e=>console.warn('offline copy',e));
  if(document.readyState==='complete')start();else addEventListener('load',start)}
if(alone())navigator.storage?.persist?.().catch(()=>{});

/* ---------- the screen stays on while you drive ---------- */
let lock=null;const awake=async on=>{try{if(on&&!lock){lock=await navigator.wakeLock?.request('screen');lock?.addEventListener('release',()=>lock=null)}else if(!on&&lock){const l=lock;lock=null;await l.release()}}catch{lock=null}};
App.onmode=m=>awake(m==='drive');document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake(App.mode==='drive')});
show();
}
