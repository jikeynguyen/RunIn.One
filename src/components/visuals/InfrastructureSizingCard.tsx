import React from 'react';
import { CheckCircle2, Cpu, HardDrive, Server, ShieldCheck } from 'lucide-react';

export const InfrastructureSizingCard: React.FC = () => {
  const tiers = [
    {
      name: 'Phương án 1: Mac Mini M4 Base + Cloud AI Enterprise',
      badge: 'Khuyến nghị cho V1',
      badgeStyle: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      borderStyle: 'border-blue-400 ring-2 ring-blue-500/10 bg-blue-50/30',
      hardware: 'Mac Mini M4 Base (16GB RAM / 256GB SSD) + SSD ngoài 1TB + UPS',
      capacity: '150 – 300 nhân sự',
      monthlyOpex: '~1,5 – 3,5 triệu VNĐ / tháng (API Cloud AI)',
      points: [
        'Chip M4 10-core chạy mượt NocoBase + PostgreSQL (pgvector) + 6 Connectors (~3–4GB RAM).',
        'Suy luận AI nặng dùng Enterprise API cam kết bảo mật (không dùng dữ liệu để huấn luyện).',
        'Kết nối từ xa an toàn qua Cloudflare Tunnel — không cần mở port mạng văn phòng.',
      ],
    },
    {
      name: 'Phương án 2: Mac Mini M4 Base + Local LLM nội bộ',
      badge: 'Chỉ phù hợp nhóm thử nghiệm',
      badgeStyle: 'bg-amber-100 text-amber-800 border-amber-200',
      borderStyle: 'border-slate-200 bg-white',
      hardware: 'Mac Mini M4 Base (16GB RAM / 256GB SSD)',
      capacity: '5 – 10 nhân sự (1–2 người hỏi AI cùng lúc)',
      monthlyOpex: '0đ phí API (chỉ tốn tiền điện ~150k/tháng)',
      points: [
        'Dữ liệu 100% không rời khỏi văn phòng công ty.',
        'Giới hạn bởi RAM 16GB: chỉ chạy được model nhỏ 7B–8B, dễ bị xếp hàng nếu nhiều người đọc PDF cùng lúc.',
        'Phù hợp giai đoạn thử nghiệm nội bộ trước khi đầu tư thêm phần cứng.',
      ],
    },
    {
      name: 'Phương án 3: On-Prem Chuyên sâu (Toàn công ty)',
      badge: 'Nâng cấp Phase 2',
      badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200',
      borderStyle: 'border-slate-200 bg-white',
      hardware: 'Mac Mini M4 Pro (48–64GB RAM) hoặc Server GPU rời',
      capacity: '30 – 80 nhân sự dùng Local AI đồng thời',
      monthlyOpex: '0đ phí API (đầu tư phần cứng 1 lần)',
      points: [
        'Chạy mượt model nội bộ lớn (Qwen 14B–32B) và OCR bản scan tốc độ cao.',
        'Nâng cấp phần cứng trực tiếp mà không phải sửa mã nguồn NocoBase & AI Gateway.',
        'Đáp ứng yêu cầu bảo mật nghiêm ngặt cho doanh nghiệp quy mô lớn.',
      ],
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Server className="h-4 w-4 text-[#1D4ED8]" />
            Tư vấn Hạ tầng Host (Mac Mini M4 Base) &amp; Chi phí vận hành
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Đánh giá thẳng thắn năng lực chịu tải thực tế của 1 máy Mac Mini M4 bản tiêu chuẩn để Ban Giám đốc yên tâm đầu tư
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full self-start">
          <Cpu className="h-3.5 w-3.5" /> Không khóa hạ tầng
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {tiers.map((t) => (
          <div key={t.name} className={`rounded-xl border p-4 flex flex-col justify-between space-y-3.5 ${t.borderStyle}`}>
            <div className="space-y-2.5">
              <span className={`inline-block text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${t.badgeStyle}`}>
                {t.badge}
              </span>
              <div className="text-sm font-bold text-slate-900 leading-snug">{t.name}</div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 space-y-1 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Sức chịu tải:</span>
                  <span className="font-bold text-[#0B132B] text-right">{t.capacity}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Chi phí hàng tháng:</span>
                  <span className="font-semibold text-emerald-700 text-right">{t.monthlyOpex}</span>
                </div>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-600">
                {t.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{t.hardware}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-700">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          <strong>Phụ kiện khuyến nghị khi đặt Mac Mini tại văn phòng (~3–4 triệu):</strong> 1 ổ SSD ngoài 1TB để lưu file
          PDF đấu thầu &amp; backup hàng ngày + 1 bộ lưu điện UPS nhỏ để không gián đoạn khi cúp điện.
        </span>
      </div>
    </div>
  );
};
