// The personal overview reads the same in-memory jobs and task states as the detail pages.
let range31='today',historyRange31='',tab31='work',lane31='mine';
const periodLabels31={today:'Hôm nay',recent:'30 phút qua',week:'7 ngày qua',month:'30 ngày qua'};
const homeTabs31=[['work','Cá nhân','UserRound'],['mail','Hộp thư','Inbox'],['meet','Lịch họp','CalendarDays']];
const prompts31=[
 ['stem','Khảo sát phòng STEM','Chuẩn bị phiếu kiểm kê cùng Huy','ClipboardList',0,'meeting'],
 ['project','Rà tiến độ','Xem các mốc dự án STEM hôm nay','FolderKanban',1,'docs'],
 ['personal','Tóm tắt hôm nay','Xem những việc cần xử lý trước','ListChecks',0,'finance'],
 ['stock','Tra tồn kho','Kiểm tra số bút cảm ứng còn lại','Boxes',1],
 ['sales','Soạn báo giá','Báo giá và kiểm kho cho Bình Minh','FilePenLine',0]
];
// Project shortcuts open the task composer with the original brief and documents.
// On other workspaces or after the work is done, keep a general action instead.
const schoolPrompts41=[
 ['stem-cva','stem','Rà danh mục STEM','THCS Sao Khuê · Thiết bị đã có','ClipboardList','meeting'],
 ['stem-al','docs','Rà hồ sơ STEM','An Phúc · Hai phòng học','Files','docs'],
 ['stem-tb','project','Tổng hợp nhu cầu','An Hòa · Các trường công lập','FolderKanban','finance'],
 ['stem-long','finance','Rà chi phí STEM','Hòa An · Một phòng tiểu học','Calculator','stock']
];
function periodRuns31(key){
 const end=Date.now(),day=86400000;
 const midnight=Math.floor((end+25200000)/day)*day-25200000;
 const start=key==='recent'?end-1800000:midnight-({week:6,month:29}[key]||0)*day;
 return runs.filter(r=>r.created>=start&&r.created<=end);
}
function greeting31(){
 const now=new Date(),zone='Asia/Ho_Chi_Minh';
 const date=now.toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long',timeZone:zone});
 const hour=Number(day28().slice(11,13));
 const period=hour<5||hour>=18?'tối':hour<11?'sáng':hour<14?'trưa':'chiều';
 return '<div class="td31date">'+esc(date.charAt(0).toUpperCase()+date.slice(1))+'</div><h1>Chào buổi '+period+', Minh</h1>';
}
function intro31(states){
 const n=listening37.alerts();
 return dailySummary31(states)+(n?' '+act('listening/focus?f=unseen',n+' nhóm có tin khẩn chưa xem','td31inline link37')+'.':'');
}
function dailySummary31(states){
 const n=states.filter(s=>s.lane==='mine').length,u=unread();
 const tasksLink=act('today:priority',n+' việc cần xử lý','td31inline');
 const mailLink=act('today:tab:mail',u+' tin nhắn chưa đọc','td31inline');
 if(n&&u)return 'Bạn có '+tasksLink+' và '+mailLink+'.';
 if(n)return 'Bạn có '+tasksLink+'. Hộp thư đã được đọc hết.';
 return 'Bạn đã xử lý hết việc ưu tiên.'+(u?' Còn '+mailLink+'.':'');
}
// Plot actual counts in equal time buckets from the first to the last recorded run.
// An empty period has no curve. A lone run is a single sample, not a synthetic trend.
function spark31(points,key){
 if(points.length<2)return points.length?'<svg class="td31spark" aria-hidden="true"><circle cx="50%" cy="50%" r="2.4" fill="currentColor"/></svg>':'';
 const max=Math.max(1,...points),step=220/(points.length-1);
 const y=n=>23-18*n/max;
 let d='M0 '+y(points[0]);
 for(let i=1;i<points.length;i++){
  const mid=(i-.5)*step;
  d+=' C'+mid+' '+y(points[i-1])+','+mid+' '+y(points[i])+','+i*step+' '+y(points[i]);
 }
 return '<svg class="td31spark" aria-hidden="true" viewBox="0 0 220 30" preserveAspectRatio="none"><defs><linearGradient id="td31fade'+key+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".12"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="'+d+' L220 30 L0 30 Z" fill="url(#td31fade'+key+')"/><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
}
function metrics31(){
 const list=periodRuns31(range31),n=list.length;
 const first=list.at(-1)?.created,last=list[0]?.created;
 const bins=Array.from({length:n?first===last?1:16:0},()=>[0,0,0]);
 let finished=0,attention=0,tokens=0;
 for(const r of list){
  const state=status(r)[0],done=Number(state==='done'),spend=used(r);
  const index=first===last?0:Math.floor((r.created-first)*15/(last-first));
  bins[index][0]++;bins[index][1]+=done;bins[index][2]+=spend;
  finished+=done;tokens+=spend;
  if(['waiting','blocked','paused'].includes(state))attention++;
 }
 const tile=(key,filter,label,value,hint,column)=>act('today:history:'+filter,
  '<span class="td31metricLabel"><i></i>'+label+'</span><b>'+value+'</b>'+
  (hint?'<small>'+hint+'</small>':'')+
  (column===null?'':spark31(bins.map(bin=>bin[column]),key)),
  'td31metric td31'+key,label+' · '+value+' · Xem lịch sử');
 return tile('Runs','all','Lượt chạy',num(n),'',0)+
  tile('Done','finished','Hoàn tất',n?Math.round(100*finished/n)+'%':'—',n?num(finished)+' trên '+num(n)+' lượt':'Chưa có lượt chạy',1)+
  tile('Check','action','Cần chú ý',num(attention),attention?'Xem yêu cầu cần xử lý':'Không có yêu cầu chờ',null)+
  tile('Spend','all','Token mô phỏng',num(tokens),'',2);
}
function taskBrief31(s){
 const {t,job,record,owner,lane,verb,next}=s;
 const linked=links38.of(t);
 const symbol=record?'FileText':t.choice?'PackageSearch':lane==='agent'?'Bot':t.id==='khao-sat'?'CalendarDays':'ClipboardList';
 const open=s.showUpdate?listen36.route:t.choice&&!job&&!record?'pickWork29:'+t.id:workRoute29(t);
 const time=t.due?(s.late?'Quá hạn ':s.soon?'Sắp đến hạn ':'Hạn ')+taskDue35(t):'Chưa đặt hạn';
 const due='<span class="'+(s.late?'td31late':s.soon?'td31soon':'')+'">'+esc(time)+'</span>';
 const help=!goal47.usable(t)&&lane==='mine'&&job?.state!=='paused'?act('help29:'+t.id,icon('Bot')+'Nhờ Agent','td31ghost','Nhờ Agent hỗ trợ · '+t.title):'';
 const title=act(workRoute29(t),'<b>'+esc(t.title)+'</b>','td31title',t.title);
 const context=linked?act('projects/'+linked.id,esc(linked.name),'td38project','Mở dự án '+linked.name)+' · ':'';
 const description=(owner==='Minh'?'':owner+' · ')+(s.showUpdate?'Zalo · Đợt đầu 50 kiosk, hẹn khách 14:00':next);
 return '<article class="td31row"><span class="td31rowIcon">'+icon(symbol)+'</span><div class="td31text">'+
  '<div class="td31headline">'+title+due+'</div><p>'+context+esc(description)+'</p></div>'+
  '<div class="td31actions">'+act(open,esc(verb),'td31primary',verb+' · '+t.title)+help+'</div></article>';
}
function brief31(states){
 const alerts=api45.alerts(),groups=[...lanes29.slice(0,3),['read45','Cần đọc & học','','Bạn đã xem hết các mục cần chú ý.']];
 const lanes=groups.map(([key,label])=>{
  const n=key==='read45'?alerts.length:states.filter(s=>s.lane===key).length;
  return '<button type="button" data-do="today:lane:'+key+'" aria-pressed="'+(lane31===key)+'">'+label+'<span>'+n+'</span></button>';
 }).join('');
 const rows=states.filter(s=>s.lane===lane31).sort((a,b)=>Number(b.late)-Number(a.late)||Number(b.decision)-Number(a.decision)||a.diff-b.diff);
 const empty=groups.find(([key])=>key===lane31)[3];
 return '<div class="td31rowHead"><h2>Việc của tôi</h2><div class="td31lanes" role="group" aria-label="Nhóm công việc">'+lanes+'</div>'+
  act('tasks','Tất cả '+icon('ChevronRight'),'td31link')+'</div>'+
  (lane31==='read45'&&alerts.length?alerts.map(a=>'<article class="td31row"><span class="td31rowIcon">'+icon(a.kind==='Học tập'?'GraduationCap':'Newspaper')+'</span><div class="td31text">'+act(a.action,'<b>'+esc(a.title)+'</b>','td31title')+'<p>'+esc(a.kind+' · '+a.detail)+'</p></div><div class="td31actions">'+button(a.action,a.kind==='Học tập'?'Mở bài học':'Xem thay đổi','ArrowUpRight','td31primary')+'</div></article>').join(''):rows.length?rows.slice(0,4).map(taskBrief31).join(''):'<p class="td31empty">'+esc(empty)+'</p>')+
  (rows.length>4?button('tasks','Xem thêm '+(rows.length-4)+' việc','ListChecks','td31link'):'');
}
function quickCards31(){
 const card=(action,key,title,desc,sym,tone,label)=>act(action,
  '<span aria-hidden="true" class="td31art td31art-'+tone+'"><span class="td31paper">'+icon(sym)+'</span>'+face29(agent(key))+'</span>'+
  '<span class="td31cardText"><b>'+esc(title)+icon('ArrowUpRight')+'</b><small>'+esc(desc)+'</small></span>',
  'td31quick',label);
 const cards=prompts31.map(([key,title,desc,sym,,tone=key],i)=>{
  const sample=preview34&&source28===sample28&&schoolPrompts41[i];
  if(sample){
   const [id,who,heading,caption,symbol,color]=sample;
   const t=task29(id);
   if(t&&t.prompt41&&!['wait','done'].includes(state29(t).lane)){
    return card('today:school:'+id,who,heading,caption,symbol,color,'Nhờ Agent hỗ trợ · '+heading+' · '+caption);
   }
  }
  const caption=source28!==sample28&&['sales','stock'].includes(key)?'Dùng danh mục tồn kho đã chọn':desc;
  return card('today:quick:'+key,key,title,caption,sym,tone,'Giao cho '+agent(key).name+' · '+title);
 }).join('');
 return '<section class="td31panel td31suggest"><div class="td31rowHead"><h2>Giao nhanh cho Agent</h2>'+
  '<div class="td31arrows">'+act('today:slide:prev',icon('ChevronLeft'),'','Gợi ý trước')+act('today:slide:next',icon('ChevronRight'),'','Gợi ý tiếp theo')+'</div></div>'+
  '<div id="td31cards" class="td31cards">'+cards+'</div></section>';
}
function rangeSelect31(){
 const options=Object.entries(periodLabels31).map(([key,label])=>'<option value="'+key+'"'+(range31===key?' selected':'')+'>'+label+'</option>').join('');
 return '<label class="td31range">'+icon('CalendarDays')+'<select id="range31" aria-label="Khoảng thời gian thống kê hoạt động Agent">'+options+'</select>'+icon('ChevronDown')+'</label>';
}
function panels31(states){
 if(tab31==='mail')return '<section class="td31panel td31aux"><div class="td31rowHead"><h2>Tin nhắn gần đây</h2>'+act('inbox','Mở hộp thư '+icon('ArrowUpRight'),'td31link')+'</div><div id="td40mail">'+messages()+'</div></section>';
 if(tab31==='meet')return '<section class="td31panel td31aux"><div class="td31rowHead"><h2>Lịch họp hôm nay</h2>'+act('calendar','Mở lịch '+icon('ArrowUpRight'),'td31link')+'</div>'+planner39.todayList()+'</section>';
 return '<section id="td31brief" class="td31panel td31brief">'+brief31(states)+'</section>'+memory47.prompt()+
  '<section class="td31panel td31activity"><div class="td31rowHead"><h2>Hoạt động Agent</h2>'+
  '<button type="button" class="td31info" data-do="today:info" aria-label="Cách tính số liệu" aria-expanded="false" aria-controls="td31note">'+icon('Info')+'</button></div>'+
  '<p id="td31note" hidden>Thống kê các lượt chạy của bạn trong thẻ này. Các đường biểu diễn số lượt, số lượt hoàn tất và token theo thời gian từ lượt đầu đến lượt cuối. Token là ước tính mô phỏng, không phát sinh phí.</p>'+
  '<div id="td31metrics" class="td31metrics">'+metrics31()+'</div></section>'+
  quickCards31();
}
function today(){
 const states=visibleTasks29().map(state29);
 const tabs=homeTabs31.map(([key,title,sym])=>'<button type="button" data-do="today:tab:'+key+'" aria-pressed="'+(tab31===key)+'">'+icon(sym)+title+'</button>').join('');
 return '<div id="td31"><div class="td31welcome"><div id="td31date">'+greeting31()+'</div>'+
  (goal47.isLocal()?'<div class="g47barActions">'+button('askNew','Trò chuyện','MessageSquare','td31new')+goal47.entry()+'</div>':button('askNew','Giao việc cho Agent','MessageSquarePlus','td31new'))+
  '<p id="td31intro">'+intro31(states)+'</p></div>'+
  '<div class="td31bar"><nav aria-label="Nội dung hôm nay">'+tabs+'</nav>'+
  '<div id="td31period"'+(tab31==='work'?'':' hidden')+'>'+rangeSelect31()+'</div></div>'+
  '<div id="td31panels">'+panels31(states)+'</div></div>';
}
// Update just the changing pieces so a running Agent never resets the date picker or carousel.
function replace31(id,html){
 const el=byId(id);if(!el||el._last31===html)return;
 const action=el.contains(document.activeElement)?document.activeElement.dataset.do:null;
 el.innerHTML=html;el._last31=html;
 if(action)Array.from(el.querySelectorAll('[data-do]')).find(b=>b.dataset.do===action)?.focus({preventScroll:true});
}
function refreshToday31(){
 if(page!=='work'||!byId('td31'))return;
 const states=visibleTasks29().map(state29);
 replace31('td31date',greeting31());
 replace31('td31intro',intro31(states));
 if(tab31==='mail')replace31('td40mail',messages());
 if(tab31!=='work')return;
 replace31('td31metrics',metrics31());
 replace31('td31brief',brief31(states));
}
function handleToday31(command){
 const [,kind,value]=command.split(':');
 if(kind==='unlimit'){historyRange31='';paintHistory();return}
 if(kind==='history'){go('activity');historyRange31=range31;statusFilter=value;paintHistory();return}
 if(kind==='school'){
  const t=task29(value);if(!t)return;
  if(!t.prompt41||inFlight(latest29(t)||{})||['wait','done'].includes(state29(t).lane))return go(workRoute29(t));
  actionTask29(t.id);
  const field=byId('wsAsk');
  if(active29()!==t||!field||field.value.trim())return;
  field.value=t.prompt41;paintComposer33();field.focus();field.setSelectionRange(field.value.length,field.value.length);
  return;
 }
 if(kind==='quick'){
  const a=agent(value),item=prompts31.find(([id])=>id===value);
  if(!a||!item)return;
  const dynamic=source28!==sample28&&['sales','stock'].includes(value);
  const prompt=dynamic?(value==='sales'?'Lập báo giá cho ':'Tra tồn kho mã '):a.examples[item[4]];
  dispatch('assign:'+value);const field=byId('wsAsk');
  if(!field)return;
  field.value=prompt;paintComposer33();field.focus();field.setSelectionRange(prompt.length,prompt.length);return;
 }
 if(kind==='info'){
  const note=byId('td31note');note.hidden=!note.hidden;
  document.querySelector('#td31 .td31info').setAttribute('aria-expanded',String(!note.hidden));return;
 }
 if(kind==='slide'){
  const deck=byId('td31cards'),step=deck.children[1].offsetLeft-deck.children[0].offsetLeft;
  const pos=value==='next'?(deck.scrollLeft+deck.clientWidth>=deck.scrollWidth-2?0:deck.scrollLeft+step):
   (deck.scrollLeft<=2?deck.scrollWidth:deck.scrollLeft-step);
  deck.scrollTo({left:pos,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;
 }
 if(kind==='lane'||kind==='priority')lane31=kind==='priority'?'mine':value;
 const next=kind==='tab'?value:'work';
 if(next!==tab31){
  tab31=next;
  for(const b of document.querySelectorAll('#td31 .td31bar nav button'))b.setAttribute('aria-pressed',String(b.dataset.do==='today:tab:'+tab31));
  byId('td31period').hidden=tab31!=='work';
  byId('td31panels').innerHTML=panels31(visibleTasks29().map(state29));
 }else refreshToday31();
 if(kind==='priority')byId('td31brief')?.scrollIntoView({block:'nearest'});
}
