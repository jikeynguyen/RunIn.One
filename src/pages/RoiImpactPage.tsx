import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatVnd } from '../data/mockData';

const BEFORE_AFTER_ROWS = [
  {
    process: 'Đọc hồ sơ mời thầu & đối chiếu >1.200 mã SKU',
    before: '1,5 – 2 ngày / gói (đọc tay, dò Excel giá & hỏi kho)',
    after: '15 – 25 phút / gói (AI OCR + tự check tồn kho eShop & giá vốn MISA)',
    gain: 'Giảm ~85% thời gian',
  },
  {
    process: 'Đối soát đơn hàng eShop ↔ MISA AMIS & xuất HĐĐT',
    before: '2 – 3 giờ / ngày, dễ sai sót nhập liệu 2 lần',
    after: '15 phút / ngày (tự cảnh báo đơn lệch, 1 click xuất HĐĐT)',
    gain: 'Giảm ~80% thao tác lặp',
  },
  {
    process: 'Tổng hợp báo cáo kinh doanh cho Ban Giám đốc',
    before: 'Nửa ngày mỗi tuần gom file từ 5 phòng ban',
    after: 'Realtime trên 1 Dashboard + Bản tin sáng 08:00 tự động',
    gain: 'Ra quyết định tức thì',
  },
  {
    process: 'Tư vấn khách hàng B2B qua Zalo OA',
    before: '15 – 30 phút (phải gọi kho check tồn & hỏi giá kế toán)',
    after: '1 – 2 phút (AI Copilot tra tồn kho realtime & soạn báo giá)',
    gain: 'Tăng tốc phản hồi 10x',
  },
  {
    process: 'Phê duyệt & theo dõi giao việc liên phòng ban',
    before: 'Rời rạc qua tin nhắn Zalo cá nhân, dễ sót đầu việc',
    after: 'Duyệt 1 click (HITL) → tự sinh task & theo dõi tiến độ tập trung',
    gain: 'Minh bạch 100% trách nhiệm',
  },
];

