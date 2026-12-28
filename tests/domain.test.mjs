import test from 'node:test';
import assert from 'node:assert/strict';
import {bill,slotStart,validateBooking,stepSession,istDate} from '../dist/domain.mjs';
const charger={id:'c1',open:7,close:22,paused:false};
const now=slotStart('2030-11-11',8),start=slotStart('2030-11-11',10);
test('slot times are anchored to India regardless of browser timezone',()=>{assert.equal(new Date(start).toISOString(),'2030-11-11T04:30:00.000Z');assert.equal(istDate(new Date('2030-11-10T20:00:00Z')),'2030-11-11');});
test('reserves a future slot within host hours',()=>assert.equal(validateBooking(charger,[],start,2,now),null));
test('rejects past and invalid slots',()=>{assert.match(validateBooking(charger,[],now,1,now),/future/);assert.match(validateBooking(charger,[],NaN,1,now),/future/);assert.match(validateBooking(charger,[],start,0,now),/duration/);});
test('rejects slots extending after closing or before opening',()=>{assert.match(validateBooking(charger,[],slotStart('2030-11-12',21),2,now),/within/);assert.match(validateBooking(charger,[],slotStart('2030-11-12',6),1,now),/within/);});
test('paused chargers reject bookings',()=>assert.match(validateBooking({...charger,paused:true},[],start,1,now),/unavailable/));
test('overlapping and enclosing slots are rejected for the same charger',()=>{const booked=[{chargerId:'c1',status:'reserved',start,end:start+2*3600000}];assert.match(validateBooking(charger,booked,start+3600000,1,now),/overlaps/);assert.match(validateBooking(charger,booked,start-3600000,3,now),/overlaps/);});
test('adjacent slots, other chargers and cancelled slots do not conflict',()=>{const booking={chargerId:'c1',status:'reserved',start,end:start+3600000};assert.equal(validateBooking(charger,[booking],booking.end,1,now),null);assert.equal(validateBooking(charger,[{...booking,chargerId:'c2'}],start,1,now),null);assert.equal(validateBooking(charger,[{...booking,status:'cancelled'}],start,1,now),null);});
test('active sessions block their reserved slot',()=>assert.match(validateBooking(charger,[{chargerId:'c1',status:'charging',start,end:start+3600000}],start,1,now),/overlaps/));
test('bill uses consumed energy with separate fee rounded to paise',()=>{assert.deepEqual(bill(5,12),{energyCost:60,fee:4.8,total:64.8});assert.deepEqual(bill(1.85,11),{energyCost:20.35,fee:1.63,total:21.98});assert.deepEqual(bill(0,12),{energyCost:0,fee:0,total:0});});
test('simulation uses elapsed energy and caps at the reserved duration',()=>{let b={duration:1,minutes:0,energy:0};b=stepSession(b,7.4);assert.equal(b.energy,1.85);assert.equal(b.minutes,15);for(let i=0;i<6;i++)b=stepSession(b,7.4);assert.equal(b.minutes,60);assert.equal(b.energy,7.4);});

import {profileActivity,localProfile} from '../dist/domain.mjs';

test('profile activity counts completed sessions and buckets paid amounts by IST payment month',()=>{
 const start=slotStart('2031-02-01',0);
 const paid=paidAt=>({status:'completed',energy:1.25,payment:{status:'paid',amountPaise:6543,paidAt}});
 const stats=profileActivity([paid(start-1),paid(start),{status:'completed',energy:2,payment:{status:'unpaid'}},
  {status:'cancelled',energy:100},{status:'reserved'},{status:'charging',energy:5}],new Date(start));
 assert.deepEqual(stats,{sessions:3,energy:4.5,paidPaise:13086,monthPaise:6543,outstanding:1,reserved:1,charging:1});
});
test('local profile defaults prevent invalid stored options and remote image links',()=>{
 const profile=localProfile({name:'  ',budget:-5,compatible:'false',reminder:-1,sort:'bad',mode:'x',photo:'file:///foo.png'});
 assert.deepEqual(profile,localProfile());
 assert.equal(localProfile({reminder:0}).reminder,0);
});
