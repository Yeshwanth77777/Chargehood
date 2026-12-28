import {accountRequest,WorkspaceSync} from './accounts.mjs';
import {networkEnter,networkView,networkClick,networkSubmit} from './network.mjs';
import {repeatDates,deadlineOptions,progressQueue,stationScore,greenStats,partialPlan,localProfile,profileActivity,targetEnergy,chargeTime,openSlots,slotSizes,money,istDate,slotStart,validateBooking,bill,stepSession,tripEstimate,freshWallet,topUpWallet,settlePayment,resolveStationCode} from './domain.mjs';
import {BENGALURU,BENGALURU_STATIONS,STATION_REVIEW_DATE,haversine,availabilityState,directionsUrl,googleMapUrl,publicStationMatches} from './live-data.mjs';

const paths={bolt:'<path d="m13 2-8 12h6l-1 8 9-13h-7l1-7Z"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18m-14 5 3 2 6-4"/>',heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4M12 17h.01"/>',arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',car:'<path d="m4 10 2-5h12l2 5M3 10h18v8H3zM5 18v2m14-2v2M6 14h2m8 0h2"/>',scooter:'<circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M5 18h8l5-14h-4m2 9H7l-2 5m2-5V9H4"/>',plug:'<path d="M9 3v5m6-5v5M6 8h12v4a6 6 0 0 1-12 0V8Zm6 10v4"/>',charger:'<rect x="4" y="2" width="11" height="20" rx="2"/><path d="M7 6h5v5H7zM15 8h2l3 3v7a2 2 0 0 0 4 0M15 21H2"/><path d="m19 3 3 3v5h-3V6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',shield:'<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/>',leaf:'<path d="M20 3C9 2 3 7 5 15c7 7 17-1 15-12ZM3 21l12-12"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m5 12 4 4L19 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 7V4l14-2v3m4 6h-7v5h7m-4-2h.01"/>',map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h.01M3 12h.01M3 18h.01"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',receipt:'<path d="M5 3h14v19l-3-2-4 2-4-2-3 2V3Zm3 4h8M8 11h8M8 15h5"/>',chevron:'<path d="m9 5 7 7-7 7"/>'};
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[n]||paths.bolt}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seeds=[
{id:'c1',name:'The Courtyard charger',area:'R.S. Puram',address:'Sample home driveway, R.S. Puram',kind:'home',connector:'type2',power:7.4,rate:12,distance:0.8,host:'Arjun',open:7,close:22,x:34,y:32,paused:false,own:false,access:'Driveway parking. Request entry through the host before arrival.',color:''},
{id:'c2',name:'Greenview Apartments',area:'Saibaba Colony',address:'Sample apartment parking, Saibaba Colony',kind:'apartment',connector:'type2',power:11,rate:15,distance:1.6,host:'Greenview community',open:8,close:21,x:65,y:20,paused:false,own:false,access:'Visitor bay B2. A confirmed booking is needed for gate access.',color:'blue'},
{id:'c3',name:'A little charge at Meera’s',area:'R.S. Puram',address:'Sample porch, R.S. Puram',kind:'home',connector:'socket16',power:2.5,rate:9,distance:1.2,host:'Meera',open:8,close:20,x:24,y:64,paused:false,own:false,access:'Covered porch. Bring a manufacturer-approved portable charger.',color:'sand'},
{id:'c4',name:'Parkside community bay',area:'Race Course',address:'Sample residential bay, Race Course',kind:'apartment',connector:'type2',power:7.4,rate:13,distance:3.4,host:'Parkside community',open:6,close:23,x:76,y:66,paused:true,own:false,access:'Apartment visitor parking. Host has paused this demo listing.',color:'blue'},
{id:'c5',name:'Sundar’s scooter spot',area:'Gandhipuram',address:'Sample home parking, Gandhipuram',kind:'home',connector:'socket16',power:2,rate:8,distance:2.5,host:'Sundar',open:7,close:22,x:78,y:42,paused:false,own:false,access:'Ground-floor two-wheeler parking. Bring your approved charger.',color:'sand'},
{id:'c6',name:'My neighbourhood charger',area:'R.S. Puram',address:'Sample host driveway, R.S. Puram',kind:'home',connector:'type2',power:7.4,rate:11,distance:1.1,host:'You',open:7,close:22,x:49,y:45,paused:false,own:true,access:'Demo driveway with a dedicated visitor parking space.',color:''}
];
const PUBLIC_SEEDS=[
{id:'p1',name:'Chargehood Central Hub',area:'Gandhipuram',address:'Fictional public hub',kind:'public',connector:'ccs2',power:60,rate:19,distance:2.1,host:'Chargehood demo network',open:0,close:24,x:60,y:35,paused:false,own:false,ports:4,access:'Demo public forecourt. Accessible parking and café shown for presentation only.',color:'cyan',amenities:['24/7','Café','Restroom'],fast:true},
{id:'p2',name:'Voltway Highway Plaza',area:'Avinashi Road',address:'Fictional highway station',kind:'public',connector:'ccs2',power:120,rate:22,distance:5.8,host:'Voltway sample network',open:0,close:24,x:86,y:54,paused:false,own:false,ports:2,access:'Fictional highway charging bays. Sample station, not a real destination.',color:'cyan',amenities:['24/7','Food','Restroom'],fast:true},
{id:'p3',name:'City Square AC Point',area:'Town Hall',address:'Fictional municipal car park',kind:'public',connector:'type2',power:22,rate:14,distance:2.8,host:'City Square sample network',open:6,close:23,x:45,y:70,paused:false,own:false,ports:3,access:'Demo multi-storey car park, ground floor. No real parking reservation.',color:'blue',amenities:['Covered','Shopping'],fast:false},
{id:'p4',name:'Two-Wheel Energy Stop',area:'Peelamedu',address:'Fictional two-wheeler hub',kind:'public',connector:'socket16',power:3,rate:10,distance:4.2,host:'Energy Stop sample network',open:6,close:23,x:69,y:79,paused:false,own:false,ports:4,access:'Demo two-wheeler bays. Bring a manufacturer-approved portable charger.',color:'sand',amenities:['Covered','Waiting area'],fast:false}
];
const CONNECTORS={type2:'Type 2 AC',ccs2:'CCS2 · DC',socket16:'16A socket'};
Object.assign(paths,{
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
 edit:'<path d="M14 5l5 5M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z"/>'
});
const VIEWS=['impact','profile','explore','bookings','saved','host','wallet','garage','planner','help','network'];
function initializeState(s){
 for(const c of PUBLIC_SEEDS)if(!s.chargers.some(existing=>existing.id===c.id))s.chargers.push(structuredClone(c));
 s.wallet=s.wallet||freshWallet();
 s.vehicle=s.vehicle||{name:'My electric car',type:'car',capacity:40,percent:35,consumption:14,maxAC:7.4,maxDC:60,connectors:['type2','ccs2']};
 s.plan=s.plan||{distance:120,reserve:15};
 s.reports=Array.isArray(s.reports)?s.reports:[];
 s.parked=Array.isArray(s.parked)?s.parked.filter(v=>v&&typeof v.name==='string'&&Array.isArray(v.connectors)&&[v.percent,v.consumption,v.capacity,v.maxAC,v.maxDC].every(Number.isFinite)):[];
 s.vehicle.uid=s.vehicle.uid||'first-ev';
 s.queue=Array.isArray(s.queue)?s.queue:[];
 s.impact=s.impact||{mileage:15,petrol:100,tailpipe:2.3,grid:.7};
 s.profile=localProfile(s.profile);
 if(s.version!==2){for(const b of s.bookings)if(b.status==='completed'&&!b.payment)b.payment={status:'paid',method:'legacy',amountPaise:Math.round(bill(b.energy,b.rate).total*100),id:'legacy-'+b.id,paidAt:b.end};}
 s.version=2;return s;
}
// Only the isolated practice build sets this flag.
const tourPractice=false;
const connected=!tourPractice&&['https:','http:'].includes(location.protocol);
const browserStore=tourPractice?{getItem:()=>null,setItem:()=>{}}:{
 getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)
};
const siteAddress='https://chargehood-yeshz.yeshzmac11.chatgpt.site/';
let sync=null,identity=null,provider='',accountReady=!connected,theme='light',welcome=null;
const STORAGE='chargehood-demo-v1';
let state={chargers:structuredClone(seeds),bookings:[],saved:[]};
let storageWarning=false;
if(!connected)try{const saved=JSON.parse(browserStore.getItem(STORAGE)||'null');if(saved&&Array.isArray(saved.chargers)&&Array.isArray(saved.bookings)&&Array.isArray(saved.saved)&&saved.chargers.every(c=>typeof c.id==='string'&&Number.isFinite(c.rate)&&Number.isFinite(c.power)))state=saved;}catch{storageWarning=true;}
state=initializeState(state);
let view=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'explore';
let filters={search:'',vehicle:'all',kind:'all',available:true,sort:'distance',layout:'map',fast:false,compatible:false,maxPrice:100};
let selected='p1', currentBooking=null, currentSession=null, toastTimer, cameraStream=null,scanTimer=null,paymentMethod='wallet';
let discoveryMode=state.profile.mode,realStations=structuredClone(BENGALURU_STATIONS),realSelected=null,userPosition=null,liveBusy=false,liveConfigured=false,liveMessage='Operator-listed locations. Live availability is not connected.',liveFetchedAt=null;
let comparisonIds=[], mapMode='atlas', bookingGoal=null;
let routesConfigured=false,assistantRequest=0,routeRequest=0,voiceRecognition=null,activeRoute=null;
let realFilters={search:'',connector:'all',fast:false,compatible:state.profile.compatible,available:false,network:'all'};
filters.compatible=state.profile.compatible;
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),modalContent=document.querySelector('#modal-content');
function persist(){if(connected){sync?.save(state);return;}try{browserStore.setItem(STORAGE,JSON.stringify(state));}catch{storageWarning=true;toast('Browser storage is unavailable. Changes last only for this visit.');}}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500);}
function navItem(id,label,glyph){return `<button class="nav-item ${view===id?'active':''}" data-action="nav" data-view="${id}" ${view===id?'aria-current="page"':''} title="${label}">${icon(glyph)}<span>${label}</span>${id==='bookings'&&state.bookings.filter(b=>['reserved','charging'].includes(b.status)).length?`<b class="nav-count">${state.bookings.filter(b=>['reserved','charging'].includes(b.status)).length}</b>`:''}</button>`;}
function brand(){return `<div class="brand" aria-label="Chargehood"><span class="brand-mark"><img src="./assets/chargehood-logo.png" alt="" width="42" height="42"></span><span class="brand-text"><span class="electric-wordmark" aria-hidden="true"><span class="electric-charge">charge</span><span class="electric-hood">hood</span><svg class="electric-spark" viewBox="0 0 16 24"><path d="M9 0 0 14h6L4 24l12-15H9Z"/></svg><span class="electric-trace"></span></span></span></div>`;}

function tourButton(style='tour-link'){
 if(tourPractice)return '';
 const play='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.6 15.4 12 10 15.4Z" fill="currentColor"/></svg>';
 return `<button type="button" class="${style}" data-action="open-tour" aria-haspopup="dialog" aria-label="Guided tour" title="Guided tour">${play}<span>Guided tour</span></button>`;
}

async function tourDocument(){
 return (await import('./tour.mjs')).default;
}

