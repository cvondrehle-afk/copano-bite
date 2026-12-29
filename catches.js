// ---- Catch log: photo, species, length and GPS, kept only on this phone ----
let CATCHES=[],catchLayer=null,catchPos=null,catchPhoto=null,photoUrls=[];
const LOG_SPECIES={...SPECIES,trip:"Tripletail",other:"Other"};
const LOG_REGS={...REGS,trip:{bag:3,min:17,max:null,txt:"3 per day · 17 in minimum",tag:""}};
const REGS_END="2027-08-31";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Can this fish be kept? kept = same-species fish already kept that day
function slotCheck(spec,len,iso,kept=0){
 const r=LOG_REGS[spec];if(!r)return {ok:null,txt:"No limit saved for this fish. Check the TPWD Outdoor Annual."};
 if(iso>REGS_END)return {ok:null,txt:"These limits ended Aug 31, 2027. Check the current TPWD Outdoor Annual."};
 if(regClosed(spec,iso))return {ok:false,txt:"Release it. Season is closed."};
 if(!len)return {ok:null,txt:r.txt};
 if(len<r.min)return {ok:false,txt:`Release it. Under the ${r.min} in minimum.`};
 if(spec==="drum"&&len>52)return {ok:null,txt:"Over 52 in. You may keep one this size per day."};
 if(r.max&&len>r.max)return {ok:false,txt:`Release it. Over the ${r.max} in slot.${(spec==="red"||spec==="trout")&&len>28?" "+r.tag:""}`};
 if(kept>=r.bag)return {ok:false,txt:`Release it. You've already kept ${kept} today, and the limit is ${r.bag}.`};
 return {ok:true,txt:`Legal to keep. That makes ${kept+1} of ${r.bag} today.`}}
const keptOn=(spec,iso,not)=>CATCHES.filter(c=>c.spec===spec&&c.kept&&c.iso===iso&&c.id!==not).length;
// Catches nudge a spot's score: same species, within 1 mile, similar time of year, at most +6 points
function catchBoost(sp,iso,spec){
 let n=0;const m=+iso.slice(5,7);
 for(const c of CATCHES)if(c.spec===spec&&c.lat!=null&&miles([sp.lat,sp.lon],[c.lat,c.lon])<=1){const g=Math.abs(+c.iso.slice(5,7)-m);if(Math.min(g,12-g)<=2)n++}
 return {n,add:Math.min(6,Math.round(2.5*Math.sqrt(n)))}}
async function shrink(file){const b=await createImageBitmap(file,{imageOrientation:"from-image"}),k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement("canvas");
 c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext("2d").drawImage(b,0,0,c.width,c.height);
 return new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(new Error("photo")),"image/jpeg",0.8))}
