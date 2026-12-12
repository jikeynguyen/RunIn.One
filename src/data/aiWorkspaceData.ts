export type BotId = 'general' | 'bidding' | 'misa' | 'zalo' | 'eshop';

export interface WorkspaceBot {
  id: BotId;
  handle: string;
  name: string;
  role: string;
  description: string;
  orbFrom: string;
  orbTo: string;
  accentBg: string;
  accentText: string;
  connectedSystems: string[];
  isolatedComputer: boolean;
  visibility: 'Toàn công ty' | 'Nội bộ phòng ban';
  runtime: string;
  status: 'online' | 'watching';
}

export interface ScreenRow {
  id: string;
  col1: string;
  col2: string;
  col3: string;
  status: 'ok' | 'warning' | 'pending';
  statusLabel: string;
  filterGroup: 'all' | 'issue' | 'ready';
}

export interface LiveScreenState {
  appName: string;
  url: string;
  pageTitle: string;
  filters: { id: 'all' | 'issue' | 'ready'; label: string; count: number }[];
  columns: [string, string, string, string];
  rows: ScreenRow[];
  cursorTargetRowIdx: number;
  cursorActionLabel: string;
}

export interface InlineChartSpec {
  title: string;
  subtitle: string;
  unit: string;
  source: string;
  data: { name: string; primary: number; secondary?: number }[];
  primaryLabel: string;
  secondaryLabel?: string;
}

export interface ApprovalRequest {
  id: string;
  system: string;
  actionTitle: string;
  description: string;
  payloadSummary: string[];
  status: 'pending' | 'approved' | 'denied';
  afterApproveMessage: string;
  afterApproveTerminal: string[];
  afterApproveActivity: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  botId?: BotId;
  timestamp: string;
  text: string;
  stepsSummary?: string;
  stepsDetail?: string[];
  chart?: InlineChartSpec;
  approval?: ApprovalRequest;
  followUpSuggestions?: string[];
}

export interface ActivityEntry {
  id: string;
  time: string;
  type: 'browse' | 'query' | 'file' | 'approval' | 'human';
  text: string;
}

export interface WorkspaceThread {
  id: string;
  title: string;
  botId: BotId;
  updatedAt: string;
  unread?: boolean;
  messages: ChatMessage[];
  screen: LiveScreenState;
  terminalLines: string[];
  activities: ActivityEntry[];
}

export interface NeedsYouItem {
  id: string;
  botId: BotId;
  watchingSource: string;
  title: string;
  summary: string;
  timeAgo: string;
  urgency: 'high' | 'medium';
  targetThreadId: string;
}

