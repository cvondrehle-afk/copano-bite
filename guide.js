// ---- Renter guide: today's plan from the house, how-to, and water conditions ----
const USGS="https://waterservices.usgs.gov/nwis/iv/?format=json&parameterCd=00060&period=P7D&sites=08189500,08189700,08189800";
const RIVERS={"08189500":["Mission River at Refugio",60,600],"08189700":["Aransas River near Skidmore",30,300],"08189800":["Chiltipin Creek at Sinton",20,200]};
function renderGuide(){const el=$("today");if(!el||!window.LAST)return;const {shown,d}=window.LAST;
 if(!st.home){el.innerHTML=`<h2>Today from the house</h2><p>Set the house once and this card plans the day: the best spots within a short run, the closest ramp, and the closest pier or shore spot.</p><div class="row"><button class="chip" id="useLoc" type="button">📍 I'm at the house now</button><span class="k">or long-press the map at the house</span></div><p id="guideMsg" class="k" hidden></p>`;$("useLoc").onclick=useMyLocation;return}
 const h=st.home,near=shown.map(r=>({...r,mi:miles(h,[r.s.lat,r.s.lon])}));
 const close=near.filter(r=>r.mi<=10).slice(0,3),pick=close.length?close:near.slice(0,3);
 const ramp=nearestPlaces(h,a=>a.ramp,1)[0],pier=nearestPlaces(h,a=>a.pier||a.fish,1)[0];
 const closed=regClosed(st.spec,d.iso);
 el.innerHTML=`<h2>Today from the house · ${SPECIES[st.spec]}</h2><p class="k">${d.windowT} · Wind ${d.windShort}</p><ol class="plan">${pick.map(r=>{const [Lb,col]=lvl(r.pct);return `<li><button type="button" class="linkish" data-id="${r.s.id}"><b>${r.s.n}</b></button> <span class="score" style="color:${col}">${Lb}</span> · ${r.mi.toFixed(1)} mi ${bearing8(h,[r.s.lat,r.s.lon])}<br><span class="k">${r.s.acc.map(a=>ACCESS[a]).join(", ")} · ${BAIT[st.spec].split(/[.;]/)[0]}</span></li>`}).join("")}</ol>
 ${closed?`<p class="closedbar">${SPECIES[st.spec]} is closed today. Catch and release only.</p>`:""}
 <ul class="kv">${ramp?`<li><span class="k">Closest ramp:</span> ${ramp.n}, ${ramp.mi.toFixed(1)} mi · <a href="https://www.google.com/maps/dir/?api=1&destination=${ramp.lat},${ramp.lon}" target="_blank" rel="noopener">Directions</a></li>`:""}${pier?`<li><span class="k">Closest pier or shore access:</span> ${pier.n}, ${pier.mi.toFixed(1)} mi · <a href="https://www.google.com/maps/dir/?api=1&destination=${pier.lat},${pier.lon}" target="_blank" rel="noopener">Directions</a></li>`:""}<li><a href="https://www.google.com/maps/search/live+bait+shrimp/@${h[0]},${h[1]},12z" target="_blank" rel="noopener">Bait shops near the house</a> (call ahead for live shrimp)</li></ul>
 <p class="k">Home is set. Drag the 🏠 pin on the map to adjust, or <button type="button" class="linkish" id="clrHome">clear it</button>.</p><div class="row"><button type="button" class="chip" id="shareHome">🔗 Share house link</button></div><p class="k" id="homeMsg" role="status">Renters who open the link get this pin already set. The link shows the house location, so send it only to guests.</p>`;
 el.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{st.sel=b.dataset.id;render();const s=$("spot-"+b.dataset.id);s&&s.scrollIntoView({block:"center",behavior:"smooth"})});
 $("shareHome").onclick=shareHome;
 $("clrHome").onclick=()=>{st.home=null;save();drawHome();render()};
}
async function loadWater(){const el=$("water");if(!el)return;
 const [fl,al]=await Promise.allSettled([j(USGS,12000,1),j(ALERT_URL,10000,1)]);let html="";
 if(al.status==="fulfilled"){const fs=(al.value.features||[]).map(f=>f.properties).filter(p=>/Marine|Small Craft|Gale|Storm|Fog|Rip|Hazardous|Coastal/i.test(p.event));
  html+=fs.length?fs.map(p=>`<div class="closedbar">${p.event}: ${(p.headline||"").replace(/ by NWS.*$/,"")}</div>`).join(""):`<p><span class="k">Bay advisories:</span> none active right now (NWS).</p>`}
 if(fl.status==="fulfilled"){const rows=[];let hi=0,elev=0;
  for(const ts of fl.value.value.timeSeries||[]){const id=ts.sourceInfo.siteCode[0].value,R=RIVERS[id];if(!R)continue;const v=ts.values[0].value.map(x=>+x.value).filter(x=>x>=0);if(!v.length)continue;
   const now=v[v.length-1],mx=Math.max(...v),lvlTxt=mx>=R[2]?"high":mx>=R[1]?"up":"low";if(lvlTxt==="high")hi++;if(lvlTxt==="up")elev++;
   rows.push(`<tr><th>${R[0]}</th><td>${now<10?now.toFixed(1):Math.round(now)} cfs now · 7-day peak ${mx<10?mx.toFixed(1):Math.round(mx)}</td></tr>`)}
  const say=hi?"Rivers are running high. Expect muddy, fresher water in upper Copano and Mission Bay. Fish the edges where muddy meets clear water, and look to Aransas Bay for trout.":elev?"Rivers rose this week from rain. The upper end of Copano may be stained for a few days, so start mid-bay and work toward clearer water.":"River inflow is low, so Copano is salty and fairly clear. Fish are spread across the bay and on the reefs, and sight-casting works on calm days.";
  html+=`<p>${say}</p><table class="regt"><tbody>${rows.join("")}</tbody></table><p class="k">River flow from USGS gauges is the best free stand-in for Copano salinity and clarity. Wind still matters more for clarity on any given day: over 15 mph churns the shallow flats.</p>`}
 else html+=`<p class="k">River gauges didn't answer. Try again later.</p>`;
 el.innerHTML=html;
}
