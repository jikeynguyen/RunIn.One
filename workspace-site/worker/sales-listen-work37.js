// Keep one task per source conversation. Opening the form never creates a task.
const listenWork37=(()=>{
 const find=id=>listeningRows37.find(row=>row.id===id);
 const source=row=>listening37.sourceLabel(row)+' · '+row.name;
 // These three conversations refer to work already present in Minh's sample workspace.
 const seeded=['binh-minh','an-phuc','hoa-an'];
 const task=row=>seeded.includes(row.id)?task29(row.id):tasks.find(t=>t.listenGroup37===row.id);
 function related(t){
  if(t.id==='binh-minh')return ''; // Existing quote detail already links to the conversation.
  const row=find(t.listenGroup37||(seeded.includes(t.id)?t.id:''));
  if(!row||!listening37.enabled(row))return '';
  return act('ls37:open:'+row.id,icon('MessageSquareText')+'<span><b>'+esc(source(row))+'</b><small>Hội thoại gốc</small></span>'+icon('ChevronRight'),'lw37back');
 }
 function controls(row,showHandover=true){
  if(!listening37.enabled(row))return '';
  const linked=task(row),id=esc(row.id),reply=outputs44.chatButton(row),handover=showHandover?outputs44.handover(row):'';
  if(!linked)return handover+'<div class="lw37panel" id="lw37-'+id+'">'+button('work37:new:'+id,'Tạo việc cho tôi','ListPlus','lw37main')+reply+'</div>';
  const {lane,job}=state29(linked),canAsk=!outputs44.taken(row.id)&&!['wait','agent','done'].includes(lane)&&job?.state!=='paused';
  const quote=row.id==='binh-minh'?button(listen36.route,listen36.pending(main28())?'Đối chiếu 50 kiosk':'Mở báo giá','FilePenLine','lw37main'):'';
  const different=row.due&&linked.due&&(row.due!==linked.due||linked.dueDate&&linked.dueDate!==day28().slice(0,10))&&lane!=='done';
  return handover+'<div class="lw37panel">'+(different?'<small class="lw37note">Hẹn trong nhóm lúc '+esc(row.due)+'. Hạn công việc vẫn là '+esc(taskDue35(linked))+'.</small>':'')+
   quote+button(workRoute29(linked),'Mở công việc','SquareCheckBig',quote?'':'lw37main')+
   (canAsk?button('help29:'+linked.id,'Nhờ Agent','Bot'):'')+reply+'</div>';
 }

 function preview(row){
  const now=day28(),today=now.slice(0,10);
  const deadline=row.action&&row.owner==='Minh'&&row.age<=600&&row.due;
  const future=deadline&&deadline>now.slice(11);
  const choices=row.messages.map(([at,author,body],i)=>'<label class="lw45message"><input type="checkbox" name="message" value="'+i+'" checked><span><small>'+esc(author+' · '+at)+'</small>'+esc(body)+'</span></label>').join('');
  const other=row.owner&&row.owner!=='Minh';
  const title=other?'Theo dõi '+row.owner+' · '+row.action:row.action||'Theo dõi · '+row.topic;
  return '<form id="lw37draft" data-source="'+esc(row.id)+'">'+
   '<strong>Tạo việc cho tôi</strong><fieldset class="lw45select"><legend>Chọn tin làm nguồn · '+esc(source(row))+'</legend>'+choices+'</fieldset>'+
   (row.missing?'<p>Nhóm chưa đồng bộ đủ tin. Kiểm tra lại yêu cầu trước khi lưu.</p>':'')+
   '<label>Tên công việc<input name="job" required maxlength="180" value="'+esc(title.slice(0,180))+'"></label>'+
   '<div class="lw37pair"><label>Ngày đến hạn<input name="day" type="date" min="'+today+'" max="9999-12-31" value="'+(future?today:'')+'"></label>'+
   '<label>Giờ Việt Nam<input name="hour" type="time" step="60" value="'+(future?esc(deadline):'')+'"></label></div>'+
   '<small>'+(deadline&&!future?'Mốc '+esc(deadline)+' trong hội thoại đã qua. ':'')+'Có thể để trống cả ngày và giờ nếu chưa chốt hạn.</small>'+
   '<p role="alert"></p><div class="lw37buttons">'+button('work37:cancel:'+esc(row.id),'Hủy')+
   '<button type="submit" class="lw37main">Lưu vào Việc của tôi</button></div></form>';
 }
 function action(cmd){
  const [,mode,id]=cmd.split(':'),row=find(id),panel=byId('lw37-'+id);
  if(!panel||!row||!listening37.enabled(row))return;
  const existing=task(row);
  if(existing)return go(workRoute29(existing));
  if(mode==='cancel'){
   panel.outerHTML=controls(row,false);
   byId('lw37-'+id)?.querySelector('button')?.focus();
  }else if(mode==='new'){
   panel.innerHTML=preview(row);
   byId('lw37draft').elements.job.focus();
  }
 }
 document.addEventListener('submit',e=>{
  const form=e.target;
  if(form.id!=='lw37draft')return;
  e.preventDefault();
  const fail=msg=>{form.querySelector('[role=alert]').textContent=msg};
  const row=find(form.dataset.source);
  if(!row||!listening37.enabled(row))return fail('Nhóm không còn trong phạm vi theo dõi. Kiểm tra lại nguồn hội thoại.');
  const existing=task(row);
  if(existing)return go(workRoute29(existing));
  const {job,day,hour}=form.elements,title=job.value.trim(),dueDate=day.value,due=hour.value;
  if(!title)return fail('Nhập tên công việc.');
  if(Boolean(dueDate)!==Boolean(due))return fail('Chọn cả ngày và giờ đến hạn hoặc để trống cả hai.');
  if(dueDate&&dueDate+'T'+due<=day28())return fail('Chọn hạn xử lý sau thời điểm hiện tại.');
  const indexes=[...form.querySelectorAll('input[name=message]:checked')].map(input=>Number(input.value));
  if(!indexes.length||indexes.some(i=>!Number.isInteger(i)||!row.messages[i]))return fail('Chọn ít nhất một tin để làm nguồn.');
  const docs=indexes.map(i=>{
   const [at,author,body]=row.messages[i];
   return [source(row),author+' · “'+body+'”',at];
  });
  const t=makeTask29({title,dueDate,due,project:row.topic,brief:title,listenGroup37:row.id,
   listenIndexes45:indexes,docs});
  if(!persist28(records28)){
   tasks.splice(tasks.indexOf(t),1);names.delete(workRoute29(t));
   return fail('Chưa lưu được công việc trong thẻ này. Thử lại sau.');
  }
  go(workRoute29(t));notice('Đã lưu vào Việc của tôi.');
 });
 return {controls,action,related,task};
})();
