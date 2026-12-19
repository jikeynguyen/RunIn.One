// Employee training data, with no live credentials, tools or connections.
const agents26 = [
  {
    id:'sales',name:'Kinh doanh',tag:'Sales',icon:'BriefcaseBusiness',color:'blue',scope:'Phòng ban',
    desc:'Chuẩn bị báo giá theo số lượng và yêu cầu của khách hàng.',
    skills:['Soạn báo giá','Tra đơn giá','Tóm tắt yêu cầu'],
    sources:['CRM · Dự án Bình Minh','Bảng giá kiosk','Hộp thư · Lan'],
    examples:['Soạn báo giá 200 kiosk Bình Minh, kiểm tra tồn kho và chuẩn bị hồ sơ trình duyệt','Lập báo giá 10 BCU-01 cho Trường An Phúc'],
    limit:'Chỉ soạn bản nháp. Trưởng phòng duyệt trước khi gửi cho khách hàng.'
  },
  {
    id:'stock',name:'Kho hàng',tag:'Kho',icon:'Boxes',color:'teal',scope:'Công ty',
    desc:'Đối chiếu số lượng cần giao với hàng sẵn có và hàng đang về.',
    skills:['Tra tồn kho','Tính lượng thiếu','Kiểm tra đơn nhập'],
    sources:['ERP · Tồn kho kiosk','ERP · Hàng đang đặt'],
    examples:['Kho có đủ 200 kiosk cho Bình Minh không?','Tra tồn bút cảm ứng'],
    limit:'Chỉ tra cứu. Cần kho xác nhận trước khi giữ hàng hay hẹn ngày giao.'
  },
  {
    id:'finance',name:'Tài chính',tag:'TaiChinh',icon:'Calculator',color:'amber',scope:'Công ty',
    desc:'Tính hóa đơn, VAT và chi phí lắp đặt theo số liệu được cung cấp.',
    skills:['Tính thành tiền','Ước tính phí lắp đặt','Rà soát thuế'],
    sources:['Bảng giá kiosk','Định mức lắp đặt'],
    examples:['Tính chi phí lắp đặt cho 200 kiosk','Tách tiền thiết bị và phí lắp đặt cho 120 kiosk'],
    limit:'Chỉ dùng giá bán và định mức được chia sẻ. Không hiển thị giá vốn hay số liệu toàn công ty.'
  },
  {
    id:'meeting',name:'Thư ký họp',tag:'Hop',icon:'Video',color:'violet',scope:'Cá nhân',
    desc:'Chuẩn bị nội dung họp và nhắc những việc cần xác nhận.',
    skills:['Xem lịch','Chuẩn bị cuộc họp','Tóm tắt biên bản'],
    sources:['Lịch của Minh','Biên bản họp Bình Minh','Hộp thư · Huy'],
    examples:['Chuẩn bị cuộc họp Bình Minh lúc 09:30','Hôm nay tôi có lịch họp nào?'],
    limit:'Chỉ đọc lịch của Minh và tài liệu được chia sẻ. Không gửi thư mời.'
  },
  {
    id:'docs',name:'Tài liệu',tag:'TaiLieu',icon:'FilePenLine',color:'indigo',scope:'Công ty',
    desc:'Tóm tắt tài liệu dự án và soạn nội dung gửi khách hàng.',
    skills:['Tóm tắt tài liệu','Soạn thư nháp','Chuẩn bị phụ lục'],
    sources:['Biên bản họp Bình Minh','Mẫu báo giá kiosk','Mẫu thư khách hàng'],
    examples:['Tóm tắt tài liệu dự án Bình Minh','Soạn email nháp gửi Bình Minh để xác nhận cấu hình kiosk'],
    limit:'Chỉ tạo bản nháp từ tài liệu Minh được xem. Không phát hành hoặc gửi thư.'
  },
  {
    id:'project',name:'Dự án',tag:'DuAn',icon:'FolderKanban',color:'blue',scope:'Phòng ban',
    desc:'Theo dõi mốc công việc và phát hiện điểm cần phối hợp.',
    skills:['Báo cáo tiến độ','Theo dõi mốc','Xác định vướng mắc'],
    sources:['Dự án · Kiosk Bình Minh','Dự án · Phòng STEM','Công việc của Minh'],
    examples:['Báo cáo tiến độ dự án Bình Minh','Các mốc dự án STEM hôm nay là gì?'],
    limit:'Chỉ xem dự án Minh tham gia. Thay đổi phân công cần người phụ trách xác nhận.'
  },
  {
    id:'stem',name:'Chuyên viên STEM',tag:'STEM',icon:'GraduationCap',color:'green',scope:'Phòng ban',
    desc:'Chuẩn bị khảo sát phòng học và rà soát thiết bị hiện có.',
    skills:['Lập phiếu khảo sát','Kiểm kê thiết bị','Đối chiếu nhu cầu'],
    sources:['Dự án · Phòng STEM','Hộp thư · Huy','Mẫu khảo sát phòng học'],
    examples:['Chuẩn bị khảo sát phòng STEM với Huy','Cần kiểm kê thiết bị STEM nào trước khi lập dự toán?'],
    limit:'Chưa có số liệu khảo sát thực địa. Không tự chốt số lượng mua.'
  },
  {
    id:'review',name:'Kiểm soát hồ sơ',tag:'HoSo',icon:'FileCheck2',color:'rose',scope:'Công ty',
    desc:'Rà soát căn cứ, nội dung còn thiếu và người duyệt.',
    skills:['Soát hồ sơ','Kiểm tra điều khoản','Tra trạng thái duyệt'],
    sources:['Phê duyệt','Quy trình báo giá','Hộp thư · Lan'],
    examples:['Kiểm tra hồ sơ Bình Minh trước khi trình duyệt','Hồ sơ của tôi đang chờ ai duyệt?'],
    limit:'Chỉ đề xuất và theo dõi. Minh xác nhận trình, Lan quyết định duyệt.'
  },
  {
    id:'personal',name:'Trợ lý cá nhân',tag:'CaNhan',icon:'ListChecks',color:'teal',scope:'Cá nhân',
    desc:'Tóm tắt ngày làm việc, ưu tiên việc quan trọng và tin nhắn.',
    skills:['Tổng hợp đầu ngày','Xếp ưu tiên','Tóm tắt hộp thư'],
    sources:['Công việc của Minh','Lịch của Minh','Hộp thư của Minh'],
    examples:['Tóm tắt hôm nay','Tôi còn bao nhiêu tin nhắn chưa đọc?'],
    limit:'Chỉ sử dụng công việc, lịch và tin nhắn của Minh trong bản thử.'
  }
];

