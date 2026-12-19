// Role-based preview only. The simulated CRM source, working copy and log stay in this tab.
const connect34=(()=>{
 const roles={
  staff:['Nhân viên','Khách hàng được giao','Gửi yêu cầu, lập nháp'],
  lead:['Trưởng phòng','Phòng Kinh doanh','Duyệt trong hạn mức'],
  ceo:['CEO','RunIn Demo','Duyệt vượt hạn mức'],
  admin:['Quản trị viên','Cấu hình hệ thống','Quản lý quyền và kết nối']
 };
 const modes=[['read','Read','Đọc','Eye'],['write','Write','Ghi','PenLine'],['sync','Sync','Đồng bộ','ArrowLeftRight'],['execute','Execute','Thực thi','Zap']];
 // Role ceilings use one bit per mode. Changes may restrict these examples, never increase them.
 const systems={
  CRM:{name:'CRM',label:'Khách hàng và cơ hội',icon:'ContactRound',color:'blue',caps:[7,15,15,1],
   tools:['Tra cứu cơ hội phụ trách','Cập nhật giai đoạn bán hàng','Đối chiếu hai chiều theo phiên bản','Giao cơ hội cho nhân viên khác']},
  MISA:{name:'MISA',label:'Tồn kho và báo giá',icon:'PackageSearch',color:'mint',caps:[1,3,11,1],
   tools:['Tra cứu số khả dụng và giá bán','Lập báo giá nháp','Đồng bộ kho và danh mục','Duyệt nghiệp vụ xuất kho']},
  ERP:{name:'ERP',label:'Đơn hàng và giao nhận',icon:'Boxes',color:'sand',caps:[1,3,7,1],
   tools:['Kiểm tra tình trạng đơn','Ghi ngày dự kiến giao','Đối chiếu đơn hàng','Giữ hàng trong kho']},
  Email:{name:'Email',label:'Thư và lịch công việc',icon:'Mail',color:'lilac',caps:[3,3,11,1],
   tools:['Đọc thư và lịch được chia sẻ','Soạn thư nháp','Đồng bộ hộp thư','Gửi thư sau phê duyệt']},
  Zalo:{name:'Zalo OA',label:'Trao đổi với khách hàng',icon:'MessageCircle',color:'blue',caps:[3,7,15,1],
   tools:['Đọc hội thoại được giao','Soạn phản hồi','Đồng bộ khách hàng','Gửi tin đã duyệt']},
  API:{name:'API nội bộ',label:'Dịch vụ doanh nghiệp',icon:'Braces',color:'mint',caps:[0,1,1,3],
   tools:['Đọc danh sách dịch vụ','Cập nhật cấu hình','Đồng bộ danh mục','Gọi tác vụ nội bộ']},
  MCP:{name:'Máy chủ MCP',label:'Công cụ cho Agent',icon:'Plug',color:'sand',caps:[0,1,1,3],
   tools:['Xem danh sách công cụ','Cập nhật cấu hình','Đồng bộ danh sách','Thực thi công cụ']}
 };
 const statuses=['Đang khảo sát','Đang báo giá','Chờ phản hồi','Đã xác nhận'];
 const scenarios={ok:'Bình thường',offline:'Mất kết nối trước khi ghi',conflict:'CRM có thay đổi mới',unknown:'Mất phản hồi sau khi ghi'};
 const tabs=[['systems','Hệ thống','Cable'],['sync','Đồng bộ CRM','ArrowLeftRight'],['log','Nhật ký','History']];
 const orgTabs=[['people','Thành viên','UsersRound'],['policy','Quyền công cụ','ShieldCheck'],['logs','Lịch sử thay đổi','History']];
 const fallback=()=>({paused:{Zalo:true,API:true,MCP:true},limits:{},source:{status:statuses[0],revision:1},copy:{status:statuses[0],revision:1},drafts:{},audit:[],counter:0});
 let store,selected='CRM',tab='systems',orgTab='people',policy='CRM',scope='staff',editor='';
 function state(){
  if(!store)store=load34('connect34',fallback());
  return store;
 }
 const actor=()=>roles[role34()]?.[0]||roles.staff[0];
 const admin=()=>role34()==='admin';
 const save=()=>save34('connect34',state());
 const cursor=(id,role)=>systems[id]?.caps[Object.keys(roles).indexOf(role)]||0;
 const level=(id,role)=>cursor(id,role)&(state().limits[id+'_'+role]??15);
 function can(id,mode,role=role34()){
  const idx=modes.findIndex(m=>m[0]===String(mode).toLowerCase());
  return idx>=0&&!state().paused[id]&&!!(level(id,role)&1<<idx);
 }
 const crm=()=>({id:'CRM-124',name:'THCS Sao Khuê',status:state().copy.status,revision:state().copy.revision});
 const call=(op,label,symbol='',cl='')=>button('connect34:'+op,label,symbol,'cxbtn '+cl);
 const pill=(text,cl='')=>'<span class="cxpill '+cl+'">'+esc(text)+'</span>';
 const logo=id=>'<span aria-hidden="true" class="cxlogo '+systems[id].color+'">'+icon(systems[id].icon)+'</span>';
 const pair=(title,desc)=>'<span class="cxpair"><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></span>';
 const note=(msg,cl='',ic='Info')=>'<div class="cxnote '+cl+'">'+icon(ic)+'<span>'+esc(msg)+'</span></div>';
 const open=(system='CRM',to='systems')=>{
  selected=Object.hasOwn(systems,system)?system:'CRM';
  tab=tabs.some(x=>x[0]===to)?to:'systems';go('connections');
 };
 function repaint(){
  const root=byId('connect34');
  if(!root)return;
  const old=root.contains(document.activeElement)&&document.activeElement.dataset.do;
  const scroll=['.cxtabs','.cxsystems'].map(selector=>[selector,root.querySelector(selector)?.scrollLeft]);
  root.outerHTML=view();
  for(const [selector,x] of scroll){
   const el=byId('connect34').querySelector(selector);
   if(el&&x)el.scrollLeft=x;
  }
  if(old)Array.from(byId('connect34').querySelectorAll('[data-do]')).find(el=>el.dataset.do===old)?.focus({preventScroll:true});
 }
 function log(id,message,outcome,kind='normal',key=''){
  const s=state();
  s.audit.unshift({at:Date.now(),actor:role34(),message,outcome,id,kind,key});
  if(s.audit.length>120)s.audit.length=120;
 }
 function systemList(org=false){
  const id=org?policy:selected;
  return '<nav class="cxsystems" aria-label="Chọn hệ thống">'+Object.entries(systems).map(([key,item])=>
   '<button type="button" aria-pressed="'+(key===id)+'" data-do="connect34:'+(org?'policySystem':'system')+':'+key+'">'+
   logo(key)+pair(item.name,item.label)+'<i class="cxdot '+(state().paused[key]?'inactive':'')+'" role="img" aria-label="'+(state().paused[key]?'Tạm dừng':'Sẵn sàng')+'"></i></button>'
  ).join('')+'</nav>';
 }
 function systemsView(){
  const id=selected,sys=systems[id],paused=state().paused[id];
  const settings=admin()?call('toggle:'+id,paused?'Bật mô phỏng':'Tạm dừng',paused?'Play':'Pause'):'';
  const lines=modes.map(([mode,en,vn,ic],i)=>{
   const allowed=can(id,mode),requires=allowed&&i>0;
   return '<div class="cxmode">'+icon(ic)+pair(vn+' · '+en,sys.tools[i])+pill(paused?'Tạm dừng':!allowed?'Chưa cấp':requires?'Cần xác nhận':'Được phép',requires?'amber':allowed?'green':'')+'</div>';
  }).join('');
  let links='';
  if(id==='CRM')links=call('tab:sync','Đối chiếu CRM','ArrowLeftRight','dark')+call('table','Không gian dữ liệu','Table2');
  if(id==='MISA')links=button('inventory','Tra tồn kho','PackageSearch','cxbtn dark')+button('data-source','Nguồn dữ liệu','Database','cxbtn');
  if(id==='ERP')links=button('projects','Dự án liên quan','Folders','cxbtn');
  if(id==='Email')links=button('inbox','Mở hộp thư','Inbox','cxbtn dark')+button('calendar','Lịch và họp','Calendar','cxbtn');
  if(id==='Zalo')links=button('workflows','Xem quy trình','Workflow','cxbtn');
  if(['API','MCP'].includes(id))links=button('agent-list','Xem Agent','Bot','cxbtn');
  const rights=role34()!=='staff'?call('rights:'+id,'Xem phân quyền','ShieldCheck'):'';
  return '<div class="cxsplit">'+systemList()+'<section class="cxbox"><div class="cxrow">'+logo(id)+pair(sys.name,sys.label)+
   pill(paused?'Tạm dừng':'Sẵn sàng',paused?'':'green')+settings+'</div><div class="cxcap">'+icon('ShieldCheck')+esc(actor())+' · '+esc(roles[role34()][1])+'</div>'+
   lines+'<div class="cxbar">'+(can(id,'read')?links:'')+(id==='Zalo'?button('listen36:settings','Agent báo giá Bình Minh','SlidersHorizontal','cxbtn'):'')+rights+'</div>'+
   (paused?note('Kết nối mô phỏng đang tạm dừng. Quản trị viên có thể bật lại.','amber','Unplug'):
    note(id==='CRM'?'Có thể thử thay đổi giai đoạn bán hàng trên một cơ hội mẫu và xem kết quả trong bảng dữ liệu.':'Danh sách mô tả quyền dự kiến. Mọi thao tác tại đây dùng dữ liệu mẫu.'))+'</section></div>';
 }
 function statusTile(title,data){
  return '<div><small>'+title+'</small><b>'+esc(data.status)+'</b><small>Phiên bản '+data.revision+'</small></div>';
 }
 function compare(a,b,left='Trước khi ghi',right='Sau khi ghi'){
  return '<div class="cxcompare">'+statusTile(left,a)+icon('ArrowRight')+statusTile(right,b)+'</div>';
 }
 function form(d,record){
  const s=state(),pending=d&&['review','failed','conflict','unknown'].includes(d.phase);
  if(!can('CRM','sync'))return note(s.paused.CRM?'CRM đang tạm dừng. Bản đồng bộ vẫn được giữ.':'Vai trò này chưa có quyền đồng bộ CRM.','amber','LockKeyhole');
  if(pending){
   let change=compare(d.from,{status:d.target,revision:d.from.revision+1}),hint='',actions='';
   if(d.phase==='conflict'){
    change=compare(s.source,{status:d.target,revision:s.source.revision+1},'CRM vừa thay đổi','Đề xuất của bạn');
    hint=note('Phiên bản trên CRM đã thay đổi. Ghi đè bị chặn. Chọn dùng dữ liệu mới hoặc đối chiếu lại.','amber','TriangleAlert');
    actions=call('pull','Dùng bản CRM','Download','dark')+(s.source.status===d.target?'':call('rebase','Đối chiếu lại','GitCompare'));
   }else if(d.phase==='unknown'){
    hint=note('Mất phản hồi. Kiểm tra mã thao tác trên CRM trước khi thử ghi lại.','amber','WifiOff');
    actions=call('verify','Kiểm tra kết quả','Search','dark');
   }else if(d.phase==='failed'){
    hint=note('Mất kết nối trước khi ghi. CRM chưa thay đổi. Khi thử lại, hệ thống sẽ kiểm tra phiên bản trước.','amber','WifiOff');
    actions=call('retry','Kết nối và thử lại','RefreshCw','dark')+call('discard','Hủy đề xuất');
   }else{
    hint=note('Hãy xác nhận thay đổi giai đoạn bán hàng. Chỉ cập nhật một cơ hội mẫu trong thẻ này.');
    actions=call('confirm','Xác nhận đồng bộ','Check','dark')+call('discard','Hủy đề xuất');
   }
   return '<div class="cxcase">'+esc(d.key)+' · '+esc(scenarios[d.scenario])+'</div>'+change+hint+'<div class="cxbar">'+actions+'</div>';
  }
  if(s.copy.revision!==s.source.revision)return compare(s.copy,s.source,'RunIn.One','CRM')+note('CRM có thay đổi mới. Hãy cập nhật trước khi tạo đề xuất.','amber')+'<div class="cxbar">'+call('pull','Cập nhật từ CRM','Download','dark')+'</div>';
  const ok=d?.phase==='done'&&d.applied===s.copy.revision;
  return (ok?note(d.key+' · CRM đã xác nhận. Bảng dữ liệu đã được cập nhật.','green','CircleCheck'):'')+
   '<div class="cxform"><label>Giai đoạn mới<select id="cxstage">'+statuses.filter(x=>x!==record.status).map(x=>'<option>'+x+'</option>').join('')+'</select></label>'+
   '<label>Tình huống mô phỏng<select id="cxscenario">'+Object.entries(scenarios).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label></div>'+
   '<div class="cxbar">'+call('review','Xem thay đổi','GitCompare','dark')+call('table','Mở không gian dữ liệu','Table2')+'</div>';
 }
 function syncView(){
  const record=crm(),d=state().drafts[role34()];
  const head=can('CRM','read')?'<div class="cxrow">'+logo('CRM')+pair(record.name,record.id+' · Phiên bản '+record.revision)+pill(record.status,'blue')+'</div>':'';
  return '<div class="cxsplit cxsync"><section class="cxbox">'+head+form(d,record)+'</section><aside class="cxbox"><h2>Hoạt động gần đây</h2>'+auditView('CRM',4)+
   '<div class="cxbar">'+call('tab:log','Xem nhật ký','History')+'</div></aside></div>';
 }
 function auditView(system='',limit=120){
  const rows=state().audit.filter(e=>(!system||e.id===system)&&(page==='organization'?e.kind==='policy'&&(scopeVisible(e.scope)):admin()||e.actor===role34())).slice(0,limit);
  return rows.length?'<div class="cxevents">'+rows.map(e=>'<div><span class="cxclock">'+esc(format28(e.at))+' · '+esc(roles[e.actor]?.[0]||'Hệ thống')+'</span>'+
    pair(e.message,[e.id,e.key,e.outcome].filter(Boolean).join(' · '))+'</div>').join('')+'</div>':
   '<div class="cxempty">'+icon('History')+'<span>Chưa có thay đổi nào trong phạm vi này.</span></div>';
 }

 const scopeVisible=id=>role34()!=='lead'||['lead','staff'].includes(id);
 function peopleView(){
  const list=[['Nguyễn Minh','NM','Kinh doanh','staff'],['Lan','L','Kinh doanh','lead'],['Ban giám đốc','GĐ','Điều hành','ceo'],['Quản trị DEMO','QT','Công nghệ thông tin','admin']];
  return '<section class="cxbox"><h2>'+esc(role34()==='lead'?'Phòng Kinh doanh':'RunIn Demo')+'</h2>'+
   list.filter(([, , ,id])=>scopeVisible(id)).map(([name,initial,dept,id])=>
    '<div class="cxmember"><span class="cxinitial">'+initial+'</span>'+pair(name,dept)+pair(roles[id][0],roles[id][1])+call('inspect:'+id,'Xem quyền','ShieldCheck')+'</div>').join('')+
   note('Các tài khoản minh họa phạm vi làm việc theo vai trò. Cấu hình quyền công cụ nằm trong bản mô phỏng kết nối.')+'</section>';
 }
 function policyView(){
  const id=policy,sys=systems[id],role=scopeVisible(scope)?scope:'staff';
  const edit=admin()&&editor===id+'_'+role;
  const rows=modes.map(([mode,en,vn,ic],i)=>{
   const eligible=!!(cursor(id,role)&1<<i),enabled=!!(level(id,role)&1<<i);
   return '<div class="cxmode">'+icon(ic)+pair(vn+' · '+en,sys.tools[i])+
    (edit&&eligible?'<label class="cxtick"><input id="cxmode'+i+'" type="checkbox" '+(enabled?'checked':'')+'>Cho phép</label>':
     pill(!eligible?'Vượt hạn mức':enabled?'Đã cấp':'Đã tắt',enabled?'green':''))+'</div>';
  }).join('');
  const controls=!admin()?'':edit?call('save','Lưu quyền','Save','dark')+call('abandon','Hủy'):call('edit','Chỉnh quyền','SlidersHorizontal','dark');
  return '<div class="cxsplit">'+systemList(true)+'<section class="cxbox"><div class="cxrow">'+logo(id)+pair(sys.name,'Quyền theo vai trò')+
   (state().paused[id]?pill('Tạm dừng','amber'):'')+'</div><div class="cxroles">'+
   Object.keys(roles).filter(scopeVisible).map(k=>'<button type="button" data-do="connect34:inspect:'+k+'" aria-pressed="'+(role===k)+'">'+roles[k][0]+'</button>').join('')+
   '</div><div class="cxcap">'+icon('UserRound')+esc(roles[role][1])+' · '+esc(roles[role][2])+'</div>'+rows+
   '<div class="cxbar">'+controls+call('linked:'+id,'Mở kết nối','ArrowUpRight')+'</div>'+
   note(admin()?'Quyền tối đa do mẫu doanh nghiệp quy định. Đồng bộ cần quyền đọc và ghi. Thay đổi chỉ áp dụng cho mô phỏng kết nối.':'Chỉ quản trị viên được chỉnh quyền công cụ. Hệ thống nguồn vẫn quyết định phạm vi truy cập thực tế.')+'</section></div>';
 }
 function view(){
  const org=page==='organization',available=org?orgTabs:tabs,active=org?orgTab:tab;
  if(org&&role34()==='staff')return '<section id="connect34">'+note('Tài khoản này không có quyền quản lý tổ chức.','amber','LockKeyhole')+'</section>';
  if(!admin())editor='';
  const title=org?'Quản trị tổ chức':'Kết nối';
  const main=org?(active==='people'?peopleView():active==='policy'?policyView():auditView()):
   active==='systems'?systemsView():active==='sync'?syncView():auditView();
  return '<section id="connect34"><div class="cxtitle"><h1>'+title+'</h1>'+pill('Mô phỏng · '+actor())+'</div>'+
   '<nav class="cxtabs" aria-label="'+title+'">'+available.map(([k,text,ic])=>'<button type="button" aria-pressed="'+(k===active)+'" data-do="connect34:tab:'+k+'">'+icon(ic)+text+'</button>').join('')+'</nav>'+
   (!org&&active==='systems'?'<div class="cxbar cxListening37">'+icon('AudioLines')+'<span><b>Listening</b> · '+listening37.channelSummary()+'</span>'+button('listening/sources','Quản lý kênh','ArrowUpRight','cxbtn')+'</div>':'')+
   main+'</section>';
 }
 function apply(d){
  const s=state();
  if(s.source.key===d.key)return reconcile(d);
  if(d.from.revision!==s.source.revision){
   d.phase='conflict';log('CRM','Chặn ghi đè','Khác phiên bản','error',d.key);return;
  }
  s.source={revision:s.source.revision+1,status:d.target,key:d.key};
  d.written=s.source.revision;
  if(d.scenario==='unknown'){
   d.phase='unknown';log('CRM','Chưa nhận được phản hồi','Chờ kiểm tra','error',d.key);
  }else reconcile(d);
 }
 function reconcile(d){
  const s=state();
  if(s.source.key!==d.key&&d.written!==d.from.revision+1){
   d.phase='conflict';log('CRM','Không khớp mã thao tác','Cần đối chiếu','error',d.key);return;
  }
  s.copy={...s.source};d.phase='done';d.applied=d.written;
  log('CRM',d.from.status+' → '+d.target,'Đã xác nhận bản '+d.written,'ok',d.key);
 }
 function syncAction(op){
  const s=state(),role=role34(),d=s.drafts[role];
  if(!can('CRM','sync'))return notice('Chưa có quyền đồng bộ hoặc kết nối đã tạm dừng.');
  if(op==='pull'&&d?.phase!=='unknown'){
   s.copy={...s.source};delete s.drafts[role];log('CRM','Cập nhật từ CRM','Bản '+s.copy.revision,'ok',d?.key);
  }else if(op==='review'&&(!d||d.phase==='done')&&s.copy.revision===s.source.revision){
   const target=byId('cxstage')?.value,scenario=byId('cxscenario')?.value;
   if(!statuses.includes(target)||target===s.copy.status||!Object.hasOwn(scenarios,scenario))return;
   const key='SYNC-'+String(++s.counter).padStart(3,'0');
   s.drafts[role]={key,phase:'review',from:{...s.copy},target,scenario};
   log('CRM',s.copy.status+' → '+target,'Chờ xác nhận','review',key);
  }else if(!d)return;
  else if(op==='discard'&&['review','failed'].includes(d.phase)){
   delete s.drafts[role];log('CRM','Hủy đề xuất','Chưa ghi dữ liệu','cancel',d.key);
  }else if(op==='confirm'&&d.phase==='review'){
   log('CRM','Xác nhận đồng bộ','Bản '+d.from.revision,'approved',d.key);
   if(d.scenario==='offline'){
    d.phase='failed';log('CRM','Chưa ghi được lên CRM','Mất kết nối','error',d.key);
   }else{
    if(d.scenario==='conflict'&&s.source.revision===d.from.revision){
     s.source={revision:s.source.revision+1,status:statuses.find(t=>t!==s.source.status&&t!==d.target)};
    }
    apply(d);
   }
  }else if(op==='retry'&&d.phase==='failed'){
   log('CRM','Thử lại cùng mã thao tác','Đã kết nối','retry',d.key);apply(d);
  }else if(op==='verify'&&d.phase==='unknown')reconcile(d);
  else if(op==='rebase'&&d.phase==='conflict'){
   s.copy={...s.source};d.from={...s.source};d.phase='review';d.scenario='ok';
   log('CRM','Đối chiếu lại bản '+d.from.revision,'Chờ xác nhận mới','review',d.key);
  }else return;
  save();repaint();
 }
 function action(full){
  const [,op,arg]=full.split(':'),org=page==='organization',valid=Object.hasOwn(systems,arg),s=state();
  if(org&&role34()==='staff')return;
  if(op==='table'&&!org&&can('CRM','read'))return tables34.openCRM();
  if(op==='tab'){
   if(org&&orgTabs.some(x=>x[0]===arg))orgTab=arg;
   if(!org&&tabs.some(x=>x[0]===arg))tab=arg;
   editor='';
  }else if(op==='system'&&valid)selected=arg;
  else if(op==='toggle'&&valid&&admin()&&!org){
   s.paused[arg]=!s.paused[arg];
   log(arg,s.paused[arg]?'Tạm dừng mô phỏng':'Bật mô phỏng','Kết nối mẫu','policy');
   save();
  }else if(op==='rights'&&valid&&role34()!=='staff'){
   policy=arg;scope=role34();editor='';orgTab='policy';return go('organization');
  }else if(op==='linked'&&valid)return open(arg);
  else if(op==='policySystem'&&valid){policy=arg;editor=''}
  else if(op==='inspect'&&Object.hasOwn(roles,arg)&&scopeVisible(arg)){scope=arg;orgTab='policy';editor=''}
  else if(op==='edit'&&org&&admin())editor=policy+'_'+scope;
  else if(op==='abandon')editor='';
  else if(op==='save'&&org&&admin()&&editor===policy+'_'+scope){
   const bits=modes.reduce((n,_,i)=>n+(byId('cxmode'+i)?.checked?1<<i:0),0)&cursor(policy,scope);
   if((bits&4)&&(bits&3)!==3)return notice('Đồng bộ cần cả quyền đọc và ghi. Bỏ chọn Đồng bộ hoặc cấp đủ cả hai quyền.');
   if((bits&2)&&!(bits&1))return notice('Cần quyền đọc trước khi cấp quyền ghi.');
   if((bits&8)&&!(bits&2))return notice('Thực thi cần có quyền ghi.');
   if(bits!==level(policy,scope)){
    s.limits[editor]=bits;
    log(policy,'Đổi quyền · '+roles[scope][0],modes.filter((_,i)=>bits&1<<i).map(x=>x[2]).join(', ')||'Thu hồi mọi quyền','policy');
    s.audit[0].scope=scope;save();
   }
   editor='';
  }else if(!org&&tab==='sync')return syncAction(op);
  repaint();
 }
 return {view,action,open,crm,can};
})();
