import test from 'node:test';
import assert from 'node:assert/strict';
import {createDevServer} from '../scripts/dev-server.mjs';

test('local preview serves the app and Worker API with a clear missing-key fallback',async t=>{
 const server=createDevServer({env:{}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const address=server.address(),base=`http://127.0.0.1:${address.port}`;
 const page=await fetch(base);assert.equal(page.status,200);assert.match(await page.text(),/assistant-root/);const app=await fetch(`${base}/app.js`);assert.match(await app.text(),/Ask Chargehood/);
 const config=await (await fetch(`${base}/api/config`)).json();assert.equal(config.assistantConfigured,false);
 const response=await fetch(`${base}/api/assistant`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Find a charger'}],context:{stations:[]}})});
 assert.equal(response.status,503);assert.match((await response.json()).error,/OPENAI_API_KEY/);
 const hidden=await fetch(`${base}/.openai/hosting.json`);assert.equal(hidden.status,404);
});
