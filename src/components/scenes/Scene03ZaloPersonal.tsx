import React from 'react';
import { BellRing, CalendarClock, Check, ClipboardList, Link2, Lock, QrCode, Quote, Sparkles } from 'lucide-react';
import { GROUP_MESSAGES, GROUP_SUMMARY } from '../../data/presentationScript';
import { PhoneFrame } from './PhoneFrame';
import { FeatureCode, useStagger } from './sceneKit';

const Card: React.FC<{ title: string; codes: string[]; icon: React.ReactNode; children: React.ReactNode }> = ({
  title,
  codes,
  icon,
  children,
}) => (
  <div className="ri-spring-pop bg-white rounded-3xl border border-[#dce5f0] p-7 shadow-[0_24px_50px_-30px_rgba(25,60,131,0.35)]">
    <div className="flex items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-3">
        <span className="h-11 w-11 rounded-xl bg-[#edf3fc] text-[#244ccb] flex items-center justify-center">{icon}</span>
        <div className="text-[23px] font-bold text-[#193c83]">{title}</div>
      </div>
      <div className="flex gap-1.5">
        {codes.map((c) => (
          <FeatureCode key={c} code={c} />
        ))}
      </div>
    </div>
    {children}
  </div>
);

export const Scene03ZaloPersonal: React.FC<{ step: number }> = ({ step }) => {
  const shown = useStagger(GROUP_SUMMARY.length, 380, step, step === 1);

  return (
    <div className="h-full flex items-center gap-10 max-w-[1180px] mx-auto">
      <PhoneFrame title="Dự án BV Phương Đông" subtitle="Nhóm · 6 thành viên" accent="#0068ff" avatarLabel="BV" className="hidden md:block">
        <div className="h-full bg-[#eef3f9] p-3 space-y-2.5 overflow-hidden">
          {GROUP_MESSAGES.map((m) => {
            const highlight = m.commitment && step >= 2;
            return (
              <div key={m.time} className="space-y-0.5">
                <div className="text-[10.5px] text-[#556579] px-1">{m.from}</div>
                <div
                  className={`text-[13px] leading-relaxed px-3 py-2 rounded-2xl rounded-tl-sm transition-all duration-500 ease-out ${
                    highlight
                      ? 'bg-[#fff4d6] ring-2 ring-[#f59e0b] text-[#1d2d42] scale-[1.03] shadow-md'
                      : 'bg-white text-[#1d2d42]'
                  }`}
                >
                  {m.text}
                  <div className="text-[10px] text-[#8da5c4] text-right mt-0.5">{m.time}</div>
                </div>
              </div>
            );
          })}
          <div className="text-center text-[11px] text-[#8da5c4] pt-1">+ 82 tin nhắn khác trong tuần</div>
        </div>
      </PhoneFrame>

      <div key={step} className="flex-1 min-w-0">
        {step === 0 && (
          <Card title="Kết nối và chọn phạm vi" codes={['ZPC-01', 'ZPC-02']} icon={<QrCode className="h-5 w-5" />}>
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#ecfdf5] border border-[#bbf7d0] mb-4">
              <Check className="h-5 w-5 text-[#047857]" />
              <span className="text-[17px] font-semibold text-[#065f46]">Đã kết nối bằng QR · Tài khoản của Minh (Kinh doanh)</span>
            </div>
            <div className="divide-y divide-[#eef2f7]">
              {[
                { n: 'Nhóm Dự án BV Phương Đông', on: true },
                { n: 'Nhóm Kho vận & Giao hàng', on: true },
                { n: 'Gia đình', on: false },
                { n: 'Bạn bè đại học', on: false },
              ].map((c) => (
                <div key={c.n} className="flex items-center justify-between py-3.5">
                  <span className={`text-[17px] ${c.on ? 'font-semibold text-[#1d2d42]' : 'text-[#8da5c4]'}`}>{c.n}</span>
                  {c.on ? (
                    <span className="px-3 py-1 rounded-lg bg-[#193c83] text-white text-[14px] font-semibold">Đưa vào RunIn.One</span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#f5f7fb] text-[#8da5c4] text-[14px] font-semibold">
                      <Lock className="h-3.5 w-3.5" /> Riêng tư · Loại trừ
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {step === 1 && (
          <Card title="Tóm tắt 86 tin nhắn" codes={['ZPC-07']} icon={<Sparkles className="h-5 w-5" />}>
            <ul className="space-y-3.5">
              {GROUP_SUMMARY.slice(0, shown).map((s, i) => (
                <li key={s} className="ri-fade-up flex items-start gap-3">
                  <span
                    className={`mt-1 h-6 w-6 rounded-full text-[13px] font-bold flex items-center justify-center shrink-0 ${
                      i === GROUP_SUMMARY.length - 1 ? 'bg-[#fef3c7] text-[#b45309]' : 'bg-[#edf3fc] text-[#244ccb]'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className={`text-[19px] leading-snug ${i === GROUP_SUMMARY.length - 1 ? 'font-semibold text-[#b45309]' : 'text-[#1d2d42]'}`}>
                    {s}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {step === 2 && (
          <Card title="Phát hiện lời hứa với khách" codes={['ZPC-12']} icon={<BellRing className="h-5 w-5" />}>
            <div className="p-5 rounded-2xl bg-[#fffbeb] border border-[#fde68a] flex items-start gap-3 mb-5">
              <Quote className="h-5 w-5 text-[#b45309] shrink-0 mt-1" />
              <p className="text-[19px] text-[#1d2d42] leading-snug">“Dạ chị, thứ Sáu em gửi báo giá đầy đủ kèm CO/CQ ạ.”</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                ['Người hứa', 'Minh · Kinh doanh'],
                ['Hạn chót', 'Thứ Sáu 19/12'],
                ['Nhắc lúc', '09:00 thứ Năm'],
              ].map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-[#f5f7fb] p-4">
                  <div className="text-[13px] text-[#556579]">{l}</div>
                  <div className="text-[18px] font-bold text-[#1d2d42] mt-1">{v}</div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {step === 3 && (
          <Card title="Tin nhắn thành công việc" codes={['ZPC-09', 'ZPC-15']} icon={<ClipboardList className="h-5 w-5" />}>
            <div className="text-[21px] font-bold text-[#1d2d42]">Gửi báo giá đầy đủ kèm CO/CQ cho BV Phương Đông</div>
            <div className="mt-3 flex flex-wrap gap-2.5 text-[15px]">
              <span className="px-3 py-1 rounded-lg bg-[#f5f7fb] text-[#1d2d42]">Phụ trách: <strong>Minh</strong></span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#f5f7fb] text-[#1d2d42]">
                <CalendarClock className="h-4 w-4 text-[#244ccb]" /> Hạn: <strong>Thứ Sáu 19/12</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#f5f7fb] text-[#556579]">
                <Link2 className="h-4 w-4" /> Tin gốc lúc 08:15
              </span>
            </div>
            <div className="mt-6 flex items-center">
              {['Đã tạo', 'Đang làm', 'Chờ khách duyệt', 'Hoàn tất'].map((s, i) => (
                <React.Fragment key={s}>
                  <div className="flex flex-col items-center gap-2">
                    <span
                      className={`h-9 w-9 rounded-full flex items-center justify-center border-2 ${
                        i <= 2 ? 'bg-[#244ccb] border-[#244ccb] text-white' : 'bg-white border-[#dce5f0] text-[#8da5c4]'
                      } ${i === 2 ? 'ring-8 ring-[#244ccb]/15' : ''}`}
                    >
                      {i < 2 ? <Check className="h-4 w-4" /> : <span className="text-[13px] font-bold">{i + 1}</span>}
                    </span>
                    <span className={`text-[14px] font-semibold whitespace-nowrap ${i <= 2 ? 'text-[#1d2d42]' : 'text-[#8da5c4]'}`}>{s}</span>
                  </div>
                  {i < 3 && <div className={`flex-1 h-[3px] mx-2 mb-7 rounded-full ${i < 2 ? 'bg-[#244ccb]' : 'bg-[#dce5f0]'}`} />}
                </React.Fragment>
              ))}
            </div>
            <div className="mt-4 text-[15px] text-[#556579]">
              Tiến độ được đề xuất cập nhật khi Minh nhắn “đã gửi báo giá” trong nhóm.
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
