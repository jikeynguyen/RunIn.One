// Existing snapshots have just the most recent completion or reopen time.
function completions41(t){
 const rows=Array.isArray(t.events41)?t.events41.filter(e=>Number.isFinite(e?.at)&&typeof e.done==='boolean'):[];
 if(Number.isFinite(t.completed)&&rows.at(-1)?.at!==t.completed)rows.push({at:t.completed,done:!!t.done});
 return rows;
}
function markCompletion41(t){
 const rows=completions41(t);
 t.done=!t.done;
 t.completed=Date.now();
 rows.push({at:t.completed,done:t.done});
 t.events41=rows;
}

// One expandable entry per Agent turn. The state of an old turn must not
// change when a later turn edits the same quotation.
function historyRun41(r){
 const p=r.plan;
 const names=[...new Set(r.refs.map(name33))];
 const who=names.length===1?'Agent '+names[0]:names.length+' Agent';
 const state=r.state!=='finished'?status(r)[1]:p.blocked?'Giới hạn quyền':p.unavailable?'Chưa hỗ trợ':
  needsInfo33(p)?'Cần làm rõ':'Đã xử lý';
 const prompt=r.request33?.raw||r.query;
 const lines=r.state==='finished'?p.lines.map(line=>'<p>'+esc(line)+'</p>').join(''):'';
 const steps=doneSteps33(r).map(step=>'<li><b>'+esc(name33(step.id))+'</b> · '+esc(step.label)+
  (step.source?'<small>'+esc(step.source)+'</small>':'')+'</li>').join('');
 return '<details class="tl41run" data-run41="'+esc(r.id)+'"><summary><span><b>'+esc(who)+'</b> · '+esc(state)+
  '<small>'+esc(p.title||prompt)+'</small></span>'+icon('ChevronDown')+'</summary>'+
  '<div class="tl41more"><b>Yêu cầu của Minh</b><p>'+esc(prompt)+'</p>'+
  (lines?'<b>Kết quả lúc xử lý</b>'+lines:'')+(steps?'<b>Các bước đã thực hiện</b><ul>'+steps+'</ul>':'')+
  '</div></details>';
}

function timeline41(t){
 const events=[];
 function add(at,html,kind=''){
  if(Number.isFinite(at)&&at>0&&at<8640000000000000)events.push({at,html,kind});
 }
 for(const row of completions41(t).reverse()){
  add(row.at,'<b>Minh</b> · '+(row.done?'Đánh dấu hoàn thành':'Mở lại công việc'),row.done?'done':'');
 }
 const rec=owned29(t);
 if(rec)for(const [text,at] of [...rec.log].reverse()){
  const [actor,...action]=text.split(' · ');
  const entry=action.length?'<b>'+esc(actor)+'</b> · '+esc(action.join(' · ')):esc(text);
  add(at,entry+'<small>'+esc(rec.id)+'</small>','record');
 }
 for(const r of runs)if(r.task===t.id)add(r.ended||r.created,historyRun41(r),'agent');
 add(t.created,'<b>Tiếp nhận công việc</b>'+(t.brief?'<small>'+esc(t.brief)+'</small>':''));
 if(!events.length)return '<p class="tl41empty">Chưa có hoạt động nào.</p>';
 const zone={timeZone:'Asia/Ho_Chi_Minh'};
 const dates=new Intl.DateTimeFormat('vi-VN',{...zone,day:'2-digit',month:'2-digit',year:'numeric'});
 const times=new Intl.DateTimeFormat('vi-VN',{...zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const today=dates.format(Date.now());
 const days=new Map();
 for(const {at,html,kind} of events.sort((a,b)=>b.at-a.at)){
  const date=dates.format(at);
  if(!days.has(date))days.set(date,[]);
  days.get(date).push('<li class="tl41event '+kind+'"><time datetime="'+new Date(at).toISOString()+'">'+
   esc(times.format(at))+'</time><div>'+html+'</div></li>');
 }
 return '<section class="tl41" aria-label="Lịch sử công việc">'+[...days].map(([day,rows])=>
  '<h3>'+(day===today?'Hôm nay · ':'')+esc(day)+'</h3><ol>'+rows.join('')+'</ol>').join('')+'</section>';
}
