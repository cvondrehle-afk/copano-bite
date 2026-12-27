// ---- Water level and depth: live gauge levels + NOAA bottom grid (depth.png, built by tools/build_depth.py) ----
const GRID={w:-97.30,s:27.78,e:-96.82,n:28.24};
// Gauges. navd = feet to add to a MLLW reading to get NAVD88, from the NOAA benchmark sheets.
const GAUGES={copano:{lat:28.118,lon:-97.021,navd:0.63,tide:"bay"},bay:{lat:28.022,lon:-97.047,navd:0.935,tide:"bay"},pass:{lat:27.840,lon:-97.073,navd:-0.148,tide:"pass"}};
const BANDS=[[1,"#f6e7b0"],[2,"#cfe3ae"],[3,"#9bd3b4"],[4,"#69bfc0"],[6,"#3fa0c4"],[8,"#2f7cb8"],[12,"#27589f"],[20,"#213b80"],[1e9,"#1a2358"]];
const DEPTH_NOTE="Estimate from NOAA and TPWD surveys, some decades old. It can be off by 2–3 ft and shell reefs shift. Not for navigation.";
let bottom=null,depthLayer=null,depthColor=null,depthNums=null,LEVEL=null,depthDrawn="";

const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const hourOf=t=>+t.slice(11,13)+ +t.slice(14,16)/60;
const dayDiff=(a,b)=>Math.round((new Date(b+"T12:00:00Z")-new Date(a+"T12:00:00Z"))/864e5);
function lerpAt(a,x){const i=Math.max(0,Math.min(a.length-1,Math.floor(x))),k=Math.min(a.length-1,i+1);return a[i]+(a[k]-a[i])*Math.max(0,Math.min(1,x-i))}
// Split each gauge's gap from the prediction into a lasting part (week average) and a wind-driven part that fades over a day or so.
function buildLevel(D){
 const L={gap:{},now:null},T={bay:D.bayH,pass:D.passH};
 for(const k in GAUGES){const r=D.lv&&D.lv[k];if(!r)continue;const x=dayDiff(D.t0,r.t.slice(0,10))*24+hourOf(r.t);if(x<-6)continue;
  L.gap[k]={x,now:r.v-lerpAt(T[GAUGES[k].tide],x)}}
 const wk=D.wk;
 if(wk&&L.gap.bay){const fade=L.gap.bay.now-(wk.mean-mean(D.bayH));for(const k in L.gap)L.gap[k].fade=fade}
 if(D.lv&&D.lv.bay&&L.gap.bay)L.now={v:D.lv.bay.v,t:D.lv.bay.t,vsPred:L.gap.bay.now,vsWeek:wk?D.lv.bay.v-wk.mean:null,trend:wk&&wk.ago6!=null?D.lv.bay.v-wk.ago6:null};
 return L}
// Water surface at a gauge in feet NAVD88 for a forecast hour (0 = midnight today)
function surface(k,x){const g=GAUGES[k],p=lerpAt(TIDE[g.tide],x),a=LEVEL.gap[k]||LEVEL.gap.bay;let gap=0;
 if(a){const f=a.fade||0;gap=a.now-f+f*Math.exp(-Math.max(0,x-a.x)/24)}
 return p+g.navd+gap}
function levels(){if(!LEVEL||!TIDE.bay.length)return null;const x=st.day*24+(mapHour??12);return Object.keys(GAUGES).map(k=>[GAUGES[k].lat,GAUGES[k].lon,surface(k,x)])}
function levelAt(lv,lat,lon){let a=0,b=0;for(const [la,lo,v] of lv){const w=1/((la-lat)**2+((lo-lon)*0.88)**2+1e-5);a+=w*v;b+=w}return a/b}
// Bottom depth below NAVD88 in feet, or null on land
function bottomAt(lat,lon){if(!bottom)return null;const x=Math.floor((lon-GRID.w)/(GRID.e-GRID.w)*bottom.w),y=Math.floor((GRID.n-lat)/(GRID.n-GRID.s)*bottom.h);
 if(x<0||y<0||x>=bottom.w||y>=bottom.h)return null;const c=bottom.d[y*bottom.w+x];return c?c/8-2.5:null}
function depthAt(lat,lon,lv=levels()){const b=bottomAt(lat,lon);return b==null||!lv?null:b+levelAt(lv,lat,lon)}
const deepest=b=>b>=29;
function ftTxt(d,b){if(b!=null&&deepest(b))return "29+";if(d<=0.25)return "0";return d<4?String(Math.round(d*2)/2):String(Math.round(d))}
// Typical range within about 250 m of a spot
function depthAround(lat,lon){const lv=levels();if(!lv||!bottom)return null;const v=[];
 for(let i=-5;i<=5;i++)for(let k=-5;k<=5;k++){const la=lat+i*0.00045,lo=lon+k*0.0005,b=bottomAt(la,lo);if(b!=null)v.push([b+levelAt(lv,la,lo),b])}
 if(v.length<12)return null;v.sort((a,b)=>a[0]-b[0]);const lo=ftTxt(...v[Math.floor(v.length*0.1)]),hi=ftTxt(...v[Math.floor(v.length*0.9)]);return lo===hi?lo:`${lo}–${hi}`}

