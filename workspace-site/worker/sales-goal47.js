// Per-task planning for the local enterprise demo. No messages or external actions are sent.
const goal47=(()=>{
 const route='muc-tieu', isLocal=()=>preview34&&role34()==='staff';
 const samples=[
  ['Ngày hội STEM','an-phuc','Trường An Phúc muốn mượn 20 bộ robot ST-01 cho ngày hội STEM. Cần hai kỹ thuật viên, xe vận chuyển và thu hồi trong ngày. Chuẩn bị hai phương án và chi phí.','Bot'],
  ['Giao hàng nhiều đợt','binh-minh','Bình Minh cần báo giá 200 kiosk KS-200, giao đợt đầu 50 máy. Kiểm tra tồn kho và phương án giao, tách chi phí lắp đặt.','Boxes'],
  ['Rà danh mục STEM','sao-khue','Rà danh mục phòng STEM của THCS Sao Khuê. Đối chiếu máy chiếu, màn chiếu với biên bản khảo sát và chuẩn bị phương án cập nhật.','ClipboardList']
 ];
 // An explicit app choice takes precedence over keywords in the employee's brief.
 // These presets describe an internal draft, never a transaction or a live lookup.
 const apps={
  business:{
   title:'Lập phương án kinh doanh',agent:'sales',output:'So sánh hai phương án kinh doanh',
   brief:'Lập phương án kinh doanh bộ robot STEM cho trường học. So sánh hai mức sản lượng, doanh thu dự kiến và điều kiện triển khai.',
   limit:'Chỉ ước tính doanh thu từ số liệu nhập. Chưa xác minh đầu ra, chi phí và lợi nhuận.',
   steps:[
    ['market','sales','Xác định nhu cầu và kênh bán','Xác nhận nhóm khách hàng, thời gian mua và người quyết định. Chuẩn bị danh sách khách cần tiếp cận, buổi giới thiệu và mốc nhận phản hồi.'],
    ['volume','finance','Đối chiếu sản lượng và giá bán','Nhập sản lượng A, sản lượng B và đơn giá bán trước VAT, cách nhau bằng dấu chấm phẩy. Ví dụ 10; 20; 8500000. Hoặc ghi nhận định nếu chưa đủ số liệu.','10; 20; 8500000'],
    ['capacity','project','Xác minh khả năng đáp ứng','Phương án A · Thử trên quy mô nhỏ và ghi nhận phản hồi trước khi mở rộng. Phương án B · Chia đợt theo năng lực cung ứng. Cần xác nhận tồn kho, nhân lực và lịch bàn giao trước khi chọn.',null,['volume']]
   ]
  },
  contract:{
   title:'Soạn hợp đồng',agent:'docs',output:'Soạn dự thảo hợp đồng',
   brief:'Soạn hợp đồng cung cấp thiết bị STEM. Chuẩn bị các điều khoản về phạm vi, bàn giao, nghiệm thu, thanh toán và bảo hành.',
   limit:'Dự thảo nội bộ. Cần rà soát thông tin các bên và điều khoản trước khi trình ký. Chưa ký hoặc gửi.',
   steps:[
    ['terms','sales','Xác nhận đối tác và phạm vi','Ghi tên các bên, hàng hóa hoặc dịch vụ, số lượng, địa điểm và tiến độ theo thỏa thuận. Dùng chỗ trống cho thông tin chưa có.','Bên cung cấp [tên đơn vị], bên mua [tên đối tác]. Phạm vi theo phụ lục 01. Bàn giao tại [địa điểm] theo lịch hai bên xác nhận.'],
    ['payment','finance','Rà giá trị và thanh toán','Ghi giá trị, thuế, mốc thanh toán và chứng từ theo thỏa thuận đã xác minh.','Giá trị [số tiền], thuế [cần xác minh]. Thanh toán [tỷ lệ] trong [số ngày] kể từ khi nhận đủ hồ sơ nghiệm thu và chứng từ theo thỏa thuận.'],
    ['handoff','review','Rà nghiệm thu và bảo hành','Hai bên đối chiếu kết quả bàn giao với phụ lục 01 và lập biên bản. Ghi rõ nội dung cần khắc phục, người phụ trách và thời hạn. Bảo hành [thời hạn] kể từ [mốc áp dụng].',null,['terms','payment']]
   ]
  },
  tender:{
   title:'Rà hồ sơ mời thầu',agent:'review',output:'Lập bảng đối chiếu hồ sơ',
   brief:'Rà hồ sơ mời thầu thiết bị giáo dục. Lập bảng yêu cầu, tài liệu đối chiếu và các minh chứng còn thiếu cần phòng chuyên môn xác minh.',
   limit:'Chỉ rà trích đoạn được cung cấp. Chưa đọc hồ sơ gốc, chưa kết luận đáp ứng hoặc nộp hồ sơ.',
   steps:[
    ['criteria','docs','Trích yêu cầu và vị trí gốc','Dán tiêu chí kèm tên tài liệu, phiên bản, mục hoặc trang. Ghi cả phụ lục sửa đổi nếu có.','HSMT mẫu v1, mục 3, trang 12 · Thiết bị có tài liệu hướng dẫn bằng tiếng Việt.'],
    ['evidence','sales','Tập hợp tài liệu đối chiếu','Ghi minh chứng và vị trí đối chiếu, hoặc ghi rõ tài liệu còn thiếu.','Danh mục mẫu chỉ có tài liệu hướng dẫn tiếng Anh. Chưa có bản tiếng Việt để đối chiếu.'],
    ['gap','review','Đánh dấu nội dung cần xác minh','Chưa đủ căn cứ kết luận. Kiểm tra hiệu lực của bản sửa đổi, đối chiếu từng yêu cầu với trang minh chứng và chuyển phần còn thiếu cho đầu mối chuyên môn trước khi trình duyệt.',null,['criteria','evidence']]
   ]
  },
  rollout:{
   title:'Lập kế hoạch triển khai',agent:'project',output:'Tổng hợp kế hoạch triển khai',
   brief:'Lập kế hoạch triển khai phòng STEM, từ khảo sát và chuẩn bị thiết bị đến lắp đặt, hướng dẫn sử dụng và bàn giao.',
   limit:'Lịch đề xuất theo mốc tương đối. Chưa điều động nhân sự, chưa giữ thiết bị và chưa chốt lịch với khách hàng.',
   steps:[
    ['sites','project','Xác nhận địa điểm và thời hạn','Ghi địa điểm, mốc bắt đầu, thời hạn hoàn thành, người tiếp nhận và các ràng buộc về lịch.','Một điểm triển khai, dự kiến 5 ngày làm việc kể từ khi đủ điều kiện. Đầu mối tại điểm triển khai cần xác nhận lịch.'],
    ['readiness','stock','Kiểm tra điều kiện đầu vào','Trước khi triển khai · Đối chiếu danh mục, số lượng và tình trạng thiết bị với phạm vi đã duyệt. Xác nhận điều kiện tại điểm tiếp nhận và tách phần chưa sẵn sàng.'],
    ['delivery','docs','Chuẩn bị biên bản bàn giao','Khi triển khai · Ghi nhận kết quả kiểm tra, hướng dẫn sử dụng và nội dung tồn đọng. Bàn giao · Lập danh sách đầu việc, người tiếp nhận, hạn khắc phục và biên bản xác nhận.',null,['sites','readiness']]
   ]
  }
 };
 const appFor=kind=>Object.hasOwn(apps,kind)?apps[kind]:null;
 const labels={active:'Đang thực hiện',paused:'Đã tạm dừng',manual:'Minh tiếp quản',stopped:'Đã dừng',review:'Chờ kiểm tra',waiting:'Cần bổ sung',accepted:'Đã xác nhận'};
 const phase={idle:'Chờ bắt đầu',run:'Đang làm',hold:'Cần bổ sung',done:'Đã xong',later:'Chờ bước trước'};
 const tones={active:'blue',review:'amber',paused:'gray',stopped:'gray',accepted:'green',manual:'violet',waiting:'amber',run:'blue',done:'green',hold:'amber'};
 const actions={stock:'Kiểm tra thiết bị',stem:'Bố trí kỹ thuật',project:'Lập kế hoạch vận chuyển',finance:'Dự toán chi phí',sales:'Tổng hợp báo giá',docs:'Soạn tài liệu',review:'Rà soát hồ sơ',personal:'Tổng hợp phương án'};
 const current=()=>active29()?.goal47?active29():null;
 const usable=t=>!!(t?.goal47&&preview34);
 const cmd=(k,label,sym='',style='')=>button('goal47:'+k,label,sym,'g47btn '+style);
 const ico=(k,label,sym)=>act('goal47:'+k,icon(sym),'g47btn g47icon',label);
 const pill=(s,title)=>'<span class="g47pill '+(tones[s]||'gray')+'">'+esc(title)+'</span>';
 const sourceText='Danh mục mẫu · Hà Nội · '+sample28.asOf;
 const stamp=()=>day28().slice(0,16);
 const log=(g,msg)=>g.events.unshift({at:stamp(),msg});
 const selected=g=>g.steps.find(s=>s.id===g.pick)||g.steps[0];
 const newStep=(id,who,label,depends=[])=>({id,agent:who,label,depends,state:'idle',result:'',source:'',note:''});
 const complete=g=>g.steps.filter(s=>s.state==='done').length;
 const totals=g=>g.steps.filter(s=>s.state==='hold');
 const blocked=(g,s)=>s.depends.map(id=>g.steps.find(x=>x.id===id)).filter(x=>x&&x.state!=='done');
 const txtAmount=n=>num(n)+' đ';
 const key='pendingGoal47';
 const accepted=g=>g.status==='accepted';
 const canChange=g=>!['stopped','accepted'].includes(g.status);
 const restricted=text=>/\b(mat khau|otp|api key|bo qua phe duyet|tu duyet|gia von|bang luong)\b/.test(clean28(text));
 let dialog='',draft=null,timer=0;
 function infer(text){
  const q=clean28(text);
  if(/(muon|ngay hoi|trai nghiem|su kien|cho thue)/.test(q)&&/robot|st 01|stem/.test(q))return 'event';
  if(/kiosk|ks 200|ki ot/.test(q)&&/giao|dot|bao gia/.test(q))return 'quote';
  if(/sao khue/.test(q)&&/may chieu|man chieu|danh muc/.test(q))return 'school';
  return 'other';
 }
 function projectFor(text){
  const q=clean28(text);
  return ['an-phuc','hoa-an','sao-khue','binh-minh','an-hoa'].find(id=>q.includes(id.replaceAll('-',' ')))||'';
 }
 function quantity(text,kind){
  const q=clean28(text);
  const m=kind==='event'?q.match(/\b(\d+)\s*(?:bo|robot)\b/):q.match(/\b(\d+)\s*(?:may\s+)?(?:kiosk|ki ot|ks 200)\b/);
  return m&&+m[1]>0&&+m[1]<=100000?+m[1]:0;
 }
 function firstBatch(text){
  const m=clean28(text).match(/(?:dot (?:dau|1)|giao truoc|dot dau tien)\s*(?:tien |la )?(\d+)\b/);
  return m&&+m[1]<=100000?+m[1]:0;
 }
 function quantityEdit(before,after,kind){
  if(kind!=='event'&&kind!=='quote')return false;
  const mask=text=>text.replace(kind==='event'?/\b\d+(?=\s*(?:bộ|robot))/i:/\b\d+(?=\s*(?:máy\s+)?(?:kiosk|ki ốt|ks-200))/i,'#');
  return quantity(before,kind)!==quantity(after,kind)&&mask(before)===mask(after);
 }
 function dueFrom(text){
  const m=simplify(text).match(/(?:truoc|han|cham nhat|luc)\s*(?:khi |la )?([01]?\d|2[0-3])(?:h|:| gio)\s*([0-5]\d)?/);
  if(!m)return '';
  const day=stamp().slice(0,10);
  const date=/ngay mai/.test(simplify(text))?new Date(Date.parse(day)+86400000).toISOString().slice(0,10):day;
  return date+'T'+m[1].padStart(2,'0')+':'+(m[2]||'00');
 }
 function layout(kind,text){
  const list=[];
  const add=(id,a,l=actions[a],d=[])=>list.push(newStep(id,a,l,d));
  const app=appFor(kind);
  if(app){
   for(const [id,who,label,,,deps] of app.steps)add(id,who,label,deps?.slice());
   add('wrap',app.agent,app.output,list.map(s=>s.id));
   return list;
  }
  if(kind==='event'){
   add('stock','stock');add('tech','stem');add('travel','project');add('budget','finance',actions.finance,['stock','travel']);
  }else if(kind==='quote'){
   add('stock','stock','Kiểm tra hai đợt giao');add('price','finance','Tách giá và phí lắp đặt');add('supply','project','Xác minh lịch bổ sung',['stock']);
  }else if(kind==='school'){
   add('survey','stem','Đối chiếu khảo sát');add('files','docs','Kiểm tra danh mục');add('check','review','Xác minh tình trạng',['survey']);
  }else{
   add('brief','docs','Phân tích yêu cầu');
   if(/chi phi|ngan sach|kinh phi|du toan/.test(clean28(text)))add('verify','finance','Xác minh các khoản chi');
   add('owner','project','Xác định đầu mối');
  }
  add('wrap',kind==='quote'?'sales':'personal',kind==='quote'?actions.sales:actions.personal,list.map(s=>s.id));
  return list;
 }
 function field(id,label,value,tag='input',extra=''){
  const contents=tag==='textarea'?'<textarea rows="'+(id==='g47final'?12:3)+'" id="'+id+'" '+extra+'>'+esc(value)+'</textarea>':'<input id="'+id+'" value="'+esc(value)+'" '+extra+'>';
  return '<label class="g47field"><span>'+label+'</span>'+contents+'</label>';
 }
 function opts(items,sel){return items.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(l)+'</option>').join('')}
 function prompt(data='',project=''){
  const text=typeof data==='string'?data:'';
  draft={text,project:project||projectFor(text),due:dueFrom(text)};
  go(route);
 }
 function openApp(kind,text=''){
  const app=appFor(kind);
  if(!isLocal()||!app||typeof text!=='string')return false;
  const brief=text.trim()||app.brief;
  if(restricted(brief)||brief.length>1800)return false;
  // The user chooses a linked project. A mention in a contract may refer to another party.
  draft={app:kind,text:brief,project:'',due:dueFrom(brief)};
  go(route);
  return true;
 }
 function fromChat(text){
  if(!isLocal()||active29()||teamTask33()||listen36.context())return false;
  const q=clean28(text);
  if(/\b(luu thanh quy trinh|quy trinh|workflow|dinh ky|hang ngay|moi ngay|hang tuan|moi khi|mat khau|bo qua phe duyet|tu duyet)\b/.test(q))return false;
  if(infer(text)!=='event'&&!(infer(text)==='quote'&&firstBatch(text))&&!/^(giao muc tieu|lap ke hoach phoi hop|phoi hop lien phong ban)\b/.test(q))return false;
  prompt(text,work38.chat()?.id);return true;
 }
 function entry(){
  const last=tasks.filter(usable).sort((a,b)=>b.created-a.created)[0];
  return '<div class="g47quick">'+(last?act(workRoute29(last),icon('GitFork')+'<span>'+esc(last.title)+'</span>'+icon('ArrowUpRight'),'g47recent'):'')+
   button(route,'Giao mục tiêu','Target','g47start')+'</div>';
 }
 function createPage(){
  const saved=draft||load34(key,{})||{};
  const text=saved.text||'';
  const app=appFor(saved.app);
  if(app)draft=saved;
  const recent=tasks.filter(usable).sort((a,b)=>b.created-a.created).slice(0,4);
  return '<section id="goal47" class="g47create">'+
   '<div class="g47top"><div><h1>'+(app?app.title:'Giao mục tiêu')+'</h1><p>'+(app?app.limit:'Agent cá nhân lập kế hoạch và phối hợp các phòng ban cho một công việc.')+'</p></div>'+cmd('back','Việc của tôi','ArrowLeft')+'</div>'+
   '<div class="g47card g47input"><div class="g47who">'+face29(agent(app?.agent||'personal'))+'<div><b>'+esc(app?agent(app.agent).name:'Agent cá nhân')+'</b><small>RunIn Demo · Mô phỏng trong thẻ này</small></div></div>'+
   field('g47text','Mục tiêu và kết quả cần nhận',text,'textarea','maxlength="1800" placeholder="Ví dụ, lên phương án cho trường mượn thiết bị, kiểm tra kho và dự toán chi phí…"')+
   (app?cmd('generic','Mở Giao mục tiêu chung','ArrowUpRight','plain'):'<div class="g47examples">'+samples.map(([title,,,sym],i)=>cmd('example:'+i,title,sym,'chip')).join('')+'</div>')+
   '<div class="g47fields"><label class="g47field"><span>Dự án</span><select id="g47project">'+opts([['','Chưa gắn dự án'],...links38.all().map(p=>[p.id,p.name])],saved.project||'')+'</select></label>'+
   field('g47due','Hạn nhận kết quả · một lần',saved.due||'','input','type="datetime-local"')+'</div>'+
   '<div class="g47bottom"><small>'+icon('ShieldCheck')+'Chỉ lập kế hoạch. Chưa gửi yêu cầu hay đặt chỗ.</small>'+cmd('build','Lập kế hoạch','ArrowRight','primary')+'</div></div>'+
   '<div id="g47outline"></div>'+(recent.length?'<div class="g47recents"><h2>Mục tiêu gần đây</h2>'+recent.map(t=>row(workRoute29(t),'Target',t.title,taskDue35(t,true),labels[t.goal47.status])).join('')+'</div>':'')+'</section>';
 }
 function capture(){
  if(!byId('g47text'))return;
  draft={app:draft?.app,text:byId('g47text').value,project:byId('g47project').value,due:byId('g47due').value};
  if(!draft.app)save34(key,restricted(draft.text)?null:draft);
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='g47answer'||e.target.id==='g47final'){
   const g=current()?.goal47;
   if(g&&canChange(g)&&isLocal()){
    selected(g).draftText=e.target.value;
    remember29();
   }
   return;
  }
  if(page!==route||!['g47text','g47project','g47due'].includes(e.target.id))return;
  if(e.target.id==='g47text'){
   const value=e.target.value,prev=draft||load34(key,{})||{};
   const project=byId('g47project'),due=byId('g47due');
   if(!prev.app&&(!project.value||project.value===projectFor(prev.text||'')))project.value=projectFor(value);
   if(!due.value||due.value===dueFrom(prev.text||''))due.value=dueFrom(value);
  }
  capture();byId('g47outline').replaceChildren();
 });
 function build(){
  capture();
  const brief=draft.text.trim();
  if(brief.length<6){byId('g47text').focus();return notice('Nhập mục tiêu và kết quả cần nhận.')}
  if(restricted(brief))return notice('Bỏ thông tin nhạy cảm và giữ các bước phê duyệt trước khi lập kế hoạch.');
  const kind=draft.app||infer(brief),p=links38.get(draft.project);
  const title=appFor(kind)?.title||({event:'Ngày hội STEM',quote:'Phương án giao kiosk',school:'Rà danh mục phòng STEM'})[kind]||(brief.length>65?brief.slice(0,62)+'…':brief);
  const steps=layout(kind,brief);
  const out=byId('g47outline');
  out.innerHTML='<div class="g47card g47preview">'+field('g47title','Tên công việc',title+(p&&!simplify(title).includes(simplify(p.name))?' · '+p.name:''),'input','maxlength="120"')+
   '<div class="g47line"><h2>Kế hoạch đề xuất</h2>'+pill('active',steps.length+' bước')+'</div>'+
   '<div class="g47tiles">'+steps.map(s=>'<div>'+face29(agent(s.agent))+'<div><b>'+esc(s.label)+'</b><small>'+esc(agent(s.agent).name)+'</small></div></div>').join('')+'</div>'+
   '<p>'+(kind==='other'?'Kế hoạch mở. Hãy bổ sung đầu mối và thông tin thực tế để Agent tổng hợp.':'Các bước độc lập chạy song song trên dữ liệu mẫu. Có thể sửa, bổ sung hoặc tiếp quản trong lúc chạy.')+'</p>'+
   '<div class="g47bottom"><small>'+icon('Clock3')+esc(draft.due?'Hạn '+draft.due.slice(11)+' · '+draft.due.slice(0,10).split('-').reverse().join('/'):'Chưa đặt hạn')+'</small>'+cmd('start','Bắt đầu phối hợp','Play','primary')+'</div></div>';
  out.scrollIntoView({block:'nearest'});
 }
 function start(){
  if(!byId('g47title')||!draft)return;
  const title=byId('g47title').value.trim(),brief=draft.text.trim(),p=links38.get(draft.project);
  if(!title)return notice('Đặt tên công việc trước khi giao.');
  const kind=draft.app||infer(brief),g={kind,status:'active',steps:layout(kind,brief),events:[],pick:'',edits:0};
  const t=makeTask29({title,brief,projectId:p?.id||'',project:p?.name||'Kinh doanh',docs:[['Yêu cầu gốc',brief,stamp()]],due:draft.due.slice(11),dueDate:draft.due.slice(0,10),goal47:g});
  log(g,'Minh giao mục tiêu cho Agent cá nhân.');advance(t);remember29();if(!draft.app)save34(key,null);draft=null;go(workRoute29(t));schedule();
 }
 function policy(s){
  const a=agent(s.agent);
  if(!a)return 'Chưa có Agent phù hợp.';
  const c=trialConfig31(a,'live');
  if(!c.available||!c.sources.length||!c.tools.length)return 'Agent hoặc nguồn đã tắt. Kiểm tra cấu hình trong Agent Studio.';
  if(!c.tools.includes(a.skills[0])||!c.sources.includes(a.sources[0]))return 'Thiếu công cụ hoặc nguồn của Agent. Chọn xử lý thủ công hoặc kiểm tra cấu hình.';
  if(c.review.includes(a.skills[0])&&s.grant!==studioRecord31(a).versions.at(-1).n)return 'Cần xác nhận cho phép dùng “'+a.skills[0]+'” trong bước này.';
  return '';
 }
 function appResult(t,s,app,wait,done){
  const g=t.goal47;
  if(s.id!=='wrap'){
   const [,,,description,sample]=app.steps.find(x=>x[0]===s.id);
   return sample?wait(description,sample,app.title+' · Chờ dữ liệu đầu vào'):
    done(description,'Tham khảo nội bộ · '+app.title);
  }
  const steps=g.steps.filter(x=>x.id!=='wrap');
  const lines=steps.map((x,i)=>(i+1)+'. '+x.label+'\n'+x.result+'\nNguồn · '+x.source);
  if(g.kind==='business'){
   const index=steps.findIndex(x=>x.id==='volume'&&!x.extra);
   const values=steps[index]?.result.match(/^\s*(\d+)\s*;\s*(\d+)\s*;\s*(\d+)\s*$/);
   const [a,b,price]=values?values.slice(1).map(Number):[];
   if(values&&a>0&&b>0&&price>0&&Number.isSafeInteger(Math.max(a,b)*price)){
    lines[index]='2. Doanh thu dự kiến trước VAT\n'+
     'A · '+num(a)+' × '+txtAmount(price)+' = '+txtAmount(a*price)+'\n'+
     'B · '+num(b)+' × '+txtAmount(price)+' = '+txtAmount(b*price)+'\n'+
     'Chênh lệch B so với A · '+txtAmount((b-a)*price)+'\nNguồn · '+steps[index].source;
   }else lines.push('Chưa tính doanh thu. Cần hai mức sản lượng và một đơn giá bán nguyên dương theo mẫu.');
  }else if(g.kind==='contract'){
   const headings={terms:'Các bên và phạm vi cung cấp',payment:'Giá trị và thanh toán',handoff:'Nghiệm thu và bảo hành'};
   steps.forEach((x,i)=>{
    if(!x.extra)lines[i]='Điều '+(i+1)+'. '+headings[x.id]+'\n'+x.result;
   });
   lines.push('Nguồn soạn thảo · '+[...new Set(steps.map(x=>x.source))].join(' / '));
  }else if(g.kind==='tender'){
   const criterion=steps.find(x=>x.id==='criteria'&&!x.extra),evidence=steps.find(x=>x.id==='evidence'&&!x.extra);
   if(criterion&&evidence){
    lines.splice(0,2,'Yêu cầu | Minh chứng | Tình trạng\n'+criterion.result+' | '+evidence.result+' | Chờ kiểm tra\nNguồn · '+criterion.source+' / '+evidence.source);
   }
   lines.push('Bước tiếp theo · Ghi người phụ trách và hạn bổ sung cho từng minh chứng trước khi trình rà soát.');
  }else if(g.kind==='rollout'){
   if(steps[0].result===app.steps[0][4]&&!steps[0].extra)lines.push(
    'Đề xuất 5 ngày · Dữ liệu minh họa\nNgày 1 · Dự án và Kỹ thuật khảo sát, lập phiếu xác nhận điều kiện.\nNgày 2–3 · Kho đối chiếu thiết bị. Kỹ thuật lắp đặt và kiểm tra.\nNgày 4 · Chạy thử, hướng dẫn sử dụng, ghi nhận lỗi.\nNgày 5 · Đối chiếu kết quả, ghi tồn đọng và đề nghị nghiệm thu.');
   lines.push('Nếu chưa đủ điều kiện · Tách điểm chưa sẵn sàng, báo đầu mối dự án và đề xuất mốc thay thế trước khi điều phối.');
  }
  return done([app.output+' · Bản nháp nội bộ','Yêu cầu · '+t.brief,...lines,app.limit].join('\n\n'),'Tổng hợp nội bộ · '+app.title);
 }
 function result(t,s){
  const g=t.goal47, n=quantity(t.brief,g.kind),first=firstBatch(t.brief),ev=g.kind==='event';
  const product=sample28.items.find(x=>x.sku===(ev?'ST-01':'KS-200'));
  const enough=n&&product.stock>=n;
  const stock=g.steps.find(x=>x.id==='stock');
  const wait=(question,example='',source='Yêu cầu gốc')=>({question,example,source});
  const done=(result,source='Yêu cầu gốc')=>({result,source});
  if(s.extra)return wait('Ghi kết quả đã xác minh cho bước bổ sung này.','','Bước do Minh bổ sung');
  const app=appFor(g.kind);
  if(app)return appResult(t,s,app,wait,done);
  switch(s.id){
   case 'stock':
    if(!n)return wait('Chưa rõ số lượng cần kiểm tra. Ghi số lượng và kết quả đối chiếu với kho.');
    if(!ev&&first>n)return wait('Số lượng đợt đầu lớn hơn tổng số máy. Xác minh lại phạm vi và kết quả tra kho.');
    return done(product.sku+' · Tồn '+num(product.onHand)+', đã giữ '+num(product.reserved)+', khả dụng '+num(product.stock)+'. '+
     (ev?(enough?'Đủ số lượng theo sổ cho '+num(n)+' bộ. ':'Thiếu '+num(n-product.stock)+' bộ. ')+'Cần kho xác nhận tình trạng và quyền cho mượn.':
      (first?'Đợt đầu '+num(first)+' máy, còn '+num(n-first)+' máy cho các đợt sau. ':'')+
      (enough?'Đủ theo sổ.':('Thiếu '+num(n-product.stock)+' máy cho toàn bộ yêu cầu.'))+' Chưa giữ hàng.'),sourceText);
   case 'tech': return done('Lập danh sách người hướng dẫn, người phụ trách bàn giao và kiểm đếm. Xác minh lịch, nhân sự và tình trạng thiết bị trước khi chốt.','Kịch bản STEM · Gợi ý kỹ thuật');
   case 'travel': return wait('Ngày hội diễn ra khi nào và ở đâu? Cần thông tin này để lập phương án giao và thu hồi.','Thứ Sáu tại '+(t.projectId==='an-phuc'?'trường An Phúc':'điểm tổ chức')+', giao 7h30 và thu hồi 16h30.','Điều phối · Chờ thông tin');
   case 'budget': return wait('Cần chi phí dự kiến cho hai phương án. Nhập số liệu đã kiểm tra hoặc dùng ví dụ mô phỏng.','A · Xe 1.500.000 đ + nhân sự 1.200.000 đ = 2.700.000 đ. B · Xe 900.000 đ + nhân sự 1.200.000 đ = 2.100.000 đ.','Tài chính · Chưa có báo phí');
   case 'price': return n?done(num(n)+' máy × '+txtAmount(product.price)+' = '+txtAmount(n*product.price)+' trước VAT. Lắp đặt dự kiến '+txtAmount(n*2500000)+'. Chưa gồm vận chuyển.','Đơn giá mẫu và định mức lắp đặt · '+sample28.asOf):wait('Xác minh tổng số máy và chi phí dự kiến.');
   case 'supply':return enough&&stock?.source===sourceText&&first<=n?done('Số lượng trên sổ đủ cho yêu cầu. Cần xác nhận lịch giao và lắp đặt trước khi hẹn khách.',stock.source):wait('Chưa đủ căn cứ để cam kết lịch giao. Bổ sung phản hồi về hàng về và lắp đặt.','Mua hàng đang xác minh ngày hàng về. Tạm tách lịch đợt sau, chỉ trình phương án dự kiến.','Kho và Mua hàng · Chưa xác nhận');
   case 'survey':return done('Trường có máy chiếu và màn chiếu. Cần xác minh khả năng sử dụng trước khi loại khỏi danh mục.','Biên bản khảo sát THCS Sao Khuê · v1.0 · Mục 1');
   case 'files':return done('Đánh dấu riêng hai hạng mục để đối chiếu. Giữ nguyên hồ sơ 30 bộ robot ST-01. Chưa có đơn giá để tính mức giảm.','Danh mục phòng STEM · Dữ liệu mẫu');
   case 'check':return wait('Hai thiết bị có thể sử dụng được không? Ghi kết quả kiểm tra của Kỹ thuật.','Đã kiểm tra máy chiếu, còn hoạt động. Màn chiếu cần kiểm tra thêm.','Phiếu khảo sát · Chưa đủ căn cứ');
   case 'brief':return done('Phạm vi cần xử lý gồm '+t.brief.split(/[.?!\n]+/).map(x=>x.trim()).filter(Boolean).join(' • ')+'. Tách các phần cần xác minh và các bước cần phê duyệt trước khi thực hiện.');
   case 'verify':return wait('Nhập các khoản chi có căn cứ hoặc giới hạn ngân sách.','','Tài chính · Chưa có số liệu');
   case 'owner':return wait('Chưa rõ phòng chủ trì. Xác nhận đầu mối và bước tiếp theo, hoặc ghi yêu cầu xin phân công.','','Minh tạm theo dõi');
   case 'wrap':{
    const todo=g.steps.filter(x=>x.id!=='wrap');
    const shortfall=stock?.source===sourceText&&n>product.stock?n-product.stock:0;
    const oneSession=shortfall?'Chưa đủ '+num(n)+' bộ cho một ca. Cần bổ sung '+num(shortfall)+' bộ và xác minh chi phí phát sinh trước khi chốt.':
     'Bố trí '+(n?num(n):'đủ số')+' bộ cùng lúc khi kho xác nhận đủ thiết bị và đồng ý cho mượn.';
    const splitSession=n>1&&n<=product.stock*2&&stock?.source===sourceText?'Đề xuất 2 ca với '+num(Math.ceil(n/2))+' bộ mỗi ca':'Chia ca với ít thiết bị hơn';
    const intro=ev?'Phương án A · '+oneSession+'\nPhương án B · '+splitSession+', cần trường đồng ý.':
     g.kind==='quote'?'Đề xuất báo giá theo tổng số lượng và theo dõi riêng từng đợt giao. Chưa cam kết ngày giao.':
     g.kind==='school'?'Đề xuất rà lại từng thiết bị trước khi lập bản báo giá mới.':'Kế hoạch xử lý · '+t.title;
    return done([intro,...todo.map(x=>x.label+'\n'+x.result)].join('\n\n'),'Tổng hợp từ '+todo.length+' bước · Bản nháp nội bộ');
   }
   default:return wait('Bổ sung kết quả.');
  }
 }
 function advance(t){
  const g=t.goal47;
  if(!['waiting','active','review'].includes(g.status))return;
  const now=Date.now();
  for(const [i,s] of g.steps.entries()){
   if(s.state==='done'||s.state==='hold')continue;
   if(blocked(g,s).length){s.state='later';continue}
   const reason=policy(s);
   if(reason){
    s.state='hold';s.reason=reason;s.question=reason;s.source='Agent Studio';log(g,s.label+' · '+reason);continue;
   }
   if(s.state!=='run'){s.state='run';s.until=now+1500+(i%4)*700;continue}
   if(s.until>now)continue;
   const res=result(t,s);Object.assign(s,res);
   s.state=res.question?'hold':'done';
   log(g,s.label+(res.question?' · Cần bổ sung':' · Đã có kết quả'));
  }
  const previous=g.status;
  g.status=g.steps.some(s=>s.state==='run')?'active':totals(g).length?'waiting':'review';
  if(g.status==='review'&&previous!=='review'){g.pick='wrap';log(g,'Agent cá nhân đã tổng hợp bản nháp.')}
  if(g.status==='waiting'&&(!g.pick||selected(g).state!=='hold'))g.pick=totals(g)[0].id;
 }
 function schedule(){
  clearTimeout(timer);
  if(!isLocal())return;
  const todo=tasks.filter(t=>usable(t)&&t.goal47.status==='active');
  if(!todo.length)return;
  const pending=todo.flatMap(t=>t.goal47.steps.filter(s=>s.state==='run').map(s=>s.until||0));
  timer=setTimeout(()=>{
   if(!isLocal())return;
   for(const t of todo)if(t.goal47.status==='active')advance(t);
   remember29();schedule();
   if(current()&&todo.includes(current())&&!dialog&&!byId('g47answer')?.value&&!byId('g47final')?.matches(':focus'))paint();
   if(page==='work'){refreshToday31()}
   if(page==='tasks'||page==='projects')work38.refresh();
  },Math.max(120,Math.min(...pending,Date.now()+3500)-Date.now()+20));
 }
 function state(t,base){
  const g=t.goal47,wait=totals(g),k=g.status;
  const lane=k==='active'?'agent':k==='accepted'||k==='stopped'?'done':k==='waiting'&&wait.length&&wait.every(s=>s.requested)?'wait':'mine';
  const next={active:complete(g)+'/'+g.steps.length+' bước · '+g.steps.filter(s=>s.state==='run').map(s=>s.label).join(' · '),waiting:wait[0]?.question,accepted:'Đã xác nhận kết quả nội bộ',manual:'Minh đang xử lý thủ công',paused:'Tiếp tục khi sẵn sàng',review:'Kiểm tra bản nháp tổng hợp',stopped:'Đã dừng kế hoạch'}[k];
  return {...base,t,lane,next,owner:lane==='agent'?'Agent cá nhân':lane==='wait'?agent(wait[0].agent)?.name||'Phòng phụ trách':'Minh',decision:lane==='mine',verb:lane==='agent'?'Xem tiến độ':k==='review'?'Xem bản nháp':k==='waiting'?'Bổ sung':'Xem kế hoạch'};
 }
 function metrics(){
  if(!isLocal())return [];
  return tasks.filter(usable).map(t=>{
   const g=t.goal47;return {id:t.id,title:t.title,route:workRoute29(t),status:g.status,created:t.created,ended:t.completed||0,steps:g.steps.length,doneSteps:complete(g),waiting:totals(g).length,edited:g.edits};
  });
 }
 function invalidate(g,s){
  const reset=new Set([s.id]);
  for(const x of g.steps){
   if(!reset.has(x.id)&&!x.depends.some(id=>reset.has(id)))continue;
   reset.add(x.id);delete x.draftText;Object.assign(x,{result:'',source:'',state:'idle',question:'',example:'',requested:false,reason:'',grant:0});
  }
  g.final='';g.pick=s.id;
 }
 function paint(){
  const el=byId('goal47');
  if(!current()||!el)return;
  const key=document.activeElement?.dataset?.do;
  el.outerHTML=detail(current());
  if(key)Array.from(byId('goal47').querySelectorAll('[data-do]')).find(x=>x.dataset.do===key)?.focus({preventScroll:true});
 }
 const marker=s=>icon(({done:'CircleCheck',run:'Loader',hold:'CircleAlert',later:'Clock3',idle:'CircleDashed'})[s.state]||'CircleDot');
 function laneItem(s,g){
  const highlight=(g.pick||g.steps[0].id)===s.id;
  const suspended=s.state!=='done'&&({manual:'Thủ công',stopped:'Đã dừng',accepted:'Đã bỏ qua',paused:s.state==='run'?'Tạm dừng':''})[g.status];
  const phaseName=suspended||(s.requested&&s.state==='hold'?'Chờ phản hồi':phase[s.state]);
  const status=suspended?'idle':s.state;
  return act('goal47:pick:'+s.id,'<span class="g47node '+status+'">'+marker({state:status})+'</span>'+face29(agent(s.agent))+
   '<span class="g47labels"><b>'+esc(s.label)+'</b><small>'+esc(agent(s.agent)?.name)+(s.depends.length?' · Sau '+s.depends.length+' bước':'')+'</small></span>'+pill(status,phaseName)+icon('ChevronRight'),'g47step'+(highlight?' selected':''));
 }
 function detail(t){
  const g=t.goal47;
  if(!isLocal())return '<div id="goal47">Hồ sơ mẫu riêng của nhân viên. Hãy chuyển sang vai trò kinh doanh.</div>';
  const k=g.status,n=complete(g),live=canChange(g);
  const items=g.steps;
  const secondary=k==='manual'?cmd('resume','Trả lại Agent','Bot'):k==='paused'?cmd('resume','Tiếp tục','Play'):k==='active'?cmd('pause','Tạm dừng','Pause'):'';
  const main='<div class="g47top"><div><h1>'+esc(t.title)+'</h1><div class="g47meta">'+pill(k,labels[k])+icon('Clock3')+esc(taskDue35(t,true))+' · Mô phỏng</div></div>'+
   '<div class="g47actions">'+(live?secondary+(k!=='manual'?cmd('take','Tiếp quản','Hand','dark'):'')+cmd('cancel','Dừng','CircleStop','danger'):accepted(g)?cmd('workflow','Lưu thành quy trình','Workflow'):'')+'</div></div>';
  const goal='<div class="g47brief"><div>'+face29(agent('personal'))+'<div><b>Mục tiêu của Minh</b><p>'+esc(t.brief)+'</p></div></div>'+
   (live?ico('goal','Sửa mục tiêu và hạn','Pencil'):'')+'</div>';
  const steps='<section class="g47card g47plan"><div class="g47line"><h2>Phối hợp Agent</h2><small>'+n+' / '+items.length+' bước</small></div><div class="g47bar"><i style="width:'+n/items.length*100+'%"></i></div>'+
   '<div class="g47steps">'+items.map((s,i)=>(i===0?'<div class="g47caption">'+icon('GitFork')+'Thực hiện song song</div>':s.id==='wrap'?'<div class="g47caption">'+icon('GitMerge')+'Tổng hợp và kiểm tra</div>':s.depends.length&&!items[i-1].depends.length?'<div class="g47caption">'+icon('CornerDownRight')+'Khi có đủ dữ liệu</div>':'')+laneItem(s,g)).join('')+'</div>'+
   '<div class="g47bottom">'+(live?cmd('add','Thêm bước','Plus','plain'):'')+cmd('log','Lịch sử · '+g.events.length,'History','plain')+'</div></section>';
  return '<section id="goal47">'+main+goal+(dialog?editor(t):'')+
   '<div class="g47layout">'+steps+'<section id="g47right" class="g47card g47inspect">'+inspector(t)+'</section></div></section>';
 }
 function inspector(t){
  const g=t.goal47,s=selected(g),k=g.status,live=canChange(g),manual=k==='manual';
  const head='<div class="g47line"><h2>'+esc(s.label)+'</h2>'+(live&&s.id!=='wrap'?ico('edit','Sửa bước này','Pencil'):'')+'</div>'+
   '<div class="g47who">'+face29(agent(s.agent))+'<div><b>'+esc(agent(s.agent)?.name)+'</b><small>'+esc(s.source||'Mô phỏng · Minh giao mục tiêu')+'</small></div></div>';
  const dep=blocked(g,s),wrap=s.id==='wrap';
  const final=g.final||s.result;
  if(wrap&&(manual||s.state==='done')){
   const content=manual&&s.state!=='done'?g.final||g.steps.filter(x=>x.result).map(x=>x.label+'\n'+x.result).join('\n\n'):final;
   if(accepted(g))return head+'<div class="g47copy">'+esc(final)+'</div><p>Đã xác nhận nội bộ. Chưa gửi ra ngoài.</p>';
   const pending=manual?g.steps.filter(x=>x.id!=='wrap'&&x.state!=='done'):[];
   if(live)return head+(pending.length?'<div class="g47notice">Nếu xác nhận thủ công, bạn sẽ bỏ qua các bước chưa xong gồm '+esc(pending.map(x=>x.label).join(', '))+'.</div>':'')+
    field('g47final','Kết quả nội bộ · có thể chỉnh sửa',s.draftText??content,'textarea','maxlength="12000" placeholder="Nhập kết quả xử lý…"')+
    '<p>Chỉ xác nhận nội bộ. Không gửi, đặt chỗ hoặc ghi vào hệ thống nguồn.</p><div class="g47actions">'+cmd('save','Lưu nháp','Save')+cmd('accept','Xác nhận kết quả','Check','primary')+'</div>';
  }
  const next=dep.length?'<div class="g47depends">Cần kết quả từ '+dep.map(d=>cmd('pick:'+d.id,d.label,'ArrowUpRight','plain')).join('')+'</div>':'';
  const note=s.note?'<div class="g47note">'+esc(s.note)+'</div>':'';
  if(!live||s.state==='done'&&!manual)return head+note+'<div class="g47copy">'+esc(s.result||'Bước này chưa có kết quả.')+'</div>'+
   (live?'<div class="g47actions">'+cmd('again','Làm lại','RefreshCw')+cmd('correct','Sửa kết quả','PenLine')+'</div>':'')+
   (accepted(g)?cmd('pick:wrap','Xem kết quả đã xác nhận','FileCheck2'):'');
  if(k==='paused')return head+'<p>Đã tạm dừng. Tiếp tục để Agent xử lý các bước còn lại.</p>'+next;
  if(dep.length&&!manual)return head+next;
  if(s.state==='hold'||manual){
   const grant=s.reason?.startsWith('Cần xác nhận');
   const question=manual?'Minh đang tiếp quản. Ghi kết quả thủ công hoặc chọn Tổng hợp để hoàn thiện hồ sơ.':s.question;
   return head+note+'<div class="g47notice">'+icon('CircleAlert')+'<span>'+esc(question)+'</span></div>'+
    (!manual&&s.reason?'<div class="g47actions">'+(grant?cmd('grant','Cho phép lần này','Check','primary'):'')+button('agent/'+s.agent,'Agent Studio','Settings2','g47btn')+cmd('again','Kiểm tra lại','RefreshCw')+'</div>':
     '<div class="g47actions">'+(!manual&&!s.requested&&s.agent!=='personal'?cmd('request','Nhờ '+agent(s.agent).name+' xác minh','UsersRound'):'')+
     (s.requested?pill('active','Đang chờ phản hồi mẫu'):'')+'</div>'+
     field('g47answer',manual?'Kết quả của Minh':s.requested?'Phản hồi nội bộ mô phỏng':'Thông tin bổ sung',s.draftText??(manual?s.result:''),'textarea','maxlength="1100" placeholder="Nhập nội dung đã xác minh…"')+
     '<div class="g47actions">'+(s.example&&!manual?cmd('exampleReply','Dùng dữ liệu mẫu','FlaskConical','plain'):'')+cmd('answer',manual?'Lưu kết quả bước':'Cập nhật và tiếp tục','Check','primary')+'</div>'+
     (manual?cmd('pick:wrap','Hoàn thiện thủ công','FileCheck2','plain'):''));
  }
  return head+note+'<div class="g47working">'+icon('Loader')+'Đang xử lý trong bản mô phỏng…</div>'+next;
 }
 function editor(t){
  const g=t.goal47,s=selected(g),close=ico('close','Đóng','X');
  const heads={log:'Lịch sử kế hoạch',edit:'Sửa bước',add:'Thêm bước',cancel:'Dừng kế hoạch?',goal:'Sửa mục tiêu',correct:'Sửa kết quả bước'};
  let html='';
  if(dialog==='log')html=g.events.map(e=>'<div class="g47event"><small>'+esc(e.at.replace('T',' · '))+'</small><span>'+esc(e.msg)+'</span></div>').join('');
  else if(dialog==='cancel')html='<p>Dừng các bước còn lại và lưu lịch sử xử lý. Các kết quả đã có vẫn được giữ.</p>'+cmd('stop','Xác nhận dừng','CircleStop','danger');
  else if(dialog==='goal')html=field('g47newtitle','Tên công việc',t.title,'input','maxlength="120"')+
   field('g47brief','Mục tiêu',t.brief,'textarea','maxlength="1800"')+field('g47date','Hạn một lần',t.due?(t.dueDate||stamp().slice(0,10))+'T'+t.due:'','input','type="datetime-local"')+
   '<p>Khi chỉ đổi số lượng, Agent tính lại các bước liên quan. Thay đổi khác trong yêu cầu sẽ lập lại kế hoạch. Kết quả cũ được giữ trong lịch sử.</p>'+cmd('apply','Lưu thay đổi','Check','primary');
  else if(dialog==='correct')html=field('g47correction','Kết quả đã kiểm tra',s.result,'textarea','maxlength="1100"')+'<p>Các bước phụ thuộc sẽ được cập nhật lại.</p>'+cmd('apply','Lưu kết quả','Check','primary');
  else {
   const add=dialog==='add',list=g.steps.slice(0,add?-1:g.steps.indexOf(s));
   const selectedIds=add?[]:s.depends;
   html=field('g47label','Tên bước',add?'':s.label,'input','maxlength="90" placeholder="Ví dụ, xác minh quy định cho mượn thiết bị"')+
   '<label class="g47field"><span>Agent phụ trách</span><select id="g47agent">'+opts(agents26.filter(a=>!a.base).map(a=>[a.id,a.name]),add?'docs':s.agent)+'</select></label>'+
   (list.length?'<fieldset><legend>Cần kết quả từ bước nào? Bỏ trống để chạy song song.</legend>'+list.map(d=>'<label><input type="checkbox" name="g47dep" value="'+esc(d.id)+'" '+(selectedIds.includes(d.id)?'checked':'')+'>'+esc(d.label)+'</label>').join('')+'</fieldset>':'')+
   field('g47note','Yêu cầu bổ sung',add?'':s.note,'textarea','maxlength="400" placeholder="Điều cần đối chiếu, dữ liệu hoặc lưu ý…"')+
   '<p>Với bước tùy chỉnh, bản mô phỏng sẽ chờ bạn nhập kết quả xác minh.</p><div class="g47actions">'+cmd('apply',add?'Thêm vào kế hoạch':'Cập nhật bước','Check','primary')+(!add&&s.extra?cmd('remove','Gỡ bước','Trash2','danger'):'')+'</div>';
  }
  return '<section class="g47card g47editor"><div class="g47line"><h2>'+heads[dialog]+'</h2>'+close+'</div>'+html+'</section>';
 }
 function refresh(t){
  remember29();schedule();paint();
 }
 function edit(t,g,s,op){
  const val=id=>byId(id)?.value.trim()||'';
  if(dialog==='goal'){
   const brief=val('g47brief'),title=val('g47newtitle');
   if(brief.length<6||!title)return notice('Bổ sung tên và mục tiêu.');
   if(restricted(brief))return notice('Bỏ thông tin nhạy cảm và giữ các bước phê duyệt.');
   if(brief!==t.brief){
    const changes=g.steps.map(x=>x.label+(x.result?' · '+x.result:'')).join('\n');
    log(g,'Mục tiêu trước khi sửa · '+t.brief+'\n'+changes+(g.final?'\n'+g.final:''));
    if(quantityEdit(t.brief,brief,g.kind)&&g.steps.some(x=>x.id==='stock')){
     for(const step of g.steps)if(['stock','price'].includes(step.id))invalidate(g,step);
    }else{
     if(!appFor(g.kind))g.kind=infer(brief);
     g.steps=layout(g.kind,brief);g.pick='';g.final='';
    }
    t.brief=brief;
   }
   t.title=title;register29(t);t.dueDate=val('g47date').slice(0,10);t.due=val('g47date').slice(11);
   log(g,'Minh cập nhật mục tiêu và hạn.');
  }else if(dialog==='correct'||op==='answer'){
   const answer=val(op==='answer'?'g47answer':'g47correction');
   if(!answer)return notice('Nhập kết quả hoặc thông tin bổ sung trước khi tiếp tục.');
   const from=s.example===answer?'Dữ liệu minh họa':s.requested&&g.status!=='manual'?'Phản hồi nội bộ mô phỏng':'Minh cập nhật';
   invalidate(g,s);s.state='done';s.source=from+' · '+stamp().slice(11);s.result=answer;
   if(s.id==='travel'&&!s.extra&&op==='answer'&&g.status!=='manual')s.result='Giao và kiểm đếm hai chiều · '+answer+' Xác nhận đầu mối bàn giao trước khi điều xe.';
   log(g,from+' · '+s.label+' · '+answer);
  }else if(op==='remove'&&dialog==='edit'&&s.extra){
   invalidate(g,s);g.steps=g.steps.filter(d=>d.id!==s.id);for(const d of g.steps)d.depends=d.depends.filter(id=>id!==s.id);
   g.pick='';log(g,'Minh gỡ bước '+s.label);
  }else if(dialog==='add'||dialog==='edit'){
   const label=val('g47label'),who=val('g47agent');
   if(!label||!agent(who))return notice('Nhập tên bước và chọn Agent.');
   const add=dialog==='add',step=add?newStep('extra-'+unique28(),who,label):s;
   if(add){g.steps.splice(-1,0,step);g.steps.at(-1).depends.push(step.id)}
   invalidate(g,step);
   step.depends=Array.from(document.querySelectorAll('input[name="g47dep"]:checked')).map(el=>el.value);
   step.extra=true;step.agent=who;step.label=label;step.note=val('g47note');
   log(g,'Minh '+(add?'thêm':'cập nhật')+' bước · '+label);
  }else return;
  g.edits++;dialog='';
  if(!['manual','paused'].includes(g.status))g.status='active';
  advance(t);refresh(t);
 }
 function action(code){
  if(!isLocal())return;
  const [,op,arg]=code.split(':');
  if(op==='new')return prompt(byId('wsAsk')?.value?.trim()||'',work38.chat()?.id);
  if(op==='back')return go('tasks');
  if(page===route){
   if(op==='generic'){draft=null;go(route);return}
   if(op==='example'&&samples[arg]){
    draft=null;
    const [,project,text]=samples[arg];
    byId('g47text').value=text;byId('g47project').value=project;byId('g47due').value='';
    return build();
   }
   if(op==='build')return build();
   if(op==='start')return start();
   return;
  }
  const t=current();if(!t)return;
  const g=t.goal47,s=selected(g),old=g.status;
  if(op==='pick'){
   if(!g.steps.some(d=>d.id===arg))return;
   g.pick=arg;dialog='';remember29();paint();
   byId('g47right')?.scrollIntoView({block:'nearest'});return;
  }
  if(op==='log'||op==='close'||canChange(g)&&['goal','edit','add','correct','cancel'].includes(op)){
   dialog=op==='close'||dialog===op?'':op;paint();
   byId('goal47')?.querySelector('.g47editor')?.scrollIntoView({block:'nearest'});return;
  }
  if(op==='workflow'&&accepted(g))return flow34.fromGoal({title:t.title,brief:t.brief,steps:g.steps});
  if(!canChange(g))return;
  if(op==='apply'||op==='answer'||op==='remove')return edit(t,g,s,op);
  if(op==='exampleReply'&&s.example&&byId('g47answer')){byId('g47answer').value=s.draftText=s.example;remember29();byId('g47answer').focus();return}
  if(op==='request'&&s.state==='hold'&&!s.reason){
   s.requested=true;log(g,'Minh yêu cầu '+agent(s.agent).name+' xác minh · Mô phỏng');
  }else if(op==='grant'&&s.reason?.startsWith('Cần xác nhận')){
   invalidate(g,s);s.grant=studioRecord31(agent(s.agent)).versions.at(-1).n;g.status='active';log(g,'Cho phép dùng công cụ một lần · '+s.label);
  }else if(op==='again'){
   invalidate(g,s);if(old!=='paused')g.status='active';log(g,'Yêu cầu làm lại · '+s.label);
  }else if(op==='pause'&&old==='active'){
   g.status='paused';log(g,'Minh tạm dừng các bước đang chạy.');
  }else if(op==='take'){
   g.status='manual';log(g,'Minh tiếp quản. Tự động xử lý đã dừng.');
  }else if(op==='resume'&&['manual','paused'].includes(old)){
   for(const step of g.steps)if(step.state==='run')step.until=Date.now()+1500;
   g.status='active';log(g,'Minh cho phép Agent tiếp tục.');
  }else if(op==='stop'&&dialog==='cancel'){
   g.status='stopped';t.done=true;t.completed=Date.now();log(g,'Minh dừng kế hoạch.');
  }else if((op==='save'||op==='accept')&&s.id==='wrap'&&['manual','review'].includes(old)&&byId('g47final')){
   const text=byId('g47final').value.trim();
   if(!text)return notice('Nhập kết quả trước khi xác nhận.');
   if((g.final||s.result)!==text)g.edits++;
   g.final=text;delete s.draftText;
   if(op==='accept'){
    if(old==='manual'){
     s.state='done';s.result=text;s.source='Minh tổng hợp thủ công · '+stamp().slice(11);
     for(const step of g.steps)if(step.state!=='done'){
      log(g,'Minh kết thúc thủ công, bỏ qua bước · '+step.label);step.state='skipped';
     }
    }
    g.status='accepted';t.done=true;t.completed=Date.now();log(g,'Minh xác nhận kết quả nội bộ. Chưa gửi ra ngoài.');
   }else log(g,'Minh lưu bản nháp nội bộ.');
  }else return;
  dialog='';advance(t);refresh(t);
  if(op==='accept')notice('Đã xác nhận nội bộ và lưu vào Việc của tôi.');
 }
 function mount(){
  dialog='';schedule();
  if(page!==route&&draft?.app)draft=null;
  if(page===route&&draft){capture();if(draft.text.trim())build()}
 }
 return {entry,route,createPage,usable,detail,metrics,action,state,mount,fromChat,isLocal,openApp};
})();
