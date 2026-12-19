// Reusable instructions and employee knowledge. A proposal contains a single
// reviewed template, never an Agent configuration, project document or note.
const library34=(()=>{
 const types={
  flow:['Quy trình','Workflow','Tạo bản nháp'],
  schedule:['Lịch tự động','CalendarClock','Thiết lập lịch'],
  agent:['Agent','Bot','Dùng trong chat'],
  skill:['Kỹ năng','Wrench','Dùng trong chat'],
  template:['Biểu mẫu','FileText','Điền trong chat'],
  table:['Bảng dữ liệu','Table','Tạo bảng'],
  prompt:['Câu lệnh','MessageSquareText','Dùng trong chat'],
  dashboard:['Bảng tổng quan','ChartNoAxesCombined','Mở giám sát'],
  doc:['Tài liệu','Files','Mở tài liệu'],note:['Ghi chú','NotebookPen','Chỉnh sửa'],result:['Kết quả đã lưu','BookmarkCheck','Mở công việc']
 };
 const scopeName={mine:'Cá nhân',dept:'Phòng ban',org:'Doanh nghiệp',shared:'Dùng chung'};
 const scopeIcon={mine:'UserRound',dept:'UsersRound',org:'Building'};
 const starter=[
  ['quote','flow','dept','Lập báo giá và trình duyệt','Kiểm tra tồn kho, tính thành tiền, soạn báo giá và trình trưởng phòng phê duyệt.',['stock','finance','sales']],
  ['morning','schedule','mine','Tổng hợp đầu ngày','Mỗi sáng lúc 08:00, tổng hợp công việc cần xử lý, lịch họp và thư chưa đọc.',['personal']],
  ['sales','agent','dept','Trợ lý kinh doanh','Lập báo giá [số lượng] [mã hàng] cho [khách hàng], kèm điều kiện giao hàng và thời hạn hiệu lực.',['sales']],
  ['stem','table','dept','Cơ hội kinh doanh STEM','Tạo bảng theo dõi cơ hội kinh doanh STEM tại Quảng Ninh theo trường, người phụ trách, trạng thái và bước tiếp theo.',[]],
  ['check','skill','org','Tra tồn kho','Kiểm tra tồn kho [mã hàng] tại [kho]. Đối chiếu số lượng có thể giao với [số lượng] theo yêu cầu.',['stock']],
  ['letter','template','org','Thư xác nhận cấu hình','Soạn thư nháp cho [khách hàng] xác nhận cấu hình [sản phẩm], số lượng [số lượng] và thời gian giao dự kiến [ngày]. Chờ duyệt trước khi gửi.',['docs']],
  ['survey','prompt','dept','Chuẩn bị khảo sát phòng STEM','Lập phiếu khảo sát phòng STEM tại [trường]. Ghi nhận thiết bị đang dùng, mặt bằng, nguồn điện và mạng.',['stem']],
  ['cost','dashboard','org','Chi phí và hoạt động AI','Xem lượt chạy, lượng token và nhu cầu phê duyệt theo phạm vi được phép.',[]],
  ['follow','schedule','dept','Theo dõi báo giá sau 3 ngày','Sau 3 ngày kể từ khi phát hành báo giá, nếu chưa có phản hồi, soạn lời nhắc để nhân viên kiểm tra.',['sales','docs']],
  ['agenda','prompt','mine','Lịch họp của tôi','Hôm nay tôi có lịch họp nào?',['meeting']]
 ].map(([id,kind,scope,title,text,ids])=>({id,kind,scope,title,text,ids,v:1}));
 const pages={library:'Thư viện',skills:'Kỹ năng',knowledge:'Kho tri thức'};
 const titles={staff:'Nhân viên',lead:'Trưởng phòng',ceo:'Ban lãnh đạo',admin:'Quản trị viên'};
 const canReview=scope=>role34()==='ceo'||(scope==='dept'?role34()==='lead':role34()==='admin');
 const key=()=>'library34-'+role34();
 const sharedKey='library34-shared';
 const read=k=>{const list=load34(k,[]);return Array.isArray(list)?list:[]};
 const privateRows=()=>read(key());
 const proposals=()=>read(sharedKey);
 const items={};
 const fresh=()=>({filter:'all',type:'',term:'',selected:'',detail:false});
 const state=()=>items[role34()+page]??=fresh();
 const cmd=(op,label,symbol='',cl='')=>button('library34:'+op,label,symbol,cl);
 const html=(op,content,cl='',title='')=>act('library34:'+op,content,cl,title);
 const owned=item=>Array.isArray(item?.editions);
 const version=item=>owned(item)?item.editions.length:item.v||1;
 const current=row=>({...row,...row.editions.at(-1),scope:'mine'});
 const agentNames=ids=>ids.map(id=>agent(id)?.name).filter(Boolean).join(', ');
 const typeName=item=>types[item.kind][0];
 const uid=()=>crypto.randomUUID();
 const date=ms=>new Date(ms).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 function previewData(){
  const pane=document.createElement('template');
  pane.innerHTML=documents();
  const refs=[...pane.content.querySelectorAll('details.salesBody')].map((el,index)=>({
   id:'doc'+index,kind:'doc',title:el.querySelector('summary').textContent,text:el.querySelector('p').textContent,
   scope:'shared',index,ids:[]
  }));
  const results=runs.filter(r=>r.saved&&r.state==='finished'&&!r.plan.blocked).map(r=>({
   id:'saved'+r.id,run:r.id,kind:'result',title:r.plan.title,text:r.plan.lines.join('\n'),scope:'mine',ids:r.refs,at:r.ended||r.created
  }));
  return [...refs,...results];
 }
 const prompts={
  sales:['Soạn báo giá [số lượng] [sản phẩm] cho [khách hàng].','Tra đơn giá [mã hàng].','Tóm tắt yêu cầu của [khách hàng].'],
  stock:['Tra tồn kho [mã hàng].','Kho có đủ [số lượng] [sản phẩm] không?','Kiểm tra hàng [mã hàng] đang về.'],
  finance:['Tính tổng tiền [số lượng] [sản phẩm].','Tính chi phí lắp đặt [số lượng] [sản phẩm].','Tính thuế VAT [thuế suất] cho hóa đơn [số tiền].'],
  meeting:['Hôm nay tôi có lịch họp nào?','Chuẩn bị họp [dự án].','Tóm tắt biên bản họp [dự án].'],
  docs:['Tóm tắt tài liệu [dự án].','Soạn thư nháp cho [khách hàng].','Soạn phụ lục cho [hồ sơ].'],
  project:['Báo cáo tiến độ dự án [tên dự án].','Các mốc quan trọng của [dự án] hôm nay là gì?','Tổng hợp vướng mắc của [dự án].'],
  stem:['Lập phiếu khảo sát phòng STEM.','Kiểm kê thiết bị STEM tại [trường].','Rà soát nhu cầu thiết bị STEM tại [trường].'],
  review:['Kiểm tra hồ sơ [mã hồ sơ] trước khi trình.','Rà soát điều khoản của [hồ sơ].','Hồ sơ của tôi đang chờ ai duyệt?'],
  personal:['Tóm tắt hôm nay.','Việc nào cần ưu tiên hôm nay?','Tôi còn bao nhiêu tin nhắn chưa đọc?']
 };
 function skills(){
  return agents26.flatMap(a=>{
   const cfg=studioStore31.get(a.id)?.versions.at(-1)?.spec||defaultSpec31(a);
   return a.skills.map((title,i)=>({
    id:'sk-'+a.id+'-'+i,kind:'skill',title,text:prompts[a.base||a.id]?.[i]||title,ids:[a.id],
    scope:a.base?'mine':a.scope==='Công ty'?'org':'dept',a,cfg,
    status:!cfg.available||!cfg.tools.includes(title)?'off':cfg.review.includes(title)?'review':'on'
   }));
  });
 }
 const statusLabel={on:'Đang bật',off:'Đã tắt',review:'Hỏi trước'};
 function rows(){
  if(page==='skills')return skills();
  const own=privateRows().filter(i=>(i.kind==='note')===(page==='knowledge')).map(current);
  if(page==='knowledge')return [...own,...previewData()];
  const shared=proposals().filter(i=>i.approved||i.author===role34()||canReview(i.scope));
  return [...own,...shared,...starter];
 }
 const mark=i=>i.a?face29(i.a):'<span class="lb-mark lb-'+i.kind+'">'+icon(types[i.kind][1])+'</span>';
 function tabs(){
  if(page==='skills')return [['all','Tất cả'],['on','Đang bật'],['review','Hỏi trước'],['off','Đã tắt']];
  if(page==='knowledge')return [['all','Tất cả'],['doc','Tài liệu dự án'],['result','Kết quả đã lưu'],['note','Ghi chú riêng']];
  const nav=[['all','Tất cả'],['mine','Cá nhân'],['dept','Phòng ban'],['org','Doanh nghiệp']];
  const n=proposals().filter(i=>!i.approved&&(i.author===role34()||canReview(i.scope))).length;
  if(n)nav.push(['pending','Chờ duyệt · '+n]);
  return [...nav,['market','Marketplace']];
 }
 function filtered(){
  const s=state(),q=compact(s.term);
  return rows().filter(i=>{
   if(s.filter==='pending'){if(!i.author||i.approved)return false}
   else if(s.filter!=='all'&&s.filter!==(page==='library'?i.scope:page==='skills'?i.status:i.kind))return false;
   if(s.type&&s.type!==(page==='skills'?i.a.id:i.kind))return false;
   return !q||compact([i.title,i.text,typeName(i),agentNames(i.ids)].join(' ')).includes(q);
  });
 }
 function info(item){
  if(item.a)return statusLabel[item.status];
  if(item.author&&!item.approved)return 'Chờ duyệt';
  if(item.at)return date(item.at);
  return item.scope==='shared'?'Dự án':scopeName[item.scope];
 }
 function list(result,i){
  return '<div class="lb-count">'+result.length+(page==='skills'?' kỹ năng':page==='library'?' mẫu':' mục')+'</div>'+
   result.map(item=>'<button type="button" class="lb-row" data-do="library34:select:'+esc(item.id)+'"'+(item===i?' aria-current="true"':'')+'>'+
    mark(item)+'<span><b>'+esc(item.title)+'</b><small>'+esc(page==='skills'?item.a.name:typeName(item))+'</small></span>'+
    '<small class="lb-tag '+(item.status||'')+'">'+esc(info(item))+'</small>'+icon('ChevronRight')+'</button>').join('');
 }
 function operation(i){
  const op=page==='library'&&i.kind==='agent'?'Mở chat':types[i.kind][2];
  let main=i.kind==='note'?cmd('edit','Sửa ghi chú','Pencil','lb-primary'):cmd('use',op,'ArrowUpRight','lb-primary');
  if(i.a){
   main=i.status==='off'?'':main;
   return main+cmd('tools','Thiết lập công cụ','SlidersHorizontal')+cmd('saveSkill','Lưu câu lệnh','BookmarkPlus');
  }
  if(page==='knowledge')return main;
  if(i.author&&!i.approved){
   if(i.author===role34())return cmd('withdraw','Rút đề xuất','Undo');
   return canReview(i.scope)?cmd('approve','Duyệt mẫu','Check','lb-primary')+cmd('reject','Từ chối','X'):'';
  }
  const edit=owned(i)?cmd('edit','Chỉnh sửa','Pencil'):'';
  const share=i.author?(i.author===role34()||canReview(i.scope)?cmd('withdraw','Ngừng chia sẻ','Lock'):''):cmd('share','Chia sẻ','Share');
  return main+edit+cmd('copy','Tạo bản sao','Copy')+share;
 }
 function versions(i){
  if(!owned(i)||i.editions.length<2)return '';
  return '<details class="lb-history"><summary>'+icon('History')+'Phiên bản trước · '+(version(i)-1)+'</summary>'+
   i.editions.slice(0,-1).map((e,n)=>'<details><summary>v'+(n+1)+' · '+esc(date(e.at))+'</summary><b>'+esc(e.title)+'</b><p>'+esc(e.text)+'</p>'+cmd('restore:'+n,'Khôi phục thành bản mới','RotateCcw')+'</details>').reverse().join('')+'</details>';
 }
 function detail(i){
  const access=i.a?i.a.limit:i.kind==='note'?'Ghi chú riêng trong thẻ này. Nội dung không được tự động đưa vào chat.':i.author?'Bản chia sẻ mô phỏng · '+titles[i.author]+' · '+scopeName[i.scope]:
   i.kind==='table'||i.kind==='flow'||i.kind==='schedule'?'Bạn xem và điều chỉnh bản nháp trước khi sử dụng.':i.kind==='doc'?'Tham chiếu từ Tài liệu của tôi.':i.kind==='result'?'Kết quả đã lưu trong thẻ này.':
   i.kind==='dashboard'?'Dữ liệu hiển thị theo quyền hiện tại.':'Câu lệnh sẽ được điền vào ô chat để bạn kiểm tra trước khi gửi.';
  const ids=i.ids.filter(id=>agent(id));
  const chips=ids.length?'<div class="lb-chips">'+ids.map(id=>html('agent:'+id,face29(agent(id))+esc(nameFor(id))+icon('ArrowUpRight'),'','Mở cấu hình Agent '+nameFor(id))).join('')+'</div>':'';
  const optional=i.a?'<div class="lb-note">'+icon('Database')+'<span>'+esc(i.cfg.sources.join(' · ')||'Chưa cấp nguồn dữ liệu')+'</span></div>':'';
  const versionText=page==='library'||owned(i)?' · v'+version(i):'';
  const header='<div class="lb-context">'+icon(scopeIcon[i.scope]||'Folder')+esc(scopeName[i.scope])+esc(versionText)+(i.a?' · '+statusLabel[i.status]:'')+'</div>';
  return '<article class="lb-preview">'+cmd('back','Danh sách','ArrowLeft','lb-back')+header+'<h2 tabindex="-1">'+esc(i.title)+'</h2>'+
   chips+'<p class="lb-body">'+esc(i.text)+'</p>'+optional+'<div class="lb-note">'+icon('ShieldCheck')+'<span>'+esc(access)+'</span></div>'+
   '<div class="lb-actions">'+operation(i)+'</div>'+versions(i)+'</article>';
 }
 function nameFor(id){return agent(id)?.name||'Agent'}
 function content(){
  const s=state(),result=filtered(),i=result.find(x=>x.id===s.selected)||result[0];
  if(!i)return '<div class="lb-empty">'+icon('SearchX')+(s.term||s.type?'Không có kết quả phù hợp.':'Chưa có mục nào trong nhóm này.')+cmd('clear','Xem tất cả')+'</div>';
  s.selected=i.id;
  return '<div class="lb-split" data-detail="'+s.detail+'"><section class="lb-index" aria-label="Danh sách">'+list(result,i)+'</section>'+detail(i)+'</div>';
 }
 function view(){
  const s=state(),nav=tabs(),market=s.filter==='market';
  if(!nav.some(([id])=>id===s.filter))Object.assign(s,fresh());
  const isSkills=page==='skills',isLibrary=page==='library';
  const choices=isSkills?agents26.map(a=>[a.id,a.name]):Object.keys(types).slice(0,8).map(id=>[id,types[id][0]]);
  const add=isSkills?button('agent-list','Quản lý Agent','Bot'):cmd('new',isLibrary?'Tạo mẫu':'Thêm ghi chú','Plus','lb-primary');
  const heading='<div class="lb-head"><h1>'+pages[page]+'</h1>'+add+'</div>';
  const tabsHTML='<div class="lb-tabs" role="group" aria-label="Lọc danh sách">'+nav.map(([id,label])=>'<button type="button" aria-pressed="'+(id===s.filter)+'" data-do="library34:filter:'+id+'">'+(id==='market'?icon('Store'):'')+esc(label)+'</button>').join('')+'</div>';
  const toolbar='<div class="lb-tools"><label>'+icon('Search')+'<input type="search" maxlength="125" value="'+esc(s.term)+'" id="lbFind34" placeholder="Tìm trong '+pages[page].toLowerCase()+'…" aria-label="Tìm kiếm"></label>'+
   (page==='knowledge'||s.filter==='pending'?'':'<select aria-label="'+(isSkills?'Lọc Agent':'Lọc loại mẫu')+'" id="lbType34"><option value="">'+(isSkills?'Tất cả Agent':'Tất cả loại mẫu')+'</option>'+
    choices.map(([key,label])=>'<option value="'+esc(key)+'"'+(key===s.type?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select>')+'</div>';
  const future='<div class="lb-empty">'+icon('Store')+'<h2>RunIn Marketplace</h2><p>Dự kiến mở ở giai đoạn sau. Hiện bạn có thể dùng các mẫu nội bộ đã được duyệt.</p>'+cmd('filter:org','Xem mẫu doanh nghiệp','Building')+'</div>';
  return '<section id="lib34">'+heading+tabsHTML+(market?future:toolbar+'<div id="lbContent34">'+content()+'</div>')+'<dialog aria-labelledby="lbTitle34" id="lbDlg34"></dialog></section>';
 }
 function draw(op=''){
  const root=byId('lib34');if(!root)return;
  const pos=root.querySelector('.lb-index')?.scrollTop||0;
  if(op==='all'){root.outerHTML=view();return}
  byId('lbContent34').innerHTML=content();
  const list=byId('lib34').querySelector('.lb-index');
  if(list&&op!=='search')list.scrollTop=pos;
  if(op==='select'){
   const header=byId('lib34').querySelector('.lb-preview h2');
   if(list?.offsetWidth)list.querySelector('[aria-current]')?.focus({preventScroll:true});
   else header?.focus();
  }
  if(op==='back')list?.querySelector('[aria-current]')?.focus();
 }
 document.addEventListener('input',e=>{
  if(e.target.id!=='lbFind34')return;
  const s=state();s.term=e.target.value;s.selected='';s.detail=false;draw('search');
 });
 document.addEventListener('change',e=>{
  if(e.target.name==='lbAgent34'){
   const pick=e.target.closest('.lb-choose');
   const ids=Array.from(pick.querySelectorAll('input:checked'),el=>el.value);
   pick.querySelector('summary').textContent='Agent gợi ý · '+(agentNames(ids)||'Tự chọn');
   return;
  }
  if(e.target.id==='lbKind34'){
   const pick=byId('lbDlg34').querySelector('.lb-choose');
   if(pick)pick.hidden=e.target.value==='table';
   return;
  }
  if(e.target.id!=='lbType34')return;
  const s=state();s.type=e.target.value;s.selected='';s.detail=false;draw('search');
 });
 function use(i){
  if(i.author&&!i.approved)return;
  if(i.a&&i.status==='off')return notice('Kỹ năng đang tắt.');
  if(i.kind==='doc'){
   go('docs');
   const ref=document.querySelectorAll('#deskContent details.salesBody')[i.index];
   if(ref){ref.open=true;ref.scrollIntoView({block:'center'})}
  }else if(i.kind==='result')go('run/'+i.run);
  else if(i.kind==='table')tables34.fromChat(i.text);
  else if(i.kind==='flow'||i.kind==='schedule')flow34.fromChat(i.text,i.ids);
  else if(i.kind==='dashboard')go('monitor');
  else if(i.kind!=='note'){
   if(!i.ids.every(id=>agent(id)&&canAssign31(id)))return;
   ask34(i.text,i.ids);
   const field=byId('wsAsk'),hit=i.text.match(/\[[^\]]+\]/);
   if(field&&hit){field.focus();field.setSelectionRange(hit.index,hit.index+hit[0].length)}
  }
 }
 let editing=null;
 function dialog(title,body,confirm){
  const d=byId('lbDlg34');
  d.innerHTML='<div class="lb-head"><h2 id="lbTitle34">'+esc(title)+'</h2>'+html('close',icon('X'),'','Đóng')+'</div>'+
   body+'<p id="lbError34" role="alert"></p><div class="lb-actions">'+cmd('close','Hủy')+cmd('confirm',confirm,'Check','lb-primary')+'</div>';
  d.showModal();
  d.querySelector('input,textarea')?.focus();
 }
 function error(text){byId('lbError34').textContent=text}
 function editor(mode,item={}){
  const adding=mode==='new'||mode==='from';
  const note=page==='knowledge';
  const kind=note?'note':mode==='saveSkill'?'prompt':item.kind||'prompt';
  const title=(mode==='copy'?'Bản sao · ':'')+(item.title||'');
  const select=adding&&!note?'<label>Loại mẫu<select id="lbKind34">'+['prompt','template','flow','schedule','table'].map(k=>'<option value="'+k+'"'+(kind===k?' selected':'')+'>'+types[k][0]+'</option>').join('')+'</select></label>':'';
  const agents=note||kind==='dashboard'?'':'<details class="lb-choose"'+(kind==='table'?' hidden':'')+'><summary>Agent gợi ý · '+esc(agentNames(item.ids||[])||'Tự chọn')+'</summary>'+
   agents26.map(a=>'<label><input type="checkbox" name="lbAgent34" value="'+esc(a.id)+'"'+(item.ids?.includes(a.id)?' checked':'')+'>'+esc(a.name)+'</label>').join('')+'</details>';
  const content='<label>Tên '+(note?'ghi chú':'mẫu')+'<input id="lbName34" maxlength="90" value="'+esc(title.slice(0,90))+'"></label>'+select+
   '<label>'+(note?'Nội dung':'Nội dung mẫu')+'<textarea id="lbText34" rows="5" maxlength="2200" placeholder="'+(note?'Ghi lại thông tin cần nhớ…':'Ví dụ, kiểm tra tồn kho [mã hàng] tại [kho].')+'">'+esc((item.text||'').slice(0,2200))+'</textarea></label>'+
   agents+'<p class="lb-muted">'+(kind==='dashboard'?'Bản sao lưu mô tả và lối tắt đến Giám sát. ':note?'':'Dùng [trường cần điền] để thay thông tin riêng. ')+'Chỉ lưu trong thẻ này.</p>';
  editing={mode,item,kind};
  dialog(mode==='edit'?'Lưu phiên bản mới':note?'Thêm ghi chú':mode==='copy'?'Tạo bản sao cá nhân':'Tạo mẫu cá nhân',content,mode==='edit'?'Lưu phiên bản':'Lưu');
 }
 // Sharing is opt-in: start with a separate public template. Never derive public
 // title or body from private text, and only reference company Agent names.
 function share(i){
  const title=owned(i)?'':i.title;
  const text=owned(i)?'':i.text;
  const content='<p class="lb-muted">Chỉ chia sẻ tên và nội dung mẫu dưới đây. Không chuyển tài liệu, quyền, lịch sử hay cấu hình kết nối.</p>'+
   '<label>Phạm vi<select id="lbScope34"><option value="dept">Phòng Kinh doanh</option><option value="org">Toàn doanh nghiệp</option></select></label>'+
   '<label>Tên công khai nội bộ<input id="lbName34" value="'+esc(title)+'" maxlength="90" placeholder="Tên dùng chung trong tổ chức"></label>'+
   '<label>Nội dung dùng chung<textarea id="lbText34" rows="4" maxlength="2200" placeholder="Viết lại mẫu với [khách hàng] và [mã hàng] thay cho dữ liệu thật.">'+esc(text)+'</textarea></label>'+
   '<label class="lb-check"><input id="lbAck34" type="checkbox">Tôi đã bỏ thông tin riêng, dữ liệu khách hàng và thông tin đăng nhập.</label>'+
   '<p class="lb-muted">Đề xuất trong bản mô phỏng. Vai trò khác trong thẻ này có thể duyệt mẫu. Không gửi ra ngoài.</p>';
  editing={mode:'share',item:i,kind:i.kind};
  dialog('Đề xuất chia sẻ mẫu',content,'Đề xuất duyệt');
 }
 function sensitive(text){
  return /(?:mat khau|password|api[ _-]?key|secret|token\s*[:=]|bearer\s+\S|-----begin |sk-[a-z0-9]{12}|\b(?:bg|hd|po)-\w+-\w+|https?:\/\/|\w+@\w+\.\w+|\d[\d .-]{7,}\d)/i.test(simplify(text));
 }
 function writeMine(entry,item,kind){
  const all=privateRows(),original=all.find(i=>i.id===item?.id);
  if(item&&!original)return error('Không tìm thấy mẫu cá nhân.');
  if(original&&original.editions.length>=40)return error('Đã có 40 phiên bản. Hãy tạo bản sao.');
  const row={id:original?.id||uid(),kind,editions:[...(original?.editions||[]),{...entry,at:Date.now()}]};
  if(!save34(key(),[row,...all.filter(i=>i.id!==row.id)]))return error('Không đủ bộ nhớ trong thẻ. Hãy sao lưu nội dung trước khi đóng.');
  byId('lbDlg34').close();editing=null;
  if(page==='skills')go('library');
  Object.assign(state(),fresh(),{selected:row.id,filter:'mine',detail:true});
  if(kind==='note')state().filter='note';
  draw('all');notice('Đã lưu phiên bản '+row.editions.length+' trong thẻ này.');
 }
 function confirm(){
  if(!editing)return;
  const {mode,item,kind}=editing;
  if(mode==='restore')return writeMine(editing.entry,item,kind);
  const title=byId('lbName34').value.trim(),text=byId('lbText34').value.trim();
  if(!title||!text)return error('Nhập tên và nội dung trước khi lưu.');
  if(mode==='share'){
   if(!byId('lbAck34').checked)return error('Xác nhận đã bỏ dữ liệu riêng trước khi đề xuất.');
   if(sensitive(title+' '+text))return error('Vui lòng thay dữ liệu nhạy cảm bằng trường trống trong ngoặc vuông.');
   const scope=byId('lbScope34').value;
   if(!['dept','org'].includes(scope)||['doc','note','result'].includes(kind))return;
   const copy={id:uid(),kind,title,text,scope,ids:[],author:role34(),approved:false,v:version(item)};
   if(!save34(sharedKey,[copy,...proposals()]))return error('Không lưu được đề xuất trong thẻ này.');
   byId('lbDlg34').close();editing=null;
   Object.assign(state(),fresh(),{filter:'pending',selected:copy.id,detail:true});
   draw('all');notice('Đã lưu đề xuất chờ duyệt trong bản mô phỏng.');return;
  }
  const k=byId('lbKind34')?.value||kind;
  const ids=k==='table'?[]:Array.from(byId('lbDlg34').querySelectorAll('[name=lbAgent34]:checked'),el=>el.value).filter(id=>agent(id));
  writeMine({title,text,ids},mode==='edit'?item:null,k);
 }
 function moderation(op,i){
  if(!i?.author)return;
  if(op==='withdraw'){
   if(i.author!==role34()&&!(i.approved&&canReview(i.scope)))return;
  }else if(!canReview(i.scope)||i.author===role34()||i.approved)return;
  const list=proposals();
  const next=op==='approve'?list.map(row=>row.id===i.id?{...row,approved:true}:row):list.filter(row=>row.id!==i.id);
  if(!save34(sharedKey,next))return notice('Không lưu được thay đổi.');
  Object.assign(state(),fresh(),op==='approve'?{filter:i.scope,selected:i.id,detail:true}:{});
  draw('all');notice(op==='approve'?'Đã duyệt mẫu trong bản mô phỏng.':op==='reject'?'Đã từ chối đề xuất.':'Đã rút mẫu dùng chung.');
 }
 function action(code){
  if(!pages[page]||!byId('lib34'))return;
  const [,op,param]=code.split(':'),s=state();
  if(op==='new')return editor('new');
  if(op==='close'){editing=null;byId('lbDlg34').close();return}
  if(op==='confirm')return confirm();
  if(op==='clear'||op==='filter'){Object.assign(s,fresh(),{filter:param||'all'});draw('all');return}
  if(op==='select'){s.selected=param;s.detail=true;draw('select');return}
  if(op==='back'){s.detail=false;draw('back');return}
  const i=filtered().find(x=>x.id===s.selected);if(!i)return;
  if(op==='agent'&&i.ids.includes(param))return go('agent/'+param);
  if(op==='tools'&&i.a){go('agent/'+i.a.id);dispatch('studio:tab:tools');return}
  if(op==='use')return use(i);
  if(op==='restore'&&owned(i)){
   const entry=i.editions[+param];if(!entry)return;
   editing={mode:op,item:i,kind:i.kind,entry};
   return dialog('Khôi phục phiên bản '+(+param+1),'<p>Giữ lịch sử và tạo một phiên bản mới từ “'+esc(entry.title)+'”.</p>','Khôi phục');
  }
  if(op==='saveSkill'&&i.a||op==='copy'&&page==='library'||op==='edit'&&owned(i))return editor(op,i);
  if(op==='share'&&page==='library'&&!i.author)return share(i);
  if(['withdraw','approve','reject'].includes(op))return moderation(op,i);
 }
 function fromChat(text,kind='prompt',ids=[]){
  go('library');
  const allowed=['flow','schedule','prompt','template','table'];
  editor('from',{kind:allowed.includes(kind)?kind:'prompt',text:String(text||''),ids:ids.filter(id=>agent(id))});
 }
 return {view,action,fromChat};
})();
