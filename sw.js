// App shell is network-first; map tiles and Leaflet are cached as you browse so viewed areas work offline.
const CACHE="copano-bite-v8",TILES="copano-tiles-v1";
const SHELL=["./","index.html","manifest.json","icon-192.png","icon-512.png"];
const TILE_HOSTS=["server.arcgisonline.com","gis.charttools.noaa.gov","cdnjs.cloudflare.com"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==TILES).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(TILE_HOSTS.includes(u.hostname)){
    e.respondWith(caches.open(TILES).then(c=>c.match(e.request).then(hit=>{
      const net=fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r}).catch(()=>hit);
      return hit||net;})));
    return;
  }
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
});
