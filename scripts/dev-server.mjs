import {workspaceApi,workspaceLimit} from '../worker/workspace.mjs';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {openStore} from '../server/store.mjs';
import {createNetworkApi} from '../server/network-api.mjs';
import {handleApi} from '../worker/api.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const DIST=path.join(ROOT,'dist');
const TYPES={'.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};

async function loadLocalEnv(){try{const source=await readFile(path.join(ROOT,'.env.local'),'utf8');for(const line of source.split(/\r?\n/)){const match=line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);if(!match||match[1] in process.env)continue;const value=match[2].replace(/^(['"])(.*)\1$/,'$2');process.env[match[1]]=value;}}catch(error){if(error.code!=='ENOENT')throw error;}}

async function readBody(request,maxBytes=65536){const chunks=[];let size=0;for await(const chunk of request){size+=chunk.length;if(size>maxBytes)throw Object.assign(new Error('Request body too large.'),{status:413});chunks.push(chunk);}return Buffer.concat(chunks);}

export function createDevServer({env=process.env}={}){
 let store,network;
 const getStore=()=>store??=openStore(env.CHARGEHOOD_DB||path.join(ROOT,'.data','chargehood.sqlite'),env.CHARGEHOOD_SEED==='1'||(env.NODE_ENV!=='production'&&env.CHARGEHOOD_SEED!=='0'));
 return createServer(async(incoming,outgoing)=>{
  try{
   const url=new URL(incoming.url||'/',env.CHARGEHOOD_PUBLIC_ORIGIN||`http://${incoming.headers.host||'127.0.0.1'}`);
   if(url.pathname.startsWith('/api/')){
    const headers=new Headers(incoming.headers);headers.delete('oai-authenticated-user-id');
    if(env.NODE_ENV!=='production')headers.set('oai-authenticated-user-id','local-development');
    else if(!url.pathname.startsWith('/api/network/')){const token=headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('ch_session='))?.slice(11);const user=getStore().session(token);if(user)headers.set('oai-authenticated-user-id',user.id);}
    const body=['GET','HEAD'].includes(incoming.method||'GET')?undefined:await readBody(incoming,url.pathname==='/api/workspace'?workspaceLimit:65536);
    const request=new Request(url,{method:incoming.method,headers,body,duplex:body?'half':undefined});
    let response;
    if(url.pathname==='/api/workspace'){
     const token=headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('ch_session='))?.slice(11);
     const db=getStore();
     response=await workspaceApi(request,{first:db.one},db.session(token),'node');
    }else if(url.pathname.startsWith('/api/network/')){network??=createNetworkApi(getStore(),{env});response=await network(request);}
    else response=await handleApi(request,env);
    outgoing.writeHead(response.status,Object.fromEntries(response.headers));outgoing.end(Buffer.from(await response.arrayBuffer()));return;
   }
   if(!['GET','HEAD'].includes(incoming.method||'GET')){outgoing.writeHead(405,{'content-type':'text/plain; charset=utf-8'});outgoing.end('Method not allowed');return;}
   let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{outgoing.writeHead(400);outgoing.end('Bad path');return;}
   if(pathname.split('/').some(part=>part.startsWith('.')&&part!=='.')){outgoing.writeHead(404);outgoing.end('Not found');return;}
   if(pathname==='/')pathname='/index.html';
   let file=path.resolve(DIST,`.${pathname}`);if(!file.startsWith(`${DIST}${path.sep}`)){outgoing.writeHead(404);outgoing.end('Not found');return;}
   const info=await stat(file);if(info.isDirectory())file=path.join(file,'index.html');
   const data=await readFile(file);outgoing.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream','cache-control':path.extname(file)==='.html'?'no-cache':'public, max-age=0, must-revalidate','x-content-type-options':'nosniff'});outgoing.end(incoming.method==='HEAD'?undefined:data);
  }catch(error){const status=error.status|| (error.code==='ENOENT'?404:500);outgoing.writeHead(status,{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});outgoing.end(status===404?'Not found':status===413?'Request body too large.':'Local dev server error.');}
 });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 await loadLocalEnv();const port=Number(process.env.CHARGEHOOD_PORT)||4173,server=createDevServer();
 server.listen(port,'127.0.0.1',()=>console.log(`Chargehood local Worker preview: http://127.0.0.1:${port}${process.env.OPENAI_API_KEY?' (AI configured)':' (add OPENAI_API_KEY to .env.local to enable AI)'}`));
}
