/* Keeps the whole game on the device, so it opens with no signal. Written by tools/ship.py: change the template, not sw.js. */
const V='585d99e2da',ROOT=new URL('./',self.location).href,FILES=["index.html", "app.js?v=585d99e2da", "art.js?v=585d99e2da", "audio.js?v=585d99e2da", "build-format.md", "controls.js?v=585d99e2da", "fonts/overpass.woff2", "fonts/permanent-marker.woff2", "game.js?v=585d99e2da", "garage.js?v=585d99e2da", "icons/192.png", "icons/touch.png", "lib/three-lib.js?v=585d99e2da", "manifest.webmanifest", "physics.js?v=585d99e2da", "rigs.js?v=585d99e2da", "rigview.js?v=585d99e2da", "shop.js?v=585d99e2da", "stage.js?v=585d99e2da", "store.js?v=585d99e2da", "terrain.js?v=585d99e2da", "track.js?v=585d99e2da", "trail.js?v=585d99e2da"];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open('line-'+V);
  await Promise.all(FILES.map(async f=>{const r=await fetch(new Request(ROOT+f,{cache:'reload'}));if(!r.ok)throw Error(f+' '+r.status);
    // right after a release the page itself can still be the old one for a minute. Then try again another time
    if(f==='index.html'&&!(await r.clone().text()).includes('?v='+V))throw Error('page is behind');await c.put(ROOT+f,r)}))})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('line-')&&k!=='line-'+V)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting()});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(ROOT))return;
  const key=q.mode==='navigate'?ROOT+'index.html':q.url;
  e.respondWith((async()=>{const c=await caches.open('line-'+V),r=await c.match(key);if(r)return r;return fetch(q)})())});
