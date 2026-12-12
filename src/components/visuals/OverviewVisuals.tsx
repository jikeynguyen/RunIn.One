import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { NexusIcon, StoryStepIcon } from '../brand/BrandIcons';

const TIME_COMPARE_DATA = [
  { task: 'Làm 1 hồ sơ thầu', beforeMin: 900, afterMin: 20 },
  { task: 'Gom báo cáo tuần', beforeMin: 240, afterMin: 2 },
  { task: 'Đối soát MISA/ngày', beforeMin: 150, afterMin: 15 },
  { task: 'Trả lời khách Zalo', beforeMin: 25, afterMin: 1 },
];

const WORKDAY_BEFORE = [
  { name: 'Tìm file, hỏi kho, nhập liệu', value: 65, color: '#94A3B8' },
  { name: 'Chăm khách & chốt việc', value: 35, color: '#E2E8F0' },
];

const WORKDAY_AFTER = [
  { name: 'Chăm khách & ra quyết định', value: 82, color: '#1D4ED8' },
  { name: 'Kiểm duyệt đề xuất hệ thống', value: 18, color: '#BFDBFE' },
];

export const BeforeAfterSvgDiagram: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* BEFORE: Editorial Tangled Schematic */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
        <div className="flex items-center justify-between mb-3.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            Hiện trạng — Vận hành rời rạc
          </span>
          <span className="text-[11px] text-slate-400 font-medium">Chuyển dữ liệu thủ công</span>
        </div>

        <div className="flex-1 flex items-center justify-center bg-[#FAFAFC] rounded-xl border border-slate-200/80 p-3">
          <svg viewBox="0 0 460 250" className="w-full h-auto max-h-[250px]" role="img" aria-label="Sơ đồ vận hành thủ công rời rạc">
            <defs>
              <pattern id="dotGridBefore" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.9" fill="#CBD5E1" fillOpacity="0.55" />
              </pattern>
            </defs>
            <rect width="460" height="250" fill="url(#dotGridBefore)" rx="8" />

            {/* Fragmented dashed connectors */}
            <g stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" fill="none">
              <path d="M 104 45 C 160 45, 165 125, 212 125" />
              <path d="M 104 95 C 155 95, 170 128, 212 125" />
              <path d="M 104 145 C 155 155, 170 122, 212 125" />
              <path d="M 104 195 C 165 200, 170 130, 212 125" />
              <path d="M 104 45 C 138 118, 132 178, 104 195" stroke="#FDA4AF" />
              <path d="M 104 95 C 148 112, 148 164, 104 145" stroke="#FDA4AF" />
              <path d="M 288 125 C 320 82, 326 65, 352 65" />
              <path d="M 288 125 L 352 125" />
              <path d="M 288 125 C 320 168, 326 185, 352 185" />
            </g>

            {/* Left: 4 source groups */}
            {[
              { y: 28, label: 'Đấu thầu' },
              { y: 78, label: 'eShop / Kho' },
              { y: 128, label: 'MISA AMIS' },
              { y: 178, label: 'Zalo & HRM' },
            ].map((item) => (
              <g key={item.label}>
                <rect x="12" y={item.y} width="92" height="34" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
                <text x="58" y={item.y + 21} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#334155">
                  {item.label}
                </text>
              </g>
            ))}

            {/* Center: Manual Bottleneck Node */}
            <rect x="206" y="87" width="84" height="76" rx="14" fill="#FFFFFF" stroke="#FB7185" strokeWidth="1.6" />
            <text x="248" y="120" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">
              Gom tay
            </text>
            <text x="248" y="137" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="#E11D48">
              Excel • Điện thoại
            </text>

            {/* Subtle friction tags */}
            <rect x="160" y="18" width="114" height="22" rx="6" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="1" />
            <text x="217" y="32" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#9F1239">
              Hỏi kho qua tin nhắn
            </text>

            <rect x="158" y="208" width="124" height="22" rx="6" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="1" />
            <text x="220" y="222" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#9F1239">
              Nhập lại 2 lần sang MISA
            </text>

            {/* Right: Delayed outputs */}
            {[
              { y: 48, label: 'Chờ báo cáo' },
              { y: 108, label: 'Dễ lệch số liệu' },
              { y: 168, label: 'Trôi đầu việc' },
            ].map((out) => (
              <g key={out.label}>
                <rect x="352" y={out.y} width="96" height="34" rx="8" fill="#FFFFFF" stroke="#FECDD3" strokeWidth="1.2" />
                <text x="400" y={out.y + 21} textAnchor="middle" fontSize="10" fontWeight="600" fill="#881337">
                  {out.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <p className="text-xs text-slate-600 mt-3 leading-relaxed">
          Mỗi bộ phận vận hành trên một công cụ độc lập. Khi cần làm hồ sơ thầu hay báo cáo lãnh đạo, nhân sự phải tổng
          hợp thủ công qua Excel và tin nhắn, dễ phát sinh sai lệch.
        </p>
      </div>

      {/* AFTER: Editorial Stripe/Linear-grade Unified Hub Schematic */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
        <div className="flex items-center justify-between mb-3.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B132B] bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-md">
            <NexusIcon className="h-3.5 w-3.5 text-blue-600" />
            Đề xuất — RunIn One AI Hub
          </span>
          <span className="text-[11px] text-emerald-700 font-semibold">Đồng bộ tự động về 1 trạm</span>
        </div>

        <div className="flex-1 flex items-center justify-center bg-[#F8FAFC] rounded-xl border border-slate-200/80 p-3">
          <svg viewBox="0 0 460 250" className="w-full h-auto max-h-[250px]" role="img" aria-label="Sơ đồ hệ thống RunIn One AI Hub hợp nhất">
            <defs>
              <pattern id="dotGridAfter" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.9" fill="#94A3B8" fillOpacity="0.35" />
              </pattern>
              <linearGradient id="hubStroke" x1="196" y1="80" x2="300" y2="170" gradientUnits="userSpaceOnUse">
                <stop stopColor="#38BDF8" />
                <stop offset="1" stopColor="#2563EB" />
              </linearGradient>
            </defs>
            <rect width="460" height="250" fill="url(#dotGridAfter)" rx="8" />

            {/* Clean architectural conduits */}
            <g stroke="#93C5FD" strokeWidth="1.7" fill="none">
              <path id="in1" d="M 104 45 C 148 45, 162 110, 198 114" />
              <path id="in2" d="M 104 95 C 148 95, 162 120, 198 121" />
              <path id="in3" d="M 104 145 C 148 145, 162 130, 198 129" />
              <path id="in4" d="M 104 195 C 148 195, 162 140, 198 136" />

              <path id="out1" d="M 298 114 C 325 110, 330 65, 352 65" stroke="#6EE7B7" />
              <path id="out2" d="M 298 125 L 352 125" stroke="#6EE7B7" />
              <path id="out3" d="M 298 136 C 325 140, 330 185, 352 185" stroke="#6EE7B7" />
            </g>

            {/* Precision flowing signal pulses */}
            <circle r="3" fill="#2563EB">
              <animateMotion dur="2.4s" repeatCount="indefinite">
                <mpath href="#in1" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#2563EB">
              <animateMotion dur="2.6s" repeatCount="indefinite" begin="0.5s">
                <mpath href="#in2" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#2563EB">
              <animateMotion dur="2.5s" repeatCount="indefinite" begin="1s">
                <mpath href="#in3" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#2563EB">
              <animateMotion dur="2.7s" repeatCount="indefinite" begin="1.4s">
                <mpath href="#in4" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#059669">
              <animateMotion dur="2.2s" repeatCount="indefinite" begin="0.3s">
                <mpath href="#out1" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#059669">
              <animateMotion dur="2.2s" repeatCount="indefinite" begin="0.8s">
                <mpath href="#out2" />
              </animateMotion>
            </circle>
            <circle r="3" fill="#059669">
              <animateMotion dur="2.2s" repeatCount="indefinite" begin="1.3s">
                <mpath href="#out3" />
              </animateMotion>
            </circle>

            {/* Left: 6 Existing Apps kept intact */}
            {[
              { y: 28, label: 'Đấu thầu' },
              { y: 78, label: 'eShop / Kho' },
              { y: 128, label: 'MISA AMIS' },
              { y: 178, label: 'Zalo & HRM' },
            ].map((item) => (
              <g key={item.label}>
                <rect x="12" y={item.y} width="92" height="34" rx="8" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.2" />
                <text x="58" y={item.y + 21} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0F172A">
                  {item.label}
                </text>
              </g>
            ))}

            {/* Center: Bespoke RunIn One Hub with integrated R monogram */}
            <rect x="198" y="80" width="100" height="90" rx="16" fill="#0B132B" stroke="url(#hubStroke)" strokeWidth="1.8" />
            {/* Mini R Monogram inside hub */}
            <g transform="translate(234, 92) scale(0.7)">
              <path
                d="M11.5 29V11H21.2C24.8 11 27.6 13.6 27.6 16.9C27.6 20.2 24.8 22.8 21.2 22.8H16"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path d="M21.2 22.8L28.5 29" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="16" cy="16.9" r="2.2" fill="#38BDF8" />
            </g>
            <text x="248" y="135" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF">
              RUNIN ONE
            </text>
            <text x="248" y="150" textAnchor="middle" fontSize="8.8" fontWeight="500" fill="#93C5FD">
              Data Hub &amp; AI Core
            </text>

            {/* Right: Clean Outcomes */}
            {[
              { y: 48, label: 'Duyệt 1 click' },
              { y: 108, label: 'Số liệu đồng nhất' },
              { y: 168, label: 'Tự giao việc' },
            ].map((out) => (
              <g key={out.label}>
                <rect x="352" y={out.y} width="96" height="34" rx="8" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="1.2" />
                <text x="400" y={out.y + 21} textAnchor="middle" fontSize="10" fontWeight="700" fill="#065F46">
                  {out.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <p className="text-xs text-slate-600 mt-3 leading-relaxed">
          Giữ nguyên toàn bộ 6 phần mềm hiện có. Hệ thống tự động hợp nhất dữ liệu về một trung tâm, đối chiếu tồn kho
          &amp; giá vốn theo thời gian thực và hỗ trợ lãnh đạo duyệt nhanh trên một màn hình.
        </p>
      </div>
    </div>
  );
};

export const OverviewChartsSection: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Chart 1: Time Comparison Bar Chart */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#1D4ED8]" />
              So sánh thời gian xử lý: Thủ công vs Có hệ thống (Phút)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cột xám là thời gian làm thủ công hiện tại — Cột xanh là thời gian khi có RunIn One AI Hub
            </p>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={TIME_COMPARE_DATA} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} unit="p" />
              <YAxis type="category" dataKey="task" width={125} tick={{ fontSize: 11.5, fill: '#0f172a', fontWeight: 600 }} />
              <Tooltip
                formatter={(value: number, name: string) => [`${value} phút`, name]}
                contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#e2e8f0' }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="beforeMin" name="Làm thủ công (Trước)" fill="#CBD5E1" radius={[0, 6, 6, 0]} barSize={14} />
              <Bar dataKey="afterMin" name="RunIn One AI Hub (Sau)" fill="#1D4ED8" radius={[0, 6, 6, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Workday Shift Donut Charts */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Cơ cấu thời gian làm việc trong ngày của nhân sự</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Chuyển dịch từ 65% tác vụ tìm kiếm &amp; nhập liệu sang 82% thời gian tạo giá trị kinh doanh
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 my-2">
          <div className="text-center">
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={WORKDAY_BEFORE}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={52}
                    paddingAngle={3}
                  >
                    {WORKDAY_BEFORE.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="text-xs font-bold text-slate-600">Trước đây</div>
            <div className="text-[11px] text-slate-500 font-medium">65% tìm file &amp; nhập tay</div>
          </div>

          <div className="text-center">
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={WORKDAY_AFTER}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={52}
                    paddingAngle={3}
                  >
                    {WORKDAY_AFTER.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="text-xs font-bold text-[#0B132B]">RunIn One AI Hub</div>
            <div className="text-[11px] text-emerald-700 font-semibold">82% chăm khách &amp; chốt đơn</div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Hệ thống tự xử lý khâu gom và đối chiếu dữ liệu để nhân sự tập trung vào khách hàng và quyết định.</span>
        </div>
      </div>
    </div>
  );
};

export const SimpleEverydayStory: React.FC<{ onTryNow: () => void }> = ({ onTryNow }) => {
  const steps: { num: 1 | 2 | 3 | 4; title: string; plain: string }[] = [
    {
      num: 1,
      title: 'Tiếp nhận yêu cầu',
      plain: 'Khách gửi hồ sơ mời thầu 38 trang hoặc nhắn tin hỏi mua hàng qua Zalo OA.',
    },
    {
      num: 2,
      title: 'Tự động kiểm tra kho & giá',
      plain: 'Hệ thống tự tra cứu tồn kho trên eShop, lấy giá vốn trên MISA và gợi ý mã thay thế nếu thiếu.',
    },
    {
      num: 3,
      title: 'Lãnh đạo xem & phê duyệt',
      plain: 'Ban Giám đốc thấy ngay biên lợi nhuận cùng nguồn đối chiếu, chỉ cần bấm 1 nút Phê duyệt.',
    },
    {
      num: 4,
      title: 'Tự chia việc & theo dõi',
      plain: 'Kinh doanh nhận việc chào giá, Kế toán nhận việc giữ kho & xuất hóa đơn; tiến độ tự báo về Sếp.',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            4 bước vận hành cốt lõi — Nhìn là hiểu ngay
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quy trình khép kín từ lúc nhận yêu cầu đến khi hoàn tất giao việc, không cần kiến thức kỹ thuật
          </p>
        </div>
        <button
          onClick={onTryNow}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer self-start"
        >
          Chạy thử 4 bước này <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {steps.map((s) => (
          <div
            key={s.num}
            className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFAFC] hover:border-blue-300/80 transition-colors space-y-3"
          >
            <div className="flex items-center justify-between">
              <StoryStepIcon step={s.num} className="h-9 w-9" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white text-slate-500 border border-slate-200">
                0{s.num}
              </span>
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{s.title}</div>
              <p className="text-xs text-slate-600 leading-relaxed mt-1">{s.plain}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
