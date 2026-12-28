import test from 'node:test';
import assert from 'node:assert/strict';
import {deadlineOptions,progressQueue,repeatDates,stationScore,greenStats,partialPlan,slotStart,bill,tripEstimate} from '../dist/domain.mjs';
import {openStore} from '../server/store.mjs';
import {createNetworkApi} from '../server/network-api.mjs';
import {optimizeRoute} from '../server/planning.mjs';

const car={capacity:40,percent:35,connectors:['type2','ccs2'],maxAC:7.4,maxDC:60,consumption:14};
const c={id:'ac',power:11,connector:'type2',kind:'home',open:7,close:21,rate:11};
const fast={...c,id:'fast',connector:'ccs2',power:120,kind:'public',rate:19};
const day='2032-01-01',at=h=>slotStart(day,h);
const reserved={id:'res',chargerId:'ac',status:'reserved',start:at(7),end:at(10)};
test('deadline compares total cost, slot availability, EV limit and IST finish time',()=>{
 const options=(busy,by,budget)=>deadlineOptions([fast,c],busy,car,80,by,budget,at(6));
 const [choice]=options([],at(10));
 assert.equal(choice.c.id,'ac');assert.equal(choice.duration,3);assert.equal(choice.total,bill(18,11).total);
 assert.equal(options([],at(8))[0].minutes,18);
 assert.equal(options([reserved],at(10))[0].c.id,'fast');
 assert.equal(options([],at(10),choice.total-.01).length,0);
 assert.deepEqual(options([],at(7)),[]);
});
test('weekly schedules span month and year boundaries, include the starting day once',()=>{
 assert.deepEqual(repeatDates('2026-12-28',2,[1,4]),['2026-12-28','2026-12-31','2027-01-04','2027-01-07']);
 assert.equal(repeatDates(day,9,[]).length,0);
});
test('queue offers expire, pass to the next driver and respect port counts',()=>{
 const q=['one','two'].map(id=>({...reserved,id,duration:3}));
 const run=(rows,bookings,now=at(6),ports=1)=>progressQueue(rows,[{...c,ports}],bookings,now);
 assert.equal(run(q,[reserved]).alerts.length,0);
 const first=run(q,[]);assert.equal(first.alerts[0].id,'one');assert.equal(first.busy.length,1);
 assert.equal(run(first.active,[],at(6)+1000).alerts.length,0);
 assert.equal(run(first.active,[],at(6)+120000).alerts[0].id,'two');
 assert.equal(run(q,[reserved],at(6),2).alerts.length,1);
 assert.equal(run(q,[],at(7)).active.length,0);
});
test('reliability distinguishes unknown sites and incorporates negative feedback',()=>{
 assert.equal(stationScore('ac',[],[]).score,null);
 const history=[{...reserved,status:'completed',energy:3}];
 const base=stationScore('ac',history,[]).score;
 assert.ok(stationScore('ac',history,[{station:'ac',kind:'broken',rating:1}]).score<base);
 assert.ok(stationScore('ac',[...history,{...reserved,status:'cancelled'}],[]).score<base);
 assert.ok(stationScore('ac',history,[{station:'ac',kind:'working',rating:5}]).score>base);
});
test('green impact uses historical consumption, excludes unpaid bills and tracks payment in IST',()=>{
 const session={status:'completed',energy:15,vehicleConsumption:15,payment:{status:'paid',amountPaise:20000,paidAt:at(0)}};
 const r=greenStats([session,{...session,payment:null}],car,{mileage:20,petrol:100,tailpipe:2.3,grid:.5},new Date(at(8)));
 assert.equal(r.totals.saved,300);assert.equal(r.totals.co2,4);assert.equal(r.totals.km,100);
 assert.equal(r.months.at(-1).key,'2032-01');assert.equal(r.months.at(-1).spend,200);
});
test('manual partial plans balance energy across short and long trips including low starts',()=>{
 for(const percent of [3,15,35,90])for(const distance of [10,120,500,1500]){
  const v={...car,percent},plan={distance,reserve:15},steps=partialPlan(v,plan,c);
  const needed=tripEstimate({...v,...plan}).chargeNeeded;
  assert.ok(Math.abs(steps.reduce((s,row)=>s+row.energy,0)-needed)<1e-6);
  assert.ok(steps.every(s=>s.at<distance&&s.percent<=100.00001&&s.energy>0));
 }
});
test('road planner buys only required energy, caps power and keeps the reserve',()=>{
 const r=optimizeRoute({matrix:[[0,50,100],[50,0,50],[100,50,0]],stations:[fast],capacity:20,percent:50,consumption:15,reserve:10,connectors:['ccs2'],maxPower:21});
 assert.equal(r.stops[0].chargeKwh,7);assert.equal(r.stops[0].targetPercent,48);assert.equal(r.chargeMinutes,20);
 assert.equal(r.totalCost,133);assert.equal(r.arrivalPercent,10);
});
function fixture(t){
 const store=openStore(':memory:',true);t.after(()=>store.close());const api=createNetworkApi(store);
 const auth=email=>'ch_session='+store.login(email,'Showcase123!').token;
 const driver=auth('driver@chargehood.test');
 const other=store.register('second@test.example','Second','driver','Showcase123!');
 const second=auth(other.email);
 async function call(cookie,path,b,status=200){
  const response=await api(new Request('http://localhost/api/network/'+path,{headers:{cookie,origin:'http://localhost','content-type':'application/json'},...(b?{method:'POST',body:JSON.stringify(b)}:{})}));
  const data=await response.json();assert.equal(response.status,status,JSON.stringify(data.error));return data;
 }
 return {store,driver,second,other,call};
}
test('two drivers compete for the same port, queue, release, then claim atomically',async t=>{
 const {store,driver,second,other,call}=fixture(t);
 const one=await call(driver,'confirm',{offerId:'seed-offer-0'});
 const b=one.bookings[0];
 store.run('INSERT INTO requests VALUES(?,?,?,?,?,?,?,?)','req2',other.id,'Bengaluru','ccs2',10,b.start,'open',Date.now());
 store.run('INSERT INTO offers VALUES(?,?,?,?,?,?)','offer2','req2',b.charger_id,b.host_id,19,'open');
 const offer={offerId:'offer2'};
 await call(second,'confirm',offer,409);
 assert.equal((await call(second,'join',offer)).offers[0].position,1);
 await call(second,'release',{bookingId:b.id},409);
 await call(driver,'release',{bookingId:b.id});
 assert.ok((await call(second,'state')).offers[0].until>Date.now());
 assert.equal((await call(second,'claim',offer)).bookings[0].status,'confirmed');
 await call(second,'claim',offer,409);
 assert.equal(store.one("SELECT COUNT(*) n FROM bookings WHERE status='confirmed'").n,1);
});
test('shared reports require sign-in and only authors can delete them',async t=>{
 const {driver,second,call}=fixture(t);
 const post={station:'real-zeon-orion',kind:'price',rating:4,rate:18.5,note:'Bay 2',photo:''};
 await call('','reports',null,401);
 await call(driver,'reports',{...post,rate:null},400);
 await call(driver,'reports',{...post,photo:'https://invalid.test/'},400);
 const {reports:[r]}=await call(driver,'reports',post);
 assert.equal(r.mine,1);assert.equal((await call(second,'reports')).reports[0].mine,0);
 await call(second,'reports',{remove:r.id},404);
 assert.equal((await call(driver,'reports',{remove:r.id})).reports.length,0);
});
