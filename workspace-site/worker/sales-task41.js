// The three views share one task, its original brief, its Agent runs and its record.
// Switching views keeps any edits and unsent message in the existing DOM.
let tab41='detail';
const panes41=[['detail','Chi tiết','FileText'],['chat','Trao đổi với Agent','MessageSquare'],['history','Lịch sử','History']];
function crumbs41(t){
 return button('tasks','Việc của tôi','','t41back')+icon('ChevronRight')+work38.projectField(t);
}
function taskHeader41(t){
 const s=state29(t),job=s.job;
 const label=s.record?.state==='rejected'?'Đã từ chối':job?.state==='paused'&&s.lane==='mine'?'Đã tạm dừng':s.record?.state==='returned'&&s.lane==='mine'?'Cần bổ sung':
  s.lane==='later'?'Sắp tới':lanes29.find(x=>x[0]===s.lane)[1];
 const owner=s.lane==='agent'?s.owner:s.owner==='Minh'?'Nguyễn Minh':s.owner;
 const deadline=s.lane==='done'&&t.completed?['CircleCheck','Hoàn thành '+format28(t.completed)]:
  ['Clock3',taskDue35(t,true).replace('Hạn hôm nay · ','Hôm nay, ')];
 return '<div class="t41title"><h1>'+esc(t.title)+'</h1><span class="t41state '+s.lane+'">'+esc(label)+'</span></div>'+
  '<div class="t41meta"><span>'+icon(deadline[0])+esc(deadline[1])+'</span><span>'+icon(s.lane==='agent'?'Bot':'UserRound')+
  esc(s.lane==='wait'?'Chờ '+owner+(delivery45(s.record)?' phản hồi':' duyệt'):owner)+'</span></div>';
}
function detail29(t){
 if(goal47.usable(t))return goal47.detail(t);
 const tabs=panes41.map(([id,label,symbol])=>'<button type="button" id="tab41-'+id+'" role="tab" aria-selected="'+(id===tab41)+'" tabindex="'+(id===tab41?'0':'-1')+
  '" aria-controls="pane41-'+id+'" data-do="pane41:'+id+'">'+icon(symbol)+label+'</button>').join('');
 const panel=(id,content)=>'<section id="pane41-'+id+'" role="tabpanel" aria-labelledby="tab41-'+id+'"'+(id===tab41?'':' hidden')+'>'+content+'</section>';
 return '<div class="w29detail task41" data-pane="'+tab41+'"><header id="state29">'+taskHeader41(t)+'</header>'+
  '<div class="t41tabs" role="tablist" aria-label="Nội dung công việc">'+tabs+'</div>'+
  '<div class="t41layout"><div class="t41main">'+
   panel('detail','<div id="results29" aria-live="polite">'+results29(t)+'</div>'+memory47.task(t))+
   panel('chat','<div id="chat29">'+(tab41==='chat'?ask29(t):'')+'</div>')+
   panel('history','<div id="log29">'+(tab41==='history'?timeline41(t):'')+'</div>')+
  '</div><aside class="t41aside" aria-label="Hỗ trợ và tài liệu"><section id="agents41">'+agentPanel41(t)+'</section>'+documents41(t)+'</aside></div></div>';
}
function openPanel41(id,focusChat=false){
 const t=active29();
 if(!t||!panes41.some(p=>p[0]===id))return;
 tab41=id;
 byId('state29').parentElement.dataset.pane=id;
 for(const [key] of panes41){
  const btn=byId('tab41-'+key);
  btn.setAttribute('aria-selected',String(key===id));btn.tabIndex=key===id?0:-1;
  byId('pane41-'+key).hidden=key!==id;
 }
 if(id==='history'&&!byId('log29').hasChildNodes())byId('log29').innerHTML=timeline41(t);
 if(id==='chat'){
  const chat=byId('chat29');
  if(!chat.hasChildNodes()){preferred='auto';chat.innerHTML=ask29(t)}
  if(byId('wsAsk'))paintComposer33();
 }
 byId('tab41-'+id).focus({preventScroll:true});
 byId('state29').scrollIntoView({block:'nearest'});
 if(focusChat){
  if(byId('wsAsk'))byId('wsAsk').focus();
  else byId('chat29').querySelector('button')?.focus();
 }
}
document.addEventListener('keydown',e=>{
 if(!e.target.closest('.t41tabs')||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
 e.preventDefault();
 const i=panes41.findIndex(p=>p[0]===tab41),n=panes41.length;
 openPanel41(panes41[e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:-1)+n)%n][0]);
});
function actionTask29(id){
 const t=task29(id);if(!t)return;
 if(active29()!==t)go(workRoute29(t));
 if(goal47.usable(t))return;
 if(active29()===t)openPanel41('chat',true);
}
function refreshTask41(t){
 byId('state29').innerHTML=taskHeader41(t);
 const more=byId('agents41').querySelector('details')?.open;
 byId('agents41').innerHTML=agentPanel41(t);
 if(more&&byId('agents41').querySelector('details'))byId('agents41').querySelector('details').open=true;
 if(!mode29)byId('results29').innerHTML=results29(t);
 if(byId('conversation41'))byId('conversation41').innerHTML=conversation41(t);
 const log=byId('log29');
 if(log.hasChildNodes()){
  const open=new Set([...log.querySelectorAll('[data-run41][open]')].map(v=>v.dataset.run41));
  log.innerHTML=timeline41(t);
  for(const el of log.querySelectorAll('[data-run41]'))el.open=open.has(el.dataset.run41);
 }
}
function modeWork29(mode){
 const t=active29();if(!t)return;
 mode29=mode;
 if(tab41!=='detail')openPanel41('detail');
 byId('results29').innerHTML=results29(t);
 byId('state29').innerHTML=taskHeader41(t);
 byId('agents41').innerHTML=agentPanel41(t);
 if(mode==='edit'){
  const field=byId('b28client')?.readOnly?byId('b28qty'):byId('b28client');
  field?.focus();field?.select();
 }
 if(mode==='confirm')byId('results29').querySelector('.w29decision')?.scrollIntoView({block:'nearest'});
}
function doc41(name,text,time,symbol){
 return '<details class="t41doc"><summary>'+icon(symbol)+'<span>'+esc(name)+'</span>'+icon('ChevronDown')+'</summary>'+
  '<p>'+esc(text)+'</p>'+(time?'<small>'+esc(time)+'</small>':'')+'</details>';
}
function documents41(t){
 const links=(t.id==='binh-minh'?button(listen36.route,'Hội thoại Zalo','MessageCircle','t41doclink'):listenWork37.related(t))+
  tables34.related(t);
 return '<section class="t41docs"><h2>Tài liệu liên quan</h2>'+
  (t.brief?doc41('Yêu cầu gốc',t.brief,format28(t.created),'MessageSquareText'):'')+
  t.docs.map(([name,text,time])=>doc41(name,text,time,/bảng giá|kiểm kê/i.test(name)?'FileSpreadsheet':'FileText')).join('')+links+'</section>';
}
// A suggested specialist is never shown as having completed work.
function suggested41(t){
 if(t.id==='khao-sat')return [['meeting','Chuẩn bị nội dung và lời xác nhận lịch khảo sát.']];
 if(t.product||t.choice)return [['sales',t.choice?'Xác định loại bút phù hợp với thiết bị của trường.':'Đối chiếu yêu cầu với báo giá.'],['stock','Kiểm tra tồn kho theo mã hàng.']];
 return [['personal','Tóm tắt yêu cầu và đề xuất bước tiếp theo.']];
}
function agentLine41(id,line,phase){
 const a=agent(id)||general;
 return '<div class="t41agent">'+face29(a)+'<div><b>'+esc(a.name)+
  (phase?'<span class="t41phase '+phase+'">'+icon(phase==='ok'?'CircleCheck':phase==='live'?'Loader':'Clock3')+
   '<span>'+esc(({ok:'Đã xử lý',live:'Đang làm',wait:'Đang chờ',paused:'Tạm dừng',cancelled:'Đã dừng',blocked:'Cần xem lại'})[phase])+'</span></span>':'')+
  '</b><p>'+esc(line)+'</p></div></div>';
}
function agentPanel41(t){
 const s=state29(t),job=s.job,p=job?.plan;
 let rows=[],note='';
 if(job){
  const steps=p.steps;
  const current=steps[job.index];
  const order=[...new Set([...job.refs,...steps.map(step=>step.id)])];
  if(inFlight(job)&&current)order.sort((a,b)=>Number(b===current.id)-Number(a===current.id));
  for(const id of order){
   const team=p.team?.find(j=>j.id===id);
   const own=steps.filter(step=>step.id===id);
   if(!own.length&&!team)continue;
   const step=own.includes(current)?current:own.at(-1);
   const completed=team?team.state==='done':steps.indexOf(step)<job.index;
   const running=team?team.state==='running':step===current;
   let phase=team?.blocked||p.blocked||p.unavailable?'blocked':completed?'ok':job.state==='cancelled'?'cancelled':job.state==='paused'?'paused':running?'live':'wait';
   let line=team?(completed?team.result:team.brief):step.label;
   if(!team&&phase==='ok'&&p.trade?.x){
    const x=p.trade.x;
    if(id==='sales')line='Đã xác định '+x.name+' · '+x.sku+'.';
    if(id==='stock'&&x.available){
     const n=s.showUpdate&&s.record?.x.sku===x.sku?50:p.trade.qty;
     line='Có sẵn '+num(x.stock)+' '+x.unit+(n&&x.stock>=n?(s.showUpdate?', đủ cho đợt đầu.':', đủ số lượng.') :'.');
    }
   }
   if(phase==='ok'&&needsInfo33(p)){phase='blocked';line=p.trade.awaitQuantity?'Cần xác nhận số lượng.':'Cần xác định đúng mặt hàng.'}
   rows.push(agentLine41(id,line,phase));
  }
  note=job.state==='finished'?'Cập nhật '+clock(job.ended||job.created):status(job)[1];
 }else if(s.lane==='done')note='Việc này chưa giao cho Agent.';
 else rows=suggested41(t).map(([id,txt])=>agentLine41(id,txt,''));
 const extra=rows.length>2?'<details class="t41more"><summary>'+icon('ChevronDown')+'Thêm '+(rows.length-2)+' Agent</summary>'+rows.slice(2).join('')+'</details>':'';
 return '<h2>'+(job||s.lane==='done'?'Agent hỗ trợ':'Agent gợi ý')+'</h2>'+rows.slice(0,2).join('')+extra+
  (note?'<small>'+esc(note)+'</small>':'')+
  (t.done&&!job?'':button('help29:'+t.id,t.done?'Xem trao đổi':'Nhờ Agent hỗ trợ','MessageSquare','t41help'));
}