const nowLocal=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`};
function posTxt(){$("cPos").textContent=catchPos?`Pinned at ${catchPos[0].toFixed(4)}, ${catchPos[1].toFixed(4)}`:"No location yet";}
function catchVerdict(){const v=slotCheck($("cSpec").value,+$("cLen").value||0,$("cWhen").value.slice(0,10),keptOn($("cSpec").value,$("cWhen").value.slice(0,10)));
 const el=$("cVerdict");el.className="verdict "+(v.ok===true?"yes":v.ok===false?"no":"");el.textContent=v.txt}
function locate(){$("cPos").textContent="Finding you…";if(!navigator.geolocation){posTxt();return}
 navigator.geolocation.getCurrentPosition(p=>{catchPos=[+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5)];posTxt()},()=>{$("cPos").textContent="Location is off. Use the center of the map instead."},{enableHighAccuracy:true,timeout:10000,maximumAge:60000})}
function openCatch(){catchPos=null;catchPhoto=null;$("catchForm").reset();$("cPrev").hidden=true;$("cMsg").textContent="";
 $("cSpec").innerHTML=Object.entries(LOG_SPECIES).map(([k,v])=>`<option value="${k}"${k===st.spec?" selected":""}>${v}</option>`).join("");
 $("cWhen").value=nowLocal();$("cWhen").max=nowLocal();catchVerdict();$("catchDlg").showModal();locate()}
async function saveCatch(e){e.preventDefault();const when=$("cWhen").value||nowLocal(),iso=when.slice(0,10),today=iso===ymd(new Date());
 const w=today&&hourlyWind(0,+when.slice(11,13)),wt=lsGet("cbf-data")?.wt;
 const c={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),spec:$("cSpec").value,len:+$("cLen").value||null,kept:$("cKept").checked,when,iso,bait:$("cBait").value.trim(),note:$("cNote").value.trim(),
  lat:catchPos?.[0]??null,lon:catchPos?.[1]??null,photo:catchPhoto,cond:today?{wind:w?`${w.wd} ${w.ws} mph`:null,water:wt?.copano||wt?.rockport||null,level:LEVEL?.now?.vsWeek??null}:null};
 try{await DB.put("catches",c)}catch(err){$("cMsg").textContent="Couldn't save. Your phone may be out of space or in private browsing.";return}
 navigator.storage?.persist?.().catch(()=>{});$("catchDlg").close();await loadCatches()}
async function loadCatches(){try{CATCHES=(await DB.all("catches")).sort((a,b)=>b.when.localeCompare(a.when))}catch(e){CATCHES=[]}
 renderCatches();drawCatches();renderTrips();if(DAYS.length)render()}
const catchLine=c=>`${LOG_SPECIES[c.spec]||"Fish"}${c.len?` · ${c.len} in`:""}`;
function renderCatches(){const el=$("catches");photoUrls.forEach(URL.revokeObjectURL);photoUrls=[];
 const url=b=>{const u=URL.createObjectURL(b);photoUrls.push(u);return u};
 const rows=CATCHES.slice(0,st.allC?1e9:5).map(c=>{const cd=c.cond||{},bits=[c.when.slice(5,10).replace("-","/")+" "+fmtT(c.when.slice(11)),c.kept?"kept":"released",c.bait,cd.wind,cd.water&&`water ${Math.round(cd.water)}°`].filter(Boolean).map(esc);
  return `<li>${c.photo?`<img src="${url(c.photo)}" alt="">`:`<span class="noimg">🐟</span>`}<div><b>${esc(catchLine(c))}</b><br><span class="k">${bits.join(" · ")}</span>${c.note?`<br>${esc(c.note)}`:""}</div><button type="button" class="linkish" data-del="${esc(c.id)}">Delete</button></li>`}).join("");
 el.innerHTML=`<h2>Catch log</h2><div class="row"><button type="button" class="chip main1" id="logBtn">＋ Log a catch</button>${CATCHES.length||TRIPS.length?`<button type="button" class="chip" id="expBtn">Back up</button>`:""}<button type="button" class="chip" id="impBtn">Restore</button><input type="file" id="impFile" accept="application/json,.json" hidden></div>
 ${rows?`<ul class="clist">${rows}</ul>`:`<p class="k">Log a fish and the app checks it against the limits. Catches within a mile of a spot raise that spot's score for the same time of year.</p>`}${CATCHES.length>5?`<button type="button" class="linkish" id="allC">${st.allC?"Show fewer":`Show all ${CATCHES.length}`}</button>`:""}
 <p class="k" id="logMsg" role="status">Private: photos and pins stay on this phone. Clearing browser data erases them, so back up now and then.</p>`;
 $("logBtn").onclick=openCatch;$("impBtn").onclick=()=>$("impFile").click();$("impFile").onchange=e=>importLog(e.target.files[0]);
 if($("expBtn"))$("expBtn").onclick=exportLog;if($("allC"))$("allC").onclick=()=>{st.allC=!st.allC;renderCatches()};
 el.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(b.dataset.sure){await DB.del("catches",b.dataset.del);loadCatches()}else{b.dataset.sure=1;b.textContent="Tap again to delete"}})}
function drawCatches(){if(!LM)return;if(!catchLayer){catchLayer=L.layerGroup().addTo(LM);window.__placeCtl&&window.__placeCtl.addOverlay(catchLayer,"My catches")}
 catchLayer.clearLayers();for(const c of CATCHES)if(c.lat!=null)L.marker([c.lat,c.lon],{icon:picon("🐟","mine")}).bindPopup(`<b>${esc(catchLine(c))}</b><br>${esc(c.iso)}${c.bait?" · "+esc(c.bait):""}`).addTo(catchLayer)}
const toData=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function exportLog(){const out=[];for(const c of CATCHES)out.push({...c,photo:c.photo?await toData(c.photo):null});
 const f=new File([JSON.stringify({app:"copano-bite",v:1,catches:out,trips:TRIPS})],`copano-catches-${ymd(new Date())}.json`,{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);$("logMsg").textContent="Backup saved to your downloads. It includes your GPS pins and trips, so share it with care."}
async function importLog(file){if(!file)return;let n=0,nt=0;
 try{const d=JSON.parse(await file.text());if(d.app!=="copano-bite"||!Array.isArray(d.catches))throw 0;
  for(const c of d.catches){if(!c||typeof c.id!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(c.when)||!LOG_SPECIES[c.spec])continue;
   const num=v=>Number.isFinite(v)?v:null,photo=/^data:image\/jpeg;base64,/.test(c.photo||"")?await (await fetch(c.photo)).blob():null;
   await DB.put("catches",{id:c.id,spec:c.spec,len:num(c.len),kept:!!c.kept,when:c.when.slice(0,16),iso:c.when.slice(0,10),bait:String(c.bait||""),note:String(c.note||""),lat:num(c.lat),lon:num(c.lon),photo,cond:c.cond&&typeof c.cond==="object"?c.cond:null});n++}
  for(const x of Array.isArray(d.trips)?d.trips:[]){const t=cleanTrip(x);if(t&&t.id!==trip?.id){await DB.set("trip:"+t.id,t);nt++}}
  await loadCatches();await loadTrips();$("logMsg").textContent=`Restored ${n} catch${n===1?"":"es"}${nt?` and ${nt} trip${nt===1?"":"s"}`:""}.`}
 catch(e){$("logMsg").textContent="That file isn't a Copano Bite backup."}}
function initCatches(){
 for(const id of ["cSpec","cLen","cWhen"])$(id).addEventListener("input",catchVerdict);
 $("cPhoto").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{catchPhoto=await shrink(f);const im=$("cPrev");if(im.src)URL.revokeObjectURL(im.src);im.src=URL.createObjectURL(catchPhoto);im.hidden=false}catch(x){catchPhoto=null;$("cMsg").textContent="That photo couldn't be read. You can still save the catch."}};
 $("logTop").onclick=openCatch;$("cHere").onclick=locate;$("cMap").onclick=()=>{if(!LM)return;const p=LM.getCenter();catchPos=[+p.lat.toFixed(5),+p.lng.toFixed(5)];posTxt()};
 $("cCancel").onclick=()=>$("catchDlg").close();$("catchForm").onsubmit=saveCatch;loadCatches()}
