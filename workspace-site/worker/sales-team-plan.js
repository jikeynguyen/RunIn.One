// Build a local plan only. No timer, storage writes, file transfer or approval takes place here.
const teamRole33=id=>agent(id)?.base||id;

function teamMembers33(assignments,base){
 const selected=new Map();
 for(const {id,text='',depends=[]} of assignments.length?assignments:base.ids.map(id=>({id}))){
  if(!agent(id)||id==='auto')continue;
  const job=selected.get(id)||{id,text:'',depends:[]};
  const brief=text.trim();
  if(brief&&!job.text.split('\n').includes(brief))job.text+=(job.text?'\n':'')+brief;
  job.depends=[...new Set([...job.depends,...depends])];
  selected.set(id,job);
 }
 return [...selected.values()];
}

// Keep dependencies explicit where supplied. In a shared quote, pricing and inventory are independent.
function teamOrder33(members,plan){
 const jobs=new Map(members.map(j=>[j.id,j]));
 for(const j of members)j.depends=j.depends.filter(id=>id!==j.id&&jobs.has(id));
 const reaches=(from,id,visited=new Set())=>{
  if(from===id)return true;
  if(visited.has(from))return false;
  visited.add(from);return jobs.get(from).depends.some(next=>reaches(next,id,visited));
 };
 const quote=plan.trade?.intent==='quote';
 for(const j of members){
  if(j.depends.length)continue;
  const role=teamRole33(j.id);
  const before=quote?({sales:['stock','finance'],docs:['stock','finance','sales'],review:['docs','sales']})[role]:
   plan.localWork&&role==='sales'?['personal','docs']:null;
  if(before)j.depends=members.filter(x=>before.includes(teamRole33(x.id))&&!reaches(x.id,j.id)).map(x=>x.id);
 }
 const sorted=[];
 while(jobs.size){
  const ready=[...jobs.values()].filter(j=>j.depends.every(id=>!jobs.has(id)));
  if(!ready.length)return null;
  for(const j of ready){sorted.push(j);jobs.delete(j.id)}
 }
 return sorted;
}

// Resolve only an omitted object. Never silently replace an unknown SKU, product, warehouse or customer.
function teamContext33(query,plan,c){
 const t=plan.trade;
 if(c.selection||!t?.needsChoice||t.choices?.length||t.needFile||(!c.task&&!c.previous?.trade))return plan;
 const extra=clean28(query).replace(/\b(kiem tra|tra cuu|ton kho|kiem kho|tra ton|hang ton|thoi gian|ngay|khi nao|hang ve|hang dang ve|van chuyen|lap dat|tinh|chi phi|phi|tong hop|ket qua|phuong an|soan|lap|chuan bi|bao gia|ban nhap|san pham|mat hang|lo hang|giao hang|so luong|duyet|trinh|hai|ca|cac|tren|truoc|vua roi|do|nay|cho|minh|toi|va|roi|giup|cung|nhe|chiec|cai|bo|\d+)\b/g,' ').trim();
 if(extra||(/\d/.test(query)&&t.qty==null))return plan;
 const lookup=t.intent==='quote'?'Soạn báo giá':'Kiểm kho';
 const next=plan26(lookup+(t.qty!=null?' số lượng '+t.qty:''),'auto',c);
 return next.trade?.x||next.trade?.choices?.length?next:plan;
}

function teamPermission33(id,job){
 const a=agent(id),live=studioStore31.get(id)?.versions.at(-1)?.spec;
 if(!live)return '';
 if(!live.available)return a.name+' đang tạm dừng.';
 for(const i of job.skills||[0]){
  const skill=a.skills[i];
  if(!live.tools.includes(skill))return a.name+' chưa được dùng công cụ “'+skill+'”.';
  if(live.review.includes(skill))return 'Cần xác nhận công cụ “'+skill+'” của '+a.name+' trước khi chạy.';
 }
 for(const i of job.sources||[0]){
  if(!live.sources.includes(a.sources[i]))return a.name+' chưa được dùng nguồn “'+a.sources[i]+'”.';
 }
 if(Math.ceil(job.result.length/3)>live.maxTokens)return 'Kết quả vượt hạn mức token của '+a.name+'.';
 return '';
}

