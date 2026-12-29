// ---- Interactive map: Leaflet + NOAA chart / satellite, habitat overlays, spots, wind and tide-flow arrows ----
const BOUNDS={all:[[27.78,-97.30],[28.24,-96.82]],copano:[[28.04,-97.25],[28.21,-97.0]],aransas:[[27.93,-97.08],[28.25,-96.80]],south:[[27.79,-97.20],[27.95,-96.98]]};
// Points where tide flow is drawn. bearing = direction water moves on a rising (incoming) tide.
const FLOW=[
 {n:"Aransas Pass",lat:27.836,lon:-97.050,b:300,src:"pass"},
 {n:"Lydia Ann Channel",lat:27.875,lon:-97.030,b:15,src:"pass"},
 {n:"Port A ship channel",lat:27.842,lon:-97.085,b:265,src:"pass"},
 {n:"Redfish Bay",lat:27.885,lon:-97.125,b:300,src:"bay"},
 {n:"Lower Aransas Bay",lat:27.955,lon:-97.010,b:330,src:"bay"},
 {n:"Copano causeway cut",lat:28.118,lon:-97.028,b:285,src:"bay"},
 {n:"St. Charles Bay mouth",lat:28.140,lon:-96.975,b:5,src:"bay"},
 {n:"Copano mid-bay",lat:28.115,lon:-97.110,b:290,src:"bay"}];
// Grid of water points for wind arrows
const WINDPTS=[[28.16,-97.16],[28.12,-97.08],[28.08,-97.17],[28.06,-96.97],[27.99,-97.00],[28.17,-96.95],[27.90,-97.10],[27.86,-97.02],[27.80,-96.95],[27.95,-96.90]];
const CARD={N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5};
let LM=null,spotLayer,reefLayer,grassLayer,windLayer,flowLayer,lastReg=null,lastSel=null,mapHour=null,mapDay=null;

// NOAA draws each chart tile on request and at random takes 40+ s. While waiting, Leaflet shows the previous zoom
// stretched (blurry, doubled labels). So the app's area comes from saved tiles in chart/ (tools/build_chart.py), and
// NOAA is asked live only outside it: few large tiles, two at a time, and again if one fails or stalls.
const CHART_BOX=[[27.76,-97.32],[28.27,-96.78]],CHART_ZOOMS=[10,16];
const CHART_URL="https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer";
const TILE_WAIT=30000,TILE_TRIES=4,TILE_PARALLEL=2;
const tileQueue=[];let tilesBusy=0;
function nextTile(){while(tilesBusy<TILE_PARALLEL&&tileQueue.length)tileQueue.shift()()}
function chartLayer(){
 const Chart=L.TileLayer.WMS.extend({
  createTile(coords,done){
   const img=document.createElement("img");
   if(coords.z>=CHART_ZOOMS[0]&&L.latLngBounds(CHART_BOX).contains(this._tileCoordsToBounds(coords))){img.cancel=()=>{};setTimeout(()=>done(null,img));return img}
   const url=this.getTileUrl(coords);let n=0,timer,busy=false;
   img.alt="";
   const free=()=>{clearTimeout(timer);if(busy){busy=false;tilesBusy--;nextTile()}};
   const queue=()=>{tileQueue.push(load);nextTile()};
   // A new address each try: browsers join a repeat of the same address to the stalled request. sw.js drops "retry".
   const load=()=>{busy=true;tilesBusy++;timer=setTimeout(failed,TILE_WAIT);img.src=n?url+"&retry="+n:url};
   const failed=()=>{free();if(++n>=TILE_TRIES){img.onload=img.onerror=null;done(new Error("chart tile unavailable"),img)}else timer=setTimeout(queue,1000*n)};
   img.onload=()=>{free();img.onload=img.onerror=null;done(null,img)};
   img.onerror=failed;
   img.cancel=()=>{img.onload=img.onerror=null;const i=tileQueue.indexOf(load);if(i>=0)tileQueue.splice(i,1);free()};
   queue();return img;
  }});
 const live=new Chart(CHART_URL,{layers:"0,1,2,3,4,5,6,7",format:"image/png",transparent:false,version:"1.3.0",tileSize:1024,updateWhenIdle:true,updateWhenZooming:false,maxZoom:18,attribution:"Chart: NOAA ENC"});
 live.on("tileunload tileabort",e=>e.tile.cancel());
 const saved=L.tileLayer("chart/{z}/{x}/{y}.webp",{bounds:CHART_BOX,tileSize:512,minZoom:CHART_ZOOMS[0],maxNativeZoom:CHART_ZOOMS[1],maxZoom:18,zIndex:2});
 return L.layerGroup([live,saved]);
}

