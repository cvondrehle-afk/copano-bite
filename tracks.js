// ---- GPS: live position on the map and trip tracks, kept only on this phone ----
// Trips live in the "kv" store under "trip:<id>". A point is [lat, lon, arrived, left] with times in seconds, so
// sitting still stretches the last point instead of adding GPS jitter to the track.
const MAX_ACC=60,MIN_MOVE=8,GAP_S=120,GAP_M=150,STOP_M=100,STOP_S=600,RESUME_S=4*3600,SAVE_MS=15000;
const TRIP_COL="#e11d8f";
let TRIPS=[],trip=null,shownTrips=new Set(),gpsWatch=null,following=false,lastFix=null,gpsErr="",wake=null,wakeOk=true;
let meMarker=null,meRing=null,trackLayer=null,liveLayer=null,liveLine=null,lastSaved=0,tripTimer=null,locBtn=null;
const metres=(a,b)=>miles(a,b)*1609.344;
const nowS=()=>Math.round(Date.now()/1000);
// No GPS for a while and the boat moved meanwhile: the route between the two points is unknown.
const isGap=(a,b)=>b[2]-a[3]>GAP_S&&metres(a,b)>GAP_M;
function segments(pts){const out=[];pts.forEach((p,i)=>{if(!i||isGap(pts[i-1],p))out.push([]);out[out.length-1].push(p)});return out}
function tripMiles(pts){let m=0;for(let i=1;i<pts.length;i++)if(!isGap(pts[i-1],pts[i]))m+=miles(pts[i-1],pts[i]);return m}
// Places where you stayed within about 100 m for 10 minutes or more
function tripStops(pts){const out=[];let i=0;
 while(i<pts.length){let k=i,la=pts[i][0],lo=pts[i][1],n=1;
  while(k+1<pts.length&&metres([la/n,lo/n],pts[k+1])<=STOP_M){k++;la+=pts[k][0];lo+=pts[k][1];n++}
  if(pts[k][3]-pts[i][2]>=STOP_S){out.push({lat:la/n,lon:lo/n,from:pts[i][2],to:pts[k][3]});i=k+1}else i++}
 return out}