function teamQuoteJob33(role,t,request){
 const {x,qty,customer,sourceName,asOf,priceLabel}=t;
 const stock=available28(x,qty),sample=t.source===sample28.id&&x.sku==='KS-200';
 const total=x.price&&qty&&Number.isSafeInteger(x.price*qty)?num(x.price*qty)+' đ trước VAT':'';
 const amount=total?num(qty)+' '+x.unit+' × '+num(x.price)+' đ = '+total+'.':
  x.price?'Đơn giá '+num(x.price)+' đ/'+x.unit+' trước VAT.':'Chưa có giá bán được phép xem.';
 const who=customer?' cho '+customer:'';
 if(role==='stock'){
  const arrival=sample?' 40 chiếc đang đặt, chưa xác nhận ngày về.':/hang ve|ngay ve|thoi gian/.test(request)?' Chưa có lịch hàng về.':'';
  return {brief:'Kiểm tra tồn kho',source:sourceName+' · '+asOf,result:x.sku+' · '+x.store+' · '+stock+arrival,skills:qty?[0,1]:[0],sources:arrival?[0,1]:[0]};
 }
 if(role==='finance'){
  const costs=/lap dat|van chuyen|giao hang|chi phi/.test(request);
  const extra=costs?(sample&&qty?'Lắp đặt dự kiến '+num(qty*2500000)+' đ, tách riêng khỏi giá thiết bị.':'Chưa có định mức lắp đặt cho mặt hàng này.')+' Chưa có phí vận chuyển được xác nhận.':'';
  return {brief:costs?'Tính tiền hàng và phí lắp đặt':'Tính tiền hàng',source:priceLabel+(costs&&sample?' · Định mức lắp đặt':''),result:[amount,extra].filter(Boolean).join(' '),extra,skills:costs?[0,1]:[0],sources:costs?[0,1]:[0]};
 }
 if(role==='sales'){
  const caveat=qty&&(!x.available||x.stock<qty)?' Cần kho xác nhận lịch giao.':'';
  return {brief:t.intent==='quote'?'Tổng hợp báo giá':'Đối chiếu giá bán',source:priceLabel,result:x.name+who+' · '+amount+caveat,skills:[0,1],sources:[1]};
 }
 if(role==='docs')return {brief:'Chuẩn bị nội dung báo giá',source:'Mẫu báo giá',result:'Báo giá '+(qty?num(qty)+' ':'')+x.name+who+'. Chưa gửi khách hàng.',skills:[2],sources:[1]};
 if(role==='review')return {brief:'Rà soát hồ sơ',source:'Quy trình báo giá',result:(customer?'':'Cần bổ sung khách hàng. ')+'Minh xác nhận trình, Lan duyệt nội bộ. Chưa tự gửi hoặc duyệt.',skills:[0,1],sources:[1]};
}

// A Word request may use a specific, already resolved quote in this task. No fallback to another project.
function teamWord33(query,c,base){
 const current=base.trade,prev=c.previous?.trade;
 const rec=c.task&&owned29(c.task);
 const ref=clean28(query).replace(/\b(chuyen|xuat|tao|soan|lam|thanh|sang|ra|mot|file|tep|dinh dang|ban|nhap|word|docx|bao gia|vua roi|vua lap|tren|do|nay|truoc|cho|giup|toi|minh|ho|nhe|hay)\b/g,' ').trim()==='';
 const pending=prev?.needsChoice||prev?.awaitQuantity;
 if(ref&&pending)return c.previous;
 const related=rec&&(!prev||c.previous.record===rec.id||sameLine29(rec,prev));
 const t=current?.x?current:ref&&related?{...rec,intent:'quote'}:ref?prev:null;
 if(!t?.x||t.intent!=='quote'||t.awaitQuantity||t.needsChoice||t.source!==source28?.id||!t.qty||!t.x.price||!Number.isSafeInteger(t.qty*t.x.price))
  return current?.needsChoice&&!ref?base:answer28('docs','Cần chọn báo giá',['Mở đúng công việc có báo giá, xác nhận mã hàng, số lượng và giá bán rồi yêu cầu tạo bản Word.']);
 const title='Báo giá '+t.x.name+(t.customer?' · '+t.customer:'');
 const lines=['Khách hàng · '+(t.customer||'Cần bổ sung'),t.x.sku+' · '+t.x.name,
  num(t.qty)+' '+t.x.unit+' × '+num(t.x.price)+' đ = '+num(t.qty*t.x.price)+' đ trước VAT.',
  'Chưa bao gồm vận chuyển và lắp đặt. Thời gian giao hàng cần xác nhận.'];
 const document33={title,lines};
 if(current?.x)return {...base,document33};
 return answer28('docs',title,['Đã chuẩn bị bản nháp Word. Minh cần kiểm tra trước khi sử dụng.'],{link:'docs',document33});
}

