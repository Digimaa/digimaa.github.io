// DigiMaa root service worker for the landing-page layout.
// Replaces the old root-scope app SW (digimaa-v24) on returning visitors' browsers.
// - Serves everything network-first (same as before), so updates show up right away.
// - Offline: navigations under /app/ get the cached app shell (/app/index.html);
//   navigations to the root get the cached landing page.
// - Never caches version.json.
const C='digimaa-landing-v3';
const SHELL=['./','index.html','landing.css','logo/digimaa-header-lockup.png','logo/favicon-192.png','logo/digimaa-mark.png','app/','app/index.html'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',ev=>{const req=ev.request;if(req.method!=='GET')return;
 const u=new URL(req.url);if(u.origin!==self.location.origin)return;
 if(u.pathname.startsWith('/app/'))return; // the app's own /app/sw.js handles its files when installed; otherwise network
 if(u.pathname.endsWith('/version.json')){ev.respondWith(fetch(new Request(req,{cache:'no-store'})).catch(()=>caches.match('version.json')));return}
 ev.respondWith(fetch(req).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(req.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html')?'index.html':req,cp)).catch(()=>{})}return r})
  .catch(async()=>{if(req.mode==='navigate')return(await caches.match('index.html'))||Response.error();return(await caches.match(req))||Response.error()}));
});
