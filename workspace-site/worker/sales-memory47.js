// Local STEM examples, scoped to the same task IDs and Listening permissions as the home page.
// This module never calls an external service or changes a quotation.
const memory47=(()=>{
 const businessKey='initiative47:stem',privateKey='memory47:staff',requestKey='verify47:stem-cva';
 const levels=['Phát hiện','Soạn nháp','Phối hợp'];
 const orders={next:'Việc cần làm trước',source:'Nguồn và thời hạn trước'};
 const settingsMode=()=>preview34&&['staff','lead'].includes(role34());
 const staff=()=>preview34&&role34()==='staff';
 const scope=()=>{
  const p=load34(businessKey,null);
  const cap=[0,1,2].includes(p?.cap)?p.cap:2;
  return {cap,chosen:Math.min(cap,[0,1,2].includes(p?.chosen)?p.chosen:0)};
 };
 const remembered=()=>{const v=load34(privateKey,'');return Object.hasOwn(orders,v)?v:''};
 const group=id=>id==='stem-cva'?'stem-saokhue':'an-phuc';
 const source=id=>listeningRows37.find(row=>row.id===group(id));
 const link=(op,label,sym,cl='')=>button('memory47:'+op,label,sym,'me47button '+cl);
 const libraryTitle='Bàn giao báo giá thiết bị STEM';
 const templateText=order=>'Lập bản bàn giao [hồ sơ]. '+(order==='source'?'Nêu nguồn, mốc khách đề nghị và hạn nội bộ, sau đó ghi việc cần làm.':'Nêu việc cần làm, sau đó ghi nguồn, mốc khách đề nghị và hạn nội bộ.')+' Chỉ ghi cam kết đã xác nhận. Tách riêng thông tin cần kiểm tra.';
 const requests=()=>{const data=load34('library34-shared',[]);return Array.isArray(data)?data:[]};
 const proposal=()=>requests().find(r=>r?.author==='staff'&&r.scope==='dept'&&r.title===libraryTitle&&r.memory47);
 const toggle=(cmd,txt,selected,disabled=false)=>'<button class="me47button" type="button" data-do="memory47:'+cmd+'" aria-pressed="'+selected+'"'+(disabled?' disabled title="Vượt giới hạn của phòng"':'')+'>'+esc(txt)+'</button>';
 const request=()=>load34(requestKey,null);
 const levelName=n=>'ABC'[n]+' · '+levels[n];
 const active=t=>!!t&&!t.done&&source28===sample28&&listening37.tracking(group(t.id))&&
  security45.policy('internal').read&&(!t.prompt41||!!api45.doc('cva'))&&trialConfig31(agent('personal'),'live').available;
 const canVerify=()=>staff()&&scope().chosen===2&&active(task29('stem-cva'))&&!!api45.doc('cva');
 // Consent for a single internal check, keyed to this one sample survey.
 function startCheck(){
  if(!canVerify()||request())return;
  save34(requestKey,{opened:Date.now()});
 }
 function options(){
  const {cap,chosen}=scope(),lead=role34()==='lead';
  const controls=levels.map((_,i)=>toggle((lead?'cap:':'choose:')+i,levelName(i),i===(lead?cap:chosen),!lead&&i>cap)).join('');
  return '<div class="me47line"><b>'+(lead?'Giới hạn phòng Kinh doanh':'Mức chủ động của tôi')+'</b><span class="me47badge">'+
   (lead?'Mức tối đa ':'Phòng cho phép đến mức ')+'ABC'[cap]+'</span></div>'+
   '<div class="me47actions" role="group" aria-label="Mức chủ động khi rà hồ sơ STEM">'+controls+'</div>'+
   '<p class="me47muted">'+(lead?'Hạ giới hạn sẽ hạ lựa chọn của nhân viên đang vượt mức. Nâng lại giới hạn vẫn giữ lựa chọn hiện tại.':
   ['Báo việc cần chú ý từ Viber và Messenger đã bật.','Soạn yêu cầu xác minh để Minh xem. Chưa chuyển cho phòng khác.','Tự chuyển yêu cầu xác minh thiết bị Sao Khuê sang Kỹ thuật trong bản mô phỏng. Không liên hệ trường.'][chosen])+'</p>';
 }
 function preference(){
  const saved=remembered(),p=proposal();
  const proposalAction=p?link('review',p.approved?'Mở mẫu đã duyệt':'Xem đề xuất chờ duyệt','Library'):
   '<details class="me47share"><summary>Đề xuất cho phòng</summary><p>'+esc(templateText(saved||'next'))+'</p>'+
   link('propose','Trình duyệt mẫu chung','ClipboardCheck')+'</details>';
  return '<div class="me47pref"><div class="me47line"><b>Ghi nhớ cho tôi</b>'+(saved?link('forget','Quên tùy chọn','RotateCcw'):'')+'</div>'+
   '<p class="me47muted">Chọn thứ tự trình bày bản bàn giao báo giá STEM. Chỉ áp dụng trong thẻ này.</p>'+
   '<div class="me47actions">'+Object.entries(orders).map(([k,v])=>toggle('remember:'+k,v,k===saved)).join('')+'</div>'+
   '<p class="me47muted">'+(saved?'Đã ghi nhớ riêng cho Minh. Hồ sơ gốc được giữ nguyên.':'Chọn một cách trình bày để Agent ghi nhớ riêng cho Minh.')+'</p>'+proposalAction+'</div>';
 }
 function settings(){
  if(!settingsMode())return '';
  const lead=role34()==='lead',p=proposal();
  const cases=lead?'':[['stem-cva','Sao Khuê'],['an-phuc','An Phúc']].filter(([id])=>active(task29(id)))
   .map(([id,label])=>link('open:'+id,'Xem việc · '+label,'ArrowUpRight')).join('');
  return '<section class="me47 me47settings" id="me47settings" aria-label="Quyền chủ động và ghi nhớ">'+
   '<div class="me47head">'+icon('SlidersHorizontal')+'<b>Agent cá nhân · Rà báo giá STEM</b><span class="me47hint">Mô phỏng</span></div>'+
   options()+(cases?'<div class="me47actions">'+cases+'</div>':'')+
   (lead?(p?link('review',p.approved?'Mẫu bàn giao đã duyệt':'Duyệt đề xuất mẫu bàn giao','Library'):''):preference())+'</section>';
 }
 function prompt(){
  if(!staff())return '';
  const t=[task29('stem-cva'),task29('an-phuc')].find(t=>active(t)&&!owned29(t));
  if(!t)return '';
  const isCVA=t.id==='stem-cva',mode=scope().chosen;
  if(isCVA)startCheck();
  const state=request();
  const title=isCVA?'THCS Sao Khuê · Rà hai thiết bị':'An Phúc · Hai mốc thời gian khác nhau';
  const reason=isCVA?(mode===2&&state?(state.answered?'Đã có phản hồi Kỹ thuật mẫu.':'Chờ Kỹ thuật xác minh thiết bị · Mô phỏng.'):
   mode===1?'Đã chuẩn bị câu hỏi về máy chiếu và màn chiếu.':'Cần kiểm tra thiết bị trước khi sửa báo giá.'):
   'Khách đề nghị trước 11h. Hạn nội bộ '+(t.due||'chưa xác định')+'.';
  return '<section class="me47 me47strip" aria-label="Gợi ý từ Agent cá nhân"><span class="me47mark">'+icon('Bot')+'</span>'+
   '<div class="me47body"><b>'+esc(title)+'</b><p>'+esc(reason)+'</p></div>'+
   '<div class="me47actions">'+link('profile','Mức '+'ABC'[mode],'SlidersHorizontal')+
   link('open:'+t.id,'Xem việc','ArrowRight','me47accent')+'</div></section>';
 }
 function summary(t){
  const cv=t.id==='stem-cva',chat=source(t.id),r=owned29(t),check=request();
  const rows=[
   ['Bước tiếp theo',t.done?'Đã hoàn thành. Kiểm tra lịch sử trước khi mở lại.':r?state29(t).next:cv?
     check?.answered?'Kiểm tra lại màn chiếu trước khi thay danh mục.':'Xác minh máy chiếu và màn chiếu còn sử dụng được.':
     'Hỏi cô Ánh bút dùng cho máy tính bảng hay màn hình tương tác. Chưa chọn mã hàng từ lịch sử.'],
   ['Nguồn',cv?'Viber · Cô Thu và biên bản khảo sát THCS Sao Khuê':'Messenger · Cô Ánh và phiếu khảo sát phòng học'],
   ['Khách đề nghị','Trước '+chat.due+' · Chưa có xác nhận trong tin mẫu'],
   ['Hạn nội bộ',taskDue35(t,true)]
  ];
  if(remembered()==='source')rows.push(rows.shift());
  return '<dl>'+rows.map(([name,text])=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(text)+'</dd></div>').join('')+'</dl>';
 }
 function task(t){
  if(!staff()||!t||!['stem-cva','an-phuc'].includes(t.id)||source28!==sample28||!security45.policy('internal').read)return '';
  const cv=t.id==='stem-cva',watched=active(t),{chosen}=scope();
  if(cv)startCheck();
  const check=request(),name=levelName(chosen);
  let status='',tools='';
  if(!watched){
   status=t.done?'Theo dõi đã kết thúc.':'Tạm dừng đề xuất. Kiểm tra nguồn, quyền đọc hoặc trạng thái tiếp quản.';
  }else if(cv){
   status=chosen===0?'Trường đề nghị bỏ hai thiết bị. Biên bản khảo sát yêu cầu kiểm tra tình trạng trước.':
    chosen===2&&check?(check.answered?'Kỹ thuật phản hồi mẫu · Máy chiếu hoạt động. Cần kiểm tra lại màn chiếu trước khi sửa danh mục.':
    'Chờ Kỹ thuật · Đã chuyển yêu cầu xác minh máy chiếu và màn chiếu lúc '+clock(check.opened)+' trong bản mô phỏng.'):
    'Nháp nội bộ · Nhờ Kỹ thuật xác minh máy chiếu và màn chiếu còn sử dụng được trước khi điều chỉnh báo giá.';
   if(chosen===2&&check&&!check.answered)tools+=link('reply','Thử nhận phản hồi','MessageSquare');
  }else{
   status='Khách đề nghị trước 11h. '+taskDue35(t,true)+'. '+(owned29(t)?'Kiểm tra hồ sơ trước khi phản hồi.':
    chosen===0?'Cần xác minh thiết bị trước khi chọn mã bút.':'Nháp · Cô Ánh cho em xin mã thiết bị dùng với 10 bút cảm ứng được không ạ? Chưa gửi.');
  }
  if(watched)tools+=button('ls37:open:'+group(t.id),'Tin gốc','MessageSquareText','me47button')+
   (cv?button('kb45:open:cva','Biên bản khảo sát','FileText','me47button'):'');
  return '<section class="me47 me47task" id="me47task"><div class="me47line"><b>Agent cá nhân · Mẫu</b>'+
   link('profile',name,'SlidersHorizontal')+'</div><p>'+esc(status)+'</p><div class="me47actions">'+tools+'</div>'+
   (watched?'<details class="me47handover"><summary>'+icon('Files')+'Xem trước bản bàn giao'+icon('ChevronDown')+'</summary>'+
    summary(t)+'<p class="me47muted">Chỉ hiển thị thông tin công việc. Ghi nhớ riêng và hội thoại cá nhân không được chuyển kèm.</p>'+preference()+'</details>':'')+'</section>';
 }
 // Send only a fixed, anonymous draft through the existing library's moderation queue.
 function propose(){
  if(proposal())return review();
  const row={id:crypto.randomUUID(),kind:'template',title:libraryTitle,text:templateText(remembered()||'next'),
   scope:'dept',ids:[],author:'staff',approved:false,v:1,memory47:true};
  if(save34('library34-shared',[row,...requests()]))review();
 }
 function review(){
  const item=proposal();
  if(!item)return;
  go('library');
  library34.action('library34:clear');
  library34.action('library34:filter:'+(item.approved?'dept':'pending'));
  library34.action('library34:select:'+item.id);
 }
 function action(cmd){
  if(!settingsMode())return;
  const [,op,id]=cmd.split(':'),n=Number(id),s=scope(),lead=role34()==='lead';
  let message='';
  if(op==='review')return review();
  if(op==='cap'&&lead&&page==='profile'&&[0,1,2].includes(n)){
   if(!save34(businessKey,{cap:n,chosen:Math.min(n,s.chosen)}))return;
   message='Đã đặt giới hạn của phòng ở mức '+'ABC'[n]+'.';
  }else if(!lead){
   if(op==='open'&&['stem-cva','an-phuc'].includes(id)){
    const t=task29(id);if(!active(t))return;
    go(workRoute29(t));byId('me47task')?.scrollIntoView({block:'nearest'});return;
   }
   if(op==='profile'){go('profile');byId('me47settings')?.scrollIntoView({block:'nearest'});return}
   if(op==='choose'&&page==='profile'&&[0,1,2].includes(n)&&n<=s.cap){
    if(!save34(businessKey,{...s,chosen:n}))return;
    startCheck();message='Đã chọn '+levelName(n)+'.';
   }else if(op==='reply'&&active29()?.id==='stem-cva'&&canVerify()&&request()&&!request().answered){
    if(!save34(requestKey,{...request(),answered:Date.now()}))return;
    message='Đã nhận phản hồi mô phỏng. Báo giá vẫn giữ nguyên.';
   }else if(op==='propose')return propose();
   else if(op==='remember'&&Object.hasOwn(orders,id)){
    if(!save34(privateKey,id))return;
    message='Đã ghi nhớ riêng cho bản bàn giao báo giá STEM.';
   }else if(op==='forget'){
    if(!save34(privateKey,''))return;
    message='Đã quên tùy chọn riêng. Lịch sử hồ sơ vẫn được giữ lại.';
   }else return;
  }else return;
  const panel=byId(page==='profile'?'me47settings':'me47task');
  if(panel){
   const opened=panel.querySelector('.me47handover')?.open;
   panel.outerHTML=page==='profile'?settings():task(active29());
   if(opened&&document.querySelector('#me47task .me47handover'))document.querySelector('#me47task .me47handover').open=true;
   document.querySelector('.me47 [data-do="'+cmd+'"]')?.focus({preventScroll:true});
  }
  notice(message);
 }
 return {settings,prompt,task,action};
})();
