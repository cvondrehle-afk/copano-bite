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
async function j(u){const r=await fetch(u);if(!r.ok)throw new Error(r.status+" "+u);return r.json()}
function tzOffset(dateStr){const p=new Intl.DateTimeFormat("en-US",{timeZone:TZ,timeZoneName:"shortOffset"}).formatToParts(new Date(dateStr+"T18:00:00Z")).find(x=>x.type==="timeZoneName").value;return Number(p.replace("GMT",""))||-6}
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
 const pts=await j(`https://api.weather.gov/points/28.10,-97.05`);
 const [fc,bayHL,passHL,bayH,passH,wtB,wtP,wtC,wlB]=await Promise.all([
  j(pts.properties.forecast),
  j(`${NOAA}&product=predictions&datum=MLLW&interval=hilo&station=${STN.bay}&begin_date=${b}&end_date=${e}`),
  j(`${NOAA}&product=predictions&datum=MLLW&interval=hilo&station=${STN.pass}&begin_date=${b}&end_date=${e}`),
  j(`${NOAA}&product=predictions&datum=MLLW&interval=h&station=${STN.bay}&begin_date=${b}&end_date=${e}`),
  j(`${NOAA}&product=predictions&datum=MLLW&interval=h&station=${STN.pass}&begin_date=${b}&end_date=${e}`),
  j(`${NOAA}&product=water_temperature&date=latest&station=${STN.bay}`).catch(()=>null),
  j(`${NOAA}&product=water_temperature&date=latest&station=${STN.pass}`).catch(()=>null),
  j(`${NOAA}&product=water_temperature&date=latest&station=${STN.copano}`).catch(()=>null),
  j(`${NOAA}&product=water_level&datum=MLLW&date=latest&station=${STN.bay}`).catch(()=>null)]);
 return {t0,fetched:Date.now(),periods:fc.properties.periods.map(p=>({start:p.startTime,day:p.isDaytime,name:p.name,temp:p.temperature,ws:p.windSpeed,wd:p.windDirection,sky:p.shortForecast})),
  bayHL:bayHL.predictions,passHL:passHL.predictions,bayH:bayH.predictions.map(p=>+(+p.v).toFixed(2)),passH:passH.predictions.map(p=>+(+p.v).toFixed(2)),
  wt:{rockport:wtB?.data?.[0]?.v,portA:wtP?.data?.[0]?.v,copano:wtC?.data?.[0]?.v},wl:wlB?.data?.[0]?{t:wlB.data[0].t,v:+wlB.data[0].v}:null};
}
function build(D){
 const out=[];const wtTxt=["copano","rockport","portA"].filter(k=>D.wt[k]).map(k=>({copano:"Copano",rockport:"Rockport",portA:"Port A"}[k]+" "+(+D.wt[k]).toFixed(1)+"°")).join(" · ");
 let anomaly="";if(D.wl&&D.wl.t.startsWith(D.t0)){const h=+D.wl.t.slice(11,13);const pred=D.bayH[h];if(pred!=null){const a=D.wl.v-pred;anomaly=Math.abs(a)<0.1?"Bay water is right on the prediction.":a>0?`Bay water is running ${a.toFixed(1)} ft above the prediction, so the flats are easier to reach.`:`Bay water is running ${(-a).toFixed(1)} ft below the prediction. Expect skinny flats and fish pulled into guts and channel edges.`}}
 for(let i=0;i<7;i++){
  const date=addDays(D.t0,i),ps=D.periods.filter(p=>p.start.startsWith(date));if(!ps.length)continue;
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
  return {id:"d"+k,name:k===0?"Today":dObj.toLocaleDateString("en-US",{weekday:"short",timeZone:"UTC"}),date:dObj.toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"}),
   sky:dp.sky,air:`${dp.temp}°${np?" / "+np.temp+"°":""}`,wind:`${dp.wd} ${dp.ws}`,windShort:`${dp.wd} ${windMax} mph`,windDir,windMax,
   water:(k===0?"Now: ":"Latest: ")+(wtTxt||"no reading"),tideBay:hiloStr(D.bayHL,date),tidePass:hiloStr(D.passHL,date),moon:m.txt,
   windowT,windowW,cold,cloudy,floBoost:(cold||frontDay)?10:preFront?8:4,win,win2,sun:s,conf:k<=2?"High":k<=4?"Medium":"Low"};
 });
}
function apply(D,stale){
 DAYS=build(D);TIDE={bay:D.bayH,pass:D.passH};
 const when=new Date(D.fetched).toLocaleString("en-US",{timeZone:TZ,weekday:"short",hour:"numeric",minute:"2-digit"});
 $("stamp").textContent=`Updated ${when} CT.`;
 const bn=$("banner");if(stale){bn.hidden=false;bn.textContent=`You're offline or a data source didn't answer, so this shows data saved ${when} CT. Pull down or reopen to try again.`}else bn.hidden=true;
 if(st.day>=DAYS.length)st.day=0;render();
}
async function init(){
 let cached=null;try{cached=JSON.parse(localStorage.getItem("cbf-data")||"null")}catch(e){}
 if(cached&&cached.t0===ymd(new Date()))apply(cached,false);
 try{const D=await fetchAll();try{localStorage.setItem("cbf-data",JSON.stringify(D))}catch(e){}apply(D,false)}
 catch(e){if(cached)apply(cached,true);else{$("stamp").textContent="Couldn't reach NOAA or NWS. Check your connection and reopen the app.";}}
}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
