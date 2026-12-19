// Local policy simulator. Never accepts a prompt or stores the body of a document.
const security45=(()=>{
 const levels={public:'Công khai',internal:'Nội bộ',sensitive:'Nhạy cảm',secret:'Mật'};
 const examples={public:'Tờ giới thiệu sản phẩm',internal:'Quy trình giao hàng',sensitive:'Công nợ khách hàng',secret:'Giá dự thầu chưa công bố'};
 const roles={staff:'Kinh doanh',lead:'Trưởng phòng',ceo:'CEO',admin:'Quản trị'};
 const sources={knowledge:'Kho tri thức',misa:'MISA',eshop:'eShop',tender:'Đấu thầu',record:'Hồ sơ'};
 const key='security45',ids=Object.keys(levels),people=Object.keys(roles);
 const admin=()=>preview34&&role34()==='admin';
 const defaults=()=>({cloud:true,local:true,mask:true,outs:['public'],read:{public:people,internal:people,sensitive:people,secret:['ceo','admin']},revision:1,log:[]});
 function read(){
  const d=defaults(),v=api45.get(key,null);
  if(v===null||v===undefined)return d;
  return {cloud:v.cloud===true,local:v.local===true,mask:true,
   outs:['public','internal'].filter(id=>Array.isArray(v.outs)&&v.outs.includes(id)),
   read:Object.fromEntries(ids.map(id=>[id,people.filter(r=>Array.isArray(v.read?.[id])&&v.read[id].includes(r))])),
   revision:Number.isSafeInteger(v.revision)?v.revision:1,log:Array.isArray(v.log)?v.log.slice(0,60):[]};
 }
 function decide(cfg,level,role){
  const known=ids.includes(level),allowed=known&&people.includes(role)&&cfg.read[level].includes(role);
  const safe=level==='public'||level==='internal';
  return {level,label:known?levels[level]:'Chưa phân loại',read:allowed,
   local:allowed&&cfg.local,cloud:allowed&&safe&&cfg.cloud&&cfg.outs.includes(level),mask:true};
 }
 const policy=(level,role=role34())=>decide(read(),level,role);
 function lookup(source){
  if(!Object.hasOwn(sources,source))return false;
  const days=api45.get('lookups45',{}),today=day28().slice(0,10),id=role34();
  const keep=Object.fromEntries(Object.entries(days||{}).filter(([k])=>/^\d{4}-\d\d-\d\d$/.test(k)).sort().slice(-34));
  const now=keep[today]||={},counts=now[id]||={};
  counts[source]=(Number(counts[source])||0)+1;
  return api45.put('lookups45',keep);
 }
 function lookups(since){
  const start=new Date(since+25200000).toISOString().slice(0,10),id=role34();
  return Object.entries(api45.get('lookups45',{})||{}).reduce((n,[day,data])=>
   day>=start?n+Object.values(data?.[id]||{}).reduce((s,v)=>s+(Number(v)||0),0):n,0);
 }
 const wrap=(title,body,action='')=>'<section class="spCard"><header><h2>'+title+'</h2>'+action+'</header>'+body+'</section>';
 const tag=(txt,tone='')=>'<span class="spTag '+tone+'">'+esc(txt)+'</span>';
 const check=(id,on,name,cl='')=>'<input type="checkbox" class="'+cl+'" id="sp45'+id+'" aria-label="'+esc(name)+'"'+(on?' checked':'')+'>';
 const pick=(id,caption,list,value)=>'<label>'+caption+'<select id="sp45'+id+'">'+Object.entries(list).map(([k,name])=>'<option value="'+k+'"'+(k===value?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
 const control=(id,title,sym,cl='')=>button('security45:'+id,title,sym,'spBtn '+cl);
 const toggle=(id,on,title,hint)=>'<label class="spLine"><span><b>'+title+'</b><small>'+hint+'</small></span>'+check(id,on,title,'spSwitch')+'</label>';
 function matrix(cfg){
  return '<div class="spScroll"><table><thead><tr><th>Phân loại</th>'+people.map(r=>'<th>'+roles[r]+'</th>').join('')+'<th>Cho phép cloud</th></tr></thead><tbody>'+
   ids.map((id,i)=>'<tr><td><b><i class="spDot dot'+i+'"></i>'+levels[id]+'</b><small>'+examples[id]+'</small></td>'+
    people.map(r=>'<td>'+check(id+r,cfg.read[id].includes(r),roles[r]+' đọc tài liệu '+levels[id].toLowerCase())+'</td>').join('')+
    '<td>'+(i<2?check(id+'out',cfg.outs.includes(id),'Cho phép cloud với tài liệu '+levels[id].toLowerCase()):tag('Luôn chặn','lock'))+'</td></tr>').join('')+
   '</tbody></table></div><p>Quyền đọc còn phụ thuộc phạm vi của từng tài liệu. Quyền quản trị chính sách không tự cấp quyền đọc hồ sơ.</p>';
 }
 const samples={public:'Catalogue robot STEM đã công bố',internal:'Kế hoạch giao hàng kèm số điện thoại',sensitive:'Bảng đối chiếu nợ của khách hàng',secret:'Đơn giá gói thầu chưa công bố'};
 const routes={cloud:'Cloud AI Enterprise',local:'AI nội bộ',query:'Tra cứu trực tiếp'};
 let test={level:'secret',role:'staff',route:'cloud',dest:'approved',mask:true},last=null;
 function testPanel(){
  return pick('Level','Tình huống mẫu',samples,test.level)+
   '<div class="spGrid">'+pick('Role','Vai trò',roles,test.role)+pick('Route','Cách xử lý',routes,test.route)+'</div>'+
   '<div id="sp45CloudOptions"'+(test.route==='cloud'?'':' hidden')+'>'+pick('Dest','Điểm đến', {approved:'Được phép · Không lưu dữ liệu',unknown:'Ngoài danh sách cho phép',retained:'Có lưu dữ liệu'},test.dest)+
   '<label class="spMask">'+check('Mask',test.mask,'Đã ẩn thông tin định danh')+'Đã ẩn thông tin định danh cá nhân</label></div>'+
   control('test','Kiểm tra chính sách','Play','primary')+'<div role="status" id="sp45Result">'+result()+'</div>';
 }
 function result(){
  if(!last)return '<p>Chọn một tình huống để thử chính sách đã lưu. Không có dữ liệu nào được gửi ra ngoài.</p>';
  return '<div class="spResult '+(last.ok?'pass':'stop')+'"><b>'+icon(last.ok?'CircleCheck':'ShieldCheck')+esc(last.title)+'</b><span>'+esc(last.why)+'</span></div>';
 }
 function testCase(cfg,t){
  const p=decide(cfg,t.level,t.role);
  const deny=why=>({ok:false,title:'Chặn yêu cầu',why});
  if(!p.read)return deny('Vai trò này không có quyền đọc dữ liệu '+p.label.toLowerCase()+'.');
  if(t.route==='query')return {ok:true,title:'Tra cứu trực tiếp',why:'Đọc dữ liệu mẫu theo quyền. Không dùng token suy luận.'};
  if(t.route==='local')return p.local?{ok:true,title:'Cho phép xử lý nội bộ',why:'Tài liệu ở lại trong hệ thống nội bộ.'}:deny('AI nội bộ đang tắt.');
  if(t.route!=='cloud'||!p.cloud)return deny('Chính sách chặn cloud với yêu cầu này.'+(p.local?' Có thể chọn AI nội bộ.':''));
  if(t.dest!=='approved')return deny(t.dest==='retained'?'Điểm đến chưa đáp ứng yêu cầu không lưu dữ liệu.':'Điểm đến không nằm trong danh sách được phép.');
  if(t.level==='internal'&&!t.mask)return deny('Cần ẩn số điện thoại trước khi chuyển qua cổng kiểm soát.');
  return {ok:true,title:'Đủ điều kiện dùng cloud',why:t.level==='internal'?'Bản mẫu chỉ giữ mã đơn hàng và lịch giao. Số điện thoại đã ẩn.':'Tài liệu công khai, điểm đến hợp lệ. Chỉ kiểm tra quy tắc.'};
 }
 function audit(cfg){
  return cfg.log.length?'<ul class="spLog">'+cfg.log.slice(0,8).map(x=>'<li>'+tag(x.title,x.ok?'pass':'lock')+'<span>'+esc(x.info)+'</span><time>'+esc(format28(x.at))+' · v'+esc(x.rev)+'</time></li>').join('')+'</ul>':'<p>Chưa có thay đổi hoặc lượt kiểm tra nào trong thẻ này.</p>';
 }
 function view(){
  if(!admin())return '<section id="security45"><p>Chỉ quản trị viên được xem chính sách AI.</p></section>';
  const cfg=read();last=null;
  return '<div id="security45"><div class="spHead"><h1>Bảo mật &amp; Chính sách AI</h1>'+tag('Mô phỏng · v'+cfg.revision)+'<span class="spSpace"></span>'+control('save','Lưu chính sách','Check','primary')+'</div>'+
   '<p class="spIntro">Quản trị viên · Phạm vi thử nghiệm trong thẻ hiện tại. Thiết lập không thay đổi máy chủ, tài khoản hoặc dịch vụ AI thật.</p>'+
   '<div class="spLayout"><div class="spStack">'+wrap('Nơi xử lý dữ liệu',
     toggle('Local',cfg.local,'AI nội bộ','Xử lý tại chỗ theo quyền đọc của từng vai trò.')+
     toggle('Cloud',cfg.cloud,'Cloud AI Enterprise','Chỉ tới đích được phép, sau khi ẩn thông tin định danh.')+
     '<div class="spGuard">'+icon('ShieldCheck')+'<span>Dữ liệu nhạy cảm và mật luôn ở nội bộ. Cloud phải cam kết không lưu nội dung và không dùng để huấn luyện.</span></div>')+
    wrap('Quyền đọc và phạm vi cloud',matrix(cfg),control('cancel','Bỏ thay đổi','RotateCcw'))+
    '</div><div class="spStack">'+wrap('Thử chính sách','<div class="spTest">'+testPanel()+'</div>',tag('Dữ liệu mẫu'))+'</div></div>'+
    wrap('Nhật ký chính sách','<div id="sp45Log">'+audit(cfg)+'</div>','<small>8 mục gần nhất · Không ghi nội dung</small>')+'</div>';
 }
 function fromUI(cfg){
  const yes=id=>byId('sp45'+id)?.checked===true;
  return {...cfg,cloud:yes('Cloud'),local:yes('Local'),outs:['public','internal'].filter(id=>yes(id+'out')),
   read:Object.fromEntries(ids.map(id=>[id,people.filter(r=>yes(id+r))]))};
 }
 function record(cfg,title,info,ok){
  cfg.log=[{title,info,ok,at:Date.now(),rev:cfg.revision},...cfg.log].slice(0,60);
  return api45.put(key,cfg)!==false;
 }
 function action(cmd){
  const root=byId('security45');
  if(!admin()||page!=='security'||!root)return;
  const op=cmd.split(':')[1],cfg=read();
  if(op==='cancel'){root.outerHTML=view();return}
  const d=fromUI(cfg);
  const changes=[];
  if(cfg.local!==d.local)changes.push('AI nội bộ '+(d.local?'bật':'tắt'));
  if(cfg.cloud!==d.cloud)changes.push('Cloud '+(d.cloud?'bật':'tắt'));
  for(const id of ids){
   if(cfg.outs.includes(id)!==d.outs.includes(id))changes.push(levels[id]+(d.outs.includes(id)?' cho phép cloud':' chặn cloud'));
   for(const r of people)if(cfg.read[id].includes(r)!==d.read[id].includes(r))changes.push(roles[r]+(d.read[id].includes(r)?' được đọc ':' bị chặn ')+levels[id].toLowerCase());
  }
  if(op==='save'){
   if(!changes.length)return notice('Chính sách đã được lưu. Không có thay đổi mới.');
   d.revision++;
   if(!record(d,'Đã lưu',changes.join(' · '),true))return notice('Không lưu được thiết lập trong thẻ này.');
   root.outerHTML=view();notice('Đã lưu chính sách mô phỏng v'+d.revision+'.');return;
  }
  if(op!=='test')return;
  if(changes.length)return notice('Lưu chính sách hoặc bỏ thay đổi trước khi kiểm tra.');
  const value=k=>byId('sp45'+k).value;
  test={level:value('Level'),role:value('Role'),route:value('Route'),dest:value('Dest'),mask:byId('sp45Mask').checked};
  last=testCase(cfg,test);
  const info=[roles[test.role],levels[test.level],routes[test.route],last.why].join(' · ');
  if(!record(cfg,last.title,info,last.ok))notice('Chưa ghi được nhật ký kiểm tra.');
  byId('sp45Result').innerHTML=result();byId('sp45Log').innerHTML=audit(cfg);
 }
 document.addEventListener('change',e=>{
  if(page!=='security'||!admin()||!e.target.closest('#security45'))return;
  byId('sp45CloudOptions').hidden=byId('sp45Route').value!=='cloud';
  last=null;byId('sp45Result').innerHTML=result();
 });
 return {view,action,policy,lookup,lookups};
})();