function conversation41(t){
 const history=runs.filter(r=>r.task===t.id),job=history[0];
 if(!job)return '<div class="t41intro"><h2>Trao đổi về việc này</h2><p>'+esc(t.brief||t.title)+'</p></div>';
 const p=job.plan,team=job.thread33?button('nhom/'+t.id,'Mở cuộc trò chuyện','ArrowUpRight','t41link'):'';
 const names=[...new Set(job.refs.map(name33))],live=inFlight(job);
 const prompt=job.request33?.raw||job.query;
 const previous=history.length>1?'<details class="t41earlier"><summary>'+icon('ChevronDown')+'Trao đổi trước đó ('+(history.length-1)+')</summary>'+
  history.slice(1).reverse().map(previous33).join('')+'</details>':'';
 const record=owned29(t);
 const show=live?'Xem tiến trình':needsInfo33(p)?'Xem yêu cầu cần bổ sung':record?'Xem hồ sơ '+record.id:'Xem chi tiết';
 const reply=live?state29(t).next:job.state==='cancelled'?'Đã dừng xử lý.':'';
 return previous+'<div class="t41question"><span>'+esc(prompt)+'</span><small>Minh · '+esc(clock(job.created))+'</small></div>'+
  '<div class="t41answer"><div>'+stack33(job.refs.slice(0,3))+'<b>'+esc(names.length>2?names.length+' Agent':names.join(' và '))+'</b>'+
  '<small>'+esc(clock(job.ended||job.created))+'</small></div>'+
  (reply?'<p>'+esc(reply)+'</p>':p.lines.map(line=>'<p>'+esc(line)+'</p>').join(''))+
  '<div class="t41actions">'+button('pane41:detail',show,'ArrowRight','t41link')+team+'</div></div>'+reuse34(job);
}
function ask29(t){
 const sample=t.prompt41?t.prompt41:t.id==='phan-hoi'?'Tổng hợp phản hồi và đề xuất bước tiếp theo':t.id==='khao-sat'?'Chuẩn bị khảo sát và soạn lời xác nhận lịch':'Soạn báo giá và kiểm kho';
 const help=latest29(t)?.plan.trade;
 const hint=help?.awaitQuantity?'Nhập số lượng, ví dụ 10':help?.needsChoice?'Nhập mã hàng hoặc xem lựa chọn trong Chi tiết…':'Nhập yêu cầu hoặc gõ @ để chọn Agent…';
 const quick=t.prompt41||t.product||['khao-sat','phan-hoi'].includes(t.id)?button('quick29',sample,'MessageSquareText','t41chip'):'';
 return '<div id="conversation41" aria-live="polite">'+conversation41(t)+'</div>'+
 (t.done?'<p>Việc đã hoàn thành. Mở lại việc để trao đổi tiếp.</p>':
  '<div class="t41compose"><small>'+icon('Paperclip')+'Đã kèm yêu cầu gốc'+(t.docs.length?' và '+t.docs.length+' tài liệu':'')+'</small>'+
   composer(hint)+'<div class="t41actions">'+quick+(t.docs.length?button('summary29','Tóm tắt yêu cầu','FileText','t41chip'):'')+'</div></div>');
}

