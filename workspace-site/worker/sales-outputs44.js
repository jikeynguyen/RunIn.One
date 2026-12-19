// A deliberate copy of one selected output. No external delivery or source write.
const outputs44=(()=>{
 const reviewers={staff:'lead',lead:'ceo'};
 const people={staff:'Nguyễn Minh',lead:'Lan · Trưởng phòng',ceo:'CEO'};
 const labels={draft:'Bản nháp',waiting:'Chờ duyệt',returned:'Cần bổ sung',approved:'Đã duyệt',rejected:'Đã từ chối'};
 const key=owner=>'outputs44-'+owner;
 const allowed=owner=>preview34&&Object.hasOwn(reviewers,owner);
 const editable=r=>r.state==='draft'||r.state==='returned';
 const clean=value=>typeof value==='string'?value.trim():'';
 const limit=r=>r.sourceId.startsWith('email:')?2400:12000;
 const redoHint='Ghi rõ thay đổi, ví dụ “Thêm câu Cảm ơn anh đã phản hồi.” hoặc “Thay «bản cũ» bằng «bản mới»”.';
 function read(owner){
  if(!allowed(owner))return [];
  const list=api45.get(key(owner),load34(key(owner),[]));
  return Array.isArray(list)?list.filter(r=>r&&r.owner===owner&&/^KQ-[A-Z0-9]+$/.test(r.id)&&
   clean(r.sourceId)&&clean(r.result)&&Object.hasOwn(labels,r.state)&&Array.isArray(r.log)&&Array.isArray(r.fields)):[];
 }
 const linked=sourceId=>read(role34()).find(r=>r.sourceId===sourceId);
 function event(r,text){
  const time=Math.max(Date.now(),(r.log.at(-1)?.[1]||0)+1);
  r.log.push([text,time]);
 }
 function projection(r){
  const {owner,state}=r,reviewer=reviewers[owner];
  const caution=r.target45&&r.delivery45?.status!=='sent'&&!ready(r)?'Bản này đang bị khóa. Kiểm tra quyền và mở lại hội thoại để xem phản hồi hiện hành.':
   state==='rejected'?'Hồ sơ đã đóng. Nội dung chưa được sử dụng.':
   r.revision==='edit'?'Người duyệt đề xuất sửa nội dung. Kiểm tra bản sửa trước khi trình lại.':
   r.revision==='redo'?'Agent đã đề xuất bản sửa theo ý kiến người duyệt. Kiểm tra trước khi trình lại.':'';
  const fields=[...r.fields];
  if(r.delivery45)fields.push(['Gửi thử',r.delivery45.status==='sent'?'Đã gửi thử · '+r.delivery45.ref:'Gửi thử thất bại · có thể thử lại']);
  if(r.previous&&r.previous!==r.result)fields.push(['Bản đã trình trước đó',r.previous]);
  return {kind:'output',id:r.id,creator:'agent',owner,reviewer,person:people[reviewer],state,
   title:r.title,summary:r.summary||r.result.replace(/\s+/g,' ').slice(0,104),source:r.source,
   agentName:r.agentName,brief:r.brief,originalResult:r.originalResult||r.result,result:r.result,editText:r.result,maxLength:limit(r),
   at:r.log.at(-1)[1],asOf:r.asOf,log:r.log,feedback:r.feedback,fields,
   warning:[caution,r.warning].filter(Boolean).join(' '),after:state==='rejected'?'Hồ sơ đã đóng. Không gửi ra ngoài.':
    r.delivery45?.status==='sent'?'Đã ghi nhận gửi thử nội bộ. Không liên hệ người nhận thật.':r.after,
   canRedo:state==='waiting',redoHint};
 }
 function approvals(){
  if(!preview34)return [];
  const role=role34(),owner=Object.keys(reviewers).find(k=>reviewers[k]===role);
  // A reviewer never sees a draft, including changes saved after a return.
  const incoming=owner?read(owner).filter(r=>!editable(r)):[];
  return [...read(role),...incoming].map(projection);
 }
 function open(r){
  go(approvals43.route(projection(r)));
  return r.id;
 }
 function create(data){
  const owner=role34(),sourceId=clean(data?.sourceId);
  if(!allowed(owner)||!sourceId)return '';
  const list=read(owner),prior=list.find(r=>r.sourceId===sourceId);
  if(prior)return open(prior);
  const r={owner,sourceId,id:'KQ-'+unique28(),state:'draft',feedback:'',log:[],
   title:clean(data.title),summary:clean(data.summary),agentName:clean(data.agentName)||general.name,
   brief:clean(data.brief),source:clean(data.source),result:clean(data.result),originalResult:clean(data.originalResult)||clean(data.result),
   asOf:clean(data.asOf)||format28(Date.now()),warning:clean(data.warning),
   after:clean(data.after)||'Lưu bản đã duyệt trong thẻ này. Chưa gửi ra ngoài.',
   fields:Array.isArray(data.fields)?data.fields.filter(f=>Array.isArray(f)&&f.length===2&&clean(f[0])&&clean(f[1])).map(([k,v])=>[k.trim(),v.trim()]):[]};
  if(!r.title||!r.source||!r.result||r.result.length>limit(r)||list.some(item=>item.id===r.id))return '';
  if(sourceId.startsWith('chat:')||sourceId.startsWith('email:')){
   const target=destination(sourceId);
   if(!target)return '';
   r.target45=target;
   if(!ready(r))return '';
  }
  event(r,people[owner]+' đã chọn kết quả của '+r.agentName+' để lập bản nháp.');
  return api45.put(key(owner),[r,...list])?open(r):'';
 }
 function save(id,text,submit=false){
  const owner=role34(),list=read(owner),r=list.find(item=>item.id===id);
  const body=clean(text);
  if(!r||!editable(r)||!body||body.length>limit(r)||typeof submit!=='boolean')return false;
  if(submit&&r.previous===body||r.target45&&!ready(r))return false;
  const returned=r.state==='returned';
  r.result=body;
  if(submit){
   if(returned)event(r,'Nội dung đã trình ở lần trước · '+r.previous);
   r.state='waiting';r.feedback='';delete r.revision;delete r.previous;
   event(r,people[owner]+(returned?' trình lại cho ':' trình cho ')+people[reviewers[owner]]+'.');
  }else event(r,people[owner]+' đã lưu bản nháp.');
  return api45.put(key(owner),list);
 }
 // Only apply unambiguous, literal instructions. Never put review comments in the reply.
 function revise(body,note){
  const add=note.match(/^(?:thêm|bổ sung)(?: câu| đoạn)(?: vào cuối)?(?:\s*[:：]\s*|\s+)(.+)$/isu);
  if(add)return body+'\n\n'+add[1].replace(/^[“"«‘'](.+)[”"»’']$/su,'$1').trim();
  const replace=note.match(/^(?:thay|đổi)\s+[“"«‘'](.+?)[”"»’']\s+(?:bằng|thành)\s+[“"«‘'](.+)[”"»’'][.]?$/isu);
  const remove=note.match(/^(?:bỏ|xóa)(?: câu| đoạn)?\s+[“"«‘'](.+)[”"»’'][.]?$/isu);
  const target=replace?.[1]||remove?.[1];
  if(!target||body.split(target).length!==2)return '';
  return body.replace(target,()=>replace?.[2]||'').trim();
 }
 function review(owner,id,decision,note=''){
  if(!allowed(owner)||reviewers[owner]!==role34()||typeof note!=='string')return false;
  const list=read(owner),r=list.find(item=>item.id===id),feedback=clean(note);
  const verbs={approve:'đã duyệt',return:'yêu cầu bổ sung',reject:'đã từ chối',edit:'đề xuất sửa nội dung',redo:'yêu cầu Agent sửa bản nháp'};
  if(!r||r.state!=='waiting'||!Object.hasOwn(verbs,decision)||
   (decision!=='approve'&&!feedback)||feedback.length>(decision==='edit'?limit(r):1000))return false;
  if(r.target45&&['approve','redo','edit'].includes(decision)&&!ready(r))return false;
  const next=decision==='approve'?'approved':decision==='reject'?'rejected':'returned';
  if(next==='returned')r.previous=r.result;
  if(decision==='edit'||decision==='redo'){
   const proposal=decision==='edit'?feedback:revise(r.result,feedback);
   if(!proposal||proposal===r.result||proposal.length>limit(r))return false;
   r.revision=decision;r.result=proposal;
  }
  r.state=next;
  if(next==='approved'&&r.target45)r.approved45={body:r.result,target:{...r.target45},id:r.id,owner:r.owner};
  r.feedback=decision==='edit'?'Vui lòng đối chiếu nội dung đã sửa với bản đã trình.':feedback;
  event(r,people[reviewers[owner]]+' '+verbs[decision]+(feedback&&decision!=='edit'?' · '+feedback:''));
  if(decision==='redo')event(r,r.agentName+' đã lập đề xuất mới để người lập kiểm tra.');
  return api45.put(key(owner),list);
 }
 const sourceButton=(type,id,label,style)=>{
  const r=linked(type+':'+id);
  return button('out44:'+type+':'+esc(id),r?'Mở hồ sơ · '+labels[r.state]:label,'ClipboardCheck',style);
 };
 function wordReady(r){
  return allowed(role34())&&r?.state==='finished'&&!r.plan.blocked&&!r.plan.unavailable&&
   r.plan.document33?.lines?.length&&r.plan.team?.every(job=>job.state==='done');
 }
 function wordButton(r,style='secondary'){
  return wordReady(r)?sourceButton('word',r.id,'Lập hồ sơ duyệt bản Word',style):'';
 }
 function word(r){
  if(!wordReady(r))return '';
  const doc=r.plan.document33,job=r.plan.team.find(j=>teamRole33(j.id)==='docs');
  return create({sourceId:'word:'+r.id,title:'Bản Word · '+doc.title,summary:doc.title,
   agentName:job?name33(job.id):general.name,brief:r.request33?.raw||r.query,
   source:job?.source||doc.title,asOf:format28(r.ended||r.created),
   result:[doc.title,...doc.lines].join('\n'),fields:[['Lượt xử lý',r.id]],
   warning:'Kiểm tra nội dung và số liệu của bản Word. Báo giá gốc có quy trình duyệt riêng.',
   after:'Chỉ lưu nội dung đã duyệt. Báo giá gốc và bản Word ban đầu giữ nguyên.'});
 }
 // Thread controls are shared across role previews, never across external accounts.
 const rowFor=id=>listeningRows37.find(row=>row.id===id);
 const controlKey=id=>'thread45-'+id;
 const control=id=>api45.get(controlKey(id),{actor:'',rev:0,events:[]});
 const taken=id=>!!(preview34&&id&&control(id).actor);
 const blockedTask=t=>!!t&&taken(t.listenGroup37||(['binh-minh','an-phuc','hoa-an'].includes(t.id)?t.id:''));
 const chatKey=row=>{
  const rev=control(row.id).rev;
  return 'chat:'+row.id+(rev?':'+rev:'');
 };
 function handover(row){
  if(!preview34||!row||!listening37.enabled(row))return '';
  const c=control(row.id),held=!!c.actor,can=allowed(role34())&&(!held||c.actor===role34());
  const caption=held?people[c.actor]+' đang tiếp quản. Đã khóa Agent và chức năng gửi thử.':
   canReply(row)?'Agent có thể hỗ trợ. Bạn quyết định khi nào gửi thử.':'Bạn có thể dừng Agent trong hội thoại này.';
  const toggle=can?button('out44:'+(held?'release':'take')+':'+row.id+':'+c.rev,held?'Trả lại Agent':'Tiếp quản',held?'Bot':'UserRound','lsBtn'):'';
  return '<div class="handover45'+(held?' held':'')+'"><span>'+esc(caption)+'</span>'+toggle+'</div>';
 }
 function switchControl(row,take,rev){
  if(!row||!allowed(role34())||!listening37.enabled(row))return;
  const c=control(row.id);
  if(String(c.rev)!==rev||(take?!!c.actor:c.actor!==role34()))return;
  c.actor=take?role34():'';
  if(take)c.rev++;
  c.events.push([people[role34()]+(take?' tiếp quản và khóa Agent':' trả lại Agent'),Date.now()]);
  if(!api45.put(controlKey(row.id),c))return notice('Chưa lưu được thay đổi. Giữ nguyên trạng thái hội thoại.');
  if(take){
   let changed=false;
   for(const run of runs){
    const t=task29(run.task);
    if(!t||(t.listenGroup37||t.id)!==row.id||!inFlight(run))continue;
    clearTimeout(run.timer);run.state='cancelled';run.ended=Date.now();changed=true;
   }
   if(changed)remember29();
  }
  render();
  notice(take?'Đã tiếp quản. Bản cũ không còn được phép gửi thử.':'Đã trả lại Agent. Hãy tạo phản hồi mới để duyệt.');
 }
 // A destination is derived from a readable selected source, never from reviewer text.
 function destination(sourceId,owner=role34()){
  const [type,id]=sourceId.split(':');
  if(type==='chat'){
   const row=rowFor(id);
   if(!row||!canReply(row,owner)||taken(id)||sourceId!==chatKey(row))return null;
   if(row.account==='oa'&&(!connect34.can('Zalo','read',owner)||!connect34.can('Zalo','write',owner)))return null;
   return {sourceId,channel:listening37.sourceLabel(row),recipient:row.name,
    version:JSON.stringify([row.channel,row.account,row.id,row.messages,row.summary,row.missing])};
  }
  if(type==='email'){
   const mail=mailSamples40.find(m=>m.id===id);
   if(!mail||!connect34.can('Email','read',owner)||!connect34.can('Email','write',owner))return null;
   return {sourceId,channel:mail.channelLabel,recipient:mail.sender+' · '+mail.address,version:JSON.stringify([mail.subject,mail.time,mail.text])};
  }
  return null;
 }
 function ready(r){
  const target=destination(r.sourceId,r.owner);
  return !!target&&JSON.stringify(target)===JSON.stringify(r.target45);
 }
 function sendable(r){
  const a=r?.approved45;
  return !!a&&r.owner===role34()&&r.state==='approved'&&a.id===r.id&&a.owner===r.owner&&a.body===r.result&&
   JSON.stringify(a.target)===JSON.stringify(r.target45)&&ready(r)&&r.delivery45?.status!=='sent'&&
   !Object.keys(reviewers).some(owner=>read(owner).some(other=>other.delivery45?.status==='sent'&&other.target45?.version===a.target.version&&
    other.target45?.recipient===a.target.recipient&&other.target45?.channel===a.target.channel&&other.result===a.body));
 }
 const boxId=id=>'testDelivery45-'+id;
 function delivery(item){
  if(item?.kind!=='output'||item.state!=='approved'||item.owner!==role34())return '';
  const r=read(role34()).find(v=>v.id===item.id);
  if(!r)return '';
  if(!r.target45)return /^(chat|email):/.test(r.sourceId)?'<p class="delivery45">Bản cũ thiếu thông tin xác nhận người nhận. Đã khóa gửi thử.</p>':'';
  const to=r.target45.channel+' · '+r.target45.recipient;
  const result=r.delivery45,failed=result?.status==='failed';
  const status=result?.status==='sent'?'Đã gửi thử nội bộ · '+result.ref:
   !sendable(r)||item.result!==r.result?'Đã khóa gửi thử. Kiểm tra bản đã gửi, quyền, trạng thái tiếp quản và phiên bản hội thoại.':'';
  const heading='<strong>'+esc(to)+'</strong>';
  if(status)return '<div class="delivery45"><span>'+heading+'</span><small role="status">'+esc(status)+'</small></div>';
  const stamp=r.log.at(-1)[1];
  return '<div id="'+boxId(r.id)+'" class="delivery45" data-owner="'+r.owner+'" data-at="'+stamp+'">'+
   heading+(failed?'<small role="alert">Lần gửi thử trước đã lỗi kết nối mô phỏng. Chưa ghi nhận gửi.</small>':'')+
   '<details><summary>Kiểm tra và gửi thử</summary><p class="body45">'+esc(r.result)+'</p>'+
   '<label><input type="checkbox" name="ack">Tôi đã kiểm tra đúng người nhận, kênh và bản được duyệt.</label>'+
   '<label><input type="checkbox" name="fail">Mô phỏng lỗi kết nối</label>'+
   button('out44:deliver:'+r.id+':'+stamp,failed?'Thử lại nội bộ':'Xác nhận gửi thử','Send','lsBtn')+
   '<small>Chỉ ghi nhận trong thẻ này. Không gửi ra ngoài.</small></details></div>';
 }
 function deliver(id,stamp){
  const list=read(role34()),r=list.find(item=>item.id===id),box=byId(boxId(id));
  if(!box||!sendable(r)||box.dataset.owner!==r.owner||box.dataset.at!==stamp||String(r.log.at(-1)[1])!==stamp||
   box.querySelector('.body45')?.textContent!==r.result||box.querySelector('strong')?.textContent!==r.target45.channel+' · '+r.target45.recipient)
   return notice('Không thể gửi thử. Kiểm tra lại bản duyệt và trạng thái hội thoại.');
  if(!box.querySelector('[name=ack]')?.checked)return notice('Xác nhận người nhận, kênh và nội dung trước khi gửi thử.');
  const failed=!!box.querySelector('[name=fail]')?.checked;
  const ref='THU-'+r.id;
  r.delivery45={status:failed?'failed':'sent',ref,attempt:(r.delivery45?.attempt||0)+1,at:Date.now()};
  event(r,people[r.owner]+(failed?' gặp lỗi kết nối mô phỏng':' đã gửi thử nội bộ')+' · '+ref+' · '+r.target45.channel+' · '+r.target45.recipient);
  if(!api45.put(key(r.owner),list))return notice('Chưa lưu được trạng thái. Không ghi nhận gửi thử.');
  render();notice(failed?'Gửi thử thất bại. Kiểm tra và thử lại.':'Đã gửi thử nội bộ. Không gửi ra ngoài.');
 }
 function thread(row){
  if(!preview34)return '';
  const c=control(row.id);
  const related=read(role34()).filter(r=>r.sourceId.split(':')[0]==='chat'&&r.sourceId.split(':')[1]===row.id);
  if(!related.length&&!c.events.length)return '';
  const logs=c.events.length?'<details><summary>Lịch sử tiếp quản</summary>'+c.events.slice().reverse().map(([label,at])=>'<small>'+esc(format28(at)+' · '+label)+'</small>').join('')+'</details>':'';
  return '<section class="lsPanel lsBlock thread45"><h2>'+(related.length?'Phản hồi của tôi':'Điều phối hội thoại')+'</h2>'+related.map(r=>
   '<div><div class="lsLine"><b>'+esc(r.id+' · '+labels[r.state])+'</b>'+
   button('out44:record:'+r.id,'Mở hồ sơ','ArrowUpRight','lsBtn')+'</div><p>'+esc(r.result)+'</p>'+
   (r.feedback?'<small>'+esc(r.feedback)+'</small>':'')+delivery(projection(r))+'</div>').join('')+logs+'</section>';
 }
 const canReply=(row,owner=role34())=>allowed(owner)&&row&&listening37.enabled(row)&&
  ['zalo','whatsapp'].includes(row.channel)&&row.messages.length>0;
 function chatButton(row){
  if(!canReply(row)||taken(row.id))return '';
  const r=linked(chatKey(row));
  if(!r&&!destination(chatKey(row)))return '<small class="lw37note">Chưa có quyền soạn phản hồi trên kênh này.</small>';
  return button('out44:chat:'+row.id,r?'Mở hồ sơ · '+labels[r.state]:'Soạn phản hồi để duyệt','ClipboardCheck');
 }
 function chat(row){
  if(!canReply(row)||taken(row.id))return '';
  const channel=listening37.sourceLabel(row);
  const incoming=row.messages.filter(([,name])=>name!=='Minh').at(-1);
  const request=incoming?.[2]||row.summary;
  const body='Cảm ơn anh chị đã trao đổi. Tôi đã ghi nhận nội dung “'+request+'” và sẽ kiểm tra lại trước khi phản hồi.';
  return create({sourceId:chatKey(row),title:'Phản hồi '+channel+' · '+row.name,
   summary:row.action||row.topic,source:channel+' · '+row.name,agentName:general.name,
   asOf:row.messages.at(-1)[0],brief:row.summary,
   fields:[['Nhóm nhận',row.name],['Chủ đề',row.topic]],result:body,
   warning:(row.missing?'Chưa nhận đủ tin nhắn. ':'')+'Kiểm tra lời xưng hô và nội dung phản hồi mẫu.',
   after:'Giữ bản phản hồi đã duyệt trong thẻ này. Chưa gửi qua '+channel+'.'});
 }
 function action(cmd){
  const [,type,id,rev]=cmd.split(':');
  if(!allowed(role34()))return;
  if(type==='take'||type==='release')return switchControl(rowFor(id),type==='take',rev);
  if(type==='record'){
   const r=read(role34()).find(row=>row.id===id);if(r)open(r);
   return;
  }
  if(type==='deliver')return deliver(id,rev);
  const result=type==='chat'?chat(listeningRows37.find(row=>row.id===id)):
   type==='word'?word(runs.find(r=>r.id===id)):'';
  if(!result)notice('Chưa lập được hồ sơ. Kiểm tra lại nội dung và nguồn đã chọn.');
 }
 return {approvals,create,save,review,action,wordButton,chatButton,linked,editable,handover,taken,blockedTask,thread,delivery,canCreate:()=>allowed(role34())};
})();
