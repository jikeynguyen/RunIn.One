import React from 'react';
import {
  Calculator,
  ClipboardCopy,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Gavel,
  MessageCircle,
  ShoppingCart,
  Users,
  Clock,
  Layers,
} from 'lucide-react';
import { CUSTOMER_MESSAGE } from '../../data/presentationScript';
import { useStagger, useTicker } from './sceneKit';

const WINDOWS = [
  { name: 'Zalo', task: 'Đọc tin khách hỏi giá', icon: MessageCircle, color: '#0068ff', x: 4, y: 6, r: -3 },
  { name: 'eShop', task: 'Xem tồn kho 15 máy in', icon: ShoppingCart, color: '#d97706', x: 22, y: 30, r: 2 },
  { name: 'MISA AMIS', task: 'Tra giá vốn, công nợ', icon: Calculator, color: '#059669', x: 42, y: 4, r: -2 },
  { name: 'Phần mềm Đấu thầu', task: 'Tải hồ sơ 64 trang', icon: Gavel, color: '#4338ca', x: 58, y: 34, r: 3 },
  { name: 'Kho tài liệu', task: 'Tìm CO/CQ, hồ sơ năng lực', icon: FolderOpen, color: '#7c3aed', x: 12, y: 58, r: 1 },
  { name: 'Excel', task: 'Chép tay 24 hạng mục', icon: FileSpreadsheet, color: '#15803d', x: 48, y: 62, r: -2 },
];

