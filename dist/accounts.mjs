// The server owns identity and revision. Only one write is in flight per tab.
export async function accountRequest(path,body){
 const response=await fetch(path,{
  credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000),
  ...(body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
 });
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||'Unable to reach account storage.'),{status:response.status,provider:data.provider});
 return data;
}

export class WorkspaceSync{
 constructor(initial,callbacks,request=accountRequest){
  this.owner=initial.user.id;
  this.revision=initial.revision;
  this.callbacks=callbacks;
  this.request=request;
  this.phase='saved';
 }
 get pending(){return !!(this.next||this.writing);}
 status(label){
  this.phase=label;
  this.callbacks.status(label);
 }
 save(state){
  if(this.stopped)return;
  this.next=structuredClone(state);
  this.flush();
 }
 async flush(){
  if(this.stopped||this.busy||!this.pending)return;
  this.busy=true;
  if(!this.writing){
   this.writing={owner:this.owner,revision:this.revision,changeId:crypto.randomUUID(),state:this.next};
   this.next=null;
  }
  this.status('saving');
  try{
   const response=await this.request('/api/workspace',this.writing);
   if(response.revision!==this.revision+1)throw Error('Invalid revision');
   this.revision=response.revision;
   this.writing=null;
   if(!this.next)this.status('saved');
  }catch(e){
   if([401,403].includes(e.status))return this.expire();
   if(e.status===409){
    // Never replay a stale wallet or booking snapshot over a newer transaction.
    this.writing=null;this.next=null;this.stopped=true;
    this.callbacks.conflict();
   }else if([400,413].includes(e.status)){
    this.writing=null;this.next=null;this.stopped=true;
    this.callbacks.conflict(e.message);
   }else this.status('offline');
  }finally{this.busy=false;}
  if(this.next&&!this.writing)this.flush();
 }
 expire(){
  this.stopped=true;this.writing=null;this.next=null;
  this.callbacks.expired();
 }
 async refresh(){
  if(this.stopped||this.reading)return;
  if(this.pending)return this.flush();
  const revision=this.revision;
  this.reading=true;
  try{
   const remote=await this.request('/api/workspace?since='+revision);
   if(remote.user?.id!==this.owner)return this.expire();
   if(this.stopped||this.pending||this.revision!==revision)return;
   if(remote.revision>revision&&remote.state&&this.callbacks.canApply()){
    this.revision=remote.revision;
    this.callbacks.receive(remote.state);
   }
   this.status('saved');
  }catch(e){
   if([401,403].includes(e.status))this.expire();
   else if(!this.pending)this.status('offline');
  }finally{this.reading=false;}
 }
}
