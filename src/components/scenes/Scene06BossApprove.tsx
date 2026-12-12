import React from 'react';
import {
  Bell,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { PhoneFrame } from './PhoneFrame';
import { useStagger } from './sceneKit';

const DOWNSTREAM = [
  {
    system: 'MISA AMIS',
    title: 'Tạo sẵn bộ chứng từ & hóa đơn nháp',
    detail: 'Mã #INV-2026-1148 · Khớp 100% bảng giá đã duyệt',
    icon: Calculator,
    color: '#059669',
  },
  {
    system: 'Zalo OA',
    title: 'Gửi xác nhận hồ sơ cho BV Phương Đông',
    detail: 'Đính kèm lịch bàn giao 48 giờ · Đã nhận lúc 08:34',
    icon: MessageCircle,
    color: '#0068ff',
  },
  {
    system: 'Kế toán & Kho',
    title: 'Tự động giao việc giữ hàng & chuẩn bị CO/CQ',
    detail: 'Giao Kế toán trưởng & Quản kho · Hạn 15:00 hôm nay',
    icon: ClipboardCheck,
    color: '#4338ca',
  },
];

export const Scene06BossApprove: React.FC<{ step: number }> = ({ step }) => {
  const cascadeCount = useStagger(DOWNSTREAM.length, 420, step, step === 2);
  const visibleCascade = step < 2 ? 0 : step === 2 ? cascadeCount : DOWNSTREAM.length;

  return (
    <div className="h-full flex items-center gap-10 max-w-[1200px] mx-auto">
      {/* CEO Phone */}
      <PhoneFrame
        title={step === 0 ? undefined : 'RunIn.One · Phê duyệt'}
        subtitle={step === 0 ? undefined : 'Ban Giám đốc'}
        accent="#193c83"
        avatarLabel="R"
        className={`mx-auto md:mx-0 transition-transform duration-500 ${step === 0 ? 'ri-phone-buzz' : ''}`}
      >
        {step === 0 ? (
          <div className="h-full bg-gradient-to-b from-[#0e234d] to-[#193c83] p-4 flex flex-col justify-between text-white">
            <div className="text-center pt-6">
              <div className="text-[48px] font-light tracking-tight leading-none">08:31</div>
              <div className="text-[13px] text-blue-200 mt-1">Thứ Hai, 15 tháng 12</div>
            </div>

            <div className="ri-notif-drop bg-white/95 text-[#1d2d42] rounded-2xl p-3.5 shadow-xl space-y-1.5 mb-24">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#193c83]">
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-[#244ccb]" /> RUNIN.ONE
                </span>
                <span className="text-[#8da5c4]">vừa xong</span>
              </div>
              <div className="text-[14px] font-bold leading-snug">Cần duyệt: Gói thầu BV Phương Đông (2,45 tỷ)</div>
              <div className="text-[12.5px] text-[#556579] leading-snug">
                Biên lợi nhuận 19,4% · Đã xử lý xong 3 cảnh báo tồn kho &amp; giá vốn.
              </div>
            </div>

            <div className="h-1 w-28 bg-white/40 rounded-full mx-auto mb-1" />
          </div>
        ) : (
          <div className="h-full bg-[#f5f7fb] p-3.5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-[#dce5f0] p-3.5 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#244ccb]">
                  Hồ sơ trình duyệt #APR-091
                </div>
                <div className="text-[15px] font-bold text-[#1d2d42] leading-snug">
                  Gói thiết bị CNTT — BV Đa khoa Phương Đông
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-xl bg-[#f5f7fb] p-2.5">
                    <div className="text-[11px] text-[#556579]">Giá dự thầu</div>
                    <div className="text-[16px] font-bold text-[#193c83]">2,45 tỷ</div>
                  </div>
                  <div className="rounded-xl bg-[#ecfdf5] p-2.5">
                    <div className="text-[11px] text-[#047857]">Biên gộp</div>
                    <div className="text-[16px] font-bold text-[#047857]">19,4%</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#dce5f0] p-3.5 space-y-1.5 text-[12.5px] text-[#1d2d42]">
                <div className="flex items-center gap-1.5 font-semibold text-[#047857]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> 3 lỗi tồn kho &amp; giá vốn đã xử lý
                </div>
                <div className="text-[#556579]">Nguồn: HSMT 64 trang · eShop · MISA T12</div>
                <div className="text-[#556579]">Người lập: Phòng Đấu thầu</div>
              </div>
            </div>

            {step === 1 ? (
              <div className="space-y-2 pb-1">
                <div className="relative w-full py-3 rounded-2xl bg-[#193c83] text-white text-[15px] font-bold text-center shadow-md">
                  <span className="ri-radar-ring pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#244ccb]" />
                  <span className="relative">Duyệt hồ sơ</span>
                </div>
                <div className="w-full py-2 rounded-xl bg-white border border-[#dce5f0] text-[#556579] text-[13px] font-semibold text-center">
                  Yêu cầu chỉnh sửa
                </div>
              </div>
            ) : (
              <div className="ri-spring-pop w-full py-3 rounded-2xl bg-[#047857] text-white text-[15px] font-bold flex items-center justify-center gap-2 shadow-md mb-1">
                <Check className="h-5 w-5" /> Đã phê duyệt · 08:33
              </div>
            )}
          </div>
        )}
      </PhoneFrame>

      {/* Right: Downstream Automation Cascade + Audit Log */}
      <div className="flex-1 min-w-0 space-y-5">
        {step < 2 ? (
          <div key={step} className="ri-fade-up bg-white rounded-3xl border border-[#dce5f0] p-8 space-y-5 shadow-xs">
            <div className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#244ccb]">
              {step === 0 ? 'Thông báo tức thì' : 'Đủ dữ liệu để quyết trong 30 giây'}
            </div>
            <div className="text-[28px] font-bold text-[#193c83] leading-snug">
              {step === 0
                ? 'Không cần mở máy tính hay chờ gửi file qua nhiều nhóm chat.'
                : 'Một màn hình tóm gọn giá trị, biên lợi nhuận, rủi ro đã xử lý và nguồn kiểm chứng.'}
            </div>
            <p className="text-[18px] text-[#556579] leading-relaxed">
              {step === 0
                ? 'Khi bộ phận Đấu thầu hoàn tất, điện thoại của Giám đốc nhận thông báo kèm toàn bộ số liệu đã đối chiếu từ MISA và eShop.'
                : 'Giám đốc không phải gọi hỏi lại Kế toán hay Kho. Chỉ cần kiểm tra 3 con số cốt lõi và bấm Duyệt.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#047857]">
              Sau 1 chạm Duyệt · 3 bộ phận tự nhận việc đồng thời
            </div>

            {DOWNSTREAM.slice(0, visibleCascade).map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.system}
                  className="ri-spring-pop bg-white rounded-2xl border border-[#dce5f0] p-5 flex items-center gap-4 shadow-xs"
                >
                  <span
                    className="h-12 w-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${item.color}16`, color: item.color }}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: item.color }}>
                      {item.system}
                    </div>
                    <div className="text-[18px] font-bold text-[#1d2d42]">{item.title}</div>
                    <div className="text-[14.5px] text-[#556579]">{item.detail}</div>
                  </div>
                  <CheckCircle2 className="h-6 w-6 text-[#047857] shrink-0" />
                </div>
              );
            })}

            {step === 3 && (
              <div className="ri-fade-up bg-[#f5f8ff] rounded-2xl border border-[#c8dcfb] p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-[#193c83] shrink-0" />
                  <div>
                    <div className="text-[16px] font-bold text-[#193c83]">Nhật ký kiểm toán #AUD-8842</div>
                    <div className="text-[14px] text-[#556579]">
                      Giám đốc phê duyệt lúc 08:33:14 · Lưu trọn hồ sơ gốc, bảng giá và lịch sử đối chiếu trên NocoBase.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
