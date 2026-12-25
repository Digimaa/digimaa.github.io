// DigiMaa SW v15: network-first shell; never cache version.json; distinct single/all manifests + Child app icon; skipWaiting+claim.
const C='digimaa-v37';
const VER='1.3.7';
const SHELL=['./','index.html','style.css','i18n.js','i18n-ob.js','i18n-sub.js','i18n-ux.js','i18n-ux2.js','i18n-hs.js','i18n-nag.js','i18n-wx.js','i18n-v15.js','i18n-v16.js','voice-clips.js','speech.js','subscription.js','adapt.js','app.js','icon-192.png','icon-512.png','child-icon-192.png','child-icon-512.png','version.json'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
async function icon(e,c,size){try{const cv=new OffscreenCanvas(size,size),g=cv.getContext('2d');g.fillStyle=c;g.fillRect(0,0,size,size);g.font=`${size*.6}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(e,size/2,size*.55);
 return new Response(await cv.convertToBlob({type:'image/png'}),{headers:{'Content-Type':'image/png'}})}catch(x){return fetch('icon-512.png')}}
self.addEventListener('fetch',ev=>{const u=new URL(ev.request.url);if(ev.request.method!=='GET'||u.origin!==self.location.origin)return;
 const base=self.registration.scope;
 if(u.pathname.endsWith('/version.json')){ev.respondWith(fetch(new Request(ev.request,{cache:'no-store'})).catch(()=>caches.match('version.json')));return}
 if(u.pathname.endsWith('/manifest.webmanifest')&&u.searchParams.get('all')==='1'){const r=u.searchParams.get('r')||'',d=u.searchParams.get('d')||'';
  const start=base+'?child=1&share=1'+(r?'&r='+encodeURIComponent(r):'')+(d?'&d='+encodeURIComponent(d):'');
  ev.respondWith(new Response(JSON.stringify({id:base+'?id=digimaa-routines-all',name:'DigiMaa Routines',short_name:'Routines',start_url:start,scope:base,display:'standalone',launch_handler:{client_mode:['navigate-new','auto']},background_color:'#f0f9ff',theme_color:'#0284c7',description:'DigiMaa Routines © DigiMaa, LLC',
   icons:[{src:base+'child-icon-192.png',sizes:'192x192',type:'image/png'},{src:base+'child-icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}),{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store'}}));return}
 if(u.pathname.endsWith('/manifest.webmanifest')&&u.searchParams.get('r')){const r=u.searchParams.get('r'),n=u.searchParams.get('n')||'Routine',e=u.searchParams.get('e')||'⭐',c=u.searchParams.get('c')||'#4f46e5',d=u.searchParams.get('d')||'',isSingle=u.searchParams.get('single')==='1',q=`e=${encodeURIComponent(e)}&c=${encodeURIComponent(c)}`;
  const start=base+(u.searchParams.get('ch')==='1'?'?child=1&share=1&':'?')+(isSingle?'single=1&':'')+'r='+encodeURIComponent(r)+(d?'&d='+encodeURIComponent(d):'');
  const manId=base+'?id='+(isSingle?'digimaa-single-':'digimaa-')+encodeURIComponent(r);
  ev.respondWith(new Response(JSON.stringify({id:manId,name:n,short_name:n.length>12?n.slice(0,12):n,start_url:start,scope:base,display:'standalone',launch_handler:{client_mode:['navigate-new','auto']},background_color:'#f5f5ff',theme_color:c,description:'DigiMaa © DigiMaa, LLC',
   icons:[{src:base+'routine-icon-192.png?'+q,sizes:'192x192',type:'image/png'},{src:base+'routine-icon-512.png?'+q,sizes:'512x512',type:'image/png',purpose:'any maskable'}]}),{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store'}}));return}
 const m=/routine-icon-(\d+)\.png$/.exec(u.pathname);if(m){ev.respondWith(icon(u.searchParams.get('e')||'⭐',u.searchParams.get('c')||'#4f46e5',+m[1]));return}
 const isShell=ev.request.mode==='navigate'||/\.(html|js|css)$/.test(u.pathname)||/\/(i18n[^/]*|app|adapt|speech|subscription|voice-clips)(\.js)?$/.test(u.pathname);
 if(isShell){ev.respondWith(fetch(ev.request).then(async r=>{
  try{const c=await caches.open(C);if(ev.request.mode==='navigate')await c.put('index.html',r.clone());
   else{await c.put(ev.request,r.clone());const bare=u.pathname.split('/').pop();if(bare)await c.put(bare,r.clone())}}catch(e){}
  return r}).catch(async()=>{
   if(ev.request.mode==='navigate')return(await caches.match('index.html'))||Response.error();
   return(await caches.match(ev.request))||(await caches.match(u.pathname.split('/').pop()))||Response.error()
  }));return}
 ev.respondWith(caches.match(ev.request).then(x=>x||fetch(ev.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(ev.request,cp)).catch(()=>{});return r})))});
