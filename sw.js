// Store only the sealed shell and ciphertext. Never cache the page's fragment or key.
const prefix='tg-web-offline-v1-';
const name=prefix+'37cac84873d72bca';
const page=new URL('./',self.registration.scope).href;
const files=['./','./icon.png','./manifest.webmanifest'].map(f=>new URL(f,page).href);
const pages='tg-web-sealed-frames-v1';
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name);
    await cache.addAll(files.map(f=>new Request(f,{cache:'reload',credentials:'omit'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
async function navigation(){
  const cache=await caches.open(name);
  const saved=await cache.match(page);
  const controller=new AbortController();
  const timeout=saved?setTimeout(()=>controller.abort(),3500):null;
  try{
    const response=await fetch(page,{cache:'no-cache',referrerPolicy:'no-referrer',credentials:'omit',signal:controller.signal});
    if(response.ok&&response.headers.get('content-type')?.includes('text/html'))return response;
    return saved||response;
  }catch(e){
    if(saved)return saved;
    throw e;
  }finally{clearTimeout(timeout)}
}
async function frame(key){
  const cache=await caches.open(pages);
  const saved=await cache.match(key);
  if(saved)return saved;
  const response=await fetch(key,{credentials:'omit',referrerPolicy:'no-referrer'});
  if(response.ok&&!response.headers.get('content-type')?.includes('text/html')){
    try{await cache.put(key,response.clone())}catch{}
  }
  return response;
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  url.hash='';url.search='';
  const key=url.href===page+'index.html'?page:url.href;
  if(key===page)event.respondWith(navigation());
  else if(files.includes(key))event.respondWith(caches.open(name).then(async c=>(await c.match(key))||fetch(req)));
  else if(key.startsWith(page)&&/^(?:img|q)-[\da-f]{24}\.bin$/.test(key.slice(page.length)))event.respondWith(frame(key));
});
