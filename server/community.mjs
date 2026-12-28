import {randomUUID} from 'node:crypto';
import {BENGALURU_STATIONS} from '../dist/live-data.mjs';

const ids=new Set([...BENGALURU_STATIONS.map(c=>c.id),'c1','c2','c3','c4','c5','c6','p1','p2','p3','p4']);
export function communityTools({one,run,all},fail){
 function reports(user,b){
  if(!user)fail('Sign in to view reports.',401);
  if(b?.remove){
   if(!run('DELETE FROM reports WHERE id=? AND owner=?',String(b.remove),user.id).changes)fail('Report not found.',404);
  }else if(b){
   if(!ids.has(b.station)||!['working','broken','blocked','price','queue'].includes(b.kind)||
    typeof b.note!=='string'||b.note.length>240||typeof b.photo!=='string'||b.photo.length>52000||
    (b.photo&&!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(b.photo))||
    (b.rating!=null&&![1,2,3,4,5].includes(b.rating))||
    ((b.kind==='price'||b.rate!=null)&&!(Number.isFinite(b.rate)&&b.rate>=0&&b.rate<=999)))fail('Invalid station report.');
   if(one('SELECT COUNT(*) n FROM reports WHERE owner=?',user.id).n>=30)fail('Remove an older report first.');
   run('INSERT INTO reports VALUES(?,?,?,?,?,?,?,?,?)',randomUUID(),user.id,b.station,Date.now(),b.kind,b.rating??null,b.rate??null,b.note,b.photo);
  }
  return {reports:all('SELECT id,owner=? AS mine,station,time,kind,rating,rate,note,photo FROM reports WHERE owner=? OR id IN (SELECT id FROM reports ORDER BY time DESC LIMIT 80) ORDER BY time DESC',user.id,user.id).map(row=>({...row,shared:true}))};
 }
 const overlaps=(a,b)=>a.charger_id===b.charger_id&&a.start<b.end&&b.start<a.end;
 function occupied(o){
  return one("SELECT end FROM bookings WHERE status='confirmed' AND charger_id=? AND start<? AND end>? ORDER BY end DESC LIMIT 1",o.charger_id,o.end,o.start);
 }
 function advance(now=Date.now()){
  run("DELETE FROM waitlist WHERE (until>0 AND until<=?) OR start<=? OR offer_id IN (SELECT id FROM offers WHERE status!='open')",now,now);
  const rows=all('SELECT * FROM waitlist ORDER BY rowid'),held=[];
  for(const q of rows){
   if(occupied(q)||held.some(h=>overlaps(h,q)))continue;
   if(!q.until){
    q.until=Math.min(now+120000,q.start);
    run('UPDATE waitlist SET until=? WHERE offer_id=?',q.until,q.offer_id);
   }
   held.push(q);
  }
  return rows;
 }
 function annotate(offers,user){
  if(user?.role!=='driver')return;
  const queue=advance();
  for(const o of offers.filter(o=>o.status==='open')){
   const slot=one('SELECT r.start,r.kwh,c.power FROM requests r JOIN chargers c ON c.id=? WHERE r.id=?',o.charger_id,o.request_id);
   const interval={charger_id:o.charger_id,start:slot.start,end:slot.start+Math.ceil(slot.kwh/slot.power*3600000)};
   const waiting=queue.filter(q=>overlaps(q,interval)),index=waiting.findIndex(q=>q.offer_id===o.id);
   const busy=occupied(interval);
   o.blocked=!!busy||waiting.some(q=>q.until&&q.offer_id!==o.id);
   o.position=index+1;o.until=waiting[index]?.until||0;o.freeAt=busy?.end||0;
  }
 }
 function manage(kind,o,driver){
  const rows=advance(),mine=rows.find(row=>row.offer_id===o.id);
  if(kind==='leave'){
   run('DELETE FROM waitlist WHERE driver_id=? AND offer_id=?',driver,o.id);advance();return;
  }
  const blocked=occupied(o)||rows.some(row=>row.until&&row.offer_id!==o.id&&overlaps(row,o));
  if(kind==='join'){
   if(!blocked||mine)fail('The slot or your queue position changed. Refresh the marketplace.',409);
   run('INSERT INTO waitlist VALUES(?,?,?,?,?,0)',o.id,driver,o.charger_id,o.start,o.end);return;
  }
  if(kind==='claim'&&!mine?.until)fail('The claim window has ended.',409);
  if(blocked)fail('This charger has a conflicting booking or queue hold.',409);
 }
 function release(id,user){
  const result=run("UPDATE bookings SET status='cancelled' WHERE id=? AND driver_id=? AND status='confirmed' AND start>?",id,user.id,Date.now());
  if(!result.changes)fail('Choose your own future confirmed booking.',409);
  run("UPDATE transactions SET status='void' WHERE booking_id=?",id);advance();
 }
 return {reports,annotate,manage,release};
}

