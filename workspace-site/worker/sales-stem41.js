// Local-only, compact teaching scenarios. No source files, prices or personal contacts are embedded.
// IDs are shared with the project directory, calendar, Agent history and the source conversation.
const stemExamples41=[
 {id:'stem-cva',projectId:'sao-khue',title:'Điều chỉnh báo giá phòng STEM sau khảo sát',due:'11:30',listenGroup37:'stem-saokhue',
  prompt41:'Rà lại danh mục theo kết quả khảo sát',next41:'Xác nhận bỏ máy chiếu và màn chiếu trước khi tính lại báo giá.',
  brief:'Trường THCS Sao Khuê đã có máy chiếu và màn chiếu. Rà lại danh mục phòng thực hành STEM để tránh mua trùng thiết bị.',
  docs:[['Phiếu khảo sát thiết bị','Theo hội thoại Viber mẫu, trường có máy chiếu và màn chiếu. Chưa kiểm tra tình trạng sử dụng.'],
   ['Danh mục phòng STEM','Mẫu rà soát của THCS Sao Khuê. Đối chiếu thiết bị hiện có với danh mục đề xuất mua sắm và lắp đặt.']],
  summary:'Đề xuất điều chỉnh danh mục',minutes:11,
  work:[['stem','Đối chiếu thiết bị đã có','Máy chiếu và màn chiếu đã có tại trường. Cần xác nhận cả hai còn sử dụng được.'],
   ['sales','Rà lại phạm vi báo giá','Tạm tách 2 thiết bị khỏi danh mục đề xuất. Chưa thay đổi báo giá và chưa gửi cho trường.']]},
 {id:'stem-al',projectId:'an-phuc',title:'Rà hồ sơ đề xuất 2 phòng STEM',due:'10:30',
  prompt41:'Đối chiếu hồ sơ hai cấp học',next41:'Kiểm tra danh mục riêng cho từng cấp học trước khi hoàn thiện tờ trình.',
  brief:'Rà tờ trình năm 2027 của Trường Tiểu học và THCS An Phúc. Tách danh mục theo cấp học và kiểm tra các khoản dùng chung.',
  docs:[['Tờ trình An Phúc 2027','Phạm vi đề xuất gồm 1 phòng cấp tiểu học và 1 phòng cấp THCS tại Trường Tiểu học và THCS An Phúc.'],
   ['Bảng rà soát hai cấp học','Đối chiếu thiết bị, phần mềm và học liệu của từng cấp. Kiểm tra trùng lặp trước khi tổng hợp.']],
  summary:'Phạm vi đề xuất năm 2027',minutes:15,
  work:[['docs','Kiểm tra số phòng trong tờ trình','Đề xuất 2 phòng thực hành tại cùng một trường, gồm 1 phòng tiểu học và 1 phòng THCS.'],
   ['stem','Tách danh mục theo cấp học','Lập hai danh mục riêng. Đánh dấu thiết bị có thể dùng chung để nhà trường xác nhận trước khi tính kinh phí.']]},
 {id:'stem-tb',projectId:'an-hoa',title:'Đối chiếu điểm trường cần trang bị phòng STEM',due:'15:30',
  prompt41:'Tổng hợp nhu cầu theo từng cơ sở',next41:'Xác minh 11 cơ sở với địa phương trước khi chốt số phòng.',
  brief:'Tổng hợp nhu cầu các trường tiểu học và THCS công lập tại phường An Hòa. Tính một phòng cho mỗi cơ sở trong phạm vi được xác nhận.',
  docs:[['Danh sách cơ sở năm 2027','Hồ sơ đề xuất của phường An Hòa tổng hợp 11 cơ sở thuộc 7 trường công lập. Danh sách còn chờ xác nhận thực tế.'],
   ['Nguyên tắc tính số phòng','Mỗi trụ sở chính, phân hiệu hoặc điểm trường thuộc phạm vi thực hiện chỉ được tính một lần.']],
  summary:'Số phòng dự kiến tại An Hòa',minutes:9,
  work:[['project','Phân biệt trường và cơ sở','7 trường công lập có tổng cộng 11 cơ sở trong danh sách đề xuất.'],
   ['stem','Tính nhu cầu theo cơ sở','Dự kiến 11 phòng nếu đủ 11 cơ sở được xác nhận. Cần kiểm tra từng điểm trường và loại các địa chỉ trùng.']]},
 {id:'stem-long',projectId:'hoa-an',title:'Rà các khoản chi cho phòng STEM tiểu học',due:'16:00',
  prompt41:'Kiểm tra các nhóm chi phí trong dự toán',next41:'Đối chiếu từng khoản chi với bảng tính của trường.',
  brief:'Kiểm tra kinh phí dự kiến năm 2027 cho một phòng thực hành STEM tại Trường Tiểu học Hòa An.',
  docs:[['Tờ trình Hòa An 2027','Đề xuất trang bị 1 phòng thực hành STEM cấp tiểu học, phục vụ học sinh lớp 1 đến lớp 5.'],
   ['Phiếu kiểm tra chi phí','Tách mua sắm và lắp đặt khỏi phần quản lý, tư vấn và chi phí khác. Kiểm tra từng khoản trước khi tổng hợp.']],
  summary:'Các mục cần đối chiếu',minutes:17,
  work:[['docs','Xác định quy mô','Phạm vi là 1 phòng cấp tiểu học. Không cộng thiết bị THCS vào danh mục này.'],
   ['finance','Phân nhóm chi phí','Đối chiếu mua sắm và lắp đặt, quản lý, tư vấn và chi phí khác. Chưa có số tiền được xác nhận trong bản mẫu.']]}
];
const stemPreview41=()=>preview34&&source28===sample28;
function addStemTasks41(specs,work){
 for(const item of stemExamples41){
  const {id,projectId,title,due,brief,prompt41,listenGroup37,docs}=item;
  // If the employee already turned this conversation into a task, don't add a second copy.
  if(listenGroup37&&work?.tasks?.some(t=>t.listenGroup37===listenGroup37&&t.id!==id))continue;
  specs.push({id,projectId,project:links38.get(projectId).name,title,due,brief,prompt41,listenGroup37,
   docs:docs.map(([label,text])=>[label,text,'Mô phỏng · '+links38.get(projectId).name])});
 }
}
function startStem41(){
 for(const item of stemExamples41){
  const t=task29(item.id);
  if(t&&!t.done&&!latest29(t))newRun(item.prompt41,'auto',null,item.minutes,null,t.id);
 }
}
// Reuse an open example only for an unambiguous school-specific request.
function findStemPlan41(q,projectId){
 if(!stemPreview41()||/\b(binh minh|kiosk|tao viec|viec moi|tao moi)\b/.test(q))return null;
 const named=stemExamples41.filter(e=>(' '+q+' ').includes(' '+clean28(e.projectId)+' '));
 if(named.length>1)return null;
 const match=named[0]||stemExamples41.find(e=>e.projectId===projectId);
 if(!match||(projectId&&match.projectId!==projectId))return null;
 const t=task29(match.id);
 if(!t||t.done||links38.of(t)?.id!==match.projectId)return null;
 const plan=stemPlan41(q,t);
 return plan?{...plan,stemTask41:t.id}:null;
}
function stemPlan41(q,t){
 const ex=stemExamples41.find(item=>item.id===t.id);
 if(!preview34||!ex)return null;
 if(/\b(kiem kho|ton kho|tra kho|but cam ung|may tinh bang|kiosk|robot|cam bien|ma hang|hoa don|st 01|cb 02|bao gia \d+|soan bao gia cho)\b/.test(q))return null;
 if(q!==clean28(ex.prompt41)&&!/\b(ra lai|ra soat|ra ho so|to trinh|doi chieu|nhu cau|kiem tra ho so|danh muc|du toan|chi phi|diem truong|tong hop|so phong|bao nhieu phong|may chieu|tien do|tom tat du an|tom tat ho so|dieu chinh bao gia|cap nhat bao gia)\b/.test(q))return null;
 const steps=ex.work.map(([id,label,detail],i)=>({id,label,detail,source:t.docs[i]?.[0]||t.project}));
 return {title:ex.summary,steps,ids:steps.map(s=>s.id),lines:steps.map(s=>s.detail),link:'tasks',localWork:true,handled:true,
  source36:ex.docs.map(d=>d[0]).join(' · ')+' · Mô phỏng',next41:ex.next41,blocked:false};
}