export const WORKSPACE_BOTS: WorkspaceBot[] = [
  {
    id: 'general',
    handle: '@dieu-phoi',
    name: 'Điều phối chung',
    role: 'Tự định tuyến tác vụ liên phòng ban',
    description: 'Nhận yêu cầu tổng hợp, tự chọn đúng trợ lý chuyên môn và gom kết quả từ 6 phần mềm.',
    orbFrom: '#244ccb',
    orbTo: '#0ea5e9',
    accentBg: 'bg-blue-50',
    accentText: 'text-[#193c83]',
    connectedSystems: ['MISA AMIS', 'eShop', 'Zalo OA', 'Đấu thầu', 'OneOffice', 'Kho tài liệu'],
    isolatedComputer: true,
    visibility: 'Toàn công ty',
    runtime: 'RunIn.One Core · MCP',
    status: 'online',
  },
  {
    id: 'bidding',
    handle: '@dau-thau',
    name: 'Trợ lý Đấu thầu',
    role: 'Bóc tách BOM, đối chiếu 1.240 SKU & giá vốn',
    description: 'Đọc hồ sơ mời thầu PDF/Excel, tự đối chiếu tồn kho eShop, giá vốn MISA và đề xuất mã thay thế.',
    orbFrom: '#4338ca',
    orbTo: '#6366f1',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-700',
    connectedSystems: ['Cổng Đấu thầu', 'eShop', 'MISA AMIS', 'Kho tài liệu'],
    isolatedComputer: true,
    visibility: 'Nội bộ phòng ban',
    runtime: 'LangGraph · RAG',
    status: 'watching',
  },
  {
    id: 'misa',
    handle: '@ke-toan-misa',
    name: 'Đối soát MISA',
    role: 'Đối chiếu đơn eShop, công nợ & hóa đơn VAT',
    description: 'Kiểm tra chênh lệch doanh thu giữa eShop và MISA AMIS, chuẩn bị nháp hóa đơn VAT chờ duyệt.',
    orbFrom: '#047857',
    orbTo: '#10b981',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    connectedSystems: ['MISA AMIS', 'eShop', 'OneOffice'],
    isolatedComputer: true,
    visibility: 'Nội bộ phòng ban',
    runtime: 'MISA API · MCP',
    status: 'watching',
  },
  {
    id: 'zalo',
    handle: '@zalo-oa',
    name: 'Tư vấn Zalo OA',
    role: 'Tra cứu tồn kho, soạn báo giá & lên đơn nháp',
    description: 'Trả lời hỏi giá khách B2B/B2C trên Zalo OA theo đúng tồn kho thực và bảng giá phân quyền.',
    orbFrom: '#0284c7',
    orbTo: '#38bdf8',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-700',
    connectedSystems: ['Zalo OA', 'eShop', 'Kho tài liệu'],
    isolatedComputer: false,
    visibility: 'Toàn công ty',
    runtime: 'Zalo Webhook · GraphRAG',
    status: 'online',
  },
  {
    id: 'eshop',
    handle: '@kho-eshop',
    name: 'Điều phối Kho eShop',
    role: 'Cảnh báo tồn thấp & điều chuyển hàng hóa',
    description: 'Theo dõi 1.240 SKU theo thời gian thực, cảnh báo mã sắp hết hàng và gợi ý nhập bổ sung.',
    orbFrom: '#b45309',
    orbTo: '#f59e0b',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-700',
    connectedSystems: ['eShop', 'MISA AMIS'],
    isolatedComputer: true,
    visibility: 'Toàn công ty',
    runtime: 'PostgreSQL · pgvector',
    status: 'online',
  },
];

export const INITIAL_NEEDS_YOU: NeedsYouItem[] = [
  {
    id: 'ny-1',
    botId: 'misa',
    watchingSource: 'Đang theo dõi eShop & MISA AMIS',
    title: '3 đơn hàng B2B lệch giá vốn 14,8 triệu',
    summary: 'Phát hiện chênh lệch chiết khấu trước kỳ xuất hóa đơn VAT. Đã lập bảng đối soát chờ bạn duyệt.',
    timeAgo: '6 phút trước',
    urgency: 'high',
    targetThreadId: 'thread-misa-reconcile',
  },
  {
    id: 'ny-2',
    botId: 'bidding',
    watchingSource: 'Đang theo dõi Cổng Đấu thầu Quốc gia',
    title: 'Gói BV Đa khoa 108 còn 4 giờ đóng thầu',
    summary: 'Đã bóc tách 24 hạng mục thiết bị; 2 mã thiếu tồn kho eShop, có sẵn phương án tương đương đạt biên 19,4%.',
    timeAgo: '18 phút trước',
    urgency: 'high',
    targetThreadId: 'thread-bidding-bv108',
  },
];

