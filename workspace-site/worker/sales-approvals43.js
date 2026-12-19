// A projection of existing records. Decisions are always written to the original store.
const approvals43=(()=>{
 const tabs={review:'Cần tôi duyệt',sent:'Tôi đã trình',draft:'Bản nháp'};
 const creators={all:['Tất cả','ListFilter'],employee:['Nhân viên','UserRound'],agent:['Agent AI','Bot'],workflow:['Quy trình tự động','Workflow']};
 const types={multi:['Báo giá nhiều dòng','Files'],output:['Kết quả Agent','FilePenLine'],quote:['Báo giá','FileText'],service:['Phiếu nội bộ','ClipboardList'],workflow:['Quy trình','Workflow']};
 const people={staff:'Nguyễn Minh',lead:'Lan · Trưởng phòng',ceo:'CEO',admin:'Quản trị viên'};
 const key=r=>[r.kind,r.owner,r.id].join('-');
 const mine=r=>r.owner===role34();
 const canReview=r=>preview34&&!mine(r)&&r.reviewer===role34()&&r.state==='waiting';
 const needsMe=r=>canReview(r)||mine(r)&&r.state==='returned';
 const bucket=r=>mine(r)?r.state==='draft'?'draft':'sent':'review';
 const route=r=>'requests/'+bucket(r)+'/'+key(r);
 const tracking=r=>r.kind==='service'&&r.tracking;
 const status=r=>r.statusLabel||(tracking(r)&&r.state==='waiting'?'Chờ tiếp nhận':state28[r.state][0]);
 let tab='sent',selection='',term='',kind='',creator='all',lastRole='',shown=null;
 function quote(r){
  const x=r.x,total=num(r.qty*x.price)+' đ';
  const context=quoteContext44(r);
  if(context.creator==='employee')context.brief=task29(r.task)?.brief||context.brief;
  return {...context,qty:r.qty,unit:x.unit,unitPrice:x.price,redoHint:'Ví dụ “Giảm số lượng còn 24 bộ”. Agent tính lại theo đơn giá và tồn kho đã lưu.',id:r.id,owner:'staff',reviewer:r.approver===owner28?'lead':'',kind:'quote',
   title:'Báo giá · '+(r.customer||'Chưa ghi khách hàng'),summary:total+' · '+num(r.qty)+' '+x.unit+' '+x.sku,
   source:r.sourceName,person:r.approver,statusLabel:delivery45(r)?'Chờ phản hồi':r.state==='approved'?'Đã duyệt · Chờ gửi':'',
   state:r.state,at:r.log.at(-1)?.[1],log:r.log,feedback:r.feedback43||(r.state==='returned'?feedback43(r):''),
   fields:[['Sản phẩm',x.name+' · '+x.sku],['Số lượng',num(r.qty)+' '+x.unit],['Đơn giá',num(x.price)+' đ/'+x.unit],
    ['Tổng trước VAT',total],['Kho '+x.store,available28(x,r.qty)],...(r.note?[['Ghi chú',r.note]]:[])]};
 }
 function rows(){
  return [...records28.map(quote),...crm45.approvals(),...services34.approvals(),...flow34.approvals(),...outputs44.approvals()]
   .filter(r=>(mine(r)||canReview(r))&&/^[\w-]+$/.test(r.id))
   .sort((a,b)=>Number(needsMe(b))-Number(needsMe(a))||b.at-a.at);
 }
 const pending=()=>rows().filter(needsMe).length;
 function select(id){
  const [,scope,k]=id.split('/');
  const all=rows();
  const next=Object.hasOwn(tabs,scope)?scope:all.some(canReview)?'review':all.some(r=>bucket(r)==='sent')?'sent':all.length?'draft':'review';
  if(page!=='requests'||lastRole!==role34()||!scope){term='';kind='';creator='all'}
  lastRole=role34();tab=next;
  const current=all.find(r=>key(r)===k&&bucket(r)===tab);
  selection=current?k:'';
  if(current&&!matches(current)){term='';kind='';creator='all'}
  return selection?route(current):scope?'requests/'+tab:'requests';
 }
 const matches=r=>(creator==='all'||creator===r.creator)&&(!kind||kind===r.kind)&&compact([r.title,r.id,r.summary,r.person,people[r.owner],r.source,r.agentName,creators[r.creator][0],status(r)].join(' ')).includes(compact(term));
 const mark=r=>'<i class="apMark '+r.creator+'">'+icon(creators[r.creator][1])+'</i>';
 const pill=r=>'<span class="apStatus '+r.state+'">'+esc(status(r))+'</span>';
 const when=t=>t?format28(t):'';
 function item(r,active){
  return '<button type="button" class="apRow" data-do="'+route(r)+'"'+(active?' aria-current="true"':'')+'>'+
   mark(r)+'<span class="apText"><b>'+esc(r.title)+'</b><span>'+esc(r.summary)+'</span><small>'+
   '<em>'+creators[r.creator][0]+'</em> · '+esc(r.id)+'</small></span>'+pill(r)+'</button>';
 }
 function reviewControls(r){
  const edit=typeof r.editText==='string'?button('ap43:edit','Chỉnh sửa','PenLine'):'';
  const redo=r.canRedo?button('ap43:redo','Yêu cầu Agent làm lại','Bot'):'';
  return '<div id="apReview43" class="apDecide">'+
   '<label for="apNote43">Ý kiến của bạn</label><textarea id="apNote43" rows="1" maxlength="500" placeholder="Ghi ý kiến hoặc nội dung cần bổ sung"></textarea>'+
   '<div class="apActions">'+button('ap43:reject','Từ chối','','apNegative')+button('ap43:return','Yêu cầu bổ sung','RotateCcw')+
   edit+redo+button('ap43:approve','Duyệt','Check','apPrimary')+'</div></div>';
 }
 function editor(r,op){
  const edit=op==='edit',redo=op==='redo';
  const label=edit?(r.kind==='quote'?'Chỉnh sửa ghi chú báo giá':'Chỉnh sửa nội dung'):redo?'Hướng dẫn Agent làm lại':'Lý do từ chối';
  const help=edit?'Người lập sẽ kiểm tra thay đổi và trình lại.':redo?(r.redoHint||'Ghi rõ yêu cầu để chạy thử nhánh sửa của quy trình.'):'Từ chối sẽ đóng hồ sơ. Dùng Yêu cầu bổ sung nếu muốn nhận bản sửa.';
  const confirm=edit?'Chuyển bản sửa cho người lập':redo?'Xác nhận làm lại':'Xác nhận từ chối';
  const max=edit?(r.kind==='service'?800:r.kind==='output'?r.maxLength||12000:500):500;
  const note=byId('apNote43')?.value||'';
  const box=byId('apReview43');
  const quantity=edit&&r.kind==='quote'?'<div class="apQty"><label for="apQty44">Số lượng · '+esc(r.unit)+'</label>'+
   '<input id="apQty44" required type="number" min="1" max="999999" step="1" value="'+r.qty+'">'+
   '<output for="apQty44" id="apTotal44">'+num(r.qty*r.unitPrice)+' đ trước VAT</output></div>':'';
  box.innerHTML=quantity+'<label for="apValue44">'+label+'</label><small>'+esc(help)+'</small>'+
   '<textarea id="apValue44" required maxlength="'+max+'" rows="'+(edit?6:3)+'">'+esc(edit?r.editText:note)+'</textarea>'+
   '<div class="apActions">'+button('ap43:cancel','Hủy')+button('ap43:confirm:'+op,confirm,edit?'PenLine':redo?'Bot':'X',op==='reject'?'apDanger':'apPrimary')+'</div>';
  box.dataset.op=op;box.dataset.note=note;
  const qty=byId('apQty44');
  if(qty)qty.oninput=()=>{
   const n=Number(qty.value);
   byId('apTotal44').textContent=/^[1-9]\d{0,5}$/.test(qty.value)&&Number.isSafeInteger(n*r.unitPrice)?num(n*r.unitPrice)+' đ trước VAT':'Cần số lượng hợp lệ';
  };
  (qty||byId('apValue44')).focus();
 }
 function ownerControls(r){
  if(r.kind==='output'){
   if(!['draft','returned'].includes(r.state))return outputs44.delivery(r);
   return '<div class="apDecide"><label for="apBody44">Nội dung trình duyệt</label>'+
    '<textarea id="apBody44" rows="7" maxlength="'+(r.maxLength||12000)+'">'+esc(r.editText)+'</textarea>'+
    '<div class="apActions">'+button('ap43:save','Lưu nháp','FileCheck2')+button('ap43:submit',r.state==='returned'?'Xác nhận trình lại':'Xác nhận trình','Send','apPrimary')+'</div></div>';
  }
  const label=r.kind==='workflow'?'Mở lượt chạy thử':r.state==='draft'?'Tiếp tục soạn':r.state==='returned'?'Kiểm tra và trình lại':r.kind==='service'?'Mở phiếu':'Mở báo giá';
  return '<div class="apActions">'+button('ap43:open',label,'ArrowUpRight','apPrimary')+'</div>'+followups(r);
 }
 // Follow-up documents have their own review. They never modify the approved quotation.
 const templates={proposal:'Đề xuất kinh doanh',contract:'Dự thảo hợp đồng',CRM:'Đề nghị cập nhật CRM',ERP:'Đề nghị cập nhật ERP',MISA:'Đề nghị cập nhật MISA'};
 const mayDraft=r=>preview34&&role34()==='staff'&&mine(r)&&r.kind==='quote'&&r.state==='approved';
 const sourceKey=(r,kind)=>'quote:'+r.id+':'+kind;
 function followups(r){
  if(!mayDraft(r))return '';
  return '<details class="apFollow"><summary>'+icon('Bot')+'Nhờ Agent soạn tiếp từ báo giá'+icon('ChevronDown')+'</summary>'+
   '<div class="apActions">'+Object.entries(templates).map(([id,name])=>{
    const existing=outputs44.linked(sourceKey(r,id));
    return button('ap43:follow:'+id,(existing?'Mở · ':'')+name,existing?'ArrowUpRight':'FilePlus');
   }).join('')+'</div></details>';
 }
 function follow(r,kind){
  if(!mayDraft(r)||!Object.hasOwn(templates,kind))return;
  const q=get28(r.id);
  if(q?.state!=='approved')return;
  const {x,qty,customer}=q;
  const title=templates[kind],doc=['proposal','contract'].includes(kind);
  const line=x.name+' ('+x.sku+') · '+num(qty)+' '+x.unit+' × '+num(x.price)+' đ = '+num(qty*x.price)+' đ trước VAT.';
  const text={
   proposal:'Đề xuất cung cấp cho '+customer+'\n'+line+'\n\n'+available28(x,qty)+'\nCần xác nhận lịch giao, phí vận chuyển và lắp đặt trước khi gửi đề xuất.',
   contract:'Dự thảo nội bộ · Phần hàng hóa và giá trị\nBên mua dự kiến · '+customer+'\n'+line+'\n\nCác mục cần bổ sung gồm thông tin pháp nhân, thuế, lịch giao nhận, nghiệm thu, thanh toán và bảo hành.',
   CRM:'Đề nghị gắn báo giá '+q.id+' vào cơ hội của '+customer+' và cập nhật giá trị dự kiến.\n'+line+'\nTrạng thái đề xuất · Đang báo giá. Chưa có xác nhận mua hàng.',
   ERP:'Đề nghị bổ sung nhu cầu giao hàng dự kiến cho '+customer+' tại kho '+x.store+'.\n'+line+'\n'+available28(x,qty)+' Chưa giữ hàng hoặc chốt lịch giao.',
   MISA:'Đề nghị lập bản nháp báo giá cho '+customer+' theo mã tham chiếu '+q.id+'.\n'+line+'\nKho '+x.store+'. Cần đối chiếu mã khách hàng, giá bán và thuế trước khi ghi nhận.'
  };
  if(!outputs44.create({sourceId:sourceKey(r,kind),title:title+' · '+customer,summary:q.id+' · '+num(qty*x.price)+' đ',
   source:q.id+' · '+q.sourceName,asOf:q.asOf,agentName:agent(doc?'docs':'sales')?.name||general.name,
   brief:'Soạn '+title[0].toLowerCase()+title.slice(1)+' từ báo giá '+q.id+' đã duyệt cho '+customer+'.',
   result:text[kind],fields:[['Báo giá đã duyệt',line]],warning:[r.warning,doc?'Bản mẫu nội bộ. Cần hoàn thiện các thông tin còn thiếu.':'Đối chiếu đúng hồ sơ trên '+kind+' trước khi cập nhật.'].filter(Boolean).join(' '),
   after:doc?'Chỉ duyệt bản nháp. Không ký hay gửi tài liệu.':'Chỉ duyệt nội dung đề nghị. Không ghi dữ liệu vào '+kind+'.'}))notice('Chưa lưu được bản nháp từ báo giá.');
 }
 function details(r){
  const incoming=canReview(r),byAgent=r.creator==='agent';
  const title=r.state==='rejected'?'Lý do từ chối':r.state==='returned'?'Cần xem lại':'Ý kiến người duyệt';
  const feedback=r.feedback?'<p class="apFeedback '+r.state+'"><b>'+title+'</b>'+esc(r.feedback)+'</p>':'';
  const source=[r.source,r.asOf].filter(Boolean).join(' · ');
  const meta='<div class="apMeta"><span class="apWho '+r.creator+'">'+icon(creators[r.creator][1])+creators[r.creator][0]+
   (r.agentName?' · '+esc(r.agentName):'')+'</span><span>'+(byAgent?'Người giao':'Người lập')+' · '+esc(people[r.owner])+'</span><span>'+
   (tracking(r)?'Tiếp nhận':'Duyệt')+' · '+esc(r.person)+'</span></div>';
  const warning=r.warning?'<div class="apWarn">'+icon('CircleAlert')+'<span>'+esc(r.warning)+'</span></div>':'';
  const showResult=r.kind==='output'?!['draft','returned'].includes(r.state):byAgent||r.kind==='workflow';
  const result=r.result&&showResult?'<details class="apOriginal"'+(r.kind==='output'?' open':'')+'><summary>'+
   icon('FileText')+(r.kind==='output'?'Nội dung trình duyệt':byAgent?'Kết quả Agent khi tạo hồ sơ':'Các bước đã chạy')+icon('ChevronDown')+'</summary><p>'+esc(r.result)+'</p></details>':'';
  const original=r.originalResult&&r.originalResult!==r.result?'<details class="apOriginal"><summary>'+icon('Bot')+'Bản Agent tạo ban đầu'+icon('ChevronDown')+'</summary><p>'+esc(r.originalResult)+'</p></details>':'';
  const fields=r.fields.filter(([label,value])=>!(label==='Yêu cầu gốc'&&value===r.brief)&&!(label==='Mã lượt thử'&&value===r.id));
  return '<article class="apDetail" aria-label="Chi tiết hồ sơ">'+button('requests/'+tab,'Danh sách','ArrowLeft','apBack')+
   '<div class="apCaption"><i class="apMark '+r.kind+'">'+icon(types[r.kind][1])+'</i><div><small>'+esc(r.id)+'</small><h2>'+esc(r.title)+'</h2></div>'+pill(r)+'</div>'+
   meta+feedback+(r.brief?'<p class="apBrief"><b>Yêu cầu gốc</b> '+esc(r.brief)+'</p>':'')+warning+
   (fields.length?'<dl>'+fields.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'')+
   '<div class="apSource">'+icon('Database')+'<span>Nguồn dữ liệu · '+esc(source)+'</span></div>'+result+original+
   (r.after?'<p class="apNext">'+icon('CornerDownRight')+'<span>'+esc(r.after)+'</span></p>':'')+
   (incoming?reviewControls(r):ownerControls(r))+
   '<details><summary>'+icon('History')+'Lịch sử xử lý <span>'+r.log.length+'</span>'+icon('ChevronDown')+'</summary><ol>'+
   [...r.log].reverse().map(([text,at])=>'<li>'+esc(text)+'<small>'+esc(when(at))+'</small></li>').join('')+'</ol></details></article>';
 }
 function list(all){
  const filtered=all.filter(r=>bucket(r)===tab&&matches(r));
  const selected=filtered.find(r=>key(r)===selection);
  shown=selected||filtered[0];
  if(!shown){
   const empty={review:'Chưa có hồ sơ nào cần bạn duyệt.',sent:'Bạn chưa trình hồ sơ nào.',draft:'Chưa có bản nháp nào.'};
   const searching=term||kind||creator!=='all';
   return '<div class="apEmpty">'+icon(searching?'SearchX':'Inbox')+(searching?'Không có hồ sơ phù hợp.'+button('ap43:clear','Xóa bộ lọc','RotateCcw'):empty[tab])+'</div>';
  }
  return '<div class="apSplit'+(selected?' apSelected':'')+'"><div class="apList" aria-label="Danh sách hồ sơ">'+
   filtered.map(r=>item(r,r===shown)).join('')+'</div>'+details(shown)+'</div>';
 }
 function view(){
  const all=rows(),role=role34(),matched=all.filter(matches);
  const scope=preview34?button('suite:account',role==='staff'?'Minh · Nhân viên':people[role],'ChevronsUpDown','apRole'):'';
  return '<section id="ap43"><header><div><h1>Phê duyệt</h1>'+scope+'</div><div>'+
   button('suite:serviceList','Phiếu nội bộ','Files')+(role==='staff'?button('newQuote28','Lập báo giá','FilePlus','apPrimary'):'')+'</div></header>'+
   '<div class="apBar"><div class="apTabs" role="group" aria-label="Nhóm hồ sơ">'+
   Object.entries(tabs).map(([id,label])=>'<button type="button" data-do="requests/'+id+'" aria-pressed="'+(id===tab)+'">'+label+
    '<span>'+matched.filter(r=>bucket(r)===id).length+'</span></button>').join('')+'</div>'+
   '<div class="apTools"><label>'+icon('Search')+'<input type="search" id="apQuery43" maxlength="100" value="'+esc(term)+'" aria-label="Tìm hồ sơ" placeholder="Tìm tên, mã, người duyệt…"></label>'+
   '<select id="apKind43" aria-label="Loại hồ sơ"><option value="">Tất cả loại</option>'+
   Object.entries(types).map(([id,[label]])=>'<option value="'+id+'"'+(kind===id?' selected':'')+'>'+label+'</option>').join('')+'</select></div></div>'+
   '<div class="apOrigins" role="group" aria-label="Nguồn tạo hồ sơ"><b>Nguồn tạo</b>'+Object.entries(creators).map(([id,[label,sym]])=>
    '<button type="button" data-do="ap43:creator:'+id+'" aria-pressed="'+(creator===id)+'">'+icon(sym)+label+'</button>').join('')+'</div>'+
   '<div id="apBody43">'+list(all)+'</div><p class="apFoot">'+icon('ShieldCheck')+
   'Mô phỏng trong thẻ này. Hồ sơ được giữ khi tải lại. Không gửi ra ngoài hay ghi vào hệ thống nguồn.</p></section>';
 }
 function update(){
  selection='';
  history.replaceState(null,'','#requests/'+tab);
  const all=rows(),matched=all.filter(matches);
  for(const b of byId('ap43').querySelectorAll('.apTabs button')){
   const scope=b.dataset.do.split('/')[1];
   b.querySelector('span').textContent=matched.filter(r=>bucket(r)===scope).length;
  }
  byId('apBody43').innerHTML=list(all);
 }
 document.addEventListener('input',e=>{if(e.target.id==='apQuery43'){term=e.target.value;update()}});
 document.addEventListener('change',e=>{if(e.target.id==='apKind43'){kind=e.target.value;update()}});
 function action(cmd){
  const [,op,arg]=cmd.split(':');
  if(op==='result')return makeOutput(runs.find(r=>r.id===arg));
  if(page!=='requests')return;
  if(op==='creator'&&Object.hasOwn(creators,arg)){
   creator=arg;
   for(const el of byId('ap43').querySelectorAll('.apOrigins button'))el.setAttribute('aria-pressed',String(el.dataset.do===cmd));
   return update();
  }
  if(op==='clear'){kind='';term='';creator='all';return go('requests/'+tab)}
  if(!shown)return;
  const r=rows().find(v=>key(v)===key(shown));
  if(!r||r.at!==shown.at||r.step!==shown.step||r.state!==shown.state){
   render();return notice('Hồ sơ đã thay đổi. Kiểm tra lại trước khi tiếp tục.');
  }
  if(op==='follow')return follow(r,arg);
  if(op==='open'&&mine(r)){
   if(r.kind==='multi')return crm45.open(r.id);
   if(r.kind==='quote'){
    go('hoso/'+r.id);
    if(r.state==='returned'&&active29()&&byId('results29')&&!inFlight(latest29(active29())||{}))modeWork29('edit');
    return;
   }
   if(r.kind==='service')return services34.action('services34:open:'+r.id);
   if(!flow34.openApproval(r.id))notice('Không còn quy trình gốc trong thẻ này.');
   return;
  }
  if(r.kind==='output'&&mine(r)&&['save','submit'].includes(op)&&byId('apBody44')){
   const submit=op==='submit',text=byId('apBody44').value.trim();
   if(!text)return notice('Nhập nội dung cần trình.');
   if(!outputs44.save(r.id,text,submit))return notice(r.state==='returned'&&submit?'Cần sửa nội dung theo phản hồi trước khi trình lại.':'Chưa lưu được nội dung. Kiểm tra độ dài hoặc dung lượng trình duyệt.');
   const saved=rows().find(v=>v.kind==='output'&&mine(v)&&v.id===r.id);
   if(saved)go(route(saved));
   return notice(r.id+(submit?' · Đã trình duyệt nội bộ.':' · Đã lưu nội dung.'));
  }
  if(!canReview(r))return;
  const box=byId('apReview43');
  if(op==='cancel'){
   const note=box.dataset.note;
   box.outerHTML=reviewControls(r);byId('apNote43').value=note||'';return;
  }
  if(op==='edit'&&typeof r.editText==='string'||op==='redo'&&r.canRedo||op==='reject')return editor(r,op);
  const confirming=op==='confirm',decision=confirming?arg:op;
  if(confirming?box.dataset.op!==decision:!['return','approve'].includes(op))return;
  const input=byId(confirming?'apValue44':'apNote43');if(!input)return;
  const note=input.value.trim();
  if(decision!=='approve'&&!note){input.focus();return notice(({redo:'Nhập hướng dẫn để Agent làm lại.',reject:'Nhập lý do từ chối.',edit:'Nhập nội dung sửa.'})[decision]||'Nhập nội dung cần bổ sung để người lập biết cách sửa.')}
  const qty=decision==='edit'&&r.kind==='quote'?byId('apQty44'):null;
  if(qty&&(!/^[1-9]\d{0,5}$/.test(qty.value)||!Number.isSafeInteger(+qty.value*r.unitPrice))){
   qty.focus();return notice('Nhập số lượng nguyên từ 1 đến 999.999.');
  }
  if(decision==='edit'&&note===r.editText.trim()&&(!qty||+qty.value===r.qty)){
   input.focus();return notice('Nội dung chưa thay đổi.');
  }
  if(qty&&+qty.value!==r.qty&&note===r.editText.trim()&&note.startsWith(num(r.qty)+' '+r.unit+' × ')){
   input.focus();return notice('Số lượng đã đổi. Cập nhật cả ghi chú chứa phép tính cũ.');
  }
  const review={multi:crm45.review,quote:reviewQuote43,service:services34.review,workflow:flow34.review,output:outputs44.review}[r.kind];
  if(!review(r.owner,r.id,decision,note,qty?+qty.value:r.step))return notice(decision==='redo'?'Chưa có thay đổi phù hợp. Kiểm tra hướng dẫn và thử lại.':'Chưa thể lưu quyết định. Kiểm tra lại hồ sơ.');
  term='';kind='';creator='all';go('requests/review');
  notice(r.id+' · '+({approve:'Đã duyệt bước này.',return:'Đã yêu cầu bổ sung.',reject:'Đã từ chối.',redo:r.kind==='workflow'?'Đã chạy nhánh sửa thử nghiệm.':'Agent đã tạo bản sửa để người lập kiểm tra.',edit:'Đã chuyển bản sửa cho người lập.'})[decision]);
 }
 // Quotes, Word files and transactional forms already have their own source controls.
 function eligible(r){
  const p=r?.plan;
  return preview34&&role34()==='staff'&&r?.state==='finished'&&p?.link&&!p.trade&&!p.listing&&!p.document33&&
   !p.blocked&&!p.unavailable&&!p.invoice&&p.lines?.some(Boolean)&&!p.team?.some(j=>j.state!=='done')&&
   (p.localWork||p.ids.some(id=>['stem','docs','project'].includes(id)));
 }
 function resultButton(r,style='secondary'){
  if(!eligible(r))return '';
  const existing=outputs44.linked('run:'+r.id);
  return button('ap43:result:'+r.id,existing?'Mở hồ sơ '+existing.id:'Đưa vào Phê duyệt','ClipboardCheck',style);
 }
 function makeOutput(r){
  if(!eligible(r))return;
  const p=r.plan,t=task29(r.task),steps=doneSteps33(r);
  const sources=[...new Set(steps.map(s=>s.source).filter(Boolean))];
  const id=outputs44.create({sourceId:'run:'+r.id,title:p.title,source:p.source36||sources.join(' · ')||'Công việc tại RunIn.One',
   agentName:[...new Set(r.refs.map(name33))].join(', '),asOf:format28(r.ended||r.created),
   fields:t?[['Công việc',t.title]]:[],brief:[...new Set([t?.brief,r.request33?.raw||r.query].filter(Boolean))].join('\n'),
   result:p.lines.join('\n'),warning:p.next41||'Đối chiếu kết quả với tài liệu gốc trước khi sử dụng.',
   after:'Chỉ ghi nhận duyệt nội bộ. Không phát hành tài liệu hay gửi nội dung cho khách hàng.'});
  if(!id)notice('Chưa lập được bản nháp từ kết quả này.');
 }
 return {view,action,select,pending,rows,route,canReview,status,people,resultButton};
})();