function teamPlan33(query,assignments=[],context={},basePlan=plan26(query,'auto',context)){
 const members=teamMembers33(assignments,basePlan),q=clean28(query);
 const word=/\b(word|docx)\b/.test(q)&&members.some(j=>teamRole33(j.id)==='docs');
 if(!members.length||members.length===1&&!word)return basePlan;
 const assemble=(plan,jobs)=>({
  ...plan,team:jobs,ids:jobs.map(j=>j.id),
  steps:jobs.map(({id,brief,source,result})=>({id,label:brief,source,detail:result}))
 });
 const hold=plan=>assemble(plan,members.map(({id,text})=>({
  id,brief:text||plan.title,depends:[],result:plan.lines[0],source:'RunIn.One',blocked:true
 })));
 if(basePlan.blocked||basePlan.unavailable)return hold(basePlan);
 // Check independent clauses too. A draft request in one clause cannot authorize sending in another.
 for(const {id,text} of members){
  if(!text)continue;
  const part=plan26(text,teamRole33(id),context);
  if(part.blocked||part.unavailable)return hold(part);
 }
 let plan=teamContext33(query,basePlan,context);
 if(word)plan=teamWord33(query,context,plan);
 const t=plan.trade;
 if(t?.x&&!context.selection&&members.some(j=>j.text)){
  const quantities=new Set(members.map(j=>qty28(j.text,t.x)).filter(n=>n!=null));
  if(quantities.size>1)return hold(answer28('sales','Cần xác nhận số lượng',['Các yêu cầu có số lượng khác nhau. Minh muốn sử dụng bao nhiêu '+t.x.unit+' cho '+t.x.sku+'?'],{trade:{...t,qty:null,awaitQuantity:true}}));
 }
 if(t?.choices?.length||t?.awaitQuantity){
  for(const {id} of members){
   if(!['stock','sales'].includes(teamRole33(id)))continue;
   const denied=teamPermission33(id,{result:plan.lines.join(' '),sources:teamRole33(id)==='sales'?[1]:[0]});
   if(denied)return hold(answer28(id,'Giới hạn quyền',[denied],{blocked:true}));
  }
 }
 if(plan.blocked||plan.unavailable||t?.needsChoice||t?.awaitQuantity||(!plan.link&&!t&&!plan.invoice))return hold(plan);
 const ordered=teamOrder33(members,plan);
 if(!ordered)return hold(answer28('personal','Cần làm rõ thứ tự',['Các Agent đang chờ kết quả của nhau. Hãy chọn việc cần làm trước.']));
 const jobs=[],lines=[...plan.lines];
 for(const {id,text,depends} of ordered){
  const role=teamRole33(id),a=agent(id),instruction=text||query;
  let detail;
  if(role==='docs'&&plan.document33){
   detail={brief:'Soạn bản Word',result:'Đã chuẩn bị bản nháp Word. Minh cần kiểm tra trước khi sử dụng.',source:'Báo giá trong công việc',skills:[2],sources:[1]};
  }else if(t?.x)detail=teamQuoteJob33(role,t,clean28(instruction));
  if(!detail){
   const own=plan.steps.filter(s=>s.id===role);
   // Independent calendar, project, inbox and document clauses use the same scoped planner as chat.
   const scoped=own.length?plan:plan26(instruction,role,{...context,selection:null});
   if(scoped.blocked||scoped.unavailable)return hold(scoped);
   const steps=scoped.steps.filter(s=>s.id===role);
   if(!steps.length||(!scoped.link&&!scoped.invoice)){
    const reason=steps.length?scoped.lines[0]:'Hãy ghi rõ phần việc của '+a.name+' trong yêu cầu này.';
    return hold(answer28(id,'Cần làm rõ nhiệm vụ',[reason]));
   }
   const source=[...new Set(steps.map(s=>s.source))];
   const indices=source.map(s=>a.sources.indexOf(s)).filter(i=>i>=0);
   detail={brief:steps[0].label,result:scoped.invoice?scoped.lines[0]:steps.map(s=>s.detail).join(' '),
    source:source.join(' · '),sources:indices.length?indices:[0]};
   if(!own.length)detail.extra=scoped.lines.join(' ');
  }
  const denied=teamPermission33(id,detail);
  if(denied)return hold(answer28(id,'Giới hạn quyền',[denied],{blocked:true}));
  if(detail.extra&&!lines.includes(detail.extra))lines.push(detail.extra);
  jobs.push({id,brief:text||detail.brief,depends,result:detail.result,source:detail.source,blocked:false});
 }
 return assemble({...plan,lines},jobs);
}