export const INITIAL_THREADS: WorkspaceThread[] = [
  {
    id: 'thread-misa-reconcile',
    title: 'Đối soát eShop & MISA tuần này',
    botId: 'misa',
    updatedAt: '08:52',
    unread: true,
    messages: [
      {
        id: 'm1',
        sender: 'user',
        timestamp: '08:50',
        text: 'Mở eShop và MISA AMIS đối soát các đơn B2B tuần này, vẽ biểu đồ chênh lệch theo nhóm hàng rồi chuẩn bị xuất hóa đơn VAT cho đơn đã khớp.',
      },
      {
        id: 'm2',
        sender: 'bot',
        botId: 'misa',
        timestamp: '08:51',
        stepsSummary: 'Đã mở 2 hệ thống · đối chiếu 48 đơn hàng B2B (1,4 giây)',
        stepsDetail: [
          'Mở cổng eShop Orders API → tải 48 đơn B2B từ 05/12 đến 12/12',
          'Truy vấn MISA AMIS Accounting → đối chiếu mã đơn, giá vốn & chiết khấu',
          'Phát hiện 45 đơn khớp 100%, 3 đơn lệch chiết khấu tổng 14,8 triệu đồng',
          'Tổng hợp biểu đồ theo 5 nhóm hàng và lập nháp 45 hóa đơn VAT',
        ],
        text: 'Tôi đã đối soát xong 48 đơn B2B tuần này giữa **eShop** và **MISA AMIS**. Có **45 đơn khớp hoàn toàn** (tổng 1,84 tỷ) và **3 đơn lệch chiết khấu** (14,8 triệu, tập trung ở nhóm Thiết bị mạng & Mực in). Bạn có thể bấm **Tiếp quản** ở màn hình bên phải để lọc trực tiếp 3 đơn lệch.',
        chart: {
          title: 'Giá trị đơn B2B đã khớp vs lệch đối soát theo nhóm hàng',
          subtitle: 'Đơn vị: triệu VNĐ · 48 đơn hàng tuần hiện tại',
          unit: 'tr',
          source: 'eShop POS & MISA AMIS · Cập nhật 08:51',
          primaryLabel: 'Đã khớp (tr)',
          secondaryLabel: 'Lệch đối soát (tr)',
          data: [
            { name: 'Máy in & Scan', primary: 520, secondary: 2.1 },
            { name: 'Thiết bị mạng', primary: 465, secondary: 8.4 },
            { name: 'Mực in B2B', primary: 390, secondary: 4.3 },
            { name: 'Máy tính VP', primary: 285, secondary: 0 },
            { name: 'Phụ kiện', primary: 180, secondary: 0 },
          ],
        },
        approval: {
          id: 'appr-misa-vat',
          system: 'MISA AMIS · Hóa đơn điện tử',
          actionTitle: 'Phát hành nháp 45 hóa đơn VAT cho các đơn đã khớp',
          description: 'Mọi thao tác ghi sổ kế toán hoặc phát hành chứng từ trên MISA luôn cần bạn phê duyệt trước.',
          payloadSummary: [
            'Số lượng: 45 hóa đơn VAT (bỏ qua 3 đơn đang lệch)',
            'Tổng giá trị trước thuế: 1.840.000.000 đ',
            'Trạng thái đích: Nháp chờ ký số (Draft Invoice)',
          ],
          status: 'pending',
          afterApproveMessage:
            'Đã tạo thành công **45 hóa đơn VAT nháp** trên MISA AMIS và gắn cờ kiểm tra lại cho 3 đơn lệch. Tôi cũng đã gửi tóm tắt sang Kế toán trưởng.',
          afterApproveTerminal: [
            '$ mcp.misa.create_draft_invoices --batch=45 --skip-mismatch=true',
            '→ 200 OK · Created 45 draft invoices (INV-2026-1102..1146)',
            '→ Audit log saved to NocoBase #AUD-8841',
          ],
          afterApproveActivity: 'Đã tạo 45 hóa đơn VAT nháp trên MISA AMIS sau khi được duyệt',
        },
        followUpSuggestions: [
          'Gửi biểu đồ đối soát này cho Giám đốc',
          'Mở chi tiết 3 đơn lệch chiết khấu',
        ],
      },
    ],
    screen: {
      appName: 'MISA AMIS · Đối soát eShop',
      url: 'https://amis.misa.vn/accounting/reconcile-b2b',
      pageTitle: 'Đối soát đơn hàng eShop ↔ MISA AMIS (Tuần 50)',
      filters: [
        { id: 'all', label: 'Tất cả', count: 5 },
        { id: 'issue', label: 'Lệch đối soát', count: 3 },
        { id: 'ready', label: 'Đã khớp VAT', count: 2 },
      ],
      columns: ['Mã đơn', 'Khách hàng B2B', 'Chênh lệch', 'Trạng thái'],
      rows: [
        {
          id: 'r1',
          col1: 'ORD-88412',
          col2: 'Cty CP Kỹ thuật Minh Anh',
          col3: '+8.400.000 đ',
          status: 'warning',
          statusLabel: 'Lệch chiết khấu',
          filterGroup: 'issue',
        },
        {
          id: 'r2',
          col1: 'ORD-88419',
          col2: 'BV Đa khoa Phương Đông',
          col3: '+4.300.000 đ',
          status: 'warning',
          statusLabel: 'Sai thuế suất',
          filterGroup: 'issue',
        },
        {
          id: 'r3',
          col1: 'ORD-88425',
          col2: 'ĐH Công nghệ Miền Nam',
          col3: '+2.100.000 đ',
          status: 'warning',
          statusLabel: 'Thiếu mã lô',
          filterGroup: 'issue',
        },
        {
          id: 'r4',
          col1: 'ORD-88430',
          col2: 'Tập đoàn Xây dựng Hòa Bình',
          col3: '0 đ',
          status: 'ok',
          statusLabel: 'Khớp 100%',
          filterGroup: 'ready',
        },
        {
          id: 'r5',
          col1: 'ORD-88434',
          col2: 'Ngân hàng TMCP Á Châu',
          col3: '0 đ',
          status: 'ok',
          statusLabel: 'Khớp 100%',
          filterGroup: 'ready',
        },
      ],
      cursorTargetRowIdx: 0,
      cursorActionLabel: 'Đối soát MISA',
    },
    terminalLines: [
      '$ runin-agent start --bot=@ke-toan-misa --isolated',
      '→ Connected MCP: eshop-pos (read), misa-amis (read, draft-write)',
      '$ mcp.eshop.list_orders --channel=B2B --days=7',
      '→ Fetched 48 orders · Total 1,854,800,000 VND (118ms)',
      '$ mcp.misa.reconcile_cost --strict-margin=true',
      '→ Matched: 45 | Mismatch: 3 (ORD-88412, ORD-88419, ORD-88425)',
      '⏸ Waiting for human approval: create_draft_invoices (45 items)',
    ],
    activities: [
      { id: 'a1', time: '08:50:12', type: 'browse', text: 'Mở trang đối soát MISA AMIS (amis.misa.vn)' },
      { id: 'a2', time: '08:50:14', type: 'query', text: 'Truy vấn 48 đơn hàng B2B từ eShop POS' },
      { id: 'a3', time: '08:50:16', type: 'file', text: 'Đọc bảng giá vốn kỳ T12 từ MISA AMIS' },
      { id: 'a4', time: '08:51:02', type: 'approval', text: 'Tạm dừng chờ duyệt xuất 45 hóa đơn VAT nháp' },
    ],
  },
  {
    id: 'thread-bidding-bv108',
    title: 'Bóc tách gói thầu BV Đa khoa 108',
    botId: 'bidding',
    updatedAt: '08:38',
    unread: true,
    messages: [
      {
        id: 'b1',
        sender: 'user',
        timestamp: '08:35',
        text: 'Quét hồ sơ mời thầu Gói BV 108 (24 hạng mục), đối chiếu tồn kho 1.240 SKU trên eShop và tính biên lợi nhuận theo giá vốn MISA.',
      },
      {
        id: 'b2',
        sender: 'bot',
        botId: 'bidding',
        timestamp: '08:37',
        stepsSummary: 'Đã đọc PDF 64 trang · đối chiếu 1.240 SKU & lịch sử 12 gói thầu',
        stepsDetail: [
          'Bóc tách bảng tiên lượng 24 hạng mục từ HSMT_BV108_2026.pdf',
          'Khớp 22/24 mã có sẵn tồn kho eShop đủ giao trong 48h',
          'Phát hiện 2 mã thiếu tồn: Switch Cisco 24P (thiếu 6 cái) & Máy in HP 4003dn (thiếu 4 cái)',
          'Đề xuất mã tương đương đạt chuẩn kỹ thuật, nâng biên lợi nhuận từ 16,2% lên 19,4%',
        ],
        text: 'Đã hoàn tất bóc tách **24 hạng mục** gói thầu BV Đa khoa 108 (ngân sách dự toán **2,45 tỷ**). Có **22 mã sẵn kho**, còn **2 mã thiếu tồn** tôi đã chọn sẵn mã tương đương đạt đúng thông số kỹ thuật mời thầu và nâng biên lợi nhuận dự kiến lên **19,4%**.',
        chart: {
          title: 'Cơ cấu giá vốn & biên lợi nhuận dự kiến gói BV 108',
          subtitle: 'Đơn vị: triệu VNĐ · So sánh Phương án gốc vs Mã thay thế AI',
          unit: 'tr',
          source: 'HSMT_BV108.pdf · eShop · MISA AMIS',
          primaryLabel: 'Giá dự thầu (tr)',
          secondaryLabel: 'Lợi nhuận gộp (tr)',
          data: [
            { name: 'Thiết bị mạng', primary: 840, secondary: 172 },
            { name: 'Máy in y tế', primary: 620, secondary: 118 },
            { name: 'Máy trạm PC', primary: 540, secondary: 102 },
            { name: 'UPS & Lưu điện', primary: 290, secondary: 56 },
            { name: 'Vật tư phụ', primary: 160, secondary: 27 },
          ],
        },
        approval: {
          id: 'appr-bid-submit',
          system: 'NocoBase · Phê duyệt Ban Giám đốc',
          actionTitle: 'Trình Giám đốc duyệt bảng giá dự thầu 2,45 tỷ (Biên 19,4%)',
          description: 'Mọi hồ sơ trình duyệt và xuất file dự thầu chính thức đều yêu cầu Trưởng bộ phận xác nhận.',
          payloadSummary: [
            'Gói thầu: TB-BV108-2026 (24 hạng mục, đã áp dụng 2 mã tương đương)',
            'Giá dự thầu đề xuất: 2.450.000.000 đ · Biên gộp: 19,4%',
            'Đính kèm: File Excel tiên lượng chuẩn + Chứng nhận CO/CQ từ Kho tài liệu',
          ],
          status: 'pending',
          afterApproveMessage:
            'Đã chuyển hồ sơ **Gói BV 108** lên hàng đợi duyệt của Giám đốc kèm file Excel bảng giá và 4 chứng nhận CO/CQ liên quan.',
          afterApproveTerminal: [
            '$ mcp.nocobase.submit_approval --pkg=TB-BV108-2026 --margin=19.4%',
            '→ 201 Created · Approval #APR-2026-091 assigned to CEO',
            '→ Notification dispatched via Zalo Internal',
          ],
          afterApproveActivity: 'Đã trình duyệt hồ sơ gói thầu BV 108 lên Ban Giám đốc',
        },
        followUpSuggestions: [
          'Xuất bảng tiên lượng Excel có trích dẫn nguồn',
          'Kiểm tra lại chứng chỉ CO/CQ của 2 mã thay thế',
        ],
      },
    ],
    screen: {
      appName: 'Cổng Đấu thầu · Bóc tách BOM',
      url: 'https://muasamcong.mpi.gov.vn/bid/TB-BV108-2026',
      pageTitle: 'Bảng đối chiếu hạng mục mời thầu ↔ Kho 1.240 SKU',
      filters: [
        { id: 'all', label: 'Tất cả', count: 5 },
        { id: 'issue', label: 'Thiếu tồn / Cần thay', count: 2 },
        { id: 'ready', label: 'Đủ kho', count: 3 },
      ],
      columns: ['Hạng mục mời thầu', 'Mã SKU đề xuất', 'Tồn eShop', 'Tình trạng'],
      rows: [
        {
          id: 'b-r1',
          col1: 'Switch Layer 2 24P PoE',
          col2: 'SW-ARUBA-24P (Thay thế)',
          col3: '18 cái',
          status: 'warning',
          statusLabel: 'Đã gợi ý mã thay',
          filterGroup: 'issue',
        },
        {
          id: 'b-r2',
          col1: 'Máy in Laser 2 mặt 40ppm',
          col2: 'PR-CANON-246DW (Thay thế)',
          col3: '14 cái',
          status: 'warning',
          statusLabel: 'Đã gợi ý mã thay',
          filterGroup: 'issue',
        },
        {
          id: 'b-r3',
          col1: 'Máy trạm Core i7 / 32GB',
          col2: 'PC-DELL-7020-I7',
          col3: '42 bộ',
          status: 'ok',
          statusLabel: 'Đủ giao 48h',
          filterGroup: 'ready',
        },
        {
          id: 'b-r4',
          col1: 'Bộ lưu điện Online 3KVA',
          col2: 'UPS-APC-3000VA',
          col3: '19 bộ',
          status: 'ok',
          statusLabel: 'Đủ giao 48h',
          filterGroup: 'ready',
        },
        {
          id: 'b-r5',
          col1: 'Màn hình Y tế 27" IPS',
          col2: 'MON-LG-27UP850',
          col3: '31 cái',
          status: 'ok',
          statusLabel: 'Đủ giao 48h',
          filterGroup: 'ready',
        },
      ],
      cursorTargetRowIdx: 0,
      cursorActionLabel: 'Trợ lý Đấu thầu',
    },
    terminalLines: [
      '$ runin-agent start --bot=@dau-thau --isolated',
      '$ rag.parse_pdf HSMT_BV108_2026.pdf --tables=true',
      '→ Extracted 24 BOM items (confidence 98.6%)',
      '$ mcp.eshop.check_inventory --skus=24',
      '→ Ready: 22 | Low stock: 2 → Searching equivalent specs in pgvector...',
      '→ Found 2 compliant alternatives (+3.2% gross margin)',
      '⏸ Waiting for approval: submit_bid_package (2.45B VND)',
    ],
    activities: [
      { id: 'ba1', time: '08:35:04', type: 'file', text: 'Đọc hồ sơ HSMT_BV108_2026.pdf (64 trang)' },
      { id: 'ba2', time: '08:35:11', type: 'query', text: 'Đối chiếu 24 hạng mục với 1.240 SKU trên eShop' },
      { id: 'ba3', time: '08:36:02', type: 'query', text: 'Tra giá vốn nhập mới nhất trên MISA AMIS' },
      { id: 'ba4', time: '08:37:10', type: 'approval', text: 'Tạm dừng chờ duyệt trình hồ sơ gói BV 108' },
    ],
  },
  {
    id: 'thread-zalo-quotes',
    title: 'Tổng hợp hỏi giá Zalo OA sáng nay',
    botId: 'zalo',
    updatedAt: '08:22',
    messages: [
      {
        id: 'z1',
        sender: 'user',
        timestamp: '08:20',
        text: 'Kiểm tra các khách B2B hỏi báo giá trên Zalo OA từ đầu sáng, đối chiếu tồn kho eShop và soạn phản hồi sẵn.',
      },
      {
        id: 'z2',
        sender: 'bot',
        botId: 'zalo',
        timestamp: '08:21',
        stepsSummary: 'Đã quét 14 hội thoại Zalo OA · lọc 4 yêu cầu báo giá nóng',
        stepsDetail: [
          'Đọc 14 hội thoại mới trên Zalo OA Business',
          'Nhận diện 4 khách hỏi báo giá số lượng lớn (tổng giá trị dự kiến 412 triệu)',
          'Kiểm tra tồn kho eShop (ẩn giá vốn MISA theo đúng phân quyền Kinh doanh)',
          'Soạn sẵn 4 mẫu trả lời kèm lịch giao hàng thực tế',
        ],
        text: 'Sáng nay có **4 khách hàng B2B hỏi báo giá nóng** trên Zalo OA (tổng giá trị ước tính **412 triệu**). Tôi đã kiểm tra tồn kho thực trên eShop và soạn sẵn tin nhắn báo giá kèm chính sách chiết khấu bậc 2.',
        chart: {
          title: 'Giá trị cơ hội báo giá Zalo OA theo nhóm khách',
          subtitle: 'Đơn vị: triệu VNĐ · Sáng nay (07:30 – 08:20)',
          unit: 'tr',
          source: 'Zalo OA Webhook · eShop Inventory',
          primaryLabel: 'Giá trị báo giá (tr)',
          data: [
            { name: 'Cty Minh Phát', primary: 165 },
            { name: 'BV Hoàn Mỹ', primary: 118 },
            { name: 'Trường Việt Úc', primary: 79 },
            { name: 'Đại lý An Khang', primary: 50 },
          ],
        },
        approval: {
          id: 'appr-zalo-send',
          system: 'Zalo OA Official Account',
          actionTitle: 'Gửi 4 tin nhắn báo giá & tạo 4 đơn nháp trên eShop',
          description: 'Gửi tin nhắn trực tiếp đến khách hàng ngoài công ty luôn cần nhân viên kinh doanh xác nhận.',
          payloadSummary: [
            'Người nhận: 4 khách hàng B2B trên Zalo OA',
            'Nội dung: Báo giá niêm yết + thời gian giao hàng 24h',
            'Tự động tạo 4 đơn nháp gắn mã nhân viên phụ trách trên eShop',
          ],
          status: 'pending',
          afterApproveMessage:
            'Đã gửi **4 báo giá qua Zalo OA** và tạo sẵn 4 đơn nháp tương ứng trên eShop. Khi khách chốt, hệ thống sẽ tự báo lại ngay tại mục **Cần bạn xử lý**.',
          afterApproveTerminal: [
            '$ mcp.zalo.send_quotes --threads=4 --attach-pdf=true',
            '→ 200 OK · Delivered 4/4 messages on Zalo OA',
            '$ mcp.eshop.create_draft_orders --count=4',
            '→ Created drafts #DRF-991..994',
          ],
          afterApproveActivity: 'Đã gửi 4 báo giá Zalo OA & tạo đơn nháp eShop',
        },
        followUpSuggestions: [
          'Xem nội dung tin nhắn soạn cho Cty Minh Phát',
          'Nhắc lịch gọi lại sau 2 giờ nếu khách chưa đọc',
        ],
      },
    ],
    screen: {
      appName: 'Zalo OA · Hộp thư Kinh doanh',
      url: 'https://oa.zalo.me/manage/chat/b2b-queue',
      pageTitle: 'Hàng đợi tư vấn & báo giá Zalo OA (Sáng 12/12)',
      filters: [
        { id: 'all', label: 'Tất cả', count: 4 },
        { id: 'issue', label: 'Chờ gửi báo giá', count: 3 },
        { id: 'ready', label: 'Đã lên đơn nháp', count: 1 },
      ],
      columns: ['Khách hàng', 'Yêu cầu', 'Giá trị dự kiến', 'Trạng thái'],
      rows: [
        {
          id: 'z-r1',
          col1: 'Cty Minh Phát',
          col2: '15x Máy in HP + Mực',
          col3: '165.000.000 đ',
          status: 'warning',
          statusLabel: 'Chờ duyệt gửi',
          filterGroup: 'issue',
        },
        {
          id: 'z-r2',
          col1: 'BV Hoàn Mỹ',
          col2: '8x UPS APC 3KVA',
          col3: '118.000.000 đ',
          status: 'warning',
          statusLabel: 'Chờ duyệt gửi',
          filterGroup: 'issue',
        },
        {
          id: 'z-r3',
          col1: 'Trường Việt Úc',
          col2: '12x Switch PoE 24P',
          col3: '79.000.000 đ',
          status: 'warning',
          statusLabel: 'Chờ duyệt gửi',
          filterGroup: 'issue',
        },
        {
          id: 'z-r4',
          col1: 'Đại lý An Khang',
          col2: '50x Hộp mực 76A',
          col3: '50.000.000 đ',
          status: 'ok',
          statusLabel: 'Đã tạo nháp',
          filterGroup: 'ready',
        },
      ],
      cursorTargetRowIdx: 0,
      cursorActionLabel: 'Tư vấn Zalo OA',
    },
    terminalLines: [
      '$ runin-agent start --bot=@zalo-oa',
      '$ mcp.zalo.fetch_unread --since=07:30',
      '→ Found 14 messages · 4 high-intent B2B quote requests',
      '$ mcp.eshop.check_stock --rbac-role=sales (cost_price=MASKED)',
      '→ All 4 requests in stock · Drafted 4 quotes',
      '⏸ Waiting for approval: send_zalo_quotes (4 recipients)',
    ],
    activities: [
      { id: 'za1', time: '08:20:08', type: 'browse', text: 'Mở hộp thư Zalo OA Business' },
      { id: 'za2', time: '08:20:14', type: 'query', text: 'Tra tồn kho eShop (đã ẩn giá vốn MISA)' },
      { id: 'za3', time: '08:21:01', type: 'approval', text: 'Chờ xác nhận gửi 4 tin nhắn báo giá Zalo OA' },
    ],
  },
];

