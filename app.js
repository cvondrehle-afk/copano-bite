
const SPECIES={red:"Redfish",trout:"Speckled trout",flo:"Flounder",drum:"Black drum",shp:"Sheepshead"};
const ACCESS={boat:"Bay boat",air:"Airboat / shallow",wade:"Wade / kayak",pier:"Pier / shore"};
const ALL=["N","NE","E","SE","S","SW","W","NW"];
const BAIT={
 red:"Live or fresh-dead shrimp under a popping cork. A gold spoon or a 4\" paddletail covers water. For bull reds at the jetty or pier, use cut mullet or half a blue crab on the bottom.",
 trout:"Live shrimp under a cork along drop-offs. In cold water, work a 3–4\" soft plastic on a 1/8–1/4 oz jighead slowly near the bottom. A slow-sinking twitchbait also works.",
 flo:"Mud minnow or finger mullet on a Carolina rig, or a white or chartreuse soft plastic dragged slowly along the channel edge. Give it a 2–3 second count before you set the hook.",
 drum:"Fresh dead shrimp or a chunk of blue crab on the bottom with a Carolina or fish-finder rig. Bigger drum prefer crab. Let them take it before setting the hook.",
 shp:"Fiddler crabs, live or fresh shrimp, or small pieces of crab on a small strong hook (#1 to 1/0) tight against pilings and rocks. Use just enough weight to hold bottom and set on the faint tap."};