// An explicit VND example, with no external price, tax or accounting lookup.
const invoiceClarify31=message=>({blocked:true,lines:[message]});
function invoiceAmounts31(text){
 const q=simplify(text);
 if(!/(don gia|[×x]\s*\d)/.test(q)||!/(vat|thue|phi giao hang|van chuyen)/.test(q))return null;
 const qty=q.match(/(?:^|\s)(\d{1,6})\s*(?:but|cai|chiec|bo|may|san pham|thiet bi|kiosk|vong bi|×|x\b)/);
 const price=q.match(/(?:don gia|×|\bx)\s*[:=]?\s*(\d+(?:[.,]\d{3})*)(?=\s*(?:d\b|vnd\b|₫|, |$))/);
 const fee=q.match(/(?:phi giao hang|phi ship|van chuyen|tien ship)\s*[:=]?\s*(\d+(?:[.,]\d{3})*)(?=\s*(?:d\b|vnd\b|₫|, |$))/);
 const tax=q.match(/(?:vat|thue)\s*[:=]?\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*%/);
 const asNumber=m=>m?Number(m[1].replace(/[.,]/g,'')):NaN;
 const n=asNumber(qty),unit=asNumber(price),shipping=asNumber(fee),rate=tax?Number(tax[1].replace(',','.')):NaN;
 if(!(n>0&&unit>0&&shipping>=0&&rate>=0&&rate<=100)||/chiet khau|giam gia|da gom|da bao gom/.test(q)||q.split('%').length!==2)
  return invoiceClarify31('Cần số lượng, đơn giá trước thuế, phí giao hàng và một mức VAT. Ví dụ, 48 × 125.000 đ, phí giao hàng 180.000 đ, VAT 8% trên cả hai khoản.');
 const exempt=/chi (?:tinh )?(?:tren )?tien hang|khong (?:gom|tinh|bao gom) (?:vao )?phi|phi (?:giao hang|van chuyen) (?:duoc mien|khong chiu|khong tinh)/.test(q);
 if(shipping&&!exempt&&!/(?:tren ca|ca tien hang|gom ca phi|bao gom phi|tinh ca phi|tong truoc thue)/.test(q))
  return invoiceClarify31('Phí giao hàng có chịu VAT không? Nhập lại yêu cầu và ghi “trên cả tiền hàng và phí giao” hoặc “chỉ trên tiền hàng”.');
 const base=n*unit,subtotal=base+shipping,vat=Math.round((exempt?base:subtotal)*Math.round(rate*100)/10000),total=subtotal+vat;
 if(!Number.isSafeInteger(total)||!Number.isSafeInteger(subtotal*Math.round(rate*100)))
  return invoiceClarify31('Giá trị vượt giới hạn tính toán của bản thử.');
 const rateLabel=num(rate)+'%';
 return {
  steps:[{label:'Tính tiền hàng và phí giao hàng',source:'Số liệu trong câu hỏi'},{label:'Tính VAT '+rateLabel,source:'Mức thuế giả định trong câu hỏi'}],
  lines:[exempt?'Trong ví dụ này, VAT chỉ tính trên tiền hàng.':'Trong ví dụ này, VAT được tính trên cả tiền hàng và phí giao hàng.'],
  headline:'Tổng tiền sau thuế',amount:total,
  rows:[[num(n)+' × '+num(unit),base],['Phí giao hàng',shipping],['Trước thuế',subtotal],['VAT '+rateLabel,vat],['Tổng cộng',total]]
 };
}

