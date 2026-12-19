// An explicit open marks one thread read. A wide-screen preview and filtering do not.
const mail32={id:'',query:'',filter:'all',source:'all',priority:false};
const mailHash32=()=>'#inbox'+(mail32.id?'/'+mail32.id:'');
function resetMail40(){
 Object.assign(mail32,{query:'',filter:'all',source:'all',priority:false});
}
function enterMail32(route,push){
 syncMail40();
 const m=inbox.find(item=>route==='inbox/'+item.id);
 if(push)resetMail40();
 mail32.id=m?.id||'';
 if(m){
  if(push&&m.unread){m.unread=false;saveMail32(m)}
  if(!mailItems32().includes(m))resetMail40();
 }
}
function sourceMatch40(m,id){
 return id==='all'||m.source===id||m.channel&&'via-'+m.channel===id;
}
function scopeMail40(){
 const q=compact(mail32.query);
 return inbox.filter(m=>sourceMatch40(m,mail32.source)&&(!mail32.priority||m.priority)&&
   (!q||compact([m.sender,m.subject,m.text,m.keywords,m.address,m.next,mailLabel40(m),m.why,m.due].join(' ')).includes(q)));
}
function mailItems32(){
 return scopeMail40().filter(m=>mail32.filter==='all'||(mail32.filter==='pinned'?m.pinned:m.unread||m.id===mail32.id));
}
function mailAvatar32(m){
 let visual=icon(sourcesMail40[m.source][1]);
 if(m.source==='listening')visual=listening37.logo(m.channel);
 if(m.source==='internal')visual=esc(m.sender[0]);
 if(m.agentId&&agent(m.agentId))visual=face29(agent(m.agentId));
 return '<span class="m32avatar m40-'+m.source+'" aria-hidden="true">'+visual+'</span>';
}
function filterMail40(){
 const opt=(id,label)=>'<option value="'+esc(id)+'"'+(mail32.source===id?' selected':'')+'>'+esc(label)+' ('+inbox.filter(m=>sourceMatch40(m,id)).length+')</option>';
 const sources=Object.entries(sourcesMail40).map(([key,[name]])=>opt(key,name)).join('');
 const channels=[...new Set(inbox.map(m=>m.channel).filter(Boolean))].sort();
 const channelOptions=channels.map(c=>opt('via-'+c,listening37.channelName(c))).join('');
 return '<label>'+icon('ListFilter')+'<select id="m40source" aria-label="Lọc theo nguồn">'+opt('all','Tất cả nguồn')+
  sources+(channels.length?'<optgroup label="Kênh Listening">'+channelOptions+'</optgroup>':'')+'</select>'+icon('ChevronDown')+'</label>'+
  '<button data-do="mail:priority" aria-pressed="'+mail32.priority+'">'+icon('Flag')+'Ưu tiên</button>';
}
function mailTabs32(){
 const n=scopeMail40().filter(m=>m.unread).length;
 return [['all','Tất cả'],['unread','Chưa đọc'],['pinned','Đã ghim']].map(([id,label])=>
  '<button type="button" data-do="mail:filter:'+id+'" aria-pressed="'+(id===mail32.filter)+'">'+label+
  (id==='unread'&&n?'<span>'+n+'</span>':'')+'</button>').join('');
}
function mailList32(list,current){
 if(!list.length){
  const why=mail32.query?'Không tìm thấy tin phù hợp.':mail32.filter==='unread'?'Đã đọc hết tin trong bộ lọc này.':mail32.filter==='pinned'?'Không có tin ghim phù hợp.':'Không có tin trong bộ lọc này.';
  return '<div class="m32empty">'+icon(mail32.query?'SearchX':'Inbox')+why+button('mail:reset','Xem tất cả tin')+'</div>';
 }
 return list.map(m=>{
  const label=m.source==='agent'?'AI Agent':m.source==='system'?'Hệ thống':mailChannel40(m);
  const name=m.source==='agent'?'Agent '+senderMail40(m):senderMail40(m);
  return '<button type="button" data-do="mail:open:'+esc(m.id)+'" class="m32item m40-'+m.source+(m.unread?' fresh':'')+'"'+
   (m===current?' aria-current="true"':'')+'>'+mailAvatar32(m)+'<span class="m32copy"><span class="m32line"><b>'+esc(name)+'</b>'+
   (m.pinned?'<span aria-label="Đã ghim" role="img">'+icon('Pin')+'</span>':'')+
   (m.priority?'<span class="m40flag" aria-label="Ưu tiên" role="img">'+icon('Flag')+'</span>':'')+
   '<small>'+esc(m.time)+'</small>'+(m.unread?'<i role="img" aria-label="Chưa đọc"></i>':'')+'</span>'+
   '<span class="m32subject">'+esc(m.subject)+'</span><span class="m32excerpt"><span>'+esc(label)+'</span> · '+esc(m.excerpt||m.text)+'</span></span></button>';
 }).join('');
}
function linkedMail40(m){
 const t=task29(m.task);
 if(!t)return '';
 const s=state29(t);
 const label=s.lane==='later'?'Sắp tới':lanes29.find(row=>row[0]===s.lane)[1];
 const meta=[label,t.due&&s.lane!=='done'?taskDue35(t,true):'',s.record?.id].filter(Boolean).join(' · ');
 return act(workRoute29(t),icon('SquareCheckBig')+'<span><b>'+esc(t.title)+'</b><small>'+esc(meta)+'</small></span>'+icon('ChevronRight'),'m32link');
}
// Once a reply is attached, the approval copy is the single editable draft.
const replyKey44=m=>'reply40-'+(role34()==='staff'?'':role34()+'-')+m.id;
const replyRecord44=m=>outputs44.linked('email:'+m.id);
const replyText44=m=>replyRecord44(m)?.result||load34(replyKey44(m),'');
function mailRelated32(m){
 const t=task29(m.task);
 if(m.source==='listening'){
  const r=listeningRows37.find(r=>r.id===m.threadId);
  return r&&listening37.enabled(r)?'<div class="m40work">'+listenWork37.controls(r)+'</div>':'';
 }
 const event=m.source==='agent'||m.source==='system';
 const doc=m.id==='bien-ban';
 const link=doc?act('mail:doc',icon('FileText')+'<span><b>Biên bản họp Bình Minh</b><small>Tài liệu dự án</small></span>'+icon('ChevronRight'),'m32link'):
  event?'':linkedMail40(m);
 let actions='';
 if(m.origin)actions+=button(m.origin,m.originLabel,'ArrowUpRight','m32primary');
 if(m.reply)actions+=button('mail:reply',replyRecord44(m)?'Xem phản hồi':replyText44(m)?'Mở bản nháp':'Nhờ Agent soạn phản hồi','Bot','m32primary');
 if(doc)actions+=button('try:docs:0','Tóm tắt biên bản','Bot','m32primary');
 if(!event&&!m.reply&&t&&!t.done)actions+=button('help29:'+t.id,'Nhờ Agent hỗ trợ','Bot','m32primary');
 if(m.id==='khao-sat')actions+=button('cal39:open:m1','Mở lịch khảo sát','CalendarDays','m32light');
 if(m.id==='bao-gia'||m.id==='email-giao-hang')actions+=button(listen36.route,'Xem trao đổi Zalo','MessagesSquare','m32light');
 if(m.id==='email-huong-dan'&&task29('al-guide'))actions+=button('viec/al-guide','Xem việc rà soát tài liệu','FileText','m32light');
 return '<div class="m32related">'+(link?'<h3>'+(t?'Công việc liên quan':'Tài liệu liên quan')+'</h3>'+link:'')+
  '<div class="m32actions">'+actions+'</div><div id="reply40"></div></div>';
}
function mailBody40(m){
 if(m.id===listen36.thread)return listen36.reader();
 const role=m.sender.split(' · ').slice(1).join(' · ');
 const sender=senderMail40(m);
 const extra=m.source==='listening'?m.why:m.source==='email'?m.address:
  m.source==='agent'?'Kết quả của Agent':role;
 const to=m.source==='email'||m.source==='internal'?'Gửi đến Nguyễn Minh':m.source==='listening'?'Hội thoại công việc':'Không gian của Minh';
 const link=m.source==='listening'?button(m.origin,m.originLabel,'ArrowUpRight','m40origin'):'';
 const excerpts=m.excerpts?.length?'<div class="m40excerpts"><div class="m40topline"><b>Trích đoạn hội thoại</b>'+link+'</div>'+
  m.excerpts.map(([at,name,text])=>'<div><small>'+esc(name)+' · '+esc(at)+'</small><p>'+esc(text)+'</p></div>').join('')+'</div>':'';
 const source='<div class="m40trail"><span>'+icon(sourcesMail40[m.source][1])+esc(mailLabel40(m))+'</span>'+
  (m.priority?'<small class="m40important">'+icon('Flag')+'Ưu tiên</small>':'')+'<small>Mô phỏng</small></div>';
 const next=m.next?'<div class="m40next">'+icon('Bot')+'<div><b>Bước tiếp theo</b><p>'+esc(m.next)+'</p></div>'+
  (m.due?'<small>'+icon('Clock3')+esc(m.due)+'</small>':'')+'</div>':'';
 return '<div class="m32body m40-'+m.source+'"><article>'+source+'<h2 tabindex="-1">'+esc(m.subject)+'</h2>'+
  '<div class="m32sender">'+mailAvatar32(m)+'<div><b>'+esc(sender)+'</b>'+(extra?' · '+esc(extra):'')+'<small>'+to+'</small></div>'+
  '<small>'+esc(m.time)+'</small></div><p class="m40content">'+esc(m.text)+'</p>'+excerpts+next+mailRelated32(m)+'</article></div>';
}
function toolsMail40(list,m){
 const i=list.indexOf(m);
 const arrow=(id,symbol,title,disabled)=>'<button type="button" data-do="mail:'+id+'" aria-label="'+title+'" title="'+title+'"'+(disabled?' disabled':'')+'>'+icon(symbol)+'</button>';
 const read=m.unread?'Đánh dấu đã đọc':'Đánh dấu chưa đọc',pin=m.pinned?'Bỏ ghim':'Ghim thư';
 return button('mail:back','Danh sách','ArrowLeft','m32back')+
  act('mail:pin',icon(m.pinned?'PinOff':'Pin')+'<span>'+pin+'</span>',m.pinned?'marked':'',pin)+
  act('mail:read',icon(m.unread?'MailOpen':'Mail')+'<span>'+read+'</span>','',read)+
  '<small>'+(i+1)+' / '+list.length+'</small>'+arrow('prev','ChevronLeft','Thư trước',i===0)+arrow('next','ChevronRight','Thư tiếp theo',i===list.length-1);
}
function mailReader32(list,m){
 if(!m)return '<div class="m32empty">'+icon('MailOpen')+'Chưa có thư để hiển thị</div>';
 return '<div class="m32tools">'+toolsMail40(list,m)+'</div>'+mailBody40(m);
}
function mailView32(){
 const list=mailItems32(),m=list.find(x=>x.id===mail32.id)||list[0];
 return '<div id="mail32" data-detail="'+!!mail32.id+'"><section class="m32rail" aria-label="Danh sách thư">'+
  '<div class="m32heading"><h1>Hộp thư</h1>'+act('mail:digest',icon('Bot')+'Tóm tắt','','Tóm tắt các tin đang lọc')+'</div>'+
  '<label class="m32search">'+icon('Search')+'<input id="mailFind32" type="search" maxlength="120" aria-label="Tìm thư" placeholder="Tìm người gửi, dự án, nội dung…" value="'+esc(mail32.query)+'"></label>'+
  '<div id="filters40">'+filterMail40()+'</div><div id="mailTabs32" role="group" aria-label="Lọc thư">'+mailTabs32()+'</div>'+
  '<div id="mailList32">'+mailList32(list,m)+'</div></section>'+
  '<section id="mailReader32" data-thread="'+esc(m?.id||'')+'" aria-label="Nội dung thư" aria-live="polite">'+mailReader32(list,m)+'</section></div>';
}
function paintMail32(focus='',keepBody=false){
 const list=mailItems32(),reader=byId('mailReader32');
 // A background refresh or toolbar action keeps the preview. A new filter starts at the first match.
 const keepPreview=keepBody&&(!focus||focus==='pin'||focus==='read');
 const targetId=mail32.id||(keepPreview&&reader.dataset.thread);
 const m=list.find(x=>x.id===targetId)||list[0];
 byId('mail32').dataset.detail=String(!!mail32.id);
 byId('mailTabs32').innerHTML=mailTabs32();
 byId('mailList32').innerHTML=mailList32(list,m);
 byId('filters40').innerHTML=filterMail40();
 if(keepBody&&m&&reader.dataset.thread===m.id){
  reader.querySelector('.m32tools').innerHTML=toolsMail40(list,m);
 }else{
  const prev=byId('wsAsk');
  const originOpen=byId('listen36')?.querySelector('.l36origin')?.open;
  reader.innerHTML=mailReader32(list,m);reader.dataset.thread=m?.id||'';
  if(byId('wsAsk')){
   if(prev){
    byId('wsAsk').value=prev.value;
    byId('wsAsk').dataset.ids=prev.dataset.ids||'';
    byId('listen36').querySelector('.l36origin').open=!!originOpen;
   }
   paintComposer33();
  }
 }
 menuView();
 const item=byId('mailList32').querySelector('[aria-current]');
 if(['open','prev','next'].includes(focus))item?.scrollIntoView({block:'nearest'});
 if(focus==='open'){
  if(item?.offsetWidth)item.focus({preventScroll:true});
  else reader.querySelector('h2')?.focus({preventScroll:true});
 }else if(focus){
  const target=focus==='source'?byId('m40source'):byId('mail32').querySelector('[data-do="mail:'+focus+'"]:not(:disabled)')||item;
  target?.focus({preventScroll:true});
 }
}
function selectMail32(m,focus){
 const first=!!m&&!mail32.id;
 mail32.id=m?.id||'';
 if(m?.unread){m.unread=false;saveMail32(m)}
 if(location.hash!==mailHash32())history[first?'pushState':'replaceState']({fromList:first||!!m&&history.state?.fromList},'',mailHash32());
 paintMail32(focus,!!focus);
}
function searchMail32(query){
 mail32.query=query;
 selectMail32(null);
 byId('mailList32').scrollTop=0;
}
function refreshMail40(){
 if(!baseMail40)return;
 const reader=byId('mailReader32'),open=inbox.find(m=>m.id===reader?.dataset.thread);
 syncMail40();
 if(!reader||page!=='inbox')return;
 const list=mailItems32();
 // Background completions may change a badge. Don't replace a draft or the selected conversation.
 if(mail32.id&&!list.some(m=>m.id===mail32.id))return selectMail32(null);
 const unchanged=open&&list.some(m=>m.id===open.id&&m.version===open.version);
 paintMail32('',unchanged);
}
document.addEventListener('change',e=>{
 if(e.target.id!=='m40source')return;
 mail32.source=e.target.value;selectMail32(null,'source');byId('mailList32').scrollTop=0;
});
function handleMail32(action){
 const [,op,arg]=action.split(':'),list=mailItems32();
 const current=mail32.id||byId('mailReader32')?.dataset.thread;
 const m=list.find(x=>x.id===current)||list[0];
 if(op==='digest')return showDigest40(list);
 if(op==='source'){
  resetMail40();mail32.source=arg;byId('mailFind32').value='';
  selectMail32(null,'source');byId('mailList32').scrollTop=0;return;
 }
 if(op==='reset'||op==='filter'||op==='priority'){
  if(op==='reset'){resetMail40();byId('mailFind32').value=''}
  if(op==='priority')mail32.priority=!mail32.priority;
  if(op==='filter')mail32.filter=arg;
  selectMail32(null,op==='priority'?'priority':'filter:'+mail32.filter);byId('mailList32').scrollTop=0;return;
 }
 if(op==='back'){
  if(history.state?.fromList)return history.back();
  return selectMail32(null,'open:'+mail32.id);
 }
 if(!m)return;
 if(op==='open'||op==='next'||op==='prev'){
  const next=op==='open'?list.find(x=>x.id===arg):list[list.indexOf(m)+(op==='next'?1:-1)];
  if(next)selectMail32(next,op);
 }else if(op==='pin'||op==='read'){
  if(op==='pin')m.pinned=!m.pinned;
  else m.unread=!m.unread;
  saveMail32(m);
  if(!mailItems32().includes(m))return selectMail32(null,'filter:'+mail32.filter);
  paintMail32(op,true);
 }else if(op==='doc'){
  go('docs');
  const link=document.querySelector('#deskContent details.salesBody');
  if(link){link.open=true;link.scrollIntoView({block:'center'})}
 }else if(op==='reply'&&m.reply)replyMail40(m);
 else if(op==='closeReply')byId('reply40')?.replaceChildren();
 else if((op==='saveReply'||op==='approval')&&m.reply){
  const field=byId('m40replyText'),text=field?.value.trim(),record=replyRecord44(m);
  if(!field||field.dataset.thread!==m.id)return;
  if(!text||text.length>2400){field.focus();return notice('Nhập phản hồi dài từ 1 đến 2.400 ký tự.')}
  if(op==='approval'){
   if(!outputs44.canCreate()||m.source!=='email'||!connect34.can('Email','read'))return;
   if(record&&text!==record.result&&(!outputs44.editable(record)||!outputs44.save(record.id,text,false)))
    return notice('Chưa lưu được nội dung vừa sửa. Kiểm tra trạng thái hồ sơ.');
   const id=outputs44.create({sourceId:'email:'+m.id,title:'Phản hồi email · '+m.subject,
    summary:m.sender,source:mailLabel40(m)+' · '+m.subject,asOf:m.time,
    agentName:general.name,brief:m.text,originalResult:m.reply,result:text,fields:[['Người nhận',m.sender],['Email',m.address]],
    warning:'Kiểm tra người nhận và nội dung trả lời trước khi trình.',
    after:'Giữ phản hồi đã duyệt trong Hộp thư. Chưa gửi email qua '+mailChannel40(m)+'.'});
   if(!id)notice('Chưa tạo được hồ sơ. Nội dung vẫn ở ô soạn phản hồi.');
   return;
  }
  const saved=record?outputs44.save(record.id,text,false):save34(replyKey44(m),text);
  if(!saved)return notice('Chưa lưu được bản nháp. Kiểm tra trạng thái hồ sơ và bộ nhớ của thẻ.');
  byId('reply40').replaceChildren();
  const btn=byId('mailReader32').querySelector('[data-do="mail:reply"]');
  if(btn)btn.innerHTML=icon('Bot')+'Mở bản nháp';
  notice('Đã lưu bản nháp trong thẻ này. Chưa gửi email.');
 }
}

