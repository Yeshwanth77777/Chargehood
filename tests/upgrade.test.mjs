import test from 'node:test';
import assert from 'node:assert/strict';
import {tripEstimate,freshWallet,topUpWallet,settlePayment,resolveStationCode,validateBooking,slotStart,stepSession} from '../dist/domain.mjs';
const completed={id:'s1',status:'completed',chargerName:'Demo public station',energy:5,rate:12};
test('demo wallet starts with a matching credit ledger',()=>{const w=freshWallet();assert.equal(w.balancePaise,50000);assert.equal(w.ledger[0].amountPaise,50000);});
test('top-up adds credits once for an identical transaction ID',()=>{let w=topUpWallet(freshWallet(),250,'t1');w=topUpWallet(w,250,'t1');assert.equal(w.balancePaise,75000);assert.equal(w.ledger.length,2);assert.throws(()=>topUpWallet(w,-100,'t2'));});
test('wallet settlement has exact fee and debit; repeating is idempotent',()=>{const r=settlePayment(freshWallet(),completed,'wallet','tx');assert.equal(r.wallet.balancePaise,43520);assert.equal(r.booking.payment.amountPaise,6480);const again=settlePayment(r.wallet,r.booking,'wallet','tx2');assert.equal(again.wallet.balancePaise,43520);assert.equal(again.wallet.ledger.length,2);});
test('UPI simulation does not touch wallet balance but records a receipt',()=>{const r=settlePayment(freshWallet(),completed,'upi','up');assert.equal(r.wallet.balancePaise,50000);assert.equal(r.wallet.ledger[0].type,'external');assert.equal(r.booking.payment.status,'paid');});
test('uncompleted sessions and insufficient balances cannot be paid',()=>{assert.throws(()=>settlePayment(freshWallet(),{...completed,status:'charging'},'wallet','tx'),/End/);assert.throws(()=>settlePayment({balancePaise:0,ledger:[]},completed,'wallet','tx'),/Not enough/);});
test('zero-energy session never debits credits',()=>{const r=settlePayment(freshWallet(),{...completed,energy:0},'wallet','zero');assert.equal(r.wallet.balancePaise,50000);assert.equal(r.booking.payment.amountPaise,0);});
test('trip estimate preserves reserve and identifies charging deficit',()=>{const r=tripEstimate({capacity:40,percent:35,consumption:14,distance:120,reserve:15});assert.ok(Math.abs(r.chargeNeeded-8.8)<1e-8);assert.equal(r.minimumStops,1);assert.ok(Math.abs(r.rangeKm-57.142857)<1e-5);});
test('short trips need no extra charge; invalid reserve is rejected',()=>{assert.equal(tripEstimate({capacity:40,percent:80,consumption:14,distance:20,reserve:15}).chargeNeeded,0);assert.throws(()=>tripEstimate({capacity:40,percent:80,consumption:14,distance:20,reserve:100}));});
test('long trips require multiple estimated charging stops',()=>{assert.equal(tripEstimate({capacity:40,percent:50,consumption:15,distance:600,reserve:10}).minimumStops,3);});
test('station lookup accepts case-insensitive code and rejects arbitrary UPI QR',()=>{const stations=[{id:'p1'}];assert.equal(resolveStationCode(' ch-p1 ',stations).id,'p1');assert.throws(()=>resolveStationCode('CH-UNKNOWN',stations),/not found/);assert.throws(()=>resolveStationCode('upi://pay?pa=x',stations),/payment QR/);});
test('public ports allow capacity but reject excess simultaneous bookings',()=>{const start=slotStart('2030-11-11',10),charger={id:'p1',open:0,close:24,ports:2,paused:false},b={chargerId:'p1',status:'reserved',start,end:start+3600000};assert.equal(validateBooking(charger,[b],start,.25,0),null);assert.match(validateBooking(charger,[b,{...b}],start,.25,0),/every port/);});
test('back-to-back public bookings do not double-count simultaneous occupancy',()=>{const start=slotStart('2030-11-11',10),charger={id:'p1',open:0,close:24,ports:2,paused:false};const a={chargerId:'p1',status:'reserved',start,end:start+3600000},b={...a,start:a.end,end:a.end+3600000};assert.equal(validateBooking(charger,[a,b],start,2,0),null);});
test('session stops at battery headroom before the time limit',()=>{const b=stepSession({duration:1,minutes:0,energy:0,energyLimit:10},120);assert.equal(b.energy,10);assert.equal(b.minutes,5);});

import {targetEnergy,chargeTime,openSlots} from '../dist/domain.mjs';

test('charge goal clamps to headroom and uses the fastest compatible vehicle-limited plug',()=>{
  const v={capacity:40,percent:35,maxAC:7.4,maxDC:60,connectors:['type2','ccs2']};
  const station={connectors:[{type:'type2',power:22},{type:'ccs2',power:120},{type:'unknown',power:350}]};
  assert.equal(targetEnergy(v,80),18);
  assert.equal(targetEnergy(v,25),0);
  assert.equal(targetEnergy(v,110),26);
  assert.deepEqual(chargeTime(station,v,18),{type:'ccs2',kw:60,minutes:18});
  assert.equal(chargeTime(station,{...v,maxDC:0},18).minutes,146);
  assert.equal(chargeTime(station,{...v,connectors:['socket16']},18),null);
  assert.equal(chargeTime({connectors:[{type:'type2',power:null}]},v,18),null);
  assert.equal(chargeTime(station,v,0),null);
  assert.equal(targetEnergy({capacity:3.5,percent:45},80),1.225);
});

test('slot picker respects IST, remaining ports, hours, duration and cancellations',()=>{
  const date='2035-01-05',now=slotStart(date,8);
  const c={id:'spot',kind:'public',open:7,close:13,ports:2};
  const b={chargerId:'spot',status:'reserved',start:slotStart(date,10),end:slotStart(date,11)};
  assert.deepEqual(openSlots(c,[b],date,2,now),[9,10,11]);
  assert.deepEqual(openSlots(c,[b,b],date,2,now),[11]);
  assert.deepEqual(openSlots(c,[b,{...b,status:'cancelled'}],date,2,now),[9,10,11]);
  assert.deepEqual(openSlots(c,[],date,3,now),[]);
  assert.deepEqual(openSlots({...c,paused:true},[],date,.25,now),[]);
  assert.deepEqual(openSlots({...c,kind:'home'},[],date,.25,now),[]);
});
