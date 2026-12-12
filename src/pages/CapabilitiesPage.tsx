import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Users,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

const CASE_STUDIES = [
  {
    name: 'Alpha Bidding Intelligence System',
    period: '06/2025 – 05/2026',
    stack: 'Microsoft Fabric • PySpark • Delta Lake • T-SQL • NetSuite API • HCSS API • Power BI',
    summary: [
      'Thiết kế pipeline ETL/ELT 4 tầng (Landing → Raw → Silver → Gold) hợp nhất dữ liệu tài chính (NetSuite) và đấu thầu (HCSS).',
      'Xây dựng cơ chế đồng bộ gia tăng theo mốc thời gian (watermark), kiểm tra chất lượng dữ liệu, cách ly bản ghi lỗi (quarantine) và truy vết dữ liệu.',
    ],
    connection: 'Áp dụng trực tiếp mô hình chuẩn hóa nhiều tầng và cách ly dữ liệu lỗi vào Data Hub hợp nhất MISA, eShop, OneOffice HRM và Đấu thầu của RunIn One.',
  },
  {
    name: 'Phong Vũ AI Sales Agent',
    period: 'Quy mô 4.025 SKU',
    stack: 'TypeScript • Bun • React 19 • Google Gemini • GraphRAG • Rule Engine • MCP Server',
    summary: [
      'Chuẩn hóa 4.025 mã sản phẩm thành đồ thị tri thức (GraphRAG) kết hợp Rule Engine kiểm tra tương thích dưới 5ms và tự đề xuất mã thay thế.',
      'Tách bạch dữ liệu tri thức và dữ liệu giá/tồn kho realtime, đóng gói chuẩn MCP Server và áp dụng bước xác nhận của con người (HITL).',
    ],
    connection: 'Áp dụng cách tổ chức GraphRAG + Rule Engine + HITL cho danh mục >1.000 mã sản phẩm và AI Agent Đấu thầu / Kinh doanh của RunIn One.',
  },
  {
    name: 'Dự án Tự động hóa MISA & Zalo OA',
    period: 'Tích hợp hệ sinh thái VN',
    stack: 'MISA Open API • Hóa đơn điện tử • Zalo OA Official API • Webhook Chatbot',
    summary: [
      'Kết nối phần mềm kế toán MISA và tự động hóa quy trình xuất hóa đơn điện tử.',
      'Xây dựng Chatbot trên Zalo OA phục vụ trao đổi, tư vấn và xử lý yêu cầu khách hàng.',
    ],
    connection: 'Tận dụng kinh nghiệm làm việc trực tiếp với cấu trúc API/Webhook của MISA và Zalo OA khi triển khai cho RunIn One.',
  },
];

const EFFORT_DATA = [
  { name: 'Nền tảng & Tích hợp 6 hệ thống', value: 37, color: '#0B132B' },
  { name: 'Dashboard, 3 AI Agent & Workflow', value: 22, color: '#1D4ED8' },
  { name: 'Kiểm thử, UAT & Triển khai', value: 8, color: '#059669' },
  { name: 'Dự phòng kỹ thuật', value: 5, color: '#F59E0B' },
  { name: 'Họp, review & phối hợp', value: 18, color: '#94A3B8' },
];

const FAQS = [
  {
    q: 'Có phải trả phí bản quyền (license) hàng tháng theo từng tài khoản nhân viên không?',
    a: 'Không. Nền tảng sử dụng lõi mã nguồn mở NocoBase (giấy phép Apache-2.0), doanh nghiệp chủ động vận hành và không phát sinh phí theo số lượng người dùng. Chỉ có chi phí hạ tầng server và lưu lượng API AI (nếu dùng Cloud AI).',
  },
  {
    q: 'Nếu phần mềm đấu thầu hoặc OneOffice HRM hiện tại chưa có API đầy đủ thì xử lý thế nào?',
    a: 'Trong Tuần 1, đội ngũ sẽ khảo sát và kiểm thử trực tiếp API của cả 6 hệ thống. Với hệ thống chưa mở API phù hợp, nền tảng có sẵn luồng import Excel/CSV tự động hoặc đọc OCR file PDF để không làm tắc tiến độ.',
  },
  {
    q: 'Tích hợp Zalo có đụng chạm vào tài khoản Zalo cá nhân của nhân viên không?',
    a: 'Không. Hệ thống chỉ tích hợp qua Zalo OA Official API chính thức của doanh nghiệp, đảm bảo tuân thủ chính sách và bảo mật hội thoại.',
  },
  {
    q: 'Dữ liệu giá vốn MISA và hồ sơ đấu thầu mật có sợ bị lộ khi dùng AI không?',
    a: 'Hệ thống hỗ trợ chọn chế độ AI On-Prem (chạy trực tiếp trong hạ tầng nội bộ doanh nghiệp) cho tài liệu nhạy cảm, kết hợp phân quyền theo phòng ban và kiểm soát chi phí bằng Quota Monitor.',
  },
  {
    q: 'Sau 6 tuần Go-Live V1, hệ thống có dễ mở rộng thêm tính năng mới không?',
    a: 'Có. Nhờ kiến trúc Custom Plugin của NocoBase, sau khi V1 vận hành ổn định, RunIn One có thể mở rộng thêm AI Agent mới, thêm quy trình liên phòng ban hoặc đồng bộ ghi ngược 2 chiều ở Phase 2 mà không phải đập đi làm lại.',
  },
];

