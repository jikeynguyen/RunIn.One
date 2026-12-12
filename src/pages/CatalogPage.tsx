import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Lock,
  Package,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDemo } from '../context/DemoContext';
import { formatVnd } from '../data/mockData';

interface UnifiedSku {
  sku: string;
  name: string;
  category: string;
  eshopCode: string;
  misaCode: string;
  stock: number;
  minStock: number;
  misaCost: number;
  sellPrice: number;
  biddingUsedCount: number;
}

const SAMPLE_SKUS: UnifiedSku[] = [
  {
    sku: 'RIO-AV-4500',
    name: 'Máy chiếu doanh nghiệp ProBeam 4600Lm Full HD',
    category: 'Thiết bị văn phòng',
    eshopCode: 'ESP-1042',
    misaCode: 'VT-AV-4500',
    stock: 18,
    minStock: 10,
    misaCost: 22_500_000,
    sellPrice: 28_900_000,
    biddingUsedCount: 6,
  },
  {
    sku: 'RIO-ST-502',
    name: 'Tủ thép kỹ thuật 5 tầng tiêu chuẩn 150kg',
    category: 'Vật tư kỹ thuật',
    eshopCode: 'ESP-2088',
    misaCode: 'VT-ST-502',
    stock: 16,
    minStock: 25,
    misaCost: 4_800_000,
    sellPrice: 6_400_000,
    biddingUsedCount: 9,
  },
  {
    sku: 'RIO-ST-508P',
    name: 'Tủ thép kỹ thuật 5 tầng Heavy-Duty 180kg',
    category: 'Vật tư kỹ thuật',
    eshopCode: 'ESP-2094',
    misaCode: 'VT-ST-508P',
    stock: 45,
    minStock: 20,
    misaCost: 5_100_000,
    sellPrice: 6_750_000,
    biddingUsedCount: 4,
  },
  {
    sku: 'RIO-PW-1500',
    name: 'Bộ lưu điện 1500VA Line-Interactive',
    category: 'Nguồn & Điện công nghiệp',
    eshopCode: 'ESP-3110',
    misaCode: 'VT-PW-1500',
    stock: 30,
    minStock: 15,
    misaCost: 6_200_000,
    sellPrice: 8_100_000,
    biddingUsedCount: 5,
  },
  {
    sku: 'RIO-PW-2000X',
    name: 'Bộ lưu điện 2000VA True Online Sinewave + chống sét',
    category: 'Nguồn & Điện công nghiệp',
    eshopCode: 'ESP-3125',
    misaCode: 'VT-PW-2000X',
    stock: 32,
    minStock: 15,
    misaCost: 8_400_000,
    sellPrice: 11_200_000,
    biddingUsedCount: 11,
  },
  {
    sku: 'RIO-AC-900',
    name: 'Bộ vật tư & phụ kiện lắp đặt đồng bộ chuẩn dự án',
    category: 'Phụ kiện & Tiêu hao',
    eshopCode: 'ESP-9001',
    misaCode: 'VT-AC-900',
    stock: 110,
    minStock: 40,
    misaCost: 2_650_000,
    sellPrice: 3_750_000,
    biddingUsedCount: 14,
  },
  {
    sku: 'RIO-CL-320',
    name: 'Cảm biến nhiệt độ kho lạnh chuẩn IoT cảnh báo tự động',
    category: 'Vật tư kỹ thuật',
    eshopCode: 'ESP-4402',
    misaCode: 'VT-CL-320',
    stock: 8,
    minStock: 15,
    misaCost: 3_100_000,
    sellPrice: 4_350_000,
    biddingUsedCount: 7,
  },
  {
    sku: 'RIO-PR-600',
    name: 'Máy in laser đa năng tốc độ cao 45 trang/phút',
    category: 'Thiết bị văn phòng',
    eshopCode: 'ESP-1190',
    misaCode: 'VT-PR-600',
    stock: 22,
    minStock: 10,
    misaCost: 9_800_000,
    sellPrice: 12_900_000,
    biddingUsedCount: 8,
  },
];

const CATEGORY_SUMMARY = [
  { name: 'Thiết bị VP', skus: 340, mapped: 340 },
  { name: 'Vật tư kỹ thuật', skus: 410, mapped: 410 },
  { name: 'Nguồn & Điện', skus: 215, mapped: 215 },
  { name: 'Phụ kiện B2B', skus: 275, mapped: 275 },
];

