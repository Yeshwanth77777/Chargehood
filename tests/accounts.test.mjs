import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createDevServer} from '../scripts/dev-server.mjs';
import {siteWorkspace} from '../worker/workspace.mjs';
import {WorkspaceSync} from '../dist/accounts.mjs';
import {freshWallet,localProfile} from '../dist/domain.mjs';

const sample=()=>({version:2,profile:localProfile({name:'Driver'}),chargers:[],bookings:[],saved:['real-zeon-orion'],wallet:freshWallet(),
 vehicle:{name:'EV',connectors:['type2'],percent:50,capacity:40,maxAC:7,maxDC:0,consumption:13},plan:{distance:100,reserve:10},theme:'dark'});

test('server isolates users, syncs independent sessions, rejects stale changes and revokes sessions',async t=>{
 const server=createDevServer({env:{CHARGEHOOD_DB:':memory:',CHARGEHOOD_SEED:'0'}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const call=(path,cookie='',body,origin=base)=>fetch(base+'/api/'+path,{headers:{cookie,origin,'content-type':'application/json','oai-authenticated-user-id':'ignored'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 assert.equal((await call('workspace')).status,401);
 async function sign(name,action){
  const r=await call('network/'+action,'',{email:name+'@example.test',name,role:'driver',password:'SamplePassword'});
  assert.equal(r.status,200);return {cookie:r.headers.get('set-cookie').split(';')[0],user:(await r.json()).user};
 }
 const a=await sign('Alice','register'),b=await sign('Bob','register'),otherDevice=await sign('Alice','login');
 const write={owner:a.user.id,revision:0,changeId:crypto.randomUUID(),state:sample()};
 assert.equal((await call('workspace',b.cookie,write)).status,403);
 assert.equal((await call('workspace',a.cookie,write,'https://other.test')).status,403);
 assert.deepEqual(await (await call('workspace',a.cookie,write)).json(),{revision:1});
 assert.deepEqual(await (await call('workspace',a.cookie,write)).json(),{revision:1});
 assert.equal((await call('workspace',otherDevice.cookie,{...write,changeId:crypto.randomUUID()})).status,409);
 assert.deepEqual((await (await call('workspace',otherDevice.cookie)).json()).state,write.state);
 assert.equal((await (await call('workspace?since=1',a.cookie)).json()).state,null);
 assert.equal((await (await call('workspace',b.cookie)).json()).state,null);
 write.changeId=crypto.randomUUID();write.revision=1;write.state.saved=[];
 assert.equal((await call('workspace',otherDevice.cookie,write)).status,200);
 assert.deepEqual((await (await call('workspace',a.cookie)).json()).state.saved,[]);
 await call('network/logout',a.cookie,{});
 assert.equal((await call('workspace',a.cookie)).status,401);
 assert.equal((await call('workspace',otherDevice.cookie)).status,200);
});

test('hosted adapter uses verified visitor identity and the deployed migration',async t=>{
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(readFileSync(new URL('../drizzle/0000_workspaces.sql',import.meta.url),'utf8'));
 const env={DB:{prepare:sql=>({bind:(...args)=>({first:()=>db.prepare(sql).get(...args)})})}};
 const call=(id,body)=>siteWorkspace(new Request('https://site.test/api/workspace',{headers:{origin:'https://site.test','content-type':'application/json',...(id?{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.test'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})}),env);
 assert.equal((await call(null)).status,401);
 const write={owner:'a',revision:0,changeId:crypto.randomUUID(),state:sample()};
 assert.equal((await call('a',write)).status,200);
 assert.equal((await (await call('a')).json()).state.theme,'dark');
 assert.equal((await (await call('b')).json()).state,null);
 write.state.wallet.balancePaise++;
 assert.equal((await call('a',write)).status,400);
});

test('offline retries keep the change ID, serialize edits and lock on concurrent revision conflicts',async()=>{
 const requests=[],events=[];
 const sync=new WorkspaceSync({user:{id:'a'},revision:3},{status:s=>events.push(s),conflict:()=>events.push('conflict')},async(path,b)=>{
  requests.push(b);if(requests.length===1)throw Error('offline');
  if(requests.length===2)return {revision:4};
  throw Object.assign(Error('conflict'),{status:409});
 });
 const wait=()=>new Promise(r=>setImmediate(r));
 sync.save({a:1});await wait();assert.equal(sync.pending,true);
 sync.save({a:2});await wait();
 assert.equal(requests[0].changeId,requests[1].changeId);
 assert.equal(requests[2].revision,4);assert.equal(requests[2].state.a,2);
 assert.equal(events.at(-1),'conflict');assert.equal(sync.stopped,true);
});
