export const FEE_RATE = 0.08;
export function money(value) { return new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2 }).format(value); }
export function istDate(date = new Date()) { return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(date); }
export function slotStart(date, hour) { return new Date(`${date}T${String(hour).padStart(2,'0')}:00:00+05:30`).getTime(); }
export function overlaps(a, b) { return a.start < b.end && a.end > b.start; }
export function validateBooking(charger, bookings, start, duration, now = Date.now()) {
  if (!charger || charger.paused) return 'This charger is currently unavailable.';
  if (!Number.isFinite(start) || start <= now) return 'Choose a future start time.';
  if (![.25,.5,1,2,3].includes(duration)) return 'Choose a supported charging duration.';
  const hour = Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',hourCycle:'h23'}).format(new Date(start)));
  if (hour < charger.open || hour + duration > charger.close) return `Choose a slot within ${charger.open}:00–${charger.close}:00 IST.`;
  const range = {start,end:start+duration*3600000};
  const events=[];
  for(const b of bookings.filter(b=>b.chargerId===charger.id && ['reserved','charging'].includes(b.status) && overlaps(range,b))){events.push([Math.max(b.start,range.start),1],[Math.min(b.end,range.end),-1]);}
  events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let occupied=0;
  for(const [,delta] of events){occupied+=delta;if(occupied>=(charger.ports||1))return 'This slot overlaps existing bookings on every port. Choose another time.';}
  return null;
}
export function bill(energy, rate) {
  const energyCost = Math.round(energy*rate*100)/100;
  const fee = Math.round(energyCost*FEE_RATE*100)/100;
  return {energyCost,fee,total:Math.round((energyCost+fee)*100)/100};
}
export function stepSession(booking, power) {
  const energyMinutes=Number.isFinite(booking.energyLimit)?booking.energyLimit/power*60:Infinity;
  const minutes = Math.min(booking.duration*60,energyMinutes,(booking.minutes||0)+15);
  return {...booking,minutes,energy:Math.round(power*minutes/60*1000)/1000};
}

export function tripEstimate({capacity,percent,consumption,distance,reserve}) {
  if (![capacity,percent,consumption,distance,reserve].every(Number.isFinite) || capacity<=0 || consumption<=0 || distance<0 || percent<0 || percent>100 || reserve<0 || reserve>=100) throw new Error('Enter valid battery, distance and consumption values.');
  const available=capacity*percent/100, reserveEnergy=capacity*reserve/100, journeyEnergy=distance*consumption/100;
  return {available,journeyEnergy,rangeKm:Math.max(0,(available-reserveEnergy)/consumption*100),chargeNeeded:Math.max(0,journeyEnergy+reserveEnergy-available),arrivalPercent:Math.max(0,(available-journeyEnergy)/capacity*100),minimumStops:Math.max(0,Math.ceil(Math.max(0,journeyEnergy+reserveEnergy-available)/(capacity*(1-reserve/100)||Infinity)))};
}
export function freshWallet(){return {balancePaise:50000,ledger:[{id:'demo-welcome',type:'credit',amountPaise:50000,label:'Welcome demo credits',method:'Demo',createdAt:Date.now()}]};}
export function topUpWallet(wallet,amount,id){
  if (![100,250,500,1000].includes(amount)) throw new Error('Choose a supported demo top-up amount.');
  if(wallet.ledger.some(t=>t.id===id))return wallet;
  if(wallet.balancePaise+amount*100>10000000)throw new Error('Demo wallet balance limit reached.');
  return {...wallet,balancePaise:wallet.balancePaise+amount*100,ledger:[{id,type:'credit',amountPaise:amount*100,label:'Demo top-up',method:'Simulated UPI',createdAt:Date.now()},...wallet.ledger]};
}
export function settlePayment(wallet,booking,method,id){
  if(booking.status!=='completed')throw new Error('End the charging session before paying.');
  if(!['wallet','upi'].includes(method))throw new Error('Choose a supported payment method.');
  if(booking.payment?.status==='paid')return {wallet,booking};
  const amountPaise=Math.round(bill(booking.energy,booking.rate).total*100);
  if(!Number.isFinite(amountPaise)||amountPaise<0)throw new Error('Invalid demo bill.');
  if(method==='wallet'&&wallet.balancePaise<amountPaise)throw new Error('Not enough demo credits. Top up your wallet or choose demo UPI.');
  const next={...booking,payment:{status:'paid',method,amountPaise,id,paidAt:Date.now()}};
  const ledger={id,bookingId:booking.id,type:method==='wallet'?'debit':'external',amountPaise,label:booking.chargerName,method:method==='wallet'?'Demo wallet':'Simulated UPI',createdAt:Date.now()};
  return {booking:next,wallet:{balancePaise:wallet.balancePaise-(method==='wallet'?amountPaise:0),ledger:[ledger,...wallet.ledger]}};
}
export function resolveStationCode(raw,chargers){
  const code=String(raw||'').trim().toUpperCase();
  if(code.startsWith('UPI:'))throw new Error('That is a payment QR. This scanner accepts Chargehood station codes only. No payment was initiated.');
  const c=chargers.find(c=>`CH-${c.id}`.toUpperCase()===code);
  if(!c)throw new Error('Station code not found. Try CH-P1 or CH-C1.');
  return c;
}