export const CatalogPage: React.FC = () => {
  const { activeRole } = useDemo();
  const canSeeCost = activeRole !== 'sales';
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const categories = ['Tất cả', ...Array.from(new Set(SAMPLE_SKUS.map((s) => s.category)))];

  const filtered = useMemo(() => {
    return SAMPLE_SKUS.filter((item) => {
      if (selectedCat !== 'Tất cả' && item.category !== selectedCat) return false;
      if (onlyLowStock && item.stock >= item.minStock) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.sku.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.eshopCode.toLowerCase().includes(q) ||
          item.misaCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [query, selectedCat, onlyLowStock]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <Database className="h-3 w-3" /> Chuẩn hóa dữ liệu xuyên hệ thống
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1.5">Kho 1.240 Mã Sản Phẩm Hợp Nhất (Master SKU)</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Mỗi mã sản phẩm được nối thẳng <strong>Mã eShop (Tồn kho thật)</strong> ↔{' '}
            <strong>Mã MISA AMIS (Giá vốn thật)</strong> để AI Đấu thầu và Sales Zalo luôn tra đúng 1 nguồn duy nhất.
          </p>
        </div>
      </div>

      {/* Top Visual Strip: Summary Stats + Category Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          {[
            { label: 'Tổng mã SKU hợp nhất', value: '1.240', sub: 'Đã khớp 100% eShop ↔ MISA', color: 'text-[#1B365D]' },
            { label: 'Nhóm ngành hàng', value: '4 nhóm', sub: 'Thương mại tổng hợp B2B', color: 'text-blue-700' },
            { label: 'Mã dưới tồn tối thiểu', value: '2 mã', sub: 'Tự động cảnh báo nhập kho', color: 'text-amber-600' },
            { label: 'Tốc độ AI đối chiếu', value: '< 5 ms', sub: 'Rule Engine + GraphRAG', color: 'text-emerald-700' },
          ].map((st) => (
            <div key={st.label} className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
              <div className="text-xs text-slate-500">{st.label}</div>
              <div className={`text-2xl font-bold mt-1.5 ${st.color}`}>{st.value}</div>
              <div className="text-[11px] text-slate-400 mt-1">{st.sub}</div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-xs font-bold text-slate-900">Phân bổ 1.240 SKU đã đồng bộ giữa eShop &amp; MISA AMIS</h2>
              <p className="text-[11px] text-slate-500">Không còn tình trạng mỗi phần mềm đặt một mã khác nhau</p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="h-3 w-3" /> 100% đã mapping
            </span>
          </div>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CATEGORY_SUMMARY} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="skus" name="Số mã SKU" fill="#2563EB" radius={[6, 6, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên hàng, mã SKU, mã eShop hoặc mã MISA..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  selectedCat === cat
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {cat}
              </button>
            ))}

            <button
              onClick={() => setOnlyLowStock(!onlyLowStock)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                onlyLowStock
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              Chỉ xem sắp hết kho
            </button>
          </div>
        </div>

        {/* Unified Mapping Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 font-semibold">Mã chuẩn &amp; Tên sản phẩm</th>
                <th className="py-3 px-4 font-semibold">Mapping eShop ↔ MISA</th>
                <th className="py-3 px-4 font-semibold text-right">Tồn eShop (Live)</th>
                <th className="py-3 px-4 font-semibold text-right">Giá vốn MISA</th>
                <th className="py-3 px-4 font-semibold text-right">Giá bán / Biên gộp</th>
                <th className="py-3 px-4 font-semibold text-right">Dùng trong thầu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.map((item) => {
                const isLow = item.stock < item.minStock;
                const marginPct = (((item.sellPrice - item.misaCost) / item.sellPrice) * 100).toFixed(1);
                return (
                  <tr key={item.sku} className={isLow ? 'bg-amber-50/40' : 'bg-white hover:bg-slate-50/60'}>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#1B365D] bg-blue-50 px-1.5 py-0.5 rounded">
                          {item.sku}
                        </span>
                        <span className="text-[10px] text-slate-400">{item.category}</span>
                      </div>
                      <div className="font-semibold text-slate-900 mt-1">{item.name}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{item.eshopCode}</span>
                        <span className="text-slate-400">↔</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70">
                          {item.misaCode}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full ${
                          isLow ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <Package className="h-3 w-3" /> {item.stock}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">Tối thiểu: {item.minStock}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-700 whitespace-nowrap">
                      {canSeeCost ? (
                        formatVnd(item.misaCost)
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                          <Lock className="h-3 w-3" /> Ẩn với Sales
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-bold text-slate-900">{formatVnd(item.sellPrice)}</div>
                      {canSeeCost ? (
                        <div className="text-[11px] font-semibold text-emerald-700">Biên {marginPct}%</div>
                      ) : (
                        <div className="text-[10px] text-slate-400">Giá bán B2B</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                        <Sparkles className="h-3 w-3" /> {item.biddingUsedCount} gói
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Đang hiển thị {filtered.length} mã tiêu biểu trong tổng số 1.240 SKU đã đồng bộ</span>
          <span>Cập nhật tự động từ eShop &amp; MISA AMIS</span>
        </div>
      </div>
    </div>
  );
};
