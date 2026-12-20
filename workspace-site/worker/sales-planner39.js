// The calendar indexes the existing employee records. Only personal meetings
// have a store here. Deadlines and table appointments retain their own IDs.
const planner39=(()=>{
 const today=()=>day28().slice(0,10);
 const pad=n=>String(n).padStart(2,'0');
 const offset=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
 const dow=d=>(new Date(d).getUTCDay()+6)%7;
 const days=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ Nhật'];
 const dateText=(d,full=false)=>d.slice(8)+'/'+d.slice(5,7)+(full?'/'+d.slice(0,4):'');
 const longDate=d=>days[dow(d)]+', '+dateText(d,true);
 const shiftMonth=(d,n)=>{
  const base=new Date(d.slice(0,7)+'-01');
  base.setUTCMonth(base.getUTCMonth()+n);
  const next=new Date(base);next.setUTCMonth(next.getUTCMonth()+1);
  return offset(base.toISOString().slice(0,10),Math.min(Number(d.slice(8)),(next-base)/86400000)-1);
 };
 const end=e=>{
  const n=Number(e.time.slice(0,2))*60+Number(e.time.slice(3))+e.duration;
  return pad(Math.floor(n/60)%24)+':'+pad(n%60);
 };
 const when=e=>e.duration?e.time+' – '+end(e):e.time;
 const byTime=(a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||b.duration-a.duration;
 const store='meetings39',modal=()=>byId('calModal39');
 const mine=()=>{
  const list=load34(store,[]);
  return Array.isArray(list)?list.filter(e=>e&&/^p[\da-f-]+$/.test(e.id)&&typeof e.title==='string'&&slots39.validDate(e.date)&&slots39.validTime(e.time)&&Number.isInteger(e.duration)&&e.duration>0&&e.duration<=480):[];
 };
 const demo=[
  [-4,'08:30',30,'Giao ban kinh doanh','Phòng họp A','Lan','Rà soát các báo giá và lịch khảo sát trong tuần.',''],
  [-3,'14:00',60,'Demo thiết bị STEM','Trực tuyến','Huy','Kiểm tra bộ robot và cảm biến trước buổi khảo sát.','stem'],
  [-2,'10:30',45,'Chốt cấu hình kiosk','Phòng họp B','Lan','Đối chiếu cấu hình thiết bị với nhóm triển khai.','binh-minh'],
  [-1,'09:00',30,'Họp kỹ thuật','Trực tuyến','Huy','Rà soát danh sách thiết bị và chuẩn bị phiếu kiểm kê.','stem'],
  [-1,'15:30',30,'Đối chiếu đơn giá','Phòng họp A','Lan','Kiểm tra phí lắp đặt và giá bán trước khi chào giá.','binh-minh'],
  [1,'09:00',45,'Rà soát báo giá','Trực tuyến','Lan','Kiểm tra lại điều kiện bảo hành và giao hàng.','hoa-an'],
  [2,'08:30',30,'Giao ban đầu tuần','Phòng họp A','Lan, Huy','Thống nhất các mốc giao hàng và lịch làm việc.',''],
  [3,'15:00',45,'Họp triển khai','Phòng họp B','Huy','Thống nhất cấu hình điểm lắp đặt và kế hoạch bàn giao.','binh-minh']
 ];
 function meetingsForCalendar(){
  const primary=meetings.map(([time,title,note],i)=>({id:'m'+i,date:today(),time,title,note,duration:i?60:45,people:i?'Huy':'Lan, Huy',place:i?'Tại trường':'Phòng họp A',projectId:i?'stem':'binh-minh',taskId:i?'khao-sat':'binh-minh'}));
  const other=preview34&&source28===sample28?demo.map(([delta,time,duration,title,place,people,note,projectId],i)=>({id:'s'+i,date:offset(today(),delta),time,duration,title,place,people,note,projectId})):[];
  return [...primary,...other,...mine()].map(e=>({...e,type:'meet',tone:'meet',symbol:'Video'}));
 }
 const busy=()=>[...meetingsForCalendar(),...calendar35.busy()];
 const allowMove=e=>e?.type==='task'&&!['done','wait','agent'].includes(e.s.lane)&&e.s.owner==='Minh';
 const tones={meet:'Cuộc họp',task:'Công việc',appt:'Lịch hẹn',late:'Quá hạn',done:'Đã xong'};
 const relation=e=>links38.get(e.projectId);
 const live=e=>{
  if(e.type==='task')return false;
  const now=day28();
  return !!slots39.clash([e],{date:now.slice(0,10),time:now.slice(11),duration:1});
 };
 const status=e=>live(e)?'Đang diễn ra':e.type!=='task'?tones[e.type]:e.tone!=='task'?tones[e.tone]:({mine:'Cần xử lý',agent:'Agent đang làm',wait:delivery45(e.s.record)?'Chờ phản hồi':'Chờ duyệt',later:'Sắp tới'})[e.s.lane];
 function events(){
  const linked=calendar35.appointments().map(a=>({...a,id:'a'+a.key,type:'appt',duration:30,tone:'appt',symbol:'CalendarClock'}));
  const due=visibleTasks29().filter(t=>slots39.validTime(t.due)).map(t=>{
   const s=state29(t);
   return {id:'t'+t.id,t,s,type:'task',tone:s.lane==='done'?'done':s.late?'late':'task',symbol:s.lane==='done'?'CircleCheck':'SquareCheckBig',title:t.title,
    date:t.dueDate||today(),time:t.due,duration:0,projectId:links38.of(t)?.id||''};
  });
  return [...meetingsForCalendar(),...linked,...due].sort(byTime);
 }
 const sub=e=>e.type==='task'?[e.s.owner,relation(e)?.name].filter(Boolean).join(' · '):
  [e.type==='appt'?e.name:e.place,e.duration+' phút'].filter(Boolean).join(' · ');
 function todayList(){
  const list=events().filter(e=>e.type!=='task'&&e.date===today());
  return list.map(e=>row('cal39:open:'+e.id,e.symbol,e.title,sub(e),when(e),'pending')).join('')||'<p class="td31empty">Hôm nay chưa có lịch họp.</p>';
 }
 const btn=(id,title,sym='',cl='')=>button('cal39:'+id,title,sym,cl);
 const tool=(id,title,sym)=>act('cal39:'+id,icon(sym),'c39icon',title);
 const options=(items,selected)=>items.map(([id,text])=>'<option value="'+esc(id)+'"'+(selected===id?' selected':'')+'>'+esc(text)+'</option>').join('');
 const projects=label=>[['',label],...links38.all().map(p=>[p.id,p.name])];
 let day=today(),selected='',mode='week',kind='',project='',dragId='';
 function range(){
  if(mode==='day')return {first:day,count:1,label:longDate(day)};
  const month=mode==='month',base=month?day.slice(0,7)+'-01':day;
  const first=offset(base,-dow(base)),last=offset(first,6);
  const count=month?Math.ceil((dow(base)+(Date.parse(shiftMonth(base,1))-Date.parse(base))/86400000)/7)*7:7;
  return {first,count,label:month?'Tháng '+Number(day.slice(5,7))+' năm '+day.slice(0,4):dateText(first,first.slice(0,4)!==last.slice(0,4))+' – '+dateText(last,true)};
 }
 function toolbar(label){
  const modes=[['day','Ngày'],['week','Tuần'],['month','Tháng']];
  const unit=modes.find(([v])=>mode===v)[1];
  const filter=(id,label,data,value)=>'<label class="c39select"><select id="'+id+'" aria-label="'+label+'">'+options(data,value)+'</select>'+icon('ChevronDown')+'</label>';
  return '<div class="c39bar"><div class="c39jump">'+btn('today','Hôm nay','','c39btn')+tool('prev',unit+' trước','ChevronLeft')+
   '<strong aria-live="polite">'+label+'</strong>'+tool('next',unit+' sau','ChevronRight')+'</div><div class="c39filters">'+
   filter('c39project','Lọc theo dự án',projects('Tất cả dự án'),project)+filter('c39kind','Loại lịch',[['','Tất cả'],['meet','Cuộc họp'],['task','Công việc'],['appt','Lịch hẹn']],kind)+
   '<div class="c39modes" role="group" aria-label="Chế độ xem">'+modes.map(([id,t])=>'<button type="button" data-do="cal39:mode:'+id+'" aria-pressed="'+(mode===id)+'">'+t+'</button>').join('')+'</div></div></div>';
 }
 // Keep distinctive names readable in narrow cells, with the full title in
 // the agenda, tooltip and accessible label. Never abbreviate user input.
 const compactTitles=new Map([
  ['Họp dự án Bình Minh','Bình Minh'],['Khảo sát phòng STEM','Khảo sát STEM'],
  ['Giao ban kinh doanh','Giao ban'],['Demo thiết bị STEM','Demo STEM'],
  ['Chốt cấu hình kiosk','Chốt kiosk'],['Họp kỹ thuật','Kỹ thuật'],
  ['Đối chiếu đơn giá','Đơn giá'],['Rà soát báo giá','Rà báo giá'],
  ['Giao ban đầu tuần','Giao ban'],['Họp triển khai','Triển khai'],
  ['Báo giá 200 kiosk Bình Minh','Báo giá kiosk'],['Xác nhận lịch khảo sát phòng STEM','Xác nhận lịch']
 ]);
 function chip(e){
  const title=/^(?:[sm]\d+|t(?:binh-minh|khao-sat))$/.test(e.id)?compactTitles.get(e.title)||e.title:e.title;
  const label=when(e)+' · '+e.title+' · '+status(e);
  const drag=allowMove(e)?' draggable="true" data-move="'+esc(e.id)+'"':'';
  return '<button type="button" title="'+esc(label)+'" aria-label="'+esc(label)+'" data-do="cal39:open:'+esc(e.id)+'"'+drag+' class="c39chip is-'+e.tone+'"><time>'+esc(e.time)+'</time><span>'+esc(title)+'</span></button>';
 }
 function cell(d,items){
  const faint=mode==='month'&&d.slice(0,7)!==day.slice(0,7);
  const max=mode==='month'?2:3;
  // Busy times come first. A long list of due dates must not hide a meeting.
  const visible=items.length<=max?items:[...items].sort((a,b)=>Number(live(b))-Number(live(a))||
   Number(a.type==='task')-Number(b.type==='task')||byTime(a,b)).slice(0,max).sort(byTime);
  const dots=[...new Set(items.map(e=>e.tone))].map(k=>'<i class="is-'+k+'"></i>').join('');
  return '<div class="c39cell'+(d===day?' picked':'')+(d===today()?' now':'')+(faint?' faint':'')+'" data-date="'+d+'">'+
   '<button class="c39day" data-do="cal39:date:'+d+'" aria-pressed="'+(d===day)+'" aria-label="'+longDate(d)+' · '+items.length+' mục"'+(d===today()?' aria-current="date"':'')+'><b>'+Number(d.slice(8))+'</b><span>'+dots+'</span></button>'+
   visible.map(chip).join('')+(items.length>max?btn('more:'+d,'+'+(items.length-max)+' mục','','c39more'):'')+'</div>';
 }
 function grid({first,count},list){
  if(mode==='day')return '';
  const head=days.map((name,i)=>'<div class="c39dow"><span>'+name+'</span><small>'+(i===6?'CN':'T'+(i+2))+'</small></div>').join('');
  const cells=Array.from({length:count},(_,i)=>{
   const d=offset(first,i);return cell(d,list.filter(e=>e.date===d));
  });
  return '<div class="c39grid '+mode+'" aria-label="Lịch theo '+(mode==='week'?'tuần':'tháng')+'">'+head+cells.join('')+'</div>'+
   '<div class="c39key">'+Object.entries(tones).map(([k,t])=>'<span><i class="is-'+k+'"></i>'+t+'</span>').join('')+
   '<small>Giờ Việt Nam · GMT+7</small></div>';
 }
 const pill=e=>'<span class="c39status is-'+e.tone+(live(e)?' live':'')+'">'+status(e)+'</span>';
 function line(e,current){
  const mobile=live(e)||e.tone==='late'?'<span class="c39shortStatus">'+esc(status(e))+' · </span>':'';
  const detail='<time>'+esc(e.time)+(e.duration?'<small>'+end(e)+'</small>':'')+'</time><i>'+icon(e.symbol)+'</i>'+
   '<span class="c39lineText"><b>'+esc(e.title)+'</b><small>'+mobile+esc(sub(e))+'</small></span>'+pill(e)+icon('ChevronRight');
  return '<button type="button" class="c39line is-'+e.tone+'" aria-pressed="'+(current?.id===e.id)+'" data-do="cal39:open:'+esc(e.id)+'">'+detail+'</button>';
 }
 function inspector(e){
  const p=relation(e);
  const item=(sym,text)=>'<div class="c39item">'+icon(sym)+'<span>'+esc(text)+'</span></div>';
  let info=item('CalendarDays',dateText(e.date,true)+' · '+when(e)+(e.duration?' ('+e.duration+' phút)':''));
  let actions='',note='',files='';
  if(e.type==='meet'){
   if(e.place)info+=item('MapPin',e.place);
   info+=item('Users',['Minh',e.people].filter(Boolean).join(', '));
   note=e.note;
   if(e.taskId){
    const t=task29(e.taskId);
    if(t&&links38.of(t)?.id===e.projectId){
     files='<div class="c39related"><strong>Công việc liên quan</strong>'+button(workRoute29(t),t.title,'SquareCheckBig','c39link')+'</div>';
    }
    actions=button(e.id==='m0'?'meetSample':'try:stem:0','Chuẩn bị với Agent','Bot','c39btn primary');
   }else{
    actions=btn('brief:'+e.id,'Gợi ý nội dung họp','ListChecks','c39btn');
   }
   if(e.id.startsWith('p'))actions+=btn('edit:'+e.id,'Sửa lịch','PenLine','c39btn');
  }else if(e.type==='task'){
   info+=item('UserRound',e.s.owner);
   note=e.s.next;
   actions=button(workRoute29(e.t),'Mở công việc','ArrowUpRight','c39btn primary')+(allowMove(e)?btn('move:'+e.id,'Đổi hạn','CalendarClock','c39btn'):'');
  }else{
   info+=item('Table2',e.name);
   actions=button('calendar35:row:'+e.key,'Mở dòng dữ liệu','Table2','c39btn primary')+button('calendar35:edit:'+e.key,'Sửa lịch','PenLine','c39btn');
  }
  if(p)info+=button('projects/'+p.id,p.name,'Folder','c39link c39item');
  return '<div class="c39inspect is-'+e.tone+'"><div class="c39inspectTop">'+pill(e)+'</div><h3>'+esc(e.title)+'</h3>'+info+
   (note?'<p>'+esc(note)+'</p>':'')+files+'<div class="c39actions">'+actions+'</div></div>';
 }
 function dayPanel(list){
  const entries=list.filter(e=>e.date===day);
  const current=entries.find(e=>e.id===selected)||entries.find(live)||
   entries.find(e=>e.type!=='task'&&(day>today()||e.time>=day28().slice(11)))||entries.find(e=>e.type!=='task')||entries[0];
  const empty=kind||project?'Không có lịch phù hợp với bộ lọc.':'Chưa có lịch trong ngày này.';
  const header='<div class="c39dayHead"><h2>'+longDate(day)+' <small>'+entries.length+'</small></h2>'+
   (day===today()?'<span>Hôm nay</span>':'')+'</div>';
  const agenda=entries.length?entries.map(e=>line(e,current)).join(''):
   '<div class="c39empty">'+icon('CalendarDays')+empty+(kind||project?btn('reset','Xóa bộ lọc','','c39link'):day>=today()?btn('new','Sắp lịch ngày này','Plus','c39link'):'')+'</div>';
  return '<div id="c39panels" class="'+(current?'hasDetails':'')+'"><div class="c39agenda">'+header+agenda+'</div>'+
   (current?'<aside id="c39detail" aria-label="Chi tiết lịch">'+inspector(current)+'</aside>':'')+'</div>';
 }
 function view(){
  const span=range(),list=events().filter(e=>(!kind||kind===e.type)&&(!project||e.projectId===project));
  return '<section id="cal39" aria-label="Lịch cá nhân"><div class="c39top"><h1>Lịch và họp</h1>'+
   btn('new','Sắp lịch với Agent','CalendarPlus','c39btn primary')+'</div>'+toolbar(span.label)+grid(span,list)+dayPanel(list)+'</section>';
 }


 function repaint(){
  const root=byId('cal39');
  if(root)root.outerHTML=view();
 }
 function show(title,inside,focus){
  const box=modal();
  box.innerHTML='<div class="c39dialogHead"><h2 id="calModalTitle39">'+esc(title)+'</h2>'+tool('close','Đóng','X')+'</div>'+inside;
  if(!box.open)box.showModal();
  box.scrollTop=0;
  if(focus)byId(focus)?.focus();
 }
 function selectEvent(id,date){
  const e=events().find(v=>v.id===id);
  if(!e)return notice('Mục lịch này không còn khả dụng.');
  if(page!=='calendar'||(project&&e.projectId!==project)||(kind&&kind!==e.type)){kind='';project=''}
  day=date||e.date;selected=id;
  if(page!=='calendar')go('calendar');else repaint();
  const detail=byId('c39detail');
  if(!detail)return;
  if(!detail.offsetWidth)show('Chi tiết lịch',inspector(e));
  else detail.scrollIntoView({block:'nearest'});
 }
 function dateInputs(date,time,duration){
  return '<div class="c39dateInputs"><label>Ngày<input type="date" name="date" required min="'+today()+'" max="9999-12-31" value="'+esc(date)+'"></label>'+
   '<label>Giờ bắt đầu<input type="time" name="time" required value="'+esc(time)+'"></label>'+
   (duration!=null?'<label>Thời lượng (phút)<input name="duration" type="number" min="1" max="480" required value="'+esc(duration)+'"></label>':'')+'</div>';
 }
 const alertBox='<p id="c39error" role="alert"></p>';
 const confirmBar=(label,more='')=>alertBox+'<div class="c39end">'+more+btn('close','Hủy','','c39btn')+'<button type="submit" class="c39btn primary">'+label+'</button></div>';
 const fail=txt=>{byId('c39error').textContent=txt};
 function move(e,date){
  if(!allowMove(e))return notice('Chỉ đổi hạn việc đang do Minh xử lý.');
  if(date&&date<today())return notice('Chọn hôm nay hoặc ngày sắp tới.');
  const value=date||(e.date<today()?today():e.date);
  show('Đổi hạn công việc','<form id="c39move" data-id="'+esc(e.id)+'"><strong>'+esc(e.title)+'</strong><p>Hạn hiện tại · '+e.time+' ngày '+dateText(e.date,true)+'</p>'+
   dateInputs(value,e.time).replace('Giờ bắt đầu','Giờ đến hạn')+
   '<p>Chỉ đổi hạn trong Việc của tôi. Lịch họp và yêu cầu gốc vẫn được giữ nguyên.</p>'+confirmBar('Xác nhận đổi hạn')+'</form>');
 }
 function commitMove(form){
  const e=events().find(v=>v.id===form.dataset.id);
  if(!allowMove(e))return fail('Công việc này không còn cho phép đổi hạn.');
  const date=form.elements.date.value,time=form.elements.time.value;
  if(!slots39.validDate(date)||!slots39.validTime(time)||date+'T'+time<=day28())return fail('Chọn hạn mới sau thời điểm hiện tại.');
  const old={due:e.t.due,dueDate:e.t.dueDate};
  Object.assign(e.t,{dueDate:date,due:time});
  if(!persist28(records28)){Object.assign(e.t,old);return fail('Chưa lưu được thay đổi trên thẻ này.')}
  modal().close();day=date;selected=e.id;repaint();paintList29();
  notice('Đã đổi hạn sang '+time+' ngày '+dateText(date)+'.');
 }
 function prompt(text=''){
  const target=day<today()?today():day;
  show('Sắp lịch với Agent','<form id="c39ask"><label for="c39message">Minh muốn họp khi nào?</label>'+
   '<textarea id="c39message" rows="3" maxlength="500" required placeholder="Họp dự án Bình Minh với Lan lúc 15h ngày mai trong 45 phút">'+esc(text)+'</textarea>'+
   '<p>Nếu Minh không ghi ngày, Agent sẽ dùng ngày '+dateText(target,true)+'.</p>'+
   '<div id="c39suggest"></div>'+confirmBar('Xem bản nháp')+'</form>','c39message');
  suggest(target,30);
 }
 function suggest(date,duration,id=''){
  const box=byId('c39suggest');
  const slots=slots39.suggest(busy(),date,duration,id);
  box.innerHTML=slots.length?'<small>Giờ trống của Minh'+(slots[0].date===date?' · '+dateText(date,true):'')+'</small><div class="c39slots">'+slots.map(slot=>btn('slot:'+slot.date+':'+slot.time.replace(':',''),slot.time+(slot.date!==date?' · '+dateText(slot.date):''),'Clock3','c39btn')).join('')+'</div>':'';
 }
 function openDraft(text,defaultDate,slot=null){
  const parsed=slots39.parse(text,defaultDate);
  if(slot)Object.assign(parsed,slot,{error:''});
  const matching=links38.all().filter(p=>simplify(parsed.title).includes(simplify(p.name))||(p.id==='binh-minh'&&/\bbinh minh\b/.test(simplify(parsed.title)))||(p.id==='stem'&&/\bstem\b/.test(simplify(parsed.title))));
  const fallback=page==='calendar'?project:work38.chat()?.id||'';
  const projectId=matching.length===1?matching[0].id:matching.length?'':fallback;
  const duration=parsed.duration;
  const first=slots39.suggest(busy(),parsed.date,duration)[0];
  const fill=!parsed.time&&!parsed.error&&parsed.date>=today()&&first?.date===parsed.date;
  editor({...parsed,time:fill?first.time:parsed.time,projectId},text);
  if(parsed.error)fail(parsed.error);
 }
 function editor(e,text=''){
  const input=(name,label,value,len)=>'<label>'+label+'<input type="text" name="'+name+'" '+(name==='title'?'required ':'')+'maxlength="'+len+'" value="'+esc(value||'')+'"></label>';
  const source=text?'<div class="c39original">'+icon('MessageSquare')+esc(text)+'</div>':'';
  const remove=e.id?btn('remove:'+e.id,'Xóa lịch','Trash2','c39delete'):'';
  show(e.id?'Chỉnh sửa lịch họp':'Bản nháp lịch họp','<form id="c39meeting" data-id="'+esc(e.id||'')+'">'+source+
   input('title','Tên cuộc họp',e.title,160)+dateInputs(e.date,e.time,e.duration)+
   '<div id="c39check" role="status"></div><div id="c39suggest"></div>'+
   '<div class="c39pair">'+input('place','Địa điểm hoặc kênh họp',e.place,120)+'<label>Dự án<select name="projectId">'+options(projects('Không gắn dự án'),e.projectId)+'</select></label></div>'+
   '<label>Ghi chú<textarea name="note" maxlength="1000" rows="2">'+esc(e.note||'')+'</textarea></label>'+
   '<p>Giờ Việt Nam · Lưu lịch cá nhân trong thẻ này. Không gửi lời mời.</p>'+
   confirmBar(e.id?'Lưu thay đổi':'Xác nhận đặt lịch',remove)+'</form>');
  checkMeeting();
 }
 function checkMeeting(){
  const form=byId('c39meeting');
  const {date,time,duration}=Object.fromEntries(new FormData(form));
  const slot={date,time,duration:Number(duration)};
  const check=byId('c39check');
  let error='';
  if(!slots39.validDate(date)||!slots39.validTime(time))error='Chọn ngày và giờ bắt đầu.';
  else if(date+'T'+time<=day28())error='Chọn thời điểm sau giờ hiện tại.';
  else if(!Number.isInteger(slot.duration)||slot.duration<1||slot.duration>480)error='Chọn thời lượng từ 1 đến 480 phút.';
  else if(+time.slice(0,2)*60+Number(time.slice(3))+slot.duration>1440)error='Hãy chọn giờ kết thúc trong cùng ngày.';
  else{
   const other=slots39.clash(busy(),slot,form.dataset.id);
   if(other)error='Trùng '+(other.title?'“'+other.title+'”':'lịch của Minh')+' ('+when(other)+'). Chọn giờ khác.';
  }
  check.className=error?'warn':'ok';
  check.innerHTML=icon(error?'ClockAlert':'CircleCheck')+esc(error||'Minh còn trống từ '+time+' đến '+end(slot)+'.');
  form.querySelector('[type=submit]').disabled=!!error;
  if(error)suggest(date,slot.duration,form.dataset.id);else byId('c39suggest').replaceChildren();
  return !error;
 }
 function saveMeeting(form){
  if(!checkMeeting())return;
  const data=Object.fromEntries(new FormData(form)),id=form.dataset.id;
  const list=mine();
  if(id&&!list.some(e=>e.id===id))return fail('Không tìm thấy lịch cá nhân này.');
  if(!data.title.trim()||data.title.length>160)return fail('Kiểm tra lại tên cuộc họp.');
  const entry={...data,id:id||'p'+crypto.randomUUID(),title:data.title.trim(),duration:Number(data.duration)};
  if(!save34(store,[...list.filter(e=>e.id!==id),entry]))return fail('Chưa lưu được lịch trong thẻ này.');
  modal().close();day=entry.date;selected=entry.id;kind='';project='';
  if(page!=='calendar')go('calendar');else repaint();
  notice('Đã lưu lịch cá nhân · '+entry.time+' ngày '+dateText(entry.date)+'.');
 }
 function fromChat(text,ids){
  if(ids.some(id=>id!=='meeting'))return false;
  const raw=ids.length?parseTeam33(text).query:text;
  if(!/\b(?:(?:dat|tao|sap|len) (?:giup (?:toi|minh) )?(?:lich (?:hop|hen|trao doi)|cuoc hop)|hen hop)\b/.test(simplify(raw)))return false;
  if(!byId('assist34').hidden)toggleHelp34(false);
  openDraft(raw,today());return true;
 }
 function brief(e){
  const list=relation(e)?links38.tasks(e.projectId).filter(t=>state29(t).lane!=='done'):[];
  const next=list.map(t=>'<li>'+esc(t.title)+(t.due?' · '+esc(taskDue35(t,true)):'')+'</li>').join('');
  show('Gợi ý nội dung họp','<div class="c39notes"><h3>'+esc(e.title)+'</h3><p>'+esc(longDate(e.date)+' · '+when(e))+'</p>'+
   '<ol><li>'+esc(e.note||'Thống nhất mục tiêu của buổi họp.')+'</li>'+next+
   '<li>Chốt người phụ trách và hạn hoàn thành cho từng việc.</li></ol>'+btn('close','Đóng','','c39btn')+'</div>');
 }
 function action(cmd){
  const [,op,id,hm]=cmd.split(':');
  if(op==='close'){modal().close();return}
  if(op==='new')return prompt();
  if(op==='slot'){
   const date=byId('c39meeting')?.elements.date,time=hm.slice(0,2)+':'+hm.slice(2);
   if(date){date.value=id;byId('c39meeting').elements.time.value=time;checkMeeting()}
   else{
    const field=byId('c39message');
    openDraft(field.value.trim(),id,{date:id,time});
   }
   return;
  }
  if(['open','move','edit','remove','delete','brief'].includes(op)){
   const e=events().find(v=>v.id===id);
   if(!e)return notice('Không tìm thấy mục lịch.');
   if(op==='open')return selectEvent(id,e.date);
   if(op==='move')return move(e);
   if(op==='brief')return brief(e);
   if(!mine().some(v=>v.id===id))return;
   if(op==='edit')return editor(e);
   if(op==='remove')return show('Xóa lịch cá nhân?','<div class="c39notes"><p>'+esc(e.title+' · '+when(e)+' ngày '+dateText(e.date))+'</p><div class="c39end">'+btn('close','Hủy','','c39btn')+btn('delete:'+id,'Xác nhận xóa','','c39btn c39delete')+'</div></div>');
   if(op==='delete'&&save34(store,mine().filter(v=>v.id!==id))){modal().close();selected='';repaint();notice('Đã xóa lịch cá nhân.')}
   return;
  }
  if(op==='mode'){mode=id;repaint();return}
  if(op==='today')day=today();
  if(op==='date'||op==='more')day=id;
  if(op==='reset')project=kind='';
  if(op==='prev'||op==='next'){
   const n=op==='prev'?-1:1;day=mode==='month'?shiftMonth(day,n):offset(day,mode==='week'?7*n:n);
  }
  selected='';repaint();
  if(op==='more'||(op==='date'&&mode==='month'))byId('c39panels')?.scrollIntoView({block:'nearest'});
 }
 document.addEventListener('change',e=>{
  if(!['c39kind','c39project'].includes(e.target.id))return;
  if(e.target.id==='c39kind')kind=e.target.value;else project=e.target.value;
  selected='';repaint();byId(e.target.id)?.focus({preventScroll:true});
 });
 document.addEventListener('input',e=>{
  if(e.target.id==='c39message'){
   const parsed=slots39.parse(e.target.value,day<today()?today():day);
   suggest(parsed.date,parsed.duration);
  }
  if(e.target.form?.id==='c39meeting'){
   byId('c39error').textContent='';
   if(['date','time','duration'].includes(e.target.name))checkMeeting();
  }
 });
 document.addEventListener('submit',e=>{
  const f=e.target;
  if(!f.closest('#calModal39'))return;
  e.preventDefault();
  if(f.id==='c39move')commitMove(f);
  if(f.id==='c39meeting')saveMeeting(f);
  if(f.id==='c39ask'){
   const text=byId('c39message').value.trim();
   if(!text)return fail('Nhập tên hoặc nội dung cuộc họp.');
   openDraft(text,day<today()?today():day);
  }
 });
 document.addEventListener('dragstart',e=>{
  const target=e.target.closest('#cal39 [data-move]');if(!target)return;
  dragId=target.dataset.move;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId);
 });
 const stopDrag=()=>{dragId='';document.querySelectorAll('#cal39 .drop').forEach(el=>el.classList.remove('drop'))};
 document.addEventListener('dragend',stopDrag);
 document.addEventListener('dragover',e=>{
  const cell=e.target.closest('#cal39 [data-date]');if(!cell||!dragId||cell.dataset.date<today())return;
  e.preventDefault();cell.classList.add('drop');
 });
 document.addEventListener('dragleave',e=>{
  const cell=e.target.closest('#cal39 [data-date]');if(cell&&!cell.contains(e.relatedTarget))cell.classList.remove('drop');
 });
 document.addEventListener('drop',e=>{
  const cell=e.target.closest('#cal39 [data-date]');if(!cell||!dragId)return;
  e.preventDefault();const entry=events().find(v=>v.id===dragId);stopDrag();
  if(entry&&entry.date!==cell.dataset.date)move(entry,cell.dataset.date);
 });
 function refresh(){
  if(page==='calendar'&&!dragId&&!modal().open&&!byId('cal39')?.contains(document.activeElement))repaint();
 }
 return {view,action,selectEvent,busy,todayList,fromChat,meetingsForCalendar,refresh};
})();