// Keep the goal in the same 0.001 kWh units as the session simulator.
export function targetEnergy(vehicle, percent) {
  const target = Math.max(vehicle.percent, Math.min(100, percent));
  return Math.round(vehicle.capacity * (target - vehicle.percent) * 10) / 1000;
}

export function chargeTime(station, vehicle, energy) {
  if (!(energy > 0) || !Number.isFinite(energy)) return null;
  const plugs = station.connectors || [{type:station.connector, power:station.power}];
  let best = null;
  for (const {type, power} of plugs) {
    if (!vehicle.connectors.includes(type) || !Number.isFinite(power)) continue;
    const kw = Math.min(power, type === 'ccs2' ? vehicle.maxDC : vehicle.maxAC);
    if (kw > 0 && (!best || kw > best.kw)) {
      best = {type, kw, minutes:Math.ceil(energy * 60 / kw - 1e-9)};
    }
  }
  return best;
}

export function slotSizes(charger) {
  return charger.kind === 'public' ? [.25, .5, 1, 2] : [1, 2, 3];
}

export function openSlots(charger, bookings, date, duration, now = Date.now()) {
  if (!charger || !slotSizes(charger).includes(duration)) return [];
  const hours = [];
  for (let hour = charger.open; hour < charger.close; hour++) {
    if (!validateBooking(charger, bookings, slotStart(date, hour), duration, now)) hours.push(hour);
  }
  return hours;
}

// The local driver profile never substitutes for an authenticated network user.
export function localProfile(raw = {}) {
  const clean = (v, max) => typeof v === 'string' ? v.trim().slice(0,max) : '';
  return {
    name:clean(raw?.name,48) || 'Yeshz',
    city:clean(raw?.city,48),
    bio:clean(raw?.bio,120),
    color:['lime','mint','sky','lilac','peach'].includes(raw?.color) ? raw.color : 'lime',
    photo:typeof raw?.photo === 'string' && raw.photo.length <= 150000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(raw.photo) ? raw.photo : '',
    mode:raw?.mode === 'demo' ? 'demo' : 'real',
    compatible:raw?.compatible === true,
    sort:['time','cost','finish'].includes(raw?.sort) ? raw.sort : 'time',
    reminder:[0,15,30,60].includes(raw?.reminder) ? raw.reminder : 15,
    budget:Number.isInteger(raw?.budget) && raw.budget > 0 && raw.budget <= 1000000 ? raw.budget : 0
  };
}

export function profileActivity(bookings, now = new Date()) {
  const month = istDate(now).slice(0,7);
  const stats = {sessions:0, energy:0, paidPaise:0, monthPaise:0, outstanding:0, reserved:0, charging:0};
  for (const booking of bookings) {
    if (booking.status === 'reserved') stats.reserved++;
    if (booking.status === 'charging') stats.charging++;
    if (booking.status !== 'completed') continue;
    stats.sessions++;
    if (Number.isFinite(booking.energy)) stats.energy += booking.energy;
    const payment = booking.payment;
    if (payment?.status !== 'paid') {
      stats.outstanding++;
      continue;
    }
    if (!Number.isSafeInteger(payment.amountPaise) || payment.amountPaise < 0) continue;
    stats.paidPaise += payment.amountPaise;
    if (Number.isFinite(payment.paidAt) && Math.abs(payment.paidAt) <= 8.64e15 &&
        istDate(new Date(payment.paidAt)).startsWith(month)) stats.monthPaise += payment.amountPaise;
  }
  return stats;
}

