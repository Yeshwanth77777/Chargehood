import {DatabaseSync} from 'node:sqlite';
import {randomBytes,scryptSync,timingSafeEqual,createHash,randomUUID} from 'node:crypto';
import {mkdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
const hash=s=>createHash('sha256').update(s).digest('hex');
function passwordHash(p){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex');}
function verify(p,h){try{const [salt,key]=h.split(':');return timingSafeEqual(Buffer.from(key,'hex'),scryptSync(p,salt,64));}catch{return false;}}
export function openStore(file,seed=false){
 if(file!==':memory:')mkdirSync(path.dirname(file),{recursive:true});
 const db=new DatabaseSync(file);db.exec(`
 PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL,password TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS chargers(id TEXT PRIMARY KEY,host_id TEXT REFERENCES users(id),name TEXT,area TEXT,lat REAL,lng REAL,connector TEXT,power REAL,rate REAL,paused INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY,driver_id TEXT REFERENCES users(id),area TEXT,connector TEXT,kwh REAL,start INTEGER,status TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY,request_id TEXT REFERENCES requests(id),charger_id TEXT REFERENCES chargers(id),host_id TEXT REFERENCES users(id),rate REAL,status TEXT,UNIQUE(request_id,charger_id));
 CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,request_id TEXT UNIQUE REFERENCES requests(id),offer_id TEXT UNIQUE REFERENCES offers(id),driver_id TEXT REFERENCES users(id),host_id TEXT REFERENCES users(id),charger_id TEXT REFERENCES chargers(id),start INTEGER,end INTEGER,kwh REAL,rate REAL,status TEXT);
 CREATE TABLE IF NOT EXISTS transactions(id TEXT PRIMARY KEY,booking_id TEXT UNIQUE REFERENCES bookings(id),amount_paise INTEGER,status TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS waitlist(offer_id TEXT PRIMARY KEY REFERENCES offers(id),driver_id TEXT REFERENCES users(id),charger_id TEXT REFERENCES chargers(id),start INTEGER,end INTEGER,until INTEGER);
 CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,owner TEXT REFERENCES users(id),station TEXT,time INTEGER,kind TEXT,rating INTEGER,rate REAL,note TEXT,photo TEXT);
 CREATE TABLE IF NOT EXISTS demand_samples(charger_id TEXT REFERENCES chargers(id),day TEXT,hour INTEGER,count INTEGER,simulated INTEGER,PRIMARY KEY(charger_id,day,hour));
 `);
 db.exec(readFileSync(new URL('../drizzle/0000_workspaces.sql',import.meta.url),'utf8'));
 const one=(sql,...p)=>db.prepare(sql).get(...p),all=(sql,...p)=>db.prepare(sql).all(...p),run=(sql,...p)=>db.prepare(sql).run(...p);
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const x=fn();db.exec('COMMIT');return x;}catch(e){db.exec('ROLLBACK');throw e;}}
 function register(email,name,role,password){const id=randomUUID();run('INSERT INTO users VALUES(?,?,?,?,?)',id,email.toLowerCase(),name,role,passwordHash(password));return {id,email:email.toLowerCase(),name,role};}
 function login(email,password){const u=one('SELECT * FROM users WHERE email=?',email.toLowerCase());if(!u||!verify(password,u.password))return null;const token=randomBytes(32).toString('hex');run('INSERT INTO sessions VALUES(?,?,?)',hash(token),u.id,Date.now()+7*86400000);return {token,user:{id:u.id,email:u.email,name:u.name,role:u.role}};}
 function session(token){return token?one('SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?',hash(token),Date.now()):null;}
 function logout(token){if(token)run('DELETE FROM sessions WHERE token=?',hash(token));}
 if(seed&&!one('SELECT id FROM users LIMIT 1'))transaction(()=>{
  const driver=register('driver@chargehood.test','Demo driver','driver','Showcase123!');
  const hosts=[register('host@chargehood.test','Demo host','host','Showcase123!'),register('host2@chargehood.test','Demo host two','host','Showcase123!')];
  const points=[['Orion demo bay','Bengaluru',13.0095,77.5546,'ccs2',60,19],['Bellandur demo bay','Bengaluru',12.9208,77.6862,'ccs2',50,21],['Bidadi demo stop','Bidadi',12.799,77.392,'ccs2',60,18],['Ramanagara demo stop','Ramanagara',12.715,77.281,'ccs2',50,20],['Mandya demo stop','Mandya',12.522,76.896,'ccs2',60,19],['Mysuru demo bay','Mysuru',12.305,76.655,'type2',22,14]];
  points.forEach((p,i)=>{const id='seed-'+i;run('INSERT INTO chargers VALUES(?,?,?,?,?,?,?,?,?,0)',id,hosts[i%2].id,...p);
   for(let d=1;d<=28;d++)for(let h=0;h<24;h++){const date=new Date(Date.now()-d*86400000).toISOString().slice(0,10);const count=Math.max(0,Math.round(1.4+2.4*Math.exp(-((h-18)**2)/12)+1.6*Math.exp(-((h-10)**2)/10)+Math.sin(d*2+i)*.8));run('INSERT INTO demand_samples VALUES(?,?,?,?,1)',id,date,h,count);}
  });
  run('INSERT INTO requests VALUES(?,?,?,?,?,?,?,?)','seed-request',driver.id,'Bengaluru','ccs2',12,Date.now()+86400000,'open',Date.now());
  hosts.forEach((h,i)=>run('INSERT INTO offers VALUES(?,?,?,?,?,?)','seed-offer-'+i,'seed-request','seed-'+i,h.id,19+i*2,'open'));
 });
 return {db,one,all,run,transaction,register,login,session,logout,close:()=>db.close()};
}
