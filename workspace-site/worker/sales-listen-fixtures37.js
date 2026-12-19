// A fixed 10:00 snapshot. Messages are excerpts, volume counts all received
// messages for the past 24 hours. No account or remote service is involved.
const listeningRows37=(()=>{
 const rows=[];
 const clock=age=>{
  const day=Math.floor((age+839)/1440);
  const minutes=600-age+day*1440;
  const two=n=>String(n).padStart(2,'0');
  return (day===0?'':day===1?'Hôm qua ':day+' ngày trước ')+two(Math.floor(minutes/60))+':'+two(minutes%60);
 };
 function add(id,channel,name,topic,age,volume,summary,excerpt,flags={}){
  const {action='',owner='',due='',priority='normal',promise='',promiseDue='',promiseText='',opportunity=false,waiting=false,missing=false}=flags;
  const messages=excerpt.map(([who,text,offset],i)=>[clock(age+(offset??(excerpt.length-1-i)*4)),who,text]);
  // Explicit delivery identities for the offline fixture, independent of display labels.
  const account=channel==='zalo'?(['stem-school','stem-bn','customer-demo','bm-training','stem-service'].includes(id)?'oa':'personal'):'';
  rows.push({id,channel,account,name,topic,summary,action,owner,due,priority,promise,promiseDue,promiseText,opportunity,waiting,age,volume,missing,messages});
 }
 const bm='Kiosk Bình Minh',stem='STEM Quảng Ninh',sales='Kinh doanh DEMO',partner='Đối tác phân phối';
 add('binh-minh','zalo',bm,bm,45,125,
  'Khách cần báo giá 50 kiosk đợt đầu trong tổng số 200. Minh hẹn phản hồi trước 14:00.',[
   ['Anh Hải','Minh báo giá giúp anh 200 kiosk cho Bình Minh nhé.',45],
   ['Minh','Dạ, trước 14 giờ em gửi anh.',40],
   ['Anh Hải','Đợt đầu báo trước 50 chiếc thôi em nhé. 150 chiếc còn lại để sau.',5],
   ['Minh','Dạ, em làm báo giá đợt đầu cho 50 kiosk.']
  ],{action:'Trình Lan báo giá 50 kiosk',owner:'Minh',due:'11:00',promiseDue:'14:00',promiseText:'Phản hồi anh Hải về báo giá đợt đầu',priority:'urgent',promise:'mine',opportunity:true,waiting:true});
 add('thh-sales','viber','DEMO · Ban kinh doanh',sales,9,86,
  'Lan cần số liệu từng vùng để chốt kế hoạch kinh doanh 2027. Còn thiếu miền Bắc.',[
   ['Lan','Chị đã nhận số miền Nam và miền Trung. Miền Bắc còn thiếu phần dự án chuyển tiếp.'],
   ['Minh','Em sẽ tổng hợp và gửi chị bảng miền Bắc trước 10:30 để chốt kế hoạch 2027.']
  ],{action:'Gửi Lan bảng doanh thu miền Bắc',owner:'Minh',due:'10:30',priority:'urgent',promise:'mine'});
 add('distribution','whatsapp','Nhà phân phối Singapore',partner,7,49,
  'Đối tác cần giá đại lý cho 30 màn hình 75 inch trước cuộc họp lúc 11:30.',[
   ['Mai','Đối tác đã xác nhận màn hình 75 inch, giao một đợt tại Singapore.'],
   ['Ken','Minh gửi giúp giá đại lý cho 30 màn hình trước 11:30 được không?']
  ],{action:'Phản hồi giá đại lý cho 30 màn hình',owner:'Minh',due:'11:30',priority:'urgent',opportunity:true,waiting:true});
 add('stem-design','teams','MobiFone · Hồ sơ 5 trường',stem,15,114,
  'Năm trường ở Quảng Ninh đã xác nhận mặt bằng. Bảng thiết bị còn hai dòng trùng.',[
   ['Hà','Đủ mặt bằng cả 5 trường rồi. Dòng 21 và 36 đang tính bộ phát Wi-Fi hai lần.'],
   ['Huy','Tôi sẽ gửi Minh danh mục đã sửa trước 10:45 để trình MobiFone.']
  ],{action:'Gửi Minh danh mục thiết bị đã sửa',owner:'Huy',due:'10:45',priority:'urgent',promise:'other'});
 add('an-phuc','messenger','Thiết bị trường An Phúc','STEM An Phúc',5,23,
  'Trường hỏi giá 10 bút cảm ứng. Cần xác nhận loại màn hình trước khi chọn mã hàng.',[
   ['Cô Ánh','Trường cần 10 bút cảm ứng cho lớp học mới.'],
   ['Cô Ánh','Minh báo giá trước 11:00 được không? Cô chưa rõ mã bút.']
  ],{action:'Hỏi trường đang dùng thiết bị nào',owner:'Minh',due:'11:00',priority:'urgent',opportunity:true,waiting:true});
 add('delivery','telegram','Điều phối xe miền Bắc','Giao hàng Bắc Ninh',12,48,
  'Xe giao màn hình tới muộn 90 phút. Điểm nhận yêu cầu cập nhật giờ bàn giao.',[
   ['Vũ','Xe số 2 đang kẹt ở đường vào kho, dự kiến trễ 90 phút.'],
   ['Thảo','Huy báo lại giúp trường giờ xe đến trước 10:20 nhé. Họ đã hỏi lần hai rồi.']
  ],{action:'Báo lại giờ xe đến cho trường',owner:'Huy',due:'10:20',priority:'urgent',waiting:true});
 add('thh-cost','zalo','DEMO · Kế toán dự án',sales,18,42,
  'Hai hồ sơ thanh toán đang thiếu biên bản nghiệm thu bản ký. Kế toán chốt lúc 11:00.',[
   ['Thư','Hai bộ hồ sơ tháng này đều thiếu bản ký nghiệm thu. Kế toán chốt lúc 11:00.'],
   ['Minh','Mình sẽ gửi lại hai bản ký cho Thư trước 10:40.']
  ],{action:'Bổ sung hai biên bản đã ký',owner:'Minh',due:'10:40',priority:'urgent',promise:'mine'});
 add('stem-saokhue','viber','THCS Sao Khuê · Khảo sát',stem,24,61,
  'Nhà trường đã có máy chiếu. Cần điều chỉnh báo giá phòng STEM trước cuộc họp trưa.',[
   ['Cô Thu','Trường có sẵn máy chiếu và màn chiếu rồi.'],
   ['Cô Thu','Minh gửi cô báo giá đã bỏ hai thiết bị đó trước 11:30 nhé.']
  ],{action:'Cập nhật báo giá phòng STEM',owner:'Minh',due:'11:30',priority:'urgent',opportunity:true,waiting:true});
 add('bm-install','whatsapp','Bình Minh · Đội lắp đặt',bm,29,66,
  'Đội triển khai dự kiến lắp 10 kiosk mỗi ngày. Chưa có xác nhận giờ vào viện.',[
   ['Khoa','Nếu có đủ mặt bằng, mỗi ngày bên mình lắp được 10 máy.'],
   ['Hùng','Để anh hỏi lại giờ vào viện rồi báo Minh trước 15:00.']
  ],{action:'Xác nhận khung giờ vào viện',owner:'Hùng',due:'15:00',priority:'watch',promise:'other'});
 add('stem-school','zalo','Tiểu học Hải Minh',stem,33,98,
  'Trường đề nghị giữ thiết bị hiện có và tách chi phí học liệu cho năm đầu.',[
   ['Cô Liên','Mình giữ lại các bộ robot trường đang dùng nhé.'],
   ['Minh','Em sẽ tách chi phí học liệu năm đầu và gửi cô bản dự toán trước 16:00.']
  ],{action:'Gửi dự toán có dòng học liệu riêng',owner:'Minh',due:'16:00',priority:'watch',promise:'mine',opportunity:true});
 add('thh-bids','teams','DEMO · Đấu thầu',sales,38,35,
  'Hồ sơ năng lực đã cập nhật. Phòng dự án còn chờ Lan xác nhận danh sách hợp đồng.',[
   ['Hà','Đã thay bản hồ sơ năng lực tháng này trong thư mục chung.'],
   ['Hà','Chị Lan xác nhận giúp em ba hợp đồng tương tự trước 15:30 được không?']
  ],{action:'Xác nhận ba hợp đồng tương tự',owner:'Lan',due:'15:30',priority:'watch',waiting:true});
 add('bm-stock','viber','Kho Hà Nội · Bình Minh',bm,37,64,
  'Kho còn 160 kiosk KS-200, đủ 50 chiếc đợt đầu. Lịch về của 40 chiếc đang đặt chưa chốt.',[
   ['Minh','Kho có đủ 50 kiosk cho đợt đầu Bình Minh chưa?'],
   ['Hạnh','Còn 160 KS-200, đủ đợt đầu. 40 chiếc đang đặt vẫn chưa có lịch về.'],
   ['Hạnh','Chị sẽ hỏi nhà cung cấp và báo lại lịch về cho em lúc 16:30.']
  ],{action:'Báo Minh lịch về của 40 kiosk',owner:'Hạnh',due:'16:30',priority:'watch',promise:'other'});
 add('hoa-an','messenger','Tiểu học Hòa An','Máy tính bảng Hòa An',54,32,
  'Trường hỏi phụ kiện đi kèm máy tính bảng. Hồ sơ báo giá vẫn chờ phê duyệt nội bộ.',[
   ['Minh','Bản báo giá máy tính bảng đang trình chị Lan duyệt.'],
   ['Thầy Tâm','Trong giá máy đã có bao da và bút chưa em?']
  ],{action:'Đối chiếu phụ kiện với cấu hình đã trình',owner:'Minh',priority:'watch',waiting:true});
 add('partner-mou','whatsapp','Đối tác Ấn Độ · Hợp tác',partner,61,26,
  'Hai bên thống nhất phạm vi bảo hành. Đối tác sẽ chuyển bản sửa thỏa thuận chiều nay.',[
   ['Lan','Đã thống nhất thời hạn bảo hành 12 tháng cho lô đầu.'],
   ['Ravi','Tôi sẽ gửi bản thỏa thuận có điều khoản sửa lúc 15:00 giờ Việt Nam.']
  ],{action:'Gửi lại thỏa thuận bảo hành',owner:'Ravi',due:'15:00',promise:'other'});
 add('stem-bn','zalo','Bắc Ninh · Phòng học số','Giao hàng Bắc Ninh',69,58,
  'Trường muốn bổ sung 2 màn hình tương tác ngoài lô đang giao, cần báo giá riêng.',[
   ['Cô Trang','Lô đang giao vẫn nhận như kế hoạch.'],
   ['Cô Trang','Cho trường xin thêm báo giá riêng hai màn hình tương tác cho khối 8 nhé Minh.']
  ],{action:'Xác nhận kích thước hai màn hình',owner:'Minh',priority:'watch',opportunity:true,waiting:true});
 add('stem-lab','telegram','STEM · Thử bộ cảm biến',stem,71,44,
  'Đã đọc được dữ liệu nhiệt độ và độ ẩm. Nhóm kỹ thuật tiếp tục kiểm tra cảm biến CO₂.',[
   ['Nam','Hai kênh nhiệt độ và độ ẩm đều lên dữ liệu trên máy tính.'],
   ['Huy','Tôi sẽ thử nốt cảm biến CO₂ và gửi kết quả cho Minh trước 17:00.']
  ],{action:'Gửi kết quả thử cảm biến CO₂',owner:'Huy',due:'17:00',promise:'other'});
 add('customer-demo','zalo','Bệnh viện · Phòng khám mới','Kiosk phòng khám',80,34,
  'Phòng khám cần xem thử kiosk đăng ký khám. Chờ xác nhận lịch trình diễn tuần tới.',[
   ['Chị An','Bên chị muốn xem thao tác đăng ký khám bằng kiosk trước khi chọn cấu hình.'],
   ['Minh','Em sẽ gửi chị hai khung giờ trình diễn tuần tới trước 16:30 hôm nay.']
  ],{action:'Gửi hai lựa chọn lịch trình diễn',owner:'Minh',due:'16:30',promise:'mine',opportunity:true,priority:'watch'});
 add('thh-review','teams','DEMO · Họp giao ban',sales,84,27,
  'Giao ban chiều nay chuyển sang 15:00. Mỗi vùng trình bày ba cơ hội có thể chốt.',[
   ['Lan','Giao ban hôm nay chuyển từ 14:30 sang 15:00. Các vùng chọn ba cơ hội gần chốt nhất.'],
   ['Minh','Em sẽ gửi ba cơ hội miền Bắc để chị xem trước 14:30.']
  ],{action:'Gửi ba cơ hội miền Bắc',owner:'Minh',due:'14:30',promise:'mine'});
 add('partner-shipping','viber','Đối tác · Vận chuyển mẫu',partner,93,17,
  'Tin cuối ghi nhận bên vận chuyển đã nhận 3 kiện mẫu. Chưa có cập nhật về mã vận đơn.',[
   ['Đức','Kho đã bàn giao ba kiện mẫu cho đơn vị vận chuyển.'],
   ['Mai','Trên phiếu hẹn chưa thấy mã vận đơn.']
  ],{missing:true});
 add('bm-training','zalo','Bình Minh · Hướng dẫn sử dụng',bm,96,51,
  'Tổ tiếp đón đã chọn hai ca tập huấn. Mỗi ca thực hành trên 5 máy mẫu.',[
   ['Hà','Tổ tiếp đón đăng ký hai ca để không gián đoạn quầy.'],
   ['Khoa','Đã bố trí 5 máy thực hành cho mỗi ca.']
  ]);
 add('partner-quality','whatsapp','Đối tác · Tiêu chuẩn đóng gói',partner,99,33,
  'Hai bên thống nhất nhãn song ngữ và lớp đệm cho lô thiết bị đầu tiên.',[
   ['Mai','Mẫu nhãn tiếng Việt và tiếng Anh đã gửi nhà máy.'],
   ['Ken','Nhà máy đã xác nhận nhãn song ngữ và lớp đệm chống va đập cho lô đầu.']
  ]);
 add('stem-install','messenger','Quảng Ninh · Bàn giao phòng',stem,104,29,
  'Trường xác nhận phòng thực hành đã có nguồn điện và mạng. Đội thi công đã nhận ảnh.',[
   ['Thầy Đức','Phòng thực hành đã kéo điện và mạng xong. Thầy gửi ảnh nhé.'],
   ['Huy','Em nhận đủ ảnh rồi ạ.']
  ]);
 add('thh-contract','zalo','DEMO · Hợp đồng khung',sales,113,19,
  'Bộ phận pháp chế đã chốt biểu mẫu hợp đồng. Phụ lục đơn giá mới đang được rà lại.',[
   ['Hà','Mẫu hợp đồng khung đã chốt với pháp chế sáng nay.'],
   ['Thư','Chị sẽ đối chiếu và gửi Minh phụ lục đơn giá mới trước 17:00.']
  ],{action:'Gửi phụ lục đơn giá đã đối chiếu',owner:'Thư',due:'17:00',promise:'other'});
 add('stem-service','zalo','STEM · Bảo hành vùng Đông Bắc',stem,121,14,
  'Lần cập nhật cuối có hai yêu cầu đổi dây nguồn. Chưa nhận được thông tin mới từ kho.',[
   ['Lộc','Có hai trường cần đổi dây nguồn cho bộ thực hành.'],
   ['Nam','Mình đã chuyển danh sách cho kho vùng Đông Bắc.']
  ],{missing:true});

 // Each location has six distinct working groups. Shared topic names allow
 // a single question to retrieve evidence from independent channels.
 const projects=[
  ['Phòng học số An Hòa','An Hòa','màn hình tương tác',2,'phòng đa năng'],
  ['STEM Tuyên Quang','Tuyên Quang','bộ thực hành điện',18,'phòng công nghệ'],
  ['Lab ngoại ngữ Sơn La','Sơn La','tai nghe',32,'phòng ngoại ngữ'],
  ['Hạ tầng y tế Quận 7','Quận 7','máy quét mã',8,'quầy đăng ký'],
  ['Thư viện số Hải Phòng','Hải Phòng','máy tính bảng',24,'phòng đọc'],
  ['Sảnh tiếp đón Hà Nam','Hà Nam','máy in số',4,'sảnh chính'],
  ['Phòng máy Thái Nguyên','Thái Nguyên','máy tính',36,'phòng tin học'],
  ['Đào tạo số Đà Nẵng','Đà Nẵng','bộ hội nghị',3,'phòng họp'],
  ['STEM Bắc Giang','Bắc Giang','bộ robot',12,'phòng STEM'],
  ['Lớp học thông minh Huế','Huế','máy chiếu',6,'khu lớp học'],
  ['Số hóa kho Bình Dương','Bình Dương','đầu đọc mã vạch',16,'kho trung tâm'],
  ['Dịch vụ công Hạ Long','Hạ Long','kiosk tra cứu',3,'bộ phận một cửa'],
  ['Thực hành Vật lý Hà Nội','Hà Nội','bộ đo lực',14,'phòng Vật lý'],
  ['Phòng xét nghiệm Cần Thơ','Cần Thơ','máy in tem',7,'quầy lấy mẫu'],
  ['Trường học số Tây Ninh','Tây Ninh','camera lớp học',9,'dãy nhà A'],
  ['Trung tâm học liệu Vinh','Vinh','máy quét tài liệu',5,'phòng tư liệu'],
  ['Hạ tầng mạng Đồng Nai','Đồng Nai','bộ phát Wi-Fi',21,'khu hành chính'],
  ['Hội trường Quy Nhơn','Quy Nhơn','micro không dây',8,'hội trường'],
  ['Đào tạo nghề Vũng Tàu','Vũng Tàu','bộ điều khiển',15,'xưởng thực hành'],
  ['Lớp học số Đà Lạt','Đà Lạt','bảng điện tử',4,'khu giảng đường'],
  ['Thư viện trường Nha Trang','Nha Trang','máy đọc sách',20,'khu tự học']
 ];
 const channels=['zalo','viber','whatsapp','messenger','telegram','teams'];
 const names=['An','Bình','Hà','Khoa','Linh','Sơn','Thảo','Trang','Nam','Uyên','Duy','Quân','Huy','Nga'];
 const teams=['Mặt bằng','Kho vận','Lắp đặt','Hồ sơ','Bàn giao','Hướng dẫn'];
 // The first two options are informational. The third covers an outstanding action.
 function subjects(place,item,n,room){
  const batch=n+' '+item;
  return [
   [
    ['Đã đo lối vào '+room+'. Thiết bị có thể chuyển nguyên kiện.','Lối vào '+room+' đã đo lại chưa?','Đã đo, đủ rộng để đưa nguyên kiện '+item+' vào.'],
    ['Đã nhận sơ đồ '+room+' và ảnh vị trí đặt '+item+'.','Mình gửi sơ đồ '+room+' kèm ảnh vị trí đặt '+item+'.','Đội khảo sát đã nhận đủ hai phần.'],
    ['Còn thiếu ảnh ổ điện ở '+room+' để hoàn thiện sơ đồ.','Mình đã đánh dấu các vị trí đặt '+item+'.','Nhờ chụp thêm ổ điện ở '+room+' để chốt sơ đồ.','Bổ sung ảnh ổ điện']
   ],[
    ['Kho đã tập kết đủ '+batch+' cho '+place+'.','Lô '+item+' của '+place+' còn thiếu gì không?','Kho đã kiểm đủ '+batch+', không thiếu phụ kiện.'],
    ['Lô '+batch+' đã được chia kiện theo vị trí lắp.','Cho mình xin trạng thái lô '+batch+' nhé.','Các kiện đã dán nhãn theo vị trí lắp ở '+place+'.'],
    ['Cần kiểm lại số sê-ri trước khi xuất '+batch+'.','Phiếu xuất kho đã có đủ '+batch+'.','Nhờ so lại số sê-ri với tem ngoài thùng trước khi xuất.','Đối chiếu danh sách sê-ri']
   ],[
    ['Đã hoàn thành đi dây tại '+room+'. Đường dây được đánh số ở cả hai đầu.','Đội thi công đã xong phần dây cho '+item+' ở '+room+'.','Mình kiểm rồi, hai đầu dây đều có số.'],
    ['Đã chạy thử '+batch+' tại '+room+'. Kết quả đạt yêu cầu.','Bắt đầu chạy thử '+batch+' ở '+room+' nhé.','Đã chạy xong và ghi nhận tất cả đều đạt.'],
    ['Sơ đồ lắp '+item+' đã đổi theo vị trí bàn tại '+room+'.','Vị trí bàn ở '+room+' đã thay đổi sau khảo sát.','Nhờ gửi đội thi công sơ đồ lắp '+item+' theo vị trí mới.','Gửi sơ đồ lắp đặt mới']
   ],[
    ['Phụ lục '+batch+' đã có đủ chữ ký hai bên.','Bên '+place+' vừa gửi lại phụ lục '+batch+'.','Đã kiểm tra đủ chữ ký và lưu vào hồ sơ.'],
    ['Biên bản khảo sát đã bổ sung tên '+room+' theo yêu cầu của đơn vị.','Đơn vị muốn ghi rõ tên phòng trong biên bản khảo sát.','Mình đã bổ sung tên '+room+' và lưu bản mới.'],
    ['Cần bổ sung danh sách phụ kiện đi kèm '+item+' vào phụ lục.','Phụ lục mới có '+batch+' nhưng chưa thấy phụ kiện.','Nhờ bổ sung danh sách phụ kiện trước khi chuyển phòng dự án.','Cập nhật phụ lục thiết bị']
   ],[
    ['Đã bàn giao '+batch+'. Đại diện '+place+' ký nhận tại chỗ.','Tổ bàn giao xác nhận đã chuyển đủ '+batch+'.','Đại diện '+place+' đã ký phiếu nhận tại chỗ.'],
    ['Đơn vị nhận '+item+' đã xác nhận cách đăng ký bảo hành.','Đã gửi hướng dẫn đăng ký bảo hành '+item+' cho bên '+place+'.','Đơn vị xác nhận đã nhận và làm theo được.'],
    ['Đơn vị đề nghị thêm đầu mối hỗ trợ '+item+' vào biên bản bàn giao.','Biên bản bàn giao '+batch+' đã điền xong.','Nhờ ghi thêm đầu mối hỗ trợ khi phát sinh sự cố.','Bổ sung đầu mối hỗ trợ']
   ],[
    ['Đã gửi tài liệu sử dụng '+item+' và video hướng dẫn cho '+place+'.','Đã gửi file hướng dẫn sử dụng '+item+'.','Bên '+place+' nhận đủ tài liệu và video rồi.'],
    ['Buổi hướng dẫn tại '+room+' đã kết thúc. Học viên đã thực hành trên thiết bị.', 'Buổi hướng dẫn '+item+' ở '+room+' kết thúc rồi nhé.','Các học viên đều đã thực hành trực tiếp.'],
    ['Nhóm vận hành xin bản hướng dẫn nhanh cho '+item+' tại '+room+'.','Mình đã có tài liệu đầy đủ của '+item+'.','Nhờ làm thêm bản một trang để đặt ở '+room+'.','Soạn hướng dẫn nhanh']
   ]
  ];
 }
 projects.forEach(([topic,place,item,n,room],i)=>{
  const options=subjects(place,item,n,room);
  teams.forEach((team,j)=>{
   const k=6*i+j;
   const slot=k*53%126;
   const channel=channels[slot<47?0:slot<66?1:slot<84?2:slot<101?3:slot<114?4:5];
   const old=k%7===6;
   const open=!old&&k%5===0;
   const [summary,question,answer,action]=options[j][open?2:(i+j)%2];
   const author=names[(i+3*j)%names.length],reply=names[(i+3*j+5)%names.length];
   const age=old?(1+(Math.floor(k/7)%6))*1440+8+k%90:
    k%3===1?810+k*17%411:1+k*53%119;
   const flags=open?{action,owner:author,priority:'watch',waiting:k%15===0}:{};
   const last=open?author+' ơi, '+answer[0].toLowerCase()+answer.slice(1):answer;
   add('g-'+(k+1),channel,place+' · '+team,topic,age,old?0:6+(k*17%39),summary,[[author,question],[reply,last]],flags);
  });
 });
 return rows;
})();
