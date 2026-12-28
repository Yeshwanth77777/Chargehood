import test from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from '../server/store.mjs';
import {createNetworkApi} from '../server/network-api.mjs';
import {optimizeRoute,forecast,priceAdvice} from '../server/planning.mjs';
test('marketplace authenticates, compares and confirms atomically',async t=>{
 const s=openStore(':memory:',true);t.after(()=>s.close());const api=createNetworkApi(s);
 const call=(p,b,c='',origin='http://localhost')=>api(new Request('http://localhost/api/network/'+p,b===undefined?{headers:{cookie:c}}:{method:'POST',headers:{origin,'content-type':'application/json',cookie:c},body:JSON.stringify(b)}));
 assert.equal((await call('request',{area:'Bengaluru'})).status,401);
 assert.equal((await call('login',{email:'driver@chargehood.test',password:'Showcase123!'},'','https://evil.test')).status,403);
 const login=await call('login',{email:'driver@chargehood.test',password:'Showcase123!'});const cookie=login.headers.get('set-cookie').split(';')[0];assert.match(login.headers.get('set-cookie'),/HttpOnly/);
 const state=await (await call('state',undefined,cookie)).json();assert.equal(state.offers.length,2);
 const confirm=await call('confirm',{offerId:'seed-offer-0'},cookie);assert.equal(confirm.status,200);const data=await confirm.json();assert.equal(data.bookings.length,1);assert.equal(data.transactions.length,1);
 assert.equal((await call('confirm',{offerId:'seed-offer-0'},cookie)).status,409);
 const host=await call('login',{email:'host@chargehood.test',password:'Showcase123!'});const hc=host.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('request',{area:'Bengaluru'},hc)).status,403);
 assert.equal((await call('price',{chargerId:'seed-1',rate:10},hc)).status,404);
 assert.equal((await call('insights',{hour:18},hc)).status,200);
});
test('registration, bidding and logout work',async t=>{
 const s=openStore(':memory:',true);t.after(()=>s.close());const api=createNetworkApi(s);
 const post=(p,b,c='')=>api(new Request('http://localhost/api/network/'+p,{method:'POST',headers:{origin:'http://localhost','content-type':'application/json',cookie:c},body:JSON.stringify(b)}));
 const reg=await post('register',{name:'Driver',email:'new@example.test',password:'password123',role:'driver'});assert.equal(reg.status,200);const dc=reg.headers.get('set-cookie').split(';')[0];
 const req=await post('request',{area:'Bengaluru',connector:'ccs2',kwh:10,start:Date.now()+86400000},dc);assert.equal(req.status,200);const r=(await req.json()).requests[0];
 const host=await post('login',{email:'host@chargehood.test',password:'Showcase123!'});const hc=host.headers.get('set-cookie').split(';')[0];
 assert.equal((await post('offer',{requestId:r.id,chargerId:'seed-0',rate:17},hc)).status,200);
 assert.equal((await post('offer',{requestId:r.id,chargerId:'seed-0',rate:17},hc)).status,409);
 assert.equal((await post('logout',{},dc)).status,200);
});
test('route search respects range, compatibility, availability and cost',()=>{
 const stations=[{id:'a',connector:'ccs2',power:60,rate:20},{id:'b',connector:'type2',power:22,rate:10}];
 const input={matrix:[[0,50,50,100],[50,0,0,50],[50,0,0,50],[100,50,50,0]],stations,capacity:20,percent:50,consumption:15,reserve:10,connectors:['ccs2']};
 assert.equal(optimizeRoute(input).feasible,true);assert.equal(optimizeRoute(input).stops[0].id,'a');
 assert.equal(optimizeRoute({...input,connectors:['type2'],stations:stations.map(s=>({...s,available:false}))}).feasible,false);
 assert.equal(forecast([{hour:18,count:2},{hour:18,count:4}],18).expected,3);
 assert.equal(priceAdvice([{id:'a',connector:'ccs2',power:60,rate:20},{id:'b',connector:'ccs2',power:60,rate:25}],stations[0],5).recommended,27);
});
