// App shell is network-first; map tiles and Leaflet are cached as you browse so viewed areas work offline.
importScripts("db.js","alerts.js");
const CACHE="copano-bite-v10",TILES="copano-tiles-v1";
const SHELL=["./","index.html","manifest.json","icon-192.png","icon-512.png","depth.png"];
const TILE_HOSTS=["server.arcgisonline.com","gis.charttools.noaa.gov","cdnjs.cloudflare.com"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==TILES).map(k=>caches.delete(k)))));self.clients.claim()});
// Saved tiles are used as is for a week, so a viewed area does not queue behind re-downloads.
const TILE_AGE=7*864e5;
async function tile(e){
  const key=e.request.url.replace(/&retry=\d+$/,""),stamp=key+"&saved",retry=key!==e.request.url;
  const c=await caches.open(TILES),hit=await c.match(key);
  if(hit&&!retry){const t=await c.match(stamp);if(t&&Date.now()-Number(await t.text())<TILE_AGE)return hit}
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==="opaque"){const k=r.clone();e.waitUntil(Promise.all([c.put(key,k),c.put(stamp,new Response(String(Date.now())))]).catch(()=>{}))}return r});
  if(hit&&!retry){e.waitUntil(net.catch(()=>{}));return hit}
  return net.catch(err=>{if(hit)return hit;throw err});
}
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(TILE_HOSTS.includes(u.hostname)||(u.origin===location.origin&&u.pathname.includes("/chart/"))){
    e.respondWith(tile(e));
    return;
  }
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
});
// Background alert checks (installed app on Android Chrome). Chrome decides how often this runs.
self.addEventListener("periodicsync",e=>{if(e.tag==="alerts")e.waitUntil(DB.get("alertsOn").then(on=>on&&checkAlerts(self.registration,true)))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(ws=>ws.length?ws[0].focus():clients.openWindow(e.notification.data?.url||"./")))});
