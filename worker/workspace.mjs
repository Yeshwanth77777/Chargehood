// One revision covers a reservation, its simulated payment, and its ledger entry.
export const workspaceLimit=900000;
export function validWorkspace(s){
 const finite=Number.isFinite, id=x=>typeof x==='string'&&/^[\w-]{1,100}$/.test(x);
 const time=x=>Number.isSafeInteger(x)&&x>0&&x<8.64e15;
 const list=(a,f)=>Array.isArray(a)&&a.every(f);
 const plug=x=>['type2','ccs2','socket16'].includes(x);
 const v=s?.vehicle,w=s?.wallet;
 if(!s||s.version!==2||!s.profile||typeof s.profile.name!=='string'||!s.profile.name.trim()||s.profile.name.length>48)return false;
 if(!v||typeof v.name!=='string'||!list(v.connectors,plug)||!v.connectors.length||
   ![v.capacity,v.percent,v.consumption,v.maxAC,v.maxDC,s.plan?.distance,s.plan?.reserve].every(finite)||
   v.capacity<=0||v.percent<0||v.percent>100||v.consumption<=0||v.maxAC<=0||v.maxDC<0)return false;
 if(!list(s.saved,x=>typeof x==='string'&&x.length<=400)||!list(s.chargers,c=>c&&id(c.id)&&plug(c.connector)&&
   ['home','apartment','public'].includes(c.kind)&&['','blue','sand','cyan'].includes(c.color)&&
   ['name','area','host','access'].every(k=>typeof c[k]==='string')&&[c.power,c.rate,c.x,c.y].every(finite)&&
   Number.isInteger(c.open)&&Number.isInteger(c.close)&&c.open>=0&&c.open<c.close&&c.close<=24&&
   (c.ports===undefined||Number.isInteger(c.ports))&&(c.distance==null||finite(c.distance))&&
   (!c.amenities||list(c.amenities,a=>typeof a==='string'))))return false;
 if(!list(s.bookings,b=>b&&id(b.id)&&id(b.chargerId)&&time(b.start)&&time(b.end)&&b.start<b.end&&
   ['reserved','charging','completed','cancelled'].includes(b.status)&&[b.rate,b.power,b.energy,b.minutes,b.duration,b.energyLimit].every(finite)&&
   (b.goalKwh==null||finite(b.goalKwh))))return false;
 // Optional fields preserve compatibility with earlier workspaces.
 if(s.parked!==undefined&&!list(s.parked,x=>x&&id(x.uid)&&typeof x.name==='string'&&list(x.connectors,plug)&&x.connectors.length&&
   [x.capacity,x.percent,x.consumption,x.maxAC,x.maxDC].every(finite)&&x.capacity>0&&x.percent>=0&&x.percent<=100&&x.consumption>0&&x.maxAC>0&&x.maxDC>=0))return false;
 if(s.queue!==undefined&&!list(s.queue,q=>q&&id(q.id)&&id(q.vehicleId)&&id(q.chargerId)&&time(q.start)&&time(q.end)&&
   [.25,.5,1,2,3].includes(q.duration)&&q.end===q.start+q.duration*3600000&&(q.until==null||time(q.until))))return false;
 if(s.impact!==undefined&&(!s.impact||!['mileage','petrol','tailpipe','grid'].every(k=>finite(s.impact[k])&&s.impact[k]>=0&&s.impact[k]<=1000)||s.impact.mileage<.1))return false;
 if(s.reports!==undefined&&!list(s.reports,r=>r&&id(r.id)&&time(r.time)&&typeof r.station==='string'&&
   ['queue','price','working','blocked','broken'].includes(r.kind)&&typeof r.note==='string'&&r.note.length<=240&&
   typeof r.photo==='string'&&r.photo.length<=52000&&(!r.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.photo))))return false;
 if(!w||!Number.isSafeInteger(w.balancePaise)||w.balancePaise<0||!list(w.ledger,t=>t&&id(t.id)&&
   ['credit','debit','external'].includes(t.type)&&Number.isSafeInteger(t.amountPaise)&&t.amountPaise>=0&&time(t.createdAt)))return false;
 return w.balancePaise===w.ledger.reduce((n,t)=>n+(t.type==='credit'?t.amountPaise:t.type==='debit'?-t.amountPaise:0),0);
}

// Both adapters derive the owner exclusively from the verified request identity.
export async function workspaceApi(request,db,user,provider){
 const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
  'content-type':'application/json','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
 const url=new URL(request.url),origin=request.headers.get('origin');
 if((origin||request.method!=='GET')&&origin!==url.origin)return respond({error:'Same-origin request required.'},403);
 if(!user)return respond({provider,user:null},401);
 try{
  if(request.method==='GET'){
   const since=Number(url.searchParams.get('since')??-1);
   const row=await db.first('SELECT revision, CASE WHEN revision=? THEN NULL ELSE payload END AS payload FROM account_workspaces WHERE owner=?',since,user.id);
   return respond({user,provider,revision:row?.revision??0,state:row?.payload?JSON.parse(row.payload):null});
  }
  if(request.method!=='POST')return respond({error:'Method not allowed.'},405);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return respond({error:'JSON required.'},415);
  if(Number(request.headers.get('content-length'))>workspaceLimit)return respond({error:'Workspace too large.'},413);
  const bytes=await request.arrayBuffer();
  if(bytes.byteLength>workspaceLimit)return respond({error:'Workspace too large.'},413);
  let b;
  try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{return respond({error:'Invalid request.'},400);}
  if(b?.owner!==user.id)return respond({error:'The signed-in account changed.'},403);
  const {state,revision,changeId}=b;
  if(!Number.isSafeInteger(revision)||revision<0||typeof changeId!=='string'||!/^[a-zA-Z0-9-]{8,90}$/.test(changeId)||!validWorkspace(state))
   return respond({error:'Invalid account data.'},400);
  const payload=JSON.stringify(state);
  const result=revision===0
    ?await db.first('INSERT INTO account_workspaces(owner, revision, change_id, payload) VALUES(?,1,?,?) ON CONFLICT(owner) DO NOTHING RETURNING revision',user.id,changeId,payload)
    :await db.first('UPDATE account_workspaces SET payload=?, change_id=?, revision=revision+1 WHERE owner=? AND revision=? RETURNING revision',payload,changeId,user.id,revision);
  if(result)return respond({revision:result.revision});
  const last=await db.first('SELECT revision, change_id FROM account_workspaces WHERE owner=?',user.id);
  if(last?.change_id===changeId&&last.revision===revision+1)return respond({revision:last.revision});
  return respond({error:'A newer version is available.'},409);
 }catch{return respond({error:'Account storage is temporarily unavailable.'},503);}
}

export function siteWorkspace(request,env){
 const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');
 let name=email?.split('@')[0]||'Driver';
 if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8'){
  try{name=decodeURIComponent(request.headers.get('oai-authenticated-user-full-name')||'')||name;}catch{}
 }
 const user=id&&email?{id,email,name}:null;
 return workspaceApi(request,{first:(sql,...args)=>env.DB.prepare(sql).bind(...args).first()},user,'site');
}