// v5. Dates in booking controls are calendar dates in IST.
export function repeatDates(date, weeks, weekdays) {
 const first=Date.parse(date+'T00:00:00Z');
 if(!Number.isFinite(first)||!Number.isInteger(weeks)||weeks<1||weeks>8) return [];
 const days=new Set(weekdays.map(Number));
 days.add(new Date(first).getUTCDay());
 const dates=[];
 for(let i=0;i<weeks*7;i++){
  const day=new Date(first+i*86400000);
  if(days.has(day.getUTCDay()))dates.push(day.toISOString().slice(0,10));
 }
 return dates;
}
export function deadlineOptions(chargers, busy, vehicle, target, by, budget=Infinity, now=Date.now()){
 const energy=targetEnergy(vehicle,target), options=[];
 if(!Number.isFinite(by)||by<=now||target>100||energy<=0)return options;
 for(const c of chargers){
  const t=chargeTime(c,vehicle,energy),total=bill(energy,c.rate).total;
  if(c.paused||!t||total>budget)continue;
  const duration=slotSizes(c).find(h=>h*60>=t.minutes);
  if(!duration)continue;
  for(let i=0;i<=30;i++){
   const date=istDate(new Date(now+i*86400000));
   if(slotStart(date,0)>by)break;
   const hour=openSlots(c,busy,date,duration,now)[0];
   if(hour===undefined)continue;
   const start=slotStart(date,hour),finish=start+t.minutes*60000;
   if(finish<=by)options.push({c,energy,total,duration,start,finish,date,hour,...t});
   break;
  }
 }
 return options.sort((a,b)=>a.total-b.total||a.finish-b.finish);
}

// A queue entry holds one port only during the claim window. Process FIFO.
export function progressQueue(queue,chargers,bookings,now=Date.now()){
 const active=[],busy=[...bookings],alerts=[];
 for(const q of queue){
  const c=chargers.find(x=>x.id===q.chargerId);
  if(!c||q.start<=now||(q.until&&q.until<=now))continue;
  const entry={...q};
  if(!validateBooking(c,busy,q.start,q.duration,now)){
   if(!q.until){entry.until=Math.min(q.start,now+120000);alerts.push(entry);}
   busy.push({...q,status:'reserved'});
  }else delete entry.until;
  active.push(entry);
 }
 return {active,busy,alerts};
}

export function stationScore(id,bookings,reports){
 const history=bookings.filter(b=>b.chargerId===id);
 const completed=history.filter(b=>b.status==='completed'&&b.energy>0).length;
 const cancelled=history.filter(b=>b.status==='cancelled').length;
 const feedback=reports.filter(r=>r.station===id);
 // Add one positive and one negative prior to temper very small samples.
 let points=1+completed,weight=2+completed+cancelled;
 for(const r of feedback){
  if(r.kind==='working'){points++;weight++;}
  if(r.kind==='broken'||r.kind==='blocked')weight++;
  if(r.kind==='queue'){points+=.5;weight++;}
  if(Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5){points+=(r.rating-1)/4;weight++;}
 }
 return {score:weight===2?null:Math.round(100*points/weight),completed,cancelled,reports:feedback.length};
}

export function greenStats(bookings,vehicle,settings,now=new Date()){
 const months=[],totals={km:0,kwh:0,spend:0,litres:0,saved:0,co2:0,count:0};
 const anchor=istDate(now).slice(0,7);
 for(let i=5;i>=0;i--){
  const date=new Date(anchor+'-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth()-i);
  months.push({key:date.toISOString().slice(0,7),...totals});
 }
 for(const b of bookings){
  if(b.status!=='completed'||b.payment?.status!=='paid'||!(b.energy>0))continue;
  const km=b.energy*100/(b.vehicleConsumption||vehicle.consumption),litres=km/settings.mileage;
  const spend=b.payment.amountPaise/100;
  const month=istDate(new Date(b.payment.paidAt||b.end||now)).slice(0,7);
  for(const row of [totals,months.find(m=>m.key===month)].filter(Boolean)){
   row.km+=km;row.kwh+=b.energy;row.spend+=spend;row.litres+=litres;
   row.saved+=litres*settings.petrol-spend;
   row.co2+=litres*settings.tailpipe-b.energy*settings.grid;
   row.count++;
  }
 }
 return {totals,months};
}

// Illustrative stops on a manual route. Allow a top-up at km 0 for low starts.
export function partialPlan(vehicle,plan,charger){
 const {capacity,percent,consumption}=vehicle, {reserve,distance}=plan;
 const power=chargeTime(charger,vehicle,1)?.kw;
 if(!power||!(consumption>0&&capacity>0&&reserve<100&&distance>0))return [];
 const kWhPerKm=consumption/100, floor=capacity*reserve/100;
 let at=0,battery=capacity*percent/100;
 const steps=[];
 while((distance-at)*kWhPerKm+floor>battery+1e-8){
  const reach=Math.max(0,(battery-floor)/kWhPerKm);
  at+=reach;battery=Math.min(battery,floor);
  const remaining=distance-at, range=(capacity-floor)/kWhPerKm;
  // Spread the remaining energy evenly across the minimum possible stops.
  const legs=Math.ceil(remaining/range-1e-9);
  const next=remaining/Math.max(1,legs);
  const energy=next*kWhPerKm+floor-battery;
  battery+=energy;
  steps.push({at,energy,percent:100*battery/capacity,minutes:Math.ceil(energy*60/power-1e-8),cost:bill(energy,charger.rate).total});
  if(steps.length>5000)break;
 }
 return steps;
}
