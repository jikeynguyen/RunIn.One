// Track subscriptions and acknowledged versions, never copies of source text.
const watch45=(()=>{
 const tabs={compare:'So sánh',impact:'Ảnh hưởng',source:'Nguồn'};
 const filters={area:'Địa bàn',agency:'Cơ quan',topic:'Lĩnh vực',type:'Loại văn bản'};
 const labels={all:'Tất cả',following:'Đang theo dõi',new:'Chưa xem',verify:'Cần xác minh'};
 const initial=()=>({tab:'compare',filter:'all',id:'',query:'',detail:false,values:{}});
 const views=new Map();
 function state(){
  const role=role34();
  if(!views.has(role))views.set(role,initial());
  return views.get(role);
 }
 const key=()=>'watch45-'+role34();
 const prefs=()=>api45.get(key(),{})||{};
 const docs=()=>api45.docs().filter(d=>d.tracking&&['org','dept','public'].includes(d.scope));
 const version=d=>String(d.version);
 const tagged=v=>/^v/i.test(String(v))?String(v):'v'+v;
 const follows=(d,p)=>p[d.id]?.follow??['travel','stem'].includes(d.id);
 const unseen=(d,p)=>p[d.id]?.seen!==version(d);
 const verify=d=>d.tracking.status==='Cần xác minh'||!d.tracking.effective||!d.tracking.status;
 const status=d=>verify(d)?'Cần xác minh':d.tracking.status;
 const type=d=>d.tracking.type||d.tracking.category||(d.scope==='public'?'Tài liệu tham khảo':'Văn bản nội bộ');
 const value=(d,k)=>k==='type'?type(d):d.tracking[k];
 const taskKey=(d,check)=>['watch45',d.id,encodeURIComponent(version(d)),check?'verify':'review'].join('-');
 const path=(d,op)=>'watch45:'+op+':'+encodeURIComponent(d.id);
 const cmd=(d,op,label,symbol,style='')=>button(path(d,op),label,symbol,style);
 const targets={
  travel:['Nhân viên đi công tác và người duyệt chi','Rà soát định mức công tác phí theo vị trí','Đối chiếu định mức với vị trí, thời gian và địa điểm công tác trước khi lập đề nghị.'],
  stem:['Cán bộ phụ trách giáo dục và người lập dự toán','Rà soát dự toán STEM An Hòa','Đối chiếu danh mục thiết bị, số phòng và các khoản dự toán với hồ sơ gốc đã được xác minh.'],
  sales:['Nhân viên kinh doanh và người duyệt báo giá','Rà soát các báo giá đang soạn','Kiểm tra điều kiện bán hàng mới và các hồ sơ đang chờ duyệt trước khi gửi cho khách hàng.']
 };
 const suggestion=d=>targets[d.id]||[d.tracking.topic,'Rà soát '+d.title,'Đối chiếu các nội dung thay đổi với công việc liên quan.'];
 const match=(d,p,f)=>f==='new'?unseen(d,p):f==='following'?follows(d,p):f==='verify'?verify(d):true;
 function pending(){
  const p=prefs();
  return docs().filter(d=>follows(d,p)&&unseen(d,p)).map(d=>({
   id:'watch-'+d.id+'-'+version(d),title:d.title,detail:[tagged(d.version),status(d),d.tracking.area].join(' · '),action:path(d,'open')
  }));
 }
 function controls(all,p,s){
  const choices=Object.entries(labels).map(([k,label])=>'<button type="button" data-do="watch45:filter:'+k+'" aria-pressed="'+(s.filter===k)+'">'+label+
   '<span>'+all.filter(d=>match(d,p,k)).length+'</span></button>').join('');
  const selects=Object.entries(filters).map(([k,label])=>{
   const vals=[...new Set(all.map(d=>value(d,k)).filter(Boolean))];
   if(!vals.includes(s.values[k]))delete s.values[k];
   return '<select data-w45="'+k+'" aria-label="'+label+'"><option value="">'+label+'</option>'+
    vals.map(v=>'<option value="'+esc(v)+'"'+(s.values[k]===v?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
  }).join('');
  return '<div class="waFilters"><div class="waKinds" role="group" aria-label="Lọc cập nhật">'+choices+'</div>'+
   '<label class="waSearch">'+icon('Search')+'<input type="search" id="waSearch45" maxlength="150" value="'+esc(s.query)+'" placeholder="Tìm tên, số hiệu, nội dung…" aria-label="Tìm văn bản"></label></div>'+
   '<div class="waSources">'+selects+button('watch45:clear','Xóa lọc','RotateCcw','waClear')+'</div>';
 }
 function badge(d){
  const tone=verify(d)?'warn':d.tracking.status==='Sắp hiệu lực'?'soon':'ok';
  return '<span class="waBadge '+tone+'">'+esc(status(d))+'</span>';
 }
 function row(d,p,selected){
  const t=d.tracking;
  return '<button type="button" class="waItem" data-do="'+path(d,'open')+'"'+(selected?' aria-current="true"':'')+'>'+
   '<span class="waTop">'+(unseen(d,p)?'<span class="waDot" aria-label="Chưa xem"></span>':'')+badge(d)+
   '<small>'+esc(t.date||'Chưa rõ ngày')+'</small></span><b>'+esc(d.title)+'</b><span class="waLine">'+esc(t.area)+' · '+esc(t.topic)+'</span>'+
   '<span class="waLine">'+icon(d.scope==='public'?'Landmark':'Building2')+esc(t.agency)+(follows(d,p)?'<span class="waBell" title="Đang theo dõi" aria-label="Đang theo dõi">'+icon('BellRing')+'</span>':'')+'</span></button>';
 }
 // Jump to a section only when the source supplies a position or matches the text.
 function locationOf(d,c){
  const sections=d.sections||[];
  if(Number.isInteger(c.index)&&sections[c.index])return c.index;
  const norm=compact(c.label||''),after=compact(c.after||'');
  const hit=sections.findIndex(s=>(norm&&compact(s.heading||'')===norm)||(after.length>8&&compact(s.text||'').includes(after)));
  if(hit>=0)return hit;
  const heading=d.sample&&({stem:{'Phạm vi khảo sát':'Mục 1 · Hồ sơ khảo sát','Danh mục thiết bị':'Mục 2 · Kiểm tra dự toán'},sales:{'Kiểm tra tồn kho':'Mục 1 · Báo giá'}})[d.id]?.[c.label];
  return heading?sections.findIndex(s=>s.heading===heading):-1;
 }
 function compare(d){
  const t=d.tracking,prior=t.priorVersion?tagged(t.priorVersion):'Chưa có bản trước';
  if(!t.changes?.length)return '<p class="waInfo">Chưa đủ dữ liệu để đối chiếu. Hãy kiểm tra tài liệu nguồn.</p>';
  return '<div class="waVersions">'+icon('GitCompareArrows')+esc(prior)+icon('ArrowRight')+'<b>'+esc(tagged(d.version))+'</b><small>'+t.changes.length+' thay đổi</small></div>'+
   t.changes.map((c,i)=>{
    const j=locationOf(d,c);
    return '<section class="waChange"><div class="waTop"><h3>'+esc(c.label)+'</h3>'+
     (j>=0?button(path(d,'section')+':'+i,'Xem đoạn gốc','ArrowUpRight','waJump'):'')+
     '</div><div class="waPair"><div><small>Trước đây · '+esc(prior)+'</small><p>'+esc(c.before||'Chưa có nội dung đối chiếu')+'</p></div>'+
     '<div><small>Bản mới · '+esc(tagged(d.version))+'</small><p>'+esc(c.after||'Chưa rõ nội dung mới')+'</p></div></div></section>';
   }).join('');
 }
 function impact(d){
  const [people,,next]=suggestion(d);
  return '<section class="waEffect"><h3>'+icon('UsersRound')+'Ai cần lưu ý?</h3><p>'+esc(people)+'</p>'+
   '<h3>'+icon('ClipboardList')+'Tác động dự kiến</h3><ul>'+d.tracking.impact.map(text=>'<li>'+esc(text)+'</li>').join('')+'</ul>'+
   '<h3>'+icon('ListChecks')+'Việc đề xuất</h3><p>'+esc(next)+'</p></section>';
 }
 function source(d){
  const t=d.tracking;
  const pairs=[['Phân loại',type(d)],['Phạm vi',d.scope==='public'?'Công khai · Mẫu tham khảo':d.scope==='dept'?'Phòng ban · '+t.area:'Nội bộ · DEMO'],['Cơ quan, đơn vị',t.agency],['Địa bàn',t.area],['Lĩnh vực',t.topic],
   ['Số hiệu',t.number||'Chưa có số hiệu trong mẫu'],['Ngày ban hành',t.date],['Ngày áp dụng',t.effective],['Trạng thái',status(d)],
   ['Phiên bản',tagged(d.version)],['Quan hệ với bản trước',t.relation||(t.priorVersion?'So sánh với '+tagged(t.priorVersion)+'. Chưa xác nhận quan hệ thay thế.':'Chưa có dữ liệu')]];
  return '<dl>'+pairs.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v||'Chưa xác minh')+'</dd></div>').join('')+'</dl>'+
   '<div class="waRefs"><h3>Đọc theo mục</h3>'+(d.sections||[]).map((sec,i)=>button(path(d,'read')+':'+i,sec.heading||'Mục '+(i+1),'BookOpenText','waJump')).join('')+'</div>';
 }
 function taskButton(d,check){
  const existing=api45.hasTask(taskKey(d,check));
  const label=check?(existing?'Mở việc xác minh':'Tạo việc xác minh'):(existing?'Mở việc rà soát':'Tạo việc rà soát');
  return cmd(d,check?'verify':'task',label,existing?'ArrowUpRight':'ListPlus',check||!verify(d)?'waPrimary':'');
 }
 function detail(d,p,s){
  const t=d.tracking,tracking=follows(d,p),fresh=unseen(d,p);
  const warning=verify(d)?'<div class="waAlert">'+icon('TriangleAlert')+'<div><b>Chưa xác minh nguồn hoặc hiệu lực</b><p>Đề nghị chuyên viên đối chiếu bản gốc trước khi áp dụng. Tài liệu mẫu không có giá trị pháp lý.</p></div></div>':'';
  const nav=Object.entries(tabs).map(([k,label])=>'<button type="button" aria-pressed="'+(s.tab===k)+'" data-do="watch45:tab:'+k+'">'+label+'</button>').join('');
  return '<article class="waDetail" aria-label="Chi tiết cập nhật">'+button('watch45:back','Danh sách','ArrowLeft','waBack')+
   '<div class="waHead"><div><span class="waLine">'+badge(d)+esc(type(d))+'</span><h2 tabindex="-1">'+esc(d.title)+'</h2></div>'+
   cmd(d,'follow',tracking?'Bỏ theo dõi':'Theo dõi',tracking?'BellRing':'Bell',tracking?'waOn':'')+'</div>'+
   '<div class="waMeta"><span>'+icon('CalendarDays')+'Ban hành '+esc(t.date||'chưa rõ')+'</span><span>'+icon('CalendarCheck')+'Áp dụng '+esc(t.effective||'chưa xác minh')+'</span>'+
   cmd(d,'read','Mở văn bản','ArrowUpRight','waJump')+'</div>'+warning+
   '<div class="waTabs" role="group" aria-label="Nội dung cập nhật">'+nav+'</div>'+
   ({compare,impact,source})[s.tab](d)+
   '<div class="waActions">'+(verify(d)?taskButton(d,true):'')+taskButton(d,false)+
   (d.scope!=='public'&&!verify(d)?cmd(d,'learn','Tạo bài học','GraduationCap'):'')+
   (d.id==='travel'&&!verify(d)?cmd(d,'advance','Lập nháp tạm ứng','Wallet'):'')+
   cmd(d,'seen',fresh?'Đánh dấu đã xem':'Đánh dấu chưa xem',fresh?'CheckCheck':'RotateCcw','waJump')+'</div></article>';
 }
 function body(all,p,s){
  const q=compact(s.query);
  const list=all.filter(d=>{
   const t=d.tracking;
   if(!match(d,p,s.filter)||!Object.entries(s.values).every(([k,v])=>!v||value(d,k)===v))return false;
   return !q||compact([d.title,t.number,t.agency,t.area,t.topic,...t.changes.flatMap(c=>[c.label,c.before,c.after]),...t.impact].join(' ')).includes(q);
  });
  const selected=list.find(d=>d.id===s.id)||list[0];s.id=selected?.id||'';
  if(!selected){s.detail=false;return '<div class="waEmpty">'+icon('SearchX')+'Không có văn bản phù hợp.'+button('watch45:clear','Xem tất cả','RotateCcw')+'</div>'}
  return '<div class="waSplit'+(s.detail?' waSelected':'')+'"><div class="waList" aria-label="Danh sách văn bản">'+list.map(d=>row(d,p,d.id===s.id)).join('')+'</div>'+detail(selected,p,s)+'</div>';
 }
 function view(){
  const all=docs(),p=prefs(),s=state();
  return '<section id="watch45"><header><h1>Theo dõi văn bản</h1><small>'+icon('Info')+'Dữ liệu mẫu · Chưa đồng bộ nguồn bên ngoài</small></header>'+
   controls(all,p,s)+'<div id="waBody45">'+body(all,p,s)+'</div></section>';
 }
 function paint(focus=''){
  const root=byId('watch45');if(!root||page!=='watch')return;
  root.outerHTML=view();
  if(focus)byId('watch45').querySelector(focus)?.focus({preventScroll:true});
 }
 function create(d,check){
  const [,title,description]=suggestion(d),t=d.tracking;
  const brief=(check?'Đề nghị chuyên viên xác minh cơ quan ban hành, văn bản gốc, phạm vi và ngày áp dụng trước khi sử dụng.':
   (verify(d)?'Chỉ rà soát sơ bộ. Chờ xác minh nguồn trước khi áp dụng. ':'')+description)+
   '\n'+d.title+' · '+tagged(d.version)+' · '+status(d)+'\n'+t.changes.map(c=>c.label+' · '+c.after).join('\n');
  return api45.createTask({key:taskKey(d,check),title:check?'Xác minh nguồn · '+d.title:title,brief,docId:d.id});
 }
 function action(command){
  const [,op,arg='',i]=command.split(':'),s=state();
  if(op==='clear'){Object.assign(s,initial());return paint('#waSearch45')}
  if(op==='back'){s.detail=false;return paint('.waItem[aria-current]')}
  if(op==='filter'&&Object.hasOwn(labels,arg)){s.filter=arg;s.detail=false;return paint('.waKinds [aria-pressed=true]')}
  if(op==='tab'&&Object.hasOwn(tabs,arg)){s.tab=arg;return paint('.waTabs [aria-pressed=true]')}
  const d=docs().find(doc=>encodeURIComponent(doc.id)===arg);
  if(!d||!api45.doc(d.id)){paint();return notice('Không còn quyền xem văn bản này.')}
  if(op==='open'){
   if(page!=='watch')Object.assign(s,initial());
   s.id=d.id;s.detail=true;s.tab='compare';
   if(page!=='watch')return go('watch');
   return paint('.waDetail h2');
  }
  if(page!=='watch'||d.id!==s.id)return;
  if(op==='read'||op==='section'){
   const index=op==='read'?Number(i||0):locationOf(d,d.tracking.changes[Number(i)]||{});
   if(Number.isInteger(index)&&index>=0&&d.sections?.[index])return api45.open(d.id,index);
   return notice('Chưa tìm được mục gốc trong phiên bản này.');
  }
  if(op==='task'||op==='verify'&&verify(d))return create(d,op==='verify');
  if(op==='learn'&&d.scope!=='public'&&!verify(d))return learn45.start(d.id);
  if(op==='advance'&&d.id==='travel'&&!verify(d)){
   if(!services34.fromChat('Đề nghị tạm ứng công tác theo '+d.title+' · '+tagged(d.version)+'.'))services34.open('advance');
   return;
  }
  if(op!=='seen'&&op!=='follow')return;
  const p=prefs(),next={...p[d.id]};
  if(op==='follow')next.follow=!follows(d,p);
  else next.seen=unseen(d,p)?version(d):'';
  if(api45.put(key(),{...p,[d.id]:next})===false)return notice('Chưa lưu được thay đổi trên thẻ này.');
  if(!match(d,{...p,[d.id]:next},s.filter))s.detail=false;
  paint();menuView();
  notice(op==='follow'?(next.follow?'Đã bật theo dõi văn bản.':'Đã bỏ theo dõi văn bản.'):(next.seen?'Đã đánh dấu phiên bản này là đã xem.':'Đã đánh dấu chưa xem.'));
 }
 document.addEventListener('input',e=>{
  if(page!=='watch'||e.target.id!=='waSearch45')return;
  const s=state();s.query=e.target.value;s.detail=false;
  byId('waBody45').innerHTML=body(docs(),prefs(),s);
 });
 document.addEventListener('change',e=>{
  const k=e.target.dataset?.w45;
  if(page!=='watch'||!Object.hasOwn(filters,k))return;
  const s=state();s.values[k]=e.target.value;s.detail=false;
  paint('[data-w45="'+k+'"]');
 });
 return {view,action,pending};
})();
