// ---- Alerts: advisories, fronts and best bite windows. Pure logic, shared by the page and the service worker ----
const ALERT_URL="https://api.weather.gov/alerts/active?zone=GMZ236,GMZ237";
const HOURLY_URL="https://api.weather.gov/gridpoints/CRP/124,47/forecast/hourly";
const ALERT_KINDS={adv:"Bay advisories",front:"Fronts",bite:"Best bite"};
const isN=d=>/^N/.test(d||""),isS=d=>/^S/.test(d||"");
const ctDay=t=>new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",weekday:"long"}).format(new Date(t));
const ctTime=t=>new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",hour:"numeric"}).format(new Date(t));
const ctDate=t=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago"}).format(new Date(t));
const marine=e=>/Marine|Small Craft|Gale|Storm|Fog|Hazardous|Coastal Flood|Low Water|Hurricane/i.test(e||"");
const isSC=e=>/Small Craft|Gale|Storm|Hurricane|Marine/i.test(e||"");
// First hour in the next 48 when wind turns north and blows 15 mph or more for 3 hours, after an hour without north wind
function findFront(periods,now=Date.now()){
 const p=periods.filter(x=>{const t=+new Date(x.startTime);return t>now-36e5&&t<now+48*36e5});
 for(let i=1;i<p.length-2;i++)if(!isN(p[i-1].windDirection)&&[0,1,2].every(k=>isN(p[i+k].windDirection))){
  const after=p.slice(i,i+6),peak=Math.max(...after.map(x=>parseInt(x.windSpeed)||0));if(peak<15)continue;
  const later=p.slice(i,i+18).map(x=>x.temperature);return {t:p[i].startTime,peak,drop:p[i-1].temperature-Math.min(...later)}}
 return null}
// features: NWS alerts, hourly: NWS hourly periods, bites: windows the page saved from its own scoring
function buildAlerts({features=[],hourly=[],bites=[],kinds={},now=Date.now()}){
 const out=[];
 if(kinds.adv!==false)for(const f of features){const p=f.properties||{};if(!marine(p.event))continue;
  out.push({key:"adv:"+(p.id||f.id||p.event),kind:"adv",title:p.event,body:(p.headline||"").replace(/ by NWS.*$/,"")+(isSC(p.event)?". Stay off open bay in small boats.":"")})}
 if(kinds.front!==false){const f=findFront(hourly,now);if(f)out.push({key:"front:"+ctDate(f.t),kind:"front",title:`Front due ${ctDay(f.t)} around ${ctTime(f.t)}`,
  body:`North wind to ${f.peak} mph${f.drop>=8?`, about ${Math.round(f.drop)}° colder`:""}. Be off open bay before it arrives. The hours ahead of it often fish well.`})}
 if(kinds.bite!==false){const b=bites.find(b=>b.end>now&&b.start<now+18*36e5);if(b)out.push({key:"bite:"+b.iso+b.spec,kind:"bite",title:`${b.name}: hot ${ctDate(b.start)===ctDate(now)?"today":"tomorrow"}`,
  body:`${ctTime(b.start)}–${ctTime(b.end)} at ${b.spot}. ${b.wind}.`})}
 return out}
async function getJSON(u){const r=await fetch(u);if(!r.ok)throw new Error(r.status);return r.json()}
// Fetch, build, and notify about anything not already sent. reg is the service worker registration.
async function checkAlerts(reg,notify){
 const kinds=await DB.get("alertKinds")||{},saved=await DB.get("bites")||{};
 const [a,h]=await Promise.allSettled([getJSON(ALERT_URL),getJSON(HOURLY_URL)]);
 const bites=Date.now()-(saved.t||0)<3*864e5?saved.list||[]:[];
 const list=buildAlerts({features:a.value?.features,hourly:h.value?.properties?.periods,bites,kinds});
 if(notify&&reg){const sent=await DB.get("sent")||{},keep={};
  for(const k in sent)if(Date.now()-sent[k]<7*864e5)keep[k]=sent[k];
  for(const x of list)if(!keep[x.key]){await reg.showNotification(x.title,{body:x.body,tag:x.key,icon:"icon-192.png",badge:"icon-192.png",data:{url:"./"}});keep[x.key]=Date.now()}
  await DB.set("sent",keep)}
 return {list,ok:a.status==="fulfilled"&&h.status==="fulfilled"}}
