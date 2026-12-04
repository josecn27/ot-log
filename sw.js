const C='otlog-v13';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./handbook.js','./tools.js','./docs.js','./t3.js','./t4.js','./t5.js','./t6.js','./t7.js','./t8.js','./t9.js','./t10.js','./plantdata.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./tex/cloud_far.webp','./tex/cloud_mid.webp','./tex/cloud_near.webp','./tex/fog1.webp','./tex/fog2.webp','./tex/frost.webp'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range')||/\.mp4(\?|$)/.test(r.url))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}return res}).catch(()=>caches.match(r).then(x=>x||caches.match('./index.html'))))});
