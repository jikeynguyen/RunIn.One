// Lists, project detail and task detail share state29 and the same task IDs.
const work38=(()=>{
 const route=p=>'projects/'+p.id;
 const start=p=>'ask/project/'+p.id;
 const btn=(cmd,text,sym='',cl='')=>button('w38:'+cmd,text,sym,cl);
 const tool=(cmd,sym,label,cl='')=>act('w38:'+cmd,icon(sym),'w38icon '+cl,label);
 const blank=()=>({q:'',filter:'all',project:'',sort:'priority'});
 const my=blank(),directory=blank(),byProject=new Map();
 const state=()=>project?byProject.get(project.id):page==='tasks'?my:directory;
 let project=null,chat=null,opener=null;
 let layout=load34('projectLayout38','cards')==='list'?'list':'cards';
 const isPinned=id=>links38.pins().includes(id);
 const marker=(p,folder=false)=>{
  const preset={'binh-minh':[0,'BM'],stem:[1,'ST'],'an-phuc':[2,'LI'],'hoa-an':[3,'LO'],'sao-khue':[4,'CA'],'an-hoa':[1,'TB']};
  const [tone,initials]=preset[p.id]||[parseInt(p.id.slice(2,4),16)%5,[...p.name][0].toUpperCase()];
  return '<em class="w38mark m'+tone+'" aria-hidden="true">'+(folder?icon('Folder'):esc(initials))+'</em>';
 };
 const pin=p=>tool('pin:'+p.id,'Pin',(isPinned(p.id)?'Bỏ ghim ':'Ghim ')+p.name,isPinned(p.id)?'pinned':'');
 const nav=p=>act(route(p),marker(p)+'<span>'+esc(p.name)+'</span>'+icon('Pin'),'r9link projectPin38',p.name);
 const menuKey=()=>project&&isPinned(project.id)?route(project):'projects';
 function select(id){
  closeMenu();
  if(byId('manage38').open)byId('manage38').close();
  project=null;chat=null;
  if(id==='work/projects')return 'projects';
  if(id==='work/list')return 'tasks';
  if(id.startsWith('projects/')){
   project=links38.get(id.slice(9));
   if(project&&!byProject.has(project.id))byProject.set(project.id,blank());
   return 'projects';
  }
  if(id.startsWith('ask/project/')){
   chat=links38.get(id.slice(12));
   return chat?'ask':'projects';
  }
  return id;
 }
 const hash=()=>project?route(project):chat?start(chat):'';
 const name=()=>project?.name||(chat?'Giao việc · '+chat.name:'');
 function chatHome(){
  return '<div class="s29room start33"><div class="heading33">'+button(route(chat),chat.name,'ArrowLeft','aLink')+'<span id="participants33"></span></div>'+
   '<div class="intro33"><h1>Giao việc trong '+esc(chat.name)+'</h1><p>Việc mới sẽ gắn với dự án này. Gõ @ để chọn một hoặc nhiều Agent.</p>'+
   composer('Mô tả việc cần làm…')+'</div></div>';
 }
 // Existing conversations and quotations keep their original project.
 function bind(run,previousTasks){
  if(!chat||run.plan.blocked||run.plan.unavailable)return;
  let t=task29(run.task);
  if(t&&previousTasks.has(t.id)){
   if(links38.of(t)?.id!==chat.id)run.keptProject38=true;
   return;
  }
  if(!t){
   t=makeTask29({title:run.plan.title||run.query.slice(0,100),project:chat.name,brief:run.query,docs:[]});
   run.task=t.id;run.plan.task=t.id;
  }
  t.projectId=chat.id;
 }
 function projectLink(t,edit=false){
  const p=links38.of(t);
  const link=p?act(route(p),marker(p)+'<span>'+esc(p.name)+'</span>','w38project',p.name):
   btn('assign:'+t.id,'Gắn dự án','FolderPlus','w38project w38none');
  return link+(edit&&p?tool('assign:'+t.id,'ChevronDown','Đổi hoặc gỡ dự án','w38change'):'');
 }
 function projectField(t){
  return '<div id="w38field" class="w38field">'+projectLink(t,true)+'</div>';
 }
 const neutral=label=>'<span class="w38muted">'+esc(label)+'</span>';
 const labels={mine:'Cần xử lý',agent:'Agent đang làm',wait:'Đang chờ',later:'Sắp tới',done:'Đã xong'};
 function statusCell(s){
  const label=s.record?.state==='rejected'?'Đã từ chối':s.lane==='wait'&&s.record?(delivery45(s.record)?'Chờ phản hồi':'Chờ duyệt'):s.lane==='mine'&&s.job?.state==='paused'?'Tạm dừng':s.lane==='mine'&&s.record?.state==='returned'?'Cần bổ sung':labels[s.lane];
  return '<span class="w38status '+s.lane+'"><i></i>'+label+'</span>';
 }
 function deadline(s){
  if(!s||!s.t.due||s.lane==='done')return neutral('—');
  const time=taskDue35(s.t);
  return '<span class="w38due '+(s.late?'over':s.soon?'soon':'')+'" title="'+esc(taskDue35(s.t,true))+'">'+
   (s.late?'Quá hạn · ':s.soon?'Sắp hạn · ':'')+esc(time)+'</span>';
 }
 function avatar(name){
  const glyph=({Minh:'NM',Lan:'L',Huy:'H'})[name]||[...name][0]||'';
  const tone=({Minh:0,Lan:1,Huy:2})[name]??3;
  return '<span class="w38avatar tone'+tone+'" title="'+esc(name)+'" aria-hidden="true">'+esc(glyph)+'</span>';
 }
 function taskRow(s){
  const {t,record}=s;
  const next=s.next&&s.next!==t.title?s.next:'';
  const sub=s.lane==='done'&&!record?s.t.brief:s.showUpdate?'Zalo · Đợt đầu 50 kiosk, hẹn khách 14:00':record?.id&&!next.includes(record.id)?record.id+' · '+next:next;
  const title=act(workRoute29(t),'<b>'+esc(t.title)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':''),'w38title',t.title+(sub?' · '+sub:''));
  return '<article class="w38tr task'+(project?' inside':'')+'">'+title+
   (project?'':'<div class="w38field">'+projectLink(t)+'</div>')+statusCell(s)+
   '<span class="w38owner" title="'+esc(s.owner)+'">'+(s.lane==='agent'?icon('Bot'):avatar(s.owner))+'<span>'+esc(s.owner)+'</span></span>'+deadline(s)+
   tool('more:'+t.id,'Ellipsis','Thao tác · '+t.title,'w38more')+'</article>';
 }
 const priority=(a,b)=>Number(a.lane==='done')-Number(b.lane==='done')||Number(b.late)-Number(a.late)||Number(b.decision)-Number(a.decision)||a.diff-b.diff||b.t.created-a.t.created;
 const opts=[['all','Tất cả'],['mine','Cần tôi xử lý'],['agent','Agent đang làm'],['wait','Đang chờ'],['later','Sắp tới'],['done','Đã xong']];
 const words=(str,q)=>!q.trim()||simplify(q).trim().split(/\s+/).every(w=>simplify(str).includes(w));
 const taskMatch=(s,q)=>words([s.t.title,links38.of(s.t)?.name,s.owner,s.record?.id,s.next].join(' '),q);
 function filtered(){
  const f=state();
  return (project?links38.tasks(project.id):f.project?links38.tasks(f.project==='none'?'':f.project):visibleTasks29()).map(state29).filter(s=>taskMatch(s,f.q));
 }
 function tabs(items){
  const compact=choose('w38scope','Chọn danh sách',items.map(([id,v,n])=>[id,v+' ('+n+')']),state().filter,'ListFilter');
  return compact+'<nav aria-label="Chọn danh sách">'+items.map(([id,title,n])=>'<button type="button" data-do="w38:filter:'+id+'" aria-pressed="'+(state().filter===id)+'">'+title+'<small>'+n+'</small></button>').join('')+'</nav>';
 }
 function choose(id,label,items,value,symbol,hidden=false){
  return '<label class="w38choose"'+(hidden?' hidden':'')+'>'+icon(symbol)+'<select id="'+id+'" aria-label="'+label+'">'+items.map(([k,v])=>'<option value="'+esc(k)+'"'+(value===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'+icon('ChevronDown')+'</label>';
 }
 function layoutPicker(){
  return '<div role="group" aria-label="Kiểu hiển thị" class="w38layouts">'+
   [['cards','LayoutGrid','Thẻ'],['list','List','Danh sách']].map(([id,sym,title])=>
    '<button type="button" data-do="w38:layout:'+id+'" aria-label="'+title+'" title="'+title+'" aria-pressed="'+(layout===id)+'">'+icon(sym)+'<span>'+title+'</span></button>'
   ).join('')+'</div>';
 }
 function toolbar(){
  const f=state(),dir=page==='projects'&&!project;
  const search=dir?'Tìm dự án':project?'Tìm trong dự án':'Tìm công việc';
  const pick=page==='tasks'?choose('w38project','Lọc theo dự án',[['','Tất cả dự án'],['none','Chưa gắn dự án'],...links38.all().map(p=>[p.id,p.name])],f.project,'Folder'):'';
  const order=dir?[['priority','Đã ghim trước'],['name','Tên dự án'],['due','Hạn gần nhất']]:[['priority','Ưu tiên'],['due','Hạn gần nhất'],['new','Mới nhất']];
  return '<div class="w38bar"><label class="w38search">'+icon('Search')+'<input id="w38q" type="search" aria-label="'+search+'" placeholder="'+search+'…" value="'+esc(f.q)+'" maxlength="130"></label>'+
   pick+choose('w38sort','Sắp xếp',order,f.sort,'ArrowUpDown',!!project&&f.filter!=='all')+(dir?layoutPicker():'')+'</div>';
 }
 function header(cols,cl){
  return '<div class="w38tr w38head '+cl+'">'+cols.map(v=>'<span>'+v+'</span>').join('')+'</div>';
 }
 const empty=msg=>'<div class="w38empty">'+icon('SearchX')+'<span>'+esc(msg)+'</span>'+btn('reset','Xem tất cả','','w38text')+'</div>';
 function taskList(list){
  const f=state();
  const rows=list.filter(s=>f.filter==='all'||f.filter===s.lane);
  if(!rows.length)return empty('Không có công việc phù hợp.');
  rows.sort(f.sort==='new'?(a,b)=>b.t.created-a.t.created:f.sort==='due'?(a,b)=>Number(a.lane==='done')-Number(b.lane==='done')||a.diff-b.diff:priority);
  const cols=['Công việc',...(project?[]:['Dự án']),'Trạng thái','Phụ trách','Thời hạn',''];
  return header(cols,'task'+(project?' inside':''))+rows.map(taskRow).join('');
 }
 function directoryRows(){
  const pins=links38.pins();
  const entries=links38.all().map(p=>{
   const all=links38.tasks(p.id).map(state29);
   const pending=all.filter(s=>s.lane!=='done').sort((a,b)=>a.diff-b.diff||priority(a,b));
   return {p,all,pending,next:pending[0],pinned:pins.includes(p.id)};
  }).filter(r=>words(r.p.name,directory.q));
  entries.sort((a,b)=>(directory.sort==='priority'?Number(b.pinned)-Number(a.pinned):directory.sort==='due'?(a.next?.diff??Infinity)-(b.next?.diff??Infinity):0)||a.p.name.localeCompare(b.p.name,'vi'));
  return entries;
 }
 function progressBar(all,pending,compact=false){
  const done=all.length-pending.length;
  const percent=all.length?Math.round(done/all.length*100):null;
  if(!all.length&&compact)return '<span class="w38amount">Chưa có việc</span>';
  const summary=compact?done+'/'+all.length:all.length?pending.length+' việc đang mở · '+done+' đã xong':'Chưa có công việc';
  return '<div class="w38progress'+(percent===100?' finished':'')+(compact?' w38amount':'')+'"><div><span>'+summary+'</span><strong>'+(percent===null?'—':percent+'%')+'</strong></div>'+
   '<progress max="100" value="'+(percent||0)+'" aria-label="Tỷ lệ công việc đã xong"></progress></div>';
 }
 function projectCard({p,all,pending,next}){
  const members=new Set();
  for(const s of all){
   members.add('Minh');
   if(s.record?.approver)members.add(s.record.approver.split(' · ')[0]);
   for(const m of inbox)if(m.task===s.t.id&&m.source==='internal')members.add(m.sender.split(' · ')[0]);
  }
  const people=[...members];
  const head='<div class="w38cardTop">'+act(route(p),marker(p,true)+'<b>'+esc(p.name)+'</b>','w38name',p.name)+
   '<span class="w38members" aria-label="'+esc(people.join(', '))+'">'+people.slice(0,3).map(avatar).join('')+'</span>'+pin(p)+'</div>';
  const progress=progressBar(all,pending);
  const highlight=next?act(workRoute29(next.t),'<span><span class="w38meta">'+deadline(next)+'<span>'+esc(next.owner)+'</span></span><b>'+esc(next.t.title)+'</b></span>'+
   statusCell(next)+icon('ChevronRight'),'w38highlight',next.t.title+' · '+next.owner+' · '+taskDue35(next.t,true)):
   all.length?act(route(p),icon('CircleCheck')+'Đã xong tất cả công việc','w38highlight complete'):
    button(start(p),'Giao việc đầu tiên','Plus','w38highlight first');
  const {files,messages}=resources(all.map(s=>s.t),'');
  const foot='<div class="w38cardFoot">'+btn('show:'+p.id+':all','Công việc','ListChecks')+btn('show:'+p.id+':files','Tài liệu ('+files.length+')','Files')+
   btn('show:'+p.id+':messages','Trao đổi ('+messages.length+')','MessageSquare')+act(route(p),icon('ArrowUpRight'),'w38open','Mở '+p.name)+'</div>';
  return '<article class="w38card">'+head+progress+highlight+foot+'</article>';
 }
 function projectRows(entries){
  const shown=entries.filter(e=>directory.filter==='all'||(directory.filter==='pinned'?e.pinned:e.pending.length));
  if(!shown.length)return empty(directory.filter==='pinned'&&!directory.q?'Chưa ghim dự án nào.':'Không có dự án phù hợp.');
  if(layout==='cards')return '<div class="w38cards">'+shown.map(projectCard).join('')+'</div>';
  return header(['Dự án','Đã xong','Việc tiếp theo','Thời hạn','Ghim'],'directory')+shown.map(({p,all,pending,next})=>{
   return '<article class="w38tr directory">'+act(route(p),marker(p,true)+'<b>'+esc(p.name)+'</b>','w38name',p.name)+
    progressBar(all,pending,true)+
    (next?act(workRoute29(next.t),'<span>'+esc(next.t.title)+'</span>','w38nearest',next.t.title):neutral('—'))+
    deadline(next)+pin(p)+'</article>';
  }).join('');
 }
 function overview(){
  const entries=directoryRows();
  return [tabs([['all','Tất cả',entries.length],['pinned','Đã ghim',entries.filter(e=>e.pinned).length],['open','Đang thực hiện',entries.filter(e=>e.pending.length).length]]),projectRows(entries)];
 }
 function mine(){
  const rows=filtered();
  return [tabs(opts.map(([id,v])=>[id,v,id==='all'?rows.length:rows.filter(s=>s.lane===id).length]).filter(([id,,n])=>id!=='later'||n||my.filter==='later')),taskList(rows)];
 }
 // A project shows the original linked records, never a copy of a task.
 function resources(list,query=state().q){
  const files=[],messages=[];
  for(const t of list){
   t.docs.forEach(([title,content,time])=>files.push({title,content,time,t}));
   for(const m of inbox.filter(m=>m.task===t.id&&(['internal','email'].includes(m.source)||m.id===listen36.thread)))messages.push({title:m.subject,content:m.sender,route:'inbox/'+m.id,time:m.time});
   const job=latest29(t);
   if(job)messages.push({title:job.query,content:'Agent · '+t.title,route:job.thread33?'nhom/'+t.id:workRoute29(t),time:format28(job.created)});
   if(t.listenGroup37||t.id==='an-phuc'||t.id==='hoa-an'){
    const r=listeningRows37.find(v=>listenWork37.task(v)===t&&listening37.enabled(v));
    if(r)messages.push({title:r.name,content:listening37.channelName(r.channel)+' · '+r.summary,route:'ls37:open:'+r.id,time:r.messages.at(-1)[0]});
   }
  }
  const match=r=>words([r.title,r.content,r.t?.title].join(' '),query);
  return {files:files.filter(match),messages:messages.filter(match)};
 }
 function contents(){
  const f=state(),list=links38.tasks(project.id),rows=filtered(),{messages,files}=resources(list);
  const nav=tabs([['all','Công việc',rows.length],['messages','Trao đổi',messages.length],['files','Tài liệu',files.length]]);
  const docs=files.map(r=>'<details class="w38file"><summary>'+icon('FileText')+'<span>'+esc(r.title)+'</span><small>'+esc(r.time)+'</small>'+icon('ChevronDown')+'</summary><p>'+esc(r.content)+'</p>'+button(workRoute29(r.t),r.t.title,'ArrowUpRight','w38text')+'</details>').join('');
  const talk=messages.map(m=>act(m.route,icon('MessageSquare')+'<span><b>'+esc(m.title)+'</b><small>'+esc(m.content)+'</small></span><small>'+esc(m.time)+'</small>'+icon('ChevronRight'),'w38talk')).join('');
  const tasksHTML=list.length?taskList(rows):'<div class="w38empty">'+icon('FolderOpen')+'<span>Chưa có việc trong dự án này.</span>'+btn('attach','Gắn việc có sẵn','Link2','w38btn')+'</div>';
  return [nav,f.filter==='files'?docs||empty('Chưa có tài liệu phù hợp.'):f.filter==='messages'?talk||empty('Chưa có trao đổi phù hợp.'):tasksHTML];
 }
 function display(){return project?contents():page==='tasks'?mine():overview()}
 function view(){
  const [tabs,body]=display();
  const path=project?'<div class="w38crumb">'+button('projects','Tất cả dự án','ArrowLeft')+'</div>':'';
  const heading=project?marker(project,true)+esc(project.name):page==='tasks'?'Việc của tôi':'Dự án';
  const tools=project?pin(project)+btn('attach','Gắn việc','Link2','w38btn')+button(start(project),'Giao việc','SquarePen','w38btn dark')+
    tool('options','Ellipsis','Thao tác dự án','w38more'):
   page==='tasks'?(goal47.isLocal()?button(goal47.route,'Giao mục tiêu','Target','w38btn'):'')+button(links38.get(my.project)?start(links38.get(my.project)):'askNew','Giao việc','SquarePen','w38btn dark'):
    btn('new','Tạo dự án','Plus','w38btn dark');
  return '<div id="work38" class="'+(project?'isProject':page==='projects'?'isDirectory':'isTasks')+'">'+path+'<div class="w38top"><h1>'+heading+'</h1><div class="w38tools">'+tools+'</div></div>'+
   '<div id="w38tabs">'+tabs+'</div>'+toolbar()+'<div id="w38rows">'+body+'</div></div>';
 }
 function refresh(){
  if(!byId('work38'))return;
  const [tabs,body]=display();
  const head=byId('w38tabs');
  if(head._last38!==tabs){head.innerHTML=tabs;head._last38=tabs}
  const el=byId('w38rows');
  if(el._last38===undefined&&el.querySelector('details[open]'))el._last38=body;
  if(el._last38!==body){el.innerHTML=body;el._last38=body}
  byId('w38sort').parentElement.hidden=!!project&&state().filter!=='all';
 }

 function closeMenu(){
  const el=byId('more38');
  if(el?.hidePopover&&el.matches(':popover-open'))el.hidePopover();
 }
 function popover(target,content){
  if(!target)return;
  const menu=byId('more38');
  const box=target.getBoundingClientRect();
  menu.innerHTML=content;
  menu.showPopover();
  const w=menu.offsetWidth,h=menu.offsetHeight;
  menu.style.left=Math.max(8,Math.min(innerWidth-w-8,box.right-w))+'px';
  menu.style.top=Math.max(8,box.bottom+h+12>innerHeight?box.top-h-4:box.bottom+4)+'px';
  menu.querySelector('button')?.focus({preventScroll:true});
 }
 function more(t,target){
  const s=state29(t),p=links38.of(t);
  const canHelp=!goal47.usable(t)&&!['wait','agent','done'].includes(s.lane)&&s.job?.state!=='paused';
  const action=s.showUpdate?listen36.route:t.choice&&!s.job&&!s.record?'pickWork29:'+t.id:workRoute29(t);
  popover(target,button(action,s.verb,'ArrowUpRight')+
   (canHelp?button('help29:'+t.id,'Nhờ Agent hỗ trợ','Bot'):'')+
   (p?button(route(p),'Mở dự án','Folder'):'')+btn('assign:'+t.id,p?'Đổi hoặc gỡ dự án':'Gắn dự án','Link2'));
 }
 function options(target){
  const p=project;
  const links=p.id==='binh-minh'?button('try:project:0','Báo cáo tiến độ','Bot')+button('inventory','Tra tồn theo mã hàng','Boxes'):
   p.id==='stem'?button('try:stem:0','Chuẩn bị khảo sát','GraduationCap')+button('calendar','Lịch và họp','CalendarDays'):'';
  popover(target,btn('pin:'+p.id,isPinned(p.id)?'Bỏ ghim khỏi menu':'Ghim lên menu',isPinned(p.id)?'PinOff':'Pin')+
   btn('only:'+p.id,'Lọc trong Việc của tôi','SquareCheckBig')+links);
 }
 function popup(title,fields,kind,id){
  const dialog=byId('manage38');
  opener=document.activeElement;
  dialog.innerHTML='<form data-kind="'+kind+'" data-id="'+esc(id||'')+'"><div class="w38top"><h2 id="w38caption">'+title+'</h2>'+tool('cancel','X','Đóng')+'</div>'+
   fields+'<small id="w38error" role="alert"></small><div class="w38tools">'+btn('cancel','Hủy','','w38btn')+'<button class="w38btn dark" type="submit">'+(kind==='new'?'Tạo dự án':'Lưu thay đổi')+'</button></div></form>';
  dialog.showModal();
  dialog.querySelector('input,select')?.focus();
 }
 function assign(t){
  const active=links38.of(t);
  const choices=links38.all().map(p=>'<option value="'+p.id+'"'+(active?.id===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join('');
  popup(active?'Đổi dự án':'Gắn dự án','<p>'+esc(t.title)+'</p><label>Dự án<select name="choice"><option value="">Chưa gắn dự án</option>'+choices+'</select></label>'+
   '<small>Hồ sơ, khách hàng và yêu cầu gốc của việc này được giữ nguyên.</small>','assign',t.id);
 }
 function attach(){
  const rows=visibleTasks29().filter(t=>links38.of(t)?.id!==project.id);
  if(!rows.length)return notice('Tất cả công việc hiện có đều thuộc dự án này.');
  rows.sort((a,b)=>Number(!!links38.of(a))-Number(!!links38.of(b)));
  popup('Gắn việc vào dự án','<p>'+esc(project.name)+'</p><label>Công việc<select name="choice" id="w38pick" required><option value="">Chọn công việc…</option>'+
   rows.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+' · '+esc(links38.of(t)?.name||'Chưa gắn dự án')+'</option>').join('')+
   '</select></label><small id="w38move" role="status">Mỗi việc chỉ thuộc một dự án.</small>','attach',project.id);
 }
 function closeDialog(){
  byId('manage38').close();
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;
 }
 function save(form){
  const {kind,id}=form.dataset,choice=form.elements.choice.value;
  const fail=s=>{byId('w38error').textContent=s};
  if(kind==='new'){
   const p=links38.create(choice);
   if(!p)return fail('Chưa tạo được dự án. Kiểm tra tên đã có, độ dài 1–80 ký tự và bộ nhớ của thẻ.');
   closeDialog();Object.assign(directory,blank());go(route(p));return;
  }
  const t=task29(kind==='assign'?id:choice),to=kind==='assign'?choice:id;
  if(!t||!links38.assign(t,to))return fail('Không lưu được liên kết. Kiểm tra lại công việc và dự án.');
  closeDialog();
  if(kind==='attach')Object.assign(state(),blank());
  if(byId('w38field'))byId('w38field').innerHTML=projectLink(t,true);
  paintList29();
  if(byId('work38'))render();
  notice(to?'Đã gắn việc vào '+links38.get(to).name:'Đã gỡ liên kết với dự án.',to?'projects/'+to:'');
 }
 function action(cmd,target){
  closeMenu();
  const [,op,id]=cmd.split(':'),p=links38.get(id),t=task29(id);
  if(op==='layout'&&['cards','list'].includes(id)){
   layout=id;save34('projectLayout38',id);
   for(const el of document.querySelectorAll('#work38 .w38layouts button'))el.setAttribute('aria-pressed',String(el===target));
   refresh();return;
  }
  if(op==='show'&&p){
   const filter=cmd.split(':')[3];
   byProject.set(id,{...blank(),filter});
   go(route(p));return;
  }
  if(op==='filter'){state().filter=id;refresh();return}
  if(op==='reset'){Object.assign(state(),blank());render();return}
  if(op==='only'&&p){Object.assign(my,blank(),{project:p.id});go('tasks');return}
  if(op==='more'&&t)return more(t,target);
  if(op==='options'&&project)return options(target);
  if(op==='assign'&&t)return assign(t);
  if(op==='attach'&&project)return attach();
  if(op==='new')return popup('Tạo dự án','<label>Tên dự án<input type="text" name="choice" maxlength="80" required placeholder="Ví dụ, Phòng STEM An Hòa" autocomplete="off"></label><small>Dự án mẫu được lưu trong thẻ này.</small>','new');
  if(op==='cancel')return closeDialog();
  if(op==='pin'&&p){
   if(!links38.toggle(id))return notice('Không lưu được ghim trong trình duyệt này.');
   nav34.closed=nav34.closed.filter(k=>k!=='project38');
   keepNav34();updateNav34();
   if(page==='projects'||page==='profile')render();
   notice((isPinned(id)?'Đã ghim lên menu · ':'Đã bỏ ghim · ')+p.name);
  }
 }
 document.addEventListener('submit',e=>{
  if(e.target.closest('#manage38')){e.preventDefault();save(e.target)}
 });
 document.addEventListener('input',e=>{
  if(e.target.id==='w38q'){state().q=e.target.value;refresh()}
 });
 document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='w38scope'){state().filter=value;refresh();byId(id)?.focus({preventScroll:true})}
  if(id==='w38project'){my.project=value;render();byId(id)?.focus({preventScroll:true})}
  if(id==='w38sort'){state().sort=value;refresh()}
  if(id==='w38pick'){
   const p=links38.of(task29(value));
   byId('w38move').textContent=p?'Khi lưu, việc này sẽ chuyển từ '+p.name+' sang '+project.name+'.':'Mỗi việc chỉ thuộc một dự án.';
  }
 });
 document.addEventListener('click',e=>{
  if(e.target.closest('#more38 button'))closeMenu();
  const row=e.target.closest('#work38 article.w38tr,#work38 article.w38card');
  if(row&&!e.target.closest('button')&&!window.getSelection()?.toString())row.querySelector('button')?.click();
  if(e.target.id==='manage38')closeDialog();
 });
 window.addEventListener('resize',closeMenu);
 document.addEventListener('scroll',e=>{if(e.target!==byId('more38'))closeMenu()},{capture:true,passive:true});
 window.addEventListener('storage',e=>{
  if(e.key!==prefKey34()+':projects38')return;
  updateNav34();
  if((page==='projects'||page==='profile')&&!byId('manage38').open)render();
 });
 return {select,hash,name,menuKey,nav,view,refresh,action,projectField,chatHome,bind,pin,chat:()=>chat};
})();
