/* Keeps the whole game on the device, so it opens with no signal. Written by tools/ship.py: change the template, not sw.js.
   The code has a cache per version. Big things that rarely change (sounds, fonts, pictures, the 3D library) share one, filed under a fingerprint of what's in them, so an update only downloads what's different.
   The engine simulator is on its own: a few megabytes that nobody needs until they build an engine. It's kept the first time it's asked for. So is every line somebody says, and every song you hear out driving.
   Photos of your trucks are on their own too (photo.js puts them there), and stay until trucks look different. */
const V='__V__',ROOT=new URL('./',self.location).href,FILES=__FILES__,BIG=__BIG__,SONG=__SONG__,big=p=>ROOT+p+'?h='+(BIG[p]||SONG[p]),SIM='line-sim-__SIM__',VOICE='line-voice-__VOICE__',SHOTS='line-shots-__LOOK__',TAPES='line-songs';
const get=async(u,n)=>{const r=await fetch(new Request(u,{cache:'reload'}));if(!r.ok)throw Error(n+' '+r.status);return r};
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open('line-'+V),k=await caches.open('line-big');
  await Promise.all([...FILES.map(async f=>{const r=await get(ROOT+f,f);
    // right after a release the page itself can still be the old one for a minute. Then try again another time
    if(f==='index.html'&&!(await r.clone().text()).includes('?v='+V))throw Error('page is behind');await c.put(ROOT+f,r)}),
    ...Object.keys(BIG).map(async p=>{if(!await k.match(big(p)))await k.put(big(p),await get(big(p),p))})])})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const n of await caches.keys())if(n.startsWith('line-')&&n!=='line-'+V&&n!=='line-big'&&n!==SIM&&n!==VOICE&&n!==SHOTS&&n!==TAPES)await caches.delete(n);
  const k=await caches.open('line-big'),s=await caches.open(TAPES),want=new Set(Object.keys(BIG).map(big)),songs=new Set(Object.keys(SONG).map(big));for(const q of await s.keys())if(!songs.has(q.url))await s.delete(q);
  // songs used to come with everything else. A phone that has them already gets to keep them
  for(const q of await k.keys())if(!want.has(q.url)){if(songs.has(q.url)&&!await s.match(q.url))await s.put(q.url,await k.match(q)).catch(()=>{});await k.delete(q)}await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting()});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(ROOT))return;
  const key=q.mode==='navigate'?ROOT+'index.html':q.url,p=decodeURI(key.slice(ROOT.length).split(/[?#]/)[0]),heavy=Object.hasOwn(BIG,p);
  const song=Object.hasOwn(SONG,p),kept=song?TAPES:p.startsWith('sim/')?SIM:/^voice\/.+\.mp3$/.test(p)?VOICE:'';if(kept){e.respondWith((async()=>{const c=await caches.open(kept),k=song?big(p):ROOT+p,r=await c.match(k);if(r)return r;const n=await fetch(new Request(k,{cache:'no-cache'}));if(n.ok)await c.put(k,n.clone()).catch(()=>{});/* no room to keep it is no reason not to play it */return n})());return}
  e.respondWith((async()=>{const c=await caches.open(heavy?'line-big':'line-'+V),r=await c.match(heavy?big(p):key);if(r)return r;return fetch(q)})())});
