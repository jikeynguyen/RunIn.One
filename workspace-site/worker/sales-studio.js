// Employee-only builder. Keep personal revisions in this tab, separate from the organization's template.
const studioStore31=new Map(),studioKeyName31='runin:DEMO:minh.kd:studio31';
const studioTabs31=[
 ['build','Cấu hình','SlidersHorizontal'],['tools','Công cụ','Wrench'],['sources','MCP','Plug'],['knowledge','Tri thức','BookOpen'],
 ['limits','Giới hạn','ShieldCheck'],['channels','Kênh','Cable'],['routine','Chạy nền','CalendarClock']
];
const providers31={'RunIn.One':['Mô hình nội bộ','Xử lý nhanh'],'Anthropic':['Claude Sonnet 4','Claude Opus 4'],'OpenAI':['GPT-4.1','GPT-4.1 mini'],'Ollama':['Qwen3 32B','Llama 3.3']};
const guide31={
 sales:'Hỏi lại khi tên hàng có nhiều mã. Đối chiếu tồn kho, giá bán và số lượng, sau đó lập bản nháp ghi rõ khách hàng, điều kiện giao và người duyệt.',
 stock:'Tìm đúng mã, đối chiếu từng kho và phân biệt tồn ghi sổ, hàng đã giữ và số có thể giao. Nêu thời điểm cập nhật và số còn thiếu.',
 finance:'Đối chiếu số lượng và đơn giá. Trình bày tiền hàng, phí giao hàng, thuế và tổng cộng thành từng dòng. Nếu thiếu mức thuế hoặc cơ sở tính, hãy hỏi lại trước khi tính.',
 meeting:'Đọc lịch và biên bản đã chia sẻ. Tóm tắt nội dung cần quyết định, liệt kê tài liệu cần chuẩn bị và ghi lại người phụ trách từng việc.',
 docs:'Giữ nguyên tên, số liệu, thời hạn và điều kiện trong tài liệu gốc. Nếu hai nguồn mâu thuẫn, ghi rõ điểm cần người dùng xác nhận.',
 project:'Đối chiếu các mốc đã cam kết với công việc hiện tại. Nêu rõ hạng mục có nguy cơ trễ, người phụ trách và bước tiếp theo.',
 stem:'So sánh danh mục với thiết bị hiện có tại từng trường. Phân biệt số đã xác minh, số cần khảo sát và phần dự kiến đề xuất.',
 review:'Đọc yêu cầu gốc, xác định hồ sơ và đối chiếu với quy trình duyệt. Nêu rõ chứng từ còn thiếu, người duyệt và bước tiếp theo.',
 personal:'Ưu tiên việc cần quyết định hoặc sắp trễ hạn. Nhóm lịch họp, thư cần phản hồi và việc đang chờ. Luôn cho biết thời hạn và người giữ việc.'
};
const defaultSpec31=a=>({
 instructions:(a.base?a.examples[0]+'\n':'')+guide31[a.base||a.id]+' '+a.limit,
 provider:'RunIn.One',model:'Mô hình nội bộ',tools:[...a.skills],review:[],sources:[...a.sources],knowledge:[],maxTokens:4096,maxSteps:12,
 available:true,routine:'off',at:'08:00',prompt:a.examples[0]
});
const copySpec31=x=>JSON.parse(JSON.stringify(x));
let studioTab31='build',trialVersion31='draft',showTrial31=true,preview31=false,zoom31=false,storageOK31=true;
const currentStudioAgent31=()=>page.startsWith('agent/')?agent(page.slice(6)):null;
function studioRecord31(a){
 if(!studioStore31.has(a.id)){
  const draft=defaultSpec31(a);
  studioStore31.set(a.id,{draft,versions:[{n:1,when:0,spec:copySpec31(draft)}]});
 }
 return studioStore31.get(a.id);
}
function trialConfig31(a,version){
 const rec=studioRecord31(a);
 return version==='draft'?rec.draft:rec.versions.at(-1).spec;
}
// Only restore the intersection with today's catalog. Browser data cannot grant new tools.
function cleanSpec31(a,raw){
 const d=defaultSpec31(a);
 if(!raw||!Object.hasOwn(providers31,raw.provider)||!providers31[raw.provider].includes(raw.model))return d;
 for(const k of ['instructions','prompt'])if(typeof raw[k]==='string')d[k]=raw[k].slice(0,k==='instructions'?4000:900);
 d.model=raw.model;d.provider=raw.provider;
 for(const k of ['tools','sources'])if(Array.isArray(raw[k]))d[k]=d[k].filter(v=>raw[k].includes(v));
 if(Array.isArray(raw.knowledge))d.knowledge=[...new Set(raw.knowledge.filter(id=>typeof id==='string'&&id.length<=96))];
 d.review=d.tools.filter(v=>Array.isArray(raw.review)&&raw.review.includes(v));
 d.available=raw.available!==false;
 for(const k of ['maxTokens','maxSteps'])if(Number.isSafeInteger(raw[k]))d[k]=raw[k];
 if(['off','days','week','daily'].includes(raw.routine))d.routine=raw.routine;
 if(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(raw.at)||raw.at==='')d.at=raw.at;
 return d;
}
function persistStudio31(){
 const own=agents26.filter(a=>a.base).map(a=>({id:a.id,name:a.name,base:a.base,prompt:a.examples[0],pinned:isPinned(a)}));
 try{
  sessionStorage.setItem(studioKeyName31,JSON.stringify({own,entries:[...studioStore31]}));
  storageOK31=true;
 }catch{storageOK31=false}
}
function restoreStudio31(){
 try{
  const data=JSON.parse(sessionStorage.getItem(studioKeyName31));
  if(!Array.isArray(data?.entries)||!Array.isArray(data.own))return;
  for(const item of data.own){
   const base=agent(item?.base);
   if(!base||base===general||base.base||!/^custom[1-9]\d*$/.test(item.id)||agent(item.id)||typeof item.name!=='string'||typeof item.prompt!=='string')continue;
   const prompt=item.prompt.slice(0,260);
   agents26.push({...base,id:item.id,base:base.id,tag:'Minh'+item.id.slice(6),name:item.name.slice(0,46),scope:'Cá nhân',desc:prompt,examples:[prompt,...base.examples.filter(t=>t!==prompt).slice(0,1)]});
   if(item.pinned&&!pins.includes(item.id))pins.unshift(item.id);
  }
  for(const [id,rec] of data.entries){
   const a=agent(id);if(!a||a===general||!Array.isArray(rec?.versions)||!rec.versions.length)continue;
   const versions=rec.versions.map((v,i)=>({n:i+1,when:Number.isFinite(v?.when)?v.when:0,spec:cleanSpec31(a,v?.spec)}));
   studioStore31.set(id,{draft:cleanSpec31(a,rec.draft),versions});
  }
 }catch{storageOK31=false}
}
function enterStudio31(a){
 studioTab31='build';preview31=false;trialVersion31='draft';showTrial31=!smallScreen29.matches;studioRecord31(a);
}
function leaveStudio31(){
 document.querySelector('#studioDialog31[open]')?.close();
 zoom31=false;document.body.classList.remove('st31zoom');
}
function changeSet31(from,to){
 return Object.keys(from).filter(k=>k==='knowledge'
  ? JSON.stringify(from[k].filter(ownRef46))!==JSON.stringify(to[k].filter(ownRef46))
  : JSON.stringify(from[k])!==JSON.stringify(to[k]));
}
const fieldNames31={knowledge:'Tài liệu tham chiếu',instructions:'Chỉ dẫn',model:'Mô hình',provider:'Nhà cung cấp',tools:'Công cụ',sources:'Nguồn dữ liệu',review:'Cần xác nhận',available:'Trạng thái',maxTokens:'Số token mỗi lượt',maxSteps:'Số bước mỗi lượt',routine:'Lịch chạy',at:'Giờ chạy',prompt:'Nội dung chạy nền'};
const schedules31={off:'Tắt',days:'Thứ Hai đến thứ Sáu',week:'Thứ Hai hằng tuần',daily:'Hằng ngày'};
function studioStatus31(a){
 const rec=studioRecord31(a),live=rec.versions.at(-1),changed=changeSet31(live.spec,rec.draft).length;
 return '<span class="st31state '+(changed||!storageOK31?'edited':'')+'"><i></i>'+(!storageOK31?'Chỉ lưu trong bộ nhớ':changed?'Bản nháp khác v'+live.n:(live.spec.available?'Đang dùng':'Tạm dừng')+' · v'+live.n)+'</span>';
}
const studioOpt31=(pairs,value)=>pairs.map(([id,text])=>'<option value="'+esc(id)+'"'+(String(id)===String(value)?' selected':'')+'>'+esc(text)+'</option>').join('');
const studioSelect31=(name,value,pairs,label)=>'<label class="st31field"><span>'+esc(label)+'</span><select data-studio="'+name+'">'+studioOpt31(pairs,value)+'</select></label>';
const studioCard31=(title,content,action='')=>'<section class="st31card"><header><h2>'+esc(title)+'</h2>'+action+'</header>'+content+'</section>';
const studioBtn31=(id,label,sym,cl='')=>button('studio:'+id,label,sym,'st31button '+cl);
const studioIcon31=(id,label,sym)=>act('studio:'+id,icon(sym),'st31square',label);
const studioSwitch31=(attr,value,label)=>'<input type="checkbox" role="switch" data-studio="'+attr+'" aria-label="'+esc(label)+'"'+(value?' checked':'')+'>';
function studioBuild31(a,c){
 const preview=preview31?'<div class="st31preview">'+esc(c.instructions)+'</div>':'<textarea id="instructions31" class="st31prompt" data-studio-input="instructions" maxlength="4000" aria-label="Chỉ dẫn cho Agent" placeholder="Mô tả cách Agent làm việc…">'+esc(c.instructions)+'</textarea>';
 const live=trialConfig31(a,'live');
 const model='<div class="st31model"><span>Đang dùng</span>'+icon('Brain')+'<b>'+esc(live.model)+'</b></div><div class="st31grid">'+
 studioSelect31('provider',c.provider,Object.keys(providers31).map(v=>[v,v]),'Nhà cung cấp')+
 studioSelect31('model',c.model,providers31[c.provider].map(v=>[v,v]),'Mô hình')+'</div>'+
 '<details class="st31fold"><summary>Kết nối · '+esc(c.provider)+'</summary><p>Lựa chọn này dùng để xem trước cấu hình. Chạy thử dùng dữ liệu mẫu và quy tắc có sẵn, chưa gọi dịch vụ AI.</p></details>'+
 '<details class="st31fold"><summary>Chi phí và hạn mức</summary><p>Không phát sinh phí. Giới hạn trong bản nháp là '+num(c.maxTokens)+' token và '+num(c.maxSteps)+' bước mỗi lượt.</p>'+studioBtn31('tab:limits','Chỉnh giới hạn','SlidersHorizontal','quiet')+'</details>';
 return studioCard31('Chỉ dẫn',preview,studioBtn31('preview',preview31?'Chỉnh sửa':'Xem trước',preview31?'Pencil':'Eye','quiet'))+
 studioCard31('Mô hình',model,studioIcon31('info','Phạm vi bản thử','Info'))+
 studioCard31('Gợi ý mở đầu','<p>Chọn một yêu cầu để điền vào khung chạy thử.</p>'+trialExamples31(a).map((s,i)=>act('studio:try:'+i,icon('MessageSquareText')+'<span>'+esc(s)+'</span>'+icon('ArrowUpRight'),'st31example')).join(''));
}
function studioTools31(a,c){
 const rows=a.skills.map((name,i)=>{
  const on=c.tools.includes(name);
  return '<div class="st31row"><div><b>'+esc(name)+'</b></div>'+
   (on?'<select aria-label="Quy tắc cho '+esc(name)+'" data-studio="review:'+i+'">'+studioOpt31([['auto','Cho phép'],['ask','Hỏi trước']],c.review.includes(name)?'ask':'auto')+'</select>':'<small>Đã tắt</small>')+studioSwitch31('tools:'+i,on,name)+'</div>';
 }).join('');
 return studioCard31('Công cụ được cấp','<p>Chọn công cụ cho bản chạy thử. Với Hỏi trước, Minh cần xác nhận từng lần sử dụng.</p>'+rows)+
 studioCard31('Quyền của Minh','<div class="st31note">'+icon('ShieldCheck')+'<span>'+esc(a.limit)+'</span></div>');
}
function studioSources31(a,c){
 const rows=a.sources.map((name,i)=>{
  const on=c.sources.includes(name);
  return '<div class="st31row">'+icon('Database')+'<div><b>'+esc(name)+'</b><small>'+(on?'Chỉ đọc':'Đã tắt')+' · Dữ liệu mẫu</small></div>'+studioSwitch31('sources:'+i,on,name)+'</div>';
 }).join('');
 return studioCard31('Nguồn dữ liệu','<p>Chỉ những nguồn được cấp cho '+esc(a.name)+' mới có thể được chọn.</p>'+rows)+
 studioCard31('Máy chủ MCP','<div class="st31row">'+icon('Server')+'<div><b>MISA / ERP</b><small>Chưa kết nối hệ thống thật. Quyền kết nối do quản trị viên cấp.</small></div></div>'+
 '<details class="st31fold"><summary>Phạm vi tích hợp dự kiến</summary><p>Tra mã hàng, tồn theo kho và giá bán được phép xem. Yêu cầu ghi dữ liệu cần được duyệt theo quy trình doanh nghiệp.</p></details>');
}
// Store identifiers only. Re-check visibility and processing rules on every use.
const studioCloud45=c=>['Anthropic','OpenAI'].includes(c.provider);
function usableDoc45(d,c){
 if(!d)return false;
 const p=security45.policy(d.level);
 return p.read&&(studioCloud45(c)?p.cloud:p.local);
}
// Versions in this demo are shared by preview roles. A collection binding belongs to
// exactly one role, even when the same company collection is available to others.
const setRef46=id=>'set45:'+role34()+':'+id;
const ownRef46=id=>!id.startsWith('set45:')||id.startsWith(setRef46(''));
function copyForRole46(source,previous){
 const next=copySpec31(source);
 next.knowledge=[...next.knowledge.filter(ownRef46),...previous.knowledge.filter(id=>!ownRef46(id))];
 return next;
}
function knowledgeSources46(c){
 const docs=api45.docs(),chosen=new Set((c.knowledge||[]).filter(ownRef46));
 const allowed=new Set(docs.filter(d=>usableDoc45(d,c)).map(d=>d.id));
 const viaSet=new Set(),valid=new Set(allowed);
 const sets=knowledge45.collections().map(set=>{
  const key=setRef46(set.id),members=set.docs.filter(d=>allowed.has(d.id));
  if(members.length)valid.add(key);
  if(chosen.has(key))for(const d of members)viaSet.add(d.id);
  return {key,title:set.title,total:set.docs.length,count:members.length};
 });
 const ready=docs.filter(d=>allowed.has(d.id)&&(chosen.has(d.id)||viaSet.has(d.id)));
 const denied=[...chosen].filter(id=>!valid.has(id));
 return {docs,chosen,sets,valid,viaSet,ready,denied};
}
function selectedDocs45(c){return knowledgeSources46(c).ready}
function kbAgents46(setId){
 const key=setRef46(setId);
 return agents26.map(a=>{
  const rec=studioStore31.get(a.id);
  return {id:a.id,title:a.name,draft:!!rec?.draft.knowledge.includes(key),live:!!rec?.versions.at(-1).spec.knowledge.includes(key)};
 });
}
function kbStudio46(agentId,setId){
 const a=agent(agentId);
 if(!a||a===general)return notice('Không tìm thấy Agent này.');
 if(!knowledge45.collections().some(s=>s.id===setId))return notice('Bộ tri thức không còn trong phạm vi của bạn.');
 go('agent/'+agentId);
 handleStudio31('studio:tab:knowledge');
 const key='knowledge:'+encodeURIComponent(setRef46(setId));
 const row=[...byId('st31body').querySelectorAll('[data-studio]')].find(node=>node.dataset.studio===key);
 if(row){
  const target=row.closest('.st31row');
  target.classList.add('st46target');
  target.scrollIntoView({block:'nearest'});
  if(!row.disabled)row.focus({preventScroll:true});
 }
}
function studioDocs45(a,version='live'){
 if(typeof a==='string')a=agent(a);
 if(!a||a===general)return [];
 const c=trialConfig31(a,version);
 return c?.available?selectedDocs45(c):[];
}
function probeDocs45(c){
 const query=byId('stProbe45'),out=byId('stAnswer45');
 if(!query||!out)return;
 const term=query.value.trim();
 if(compact(term).length<2){query.focus();out.textContent='Nhập từ khóa có ít nhất hai ký tự.';return}
 const docs=selectedDocs45(c);
 const hits=search46.rank(docs,term).slice(0,3).map(hit=>{
  const d=docs.find(doc=>doc.id===hit.id),section=d.sections[hit.i];
  const excerpt=search46.excerpt(section.text,hit.offset);
  const matched=hit.total?' · Khớp '+hit.matched+'/'+hit.total+' từ khóa':'';
  const status=d.tracking?.status;
  const warning=status==='Cần xác minh'||status==='Sắp hiệu lực'?'<small class="stBlocked45">'+esc(status)+'</small>':'';
  return '<div class="stHit45"><b>'+esc(d.title)+' · v'+esc(d.version)+'</b><small>'+esc(section.heading+matched)+'</small>'+warning+
   '<p>'+search46.highlight(excerpt,term)+'</p>'+button('kb45:open:'+d.id+':'+hit.i,'Xem đoạn gốc','ArrowUpRight','st31button quiet')+'</div>';
 });
 security45.lookup('knowledge');
 out.innerHTML=(hits.join('')||'<p>Không tìm thấy từ khóa trong các nguồn được chọn. Thử rút ngắn từ khóa.</p>')+'<small>Tra cứu trực tiếp · 0 token suy luận</small>';
}
function studioKnowledge45(a,c){
 const scope={mine:'Cá nhân',dept:'Phòng ban',org:'Doanh nghiệp',project:'Dự án',public:'Công khai'};
 const {docs,chosen,sets,valid,viaSet,ready,denied}=knowledgeSources46(c);
 const mode=studioCloud45(c)?'Cloud AI':'AI nội bộ',diff=denied.length;
 const groups=sets.map(({key,title,count,total})=>{
  const on=chosen.has(key),ctrl=studioSwitch31('knowledge:'+encodeURIComponent(key),on,'Dùng bộ '+title);
  const info=total?count+'/'+total+' tài liệu dùng được':'Chưa có tài liệu có quyền đọc';
  return '<div class="st31row">'+icon('Folder')+'<div><b>'+esc(title)+'</b><small>'+info+'</small>'+
   (count<total?'<small class="stBlocked45">'+(total-count)+' tài liệu bị chặn với '+mode+'.</small>':'')+'</div>'+
   (!count&&!on?ctrl.replace('<input ','<input disabled '):ctrl)+'</div>';
 }).join('');
 const rows=docs.map(d=>{
  const enabled=valid.has(d.id),on=chosen.has(d.id);
  const caption=[scope[d.scope],security45.policy(d.level).label,'v'+d.version].filter((v,i,l)=>l.indexOf(v)===i).join(' · ');
  const ctrl=studioSwitch31('knowledge:'+encodeURIComponent(d.id),on,'Dùng '+d.title);
  return '<div class="st31row">'+icon(enabled?'BookOpen':'LockKeyhole')+'<div><b>'+esc(d.title)+'</b><small>'+esc(caption)+'</small>'+
   (viaSet.has(d.id)?'<small class="stVia46">Đã có trong bộ đã chọn</small>':'')+
   (enabled?'':'<small class="stBlocked45">Chính sách chặn '+mode+' với tài liệu này.</small>')+'</div>'+
   (!enabled&&!on?ctrl.replace('<input ','<input disabled '):ctrl)+'</div>';
 }).join('');
 const issue=diff?'<div class="st31note">'+icon('ShieldCheck')+'<span>'+num(diff)+' nguồn trống hoặc bị chặn. Bổ sung tài liệu hợp lệ hoặc gỡ nguồn trước khi phát hành.</span>'+studioBtn31('clearDenied','Gỡ nguồn bị chặn','X','quiet')+'</div>':'';
 const probe='<div class="st31row"><div><label class="st31field"><span>Từ khóa trong tài liệu</span><input type="search" id="stProbe45" maxlength="90" placeholder="Ví dụ, chi phí lưu trú"></label></div>'+studioBtn31('probe','Tra thử','Search')+'</div><div id="stAnswer45" role="status"></div>';
 const examples=ready.map(d=>'<details class="st31fold"><summary>'+esc(d.title)+' · v'+esc(d.version)+'</summary>'+
  (d.sections||[]).slice(0,3).map(s=>'<p><b>'+esc(s.heading)+'</b><br>'+esc(s.text.slice(0,320))+'</p>').join('')+'</details>').join('');
 return '<div class="stKnowledge45">'+studioCard31('Bộ tri thức · '+mode,
   '<p>Chọn bộ cho bản nháp của '+esc(a.name)+', sau đó phát hành riêng để áp dụng. Khi bộ thay đổi, Agent chỉ dùng tài liệu được phép ở lần tra cứu tiếp theo.</p>'+issue+
   (groups||'<p>Chưa có bộ tri thức.</p>'),button('knowledge','Mở kho','ArrowUpRight','st31button quiet'))+
   (ready.length?studioCard31('Tra thử · '+ready.length+' tài liệu',probe+'<p>Ba mục đầu của mỗi tài liệu trong bản nháp. Dữ liệu chỉ hiển thị trong thẻ này.</p>'+examples):'')+
   studioCard31('Tài liệu riêng lẻ','<p>Tài liệu chọn thêm vẫn được dùng khi bỏ chọn bộ. Mỗi tài liệu chỉ được tính một lần.</p>'+(rows||'<p>Chưa có tài liệu trong phạm vi được đọc.</p>'))+'</div>';
}
function studioLimits31(a,c){
 const numField=(k,l,max)=>'<label class="st31field"><span>'+l+'</span><input type="number" min="1" max="'+max+'" step="1" data-studio-input="'+k+'" value="'+esc(c[k])+'" required></label>';
 return studioCard31('Giới hạn mỗi lượt','<div class="st31grid">'+numField('maxTokens','Token đầu ra',8192)+numField('maxSteps','Số bước tối đa',24)+'</div><p>Giới hạn của bản mẫu là 8.192 token và 24 bước. Token được ước tính từ độ dài câu trả lời.</p>')+
 studioCard31('Mức dùng của Minh','<div class="st31row">'+icon('Activity')+'<div><b>'+num(runs.filter(r=>r.refs[0]===a.id).reduce((n,r)=>n+used(r),0))+' token mô phỏng</b><small>Các lượt giao trực tiếp cho '+esc(a.name)+' trong thẻ này. Không tính khung chạy thử.</small></div>'+button('activity','Xem lượt chạy','ChevronRight','st31button quiet')+'</div>');
}
// These are personal inbox preferences. Publishing or restoring an Agent draft must not replace them.
function policy36(agentId){
 const a=agent(agentId);
 if(!a||a===general||!trialConfig31(a,'live').available)return {detect:false,prepare:false};
 const sample=a.id==='sales';
 const p=load34('listening36:'+a.id,{detect:sample,prepare:sample});
 const detect=p?.detect===true;
 return {detect,prepare:detect&&p?.prepare===true};
}
function openListenStudio36(agentId='sales'){
 const a=agent(agentId);
 if(!a||a===general)return notice('Không tìm thấy Agent này.');
 go('agent/'+a.id);
 handleStudio31('studio:tab:channels');
 const tab=byId('st31tabs').querySelector('[aria-pressed=true]');
 tab?.scrollIntoView({block:'nearest',inline:'nearest'});
 (byId('st36detect')?.disabled?tab:byId('st36detect'))?.focus();
}
function studioListening36(a){
 const live=trialConfig31(a,'live').available,p=policy36(a.id);
 const toggle=(key,title,hint,sym,disabled)=>'<label class="st31row st36toggle">'+icon(sym)+
  '<span><b>'+title+'</b><small>'+hint+'</small></span><input type="checkbox" role="switch" id="st36'+key+'" data-studio="listening:'+key+'" aria-label="'+title+'"'+
  (p[key]?' checked':'')+(disabled?' disabled':'')+'></label>';
 const sample=a.id==='sales';
 const tracking=sample&&listening37.tracking('binh-minh');
 const dashboard='<div class="st31row st36source">'+icon('AudioLines')+'<div><b>Listening đa kênh</b><small>'+listening37.channelSummary()+' trong bản tổng hợp cá nhân. Chỉ chia sẻ với Agent khi giao việc hoặc chọn nguồn riêng.</small></div>'+
  button('listening/sources','Quản lý kênh','ArrowUpRight','st31button quiet')+'</div>';
 const scope=sample?'<div class="st31row st36source">'+icon('MessageCircle')+
  '<div><b>Báo giá Kiosk Bình Minh · Zalo</b><small>'+(tracking?'Nhóm mẫu đã chia sẻ cho Agent Kinh doanh.':'Đã tắt theo dõi. Chỉ dùng tin đã lưu khi được giao việc.')+'</small></div>'+
  button('inbox/zalo-binh-minh','Xem nhóm','ArrowUpRight','st31button quiet')+'</div>':
  '<div class="st31row st36source">'+icon('LockKeyhole')+'<div><b>Chưa có nguồn hội thoại</b><small>Minh có thể đặt trước tùy chọn. Agent chỉ xử lý khi có nguồn được cấp quyền.</small></div></div>';
 const direct='<div class="st31row">'+icon('MessageSquare')+'<div><b>Theo yêu cầu</b><small>'+
  (live?'Giao việc qua @'+esc(a.tag)+' kể cả khi tắt Listening.':'Agent đang tạm dừng. Bật lại trong bản nháp và phát hành để tiếp tục.')+'</small></div>'+
  '<span class="st36state'+(live?' active':'')+'">'+(live?'Sẵn sàng':'Tạm dừng')+'</span></div>';
 const mode=!live?'Agent đang tạm dừng.':!tracking?'Đã tắt theo dõi nhóm.':!p.detect?'Chỉ nhận việc Minh giao.':p.prepare?'Phát hiện và chuẩn bị bản nháp.':'Phát hiện và chờ Minh giao việc.';
 return studioCard31('Giao việc và Listening',direct+dashboard+scope+
  toggle('detect','Chủ động phát hiện','Nhận diện yêu cầu, lời hứa và thời hạn trong hội thoại.','Bell',!live)+
  toggle('prepare','Chủ động chuẩn bị',p.detect?'Soạn nháp để Minh kiểm tra trước khi trình duyệt.':'Bật phát hiện trước khi cho phép soạn nháp.','FilePenLine',!live||!p.detect)+
  '<div class="st31note st36policy">'+icon('ShieldCheck')+'<span>Minh xác nhận trước khi trình. Agent không tự gửi cho khách hoặc tự phê duyệt.</span></div>'+
  '<small class="st36saved" role="status">'+(sample?mode+' ':'')+'Tùy chọn áp dụng ngay trong thẻ này.</small>',
  '<span class="st36state">Mô phỏng</span>');
}
function studioChannels31(a,c){
 return studioListening36(a)+
 studioCard31('Trạng thái sau khi phát hành','<div class="st31row">'+icon('Bot')+'<div><b>Cho phép Agent hoạt động</b><small>Áp dụng cho cả giao việc trực tiếp và Listening khi Minh phát hành bản riêng.</small></div>'+studioSwitch31('available',c.available,'Cho phép Agent hoạt động')+'</div>')+
 studioCard31('Người dùng','<div class="st31row">'+icon('UserRound')+'<div><b>Nguyễn Minh</b><small>Bản riêng trên tài khoản minh.kd · RunIn Demo</small></div></div><p>Agent gốc thuộc phạm vi '+esc(a.scope.toLowerCase())+'. Thay đổi trong bản riêng không ảnh hưởng đồng nghiệp.</p>');
}
function studioRoutine31(a,c){
 const picker=studioSelect31('routine',c.routine,Object.entries(schedules31),'Lặp lại');
 return studioCard31('Lịch chạy','<div class="st31grid">'+picker+'<label class="st31field"><span>Giờ Việt Nam</span><input data-studio-input="at" type="time" value="'+esc(c.at)+'"'+(c.routine==='off'?' disabled':'')+'></label></div>'+
 '<label class="st31field"><span>Yêu cầu</span><textarea data-studio-input="prompt" maxlength="900" rows="4">'+esc(c.prompt)+'</textarea></label>'+
 '<div class="st31row"><div><b id="st31next">'+esc(scheduleSummary31(c))+'</b><small>Mô phỏng lịch. Chưa có tác vụ máy chủ tự chạy.</small></div>'+studioBtn31('routine','Đưa vào chạy thử','Play')+'</div>')+
 studioCard31('Lượt giao việc gần đây',runs.filter(r=>r.refs.includes(a.id)).slice(0,4).map(runRow).join('')||'<p>Chưa có lượt giao việc nào.</p>');
}
function scheduleSummary31(c){return c.routine==='off'?'Chưa bật lịch':schedules31[c.routine]+' · '+(c.at||'Chọn giờ')}

