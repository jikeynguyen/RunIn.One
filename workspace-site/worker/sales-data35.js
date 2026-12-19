// Keep work and appointments in their own modules. No task is written before confirmation.
const data35=(()=>{
 let draft=null;
 const today=()=>day28().slice(0,10);
 function date(r,t,show){
  return calendar35.draft({key:r.key,tableId:t.id,name:r.name,date:r.due,title:'Trao đổi với '+r.name},show);
 }
 function task(r,t,show){
  const prior=task29(r.taskId)||tasks.find(v=>v.dataKey35===r.key);
  if(prior)return go(workRoute29(prior));
  const day=today(),todayOK=day28().slice(11)<'17:00';
  const date=r.due&&r.due>day?r.due:todayOK?day:new Date(Date.parse(day)+86400000).toISOString().slice(0,10);
  draft={key:r.key,tableId:t.id};
  const title=(r.next||'Liên hệ')+' · '+r.name;
  show('Tạo việc cho tôi','<form id="vtWork35"><div class="vtRead"><b>'+icon('Database')+esc(r.name)+'</b><p>'+esc(r.item)+'</p><small>'+esc(r.origin)+'</small></div>'+
   '<label>Tên công việc<input id="vtJob35" required maxlength="180" value="'+esc(title.slice(0,180))+'"></label>'+
   '<div class="vtPair"><label>Ngày đến hạn<input id="vtDay35" type="date" min="'+day+'" max="9999-12-31" required value="'+date+'"></label>'+
   '<label>Giờ Việt Nam<input id="vtTime35" type="time" step="60" value="17:00" required></label></div>'+
   '<p class="vtHint">Việc được giao cho Minh kèm liên kết về bảng. Hạn xử lý độc lập với lịch hẹn và ngày dự kiến liên hệ.</p>'+
   '<p id="vtWorkErr35" role="alert"></p><div class="vtEnd">'+button('tables34:close','Hủy')+'<button type="submit" class="vtDark">Lưu vào Việc của tôi</button></div></form>','vtJob35');
 }
 document.addEventListener('submit',e=>{
  if(e.target.id!=='vtWork35')return;
  e.preventDefault();if(!draft)return;
  const fail=message=>{byId('vtWorkErr35').textContent=message};
  const {key,tableId}=draft,r=tables34.lookup(tableId,key);
  if(!r)return fail('Dòng này không còn khả dụng. Kiểm tra lại quyền đọc.');
  const prior=task29(r.taskId)||tasks.find(v=>v.dataKey35===key);
  if(prior)return go(workRoute29(prior));
  const title=byId('vtJob35').value.trim(),dueDate=byId('vtDay35').value,due=byId('vtTime35').value;
  if(!title)return fail('Nhập tên công việc.');
  if(dueDate+'T'+due<=day28())return fail('Chọn hạn xử lý sau thời điểm hiện tại.');
  const t=makeTask29({title,dueDate,due,customer:r.name,project:r.name,brief:title,dataKey35:key,tableId35:tableId,
   docs:[[r.origin,r.item,format28(Date.now())]]});
  if(!persist28(records28)){
   tasks.splice(tasks.indexOf(t),1);names.delete(workRoute29(t));
   return fail('Chưa lưu được công việc trong thẻ này. Thử lại sau.');
  }
  draft=null;byId('vtDialog').close();go(workRoute29(t));notice('Đã lưu vào Việc của tôi.');
 });
 function automate(table,show){
  const text='Mỗi ngày lúc 16:30, tổng hợp các dòng cần theo dõi trong bảng “'+table.title+'” và gửi tôi duyệt.';
  show('Tự động hóa từ bảng','<div class="vtRead"><b>'+icon('Table2')+esc(table.title)+'</b><p>Quy trình đọc toàn bộ bảng trong phạm vi được cấp quyền. Bộ lọc tạm thời không áp dụng.</p></div>'+
   '<label>Yêu cầu cho Agent<textarea id="vtFlow35" rows="4" maxlength="600">'+esc(text)+'</textarea></label>'+
   '<p class="vtHint">Bản nháp sẽ mở trong Quy trình để kiểm tra nguồn dữ liệu, lịch và bước duyệt.</p>'+
   '<div class="vtEnd">'+button('tables34:close','Hủy')+button('data35:draft','Tạo bản nháp','Workflow','vtDark')+'</div>','vtFlow35');
 }
 function action(cmd){
  if(cmd!=='data35:draft'||!byId('vtFlow35'))return;
  const req=byId('vtFlow35').value.trim();
  if(!req)return byId('vtFlow35').focus();
  const parsed=parseTeam33(req);
  if(parsed.unknown.length||!parsed.assignments.every(a=>canAssign31(a.id))){
   byId('vtFlow35').oninput=e=>e.target.setCustomValidity('');byId('vtFlow35').setCustomValidity('Kiểm tra lại tên và trạng thái Agent.');byId('vtFlow35').reportValidity();return;
  }
  byId('vtDialog').close();
  flow34.fromChat(req,parsed.assignments.map(a=>a.id),tables34.currentTable());
 }
 return {action,task,date,automate};
})();
