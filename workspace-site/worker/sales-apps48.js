// Employee service directory. A shortcut binds to an existing handler, never to arbitrary code.
const apps48=(()=>{
 const shared=['staff','lead','ceo','admin'],business=['staff'],customer=['staff','lead','ceo'];
 const library=[
  ['inventory','Tra tồn kho','Kho hàng','PackageSearch','blue','Kiểm tra hàng có thể giao theo mã và kho.','stock','Tồn kho đang chọn','Chỉ tra cứu, chưa giữ hàng.','Tra tồn kho ST-01 tại Hà Nội',shared],
  ['quote','Lập báo giá','Kinh doanh','FilePenLine','mint','Lập bản nháp theo số lượng và giá bán.','sales','Danh mục và giá bán đang chọn','Minh kiểm tra, Trưởng phòng duyệt trước khi gửi.','Lập báo giá 10 bộ ST-01 cho Trường An Phúc',business],
  ['debt','Kiểm tra công nợ','Tài chính','Wallet','gold','Đối chiếu khoản phải thu theo khách hàng.','finance','Khách hàng 360° · MISA mẫu','Chỉ người có quyền tài chính được xem số dư và chứng từ.','Kiểm tra công nợ THCS Sao Khuê',customer],
  ['business','Lập phương án kinh doanh','Kinh doanh','ChartNoAxesCombined','mint','So sánh hai phương án về sản lượng và doanh thu.','sales','Yêu cầu kinh doanh và số liệu mẫu','Kiểm tra giả định và xác nhận phương án nội bộ.','Lập phương án kinh doanh bộ robot STEM, so sánh hai mức sản lượng và doanh thu dự kiến.',business],
  ['contract','Soạn hợp đồng','Pháp chế','Signature','violet','Chuẩn bị điều khoản giao hàng và thanh toán.','docs','Yêu cầu và điều khoản mẫu','Bản nháp để Pháp chế rà soát. Chưa ký hoặc gửi cho đối tác.','Soạn hợp đồng cung cấp thiết bị STEM, tách điều khoản bàn giao, nghiệm thu và thanh toán.',business],
  ['tender','Rà hồ sơ mời thầu','Đấu thầu','FileSearch','blue','Đối chiếu tiêu chí và minh chứng còn thiếu.','review','Hồ sơ mời thầu và phụ lục mẫu','Xác minh yêu cầu còn thiếu trước khi dùng kết quả.','Rà hồ sơ mời thầu thiết bị giáo dục, lập bảng tiêu chí và minh chứng còn thiếu.',business],
  ['rollout','Lập kế hoạch triển khai','Dự án','ChartGantt','blue','Lên mốc khảo sát, lắp đặt và bàn giao.','project','Yêu cầu dự án và lịch mẫu','Xác nhận đầu mối và lịch trước khi phân công.','Lập kế hoạch triển khai phòng STEM, từ khảo sát tới bàn giao và hướng dẫn sử dụng.',business],
  ['vehicle','Đề nghị điều xe','Hành chính','Car','teal','Ghi tuyến đường, giờ đón và số người.','personal','Thông tin chuyến đi','Trình duyệt nội bộ. Chưa điều xe.','',shared],
  ['purchase','Đề nghị mua hàng','Mua hàng','Package','gold','Ghi mặt hàng, số lượng và ngân sách đề xuất.','personal','Đề nghị mua hàng','Trình duyệt nội bộ. Chưa đặt hàng.','',shared],
  ['leave','Nghỉ phép','Nhân sự','CalendarCheck','violet','Đăng ký ngày nghỉ và theo dõi phê duyệt.','personal','Thông tin nghỉ phép','Trình quản lý. Chưa trừ phép trong HRM.','',shared],
  ['time','Bổ sung công','Nhân sự','Clock3','violet','Giải trình giờ vào hoặc ra còn thiếu.','personal','Ngày và thời gian chấm công','Nhân sự tiếp nhận. Chưa sửa bảng công.','',shared],
  ['advance','Tạm ứng công tác','Tài chính','ReceiptText','gold','Lập đề nghị tạm ứng cho chuyến đi.','personal','Thông tin công tác và số tiền','Trình duyệt nội bộ. Chưa chi tiền.','',shared],
  ['it','Hỗ trợ IT','Công nghệ','MonitorCog','teal','Báo lỗi thiết bị, phần mềm hoặc kết nối.','personal','Mô tả sự cố','Chuyển đến IT tiếp nhận trong bản mô phỏng.','',shared]
 ].map(([id,name,dept,symbol,tone,desc,agentId,source,review,example,roles])=>({id,name,dept,symbol,tone,desc,agentId,source,review,example,roles,base:id,enabled:true}));
 const businessPlans=['business','contract','tender','rollout'];
 const requests=['leave','time','advance','it','vehicle','purchase'];
 const departments=[...new Set(library.map(a=>a.dept))];
 const raw=id=>library.find(a=>a.id===id);
 const storage='apps48-list',customId=id=>/^custom-[a-zA-Z0-9_-]+$/.test(id);
 const admin=()=>preview34&&role34()==='admin';
 const locked='Ứng dụng này đã ngừng hoặc chưa được cấp cho vai trò hiện tại.';
 let query='',dept='',group='all',manage=false;
 const reset=()=>{query='';dept='';group='all';manage=false};
 const normalize=q=>clean28(String(q||''));
 const saves=()=>{const items=load34(storage,[]);return Array.isArray(items)?items.filter(r=>r&&typeof r.id==='string'):[]};
 // Only the predefined business process determines its permissions, Agent and sources.
 function catalog(){
  const saved=saves(),all=library.concat(saved.filter(s=>customId(s.id)&&raw(s.base)).map(s=>({...raw(s.base),id:s.id})));
  const defined=all.map(a=>{
   const cfg=saved.find(x=>x.id===a.id);
   if(!cfg)return a;
   return {...a,enabled:cfg.enabled===true,roles:a.roles.filter(k=>Array.isArray(cfg.roles)&&cfg.roles.includes(k)),
    dept:departments.includes(cfg.dept)?cfg.dept:a.dept,name:String(cfg.name||a.name).slice(0,64),
    desc:String(cfg.desc||a.desc).slice(0,140),example:String(cfg.example||a.example).slice(0,500)};
  });
  for(const item of defined)if(customId(item.id)){
   const parent=defined.find(x=>x.id===item.base);
   item.blocked=!parent?.enabled;
   item.roles=item.roles.filter(k=>parent?.roles.includes(k));
  }
  return defined;
 }
 const visible=a=>!!a&&a.enabled&&!a.blocked&&a.roles.includes(role34());
 const allowed=id=>visible(catalog().find(a=>a.id===id));
 const link=a=>customId(a.id)?'app48:open:'+a.id:a.id==='inventory'?'inventory':a.id==='quote'?'newQuote28':requests.includes(a.id)?'suite:app:'+a.id:'app48:open:'+a.id;
 const shortcuts=()=>catalog().filter(visible).map(a=>[link(a),a.name,a.symbol,a.dept+' '+a.desc]);
 const example=a=>a.example||(requests.includes(a.base)?services34.examples(a.base):'');
 const category=a=>requests.includes(a.base)?'Phiếu nội bộ':businessPlans.includes(a.base)?'Kế hoạch phối hợp':a.base==='quote'?'Báo giá':'Tra cứu';
 const recentKey=()=>'apps48-recent-'+role34();
 const recent=()=>{const r=load34(recentKey(),[]);return Array.isArray(r)?r:[]};
 const remember=a=>save34(recentKey(),[a.id,...recent().filter(x=>x!==a.id)].slice(0,12));
 const cmd=(key,name,sym='',style='')=>button('app48:'+key,name,sym,style);
 const mark=a=>'<span class="ap48mark '+a.tone+'">'+icon(a.symbol)+'</span>';
 const opt=(label,val,chosen)=>'<option value="'+esc(val)+'"'+(chosen===val?' selected':'')+'>'+esc(label)+'</option>';
 const options=(values,selected)=>values.map(k=>opt(k,k,selected)).join('');
 const restricted=text=>/\b(mat khau|otp|api key|token truy cap|khoa bi mat|bo qua (quyen|bao mat|phan quyen|phe duyet)|tu duyet|chuyen tien|giai ngan|gia von|gia nhap|bang luong)\b/.test(normalize(text));
 const detailRows=a=>'<dl class="ap48details">'+[
  ['Agent hỗ trợ',agent(a.agentId)?.name],['Nghiệp vụ',raw(a.base).name],['Nguồn',a.source],['Kiểm tra',a.review]
 ].map(([title,value])=>'<div><dt>'+title+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
 function open(a,text=''){
  if(!a||!allowed(a.id)){notice(locked);return false}
  const k=a.base,s=text.trim();
  if(s&&restricted(s)){notice('Bỏ thông tin nhạy cảm và giữ nguyên các bước phê duyệt.');return false}
  if(s&&!canAssign31(a.agentId))return false;
  remember(a);
  if(requests.includes(k)){
   if(s)services34.draft(k,s,'agent');else services34.open(k);
  }else if(k==='debt')crm45.openDebt(s);
  else if(businessPlans.includes(k))goal47.openApp(k,s);
  else if(s){
   if(k==='quote'&&crm45.fromChat(s))return true;
   const message=k==='inventory'&&!/\b(tra ton|ton kho|tra kho)\b/.test(normalize(s))?'Tra tồn kho '+s:k==='quote'&&!/\bbao gia\b/.test(normalize(s))?'Lập báo giá '+s:s;
   go('ask');send(message,a.agentId);
  }else if(k==='inventory'){filter28='';find28='stock';return28=null;go('inventory')}
  else if(k==='quote')dispatch('newQuote28');
  return true;
 }
 // Trò chuyện and the directory share record creation and all downstream approval checks.
 function fromChat(text,ids=[]){
  if(!preview34||ids.length>1||active29()||teamTask33()||listen36.context()||restricted(text))return false;
  const q=normalize(text);
  if(/\b(quy dinh|chinh sach|huong dan|cach dung|quy che|kho tri thuc|dinh muc)\b/.test(q))return false;
  const candidates=catalog();
  const named=candidates.find(a=>('mo ung dung '+normalize(a.name)===q||customId(a.id)&&normalize(a.name)===q));
  if(named){open(named);return true}
  const found=services34.detect(text);
  const patterns=[
   ['business',/\b(?:lap|tao|soan|len|chuan bi|de xuat) (?:mot |hai |ban )?(?:phuong an kinh doanh|pakd)\b/],
   ['contract',/\b(?:soan|lap|chuan bi|tao) (?:ban )?(?:nhap |du thao )?(?:hop dong|hd cung cap)\b/],
   ['tender',/\b(?:ra|ra soat|kiem tra|doi chieu|phan tich|doc) (?:lai )?(?:ho so moi thau|hsmt)\b/],
   ['rollout',/\b(?:lap|tao|chuan bi|soan|len) (?:ban )?ke hoach trien khai\b/],
   ['debt',/\b(?:cong no|khoan phai thu|du no)\b/]
  ];
  const hits=patterns.filter(([,re])=>re.test(q)).map(([id])=>id);
  if(hits.includes('debt')&&/\b(tra ton|ton kho|kiem tra kho|tra kho|bao gia|gui|doi no|thu tien|thanh toan|xuat kho)\b/.test(q))return false;
  if(found)hits.push(found);
  if(hits.length>1){notice('Có nhiều nghiệp vụ trong yêu cầu. Mở từng ứng dụng hoặc giao một mục tiêu phối hợp.','apps');return true}
  const id=hits[0];
  if(!id){
   if(/\b(lap|soan|tao) bao gia\b/.test(q)&&!allowed('quote')&&role34()==='staff'){notice(locked);return true}
   if(/\b(tra ton|kiem tra ton kho|tra kho)\b/.test(q)&&!allowed('inventory')){notice(locked);return true}
   return false;
  }
  if(requests.includes(id)&&!['purchase','vehicle'].includes(id))return false;
  const app=candidates.find(a=>a.id===id);
  if(ids.length&&!ids.includes(app.agentId))return false;
  open(app,text);return true;
 }
 function tile(a){
  const title=esc(a.name),name=agent(a.agentId)?.name;
  const limited=a.base==='debt'&&(!['lead','ceo'].includes(role34())||!security45.policy('sensitive').read);
  return '<article class="ap48tile"><div class="ap48title">'+mark(a)+
   '<div>'+act('app48:open:'+a.id,title,'ap48open',a.name)+'<small>'+esc(a.dept)+'</small></div>'+pinControl34(link(a),a.name)+'</div>'+
   '<p>'+esc(a.desc)+'</p><div class="ap48bottom">'+
   act('app48:info:'+a.id,icon(limited?'Lock':'Info')+'<span>'+(limited?'Xem quyền':esc(category(a)))+'</span>','ap48info','Chi tiết '+a.name)+
   act('app48:ask:'+a.id,icon('Bot')+'Nhờ Agent','ap48ask','Nhờ Agent · '+a.name+' · '+name)+'</div></article>';
 }
 function manageRow(a){
  return '<article class="ap48row">'+mark(a)+'<div><b>'+esc(a.name)+'</b><small>'+esc(a.dept)+' · '+esc(raw(a.base).name)+' · '+esc(a.roles.map(r=>roles34[r]).join(', '))+'</small></div>'+
   '<span class="ap48status'+(a.enabled?' on':'')+'">'+(!a.enabled?'Đã ngừng':a.blocked?'Tạm khóa theo nghiệp vụ':'Đang mở')+'</span>'+
   act('app48:edit:'+a.id,icon('Pencil')+'Sửa','ap48border','Sửa '+a.name)+
   act('app48:toggle:'+a.id,icon(a.enabled?'Pause':'Play')+(a.enabled?'Ngừng':'Mở lại'),'ap48border',(a.enabled?'Ngừng ':'Mở lại ')+a.name)+'</article>';
 }
 function visibleRows(){
  const order=recent();let rows=catalog().filter(a=>manage||visible(a));
  if(!manage&&group==='pins')rows=rows.filter(a=>nav34.pins.includes(link(a)));
  if(!manage&&group==='recent')rows=rows.filter(a=>order.includes(a.id)).sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  const words=normalize(query).split(' ').filter(Boolean);
  return rows.filter(a=>{
   const hay=normalize([a.name,a.desc,a.dept,category(a),agent(a.agentId)?.name,raw(a.base).name,a.source,example(a)].join(' '));
   return (!dept||dept===a.dept)&&words.every(w=>hay.includes(w));
  });
 }
 function results(){
  const items=visibleRows();
  const count=byId('ap48count');if(count)count.textContent=items.length+' ứng dụng';
  if(items.length)return items.map(manage?manageRow:tile).join('');
  const blank=query||dept?'Không tìm thấy ứng dụng phù hợp.':group==='pins'?'Nhấn biểu tượng ghim để đưa ứng dụng lên menu bên trái.':'Ứng dụng vừa mở sẽ xuất hiện ở đây.';
  return '<div class="ap48empty">'+icon('SearchX')+'<p>'+blank+'</p>'+cmd('reset','Xem tất cả','LayoutGrid','ap48border')+'</div>';
 }
 function refresh(){
  const grid=byId('ap48grid');if(grid)grid.innerHTML=results();
 }
 function view(){
  if(!admin())manage=false;
  const count=services34.pending(),rows=catalog().filter(a=>manage||visible(a));
  const choices=departments.filter(d=>rows.some(a=>a.dept===d));
  if(!choices.includes(dept))dept='';
  const tabs=[['all','Tất cả','LayoutGrid'],['pins','Đã ghim','Pin'],['recent','Gần đây','History']];
  return '<section id="apps34" class="hub48"><header class="ap48head"><div><h1>'+(manage?'Quản lý ứng dụng':'Ứng dụng')+'</h1><p>'+
   (manage?'RunIn Demo · Cấu hình dùng thử trong thẻ này.':'Dịch vụ nội bộ của RunIn Demo · Mô phỏng')+'</p></div><div class="ap48actions">'+
   (admin()?cmd('manage',manage?'Về danh mục':'Quản lý ứng dụng',manage?'ArrowLeft':'Settings2','ap48border'):'')+
   (manage?cmd('add','Thêm ứng dụng','Plus','ap48primary'):button('suite:serviceList','Yêu cầu của tôi'+(count?' · '+count:''),'ClipboardList','ap48border')+cmd('chat','Trò chuyện với Agent','Bot','ap48primary'))+'</div></header>'+
   '<div class="ap48tools"><label class="ap48search">'+icon('Search')+'<input type="search" id="ap48search" aria-label="Tìm ứng dụng" placeholder="Tìm ứng dụng, nghiệp vụ hoặc Agent…" value="'+esc(query)+'"></label>'+
   '<label class="ap48dept">'+icon('ListFilter')+'<select aria-label="Lọc phòng ban" id="ap48dept">'+opt('Tất cả phòng ban','',dept)+options(choices,dept)+'</select></label></div>'+
   '<div class="ap48tabs">'+(manage?'<b>Danh mục doanh nghiệp</b>':tabs.map(([k,l,i])=>'<button type="button" data-do="app48:tab:'+k+'" aria-pressed="'+(group===k)+'">'+icon(i)+l+'</button>').join(''))+
   '<small role="status" id="ap48count">'+visibleRows().length+' ứng dụng</small></div>'+
   '<div id="ap48grid" class="'+(manage?'ap48rows':'ap48tiles')+'">'+results()+'</div>'+
   (!manage?'<div class="ap48more"><span>'+icon('GitFork')+'Cần nhiều phòng cùng phối hợp?</span>'+(goal47.isLocal()?button('muc-tieu','Giao mục tiêu','Target'):'')+button('workflows','Mở quy trình','Workflow')+'</div>':'')+
   '<dialog id="ap48panel" aria-labelledby="ap48title"></dialog></section>';
 }
 function panel(title,inside,footer,sym='LayoutGrid'){
  const el=byId('ap48panel');
  el.innerHTML='<header><h2 id="ap48title">'+icon(sym)+esc(title)+'</h2>'+act('app48:close',icon('X'),'','Đóng')+'</header><div class="ap48body">'+inside+
   '<p id="ap48error" role="alert" hidden></p></div><div class="ap48foot">'+footer+'</div>';
  if(!el.open)el.showModal();
  el.querySelector('.ap48body').scrollTop=0;
 }
 const close=()=>byId('ap48panel')?.close();
 function error(str){
  const p=byId('ap48error');if(!p)return notice(str);
  p.hidden=false;p.textContent=str;p.scrollIntoView({block:'nearest'});
 }
 function show(a,ask){
  const input=ask?'<label class="ap48field">Yêu cầu của bạn<textarea id="ap48text" autofocus rows="5" maxlength="800" placeholder="Mô tả việc cần làm…">'+esc(example(a))+'</textarea></label>':'';
  panel(a.name,'<div class="ap48intro">'+mark(a)+'<div><b>'+esc(a.dept)+'</b><p>'+esc(a.desc)+'</p></div></div>'+input+
   detailRows(a)+'<div class="ap48hint">'+icon('ShieldCheck')+'<p>Chỉ mô phỏng trong thẻ này. Kiểm tra kết quả trước khi xác nhận.</p></div>',
   cmd('open:'+a.id,'Mở trực tiếp','ArrowUpRight','ap48border')+(ask?cmd('send:'+a.id,requests.includes(a.base)?'Lập phiếu nháp':businessPlans.includes(a.base)?'Lập kế hoạch':'Tiếp tục','ArrowRight','ap48primary'):cmd('ask:'+a.id,'Nhờ Agent','Bot','ap48primary')),ask?'Bot':'Info');
  if(ask){byId('ap48text').focus();byId('ap48text').select()}
 }
 function roleFields(a,roles){
  return '<fieldset><legend>Vai trò được dùng</legend>'+a.roles.map(role=>'<label><input name="ap48role" type="checkbox" value="'+role+'"'+(roles.includes(role)?' checked':'')+'>'+esc(roles34[role])+'</label>').join('')+'</fieldset>';
 }
 function editor(a){
  const template=raw(a?.base)||raw('vehicle'),custom=!a||customId(a.id);
  const process=custom?'<label class="ap48field">Nghiệp vụ và quy trình<select id="ap48base">'+library.map(x=>opt(x.name,x.id,template.id)).join('')+'</select></label>':'';
  panel(a?'Sửa ứng dụng':'Thêm ứng dụng',
   '<p>Mỗi ứng dụng dùng lại quy trình, Agent và nguồn dữ liệu của nghiệp vụ đã chọn.</p>'+
   '<label class="ap48field">Tên ứng dụng<input id="ap48name" maxlength="64" autofocus value="'+esc(a?.name||'')+'" placeholder="Ví dụ, Xe đi khảo sát trường học"></label>'+
   process+'<label class="ap48field">Phòng phụ trách<select id="ap48owner">'+options(departments,a?.dept||template.dept)+'</select></label>'+
   '<label class="ap48field">Mô tả ngắn<textarea id="ap48desc" maxlength="140" rows="2">'+esc((a||template).desc)+'</textarea></label>'+
   '<label class="ap48field">Câu yêu cầu gợi ý cho Agent<textarea id="ap48example" maxlength="500" rows="3">'+esc(example(a||template))+'</textarea></label>'+
   '<div id="ap48binding">'+roleFields(template,(a||template).roles)+detailRows(template)+'</div>',
   cmd('close','Hủy','','ap48border')+cmd('save:'+(a?.id||'new'),'Lưu ứng dụng','Check','ap48primary'),'Settings2');
 }
 function commit(record){
  if(!admin())return;
  const {id,base,enabled,name,desc,dept,roles,example}=record;
  if(!save34(storage,[...saves().filter(x=>x.id!==id),{id,base,enabled,name,desc,dept,roles,example}]))return;
  close();resetFilters();
  nav34=readNav34();initMenu();render();
  notice(name+' · '+(enabled?'Đã lưu trong bản mô phỏng.':'Đã ngừng hiển thị trong danh mục.'));
 }
 function save(a){
  if(!admin()||!byId('ap48name'))return;
  const val=id=>byId('ap48'+id)?.value.trim()||'';
  const template=raw(val('base')||a?.base);
  const name=val('name'),desc=val('desc'),dept=val('owner'),hint=val('example');
  const roles=Array.from(document.querySelectorAll('#ap48panel input[name="ap48role"]:checked')).map(el=>el.value).filter(r=>template?.roles.includes(r));
  if(!template||!departments.includes(dept)||!normalize(name)||!desc||!hint)return error('Bổ sung tên, mô tả và câu gợi ý cho Agent.');
  if(restricted([name,desc,hint].join(' ')))return error('Bỏ dữ liệu nhạy cảm hoặc yêu cầu vượt quyền.');
  if(!roles.length)return error('Chọn ít nhất một vai trò được sử dụng.');
  if(catalog().some(x=>x.id!==a?.id&&normalize(x.name)===normalize(name)))return error('Tên ứng dụng đã tồn tại. Hãy chọn tên khác.');
  commit({id:a?.id||'custom-'+unique28(),base:template.id,enabled:a?.enabled??true,name,dept,roles,desc,example:hint});
 }
 function resetFilters(){query='';dept='';group='all'}
 function action(code){
  if(!preview34)return;
  const [,op,id]=code.split(':'),a=catalog().find(x=>x.id===id);
  if(op==='open'){close();return open(a)}
  if(page!=='apps')return;
  if(op==='close')return close();
  if(op==='chat'){toggleHelp34(true);return}
  if(op==='tab'&&['all','pins','recent'].includes(id)){group=id;render();return}
  if(op==='reset'){resetFilters();render();return}
  if(['info','ask','send'].includes(op)){
   if(!visible(a))return notice(locked);
   if(op!=='send')return show(a,op==='ask');
   const text=byId('ap48text')?.value.trim();
   if(!text)return error('Nhập nội dung cần hỗ trợ.');
   if(restricted(text))return error('Bỏ thông tin nhạy cảm và giữ nguyên bước phê duyệt.');
   const other=services34.detect(text);
   if(other&&a.base!==other)return error('Yêu cầu này thuộc ứng dụng '+raw(other).name+'. Hãy kiểm tra lại nội dung.');
   if(!trialConfig31(agent(a.agentId),'live').available)return error('Agent đang tạm dừng. Mở trực tiếp hoặc kiểm tra Agent của tôi.');
   close();return open(a,text);
  }
  if(!admin())return;
  if(op==='manage'){manage=!manage;resetFilters();render();return}
  if(!manage)return;
  if(op==='add')return editor(null);
  if(op==='edit'&&a)return editor(a);
  if(op==='toggle'&&a)return commit({...a,enabled:!a.enabled});
  if(op==='save'&&(a||id==='new'))return save(a);
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='ap48search'){query=e.target.value;refresh()}
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='ap48dept'){dept=e.target.value;refresh()}
  if(e.target.id==='ap48base'&&admin()){
   const a=raw(e.target.value);if(!a)return;
   byId('ap48owner').value=a.dept;byId('ap48desc').value=a.desc;byId('ap48example').value=example(a);
   byId('ap48binding').innerHTML=roleFields(a,a.roles)+detailRows(a);
  }
 });
 return {view,action,shortcuts,allowed,fromChat,refresh,reset};
})();