function initMap(){
 if(LM||!window.L)return;
 LM=L.map("lmap",{zoomControl:true,attributionControl:true,tap:true}).fitBounds(BOUNDS.all);
 const chart=chartLayer();
 const sat=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:18,attribution:"Imagery: Esri"});
 (st.base==="sat"?sat:chart).addTo(LM);
 reefLayer=L.layerGroup();grassLayer=L.layerGroup();windLayer=L.layerGroup().addTo(LM);flowLayer=L.layerGroup().addTo(LM);spotLayer=L.layerGroup().addTo(LM);
 if(st.lay.reef)reefLayer.addTo(LM);if(st.lay.grass)grassLayer.addTo(LM);
 initDepth();
 const ctl=L.control.layers({"Nautical chart":chart,"Satellite":sat},{"Depth (ft)":depthLayer,"Oyster reefs":reefLayer,"Seagrass":grassLayer,"Wind arrows":windLayer,"Tide flow":flowLayer},{collapsed:true,position:"topright"}).addTo(LM);
 window.__placeCtl=ctl;
 LM.on("baselayerchange",e=>{st.base=e.layer===sat?"sat":"chart";depthOpacity();save()});
 LM.on("overlayadd overlayremove",e=>{if(e.layer===reefLayer)st.lay.reef=e.type==="overlayadd";if(e.layer===grassLayer)st.lay.grass=e.type==="overlayadd";if(e.layer===depthLayer){st.lay.depth=e.type==="overlayadd";drawDepth()}if(e.layer===placeLayer)st.lay.places=e.type==="overlayadd";save();renderChips()});
 const FS=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","fsbtn");b.type="button";b.title="Full screen";b.setAttribute("aria-label","Full screen map");b.innerHTML="⛶";L.DomEvent.disableClickPropagation(b);b.onclick=toggleFS;return b}});
 LM.addControl(new FS());
 LM.on("moveend",()=>drawFlows());
 loadHabitatGJ();
 homeHooks();loadPlaces();drawCatches();initTracksMap();
 $("hour").addEventListener("input",e=>{mapHour=+e.target.value;drawFlows()});
}
function toggleFS(){
 const box=document.querySelector(".mapbox");const on=!box.classList.contains("fs");
 box.classList.toggle("fs",on);document.body.classList.toggle("noscroll",on);
 try{if(on&&box.requestFullscreen)box.requestFullscreen().catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen()}catch(e){}
 setTimeout(()=>LM.invalidateSize(),60);
}
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement){const box=document.querySelector(".mapbox");if(box&&box.classList.contains("fs")){box.classList.remove("fs");document.body.classList.remove("noscroll");setTimeout(()=>LM&&LM.invalidateSize(),60)}}});

