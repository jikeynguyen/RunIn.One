// Common picker for Today, specialist conversations and the assignment history.
const general={id:'auto',name:'RunIn AI',tag:'RunIn',icon:'Bot',color:'blue',desc:'Tự chọn Agent theo yêu cầu của bạn.'};
const allAgents=()=>[general,...agents26];
const agent=id=>allAgents().find(a=>a.id===id);
const simplify=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
const compact=s=>simplify(s).replace(/[^a-z0-9]/g,'');
// Each specialist keeps the same face in the navigation, search, chat and work history.
function face29(a,extra=''){
 const key=esc(a?.base||a?.id||'auto');
 return '<span aria-hidden="true" class="s29face f-'+key+' '+extra+'"><i></i><i></i></span>';
}
const badge=(a,size='')=>a===general?
 '<span class="aBadge a-blue '+size+'" aria-hidden="true">'+icon('Bot')+'</span>':face29(a,'aBadge '+size);
const act=(id,html,cl='',label='')=>'<button type="button" data-do="'+esc(id)+'" class="'+cl+'"'+(label?' aria-label="'+esc(label)+'" title="'+esc(label)+'"':'')+'>'+html+'</button>';
const pins=['sales','stock','finance','meeting','docs'];
const isPinned=a=>pins.includes(a.id);
// Retain only built-in identifiers. Personal Agent definitions are session-only.
const pinKey29='runin:DEMO:minh.kd:pins';
function restorePins29(){
 try{
  const ids=JSON.parse(localStorage.getItem(pinKey29));
  if(Array.isArray(ids))pins.splice(0,pins.length,...new Set(ids.filter(id=>agents26.some(a=>!a.base&&a.id===id))));
 }catch{}
}
function savePins29(){
 try{localStorage.setItem(pinKey29,JSON.stringify(pins.filter(id=>agent(id)&&!agent(id).base)))}catch{}
}
const aliases={kho:'stock',tonkho:'stock',stock:'stock',inventory:'stock',kinhdoanh:'sales',sale:'sales',finance:'finance',meeting:'meeting',docs:'docs',documents:'docs',project:'project',review:'review',personal:'personal',ai:'auto'};
function findTag(tag){
 const q=compact(tag);
 return allAgents().find(a=>[compact(a.tag),compact(a.name),a.id].includes(q))||agent(aliases[q]);
}
function mentioned(text){
 const token=text.trim().match(/^@([^\s,:]+)[\s,:]*/);
 return token?{agent:findTag(token[1]),rest:text.trim().slice(token[0].length)}:null;
}
const hints={sales:'Soạn báo giá',stock:'Tra tồn kho',finance:'Kiểm tra chi phí',meeting:'Chuẩn bị họp',docs:'Soạn văn bản',stem:'Rà soát thiết bị',project:'Theo dõi tiến độ',review:'Rà soát hồ sơ',personal:'Sắp xếp công việc'};
let preferred='auto',filter='all',agentTerm='',newSpec='',candidate=null;
function quick(){
 const survey=task29('khao-sat');
 const prepare=survey&&(survey.done||inFlight(latest29(survey)||{}))?workRoute29(survey):survey?'help29:khao-sat':'try:stem:0';
 return '<div class="aQuick">'+act('brief',icon('ListChecks')+'Tóm tắt hôm nay')+act('newQuote28',icon('FilePenLine')+'Soạn báo giá')+act('inventory',icon('PackageSearch')+'Tra tồn kho')+act(prepare,icon('CalendarClock')+'Khảo sát STEM')+'</div>';
}
function examples(a){
 const dynamic=source28!==sample28&&['sales','stock'].includes(a.base||a.id);
 if(dynamic)return buttons([button('inventory','Tra trong danh mục','PackageSearch','secondary'),button('data-source','Nguồn dữ liệu','Database','secondary')]);
 return '<div class="aExamples">'+a.examples.map((q,i)=>act('try:'+a.id+':'+i,icon('MessageSquareText')+'<span>'+esc(q)+'</span>'+icon('ArrowUpRight'))).join('')+'</div>';
}
function pinAction(a){
 const text=isPinned(a)?'Bỏ ghim':'Ghim Agent';
 return act('pin:'+a.id,icon(isPinned(a)?'PinOff':'Pin'),'aPin'+(isPinned(a)?' aPinned':''),text+' · '+a.name);
}
function directory(){
 return '<div class="aTitle"><div><h1>Agent của tôi</h1><p>Chọn tên Agent để xem cấu hình và chạy thử. Chọn Giao việc để mở chat.</p></div>'+button('create-agent','Tạo Agent cá nhân','Plus','primary')+'</div>'+release47.strip()+
 '<div class="aFilter"><div class="aTabs">'+[['all','Tất cả'],['pins','Đã ghim'],['Cá nhân','Cá nhân'],['Phòng ban','Phòng ban'],['Công ty','Công ty']].map(([v,t])=>act('filter:'+v,esc(t),filter===v?'on':'')).join('')+'</div><label>'+icon('Search')+'<input type="search" id="agentFind" placeholder="Tìm Agent hoặc kỹ năng…" aria-label="Tìm Agent hoặc kỹ năng" value="'+esc(agentTerm)+'"></label></div><div id="agentGallery" class="aGallery">'+gallery()+'</div>';
}
function gallery(){
 const results=agents26.filter(a=>(filter==='all'||(filter==='pins'?isPinned(a):a.scope===filter))&&compact([a.name,a.desc,a.tag,...a.skills,...a.sources].join(' ')).includes(compact(agentTerm)));
 return release47.cards(filter,agentTerm)+results.map(a=>'<article><div class="aBetween">'+act('agent/'+a.id,badge(a,'lg'),'st31openFace','Mở '+a.name)+'<span>'+esc(a.scope)+'</span>'+pinAction(a)+'</div>'+act('agent/'+a.id,'<b>'+esc(a.name)+'</b><span>@'+esc(a.tag)+'</span>','aName')+'<p>'+esc(a.desc)+'</p><div class="aMini">'+a.skills.slice(0,2).map(s=>'<span>'+esc(s)+'</span>').join('')+'</div><div class="aBetween">'+act('assign:'+a.id,'Giao việc '+icon('ArrowUpRight'),'aLink')+act('agent/'+a.id,'Cấu hình','aSoft')+'</div></article>').join('')||body('Không có Agent phù hợp. '+button('clearSearch','Xem tất cả','','aLink'));
}
function builder(){
 return '<h1>Tạo Agent cá nhân</h1><p class="aText">Mô tả một việc thường làm. RunIn sẽ gợi ý Agent và giữ nguyên phạm vi dữ liệu của bạn.</p><div class="aComposer"><input aria-label="Mô tả công việc" id="aSpec" maxlength="260" value="'+esc(newSpec)+'" placeholder="Ví dụ, giúp tôi kiểm tra tồn kho kiosk trước mỗi cuộc họp">'+button('design','Xem đề xuất','Bot','primary')+'</div>'+
 (!candidate?'<div class="aExamples">'+['Kiểm tra tồn kho 200 kiosk Bình Minh','Chuẩn bị họp khảo sát STEM','Soạn báo giá 200 kiosk Bình Minh'].map((s,i)=>act('recipe:'+i,icon('MessageSquareText')+s)).join('')+'</div>':
 card('Đề xuất cho riêng Minh',body('<label class="aRename">Tên Agent<input id="aName" maxlength="46" value="'+esc(candidate.name)+'"></label><p>'+esc(candidate.desc)+'</p><p>Được tạo từ Agent '+esc(agent(candidate.base).name)+'. '+esc(candidate.limit)+'</p><p>Chỉ dùng trong bản thử này. Agent chạy khi bạn giao việc.</p>'+buttons([button('createConfirm','Tạo và mở Agent','Check','primary'),button('resetDesign','Chỉnh mô tả')]))));
}
function design(spec){
 if(!spec)return notice('Nhập việc bạn muốn Agent hỗ trợ.');
 newSpec=spec;
 const result=plan26(spec,'auto',ctx());
 if(result.unavailable||result.trade?.needsChoice){candidate=null;return notice(result.lines[0])}
 if(!result.link&&!result.blocked){candidate=null;return notice('Chưa nhận diện được việc cần làm. Hãy thử một câu mẫu.')}
 if(result.blocked){candidate=null;return notice('Yêu cầu này chưa được cấp quyền. Hãy chọn một công việc trong phạm vi cá nhân.')}
 const base=agent(result.ids[0])||agent('personal'),num=agents26.filter(a=>a.base).length+1;
 candidate={...base,id:'custom'+num,base:base.id,name:'Trợ lý '+base.name.toLowerCase()+' '+num,tag:'Minh'+num,scope:'Cá nhân',examples:[spec,...base.examples.filter(t=>t!==spec).slice(0,1)],desc:spec};
 go('create-agent');
}
function handleAgents(cmd,k,id,n){
 if(cmd==='mention'){insertAt33();return true}
 if(cmd==='picker'){
  const menu=byId('aPicker');if(!menu.hidden)hidePicker();else showPicker();
  byId('wsAsk').focus({preventScroll:true});return true;
 }
 if(k==='assign'){go('chat/'+id);byId('wsAsk').focus();return true}
 if(k==='choose'){choose(id);return true}
 if(k==='try'){send(agent(id).examples[+n],id);return true}
 if(k==='filter'||cmd==='clearSearch'){filter=id||'all';if(!id)agentTerm='';render();return true}
 if(k==='pin'){
  const a=agent(id);if(!a)return true;
  const index=pins.indexOf(id);if(index>=0)pins.splice(index,1);else pins.unshift(id);
  if(index<0){
   nav34.agents=true;keepNav34();
   const group=byId('pinned31');group.dataset.prefer='true';group.open=true;
  }
  savePins29();if(a.base)persistStudio31();
  const field=byId('wsAsk');render();
  if(field&&byId('wsAsk')){byId('wsAsk').value=field.value;byId('wsAsk').dataset.ids=field.dataset.ids;paintComposer33()}
  notice(index>=0?'Đã bỏ ghim '+a.name:'Đã ghim '+a.name);return true;
 }
 if(cmd==='resetDesign'){candidate=null;render();byId('aSpec').focus();return true}
 if(k==='recipe'||cmd==='design'){design(k==='recipe'?document.querySelector('[data-do="recipe:'+id+'"]').innerText.trim():byId('aSpec').value.trim());return true}
 if(cmd==='createConfirm'&&candidate){
  if(byId('aSpec').value.trim()!==newSpec){design(byId('aSpec').value.trim());return true}
  const name=byId('aName').value.trim();if(!compact(name)||allAgents().some(a=>[compact(a.name),compact(a.tag)].includes(compact(name))))return notice('Đặt tên riêng để phân biệt các Agent.'),true;
  const a={...candidate,name};agents26.push(a);pins.unshift(a.id);studioRecord31(a);persistStudio31();newSpec=agentTerm='';candidate=null;filter='all';go('agent/'+a.id);notice('Đã tạo và ghim Agent cá nhân.');return true;
 }
 return false;
}
