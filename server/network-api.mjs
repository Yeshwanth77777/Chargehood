import {communityTools} from './community.mjs';
import {randomUUID} from 'node:crypto';
import {forecast,priceAdvice,optimizeRoute} from './planning.mjs';
const reply=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
const cookie=r=>r.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('ch_session='))?.slice(11);
const text=(v,max=100)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max?v.trim():null;
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const connectors=['ccs2','type2','socket16','type1','chademo'];
const hourIST=t=>Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',hourCycle:'h23'}).format(new Date(t)));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const coord=p=>p&&number(p.lat,-90,90)&&number(p.lng,-180,180);
export function createNetworkApi(store,{fetcher=globalThis.fetch,env={}}={}){
 const {one,all,run,transaction,register,login,session,logout}=store;
 const community=communityTools(store,fail);
 const attempts=new Map(),routeCache=new Map();
 function state(user){
  const chargers=all('SELECT c.*,u.name host_name FROM chargers c JOIN users u ON u.id=c.host_id');
  const requests=all('SELECT r.*,u.name driver_name FROM requests r JOIN users u ON u.id=r.driver_id WHERE r.status=\'open\' OR r.driver_id=? ORDER BY r.created DESC',user?.id||'');
  const offers=all('SELECT o.*,c.name charger_name,u.name host_name FROM offers o JOIN chargers c ON c.id=o.charger_id JOIN users u ON u.id=o.host_id WHERE o.host_id=? OR o.request_id IN (SELECT id FROM requests WHERE driver_id=?)',user?.id||'',user?.id||'');
  community.annotate(offers,user);
  const bookings=user?all('SELECT b.*,c.name charger_name FROM bookings b JOIN chargers c ON c.id=b.charger_id WHERE b.driver_id=? OR b.host_id=? ORDER BY b.start DESC',user.id,user.id):[];
  const transactions=user?all('SELECT t.* FROM transactions t JOIN bookings b ON b.id=t.booking_id WHERE b.driver_id=? OR b.host_id=?',user.id,user.id):[];
  return {user,chargers,requests,offers,bookings,transactions,mode:'simulated community network'};
 }
 async function routing(body,user){
  if(!coord(body.origin)||!coord(body.destination)||!Array.isArray(body.connectors)||!body.connectors.every(c=>connectors.includes(c)))fail('Enter valid coordinates and connectors.');
  if(!number(body.capacity,1,500)||!number(body.percent,0,100)||!number(body.consumption,1,100)||!number(body.reserve,0,99)||(body.maxPower!=null&&!number(body.maxPower,.1,350)))fail('Check battery and power limits.');
  const stations=all('SELECT * FROM chargers WHERE paused=0').filter(c=>body.connectors.includes(c.connector)).slice(0,60).map(c=>({...c,available:!one('SELECT id FROM bookings WHERE charger_id=? AND status=\'confirmed\' AND start<=? AND end>?',c.id,Date.now(),Date.now())}));
  const points=[body.origin,...stations,body.destination],coords=points.map(p=>p.lng+','+p.lat).join(';');
  const base=env.OSRM_BASE_URL||'https://router.project-osrm.org';
  let cached=routeCache.get(coords);
  if(!cached||Date.now()-cached.at>300000){
   try{const res=await fetcher(base+'/table/v1/driving/'+coords+'?annotations=distance',{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error();const data=await res.json();if(data.code!=='Ok'||!Array.isArray(data.distances))throw Error();cached={matrix:data.distances.map(row=>row.map(v=>v==null?null:v/1000)),at:Date.now()};if(routeCache.size>50)routeCache.clear();routeCache.set(coords,cached);}catch{fail('Road routing is unavailable. Please try again later.',502);}
  }
  const result=optimizeRoute({...body,matrix:cached.matrix,stations});
  if(result.feasible){
   const waypoints=[body.origin,...result.stops,body.destination].map(p=>p.lng+','+p.lat).join(';');
   try{const res=await fetcher(base+'/route/v1/driving/'+waypoints+'?overview=full&geometries=geojson',{signal:AbortSignal.timeout(15000)});const data=await res.json();if(res.ok&&data.code==='Ok')result.geometry=data.routes[0].geometry;}catch{}
  }
  return {...result,source:'OSRM road distances',network:'Simulated charger locations, rates and availability'};
 }
 return async function handle(request){
  const url=new URL(request.url),method=request.method,token=cookie(request),user=session(token);
  try{
   if(method!=='GET'){
    const origin=request.headers.get('origin');if(origin!==url.origin)fail('Same-origin request required.',403);
    if(!request.headers.get('content-type')?.startsWith('application/json'))fail('JSON required.',415);
   }
   if(method==='GET'&&url.pathname==='/api/network/reports')return reply(community.reports(user));
   if(method==='GET'&&url.pathname==='/api/network/state')return reply(state(user));
   if(method!=='POST')return reply({error:'Not found.'},404);
   const raw=await request.text();if(raw.length>(url.pathname==='/api/network/reports'?62000:16000))fail('Request too large.',413);
   let b;try{b=JSON.parse(raw);}catch{fail('Invalid JSON.');}
   if(!b||typeof b!=='object')fail('Invalid request.');
   if(['/api/network/register','/api/network/login'].includes(url.pathname)){
    const key=request.headers.get('x-forwarded-for')||'local';const count=attempts.get(key)||{n:0,at:Date.now()};if(Date.now()-count.at>60000){count.n=0;count.at=Date.now();}if(++count.n>30)fail('Too many attempts. Try again in a minute.',429);attempts.set(key,count);if(attempts.size>5000)attempts.clear();
    const email=text(b.email,254)?.toLowerCase(),password=typeof b.password==='string'?b.password:'';
    if(!email||!/^\S+@\S+\.\S+$/.test(email)||password.length<8||password.length>128)fail('Enter a valid email and password of 8–128 characters.');
    if(url.pathname.endsWith('/register')){
     const name=text(b.name,60);if(!name||!['driver','host'].includes(b.role))fail('Enter a name and account role.');
     if(one('SELECT id FROM users WHERE email=?',email))fail('Email is already registered.',409);
     register(email,name,b.role,password);
    }
    const auth=login(email,password);if(!auth)fail('Invalid email or password.',401);
    return reply({user:auth.user},200,{'set-cookie':'ch_session='+auth.token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800'+(url.protocol==='https:'?'; Secure':'')});
   }
   if(!user)fail('Sign in to continue.',401);
   if(url.pathname==='/api/network/reports')return reply(community.reports(user,b));
   if(url.pathname==='/api/network/release'){transaction(()=>community.release(String(b.bookingId),user));return reply(state(user));}
   if(url.pathname==='/api/network/route')return reply(await routing(b,user));
   if(url.pathname==='/api/network/logout'){logout(token);return reply({ok:true},200,{'set-cookie':'ch_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});}
   if(url.pathname==='/api/network/request'){
    if(user.role!=='driver')fail('Driver account required.',403);
    const area=text(b.area,80);if(!area||!connectors.includes(b.connector)||!number(b.kwh,1,200)||!number(b.start,Date.now()+60000,Date.now()+30*86400000))fail('Enter a valid area, connector, energy and future time.');
    run('INSERT INTO requests VALUES(?,?,?,?,?,?,?,?)',randomUUID(),user.id,area,b.connector,b.kwh,b.start,'open',Date.now());
   }else if(url.pathname==='/api/network/charger'){
    if(user.role!=='host')fail('Host account required.',403);
    const name=text(b.name,80),area=text(b.area,80);
    if(!name||!area||!coord(b)||!connectors.includes(b.connector)||!number(b.power,1,350)||!number(b.rate,1,100))fail('Enter valid charger details.');
    run('INSERT INTO chargers VALUES(?,?,?,?,?,?,?,?,?,0)',randomUUID(),user.id,name,area,b.lat,b.lng,b.connector,b.power,b.rate);
   }else if(url.pathname==='/api/network/offer'){
    if(user.role!=='host')fail('Host account required.',403);
    transaction(()=>{
     const r=one('SELECT * FROM requests WHERE id=?',String(b.requestId)),c=one('SELECT * FROM chargers WHERE id=? AND host_id=?',String(b.chargerId),user.id);
     if(!r||r.status!=='open'||r.start<=Date.now()||!c||c.paused||c.connector!==r.connector||c.area.toLowerCase()!==r.area.toLowerCase()||!number(b.rate,1,100))fail('Choose an open matching request and your compatible charger.');
     if(one('SELECT id FROM offers WHERE request_id=? AND charger_id=?',r.id,c.id))fail('An offer already exists for this charger.',409);
     run('INSERT INTO offers VALUES(?,?,?,?,?,?)',randomUUID(),r.id,c.id,user.id,b.rate,'open');
    });
   }else if(['confirm','join','leave','claim'].some(k=>url.pathname==='/api/network/'+k)){
    if(user.role!=='driver')fail('Driver account required.',403);
    transaction(()=>{
     const o=one('SELECT o.*,r.driver_id,r.start,r.kwh,r.status request_status,c.power,c.paused FROM offers o JOIN requests r ON r.id=o.request_id JOIN chargers c ON c.id=o.charger_id WHERE o.id=?',String(b.offerId));
     if(!o||o.driver_id!==user.id||o.status!=='open'||o.request_status!=='open'||o.start<=Date.now()||o.paused)fail('Offer is no longer available.',409);
     const end=o.start+Math.ceil(o.kwh/o.power*3600000),kind=url.pathname.split('/').pop();
     community.manage(kind,{...o,end},user.id);
     if(kind==='join'||kind==='leave')return;
     if(one('SELECT id FROM bookings WHERE charger_id=? AND status=\'confirmed\' AND start<? AND end>?',o.charger_id,end,o.start))fail('This charger has a conflicting booking.',409);
     const id=randomUUID();run('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?,?,?,?)',id,o.request_id,o.id,user.id,o.host_id,o.charger_id,o.start,end,o.kwh,o.rate,'confirmed');
     run('UPDATE requests SET status=\'booked\' WHERE id=?',o.request_id);run('UPDATE offers SET status=CASE WHEN id=? THEN \'accepted\' ELSE \'closed\' END WHERE request_id=?',o.id,o.request_id);
     run('INSERT INTO transactions VALUES(?,?,?,?,?)',randomUUID(),id,Math.round(o.kwh*o.rate*100),'simulated',Date.now());
    });
   }else if(url.pathname==='/api/network/cancel'){
    transaction(()=>{const r=one('SELECT * FROM requests WHERE id=? AND driver_id=? AND status=\'open\'',String(b.requestId),user.id);if(!r)fail('Open request not found.',404);run('UPDATE requests SET status=\'cancelled\' WHERE id=?',r.id);run('UPDATE offers SET status=\'closed\' WHERE request_id=?',r.id);});
   }else if(url.pathname==='/api/network/price'){
    if(user.role!=='host'||!number(b.rate,1,100))fail('Host account and valid rate required.',403);
    const result=run('UPDATE chargers SET rate=? WHERE id=? AND host_id=?',b.rate,String(b.chargerId),user.id);if(!result.changes)fail('Charger not found.',404);
   }else if(url.pathname==='/api/network/insights'){
    const chargers=all('SELECT * FROM chargers'),hour=Number.isInteger(b.hour)&&b.hour>=0&&b.hour<24?b.hour:hourIST(Date.now());
    return reply({hour,locations:chargers.map(c=>{const samples=all('SELECT hour,count,simulated FROM demand_samples WHERE charger_id=?',c.id);
   const actual=all('SELECT start FROM requests WHERE area=? AND status!=\'cancelled\'',c.area);
   const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
   const groups=new Map();for(const r of actual){if(hourIST(r.start)!==hour)continue;const day=today.format(new Date(r.start));groups.set(day,(groups.get(day)||0)+1);}
   for(const count of groups.values())samples.push({hour,count,simulated:0});const f=forecast(samples,hour);return {id:c.id,name:c.name,area:c.area,simulated:samples.some(s=>s.simulated),...f,pricing:priceAdvice(chargers,c,f.expected)};})});
   }else return reply({error:'Not found.'},404);
   return reply(state(user));
  }catch(e){return reply({error:e.status?e.message:'The request could not be completed.'},e.status||500);}
 };
}
