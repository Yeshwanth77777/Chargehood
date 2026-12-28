// The tour uses the packaged app's own forms, domain rules and event handlers.
async function demonstrate(n) {
 const get=s=>{const el=document.querySelector(s);if(!el)throw Error(s);return el};
 const action=(a,id)=>get('[data-action="'+a+'"]'+(id?'[data-id="'+id+'"]':'')).click();
 function set(selector,value){
  const el=get(selector);el.value=String(value);
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));
 }
 const tomorrow=istDate(new Date(Date.now()+86400000));
 function garage(){
  navigate('garage');action('v5-add-car');get('[data-preset=scooter]').click();
  get('#garage-form').requestSubmit();
 }
 function explore(){
  navigate('explore');get('[data-mode=demo]').click();
 }
 function form(){
  openBooking('c1');set('#booking-date',tomorrow);
 }
 function reserve(){
  get('[name=compatible]').checked=true;get('#booking-form').requestSubmit();
 }
 function one(){
  form();set('#booking-hour',10);reserve();
 }
 function report(id,kind,rating,note){
  reportView(id);set('[name=kind]',kind);set('[name=rating]',rating);set('[name=note]',note);
 }
 async function saveReport(){
  await submitReport(get('#v5-report'));closeModal();
 }
 function payment(){
  openBooking('c6');reserve();action('start-session');action('advance-session');action('finish-session');
 }
 let target='',align='center';
 if(n===0||n===1){
  garage();
  if(n===1){action('v5-switch','1');explore();get('#compatible-filter').click();target='#card-c1';}
  else target='.v5-panel.v5-flex';
 }else if(n===2||n===3){
  explore();action('v5-deadline');
  set('[name=by]',tomorrow+'T12:00');set('[name=budget]',250);
  if(n===2)target='#v5-deadline button';
  else {get('#v5-deadline').requestSubmit();target='[data-action=v5-pick]';}
 }else if(n===4||n===5){
  explore();form();
  const dow=new Date(tomorrow+'T00:00:00Z').getUTCDay();
  const monday=istDate(new Date(Date.now()+(1+(8-dow)%7)*86400000));
  set('#booking-date',monday);set('#booking-hour',10);
  get('.v5-repeat').open=true;set('#v5-weeks',2);get('[name=day][value="4"]').click();
  if(n===4)target='.v5-repeat';
  else{reserve();target='.booking-card';}
 }else if(n>=6&&n<=8){
  explore();one();explore();form();
  if(n===6)target='#v5-queue .v5-panel';
  if(n>=7){action('v5-join');target='.v5-panel';}
  if(n===8){action('cancel-booking');action('confirm-cancel');queueTick();target='[data-action=v5-claim]';}
 }else if(n===9||n===10){
  navigate('planner');set('[name=distance]',120);set('[name=reserve]',15);get('#planner-form').requestSubmit();
  if(n===9)target='.trip-metrics';
  else{
   const opts=Array.from(document.querySelectorAll('#trip-result details'));
   opts.find(el=>el.textContent.includes('My neighbourhood charger')).open=true;
   target='#trip-result .v5-stop';
  }
 }else if(n>=11&&n<=13){
  explore();
  if(n===13){
   report('c2','broken',1,'Sample report. Bay B2 was unavailable.');await saveReport();
  }
  report('c1','working',5,'Sample report. Easy access and a working Type 2 connector.');
  set('[name=rate]',12);
  if(n===11)target='#v5-report';
  else {
   await saveReport();
   if(n===12){reportView('c1');target='dialog .v5-panel';}
   else {set('#sort-filter','reliability');target='#card-c1 .v5-report';}
  }
 }else if(n===14||n===15){
  explore();payment();
  if(n===14)target='[data-action=pay-session]';
  else {action('pay-session');closeModal();navigate('impact');target='.v5-impact';}
 }
 if(n===16){
  garage();action('v5-switch','1');explore();payment();action('pay-session');closeModal();explore();
  report('c1','working',5,'Sample report. Easy access and a working Type 2 connector.');await saveReport();
  one();explore();
 }
 get('#toast').classList.remove('show');
 requestAnimationFrame(()=>{
  if(target){
   const el=get(target);
   el.classList.add('tour-focus');
   el.scrollIntoView({block:align,behavior:'instant',inline:'nearest'});
   if(n===0||n===15)window.scrollTo(0,0);
   if(n===2&&innerHeight>=430)modal.scrollTop=0;
   if(n===10)get('#trip-result .v5-panel').scrollIntoView({block:'center',behavior:'instant'});
  }
  parent.postMessage({type:'shown',n},'*');
 });
}
const demoNumber=__STEP__;
for(const ev of ['pointerdown','wheel','keydown','touchstart'])document.addEventListener(ev,e=>{
 if(e.isTrusted){parent.postMessage({type:'pause',n:demoNumber},'*');document.querySelectorAll('.tour-focus').forEach(el=>el.classList.remove('tour-focus'))}
},{capture:true,passive:true});
demonstrate(demoNumber).catch(e=>{console.error('Tour',demoNumber,e);parent.postMessage({type:'failed',n:demoNumber},'*')});

// Let Escape dismiss the app's own booking dialog first.
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!modal.open){
  event.preventDefault();
  parent.postMessage({type:'exit',n:demoNumber},'*');
 }
});
document.addEventListener('click',event=>{
 if(event.target.closest('a[href]')){
  event.preventDefault();
  toast('External links are available outside the tour.');
 }
},true);
