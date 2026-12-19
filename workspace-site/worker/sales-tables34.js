// Virtual tables reference the employee's existing work. Only annotations and manual rows are editable.
const tables34=(()=>{
 const views=[['grid','Dữ liệu','Table2'],['report','Phân tích','ChartColumn'],['quality','Chất lượng','ListChecks']];
 const stages=['Tiếp nhận','Đang xử lý','Chờ phản hồi','Hoàn tất'];
 const types=[['all','Cơ hội CRM, công việc và báo giá'],['records','Báo giá của tôi'],['stem','CRM mẫu · STEM Quảng Ninh'],['manual','Nhập tại RunIn.One']];
 const linked=[{id:'sales',title:'Cơ hội kinh doanh',kind:'all'},{id:'quotes',title:'Báo giá của tôi',kind:'records'}];
 const day=()=>day28().slice(0,10);
 const shifted=(iso,n)=>new Date(Date.parse(iso)+n*86400000).toISOString().slice(0,10);
 const dateText=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'—';
 const money=x=>x==null?'Chưa có giá':num(x)+' đ';
 const total=rows=>rows.reduce((n,r)=>n+(r.amount||0),0);
 const label=(op,name,ic='',cl='')=>button('tables34:'+op,name,ic,cl);
 const opt=(pairs,value)=>pairs.map(([id,name])=>'<option value="'+esc(id)+'"'+(String(id)===String(value)?' selected':'')+'>'+esc(name)+'</option>').join('');
 const status=(i)=>'<span class="vtStatus vtS'+i+'">'+stages[i]+'</span>';
 const people=['Minh','Lan','Huy','Hà'];
 const person=name=>'<span class="vtOwner"><i class="vtP'+(people.indexOf(name)+1)+'">'+esc(name[0]||'?')+'</i>'+esc(name)+'</span>';
 const calDate=()=>day().slice(0,7)+'-01';
 let mode='grid',term='',filter='',origin='',sort='due',dir=1,month='',modal='',pending='',data=null,dragId='';
 function table(){return [...linked,...data.custom].find(t=>t.id===data.id)||linked[0]}
 function stem(){
  if(!connect34.can('CRM','read'))return [];
  const crm=connect34.crm();
  const phases={'Đang khảo sát':0,'Đang báo giá':1,'Chờ phản hồi':2,'Đã xác nhận':3};
  return [
   ['qn001',crm.name,crm.id+' · '+crm.status,'Quảng Ninh',1450000000,'Minh',phases[crm.status]??0,1,85,9,['Chốt danh mục thiết bị','Lập báo giá','Theo dõi phản hồi','Kiểm tra hồ sơ'][phases[crm.status]]],
   ['qn002','Tiểu học Hải Minh','Phòng học STEM','Hải Minh',1320000000,'Huy',1,2,65,4,'Hoàn thiện bảng thiết bị'],
   ['qn003','THCS Hải Minh','Thiết bị thực hành','Hải Minh',1800000000,'Minh',1,5,75,3,'Xác nhận hạ tầng'],
   ['qn004','Trường Hiệp Hòa','Học liệu STEM','Quảng Ninh',null,'Lan',0,6,30,8,'Liên hệ lịch khảo sát']
  ].map(([id,name,item,area,amount,owner,stage,days,prob,ago,next])=>({id,name,item,area,amount,owner,stage,due:shifted(data.anchor,days),prob,last:shifted(data.anchor,-ago),next,origin:'CRM mẫu · '+id.toUpperCase(),note:'',...(id==='qn001'?{ref:'crm',sourceState:crm.status,origin:'CRM mẫu · '+crm.id+' · Bản '+crm.revision}:{})}));
 }
 function system(record){return record.sourceName?.startsWith('ERP')?'ERP':'MISA'}
 function refs(kind){
  const rows=records28.filter(r=>connect34.can(system(r),'read')).map(r=>{
   const t=task29(r.task),s=t&&state29(t);
   return {id:'quote-'+r.id,key:t?.dataKey35||'task-'+r.task,taskId:r.task,system:system(r),name:r.customer||'Chưa có khách hàng',
    item:r.id+' · '+r.x.name,area:r.x.store?'Kho '+r.x.store:'Chưa gắn khu vực',amount:r.x.price*r.qty,
    owner:s?.owner||'Minh',stage:({draft:1,returned:1,waiting:2,approved:delivery45(r)?2:1,rejected:3})[r.state],
    due:'',prob:null,last:'',next:s?.next||'Mở hồ sơ',origin:r.sourceName+' · '+r.asOf,sourceState:statusText28(r),ref:route28(r),note:''};
  });
  if(kind==='records')return rows;
  const tasksOnly=tasks.filter(t=>t.customer&&!t.dataKey35&&!owned29(t)).map(t=>{
   const s=state29(t);
   return {id:'task-'+t.id,key:'task-'+t.id,taskId:t.id,system:'RunIn.One',name:t.customer,item:t.title,area:'Chưa gắn khu vực',amount:null,owner:s.owner,stage:t.done?3:s.job?1:0,
    due:'',prob:null,last:'',next:s.next,origin:'Việc của tôi'+(links38.of(t)?' · '+links38.of(t).name:''),sourceState:s.lane==='done'?'Đã xong':'Đang mở',ref:workRoute29(t),note:''};
  });
  return [...rows,...tasksOnly,...stem()];
 }
 const catalog=()=>[...linked,...data.custom];
 // Resolve the origin separately from annotations, linked tasks and calendar entries.
 function sourceRows(t){
  const base=t.kind==='manual'?[]:t.kind==='stem'?stem():refs(t.kind);
  const rows=[...base,...(data.rows[t.id]||[])];
  const origins=new Set(rows.filter(r=>!r.taskId).map(r=>r.id));
  return rows.filter(r=>!r.taskId||!origins.has(r.key));
 }
 function canOpen(tableId,key){
  if(!data)init();
  const t=catalog().find(t=>t.id===tableId);
  return !!t&&sourceRows(t).some(r=>(r.key||r.id)===key);
 }
 function allRows(t=table()){
  return sourceRows(t).map(r=>{
   const key=r.key||r.id,task=r.taskId?task29(r.taskId):tasks.find(task=>task.dataKey35===key);
   const notes=data.notes[t.id]||{},overlay={...(notes[key]||{}),...(notes[r.id]||{})};
   const appt=calendar35.get(key);
   const local={...r,...overlay};
   return {...local,key,taskId:task?.id,appt,system:r.system||(r.local?'RunIn.One':'CRM'),
    planned:local.due,due:appt?.date||local.due};
  });
 }
 function openRow(tableId,key,edit=false){
  init();
  const target=catalog().find(t=>t.id===tableId);
  const r=target&&allRows(target).find(x=>x.key===key);
  if(!r)return notice('Không mở được dòng này. Kiểm tra bảng và quyền đọc nguồn.');
  const changed=data.id!==tableId;
  data.id=tableId;save();
  if(changed||!visible().some(x=>x.key===key))term=filter=origin='';
  if(changed)mode='grid';
  if(page!=='tables')go('tables');else render();
  modal=r.id;
  if(edit)data35.date(r,table(),show);else details(r);
 }
 function related(task){
  if(!data)init();
  const key=task.dataKey35||'task-'+task.id;
  const ids=[task.tableId35,data.id,'sales','quotes'].filter(Boolean);
  const id=ids.find(t=>canOpen(t,key));
  if(!id)return '';
  const app=calendar35.get(key);
  return '<div class="vtRelated35">'+label('back:'+id+':'+key,'Xem dòng dữ liệu','Database')+
   (app?button('tables34:appointment:'+key,'Lịch hẹn · '+dateText(app.date)+' · '+app.time,'CalendarDays'):'')+'</div>';
 }
 function visible(){
  const q=compact(term);
  return allRows().filter(r=>(!origin||r.system===origin)&&(filter===''||r.stage===Number(filter))&&(!q||compact([r.name,r.item,r.area,r.owner,r.next,r.note,r.system,r.origin,stages[r.stage]].join(' ')).includes(q)))
   .sort((a,b)=>{
    const x=a[sort],y=b[sort],missing=v=>v==null||v==='';
    if(missing(x)||missing(y))return Number(missing(x))-Number(missing(y));
    return dir*(typeof x==='number'?x-y:String(x).localeCompare(String(y),'vi'));
   });
 }
 const editRow=(r,html,cl='')=>act('tables34:row:'+r.id,html,cl,'Xem chi tiết · '+r.name);
 const late=r=>r.due&&r.due<day()&&r.stage!==3;
 const due=r=>'<span class="'+(late(r)?'vtLate':'')+'">'+(r.due?.slice(0,4)===day().slice(0,4)?dateText(r.due):r.due?r.due.split('-').reverse().join('/'):'—')+'</span>';
 function grid(rows){
  const head=[['name','Khách hàng'],['system','Nguồn'],['amount','Giá trị'],['owner','Phụ trách'],['stage','Giai đoạn'],['due','Liên hệ tiếp']];
  const link=(r,op,ic,text,exists)=>act('tables34:'+op+':'+r.id,icon(ic),'vtQuick35'+(exists?' linked35':''),text+' · '+r.name);
  return '<div class="vtScroll"><table><thead><tr>'+head.map(([k,title])=>'<th'+(sort===k?' aria-sort="'+(dir===1?'ascending':'descending')+'"':'')+'>'+label('sort:'+k,title,sort===k?dir===1?'ArrowUp':'ArrowDown':'ArrowUpDown')+'</th>').join('')+'<th class="vtLinksTitle35">Việc và lịch</th></tr></thead><tbody>'+
  rows.map(r=>'<tr><td>'+editRow(r,'<b>'+esc(r.name)+'</b><small class="vtItem35">'+esc(r.item)+'</small><small class="vtMeta35">'+esc(r.system)+' · '+esc(r.owner)+'</small>','vtName')+'</td>'+
    '<td><span class="vtOrigin35" title="'+esc(r.origin)+'"><i class="vtSrc'+(r.system==='CRM'?'C':r.system==='MISA'?'M':r.system==='ERP'?'E':'R')+'"></i>'+esc(r.system)+'</span></td>'+
    '<td class="vtNum">'+(r.amount==null?'—':money(r.amount))+'</td><td>'+person(r.owner)+'</td><td>'+(r.sourceState==='Đã từ chối'?'<span class="vtStatus">Đã từ chối</span>':status(r.stage))+'</td>'+
    '<td>'+editRow(r,due(r)+(r.appt?'<small>'+esc(r.appt.time)+' · Đã hẹn</small>':r.due?'<small>Dự kiến</small>':''),'vtDate35')+'</td>'+
    '<td><div class="vtLinks35">'+link(r,'task',r.taskId?'SquareCheckBig':'ListPlus',r.taskId?'Mở việc':'Tạo việc',r.taskId)+
    link(r,'date',r.appt?'CalendarCheck':'CalendarPlus',r.appt?'Mở lịch hẹn':'Đặt lịch hẹn',r.appt)+
    act('tables34:row:'+r.id,icon('ChevronRight'),'vtQuick35','Chi tiết · '+r.name)+'</div></td></tr>').join('')+'</tbody></table></div>';
 }
 function board(rows){
  return '<div class="vtBoard">'+stages.map((_,i)=>{
   const cards=rows.filter(r=>r.stage===i);
   return '<section data-vt-drop="'+i+'"><div>'+status(i)+'<small>'+cards.length+'</small></div>'+cards.map(r=>
    '<div draggable="true" data-vt-drag="'+esc(r.id)+'">'+editRow(r,'<b>'+esc(r.name)+'</b><small>'+esc(r.item)+'</small><span>'+money(r.amount)+'</span><span>'+person(r.owner)+due(r)+'</span>','vtCard')+'</div>').join('')+
    label('new:'+i,'Thêm dòng','Plus','vtGhost')+'</section>';
  }).join('')+'</div><p class="vtHint">Kéo thẻ để đổi bước theo dõi nội bộ. Trạng thái phê duyệt tại nguồn được giữ nguyên.</p>';
 }
 function calendar(rows){
  const first=new Date(month),offset=(first.getUTCDay()+6)%7;
  const size=Math.ceil((new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()+offset)/7)*7;
  const tiles=Array.from({length:size},(_,i)=>{
   const iso=shifted(month,i-offset);
   return '<div class="'+(iso===day()?'vtToday':iso.slice(0,7)!==month.slice(0,7)?'vtOut':'')+'"><span>'+Number(iso.slice(8))+'</span>'+
    rows.filter(r=>r.due===iso).map(r=>editRow(r,(r.appt?esc(r.appt.time)+' · ':'')+esc(r.name),'vtAppointment vtS'+r.stage)).join('')+'</div>';
  });
  const undated=rows.filter(r=>!r.due);
  return '<p class="vtHint vtAbout35">Ngày liên hệ của các dòng trong bảng. Chỉ mục có giờ cụ thể đã được thêm vào Lịch và họp.</p><div class="vtMonth">'+act('tables34:month:-1',icon('ChevronLeft'),'','Tháng trước')+'<b>Tháng '+month.slice(5,7)+'/'+month.slice(0,4)+'</b>'+act('tables34:month:1',icon('ChevronRight'),'','Tháng sau')+label('month:0','Hôm nay')+'</div>'+
   '<div class="vtScroll"><div class="vtCalendar">'+['T2','T3','T4','T5','T6','T7','CN'].map(d=>'<b>'+d+'</b>').join('')+tiles.join('')+'</div></div>'+
   (undated.length?'<p class="vtHint">Chưa có ngày liên hệ</p>'+timeline(undated):'');
 }
 function timeline(rows){
  return '<div class="vtTime">'+rows.slice().sort((a,b)=>(a.due||'~').localeCompare(b.due||'~')).map(r=>
   editRow(r,'<span>'+due(r)+'</span><i></i><span><b>'+esc(r.name)+'</b><small>'+esc(r.next||r.item)+' · '+esc(r.owner)+'</small></span>'+status(r.stage),'vtEvent')).join('')+'</div>';
 }
 function groups(rows,key){
  const grouped=new Map();
  for(const r of rows){
   const val=r[key];if(!grouped.has(val))grouped.set(val,[]);
   grouped.get(val).push(r);
  }
  return [...grouped];
 }
 function dashboard(rows){
  const priced=rows.filter(r=>r.amount!=null);
  const series=(key,title)=>'<section><h2>'+title+'</h2>'+groups(rows,key).sort((a,b)=>b[1].length-a[1].length).map(([k,items])=>
   '<div class="vtBar"><span>'+(key==='stage'?status(k):person(k))+'</span><i><i style="width:'+Math.round(items.length*100/rows.length)+'%"></i></i><b>'+items.length+'</b></div>').join('')+'</section>';
  return '<div class="vtKpi"><div><small>Giá trị · '+priced.length+'/'+rows.length+' dòng có giá</small><b>'+(priced.length?money(total(priced)):'—')+'</b></div>'+
  '<div><small>Đang theo dõi</small><b>'+rows.filter(r=>r.stage!==3).length+'</b></div><div><small>Quá hẹn</small><b>'+rows.filter(late).length+'</b></div></div>'+
  '<div class="vtReport">'+series('stage','Giai đoạn theo dõi')+series('owner','Phân công')+'</div>';
 }
 function areas(rows){
  return '<div class="vtAreas">'+groups(rows,'area').map(([name,items])=>'<section><h2>'+icon('MapPin')+esc(name)+'<small>'+items.length+'</small></h2>'+
   items.map(r=>editRow(r,'<span>'+esc(r.name)+'</span><small>'+money(r.amount)+'</small>'+icon('ChevronRight'),'vtLine')).join('')+'</section>').join('')+'</div>'+
   '<p class="vtHint">Hồ sơ liên kết được nhóm theo kho cấp hàng. Dòng CRM và dữ liệu nhập tay dùng khu vực khách hàng.</p>';
 }


 function renderRows(){
  const rows=visible();
  const layout={grid,board,calendar,time:timeline,report:dashboard,area:areas,quality:v=>quality35(v,editRow)};
  const empty='<div class="vtEmpty">'+icon('SearchX')+(origin||term||filter!==''?'Không tìm thấy dòng phù hợp.'+label('clear','Bỏ bộ lọc'):'Bảng chưa có dữ liệu.'+label('new','Thêm dòng','Plus'))+'</div>';
  return (rows.length?layout[mode](rows):empty)+(mode==='grid'&&rows.length?'<div class="vtBelow35">'+label('new','Thêm dòng','Plus','vtGhost')+'<small>'+rows.length+' / '+allRows().length+' dòng</small><small>'+icon('Lock')+'Dữ liệu mẫu · Nguồn chỉ đọc</small></div>':
   '<div class="vtFoot"><span>'+rows.length+' / '+allRows().length+' dòng</span><span>'+icon('Lock')+'Nguồn chỉ đọc · Mô phỏng</span></div>');
 }
 function paint(){byId('vtResult').innerHTML=renderRows()}
 function save(){
  if(!save34('tables',data))notice('Chưa thể lưu qua lần tải lại. Giữ thẻ này mở để tiếp tục.');
 }
 function init(){
  if(!month)month=calDate();
  data=load34('tables',null)||data||{id:'sales',custom:[],rows:{},notes:{},anchor:day()};
 }
 function pick(id){
  data.id=id;mode='grid';month=calDate();sort='due';dir=1;term=filter=origin=modal='';save();render();
 }
 function view(){
  init();
  const choices=catalog().map(t=>[t.id,t.title]);
  const count=sharing35.count(table());
  const active=['report','quality'].includes(mode)?mode:'grid';
  const rows=allRows(),systems=[...new Set(rows.map(r=>r.system))];
  if(!systems.includes(origin))origin='';
  const layouts=[['grid','Bảng'],['board','Kanban theo giai đoạn'],['calendar','Theo ngày liên hệ'],['time','Dòng thời gian'],['area','Theo khu vực']];
  const contents='<section id="vt34"><div class="vtTop"><h1>Không gian dữ liệu</h1><div>'+
    label('sources','Nguồn dữ liệu','Database')+label('create','Tạo bảng','Plus','vtDark')+'</div></div>'+
   '<div class="vtBand35"><div class="vtTitle">'+icon('TableProperties')+'<select id="vtTable" aria-label="Chọn bảng">'+opt(choices,data.id)+'</select>'+icon('ChevronDown')+'</div>'+
   '<div class="vtOps35">'+label('flow','Tự động hóa','Workflow')+label('share','Chia sẻ'+(count?' · '+count:''),'UsersRound')+label('export','Xuất CSV','Download')+'</div></div>'+
   '<div class="vtTabs">'+views.map(([id,title,ic])=>label('mode:'+id,title,ic,active===id?'vtOn':'')).join('')+'</div>'+
   '<div class="vtTools"><label>'+icon('Search')+'<input id="vtFind" type="search" aria-label="Tìm trong bảng" placeholder="Tìm trong bảng…" value="'+esc(term)+'"></label>'+
   '<select id="vtOrigin" aria-label="Lọc theo nguồn">'+opt([['','Tất cả nguồn'],...systems.map(k=>[k,k])],origin)+'</select>'+
   '<select id="vtFilter" aria-label="Lọc theo giai đoạn">'+opt([['','Mọi giai đoạn'],...stages.map((s,i)=>[i,s])],filter)+'</select>'+
   '<div>'+(active==='grid'?'<label class="vtLayout35">'+icon('LayoutGrid')+'<select id="vtLayout" title="Cách xem dữ liệu" aria-label="Cách xem các dòng dữ liệu">'+opt(layouts,mode)+'</select></label>':'')+
   label('ask','Hỏi Agent','Bot','vtTint')+'</div></div>'+
   (table().kind!=='manual'&&((!connect34.can('CRM','read')&&table().kind!=='records')||(!connect34.can('MISA','read')&&table().kind!=='stem'))?'<p class="vtHint">Đã ẩn dữ liệu từ kết nối đang tạm dừng hoặc chưa cấp quyền đọc.</p>':'')+
   '<div id="vtResult">'+renderRows()+'</div><dialog id="vtDialog" aria-labelledby="vtModalTitle"></dialog></section>';
  if(pending)queueMicrotask(()=>{if(page!=='tables'||!byId('vtDialog'))return;const text=pending;pending='';create(text)});
  return contents;
 }
 function details(r){
  modal=r.id;
  const t=task29(r.taskId),appt=r.appt,field=(name,v)=>'<div><small>'+esc(name)+'</small><strong>'+esc(v)+'</strong></div>';
  const link=(op,ic,name,small)=>act('tables34:'+op+':'+r.id,icon(ic)+'<span><b>'+esc(name)+'</b><small>'+esc(small)+'</small></span>'+icon('ArrowUpRight'),'vtConnect35');
  const card='<div class="vtRecord35"><div><b>'+esc(r.name)+'</b>'+status(r.stage)+'</div><p>'+esc(r.item)+'</p>'+
   '<small>'+icon('Database')+esc(r.origin)+(r.sourceState?' · '+esc(r.sourceState):'')+'</small></div>'+
   '<div class="vtFields35">'+field('Giá trị',money(r.amount))+field('Phụ trách',r.owner)+field('Khả năng thành công',r.prob==null?'Chưa ghi':r.prob+'%')+
   field('Liên hệ gần nhất',r.last?dateText(r.last):'Chưa ghi')+'</div>'+
   '<div class="vtNext35"><small>Bước tiếp theo</small><p>'+esc(r.next||'Chưa ghi')+'</p>'+(r.note?'<p>'+esc(r.note)+'</p>':'')+'</div>'+
   '<div class="vtConnections35">'+link('task','SquareCheckBig',t?'Mở việc':'Tạo việc cho tôi',t?t.title+' · '+lanes29.find(x=>x[0]===state29(t).lane)[1]:'Xem trước nội dung và hạn xử lý')+
   link('date','CalendarDays',appt?'Mở lịch hẹn':'Đặt lịch hẹn',appt?appt.date.split('-').reverse().join('/')+' · '+appt.time+' · '+appt.title:r.planned?'Dự kiến liên hệ '+dateText(r.planned)+' · Chưa đặt lịch':'Chưa đặt lịch')+'</div>'+
   '<div class="vtEnd">'+(r.ref==='crm'?label('source','Đối chiếu CRM','ArrowLeftRight'):'')+label('edit',r.local?'Sửa dòng':'Bổ sung thông tin','SquarePen','vtDark')+'</div>';
  show('Chi tiết dòng',card);
 }
 function sources(){
  const rows=allRows();
  const source=(key,ic,desc)=>{
   const can=key==='RunIn.One'||connect34.can(key,'read'),n=rows.filter(r=>r.system===key).length;
   return '<div class="vtSource35">'+icon(ic)+'<span><b>'+esc(key)+'</b><small>'+esc(can?desc:'Kết nối tạm dừng hoặc thiếu quyền đọc')+'</small></span>'+
    (n?label('origin:'+key,n+' dòng','Filter','vtTint'):'<small>0 dòng</small>')+
    (key==='RunIn.One'?'':act('tables34:connect:'+key,icon('ArrowUpRight'),'vtGhost','Mở kết nối '+key))+'</div>';
  };
  show('Nguồn dữ liệu','<p class="vtHint">Số dòng trong bảng “'+esc(table().title)+'” trước khi lọc. Chọn số dòng để xem từng nguồn.</p>'+
    source('CRM','ContactRound','Cơ hội bán hàng · Mẫu')+source('MISA','PackageSearch','Báo giá từ tồn kho mẫu hoặc bản xuất')+source('ERP','Boxes','Báo giá từ tệp tồn kho ERP')+
    source('RunIn.One','Table2','Công việc và dòng nhập tay')+
    '<div class="vtRead"><b>'+icon('FileSpreadsheet')+'Báo cáo tồn kho Excel hoặc CSV</b><p>Chọn báo cáo trong Tra tồn kho. Khi lập nháp báo giá, hồ sơ sẽ xuất hiện trong bảng Báo giá của tôi.</p>'+label('file','Mở nguồn tồn kho','ArrowUpRight')+'</div>'+
    '<p class="vtHint">Bản local chưa đồng bộ trực tiếp với hệ thống doanh nghiệp.</p>');
 }
 function show(title,content,focus){
  const el=byId('vtDialog');
  el.innerHTML='<div class="vtDialogTop"><h2 id="vtModalTitle">'+esc(title)+'</h2>'+act('tables34:close',icon('X'),'vtGhost','Đóng')+'</div><div class="vtPad">'+content+'</div>';
  if(!el.open)el.showModal();
  byId(focus)?.focus();
 }
 function create(text=''){
  const q=clean28(text),kind=/stem|quang ninh/.test(q)?'stem':/bao gia/.test(q)?'records':/co hoi|kinh doanh|khach hang/.test(q)?'all':'manual';
  const title=kind==='stem'?'Cơ hội STEM · Quảng Ninh':kind==='records'?'Theo dõi báo giá':kind==='all'?'Cơ hội kinh doanh':'';
  show('Tạo bảng','<label>Mô tả cho RunIn AI<textarea id="vtPrompt" rows="3" maxlength="650" placeholder="Tạo bảng theo dõi cơ hội STEM tại Quảng Ninh…">'+esc(text)+'</textarea></label>'+
   label('suggest','Đề xuất từ mô tả','Bot')+
   '<p class="vtHint">Mẫu hỗ trợ cơ hội kinh doanh, báo giá và STEM Quảng Ninh. Dữ liệu ngoài mẫu có thể nhập tay.</p>'+
   '<form id="vtCreate">'+input('vtName','Tên bảng',title,'text','required maxlength="65"')+
   '<label>Dữ liệu ban đầu<select id="vtKind">'+opt(types,kind)+'</select></label>'+
   '<div class="vtRead"><b>Cột có sẵn</b><p>Khách hàng, nội dung, khu vực, giá trị, người phụ trách, bước theo dõi, xác suất, ngày liên hệ và ngày dự kiến liên hệ.</p></div>'+
   '<div class="vtEnd">'+label('close','Hủy')+'<button class="vtDark" type="submit">Tạo bảng cá nhân</button></div></form>',text?'vtName':'vtPrompt');
 }
 function input(id,title,value='',type='text',extra=''){
  return '<label>'+title+'<input id="'+id+'" type="'+type+'" value="'+esc(value??'')+'" '+extra+'></label>';
 }
 function mark(id,props){
  const bucket=data.notes[data.id]??={};
  bucket[id]={...bucket[id],...props};save();
 }
 function inspect(r,stage=0){
  modal=r?.id||'';
  const x=r?{...r,due:r.planned}:{owner:'Minh',stage,due:'',note:''};
  const editable=!r||r.local;
  const detail=editable?input('vtCustomer','Khách hàng',x.name,'text','required maxlength="120"')+
    input('vtItem','Nội dung',x.item,'text','required maxlength="120"')+'<div class="vtPair">'+input('vtArea','Khu vực',x.area,'text','maxlength="64"')+
    input('vtAmount','Giá trị (đ)',x.amount,'number','min="0" max="99999999999999" step="1"')+'</div>':
   '<div class="vtRead"><b>'+esc(x.name)+'</b><p>'+esc(x.item)+' · '+money(x.amount)+'</p>'+
    '<small>'+icon('Lock')+esc(x.origin)+(x.sourceState?' · '+esc(x.sourceState):'')+'</small>'+
    (x.ref?label('source',x.ref==='crm'?'Mở kết nối CRM':'Mở công việc','ArrowUpRight'):'')+'</div>';
  show(r?'Chi tiết dòng':'Thêm dòng','<form id="vtEdit">'+detail+
   '<div class="vtPair"><label>Theo dõi nội bộ<select id="vtStage">'+opt(stages.map((s,i)=>[i,s]),x.stage)+'</select></label>'+
   input('vtOwner','Phụ trách',x.owner,'text','required maxlength="65"')+'</div>'+
   input('vtNext','Bước tiếp theo',x.next,'text','maxlength="280"')+
   '<div class="vtPair">'+input('vtLast','Liên hệ gần nhất',x.last,'date','max="'+day()+'"')+input('vtDue','Dự kiến liên hệ',x.due,'date')+'</div>'+
   input('vtProb','Khả năng thành công (%)',x.prob,'number','min="0" max="100" step="1"')+
   '<label>Ghi chú<textarea id="vtNote" rows="2" maxlength="750">'+esc(x.note)+'</textarea></label>'+
   '<p class="vtHint">Chỉ lưu trong bảng cá nhân. Không ghi vào CRM, MISA hay thay đổi hồ sơ duyệt.</p>'+
   '<div class="vtEnd">'+label('close','Hủy')+'<button type="submit" class="vtDark">Lưu trong bảng</button></div></form>',editable?'vtCustomer':'vtNext');
 }
 const val=id=>byId(id).value.trim();
 const numeric=id=>val(id)===''?null:Number(val(id));
 function submit(e){
  if(page!=='tables'||!['vtCreate','vtEdit'].includes(e.target.id))return;
  e.preventDefault();
  if(e.target.id==='vtCreate'){
   const title=val('vtName');
   if(!title)return byId('vtName').focus();
   const id='sheet-'+unique28();
   const names=[...linked,...data.custom].map(t=>t.title);
   let suffix=1,name=title;
   while(names.includes(name))name=title+' ('+(++suffix)+')';
   data.custom.push({id,title:name,kind:val('vtKind')});
   byId('vtDialog').close();pick(id);return;
  }
  if(!val('vtOwner'))return byId('vtOwner').focus();
  const props={owner:val('vtOwner'),stage:Number(val('vtStage')),prob:numeric('vtProb'),due:val('vtDue'),last:val('vtLast'),note:val('vtNote'),next:val('vtNext')};
  if(byId('vtCustomer')){
   if(!val('vtCustomer'))return byId('vtCustomer').focus();
   if(!val('vtItem'))return byId('vtItem').focus();
   const row={name:val('vtCustomer'),item:val('vtItem'),amount:numeric('vtAmount'),area:val('vtArea')||'Chưa gắn khu vực',origin:'RunIn.One · Nhập tay',local:true,id:modal||'row-'+unique28(),...props};
   const bucket=data.rows[data.id]??=[];
   if(modal){
    const target=bucket.find(v=>v.id===modal);
    if(!target)return;
    Object.assign(target,row);if(data.notes[data.id])delete data.notes[data.id][modal];
   }else bucket.push(row);
   save();
  }else{
   const prior=allRows().find(r=>r.id===modal);if(!prior)return;
   for(const k of Object.keys(props))if((k==='due'?prior.planned:prior[k])===props[k])delete props[k];
   mark(modal,props);
  }
  byId('vtDialog').close();paint();notice('Đã lưu trong bảng cá nhân.');
 }


 const prompts=['@Sales Ai chưa được liên hệ trong 7 ngày?','@TaiChinh Tổng giá trị có xác suất trên 80%','Tóm tắt các dòng đang lọc'];
 function ask(q=''){
  const rows=visible(),text=clean28(q);
  let response='';
  if(q){
   const id=/tai ?chinh|gia tri|doanh thu/.test(text)?'finance':'sales';
   const a=agent(id);
   let results=[],message='';
   if(/gia von|loi nhuan|luong|xoa|gui mail|gui email|thay doi|cap nhat/.test(text))message='Bản mô phỏng này chỉ tổng hợp các cột được xem trong bộ lọc hiện tại.';
   else if(!trialConfig31(a,'live').available)message=a.name+' đang tạm dừng.';
   else if(!rows.length)message='Bộ lọc chưa có dòng phù hợp.';
   else if(/lien he|cham soc/.test(text)){
    const n=Math.min(3650,Number(text.match(/\b(\d+) ngay/)?.[1]||7));
    results=rows.filter(r=>r.last&&r.last<=shifted(day(),-n));
    message=results.length+' dòng từ '+n+' ngày chưa liên hệ. '+rows.filter(r=>!r.last).length+' dòng thiếu ngày liên hệ và được loại khỏi phép tính.';
   }else if(/xac suat|kha nang|tren \d+/.test(text)){
    const n=Number(text.match(/\d+/)?.[0]||80),inclusive=/it nhat|tu \d+/.test(text);
    results=rows.filter(r=>r.prob!=null&&(inclusive?r.prob>=n:r.prob>n));
    const priced=results.filter(r=>r.amount!=null);
    message=results.length+' dòng có xác suất '+(inclusive?'từ ':'trên ')+n+'%. '+(priced.length?'Tổng giá trị '+money(total(priced))+' trên '+priced.length+' dòng có giá.':'Chưa có giá trị tính được.')+' '+rows.filter(r=>r.prob==null).length+' dòng chưa ghi xác suất.';
   }else if(/tom tat|tong|gia tri|doanh thu|qua han|bao cao/.test(text)){
    results=rows.filter(late);
    message=rows.length+' dòng, '+rows.filter(r=>r.stage===2).length+' chờ phản hồi. '+results.length+' dòng quá hẹn. '+(rows.some(r=>r.amount!=null)?'Tổng giá trị đã nhập '+money(total(rows))+'.':'Chưa có giá trị tính được.');
   }else message='Hãy chọn một gợi ý bên dưới để xem tổng giá trị, tỷ lệ thành công hoặc lịch liên hệ.';
   response='<div class="vtRead"><b>'+face29(a)+esc(a.name)+' · Mô phỏng</b><p>'+esc(message)+'</p>'+results.map(r=>editRow(r,'<span>'+esc(r.name)+'</span>'+icon('ChevronRight'),'vtLine')).join('')+'</div>';
  }
  show('Hỏi Agent về bảng','<p class="vtHint">'+esc(table().title)+' · '+rows.length+' dòng đang hiển thị</p>'+response+
   '<div class="vtQuestions">'+prompts.map((s,i)=>label('question:'+i,s,'MessageSquareText','vtGhost')).join('')+'</div>'+
   '<form id="vtAsk"><label>Yêu cầu<input id="vtQuestion" maxlength="400" placeholder="Hỏi về các dòng đang lọc…" value="'+esc(q)+'" required></label><button class="vtDark" type="submit">Tổng hợp</button></form>','vtQuestion');
 }
 function exportRows(){
  const rows=visible();
  if(!rows.length)return notice('Không có dòng nào để xuất.');
  const cells=[['Khách hàng','Nội dung','Giá trị (đ)','Phụ trách','Theo dõi nội bộ','Khu vực','Xác suất (%)','Liên hệ gần nhất','Dự kiến liên hệ','Ngày đã hẹn','Giờ đã hẹn','Bước tiếp theo','Ghi chú','Nguồn','Trạng thái nguồn'],
   ...rows.map(r=>[r.name,r.item,r.amount,r.owner,stages[r.stage],r.area,r.prob,r.last,r.planned,r.appt?.date,r.appt?.time,r.next,r.note,r.origin,r.sourceState])];
  const cell=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+\-@]/,"'$&").replaceAll('"','""')+'"';
  const url=URL.createObjectURL(new Blob(['\uFEFF'+cells.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='RunInOne_'+compact(table().title)+'_'+day()+'.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function action(cmd){
  const [,op,id]=cmd.split(':'),dialog=byId('vtDialog');
  if(op==='back')return openRow(id,cmd.split(':')[3]);
  if(op==='appointment')return calendar35.open(id);
  if(page!=='tables')return;
  if(op==='share')return sharing35.open(table(),show);
  if(op==='flow')return data35.automate(table(),show);
  if(op==='sources')return sources();
  if(op==='connect'){dialog.close();return connect34.open(id)}
  if(op==='file'){dialog.close();return go('data-source')}
  if(op==='origin'){origin=id;term=filter='';dialog.close();return render()}
  if(op==='task'||op==='date'){
   const r=allRows().find(r=>r.id===id);
   if(!r){dialog.close();return notice('Dòng dữ liệu không còn khả dụng.')}
   if(op==='date'&&r.appt)return calendar35.open(r.key);
   return data35[op](r,table(),show);
  }
  if(op==='edit'){const r=allRows().find(r=>r.id===modal);if(r)inspect(r);return}
  if(op==='create')return create();
  if(op==='suggest')return create(val('vtPrompt'));
  if(op==='close')return dialog.close();
  if(op==='source'){
   const row=allRows().find(r=>r.id===modal);if(!row?.ref)return;
   dialog.close();return row.ref==='crm'?connect34.open('CRM','sync'):go(row.ref);
  }
  if(op==='row'){const row=allRows().find(r=>r.id===id);if(row)details(row);return}
  if(op==='new')return inspect(null,Number(id||filter||0));
  if(op==='sort'){dir=sort===id?-dir:1;sort=id;paint();return}
  if(op==='clear'){origin=term=filter='';render();return}
  if(op==='mode'){mode=id;render();byId('vt34').querySelector('.vtOn')?.scrollIntoView({block:'nearest',inline:'nearest'});return}
  if(op==='month'){
   const d=new Date(month);d.setUTCMonth(d.getUTCMonth()+Number(id));month=id==='0'?calDate():d.toISOString().slice(0,10);paint();return;
  }
  if(op==='ask')return ask();
  if(op==='question')return ask(prompts[Number(id)]);
  if(op==='export')return exportRows();
 }
 function fromChat(text){pending=String(text||'Tạo bảng cơ hội kinh doanh');go('tables')}
 document.addEventListener('submit',e=>{
  if(page!=='tables')return;
  if(e.target.id==='vtAsk'){e.preventDefault();ask(val('vtQuestion'));return}
  submit(e);
 });
 document.addEventListener('input',e=>{if(page==='tables'&&e.target.id==='vtFind'){term=e.target.value;paint()}});
 document.addEventListener('change',e=>{
  if(page!=='tables')return;
  if(e.target.id==='vtOrigin'){origin=e.target.value;paint()}
  if(e.target.id==='vtLayout'){mode=e.target.value;if(mode==='calendar')month=calDate();paint()}
  if(e.target.id==='vtFilter'){filter=e.target.value;paint()}
  if(e.target.id==='vtTable')pick(e.target.value);
 });
 document.addEventListener('dragstart',e=>{
  const el=e.target.closest('[data-vt-drag]');if(!el)return;
  dragId=el.dataset.vtDrag;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId);
 });
 document.addEventListener('dragover',e=>{if(dragId&&e.target.closest('[data-vt-drop]'))e.preventDefault()});
 document.addEventListener('dragend',()=>{dragId=''});
 document.addEventListener('drop',e=>{
  const el=e.target.closest('[data-vt-drop]');if(!el||!dragId||page!=='tables')return;
  e.preventDefault();if(!visible().some(r=>r.id===dragId))return;
  mark(dragId,{stage:Number(el.dataset.vtDrop)});dragId='';paint();notice('Đã đổi bước theo dõi trong bảng cá nhân.');
 });
 function openCRM(){
  init();data.id='sales';mode='grid';term='CRM-124';filter=origin='';save();go('tables');
  if(!connect34.can('CRM','read'))notice('Chưa có quyền đọc CRM hoặc kết nối đang tạm dừng.');
 }
 function lookup(id,key){if(!data)init();const t=catalog().find(v=>v.id===id);return t&&allRows(t).find(r=>r.key===key)}
 function list(){if(!data)init();return catalog().map(({id,title})=>({id,title}))}
 function navigate(id){init();if(!catalog().some(t=>t.id===id))return notice('Bảng không còn trong phiên này.');data.id=id;term=filter=origin='';mode='grid';save();go('tables')}
 return {view,action,fromChat,openCRM,canOpen,openRow,related,lookup,navigate,list,currentTable:table,editDate:(id,key)=>openRow(id,key,true)};
})();
