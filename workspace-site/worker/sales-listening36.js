// Four messages shared with the employee in this local fixture. Neither the
// personal chat account nor the separate Zalo OA connector is accessed here.
const listen36=(()=>{
 const thread='zalo-binh-minh',route='inbox/'+thread,project='binh-minh';
 const proposal=50;
 const turns=[
  ['08:30','Anh Hải','Minh báo giá giúp anh 200 kiosk cho Bình Minh nhé.'],
  ['08:35','Minh','Dạ, trước 14 giờ em gửi anh.'],
  ['09:10','Anh Hải','Đợt đầu báo trước 50 chiếc thôi em nhé. 150 chiếc còn lại để sau.'],
  ['09:15','Minh','Dạ, em làm báo giá đợt đầu cho 50 kiosk.']
 ];
 const original=turns.map(v=>v.join(' ')).join(' ');
 const isBM=name=>/^(?:(?:benh vien|bv|du an) )?binh minh$/.test(clean28(name));
 const itemMatches=(x,source)=>source==='demo'&&x?.sku==='KS-200'&&x.store===main28()?.x.store;
 function matching(t){
  return !!t&&t.intent==='quote'&&!t.needsChoice&&!t.awaitQuantity&&itemMatches(t.x,t.source)&&isBM(t.customer);
 }
 function sameTask(t){
  if(!matching(t))return;
  const exact=records28.find(r=>r.id!==baseId28&&r.qty===t.qty&&isBM(r.customer)&&itemMatches(r.x,r.source));
  return task29(exact?.task||project);
 }
 function sync(r){
  const t=task29(project);
  if(!t||r?.id!==baseId28)return;
  t.qty=r.qty;t.title='Báo giá '+num(r.qty)+' kiosk Bình Minh';
  t.detail=t.due+' · '+t.project;
  register29(t);
 }
 // The sample conversation is an input to the existing quotation, not a new task.
 function init(){
  inbox.unshift({id:thread,sender:'Kiosk Bình Minh · Nhóm Zalo',subject:'Báo giá đợt đầu cho 50 kiosk',
   text:'Khách đổi số lượng từ 200 xuống 50. Minh hẹn phản hồi trước 14:00.',time:'09:15',
   unread:true,pinned:false,task:project,keywords:original+' Listening'});
 }
 function context(){return page==='inbox'&&byId('listen36')?task29(project):null}
 // Use the linked request only after matching the customer and the exact stock item.
 // A quantity stated in the chat always wins. An accepted or retained draft is authoritative.
 function projectOnly(q,src,c){
  if(src!==sample28||c.selection||c.task&&c.task.id!==project)return null;
  // An exact project-only quote can use its SKU. Never consume unknown product words.
  const bare=q.replace(/\b(bao gia|lap nhap|soan|tao|lam|ban|nhap|chuan bi|lap|giup|toi|minh|cho|cua|vui long|hay|nhe|va|kiem kho|kiem tra ton kho)\b/g,' ').replace(/\s+/g,' ').trim();
  if(!isBM(bare)||!/(?:bao gia|lap nhap)/.test(q))return null;
  const r=main28();
  return {product:r.x.sku,store:r.x.store,customer:r.customer,qty:r.qty};
 }
 function requestedQty(x,src,customer,c){
  if(c.selection||!itemMatches(x,src?.id)||c.task&&c.task.id!==project)return null;
  if(customer?!isBM(customer):c.task?.id!==project)return null;
  const r=main28();
  return r.state==='draft'&&!r.decision36&&(c.fromListening36||settings().detect)?proposal:r.qty;
 }
 function settings(){return listening37.tracking(project)?policy36('sales'):{detect:false,prepare:false}}
 function pending(r){
  return !!r&&r.qty!==proposal&&!r.decision36&&r.state==='draft'&&settings().detect;
 }
 function manualReady(r){
  const job=latest29(task29(project)),p=job?.plan;
  return !!(job?.state==='finished'&&!p.blocked&&!p.unavailable&&!p.team?.some(j=>j.state!=='done')&&
   matching(p.trade)&&p.trade.qty===proposal&&p.trade.source===r.source);
 }
 function unavailable(r){
  if(!itemMatches(r.x,r.source)||source28!==sample28)return 'Nguồn tồn kho đã đổi. Mở hồ sơ để kiểm tra trước khi sửa.';
  if(!connect34.can('MISA','read'))return 'Chưa có quyền đọc dữ liệu MISA.';
  for(const [id,skills,sources] of [['sales',[0,1],[1]],['stock',[0],[0]],['finance',[0],[0]]]){
   const reason=teamPermission33(id,{skills,sources,result:'Báo giá đợt đầu cho 50 kiosk'});
   if(reason)return reason;
  }
  return '';
 }
 function facts(r){
  const cfg=settings(),manual=manualReady(r),busy=inFlight(latest29(task29(project))||{});
  const locked=r.state!=='draft',same=r.qty===proposal,kept=r.decision36==='keep',edited=r.decision36==='edited';
  const prep=cfg.prepare||manual,blocked=prep?unavailable(r):'';
  return {cfg,manual,busy,locked,same,kept,edited,prep,blocked,apply:prep&&!blocked&&!busy&&!locked&&!same&&!kept&&!edited};
 }
 function trail(){
  return '<details class="l36origin"><summary>'+icon('MessageSquareText')+'Hội thoại gốc <small>4 tin nhắn</small>'+icon('ChevronDown')+'</summary>'+
   '<div>'+turns.map(([at,who,body])=>'<div class="l36turn"><time>'+at+'</time><b>'+who+'</b><span>'+body+'</span></div>').join('')+'</div></details>';
 }
 const ctl=(op,text,ic,cls)=>button('listen36:'+op,text,ic,cls);
 function quotePreview(r,f){
  const x=r.x;
  if(f.blocked)return '<p class="l36hint">'+esc(f.blocked)+'</p>';
  if(!f.prep)return '<p class="l36hint">Dùng ô chat bên dưới để nhờ Agent kiểm kho và tính báo giá.</p>';
  return '<div class="l36math"><div><span>Kho '+esc(x.store)+' · '+esc(x.sku)+'</span><strong class="l36stock">'+esc(x.available?num(x.stock)+' '+x.unit+' khả dụng':'Chưa xác nhận tồn')+'</strong></div>'+
   '<div><span>'+proposal+' × '+num(x.price)+' đ</span><strong>'+num(proposal*x.price)+' đ</strong></div></div>'+
   '<small class="l36meta">'+icon('Database')+esc(r.sourceName)+' · '+esc(r.asOf)+' · Chưa gồm VAT, vận chuyển và lắp đặt</small>';
 }
 function suggestion(r){
  const f=facts(r),{cfg,manual}=f;
  const mode=cfg.detect?'Chủ động':'Theo yêu cầu';
  let heading='Khách cần báo giá 50 kiosk cho đợt đầu';
  let summary='Dự án gồm 200 kiosk. Khách sẽ chốt 150 chiếc còn lại sau.';
  if(f.locked){
   heading=statusText28(r)+' · '+num(r.qty)+' kiosk';
   summary=(f.same?'Số lượng khớp yêu cầu đợt đầu. ':'Số lượng khác tin nhắn mới nhất. ')+(r.state==='returned'?'Mở hồ sơ để bổ sung theo ý kiến của Lan.':'Giữ nguyên phiên bản đã trình. Chưa gửi khách hàng.');
  }else if(f.same){
   heading='Bản nháp đã có 50 kiosk';summary='Kiểm tra nội dung và trình Lan duyệt trước khi gửi cho khách.';
  }else if(f.kept||f.edited){
   heading='Đã giữ bản nháp '+num(r.qty)+' kiosk';summary='Bạn có thể xem lại đề xuất 50 kiosk khi cần.';
  }else if(!cfg.detect&&!manual){
   heading='Bạn có thể giao việc qua chat';summary='Đã tắt phát hiện chủ động. Bốn tin nhắn mẫu đã chia sẻ vẫn có trong hộp thư.';
  }else if(f.busy){heading='Agent đang xử lý yêu cầu';summary='Mở công việc để theo dõi tiến trình.'}
  const compare=(!f.locked&&!f.same&&!f.kept&&!f.edited&&!f.busy&&(cfg.detect||manual));
  const decide=f.apply?ctl('apply:'+r.qty,'Đổi thành 50 chiếc','Check','m32primary')+
    ctl('keep:'+r.qty,'Giữ '+num(r.qty)+' chiếc','','m32light'):
   (f.kept||f.edited)&&!f.locked&&!f.same&&(cfg.detect||manual)?ctl('review','Xem lại đề xuất','RotateCcw','m32light'):'';
  return '<section class="l36suggest"><div class="l36agent">'+face29(agent('sales'))+'<b>Agent Kinh doanh</b><span>'+mode+'</span>'+
    act('listen36:settings',icon('SlidersHorizontal')+'<span>Listening</span>','l36gear','Cài đặt Listening')+'</div>'+
    '<h3>'+esc(heading)+'</h3><p>'+esc(summary)+'</p>'+
    (compare?quotePreview(r,f):'')+
    '<div class="l36ref">'+act(workRoute29(task29(project)),icon('FileText')+'<b>'+r.id+'</b> · '+esc(statusText28(r))+' · '+num(r.qty)+' chiếc '+icon('ArrowUpRight'),'','Mở hồ sơ '+r.id)+'</div>'+
    (decide?'<div class="m32actions">'+decide+'</div>':'')+'</section>';
 }
 function reader(){
  const r=main28();
  return '<div class="m32body" id="listen36"><article>'+
   '<div class="l36top"><span class="l36brand">Zalo</span>Nhóm Kiosk Bình Minh<small>'+button('ls37:open:binh-minh','Listening','ArrowUpRight')+'</small></div>'+
   '<h2 tabindex="-1">Báo giá đợt đầu cho Bình Minh</h2>'+
   '<div class="l36times">'+icon('Clock3')+'<span>Trình Lan <b>11:00</b></span><span>Phản hồi khách <b>14:00</b></span></div>'+
   outputs44.handover(listeningRows37.find(x=>x.id==='binh-minh'))+trail()+suggestion(r)+
   '<section class="l36chat"><div><b>Giao việc qua chat</b><small>'+esc(r.id)+'</small></div>'+
   composer('Nhập yêu cầu hoặc @ tên Agent…')+
   '<div class="l36examples">'+ctl('sample','Kiểm kho và báo giá 50 kiosk','ArrowUpRight','')+
   ctl('summary','Tóm tắt hội thoại','ArrowUpRight','')+'</div></section>'+
   '<small class="l36foot">'+icon('ShieldCheck')+'4 tin nhắn mẫu đã chia sẻ · Chưa kết nối Zalo thật</small></article></div>';
 }
 function workLink(t){
  if(t.id!==project)return '';
  const r=main28(),change=pending(r)||manualReady(r)&&r.qty!==proposal&&r.state==='draft'&&!r.decision36;
  return act(route,'<span class="l36brand">Zalo</span><span><b>'+(change?'Đợt đầu · Khách cần 50 kiosk':'Nhóm Kiosk Bình Minh')+'</b>'+
   '<small>'+(settings().detect||r.decision36?'Minh hẹn phản hồi trước 14:00 · ':'')+'4 tin nhắn mẫu</small></span>'+
   '<span>'+(change?'Xem đề xuất':'Hội thoại')+icon('ChevronRight')+'</span>','l36work');
 }
 function refresh(job){
  if(!context()||job.task!==project||latest29(context())!==job||inFlight(job))return;
  byId('listen36').querySelector('.l36suggest').outerHTML=suggestion(main28());
 }
 function detail(t){
  const r=main28();
  if(t.id!==project||!settings().detect)return [];
  return ['Nhóm Zalo · Kiosk Bình Minh','Dự án 200 kiosk. Khách cần báo giá 50 chiếc đợt đầu. Minh hẹn phản hồi trước 14:00. '+r.id+' đang ghi '+num(r.qty)+' chiếc.','09:15'];
 }
 function action(cmd){
  const [,op,qty]=cmd.split(':');
  if(op==='settings')return openListenStudio36('sales');
  if(!context())return;
  const r=main28(),f=facts(r),field=byId('wsAsk');
  if(op==='sample'||op==='summary'){
   if(field.value.trim()){field.focus();return notice('Ô chat đang có nội dung. Gửi hoặc xóa nội dung trước khi chọn gợi ý.')}
   field.value=op==='sample'?'@Kho @Sales kiểm tra tồn kho và soạn báo giá 50 kiosk cho Bình Minh':'Tóm tắt hội thoại Zalo và hạn phản hồi';
   field.dataset.ids='';paintComposer33();field.focus();field.setSelectionRange(field.value.length,field.value.length);return;
  }
  if(!['apply','keep','review'].includes(op)||f.busy||f.locked||f.same)return;
  if(op==='review'?!f.kept&&!f.edited:!f.apply||String(r.qty)!==qty)return notice('Hồ sơ đã thay đổi. Mở lại hội thoại để đối chiếu.');
  const apply=op==='apply',decision36=apply?'applied':op==='keep'?'keep':'';
  const action=apply?'Minh · Cập nhật nháp từ '+num(r.qty)+' thành 50 kiosk theo tin Zalo lúc 09:10':op==='keep'?'Minh · Giữ '+num(r.qty)+' kiosk trong bản nháp':'Minh · Mở lại đề xuất từ Zalo';
  if(!storeDeal28({...r,qty:apply?proposal:r.qty,decision36},action))return;
  const mail=inbox.find(m=>m.id===thread);
  const pos=byId('listen36').scrollTop;
  selectMail32(mail);
  byId('listen36').scrollTop=pos;
  byId('listen36').querySelector('.l36ref button')?.focus({preventScroll:true});
  notice(apply?'Đã cập nhật '+r.id+' · Chưa trình duyệt.':op==='keep'?'Đã giữ số lượng trong bản nháp.':'Đã mở lại đề xuất.');
 }
 return {thread,route,init,context,pending,reader,workLink,sync,matching,sameTask,isBM,detail,action,refresh,requestedQty,projectOnly};
})();
