// ---- Live data loader: NOAA CO-OPS tides/water temp + NWS forecast, fetched on the phone ----
let DAYS=[],TIDE={bay:[],pass:[]};
const TZ="America/Chicago",LAT=28.05,LON=-97.05;
const STN={bay:"8774770",pass:"8775237",copano:"8774513"};
const NOAA="https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?time_zone=lst_ldt&units=english&format=json&application=copano_bite";
const ymd=d=>new Intl.DateTimeFormat("en-CA",{timeZone:TZ}).format(d);
const addDays=(s,n)=>{const d=new Date(s+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const compact=s=>s.replace(/-/g,"");
const fmtT=hm=>{let [h,m]=hm.split(":").map(Number);const ap=h>=12?"PM":"AM";h=h%12||12;return `${h}:${String(m).padStart(2,"0")} ${ap}`};
const fmtH=x=>{x=((x%24)+24)%24;let h=Math.floor(x),m=Math.round((x-h)*60);if(m===60){h++;m=0}return fmtT(`${h%24}:${m}`)};
const DIR8={N:"N",NNE:"N",NE:"NE",ENE:"NE",E:"E",ESE:"E",SE:"SE",SSE:"SE",S:"S",SSW:"S",SW:"SW",WSW:"SW",W:"W",WNW:"NW",NW:"NW",NNW:"NW"};
const NORTH=["N","NE","NW"],SOUTH=["S","SE","SW"];
async function j(u,ms=9000,tries=2){let last;for(let t=0;t<tries;t++){const c=new AbortController(),tm=setTimeout(()=>c.abort(),ms);
 try{const r=await fetch(u,{signal:c.signal});clearTimeout(tm);if(!r.ok)throw new Error(r.status);return await r.json()}catch(e){clearTimeout(tm);last=e}}throw last}
const NWS_FC="https://api.weather.gov/gridpoints/CRP/124,47/forecast";
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function tzOffset(dateStr){try{const p=new Intl.DateTimeFormat("en-US",{timeZone:TZ,timeZoneName:"shortOffset"}).formatToParts(new Date(dateStr+"T18:00:00Z")).find(x=>x.type==="timeZoneName").value;return Number(p.replace("GMT",""))||-6}catch(e){const m=+dateStr.slice(5,7);return m>3&&m<11?-5:-6}}
function sun(dateStr){const d=new Date(dateStr+"T12:00:00Z"),N=Math.round((d-Date.UTC(d.getUTCFullYear(),0,0))/864e5),r=Math.PI/180;
 const dec=23.44*Math.sin(2*Math.PI*(284+N)/365),ha=Math.acos(Math.cos(90.833*r)/(Math.cos(LAT*r)*Math.cos(dec*r))-Math.tan(LAT*r)*Math.tan(dec*r))/r;
 const B=2*Math.PI*(N-81)/364,E=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
 const noon=12-(LON/15)-E/60+tzOffset(dateStr);return [noon-ha/15,noon+ha/15]}
function moon(dateStr){const SYN=29.530588853,age=(((new Date(dateStr+"T18:00:00Z")-Date.UTC(2000,0,6,18,14))/864e5)%SYN+SYN)%SYN;
 const ill=Math.round((1-Math.cos(2*Math.PI*age/SYN))/2*100);
 const name=age<1.8?"New moon":age<6.4?"Waxing crescent":age<8.4?"First quarter":age<13.8?"Waxing gibbous":age<15.8?"Full moon":age<21.1?"Waning gibbous":age<23.1?"Last quarter":age<27.7?"Waning crescent":"New moon";
 const tr=(12.3+age*0.8418)%24,cands=[tr,(tr+12.42)%24];const s=sun(dateStr);const day=cands.find(x=>x>s[0]+0.5&&x<s[1]-0.5);
 const t=day??cands[0];return {txt:`${name} ~${ill}% · major ≈ ${fmtH(t-1)}–${fmtH(t+1)}`,major:t}}
function hiloStr(list,date){return list.filter(p=>p.t.startsWith(date)).map(p=>`${p.type==="H"?"High":"Low"} ${fmtT(p.t.slice(11))}`).join(" · ")||"—"}
async function fetchAll(){
 const t0=ymd(new Date()),t6=addDays(t0,6),b=compact(t0),e=compact(t6);
 const N=(q)=>j(`${NOAA}&${q}`);
 const res=await Promise.allSettled([
  j(NWS_FC,10000,1),
  N(`product=predictions&datum=MLLW&interval=hilo&station=${STN.bay}&begin_date=${b}&end_date=${e}`),
  N(`product=predictions&datum=MLLW&interval=hilo&station=${STN.pass}&begin_date=${b}&end_date=${e}`),
  N(`product=predictions&datum=MLLW&interval=h&station=${STN.bay}&begin_date=${b}&end_date=${e}`),
  N(`product=predictions&datum=MLLW&interval=h&station=${STN.pass}&begin_date=${b}&end_date=${e}`),
  N(`product=water_temperature&date=latest&station=${STN.bay}`),
  N(`product=water_temperature&date=latest&station=${STN.pass}`),
  N(`product=water_temperature&date=latest&station=${STN.copano}`),
  N(`product=water_level&datum=MLLW&date=latest&station=${STN.bay}`),
  j(NWS_FC+"/hourly",10000,1),
  N(`product=water_level&datum=MLLW&station=${STN.bay}&begin_date=${compact(addDays(t0,-7))}&end_date=${b}`),
  N(`product=water_level&datum=MLLW&date=latest&station=${STN.copano}`),
  N(`product=water_level&datum=MLLW&date=latest&station=${STN.pass}`)]);
 const v=i=>res[i].status==="fulfilled"?res[i].value:null;
 const old=lsGet("cbf-data");const sameRange=old&&old.t0===t0;
 const tides=[1,2,3,4].map(v);
 if(tides.some(x=>!x||!x.predictions)){if(sameRange)return {...old,stale:true};throw new Error("NOAA tide service didn't answer")}
 let periods=v(0)?.properties?.periods?.map(p=>({start:p.startTime,day:p.isDaytime,name:p.name,temp:p.temperature,ws:p.windSpeed,wd:p.windDirection,sky:p.shortForecast}));
 const hourly=v(9)?.properties?.periods?.map(p=>[p.startTime.slice(0,13),parseInt(p.windSpeed)||0,p.windDirection])||(sameRange?old.hourly:null)||[];
 let nwsStale=false;if(!periods){periods=old?.periods||[];nwsStale=true}
 return {t0,fetched:Date.now(),nwsStale,periods,hourly,
  bayHL:tides[0].predictions,passHL:tides[1].predictions,bayH:tides[2].predictions.map(p=>+(+p.v).toFixed(2)),passH:tides[3].predictions.map(p=>+(+p.v).toFixed(2)),
  wt:{rockport:v(5)?.data?.[0]?.v,portA:v(6)?.data?.[0]?.v,copano:v(7)?.data?.[0]?.v},lv:{bay:reading(v(8)),copano:reading(v(11)),pass:reading(v(12))},wk:weekStats(v(10))};
}
const reading=r=>{const x=r?.data?.[0];return x&&x.v!==""&&isFinite(x.v)?{t:x.t,v:+x.v}:null};
function weekStats(r){const a=(r?.data||[]).filter(x=>x.v!==""&&isFinite(x.v));if(a.length<800)return null;
 return {mean:+(a.reduce((s,x)=>s+ +x.v,0)/a.length).toFixed(2),ago6:+a[a.length-61].v}}
function build(D){
 const out=[];const wtTxt=["copano","rockport","portA"].filter(k=>D.wt[k]).map(k=>({copano:"Copano",rockport:"Rockport",portA:"Port A"}[k]+" "+(+D.wt[k]).toFixed(1)+"°")).join(" · ");
 let anomaly="";LEVEL=buildLevel(D);const lt=levelTxt();
 if(lt)anomaly=lt.low?`The bay is ${lt.txt}. Expect skinny flats and fish pulled into guts and channel edges.`:lt.high?`The bay is ${lt.txt}, so the flats are easier to reach.`:"";
 for(let i=0;i<7;i++){
  const date=addDays(D.t0,i);let ps=D.periods.filter(p=>p.start.startsWith(date));
  if(!ps.length){if(!D.bayHL.some(p=>p.t.startsWith(date)))continue;ps=[{day:true,temp:null,ws:"? mph",wd:"",sky:"Wind forecast unavailable"}]}
  const dp=ps.find(p=>p.day)||ps[0],np=ps.find(p=>!p.day);
  const nums=(dp.ws.match(/\d+/g)||["0"]).map(Number),windMax=Math.max(...nums),windDir=DIR8[dp.wd]||"N";
  out.push({i,date,dp,np,windMax,windDir});
 }
 return out.map((o,k)=>{
  const {date,dp,np,windMax,windDir}=o,prev=out[k-1],next=out[k+1];
  const cold=NORTH.includes(windDir)&&(windMax>=10||dp.temp<62)||(prev&&dp.temp<prev.dp.temp-8);
  const preFront=SOUTH.includes(windDir)&&next&&NORTH.includes(next.windDir);
  const frontDay=NORTH.includes(windDir)&&(!prev||!NORTH.includes(prev.windDir));
  const cloudy=/cloud|rain|shower|storm|fog|drizzle/i.test(dp.sky)&&!/partly|mostly sunny/i.test(dp.sky);
  const s=sun(date),m=moon(date);
  const bayToday=D.bayHL.filter(p=>p.t.startsWith(date)).map(p=>({h:+p.t.slice(11,13)+ +p.t.slice(14,16)/60,type:p.type}));
  const turn=bayToday.find(p=>p.h>s[0]+1&&p.h<s[1]-1);
  let windowT,windowW,win,win2=null;
  if(cold){win=[13,s[1]];windowT=`Best window: 1 PM to sunset (${fmtH(s[1])})`;windowW="This is post-front cold water. The shallows are coldest at dawn and warm through the day, so fish deeper edges and channels in the morning and the flats in the afternoon.";}
  else if(preFront){win=[14,s[1]];win2=[s[0],s[0]+3];windowT=`Best window: early morning on the flats, then 2 PM to sunset`;windowW="Warm south wind ahead of a front usually brings a strong feed. Fish the flats early before the wind builds. In the afternoon, pick shorelines sheltered from the south wind, or the passes.";}
  else if(windMax<=7){win=[10.5,15.5];windowT="Best window: late morning to mid-afternoon";windowW="Light wind opens up the open-bay reefs for long drifts."+(cloudy?" Clouds make sight-casting hard, so fish moving water and structure.":" Good light for sight-casting on the flats.");}
  else if(turn){win=[Math.max(s[0],turn.h-1),Math.min(s[1],turn.h+2)];windowT=`Best window: ${fmtH(win[0])}–${fmtH(win[1])}`;windowW=`Fish moving water around the bay ${turn.type==="H"?"high":"low"} tide at ${fmtH(turn.h)}.`;}
  else {win=[s[0],s[0]+3];windowT="Best window: first three hours of light";windowW="There's no strong tide change in daylight, so the low-light bite early is your best shot.";}
  if(k===0&&anomaly)windowW+=" "+anomaly;
  const dObj=new Date(date+"T12:00:00Z");
  return {id:"d"+k,iso:date,name:k===0?"Today":dObj.toLocaleDateString("en-US",{weekday:"short",timeZone:"UTC"}),date:dObj.toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"}),
   sky:dp.sky,air:dp.temp==null?"—":`${dp.temp}°${np?" / "+np.temp+"°":""}`,wind:`${dp.wd} ${dp.ws}`,windShort:`${dp.wd} ${windMax} mph`,windDir,windMax,
   water:(k===0?"Now: ":"Latest: ")+(wtTxt||"no reading"),tideBay:hiloStr(D.bayHL,date),tidePass:hiloStr(D.passHL,date),moon:m.txt,
   windowT,windowW,cold,cloudy,floBoost:(cold||frontDay)?10:preFront?8:4,win,win2,sun:s,conf:k<=2?"High":k<=4?"Medium":"Low"};
 });
}
function apply(D,stale){
 TIDE={bay:D.bayH,pass:D.passH};DAYS=build(D);window.HOURLY=D.hourly||[];window.T0=D.t0;
 const when=new Date(D.fetched).toLocaleString("en-US",{timeZone:TZ,weekday:"short",hour:"numeric",minute:"2-digit"});
 $("stamp").textContent=`Updated ${when} CT.`;
 const bn=$("banner");const msgs=[];
 if(stale||D.stale)msgs.push(`Couldn't reach NOAA just now, so this shows data saved ${when} CT.`);
 if(D.nwsStale)msgs.push(D.periods.length?"The weather service didn't answer, so wind is from the last saved forecast.":"The weather service didn't answer, so wind isn't factored in yet.");
 bn.hidden=!msgs.length;bn.innerHTML=msgs.join(" ")+(msgs.length?' <button type="button" class="chip" id="retry" style="min-height:32px;padding:4px 12px;margin-left:6px">Try again</button>':"");
 if(msgs.length)$("retry").onclick=()=>{$("stamp").textContent="Loading live data…";init()};
 if(st.day>=DAYS.length)st.day=0;render();
 if(window.onForecast)onForecast(D);
}
function fail(msg){$("stamp").textContent="";const bn=$("banner");bn.hidden=false;bn.innerHTML=`Couldn't load the forecast (${msg}). Check your signal. <button type="button" class="chip" id="retry" style="min-height:32px;padding:4px 12px;margin-left:6px">Try again</button>`;$("retry").onclick=()=>{bn.hidden=true;$("stamp").textContent="Loading live data…";init()}}
async function init(){
 const cached=lsGet("cbf-data");
 if(cached&&cached.t0===ymd(new Date())){try{apply(cached,false)}catch(e){}}
 try{const D=await fetchAll();if(!D.stale)lsSet("cbf-data",D);apply(D,false)}
 catch(e){try{if(cached)apply(cached,true);else fail(e.message||"network error")}catch(e2){fail(e2.message||String(e2))}}
}
window.addEventListener("error",e=>{const s=$("stamp");if(s&&/Loading/.test(s.textContent))fail(e.message)});

// ---- Habitat layers: mapped oyster reefs (TPWD / NOAA Benthic Atlas) and seagrass (NOAA 2012) ----
const AG="https://services1.arcgis.com/1mtXwieMId59thmg/arcgis/rest/services/";
const HAB={reef:[AG+"tx_cb04_oysters",AG+"New_Copano",AG+"ShellonMud",AG+"tx_ab04_oysters",AG+"tx_rb04_oysters"],
 grass:["https://services2.arcgis.com/UgtXcW1Zbkx3cX5o/arcgis/rest/services/NOAA_Texas_Coastal_Seagrass_2012"]};
const HAB_KEY="cbf-hab-v1";
function projPath(rings){const kx=Math.cos(28*Math.PI/180);let d="";for(const r of rings){const q=r.map(([lo,la])=>[Math.round((lo+97.30)*kx*2000),Math.round((28.24-la)*2000)]);const v=q.filter((p,i)=>i==0||p[0]!=q[i-1][0]||p[1]!=q[i-1][1]);if(v.length>=3)d+="M"+v.map(p=>p.join(" ")).join("L")+"Z"}return d}
async function habLayer(base,off){const env=encodeURIComponent(JSON.stringify({xmin:-97.30,ymin:27.78,xmax:-96.82,ymax:28.24,spatialReference:{wkid:4326}}));let d="",o=0;
 for(let pg=0;pg<10;pg++){const r=await j(`${base}/FeatureServer/0/query?where=1%3D1&geometry=${env}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=FID&outSR=4326&maxAllowableOffset=${off}&resultOffset=${o}&resultRecordCount=2000&f=json`,20000,1);
  for(const f of r.features||[])d+=projPath(f.geometry.rings||[]);o+=(r.features||[]).length;if(!r.exceededTransferLimit)break}return d}
function drawHab(H){const g=$("habitat");if(!g||!H)return;g.innerHTML=`<path class="grass" d="${H.grass}"/><path class="reef" d="${H.reef}"/>`;
 g.querySelector(".reef").setAttribute("visibility",st.lay.reef?"visible":"hidden");g.querySelector(".grass").setAttribute("visibility",st.lay.grass?"visible":"hidden")}
async function loadHabitat(){const c=lsGet(HAB_KEY);if(c){drawHab(c);if(Date.now()-c.t<30*864e5)return}
 try{const reef=(await Promise.all(HAB.reef.map(u=>habLayer(u,0.0003).catch(()=>"")))).join("");const grass=(await Promise.all(HAB.grass.map(u=>habLayer(u,0.0012).catch(()=>"")))).join("");
  if(!reef&&!grass)return;const H={t:Date.now(),reef,grass};lsSet(HAB_KEY,H);drawHab(H)}catch(e){}}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
