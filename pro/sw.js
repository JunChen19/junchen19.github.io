// Keep the cache limited to this page. Adjacent GitHub Pages projects share this origin.
const prefix='proteam-v', key=prefix+'5';
const files=['./','./index.html','./style.css?v=4','./icon.svg','./stage.js?v=5','./rig.js','./music.js?v=4','./minis.js',
  './winter.js','./assets/harmony.webp','./assets/huawei.svg',
  './assets/crew.webp','./assets/pizza.webp','./assets/clean.webp','./assets/back.webp','./assets/club.webp','./assets/lounge.webp'];
const pages=new Set(files.map(s=>new URL(s,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(key);
  await cache.addAll(files.map(f=>new Request(f,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(e.request.mode==='navigate'){
    url.searchParams.delete('scene');
    url.searchParams.delete('v');
  }
  if(!pages.has(url.href))return;
  e.respondWith(caches.open(key).then(async cache=>(await cache.match(url.href))||fetch(e.request)));
});