export const RoiImpactPage: React.FC = () => {
  const [tendersPerMonth, setTendersPerMonth] = useState(12);
  const [ordersPerMonth, setOrdersPerMonth] = useState(450);
  const [staffCount, setStaffCount] = useState(25);

  // Conservative, transparent estimation formulas
  const hoursSavedBidding = tendersPerMonth * 10; // ~10h saved per tender package
  const hoursSavedOps = Math.round(ordersPerMonth * 0.12); // ~7 mins saved per order (Zalo + eShop + MISA)
  const hoursSavedReporting = staffCount * 3; // ~3h/month/staff on manual reporting & lookup
  const totalHoursSavedMonth = hoursSavedBidding + hoursSavedOps + hoursSavedReporting;

  const avgHourlyCostVnd = 110_000; // conservative loaded cost per working hour
  const monthlySavingVnd = totalHoursSavedMonth * avgHourlyCostVnd;
  const yearlySavingVnd = monthlySavingVnd * 12;
  const estimatedProjectCost = 500_000_000;
  const paybackMonths = Math.max(1, Math.round((estimatedProjectCost / monthlySavingVnd) * 10) / 10);

  const paybackSeries = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      return {
        month: `Tháng ${m}`,
        cumulativeSaving: Math.round((monthlySavingVnd * m) / 1_000_000),
        investmentCost: Math.round(estimatedProjectCost / 1_000_000),
      };
    });
  }, [monthlySavingVnd]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Hiệu quả vận hành & Ước tính ROI cho RunIn One</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Đối chiếu trực tiếp cách làm việc <strong>Trước vs Sau</strong> khi triển khai nền tảng và công cụ ước tính giờ
          công, chi phí tiết kiệm theo quy mô thực tế.
        </p>
      </div>

      {/* Interactive ROI Calculator */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="h-5 w-5 text-[#2563EB]" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Công cụ ước tính nhanh hiệu quả đầu tư (ROI)</h2>
            <p className="text-xs text-slate-500">Kéo thanh trượt theo khối lượng công việc thực tế của RunIn One</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sliders */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700">Số hồ sơ đấu thầu xử lý / tháng</span>
                <span className="font-bold text-[#1B365D]">{tendersPerMonth} gói / tháng</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={tendersPerMonth}
                onChange={(e) => setTendersPerMonth(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700">Số đơn hàng eShop ↔ MISA / tháng</span>
                <span className="font-bold text-[#1B365D]">{ordersPerMonth} đơn / tháng</span>
              </div>
              <input
                type="range"
                min={100}
                max={2000}
                step={50}
                value={ordersPerMonth}
                onChange={(e) => setOrdersPerMonth(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700">Nhân sự sử dụng nền tảng (Đấu thầu, Sales, Kế toán, BGD)</span>
                <span className="font-bold text-[#1B365D]">{staffCount} nhân sự</span>
              </div>
              <input
                type="range"
                min={10}
                max={80}
                step={5}
                value={staffCount}
                onChange={(e) => setStaffCount(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
            </div>
          </div>

          {/* Calculated Output Cards */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200">
              <div className="flex items-center gap-1.5 text-xs text-blue-700 font-medium">
                <Clock className="h-3.5 w-3.5" /> Giờ công tiết kiệm
              </div>
              <div className="text-2xl font-bold text-[#1B365D] mt-2">{totalHoursSavedMonth} giờ</div>
              <div className="text-[11px] text-slate-600 mt-1">mỗi tháng (~{(totalHoursSavedMonth / 160).toFixed(1)} FTE)</div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                <TrendingUp className="h-3.5 w-3.5" /> Quy đổi tiết kiệm / năm
              </div>
              <div className="text-xl font-bold text-emerald-800 mt-2">{formatVnd(yearlySavingVnd)}</div>
              <div className="text-[11px] text-slate-600 mt-1">{formatVnd(monthlySavingVnd)} / tháng</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 text-white">
              <div className="text-xs text-blue-200 font-medium">Hoàn vốn dự kiến</div>
              <div className="text-2xl font-bold mt-2">~{paybackMonths} tháng</div>
              <div className="text-[11px] text-slate-300 mt-1">So với mức đầu tư V1 (~500tr)</div>
            </div>
          </div>
        </div>

        {/* Live 12-Month Payback Chart */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Biểu đồ tích lũy tiền tiết kiệm vs Chi phí đầu tư V1 qua 12 tháng (Triệu VNĐ)
              </h3>
              <p className="text-[11px] text-slate-500">
                Đường xanh cắt đường ngang 500 triệu là điểm hoàn vốn — thử kéo thanh trượt ở trên để xem biểu đồ thay đổi ngay
              </p>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full self-start">
              Lợi ích ròng năm 1: +{formatVnd(Math.max(0, yearlySavingVnd - estimatedProjectCost))}
            </span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={paybackSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="savingGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit="tr" />
                <Tooltip
                  formatter={(v: number, name: string) => [`${v.toLocaleString('vi-VN')} triệu VNĐ`, name]}
                  contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={500} stroke="#F59E0B" strokeDasharray="5 5" label={{ value: 'Mốc đầu tư 500tr', position: 'insideTopRight', fill: '#B45309', fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="cumulativeSaving"
                  name="Tiết kiệm tích lũy"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#savingGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Before vs After Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">So sánh quy trình vận hành: Trước & Sau khi triển khai</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 font-semibold">Nghiệp vụ cốt lõi</th>
                <th className="py-3 px-4 font-semibold">Hiện trạng (Thủ công, rời rạc)</th>
                <th className="py-3 px-4 font-semibold">Khi có RunIn One AI Hub</th>
                <th className="py-3 px-4 font-semibold">Giá trị mang lại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {BEFORE_AFTER_ROWS.map((row) => (
                <tr key={row.process} className="bg-white hover:bg-slate-50/50">
                  <td className="py-3.5 px-4 font-semibold text-slate-900 max-w-[220px]">{row.process}</td>
                  <td className="py-3.5 px-4 text-slate-600 max-w-[260px]">{row.before}</td>
                  <td className="py-3.5 px-4 text-slate-800 font-medium max-w-[300px]">
                    <div className="flex items-start gap-1.5">
                      <ArrowRight className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{row.after}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                      <CheckCircle2 className="h-3 w-3" /> {row.gain}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
