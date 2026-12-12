import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2 } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { MemoryDiamondGlyph } from '../brand/BrandIcons';

const COMPOUNDING_DATA = [
  { month: 'T1', rentedAi: 45, ownedRunIn: 48 },
  { month: 'T2', rentedAi: 45, ownedRunIn: 56 },
  { month: 'T3', rentedAi: 46, ownedRunIn: 65 },
  { month: 'T4', rentedAi: 46, ownedRunIn: 73 },
  { month: 'T6', rentedAi: 46, ownedRunIn: 84 },
  { month: 'T9', rentedAi: 47, ownedRunIn: 91 },
  { month: 'T12', rentedAi: 47, ownedRunIn: 97 },
];

export const CompoundingMemoryCard: React.FC = () => {
  const { learnedMemories } = useDemo();

  return (
    <div className="ri-card rounded-xl p-5 lg:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#dce5f0]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#193c83]">
            <MemoryDiamondGlyph className="h-3.5 w-3.5" />
            TRỤ CỘT 04 · HỌC HỎI &amp; TRÍ TUỆ TÍCH LŨY
          </div>
          <h2 className="text-lg font-bold tracking-tight text-[#193c83] mt-1">
            Mô hình có thể thuê. Trí tuệ tích lũy thuộc về bạn.
          </h2>
          <p className="text-xs text-[#556579] mt-0.5">
            Mỗi lần đội ngũ sửa gợi ý hoặc Ban Giám đốc phê duyệt, RunIn.One tự động lưu thành quy tắc nội bộ — càng dùng
            lâu hệ thống càng chính xác.
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#193c83] bg-[#edf3fc] border border-[#dce5f0] px-3 py-1 rounded-md self-start">
          {learnedMemories.length} quy tắc đã tích lũy
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Enterprise Memory Feed */}
        <div className="lg:col-span-6 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#556579]">
            Trí nhớ doanh nghiệp (Cập nhật tự động từ phản hồi &amp; phê duyệt)
          </div>
          {learnedMemories.map((mem) => (
            <div
              key={mem.id}
              className={`p-3.5 rounded-lg border transition-all ${
                mem.isNew
                  ? 'bg-[#edf3fc] border-[#244ccb] shadow-xs'
                  : 'bg-[#f5f7fb]/70 border-[#dce5f0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#193c83]">
                  {mem.category}
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                    mem.isNew
                      ? 'bg-[#244ccb] text-white'
                      : 'bg-white text-[#556579] border border-[#dce5f0]'
                  }`}
                >
                  {mem.isNew ? 'Vừa cập nhật' : mem.learnedAt}
                </span>
              </div>
              <p className="text-xs text-[#1d2d42] leading-relaxed font-medium">{mem.rule}</p>
              <div className="flex items-center gap-1.5 text-[10.5px] text-[#556579] mt-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                <span>{mem.source}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Compounding Intelligence Curve */}
        <div className="lg:col-span-6 bg-[#f5f7fb]/70 rounded-xl border border-[#dce5f0] p-4">
          <div className="mb-3">
            <div className="text-xs font-bold text-[#193c83]">
              Độ chính xác &amp; thấu hiểu nghiệp vụ theo thời gian (12 tháng)
            </div>
            <div className="text-[11px] text-[#556579] mt-0.5">
              So sánh AI đi thuê rời rạc (ChatGPT) vs Trí tuệ sở hữu trên RunIn.One
            </div>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={COMPOUNDING_DATA} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="riCompoundGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#193c83" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#193c83" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#dce5f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#556579' }} />
                <YAxis domain={[30, 100]} tick={{ fontSize: 11, fill: '#556579' }} unit="%" />
                <Tooltip
                  formatter={(v: number, name: string) => [`${v}%`, name]}
                  contentStyle={{ borderRadius: 8, fontSize: 12, borderColor: '#dce5f0' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="ownedRunIn"
                  name="Trí tuệ sở hữu (RunIn.One)"
                  stroke="#193c83"
                  strokeWidth={2.5}
                  fill="url(#riCompoundGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="rentedAi"
                  name="AI đi thuê rời rạc (ChatGPT)"
                  stroke="#94a3b8"
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
