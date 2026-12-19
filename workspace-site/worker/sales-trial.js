// Studio tests are local previews. Never create a run, task or approval from this panel.
const trialSessions31=new Map();
const trialSample31='Hóa đơn HD-0091 gồm 48 vòng bi × 125.000 đ, phí giao hàng 180.000 đ. Tính VAT 8% trên cả tiền hàng và phí giao.';
function trialExamples31(a){
 return (a.base||a.id)==='finance'?[trialSample31,...a.examples]:a.examples;
}
function trialSession31(a,version){
 const key=a.id+'/'+version;
 if(!trialSessions31.has(key))trialSessions31.set(key,{turns:[],input:'',popover:'',initial:true});
 return trialSessions31.get(key);
}
function trialBlock31(text){return {blocked:true,lines:[text],steps:[]}}
function trialOff31(c){
 if(c.available===false)return 'Agent đang tạm dừng trong phiên bản này.';
 if(!c.instructions?.trim())return 'Cần có chỉ dẫn trước khi chạy thử.';
 if(!c.tools?.length)return 'Hãy bật ít nhất một công cụ để chạy thử.';
 if(!c.sources?.length)return 'Phiên bản này chưa có nguồn dữ liệu được phép sử dụng.';
 if(!Number.isSafeInteger(c.maxTokens)||c.maxTokens<1||c.maxTokens>8192)return 'Chọn hạn mức từ 1 đến 8.192 token cho mỗi lượt.';
 if(!Number.isSafeInteger(c.maxSteps)||c.maxSteps<1||c.maxSteps>24)return 'Chọn giới hạn từ 1 đến 24 bước cho mỗi lượt.';
 if(source28!==sample28)return 'Chạy thử chỉ dùng dữ liệu mẫu. Hãy chọn lại kho mẫu để tách riêng dữ liệu nhập từ tệp.';
 return '';
}
function trialPlan31(a,c,text,previous,selection,confirmed=false){
 const stopped=trialOff31(c);
 if(stopped)return trialBlock31(stopped);
 const base=a.base||a.id;
 const plan=plan26(text,base,{...ctx(),previous,selection});
 if(plan.blocked||plan.unavailable)return trialBlock31(plan.lines.join(' '));
 const invoice=plan.invoice;
 // Restrict the simulated steps to the selected specialist and its existing permissions.
 if(!invoice&&!plan.ids.includes(base)){
  const other=agent(plan.ids[0]);
  return trialBlock31(other?'Việc này thuộc phạm vi của Agent '+other.name+'. Hãy mở đúng Agent để thử.':'Yêu cầu này nằm ngoài phạm vi của Agent.');
 }
 const q=clean28(text);
 const required={
  sales:plan.trade?.intent==='quote'?[0,1]:[1],stock:plan.trade?.qty?[0,1]:[0],
  finance:invoice?[0,2]:[0,1],meeting:plan.steps.length>1?[0,1]:[0],
  docs:/email|soan thu|thu nhap/.test(q)?[0,1]:[0],project:/moc/.test(q)?[1]:[0],
  stem:/kiem ke/.test(q)?[1]:[0],review:/trang thai|cho ai|cho duyet/.test(q)?[2]:[0],
  personal:/tin nhan|hop thu/.test(q)?[2]:[0,2]
 }[base]||[];
 const tools=required.map(i=>a.skills[i]).filter(Boolean);
 const disabled=tools.find(label=>!c.tools.includes(label));
 if(disabled)return trialBlock31('Công cụ “'+disabled+'” đang tắt trong phiên bản này.');
 if(!invoice){
  const needed=plan.trade||plan.listing?a.sources:plan.steps.map(s=>s.source).filter(name=>a.sources.includes(name));
  const missing=needed.find(label=>!c.sources.includes(label));
  if(missing)return trialBlock31('Phiên bản này chưa được dùng nguồn “'+missing+'”.');
 }
 const result=invoice||{steps:plan.steps,lines:plan.lines,trade:plan.trade};
 if(result.steps.length>c.maxSteps)return trialBlock31('Yêu cầu này cần '+result.steps.length+' bước. Phiên bản này cho phép tối đa '+c.maxSteps+' bước mỗi lượt.');
 const review=tools.filter(label=>c.review?.includes(label));
 if(!confirmed&&review.length)return {steps:[],lines:['Cho phép dùng '+review.map(label=>'“'+label+'”').join(' và ')+' trong lượt thử này?'],pending:true};
 if(!invoice&&base==='finance'&&plan.quantity&&plan.steps.length===2&&plan.steps.every(s=>s.id==='finance')){
  const unit=sample28.items.find(x=>x.sku==='KS-200').price,qty=plan.quantity;
  result.headline='Dự toán trước VAT';result.amount=qty*(unit+2500000);
  result.rows=[[num(qty)+' kiosk',qty*unit],['Lắp đặt dự kiến',qty*2500000],['Tổng dự kiến',result.amount]];
  result.lines=['Chi phí lắp đặt được tách riêng khi lập báo giá. Chưa gồm vận chuyển và VAT.'];
 }
 // The HTML preview uses a conservative size estimate, not a model tokenizer.
 const chars=[...result.lines,...result.steps.map(s=>s.label),...((result.rows||[]).map(r=>r.join(' ')))].join(' ').length;
 if(Math.ceil(chars/3)>Number(c.maxTokens))return trialBlock31('Kết quả mẫu vượt giới hạn token ước tính. Hãy rút gọn yêu cầu.');
 return result;
}
function trialRun31(a,c,session,text,selection=null,sample=false,confirmed=false){
 const previous=session.turns.at(-1)?.result;
 if(previous?.pending)Object.assign(previous,{pending:false,lines:['Đã bỏ qua yêu cầu xác nhận.']});
 const result=trialPlan31(a,c,text,previous,selection,confirmed);
 session.turns.push({text,selection,result,sample,time:day28().slice(11)});
 if(session.turns.length>16)session.turns.shift();
 session.input='';session.popover='';
}
function amountTable31(r){
 return r.rows?'<p>'+esc(r.headline)+' <strong>'+esc(num(r.amount))+' đ</strong>.</p><div class="tr31Grid"><table aria-label="Chi tiết tính tiền"><thead><tr><th>Khoản mục</th><th>Thành tiền (đ)</th></tr></thead><tbody>'+
  r.rows.map(([name,amount])=>'<tr><td>'+esc(name)+'</td><td>'+esc(num(amount))+'</td></tr>').join('')+'</tbody></table></div>':'';
}
function trialTurn31(a,turn,last){
 const {result:r}=turn;
 const steps=r.steps.length?'<details class="tr31Trace"><summary>'+icon('Check')+'Đã xử lý · '+r.steps.length+' bước'+icon('ChevronRight')+'</summary><ol>'+
  r.steps.map(s=>'<li>'+esc(s.label)+'<small>'+esc(s.source)+(r.trade?.asOf&&s.id==='stock'?' · '+esc(r.trade.asOf.replace('T',' ')):'')+'</small></li>').join('')+'</ol></details>':'';
 const table=amountTable31(r);
 const approval=last&&r.pending?'<div class="tr31Approve">'+act('trial:confirm','Cho phép một lần')+act('trial:cancel','Hủy')+'</div>':'';
 const options=last&&source28===sample28&&r.trade?.choices?.length?'<div class="tr31Options">'+r.trade.choices.map(idx=>{
  const x=sample28.items[idx];
  return x?act('trial:item:'+idx,esc(x.sku+' · '+x.store)+'<small>'+esc(x.name)+'</small>'):'';
 }).join('')+'</div>':'';
 return '<article class="tr31Turn"><div class="tr31Time">'+(turn.sample?'Ví dụ mẫu':'Chạy thử')+' · '+esc(turn.time)+'</div>'+
  '<div class="tr31Who tr31You">Minh <i>NM</i></div><div class="tr31Bubble">'+esc(turn.text)+'</div>'+
  '<div class="tr31Who">'+face29(a)+esc(a.name)+'</div>'+steps+table+
  r.lines.map(line=>'<p'+(r.blocked?' class="tr31Warn"':'')+'>'+esc(line)+'</p>').join('')+approval+options+'</article>';
}
const trialSignature31=c=>JSON.stringify([c.tools,c.review,c.sources,c.available,c.instructions,c.model,c.provider,c.maxTokens,c.maxSteps,source28===sample28]);
function trialPanel31(a,c,version){
 const session=trialSession31(a,version),examples=trialExamples31(a),off=trialOff31(c);
 const signature=trialSignature31(c);
 const changed=session.signature!==undefined&&session.signature!==signature;
 if(changed){session.initial=session.turns.length===1&&session.turns[0].sample;session.turns=[];session.popover=''}
 session.signature=signature;
 if(session.initial){
  session.initial=false;
  if(!off&&examples.length&&source28===sample28){
   const pendingInput=session.input;
   trialRun31(a,c,session,examples[0],null,true);
   session.input=pendingInput;
  }
 }
 const cmd=(id,key,title)=>act('trial:'+id,icon(key),'tr31Icon',title);
 const suggestions='<div class="tr31Options">'+examples.map((t,i)=>act('trial:example:'+i,esc(t))).join('')+'</div>';
 const versionSelect='<label class="tr31Select"><select id="trialVersion31" aria-label="Phiên bản chạy thử"><option value="draft"'+(version==='draft'?' selected':'')+'>Bản nháp</option><option value="live"'+(version==='live'?' selected':'')+'>Bản đang dùng · v'+studioRecord31(a).versions.length+'</option></select>'+icon('ChevronDown')+'</label>';
 const head='<div class="tr31Head"><div class="tr31Tools"><strong>Chạy thử</strong><small>Mô phỏng</small>'+
  cmd('diff','GitCompare','So sánh với bản đang dùng')+
  (session.turns.length?cmd('retry','RefreshCw','Thử lại câu gần nhất')+cmd('reset','RotateCcw','Làm mới cuộc thử'):'')+
  cmd('expand',zoom31?'Minimize2':'Expand',zoom31?'Thu về cột bên':'Mở rộng')+cmd('close','X','Đóng khung chạy thử')+'</div>'+versionSelect+'</div>';
 const log=session.turns.length?session.turns.map((turn,i)=>trialTurn31(a,turn,i===session.turns.length-1)).join(''):
  '<div class="tr31Empty">'+face29(a)+'<strong>'+esc(a.name)+'</strong><p>'+(off?esc(off):'Chọn một gợi ý hoặc nhập yêu cầu để thử phiên bản này.')+'</p>'+(!off?suggestions:'')+'</div>';
 const popover=session.popover?'<div class="tr31Popover"><div class="tr31Tools"><strong>'+(session.popover==='rules'?'Quy tắc của Agent':'Gợi ý chạy thử')+'</strong>'+cmd('hide','X','Đóng')+'</div>'+
  (session.popover==='rules'?'<p>'+esc(c.instructions)+'</p><small>'+esc(c.model)+' · Tối đa '+esc(num(c.maxTokens))+' token và '+esc(c.maxSteps)+' bước</small><p>Bản thử xử lý theo kịch bản mẫu, chưa kết nối mô hình AI. Nội dung thử không tạo công việc hay hồ sơ.</p>':suggestions)+'</div>':'';
 return '<div class="tr31Pane">'+head+'<div id="trialLog31" role="log" aria-label="Kết quả mô phỏng">'+log+'</div>'+
  '<div class="tr31Composer">'+popover+'<textarea id="trialInput31" rows="2" maxlength="900" aria-label="Tin nhắn chạy thử" placeholder="'+esc(off?'Agent chưa sẵn sàng':'Nhắn thử cho '+a.name+'…')+'"'+(off?' disabled':'')+'>'+esc(session.input)+'</textarea>'+
  '<div class="tr31Tools">'+cmd('examples','Plus','Gợi ý chạy thử')+act('trial:rules',icon('ShieldCheck')+'Quy tắc'+icon('ChevronDown'),'tr31Rules')+
  '<button type="button" class="tr31Submit" data-do="trial:send" aria-label="Gửi thử" title="Gửi thử (Enter)"'+(off||!session.input.trim()?' disabled':'')+'>'+icon('ArrowUp')+'</button></div></div></div>';
}
function trialPaint31(focus=false,scroll=false){
 refreshTrial31();
 const log=byId('trialLog31');
 if(scroll&&log)log.scrollTop=log.scrollHeight;
 if(focus)byId('trialInput31')?.focus({preventScroll:true});
}
function handleTrial31(command){
 const a=currentStudioAgent31();
 if(!a)return;
 const session=trialSession31(a,trialVersion31),[,op,arg]=command.split(':');
 const input=byId('trialInput31'),c=trialConfig31(a,trialVersion31);
 if(input)session.input=input.value;
 if(op==='close'){session.popover='';closeTrial31();return}
 if(op==='expand'){toggleTrialZoom31();return}
 if(op==='diff'){openReview31('compare');return}
 if(session.signature!==trialSignature31(c)){trialPaint31();return}
 if(op==='rules'||op==='examples'||op==='hide'){
  const top=byId('trialLog31')?.scrollTop||0;
  session.popover=op==='hide'||session.popover===op?'':op;trialPaint31();
  if(byId('trialLog31'))byId('trialLog31').scrollTop=top;
  return;
 }
 if(op==='reset'){session.turns=[];session.input='';session.popover='';trialPaint31(true);return}
 if(op==='example'){
  session.input=trialExamples31(a)[Number(arg)]||'';session.popover='';trialPaint31(true,true);return;
 }
 const last=session.turns.at(-1);
 let text=session.input.trim(),selection=null;
 if(op==='cancel'&&last?.result.pending){
  last.result={steps:[],lines:['Đã hủy lượt thử.']};trialPaint31(true,true);return;
 }
 if(!['send','retry','item','confirm'].includes(op))return;
 if(op==='confirm'&&!last?.result.pending)return;
 if((op==='retry'||op==='confirm')&&last){text=last.text;selection=last.selection}
 if(op==='item'){
  const t=last?.result.trade,idx=Number(arg),x=sample28.items[idx];
  if(source28!==sample28||!x||!t?.choices?.includes(idx))return;
  selection={idx,source:sample28.id,intent:t.intent,qty:t.qty,customer:t.customer};
  text='Chọn '+x.sku+' · '+x.store;
 }
 if(!text||trialOff31(c))return;
 const keep=op==='send'?'':session.input;
 if((op==='retry'||op==='confirm')&&last)session.turns.pop();
 trialRun31(a,c,session,text,selection,op==='confirm'&&last.sample,op==='confirm');
 session.input=keep;trialPaint31(true,true);
}
function trialChange31(el){
 if(el.id==='trialVersion31'){
  trialVersion31=el.value==='live'?'live':'draft';trialPaint31(false,true);return true;
 }
 if(el.id==='trialInput31'){
  const a=currentStudioAgent31();if(!a)return false;
  trialSession31(a,trialVersion31).input=el.value;
  const send=byId('trial31')?.querySelector('.tr31Submit');
  if(send)send.disabled=el.disabled||!el.value.trim();
  return true;
 }
 return false;
}
function trialKey31(e){
 if(!e.target.closest?.('#trial31')||e.isComposing)return false;
 if(e.target.id==='trialInput31'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();handleTrial31('trial:send');return true}
 if(e.key==='Escape'){
  const a=currentStudioAgent31();
  if(a&&trialSession31(a,trialVersion31).popover){e.preventDefault();handleTrial31('trial:hide');return true}
 }
 return false;
}
