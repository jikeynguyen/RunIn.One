// In-memory demo. Each assignment is referenced by one ID, including from a chat.
const runs=[];
const ctx=()=>({submitted,pending:pending(),done:tasks.filter(t=>t.done).length,unread:unread(),quantity:null});
let statusFilter='all';
const expanded=new Set();
const clock=dt=>new Date(dt).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const num=n=>Number(n).toLocaleString('vi-VN');
const current=()=>page.startsWith('run/')?runs.find(r=>r.id===page.split('/')[1]):null;
const inFlight=r=>['running','paused'].includes(r.state);
// Only a direct inventory read is exempt. Preparing a quote still counts.
const directRead45=r=>r.plan.trade?.intent==='stock'&&!r.plan.team&&!r.plan.blocked&&!!r.plan.trade.x&&!r.plan.trade.awaitQuantity&&!r.plan.trade.needsChoice&&r.plan.steps.length===1&&r.plan.steps[0].id==='stock';
const stepTokens45=(r,s)=>directRead45(r)?0:Math.ceil((s.detail.length+s.source.length+r.query.length)/2)+148;
const used=r=>doneSteps33(r).reduce((sum,s)=>sum+stepTokens45(r,s),0);
const isQuote=r=>r.plan.trade?.intent==='quote'&&linked28(r.plan)?.id===baseId28;
// A rerun belongs to the same quotation. Earlier attempts remain in history.
function latestQuote(){return runs.find(x=>isQuote(x)&&x.state==='finished')}
function recentRuns(){
 const seen=new Set();
 return runs.filter(x=>{
  const k=inFlight(x)?x.id:isQuote(x)?'quote':x.plan.trade?x.plan.title+'|'+x.plan.trade.source+'|'+x.plan.trade.x?.idx:x.plan.title;
  if(seen.has(k))return false;
  seen.add(k);return true;
 }).slice(0,3);
}
function status(r){
 if(r.state==='finished'){
  if(r.plan.blocked)return ['blocked','Giới hạn quyền'];
  if(r.plan.unavailable)return ['paused','Chưa hỗ trợ'];
  if(r.plan.trade?.awaitQuantity||r.plan.trade?.needsChoice)return ['paused','Cần làm rõ'];
  const rec=linked28(r.plan);
  if(rec&&(!isQuote(r)||latestQuote()===r))return [['approved','rejected'].includes(rec.state)?'done':'waiting',statusText28(rec)];
  if(r.plan.trade?.intent==='quote'&&!rec)return r.plan.trade.x?.price?['waiting','Chờ bạn xem']:['paused','Thiếu giá'];
  if(!r.plan.link)return ['paused','Cần làm rõ'];
  if(isQuote(r)&&latestQuote()===r)return submitted?['waiting','Chờ duyệt']:['waiting','Chờ bạn xem'];
  return ['done','Hoàn tất'];
 }
 return {paused:['paused','Đã tạm dừng'],running:['running','Đang chạy'],cancelled:['cancelled','Đã hủy']}[r.state];
}
function stamp(r){const [tone,text]=status(r);return '<span class="aState t-'+tone+'">'+esc(text)+'</span>'}
function runRow(r){
 const a=agent(r.refs[0]);
 return act('run/'+r.id,badge(a,'sm')+'<span class="aSummary"><b>'+esc(r.plan.title)+'</b><small>'+esc(a.name)+(r.refs.length>1?' + '+(r.refs.length-1)+' Agent':'')+' · '+clock(r.created)+'</small></span>'+stamp(r),'aRunRow');
}
function overview(){
 return '<section class="w7box aHistory"><div class="wsRowHead"><h2>Việc của Agent</h2>'+act('activity','Xem tất cả '+icon('ChevronRight'),'aLink')+'</div><div id="latestRuns">'+recentRuns().map(runRow).join('')+'</div></section>';
}
function newRun(query,requested,source,minutes=0,selection=null,tid='',request=null,seed=false){
 const who=agent(requested)||general,context=ctx();
 const task=task29(tid||source?.task)||active29();
 context.task=task;context.fromListening36=!!request?.fromListening;context.previous=source?.plan;context.selection=selection;
 if(!task&&!minutes&&!seed&&request&&!request.fromListening&&!request.assignments?.length&&who.id==='auto'){
  context.findStem41=true;
  context.project41=work38.chat()?.id||'';
 }
 const plan=plan26(query,who.base||who.id,context);
 const refs=plan.ids.map(i=>i===who.base?who.id:i);
 const run={id:minutes?'seed-'+minutes:unique28(),selection,refs,from:source?.id||'',requested:who.id,query,plan,index:minutes?plan.steps.length:0,state:minutes?'finished':'running',created:Date.now()-60000*minutes};
 if(!minutes)initTeam33(run,request,source,context);
 // Check the resolved participants, including those inferred from an untagged request.
 if(!minutes&&!seed&&(!run.refs.every(canAssign31)||(!directRead45(run)&&!monitor34.budgetCheck(run.refs))))return null;
 const inProject=!!(work38.chat()&&request&&!minutes&&!seed&&!task);
 const previousTasks=inProject?new Set(tasks.map(t=>t.id)):null;
 bind29(run,task,minutes);
 if(run.thread33&&!run.task){
  const t=makeTask29({title:run.plan.title||'Trao đổi với Agent',project:'Trò chuyện',brief:query,docs:[]});
  run.task=t.id;run.plan.task=t.id;
 }
 if(inProject)work38.bind(run,previousTasks);
 runs.unshift(run);remember29();return run;
}
function progress(r){
 clearTimeout(r.timer);
 if(r.state!=='running')return;
 if(r.plan.team)return advanceTeam33(r);
 r.timer=setTimeout(()=>{
  if(r.state!=='running')return;
  r.index++;
  if(r.index>=r.plan.steps.length){r.state='finished';r.ended=Date.now();finish29(r)}
  updateRuns(r);
  if(r.state==='running')progress(r);
  else if(r!==current()&&(!r.task||r.task!==active29()?.id&&r.task!==teamTask33()?.id))notice('Agent đã có kết quả · '+r.plan.title,'run/'+r.id);
 },r.task==='phan-hoi'&&r.query==='Tổng hợp phản hồi của khách hàng'?4500:r.plan.blocked||r.plan.unavailable?180:r.plan.handled?550:840);
}
function updateRuns(r){
 if(!inFlight(r))refreshMail40();
 refreshWork29(r);listen36.refresh(r);refreshToday31();paintList29();refreshThread33(r);
 if(!byId('menu'))return;
 menuView();
 if(byId('latestRuns'))byId('latestRuns').innerHTML=recentRuns().map(runRow).join('');
 if(page==='activity')paintHistory();
 if(page==='monitor')monitor34.refresh();
 if(!inFlight(r)&&byId('aPicker')?.hidden&&picks33(byId('wsAsk')).length===1&&page.startsWith('chat/')&&r.refs.includes(railAgent29()?.id)&&!byId('wsAsk')?.value&&document.activeElement?.id!=='wsAsk'&&document.activeElement?.id!=='s29find')render();
 if(current()===r&&byId('aTrace')){
  for(const el of document.querySelectorAll('#aTrace details')){if(el.open)expanded.add(el.dataset.step);else expanded.delete(el.dataset.step)}
  byId('aTrace').innerHTML=trace(r);
 }
}
function canAssign31(id){
 const a=agent(id);
 if(!a||a===general||!studioStore31.has(id)||trialConfig31(a,'live').available)return true;
 notice('Agent '+a.name+' đang tạm dừng trong bản riêng.','agent/'+id);
 return false;
}
function send(value,id=preferred,request=null){
 let q=value.trim();if(!q)return byId('wsAsk')?.focus();
 const called=!request&&mentioned(q);
 if(called&&!called.agent){notice('Chưa có Agent này. Gõ @ rồi chọn trong danh sách.');showPicker();return}
 if(called){id=called.agent.id;q=called.rest.trim();if(!q){choose(id);return}}
 if(!canAssign31(id))return;
 if(simplify(q).startsWith('tao agent '))return design(q.replace(/^\S+\s+\S+\s+/,''));
 const t=active29()||teamTask33()||(request?.fromListening?listen36.context():null);
 if(outputs44.blockedTask(t))return notice('Hội thoại đang được tiếp quản.');
 if(t&&mode29==='edit')return notice('Lưu nháp hoặc hủy sửa trước khi giao việc tiếp.');
 if(t?.done)return notice('Mở lại việc trước khi giao thêm yêu cầu.');
 if(t&&inFlight(latest29(t)||{}))return notice('Agent đang xử lý việc này. Có thể tạm dừng hoặc hủy trước khi giao lại.');
 const parent=latest29(t)||current(),prior=runs.find(r=>!request&&r.task===t?.id&&inFlight(r)&&r.query===q&&(r.requested===id||r.refs.includes(id))&&(r.from===(parent?.id||'')||parent===r));
 const r=prior||newRun(q,id,parent,0,null,t?.id||'',request);
 if(!r)return;
 go('run/'+r.id);
 if(r.keptProject38)notice('Yêu cầu đã có công việc. Giữ nguyên dự án của hồ sơ gốc.');
 if(!prior)progress(r);
}
const sources26={
 'Hộp thư · Lan':'inbox','Hộp thư · Huy':'inbox','Hộp thư của Minh':'inbox','Lịch của Minh':'calendar','Biên bản họp Bình Minh':'docs','Công việc của Minh':'tasks','Hồ sơ trình duyệt':'requests','Phê duyệt':'requests','Quy trình báo giá':'requests','CRM · Dự án Bình Minh':'projects/binh-minh','Dự án · Kiosk Bình Minh':'projects/binh-minh','Dự án · Phòng STEM':'projects/stem','ERP · Tồn kho kiosk':'projects','ERP · Hàng đang đặt':'projects','Bảng giá kiosk':'docs','Mẫu báo giá kiosk':'docs','Định mức lắp đặt':'docs','Mẫu thư khách hàng':'docs','Mẫu khảo sát phòng học':'docs'
};
function stepInfo(s,i,r){
 const a=agent(s.id===agent(r.requested)?.base?r.requested:s.id),done=i<r.index,live=i===r.index&&r.state==='running';
 const stepKey=r.id+'-'+i;
 const statusIcon=done?(r.plan.blocked?'Lock':'CircleCheck'):live?'Loader':'Circle';
 const label='<span class="aStepIcon">'+icon(statusIcon)+'</span><b>'+esc(a.name)+'</b><span>'+esc(s.label)+'</span>';
 const cls='aStep '+(done?'checked':live?'doing':'later');
 if(!done)return '<div class="'+cls+'"><div>'+label+'</div></div>';
 return '<details class="'+cls+'" data-step="'+stepKey+'"'+(expanded.has(stepKey)?' open':'')+'><summary>'+label+icon('ChevronDown')+'</summary><p>'+esc(s.detail)+'</p>'+(r.plan.handled?'<span class="aSource">'+icon('Database')+esc(s.source)+'</span>':!r.plan.link?'':act('source:'+Object.keys(sources26).indexOf(s.source),icon('Database')+esc(s.source)+' · Mẫu','aSource'))+'</details>';
}
function outcome(r){
 const plan=r.plan;
 if(r.state==='cancelled')return body('Đã dừng xử lý. Không có dữ liệu nào được gửi đi.');
 if(r.state!=='finished')return '';
 if(plan.document33&&!plan.blocked)return '<div class="aAnswer"><h2>'+esc(plan.document33.title)+'</h2><p>'+esc(plan.lines[0])+'</p>'+buttons([button('team:word:'+r.id,'Tải bản nháp Word','Download','secondary'),outputs44.wordButton(r)])+'</div>';
 if(plan.invoice){
  const save=button('save:'+r.id,r.saved?'Đã lưu · Mở tài liệu':'Lưu kết quả',r.saved?'BookmarkCheck':'Bookmark','secondary');
  return '<div class="aAnswer"><h2>'+esc(plan.title)+'</h2>'+amountTable31(plan.invoice)+plan.invoice.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+'<p class="aNote">Nguồn · Số liệu Minh đã nhập trong tin nhắn</p>'+buttons([save])+'</div>';
 }
 if(plan.handled)return result28(r);
 let actions=[];
 if(plan.link){
  actions.push(button(plan.link,plan.link==='quote'?'Mở báo giá':'Mở '+names.get(plan.link).toLowerCase(),'FolderOpen','primary'));
 }
 if(!plan.blocked){
  if(!plan.link)actions.push(button('add:'+r.id,'Lưu thành công việc','Plus','secondary'));
  else actions.push(button('save:'+r.id,r.saved?'Đã lưu · Mở tài liệu':'Lưu kết quả',r.saved?'BookmarkCheck':'Bookmark','secondary'));
 }
 const approval=approvals43.resultButton(r);if(approval)actions.push(approval);
 let lines=plan.lines;
 if(submitted&&(isQuote(r)||plan.ids[0]==='review'||plan.ids[0]==='project'))lines=lines.map(s=>s.startsWith('Bản nháp chưa trình')?'Minh đã trình Lan. Báo giá đang chờ duyệt.':s);
 const result='<div class="aAnswer"><h2>'+esc(plan.title)+'</h2>'+lines.map(s=>'<p>'+esc(s)+'</p>').join('')+
 (!plan.link?'':'<div class="aSources">'+[...new Set(plan.steps.map(s=>s.source))].map(s=>act('source:'+Object.keys(sources26).indexOf(s),icon('Database')+esc(s),'aSource')).join('')+'</div>')+
 (actions.length?buttons(actions):'')+'</div>';
 return result;
}
function trace(r){
 if(r.plan.team)return progressCard33(r)+reuse34(r);
 const controls=r.state==='running'?button('pause:'+r.id,'Tạm dừng','Pause'):r.state==='paused'?button('resume:'+r.id,'Tiếp tục','Play'):button('retry:'+r.id,'Chạy lại','RotateCcw');
 return outcome(r)+reuse34(r)+'<section class="aTraceCard"><header>'+stamp(r)+'<span>'+r.index+'/'+r.plan.steps.length+' bước · '+(directRead45(r)?'Tra cứu trực tiếp · 0 token':num(used(r))+' token mẫu')+'</span>'+buttons([controls,...(inFlight(r)?[button('cancel:'+r.id,'Hủy','CircleStop')]:[])])+'</header><div class="aTrack"><i style="width:'+r.index*100/r.plan.steps.length+'%"></i></div><div class="aSteps">'+r.plan.steps.map((s,i)=>stepInfo(s,i,r)).join('')+'</div></section>';
}
function runView(r){
 const a=agent(r.requested==='auto'||r.plan.handled?r.refs[0]:r.requested);
 return '<div class="aTitle"><h1>'+esc(r.plan.title)+'</h1>'+button('activity','Việc của Agent','History','aSoft')+'</div>'+
 (r.from?button('run/'+r.from,'Xem yêu cầu trước','CornerLeftUp','aSoft'):'')+
 '<div class="salesQuestion">'+esc(r.query)+'</div>'+
 '<div class="aRunTitle">'+badge(a)+'<div><b>'+esc(a.name)+'</b><small>'+r.refs.length+' Agent · '+clock(r.created)+' · Mô phỏng</small></div>'+act('agent/'+r.refs[0],icon('Info')+' Quyền và kỹ năng','aLink')+'</div>'+
 '<div id="aTrace" aria-live="polite">'+trace(r)+'</div>'+composer('Hỏi tiếp hoặc giao thêm việc…');
}
function historyPage(){
 return '<div class="aTitle"><div><h1>Việc của Agent</h1><p>Theo dõi yêu cầu của Minh, các bước xử lý và kết quả.</p></div>'+button('askNew','Giao việc','Plus','primary')+'</div><div id="historyTabs"></div><div id="historyList"></div>';
}
function paintHistory(){
 const period=historyRange31?periodRuns31(historyRange31):runs;
 const scope=historyRange31?button('today:unlimit',periodLabels31[historyRange31]+' · Bỏ lọc','X','aSoft'):'';
 const filters=[['all','Tất cả',()=>true],['live','Đang xử lý',inFlight],['action','Cần chú ý',r=>['waiting','blocked','paused'].includes(status(r)[0])],['finished','Hoàn tất',r=>status(r)[0]==='done']];
 byId('historyTabs').innerHTML=scope+'<div class="aTabs">'+filters.map(([k,t,test])=>act('status:'+k,t+' <span>'+period.filter(test).length+'</span>',statusFilter===k?'on':'')).join('')+'</div>';
 const list=period.filter(filters.find(f=>f[0]===statusFilter)[2]);
 byId('historyList').innerHTML='<div class="w7box aHistory">'+(list.map(runRow).join('')||body('Chưa có yêu cầu thuộc nhóm này.'))+'</div><p class="aNote">Tổng cộng '+num(period.reduce((n,r)=>n+used(r),0))+' token mô phỏng cho '+period.length+' yêu cầu trong bản thử. Không phát sinh phí.</p>';
}
function handleRuns(cmd,k,id){
 if(k==='source'){
  const name=Object.keys(sources26)[Number(id)],dest=sources26[name];
  if(!dest)return true;
  const docNames=['Biên bản họp Bình Minh','Bảng giá kiosk','Mẫu báo giá kiosk','Mẫu thư khách hàng','Mẫu khảo sát phòng học'];
  if(dest==='inbox'){
   const message=inbox.find(m=>m.source==='internal'&&name==='Hộp thư · '+m.sender.split(' · ')[0]);
   go(message?'inbox/'+message.id:'inbox');return true;
  }
  go(dest);
  if(dest==='docs'){
   const i=name==='Định mức lắp đặt'?1:docNames.indexOf(name);
   const el=document.querySelectorAll('#deskContent details')[i];
   if(el){el.open=true;el.scrollIntoView({block:'center'})}
  }
  return true;
 }
 if(k==='status'){statusFilter=id;paintHistory();return true}
 if(cmd==='send'){submitTeam33();return true}
 if(['brief','sample','stockSample','meetSample'].includes(k)){
  const a=agent(({brief:'personal',sample:'sales',stockSample:'stock',meetSample:'meeting'})[k]);
  send(a.examples[0],k==='sample'?'auto':a.id);return true;
 }
 const r=runs.find(job=>job.id===id);
 if(!r)return false;
 if((k==='resume'||k==='retry')&&outputs44.blockedTask(task29(r.task)))return notice('Hội thoại đang được tiếp quản.');
 if((k==='pause'||k==='resume')&&r.plan.team){pauseTeam33(r,k==='resume');return true}
 if(k==='pause'&&r.state==='running'){clearTimeout(r.timer);r.state='paused';updateRuns(r);return true}
 if(k==='resume'&&r.state==='paused'){r.state='running';updateRuns(r);progress(r);return true}
 if(k==='cancel'&&inFlight(r)){clearTimeout(r.timer);r.state='cancelled';updateRuns(r);return true}
 if(k==='retry'&&!inFlight(r)){
  if(!canAssign31(r.requested))return true;
  const copy=newRun(r.query,r.requested,runs.find(job=>job.id===r.from),0,r.selection,r.task,r.request33);if(!copy)return true;go('run/'+copy.id);progress(copy);return true;
 }
 if(k==='save'&&r.state==='finished'&&!r.plan.blocked){
  if(r.saved)go('docs');else{r.saved=true;updateRuns(r);notice('Đã lưu kết quả trong Tài liệu của tôi.','docs')}return true;
 }
 if(k==='add'&&!r.plan.blocked&&!r.plan.handled){
  if(!tasks.some(t=>t.title===r.query)){const t=makeTask29({title:r.query,brief:r.query,project:'Việc cá nhân'});r.task=t.id;r.plan.task=t.id;remember29()}
  go('tasks');return true;
 }
 return false;
}
