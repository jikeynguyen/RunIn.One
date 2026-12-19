// Read only the visible rows. Matching keys are hints, never record identities.
function quality35(rows,editRow){
 const missing=[],groups=new Map(),flagged=new Set();
 const empty=v=>v==null||String(v).trim()==='';
 const key=v=>simplify(v).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 for(const r of rows){
  const fields=[],source=[],fixed=r.local?fields:source;
  if(empty(r.name)||r.name==='Chưa có khách hàng')fixed.push('khách hàng');
  if(empty(r.item))fixed.push('nội dung');
  // A task without a quote has no commercial value to reconcile yet.
  if(empty(r.amount)&&!r.ref?.startsWith('viec/'))fixed.push('giá trị');
  if(empty(r.owner))fields.push('người phụ trách');
  if(r.stage!==3){
   if(empty(r.next))fields.push('bước tiếp theo');
   if(empty(r.last))fields.push('ngày liên hệ gần nhất');
  }
  if(fields.length||source.length){
   missing.push({r,fields,source});
   flagged.add(r.id);
  }
  if(empty(r.name)||r.name==='Chưa có khách hàng'||empty(r.item))continue;
  const name=key(r.name),item=key(r.item);
  if(!name||!item)continue;
  const match=name+'|'+item;
  if(!groups.has(match))groups.set(match,[]);
  groups.get(match).push(r);
 }
 const repeats=[...groups.values()].filter(g=>g.length>1);
 for(const g of repeats)for(const r of g)flagged.add(r.id);
 const line=(r,action,meta)=>editRow(r,
  '<span><b>'+esc(r.name||'Chưa có khách hàng')+'</b><small>'+esc(r.item||'Chưa có nội dung')+'</small></span>'+
  '<span>'+meta+'</span><span class="q35Open">'+action+icon('ChevronRight')+'</span>','q35Row');
 const checks=missing.map(({r,fields,source})=>line(r,fields.length?'Bổ sung':'Đối chiếu',
  (fields.length?'<span>Thiếu '+esc(fields.join(', '))+'</span>':'')+
  (source.length?'<small>'+icon('Lock')+'Kiểm tra '+esc(source.join(', '))+' tại nguồn</small>':''))).join('');
 const matches=repeats.map((g,i)=>
  '<div class="q35Match"><small>Nhóm '+(i+1)+' · '+g.length+' dòng</small>'+
  g.map(r=>line(r,'Đối chiếu','<span>'+esc(r.owner||'Chưa phân công')+' · '+(empty(r.amount)?'Chưa có giá trị':num(r.amount)+' đ')+'</span>'+
   '<small>'+esc(r.origin||'Dòng nhập tay')+'</small>')).join('')+'</div>').join('');
 return '<section class="q35" aria-label="Chất lượng dữ liệu">'+
  '<div class="q35Summary">'+icon(flagged.size?'ListChecks':'CircleCheck')+
  '<b>'+num(flagged.size)+' / '+num(rows.length)+' dòng cần rà soát</b><small>Chỉ xét các dòng đang hiển thị</small></div>'+
  '<div class="q35Box"><h2>Thông tin còn thiếu <span>'+num(missing.length)+'</span></h2>'+
  (checks||'<p>Không phát hiện ô trống trong các trường đã kiểm tra.</p>')+'</div>'+
  '<div class="q35Box"><h2>Nhóm nghi trùng <span>'+num(repeats.length)+'</span></h2>'+
  (matches?'<p>Tên khách hàng và nội dung giống nhau sau khi chuẩn hóa. Đối chiếu mã hồ sơ và nguồn trước khi sửa. Các dòng được giữ riêng.</p>'+matches:
   '<p>Không có hai dòng cùng tên khách hàng và nội dung sau khi chuẩn hóa.</p>')+'</div></section>';
}
