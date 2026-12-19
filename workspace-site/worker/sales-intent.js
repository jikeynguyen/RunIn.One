
function start28(text,selection,from=null){
 const r=newRun(text,'auto',from,0,selection);if(!r)return;
 go('run/'+r.id);progress(r);
}
function result28(r){
 const p=r.plan,t=p.trade,record=linked28(p),actions=[];
 let extra='';
 if(t?.needsChoice){
  if(source28&&t.source===source28.id&&t.choices?.length){
   extra='<div class="b28choices">'+t.choices.map(i=>{
    const x=source28.items[i];return row('choice28:'+r.id+':'+i,'Package',x.name,x.sku+' · '+x.store,'Chọn','doing')
   }).join('')+'</div>';
  }
  if(t.needFile)actions.push(button('reopen28:'+r.id,'Mở báo cáo','Upload','primary'));
  else actions.push(button('list28:'+r.id,'Tìm trong danh mục','Search','secondary'));
  actions.push(button('clarify28','Nhập thêm thông tin','MessageSquare','aSoft'));
 }else if(t?.x){
  if(r.task==='binh-minh'&&listen36.matching(t)&&t.qty===50&&main28().qty!==50){
   actions.push(button(listen36.route,'Đối chiếu với '+baseId28,'MessageCircle','primary'));
  }else if(record)actions.push(button(route28(record),'Mở hồ sơ '+record.id,'FileText','primary'));
  else if(t.source!==source28?.id)actions.push(button('inventory','Tra lại theo nguồn hiện tại','RefreshCw','primary'));
  else if(t.awaitQuantity)actions.push(button('clarify28','Nhập số lượng','MessageSquare','primary'));
  else if(t.x.price&&t.intent==='stock')actions.push(button('price28:'+r.id,'Tính báo giá','FilePenLine','primary'));
  else if(t.x.price&&t.intent==='quote'&&t.qty&&!t.awaitQuantity)actions.push(button('draft28:'+r.id,'Lập nháp báo giá','FilePenLine','primary'));
  if(t.source===source28?.id)actions.push(button('data-source',t.sourceName+' · '+t.asOf,'Database','aSoft'));
 }else if(p.listing){
  if(record)actions.push(button(route28(record),'Mở '+record.id,'FileText','primary'));
  actions.push(button('requests','Hồ sơ của tôi','ClipboardList','secondary'));
 }
 const approval=approvals43.resultButton(r);if(approval)actions.push(approval);
 if(p.source36)actions.push(button(listen36.route,'Hội thoại gốc','MessageCircle','secondary'));
 const line=record?info28(esc(record.id+' · '+statusText28(record)+' · '+record.approver)):'';
 return '<div class="aAnswer"><h2>'+esc(p.title)+'</h2>'+p.lines.map(s=>'<p>'+esc(s)+'</p>').join('')+extra+line+(actions.length?buttons(actions):'')+'</div>';
}
function tradeAction28(a,k,id,n){
 if(sourceAction28(a,k,id)||process28(a,k,id))return true;
 if(a==='clarify28'){byId('wsAsk')?.focus();return true}
 if(a==='newQuote28'||a==='stock28'){
  const quoting=a==='newQuote28';go('ask');choose(quoting?'sales':'stock');
  const field=byId('wsAsk');field.value=quoting?'Lập báo giá ':'Tra tồn ';field.placeholder='Tên hàng hoặc mã hàng';field.focus();return true;
 }
 if(!['choice28','draft28','list28','price28','reopen28'].includes(k))return false;
 const r=runs.find(v=>v.id===id),t=r?.plan.trade;
 if(!r||!t||r.state!=='finished')return true;
 if(k==='reopen28'){return28={text:r.query,agent:r.requested,run:r};go('data-source');return true}
 if(k==='list28'){find28=t.intent;return28={run:r};go('inventory');return true}
 if(k==='draft28'){draft28(r);return true}
 if(t.source!==source28?.id){go('inventory');notice('Nguồn đã đổi, hãy chọn lại mặt hàng.');return true}
 const x=k==='price28'?t.x:source28.items[Number(n)];
 if(!x)return true;
 const intent=k==='price28'?'quote':t.intent;
 start28((intent==='quote'?'Báo giá ':'Tra tồn ')+x.sku+' · '+x.store,{idx:x.idx,source:t.source,intent,qty:t.qty,customer:t.customer||customer28(t.original||r.query,x)},r);
 return true;
}
// Resolve business intent and product identity separately. Missing context stays missing.
function answer28(id,title,lines,extra={}){
 return {ids:[id],title,steps:[{id,label:'Xác định yêu cầu',source:'RunIn.One',detail:lines[0]}],lines,link:'',blocked:false,quantity:null,handled:true,...extra};
}
function services28(q){
 const routes=[
  [/\b(tam ung|ung truoc|ung tien|ung chi phi|xin ung|de nghi ung|hoan ung|phieu ung|ung cong tac phi|ung luong)\b/,'Tạm ứng','finance'],
  [/\b(nghi phep|don nghi|xin phep nghi|xin nghi|nghi nua ngay|phep nam|nghi om|nghi khong luong)\b/,'Nghỉ phép','personal'],
  [/\b(bo sung cong|bu cong|quen (cham cong|check in|check out|quet|van tay)|cham cong|dieu chinh cong|xac nhan cong|giai trinh cong)\b/,'Bổ sung công','personal'],
  [/\b(ho tro it|it ho tro|phieu it|bao loi it|helpdesk|it ticket|ticket it|su co (may tinh|mang|wifi)|yeu cau it)\b/,'Hỗ trợ IT','personal']
 ];
 const matched=routes.filter(([re])=>re.test(clean28(q)));
 if(!matched.length)return null;
 const name=matched.map(x=>x[1]).join(' và ');
 return answer28(matched[0][2],name+' · Chưa hỗ trợ',['RunIn.One đã nhận diện yêu cầu '+name.toLowerCase()+'. Quy trình này chưa mở cho tài khoản của Minh.','Chưa tạo phiếu, chưa trình duyệt và chưa thực hiện giao dịch.'],{unavailable:true});
}
const phrase28=(s,v)=>!!v&&(' '+s+' ').includes(' '+v+' ');
const words28=x=>[x.name,...x.aliases].map(clean28).filter(Boolean);
const stores28=x=>[clean28(x.store),...(x.store==='TP.HCM'?['hcm','ho chi minh','sai gon']:x.store==='Hà Nội'?['hn']:[])];
function match28(raw,q,list,prev){
 const has=s=>phrase28(q,s);
 const codes=source28===sample28?clean28(raw).match(/\b(bcu|ks|mh|mtb|st|cb|qr|pr|cam)\s*\d+[a-z]?\b/g)||[]:[];
 const explicit=String(raw).match(/\b[a-z]{1,12}[-_]\d[\w-]*/ig)||[];
 const hits=list.filter(x=>has(clean28(x.sku))||codes.some(c=>compact(c)===compact(x.sku)));
 if([...explicit,...codes].some(c=>!hits.some(x=>compact(c)===compact(x.sku))))return {items:[],unknown:true};
 if(!hits.length&&prev?.choices?.length){
  const pool=prev.choices.map(n=>list[n]).filter(Boolean);
  const which=q.match(/^(?:(?:chon|lay|ma|so|loai|mau|dong|thu) )*([1-8])$/);
  if(which&&pool[+which[1]-1])return {items:[pool[+which[1]-1]],ordinal:true};
  const token=q.replace(/^(?:(?:chon|lay|loai|cai|mau|dung|danh|cho|kho|o|tai|minh|toi|but) )+/,'').trim();
  const partial=pool.filter(x=>token.length>=2&&(phrase28(clean28(x.name),token)||stores28(x).includes(token)));
  if(partial.length)return {items:partial};
 }
 const names=[];
 for(const x of list)for(const label of words28(x))if(has(label))names.push({x,label});
 // Prefer a full product name over a shorter token contained in the same name.
 const long=names.reduce((v,m)=>m.label.length>v.length?m.label:v,'');
 const named=[...new Set(names.filter(m=>!phrase28(long,m.label)||m.label===long).map(m=>m.x))];
 let items=hits.length?hits:named;
 if(!items.length){
  const tokens=q.replace(/\b(kiem tra|cho toi|giup toi|bao gia|tra cuu|tra ton|ton kho|tra kho|hang hoa|san pham|so luong|bao nhieu|con hang|con lai|con|ton|cai|chiec|gia|lap|tao|nhap|cho|ma|o|tai|kho|xem|tim|can|toi|co|khong|hang|du|nhe)\b/g,' ').replace(/\s+/g,' ').trim();
  if(tokens.length>=3)items=list.filter(x=>words28(x).some(s=>phrase28(s,tokens)));
  return {items,ask:true};
 }
 const exactShop=items.filter(x=>stores28(x).some(has));
 const mentionsShop=/\b(tai kho|o kho|kho ha noi|kho hcm|kho hn|kho da nang|kho ho chi minh)\b/.test(q);
 let ask=!!(mentionsShop&&!exactShop.length);
 if(hits.length&&named.length&&!named.some(x=>hits.includes(x)))ask=true;
 if(!hits.length&&/\b(sku|ma hang|ma sp|ma san pham)\b/.test(q))ask=true;
 if(!hits.length&&/\b(but cam ung|stylus)\b/.test(q)&&!items.some(x=>words28(x).some(s=>s.includes('but cam ung')||s.includes('stylus'))))ask=true;
 if(!hits.length&&/\b(model|phien ban|dong moi|khac|plus|pro|max|mini)\b/.test(q)&&!items.some(x=>has(clean28(x.name))))ask=true;
 if(exactShop.length)items=exactShop;
 return {items,ask,multi:new Set(hits.map(x=>x.sku)).size>1};
}
function qty28(raw,item){
 let s=simplify(raw);
 if(item){
  for(const v of [item.sku,item.name,...item.aliases].sort((a,b)=>b.length-a.length)){
   const words=clean28(v).split(' ').filter(Boolean);if(!words.length)continue;
   s=s.replace(new RegExp('\\b'+words.join('[^a-z0-9]*')+'\\b','g'),' PRODUCT ');
  }
 }
 const amt='([+-]?\\d+(?:[.,]\\d+)*)';
 const m=s.match(new RegExp('(?:so luong|\\bsl|doi thanh|giam con|tang len|lay them|lay)\\s*[:=]?\\s*'+amt+'\\b'))||
 s.match(new RegExp('(?:^|\\s)'+amt+'\\s*(?:cay|chiec|cai|bo\\b|hop|thung|san pham|quyen|tam\\b|may\\b|but\\b|PRODUCT\\b)'))||
 s.match(new RegExp('(?:^|\\s)'+amt+'\\s+(?=cho (?:truong|cong ty|benh vien|khach))'))||
 s.match(new RegExp('^\\s*'+amt+'\\s*[?.!]?\\s*$'))||
 s.match(new RegExp('(?:^|\\s)(?:cho|can|lay|gia|du)\\s+'+amt+'\\s*(?:$|[?.,!])'));
 if(!m)return null;
 const n=Number(/^\d{1,3}(?:[.,]\d{3})+$/.test(m[1])?m[1].replace(/[.,]/g,''):m[1]);
 return Number.isSafeInteger(n)&&n>0&&n<=999999?n:0;
}
function customer28(text,x){
 const s=String(text).replace(/[?!.,;]+$/,'').trim(),n=simplify(s);
 const found=/\b(?:khach hang|khach|don vi nhan|ben mua|gui den|cho)\s*[:\-]?\s*((?:truong|cong ty|cty|benh vien|bv|ubnd|phong|tap doan|khach san|nha sach|doi tac|trung tam|du an|anh|chi)\s+[^,;]+|binh minh)\b/.exec(n);
 if(found){
  const at=found.index+found[0].lastIndexOf(found[1]);
  const raw=s.slice(at,at+found[1].length);
  const end=simplify(raw).search(/\s+(?:so luong|va (?:kiem tra|trinh)|truoc|voi|gom|can|luc|[0-9]+ (?:cay|chiec|bo|cai|but|kiosk)|ma hang)\b/);
  if(!words28(x).some(t=>t.endsWith('cho '+found[1])))return raw.slice(0,end<0?120:Math.min(120,end)).trim();
 }
 if(/\bbinh minh\b/.test(n))return 'Bệnh viện Bình Minh';
 return '';
}
function available28(x,n){
 const summary=x.available?'Khả dụng '+num(x.stock)+' '+x.unit:'Tồn cuối kỳ '+num(x.stock)+' '+x.unit;
 if(!x.available)return summary+'. Chưa xác nhận số có thể giao.';
 return summary+(n?(n>x.stock?', thiếu '+num(n-Math.max(0,x.stock))+' '+x.unit+' so với yêu cầu.':', đủ cho '+num(n)+' '+x.unit+' theo số liệu này.'):'.');
}
function lookupRecord28(fileId,previous){
 const id=fileId?fileId[0].replaceAll(' ','-').toUpperCase():previous&&linked28(previous)?.id;
 const r=get28(id);
 if(r)return answer28('review','Hồ sơ '+r.id,[r.x.name+' · '+r.customer],{record:r.id,link:'requests',listing:true});
 const waiting=records28.filter(r=>r.state==='waiting');
 return answer28('review',fileId?'Chưa tìm thấy hồ sơ':'Hồ sơ của Minh',fileId?['Không có mã này trong thẻ đang mở. Kiểm tra lại mã hồ sơ.']:[waiting.length?'Đang chờ duyệt '+waiting.length+' hồ sơ.':'Chưa có hồ sơ nào đang chờ duyệt.',...waiting.slice(0,5).map(v=>v.id+' · '+v.x.name+' · '+v.approver)],{listing:true,link:'requests'});
}

