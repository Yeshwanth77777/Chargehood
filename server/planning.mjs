export function forecast(samples, hour, now=Date.now()) {
 const matches=samples.filter(s=>s.hour===hour);
 const average=matches.length?matches.reduce((a,s)=>a+s.count,0)/matches.length:0;
 return {expected:Math.round(average*10)/10,observations:matches.length,method:'Historical hourly mean',generatedAt:new Date(now).toISOString()};
}
export function priceAdvice(chargers, target, demand) {
 const peers=chargers.filter(c=>c.id!==target.id&&c.connector===target.connector&&Math.abs(c.power-target.power)<=Math.max(5,target.power*.5)).map(c=>c.rate).sort((a,b)=>a-b);
 const median=peers.length?(peers[Math.floor((peers.length-1)/2)]+peers[Math.ceil((peers.length-1)/2)])/2:target.rate;
 const factor=demand>=5?1.08:demand<=1?.95:1;
 return {recommended:Math.round(median*factor*100)/100,median,peerCount:peers.length,reason:'Comparable connector prices adjusted for forecast demand'};
}
// Search on arrival charge as well as location. With constant per-kWh costs
// a stop can supply just the next leg or fill up before a dearer station.
// Dominated arrivals (more expensive and no more battery) need no expansion.
export function optimizeRoute({matrix,stations,capacity,percent,consumption,reserve,connectors,availableOnly=true,maxPower=350,priority='balanced'}){
 if(![capacity,percent,consumption,reserve,maxPower].every(Number.isFinite)||capacity<=0||maxPower<=0||consumption<=0||percent<0||percent>100||reserve<0||reserve>=100)throw Error('Invalid battery settings.');
 const n=matrix.length,end=n-1;
 if(n<2||matrix.some(row=>row.length!==n))throw Error('Invalid road distance matrix.');
 const floor=capacity*reserve/100, eps=1e-8;
 const labels=Array.from({length:n},()=>[]),pending=[];
 function add(node){
  const list=labels[node.at];
  if(list.some(l=>l.score<=node.score+eps&&l.battery>=node.battery-eps))return;
  for(const l of list)if(node.score<=l.score+eps&&node.battery>=l.battery-eps)l.stale=true;
  labels[node.at]=list.filter(l=>!l.stale);labels[node.at].push(node);pending.push(node);
 }
 add({at:0,battery:capacity*percent/100,score:0,km:0,cost:0,minutes:0,stops:[],leg:0});
 const round=x=>Math.round(x*100)/100;
 while(pending.length){
  pending.sort((a,b)=>b.score-a.score);
  const a=pending.pop();if(a.stale)continue;
  if(a.at===end)return {feasible:true,stops:a.stops,totalKm:round(a.km),totalCost:round(a.cost),chargeMinutes:Math.ceil(a.minutes-1e-8),arrivalPercent:round(a.battery*100/capacity)};
  const s=stations[a.at-1];
  for(let j=1;j<n;j++){
   const next=stations[j-1],km=matrix[a.at][j];
   if(j===a.at||!Number.isFinite(km)||km<0)continue;
   if(j!==end&&(!next||next.paused||!connectors.includes(next.connector)||!(next.power>0)||(availableOnly&&next.available===false)))continue;
   const use=km*consumption/100,need=use+floor;
   if(need>capacity+eps||(!s&&need>a.battery+eps))continue;
   const choices=!s?[a.battery]:[Math.max(need,a.battery)];
   if(s&&j!==end&&choices[0]<capacity-eps)choices.push(capacity);
   for(const departure of choices){
    const charge=departure-a.battery,minutes=s?60*charge/Math.min(maxPower,s.power):0;
    const cost=s?charge*s.rate:0;
    const time=km*1.2+minutes+(charge>eps?5:0);
    const score=a.score+time+(priority==='time'?0:priority==='cost'?10:.35)*cost;
    const stops=charge>eps?[...a.stops,{...s,legKm:round(a.leg),chargeKwh:round(charge),cost:round(cost),minutes:Math.ceil(minutes-eps),arrivalPercent:round(a.battery*100/capacity),targetPercent:Math.ceil(departure*100/capacity-eps)}]:a.stops;
    add({at:j,battery:departure-use,score,km:a.km+km,cost:a.cost+cost,minutes:a.minutes+minutes,stops,leg:charge>eps?km:a.leg+km});
   }
  }
 }
 return {feasible:false,stops:[],reason:'No compatible reachable charging chain in the available network.'};
}