async function loadBottom(){
 const im=new Image();im.src="depth.png";await im.decode();
 const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0);
 const px=g.getImageData(0,0,c.width,c.height).data,d=new Uint8Array(c.width*c.height);for(let i=0;i<d.length;i++)d[i]=px[i*4];
 bottom={d,w:c.width,h:c.height};
}
const RGB=BANDS.map(b=>[1,3,5].map(i=>parseInt(b[1].slice(i,i+2),16)));
const bandOf=d=>{let i=0;while(d>=BANDS[i][0])i++;return i};
function tileGeo(map,co,size){const z=co.z,o=co.scaleBy(L.point(size,size));return (x,y)=>map.unproject(o.add([x,y]),z)}
function initDepth(){
 LM.createPane("depthnum").style.zIndex=450;LM.getPane("depthnum").style.pointerEvents="none";
 const Color=L.GridLayer.extend({createTile(co){const n=128,c=document.createElement("canvas");c.width=c.height=n;const lv=levels();if(!bottom||!lv)return c;
  const at=tileGeo(LM,co,256),g=c.getContext("2d"),im=g.createImageData(n,n),lons=[],lats=[];
  for(let i=0;i<n;i++){lons.push(at(i*2+1,0).lng);lats.push(at(0,i*2+1).lat)}
  const mid=levelAt(lv,lats[64],lons[64]);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const b=bottomAt(lats[y],lons[x]);if(b==null)continue;const [r,gg,bb]=RGB[bandOf(b+mid)],i=(y*n+x)*4;im.data[i]=r;im.data[i+1]=gg;im.data[i+2]=bb;im.data[i+3]=255}
  g.putImageData(im,0,0);return c}});
 const Nums=L.GridLayer.extend({createTile(co){const r=Math.min(3,window.devicePixelRatio||1),c=document.createElement("canvas");c.width=c.height=256*r;const lv=levels();if(!bottom||!lv)return c;
  const g=c.getContext("2d"),at=tileGeo(LM,co,256);g.scale(r,r);g.font="600 13px Inter,system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";g.lineWidth=3;
  for(let i=0;i<4;i++)for(let k=0;k<4;k++){const x=k*64+(i%2?48:16),y=i*64+32,p=at(x,y),b=bottomAt(p.lat,p.lng);if(b==null)continue;const t=ftTxt(b+levelAt(lv,p.lat,p.lng),b);
   g.strokeStyle="rgba(255,255,255,.9)";g.strokeText(t,x,y);g.fillStyle="#0b2530";g.fillText(t,x,y)}
  return c}});
 const o={minZoom:9,maxZoom:18,bounds:[[GRID.s,GRID.w],[GRID.n,GRID.e]]};
 depthColor=new Color({...o,zIndex:5,className:"depthtile",attribution:"Depth: NOAA BlueTopo, NCEI CUDEM"});depthNums=new Nums({...o,pane:"depthnum"});
 depthLayer=L.layerGroup([depthColor,depthNums]);depthOpacity();
 if(st.lay.depth)depthLayer.addTo(LM);
 LM.on("click",e=>{if(!st.lay.depth)return;const b=bottomAt(e.latlng.lat,e.latlng.lng),lv=levels();if(b==null||!lv)return;
  const d=b+levelAt(lv,e.latlng.lat,e.latlng.lng),mk=st.day===0?"":` ${DAYS[st.day].name}`;
  L.popup().setLatLng(e.latlng).setContent(`<b>${ftTxt(d,b)} ft deep</b> at ${hourTxt(mapHour)}${mk}<br><small>${DEPTH_NOTE}</small>`).openOn(LM)});
 loadBottom().then(()=>{depthDrawn="";drawDepth();if(DAYS.length)render()}).catch(()=>{$("depthKey").textContent="Depths didn't load. Check your signal and reopen the app."});
 $("depthKey").innerHTML=BANDS.map(([hi,c],i)=>`<span><i style="background:${c}"></i>${i?hi>99?BANDS[i-1][0]+"+":BANDS[i-1][0]+"–"+hi:"0–1"}</span>`).join("")+"<b>ft</b>";
}
const hourTxt=x=>(x%12||12)+" "+(x>=12?"PM":"AM");
// The chart has its own soundings, so cover them more firmly than the satellite photo.
function depthOpacity(){if(depthColor)depthColor.setOpacity(st.base==="sat"?0.5:0.85)}
function drawDepth(){
 $("depthBox").hidden=!st.lay.depth;if(!depthLayer||!st.lay.depth||!bottom)return;const lv=levels();if(!lv)return;
 const key=lv.map(v=>v[2].toFixed(1)).join();if(key===depthDrawn)return;depthDrawn=key;depthColor.redraw();depthNums.redraw();
}
// One line for the conditions panel
function levelTxt(){const n=LEVEL&&LEVEL.now;if(!n)return null;const g=n.vsWeek??n.vsPred,ref=n.vsWeek!=null?"this week's average":"the tide prediction",a=Math.abs(g);
 return {low:g<=-0.3,high:g>=0.3,txt:(a<0.1?`Even with ${ref}`:`${a.toFixed(1)} ft ${g>0?"above":"below"} ${ref}`)+(n.trend==null?"":Math.abs(n.trend)<0.1?", holding steady":n.trend>0?", rising":", falling")}}
