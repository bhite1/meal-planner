// When changing bundled app files or SDK versions, increment CACHE.
const CACHE = 'meal-planner-v2.5.0';
const SDK_ROOT = 'https://www.gstatic.com/firebasejs/13.5.1/';
const SDK_FILES = ['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(p=>SDK_ROOT+p);
const FILES = ['./','./index.html','./styles.css?v=2.5.0','./app.js?v=2.5.0',
  './firebase-sync.js?v=2.5.0','./firebase-config.js','./meal-plan.json','./manifest.json',
  './icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];
const localFiles = new Set(FILES.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('meal-planner-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
async function pinnedSdk(request){
  const cache=await caches.open(CACHE);
  const cached=await cache.match(request);
  if(cached)return cached;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
}
async function warmSdk(){
  // Optional: do not make the local shell installation depend on a CDN.
  await Promise.allSettled(SDK_FILES.map(url=>pinnedSdk(new Request(url,{mode:'cors',credentials:'omit'}))));
}
self.addEventListener('message',event=>{
  if(event.data==='GET_VERSION')event.ports[0]?.postMessage(CACHE);
  if(event.data==='WARM_SDK')event.waitUntil(warmSdk());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  // Cache public, immutable SDK JavaScript only. Never cache Google sign-in,
  // identity tokens, Firestore requests/responses or other remote data here.
  if(url.href.startsWith(SDK_ROOT)&&url.pathname.endsWith('.js')&&url.origin==='https://www.gstatic.com'){
    event.respondWith(pinnedSdk(event.request).catch(()=>Response.error()));return;
  }
  if(url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  const isNavigation=event.request.mode==='navigate' &&
    (url.pathname===new URL(self.registration.scope).pathname || url.pathname===new URL('./index.html',self.registration.scope).pathname);
  if(!isNavigation&&!localFiles.has(url.href))return;
  const cacheKey=isNavigation?new URL('./index.html',self.registration.scope).href:event.request;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try {
      const response=await fetch(event.request);
      if(response.ok)await cache.put(cacheKey,response.clone());
      return response;
    } catch {
      return (await cache.match(cacheKey))||Response.error();
    }
  })());
});