function trade28(text,pref,c){
 const q=clean28(text),sel=c.selection,src=source28,list=src?.items||[];
 const prev=c.previous?.trade?.source===src?.id?c.previous?.trade:null;
 const fileId=q.match(/\bbg [a-z0-9]+ [a-z0-9]+\b/);
 if(fileId)return lookupRecord28(fileId,c.previous);
 const quote=/\b(bao gia|don gia|gia ban|bao nhieu tien|gia bao nhieu|lap nhap)\b/.test(q);
 const stock=/\b(tra ton|tra kho|ton kho|hang ton|con hang|con du|kha dung|co du|con thieu|hang dang (ve|dat)|ton (cua|ma|hang)|kiem tra kho|kiem kho|xem kho|tim hang|tra ma|tra cuu hang|kiem tra ton|kiem tra ma|tra hang|tra gia|gia cua|tim san pham|hang trong kho)\b/.test(q);
 const review=/\b(ho so|trang thai|trinh den dau|cho ai|theo doi|da duyet|duyet chua|ma phieu|bao gia cua toi|bao gia vua|bao gia da trinh)\b/.test(q);
 const commercial=stock||quote||/^(ton|kho|gia|sku|ma hang|tim ma|tra|lay|mua)\b/.test(q)||/\b[a-z]{1,12}[-_]\d[\w-]*/i.test(text)||/\b(but cam ung|stylus|ma hang|sku|con bao nhieu|con may)\b/.test(q);
 const routine=/\b(lich hop|bien ban|soan (thu|email)|thu nhap|viet (thu|email)|cuoc hop|tien do|du an dang|tom tat tai lieu|khao sat|phi lap dat|tien thiet bi|tinh phi|thanh tien|tin nhan|hop thu|cong viec|lich hom nay)\b/.test(q);
 if(!sel&&!stock&&!quote&&!review&&routine&&!/\b(but cam ung|stylus)\b/.test(q)&&!/[a-z]-\d/i.test(text))return null;
 const brief=context29(c.task,text,prev,src,sel)||listen36.projectOnly(q,src,c);
 const lookup=brief?.product||text;
 const found=sel?{items:sel.source===src?.id?[list[sel.idx]].filter(Boolean):[]}:match28(lookup,clean28(lookup),list,brief?null:prev);
 if(brief?.store)found.items=found.items.filter(x=>x.store===brief.store);
 const hasItems=!!found.items.length;
 if(!sel&&review&&!stock&&!hasItems&&!/\b(soan|lap|tao|chuan bi) bao gia\b/.test(q)){
  if(/\bbinh minh\b/.test(q))return lookupRecord28([baseId28],null);
  return lookupRecord28(null,c.previous);
 }
 // Only an explicit follow-up can reuse a previous product. Never use a prior SKU for an unknown request.
 const follow=!!prev&&/^(?:(?:cho|toi|minh|can|muon|hay|giup|lap|tao|soan|lam|bao gia|ban nhap|nhap|voi|so luong|sl|tiep|theo|ma nay|san pham nay|mat hang do|so luong do|so luong nay|do|nay|la|doi thanh|giam con|tang len|kiem tra|kho|tra ton|ton kho|lay|con|neu la|neu doi thanh|\d+|chiec|cay|cai|bo|but)(?: |$))*(?:(?:truong|cong ty|benh vien|khach|ubnd|du an|anh|chi) .+)?$/.test(q);
 if(!sel&&!commercial&&!follow&&!hasItems&&!prev?.needsChoice&&!['sales','stock'].includes(pref))return null;
 if(!sel&&!commercial&&routine&&!hasItems)return null;
 const intent=sel?.intent||(quote||/^(lap|tao|soan) (ban )?nhap$/.test(q)||pref==='sales'&&!stock?'quote':stock?'stock':((prev?.needsChoice||follow)&&prev?.intent)||'stock');
 const owner=intent==='quote'?'sales':'stock';
 const base={intent,source:src?.id,needsChoice:true,customer:brief?.customer||''};
 const ask=(title,line,trade)=>answer28(owner,title,[line],{trade:{...base,...trade}});
 if(!src||sel&&sel.source!==src?.id)return ask('Cần chọn nguồn tồn kho','Hãy mở lại báo cáo để tra cứu. Dữ liệu từ nguồn khác sẽ không được dùng thay thế.',{needFile:true});
 const inherit=!hasItems&&follow&&!found.unknown&&prev?.x;
 const choices=inherit?[prev.x]:found.items;
 const prior=prev&&(prev.needsChoice||follow||sel||choices.length===1&&prev.x?.idx===choices[0].idx)&&(!prev.x||choices.some(x=>x.idx===prev.x.idx))?prev:null;
 const applies=c.task?.product&&choices.some(x=>[clean28(x.sku),...words28(x)].some(s=>s===clean28(c.task.product)));
 const requested36=choices.length===1&&!found.ask&&(intent==='quote'||c.fromListening36)?
  listen36.requestedQty(choices[0],src,customer28(text,choices[0])||brief?.customer||prior?.customer,c):null;
 const quantity=sel?.qty??(found.ordinal||sel?null:qty28(text,choices[0]))??requested36??brief?.qty??prior?.qty??(applies?c.task.qty:null)??null;
 if(!choices.length)return ask('Bạn cần tra mặt hàng nào?','Chưa xác định được sản phẩm trong '+src.label+'. Hãy nhập tên đầy đủ hoặc mã hàng. Bạn cũng có thể chọn từ danh mục.',{qty:quantity,original:prior?.original||text});
 if(choices.length>1||!inherit&&found.ask){
  const line=found.multi?'Mỗi báo giá mẫu dùng một mã hàng ở một kho. Bạn muốn bắt đầu với mã nào?':choices.length>1?'Có '+choices.length+' dòng phù hợp. Chọn mã hàng và kho cần dùng.':'Thông tin chưa khớp hoàn toàn. Đây có phải mặt hàng bạn muốn tra không?';
  return ask('Chọn đúng sản phẩm và kho',line,{choices:choices.slice(0,8).map(x=>x.idx),qty:found.multi?null:quantity,original:prior?.original||text});
 }
 const x=choices[0],customer=sel?.customer||customer28(text,x)||prior?.customer||customer28(prior?.original||'',x)||brief?.customer||(applies?c.task.customer:'')||'';
 const trade={...base,needsChoice:false,x,qty:quantity,customer:src===sample28&&x.sku==='KS-200'&&listen36.isBM(customer)?main28().customer:customer,sourceName:src.label,asOf:src.asOf,priceLabel:src.priceLabel};
 if(quantity===0)return ask('Cần xác nhận số lượng','Nhập số lượng nguyên từ 1 đến 999.999 cho '+x.sku+'.',{...trade,qty:null,awaitQuantity:true});
 const quoted=intent==='quote',availability=available28(x,quantity);
 const steps=[],ids=[],lines=[x.sku+' · '+x.name+' · '+x.store];
 const step=(id,label,detail,from)=>{if(!ids.includes(id))ids.push(id);steps.push({id,label,detail,source:from||src.label})};
 if(quoted)step('sales','Xác định mặt hàng',lines[0]);
 step('stock','Đối chiếu tồn kho',availability);
 if(x.onHand!=null)lines.push('Tồn ghi sổ '+num(x.onHand)+' · Đã giữ '+num(x.reserved)+' · '+availability);
 else lines.push(availability);
 if(src===sample28&&x.sku==='KS-200')lines.push('40 chiếc đang đặt, chưa xác nhận ngày về.');
 if(x.price)lines.push('Giá bán '+num(x.price)+' đ/'+x.unit+' trước VAT.');
 else lines.push('Chưa có giá bán được phép sử dụng. Chỉ có thể tra tồn.');
 const total=x.price&&quantity?quantity*x.price:null;
 if(quoted&&total&&Number.isSafeInteger(total)){
  const summary=num(quantity)+' '+x.unit+' × '+num(x.price)+' đ = '+num(total)+' đ trước VAT.';
  lines.push(summary);step('finance','Tính thành tiền',summary,src.priceLabel);
  step('docs','Chuẩn bị nội dung báo giá',customer||'Cần xác nhận khách hàng.','Mẫu báo giá');
  step('review','Kiểm tra luồng trình','Minh xác nhận trình. Lan duyệt nội bộ.','Quy trình mẫu');
  if(customer)lines.push('Khách hàng · '+customer);
  if(listen36.matching(trade)&&(!c.task||c.task.id==='binh-minh')){
   const saved=main28();
   lines.push('Đã có hồ sơ '+saved.id+' cho dự án Bình Minh. '+(quantity===saved.qty?'Dùng lại hồ sơ này.':'Xem phương án mới trước khi sửa bản nháp.'));
  }else if(quantity!==200&&x.sku==='KS-200'&&src===sample28)lines.push('Đây là phương án tham khảo. Chọn lập nháp để tạo hồ sơ riêng.');
 }else if(quoted&&!quantity&&x.price){lines.push('Bạn cần báo giá bao nhiêu '+x.unit+'? Trả lời ngay bên dưới.');trade.awaitQuantity=true}
 else if(total&&!Number.isSafeInteger(total)){lines.push('Tổng tiền vượt ngưỡng cho phép. Hãy kiểm tra lại số lượng.');trade.awaitQuantity=true}
 if(c.partial)lines.push('Minh chưa có quyền xem giá vốn hay tính lợi nhuận từ giá vốn.');
 return {title:(quoted?'Báo giá ':'Tồn kho · ')+(quantity?num(quantity)+' ':'')+x.name,ids,steps,lines,quantity,link:'inventory',blocked:false,handled:true,trade};
}

