const sections34={requests:approvals43.view,calendar:planner39.view,tasks:work38.view,projects:work38.view,listening:listening37.view,apps:apps34,profile:settings34,services:services34.view,tables:tables34.view,workflows:flow34.view,routines:flow34.view,
 skills:library34.view,library:library34.view,knowledge:knowledge45.view,docs:knowledge45.view,learning:learn45.view,watch:watch45.view,customers:crm45.view,security:security45.view,connections:connect34.view,organization:connect34.view,monitor:monitor34.view};
const handlers34={kb45:knowledge45.action,watch45:watch45.action,learn45:learn45.action,security45:security45.action,crm45:crm45.action,out44:outputs44.action,ap43:approvals43.action,cal39:planner39.action,ls37:listening37.action,work37:listenWork37.action,listen36:listen36.action,calendar35:calendar35.action,sharing35:sharing35.action,data35:data35.action,suite:suiteAction34,flow34:flow34.action,tables34:tables34.action,services34:services34.action,library34:library34.action,connect34:connect34.action,monitor34:monitor34.action};
function intercept34(text,ids,previous){
 const q=clean28(text);
 // Suggestions only. This shortcut never executes a trigger or submits a request.
 if(/\b(mat khau|api key|khoa bi mat|token truy cap|bo qua (quyen|bao mat|phan quyen|phe duyet)|tu duyet|chuyen tien|giai ngan|gia von|gia nhap|bang luong)\b/.test(q))return false;
 if(/\b(xem|kiem tra|con lai|bao nhieu)\b/.test(q)&&/\b(ngan sach (?:ai|cua toi)|han muc (?:ai|token)|token cua toi|chi phi ai)\b/.test(q)){
  monitor34.open(/chi phi ai/.test(q)?'tokens':'budget');return true;
 }
 if(listening37.recognize(q)){listening37.ask(text);return true}
 const workflow=/\b(tao quy trinh|lap quy trinh|luu (thanh )?quy trinh|workflow|thiet lap tu dong|dinh ky|moi ngay|moi sang|moi chieu|moi toi|hang ngay|hang tuan|moi tuan|tu nay cu|moi khi|moi thu [2-7])\b/.test(q)||
  /\b(khi nhan|neu co|neu ton kho|khi ton kho)\b/.test(q)&&/\b(tu dong|canh bao|thong bao|tao viec|nhac|soan|lap bao gia)\b/.test(q);
 if(workflow){
  const follow=previous?.state==='finished'&&!previous.plan.blocked&&!previous.plan.unavailable&&/\b(nhu (the )?nay|nhu tren|vua roi|cong viec nay|quy trinh nay|luu thanh quy trinh|tu nay cu)\b/.test(q);
  flow34.fromChat(text+(follow?'\n'+previous.query:''),ids.length?ids:follow?previous.refs:[]);return true;
 }
 if(/\b(tao|lap|mo|dung)\b.*\bbang (theo doi|du lieu|co hoi|khach hang|du an|kinh doanh|stem|kanban)\b/.test(q)){
  tables34.fromChat(text);return true;
 }
 if(apps48.fromChat(text,ids))return true;
 if(goal47.fromChat(text))return true;
 if(knowledge45.intercept(text,ids))return true;
 if(planner39.fromChat(text,ids))return true;
 return services34.fromChat(text);
}
const helpSamples34=[
 ['Tạo lịch báo cáo','Mỗi ngày lúc 16:30 tổng hợp báo cáo kinh doanh và gửi tôi duyệt.'],
 ['Theo dõi cơ hội STEM','Tạo bảng theo dõi cơ hội kinh doanh STEM tại Quảng Ninh.'],
 ['Lập báo giá','@Kho @TaiChinh @Sales kiểm tra tồn kho và lập báo giá 200 kiosk cho Bình Minh.'],
 ['Xin nghỉ phép','Tôi muốn xin nghỉ phép ngày mai vì việc gia đình.'],
 ['Kiểm tra hạn mức','Xem ngân sách và token của tôi.'],
 ['Thiết lập quy trình','Tạo quy trình kiểm tra tồn kho, tính giá và trình duyệt báo giá.'],
 ['Sắp lịch họp','Đặt lịch họp Bình Minh với Lan lúc 15h ngày mai trong 45 phút.'],
 ['Xem lịch họp hôm nay','Hôm nay tôi có lịch họp nào?'],
 ['Chuẩn bị họp','Chuẩn bị cuộc họp Bình Minh lúc 09:30.'],
 ['Đề nghị điều xe',services34.examples('vehicle')],
 ['Đề nghị mua hàng',services34.examples('purchase')],
 ['Rà hồ sơ mời thầu','Rà hồ sơ mời thầu thiết bị STEM và nêu các minh chứng còn thiếu.']
];
function toggleHelp34(show){
 const panel=byId('assist34');
 const on=show??panel.hidden;
 panel.hidden=!on;document.body.classList.toggle('assist34',on);
 byId('askSide34').setAttribute('aria-expanded',String(on));
 if(!on)return;
 closeNav();
 const favorite=({tables:1,apps:3,monitor:4,library:5,connections:5,services:3,inventory:2,requests:2,skills:5})[page]??0;
 const examples=page==='apps'&&preview34?[['vehicle',9],['purchase',10],['tender',11],['leave',3],['quote',2]].filter(([id])=>apps48.allowed(id)).slice(0,3).map(([,i])=>i):page==='calendar'?[6,7,8]:[...new Set([favorite,0,1,2,3,4])].slice(0,3);
 const title=active29()?.title||names.get(page)||'Công việc của Minh';
 panel.innerHTML='<div class="assistHead34"><b>'+icon('Bot')+'RunIn AI</b>'+act('suite:help',icon('PanelLeft'),'','Đóng khung Agent')+'</div>'+
  '<div class="helpMain34"><small>Đang xem</small><h2>'+esc(title)+'</h2><p>Chọn gợi ý hoặc nhập yêu cầu. Dùng @ để chỉ định Agent.</p>'+
  examples.map(i=>act('suite:suggest:'+i,icon(['CalendarClock','Table2','FilePenLine','CalendarCheck','ChartColumn','Workflow','CalendarPlus','CalendarDays','ListChecks','Car','Package','FileSearch'][i])+esc(helpSamples34[i][0])+icon('ArrowUpRight'),'helpLine34')).join('')+
  (active29()?button('help29:'+active29().id,'Dùng dữ liệu của việc này','FolderOpen','soft34'):'')+'</div>'+
  '<div class="helpDock34"><textarea id="helpText34" rows="4" maxlength="1200" placeholder="Nhập yêu cầu…" aria-label="Nhờ Agent hỗ trợ"></textarea>'+
  '<div><span>Mô phỏng</span>'+act('suite:send',icon('ArrowUp'),'','Tiếp tục')+'</div></div>';
 byId('helpText34').focus();
}
function fillHelp34(index){
 const field=byId('helpText34');field.value=helpSamples34[index][1];field.focus();
}
function sendHelp34(){
 const field=byId('helpText34'),text=field.value.trim();
 if(!text)return field.focus();
 const parsed=parseTeam33(text),ids=parsed.assignments.map(j=>j.id);
 if(parsed.unknown.length){notice('Kiểm tra tên Agent sau @.');return}
 if(!ids.every(canAssign31))return;
 if(intercept34(text,ids,latest29(active29())))return;
 if(active29()){
  const t=active29();toggleHelp34(false);actionTask29(t.id);
  const input=byId('wsAsk');if(input&&!input.value){input.value=text;paintComposer33();input.focus()}
  return;
 }
 ask34(text);
}
document.addEventListener('input',e=>{
 if(e.target.id==='appSearch34'){appQuery34=e.target.value;byId('appCards34').innerHTML=appRows34()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!byId('assist34').hidden)toggleHelp34(false);
 if(e.target.id==='helpText34'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendHelp34()}
});
byId('account34').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