export const QUICK_STARTER_PROMPTS: {
  id: string;
  botId: BotId;
  title: string;
  prompt: string;
  tag: string;
}[] = [
  {
    id: 'sp-1',
    botId: 'misa',
    title: 'Đối soát eShop ↔ MISA tuần này',
    prompt: 'Mở eShop và MISA AMIS đối soát các đơn B2B tuần này, vẽ biểu đồ chênh lệch theo nhóm hàng rồi chuẩn bị xuất hóa đơn VAT.',
    tag: 'MISA AMIS · eShop',
  },
  {
    id: 'sp-2',
    botId: 'bidding',
    title: 'Bóc tách gói thầu BV 108',
    prompt: 'Quét hồ sơ mời thầu Gói BV 108, đối chiếu tồn kho 1.240 SKU trên eShop và tính biên lợi nhuận theo giá vốn MISA.',
    tag: 'Đấu thầu · RAG',
  },
  {
    id: 'sp-3',
    botId: 'zalo',
    title: 'Tổng hợp báo giá Zalo OA sáng nay',
    prompt: 'Kiểm tra các khách B2B hỏi báo giá trên Zalo OA từ đầu sáng, đối chiếu tồn kho eShop và soạn phản hồi sẵn.',
    tag: 'Zalo OA · Bán hàng',
  },
  {
    id: 'sp-4',
    botId: 'eshop',
    title: 'Cảnh báo SKU sắp hết hàng',
    prompt: 'Kiểm tra 1.240 SKU trên eShop, vẽ biểu đồ các nhóm hàng sắp chạm ngưỡng tồn tối thiểu và đề xuất phiếu nhập kho.',
    tag: 'Kho vận · eShop',
  },
];

export const EXTERNAL_AGENT_FRAMEWORKS = [
  { id: 'langgraph', name: 'LangGraph', tag: 'Stateful Agent' },
  { id: 'google-adk', name: 'Google ADK', tag: 'Multi-Agent' },
  { id: 'claude-sdk', name: 'Claude Agent SDK', tag: 'Tool Use' },
  { id: 'crewai', name: 'CrewAI', tag: 'Role Crew' },
  { id: 'llamaindex', name: 'LlamaIndex', tag: 'RAG Engine' },
  { id: 'mcp-custom', name: 'Custom MCP / HTTP', tag: 'AG-UI Protocol' },
];
