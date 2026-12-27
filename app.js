
const SPECIES={red:"Redfish",trout:"Speckled trout",flo:"Flounder",drum:"Black drum",shp:"Sheepshead"};
// TPWD Outdoor Annual, valid Sep 1, 2026 - Aug 31, 2027. Verified 2026-11-26 from tpwd.texas.gov bag & length limit pages.
const REGS={
 red:{bag:3,min:20,max:28,txt:"3 per day · 20–28 in slot",tag:"One over 28 in per license year with your Red Drum Tag, plus one with a Bonus Red Drum Tag."},
 trout:{bag:3,min:15,max:20,txt:"3 per day · 15–20 in slot",tag:"One over 28 in per license year with a Spotted Seatrout Tag, plus one with a Bonus tag."},
 flo:{bag:5,min:15,max:null,txt:"5 per day · 15 in minimum",tag:"Possession limit equals the daily bag.",closed:[[11,1],[12,14]],closedTxt:"Season closed Nov 1 – Dec 14. Release every flounder."},
 drum:{bag:5,min:14,max:30,txt:"5 per day · 14–30 in slot",tag:"You may keep one over 52 in per day, and it counts in your bag."},
 shp:{bag:5,min:15,max:null,txt:"5 per day · 15 in minimum",tag:""}};
const OTHER_REGS=[["Tripletail","3 per day · 17 in minimum"],["Spanish mackerel","15 per day · 14 in minimum"],["Gafftopsail catfish","No bag limit · 14 in minimum"],["Mullet (bait)","No mullet over 12 in from Oct through Jan"]];
function regClosed(spec,iso){const r=REGS[spec];if(!r||!r.closed||!iso)return false;const m=+iso.slice(5,7),d=+iso.slice(8,10),v=m*100+d,[a,b]=r.closed;return v>=a[0]*100+a[1]&&v<=b[0]*100+b[1]}
const ACCESS={boat:"Bay boat",air:"Airboat / shallow",wade:"Wade / kayak",pier:"Pier / shore"};
const ALL=["N","NE","E","SE","S","SW","W","NW"];
const REGIONS={all:["All areas","0 0 848 920"],copano:["Copano Bay","100 60 440 360"],aransas:["Aransas & St. Charles","400 40 448 560"],south:["Redfish Bay & Port A","200 560 360 360"]};
const BAIT={
 red:"Live or fresh-dead shrimp under a popping cork. A gold spoon or a 4\" paddletail covers water. For bull reds at the jetty or pier, use cut mullet or half a blue crab on the bottom.",
 trout:"Live shrimp under a cork along drop-offs. In cold water, work a 3–4\" soft plastic on a 1/8–1/4 oz jighead slowly near the bottom. A slow-sinking twitchbait also works.",
 flo:"Mud minnow or finger mullet on a Carolina rig, or a white or chartreuse soft plastic dragged slowly along the channel edge. Give it a 2–3 second count before you set the hook.",
 drum:"Fresh dead shrimp or a chunk of blue crab on the bottom with a Carolina or fish-finder rig. Bigger drum prefer crab. Let them take it before setting the hook.",
 shp:"Fiddler crabs, live or fresh shrimp, or small pieces of crab on a small strong hook (#1 to 1/0) tight against pilings and rocks. Use just enough weight to hold bottom and set on the faint tap."};
