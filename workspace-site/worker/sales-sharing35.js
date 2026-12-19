// Local draft of intended grants. No rows, filters or source credentials are saved here.
const sharing35=(()=>{
 const people=[['lan','Lan','L'],['huy','Huy','H'],['ha','Hà','H']];
 const groups=()=>[
  ...(role34()!=='staff'?[['dept','Phòng Kinh doanh','UsersRound']]:[]),
  ...(['ceo','admin'].includes(role34())?[['org','RunIn Demo','Building2']]:[])
 ];
 const key=table=>'sharing35-'+role34()+'-'+table.id;
 const valid=v=>v==='read'||v==='note';
 const read=table=>{
  const saved=load34(key(table),{});
  return Object.fromEntries([...people,...groups()].filter(([id])=>valid(saved?.[id])).map(([id])=>[id,saved[id]]));
 };
 const count=table=>Object.keys(read(table)).length;
 let context;
 function open(table,show){
  const grants=read(table),teams=groups();
  context={key:key(table),table};
  const row=([id,name,mark])=>{
   const access=grants[id]||'';
   const options=[['',access?'Thu hồi':'Chưa cấp'],['read','Chỉ xem'],['note','Sửa ghi chú']];
   return '<div class="sh35line"><i class="sh35avatar sh35-'+id+'">'+(mark.length===1?mark:icon(mark))+'</i>'+
    '<label for="sh35-'+id+'">'+name+'</label>'+
    '<select id="sh35-'+id+'">'+options.map(([value,label])=>'<option value="'+value+'"'+(access===value?' selected':'')+'>'+label+'</option>').join('')+'</select></div>';
  };
  const html='<section id="share35"><div class="sh35head">'+icon('Table2')+'<b>'+esc(table.title)+'</b><span>Mô phỏng</span></div>'+
   '<p>Chọn quyền trực tiếp cho từng người. Quyền sửa chỉ áp dụng cho ghi chú trong bảng.</p>'+
   '<div class="sh35list">'+people.map(row).join('')+'</div>'+
   (teams.length?'<div class="sh35teams">Theo nhóm</div>'+teams.map(row).join('')+'<p>Thu hồi quyền cá nhân vẫn giữ quyền được cấp qua nhóm.</p>':
    '<p>Vai trò nhân viên chỉ được chọn từng đồng nghiệp.</p>')+
   '<div class="sh35info">'+icon('Lock')+'<span>Mỗi người chỉ thấy dữ liệu được phép xem tại nguồn. Bản mô phỏng lưu lựa chọn trong thẻ này và không gửi lời mời.</span></div>'+
   '<p id="sh35error" role="alert" hidden></p><div class="sh35end">'+
   (Object.keys(grants).length?button('sharing35:clear','Thu hồi tất cả','','vtGhost'):'')+
   button('sharing35:cancel','Hủy')+button('sharing35:save','Lưu quyền','','vtDark')+'</div></section>';
  show('Chia sẻ bảng',html,'sh35-lan');
 }
 function action(full){
  const root=byId('share35'),dialog=byId('vtDialog');
  if(!root||!dialog?.open||!context||context.key!==key(context.table))return;
  if(full==='sharing35:cancel'){dialog.close();return}
  if(full==='sharing35:clear'){
   for(const el of root.querySelectorAll('select'))el.value='';
   root.querySelector('[data-do="sharing35:save"]').focus();return;
  }
  if(full!=='sharing35:save')return;
  const grants={};
  for(const [id] of [...people,...groups()]){
   const value=byId('sh35-'+id)?.value;
   if(valid(value))grants[id]=value;
  }
  if(!save34(context.key,grants)){
   const error=byId('sh35error');error.hidden=false;error.textContent='Chưa lưu được. Kiểm tra dung lượng của trình duyệt rồi lưu lại.';return;
  }
  dialog.close();context=null;render();
  notice(Object.keys(grants).length?'Đã lưu quyền chia sẻ mô phỏng trong thẻ này.':'Bảng để ở chế độ riêng tư.');
 }
 return {open,action,count};
})();
