// RunIn Monitor. This tab estimates spend for the local simulation, never a provider bill.
const monitor34=(()=>{
 const tabs=[
  ['summary','Tổng quan','LayoutDashboard'],['history','Lịch sử hoạt động','History'],
  ['background','Công việc chạy nền','CalendarClock'],['tokens','Token & chi phí','ChartColumn'],
  ['budget','Ngân sách','Wallet'],['impact','Hiệu quả AI','TrendingUp']
 ];
 const ranges={day:'Hôm nay',week:'7 ngày qua',month:'Tháng này'};
 const filters={all:'Tất cả',live:'Đang xử lý',attention:'Cần chú ý',done:'Hoàn tất',rejected:'Từ chối',cancelled:'Đã dừng'};
 const models=['Mô hình nội bộ','GPT-4.1 mini','Claude Sonnet 4'];
 const personal='Nguyễn Minh',money=n=>num(Math.round(n))+' đ',rate=100;
 const pct=(n,d)=>d?Math.round(n/d*1000)/10:0;
 const control=(doWhat,label,sym='',cl='')=>button('monitor34:'+doWhat,label,sym,'mnBtn '+cl);
 const empty=text=>'<p class="mnEmpty">'+esc(text)+'</p>';
 const rows=(vals,current,kind)=>Object.entries(vals).map(([k,name])=>
  '<button type="button" data-do="monitor34:'+kind+':'+esc(k)+'" aria-pressed="'+(k===current)+'">'+esc(name)+'</button>').join('');
 const options=(vals,current)=>Object.entries(vals).map(([k,name])=>'<option value="'+esc(k)+'"'+(k===current?' selected':'')+'>'+esc(name)+'</option>').join('');
 const dropdown=(id,label,vals,current)=>'<select id="mn'+id+'" aria-label="'+esc(label)+'">'+options(vals,current)+'</select>';
 const box=(title,content,tools='')=>'<section class="mnBox"><div class="mnBar"><h2>'+esc(title)+'</h2>'+tools+'</div>'+content+'</section>';
 let tab='summary',scope='self',range='month',by='person',filter='all',subject='user/minh',requesting=false,lastRole='';
 const scopes=()=>({self:'Cá nhân',...(['lead','ceo','admin'].includes(role34())?{team:'Phòng Kinh doanh'}:{}),...(['ceo','admin'].includes(role34())?{company:'Toàn công ty'}:{})});
 // Only aggregate examples outside the employee's own timeline. No other account is queried.
 const staff=[
  ['minh',personal,'Kinh doanh'],['huy','Trần Huy','Kinh doanh',6300000,700000],
  ['lan','Nguyễn Lan','Kinh doanh',9800000,1000000],['vy','Lê Vy','Tài chính',2400000,500000],
  ['an','Ngô An','Kỹ thuật',3150000,600000]
 ];
 const accessible=()=>staff.filter(([id,,dept])=>scope==='company'||id==='minh'||scope==='team'&&dept==='Kinh doanh');
 const price=n=>n*rate/1000;
 const config=()=>load34('monitor',{})||{};
 function limits(id){
  const monthly=({'group/team':2200000,'group/company':3300000})[id]||staff.find(row=>id==='user/'+row[0])?.[4]||500000;
  return {day:Math.ceil(monthly/10),month:monthly,models:[models[0]],auto:true,warn:[70,90],...config().caps?.[id]};
 }
 function canManage(){
  return scope!=='self'&&Object.hasOwn(scopes(),scope);
 }
 function period(key){
  const today=day28().slice(0,10);
  const base=Date.parse((key==='month'?today.slice(0,7)+'-01':today)+'T00:00:00+07:00');
  return key==='week'?base-6*86400000:base;
 }
 function list(key){
  const start=period(key),finish=Date.now();
  const jobs=runs.map(r=>{
   const [tone,original]=status(r);
   let label=original,type=tone==='done'?'done':tone==='running'?'live':tone==='cancelled'?'cancelled':'attention';
   // A closed approval can still be rejected, or awaiting delivery.
   const quote=tone==='done'&&linked28(r.plan);
   if(quote?.state==='rejected')type='rejected';
   if(quote?.state==='approved'){
    if(delivery45(quote))label='Đã gửi thử';
    else {type='attention';label='Đã duyệt · Chờ gửi'}
   }
   const parts=new Map();
   for(const s of doneSteps33(r)){
    const id=s.id===agent(r.requested)?.base?r.requested:s.id;
    const count=stepTokens45(r,s);
    if(count)parts.set(id,(parts.get(id)||0)+count);
   }
   return {id:r.id,job:r,name:r.plan.title,label,type,created:r.created,tokens:used(r),parts,
    meta:directRead45(r)?'Tra cứu trực tiếp':r.refs.map(id=>agent(id)?.name||'Agent').join(', ')};
  });
  const flows=flow34.history().map(r=>{
   const type=({'Hoàn tất':'done','Đã dừng':'cancelled','Đang chạy':'live'})[r.status]||'attention';
   const parts=new Map();
   for(const [id,tokens] of r.parts||[])parts.set(id,(parts.get(id)||0)+tokens);
   return {id:r.id,parts,flow:r.flowId,name:r.name,label:r.status,type,created:r.created,tokens:Number(r.tokens)||0,
    meta:'Quy trình · '+r.steps+' bước'};
  });
  return [...jobs,...flows].filter(x=>x.created>=start&&x.created<=finish).sort((a,b)=>b.created-a.created);
 }
 function tokensFor(x,id){
  if(id.startsWith('agent/'))return x.parts?.get(id.slice(6))||0;
  if(id.startsWith('flow/'))return 'flow/'+x.flow===id?x.tokens:0;
  return x.tokens;
 }
 function tokens(items,id='user/minh'){
  return items.reduce((n,x)=>n+tokensFor(x,id),0);
 }
 function groupSample(id,unit){
  const people=staff.filter(row=>row[3]&&(id==='group/company'||row[2]==='Kinh doanh'));
  return people.reduce((n,row)=>n+row[3],0)*(unit==='day'?0.05:unit==='week'?0.35:1);
 }
 function amount(id,key){
  if(id.startsWith('group/'))return tokens(list(key))+groupSample(id,key);
  const sample=staff.find(row=>id==='user/'+row[0])?.[3];
  if(sample)return sample*(key==='day'?0.05:1);
  return tokens(list(key),id);
 }
 function bar(value,tone=''){
  return '<div class="mnMeter '+tone+'"><i style="width:'+Math.min(100,Math.max(0,value))+'%"></i></div>';
 }
 function meter(id,key,caption){
  const cap=limits(id),spent=price(amount(id,key)),n=pct(spent,cap[key]);
  const tier=spent>=cap[key]?'stop':cap.warn.some(point=>100*spent>=point*cap[key])?'warn':'';
  return '<div class="mnLevel"><div><span>'+esc(caption)+'</span><b class="'+tier+'">'+num(n)+'%</b></div>'+
   bar(n,tier)+'<div><small>'+money(spent)+' / '+money(cap[key])+'</small><small>'+(tier==='stop'?'Đã hết hạn mức':tier?'Sắp hết hạn mức':'Còn '+money(cap[key]-spent))+'</small></div></div>';
 }
 function budgetCheck(ids=[]){
  const keys=['user/minh','group/team','group/company',...[...new Set([ids].flat())].filter(id=>id&&id!=='auto').map(id=>id.startsWith('flow/')?id:'agent/'+id)];
  const cfg=config(),periods={};
  for(const key of keys){
   if(key.startsWith('group/')&&!cfg.caps?.[key])continue;
   const cap=limits(key);
   for(const unit of ['day','month']){
    const group=key.startsWith('group/'),visible=!group||Object.hasOwn(targets(),key);
    const spent=price(tokens(periods[unit]||=list(unit),key)+(group?groupSample(key,unit):0));
    if(spent>=cap[unit]){
     subject=visible?key:'user/minh';tab='budget';
     if(!visible){notice('Hạn mức chung đã hết. Vui lòng liên hệ người quản lý.');return false}
     notice('Đã hết ngân sách '+(unit==='day'?'ngày':'tháng')+' của '+(targets()[key]||'tác vụ')+'.','monitor34:budget');
     return false;
    }
    const level=cap.warn.filter(v=>100*spent>=v*cap[unit]).at(-1);
    if(level&&visible){
     const stamp=period(unit)+'/'+level,warnings=load34('monitor-warnings',{})||{},id=key+'/'+unit;
     if(warnings[id]!==stamp){
      save34('monitor-warnings',{...warnings,[id]:stamp});
      notice('Đã sử dụng '+num(pct(spent,cap[unit]))+'% ngân sách '+(unit==='day'?'ngày':'tháng')+' của '+(targets()[key]||'tác vụ')+'.','monitor34:budget');
     }
    }
   }
  }
  return true;
 }
 function targets(){
  return Object.fromEntries([...(scope==='self'?[]:[['group/team','Phòng Kinh doanh · Minh họa']]),
   ...(scope==='company'?[['group/company','Toàn công ty · Minh họa']]:[]),...accessible().map(([id,n])=>['user/'+id,n]),
   ...agents26.map(a=>['agent/'+a.id,'Agent · '+a.name]),
   ...flow34.list().map(f=>['flow/'+f.id,'Quy trình · '+f.name])]);
 }
 function ledger(items){
  if(!items.length)return empty('Chưa có lượt chạy phù hợp trong thời gian này.');
  return '<div class="mnList">'+items.map(x=>{
   const name=act(x.job?'run/'+x.id:'monitor34:flow:'+x.flow,
    (x.job?face29(agent(x.job.refs[0])):'<span class="mnTile">'+icon('Workflow')+'</span>')+
    '<span class="mnName"><b>'+esc(x.name)+'</b><small>'+esc(x.meta)+' · '+esc(format28(x.created))+'</small></span>',
    'mnOpen','Mở '+x.name);
   const change=x.job&&inFlight(x.job)?button((x.job.state==='paused'?'resume:':'pause:')+x.id,x.job.state==='paused'?'Tiếp tục':'Tạm dừng',x.job.state==='paused'?'Play':'Pause','mnBtn'):'';
   return '<div class="mnEntry">'+name+'<div class="mnTail"><small>'+num(x.tokens)+' token</small><span class="mnLabel '+x.type+'">'+esc(x.label)+'</span>'+change+'</div></div>';
  }).join('')+'</div>';
 }
 function figures(items){
  const n=tokens(items),done=items.filter(x=>x.type==='done').length,waiting=items.filter(x=>x.type==='attention').length;
  return '<div class="mnFigures">'+[
   ['all','Lượt chạy',items.length,'Agent và quy trình'],
   ['done','Lượt hoàn tất',done,items.length?num(pct(done,items.length))+'% tổng số lượt':'Chưa có dữ liệu'],
   ['attention','Cần chú ý',waiting,'Chờ duyệt, làm rõ hoặc lỗi'],
   ['tokens','Token',n,money(price(n))+' ước tính']
  ].map(([id,label,val,hint])=>act('monitor34:metric:'+id,'<span>'+label+'</span><strong>'+num(val)+'</strong><small>'+hint+'</small>','mnStat '+id)).join('')+'</div>';
 }
 function ranking(items){
  const totals=new Map();
  for(const x of items){
   if(x.flow)totals.set('flow/'+x.flow,(totals.get('flow/'+x.flow)||0)+x.tokens);
   else for(const [id,n] of x.parts)totals.set('agent/'+id,(totals.get('agent/'+id)||0)+n);
  }
  const names=targets(),total=tokens(items);
  return [...totals].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>
   act('monitor34:limit:'+id,'<span>'+esc((names[id]||id).replace(/^(Agent|Quy trình) · /,''))+'</span>'+bar(pct(n,total))+'<b>'+num(n)+'</b>','mnRank','Xem ngân sách · '+(names[id]||id))
  ).join('')||empty('Chưa có bước nào sử dụng token.');
 }
 function lookupSummary45(items){
  const queries=security45.lookups(period(range));
  const inventory=items.filter(x=>x.job&&x.job.state==='finished'&&directRead45(x.job)).length;
  return '<div class="mnLookup45"><b>'+icon('Database')+' '+num(queries+inventory)+' lượt tra cứu trực tiếp · 0 token suy luận</b>'+
   '<small>'+num(inventory)+' lượt tra tồn qua chat · '+num(queries)+' lượt tra cứu khác trong kỳ · Mô phỏng</small></div>';
 }
 function summary(items){
  return figures(items)+lookupSummary45(items)+'<div class="mnSplit">'+box('Token theo Agent và quy trình',ranking(items),control('tab:tokens','Chi tiết','ChevronRight'))+
   box('Ngân sách của Minh',meter('user/minh','day','Hôm nay')+meter('user/minh','month','Tháng này'),control('limit:user/minh','Xem','ChevronRight'))+'</div>'+
   box('Lượt chạy gần đây',ledger(items.slice(0,5)),control('tab:history','Tất cả','ChevronRight'));
 }
 function history(items){
  const filtered=items.filter(x=>filter==='all'||x.type===filter);
  return box('Lịch sử hoạt động','<div class="mnFilters">'+rows(filters,filter,'filter')+'</div>'+ledger(filtered),
   button('activity','Việc của Agent','ArrowUpRight','mnBtn'));
 }
 function background(items){
  const pending=items.filter(x=>x.job?inFlight(x.job):!['done','cancelled'].includes(x.type));
  return box('Đang chạy hoặc tạm dừng',pending.length?ledger(pending):empty('Không có lượt nào đang chạy hoặc chờ xử lý.'),button('routines','Lịch tự động','CalendarClock','mnBtn'))+
   box('Lượt chạy quy trình',ledger(items.filter(x=>x.flow)),button('workflows','Mở quy trình','Workflow','mnBtn'));
 }

 function detail(items){
  const groups={person:'Nhân viên',agent:'Agent',flow:'Quy trình'};
  const ids=Object.keys(targets()).filter(id=>id.startsWith(({person:'user/',agent:'agent/',flow:'flow/'})[by]));
  const names=targets(),isMock=scope!=='self'&&by==='person';
  const data=ids.map(id=>{
   const person=staff.find(user=>id==='user/'+user[0]);
   const sub=person?person[2]+(person[3]?' · Minh họa':''):id.startsWith('agent/')?'Agent':'Quy trình';
   const total=person?.[3]?person[3]*({day:0.05,week:0.35,month:1})[range]:tokens(items,id);
   const cap=limits(id),ratio=pct(price(amount(id,'month')),cap.month);
   const tone=ratio>=100?'stop':ratio>=90?'warn':ratio>=70?'watch':'';
   return {id,sub,total,cap,ratio,tone};
  }).sort((a,b)=>b.total-a.total);
  const sum=data.reduce((v,x)=>v+x.total,0);
  const text=by==='agent'?'Bao gồm các bước Agent đã xử lý trong quy trình. Mỗi bước chỉ được tính một lần trong tổng token.':
    by==='flow'?'Chỉ tính những lượt chạy ghi nhận tại mục Quy trình.':'Tổng token cho các lượt chạy của nhân viên trong kỳ đã chọn.';
  const costCap=isMock?meter('group/'+scope,'month','Ngân sách '+scopes()[scope]+' · Minh họa'):'';
  return lookupSummary45(items)+box('Token & chi phí',costCap+'<div class="mnFilters">'+rows(groups,by,'by')+'</div>'+
   '<p class="mnHint">'+text+(isMock?' Ngoài Minh, số liệu nhân viên là minh họa, không lấy từ tài khoản thật.':'')+'</p>'+
   '<div class="mnTable"><table><thead><tr><th>'+groups[by]+'</th><th>Token</th><th>Chi phí ước tính</th><th>Hạn mức tháng</th><th>Đã dùng tháng này</th></tr></thead><tbody>'+
   data.map(x=>'<tr><td>'+act('monitor34:limit:'+x.id,esc(names[x.id])+icon('ChevronRight'),'mnSubject')+'<small>'+esc(x.sub)+'</small></td>'+
    '<td>'+num(x.total)+'</td><td>'+money(price(x.total))+'</td><td>'+money(x.cap.month)+'</td><td><div class="mnRatio">'+bar(x.ratio,x.tone)+'<b class="'+x.tone+'">'+num(x.ratio)+'%</b></div></td></tr>').join('')+
   '</tbody><tfoot><tr><th>Tổng trong kỳ</th><th>'+num(sum)+'</th><th>'+money(price(sum))+'</th><th colspan="2"></th></tr></tfoot></table></div>'+
   '<p class="mnHint">Chọn một dòng để mở hạn mức. Đơn giá minh họa '+num(rate)+' đ / 1.000 token.</p>');
 }
 const field=(id,label,val,max,min=1)=>'<label class="mnField">'+esc(label)+'<input id="mn'+id+'" type="number" min="'+min+'" step="1" max="'+esc(max)+'" value="'+esc(val)+'"></label>';
 const checks=(group,choices,selected)=>choices.map(k=>'<label><input type="checkbox" name="mn'+group+'" value="'+esc(k)+'"'+(selected.includes(k)?' checked':'')+'>'+esc(k)+(group==='Warn'?'%':'')+'</label>').join('');
 function budget(){
  const names=targets();
  if(!Object.hasOwn(names,subject))subject='user/minh';
  const cap=limits(subject),cfg=config(),req=cfg.request;
  const selector=dropdown('Subject','Đối tượng áp dụng',names,subject);
  const budgets=box('Mức sử dụng',meter(subject,'day','Hôm nay')+meter(subject,'month','Tháng này')+
   '<p class="mnHint">Khi hết hạn mức, hệ thống dừng tiếp nhận yêu cầu mới trong phạm vi kiểm soát. Lượt đang chạy vẫn có thể vượt dự toán.</p>',selector);
  const max=canManage()?1e9:cfg.approved?.[subject]||500000;
  const policy=box('Thiết lập hạn mức','<div class="mnPair">'+field('Day','Mỗi ngày (đ)',cap.day,1e9)+field('Month','Mỗi tháng (đ)',cap.month,1e9)+'</div>'+
   '<p class="mnHint">'+(canManage()?'Đang chỉnh hạn mức trong bản mô phỏng.':'Trần tháng được cấp '+money(max)+'. Có thể tự đặt mức thấp hơn.')+'</p>'+
   '<fieldset><legend>Cảnh báo</legend>'+checks('Warn',[70,90],cap.warn)+'<span>100% · Dừng lượt mới</span></fieldset>'+
   '<fieldset><legend>Mô hình được phép · Mô phỏng</legend>'+checks('Models',models,cap.models)+'</fieldset>'+
   '<label class="mnCheck"><input id="mnAuto" type="checkbox"'+(cap.auto?' checked':'')+'>Ưu tiên mô hình tiết kiệm cho việc đơn giản</label>'+
   '<p class="mnHint">Chính sách mô hình là bản đề xuất. Dữ liệu mật chỉ dùng hạ tầng được cấp phép. Bản này chưa kết nối nhà cung cấp.</p>'+
   '<div class="mnButtons">'+control('save','Lưu thiết lập','Check','mnStrong')+
   (!canManage()&&req?.state!=='pending'?control('request',requesting?'Hủy đề nghị':'Xin thêm ngân sách',requesting?'X':'Plus'):'')+'</div>');
  let request='';
  if(requesting&&!canManage()&&req?.state!=='pending'){
   request=box('Đề nghị bổ sung',field('Increase','Số tiền bổ sung mỗi tháng (đ)',100000,100000000)+
    '<label class="mnField">Lý do<input id="mnWhy" maxlength="200" placeholder="Ví dụ, cần tổng hợp thêm hồ sơ báo giá"></label>'+
    '<p class="mnHint">Chỉ tạo bản đề nghị trong thẻ này. Đổi sang vai trò có quyền và chọn phòng ban để xem xét.</p>'+control('submit','Tạo đề nghị','Send','mnStrong'));
  }else if(req){
   const statusText={pending:'Chờ duyệt',approved:'Đã duyệt',rejected:'Đã từ chối'};
   request=box('Đề nghị của Minh · '+statusText[req.state],'<p>'+esc(names[req.subject]||'Hạn mức cá nhân')+' · Thêm '+money(req.amount)+' mỗi tháng</p><p>'+esc(req.note)+'</p>'+
    (req.state==='pending'&&canManage()?'<div class="mnButtons">'+control('approve','Duyệt mô phỏng','Check','mnStrong')+control('reject','Từ chối','X')+'</div>':''));
  }
  return budgets+policy+request;
 }
 // AGT-06. The technical log counts attempts. This ledger counts identified
 // outcomes once, including attempts that need review but excluding bare runs.
 const outcomeLabels={all:'Tổng hồ sơ',done:'Đạt mục tiêu',attention:'Chưa hoàn tất',rejected:'Từ chối hoặc dừng'};
 const planLabels={active:'Agent đang làm',waiting:'Cần bổ sung',review:'Chờ kiểm tra',accepted:'Đã xác nhận',paused:'Tạm dừng',manual:'Đã tiếp quản',stopped:'Đã dừng'};
 let outcome='all',selectedCase='';
 function cases(){
  const results=new Map(),start=period(range),now=Date.now();
  const add=x=>{if(x.created>=start&&x.created<=now)results.set(x.key,x)};
  const attempts=new Map(),prepared=new Set();
  for(const r of runs){
   if(!r.task||r.plan.trade?.intent!=='quote')continue;
   attempts.set(r.task,(attempts.get(r.task)||0)+1);
   const p=r.plan;
   if(r.state==='finished'&&!p.blocked&&!p.unavailable&&!p.trade.needsChoice&&!p.trade.awaitQuantity){
    const record=linked28(p);
    if(record?.task===r.task)prepared.add(record.id);
   }
  }
  for(const r of records28){
   const sent=delivery45(r),created=r.log[0]?.[1],count=attempts.get(r.task)||0;
   const label=sent?'Đã gửi thử':r.state==='approved'?'Đã duyệt · Chờ gửi':statusText28(r);
   const detail=sent?sent.channel:r.state==='waiting'?r.approver:r.state==='returned'?'Cần sửa và trình lại':'';
   const assisted=r.origin44?.creator==='agent'||r.log[0]?.[0]===agentDraft44||prepared.has(r.id);
   add({key:'quote/'+r.id,title:r.id+' · '+(r.customer||r.x.name),route:route28(r),symbol:'FileText',
    label,created,group:sent?'done':r.state==='rejected'?'rejected':'attention',
    meta:[detail,count?num(count)+' lượt lập báo giá':assisted?'Agent hỗ trợ':'Nhân viên lập'].filter(Boolean).join(' · '),
    stamp:assisted&&sent?sent.at:0});
  }
  const plans=typeof goal47!=='undefined'&&typeof goal47.metrics==='function'?goal47.metrics():[];
  for(const p of plans){
   const ok=p.status==='accepted';
   add({key:'plan/'+p.id,title:p.title,route:p.route,symbol:'Workflow',created:p.created,
    label:planLabels[p.status]||'Cần kiểm tra',group:ok?'done':p.status==='stopped'?'rejected':'attention',
    meta:[num(p.doneSteps)+'/'+num(p.steps)+' bước xong',p.waiting?num(p.waiting)+' bước chờ':'',p.edited?num(p.edited)+' lần sửa':''].filter(Boolean).join(' · '),
    stamp:ok&&p.doneSteps?p.ended:0});
  }
  return [...results.values()].sort((a,b)=>b.created-a.created);
 }
 const minutes=n=>n>0?'Giảm '+num(n)+' phút công':n<0?'Tăng '+num(-n)+' phút công':'Công không đổi';
 function measured(x){
  const data=load34('impact/'+x.key,null);
  return x.stamp&&data?.stamp===x.stamp&&Number.isSafeInteger(data.before)&&Number.isSafeInteger(data.after)&&data.before>0&&data.after>=0?data:null;
 }
 function estimate(list){
  // Use a fresh measurement for each accepted version. Never reuse the old
  // global "minutes saved" setting or infer time worked from an open tab.
  const eligible=list.filter(x=>x.stamp),title='So sánh công lao động';
  if(!eligible.length)return box(title,empty('Chưa đủ dữ liệu')+
    '<p class="mnHint">Chỉ so sánh khi có báo giá được Agent hỗ trợ đã gửi thử hoặc kế hoạch đã xác nhận kết quả.</p>');
  const item=eligible.find(x=>x.key===selectedCase)||eligible[0],data=measured(item);
  const ids=Object.fromEntries(eligible.map(x=>[x.key,x.title]));
  const value=data?data.before-data.after:0;
  const result=data?'<b>'+minutes(value)+'</b>'+(data.hourly?' · Giá trị quy đổi '+money(value*data.hourly/60):''):'Chưa đủ dữ liệu';
  const measuredCases=eligible.map(measured).filter(Boolean);
  const total=measuredCases.reduce((sum,m)=>sum+m.before-m.after,0);
  const summary=measuredCases.length?'<span class="mnMeasured">'+minutes(total)+' · Đã đo '+num(measuredCases.length)+'/'+num(eligible.length)+' hồ sơ đủ điều kiện</span>':'';
  return box(title,'<label class="mnField">Hồ sơ có Agent hỗ trợ'+dropdown('Case','Hồ sơ có Agent hỗ trợ',ids,item.key)+'</label>'+
   '<div class="mnInputs">'+field('Before','Làm thủ công (phút)',data?.before??'',100000)+field('After','Có Agent (phút)',data?.after??'',100000,0)+field('Hourly','Một giờ công (đ, tùy chọn)',data?.hourly??'',1e9)+'</div>'+
   '<p class="mnHint">So với hồ sơ tương đương. Cộng cả thời gian kiểm tra, sửa và duyệt của mọi người. Tách riêng thời gian chờ.</p>'+
   '<div class="mnButtons">'+control('apply','Tính chênh lệch','Calculator','mnStrong')+
   (data?control('forget','Xóa số liệu','X'):'')+'<span class="mnEstimate" role="status">'+result+'</span></div>'+
   '<p class="mnHint">Ước tính theo số liệu nhập tay, lưu trong thẻ hiện tại. Giá trị thời gian quy đổi chưa xác nhận mức giảm chi thực tế.</p>',summary);
 }
 function impact(items){
  const list=cases(),shown=list.filter(x=>outcome==='all'||x.group===outcome);
  const stats='<div class="mnFigures mnOutcomes">'+Object.entries(outcomeLabels).map(([key,label])=>
   '<button type="button" class="mnStat '+key+'" aria-pressed="'+(key===outcome)+'" data-do="monitor34:outcome:'+key+'"><span>'+label+'</span><strong>'+
   num(key==='all'?list.length:list.filter(x=>x.group===key).length)+'</strong></button>').join('')+'</div>';
  const ledger=shown.map(x=>{
   const m=measured(x);
   return act(x.route,'<span class="mnTile">'+icon(x.symbol)+'</span><span class="mnName"><b>'+esc(x.title)+'</b><small>'+
    esc(format28(x.created)+' · '+x.meta)+'</small></span><span class="mnOutcomeTail"><span class="mnLabel '+x.group+'">'+esc(x.label)+'</span>'+
    (m?'<small>'+minutes(m.before-m.after)+'</small>':'')+'</span>'+icon('ChevronRight'),'mnCase','Mở '+x.title+' · '+x.label);
  }).join('');
  const note='Mô phỏng · Hồ sơ của Minh tạo trong kỳ. Một hồ sơ đạt mục tiêu khi báo giá đã gửi thử hoặc kế hoạch đã được xác nhận.';
  return '<div class="mnOutcomeHead"><p>'+note+'</p>'+control('refresh','Cập nhật','RefreshCw')+'</div>'+stats+
   box(outcomeLabels[outcome],'<div class="mnCaseList">'+(ledger||empty('Chưa có hồ sơ phù hợp trong kỳ.'))+'</div>')+
   estimate(list)+box('Chi phí các lượt chạy trong kỳ','<div class="mnUsage"><strong>'+money(price(tokens(items)))+'</strong><span>'+num(items.length)+' lượt · '+num(tokens(items))+' token</span></div>'+
    '<p class="mnHint">Đơn giá mẫu '+num(rate)+' đ / 1.000 token. Tính cả lượt lỗi và chạy lại có token. Kế hoạch mô phỏng dùng 0 token. Chưa gồm hạ tầng và vận hành.</p>',control('tab:tokens','Chi tiết','ChevronRight'));
 }
 function view(){
  if(lastRole!==role34()){
   if(lastRole)subject='user/minh';
   lastRole=role34();scope='self';requesting=false;
  }
  if(!Object.hasOwn(scopes(),scope))scope='self';
  const items=list(range),controls=(tab!=='impact'&&Object.keys(scopes()).length>1?dropdown('Scope','Phạm vi quản lý',scopes(),scope):'')+
   (tab==='budget'?'':dropdown('Period','Khoảng thời gian',ranges,range));
  const nav=tabs.map(([id,label,sym])=>'<button type="button" data-do="monitor34:tab:'+id+'" aria-pressed="'+(tab===id)+'">'+icon(sym)+label+'</button>').join('');
  const main=({summary,history,background,tokens:detail,budget,impact})[tab](items);
  return '<section id="monitor34"><div class="mnHead"><h1>RunIn Monitor</h1>'+controls+'</div>'+
   '<nav aria-label="Giám sát hoạt động AI">'+nav+'</nav>'+
   '<div class="mnStack">'+main+'</div>'+
   '<p class="mnHint mnFooter">'+icon('Info')+'<span>Mô phỏng trên máy · '+(scope==='self'?'Hoạt động của Nguyễn Minh':'Nhật ký riêng của Minh · Số liệu tổng hợp theo tài khoản ở Token & chi phí')+' · Không phát sinh phí.</span></p></section>';
 }
 function refresh(force=false){
  const root=byId('monitor34');
  if(!root||page!=='monitor'||(!force&&(['impact','budget'].includes(tab)||document.activeElement?.matches('#monitor34 select'))))return;
  const pos=root.querySelector('nav').scrollLeft;
  const activeCmd=root.contains(document.activeElement)?document.activeElement?.dataset.do:null;
  root.outerHTML=view();
  const nav=byId('monitor34').querySelector('nav');
  if(activeCmd){
   const data=activeCmd.replace(/^(pause|resume):/,m=>m==='pause:'?'resume:':'pause:');
   Array.from(byId('monitor34').querySelectorAll('button')).find(el=>el.dataset.do===data)?.focus({preventScroll:true});
  }
  nav.scrollLeft=pos;
  const active=nav.querySelector('button[aria-pressed=true]');
  if(active.offsetLeft-nav.scrollLeft<0||active.offsetLeft+active.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=active.offsetLeft-16;
 }
 function select(next){
  tab=tabs.some(([id])=>next===id)?next:'summary';filter='all';outcome='all';requesting=false;
  return tab==='summary'?'monitor':'monitor/'+tab;
 }
 function open(next='summary'){go(select(next))}
 function syncTab(){
  const hash=tab==='summary'?'#monitor':'#monitor/'+tab;
  if(location.hash!==hash)window.history.pushState(null,'',hash);
 }
 function integer(id){
  const el=byId('mn'+id),n=el?.valueAsNumber;
  return el?.validity.valid&&Number.isSafeInteger(n)&&n>0?n:null;
 }
 function persist(cfg,text){
  if(save34('monitor',cfg)){requesting=false;refresh(true);notice(text)}
  else notice('Không lưu được thay đổi trong thẻ này.');
 }
 function action(full){
  const [,op,key]=full.split(':');
  if(op==='budget'){byId('salesNotice').hidden=true;open('budget');return}
  if(op==='flow'){flow34.open(key);return}
  if(op==='tab'){tab=key;filter='all';outcome='all';requesting=false}
  if(op==='outcome'&&Object.hasOwn(outcomeLabels,key))outcome=key;
  if(op==='by')by=key;
  if(op==='filter')filter=key;
  if(op==='metric'){tab=key==='tokens'?'tokens':'history';filter=tab==='tokens'?'all':key}
  if(op==='limit'&&Object.hasOwn(targets(),key)){subject=key;tab='budget';requesting=false}
  if(['tab','metric','limit'].includes(op))syncTab();
  if(op==='request')requesting=!requesting;
  const cfg=config();
  if(op==='save'){
   const day=integer('Day'),month=integer('Month');
   if(!canManage()&&byId('mnMonth').validity.rangeOverflow)return notice('Mức tháng vượt trần được cấp. Hãy tạo đề nghị bổ sung ngân sách.');
   if(!day||!month||day>month)return notice('Nhập số tiền nguyên dương. Mức ngày không được vượt mức tháng.');
   const checks=group=>[...byId('monitor34').querySelectorAll('input[name="mn'+group+'"]:checked')].map(el=>el.value);
   const allowed=checks('Models');
   if(!allowed.length)return notice('Chọn ít nhất một mô hình.');
   if(!Object.hasOwn(targets(),subject))return;
   cfg.caps={...cfg.caps,[subject]:{day,month,models:allowed,warn:checks('Warn').map(Number),auto:byId('mnAuto').checked}};
   if(canManage())cfg.approved={...cfg.approved,[subject]:month};
   return persist(cfg,'Đã lưu thiết lập mô phỏng.');
  }
  if(op==='submit'){
   const amount=integer('Increase'),note=byId('mnWhy')?.value.trim();
   if(!amount||!note)return notice('Nhập số tiền bổ sung hợp lệ và lý do.');
   cfg.request={amount,note,subject,state:'pending'};
   return persist(cfg,'Đã tạo đề nghị trong bản mô phỏng.');
  }
  if(['approve','reject'].includes(op)&&canManage()&&cfg.request?.state==='pending'){
   const req=cfg.request;
   if(!Object.hasOwn(targets(),req.subject))return notice('Ngoài phạm vi duyệt.');
   if(op==='approve'){
    const cap=limits(req.subject),month=cap.month+req.amount;
    if(month>1e9)return notice('Hạn mức mới vượt phạm vi minh họa.');
    cfg.caps={...cfg.caps,[req.subject]:{...cap,month}};
    cfg.approved={...cfg.approved,[req.subject]:Math.max(cfg.approved?.[req.subject]||500000,month)};
   }
   req.state=op==='approve'?'approved':'rejected';
   return persist(cfg,'Đã ghi nhận quyết định mô phỏng.');
  }
  if((op==='apply'||op==='forget')&&tab==='impact'){
   const item=cases().find(x=>x.key===byId('mnCase')?.value&&x.stamp);
   if(!item)return notice('Cập nhật danh sách để chọn lại hồ sơ đã đạt mục tiêu.');
   let data=null;
   if(op==='apply'){
    const before=integer('Before'),after=byId('mnAfter').valueAsNumber,hourly=integer('Hourly');
    if(!before||!byId('mnAfter').validity.valid||!Number.isSafeInteger(after)||after<0)return notice('Nhập đủ số phút công trước và sau. Công thủ công cần lớn hơn 0.');
    if(!hourly&&(byId('mnHourly').value!==''||!byId('mnHourly').validity.valid))return notice('Kiểm tra giá trị giờ công hoặc để trống.');
    data={stamp:item.stamp,before,after,hourly};
   }
   if(!save34('impact/'+item.key,data))return;
   selectedCase=item.key;
  }
  refresh(true);
 }
 document.addEventListener('change',event=>{
  const el=event.target;
  if(!el.closest('#monitor34'))return;
  if(el.id==='mnPeriod'){range=el.value;outcome='all'}
  else if(el.id==='mnCase')selectedCase=el.value;
  else if(el.id==='mnScope'){
   scope=el.value;subject=scope==='self'?'user/minh':'group/'+scope;requesting=false;by='person';
   if(tab!=='budget'){tab='tokens';syncTab()}
  }else if(el.id==='mnSubject'){subject=el.value;requesting=false}
  else return;
  refresh(true);byId(el.id)?.focus({preventScroll:true});
 });
 return {view,action,refresh,budgetCheck,open,select};
})();
