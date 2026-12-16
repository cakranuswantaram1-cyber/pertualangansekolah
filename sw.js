// Service worker: selalu mengambil versi terbaru kalau ada internet, memakai simpanan kalau offline.
// Mengubah index.html saja cukup diunggah ulang. CACHE_NAME dinaikkan hanya bila daftar berkas berubah.
const CACHE_NAME="mi-islamiyah-game-v2";
const urlsToCache=["./","./index.html","./manifest.json","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-192.png","./icons/maskable-512.png","https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
self.addEventListener("install",e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(urlsToCache.map(u=>new Request(u,{cache:"reload"})))));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("mi-islamiyah-game-")&&n!==CACHE_NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET")return;
  // berkas game sendiri: tanyakan ke server, jangan pakai simpanan lama milik browser
  const milikSendiri=new URL(req.url).origin===self.location.origin;
  const jaringan=fetch(milikSendiri?new Request(req.url,{cache:"no-cache",credentials:"same-origin"}):req).then(async r=>{
    if(r.ok||r.type==="opaque"){const c=await caches.open(CACHE_NAME);await c.put(req,r.clone())}
    return r;
  });
  const simpanan=()=>caches.match(req,{ignoreSearch:true});
  // internet lambat: setelah 5 detik pakai simpanan dulu, unduhan tetap diteruskan untuk dibuka berikutnya
  const lambat=new Promise(ok=>setTimeout(ok,5000)).then(simpanan).then(r=>r||jaringan);
  e.respondWith(Promise.race([jaringan,lambat]).catch(async()=>(await simpanan())||Response.error()));
  e.waitUntil(jaringan.catch(()=>{}));
});
