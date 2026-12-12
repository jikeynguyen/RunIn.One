import React from 'react';
import { Check, CheckCheck, Hand, Lock, PencilLine, Sparkles, UserRound } from 'lucide-react';
import { CUSTOMER_MESSAGE, ZALO_PIPELINE, ZALO_REPLY } from '../../data/presentationScript';
import { PhoneFrame } from './PhoneFrame';
import { FeatureCode, useStagger } from './sceneKit';

const Row: React.FC<{ label: string; value: React.ReactNode; tone?: 'warn' | 'muted' }> = ({ label, value, tone }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-[#eef2f7] last:border-b-0">
    <span className="text-[15px] text-[#556579]">{label}</span>
    <span
      className={`text-[17px] font-semibold text-right ${
        tone === 'warn' ? 'text-[#b45309]' : tone === 'muted' ? 'text-[#8da5c4]' : 'text-[#1d2d42]'
      }`}
    >
      {value}
    </span>
  </div>
);

const StageDetail: React.FC<{ step: number }> = ({ step }) => {
  const revealed = useStagger(5, 260, step);

  switch (step) {
    case 0:
      return (
        <div>
          <Row label="Người gửi" value="Chị Lan · Zalo ••4821" />
          <Row label="Thời điểm" value="08:12:04, Thứ Hai 15/12" />
          <Row label="Mã tin nhắn" value={<span className="font-mono text-[15px]">msg_8f21c09a</span>} />
          <Row label="Kênh" value="Zalo OA · RunIn Trading" />
        </div>
      );
    case 1:
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2.5">
            {['Hỏi giá', 'Đặt hàng', 'Bảo hành', 'Khiếu nại', 'Hỗ trợ'].map((c, i) => (
              <span
                key={c}
                className={`px-4 py-2 rounded-xl text-[16px] font-semibold border transition-all duration-500 ${
                  i === 0 && revealed >= 2
                    ? 'bg-[#193c83] text-white border-[#193c83] scale-105'
                    : 'bg-white text-[#8da5c4] border-[#dce5f0]'
                }`}
              >
                {c}
                {i === 0 && revealed >= 2 && <span className="ml-2 font-mono text-[13px] text-sky-200">96%</span>}
              </span>
            ))}
          </div>
          {revealed >= 3 && (
            <div className="ri-fade-up flex items-center gap-4 p-4 rounded-2xl bg-[#f5f8ff] border border-[#d6e4fb]">
              <span className="h-12 w-12 rounded-xl bg-white border border-[#d6e4fb] flex items-center justify-center">
                <UserRound className="h-6 w-6 text-[#244ccb]" />
              </span>
              <div className="flex-1">
                <div className="text-[17px] font-semibold text-[#1d2d42]">Đã gắn hồ sơ khách hàng KH-0412</div>
                <div className="text-[15px] text-[#556579]">BV Đa khoa Phương Đông · Khách B2B từ 2021 · Không nợ quá hạn</div>
              </div>
              <FeatureCode code="ZAL-03" />
            </div>
          )}
        </div>
      );
    case 2:
      return (
        <div>
          {[
            ['Sản phẩm', 'HP LaserJet 4003dn'],
            ['Số lượng', '15 máy'],
            ['Thời hạn', 'Trước thứ Sáu 19/12'],
            ['Yêu cầu thêm', 'Chiết khấu số lượng'],
          ].map(([l, v], i) =>
            revealed > i ? (
              <div key={l} className="ri-fade-up">
                <Row label={l} value={v} />
              </div>
            ) : null,
          )}
          {revealed >= 5 && (
            <div className="ri-fade-up">
              <Row label="Địa chỉ giao" value="Còn thiếu · sẽ hỏi lại khách" tone="warn" />
            </div>
          )}
        </div>
      );
    case 3:
      return (
        <div>
          <Row label="Tồn kho eShop" value={<span className="text-[#047857]">42 máy · Kho Quận 7</span>} />
          <Row label="Thời gian giao" value="Trong 24 giờ" />
          <Row label="Giá niêm yết" value="12.010.000đ / máy" />
          <Row label="Chiết khấu từ 10 máy" value="6%" />
          <Row
            label="Giá vốn MISA"
            value={
              <span className="inline-flex items-center gap-2 text-[#8da5c4]">
                <Lock className="h-4 w-4" /> Ẩn theo quyền Kinh doanh
              </span>
            }
          />
        </div>
      );
    case 4:
    case 5:
      return (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#f5f8ff] border border-[#d6e4fb]">
            <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-[#244ccb] mb-2">
              <Sparkles className="h-4 w-4" /> Bản nháp trả lời
            </div>
            <p className="text-[17px] leading-relaxed text-[#1d2d42]">{ZALO_REPLY}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {['eShop · Tồn kho 08:12', 'Bảng giá B2B T12', 'Chính sách chiết khấu'].map((s) => (
                <span key={s} className="px-2.5 py-1 rounded-lg bg-white border border-[#dce5f0] text-[13px] text-[#556579]">
                  Nguồn: {s}
                </span>
              ))}
            </div>
          </div>
          {step === 5 && (
            <div className="ri-fade-up flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#dce5f0] text-[16px] font-semibold text-[#556579]">
                <PencilLine className="h-4 w-4" /> Sửa
              </span>
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#193c83] text-white text-[16px] font-semibold ring-4 ring-[#244ccb]/20">
                <Check className="h-4 w-4" /> Duyệt và gửi
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#dce5f0] text-[16px] font-semibold text-[#556579]">
                <Hand className="h-4 w-4" /> Tiếp quản hội thoại
              </span>
              <FeatureCode code="ZAL-10" />
            </div>
          )}
        </div>
      );
    case 6:
      return (
        <div>
          <Row label="Trạng thái" value={<span className="inline-flex items-center gap-2 text-[#047857]"><CheckCheck className="h-5 w-5" /> Đã gửi thành công</span>} />
          <Row label="Thời điểm gửi" value="08:15:12" />
          <Row label="Người duyệt" value="Minh · Kinh doanh" />
          <Row label="Đơn nháp eShop" value="DRF-991 · 169.350.000đ" />
        </div>
      );
    default:
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-4 gap-3">
            {[
              ['38', 'Tin hôm nay'],
              ['4', 'Chưa xử lý'],
              ['1', 'Quá hạn'],
              ['3:12', 'Phản hồi TB (phút)'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-[#f5f7fb] p-4">
                <div className="text-[28px] font-bold text-[#193c83] leading-none">{v}</div>
                <div className="text-[13px] text-[#556579] mt-2">{l}</div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5">
            {[
              ['Minh', 14],
              ['Thảo', 11],
              ['Quân', 8],
              ['Hà', 5],
            ].map(([n, v]) => (
              <div key={n as string} className="flex items-center gap-3">
                <span className="w-14 text-[15px] font-medium text-[#1d2d42]">{n}</span>
                <div className="flex-1 h-3 rounded-full bg-[#edf2f8] overflow-hidden">
                  <div className="h-full rounded-full bg-[#244ccb] transition-all duration-700" style={{ width: `${((v as number) / 14) * 100}%` }} />
                </div>
                <span className="w-10 text-right font-mono text-[15px] text-[#556579]">{v}</span>
              </div>
            ))}
          </div>
        </div>
      );
  }
};

export const Scene02ZaloOa: React.FC<{ step: number }> = ({ step }) => {
  const stage = ZALO_PIPELINE[step];

  return (
    <div className="h-full flex items-center gap-10 max-w-[1220px] mx-auto">
      {/* Customer phone */}
      <PhoneFrame title="RunIn Trading" subtitle="Zalo Official Account" avatarLabel="R" className="hidden md:block">
        <div className="h-full bg-[#eef3f9] p-3 space-y-3 overflow-hidden">
          <div className="text-center text-[11px] text-[#8da5c4]">Hôm nay 08:12</div>
          <div className="flex justify-end ri-bubble-in">
            <div className="max-w-[85%] bg-[#d9e9ff] text-[#1d2d42] text-[13.5px] leading-relaxed px-3 py-2 rounded-2xl rounded-tr-sm shadow-2xs">
              {CUSTOMER_MESSAGE}
            </div>
          </div>
          {step >= 6 && (
            <div className="flex justify-start ri-bubble-in">
              <div className="max-w-[88%] bg-white text-[#1d2d42] text-[13.5px] leading-relaxed px-3 py-2 rounded-2xl rounded-tl-sm shadow-xs">
                {ZALO_REPLY}
                <div className="text-[10px] text-[#8da5c4] text-right mt-1">08:15 · Đã nhận</div>
              </div>
            </div>
          )}
          {step < 6 && step >= 1 && (
            <div className="flex justify-start">
              <div className="bg-white px-3 py-2.5 rounded-2xl rounded-tl-sm shadow-xs flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 rounded-full bg-[#8da5c4] animate-bounce" style={{ animationDelay: `${d * 120}ms` }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </PhoneFrame>

      {/* Pipeline + stage detail */}
      <div className="flex-1 min-w-0 space-y-6">
        {/* Track */}
        <div className="relative">
          <div className="absolute left-5 right-5 top-5 h-[3px] bg-[#dce5f0] rounded-full" />
          <div
            className="absolute left-5 top-5 h-[3px] bg-gradient-to-r from-[#244ccb] to-[#38bdf8] rounded-full transition-all duration-700 ease-out"
            style={{ width: `calc((100% - 40px) * ${step / (ZALO_PIPELINE.length - 1)})` }}
          />
          <div className="relative grid grid-cols-8">
            {ZALO_PIPELINE.map((p, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <div key={p.code} className="flex flex-col items-center gap-2">
                  <span className="relative flex items-center justify-center">
                    {current && (
                      <span className="ri-radar-ring absolute inset-0 rounded-full bg-[#244ccb]/35" />
                    )}
                    <span
                      className={`relative h-10 w-10 rounded-full flex items-center justify-center text-[14px] font-bold border-2 transition-all duration-500 ease-out ${
                        current
                          ? 'bg-[#193c83] border-[#193c83] text-white shadow-md scale-110'
                          : done
                            ? 'bg-[#244ccb] border-[#244ccb] text-white'
                            : 'bg-white border-[#dce5f0] text-[#8da5c4]'
                      }`}
                    >
                      {done ? <Check className="h-4 w-4" /> : i + 1}
                    </span>
                  </span>
                  <span className={`text-[14px] font-semibold ${current ? 'text-[#193c83]' : done ? 'text-[#1d2d42]' : 'text-[#8da5c4]'}`}>
                    {p.label}
                  </span>
                  <span className={`font-mono text-[11px] ${current || done ? 'text-[#244ccb]' : 'text-[#b8c6d8]'}`}>{p.code}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail card */}
        <div key={step} className="ri-spring-pop bg-white rounded-3xl border border-[#dce5f0] p-7 shadow-[0_24px_50px_-30px_rgba(25,60,131,0.35)] min-h-[330px]">
          <div className="flex items-center justify-between mb-4">
            <div className="text-[24px] font-bold text-[#193c83]">
              Bước {step + 1}: {stage.label}
            </div>
            <FeatureCode code={stage.code} />
          </div>
          <StageDetail step={step} />
        </div>
      </div>
    </div>
  );
};
