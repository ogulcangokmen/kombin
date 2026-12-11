const C="kombin-v3",SHELL=["./","index.html","engine.js","manifest.json","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png"];
const MC="kombin-model-1",HEAVY=["model/vision.onnx","model/protos.json","ort/ort.wasm.min.js","ort/ort-wasm-simd-threaded.mjs","ort/ort-wasm-simd-threaded.wasm"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("kombin-")&&k!==C&&k!==MC).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  /* model ve çalışma zamanı büyük: bir kez indir, sonra hep önbellekten */
  if(HEAVY.some(h=>u.pathname.endsWith(h))){e.respondWith(caches.open(MC).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone());return n}))));return}
  /* uygulama dosyaları: önce ağ (güncel kalsın), yoksa önbellek */
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))))});
