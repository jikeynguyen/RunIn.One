// Personal collections contain references. Every render and every answer rechecks the sources.
const knowledge45=(()=>{
 const scopes={all:'Tất cả',mine:'Cá nhân',org:'Doanh nghiệp',dept:'Phòng ban',project:'Dự án',public:'Công khai'};
 const defaults=[
  ['personal','Tài liệu cá nhân','Tra cứu tài liệu riêng đã nhập trong thẻ này.','Folder','violet'],
  ['company','Quy định & chính sách','Tra định mức, thủ tục và thẩm quyền trước khi trình.','BookMarked','blue'],
  ['training','Đào tạo nhân viên','Ôn lại cách tư vấn sản phẩm và thao tác nội bộ.','GraduationCap','violet'],
  ['project','Hồ sơ dự án STEM','Đối chiếu kết quả khảo sát và danh mục đề xuất.','FolderKanban','gold'],
  ['public','Văn bản tham khảo','Theo dõi hướng dẫn theo lĩnh vực và địa bàn.','Landmark','mint']
 ];
 const key=k=>'knowledge-'+role34()+'-'+k;
 const read=k=>api45.get(key(k),[]), write=(k,v)=>api45.put(key(k),v);
 const owned=()=>read('sets');
 const sets=()=>[...defaults.map(([id,title,desc,symbol,tone])=>({id,title,desc,symbol,tone})),...owned()];
 const personal=set=>!!set?.ids||set?.id==='personal';
 function items(set,docs=api45.docs()){
  const refs=new Set([...(set.ids||[]),...(personal(set)?sync46.ids(set.id):[])]);
  return docs.filter(d=>refs.has(d.id)||!set.ids&&set.id===d.collection);
 }
 const collections=()=>{
  const docs=api45.docs();
  return sets().map(set=>({...set,docs:items(set,docs)})).filter(set=>set.docs.length||personal(set));
 };
 const setBy=id=>sets().find(set=>set.id===id);
 const ctl=(op,t,i='',c='')=>button('kb45:'+op,t,i,c);
 const actionLink=(op,html,c='',title='')=>act('kb45:'+op,html,c,title);
 const label=d=>scopes[d.scope]+' · v'+d.version;
 const mark=(symbol,tone='blue')=>'<i class="km45 '+tone+'">'+icon(symbol)+'</i>';
 const empty=msg=>'<div class="ke45">'+icon('FileSearch')+esc(msg)+'</div>';
 const frame=html=>'<section id="kb45">'+html+'</section>';
 const star=d=>read('stars').includes(d.id);
 const status=d=>d.tracking?.status||'Sẵn sàng';
 const caution=d=>status(d)==='Cần xác minh'?'Chưa xác minh nguồn gốc và hiệu lực.':status(d)==='Sắp hiệu lực'?'Chưa áp dụng · Dự kiến '+d.tracking.effective:'';
 const badgeDoc=d=>'<span class="kbadge46 '+(caution(d)?'warn':d.tracking?'info':'')+'">'+esc(status(d))+'</span>';
 const fileMark=d=>['xlsx','tsv','csv'].includes(d.fileInfo?.format)?mark('FileSpreadsheet','mint'):
  mark(({mine:'FileText',org:'FileCheck2',project:'FolderKanban',dept:'BookOpenText',public:'Landmark'})[d.scope]||'FileText',
   ({mine:'violet',project:'gold',public:'mint',dept:'teal'})[d.scope]||'blue');
 const starBtn=d=>actionLink('star:'+d.id,icon(star(d)?'BookmarkCheck':'Bookmark'),'kicon46 kghost45'+(star(d)?' on':''),(star(d)?'Bỏ đánh dấu ':'Đánh dấu ')+d.title);
 const heading=(title,sub,actions='',avatar='')=>'<header class="ktitle46"><div class="kidentity46">'+avatar+'<div><h1>'+esc(title)+'</h1>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div></div><div class="ka45">'+actions+'</div></header>';
 const option=(id,title,current)=>'<option value="'+esc(id)+'"'+(id===current?' selected':'')+'>'+esc(title)+'</option>';
 const options=(id,title,choices,current)=>'<select id="'+id+'" aria-label="'+title+'">'+Object.entries(choices).map(([id,t])=>option(id,t,current)).join('')+'</select>';
 const foot='<p class="kfoot45">'+icon('ShieldCheck')+'Bản thử tại máy · Tệp cá nhân chỉ lưu trong phiên của thẻ này.</p>';
 const choicesFor=id=>owned().some(c=>c.id===id);
 let s;
 function init(){
  s={role:role34(),screen:'home',filter:'all',term:'',active:'',set:'',selected:[],index:0,query:'',answer:null,
    sort:'date',status:'all',picked:[],tab:'files',mode:'body',draft:'',history:null};
 }
 function state(){if(!s||s.role!==role34())init();return s}
 function matches(d){
  const term=compact(s.term);
  return !term||compact([d.title,d.issuer,...d.sections.map(p=>p.heading+' '+p.text)].join(' ')).includes(term);
 }
 function tabs(kb){
  const choices=kb?scopes:{...scopes,star:'Đã đánh dấu',trash:'Thùng rác'};
  return '<nav class="ktabs46" aria-label="Phạm vi tài liệu">'+Object.entries(choices).map(([id,name])=>'<button type="button" data-do="kb45:filter:'+id+'" aria-pressed="'+(id===s.filter)+'">'+(id==='star'?icon('Bookmark'):id==='trash'?icon('Trash2'):'')+name+'</button>').join('')+'</nav>';
 }
 const find=kb=>'<label class="kfind45">'+icon('Search')+'<input type="search" aria-label="Tìm trong tài liệu" id="kterm45" placeholder="'+(kb?'Tìm bộ hoặc tài liệu…':'Tìm theo tên, nội dung, nguồn…')+'" maxlength="100" value="'+esc(s.term)+'"></label>';
 function cards(){
  const rows=collections().map(set=>{
   const own=personal(set),docs=set.docs;
   if(s.filter!=='all'&&!(s.filter==='mine'&&own)&&!docs.some(d=>d.scope===s.filter))return '';
   if(s.term&&!docs.some(matches)&&!compact(set.title+' '+set.desc).includes(compact(s.term)))return '';
   const tags=own?'Chỉ mình tôi':[...new Set(docs.map(d=>scopes[d.scope]))].join(' · ');
   const updates=docs.filter(d=>caution(d)).length;
   const info=updates?'<span class="kattention46">'+icon('CircleAlert')+updates+' cần lưu ý</span>':own?'<span>'+icon('LockKeyhole')+'Riêng tư</span>':'<span>'+icon('Users')+'Dùng chung</span>';
   return actionLink('set:'+set.id,'<div class="ka45">'+mark(set.symbol,set.tone)+'<small>'+esc(tags)+'</small>'+icon('ChevronRight')+'</div><b>'+esc(set.title)+'</b><p>'+esc(set.desc)+'</p><span>'+icon('Files')+docs.length+' tài liệu'+info+'</span>','kcard45');
  }).join('');
  return rows?'<div class="kcards45">'+rows+'</div>':empty('Chưa có bộ tri thức phù hợp. Hãy đổi phạm vi hoặc từ khóa.');
 }
 function fileList(){
  const trash=s.filter==='trash';
  const group=setBy(s.set);
  const docs=group?items(group):trash?api45.files().filter(d=>d.trashed&&d.owner===role34()&&security45.policy(d.level).read):
   api45.docs().filter(d=>s.filter==='all'||s.filter===d.scope||s.filter==='star'&&star(d));
  const date=d=>{
   const m=d.date?.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
   return m?Number(m[3])*10000+Number(m[2])*100+Number(m[1]):0;
  };
  return docs.filter(d=>matches(d)&&(trash||s.status==='all'||status(d)===s.status)).sort((a,b)=>
   s.sort==='title'?a.title.localeCompare(b.title,'vi'):s.sort==='parts'?b.sections.length-a.sections.length:date(b)-date(a));
 }
 const checkDoc=(d,group)=>'<input type="checkbox" data-kpick46="'+d.id+'" aria-label="Chọn '+esc(d.title)+'" '+((group?s.selected:s.picked).includes(d.id)?'checked':'')+'>';
 function listed(){
  const list=fileList(),group=!!s.set,trash=s.filter==='trash';
  if(!list.length)return empty(trash?'Thùng rác trống.':'Chưa có tài liệu phù hợp. Hãy thử đổi bộ lọc hoặc thêm tài liệu.');
  const chosen=group?s.selected:s.picked;
  const head=trash?'<span></span>':'<input id="kselect46" type="checkbox" aria-label="Chọn tất cả tài liệu đang hiển thị" '+(list.every(d=>chosen.includes(d.id))?'checked':'')+'>';
  return '<div class="ktable46"><div class="ktr46 kth46">'+head+'<span>Tài liệu · '+list.length+'</span><span class="kowner46">Nguồn</span><span class="kdate46">Cập nhật</span><span>Trạng thái</span><span></span></div>'+
   list.map(d=>'<div class="ktr46 '+(chosen.includes(d.id)&&!trash?'checked':'')+'">'+(trash?'<span></span>':checkDoc(d,group))+
    actionLink(trash?'restore:'+d.id:'read:'+d.id,fileMark(d)+'<span><b>'+esc(d.title)+'</b><small>'+esc(label(d))+' · '+d.sections.length+' đoạn</small></span>','kdoc45')+
    '<span class="kowner46">'+esc(d.issuer)+'</span><span class="kdate46">'+esc(d.date?.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0]||d.date||'')+'</span>'+
    (trash?'<span>Đã xóa</span>'+actionLink('restore:'+d.id,icon('RotateCcw'),'kicon46 kghost45','Khôi phục '+d.title):badgeDoc(d)+starBtn(d))+'</div>').join('')+'</div>';
 }
 function tools(){
  const trash=s.filter==='trash';
  const picks=s.picked.filter(id=>api45.doc(id));
  const bulk=!s.set&&picks.length&&!trash?'<div class="kbulk46"><b>Đã chọn '+picks.length+'</b>'+ctl('add','Thêm vào bộ','FolderInput')+ctl('picked','Tra cứu','Search')+ctl('clear','Bỏ chọn','','kghost45')+'</div>':'';
  return '<div class="ktools46">'+find(false)+'<div class="ka45">'+(trash?'':options('kstate46','Lọc trạng thái',{'all':'Mọi trạng thái','Sẵn sàng':'Sẵn sàng','Đã cập nhật':'Đã cập nhật','Sắp hiệu lực':'Sắp hiệu lực','Cần xác minh':'Cần xác minh'},s.status))+
   options('ksort46','Sắp xếp',{date:'Mới nhất',title:'Tên A – Z',parts:'Nhiều đoạn nhất'},s.sort)+'</div></div>'+bulk+'<div id="kresults45">'+listed()+'</div>';
 }
 function home(){
  const kb=page==='knowledge',docs=api45.docs();
  const actions=kb?ctl('import','Nhập tài liệu','Upload')+ctl('new','Tạo bộ tri thức','Plus','kprimary45'):
   button('knowledge','Kho tri thức','BookOpen')+ctl('import','Nhập tài liệu','Upload','kprimary45');
  const head=heading(kb?'Kho tri thức':'Tài liệu',kb?'Tra cứu theo bộ và chọn nguồn cho từng Agent.':docs.length+' tài liệu · '+docs.filter(d=>star(d)).length+' đã đánh dấu',actions);
  if(!kb)return head+tabs(false)+tools()+'<details class="kold45"><summary>'+icon('Archive')+'Báo giá, kết quả Agent và tài liệu dự án đã lưu</summary>'+documents()+'</details>'+foot;
  const changes=docs.filter(d=>d.tracking);
  return head+'<div class="kbar46">'+tabs(true)+find(true)+'</div><div id="kresults45">'+cards()+'</div>'+
    '<div class="klinks45">'+ctl('ask','Hỏi từ tài liệu','MessageCircle','kprimary45')+button('watch','Theo dõi văn bản','Bell')+button('learning','Học tập & đào tạo','GraduationCap')+ctl('notes','Ghi chú đã lưu','NotebookPen')+'</div>'+
    (changes.length?'<h2>Tài liệu có cập nhật</h2>'+changes.map(d=>actionLink('read:'+d.id,icon('FileClock')+'<span>'+esc(d.title)+'</span><small>v'+esc(d.version)+'</small>'+badgeDoc(d)+icon('ChevronRight'),'kline45')).join(''):'')+foot;
 }
 function begin(screen,extra={}){
  s={...s,screen,previous:{...s,from:page},...extra};
  paint();window.scrollTo(0,0);
 }
 function backButton(title='Quay lại'){
  return ctl('back',title,'ArrowLeft','kghost45 kback46');
 }
 function back(){
  if(!s.previous){init();return go(page)}
  s=s.previous;
  if(s.screen==='set')reconcile();
  go(s.from||page);
 }
 function editor(){
  const upload=s.screen==='import',edit=setBy(s.edit),choices=owned();
  const text=upload?'Nhập tài liệu':edit?'Chỉnh bộ tri thức':'Tạo bộ tri thức';
  const body=upload?ingest46.fields()+
   '<label>Lưu vào<select id="kdest45">'+option('','Tài liệu cá nhân',s.set)+choices.map(c=>option(c.id,'Tài liệu cá nhân và '+c.title,s.set)).join('')+'</select></label>':
   '<label>Mô tả<input id="kdesc45" maxlength="150" value="'+esc(edit?.desc||'')+'" placeholder="Dùng bộ này để làm gì?"></label>'+
   '<fieldset><legend>Tài liệu tham chiếu</legend>'+api45.docs().map(d=>'<label class="kcheck45"><input type="checkbox" value="'+d.id+'" '+((edit?.ids||s.seed||[]).includes(d.id)?'checked':'')+'>'+esc(d.title)+'<small>'+esc(label(d))+'</small></label>').join('')+'</fieldset>'+
   '<small>Có thể để trống và thêm nguồn đồng bộ sau. Các tài liệu đồng bộ được quản lý ở tab Nguồn đồng bộ.</small>';
  return backButton()+'<div class="kform45">'+heading(text,'')+
   '<p>'+icon('ShieldCheck')+' Chỉ mình tôi · '+(upload?'Dữ liệu lưu trong thẻ hiện tại. Chỉ nhập tài liệu dùng thử.':'Thêm tài liệu vào bộ riêng giữ nguyên quyền của bản gốc.')+'</p>'+
   '<label>Tên '+(upload?'tài liệu':'bộ tri thức')+'<input id="ktitle45" maxlength="100" required value="'+esc(edit?.title||'')+'" placeholder="'+(upload?'Nhập tên hoặc chọn tệp bên dưới':'Ví dụ, Hồ sơ STEM Quảng Ninh')+'"></label>'+body+
   '<div class="ka45">'+ctl('back','Hủy')+ctl('save',upload?'Lưu tài liệu':'Lưu bộ tri thức','Check','kprimary45')+'</div></div>';
 }
 function addDialog(){
  const docs=api45.docs().filter(d=>s.seed.includes(d.id));
  return backButton()+'<div class="kform45">'+heading('Thêm vào bộ tri thức',docs.length+' tài liệu · Giữ nguyên quyền của bản gốc')+
   '<div class="kadding46">'+docs.map(d=>'<p>'+icon('FileText')+' '+esc(d.title)+' · v'+esc(d.version)+'</p>').join('')+'</div>'+
   '<h3>Chọn bộ cá nhân</h3>'+owned().map(c=>{
    const available=items(c),added=docs.every(d=>available.some(a=>a.id===d.id));
    return actionLink('attach:'+c.id,icon('Folder')+'<span>'+esc(c.title)+'</span><small>'+(added?'Đã có trong bộ':available.length+' tài liệu')+'</small>'+icon(added?'Check':'Plus'),'kline45');
   }).join('')+'<div class="ka45">'+ctl('new','Tạo bộ từ tài liệu đã chọn','FolderPlus','kprimary45')+'</div></div>';
 }
 function attach(setId,ids){
  const set=setBy(setId);
  if(!set?.ids||!ids.length||!ids.every(id=>api45.doc(id)))return false;
  const refs=[...new Set([...set.ids,...ids])];
  return write('sets',owned().map(c=>c.id===set.id?{...c,ids:refs}:c));
 }
 function save(){
  const title=byId('ktitle45')?.value.trim();
  if(!title)return notice('Nhập tên trước khi lưu.');
  if(s.screen==='import'){
   const text=byId('kbody45').value.trim(),dest=byId('kdest45').value;
   if(!text||text.length>120000||byId('kupload45').disabled)return notice('Kiểm tra lại nội dung tài liệu trước khi lưu.');
   if(!preview34||!security45.policy('sensitive').read)return notice('Vai trò này chưa thể nhập tài liệu riêng.');
   const previous=api45.files().find(d=>!d.trashed&&compact(d.title)===compact(title));
   const sections=text===s.importText&&s.parts.length?s.parts:split45(text);
   const same=previous&&previous.sections.map(p=>p.text).join('\n\n')===sections.map(p=>p.text).join('\n\n')&&(s.rawText||'')===(previous.rawText||'');
   if(previous&&!same&&s.confirmed!==previous.id){
    s.confirmed=previous.id;
    byId('kstatus45').textContent='Đã có “'+previous.title+'”. Bấm Lưu tài liệu lần nữa để tạo phiên bản mới hoặc đổi tên.';
    byId('kstatus45').dataset.tone='warn';byId('ktitle45').focus();return;
   }
   const id=previous?.id||'mine-'+unique28();
   if(!same){
    const doc={id,title,sections,owner:role34(),scope:'mine',level:'sensitive',issuer:'Tệp riêng',date:format28(Date.now()),version:String(Number(previous?.version||0)+1),collection:'personal',
     fileInfo:s.fileInfo,rawText:s.rawText,extracted:s.fileInfo&&!s.rawText&&s.importText!==text?s.importText:'',
     history:previous?[...(previous.history||[]),{version:previous.version,date:previous.date,sections:previous.sections,rawText:previous.rawText,extracted:previous.extracted,fileInfo:previous.fileInfo}]:[]};
    if(!api45.saveFile(doc))return notice('Không lưu được tệp. Kiểm tra dung lượng thẻ và quyền nhập.');
   }
   const linked=!dest||attach(dest,[id]);
   if(dest&&linked){choose(dest);readDoc(id)}else open(id);
   if(!linked)notice('Đã lưu tệp riêng nhưng chưa thêm được vào bộ. Hãy kiểm tra dung lượng.');
   else if(same)notice('Nội dung đã có. Đã dùng lại phiên bản hiện tại.');
   return;
  }
  if(s.screen!=='new'||s.edit&&!choicesFor(s.edit))return;
  const ids=[...byId('kb45').querySelectorAll('fieldset input:checked')].map(el=>el.value).filter(id=>api45.doc(id));
  const id=s.edit||'set-'+unique28(),desc=byId('kdesc45').value.trim()||'Tài liệu do bạn lựa chọn.';
  if(write('sets',[{id,title,desc,ids,symbol:'Folder',tone:'violet'},...owned().filter(c=>c.id!==id)]))choose(id);
 }
 function split45(text){
  const out=[];for(let i=0;i<text.length;i+=1800)out.push({heading:'Phần '+(out.length+1),text:text.slice(i,i+1800)});
  return out;
 }
 const available=()=>s.set?(setBy(s.set)?items(setBy(s.set)):[]):api45.docs();
 const selected=()=>available().filter(d=>s.selected.includes(d.id));
 function reconcile(){
  const docs=available(),ids=docs.map(d=>d.id);
  const newIds=ids.filter(id=>!s.known?.includes(id));
  s.selected=[...new Set([...s.selected.filter(id=>ids.includes(id)),...newIds])];
  s.known=ids;
  if(!ids.includes(s.active))s.active=ids[0]||'';
 }
 function selectSet(id,query='',selection=null){
  init();
  if(id&&!setBy(id))return;
  s.set=id;
  const ids=available().map(d=>d.id);
  if(id&&!ids.length&&!personal(setBy(id)))return init();
  Object.assign(s,{screen:id?'set':'reader',active:ids[0]||'',selected:selection?ids.filter(x=>selection.includes(x)):ids,known:ids,query,tab:query?'search':'files'});
  if(query)lookup(query);
 }
 function choose(id,query='',selection=null){
  selectSet(id,query,selection);
  go('knowledge');
 }
 // Deep links carry only the collection ID and tab. Queries stay in this tab.
 function restoreRoute(path){
  if(path==='docs'||path==='knowledge'){init();return path}
  if(!path.startsWith('knowledge/'))return path;
  const [,id,tab]=path.split('/');
  if(!id||!setBy(id)){init();return 'knowledge'}
  if(state().set!==id||s.screen!=='set')selectSet(id);
  s.tab=['files','search','sync','agents'].includes(tab)?tab:'files';
  return 'knowledge';
 }
 function route(){
  return state().set&&s.screen==='set'?'knowledge/'+s.set+'/'+s.tab:'knowledge';
 }
 function open(id,index=0){
  const d=api45.doc(id);
  if(!d)return notice('Tài liệu đã bị thu hồi hoặc bạn chưa được cấp quyền.');
  init();
  Object.assign(s,{active:id,index:d.sections[index]?Number(index):0,screen:'reader',selected:[id]});go('docs');
 }
 function readDoc(id,index=0,hit=false){
  if(!available().some(d=>d.id===id&&d.sections[index]))return notice('Không còn quyền đọc nguồn này.');
  begin('reader',{active:id,index,selected:hit?s.selected.slice():[id],answer:hit?s.answer:null,query:hit?s.query:'',mode:'body',history:null,draft:''});
  if(hit)scrollToPart();
 }
 function lookup(query){
  s.query=query;s.answer=search46.rank(selected(),query);s.draft=s.screen==='set'?query:'';
  const top=s.answer[0];
  s.index=top?.i??-1;s.history=null;s.mode='body';
  if(top){s.active=top.id;security45.lookup('knowledge')}
 }
 function sources(list){
  const n=selected().length;
  return '<aside class="ksources45"><div class="kside46"><h3>Nguồn tài liệu <span>'+n+'/'+list.length+'</span></h3>'+ctl('all',n===list.length?'Bỏ chọn tất cả':'Chọn tất cả','','kghost45')+'</div>'+
   list.map(d=>'<div class="ksource45'+(s.active===d.id?' viewing':'')+'"><input type="checkbox" value="'+d.id+'" aria-label="Chọn '+esc(d.title)+'" '+(s.selected.includes(d.id)?'checked':'')+'>'+
    actionLink('show:'+d.id+':0','<b>'+esc(d.title)+'</b><small>'+esc(label(d))+'</small>')+'</div>').join('')+'</aside>';
 }
 function answer(){
  if(s.answer===null)return '<div class="kstart46"><p>Chọn nguồn rồi nhập từ khóa hoặc câu hỏi.</p>'+
   (s.selected.includes('travel')?ctl('cost','Mức chi khách sạn là bao nhiêu?','MessageCircle','kquick45'):'')+
   ctl('summary','Xem các đoạn chính','ListChecks','kquick45')+'</div>';
  const docs=new Map(selected().map(d=>[d.id,d]));
  const hits=s.answer.map(m=>{
   const d=docs.get(m.id),p=d?.sections[m.i];
   if(!p||d.version!==m.version)return '';
   const warning=caution(d),snippet=search46.excerpt(p.text,m.offset);
   return '<div class="khit45">'+actionLink('cite:'+d.id+':'+m.i,icon('FileText')+'<span>'+esc(d.title+' · v'+d.version)+'<b>'+esc(p.heading)+'</b></span>'+icon('ArrowUpRight'),'kref45')+
    (warning?'<small class="kwarn45">'+esc(warning)+'</small>':'')+'<p>'+search46.highlight(snippet,s.query)+'</p>'+
    (m.total?'<small>Khớp '+m.matched+'/'+m.total+' từ khóa</small>':'')+'</div>';
  }).join('');
  return (s.screen==='reader'?'<div class="kq45">'+esc(s.query)+'</div>':'')+(hits?'<small>Trích đoạn theo '+(search46.summary(s.query)?'thứ tự trong tài liệu':'mức khớp từ khóa')+' · 0 token AI</small>'+hits:
   '<p>Chưa có căn cứ phù hợp trong nguồn đã chọn. Kiểm tra phạm vi hoặc bổ sung tài liệu gốc.</p>'+(preview34?ctl('import','Nhập tài liệu','Upload'):''));
 }
 function searchBox(){
  return '<aside class="kchat45"><h3>'+icon('TextSearch')+'Hỏi từ tài liệu</h3><small>Tìm theo từ khóa trong nguồn đã chọn · Tại máy</small>'+
   '<form id="kask45"><textarea id="kquestion45" aria-label="Hỏi từ tài liệu" rows="2" placeholder="Bạn muốn tìm gì?" maxlength="500">'+esc(s.draft)+'</textarea>'+
   '<button type="submit" class="kprimary45">'+icon('Search')+'Tra cứu</button></form><div id="kanswer45" aria-live="polite">'+answer()+'</div></aside>';
 }
 function agentList(set,agents){
  const rows=agents.sort((a,b)=>Number(b.live||b.draft)-Number(a.live||a.draft));
  return '<div class="kagents46"><h3>Agent sử dụng bộ này</h3><p>Mở bản nháp trong Agent Studio và bật bộ tri thức để tra thử. Mỗi tài liệu vẫn chịu giới hạn quyền đọc và chính sách Local hoặc Cloud.</p>'+
   rows.map(a=>actionLink('studio:'+a.id,icon('Bot')+'<span>'+esc(a.title)+'</span><small>'+[a.draft?'Bản nháp':'',a.live?'Đã phát hành':''].filter(Boolean).join(' · ')+(a.draft||a.live?'':'Chưa gắn')+'</small><b>Mở Studio</b>'+icon('ArrowUpRight'),'kline45')).join('')+'</div>';
 }
 function detail(){
  const set=setBy(s.set);
  if(!set)return backButton('Kho tri thức')+empty('Không còn bộ tri thức này.');
  reconcile();
  const docs=items(set),agents=kbAgents46(set.id),own=personal(set);
  const subtitle=(own?'Chỉ mình tôi':'Dùng chung · Chỉ đọc')+' · '+docs.length+' tài liệu · '+docs.reduce((n,d)=>n+d.sections.length,0)+' đoạn';
  const edit=set.ids?ctl('edit:'+set.id,'Chỉnh bộ','PenLine'):'';
  const primary=s.tab==='files'&&docs.length?ctl('tab:search','Tra cứu đã chọn ('+s.selected.length+')','Search','kprimary45'):'';
  const nav=[['files','Tài liệu','Files'],['search','Tra cứu','TextSearch'],['sync','Nguồn đồng bộ','RefreshCw'],['agents','Agent','Bot']];
  const actions=edit+(own?ctl('import','Nhập tài liệu','Upload'):'')+primary;
  const start=backButton('Kho tri thức')+heading(set.title,subtitle,actions,mark(set.symbol,set.tone))+
   '<nav class="ktabs46" aria-label="Nội dung bộ tri thức">'+nav.map(([id,label,symbol])=>'<button type="button" data-do="kb45:tab:'+id+'" aria-pressed="'+(id===s.tab)+'">'+icon(symbol)+label+'</button>').join('')+'</nav>';
  if(s.tab==='sync')return start+sync46.view(set,docs);
  if(s.tab==='agents')return start+agentList(set,agents);
  if(!docs.length)return start+empty('Bộ này chưa có tài liệu có thể đọc.')+(own?'<div class="ka45">'+edit+ctl('tab:sync','Thêm nguồn đồng bộ','RefreshCw')+'</div>':'');
  return start+(s.tab==='search'?'<div class="kread45 klookup46">'+sources(docs)+searchBox()+'</div>':tools())+foot;
 }
 function reader(){
  const list=available(),d=list.find(x=>x.id===s.active);
  if(!d)return backButton()+empty('Chưa có nguồn phù hợp. Kiểm tra lại quyền đọc hoặc nhập tài liệu để bắt đầu.')+(preview34?ctl('import','Nhập tài liệu','Upload'):'');
  const old=d.history?.find(v=>v.version===s.history),v=old||d;
  const meta=[d.issuer,'v'+v.version,v.date,d.sample?'Minh họa':'Riêng tư'].join(' · ');
  const compare=s.mode==='compare',warn=caution(d);
  const tools=starBtn(d)+ctl('add:'+d.id,'Thêm vào bộ','FolderInput')+
    (d.tracking?button('watch45:open:'+d.id,'Xem thay đổi','History'):'')+ctl('learn','Học tài liệu này','GraduationCap','kprimary45');
  const versions=d.history?.length?'<details><summary>Lịch sử phiên bản</summary><div class="ka45">'+[d,...d.history].map(r=>ctl('version:'+r.version,'v'+r.version+' · '+r.date)).join('')+'</div></details>':'';
  const sections=v.sections.map((p,i)=>'<section id="ksec45-'+i+'" class="'+(s.index===i?'khigh45':'')+'"><h3>'+(compare?'<small>'+(i+1)+'</small>':'')+esc(p.heading)+'</h3><p>'+search46.highlight(p.text,old?'':s.query)+'</p></section>').join('');
  const source=v.rawText||v.extracted||v.sections.map(p=>(d.sample?p.heading+'\n':'')+p.text).join('\n\n');
  const origin=v.rawText?'Văn bản gốc':d.sample?'Văn bản mẫu':v.fileInfo?'Bản trích xuất':'Văn bản đã nhập';
  const comparison='<div class="kcompare46"><div><h3>'+icon('FileText')+origin+'</h3><small>'+esc(v.fileInfo?.name||d.title)+'</small><pre>'+search46.highlight(source,old?'':s.query)+'</pre></div><div><h3>'+icon('TextSearch')+'Nội dung tra cứu</h3><small>'+v.sections.length+' đoạn · v'+esc(v.version)+'</small>'+sections+'</div></div>';
  const menu='<div class="kmode46">'+[['body','Nội dung','BookOpen'],['compare','Đối chiếu','Columns2']].map(([key,t,sym])=>'<button type="button" data-do="kb45:mode:'+key+'" aria-pressed="'+(s.mode===key)+'">'+icon(sym)+t+'</button>').join('')+'</div>';
  const originName=s.previous?.screen==='set'?(s.previous.tab==='search'?'Kết quả tra cứu':setBy(s.set)?.title):page==='docs'?'Tài liệu':'Kho tri thức';
  const context='<div class="khead45">'+backButton(originName)+'<div class="ka45">'+tools+'</div></div>';
  return context+'<div class="kread45'+(compare?' kwide46':'')+'">'+(compare?'':sources(list))+
   '<article><small>'+esc(meta)+'</small><h1>'+esc(d.title)+'</h1>'+
    (warn?'<p class="kwarn45">'+esc(warn)+'</p>':'')+versions+(old?'<p class="kwarn45">Đang xem bản cũ. Tra cứu và học tập sử dụng bản mới nhất.</p>':'')+
    menu+(compare?comparison:sections)+
    '<div class="ka45">'+(d.scope==='mine'?ctl('trash:'+d.id,'Đưa vào thùng rác','Trash2'):ctl('task','Tạo công việc','ListPlus'))+
    (d.id==='travel'?button('suite:app:advance','Lập phiếu tạm ứng','Wallet'):'')+'</div></article>'+
    (compare?'':searchBox())+'</div>';
 }
 function view(){
  state();
  if(s.screen==='notes')return frame(backButton('Kho tri thức')+library34.view());
  return frame(({home,reader,set:detail,new:editor,import:editor,add:addDialog})[s.screen]());
 }
 function paint(){const root=byId('kb45');if(root)root.outerHTML=view()}
 function scrollToPart(){if(s.index>=0)byId('ksec45-'+s.index)?.scrollIntoView({block:'nearest'})}
 function ask(q){
  if(!q.trim())return byId('kquestion45')?.focus();
  if(!selected().length)return notice('Chọn ít nhất một tài liệu để tra cứu.');
  lookup(q.trim());paint();
  if(s.screen==='reader')scrollToPart();
  byId('kanswer45')?.scrollIntoView({block:'nearest'});
 }
 function resetSearch(){s.answer=null;s.query='';s.index=0}
 function action(cmd){
  const [,op,id,index,extra]=cmd.split(':');state();
  if(op==='open')return open(id,Number(index));
  if(op==='read')return readDoc(id);
  if(op==='back')return back();
  if(op==='ask')return choose('');
  if(op==='chat'){
   const draft=byId('wsAsk')?.value.trim()||'';
   if(draft.length>500)return notice('Rút gọn câu hỏi xuống 500 ký tự trước khi chọn nguồn.');
   choose('');const input=byId('kquestion45');
   if(input){s.draft=draft;input.value=draft;input.focus()}return;
  }
  if(op==='set')return choose(id);
  if(op==='picked')return choose('','',s.picked);
  if(op==='clear'){s.picked=[];return paint()}
  if(op==='add'){
   const seed=(id?[id]:s.picked).filter(k=>api45.doc(k));
   if(!seed.length)return notice('Chọn tài liệu cần thêm.');
   return begin(owned().length?'add':'new',{seed,edit:''});
  }
  if(op==='attach'&&s.screen==='add'){
   if(attach(id,s.seed))return choose(id);
   return notice('Chưa thêm được tài liệu. Hãy kiểm tra lại quyền đọc và dung lượng.');
  }
  if(op==='new'||op==='edit'||op==='import'||op==='notes'){
   if(op==='import'&&!preview34)return notice('Chỉ nhập tệp ở bản local.');
   if(op==='import'&&!security45.policy('sensitive').read)return notice('Vai trò này chưa thể nhập tài liệu riêng.');
   if(op==='edit'&&!choicesFor(id))return;
   return begin(op==='edit'?'new':op,{edit:id||'',seed:s.screen==='add'?s.seed:[],confirmed:'',importText:'',parts:[],fileInfo:null,rawText:''});
  }
  if(op==='filter'){s.filter=id;s.status='all';s.picked=[];paint();
   byId('kb45')?.querySelector?.('nav [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});return}
  if(op==='save')return save();
  if(op==='sync'&&s.tab==='sync'&&s.screen==='set'){
   return sync46.action(id,index,extra,setBy(s.set),available(),()=>{resetSearch();paint()});
  }
  if(op==='tab'&&s.screen==='set'){
   if(id==='search'&&s.tab==='files'&&!s.selected.length&&available().length)return notice('Chọn ít nhất một tài liệu để tra cứu.');
   s.tab=id;go('knowledge');
   if(id==='search')byId('kquestion45')?.focus({preventScroll:true});
   return;
  }
  if(op==='studio'&&s.screen==='set')return kbStudio46(id,s.set);
  if(op==='star'&&api45.doc(id)){const a=read('stars');write('stars',star({id})?a.filter(x=>x!==id):[...a,id]);return paint()}
  if(['restore','trash'].includes(op)){
   const d=api45.files().find(x=>x.id===id&&x.owner===role34()&&security45.policy(x.level).read);
   if(d&&api45.saveFile({...d,trashed:op==='trash'})){init();go('docs');notice(op==='trash'?'Đã chuyển vào thùng rác.':'Đã khôi phục.')}
   return
  }
  if(op==='show'||op==='cite'){
   const doc=available().find(d=>d.id===id),i=Number(index),hit=op==='cite';
   if(!doc?.sections[i]||hit&&(!s.selected.includes(id)||!s.answer?.some(r=>r.id===id&&r.i===i&&r.version===doc.version)))return;
   if(s.screen==='set')return readDoc(id,i,hit);
   s.active=id;s.index=i;s.history=null;s.mode='body';paint();scrollToPart();return
  }
  if(op==='mode'){s.mode=id;paint();scrollToPart();return}
  if(op==='version'){s.history=id;s.index=0;return paint()}
  if(op==='all'){
   const ids=available().map(d=>d.id);
   s.selected=ids.every(id=>s.selected.includes(id))?[]:ids;
   resetSearch();return paint();
  }
  if(op==='cost')return ask('Mức chi khách sạn là bao nhiêu?');
  if(op==='summary')return ask('Tóm tắt ý chính');
  if(op==='learn')return learn45.start(s.active);
  const d=api45.doc(s.active);
  if(op==='task'&&d&&d.scope!=='mine')return api45.createTask({key:'read-'+d.id+'-'+d.version,title:'Rà soát · '+d.title,brief:'Kiểm tra nội dung v'+d.version+' và đề xuất điều chỉnh công việc liên quan.',docId:d.id});
 }
 function intercept(text,ids){
  const q=clean28(text);
  if(ids.length||!preview34)return false;
  if(/\b(tra ton|tra kho|ton kho|kiem tra kho|tra cuu ton kho)\b/.test(q)&&/\bcong no\b/.test(q)&&!/\b(gui|bao gia|phat hanh|dat hang|xuat kho|giu hang|chuyen tien|thanh toan|gia von|gia nhap|mat khau|bang luong|tai khoan|loi nhuan)\b/.test(q)){
   const stock=text.split(/\s+(?:và|va|kèm)\s+|[,;]/i).find(x=>/\b(tra ton|tra kho|ton kho|kiem tra kho)\b/.test(clean28(x)));
   if(stock&&!clean28(stock).includes('cong no')&&connect34.can('MISA','read')){
    send(stock,'auto',{raw:stock,assignments:[],fromListening:false});notice('Chỉ tra tồn kho. Công nợ cần quyền kế toán và nguồn MISA.');return true
   }
  }
  if(crm45.fromChat(text))return true;
  if(/\b(ho so moi thau|hsmt|co cq)\b/.test(q)){init();choose('',text);return true}
  if(/\b(tra cuu|cho hoi|theo|quy che|chinh sach|muc|bao nhieu|quy dinh|dinh muc|kho tri thuc)\b/.test(q)&&
   /\b(kho tri thuc|chinh sach ban hang|luu tru|khach san|cong tac phi|phu cap|du toan stem an hoa)\b/.test(q)&&!/\b(xin tam ung|lap phieu|gui di|quy trinh|tao lich)\b/.test(q)){
    init();choose('',text);return true
  }
  return false;
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='kquestion45'){
   s.draft=e.target.value;
   if(s.screen==='set'&&s.answer&&s.draft.trim()!==s.query){
    resetSearch();byId('kanswer45').innerHTML=answer();
   }
  }
  if(e.target.id==='ktitle45'||e.target.id==='kbody45')s.confirmed='';
  if(e.target.id==='kterm45'){
   s.term=e.target.value;byId('kresults45').innerHTML=page==='knowledge'&&s.screen==='home'?cards():listed();
  }
 });
 document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='kupload45')return ingest46.ingest(el,s);
  if(el.id==='ksort46'||el.id==='kstate46'){
   s[el.id==='ksort46'?'sort':'status']=el.value;return paint();
  }
  if(el.id==='kselect46'||el.dataset.kpick46){
   const key=s.set?'selected':'picked',ids=new Set(s[key]);
   for(const id of el.id==='kselect46'?fileList().map(d=>d.id):[el.dataset.kpick46]){
    if(el.checked)ids.add(id);else ids.delete(id);
   }
   s[key]=[...ids];resetSearch();return paint();
  }
  if(el.closest?.('#kb45 .ksource45')){
   const id=el.value;if(!available().some(d=>d.id===id))return;
   s.selected=s.selected.filter(x=>x!==id);if(el.checked)s.selected.push(id);
   resetSearch();
   paint();
   const next=byId('kb45').querySelector('.ksource45 input[value="'+id+'"]');
   next?.focus({preventScroll:true});
  }
 });
 document.addEventListener('submit',e=>{if(e.target.id==='kask45'){e.preventDefault();ask(byId('kquestion45').value)}});
 document.addEventListener('keydown',e=>{if(e.target.id==='kquestion45'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(e.target.value)}});
 return {view,action,open,init,intercept,collections,route,restoreRoute};
})();