const durTxt=s=>{const m=Math.max(0,Math.round(s/60));return m<60?`${m} min`:`${Math.floor(m/60)} h ${m%60} min`};
const clock=s=>new Intl.DateTimeFormat("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}).format(new Date(s*1000));
const dayTxt=s=>new Intl.DateTimeFormat("en-US",{timeZone:TZ,weekday:"short",month:"short",day:"numeric"}).format(new Date(s*1000));
const tripCatches=t=>CATCHES.filter(c=>{const s=catchSec(c);return s!=null&&s>=t.start-60&&s<=(t.end||nowS())+60});
// Catch times are saved as Texas clock time, so compare them on the same clock
function catchSec(c){const want=c.when.slice(0,16);const g=Date.parse(want+":00Z");if(isNaN(g))return null;
 for(const off of [5,6]){const s=g/1000+off*3600;if(localMin(s)===want)return s}return null}
const localMin=s=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(s*1000)).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`};

// ---- GPS watch: shared by the live dot and the recorder ----
function gpsSync(){const want=following||!!trip;
 if(want&&gpsWatch==null){if(!navigator.geolocation){gpsErr="This phone doesn't share location with the browser.";return renderTripBar()}
  gpsErr="";gpsWatch=navigator.geolocation.watchPosition(onFix,onGpsError,{enableHighAccuracy:true,maximumAge:2000,timeout:30000})}
 else if(!want&&gpsWatch!=null){navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null;lastFix=null;drawMe()}
 syncWake()}
function onGpsError(e){gpsErr=e.code===1?"Location is blocked. Allow it for this site in your phone's browser settings, then try again.":"No GPS signal yet. Still looking.";
 if(e.code===1){if(gpsWatch!=null)navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null;following=false;
  // Nothing recorded yet, so there is no trip to keep
  if(trip&&!trip.pts.length){DB.del("kv","trip:"+trip.id).catch(()=>{});trip=null;syncWake()}}
 renderTripBar()}
function onFix(p){const c=p.coords;gpsErr="";lastFix={lat:c.latitude,lon:c.longitude,acc:c.accuracy||0,spd:c.speed,hdg:c.heading,t:Math.round(p.timestamp/1000)||nowS()};
 if(trip)addPoint(lastFix);
 drawMe();if(following&&LM)LM.panTo([lastFix.lat,lastFix.lon]);renderTripBar()}
function addPoint(f){if(f.acc>MAX_ACC)return;const pts=trip.pts,last=pts[pts.length-1],p=[+f.lat.toFixed(5),+f.lon.toFixed(5),f.t,f.t];
 if(last){if(f.t<last[3])return;const d=metres(last,p),dt=f.t-last[3];
  if(d<Math.max(MIN_MOVE,Math.min(f.acc,25))){last[3]=f.t;saveTrip();return}
  if(d/Math.max(1,dt)>45)return} // faster than 100 mph is a bad fix
 pts.push(p);saveTrip();drawLive()}
async function saveTrip(force){if(!trip||(!force&&Date.now()-lastSaved<SAVE_MS))return;lastSaved=Date.now();
 try{await DB.set("trip:"+trip.id,trip)}catch(e){gpsErr="Couldn't save the trip. Your phone may be out of space or in private browsing.";renderTripBar()}}

// Phones cut off GPS to web pages when the screen locks, so hold the screen on while recording.
async function syncWake(){if(!trip){const w=wake;wake=null;w?.release().catch(()=>{});return}
 if(wake||document.hidden)return;
 try{const w=await navigator.wakeLock.request("screen");if(!trip){w.release();return}wake=w;wakeOk=true;w.addEventListener("release",()=>{if(wake===w)wake=null})}catch(e){wakeOk=false}
 renderTripBar()}

// ---- Recording ----
function startTrip(){if(trip)return;const t=nowS();trip={id:t.toString(36)+Math.random().toString(36).slice(2,6),start:t,end:null,pts:[]};
 following=true;saveTrip(true);navigator.storage?.persist?.().catch(()=>{});runTimer();gpsSync();if(lastFix)addPoint(lastFix);
 if(LM&&LM.getZoom()<14&&lastFix)LM.setView([lastFix.lat,lastFix.lon],14);renderTrips();drawLive();renderTripBar()}
async function stopTrip(){if(!trip)return;const t=trip;t.end=nowS();
 if(t.pts.length<2&&t.end-t.start<60||!t.pts.length){trip=null;await DB.del("kv","trip:"+t.id).catch(()=>{});following=false;runTimer();gpsSync();drawLive();renderTrips();renderTripBar(t.pts.length?"Trip was under a minute, so it wasn't saved.":"No GPS points came in, so there was no trip to save.");return}
 await saveTrip(true);if(gpsErr.startsWith("Couldn't save")){t.end=null;return}
 trip=null;following=false;runTimer();gpsSync();shownTrips.add(t.id);await loadTrips();drawLive();showTrip(t.id);renderTripBar("Trip saved below in My trips.")}
function runTimer(){clearInterval(tripTimer);tripTimer=trip?setInterval(()=>renderTripBar(),10000):null}
let barNote="";
function renderTripBar(note){const el=$("tripBar");if(!el)return;if(note!==undefined)barNote=note;else if(trip)barNote="";
 let txt,big="";
 if(trip){const mph=lastFix&&lastFix.spd!=null&&nowS()-lastFix.t<15?` · ${Math.round(lastFix.spd*2.23694)} mph`:"";
  big=`<b class="rec">● Recording</b> <span class="mono">${durTxt(nowS()-trip.start)} · ${tripMiles(trip.pts).toFixed(1)} mi${mph}</span>`;
  txt=gpsErr||(!trip.pts.length?lastFix?`Weak GPS (within ${Math.round(lastFix.acc*3.281)} ft). Waiting for a better fix.`:"Finding you…":wakeOk?"Keep this app open. If you lock the phone or switch apps, GPS pauses.":"Your phone won't let the app keep the screen on. Raise the screen timeout, because GPS pauses when it locks.")}
 else txt=gpsErr||barNote||(following?lastFix?`You're the blue dot, within ${Math.round(lastFix.acc*3.281)} ft.`:"Finding you…":"Record your route and where you stopped to fish.");
 el.innerHTML=`<button type="button" class="chip ${trip?"stop1":"main1"}" id="tripBtn">${trip?"■ End trip":"● Start trip"}</button><div role="status">${big}<span class="k">${txt}</span></div>`;
 $("tripBtn").onclick=()=>trip?stopTrip():startTrip();
 if($("tripTop"))$("tripTop").textContent=trip?"■ End trip":"● Start trip";
 if(locBtn){locBtn.setAttribute("aria-pressed",following);locBtn.classList.toggle("on",following)}}

// ---- Map drawing ----
function drawMe(){if(!LM)return;
 if(!lastFix){meMarker?.remove();meRing?.remove();meMarker=meRing=null;return}
 const at=[lastFix.lat,lastFix.lon],h=lastFix.hdg,mv=h!=null&&!isNaN(h)&&lastFix.spd>0.7;
 const icon=L.divIcon({className:"pw",iconSize:[36,36],iconAnchor:[18,18],html:`<div class="me">${mv?`<svg viewBox="-18 -18 36 36" style="transform:rotate(${+h}deg)"><path d="M0 -17 L-6 -8 L6 -8Z" fill="#1d6ff2" stroke="#fff"/></svg>`:""}<i></i></div>`});
 if(!meMarker){meRing=L.circle(at,{radius:lastFix.acc,color:"#1d6ff2",weight:1,fillOpacity:0.12,interactive:false}).addTo(LM);meMarker=L.marker(at,{icon,zIndexOffset:2000,interactive:false,keyboard:false}).addTo(LM);if(following&&LM.getZoom()<14)LM.setView(at,14)}
 else{meMarker.setLatLng(at).setIcon(icon);meRing.setLatLng(at).setRadius(lastFix.acc)}}
