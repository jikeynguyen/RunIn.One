// Local-only publication register. An immutable public configuration is separate
// from the owner's studio, its private instructions, files and conversations.
const release47=(()=>{
 const key='releases47',scopeName={dept:'Phòng Kinh doanh',org:'Toàn DEMO'};
 const owner={staff:'Nguyễn Minh',lead:'Trưởng phòng Kinh doanh',ceo:'Ban giám đốc'};
 const reviewer=s=>s==='dept'?'lead':'ceo';
 const canReview=r=>preview34&&role34()===reviewer(r.scope);
 const canUse=r=>r.state==='active'&&(r.scope==='org'||['staff','lead'].includes(role34()));
 const canSee=r=>r.author===role34()||canReview(r)||canUse(r);
 const states={pending:'Chờ duyệt',active:'Đang dùng',declined:'Từ chối',withdrawn:'Đã thu hồi',old:'Bản cũ'};
 const eligible=a=>a&&a!==general&&!['meeting','personal'].includes(a.base||a.id);
 const allowedSources=a=>a.sources.filter(s=>!/Hộp thư|của Minh/.test(s));
 const btn=(op,title,symbol='',style='')=>button('release47:'+op,title,symbol,'relBtn47 '+style);
 const dialog=()=>byId('releaseBox47');
 let pendingPrompt='',draft=null;
 function rows(){
  if(!preview34)return [];
  const list=load34(key,[]);
  return Array.isArray(list)?list.filter(r=>r&&/^[a-z0-9-]+$/.test(r.id)&&Object.hasOwn(scopeName,r.scope)&&Object.hasOwn(owner,r.author)&&
   Object.hasOwn(states,r.state)&&eligible(agent(r.base))&&!agent(r.base).base&&typeof r.title==='string'&&typeof r.instructions==='string'&&
   Array.isArray(r.tools)&&Array.isArray(r.sources)&&Array.isArray(r.review)&&Number.isInteger(r.version)):[];
 }
 function close(){
  const d=dialog();
  if(d){if(d.open)d.close();d.remove()}
  draft=null;pendingPrompt='';
 }
 function sync(){
  const d=dialog();if(d&&(d.dataset.role!==role34()||d.dataset.page!==page))close();
 }
 function show(title,content,actions){
  let d=dialog();
  if(!d){
   d=document.createElement('dialog');d.id='releaseBox47';d.setAttribute('aria-labelledby','releaseTitle47');
   d.dataset.role=role34();d.dataset.page=page;
   d.addEventListener('cancel',e=>{e.preventDefault();close()});document.body.append(d);
  }
  d.innerHTML='<header><h2 id="releaseTitle47">'+esc(title)+'</h2>'+act('release47:close',icon('X'),'relBtn47','Đóng')+'</header>'+
    '<section>'+content+'<div id="releaseError47" role="alert"></div></section><footer>'+actions+'</footer>';
  if(!d.open)d.showModal();
  d.querySelector('section').scrollTop=0;
  d.querySelector('input,textarea,select,footer button')?.focus?.({preventScroll:true});
 }
 function fail(text){const el=byId('releaseError47');if(el){el.textContent=text;el.scrollIntoView?.({block:'nearest'})}}
 function strip(){
  if(!preview34)return '';
  const visible=rows().filter(canSee),pending=visible.filter(r=>r.state==='pending').length;
  const label=pending?pending+' đề xuất chờ duyệt':visible.filter(canUse).length+' phiên bản đang dùng';
  return '<div class="relBar47">'+icon('UsersRound')+'<span><b>Agent dùng chung</b><small>'+label+' · '+esc(roles34[role34()])+'</small></span>'+
   (['lead','staff'].includes(role34())?btn('stem','Mẫu rà thầu STEM','FileCheck2'):'')+
   btn('list','Quản lý phát hành','ChevronRight')+'</div>';
 }
 function buttonFor(a){
  return preview34&&eligible(a)&&role34()!=='admin'?button('release47:propose:'+a.id,'Dùng chung','UsersRound','st31button'):'';
 }
 function cards(filter,term){
  return rows().filter(canUse).filter(r=>(filter==='all'||filter===(r.scope==='org'?'Công ty':'Phòng ban'))&&
   compact([r.title,r.instructions,r.tools.join(' ')].join(' ')).includes(compact(term))).map(r=>'<article><div class="aBetween">'+badge(agent(r.base),'lg')+
    '<span>'+scopeName[r.scope]+' · v'+r.version+'</span>'+icon('UsersRound')+'</div>'+
    act('release47:show:'+r.id,'<b>'+esc(r.title)+'</b>','aName')+'<p>'+esc(r.instructions.slice(0,125))+(r.instructions.length>125?'…':'')+'</p>'+
    '<div class="aMini">'+r.tools.slice(0,2).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div><div class="aBetween">'+
    act('release47:use:'+r.id,'Dùng Agent '+icon('ArrowUpRight'),'aLink')+act('release47:show:'+r.id,'Phiên bản','aSoft')+'</div></article>').join('');
 }
 function list(){
  const entries=rows().filter(canSee).sort((a,b)=>Number(b.state==='pending')-Number(a.state==='pending'));
  show('Quản lý phát hành','<p>Vai trò thử nghiệm · '+esc(roles34[role34()])+'. Trưởng phòng duyệt trong phòng, Ban giám đốc duyệt toàn công ty.</p>'+
   (entries.map(r=>act('release47:show:'+r.id,face29(agent(r.base))+'<span><b>'+esc(r.title)+'</b><small>'+scopeName[r.scope]+' · v'+r.version+
    ' · '+owner[r.author]+'</small></span><em>'+states[r.state]+'</em>'+icon('ChevronRight'),'relRow47')).join('')||
    '<p class="relNote47">Chưa có phiên bản phù hợp với vai trò này. Mở một Agent và chọn “Dùng chung” để tạo đề xuất.</p>'),
   btn('switch','Đổi vai trò','UsersRound')+btn('close','Đóng'));
 }
 // Only catalog skills and non-personal source labels are eligible. The public
 // instructions start fresh even when this proposal begins in a private draft.
 function propose(a,tender=false,prior=null){
  if(!eligible(a)||!Object.hasOwn(owner,role34()))return;
  const base=agent(a.base||a.id),c=trialConfig31(a,'draft');
  const tools=base.skills.filter(t=>c.tools.includes(t)&&(!prior||prior.tools.includes(t)));
  const sources=allowedSources(base).filter(t=>c.sources.includes(t)&&(!prior||prior.sources.includes(t)));
  if(!tools.length||!sources.length||!c.available)return notice('Bật Agent, chọn công cụ và nguồn dùng chung trước khi đề xuất.');
  if(tender&&(!tools.includes(base.skills[2])||!sources.includes(base.sources[0])))return notice('Mở Chuyên viên STEM và bật Đối chiếu nhu cầu cùng nguồn Dự án · Phòng STEM.');
  draft={base:base.id,tender,tools,sources,review:tools.filter(t=>c.review.includes(t)||prior?.review.includes(t))};
  const name=prior?.title||(tender?'Rà hồ sơ thầu giáo dục':'Hỗ trợ '+base.name.toLowerCase());
  const instructions=prior?.instructions||(tender?'Đối chiếu hồ sơ STEM với phụ lục và tài liệu sản phẩm. Ghi rõ căn cứ, thay đổi và yêu cầu cần xác minh.':guide31[base.id]);
  const scope=prior?.scope==='org'||role34()==='ceo'?'<option value="org">Toàn DEMO</option>':'<option value="dept">Phòng Kinh doanh</option><option value="org">Toàn DEMO</option>';
  show('Tạo phiên bản dùng chung','<p>Từ Agent '+esc(base.name)+'. Viết riêng nội dung để đồng nghiệp sử dụng. Chỉ chạy mẫu tại máy.</p>'+
   '<label>Tên hiển thị<input id="releaseName47" maxlength="60" value="'+esc(name)+'"></label>'+
   '<label>Phạm vi<select id="releaseScope47">'+scope+'</select></label>'+
   '<label>Chỉ dẫn dùng chung<textarea id="releaseGuide47" rows="3" maxlength="800">'+esc(instructions)+'</textarea></label>'+
   '<p class="relNote47">Không chuyển chỉ dẫn riêng, tệp, lịch sử, kết nối, lịch chạy hay quyền của người tạo. Người dùng chỉ được chạy trong quyền hiện tại.</p>'+
   fields(draft)+'<label class="relAck47"><input id="releaseAck47" type="checkbox">Tôi đã kiểm tra nội dung công khai nội bộ và loại thông tin riêng.</label>',
   btn('close','Hủy')+btn('submit','Xem trước phiên bản','ArrowRight','primary'));
 }
 function fields(r){
  return '<dl><dt>Công cụ</dt><dd>'+esc(r.tools.join(' · '))+'</dd><dt>Nguồn mẫu</dt><dd>'+esc(r.sources.join(' · '))+'</dd>'+
   (r.review.length?'<dt>Hỏi trước</dt><dd>'+esc(r.review.join(' · '))+'</dd>':'')+
   '<dt>Phạm vi chạy</dt><dd>Chỉ đọc và soạn nháp · Mô phỏng</dd></dl>';
 }
 function same(a,b){return a.scope===b.scope&&compact(a.title)===compact(b.title)}
 function submit(){
  if(!draft||!byId('releaseName47'))return;
  const title=byId('releaseName47').value.trim(),instructions=byId('releaseGuide47').value.trim(),scope=byId('releaseScope47').value;
  if(!compact(title)||!instructions)return fail('Nhập tên và chỉ dẫn cho phiên bản dùng chung.');
  if(!byId('releaseAck47').checked)return fail('Hãy kiểm tra và xác nhận phạm vi chia sẻ.');
  if(!Object.hasOwn(scopeName,scope)||!Object.hasOwn(owner,role34()))return;
  const item={...draft,id:'rel-'+crypto.randomUUID(),title,instructions,scope,author:role34(),state:'pending'};
  const related=rows().filter(r=>same(r,item));
  if(related.some(r=>r.state==='pending'))return fail('Tên này có phiên bản chờ duyệt. Xem lại trong Quản lý phát hành.');
  if(related.some(r=>r.state==='active'&&(r.base!==item.base||(r.author!==item.author&&!canReview(item)))))return fail('Tên này đang được sử dụng. Hãy chọn một tên khác.');
  item.version=1+Math.max(0,...related.map(r=>r.version));draft=item;detail(item,true);
 }
 function detail(r,staged=false){
  const actions=staged?[btn('close','Hủy'),btn('edit','Chỉnh sửa')]:[btn('list','Danh sách')];
  if(r.state==='pending'){
   if(!staged&&r.author===role34())actions.push(btn('withdrawn:'+r.id,'Rút đề xuất'));
   if(canReview(r)){
    if(!staged)actions.push(btn('declined:'+r.id,'Từ chối'));
    actions.push(btn(staged?'save':'active:'+r.id,'Duyệt và phát hành','Check','primary'));
   }else if(staged)actions.push(btn('save','Gửi đề xuất','ArrowRight','primary'));
  }
  if(r.state==='active'&&canReview(r)){
   actions.push(btn('revoke:'+r.id,'Thu hồi'));
   if(r.scope==='dept')actions.push(btn('extend:'+r.id,'Đề xuất toàn DEMO'));
  }
  if(canUse(r))actions.push(btn('use:'+r.id,'Dùng Agent','MessageSquare','primary'));
  const status=staged?'Bản xem trước':states[r.state];
  show(r.title,'<p>'+status+' · v'+r.version+' · '+scopeName[r.scope]+'</p><dl><dt>Người tạo</dt><dd>'+owner[r.author]+
   '</dd><dt>Người duyệt</dt><dd>'+owner[reviewer(r.scope)]+'</dd></dl><p>'+esc(r.instructions)+'</p>'+fields(r)+
   (r.state==='pending'&&rows().some(x=>x.state==='active'&&same(x,r))?'<p class="relNote47">Khi duyệt, phiên bản này thay thế bản đang dùng cùng tên.</p>':'')+
   (r.state==='pending'?btn('preview:'+r.id,'Chạy thử bản mẫu','FlaskConical')+'<div id="releaseSample47"></div>':''),actions.join(''));
 }
 function save(items,message){
  if(!save34(key,items))return fail('Không lưu được trong thẻ này.');
  close();go('agent-list');list();notice(message);
 }
 function commit(items,r,op){
  if(!r)return;
  if(op==='save'){
   if(draft!==r||r.author!==role34()||!r.id||items.some(x=>x.id===r.id||same(x,r)&&x.state==='pending'))return;
   items.unshift(r);
   if(!canReview(r))return save(items,'Đã gửi đề xuất duyệt trong bản thử.');
   op='active';
  }
  if(op==='withdrawn'){
   if(!(r.state==='active'&&canReview(r))&&!(r.state==='pending'&&r.author===role34()))return;
  }else if(!['active','declined'].includes(op)||r.state!=='pending'||!canReview(r))return;
  if(op==='active')for(const x of items)if(x.state==='active'&&same(r,x))x.state='old';
  r.state=op;r.changed=Date.now();
  save(items,states[op]+' · '+r.title);
 }
 function example(r){return r.tender?'Rà yêu cầu và phụ lục của hồ sơ STEM mẫu':trialExamples31(agent(r.base))[0]}
 function use(r){
  if(!canUse(r))return;
  pendingPrompt='';
  show(r.title,'<p>'+scopeName[r.scope]+' · v'+r.version+' · '+esc(roles34[role34()])+'</p><p>'+esc(r.instructions)+'</p>'+
   (r.tender?'<label>Hồ sơ thử<select id="releaseInput47"><option value="addendum">Phụ lục đổi số lượng</option><option value="missing">Thiếu catalogue sản phẩm</option><option value="restricted">Tài liệu hạn chế</option></select></label>':
   '<label>Yêu cầu<textarea rows="3" id="releaseInput47" maxlength="600">'+esc(example(r))+'</textarea></label>')+
   '<p>Chạy bằng quy tắc mẫu trên dữ liệu giả lập, không gọi AI hoặc gửi ra ngoài.</p><div id="releaseSample47" aria-live="polite"></div>',
   btn('show:'+r.id,'Phiên bản')+btn('run:'+r.id,'Chạy với dữ liệu mẫu','Play','primary'));
 }
 function sample(r,preview,confirmed){
  const target=byId('releaseSample47'),input=byId('releaseInput47');
  if(!target||!r||(!preview&&(!input||!canUse(r)))||(preview&&r.state!=='pending'))return;
  const q=preview?(r.tender?'addendum':example(r)):input.value.trim();
  const result=(lines,warn=false)=>{target.innerHTML='<div class="relNote47" role="status"><b>'+(warn?'Cần kiểm tra':'Kết quả mẫu · v'+r.version)+'</b>'+
   lines.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>'};
  if(!q)return result(['Nhập yêu cầu cần xử lý.'],true);
  const a=agent(r.base);
  if(!security45.policy('internal').read||!trialConfig31(a,'live').available)return result(['Kiểm tra quyền đọc nguồn nội bộ và trạng thái Agent.'],true);
  const config=defaultSpec31(a),live=trialConfig31(a,'live');
  config.instructions=r.instructions;
  config.tools=a.skills.filter(t=>r.tools.includes(t)&&live.tools.includes(t));
  config.sources=allowedSources(a).filter(t=>r.sources.includes(t)&&live.sources.includes(t));
  config.review=config.tools.filter(t=>live.review.includes(t)||r.review.includes(t));
  config.maxTokens=Math.min(config.maxTokens,live.maxTokens);config.maxSteps=Math.min(config.maxSteps,live.maxSteps);
  const allowed=confirmed&&pendingPrompt===r.id+'|'+q;
  pendingPrompt='';
  if(!config.tools.length||!config.sources.length||trialOff31(config))return result([trialOff31(config)||'Nguồn hoặc công cụ không được phép.'],true);
  if(r.tender&&(!config.tools.includes(a.skills[2])||!config.sources.includes(a.sources[0])))return result(['Không đủ quyền đối chiếu hồ sơ STEM.'],true);
  if(r.tender&&q==='restricted'&&!security45.policy('secret').read)return result(['Vai trò này không có quyền đọc tài liệu hạn chế.'],true);
  if(config.review.length&&!allowed){
   if(preview)return result(['Có công cụ cần người dùng xác nhận trước mỗi lượt.'],true);
   pendingPrompt=r.id+'|'+q;target.innerHTML='<div class="relNote47">Cho phép sử dụng công cụ trong lượt này? '+btn('once:'+r.id,'Cho phép một lần')+'</div>';return;
  }
  if(r.tender){
   if(q==='missing')return result(['Mục 2 · Hồ sơ mời thầu mẫu cần thông số bộ robot STEM.','Chưa đủ căn cứ. Đề nghị Kỹ thuật bổ sung catalogue trước khi kết luận.'],true);
   if(q==='restricted')return result(['Phụ lục nội bộ mẫu · Mục 3. Hồ sơ cần tách chi phí hướng dẫn khỏi chi phí thiết bị.']);
   return result(['Mục 2 · Hồ sơ mời thầu mẫu, trang 4 ghi 20 bộ robot.','Phụ lục 01, trang 2 cập nhật thành 24 bộ, tăng 4 bộ.','Đối chiếu hiệu lực phụ lục trước khi chốt số lượng.']);
  }
  // Run only against the subset of catalog sources eligible for this shared view.
  const output=trialPlan31({...a,sources:allowedSources(a)},config,q,null,null,allowed);
  return result(output.lines,output.blocked);
 }
 function action(cmd){
  if(!preview34)return;
  sync();
  const [,op,id]=cmd.split(':');
  if(op==='close')return close();
  if(op==='switch'){close();openAccount34();return}
  if(op==='list')return list();
  if(op==='stem')return propose(agent('stem'),true);
  if(op==='propose')return propose(agent(id));
  if(op==='submit')return submit();
  if(op==='edit'&&draft?.id)return propose(agent(draft.base),draft.tender,draft);
  const all=rows(),r=all.find(t=>t.id===id&&canSee(t));
  if(op==='save')return commit(all,draft,op);
  if(op==='preview')return sample(r||(draft?.id===id?draft:null),true,false);
  if(!r)return;
  if(op==='show')return detail(r);
  if(op==='extend'&&canReview(r)&&r.state==='active'&&r.scope==='dept')return propose(agent(r.base),r.tender,{...r,scope:'org'});
  if(op==='use')return use(r);
  if(op==='run'||op==='once')return sample(r,false,op==='once');
  if(op==='revoke'&&canReview(r))return show('Thu hồi phiên bản','<p>Đồng nghiệp sẽ không thể chạy '+esc(r.title)+' v'+r.version+' nữa. Lịch sử phát hành được giữ lại.</p>',
    btn('show:'+id,'Hủy')+btn('withdrawn:'+id,'Xác nhận thu hồi','Lock','primary'));
  commit(all,r,op);
 }
 return {action,sync,strip,cards,buttonFor};
})();
