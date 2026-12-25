self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!='GET'||u.origin!=location.origin)return;
 const key=u.origin+u.pathname;
 e.respondWith(fetch(r.url,{cache:'no-store'}).then(async x=>{if(x.ok){const c=await caches.open('inv');await c.put(key,x.clone())}return x}).catch(async()=>(await caches.match(key))||Response.error()))});
