// A shared projection of the employee's local sources. No credentials, requests or sends.
const sourcesMail40={
 email:['Email','Mail'],listening:['Listening','MessagesSquare'],internal:['Nội bộ','Users'],
 system:['Hệ thống','ClipboardCheck'],agent:['AI Agent','Bot']
};
const mailSamples40=[
 {id:'email-giao-hang',source:'email',channelLabel:'Outlook',sender:'Nguyễn Hải · Bệnh viện Bình Minh',address:'hai.nguyen@binhminh.example',
  subject:'Lịch giao 50 kiosk đợt đầu',time:'09:58',task:'binh-minh',priority:true,
  text:'Chào Minh,\n\nBên anh đang sắp xếp mặt bằng cho 50 kiosk đợt đầu. Em kiểm tra giúp anh khi nào có thể giao hàng và mỗi ngày đội kỹ thuật lắp được bao nhiêu máy nhé.\n\nCho anh xin phương án trước 14 giờ để anh làm việc với phòng Vật tư.\n\nCảm ơn em,\nHải',
  excerpt:'Khách cần phương án giao và lắp đặt trước 14:00.',
  next:'Đối chiếu lịch giao với kho và xác nhận công suất lắp đặt trước khi hẹn khách.',due:'14:00',
  reply:'Chào anh Hải,\n\nEm đã nhận yêu cầu về 50 kiosk đợt đầu. Em đang kiểm tra lịch giao với kho và khả năng lắp đặt từng ngày với đội kỹ thuật. Anh cho em xin thêm khung giờ bên mình có thể tiếp nhận thiết bị để em sắp xếp phương án phù hợp nhé.\n\nCảm ơn anh,\nMinh'},
 {id:'email-huong-dan',source:'email',channelLabel:'Gmail',sender:'Trần Tâm · Tiểu học Hòa An',address:'tam.tran@hoaan.example',
  subject:'Hướng dẫn sử dụng máy tính bảng',time:'09:28',task:'hoa-an',
  text:'Chào Minh,\n\nKhi gửi báo giá 10 máy tính bảng, em gửi kèm hướng dẫn sử dụng bằng tiếng Việt giúp thầy nhé. Các giáo viên cần xem phần kết nối máy chiếu trước buổi tập huấn.\n\nThầy Tâm',
  excerpt:'Thầy Tâm cần hướng dẫn kết nối máy chiếu bằng tiếng Việt.',
  next:'Kiểm tra đúng phiên bản tài liệu trước khi đính kèm báo giá.',
  reply:'Em chào thầy Tâm,\n\nEm đã ghi nhận yêu cầu gửi kèm hướng dẫn sử dụng bằng tiếng Việt. Thầy cho em xin mã máy chiếu đang dùng để em kiểm tra cách kết nối phù hợp với máy tính bảng nhé.\n\nEm cảm ơn thầy,\nMinh'}
];
const metaMail40={
 'bao-gia':{priority:true,due:'11:00',next:'Kiểm tra yêu cầu mới nhất từ khách trước khi trình Lan. Khách đã tách 50 kiosk cho đợt đầu.'},
 'khao-sat':{due:'14:00',next:'Xem địa điểm và chuẩn bị danh mục cần kiểm kê.'},
 'bien-ban':{next:'Xem biên bản và đối chiếu các đầu việc của dự án.'},
 'zalo-binh-minh':{source:'listening',channel:'zalo',channelLabel:'Zalo',threadId:'binh-minh',due:'14:00',priority:true,
  next:'Đối chiếu số lượng với bản nháp trước khi trình Lan.',excerpt:'Khách đổi số lượng đợt đầu, hẹn phản hồi lúc 14:00.'}
};
let baseMail40=null;
const flagsMail40=new Map();
const mailKey32='runin:DEMO:minh.kd:mail32';
function restoreMail32(){
 const saved=(()=>{try{return JSON.parse(sessionStorage.getItem(mailKey32)||'{}')}catch{return {}}})();
 for(const [id,value] of Object.entries(saved||{}))if(value&&typeof value==='object')flagsMail40.set(id,value);
 // Preserve the original IDs, including the saved Bình Minh conversation and its special quote reader.
 baseMail40=inbox.map(m=>({...m,source:'internal',channelLabel:'Nội bộ',...metaMail40[m.id]}));
 syncMail40();
}
function saveMail32(item){
 flagsMail40.set(item.id,{unread:item.unread,pinned:item.pinned,version:item.version||''});
 try{sessionStorage.setItem(mailKey32,JSON.stringify(Object.fromEntries(flagsMail40)))}
 catch{notice('Không lưu được trạng thái thư khi tải lại thẻ.')}
}
function syncMail40(){
 if(!baseMail40)return;
 const unique=new Map();
 const samples=preview34&&connect34.can('Email','read')?mailSamples40:[];
 const now=day28().slice(11);
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(-2));
 for(const m of [...baseMail40,...samples,...listening37.mailItems(),...eventMail40()]){
  if(!/^[a-zA-Z0-9_-]+$/.test(m.id)||unique.has(m.id)||!Object.hasOwn(sourcesMail40,m.source))continue;
  const prior=flagsMail40.get(m.id);
  const version=m.version||'';
  const unread=!prior||version!==(prior.version||'')||prior.unread!==false;
  const age=Number.isFinite(m.age)?m.age:slots39.validTime(m.time)?Math.max(0,600-minutes(m.time)):1440;
  // The shared Listening snapshot was captured at 10:00. Agent runs are timestamped live.
  const sortAge=age+(['system','agent'].includes(m.source)?0:Math.max(0,minutes(now)-600));
  unique.set(m.id,{...m,sortAge,unread,pinned:prior?.pinned===true});
 }
 const merged=Array.from(unique.values()).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority)||a.sortAge-b.sortAge);
 inbox.splice(0,inbox.length,...merged);
 if(mail32.source.startsWith('via-')&&!inbox.some(m=>sourceMatch40(m,mail32.source)))mail32.source='all';
}
function senderMail40(m){
 const suffix=' · '+m.channelLabel;
 return m.source==='listening'&&m.sender.endsWith(suffix)?m.sender.slice(0,-suffix.length):m.sender.split(' · ')[0];
}
const sourceName40=m=>sourcesMail40[m.source][0];
const mailChannel40=m=>m.channelLabel||sourceName40(m);
const mailLabel40=m=>[...new Set([sourceName40(m),mailChannel40(m)])].join(' · ');
function digestMail40(list){
 const important=list.filter(m=>m.priority),unread=list.filter(m=>m.unread);
 const byDue=(a,b)=>(a.due||'99:99').localeCompare(b.due||'99:99')||Number(b.unread)-Number(a.unread);
 const selected=[...important.sort(byDue),...unread.filter(m=>!m.priority).sort(byDue),...list.filter(m=>!m.unread&&!m.priority)];
 const total=new Set(list.map(m=>m.source)).size;
 return {count:list.length,total,unread:unread.length,priority:important.length,items:selected.slice(0,5)};
}
