// Employee Listening. All counts and linked excerpts come from the same offline snapshot.
// No platform login, external call, conversation scraping or message sending.
const listening37=(()=>{
 const names={zalo:'Zalo',viber:'Viber',whatsapp:'WhatsApp',messenger:'Messenger',telegram:'Telegram',teams:'Microsoft Teams'};
 const keys=Object.keys(names);
 const channelName=k=>names[k]||'Tất cả kênh';
 const sourceLabel=r=>r.channel==='zalo'?(r.account==='oa'?'Zalo OA':'Zalo cá nhân'):channelName(r.channel);
 const tabs={overview:'Tổng quan',groups:'Hội thoại',topics:'Chủ đề',focus:'Cần chú ý',promises:'Cam kết',leads:'Cơ hội'};
 const panels={...tabs,ask:'Hỏi AI',sources:'Nguồn kết nối',view:'Chi tiết nhóm',topic:'Chủ đề'};
 const tag={urgent:'Khẩn',watch:'Chú ý',normal:'Thông tin'};
 const filters={all:'Tất cả',urgent:'Khẩn',waiting:'Chờ trả lời',unseen:'Khẩn chưa xem',star:'Đã ghim',other:'Người khác hứa',mine:'Tôi đã hứa',normal:'Thông tin',missing:'Thiếu dữ liệu',todo:'Cần hành động',quiet:'Không có tin trong 24 giờ'};
 const rows=listeningRows37,byKey=id=>rows.find(r=>r.id===id);
 const readSet=k=>{const v=load34('ls37-'+k,[]);return new Set(Array.isArray(v)?v:[])};
 const muted=readSet('muted'),seen=readSet('seen'),pins=readSet('pins'),excluded=readSet('excluded');
 const enabled=r=>!!r&&!muted.has(r.channel)&&!excluded.has(r.id);
 const enabledRows=()=>rows.filter(enabled);
 const recent=(r,period)=>period==='7d'||r.age<1440;
 const notifyUrgent=()=>load34('ls37-urgent',true)!==false;
 const alerts=()=>!notifyUrgent()?0:rows.filter(r=>enabled(r)&&recent(r,'24h')&&r.priority==='urgent'&&!seen.has(r.id)).length;
 const levels={urgent:0,watch:1,normal:2};
 const rank=(a,b)=>levels[a.priority]-levels[b.priority]||(a.due||'99:99').localeCompare(b.due||'99:99')||Number(b.waiting)-Number(a.waiting)||a.age-b.age;
 const html=(cmd,inside,cl='',hint='')=>act('ls37:'+cmd,inside,cl,hint);
 const btn=(cmd,name,symbol='',cl='')=>button('ls37:'+cmd,name,symbol,cl);
 const uniq=a=>[...new Set(a)];
 const count=(list,key)=>list.filter(r=>r[key]).length;
 const shortlist=()=>rows.filter(r=>r.missing&&enabled(r));
 const lines=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[Đđ]/g,'d').toLowerCase().trim();
 const searchable=r=>lines([r.name,r.topic,r.summary,r.action,r.owner,sourceLabel(r),...r.messages.flat()].join(' '));
 const glyphs={
  zalo:'<path fill="#1769da" d="M5 1h14a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z"/><path fill="white" d="M4 6h15v2.7l-9.4 6.9H19V18H5v-2.7l9.2-6.8H4Z"/>',
  viber:'<rect x="1" y="1" width="22" height="22" rx="6.5" fill="#7654ba"/><path fill="white" d="M6 5.8c.9-.7 1.6-.5 2.1 0L10 8.6c.6.9-.1 1.4-1 2 .6 1.9 2.6 3.9 4.5 4.5.7-.9 1.2-1.7 2.1-1.1l2.7 1.9c.7.6.6 1.4-.2 2.1-1.4 1.4-2.4 1-4.7 0C10 16.6 7.6 14 6 10.5c-.9-2-1.2-3.5 0-4.7Z"/><path stroke="white" stroke-linecap="round" stroke-width="1.25" fill="none" d="M12 5c4.2.3 6.6 2.8 7 7m-7-4.5c2.5.2 4.3 2 4.5 4.5M12 10c1 0 2 1 2 2"/>',
  whatsapp:'<path fill="#15ad68" d="M12 1a11 11 0 1 1-5.3 20.6L1 23l1.5-5.6A11 11 0 0 1 12 1Z"/><path fill="white" d="M7 5.7c.5-.4 1.5-.5 1.9.3l1.3 3c.4.7-.3 1.3-1 2 .6 1.4 2.2 3 4.1 3.8l1.5-1.7c.4-.3 1.1 0 1.5.2l2 1.1c.6.4.5 1 .2 1.9-.4 1.2-2.1 2.3-4.2 1.6-3.3-1.1-6.6-4-8.1-7.1-1-2-.7-4 1-5.1Z"/>',
  messenger:'<path fill="#5769ea" d="M12 1C5.6 1 1 5.6 1 11.6c0 3.4 1.6 6.1 4.3 8.1L5.6 23l3.6-1.8c7.4 1.7 13.8-2.9 13.8-9.6C23 5.6 18.4 1 12 1Z"/><path fill="#fff" d="m4.5 15 6.1-6.7 3.2 2.4 5.6-3.3-6.1 6.8-3.1-2.4Z"/>',
  telegram:'<circle cx="12" cy="12" r="11" fill="#269fd7"/><path fill="#fff" d="m5 11.5 13-5c.6-.2.9 0 .8.8L16.5 18c-.1.7-.6.9-1.2.5L10 14.6c-.6-.4-.5-.7-.1-1.1L16 8.7l-7.7 4.4-3.2-1c-.5-.2-.6-.4-.1-.6Z"/>',
  teams:'<g fill="#7a82d7"><circle cx="14" cy="5.5" r="4"/><circle cx="21" cy="7" r="2.6"/><rect x="16" y="11" width="8" height="9" rx="4"/></g><path fill="#676ac6" d="M7 11h13v5a6.5 6.5 0 0 1-13 0Z"/><rect x=".5" y="6.5" width="14" height="14" rx="2" fill="#46479a"/><path fill="white" d="M3.5 9h8v2h-3v7h-2v-7h-3Z"/>'
 };
 const logo=k=>'<svg class="lsLogo" viewBox="0 0 24 24" role="img" aria-label="'+channelName(k)+'">'+glyphs[k]+'</svg>';
 const stack=list=>'<span class="lsStack">'+uniq(list.map(r=>r.channel)).map(logo).join('')+'</span>';
 let panel='overview',channel='',period='24h',filter='all',groupId='',topicId='',term='',question='',cursor=0,sort='rank',back=[],lastRoute='';
 const tracking=id=>enabled(byKey(id))&&!outputs44.taken(id);
 function channelSummary(){
  const active=enabledRows();
  return active.length+' nhóm trên '+uniq(active.map(r=>r.channel)).length+' kênh';
 }
 let account='';
 const included=r=>(!channel||r.channel===channel)&&(!account||r.account===account);
 const scoped=()=>enabledRows().filter(included);
 const inRange=()=>scoped().filter(r=>recent(r,period));
 const visibleMissing=()=>shortlist().filter(included);
 const rangeName=()=>period==='24h'?'24 giờ qua':'7 ngày qua';
 function path(){
  const p=new URLSearchParams();
  if(channel)p.set('c',channel);
  if(channel==='zalo'&&account)p.set('a',account);
  if(period!=='24h')p.set('p',period);
  if(filter!=='all')p.set('f',filter);
  if(sort==='latest')p.set('s',sort);
  if(cursor)p.set('n',cursor);
  return 'listening'+(panel==='overview'?'':'/'+panel)+(groupId?'/'+groupId:'')+(topicId?'/'+topicId:'')+(p.size?'?'+p:'');
 }
 function select(route){
  const [url,params='']=route.split('?'),[,key,id]=url.split('/'),p=new URLSearchParams(params);
  const next=Object.hasOwn(panels,key)?key:'overview';
  if(!['topic','view'].includes(next)&&!['topic','view'].includes(panel)&&next!==panel)term='';
  if(route==='listening')term='';
  panel=next;
  groupId=panel==='view'&&byKey(id)?id:'';
  topicId=panel==='topic'&&byKey(id)?id:'';
  if((panel==='view'&&!groupId)||(panel==='topic'&&!topicId))panel='groups';
  channel=keys.includes(p.get('c'))?p.get('c'):'';
  account=channel==='zalo'&&['oa','personal'].includes(p.get('a'))?p.get('a'):'';
  period=p.get('p')==='7d'?'7d':'24h';
  filter=choices[panel]?.includes(p.get('f'))?p.get('f'):'all';
  if(filter==='quiet')period='7d';
  sort=p.get('s')==='latest'?'latest':'rank';
  cursor=Math.max(0,Math.min(100,parseInt(p.get('n'),10)||0));
  if(groupId&&enabled(byKey(groupId))&&!seen.has(groupId))toggle(seen,'seen',groupId);
  if(!groupId&&!topicId)back=[];
  lastRoute=path();return lastRoute;
 }
 function navigate(key,options={}){
  const detail=['view','topic'].includes(key);
  if(detail&&page==='listening')back=[...back.slice(-12),lastRoute];
  if(!detail)term='';
  panel=key;filter=options.filter||'all';cursor=0;sort='rank';
  groupId=key==='view'?options.id:'';topicId=key==='topic'?options.id:'';
  if(options.channel!==undefined)channel=options.channel;
  if(options.period)period=options.period;
  go(path());
 }
 function repaint(){
  const el=byId('listening37');if(!el)return;
  lastRoute=path();
  if(location.hash!=='#'+lastRoute)history.replaceState(null,'','#'+lastRoute);
  el.innerHTML=content();
  menuView();
 }
 function toggle(set,k,value){
  const next=new Set(set);
  if(next.has(value))next.delete(value);else next.add(value);
  if(!save34('ls37-'+k,[...next]))return false;
  set.clear();next.forEach(v=>set.add(v));return true;
 }
 function coverage(){
  const active=scoped(),bad=visibleMissing(),all=rows.filter(included),n=all.length-active.length;
  const quiet=active.filter(r=>!r.missing&&!recent(r,'24h')).length;
  return '<div class="lsCoverage"><span>'+icon('Clock3')+'Mẫu lúc 10:00</span><span>'+num(active.length-bad.length)+'/'+num(all.length)+' nhóm đã cập nhật</span>'+
   (quiet&&period==='24h'&&panel!=='sources'?btn('quiet',quiet+' nhóm không có tin trong 24 giờ','','lsMuted'):'')+
   (bad.length?btn('missing',bad.length+' nhóm thiếu dữ liệu','WifiOff','lsWarn'):'')+
   (n?btn('tab:sources',n+' nhóm đang tắt','Pause','lsMuted'):'')+'</div>';
 }
 function head(){
  const sources=panel==='sources';
  const title=sources?'Nguồn kết nối':panel==='ask'?'Hỏi AI':'Listening';
  const nav=Object.entries(tabs).map(([k,v])=>'<button type="button" data-do="ls37:tab:'+k+'" aria-pressed="'+(panel===k)+'">'+v+'</button>').join('');
  return '<header class="lsHead"><div class="lsLine"><h1>'+(sources||panel==='ask'?btn('tab:overview','Listening','ArrowLeft','lsTertiary')+icon('ChevronRight'):'')+title+'</h1>'+
   '<div class="lsActions">'+(!sources?btn('tab:sources','Nguồn','Plug','lsBtn'):'')+
   (panel!=='ask'?btn('tab:ask','Hỏi AI','MessageCircleQuestion','lsBtn dark'):'')+'</div></div>'+
   coverage()+'</header>'+
   (sources?'':'<div class="lsBar">'+(panel==='ask'?'<b>Phạm vi câu hỏi</b>':'<nav aria-label="Nội dung Listening">'+nav+'</nav>')+
    '<label class="lsTime">'+icon('CalendarDays')+'<select id="lsTime37" aria-label="Thời gian tổng hợp"><option value="24h">24 giờ qua</option><option value="7d"'+(period==='7d'?' selected':'')+'>7 ngày qua</option></select>'+icon('ChevronDown')+'</label></div>'+channels());
 }
 function channels(){
  const pick=(k,name)=>'<button type="button" data-do="ls37:channel:'+(k||'all')+'" aria-pressed="'+(channel===k)+'" aria-label="'+esc(name)+'">'+
   (k?logo(k):icon('Layers'))+'<span>'+esc(name)+'</span>'+(k&&muted.has(k)?icon('Pause'):'')+'</button>';
  const selector=channel==='zalo'?'<div class="lsFlags" role="group" aria-label="Loại tài khoản Zalo">'+
   [['','Tất cả Zalo'],['oa','Zalo OA'],['personal','Zalo cá nhân']].map(([id,label])=>'<button type="button" data-do="ls37:account:'+(id||'all')+'" aria-pressed="'+(account===id)+'">'+label+'</button>').join('')+'</div>':'';
  return '<div class="lsChips" role="group" aria-label="Kênh hội thoại">'+pick('','Tất cả')+keys.map(k=>pick(k,k==='teams'?'Teams':channelName(k))).join('')+'</div>'+selector;
 }
 function metrics(list){
  const values=[['groups','Nhóm có tin',list.length,'#5973cc'],['urgent','Khẩn cấp',list.filter(r=>r.priority==='urgent').length,'#d36141'],
    ['waiting','Chờ phản hồi',count(list,'waiting'),'#c18a22'],['promises','Cam kết',count(list,'promise'),'#8657c3'],['leads','Cơ hội',count(list,'opportunity'),'#189878']];
  return '<section class="lsMetrics">'+values.map(([k,l,n,color])=>html('stat:'+k,'<span><i style="background:'+color+'"></i>'+l+'</span><strong>'+num(n)+'</strong>','',l+' · '+n+' nhóm')).join('')+'</section>';
 }
 function grouped(list){
  const map=new Map();
  for(const r of list){if(!map.has(r.topic))map.set(r.topic,[]);map.get(r.topic).push(r)}
  return [...map.values()].sort((a,b)=>levels[a[0].priority]-levels[b[0].priority]||uniq(b.map(v=>v.channel)).length-uniq(a.map(v=>v.channel)).length||rank(a[0],b[0]));
 }
 const stamp=r=>r.messages.at(-1)?.[0]||'';
 // Hộp thư points to a thread, not a second copy of every message. Only
 // explicit saves persist IDs. Muted sources are never returned to the reader.
 const savedMail=readSet('inbox');
 const autoMail=()=>load34('ls37-autoMail',true)!==false;
 const mailId=r=>r.id==='binh-minh'?'zalo-binh-minh':'ls-'+r.id;
 function mailReason(r,automatic){
  if(savedMail.has(r.id))return 'Minh đã lưu hội thoại';
  if(!automatic||!recent(r,'24h')||r.missing||!r.action)return '';
  if(r.owner==='Minh'){
   if(r.promise==='mine')return 'Minh đã hẹn phản hồi';
   if(r.waiting)return 'Đang chờ Minh trả lời';
   if(r.priority==='urgent'||r.due)return 'Minh được giao việc';
  }
  // Some incoming commitments are general team updates. Only include a
  // promise addressed to Minh, never a task simply assigned to a colleague.
  if(r.promise==='other'&&r.due&&(/\bMinh\b/u.test(r.action)||
   r.messages.some(([,author,text])=>author===r.owner&&/\bMinh\b/u.test(text)))){
   return r.owner+' đã hẹn gửi thông tin cho Minh';
  }
  return '';
 }
 function mailItems(){
  const automatic=autoMail(),items=[];
  for(const r of enabledRows()){
   if(r.id==='binh-minh')continue; // Already shared as the original quotation thread.
   const why=mailReason(r,automatic);
   if(!why)continue;
   const channelLabel=sourceLabel(r),other=r.owner&&r.owner!=='Minh';
   const due=r.promiseDue||r.due;
   const subject=r.action?(other?r.owner+' · ':'')+r.action:r.topic;
   const next=r.missing?'Kiểm tra lại hội thoại vì còn thiếu tin.':
    !r.action?'Xem lại nội dung đã lưu.':other?'Theo dõi phản hồi từ '+r.owner:r.promiseText||r.action;
   items.push({
    id:mailId(r),source:'listening',channel:r.channel,channelLabel,sender:r.name+' · '+channelLabel,
    subject,text:r.summary,time:stamp(r),age:r.age,priority:r.priority==='urgent',why,owner:r.owner,due,next,
    task:listenWork37.task(r)?.id||'',threadId:r.id,excerpts:r.messages,
    origin:'ls37:open:'+r.id,originLabel:'Mở hội thoại gốc',
    keywords:[r.topic,r.name,channelLabel,r.owner,why,due,...r.messages.flat()].join(' ')
   });
  }
  return items.sort((a,b)=>a.age-b.age);
 }
 function mailButton(r){
  const included=r.id==='binh-minh'||mailReason(r,autoMail());
  return btn('mail:'+r.id,included?'Mở trong Hộp thư':'Lưu vào Hộp thư','Inbox','lsBtn');
 }
 function topicRow(list){
  const r=list[0],n=uniq(list.map(a=>a.channel)).length;
  return html('topic:'+r.id,'<span class="lsTopicTitle"><b>'+esc(r.topic)+'</b>'+
   '<small>'+list.length+' nhóm · '+n+' kênh</small></span>'+stack(list)+icon('ChevronRight'),'lsTopic');
 }
 const status=r=>outputs44.taken(r.id)?'<span class="lsTag watch">Đã tiếp quản</span>':r.missing?'<span class="lsTag missing">'+icon('WifiOff')+'Thiếu tin</span>':'<span class="lsTag '+r.priority+'">'+(r.priority==='normal'&&r.promise?'Cam kết':tag[r.priority])+'</span>';
 function groupRow(r,i,mode='list'){
  const seenIt=seen.has(r.id),pinned=pins.has(r.id);
  const right=mode==='brief'&&r.due?r.due:stamp(r);
  const source=mode==='ask'?'<span class="lsCite">'+(i+1)+'</span>':'';
  const showPromise=panel==='promises'||r.isPromise;
  const showTask=showPromise||panel==='focus'||panel==='leads';
  const meta=mode==='brief'?r.action||r.summary:showTask&&r.action?(showPromise&&r.promiseText||r.action):r.summary;
  const info=mode==='brief'?r.name+(r.owner?' · '+r.owner:''):sourceLabel(r)+(r.owner?' · '+r.owner:'')+(r.due?(showPromise?' · Đã hẹn ':r.promiseDue?' · Trình Lan trước ':' · Hạn ')+(showPromise&&r.promiseDue||r.due):'');
  const detail=mode==='brief'?'<b>'+esc(meta)+'</b><small>'+esc(info)+'</small>':
   '<b>'+esc(r.name)+'</b><span>'+esc(meta)+'</span><small>'+esc(info)+'</small>';
  return html('open:'+r.id,source+'<span class="lsBadge '+r.channel+'">'+logo(r.channel)+'</span>'+
   '<span class="lsBody">'+detail+'</span><span class="lsRight">'+status(r)+
   '<small>'+(pinned?icon('Pin'):'')+(seenIt?icon('CheckCheck'):'')+(mode==='brief'&&r.due?'Hạn ':'')+esc(right)+'</small></span>'+icon('ChevronRight'),
   'lsRow '+mode+(seenIt?' read':'')+(r.missing?' gap37':''),sourceLabel(r)+' · '+r.name+' · '+meta);
 }
 const empty=(text='Không có nhóm phù hợp.')=>'<div class="lsEmpty">'+icon('SearchX')+'<p>'+esc(text)+'</p>'+btn('clear','Xem tất cả nhóm','RotateCcw','lsBtn')+'</div>';
 function overview(list){
  const focus=list.filter(r=>r.priority!=='normal'||r.waiting);
  const multi=grouped(list).filter(a=>uniq(a.map(r=>r.channel)).length>1);
  const selected=(focus.length?focus:list).slice(0,6);
  const n=list.reduce((s,r)=>s+r.volume,0);
  const subtitle=period==='24h'?num(n)+' tin mẫu trong '+num(list.length)+' nhóm':num(list.length)+' nhóm có tin trong 7 ngày';
  const head=(title,code,label)=>'<div class="lsLine lsSub"><h2>'+title+'</h2>'+html('tab:'+code,label+icon('ArrowUpRight'),'lsText')+'</div>';
  return metrics(list)+(!list.length?empty(channel&&muted.has(channel)?'Kênh này đang tắt trong Listening.':'Chưa có dữ liệu trong khoảng này.'):'<div class="lsOverview">'+
   '<section class="lsPanel">'+head(focus.length?'Cần xem trước':'Mới cập nhật',focus.length?'focus':'groups','Xem tất cả')+
   selected.map((r,i)=>groupRow(r,i,'brief')).join('')+'</section>'+
   '<div class="lsAside"><section class="lsPanel">'+head(period==='24h'?'Tin theo kênh':'Nhóm theo kênh','groups','Hội thoại')+
    '<p class="lsCap">'+subtitle+'</p>'+histogram(list)+'</section>'+
    (multi.length?'<section class="lsPanel">'+head('Chủ đề đa kênh','topics','Tất cả')+multi.slice(0,4).map(topicRow).join('')+'</section>':'')+
   '</div></div>')+
   (list.length?'<section class="lsPanel lsRecent">'+head('Các nhóm vừa cập nhật','groups','Xem hội thoại')+
    [...list].sort((a,b)=>a.age-b.age).slice(0,5).map((r,i)=>groupRow(r,i)).join('')+'</section>':'');
 }
 function histogram(list){
  const values=keys.filter(k=>!channel||k===channel).map(k=>{
   const ls=list.filter(r=>r.channel===k);
   return [k,ls.length,period==='24h'?ls.reduce((s,r)=>s+r.volume,0):ls.length];
  });
  const max=Math.max(1,...values.map(v=>v[2]));
  return '<div class="lsBars">'+values.map(([k,n,v])=>html('browse:'+k,logo(k)+'<span>'+(k==='teams'?'Teams':channelName(k))+'</span><span class="lsBarChart"><i class="'+k+'" style="width:'+Math.round(100*v/max)+'%"></i></span><b>'+num(v)+'</b>','',channelName(k)+' · '+n+' nhóm có tin · '+(period==='24h'?num(v)+' tin':'7 ngày'))).join('')+'</div>';
 }

 const matches={
  all:()=>true,urgent:r=>r.priority==='urgent',unseen:r=>r.priority==='urgent'&&!seen.has(r.id),
  waiting:r=>r.waiting,star:r=>pins.has(r.id),mine:r=>r.promise==='mine',other:r=>r.promise==='other',
  normal:r=>!r.action&&!r.missing,missing:r=>r.missing,todo:r=>!!r.action,quiet:r=>!r.missing&&!recent(r,'24h')
 };
 const choices={
  groups:['all','todo','normal','star','missing','quiet'],focus:['all','urgent','unseen','waiting'],
  promises:['all','mine','other'],leads:['all','waiting','urgent'],topics:['all']
 };
 const pagesize=16;
 function paged(data,fn){
  const pages=Math.ceil(data.length/pagesize);
  cursor=Math.max(0,Math.min(cursor,pages-1));
  const start=cursor*pagesize;
  return data.slice(start,start+pagesize).map((item,i)=>fn(item,start+i)).join('')+
   (pages>1?'<div class="lsPages">'+(cursor?btn('page:'+(cursor-1),'Trước','ChevronLeft','lsBtn'):'')+
    '<span>Trang '+(cursor+1)+' / '+pages+'</span>'+(cursor+1<pages?html('page:'+(cursor+1),'Tiếp'+icon('ChevronRight'),'lsBtn'):'')+'</div>':'');
 }
 function results(list){
  const base=list.filter(r=>{
   if(panel==='focus')return r.priority!=='normal'||r.waiting;
   if(panel==='leads')return r.opportunity;
   if(panel==='promises')return r.promise;
   return true;
  });
  const words=lines(term).split(/\s+/).filter(Boolean);
  const selected=base.filter(r=>matches[filter](r)&&(!words.length||words.every(t=>searchable(r).includes(t))));
  if(panel==='promises')selected.sort((a,b)=>(a.promiseDue||a.due||'99:99').localeCompare(b.promiseDue||b.due||'99:99'));
  if(sort==='latest')selected.sort((a,b)=>a.age-b.age);
  const topics=panel==='topics',items=topics?grouped(selected):selected;
  if(topics&&sort==='latest')items.sort((a,b)=>a[0].age-b[0].age);
  const text=topics?items.length+' chủ đề · '+selected.length+' nhóm':items.length+' nhóm';
  return '<div class="lsLine lsSub"><h2>'+tabs[panel]+'</h2><span class="lsCap" role="status">'+text+'</span></div>'+
   (items.length?paged(items,topics?topicRow:groupRow):empty(channel&&muted.has(channel)?'Kênh này đang tắt trong Listening.':undefined));
 }
 function listPanel(list){
  const kinds=choices[panel].filter(k=>k!=='quiet'||period==='7d');
  const flags=kinds.length>1?'<div class="lsFlags">'+kinds.map(k=>'<button type="button" data-do="ls37:filter:'+k+'" aria-pressed="'+(filter===k)+'">'+filters[k]+'</button>').join('')+'</div>':'';
  return '<div class="lsSearch"><label>'+icon('Search')+'<input type="search" id="lsFind37" placeholder="Tìm nhóm, dự án, người gửi hoặc nội dung…" aria-label="Tìm trong hội thoại" value="'+esc(term)+'"></label>'+
   '<label class="lsTime">'+icon('ArrowUpDown')+'<select id="lsSort37" aria-label="Sắp xếp"><option value="rank">'+(panel==='promises'?'Giờ hẹn':'Ưu tiên')+'</option><option value="latest"'+(sort==='latest'?' selected':'')+'>Mới nhất</option></select>'+icon('ChevronDown')+'</label></div>'+flags+
   '<section id="lsResult37" class="lsPanel">'+results(list)+'</section>';
 }
 function backLink(){
  return '<div class="lsCrumbs">'+btn('back','Quay lại','ArrowLeft','lsTertiary')+icon('ChevronRight')+'Listening</div>';
 }
 function topicDetail(){
  const target=byKey(topicId);
  if(!enabled(target))return backLink()+empty('Nhóm đại diện đang tắt trong Listening.');
  const list=enabledRows().filter(r=>r.topic===target.topic&&recent(r,period)).sort(rank);
  return backLink()+'<div class="lsLine"><h1>'+esc(target.topic)+'</h1>'+stack(list)+'</div>'+
   '<p class="lsIntro">'+list.length+' nhóm trên '+uniq(list.map(r=>r.channel)).length+' kênh · '+rangeName()+' · Dữ liệu mẫu lúc 10:00</p>'+
   (list.some(r=>r.missing)?'<p class="lsAlert">Có nhóm thiếu dữ liệu. Bản tổng hợp chỉ gồm những tin đã nhận.</p>':'')+
   '<section class="lsPanel"><div class="lsLine lsSub"><h2>Trao đổi theo nhóm</h2>'+btn('asktopic:'+topicId,'Hỏi về chủ đề','MessageCircleQuestion','lsText')+'</div>'+
   (list.length?list.map((r,i)=>groupRow(r,i)).join(''):empty())+'</section>';
 }
 function detail(){
  const r=byKey(groupId);
  if(!enabled(r))return backLink()+'<p class="lsIntro">Nhóm này đang tắt trong Listening.</p>'+btn('tab:sources','Quản lý nguồn','Plug','lsBtn');
  const related=enabledRows().filter(v=>v.id!==r.id&&v.topic===r.topic&&recent(v,period)).sort(rank);
  const pinned=pins.has(r.id);
  const detail=[r.owner,r.due?(r.id==='binh-minh'?'Hạn trình nội bộ ':'Hạn ')+r.due:'',r.promise==='mine'?'Tôi đã hứa':r.promise==='other'?'Người khác đã hứa':'',r.waiting?'Chờ phản hồi':'',r.opportunity?'Cơ hội kinh doanh':''].filter(Boolean);
  const turns=r.messages.map(([time,sender,text])=>'<li><div><b>'+esc(sender)+'</b><small>'+esc(time)+'</small></div><p>'+esc(text)+'</p></li>').join('');
  return backLink()+'<div class="lsLine"><h1>'+logo(r.channel)+esc(r.name)+'</h1><div class="lsActions">'+mailButton(r)+btn('pin:'+r.id,pinned?'Bỏ ghim':'Ghim',pinned?'PinOff':'Pin','lsBtn')+'</div></div>'+
   '<p class="lsIntro">'+sourceLabel(r)+' · '+esc(r.topic)+' · Tin gần nhất '+esc(stamp(r))+' · Dữ liệu mẫu</p>'+
   (r.missing?'<p class="lsAlert">'+icon('WifiOff')+'Chưa nhận đủ tin từ nhóm. Kiểm tra lại tại nguồn trước khi chốt công việc.</p>':'')+
   '<div class="lsDetail"><div><section class="lsPanel lsBlock"><div class="lsLine"><h2>Tóm tắt nhóm</h2>'+status(r)+'</div>'+
    '<p>'+esc(r.summary)+'</p>'+(r.action?'<div class="lsNext"><b>'+esc(r.action)+'</b><small>'+esc(detail.join(' · '))+'</small></div>':'')+
    listenWork37.controls(r)+'</section>'+outputs44.thread(r)+
   '<section class="lsPanel lsBlock"><div class="lsLine"><h2>Trích đoạn hội thoại</h2><small>'+r.messages.length+' tin mẫu</small></div><ol class="lsTimeline">'+turns+'</ol></section></div>'+
   '<aside><section class="lsPanel"><div class="lsSub"><h2>Cùng chủ đề</h2></div>'+
    (related.length?related.map((v,i)=>groupRow(v,i)).join(''):'<p class="lsCap">Chưa có nhóm liên quan trong '+rangeName().toLowerCase()+'.</p>')+
    '</section><div class="lsActions">'+btn('topic:'+r.id,'Mở chủ đề','Layers','lsText')+btn('exclude:'+r.id,'Tắt theo dõi','Pause','lsTertiary')+'</div></aside></div>';
 }
 function sources(){
  const list=rows.filter(r=>excluded.has(r.id));
  const sources=keys.map(k=>{
   const off=muted.has(k),all=rows.filter(r=>r.channel===k),active=all.filter(enabled),bad=active.filter(r=>r.missing);
   const info=off?'Đã tắt · '+all.length+' nhóm':active.length+'/'+all.length+' nhóm theo dõi · '+active.filter(r=>r.volume).length+' nhóm có tin trong 24 giờ';
   return '<div class="lsSource"><span class="lsBadge '+k+'">'+logo(k)+'</span><div class="lsBody"><b>'+channelName(k)+'</b><small>'+info+'</small></div>'+
    (bad.length?btn('gap:'+k,bad.length+' nhóm thiếu tin','WifiOff','lsWarn'):'')+
    '<button type="button" class="lsSwitch" role="switch" aria-label="Theo dõi '+channelName(k)+'" aria-checked="'+!off+'" data-do="ls37:mute:'+k+'"><i></i></button></div>';
  }).join('');
  return '<p class="lsIntro">Chọn kênh đưa vào bản tổng hợp và Hỏi AI. Chỉ dùng nhóm công việc giả lập. Các lựa chọn được lưu trong thẻ trình duyệt này.</p>'+
   '<section class="lsPanel"><div class="lsSource">'+icon('Bell')+'<div class="lsBody"><b>Chủ động nhắc việc khẩn</b><small>Hiện số nhóm khẩn chưa xem ở Hôm nay và menu. Khi tắt, Minh vẫn có thể hỏi hoặc mở từng nhóm.</small></div><button type="button" class="lsSwitch" role="switch" aria-label="Chủ động nhắc việc khẩn" aria-checked="'+notifyUrgent()+'" data-do="ls37:notify"><i></i></button></div>'+
   '<div class="lsSource">'+icon('Inbox')+'<div class="lsBody"><b>Tự đưa tin liên quan vào Hộp thư</b><small>Chọn yêu cầu và cam kết liên quan trực tiếp đến Minh trong 24 giờ qua. Khi tắt, Minh vẫn có thể lưu từng hội thoại.</small></div><button type="button" class="lsSwitch" role="switch" aria-label="Tự đưa tin liên quan vào Hộp thư" aria-checked="'+autoMail()+'" data-do="ls37:autoMail"><i></i></button></div></section>'+
   '<section class="lsPanel"><div class="lsSub"><h2>Kênh công việc</h2></div>'+sources+'</section>'+
   (list.length?'<section class="lsPanel"><div class="lsSub"><h2>Nhóm tạm tắt</h2></div>'+list.map(r=>'<div class="lsSource">'+logo(r.channel)+'<div class="lsBody">'+esc(r.name)+'</div>'+btn('exclude:'+r.id,'Theo dõi lại','Play','lsBtn')+'</div>').join('')+'</section>':'')+
   '<p class="lsIntro">Tắt theo dõi sẽ ẩn hội thoại trong Listening và Hộp thư. Khi bật lại, tin đã lưu sẽ hiện lại. Công việc đã tạo và bản tin Zalo Bình Minh đã chia sẻ riêng vẫn được giữ.</p>';
 }
 const examples=['Các nhóm Bình Minh đang bàn gì?','Ai đang chờ Minh báo giá?','Việc gì khẩn trên Viber và WhatsApp?','Hôm nay tôi đã hứa gì?','Ai đã hứa với tôi?','Nhóm nào chưa đồng bộ?'];
 function askView(list){
  const result=question&&queryListening37(question,list);
  const form='<form id="lsAsk37">'+icon('MessageCircleQuestion')+'<input name="q" value="'+esc(question)+'" aria-label="Hỏi về các nhóm" placeholder="Hỏi về nhóm, công việc, khách hàng…" maxlength="360" required autocomplete="off"><button type="submit" class="lsBtn dark" aria-label="Gửi câu hỏi">'+icon('ArrowUp')+'</button></form>';
  return '<section class="lsPanel lsBlock"><h2>Hỏi về '+list.length+' nhóm có tin</h2>'+form+
   '<div class="lsExamples">'+examples.map((s,i)=>btn('example:'+i,s)).join('')+'</div><small>Tra cứu mô phỏng trên tin mẫu trong phạm vi đã chọn. Không gửi tin ra ngoài.</small></section>'+
   (result?'<section class="lsPanel lsAnswer"><div class="lsBlock" aria-live="polite"><h2>'+esc(result.title)+'</h2><p>'+esc(result.answer)+'</p></div>'+
     (result.items.length?'<div class="lsSub"><h2>Nguồn hội thoại</h2></div>'+paged(result.items,(r,i)=>groupRow(r,i,'ask')):'')+'</section>':'');
 }
 function recognize(q){
  if(!(page==='ask'||page.startsWith('chat/')||page==='listening'||!byId('assist34').hidden))return false;
  if(/\b(tao|dinh ky|tu dong|gui tin|lap bao gia|soan|quy trinh|moi sang|moi ngay|giao viec)\b/.test(q))return false;
  return /\b(nhom nao|cac nhom|tung nhom|listening|kenh nao|viber|what ?s? ?app|telegram|messenger|teams|za ?lo|cac kenh)\b/.test(q)&&
   /\b(tom tat|tong hop|nhom nao|kenh nao|dang cho|nhac|ai dang|da hua|hoi thoai|tin nhan|khan|ban gi|noi gi|co gi moi|bao gia|thieu tin)\b/.test(q);
 }
 function ask(text){
  question=text.trim().slice(0,360);
  navigate('ask',{channel:'',period:/\b(7 ngay|tuan qua|hom qua)\b/.test(clean28(text))?'7d':'24h'});
 }
 function content(){
  if(panel==='view')return detail();
  if(panel==='topic')return topicDetail();
  const list=inRange().sort(rank);
  return head()+(panel==='sources'?sources():panel==='overview'?overview(list):panel==='ask'?askView(list):listPanel(list));
 }
 function view(){return '<div id="listening37">'+content()+'</div>'}
 function action(cmd){
  const [,key,v]=cmd.split(':'),r=byKey(v);
  if(key==='tab'&&Object.hasOwn(panels,v)){
   if(v==='sources')return navigate(v,{channel:''});
   if(v==='ask')question='';
   navigate(v);
   if(v==='ask')byId('lsAsk37')?.elements.q.focus({preventScroll:true});
   return;
  }
  if(key==='channel'&&(keys.includes(v)||v==='all')){
   channel=v==='all'?'':v;account='';cursor=0;return repaint();
  }
  if(key==='account'&&channel==='zalo'&&['oa','personal','all'].includes(v)){
   account=v==='all'?'':v;cursor=0;return repaint();
  }
  if(key==='browse'&&keys.includes(v))return navigate('groups',{channel:v});
  if(key==='stat'){
   if(['urgent','waiting'].includes(v))return navigate('focus',{filter:v});
   if(['promises','leads','groups'].includes(v))return navigate(v);
  }
  if(key==='filter'&&choices[panel]?.includes(v)){filter=v;cursor=0;return repaint()}
  if(key==='page'){
   cursor=Number(v)||0;repaint();
   (byId('lsResult37')||byId('listening37').querySelector('.lsAnswer'))?.scrollIntoView({block:'start'});
   return;
  }
  if(key==='quiet')return navigate('groups',{filter:'quiet',period:'7d'});
  if(key==='missing'||key==='gap')return navigate('groups',{filter:'missing',channel:keys.includes(v)?v:channel,period:'7d'});
  if(key==='clear')return navigate('groups',{channel:'',period:'7d'});
  if(key==='back')return go(back.pop()||'listening/groups?p=7d');
  if(key==='open'&&r){
   if(page!=='listening'){back=[];channel='';term='';period='7d'}
   return navigate('view',{id:v});
  }
  if(key==='topic'&&r)return navigate('topic',{id:v,channel:''});
  if(key==='asktopic'&&enabled(r)){question='Tóm tắt '+r.topic;return navigate('ask',{channel:''})}
  if(key==='pin'&&enabled(r)){toggle(pins,'pins',v);return repaint()}
  if(key==='mail'&&enabled(r)){
   if(r.id==='binh-minh'||mailReason(r,autoMail()))return go('inbox/'+mailId(r));
   if(!toggle(savedMail,'inbox',v))return;
   syncMail40();repaint();notice('Đã lưu hội thoại vào Hộp thư.');
   return;
  }
  if(key==='autoMail'){
   if(save34('ls37-autoMail',!autoMail())){syncMail40();repaint()}
   return;
  }
  if(key==='notify'){if(save34('ls37-urgent',!notifyUrgent()))repaint();return}
  if(key==='mute'&&keys.includes(v)){if(toggle(muted,'muted',v))syncMail40();return repaint()}
  if(key==='exclude'&&r){
   if(!toggle(excluded,'excluded',v))return;
   syncMail40();
   if(panel==='view')return navigate('sources',{channel:''});
   return repaint();
  }
  if(key==='example'&&examples[v]){question=examples[v];cursor=0;return repaint()}
 }
 document.addEventListener('change',e=>{
  if(e.target.id==='lsTime37'){
   period=e.target.value==='7d'?'7d':'24h';
   if(filter==='quiet'&&period==='24h')filter='all';
  }
  else if(e.target.id==='lsSort37')sort=e.target.value==='latest'?'latest':'rank';
  else return;
  cursor=0;repaint();
 });
 document.addEventListener('input',e=>{
  if(e.target.id!=='lsFind37')return;
  term=e.target.value;cursor=0;
  byId('lsResult37').innerHTML=results(inRange().sort(rank));
  lastRoute=path();
  if(location.hash!=='#'+lastRoute)history.replaceState(null,'','#'+lastRoute);
 });
 document.addEventListener('submit',e=>{
  if(e.target.id!=='lsAsk37')return;
  e.preventDefault();question=e.target.elements.q.value.trim();cursor=0;repaint();
 });
 return {select,view,action,alerts,enabled,tracking,channelSummary,channelName,sourceLabel,recognize,ask,mailItems,logo};
})();
