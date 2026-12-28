import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import tour from '../dist/tour.mjs';
import worker from '../dist/server/index.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const offline=read('Chargehood.html');
test('offline and Worker editions include the same in-app tour with no module fetch',async()=>{
 const response=await worker.fetch(new Request('https://chargehood.example/'),{});
 assert.equal(await response.text(),offline);
 assert.ok(offline.includes('data-action="open-tour"'));
 assert.ok(offline.includes('Free exploration'));
 assert.ok(!offline.includes("import('./tour.mjs')"));
 assert.equal((offline.match(/<\/script>/g)||[]).length,1);
});
test('practice scenes use the isolated app and block requests and storage writes',()=>{
 const source=JSON.parse(tour.match(/const template=(.*);\nconst chapters=/)[1]);
 assert.match(source,/const tourPractice=true/);
 assert.match(source,/const browserStore=tourPractice\?\{getItem:\(\)=>null,setItem:\(\)=>\{\}\}/);
 assert.match(source,/default-src 'none'/);
 assert.match(source,/form-action 'none'/);
 assert.ok(!source.includes("import('./tour.mjs')"));
 assert.equal(source.split('__STEP__').length,2);
 assert.match(tour,/sandbox="allow-scripts allow-forms"/);
 assert.ok(!tour.includes('allow-same-origin'));
});
test('tour provides all eight chapters, sixteen examples, free exploration and return controls',()=>{
 const script=tour.split('<script>')[1].split('</script>')[0];
 new Script(script);
 const slides=script.split('const slides=[')[1].split('];')[0].trim().split('\n');
 assert.equal(slides.length,17);
 assert.deepEqual([...new Set(slides.map(s=>Number(s[1])))],[0,1,2,3,4,5,6,7,8]);
 for(const control of ['exit','play','chapter','back','next','repeat'])assert.ok(tour.includes('id="'+control+'"'));
});
