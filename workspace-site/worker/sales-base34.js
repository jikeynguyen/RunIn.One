// Employee-only HTML. Role previews below affect sample data, never server access.
const preview34=['127.0.0.1','localhost','[::1]'].includes(location.hostname)||location.protocol==='file:';
const prefix34='runin:DEMO:minh.kd:suite34:';
const roles34={staff:'Nhân viên kinh doanh',lead:'Trưởng phòng',ceo:'CEO',admin:'Quản trị viên'};
function load34(key,fallback){
 try{const v=sessionStorage.getItem(prefix34+key);return v===null?fallback:JSON.parse(v)}
 catch{return fallback}
}
function save34(key,value){
 try{sessionStorage.setItem(prefix34+key,JSON.stringify(value));return true}
 catch{notice('Không thể lưu thay đổi trong thẻ này. Kiểm tra dung lượng trình duyệt.');return false}
}
function clearSuite34(){
 try{for(const k of Object.keys(sessionStorage))if(k.startsWith(prefix34))sessionStorage.removeItem(k)}catch{}
}
let previewRole34=preview34?load34('role','staff'):'staff';
const role34=()=>Object.hasOwn(roles34,previewRole34)?previewRole34:'staff';
const legacyCatalog34=[
 ['inventory','Tra tồn kho','PackageSearch','Tra theo tên, mã hàng và kho.','MISA · Mẫu','blue'],
 ['newQuote28','Lập báo giá','FilePenLine','Từ yêu cầu đến bản nháp trình duyệt.','Kinh doanh','green'],
 ['suite:app:leave','Nghỉ phép','CalendarCheck','Đề nghị nghỉ và theo dõi phê duyệt.','Nhân sự','purple'],
 ['suite:app:time','Bổ sung công','Clock3','Giải trình giờ vào hoặc ra còn thiếu.','Nhân sự','amber'],
 ['suite:app:advance','Tạm ứng công tác','ReceiptText','Lập đề nghị tạm ứng cho chuyến đi.','Tài chính','green'],
 ['suite:app:it','Hỗ trợ IT','MonitorCog','Báo sự cố hoặc yêu cầu hỗ trợ.','Công nghệ','blue']
];
const appCatalog34=()=>preview34?apps48.shortcuts():legacyCatalog34;
const groups34=[
 ['main','Không gian cá nhân',['work','chats','listening','inbox','apps']],
 ['work','Công việc',['tasks','projects','calendar','requests','customers','tables']],
 ['resources','Tài liệu & Tri thức',['docs','knowledge','watch','learning']],
 ['build','AI & Tự động hóa',['agents','workflows','routines','skills','library']],
 ['manage','Quản trị',['monitor','connections','organization','security']]
];
const allowed34=id=>id==='security'?preview34&&role34()==='admin':id!=='organization'||role34()!=='staff';
const defaultPins34={staff:['inventory'],lead:['monitor','tables'],ceo:['monitor','requests','tables'],admin:['organization','connections','monitor']};
const navOptions34=()=>[...menu.filter(([id])=>!groups34[0][2].includes(id)&&allowed34(id)),...appCatalog34()];
const navItem34=id=>menu.find(x=>x[0]===id)||appCatalog34().find(x=>x[0]===id);
const prefKey34=()=>'runin:DEMO:minh.kd:nav34:'+role34();
function readNav34(){
 let data={};
 try{data=JSON.parse(localStorage.getItem(prefKey34())||'{}')||{}}catch{}
 const known=navOptions34().map(row=>row[0]);
 const valid=ids=>[...new Set(ids.filter(k=>known.includes(k)))];
 return {pins:valid(Array.isArray(data.pins)?data.pins:defaultPins34[role34()]),
  hidden:valid(Array.isArray(data.hidden)?data.hidden:[]),
  closed:Array.isArray(data.closed)?data.closed:[],agents:data.agents===true};
}
let nav34=readNav34();
function keepNav34(){
 try{localStorage.setItem(prefKey34(),JSON.stringify(nav34))}catch{}
}
function navMarkup34(){
 const link=id=>{
  if(id.startsWith('projects/'))return work38.nav(links38.get(id.slice(9)));
  if(id==='projects')return act('projects',icon('Folders')+'<span>Tất cả dự án</span>','r9link','Tất cả dự án');
  const [,name,symbol]=navItem34(id);
  return act(id,icon(symbol)+'<span>'+esc(name)+'</span>','r9link',name);
 };
 function group(key,title,items){
  items=items.filter(id=>!nav34.hidden.includes(id));
  if(!items.length)return '';
  const open=!nav34.closed.includes(key),label=key==='main'?'':'<button type="button" class="navHeading34" data-do="suite:fold:'+key+'" aria-expanded="'+open+'" aria-controls="nav34-'+key+'"><span>'+esc(title)+'</span>'+icon('ChevronDown')+'</button>';
  return '<div class="n22block block34" aria-label="'+esc(title)+'">'+label+'<div id="nav34-'+key+'" class="navItems34">'+items.map(link).join('')+'</div></div>';
 }
 const [first,...others]=groups34;
 const shortcuts=links38.pins().map(id=>'projects/'+id);
 if(!nav34.pins.includes('projects'))shortcuts.push('projects');
 return group(...first)+'<div id="navScroll34">'+group('pins','Đã ghim',nav34.pins)+group('project38','Dự án',shortcuts)+
  others.map(([k,label,ids])=>group(k,label,ids.filter(id=>id!=='projects'&&allowed34(id)&&!nav34.pins.includes(id)))).join('')+
  '<details id="pinned31" data-prefer="'+nav34.agents+'"><summary>Agent đã ghim'+icon('ChevronDown')+'</summary><div></div></details></div>';
}
function paintAccount34(){
 const description=roles34[role34()],account=byId('user34');
 const simulation=preview34&&role34()!=='staff',accountName=simulation?'Xem trước vai trò':'Nguyễn Minh';
 account.innerHTML='<i>'+(simulation?icon('UsersRound'):'NM')+'</i><span>'+accountName+'<small>'+esc(description)+'</small></span>'+icon('ChevronsUpDown');
 account.setAttribute('aria-label',accountName+' · '+description+' · Tài khoản và vai trò');
 account.title=description+' · Tùy chỉnh menu';
 document.querySelector('.salesName').textContent='Minh · '+(role34()==='staff'?'Kinh doanh':description);
 document.body.dataset.scope34=role34();
}
function revealNav34(){
 const here=byId('menu').querySelector('.r9link.active');
 if(!here)return;
 const section=here.closest('.block34'),head=section?.querySelector('.navHeading34');
 if(head&&!document.body.classList.contains('fold'))head.setAttribute('aria-expanded','true');
 const scroller=byId('navScroll34');
 if(!scroller.contains(here)){scroller.scrollTop=0;return}
 const box=scroller.getBoundingClientRect(),item=here.getBoundingClientRect();
 if(!item.height)return;
 // Keep pinned projects in view when navigating from a task or its detail.
 // Only scroll as far as required to reveal the current link.
 const projects=byId('nav34-project38')?.closest('.block34');
 if(here.closest('#nav34-work')&&projects&&projects.offsetHeight){
  const top=projects.getBoundingClientRect().top;
  if(item.bottom-top<=box.height-5&&(top<box.top||item.bottom>box.bottom)){
   scroller.scrollTop+=top-box.top;
   return;
  }
 }
 if(item.top<box.top)scroller.scrollTop+=Math.max(section.getBoundingClientRect().top,item.bottom-box.height)-box.top;
 else if(item.bottom>box.bottom)scroller.scrollTop+=item.bottom-box.bottom+3;
}
function updateNav34(){
 const top=byId('navScroll34').scrollTop;
 initMenu();paintPins31();menuView();byId('navScroll34').scrollTop=top;
}
function pinControl34(id,name){
 const added=nav34.pins.includes(id);
 return act('suite:pin:'+id,icon(added?'PinOff':'Pin'),'pin34'+(added?' pinned34':''),(added?'Bỏ ghim ':'Ghim ')+name);
}
function openAccount34(){
 closeNav();
 const dialog=byId('account34');
 const choices=Object.entries(roles34).map(([key,label])=>act('suite:role:'+key,
  icon(({staff:'UserRound',lead:'UsersRound',ceo:'Building2',admin:'ShieldCheck'})[key])+'<span>'+esc(label)+'</span>'+(role34()===key?icon('Check'):''),'choice34'+(role34()===key?' selected34':''))).join('');
 dialog.innerHTML='<div class="modalHead34"><div><b>Nguyễn Minh</b><small>RunIn Demo · Mô phỏng</small></div>'+act('suite:close',icon('X'),'','Đóng')+'</div>'+
  (preview34?'<div class="modalGroup34"><small>Xem giao diện theo vai trò</small>'+choices+'</div>':'')+
  '<div class="modalGroup34">'+button('profile',preview34&&['staff','lead'].includes(role34())?'Menu và Agent cá nhân':'Tùy chỉnh menu','SlidersHorizontal')+button('logout','Đăng xuất','LogOut')+'</div>';
 dialog.showModal();
}
function settings34(){
 const item=([id,label,symbol],i,move=false)=>{
  const up=move&&i>0?act('suite:up:'+id,icon('ArrowUp'),'pin34','Đưa '+label+' lên trên'):'';
  const down=move&&i<nav34.pins.length-1?act('suite:down:'+id,icon('ArrowDown'),'pin34','Đưa '+label+' xuống dưới'):'';
  // App shortcuts appear only when pinned. Their entries in Ứng dụng stay available.
  const hidden=nav34.hidden.includes(id),verb=hidden?'Hiện':'Ẩn';
  const toggle=move||menu.some(([k])=>k===id)?act('suite:visibility:'+id,verb,hidden?'soft34':'',verb+' '+label+' trên menu'):'';
  return '<div class="prefRow34">'+icon(symbol)+'<span>'+esc(label)+(hidden?'<small>Đang ẩn</small>':'')+'</span>'+up+down+toggle+pinControl34(id,label)+'</div>';
 };
 const options=navOptions34().filter(([id])=>!nav34.pins.includes(id));
 return '<section id="settings34"><div class="bar34"><h1>Tùy chỉnh menu</h1>'+button('suite:reset','Khôi phục mặc định','RotateCcw','soft34')+'</div>'+
  '<div class="person34"><i>NM</i><div><b>Nguyễn Minh</b><small>RunIn Demo · '+esc(roles34[role34()])+(preview34?' · Xem trước':'')+'</small></div>'+button('suite:account',preview34?'Đổi vai trò':'Tài khoản','ChevronsUpDown','soft34')+'</div>'+
  memory47.settings()+
  '<h2>Đã ghim</h2><p>Ẩn mục trên menu vẫn giữ vị trí ghim và cho phép tìm kiếm. Tùy chỉnh được lưu riêng theo vai trò.</p>'+
  '<div class="prefBox34">'+(nav34.pins.map((id,i)=>item(navItem34(id),i,true)).join('')||'<p>Chọn biểu tượng ghim bên dưới để thêm lối tắt.</p>')+'</div>'+
  '<h2>Chức năng và ứng dụng</h2><div class="prefGrid34">'+options.map((row,i)=>item(row,i)).join('')+'</div>'+
  '<h2>Ghim dự án</h2><div class="prefGrid34">'+links38.all().map(p=>'<div class="prefRow34">'+icon('Folder')+'<span>'+esc(p.name)+'</span>'+work38.pin(p)+'</div>').join('')+'</div>'+
  '<h2>Agent đã ghim</h2><div class="prefGrid34">'+agents26.map(a=>'<div class="prefRow34">'+face29(a)+'<span>'+esc(a.name)+'</span>'+
  act('pin:'+a.id,icon(isPinned(a)?'PinOff':'Pin'),'pin34'+(isPinned(a)?' pinned34':''),(isPinned(a)?'Bỏ ghim ':'Ghim ')+a.name)+'</div>').join('')+'</div></section>';
}
const appGroups34=['Tất cả','Đã ghim','Kinh doanh','Nhân sự','Tài chính','Công nghệ'];
let appQuery34='',appFilter34=0;
function appRows34(){
 const entries=legacyCatalog34.filter(([id,label,,desc,dept])=>
  (appFilter34===0||appFilter34===1&&nav34.pins.includes(id)||(dept.startsWith('MISA')?'Kinh doanh':dept)===appGroups34[appFilter34])&&
  compact([label,dept,desc].join(' ')).includes(compact(appQuery34)));
 return entries.map(([id,label,sym,desc,dept,hue])=>'<article><div><i class="appMark34 '+hue+'">'+icon(sym)+'</i>'+pinControl34(id,label)+'</div>'+
  act(id,'<b>'+esc(label)+'</b><span>'+esc(desc)+'</span><small>'+esc(dept)+icon('ArrowUpRight')+'</small>','appLaunch34')+'</article>').join('')||
  '<div class="empty34">Không có ứng dụng phù hợp. '+button('suite:filter:0','Xem tất cả')+'</div>';
}
function apps34(){
 if(preview34)return apps48.view();
 const n=services34.pending();
 return '<div id="apps34"><div class="bar34"><h1>Ứng dụng</h1>'+button('suite:serviceList','Yêu cầu của tôi'+(n?' · '+n+' chờ duyệt':''),'ClipboardList','soft34')+'</div>'+
  '<div class="find34"><label>'+icon('Search')+'<input type="search" id="appSearch34" value="'+esc(appQuery34)+'" placeholder="Tìm ứng dụng…" aria-label="Tìm ứng dụng"></label>'+
  '<div>'+appGroups34.map((title,i)=>act('suite:filter:'+i,title,i===appFilter34?'chosen34':'')).join('')+'</div></div>'+
  '<div id="appCards34">'+appRows34()+'</div>'+
  '<div class="auto34">'+icon('Workflow')+'<div><b>Việc lặp lại thường xuyên?</b><p>Ghép các bước thành quy trình và chọn khi nào cần người duyệt.</p></div>'+
  button('workflows','Mở quy trình','ArrowRight','soft34')+'</div></div>';
}
function ask34(text='',ids=[]){
 go('ask');
 const input=byId('wsAsk');
 input.dataset.ids=ids.filter(id=>agent(id)&&id!=='auto').join(',');
 input.value=text;paintComposer33();input.focus();input.setSelectionRange(text.length,text.length);
}
function suiteAction34(a){
 const [,op,...tail]=a.split(':'),id=tail.join(':'),dialog=byId('account34');
 if(op==='account')return openAccount34();
 if(op==='close')return dialog.close();
 if(op==='role'){
  if(!preview34||!Object.hasOwn(roles34,id))return;
  dialog.close();if(id===role34())return;
  previewRole34=id;apps48.reset();knowledge45.init();save34('role',id);nav34=readNav34();lastTeam33='';appFilter34=0;appQuery34='';
  initMenu();go(page==='requests'?'requests':'work');notice('Đang xem vai trò '+roles34[id]+' trên dữ liệu mô phỏng của Minh.');return;
 }
 if(op==='fold'){
  const heading=byId('menu').querySelector('[data-do="suite:fold:'+id+'"]');
  if(!heading)return;
  const close=heading.getAttribute('aria-expanded')==='true';
  heading.setAttribute('aria-expanded',String(!close));
  nav34.closed=nav34.closed.filter(k=>k!==id);if(close)nav34.closed.push(id);keepNav34();return;
 }
 if(op==='visibility'){
  if(page!=='profile'||!navOptions34().some(([k])=>k===id))return;
  const group=nav34.pins.includes(id)?'pins':id==='projects'?'project38':groups34.find(g=>g[2].includes(id))?.[0];
  if(!group)return;
  if(nav34.hidden.includes(id)){
   nav34.hidden=nav34.hidden.filter(k=>k!==id);
   nav34.closed=nav34.closed.filter(k=>k!==group);
  }else nav34.hidden.push(id);
  keepNav34();updateNav34();render();
  byId('settings34')?.querySelector('[data-do="suite:visibility:'+id+'"]')?.focus({preventScroll:true});
  return;
 }
 if(['pin','up','down','reset'].includes(op)){
  if(op==='reset')nav34={pins:[...defaultPins34[role34()]],hidden:[],closed:[],agents:false};
  else{
   if(!navOptions34().some(row=>row[0]===id))return;
   const index=nav34.pins.indexOf(id);
   if(op==='pin'){
    if(index===-1||!menu.some(([k])=>k===id))nav34.hidden=nav34.hidden.filter(k=>k!==id);
    if(index===-1)nav34.pins.push(id);else nav34.pins.splice(index,1);
   }else if(index>=0){
    const to=index+(op==='up'?-1:1);
    if(to>=0&&to<nav34.pins.length)nav34.pins.splice(to,0,...nav34.pins.splice(index,1));
   }
  }
  nav34.closed=nav34.closed.filter(k=>k!=='pins');keepNav34();updateNav34();
  if(page==='apps'&&preview34)apps48.refresh();else if(page==='apps')byId('appCards34').innerHTML=appRows34();else if(page==='profile')render();
  if(op==='pin')notice((nav34.pins.includes(id)?'Đã ghim ':'Đã bỏ ghim ')+navItem34(id)[1]);
  return;
 }
 if(op==='app')return services34.open(id);
 if(op==='serviceList')return services34.open('');
 if(op==='filter'){appQuery34='';appFilter34=Number(id);return render()}
 if(op==='flow'||op==='reuse'){
  const r=runs.find(x=>x.id===id);
  if(!r||r.state!=='finished'||r.plan.blocked||r.plan.unavailable||needsInfo33(r.plan))return;
  if(op==='flow')return flow34.fromChat(r.request33?.raw||r.query,r.refs);
  return library34.fromChat(r.request33?.raw||r.query,'prompt',r.refs);
 }
 if(op==='useFlow')return flow34.open(id);
 if(op==='help')return toggleHelp34();
 if(op==='suggest')return fillHelp34(id);
 if(op==='send')return sendHelp34();
}
function reuse34(r){
 if(!r||r.state!=='finished'||r.plan.blocked||r.plan.unavailable||needsInfo33(r.plan)||!r.plan.link||r.plan.document33)return '';
 return '<div class="reuse34">'+button('suite:flow:'+r.id,'Lưu thành quy trình','Workflow')+button('suite:reuse:'+r.id,'Lưu mẫu riêng','Bookmark')+'</div>';
}
