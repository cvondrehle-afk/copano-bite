// ---- Places: boat ramps, bay access sites, paddling trail markers, bait shops, and the home pin ----
const RAMPS_URL="https://services1.arcgis.com/1mtXwieMId59thmg/arcgis/rest/services/BoatRamps_Public/FeatureServer/0";
const ACCESS_URL="https://services1.arcgis.com/YWG34dhJxrbxQWdF/arcgis/rest/services/Texas_Beach_and_Bay_Access_(Public)/FeatureServer/0";
const PADDLE_URL="https://services1.arcgis.com/1mtXwieMId59thmg/arcgis/rest/services/Texas_Paddling_Trails_Feature_Layer/FeatureServer/0";
// Bait & tackle shops mapped in OpenStreetMap (Nov 2026). Hours change; call ahead.
const SHOPS=[["Fin and Feather",27.8884,-97.1122],["Capt. Joe's Bait & Tackle",27.901,-97.1431],["Woody's",27.8388,-97.0626],["Island Tackle",27.8287,-97.0682],["Port A Outfitters",27.8381,-97.0617],["Fisherman's Wharf",27.8397,-97.0599],["Dolphin Dock",27.8382,-97.0652],["Keepers",27.828,-97.0529]];
let placeLayer=null,homeMarker=null;
const yes=v=>/^y/i.test(String(v||""));
function miles(a,b){const R=3958.8,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r;const h=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function bearing8(a,b){const d=(Math.atan2((b[1]-a[1])*Math.cos(a[0]*Math.PI/180),b[0]-a[0])*180/Math.PI+360)%360;return ["N","NE","E","SE","S","SW","W","NW"][Math.round(d/45)%8]}
function picon(sym,cls){return L.divIcon({className:"pw",html:`<div class="pi ${cls}">${sym}</div>`,iconSize:[24,24],iconAnchor:[12,12]})}
async function agPoints(url){const env=encodeURIComponent(JSON.stringify({xmin:-97.30,ymin:27.78,xmax:-96.80,ymax:28.30,spatialReference:{wkid:4326}}));
 const r=await j(`${url}/query?where=1%3D1&geometry=${env}&geometryType=esriGeometryEnvelope&inSR=4326&outFields=*&outSR=4326&f=json`,15000,1);return (r.features||[]).filter(f=>f.geometry&&f.geometry.x)}
async function loadPlaces(){
 const KEY="cbf-places-v1";let P=lsGet(KEY);
 if(!P||Date.now()-P.t>30*864e5){
  try{const [ac,ra,pa]=await Promise.all([agPoints(ACCESS_URL).catch(()=>[]),agPoints(RAMPS_URL).catch(()=>[]),agPoints(PADDLE_URL).catch(()=>[])]);
   const access=ac.map(f=>{const a=f.attributes;return {n:a.SiteName||a.AlternateSiteName||"Bay access",lat:f.geometry.y,lon:f.geometry.x,ramp:yes(a.BoatRamp),pier:yes(a.Pier),fish:yes(a.Fishing),clean:yes(a.FishCleaning),rest:yes(a.Restrooms),fee:yes(a.BoatRampFee)||yes(a.PierFee)||yes(a.EntranceCharge)||yes(a.ParkingFee),kayak:yes(a.KayakRental),desc:a.LocationDescription||""}});
   const ramps=ra.map(f=>({lat:f.geometry.y,lon:f.geometry.x})).filter(r=>!access.some(a=>a.ramp&&miles([a.lat,a.lon],[r.lat,r.lon])<0.15));
   const paddle=pa.map(f=>({n:f.attributes.PaddlingTrailName||"Paddling trail",lab:f.attributes.Label||"",lat:f.geometry.y,lon:f.geometry.x}));
   if(access.length||ramps.length){P={t:Date.now(),access,ramps,paddle};lsSet(KEY,P)}}catch(e){}
 }
 window.PLACES=P||{access:[],ramps:[],paddle:[]};drawPlaces();renderGuide&&renderGuide();
}
function drawPlaces(){
 if(!LM||!window.PLACES)return;if(!placeLayer){placeLayer=L.layerGroup();if(st.lay.places!==false)placeLayer.addTo(LM);window.__placeCtl&&window.__placeCtl.addOverlay(placeLayer,"Ramps, access & bait")}
 placeLayer.clearLayers();const P=window.PLACES;
 for(const a of P.access){const tags=[a.ramp&&"boat ramp",a.pier&&"pier",a.fish&&"fishing",a.clean&&"fish cleaning",a.rest&&"restrooms",a.kayak&&"kayak rental",a.fee&&"fee"].filter(Boolean).join(" · ");
  const sym=a.ramp?"⛵":a.pier?"⚓":"🎣";
  L.marker([a.lat,a.lon],{icon:picon(sym,a.ramp?"ramp":"acc")}).bindPopup(`<b>${a.n}</b><br>${tags||"Public bay access"}${a.desc?`<br><small>${a.desc}</small>`:""}<br><a href="https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lon}" target="_blank" rel="noopener">Directions</a>`).addTo(placeLayer)}
 for(const r of P.ramps)L.marker([r.lat,r.lon],{icon:picon("⛵","ramp")}).bindPopup(`<b>Public boat ramp</b> (TPWD)<br><a href="https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lon}" target="_blank" rel="noopener">Directions</a>`).addTo(placeLayer);
 const seen=new Set();for(const p of P.paddle){const k=p.n;if(seen.has(k))continue;seen.add(k);L.marker([p.lat,p.lon],{icon:picon("🛶","pad")}).bindPopup(`<b>${p.n}</b><br>TPWD paddling trail marker${p.lab?` · ${p.lab}`:""}`).addTo(placeLayer)}
 for(const [n,la,lo] of SHOPS)L.marker([la,lo],{icon:picon("🦐","shop")}).bindPopup(`<b>${n}</b><br>Bait &amp; tackle · call ahead for hours<br><a href="https://www.google.com/maps/search/${encodeURIComponent(n)}/@${la},${lo},16z" target="_blank" rel="noopener">Open in Google Maps</a>`).addTo(placeLayer);
}
// Home pin: long-press the map, or use the button in the guide
function setHome(lat,lon){st.home=[+lat.toFixed(5),+lon.toFixed(5)];save();drawHome();render()}
function drawHome(){if(!LM)return;if(homeMarker){LM.removeLayer(homeMarker);homeMarker=null}
 if(st.home){homeMarker=L.marker(st.home,{icon:picon("🏠","home"),zIndexOffset:900,draggable:true}).bindTooltip("Home (drag to adjust)").addTo(LM);homeMarker.on("dragend",e=>{const p=e.target.getLatLng();setHome(p.lat,p.lng)})}}
// A house link (…/#home=28.05,-97.05) presets the pin. The part after # never leaves the phone, so the address isn't in this public repo.
function homeFromLink(){const m=/^#home=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(location.hash);if(!m)return;history.replaceState(null,"",location.pathname+location.search);
 const la=+m[1],lo=+m[2];if(la>27&&la<29&&lo>-98&&lo<-96){st.home=[la,lo];save()}}
homeFromLink();window.addEventListener("hashchange",()=>{const was=String(st.home);homeFromLink();if(String(st.home)!==was){drawHome();if(DAYS.length)render()}});
const homeLink=()=>location.origin+location.pathname+"#home="+st.home.join(",");
async function shareHome(){const u=homeLink();try{if(navigator.share){await navigator.share({title:"Copano Bite",url:u});return}await navigator.clipboard.writeText(u);$("homeMsg").textContent="Link copied. Anyone who opens it sees the house pin."}catch(e){if(e.name!=="AbortError")$("homeMsg").textContent=u}}
function homeHooks(){if(!LM||LM.__homeHooked)return;LM.__homeHooked=true;
 LM.on("contextmenu",e=>{L.popup().setLatLng(e.latlng).setContent(`<button type="button" class="chip" id="sethome">🏠 Set home here</button>`).openOn(LM);setTimeout(()=>{const b=document.getElementById("sethome");if(b)b.onclick=()=>{LM.closePopup();setHome(e.latlng.lat,e.latlng.lng)}},0)});
 drawHome()}
function useMyLocation(){if(!navigator.geolocation){alertBox("This phone doesn't share location with the browser.");return}
 navigator.geolocation.getCurrentPosition(p=>setHome(p.coords.latitude,p.coords.longitude),()=>alertBox("Location was blocked. Long-press the map at the house instead."),{enableHighAccuracy:true,timeout:10000})}
function alertBox(t){const g=$("guideMsg");if(g){g.hidden=false;g.textContent=t}}
function nearestPlaces(from,filter,n=3){const P=window.PLACES;if(!P)return [];const all=[...P.access.filter(filter),...(filter({ramp:true})?P.ramps.map(r=>({...r,n:"Public boat ramp",ramp:true})):[])];return all.map(a=>({...a,mi:miles(from,[a.lat,a.lon])})).sort((a,b)=>a.mi-b.mi).slice(0,n)}
