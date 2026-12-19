// One record per quotation, keyed by its own identifier. No actions are sent to other users.
const unique28=()=>crypto.randomUUID().split('-')[0].toUpperCase();
const baseId28='BG-BM-001',owner28='Lan · Trưởng phòng kinh doanh';
const state28={draft:['Bản nháp','doing'],waiting:['Chờ duyệt','blocked'],returned:['Cần bổ sung','blocked'],approved:['Đã duyệt','done'],rejected:['Đã từ chối','blocked']};
const statusText28=r=>state28[r.state][0];
let records28=[];
const main28=()=>records28.find(v=>v.id===baseId28);
const get28=id=>records28.find(r=>r.id===id);
const route28=r=>'hoso/'+r.id;
const dateCode28=()=>day28().slice(2,10).replaceAll('-','');
const readStore28=()=>{try{return JSON.parse(sessionStorage.getItem(key28)||'{}')}catch{return {}}};
function persist28(records,needs=source28!==sample28){
 try{
  sessionStorage.setItem(key28,JSON.stringify({records,needs,work:workSnapshot29(),owner:'minh.kd',v:1}));
  return true;
 }catch{return false}
}
function register28(r){
 names.set(route28(r),'Báo giá · '+r.id);
 names.set('trinh/'+r.id,'Xác nhận trình · '+r.id);
}
function init28(){
 const data=readStore28();
 if(data.owner==='minh.kd'&&data.v===1&&Array.isArray(data.records)){
  records28=data.records.filter(r=>r&&/^BG-[A-Z0-9]+-[A-Z0-9]+$/.test(r.id)&&Object.hasOwn(state28,r.state)&&Array.isArray(r.log)&&r.x&&typeof r.x.name==='string'&&typeof r.x.sku==='string'&&Number.isSafeInteger(r.x.price)&&r.x.price>0&&Number.isSafeInteger(r.qty)&&r.qty>0);
  if(data.needs)source28=null;
 }
 if(!main28())records28.push({id:baseId28,source:'demo',sourceName:sample28.label,asOf:sample28.asOf,priceLabel:sample28.priceLabel,x:sample28.items[0],qty:200,customer:'Bệnh viện Bình Minh',approver:owner28,state:'draft',note:'',log:[['Minh · Lập nháp từ yêu cầu của Lan',Date.now()-7*60000]]});
 submitted=['waiting','approved'].includes(main28().state);
 records28.forEach(register28);
}
function storeDeal28(r,action){
 if(get28(r.id)?.state==='rejected')return false;
 const next={...r,log:[...r.log,[action,Date.now()]]};
 const records=[next,...records28.filter(x=>x.id!==r.id)];
 if(!persist28(records)){notice('Chưa lưu được hồ sơ trên thẻ này. Hãy kiểm tra dung lượng trình duyệt.');return false}
 records28=records;register28(next);listen36.sync(next);submitted=['waiting','approved'].includes(main28().state);return true;
}
function linked28(p){
 if(p.record)return get28(p.record);
 if(p.task){const own=owned29(task29(p.task));return sameLine29(own,p.trade)&&p.trade?.intent==='quote'?own:null}
 const t=p.trade;
 if(!t?.x||t.intent!=='quote'||!t.qty||t.needsChoice||t.awaitQuantity)return;
 if(t.source==='demo'&&t.x.sku==='KS-200'&&t.qty===main28()?.qty&&listen36.matching(t))return main28();
 return records28.find(v=>v.id!==baseId28&&v.source===t.source&&v.x.sku===t.x.sku&&v.x.store===t.x.store&&v.qty===t.qty&&clean28(v.customer)===clean28(t.customer));
}
// Capture the creating run once. Later runs on this task do not establish authorship.
const agentDraft44='Agent · Lập nháp từ kết quả tra kho';
function quoteOrigin44(record,run){
 const p=run?.plan,t=p?.trade;
 if(!runs.includes(run)||run.state!=='finished'||p.blocked||t?.intent!=='quote'||!sameLine29(record,t)||
    p.team?.some(j=>j.state!=='done'))return null;
 const id=run.refs.find(id=>teamRole33(id)==='sales')||run.refs[0],author=agent(id);
 if(!author||author===general)return null;
 const prior=run.from&&runs.find(v=>v.id===run.from),prev=prior?.plan?.trade;
 const clarified=prev?.intent==='quote'&&prev.source===t.source&&
  (prev.awaitQuantity&&prev.x?.idx===t.x.idx||prev.needsChoice&&prev.choices?.includes(t.x.idx));
 const request=clarified?prior:run;
 const brief=request.request33?.raw||request.plan.trade.original||request.query;
 return {creator:'agent',agentId:id,agentName:author.name,runId:run.id,brief,result:p.lines.join(' ')};
}
function quoteContext44(r){
 const o=r.origin44,first=r.log[0]?.[0],x=r.x;
 const byAgent=o?o.creator==='agent'&&!!o.runId&&!!o.agentId:first===agentDraft44;
 const warning=!x.available||r.qty>x.stock?available28(x,r.qty)+' Cần kho xác nhận trước khi hẹn giao.':'';
 const after=r.state==='rejected'?'Hồ sơ đã đóng. Muốn trình lại cần lập báo giá mới.':
  r.state==='returned'?'Minh kiểm tra và xác nhận trình lại trên cùng hồ sơ.':
  delivery45(r)?'Đã gửi thử nội bộ qua '+r.delivery45.channel+'. Chờ phản hồi mô phỏng từ '+r.customer+'.':
  r.state==='approved'?'Đã duyệt nội bộ. Báo giá chưa gửi cho khách hàng.':
  'Duyệt nội bộ để Minh tiếp tục xử lý. Không tự gửi báo giá cho khách hàng.';
 return {creator:byAgent?'agent':'employee',agentName:byAgent?o?.agentName||'Agent':'',
  brief:byAgent?o?.brief||'Hồ sơ cũ chưa lưu yêu cầu ban đầu.':first||'Minh lập báo giá.',
  result:byAgent?o?.result||'Hồ sơ cũ chưa lưu kết quả ban đầu.':
   x.name+' · '+num(r.qty)+' '+x.unit+' × '+num(x.price)+' đ = '+num(r.qty*x.price)+' đ trước VAT.',
  warning,after,asOf:r.asOf||'',canRedo:byAgent,editText:r.note||''};
}
function draft28(r,navigate=true){
 const p=r.plan,t=p.trade,exists=linked28(p);
 if(exists){p.record=exists.id;if(navigate)go(route28(exists));return}
 if(owned29(task29(r.task)))return notice('Việc này đã có hồ sơ. Lập một việc mới để lưu phương án khác.');
 if(t?.source!==source28?.id)return notice('Nguồn đã đổi. Hãy tra lại tồn kho trước khi lập nháp.','inventory');
 if(!t.x?.price||!Number.isSafeInteger(t.qty)||t.qty<=0||!Number.isSafeInteger(t.qty*t.x.price))return notice('Cần số lượng và giá bán hợp lệ.');
 let id;do{id='BG-'+dateCode28()+'-'+unique28()}while(get28(id));
 const record={id,task:r.task,x:t.x,qty:t.qty,customer:t.customer||'',approver:owner28,source:t.source,sourceName:t.sourceName,priceLabel:t.priceLabel,asOf:t.asOf,note:'',state:'draft',log:[]};
 record.origin44=quoteOrigin44(record,r);
 if(!record.origin44)return notice('Cần kết quả báo giá hoàn chỉnh của Agent trước khi lập nháp.');
 if(storeDeal28(record,agentDraft44)){p.record=record.id;remember29();if(navigate)go(route28(record))}
}
const label28=r=>r.id+' · '+r.x.name;
function recordRow28(r){
 return row(route28(r),'FileText',label28(r),(r.customer||'Chưa ghi khách hàng')+' · '+num(r.qty)+' '+r.x.unit+' · '+r.approver,...state28[r.state]);
}
// Recalculate from the frozen offer only. Free text is a request, never a new inventory or price source.
function redoQuote44(r,reason){
 const x=r.x,s=simplify(reason);
 // Accept one explicit target, never a date, range, price, percentage or relative change.
 const m=s.match(/\b(?:(?:so luong|sl)\s*(?:thanh|la|con|ve|len|xuong)?|giam (?:xuong|con|ve)|tang len|(?:doi|sua|chinh) thanh|(?:bao gia(?: lai)?|tinh lai)(?: cho)?)\s*[:=]?\s*([1-9]\d{0,5})\b/);
 const suffix=m?s.slice(m.index+m[0].length).trimStart():'';
 const head=m?s.slice(0,m.index).replace(/\bbao gia\b/g,''):'';
 const explicit=m&&(s.match(/\d+/g)||[]).length===1&&!/\b(khong|dung thay|gia|chiet khau|ngay|gio|lich|phi|tien|han)\b/.test(head)&&
  (!suffix||/^[.,;!]/.test(suffix)||/^(chiec|cai|bo|but|may|san pham|kiosk|va|de|cho|nhe)\b/.test(suffix)||
   (' '+clean28(suffix)+' ').startsWith(' '+clean28(x.unit)+' '));
 if(!explicit||!Number.isSafeInteger(+m[1]*x.price)||+m[1]===r.qty)return null;
 const qty=+m[1];
 const instruction='Kiểm tra số lượng và yêu cầu khác trước khi trình lại.';
 const text=num(qty)+' '+x.unit+' × '+num(x.price)+' đ = '+num(qty*x.price)+' đ trước VAT. '+
  available28(x,qty)+' Nguồn '+[r.sourceName,r.asOf].filter(Boolean).join(' · ')+'. '+instruction+' Yêu cầu của Lan · '+reason;
 return {qty,note:text.length>500?text.slice(0,499)+'…':text};
}
// Only the employee fixture owns quotations. Reviewers decide on that same record.
function reviewQuote43(owner,id,decision,note='',quantity){
 if(typeof note!=='string')return false;
 note=note.trim();
 const r=get28(id);
 if(!preview34||role34()!=='lead'||owner!=='staff'||r?.state!=='waiting'||r.approver!==owner28)return false;
 if(!['approve','return','reject','edit','redo'].includes(decision)||(!note&&decision!=='approve'))return false;
 const revision43={qty:r.qty,customer:r.customer,note:r.note};
 if(decision==='edit'||decision==='redo'){
  const redo=decision==='redo';
  if(redo&&!quoteContext44(r).canRedo)return false;
  const qty=quantity??r.qty;
  if(!redo&&(!Number.isSafeInteger(qty)||qty<1||qty>999999||!Number.isSafeInteger(qty*r.x.price)||
    note===(r.note||'').trim()&&qty===r.qty))return false;
  const updated=redo?redoQuote44(r,note):{note,qty};
  if(!updated)return false;
  const label=redo?'Lan yêu cầu Agent làm lại':'Lan đề xuất sửa báo giá';
  const prior='Trước khi sửa · '+num(r.qty)+' '+r.x.unit+' · '+(r.note||'Chưa có ghi chú');
  const feedback=redo?'Agent đã lập lại đề xuất theo yêu cầu của Lan · '+note:'Lan đã đề xuất sửa báo giá. Kiểm tra nội dung và xác nhận trình lại.';
  return storeDeal28({...r,...updated,state:'returned',revision43,feedback43:feedback},
   label+(redo?' · '+note:'')+' · '+prior+' · Sau khi sửa · '+num(updated.qty)+' '+r.x.unit+' · '+updated.note);
 }
 const state={return:'returned',approve:'approved',reject:'rejected'}[decision];
 const label={return:'Yêu cầu bổ sung',approve:'Đã duyệt nội bộ',reject:'Đã từ chối'}[decision];
 return storeDeal28({...r,state,feedback43:note,revision43:state==='returned'?revision43:null},
  'Lan · '+label+(note?' · '+note:''));
}
function needsRevision43(r){
 const old=r.revision43;
 return r.state==='returned'&&(!r.note||old&&r.note===old.note&&r.qty===old.qty&&r.customer===old.customer);
}
const feedback43=r=>r.feedback43||'Bổ sung phương án giao hàng và phần cần kho xác nhận.';
// Internal approval stands independently from the local delivery rehearsal.
const quoteChannels45=['Zalo OA','Zalo cá nhân','Email'];
function delivery45(r){
 const d=r?.delivery45;
 return r?.state==='approved'&&d?.status==='sent'&&d.id===r.id&&d.customer===r.customer&&
  quoteChannels45.includes(d.channel)&&Number.isFinite(d.at)?d:null;
}
function deliveryPanel45(r){
 const sent=delivery45(r),to=r.id+' · '+r.customer;
 if(sent)return decision41('Chờ '+r.customer+' phản hồi',r.id+' đã gửi thử qua '+sent.channel+' lúc '+format28(sent.at)+'. Chỉ mô phỏng trong thẻ này.',[],'violet');
 if(role34()!=='staff')return decision41('Đã duyệt nội bộ',to+' · Chờ Minh kiểm tra và gửi thử.');
 if(outputs44.blockedTask(task29(r.task)))return decision41('Hội thoại đang được tiếp quản',to+' · Đã khóa gửi thử.',[],'amber');
 const stamp=r.log.at(-1)?.[1];
 if(!Number.isSafeInteger(stamp)||!r.customer||!task29(r.task)||r.delivery45)
  return decision41('Cần kiểm tra hồ sơ',r.id+' · Chưa đủ thông tin để xác nhận gửi thử.',[],'amber');
 const picker='<select class="t41outline" id="quoteChannel45" aria-label="Kênh gửi thử" data-id="'+esc(r.id)+'" data-at="'+esc(stamp)+'"><option value="">Chọn kênh gửi thử</option>'+
  quoteChannels45.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select>';
 const summary=to+' · '+num(r.qty)+' '+r.x.unit+' '+r.x.name+' · '+num(r.qty*r.x.price)+' đ trước VAT. ';
 return decision41('Kiểm tra và gửi · Đã duyệt nội bộ',summary+(r.feedback43?r.feedback43+' · ':'')+
  'Kiểm tra điều kiện giao hàng. Chỉ mô phỏng trong thẻ này, không liên hệ khách hàng.',
  [picker,button('deliver45:'+r.id+':'+stamp,'Xác nhận gửi thử','Send','t41primary')]);
}
function deliver45(cmd){
 const [,id,stamp]=cmd.split(':'),r=get28(id),picker=byId('quoteChannel45');
 if(role34()!=='staff'||r?.state!=='approved'||!r.customer||r.delivery45||!task29(r.task)||
    !(active29()?.id===r.task&&tab41==='detail'||page===route28(r))||picker?.dataset.id!==id||
    !Number.isSafeInteger(r.log.at(-1)?.[1])||String(r.log.at(-1)[1])!==stamp||picker.dataset.at!==stamp)
  return notice('Kiểm tra lại vai trò và bản báo giá đã duyệt.');
 if(outputs44.blockedTask(task29(r.task)))return notice('Hội thoại đang được tiếp quản.');
 const channel=picker.value;
 if(!quoteChannels45.includes(channel))return notice('Chọn kênh trước khi xác nhận gửi thử.');
 const sent={id,status:'sent',customer:r.customer,channel,at:Date.now()};
 if(!storeDeal28({...r,delivery45:sent},'Minh · Đã gửi thử nội bộ '+id+' cho '+r.customer+' qua '+channel))return;
 render();notice('Đã ghi nhận gửi thử nội bộ. Không gửi ra ngoài.');
}
function recordView28(r,confirming=false){
 if(!r)return info28('Không có hồ sơ này trong phiên của Minh.',true);
 const {x,customer,note,qty,state,id}=r,locked=['waiting','approved','rejected'].includes(state);
 const confirm=confirming&&!locked&&customer&&x.price;
 const edit=!locked&&!confirm;
 const fields='<div class="b28form"><label>Khách hàng<input id="b28client" maxlength="120" value="'+esc(customer)+'" placeholder="Tên đơn vị nhận báo giá"'+(id===baseId28?' readonly':'')+'></label><label>Số lượng · '+esc(x.unit)+'<input id="b28qty" inputmode="numeric" maxlength="6" value="'+qty+'"'+(id===baseId28?' readonly':'')+'></label></div>';
 const warn=!x.available||qty>x.stock;
 const sum=qty*x.price;
 const feedback=state==='rejected'?info28('Lý do từ chối · '+esc(r.feedback43),true):
  state==='returned'?info28('Lan yêu cầu bổ sung · '+esc(feedback43(r)),true):'';
 const details=card(x.name,body('<div class="b28top"><span class="b28code">'+esc(x.sku)+' · '+esc(x.store)+'</span><span>'+esc(r.sourceName)+' · '+esc(r.asOf)+'</span></div>'+
 (edit?fields:'<p>Khách hàng · <b>'+esc(customer)+'</b></p>')+
 '<div class="b28amount"><span id="b28formula">'+num(qty)+' '+esc(x.unit)+' × '+num(x.price)+' đ</span><strong id="b28total">'+num(sum)+' đ</strong></div>'+
 '<p class="b28muted">'+esc(r.priceLabel)+' · Chưa gồm VAT, vận chuyển và lắp đặt.</p>'+
 '<div id="b28warn">'+info28(esc(available28(x,qty))+' Chưa cam kết ngày giao.',warn)+'</div>'+
 (edit?'<label class="b28note">Ghi chú cho người duyệt<textarea id="b28note" rows="2" maxlength="500" placeholder="Điều kiện giao hàng hoặc nội dung cần xác nhận">'+esc(note)+'</textarea></label>':note?'<p>Ghi chú · '+esc(note)+'</p>':'')
 ));
 const controls=confirm?[button('send28:'+id,'Xác nhận trình','Send','primary'),button(route28(r),'Quay lại chỉnh sửa','PenLine','secondary')]:
 edit?[button('prepare28:'+id,state==='returned'?'Trình lại':'Trình trưởng phòng duyệt','Send','primary'),button('save28:'+id,'Lưu nháp','FileCheck2','secondary')]:
 state==='waiting'&&!preview34?[button('reply28:'+id,'Nhận phản hồi mẫu','RefreshCw','secondary')]:[];
 const explain=state==='rejected'?quoteContext44(r).after:confirm?'Xác nhận chuyển bản nháp cho Lan trong mô phỏng. Chưa gửi cho khách hàng.':state==='waiting'?'Hồ sơ đang chờ Lan duyệt nội bộ.':state==='approved'?quoteContext44(r).after:'Minh lập hồ sơ. Lan xem xét sau bước xác nhận trình.';
 return '<div class="b28top">'+button('requests','Hồ sơ của tôi','ClipboardList','aSoft')+'<span class="aState t-'+(state==='rejected'?'blocked':state==='approved'?'done':state==='draft'?'running':'waiting')+'">'+statusText28(r)+'</span></div>'+
 '<ol class="b28path">'+['Tra tồn','Lập nháp','Xác nhận trình','Theo dõi'].map((v,i)=>'<li class="'+(i<=(locked?3:confirm?2:1)?'b28on':'')+'">'+esc(v)+'</li>').join('')+'</ol>'+feedback+details+
 (state==='approved'?deliveryPanel45(r):'')+
 card('Người duyệt',row('','UserRoundCheck',r.approver,explain)+body(buttons(controls.concat(button('requests','Theo dõi hồ sơ','ListChecks','secondary')))))+
 card('Lịch sử · '+id,[...r.log].reverse().map(([desc,dt])=>row('','Clock3',desc,format28(dt))).join(''))+
 '<p class="aNote">Mô phỏng · Hồ sơ chỉ lưu trong thẻ đang mở. Số liệu theo nguồn tại lúc lập nháp.</p>';
}
function liveTotal28(){
 const r=owned29(active29())||get28(page.split('/')[1]);if(!r||!byId('b28qty'))return;
 const qty=byId('b28qty').value.trim(),x=r.x,n=Number(qty),valid=/^[1-9]\d{0,5}$/.test(qty)&&Number.isSafeInteger(n*x.price);
 byId('b28formula').textContent=valid?num(n)+' '+x.unit+' × '+num(x.price)+' đ':'Cần số lượng hợp lệ';
 byId('b28total').textContent=valid?num(n*x.price)+' đ':'—';
 byId('b28warn').innerHTML=valid?info28(esc(available28(x,n))+' Chưa cam kết ngày giao.',!x.available||n>x.stock):'';
}
function process28(a,k,id){
 if(!['save28','prepare28','send28','reply28'].includes(k))return false;
 const r=get28(id);if(!r)return true;
 if(role34()!=='staff'){notice('Chuyển sang Nhân viên kinh doanh để sửa hoặc trình báo giá của Minh.','suite:account');return true}
 const t=active29(),inline=t&&r.task===t.id;
 if(t&&!inline)return true;
 if(k==='prepare28'&&inline&&!byId('b28client')&&['draft','returned'].includes(r.state)){
  if(!r.customer||needsRevision43(r)){modeWork29('edit');notice('Cần bổ sung thông tin trước khi trình.');return true}
  modeWork29('confirm');return true;
 }
 if(k==='send28'){
  if(!['draft','returned'].includes(r.state)||!r.customer||needsRevision43(r)||!(inline?mode29==='confirm':page==='trinh/'+r.id))return true;
  if(storeDeal28({...r,state:'waiting',feedback43:'',revision43:null},'Minh · Xác nhận trình Lan (mô phỏng)')){go(route28(r));notice(r.id+' · Đang chờ Lan duyệt.')}
 }else if(k==='reply28'){
  if(preview34||r.state!=='waiting')return true;
  const revise=(!r.x.available||r.qty>r.x.stock)&&!r.note;
  if(storeDeal28({...r,state:revise?'returned':'approved'},revise?'Lan · Cần bổ sung phương án giao hàng (mẫu)':'Lan · Đã duyệt báo giá nội bộ (mẫu)'))go(route28(r));
 }else if(byId('b28client')&&['draft','returned'].includes(r.state)){
  const customer=id===baseId28?r.customer:byId('b28client').value.trim(),qty=byId('b28qty').value.trim(),note=byId('b28note').value.trim();
  if(!/^[1-9]\d{0,5}$/.test(qty)||!Number.isSafeInteger(+qty*r.x.price)){notice('Nhập số lượng nguyên từ 1 đến 999.999.');byId('b28qty').focus();return true}
  if(k==='prepare28'&&!customer){notice('Bổ sung tên khách hàng trước khi trình.');byId('b28client').focus();return true}
  if(r.qty!==+qty&&note===r.note&&note.startsWith(num(r.qty)+' '+r.x.unit+' × ')){
   notice('Số lượng đã đổi. Cập nhật cả ghi chú chứa phép tính cũ.');byId('b28note').focus();return true;
  }
  if(k==='prepare28'&&needsRevision43({...r,qty:+qty,customer,note})){notice('Cập nhật hồ sơ và ghi chú theo yêu cầu của Lan trước khi trình lại.');byId('b28note').focus();return true}
  const decision36=id===baseId28&&r.qty!==+qty?'edited':r.decision36;
  if(storeDeal28({...r,qty:+qty,customer,note,decision36},'Minh · Lưu nháp '+num(qty)+' '+r.x.unit+' · '+(customer||'Chưa ghi tên khách hàng'))){
   if(k==='prepare28'){if(inline)modeWork29('confirm');else go('trinh/'+id)}
   else{go(route28(r));notice('Đã lưu '+id+' trong thẻ này.')}
  }
 }
 return true;
}