const SPOTS=[
 {id:"causeway",n:"Copano Causeway & pier",x:486,y:250,lat:28.115,lon:-97.025,acc:["pier","boat"],tags:["channel","structure"],exp:["N","S"],s:{red:30,trout:30,flo:28,drum:36,shp:38},
  how:"Fish the pilings and the deeper cut under the bridge while the water is moving. Black drum and sheepshead hang on the pilings too. Check the pier's status before you go."},
 {id:"copreef",n:"Copano mid-bay oyster reefs",x:300,y:280,lat:28.10,lon:-97.13,acc:["boat"],tags:["reef","mud","open"],exp:ALL,s:{red:34,trout:26,flo:10,drum:36,shp:20},
  how:"Drift across the reef edges with a cork, or anchor upwind and fan-cast. You'll often pick up black drum here. Watch the depth over the shell."},
 {id:"portbay",n:"Port Bay & north Copano shoreline",x:477,y:180,lat:28.15,lon:-97.03,acc:["air","wade"],tags:["mud","shallow","shoreline"],exp:["S","SE","SW"],s:{red:36,trout:20,flo:12,drum:22,shp:8},
  how:"The dark mud warms quickly under afternoon sun, and redfish push up to feed. Look for wakes and mud boils. The north shore is sheltered from a north wind."},
 {id:"goose",n:"Goose Island & St. Charles mouth",x:547,y:220,lat:28.13,lon:-96.99,acc:["pier","wade","boat"],tags:["grass","reef","shoreline"],exp:["S","SE","SW"],s:{red:34,trout:28,flo:14,drum:26,shp:24},
  how:"The state park pier and the grass and shell edges along the shoreline are good. It's sheltered from north winds. Park entry fee applies."},
 {id:"stcharles",n:"St. Charles Bay flats",x:618,y:120,lat:28.18,lon:-96.95,acc:["air"],tags:["mud","shallow"],exp:["S","SE"],s:{red:32,trout:22,flo:10,drum:20,shp:6},
  how:"A remote shallow mud bay with schooling reds. It's airboat or very shallow boat only. Whooping cranes winter here, so keep your distance."},
 {id:"fulton",n:"Fulton Harbor & lighted piers",x:477,y:360,lat:28.06,lon:-97.03,acc:["pier"],tags:["structure","lights"],exp:["E","SE","NE"],s:{red:24,trout:30,flo:16,drum:30,shp:34},
  how:"After dark, trout feed under the dock lights. Use live shrimp freelined or under a small cork. In daytime, fish the harbor mouth on moving water."},
 {id:"rockbeach",n:"Rockport Beach & harbor",x:450,y:420,lat:28.03,lon:-97.045,acc:["pier","wade"],tags:["sand","grass","structure"],exp:["E","SE","NE","S"],s:{red:26,trout:24,flo:20,drum:26,shp:28},
  how:"Easy walk-in access. Wade the grass edges south of the beach, or fish the jetty rocks and harbor channel for drum and flounder."},
 {id:"aransasreef",n:"Mid-Aransas Bay reefs",x:565,y:420,lat:28.03,lon:-96.98,acc:["boat"],tags:["reef","open"],exp:ALL,s:{red:30,trout:30,flo:10,drum:32,shp:22},
  how:"In calm weather, drift the scattered shell reefs. Trout stack on the reef edges in deeper water when it turns cold."},
 {id:"sanjose",n:"San José Island bay-side flats",x:548,y:500,lat:27.99,lon:-96.99,acc:["air","boat"],tags:["grass","sand","shallow"],exp:["W","NW","N"],s:{red:38,trout:28,flo:14,drum:16,shp:8},
  how:"Clear water, sand pockets and grass. It's classic sight-casting for reds on sunny, calm days, and you need a shallow boat or airboat to cross."},
 {id:"redfish",n:"Redfish Bay grass flats",x:336,y:700,lat:27.89,lon:-97.11,acc:["air","wade"],tags:["grass","shallow","potholes"],exp:["N","NW","S"],s:{red:38,trout:30,flo:16,drum:22,shp:12},
  how:"Reds hold in the sand potholes inside the grass. This is a protected seagrass area, so don't run a prop through the grass. Pole, drift or idle in the marked lanes."},
 {id:"lhl",n:"Lighthouse Lakes paddling trail",x:388,y:755,lat:27.865,lon:-97.075,acc:["wade"],tags:["grass","shallow","sheltered"],exp:[],s:{red:36,trout:24,flo:12,drum:18,shp:10},
  how:"A marked kayak trail through sheltered mangrove lakes. It's protected in any wind. Paddle quietly and look for tailing reds."},
 {id:"lydia",n:"Lydia Ann Channel edges",x:441,y:760,lat:27.86,lon:-97.05,acc:["boat"],tags:["channel","dropoff"],exp:[],s:{red:28,trout:34,flo:34,drum:28,shp:20},
  how:"Work the drop-off where the flats fall into the channel. When it turns cold, trout and flounder slide down onto these edges."},
 {id:"jetty",n:"Port Aransas jetties",x:459,y:810,lat:27.835,lon:-97.04,acc:["pier","boat"],tags:["pass","rocks"],exp:["E","SE","NE"],s:{red:34,trout:26,flo:38,drum:34,shp:38},
  how:"Fall flounder run out through the pass after each front. Fish the rocks and the sand along their base. Bull reds and sheepshead are here too. Be careful on wet rocks."},
 {id:"caldwell",n:"Horace Caldwell Pier",x:441,y:842,lat:27.82,lon:-97.05,acc:["pier"],tags:["surf"],exp:["E","SE","NE","S"],s:{red:30,trout:18,flo:12,drum:34,shp:30},
  how:"Lighted Gulf pier with a small fee. Look for bull reds and black drum on cut bait, and whiting on shrimp in the first gut."},
 {id:"roberts",n:"Roberts Point & ferry channel",x:406,y:814,lat:27.833,lon:-97.07,acc:["pier"],tags:["channel"],exp:["N"],s:{red:24,trout:26,flo:32,drum:28,shp:32},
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
 return {pct:Math.max(5,Math.min(99,Math.round(s/48*100))),why};
}
const lvl=p=>p>=80?["Hot","var(--hot)"]:p>=62?["Good","var(--good)"]:p>=45?["Fair","var(--fair)"]:["Slow","var(--slow)"];
const st={day:0,spec:"red",acc:new Set(Object.keys(ACCESS)),sel:null};
try{const v=JSON.parse(localStorage.getItem("cbf")||"null");if(v){st.spec=v.spec||st.spec;if(v.acc&&v.acc.length)st.acc=new Set(v.acc)}}catch(e){}
const save=()=>{try{localStorage.setItem("cbf",JSON.stringify({spec:st.spec,acc:[...st.acc]}))}catch(e){}};
const $=id=>document.getElementById(id);
function renderTabs(){
 $("tabs").innerHTML=DAYS.map((d,i)=>{const best=Math.max(...SPOTS.map(s=>score(s,d,st.spec).pct));return `<button class="tab" role="tab" id="tab-${d.id}" aria-selected="${i===st.day}" data-i="${i}"><b>${d.name}</b><span>${d.date} · ${d.windShort}</span><span>${d.conf} confidence</span><i class="dot" style="background:${lvl(best)[1]}" title="Best spot: ${lvl(best)[0]}"></i></button>`}).join("");
 $("tabs").querySelectorAll(".tab").forEach(b=>b.onclick=()=>{st.day=+b.dataset.i;st.sel=null;render();const t=$("tabs").children[st.day];if(t)t.scrollIntoView({inline:"nearest",block:"nearest"})});
}
function renderChips(){
 $("spRow").innerHTML=Object.entries(SPECIES).map(([k,v])=>`<button class="chip" id="sp-${k}" aria-pressed="${st.spec===k}" data-k="${k}">${v}</button>`).join("");
 $("acRow").innerHTML=Object.entries(ACCESS).map(([k,v])=>`<button class="chip" id="ac-${k}" aria-pressed="${st.acc.has(k)}" data-k="${k}">${v}</button>`).join("");
 $("spRow").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{st.spec=b.dataset.k;st.sel=null;save();render()});
 $("acRow").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{const k=b.dataset.k;st.acc.has(k)?st.acc.delete(k):st.acc.add(k);st.sel=null;save();render()});
}
function renderConds(d){
 const c=[["Wind",d.wind],["Air",d.air+" · "+d.sky],["Water temp",d.water],["Bay tide (Rockport)",d.tideBay],["Pass tide (Port A)",d.tidePass],["Moon",d.moon]];
 $("conds").innerHTML=c.map(([k,v],i)=>`<div class="cond${i===0||i===2?"":" x"}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");
 $("conds").classList.toggle("collapsed",!st.more);const mb=$("moreBtn");mb.setAttribute("aria-expanded",!!st.more);mb.textContent=st.more?"Hide tides, moon & air temps":"Show tides, moon & air temps";mb.onclick=()=>{st.more=!st.more;renderConds(d)};
 $("window").innerHTML=`<b>${d.windowT}</b><p style="margin:4px 0 0">${d.windowW}</p>`;
}
function render(){
 const d=DAYS[st.day];renderTabs();renderChips();renderConds(d);
 const ranked=SPOTS.map(s=>({s,...score(s,d,st.spec),ok:s.acc.some(a=>st.acc.has(a))})).sort((a,b)=>b.pct-a.pct);
 const shown=ranked.filter(r=>r.ok);
 const rankOf=new Map(shown.map((r,i)=>[r.s.id,i+1]));
 $("pins").innerHTML=ranked.slice().reverse().map(r=>{const [,col]=lvl(r.pct);const rk=rankOf.get(r.s.id);return `<g class="pin ${r.ok?"":"dim"} ${st.sel===r.s.id?"sel":""}" data-id="${r.s.id}" transform="translate(${r.s.x},${r.s.y})"><circle r="${rk&&rk<=3?22:18}" fill="${col}"/><text>${rk||""}</text></g>`}).join("");
 $("pins").querySelectorAll(".pin").forEach(g=>g.onclick=()=>{if(g.classList.contains("dim"))return;st.sel=g.dataset.id;render();const el=$("spot-"+st.sel);if(el)el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"})});
 $("list").innerHTML=shown.length?`<h2>Top spots for ${SPECIES[st.spec].toLowerCase()} · ${d.name}</h2>`+shown.map((r,i)=>{const [L,col]=lvl(r.pct);const open=st.sel?st.sel===r.s.id:i===0;return `<article class="spot ${st.sel===r.s.id?"sel":""}" id="spot-${r.s.id}" tabindex="0" data-id="${r.s.id}"><div class="rank" style="background:${col}">${i+1}</div><div style="min-width:0"><h3>${r.s.n}</h3><div class="meta"><span class="score" style="color:${col}">${L} · ${r.pct}</span>${r.s.acc.map(a=>`<span class="tag">${ACCESS[a]}</span>`).join("")}</div></div>${open?`<div class="detail"><p>${r.s.how}</p>${r.why.length?`<p><span class="k">Today:</span> ${r.why.join(", ")}.</p>`:""}<p><span class="k">Bait:</span> ${BAIT[st.spec]}</p><p><a class="dirbtn" href="https://www.google.com/maps/dir/?api=1&destination=${r.s.lat},${r.s.lon}" target="_blank" rel="noopener">Directions</a></p></div>`:""}</article>`}).join(""):`<div class="empty">No spots match these access types. Turn on another access type above.</div>`;
 $("list").querySelectorAll(".spot").forEach(a=>{const f=()=>{st.sel=a.dataset.id;render()};a.onclick=f;a.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();f()}}});
 renderTide(d);
}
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
