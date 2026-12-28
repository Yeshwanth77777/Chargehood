let net={data:null,tab:'market',busy:false,error:'',insights:null,route:null,hour:18},netRefresh=null,netRender=null,netActive=null;
const ne=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nm=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const nt=t=>new Date(t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
const nb=(label,action,id='')=>`<button class="btn secondary" data-action="net-${action}" data-id="${ne(id)}">${label}</button>`;
async function netCall(path,body){
 const r=await fetch('/api/network/'+path,body===undefined?{credentials:'same-origin',cache:'no-store'}:{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json();if(!r.ok)throw Error(d.error||'Workspace unavailable.');return d;
}
async function netLoad(silent=false){
 try{const d=await netCall('state');const changed=JSON.stringify(d)!==JSON.stringify(net.data);net.data=d;if(!silent)net.error='';if(changed&&netActive?.())netRender?.();}
 catch{if(!silent){net.error='Server workspace is unavailable in this edition. Run the Node server to enable it.';netRender?.();}}
}
export function networkEnter(renderFn,activeFn){
 netRender=renderFn;netActive=activeFn;
 if(!netRefresh){netLoad();netRefresh=setInterval(()=>{if(netActive?.()&&!net.busy&&!document.querySelector('form:focus-within'))netLoad(true);},5000);}
}
export function networkView(){
 const d=net.data,u=d?.user;
 const tabs=[['market','Marketplace'],['route','Charging autopilot'],['insights','Demand & pricing'],['account','Account']];
 let body='';
 if(!d)body='<div class="net-card">Connecting to the server workspace…</div>';
 else if(net.tab==='account'||(!u&&net.tab==='market'))body=netAccount(u);
 else if(net.tab==='market')body=netMarket(d,u);
 else if(net.tab==='route')body=netRoute(u);
 else if(net.tab==='insights')body=netInsights(u);
 return `<section class="network-workspace"><div class="net-hero"><div class="eyebrow">CHARGEHOOD NETWORK · SHOWCASE</div><h1>Power, in motion.</h1><p>Coordinate charging with your neighbourhood network.</p><span class="net-badge">Simulated chargers & payments · live shared workspace</span></div><nav class="net-tabs" aria-label="Network workspace">${tabs.map(([id,label])=>`<button data-action="net-tab" data-id="${id}" class="${net.tab===id?'active':''}" aria-pressed="${net.tab===id}">${label}</button>`).join('')}</nav>${net.error?`<p class="net-error" role="alert">${ne(net.error)}</p>`:''}${net.busy?'<p role="status" class="net-loading">Updating workspace…</p>':''}${body}<div class="net-bottom">${nb('How Chargehood works','help')}</div></section>`;
}
function netAccount(u){
 if(u)return `<div class="net-card"><div class="eyebrow">PERSONALISED DASHBOARD</div><h2>${ne(u.name)}</h2><p>${ne(u.email)} · ${ne(u.role)}</p><div class="net-actions">${nb(u.role==='host'?'Manage host bids':'View my requests','tab','market')}${nb('Sign out','logout')}${nb('Legacy workspace help','help')}</div></div>`;
 return '<div class="net-card">Your sign-in changed. <button class="btn primary" data-action="retry-account">Reload account</button></div>';
}
function netQueue(o){
 if(o.until)return `<div role="alert">Port ready ${nb('Claim · <span data-until="'+o.until+'">'+Math.max(0,Math.ceil((o.until-Date.now())/1000))+'s</span>','claim',o.id)}${nb('Leave','leave',o.id)}</div>`;
 if(o.position)return `<div><small>Queue #${o.position} · ${o.freeAt?'Bay free in ~'+Math.ceil((o.freeAt-Date.now())/60000)+' min unless released early':'Another driver has a hold'}</small>${nb('Leave queue','leave',o.id)}</div>`;
 return o.blocked?nb('Join queue','join',o.id):nb('Confirm','confirm',o.id);
}
function netMarket(d,u){
 const own=d.chargers.filter(c=>c.host_id===u.id);
 const form=u.role==='driver'?`<form class="net-card" id="net-request"><h2>Request a charge</h2><label>Area<input name="area" value="Bengaluru" required maxlength="80"></label><label>Connector${netConnector()}</label><label>Energy (kWh)<input name="kwh" type="number" min="1" max="200" value="12" required></label><label>Start time (IST)<input name="start" type="datetime-local" required></label><button class="btn primary">Publish request</button></form>`:`<form class="net-card" id="net-charger"><h2>Add a host charger</h2><label>Name<input name="name" required></label><label>Area<input name="area" value="Bengaluru" required></label><label>Connector${netConnector()}</label><label>Power (kW)<input name="power" type="number" min="1" max="350" value="60" required></label><label>Rate (₹/kWh)<input name="rate" type="number" min="1" max="100" step=".01" value="19" required></label><label>Latitude<input name="lat" type="number" min="-90" max="90" step="any" value="12.9716" required></label><label>Longitude<input name="lng" type="number" min="-180" max="180" step="any" value="77.5946" required></label><button class="btn primary">Add charger</button></form>`;
 const requests=d.requests.filter(r=>r.status==='open'&&(u.role==='host'||r.driver_id===u.id));
 return `<div class="net-columns"><div>${form}</div><div class="net-card"><h2>${u.role==='host'?'Open requests':'Your requests'}</h2>${requests.length?requests.map(r=>{
 const offers=d.offers.filter(o=>o.request_id===r.id);
 const choices=own.filter(c=>c.area.toLowerCase()===r.area.toLowerCase()&&c.connector===r.connector&&!c.paused);
 return `<article class="net-row"><strong>${ne(r.area)} · ${ne(r.connector)}</strong><small>${r.kwh} kWh · ${nt(r.start)}</small>${offers.map(o=>`<div class="net-offer"><span>${ne(o.host_name)} · ${ne(o.charger_name)}<small>${nm(o.rate)}/kWh · ${nm(o.rate*r.kwh)} total</small></span>${u.role==='driver'?netQueue(o):''}</div>`).join('')}${u.role==='driver'?nb('Cancel request','cancel',r.id):choices.filter(c=>!offers.some(o=>o.charger_id===c.id)).map(c=>`<form class="net-bid" id="net-offer"><input type="hidden" name="requestId" value="${ne(r.id)}"><input type="hidden" name="chargerId" value="${ne(c.id)}"><label>${ne(c.name)} · bid ₹/kWh<input name="rate" type="number" min="1" max="100" step=".01" value="${c.rate}" required></label><button class="btn primary">Send bid</button></form>`).join('')}</article>`;
 }).join(''):'<p>No open requests yet.</p>'}</div></div><div class="net-card"><h2>Booking history</h2><p>Keep Marketplace open for queue updates. If a driver releases your requested time, claim it within two minutes or before the booking starts.</p>${d.bookings.length?d.bookings.map(b=>`<div class="net-row"><strong>${ne(b.charger_name)}</strong><small>${nt(b.start)} · ${b.kwh} kWh · ${nm(b.kwh*b.rate)} · ${ne(b.status)} · simulated transaction</small>${u.role==='driver'&&b.status==='confirmed'&&b.start>Date.now()?nb('Release booking','release',b.id):''}</div>`).join(''):'<p>No confirmed bookings yet.</p>'}</div>`;
}
function netConnector(){return '<select name="connector">'+['ccs2','type2','socket16','type1','chademo'].map(c=>`<option>${c}</option>`).join('')+'</select>';}
function netRoute(u){
 if(!u)return netGate();
 const r=net.route;
 return `<div class="net-columns"><form class="net-card" id="net-route"><h2>Plan a road trip</h2><p>Enter coordinates or use your current location. Preset coordinates cover Bengaluru to Mysuru.</p><label>Start latitude<input name="olat" type="number" step="any" value="12.9716" required></label><label>Start longitude<input name="olng" type="number" step="any" value="77.5946" required></label>${nb('Use my location','locate')}<label>Destination latitude<input name="dlat" type="number" step="any" value="12.305" required></label><label>Destination longitude<input name="dlng" type="number" step="any" value="76.655" required></label><label>Battery capacity (kWh)<input name="capacity" type="number" min="1" max="500" value="40" required></label><label>Current battery (%)<input name="percent" type="number" min="0" max="100" value="60" required></label><label>Consumption (kWh/100 km)<input name="consumption" type="number" min="1" max="100" value="14" required></label><label>Reserve (%)<input name="reserve" type="number" min="0" max="99" value="10" required></label><label>Connector${netConnector()}</label><label>Maximum EV charging power (kW)<input type="number" name="maxPower" min=".1" max="350" step=".1" value="60" required></label><label>Priority<select name="priority"><option value="balanced">Balanced</option><option value="time">Faster trip</option><option value="cost">Lower cost</option></select></label><button class="btn primary">Optimise route</button></form><div class="net-card"><h2>Route itinerary</h2>${!r?'<p>Road distances use OSRM and OpenStreetMap. Charging stops and rates are simulated.</p>':!r.feasible?`<p>${ne(r.reason)}</p>`:`<div class="net-metric">${r.totalKm} km · ${nm(r.totalCost)} estimated</div><p>Arrival battery ${r.arrivalPercent}% · ${r.stops.length} stops · ${r.chargeMinutes} min charging</p><small>Smart partial charging · nominal power, 50 km/h and 5 min overhead per stop. Percent targets rounded up.</small>${r.stops.map((s,i)=>`<div class="net-row"><strong>${i+1}. ${ne(s.name)}</strong><small>${s.legKm} km · ${s.arrivalPercent}% → ${s.targetPercent}% · ${s.minutes} min · ${s.chargeKwh} kWh · ${nm(s.cost)}</small></div>`).join('')}${netRouteMap(r.geometry)}<small>OSRM · © OpenStreetMap contributors · simulated charging network</small>`}</div></div>`;
}
function netRouteMap(g){
 if(!g?.coordinates?.length)return '';
 const p=g.coordinates,x=p.map(c=>c[0]),y=p.map(c=>c[1]),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);
 const points=p.map(([lng,lat])=>`${10+280*(lng-a)/(b-a||1)},${150-140*(lat-c)/(d-c||1)}`).join(' ');
 return `<svg class="net-map" viewBox="0 0 300 160" role="img" aria-label="Road route overview"><polyline points="${points}" fill="none" stroke="#42651a" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
function netGate(){return `<div class="net-card"><p>Sign in to use this workspace.</p>${nb('Account','tab','account')}</div>`;}
function netInsights(u){
 if(!u)return netGate();
 return `<div class="net-card"><h2>Hourly demand forecast</h2><p>Historical hourly averages by charger. Seeded history is simulated. Times are IST.</p><form id="net-insights"><label>Hour (IST)<select name="hour">${Array.from({length:24},(_,h)=>`<option value="${h}" ${h===net.hour?'selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('')}</select></label><button class="btn primary">Refresh forecast</button></form></div><div class="net-insights">${(net.insights?.locations||[]).map(l=>`<article class="net-card"><div class="eyebrow">${ne(l.area)} · ${l.simulated?'SIMULATED HISTORY':'HISTORY'}</div><h2>${ne(l.name)}</h2><div class="net-metric">${l.expected} requests</div><div class="net-bar"><i style="width:${Math.min(100,l.expected*15)}%"></i></div><p>${l.observations} hourly observations · suggested ${nm(l.pricing.recommended)}/kWh</p><small>${ne(l.pricing.reason)} · ${l.pricing.peerCount} peers</small>${u.role==='host'&&net.data.chargers.some(c=>c.id===l.id&&c.host_id===u.id)?`<button class="btn secondary" data-action="net-price" data-id="${ne(l.id)}" data-rate="${l.pricing.recommended}">Apply suggested price</button>`:''}</article>`).join('')}</div>`;
}
async function netPerform(fn){
 if(net.busy)return;
 const snapshots=[...document.querySelectorAll('.network-workspace form')].map(f=>({id:f.id,values:[...f.elements].filter(e=>e.name&&e.type!=='password').map(e=>[e.name,e.value])}));
 const restore=()=>{for(const s of snapshots){const f=document.getElementById(s.id);if(f)for(const [k,v] of s.values)if(f.elements[k])f.elements[k].value=v;}};
 net.busy=true;net.error='';netRender?.();restore();
 try{await fn();}catch(e){net.error=e.message||'Request failed.';}finally{net.busy=false;if(netActive?.()){netRender?.();restore();}}
}
export function networkClick(action,id,btn){
 if(action==='net-tab'){net.tab=id;net.error='';netRender?.();if(id==='insights'&&net.data?.user)netPerform(async()=>{net.insights=await netCall('insights',{hour:net.hour});});return;}
 if(action==='net-help'){location.hash='help';return;}
 if(action==='net-locate'){navigator.geolocation?.getCurrentPosition(p=>{const f=document.querySelector('#net-route');if(f){f.elements.olat.value=p.coords.latitude;f.elements.olng.value=p.coords.longitude;}},()=>{net.error='Location permission unavailable.';netRender?.();});return;}
 const kind=action.slice(4);
 netPerform(async()=>{if(kind==='logout'){await netCall('logout',{});net.data=null;net.route=null;net.insights=null;net.tab='account';await netLoad(true);}
 else if(['confirm','claim','join','leave','release','cancel'].includes(kind)){net.data=await netCall(kind,{[kind==='cancel'?'requestId':kind==='release'?'bookingId':'offerId']:id});}
 else if(kind==='price'){net.data=await netCall('price',{chargerId:id,rate:Number(btn.dataset.rate)});net.insights=await netCall('insights',{hour:net.hour});}});
}
export function networkSubmit(form){
 const f=Object.fromEntries(new FormData(form)),kind=form.id.slice(4);
 for(const k of ['maxPower','kwh','power','rate','lat','lng','olat','olng','dlat','dlng','capacity','percent','consumption','reserve','hour'])if(k in f)f[k]=Number(f[k]);
 if(kind==='request')f.start=Date.parse(f.start+'+05:30');
 netPerform(async()=>{
  if(kind==='route'){net.route=await netCall('route',{origin:{lat:f.olat,lng:f.olng},destination:{lat:f.dlat,lng:f.dlng},capacity:f.capacity,percent:f.percent,consumption:f.consumption,reserve:f.reserve,maxPower:f.maxPower,priority:f.priority,connectors:[f.connector]});}
  else if(kind==='insights'){net.hour=f.hour;net.insights=await netCall('insights',{hour:f.hour});}
  else net.data=await netCall(kind,f);
 });
}
