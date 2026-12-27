// ---- Alerts card and notification setup ----
let alertKinds={},alertsOn=false,alertList=null,alertsOk=true;
const canNotify=()=>"Notification" in window&&"serviceWorker" in navigator;
// Save the next few days' hot windows so the service worker can announce them without scoring anything
function saveBites(){
 if(!DAYS.length)return Promise.resolve();const off=d=>tzOffset(d.iso),list=[];
 for(const d of DAYS.slice(0,4)){if(regClosed(st.spec,d.iso)||d.windMax>15)continue;
  const best=SPOTS.filter(s=>s.acc.some(a=>st.acc.has(a))&&(st.reg==="all"||s.reg===st.reg)).map(s=>({s,p:score(s,d,st.spec).pct})).sort((a,b)=>b.p-a.p)[0];if(!best||best.p<80)continue;
  const at=h=>Date.parse(d.iso+"T00:00:00Z")+(h-off(d))*36e5;
  list.push({iso:d.iso,spec:st.spec,name:SPECIES[st.spec],spot:best.s.n,wind:"Wind "+d.windShort,start:at(d.win[0]),end:at(d.win[1])})}
 return DB.set("bites",{t:Date.now(),list})}
async function onForecast(){try{await saveBites();await refreshAlerts()}catch(e){}}
async function refreshAlerts(){
 const reg=canNotify()?await navigator.serviceWorker.getRegistration():null;
 const r=await checkAlerts(reg,alertsOn&&canNotify()&&Notification.permission==="granted");alertList=r.list;alertsOk=r.ok;renderAlerts()}
async function turnOnAlerts(){
 const msg=t=>{$("alertMsg").textContent=t};
 if(!canNotify()){msg("This browser can't show notifications. On iPhone, add the app to your Home Screen first.");return}
 if(await Notification.requestPermission()!=="granted"){msg("Notifications are blocked. Allow them for this site in your browser settings, then try again.");return}
 alertsOn=true;await DB.set("alertsOn",true);const reg=await navigator.serviceWorker.ready;let bg=false;
 try{if(reg.periodicSync){await reg.periodicSync.register("alerts",{minInterval:6*36e5});bg=true}}catch(e){}
 await DB.set("alertsBg",bg);window.__bg=bg;await refreshAlerts()}
async function turnOffAlerts(){alertsOn=false;await DB.set("alertsOn",false);try{const reg=await navigator.serviceWorker.ready;await reg.periodicSync?.unregister("alerts")}catch(e){}renderAlerts()}
function renderAlerts(){const el=$("alerts");if(!el)return;
 const rows=(alertList||[]).map(a=>`<li class="al ${a.kind}"><b>${esc(a.title)}</b><br><span>${esc(a.body)}</span></li>`).join("");
 const how=!alertsOn?"":window.__bg?"On. Your phone checks in the background a few times a day at most, when Chrome allows it, so check here before you launch.":"On while the app is open. To get checks when it's closed, install the app from Chrome on Android, then turn alerts off and on.";
 el.innerHTML=`<h2>Alerts</h2>${rows?`<ul class="als">${rows}</ul>`:`<p class="k">${alertList?"Nothing to flag right now.":"Checking for advisories and fronts…"}</p>`}${alertList&&!alertsOk?`<p class="k">The weather service didn't fully answer, so this list may be missing something.</p>`:""}
 <div class="row">${Object.entries(ALERT_KINDS).map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${alertKinds[k]!==false}">${v}</button>`).join("")}<button type="button" class="chip" id="alertBtn">${alertsOn?"Turn off notifications":"🔔 Notify me"}</button></div><p class="k" id="alertMsg" role="status">${how}</p>`;
 el.querySelectorAll("[data-k]").forEach(b=>b.onclick=async()=>{const k=b.dataset.k;alertKinds[k]=alertKinds[k]===false;await DB.set("alertKinds",alertKinds);refreshAlerts()});
 $("alertBtn").onclick=()=>alertsOn?turnOffAlerts():turnOnAlerts()}
async function initAlerts(){renderAlerts();
 try{alertKinds=await DB.get("alertKinds")||{};alertsOn=!!await DB.get("alertsOn")&&canNotify()&&Notification.permission==="granted";window.__bg=!!await DB.get("alertsBg")}catch(e){}
 renderAlerts();setInterval(()=>refreshAlerts().catch(()=>{}),30*6e4);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshAlerts().catch(()=>{})})}
