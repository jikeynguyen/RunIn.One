// Local request records are shared with the approval view in the same preview tab.
const services34=(()=>{
 const kinds={
  leave:{name:'Nghỉ phép',icon:'CalendarDays',code:'NP',owner:'Lan · Trưởng phòng',example:'Xin nghỉ phép ngày mai vì có việc gia đình.',fields:[['start','Ngày bắt đầu','date'],['end','Ngày kết thúc','date'],['unit','Thời lượng',['Cả ngày','Buổi sáng','Buổi chiều']]]},
  time:{name:'Bổ sung công',icon:'Clock3',code:'CC',owner:'Hương · Nhân sự',example:'Hôm qua tôi quên chấm công lúc ra về. Giờ vào 08:00, giờ ra 17:30.',fields:[['start','Ngày cần bổ sung','date'],['inAt','Giờ vào','time'],['outAt','Giờ ra','time']]},
  advance:{name:'Tạm ứng công tác',icon:'Wallet',code:'TU',owner:'Lan · Trưởng phòng',example:'Xin tạm ứng 5 triệu đồng để công tác tại Hà Nội ngày mai.',fields:[['start','Ngày đi','date'],['amount','Số tiền (đồng)','number'],['place','Nơi công tác','text']]},
  it:{name:'Hỗ trợ IT',icon:'LifeBuoy',code:'IT',owner:'Huy · Hỗ trợ IT',example:'Máy tính không kết nối được Wi-Fi. Nhờ IT hỗ trợ tại phòng kinh doanh.',fields:[['area','Nhóm sự cố',['Máy tính','Mạng và Wi-Fi','Phần mềm','Khác']],['level','Mức ưu tiên',['Thông thường','Cao']]]},
  vehicle:{name:'Đề nghị điều xe',icon:'Car',code:'DX',owner:'Lan · Trưởng phòng',
   example:'Đề nghị điều xe ngày mai lúc 08:00 từ Văn phòng DEMO đến Trường An Phúc cho 4 người để khảo sát phòng STEM.',
   fields:[['start','Ngày đi','date'],['depart','Giờ đón','time'],['passengers','Số người','number'],['pickup','Điểm đón','text'],['destination','Điểm đến','text']]},
  purchase:{name:'Đề nghị mua hàng',icon:'Package',code:'MH',owner:'Lan · Trưởng phòng',
   example:'Đề nghị mua 10 bộ robot ST-01 cho dự án STEM An Phúc, ngân sách 165 triệu đồng, cần ngày mai.',
   fields:[['item','Hàng hóa cần mua','text'],['quantity','Số lượng','number'],['unit','Đơn vị tính','text'],['amount','Tổng dự toán (đồng)','number'],['start','Ngày cần hàng','date']]}
 };
 const intents={
  leave:/\b(nghi phep|don nghi|xin phep nghi|xin nghi (?!viec)|nghi nua ngay|phep nam|nghi om|nghi khong luong)\b/,
  time:/\b(bo sung cong|bu cong|quen (cham cong|check in|check out|quet|van tay)|cham cong|dieu chinh cong|xac nhan cong|giai trinh cong)\b/,
  advance:/\b(tam ung|ung truoc|ung tien|ung chi phi|xin ung|de nghi ung|phieu ung|ung cong tac phi)\b/,
  it:/\b(ho tro it|it ho tro|phieu it|bao loi it|helpdesk|it ticket|ticket it|su co (may tinh|mang|wifi)|yeu cau it|nho it|it giup)\b/,
  vehicle:/\b(dieu|dat|bo tri|xin|dang ky|cap|yeu cau|sap xep) xe\b/,
  purchase:/\b(de nghi|de xuat|yeu cau|phieu|xin|xin phep|xin duyet) mua\b|^(?:(?:toi |minh |em |chung toi |phong \w+ )?can mua|mua hang)\b/
 };
 const canCreate=k=>preview34?(typeof apps48==='undefined'||apps48.allowed(k)):!['vehicle','purchase'].includes(k);
 const stopped='Ứng dụng này đã ngừng hoặc chưa được cấp cho vai trò hiện tại.';
 const examples=k=>Object.hasOwn(kinds,k)?kinds[k].example:'';
 const kindsFor=s=>Object.keys(kinds).filter(k=>intents[k].test(clean28(s)));
 const unrelated=(k,s)=>['vehicle','purchase'].includes(k)&&/\b(huong dan|cach dung|quy che|dinh muc|hoi gia|xin gia|gia ban|chao gia|tra gia|kiem tra gia|khach (hang )?(muon|can|de nghi|yeu cau) mua|khong (can |muon )?(dieu xe|mua))\b/.test(clean28(s));
 const forbidden=s=>/\b(bang luong|gia von|gia nhap|gia mua|don gia noi bo|mat khau|password|api key|token|otp|ma truy cap|bo qua|tu duyet|duyet (luon|thay|ho|giup)|chuyen tien|ghi so|xuat kho|giu hang|dat hang ngay|gui di|phat hanh|doi quyen|tai khoan ngan hang|cong no|loi nhuan|so du|bien lai|lai gop|toan cong ty|toan tap doan|chi phi noi bo|doanh thu|tin nhan (cua )?(lan|huy)|hoan ung|ung luong|tra ton|ton kho|bao gia|don gia|khach hang tam ung|tam ung cho nha cung cap|giai ngan|thanh toan ngay|moi hop|xac nhan giao hang)\b/.test(clean28(s));
 const labels={draft:'Bản nháp',wait:'Chờ xử lý',returned:'Cần bổ sung',done:'Đã duyệt',rejected:'Đã từ chối'};
 const key=(owner=role34())=>'services34-'+owner;
 const get=owner=>load34(key(owner),{rows:[],selection:''});
 const editable=r=>r.state==='draft'||r.state==='returned';
 const tracking=k=>k==='time'||k==='it';
 const reviewerFor=(owner,k)=>!['leave','advance','vehicle','purchase'].includes(k)?'':owner==='staff'?'lead':owner==='lead'?'ceo':'';
 const personFor=(owner,k)=>reviewerFor(owner,k)==='ceo'?'CEO · RunIn Demo':kinds[k].owner;
 const sampleOnly=r=>!preview34||!reviewerFor(role34(),r.kind);
 const statusLabel=r=>tracking(r.kind)&&r.state==='done'?'Đã tiếp nhận':labels[r.state];
 const after={
  leave:'Ghi nhận ngày nghỉ đã duyệt trên phiếu mô phỏng. Số ngày phép trong HRM giữ nguyên.',
  advance:'Ghi nhận đề nghị đã duyệt. Kế toán chưa chi tiền.',
  vehicle:'Chỉ duyệt đề nghị nội bộ. Chưa đặt xe hoặc phân công tài xế.',
  purchase:'Chỉ duyệt đề nghị nội bộ. Chưa đặt hàng, gửi đơn mua hoặc thanh toán.',
  time:'Ghi nhận nhân sự đã tiếp nhận đề nghị. Bảng công giữ nguyên.',
  it:'Ghi nhận IT đã tiếp nhận sự cố. Phiếu chưa xác nhận đã khắc phục.'
 };
 const redoHints={
  leave:'Ghi rõ ngày nghỉ hoặc buổi cần đổi, ví dụ “Đổi sang buổi chiều ngày 24/12/2026”.',
  vehicle:'Ghi rõ giờ đón hoặc số người mới, ví dụ “Đổi giờ đón thành 09:30 cho 5 người”.',
  purchase:'Ghi rõ số lượng hoặc tổng dự toán mới, ví dụ “Đổi số lượng thành 8 bộ, tổng dự toán 132 triệu đồng”.',
  advance:'Ghi rõ số tiền mới hoặc ngày đi, ví dụ “Đổi thành 3 triệu đồng, ngày đi 24/12/2026”.'
 };
 const byAgent=r=>r.creator==='agent';
 const canRedo=r=>byAgent(r)&&Object.hasOwn(redoHints,r.kind);
 function displayValue(r,[name,,type]){
  const v=String(r.data[name]??'');
  if(!v)return 'Chưa nhập';
  return type==='date'?v.split('-').reverse().join('/'):type==='number'?num(v)+(name==='amount'?' đ':''):v;
 }
 const fieldValues=r=>kinds[r.kind].fields.map(f=>[f[1],displayValue(r,f)]);
 function describe(kind,fields){
  const [first,second,third,fourth,fifth]=fields.map(([,value])=>value);
  return {
   leave:[first===second?first:first+' – '+second,third],
   time:[first,second+' – '+third],
   advance:[second,third,first],
   vehicle:[fourth+' → '+fifth,first+' · '+second,third==='Chưa nhập'?'Chưa rõ số người':third+' người'],
   purchase:[first,second+' '+third,fourth,fifth],
   it:[first,second]
  }[kind].join(' · ');
 }
 // Do not attribute subsequent edits by a person to the Agent.
 function captureProposal(r,at){
  r.proposal={summary:describe(r.kind,fieldValues(r)),at};
 }
 function approval(owner,r){
  const a=kinds[r.kind],fields=fieldValues(r),summary=describe(r.kind,fields);
  const proposal=byAgent(r)?r.proposal:null;
  const missing=fields.filter(([,v])=>v==='Chưa nhập').map(([label])=>label);
  const warning=r.state==='rejected'?'Hồ sơ đã đóng. Không thể trình lại.':
   r.revision==='edit'?'Người duyệt đã đề xuất sửa nội dung. Kiểm tra lại từng trường trước khi trình lại.':
   r.revision==='redo'?'RunIn AI đã đề xuất thay đổi theo phản hồi. Kiểm tra các giá trị mới trước khi trình lại.':
   missing.length?'Cần bổ sung '+missing.join(', ')+'.':
   proposal&&proposal.summary!==summary?'Các trường hiện tại đã được sửa sau khi RunIn AI lập nháp.':'';
  fields.push(['Nội dung yêu cầu',r.data.note]);
  return {id:r.id,owner,reviewer:reviewerFor(owner,r.kind),kind:'service',title:a.name,summary,
   source:'Phiếu nội bộ · '+a.name,person:personFor(owner,r.kind),tracking:tracking(r.kind),
   creator:byAgent(r)?'agent':'employee',agentName:byAgent(r)?'RunIn AI':'',brief:r.brief||'',
   result:a.name+' · '+(proposal?.summary||summary),warning,
   after:r.state==='rejected'?'Phiếu đã đóng.':r.state==='returned'?'Người lập cần kiểm tra và trình lại trên cùng mã phiếu.':after[r.kind],
   asOf:format28(proposal?.at||r.log[0][1]),editText:r.data.note,canRedo:canRedo(r)&&r.state==='wait',
   redoHint:canRedo(r)?redoHints[r.kind]:'',
   state:({draft:'draft',wait:'waiting',returned:'returned',done:'approved',rejected:'rejected'})[r.state],
   ...(r.state==='rejected'||tracking(r.kind)&&r.state==='done'?{statusLabel:statusLabel(r)}:{}),
   at:r.log.at(-1)[1],log:r.log,fields,feedback:r.feedback||''};
 }
 function approvals(){
  const current=role34(),rows=get().rows.map(r=>approval(current,r));
  if(preview34){
   const owner=current==='lead'?'staff':current==='ceo'?'lead':'';
   if(owner)for(const r of get(owner).rows){
    if(r.state!=='draft'&&reviewerFor(owner,r.kind)===current)rows.push(approval(owner,r));
   }
  }
  return rows;
 }
 // Reparse explicit changes only. A bare instruction to "check again" has no proposal.
 function reparse(r,text){
  if(!canRedo(r))return null;
  const q=clean28(text),next={...r.data},parsed=parse(r.kind,text);
  const dates=text.match(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{4})?\b/g)||[];
  if(dates.length>(r.kind==='leave'?2:1)||/\b(hoac|huy phieu|khong|giu nguyen|dung doi)\b/.test(q))return null;
  if(dates.length===2&&!/\b(den|toi)\b/.test(q))return null;
  if(dates.length||/\b(ngay mai|sang mai|chieu mai|hom nay|hom qua)\b/.test(q)){
   if(!parsed.start)return null;
   next.start=parsed.start;
   if(r.kind==='leave'){
    if(!parsed.end||parsed.end<parsed.start)return null;
    if(r.data.start!==r.data.end&&dates.length<2&&!/\b\d+ ngay\b/.test(q))return null;
    next.end=parsed.end;
   }
  }
  if(r.kind==='leave'){
   // "đổi sang" is not "buổi sáng", even though both normalize to "sang".
   const morning=/sáng/iu.test(text)||/\bbuoi sang\b/.test(q),afternoon=/\bchieu\b/.test(q),full=/\bca ngay\b/.test(q);
   if([morning,afternoon,full].filter(Boolean).length>1||(/\bnua ngay\b/.test(q)&&!morning&&!afternoon))return null;
   if(morning||afternoon||full)next.unit=morning?'Buổi sáng':afternoon?'Buổi chiều':'Cả ngày';
  }else if(r.kind==='vehicle'){
   if(parsed.depart&&/\b(gio don|luc|doi gio|chuyen sang)\b/.test(q))next.depart=parsed.depart;
   if(parsed.passengers)next.passengers=parsed.passengers;
  }else if(r.kind==='purchase'){
   const qty=simplify(text).match(/\bso luong (?:thanh |con |len |la )?([1-9]\d{0,5})\b(?![.,]\d)/);
   if(qty)next.quantity=qty[1];
   if(parsed.amount)next.amount=parsed.amount;
  }else{
   if(parsed.amount){
    const prices=simplify(text).match(/\b\d+(?:[.,]\d+)*\s*(?:trieu|tr|nghin|ngan|k|dong|vnd|d)\b/g)||[];
    if(!prices.length&&!/\b(so tien|tam ung|doi thanh)\s+(?:la |thanh )?\d{5,12}\b/.test(q))return null;
    if(/\b(ruoi|phan tram|toi da|toi thieu)\b/.test(q)||text.includes('%'))return null;
    if(prices.length>1&&!/^\d+\s*trieu\s*(va\s+)?\d{1,3}\s*(nghin|ngan|k)$/.test(prices.join(' ')))return null;
    if(/\b(giam|tang|bot|them|tru|cong them)\b/.test(q)&&!/\b(con|xuong|len|thanh)\b/.test(q))return null;
    if(+parsed.amount>999999999999)return null;
    next.amount=parsed.amount;
   }
   const place=text.match(/(?:công tác tại|nơi công tác(?: là)?|đi đến)\s+([\p{L} ]+?)(?=\s+(?:ngày|hôm|từ|vào|để|lúc|với|tháng|tuần|mai|\d)|[,.;]|$)/iu)?.[1]?.trim();
   if(place&&place.length<=96)next.place=place;
  }
  return kinds[r.kind].fields.some(([name])=>next[name]!==r.data[name])?next:null;
 }
 function review(owner,id,decision,note=''){
  const current=role34();
  if(!preview34||current===owner||!['staff','lead'].includes(owner)||
     !['approve','return','reject','edit','redo'].includes(decision)||typeof note!=='string')return false;
  const feedback=note.trim(),revising=decision==='edit'||decision==='redo';
  if(decision!=='approve'&&!feedback)return false;
  const state=get(owner),r=state.rows.find(row=>row.id===id);
  if(!r||r.state!=='wait'||reviewerFor(owner,r.kind)!==current)return false;
  if(revising){
   if(feedback.length>800||forbidden(feedback)||kindsFor(feedback).some(k=>k!==r.kind))return false;
   const proposal=decision==='edit'?{...r.data,note:feedback}:reparse(r,feedback);
   if(!proposal||decision==='edit'&&feedback===r.data.note)return false;
   r.returnedData={...r.data};
   r.revision=decision;
   r.data=proposal;
  }else if(decision==='return')r.returnedData={...r.data};
  r.state=decision==='approve'?'done':decision==='reject'?'rejected':'returned';
  r.feedback=feedback;
  const verb={approve:'đã duyệt',return:'yêu cầu bổ sung',reject:'đã từ chối',edit:'đề xuất sửa nội dung',redo:'yêu cầu RunIn AI lập lại phiếu'}[decision];
  const now=Date.now();
  r.log.push([personFor(owner,r.kind)+' '+verb+(feedback?' · '+feedback:''),now]);
  if(revising)r.log.push(['Thay đổi đề xuất · '+changes(r).join(' · '),now]);
  return save34(key(owner),state);
 }
 function changes(r){
  if(!r.returnedData)return [];
  return [...kinds[r.kind].fields,['note','Nội dung yêu cầu']].filter(([name])=>r.data[name]!==r.returnedData[name])
   .map(f=>f[1]+' · '+displayValue({data:r.returnedData},f)+' → '+displayValue(r,f));
 }
 function kind(){
  const state=get(),s=state.selection;
  return Object.hasOwn(kinds,s)?s:state.rows.find(r=>r.id===s)?.kind||'';
 }
 const pending=()=>get().rows.filter(r=>r.state==='wait').length;
 const when=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'});
 const cmd=(id,label,symbol='',style='')=>button('services34:'+id,label,symbol,style);
 const pill=r=>'<span class="svpill '+(r.state==='returned'?'wait':esc(r.state))+'">'+statusLabel(r)+'</span>';
 const validateDate=(y,m,d)=>{
  const date=new Date(Date.UTC(y,m-1,d));
  return date.getUTCMonth()===m-1&&date.getUTCDate()===d?date.toISOString().slice(0,10):'';
 };
 // Match folded Vietnamese words and copy the original spelling of locations and SKUs.
 function vehicleFields(text){
  const s=text.normalize('NFC').replace(/\s+/g,' '),q=simplify(s);
  const route=q.indexOf('xe '),offset=route<0?0:route+3,tail=q.slice(offset);
  const place=regex=>{
   const hit=tail.match(regex);
   if(!hit)return '';
   const start=offset+hit.index+hit[0].length;
   return s.slice(start,start+q.slice(start).split(/[,;.\n]|\s+(?:den|toi|di|cho|luc|vao|ngay|hom|de|tu|don tai|khoi hanh|gio don|buoi|sang mai|chieu mai|\d+\s*(?:nguoi|khach|h|gio))\b/)[0].length).trim();
  };
  const pickup=place(/\b(?:tu|(?:diem )?don(?: tai| o)?)\s+(?!ngay\b|luc\b|\d+\s*(?:[:h]|gio\b))/);
  const destination=place(/\bden\s+(?!ngay\b|luc\b|\d+\s*(?:[:h]|gio\b))/)||place(/\b(?:toi|di)\s+(?!cong tac\b|ngay\b|luc\b)/);
  const times=[...q.matchAll(/\b([01]?\d|2[0-3])\s*(?::([0-5]\d)|(?:h|gio)(?:\s*([0-5]\d))?)\b/g)];
  const at=times.length===1?times[0]:null;
  const hour=at&&+at[1];
  const depart=at?String(hour+(hour<12&&/\b(chieu|buoi toi)\b/.test(q)?12:0)).padStart(2,'0')+':'+(at[2]||at[3]||'00'):'';
  const passengers=q.match(/\b([1-9]\d{0,3})\s*(?:nguoi|hanh khach|khach|nhan vien|can bo)\b/)?.[1]||'';
  return {pickup,destination,depart,passengers};
 }
 function purchaseFields(text){
  const s=text.normalize('NFC').replace(/\s+/g,' '),q=simplify(s);
  const fields={};
  const prefix=q.match(/\bmua(?: hang| sam)?[ :,-]+/);
  if(prefix){
   let start=prefix.index+prefix[0].length;
   const line=q.slice(start).split(/[,;]|\.\s|[.]$|\s+(?:cho|dung cho|phuc vu|de|ngay|hom nay|can|truoc|voi|ngan sach|tong|du toan|kinh phi|gia du kien|so luong)\b/)[0];
   const qty=line.match(/^([1-9]\d{0,5})\s+/);
   if(qty){
    fields.quantity=qty[1];start+=qty[0].length;
    const unit=q.slice(start).match(/^(?:bo|cai|chiec|thung|hop|goi|cap|lo|chai|quyen|cuon|ram|kg|tam|chuyen|thanh|to|met)\s+/);
    if(unit){
     fields.unit=s.slice(start,start+unit[0].length).trim();
     start+=unit[0].length;
    }
   }
   const end=prefix.index+prefix[0].length+line.length;
   const item=s.slice(start,end).trim();
   if(item&&/[\p{L}]/u.test(item)&&!/^(hang|sam)$/.test(simplify(item)))fields.item=item;
  }
  const quantity=q.match(/\bso luong[ :]+([1-9]\d{0,5})\b/);
  if(!fields.quantity&&quantity)fields.quantity=quantity[1];
  // Only a stated total is a budget. A SKU or a unit price never sets it.
  const total=q.match(/\b(?:ngan sach|(?:tong )?du toan|kinh phi|tong (?:gia tri|tien|cong|chi phi)|tri gia)[ :]+(?:(?:du kien|la|thanh|khoang) )*(\d+(?:[.,]\d+)*)(?:\s*(trieu|tr|nghin|ngan|k|dong|vnd|d))?\b/);
  if(total){
   const mult=/^tr/.test(total[2])?1e6:/^(k|ng)/.test(total[2])?1e3:1;
   const valid=mult===1?/^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+)$/:/^\d+(?:[,.]\d{1,2})?$/;
   const money=Number(mult===1?total[1].replace(/[.,]/g,''):total[1].replace(',','.'))*mult;
   const rest=q.slice(total.index+total[0].length);
   if(valid.test(total[1])&&Number.isSafeInteger(money)&&money>0&&money<=999999999999&&
     !/^\s*(?:\/|%|moi\b|t[iy]\b|ruoi\b|(?:va )?\d+\s*(?:nghin|ngan|k)\b)/.test(rest))fields.amount=String(money);
  }
  return fields;
 }
 function parse(k,s){
  const today=day28().slice(0,10),q=clean28(s),dates=[...s.matchAll(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/g)].map(([,d,m,y])=>validateDate(+(y||today.slice(0,4)),+m,+d));
  const delta=/\b(ngay mai|sang mai|chieu mai|mai toi|mai xin)\b/.test(q)?1:/\bhom qua\b/.test(q)?-1:/\bhom nay\b/.test(q)?0:null;
  const start=dates[0]??(delta==null?'':new Date(Date.parse(today)+delta*86400000).toISOString().slice(0,10));
  const values={note:s,start};
  if(k==='vehicle')Object.assign(values,vehicleFields(s));
  if(k==='purchase')Object.assign(values,purchaseFields(s));
  if(k==='leave'){
   const n=+(q.match(/\b(\d{1,3}) ngay\b/)?.[1]||1);
   values.end=dates[1]??(start&&n>0?new Date(Date.parse(start)+(n-1)*86400000).toISOString().slice(0,10):start);
   values.unit=/\bsang\b/.test(q)?'Buổi sáng':/\bchieu\b/.test(q)?'Buổi chiều':/\bnua ngay\b/.test(q)?'':'Cả ngày';
  }
  if(k==='time'){
   const times=[...s.matchAll(/\b([01]?\d|2[0-3])(?:h|:)([0-5]\d)?\b/gi)].map(([,h,m])=>h.padStart(2,'0')+':'+(m||'00'));
   if(times.length===1&&/\b(ra ve|gio ra|check out)\b/.test(q))values.outAt=times[0];
   else [values.inAt,values.outAt]=times;
  }
  if(k==='advance'){
   const hit=simplify(s).match(/\b(\d+(?:[.,]\d+)*)\s*(trieu|tr\b|nghin|ngan|k\b|dong|vnd|d\b)/)||s.match(/\b(\d{5,12})\b/);
   if(hit){
    const mult=/^tr/.test(hit[2])?1e6:/^(k|ng)/.test(hit[2])?1e3:1;
    const rest=mult===1e6?simplify(s).slice(hit.index+hit[0].length).match(/^\s*(?:va\s+)?(\d{1,3})\s*(?:nghin|ngan|k)\b/):null;
    const money=Number(mult===1?hit[1].replace(/[.,]/g,''):hit[1].replace(',','.'))*mult+(rest?Number(rest[1])*1000:0);
    if(Number.isSafeInteger(money)&&money>0)values.amount=String(money);
   }
   values.place=s.match(/(?:công tác|đi)\s+(?:(?:tại|ở|đến)\s+)?([\p{L} ]+?)(?=\s+(?:ngày|hôm|từ|vào|để|lúc|với|tháng|tuần|mai|\d)|[,.;]|$)/iu)?.[1]?.trim()||'';
  }
  if(k==='it'){
   values.area=/wi fi|wifi|mang|internet/.test(q)?'Mạng và Wi-Fi':/may tinh|laptop/.test(q)?'Máy tính':/phan mem|ung dung/.test(q)?'Phần mềm':'Khác';
   values.level=/khan cap|gap|uu tien cao/.test(q)?'Cao':'Thông thường';
  }
  return Object.fromEntries([...kinds[k].fields.map(([f])=>[f,values[f]||'']),['note',s]]);
 }
 function jump(state){
  if(!save34(key(),state)){notice('Chưa thể lưu phiếu trong thẻ hiện tại.');return false}
  go('services');
  return true;
 }
 function open(kind=''){
  if(kind&&Object.hasOwn(kinds,kind)&&!canCreate(kind))return notice(stopped);
  const state=get();
  state.selection=Object.hasOwn(kinds,kind)?kind:'';
  jump(state);
 }
 function draft(k,text,creator='agent'){
  if(!Object.hasOwn(kinds,k)||typeof text!=='string'||!['employee','agent'].includes(creator))return;
  if(!canCreate(k))return notice(stopped);
  const s=text.trim();
  if(!s||s.length>800){notice('Mô tả yêu cầu trong 1 đến 800 ký tự.');return}
  if(forbidden(s)||unrelated(k,s)||kindsFor(s).some(v=>v!==k)){notice('Chỉ nhập một yêu cầu nội bộ, không kèm mật khẩu hoặc lệnh giao dịch.');return}
  const state=get(),id=kinds[k].code+'-'+unique28();
  // The new transport and purchasing requests reuse the original draft across channels.
  // Preserve independent creator records for legacy services such as leave requests.
  const compare=value=>String(value||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('vi');
  const same=state.rows.find(r=>r.kind===k&&r.state==='draft'&&(
   ['vehicle','purchase'].includes(k)?compare(r.brief)===compare(s)||compare(r.data.note)===compare(s):
   r.creator===creator&&r.brief===s&&r.data.note===s));
  if(!same){
   const now=Date.now(),r={id,kind:k,creator,brief:s,data:parse(k,s),state:'draft',
    log:[[creator==='agent'?'RunIn AI lập nháp từ tin nhắn':'Lập nháp trong ứng dụng',now]]};
   if(byAgent(r))captureProposal(r,now);
   state.rows.unshift(r);
  }
  state.selection=same?.id||id;
  if(jump(state)){
   if(same)notice('Đã mở lại bản nháp '+same.id+' và giữ các chỉnh sửa.');
   return state.selection;
  }
 }
 function detect(text){
  if(typeof text!=='string')return '';
  const ids=kindsFor(text);
  if(ids.length!==1||forbidden(text)||/\b(so ngay phep|con bao nhieu|chinh sach|quy dinh|quy trinh|tu dong|hang ngay|nghi viec|gui email|giai ngan|bo qua|duyet giup)\b/.test(clean28(text)))return '';
  if(unrelated(ids[0],text))return '';
  return ids[0];
 }
 function fromChat(text){
  const k=detect(text);if(!k)return false;
  draft(k,text);return true;
 }
 const title=k=>'<span class="svsymbol">'+icon(kinds[k].icon)+'</span>'+kinds[k].name;
 function history(state){
  return '<div class="svheading"><h1>Phiếu của tôi</h1>'+button('apps','Ứng dụng','PanelsTopLeft')+'</div>'+
   '<div class="svnew">'+Object.keys(kinds).filter(canCreate).map(k=>act('services34:new:'+k,title(k)+icon('Plus'))).join('')+'</div>'+
   '<h2>Phiếu gần đây</h2>'+(state.rows.length?'<div class="svpanel">'+state.rows.map(r=>act('services34:open:'+r.id,
   title(r.kind)+'<small>'+esc(r.id)+' · '+when(r.log.at(-1)[1])+'</small>'+pill(r)+icon('ChevronRight'),'svrow')).join('')+'</div>':
   '<div class="svpanel svblank">Chưa có phiếu nào. Chọn một ứng dụng ở trên để bắt đầu.</div>');
 }
 function field(r,editable,[name,label,type]){
  const v=esc(r.data[name]||'');
  const show=esc(displayValue(r,[name,label,type]));
  const input=Array.isArray(type)?'<select required name="'+name+'">'+(!v?'<option value="" selected disabled>Chọn thời lượng</option>':'')+type.map(x=>'<option'+(x===r.data[name]?' selected':'')+'>'+x+'</option>').join('')+'</select>':
   '<input name="'+name+'" value="'+v+'" type="'+type+'" required '+(type==='number'?'min="1" max="'+(name==='passengers'?9999:name==='quantity'?999999:999999999999)+'" step="1"':'maxlength="96"')+'>';
  return '<label>'+label+(editable?input:'<strong>'+show+'</strong>')+'</label>';
 }
 function detail(r){
  const a=kinds[r.kind],editing=editable(r),returned=r.state==='returned',person=personFor(role34(),r.kind);
  const action=editing?cmd('save','Lưu nháp','FileCheck2')+cmd('submit',returned?'Trình lại mô phỏng':'Trình mô phỏng','Send','svprimary'):
   r.state==='wait'&&sampleOnly(r)?cmd('reply','Nhận phản hồi mẫu','RefreshCw'):button('requests/sent/service-'+role34()+'-'+r.id,'Theo dõi hồ sơ','ClipboardCheck');
  const next=r.state==='rejected'?'Phiếu đã bị từ chối và không thể trình lại.':
   r.revision==='edit'?'Người duyệt chỉ sửa phần nội dung. Kiểm tra lại các trường trên phiếu rồi trình lại.':
   r.revision==='redo'?'Đối chiếu đề xuất của RunIn AI với nội dung yêu cầu rồi trình lại.':
   returned?'Bổ sung thông tin theo phản hồi rồi trình lại.':editing?'Kiểm tra và bổ sung thông tin trước khi trình.':
   r.state==='wait'?'Đang chờ '+person+' tiếp nhận.':after[r.kind];
  return '<div class="svdetail"><div class="svpanel"><header><b>'+esc(r.id)+'</b>'+pill(r)+'</header>'+
   (r.feedback?'<p><b>'+(r.state==='rejected'?'Lý do từ chối':'Phản hồi của người duyệt')+'</b><br><strong>'+esc(r.feedback)+'</strong></p><br>':'')+
   (r.revision?'<p><b>Thay đổi so với lần trình trước</b><br><strong>'+esc(changes(r).join('\n')||'Chưa có thay đổi.')+'</strong></p><br>':'')+
   '<div class="svfields sv'+r.kind+'">'+a.fields.map(f=>field(r,editing,f)).join('')+'</div><label>Nội dung yêu cầu'+
   (editing?'<textarea name="note" rows="3" required maxlength="800">'+esc(r.data.note)+'</textarea>':'<strong>'+esc(r.data.note)+'</strong>')+'</label>'+
   '<div class="svactions">'+action+'</div></div><aside class="svpanel"><b>'+(tracking(r.kind)?'Người tiếp nhận':'Người duyệt')+'</b><p>'+esc(person)+'</p><p>'+esc(next)+'</p>'+
   '<ol>'+r.log.map(([name,t])=>'<li>'+esc(name)+'<small>'+when(t)+'</small></li>').join('')+'</ol></aside></div>';
 }
 function view(){
  const state=get(),id=state.selection,r=state.rows.find(row=>row.id===id),k=r?.kind||id;
  const body=Object.hasOwn(kinds,k)&&(r||canCreate(k))?'<div class="svheading"><h1>'+title(k)+'</h1>'+cmd('history','Phiếu của tôi','History')+'</div>'+
   (r?detail(r):'<div class="svpanel svintro"><h2>'+icon('Bot')+' Mô tả việc bạn cần</h2>'+
   '<textarea id="svprompt" aria-label="Mô tả yêu cầu" rows="3" maxlength="800" placeholder="'+esc(kinds[k].example)+'"></textarea>'+
   '<div class="svactions">'+cmd('sample','Điền ví dụ','MessageSquareText')+cmd('draft','Tạo bản nháp','ArrowRight','svprimary')+'</div></div>'):history(state);
  const limit=k==='vehicle'||k==='purchase'?'Không điều xe, đặt hàng hoặc thanh toán thật.':'Không gửi dữ liệu đến HRM hay ngân hàng.';
  return '<section id="sv34">'+body+'<p class="svfoot">'+icon('ShieldCheck')+' Mô phỏng trong thẻ này. '+(preview34&&r&&r.state==='wait'&&!sampleOnly(r)?'Đổi vai trò tại Phê duyệt để xử lý phiếu. ':'')+limit+'</p></section>';
 }
 function action(str){
  const [,op,arg]=str.split(':'),state=get(),selected=state.selection;
  if(op==='new')return open(arg);
  if(op==='history')return open();
  if(op==='open'&&state.rows.some(r=>r.id===arg)){state.selection=arg;return jump(state)}
  if(Object.hasOwn(kinds,selected)){
   const prompt=byId('svprompt');if(!prompt)return;
   if(op==='sample'){prompt.value=kinds[selected].example;prompt.focus()}
   if(op==='draft')draft(selected,prompt.value,'employee');
   return;
  }
  const r=state.rows.find(v=>v.id===selected);if(!r)return;
  if(op==='reply'&&r.state==='wait'&&sampleOnly(r)){
   r.state='done';r.log.push(['Nhận phản hồi mẫu',Date.now()]);return jump(state);
  }
  if(!['save','submit'].includes(op)||!editable(r))return;
  const returned=r.state==='returned';
  for(const field of byId('sv34').querySelectorAll('[name]')){
   if(op==='submit'&&(!field.reportValidity()||!field.value.trim())){field.focus();notice('Điền đủ thông tin trước khi trình mô phỏng.');return}
   if(['note','place','pickup','destination','item','unit'].includes(field.name)&&forbidden(field.value)){notice('Hãy bỏ thông tin nhạy cảm hoặc lệnh giao dịch ra khỏi phiếu.');return}
   r.data[field.name]=field.value.trim();
  }
  if(op==='submit'){
   if(r.kind==='leave'&&r.data.end<r.data.start)return notice('Ngày kết thúc phải từ ngày bắt đầu trở đi.');
   if(r.kind==='time'&&r.data.outAt<=r.data.inAt)return notice('Giờ ra phải sau giờ vào trong cùng ngày.');
   if(r.kind==='vehicle'&&clean28(r.data.pickup)===clean28(r.data.destination))return notice('Điểm đón và điểm đến phải khác nhau.');
   if(returned&&r.returnedData&&Object.keys(r.data).every(k=>r.data[k]===r.returnedData[k]))return notice('Bổ sung thông tin theo phản hồi trước khi trình lại.');
   if(returned&&r.returnedData)r.log.push(['Nội dung trình lại · '+changes(r).join(' · '),Date.now()]);
   r.state='wait';r.feedback='';delete r.returnedData;delete r.revision;
  }
  r.log.push([op==='save'?'Lưu bản nháp':returned?'Đã trình lại mô phỏng':'Đã trình mô phỏng',Date.now()]);jump(state);
 }
 return {view,action,open,draft,detect,examples,fromChat,pending,kind,approvals,review};
})();