function lineFor(pts,group){const segs=segments(pts);
 segs.forEach((s,i)=>{const ll=s.map(p=>[p[0],p[1]]);L.polyline(ll,{color:"#fff",weight:7,opacity:0.85,interactive:false}).addTo(group);L.polyline(ll,{color:TRIP_COL,weight:4,interactive:false}).addTo(group);
  if(i){const a=segs[i-1][segs[i-1].length-1],b=s[0];L.polyline([[a[0],a[1]],[b[0],b[1]]],{color:TRIP_COL,weight:3,dashArray:"4 8",interactive:false}).addTo(group)}})}
function drawLive(){if(!LM)return;if(!liveLayer)liveLayer=L.layerGroup().addTo(LM);liveLayer.clearLayers();if(trip&&trip.pts.length)lineFor(trip.pts,liveLayer)}
function drawTrips(){if(!LM)return;if(!trackLayer){trackLayer=L.layerGroup().addTo(LM);window.__placeCtl&&window.__placeCtl.addOverlay(trackLayer,"My trips")}
 trackLayer.clearLayers();
 for(const t of TRIPS)if(shownTrips.has(t.id)){lineFor(t.pts,trackLayer);const a=t.pts[0];
  L.circleMarker([a[0],a[1]],{radius:6,color:"#fff",weight:2,fillColor:"#15803d",fillOpacity:1}).bindPopup(`<b>Trip start</b><br>${dayTxt(t.start)}, ${clock(a[2])}`).addTo(trackLayer);
  for(const s of tripStops(t.pts))L.marker([s.lat,s.lon],{icon:L.divIcon({className:"pw",iconSize:[54,22],iconAnchor:[27,11],html:`<div class="stopm">${durTxt(s.to-s.from).replace(" min","m").replace(" h","h")}</div>`}),zIndexOffset:500}).bindPopup(`<b>Stayed here ${durTxt(s.to-s.from)}</b><br>${dayTxt(s.from)}, ${clock(s.from)} to ${clock(s.to)}`).addTo(trackLayer)}}