function decision41(title,text,actions=[],tone='blue'){
 const symbol=({amber:'CircleAlert',blue:'Info',green:'CircleCheck',violet:'Clock3'})[tone];
 return '<section class="w29decision t41decision '+tone+'">'+icon(symbol)+'<div><h2>'+esc(title)+'</h2>'+
  (text?'<p>'+esc(text)+'</p>':'')+(actions.length?'<div class="t41actions">'+actions.join('')+'</div>':'')+'</div></section>';
}
function editQuote41(t,r){
 const x=r.x,change=t.id==='binh-minh'&&listen36.pending(r);
 const frozen=r.id===baseId28;
 const qtyTip=change?'<div class="t41hint">Khách cần 50 kiosk cho đợt đầu.'+button('useQty41','Dùng 50 chiếc','Check','t41link')+'</div>':'';
 return (r.state==='returned'?decision41('Lan yêu cầu bổ sung',feedback43(r),[],'amber'):'')+'<section class="t41quote editing"><h2>Sửa bản nháp <small>'+esc(r.id)+'</small></h2>'+qtyTip+
  '<div class="b28form"><label>Khách hàng<input id="b28client" maxlength="120" value="'+esc(r.customer)+'" placeholder="Nhập tên khách hàng"'+(frozen?' readonly':'')+'></label>'+
  '<label>Số lượng · '+esc(x.unit)+'<input id="b28qty" inputmode="numeric" maxlength="6" value="'+r.qty+'"></label></div>'+
  '<div class="b28amount"><span id="b28formula">'+num(r.qty)+' '+esc(x.unit)+' × '+num(x.price)+' đ</span><strong id="b28total">'+num(r.qty*x.price)+' đ</strong></div>'+
  '<div id="b28warn">'+info28(esc(available28(x,r.qty))+' Chưa cam kết ngày giao.',!x.available||r.qty>x.stock)+'</div>'+
  '<label class="b28note">Ghi chú cho người duyệt<textarea id="b28note" rows="3" maxlength="500" placeholder="Phương án giao hàng hoặc thông tin cần xác nhận">'+esc(r.note)+'</textarea></label>'+
  button('suggest29','Gợi ý phương án giao','Bot','t41link')+
  '<div class="t41actions">'+button('save28:'+r.id,'Lưu nháp','FileCheck2','t41primary')+button('prepare28:'+r.id,r.state==='returned'?'Trình lại':'Trình duyệt','Send','t41outline')+
  button('cancelEdit29','Hủy sửa','','t41link')+'</div></section>';
}
function resultDeal29(t,r){
 const x=r.x,locked=['waiting','approved','rejected'].includes(r.state),confirm=mode29==='confirm'&&!locked;
 if(mode29==='edit'&&!locked)return editQuote41(t,r);
 const pending=t.id==='binh-minh'&&listen36.pending(r),risk=!x.available||r.qty>x.stock;
 const who=r.approver.split(' · ')[0],total=num(r.qty*x.price)+' đ';
 const primary=(id,label,symbol)=>button(id,label,symbol,'t41primary');
 const edit=button('edit29','Sửa bản nháp','PenLine','t41link');
 const submit=primary('prepare28:'+r.id,r.state==='returned'?'Trình lại':'Trình duyệt','Send');
 let focus;
 if(role34()!=='staff'){
  focus=decision41('Hồ sơ của Nguyễn Minh',r.state==='approved'?quoteContext44(r).after:statusText28(r),
   [role34()==='lead'&&r.state==='waiting'?primary('requests/review/quote-staff-'+r.id,'Xem và phê duyệt','ClipboardCheck'):button('suite:account','Đổi vai trò','ChevronsUpDown','t41outline')]);
 }else if(r.state==='waiting'){
  focus=decision41('Chờ '+who+' duyệt hồ sơ '+r.id,'Đã trình '+format28(r.log.at(-1)[1])+'. Báo giá chưa gửi cho khách hàng.',
    preview34?[button('requests/sent/quote-staff-'+r.id,'Theo dõi hồ sơ','ClipboardCheck','t41outline')]:[button('reply28:'+r.id,'Nhận phản hồi mẫu','RefreshCw','t41outline')],'violet');
 }else if(r.state==='rejected'){
  focus=decision41(who+' đã từ chối báo giá',r.feedback43,[button('requests/sent/quote-staff-'+r.id,'Xem lịch sử hồ sơ','History','t41outline')],'amber');
 }else if(r.state==='approved'){
  focus=deliveryPanel45(r);
 }else if(confirm){
  focus=decision41('Xác nhận trình '+who,(pending?'Khách chỉ yêu cầu 50 kiosk đợt đầu. ':'')+'Trình '+r.id+' cho '+r.approver+' với tổng tiền '+total+' trước VAT? Đây là bước duyệt nội bộ mô phỏng.',
   [primary('send28:'+r.id,'Xác nhận trình','Send'),edit,button('cancelEdit29','Quay lại','','t41link')],pending||risk?'amber':'blue');
 }else if(r.state==='returned'){
  focus=decision41(who+' yêu cầu bổ sung',feedback43(r),needsRevision43(r)?[primary('edit29','Bổ sung hồ sơ','PenLine')]:[submit,edit],'amber');
 }else if(pending){
  focus=decision41('Cần kiểm tra số lượng','Khách cần báo giá 50 kiosk cho đợt đầu. Bản nháp đang ghi '+num(r.qty)+' chiếc.',
   [primary('edit29','Sửa bản nháp','PenLine'),button(listen36.route,'Xem tin Zalo','ArrowUpRight','t41link')],'amber');
 }else if(!r.customer){
  focus=decision41('Bổ sung khách hàng','Hoàn thiện tên khách hàng trước khi trình.',
   [primary('edit29','Sửa bản nháp','PenLine')],'amber');
 }else{
  focus=decision41(risk?'Kiểm tra khả năng giao hàng':'Kiểm tra trước khi trình',
   risk?available28(x,r.qty)+' Bổ sung phương án giao hoặc trình nội bộ để xem xét.':'Kiểm tra số lượng và đơn giá trước khi gửi '+who+' duyệt nội bộ.',
   risk?[primary('edit29','Sửa bản nháp','PenLine'),button('prepare28:'+r.id,r.state==='returned'?'Trình lại':'Trình duyệt','Send','t41outline')]:[submit,edit],risk?'amber':'blue');
 }
 const row=(k,v)=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>';
 const name=locked?'Hồ sơ báo giá':'Bản nháp báo giá';
 return focus+'<section class="t41quote"><h2>'+name+' <small>'+esc(r.id)+'</small></h2><dl>'+
  row('Khách hàng',r.customer||'Chưa bổ sung')+row('Sản phẩm',x.name+' · '+x.sku)+
  row(locked?'Số lượng':'Số lượng trong nháp',num(r.qty)+' '+x.unit)+(pending?row('Khách yêu cầu','50 '+x.unit+' · đợt đầu'):'')+
  row('Đơn giá',num(x.price)+' đ/'+x.unit)+row('Tổng trước VAT',total)+
  (locked?row('Người duyệt',r.approver):'')+(r.note?row('Ghi chú',r.note):'')+'</dl>'+
  '<p class="t41fine">Chưa gồm vận chuyển và lắp đặt.</p>'+
  '<div class="t41source">'+icon('Database')+'<span>'+esc(r.sourceName)+' · '+esc(x.store)+' · '+esc(r.asOf)+'</span></div>'+
  '<details class="t41stock"><summary>'+icon('ChevronDown')+'Tồn kho và giá bán</summary><p>'+esc(available28(x,r.qty))+' Chưa cam kết ngày giao.</p><p>'+esc(r.priceLabel)+'</p></details></section>';
}
function results29(t){
 const s=state29(t),r=s.job,rec=s.record;
 if(r&&inFlight(r))return '<section class="w29job">'+trace(r)+'</section>';
 let result='';
 if(r?.state==='finished'){
  const p=r.plan,u=p.trade;
  if(p.blocked||p.document33||!rec||p.record!==rec.id&&!sameLine29(rec,u)){
   if(p.localWork){
    result='<section class="t41result"><h2>'+esc(p.title)+'</h2>'+p.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+
     '<div class="t41source">'+icon('FileText')+'<span>'+esc([p.source36||t.docs.map(d=>d[0]).join(' · '),format28(r.ended||r.created)].filter(Boolean).join(' · '))+'</span></div></section>';
   }else if(u&&rec&&u.x&&u.intent==='quote'&&!needsInfo33(p)){
    result='<section class="t41result"><h2>Phương án tham khảo</h2>'+p.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+
      info28('Hồ sơ '+esc(rec.id)+' vẫn giữ nguyên. Sửa bản nháp để thay đổi số lượng.')+'</section>';
   }else result=outcome(r);
  }
 }
 if(rec){
  const deal=resultDeal29(t,rec);
  if(!result||mode29)return deal;
  return needsInfo33(r.plan)||r.plan.blocked?result+deal:deal+result;
 }
 const complete=button('complete29',t.done?'Mở lại việc':'Đánh dấu xong',t.done?'RefreshCw':'CircleCheck','t41outline');
 if(t.done)return decision41('Việc đã hoàn thành',t.brief,[complete],'green')+result;
 if(t.choice&&!r)return decision41('Chọn đúng loại bút',t.brief,[button('resolve29','Chọn mã hàng','PackageSearch','t41primary'),complete],'amber');
 if(r&&needsInfo33(r.plan))return result+'<div class="t41actions">'+complete+'</div>';
 const schedule=t.id==='khao-sat',feedback=t.id==='phan-hoi';
 const step=r?.state==='cancelled'?'Agent đã dừng. Có thể giao lại hoặc tự xử lý.':schedule?'Xác nhận lịch khảo sát với Huy. Chưa gửi tin nhắn.':
  feedback?'Đối chiếu đề xuất với từng phản hồi của khách hàng.':s.next;
 const actions=[];
 if(r?.plan.localWork)actions.push(approvals43.resultButton(r,'t41primary'));
 if(t.prompt41&&!r)actions.push(button('quick29',t.prompt41,'Bot','t41primary'));
 if(schedule)actions.push(button('cal39:open:m1','Mở lịch khảo sát','CalendarDays','t41primary'));
 if(!r&&!t.prompt41&&t.docs.length&&!schedule)actions.push(button('summary29','Tóm tắt yêu cầu','FileText','t41primary'));
 actions.push(complete);
 return decision41('Bước tiếp theo',step,actions)+result+
  (!result&&t.brief&&step!==t.brief?'<section class="t41result"><h2>Yêu cầu gốc</h2><p>'+esc(t.brief)+'</p></section>':'');
}
