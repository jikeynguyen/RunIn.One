function jobRow33(r,j){
 const who=agent(j.id),state=r.state==='cancelled'&&j.state!=='done'?'cancelled':j.state;
 const result=state==='done'?'<p>'+esc(j.result)+'</p><small>'+icon('Database')+esc(j.source)+'</small>':'';
 const prereqs=j.depends.map(name33).join(', ');
 const tag=prereqs?'<p class="needs33">'+(state==='waiting'?'Chờ ':'Sau ')+esc(prereqs)+'</p>':'';
 const action=(op,label,symbol)=>button('team:'+op+':'+r.id+':'+j.id,label,symbol,'mini33');
 const pause=state==='running'||state==='waiting'?action('pause','Tạm dừng','Pause'):state==='paused'?action('resume','Tiếp tục','Play'):'';
 const redo=['done','cancelled'].includes(state)?action('redo','Làm lại','RotateCcw'):'';
 const options=agents26.filter(a=>!r.refs.includes(a.id));
 const assign=state!=='blocked'&&options.length?'<div class="assign33"><select id="to33-'+esc(j.id)+'" aria-label="Thay Agent '+esc(name33(j.id))+'"><option value="">Chọn Agent khác</option>'+
  options.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select>'+action('change','Giao lại','ArrowLeftRight')+'</div>':'';
 const label=state==='waiting'&&prereqs?'Chờ '+prereqs:j.brief;
 return '<details class="job33 '+state+'" data-job="'+esc(j.id)+'"><summary>'+face29(who)+
  '<span class="name33"><b>'+esc(name33(j.id))+'</b><span>'+esc(label)+'</span></span>'+
  '<span class="state33"><i></i>'+esc(j.kept?'Giữ kết quả':jobStatus33(j,r))+'</span>'+icon('ChevronDown')+
  '</summary><div class="extra33">'+(state==='waiting'?'<p>'+esc(j.brief)+'</p>':tag)+result+
  '<div class="buttons33">'+pause+redo+assign+button('agent/'+j.id,'Quyền và kỹ năng','ShieldCheck','mini33')+'</div></div></details>';
}
function progressCard33(r){
 const team=r.plan.team,active=inFlight(r);
 const control=r.state==='paused'?button('resume:'+r.id,'Tiếp tục','Play','mini33'):button('pause:'+r.id,'Tạm dừng','Pause','mini33');
 const head=active?'<strong>'+r.index+'/'+team.length+' hoàn tất</strong>'+control+button('cancel:'+r.id,'Hủy','CircleStop','mini33'):
  '<strong>'+esc(r.state==='cancelled'?'Đã hủy':team.some(j=>j.blocked)?status(r)[1]:team.length+' Agent đã hoàn tất')+'</strong>';
 const end=r.state==='cancelled'?'':outcome(r);
 const next=r.state==='finished'&&r.plan.trade?.intent==='quote'&&r.plan.trade?.x&&r.plan.trade.qty&&!needsInfo33(r.plan)&&!r.plan.blocked&&teamTask33()?
  act('team:example:2',face29(agent('docs'))+'Nhờ @TaiLieu soạn bản Word'+icon('ArrowUpRight'),'word33'):'';
 return '<div class="progress33"><div class="status33">'+head+'</div>'+team.map(j=>jobRow33(r,j)).join('')+'</div>'+end+next;
}
function previous33(r){
 const jobs=r.plan.team?.filter(j=>j.state==='done').map(j=>'<p><b>'+esc(name33(j.id))+'</b> · '+esc(j.result)+'</p>').join('');
 const download=r.state==='finished'&&r.plan.document33&&!r.plan.blocked?
  button('team:word:'+r.id,'Tải bản nháp Word','Download','mini33')+outputs44.wordButton(r,'mini33'):'';
 const content=jobs||(r.state==='finished'?r.plan.lines.map(line=>'<p>'+esc(line)+'</p>').join(''):'');
 return '<details class="previous33"><summary>'+stack33(r.refs.slice(0,3))+'<span>'+esc(r.request33?.raw||r.query)+'</span><small>'+esc(clock(r.created))+'</small>'+icon('ChevronDown')+'</summary>'+
  '<div><p>'+esc(r.request33?.raw||r.query)+'</p>'+content+download+(r.state==='cancelled'?'<p>Đã dừng</p>':'')+'</div></details>';
}
function threadView33(t){
 const history=runs.filter(r=>r.task===t.id&&r.thread33);
 const r=history[0],raw=r.request33?.raw||r.query;
 const members=participants33(t),names=members.map(name33).join(', ');
 const hint=needsInfo33(r.plan)?r.plan.trade.awaitQuantity?'Nhập số lượng…':'Nhập mã hàng hoặc chọn một dòng ở trên…':'Hỏi tiếp hoặc gõ @ để gọi thêm Agent…';
 return '<section class="thread33"><div class="heading33">'+
  '<div class="title33"><h1>'+esc(t.title)+'</h1><span id="participants33" title="'+esc(names)+'">'+stack33(members)+'<span>'+members.length+' Agent</span></span></div>'+
  button(workRoute29(t),'Mở công việc','SquareCheckBig','mini33')+'</div>'+
  '<div id="feed33">'+history.slice(1).reverse().map(previous33).join('')+
  '<div class="turn33"><div class="time33">Minh · '+esc(clock(r.created))+'</div><div class="salesQuestion">'+esc(raw)+'</div>'+
  '<div class="from33">'+icon('Bot')+'<b>RunIn AI</b><small>Mô phỏng</small></div>'+
  '<div id="now33" aria-live="polite">'+trace(r)+'</div></div></div>'+
  '<div class="dock33">'+(members.length>1?act('team:again',stack33(members.slice(0,3))+'Gọi lại nhóm','again33','Chọn lại các Agent đã tham gia'):'')+
  composer(hint)+'</div></section>';
}
function refreshThread33(r){
 const el=byId('now33'),t=teamTask33();
 if(!el||!t||latest29(t)!==r)return;
 const feed=byId('feed33'),bottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<52;
 const open=[...el.querySelectorAll('details[open]')].map(d=>d.dataset.job);
 const selects=Array.from(el.querySelectorAll('select'),s=>[s.id,s.value]);
 const focus=el.contains(document.activeElement)?document.activeElement:null;
 const cmd=focus?.dataset.do,job=focus?.closest('.job33')?.dataset.job;
 el.innerHTML=trace(r);
 for(const d of el.querySelectorAll('details.job33'))d.open=open.includes(d.dataset.job);
 for(const [id,value] of selects)if(byId(id))byId(id).value=value;
 if(focus){
  const target=(cmd&&Array.from(el.querySelectorAll('button')).find(b=>b.dataset.do===cmd))||byId(focus.id)||Array.from(el.querySelectorAll('.job33')).find(d=>d.dataset.job===job)?.querySelector('summary');
  target?.focus({preventScroll:true});
 }
 if(bottom&&!open.length)feed.scrollTop=feed.scrollHeight;
}