function initTracksMap(){
 const Loc=L.Control.extend({options:{position:"topleft"},onAdd(){const b=locBtn=L.DomUtil.create("button","fsbtn locbtn");b.type="button";b.title="Show my location";b.setAttribute("aria-label","Show my location");
  b.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>`;
  L.DomEvent.disableClickPropagation(b);b.onclick=()=>{following=!following;barNote="";gpsSync();if(following&&lastFix)LM.setView([lastFix.lat,lastFix.lon],Math.max(14,LM.getZoom()));renderTripBar()};return b}});
 LM.addControl(new Loc());
 // Dragging the map stops it from following you. While recording, the dot stays on.
 LM.on("dragstart",()=>{if(following&&trip){following=false;renderTripBar()}else if(following){following=false;gpsSync();renderTripBar()}});
 drawMe();drawLive();drawTrips();renderTripBar()}
function showTrip(id){const t=TRIPS.find(x=>x.id===id);if(!t)return;shownTrips.add(id);renderTrips();drawTrips();
 if(LM){if(!LM.hasLayer(trackLayer))trackLayer.addTo(LM);LM.fitBounds(L.latLngBounds(t.pts.map(p=>[p[0],p[1]])).pad(0.15),{maxZoom:16})}}

// ---- Trip list ----
async function loadTrips(){try{TRIPS=(await DB.like("trip:")).filter(t=>t&&t.end&&(!trip||t.id!==trip.id)).sort((a,b)=>b.start-a.start)}catch(e){TRIPS=[]}
 renderTrips();drawTrips();if(window.renderCatches)renderCatches()}
function renderTrips(){const el=$("trips");if(!el)return;
 const rows=TRIPS.slice(0,st.allT?1e9:5).map(t=>{const s=tripStops(t.pts),n=tripCatches(t).length,on=shownTrips.has(t.id);
  return `<li><span class="noimg">🧭</span><div><b>${dayTxt(t.start)}, ${clock(t.start)}</b><br><span class="k">${[durTxt(t.end-t.start),tripMiles(t.pts).toFixed(1)+" mi",s.length&&`${s.length} stop${s.length===1?"":"s"}`,n&&`${n} catch${n===1?"":"es"}`,segments(t.pts).length>1&&"GPS paused partway"].filter(Boolean).join(" · ")}</span><br><button type="button" class="linkish" data-show="${esc(t.id)}">${on?"Hide from map":"Show on map"}</button> · <button type="button" class="linkish" data-gpx="${esc(t.id)}">Share GPX</button></div><button type="button" class="linkish" data-deltrip="${esc(t.id)}">Delete</button></li>`}).join("");
 el.innerHTML=`<h2>My trips</h2>${rows?`<ul class="clist">${rows}</ul>`:`<p class="k">Tap Start trip on the map when you leave the dock. The app draws your route and marks each place you stayed 10 minutes or more.</p>`}${TRIPS.length>5?`<button type="button" class="linkish" id="allT">${st.allT?"Show fewer":`Show all ${TRIPS.length}`}</button>`:""}
 <p class="k" id="tripMsg" role="status">Private: trips stay on this phone unless you share one. Back up in the catch log saves them too.</p>`;
 if($("allT"))$("allT").onclick=()=>{st.allT=!st.allT;renderTrips()};
 el.querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>{const id=b.dataset.show;if(shownTrips.has(id)){shownTrips.delete(id);renderTrips();drawTrips()}else{showTrip(id);document.querySelector(".mapbox").scrollIntoView({behavior:"smooth",block:"start"})}});
 el.querySelectorAll("[data-gpx]").forEach(b=>b.onclick=()=>shareGpx(TRIPS.find(t=>t.id===b.dataset.gpx)));
 el.querySelectorAll("[data-deltrip]").forEach(b=>b.onclick=async()=>{if(b.dataset.sure){await DB.del("kv","trip:"+b.dataset.deltrip);shownTrips.delete(b.dataset.deltrip);loadTrips()}else{b.dataset.sure=1;b.textContent="Tap again to delete"}})}
function gpxText(t){const iso=s=>new Date(s*1000).toISOString();
 const wp=tripStops(t.pts).map(s=>`<wpt lat="${s.lat.toFixed(5)}" lon="${s.lon.toFixed(5)}"><time>${iso(s.from)}</time><name>Stop ${durTxt(s.to-s.from)}</name></wpt>`).join("\n");
 const seg=segments(t.pts).map(s=>"<trkseg>"+s.map(p=>[p[2],...(p[3]>p[2]?[p[3]]:[])].map(x=>`<trkpt lat="${p[0]}" lon="${p[1]}"><time>${iso(x)}</time></trkpt>`).join("")).join("")+"</trkseg>").join("\n");
 return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Copano Bite" xmlns="http://www.topografix.com/GPX/1/1">\n${wp}\n<trk><name>Trip ${dayTxt(t.start)}</name>\n${seg}\n</trk>\n</gpx>`}
async function shareGpx(t){if(!t)return;const name=`copano-trip-${ymd(new Date(t.start*1000))}.gpx`,f=new File([gpxText(t)],name,{type:"application/gpx+xml"});
 // Phones refuse to share most file types, so fall back to a download.
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==="AbortError")return}
 const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
 $("tripMsg").textContent="Saved to your downloads. It opens in Google Earth and most chart plotters, and it shows your exact route."}
// Check a trip from a backup file before saving it
function cleanTrip(t){if(!t||!/^[a-z0-9]{4,20}$/.test(t.id)||!Number.isFinite(t.start)||!Number.isFinite(t.end)||t.end<t.start||!Array.isArray(t.pts))return null;
 const pts=t.pts.filter(p=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180).map(p=>p.slice());
 return pts.length?{id:t.id,start:t.start,end:t.end,pts}:null}

async function initTracks(){
 $("tripTop").onclick=()=>{if(trip)stopTrip();else{startTrip();document.querySelector(".mapbox").scrollIntoView({behavior:"smooth",block:"start"})}};
 renderTripBar();
 // The phone may have closed the app mid-trip: pick a recent trip back up, and close an old one at its last point.
 try{for(const t of (await DB.like("trip:")).filter(t=>t&&!t.end).sort((a,b)=>b.start-a.start)){const last=t.pts[t.pts.length-1];
   if(!trip&&last&&nowS()-last[3]<RESUME_S){trip=t;continue}
   if(last){t.end=last[3];await DB.set("trip:"+t.id,t)}else await DB.del("kv","trip:"+t.id)}}catch(e){}
 if(trip){following=true;runTimer();gpsSync();drawLive()}
 await loadTrips();renderTripBar();
 document.addEventListener("visibilitychange",()=>{if(document.hidden)saveTrip(true);else if(trip){
  // Some phones never restart a paused watch, so start a fresh one
  if(gpsWatch!=null){navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null}gpsSync();renderTripBar()}});
 window.addEventListener("pagehide",()=>saveTrip(true))}
