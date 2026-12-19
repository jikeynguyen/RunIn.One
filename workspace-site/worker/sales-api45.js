// Local adapter. The server deployment will have to enforce the same access checks.
const api45=(()=>{
 const get=(key,fallback)=>load34('v45:'+key,fallback);
 const put=(key,value)=>save34('v45:'+key,value);
 const data=[
  {id:'travel',scope:'org',level:'internal',title:'Quy chế công tác phí DEMO',version:'3.0',collection:'company',issuer:'Phòng Nhân sự',date:'15/12/2026',
   sections:[
    ['Điều 2 · Phạm vi áp dụng','Áp dụng cho nhân viên kinh doanh đi công tác trong nước theo lịch đã được trưởng phòng phê duyệt.'],
    ['Điều 5 · Chi phí lưu trú','Mức thanh toán khách sạn tối đa là 800.000 đồng/đêm cho mỗi nhân viên. Khi quyết toán cần hóa đơn và lịch công tác đã được duyệt.'],
    ['Điều 6 · Phụ cấp và di chuyển','Phụ cấp công tác là 300.000 đồng/ngày. Chi phí di chuyển được xem xét riêng theo chứng từ hợp lệ.'],
    ['Điều 7 · Hồ sơ tạm ứng','Gửi phiếu tạm ứng ghi rõ thời gian, nơi công tác và dự toán. Trưởng phòng xem xét trước khi chuyển kế toán.']],
   tracking:{agency:'RunIn Demo',area:'Toàn công ty',topic:'Công tác phí',status:'Đã cập nhật',changes:[
    {label:'Điều 5 · Trần lưu trú',before:'700.000 đồng/đêm',after:'800.000 đồng/đêm'},{label:'Điều 6 · Phụ cấp',before:'250.000 đồng/ngày',after:'300.000 đồng/ngày'}],
    impact:['Dự toán các chuyến công tác chưa trình','Hướng dẫn lập phiếu tạm ứng'],priorVersion:'2.0',date:'12/12/2026',effective:'15/12/2026'}},
  {id:'stem',scope:'public',level:'public',title:'Hướng dẫn rà soát hồ sơ STEM An Hòa',collection:'public',version:'2.0',issuer:'Tình huống thực hành · An Hòa',date:'18/12/2026',
   sections:[
    ['Mục 1 · Hồ sơ khảo sát','Lập danh mục theo từng điểm trường. Xác nhận số phòng, hiện trạng hạ tầng và thiết bị đang sử dụng tại từng địa chỉ.'],
    ['Mục 2 · Kiểm tra dự toán','Tách thiết bị tận dụng và thiết bị đề xuất mua mới. Đối chiếu mã thiết bị, đơn vị tính và số lượng với bảng khảo sát.'],
    ['Mục 3 · Căn cứ cần kiểm tra','Chưa có văn bản gốc để xác minh hiệu lực và nguồn kinh phí. Chuyển chuyên viên phụ trách kiểm tra trước khi trình hồ sơ.']],
   tracking:{agency:'An Hòa · Tình huống mẫu',area:'An Hòa · TP.HCM',topic:'Giáo dục · STEM',status:'Cần xác minh',changes:[
    {label:'Phạm vi khảo sát',before:'Tổng hợp theo tên trường',after:'Ghi rõ địa chỉ từng điểm trường'},
    {label:'Danh mục thiết bị',before:'Một bảng tổng hợp',after:'Tách thiết bị tận dụng và mua mới'}],
    impact:['Dự toán phòng STEM An Hòa 2027','Biên bản khảo sát từng điểm trường'],priorVersion:'1.0',date:'18/12/2026',effective:'Chưa xác minh'}},
  {id:'sales',scope:'dept',level:'internal',title:'Chính sách bán hàng DEMO',version:'2.1',issuer:'Phòng Kinh doanh',collection:'company',date:'17/12/2026',
   sections:[['Mục 1 · Báo giá','Đối chiếu mã hàng, giá, tồn khả dụng từng kho trước khi trình. Nếu thiếu hàng, ghi rõ phần cần kho xác nhận.'],
    ['Mục 2 · Duyệt và gửi','Trưởng phòng duyệt phiên bản báo giá trước khi nhân viên gửi. Thay đổi số lượng hay giá bán phải trình lại.']],
   tracking:{agency:'RunIn Demo',area:'Kinh doanh',topic:'Bán hàng',status:'Sắp hiệu lực',changes:[{label:'Kiểm tra tồn kho',before:'Theo tổng tồn',after:'Theo số lượng khả dụng từng kho'}],
    impact:['Báo giá khách hàng đang soạn'],priorVersion:'2.0',date:'17/12/2026',effective:'01/01/2027'}},
  {id:'robot',scope:'dept',level:'internal',title:'Hướng dẫn tư vấn bộ robot STEM',collection:'training',version:'1.4',issuer:'Đào tạo kinh doanh',date:'16/12/2026',
   sections:[['Bước 1 · Xác định nhu cầu','Xác nhận khối lớp, số học sinh trong một nhóm, số buổi thực hành và thiết bị trường đã có.'],
    ['Bước 2 · Chuẩn bị tư vấn','Bộ thực hành robot STEM có mã ST-01 trong danh mục mẫu. Kiểm tra số khả dụng tại kho trước khi hẹn lịch trình diễn.'],
    ['Bước 3 · Sau buổi giới thiệu','Ghi lại câu hỏi của giáo viên và biên bản thống nhất cấu hình trước khi lập báo giá.']]},
  {id:'cva',scope:'project',level:'internal',title:'Biên bản khảo sát THCS Sao Khuê',collection:'project',version:'1.0',issuer:'Dự án STEM Sao Khuê',date:'17/12/2026',
   sections:[['Mục 1 · Thiết bị có sẵn','Trường đã có máy chiếu và màn chiếu. Cần xác nhận cả hai còn sử dụng được trước khi loại khỏi danh mục mua mới.'],
    ['Mục 2 · Đề xuất','Khảo sát vị trí cấp điện, mạng và không gian thực hành. Tách hạng mục chưa xác nhận khỏi báo giá trình duyệt.']]},
  {id:'it',scope:'org',level:'internal',title:'Hướng dẫn gửi yêu cầu hỗ trợ IT',collection:'training',version:'1.0',issuer:'Hỗ trợ IT',date:'10/12/2026',
   sections:[['Mục 1 · Ghi nhận sự cố','Mô tả thời điểm, thiết bị và tình trạng gặp phải. Không gửi mật khẩu, mã xác minh hoặc dữ liệu riêng của khách hàng.'],['Mục 2 · Theo dõi','Mở Phiếu nội bộ để theo dõi tình trạng tiếp nhận và bổ sung thông tin khi có yêu cầu.']]}
 ].map(d=>({...d,sample:true,sections:d.sections.map(([heading,text])=>({heading,text}))}));
 const personal=role=>'docs-'+role;
 const files=(role=role34())=>get(personal(role),[]);
 const readable=(d,role)=>!!d&&Object.hasOwn(roles34,role)&&(d.scope==='mine'?d.owner===role:
   !['dept','project'].includes(d.scope)||['staff','lead','ceo'].includes(role))&&security45.policy(d.level,role).read;
 function docs(role=role34()){
  return [...files(role).filter(d=>!d.trashed),...data].filter(d=>readable(d,role));
 }
 const doc=(id,role=role34())=>docs(role).find(d=>d.id===id)||null;
 function saveFile(d){
  if(!preview34||d.owner!==role34()||d.scope!=='mine'||!/^mine-[A-Z0-9]+$/.test(d.id))return false;
  return put(personal(d.owner),[d,...files().filter(x=>x.id!==d.id)]);
 }
 const hasTask=key=>tasks.some(t=>t.origin45===role34()+'-'+key);
 function createTask({key,title,brief,docId}){
  const d=docId&&doc(docId);
  if(!key||!title||docId&&(!d||d.scope==='mine')){notice('Chỉ có thể tạo việc từ tài liệu dùng chung còn quyền đọc.');return false}
  const origin45=role34()+'-'+key;
  let t=tasks.find(v=>v.origin45===origin45);
  if(!t){
   t=makeTask29({origin45,docId45:docId||'',title,brief:brief||title,project:d?.issuer||'Công việc',docs:d?[[d.title,'Phiên bản '+d.version,d.date]]:[]});
   if(!persist28(records28)){tasks.splice(tasks.indexOf(t),1);names.delete(workRoute29(t));notice('Thẻ không đủ dung lượng để lưu việc.');return false}
  }
  go(workRoute29(t));return true;
 }
 const open=(id,index=0)=>knowledge45.open(id,index);
 const alerts=()=>[...watch45.pending().map(r=>({...r,kind:'Văn bản'})),...learn45.pending().map(r=>({...r,kind:'Học tập'}))];
 return {get,put,docs,doc,files,saveFile,createTask,hasTask,open,alerts};
})();
