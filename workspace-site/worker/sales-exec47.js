// The two schedule entries and the response are a CEO-only scenario. They never change calendars.
const exec47=(()=>{
 const key='exec47:ceo:stem',teams={tech:'Phòng Kỹ thuật',project:'Phòng Dự án'};
 const states={
  new:'Cần quyết định',sent:'Đã giao',received:'Đã tiếp nhận',review:'Chờ xác nhận',done:'Đã hoàn tất'
 };
 const allowed=()=>preview34&&role34()==='ceo'&&security45.policy('internal').read;
 const dateAt=n=>new Date(Date.now()+25200000+n*86400000).toISOString().slice(0,10);
 const dateText=d=>d.slice(8,10)+'/'+d.slice(5,7);
 const when=d=>d.slice(11,16)+' · '+dateText(d);
 const projects=['sao-khue','an-phuc'];
 const label=id=>links38.get(id)?.name||(id==='an-phuc'?'STEM An Phúc':'STEM Sao Khuê');
 const btn=(op,txt,sym='',cls='')=>button('exec47:'+op,txt,sym,cls);
 function read(){
  const data=load34(key,null);
  if(!data)return {state:'new',event:dateAt(2),deadline:dateAt(1)+'T10:00'};
  if(!Object.hasOwn(states,data.state)||!Object.hasOwn(teams,data.team)||!Array.isArray(data.history)||
     !/^\d{4}-\d\d-\d\d$/.test(data.event)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(data.deadline))return null;
  return data;
 }
 const answer=(i,r)=>[
   'Hai phiếu cùng ghi đội KT-01. Cả hai trường đều cần đội này từ 09h đến 10h ngày '+dateText(r.event)+'. Cần kiểm tra đội thay thế trước khi xác nhận lịch.',
   'Ưu tiên giữ cả hai lịch và đề nghị điều thêm một đội. Nếu thiếu người, xin trường An Phúc chuyển sang buổi chiều, sau khi kiểm tra thời gian di chuyển và được phê duyệt.',
   r.state==='new'?'Chọn phòng chủ trì và hạn nhận phương án. Chỉ đạo này yêu cầu lập phương án, chưa thay đổi lịch với các trường.':
   r.state==='done'?'Đã xác nhận nhận đủ phương án. Việc điều đội và thông báo trường vẫn cần quyết định riêng.':
   r.state==='review'?'Đã có phương án mẫu. Kiểm tra căn cứ và xác nhận kết quả hoặc yêu cầu bổ sung.':
   teams[r.team]+' cần phản hồi trước '+when(r.deadline)+'. Chưa nhận được phương án. Các lịch của trường vẫn giữ nguyên.'
 ][i];
 function chart(r){
  const row=(id,index)=>'<div class="ex47row"><div><b>'+esc(label(id))+'</b><small>'+(index?'09:00 – 11:00':'08:00 – 10:00')+'</small></div>'+
    '<div class="ex47track"><i></i><span>KT-01</span></div></div>';
  return '<figure aria-label="Hai lịch mẫu của đội KT-01 trùng từ 09h đến 10h"><figcaption>'+icon('CalendarClock')+
   '<b>Lịch đội KT-01 · '+dateText(r.event)+'</b><span>Trùng 1 giờ</span></figcaption>'+
   '<div class="ex47chart">'+projects.map(row).join('')+
   '<div class="ex47times"><span>08h</span><span>09h</span><span>10h</span><span>11h</span><span>12h</span></div></div>'+
   '<details><summary>'+icon('Files')+'Đối chiếu 2 phiếu phân công mẫu'+icon('ChevronDown')+'</summary>'+
   projects.map((id,i)=>'<div class="ex47source"><div>KT-0'+(i+1)+' · '+esc(label(id))+'<small>'+(i?'Bàn giao phòng STEM':'Khảo sát thiết bị')+' · '+(i?'09h–11h':'08h–10h')+' ngày '+dateText(r.event)+'</small></div>'+
   button('projects/'+id,'Dự án','ArrowUpRight')+'</div>').join('')+
   '<small>Các phiếu trên minh họa xung đột lịch. Liên kết mở hồ sơ dự án trong Workspace.</small></details></figure>';
 }
 function questions(r){
  return '<div class="ex47ask"><div>'+['Vì sao trùng lịch?','Có phương án nào?','Bước tiếp theo?'].map((q,i)=>btn('ask:'+i,q)).join('')+
    '</div><p id="ex47reply" aria-live="polite" hidden></p></div>';
 }
 function editor(r){
  return '<h2>Giao việc nội bộ</h2><p>Yêu cầu một phương án huy động thêm đội và một phương án đổi lịch, kèm ảnh hưởng đến từng trường.</p>'+
    '<label>Phòng chủ trì<select id="ex47team">'+Object.entries(teams).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
    '<label>Hạn phản hồi · giờ Việt Nam<input id="ex47due" type="datetime-local" min="'+day28()+'" max="'+r.event+'T07:59" value="'+r.deadline+'"></label>'+
    '<label>Ghi chú thêm<textarea id="ex47note" maxlength="360" rows="2" placeholder="Ví dụ, ưu tiên giữ lịch cả hai trường"></textarea></label>'+
    '<p id="ex47error" role="alert" hidden></p>'+btn('send','Xác nhận giao việc','Send','ex47primary')+
    '<small>Chỉ mô phỏng trong thẻ này. Không gửi ra ngoài hoặc thay đổi lịch.</small>';
 }
 function tracking(r){
  const received=r.state==='received',review=r.state==='review',done=r.state==='done';
  return '<div class="ex47line"><h2>Chỉ đạo ĐH-01</h2><span class="ex47badge '+r.state+'">'+states[r.state]+'</span></div>'+
   '<p>'+teams[r.team]+' · Đề xuất hai phương án xử lý lịch trùng.</p>'+
   '<small>Hạn phản hồi '+when(r.deadline)+(r.deadline<day28()&&!done&&!review?' · Đã quá hạn':'')+'</small>'+
   (r.note?'<blockquote>'+esc(r.note)+'</blockquote>':'')+
   '<ol>'+r.history.map(h=>'<li>'+esc(h.text)+'<small>'+esc(when(h.at))+'</small></li>').join('')+'</ol>'+
   (review||done?'<div class="ex47proof"><b>Phiếu phản hồi PA-01 · Mẫu</b><p>1. Đội KT-02 có thể nhận lịch An Phúc 09h–11h, cần xác nhận người phụ trách.</p><p>2. Đội KT-01 có thể đến An Phúc lúc 14h nếu trường đồng ý đổi giờ.</p>'+
     (r.history.some(h=>h.kind==='return')?'<p>Bổ sung theo bảng phân ca mẫu. Đội KT-02 trống ca sáng. Phòng Kỹ thuật cần chốt phân công trước 08h.</p>':'')+'</div>':'')+
   (done?'<small>Đã nhận đủ phương án. Lịch thực hiện tại hai trường chưa thay đổi.</small>':
    review?btn('done','Xác nhận đủ phương án','CircleCheck','ex47primary')+
    (!r.history.some(h=>h.kind==='return')?btn('return','Yêu cầu bổ sung căn cứ','RotateCcw','ex47secondary'):'')+
    '<small>Xác nhận kết quả đề xuất không thay đổi lịch của trường.</small>':
    btn(received?'reply':'ack',received?'Mô phỏng phản hồi':'Mô phỏng tiếp nhận',received?'MessageSquare':'CheckCheck','ex47primary')+
    '<small>Bấm để thử bước tiếp theo của phòng chủ trì.</small>');
 }
 function approvals(){
  const rows=approvals43.rows().filter(approvals43.canReview);
  return '<section class="ex47panel ex47approvals"><div class="ex47line"><h2>Chờ Ban giám đốc duyệt · '+rows.length+'</h2>'+
    button('requests/review','Phê duyệt','ArrowUpRight')+'</div>'+
    (rows.length?rows.slice(0,3).map(r=>button(approvals43.route(r),r.title,'ClipboardCheck')).join(''):
     '<p>Chưa có hồ sơ gửi đến cấp duyệt của bạn.</p>')+'</section>';
 }
 function view(){
  if(!allowed())return '<section id="exec47"><h1>Điều hành hôm nay</h1><p>Vai trò hiện tại chưa được cấp quyền đọc thông tin nội bộ.</p></section>';
  const r=read();
  if(!r)return '<section id="exec47"><h1>Điều hành hôm nay</h1><p>Không đọc được chỉ đạo đã lưu trong thẻ này.</p></section>';
  const done=r.state==='done',newCase=r.state==='new';
  const title=done?'Đã nhận đủ phương án cho hai trường':r.state==='review'?'Hai phương án cần xác nhận':'Hai dự án STEM trùng lịch kỹ thuật';
  const summary=newCase?'Cần chọn phòng chủ trì để tìm phương án giữ lịch cho hai trường.':
   done?'Chỉ đạo ĐH-01 đã hoàn tất. Lịch phân công dưới đây là căn cứ ban đầu.':
   r.state==='review'?'Đối chiếu phản hồi với lịch ban đầu trước khi kết thúc chỉ đạo.':'Đang chờ '+teams[r.team]+' đề xuất phương án trước '+when(r.deadline)+'.';
  return '<section id="exec47"><div class="ex47head"><div><small>RunIn Demo · Ban giám đốc · '+dateText(day28())+'</small>'+
    '<h1>Điều hành hôm nay</h1></div>'+button('monitor/impact','Hiệu quả AI','ChartNoAxesCombined')+'</div>'+
    '<div class="ex47grid"><div class="ex47left"><section class="ex47panel ex47brief">'+
    '<div class="ex47line"><span class="ex47agent">'+icon('Bot')+'Agent điều hành</span><span class="ex47badge '+r.state+'">'+states[r.state]+'</span></div>'+
    '<h2>'+title+'</h2><p>'+esc(summary)+'</p>'+chart(r)+questions(r)+'</section>'+approvals()+'</div>'+
    '<aside class="ex47panel" aria-live="polite">'+(newCase?editor(r):tracking(r))+'</aside></div>'+
    '<small class="ex47foot">'+icon('Info')+'Dữ liệu mẫu trong thẻ hiện tại. Các thao tác không gửi yêu cầu thật.</small></section>';
 }
 function action(cmd){
  if(page!=='work'||!allowed()||!byId('exec47'))return;
  const r=read(),[,op,k]=cmd.split(':');
  if(!r)return;
  if(op==='ask'&&/^[012]$/.test(k)){
   const reply=byId('ex47reply'),same=reply.dataset.selected===k&&!reply.hidden;
   reply.dataset.selected=k;reply.textContent=answer(+k,r);reply.hidden=same;
   reply.parentElement.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(!same&&i===+k)));
   return;
  }
  const transitions={send:['new','sent','Đã giao việc'],ack:['sent','received','Phòng chủ trì đã nhận'],reply:['received','review','Đã gửi phương án mẫu'],return:['review','received','Yêu cầu thêm bảng phân ca'],done:['review','done','Đã xác nhận đủ phương án']};
  if(!Object.hasOwn(transitions,op)||transitions[op][0]!==r.state)return;
  const now=day28();
  if(op==='send'){
   const team=byId('ex47team').value,due=byId('ex47due'),error=byId('ex47error');
   if(!Object.hasOwn(teams,team))return;
   if(!due.value||!due.validity.valid||due.value<=now||due.value>=r.event+'T08:00'){
    error.textContent='Chọn hạn sau thời điểm hiện tại và trước 08h ngày '+dateText(r.event)+'.';
    error.hidden=false;due.focus();return;
   }
   Object.assign(r,{team,deadline:due.value,note:byId('ex47note').value.trim().slice(0,360),history:[]});
  }
  if(op==='return'&&r.history.some(h=>h.kind==='return'))return;
  r.history.push({kind:op,text:transitions[op][2],at:now});r.state=transitions[op][1];
  if(!save34(key,r))return;
  render();
  const target=byId('exec47').querySelector('aside');
  target.scrollIntoView({block:'nearest'});
  target.querySelector('button')?.focus({preventScroll:true});
 }
 return {view,action};
})();
