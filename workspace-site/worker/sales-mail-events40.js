// Project events already visible to Minh into inbox rows. No new source of
// truth: opening a row goes back to the original record, request or Agent run.
function eventMail40(){
 const rows=[],now=Date.now();
 const stamp=t=>new Date(t+7*3600000).toISOString();
 const today=stamp(now).slice(0,10);
 const valid=id=>typeof id==='string'&&/^[\w-]+$/.test(id);
 const clean=s=>typeof s==='string'?s.trim():'';
 const taskId=id=>valid(id)&&task29(id)?id:'';
 function add(at,item){
  if(!Number.isSafeInteger(at)||at<=0||at>now+60000)return;
  const d=stamp(at),time=d.slice(0,10)===today?d.slice(11,16):d.slice(8,10)+'/'+d.slice(5,7);
  rows.push({...item,time,age:Math.max(0,Math.floor((now-at)/60000))});
 }
 // Each pending reading or learning item has one stable link in this role's inbox.
 if(preview34){
  const started=api45.get('activity-start',0);
  if(!started)api45.put('activity-start',now);
  for(const a of api45.alerts()){
   const token=a.id.replace(/[^a-zA-Z0-9-]/g,'-');
   add(started||now,{id:'kb-'+role34()+'-'+token,source:'system',sender:a.kind,channelLabel:a.kind,
    subject:a.title,text:a.detail,next:'Mở mục để kiểm tra nội dung và xử lý.',task:'',keywords:a.title,
    origin:a.action,originLabel:a.kind==='Học tập'?'Mở bài học':'Xem thay đổi',version:a.id});
  }
 }
 // One notification per approval, with a new version only for a transition.
 // Saving another note on a returned quote does not reopen a read message.
 const submittedTasks=new Set();
 for(const rec of records28){
  if(!rec||!valid(rec.id)||!['waiting','approved','returned','rejected'].includes(rec.state)||!Array.isArray(rec.log))continue;
  const task=taskId(rec.task);
  if(task)submittedTasks.add(task);
  if(role34()!=='staff')continue;
  const at=rec.log.findLastIndex(line=>Array.isArray(line)&&!clean(line[0]).startsWith('Minh · Lưu nháp'));
  if(at<0)continue;
  const owner=clean(rec.approver).split(' · ')[0]||'Trưởng phòng';
  const customer=clean(rec.customer)||clean(rec.x?.name)||rec.id;
  const sent=delivery45(rec);
  const [status,description,next]={
   waiting:['Chờ duyệt','đang chờ '+owner+' duyệt nội bộ.','Theo dõi phản hồi trên hồ sơ đã trình.'],
   approved:sent?['Chờ phản hồi','đã gửi thử qua '+sent.channel+'.','Theo dõi phản hồi mô phỏng của khách hàng.']:['Đã duyệt','đã được '+owner+' duyệt nội bộ. Chưa gửi khách hàng.','Kiểm tra điều kiện giao hàng trước khi liên hệ khách.'],
   rejected:['Đã từ chối','đã bị '+owner+' từ chối.','Xem lý do từ chối và lịch sử xử lý.'],
   returned:['Cần bổ sung','được '+owner+' trả lại.','Xem ý kiến của người duyệt và trình lại trên cùng hồ sơ.']
  }[rec.state];
  add(rec.log[at][1],{
   id:'sys-'+rec.id,source:'system',channelLabel:'Phê duyệt',sender:'Phê duyệt · Báo giá',
   subject:status+' · '+customer,text:'Báo giá '+rec.id+' '+description,
   keywords:[rec.id,rec.customer,rec.x?.sku,rec.x?.name,rec.approver].join(' '),priority:['rejected','returned'].includes(rec.state),
   next,task,origin:route28(rec),originLabel:'Mở hồ sơ',version:rec.state+'-'+at
  });
 }
 // Inbox previews carry the record's identity, never private form fields or notes.
 for(const r of approvals43.rows()){
  const incoming=approvals43.canReview(r);
  if(!incoming&&(r.kind==='quote'||r.state==='draft'))continue;
  const service=r.kind==='service',status=approvals43.status(r);
  const sender=incoming?approvals43.people[r.owner]:r.person.split(' · ')[0];
  const label=service?'Phiếu nội bộ':r.kind==='workflow'?'Quy trình chạy thử':r.kind==='output'?'Kết quả Agent':'Báo giá';
  const subject=(incoming?'Cần bạn duyệt':status)+' · '+r.title;
  const back=r.state==='returned';
  const message=incoming?'Đề nghị bạn kiểm tra và cho ý kiến.':r.state==='waiting'?'Đang chờ '+r.person+' xử lý.':status+'.';
  const stable=back&&service?r.log.findLastIndex(([name])=>name.includes('yêu cầu bổ sung')):r.log.length-1;
  add(r.log[stable]?.[1]||r.at,{
   id:incoming?'review-'+role34()+'-'+r.owner+'-'+r.kind+'-'+r.id:'sys-'+r.owner+'-'+r.id,
   source:'system',channelLabel:label,sender:sender+' · '+label,subject,text:r.id+' · '+message,
   keywords:[r.id,r.title,sender].join(' '),priority:incoming||back||r.state==='rejected',task:'',
   next:incoming?'Kiểm tra hồ sơ trước khi duyệt hoặc yêu cầu bổ sung.':back?'Xem yêu cầu bổ sung trên hồ sơ gốc.':'Xem trạng thái và lịch sử xử lý.',
   origin:approvals43.route(r),originLabel:incoming?'Xem và phê duyệt':'Mở hồ sơ',version:[r.state,stable,r.step].join('-')
  });
 }
 // Runs are newest first. Coalesce a team's steps into the latest result
 // a user can still reach. A chat about the inbox must not generate new mail.
 const seen=new Set(),continued=new Set(runs.map(r=>r?.from).filter(Boolean));
 for(const run of runs){
  if(!run||!valid(run.id)||!Array.isArray(run.refs)||!run.refs.length)continue;
  const task=taskId(run.task),p=run.plan;
  if(run.task&&!task||task&&task29(task).done||continued.has(run.id))continue;
  const key=task?'task-'+task:'run-'+run.id;
  if(seen.has(key))continue;
  seen.add(key);
  if(run.state!=='finished'||!p||!Array.isArray(p.lines)||p.listing||p.link==='inbox')continue;
  const trade=p.trade,denied=!!(p.blocked||p.unavailable);
  const clarify=!!(trade?.needsChoice||trade?.awaitQuantity||!p.link&&!p.document33&&!p.invoice);
  if(!task&&!denied&&!p.invoice&&!run.id.startsWith('seed-'))continue;
  if(trade?.source&&trade.source!==source28?.id)continue;
  if(task&&submittedTasks.has(task)&&!denied&&!p.document33&&(p.record||trade?.intent==='quote'))continue;
  // A changed quotation supersedes the previously computed quantity.
  const rec=task&&owned29(task29(task));
  if(rec&&p.record===rec.id&&trade?.x&&!sameLine29(rec,trade))continue;
  if(rec&&trade?.intent==='quote'&&listen36.pending(rec)&&!denied&&!clarify)continue;
  if(trade?.x&&!connect34.can('MISA','read'))continue;
  const people=run.refs.map(id=>agent(id)).filter(Boolean);
  const names=[...new Set(people.map(a=>a.name))];
  const subject=clean(p.title),lines=p.lines.map(clean).filter(Boolean);
  if(!names.length||!subject||!lines.length)continue;
  const draft=trade?.intent==='quote'&&!denied&&!clarify;
  const next=denied?'Xem giới hạn và điều chỉnh yêu cầu.':
   p.document33?'Đọc lại bản nháp trước khi sử dụng.':
   p.invoice?'Đối chiếu các khoản và tổng tiền với hóa đơn gốc.':
   task==='phan-hoi'&&p.localWork?'Đối chiếu đề xuất với từng phản hồi rồi đánh dấu xong.':
   !task&&p.link==='calendar'?'Xem lại nội dung cần chuẩn bị và giờ họp.':
   !task&&trade?.intent==='stock'?'Kiểm tra số lượng khả dụng trước khi báo giá.':
   task?state29(task29(task)).next:'Mở kết quả để kiểm tra chi tiết.';
  add(run.ended||run.created,{
   id:'ai-'+key,source:'agent',agentId:people[0].id,channelLabel:names[0],sender:names[0]+' · Agent AI',
   subject,text:lines.slice(0,3).join(' '),priority:denied||clarify||draft||!!p.document33,
   keywords:names.join(' ')+' '+(trade?.customer||'')+' '+(p.record||''),next,task,
   origin:'run/'+run.id,originLabel:'Xem kết quả',version:run.id
  });
 }
 return rows.sort((a,b)=>a.age-b.age);
}
