// Role-scoped HTML. Inventory reports are read in memory. No external writes.
(()=>{
const byId=id=>document.getElementById(id);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=name=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><use href="#i'+name+'"/></svg>';
const button=(action,title,symbol,style='')=>'<button type="button" data-do="'+action+'" class="'+style+'">'+(symbol?icon(symbol):'')+esc(title)+'</button>';
const buttons=items=>'<div class="salesInline">'+items.join('')+'</div>';
const card=(name,content,action)=>'<section class="w7box"><div class="wsRowHead"><h2>'+esc(name)+'</h2>'+(action?button(action,'Xem tất cả','','wsLink'):'')+'</div>'+content+'</section>';
const body=html=>'<div class="salesBody">'+html+'</div>';
const row=(action,symbol,title,detail,status='',color='doing',fresh=false)=>{
 const tag=action?'button':'div';
 const marker=action?.startsWith('agent/')?badge(agent(action.slice(6)),'xs'):icon(symbol);
 return '<'+tag+' class="salesRow'+(fresh?' isNew':'')+'"'+(action?' data-do="'+action+'"':'')+'>'+marker+'<span class="salesRowText"><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></span>'+(status?'<span class="wsTag s-'+color+'">'+esc(status)+'</span>':'')+'</'+tag+'>';
};
const menu=[
 ['work','Hôm nay','LayoutDashboard'],['chats','Trò chuyện','MessageSquare'],['listening','Listening','AudioLines'],['inbox','Hộp thư','Inbox'],['apps','Ứng dụng','LayoutGrid'],
 ['tasks','Việc của tôi','SquareCheckBig'],['projects','Dự án','Folders'],['calendar','Lịch & cuộc họp','CalendarDays'],
 ['requests','Phê duyệt','ClipboardCheck'],['docs','Tài liệu','Files'],['tables','Bảng dữ liệu','Database'],
 ['customers','Khách hàng 360°','UsersRound'],['watch','Theo dõi văn bản','Newspaper'],['learning','Học tập & đào tạo','GraduationCap'],
 ['security','Bảo mật & Chính sách AI','ShieldCheck'],
 ['agents','Agent của tôi','Bot'],['workflows','Quy trình','Workflow'],['routines','Lịch tự động','CalendarClock'],
 ['skills','Kỹ năng','Blocks'],['library','Thư viện','Library'],['knowledge','Kho tri thức','BookOpen'],
 ['monitor','Giám sát','Activity'],['connections','Kết nối','Plug'],['organization','Tổ chức & phân quyền','Building2']
];
const names=new Map([...menu.map(([id,t])=>[id,t]),['ask','Trò chuyện'],['quote','Báo giá 200 kiosk Bình Minh'],['profile','Tùy chỉnh menu'],['activity','Việc của Agent'],['services','Yêu cầu của tôi'],['inventory','Tra tồn kho'],['search','Tìm kiếm']]);
const inbox=[
 {id:'bao-gia',sender:'Lan · Trưởng phòng kinh doanh',time:'08:25',subject:'Báo giá dự án Bình Minh',
  text:'Em chuẩn bị báo giá 200 kiosk Bình Minh và trình chị xem trước 11 giờ nhé.',task:'binh-minh'},
 {id:'khao-sat',sender:'Huy · Kỹ thuật',time:'08:20',subject:'Lịch khảo sát phòng STEM',
  text:'Anh đã cập nhật lịch khảo sát phòng STEM. Mình trao đổi lúc 14 giờ nhé.',task:'khao-sat'},
 {id:'bien-ban',sender:'Hà · Dự án',time:'Hôm qua',subject:'Biên bản họp dự án Bình Minh',
  text:'Biên bản họp Bình Minh đã có trong tài liệu dự án.'}
].map(m=>({...m,unread:true,pinned:false}));
const tasks=[['Soạn báo giá 200 kiosk Bình Minh','11:00 · Dự án Bình Minh'],['Xác nhận lịch khảo sát phòng STEM','13:30 · Dự án STEM'],['Tổng hợp phản hồi của khách hàng','16:30 · Kinh doanh']].map(([title,detail])=>({title,detail,done:false}));
const meetings=[['09:30','Họp dự án Bình Minh','Thống nhất cấu hình kiosk và lịch giao hàng.'],['14:00','Khảo sát phòng STEM','Trao đổi với kỹ thuật về mặt bằng và thiết bị.']];
const unread=()=>inbox.filter(m=>m.unread).length;

let page='work',submitted=false,noticeTimer;
const pending=()=>visibleTasks29().filter(t=>['mine','later'].includes(state29(t).lane)).length;
names.set('create-agent','Tạo Agent cá nhân');
names.set('confirm','Xác nhận trình duyệt');
/*SALES_MODULES*/
if(preview34)names.set(goal47.route,"Giao mục tiêu");
function notice(text,action=''){
 const el=byId('salesNotice');
 el.innerHTML=esc(text)+(action?act(action,'Xem'):'');el.hidden=false;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>{el.hidden=true},4200);
}
// Resolve the final destination after task, record and run redirects.
function menuParent(){
 const route=page.split('/')[0];
 if(route==='projects')return work38.menuKey();
 if(route==='inventory'||route==='data-source')return nav34.pins.includes('inventory')?'inventory':'apps';
 if(route==='services'){
  const app='suite:app:'+services34.kind();return nav34.pins.includes(app)?app:'apps';
 }
 return ({'muc-tieu':'tasks',viec:'tasks',nhom:'chats',run:'monitor',activity:'monitor',chat:'chats',agent:'agents','agent-list':'agents','create-agent':'agents',
  hoso:'requests',trinh:'requests',quote:'requests',confirm:'requests',ask:'askNew'})[route]||route;
}
function initMenu(){
 byId('menu').innerHTML=navMarkup34();paintAccount34();
}
let lastChat31='';
function paintPins31(){
 const group=byId('pinned31');
 if(!group)return;
 const ids=pins.filter(id=>agent(id));
 group.hidden=!ids.length;
 const list=group.querySelector('div');
 const next=ids.map(id=>act('agent/'+id,face29(agent(id))+'<span>'+esc(agent(id).name)+'</span>','pinLink31','Cấu hình · '+agent(id).name)).join('');
 if(list._last31!==next){list.innerHTML=next;list._last31=next}
 for(const el of list.children)el.classList.toggle('selected',el.dataset.do===page);
 if(group.dataset.scoped!==page){
  const chat=page==='ask'||page.startsWith('chat/')||!!teamTask33();
  if(chat)group.open=false;
  else if(!group.dataset.scoped||group.dataset.scoped==='ask'||group.dataset.scoped.startsWith('chat/'))group.open=group.dataset.prefer!=='false';
  group.dataset.scoped=page;
 }
}
function menuView(){
 const parent=menuParent();
 const counts={watch:[watch45.pending().length,'cập nhật'],learning:[learn45.pending().length,'cần xử lý'],listening:[listening37.alerts(),'nhóm khẩn chưa xem'],inbox:[unread(),'chưa đọc'],requests:[approvals43.pending(),'cần duyệt hoặc bổ sung'],monitor:[runs.filter(inFlight).length,'đang xử lý'],agents:[agents26.length,'Agent']};
 const side=byId('side');
 for(const el of side.querySelectorAll('#menu .r9link,#r9new,.dock34 [data-do=profile],[data-do="search"]')){
  const id=el.dataset.do,chosen=id===parent;
  el.classList.toggle('active',chosen);
  if(chosen)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  if(!Object.hasOwn(counts,id))continue;
  const [count,meaning]=counts[id],label=names.get(id)+(count?' · '+count+' '+meaning:'');
  el.title=label;el.setAttribute('aria-label',label);
  let pill=el.querySelector('.count');
  if(!count){pill?.remove();continue}
  if(!pill){pill=document.createElement('small');pill.className='count';el.append(pill)}
  pill.textContent=count;
 }
}
const messages=()=>[...inbox].sort((a,b)=>a.sortAge-b.sortAge).slice(0,6).map(m=>
 row('inbox/'+m.id,sourcesMail40[m.source][1],m.subject,mailChannel40(m)+' · '+senderMail40(m)+' · '+m.time,m.unread?'Mới':'','doing',m.unread)).join('');
const request=()=>records28.slice(0,3).map(recordRow28).join('');
function quote(){return recordView28(main28())}
function documents(){
 const saved=runs.filter(r=>r.saved);
 return (saved.length?card('Kết quả Agent đã lưu',saved.map(runRow).join('')):'')+card('Tài liệu dự án',request()+
 [['Biên bản họp Bình Minh','Quy mô 200 kiosk. Minh lập báo giá theo từng đợt, trưởng phòng kiểm tra trước khi phản hồi khách hàng.'],
 ['Bảng giá kiosk và định mức lắp đặt','Thiết bị 100.000.000 đ mỗi kiosk trước VAT. Phí lắp đặt dự kiến 2.500.000 đ mỗi kiosk, tách khỏi báo giá.'],
 ['Mẫu báo giá kiosk','Khách hàng, mã thiết bị, số lượng, đơn giá, điều kiện giao hàng và thời hạn hiệu lực.'],
 ['Mẫu thư khách hàng','Xác nhận cấu hình, thông tin tiếp nhận và ngày mong muốn. Luôn trình duyệt trước khi gửi.'],
 ['Mẫu khảo sát phòng học','Kiểm tra mặt bằng, thiết bị, điện và mạng. Ghi số lượng, tình trạng và vị trí.']].map(([title,detail])=>'<details class="salesBody"><summary>'+title+'</summary><p>'+detail+'</p></details>').join(''))+buttons([button('try:docs:0','Tóm tắt với Agent','Bot','secondary'),button('try:docs:1','Soạn thư nháp','Mail','secondary')]);
}
function view(){
 if(teamTask33())return threadView33(teamTask33());
 if(active29())return detail29(active29());
 if(current())return runView(current());
 if(page.startsWith('chat/'))return conversation29(railAgent29());
 if(page.startsWith('hoso/')||page.startsWith('trinh/'))return recordView28(get28(page.split('/')[1]),page.startsWith('trinh/'));
 switch(page){
  case 'agent-list':return directory();
  case 'activity':return historyPage();
  case 'create-agent':return builder();
  case 'docs':return documents();
  case 'inventory':return inventory28();
  case 'data-source':return dataView28();
  case 'quote':return quote();
  case 'confirm':return recordView28(main28(),true);
  case 'search':return '<div class="wsInput">'+icon('Search')+'<input id="query" type="search" aria-label="Tìm kiếm" placeholder="Tìm Agent, công việc, tin nhắn, tài liệu…" maxlength="100"></div><div id="matches"></div>';
  case 'ask':return work38.chat()?work38.chatHome():streamStart29();
 }
}
function results(){
 const text=compact(byId('query').value);
 const choices=[...api45.docs().map(d=>['kb45:open:'+d.id,d.title,'BookOpen',d.sections.map(p=>p.heading+' '+p.text).join(' ')]),...menu.filter(([id])=>allowed34(id)).map(r=>r[0]==='listening'?[...r,' Zalo Viber WhatsApp Messenger Telegram Microsoft Teams hội thoại nhóm lắng nghe cam kết']:r[0]==='requests'?[...r,' Hồ sơ trình duyệt Bản nháp Phiếu nội bộ Tôi đã trình']:r[0]==='tables'?[...r,' Bảng dữ liệu CRM MISA Excel']:r),...links38.all().map(p=>['projects/'+p.id,p.name,'Folder','Dự án']),...appCatalog34(),...flow34.list().map(f=>['suite:useFlow:'+f.id,f.name,'Workflow','Quy trình']),...records28.map(r=>[route28(r),label28(r)+' · '+statusText28(r),'FileText',r.x.sku+' '+r.customer]),...agents26.map(a=>['agent/'+a.id,'Agent '+a.name+' · @'+a.tag,a.icon,a.skills.join(' ')]),...runs.map(r=>['run/'+r.id,r.plan.title,'Activity']),...visibleTasks29().map(t=>[workRoute29(t),t.title,'SquareCheckBig',links38.of(t)?.name||'']),...inbox.map(m=>['inbox/'+m.id,senderMail40(m)+' · '+m.subject,sourcesMail40[m.source][1],[m.text,m.keywords,mailLabel40(m)].join(' ')]),...planner39.meetingsForCalendar().map(m=>['cal39:open:'+m.id,m.title+' · '+m.time+' · '+m.date.split('-').reverse().join('/'),'Video','Cuộc họp '+(m.place||'')])];
 byId('matches').innerHTML=card('Trong không gian của Minh',choices.filter(a=>compact(a[1]+(a[3]||'')).includes(text)).map(([a,t,i])=>row(a,i,t,'')).join('')||body('Không tìm thấy kết quả.'));
}
function render(){
 release47.sync();syncMail40();syncLayout29();menuView();paintPins31();paintList29();const studio=currentStudioAgent31(),name=work38.name()||studio?.name||teamTask33()?.title||names.get(page)||current()?.plan.title||railAgent29()?.name||'Hôm nay';
 document.title=name+' · Minh · RunIn.One';
 const section=page===goal47.route?goal47.createPage:Object.hasOwn(sections34,page)?sections34[page]:null;
 document.body.dataset.wview=section?'suite':active29()?'task':page==='work'?'today':page==='inbox'?'mail':page==='ask'?'compose':teamTask33()?'thread':studio?'studio':page==='agent-list'?'directory':'sales';
 if(active29())byId('wsTitle').innerHTML=crumbs41(active29());
 else byId('wsTitle').textContent=name;
 const wide=page==='agent-list';
 const header=!active29()&&names.has(page)&&!['work','tasks','agent-list','activity','ask','create-agent'].includes(page)?'<h1>'+esc(name)+'</h1>':'';
 byId('deskContent').innerHTML=section?'<div class="suite34">'+section()+'</div>':studio?studioView31(studio):page==='work'?(preview34&&role34()==='ceo'?exec47.view():today()):page==='inbox'?mailView32():'<section class="salesSingle'+(wide?' wide':'')+'">'+header+view()+'</section>';
 flow34.mount();goal47.mount();
 if(page==='inbox'&&mail32.id)byId('mailList32').querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
 if(page==='search'){results();byId('query').focus()}
 if(page==='activity')paintHistory();
 if(byId('wsAsk'))paintComposer33();
 if(page==='ask')byId('wsAsk')?.focus({preventScroll:true});
 if(byId('aPicker'))hidePicker();
}
function go(id,push=true){
 if(byId('mailDigest40').open)byId('mailDigest40').close();
 if(id==='work/inbox')id='inbox';
 if(!byId('assist34').hidden)toggleHelp34(false);
 if(byId('account34').open)byId('account34').close();
 if(id==='work/calendar')id='calendar';
 if(byId('calModal39').open)byId('calModal39').close();
 id=work38.select(id);
 const listeningRoute=/^listening(?:[/?]|$)/.test(id)?listening37.select(id):'';
 if(listeningRoute)id='listening';
 const monitorRoute=id==='monitor'||id.startsWith('monitor/')?monitor34.select(id.split('/')[1]):'';
 if(monitorRoute)id='monitor';
 const flowKey=/^(workflows|routines)\/[a-zA-Z0-9_-]+$/.test(id)?id.split('/')[1]:'';
 if(flowKey){id=id.split('/')[0];flow34.select(flowKey,id==='routines')}
 else if(!push&&(id==='workflows'||id==='routines'))flow34.reset();
 if(!allowed34(id)||(!goal47.isLocal()&&(id===goal47.route||(id.startsWith('viec/')&&task29(id.slice(5))?.goal47))))id='work';
 // The directory, individual settings and specialist conversations each have their own URL.
 const showExample=id==='ask/chia-viec'&&source28===sample28;
 if(id==='ask/chia-viec')id='ask';
 if(id==='inbox'||id.startsWith('inbox/')){
  enterMail32(id,push);id='inbox';
 }
 if(id==='agents')id='agent-list';
 if(id==='chats')id=lastTeam33||'chat/'+(lastChat31||pins[0]||'sales');
 if(id==='work'&&push){tab31='work';lane31='mine'}
 if(id==='quote'&&main28())id=route28(main28());
 const fromJob=id.startsWith('run/')?runs.find(r=>r.id===id.slice(4)):null;
 const fromRecord=/^(?:trinh|hoso)\//.test(id)?get28(id.split('/')[1]):null;
 const destination=task29(fromJob?.task||fromRecord?.task);
 const inTaskChat=fromJob&&destination&&active29()===destination&&tab41==='chat';
 if(destination)id=fromJob?.thread33&&!inTaskChat?'nhom/'+destination.id:workRoute29(destination);
 mode29='';tab41=inTaskChat?'chat':'detail';
 if(id==='confirm')id='requests';
 const approvalRoute=id==='requests'||id.startsWith('requests/')?approvals43.select(id):'';
 if(approvalRoute)id='requests';
 if(page==='data-source'&&id!=='data-source'){importRev28++;sheets28=[];return28=null}
 if(id==='inventory'&&page!=='inventory'&&!return28?.run){find28='stock';filter28='';resultLimit28=30}
 if(page==='inventory'&&id!=='inventory')return28=null;
 const [type,code]=id.split('/');
 const selected=agent(code);
 const valid=names.has(id)||(type==='nhom'&&id==='nhom/'+code&&task29(code)&&runs.some(r=>r.task===code&&r.thread33))||(['agent','chat'].includes(type)&&id===type+'/'+code&&selected&&selected!==general)||(type==='run'&&id==='run/'+code&&runs.some(r=>r.id===code));
 closeNav();leaveStudio31();page=valid?id:/^(trinh|hoso)\//.test(id)?'requests':'work';if(!byId('salesNotice').querySelector('[data-do="monitor34:budget"]'))byId('salesNotice').hidden=true;
 const specialist=railAgent29();
 preferred=specialist?.id||'auto';
 if(teamTask33())lastTeam33=page;
 if(specialist){lastTeam33='';lastChat31=specialist.id;revealAgent29(specialist)}
 if(page==='agent-list'){agentTerm='';filter='all'}
 if(currentStudioAgent31())enterStudio31(currentStudioAgent31());
 if(page==='activity'){statusFilter='all';historyRange31=''}
 const hash=page==='knowledge'?'#'+knowledge45.route():approvalRoute?'#'+approvalRoute:work38.hash()?'#'+work38.hash():listeningRoute?'#'+listeningRoute:monitorRoute?'#'+monitorRoute:page==='inbox'?mailHash32():flowKey?'#'+page+'/'+flowKey:showExample?'#ask/chia-viec':'#'+page;
 if(location.hash!==hash)history[push?'pushState':'replaceState'](null,'',hash);
 render();window.scrollTo(0,0);revealNav34();
 if(showExample)example33(1);
 if(teamTask33()){const feed=byId('feed33');feed.scrollTop=feed.scrollHeight}
 const list=byId('s29list'),item=list.querySelector('.s29entry.s29on');
 if(item&&!byId('stream29').hidden){
  const box=list.getBoundingClientRect(),row=item.getBoundingClientRect();
  if(row.top<box.top||row.bottom>box.bottom)item.scrollIntoView({block:'nearest'});
 }
}
function dispatch(a,target){
 const module34=a.split(':')[0];
 if(module34==='app48')return apps48.action(a);
 if(module34==='goal47')return goal47.action(a);
 if(module34==='release47')return release47.action(a);
 if(module34==='memory47')return memory47.action(a);
 if(module34==='exec47')return exec47.action(a);
 if(module34==='deliver45')return deliver45(a);
 if(a==='docs'||a==='knowledge')knowledge45.init();
 if(module34==='w38')return work38.action(a,target);
 if(Object.hasOwn(handlers34,module34))return handlers34[module34](a);
 if(a==='routines'||a==='workflows')flow34.reset();
 if(a==='monitor')return monitor34.open('summary');
 if(a==='services')return services34.open('');
 if(a.startsWith('help29:')&&!byId('assist34').hidden)toggleHelp34(false);
 if(a.startsWith('studio:'))return handleStudio31(a);
 if(a.startsWith('trial:'))return handleTrial31(a);
 if(a.startsWith('team:'))return teamAction33(a);
 if(a.startsWith('mail:'))return handleMail32(a);
 if(a.startsWith('today:'))return handleToday31(a);
 if(a==='nav')return togglePane29('menu');
 if(a==='logout'){clearSuite34();return runinSession()}
 if(a==='org')return openAccount34();
 if(a==='askNew')return go('ask');
 if(a==='chats'){
  go('chats');
  if(!smallScreen29.matches&&!layout29.conversations)togglePane29('chats');
  return;
 }
 const [kind,index,n2]=a.split(':'),n=Number(index);
 if(kind==='read'&&inbox[n])return go('inbox/'+inbox[n].id);
 if(handleWork29(a,kind,index)||handleStream29(a,kind,index))return;
 if(tradeAction28(a,kind,index,n2))return;
 if(handleAgents(a,kind,index,n2)||handleRuns(a,kind,index))return;
 go(a);
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');
 const pinsMenu=e.target.closest('#pinned31>summary')?.parentElement;
 if(pinsMenu){nav34.agents=!pinsMenu.open;keepNav34();pinsMenu.dataset.prefer=String(nav34.agents)}
 if(!e.target.closest('.st31more'))document.querySelector('#studio31 .st31more[open]')?.removeAttribute('open');
 if(!e.target.closest('.aWrap')||e.target.id==='wsAsk')hidePicker();
 if(el){
  if(el.closest('#mailDigest40'))byId('mailDigest40').close();
  if(el.closest('#calModal39')&&!el.dataset.do.startsWith('cal39:'))byId('calModal39').close();
  dispatch(el.dataset.do,el);
 }
});
document.addEventListener('change',e=>{
 if(trialChange31(e.target)||studioChange31(e.target))return;
 if(e.target.id==='range31'){range31=e.target.value;refreshToday31();return}
 if(e.target.id==='b28file')selectFile28(e.target);
 if(e.target.id==='b28sheet'){selectedSheet28=Number(e.target.value);byId('b28import').innerHTML=importBody28();byId('b28error').textContent=''}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('.aWrap'))hidePicker()});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='trialInput31')return trialChange31(t);
 if(t.dataset.studioInput)return studioInput31(t);
 if(t.id==='mailFind32')return searchMail32(t.value);
 if(t.id==='query')results();
 if(t.id==='s29find'){streamTerm29=t.value;paintList29(true)}
 if(t.id==='b28qty')liveTotal28();
 if(t.id==='b28filter'){filter28=t.value;resultLimit28=30;byId('b28items').innerHTML=visibleItems28()}
 if(t.id==='agentFind'){agentTerm=t.value;byId('agentGallery').innerHTML=gallery()}
 if(t.id==='wsAsk')editComposer33();
});
document.addEventListener('keydown',e=>{
 if(trialKey31(e)||studioKey31(e))return;
 if(e.key==='Escape'){if(e.target.closest('.aDrop'))byId('wsAsk')?.focus();hidePicker();closeNav(true)}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();go('search')}
 if((e.metaKey||e.ctrlKey)&&e.shiftKey&&e.key.toLowerCase()==='o'){e.preventDefault();go('ask')}
 if(e.isComposing)return;
 if(e.target.id==='aSpec'&&e.key==='Enter'){e.preventDefault();dispatch('design')}
 if(composeKey33(e))return;
 if(!byId('aPicker')?.hidden&&['ArrowUp','ArrowDown'].includes(e.key)&&e.target.closest('.aWrap')){
  const opts=[...document.querySelectorAll('.aOption')];if(!opts.length)return;
  e.preventDefault();const pos=opts.indexOf(e.target);
  opts[pos<0?(e.key==='ArrowDown'?0:opts.length-1):(pos+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length].focus();
 }
});
byId('shade').onclick=()=>closeNav(true);
const restore=()=>go(knowledge45.restoreRoute(location.hash.slice(1)),false);
window.addEventListener('hashchange',restore);
init28();
restorePins29();
restoreStudio31();
init29();
listen36.init();
restoreMail32();
initMenu();
initLayout29();
restore();
setInterval(()=>{work38.refresh();planner39.refresh();refreshToday31()},60000);
})();
