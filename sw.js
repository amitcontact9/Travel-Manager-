const C='tm-v1';
const FILES=['./','./index.html','./shim.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
 './lib/exceljs.min.js','./lib/jspdf.umd.min.js','./lib/jspdf.plugin.autotable.min.js','./lib/jszip.min.js','./lib/pdf.min.js','./lib/pdf.worker.min.js',
 './fonts/archivo-latin-standard-normal.woff2','./fonts/archivo-latin-ext-standard-normal.woff2','./fonts/playfair-display-latin-500-normal.woff2','./fonts/playfair-display-latin-600-normal.woff2','./fonts/playfair-display-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  const isPage=e.request.mode==='navigate'||/\/(index\.html|shim\.js)?$/.test(u.pathname)||/\.(html|js)$/.test(u.pathname)&&!/\/lib\//.test(u.pathname);
  if(isPage){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const c=n.clone();caches.open(C).then(x=>x.put(e.request,c));return n})))});
