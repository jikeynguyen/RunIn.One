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
 const assigned=(set,doc)=>set.ids?set.ids.includes(doc.id):set.id===doc.collection;
 const items=(s,scope='all')=>api45.docs().filter(d=>assigned(s,d)&&(scope==='all'||d.scope===scope));
 const setBy=id=>sets().find(s=>s.id===id);
 const ctl=(op,t,i='',c='')=>button('kb45:'+op,t,i,c);
 const actionLink=(op,html,c='')=>act('kb45:'+op,html,c);
 const label=d=>scopes[d.scope]+' · v'+d.version;
 const mark=(symbol,tone)=>'<i class="km45 '+tone+'">'+icon(symbol)+'</i>';
 const empty=msg=>'<div class="ke45">'+icon('FileSearch')+esc(msg)+'</div>';
 let s;
 function init(){
  s={role:role34(),screen:'home',filter:'all',term:'',active:'',set:'',selected:[],index:0,query:'',answer:null};
 }
 function state(){if(!s||s.role!==role34())init();return s}
 const frame=html=>'<section id="kb45">'+html+'</section>';
 const header=(title,actions,small='')=>'<header><div>'+(small?'<small>'+esc(small)+'</small>':'')+'<h1>'+esc(title)+'</h1></div><div class="ka45">'+actions+'</div></header>';
 const tabs=choices=>'<nav aria-label="Phạm vi tài liệu">'+Object.entries(choices).map(([id,name])=>'<button type="button" data-do="kb45:filter:'+id+'" aria-pressed="'+(id===s.filter)+'">'+name+'</button>').join('')+'</nav>';
 const find=()=>'<label class="kfind45">'+icon('Search')+'<input type="search" aria-label="Tìm trong tài liệu" id="kterm45" placeholder="Tìm tên hoặc nội dung…" maxlength="100" value="'+esc(s.term)+'"></label>';
 const matches=d=>!s.term||compact([d.title,d.issuer,...d.sections.map(p=>p.heading+' '+p.text)].join(' ')).includes(compact(s.term));
 const sourceOp=(d,index=0)=>'open:'+d.id+':'+index;
 const star=d=>read('stars').includes(d.id);
 function cards(){
  const rows=sets().map(set=>{
   const own=!!set.ids,docs=items(set,own&&s.filter==='mine'?'all':s.filter);
   if(!docs.some(matches)&&!(docs.length&&s.term&&compact(set.title).includes(compact(s.term)))&&!(own&&!s.term&&['mine','all'].includes(s.filter)))return '';
   const tags=[...new Set(docs.map(d=>scopes[d.scope]))];
   return actionLink('set:'+set.id, '<div class="ka45">'+mark(set.symbol,set.tone)+'<small>'+esc(own?'Bộ cá nhân':tags.join(' · '))+'</small>'+icon('ChevronRight')+'</div><b>'+esc(set.title)+'</b><p>'+esc(set.desc)+'</p><span>'+icon('Files')+docs.length+' tài liệu</span>','kcard45');
  }).join('');
  return rows?'<div class="kcards45">'+rows+'</div>':empty('Chưa có bộ tri thức phù hợp.');
 }
 function listed(){
  const trash=s.filter==='trash';
  const list=(trash?api45.files().filter(d=>d.trashed&&security45.policy(d.level).read):api45.docs().filter(d=>s.filter==='all'||s.filter===d.scope||s.filter==='star'&&star(d))).filter(matches);
  return list.length?'<div class="krows45">'+list.map(d=>'<div>'+actionLink(trash?'restore:'+d.id:sourceOp(d),mark(d.scope==='mine'?'FileText':d.tracking?'BookOpenText':'FileCheck2',d.scope==='mine'?'violet':'blue')+'<span><b>'+esc(d.title)+'</b><small>'+esc(d.issuer+' · '+label(d))+'</small></span>','kdoc45')+
   '<small>'+esc(d.date)+'</small><span class="kpill45">'+esc(trash?'Đã xóa':d.tracking?.status||'Sẵn sàng')+'</span>'+
   (trash?ctl('restore:'+d.id,'Khôi phục','History'):ctl('star:'+d.id,star(d)?'Bỏ dấu':'Đánh dấu',star(d)?'BookmarkCheck':'Bookmark','kghost45'))+'</div>').join('')+'</div>':empty('Chưa có tài liệu phù hợp. Hãy thử đổi bộ lọc hoặc nhập tài liệu riêng.');
 }
 function home(){
  const kb=page==='knowledge',docs=api45.docs();
  const actions=(kb?ctl('new','Tạo bộ tri thức','FolderPlus'):'')+ctl('import','Nhập tài liệu','Upload',kb?'':'kprimary45')+
   (kb?ctl('ask','Hỏi từ tài liệu','Sparkles','kprimary45'):button('knowledge','Kho tri thức','BookOpen'));
  return header(kb?'Kho tri thức':'Tài liệu',actions)+
   '<div class="kbar45">'+tabs(kb?scopes:{...scopes,star:'Đã đánh dấu',trash:'Thùng rác'})+find()+'</div>'+
   '<div id="kresults45">'+(kb?cards():listed())+'</div>'+
   (kb?'<div class="klinks45">'+button('watch','Theo dõi văn bản','Bell')+button('learning','Học tập & đào tạo','GraduationCap')+ctl('notes','Ghi chú và kết quả đã lưu','NotebookPen')+'</div>'+
   '<h2>Tài liệu có cập nhật</h2>'+docs.filter(d=>d.tracking).map(d=>actionLink(sourceOp(d),icon('FileClock')+'<span>'+esc(d.title)+'</span><small>'+esc(d.tracking.status)+'</small>'+icon('ChevronRight'),'kline45')).join(''):
   '<details class="kold45"><summary>'+icon('Archive')+'Báo giá, kết quả Agent và tài liệu dự án đã lưu</summary>'+documents()+'</details>')+
   '<p class="kfoot45">'+icon('ShieldCheck')+'Dữ liệu minh họa và tài liệu riêng trong thẻ này. Chỉ nhập nội dung dùng thử.</p>';
 }
 function editor(){
  const upload=s.screen==='import',edit=s.edit&&setBy(s.edit);
  const choices=owned();
  const inputs=upload?'<div class="kdrop45"><label>'+icon('Upload')+'Chọn tệp trên máy<input id="kupload45" type="file" accept=".txt,.md,.docx,.csv,.tsv,.xlsx,.pdf,.jpeg,.jpg,.png"></label><small>Đọc TXT, MD, DOCX, XLSX, CSV, TSV. Với PDF và ảnh, dán phần chữ cần dùng. Tối đa 120.000 ký tự.</small></div><p role="status" id="kstatus45">Có thể dán văn bản trực tiếp.</p>':'';
  const fields=upload?'<label>Nội dung để tra cứu<textarea id="kbody45" maxlength="120000" required rows="8" placeholder="Kiểm tra nội dung trước khi lưu…"></textarea></label>'+
   '<label>Bộ tri thức cá nhân<select id="kdest45"><option value="">Tài liệu cá nhân</option>'+choices.map(c=>'<option value="'+c.id+'"'+(s.set===c.id?' selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label>':
   '<label>Mô tả<input id="kdesc45" maxlength="150" value="'+esc(edit?.desc||'')+'" placeholder="Dùng bộ này để làm gì?"></label><fieldset><legend>Tài liệu tham chiếu</legend>'+api45.docs().map(d=>'<label class="kcheck45"><input type="checkbox" value="'+d.id+'" '+(edit?.ids.includes(d.id)?'checked':'')+'>'+esc(d.title)+'<small>'+esc(label(d))+'</small></label>').join('')+'</fieldset>';
  return ctl('back','Quay lại','ArrowLeft','kghost45')+'<div class="kform45">'+header(upload?'Nhập tài liệu':edit?'Chỉnh bộ tri thức':'Tạo bộ tri thức','')+
   '<p>'+icon('ShieldCheck')+'Chỉ mình tôi · Nội dung được lưu trong thẻ này. Việc thêm nguồn vào bộ riêng giữ nguyên quyền của tài liệu gốc.</p>'+
   inputs+'<label>Tên '+(upload?'tài liệu':'bộ tri thức')+'<input id="ktitle45" maxlength="100" required value="'+esc(edit?.title||'')+'"></label>'+fields+
   '<div class="ka45">'+ctl('back','Hủy')+ctl('save',upload?'Lưu tài liệu':'Lưu bộ tri thức','Check','kprimary45')+'</div></div>';
 }
 function save(){
  const title=byId('ktitle45')?.value.trim();
  if(!title)return notice('Nhập tên trước khi lưu.');
  if(s.screen==='import'){
   const text=byId('kbody45').value.trim(),set=byId('kdest45').value;
   if(!text||text.length>120000||byId('kupload45').disabled)return notice('Kiểm tra lại nội dung tài liệu trước khi lưu.');
   const previous=api45.files().find(d=>!d.trashed&&compact(d.title)===compact(title));
   const sections=text===s.importText?s.parts:split45(text);
   if(previous&&previous.sections.map(x=>x.text).join(' ')===sections.map(x=>x.text).join(' '))return open(previous.id);
   if(previous&&!s.confirmed){
    s.confirmed=previous.id;byId('kstatus45').textContent='Tên đã có. Bấm Lưu tài liệu lần nữa để tạo phiên bản mới hoặc đổi tên.';
    byId('ktitle45').focus();return;
   }
   if(previous&&s.confirmed!==previous.id){s.confirmed='';return save()}
   const id=previous?.id||'mine-'+unique28();
   const doc={id,title,sections,owner:role34(),scope:'mine',level:'sensitive',issuer:'Tệp riêng',date:format28(Date.now()),version:String(Number(previous?.version||0)+1),collection:'personal',
    history:previous?[...(previous.history||[]),{version:previous.version,date:previous.date,sections:previous.sections}]:[]};
   if(!api45.saveFile(doc))return notice('Không lưu được tệp. Kiểm tra dung lượng thẻ và quyền nhập.');
   if(set&&choicesFor(set))write('sets',owned().map(c=>c.id===set?{...c,ids:[...new Set([...c.ids,id])]}:c));
   open(id);return;
  }
  const ids=[...byId('kb45').querySelectorAll('fieldset input:checked')].map(el=>el.value).filter(id=>api45.doc(id));
  if(!ids.length)return notice('Chọn ít nhất một tài liệu.');
  const id=s.edit||'set-'+unique28(),desc=byId('kdesc45').value.trim()||'Tài liệu do bạn lựa chọn.';
  if(write('sets',[{id,title,desc,ids,symbol:'Folder',tone:'violet'},...owned().filter(c=>c.id!==id)])){s.filter='all';choose(id)}
 }
 const choicesFor=id=>owned().some(c=>c.id===id);
 function split45(text){
  const out=[];for(let i=0;i<text.length;i+=1800)out.push({heading:'Phần '+(out.length+1),text:text.slice(i,i+1800)});
  return out;
 }
 async function ingest(input){
  const f=input.files?.[0];if(!f)return;
  const ui=byId('kstatus45'),field=byId('kbody45');
  input.disabled=true;field.value='';field.readOnly=true;
  byId('ktitle45').value=f.name.replace(/\.\w+$/,'').slice(0,100);
  ui.textContent='Đang đọc nội dung tại máy…';
  try{
   const parts=await importFile45(f);
   if(byId('kbody45')!==field)return;
   s.importText=parts.map(x=>x.text).join('\n\n').trim();s.parts=parts;
   field.value=s.importText;
   ui.textContent='Đã đọc '+parts.length+' phần. Kiểm tra nội dung trước khi lưu.';
  }catch(e){ui.textContent=e.message||'Không thể đọc tệp. Có thể dán nội dung dưới đây.'}
  finally{input.disabled=false;field.readOnly=false}
 }
 function choose(id,query=''){
  const group=setBy(id);
  if(group?.ids&&s.filter==='mine')s.filter='all';
  const list=group?items(group,s.filter):api45.docs().filter(d=>s.filter==='all'||d.scope===s.filter);
  Object.assign(s,{screen:'reader',set:id,active:list[0]?.id||'',selected:list.map(d=>d.id),query,answer:null,index:0,history:null});
  if(query)lookup(query);
  go('knowledge');
 }
 function open(id,index=0){
  const d=api45.doc(id);
  if(!d)return notice('Tài liệu đã bị thu hồi hoặc bạn chưa được cấp quyền.');
  init();
  Object.assign(s,{active:id,index:d.sections[index]?Number(index):0,screen:'reader',selected:[id]});go('docs');
 }
 const selected=()=>s.selected.map(id=>api45.doc(id)).filter(Boolean);
 function lookup(query){
  const words=[...new Set(clean28(query).split(' ').filter(w=>w&&!/^(gi|minh|toi|cho|hoi|la|cua|tu|duoc|voi|va|ai|hay|ve|phai|can|the|nao|bao|nhieu|theo|giup|mot|trong|khi|ban|o|khong|co|nhu|quy|dinh|tai|lieu|tim|kiem|tra|doc|khong|trang|cong|hien|nay)$/.test(w)))];
  const summary=/\b(tom tat|noi dung chinh|tong hop tai lieu)\b/.test(clean28(query));
  const matches=[],q=clean28(query);
  const evidence=/\b(ho so moi thau|hsmt|co cq)\b/;
  const tender=evidence.test(q),hotel=/\b(luu tru|khach san)\b/.test(q);
  for(const d of selected()){
   for(const [i,p] of d.sections.entries()){
    const a=clean28(p.heading+' '+p.text),h=clean28(d.title);
    if(tender&&!evidence.test(a+' '+h))continue;
    if(hotel&&!/\b(luu tru|khach san)\b/.test(a))continue;
    const has=(txt,w)=>(' '+txt+' ').includes(' '+w+' ');
    const score=words.reduce((v,w)=>v+(has(a,w)?3:0)+(has(h,w)?1:0),0);
    if(summary||score>=(words.length>2?4:3))matches.push({id:d.id,i,score,version:d.version});
   }
  }
  s.query=query;s.answer=matches.sort((a,b)=>b.score-a.score).slice(0,summary?8:4);
  // Keep the excerpt near matched text even for long paragraphs and spreadsheet rows.
  const terms=new Set(words);
  for(const hit of s.answer){
   const body=api45.doc(hit.id)?.sections[hit.i]?.text;
   if(summary||!body||body.length<=320)continue;
   let best=0;
   for(const word of body.matchAll(/[\p{L}\p{M}\d]+/gu)){
    const term=simplify(word[0]);
    if(term.length>best&&terms.has(term)){hit.offset=word.index;best=term.length}
   }
  }
  const top=s.answer[0];
  s.index=top?.i??-1;s.history=null;
  if(top){s.active=top.id;security45.lookup('knowledge')}
 }
 function sources(list){
  return '<aside class="ksources45"><h3>Nguồn tài liệu <span>'+s.selected.length+'/'+list.length+'</span></h3>'+ctl('all',list.every(d=>s.selected.includes(d.id))?'Bỏ chọn tất cả':'Chọn tất cả','','kghost45')+
   list.map(d=>'<div class="ksource45'+(s.active===d.id?' viewing':'')+'"><input type="checkbox" value="'+d.id+'" aria-label="Chọn '+esc(d.title)+'" '+(s.selected.includes(d.id)?'checked':'')+'>'+
    actionLink('show:'+d.id+':0','<b>'+esc(d.title)+'</b><small>'+esc(label(d))+'</small>')+'</div>').join('')+
    (choicesFor(s.set)?ctl('edit:'+s.set,'Sửa bộ tri thức','PenLine'):'')+'</aside>';
 }
 function answer(){
  if(s.answer===null)return '<p>Chọn tài liệu, đặt câu hỏi rồi bấm vào nguồn để đọc đoạn gốc.</p>'+
   ctl('summary','Tóm tắt ý chính','ListChecks','kquick45')+(s.selected.includes('travel')?ctl('cost','Mức chi khách sạn là bao nhiêu?','MessageCircle','kquick45'):'');
  const hits=s.answer.map(m=>{
   const d=api45.doc(m.id),p=d?.sections[m.i];
   if(!p||d.version!==m.version||!s.selected.includes(m.id))return '';
   const start=Math.max(0,Math.min((m.offset||0)-96,p.text.length-316));
   const snippet=p.text.length<=320?p.text:(start?'…':'')+p.text.slice(start,start+316)+(p.text.length>start+316?'…':'');
   const warning=d.tracking?.status==='Cần xác minh'?'Chưa xác minh nguồn gốc và hiệu lực.':d.tracking?.status==='Sắp hiệu lực'?'Chưa áp dụng · Dự kiến '+d.tracking.effective:'';
   return '<div class="khit45">'+(warning?'<small class="kwarn45">'+esc(warning)+'</small>':'')+'<p>'+esc(snippet)+'</p>'+actionLink('cite:'+d.id+':'+m.i,icon('FileText')+esc(d.title+' · v'+d.version+' · '+p.heading),'kref45')+'</div>';
  }).join('');
  return '<div class="kq45">'+esc(s.query)+'</div>'+(hits?'<small>Trích đoạn đối chiếu · 0 token AI</small>'+hits:
   '<p>Chưa có căn cứ phù hợp trong nguồn đã chọn. Kiểm tra phạm vi hoặc bổ sung tài liệu gốc.</p>'+(preview34?ctl('import','Nhập tài liệu','Upload'):''));
 }
 function reader(){
  const set=setBy(s.set),list=set?items(set,s.filter):api45.docs(),d=list.find(x=>x.id===s.active);
  if(!d)return ctl('back','Quay lại','ArrowLeft')+empty('Chưa có nguồn phù hợp. Đổi phạm vi hoặc nhập tài liệu để bắt đầu.')+
   (choicesFor(s.set)?ctl('edit:'+s.set,'Sửa bộ tri thức','PenLine'):'')+(preview34?ctl('import','Nhập tài liệu','Upload'):'');
  const old=d.history?.find(v=>v.version===s.history),v=old||d;
  const flag=d.tracking?.status;
  const meta=[d.issuer,'v'+v.version,v.date,d.sample?'Minh họa':'Riêng tư'].join(' · ');
  const tools=ctl('star:'+d.id,star(d)?'Đã đánh dấu':'Đánh dấu',star(d)?'BookmarkCheck':'Bookmark')+
    (d.tracking?button('watch45:open:'+d.id,'Xem thay đổi','History'):'')+ctl('learn','Học tài liệu này','GraduationCap','kprimary45');
  const versions=d.history?.length?'<details><summary>Lịch sử phiên bản</summary><div class="ka45">'+[d,...d.history].map(r=>ctl('version:'+r.version,'v'+r.version+' · '+r.date)).join('')+'</div></details>':'';
  return '<div class="khead45">'+ctl('back',page==='docs'?'Tài liệu':'Kho tri thức','ArrowLeft','kghost45')+(set?'<b>'+esc(set.title)+'</b>':'')+'<div class="ka45">'+tools+'</div></div>'+
   '<div class="kread45">'+sources(list)+'<article><small>'+esc(meta)+'</small><h1>'+esc(d.title)+'</h1>'+
    (flag?'<p class="kwarn45">'+esc(flag==='Cần xác minh'?'Tình huống minh họa. Chưa xác minh văn bản gốc hoặc hiệu lực.':flag+' · Ngày áp dụng dự kiến '+d.tracking.effective)+'</p>':'')+
    versions+(old?'<p class="kwarn45">Đang xem bản cũ. Tra cứu và học tập sử dụng bản mới nhất.</p>':'')+
    v.sections.map((p,i)=>'<section id="ksec45-'+i+'" class="'+(s.index===i?'khigh45':'')+'"><h3>'+esc(p.heading)+'</h3><p>'+esc(p.text)+'</p></section>').join('')+
    '<div class="ka45">'+(d.scope==='mine'?ctl('trash:'+d.id,'Đưa vào thùng rác','Trash2'):ctl('task','Tạo công việc','ListPlus'))+
     (d.id==='travel'?button('suite:app:advance','Lập phiếu tạm ứng','Wallet'):'')+'</div></article>'+
   '<aside class="kchat45"><h3>'+icon('Sparkles')+'Hỏi từ tài liệu</h3><small>Tìm theo từ khóa trong nguồn đã chọn · Local</small>'+
    '<form id="kask45"><textarea id="kquestion45" aria-label="Hỏi từ tài liệu" rows="3" placeholder="Bạn muốn tìm gì?" maxlength="500"></textarea>'+
    '<button type="submit" class="kprimary45">'+icon('Search')+'Tra cứu</button></form><div id="kanswer45">'+answer()+'</div></aside></div>';
 }
 function view(){
  state();
  if(s.screen==='notes')return frame(ctl('back','Kho tri thức','ArrowLeft')+library34.view());
  return frame(({home,reader,new:editor,import:editor})[s.screen]());
 }
 function paint(){const root=byId('kb45');if(root)root.outerHTML=view()}
 function ask(q){
  if(!q.trim())return byId('kquestion45')?.focus();
  if(!selected().length)return notice('Chọn ít nhất một tài liệu để tra cứu.');
  lookup(q.trim());paint();
  if(s.index>=0)byId('ksec45-'+s.index)?.scrollIntoView({block:'nearest'});
  byId('kanswer45')?.scrollIntoView({block:'nearest'});
 }
 function action(cmd){
  const [,op,id,index]=cmd.split(':');state();
  if(op==='open')return open(id,Number(index));
  if(op==='back'){init();return go(page)}
  if(op==='ask')return choose('');
  if(op==='chat'){
   const draft=byId('wsAsk')?.value.trim()||'';
   if(draft.length>500)return notice('Rút gọn câu hỏi xuống 500 ký tự trước khi chọn nguồn.');
   init();choose('');const input=byId('kquestion45');
   if(input){input.value=draft;input.focus()}return;
  }
  if(op==='set')return choose(id);
  if(op==='new'||op==='edit'||op==='import'||op==='notes'){
   if(op==='import'&&!preview34)return notice('Chỉ nhập tệp ở bản local.');
   if(op==='import'&&!security45.policy('sensitive').read)return notice('Vai trò này chưa thể nhập tài liệu riêng.');
   Object.assign(s,{screen:op==='edit'?'new':op,edit:id||'',confirmed:'',importText:'',parts:[]});return paint()
  }
  if(op==='filter'){s.filter=id;return paint()}
  if(op==='save')return save();
  if(op==='star'&&api45.doc(id)){const a=read('stars');write('stars',star({id})?a.filter(x=>x!==id):[...a,id]);return paint()}
  if(['restore','trash'].includes(op)){
   const d=api45.files().find(x=>x.id===id);
   if(d&&api45.saveFile({...d,trashed:op==='trash'})){init();go('docs');notice(op==='trash'?'Đã chuyển vào thùng rác.':'Đã khôi phục.')}
   return
  }
  if(op==='show'||op==='cite'){
   const doc=api45.doc(id);if(!doc?.sections[index]||op==='cite'&&!s.selected.includes(id))return;
   s.active=id;s.index=Number(index);s.history=null;paint();if(op==='cite')byId('ksec45-'+index)?.scrollIntoView({block:'nearest'});return
  }
  if(op==='version'){s.history=id;s.index=0;return paint()}
  if(op==='all'){
   const question=byId('kquestion45')?.value||'';
   const set=setBy(s.set),docs=set?items(set,s.filter):api45.docs();
   s.selected=docs.every(d=>s.selected.includes(d.id))?[]:docs.map(d=>d.id);
   s.answer=null;paint();if(byId('kquestion45'))byId('kquestion45').value=question;return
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
  if(e.target.id==='kterm45'){
   s.term=e.target.value;byId('kresults45').innerHTML=page==='docs'?listed():cards();
  }
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='kupload45')return ingest(e.target);
  if(e.target.closest?.('#kb45 .ksource45')){
   const id=e.target.value;if(!api45.doc(id))return;
   s.selected=s.selected.filter(x=>x!==id);if(e.target.checked)s.selected.push(id);
   s.answer=null;byId('kanswer45').innerHTML=answer();
   const sources=byId('kb45').querySelector('.ksources45'),n=sources.querySelectorAll('.ksource45').length;
   sources.querySelector('h3 span').textContent=s.selected.length+'/'+n;
   sources.querySelector('[data-do="kb45:all"]').textContent=s.selected.length===n?'Bỏ chọn tất cả':'Chọn tất cả';
  }
 });
 document.addEventListener('submit',e=>{if(e.target.id==='kask45'){e.preventDefault();ask(byId('kquestion45').value)}});
 document.addEventListener('keydown',e=>{if(e.target.id==='kquestion45'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask(e.target.value)}});
 return {view,action,open,init,intercept};
})();
