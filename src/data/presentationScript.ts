export interface PresentationStep {
  /** Short caption shown under the scene title for this step */
  caption: string;
  /** Speaker notes (toggle with N) */
  note: string;
  /** Cumulative minutes spent the old way at the end of this step */
  oldMin: number;
  /** Cumulative minutes spent with RunIn.One at the end of this step */
  newMin: number;
}

export interface PresentationScene {
  id: string;
  num: string;
  kicker: string;
  title: string;
  steps: PresentationStep[];
}

export const PRESENTATION_SCENES: PresentationScene[] = [
  {
    id: 'chaos',
    num: '01',
    kicker: 'Thứ Hai · 08:00',
    title: 'Một buổi sáng như mọi buổi sáng',
    steps: [
      {
        caption: 'Bệnh viện Đa khoa Phương Đông nhắn Zalo hỏi giá 15 máy in, cùng lúc mở gói thầu thiết bị 2,45 tỷ.',
        note: 'Mở đầu bằng một tình huống anh chị gặp hằng tuần: một khách quen nhắn Zalo hỏi giá, đồng thời có một gói thầu lớn vừa mở. Cả buổi trình bày hôm nay chỉ đi theo đúng một sự việc này.',
        oldMin: 0,
        newMin: 0,
      },
      {
        caption: 'Để trả lời, nhân viên phải mở lần lượt 6 phần mềm và chép dữ liệu qua lại.',
        note: 'Đây là cách đang làm: mở Zalo đọc tin, sang eShop xem tồn kho, sang MISA xem giá vốn, mở kho tài liệu tìm hồ sơ năng lực, mở phần mềm đấu thầu, rồi lại quay về Zalo. Mỗi lần chuyển là một lần chép dán.',
        oldMin: 0,
        newMin: 0,
      },
      {
        caption: '1,5 ngày làm việc, 3 người, 47 lần chép dán, và không ai nhìn thấy toàn cảnh.',
        note: 'Kết quả: mất khoảng một ngày rưỡi, 3 người cùng tham gia, và rủi ro sai sót nằm ở từng lần chép dán. Bây giờ mời anh chị xem cùng sự việc đó khi có RunIn.One. Đồng hồ ở dưới sẽ so sánh hai cách làm suốt buổi.',
        oldMin: 0,
        newMin: 0,
      },
    ],
  },
  {
    id: 'zalo-oa',
    num: '02',
    kicker: 'Zalo OA doanh nghiệp',
    title: 'Một tin nhắn đi qua dây chuyền xử lý',
    steps: [
      {
        caption: 'Tin nhắn mới được tiếp nhận, lưu người gửi, thời điểm và mã tin.',
        note: 'Tin nhắn của khách vào Zalo OA. RunIn.One nhận ngay, lưu lại đầy đủ người gửi và thời điểm. Các mã ZAL ở mỗi bước khớp đúng với bảng 12 tính năng Zalo OA đã gửi anh chị.',
        oldMin: 5,
        newMin: 0.05,
      },
      {
        caption: 'Tự nhận diện đây là yêu cầu hỏi giá và gắn đúng hồ sơ khách hàng.',
        note: 'Hệ thống phân biệt hỏi giá, đặt hàng, bảo hành hay khiếu nại, đồng thời gắn người nhắn Zalo với hồ sơ khách hàng có sẵn. Nếu chưa chắc, nhân viên được hỏi lại để xác nhận.',
        oldMin: 15,
        newMin: 0.1,
      },
      {
        caption: 'Trích xuất sản phẩm, số lượng, thời hạn, và đánh dấu thông tin còn thiếu.',
        note: 'Từ một câu nói tự nhiên, AI lấy ra: máy in HP 4003dn, số lượng 15, giao trước thứ Sáu. Thông tin nào còn thiếu, ví dụ địa chỉ giao, sẽ được đánh dấu để hỏi lại khách.',
        oldMin: 30,
        newMin: 0.2,
      },
      {
        caption: 'Tra cứu tồn kho eShop và giá bán theo đúng quyền của nhân viên kinh doanh.',
        note: 'AI tra eShop: còn 42 máy, giao được trong 24 giờ. Giá vốn MISA được ẩn với nhân viên kinh doanh, đúng phân quyền. Cách cũ đoạn này mất gần một tiếng vì phải hỏi kho và hỏi kế toán.',
        oldMin: 75,
        newMin: 0.5,
      },
      {
        caption: 'Soạn sẵn tin trả lời dựa trên dữ liệu có nguồn và còn hiệu lực.',
        note: 'Bản nháp trả lời có giá, chiết khấu bậc số lượng và thời gian giao. Mỗi con số đều ghi rõ lấy từ đâu, nên nhân viên tin được và không phải kiểm tra lại từ đầu.',
        oldMin: 105,
        newMin: 1,
      },
      {
        caption: 'Nhân viên đọc lại, sửa nếu cần và bấm duyệt. Có thể tiếp quản hội thoại bất cứ lúc nào.',
        note: 'Điểm quan trọng: AI không tự gửi. Nhân viên có quyền đọc, sửa và duyệt. Nếu muốn tự nói chuyện với khách, bấm tiếp quản, AI tạm dừng để không trả lời chồng.',
        oldMin: 135,
        newMin: 3,
      },
      {
        caption: 'Gửi qua Zalo OA, ghi nhận trạng thái gửi thành công.',
        note: 'Tin được gửi đi qua tài khoản OA chính thức của công ty, hệ thống ghi nhận đã gửi thành công.',
        oldMin: 140,
        newMin: 3.1,
      },
      {
        caption: 'Mọi yêu cầu được thống kê: chưa xử lý, quá hạn, thời gian phản hồi theo từng nhân viên.',
        note: 'Cuối cùng, mọi yêu cầu đều vào báo cáo vận hành. Quản lý biết ngay hôm nay còn bao nhiêu tin chưa trả lời, ai đang quá tải. Từ hơn 2 tiếng, giờ còn khoảng 3 phút.',
        oldMin: 150,
        newMin: 3.2,
      },
    ],
  },
  {
    id: 'zalo-personal',
    num: '03',
    kicker: 'Zalo cá nhân & nhóm công việc',
    title: 'Không bỏ sót lời hứa nào với khách',
    steps: [
      {
        caption: 'Chủ tài khoản quét QR, tự chọn nhóm được đưa vào. Trò chuyện riêng tư được loại trừ.',
        note: 'Rất nhiều việc thực tế đang nằm trong Zalo cá nhân và nhóm dự án. Chủ tài khoản tự chọn nhóm nào được đưa vào hệ thống. Trò chuyện riêng tư không bao giờ bị đọc.',
        oldMin: 165,
        newMin: 3.4,
      },
      {
        caption: 'AI tóm tắt 86 tin nhắn của nhóm dự án thành 4 ý chính và việc còn chờ.',
        note: 'Nhóm Dự án BV Phương Đông có 86 tin trong tuần. Thay vì đọc lại từ đầu, AI tóm tắt thành vài ý chính và chỉ ra việc gì còn đang chờ.',
        oldMin: 185,
        newMin: 3.6,
      },
      {
        caption: 'Phát hiện cam kết “thứ Sáu gửi báo giá” và tự đặt nhắc việc.',
        note: 'Đây là điểm nhiều anh chị thích nhất: khi có ai hứa “thứ Sáu em gửi báo giá”, hệ thống ghi nhận lời hứa đó và tự đặt lịch nhắc. Không còn chuyện quên lời hứa với khách.',
        oldMin: 200,
        newMin: 3.8,
      },
      {
        caption: 'Biến tin nhắn thành công việc có người phụ trách, hạn chót và tin gốc để kiểm tra.',
        note: 'Một tin nhắn được chuyển thành công việc, giao đúng người, có hạn, và luôn giữ lại tin gốc làm bằng chứng. Khi nhân viên nhắn “đã gửi”, tiến độ được cập nhật theo.',
        oldMin: 215,
        newMin: 4,
      },
    ],
  },
  {
    id: 'tender',
    num: '04',
    kicker: 'Hồ sơ mời thầu',
    title: 'AI đọc 64 trang và điền bảng báo giá',
    steps: [
      {
        caption: 'Hồ sơ mời thầu gói thiết bị BV Phương Đông: 64 trang PDF, 24 hạng mục.',
        note: 'Song song với tin Zalo là gói thầu 2,45 tỷ. Hồ sơ 64 trang, trong đó có bảng 24 hạng mục thiết bị với yêu cầu kỹ thuật chi tiết.',
        oldMin: 240,
        newMin: 5,
      },
      {
        caption: 'AI đọc từng dòng yêu cầu, đối chiếu với 1.240 mã hàng và điền bảng báo giá.',
        note: 'Anh chị nhìn bên trái: từng dòng yêu cầu được tô sáng khi AI đọc tới. Bên phải, bảng báo giá tự điền dần: mã hàng phù hợp, tồn kho, giá dự thầu. Cách cũ phần này mất khoảng 4 tiếng.',
        oldMin: 480,
        newMin: 9,
      },
      {
        caption: '24/24 hạng mục đã có mã đề xuất, mỗi dòng ghi rõ trang nguồn trong hồ sơ.',
        note: 'Xong cả 24 dòng. Mỗi dòng đều ghi lấy từ trang nào của hồ sơ, nên khi cần kiểm tra chỉ cần bấm vào là thấy.',
        oldMin: 540,
        newMin: 10,
      },
      {
        caption: 'Tải bảng báo giá về dưới dạng Excel để chỉnh sửa và nộp.',
        note: 'Và đây là file thật: bấm tải về là có bảng Excel đúng định dạng, mở được ngay. Tôi có thể mở cho anh chị xem.',
        oldMin: 570,
        newMin: 10.5,
      },
    ],
  },
  {
    id: 'catch',
    num: '05',
    kicker: 'Kiểm tra trước khi nộp',
    title: 'Bắt lỗi trước khi thành tiền mất',
    steps: [
      {
        caption: 'Bảng báo giá trông có vẻ ổn. Cách cũ thường sẽ nộp luôn ở bước này.',
        note: 'Nhìn qua thì bảng giá rất ổn. Với cách làm hiện tại, khi đã muộn giờ, bảng này rất dễ được nộp ngay.',
        oldMin: 570,
        newMin: 11,
      },
      {
        caption: '3 dòng có vấn đề: 2 mã không đủ hàng, 1 dòng báo dưới giá vốn MISA.',
        note: 'Nhưng RunIn.One đối chiếu với tồn kho eShop và giá vốn mới nhất trên MISA, phát hiện 3 lỗi: 2 mã không đủ hàng để giao, và 1 dòng đang báo thấp hơn giá vốn. Nếu trúng thầu với bảng này, công ty lỗ 8,4 triệu ngay dòng đó, chưa kể phạt chậm giao.',
        oldMin: 600,
        newMin: 12,
      },
      {
        caption: 'AI đề xuất mã tương đương đạt đúng thông số. Biên lợi nhuận tăng từ 16,2% lên 19,4%.',
        note: 'AI tìm sẵn mã tương đương đạt đúng thông số kỹ thuật mời thầu, đang có hàng. Kết quả không chỉ hết lỗ mà biên lợi nhuận cả gói còn tăng lên 19,4%, tương đương khoảng 78 triệu.',
        oldMin: 660,
        newMin: 13,
      },
    ],
  },
  {
    id: 'approve',
    num: '06',
    kicker: 'Ban Giám đốc',
    title: 'Duyệt trên điện thoại, mọi thứ tự chạy tiếp',
    steps: [
      {
        caption: 'Điện thoại Giám đốc nhận thông báo cần duyệt hồ sơ thầu.',
        note: 'Hồ sơ được trình lên Giám đốc. Anh chị không cần ngồi máy tính, thông báo đến thẳng điện thoại.',
        oldMin: 690,
        newMin: 18,
      },
      {
        caption: 'Mở ra là thấy ngay: giá trị, biên lợi nhuận, rủi ro đã xử lý và nguồn số liệu.',
        note: 'Mở ra là đủ thông tin để quyết định trong vài giây: tổng giá trị, biên lợi nhuận, 3 lỗi đã được xử lý, và nguồn của từng con số.',
        oldMin: 705,
        newMin: 20,
      },
      {
        caption: 'Bấm Duyệt. Hệ thống tự tạo hóa đơn nháp MISA, báo khách qua Zalo và giao việc cho Kế toán.',
        note: 'Một chạm Duyệt, và các bước sau tự chạy: MISA tạo hóa đơn nháp, Zalo báo khách, công việc giao cho kế toán và kho. Không ai phải nhắn ai.',
        oldMin: 715,
        newMin: 21.5,
      },
      {
        caption: 'Toàn bộ được ghi nhật ký: ai duyệt, lúc nào, dữ liệu gốc ở đâu.',
        note: 'Mọi thao tác đều có nhật ký: ai duyệt, lúc mấy giờ, dữ liệu lấy từ đâu. Đây là phần anh chị kiểm soát được hoàn toàn.',
        oldMin: 720,
        newMin: 22,
      },
    ],
  },
  {
    id: 'summary',
    num: '07',
    kicker: 'Tổng kết',
    title: 'Cùng một sự việc, hai cách làm',
    steps: [
      {
        caption: 'Từ 1,5 ngày làm việc xuống còn 22 phút.',
        note: 'Cùng một sự việc: cách cũ mất khoảng một ngày rưỡi, với RunIn.One là 22 phút. Phần lớn 22 phút đó là thời gian con người đọc và duyệt.',
        oldMin: 720,
        newMin: 22,
      },
      {
        caption: 'Nhân lên cho cả tháng: thời gian trả lại cho đội ngũ để bán hàng và chăm sóc khách.',
        note: 'Với khoảng 40 yêu cầu báo giá và 6 gói thầu mỗi tháng, đội ngũ có lại hơn 300 giờ. Đó là thời gian để bán hàng và chăm sóc khách thay vì chép dán.',
        oldMin: 720,
        newMin: 22,
      },
      {
        caption: 'Mời anh chị đặt một câu hỏi bất kỳ về dữ liệu công ty.',
        note: 'Phần cuối, mời anh chị tự gõ một câu hỏi. Mọi câu trả lời đều kèm nguồn để kiểm chứng. Sau đó tôi trình bày lộ trình triển khai 6 tuần.',
        oldMin: 720,
        newMin: 22,
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Scene data                                                          */
/* ------------------------------------------------------------------ */

export const CUSTOMER_MESSAGE =
  'Chào em, bên chị cần báo giá 15 máy in HP LaserJet 4003dn, giao trước thứ Sáu tuần này nhé. Có chiết khấu số lượng không em?';

export const ZALO_PIPELINE = [
  { code: 'ZAL-02', label: 'Tiếp nhận' },
  { code: 'ZAL-04', label: 'Phân loại' },
  { code: 'ZAL-05', label: 'Trích xuất' },
  { code: 'ZAL-07', label: 'Tra cứu' },
  { code: 'ZAL-08', label: 'Soạn nháp' },
  { code: 'ZAL-09', label: 'Duyệt' },
  { code: 'ZAL-11', label: 'Gửi' },
  { code: 'ZAL-12', label: 'Báo cáo' },
];

export const ZALO_REPLY =
  'Dạ chào chị Lan, bên em còn sẵn 42 máy HP LaserJet 4003dn. Với 15 máy, đơn giá ưu đãi 11.290.000đ/máy (đã giảm 6%), tổng 169.350.000đ chưa VAT. Bên em giao trong 24 giờ, kịp trước thứ Sáu ạ. Chị cho em xin địa chỉ giao hàng nhé.';

export const GROUP_MESSAGES = [
  { from: 'Chị Lan (BV Phương Đông)', text: 'Bên em gửi giúp chị cấu hình máy in cho khoa Xét nghiệm nhé.', time: '08:12' },
  { from: 'Minh (Kinh doanh)', text: 'Dạ chị, thứ Sáu em gửi báo giá đầy đủ kèm CO/CQ ạ.', time: '08:15', commitment: true },
  { from: 'Chị Lan (BV Phương Đông)', text: 'Ok em, nhớ thêm 2 bộ lưu điện cho phòng máy chủ.', time: '08:21' },
  { from: 'Hùng (Kỹ thuật)', text: 'Phòng máy chủ cần UPS online 3KVA, em đã khảo sát rồi.', time: '08:34' },
];

export const GROUP_SUMMARY = [
  'Khách cần cấu hình máy in cho khoa Xét nghiệm.',
  'Bổ sung 2 bộ lưu điện UPS online 3KVA cho phòng máy chủ.',
  'Kỹ thuật đã khảo sát xong hiện trạng.',
  'Còn chờ: báo giá đầy đủ kèm CO/CQ, hạn thứ Sáu.',
];

export interface TenderRow {
  id: number;
  requirement: string;
  sku: string;
  qty: number;
  stock: number;
  unitPrice: number;
  cost: number;
  page: number;
  issue?: 'stock' | 'loss';
  fixSku?: string;
  fixStock?: number;
  fixPrice?: number;
  fixCost?: number;
}

export const TENDER_ROWS: TenderRow[] = [
  { id: 1, requirement: 'Máy in laser 2 mặt, 40 trang/phút', sku: 'HP-4003DN', qty: 15, stock: 42, unitPrice: 11290000, cost: 9450000, page: 18 },
  { id: 2, requirement: 'Switch 24 cổng PoE, quản lý Layer 2', sku: 'CISCO-C1000-24P', qty: 12, stock: 6, unitPrice: 18900000, cost: 15200000, page: 19, issue: 'stock', fixSku: 'ARUBA-CX6000-24P', fixStock: 18, fixPrice: 18400000, fixCost: 14100000 },
  { id: 3, requirement: 'Máy trạm Core i7, RAM 32GB, SSD 1TB', sku: 'DELL-OPTI-7020', qty: 20, stock: 42, unitPrice: 24500000, cost: 20100000, page: 21 },
  { id: 4, requirement: 'Bộ lưu điện online 3KVA', sku: 'APC-SRV3KI', qty: 8, stock: 19, unitPrice: 21800000, cost: 17900000, page: 22 },
  { id: 5, requirement: 'Màn hình 27 inch IPS, chuẩn y tế', sku: 'LG-27UP850', qty: 20, stock: 31, unitPrice: 9600000, cost: 10020000, page: 23, issue: 'loss', fixSku: 'DELL-P2723QE', fixStock: 26, fixPrice: 9600000, fixCost: 7850000 },
  { id: 6, requirement: 'Máy quét tài liệu 2 mặt tốc độ cao', sku: 'CANON-DR-C230', qty: 6, stock: 2, unitPrice: 16200000, cost: 13100000, page: 24, issue: 'stock', fixSku: 'EPSON-DS-790WN', fixStock: 14, fixPrice: 15900000, fixCost: 12300000 },
  { id: 7, requirement: 'Bộ phát Wi-Fi 6 gắn trần', sku: 'UBIQUITI-U6-PRO', qty: 16, stock: 55, unitPrice: 5400000, cost: 4150000, page: 25 },
];

export const TENDER_TOTAL_ITEMS = 24;

export const formatVnd = (v: number) => `${v.toLocaleString('vi-VN')}đ`;

export const QA_PRESETS = [
  {
    q: 'Tháng này mình đã báo giá cho Bệnh viện Phương Đông bao nhiêu lần?',
    a: 'Tháng 12 có 3 lần báo giá cho BV Đa khoa Phương Đông, tổng giá trị 412 triệu. 1 lần đã chốt đơn (169 triệu), 2 lần đang chờ phản hồi.',
    sources: ['Zalo OA · 3 hội thoại', 'eShop · Đơn DRF-991', 'MISA AMIS · Công nợ KH-0412'],
  },
  {
    q: 'Mã hàng nào sắp hết kho trong tuần tới?',
    a: 'Có 3 mã dự kiến chạm ngưỡng tối thiểu: Switch Cisco C1000-24P (còn 6), Máy quét Canon DR-C230 (còn 2), Mực HP 76A (còn 18 hộp). Đã có sẵn đề xuất nhập bổ sung.',
    sources: ['eShop · Tồn kho realtime', 'MISA AMIS · Giá nhập gần nhất'],
  },
  {
    q: 'Gói thầu nào sắp đến hạn nộp?',
    a: 'Gói thiết bị BV Phương Đông (2,45 tỷ) đóng thầu 16:00 thứ Năm. Hồ sơ đã sẵn sàng, đang chờ Giám đốc duyệt bản cuối.',
    sources: ['Cổng Đấu thầu · TB-BVPD-2026', 'Kho tài liệu · HSMT 64 trang'],
  },
];
