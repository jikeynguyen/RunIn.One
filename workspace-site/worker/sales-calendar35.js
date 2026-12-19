// One personal appointment per source record, independent of the number of table views.
const calendar35=(()=>{
 const storeKey='linkedAppointments35';
 let editing=null;
 const validId=v=>typeof v==='string'&&/^[\w-]+$/.test(v);
 const today=()=>day28().slice(0,10);
 const dateLabel=d=>d===today()?'Hôm nay':d.split('-').reverse().join('/');
 const visible=a=>a&&validId(a.key)&&validId(a.tableId)&&tables34.canOpen(a.tableId,a.key);
 function read(){
  const items=load34(storeKey,[]);
  return Array.isArray(items)?items.filter(a=>a&&validId(a.key)&&validId(a.tableId)&&typeof a.date==='string'&&typeof a.time==='string'):[];
 }
 function get(key){
  const appointment=read().find(a=>a?.key===key);
  return visible(appointment)?appointment:null;
 }
 // Unavailable sources may block time, but their content is never exposed.
 const appointments=()=>read().filter(visible);
 const busy=()=>read().map(a=>({id:'a'+a.key,date:a.date,time:a.time,duration:30}));
 const conflict=(key,date,time)=>slots39.clash(planner39.busy(),{date,time,duration:30},'a'+key);
 function suggestion(key,date){
  return slots39.suggest(planner39.busy(),date||today(),30,'a'+key)[0]||{date:today(),time:''};
 }
 function unavailable(){
  byId('vtDialog')?.close();
  notice('Không mở được dòng dữ liệu liên quan. Kiểm tra quyền đọc và kết nối nguồn.');
 }
 function draft(item,show){
  if(!visible(item))return unavailable();
  const {key,tableId,name,title,date}=item;
  const existing=read().find(a=>a.key===key);
  if(existing&&!visible(existing))return unavailable();
  const slot=existing||suggestion(key,date);
  editing={key,tableId,name};
  const value=existing?.title||String(title||'Trao đổi với '+name).slice(0,160);
  show(existing?'Chỉnh sửa lịch hẹn':'Đặt lịch hẹn',
   '<form id="lcForm35"><div class="lcSource35">'+icon('Table2')+'<span>'+esc(name)+'</span></div>'+
   '<label>Tên lịch hẹn<input id="lcTitle35" required maxlength="160" value="'+esc(value)+'"></label>'+
   '<div class="vtPair"><label>Ngày hẹn<input id="lcDate35" required type="date" min="'+today()+'" max="9999-12-31" value="'+esc(slot.date)+'"></label>'+
   '<label>Giờ Việt Nam<input id="lcTime35" required type="time" step="60" value="'+esc(slot.time)+'"></label></div>'+
   '<p class="vtHint">Lịch hẹn kéo dài 30 phút và được lưu trong thẻ này. Khách hàng sẽ không nhận được lời mời.</p>'+
   '<p id="lcError35" role="alert"></p>'+
   '<div class="vtEnd">'+(existing?button('calendar35:remove','Xóa lịch','Trash2','lcDelete35'):'')+
   button('tables34:close','Hủy')+'<button type="submit" class="vtDark">Lưu lịch hẹn</button></div>'+
   '<div id="lcConfirm35" hidden><p>Xóa lịch hẹn này khỏi lịch của Minh? Dòng dữ liệu gốc vẫn được giữ.</p>'+
   '<div class="vtEnd">'+button('calendar35:keep','Giữ lại')+button('calendar35:delete','Xác nhận xóa','Trash2','lcDelete35')+'</div></div></form>',
   'lcTitle35');
 }
 function error(text,id){
  byId('lcError35').textContent=text;
  byId(id)?.focus();
 }
 document.addEventListener('submit',e=>{
  if(e.target.id!=='lcForm35')return;
  e.preventDefault();
  if(!editing||!visible(editing))return unavailable();
  if(!byId('lcConfirm35').hidden)return;
  const title=byId('lcTitle35').value.trim(),date=byId('lcDate35').value,time=byId('lcTime35').value;
  if(!title)return error('Nhập tên lịch hẹn.','lcTitle35');
  if(date+'T'+time<=day28())return error('Chọn thời điểm sau giờ hiện tại.',date<today()?'lcDate35':'lcTime35');
  const {key}=editing,items=read();
  if(conflict(key,date,time)){
   const slot=suggestion(key,date);
   return error('Khoảng thời gian này trùng lịch.'+(slot.time?' Có thể chọn '+slot.time+' · '+dateLabel(slot.date)+'.':''),'lcTime35');
  }
  if(!save34(storeKey,[...items.filter(a=>a?.key!==key),{...editing,title,date,time}]))return error('Chưa lưu được lịch vào thẻ này.');
  byId('vtDialog').close();editing=null;
  open(key);
  notice('Đã lưu lịch hẹn lúc '+time+' · '+dateLabel(date)+'.');
 });
 function open(key){
  if(!get(key))return unavailable();
  byId('vtDialog')?.close();
  planner39.selectEvent('a'+key,get(key).date);
 }
 function action(full){
  const [,op,key]=full.split(':');
  if(op==='open')return open(key);
  if(op==='row'||op==='edit'){
   const a=get(key);
   if(!a)return unavailable();
   if(op==='row')return tables34.openRow(a.tableId,key);
   return tables34.editDate(a.tableId,key);
  }
  if(!editing||!byId('lcForm35'))return;
  if(!visible(editing))return unavailable();
  const confirm=byId('lcConfirm35');
  if(op==='remove'||op==='keep'){
   confirm.hidden=op!=='remove';
   byId('lcForm35').querySelector('button[type=submit]').disabled=!confirm.hidden;
   if(!confirm.hidden)confirm.querySelector('button').focus();
   else byId('lcTitle35').focus();
  }
  if(op==='delete'&&!confirm.hidden){
   if(!save34(storeKey,read().filter(a=>a?.key!==editing.key)))return error('Chưa xóa được lịch trong thẻ này.');
   editing=null;byId('vtDialog').close();go('calendar');notice('Đã xóa lịch hẹn cá nhân.');
  }
 }
 return {get,draft,open,busy,appointments,action};
})();