function replyMail40(m){
 const box=byId('reply40');
 if(byId('m40replyText'))return byId('m40replyText').focus();
 const saved=replyText44(m),record=replyRecord44(m),locked=record&&!outputs44.editable(record);
 const approval=outputs44.canCreate()&&m.source==='email'?
  button('mail:approval',record?(locked?'Mở hồ sơ duyệt':'Lưu và mở hồ sơ'):'Lập hồ sơ duyệt','ClipboardCheck','m32primary'):'';
 box.innerHTML='<section class="m40editor"><label for="m40replyText"><b>Phản hồi cho '+esc(senderMail40(m))+'</b><small>'+esc(m.address)+'</small></label>'+
 '<textarea id="m40replyText" data-thread="'+esc(m.id)+'" maxlength="2400" rows="7"'+(locked?' readonly':'')+'>'+esc(saved||m.reply)+'</textarea>'+
 '<small>'+esc(record?record.id+' · '+approvals43.status(record):'Nháp trên máy')+' · Chưa gửi qua '+esc(mailChannel40(m))+'</small><div class="m32actions">'+
 button('mail:closeReply','Đóng','','m32light')+(locked?'':button('mail:saveReply','Lưu nháp','FilePenLine',approval?'m32light':'m32primary'))+approval+'</div></section>';
 byId('m40replyText').focus({preventScroll:true});box.scrollIntoView({block:'nearest'});
}
function showDigest40(list){
 const modal=byId('mailDigest40'),d=digestMail40(list);
 const groups=Object.entries(sourcesMail40).map(([key,[title,symbol]])=>{
  const items=list.filter(m=>m.source===key);
  if(!items.length)return '';
  return act('mail:source:'+key,icon(symbol)+title+' <b>'+items.length+'</b>','m40-'+key,'Mở tất cả tin từ '+title);
 }).join('');
 const detail=m=>m.source==='listening'?senderMail40(m):m.next||m.excerpt||m.text;
 const picks=d.items.map(m=>act('mail:open:'+m.id,mailAvatar32(m)+'<span><b>'+esc(m.subject)+'</b><small>'+esc(mailChannel40(m)+' · '+detail(m))+'</small></span>'+
  (m.due?'<time>'+esc(m.due)+'</time>':'')+icon('ChevronRight'),'m40summaryRow')).join('');
 modal.innerHTML='<header>'+icon('Bot')+'<h2 id="m40caption">Tóm tắt hộp thư</h2>'+act('mail:closeDigest',icon('X'),'','Đóng')+'</header>'+
  '<p>'+(list.length?d.count+' tin trong bộ lọc hiện tại · '+d.unread+' chưa đọc · '+d.priority+' ưu tiên':'Chưa có tin trong bộ lọc này.')+'</p>'+
  '<div class="m40groups">'+groups+'</div>'+(picks?'<h3>Nên xem trước</h3>'+picks:'')+
  '<footer><span>Dữ liệu mô phỏng trong thẻ này</span>'+button('listening/sources','Quản lý kênh Listening','Plug')+'</footer>';
 modal.showModal();
}
