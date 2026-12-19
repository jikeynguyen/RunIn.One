// The source is always explicit. A selected file never leaves this document.
const sample28 = {
 id:'demo',label:'MISA giả lập',asOf:'08:00 · 18/12/2026',priceLabel:'Giá bán mẫu trước VAT',items:[
  ['KS-200','Kiosk tiếp đón','Hà Nội',160,0,100000000,'kiosk|ki-ốt|ki ốt|kiosk bệnh viện'],
  ['BCU-01','Bút cảm ứng cho máy tính bảng','TP.HCM',30,6,450000,'bút cảm ứng|stylus|bút cho máy tính bảng|bút cảm ứng máy tính bảng'],
  ['BCU-02','Bút cảm ứng cho màn hình tương tác','Hà Nội',15,3,850000,'bút cảm ứng|stylus|bút cho màn hình tương tác|bút cảm ứng màn hình tương tác'],
  ['MH-75','Màn hình tương tác 75 inch','TP.HCM',12,2,47500000,'màn hình|màn hình tương tác|màn hình 75 inch'],
  ['MH-75','Màn hình tương tác 75 inch','Hà Nội',7,2,47500000,'màn hình|màn hình tương tác|màn hình 75 inch'],
  ['MH-86','Màn hình tương tác 86 inch','TP.HCM',4,4,64500000,'màn hình|màn hình tương tác|màn hình 86 inch'],
  ['MTB-10','Máy tính bảng 10 inch','Hà Nội',84,14,6400000,'máy tính bảng|tablet|tablet 10 inch'],
  ['ST-01','Bộ thực hành robot STEM','Hà Nội',32,8,16500000,'robot stem|robot|bộ robot stem','bộ'],
  ['CB-02','Cảm biến nhiệt độ','TP.HCM',120,12,680000,'cảm biến'],
  ['CB-03','Cảm biến độ ẩm','TP.HCM',54,8,590000,'cảm biến'],
  ['QR-01','Máy đọc mã QR','Hà Nội',21,6,2200000,'máy quét qr|đầu đọc qr|máy đọc qr'],
  ['PR-80','Máy in nhiệt 80 mm','TP.HCM',25,5,2800000,'máy in|máy in nhiệt'],
  ['CAM-04','Camera hội nghị','Hà Nội',3,1,null,'camera|camera họp trực tuyến']
 ].map(([sku,name,store,onHand,reserved,price,s,unit='chiếc'],idx)=>({sku,name,store,onHand,reserved,stock:onHand-reserved,price,unit,available:true,aliases:s.split('|'),idx}))
};
const key28='runin:DEMO:minh.kd:nhap28';
const clean28=s=>simplify(s??'').replace(/[^a-z0-9]+/g,' ').trim();
const format28=t=>new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
const day28=()=>new Date(Date.now()+25200000).toISOString().slice(0,16);
let source28=sample28, sheets28=[], selectedSheet28=0, importRev28=0, filter28='', return28=null, find28='stock', resultLimit28=30;
names.set('inventory','Tra tồn kho');
names.set('data-source','Nguồn tồn kho');
const src28=()=>source28?(source28.id==='demo'?'MISA giả lập · '+new Set(source28.items.map(x=>x.sku)).size+' mã hàng':source28.label+' · '+source28.asOf):'Cần mở lại tệp nguồn';
const srcChip28=()=>act('data-source',icon('Database')+'<span>'+esc(src28())+'</span>'+icon('ChevronDown'),'b28src');
const info28=(html,warning=false)=>'<div class="b28info'+(warning?' b28warning':'')+'">'+icon(warning?'CircleAlert':'Info')+'<div>'+html+'</div></div>';
const options28=(ls,i)=>ls.map(([v,k])=>'<option value="'+esc(v)+'"'+(v===i?' selected':'')+'>'+esc(k)+'</option>').join('');
const pick28=(id,text,opts,val)=>'<label>'+esc(text)+'<select id="'+id+'">'+options28(opts,val)+'</select></label>';
const fields28={
 sku:/^(ma (hang( hoa)?|vthh|vat tu( hang hoa)?|san pham|hh|sp)|sku|item code|product code|inventoryitemcode|ma vt|ma so hang hoa)$/,
 name:/^(ten (hang( hoa)?|vthh|vat tu( hang hoa)?|san pham|hh|sp)|item name|product name|inventoryitemname|ten vt)$/,
 store:/^(ma kho|ten kho|kho|warehouse( code| name)?|stockcode)$/,
 unit:/^(don vi tinh|dvt|unit|unitname)$/,
 free:/^((so luong |sl )?(ton (kho )?)?kha dung|available( stock| quantity)?|ton co the ban|co the ban)$/,
 stock:/^((so luong |sl )?(ton( kho)?( cuoi ky)?|cuoi ky)|cuoi ky (so luong|sl)|stock|on hand|qty on hand|ton ck|sl ton ck)$/,
 price:/^((don )?gia ban( le| si| buon| [1-9])?( vnd| d| vnd chua vat| chua vat)?|sales? price( vnd)?|selling price|don gia co dinh)$/
};
function getLayout28(sheet){
 const rows=sheet.rows;
 for(let i=0;i<Math.min(45,rows.length);i++){
  const hdr=Array.from(rows[i]||[],s=>String(s??'').trim());
  const all=k=>hdr.map((s,j)=>[j,s]).filter(([,s])=>fields28[k].test(clean28(s)));
  const sku=all('sku'),name=all('name'),free=all('free'),stock=all('stock'),unit=all('unit'),store=all('store'),price=all('price');
  if(sku.length!==1||name.length!==1||!(free.length||stock.length))continue;
  const warehouse=store.find(([,s])=>/^(ma kho|warehouse code|stockcode)$/.test(clean28(s)))||store[0];
  return {start:i+1,sku:sku[0][0],name:name[0][0],store:warehouse?.[0],unit:unit[0]?.[0],quantities:[...free,...stock],price};
 }
 return null;
}
function importBody28(){
 const sheet=sheets28[selectedSheet28],layout=sheet&&getLayout28(sheet);
 if(!sheet)return '';
 const chooser=pick28('b28sheet','Trang dữ liệu',sheets28.map((s,i)=>[i,s.name]),selectedSheet28);
 if(!layout)return chooser+info28('Chưa tìm thấy dòng tiêu đề có mã hàng, tên hàng và số tồn. Chọn trang khác hoặc xuất dạng dữ liệu với một hàng tiêu đề.',true);
 const {store,unit,quantities,price}=layout;
 const field=(id,t)=>'<label>'+t+'<input id="'+id+'" maxlength="50" autocomplete="off"></label>';
 return '<div class="b28form">'+chooser+pick28('b28sys','Hệ thống xuất báo cáo',[['MISA','MISA'],['ERP','ERP khác']],'MISA')+
 '<label>Thời điểm chốt số liệu · giờ Việt Nam<input type="datetime-local" id="b28date" max="'+day28()+'"></label>'+
 pick28('b28stock','Số lượng đối chiếu',quantities,quantities[0][0])+
 pick28('b28price','Giá bán được phép dùng (VND)',[[-1,'Chỉ tra tồn, chưa có giá bán'],...price],-1)+
 (store==null?field('b28store','Kho áp dụng cho toàn bộ tệp'):'')+(unit==null?field('b28unit','Đơn vị tính chung cho cả tệp'):'')+
 pick28('b28fmt','Định dạng số trong ô văn bản',[['vi','1.234,56'],['en','1,234.56']],'vi')+'</div>'+
 info28('Chỉ chọn giá bán trước VAT đúng đơn vị tính. Cột tồn cuối kỳ chỉ cho biết số ghi sổ. Số khả dụng cần dữ liệu riêng của kho.')+
 buttons([button('load28','Dùng dữ liệu này','Check','primary'),button('clearFile28','Bỏ tệp')]);
}
function dataView28(){
 return card('Nguồn đang dùng',row('inventory','Database',src28(),source28&&source28.id!=='demo'?source28.items.length+' dòng · '+source28.priceLabel:'Chưa kết nối trực tiếp MISA hoặc ERP',source28?.id==='demo'?'Minh họa':source28?'Tệp nội bộ':'Thiếu nguồn',source28&&source28.id!=='demo'?'done':'blocked')+
 (source28?.id!=='demo'?body(buttons([button('useDemo28','Chuyển sang dữ liệu mẫu','RefreshCw','secondary')])):''))+
 card('Đọc báo cáo từ MISA hoặc ERP',body('<p>Chọn báo cáo được phép chia sẻ cho kinh doanh. Mỗi dòng ứng với một mã hàng và một kho. Dùng một hàng tiêu đề gồm mã hàng, tên hàng, kho, ĐVT, số lượng cuối kỳ hoặc số lượng tồn khả dụng và giá bán nếu có.</p>'+
 '<label class="b28upload">'+icon('FileSpreadsheet')+'<span>Chọn tệp Excel hoặc CSV<small>.xlsx, .csv, .tsv · Chỉ đọc trên thiết bị này</small></span><input type="file" accept=".xlsx,.csv,.tsv" id="b28file"></label><div id="b28import">'+importBody28()+'</div><div id="b28error" role="alert"></div>'))+
 info28('Không dùng báo cáo chứa giá vốn hoặc dữ liệu cá nhân. Sau khi tải lại trang, mở lại tệp để tra mới. Hồ sơ đã lưu trong thẻ này vẫn giữ số liệu tại thời điểm lập cho đến khi đăng xuất hoặc đóng thẻ.');
}
function number28(v,fmt,optional){
 if(typeof v==='number')return v;
 let s=String(v??'').trim().replace(/\s+/g,'').replace(/(đ|₫|vnd)$/i,'');
 if(!s&&optional)return null;
 if(fmt==='vi'&&/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(s))return Number(s.replaceAll('.','').replace(',','.'));
 if(fmt==='en'&&/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s))return Number(s.replaceAll(',',''));
 return NaN;
}
async function selectFile28(input){
 const rev=++importRev28,el=byId('b28import'),error=byId('b28error');
 const file=input.files[0];if(!file)return;
 sheets28=[];error.textContent='';el.textContent='Đang đọc tiêu đề báo cáo…';
 try{
  const sheets=await readInventory28(file);
  if(rev!==importRev28||!el.isConnected)return;
  if(!sheets.length)throw Error('Không tìm thấy trang dữ liệu có thể đọc.');
  sheets28=sheets;selectedSheet28=Math.max(0,sheets.findIndex(getLayout28));el.innerHTML=importBody28();
 }catch(e){if(rev===importRev28){el.textContent='';error.textContent=e.message||'Không đọc được tệp. Hãy xuất lại dạng dữ liệu.'}}
}
function applyFile28(){
 const sheet=sheets28[selectedSheet28];if(!sheet)return;
 const layout=getLayout28(sheet);if(!layout)return;
 const value=id=>byId(id)?.value.trim()||'';
 const fail=s=>{byId('b28error').textContent=s};
 const raw=value('b28date'), stamp=Date.parse(raw+':00+07:00');
 if(!raw||!Number.isFinite(stamp)||stamp>Date.now())return fail('Nhập đúng ngày, giờ chốt số liệu trong quá khứ hoặc hiện tại.');
 const qi=Number(value('b28stock')),pi=Number(value('b28price')),fmt=value('b28fmt');
 const q=layout.quantities.find(([i])=>i===qi),p=layout.price.find(([i])=>i===pi);
 if(!q||pi!==-1&&!p)return fail('Chọn cột số lượng và cột giá bán hợp lệ.');
 const available=fields28.free.test(clean28(q[1]));
 const items=[],seen=new Set();
 for(let i=layout.start;i<sheet.rows.length;i++){
  const cells=sheet.rows[i];if(!cells)continue;
  const cell=j=>String(cells[j]??'').trim();
  const sku=cell(layout.sku),name=cell(layout.name);
  if(!sku&&!name&&!cell(qi)||/^(tong cong|tong so|cong|grand total|total)$/.test(clean28(sku||name)))continue;
  if(!sku&&!cell(qi)&&!cell(pi))continue;
  const store=layout.store==null?value('b28store'):cell(layout.store),unit=layout.unit==null?value('b28unit'):cell(layout.unit);
  const line='Dòng '+(i+1)+' · ';
  if(!clean28(sku)||!name||!store||!unit||sku.length>80||name.length>240||store.length>100||unit.length>40)return fail(line+'Cần mã, tên hàng, kho và đơn vị tính rõ ràng.');
  const tag=JSON.stringify([sku.toUpperCase(),store.toUpperCase()]);
  if(seen.has(tag))return fail(line+'Trùng mã hàng trong cùng kho. Hãy xuất báo cáo tổng hợp theo mã và kho, không tách theo lô.');
  seen.add(tag);
  const stock=number28(cells[qi],cells.numeric?.has(qi)?'en':fmt,false),price=p?number28(cells[pi],cells.numeric?.has(pi)?'en':fmt,true):null;
  if(!Number.isFinite(stock)||Math.abs(stock)>1e12||price!==null&&(!Number.isSafeInteger(price)||price<0))return fail(line+'Kiểm tra số tồn, định dạng số và giá bán nguyên theo VND. Không tự quy ô trống thành 0.');
  items.push({sku,name,store,unit,stock,price:price||null,available,aliases:[],idx:items.length});
 }
 if(!items.length)return fail('Báo cáo không có dòng hàng hợp lệ.');
 const next={id:unique28(),items,label:value('b28sys')+' · Bản xuất',asOf:format28(stamp),priceLabel:p?p[1]:'Chưa chọn giá bán',quantityLabel:q[1]};
 if(!persist28(records28,true))return fail('Trình duyệt đang chặn lưu theo thẻ. Chưa đổi nguồn.');
 switch28(next);
}
function switch28(next){
 source28=next;filter28='';resultLimit28=30;sheets28=[];importRev28++;
 const prior=return28;return28=null;
 go('inventory');
 if(next.id!=='demo'&&prior?.text){if(prior.run?.task)go('viec/'+prior.run.task);send(prior.text,prior.agent)}
 else notice('Đang dùng '+src28());
}
function visibleItems28(){
 if(!source28)return '';
 const term=clean28(filter28);
 const found=source28.items.filter(item=>!term||clean28([item.sku,item.name,item.store,...item.aliases].join(' ')).includes(term));
 return '<div class="b28count">'+num(found.length)+' dòng · '+esc(source28.priceLabel)+'</div>'+found.slice(0,resultLimit28).map(x=>
 row('item28:'+x.idx,'Package',x.name,x.sku+' · '+x.store+' · '+(x.available?'Khả dụng':'Tồn cuối kỳ'),num(x.stock)+' '+x.unit,x.stock>0?'done':'blocked')).join('')+
 (found.length>resultLimit28?body(buttons([button('more28','Xem thêm','ChevronDown','secondary')])):found.length?'':body('Không có mã hoặc tên hàng phù hợp. Hãy kiểm tra lại nguồn và từ khóa.'));
}
function inventory28(){
 return '<div class="b28top">'+srcChip28()+button('data-source','Chọn báo cáo','Upload','secondary')+'</div>'+
 (source28?.id==='demo'?info28('Đang xem dữ liệu minh họa. Chọn báo cáo đã xuất từ MISA hoặc ERP để tra theo số liệu của doanh nghiệp.',true):!source28?info28('Cần mở lại báo cáo để tra hàng mới. Các hồ sơ đã lưu vẫn mở được ở mục Phê duyệt.',true):info28('Số liệu theo bản xuất đã chọn. Chưa đồng bộ trực tiếp với kho.'))+
 composer('Ví dụ, kiểm tra tồn kho theo tên hoặc mã hàng…')+
 (source28===sample28?'<div class="aQuick">'+act('try:stock:1',icon('PackageSearch')+'Tra tồn bút cảm ứng')+act('try:sales:1',icon('FilePenLine')+'Báo giá 10 BCU-01')+'</div>':'')+
 (source28?card('Danh mục theo kho','<div class="b28search">'+icon('Search')+'<input type="search" id="b28filter" placeholder="Tìm mã, tên hàng hoặc kho" aria-label="Tìm hàng" value="'+esc(filter28)+'"></div><div id="b28items">'+visibleItems28()+'</div>'):'');
}
function sourceAction28(a,k,id){
 if(a==='clearFile28'){sheets28=[];importRev28++;render();return true}
 if(a==='load28'){applyFile28();return true}
 if(a==='useDemo28'){if(persist28(records28,false))switch28(sample28);else notice('Chưa lưu được thay đổi nguồn.');return true}
 if(a==='more28'){resultLimit28+=50;byId('b28items').innerHTML=visibleItems28();return true}
 if(k==='item28'&&source28?.items[id]){const x=source28.items[id],prior=return28?.run,t=prior?.plan?.trade;start28((find28==='quote'?'Báo giá ':'Tra tồn ')+x.sku+' · '+x.store,{idx:x.idx,source:source28.id,intent:find28,qty:t?.qty,customer:t?.customer||customer28(t?.original||'',x)},prior);return true}
 return false;
}
