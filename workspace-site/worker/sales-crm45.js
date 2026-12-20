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
 let customer=accounts[0],draft=null,opened='',mode='',search='',role='',section='overview',scope='all';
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
 // Only an unambiguous customer name or customer code can select a MISA record.
 // Do not fall back to the last viewed profile or the first entry of the directory.
 function openDebt(text=''){
  if(draft&&page==='customers'){notice('Hãy lưu hoặc đóng báo giá đang sửa trước khi tra công nợ.');return true}
  const raw=typeof text==='string'?text:'',s=clean28(raw);
  const hits=accounts.filter(a=>phrase28(s,a.alias)||phrase28(s,clean28(a.id)));
  const multi=hits.length>1||/\b(?:va|hoac|hay la|ngoai tru|khong phai|so sanh)\b/.test(s);
  const unknown=/\b(?:cong ty|cty|tnhh|co phan|chi nhanh)\b/.test(s)||
   /\b(?:binh minh|sao khue|an phuc|hoa an) \d+\b/.test(s)||
   (raw.match(/\bkh-[a-z0-9-]+/ig)||[]).some(id=>!who(id.toUpperCase()));
  const a=hits.length===1?hits[0]:null;
  const wrongType=a&&(a.id==='KH-BM'?/\b(?:truong|thcs|tieu hoc)\b/:/\b(?:benh vien|bv)\b/).test(s);
  reset();role=role34();search='';scope='all';section='docs';
  const generic=!s||/^(?:(?:kiem tra|tra cuu|xem|tra|doi chieu) )?(?:cong no|phai thu)(?: khach hang)?(?: misa)?$/.test(s);
  mode=multi?'debt-many':unknown||wrongType?'debt-unknown':a?'debt':generic?'debt-pick':'debt-unknown';
  if(mode==='debt')customer=a;
  paint();
  return true;
 }
 function open(id){
  const r=find(id);
  if(!readable(r))return notice('Không có quyền mở báo giá này.');
  reset();role=role34();customer=who(r.customer);opened=id;section='quotes';
  if(!matches(related(customer))){search='';scope='all'}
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
  reset();customer=a;role=role34();section='quotes';
  if(!matches(related(customer))){search='';scope='all'}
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
  if(op==='debt')return openDebt();
  if(mode.startsWith('debt')&&op==='choose'&&who(arg))return openDebt(arg);
  if(mode.startsWith('debt')&&op==='back'){reset();section='overview';paint();return}
  if(op==='choose'&&who(arg)){
   reset();customer=who(arg);section='overview';
   const panel=byId('c45profile');
   if(!panel){paint();return}
   for(const el of byId('c45list').querySelectorAll('button[aria-pressed]'))el.setAttribute('aria-pressed',String(el.dataset.do===cmd));
   panel.innerHTML=profile(related(customer));
   byId('c45list').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
   return;
  }
  if(op==='tab'&&Object.hasOwn(tabs,arg)&&!draft&&!opened){
   section=arg;
   const panel=byId('c45profile');
   if(!panel){paint();return}
   const offset=panel.querySelector('.c45tabs')?.scrollLeft||0;
   panel.innerHTML=profile(related(customer));
   const nav=panel.querySelector('.c45tabs');
   nav.scrollLeft=offset;
   const active=nav.querySelector('[aria-pressed=true]');
   active.focus({preventScroll:true});
   if(active.offsetLeft<nav.scrollLeft||active.offsetLeft+active.offsetWidth>nav.scrollLeft+nav.clientWidth)active.scrollIntoView({block:'nearest',inline:'nearest'});
   return;
  }
  if(op==='clear'){scope='all';search='';section='overview';paint();byId('c45query')?.focus();return}
  if(op==='doc'&&customer.id==='KH-CVA'&&api45.doc('cva'))return api45.open('cva');
  if(op==='back'){reset();paint();return}
  if(op==='open')return open(arg);
  if(!staff())return;
  if(op==='task')return api45.createTask({key:'crm-'+customer.id,title:'Theo dõi '+customer.name,brief:customer.id+' · '+channel(customer).summary,docId:customer.id==='KH-CVA'?'cva':''});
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
 const tabs={overview:'Tổng quan',chat:'Trao đổi',tasks:'Công việc',quotes:'Báo giá',docs:'Hồ sơ'};
 const filters={all:'Tất cả khách hàng',need:'Cần xử lý',late:'Có việc quá hạn',waiting:'Có báo giá chờ duyệt',school:'Giáo dục',medical:'Y tế'};
 const sector=a=>a.id==='KH-BM'?'medical':'school';
 const styleOf={'KH-CVA':['CA','blue'],'KH-BM':['BM','teal'],'KH-AL':['AL','purple'],'KH-ALONG':['AN','sand']};
 const avatar=a=>'<span class="c45avatar '+styleOf[a.id][1]+'" aria-hidden="true">'+styleOf[a.id][0]+'</span>';
 const badge=(label,tone='slate')=>'<span class="c45badge '+tone+'">'+esc(label)+'</span>';
 const tap=(cmd,cls,body,extra='')=>'<button type="button" data-do="'+esc(cmd)+'" class="'+cls+'" '+extra+'>'+body+'</button>';
 const toTab=(name,label)=>tap('crm45:tab:'+name,'c45link',esc(label)+icon('ChevronRight'));
 const empty=label=>'<p class="c45empty">'+esc(label)+'</p>';
 const dueText=s=>s.t.due?taskDue35(s.t,true):'Chưa đặt hạn';
 const timeText=s=>s.t.dueDate&&s.t.dueDate!==day28().slice(0,10)?taskDue35(s.t):s.t.due;
 const moneyShort=n=>n>=1e9&&n%1e9===0?num(n/1e9)+' tỷ đ':n>=1e6&&n%1e6===0?num(n/1e6)+' triệu đ':money(n);
 const snippet=(s,max=145)=>s.length>max?s.slice(0,max).replace(/\s+\S*$/,'')+'…':s;
 function related(a){
  const project=links38.get(a.project),thread=channel(a);
  const multi=list().filter(r=>r.customer===a.id&&readable(r)).map(r=>({
   r,action:'crm45:open:'+r.id,price:total(r),label:status(r),info:r.lines.length+' dòng hàng · '+r.sourceName,
   sent:!!r.sent,at:stamp(r)
  }));
  const legacy=records28.filter(r=>(a.legacy.includes(r.id)||r.customer===a.name)&&(staff()||finance()&&!writable(r)))
   .map(r=>({r,action:route28(r),price:r.qty*r.x.price,label:delivery45(r)?'Chờ phản hồi':statusText28(r),
    info:r.x.sku+' · '+r.sourceName,sent:!!delivery45(r),at:stamp(r)}));
  const quotes=[...multi,...legacy].sort((x,y)=>y.at-x.at);
  const rank={mine:0,later:1,agent:2,wait:3,done:4};
  const jobs=[...new Set([...links38.tasks(a.project),...tasks.filter(t=>t.origin45==='staff-crm-'+a.id)])]
   .map(state29).filter(s=>staff()||!s.record||!writable(s.record))
   .sort((x,y)=>rank[x.lane]-rank[y.lane]||x.diff-y.diff);
  const pending=jobs.filter(s=>s.lane!=='done'),need=pending.find(s=>s.lane==='mine'||s.lane==='later');
  const waiting=quotes.filter(q=>q.r.state==='waiting');
  const due=pending.filter(s=>s.lane==='mine'&&s.late).length;
  return {a,project,thread,quotes,jobs,pending,need,waiting,due};
 }
 function matches(d){
  const {a,thread,project,need,waiting}=d;
  const text=clean28([a.name,a.id,a.alias,a.contact,filters[sector(a)],project?.name,listening37.channelName(thread.channel)].join(' '));
  return (scope==='all'||scope===sector(a)||scope==='need'&&need||scope==='late'&&d.due||scope==='waiting'&&waiting.length)
    &&clean28(search).split(' ').every(word=>text.includes(word));
 }
 function directory(rows){
  if(!rows.length)return '<div class="c45nothing">'+icon('Search')+'<p>Không tìm thấy khách hàng</p>'+pick('clear','Xóa bộ lọc','','c45link')+'</div>';
  return rows.map(d=>{
   const {a,need,waiting,pending}=d;
   const label=d.due?'Quá hạn '+timeText(need):need?'Cần xử lý'+(timeText(need)?' · '+timeText(need):''):waiting.length?'Chờ duyệt':pending.length?'Đang theo dõi':'Không có việc mở';
   const tone=d.due?'red':need?'orange':waiting.length?'purple':'teal';
   return tap('crm45:choose:'+a.id,'c45entry',avatar(a)+'<span class="c45who"><strong>'+esc(a.name)+'</strong><small>'+esc(a.contact)+' · '+esc(listening37.channelName(d.thread.channel))+'</small></span>'+
    '<span class="c45entryMeta"><span class="c45signal '+tone+'">'+esc(label)+'</span><span>'+moneyShort(a.value)+'</span></span>',
    'aria-pressed="'+(a.id===customer.id)+'" title="'+esc(a.id+' · '+a.name)+'"');
  }).join('');
 }
 function taskRows(jobs,compact=false){
  if(!jobs.length)return empty('Chưa có công việc liên kết.');
  return jobs.map(s=>{
   const {t,lane,owner}=s,late=lane==='mine'&&s.late;
   const label=late?'Quá hạn':({mine:'Cần xử lý',agent:'Agent đang làm',wait:'Đang chờ',done:'Hoàn tất',later:'Sắp tới'})[lane];
   const tone=late?'red':({mine:'orange',agent:'purple',wait:'sand',done:'teal',later:'blue'})[lane];
   const meta=lane==='done'?'Đã hoàn tất':(owner||'Minh')+' · '+dueText(s);
   return tap(workRoute29(t),'c45job'+(compact?' c45compact':''),'<span class="c45jobDot '+tone+'">'+icon(lane==='done'?'CircleCheck':lane==='wait'?'Clock3':'CircleDot')+'</span><span class="c45grow"><strong>'+esc(t.title)+'</strong>'+
    (compact?'':'<span class="c45sub">'+esc(s.next||'')+'</span>')+'<span class="c45jobMeta">'+badge(label,tone)+'<small>'+esc(meta)+'</small></span></span>'+icon('ChevronRight'));
  }).join('');
 }
 function quoteRows(quotes){
  if(!quotes.length)return empty('Chưa có báo giá cho khách hàng này.');
  return quotes.map(q=>{
   const tone=q.sent?'blue':({draft:'slate',approved:'teal',returned:'orange',rejected:'red',waiting:'sand'})[q.r.state];
   return tap(q.action,'c45quote','<span class="c45tile blue">'+icon('FileText')+'</span><span class="c45grow"><strong>'+esc(q.r.id)+'</strong><small>'+esc(q.info)+'</small></span>'+
    '<span class="c45price"><strong>'+money(q.price)+'</strong><small>'+esc(q.at?format28(q.at):'')+'</small></span>'+badge(q.label,tone)+icon('ChevronRight'));
  }).join('');
 }
 function messages(d,full){
  const thread=d.thread,name=listening37.channelName(thread.channel);
  const excerpts=thread.messages.slice(full?0:-2);
  const bubbles=excerpts.map(([when,author,text])=>'<div class="c45message"><span class="c45from">'+esc(author)+'</span><time>'+esc(when)+'</time><p>'+esc(text)+'</p></div>').join('');
  return '<div class="c45block"><div class="c45sectionTitle"><h3>'+(full?'Lịch sử trao đổi':'Trao đổi gần nhất')+'</h3>'+badge(name,thread.channel==='viber'?'purple':'blue')+'</div>'+
   (full?'<div class="c45summary"><strong>'+esc(thread.name)+'</strong><p>'+esc(thread.summary)+'</p></div>':'')+
   '<div class="c45messages">'+bubbles+'</div>'+
   tap('listening/view/'+thread.id,'c45link','Mở hội thoại gốc'+icon('ArrowUpRight'))+'</div>';
 }
 function receivable(a){
  return finance()?'<strong>'+money(a.due)+'</strong><small>'+esc(a.invoice?a.invoice+' · Chưa tất toán':'Không còn dư nợ')+'</small>':
   '<p>'+icon('Lock')+' Cần quyền xem công nợ để mở chứng từ MISA.</p>';
 }
 function debtLayout(){
  const selected=mode==='debt'?customer:null;
  const reason=mode==='debt-many'?'Hãy chọn một khách hàng để đối chiếu.':
   mode==='debt-unknown'?'Chưa xác định được khách hàng trong dữ liệu mẫu.':'Chọn khách hàng để kiểm tra công nợ.';
  const entries=accounts.map(a=>tap('crm45:choose:'+a.id,'c45entry',avatar(a)+
   '<span class="c45who"><strong>'+esc(a.name)+'</strong><small>'+esc(a.id)+'</small></span>',
   'aria-pressed="'+(a===selected)+'"')).join('');
  const detail=selected?'<div class="c45identity">'+avatar(selected)+'<div class="c45grow"><h2>'+esc(selected.name)+'</h2><small>'+esc(selected.id)+'</small></div>'+
   pick('back','Khách hàng 360°','ArrowUpRight')+'</div><div class="c45body"><div class="c45paper"><h3>Phải thu · MISA mẫu</h3>'+
   receivable(selected)+'</div></div>':
   '<div class="c45emptyProfile">'+icon('ReceiptText')+'<h2>Chứng từ MISA mẫu</h2><p>'+reason+'</p>'+
    (finance()?'':'<small>Vai trò hiện tại chưa được cấp quyền xem số tiền và chứng từ.</small>')+'</div>';
  return '<div class="c45layout"><aside class="c45directory" aria-label="Chọn khách hàng">'+
   '<div class="c45sideHead"><h3>Chọn khách hàng</h3></div><div id="c45list">'+entries+'</div></aside>'+
   '<article id="c45profile" aria-live="polite">'+detail+'</article></div>';
 }
 function docsView(d){
  const {a,project}=d,doc=a.id==='KH-CVA'&&api45.doc('cva');
  return '<div class="c45block"><h3>Hồ sơ dự án</h3>'+
   (project?tap('projects/'+project.id,'c45job','<span class="c45tile blue">'+icon('FolderOpen')+'</span><span class="c45grow"><strong>'+esc(project.name)+'</strong><small>Mã dự án · '+esc(project.id)+'</small></span>'+icon('ChevronRight')):'')+
   (doc?tap('crm45:doc','c45job','<span class="c45tile teal">'+icon('FileCheck2')+'</span><span class="c45grow"><strong>'+esc(doc.title)+'</strong><small>Phiên bản '+esc(doc.version)+' · '+esc(doc.date)+'</small></span>'+icon('ChevronRight')):'')+
   '<div class="c45split c45paper"><div><h3>Hợp đồng</h3><p>Chưa có hợp đồng ký cho cơ hội này.</p></div><div><h3>Phải thu · MISA mẫu</h3>'+receivable(a)+'</div></div></div>';
 }
 function nextAction(d){
  const s=d.need||d.pending[0],q=d.waiting[0];
  if(role34()==='lead'&&q&&(q.r.lines||q.r.approver===owner28)){
   const route='requests/review/'+(q.r.lines?'multi':'quote')+'-staff-'+q.r.id;
   return tap(route,'c45next','<span class="c45tile blue">'+icon('ClipboardCheck')+'</span><span class="c45grow"><small>Cần duyệt · '+esc(q.r.id)+'</small><strong>Kiểm tra báo giá của Nguyễn Minh</strong></span><span class="c45jump">Mở phê duyệt '+icon('ArrowRight')+'</span>');
  }
  if(!s)return '';
  const waiting=s.lane==='wait'||s.lane==='agent';
  const due=s.lane==='mine'&&s.late?'Quá hạn · '+timeText(s):s.t.due?dueText(s):'';
  const assist=staff()&&!waiting&&s.job?.state!=='paused'?button('help29:'+s.t.id,'Nhờ Agent','Bot','c45assist'):'';
  const text=s.next||s.t.brief||s.t.title;
  return '<div class="c45next"><span class="c45tile blue">'+icon(waiting?'Clock3':'Target')+'</span><div class="c45grow"><div class="c45priority">'+
   (waiting?'Đang theo dõi':'Bước tiếp theo')+(due?badge(due,s.late&&!waiting?'red':'blue'):'')+'</div><strong>'+esc(snippet(text))+'</strong></div>'+
   '<div class="c45nextActions">'+button(workRoute29(s.t),'Mở việc','ArrowUpRight','c45link')+assist+'</div></div>';
 }
 function linkedFiles(d){
  const {a,project}=d;
  const links=[];
  if(project)links.push(button('projects/'+project.id,project.name,'FolderOpen'));
  if(a.id==='KH-CVA'&&api45.doc('cva'))links.push(pick('doc','Biên bản khảo sát','FileText'));
  if(d.quotes.length)links.push(button(d.quotes[0].action,d.quotes[0].r.id,'ReceiptText'));
  return links.length?'<div class="c45resources"><h3>Hồ sơ liên quan</h3>'+links.join('')+'</div>':'';
 }
 function progress(d){
  const labels=[];
  for(const [lane,label] of [['mine','cần xử lý'],['later','sắp tới'],['agent','Agent đang làm'],['wait','đang chờ']]){
   const n=d.pending.filter(s=>s.lane===lane).length;
   if(n)labels.push(n+' '+label);
  }
  return labels.slice(0,2).join(' · ')||(d.jobs.length?'Đã hoàn tất tất cả':'Chưa có công việc');
 }
 function metric(action,symbol,tone,title,value,detail){
  const content='<span class="c45metricLabel">'+icon(symbol)+esc(title)+'</span><strong>'+esc(value)+'</strong><small>'+esc(detail)+'</small>';
  return action?tap(action,'c45metric '+tone,content):'<div class="c45metric '+tone+'">'+content+'</div>';
 }
 function profile(d){
  if(!d)return '<div class="c45emptyProfile">'+icon('UsersRound')+'<h2>Chưa có hồ sơ phù hợp</h2><p>Thử tìm bằng tên, mã khách hàng hoặc người liên hệ.</p></div>';
  const {a,project,quotes,jobs,pending}=d;
  const taskLabel=api45.hasTask('crm-'+a.id)?'Mở việc theo dõi':'Tạo việc';
  const counts={tasks:jobs.length,quotes:quotes.length};
  const nav=Object.entries(tabs).map(([k,title])=>tap('crm45:tab:'+k,'c45tab',title+(k==='docs'?'<span class="c45wideLabel"> &amp; công nợ</span>':k in counts?'<span class="c45qty">'+counts[k]+'</span>':''),'aria-pressed="'+(section===k)+'"')).join('');
  const meta='<span>'+esc(a.id)+'</span><span>'+filters[sector(a)]+'</span><span>'+icon('UserRound')+esc(a.contact)+'</span><span>'+icon('UserRoundCheck')+'Phụ trách · Nguyễn Minh</span>';
  const actions=staff()?'<div class="c45actions">'+pick('task',taskLabel,taskLabel==='Tạo việc'?'SquarePlus':'SquareCheck')+primary('new','Lập báo giá','Plus')+'</div>':'';
  const cards=metric(project?'projects/'+project.id:'','TrendingUp','teal','Cơ hội dự kiến',money(a.value),project?.name||'CRM mẫu')+
   metric('crm45:tab:quotes','FileText','blue','Báo giá gần nhất',quotes.length?money(quotes[0].price):'—',quotes.length?quotes[0].r.id+' · '+quotes[0].label:'Chưa có hồ sơ')+
   metric('crm45:tab:tasks','ListChecks','purple','Công việc đang mở',String(pending.length),progress(d))+
   (finance()?metric('crm45:tab:docs','Wallet','sand','Phải thu',money(a.due),a.invoice||'Không còn dư nợ'):'');
  let content;
  if(section==='overview'){
   content=nextAction(d)+'<div class="c45split">'+messages(d,false)+'<div class="c45block"><div class="c45sectionTitle"><h3>Công việc đang mở</h3>'+toTab('tasks','Xem tất cả')+'</div>'+taskRows(pending.slice(0,2),true)+'</div></div>'+
    linkedFiles(d);
  }else if(section==='chat')content=messages(d,true);
  else if(section==='docs')content=docsView(d);
  else if(section==='tasks')content='<div class="c45block"><div class="c45sectionTitle"><h3>Công việc liên quan</h3>'+badge(jobs.length+' công việc','slate')+'</div>'+taskRows(jobs)+'</div>';
  else content='<div class="c45block"><div class="c45sectionTitle"><h3>Lịch sử báo giá</h3><small>Giá trị trước VAT</small></div>'+quoteRows(quotes)+'</div>';
  return '<div class="c45identity">'+avatar(a)+'<div class="c45grow"><div class="c45name"><h2>'+esc(a.name)+'</h2>'+badge('Đang tư vấn','teal')+'</div><div class="c45meta">'+meta+'</div></div>'+actions+'</div>'+
   '<div class="c45metrics'+(finance()?' c45four':'')+'">'+cards+'</div><nav class="c45tabs" aria-label="Nội dung hồ sơ">'+nav+'</nav><div class="c45body">'+content+'</div>';
 }
 function selection(){
  const rows=accounts.map(related).filter(matches);
  const current=rows.find(d=>d.a.id===customer.id)||rows[0];
  if(current)customer=current.a;
  return {rows,current};
 }
 function directoryLayout(){
  const {rows,current}=selection();
  return '<div class="c45layout"><aside class="c45directory" aria-label="Danh sách khách hàng"><div class="c45sideHead"><h3>Danh sách khách hàng</h3><span id="c45count" aria-live="polite">'+rows.length+'</span></div>'+
   '<div class="c45search">'+icon('Search')+'<input id="c45query" type="search" placeholder="Tìm tên, mã, liên hệ…" autocomplete="off" aria-label="Tìm khách hàng" value="'+esc(search)+'"></div>'+
   '<div class="c45filter">'+icon('ListFilter')+'<select id="c45scope" aria-label="Lọc khách hàng">'+Object.entries(filters).map(([key,label])=>'<option value="'+key+'"'+(scope===key?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'+icon('ChevronDown')+'</div>'+
   '<div id="c45list">'+directory(rows)+'</div></aside><article id="c45profile">'+profile(current)+'</article></div>';
 }
 function view(){
  if(!permitted()){reset();return '<section id="crm45">Vai trò này chưa được cấp quyền xem khách hàng và công nợ MISA.</section>'}
  if(role!==role34()){reset();role=role34();section='overview';scope='all';search=''}
  if(mode.startsWith('debt'))return '<section id="crm45"><header class="c45bar"><div class="c45heading"><h1>Kiểm tra công nợ</h1>'+badge('MISA · Dữ liệu mẫu')+
    '</div>'+pick('back','Danh sách khách hàng','ArrowLeft')+'</header>'+debtLayout()+
    '<small class="c45foot">'+icon('Info')+' Chỉ đối chiếu dữ liệu mẫu trong thẻ này. Chưa kết nối MISA.</small></section>';
  const r=opened&&find(opened);
  return '<section id="crm45"><header class="c45bar"><div class="c45heading"><h1>Khách hàng 360°</h1>'+badge('Dữ liệu mẫu')+'</div><div class="c45actions">'+
   (!draft&&!r?pick('debt','Kiểm tra công nợ','ReceiptText'):'')+button('inventory','Tra tồn kho','PackageSearch')+'</div></header>'+
   (draft?editor(draft):readable(r)?detail(r):directoryLayout())+
   '<small class="c45foot">'+icon('Info')+' Dữ liệu trong thẻ thử nghiệm. Cơ hội CRM và công nợ MISA được mô phỏng.</small></section>';
 }
 function refreshDirectory(){
  section='overview';
  const {rows,current}=selection();
  byId('c45count').textContent=rows.length;
  byId('c45list').innerHTML=directory(rows);
  byId('c45profile').innerHTML=profile(current);
 }
 document.addEventListener('input',e=>{
  const el=e.target;
  if(page!=='customers'||!el.closest('#crm45'))return;
  if(el.id==='c45query'){search=el.value;refreshDirectory();return}
  if(el.id==='c45scope'&&Object.hasOwn(filters,el.value)){scope=el.value;refreshDirectory();return}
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
 return {view,action,approvals,review,open,openDebt,fromChat};
})();