export const CapabilitiesPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
          <Briefcase className="h-3 w-3" /> Dự án liên quan • Kế hoạch 6 tuần • Câu hỏi thường gặp
        </div>
        <h1 className="text-xl font-bold text-slate-900 mt-1.5">
          Hồ sơ Dự án Liên quan &amp; Kế hoạch Triển khai 6 Tuần
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Tổng hợp các dự án tương đồng đã thực hiện, cơ cấu nguồn lực 3 Developer trong 6 tuần và giải đáp các câu hỏi
          thường gặp trước khi triển khai.
        </p>
      </div>

      {/* 3 Related Case Studies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {CASE_STUDIES.map((cs) => (
          <div
            key={cs.name}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  {cs.period}
                </span>
              </div>
              <h2 className="text-sm font-bold text-slate-900">{cs.name}</h2>
              <div className="text-[11px] font-mono text-slate-500">{cs.stack}</div>
              <ul className="space-y-1.5 pt-1 text-xs text-slate-700">
                {cs.summary.map((line) => (
                  <li key={line} className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700">
              <strong className="text-[#0B132B]">Điểm kết nối với RunIn One:</strong> {cs.connection}
            </div>
          </div>
        ))}
      </div>

      {/* Team Allocation & 90 Man-days Effort Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Đội ngũ triển khai 6 tuần (3 Developer toàn thời gian)</h2>
              <p className="text-xs text-slate-500">Tổng nguồn lực: 90 ngày công • Mốc MVP cuối Tuần 3 • Go-Live Tuần 6</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {[
              {
                role: 'Dev 1 — Tech Lead / Backend',
                scope: 'Kiến trúc NocoBase Core, tích hợp MISA AMIS, OneOffice HRM, Zalo OA, chuẩn hóa Data Hub, bảo mật & DevOps.',
              },
              {
                role: 'Dev 2 — Full-stack Developer',
                scope: 'Custom giao diện NocoBase, tích hợp eShop, quản lý 1.240 SKU, Dashboard điều hành, Phê duyệt & Giao việc.',
              },
              {
                role: 'Dev 3 — AI Engineer / Backend',
                scope: 'Kho tài liệu RAG + OCR, tích hợp phần mềm đấu thầu, 3 AI Agent nghiệp vụ và 3 Workflow tự động liên phòng ban.',
              },
            ].map((member) => (
              <div key={member.role} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-xs font-bold text-[#0B132B]">{member.role}</div>
                <p className="text-xs text-slate-600 mt-1">{member.scope}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Phân bổ 90 ngày công triển khai Production V1</h2>
            <p className="text-xs text-slate-500 mt-0.5">72 ngày công sản xuất (gồm 5 ngày dự phòng) + 18 ngày họp, review &amp; phối hợp</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center my-2">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={EFFORT_DATA}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {EFFORT_DATA.map((e) => (
                      <Cell key={e.name} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${v} ngày công`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {EFFORT_DATA.map((e) => (
                <div key={e.name} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-slate-700 truncate">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                    <span className="truncate">{e.name}</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900 shrink-0">{e.value} MD</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Executive FAQ Accordion */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-blue-700" />
          <h2 className="text-sm font-bold text-slate-900">Câu hỏi thường gặp từ Ban Giám đốc trước khi triển khai</h2>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="bg-white">
                <button
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer"
                >
                  <span className="text-xs font-bold text-slate-900">{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-slate-600 leading-relaxed bg-slate-50/60">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
