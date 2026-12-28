from pathlib import Path
import json,shutil
root=Path(__file__).resolve().parent.parent
html=(root/'Chargehood.html').read_text()
provider=(root/'worker/provider.mjs').read_text().replace('export ','')
api=(root/'worker/api.mjs').read_text().split('\n',1)[1].replace('export ','')
workspace=(root/'worker/workspace.mjs').read_text().replace('export ','')
entry=workspace+'\n'+provider+'\n'+api+'\nconst APP_HTML='+json.dumps(html,ensure_ascii=False)+';\n'+'''export default {async fetch(request,env){const url=new URL(request.url);if(url.pathname==='/api/workspace')return siteWorkspace(request,env);if(url.pathname.startsWith('/api/'))return handleApi(request,env);if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});if(url.pathname!=='/'&&url.pathname!=='/index.html')return new Response('Not found',{status:404});return new Response(request.method==='HEAD'?null:APP_HTML,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','permissions-policy':'camera=(self),geolocation=(self)'}});}};'''
(root/'dist/server').mkdir(exist_ok=True)
(root/'dist/server/index.js').write_text(entry)
(root/'dist/.openai').mkdir(exist_ok=True)
(root/'dist/.openai/hosting.json').write_text((root/'.openai/hosting.json').read_text())
shutil.copytree(root/'drizzle',root/'dist/drizzle',dirs_exist_ok=True)
print('Built dependency-free Site Worker')
