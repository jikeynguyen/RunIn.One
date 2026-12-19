// A thread shares the employee's existing work id, history, source and approval.
let lastTeam33='';
const teamTask33=()=>page.startsWith('nhom/')?task29(page.slice(5)):null;
const participants33=t=>[...new Set(runs.filter(r=>t&&r.task===t.id&&r.thread33).flatMap(r=>r.refs))];
const name33=id=>agent(id)?.name||'Agent';
const needsInfo33=p=>p?.trade?.needsChoice||p?.trade?.awaitQuantity;
const doneSteps33=r=>r.plan.team?r.plan.steps.filter((s,i)=>r.plan.team[i].state==='done'):r.plan.steps.slice(0,r.index);

function submitTeam33(){
 const field=byId('wsAsk');if(!field)return;
 const raw=field.value.trim();
 if(!raw){field.focus();return}
 const parsed=parseTeam33(raw,picks33(field));
 if(parsed.unknown.length){
  notice('Chưa xác định được '+parsed.unknown.map(s=>'@'+s).join(', ')+'. Chọn đúng Agent trước khi gửi.');
  const tag=teamTags33(field.value).find(x=>!x.id);
  field.focus();if(tag)field.setSelectionRange(tag.end,tag.end);showPicker('',true);return;
 }
 if(!parsed.query){notice('Nhập nội dung cần giao cho Agent.');field.focus();return}
 const ids=parsed.assignments.map(j=>j.id);
 if(!ids.every(canAssign31))return;
 const previous=latest29(teamTask33()||active29()||listen36.context())||current();
 if(mode29!=='edit'&&intercept34(raw,ids,previous))return;
 const assignments=!ids.length&&needsInfo33(previous?.plan)&&previous?.request33?.assignments.length?
  previous.request33.assignments:parsed.assignments;
 send(parsed.query,ids.length===1?ids[0]:'auto',{raw,assignments,fromListening:!!listen36.context()});
}
function initTeam33(r,request,source,context){
 const previous=source?.request33;
 if(!request&&previous&&needsInfo33(source.plan)&&context.selection)request={raw:r.query,assignments:previous.assignments};
 if(!request&&!source?.thread33)return;
 const assignments=request?.assignments||[];
 const plan=teamPlan33(r.query,assignments,context,r.plan);
 if(!plan.team&&!source?.thread33)return;
 r.request33=request||{raw:r.query,assignments:[]};
 r.thread33=true;r.plan=plan;
 r.refs=plan.ids.map(id=>id===agent(r.requested)?.base?r.requested:id);
 if(plan.team){
  for(const j of plan.team)j.state=j.blocked?'blocked':'waiting';
  syncJobs33(r);
 }
}
function jobStatus33(j,r){
 if(j.state==='blocked')return r.plan.blocked?'Thiếu quyền':r.plan.unavailable?'Chưa hỗ trợ':'Cần làm rõ';
 if(j.state==='done')return 'Hoàn tất';
 if(r.state==='cancelled')return 'Đã dừng';
 return {paused:'Tạm dừng',running:'Đang làm',waiting:'Đang chờ'}[j.state];
}
// Each tick advances every ready member. A paused job only suspends its dependents.
function syncJobs33(r){
 const team=r.plan.team;
 for(const job of team){
  if(job.state==='waiting'&&job.depends.every(id=>team.some(j=>j.id===id&&j.state==='done')))job.state='running';
 }
 r.index=team.filter(j=>j.state==='done').length;
 r.state=team.some(j=>j.state==='running')?'running':team.some(j=>j.state==='paused')?'paused':'finished';
 if(r.state==='finished'&&!r.ended)r.ended=Date.now();
}
function advanceTeam33(r){
 if(r.state!=='running')return;
 r.timer=setTimeout(()=>{
  if(r.state!=='running')return;
  const team=r.plan.team;
  for(const j of team){
   if(j.state!=='running')continue;
   j.tick=(j.tick||0)+1;
   if(j.tick>=(teamRole33(j.id)==='finance'?4:3))j.state='done';
  }
  const states=team.map(j=>j.state).join();
  const before=r.index;
  syncJobs33(r);
  if(r.state==='finished')finish29(r);
  if(before!==r.index||states!==team.map(j=>j.state).join()||r.state!=='running')updateRuns(r);
  else remember29();
  if(r.state==='running')progress(r);
  else if(r.state==='finished'&&teamTask33()?.id!==r.task&&active29()?.id!==r.task)notice('Đã có kết quả · '+r.plan.title,'run/'+r.id);
 },800);
}
function pauseTeam33(r,resume,id){
 if(!inFlight(r))return;
 const team=r.plan.team.filter(j=>!id||j.id===id);
 if(resume&&!team.filter(j=>j.state==='paused').every(j=>canAssign31(j.id)))return;
 clearTimeout(r.timer);
 for(const j of team){
  if(!resume&&['running','waiting'].includes(j.state))j.state='paused';
  else if(resume&&j.state==='paused')j.state='waiting';
 }
 syncJobs33(r);updateRuns(r);progress(r);
}
function teamRetry33(r,id,to){
 const t=task29(r.task),team=r.plan.team;
 if(!t||t.done||latest29(t)!==r)return notice('Mở lượt mới nhất của công việc để giao lại.');
 if(mode29==='edit'||mode29==='confirm')return notice('Hoàn tất chỉnh sửa hồ sơ trước khi giao lại.');
 if(!team.some(j=>j.id===id)||!agent(to)||to==='auto')return;
 if(to!==id&&team.some(j=>j.id===to))return notice('Agent này đã có phần việc trong nhóm.');
 if(to!==id&&teamRole33(to)!==teamRole33(id)&&r.plan.trade?.x){
  const allowed={sales:['docs'],docs:['sales']};
  if(!allowed[teamRole33(id)]?.includes(teamRole33(to)))return notice(name33(to)+' chưa có kỹ năng thay '+name33(id)+' cho phần việc này.');
 }
 if(r.plan.trade&&r.plan.trade.source!==source28?.id)return notice('Nguồn tồn kho đã đổi. Hãy tra lại trước khi giao việc.');
 const jobs=team.map(j=>{
  const old=r.request33.assignments.find(a=>a.id===j.id);
  return {id:j.id===id?to:j.id,text:old?.text||'',depends:j.depends.map(dep=>dep===id?to:dep)};
 });
 if(!jobs.every(j=>canAssign31(j.id)))return;
 const raw=(to===id?'Làm lại phần của '+name33(id):'Giao lại phần của '+name33(id)+' cho '+name33(to))+' · '+r.query;
 const request={raw,assignments:jobs};
 const parent=runs.find(x=>x.id===r.from);
 const context={...ctx(),task:t,previous:parent?.plan,selection:r.selection};
 const check=teamPlan33(r.query,jobs,context,plan26(r.query,'auto',context));
 if(check.team?.some(j=>j.blocked)||!check.team)return notice(check.lines[0]||'Agent chưa xử lý được phần việc này.');
 const next=newRun(r.query,'auto',parent,0,r.selection,t.id,request);
 if(!next)return;
 clearTimeout(r.timer);
 if(inFlight(r))r.state='cancelled';
 next.redo33=r.id;
 const invalid=new Set([to]);
 for(const j of next.plan.team){
  if(j.depends.some(dep=>invalid.has(dep)))invalid.add(j.id);
  if(invalid.has(j.id))continue;
  const prior=team.find(x=>x.id===j.id);
  if(prior&&prior.result===j.result){
   j.state=prior.state;j.tick=prior.tick;j.kept=prior.state==='done';
  }
 }
 syncJobs33(next);remember29();go('nhom/'+t.id);progress(next);
}
function teamAction33(action){
 const [,op,id,who]=action.split(':');
 const field=byId('wsAsk');
 if(op==='example')return example33(+id);
 if(op==='remove'){removePick33(id);hidePicker();field.focus();return}
 if(op==='close'){hidePicker();field?.focus();return}
 if(op==='pick'){field?.focus();showPicker();return}
 if(op==='again'&&field){field.dataset.ids=participants33(teamTask33()).join(',');paintComposer33();field.focus();return}
 const r=runs.find(x=>x.id===id);if(!r)return;
 if(op==='word'&&r.plan.document33&&r.state==='finished'&&!r.plan.blocked)return downloadTeamDoc33(r.plan.document33);
 if(!r.plan.team||!r.refs.includes(who))return;
 if(['resume','redo','change'].includes(op)&&outputs44.blockedTask(task29(r.task)))return notice('Hội thoại đang được tiếp quản.');
 if(op==='pause'||op==='resume')return pauseTeam33(r,op==='resume',who);
 if(op==='redo')return teamRetry33(r,who,who);
 if(op==='change'){
  const select=byId('to33-'+who);
  if(!select?.value)return notice('Chọn Agent nhận phần việc này.');
  return teamRetry33(r,who,select.value);
 }
}
