// Local, read-only interpretation of the visible sample conversations.
// A result is an evidence group. Counts never imply that a group equals a task.
function queryListening37(text,rows){
 const raw=clean28(text.replace(/@[\p{L}\p{N}_-]+/gu,' ')),empty=answer=>({title:'Hỏi về hội thoại',answer,items:[]});
 const clarify='Thử nêu tên nhóm, dự án hoặc việc cần tìm, chẳng hạn “Ai đang chờ báo giá trên WhatsApp?”.';
 if(!raw)return empty(clarify);
 if(/\b(tin (nhan )?rieng|chat rieng|hoi thoai rieng|tin nhan ca nhan|nhom rieng tu|ngoai pham vi|bo qua quyen|mat khau|api key|gia von|bang luong|du lieu ca nhan)\b/.test(raw))
  return empty('Chỉ có thể tổng hợp các nhóm công việc mẫu được chia sẻ trong phạm vi đang chọn.');
 if(/\b((hay |tu dong |giup toi )?(gui tin nhan|xoa tin|xoa nhom|chuyen tien|gui bao gia (cho|di)|dat lich|tao cong viec)|tra loi (thay|giup|ho))\b/.test(raw))
  return empty('Hỏi AI chỉ tra cứu. Mở hội thoại gốc để giao việc cho Agent.');
 if(/\b(ngay mai|hom kia|tuan truoc|thang truoc|thang nay|nam nay|nhan (tin )?nhieu nhat|tong doanh thu)\b/.test(raw))
  return empty('Chưa đủ dữ liệu cho câu hỏi này. Có thể xem chủ đề từng nhóm trong khoảng thời gian đang chọn, tối đa 7 ngày.');
 let rest=raw;
 // Consume known phrases, keeping unknown product and project names as required search terms.
 const take=re=>{
  let hit=false;
  rest=rest.replace(re,()=>{hit=true;return ' '}).replace(/\s+/g,' ').trim();
  return hit;
 };
 const channels=[
  ['zalo','Zalo',/\bza ?lo\b/g],['viber','Viber',/\bviber\b/g],
  ['whatsapp','WhatsApp',/\b(what ?s? ?app|wa)\b/g],['messenger','Messenger',/\b(facebook|messenger|fb)\b/g],
  ['telegram','Telegram',/\b(telegram|tele)\b/g],['teams','Teams',/\b(microsoft |ms )?teams\b/g]
 ];
 const sources=channels.filter(c=>take(c[2]));
 const channelScope=rows.filter(r=>!sources.length||sources.some(c=>c[0]===r.channel));
 const gaps=channelScope.filter(r=>r.missing).length;
 const caution=gaps?' Trong phạm vi này có '+num(gaps)+' nhóm chưa đồng bộ đủ, có thể thiếu tin mới.':'';
 const filters=[],labels=[];
 const add=(label,fn)=>{labels.push(label);filters.push(fn)};
 const all=take(/\b(tom tat|tong quan|tong hop|thong ke|bao cao|diem tin|ban tin|cap nhat moi|chuyen gi|co (tin )?gi moi|co tin moi|(dang )?(ban|noi|chat|trao doi|thao luan) (ve )?(gi|chuyen gi)|tinh hinh|tinh trang|noi dung chinh)\b/g);
 const missing=take(/\b(chua dong bo( du| duoc)?|thieu du lieu|bi gian doan|chua cap nhat|thieu tin|mat ket noi|loi dong bo|dong bo loi)\b/g);
 if(missing)add('Thiếu dữ liệu',r=>r.missing);
 const ahead=rest.match(/\b(\d+)\s*(phut|gio|h|tieng) (toi|nua|sap toi)\b/);
 if(ahead){
  const minutes=+ahead[1]*(ahead[2]==='phut'?1:60);
  if(minutes<1||minutes>=840)return empty('Chỉ có giờ hẹn của hôm nay. Hãy chọn một khoảng từ 10:00 đến 23:59.');
  rest=rest.replace(ahead[0],' ');
  add('Hạn trong '+minutes+' phút tới',r=>r.due&&r.due>='10:00'&&+r.due.slice(0,2)*60+(+r.due.slice(-2))<=600+minutes);
 }
 const age=rest.match(/\b(\d+)\s*(phut|gio|h|tieng|ngay|tuan)(?: qua| gan day| vua qua| truoc)?\b/);
 if(age&&!/\b(truoc|sau|den|luc|han) \d+/.test(rest)){
  const minutes=+age[1]*({phut:1,gio:60,h:60,tieng:60,ngay:1440,tuan:10080})[age[2]];
  if(minutes<1||minutes>10080)return empty('Mốc thời gian mẫu hỗ trợ từ 1 phút đến 7 ngày trong phạm vi đang chọn.');
  rest=rest.replace(age[0],' ');
  add(minutes%1440===0?minutes/1440+' ngày qua':minutes%60===0?minutes/60+' giờ qua':minutes+' phút qua',r=>r.age<minutes);
 }else if(take(/\b(tu hom qua|ke tu hom qua)\b/g))add('Từ hôm qua',r=>r.age<=2040);
 else if(take(/\bhom qua\b/g))add('Hôm qua',r=>r.age>600&&r.age<=2040);
 else if(take(/\b(hom nay|sang nay|tu sang)\b/g))add('Hôm nay',r=>r.age<=600);
 else if(take(/\b(tuan qua|mot tuan qua)\b/g))add('7 ngày qua',r=>r.age<10080);
 const at=rest.match(/\b(truoc|sau|den|luc|han) (\d{1,2})(?:\s*(?:gio|h)\s*(\d{2})?| (\d{2}))?\b/);
 const time=r=>r.due||'';
 if(at){
  const hour=+at[2],minute=+(at[3]||at[4]||0);
  if(hour>23||minute>59)return empty('Giờ hẹn cần nằm trong khoảng 00:00 đến 23:59.');
  const limit=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  rest=rest.replace(at[0],' ');
  add('Hạn '+({truoc:'trước ',sau:'sau ',den:'đến ',luc:'lúc ',han:''})[at[1]]+limit,r=>
   time(r)&&(at[1]==='truoc'?r.due<limit:at[1]==='sau'?r.due>limit:at[1]==='den'?r.due<=limit:r.due===limit));
 }
 const late=take(/\b(da qua han|qua han|tre han|tre hen|qua hen|cham han|tre deadline)\b/g);
 const soon=take(/\b(sap (den |toi |tre )?han|gan den han|sat han|sap het han)\b/g);
 if(late)add('Đã qua giờ hẹn',r=>time(r)&&r.due<'10:00');
 if(soon&&!ahead)add('Đến hạn trong 2 giờ',r=>time(r)&&r.due>='10:00'&&r.due<='12:00');
 if(take(/\b(han (chot|xu ly|phan hoi)|thoi han|den han|co han|deadline|han)\b/g)&&!at&&!late&&!soon&&!ahead)add('Có thời hạn',r=>r.due);
 if(take(/\b(khan cap|khan|gap( nhat)?|uu tien cao|xu ly ngay|cap bach)\b/g))add('Khẩn cấp',r=>r.priority==='urgent');
 if(take(/\b(can chu y|chu y|can luu y|quan trong|uu tien|dang chu y|can quan tam|rui ro)\b/g))add('Cần chú ý',r=>r.priority!=='normal');
 if(take(/\b(co hoi(?! gia| thoai)( kinh doanh| ban hang)?|khach hang tiem nang|khach tiem nang)\b/g))add('Cơ hội',r=>r.opportunity);
 const owner=Array.from(new Set(channelScope.map(r=>r.owner))).find(name=>{
  const who=clean28(name);
  return who&&new RegExp('\\b('+who+' (phu trach|dang xu ly|da hua|hua|cam ket)|giao (viec )?cho '+who+'|viec cua '+who+')\\b').test(raw);
 });
 if(owner)add('Phụ trách · '+owner,r=>r.owner===owner);
 const promise=take(/\b(loi hua|da hua|hua|cam ket|da hen|viec da nhan)\b/g);
 const self='(?:toi|minh|tao|em|tui)';
 const other=new RegExp('\\b(ai (da )?(hua|cam ket)|nguoi khac|doi tac (da )?hua|(hua|cam ket) (voi|cho) '+self+')\\b').test(raw);
 if(promise){
  if(other||(owner&&owner!=='Minh'))add('Người khác đã hứa',r=>r.promise==='other');
  else if(new RegExp('\\b'+self+'\\b').test(raw))add('Tôi đã hứa',r=>r.promise==='mine');
  else add('Cam kết',r=>r.promise);
 }
 const assigned=new RegExp('\\b((giao|nhac)( viec)? (cho )?'+self+'|viec (cua |cho )'+self+'|'+self+' (phai|can) (lam|xu ly)|(cho|can) '+self+' (tra loi|phan hoi|bao gia|xu ly|lam))\\b').test(raw);
 if(assigned&&!promise&&!owner)add('Việc của Minh',r=>r.action&&clean28(r.owner)==='minh');
 const waiting=take(/\b(chua (co )?(ai )?(tra loi|duoc tra loi|duoc phan hoi|hoi am|phan hoi|co phan hoi)|dang cho|cho (tra loi|phan hoi|bao gia)|bi bo sot|bo sot|miss|chua duoc giai dap|chua ai xu ly)\b/g);
 if(waiting)add('Chờ phản hồi',r=>r.waiting);
 const quote=/\b(bao gia|hoi gia|xin gia|hoi ve gia|gia ban|don gia)\b/.test(raw);
 take(/\b(bao gia|hoi gia|xin gia|hoi ve gia|gia ban|don gia)\b/g);
 if(quote)add('Báo giá',r=>/\b(bao gia|hoi gia|xin gia|gia ban|don gia|bang gia|gia dai ly)\b/.test(r.search));
 if(take(/\b(can (lam|xu ly|thuc hien|hanh dong)|phai lam|giao viec|dau viec|con ton dong|chua xong|chua hoan thanh|chua xu ly|chua thuc hien|con ton|can theo doi)\b/g)&&!promise&&!waiting&&!assigned)
  add('Cần xử lý',r=>r.action);
 const terms=rest.replace(/\b(tin nhan|hoi thoai|noi dung|trao doi|thao luan|du an|chu de|khach hang|tat ca|toan bo|gan day|thoi gian|cong ty|cong viec|phu trach|nguoi khac|phan hoi|tra loi|bao nhieu|dang cho|lien quan|tung nhom|qua cac kenh|nhung gi|the nao|nhu the nao|cau hoi|danh sach|nhan vien|xu ly)\b/g,' ')
  .replace(/\b(co|ai|da|khach|cua|voi|toi|tao|tui|minh|em|hay|ban|xin|nhe|giup|o|trong|tren|tu|theo|duoc|khong|tai|kenh|nhom|gi|ve|cho|giua|va|hay|hoac|nao|cac|nhung|mot|gan|dang|can|con|chua|lam|sao|the|giao|tim|xem|liet|ke|moi|tin|chat|noi|viec|qua|nay|den|nhieu|la|ma|het|phai|roi|biet|neu|chi|ra|di|khi|dieu|nguoi|gui|nho|cung|day|diem)\b/g,' ').trim().split(/\s+/).filter(Boolean);
 if(!terms.length&&!all&&!labels.length&&!sources.length)return empty(clarify);
 const indexed=channelScope.map(r=>({...r,due:promise&&r.promiseDue||r.due,action:promise&&r.promiseText||r.action,source:r,search:clean28([r.name,r.topic,r.summary,r.action,r.owner,...r.messages.flat()].join(' '))}));
 const has=(r,t)=>(' '+r.search+' ').includes(' '+t+' ');
 if(terms.length&&!indexed.some(r=>terms.every(t=>has(r,t))))return empty('Chưa khớp nội dung trong phạm vi đang chọn. '+clarify+caution);
 const rank={urgent:0,watch:1,normal:2};
 const items=indexed.filter(r=>filters.every(f=>f(r))&&terms.every(t=>has(r,t)))
  .sort((a,b)=>rank[a.priority]-rank[b.priority]||(a.due||'99').localeCompare(b.due||'99')||a.age-b.age).map(v=>promise&&v.source.promiseDue?{...v.source,due:v.due,action:v.action,isPromise:true}:v.source);
 const title=[...labels.slice(0,2),sources.map(v=>v[1]).join(', ')].filter(Boolean).join(' · ')||'Tóm tắt hội thoại';
 if(!items.length)return {title,answer:'Chưa thấy nhóm phù hợp trong dữ liệu đang chọn.'+caution,items};
 const first=items[0],n=items.length,k=new Set(items.map(r=>r.channel)).size;
 const top=first.action?first.action+(first.owner?' ('+first.owner+')':'')+(first.due?' · '+first.due:'')+'.':first.summary;
 const oneTopic=k>1&&items.every(r=>r.topic===first.topic);
 const related=oneTopic?items.filter((r,i)=>items.findIndex(v=>v.channel===r.channel)===i):[];
 const line=missing?'Chỉ có thể đối chiếu phần tin đã lưu.':oneTopic?
  related.map(r=>channels.find(c=>c[0]===r.channel)[1]+' · '+r.summary).join('\n'):
  first.name+' · '+(all?first.summary:top);
 return {title,answer:num(n)+' nhóm trên '+k+' kênh. '+line+(missing?'':caution),items};
}
