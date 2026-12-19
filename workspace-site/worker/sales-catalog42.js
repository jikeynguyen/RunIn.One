// Shared list for workflows and scheduled work. Keep search local to this view.
function catalog42(){
 const routine=page==='routines';
 const visible=store.items.filter(x=>visible45(x)&&(!routine||x.d.kind!=='manual'||x.active&&x.versions[x.active-1]?.d.kind!=='manual'));
 const label=routine?'Lịch tự động':'Quy trình',search=routine?'Tìm lịch…':'Tìm quy trình…';
 const prompt=routine?'Mỗi ngày lúc 16:30, @CaNhan tổng hợp việc cần xử lý…':'Nhờ @STEM rà danh mục, @Sales soạn báo giá cho Sao Khuê và trình trưởng phòng duyệt…';
 const rows=visible.map(x=>{
  const d=x.d,r=store.history.find(t=>t.flowId===x.id),live=x.versions[x.active-1]?.d;
  const steps=nodes42(d),meta=caps[d.scope]+' · '+(routine?schedule(live||d):steps.length+' bước · '+triggers[d.kind]);
  const state=status(x),name=title(x)||'Chưa đặt tên';
  const glyphs=steps.slice(0,5).map(n=>{
   const [kind,ic]=types[n.kind]||['Bước','Workflow'];
   return '<i class="fcGlyph42 fc-'+esc(n.kind)+'" title="'+esc(kind+' · '+n.title)+'">'+icon(ic)+'</i>';
  }).join('')+(steps.length>5?'<small>+'+(steps.length-5)+'</small>':'');
  const key=compact([name,meta,state,d.kind==='event'?d.event:'',...steps.map(n=>n.title+' '+(n.source||''))].join(' '));
  return '<li data-key42="'+esc(key)+'">'+act('flow34:'+(routine?'schedule':'open')+':'+x.id,
   '<span class="fcName42"><i>'+icon(routine?'CalendarClock':'Workflow')+'</i><span><b>'+esc(name)+'</b><small>'+esc(meta)+'</small></span></span>'+
   '<span class="fcSteps42" aria-hidden="true">'+glyphs+'</span>'+
   '<span class="fcRun42">'+(r?esc(r.status)+'<small>'+esc(format28(r.created))+'</small>':'Chưa chạy thử')+'</span>'+
   '<span class="fcStatus42'+(x.active?' live':dirty(x)?' draft':'')+'">'+esc(state)+'</span>'+icon('ChevronRight'),'fcRow42')+'</li>';
 }).join('');
 return '<section class="fc42"><div class="fcHead42"><h1>'+label+'</h1>'+
  act('library',icon('Library')+'Thư viện mẫu','','Thư viện mẫu')+act('monitor',icon('Activity')+'Giám sát','','Giám sát')+
  b('new',routine?'Tạo lịch':'Tạo quy trình','Plus','flPrimary')+'</div>'+
  '<div class="fcCreate42">'+icon('Sparkles')+'<input id="flCreate" aria-label="Mô tả công việc cho Agent" maxlength="1000" autocomplete="off" placeholder="'+esc(prompt)+'">'+
  '<button type="button" data-at42="" aria-label="Chọn Agent" title="Chọn Agent" aria-controls="fcMenu42" aria-expanded="false">'+icon('AtSign')+'</button>'+
  b('draft','Tạo bản nháp','ArrowUp','fcDraft42','Tạo bản nháp')+
  '<div id="fcMenu42" role="group" aria-label="Chèn tên Agent" hidden></div></div>'+
  '<div class="fcBar42"><b>'+(routine?'Lịch và sự kiện':'Tất cả quy trình')+' <span id="fcCount42" aria-live="polite">'+visible.length+'</span></b>'+
  '<label>'+icon('Search')+'<input type="search" id="fcFind42" maxlength="130" aria-label="'+search.slice(0,-1)+'" placeholder="'+search+'"></label></div>'+
  '<div class="fcCols42" aria-hidden="true"><span>'+(routine?'Tên lịch':'Tên quy trình')+'</span><span class="fcSteps42">Các bước</span><span class="fcRun42">Lần thử gần nhất</span><span>Trạng thái</span></div>'+
  '<ul>'+rows+'</ul><p id="fcEmpty42"'+(visible.length?' hidden':'')+'>'+(visible.length?'Không tìm thấy kết quả phù hợp.':'Chưa có mục nào. Nhập yêu cầu để tạo bản nháp đầu tiên.')+'</p>'+
  '<p class="fcFoot42">'+icon('Info')+(routine?'Lịch đã bật chỉ lưu cấu hình trong bản mô phỏng, chưa chạy nền.':'Bản mô phỏng chỉ lưu trên thẻ này. Các lượt chạy thử không cập nhật dữ liệu thật.')+'</p></section>';
}
function catalogPicker42(show){
 const menu=byId('fcMenu42'),input=byId('flCreate');if(!menu||!input)return;
 const token=show&&mentionAt33(input.value,input.selectionStart),q=token&&compact(token.term);
 const matches=token?agents26.filter(a=>compact(a.name+' '+a.tag).includes(q)):[];
 menu.hidden=!matches.length;
 menu.parentElement.querySelector('[data-at42]').setAttribute('aria-expanded',String(!menu.hidden));
 menu.innerHTML=matches.map(a=>'<button type="button" data-pick42="'+esc(a.id)+'">'+face29(a)+esc(a.name)+'<small>@'+esc(a.tag)+'</small></button>').join('');
}
document.addEventListener('input',e=>{
 if(e.target.id==='flCreate')catalogPicker42(true);
 if(e.target.id!=='fcFind42')return;
 const q=compact(e.target.value);let count=0;
 for(const row of e.target.closest('.fc42').querySelectorAll('[data-key42]')){
  row.hidden=!row.dataset.key42.includes(q);if(!row.hidden)count++;
 }
 byId('fcCount42').textContent=count;
 byId('fcEmpty42').hidden=count>0;
});
document.addEventListener('click',e=>{
 const menu=byId('fcMenu42');if(!menu)return;
 const input=byId('flCreate'),btn=e.target.closest('[data-at42],[data-pick42]');
 if(!btn){if(!menu.hidden&&e.target!==input)catalogPicker42(false);return}
 const token=mentionAt33(input.value,input.selectionStart),id=btn.dataset.pick42;
 if(id&&token){
  input.setRangeText('@'+agent(id).tag+' ',token.start,token.end,'end');
 }else if(!id&&menu.hidden&&!token){
  const prefix=input.selectionStart&&!/\s$/.test(input.value.slice(0,input.selectionStart))?' ':'';
  input.setRangeText(prefix+'@',input.selectionStart,input.selectionEnd,'end');
 }
 input.focus();catalogPicker42(!id&&menu.hidden);
});
document.addEventListener('keydown',e=>{
 const menu=byId('fcMenu42');if(!menu||menu.hidden||e.isComposing)return;
 if(e.key==='Escape'){e.preventDefault();catalogPicker42(false);byId('flCreate').focus()}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&(e.target.id==='flCreate'||menu.contains(e.target))){
  const options=Array.from(menu.querySelectorAll('button')),idx=options.indexOf(e.target);
  e.preventDefault();
  options[(idx<0?(e.key==='ArrowDown'?0:options.length-1):idx+(e.key==='ArrowDown'?1:-1)+options.length)%options.length]?.focus();
 }
});
