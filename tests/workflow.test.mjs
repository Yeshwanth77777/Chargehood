import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const domain=readFileSync(new URL('../dist/domain.mjs',import.meta.url),'utf8').replaceAll('export ','');
const appSource=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8').split('\n').filter(line=>!line.startsWith('import ')).join('\n');
const liveData=readFileSync(new URL('../dist/live-data.mjs',import.meta.url),'utf8').replaceAll('export ','');
function setup(saved){
 const nodes=new Map(),listeners={};
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:id==='#booking-duration'?'1':'',attributes:{},srcWrites:0,getAttribute(k){return this.attributes[k]??null},setAttribute(k,v){this.attributes[k]=v;if(k==='src')this.srcWrites++},classList:{add(){},remove(){},toggle(){}},insertAdjacentHTML(){},showModal(){this.open=true},close(){this.open=false},addEventListener(){}});return nodes.get(id)};
 let stored=saved;
 const context=vm.createContext({console,Date,Intl,JSON,Math,Number,String,Array,Set,structuredClone,crypto:{randomUUID},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},location:{hash:''},history:{pushState(){}},document:{querySelector:node,addEventListener:(name,fn)=>listeners[name]=fn},window:{scrollTo(){},addEventListener:(name,fn)=>listeners["window:"+name]=fn},localStorage:{getItem:()=>stored,setItem:(_,v)=>stored=v},FormData:class {constructor(form){this.form=form}get(k){return this.form[k]}has(k){return k in this.form}}});
 vm.runInContext(domain+'\n'+liveData+'\n'+appSource+'\n globalThis.api={navigate,openBooking,submitBooking,addHost,submitHost,filtered,render,state,filters,esc,paySession,checkoutView,submitGarage,submitPlanner,tripResult,scanView,findStation,initializeState,bookingEnergy,assistantContext,renderAssistant};',context);
 const click=(action,id,extra={})=>listeners.click({target:{closest:()=>({dataset:{action,id,...extra}})}});
 return {api:context.api,node,click,hashChange:hash=>{context.location.hash=hash;listeners["window:hashchange"]();},saved:()=>stored,run:code=>vm.runInContext(code,context)};
}
test('app renders all primary views and escapes user-supplied names',()=>{const h=setup();h.click('discovery-mode',null,{mode:'demo'});for(const [view,text] of [['explore','Find your next charge.'],['host','Your charger. Their next chapter.'],['bookings','A spot saved. A journey ahead.'],['saved','Good places, kept close.'],['help','Good energy goes both ways.'],['wallet','One wallet. More miles.'],['garage','Meet your electric side.'],['planner','Make every kilometre count.']]){h.api.navigate(view);assert.ok(h.node('#app').innerHTML.includes(text));}assert.equal(h.api.esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');});
test('connector, search, availability and saved filters compose',()=>{const h=setup();assert.equal(h.api.filtered().length,9);h.api.filters.vehicle='socket16';assert.equal(h.api.filtered().length,3);h.api.filters.search='meera';assert.equal(h.api.filtered().length,1);h.api.filters.search='';h.api.filters.vehicle='all';h.api.filters.available=false;assert.equal(h.api.filtered().length,10);h.click('save','c1');h.api.navigate('saved');assert.equal(h.api.filtered().length,1);});
test('reserve → reject duplicate → simulate → receipt → host earnings → reload',()=>{const h=setup();h.api.openBooking('c6');const form={date:'2030-11-11',hour:'10',duration:'1',compatible:'on'};h.api.submitBooking(form);assert.equal(h.api.state.bookings.length,1);h.api.openBooking('c6');h.api.submitBooking(form);assert.match(h.node('#booking-error').textContent,/overlaps/);assert.equal(h.api.state.bookings.length,1);const b=h.api.state.bookings[0];h.click('start-session',b.id);h.click('advance-session',b.id);h.click('finish-session',b.id);assert.equal(h.api.state.bookings[0].status,'completed');assert.equal(h.api.state.bookings[0].energy,1.85);assert.match(h.node('#modal-content').innerHTML,/21\.98/);h.api.paySession(b.id,'wallet');assert.equal(h.api.state.wallet.balancePaise,47802);h.api.navigate('host');assert.match(h.node('#app').innerHTML,/20\.35/);const restored=setup(h.saved());assert.equal(restored.api.state.bookings[0].status,'completed');});
test('cancel releases slot and pausing blocks new bookings',()=>{const h=setup();const form={date:'2030-11-11',hour:'10',duration:'1',compatible:'on'};h.api.openBooking('c1');h.api.submitBooking(form);h.click('confirm-cancel',h.api.state.bookings[0].id);assert.equal(h.api.state.bookings[0].status,'cancelled');h.api.openBooking('c1');h.api.submitBooking(form);assert.equal(h.api.state.bookings.length,2);h.click('toggle-host','c6');assert.equal(h.api.state.chargers.find(c=>c.id==='c6').paused,true);});
test('host form rejects impossible socket power and adds valid listing',()=>{const h=setup();h.api.addHost();const form={name:'Test charger',area:'Test neighbourhood',access:'Demo access',power:'10',rate:'12',open:'7',close:'22',connector:'socket16',kind:'home',permission:'on'};h.api.submitHost(form);assert.match(h.node('#host-error').textContent,/3\.6/);assert.equal(h.api.state.chargers.length,10);form.power='2.5';h.api.submitHost(form);assert.equal(h.api.state.chargers.length,11);assert.equal(h.api.state.chargers[10].own,true);});

test('public fast, budget and vehicle filters produce compatible results',()=>{const h=setup();h.api.filters.kind='public';h.api.filters.fast=true;assert.equal(h.api.filtered().length,2);h.api.filters.maxPrice=20;assert.equal(h.api.filtered().length,1);assert.equal(h.api.filtered()[0].id,'p1');h.api.state.vehicle.connectors=['socket16'];h.api.filters.compatible=true;assert.equal(h.api.filtered().length,0);});
test('failed UPI payment leaves the bill unpaid and wallet untouched',()=>{const h=setup();h.api.state.bookings.push({id:'bupi',status:'completed',chargerName:'Public hub',energy:5,rate:19,minutes:5,duration:1,start:Date.now()});h.api.checkoutView('bupi','upi');h.click('payment-fail');assert.equal(h.api.state.wallet.balancePaise,50000);assert.equal(h.api.state.bookings[0].payment,undefined);h.api.paySession('bupi','upi');assert.equal(h.api.state.bookings[0].payment.status,'paid');assert.equal(h.api.state.wallet.balancePaise,50000);assert.equal(h.api.state.wallet.ledger[0].method,'Simulated UPI');});
test('payment retry cannot debit the wallet twice',()=>{const h=setup();h.api.state.bookings.push({id:'paid-twice',status:'completed',chargerName:'Public hub',energy:5,rate:12,minutes:15,duration:1,start:Date.now()});h.api.paySession('paid-twice','wallet');h.api.paySession('paid-twice','wallet');assert.equal(h.api.state.wallet.balancePaise,43520);assert.equal(h.api.state.wallet.ledger.length,2);});
test('insufficient credits cannot settle a bill or earn host receipts',()=>{const h=setup();h.api.state.bookings.push({id:'large',status:'completed',chargerName:'Host charger',chargerId:'c6',energy:100,rate:12,minutes:60,duration:1,start:Date.now()});h.api.checkoutView('large');h.api.paySession('large','wallet');assert.match(h.node('#payment-error').textContent,/Not enough/);assert.equal(h.api.state.wallet.balancePaise,50000);assert.notEqual(h.api.state.bookings[0].payment?.status,'paid');});
test('station code lookup opens public booking; payment QR is rejected',()=>{const h=setup();h.api.scanView();h.api.findStation('CH-P1');assert.match(h.node('#modal-content').innerHTML,/Chargehood Central Hub/);h.api.scanView();h.api.findStation('upi://pay?pa=test');assert.match(h.node('#scan-error').textContent,/payment QR/);assert.equal(h.api.state.wallet.balancePaise,50000);});
test('garage edits persist and drive charging cap and trip estimate',()=>{const h=setup();h.api.submitGarage({name:'Test scooter',type:'scooter',capacity:'4',percent:'50',consumption:'4',maxAC:'1',maxDC:'0',socket16:'on'});assert.equal(h.api.state.vehicle.name,'Test scooter');const energy=h.api.bookingEnergy(h.api.state.chargers.find(c=>c.id==='p4'),3);assert.equal(energy.power,1);assert.equal(energy.energyLimit,2);h.api.submitPlanner({distance:'100',reserve:'10',origin:'Start',destination:'End'});assert.match(h.node('#trip-result').innerHTML,/2.4/);const restored=setup(h.saved());assert.equal(restored.api.state.vehicle.name,'Test scooter');});
test('upgrading older data preserves bookings and adds public samples once',()=>{const legacy={chargers:[{id:'custom',rate:10,power:7.4,own:true,name:'Custom'}],bookings:[{id:'old',status:'completed',energy:1,rate:10,end:Date.now()}],saved:['custom']};const h=setup(JSON.stringify(legacy));assert.equal(h.api.state.bookings.length,1);assert.equal(h.api.state.bookings[0].payment.status,'paid');assert.equal(h.api.state.chargers.length,5);h.api.initializeState(h.api.state);assert.equal(h.api.state.chargers.length,5);assert.equal(h.api.state.saved[0],'custom');});

test('real Bengaluru directory offers Google Maps and cannot be booked with demo wallet',()=>{const h=setup();assert.match(h.node('#app').innerHTML,/maps.google.com\/maps\?output=embed/);assert.match(h.node('#app').innerHTML,/6 public locations/);assert.match(h.node('#app').innerHTML,/Live status unknown/);h.api.openBooking('real-zeon-orion');assert.equal(h.api.state.bookings.length,0);assert.doesNotMatch(h.node('#modal-content').innerHTML,/booking-form/);h.click('save-real','real-zeon-orion');h.api.navigate('saved');assert.match(h.node('#app').innerHTML,/1 saved public location/);assert.equal(h.api.state.saved.includes('real-zeon-orion'),true);assert.equal(h.api.state.chargers.some(c=>c.real),false);});


test('charger comparison needs two selections, caps at three and uses actual directory details',()=>{const h=setup();h.click('compare-toggle','real-zeon-orion');h.click('compare-open');assert.match(h.node('#toast').textContent,/at least 2/);h.click('compare-toggle','real-zeon-gtworld');h.click('compare-toggle','real-zeon-ecoworld');h.click('compare-toggle','real-zeon-millenia');assert.match(h.node('#toast').textContent,/up to 3/);h.click('compare-open');const html=h.node('#modal-content').innerHTML;assert.match(html,/Orion Mall/);assert.match(html,/GT World Mall/);assert.match(html,/RMZ Ecoworld/);assert.doesNotMatch(html,/RMZ Millenia/);assert.match(html,/120 kW/);assert.match(html,/Live status unknown/);assert.match(html,/Price not supplied/);assert.equal(h.api.state.bookings.length,0);});
test('comparison selection can be removed and clears without changing saved favourites',()=>{const h=setup();h.click('save-real','real-zeon-orion');h.click('compare-toggle','real-zeon-orion');h.click('compare-toggle','real-zeon-gtworld');h.click('compare-toggle','real-zeon-orion');assert.match(h.node('#comparison-tray').innerHTML,/1 of 3/);h.click('compare-clear');assert.equal(h.node('#comparison-tray').innerHTML,'');assert.equal(h.api.state.saved.includes('real-zeon-orion'),true);});
test('floating assistant is available across app views and uses existing read-only driver and host logic',()=>{const h=setup();assert.match(h.node('#assistant-root').innerHTML,/Ask Chargehood/);h.api.navigate('wallet');assert.match(h.node('#assistant-root').innerHTML,/Ask Chargehood/);const context=h.api.assistantContext();assert.equal(context.vehicle.name,h.api.state.vehicle.name);assert.equal(context.trip.energyNeededKwh,h.api.state.plan.distance*h.api.state.vehicle.consumption/100);assert.equal(context.stations.find(s=>s.id==='real-zeon-orion').pricePerKwh,null);assert.equal(context.stations.find(s=>s.id==='p1').pricePerKwh,19);assert.equal(context.stations.find(s=>s.id==='p1').matchesCurrentFilters,true);assert.equal(context.hostPerformance.demoOnly,true);assert.equal(context.hostPerformance.listingCount,h.api.state.chargers.filter(c=>c.own).length);assert.ok(context.priceComparison[0].pricePerKwh<=context.priceComparison.at(-1).pricePerKwh);h.click('assistant-open');assert.match(h.node('#assistant-root').innerHTML,/No bookings or payments are made in chat/);});
test('ordinary filters and comparison keep the Google iframe source unchanged',()=>{const h=setup();h.click('map-mode','google');h.run('updatePublicResults()');const frame=h.node('#google-map'),start=frame.srcWrites;h.run("realFilters.search='orion';updatePublicResults()");h.click('quick-connector',null,{connector:'ccs2'});h.click('compare-toggle','real-zeon-orion');assert.equal(frame.srcWrites,start);h.click('select-real','real-zeon-orion');assert.equal(frame.srcWrites,start+1);h.click('save-real','real-zeon-orion');assert.equal(frame.srcWrites,start+1);h.run("realFilters.search='ecoworld';updatePublicResults()");assert.equal(frame.srcWrites,start+2);});

test('offline overview follows search and connector selection, with no simulated public booking',()=>{
 const h=setup();
 assert.match(h.node('#app').innerHTML,/id="station-atlas"/);
 h.click('select-real','real-zeon-orion');
 assert.equal(h.node('#google-map').srcWrites,0);
 assert.equal(h.run("realFiltered().filter(s=>stationTime(s)).length"),4);
 h.click('quick-connector',null,{connector:'type2'});
 assert.equal((h.node('#station-atlas').innerHTML.match(/class="atlas-pin/g)||[]).length,2);
 assert.match(h.node('#station-atlas').innerHTML,/2h 26m/);
 h.run("realFilters.search='orion';updatePublicResults()");
 assert.equal((h.node('#station-atlas').innerHTML.match(/class="atlas-pin/g)||[]).length,1);
 h.click('goal-options');
 assert.match(h.node('#modal-content').innerHTML,/Orion Mall/);
 assert.doesNotMatch(h.node('#modal-content').innerHTML,/data-action="book"/);
});

test('goal price sorting and requested energy survive reservation, charging, and payment',()=>{
 const h=setup();
 h.click('discovery-mode',null,{mode:'demo'});
 h.click('goal-options','finish');
 assert.match(h.node('#modal-content').innerHTML,/Finish ~/);
 h.click('goal-options','cost');
 const html=h.node('#modal-content').innerHTML;
 assert.ok(html.includes('data-energy="18"'));
 assert.ok(html.indexOf('My neighbourhood charger')<html.indexOf('Chargehood Central Hub'));
 h.click('book','c1',{energy:'5'});
 h.api.submitBooking({date:'2035-01-01',hour:'10',duration:'1',compatible:'on'});
 const b=h.api.state.bookings[0];
 assert.equal(b.energyLimit,5);
 h.click('start-session',b.id);
 for(let i=0;i<4;i++)h.click('advance-session',b.id);
 h.click('finish-session',b.id);
 h.api.paySession(b.id,'wallet');
 const saved=setup(h.saved()).api.state;
 assert.equal(saved.bookings[0].energy,5);
 assert.equal(saved.bookings[0].payment.amountPaise,6480);
 assert.equal(saved.vehicle.percent,35);
});

test('apartment approval gates charging and a declined reservation releases its slot',()=>{
 const h=setup(),form={date:'2035-01-02',hour:'10',duration:'1',compatible:'on'};
 const reserve=()=>{h.api.openBooking('c2');h.api.submitBooking(form);return h.api.state.bookings.at(-1)};
 const a=reserve();
 h.click('start-session',a.id);
 assert.equal(a.status,'reserved');
 h.click('approve-demo-access',a.id);
 assert.equal(a.accessStatus,'pending');
 h.api.navigate('host');
 h.click('decline-demo-access',a.id);
 assert.equal(a.status,'cancelled');
 const b=reserve();
 assert.notEqual(a.id,b.id);
 h.api.navigate('host');
 h.click('approve-demo-access',b.id);
 h.click('start-session',b.id);
 assert.equal(b.status,'charging');
});

test('offline Labs ranking enforces connector, total budget including fees, and SOS exclusions',()=>{
 const h=setup();
 const ranked=h.run("reverseDemoOffers(state.chargers,state.vehicle,{connector:'type2',energyKwh:5,maxPrice:65,area:'rs puram'})");
 assert.deepEqual(Array.from(ranked,r=>r.total),[59.4,64.8]);
 assert.ok(h.run("sosDemoMatches(state.chargers,state.vehicle,3)").every(x=>!x.charger.own&&x.charger.kind!=='public'));
 assert.equal(h.run("sosDemoMatches(state.chargers,state.vehicle,0)").length,0);
 assert.equal(h.run("localChargingIntent('Type 2 near Saibaba Colony under ₹100 for 5 kWh').maxPrice"),100);
});

test('local profile upgrades, persists edits, escapes user text and stays out of AI context',()=>{
 const h=setup();
 h.api.navigate('profile');
 assert.match(h.node('#app').innerHTML,/YOUR PROFILE/);
 assert.equal(h.api.state.profile.name,'Yeshz');
 h.run("saveProfile({name:'   ',city:'Nowhere'})");
 assert.match(h.node('#profile-error').textContent,/display name/);
 assert.equal(h.api.state.profile.name,'Yeshz');
 h.run(`saveProfile({name:' Asha Rao ',city:'<city>',bio:'<img onerror="x">',color:'sky',photoData:'data:image/jpeg;base64,YQ=='})`);
 const reload=setup(h.saved());
 reload.api.navigate('profile');
 const markup=reload.node('#app').innerHTML;
 assert.match(markup,/Asha Rao/);
 assert.match(markup,/&lt;city&gt;/);
 assert.doesNotMatch(markup,/<img onerror/);
 assert.match(markup,/tone-sky/);
 assert.doesNotMatch(JSON.stringify(reload.api.assistantContext()),/Asha Rao|data:image/);
 reload.api.navigate('wallet');
 assert.match(reload.node('#app').innerHTML,/Asha Rao’s workspace/);
 assert.equal(reload.api.state.wallet.balancePaise,50000);
 assert.equal(reload.run("localProfile({photo:'https://example.org/avatar',color:'bad'}).photo"),'');
});

test('charging defaults apply on reload and reminder, sorting, and budget settings survive identity edits',()=>{
 const h=setup();
 h.run("savePreferences({budget:'200',mode:'demo',sort:'cost',compatible:'on',reminder:'30'})");
 h.run("saveProfile({name:'Local Driver',city:'City',color:'mint'})");
 const reload=setup(h.saved());
 assert.equal(reload.run('discoveryMode'),'demo');
 assert.equal(reload.run('realFilters.compatible && filters.compatible'),true);
 assert.equal(reload.api.state.profile.reminder,30);
 assert.equal(reload.api.state.profile.budget,200);
 reload.click('goal-options');
 assert.match(reload.node('#modal-content').innerHTML,/data-id="cost" aria-pressed="true"/);
 reload.run("savePreferences({budget:'-1',mode:'real'})");
 assert.equal(reload.api.state.profile.budget,200);
 reload.run("savePreferences({budget:'',mode:'real',sort:'time',reminder:'0'})");
 assert.equal(reload.run('discoveryMode'),'real');
 assert.equal(reload.api.state.profile.reminder,0);
 assert.equal(reload.api.state.profile.budget,0);
 assert.equal(reload.run('realFilters.compatible || filters.compatible'),false);
});

test('budget warning includes the pending bill once and leaves checkout available',()=>{
 const h=setup();
 h.api.state.profile.budget=60;
 h.api.state.bookings.push({id:'session-test',chargerName:'Demo',rate:12,energy:5,minutes:45,status:'completed'});
 h.api.checkoutView('session-test');
 assert.match(h.node('#modal-content').innerHTML,/₹4.80 over/);
 h.api.paySession('session-test','upi');
 h.api.navigate('profile');
 assert.match(h.node('#app').innerHTML,/₹4.80 over budget/);
 assert.equal(h.api.state.wallet.balancePaise,50000);
 assert.equal(h.run('profileActivity(state.bookings).monthPaise'),6480);
});

test('guided host review opens the exact reserved slot and returns to the driver after either decision',()=>{
 const h=setup();
 const form={date:'2035-01-02',hour:'10',duration:'1',compatible:'on'};
 h.api.openBooking('c2');
 h.api.submitBooking(form);
 h.api.openBooking('c2');
 h.api.submitBooking({...form,hour:'11'});
 const [first,second]=h.api.state.bookings;
 assert.match(h.node('#app').innerHTML,new RegExp('data-action="review-demo-access" data-id="'+second.id));
 h.click('review-demo-access',second.id);
 assert.equal(h.run('view'),'host');
 assert.match(h.node('#modal-content').innerHTML,/Review driver entry/);
 assert.match(h.node('#modal-content').innerHTML,/Visitor bay B2/i);
 assert.match(h.node('#modal-content').innerHTML,new RegExp(second.id));
 assert.doesNotMatch(h.node('#modal-content').innerHTML,new RegExp(first.id));
 h.click('approve-demo-access',second.id,{returnToDriver:'yes'});
 assert.equal(h.run('view'),'bookings');
 assert.equal(first.accessStatus,'pending');
 assert.equal(second.accessStatus,'confirmed');
 assert.match(h.node('#app').innerHTML,/Visitor bay B2/i);
 h.click('review-demo-access',first.id);
 h.click('decline-demo-access',first.id,{returnToDriver:'yes'});
 assert.equal(h.run('view'),'bookings');
 assert.equal(first.status,'cancelled');
 assert.match(h.node('#app').innerHTML,/Find a backup/);
});

test('browser Back closes stale booking dialogs and restores Explore at the original URL',()=>{
 const h=setup();
 h.api.navigate('bookings');
 h.api.openBooking('c2');
 assert.equal(h.run('modal.open'),true);
 h.hashChange('');
 assert.equal(h.run('view'),'explore');
 assert.equal(h.run('modal.open'),false);
 assert.equal(h.run('currentBooking'),null);
 assert.match(h.node('#app').innerHTML,/Bengaluru/);
});

test('v5 series is atomic on conflicts, then cancels the reserved remainder together',()=>{
 const h=setup();
 const slot={date:'2035-01-01',hour:'10',duration:'1',compatible:'on'};
 h.api.openBooking('c2');h.api.submitBooking({...slot,date:'2035-01-08'});
 h.api.openBooking('c2');h.api.submitBooking({...slot,weeks:'3'});
 assert.equal(h.api.state.bookings.length,1);
 assert.match(h.node('#booking-error').textContent,/No dates were reserved/);
 h.api.openBooking('c2');h.api.submitBooking({...slot,weeks:'3',hour:'11'});
 const series=h.api.state.bookings.slice(1);
 assert.equal(series.length,3);
 assert.ok(series.every(b=>b.series===series[0].series&&b.accessStatus==='pending'));
 h.click('v5-end-confirm',series[0].series);
 assert.ok(series.every(b=>b.status==='cancelled'));
 assert.equal(h.api.state.bookings[0].status,'reserved');
});
test('v5 garage keeps per-vehicle charge goals through a save and reload',()=>{
 const h=setup();h.run('state.target=93');
 h.click('v5-add-car');h.api.submitGarage({name:'Scooter',type:'scooter',capacity:'4',percent:'50',consumption:'4',maxAC:'1',maxDC:'0',socket16:'on'});
 assert.equal(h.api.state.vehicle.name,'Scooter');
 const other=setup(h.saved());other.click('v5-switch','1');
 assert.equal(other.api.state.vehicle.type,'car');
 assert.equal(other.api.state.target,93);
 assert.equal(other.api.state.parked[0].name,'Scooter');
});
