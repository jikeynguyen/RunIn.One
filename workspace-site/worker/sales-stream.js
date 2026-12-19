// The overview has one navigation column. Preserve both preferences for the workspace.
// Mobile drawers never write back to the desktop layout.
const layout29={folded:false,conversations:true};
const layoutKey29='runin:DEMO:minh.kd:layout';
let smallScreen29,drawer29='',streamTerm29='',streamPins29=false;
names.set('agent-list','Agent của tôi');
function initLayout29(){
 smallScreen29=window.matchMedia('(max-width: 1000px)');
 try{
  const saved=JSON.parse(localStorage.getItem(layoutKey29)||'{}');
  layout29.folded=saved.folded===true;
  layout29.conversations=saved.conversations!==false;
 }catch{} // Storage can be unavailable in private browsing.
 smallScreen29.addEventListener('change',()=>{drawer29='';syncLayout29()});
 syncLayout29();
}
function syncLayout29(){
 const small=smallScreen29.matches;
 const menuOpen=small?drawer29==='menu':flow34.editing()?!flow34.folded():!layout29.folded;
 const hasChat=page==='ask'||page.startsWith('chat/')||!!teamTask33();
 const showList=hasChat&&(small?drawer29==='chats':layout29.conversations);
 const shell=document.body;
 shell.classList.toggle('fold',!small&&!menuOpen);
 shell.classList.toggle('reveal',small&&menuOpen);
 shell.classList.toggle('s29panel',!small&&showList);
 byId('stream29').hidden=!showList;
 byId('s29open').hidden=showList||!hasChat;
 byId('shade').hidden=!drawer29;
 byId('page').inert=!!drawer29;
 const toggle=document.querySelector('#side .r9collapse');
 toggle.title=menuOpen?(small?'Đóng menu':'Thu gọn menu'):'Mở rộng menu';
 toggle.setAttribute('aria-label',toggle.title);
 for(const el of document.querySelectorAll('[data-do="nav"],[data-do="toggleStream29"]')){
  const nav=el.dataset.do==='nav';
  el.setAttribute('aria-controls',nav?'side':'stream29');
  el.setAttribute('aria-expanded',String(nav?menuOpen:showList));
 }
}
function closeNav(restoreFocus=false){
 if(!drawer29)return;
 const opener=drawer29==='menu'?document.querySelector('.navTrigger'):byId('s29open');
 drawer29='';syncLayout29();
 if(restoreFocus)opener.focus({preventScroll:true});
}
function togglePane29(which){
 if(smallScreen29.matches){
  if(drawer29===which)return closeNav(true);
  drawer29=which;syncLayout29();
  document.querySelector(which==='menu'?'#side .r9collapse':'#stream29 [data-do="toggleStream29"]').focus({preventScroll:true});
  return;
 }
 if(which==='menu'&&flow34.editing())return flow34.toggleMenu();
 if(which==='menu')layout29.folded=!layout29.folded;
 else layout29.conversations=!layout29.conversations;
 try{localStorage.setItem(layoutKey29,JSON.stringify(layout29))}catch{}
 syncLayout29();
 if(which==='chats')byId(layout29.conversations?'s29find':'s29open').focus({preventScroll:true});
}
const railAgent29=()=>page.startsWith('chat/')?agent(page.slice(5)):null;
const matchesStream29=(a,term)=>compact([a.tag,a.name,a.desc,...a.skills].join(' ')).includes(term);
function syncPinFilter29(){
 const pin=byId('stream29').querySelector('[data-do="pinFilter29"]');
 pin.setAttribute('aria-pressed',String(streamPins29));
 pin.title=streamPins29?'Hiện tất cả Agent':'Chỉ hiện Agent đã ghim';
}
function revealAgent29(a){
 // A selection from search or the directory can fall outside the current filter.
 if(streamTerm29&&!matchesStream29(a,compact(streamTerm29)))byId('s29find').value=streamTerm29='';
 if(streamPins29&&!isPinned(a)){streamPins29=false;syncPinFilter29()}
}
function streamState29(a){
 const history=runs.filter(r=>r.refs.includes(a.id));
 const live=history.find(inFlight),r=live||history[0],t=task29(r?.task),rec=owned29(t);
 let cls='',title=hints[a.base||a.id]||a.name;
 if(r){
  if(live?.plan.team){
   const job=live.plan.team.find(j=>j.id===a.id);
   cls=job?.state==='done'?'ok':job?.state==='running'?'live':'todo';
   title=(job?jobStatus33(job,live):'Đang xử lý')+' · '+(t?.title||r.plan.title);
  }else if(live){cls=live.state==='paused'?'todo':'live';title=(cls==='live'?'Đang làm · ':'Tạm dừng · ')+(t?.title||r.plan.title)}
  else if(rec&&rec.state!=='approved'){cls=rec.state==='rejected'?'':'todo';title=statusText28(rec)+' · '+(links38.of(t)?.name||t.customer||t.title)}
  else if(r.state==='cancelled'){title='Đã dừng · '+r.plan.title}
  else if(['blocked','paused','waiting'].includes(status(r)[0])){cls='todo';title=status(r)[1]+' · '+r.plan.title}
  else{
   cls='ok';
   const step=r.plan.steps.find(step=>step.id===(a.base||a.id));
   const summary=r.refs.length>1&&step?step.label:r.plan.title;
   title=(rec?.state==='approved'?'Đã duyệt':'Đã xử lý')+' · '+summary;
  }
 }
 const count=new Set(history.map(x=>x.task||x.id)).size;
 return {title,cls,count,r};
}
function listHTML29(){
 const chosen=railAgent29(),term=compact(streamTerm29);
 const matches=a=>matchesStream29(a,term);
 const pinned=pins.map(agent).filter(a=>a&&matches(a));
 const others=streamPins29?[]:agents26.filter(a=>!isPinned(a)&&matches(a));
 const rows=items=>items.map(a=>{
  const s=streamState29(a);
  return act('chat/'+a.id,'<span class="s29avatar">'+face29(a)+(s.cls?'<span class="s29dot '+s.cls+'">'+(s.cls==='ok'?icon('Check'):s.cls==='todo'?'!':'')+'</span>':'')+'</span><span class="s29name"><b><span>'+esc(a.name)+'</span>'+(s.count>1?'<em>'+s.count+'</em>':'')+'</b><small class="'+s.cls+'">'+esc(s.title)+'</small></span>','s29entry'+(a===chosen?' s29on':''),a.name+' · '+s.title+(s.count>1?' · '+s.count+' công việc':''));
 }).join('');
 const seen=new Set(),recent=[];
 for(const r of runs){
  const t=task29(r.task),key=t?.id||r.id;
  if(seen.has(key)||streamPins29&&!r.refs.some(id=>pins.includes(id))||term&&!compact([r.query,r.plan.title,t?.title,links38.of(t)?.name].join(' ')).includes(term))continue;
  seen.add(key);
  const a=agent(r.refs[0])||general,desc=t?state29(t).next:status(r)[1]+' · '+a.name;
  recent.push(act(t&&r.thread33?'nhom/'+t.id:t?workRoute29(t):'run/'+r.id,(r.thread33?stack33(participants33(t).slice(0,2)):face29(a))+'<span class="s29name"><b><span>'+esc(t?.title||r.plan.title)+'</span></b><small>'+esc(desc)+'</small></span>','s29entry s29task'+((t&&(t===active29()||t===teamTask33())||r===current())?' s29on':''),(t?.title||r.plan.title)+' · '+desc));
  if(recent.length>=5)break;
 }
 const heading=(label,cmd,text)=>'<div class="s29label"><span>'+label+'</span>'+(cmd?act(cmd,text,'s29manage'):'')+'</div>';
 const first=pinned.length||streamPins29?'Đã ghim':'Agent';
 const empty=streamPins29&&!pins.length?'Chưa ghim Agent nào.':'Không tìm thấy Agent phù hợp.';
 return heading(first,'agent-list','Quản lý')+rows(pinned)+
  (pinned.length&&others.length?heading('Agent khác'):'')+rows(others)+
  (!pinned.length&&!others.length?'<p class="s29none">'+empty+'</p>':'')+
  (recent.length?heading('Gần đây','activity','Tất cả')+recent.join(''):'');
}
let lastList29='';
function paintList29(resetScroll=false){
 const el=byId('s29list');if(!el)return;
 const html=listHTML29();
 if(html!==lastList29){
  const top=el.scrollTop,focus=el.contains(document.activeElement)?document.activeElement.dataset.do:null;
  el.innerHTML=html;lastList29=html;
  el.querySelector('.s29entry.s29on')?.setAttribute('aria-current','page');
  if(focus)Array.from(el.querySelectorAll('button')).find(b=>b.dataset.do===focus)?.focus({preventScroll:true});
  el.scrollTop=top;
 }
 if(resetScroll)el.scrollTop=0;
}
function streamStart29(){return welcome33()}
function conversation29(a){
 const last=streamState29(a).r,t=task29(last?.task),rec=owned29(t);
 const bar='<div class="s29bar">'+face29(a)+'<div><h1>'+esc(a.name)+'</h1><small>@'+esc(a.tag)+' · '+esc(a.scope)+'</small></div>'+pinAction(a)+button('agent/'+a.id,'Cấu hình','SlidersHorizontal','aSoft')+'</div>';
 let middle='<div class="s29lead">'+esc(a.desc)+'</div>'+examples(a);
 if(last){
  const text=last.state==='finished'?(rec?statusText28(rec)+' · '+rec.id+' · '+rec.approver:last.plan.lines[0]):status(last)[1];
  middle='<div class="s29date">'+esc(format28(last.created))+'</div><div class="s29mine">Minh</div><div class="salesQuestion">'+esc(last.query)+'</div><div class="s29from">'+face29(a)+'<b>'+esc(a.name)+'</b>'+stamp(last)+'</div><p class="s29reply">'+esc(text)+'</p>'+
  (t?'<p class="s29reply">'+esc(state29(t).next)+'</p>':'')+(last.thread33||rec&&['draft','returned'].includes(rec.state)?'':buttons([button(t?workRoute29(t):'run/'+last.id,t?'Tiếp tục trong công việc':'Mở cuộc trò chuyện','MessageSquareText','secondary')]))+
  reuse34(last)+'<details class="s29suggest"><summary>Gợi ý việc mới</summary>'+examples(a)+'</details>';
 }
 const action=last?.thread33&&t?'<div class="s29action"><div><b>'+esc(t.title)+'</b><small>'+participants33(t).length+' Agent · '+esc(status(last)[1])+'</small></div>'+button('nhom/'+t.id,'Mở cuộc trò chuyện','MessagesSquare','primary')+'</div>':rec&&['draft','returned'].includes(rec.state)?'<div class="s29action"><div><b>'+esc(rec.id)+' · '+esc(rec.x.name)+'</b><small>'+esc(rec.approver)+' · '+num(rec.qty*rec.x.price)+' đ trước VAT</small></div>'+button(workRoute29(t),'Xem và quyết định','FileText','primary')+'</div>':'';
 return '<section class="s29room">'+bar+'<div class="s29thread">'+middle+'</div><div class="s29dock">'+action+composer('Giao việc hoặc gõ @ để thêm Agent…')+'</div></section>';
}
function handleStream29(a,k,id){
 if(k==='toggleStream29'){togglePane29('chats');return true}
 if(k==='pinFilter29'){
  streamPins29=!streamPins29;
  syncPinFilter29();paintList29(true);return true;
 }
 return false;
}
