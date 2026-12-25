const prefix='bear-one-v', cacheName=prefix+'5'
const assets=["./daily/index.html","./night/index.html","./night/app.js","./songs/index.html","./songs/app.js","./index.html","./shell.js","./design.css","./manifest.webmanifest","./icon.png"]
self.oninstall=e=>{self.skipWaiting();e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)))}
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onmessage=e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()}
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 const path='./'+u.pathname.slice(new URL(self.registration.scope).pathname.length).replace(/(^|\/)$/, '$1index.html')
 if(assets.includes(path))e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(cacheName).then(c=>c.put(path,copy));return r}).catch(()=>caches.open(cacheName).then(c=>c.match(path))))
}
