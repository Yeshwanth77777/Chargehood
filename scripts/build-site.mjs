// Dependency-free remote build using the checked-in, self-contained web client.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,cpSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=file=>readFileSync(file,'utf8');
const modules=['workspace','provider','api'].map(name=>{
 const module=read('worker/'+name+'.mjs');
 return (name==='api'?module.slice(module.indexOf('\n')+1):module).replaceAll('export ','');
});
const handler=read('scripts/build-worker.py').split("'''")[1];
if(!handler?.startsWith('export default'))throw Error('Missing Worker handler');
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
writeFileSync('dist/server/index.js',modules.join('\n')+'\nconst APP_HTML='+JSON.stringify(read('Chargehood.html'))+';\n'+handler);
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
cpSync('drizzle','dist/drizzle',{recursive:true});
