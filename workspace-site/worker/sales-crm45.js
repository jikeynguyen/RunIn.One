// Local customer records share a stable customer code. Source prices and delivery events stay separate.
const crm45=(function(){
 const accounts=[
  {id:'KH-CVA',name:'THCS Sao Khuê',project:'sao-khue',contact:'Cô Thu',group:'stem-saokhue',value:580000000,due:18600000,invoice:'HĐ-241',legacy:['BG-STEM-003'],alias:'sao khue'},
  {id:'KH-BM',name:'Bệnh viện Bình Minh',project:'binh-minh',contact:'Anh Hải',group:'binh-minh',value:16000000000,due:75000000,invoice:'HĐ-305',legacy:['BG-BM-001'],alias:'binh minh'},
  {id:'KH-AL',name:'Trường An Phúc',project:'an-phuc',contact:'Cô Ánh',group:'an-phuc',value:12000000,due:0,legacy:[],alias:'an phuc'},
  {id:'KH-ALONG',name:'Trường Hòa An',project:'hoa-an',contact:'Thầy Tâm',group:'hoa-an',value:72000000,due:6400000,invoice:'HĐ-414',legacy:['BG-AL-002'],alias:'hoa an'}
 ];
 const key='crm-quotes',who=id=>accounts.find(a=>a.id===id),money=n=>num(n)+' đ';
 const permitted=()=>preview34&&['staff','lead','ceo'].includes(role34())&&security45.policy('internal').read;
 const staff=()=>permitted()&&role34()==='staff',finance=()=>permitted()&&['lead','ceo'].includes(role34())&&security45.policy('sensitive').read;
 const list=()=>api45.get(key,[]),find=id=>list().find(r=>r.id===id),stamp=r=>r.log.at(-1)?.[1]||0;
 const writable=r=>['draft','returned'].includes(r.state);
 const readable=r=>r&&permitted()&&(staff()||!writable(r));
 const total=r=>r.lines.reduce((v,x)=>v+x.qty*x.price,0);
 const signed=r=>JSON.stringify([r.customer,r.source,r.asOf,r.lines,r.note]);
 const status=r=>r.sent?'Chờ phản hồi':r.state==='approved'?'Chờ gửi':state28[r.state][0];
 const channel=a=>listeningRows37.find(v=>v.id===a.group);
 const recipient=a=>[a.contact,listening37.channelName(channel(a).channel),channel(a).name].join(' · ');
 const lineText=x=>`${x.name} · ${x.store} · ${num(x.qty)} ${x.unit} × ${money(x.price)} = ${money(x.qty*x.price)}`;
 const warning=r=>r.lines.filter(x=>!x.available||x.qty>x.stock).map(x=>x.sku+' · '+x.store+' · '+available28(x,x.qty)).join(' ');
 const pick=(cmd,label,i='',style='')=>button('crm45:'+cmd,label,i,style);
 const primary=(cmd,label,i='')=>pick(cmd,label,i,'c45primary');
 let customer=accounts[0],draft=null,opened='',mode='',search='',role='';
 function persist(r,event){
  const items=list(),old=items.find(v=>v.id===r.id);
  if((old?stamp(old):0)!==stamp(r))return false;
  const item={...r,log:[...r.log,[event,Math.max(Date.now(),stamp(r)+1)]]};
  if(api45.put(key,[item,...items.filter(v=>v.id!==r.id)])===false)return false;
  return item;
 }
 function approvals(){
  if(!permitted()||!['staff','lead'].includes(role34()))return [];
  return list().filter(r=>staff()||r.state==='waiting').map(r=>{
   const a=who(r.customer);
   return {kind:'multi',id:r.id,owner:'staff',reviewer:'lead',person:owner28,creator:r.creator,
    title:'Báo giá · '+a.name,summary:money(total(r))+' · '+r.lines.length+' dòng · '+a.id,
    agentName:r.creator==='agent'?agent('sales').name:'',brief:r.brief,result:r.original||'',step:r.version,
    state:r.state,statusLabel:status(r),at:stamp(r),asOf:r.asOf,log:r.log,feedback:r.feedback,
    source:r.sourceName,warning:warning(r),after:r.sent?'Đã gửi thử. Đang chờ phản hồi.':'Chỉ duyệt nội bộ. Minh kiểm tra và xác nhận gửi thử riêng.',
    fields:[['Khách hàng',a.id+' · '+a.name],...r.lines.map(x=>[x.sku,lineText(x)]),
     ['Tổng trước VAT',money(total(r))],['Phiên bản','v'+r.version],...(r.note?[['Ghi chú',r.note]]:[])]};
  });
 }
 function review(owner,id,decision,note='',step){
  const r=find(id);
  if(!permitted()||role34()!=='lead'||owner!=='staff'||r?.state!=='waiting'||(step!=null&&step!==r.version)||
   !['approve','reject','return'].includes(decision)||typeof note!=='string'||(decision!=='approve'&&!note.trim()))return false;
  const state={approve:'approved',reject:'rejected',return:'returned'}[decision];
  return !!persist({...r,state,feedback:note.trim(),approved:state==='approved'?signed(r):'',previous:signed(r)},
   'Lan · '+state28[state][0]+' · v'+r.version+(note.trim()?' · '+note.trim():''));
 }
 function paint(){
  const el=byId('crm45');
  if(page==='customers'&&el)el.outerHTML=view();
  else go('customers');
 }
 function reset(){mode='';draft=null;opened=''}
 function open(id){
  const r=find(id);
  if(!readable(r))return notice('Không có quyền mở báo giá này.');
  reset();role=role34();customer=who(r.customer);opened=id;
  if(staff()&&writable(r))draft=r;
  paint();
 }
 function item(x,qty=1){
  if(!x)return {sku:'',store:'',qty};
  const {sku,name,store,price,stock,unit,available}=x;
  return {sku,name,store,price,stock,unit,available,qty};
 }
 function begin(a,lines,brief=''){
  if(!staff())return notice('Chỉ Minh có thể lập báo giá trong bản mẫu.');
  if(!source28)return notice('Mở lại nguồn hàng trước khi lập báo giá.','data-source');
  reset();customer=a;role=role34();
  draft={id:'BGN-'+unique28(),customer:a.id,state:'draft',version:0,source:source28.id,sourceName:source28.label,
   asOf:source28.asOf,lines,creator:brief?'agent':'employee',brief:brief||'Lập báo giá cho '+a.name,note:'',log:[]};
  if(brief)draft.original=lines.map(x=>x.sku&&x.store&&x.price&&x.qty?lineText(x):'Cần xác định mã hàng, kho và số lượng').join('\n');
  paint();
 }
 function fromChat(text){
  if(!staff()||typeof text!=='string')return false;
  const s=clean28(text);
  if(!/\bbao gia\b/.test(s))return false;
  const matches=accounts.filter(a=>phrase28(s,a.alias)||phrase28(s,clean28(a.id)));
  const parts=simplify(text).split(/[,;\n+]|\bva\b/),codes=parts.map(p=>p.match(/\b[a-z][a-z0-9]*-\d+[a-z0-9]*\b/i)?.[0]).filter(Boolean);
  if(!/\bnhieu (dong|ma|kho|mat hang)\b/.test(s)&&codes.length<2)return false;
  if(matches.length!==1||!source28)return false;
  const lines=[];
  for(const p of parts){
   const sku=p.match(/\b[a-z][a-z0-9]*-\d+[a-z0-9]*\b/i)?.[0];
   if(!sku)continue;
   const hits=source28.items.filter(x=>simplify(x.sku)===sku);
   const x=hits.length===1?hits[0]:hits.find(v=>stores28(v).some(t=>phrase28(clean28(p),t)));
   const n=p.replace(sku,' ').match(/\b\d+\b/g);
   const line=item(x,n?.length===1?Number(n[0]):'');
   if(!x&&hits.length)line.sku=hits[0].sku;
   lines.push(line);
  }
  begin(matches[0],lines.length?lines:[item(null),item(null)],text);return true;
 }
 function invalid(r){
  if(!source28||r.source!==source28.id||r.asOf!==source28.asOf)return 'Nguồn hàng đã thay đổi. Hãy đối chiếu lại mã, kho và giá.';
  if(!r.lines.length)return 'Thêm ít nhất một dòng hàng.';
  const seen=new Set();
  for(const [i,x] of r.lines.entries()){
   const prefix='Dòng '+(i+1)+' · ',k=JSON.stringify([x.sku,x.store]);
   const actual=source28.items.find(v=>v.sku===x.sku&&v.store===x.store);
   if(!actual)return prefix+'Chọn mã hàng và kho.';
   if(seen.has(k))return prefix+'Trùng mã và kho. Gộp số lượng vào cùng dòng.';
   seen.add(k);
   if(!Number.isSafeInteger(x.price)||x.price<=0||x.price!==actual.price)return prefix+'Thiếu giá bán hợp lệ.';
   if(!/^[1-9]\d{0,5}$/.test(x.qty)||!Number.isSafeInteger(x.qty*x.price))return prefix+'Nhập số nguyên từ 1 đến 999.999 và kiểm tra thành tiền.';
  }
  return Number.isSafeInteger(total(r))?'':'Tổng tiền vượt giới hạn tính toán.';
 }
 function save(submit){
  const msg=invalid(draft);
  if(msg)return notice(msg);
  const r={...draft,lines:draft.lines.map(x=>({...x,qty:Number(x.qty)})),note:draft.note.trim()};
  if(submit&&r.previous===signed(r))return notice('Cần thay đổi báo giá hoặc ghi chú theo phản hồi của Lan.');
  if(submit&&mode!=='confirm'){mode='confirm';paint();return}
  if(submit){r.version++;r.state='waiting';r.feedback=''}
  const text=(submit?'Minh · Trình Lan duyệt v'+r.version:'Minh · Lưu nháp')+' · '+money(total(r));
  const next=persist(r,text+(submit?' · '+r.lines.map(lineText).join(' / ')+(r.note?' · '+r.note:''):''));
  if(!next)return notice('Chưa lưu được báo giá. Kiểm tra lại hồ sơ.');
  reset();opened=r.id;paint();notice(text);
 }
 function send(r,op){
  if(!staff()||r.state!=='approved'||r.sent||signed(r)!==r.approved)return notice('Chỉ được gửi đúng phiên bản đã duyệt một lần.');
  if(op==='send'){mode='send';paint();return}
  if(mode!=='send')return;
  const failed=op==='fail',at=Date.now(),to=recipient(customer);
  const event='Minh · '+(failed?'Gửi thử lỗi':'Đã gửi thử')+' · v'+r.version+' · '+to;
  const saved=persist({...r,sent:failed?null:{at,to,version:r.version},failed},event);
  if(!saved)return notice('Không lưu được kết quả gửi thử.');
  mode='';paint();notice(failed?'Gửi thử chưa thành công. Có thể thử lại.':'Đã gửi thử, đang chờ phản hồi.');
 }
 function action(cmd){
  const [,op,arg]=cmd.split(':'),i=Number(arg);
  if(!permitted()||page!=='customers')return;
  if(op==='choose'&&who(arg)){reset();customer=who(arg);paint();return}
  if(op==='back'){reset();paint();return}
  if(op==='open')return open(arg);
  if(!staff())return;
  if(op==='task')return api45.createTask({key:'crm-'+customer.id,title:'Theo dõi '+customer.name,brief:customer.id+' · '+channel(customer).summary,docId:customer.id==='KH-CVA'?'cva':''});
  if(op==='doc'&&customer.id==='KH-CVA'&&api45.doc('cva'))return api45.open('cva');
  if(op==='new'){
   const demo=source28===sample28&&customer.id==='KH-CVA';
   return begin(customer,demo?[item(sample28.items.find(x=>x.sku==='ST-01'),30),item(sample28.items.find(x=>x.sku==='MH-75'&&x.store==='TP.HCM'))]:[item(null),item(null)]);
  }
  if(['send','confirmSend','fail'].includes(op)){
   const r=find(opened);if(r&&r.customer===customer.id)send(r,op);return;
  }
  if(op==='cancel'){mode='';paint();return}
  if(!draft||!writable(draft))return;
  if(op==='submit'||op==='save')return save(op==='submit');
  if(mode)return;
  if(op==='add')draft.lines.push(item(null));
  if(op==='remove'&&draft.lines[i]&&draft.lines.length>1)draft.lines.splice(i,1);
  if(op==='refresh'&&source28){
   draft.lines=draft.lines.map(x=>item(source28.items.find(v=>v.sku===x.sku&&v.store===x.store),x.qty));
   Object.assign(draft,{source:source28.id,sourceName:source28.label,asOf:source28.asOf});
  }
  paint();
 }
 function totals(r){
  const msg=invalid(r);
  return `<div class="c45total"><span>Tổng trước VAT</span><b>${msg?'—':money(total(r))}</b></div>`+
   (msg?alertBox(msg):warning(r)?alertBox(warning(r)):'')+'<small>Chưa gồm vận chuyển và lắp đặt. Chưa giữ hàng hoặc cam kết lịch giao.</small>';
 }
 function alertBox(s){return '<p class="c45alert">'+esc(s)+'</p>'}
 function choices(items,current,label){
  return `<option value="">${label}</option>`+items.map(([id,text])=>`<option value="${esc(id)}"${id===current?' selected':''}>${esc(text)}</option>`).join('');
 }
 function result(x){
  const valid=x.price&&/^[1-9]\d{0,5}$/.test(x.qty)&&Number.isSafeInteger(x.qty*x.price);
  return `<b>${valid?money(x.qty*x.price):'—'}</b><small>${esc(x.store?(x.price?money(x.price)+'/'+x.unit:'Chưa có giá'):'')}</small>`;
 }
 function editor(r){
  const catalog=source28?.items||[],same=r.source===source28?.id;
  const options=[...new Map(catalog.map(x=>[x.sku,[x.sku,x.sku+' · '+x.name]])).values()];
  const controls=mode==='confirm'?pick('cancel','Quay lại sửa')+primary('submit','Xác nhận trình Lan','Send'):
   pick('save','Lưu nháp','FileCheck2')+primary('submit',r.state==='returned'?'Trình lại':'Trình duyệt','Send');
  const lines=r.lines.map((x,i)=>{
   const stores=catalog.filter(v=>v.sku===x.sku).map(v=>[v.store,v.store]);
   return `<div class="c45line"><label>Mã hàng<select data-line="${i}" data-key="sku">${choices(options,x.sku,'Chọn sản phẩm')}</select></label>
    <label>Kho<select data-line="${i}" data-key="store">${choices(stores,x.store,'Chọn kho')}</select></label>
    <label>Số lượng<input type="number" min="1" max="999999" inputmode="numeric" data-line="${i}" data-key="qty" value="${esc(x.qty)}"></label>
    <span id="c45amount${i}">${result(x)}</span>${r.lines.length>1?pick('remove:'+i,'Bỏ','X'):'<span></span>'}
    <small id="c45stock${i}">${x.store?esc(available28(x,x.qty)):''}</small></div>`;
  }).join('');
  const form=mode==='confirm'?summary(r):!same?summary(r)+(source28?pick('refresh','Đối chiếu với nguồn đang chọn','RefreshCw'):button('data-source','Chọn nguồn','Database')):
   lines+pick('add','Thêm dòng','Plus')+`<label class="c45note">Ghi chú cho người duyệt<textarea id="c45note" maxlength="500" rows="2">${esc(r.note)}</textarea></label>`;
  return `<section class="c45panel"><div class="c45bar"><h2>${mode?'Kiểm tra trước khi trình':'Lập báo giá'} · ${esc(customer.name)}</h2>${pick('back','Đóng','X')}</div>
   <small>${esc([r.id,r.sourceName,r.asOf].join(' · '))}</small>${r.feedback?alertBox(r.feedback):''}
   ${r.creator==='agent'?`<p>${esc(r.brief)}</p>`:''}${form}<div id="c45sum" aria-live="polite">${totals(r)}</div><div class="c45end">${controls}</div></section>`;
 }
 function summary(r){
  return r.lines.map(x=>`<p><b>${esc(x.sku)}</b> · ${esc(lineText(x))}<small>${esc(available28(x,x.qty))}</small></p>`).join('')+
   (r.note?`<p>Ghi chú · ${esc(r.note)}</p>`:'');
 }
 function detail(r){
  let controls='';
  if(staff()&&r.state==='approved'&&!r.sent){
   controls=mode==='send'?`<p>Gửi thử v${r.version} đến ${esc(recipient(customer))}?</p><div class="c45end">${pick('cancel','Hủy')+pick('fail','Mô phỏng lỗi')+primary('confirmSend','Xác nhận gửi thử','Send')}</div>`:
    primary('send',r.failed?'Thử lại':'Kiểm tra và gửi thử','Send');
  }else if(staff()&&writable(r))controls=primary('open:'+r.id,'Tiếp tục sửa','PenLine');
  else if(r.state==='waiting'&&(staff()||role34()==='lead'))controls=button('requests/'+(staff()?'sent':'review')+'/multi-staff-'+r.id,'Mở phê duyệt','ClipboardCheck');
  return `<section class="c45panel"><div class="c45bar"><h2>${esc(r.id)} · ${status(r)}</h2>${pick('back','Hồ sơ khách hàng','ArrowLeft')}</div>
   <small>${esc([customer.name,r.sourceName,r.asOf,'v'+r.version].join(' · '))}</small>${summary(r)}
   <div class="c45total">Tổng trước VAT <b>${money(total(r))}</b></div>
   ${r.feedback?alertBox(r.feedback):''}${r.sent?`<p>Đã gửi thử · ${esc(r.sent.to)} · ${format28(r.sent.at)}</p>`:''}
   ${controls}<details><summary>Lịch sử · ${r.log.length}</summary>${[...r.log].reverse().map(([text,at])=>`<p><small>${format28(at)}</small>${esc(text)}</p>`).join('')}</details></section>`;
 }
 function profile(a){
  const project=links38.get(a.project),thread=channel(a);
  const docs=list().filter(r=>r.customer===a.id&&readable(r));
  const old=records28.filter(r=>(a.legacy.includes(r.id)||r.customer===a.name)&&(staff()||finance()&&!writable(r)));
  const quotes=docs.map(r=>row('crm45:open:'+r.id,'FileText',r.id+' · '+money(total(r)),r.lines.length+' dòng · '+format28(stamp(r)),status(r),r.sent?'done':'doing'))
   .concat(old.map(r=>row(route28(r),'FileText',r.id+' · '+money(r.qty*r.x.price),r.x.sku+' · '+r.sourceName,statusText28(r),state28[r.state][1])));
  const debt=finance()?`<b>${money(a.due)}</b><small>${a.invoice?esc(a.invoice)+' · Chưa tất toán':'Không còn dư nợ'}</small>`:'<b>Giới hạn quyền</b><small>Trưởng phòng và CEO</small>';
  const linked=[...new Set([...links38.tasks(a.project),...tasks.filter(t=>t.origin45==='staff-crm-'+a.id)])];
  return `<article class="c45panel"><div class="c45bar"><div><h2>${esc(a.name)}</h2><small>${a.id} · ${esc(a.contact)} · Phụ trách Nguyễn Minh</small></div>
   ${staff()?primary('new','Lập báo giá','Plus'):''}</div>
   <div class="c45metrics"><div>Cơ hội dự kiến<b>${money(a.value)}</b><small>CRM mẫu · Đang tư vấn</small></div><div>Báo giá<b>${quotes.length} hồ sơ</b><small>Không cộng vào cơ hội</small></div><div>Phải thu · MISA mẫu${debt}</div></div>
   <h3>Hội thoại và dự án</h3>${row('listening/view/'+a.group,'MessageSquare',thread.name,thread.summary,listening37.channelName(thread.channel))}
   ${project?row('projects/'+project.id,'Folder',project.name,'Mã dự án · '+project.id):''}
   <h3>Lịch sử báo giá</h3>${quotes.join('')||'<p>Chưa có báo giá.</p>'}
   <div class="c45bar"><h3>Công việc · ${linked.length}</h3>${staff()?pick('task',api45.hasTask('crm-'+a.id)?'Mở việc theo dõi':'Tạo việc','Plus'):''}</div>
   ${linked.map(t=>row(workRoute29(t),'SquareCheckBig',t.title,state29(t).next)).join('')}
   <details><summary>Hợp đồng và chứng từ</summary><p>Chưa có hợp đồng ký cho cơ hội này.</p>${a.id==='KH-CVA'&&api45.doc('cva')?pick('doc','Biên bản khảo sát','FileText'):''}${finance()?`<p>${a.invoice?esc(a.invoice)+' · '+money(a.due)+' còn phải thu.':'Không có chứng từ còn phải thu.'}</p>`:'<p>Chứng từ MISA cần quyền xem công nợ.</p>'}</details>
  </article>`;
 }
 function directory(){
  return accounts.filter(a=>clean28([a.name,a.id,a.contact].join(' ')).includes(clean28(search))).map(a=>
   `<button data-do="crm45:choose:${a.id}" type="button" aria-pressed="${customer.id===a.id}"><b>${esc(a.name)}</b><small>${a.id} · ${esc(a.contact)}</small></button>`).join('')||'<p>Không tìm thấy khách hàng.</p>';
 }
 function view(){
  if(!permitted()){reset();return '<section id="crm45">Vai trò này chưa được cấp quyền xem khách hàng.</section>'}
  if(role!==role34()){reset();role=role34()}
  const r=opened&&find(opened);
  return `<section id="crm45"><header class="c45bar"><h1>Khách hàng 360°</h1>${button('inventory','Tra tồn kho','PackageSearch')}</header>
   ${draft?editor(draft):readable(r)?detail(r):`<div class="c45layout"><aside><input id="c45query" type="search" placeholder="Tìm tên, mã, liên hệ..." aria-label="Tìm khách hàng" value="${esc(search)}"><div id="c45list">${directory()}</div></aside>${profile(customer)}</div>`}
   <small>Dữ liệu mẫu trong thẻ · Công nợ MISA và cơ hội CRM mô phỏng. Không gửi ra ngoài hoặc ghi vào nguồn.</small></section>`;
 }
 document.addEventListener('input',e=>{
  const el=e.target;
  if(page!=='customers'||!el.closest('#crm45'))return;
  if(el.id==='c45query'){search=el.value;byId('c45list').innerHTML=directory();return}
  if(!staff()||!draft||mode)return;
  if(el.id==='c45note'){draft.note=el.value;return}
  const i=Number(el.dataset.line),x=draft.lines[i],k=el.dataset.key;
  if(!x||source28?.id!==draft.source)return;
  if(k==='qty'){
   x.qty=el.value;
   byId('c45amount'+i).innerHTML=result(x);
   byId('c45stock'+i).textContent=x.store?available28(x,x.qty):'';
   byId('c45sum').innerHTML=totals(draft);
  }else if(k==='sku'||k==='store'){
   const sku=k==='sku'?el.value:x.sku,items=source28.items.filter(v=>v.sku===sku);
   const found=k==='sku'?items.length===1?items[0]:null:items.find(v=>v.store===el.value);
   draft.lines[i]={...item(found,x.qty),sku};paint();
  }
 });
 return {view,action,approvals,review,open,fromChat};
})();