function historyStudio31(a){
 const rec=studioRecord31(a);
 const rows=rec.versions.slice().reverse().map((v,i)=>'<div class="st31row">'+icon('GitBranch')+'<div><b>Phiên bản '+v.n+(i?'':' · Đang dùng')+'</b><small>'+esc(v.when?format28(v.when):'Cấu hình ban đầu')+' · '+esc(v.spec.model)+'</small></div>'+studioBtn31('restore:'+v.n,'Xem và khôi phục','History','quiet')+'</div>');
 return studioCard31('Lịch sử phiên bản','<p>Khôi phục sẽ đưa cấu hình cũ vào bản nháp. Minh có thể xem lại trước khi áp dụng.</p>'+rows.join(''));
}
function buildBody31(a){
 const section={build:studioBuild31,tools:studioTools31,sources:studioSources31,knowledge:studioKnowledge45,limits:studioLimits31,channels:studioChannels31,routine:studioRoutine31,history:historyStudio31}[studioTab31];
 return section(a,trialConfig31(a,'draft'));
}
function studioTabsHTML31(){
 return studioTabs31.map(([key,name,sym])=>'<button type="button" data-do="studio:tab:'+key+'" aria-pressed="'+(studioTab31===key)+'">'+icon(sym)+name+'</button>').join('');
}
function studioView31(a){
 const title=esc(a.name);
 const badgeIcon=a.scope==='Cá nhân'?'UserRound':a.scope==='Công ty'?'Building2':'UsersRound';
 const crumb='<div class="st31crumb">'+button('agent-list','Agent của tôi','','st31text')+icon('ChevronRight')+'<span>'+title+'</span></div>';
 const head='<div class="st31head"><span class="st31face">'+face29(a)+'<span title="'+esc(a.scope)+'">'+icon(badgeIcon)+'</span></span><h1>'+title+'</h1>'+studioIcon31('info','Thông tin Agent','Info')+'<div id="st31status">'+studioStatus31(a)+'</div></div>';
 const actions='<div class="st31actions">'+studioBtn31('panel','Chạy thử','FlaskConical',showTrial31?'on':'')+
  button('assign:'+a.id,'Mở chat','MessageSquare','st31button')+
  '<details class="st31more"><summary aria-label="Thao tác khác" title="Thao tác khác">'+icon('Ellipsis')+'</summary><div>'+
  studioBtn31('compare','So sánh thay đổi','GitCompare')+studioBtn31('tab:history','Lịch sử phiên bản','History')+
  studioBtn31('pin',isPinned(a)?'Bỏ ghim':'Ghim Agent',isPinned(a)?'PinOff':'Pin')+
  studioBtn31('reset','Đặt lại bản nháp','RotateCcw')+'</div></details>'+
  release47.buttonFor(a)+studioBtn31('publish','Phát hành riêng','Upload','dark')+'</div>';
 return '<div id="studio31" class="'+(showTrial31?'hasTrial':'')+(zoom31?' isZoom':'')+'">'+
  '<section class="st31editor">'+crumb+head+actions+
  '<nav id="st31tabs" aria-label="Thiết lập Agent">'+studioTabsHTML31()+'</nav><div id="st31body">'+buildBody31(a)+'</div>'+
  '<div class="st31foot">'+icon('LockKeyhole')+'<span id="save31">'+saveText31()+'</span></div></section>'+
  '<aside id="trial31" aria-label="Chạy thử Agent"'+(showTrial31?'':' hidden')+'>'+(showTrial31?trialPanel31(a,trialConfig31(a,trialVersion31),trialVersion31):'')+'</aside>'+
  '<dialog id="studioDialog31" aria-labelledby="st31dlgTitle"></dialog></div>';
}
function saveText31(){return storageOK31?'Bản nháp tự lưu trong thẻ này · Bản riêng của Minh':'Không lưu được trong thẻ này. Nếu tải lại, các thay đổi có thể bị mất.'}
function refreshTrial31(){
 const a=currentStudioAgent31(),el=byId('trial31');
 if(!el||!a||!showTrial31)return;
 el.innerHTML=trialPanel31(a,trialConfig31(a,trialVersion31),trialVersion31);
}
function setTrial31(on,focus=false){
 showTrial31=on;const panel=byId('trial31'),shell=byId('studio31');
 if(!on){zoom31=false;shell.classList.remove('isZoom');document.body.classList.remove('st31zoom')}
 panel.hidden=!on;shell.classList.toggle('hasTrial',on);
 const button=shell.querySelector('[data-do="studio:panel"]');
 button.classList.toggle('on',on);button.setAttribute('aria-expanded',String(on));
 if(on){refreshTrial31();if(focus)byId('trialInput31')?.focus({preventScroll:true})}
 else button.focus({preventScroll:true});
}
function closeTrial31(){setTrial31(false)}
function toggleTrialZoom31(){
 zoom31=!zoom31;byId('studio31')?.classList.toggle('isZoom',zoom31);
 document.body.classList.toggle('st31zoom',zoom31);
 const btn=byId('trial31')?.querySelector('[data-do="trial:expand"]');
 if(btn){btn.innerHTML=icon(zoom31?'Minimize2':'Expand');btn.title=zoom31?'Thu về cột bên':'Mở rộng';btn.setAttribute('aria-label',btn.title)}
}
function updateBadge31(a){
 byId('st31status').innerHTML=studioStatus31(a);
 byId('save31').textContent=saveText31();
}
function studioInput31(el){
 const a=currentStudioAgent31(),key=el.dataset.studioInput;if(!a||!['instructions','maxTokens','maxSteps','at','prompt'].includes(key))return;
 const draft=trialConfig31(a,'draft');
 draft[key]=el.type==='number'?Number(el.value):el.value;
 persistStudio31();updateBadge31(a);
 if(key==='at'&&byId('st31next'))byId('st31next').textContent=scheduleSummary31(draft);
 if(trialVersion31==='draft'&&key!=='prompt'&&key!=='at')refreshTrial31();
}
function studioChange31(el){
 const a=currentStudioAgent31();
 if(!a||!el.dataset.studio)return false;
 const [key,index]=el.dataset.studio.split(':'),c=trialConfig31(a,'draft');
 if(key==='listening'){
  const p=policy36(a.id);
  if(trialConfig31(a,'live').available){
   if(index==='detect')p.detect=el.checked;
   if(index==='prepare')p.prepare=el.checked;
   if(!p.detect)p.prepare=false;
   save34('listening36:'+a.id,p);
  }
  byId('st31body').innerHTML=buildBody31(a);
  byId('st36'+index)?.focus({preventScroll:true});
  return true;
 }
 if(key==='knowledge'){
  const id=decodeURIComponent(index);
  if(!ownRef46(id)||el.checked&&!knowledgeSources46(c).valid.has(id)){el.checked=false;notice('Nguồn này không được phép sử dụng.');return true}
  const ids=new Set(c.knowledge||[]);
  if(el.checked)ids.add(id);else ids.delete(id);
  c.knowledge=[...ids];
 }
 if(key==='provider'&&Object.hasOwn(providers31,el.value)){c.provider=el.value;c.model=providers31[c.provider][0]}
 if(key==='model'&&providers31[c.provider].includes(el.value))c.model=el.value;
 if(key==='available')c.available=el.checked;
 if(key==='routine'&&Object.hasOwn(schedules31,el.value))c.routine=el.value;
 if(['tools','sources','review'].includes(key)){
  const names=key==='sources'?a.sources:a.skills,item=names[Number(index)],on=key==='review'?el.value==='ask':el.checked;
  c[key]=names.filter(v=>v===item?on:c[key].includes(v));
  c.review=c.review.filter(x=>c.tools.includes(x));
 }
 persistStudio31();updateBadge31(a);
 byId('st31body').innerHTML=buildBody31(a);
 byId('st31body').querySelector('[data-studio="'+el.dataset.studio+'"]')?.focus({preventScroll:true});
 if(trialVersion31==='draft')refreshTrial31();
 return true;
}
function specError31(c){
 if(c.available&&studioCloud45(c)&&!['public','internal'].some(k=>security45.policy(k).cloud))return 'Chính sách hiện tại chặn cloud. Hãy chọn mô hình nội bộ.';
 if(c.knowledge?.length&&knowledgeSources46(c).denied.length)return 'Mở Tri thức để kiểm tra bộ trống hoặc nguồn bị chặn.';
 if(!c.instructions.trim())return 'Hãy thêm chỉ dẫn cho Agent.';
 if(c.available&&(!c.tools.length||!c.sources.length))return 'Cần ít nhất một công cụ và một nguồn được phép dùng.';
 if(!Number.isSafeInteger(c.maxTokens)||c.maxTokens<1||c.maxTokens>8192)return 'Giới hạn token phải là số nguyên từ 1 đến 8.192.';
 if(!Number.isSafeInteger(c.maxSteps)||c.maxSteps<1||c.maxSteps>24)return 'Giới hạn số bước phải là số nguyên từ 1 đến 24.';
 if(c.routine!=='off'&&(!c.at||!c.prompt.trim()||!c.available))return 'Hãy kiểm tra giờ, yêu cầu và trạng thái Agent trước khi bật lịch.';
 return '';
}
function value31(k,x){
 if(k==='knowledge'){
  const names=new Map(knowledge45.collections().map(set=>[setRef46(set.id),'Bộ · '+set.title]));
  return (x||[]).filter(ownRef46).map(id=>names.get(id)||api45.doc(id)?.title||'Nguồn không còn quyền xem').join(', ')||'Không có';
 }
 if(Array.isArray(x))return x.join(', ')||'Không có';
 if(k==='routine')return schedules31[x];
 if(typeof x==='boolean')return x?'Bật':'Tắt';
 return String(x||'—');
}
function openReview31(mode,n){
 const a=currentStudioAgent31();if(!a)return;
 const rec=studioRecord31(a),live=rec.versions.at(-1),old=rec.versions.find(v=>v.n===Number(n)),restore=mode==='restore'||mode==='reset';
 const source=restore?rec.draft:live.spec,target=restore?(old||live).spec:rec.draft;
 const changes=changeSet31(source,target),error=mode==='publish'?specError31(target):'';
 const heading=mode==='info'?a.name:mode==='publish'?'Phát hành bản riêng v'+(live.n+1):restore?'Khôi phục v'+(old||live).n+' vào bản nháp':'Thay đổi so với v'+live.n;
 const info='<p>'+esc(a.desc)+'</p><p>@'+esc(a.tag)+' · '+esc(a.scope)+'</p><p>'+esc(a.limit)+'</p>';
 const hint=restore?'Thao tác này thay nội dung bản nháp hiện tại. Bản đang dùng được giữ nguyên.':'Phiên bản này chỉ dùng trong thẻ của Minh. Trạng thái Agent áp dụng cho giao việc trực tiếp và Listening. Tùy chọn Listening của Minh được giữ riêng.';
 const diff=changes.map(k=>'<article><b>'+esc(fieldNames31[k])+'</b><p>'+esc(value31(k,source[k]))+'</p><div>'+icon('ArrowRight')+'<span>'+esc(value31(k,target[k]))+'</span></div></article>').join('');
 const same='<p>Bản nháp và phiên bản này giống nhau.</p>';
 const dlg=byId('studioDialog31');
 dlg.innerHTML='<header><h2 id="st31dlgTitle">'+esc(heading)+'</h2>'+studioIcon31('dismiss','Đóng','X')+'</header>'+
  '<section>'+(mode==='info'?info:'<p>'+hint+'</p>'+(diff||same)+(error?'<p role="alert">'+esc(error)+'</p>':''))+'</section>'+
  '<div>'+studioBtn31('dismiss','Đóng')+(changes.length&&!error&&(restore||mode==='publish')?studioBtn31(restore?'take:'+(old||live).n:'commit',restore?'Thay bản nháp':'Xác nhận phát hành','Check','dark'):'')+'</div>';
 dlg.showModal();
}
function handleStudio31(command){
 const a=currentStudioAgent31();if(!a)return;
 const [,kind,key]=command.split(':'),rec=studioRecord31(a);
 byId('studio31').querySelector('.st31more')?.removeAttribute('open');
 if(kind==='probe')return probeDocs45(rec.draft);
 if(kind==='clearDenied'){
  const {valid}=knowledgeSources46(rec.draft);
  rec.draft.knowledge=rec.draft.knowledge.filter(id=>!ownRef46(id)||valid.has(id));
  persistStudio31();updateBadge31(a);byId('st31body').innerHTML=buildBody31(a);refreshTrial31();return;
 }
 if(kind==='panel')return setTrial31(!showTrial31,true);
 if(kind==='pin')return dispatch('pin:'+a.id);
 if(kind==='preview'){preview31=!preview31;byId('st31body').innerHTML=buildBody31(a);return}
 if(kind==='tab'){
  if(![...studioTabs31.map(t=>t[0]),'history'].includes(key))return;
  studioTab31=key;
  for(const b of byId('st31tabs').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.do===command));
  byId('st31body').innerHTML=buildBody31(a);return;
 }
 if(kind==='try'||kind==='routine'){
  const prompt=kind==='try'?trialExamples31(a)[Number(key)]:rec.draft.prompt;
  if(!prompt?.trim())return notice('Nhập yêu cầu để chạy thử.');
  trialVersion31='draft';trialSession31(a,'draft').input=prompt;setTrial31(true,true);return;
 }
 if(['publish','compare','reset','restore','info'].includes(kind))return openReview31(kind,key);
 const modal=byId('studioDialog31');
 if(!modal?.open)return;
 modal.close();
 if(kind==='dismiss')return;
 if(kind==='commit'){
  if(specError31(rec.draft)||!changeSet31(rec.versions.at(-1).spec,rec.draft).length)return;
  rec.versions.push({n:rec.versions.length+1,when:Date.now(),spec:copyForRole46(rec.draft,rec.versions.at(-1).spec)});
  trialSessions31.delete(a.id+'/live');trialVersion31='live';
 }else if(kind==='take'){
  const selected=rec.versions.find(v=>v.n===Number(key));if(!selected)return;
  rec.draft=copyForRole46(selected.spec,rec.draft);trialVersion31='draft';preview31=false;
 }else return;
 persistStudio31();updateBadge31(a);byId('st31body').innerHTML=buildBody31(a);refreshTrial31();
 if(!storageOK31)return notice('Không lưu được thay đổi. Phiên bản chỉ có trong bộ nhớ cho đến khi tải lại.');
 notice(kind==='take'?'Đã khôi phục vào bản nháp.':'Đã áp dụng v'+rec.versions.length+' cho Minh trong thẻ này.');
}
function studioKey31(e){
 if(e.key==='Enter'&&e.target.id==='stProbe45'&&!e.isComposing){e.preventDefault();handleStudio31('studio:probe');return true}
 if(!currentStudioAgent31()||e.key!=='Escape')return false;
 if(byId('studioDialog31')?.open)return true;
 const more=byId('studio31')?.querySelector('.st31more[open]');
 if(more){more.removeAttribute('open');more.querySelector('summary')?.focus();return true}
 if(zoom31){toggleTrialZoom31();return true}
 if(smallScreen29.matches&&showTrial31){closeTrial31();return true}
 return false;
}