async function openGuidedTour(){
 if(tourPractice||document.querySelector('#guided-tour'))return;
 const dialog=document.createElement('dialog');
 dialog.id='guided-tour';
 dialog.setAttribute('aria-label','Chargehood v5 guided tour');
 const frame=document.createElement('iframe');
 frame.title='Interactive tour of Chargehood v5';
 // Script execution is required for the demo. Give it a separate, opaque origin.
 frame.setAttribute('sandbox','allow-scripts allow-forms');
 frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'");
 const stop=()=>dialog.close();
 const receive=event=>{
  if(event.source===frame.contentWindow&&event.data?.type==='chargehood-exit-tour')stop();
 };
 const cleanup=()=>{
  window.removeEventListener('message',receive);
  dialog.remove();
 };
 dialog.addEventListener('close',cleanup,{once:true});
 window.addEventListener('message',receive);
 dialog.innerHTML='<div class="tour-loading" role="status">Loading guided tour… <button class="btn secondary" type="button">Exit tour</button></div>';
 dialog.querySelector('button').onclick=stop;
 document.body.append(dialog);
 dialog.showModal();
 try{
  const source=await tourDocument();
  if(!dialog.open)return;
  frame.srcdoc=source;
  dialog.replaceChildren(frame);
  frame.focus();
 }catch{
  if(dialog.open){stop();toast('The guided tour could not load. Check the app files and try again.');}
 }
}
function render(){
if(!accountReady)return;
if(view==='network'&&provider!=='node')view='profile';
if(view==='network')networkEnter(render,()=>view==='network');
const names={impact:'Green impact',profile:'Your profile',network:'Charging network',explore:'Find a charger',bookings:'My bookings',saved:'Saved places',host:'Host dashboard',help:'How it works',wallet:'Wallet & payments',garage:'My garage',planner:'Trip planner'};
app.innerHTML=`<aside class="sidebar">${brand()}<div class="workspace">YOUR CHARGING NETWORK</div><nav class="nav-list" aria-label="Main navigation">${navItem('explore','Find a charger','compass')}${provider!=='node'?'':navItem('network','Charging network','bolt')}${navItem('bookings','My bookings','calendar')}${navItem('saved','Saved places','heart')}${navItem('wallet','Wallet & payments','wallet')}${navItem('impact','Green impact','leaf')}${navItem('planner','Trip planner','map')}${navItem('garage','My garage','car')}${navItem('host','Host dashboard','home')}</nav><div class="sidebar-bottom"><div class="host-promo">${icon('leaf')}<h3>Turn idle into energy.</h3><p>Host your charger. Power your neighbourhood.</p><button class="small-link" data-action="add-host">Become a host ${icon('arrow')}</button></div>${navItem('help','How it works','help')}${navItem('profile','Your profile','user')}</div></aside><main class="main"><header class="topbar"><div class="mobile-brand">${brand()}</div><div class="breadcrumb">Your workspace ${icon('chevron')} <b>${names[view]}</b></div><div class="topbar-right">${tourButton()}${themeButton()}${identity?syncBadge():offlineLogin()}<button class="btn secondary assistant-launch" title="Ask Chargehood" data-action="assistant" aria-label="Ask Chargehood">${icon('bolt')} <span>Ask Chargehood</span></button><button class="top-wallet" aria-label="Demo wallet" data-action="nav" data-view="wallet">${icon('wallet')}${money(state.wallet.balancePaise/100)}<small>demo</small></button><button class="profile-launch" aria-label="Your profile" title="Your profile" data-action="nav" data-view="profile" ${view==='profile'?'aria-current="page"':''}>${profileAvatar(state.profile)}</button></div></header><div class="content"><div id="v5-alert" role="status">${queueAlert()}</div><div id="view-content">${view==='impact'?impactView():view==='profile'?profileView():view==='network'?networkView():view==='explore'||view==='saved'?exploreView():view==='bookings'?bookingsView():view==='host'?hostView():view==='wallet'?walletView():view==='garage'?garageView():view==='planner'?plannerView():helpView()}</div><footer class="page-footer"><span>Made for a more connected neighbourhood. © ${new Date().getFullYear()} Chargehood</span><button data-action="demo-info">Real public directory · community & payment demos</button></footer></div></main><nav class="mobile-nav" aria-label="Mobile navigation">${[['explore','Explore','compass'],['bookings','Sessions','bolt'],['wallet','Wallet','wallet'],['planner','Plan','map'],['help','More','list']].map(([id,label,glyph])=>`<button data-action="nav" data-view="${id}" class="${id===view?'active':''}" ${id===view?'aria-current="page"':''}>${icon(glyph)}${label}</button>`).join('')}</nav>`;
if(storageWarning)document.querySelector('.content').insertAdjacentHTML('afterbegin','<div class="notice">Browser storage is unavailable. Your demo data may not survive a refresh.</div>');
}
function heading(eyebrow,title,subtitle,button=''){return `<div class="heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div>${button}</div>`;}
function filtered(){let list=state.chargers.filter(c=>(view!=='saved'||state.saved.includes(c.id))&&(!filters.available||!c.paused)&&(filters.vehicle==='all'||c.connector===filters.vehicle)&&(filters.kind==='all'||c.kind===filters.kind)&&(!filters.fast||c.connector==='ccs2')&&(!filters.compatible||state.vehicle.connectors.includes(c.connector))&&c.rate<=filters.maxPrice&&`${c.name} ${c.area} ${c.host}`.toLowerCase().includes(filters.search.toLowerCase().trim()));return list.sort((a,b)=>filters.sort==='reliability'?rank5(a,b):filters.sort==='price'?a.rate-b.rate:filters.sort==='power'?b.power-a.power:(a.distance??999)-(b.distance??999));}
function demoExploreView(){const saved=view==='saved';return `${heading(saved?'YOUR FAVOURITE SPOTS':'PLUG IN. POWER UP. GO FURTHER.',saved?'Good places, kept close.':'Find your next charge.',saved?'Your saved chargers, ready when you need them.':'Explore fictional public stations and neighbourhood chargers in Coimbatore.',`<button class="btn secondary" data-action="add-host">${icon('plus')} List your charger</button>`)}${saved?'':quickActions()}<div class="toolbar"><label class="search">${icon('search')}<input id="search-input" type="search" value="${esc(filters.search)}" placeholder="Search a neighbourhood or charger…" aria-label="Search chargers"></label><select id="vehicle-filter" class="input-select" aria-label="Connector compatibility"><option value="all" ${filters.vehicle==='all'?'selected':''}>All connectors</option><option value="ccs2" ${filters.vehicle==='ccs2'?'selected':''}>CCS2 · DC fast</option><option value="type2" ${filters.vehicle==='type2'?'selected':''}>Car · Type 2 AC</option><option value="socket16" ${filters.vehicle==='socket16'?'selected':''}>Scooter · 16A socket</option></select><div class="view-switch" aria-label="Results layout"><button data-action="layout" data-layout="map" aria-label="Map and list" aria-pressed="${filters.layout==='map'}" class="${filters.layout==='map'?'active':''}">${icon('map')}</button><button data-action="layout" data-layout="list" aria-label="List only" aria-pressed="${filters.layout==='list'}" class="${filters.layout==='list'?'active':''}">${icon('list')}</button></div></div><div class="filter-row"><div class="chips">${[['all','All places','compass'],['home','Homes','home'],['apartment','Apartments','charger'],['public','Public stations','bolt']].map(([id,label,glyph])=>`<button class="chip ${filters.kind===id?'active':''}" aria-pressed="${filters.kind===id}" data-action="kind" data-kind="${id}">${icon(glyph)} ${label}</button>`).join('')}</div><label class="switch-label"><input type="checkbox" id="available-filter" ${filters.available?'checked':''}> Accepting bookings</label></div><div class="advanced-filters"><label class="switch-label"><input type="checkbox" id="fast-filter" ${filters.fast?'checked':''}> DC fast only</label><label class="switch-label"><input type="checkbox" id="compatible-filter" ${filters.compatible?'checked':''}> Matches my EV</label><label class="price-filter">Max price <select id="price-filter" aria-label="Maximum price per kWh">${[100,10,15,20,25].map(v=>`<option value="${v}" ${filters.maxPrice===v?'selected':''}>${v===100?'Any price':'₹'+v+'/kWh'}</option>`).join('')}</select></label><span class="filter-hint">${esc(state.vehicle.name)}</span></div><div id="results">${resultsView()}</div><div class="trust-row"><span>${icon('shield')} Know your host</span><span>${icon('receipt')} Clear, usage-based pricing</span><span>${icon('leaf')} Share a little energy</span></div>`;}
function resultsView(){const list=filtered();if(!list.some(c=>c.id===selected))selected=list[0]?.id;return `<div class="${filters.layout==='list'?'list-mode':''}"><div class="explore-grid"><section aria-label="Charger results"><div class="section-top"><h2>${list.length} ${view==='saved'?'saved':'sample'} charger${list.length===1?'':'s'}</h2><select id="sort-filter" class="sort-select" aria-label="Sort chargers"><option value="distance" ${filters.sort==='distance'?'selected':''}>Nearest first ↓</option><option value="price" ${filters.sort==='price'?'selected':''}>Lowest price ↓</option><option value="power" ${filters.sort==='power'?'selected':''}>Highest power ↓</option><option value="reliability" ${filters.sort==='reliability'?'selected':''}>Most reliable ↓</option></select></div><div class="card-list">${list.length?list.map(chargerCard).join(''):empty(view==='saved'?'No saved chargers here yet.':'No chargers match these filters.',view==='saved'?'Tap the heart on a charger to keep it here.':'Try another connector, neighbourhood or availability filter.',`<button class="btn primary" data-action="reset-filters">${view==='saved'?'Explore chargers':'Clear filters'}</button>`)}</div>${filters.vehicle!=='all'?'<p class="compat-note">Confirm your vehicle’s connector and manufacturer-approved charging equipment before booking.</p>':''}</section><section class="map-column" aria-label="Illustrative neighbourhood map"><div class="section-top"><h2>Around your neighbourhood</h2><small>Coimbatore · demo area</small></div>${demoMapView(list)}<p class="map-footer">${icon('info')}Illustrative map and sample distances. These are fictional listings, not real charging locations.</p></section></div></div>`;}
function chargerCard(c){return `<article class="charger-card ${selected===c.id?'selected':''}" id="card-${c.id}"><div class="card-top"><div class="charger-thumb ${c.color}">${icon(c.connector==='socket16'?'scooter':c.kind==='apartment'?'charger':'home')}</div><div class="card-title"><button data-action="select" data-id="${c.id}"><h3>${esc(c.name)}</h3></button><p>${icon('pin')}${esc(c.area)}${c.distance!=null?` · ${c.distance} km`:''}</p></div><button class="save-btn ${state.saved.includes(c.id)?'saved':''}" data-action="save" data-id="${c.id}" aria-label="${state.saved.includes(c.id)?'Unsave':'Save'} ${esc(c.name)}" aria-pressed="${state.saved.includes(c.id)}">${icon('heart')}</button></div><div class="card-meta"><span>${icon('plug')}${CONNECTORS[c.connector]||'Unknown connector'}</span><span>${icon('bolt')}${c.power} kW</span>${c.kind==='public'?`<span class="public-badge">PUBLIC · ${c.ports} PORTS</span>`:''}<span class="status-tag ${c.paused?'unavailable':''}"><i class="dot ${c.paused?'amber':''}"></i>${c.paused?'Paused':'Bookable · demo'}</span></div>${reportLink(c)}<div class="card-bottom"><div class="price">₹${c.rate}<span> / kWh</span><small class="price-note">${c.kind==='public'?'Public station sample':'Community charger'} · + 8% fee</small></div><button class="btn ${c.id===selected?'primary':'soft'}" data-action="book" data-id="${c.id}" ${c.paused?'disabled':''}>${c.paused?'Unavailable':'View & book'} ${icon('arrow')}</button></div></article>`;}
function demoMapView(list){const chosen=list.find(c=>c.id===selected);return `<div class="map-shell"><div class="map-illustration" aria-hidden="true"><svg viewBox="0 0 540 510" preserveAspectRatio="xMidYMid slice"><defs><pattern id="blocks" width="75" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)"><rect width="75" height="70" fill="#101c23"/><rect x="5" y="5" width="61" height="57" rx="5" fill="#15262d"/><path d="M0 0h75M0 0v70" fill="none" stroke="#1d323b" stroke-width="8"/></pattern></defs><rect width="540" height="510" fill="url(#blocks)"/><path d="m75 0 122 510M0 151l540-47M0 352l540-61M377 0l-31 510" fill="none" stroke="#172a33" stroke-width="21"/><path d="m75 0 122 510M0 151l540-47M0 352l540-61M377 0l-31 510" fill="none" stroke="#2a4149" stroke-width="16"/><path d="M0 205Q210 210 340 321T540 388" fill="none" stroke="#263f3b" stroke-width="24"/><path d="M0 205Q210 210 340 321T540 388" fill="none" stroke="#47634d" stroke-width="17"/><path d="m231 112 76-16 20 76-80 15Z" fill="#193d2c"/><path d="m73 379 66-19 23 72-71 20Z" fill="#193d2c"/><path d="m398 200 57-5 10 52-63 13Z" fill="#1c3e32"/><path d="M497 0q-65 122-2 243t-12 267" fill="none" stroke="#174153" stroke-width="17"/><text class="map-label" x="64" y="74">R.S. PURAM</text><text class="map-label" x="298" y="52">SAIBABA COLONY</text><text class="map-label" x="359" y="223">GANDHIPURAM</text><text class="map-label" x="353" y="354">RACE COURSE</text><text class="map-label" x="158" y="414">TOWN HALL</text><text class="map-road-label" transform="translate(200 132) rotate(-5)">METTUPALAYAM ROAD</text><text class="map-road-label" transform="translate(225 272) rotate(26)">AVINASHI ROAD</text><text x="258" y="149" fill="#4d7e5e" font-size="9">PARK</text><g fill="#28553e"><circle cx="250" cy="128" r="7"/><circle cx="290" cy="157" r="8"/><circle cx="103" cy="402" r="8"/></g></svg></div><div class="map-header"><span class="dot"></span> DEMO CHARGING GRID</div><div class="you-marker" title="Demo search centre"></div>${list.map(c=>`<button class="map-marker ${selected===c.id?'selected':''} ${c.paused?'unavailable':''}" style="left:${c.x}%;top:${c.y}%" data-action="select" data-id="${c.id}" aria-label="Select ${esc(c.name)}, ${c.rate} rupees per kilowatt-hour" aria-pressed="${selected===c.id}">${icon('bolt')}₹${c.rate}</button>`).join('')}${chosen?`<div class="map-selected"><div class="charger-thumb">${icon(chosen.kind==='home'?'home':'charger')}</div><div><h3>${esc(chosen.name)}</h3><p>${esc(chosen.area)} · ${chosen.power} kW · ${chosen.open}:00–${chosen.close}:00</p></div><button class="btn primary" data-action="book" data-id="${chosen.id}" ${chosen.paused?'disabled':''}>Book ${icon('arrow')}</button></div>`:''}<span class="map-key">Illustrative neighbourhood · not for navigation</span></div>`;}
function empty(title,text,action=''){return `<div class="empty">${icon(view==='saved'?'heart':'plug')}<h3>${title}</h3><p>${text}</p>${action}</div>`;}
function formatSlot(b){return new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(b.start));}
function bookingsView(){return `${heading('YOUR CHARGING JOURNEY','A spot saved. A journey ahead.','Manage your reservations and try a simulated charging session and pay its demo bill.')}<div class="notice">${icon('info')}<div>Demo sessions use simulated energy and payments. Start any reservation now, advance the session, then try wallet or UPI checkout. No charger is controlled.</div></div>${queueView()}${state.bookings.length?[...state.bookings].reverse().map(b=>bookingCard(b)).join(''):empty('Your first charge starts here.','Book a neighbourhood charger to see your reservation here.',`<button class="btn primary" data-action="nav" data-view="explore">Find a charger ${icon('arrow')}</button>`)}`;}
function bookingCard(b,hostMode=false){const c=state.chargers.find(c=>c.id===b.chargerId);return `<article class="booking-card"><div class="booking-info"><span class="status-pill ${b.status}">${b.status==='completed'?(b.payment?.status==='paid'?'Demo paid':'Payment pending'):b.status}</span><h3>${esc(b.chargerName||c?.name||'Charger')}</h3><p>${b.vehicleName?esc(b.vehicleName)+' · ':''}${b.series?'Weekly · ':''}${formatSlot(b)} IST · ${b.duration*60} min${b.goalKwh?' · '+b.goalKwh+' kWh target':''}<br>${b.status==='completed'?`${b.energy.toFixed(2)} kWh · ${money(bill(b.energy,b.rate).total)} simulated total`:`${esc(b.area||c?.area)} · ₹${b.rate}/kWh + 8% fee`}</p>${accessStatusView(b,c,hostMode)}${!hostMode&&b.series&&b.status==='reserved'?action5('Cancel series','end-series',b.series):''}${!hostMode&&canReviewDemoAccess(b,c)?'<button class="btn secondary" data-action="review-demo-access" data-id="'+esc(b.id)+'">Review as host</button>':''}</div><div class="booking-actions">${b.status==='reserved'?`
${!hostMode&&b.accessStatus!=='pending'?'<button class="btn secondary" data-action="calendar" data-id="'+esc(b.id)+'">Calendar ↓</button>':''}<button class="btn secondary" data-action="cancel-booking"  data-id="${b.id}">Cancel</button><button class="btn primary" data-action="start-session" data-id="${b.id}" ${["pending","declined"].includes(b.accessStatus)?"disabled":""}>${icon('bolt')} Try demo session</button>`:b.status==='charging'?`<button class="btn primary" data-action="session" data-id="${b.id}">Continue demo ${icon('arrow')}</button>`:b.status==='completed'?`<button class="btn secondary" data-action="${b.payment?.status==='paid'?'receipt':'checkout'}" data-id="${b.id}">${icon('receipt')} ${b.payment?.status==='paid'?'View receipt':'Pay demo bill'}</button>`:''}</div></article>`;}
function hostView(){const owned=state.chargers.filter(c=>c.own);const completed=state.bookings.filter(b=>b.status==='completed'&&owned.some(c=>c.id===b.chargerId));const earned=completed.filter(b=>b.payment?.status==='paid').reduce((sum,b)=>sum+bill(b.energy,b.rate).energyCost,0);return `${heading('MAKE ROOM FOR GOOD ENERGY','Your charger. Their next chapter.','Manage your listings and see how shared charging could earn.',`<button class="btn primary host-add" data-action="add-host">${icon('plus')} Add a charger</button>`)}<div class="stats-grid"><div class="stat-card">${icon('wallet')}<span>Simulated host receipts</span><strong>${money(earned)}</strong><small>Before electricity and other costs</small></div><div class="stat-card">${icon('bolt')}<span>Energy shared</span><strong>${completed.reduce((n,b)=>n+b.energy,0).toFixed(1)} <span style="display:inline;font-size:13px">kWh</span></strong><small>From completed demo sessions</small></div><div class="stat-card">${icon('calendar')}<span>Completed sessions</span><strong>${completed.length}</strong><small>No real payments or payouts</small></div></div><div class="notice">${icon('home')}<div><strong>Your host sandbox.</strong> Add a listing and book it from Explore to test both sides. ${identity?'Listings and earnings sync with this account.':'Listings and earnings stay in this browser.'}</div></div>${demandView(owned)}<div class="host-section-heading"><h2>Your charging spots</h2><small>${owned.length} listing${owned.length===1?'':'s'}</small></div><div class="host-table">${owned.map(c=>`<div class="host-row"><div class="charger-thumb ${c.color}">${icon(c.kind==='home'?'home':'charger')}</div><div class="grow"><h3>${esc(c.name)}</h3><p>${esc(c.area)} · ${c.power} kW · ₹${c.rate}/kWh</p><p><span class="dot ${c.paused?'amber':''}"></span> ${c.paused?'Paused':'Bookable · demo'} · ${c.open}:00–${c.close}:00 IST</p></div><button class="btn secondary" data-action="toggle-host" data-id="${c.id}">${c.paused?'Resume listing':'Pause listing'}</button></div>`).join('')||empty('List your first charger.','Offer a charging slot to your demo neighbourhood.')}</div><div class="host-section-heading"><h2>Host bookings &amp; Greenview showcase</h2></div>${state.bookings.filter(b=>(owned.some(c=>c.id===b.chargerId)||b.chargerId==='c2')).length?state.bookings.filter(b=>(owned.some(c=>c.id===b.chargerId)||b.chargerId==='c2')).reverse().map(b=>bookingCard(b,true)).join(''):empty('A little quiet, for now.','Reservations for your listings will appear here.')}`;}
function baseHelpView(){return `${heading('A LITTLE POWER. A BIGGER COMMUNITY.','Good energy goes both ways.','A working prototype of a neighbourhood EV charging marketplace.')}<div class="how-grid">${[['01 / FIND','A compatible spot nearby.','Search sample homes and apartments. Filter Type 2 AC or a 16A socket, and review charging power and access instructions.'],['02 / RESERVE','Your time. Your charging bay.','Choose a future slot in IST. The app blocks overlapping reservations and shows the estimated energy cost plus an 8% booking fee.'],['03 / RECHARGE','Pay for the energy you use.','Advance a demo session in 15-minute steps, then end it to generate a usage-based receipt. The host dashboard updates automatically.']].map(([n,t,p])=>`<article class="how-card"><span class="number">${n}</span><h3>${t}</h3><p>${p}</p></article>`).join('')}</div><div class="faq-list"><details open><summary>What works in this prototype?</summary><p>Search, filters, favourites, host listings, availability controls, slot reservations, overlapping-booking checks, cancellations, session simulation, itemised receipts and simulated host receipts. ${identity?'Personal demo data syncs with your account.':'Guest data stays in this browser.'}</p></details><details><summary>Are these real chargers or live availability?</summary><p>No. All starting listings, locations and distances are fictional examples inspired by Coimbatore neighbourhoods. The Community demo map is illustrative. The Bengaluru public directory uses Google Maps with actual operator-listed coordinates. A listing’s “Accepting bookings” state is a host setting, not a live hardware signal. New listings are also demo-only.</p></details><details><summary>How is the bill calculated?</summary><p>Energy charge = simulated kWh × the booked price per kWh. The platform fee is 8% of that energy charge, rounded to the nearest paisa. Host receipts show the energy charge before electricity and operating costs. No real money moves; tax handling is not implemented. Actual charging power varies, so booking estimates are not guaranteed real-world consumption.</p></details><details><summary>Will every car or scooter work with these chargers?</summary><p>No. These filters represent example charging profiles. A Type 2 AC car and a scooter that supports its own portable charger have different requirements. Real listings need verified connector, vehicle and equipment compatibility, supported charging power, and safe installation.</p></details><details><summary>What is needed before a real launch?</summary><p>Verified hosts and locations, secure accounts, a server database with transaction-safe booking, charger or meter integration, payment settlement, refunds, customer support, installation checks and applicable local tariff and site-access approvals. This prototype uses private-site sign-in when hosted, but has no real payment processing or hardware control.</p></details><details><summary>Can I reset my demo?</summary><p>This removes bookings, favourites and custom listings from ${identity?"your synced demo account":"this browser"}, and restores the sample chargers.</p><p><button class="btn danger" data-action="reset-demo">Reset demo data</button></p></details></div>`;}
function showModal(title,eyebrow,body){stopCamera();if(eyebrow!=='CHARGING ASSISTANT'){assistantRequest++;stopShowcaseVoice();}modal.classList.remove('comparison-modal');modal.setAttribute('aria-label',title);modalContent.innerHTML=`<div class="modal-head"><div><small>${eyebrow}</small><h2>${title}</h2></div><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div><div class="modal-body">${body}</div>`;modal.scrollTop=0;if(!modal.open)modal.showModal();}
function closeModal(){stopCamera();assistantRequest++;stopShowcaseVoice();modal.close();claimId=null;deadlinePick=null;currentBooking=null;currentSession=null;}
function openBooking(id,energy,pick=null){claimId=pick?.until?pick.id:null;deadlinePick=pick?.by?pick:null;if(realStations.some(s=>s.id===id))return toast('Real stations are managed by their operator. Use Directions or the operator link.');const c=state.chargers.find(c=>c.id===id);if(!c||c.paused)return toast('This charger is unavailable.');currentBooking=id;
 bookingGoal=Number.isFinite(energy)&&energy>0?Math.round(energy*1000)/1000:null;
 const sizes=slotSizes(c),duration=pick?pick.duration:bookingGoal?(sizes.find(h=>bookingEnergy(c,h).energyLimit>=bookingGoal)||sizes.at(-1)):1;
 const first=pick?{date:istDate(new Date(pick.start)),hour:new Date(pick.start+19800000).getUTCHours()}:nextSlot(c,duration);
 showModal('Reserve your next charge.','BOOK A DEMO CHARGE',`<div class="modal-charger"><div class="charger-thumb ${c.color}">${icon('charger')}</div><div><h3>${esc(c.name)}</h3><p>${esc(c.area)} · ${CONNECTORS[c.connector]||'Unknown connector'} · ${c.power} kW<br>Hosted by ${esc(c.host)}</p></div></div>${deadlinePick?`<div class="notice">${deadlinePick.goal}% by ${stamp5(deadlinePick.by)} IST · ${esc(state.vehicle.name)}</div>`:claimId?`<p class="notice">Complete reservation within <span data-until="${pick.until}">${seconds5(pick.until)}</span></p>`:''}<form id="booking-form"><div class="form-grid"><label class="field full">Date<input type="date" id="booking-date" name="date" min="${istDate()}" value="${first?.date||istDate()}" required></label><label class="field">Start time (IST)<select name="hour" id="booking-hour" required></select></label><label class="field">Duration<select name="duration" id="booking-duration">${sizes.map(h=>`<option value="${h}" ${h===duration?'selected':''}>${h<1?h*60+' minutes':h+' hour'+(h>1?'s':'')}</option>`).join('')}</select></label></div><div class="slot-tools"><small id="slot-status" role="status"></small><button type="button" class="subtle-link" data-action="slot-next">Next available</button></div><div class="booking-network">${c.kind==='public'?`PUBLIC NETWORK · ${c.ports} sample ports`:'COMMUNITY HOST'} · ${c.open}:00–${c.close}:00 IST</div><div id="v5-queue"></div>${pick?'':recurrence5()}<div id="booking-quote"></div><p class="fine-print"><strong>Access:</strong> ${esc(c.access)}</p><p class="fine-print">${c.amenities?.length?'Amenities (sample): '+c.amenities.map(esc).join(' · '):'Private-host access by reservation.'} · Station code: <strong>CH-${c.id.toUpperCase()}</strong></p><label class="check-field"><input type="checkbox" name="compatible" required> I understand this is a demo and have checked the listed connector requirements.</label><div id="booking-error" class="error" role="alert"></div><button id="booking-confirm" type="submit" class="btn primary">Reserve demo slot ${icon('arrow')}</button><p class="fine-print">No payment is collected. Estimate uses your garage power limit and battery headroom when the connector matches. Otherwise it uses rated power. Real charging varies. This demo excludes taper and losses.</p></form>`);updateQuote(first?.hour);
 if(pick){
  const f=document.querySelector('#booking-form');
  if(f?.elements)for(const k of ['hour','duration','date']){const el=f.elements[k];el.disabled=true;const hidden=document.createElement('input');hidden.type='hidden';hidden.name=k;hidden.value=el.value;f.append(hidden);}
  const next=document.querySelector('[data-action="slot-next"]');if(next)next.hidden=true;
 }
}
function bookingEnergy(c,duration){const v=state.vehicle,matched=v.connectors.includes(c.connector);const power=matched?Math.min(c.power,c.connector==='ccs2'?v.maxDC:v.maxAC):c.power;const energyLimit=matched?Math.min(power*duration,Math.max(0,v.capacity*(100-v.percent)/100)):power*duration;return {power,energyLimit:Math.round(energyLimit*1000)/1000,vehicleApplied:matched};}
function quoteView(energy,rate,estimate=false){const q=bill(energy,rate);return `<div class="quote"><div class="quote-row"><span>${estimate?'Estimated energy':'Simulated energy'}</span><span>${energy.toFixed(2)} kWh</span></div><div class="quote-row"><span>Energy · ₹${rate}/kWh</span><span>${money(q.energyCost)}</span></div><div class="quote-row"><span>Booking fee · 8%</span><span>${money(q.fee)}</span></div><div class="quote-row total"><span>${estimate?'Estimated total':'Demo total'}</span><span>${money(q.total)}</span></div></div>`;}
function sessionView(id){const b=state.bookings.find(b=>b.id===id);if(!b||b.status!=='charging')return;currentSession=id;showModal('A little energy, on its way.','SIMULATED CHARGING SESSION',`<div class="modal-charger"><div class="charger-thumb">${icon('bolt')}</div><div><h3>${esc(b.chargerName)}</h3><p>${b.power} kW simulation · ${b.duration*60}-minute slot${b.vehicleApplied?' · garage limits applied':''}</p></div></div><div class="session-display"><div class="session-ring"><strong>${b.energy.toFixed(2)}</strong><span>kWh simulated</span></div><p>${Number(b.minutes.toFixed(1))} of ${b.duration*60} simulated minutes · ${Number.isFinite(b.energyLimit)?b.energyLimit.toFixed(2)+' kWh cap':'time-limited'}</p></div>${quoteView(b.energy,b.rate)}<div class="session-buttons"><button class="btn secondary" data-action="advance-session" data-id="${id}" ${b.minutes>=b.duration*60||b.energy>=b.energyLimit?'disabled':''}>${icon('plus')} 15 demo minutes</button><button class="btn primary" data-action="finish-session" data-id="${id}">End & view bill</button></div><p class="fine-print">Use +15 minutes to simulate energy consumption. Ending the session creates a demo receipt. No physical charger or payment is involved.</p>`);}
function addHost(){showModal('Share a little power.','LIST A DEMO CHARGER',`<p class="fine-print" style="margin-top:0;margin-bottom:19px">Create a sample listing for your presentation. Use fictional details; this demo does not verify hosts or publish real locations.</p><form id="host-form"><div class="form-grid"><label class="field full">Listing name<input name="name" placeholder="e.g. The garden-side charger" maxlength="50" required></label><label class="field full">Neighbourhood<input name="area" placeholder="e.g. R.S. Puram" maxlength="45" required></label><label class="field">Place type<select name="kind"><option value="home">Individual home</option><option value="apartment">Apartment</option></select></label><label class="field">Connector<select name="connector" id="host-connector"><option value="type2">Type 2 AC</option><option value="socket16">16A socket</option></select></label><label class="field">Power (kW)<input name="power" id="host-power" type="number" value="7.4" min="0.5" max="22" step="0.1" required></label><label class="field">Price (₹/kWh)<input name="rate" type="number" value="12" min="1" max="100" step="0.5" required></label><label class="field">Open from (IST)<select name="open">${Array.from({length:24},(_,h)=>`<option value="${h}" ${h===7?'selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('')}</select></label><label class="field">Open until (IST)<select name="close">${Array.from({length:24},(_,i)=>i+1).map(h=>`<option value="${h}" ${h===22?'selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('')}</select></label><label class="field full">Sample access instructions<input name="access" maxlength="160" placeholder="e.g. Visitor parking beside the front gate" required></label></div><label class="check-field"><input type="checkbox" name="permission" required> This is a fictional demo listing with sample parking access.</label><div class="error" id="host-error" role="alert"></div><button class="btn primary" type="submit">Add demo charger ${icon('plus')}</button></form>`);}
function submitHost(form){const fd=new FormData(form);const name=fd.get('name').trim(),area=fd.get('area').trim(),access=fd.get('access').trim(),power=Number(fd.get('power')),rate=Number(fd.get('rate')),open=Number(fd.get('open')),close=Number(fd.get('close')),connector=fd.get('connector');let error='';if(!name||!area||!access)error='Add a name, neighbourhood and access instructions.';else if(close<=open)error='Closing time must be later than opening time.';else if(!Number.isFinite(power)||power<0.5||power>(connector==='socket16'?3.6:22))error=connector==='socket16'?'Use at most 3.6 kW for this demo 16A socket profile.':'Choose a power between 0.5 and 22 kW.';else if(!Number.isFinite(rate)||rate<1||rate>100)error='Choose a demo rate between ₹1 and ₹100 per kWh.';if(error){document.querySelector('#host-error').textContent=error;return;}const i=state.chargers.filter(c=>c.own).length;state.chargers.push({id:crypto.randomUUID?.()||`h${Date.now()}`,name,area,address:'Demo listing',kind:fd.get('kind'),connector,power,rate,open,close,access,host:'You',own:true,paused:false,color:'',distance:null,x:20+(i*13)%60,y:25+(i*11)%45});persist();closeModal();navigate('host');toast('Your demo charger is listed. Find it in Explore.');}
function navigate(next){if(view==='garage'&&next!=='garage')garageDraft=null;view=next;if(!tourPractice&&location.hash!==`#${next}`)history.pushState(null,'',`#${next}`);render();window.scrollTo({top:0,behavior:'instant'});}
function updateResults(){if(discoveryMode==='real'&&(view==='explore'||view==='saved')){updatePublicResults();return;}const el=document.querySelector('#results');if(el)el.innerHTML=resultsView();}
function confirmAction(title,body,action,id=''){id=esc(id);showModal(title,'PLEASE CONFIRM',`<p class="fine-print" style="font-size:13px;margin:0 0 23px">${body}</p><div class="session-buttons"><button class="btn secondary" data-action="close-modal">Keep it</button><button class="btn danger" data-action="${action}" data-id="${id}">Confirm</button></div>`);}
document.addEventListener('click',e=>{const btn=e.target.closest('[data-action]');if(!btn||btn.disabled)return;const {action,id}=btn.dataset;if(action==='open-tour'){openGuidedTour();return;}if(handleV5(action,id,btn)||handleProfileAction(action)||handleShowcaseAction(action,id,btn)||handlePlanAction(action,id))return;if(action.startsWith('net-')&&action!=='net-logout'){networkClick(action,id,btn);return;}
if(action==='theme')changeTheme();
else if(action==='account-tab')authScreen(id);
else if(action==='sign-out'||action==='net-logout')signOut();
else if(action==='retry-account')location.reload();
else if(action==='sync-now')sync?.refresh();
else if(action==='nav'){if(modal.open)closeModal();navigate(btn.dataset.view);}
else if(action==='assistant-open')toggleAssistant(true);
else if(action==='assistant-close')toggleAssistant(false);
else if(action==='assistant-clear'){assistantHistory=[];saveAssistantHistory();renderAssistant();}
else if(action==='assistant-prompt'){const prompt=btn.dataset.prompt||'';sendAssistantMessage(prompt);}
else if(action==='assistant-station')openAssistantStation(id);
else if(action==='kind'){filters.kind=btn.dataset.kind;render();}
else if(action==='layout'){filters.layout=btn.dataset.layout;render();}
else if(action==='select'){selected=id;updateResults();}
else if(action==='save'){state.saved=state.saved.includes(id)?state.saved.filter(v=>v!==id):[...state.saved,id];persist();updateResults();}
else if(action==='book')openBooking(id,Number(btn.dataset.energy));
else if(action==='add-host')addHost();
else if(handlePublicAction(action,id,btn))return;
else if(handleExtraAction(action,id,btn))return;
else if(action==='close-modal')closeModal();
else if(action==='reset-filters'){filters={search:'',vehicle:'all',kind:'all',available:true,sort:'distance',layout:'map',fast:false,compatible:false,maxPrice:100};if(view==='saved')navigate('explore');else render();}
else if(action==='toggle-host'){const c=state.chargers.find(c=>c.id===id);c.paused=!c.paused;persist();render();toast(c.paused?'Listing paused. Existing bookings are kept.':'Listing is accepting bookings again.');}
else if(action==='cancel-booking')confirmAction('Cancel this reservation?','Your demo slot will be released. No payment or cancellation fee applies.','confirm-cancel',id);
else if(action==='confirm-cancel'){const b=state.bookings.find(b=>b.id===id);if(b?.status==='reserved'){b.status='cancelled';persist();}closeModal();render();toast('Demo booking cancelled.');}
else if(action==='start-session'){const b=state.bookings.find(b=>b.id===id);if(!b||b.status!=='reserved'||['pending','declined'].includes(b.accessStatus))return;const running=state.bookings.find(b=>b.status==='charging');if(running){toast('Finish your current demo session first.');sessionView(running.id);return;}b.status='charging';persist();render();sessionView(id);}
else if(action==='session')sessionView(id);
else if(action==='advance-session'){const i=state.bookings.findIndex(b=>b.id===id);if(i<0||state.bookings[i].status!=='charging')return;state.bookings[i]=stepSession(state.bookings[i],state.bookings[i].power);persist();sessionView(id);}
else if(action==='finish-session'){const b=state.bookings.find(b=>b.id===id);if(!b||b.status!=='charging')return;b.status='completed';b.payment={status:'unpaid'};persist();render();checkoutView(id);}
else if(action==='receipt')receiptView(id);
else if(action==='demo-info')showModal('Built to try, made to grow.','ABOUT THIS PROTOTYPE',`<div class="notice">${icon('info')}Chargehood is a demonstration, not an operating charging network.</div><p class="fine-print" style="font-size:12px">The Bengaluru public directory uses real operator-listed locations and Google Maps. Community demo chargers are fictional. Public availability is unknown unless a timestamped provider feed is connected. Usage, payments and host receipts are simulated. ${identity?'Your personal demo syncs across devices signed in to this account.':'Offline demo data stays in this browser.'}</p><button class="btn primary" data-action="close-modal">Got it</button>`);
else if(action==='reset-demo')confirmAction('Start fresh?',identity?'This resets this account’s demo data on every device, including your wallet, vehicles and bookings. Shared reports and marketplace records stay on the server. Your sign-in remains active.':'This resets your local profile, photo, preferences, wallet, garage, trips, bookings, saved places and custom listings in this browser.','confirm-reset');
else if(action==='confirm-reset'){garageDraft=null;activeRoute=null;state=initializeState({chargers:structuredClone(seeds),bookings:[],saved:[],version:2,profile:{name:identity?.name},theme});applyDiscoveryDefaults();persist();closeModal();render();toast('Demo data reset.');}
});
document.addEventListener('input',e=>{if(e.target.id==='charge-target')updateTarget(e.target);else if(e.target.id==='public-search'){realFilters.search=e.target.value;updatePublicResults();}else if(e.target.id==='search-input'){filters.search=e.target.value;updateResults();}});
document.addEventListener('change',e=>{if(e.target.form?.id==='booking-form'&&['day','weeks'].includes(e.target.name))updateSeries5();if(e.target.id==="charge-target"){persist();return;}if(handlePublicChange(e.target))return;else if(e.target.id==='vehicle-filter'){filters.vehicle=e.target.value;updateResults();}else if(e.target.id==='available-filter'){filters.available=e.target.checked;updateResults();}else if(e.target.id==='fast-filter'){filters.fast=e.target.checked;updateResults();}else if(e.target.id==='compatible-filter'){filters.compatible=e.target.checked;updateResults();}else if(e.target.id==='price-filter'){filters.maxPrice=Number(e.target.value);updateResults();}else if(e.target.id==='sort-filter'){filters.sort=e.target.value;updateResults();}else if(['booking-duration','booking-date','booking-hour'].includes(e.target.id)){updateQuote();const error=document.querySelector('#booking-error');if(error)error.textContent='';}else if(e.target.id==='host-connector'){const power=document.querySelector('#host-power');power.max=e.target.value==='socket16'?'3.6':'22';power.value=e.target.value==='socket16'?'2.5':'7.4';}});
document.addEventListener('submit',e=>{if(e.target.id?.startsWith('v5-')){e.preventDefault();submitV5(e.target);return;}if(e.target.id==='account-form'){e.preventDefault();submitAccount(e.target);return;}if(e.target.id?.startsWith('net-')){e.preventDefault();if(!['net-login','net-register'].includes(e.target.id))networkSubmit(e.target);else location.reload();return;}if(e.target.id==='profile-form'){e.preventDefault();saveProfile(e.target);}else if(e.target.id==='preferences-form'){e.preventDefault();savePreferences(e.target);}else if(e.target.id==='sos-form'){e.preventDefault();submitSOS(e.target);}else if(e.target.id==='reverse-form'){e.preventDefault();submitReverse(e.target);}else if(e.target.id==='finder-form'){e.preventDefault();submitAssistant(e.target);}else if(e.target.id==='booking-form'){e.preventDefault();submitBooking(e.target);}else if(e.target.id==='host-form'){e.preventDefault();submitHost(e.target);}else if(e.target.id==='garage-form'){e.preventDefault();submitGarage(e.target);}else if(e.target.id==='planner-form'){e.preventDefault();submitPlanner(e.target);}else if(e.target.id==='station-form'){e.preventDefault();findStation(new FormData(e.target).get('code'));}});
document.addEventListener('submit',e=>{if(e.target.id==='assistant-form'){e.preventDefault();const input=e.target.querySelector('[name="message"]');const message=input?.value?.trim();if(message)sendAssistantMessage(message);}});
window.addEventListener('hashchange',()=>{
 const hashView=location.hash.slice(1);
 const next=VIEWS.includes(hashView)?hashView:'explore';
 if(next===view)return;
 if(modal.open)closeModal();
 view=next;
 render();
 window.scrollTo(0,0);
});
window.addEventListener('storage',e=>{if(!connected&&e.key===STORAGE){try{const fresh=JSON.parse(e.newValue);if(fresh?.chargers&&fresh?.bookings&&fresh?.saved){const previous=state.profile;state=initializeState(fresh);applyDiscoveryDefaults(previous);render();if(modal.open){closeModal();toast('Demo updated in another tab. Please reopen your action.');}}}catch{}}});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});

