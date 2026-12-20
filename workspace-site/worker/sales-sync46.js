// Local source simulation. Persist references and events only, never credentials or file contents.
const sync46=(()=>{
 const folders={
  drive:{name:'Quy định nội bộ',provider:'Google Drive',symbol:'Cloud',refs:['travel','sales']},
  s3:{name:'Học liệu nhân viên',provider:'S3 nội bộ',symbol:'Database',refs:['robot','it']},
  stem:{name:'Hồ sơ STEM',provider:'Thư mục dự án',symbol:'FolderKanban',refs:['cva','stem']}
 };
 const intervals={manual:'Thủ công',daily:'Hằng ngày lúc 08:00',weekly:'Thứ hai lúc 08:00'};
 const key=id=>'sync46:'+role34()+':'+id;
 const editable=set=>preview34&&(set.id==='personal'||Array.isArray(set.ids))&&security45.policy('sensitive').read;
 const available=folder=>api45.docs().filter(d=>d.sample&&folders[folder].refs.includes(d.id));
 function load(id){
  if(!preview34||!security45.policy('sensitive').read)return [];
  const rows=api45.get(key(id),[]);
  return Array.isArray(rows)?rows.filter(r=>r&&Object.hasOwn(folders,r.folder)&&Array.isArray(r.refs)):[];
 }
 function ids(id){
  const rows=load(id);
  if(!rows.length)return [];
  const refs=new Set(rows.flatMap(r=>r.refs.filter(x=>folders[r.folder].refs.includes(x))));
  return api45.docs().filter(d=>d.sample&&refs.has(d.id)).map(d=>d.id);
 }
 const count=id=>load(id).length;
 const ctl=(op,title,symbol='',kind='')=>button('kb45:sync:'+op,title,symbol,kind);
 const badge=(text,kind='')=>'<span class="syTag '+kind+'">'+esc(text)+'</span>';
 const files=docs=>'<ul>'+docs.map(d=>'<li>'+icon('FileText')+'<span>'+esc(d.title)+'</span><small>v'+esc(d.version)+'</small></li>').join('')+'</ul>';
 const heading=(symbol,name,detail,tail='')=>'<div class="syHead"><i>'+icon(symbol)+'</i><div><h3>'+esc(name)+'</h3><small>'+esc(detail)+'</small></div>'+tail+'</div>';
 const schedule=selected=>'<label class="syTime">Lịch đồng bộ mẫu<select id="syInterval46">'+Object.entries(intervals).map(([key,title])=>
  '<option value="'+key+'"'+(selected===key?' selected':'')+'>'+esc(title)+'</option>').join('')+'</select></label>';
 let pane={};
 function configure(choices,current){
  const id=current?.folder||pane.folder,docs=available(id);
  const selection=current?'':'<div class="syPick">'+choices.map(k=>'<button type="button" data-do="kb45:sync:pick:'+k+'" aria-pressed="'+(id===k)+'">'+
   icon(folders[k].symbol)+'<span>'+esc(folders[k].provider)+'<small>'+esc(folders[k].name)+'</small></span></button>').join('')+'</div>';
  return '<div class="syBlock sySetup"><h3>'+(current?'Sửa lịch · '+esc(folders[id].name):'Chọn thư mục mẫu')+'</h3>'+selection+
   '<small>Chỉ các tài liệu được phép đọc sẽ xuất hiện trong bộ. Tệp gốc giữ nguyên quyền truy cập.</small>'+files(docs)+
   '<div class="syActions">'+schedule(current?.interval||'manual')+'<div class="ka45">'+ctl('cancel','Hủy','','kghost45')+
   (current?ctl('save:'+id,'Lưu lịch','Check','kprimary45'):ctl('add:'+id,'Thêm và đồng bộ','RefreshCw','kprimary45'))+'</div></div></div>';
 }
 function connector(row,here){
  const id=row.folder,folder=folders[id],docs=available(id).filter(d=>row.refs.includes(d.id));
  const status=row.paused?badge('Tạm dừng','off'):row.error?badge('Lỗi đồng bộ','warn'):badge('Đã đồng bộ');
  const info=folder.provider+' · '+docs.length+' tài liệu · '+intervals[row.interval];
  const actions=(row.paused?'':ctl('run:'+id,row.error?'Thử lại':'Đồng bộ ngay','RefreshCw'))+
   ctl('pause:'+id,row.paused?'Tiếp tục':'Tạm dừng',row.paused?'Play':'Pause','kghost45')+
   ctl('edit:'+id,'Sửa lịch','CalendarClock','kghost45')+ctl('remove:'+id,'Gỡ nguồn','Unlink','kghost45');
  const confirm='<div class="syActions syConfirm"><span>Gỡ nguồn khỏi bộ này? Tệp gốc và các tài liệu đã thêm riêng vẫn được giữ.</span>'+
   '<div class="ka45">'+ctl('cancel','Hủy')+ctl('confirm:'+id,'Xác nhận gỡ','Unlink')+'</div></div>';
  const history='<details'+(here==='history'?' open':'')+'><summary>Nhật ký đồng bộ</summary>'+
   row.events.map(e=>'<div class="syLog"><small>'+esc(format28(e.at))+'</small><span>'+esc(e.text)+'</span></div>').join('')+
   (row.paused||row.error?'':ctl('error:'+id,'Mô phỏng lỗi kết nối','CircleAlert','kghost45'))+'</details>';
  return '<div class="syBlock">'+heading(folder.symbol,folder.name,info,status)+
   (row.error?'<p class="syError">Kết nối mẫu bị gián đoạn. Lần chạy lỗi giữ nguyên các tài liệu đã đồng bộ.</p>':'')+
   '<div class="syActions"><small>Thành công gần nhất · '+esc(format28(row.last))+'</small><div class="ka45">'+actions+'</div></div>'+
   (here==='remove'?confirm:here==='edit'?configure([],row):'')+
   '<details><summary>Tài liệu từ nguồn ('+docs.length+')</summary>'+files(docs)+'</details>'+history+'</div>';
 }
 function provenance(set,docs,canEdit){
  const own=docs.filter(d=>set.ids?set.ids.includes(d.id):d.collection===set.id);
  const issuers=new Map();
  for(const d of own){
   if(!issuers.has(d.issuer))issuers.set(d.issuer,[]);
   issuers.get(d.issuer).push(d);
  }
  if(!own.length)return '';
  return '<div class="syBlock">'+heading('FolderOpen',canEdit?'Tài liệu đã thêm trực tiếp':'Nguồn tài liệu dùng chung',
   'Cập nhật thủ công · '+own.length+' tài liệu',canEdit?'':badge('Chỉ đọc','off'))+
   [...issuers].map(([name,list])=>'<details'+(canEdit?'':' open')+'><summary>'+esc(name)+' ('+list.length+')</summary>'+files(list)+'</details>').join('')+'</div>';
 }
 const choices=rows=>Object.keys(folders).filter(id=>!rows.some(r=>r.folder===id)&&available(id).length);
 function view(set,docs){
  const canEdit=editable(set),rows=canEdit?load(set.id):[],options=canEdit?choices(rows):[];
  if(pane.key!==key(set.id))pane={};
  const creating=pane.op==='pick'&&options.includes(pane.folder);
  const action=options.length&&!creating?ctl('new','Thêm nguồn','Plus','kprimary45'):'';
  const hint=canEdit?'Mô phỏng trên máy. Lịch chỉ để xem trước. Bấm đồng bộ để chạy thử trong thẻ này.':
   'Dữ liệu mẫu. Chỉ người quản lý bộ dùng chung có thể thay đổi nguồn. Bạn có thể thử đồng bộ trong bộ cá nhân.';
  return '<section class="ksync46"><div class="syActions"><div><h3>Nguồn đồng bộ</h3><small>'+hint+'</small></div>'+action+'</div>'+
   (creating?configure(options):'')+
   (!rows.length&&!creating&&canEdit?'<div class="syBlank">'+icon('FolderPlus')+(options.length?'Thêm thư mục mẫu từ Google Drive, S3 nội bộ hoặc dự án.':'Chưa có thư mục mẫu trong phạm vi được đọc.')+'</div>':'')+
   rows.map(r=>connector(r,pane.folder===r.folder?pane.op:'')).join('')+provenance(set,docs,canEdit)+'</section>';
 }
 function action(op,id,extra,set,docs,repaint){
  if(!set||!editable(set))return notice('Bạn chưa có quyền thay đổi nguồn của bộ này.');
  const rows=load(set.id),options=choices(rows),row=rows.find(r=>r.folder===id);
  if(op==='new')return action('pick',options[0],extra,set,docs,repaint);
  if(op==='cancel'){pane={};return repaint()}
  if(op==='pick'&&options.includes(id)||row&&['remove','edit'].includes(op)){
   pane={key:key(set.id),op,folder:id};return repaint();
  }
  const active=kind=>pane.key===key(set.id)&&pane.op===kind&&pane.folder===id;
  const interval=byId('syInterval46')?.value;
  let entry=row,now=Date.now(),message='',showLog=false;
  if(op==='add'&&active('pick')&&options.includes(id)&&Object.hasOwn(intervals,interval)){
   entry={folder:id,refs:[],interval,events:[],paused:false};
   rows.unshift(entry);
  }else if(!row)return;
  if(op==='confirm'&&active('remove')){
   rows.splice(rows.indexOf(row),1);
   message='Đã gỡ nguồn khỏi bộ tri thức.';
  }else if(op==='pause'){
   row.paused=!row.paused;
   message=row.paused?'Đã tạm dừng nguồn.':'Đã bật lại nguồn.';
  }else if(op==='save'&&active('edit')&&Object.hasOwn(intervals,interval)){
   row.interval=interval;message='Đã lưu lịch mẫu · '+intervals[interval];
  }else if(op==='error'&&!entry.paused){
   entry.error=true;message='Lỗi kết nối mô phỏng. Chưa cập nhật tài liệu.';showLog=true;
  }else if((op==='add'&&!row||op==='run')&&!entry.paused){
   const existing=new Set([...(set.ids||[]),...rows.flatMap(r=>r.refs)]);
   entry.refs=available(id).map(d=>d.id);
   const added=entry.refs.filter(k=>!existing.has(k)).length;
   entry.last=now;entry.error=false;
   message='Đã kiểm tra '+entry.refs.length+' tài liệu · Thêm '+added+' · Đã có '+(entry.refs.length-added);
   showLog=true;
  }else return;
  if(op!=='confirm')entry.events=[{at:now,text:message},...entry.events].slice(0,20);
  if(!api45.put(key(set.id),rows))return;
  pane=showLog?{key:key(set.id),op:'history',folder:id}:{};
  repaint();notice(message);
 }
 return {view,action,ids,count};
})();
