// Cache the locked shell and ciphertext only. Restrict all routing to this project.
const prefix='tg-web-offline-v1-';
const name=prefix+'890112aa7ec65da5';
const page=new URL('./',self.registration.scope).href;
const files=['./','./icon.png','./manifest.webmanifest','./course-d073af8158d9140a.bin'].map(f=>new URL(f,page).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name);
    await cache.addAll(files.map(f=>new Request(f,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  url.hash='';url.search='';
  const key=url.href===page+'index.html'?page:url.href;
  if(files.includes(key))event.respondWith(caches.open(name).then(async c=>(await c.match(key))||fetch(req)));
});