function quickActions(){return `<div class="quick-actions"><button data-action="scan">${icon('scan')}<span>Scan & charge<small>Or enter a station code</small></span>${icon('arrow')}</button><button data-action="nav" data-view="planner">${icon('map')}<span>Plan your energy<small>Range, stops & charging cost</small></span>${icon('arrow')}</button><a href="https://tnev.tn.gov.in/ev-chargers/find-charger" target="_blank" rel="noopener noreferrer">${icon('globe')}<span>Find real public chargers<small>Official Tamil Nadu directory ↗</small></span></a></div>`;}
function walletView(){const unpaid=state.bookings.filter(b=>b.status==='completed'&&b.payment?.status!=='paid');return `${heading('POWER YOUR NEXT STOP','One wallet. More miles.','Top up demo credits, settle sessions and track every payment.')}<div class="wallet-layout"><section class="wallet-card"><div class="wallet-brand">${brand()}<span>DEMO WALLET</span></div><p>Available demo balance</p><strong>${money(state.wallet.balancePaise/100)}</strong><div class="wallet-card-bottom"><span>${esc(state.profile.name)}’s workspace<br><small>Virtual credits · no cash value</small></span>${icon('wallet')}</div><button class="btn lime" data-action="topup">${icon('plus')} Add demo credits</button></section><section class="payment-info"><div class="eyebrow">CHARGE YOUR WAY</div><h2>Simple payments.<br>Clear receipts.</h2><div class="payment-method-row">${icon('wallet')}<div><b>Chargehood wallet</b><small>Instant simulated debit from demo credits</small></div><span class="status-tag">READY</span></div><div class="payment-method-row">${icon('upi')}<div><b>UPI checkout preview</b><small>Try success and failure without moving money</small></div><span class="status-tag">DEMO</span></div><p class="fine-print">No bank account, UPI ID, PIN or card details are needed. Real UPI checkout requires a payment-provider integration.</p></section></div>${unpaid.length?`<div class="host-section-heading"><h2>Awaiting demo payment</h2><small>${unpaid.length} session${unpaid.length===1?'':'s'}</small></div>${unpaid.map(b=>`<div class="transaction-row"><div class="transaction-icon">${icon('bolt')}</div><div class="grow"><b>${esc(b.chargerName)}</b><small>${b.energy.toFixed(2)} kWh · completed session</small></div><strong>${money(bill(b.energy,b.rate).total)}</strong><button class="btn primary" data-action="checkout" data-id="${b.id}">Pay demo bill</button></div>`).join('')}`:''}<div class="host-section-heading"><h2>Payment activity</h2><small>Demo ledger · ${state.wallet.ledger.length} entries</small></div><div class="transactions">${state.wallet.ledger.map(t=>`<div class="transaction-row"><div class="transaction-icon ${t.type}">${icon(t.type==='credit'?'plus':'bolt')}</div><div class="grow"><b>${esc(t.label)}</b><small>${esc(t.method)} · ${new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(t.createdAt))} IST</small></div><div class="transaction-amount ${t.type}"><b>${t.type==='credit'?'+':t.type==='debit'?'−':''}${money(t.amountPaise/100)}</b><small>${t.type==='external'?'Wallet unaffected':'Demo credits'}</small></div></div>`).join('')}</div>`;}
function topupView(){showModal('Add a little extra range.','DEMO WALLET TOP-UP',`<div class="topup-balance"><span>Current demo balance</span><strong>${money(state.wallet.balancePaise/100)}</strong></div><p class="fine-print">Choose virtual credits to add. This does not open a payment app or charge your bank account.</p><div class="topup-options">${[100,250,500,1000].map(a=>`<button class="btn secondary" data-action="add-credit" data-amount="${a}">${icon('plus')} ₹${a}</button>`).join('')}</div><div id="payment-error" class="error" role="alert"></div><div class="notice">${icon('info')}Demo credits have no cash value and cannot be withdrawn.</div>`);}
function checkoutView(id,method='wallet'){const b=state.bookings.find(b=>b.id===id);if(!b||b.status!=='completed')return;if(b.payment?.status==='paid')return receiptView(id);paymentMethod=method;const q=bill(b.energy,b.rate);showModal('Your charge, settled.','PAYMENT PREVIEW · NO REAL MONEY',`<div class="modal-charger"><div class="charger-thumb">${icon('bolt')}</div><div><h3>${esc(b.chargerName)}</h3><p>${b.energy.toFixed(2)} kWh · ${Number(b.minutes.toFixed(1))} demo minutes</p></div></div>${quoteView(b.energy,b.rate)}${budgetWarning(q.total)}<div class="payment-tabs" role="group" aria-label="Demo payment method"><button class="${method==='wallet'?'active':''}" data-action="pay-method" data-method="wallet" data-id="${id}" aria-pressed="${method==='wallet'}">${icon('wallet')} Demo wallet</button><button class="${method==='upi'?'active':''}" data-action="pay-method" data-method="upi" data-id="${id}" aria-pressed="${method==='upi'}">${icon('upi')} UPI preview</button></div>${method==='wallet'?`<div class="payment-panel"><span>Demo credits available</span><strong>${money(state.wallet.balancePaise/100)}</strong><small>${state.wallet.balancePaise>=Math.round(q.total*100)?'Enough credits for this session.':'Insufficient credits. Add credits in Wallet or switch to demo UPI.'}</small></div>`:`<div class="upi-preview"><span class="upi-wordmark">UPI <i>↗</i></span><h3>Approve in your UPI app</h3><p>This is a checkout preview only.<br>No app is opened and no transfer is initiated.</p><div class="upi-apps"><span>GPay</span><span>PhonePe</span><span>BHIM</span></div><small>Illustrative options · no provider affiliation</small></div>`}<div id="payment-error" class="error" role="alert"></div><button class="btn primary full-width" data-action="pay-session" data-id="${id}" data-method="${method}">${icon('check')}${method==='wallet'?'Pay with demo credits':'Simulate UPI success'} · ${money(q.total)}</button>${method==='upi'?`<button class="subtle-link payment-failure" data-action="payment-fail">Test a failed UPI payment</button>`:''}<p class="fine-print">Payment status is simulated locally. A real payment must be confirmed by the provider’s server before marking a bill paid.</p>`);}
function paySession(id,method){const index=state.bookings.findIndex(b=>b.id===id);if(index<0)return;try{const result=settlePayment(state.wallet,state.bookings[index],method,crypto.randomUUID());state.wallet=result.wallet;state.bookings[index]=result.booking;persist();render();receiptView(id);toast('Demo payment completed. No real money moved.');}catch(error){const el=document.querySelector('#payment-error');if(el)el.textContent=error.message;}}
function receiptView(id){const b=state.bookings.find(b=>b.id===id);if(!b)return;const paid=b.payment?.status==='paid';showModal(paid?'Charged. Paid. Ready to go.':'Your session is complete.','DEMO RECEIPT',`<div class="receipt-success">${icon(paid?'check':'clock')}<div><h3>${paid?'Simulated payment complete':'Demo payment pending'}</h3><p>${paid?'No real money was collected.':'Settle this demo session from Wallet.'}</p></div></div><div class="modal-charger"><div><h3>${esc(b.chargerName)}</h3><p>${formatSlot(b)} IST<br>${Number(b.minutes.toFixed(1))} demo minutes · ${esc(b.payment?.method||'Unpaid')}<br>Session ${esc(b.id.slice(0,8).toUpperCase())}</p></div></div>${quoteView(b.energy,b.rate)}${paid?`<button class="btn primary full-width" data-action="download-receipt" data-id="${id}">${icon('receipt')} Download receipt</button><button class="btn secondary full-width receipt-close" data-action="close-modal">Done</button>`:`<button class="btn primary full-width" data-action="checkout" data-id="${id}">Pay demo bill ${icon('arrow')}</button>`}<p class="fine-print">Demonstration receipt only, not a tax invoice. Host receipts exclude the 8% booking fee and operating costs.</p>`);}
function downloadReceipt(id){const b=state.bookings.find(b=>b.id===id);if(!b)return;const q=bill(b.energy,b.rate);const text=`CHARGEHOOD — DEMO RECEIPT\nNot a tax invoice. No real payment.\n\nSession: ${b.id}\nStation: ${b.chargerName}\nDate: ${formatSlot(b)} IST\nEnergy: ${b.energy.toFixed(2)} kWh\nRate: INR ${b.rate}/kWh\nEnergy charge: INR ${q.energyCost.toFixed(2)}\nBooking fee (8%): INR ${q.fee.toFixed(2)}\nTotal: INR ${q.total.toFixed(2)}\nPayment: ${b.payment?.status||'unpaid'} / ${b.payment?.method||'none'}\nReference: ${b.payment?.id||'none'}\n`;const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download=`Chargehood-receipt-${b.id.slice(0,8)}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function garageView(){const v=garageDraft||state.vehicle;return `${heading('YOUR EV, YOUR SETTINGS','Meet your electric side.','Save your charging profile for compatibility and trip estimates.')}${fleetBar()}<div class="garage-grid"><div class="garage-card"><div class="eyebrow">MY VEHICLE</div><div class="vehicle-art">${icon(v.type==='scooter'?'scooter':'car')}</div><h2>${esc(v.name)}</h2><div class="vehicle-specs"><span><b>${v.capacity}</b> kWh battery</span><span><b>${v.percent}%</b> battery level</span><span><b>${Math.round(v.capacity*v.percent/v.consumption)}</b> km est. range</span></div><div class="connector-pills">${v.connectors.map(c=>`<span>${CONNECTORS[c]}</span>`).join('')}</div><p class="fine-print">Manual profile. Estimates depend on your inputs, conditions and vehicle; no vehicle data is read.</p></div><form class="settings-panel" id="garage-form"><h2>${garageDraft?'Add a vehicle':'Charging profile'}</h2><div class="preset-row"><button type="button" class="chip" data-action="vehicle-preset" data-preset="car">${icon('car')} Sample car</button><button type="button" class="chip" data-action="vehicle-preset" data-preset="scooter">${icon('scooter')} Sample scooter</button></div><div class="form-grid"><label class="field full">Vehicle nickname<input name="name" value="${esc(v.name)}" maxlength="45" required></label><label class="field">Vehicle type<select name="type"><option value="car" ${v.type==='car'?'selected':''}>Car</option><option value="scooter" ${v.type==='scooter'?'selected':''}>Scooter</option></select></label><label class="field">Battery capacity (kWh)<input name="capacity" type="number" min="1" max="200" step="0.1" value="${v.capacity}" required></label><label class="field">Current battery (%)<input name="percent" type="number" min="0" max="100" step="1" value="${v.percent}" required></label><label class="field">Consumption (kWh/100 km)<input name="consumption" type="number" min="1" max="50" step="0.1" value="${v.consumption}" required></label><label class="field">Max AC charge (kW)<input name="maxAC" type="number" min="0.5" max="44" step="0.1" value="${v.maxAC}" required></label><label class="field">Max DC charge (kW)<input name="maxDC" type="number" min="0" max="350" step="0.1" value="${v.maxDC}" required></label></div><fieldset class="connector-fields"><legend>Supported connectors</legend>${Object.entries(CONNECTORS).map(([id,label])=>`<label><input type="checkbox" name="${id}" ${v.connectors.includes(id)?'checked':''}>${label}</label>`).join('')}</fieldset><div id="garage-error" class="error" role="alert"></div><button class="btn primary" type="submit">Save vehicle profile ${icon('check')}</button></form></div>`;}
function submitGarage(form){const f=new FormData(form);const v={name:String(f.get('name')||'').trim(),type:f.get('type'),capacity:Number(f.get('capacity')),percent:Number(f.get('percent')),consumption:Number(f.get('consumption')),maxAC:Number(f.get('maxAC')),maxDC:Number(f.get('maxDC')),connectors:Object.keys(CONNECTORS).filter(c=>f.has(c))};let error='';if(!v.name||!v.connectors.length)error='Add a nickname and at least one supported connector.';else if(![v.capacity,v.percent,v.consumption,v.maxAC,v.maxDC].every(Number.isFinite)||v.capacity<1||v.capacity>200||v.percent<0||v.percent>100||v.consumption<1||v.consumption>50||v.maxAC<.5||v.maxAC>44||v.maxDC<0||v.maxDC>350)error='Enter values within the displayed ranges.';else if(v.connectors.includes('ccs2')&&v.maxDC<=0)error='Enter a positive DC charging limit for CCS2.';if(error){document.querySelector('#garage-error').textContent=error;return;}if(garageDraft)state.parked.push({...state.vehicle,savedGoal:targetPercent()});
 v.uid=garageDraft?uid5():state.vehicle.uid;
 if(garageDraft)state.target=80;
 garageDraft=null;state.vehicle=v;activeRoute=null;persist();render();toast('Vehicle profile saved.');}
function plannerView(){const p=state.plan,v=state.vehicle;return `${heading('LESS RANGE ANXIETY. MORE ROAD.','Make every kilometre count.','Use your garage settings to estimate range and charging stops.')}<div class="planner-grid"><form class="settings-panel" id="planner-form"><div class="eyebrow">TRIP DETAILS</div><h2>Where’s your next stop?</h2><div class="route-line"><span></span><div><label class="field">Starting area<input name="origin" value="${esc(p.origin||'Bengaluru')}" placeholder="Starting area" maxlength="100"></label><label class="field">Destination<input name="destination" value="${esc(p.destination||'')}" placeholder="e.g. Tiruppur" maxlength="100"></label></div></div><div class="form-grid"><label class="field">Trip distance (km)<input type="number" name="distance" min="1" max="3000" step="1" value="${p.distance}" required></label><label class="field">Arrival reserve (%)<input type="number" name="reserve" min="5" max="50" step="1" value="${p.reserve}" required></label></div><div class="planner-vehicle">${icon(v.type==='car'?'car':'scooter')}<div><b>${esc(v.name)}</b><small>${v.percent}% battery · ${v.capacity} kWh · ${v.consumption} kWh/100 km</small></div><button type="button" class="subtle-link" data-action="nav" data-view="garage">Edit</button></div><div id="planner-error" class="error" role="alert"></div><button class="btn primary full-width" type="submit">Calculate charging needs ${icon('arrow')}</button>${routesConfigured?'<button class="btn secondary full-width receipt-close" type="button" data-action="fetch-road-route">Get road distance</button>':''}<p class="fine-print" id="route-status" role="status">${routesConfigured?'Optional: send the two locations to Google Routes.':'Enter your trip distance manually. Save both locations to open driving directions in Maps.'}</p><p class="fine-print">Estimates exclude charging losses, terrain, traffic and weather.</p></form><section id="trip-result">${tripResult()}</section></div>`;}
function tripResult(){const v=state.vehicle,p=state.plan;let r;try{r=tripEstimate({...v,distance:p.distance,reserve:p.reserve});}catch{return empty('Set up your trip.','Enter a valid distance and battery profile.');}const matches=state.chargers.filter(c=>!c.paused&&v.connectors.includes(c.connector)).sort((a,b)=>a.rate-b.rate).slice(0,3);return `<div class="trip-summary"><span class="eyebrow">YOUR ENERGY PLAN</span><h2>${r.chargeNeeded>0?'A charging stop is on the cards.':'You have enough estimated range.'}</h2><div class="trip-metrics"><div><strong>${Math.round(r.rangeKm)}<small> km</small></strong><span>Range above ${p.reserve}% reserve</span></div><div><strong>${r.chargeNeeded.toFixed(1)}<small> kWh</small></strong><span>Total extra energy needed</span></div></div><p>${r.chargeNeeded>0?`Estimated minimum ${r.minimumStops} charging stop${r.minimumStops===1?'':'s'}, assuming charging up to 100%. Actual stops depend on station placement and charging limits.`:`Estimated arrival battery: ${Math.round(r.arrivalPercent)}%. Keep a backup charging option.`}</p>${p.origin&&p.destination?`<a class="btn secondary full-width" href="https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(p.origin)}&destination=${encodeURIComponent(p.destination)}&travelmode=driving" target="_blank" rel="noopener noreferrer">Check driving route in Maps ↗</a>`:''}</div>${partialView(state.chargers.filter(c=>!c.paused&&v.connectors.includes(c.connector)).filter((c,i,a)=>!a.slice(0,i).some(other=>other.power===c.power&&other.rate===c.rate)))}${activeRoute?routeCandidatesView(r):''}<div class="host-section-heading"><h2>Compatible sample chargers</h2></div><p class="fine-print">These are demo suggestions, not verified stops along your route. Cost and time cover the total extra energy across the trip.</p>${matches.map(c=>{const power=Math.min(c.power,c.connector==='ccs2'?v.maxDC:v.maxAC);return `<div class="trip-charger"><div class="charger-thumb">${icon('bolt')}</div><div class="grow"><b>${esc(c.name)}</b><small>${CONNECTORS[c.connector]} · ${c.power} kW · ₹${c.rate}/kWh</small><small>${r.chargeNeeded>0?`${money(bill(r.chargeNeeded,c.rate).total)} est. total · ${(r.chargeNeeded/power).toFixed(1)} charging hours`:'No extra charge estimated'}</small></div><button class="icon-btn" data-action="book" data-id="${c.id}" aria-label="Book ${esc(c.name)}">${icon('arrow')}</button></div>`}).join('')||empty('No compatible demo chargers.','Review your vehicle connector profile.')}`;}
function submitPlanner(form){const f=new FormData(form),distance=Number(f.get('distance')),reserve=Number(f.get('reserve'));const routeMatches=activeRoute&&activeRoute.distanceKm===distance&&activeRoute.origin===String(f.get('origin')||'').trim()&&activeRoute.destination===String(f.get('destination')||'').trim();if(!routeMatches){activeRoute=null;routeRequest++;}if(!Number.isFinite(distance)||distance<1||distance>3000||!Number.isFinite(reserve)||reserve<5||reserve>50){document.querySelector('#planner-error').textContent='Use a distance of 1–3000 km and a reserve of 5–50%.';return;}state.plan={distance,reserve,origin:String(f.get('origin')||'').trim(),destination:String(f.get('destination')||'').trim()};persist();document.querySelector('#trip-result').innerHTML=tripResult();toast('Trip energy estimate updated.');}
function scanView(){showModal('Scan. Connect. Charge.','STATION SCANNER',`<div class="scanner-frame"><video id="scanner-video" playsinline muted autoplay aria-label="Station QR camera preview"></video><div class="scanner-placeholder" id="scanner-placeholder">${icon('scan')}<p>Scan a Chargehood station QR</p><small>Station lookup only · not a UPI payment scanner</small></div><i></i></div><button class="btn secondary full-width" data-action="start-camera">${icon('scan')} Enable camera scanner</button><div id="scan-error" class="error" role="status"></div><form id="station-form"><label class="field" style="margin-top:18px">Or enter the station code<input name="code" placeholder="CH-P1" maxlength="100" autocomplete="off" required></label><button class="btn primary full-width" style="margin-top:12px" type="submit">Find station ${icon('arrow')}</button></form><button class="subtle-link payment-failure" data-action="sample-scan">Try sample code CH-P1</button><p class="fine-print">Camera decoding requires browser support and permission. Enter the printed code if unavailable. Images stay on your device.</p>`);}
function findStation(raw){try{const c=resolveStationCode(raw,state.chargers);stopCamera();if(c.paused)throw new Error('This sample station is paused. Choose another station code.');openBooking(c.id);}catch(error){const el=document.querySelector('#scan-error');if(el)el.textContent=error.message;}}
async function startCamera(){const message=document.querySelector('#scan-error');if(typeof BarcodeDetector==='undefined'||!navigator.mediaDevices?.getUserMedia){message.textContent='Camera QR decoding is unavailable in this browser. Enter a station code below.';return;}try{const formats=await BarcodeDetector.getSupportedFormats();if(!formats.includes('qr_code'))throw new Error('QR decoding is unsupported. Enter the station code below.');const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(!modal.open||!document.querySelector('#scanner-video')){stream.getTracks().forEach(t=>t.stop());return;}cameraStream=stream;const video=document.querySelector('#scanner-video');video.srcObject=stream;document.querySelector('#scanner-placeholder').style.display='none';await video.play();const detector=new BarcodeDetector({formats:['qr_code']});async function scan(){if(!cameraStream||!modal.open)return;try{const results=await detector.detect(video);if(results.length){stopCamera();findStation(results[0].rawValue);return;}}catch{}scanTimer=setTimeout(scan,350);}scan();}catch(error){stopCamera();message.textContent=error.name==='NotAllowedError'?'Camera permission was not granted. Enter a station code instead.':error.message||'Camera unavailable. Enter the code instead.';}}
function stopCamera(){if(scanTimer){clearTimeout(scanTimer);scanTimer=null;}if(cameraStream){cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;}}
function moreView(){return `<div class="more-menu">${[['profile','Your profile','user'],...(provider!=='node'?[]:[['network','Charging network','bolt']]),['impact','Green impact','leaf'],['saved','Saved places','heart'],['garage','My garage','car'],['host','Host dashboard','home'],['wallet','Wallet & payments','wallet']].map(([id,label,glyph])=>`<button data-action="nav" data-view="${id}">${icon(glyph)}${label}${icon('arrow')}</button>`).join('')}</div>`;}
function helpView(){return (tourPractice?'':`<section class="tour-invite"><div><h2>Meet Chargehood v5</h2><p>Try eight features with sample data. Your saved details stay separate.</p></div>${tourButton('tour-link tour-card-link')}</section>`)+publicHelp()+moreView()+baseHelpView().replace('A working prototype of a neighbourhood EV charging marketplace.','Public chargers. Community hosts. One charging workspace.').replace('Search sample homes and apartments. Filter Type 2 AC or a 16A socket, and review charging power and access instructions.','Search sample public DC hubs, homes and apartments. Filter CCS2, Type 2 AC or a 16A socket. Set up your garage for compatibility.').replace('then end it to generate a usage-based receipt.','then pay with demo credits or preview UPI checkout for a usage-based receipt.').replace('Search, filters, favourites, host listings, availability controls, slot reservations, overlapping-booking checks, cancellations, session simulation, itemised receipts and simulated host receipts.','Public and private sample listings, filters, favourites, vehicle profiles, trip-energy estimates, station-code lookup, supported-browser camera scanning, host controls, reservations, multi-port conflict checks, cancellations, session simulation, wallet credits, UPI success/failure previews and downloadable receipts.').replace('All starting listings, locations and distances are fictional examples inspired by Coimbatore neighbourhoods.','The Bengaluru public directory contains operator-listed real stations, with source links and a review date. The Community demo tab still contains fictional Coimbatore examples. Live counts appear only when the provider supplies timestamped availability.').replace('No real money moves; tax handling is not implemented.','Demo wallet credits have no monetary value. UPI is a preview only; no real money moves and tax handling is not implemented.').replace('This removes bookings, favourites and custom listings','This removes your profile, photo, preferences, bookings, favourites, wallet activity, vehicle settings, trip settings and custom listings');}
function handleExtraAction(action,id,btn){
 if(action==='topup')topupView();
 else if(action==='add-credit'){try{state.wallet=topUpWallet(state.wallet,Number(btn.dataset.amount),crypto.randomUUID());persist();closeModal();navigate('wallet');toast('Demo credits added. No bank payment was made.');}catch(error){document.querySelector('#payment-error').textContent=error.message;}}
 else if(action==='checkout')checkoutView(id);
 else if(action==='pay-method')checkoutView(id,btn.dataset.method);
 else if(action==='pay-session')paySession(id,btn.dataset.method);
 else if(action==='payment-fail')document.querySelector('#payment-error').textContent='Demo payment declined. Your session is still unpaid and your wallet is unchanged. You can retry or switch methods.';
 else if(action==='download-receipt')downloadReceipt(id);
 else if(action==='scan')scanView();
 else if(action==='start-camera')startCamera();
 else if(action==='sample-scan')findStation('CH-P1');
 else if(action==='vehicle-preset'){const preset=btn.dataset.preset==='scooter'?{name:'My electric scooter',type:'scooter',capacity:3.5,percent:45,consumption:3.5,maxAC:1,maxDC:0,connectors:['socket16']}:{name:'My electric car',type:'car',capacity:40,percent:35,consumption:14,maxAC:7.4,maxDC:60,connectors:['type2','ccs2']};if(garageDraft)garageDraft=preset;else{state.vehicle={...preset,uid:state.vehicle.uid};activeRoute=null;persist();}render();toast('Sample vehicle profile loaded. Edit it to match your EV.');}
 else return false;
 return true;
}
Object.assign(paths,{scan:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 7h3v3H7zm7 0h3v3h-3zM7 14h3v3H7zm7 0h3v3h-3z"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',upi:'<path d="M4 6h7l-4 6h5l-8 7 3-7H2l2-6Zm12 0 5 6-5 6"/>'});
modal.addEventListener('close',()=>{if(!modal.open){claimId=null;deadlinePick=null;}stopCamera();assistantRequest++;stopShowcaseVoice();});

function discoverySwitch(){return `<div class="discovery-tabs" role="group" aria-label="Charger discovery mode"><button class="${discoveryMode==='real'?'active':''}" data-action="discovery-mode" data-mode="real" aria-pressed="${discoveryMode==='real'}">${icon('globe')} Public charging</button><button class="${discoveryMode==='demo'?'active':''}" data-action="discovery-mode" data-mode="demo" aria-pressed="${discoveryMode==='demo'}">${icon('home')} Community demo</button></div>`;}
function exploreView(){return '<div class="discover-line">'+discoverySwitch()+innovationStrip()+'</div>'+targetBanner()+(discoveryMode==='real'?publicExploreView():demoExploreView());}
function realFiltered(){return realStations.filter(s=>(view!=='saved'||state.saved.includes(s.id))&&publicStationMatches(s,realFilters,state.vehicle)).sort((a,b)=>realFilters.ranked?rank5(a,b):haversine(userPosition||BENGALURU,a)-haversine(userPosition||BENGALURU,b));}
function publicExploreView(){return `<div class="public-shell"><section class="discovery-controls" aria-label="Find a charging station"><div class="sheet-handle" aria-hidden="true"></div><div class="ride-title"><div><p class="ride-greeting">LET’S GET YOU MOVING</p><h1>${view==='saved'?'Your saved chargers.':'Where to charge?'}</h1></div><span class="ride-heading-icon">${icon('bolt')}</span></div><button id="public-origin" class="public-origin" data-action="locate-me"><span class="origin-dot"></span><span><strong>${userPosition?'Near your location':'Bengaluru'}</strong><small>${userPosition?'Sorted by distance from you':'Tap to find chargers near you'}</small></span>${icon('pin')}</button><label class="search ride-search">${icon('search')}<input id="public-search" type="search" value="${esc(realFilters.search)}" placeholder="Search an area or charging station" aria-label="Search real charging stations"></label><div class="ride-types" aria-label="Quick connector choices">${[['all','All plugs','plug'],['ccs2','Fast DC','bolt'],['type2','Type 2 AC','charger'],['mine','My EV','car']].map(([id,label,glyph])=>`<button data-action="quick-connector" data-connector="${id}" class="${id==='mine'?realFilters.compatible?'active':'':!realFilters.compatible&&realFilters.connector===id?'active':''}" aria-pressed="${id==='mine'?realFilters.compatible:!realFilters.compatible&&realFilters.connector===id}"><span>${icon(glyph)}</span>${label}</button>`).join('')}</div><details class="filter-drawer"><summary>${icon('sliders')}More filters<span>Connector, network & status</span>${icon('chevron')}</summary><div class="filter-drawer-body"><select class="input-select" id="public-connector" aria-label="Public charger connector">${[['all','All connectors'],['ccs2','CCS2 · DC'],['type2','Type 2 · AC'],['type1','Type 1'],['chademo','CHAdeMO']].map(([v,l])=>`<option value="${v}" ${realFilters.connector===v?'selected':''}>${l}</option>`).join('')}</select><select id="public-network" class="input-select" aria-label="Filter network">${['all',...new Set(realStations.map(s=>s.operator))].map(n=>`<option value="${esc(n)}" ${realFilters.network===n?'selected':''}>${n==='all'?'All networks':esc(n)}</option>`).join('')}</select><label class="switch-label"><input type="checkbox" id="public-available" ${realFilters.available?'checked':''}>Reported available</label><label class="switch-label"><input type="checkbox" id="public-compatible" ${realFilters.compatible?'checked':''}>Matches my EV</label><label class="switch-label"><input type="checkbox" id="public-fast" ${realFilters.fast?'checked':''}>CCS2 DC only</label></div></details><div class="live-feed-strip"><div><span class="feed-light ${liveConfigured?'connected':''}"></span><strong>${liveConfigured?'Live feed connected':'Live status not connected'}</strong><small id="live-feed-message">${esc(liveMessage)}</small></div><button aria-label="Refresh status" title="Refresh status" class="btn soft" data-action="refresh-live" ${liveBusy?'disabled':''}>${icon('refresh')}</button></div><div id="comparison-tray">${comparisonTray()}</div></section><div id="public-results">${publicResultsView()}</div></div><p class="public-boundary">Real public stations are operated independently. Demo wallet payments apply only to Community demo bookings.</p>`;}

function selectedPublicStation(list=realFiltered()){
 if(realSelected&&!list.some(s=>s.id===realSelected))realSelected=null;
 return realStations.find(s=>s.id===realSelected);
}
function publicListView(list){return `<div class="section-top"><h2>${list.length} ${view==='saved'?'saved public':'public'} location${list.length===1?'':'s'}</h2><button class="subtle-link" data-action="v5-rank">${realFilters.ranked?'Sort by distance':'Sort by reliability'}</button></div><div class="v5-origin"><small>${userPosition?'Distance from you':'Distance from central Bengaluru'} · straight line</small></div><div class="card-list">${list.length?list.map(publicStationCard).join(''):empty(realFilters.available?'No fresh available-connector reports.':'No matching public stations.',realFilters.available?'Unknown or stale status does not mean a charger is free. Clear this filter to see directory locations.':'Try another area or connector. Stations with unspecified connector variants are excluded by compatibility filters.',`<button class="btn primary" data-action="reset-public">Clear filters</button>`)}</div><div class="public-data-credit">${realStations.some(s=>s.placeId)?'Station data: Google Maps. Availability coverage varies by operator.':'Location data: Zeon and Shell operator directories. Reviewed '+STATION_REVIEW_DATE+'.'}<br>This is a selected directory, not every station in Bengaluru.</div>`;}
function publicMapCaption(s){return `<span>${icon('map')}${s?(s.placeId?'Google Places station coordinates':'Operator-listed station coordinates'):'Google’s map search results may differ from the filtered directory.'}</span><a href="${s?directionsUrl(s):'https://www.google.com/maps/search/?api=1&query=EV+charging+stations+Bengaluru'}" target="_blank" rel="noopener noreferrer">Open Google Maps ↗</a>`;}
function publicResultsView(){const list=realFiltered(),s=selectedPublicStation(list);return `<div class="explore-grid real-explore-grid"><section id="public-list-body" class="result-panel" aria-label="Public charging stations">${publicListView(list)}</section><section class="map-column real-map-column"><div id="public-map-heading" class="section-top">${mapHeader(s)}</div><div id="station-atlas" ${mapMode==='atlas'?'':'hidden'}>${atlasView(list)}</div><div id="google-shell" class="google-map-shell" ${mapMode==='google'?'':'hidden'}><iframe id="google-map" title="${s?'Google map of '+esc(s.name):'Google map of EV charging stations in Bengaluru'}" ${mapMode==='google'?'src':'data-src'}="${esc(googleMapUrl(s))}" width="100%" height="100%" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div id="public-map-caption" class="google-map-caption">${mapFoot(s)}</div><div id="public-map-details">${mapSummary(s)}</div></section></div>`;}

function publicStationCard(s){const status=availabilityState(s.connectors),distance=haversine(userPosition||BENGALURU,s);return `<article class="charger-card public-real-card ${realSelected===s.id?'selected':''}"><div class="card-top"><div class="charger-thumb cyan">${icon('charger')}</div><div class="card-title"><button data-action="select-real" data-id="${esc(s.id)}"><h3>${esc(s.name)}</h3></button><p>${icon('pin')}${esc(s.area)} · ${distance.toFixed(1)} km</p></div><button class="save-btn ${state.saved.includes(s.id)?'saved':''}" data-action="save-real" data-id="${esc(s.id)}" aria-label="${state.saved.includes(s.id)?'Unsave':'Save'} ${esc(s.name)}" aria-pressed="${state.saved.includes(s.id)}">${icon('heart')}</button></div><div class="real-connector-list">${s.connectors.length?s.connectors.map(c=>`<span>${esc(c.label)}${c.power!=null?' · '+c.power+' kW':''}${c.count!=null?' × '+c.count:''}</span>`).join(''):'<span>Connector details not supplied</span>'}</div><div class="availability-line ${status.kind}"><i class="dot ${status.kind==='available'?'':'amber'}"></i><b>${status.label}</b>${status.updatedAt?`<small>Provider update ${new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(status.updatedAt))} IST</small>`:'<small>Availability feed not supplied</small>'}</div>${reportLink(s)}<div class="card-bottom"><div class="real-price">Tariff: check operator<small>Listed connectors ≠ available bays</small></div><div class="real-card-buttons"><button class="btn soft" data-action="select-real" data-id="${esc(s.id)}">Map</button><a class="btn primary" href="${directionsUrl(s)}" target="_blank" rel="noopener noreferrer">Directions ${icon('arrow')}</a></div></div><div class="station-footer"><a class="station-source" href="${esc(s.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(s.sourceName)} ↗${s.sourceReviewedAt?' · checked '+s.sourceReviewedAt:''}</a><button class="compare-pick ${comparisonIds.includes(s.id)?'selected':''}" data-action="compare-toggle" data-id="${esc(s.id)}" aria-label="${comparisonIds.includes(s.id)?'Remove from comparison':'Compare'} ${esc(s.name)}" aria-pressed="${comparisonIds.includes(s.id)}">${icon(comparisonIds.includes(s.id)?'check':'plus')}${comparisonIds.includes(s.id)?'Selected':'Compare'}</button></div>${(s.attributions||[]).map(a=>a.url?`<small class="station-source">Data: <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.name)}</a></small>`:'').join('')}</article>`;}
function publicStationSummary(s){const status=availabilityState(s.connectors);return `<div class="station-detail-panel"><div class="eyebrow">${s.placeId?'GOOGLE MAPS':'OPERATOR LISTING'} · ${esc(s.operator)}</div><p>${esc(s.address)}</p><p>${esc(s.hours)}</p><div class="connector-pills">${s.amenities.map(a=>`<span>${esc(a)}</span>`).join('')}</div><div class="notice">${icon('info')}<div>${status.label}. Confirm pricing, access and connector compatibility in the operator’s app.</div></div><a class="btn secondary full-width" href="${esc(s.sourceUrl)}" target="_blank" rel="noopener noreferrer">View operator details ↗</a>${(s.attributions||[]).map(a=>a.url?`<p class="fine-print">Data attribution: <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.name)}</a></p>`:'').join('')}</div>`;}
function updatePublicResults(){
 const panel=document.querySelector('#public-list-body');if(!panel)return;
 const list=realFiltered(),s=selectedPublicStation(list);
 panel.innerHTML=publicListView(list);
 const atlas=document.querySelector('#station-atlas'),google=document.querySelector('#google-shell');
 if(atlas){atlas.hidden=mapMode!=='atlas';atlas.innerHTML=atlasView(list);}
 if(google)google.hidden=mapMode!=='google';
 const frame=document.querySelector('#google-map'),src=googleMapUrl(s);
 if(frame&&mapMode==='google'&&frame.getAttribute('src')!==src)frame.setAttribute('src',src);
 if(frame)frame.setAttribute('title',s?'Google map of '+s.name:'Google map of EV charging stations in Bengaluru');
 for(const [id,html] of [['#public-map-heading',mapHeader(s)],['#public-map-caption',mapFoot(s)],['#public-map-details',mapSummary(s)],['#comparison-tray',comparisonTray()]]){const el=document.querySelector(id);if(el)el.innerHTML=html;}
}
function syncPublicControls(){
 const controls={'public-search':realFilters.search,'public-connector':realFilters.connector,'public-network':realFilters.network,'public-available':realFilters.available,'public-compatible':realFilters.compatible,'public-fast':realFilters.fast};
 for(const [id,value] of Object.entries(controls)){const el=document.querySelector('#'+id);if(el){if(typeof value==='boolean')el.checked=value;else el.value=value;}}
 syncQuickChoices();
}
function comparisonStations(){comparisonIds=comparisonIds.filter(id=>realStations.some(s=>s.id===id));return comparisonIds.map(id=>realStations.find(s=>s.id===id));}
function comparisonTray(){const list=comparisonStations();if(!list.length)return '';return `<div class="comparison-tray"><div class="comparison-top"><strong>${list.length} of 3 selected</strong><button data-action="compare-clear" class="subtle-link">Clear</button></div><div class="comparison-chips">${list.map(s=>`<button data-action="compare-toggle" data-id="${esc(s.id)}" aria-label="Remove ${esc(s.name)} from comparison">${esc(s.name)} ${icon('close')}</button>`).join('')}</div><button class="btn primary full-width" data-action="compare-open" ${list.length<2?'disabled':''}>Compare chargers ${icon('arrow')}</button>${list.length<2?'<small>Select one more charger to compare.</small>':''}</div>`;}
function toggleComparison(id){if(!realStations.some(s=>s.id===id))return;if(comparisonIds.includes(id))comparisonIds=comparisonIds.filter(x=>x!==id);else {if(comparisonIds.length>=3){toast('Compare up to 3 chargers. Remove one to add another.');return;}comparisonIds.push(id);}updatePublicResults();}
function openComparison(){const list=comparisonStations();if(list.length<2){toast('Select at least 2 chargers to compare.');return;}
 const rows=[['Distance',s=>`${haversine(userPosition||BENGALURU,s).toFixed(1)} km <small>Straight line ${userPosition?'from you':'from central Bengaluru'}</small>`],['Connectors',s=>s.connectors.length?s.connectors.map(c=>`<div class="comparison-connector">${esc(c.label)}${c.power!=null?` <b>${c.power} kW</b>`:''}${c.count!=null?`<small>${c.count} listed connector${c.count===1?'':'s'}</small>`:''}</div>`).join(''):'Not supplied'],['Your EV',s=>s.connectors.some(c=>state.vehicle.connectors.includes(c.type))?'Matching connector listed <small>Confirm vehicle and operator requirements</small>':'No confirmed matching connector'],['Time to '+targetPercent()+'%',s=>{const t=chargeTime(s,state.vehicle,targetEnergy(state.vehicle,targetPercent()));return t?formatMinutes(t.minutes)+' <small>At '+t.kw+' kW · excludes taper and losses</small>':'No estimate'}],['Availability',s=>{const a=availabilityState(s.connectors);return `${a.label}${a.updatedAt?`<small>Provider update: ${new Date(a.updatedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</small>`:'<small>No live occupancy feed supplied</small>'}`}],['Tariff',()=> 'Check operator <small>Price not supplied</small>'],['Access',s=>esc(s.hours)],['Operator',s=>esc(s.operator)],['Directions',s=>`<a class="btn primary" href="${directionsUrl(s)}" target="_blank" rel="noopener noreferrer">Open Maps ${icon('arrow')}</a>`],['Source',s=>`<a href="${esc(s.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(s.sourceName)} ↗</a>${s.sourceReviewedAt?`<small>Checked ${s.sourceReviewedAt}</small>`:''}${(s.attributions||[]).map(a=>a.url?`<small><a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.name)}</a></small>`:'').join('')}`]];
 showModal('Find your better fit.','COMPARE CHARGERS',`<p class="comparison-intro">Compare ${list.length} locations for ${esc(state.vehicle.name)}. Listed power is a station rating; actual charging speed varies.</p><div class="comparison-scroll" role="region" aria-label="Charger comparison table" tabindex="0"><table class="comparison-table" style="--comparison-count:${list.length}"><caption>Charger details · swipe horizontally on small screens</caption><thead><tr><th scope="col">Your options</th>${list.map(s=>`<th scope="col">${esc(s.name)}<small>${esc(s.area)}</small></th>`).join('')}</tr></thead><tbody>${rows.map(([label,value])=>`<tr><th scope="row">${label}</th>${list.map(s=>`<td>${value(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="fine-print">Unknown availability does not mean free. Confirm access and pricing with the operator before travelling.</p><button class="btn secondary full-width receipt-close" data-action="close-modal">Back to chargers</button>`);
 modal.classList.add('comparison-modal');
}

function publicHelp(){return `<div class="notice">${icon('globe')}<div><strong>Bengaluru public charging is now separate from the demo.</strong> Google Maps uses actual coordinates from linked operator listings. The reviewed directory is not a live occupancy feed. Fresh availability appears only when Google Places returns timestamped connector counts; missing, future-dated or old data is shown as unknown or stale. Public stations cannot be booked or paid through the demo wallet.</div></div>`;}
function connectionInfo(){showModal('Connect live charger data.','LIVE FEED SETUP',`<div class="notice">${icon('info')}The real Bengaluru map and operator-listed locations work without a live feed.</div><p class="fine-print" style="font-size:12px">To receive current station data, enable Places API (New) in your Google Cloud project and configure its server API key as the Site secret <strong>GOOGLE_PLACES_API_KEY</strong>. API billing applies. Availability depends on whether each operator supplies it.</p><p class="fine-print">Never put a server API key into this HTML file or browser storage. No key is requested in this form.</p><a class="btn secondary full-width" href="https://developers.google.com/maps/documentation/places/web-service/get-api-key" target="_blank" rel="noopener noreferrer">Google Places setup guide ↗</a><button class="btn primary full-width receipt-close" data-action="close-modal">Continue with real station directory</button>`);}
async function loadLiveConfig(){if(!['http:','https:'].includes(location.protocol))return;try{const response=await fetch('/api/config',{credentials:'same-origin'});if(!response.ok)return;const config=await response.json();liveConfigured=Boolean(config.liveConfigured);routesConfigured=Boolean(config.routesConfigured);if(liveConfigured){liveMessage='Ready to fetch current Google Places data. Select Refresh status.';if(view==='explore'&&discoveryMode==='real')render();}}catch{}}
async function refreshLive(){if(liveBusy)return;if(!liveConfigured){connectionInfo();return;}liveBusy=true;liveMessage='Requesting current station data…';if(view==='explore'||view==='saved')render();try{const response=await fetch('/api/stations',{credentials:'same-origin',cache:'no-store'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Station feed unavailable.');if(!Array.isArray(data.stations))throw new Error('Station feed returned an invalid response.');realStations=data.stations;liveFetchedAt=data.fetchedAt;realSelected=null;realFilters.network='all';liveMessage=`${realStations.length} Google Places results. Only fresh provider counts are labelled available.`;toast('Station feed refreshed. Unknown status is not assumed free.');}catch(error){liveMessage='Refresh failed. Previously loaded listings remain; check the provider timestamp.';toast(error.message);}finally{liveBusy=false;if((view==='explore'||view==='saved')&&discoveryMode==='real')render();}}
function locatePublic(){if(!navigator.geolocation)return toast('Location is unavailable. Distances use central Bengaluru.');navigator.geolocation.getCurrentPosition(position=>{userPosition={lat:position.coords.latitude,lng:position.coords.longitude};const origin=document.querySelector('#public-origin');if(origin)origin.innerHTML=`<span class="origin-dot"></span><span><strong>Near your location</strong><small>Sorted by distance from you</small></span>${icon('pin')}`;updatePublicResults();toast('Distances now use your location. It is not saved or sent to our station feed.');},()=>toast('Location permission unavailable. Using central Bengaluru.'),{enableHighAccuracy:false,timeout:10000,maximumAge:60000});}
function handlePublicAction(action,id,btn){if(action==='quick-connector'){const mode=btn.dataset.connector;realFilters.connector=mode==='mine'?'all':mode;realFilters.compatible=mode==='mine';realFilters.fast=false;syncPublicControls();updatePublicResults();}else if(action==='compare-toggle'){toggleComparison(id);}else if(action==='compare-open'){openComparison();}else if(action==='compare-clear'){comparisonIds=[];updatePublicResults();}else if(action==='discovery-mode'){discoveryMode=btn.dataset.mode;render();}else if(action==='select-real'){realSelected=id;updatePublicResults();document.querySelector('.real-map-column')?.scrollIntoView?.({block:'nearest'});}else if(action==='map-overview'){realSelected=null;updatePublicResults();}else if(action==='save-real'){state.saved=state.saved.includes(id)?state.saved.filter(x=>x!==id):[...state.saved,id];persist();updatePublicResults();}else if(action==='refresh-live')refreshLive();else if(action==='locate-me')locatePublic();else if(action==='reset-public'){realFilters={search:'',connector:'all',fast:false,compatible:false,available:false,network:'all'};syncPublicControls();updatePublicResults();}else return false;return true;}
function syncQuickChoices(){document.querySelectorAll?.('[data-action="quick-connector"]').forEach(b=>{const id=b.dataset.connector;const active=id==='mine'?realFilters.compatible:!realFilters.compatible&&realFilters.connector===id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
function handlePublicChange(el){const fields={'public-connector':'connector','public-available':'available','public-compatible':'compatible','public-fast':'fast','public-network':'network'};const field=fields[el.id];if(!field)return false;realFilters[field]=['available','compatible','fast'].includes(field)?el.checked:el.value;syncQuickChoices();updatePublicResults();return true;}
Object.assign(paths,{sliders:'<path d="M4 7h16M4 17h16M8 4v6M16 14v6"/>',refresh:'<path d="M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 14 6M4 12a8 8 0 0 0 14 6"/>'});


let availabilitySignature='';
function expireAvailability(){const signature=realStations.map(s=>{const a=availabilityState(s.connectors);return s.id+a.kind+a.label}).join('|');if(signature!==availabilitySignature){availabilitySignature=signature;if(discoveryMode==='real'&&(view==='explore'||view==='saved'))updatePublicResults();}}

const ASSISTANT_STORAGE='chargehood-assistant-history-v1';
const ASSISTANT_PROMPTS=['Find a compatible charger nearby','Compare the lowest listed prices','How much energy do I need for my trip?','How are my demo chargers performing?'];
let assistantHistory=[],assistantOpen=false,assistantBusy=false,assistantConfigured=null,assistantNotice='';
function initializeAssistant(){if(!connected)try{const saved=JSON.parse(browserStore.getItem(ASSISTANT_STORAGE)||'[]');if(Array.isArray(saved))assistantHistory=saved.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string').slice(-40);}catch{}renderAssistant();if(typeof fetch==='function'&&['http:','https:'].includes(location.protocol))fetch('/api/config',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(c=>{if(c){assistantConfigured=Boolean(c.assistantConfigured);if(!assistantConfigured)assistantNotice='AI is unavailable until the Worker has an OPENAI_API_KEY secret.';}else assistantNotice='Connect this app to its Worker to use AI chat.';renderAssistant();}).catch(()=>{assistantNotice='Connect this app to its Worker to use AI chat.';renderAssistant();});else{assistantNotice='Connect this app to its Worker to use AI chat.';renderAssistant();}}
function saveAssistantHistory(){if(connected)return;try{browserStore.setItem(ASSISTANT_STORAGE,JSON.stringify(assistantHistory.slice(-40)));}catch{assistantNotice='Conversation history could not be saved in this browser.';}}
function assistantContext(){
 const v=state.vehicle,p=state.plan,trip=tripEstimate({capacity:v.capacity,percent:v.percent,consumption:v.consumption,distance:p.distance,reserve:p.reserve});
 const matchedDemo=new Set(filtered().map(c=>c.id)),matchedReal=new Set(realStations.filter(s=>publicStationMatches(s,realFilters,v)).map(s=>s.id));
 const real=realStations.map(s=>{const a=availabilityState(s.connectors);return {id:s.id,name:s.name,area:s.area,kind:'real public station',operator:s.operator,connectors:s.connectors.map(c=>({type:c.type,label:c.label,powerKw:c.power,count:c.count})),compatible:s.connectors.some(c=>v.connectors.includes(c.type)),matchesCurrentFilters:matchedReal.has(s.id),distanceKm:Number(haversine(userPosition||BENGALURU,s).toFixed(1)),pricePerKwh:null,availability:a.label,updatedAt:a.updatedAt};});
 const demo=state.chargers.map(c=>({id:c.id,name:c.name,area:c.area,kind:'fictional community demo charger',operator:c.host,connectors:[{type:c.connector,label:CONNECTORS[c.connector]||c.connector,powerKw:c.power}],compatible:v.connectors.includes(c.connector),matchesCurrentFilters:matchedDemo.has(c.id),distanceKm:Number.isFinite(c.distance)?c.distance:null,pricePerKwh:c.rate,paused:Boolean(c.paused),availability:c.paused?'Paused demo listing':'Demo listing; live availability not tracked'}));
 const stations=[...real,...demo];
 const owned=state.chargers.filter(c=>c.own),hostBookings=state.bookings.filter(b=>owned.some(c=>c.id===b.chargerId)),completed=hostBookings.filter(b=>b.status==='completed'),paid=completed.filter(b=>b.payment?.status==='paid');
 const hostPerformance={demoOnly:true,listingCount:owned.length,completedSessions:completed.length,upcomingReservations:hostBookings.filter(b=>b.status==='reserved').length,energySharedKwh:Number(completed.reduce((n,b)=>n+(Number(b.energy)||0),0).toFixed(2)),simulatedPaidReceiptsInr:Number(paid.reduce((n,b)=>n+bill(b.energy,b.rate).energyCost,0).toFixed(2)),listings:owned.map(c=>({id:c.id,name:c.name,area:c.area,powerKw:c.power,pricePerKwh:c.rate,paused:Boolean(c.paused),completedSessions:hostBookings.filter(b=>b.chargerId===c.id&&b.status==='completed').length}))};
 return {city:'Real public directory: Bengaluru. Fictional community demo listings: Coimbatore.',vehicle:{name:v.name,type:v.type,batteryKwh:v.capacity,batteryPercent:v.percent,consumptionKwhPer100Km:v.consumption,maxAcKw:v.maxAC,maxDcKw:v.maxDC,connectors:v.connectors},trip:{origin:p.origin||'Bengaluru',destination:p.destination||'',distanceKm:p.distance,reservePercent:p.reserve,energyNeededKwh:trip.journeyEnergy,estimatedRangeKm:trip.rangeKm,additionalChargeNeededKwh:trip.chargeNeeded,arrivalBatteryPercent:trip.arrivalPercent,minimumStops:trip.minimumStops},priceComparison:demo.filter(s=>!s.paused&&s.pricePerKwh!=null).sort((a,b)=>a.pricePerKwh-b.pricePerKwh).map(s=>({id:s.id,name:s.name,pricePerKwh:s.pricePerKwh})),hostPerformance,stations};
}
function renderAssistant(){const root=document.querySelector('#assistant-root');if(!root)return;const msgs=assistantHistory.map(m=>`<div class="assistant-message ${m.role}"><b>${m.role==='user'?'You':'Chargehood'}</b><p>${esc(m.content)}</p></div>`).join('');const latest=assistantHistory.at(-1);const cards=latest?.role==='assistant'?(latest.recommendationIds||[]).map(id=>{const s=assistantContext().stations.find(x=>x.id===id);if(!s)return '';return `<article class="assistant-card"><div><b>${esc(s.name)}</b><small>${esc(s.area)} · ${esc(s.connectors.map(c=>c.label).join(', ')||'Connector details unknown')}</small><small>${s.pricePerKwh==null?'Price: check operator':`₹${s.pricePerKwh}/kWh · demo listing`}${s.distanceKm!=null?` · ${s.distanceKm} km`:''}</small></div><button type="button" class="btn soft" data-action="assistant-station" data-id="${esc(s.id)}">View</button></article>`;}).join(''):'';
 root.innerHTML=`<button class="assistant-fab" ${assistantConfigured?"":"hidden"} type="button" data-action="assistant-open" aria-label="Open Chargehood AI assistant" aria-expanded="${assistantOpen}"><span aria-hidden="true">✦</span><span>Ask Chargehood AI</span></button>${assistantOpen?`<section class="assistant-panel" role="dialog" aria-label="Chargehood AI assistant"><header class="assistant-header"><div><b>Chargehood assistant</b><small>Charger and trip help</small></div><div><button type="button" data-action="assistant-clear" aria-label="Clear conversation">Clear</button><button type="button" data-action="assistant-close" aria-label="Close assistant">×</button></div></header><div class="assistant-messages" id="assistant-messages">${msgs}${cards?`<div class="assistant-cards">${cards}</div>`:''}${assistantBusy?'<div class="assistant-message"><b>Chargehood</b><p>Checking your app details…</p></div>':''}</div>${assistantHistory.length===0?`<div class="assistant-suggestions">${ASSISTANT_PROMPTS.map(p=>`<button type="button" data-action="assistant-prompt" data-prompt="${esc(p)}">${esc(p)}</button>`).join('')}</div>`:''}<p class="assistant-status" role="status">${esc(assistantNotice|| (assistantConfigured===false?'AI is not configured. Set OPENAI_API_KEY as a Worker secret.':assistantConfigured===null?'Connecting to the assistant…':'Vehicle, trip and charger details are sent to OpenAI when you chat. Recommendations are informational.'))}</p><form id="assistant-form"><input name="message" maxlength="1200" placeholder="Ask about chargers or your trip" aria-label="Message the assistant" ${assistantBusy?'disabled':''} required><button type="submit" ${assistantBusy?'disabled':''}>Send</button></form><small class="assistant-boundary">No bookings or payments are made in chat.</small></section>`:''}`;
 if(assistantOpen){const box=root.querySelector?.('#assistant-messages');if(box)box.scrollTop=box.scrollHeight;}
}
function toggleAssistant(open){assistantOpen=open;renderAssistant();if(open){const input=document.querySelector('#assistant-root input[name="message"]');input?.focus?.();}}
async function sendAssistantMessage(raw){const content=String(raw||'').trim();if(!content||assistantBusy)return;if(assistantConfigured===false){assistantNotice='AI is unavailable until the Worker has an OPENAI_API_KEY secret.';assistantOpen=true;renderAssistant();return;}assistantHistory.push({role:'user',content});assistantHistory=assistantHistory.slice(-40);saveAssistantHistory();assistantOpen=true;assistantBusy=true;assistantNotice='';renderAssistant();try{const response=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({messages:assistantHistory.slice(-12).map(m=>({role:m.role,content:m.content})),context:assistantContext()})});const data=await response.json();if(!response.ok){if(data.configured===false)assistantConfigured=false;throw new Error(data.error||'The assistant is unavailable.');}assistantHistory.push({role:'assistant',content:String(data.message||'I could not form a reply.').slice(0,2400),recommendationIds:Array.isArray(data.recommendationIds)?data.recommendationIds.slice(0,3):[]});assistantConfigured=true;}catch(error){assistantNotice=error.message||'Could not connect to the assistant. Check the Worker setup and try again.';}finally{assistantBusy=false;saveAssistantHistory();renderAssistant();}}
function openAssistantStation(id){const s=realStations.find(s=>s.id===id);if(s){discoveryMode='real';navigate('explore');realSelected=id;updatePublicResults();document.querySelector('.public-real-card.selected')?.scrollIntoView?.({behavior:'smooth',block:'center'});return;}if(state.chargers.some(c=>c.id===id)){discoveryMode='demo';selected=id;filters={...filters,kind:'all',vehicle:'all',compatible:false,search:''};navigate('explore');document.querySelector(`[data-action="select"][data-id="${CSS.escape(id)}"]`)?.scrollIntoView?.({behavior:'smooth',block:'center'});}}
setInterval(expireAvailability,30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')expireAvailability()});

// Deterministic recommendations: providers can interpret requests, never invent facts.
function localChargingIntent(query){
 const text=String(query).toLowerCase();
 const connector=/\b(?:ccs\s*2|dc fast)\b/.test(text)?'ccs2':/\b(?:type\s*2)\b/.test(text)?'type2':/\b(?:16\s*a|scooter)\b/.test(text)?'socket16':null;
 const cap=text.match(/(?:under|below|within|budget(?:\s+of)?(?:\s+is)?|up to|max(?:imum)?)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)/);
 const energy=text.match(/\b(\d+(?:\.\d+)?)\s*kwh\b/);
 const area=text.match(/\b(?:near|around|in)\s+(r\.?\s*s\.?\s*puram|saibaba colony|race course|gandhipuram|avanashi road|avinashi road|peelamedu|town hall|bengaluru)\b/)?.[1]??null;
 return {connector,maxPrice:cap?Math.min(50000,Number(cap[1])):null,energyKwh:energy?Math.min(200,Math.max(1,Number(energy[1]))):null,area,priority:/cheap|affordable|budget|low cost/.test(text)?'cheapest':/fast|quick/.test(text)?'fastest':'nearest'};
}
function rankDemoChargers(chargers,vehicle,intent){
 const energy=Number.isFinite(intent.energyKwh)?Math.min(200,Math.max(1,intent.energyKwh)):5;
 const area=String(intent.area??'').toLowerCase().replace(/[.\s]+/g,'');
 const results=chargers.filter(c=>!c.paused&&c.rate>0&&c.power>0&&vehicle.connectors.includes(c.connector)&&(!intent.connector||c.connector===intent.connector)&&(!area||(c.area??'').toLowerCase().replace(/[.\s]+/g,'').includes(area)))
  .map(c=>{const q=bill(energy,c.rate);const limit=c.connector==='ccs2'?vehicle.maxDC:vehicle.maxAC;return {charger:c,energy,total:q.total,minutes:Math.ceil(60*energy/Math.min(c.power,limit)),access:c.kind==='apartment'?'Host confirmation needed':'Check access with host'};})
  .filter(x=>Number.isFinite(x.minutes)&&(intent.maxPrice==null||x.total<=intent.maxPrice));
 const dist=x=>x.charger.distance??Infinity;
 const value=intent.priority==='cheapest'?x=>x.total:intent.priority==='fastest'?x=>x.minutes:dist;
 return results.sort((a,b)=>(value(a)-value(b)||dist(a)-dist(b)||a.total-b.total||String(a.charger.id).localeCompare(String(b.charger.id))));
}
function demoHostDemand(bookings,ownedIds,now=Date.now()){
 const threshold=now-28*86400000;
 const hours=[0,0,0,0,0,0];
 for(const booking of bookings){
  if(!ownedIds.includes(booking.chargerId)||booking.status!=='completed'||!Number.isFinite(booking.start)||booking.start<threshold||booking.start>now)continue;
  const istHour=new Date(booking.start+330*60000).getUTCHours();
  hours[Math.floor(istHour/4)]++;
 }
 const count=hours.reduce((a,b)=>a+b,0);
 return {count,hours,sufficient:count>=8};
}
function decodeRouteGeometry(encoded){
 if(typeof encoded!=='string'||!encoded.length||encoded.length>120000)return [];
 let i=0,lat=0,lng=0;const points=[];
 function next(){
  let value=0,shift=0,byte;
  do{if(i>=encoded.length||shift>30)throw new Error('Invalid route');byte=encoded.charCodeAt(i++)-63;if(byte<0||byte>63)throw new Error('Invalid route');value+=(byte&31)*2**shift;shift+=5;}while(byte>=32);
  return value%2?-(value+1)/2:value/2;
 }
 try{while(i<encoded.length){lat+=next();lng+=next();if(Math.abs(lat)>9000000||Math.abs(lng)>18000000)return [];points.push({lat:lat/100000,lng:lng/100000});}}catch{return [];}
 return points.length>1?points:[];
}
function routeChargerCandidates(points,stations,vehicle,roadKm,currentRange){
 if(points.length<2||!Number.isFinite(roadKm)||roadKm<=0||!Number.isFinite(currentRange)||currentRange<=0)return [];
 const length=(a,b)=>Math.hypot(111.195*(b.lat-a.lat),111.195*Math.cos((a.lat+b.lat)*Math.PI/360)*(b.lng-a.lng));
 const legs=points.slice(1).map((b,i)=>length(points[i],b));
 const sum=legs.reduce((a,b)=>a+b,0);
 if(sum<=0)return [];
 const candidates=[];
 for(const station of stations){
  if(!Number.isFinite(station.lat)||!Number.isFinite(station.lng)||!station.connectors?.some(c=>vehicle.connectors.includes(c.type)))continue;
  let closest=Infinity,along=0,prior=0;
  for(let i=0;i<legs.length;i++){
   const a=points[i],b=points[i+1],k=111.195*Math.cos(station.lat*Math.PI/180);
   const x=(b.lng-a.lng)*k,y=(b.lat-a.lat)*111.195,sx=(station.lng-a.lng)*k,sy=(station.lat-a.lat)*111.195;
   const t=x||y?Math.max(0,Math.min(1,(sx*x+sy*y)/(x*x+y*y))):0;
   const offset=Math.hypot(sx-x*t,sy-y*t);
   if(offset<closest){closest=offset;along=(prior+legs[i]*t)*roadKm/sum;}
   prior+=legs[i];
  }
  if(closest<=3&&along+closest<=currentRange)candidates.push({station,alongKm:along,offsetKm:closest});
 }
 return candidates.sort((a,b)=>(b.alongKm-a.alongKm)||(a.offsetKm-b.offsetKm)).slice(0,3);
}

// Showcase-only matching: sample distances and listed rates, never live dispatch.
function sosDemoMatches(chargers,vehicle,percent,energy=5){
 if(!Number.isFinite(percent)||percent<0||percent>100||!Number.isFinite(energy)||energy<=0||energy>200||!Number.isFinite(vehicle.capacity)||vehicle.capacity<=0||!Number.isFinite(vehicle.consumption)||vehicle.consumption<=0)return [];
 const theoreticalKm=vehicle.capacity*percent/vehicle.consumption;
 const screenKm=theoreticalKm*.5;
 return rankDemoChargers(chargers.filter(c=>c.kind!=='public'&&!c.own&&Number.isFinite(c.distance)&&c.distance>=0&&c.distance<=screenKm),vehicle,{energyKwh:energy,priority:'nearest'});
}
function reverseDemoOffers(chargers,vehicle,{connector,energyKwh,maxPrice,area}){
 if(!Number.isFinite(energyKwh)||energyKwh<1||energyKwh>200||!Number.isFinite(maxPrice)||maxPrice<=0||!vehicle.connectors.includes(connector))return [];
 return rankDemoChargers(chargers.filter(c=>c.kind!=='public'),vehicle,{connector,energyKwh,maxPrice,area,priority:'cheapest'});
}

function openAssistant(mode=discoveryMode,query='',excluded=''){
 stopShowcaseVoice();assistantRequest++;
 showModal('Ask Chargehood','CHARGING ASSISTANT',`<form id="finder-form">
 <label class="field">What do you need?<input id="assistant-query" name="query" maxlength="280" value="${esc(query)}" placeholder="Type 2, under ₹100 for 5 kWh" required></label>
 <label class="field">Search in <select name="mode"><option value="real" ${mode==='real'?'selected':''}>Bengaluru public directory</option><option value="demo" ${mode==='demo'?'selected':''}>Coimbatore community demo</option></select></label>
 <input type="hidden" name="excluded" value="${esc(excluded)}">
 <p class="fine-print">Offline matching is on. Try a connector, a budget and a kWh amount.</p>
 <div class="session-buttons"><button class="btn primary" type="submit">Find matches</button><button class="btn secondary" type="button" data-action="assistant-voice">Use voice</button></div>
 <button class="subtle-link receipt-close" type="button" data-action="assistant-example">Try a sample request</button>
 <p class="fine-print">Voice recognition depends on your browser and may use its speech service. Only submit a request you want processed.</p>
 <p id="assistant-status" class="fine-print" role="status"></p><div id="assistant-results"></div>
 </form>`);
}
async function requestShowcase(path,body){
 const response=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(16000)});
 const result=await response.json();
 if(!response.ok)throw new Error(typeof result?.error==='string'?result.error:'The provider could not complete this request.');
 return result;
}
async function submitAssistant(form){
 const fd=new FormData(form),query=String(fd.get('query')||'').trim(),demo=fd.get('mode')==='demo',excluded=String(fd.get('excluded')||'');
 const status=document.querySelector('#assistant-status'),results=document.querySelector('#assistant-results');
 if(!query||query.length>280){status.textContent='Enter a request of up to 280 characters.';return;}
 let intent=localChargingIntent(query),source='Offline matching';
 const token=++assistantRequest;results.innerHTML='';
 if(token!==assistantRequest||!modal.open)return;
 const garage=state.vehicle;
 status.textContent=`${source}. Matched against ${garage.name}.${intent.maxPrice!=null?' Budget treated as a total session cap.':''}`;
 if(demo){
  const options=rankDemoChargers(state.chargers.filter(c=>c.id!==excluded),garage,intent).slice(0,4);
  results.innerHTML=options.length?`<div class="assistant-results">${options.map(({charger:c,total,energy,minutes,access})=>`<article><strong>${esc(c.name)}</strong><small>${esc(c.area)} · ${esc(CONNECTORS[c.connector])} · ${c.power} kW</small><small>${money(total)} for ${energy} kWh incl. demo fee · ~${minutes} min</small><small>${esc(access)} · Demo data</small><button class="btn secondary" type="button" data-action="book" data-energy="${energy}" data-id="${esc(c.id)}">Check demo slots</button></article>`).join('')}</div>`:empty('No demo matches.','Try a broader neighbourhood, budget or a connector from your garage.');
  return;
 }
 const scope=String(intent.area||'').toLowerCase().trim();
 const compatible=s=>s.connectors.filter(c=>garage.connectors.includes(c.type)&&(!intent.connector||intent.connector===c.type));
 const power=s=>Math.max(0,...compatible(s).map(c=>c.power??0));
 const coordinate=userPosition||BENGALURU;
 const options=realStations.filter(s=>compatible(s).length&&(!scope||scope==='bengaluru'||`${s.name} ${s.area} ${s.address}`.toLowerCase().includes(scope)))
  .sort((a,b)=>(intent.priority==='fastest'?power(b)-power(a):0)||haversine(coordinate,a)-haversine(coordinate,b)).slice(0,4);
 const note=intent.maxPrice!=null||intent.priority==='cheapest'?'<p class="fine-print">Operator prices aren’t supplied. These are nearby compatible options, not verified budget matches.</p>':'';
 results.innerHTML=note+(options.length?`<div class="assistant-results">${options.map(s=>`<article><strong>${esc(s.name)}</strong><small>${haversine(coordinate,s).toFixed(1)} km straight-line · ${esc(availabilityState(compatible(s)).label)}</small><small>Tariff not supplied. Verify with the operator.</small><a class="btn secondary" href="${directionsUrl(s)}" target="_blank" rel="noopener noreferrer">Directions ↗</a></article>`).join('')}</div>`:empty('No verified connector matches.','Try a broader area or check your vehicle’s charging profile.'));
}
function stopShowcaseVoice(){if(voiceRecognition){const speech=voiceRecognition;voiceRecognition=null;try{speech.abort();}catch{}}}
function startShowcaseVoice(){
 const status=document.querySelector('#assistant-status');
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){status.textContent='Voice recognition is unavailable here. Type your request or try the showcase example.';return;}
 stopShowcaseVoice();
 try{
  const speech=new Speech();voiceRecognition=speech;speech.lang='en-IN';speech.interimResults=false;
  speech.onresult=e=>{if(voiceRecognition!==speech)return;const input=document.querySelector('#assistant-query');if(input)input.value=String(e.results[0][0].transcript||'').slice(0,280);status.textContent='Review the transcript, then select Find matches.';};
  speech.onerror=()=>{if(voiceRecognition===speech)status.textContent='Voice was unavailable. You can still type your request.';};
  speech.onend=()=>{if(voiceRecognition===speech)voiceRecognition=null;};
  speech.start();status.textContent='Listening…';
 }catch{status.textContent='Could not start voice recognition. You can still type your request.';}
}
function canReviewDemoAccess(booking,charger){
 return booking?.status==='reserved'&&booking.accessStatus==='pending'&&(charger?.own||charger?.id==='c2');
}
function reviewDemoAccess(id){
 const booking=state.bookings.find(b=>b.id===id);
 const charger=state.chargers.find(c=>c.id===booking?.chargerId);
 if(!canReviewDemoAccess(booking,charger))return;
 navigate('host');
 showModal('Review driver entry','HOST VIEW · APARTMENT DEMO',`<div class="modal-charger"><div class="charger-thumb">${icon('home')}</div><div><h3>${esc(booking.chargerName||charger.name)}</h3><p>${formatSlot(booking)} IST · ${booking.duration*60} min</p></div></div><p><strong>What the driver will see:</strong> ${esc(charger.access||'No entry instructions listed.')}</p><p class="fine-print">You are playing the host in this demo. No real person is contacted and no charger is controlled.</p><div class="session-buttons"><button class="btn primary" data-action="approve-demo-access" data-return-to-driver="yes" data-id="${esc(id)}">Confirm &amp; return to driver</button><button class="btn secondary" data-action="decline-demo-access" data-return-to-driver="yes" data-id="${esc(id)}">Decline &amp; return to driver</button></div>`);
}
function accessStatusView(b,c,hostMode){
 if(!b.accessStatus||(b.status==='cancelled'&&b.accessStatus!=='declined'))return '';
 const label=b.accessStatus==='confirmed'?'Host confirmed demo entry':b.accessStatus==='declined'?'Demo entry not approved':'Demo slot held · host entry confirmation pending';
 return `<p><strong>${label}</strong>${b.accessStatus==='confirmed'&&c?.access?' · '+esc(c.access):''}</p>${hostMode&&b.status==='reserved'&&b.accessStatus==='pending'?`<div class="session-buttons"><button class="btn primary" data-action="approve-demo-access" data-id="${esc(b.id)}">Confirm demo entry</button><button class="btn secondary" data-action="decline-demo-access" data-id="${esc(b.id)}">Decline demo entry</button></div>`:!hostMode&&b.accessStatus==='declined'?`<button class="btn secondary" data-action="find-demo-backup" data-id="${esc(b.chargerId)}">Find a backup</button>`:''}`;
}
function demandView(owned){
 const trend=demoHostDemand(state.bookings,owned.map(c=>c.id));
 const sample=!trend.sufficient;
 const bins=sample?[0,1,3,4,6,3]:trend.hours,max=Math.max(...bins,1);
 return `<section class="showcase-demand"><div class="eyebrow">HOST INSIGHTS</div><h2>When might demand peak?</h2><p>${sample?'Illustrative sample forecast. Your browser has '+trend.count+' completed host session'+(trend.count===1?'':'s')+'; at least 8 are needed for a pattern.':'Estimated demand pattern based on '+trend.count+' completed local sessions over the last 28 days.'} Not live availability.</p><div class="demand-bars">${bins.map((n,i)=>`<div><strong>${n}</strong><span class="demand-bar" style="--bar:${Math.round(100*n/max)}%"></span><small>${String(i*4).padStart(2,'0')}:00</small></div>`).join('')}</div><small>Session starts grouped into 4-hour windows (IST)</small></section>`;
}
async function fetchRoadRoute(btn){
 const form=document.querySelector('#planner-form'),status=document.querySelector('#route-status');
 if(!routesConfigured){status.textContent='Google Routes is not connected. Use the manual distance or check your trip in Maps.';return;}
 const f=new FormData(form),origin=String(f.get('origin')||'').trim(),destination=String(f.get('destination')||'').trim();
 if(!origin||!destination){status.textContent='Enter both a start and destination first.';return;}
 const token=++routeRequest;btn.disabled=true;status.textContent='Getting road distance from Google Routes…';
 try{
  const result=await requestShowcase('/api/route',{origin,destination});
  if(token!==routeRequest||view!=='planner'||!form.isConnected)return;
  const current=new FormData(form);
  if(origin!==String(current.get('origin')||'').trim()||destination!==String(current.get('destination')||'').trim()){status.textContent='Locations changed. Request the route again.';return;}
  if(!Number.isFinite(result.distanceKm)||result.distanceKm<1||result.distanceKm>3000)throw new Error('Route distance must be between 1 and 3000 km for this planner.');
  const reserve=Number(current.get('reserve'));
  if(!Number.isFinite(reserve)||reserve<5||reserve>50)throw new Error('Use an arrival reserve between 5% and 50%.');
  activeRoute={origin,destination,distanceKm:Math.ceil(result.distanceKm),durationMinutes:result.durationMinutes,points:decodeRouteGeometry(result.encodedPolyline)};
  form.elements.distance.value=activeRoute.distanceKm;
  state.plan={distance:activeRoute.distanceKm,reserve,origin,destination};persist();
  document.querySelector('#trip-result').innerHTML=tripResult();
  status.textContent=`Road distance: ${activeRoute.distanceKm} km · ~${Math.round(result.durationMinutes)} min driving.${activeRoute.points.length?'':' No route geometry was returned.'}`;
 }catch(error){if(token===routeRequest&&form.isConnected)status.textContent=error.message||'Route lookup failed. Use manual distance.';}
 finally{btn.disabled=false;}
}
function routeCandidatesView(estimate){
 const {points,distanceKm,durationMinutes}=activeRoute;
 const candidates=routeChargerCandidates(points,realStations,state.vehicle,distanceKm,estimate.rangeKm);
 return `<div class="showcase-demand"><div class="eyebrow">GOOGLE ROUTES • ${distanceKm} KM · ~${Math.round(durationMinutes)} MIN</div><h2>Compatible stops to verify</h2><p>Ranked by progress within estimated range, within 3 km straight-line of the route. Detours, station coverage, and current access aren’t guaranteed.</p><div class="assistant-results">${candidates.map(({station:s,alongKm,offsetKm})=>`<article><strong>${esc(s.name)}</strong><small>About ${Math.round(alongKm)} km into route · ${offsetKm.toFixed(1)} km from route line</small><small>${esc(availabilityState(s.connectors.filter(c=>state.vehicle.connectors.includes(c.type))).label)}</small><a class="btn secondary" href="${directionsUrl(s)}" target="_blank" rel="noopener noreferrer">Verify directions ↗</a></article>`).join('')||'<p>No compatible stops in the current Bengaluru directory were found within the estimated range. Check Maps before relying on this trip.</p>'}</div></div>`;
}
function handleShowcaseAction(action,id,btn){
 if(action==='innovation')openInnovation();
 else if(action==='charge-sos')openSOS();
 else if(action==='reverse-market')openReverseMarket();
 else if(action==='charging-autopilot'){closeModal();navigate('planner');}
 else if(action==='assistant')openAssistant();
 else if(action==='assistant-example'){openAssistant('demo','Find Type 2 near Saibaba Colony under ₹100 for 5 kWh');}
 else if(action==='assistant-voice')startShowcaseVoice();
 else if(action==='fetch-road-route')fetchRoadRoute(btn);
 else if(action==='find-demo-backup')openAssistant('demo','Find a compatible nearby charger',id);
 else if(action==='review-demo-access')reviewDemoAccess(id);
 else if(action==='approve-demo-access'||action==='decline-demo-access'){
  const booking=state.bookings.find(b=>b.id===id);
  const charger=state.chargers.find(c=>c.id===booking?.chargerId);
  if(view!=='host'||!canReviewDemoAccess(booking,charger))return true;
  booking.accessStatus=action==='approve-demo-access'?'confirmed':'declined';
  if(booking.accessStatus==='declined')booking.status='cancelled';
  persist();
  if(btn.dataset.returnToDriver==='yes'){closeModal();navigate('bookings');}
  else render();
  toast(booking.accessStatus==='confirmed'?'Demo entry confirmed.':'Demo entry declined. The slot was released.');
 }else return false;
 return true;
}


function innovationStrip(){return `<div class="innovation-buttons"><button data-action="charge-sos">${icon('bolt')}ChargeSOS</button><button data-action="v5-deadline">${icon('clock')}Charge by deadline</button><button data-action="innovation">Chargehood Labs ${icon('arrow')}</button></div>`;}
function openInnovation(){showModal('Explore charging tools','CHARGEHOOD LABS',`<div class="assistant-results"><article><strong>ChargeSOS</strong><small>Screen nearby fictional hosts against a low-battery scenario.</small><button class="btn sos-launch" data-action="charge-sos">Try emergency matching</button></article><article><strong>Reverse marketplace</strong><small>Post a charging budget and compare simulated host offers.</small><button class="btn secondary" data-action="reverse-market">Request a charge</button></article><article><strong>Charging Autopilot</strong><small>Estimate trip energy, arrival reserve and charging costs from your garage profile.</small><button class="btn secondary" data-action="charging-autopilot">Open trip planner</button></article></div><p class="fine-print">Community tools run locally with fictional listings. No host is contacted or dispatched.</p>`);}
function openSOS(){showModal('Low battery? Find a little power.','CHARGESOS · SIMULATION',`<p class="sos-warning">In a real low-battery emergency, stop somewhere safe and contact roadside assistance. This demo does not dispatch help or establish that a charger is reachable.</p><form id="sos-form"><div class="form-grid"><label class="field">Sample battery (%)<input name="percent" type="number" min="0" max="100" value="3" required></label><label class="field">Energy requested (kWh)<input name="energy" type="number" min="1" max="200" value="5" required></label></div><p class="fine-print">Using ${esc(state.vehicle.name)} and fictional Coimbatore distances. A 50% theoretical-range screening margin is illustrative only.</p><button class="btn sos-launch" type="submit">Find sample rescue hosts</button><div id="sos-results" aria-live="polite"></div></form>`);}
function submitSOS(form){const fd=new FormData(form),percent=Number(fd.get('percent')),energy=Number(fd.get('energy'));const matches=sosDemoMatches(state.chargers,state.vehicle,percent,energy).slice(0,4);document.querySelector('#sos-results').innerHTML=matches.length?`<p class="fine-print">${matches.length} sample host${matches.length===1?'':'s'} within the illustrative distance screen. Access, hours and availability are not confirmed.</p><div class="assistant-results">${matches.map(({charger:c,total,minutes})=>`<article><strong>${esc(c.name)}</strong><small>${c.distance} km sample distance · ${esc(CONNECTORS[c.connector])}</small><small>${money(total)} estimate · ~${minutes} min charging</small><button type="button" class="btn secondary" data-action="book" data-energy="${energy}" data-id="${esc(c.id)}">Check demo booking slots</button></article>`).join('')}</div>`:empty('No sample host matches.','Do not assume you can continue driving. In reality, contact roadside assistance.');}
function openReverseMarket(){showModal('Let chargers come to you.','REVERSE MARKETPLACE · SIMULATION',`<form id="reverse-form"><div class="form-grid"><label class="field full">Connector<select name="connector">${state.vehicle.connectors.map(c=>`<option value="${esc(c)}">${esc(CONNECTORS[c]||c)}</option>`).join('')}</select></label><label class="field">Energy (kWh)<input type="number" name="energy" min="1" max="200" value="5" required></label><label class="field">Total budget (₹)<input type="number" name="budget" min="1" max="50000" value="100" required></label><label class="field full">Neighbourhood (optional)<input name="area" maxlength="60" placeholder="e.g. R.S. Puram"></label></div><button class="btn primary" type="submit">Generate sample host offers</button><p class="fine-print">Offers are generated locally using listed host rates, including the 8% demo fee. No request is broadcast; no host has accepted.</p><div id="reverse-results" aria-live="polite"></div></form>`);}
function submitReverse(form){const fd=new FormData(form),offers=reverseDemoOffers(state.chargers,state.vehicle,{connector:fd.get('connector'),energyKwh:Number(fd.get('energy')),maxPrice:Number(fd.get('budget')),area:fd.get('area')});document.querySelector('#reverse-results').innerHTML=offers.length?`<p class="fine-print">${offers.length} simulated offer${offers.length===1?'':'s'}, ranked by total price. The booking uses your requested energy as a cap.</p><div class="assistant-results">${offers.map(({charger:c,total,minutes,energy},i)=>`<article><strong>${esc(c.name)}${i===0?' · Lowest estimate':''}</strong><small>${esc(c.area)} · ${c.power} kW · ~${minutes} min</small><small>${money(total)} estimated total including fee</small><button type="button" class="btn secondary" data-action="book" data-energy="${energy}" data-id="${esc(c.id)}">Check demo slots</button></article>`).join('')}</div>`:empty('No sample offers match.','Try increasing the budget or choosing another compatible connector.');}

// Charge targets are shared across discovery modes. The garage battery stays manual.
function targetPercent(){
 const current=state.vehicle.percent;
 return Math.min(100,Math.max(current+1,Number(state.target)||Math.max(80,current+10)));
}
function targetBanner(){
 const v=state.vehicle,t=targetPercent(),energy=targetEnergy(v,t);
 return `<section class="target-banner" aria-label="Charging goal">
   <button class="target-vehicle" data-action="nav" data-view="garage" title="Edit vehicle in My garage">
     <span>${icon(v.type==='scooter'?'scooter':'car')}</span>
     <span><small>${esc(v.name)} ${icon('chevron')}</small><b>${v.percent}% <em>now</em></b></span>
   </button>
   <div class="target-meter"><label for="charge-target">Charge target <output id="goal-percent" for="charge-target">${t}%</output></label>
    <input type="range" id="charge-target" min="${Math.min(100,v.percent+1)}" max="100" value="${t}" style="--fill:${goalFill(t)}%" ${v.percent>=99?'disabled':''}></div>
   <div class="target-stats"><span>Energy needed<b id="goal-energy">${energy} kWh</b></span><span>Est. range added<b id="goal-range">+${Math.round(100*energy/v.consumption)} km</b></span></div>
   <button class="goal-go" data-action="${energy?'goal-options':'nav'}" data-view="garage">${energy?'Compare times':'Update battery'} ${icon('arrow')}</button>
 </section>`;
}
function goalFill(t){
 const min=state.vehicle.percent+1;
 return min>=100?100:100*(t-min)/(100-min);
}
function updateTarget(input){
 state.target=Number(input.value);
 const t=targetPercent(),energy=targetEnergy(state.vehicle,t);
 input.style.setProperty('--fill',goalFill(t)+'%');
 document.querySelector('#goal-percent').textContent=t+'%';
 document.querySelector('#goal-energy').textContent=energy+' kWh';
 document.querySelector('#goal-range').textContent='+'+Math.round(100*energy/state.vehicle.consumption)+' km';
 if(discoveryMode==='real'){
  const list=realFiltered(),s=selectedPublicStation(list);
  document.querySelector('#station-atlas').innerHTML=atlasView(list);
  document.querySelector('#public-map-caption').innerHTML=mapFoot(s);
  if(s)document.querySelector('#public-map-details').innerHTML=mapSummary(s);
 }
}
function formatMinutes(m){
 return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
}
function stationTime(s){
 const v=state.vehicle;
 const connectors=s.connectors.filter(c=>(!realFilters.available||availabilityState([c]).kind==='available')&&(realFilters.connector==='all'||realFilters.connector===c.type)&&(!realFilters.fast||c.type==='ccs2'));
 return chargeTime({connectors},v,targetEnergy(v,targetPercent()));
}
function goalOptions(sort='time'){
 const real=discoveryMode==='real',v=state.vehicle,energy=targetEnergy(v,targetPercent());
 const candidates=(real?realFiltered():filtered()).map(s=>{
   const time=real?stationTime(s):chargeTime(s,v,energy);
   if(!time)return null;
   if(real)return {s,...time};
   const duration=slotSizes(s).find(h=>h*60>=time.minutes);
   if(!duration||s.paused)return null;
   const slot=nextSlot(s,duration);
   if(!slot)return null;
   const start=slotStart(slot.date,slot.hour);
   return {s,...time,cost:bill(energy,s.rate).total,start,finish:start+time.minutes*60000};
 }).filter(Boolean);
 const metric=real?'minutes':({cost:'cost',finish:'finish'}[sort]||'minutes');
 candidates.sort((a,b)=>a[metric]-b[metric]||a.minutes-b.minutes||(real?0:a.cost-b.cost));
 showModal(`${v.percent}% → ${targetPercent()}%`,'CHARGING ESTIMATES',`
   <div class="goal-summary"><b>${esc(v.name)} · ${energy} kWh</b><p>${real?'Bengaluru · matching public stations. Check pricing and availability with the operator.':'Coimbatore demo · prices include the 8% fee. Only single slots available in the next week are shown.'}</p></div>
   ${real?'':`<div class="goal-sort">${['time','cost','finish'].map(k=>`<button data-action="goal-options" data-id="${k}" aria-pressed="${k===sort}">${k==='time'?'Fastest':k==='cost'?'Lowest total':'Finish first'}</button>`).join('')}</div>`}
   <div class="goal-list">${candidates.map(({s,minutes,kw,type,cost,start,finish})=>`
    <button data-action="${real?'goal-pin':'book'}" data-id="${esc(s.id)}" data-energy="${energy}">
     <span><b>${esc(s.name)}</b><small>${CONNECTORS[type]} · ${kw} kW on your EV</small>${real?'':`<small>${sort==='finish'?'Finish ~'+formatSlot({start:finish}):'Next '+formatSlot({start})} IST</small>`}</span>
     <span><b>${formatMinutes(minutes)}</b><small>${real?'View on map':money(cost)}</small></span>${icon('chevron')}
    </button>`).join('')||empty('No matching estimates.','Try different filters, a smaller goal or check your vehicle in My garage.')}</div>
   <p class="fine-print">Uses your current filters and garage power limits. Times assume constant power and exclude taper, losses, driving and waiting.</p>`);
}
function handlePlanAction(action,id){
 switch(action){
  case 'goal-options': goalOptions(id||state.profile.sort);break;
  case 'goal-pin': closeModal();realSelected=id;updatePublicResults();document.querySelector('.real-map-column')?.scrollIntoView?.({block:'nearest'});break;
  case 'slot-next': selectNextSlot();break;
  case 'calendar': downloadCalendar(id);break;
  case 'show-list': document.querySelector('.discovery-controls').scrollIntoView({block:'start'});document.querySelector('#public-search').focus({preventScroll:true});break;
  case 'map-mode': mapMode=id;updatePublicResults();break;
  default:return false;
 }
 return true;
}
function downloadCalendar(id){
 const b=state.bookings.find(x=>x.id===id&&x.status==='reserved'&&x.accessStatus!=='pending');
 if(!b)return;
 const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const escapeField=s=>String(s).replace(/[\\,;]/g,'\\$&').replace(/[\r\n]+/g,'\\n');
 const reminder=state.profile.reminder;
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chargehood//Demo//EN','BEGIN:VEVENT',
   'UID:'+escapeField(b.id)+'@chargehood.demo','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(b.start),'DTEND:'+stamp(b.end),
   'SUMMARY:Chargehood demo - '+escapeField(b.chargerName),'DESCRIPTION:Simulated charging slot. No real reservation.',
   ...(reminder?['BEGIN:VALARM',`TRIGGER:-PT${reminder}M`,'ACTION:DISPLAY',`DESCRIPTION:Demo charge in ${reminder} minutes`,'END:VALARM']:[]),'END:VEVENT','END:VCALENDAR',''];
 // Calendar lines fold at 75 octets, including the continuation space.
 const encoder=new TextEncoder();
 const fold=line=>{
  let size=0,result='';
  for(const ch of line){
   const bytes=encoder.encode(ch).length;
   if(size+bytes>75){result+='\r\n ';size=1;}
   size+=bytes;result+=ch;
  }
  return result;
 };
 const url=URL.createObjectURL(new Blob([rows.map(fold).join('\r\n')],{type:'text/calendar;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='Chargehood-demo.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function nextSlot(c,duration){
 const now=Date.now();
 for(let i=0;i<8;i++){
  const date=istDate(new Date(now+i*86400000));
  const hours=openSlots(c,busy5(),date,duration,now);
  if(hours.length)return {date,hour:hours[0]};
 }
 return null;
}
function selectNextSlot(){
 const c=state.chargers.find(x=>x.id===currentBooking);
 const slot=nextSlot(c,Number(document.querySelector('#booking-duration').value));
 if(!slot){document.querySelector('#booking-error').textContent='No openings in the next week. Choose another date.';return;}
 document.querySelector('#booking-date').value=slot.date;
 updateQuote(slot.hour);
 document.querySelector('#booking-error').textContent='';
}
function reservedEnergy(c,duration){
 const plan=bookingEnergy(c,duration);
 if(bookingGoal){
  plan.goalKwh=bookingGoal;
  plan.energyLimit=Math.min(bookingGoal,plan.energyLimit);
 }
 return plan;
}
function updateQuote(preferredHour){
 const c=state.chargers.find(x=>x.id===currentBooking),size=document.querySelector('#booking-duration');
 if(!c||!size)return;
 const duration=Number(size.value),select=document.querySelector('#booking-hour');
 const hours=openSlots(c,busy5(),document.querySelector('#booking-date').value,duration);
 const selectedHour=preferredHour??Number(select.value);
 select.innerHTML=hours.map(h=>`<option value="${h}" ${selectedHour===h?'selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('')||'<option value="">No slots</option>';
 select.disabled=!hours.length;
 const {energyLimit,power}=reservedEnergy(c,duration);
 document.querySelector('#booking-confirm').disabled=!hours.length||!energyLimit;
 const info=bookingGoal?`Target ${bookingGoal} kWh · ${energyLimit<bookingGoal?'Limited to '+energyLimit+' kWh by the slot or garage battery.':'~'+formatMinutes(Math.ceil(60*energyLimit/power))+' of charging.'}`:'';
 document.querySelector('#slot-status').textContent=!energyLimit?'Your battery is full. Update it in My garage.':hours.length?`${hours.length} open start time${hours.length===1?'':'s'} · IST. ${info}`:'No openings for this duration. Change the date or find the next slot.';
 document.querySelector('#booking-quote').innerHTML=quoteView(energyLimit,c.rate,true);
 document.querySelector('#v5-queue').innerHTML=claimId||deadlinePick?'':queueControls(c,document.querySelector('#booking-date').value,duration);
 updateSeries5();
}

// Schematic backdrop only. Pin positions use directory coordinates, independent of the artwork.
function cityArt(){
 const roads=[
 'M-40 125 Q95 155 195 232 T328 299 L401 340 499 362 628 362 761 326 940 279',
 'M-20 405 L100 400 191 380 271 392 347 370 426 382 540 415 701 420 760 448 919 454',
 'M52 543 L130 460 192 431 300 412 353 393 390 315 442 256 450 176 525 87 578 -30',
 'M314 544 L326 471 347 419 348 365 316 310 279 225 258 146 186 -11',
 'M178 530 L223 445 206 352 239 284 332 252 455 269 543 300 599 348 608 405 558 465 477 511 448 540',
 'M-15 302 L113 324 207 339 278 354 340 353 389 360 465 353 501 310 558 193 641 134 687 94 748 -20',
 'M393 532 L383 440 363 406 365 363 420 310 471 285 563 273 637 233 725 205 945 206',
 'M921 42 L800 96 719 160 621 167 542 137 467 143 385 172 263 188 183 244 127 310 107 419 96 548',
 'M36 -20 L63 74 164 117 218 123 337 112 393 97 451 48 472 -10',
 'M740 539 L709 473 643 426 630 368 677 294 757 244 806 187 812 120 781 -10',
 'M260 536 L284 455 281 386 284 332 351 301 433 315 518 380 567 510',
 'M-5 200 L68 227 154 226 245 241 309 239 367 213 438 197 553 206 625 252 650 302 728 365 889 386',
 'M-10 456 L111 434 172 464 238 479 307 477 414 463 474 464 599 497 728 485 855 419 927 414',
 'M874 -10 L859 81 867 165 820 262 827 356 834 414 813 532'
 ];
 const lines=roads.map(d=>`<path d="${d}"/>`).join('');
 return `<svg class="city-art" aria-hidden="true" viewBox="0 0 900 520" preserveAspectRatio="none">
 <defs>
 ${[19,-12,42,3,-32].map((a,i)=>`<pattern id="streets-${i}" width="94" height="74" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})">
 <rect width="94" height="74" fill="${['#e8ece6','#edf0eb','#e8ede8','#edf0e9','#e9eee7'][i]}"/>
 <path d="M0 1H94M1 0V74M0 36H94M47 0V74M0 18H47M47 54H94M70 0V36M26 36V74" fill="none" stroke="#fff" stroke-width="2"/>
 <path d="M6 42h14v26H6zm47-36h11v24H53zm23 54h12v9H76z" fill="#dfe5dd"/></pattern>`).join('')}
 <g id="main-roads">${lines}</g></defs>
 <rect width="900" height="520" fill="url(#streets-0)"/>
 <path fill="url(#streets-1)" d="M0 125L197 230 320 300 350 370 226 444 170 520H0Z M450 180L520 90 570 0H900V209L711 204 634 231 545 201Z"/>
 <path fill="url(#streets-2)" d="M174 520L220 445 205 335 245 276 350 241 468 289 536 366 565 520Z M0 0H195L245 138 167 200 0 144Z"/>
 <path fill="url(#streets-3)" d="M552 197L630 222 720 196 900 211V390L700 350 632 304Z M330 520L367 412 352 320 436 261 521 301 624 434 731 520Z"/>
 <path fill="url(#streets-4)" d="M550 133L645 0H900L900 90 814 158 630 167Z M0 395L105 400 160 451 87 520H0Z"/>
 <g fill="#cbe5c5">
 <path d="M0 0H102L140 54 94 93 52 81 23 105H0Z M164 95L203 63 229 78 247 104 187 130Z M348 0H460L423 56 371 69 339 27Z M658 5L623 86 584 70 600 14Z M838 19L878 0H900V116L846 96Z"/>
 <path d="M776 175L813 132 848 154 826 187 798 192Z M711 316L807 278 810 310 731 345Z M529 279L567 209 600 224 569 270Z M106 231L150 183 180 223 154 248Z M50 410L95 403 103 431 82 455 0 466V447Z M0 275L72 292 58 345 0 327Z"/>
 <path d="M340 354L370 343 395 369 377 392 342 386Z M314 420L357 414 371 449 321 463Z M216 509L256 465 297 477 275 520H217Z M740 494L781 449 814 463 829 520H744Z M860 369L900 347V404L861 409Z M389 200L419 190 432 213 396 227Z"/>
 </g>
 <g fill="#a7d8e8" stroke="#99cfdf" stroke-width="2">
 <path d="M408 140Q399 175 423 166L450 159 447 129 425 123Z M490 193Q468 216 485 230L504 213 516 180Z M434 330L448 323 464 338 448 357 437 347Z M581 384Q600 373 634 387L666 391 633 405 580 401 555 388Z M723 200L708 242 739 222 751 178Z M255 265Q226 295 269 288L271 264Z M105 45Q84 43 77 75L110 68Z M205 422L185 433 194 444 209 440Z M634 26L628 51 644 62 653 31Z M30 358L56 386 70 366Z"/></g>
 <g stroke-linecap="round" stroke-linejoin="round" fill="none"><use href="#main-roads" stroke="#d6ddd3" stroke-width="8"/><use href="#main-roads" stroke="#fff" stroke-width="6"/>
 <path d="M-10 124Q95 155 195 232T328 299L401 340 499 362 628 362 761 326 940 279 M393 532L383 440 363 406 365 363 420 310 471 285 563 273 637 233 725 205 945 206 M348 365L316 310 279 225 258 146 186 -11" stroke="#f9e5b4" stroke-width="3.8"/></g></svg>`;
}
function atlasView(list){
 const bounds=realStations.reduce((b,s)=>[Math.min(b[0],s.lng),Math.max(b[1],s.lng),Math.min(b[2],s.lat),Math.max(b[3],s.lat)],[77.50,77.76,12.88,13.195]);
 const [west,east,south,north]=bounds;
 const pins=list.map(s=>{
  const time=stationTime(s),peak=Math.max(0,...s.connectors.map(c=>c.power||0));
  const label=time?formatMinutes(time.minutes).replace(' h','h').replace(/(h \d+) min/,'$1m'):peak?peak+' kW':'Unknown';
  const x=7+86*(s.lng-west)/(east-west),y=7+92*(north-s.lat)/(north-south);
  const selected=realSelected===s.id;
  return `<button class="atlas-pin ${time?'match':''}" aria-pressed="${selected}" data-action="select-real" data-id="${esc(s.id)}" title="${esc(s.name)} · ${label}" aria-label="${esc(s.name)}, ${label}" style="left:${x}%;top:${y}%">${icon(time?'bolt':'charger')}${label}</button>`;
 }).join('');
 return `<div class="atlas">${cityArt()}
 ${[['Bengaluru',38,76],['Hebbal',40,35],['Yelahanka',33,18],['Whitefield',88,68],['Rajajinagar',13,53],['Bellandur',73,90],['Indiranagar',59,75],['Kengeri',11,90],['Thanisandra',61,36]].map(([name,x,y])=>`<span class="atlas-label" style="left:${x}%;top:${y}%">${name}</span>`).join('')}
 <span class="atlas-north">▲<br>N</span>${pins||'<span class="no-pins">No stations match your filters</span>'}</div>`;
}
function mapHeader(s){
 return `<h2>${s?esc(s.area):'Bengaluru'} <small>· ${realFiltered().length} shown</small></h2><button class="show-list" data-action="show-list">${icon('search')}Search list</button><div class="map-switch">${[['atlas','Overview'],['google','Google Maps']].map(([key,name])=>`<button data-action="map-mode" data-id="${key}" aria-pressed="${key===mapMode}">${name}</button>`).join('')}</div>`;
}
function mapFoot(s){
 if(mapMode==='google')return publicMapCaption(s);
 return `<span>${icon('bolt')} Est. to ${targetPercent()}% or rated kW</span><small>Illustrative map</small>`;
}
function mapSummary(s){
 if(!s)return '';
 const t=stationTime(s);
 return `<div class="pin-summary"><div><h3>${esc(s.name)}</h3><p>${t?formatMinutes(t.minutes)+' to '+targetPercent()+'% · '+t.kw+' kW on your EV':'No time estimate'} · ${availabilityState(s.connectors).label}</p></div><a class="btn primary" href="${directionsUrl(s)}" target="_blank" rel="noopener noreferrer">Directions ${icon('arrow')}</a><button class="icon-btn" aria-label="Clear selection" data-action="map-overview">${icon('close')}</button></div>`+publicStationSummary(s);
}

// Local profile and charging preferences
function profileAvatar(p){
 const parts=p.name.trim().split(/\s+/);
 const initials=(Array.from(parts[0])[0]||'?')+(parts.length>1?Array.from(parts.at(-1))[0]:'');
 return `<span class="driver-avatar tone-${p.color}" aria-hidden="true">${p.photo?`<img src="${esc(p.photo)}" alt="">`:esc(initials.toLocaleUpperCase())}</span>`;
}

function profileView(){
 const {profile:p,vehicle:v,bookings,chargers,wallet,saved}=state;
 const stats=profileActivity(bookings);
 const active=chargers.filter(c=>c.own&&!c.paused).length;
 const due=stats.outstanding;
 const sessionStatus=stats.charging?'Session in progress':stats.reserved?`${stats.reserved} reserved`:'No active bookings';
 const links=[
  ['garage',v.type==='car'?'car':'scooter','My garage',`${v.name} · ${v.percent}% battery`],
  ['bookings','calendar','My bookings',sessionStatus],
  ['wallet','wallet','Demo wallet',due?`${due} unpaid bill${due===1?'':'s'}`:`${money(wallet.balancePaise/100)} in credits`],
  ['saved','heart','Saved places',`${saved.length} saved across both directories`],
  ['host','home','Host dashboard',`${active} active listing${active===1?'':'s'}`]
 ];
 if(provider==='node')links.push(['network','globe','Charging network','Separate sign-in and shared bookings']);
 const spent=stats.monthPaise/100,remaining=p.budget-spent;
 const month=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',month:'long',year:'numeric'}).format(new Date());
 const measures=[['bolt',stats.sessions,'Sessions completed'],['plug',Number(stats.energy.toFixed(3))+' kWh','Energy charged'],['receipt',money(stats.paidPaise/100),'Paid in demo'],['heart',saved.length,'Saved places']];
 return `<div class="driver-page">
  <section class="driver-card">
   <div class="driver-cover">
    ${profileAvatar(p)}
    <div class="driver-info">
     <div class="eyebrow">YOUR PROFILE</div>
     <h1>${esc(p.name)}</h1>
     <div class="driver-meta">${p.city?`<span>${icon('pin')}${esc(p.city)}</span>`:''}<span>${icon('car')}Driver</span>${chargers.some(c=>c.own)?`<span>${icon('home')}Host</span>`:''}</div>
     ${p.bio?`<p>${esc(p.bio)}</p>`:''}
    </div>
    <button class="btn" data-action="edit-profile">${icon('edit')} Edit profile</button>
   </div>
   <div class="driver-totals">${measures.map(([glyph,value,label])=>`<div><span>${icon(glyph)}</span><div><strong>${value}</strong><small>${label}</small></div></div>`).join('')}</div>
  </section>
  <div class="driver-columns">
   <section class="driver-panel driver-links">
    <h2>My workspace</h2>
    ${links.map(([id,glyph,label,detail])=>`<button data-action="nav" data-view="${id}"><span>${icon(glyph)}</span><span><strong>${label}</strong><small>${esc(detail)}</small></span>${icon('chevron')}</button>`).join('')}
   </section>
   <div class="driver-settings">
    <section class="driver-panel driver-budget">
     <div class="driver-title"><h2>Charging budget</h2><button class="subtle-link" data-action="edit-preferences">${p.budget?'Edit budget':'Set budget'}</button></div>
     <p>${month} · Demo payments</p>
     <strong>${money(spent)} <small>${p.budget?'of '+money(p.budget):'spent this month'}</small></strong>
     ${p.budget?`<progress max="${p.budget}" value="${Math.min(p.budget,spent)}" aria-label="Monthly budget used" class="${remaining<0?'over':''}"></progress><p>${money(Math.abs(remaining))} ${remaining<0?'over budget':'remaining'} · Resets on the 1st (IST)</p>`:'<p>Set a monthly amount for a heads-up before checkout.</p>'}
    </section>
    <section class="driver-panel">
     <div class="driver-title"><h2>Charging preferences</h2><button class="subtle-link" aria-label="Edit charging preferences" data-action="edit-preferences">Edit</button></div>
     <dl class="driver-defaults">
      <div><dt>Start in</dt><dd>${p.mode==='real'?'Public charging':'Community demo'}</dd></div>
      <div><dt>Show by default</dt><dd>${p.compatible?'Matches my EV':'All connectors'}</dd></div>
      <div><dt>Compare demo slots</dt><dd>${{time:'Fastest',cost:'Lowest total',finish:'Finish first'}[p.sort]}</dd></div>
      <div><dt>Calendar reminder</dt><dd>${p.reminder?p.reminder+' min before':'Off'}</dd></div>
     </dl>
    </section>
   </div>
  </div>
  ${accountPanel()}
 </div>`;
}

function editProfile(){
 const p=state.profile;
 showModal('Edit profile','YOUR PROFILE',`
 <form id="profile-form">
  <div class="driver-upload">
   <div id="avatar-preview">${profileAvatar(p)}</div>
   <div><button type="button" class="btn secondary" data-action="choose-photo">Choose photo</button>
   <input id="profile-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden>
   <button class="subtle-link" type="button" data-action="remove-photo" ${p.photo?'':'hidden'}>Remove photo</button>
   <small>JPG, PNG or WebP · Up to 5 MB</small></div>
  </div>
  <fieldset class="driver-tones"><legend>Initials colour</legend>${['lime','mint','sky','lilac','peach'].map(c=>`<label title="${c}"><input type="radio" name="color" value="${c}" aria-label="${c}" ${p.color===c?'checked':''}><span class="tone-${c}">${icon('check')}</span></label>`).join('')}</fieldset>
  <label class="field">Display name<input name="name" required maxlength="48" value="${esc(p.name)}" autocomplete="nickname"></label>
  <label class="field">Home city (optional)<input name="city" maxlength="48" value="${esc(p.city)}" placeholder="e.g. Bengaluru"></label>
  <label class="field">About me (optional)<textarea name="bio" maxlength="120" rows="2" placeholder="What do you drive?">${esc(p.bio)}</textarea></label>
  <p class="fine-print">${identity?'Saved to your signed-in account.':'Saved in this browser only.'} Your city is a profile label and won’t change the map.</p>
  <p class="error" role="alert" id="profile-error"></p>
  <div class="session-buttons"><button type="button" class="btn secondary" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">Save profile</button></div>
 </form>`);
 const form=document.querySelector('#profile-form');
 form.photoData=p.photo;
 refreshProfilePreview(form);
 form.addEventListener('input',event=>{
  if(event.target.name==='name'||event.target.name==='color')refreshProfilePreview(form);
 });
 form.querySelector('#profile-photo').addEventListener('change',e=>prepareProfilePhoto(form,e.target.files[0]));
}

function refreshProfilePreview(form){
 const fd=new FormData(form);
 const avatar={name:String(fd.get('name')||''),color:fd.get('color'),photo:form.photoData};
 form.querySelector('#avatar-preview').innerHTML=profileAvatar(avatar);
 form.querySelector('[data-action="remove-photo"]').hidden=!avatar.photo;
 form.querySelector('.driver-tones').hidden=!!avatar.photo;
}

async function prepareProfilePhoto(form,file){
 if(!file)return;
 const error=form.querySelector('#profile-error');
 const save=form.querySelector('[type="submit"]'),choose=form.querySelector('[data-action="choose-photo"]');
 const remove=form.querySelector('[data-action="remove-photo"]');
 const input=form.querySelector('#profile-photo');
 input.value='';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){
  error.textContent='Choose a JPG, PNG or WebP image up to 5 MB.';return;
 }
 error.textContent='';save.disabled=choose.disabled=remove.disabled=true;
 let photo;
 try{
  photo=await createImageBitmap(file);
  const side=Math.min(photo.width,photo.height);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=240;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#edf3e6';ctx.fillRect(0,0,240,240);
  ctx.drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,0,0,240,240);
  form.photoData=canvas.toDataURL('image/jpeg',.86);
  refreshProfilePreview(form);
 }catch{
  error.textContent='Couldn’t read this image. Try a different photo.';
 }finally{
  photo?.close();save.disabled=choose.disabled=remove.disabled=false;
 }
}

function saveProfile(form){
 const data=new FormData(form);
 const name=String(data.get('name')||'').trim();
 if(!name||name.length>48){document.querySelector('#profile-error').textContent='Enter a display name of up to 48 characters.';return;}
 state.profile=localProfile({...state.profile,name,city:data.get('city'),bio:data.get('bio'),color:data.get('color'),photo:form.photoData});
 persist();closeModal();render();if(!storageWarning)toast(identity?'Profile updated.':'Profile saved in this browser.');
}

function editPreferences(){
 const p=state.profile;
 const options=(pairs,value)=>pairs.map(([k,label])=>`<option value="${k}" ${k===value?'selected':''}>${label}</option>`).join('');
 showModal('Charging preferences','YOUR PROFILE',`
  <form id="preferences-form">
   <label class="field">Monthly demo budget (₹)<input type="number" name="budget" min="1" max="1000000" step="1" value="${p.budget||''}" placeholder="Blank turns it off"></label>
   <p class="fine-print">Includes paid wallet and demo UPI sessions this month (IST). You can still pay if you go over budget.</p>
   <label class="field">Start in<select name="mode">${options([['real','Public charging'],['demo','Community demo']],p.mode)}</select></label>
   <label class="check-field"><input type="checkbox" name="compatible" ${p.compatible?'checked':''}> Show only chargers matching my EV by default</label>
   <label class="field">Compare community slots by<select name="sort">${options([['time','Fastest'],['cost','Lowest total'],['finish','Finish first']],p.sort)}</select></label>
   <label class="field">Reminder for new calendar downloads<select name="reminder">${options([[0,'Off'],[15,'15 minutes before'],[30,'30 minutes before'],[60,'1 hour before']],p.reminder)}</select></label>
   <p class="fine-print">Reminders are included in the calendar file. Import it to receive alerts from your calendar app.</p>
   <p class="error" role="alert" id="preferences-error"></p>
   <div class="session-buttons"><button type="button" class="btn secondary" data-action="close-modal">Cancel</button><button type="submit" class="btn primary">Save preferences</button></div>
  </form>`);
}
function applyDiscoveryDefaults(previous){
 const p=state.profile;
 if(previous?.mode!==p.mode)discoveryMode=p.mode;
 if(previous?.compatible!==p.compatible)realFilters.compatible=filters.compatible=p.compatible;
}
function savePreferences(form){
 const data=new FormData(form),budget=Number(data.get('budget')||0);
 if(data.get('budget')&&(!Number.isInteger(budget)||budget<1||budget>1000000)){
  document.querySelector('#preferences-error').textContent='Use whole rupees between 1 and 10,00,000 or clear the budget.';return;
 }
 const previous=state.profile;
 state.profile=localProfile({...previous,budget,mode:data.get('mode'),compatible:data.has('compatible'),sort:data.get('sort'),reminder:Number(data.get('reminder'))});
 applyDiscoveryDefaults(previous);
 persist();closeModal();render();if(!storageWarning)toast('Charging preferences saved.');
}
function budgetWarning(total){
 const budget=state.profile.budget;
 if(!budget)return '';
 const over=profileActivity(state.bookings).monthPaise+Math.round(total*100)-budget*100;
 return over>0?`<div class="driver-warning" role="status">${icon('info')} This payment would put you ${money(over/100)} over your monthly demo budget of ${money(budget)}.</div>`:'';
}
function handleProfileAction(action){
 switch(action){
  case 'edit-profile':editProfile();break;
  case 'edit-preferences':editPreferences();break;
  case 'choose-photo':document.querySelector('#profile-photo').click();break;
  case 'remove-photo':{
   const form=document.querySelector('#profile-form');
   form.photoData='';form.querySelector('#profile-error').textContent='';refreshProfilePreview(form);break;
  }
  default:return false;
 }
 return true;
}

// Account boundary. File previews remain a separate, browser-local guest workspace.
Object.assign(paths,{
 moon:'<path d="M21 14a9 9 0 1 1-11-11 8 8 0 0 0 11 11Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 cloud:'<path d="M7 18h11a4 4 0 0 0 0-8 6 6 0 0 0-12-1 4.6 4.6 0 0 0 1 9Z"/><path d="m9 13 2 2 4-4"/>'
});
function themeButton(){
 const dark=theme==='dark',label=dark?'Switch to light mode':'Switch to dark mode';
 return `<button class="theme-key" type="button" data-action="theme" title="${label}" aria-label="${label}">${icon(dark?'sun':'moon')}</button>`;
}
function applyTheme(value){
 theme=value==='dark'?'dark':'light';
 const root=document.documentElement;
 if(!root)return;
 root.dataset.theme=theme;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#101713':'#ffffff');
 document.querySelectorAll('.theme-key').forEach(el=>{el.outerHTML=themeButton()});
 document.querySelectorAll('.appearance-value').forEach(el=>el.textContent=theme==='dark'?'Dark':'Light');
}
function changeTheme(){
 applyTheme(theme==='light'?'dark':'light');
 if(identity&&accountReady){state.theme=theme;persist();}
 else try{browserStore.setItem('chargehood-device-theme',theme);}catch{}
}
function offlineLogin(){
 if(tourPractice)return '';
 return `<a class="open-online" href="${siteAddress}" target="_blank" rel="noopener">Log in<span> / Sign up</span></a>`;
}
function syncBadge(){
 const phase=sync?.phase||'saved';
 const message=phase==='saving'?'Saving…':phase==='offline'?(sync?.pending?'Unsaved · Retry':'Offline · Retry'):'Synced';
 return `<button class="sync-badge ${phase}" data-action="sync-now" type="button" title="Refresh account" aria-label="${message}. Refresh account">${icon('cloud')}<span>${message}</span></button>`;
}
function updateBadges(){
 document.querySelectorAll('.sync-badge').forEach(el=>{el.outerHTML=syncBadge()});
}
function accountPanel(){
 return `<section class="driver-panel account-panel">
 <div><h2>${identity?'Signed in':'Offline profile'}</h2><small>${identity?esc(identity.email):'Log in online to sync between devices. This browser’s guest data stays here.'}</small></div>
 <div class="account-actions"><button data-action="theme" class="btn secondary"><span class="appearance-value">${theme==='dark'?'Dark':'Light'}</span> mode</button>
 ${identity?'<button class="btn secondary" data-action="sign-out">Sign out</button>':offlineLogin()}</div>
 </section>`;
}
function authScreen(tab='login',message=''){
 const signup=tab==='register',site=provider==='site',error=tab==='error';
 const title=error?'Can’t connect':site&&welcome?'Set up your profile':signup?'Create your account':'Welcome back';
 const intro=error?'Retry when the account server is available.':site&&welcome?'Choose the name you want to use on Chargehood.':'Your garage, bookings, wallet and saved places on every device.';
 app.innerHTML=`<main class="account-page"><div class="auth-tools">${brand()}${themeButton()}</div>
 <section class="auth-card">
 <div class="auth-emblem">${icon('bolt')}</div><h1>${title}</h1><p>${intro}</p>
 ${error?'<button class="btn primary full-width" data-action="retry-account">Try again</button>':site&&!welcome?
 '<a class="btn primary full-width" href="/signin-with-chatgpt?return_to=%2F" target="_top">Continue with ChatGPT</a>':
 `<form id="account-form" data-mode="${tab}">
 ${site?`<div class="auth-email">${esc(welcome.user.email)}</div>`:
 `<div class="auth-tabs">${[['login','Log in'],['register','Sign up']].map(([id,label])=>`<button type="button" data-action="account-tab" data-id="${id}" aria-pressed="${id===tab}">${label}</button>`).join('')}</div>`}
 ${signup?`<label class="field">Display name<input name="name" value="${site?esc(welcome.user.name.slice(0,48)):''}" maxlength="48" autocomplete="nickname" required></label>`:''}
 ${site?'':`<label class="field">Email<input type="email" name="email" autocomplete="username" maxlength="254" required></label>
 <label class="field">Password<input name="password" type="password" minlength="8" maxlength="128" autocomplete="${signup?'new-password':'current-password'}" required placeholder="At least 8 characters"></label>
 ${signup?'<label class="field">Marketplace role<select name="role"><option value="driver">Driver</option><option value="host">Host</option></select></label>':''}`}
 <div role="alert" class="error" id="account-error">${esc(message)}</div>
 <button type="submit" class="btn primary full-width">${site?'Create profile':signup?'Create account':'Log in'}</button>
 </form>`}
 ${tourButton('tour-link tour-login')}<small>${site?'Sign-in is managed by ChatGPT.':'Use this server’s account on each device.'} Charging and payments are simulated.</small>
 </section></main>`;
}
async function submitAccount(form){
 const submit=form.querySelector('[type=submit]'),error=form.querySelector('#account-error');
 if(submit.disabled)return;
 submit.disabled=true;error.textContent='';
 const fields=Object.fromEntries(new FormData(form));
 try{
  if(form.dataset.mode==='register'&&!fields.name?.trim()){error.textContent='Enter a display name.';return;}
  if(provider==='site')await startAccount(welcome,fields.name.trim());
  else{
   await accountRequest('/api/network/'+form.dataset.mode,fields);
   await loadAccount();
  }
 }catch(e){error.textContent=e.status?e.message:'Could not finish signing in. Check the details and try again.';}
 finally{submit.disabled=false;}
}
function launchApp(){
 if(provider==='node')loadReports().then(()=>{if(!modal.open&&['explore','saved'].includes(view))updateResults();}).catch(()=>{});
 accountReady=true;
 applyDiscoveryDefaults();
 render();loadLiveConfig();initializeAssistant();
}
function lockAccount(reason){
 accountReady=false;
 if(sync)sync.stopped=true;
 if(modal.open)closeModal();
 modalContent.innerHTML='';
 document.querySelector('#assistant-root').innerHTML='';
 app.innerHTML=`<main class="account-page"><section class="auth-card"><h1>Refresh required</h1><p>${esc(reason)}</p><button class="btn primary" data-action="retry-account">Reload account</button></section></main>`;
}
async function startAccount(initial,name){
 identity=initial.user;
 state=initializeState(initial.state||{chargers:structuredClone(seeds),bookings:[],saved:[],profile:{name:name||identity.name},theme});
 applyTheme(state.theme||theme);
 sync=new WorkspaceSync(initial,{
  status:updateBadges,
  expired:()=>{lockAccount('Your session changed. Sign in again to continue.');location.reload();},
  conflict:reason=>lockAccount(reason||'Another device saved changes first. Your last edit was not saved. Reload the latest version before trying again.'),
  canApply:()=>!document.querySelector('#guided-tour[open]')&&!modal.open&&!document.querySelector('form:focus-within, #public-search:focus, #search-input:focus, #charge-target:active, form[data-dirty]'),
  receive:incoming=>{
   const previous=state.profile;
   state=initializeState(incoming);
   applyDiscoveryDefaults(previous);applyTheme(state.theme);
   activeRoute=null;render();toast('Updated from another device.');
  }
 });
 welcome=null;
 launchApp();
 if(!initial.state)sync.save(state);
 setInterval(()=>{if(!document.hidden)sync.refresh();},4000);
 window.addEventListener('online',()=>sync.refresh());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync.refresh();});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 window.addEventListener('beforeunload',e=>{if(sync.pending){e.preventDefault();e.returnValue=true;}});
}
async function signOut(){
 if(!sync)return;
 if(sync.pending){await sync.flush();if(sync.pending)return toast('Wait for changes to sync before signing out.');}
 if(provider==='site'){window.location.assign('/signout-with-chatgpt?return_to=%2F');return;}
 try{
  await accountRequest('/api/network/logout',{});
  sync.stopped=true;location.replace(location.pathname);
 }catch(e){if(e.status===401)location.reload();else toast('Sign out failed. Reconnect and try again.');}
}
async function loadAccount(){
 try{
  const initial=await accountRequest('/api/workspace');
  if(!initial.user||!initial.provider)throw Error('Account server unavailable');
  provider=initial.provider;
  if(provider==='site'&&!initial.state){welcome=initial;authScreen('register');return;}
  await startAccount(initial);
 }catch(e){
  provider=e.provider||'node';
  authScreen(e.status===401?'login':'error');
 }
}
document.addEventListener('input',event=>{
 const form=event.target.form;
 if(form?.id==='v5-deadline')document.querySelector('#v5-results').innerHTML='';
 if(form&&['garage-form','planner-form','v5-report'].includes(form.id))form.dataset.dirty='true';
});

// Chargehood v5: driver tools
const uid5=()=>crypto.randomUUID?.()||'id'+Date.now()+'-'+Math.random().toString(36).slice(2);
const reportKinds={working:'Working well',broken:'Broken charger',blocked:'Blocked parking',queue:'Long queue',price:'Updated price'};
const stamp5=t=>new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
const action5=(label,action,id='',cls='secondary')=>`<button type="button" class="btn ${cls}" data-action="v5-${action}" data-id="${esc(id)}">${label}</button>`;
let sharedReports=[],deadlinePick=null,claimId=null,garageDraft=null,reportEpoch=0;
function fleetBar(){
 return `<div class="v5-panel v5-flex"><div class="v5-flex">${[state.vehicle,...state.parked].map((v,i)=>action5(icon(v.type==='car'?'car':'scooter')+esc(v.name)+' · '+v.percent+'%', 'switch',String(i),i?'secondary':'primary')).join('')}</div>
 <div class="v5-flex">${garageDraft?action5('Discard draft','discard'):action5('+ Add vehicle','add-car')}${state.parked.length&&!garageDraft?action5('Remove active','remove-car'):''}</div></div>`;
}
function switchCar(index,remove=false){
 if(!Number.isInteger(index)||index<1||index>state.parked.length)return;
 const [next]=state.parked.splice(index-1,1);
 if(!remove)state.parked.push({...state.vehicle,savedGoal:targetPercent()});
 state.vehicle=next;state.target=next.savedGoal||80;
 garageDraft=null;activeRoute=null;persist();render();toast(next.name+' selected');
}
function showDeadline(){
 const v=state.vehicle;
 if(v.percent>=100)return toast('Update the full battery reading in My garage first.');
 showModal('Charge by deadline','COIMBATORE · COMMUNITY DEMO',`<p class="v5-copy">${esc(v.name)} · ${v.percent}% now. Find the cheapest compatible slot, including the booking fee.</p>
 <form id="v5-deadline"><div class="form-grid">
 <label class="field full">Ready by (IST)<input type="datetime-local" name="by" min="${istDate()}T00:00" max="${istDate(new Date(Date.now()+30*86400000))}T23:59" value="${istDate(new Date(Date.now()+86400000))}T08:00" required></label>
 <label class="field">Target (%)<input type="number" name="goal" value="${targetPercent()}" min="${v.percent+1}" max="100" required></label>
 <label class="field">Maximum ₹ (optional)<input type="number" min="0" step=".01" name="budget" placeholder="No limit"></label></div>
 <button class="btn primary full-width">Find a slot ${icon('arrow')}</button></form>
 <div id="v5-results" aria-live="polite"></div><p class="fine-print">All demo chargers · one slot · up to 30 days. Finish estimates assume constant power and exclude driving, queues and charging losses.</p>`);
}
function findDeadline(form){
 const f=new FormData(form),by=Date.parse(f.get('by')+'+05:30'),goal=Number(f.get('goal')),budget=f.get('budget')===''?Infinity:Number(f.get('budget'));
 const rows=deadlineOptions(state.chargers,busy5(),state.vehicle,goal,by,budget);
 document.querySelector('#v5-results').innerHTML=rows.length?`<div class="goal-list">${rows.map((r,i)=>`<button type="button" data-action="v5-pick" data-id="${esc(r.c.id)}" data-start="${r.start}" data-energy="${r.energy}" data-by="${by}" data-goal="${goal}" data-duration="${r.duration}"><span><b>${i?'':'Best price · '}${esc(r.c.name)}</b><small>Start ${stamp5(r.start)}<br>Ready ~${stamp5(r.finish)} IST</small></span><span><b>${money(r.total)}</b><small>${r.energy} kWh</small></span>${icon('chevron')}</button>`).join('')}</div>`:`<p class="notice">${by<=Date.now()?'Choose a future deadline.':'No compatible slot meets all three conditions. Try a later time, a smaller target or a higher budget.'}</p>`;
}
function recurrence5(){
 return `<details class="v5-repeat"><summary>Repeat on a weekly schedule</summary>
 <label class="field">Schedule<select name="weeks" id="v5-weeks"><option value="0">Once only</option>${[2,3,4,5,6,7,8].map(n=>`<option value="${n}">Repeat for ${n} weeks</option>`).join('')}</select></label>
 <p class="fine-print">The starting weekday repeats automatically. Choose extra days in each seven-day period if needed.</p>
 <div class="v5-days">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>`<label><input name="day" value="${i}" type="checkbox">${d}</label>`).join('')}</div><p class="fine-print" id="v5-series"></p></details>`;
}
function schedule5(f){
 const weeks=Number(f.get('weeks'));
 return weeks?repeatDates(f.get('date'),weeks,f.getAll?.('day')||[]):[f.get('date')];
}
function submitBooking(form){
 const f=new FormData(form),c=state.chargers.find(c=>c.id===currentBooking);
 const duration=Number(f.get('duration')),hour=Number(f.get('hour')),dates=schedule5(f);
 const error=m=>{document.querySelector('#booking-error').textContent=m;};
 if(!c||!dates.length||!slotSizes(c).includes(duration)||!Number.isInteger(hour)||f.get('hour')==null||f.get('hour')==='')return error('Choose a listed duration and start time.');
 if(!f.has('compatible'))return;
 const plan=reservedEnergy(c,duration);
 if(plan.energyLimit<=0)return error('Your garage battery is full. Update it before reserving.');
 const now=Date.now(),qs=progressQueue(state.queue,state.chargers,state.bookings,now);
 const claim=claimId&&qs.active.find(q=>q.id===claimId&&q.until>now);
 if(claimId&&(!claim||claim.start!==slotStart(dates[0],hour)||duration!==claim.duration||dates.length!==1||claim.chargerId!==c.id))return error('This offer expired or changed. Reopen My bookings.');
 if(deadlinePick&&(deadlinePick.start!==slotStart(dates[0],hour)||slotStart(dates[0],hour)+plan.energyLimit/plan.power*3600000>deadlinePick.by||plan.energyLimit<bookingGoal))return error('This slot would miss the target. Search again.');
 const series=dates.length>1?uid5():null,bookings=[];
 for(const date of dates){
  const start=slotStart(date,hour);
  const reason=validateBooking(c,qs.busy.filter(b=>!claim||b.id!==claim.id),start,duration,now);
  if(reason)return error(date+' · '+reason+(series?' No dates were reserved.':''));
  bookings.push({id:uid5(),series,chargerId:c.id,chargerName:c.name,area:c.area,start,end:start+duration*3600000,duration,rate:c.rate,...plan,status:'reserved',energy:0,minutes:0,vehicleName:state.vehicle.name,vehicleConsumption:state.vehicle.consumption,...(c.kind==='apartment'?{accessStatus:'pending'}:{})});
 }
 state.queue=qs.active.filter(q=>q.id!==claimId);
 state.bookings.push(...bookings);persist();closeModal();navigate('bookings');
 toast(series?bookings.length+' demo slots reserved.':c.kind==='apartment'?'Demo slot held. Apartment access still needs host confirmation.':'Your demo charging spot is reserved.');
}
function busy5(){
 return progressQueue(state.queue,state.chargers,state.bookings).busy.filter(b=>b.id!==claimId);
}
function queueControls(c,date,duration){
 const busy=busy5(),blocked=openSlots(c,[],date,duration).filter(h=>validateBooking(c,busy,slotStart(date,h),duration));
 return blocked.length?`<div class="v5-panel"><b>Prefer a full slot?</b><div class="v5-flex"><select class="input-select" id="v5-hour" aria-label="Fully booked times">${blocked.map(h=>`<option value="${h}">${String(h).padStart(2,'0')}:00 IST</option>`).join('')}</select>${action5('Join queue','join',c.id)}</div><small>Personal simulation · claim a released port within two minutes. Keep Chargehood open for alerts.</small></div>`:'';
}
function joinQueue(c){
 const date=document.querySelector('#booking-date').value,duration=Number(document.querySelector('#booking-duration').value);
 const start=slotStart(date,Number(document.querySelector('#v5-hour').value));
 if(validateBooking(c,[],start,duration)||!validateBooking(c,busy5(),start,duration))return toast('Choose a full future slot.');
 if(state.queue.some(q=>q.start===start&&q.chargerId===c.id&&q.vehicleId===state.vehicle.uid))return document.querySelector('#booking-error').textContent='This EV is already waiting for that slot.';
 state.queue.push({id:uid5(),chargerId:c.id,start,end:start+duration*3600000,duration,vehicleId:state.vehicle.uid,vehicleName:state.vehicle.name});
 persist();closeModal();navigate('bookings');toast('Joined the demo queue.');
}
function queueView(){
 return state.queue.map((q,i)=>{
  const c=state.chargers.find(x=>x.id===q.chargerId);
  if(!c)return '';
  const ahead=state.queue.slice(0,i).filter(x=>x.chargerId===c.id&&x.start<q.end&&x.end>q.start).length;
  const waits=state.bookings.filter(b=>['reserved','charging'].includes(b.status)&&b.chargerId===c.id&&b.start<q.end&&b.end>q.start).map(b=>b.end);
  const estimate=waits.length?`Next port estimated free in ${formatMinutes(Math.ceil((Math.min(...waits)-Date.now())/60000))}. An earlier release is needed for this slot.`:'Waiting for a release.';
  return `<div class="v5-panel"><div class="eyebrow">VIRTUAL QUEUE · ${q.until?'PORT RELEASED':'POSITION '+(ahead+1)}</div><h3>${esc(c.name)}</h3><p>${esc(q.vehicleName)} · ${stamp5(q.start)} IST · ${q.duration*60} min</p>
  <div class="v5-flex">${q.until?action5('Claim · <span data-until="'+q.until+'">'+seconds5(q.until)+'</span>','claim',q.id,'primary'):`<small>${estimate} Queue expires at slot start.</small>`}${action5('Leave queue','leave',q.id)}</div></div>`;
 }).join('');
}
function seconds5(until){const sec=Math.max(0,Math.ceil((until-Date.now())/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
function queueTick(){
 if(!accountReady)return;
 document.querySelectorAll?.('[data-until]').forEach(el=>el.textContent=seconds5(Number(el.dataset.until)));
 if(!state.queue.length)return;
 const {active,alerts}=progressQueue(state.queue,state.chargers,state.bookings);
 if(JSON.stringify(active)===JSON.stringify(state.queue))return;
 state.queue=active;persist();
 if(view==='bookings'&&!modal.open)render();
 else if(view==='bookings'&&modal.open)modal.addEventListener('close',()=>{if(view==='bookings')render();},{once:true});
 const message=alerts.length?'A port opened! Claim it in My bookings within two minutes.':'Your queue status changed. Check My bookings.';
 toast(message);
 const banner=document.querySelector('#v5-alert');
 if(banner)banner.innerHTML=queueAlert();
}
function queueAlert(){
 return state.queue.some(q=>q.until>Date.now())?`<button class="v5-alert" data-action="nav" data-view="bookings">A port is ready. Claim it in My bookings ${icon('arrow')}</button>`:'';
}
setInterval(queueTick,1000);


function impactView(){
 const {totals:t,months}=greenStats(state.bookings,state.vehicle,state.impact);
 const peak=Math.max(1,...months.map(m=>m.kwh));
 return heading('GREEN IMPACT · DEMO','Your charging footprint','Estimates from paid demo sessions, grouped by payment month in IST.',action5('Edit assumptions','impact'))+`
 <section class="v5-impact">${[[icon('leaf'),'CO₂ avoided',t.co2.toFixed(1)+' kg'],[icon('wallet'),'Net savings',money(t.saved)],[icon('car'),'Petrol displaced',t.litres.toFixed(1)+' L'],[icon('receipt'),'Charging spend',money(t.spend)]].map(([glyph,title,val])=>`<article>${glyph}<span>${title}</span><strong>${val}</strong></article>`).join('')}</section>
 <section class="v5-panel"><div class="v5-flex"><h2>Last six months</h2><small>Lifetime · ${t.count} session${t.count===1?'':'s'} · ${t.kwh.toFixed(1)} kWh · ~${Math.round(t.km)} km</small></div>
 ${months.map(m=>`<div class="v5-trend"><b>${new Date(m.key+'-01').toLocaleDateString('en-IN',{month:'short',year:'2-digit',timeZone:'UTC'})}</b><div><div class="v5-meter"><i style="width:${100*m.kwh/peak}%"></i></div><small>${m.kwh.toFixed(1)} kWh · ${m.co2.toFixed(1)} kg CO₂ avoided · ${money(m.saved)} saved</small></div><b>${money(m.spend)}</b></div>`).join('')}
 ${!t.count?'There are no paid sessions yet. Complete a community demo charge and pay its bill to see your impact.':''}</section>
 <div class="v5-panel"><b>How this is estimated</b><p class="v5-copy">Energy divided by vehicle consumption estimates distance. We compare petrol exhaust with charging electricity and subtract the full demo bill from petrol cost. Negative values mean higher emissions or cost. Older sessions use your active EV if consumption is missing.</p>
 <small>Illustrative inputs · ${state.impact.mileage} km/L · ₹${state.impact.petrol}/L · ${state.impact.tailpipe} kg CO₂/L · ${state.impact.grid} kg CO₂/kWh. Excludes charging losses and manufacturing.</small></div>`;
}
function editImpact(){
 showModal('Adjust estimates','ILLUSTRATIVE ASSUMPTIONS',`<form id="v5-impact"><div class="form-grid">${[['mileage','Petrol car (km/L)'],['petrol','Petrol (₹/L)'],['tailpipe','Exhaust (kg CO₂/L)'],['grid','Grid (kg CO₂/kWh)']].map(([k,name])=>`<label class="field">${name}<input type="number" name="${k}" min="${k==='mileage'?.1:0}" max="1000" step="any" required value="${state.impact[k]}"></label>`).join('')}</div><button class="btn primary full-width">Recalculate</button></form>`);
}
function partialView(matches){
 const v=state.vehicle,p=state.plan;
 if(!matches.length)return '';
 const plans=matches.map(c=>({c,steps:partialPlan(v,p,c)})).filter(row=>row.steps.length);
 if(!plans.length)return '';
 const sum=(steps,field)=>steps.reduce((sum,s)=>sum+s[field],0);
 plans.sort((a,b)=>sum(a.steps,'minutes')-sum(b.steps,'minutes')||a.c.rate-b.c.rate);
 return `<section class="v5-panel"><div class="eyebrow">SMART PARTIAL CHARGING</div><h3>Charge just enough</h3><p class="v5-copy">Illustrative stops at the ${p.reserve}% reserve threshold. Compare charging speeds and prices using one sample charger type throughout. Check actual locations before travelling.</p>
 ${plans.map(({c,steps},i)=>`<details class="v5-repeat" ${i===0?'open':''}><summary>${c.power} kW · ${money(sum(steps,'cost'))} · ${formatMinutes(sum(steps,'minutes'))}</summary><small>${esc(c.name)} · ${steps.length} stop${steps.length===1?'':'s'} · includes 8% fee</small>${steps.slice(0,60).map(s=>`<div class="v5-stop"><b>${s.at<.01?'Before leaving':'At km '+s.at.toFixed(1)} → ${Math.ceil(s.percent-1e-8)}%</b><small>+${s.energy.toFixed(2)} kWh · ${s.minutes} min · ${money(s.cost)}</small></div>`).join('')}${steps.length>60?'<small>First 60 stops shown.</small>':''}</details>`).join('')}</section>`;
}

function reportsFor(id){return [...state.reports,...sharedReports].filter(r=>r.station===id).sort((a,b)=>b.time-a.time);}
function reliability(id){return stationScore(id,state.bookings,reportsFor(id));}
function rank5(a,b){return (reliability(b.id).score??-1)-(reliability(a.id).score??-1);}
function reportLink(c){
 const r=reliability(c.id);
 return `<button class="v5-report" data-action="v5-reports" data-id="${esc(c.id)}">${icon('shield')} ${r.score==null?'Unrated':'Reliability '+r.score+'/100'} <span>${r.reports||''} Reports ${icon('chevron')}</span></button>`;
}
function reportStation(id){return [...state.chargers,...realStations].find(c=>c.id===id);}
function reportView(id){
 const c=reportStation(id);if(!c)return;
 const r=reliability(id),rows=reportsFor(id),canShare=provider==='node'&&[...seeds,...PUBLIC_SEEDS,...BENGALURU_STATIONS].some(c=>c.id===id);
 showModal(esc(c.name),'COMMUNITY REPORTS',`<div class="v5-panel"><h3>Reliability · ${r.score==null?'Unrated':r.score+'/100'}</h3><p>${r.completed} successful · ${r.cancelled} cancelled · ${r.reports} reports</p>
 <small>Based on personal demo history and driver feedback. Completed charges and working reports raise the score. Cancellations, faults and blocked bays lower it. Ratings count separately. One positive and one negative starting vote temper small samples. Reports are unverified and do not replace operator status or prices.</small></div>
 <form id="v5-report" data-station="${esc(id)}"><div class="form-grid">
 <label class="field">Report<select name="kind">${Object.entries(reportKinds).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>
 <label class="field">Rating<select name="rating"><option value="">Skip rating</option>${[5,4,3,2,1].map(n=>`<option value="${n}">${n} / 5</option>`).join('')}</select></label>
 <label class="field full">Observed price (₹/kWh)<input type="number" name="rate" min="0" max="999" step=".01" placeholder="Required for price updates"></label>
 <label class="field full">Details<input name="note" maxlength="240" placeholder="Bay number, wait time or other details"></label>
 <label class="field full">Optional photo · up to 5 MB<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
 ${canShare?'<label class="check-field"><input type="checkbox" name="share"> Share this report and photo with signed-in drivers on this server. Omit personal details and number plates.</label>':''}
 <p class="fine-print">Private to this workspace by default. Only share photos you have permission to use.</p><div class="error" role="alert"></div><button class="btn primary full-width">Save report</button></form>
 ${rows.map(row=>`<article class="v5-stop"><b>${esc(reportKinds[row.kind])} ${row.rating?' · '+Number(row.rating)+'/5':''} ${row.rate!=null?' · '+money(row.rate)+'/kWh':''}</b><small>${stamp5(row.time)} IST · ${row.shared?'Shared':'Personal'}</small><p>${esc(row.note)}</p>${row.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(row.photo)?`<img class="v5-photo" src="${row.photo}" alt="Driver report">`:''}${!row.shared||row.mine?action5('Delete report','delete-report',row.id):''}</article>`).join('')}`);
}
async function readReportPhoto(file){
 if(!file?.size)return '';
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a JPG, PNG or WebP up to 5 MB.');
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,480/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.78,.55,.32]){
   const data=canvas.toDataURL('image/jpeg',quality);
   if(data.length<=52000)return data;
  }
  throw Error('Please try a smaller photo.');
 }finally{bitmap.close();}
}
async function loadReports(body){
 const epoch=++reportEpoch;
 const response=await fetch('/api/network/reports',{method:body?'POST':'GET',cache:'no-store',...(body?{headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Unable to load shared reports.');
 if(epoch===reportEpoch)sharedReports=data.reports;
}
async function submitReport(form){
 const f=new FormData(form),button=form.querySelector('button'),station=form.dataset.station;
 button.disabled=true;
 try{
  if(f.get('kind')==='price'&&!f.get('rate'))throw Error('Enter the observed tariff.');
  const row={id:uid5(),station,time:Date.now(),kind:f.get('kind'),rating:Number(f.get('rating'))||null,rate:f.get('rate')===''?null:Number(f.get('rate')),note:f.get('note').trim(),photo:await readReportPhoto(f.get('photo'))};
  if(!form.isConnected||!modal.open)return;
  if(f.has('share'))await loadReports(row);
  else{
   if(new Blob([JSON.stringify([state,row])]).size>860000)throw Error('Workspace nearly full. Delete an older photo report first.');
   state.reports.unshift(row);persist();
  }
  if(form.isConnected&&modal.open){render();reportView(station);}
 }catch(err){form.querySelector('.error').textContent=err.message;button.disabled=false;}
}
async function deleteReport(id){
 const row=[...state.reports,...sharedReports].find(r=>r.id===id);
 if(!row)return;
 try{
  if(row.shared)await loadReports({remove:id});
  else{state.reports=state.reports.filter(r=>r.id!==id);persist();}
  render();if(modal.open)reportView(row.station);
 }catch(err){const target=document.querySelector('#v5-report .error');if(target)target.textContent=err.message;else{closeModal();toast(err.message);}}
}


function handleV5(action,id,btn){
 if(!action.startsWith('v5-'))return false;
 switch(action.slice(3)){
  case 'deadline':showDeadline();break;
  case 'pick':{
   const {by,start,duration,goal,energy}=btn.dataset;
   openBooking(id,Number(energy),{start:Number(start),duration:Number(duration),by:Number(by),goal:Number(goal)});break;
  }
  case 'add-car':garageDraft={...state.vehicle,name:''};render();if(!tourPractice)document.querySelector('#garage-form input[name=name]')?.focus?.();break;
  case 'discard':garageDraft=null;render();break;
  case 'switch':switchCar(Number(id));break;
  case 'remove-car':if(state.queue.some(q=>q.vehicleId===state.vehicle.uid)){toast('Leave the queue for this EV before removing it.');break;}confirmAction('Remove this vehicle?','Your existing bookings and receipts will stay here.','v5-remove-confirm');break;
  case 'remove-confirm':closeModal();switchCar(1,true);break;
  case 'impact':editImpact();break;
  case 'reports':reportView(id);if(provider==='node')loadReports().then(()=>{
   const f=document.querySelector('#v5-report');
   if(modal.open&&f?.dataset.station===id&&!f.dataset.dirty&&!f.matches(':focus-within'))reportView(id);
  }).catch(()=>toast('Shared reports are unavailable.'));break;
  case 'delete-report':confirmAction('Delete report?','This removes the report and its photo.','v5-delete-confirm',id);break;
  case 'delete-confirm':deleteReport(id);break;
  case 'rank':realFilters.ranked=!realFilters.ranked;render();break;
  case 'join':joinQueue(state.chargers.find(c=>c.id===id));break;
  case 'leave':state.queue=state.queue.filter(q=>q.id!==id);persist();queueTick();render();break;
  case 'claim':{
   queueTick();const q=state.queue.find(q=>q.id===id&&q.until>Date.now());
   if(!q)return toast('The claim window ended.');
   if(q.vehicleId!==state.vehicle.uid){
    const index=state.parked.findIndex(v=>v.uid===q.vehicleId);
    if(index<0)return toast('That vehicle is no longer in your garage.');
    switchCar(index+1);
   }
   openBooking(q.chargerId,null,q);break;
  }
  case 'end-series':confirmAction('Cancel remaining dates?','This releases all reserved slots in this series. Completed and active sessions stay unchanged.','v5-end-confirm',id);break;
  case 'end-confirm':for(const b of state.bookings)if(b.series===id&&b.status==='reserved')b.status='cancelled';
   persist();closeModal();render();queueTick();break;
 }
 return true;
}
function submitV5(form){
 if(form.id==='v5-deadline')findDeadline(form);
 if(form.id==='v5-report')submitReport(form);
 if(form.id==='v5-impact'){
  const f=new FormData(form);
  for(const k of Object.keys(state.impact))state.impact[k]=Number(f.get(k));
  persist();closeModal();render();
 }
}
function updateSeries5(){
 const form=document.querySelector('#booking-form');
 if(!form?.elements?.weeks)return;
 const submit=document.querySelector('#booking-confirm');
 const recurring=Number(form.elements.weeks.value)>0;
 submit.textContent=recurring?'Reserve all dates':'Reserve demo slot';
 if(!recurring){document.querySelector('#v5-series').textContent='';return;}
 const f=new FormData(form),dates=schedule5(f);
 const c=state.chargers.find(c=>c.id===currentBooking);
 const duration=Number(f.get('duration')),busy=busy5();
 const blocked=dates.filter(date=>validateBooking(c,busy,slotStart(date,Number(f.get('hour'))),duration));
 const total=bill(reservedEnergy(c,duration).energyLimit,c.rate).total*dates.length;
 document.querySelector('#v5-series').textContent=Number(f.get('weeks'))?`${dates.length} dates through ${dates.at(-1)} · ~${money(total)} total. ${blocked.length?'Unavailable on '+blocked.join(', ')+'. Choose another schedule.':'All dates available. All slots will be reserved together.'}`:'';
}


let startTheme='light';
if(!tourPractice&&document.documentElement){
 try{startTheme=browserStore.getItem('chargehood-device-theme')||(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light');}catch{}
}
applyTheme(startTheme);
if(connected){
 app.innerHTML='<main class="account-page"><p role="status">Connecting to Chargehood…</p></main>';
 loadAccount();
}else launchApp();
