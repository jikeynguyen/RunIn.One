// References only. Every screen resolves the source again for the acting role.
const learn45=(()=>{
 const manager=()=>preview34&&['lead','ceo'].includes(role34());
 const today=()=>day28().slice(0,10);
 const later=n=>new Date(Date.parse(today())+n*86400000).toISOString().slice(0,10);
 const date=s=>s?s.split('-').reverse().join('/'):'';
 const currentDoc=(id,role=role34())=>{
  const d=api45.doc(id,role);
  return d&&d.version!=null&&d.sections?.some(s=>s.text?.trim())&&
   !['error','failed','processing','pending','unreadable','importing'].includes(d.status)?d:null;
 };
 const canShare=d=>!!d&&d.tracking?.status!=='Cần xác minh'&&['dept','org','project','public'].includes(d.scope)&&
  ['lead','staff'].every(role=>{
   const x=currentDoc(d.id,role);
   return x&&x.scope===d.scope&&String(x.version)===String(d.version);
  });
 const key='learn45-courses';
 const uiKey=()=>'learn45-view-'+role34();
 const ui=()=>api45.get(uiKey(),{tab:manager()?'manage':'mine'});
 const versionOk=(r,d)=>String(r.version)===String(d.version);
 const fresh=()=>({read:[],attempts:[]});
 const record=(d,owner,phase)=>({id:'L-'+unique28(),source:d.id,version:d.version,owner,phase,progress:fresh()});
 function courses(){
  const list=api45.get(key,null);
  if(list)return list;
  const d=currentDoc('travel','staff'),seed=[];
  if(canShare(d))seed.push({...record(d,'lead','assigned'),id:'L-DEMO',sample:true,due:later(3)});
  // Store the initial version only once, including before the learner first opens it.
  if(seed.length)api45.put(key,seed);
  return seed;
 }
 function resolve(r){
  if(!r||r.retired)return null;
  const d=currentDoc(r.source);
  if(!d)return null;
  if(r.phase==='assigned')return (manager()||role34()==='staff')&&canShare(d)?d:null;
  if(r.owner===role34())return d;
  return manager()&&['review','approved'].includes(r.phase)&&canShare(d)?d:null;
 }
 function show(state,message=''){
  if(!api45.put(uiKey(),state))return notice('Chưa lưu được vị trí học.');
  go('learning');
  if(message)notice(message);
 }
 function commit(list,state,message){
  if(!api45.put(key,list))return notice('Chưa lưu được thay đổi. Kiểm tra dung lượng thẻ trình duyệt.');
  show(state,message);
 }
 function start(docId){
  const d=currentDoc(docId);
  if(!d)return notice('Cần tài liệu đọc được và còn quyền truy cập để lập bài học.');
  const list=courses(),owner=role34();
  let r=list.find(x=>x.owner===owner&&x.source===d.id&&versionOk(x,d)&&!upcoming(x)&&!x.retired);
  if(!r){
   for(const old of list)if(old.owner===owner&&old.source===d.id&&!versionOk(old,d)&&!upcoming(old))old.retired=true;
   r=record(d,owner,'draft');list.unshift(r);
  }
  commit(list,{tab:'draft',id:r.id,mode:'plan'});
 }
 const parts=d=>d.sections.map((s,i)=>({i,title:s.heading||'Mục '+(i+1),text:s.text?.trim()})).filter(s=>s.text);
 const mark=(r,d)=>r.progress.passed?'Đã đạt':r.progress.read.length===parts(d).length?'Đã xác nhận đọc':r.progress.read.length?'Đang học':r.progress.opened?'Đã mở':'Chưa mở';
 const percent=(r,d)=>r.progress.passed?100:Math.floor(100*r.progress.read.length/(parts(d).length+1));
 const deadline=r=>r.due?(r.due<today()&&!r.progress.passed?'Quá hạn từ ':'Hạn ')+date(r.due):'Tự học';
 const upcoming=r=>r.phase==='assigned'||r.phase==='self';
 const study=r=>r.phase==='assigned'?role34()==='staff':r.phase==='self'&&r.owner===role34();
 const phaseName=r=>({draft:'Bản nháp',review:'Chờ duyệt',approved:'Chờ giao',assigned:'Đã giao',self:'Tự học'})[r.phase];
 function pending(){
  const result=[];
  for(const r of courses()){
   const d=resolve(r);
   if(!d)continue;
   const stale=!versionOk(r,d),needsManager=manager()&&canShare(d)&&(['review','approved'].includes(r.phase)||r.phase==='assigned'&&stale);
   if(!needsManager&&(!study(r)||r.progress.passed||stale&&r.phase==='assigned'))continue;
   const detail=stale?'Có bản mới · Xem lại bài học':needsManager?phaseName(r):
    [r.reminded?'Quản lý nhắc học':'',mark(r,d),deadline(r)].filter(Boolean).join(' · ');
   result.push({id:r.id,title:d.title,detail,action:'learn45:open:'+r.id});
  }
  return result;
 }
 const btn=(cmd,text,symbol='',cl='')=>button('learn45:'+esc(cmd),text,symbol,cl);
 const primary=(cmd,text,symbol='ArrowRight')=>btn(cmd,text,symbol,'lPrime');
 const chip=(s,tone='')=>'<span class="lChip '+tone+'">'+esc(s)+'</span>';
 const bar=(a,b)=>'<div class="lBar">'+a+b+'</div>';
 const actions=s=>'<div class="lActions">'+s+'</div>';
 const info=(s,warn=false)=>'<p class="lCall'+(warn?' lWarm':'')+'">'+esc(s)+'</p>';
 const source=(r,d,index=0)=>actions(btn('source:'+r.id+':'+index,'Mở tài liệu gốc','ArrowUpRight','lQuiet')+
  '<small>'+esc(d.title)+' · '+esc(d.version)+'</small>');
 const line=(cmd,ic,title,detail,tail='',progress='')=>act('learn45:'+cmd,
  '<span class="lMark">'+icon(ic)+'</span><span class="lCopy"><b>'+esc(title)+'</b><small>'+esc(detail)+'</small>'+progress+'</span>'+tail+icon('ChevronRight'),'lRow');
 const meter=(n,label)=>'<progress max="100" value="'+n+'" aria-label="'+esc(label)+'"></progress>';
 const empty=s=>'<div class="lEmpty">'+esc(s)+'</div>';
 const short=(s,n=180)=>s.length>n?s.slice(0,n).trimEnd()+'…':s;

 // A small extractive question bank. Numeric options come only from this version.
 function bank(d){
  const sections=parts(d),out=[];
  function add(i,text,answer,others,why=''){
   const choices=[...new Set(others)].filter(s=>s&&s!==answer).slice(0,2);
   if(!choices.length)return;
   const right=(out.length+text.length+1)%(choices.length+1);
   choices.splice(right,0,answer);
   out.push({i,text,right,choices,why});
  }
  const amounts=s=>s.match(/\b\d{1,3}(?:[., ]\d{3})+(?=\s*(?:đồng|đ|VND|₫))/gi)||[];
  const money=[...new Set(sections.flatMap(s=>amounts(s.text)))];
  for(const s of sections){
   if(out.length>=3)break;
   const amount=amounts(s.text)[0];
   if(amount&&money.length>1){
    const at=s.text.indexOf(amount),end=at+amount.length;
    const left=s.text.slice(0,at).split(/[.!?\n]\s*/).at(-1);
    const right=s.text.slice(end).split(/(?<=[.!?])\s+|\n/)[0];
    const phrase=(left.length>90?'…'+left.slice(-90).replace(/^\S*\s/,''):left)+amount+short(right,90);
    add(s.i,'Điền số tiền theo mục “'+s.title+'” vào chỗ trống. “'+phrase.replace(amount,'_____')+'”',amount,money);
   }else if(sections.length>1&&sections.filter(t=>t.text.includes(short(s.text,120).replace(/…$/,''))).length===1){
    add(s.i,'Đoạn “'+short(s.text,120)+'” nằm ở mục nào?',s.title,sections.map(t=>t.title));
   }
  }
  if(!out.length){
   const s=sections[0],phrase=short(s.text,120);
   add(s.i,'Câu nào trích đúng nội dung mục “'+s.title+'”?',phrase,['Tài liệu chưa có nội dung ở mục này.','Chỉ có tên mục và số phiên bản.']);
  }
  add(sections[0].i,'Đồng nghiệp gửi một bản cũ của “'+d.title+'”. Bạn sẽ làm gì trước khi áp dụng?',
   'Mở nguồn gốc, đối chiếu phiên bản và ngày áp dụng.',['Dùng ngay bản được chuyển tiếp.','Chỉ so sánh tên tệp.'],
   'Bài tập tình huống về kiểm tra nguồn. Khi hai bản khác nhau, cần xác minh với người phụ trách.');
  return out;
 }
 function overview(u,list){
  const tabs=[['mine','Lộ trình của tôi'],['draft','Bài tôi tạo'],...(manager()?[['manage','Quản lý đào tạo']]:[])];
  const tab=tabs.some(([id])=>u.tab===id)?u.tab:'mine';
  const all=list.map(r=>({r,d:resolve(r)})).filter(x=>x.d);
  const groups={mine:all.filter(({r})=>study(r)),draft:all.filter(({r})=>r.owner===role34()&&r.phase!=='assigned'),
   manage:all.filter(({r,d})=>['assigned','review','approved'].includes(r.phase)&&canShare(d))};
  const rows=groups[tab],done=rows.filter(({r,d})=>r.progress.passed&&versionOk(r,d)).length;
  const nav='<nav class="lTabs" aria-label="Danh sách bài học">'+tabs.map(([id,name])=>'<button type="button" data-do="learn45:tab:'+id+'" aria-pressed="'+(id===tab)+'">'+name+' <span>'+groups[id].length+'</span></button>').join('')+'</nav>';
  const hero=tab!=='mine'||!rows.length?'':'<div class="lHero"><div><h2>'+esc(roles34[role34()])+'</h2><p>'+rows.filter(({r,d})=>r.phase==='assigned'&&(!r.progress.passed||!versionOk(r,d))).length+' bài bắt buộc chưa hoàn thành</p></div><div class="lRing"><b>'+done+' / '+rows.length+' bài đạt</b>'+meter(Math.round(100*done/rows.length),'Tỷ lệ hoàn thành')+'</div></div>';
  const items=rows.map(({r,d})=>{
   const live=versionOk(r,d),learning=upcoming(r)&&live;
   const status=!live?'Có bản mới':learning?mark(r,d):phaseName(r);
   const desc=[r.sample?'Bài mẫu DEMO':r.phase==='assigned'?'Nhân viên kinh doanh':phaseName(r),r.version,
    r.due?deadline(r):'',r.reminded&&!r.progress.passed?'Đã nhắc học':'',learning&&r.progress.attempts.length?'Điểm '+r.progress.attempts.at(-1).score+'/100':''].filter(Boolean);
   return line('open:'+r.id,learning&&r.progress.passed?'Award':r.phase==='assigned'?'BookMarked':'BookOpen',d.title,desc.join(' · '),
    chip(status,!live||r.phase==='review'?'lWarm':learning&&r.progress.passed?'lGood':''),learning?meter(percent(r,d),d.title):'');
  }).join('');
  const suggested=tab==='mine'?(role34()==='staff'?['robot','sales','it']:['it','travel']).map(id=>currentDoc(id))
   .filter(d=>d&&!rows.some(({r})=>r.source===d.id&&versionOk(r,d))).map(d=>
    line('start:'+d.id,'BookOpenText',d.title,d.issuer+' · '+parts(d).length+' mục · v'+d.version,chip('Tự học'))).join(''):'';
  return nav+hero+'<section class="lPanel"><h2>'+({mine:'Bài học của bạn',draft:'Từ tài liệu của bạn',manage:'Nhóm nhân viên kinh doanh'})[tab]+'</h2>'+
   '<div class="lList">'+(items||empty(tab==='manage'?'Chưa có bài chờ duyệt hoặc đã giao.':'Chọn tài liệu bạn được đọc để bắt đầu một bài học.'))+'</div></section>'+
   (suggested?'<section class="lPanel"><h2>Gợi ý theo vị trí</h2><div class="lList">'+suggested+'</div></section>':'');
 }
 function picker(){
  const docs=api45.docs().filter(d=>currentDoc(d.id));
  return '<section class="lPanel"><h2>Chọn tài liệu để tạo bài học</h2><p>Trợ lý đào tạo đề xuất từng mục đọc và câu hỏi từ phiên bản hiện tại.</p><div class="lList">'+
   (docs.map(d=>line('start:'+encodeURIComponent(d.id),'FileText',d.title,d.version+' · '+parts(d).length+' mục',chip(canShare(d)?'Có thể trình duyệt':'Chỉ tự học'))).join('')||empty('Chưa có tài liệu đọc được.'))+'</div></section>';
 }
 function questions(r,d){
  return '<details><summary>'+icon('ClipboardList')+' Xem câu hỏi và đáp án đề xuất</summary><div class="lStack">'+bank(d).map((q,i)=>
   '<div><b>'+(i+1)+'. '+esc(q.text)+'</b>'+q.choices.map((v,j)=>'<p>'+(j===q.right?'✓ ':'· ')+esc(v)+'</p>').join('')+
   btn('source:'+r.id+':'+q.i,'Đối chiếu nguồn','FileSearch','lQuiet')+'</div>').join('')+'</div></details>';
 }
 function plan(r,d){
  const share=canShare(d),lead=manager(),own=r.owner===role34(),draft=r.phase==='draft';
  let controls='',message='';
  if(draft&&own){
   controls=primary('self:'+r.id,'Bắt đầu tự học','BookOpen');
   if(share&&preview34)controls+=btn('submit:'+r.id,lead?'Chuyển sang bước duyệt':'Trình quản lý duyệt','Send');
   message=share&&preview34?'Chỉ giao cho nhóm sau khi quản lý duyệt nội dung.':'Chỉ dùng để tự học. Bài này không được giao cho nhóm.';
  }else if(r.phase==='review'){
   message='Kiểm tra từng mục đọc, câu hỏi và đáp án trước khi duyệt.';
   if(lead&&share)controls=primary('approve:'+r.id,'Duyệt nội dung','ClipboardCheck')+btn('back:'+r.id,'Trả về nháp','RotateCcw');
  }else if(r.phase==='approved'){
   message='Nội dung đã duyệt. Giao bài sẽ tạo mục cần học trong Hôm nay của nhân viên.';
   if(lead&&share)controls='<label>Hạn hoàn thành <input type="date" id="lDue45" min="'+today()+'" value="'+later(7)+'"></label>'+primary('assign:'+r.id,'Giao cho nhân viên kinh doanh','Users');
  }
  const partsList=parts(d);
  return '<div class="lGrid"><article class="lPanel lStack">'+bar('<h2>'+esc(d.title)+'</h2>',chip(phaseName(r)))+source(r,d)+
   '<h3>Giáo trình đề xuất</h3>'+partsList.map((s,i)=>'<details><summary>'+(i+1)+'. '+esc(s.title)+'</summary><p class="lQuote">'+esc(s.text)+'</p>'+
    btn('source:'+r.id+':'+s.i,'Xem mục gốc','ArrowUpRight','lQuiet')+'</details>').join('')+questions(r,d)+'</article>'+
   '<aside class="lPanel lStack"><h2>Trợ lý đào tạo</h2><p>'+partsList.length+' mục đọc · '+bank(d).length+' câu hỏi · Đạt từ 80/100 điểm</p>'+
   (d.tracking?.status==='Cần xác minh'?info('Nguồn chưa được xác minh. Chỉ dùng để tham khảo.',true):'')+
   info(message)+actions(controls)+'</aside></div>';
 }
 function report(r,d){
  const p=r.progress;
  return '<section class="lPanel lStack">'+bar('<h2>'+esc(d.title)+'</h2>',chip('Đã giao','lGood'))+source(r,d)+
   '<p>Nhân viên kinh doanh · '+deadline(r)+' · 1 người học trong bản mô phỏng</p>'+
   bar('<h3>Nguyễn Minh</h3>',chip(mark(r,d),p.passed?'lGood':''))+meter(percent(r,d),'Tiến độ của Minh')+
   '<p>'+p.read.length+'/'+parts(d).length+' mục đã đọc · '+p.attempts.length+' lần kiểm tra'+(p.attempts.length?' · '+p.attempts.at(-1).score+'/100 điểm':'')+'</p>'+
   (p.attempts.map((t,i)=>'<small>Lần '+(i+1)+' · '+format28(t.at)+' · '+t.score+'/100</small>').join(''))+
   (r.reminded?info('Đã nhắc trong Hôm nay của Minh lúc '+format28(r.reminded)+'.'):'')+
   (!p.passed&&!r.reminded?actions(btn('remind:'+r.id,'Nhắc học trong Hôm nay','Bell')):'')+questions(r,d)+'</section>';
 }
 function answer(d,r,query){
  if(!query)return '';
  const words=[...new Set(clean28(query).split(' ').filter(s=>s.length>1&&!['bao','nhieu','the','nao','duoc','khong','cua','cho','theo','trong','toi','la','can'].includes(s)))];
  const matches=parts(d).map(s=>{
   const text=' '+clean28(s.title+' '+s.text)+' ';
   return {...s,hits:words.filter(w=>text.includes(' '+w+' ')).length};
  }).filter(s=>s.hits>0).sort((a,b)=>b.hits-a.hits);
  if(!matches.length)return info('Chưa tìm thấy căn cứ trong bài này. Thử từ khóa khác hoặc mở tài liệu gốc.',true);
  const m=matches[0];
  return '<div class="lStack"><small>Đoạn liên quan · '+esc(m.title)+'</small><p class="lQuote">'+esc(short(m.text,600))+'</p>'+
   btn('source:'+r.id+':'+m.i,'Đọc đoạn gốc','FileSearch','lQuiet')+'</div>';
 }
 function lesson(r,d,u){
  const p=r.progress,ss=parts(d),s=ss.find(x=>x.i===u.index)||ss[0],all=p.read.length===ss.length;
  const read=p.read.includes(s.i),next=ss.find(x=>!p.read.includes(x.i));
  const heading=bar('<h2>'+esc(d.title)+'</h2>',chip(mark(r,d),p.passed?'lGood':''));
  const aside='<aside class="lPanel lStack">'+bar('<h3>Tiến độ học</h3>',chip(percent(r,d)+'%'))+meter(percent(r,d),'Tiến độ học')+
   '<small>'+p.read.length+'/'+ss.length+' mục đã xác nhận đọc · '+deadline(r)+'</small>'+
   '<div class="lOutline">'+ss.map((sec,i)=>'<button type="button" data-do="learn45:read:'+r.id+':'+sec.i+'"'+
    (sec.i===s.i?' aria-current="step"':'')+(p.read.includes(sec.i)?' class="read"':'')+'>'+icon(p.read.includes(sec.i)?'CircleCheck':'Circle')+esc((i+1)+'. '+sec.title)+'</button>').join('')+'</div>'+
   (all?btn('quiz:'+r.id,p.passed?'Xem kết quả':'Làm bài kiểm tra','ClipboardCheck','lSoft'):'<small>Xác nhận đọc đủ các mục để mở bài kiểm tra.</small>')+
   (p.attempts.length?'<small>Điểm gần nhất · '+p.attempts.at(-1).score+'/100</small>':'')+'</aside>';
  const forward=read?(all?primary('quiz:'+r.id,p.passed?'Xem kết quả':'Làm bài kiểm tra'):primary('read:'+r.id+':'+next.i,'Đọc mục tiếp theo')):
   primary('confirm:'+r.id+':'+s.i,'Xác nhận đã đọc','Check');
  return '<div class="lGrid"><div class="lStack"><article class="lPanel lStack">'+heading+
   '<small>'+esc(d.issuer||'Tài liệu của tôi')+' · Phiên bản '+esc(d.version)+(d.tracking?.effective?' · Hiệu lực '+esc(d.tracking.effective):'')+'</small>'+
   (d.tracking?.status==='Cần xác minh'?info('Nguồn tham khảo chưa được xác minh. Cần đối chiếu bản gốc trước khi áp dụng.',true):'')+
   (r.reminded&&!p.passed?info('Trưởng phòng đã nhắc hoàn thành bài học này.'): '')+
   '<h3>'+esc(s.title)+'</h3><p class="lQuote">'+esc(s.text)+'</p>'+
   bar(btn('source:'+r.id+':'+s.i,'Mở mục gốc','ArrowUpRight','lQuiet'),forward)+'</article>'+
   '<section class="lPanel lStack"><h3>'+icon('Bot')+' Hỏi trong bài học</h3><div class="lForm">'+
   '<input type="search" id="lQuery45" maxlength="180" aria-label="Câu hỏi trong bài" placeholder="Nhập từ khóa hoặc câu hỏi về tài liệu">'+
   actions(btn('ask:'+r.id,'Tìm đoạn trả lời','Search','lSoft'))+'</div><div role="status" id="lAnswer45"></div></section></div>'+aside+'</div>';
 }
 function quiz(r,d,result){
  const qs=bank(d),attempt=result&&r.progress.attempts.at(-1);
  const heading=attempt?bar('<h2>Kết quả · '+attempt.score+'/100 điểm</h2>',chip(attempt.score>=80?'Đã đạt':'Cần học lại',attempt.score>=80?'lGood':'lWarm')):
   bar('<h2>Kiểm tra cuối bài</h2>',chip(qs.length+' câu'));
  return '<section class="lPanel lStack">'+heading+'<p>'+esc(d.title)+' · '+esc(d.version)+' · Đạt từ 80/100 điểm</p>'+
   qs.map((q,i)=>'<fieldset><legend>'+(i+1)+'. '+esc(q.text)+'</legend>'+q.choices.map((text,j)=>{
    const checked=attempt&&attempt.answers[i]===j;
    const cl=attempt?(q.right===j?' lRight':checked?' lWrong':''):'';
    return '<label class="lAnswer'+cl+'"><input type="radio" name="lQ45-'+i+'" value="'+j+'"'+(checked?' checked':'')+(attempt?' disabled':'')+'><span>'+esc(text)+'</span>'+
     (attempt&&q.right===j?icon('CircleCheck'):'')+'</label>';
   }).join('')+(attempt?'<small>'+(attempt.answers[i]===q.right?'Đúng':'Chưa đúng')+' · '+esc(q.why||d.sections[q.i].heading||'Mục '+(q.i+1))+'</small>'+
    btn('source:'+r.id+':'+q.i,'Đối chiếu nguồn','FileSearch','lQuiet'):'')+'</fieldset>').join('')+
   actions(btn('read:'+r.id+':'+parts(d)[0].i,'Ôn bài','BookOpen')+
    (attempt?r.progress.passed?primary('tab:mine','Về lộ trình','Check'):primary('retry:'+r.id,'Làm lại','RotateCcw'):primary('grade:'+r.id,'Nộp bài','ClipboardCheck')))+'</section>';
 }
 function content(u,list){
  if(u.mode==='pick')return picker();
  if(!u.id)return overview(u,list);
  const r=list.find(x=>x.id===u.id),d=resolve(r);
  if(!d)return info('Bài học không còn khả dụng hoặc bạn đã mất quyền đọc nguồn.',true);
  if(!versionOk(r,d))return '<section class="lPanel lStack">'+info('Nguồn đã đổi từ bản '+r.version+' sang '+d.version+'. Kết quả trước đây chỉ áp dụng cho bản đã học.',true)+
   (r.phase==='assigned'&&!manager()?'<p>Chờ quản lý duyệt và giao bản mới.</p>':actions(primary('start:'+encodeURIComponent(d.id),'Đề xuất bài từ bản mới','RefreshCw')))+'</section>';
  if(!upcoming(r))return plan(r,d);
  if(!study(r))return report(r,d);
  if(!r.progress.opened||u.mode==='plan')return '<section class="lPanel">'+bar('<h2>'+esc(d.title)+'</h2>',primary('open:'+r.id,'Mở bài học'))+'</section>';
  if(['quiz','result'].includes(u.mode)&&r.progress.read.length===parts(d).length)return quiz(r,d,u.mode==='result'||r.progress.passed);
  return lesson(r,d,u);
 }
 function view(){
  const u=ui(),detail=u.id||u.mode==='pick';
  return '<section id="learn45"><header><h1>Học tập &amp; đào tạo</h1>'+actions(detail?btn('tab:'+(u.tab||'mine'),'Danh sách bài học','ArrowLeft'):
   (preview34?button('suite:account',roles34[role34()],'UserRound','lQuiet'):'')+primary('pick','Tạo bài từ tài liệu','BookPlus'))+'</header>'+
   content(u,courses())+'<p class="lFoot">'+icon('ShieldCheck')+' Bài học và điểm số mô phỏng trong thẻ này. Các ví dụ DEMO chỉ dùng để thực hành.</p></section>';
 }
 function action(cmd){
  const [,op,id,arg]=cmd.split(':'),u=ui();
  if(op==='tab')return show({tab:id});
  if(op==='pick')return show({tab:u.tab,mode:'pick'});
  if(op==='start')return start(decodeURIComponent(id));
  const list=courses(),r=list.find(x=>x.id===id),d=resolve(r);
  if(!d)return show({tab:u.tab},'Không thể truy cập bài học hoặc tài liệu gốc.');
  const ss=parts(d),p=r.progress,lead=manager(),own=r.owner===role34(),all=ss.length===p.read.length;
  const tab=study(r)?'mine':lead&&r.phase!=='draft'?'manage':'draft';
  const save=(mode='',message='',index)=>commit(list,{tab,id,mode,index},message);
  if(op==='open'){
   if(!versionOk(r,d)||!study(r))return show({tab,id});
   if(!p.opened)p.opened=Date.now();
   return save(p.passed?'result':'read','',(ss.find(s=>!p.read.includes(s.i))||ss[0]).i);
  }
  if(u.id!==id||!versionOk(r,d))return show({tab,id},'Kiểm tra lại phiên bản trước khi tiếp tục.');
  const sec=ss.find(s=>s.i===Number(arg));
  if(op==='source'&&sec)return api45.open(d.id,sec.i);
  if(op==='self'&&own&&r.phase==='draft'){
   const previous=list.find(x=>!x.retired&&x.phase==='self'&&x.owner===role34()&&x.source===d.id);
   if(previous&&versionOk(previous,d))return action('learn45:open:'+previous.id);
   if(previous)previous.retired=true;
   r.phase='self';p.opened=Date.now();
   return commit(list,{tab:'mine',id,mode:'read',index:ss[0].i});
  }
  if(op==='submit'&&preview34&&own&&r.phase==='draft'&&canShare(d)){
   r.phase='review';
   return commit(list,{tab:lead?'manage':'draft',id},'Đang chờ quản lý duyệt nội dung.');
  }
  if(lead&&canShare(d)){
   if(op==='approve'&&r.phase==='review'){
    r.phase='approved';r.approvedBy=role34();r.approvedAt=Date.now();
    return save('plan','Đã duyệt nội dung. Chọn hạn trước khi giao.');
   }
   if(op==='back'&&r.phase==='review'){r.phase='draft';return commit(list,{tab:'manage'},'Đã trả về bản nháp của người tạo.')}
   if(op==='assign'&&r.phase==='approved'&&r.approvedBy){
    const due=byId('lDue45')?.value;
    if(!due||!byId('lDue45').checkValidity()||due<today())return notice('Hãy chọn hạn hoàn thành từ hôm nay.');
    const old=list.filter(x=>!x.retired&&x.phase==='assigned'&&x.source===d.id);
    if(old.some(x=>!x.sample&&versionOk(x,d)))return notice('Nhóm đã được giao đúng phiên bản này.');
    for(const x of old){
     if(x.sample&&versionOk(x,d))r.progress=x.progress;
     x.retired=true;
    }
    r.phase='assigned';r.due=due;r.assignedAt=Date.now();r.assignedBy=role34();
    return save('report','Đã giao trong Hôm nay của nhân viên kinh doanh.');
   }
   if(op==='remind'&&r.phase==='assigned'&&!p.passed&&!r.reminded){
    r.reminded=Date.now();return save('report','Đã thêm lời nhắc vào bài đang chờ học.');
   }
  }
  if(!study(r)||!p.opened)return;
  if(op==='read'&&sec)return show({tab,id,mode:'read',index:sec.i});
  if(op==='ask'){
   const input=byId('lQuery45'),out=byId('lAnswer45');
   if(!input||!out)return;
   const text=input.value.trim();
   if(!text)return input.focus();
   security45.lookup('knowledge');
   out.innerHTML=answer(d,r,text);
   return;
  }
  if(op==='confirm'&&sec&&u.mode==='read'&&u.index===sec.i){
   if(!p.read.includes(sec.i))p.read.push(sec.i);
   const next=ss.find(s=>!p.read.includes(s.i));
   return save('read',next?'Đã xác nhận đọc mục này.':'Đã xác nhận đọc đủ các mục.',next?.i??sec.i);
  }
  if(!all)return;
  if(op==='quiz'||op==='retry')return show({tab,id,mode:p.passed?'result':'quiz'});
  if(op==='grade'&&u.mode==='quiz'&&!p.passed){
   const qs=bank(d),answers=qs.map((q,i)=>Number(document.querySelector('#learn45 input[name="lQ45-'+i+'"]:checked')?.value));
   const missing=answers.findIndex((a,i)=>!Number.isInteger(a)||!qs[i].choices[a]);
   if(missing>=0){document.querySelector('#learn45 input[name="lQ45-'+missing+'"]')?.focus();return notice('Chọn câu trả lời cho câu '+(missing+1)+'.')}
   const score=Math.round(100*qs.filter((q,i)=>answers[i]===q.right).length/qs.length);
   p.attempts.push({answers,score,at:Date.now()});p.passed=score>=80;
   return save('result');
  }
 }
 return {view,action,start,pending};
})();