const SPOTS=[
 {id:"lap",reg:"copano",n:"Lap Reef & restored Copano reefs",x:434,y:200,lat:28.14,lon:-97.054,acc:["boat"],tags:["reef","mud","open"],exp:ALL,s:{red:34,trout:30,flo:12,drum:38,shp:22},
  how:"The biggest mapped reef field in Copano, about 600 acres of shell, including TPWD's restored Lap Reef (2011) and Copano North/South reefs (2019). Drift the edges where shell drops to mud. It's close to the causeway ramp."},
 {id:"eastcop",reg:"copano",n:"East Copano reefs off Live Oak Peninsula",x:405,y:268,lat:28.1062,lon:-97.0707,acc:["boat","wade"],tags:["reef","mud","open"],exp:["N","NW","W","SW"],s:{red:32,trout:26,flo:10,drum:34,shp:16},
  how:"A long string of reefs along the bay's east side, roughly 575 acres mapped. Sheltered from east wind. Wade the inshore edge or drift the outer shell."},
 {id:"midcop",reg:"copano",n:"Mid-Copano reef field",x:315,y:219,lat:28.1305,lon:-97.1215,acc:["boat"],tags:["reef","mud","open"],exp:ALL,s:{red:32,trout:26,flo:8,drum:36,shp:14},
  how:"Scattered reefs in 4–6 ft of water mid-bay. Drift with a cork when it's calm, and watch for mud boils and slicks over the shell. A good black drum area."},
 {id:"northcop",reg:"copano",n:"North-central Copano reefs",x:373,y:187,lat:28.1466,lon:-97.0888,acc:["boat"],tags:["reef","mud","open"],exp:ALL,s:{red:30,trout:24,flo:8,drum:34,shp:12},
  how:"Reefs off the north shore, about 400 acres mapped. Fish them on a north wind when the north shore gives some lee."},
 {id:"southcop",reg:"copano",n:"South-central Copano reefs",x:328,y:307,lat:28.0865,lon:-97.114,acc:["boat"],tags:["reef","mud","open"],exp:ALL,s:{red:32,trout:26,flo:8,drum:34,shp:12},
  how:"Three large reef blocks in the south half of the bay. Anchor upwind and fan-cast the edges."},
 {id:"westcop",reg:"copano",n:"West Copano reef patches",x:251,y:183,lat:28.1485,lon:-97.1576,acc:["boat"],tags:["reef","mud","open"],exp:ALL,s:{red:30,trout:22,flo:8,drum:30,shp:10},
  how:"Over 100 small mapped reef patches. It's quieter water with less traffic, but go slowly because shell sits shallow here."},
 {id:"grassis",reg:"copano",n:"Grass Island flats & reefs",x:265,y:364,lat:28.058,lon:-97.15,acc:["air","wade","boat"],tags:["grass","reef","shallow","shoreline"],exp:["N","NE","NW"],s:{red:36,trout:28,flo:14,drum:24,shp:8},
  how:"About 360 acres of mapped seagrass next to a 550-acre reef cluster, which is Copano's best mix of grass and shell. Reds work the grass edges, and trout hold where grass meets shell."},
 {id:"egery",reg:"copano",n:"Egery Island flats (Mission Bay mouth)",x:171,y:344,lat:28.068,lon:-97.203,acc:["air","wade"],tags:["grass","shallow","shoreline","mud"],exp:["E","NE","SE"],s:{red:36,trout:24,flo:14,drum:22,shp:6},
  how:"The largest seagrass bed in Copano, around 400 acres, at the mouth of Mission Bay. It's shallow and best by airboat or wading. Look for tailing reds on calm mornings."},
 {id:"portbay",reg:"copano",n:"Port Bay",x:370,y:338,lat:28.0708,lon:-97.0903,acc:["air","wade"],tags:["grass","shallow","mud"],exp:["N","NE","NW"],s:{red:34,trout:22,flo:12,drum:22,shp:6},
  how:"A shallow side bay off south Copano with about 375 acres of mapped grass. It's sheltered from south wind and warms fast on sunny afternoons."},
 {id:"causeway",reg:"copano",n:"Copano Causeway & pier",x:486,y:250,lat:28.115,lon:-97.025,acc:["pier","boat"],tags:["channel","structure"],exp:["N","S"],s:{red:30,trout:30,flo:28,drum:36,shp:38},
  how:"Fish the pilings and the deeper cut under the bridge while the water is moving. Black drum and sheepshead hang on the pilings too. Check the pier's status before you go."},
 {id:"northshore",reg:"copano",n:"North Copano shoreline (Turtle Pen Flats)",x:477,y:180,lat:28.15,lon:-97.03,acc:["air","wade"],tags:["mud","shallow","shoreline"],exp:["S","SE","SW"],s:{red:36,trout:20,flo:12,drum:22,shp:8},
  how:"The dark mud warms quickly under afternoon sun, and redfish push up to feed. Look for wakes and mud boils. The north shore is sheltered from a north wind."},
 {id:"goose",reg:"aransas",n:"Goose Island & St. Charles mouth",x:547,y:220,lat:28.13,lon:-96.99,acc:["pier","wade","boat"],tags:["grass","reef","shoreline"],exp:["S","SE","SW"],s:{red:34,trout:28,flo:14,drum:26,shp:24},
  how:"The state park pier and the grass and shell edges along the shoreline are good. It's sheltered from north winds. Park entry fee applies."},
 {id:"stcharles",reg:"aransas",n:"St. Charles Bay flats",x:618,y:120,lat:28.18,lon:-96.95,acc:["air"],tags:["mud","shallow"],exp:["S","SE"],s:{red:32,trout:22,flo:10,drum:20,shp:6},
  how:"A remote shallow mud bay with schooling reds. It's airboat or very shallow boat only. Whooping cranes winter here, so keep your distance."},
 {id:"fulton",reg:"aransas",n:"Fulton Harbor & lighted piers",x:477,y:360,lat:28.06,lon:-97.03,acc:["pier"],tags:["structure","lights"],exp:["E","SE","NE"],s:{red:24,trout:30,flo:16,drum:30,shp:34},
  how:"After dark, trout feed under the dock lights. Use live shrimp freelined or under a small cork. In daytime, fish the harbor mouth on moving water."},
 {id:"rockbeach",reg:"aransas",n:"Rockport Beach & harbor",x:450,y:420,lat:28.03,lon:-97.045,acc:["pier","wade"],tags:["sand","grass","structure"],exp:["E","SE","NE","S"],s:{red:26,trout:24,flo:20,drum:26,shp:28},
  how:"Easy walk-in access. Wade the grass edges south of the beach, or fish the jetty rocks and harbor channel for drum and flounder."},
 {id:"aransasreef",reg:"aransas",n:"Mid-Aransas Bay reefs",x:565,y:420,lat:28.03,lon:-96.98,acc:["boat"],tags:["reef","open"],exp:ALL,s:{red:30,trout:30,flo:10,drum:32,shp:22},
  how:"In calm weather, drift the scattered shell reefs. Trout stack on the reef edges in deeper water when it turns cold."},
 {id:"sanjose",reg:"aransas",n:"San José Island bay-side flats",x:548,y:500,lat:27.99,lon:-96.99,acc:["air","boat"],tags:["grass","sand","shallow"],exp:["W","NW","N"],s:{red:38,trout:28,flo:14,drum:16,shp:8},
  how:"Clear water, sand pockets and grass. It's classic sight-casting for reds on sunny, calm days, and you need a shallow boat or airboat to cross."},
 {id:"redfish",reg:"south",n:"Redfish Bay grass flats",x:336,y:700,lat:27.89,lon:-97.11,acc:["air","wade"],tags:["grass","shallow","potholes"],exp:["N","NW","S"],s:{red:38,trout:30,flo:16,drum:22,shp:12},
  how:"Reds hold in the sand potholes inside the grass. This is a protected seagrass area, so don't run a prop through the grass. Pole, drift or idle in the marked lanes."},
 {id:"lhl",reg:"south",n:"Lighthouse Lakes paddling trail",x:388,y:755,lat:27.865,lon:-97.075,acc:["wade"],tags:["grass","shallow","sheltered"],exp:[],s:{red:36,trout:24,flo:12,drum:18,shp:10},
  how:"A marked kayak trail through sheltered mangrove lakes. It's protected in any wind. Paddle quietly and look for tailing reds."},
 {id:"lydia",reg:"south",n:"Lydia Ann Channel edges",x:441,y:760,lat:27.86,lon:-97.05,acc:["boat"],tags:["channel","dropoff"],exp:[],s:{red:28,trout:34,flo:34,drum:28,shp:20},
  how:"Work the drop-off where the flats fall into the channel. When it turns cold, trout and flounder slide down onto these edges."},
 {id:"jetty",reg:"south",n:"Port Aransas jetties",x:459,y:810,lat:27.835,lon:-97.04,acc:["pier","boat"],tags:["pass","rocks"],exp:["E","SE","NE"],s:{red:34,trout:26,flo:38,drum:34,shp:38},
  how:"Fall flounder run out through the pass after each front. Fish the rocks and the sand along their base. Bull reds and sheepshead are here too. Be careful on wet rocks."},
 {id:"caldwell",reg:"south",n:"Horace Caldwell Pier",x:441,y:842,lat:27.82,lon:-97.05,acc:["pier"],tags:["surf"],exp:["E","SE","NE","S"],s:{red:30,trout:18,flo:12,drum:34,shp:30},
  how:"Lighted Gulf pier with a small fee. Look for bull reds and black drum on cut bait, and whiting on shrimp in the first gut."},
 {id:"roberts",reg:"south",n:"Roberts Point & ferry channel",x:406,y:814,lat:27.833,lon:-97.07,acc:["pier"],tags:["channel"],exp:["N"],s:{red:24,trout:26,flo:32,drum:28,shp:32},
  how:"Flounder hold along the bulkheads and rocks in the ship channel. Expect heavy boat traffic, so fish the slack spots out of the current."}
];
function score(sp,day,spec){
 let s=sp.s[spec];const why=[];
 if(sp.exp.includes(day.windDir)){if(day.windMax>=12){s-=14;why.push(`exposed to ${day.windDir} wind`)}else if(day.windMax>=8){s-=6}}
 else if(day.windMax>=10&&sp.exp.length<8){s+=4;why.push(`sheltered from ${day.windDir} wind`)}
 if(sp.tags.includes("open")&&day.windMax<=6){s+=9;why.push("calm enough to drift open bay")}
 if(day.cold){
  if(spec==="trout"){if(sp.tags.some(t=>["channel","dropoff","mud","reef"].includes(t))){s+=6;why.push("deeper water holds cold trout")}else s-=5}
  if(sp.y<380&&(spec==="trout"||spec==="flo")){s-=3}
  if(spec==="drum"||spec==="shp"){s+=3;why.push("cold-tolerant, bites well after fronts")}
 }else if(spec==="red"&&sp.tags.includes("shallow")){s+=5;why.push("flats warming")}
 if(day.cloudy&&sp.tags.includes("shallow")&&spec==="red"){s-=3;why.push("clouds hurt sight-casting")}
 if(spec==="flo"&&sp.tags.some(t=>["pass","channel","dropoff"].includes(t))){s+=day.floBoost;if(day.floBoost>=8)why.push("fronts push flounder to passes")}
 const cb=window.catchBoost?catchBoost(sp,day.iso,spec):null;if(cb&&cb.n){s+=cb.add;why.push(`you've logged ${cb.n} here around this time of year`)}
 return {pct:Math.max(5,Math.min(99,Math.round(s/48*100))),why};
}
const lvl=p=>p>=80?["Hot","var(--hot)"]:p>=62?["Good","var(--good)"]:p>=45?["Fair","var(--fair)"]:["Slow","var(--slow)"];
const st={day:0,spec:"red",acc:new Set(Object.keys(ACCESS)),sel:null,reg:"all",lay:{reef:true,grass:true,depth:true},base:"chart"};
try{const v=JSON.parse(localStorage.getItem("cbf")||"null");if(v){st.spec=v.spec||st.spec;if(v.reg&&REGIONS[v.reg])st.reg=v.reg;if(v.lay)st.lay={...st.lay,...v.lay};if(v.base)st.base=v.base;if(v.acc&&v.acc.length)st.acc=new Set(v.acc);if(v.home)st.home=v.home}}catch(e){}
const save=()=>{try{localStorage.setItem("cbf",JSON.stringify({spec:st.spec,acc:[...st.acc],reg:st.reg,lay:st.lay,base:st.base,home:st.home||null}))}catch(e){}};
const $=id=>document.getElementById(id);
function renderTabs(){
 $("tabs").innerHTML=DAYS.map((d,i)=>{const best=Math.max(...SPOTS.map(s=>score(s,d,st.spec).pct));return `<button class="tab" role="tab" id="tab-${d.id}" aria-selected="${i===st.day}" data-i="${i}"><b>${d.name}</b><span>${d.date} · ${d.windShort}</span><span>${d.conf} confidence</span><i class="dot" style="background:${lvl(best)[1]}" title="Best spot: ${lvl(best)[0]}"></i></button>`}).join("");
 $("tabs").querySelectorAll(".tab").forEach(b=>b.onclick=()=>{st.day=+b.dataset.i;st.sel=null;render();const t=$("tabs").children[st.day];if(t)t.scrollIntoView({inline:"nearest",block:"nearest"})});
}
function renderChips(){
 $("spRow").innerHTML=Object.entries(SPECIES).map(([k,v])=>`<button class="chip" id="sp-${k}" aria-pressed="${st.spec===k}" data-k="${k}">${v}${DAYS[st.day]&&regClosed(k,DAYS[st.day].iso)?" · closed":""}</button>`).join("");
 $("acRow").innerHTML=Object.entries(ACCESS).map(([k,v])=>`<button class="chip" id="ac-${k}" aria-pressed="${st.acc.has(k)}" data-k="${k}">${v}</button>`).join("");
 $("regRow").innerHTML=Object.entries(REGIONS).map(([k,v])=>`<button class="chip" id="rg-${k}" aria-pressed="${st.reg===k}" data-k="${k}">${v[0]}</button>`).join("");
 $("layRow").innerHTML=`<button class="chip" id="ly-depth" aria-pressed="${st.lay.depth}" data-k="depth"><i class="sw depth"></i>Depth</button><button class="chip" id="ly-reef" aria-pressed="${st.lay.reef}" data-k="reef"><i class="sw reef"></i>Oyster reefs</button><button class="chip" id="ly-grass" aria-pressed="${st.lay.grass}" data-k="grass"><i class="sw grass"></i>Seagrass</button>`;
 $("regRow").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{st.reg=b.dataset.k;st.sel=null;save();render()});
 $("layRow").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{const k=b.dataset.k;st.lay[k]=!st.lay[k];save();render()});
 $("spRow").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{st.spec=b.dataset.k;st.sel=null;save();render()});
 $("acRow").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{const k=b.dataset.k;st.acc.has(k)?st.acc.delete(k):st.acc.add(k);st.sel=null;save();render()});
}
function renderConds(d){
 const c=[["Wind",d.wind],["Air",d.air+" · "+d.sky],["Water temp",d.water],["Bay tide (Rockport)",d.tideBay],["Pass tide (Port A)",d.tidePass],["Moon",d.moon]];
 const lt=st.day===0?levelTxt():null;if(lt)c.unshift(["Bay water level",lt.txt]);const top=lt?[0,1,3]:[0,2];
 $("conds").innerHTML=c.map(([k,v],i)=>`<div class="cond${top.includes(i)?"":" x"}${lt&&!i?" wide":""}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");
 $("conds").classList.toggle("collapsed",!st.more);const mb=$("moreBtn");mb.setAttribute("aria-expanded",!!st.more);mb.textContent=st.more?"Hide tides, moon & air temps":"Show tides, moon & air temps";mb.onclick=()=>{st.more=!st.more;renderConds(d)};
 $("window").innerHTML=`<b>${d.windowT}</b><p style="margin:4px 0 0">${d.windowW}</p>`;
}
function render(){
 const d=DAYS[st.day];renderTabs();renderChips();renderConds(d);
 const ranked=SPOTS.map(s=>({s,...score(s,d,st.spec),ok:s.acc.some(a=>st.acc.has(a))&&(st.reg==="all"||s.reg===st.reg)})).sort((a,b)=>b.pct-a.pct);
 const shown=ranked.filter(r=>r.ok);
 const rankOf=new Map(shown.map((r,i)=>[r.s.id,i+1]));
 window.LAST={ranked,shown,d};
 if(window.mapRender)mapRender(ranked,rankOf,d);
 $("list").innerHTML=shown.length?`<h2>Top spots for ${SPECIES[st.spec].toLowerCase()} · ${d.name}</h2>`+(regClosed(st.spec,d.iso)?`<div class="closedbar">Flounder season is closed (Nov 1 – Dec 14). Spots are ranked for catch and release only.</div>`:"")+shown.map((r,i)=>{const [L,col]=lvl(r.pct);const open=st.sel?st.sel===r.s.id:i===0;return `<article class="spot ${st.sel===r.s.id?"sel":""}" id="spot-${r.s.id}" tabindex="0" data-id="${r.s.id}"><div class="rank" style="background:${col}">${i+1}</div><div style="min-width:0"><h3>${r.s.n}</h3><div class="meta"><span class="score" style="color:${col}">${L} · ${r.pct}</span>${r.s.acc.map(a=>`<span class="tag">${ACCESS[a]}</span>`).join("")}</div></div>${open?`<div class="detail"><p>${r.s.how}</p>${r.why.length?`<p><span class="k">Today:</span> ${r.why.join(", ")}.</p>`:""}${(x=>x?`<p><span class="k">Depth around here:</span> about ${x} ft at ${hourTxt(mapHour)}.</p>`:"")(depthAround(r.s.lat,r.s.lon))}<p class="reg ${regClosed(st.spec,d.iso)?"closed":""}"><span class="k">Keep:</span> ${regClosed(st.spec,d.iso)?REGS[st.spec].closedTxt:REGS[st.spec].txt+"."} ${REGS[st.spec].tag}</p><p><span class="k">Bait:</span> ${BAIT[st.spec]}</p><p><a class="dirbtn" href="https://www.google.com/maps/dir/?api=1&destination=${r.s.lat},${r.s.lon}" target="_blank" rel="noopener">Directions</a></p></div>`:""}</article>`}).join(""):`<div class="empty">No spots match these access types. Turn on another access type above.</div>`;
 $("list").querySelectorAll(".spot").forEach(a=>{const f=()=>{st.sel=a.dataset.id;render()};a.onclick=f;a.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();f()}}});
 renderTide(d);
 renderRegs(d);
 if(window.renderGuide)renderGuide();
}
function renderRegs(d){const el=$("regs");if(!el)return;el.innerHTML=Object.entries(REGS).map(([k,r])=>`<tr class="${regClosed(k,d.iso)?"closed":""}"><th>${SPECIES[k]}</th><td>${regClosed(k,d.iso)?"<b>Closed</b> · catch &amp; release":r.txt}</td></tr>`).join("")+OTHER_REGS.map(([n,t])=>`<tr><th>${n}</th><td>${t}</td></tr>`).join("")}
function renderTide(d){
 const off=st.day*24,bay=TIDE.bay.slice(off,off+24),pass=TIDE.pass.slice(off,off+24);
 const W=720,H=200,l=34,r=10,t=10,b=24,lo=-0.5,hi=1.5;
 const X=h=>l+(W-l-r)*h/23,Y=v=>t+(H-t-b)*(hi-v)/(hi-lo);
 const line=a=>a.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1)).join("");
 let g=`<rect x="${l}" y="${t}" width="${X(d.sun[0])-l}" height="${H-t-b}" fill="var(--night)"/><rect x="${X(d.sun[1])}" y="${t}" width="${X(23)-X(d.sun[1])}" height="${H-t-b}" fill="var(--night)"/>`;
 g+=`<rect x="${X(d.win[0])}" y="${t}" width="${X(Math.min(23,d.win[1]))-X(d.win[0])}" height="${H-t-b}" fill="var(--band)"/>`;
 if(d.win2)g+=`<rect x="${X(d.win2[0])}" y="${t}" width="${X(d.win2[1])-X(d.win2[0])}" height="${H-t-b}" fill="var(--band)"/>`;
 for(const v of [-0.5,0,0.5,1,1.5])g+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/><text class="axis" x="${l-6}" y="${Y(v)+3}" text-anchor="end">${v}</text>`;
 for(const h of [0,6,12,18,23])g+=`<text class="axis" x="${X(h)}" y="${H-6}" text-anchor="middle">${h===0?"12a":h===12?"12p":h===23?"11p":h<12?h+"a":(h-12)+"p"}</text>`;
 g+=`<path d="${line(pass)}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"/><path d="${line(bay)}" fill="none" stroke="var(--accent)" stroke-width="3"/>`;
 $("tideSvg").innerHTML=g;$("tideTitle").textContent=`Tide · ${d.name} ${d.date}`;
}
