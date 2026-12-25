const prefix='bear-one-v', cacheName=prefix+'2'
const assets=["./daily/index.html","./night/index.html","./night/app.js","./songs/index.html","./songs/app.js","./index.html","./shell.js","./design.css","./theme.js","./manifest.webmanifest","./icon.png"]
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))))
self.onmessage=e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()}
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 const path='./'+u.pathname.slice(new URL(self.registration.scope).pathname.length).replace(/(^|\/)$/, '$1index.html')
 if(assets.includes(path))e.respondWith(caches.open(cacheName).then(async c=>await c.match(path)||fetch(e.request)))
}