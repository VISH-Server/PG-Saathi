const C='pgsaathi-v3',F=['./','index.html','manifest.json','icon-192.png','icon-512.png','cloud.js','firebase-config.js',
...['app','auth','firestore'].map(n=>'https://www.gstatic.com/firebasejs/10.14.1/firebase-'+n+'-compat.js')];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request;
if(q.method!=='GET'||![location.origin,'https://www.gstatic.com'].includes(new URL(q.url).origin))return;
e.respondWith(fetch(q).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(q,x))}return r})
.catch(()=>caches.match(q,{ignoreSearch:true})))});
