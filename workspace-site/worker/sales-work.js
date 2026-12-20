// A task keeps its original brief, its Agent turns and its approval reference.
const task29=id=>tasks.find(t=>t.id===id);
// Keep the complete session snapshot, but hide staff-only plans from the other preview roles.
const visibleTasks29=()=>goal47.isLocal()?tasks:tasks.filter(t=>!t.goal47);
const workRoute29=t=>'viec/'+t.id;
const active29=()=>page.startsWith('viec/')?task29(page.slice(5)):null;
const latest29=t=>t&&runs.find(r=>r.task===t.id);
const owned29=t=>t&&records28.find(r=>r.task===t.id);
const byRecord29=r=>r&&task29(r.task);

let mode29='',initial29=false,storeWarning29=false;
const lanes29=[
 ['mine','Cần tôi xử lý','CircleAlert','Chưa có việc cần quyết định hoặc sắp đến hạn.'],
 ['agent','Agent đang làm','Bot','Chưa có Agent nào đang xử lý công việc.'],
 ['wait','Đang chờ','Clock3','Chưa có việc nào đang chờ phản hồi.'],
 ['later','Việc khác','ListTodo',''],['done','Đã hoàn thành','CircleCheck','']
];
function register29(t){
 names.set(workRoute29(t),t.title);
 return t;
}
function makeTask29(data){
 const t=register29({id:'cv-'+unique28(),done:false,project:'Kinh doanh',due:'',docs:[],created:Date.now(),...data});
 tasks.push(t);return t;
}
function fromRecord29(r){
 const t=makeTask29({id:'hs-'+r.id,title:'Báo giá '+num(r.qty)+' '+r.x.name,project:r.customer||'Kinh doanh',product:r.x.sku,qty:r.qty,customer:r.customer,
 brief:'Chuẩn bị báo giá '+num(r.qty)+' '+r.x.unit+' '+r.x.name+(r.customer?' cho '+r.customer:'')+' để trình nội bộ.',created:r.log[0]?.[1]||Date.now(),
 docs:[[r.priceLabel,r.x.sku+' · '+r.x.name+' · '+num(r.x.price)+' đ/'+r.x.unit+' trước VAT.',r.asOf]]});
 r.task=t.id;return t;
}
function workSnapshot29(){
 return {tasks:tasks.filter(t=>t.id),runs:runs.filter(r=>r.task).map(({timer,...r})=>r)};
}
function remember29(){
 if(!initial29&&!persist28(records28)&&!storeWarning29){
  storeWarning29=true;notice('Thẻ này chưa lưu được lịch sử. Hãy giữ trang đang mở.');
 }
}
// This local illustration uses the same inventory and sales plan as the chat.
function seedApproval44(){
 const id='BG-STEM-003';
 if(get28(id)||task29('stem-robot-44'))return;
 const x=sample28.items.find(item=>item.sku==='ST-01');
 const customer='THCS Sao Khuê',qty=30;
 const brief='Lập báo giá '+qty+' bộ ST-01 cho '+customer;
 const t=makeTask29({id:'stem-robot-44',projectId:'sao-khue',project:'STEM Sao Khuê',
  title:'Báo giá bộ thực hành robot STEM',due:'16:30',brief,customer,qty,product:x.sku,
  created:Date.now()-25*60000,docs:[[sample28.label,x.sku+' · '+x.name+' · Kho '+x.store,sample28.asOf]]});
 const run=newRun(brief,'sales',null,23,null,t.id);
 const r={id,task:t.id,source:sample28.id,sourceName:sample28.label,asOf:sample28.asOf,priceLabel:sample28.priceLabel,
  x,qty,customer,approver:owner28,state:'waiting',note:'Đề nghị kiểm tra phương án giao theo tồn kho.',
  log:[['Agent · Lập nháp từ kết quả tra kho',run.created],['Minh · Xác nhận trình Lan (mô phỏng)',Date.now()-12*60000]]};
 r.origin44=quoteOrigin44(r,run);
 run.plan.record=id;
 records28.push(r);register28(r);
}
function init29(){
 initial29=true;
 const saved=readStore28(),work=saved.owner==='minh.kd'&&saved.v===1?saved.work:null;
 const feedback=['Trường An Phúc muốn xác nhận loại bút phù hợp với thiết bị đang dùng.','Bệnh viện Bình Minh cần biết khi nào có thể giao đủ 200 kiosk.','Trường Hòa An đề nghị gửi kèm hướng dẫn sử dụng máy tính bảng.'];
 const specs=[
  {id:'binh-minh',title:'Báo giá 200 kiosk Bình Minh',due:'11:00',project:'Kiosk Bình Minh',brief:inbox.find(m=>m.id==='bao-gia').text,customer:'Bệnh viện Bình Minh',product:'kiosk tiếp đón',qty:200,
   docs:[['Biên bản họp Bình Minh','Dự án 200 kiosk, báo giá theo từng đợt. Lan kiểm tra trước khi gửi cho khách. Chưa chốt lịch giao.','09:30'],['Bảng giá kiosk','100.000.000 đ/chiếc trước VAT. Phí lắp đặt dự kiến 2.500.000 đ mỗi kiosk, tính riêng.',sample28.asOf]]},
  {id:'khao-sat',due:'13:30',project:'Khảo sát phòng STEM',brief:inbox.find(m=>m.id==='khao-sat').text,docs:[['Lịch khảo sát','14:00 hôm nay · Trao đổi với Huy về mặt bằng, điện và hạ tầng mạng.','08:20'],['Mẫu kiểm kê','Ghi số lượng, vị trí và tình trạng thiết bị dùng lại được.','08:20']]},
  {id:'phan-hoi',due:'16:30',project:'Kinh doanh',brief:'Tổng hợp phản hồi trong ngày và đề xuất bước tiếp theo cho từng khách hàng.',docs:feedback.map((v,i)=>[['Trường An Phúc','Bệnh viện Bình Minh','Trường Hòa An'][i],v,'09:'+(10+i*5)])},
  {id:'an-phuc',title:'Báo giá 10 bút cảm ứng',due:'15:00',project:'Trường An Phúc',customer:'Trường An Phúc',qty:10,product:'bút cảm ứng',choice:true,
   brief:'Kiểm tra tồn kho và lập báo giá 10 bút cảm ứng cho Trường An Phúc. Khách chưa ghi rõ loại thiết bị sử dụng.',
   docs:[['Yêu cầu thiết bị An Phúc','10 bút cảm ứng. Chưa xác nhận dùng cho máy tính bảng hay màn hình tương tác.','09:10'],['Phiếu khảo sát phòng học','Phòng học có máy tính bảng và màn hình tương tác. Cần chọn loại bút tương thích.','08:45']]},
  {id:'hoa-an',title:'Báo giá máy tính bảng',due:'17:00',project:'Trường Hòa An',customer:'Trường Hòa An',qty:10,product:'máy tính bảng 10 inch',
   brief:'Lập báo giá 10 máy tính bảng 10 inch và gửi Lan duyệt nội bộ.',docs:[['Yêu cầu thiết bị Hòa An','10 máy tính bảng 10 inch, kèm tài liệu hướng dẫn sử dụng.','08:30']]}
 ];
 // Local sample history uses real task rows, so reopening or moving any of
 // these also updates project progress. Do not insert it in client data.
 if(preview34&&source28===sample28){
  addStemTasks41(specs,work);
  const history=[
   ['bm-config','binh-minh','Xác nhận cấu hình kiosk','Đã thống nhất cấu hình kiosk tiếp đón trong biên bản họp.'],
   ['bm-price','binh-minh','Đối chiếu giá và phí lắp đặt','Đã tách phí lắp đặt khỏi giá thiết bị trong bảng giá tham khảo.'],
   ['stem-form','stem','Chuẩn bị phiếu kiểm kê thiết bị','Đã chuẩn bị mẫu kiểm kê theo vị trí, số lượng và tình trạng thiết bị.'],
   ['al-guide','hoa-an','Rà soát hướng dẫn sử dụng máy tính bảng','Đã kiểm tra tài liệu hướng dẫn cần đính kèm báo giá.']
  ];
  history.forEach(([id,projectId,title,brief],index)=>{
   const completed=Date.now()-(40-index*5)*60000;
   specs.push({id,projectId,project:links38.get(projectId).name,title,brief,done:true,docs:[],created:completed-1800000,completed});
  });
 }
 for(const [i,d] of specs.entries()){
  const t=tasks[i]||{done:false};Object.assign(t,{created:Date.now()-3600000,...d});
  if(!tasks[i])tasks.push(t);register29(t);
 }
 if(Array.isArray(work?.tasks))for(const old of work.tasks){
  if(!old||!/^[-\w]+$/.test(old.id)||typeof old.title!=='string'||!Array.isArray(old.docs))continue;
  const prior=task29(old.id);
  if(prior){prior.done=!!old.done;prior.completed=old.completed;if(Array.isArray(old.events41))prior.events41=old.events41;prior.created=old.created||prior.created;
   if(slots39.validDate(old.dueDate)&&slots39.validTime(old.due)){
    prior.dueDate=old.dueDate;prior.due=old.due;
   }
  }
  else makeTask29(old);
 }
 main28().task='binh-minh';listen36.sync(main28());
 if(!get28('BG-AL-002')){
  const x=sample28.items.find(item=>item.sku==='MTB-10');
  const sample={id:'BG-AL-002',task:'hoa-an',source:'demo',sourceName:sample28.label,asOf:sample28.asOf,priceLabel:sample28.priceLabel,x,qty:10,customer:'Trường Hòa An',approver:owner28,state:'waiting',note:'Kèm tài liệu hướng dẫn sử dụng.',log:[['Minh · Đã lập báo giá mẫu',Date.now()-3200000],['Minh · Xác nhận trình Lan (mô phỏng)',Date.now()-1800000]]};
  records28.push(sample);register28(sample);
 }
 for(const r of records28)if(!byRecord29(r))fromRecord29(r);
 if(Array.isArray(work?.runs))for(const r of work.runs){
  if(!r||!task29(r.task)||!/^[\w-]+$/.test(r.id)||!Array.isArray(r.plan?.steps)||!r.plan.steps.length||!Array.isArray(r.refs)||!Array.isArray(r.plan.lines)||!r.plan.steps.every(s=>agent(s.id)))continue;
  r.refs=r.refs.map((id,i)=>agent(id)?id:r.plan.ids[i]||'auto');
  if(!agent(r.requested))r.requested='auto';
  if(inFlight(r)&&r.plan.trade&&r.plan.trade.source!==source28?.id)r.state='cancelled';
  runs.push(r);
 }
 newRun(agent('meeting').examples[0],'meeting',null,42);
 if(stemPreview41()){
  startStem41();
  seedApproval44();
 }
 if(source28===sample28){
  newRun(agent('stock').examples[0],'stock',null,19);
  if(!latest29(task29('binh-minh')))newRun(agent('sales').examples[0],'auto',null,7,null,'binh-minh');
 }
 if(!latest29(task29('phan-hoi'))&&!task29('phan-hoi').done)newRun('Tổng hợp phản hồi của khách hàng','auto',null,0,null,'phan-hoi',null,true);
 runs.sort((a,b)=>b.created-a.created);
 initial29=false;remember29();
 for(const r of runs)if(r.state==='running')progress(r);
}
// Each task has one current owner. Pending and completed work are mutually exclusive.
function taskDue35(t,full=false){
 if(!t.due)return 'Chưa đặt hạn';
 const today=day28().slice(0,10),day=t.dueDate||today;
 if(day===today)return (full?'Hạn hôm nay · ':'')+t.due;
 return (full?'Hạn ':'')+day.split('-').reverse().slice(0,day.slice(0,4)===today.slice(0,4)?2:3).join('/')+' · '+t.due;
}
function state29(t){
 const job=latest29(t),record=owned29(t),p=job?.plan;
 const now=day28().slice(11),mins=s=>+s.slice(0,2)*60+Number(s.slice(3));
 const days=t.dueDate?(Date.parse(t.dueDate)-Date.parse(day28().slice(0,10)))/86400000:0;
 const diff=t.due?days*1440+mins(t.due)-mins(now):Infinity;
 const late=diff<0,soon=diff<=60;
 if(goal47.usable(t))return goal47.state(t,{late,soon,diff,job,record,showUpdate:false});
 let owner='Minh',lane='mine',decision=true,next='',verb='Xem việc';
 if(record?.state==='rejected'){
  lane='done';next='Đã từ chối · '+record.feedback43;verb='Xem lý do';
 }else if(record?.state==='approved'){
  const sent=delivery45(record);
  if(sent){
   lane='wait';owner=record.customer;next='Chờ '+owner+' phản hồi · '+record.id+' đã gửi thử qua '+sent.channel;verb='Theo dõi';
  }else{
   verb='Kiểm tra và gửi';next=verb+' báo giá '+record.id+' cho '+record.customer+' · Đã duyệt nội bộ';
  }
 }else if(t.done){
  lane='done';next='Đã đánh dấu hoàn thành.';verb='Xem kết quả';
 }else if(record?.state==='waiting'){
  lane='wait';owner=record.approver.split(' · ')[0];next='Chờ '+owner+' duyệt hồ sơ '+record.id;verb='Theo dõi';
 }else if(job?.state==='running'&&p.team){
  const live=p.team.filter(j=>j.state==='running');
  lane='agent';owner=live.map(j=>name33(j.id)).join(', ');verb='Xem tiến trình';
  next=live.length>1?live.length+' Agent đang xử lý song song':live[0]?.brief||'Đang tổng hợp';
 }else if(job?.state==='running'){
  lane='agent';const step=p.steps[job.index];owner=agent(step?.id||job.refs[0])?.name||'RunIn AI';
  next=(step?.label||'Đang tổng hợp')+' · '+job.index+'/'+p.steps.length+' bước';verb='Xem tiến trình';
 }else if(job?.state==='paused'){next='Agent đã tạm dừng. Chọn tiếp tục hoặc hủy.';verb='Xem tiến trình'}
 else if(record?.state==='returned'){next='Cần xem lại · '+feedback43(record);verb='Xem hồ sơ'}
 else if(p?.trade?.needsChoice&&job.state==='finished'){next=p.trade.needFile?'Mở lại báo cáo tồn kho.':p.trade.choices?.length?'Chọn mã hàng và kho trước khi tra.':'Xác nhận sản phẩm cần tra.';verb='Chọn sản phẩm'}
 else if(p?.trade?.awaitQuantity&&job.state==='finished'){next='Nhập số lượng cần báo giá.';verb='Bổ sung'}
 else if(record){
  const lack=record.qty-record.x.stock;
  next=!record.customer?'Bổ sung tên khách hàng.':!record.x.available?'Xác nhận số có thể giao trước khi trình.':lack>0?'Thiếu '+num(lack)+' '+record.x.unit+'. Xem phương án giao trước khi trình.':'Kiểm tra bản nháp và xác nhận trình '+record.approver.split(' · ')[0]+'.';verb='Xem bản nháp';
 }else if(job?.state==='finished'){
  next=p.next41?p.next41:p.trade?.x&&!p.trade.x.price?'Cần xác nhận giá bán.':p.trade?.intent==='stock'?'Xem số khả dụng và quyết định lập báo giá.':p.blocked||p.unavailable?'Xem giới hạn xử lý và điều chỉnh yêu cầu.':'Xem kết quả Agent và quyết định bước tiếp theo.';verb='Xem kết quả';
 }else if(t.choice){next='Chọn loại bút phù hợp với thiết bị của trường.';verb='Chọn mã hàng'}
 else{decision=false;next=t.id==='khao-sat'?'Xác nhận lịch 14:00 với Huy.':t.brief||t.detail;lane=soon?'mine':'later';if(job?.state==='cancelled'){lane='mine';next='Đã dừng. Chọn giao lại hoặc tự xử lý.'}}
 const showUpdate=t.id==='binh-minh'&&lane==='mine'&&listen36.pending(record)&&!inFlight(job||{});
 if(showUpdate){
  next='Zalo · Khách cần 50 kiosk đợt đầu. Hẹn phản hồi trước 14:00.';verb='Xem thay đổi';
 }
 return {t,job,record,owner,lane,decision,next,verb,late,soon,diff,showUpdate};
}
// The user's message and the project brief stay separate. An explicit new name or code always wins.
function taskPlan29(q,c){
 if(c.selection)return null;
 const t=c.task;
 if(!t)return c.findStem41?findStemPlan41(q,c.project41):null;
 const school=stemPlan41(q,t);if(school)return school;
 if(t.id==='binh-minh'&&/\b(tom tat|nhac lai|xem)\b/.test(q)&&/\b(hoi thoai|zalo|yeu cau moi|loi hua|han phan hoi)\b/.test(q)){
  const lines=['Khách cần báo giá 50 kiosk cho đợt đầu. 150 chiếc còn lại dự kiến báo sau.','Trình Lan trước 11:00. Minh đã hẹn phản hồi khách trước 14:00.',main28().id+' · '+num(main28().qty)+' kiosk · '+statusText28(main28())+'.'];
  return {ids:['sales'],title:'Tóm tắt nhóm Kiosk Bình Minh',steps:[{id:'sales',label:'Đối chiếu 4 tin nhắn',source:'Nhóm Zalo · Kiosk Bình Minh',detail:lines.join(' ')}],lines,handled:true,link:listen36.route,localWork:true,source36:'Nhóm Zalo · Kiosk Bình Minh · Mẫu'};
 }
 if(t.id==='phan-hoi'&&/\b(phan hoi|tong hop|tom tat|khach hang|giu[a]?p toi)\b/.test(q)&&!/\b(bao gia|kiem kho|ton kho)\b/.test(q)){
  const lines=['An Phúc · Hỏi loại thiết bị trước khi chọn bút cảm ứng.','Bình Minh · Dự án có 200 kiosk. Cần xác nhận khi nào đủ hàng cho toàn bộ dự án.','Hòa An · Đính kèm hướng dẫn sử dụng máy tính bảng sau khi duyệt.'];
  return {ids:['personal','docs','sales'],title:'Phản hồi từ 3 khách hàng',steps:lines.map((s,i)=>({id:['personal','docs','sales'][i],label:['Đọc yêu cầu của trường','Đối chiếu số lượng','Tổng hợp việc cần làm'][i],detail:s,source:t.docs[i][0]})),lines,handled:true,link:'tasks',localWork:true};
 }
 if(t.id==='khao-sat'&&!/\b(bao gia|ton kho|kiem kho)\b/.test(q)&&/\b(lich|khao sat|chuan bi|kiem ke|xac nhan|tom tat)\b/.test(q)){
  const lines=['14:00 · Cùng Huy khảo sát phòng STEM.','Kiểm tra mặt bằng, nguồn điện, mạng và thiết bị có thể dùng lại.','Lời nhắn nháp cho Huy · Mình xác nhận lịch khảo sát lúc 14:00. Nhờ Huy mang theo danh mục thiết bị hiện có.'];
  return {ids:['meeting','stem'],title:'Chuẩn bị khảo sát STEM',steps:lines.slice(0,2).map((s,i)=>({id:['meeting','stem'][i],label:['Đối chiếu lịch','Chuẩn bị phiếu khảo sát'][i],detail:s,source:t.docs[i][0]})),lines,handled:true,link:'calendar',localWork:true};
 }
 if(/\b(tom tat (tai lieu|yeu cau|cong viec)|doc tai lieu|nhac lai yeu cau|tom tat viec nay)\b/.test(q)&&t.docs.length){
  const extra=listen36.detail(t),docs=extra.length?[...t.docs,extra]:t.docs;
  return {ids:['docs'],title:'Yêu cầu và tài liệu của việc này',steps:docs.map(([name,detail])=>({id:'docs',label:'Đọc '+name,source:name,detail})),lines:[t.brief,...docs.map(d=>d[1])],source36:extra.length?docs.map(d=>d[0]).join(' · '):'',handled:true,link:'tasks',localWork:true};
 }
 if(owned29(t)&&/^(?:ho so nay|kiem tra ho so|xem ho so|tinh trang|trang thai|ai duyet|trinh duyet|trinh cho lan|trinh lai|xac nhan trinh|ho so dang o dau|dang cho ai)(?: ho so| nay| bao gia)?$/.test(q))return lookupRecord28([owned29(t).id]);
 return null;
}
function context29(t,text,prev,src,sel){
 if(!t||!src||sel)return null;
 const q=clean28(text),record=owned29(t);
 const base=q.replace(/\b(hay|vui long|kiem tra giup|ho tro|bao gia nay|soan|lap|tao|lam|ban|nhap|bao gia|kiem tra|kiem|va|doi chieu|kho|ton|hang|ton kho|tra|so luong|truoc|cho|duyet|trinh|ho so|roi|giup|minh|toi|voi|san pham|ma|mat hang|nay|do|tren|theo|yeu cau|goc|trong|viec|du an|gia|xem|con|bao nhieu|thieu|du|khong|giu[p]|nhe|ho|luon|ho tro|can|chi|tiep|cai|chiec|cay|bo|du thao|cung|sl|\d+)\b/g,' ').trim();
 if(base||!/\b(bao gia|kiem kho|ton|kho|gia|so luong|lap nhap)\b/.test(q))return null;
 if(record)return record.source===src.id?{product:record.x.sku,store:record.x.store,qty:record.qty,customer:record.customer}:null;
 if(prev?.x&&prev.source===src.id)return {product:prev.x.sku,store:prev.x.store,qty:prev.qty,customer:prev.customer};
 return t.product?{product:t.product,qty:t.qty,customer:t.customer}:null;
}
function bind29(r,t,minutes){
 const p=r.plan,u=p.trade;
 if(!t&&!minutes&&p.stemTask41&&!p.blocked)t=task29(p.stemTask41);
 if(!t&&!minutes&&u&&!p.blocked){
  const linked=linked28(p);
  t=byRecord29(linked)||listen36.sameTask(u);
  if(!t)t=makeTask29({title:u.x?p.title:u.intent==='quote'?'Làm rõ yêu cầu báo giá':'Xác định mặt hàng cần tra',project:u.customer||'Kinh doanh',brief:r.query,product:u.x?.sku||'',qty:u.qty,customer:u.customer,docs:u.x?[[u.sourceName,u.x.sku+' · '+u.x.name+' · '+u.x.store,u.asOf]]:[]});
 }
 if(!t&&!minutes&&p.link&&!p.blocked&&!p.listing&&['stem','docs','meeting'].includes(p.ids[0])){
  t=makeTask29({title:p.title,project:p.link==='calendar'?'Lịch và họp':'Tài liệu',brief:r.query,docs:p.steps.map(s=>[s.source,s.detail,format28(r.created)])});
 }
 if(!t)return;
 r.task=t.id;p.task=t.id;
 if(t.id.startsWith('cv-')&&!t.dataKey35&&!t.listenGroup37&&u?.x&&!owned29(t)){
  t.title=p.title;t.product=u.x.sku;t.qty=u.qty;t.customer=u.customer||t.customer;t.project=u.customer||t.project;
  t.docs=[[u.sourceName,u.x.sku+' · '+u.x.name+' · '+u.x.store,u.asOf]];register29(t);
 }
 if(owned29(t)&&!p.listing&&u?.x&&u.intent==='quote'&&sameLine29(owned29(t),u))p.record=owned29(t).id;
}
function sameLine29(record,u){
 return !!(record&&u?.x&&record.source===u.source&&record.x.sku===u.x.sku&&record.x.store===u.x.store&&record.qty===u.qty&&(!u.customer||clean28(record.customer)===clean28(u.customer)));
}
function finish29(r){
 const t=task29(r.task),p=r.plan,u=p.trade;
 if(!t||t.done||r.state!=='finished'||p.team?.some(j=>j.state!=='done')||!u?.x||latest29(t)!==r||p.blocked||u.needsChoice||u.awaitQuantity||u.intent!=='quote'||u.source!==source28?.id||!u.qty||!u.x.price||!Number.isSafeInteger(u.qty*u.x.price))return;
 const existing=owned29(t);
 if(existing){
  if(sameLine29(existing,u))p.record=existing.id;
  return;
 }
 draft28(r,false);
}
function refreshWork29(r){
 if(!r.task)return;
 remember29();
 work38.refresh();
 const t=active29();
 if(t&&latest29(t)===r&&byId('results29'))refreshTask41(t);
}
function handleWork29(a,k,id){
 if(k==='help29'){actionTask29(id);return true}
 if(k==='pickWork29'&&task29(id)){go(workRoute29(task29(id)));send('Soạn báo giá và kiểm kho','auto');return true}
 const t=active29();if(!t)return false;
 const r=owned29(t);
 if(k==='pane41'){openPanel41(id);return true}
 if(k==='useQty41'&&mode29==='edit'&&t.id==='binh-minh'&&listen36.pending(r)){
  const qty=byId('b28qty');qty.value='50';liveTotal28();qty.focus();return true
 }
 if(k==='quick29'||k==='summary29'||k==='resolve29'){
  const q=k==='summary29'?'Tóm tắt yêu cầu':t.prompt41?t.prompt41:k==='resolve29'?'Soạn báo giá và kiểm kho':t.id==='phan-hoi'?'Tổng hợp phản hồi và đề xuất bước tiếp theo':t.id==='khao-sat'?'Chuẩn bị khảo sát và soạn lời xác nhận lịch':'Soạn báo giá và kiểm kho';
  send(q,'auto');return true;
 }
 if(k==='edit29'&&r){modeWork29('edit');return true}
 if(k==='cancelEdit29'){modeWork29('');return true}
 if(k==='suggest29'&&r){
  if(mode29!=='edit')modeWork29('edit');
  const field=byId('b28note');if(!field)return true;
  const n=+byId('b28qty').value;
  if(!field.value.trim())field.value=r.x.available&&r.x.stock>0&&r.x.stock<n?'Đề xuất chia hai đợt. Kho xác nhận trước '+num(r.x.stock)+' '+r.x.unit+', sau đó xác nhận lịch bổ sung '+num(n-r.x.stock)+' '+r.x.unit+' còn lại. Chưa cam kết ngày giao.':'Đề nghị kho xác nhận lượng có thể giao và ngày đáp ứng trước khi phản hồi khách hàng.';
  field.focus();return true;
 }
 if(k==='complete29'&&!r&&!inFlight(latest29(t)||{})){
  markCompletion41(t);remember29();go(workRoute29(t));return true;
 }
 if(k==='clarify28'){actionTask29(t.id);return true}
 return false;
}

