// Keep the cache limited to this page. Adjacent GitHub Pages projects share this origin.
const prefix='proteam-v', key=prefix+'6';
const files=['./','./index.html','./style.css?v=6','./icon.svg','./stage.js?v=6','./rig.js?v=6','./music.js?v=4','./minis.js',
  './winter.js','./assets/harmony.webp','./assets/huawei.svg',
  './assets/crew.webp?v=6','./assets/pizza.webp','./assets/clean.webp?v=6','./assets/back.webp','./assets/club.webp','./assets/lounge.webp'];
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
  // Scene and edition links share the same offline HTML shell.
  if(e.request.mode==='navigate'&&/\/(index\.html)?$/.test(url.pathname))url.search='';
  if(!pages.has(url.href))return;
  e.respondWith(caches.open(key).then(async cache=>(await cache.match(url.href))||fetch(e.request)));
});
