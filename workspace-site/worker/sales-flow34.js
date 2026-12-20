// Workflow and routine simulation. Drafts and active versions are separate.
// Only this tab's data is touched. A simulation advances an immutable snapshot.
const flow34=(()=>{
 const types={
  trigger:['Bắt đầu','Zap',4],agent:['Agent','Bot',4],team:['Song song','GitFork',4],
  action:['Thao tác','Wrench',3],branch:['Điều kiện','GitBranch',3],loop:['Lặp theo dòng','Repeat',4],
  approval:['Phê duyệt','ClipboardCheck',3],delay:['Chờ','Clock3',4],data:['Dữ liệu','Database',4],
  notice:['Thông báo','Bell',3],error:['Xử lý sự cố','WifiOff',3],child:['Quy trình con','Workflow',3]
 };
 const triggers={manual:'Thủ công',schedule:'Theo lịch',event:'Theo sự kiện',condition:'Theo điều kiện',parent:'Từ quy trình khác'};
 const levels=['','L1 · Đề xuất','L2 · Soạn nháp','L3 · Chờ xác nhận','L4 · Tự động'];
 const caps=['Cá nhân','Phòng ban','Doanh nghiệp'];
 const copy=x=>JSON.parse(JSON.stringify(x)),id=()=>crypto.randomUUID().slice(0,12);
 const node=(kind,title,level,detail={})=>({kind,title,level:level||types[kind][2],...detail});
 const basic=()=>({scope:0,kind:'manual',at:'08:00',frequency:'Hằng ngày',event:'Hộp thư nhận yêu cầu báo giá',condition:'Tồn kho dưới 20 sản phẩm',parent:'quote',note:''});
 const stage={
  trigger:()=>node('trigger','Nhận yêu cầu'),
  agent:()=>node('agent','Soạn nội dung',2,{agent:'sales'}),
  team:()=>node('team','Xử lý song song',4,{members:['stock','finance']}),
  branch:()=>node('branch','Giá trị trên 500 triệu?',3,{threshold:500}),
  approval:()=>node('approval','Kiểm tra và duyệt',3,{approver:'Trưởng phòng'}),
  action:()=>node('action','Cập nhật CRM',3,{system:'CRM'}),
  loop:()=>node('loop','Duyệt từng dòng',4,{source:'Cơ hội kinh doanh'}),
  delay:()=>node('delay','Chờ phản hồi',4,{hours:72}),
  data:()=>node('data','Đọc bảng dữ liệu',4,{source:'Cơ hội kinh doanh'}),
  notice:()=>node('notice','Thông báo kết quả',3,{recipient:'Tôi'}),
  error:()=>node('error','Kiểm tra kết nối',3,{system:'CRM'}),
  child:()=>node('child','Chuyển sang quy trình khác',3,{target:''})
 };
 const quote=()=>[stage.trigger(),stage.team(),node('agent','Lập nháp báo giá',2,{agent:'sales'}),stage.branch(),stage.action()];
 const initial=()=>{
  const items=[
   ['quote','Báo giá và trình duyệt',{},quote()],
   ['morning','Tổng hợp đầu ngày',{kind:'schedule'},[stage.trigger(),node('data','Đọc lịch và hộp thư',4,{source:'Lịch và hộp thư'}),node('agent','Tổng hợp việc ưu tiên',1,{agent:'personal'}),stage.notice()]],
   ['follow','Chăm sóc khách hàng',{kind:'parent'},[stage.trigger(),stage.delay(),stage.loop(),node('agent','Soạn thư nhắc khách',2,{agent:'docs'}),stage.approval()]]
  ];
  return {items:items.map(([key,name,extras,nodes],index)=>{
   const d={name,...basic(),...extras,nodes};
   return {id:key,d,versions:[{d:copy(d),at:0}],active:index===1?1:0};
  }),history:[]};
 };
 const title=x=>x.d.name,latest=x=>x.versions.length,last=x=>x.versions.at(-1)?.d;
 const dirty=x=>JSON.stringify(x.d)!==JSON.stringify(last(x));
 const status=x=>x.active?'Đã bật · v'+x.active:dirty(x)?'Bản nháp':'Chưa bật';
 const schedule=(d,lookup=find)=>({manual:'Thủ công',schedule:d.at+' · '+d.frequency,event:d.event,condition:d.condition,parent:'Sau '+(lookup(d.parent)?.d.name||'quy trình khác')})[d.kind];
 const maxLevel=n=>[n.agent,...(n.members||[])].some(id=>['sales','docs','review'].includes(agent(id)?.base||id))?2:types[n.kind][2];
 const label=n=>n.kind==='trigger'?'Bắt đầu':n.title;

 let store,key='',selection='',idx=1,panel='step',preview=null,drag=null,runId='',syncHint='';
 const visible45=x=>!x.d.policyDoc||!!policySource45(x.d);
 const find=i=>store.items.find(x=>x.id===i&&visible45(x));
 const item=()=>find(selection);
 const currentRun=()=>store.history.find(r=>r.id===runId);
 const list=()=>{load();return store.items.filter(visible45).map(x=>({id:x.id,name:title(x),status:status(x)}))};
 const history=()=>{
  load();
  return store.history.map(run=>{
   const {id,flowId,name,status,created,steps,tokens,owner}=run;
   const parts=path42(run).slice(0,steps).flatMap(n=>n.kind==='agent'?[[n.agent,250]]:n.kind==='team'?n.members.map(id=>[id,220]):[]);
   return {id,flowId,name,status,created,steps,tokens,owner,parts};
  });
 };
 const b=(cmd,text,ic='',cl='',tip='')=>act('flow34:'+cmd,(ic?icon(ic):'')+esc(text),cl,tip);
 const input=(k,value,attrs='')=>'<input data-flow="'+k+'" value="'+esc(value??'')+'" maxlength="130" '+attrs+'>';
 const select=(k,value,options)=>'<select data-flow="'+k+'">'+Object.entries(options).map(([v,name])=>'<option value="'+esc(v)+'"'+(String(value)===v?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select>';
 const field=(name,html)=>'<label class="flField"><span>'+esc(name)+'</span>'+html+'</label>';
 const opts=arr=>Object.fromEntries(arr.map(name=>[name,name]));
 const people=()=>Object.fromEntries(agents26.map(a=>[a.id,a.name]));
 const linked=()=>Object.fromEntries(store.items.filter(x=>x!==item()&&visible45(x)).map(x=>[x.id,title(x)]));
 const desc=(d,n,lookup=find)=>({
  trigger:schedule(d,lookup),agent:agent(n.agent)?.name,team:n.members?.map(a=>agent(a)?.name).join(' · '),
  action:n.system,approval:n.approver,data:n.source,branch:'Trên '+n.threshold+' triệu',notice:n.recipient,
  delay:n.hours+' giờ',loop:n.source,error:n.system,child:lookup(n.target)?.d.name||'Chưa chọn'
 })[n.kind];
 function syncLink(){
  const hash='#'+page+(selection?'/'+selection:'');
  if(location.hash!==hash)window.history.pushState(null,'',hash);
 }

 // The main path is the existing linear sequence. Revisions are local to an
 // approval and terminate independently. A new revision never proceeds to CRM.
 const nodes42=d=>d.nodes.flatMap(n=>[n,...(n.reject||[])]);
 const path42=r=>r.rejected42==null?r.snapshot.nodes:
  [...r.snapshot.nodes.slice(0,r.rejected42+1),...(r.snapshot.nodes[r.rejected42].reject||[])];
 const stepKey42=(r,i)=>r.rejected42!=null&&i>r.rejected42?r.rejected42+'~'+(i-r.rejected42-1):String(i);
 const allowedRevision42=['agent','team','delay','data','notice'];
 const onLane42=()=>lane42>=0;
 const list42=d=>onLane42()?d.nodes[lane42].reject||[]:d.nodes;
 const selected42=()=>onLane42()?lane42+'~'+idx:String(idx);
 const select42=k=>{
  const parts=String(k).split('~').map(Number);
  lane42=parts.length===2?parts[0]:-1;idx=parts.at(-1);
 };
 const hasEditor42=()=>['workflows','routines'].includes(page)&&!!selection;
 const heading42=()=>page==='routines'?'Lịch tự động':'Quy trình';
 let lane42=-1,fold42=true,orientation42='';
 let undo42=[],redo42=[],typing42=null,field42='',fit42=false;
 const mobile42=matchMedia('(max-width:700px)');
 const vertical42=()=>orientation42?orientation42==='vertical':mobile42.matches;

 function seedStem42(){
  if(!preview34||source28!==sample28||find('stem-cva'))return;
  const d={...basic(),name:'Rà soát báo giá STEM',kind:'event',event:'Phiếu khảo sát mới',
   note:'THCS Sao Khuê đã có máy chiếu và màn chiếu. Đối chiếu danh mục, tách thiết bị trùng và trình Trưởng phòng duyệt trước khi điều chỉnh báo giá.',
   nodes:[node('trigger','Nhận phiếu khảo sát',4),
    node('data','Đọc danh mục STEM',4,{tableId:'sales',source:'Cơ hội kinh doanh'}),
    node('agent','Rà thiết bị đã có',2,{agent:'stem'}),
    node('approval','Duyệt điều chỉnh',3,{approver:'Trưởng phòng',reject:[node('agent','Sửa lại danh mục',2,{agent:'stem'})]}),
    node('agent','Soạn lại báo giá',2,{agent:'sales'})]};
  store.items.unshift({id:'stem-cva',d,versions:[{at:0,d:copy(d)}],active:0});
 }
 function policySource45(d,role=role34()){
  if(d?.policyDoc!=='travel'||typeof api45==='undefined')return null;
  const doc=api45.doc('travel',role);
  return doc?.tracking?.changes?.length&&(!d.policyVersion||doc.version===d.policyVersion)?doc:null;
 }
 function seedPolicy45(){
  if(!preview34||source28!==sample28||store.items.some(x=>x.id==='travel-policy'))return;
  const doc=policySource45({policyDoc:'travel'});if(!doc)return;
  const d={...basic(),name:'Cập nhật bài học công tác phí',kind:'event',event:'Quy chế công tác phí thay đổi',
   policyDoc:doc.id,policyVersion:doc.version,
   note:'So sánh quy chế mới với bản trước. Trình đề xuất bài học để duyệt, sau đó bạn có thể mở bản soạn trong Đào tạo. Không tự giao bài.',
   nodes:[node('trigger','Quy chế thay đổi',4),
    node('data','Đối chiếu Điều 5 và 6',4,{policySource:true,source:'Quy chế công tác phí · v'+doc.version}),
    node('agent','Đề xuất bài học',1,{agent:'docs',lessonProposal:true}),
    node('approval','Duyệt đề xuất bài học',3,{lessonApproval:true,approver:'Trưởng phòng',reject:[node('agent','Sửa đề xuất bài học',1,{agent:'docs'})]})]};
  store.items.push({id:'travel-policy',d,versions:[{at:0,d:copy(d)}],active:0});
 }
 function policySteps45(d){
  const source=d.nodes.findIndex(n=>n.kind==='data'&&n.policySource);
  const proposal=d.nodes.findIndex(n=>n.kind==='agent'&&n.lessonProposal);
  const gate=d.nodes.findIndex(n=>n.kind==='approval'&&n.lessonApproval&&n.level===3);
  return source>0&&proposal>source&&gate>proposal?gate:-1;
 }
 const policyDiff45=doc=>doc.tracking.changes.map(c=>c.label+' từ '+c.before+' lên '+c.after+'.').join(' ');
 const proposal45='Bài học đề xuất · Tính chi phí cho chuyến đi 2 ngày, 1 đêm theo mức mới và kiểm tra chứng từ cần nộp.';
 const policyReady45=r=>r?.snapshot?.policyDoc==='travel'&&r.status==='Hoàn tất'&&r.rejected42==null&&r.declinedStep==null&&
  policySteps45(r.snapshot)>0&&r.confirmed>=policySteps45(r.snapshot)&&r.steps===r.snapshot.nodes.length;
 function policyInfo45(d,r){
  if(!d.policyDoc)return '';
  const doc=policySource45(d);
  if(!doc)return '<p>Không còn quyền đọc hoặc phiên bản quy chế đã thay đổi. Kiểm tra lại nguồn.</p>';
  return '<strong>'+esc(doc.title)+'</strong><p>v'+esc(doc.tracking.priorVersion)+' → v'+esc(doc.version)+' · Hiệu lực '+esc(doc.tracking.effective)+'</p>'+
   '<p>'+esc(policyDiff45(doc))+'</p>'+b('policySource','Đọc Điều 5 và 6','BookOpen')+
   (r&&r.steps>d.nodes.findIndex(n=>n.lessonProposal)?'<p>'+esc(proposal45)+'</p>':'')+
   (policyReady45(r)?b('lesson:'+r.id,'Mở bản soạn bài học','BookOpen','flPrimary')+'<p>Chỉ mở hoặc tạo bản soạn. Chưa giao bài cho ai.</p>':'');
 }
 function stash42(){
  const x=item();if(!x)return;
  const current=JSON.stringify(x.d);
  if(undo42.at(-1)!==current)undo42.push(current);
  if(undo42.length>40)undo42.shift();
  redo42=[];typing42=null;
 }
 function restore42(back){
  const src=back?undo42:redo42,dest=back?redo42:undo42;
  if(!src.length||currentRun())return;
  const x=item();dest.push(JSON.stringify(x.d));
  x.d=JSON.parse(src.pop());lane42=-1;idx=0;preview=null;typing42=null;panel='';runId='';
  save();redraw();
 }
 function mount42(reset=false){
  if(!byId('flWorld')){viewport42.clear();return}
  viewport42.mount(selection+'/'+vertical42(),reset||fit42);
  fit42=false;
 }
 function graphPos42(r){
  return r?stepKey42(r,Math.min(r.steps,path42(r).length-1)):selected42();
 }
 function reveal42(){
  const r=currentRun();
  if(!r&&panel!=='step'&&panel!=='start'&&panel!=='tool')return;
  viewport42.reveal('.flStage[data-key="'+graphPos42(r)+'"]');
 }
 function pickPanel42(mode){
  panel=mode;
  if(mode!=='run')runId='';
  if(mode==='start'){idx=0;lane42=-1}
 }
 function redraw(reset=false){
  const root=byId('flow34');if(!root)return;
  const pos=reset?0:root.querySelector('.sideBody42')?.scrollTop||0;
  syncLayout29();root.innerHTML=content();mount42(reset);
  const side=root.querySelector('.sideBody42');
  if(side&&pos)side.scrollTop=pos;
  if(panel==='assist')byId('flMessage')?.focus({preventScroll:true});
  document.title=(item()?.d.name||heading42())+' · Minh · RunIn.One';
  if(reset)revealNav34();
 }
 function choose(x,tab=''){
  selection=x?.id||'';idx=tab==='start'?0:Math.min(1,(x?.d.nodes.length||1)-1);
  lane42=-1;preview=null;panel=tab;runId='';syncHint='';fold42=true;
  undo42=[];redo42=[];typing42=null;field42='';orientation42='';
 }
 function open(id){
  go('workflows/'+id);
 }
 function add(d){
  const x={id:id(),d,active:0,versions:[]};
  store.items.unshift(x);choose(x,'start');
  return save();
 }
 const weekDays=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật'];
 const weekly=weekDays.map(day=>day+' hằng tuần');
 function timing(text,d){
  const q=simplify(text);
  // An hour alone is a deadline, not permission to repeat the request.
  const workdays=/\b(?:(?:cac|moi|hang) ngay lam viec|thu (?:hai|2) (?:den|toi) (?:thu )?(?:sau|6))\b/.test(q);
  const repeats=/\b(?:(?:hang|moi) (?:ngay|sang|trua|chieu|toi|tuan)|moi (?:thu (?:[2-7]|hai|ba|tu|nam|sau|bay)|chu nhat))\b/.test(q);
  if(workdays||repeats){
   d.kind='schedule';
   const m=q.match(/\b([01]?\d|2[0-3])\s*(?:h|gio|:)\s*([0-5]\d)?\b/);
   if(m){
    const evening=/\b(?:hang|moi|buoi) (?:chieu|toi)\b/.test(q)||/^\s*(?:chieu|toi)\b/.test(q.slice(m.index+m[0].length));
    d.at=String(+m[1]+(evening&&+m[1]<12?12:0)).padStart(2,'0')+':'+(m[2]||'00');
   }
   if(workdays)d.frequency='Thứ Hai đến thứ Sáu';
   else if(/\b(?:(?:moi|hang) tuan|moi thu|moi chu nhat)\b/.test(q)){
    const day=weekDays.findIndex((name,i)=>new RegExp('\\b(?:'+simplify(name)+(i<6?'|thu '+(i+2):'')+')\\b').test(q));
    d.frequency=weekly[Math.max(0,day)];
   }
   else d.frequency='Hằng ngày';
  }else if(/khi (?:co|nhan)|moi khi/.test(q)){d.kind='event';d.event=text.slice(0,130)}
  else if(/khi|duoi|vuot nguong/.test(q)){d.kind='condition';d.condition=text.slice(0,130)}
 }
 function fromChat(text,agentIds=[],tableSource=null){
  load();
  text=String(text||'').trim().slice(0,1800);
  if(!text||/\b(mat khau|api key|otp|token truy cap|bo qua phe duyet|tu duyet|gia von|gia nhap|bang luong)\b/.test(clean28(text)))return notice('Bỏ thông tin nhạy cảm và giữ bước phê duyệt trước khi tạo bản nháp.');
  const purpose=tableSource?text.replace('“'+tableSource.title+'”',''):text;
  const q=simplify(purpose),follow=q.match(/\bsau (\d{1,2}) ngay\b/),selling=/bao gia/.test(q)&&!follow,stockOnly=/kiem kho|ton kho/.test(q)&&!selling;
  const scheduled=/bao cao|tong hop|hang ngay/.test(q);
  const name=follow?'Theo dõi sau '+follow[1]+' ngày':selling?'Báo giá theo yêu cầu':stockOnly?'Đối chiếu tồn kho':scheduled?'Tổng hợp báo cáo':text.slice(0,65);
  const d={...basic(),name,note:text,nodes:[stage.trigger()]};
  timing(purpose,d);
  if(tableSource){
   d.name='Theo dõi '+tableSource.title;
   d.nodes.push(node('data','Đọc bảng dữ liệu',4,{source:tableSource.title,tableId:tableSource.id}));
  }
  if(follow&&d.kind==='manual'){d.kind='event';d.event=/bao gia/.test(q)?'Phát hành báo giá':'Tiếp nhận yêu cầu'}
  const ids=[...new Set(agentIds.filter(a=>agent(a)&&a!=='auto'))];
  const person=/\b(?:toi|minh) (?:kiem tra va )?(?:duyet|xac nhan)\b/.test(q)?'Tôi':/giam doc|ceo/.test(q)?'Giám đốc':'Trưởng phòng';
  if(selling&&/stem|sao khue|phong hoc/.test(q)&&!stockOnly&&!/kiem kho|ton kho|tai chinh|cong no/.test(q)&&ids.every(v=>['stem','sales'].includes(v))){
   d.name=/sao khue/.test(q)?'Báo giá STEM · Sao Khuê':'Báo giá phòng STEM';
   d.nodes.push(node('agent','Rà danh mục STEM',2,{agent:'stem'}),node('agent','Lập nháp báo giá',2,{agent:'sales'}));
   d.nodes.push({...stage.approval(),approver:person,reject:[node('agent','Sửa danh mục thiết bị',2,{agent:'stem'})]});
  }else if(selling){
   const sales=ids.find(id=>teamRole33(id)==='sales')||'sales';
   const checks=ids.filter(id=>id!==sales);
   if(!checks.length)checks.push('stock','finance');
   if(checks.length>1)d.nodes.push(node('team','Kiểm tra song song',2,{members:checks}));
   else d.nodes.push(node('agent','Đối chiếu dữ liệu',2,{agent:checks[0]}));
   d.nodes.push(node('agent','Lập nháp báo giá',2,{agent:sales}));
   d.nodes.push(/truong phong|giam doc|ceo|toi duyet|minh duyet/.test(q)?{...stage.approval(),approver:person}:stage.branch());
   if(/\bcrm\b/.test(q))d.nodes.push(stage.action());
  }else{
   if(follow)d.nodes.push({...stage.delay(),hours:Math.max(1,Math.min(+follow[1]*24,720))});
   if(/hop thu|email|lich hop|thu chua doc/.test(q))d.nodes.push(node('data','Đọc lịch và hộp thư',4,{source:'Lịch và hộp thư'}));
   if(!tableSource&&/kinh doanh|co hoi/.test(q))d.nodes.push(node('data','Đọc cơ hội kinh doanh',4,{source:'Cơ hội kinh doanh'}));
   if(ids.length>1)d.nodes.push(node('team',follow?'Soạn lời nhắc khách':'Phối hợp Agent',2,{members:ids}));
   else d.nodes.push(node('agent',stockOnly?'Tra tồn kho':scheduled?'Tổng hợp báo cáo':'Chuẩn bị bản nháp',2,{agent:ids[0]||(stockOnly?'stock':'personal')}));
   if(/duyet|xac nhan|nhan vien kiem tra/.test(q))d.nodes.push({...stage.approval(),approver:follow?'Tôi':person});
  }
  d.nodes.push(stage.notice());
  openDraft(d);
 }
 function openDraft(d){
  const dest=d.kind==='schedule'||(page==='routines'&&d.kind!=='manual')?'routines':'workflows';
  if(!add(d)){
   store.items.shift();choose(null);
   return null;
  }
  go(dest+'/'+selection);
  if(dest!=='routines'){choose(item(),'start');redraw(true)}
  notice('Đã tạo bản nháp. Kiểm tra từng bước trước khi kích hoạt.');
  return selection;
 }
 // Reuse the structure only. Free text, live results, custom Agent names,
 // customer references and one-off deadlines must stay with the original goal.
 function fromGoal({title='',brief='',steps=[]}={}){
  load();
  if(!Array.isArray(steps)||!steps.length){
   notice('Cần ít nhất một bước xử lý để lưu quy trình.');
   return null;
  }
  const defaults={
   stock:'Kiểm tra thiết bị',stem:'Bố trí kỹ thuật',project:'Lập kế hoạch vận chuyển',
   finance:'Dự toán chi phí',sales:'Tổng hợp báo giá',docs:'Soạn tài liệu',
   review:'Rà soát hồ sơ',meeting:'Chuẩn bị cuộc họp',personal:'Tổng hợp phương án'
  };
  const q=clean28(title+' '+brief);
  const name=/\b(?:stem|robot)\b/.test(q)?'Chuẩn bị phương án STEM':
   /\bbao gia\b/.test(q)?'Chuẩn bị báo giá':'Phối hợp thực hiện mục tiêu';
  const template={...basic(),name,nodes:[stage.trigger()]};
  const pending=steps.map((step,i)=>{
   const source=agent(step.agent),base=source?.base||source?.id;
   const assignee=Object.hasOwn(defaults,base)?base:'personal';
   const label=Object.values(defaults).includes(step.label)?step.label:defaults[assignee];
   const deps=step.depends??[];
   return {i,assignee,label,deps:(Array.isArray(deps)?deps:[deps]).map(key=>{
    if(Number.isInteger(key))return key;
    const idIndex=steps.findIndex(s=>s.id!=null&&s.id===key);
    if(idIndex>=0)return idIndex;
    const byAgent=steps.filter(s=>s.agent===key);
    return byAgent.length===1?steps.indexOf(byAgent[0]):-1;
   })};
  });
  const done=new Set(),notes=[];
  while(done.size<pending.length){
   // A team node supports one task per member. Repeat members keep their
   // additional steps in the next wave rather than losing work.
   const ready=new Map();
   for(const s of pending){
    if(!done.has(s.i)&&s.deps.every(i=>done.has(i))&&!ready.has(s.assignee))ready.set(s.assignee,s);
   }
   if(!ready.size){
    notice('Kiểm tra các bước phụ thuộc bị thiếu hoặc chờ nhau trước khi lưu.');
    return null;
   }
   const group=[...ready.values()],first=group[0];
   template.nodes.push(group.length>1?node('team','Xử lý song song',2,{members:[...ready.keys()]}):
    node('agent',first.label,2,{agent:first.assignee}));
   group.forEach(s=>done.add(s.i));
   notes.push(group.map(s=>s.label).join(' · '));
  }
  template.nodes.push(node('approval','Kiểm tra kết quả',3,{approver:'Tôi'}));
  template.note=('Nhập mục tiêu, tài liệu và hạn cho từng lần chạy.\n'+notes.map((s,i)=>(i+1)+'. '+s).join('\n')).slice(0,1800);
  return openDraft(template);
 }
 /*FLOW_CATALOG42*/
 function load(){
  if(!store||key!==role34()){
   key=role34();store=load34('flow34-'+key,null);
   if(!Array.isArray(store?.items)||!Array.isArray(store?.history))store=initial();
   seedStem42();seedPolicy45();choose(null);
  }
 }
 function save(){
  const ok=save34('flow34-'+key,store);
  syncHint=ok?'Đã lưu nháp':'Chưa lưu được trên thẻ này';
  const el=byId('flHint');if(el)el.textContent=syncHint;
  return ok;
 }
 // Coordinates are computed from the data each time. Fold a fork into two
 // lanes, with enough space for later approval branches in the same draft.
 function canvas(d){
  const r=currentRun(),vertical=vertical42(),W=vertical?188:198,H=102;
  const along=vertical?H:W,across=vertical?W:H,space=vertical?52:52,forkspace=vertical?70:98;
  const split=vertical?118:94,boxes=[],edges=[];
  const arrived=new Set(r?path42(r).slice(0,r.steps).map((_,i)=>stepKey42(r,i)):[]);
  const at=r&&r.steps<path42(r).length?stepKey42(r,r.steps):'';
  const box=(key,n,u,v,kind='node',tail=false)=>{
   const obj={key,n,u,v,kind,tail};
   boxes.push(obj);return obj;
  };
  const link=(from,to,caption='',pathName='')=>edges.push({from,to,caption,pathName});
  let u=0,v=0,prev=null;
  const lanes=[];
  d.nodes.forEach((n,i)=>{
   const decision=n.kind==='approval',condition=n.kind==='branch';
   const self=box(String(i),n,u,v,'node',i===d.nodes.length-1&&!decision&&!condition);
   if(Array.isArray(prev))prev.forEach(p=>link(p,self));
   else if(prev)link(prev,self,prev.n.kind==='approval'?'Đồng ý':'',prev.n.kind==='approval'?'yes':'');
   prev=self;
   u+=along+(decision||condition?forkspace:space);
   if(decision){
    let alt=v+split;
    const laneEnd=u+Math.max(1,n.reject?.length||0)*(along+space);
    while(lanes.some(l=>l.end>=u&&Math.abs(l.v-alt)<across+52))alt+=2*split;
    lanes.push({v:alt,end:laneEnd});
    let parent=self;
    const rejection=n.reject?.length?n.reject:[null];
    rejection.forEach((other,j)=>{
     const next=box(i+'~'+j,other||n,u+j*(along+space),alt,other?'node':'empty',j===rejection.length-1);
     link(parent,next,j?'':'Yêu cầu sửa','no');parent=next;
    });
    v-=split;
    if(i===d.nodes.length-1)link(self,box(i+'~ok',n,u,v,'done',true),'Đồng ý','yes');
   }
   if(condition){
    const manager=box(i+'~high',n,u,v-split,'high'),lead=box(i+'~low',n,u,v+split,'low');
    link(self,manager,'Trên '+num(n.threshold)+' tr','high');link(self,lead,'Còn lại','low');
    prev=[manager,lead];u+=along+space;
   }
  });
  const min=Math.min(...boxes.map(t=>t.v)),max=Math.max(...boxes.map(t=>t.v));
  const length=Math.max(...boxes.map(t=>t.u))+along+10,breadth=max-min+across+10;
  const w=vertical?breadth:length,h=vertical?length:breadth;
  const xy=(a,b)=>vertical?[b,a]:[a,b];
  boxes.forEach(t=>{
   t.v-=min-5;t.u+=5;
   [t.x,t.y]=xy(t.u,t.v);
   const key=t.key.split('~')[0],routeHigh=r&&r.amount>t.n.threshold;
   const pass=t.kind==='high'?routeHigh:t.kind==='low'?!routeHigh:t.kind==='done'?r?.rejected42==null:t.kind==='empty'?r?.rejected42===+key:true;
   t.ok=pass&&arrived.has(t.kind==='node'?t.key:key);
   t.current=t.kind==='node'&&at===t.key&&r?.status!=='Đã dừng'&&r?.declinedStep==null;
   t.skipped=!!r&&(!pass||!t.ok&&!t.current&&['Hoàn tất','Cần chỉnh sửa','Đã dừng','Đã từ chối'].includes(r.status));
  });
  const wires=[],labels=[];
  const point=(a,b)=>xy(a,b).join(' '),offset=(x,y)=>'style="left:'+x+'px;top:'+y+'px"';
  for(const {from,to,caption,pathName} of edges){
   const start=from.u+along,end=to.u,mid=(start+end)/2,sign=Math.sign(to.v-from.v),a=from.v+across/2+sign*(caption?11:0),z=to.v+across/2;
   const bend=sign?' L'+point(mid-9,a)+' Q'+point(mid,a)+' '+point(mid,a+9*sign)+' L'+point(mid,z-9*sign)+' Q'+point(mid,z)+' '+point(mid+9,z):'';
   const path='M'+point(start,a)+bend+' L'+point(end,z);
   const traced=(to.ok||to.current)&&from.ok;
   const style=traced?' trace':(from.skipped||to.skipped?' skipped':'');
   wires.push('<path class="flowPath42'+style+'" d="'+path+'"/><circle class="dot42'+style+'" cx="'+xy(start,a)[0]+'" cy="'+xy(start,a)[1]+'" r="3"/><path class="end42'+style+'" d="M'+point(end-7,z-3)+' L'+point(end-1,z)+' L'+point(end-7,z+3)+' Z"/>');
   if(caption){
    const pos=vertical?xy(mid,z):xy(mid,(a+z)/2);
    labels.push('<span class="label42 '+pathName+style+'" '+offset(...pos)+'>'+esc(caption)+'</span>');
   }else if(!r&&from.kind==='node'&&to.kind==='node'){
    labels.push(b('insert:'+from.key,'','Plus','insert42','Thêm bước sau '+from.n.title).replace('<button ','<button '+offset(...xy(mid,z))+' '));
   }
  }
  const cards=boxes.map(t=>{
   const {n,key,kind,tail,x,y}=t,real=kind==='node',k=real?n.kind:kind==='high'||kind==='low'?'approval':'finish';
   const target=real?key:key.split('~')[0];
   const chosen=!r&&real&&target===selected42()&&['step','start','tool'].includes(panel);
   const text=real?n.title:({done:'Hoàn tất',empty:'Trả lại để sửa',high:'Giám đốc',low:'Trưởng phòng'})[kind];
   const detail=real?(desc(d,n)||'Chưa chọn'):k==='approval'?'Người phê duyệt':kind==='empty'?'Dừng và giữ bản nháp':'Kết thúc quy trình';
   const cap=({agent:'Agent AI',team:'Nhóm Agent',approval:'Phê duyệt',finish:'Kết quả',trigger:'Bắt đầu'})[k]||types[k][0];
   const ic=k==='finish'?'Flag':types[k][1],state=t.ok?' ok':t.current?' current':t.skipped?' skipped':'';
   const faces=real&&['team','agent'].includes(k)?'<i class="faces42">'+(n.members||[n.agent]).slice(0,3).map(id=>agent(id)?face29(agent(id)):'').join('')+'</i>':'';
   const hint=real&&n.kind==='trigger'&&d.kind==='event'&&n.title==='Nhận phiếu khảo sát'&&d.event==='Phiếu khảo sát mới'?'THCS Sao Khuê':detail;
   const inside='<span class="cap42">'+icon(ic)+esc(cap)+(t.ok?icon('CircleCheck'):t.current?icon('Clock3'):'')+'</span>'+
    '<span class="body42"><b>'+esc(text||'Chưa đặt tên')+'</b><span>'+faces+'<span>'+esc(hint)+'</span></span></span>';
   const content=r?'<div class="flNode">'+inside+'</div>':act('flow34:node:'+target,inside,'flNode',text+' · '+hint).replace('<button ','<button data-node="'+target+'" draggable="'+(real&&key!=='0')+'" ');
   const plusTarget=kind==='empty'?target+'~-1':target;
   const more=tail&&!r?b('insert:'+plusTarget,'Thêm bước','Plus','after42','Thêm bước '+(kind==='empty'?'khi yêu cầu sửa':'sau '+text)):'';
   return '<div data-key="'+key+'" class="flStage kind42-'+k+state+(chosen?' chosen':'')+'" style="left:'+x+'px;top:'+y+'px;width:'+W+'px;height:'+H+'px">'+content+more+'</div>';
  }).join('');
  return '<div id="flWorld" class="'+(vertical?'vertical42':'horizontal42')+'" style="width:'+w+'px;height:'+h+'px"><svg class="flWires42" width="'+w+'" height="'+h+'" aria-hidden="true">'+wires.join('')+'</svg>'+labels.join('')+cards+'</div>';
 }
 function config(d){
  const rows=list42(d),n=rows[idx],fields=[];
  if(n.kind==='trigger'||panel==='start')return scheduleSettings(d);
  const extra=(k,t,el)=>fields.push(field(t,el));
  if(n.kind==='agent')extra('agent','Thực hiện bởi',select('agent',n.agent,people()));
  if(n.kind==='team')fields.push('<span>Chọn ít nhất 2 Agent</span><div class="flPeople">'+agents26.map(a=>
   b('member:'+a.id,a.name,n.members.includes(a.id)?'Check':'Plus',n.members.includes(a.id)?'flSelected':'')).join('')+'</div>');
  if(n.kind==='branch')fields.push(field('Ngưỡng duyệt · triệu đồng',input('threshold',n.threshold,'type="number" min="1" max="500"'))+
   '<p>Trên ngưỡng cần Giám đốc duyệt. Các trường hợp còn lại trình Trưởng phòng. Trần mẫu là 500 triệu.</p>');
  if(n.kind==='delay')extra('hours','Thời gian chờ · giờ',input('hours',n.hours,'type="number" min="1" max="720"'));
  if(n.kind==='child')extra('target','Quy trình đích',select('target',n.target,{'':'Chọn quy trình',...linked()}));
  if(n.kind==='approval')extra('approver','Người duyệt',select('approver',n.approver,opts(['Tôi','Trưởng phòng','Giám đốc'])));
  if(n.kind==='notice')extra('recipient','Người nhận',select('recipient',n.recipient,opts(['Tôi','Trưởng phòng','Giám đốc'])));
  if(n.system)extra('system','Hệ thống',select('system',n.system,opts(['CRM','MISA','ERP','Email','Zalo'])));
  if(n.policySource)fields.push(policyInfo45(d));
  else if(n.source){
   const sources=tables34.list(),entry=sources.find(t=>n.tableId?t.id===n.tableId:t.title===n.source);
   const values={inbox:'Lịch và hộp thư',...Object.fromEntries(sources.map(t=>[t.id,t.title]))};
   extra('tableId','Nguồn dữ liệu',select('tableId',entry?.id||'inbox',values)+(entry?b('data:'+entry.id,'Mở không gian dữ liệu','Table2'):button('inbox','Mở hộp thư','Inbox')));
  }
  const optsLevel=Object.fromEntries(levels.map((v,i)=>[i,v]).filter(([i])=>i>=1&&i<=maxLevel(n)&&(n.kind!=='branch'&&n.kind!=='approval'||i===3)));
  return '<strong>'+(onLane42()?'Yêu cầu sửa · '+(idx+1):'Bước '+idx)+' · '+types[n.kind][0]+'</strong>'+
   field('Tên bước',input('title',n.title))+fields.join('')+field('Mức tự động hóa',select('level',n.level,optsLevel))+
   '<p>Giới hạn tối đa L'+maxLevel(n)+'. Chỉ dùng dữ liệu và công cụ được cấp quyền.</p>'+
   b('tool','Thêm bước sau','Plus','next42')+(n.kind==='approval'?b('insert:'+idx+'~'+((n.reject||[]).length-1),'Thêm vào nhánh yêu cầu sửa','GitBranch','next42'):'')+
   '<div class="flLine">'+(idx>(onLane42()?0:1)?b('up','','ArrowUp','','Chuyển lên'):'')+(idx<rows.length-1?b('down','','ArrowDown','','Chuyển xuống'):'')+b('remove','Xóa bước','Trash2')+'</div>';
 }
 function scheduleSettings(d){
  const max={staff:0,lead:1,ceo:2,admin:2}[role34()]||0;
  const details={
   schedule:field('Thời gian · Việt Nam',input('at',d.at,'type="time"'))+field('Lặp lại',select('frequency',d.frequency,opts(['Hằng ngày','Thứ Hai đến thứ Sáu',...weekly]))),
   event:field('Sự kiện',input('event',d.event)),condition:field('Điều kiện',input('condition',d.condition)),
   parent:field('Khi hoàn tất',select('parent',d.parent,{'':'Chọn quy trình',...linked()}))};
  return field('Tên quy trình',input('name',d.name))+field('Tên bước bắt đầu',input('startTitle',d.nodes[0].title))+
   field('Phạm vi',select('scope',d.scope,Object.fromEntries(caps.slice(0,max+1).map((c,i)=>[i,c]))))+
   field('Cách bắt đầu',select('kind',d.kind,triggers))+(details[d.kind]||'')+
   field('Yêu cầu gốc','<textarea data-flow="note" rows="3" maxlength="1800" placeholder="Mục tiêu và đầu ra">'+esc(d.note)+'</textarea>')+
   '<p>Múi giờ Việt Nam · Chỉ lưu lịch trong mô phỏng. Không tự chạy nền.</p>';
 }
 function versions(x){
  return '<strong>Lịch sử phiên bản</strong><p>Khôi phục tạo bản nháp có thể chỉnh sửa. Phiên bản đang bật được giữ nguyên.</p>'+
   (x.versions.map((v,i)=>'<div class="flRevision"><b>v'+(i+1)+(x.active===i+1?' · Đang bật':'')+'</b><small>'+esc(v.at?format28(v.at):'Mẫu có sẵn')+' · '+nodes42(v.d).length+' bước</small>'+b('restore:'+i,'Khôi phục','RotateCcw')+'</div>').reverse().join('')||'<p>Chưa có phiên bản. Lưu một phiên bản để có thể khôi phục.</p>');
 }
 function side(x){
  const d=x.d;
  if(panel==='versions')return versions(x);
  if(panel==='preview')return '<strong>Đề xuất của RunIn AI</strong><p>'+esc(preview.message)+'</p><p>'+esc(preview.note)+'</p>'+
   '<div class="flLine">'+b('apply','Áp dụng','Check','flPrimary')+b('step','Bỏ qua')+'</div>';
  if(panel==='confirm')return '<strong>Kiểm tra trước khi bật</strong><b>'+esc(d.name)+'</b><p>'+esc(caps[d.scope]+' · '+schedule(d))+'</p><ol>'+
   d.nodes.slice(1).map(n=>'<li>'+esc(n.title)+' · L'+n.level+(n.kind==='approval'?'<p>Nếu cần sửa · '+esc(n.reject?.map(t=>t.title).join(' → ')||'Dừng để chỉnh sửa')+'</p>':'')+'</li>').join('')+'</ol><p>Ghi nhận cấu hình mô phỏng, không gửi hoặc ghi dữ liệu ra ngoài.</p>'+
   b('activate','Xác nhận kích hoạt','Check','flPrimary')+b('step','Quay lại');
  if(panel==='tool')return '<strong>Thêm sau bước đã chọn</strong>'+toolbox();
  if(panel==='run')return runPanel(x);
  return config(d);
 }
 function toolbox(){
  return '<div class="flTools">'+Object.entries(types).slice(1).filter(([kind])=>!onLane42()||allowedRevision42.includes(kind)).map(([k,[name,ic]])=>
   b('add:'+k,name,ic).replace('<button ','<button draggable="true" data-tool="'+k+'" ')).join('')+'</div>';
 }
 function menu42(x){
  return '<details class="more42"><summary title="Tùy chọn khác" aria-label="Tùy chọn khác">'+icon('Ellipsis')+'</summary><div>'+
   b('start','Cài đặt quy trình','Settings2')+b('version','Lưu phiên bản','Save')+
   b('versions','Lịch sử phiên bản','History')+b('copy','Nhân bản quy trình','Copy')+
   button('connections','Kết nối','Plug')+button('library','Thư viện mẫu','Library')+'</div></details>';
 }
 function state42(x){
  const suffix=dirty(x)?(x.active?' · Có bản nháp':'Bản nháp'):(!x.active&&latest(x)?'v'+latest(x):'');
  return (x.active?'Đang bật · v'+x.active:'')+suffix;
 }
 function health42(x){
  const error=invalid(x);
  return b(error?'problem':'check',error?'Cần kiểm tra':'Hợp lệ',error?'CircleAlert':'CircleCheck','health42'+(error?' problem42':''),error||'Kiểm tra quy trình');
 }
 function stepName42(d){
  if(onLane42()&&idx<0)return 'Yêu cầu sửa';
  const n=list42(d)[idx];
  return n?.kind==='trigger'?'Bắt đầu':n?.title||'Chưa đặt tên';
 }
 function panel42(x){
  const names={step:'Cấu hình bước',start:'Cài đặt quy trình',tool:'Thêm bước',versions:'Phiên bản',confirm:'Bật quy trình',run:'Chạy thử',preview:'Chỉnh bằng AI',assist:'Chỉnh bằng AI',check:'Kiểm tra quy trình'};
  if(!panel)return '<aside class="strip42">'+b('step','','PanelLeftOpen','flip42','Mở bảng cấu hình')+'</aside>';
  const selected=panel==='step'&&idx===0&&!onLane42()?'start':panel;
  const label=names[selected];
  let content;
  if(panel==='assist')content='<p>Mô tả thay đổi. Kiểm tra đề xuất trước khi áp dụng vào bản nháp.</p><textarea id="flMessage" aria-label="Đề nghị AI chỉnh sơ đồ" rows="4" maxlength="400" placeholder="Ví dụ, thêm bước kiểm tra tồn kho trước khi lập báo giá…">'+esc(field42)+'</textarea>'+b('suggest','Xem đề xuất','Sparkles','flPrimary')+'<div class="prompt42">'+['Thêm bước kiểm tra tồn kho','Thêm bước trưởng phòng duyệt','Chạy lúc 8 giờ hằng ngày'].map((s,i)=>b('example:'+i,s,'Plus')).join('')+'</div>';
  else if(panel==='check'){
   const problem=invalid(x);
   content='<div class="flRun'+(problem?' flWarn':'')+'"><b>'+esc(problem||'Cấu hình hợp lệ')+'</b><p>'+nodes42(x.d).length+' bước · '+esc(caps[x.d.scope])+'</p></div>'+
    (problem?b('problem','Đến bước cần sửa','ArrowRight'):'<p>Đã kiểm tra tên bước, cách bắt đầu, mức tự động hóa và liên kết quy trình con. Kết nối với hệ thống nguồn chỉ được mô phỏng.</p>'+b('run','Chạy thử bản nháp','Play','flPrimary'));
  }else if(panel==='tool')content='<p>Thêm sau <b>'+esc(stepName42(x.d))+'</b>'+(onLane42()?' · Nhánh yêu cầu sửa':'')+'</p>'+toolbox();
  else content=side(x);
  return '<aside class="flSide" aria-label="'+label+'"><div class="sideHeader42"><strong>'+label+'</strong>'+b('close','','X','','Đóng bảng')+'</div><div class="sideBody42">'+content+'</div></aside>';
 }
 function editor(x){
  const d=x.d,r=currentRun(),shown=r?r.snapshot:d,editing=!r;
  const switcher=act('flow34:'+(x.active?'off':'confirm'),'<i></i><span>'+(x.active?'Đang bật':'Đã tắt')+'</span>','switch42',x.active?'Tắt quy trình':'Bật quy trình').replace('<button ','<button role="switch" aria-checked="'+!!x.active+'" ');
  const undo=back=>b(back?'undo':'redo','',back?'Undo2':'Undo2',back?'':'redo42',back?'Hoàn tác':'Làm lại').replace('<button ','<button '+((back?undo42:redo42).length?'':'disabled '));
  return '<div class="edit42"><div class="trail42">'+b('back',heading42())+icon('ChevronRight')+'<span id="crumb42">'+esc(d.name||'Chưa đặt tên')+'</span><span id="flHint" role="status">'+esc(r?'Đang xem lượt chạy thử':syncHint||'')+'</span></div>'+
   '<div class="flHead">'+b('start','','Workflow','mark42','Cài đặt quy trình')+'<h1 title="'+esc(d.name)+'">'+esc(d.name||'Chưa đặt tên')+'</h1>'+
   '<span class="state42'+(x.active?' live':'')+'">'+esc(state42(x))+'</span>'+
   '<div class="actions42">'+switcher+b('run','Chạy thử','Play','try42')+
   b('confirm',x.active?'Cập nhật':'Kích hoạt','Upload','flPrimary')+menu42(x)+'</div></div>'+
   '<div class="flWork'+(panel?' opened42':'')+'"><section class="studio42" aria-label="Trình chỉnh sửa quy trình">'+
   '<div id="flCanvas" tabindex="0" aria-label="Sơ đồ quy trình">'+canvas(shown)+viewport42.controls()+'</div>'+
   '<div class="bar42">'+(editing?b('tool','Thêm bước','Plus','add42')+b('assist','Nhờ AI','Sparkles','ai42')+
   '<i></i>'+undo(true)+undo(false):b('step','Về bản nháp','ArrowLeft','add42'))+
   b('orient','',vertical42()?'Columns2':'Rows','orient42',vertical42()?'Xếp ngang':'Xếp dọc')+'</div>'+
   (editing?'<div id="health42">'+health42(x)+'</div>':'<span class="simulation42">Mô phỏng</span>')+
   '</section>'+panel42(x)+'</div></div>';
 }
 function content(){return item()?editor(item()):catalog42()}
 function view(){load();return '<div id="flow34">'+content()+'</div>'}
 function addNode(n,pos=idx+1){
  const d=item().d;
  if(onLane42())d.nodes[lane42].reject??=[];
  const rows=list42(d);
  idx=Math.min(rows.length,Math.max(onLane42()?0:1,pos));rows.splice(idx,0,n);panel='step';
 }
 function suggest(){
  const d=copy(item().d),text=byId('flMessage')?.value.trim();
  if(!text)return notice('Mô tả thay đổi cần thực hiện trên sơ đồ.');
  const q=simplify(text),previous=schedule(d);
  let note='',pos=onLane42()?lane42+1:idx+1,proposed;
  if(/cong no/.test(q)){
   pos=d.nodes.findIndex(n=>n.agent==='sales');if(pos<1)pos=1;
   proposed=node('agent','Kiểm tra công nợ',1,{agent:'finance',sensitive:true});
  }else if(/duyet|phe duyet|xac nhan/.test(q))proposed={...stage.approval(),approver:/toi duyet|minh duyet/.test(q)?'Tôi':/giam doc/.test(q)?'Giám đốc':'Trưởng phòng'};
  else if(/doi ten|dat ten/.test(q)){
   d.name=text.replace(/^.*?(?:thành|là|tên)\s*/iu,'').slice(0,96)||d.name;note='Đổi tên thành '+d.name;
  }else if(/xoa buoc|bo buoc/.test(q)){
   const i=+q.match(/buoc\s+(\d+)/)?.[1]||idx;
   if(!i||!d.nodes[i])return notice('Chọn một bước xử lý để bỏ.');
   note='Bỏ bước '+d.nodes[i].title;d.nodes.splice(i,1);pos=Math.max(0,i-1);
  }else if(/them.*(?:kho|ton)/.test(q)){
   proposed=node('agent','Đối chiếu tồn kho',4,{agent:'stock'});
   const before=d.nodes.findIndex(n=>n.agent==='sales');
   if(before>0&&/truoc/.test(q))pos=before;
  }else if(/them.*stem/.test(q))proposed=node('agent','Rà danh mục thiết bị',2,{agent:'stem'});
  else if(/them.*crm/.test(q))proposed=stage.action();
  else if(/them.*(?:thong bao|nhac)/.test(q))proposed=stage.notice();
  else{
   timing(text,d);if(schedule(d)!==previous)note='Đổi kích hoạt thành '+schedule(d);
  }
  if(proposed){
   d.nodes.splice(pos,0,proposed);
   note='Thêm “'+proposed.title+'” tại bước '+pos+'.';
   if(proposed.sensitive)note+=' Cần chuyển cho người có quyền tài chính. Không hiển thị công nợ cho Minh.';
  }
  if(!note)return notice('Thử “Thêm bước kiểm tra tồn kho” hoặc “Chạy lúc 8 giờ hằng ngày”.');
  preview={d,message:text,note,pos:Math.min(d.nodes.length-1,pos)};panel='preview';runId='';field42='';redraw();
 }
 function invalid(x){
  const d=x.d;
  if(d.policyDoc&&!policySource45(d))return 'Kiểm tra quyền đọc và phiên bản quy chế công tác phí.';
  if(d.policyDoc&&policySteps45(d)<0)return 'Giữ đúng thứ tự đối chiếu quy chế, Agent đề xuất bài học và duyệt đề xuất. Có thể khôi phục từ phiên bản đầu.';
  if(!d.name.trim()||d.nodes.length<2||nodes42(d).some(n=>!n.title.trim()))return 'Cần tên quy trình và ít nhất một bước xử lý có tên.';
  if(d.kind==='schedule'&&!d.at||d.kind==='event'&&!d.event.trim()||d.kind==='condition'&&!d.condition.trim()||d.kind==='parent'&&!find(d.parent))return 'Bổ sung điều kiện kích hoạt.';
  if(d.nodes.some(n=>n.reject?.some(v=>!allowedRevision42.includes(v.kind))))return 'Kiểm tra các bước xử lý khi yêu cầu sửa.';
  if(nodes42(d).some(n=>n.level>maxLevel(n)||(['approval','branch'].includes(n.kind)&&n.level!==3)))return 'Mức tự động hóa vượt giới hạn cho phép.';
  const references=(flow,seen=new Set())=>{
   if(seen.has(flow.id))return false;
   const next=new Set([...seen,flow.id]);
   return flow.d.nodes.filter(n=>n.kind==='child').every(n=>find(n.target)&&references(find(n.target),next));
  };
  if(!references(x))return 'Kiểm tra quy trình con. Thiếu đích hoặc có vòng lặp.';
  const seen=new Set([x.id]);let cursor=d;
  while(cursor?.kind==='parent'){
   if(seen.has(cursor.parent))return 'Các quy trình không thể chờ nhau kích hoạt.';
   seen.add(cursor.parent);cursor=find(cursor.parent)?.d;
  }
  return '';
 }
 function runPanel(x){
  const r=currentRun(),lastRun=store.history.find(h=>h.flowId===x.id);
  const start='<strong>Mô phỏng bản nháp</strong>'+(x.d.note?'<p>'+esc(x.d.note)+'</p>':'')+policyInfo45(x.d)+
   (x.d.nodes.some(n=>n.kind==='branch')?field('Giá trị mẫu · triệu đồng','<input id="flAmount" type="number" min="0" placeholder="Ví dụ 600" value="600">'):'<input type="hidden" id="flAmount" value="0">')+
   field('Kịch bản','<select id="flSim"><option value="ok">Kết nối ổn định</option><option value="error">Mất kết nối một lần</option></select>')+
   b('simulate','Bắt đầu','Play','flPrimary')+
   (lastRun?b('resume:'+lastRun.id,'Xem lượt gần nhất','History'):'')+
   '<p>Không ghi dữ liệu thật. Rút ngắn thời gian chờ và giả lập quyết định của người duyệt.</p>';
  if(!r)return start;
  const waiting=r.status==='Chờ duyệt',failed=r.status==='Lỗi kết nối';
  return '<div class="flRun '+(waiting||failed?'flWarn':'')+'"><b>'+esc(r.status)+'</b><p>'+esc(r.reason)+'</p><small>'+r.steps+'/'+path42(r).length+' bước · '+num(r.tokens)+' token mẫu</small></div>'+
   policyInfo45(r.snapshot,r)+(waiting?b('approve','Giả lập đồng ý','Check','flPrimary')+b('stop','Yêu cầu sửa','RotateCcw'):
    failed?b('retry','Thử lại bước lỗi','RefreshCw','flPrimary')+b('stop','Dừng tại đây','CircleStop'):
    b('again','Lượt thử mới','Play'))+
   (waiting||failed?b('transfer','Chuyển người xử lý','UserRoundCheck'):'')+
   (approval42(r,role34())?button('requests/sent/workflow-'+role34()+'-'+r.id,'Theo dõi phê duyệt','ClipboardCheck'):'')+
   '<strong>Nhật ký</strong><ul>'+r.events.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>'+b('monitor','Mở giám sát','Activity');
 }
 function event42(r,text){
  (r.eventTimes??=[])[r.events.length]=Date.now();
  r.events.push(text);
 }
 const gate42=n=>n&&(n.level===3||n.sensitive);
 const approver42=(r,n)=>n.approver==='Tôi'?'Nguyễn Minh':n.kind==='branch'?(r.amount>n.threshold?'Giám đốc':'Trưởng phòng'):n.sensitive?'Phòng tài chính':n.approver||'Người phụ trách';
 const actors42=n=>n.kind==='agent'?[n.agent]:n.kind==='team'?n.members||[]:[];
 const actorName42=(r,id)=>r.actorNames?.[id]||agent(id)?.name||id;
 // An explicit redo must reach the revision Agent without bypassing a human checkpoint.
 const supportsRedo42=n=>n.kind==='approval'&&Array.isArray(n.reject)&&
  n.reject.every(v=>allowedRevision42.includes(v.kind)&&!gate42(v))&&n.reject.some(v=>actors42(v).some(Boolean));
 function context42(r,n,step,state,at){
  const path=path42(r),done=path.slice(0,r.steps),next=path[step+1];
  const agentName=[...new Set(done.flatMap(actors42).filter(Boolean).map(id=>actorName42(r,id)))].join(', ');
  const brief=r.snapshot.note?.trim()||[r.snapshot.nodes[0]?.title,r.events[0],
   n.kind==='branch'?num(r.amount)+' triệu đồng':''].filter(Boolean).join(' · ');
  const work=done.filter(v=>actors42(v).length||v.kind==='data'||v.kind==='loop').map(v=>
   v.title+(v.source?' ('+v.source+')':v.level===1?' (đề xuất)':v.level===2?' (bản nháp)':''));
  const result=n.lessonApproval?proposal45:work.length?'Các bước đã chạy thử gồm '+work.join(' → ')+'.':'Lượt thử đã đến bước “'+n.title+'”. Chưa có kết quả từ Agent.';
  let warning='';
  if(r.status==='Lỗi kết nối')warning=r.reason;
  else if(n.kind==='branch'&&r.amount>n.threshold)warning='Giá trị mẫu '+num(r.amount)+' triệu đồng vượt ngưỡng '+num(n.threshold)+' triệu đồng.';
  let after=r.reason;
  if(state==='waiting')after=next?'Sau khi duyệt, lượt thử chuyển sang bước “'+next.title+'”.':'Duyệt để kết thúc lượt chạy thử.';
  if(n.lessonApproval&&!next&&['waiting','approved'].includes(state))after='Sau khi duyệt thử, người gửi có thể mở bản soạn từ lượt chạy. Không tự giao bài.';
  if(state==='rejected')after='Lượt thử đã dừng. Không chạy nhánh sửa hoặc các bước tiếp theo.';
  return {creator:'workflow',agentName,brief,result,warning,after,asOf:format28(at),
   canRedo:state==='waiting'&&r.rejected42==null&&supportsRedo42(n)};
 }
 // Read the actual trial snapshot, never the draft that may have changed since it ran.
 function approval42(r,owner){
  if(!r?.id||!Array.isArray(r.snapshot?.nodes)||!Array.isArray(r.events))return;
  const waiting=r.status==='Chờ duyệt',returned=r.rejected42!=null,rejected=r.declinedStep!=null;
  const step=rejected?r.declinedStep:waiting?r.steps:returned?r.rejected42:r.confirmed;
  if(!Number.isInteger(step)||(!waiting&&r.status==='Đã dừng'))return;
  const n=path42(r)[step];
  if(!gate42(n))return;
  const user=approver42(r,n),target=user==='Trưởng phòng'?'lead':user==='Giám đốc'?'ceo':'';
  const reviewer=target===owner?'':target;
  if(owner!==role34()&&(!preview34||reviewer!==role34()))return;
  const person=user==='Trưởng phòng'?'Lan · Trưởng phòng':user;
  const fields=[['Mã lượt thử',r.id],['Bước xử lý',n.title],['Trạng thái lượt thử',r.status]];
  if(r.snapshot.policyDoc){
   const doc=policySource45(r.snapshot);
   if(!doc||!policySource45(r.snapshot,owner))return;
   fields.push(['Căn cứ',doc.title+' · v'+doc.version],['Thay đổi',policyDiff45(doc)]);
  }
  if(n.kind==='branch')fields.push(['Giá trị mẫu',num(r.amount)+' triệu đồng'],['Ngưỡng duyệt',num(n.threshold)+' triệu đồng']);
  if(r.snapshot.note)fields.push(['Yêu cầu gốc',r.snapshot.note]);
  if(r.revisionInput)fields.push(['Yêu cầu Agent làm lại',r.revisionInput]);
  const log=r.events.map((text,i)=>[text,r.eventTimes?.[i]||r.created]);
  const at=log.at(-1)?.[1]||r.created,state=rejected?'rejected':waiting?'waiting':returned?'returned':'approved';
  return {id:r.id,owner,reviewer,kind:'workflow',title:r.name,summary:n.title,source:'Quy trình · Chạy thử',person,
   state,at,log,fields,...context42(r,n,step,state,at),...(rejected?{statusLabel:'Đã từ chối'}:{}),
   feedback:r.feedbackStep===step?r.feedback||'':'',step};
 }
 function approvals(){
  const me=role34(),rows=[];
  for(const owner of preview34&&['lead','ceo'].includes(me)?Object.keys(roles34):[me]){
   const history=load34('flow34-'+owner,null)?.history;
   if(!Array.isArray(history))continue;
   for(const r of history){
    const row=approval42(r,owner);
    if(row)rows.push(row);
   }
  }
  return rows.sort((a,b)=>b.at-a.at);
 }
 function review(owner,id,decision,note='',expectedStep){
  if(!preview34||!Object.hasOwn(roles34,owner)||owner===role34()||!['approve','return','reject','redo'].includes(decision))return false;
  const feedback=typeof note==='string'?note.trim():'';
  if(decision!=='approve'&&!feedback)return false;
  // Re-read the originator's latest run. No global role switch and no change of page.
  const data=load34('flow34-'+owner,null);
  const r=Array.isArray(data?.history)&&data.history.find(v=>v.id===id);
  const row=approval42(r,owner);
  if(!row||row.state!=='waiting'||row.reviewer!==role34()||(expectedStep!=null&&row.step!==expectedStep))return false;
  if(decision==='redo'&&!row.canRedo)return false;
  decide42(r,decision,feedback,owner,i=>data.items?.find(x=>x.id===i));
  if(!save34('flow34-'+owner,data))return false;
  if(key===owner)store=data;
  return true;
 }
 function openApproval(id){
  load();
  const r=store.history.find(v=>v.id===id);
  if(!r||!find(r.flowId)||!approval42(r,key))return false;
  open(r.flowId);runId=id;panel='run';redraw(true);reveal42();
  return true;
 }
 function decide42(r,decision,note='',owner=role34(),lookup=find){
  const n=path42(r)[r.steps];
  if(r.declinedStep!=null||r.status!=='Chờ duyệt'||!gate42(n))return;
  r.feedback=note;r.feedbackStep=r.steps;
  if(decision==='reject'){
   r.declinedStep=r.steps;r.status='Đã từ chối';r.reason=approver42(r,n)+' đã từ chối lượt thử · '+note;
   event42(r,r.reason);return;
  }
  if(decision==='redo'){
   r.revisionInput=note;
   event42(r,approver42(r,n)+' yêu cầu Agent làm lại · '+note);
  }else if(note)event42(r,approver42(r,n)+' · '+note);
  if(decision==='approve')return advance(r,true,owner,lookup);
  if(r.rejected42==null){
   r.rejected42=r.steps;event42(r,'Yêu cầu sửa · '+n.title);
   r.steps++;r.failAt=-1;advance(r,false,owner,lookup);
  }else{
   r.status='Cần chỉnh sửa';r.reason='Đã trả lại bản nháp để chỉnh sửa.';event42(r,r.reason);
  }
 }
 function advance(r,approval=false,owner=role34(),lookup=find){
  if(r.declinedStep!=null)return;
  const nodes=path42(r);
  r.status='Đang chạy';
  while(r.steps<nodes.length){
   const n=nodes[r.steps],user=approver42(r,n);
   if(gate42(n)&&!approval){
    r.status='Chờ duyệt';r.reason=user+' · '+n.title+(n.kind==='branch'?' · '+num(r.amount)+' triệu đồng':'');
    event42(r,'Trình '+user+' xác nhận bước '+r.steps);return;
   }
   if(approval&&r.confirmed!==r.steps){r.confirmed=r.steps;event42(r,user+' đã xác nhận mẫu')}
   approval=false;
   const denied=n.system&&n.kind==='action'&&n.level>=3&&!connect34.can(n.system,'write',owner);
   if(denied||r.failAt===r.steps){
    r.failAt=-1;r.status='Lỗi kết nối';r.reason=(denied?'Kiểm tra quyền ghi trên '+n.system:'Mất kết nối tại '+n.title)+'. Đã giữ các bước hoàn tất.';
    event42(r,r.reason);return;
   }
   const actors=actors42(n);
   if(actors.length){
    r.actorNames??={};
    for(const actor of actors)r.actorNames[actor]=actorName42(r,actor);
    if(r.revisionInput&&r.steps>r.rejected42)event42(r,'Đầu vào chạy thử của '+actors.map(id=>actorName42(r,id)).join(', ')+' · '+r.revisionInput);
   }
   const text=n.kind==='trigger'?schedule(r.snapshot,lookup):n.title+' · '+(desc(r.snapshot,n,lookup)||types[n.kind][0]);
   event42(r,text+(n.level===1?' · Chỉ đề xuất':n.level===2?' · Bản nháp':''));
   r.steps++;r.tokens+=n.kind==='agent'?250:n.kind==='team'?n.members.length*220:0;
  }
  if(r.rejected42!=null){
   r.status='Cần chỉnh sửa';
   r.reason=r.revisionInput?'Đã chạy thử nhánh sửa theo ý kiến người duyệt. Kiểm tra lại bản nháp trước khi trình.':'Đã trả lại bản nháp. Không thực hiện các bước của nhánh đồng ý.';
   return;
  }
  r.status='Hoàn tất';r.reason='Đã hoàn tất mô phỏng. Không có thay đổi trên hệ thống nguồn.';
 }
 function begin(x){
  const problem=invalid(x);if(problem)return notice(problem);
  const amount=Number(byId('flAmount').value);
  if(!Number.isFinite(amount)||amount<0||!byId('flAmount').value)return notice('Nhập giá trị lớn hơn hoặc bằng 0.');
  const n=x.d.nodes;
  const ids=nodes42(x.d).flatMap(v=>v.members||[v.agent]).filter(Boolean);
  if(!ids.every(canAssign31)||!monitor34.budgetCheck(['flow/'+x.id,...ids]))return;
  const fail=byId('flSim').value==='error',at=n.findIndex(v=>v.kind==='action');
  const r={id:id(),flowId:x.id,name:x.d.name,steps:0,amount,tokens:0,created:Date.now(),owner:'Nguyễn Minh',
   snapshot:copy(x.d),events:[],failAt:fail?(at>0?at:n.length-1):-1};
  store.history.unshift(r);runId=r.id;advance(r);
 }
 function action(command){
  load();const [,op,arg]=command.split(':'),x=item(),d=x?.d,r=currentRun();
  if(op==='monitor')return monitor34.open('background');
  if(op==='data')return tables34.navigate(arg);
  if(op==='policySource'){
   const doc=policySource45(r?.snapshot||d);
   return doc?api45.open(doc.id,1):notice('Kiểm tra lại quyền đọc và phiên bản quy chế.');
  }
  if(op==='lesson'){
   if(!x||!r||r.flowId!==x.id||r.id!==arg||!policyReady45(r)||!policySource45(r.snapshot))return notice('Cần lượt thử đã duyệt và quyền đọc đúng phiên bản quy chế.');
   return learn45.start('travel');
  }
  if(r?.snapshot?.policyDoc&&['approve','retry'].includes(op)&&!policySource45(r.snapshot))return notice('Kiểm tra lại quyền đọc và phiên bản quy chế.');
  if(op==='draft'){
   const text=byId('flCreate').value.trim();
   if(!text)return byId('flCreate').focus();
   const parsed=parseTeam33(text);
   if(parsed.unknown.length)return notice('Chưa tìm thấy Agent @'+parsed.unknown[0]+'.');
   const ids=parsed.assignments.map(a=>a.id);
   if(!ids.every(canAssign31))return;
   return fromChat(text,ids);
  }
  if(op==='new'){
   const form={...basic(),nodes:[stage.trigger(),stage.agent()]};
   form.name=page==='routines'?'Lịch tự động mới':'Quy trình mới';
   if(page==='routines')form.kind='schedule';
   add(form);syncLink();redraw(true);byId('flow34').querySelector('[data-flow="name"]')?.select();return;
  }
  if(['open','schedule','back'].includes(op)){choose(find(arg),op==='schedule'?'start':'');syncLink();redraw(true);return}
  if(!x)return;
  if(onLane42()&&idx<0&&!['add','insert'].includes(op))select42(lane42);
  return route42(op,arg,x,d,r);
 }
 function edit(fn){
  if(!item()||currentRun())return;
  stash42();runId='';preview=null;panel='step';fn(item().d);save();redraw();reveal42();
 }
 function move(from,to){
  const rows=list42(item().d),min=onLane42()?0:1;
  if(!rows[from]||from<min||to<min||to>=rows.length||from===to)return;
  edit(()=>{rows.splice(to,0,rows.splice(from,1)[0]);idx=to});
 }
 function problem42(x){
  const d=x.d;
  if(!d.name.trim()||d.kind==='schedule'&&!d.at||d.kind==='event'&&!d.event.trim()||d.kind==='condition'&&!d.condition.trim()||d.kind==='parent')return pickPanel42('start');
  if(d.nodes.length<2){select42('0');return pickPanel42('tool')}
  const bad=n=>!n.title.trim()||n.level>maxLevel(n)||n.kind==='child'&&!n.target;
  for(const [i,n] of d.nodes.entries()){
   if(bad(n)){select42(i);return pickPanel42('step')}
   const j=n.reject?.findIndex(bad)??-1;
   if(j>=0){select42(i+'~'+j);return pickPanel42('step')}
  }
  select42(Math.max(0,d.nodes.findIndex(n=>n.kind==='child')));pickPanel42('step');
 }
 function route42(op,arg,x,d,r){
  if(op==='close'){
   if(onLane42()&&idx===-1)select42(lane42);
   pickPanel42('');preview=null;redraw();return;
  }
  if(op==='undo'||op==='redo')return restore42(op==='undo');
  if(op==='orient'){
   orientation42=vertical42()?'horizontal':'vertical';redraw();return;
  }
  if(op==='example'){
   const field=byId('flMessage');field.value=byId('flow34').querySelector('[data-do="flow34:example:'+arg+'"]').textContent;
   field42=field.value;field.focus();return;
  }
  if(op==='copy'){
   const clone=copy(d);clone.name=(d.name+' · Bản sao').slice(0,130);
   add(clone);syncLink();redraw(true);return;
  }
  if(op==='problem'){notice(invalid(x));problem42(x);redraw();reveal42();return}
  if(op==='suggest')return suggest();
  if(op==='node'){select42(arg);pickPanel42('step')}
  else if(op==='insert'){
   select42(arg);pickPanel42('tool');
  }else if(['tool','step','versions','run','start','confirm','check','assist'].includes(op)){
   if(op==='confirm'&&invalid(x))return route42('problem','',x,d,r);
   if(op==='step'&&onLane42()&&idx===-1)select42(lane42);
   if(op==='tool'&&!panel){lane42=-1;idx=d.nodes.length-1}
   pickPanel42(op);
  }
  else if(op==='add'){
   if(onLane42()&&!allowedRevision42.includes(arg))return;
   return edit(()=>addNode(stage[arg]()));
  }
  else if(op==='member'){
   const n=list42(d)[idx],arr=n.members;
   if(arr.includes(arg)&&arr.length<3)return notice('Cần ít nhất hai Agent. Chọn thêm Agent trước khi bỏ.');
   return edit(()=>{n.members=arr.includes(arg)?arr.filter(a=>a!==arg):[...arr,arg];n.level=Math.min(n.level,maxLevel(n))});
  }
  else if(op==='up'||op==='down')return move(idx,idx+(op==='up'?-1:1));
  else if(op==='remove'&&(idx>0||onLane42()))return edit(()=>{
   const rows=list42(d);rows.splice(idx,1);
   if(onLane42()&&!rows.length)select42(lane42);else idx=Math.max(0,idx-1);
  });
  else if(op==='apply'&&preview){stash42();x.d=preview.d;idx=preview.pos;lane42=-1;preview=null;panel='step';save()}
  else if(op==='version'||op==='activate'){
   const error=invalid(x);if(error)return notice(error);
   if(dirty(x))x.versions.push({at:Date.now(),d:copy(d)});
   if(op==='activate')x.active=latest(x);
   panel=op==='activate'?'':'versions';runId='';
   if(save())notice((op==='activate'?'Đã bật mô phỏng':'Đã lưu')+' · v'+latest(x));
  }
  else if(op==='off'){x.active=0;save();notice('Đã tắt lịch và sự kiện của quy trình.')}
  else if(op==='restore'){stash42();x.d=copy(x.versions[+arg].d);idx=0;lane42=-1;panel='';save();notice('Đã khôi phục bản nháp từ v'+(+arg+1))}
  else if(op==='simulate'){begin(x);if(!currentRun())return;save()}
  else if(op==='again')runId='';
  else if(op==='resume')runId=arg;
  else if(r){
   if(op==='approve')decide42(r,'approve');
   else if(op==='retry'&&r.status==='Lỗi kết nối')advance(r,r.confirmed===r.steps);
   else if(op==='stop'&&r.status==='Chờ duyệt')decide42(r,'return');
   else if(op==='stop'&&r.status==='Lỗi kết nối'){
    r.status='Đã dừng';r.reason='Giữ lại bản nháp và nhật ký để chỉnh sửa.';event42(r,r.reason);
   }
   else if(op==='transfer'&&['Chờ duyệt','Lỗi kết nối'].includes(r.status)){r.status='Đã dừng';r.reason='Đã chuyển cho Trưởng phòng trong mô phỏng. Không tự bỏ qua bước duyệt.';event42(r,r.reason)}
   save();
  }
  if(['simulate','approve','stop','transfer','retry'].includes(op)){syncMail40();menuView()}
  redraw();reveal42();
 }
 function update(e){
  const el=e.target,k=el.dataset.flow;
  if(!k||!el.closest('#flow34')||!item())return;
  const x=item(),d=x.d,base=panel==='start'||idx===0&&!onLane42(),n=base?d:list42(d)[idx];
  if(typing42!==el){stash42();typing42=el}
  let v=el.value.trim();
  if(el.type==='number')v=Math.max(1,Math.min(Number(el.max),Math.round(Number(v)||1)));
  if(['level','scope'].includes(k))v=Number(v);
  if(k==='tableId')n.source=tables34.list().find(t=>t.id===v)?.title||'Lịch và hộp thư';
  if(k==='threshold'&&n.title==='Giá trị trên '+n.threshold+' triệu?')n.title='Giá trị trên '+v+' triệu?';
  if(k==='startTitle')d.nodes[0].title=v;else n[k]=v;
  if(!base)n.level=Math.min(n.level,maxLevel(n));
  save();
  if(e.type==='change'&&(el.tagName==='SELECT'||el.type==='number'||el.type==='time'))redraw();
  else{
   const root=byId('flow34'),summary=root.querySelector('.flHead h1');
   summary.textContent=byId('crumb42').textContent=d.name||'Chưa đặt tên';summary.title=d.name;
   root.querySelector('.state42').textContent=state42(x);
   byId('health42').innerHTML=health42(x);
   root.querySelector('[data-do="flow34:undo"]').disabled=false;
   root.querySelector('[data-do="flow34:redo"]').disabled=true;
   byId('flWorld').outerHTML=canvas(d);mount42();
  }
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='flMessage')field42=e.target.value;
  if(e.target.matches('#flow34 input[type=text],#flow34 input:not([type]),#flow34 textarea'))update(e);
 });
 document.addEventListener('change',e=>{if(e.target.matches('#flow34 select,#flow34 input[type=number],#flow34 input[type=time]'))update(e)});
 document.addEventListener('click',e=>{
  const menu=document.querySelector('#flow34 .more42[open]');
  if(menu&&!menu.contains(e.target))menu.open=false;
 });
 mobile42.addEventListener('change',()=>{if(hasEditor42()&&!orientation42)redraw()});
 document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Enter'&&e.target.id==='flCreate'){e.preventDefault();action('flow34:draft');return}
  if(!hasEditor42()||drawer29||document.querySelector('dialog[open]'))return;
  if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='flMessage'){e.preventDefault();suggest();return}
  if(e.key==='Escape'){
   const m=document.querySelector('.more42[open]');
   if(m){m.open=false;return}
   if(panel)action('flow34:close');
  }
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('textarea,input,select,[contenteditable]')){
   e.preventDefault();restore42(!e.shiftKey);
  }
 });
 document.addEventListener('dragstart',e=>{
  const el=e.target.closest('#flow34 [draggable=true]');if(!el||currentRun())return;
  drag={tool:el.dataset.tool,key:el.dataset.node};e.dataTransfer.setData('text/plain',el.innerText);e.dataTransfer.effectAllowed='move';
 });
 document.addEventListener('dragover',e=>{
  if(!drag||!e.target.closest('#flCanvas')||currentRun())return;
  e.preventDefault();const target=e.target.closest('.flStage');
  byId('flCanvas').querySelector('.flOver')?.classList.remove('flOver');target?.classList.add('flOver');
 });
 document.addEventListener('drop',e=>{
  if(!drag||!e.target.closest('#flCanvas')||currentRun())return;
  e.preventDefault();
  const dest=e.target.closest('.flStage')?.querySelector('[data-node]')?.dataset.node;
  const former=selected42(),source=drag;drag=null;
  if(source.tool){
   if(dest)select42(dest);
   if(onLane42()&&!allowedRevision42.includes(source.tool)){select42(former);return notice('Chọn một bước phù hợp với nhánh yêu cầu sửa.')}
   return edit(()=>addNode(stage[source.tool]()));
  }
  if(!dest)return;
  select42(dest);const to=idx,toLane=lane42;select42(source.key);
  if(lane42!==toLane||to===idx||!onLane42()&&!to){select42(former);return}
  move(idx,to);
 });
 document.addEventListener('dragend',()=>{drag=null;byId('flCanvas')?.querySelector('.flOver')?.classList.remove('flOver')});
 return {view,action,open,approvals,review,openApproval,mount:mount42,editing:hasEditor42,folded:()=>fold42,toggleMenu:()=>{fold42=!fold42;syncLayout29();revealNav34()},fromChat,fromGoal,list,history,select(i,routine){load();choose(find(i),routine?'start':'')},reset(){load();choose(null)}};
})();
