// The selected chips belong to one composer. Inline mentions keep the original
// text and caret so a second Agent can own the next clause in the same message.
function composer(placeholder){
 const initial=agent(preferred),id=initial&&initial!==general?initial.id:'';
 return '<div class="aWrap compose33"><div class="aComposer">'+
  '<div id="chips33" aria-label="Agent đã chọn"></div>'+
  '<textarea id="wsAsk" data-ids="'+esc(id)+'" rows="2" maxlength="2400" autocomplete="off" aria-label="Giao việc cho RunIn" placeholder="'+esc(placeholder||'Giao việc cho RunIn AI hoặc gõ @ để chọn Agent…')+'"></textarea>'+
  '<div class="tools33">'+act('picker',icon('UserPlus')+'Thêm Agent','aPick','Chọn một hoặc nhiều Agent')+
  act('mention',icon('AtSign'),'aAt','Chèn @ tại vị trí con trỏ')+
  (preview34&&page==='ask'?act('kb45:chat',icon('BookOpen'),'aAt','Hỏi từ tài liệu'):'')+
  '<span class="mode33"></span>'+act('send',icon('ArrowUp'),'aSend','Gửi yêu cầu')+'</div></div>'+
  '<div id="aPicker" class="aDrop" role="group" aria-label="Chọn Agent" hidden></div></div>';
}
const picks33=el=>(el?.dataset.ids||'').split(',').filter(id=>agent(id)&&id!=='auto');
function members33(el){
 return [...new Set([...picks33(el),...teamTags33(el.value).map(tag=>tag.id)])].filter(id=>id&&id!=='auto'&&agent(id));
}
function stack33(ids){
 const people=[...new Set(ids)].map(agent).filter(a=>a&&a!==general);
 return '<span class="stack33" role="img" aria-label="'+esc(people.map(a=>a.name).join(', '))+'">'+
  people.slice(0,5).map(a=>'<span title="'+esc(a.name)+'">'+face29(a)+'</span>').join('')+
  (people.length>5?'<small>+'+(people.length-5)+'</small>':'')+'</span>';
}
function paintComposer33(){
 const field=byId('wsAsk');if(!field)return;
 const ids=members33(field);
 const wrap=field.closest('.compose33');
 byId('chips33').innerHTML=ids.map(id=>{
  const a=agent(id);
  return act('team:remove:'+id,face29(a)+'<span>'+esc(a.name)+'</span>'+icon('X'),'chip33','Bỏ '+a.name+' khỏi yêu cầu');
 }).join('');
 wrap.querySelector('.mode33').textContent=ids.length?(page==='ask'?'Shift + Enter để xuống dòng':ids.length+' Agent'):'RunIn AI · Tự chọn';
 const preview=byId('participants33');
 if(preview){
  const t=teamTask33(),all=[...new Set([...(t?participants33(t):[]),...ids])];
  preview.innerHTML=all.length?stack33(all)+'<span>'+all.length+' Agent</span>':'';
 }
 field.style.height='auto';
 field.style.height=Math.min(174,Math.max(48,field.scrollHeight+2))+'px';
 field.style.overflowY=field.scrollHeight>field.clientHeight?'auto':'hidden';
}
function editComposer33(){
 const input=byId('wsAsk');if(!input)return;
 paintComposer33();
 const token=mentionAt33(input.value,input.selectionStart);
 if(token)showPicker(token.term,true);
 else hidePicker();
}
function showPicker(q='',inline=false){
 const menu=byId('aPicker'),field=byId('wsAsk');if(!menu||!field)return;
 const selected=members33(field);
 const term=compact(q),options=(inline?agents26:allAgents()).filter(a=>compact([a.tag,a.name,a.id,...(a.skills||[])].join(' ')).includes(term));
 if(term)options.sort((a,b)=>Number(compact(b.tag)===term)-Number(compact(a.tag)===term));
 menu.dataset.inline=inline?'1':'';
 const position=menu.scrollTop,keep=!menu.hidden&&!inline;
 menu.innerHTML='<div class="pickerTitle33"><span>'+(inline?'Chèn tên Agent':'Chọn một hoặc nhiều Agent')+'</span>'+act('team:close','Xong')+'</div>'+
  (options.map(a=>{
   const on=a===general?!selected.length:selected.includes(a.id);
   return '<button type="button" data-do="choose:'+esc(a.id)+'" class="aOption" aria-pressed="'+on+'">'+badge(a)+
    '<span><b>'+esc(a.name)+'</b><small>'+esc(a===general?'Tự chọn theo yêu cầu':'@'+a.tag+' · '+(hints[a.base||a.id]||a.name))+'</small></span>'+
    (on?icon('Check'):'')+'</button>';
  }).join('')||'<p>Không tìm thấy Agent. Kiểm tra lại tên sau @.</p>');
 const rect=menu.parentElement.getBoundingClientRect();
 const above=rect.top>innerHeight-rect.bottom;
 menu.classList.toggle('above',above);
 menu.style.maxHeight=Math.max(122,Math.min(370,(above?rect.top:innerHeight-rect.bottom)-18))+'px';
 menu.hidden=false;menu.scrollTop=keep?position:0;
 document.querySelector('.aPick').setAttribute('aria-expanded','true');
}
function hidePicker(){
 const drop=byId('aPicker');if(drop){drop.hidden=true;drop.dataset.inline=''}
 document.querySelector('.aPick')?.setAttribute('aria-expanded','false');
}
function removePick33(id){
 const field=byId('wsAsk');if(!field)return;
 const clear=id==='auto';
 field.dataset.ids=clear?'':picks33(field).filter(x=>x!==id).join(',');
 for(const tag of teamTags33(field.value).reverse()){
  if(clear||tag.id===id){
   const next=field.value.slice(tag.end).match(/^[,:]?[ \t]?/)[0];
   field.setRangeText('',tag.start,tag.end+next.length,'preserve');
  }
 }
 paintComposer33();
}
function insertAt33(){
 const el=byId('wsAsk');if(!el)return;
 const sp=el.selectionStart&&!/\s$/.test(el.value.slice(0,el.selectionStart))?' ':'';
 el.setRangeText(sp+'@',el.selectionStart,el.selectionEnd,'end');el.focus();editComposer33();
}
function choose(id){
 const a=agent(id),field=byId('wsAsk'),menu=byId('aPicker');if(!a||!field)return;
 const inline=menu.dataset.inline&&mentionAt33(field.value,field.selectionStart);
 const fromMenu=!menu.hidden&&!inline;
 if(id==='auto')removePick33('auto');
 else if(inline){
  const space=/^\s/.test(field.value.slice(inline.end))?'':' ';
  field.setRangeText('@'+a.tag+space,inline.start,inline.end,'end');
 }else if(members33(field).includes(id))removePick33(id);
 else field.dataset.ids=[...picks33(field),id].join(',');
 paintComposer33();field.focus({preventScroll:true});
 if(fromMenu&&id!=='auto')showPicker();else hidePicker();
}
function composeKey33(e){
 if(e.target.id!=='wsAsk'||e.key!=='Enter'||e.shiftKey)return false;
 e.preventDefault();
 const menu=byId('aPicker');
 if(!menu.hidden&&menu.dataset.inline){
  const first=menu.querySelector('.aOption');
  if(first)first.click();
  else notice('Chưa tìm thấy Agent này. Kiểm tra lại tên sau @.');
 }else dispatch('send');
 return true;
}
const examples33=[
 {ids:['stock','sales','finance'],text:'Kiểm tra tồn kho, tính thành tiền và soạn báo giá 6 bộ robot STEM (ST-01) cho Trường THCS Sao Khuê.'},
 {ids:[],text:'@Kho kiểm tra tồn kho cảm biến nhiệt độ CB-02, số lượng 4.\n@TaiChinh tính thành tiền trước VAT.\n@Sales tổng hợp kết quả và soạn báo giá cho Trường Hòa An.'},
 {ids:[],text:'@TaiLieu chuyển báo giá vừa rồi thành file Word.'}
];
function example33(index){
 const field=byId('wsAsk'),sample=examples33[index];if(!field||!sample)return;
 if(field.value.trim()&&!examples33.some(x=>x.text===field.value))return notice('Ô chat đang có nội dung. Gửi hoặc xóa nội dung trước khi chọn mẫu.');
 field.value=sample.text;field.dataset.ids=sample.ids.join(',');
 field.focus();field.setSelectionRange(field.value.length,field.value.length);hidePicker();paintComposer33();
}
function welcome33(){
 const sample=source28===sample28?'<div class="samples33">'+
  act('team:example:0',stack33(['stock','sales','finance'])+'<span><b>Giao chung một yêu cầu</b><small>Ví dụ · Báo giá 6 bộ robot STEM cho THCS Sao Khuê</small></span>'+icon('ArrowUpRight'))+
  act('team:example:1',icon('ListChecks')+'<span><b>Chia việc cho từng Agent</b><small>Ví dụ · @Kho, @TaiChinh và @Sales báo giá cảm biến cho Hòa An</small></span>'+icon('ArrowUpRight'))+'</div>':'';
 return '<div class="s29room start33"><div class="heading33"><b>Trò chuyện mới</b><span id="participants33"></span></div>'+
  '<div class="intro33"><h1>Minh muốn giao việc gì?</h1><p>RunIn AI tự chọn Agent theo yêu cầu. Gõ @ để chỉ định một hoặc nhiều Agent.</p>'+
  composer('Nhập yêu cầu hoặc gõ @ để phân công…')+quick()+(goal47.isLocal()?button('goal47:new','Giao mục tiêu nhiều bước','GitFork','g47start'):'')+sample+'</div></div>';
}