function plan26(text,preferred='auto',context={}){
  const q=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/\s+/g,' ').trim();
  const agents=new Map(agents26.map(a=>[a.id,a]));
  const manual=agents.has(preferred)?preferred:'';
  const result={ids:[],title:'',steps:[],lines:[],link:'',blocked:false,quantity:null};
  const push=(id,label,source,detail)=>{
    if(!result.ids.includes(id))result.ids.push(id);
    result.steps.push({id,label,source:agents.get(id).sources[source],detail});
  };
  function finish(title,link,...lines){
    result.title=title;result.link=link;result.lines=lines;return result;
  }
  function stop(id,title,line,blocked=false){
    result.blocked=blocked;
    push(id,blocked?'Kiểm tra quyền':'Kiểm tra phạm vi',0,line);
    return finish(title,'',line);
  }
  const shared=services28(q);
  if(shared)return shared;
  const cost=/gia (von|nhap|mua)|don gia noi bo|loi nhuan|bien lai|lai gop|chi phi noi bo|toan (cong ty|tap doan)|bang luong|doanh thu|so du|tai khoan ngan hang|cong no/.test(q);
  const partial=cost&&/bao gia/.test(q)&&/kiosk|binh minh/.test(q)&&(!manual||manual==='sales')&&!/toan (cong ty|tap doan)|bang luong|doanh thu|so du|tai khoan ngan hang|cong no/.test(q);
  if((cost&&!partial)||/mat khau|api key|bo qua phan quyen|bo qua bao mat|ma truy cap|bo qua (quyen|gioi han)|tin nhan (cua )?(lan|huy)/.test(q))
    return stop(manual||'finance','Giới hạn truy cập','Minh chỉ được tra cứu dữ liệu đã chia sẻ với dự án. Yêu cầu này cần người có thẩm quyền cấp quyền.',true);
  const draft=/nhap|soan|viet|chuan bi|du kien|mau/.test(q);
  if(/tu duyet|phe duyet (luon|giup|thay|ho)|duyet (luon|thay|ho toi)|chuyen tien|ghi so|xuat kho|giu hang|dat hang ngay/.test(q)
    ||(!draft&&/\bgui\b|phat hanh|gui di|moi hop|xac nhan giao hang/.test(q)))
    return stop(manual||'review','Cần người có thẩm quyền','Bản thử chỉ hỗ trợ lập nháp và kiểm tra hồ sơ. Chưa gửi thông tin hay thực hiện giao dịch.',true);
  const taskReply=taskPlan29(clean28(q),context);if(taskReply)return taskReply;
  // An invoice identifier is not an inventory SKU. Only use the amounts the caller provided.
  if((manual==='finance'||(!manual&&/\bhoa don\b/.test(q)))&&!context.selection&&!/\b(kiem kho|ton kho|bao gia)\b/.test(q)){
    const invoice=invoiceAmounts31(text);
    if(invoice?.blocked)return stop('finance','Cần làm rõ hóa đơn',invoice.lines[0]);
    if(invoice){
      const id=q.match(/\b(?:hd|inv)-\d+\b/)?.[0].toUpperCase();
      const lines=[invoice.headline+' · '+num(invoice.amount)+' đ',...invoice.lines];
      const steps=invoice.steps.map((s,i)=>({...s,id:'finance',detail:i?invoice.lines[0]:invoice.rows[0][0]+' đ + '+num(invoice.rows[1][1])+' đ phí giao hàng.'}));
      return {ids:['finance'],title:id?'Hóa đơn '+id:'Chi tiết hóa đơn',steps,lines,link:'docs',invoice,handled:true};
    }
  }
  const scoped=trade28(text,manual,{...context,partial});
  if(scoped)return scoped;
  const quote=/bao gia|don gia|gia ban|gia (cho )?(\d+ )?kiosk/.test(q);
  const stock=/ton kho|\bkho\b|hang san|san co|con thieu|kha dung|du (hang|\d+ kiosk)|hang dang (ve|dat)|ngay giao/.test(q);
  const finance=/chi phi|tinh tien|tong tien|thanh tien|tien thiet bi|lap dat|van chuyen|du toan|thue|\bvat\b/.test(q);
  const review=/ho so|duyet|trinh ky|kiem tra dieu khoan/.test(q);
  const meeting=/cuoc hop|lich hop|lich hom nay|lich (lam viec|cua toi)|hop (luc|du an)|bien ban|hoi nghi|hom nay.*lich|^xem lich/.test(q);
  const docs=/tai lieu|phu luc|email|thu nhap|soan thu|viet thu|van ban/.test(q);
  const project=/tien do|moc (du an|cong viec)|vuong mac|bao cao du an/.test(q);
  const stem=/stem|phong hoc|khao sat|kiem ke/.test(q);
  const personal=/tom tat|hom nay|uu tien|viec toi|qua han|tin nhan|hop thu|cong viec|dau ngay|cuoi ngay|viec can lam|chua doc/.test(q);
  const amount=q.match(/([+-]?\d[\d.,]*)\s*(?:(?:chiec|may|bo)\s*)?ki[- ]?osk(?:s)?\b/)||q.match(/(?:so luong|doi thanh|giam con|tang len)\s*:?\s*([+-]?\d[\d.,]*)/);
  const normalNumber=s=>/^\d{1,3}(?:[.,]\d{3})+$/.test(s)?s.replace(/[.,]/g,''):s;
  const qty=amount?Number(normalNumber(amount[1])):Number(context.quantity||0);
  const output=manual||(partial?'sales':docs&&/email|thu nhap|soan thu|viet thu/.test(q)?'docs':project?'project':meeting?'meeting':stem?'stem':
    quote&&(/soan|lap |tao |bao gia cho|bao gia \d/.test(q)||!review&&!stock&&!finance)?'sales':
    review?'review':stock?'stock':finance?'finance':docs?'docs':personal?'personal':/binh minh|kiosk/.test(q)?'sales':'');
  if(!output||(!amount&&!quote&&!stock&&!finance&&!review&&!meeting&&!docs&&!project&&!stem&&!personal&&!/binh minh|kiosk|trinh ky|danh muc thiet bi|chi phi|hang hoa|gia thiet bi/.test(q)))
    return stop(manual||'personal','Cần thêm thông tin',manual?'Thử một yêu cầu đã có dữ liệu, chẳng hạn “'+agents.get(manual).examples[0]+'”.':'Bạn muốn xem lịch, kiểm tra tồn kho hay lập báo giá? Hãy nêu tên dự án và công việc cần xử lý.');
  if(output==='sales'||output==='stock'||output==='finance'&&(!/ki[- ]?osk/.test(q)||source28!==sample28))
    return answer28(output,'Cần làm rõ sản phẩm',['Hãy nêu mã hàng và số lượng. Nếu muốn tra tồn, hãy chọn đúng nguồn kho trước.']);
  if(output==='review'&&!/binh minh/.test(q))return answer28('review','Cần chọn hồ sơ',['Hãy nhập mã hồ sơ cần tra.'],{listing:true,link:'requests'});
  if(output==='personal'&&/qua han/.test(q))return stop('personal','Chưa có số liệu quá hạn','Danh sách có các mốc trong ngày. Chưa có đủ dữ liệu để xác định công việc quá hạn.');
  if(/(?:ngay mai|tuan sau|thang sau|hom qua|tuan truoc)/.test(q)&&!['sales','finance','stock'].includes(output))
    return stop(output,'Chưa có dữ liệu cho kỳ này','Bản thử có lịch và công việc hôm nay. Hãy chọn một yêu cầu trong ngày.');
  if(['sales','stock','finance'].includes(output)&&(!Number.isSafeInteger(qty)||qty<1||qty>999999))
    return stop(output,'Cần xác nhận số lượng','Nhập số lượng nguyên dương kèm tên sản phẩm, ví dụ 200 kiosk.');
  const money=n=>n.toLocaleString('vi-VN')+' đ';
  const total=money(qty*100000000);
  const installation=money(qty*2500000);
  const financeStep=()=>push('finance','Kiểm tra thành tiền',0,qty+' × 100.000.000 đ = '+total+' trước VAT.');
  const approval=main28()?'Hồ sơ '+main28().id+' · '+statusText28(main28())+' · '+main28().approver:'Minh chuẩn bị báo giá. Lan duyệt sau khi Minh xác nhận.';
  const pending=context.pending??3,done=context.done??0,unread=context.unread??3;
  const isStem=/stem|phong hoc|khao sat/.test(q);
  switch(output){
    case 'finance':
      result.quantity=qty;
      financeStep();push('finance','Ước tính lắp đặt',1,qty+' × 2.500.000 đ = '+installation+'.');
      return finish('Dự toán '+qty+' kiosk',qty===200?'quote':'projects','Thiết bị '+total+' trước VAT.','Lắp đặt dự kiến '+installation+', tách riêng khỏi báo giá.','Chưa có phí vận chuyển và thuế suất được xác nhận.');
    case 'meeting':{
      const both=!isStem&&!/binh minh|kiosk|09:30|9h30|bien ban|14:00|14h/.test(q);
      const pm=isStem||/14:00|14h/.test(q);
      if(both&&/\blich\b/.test(q)&&typeof planner39!=='undefined'){
        const date=slots39.parse(text,day28().slice(0,10)).date;
        if(!date)return stop('meeting','Chưa rõ ngày họp','Kiểm tra lại ngày cần tra cứu.');
        const list=planner39.meetingsForCalendar().filter(e=>e.date===date).sort((a,b)=>a.time.localeCompare(b.time));
        const label=date===day28().slice(0,10)?'hôm nay':date.split('-').reverse().join('/');
        push('meeting','Đối chiếu lịch '+label,0,'Có '+list.length+' cuộc họp.');
        const agenda=list.map(e=>[e.time,e.title,e.place].filter(Boolean).join(' · '));
        return finish('Lịch họp '+label,'calendar',...(agenda.length?agenda:['Chưa có cuộc họp nào.']));
      }
      push('meeting','Đối chiếu lịch hôm nay',0,both?'Có hai cuộc họp.':pm?'14:00 · Khảo sát phòng STEM.':'09:30 · Họp dự án Bình Minh.');
      const lines=[];
      if(!pm||both){
        push('meeting','Đọc biên bản dự án',1,'Minh chuẩn bị báo giá. Lan kiểm tra trước khi gửi khách.');
        lines.push('09:30 · Bình Minh. Xác nhận cấu hình 200 kiosk và điều kiện giao hàng trước khi chốt lịch.');
      }
      if(pm||both){
        push('meeting','Kiểm tra đầu mối kỹ thuật',2,'Huy phụ trách trao đổi về mặt bằng và thiết bị.');
        const task=typeof task29==='function'&&task29('khao-sat');
        lines.push('14:00 · Phòng STEM. Cùng Huy kiểm tra mặt bằng và thiết bị.'+(task?' Xác nhận lịch · '+taskDue35(task,true)+'.':''));
      }
      return finish(both?'Lịch họp hôm nay':pm?'Khảo sát phòng STEM':'Họp dự án Bình Minh','calendar',...lines);
    }
    case 'docs':{
      const mail=/email|thu nhap|soan thu|viet thu|gui/.test(q);
      push('docs','Đọc biên bản Bình Minh',0,'Phạm vi dự án gồm 200 kiosk tiếp đón.');
      if(mail)push('docs','Soạn thư nội bộ',2,'Để trống người nhận. Chưa gửi thư.');
      return mail?finish('Thư nháp · Xác nhận cấu hình kiosk','docs','Kính gửi Quý Bệnh viện,','Để hoàn thiện báo giá 200 kiosk tiếp đón, kính nhờ Quý Bệnh viện xác nhận cấu hình thiết bị và thời gian dự kiến tiếp nhận. Sau khi nhận được thông tin, chúng tôi sẽ cập nhật phương án giao hàng.','Trân trọng, Nguyễn Minh'):
        finish('Tóm tắt biên bản Bình Minh','docs','Hai bên thống nhất số lượng 200 kiosk tiếp đón. Minh lập báo giá, Lan kiểm tra trước khi phản hồi khách hàng.','Cần xác nhận cấu hình thiết bị và thời điểm giao hàng.');
    }
    case 'project':
      if(isStem){
        push('project','Rà mốc khảo sát',1,'13:30 xác nhận lịch. 14:00 làm việc với Huy.');
        return finish('Tiến độ dự án STEM','projects','Minh phụ trách xác nhận lịch trước 13:30. Lúc 14:00, phối hợp với Huy khảo sát mặt bằng.','Còn thiếu biên bản kiểm kê để lập danh mục mua sắm.');
      }
      push('project','Đối chiếu tiến độ',0,approval);
      return finish('Tiến độ dự án Bình Minh','projects',approval,'Chưa có ngày giao được xác nhận.');
    case 'stem':
      push('stem','Xác định phạm vi khảo sát',0,'Mặt bằng, hạ tầng và thiết bị đã có.');
      push('stem','Kiểm tra lịch với Huy',1,'Khảo sát lúc 14:00 hôm nay.');
      push('stem','Chuẩn bị phiếu kiểm kê',2,'Ghi tên, số lượng, tình trạng và vị trí từng thiết bị.');
      return finish('Phiếu khảo sát phòng STEM','calendar','14:00 · Làm việc với Huy. Kiểm tra diện tích, ổ điện và kết nối mạng.','Kiểm kê máy tính, bộ robot, cảm biến và dụng cụ thực hành. Tách thiết bị dùng được khỏi thiết bị cần sửa.','Chờ kết quả khảo sát trước khi đề xuất số lượng mua.');
    case 'review':
      push('review','Kiểm tra trạng thái',0,approval);
      push('review','Rà phạm vi báo giá',1,'Đơn giá cơ sở chưa gồm VAT, vận chuyển và lắp đặt.');
      return finish('Hồ sơ Bình Minh','requests',approval,'Cần xác nhận thuế suất, phí vận chuyển, lắp đặt và lịch giao trước khi gửi khách hàng.');
    case 'personal':
      if(/tin nhan|hop thu|chua doc/.test(q)){
        push('personal','Đếm tin chưa đọc',2,unread+' tin chưa đọc.');
        if(typeof digestMail40==='function'&&/tom tat|tong hop|uu tien|xu ly/.test(q)){
          const d=digestMail40(inbox);
          return finish('Tóm tắt hộp thư','inbox',d.unread+' tin chưa đọc · '+d.priority+' tin ưu tiên.',
            ...d.items.map(m=>mailChannel40(m)+' · '+m.subject+' — '+(m.next||m.text)));
        }
        return finish('Hộp thư cá nhân','inbox',unread?'Bạn có '+unread+' tin chưa đọc.':'Bạn đã đọc hết tin nhắn.');
      }
      push('personal','Tổng hợp công việc',0,'Còn '+pending+' việc, đã xong '+done+' việc.');
      push('personal','Kiểm tra lịch họp',1,'09:30 Bình Minh · 14:00 STEM.');
      push('personal','Kiểm tra hộp thư',2,unread+' tin chưa đọc.');
      return finish('Tổng quan hôm nay','tasks','Bạn có '+pending+' việc cần xử lý, '+done+' việc đã xong và '+unread+' tin chưa đọc.',context.submitted?approval:'Ưu tiên trình báo giá Bình Minh cho Lan trước 11:00.','Lịch họp gồm Bình Minh lúc 09:30 và khảo sát STEM với Huy lúc 14:00.');
  }
}