function mapRender(ranked,rankOf,d){
 initMap();if(!LM)return;
 if(lastReg!==st.reg){LM.fitBounds(BOUNDS[st.reg]);lastReg=st.reg}
 if(st.lay.reef!==LM.hasLayer(reefLayer))st.lay.reef?reefLayer.addTo(LM):LM.removeLayer(reefLayer);
 if(st.lay.grass!==LM.hasLayer(grassLayer))st.lay.grass?grassLayer.addTo(LM):LM.removeLayer(grassLayer);
 if(st.lay.depth!==LM.hasLayer(depthLayer))st.lay.depth?depthLayer.addTo(LM):LM.removeLayer(depthLayer);
 spotLayer.clearLayers();
 for(const r of ranked.slice().reverse()){
  const [lab,col]=lvl(r.pct),rk=rankOf.get(r.s.id),sel=st.sel===r.s.id;
  const html=`<div class="mk${r.ok?"":" dim"}${sel?" sel":""}" style="background:${col}">${rk||""}</div>`;
  const m=L.marker([r.s.lat,r.s.lon],{icon:L.divIcon({className:"mkw",html,iconSize:[30,30],iconAnchor:[15,15]}),zIndexOffset:r.ok?(100-(rk||99)):-500,keyboard:true,title:r.s.n});
  m.bindTooltip(`${rk?rk+". ":""}${r.s.n} · ${lab}`,{direction:"top",offset:[0,-14]});
  m.on("click",()=>{if(!r.ok)return;st.sel=r.s.id;render();const el=$("spot-"+st.sel);if(el&&!document.querySelector(".mapbox.fs"))el.scrollIntoView({behavior:"smooth",block:"nearest"})});
  m.addTo(spotLayer);
 }
 if(st.sel&&st.sel!==lastSel){const s=SPOTS.find(x=>x.id===st.sel);if(s&&!LM.getBounds().pad(-0.1).contains([s.lat,s.lon]))LM.panTo([s.lat,s.lon])}
 lastSel=st.sel;
 if(mapDay!==st.day){mapDay=st.day;const now=new Date();const h=+new Intl.DateTimeFormat("en-US",{timeZone:TZ,hour:"numeric",hour12:false}).format(now)%24;mapHour=st.day===0?h:Math.round((d.win[0]+d.win[1])/2);$("hour").value=mapHour}
 drawFlows();
}
function arrowIcon(deg,len,color,label){
 const L2=Math.max(14,Math.min(46,len));
 return L.divIcon({className:"arw",iconSize:[60,60],iconAnchor:[30,30],html:`<div class="arwrap"><svg width="60" height="60" viewBox="-30 -30 60 60" style="transform:rotate(${deg}deg)"><line x1="0" y1="${L2/2}" x2="0" y2="${-L2/2+6}" stroke="${color}" stroke-width="4" stroke-linecap="round"/><path d="M0 ${-L2/2-4} L-7 ${-L2/2+8} L7 ${-L2/2+8}Z" fill="${color}"/></svg>${label?`<span>${label}</span>`:""}</div>`});
}
function hourlyWind(dayIdx,h){
 const date=addDays(window.T0||ymd(new Date()),dayIdx),key=`${date}T${String(h).padStart(2,"0")}`;
 const H=window.HOURLY||[];let p=H.find(x=>x[0]===key);
 if(!p&&H.length){p=H.reduce((a,b)=>Math.abs(new Date(b[0]+":00")-new Date(key+":00"))<Math.abs(new Date(a[0]+":00")-new Date(key+":00"))?b:a)}
 if(p&&Math.abs(new Date(p[0]+":00")-new Date(key+":00"))>3*36e5)p=null;
 return p?{ws:p[1],wd:p[2]}:null;
}
function slope(arr,i){const a=arr[Math.max(0,i-1)],b=arr[Math.min(arr.length-1,i+1)];return a==null||b==null?0:(b-a)/2}
function drawFlows(){
 if(!LM||!DAYS.length)return;const h=mapHour??12,i=st.day*24+h;
 windLayer.clearLayers();flowLayer.clearLayers();drawDepth();
 const w=hourlyWind(st.day,h);
 if(w&&w.ws>=2&&CARD[w.wd]!=null){const to=(CARD[w.wd]+180)%360,b=LM.getBounds(),pts=[];for(let r=1;r<=4;r++)for(let c=1;c<=3;c++)pts.push([b.getSouth()+(b.getNorth()-b.getSouth())*(r-0.5)/4,b.getWest()+(b.getEast()-b.getWest())*(c-0.5)/3]);for(const p of pts)L.marker(p,{icon:arrowIcon(to,12+w.ws*1.8,"#ffffff",""),interactive:false,keyboard:false}).addTo(windLayer)}
 const sp=slope(TIDE.pass,i),sb=slope(TIDE.bay,i);
 for(const f of FLOW){const s=f.src==="pass"?sp:sb,mag=Math.abs(s);const slack=mag<(f.src==="pass"?0.04:0.015);
  if(slack){L.marker([f.lat,f.lon],{icon:L.divIcon({className:"arw",iconSize:[60,24],iconAnchor:[30,12],html:`<div class="slack">slack</div>`}),interactive:false}).addTo(flowLayer);continue}
  const deg=s>0?f.b:(f.b+180)%360,len=f.src==="pass"?10+mag*120:10+mag*400;
  L.marker([f.lat,f.lon],{icon:arrowIcon(deg,len,"#22d3ee",""),interactive:true,keyboard:false}).bindTooltip(`${f.n}: ${s>0?"incoming":"outgoing"} (est.)`).addTo(flowLayer)}
 const fmt=x=>{const a=x>=12?"PM":"AM";return (x%12||12)+" "+a};
 const tideTxt=(s,thr)=>Math.abs(s)<thr?"slack":s>0?`rising ${s.toFixed(2)} ft/hr`:`falling ${(-s).toFixed(2)} ft/hr`;
 $("hourLbl").innerHTML=`<b>${DAYS[st.day].name} ${fmt(h)}</b> · Wind ${w?(w.ws<2?"calm":`${w.wd} ${w.ws} mph`):"n/a"} · Pass ${tideTxt(sp,0.04)} · Bays ${tideTxt(sb,0.015)}`;
}
// Habitat outlines as GeoJSON from TPWD / NOAA ArcGIS services, cached on the phone
async function habGJ(base,off){const env=encodeURIComponent(JSON.stringify({xmin:-97.30,ymin:27.78,xmax:-96.82,ymax:28.24,spatialReference:{wkid:4326}}));let feats=[],o=0;
 for(let pg=0;pg<10;pg++){const r=await j(`${base}/FeatureServer/0/query?where=1%3D1&geometry=${env}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=FID&outSR=4326&maxAllowableOffset=${off}&resultOffset=${o}&resultRecordCount=2000&f=json`,20000,1);
  for(const f of r.features||[])if(f.geometry?.rings)feats.push(f.geometry.rings.map(rg=>rg.map(([x,y])=>[+y.toFixed(5),+x.toFixed(5)])));o+=(r.features||[]).length;if(!r.exceededTransferLimit)break}return feats}
function drawHabGJ(H){reefLayer.clearLayers();grassLayer.clearLayers();
 L.polygon(H.grass,{color:"#3f8f3a",weight:0.5,fillColor:"#5fbf57",fillOpacity:0.45,interactive:false}).addTo(grassLayer);
 L.polygon(H.reef,{color:"#7a4a1e",weight:1,fillColor:"#c98a4b",fillOpacity:0.75,interactive:false}).addTo(reefLayer)}
async function loadHabitatGJ(){const KEY="cbf-hab-gj-v1";const c=lsGet(KEY);if(c){drawHabGJ(c);if(Date.now()-c.t<30*864e5)return}
 try{const reef=(await Promise.all(HAB.reef.map(u=>habGJ(u,0.0002).catch(()=>[])))).flat();const grass=(await Promise.all(HAB.grass.map(u=>habGJ(u,0.0005).catch(()=>[])))).flat();
  if(!reef.length&&!grass.length)return;const H={t:Date.now(),reef,grass};lsSet(KEY,H);drawHabGJ(H)}catch(e){}}