export const Scene01Chaos: React.FC<{ step: number }> = ({ step }) => {
  const shown = useStagger(WINDOWS.length, 380, step, step === 1);
  const copies = useTicker(47, 2600, step, step === 1);
  const windowsVisible = step >= 1 ? (step === 1 ? shown : WINDOWS.length) : 0;

  if (step === 0) {
    return (
      <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-10 items-center max-w-[1120px] mx-auto">
        <div key="msg" className="ri-fade-up">
          <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#0068ff] mb-3 flex items-center gap-2">
            <MessageCircle className="h-4 w-4" /> Tin Zalo mới · 08:12
          </div>
          <div className="bg-white rounded-3xl border border-[#dce5f0] p-7 shadow-[0_20px_50px_-25px_rgba(25,60,131,0.25)]">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-11 w-11 rounded-full bg-[#e6efff] text-[#0068ff] font-bold flex items-center justify-center">L</span>
              <div>
                <div className="text-[17px] font-semibold text-[#1d2d42]">Chị Lan · Phòng Vật tư</div>
                <div className="text-[14px] text-[#556579]">Bệnh viện Đa khoa Phương Đông</div>
              </div>
            </div>
            <p className="text-[20px] leading-relaxed text-[#1d2d42]">“{CUSTOMER_MESSAGE}”</p>
          </div>
        </div>

        <div key="tender" className="ri-fade-up" style={{ animationDelay: '350ms' }}>
          <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#4338ca] mb-3 flex items-center gap-2">
            <Gavel className="h-4 w-4" /> Gói thầu vừa mở · 08:30
          </div>
          <div className="bg-white rounded-3xl border border-[#dce5f0] p-7 shadow-[0_20px_50px_-25px_rgba(25,60,131,0.25)] space-y-5">
            <div className="text-[22px] font-bold text-[#1d2d42] leading-snug">
              Mua sắm thiết bị CNTT năm 2026 — BV Đa khoa Phương Đông
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                ['2,45 tỷ', 'Giá gói thầu'],
                ['24', 'Hạng mục'],
                ['16:00 thứ Năm', 'Đóng thầu'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-2xl bg-[#f5f7fb] p-4">
                  <div className="text-[22px] font-bold text-[#193c83] leading-tight">{v}</div>
                  <div className="text-[13px] text-[#556579] mt-1">{l}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[15px] text-[#556579]">
              <FileText className="h-4 w-4 text-[#4338ca]" /> HSMT_BVPD_2026.pdf · 64 trang
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full max-w-[1200px] mx-auto">
      {/* Cascading windows + animated spaghetti copy-paste lines */}
      <div className={`absolute inset-0 transition-all duration-700 ease-out ${step === 2 ? 'opacity-20 blur-[3px] scale-[0.96]' : ''}`}>
        {step === 1 && windowsVisible >= 2 && (
          <svg
            viewBox="0 0 1000 560"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
            aria-hidden="true"
          >
            <path
              d="M 180 90 C 310 110, 290 220, 360 220 C 440 220, 460 110, 560 95 C 660 80, 680 230, 720 260 C 600 320, 340 340, 250 380 C 360 440, 520 420, 630 410"
              fill="none"
              stroke="#d0694d"
              strokeWidth="2.5"
              strokeDasharray="8 8"
              className="ri-dash-flow"
            />
            <path
              d="M 560 95 C 480 220, 320 280, 250 380 M 360 220 C 500 260, 580 330, 630 410"
              fill="none"
              stroke="#e59a84"
              strokeWidth="1.8"
              strokeDasharray="6 10"
              className="ri-dash-flow"
            />
          </svg>
        )}

        {WINDOWS.slice(0, windowsVisible).map((w, idx) => {
          const Icon = w.icon;
          return (
            <div
              key={w.name}
              className="absolute w-[300px]"
              style={{ left: `${w.x}%`, top: `${w.y}%`, transform: `rotate(${w.r}deg)` }}
            >
              <div
                className="bg-white rounded-2xl border border-[#dce5f0] shadow-[0_22px_45px_-20px_rgba(15,23,42,0.32)] overflow-hidden ri-spring-pop"
                style={{ animationDelay: `${idx * 40}ms` }}
              >
                <div className="ri-float-slow" style={{ animationDelay: `${idx * 350}ms` }}>
              <div className="h-9 px-3 flex items-center gap-2" style={{ backgroundColor: `${w.color}14` }}>
                <span className="h-2.5 w-2.5 rounded-full bg-[#f87171]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#fbbf24]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" />
                <span className="ml-2 text-[13px] font-semibold" style={{ color: w.color }}>{w.name}</span>
              </div>
              <div className="p-4 flex items-center gap-3">
                <span className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${w.color}18`, color: w.color }}>
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-[16px] font-semibold text-[#1d2d42]">{w.task}</div>
                  <div className="mt-2 space-y-1.5">
                    <div className="h-1.5 w-40 rounded bg-[#edf2f8]" />
                    <div className="h-1.5 w-28 rounded bg-[#edf2f8]" />
                  </div>
                </div>
              </div>
              </div>
            </div>
            </div>
          );
        })}

        {step === 1 && (
          <div className="absolute right-0 top-2 bg-white rounded-2xl border border-[#f1d5cc] px-5 py-4 shadow-lg flex items-center gap-4">
            <ClipboardCopy className="h-7 w-7 text-[#d0694d]" />
            <div>
              <div className="font-mono text-[40px] font-bold leading-none text-[#b4533a] tabular-nums">{copies}</div>
              <div className="text-[14px] text-[#556579] mt-1">lần chép dán giữa các phần mềm</div>
            </div>
          </div>
        )}
      </div>

      {/* Pain summary */}
      {step === 2 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 w-full max-w-[1080px]">
            {[
              { v: '1,5 ngày', l: 'để trả lời khách và làm xong hồ sơ', icon: Clock },
              { v: '6', l: 'phần mềm phải mở qua lại', icon: Layers },
              { v: '47', l: 'lần chép dán, mỗi lần là một rủi ro sai', icon: ClipboardCopy },
              { v: '3 người', l: 'cùng làm, không ai thấy toàn cảnh', icon: Users },
            ].map((s, i) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.l}
                  className="ri-spring-pop bg-white rounded-3xl border border-[#dce5f0] p-7 shadow-[0_24px_50px_-28px_rgba(25,60,131,0.35)]"
                  style={{ animationDelay: `${i * 120}ms` }}
                >
                  <Icon className="h-6 w-6 text-[#d0694d]" />
                  <div className="mt-4 text-[44px] font-bold tracking-tight text-[#1d2d42] leading-none">{s.v}</div>
                  <div className="mt-3 text-[16px] text-[#556579] leading-snug">{s.l}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
