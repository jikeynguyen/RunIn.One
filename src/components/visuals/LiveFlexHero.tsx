import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileSearch,
  Lock,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { MemoryDiamondGlyph, RunInOneMark } from '../brand/BrandIcons';
import { AnimatedCounter, RuneRevealText } from '../ui/EditorialMotion';
import type { RoleId, TabId } from '../../types';

interface LiveSignal {
  time: string;
  system: string;
  action: string;
  metric: string;
  status: 'ok' | 'alert' | 'learned';
}

const LIVE_SIGNALS: LiveSignal[] = [
  {
    time: '08:00:02',
    system: 'eShop ↔ MISA AMIS',
    action: 'Tự đối soát 14 đơn hoàn tất → Khoanh vùng đơn #SO-8820 lệch 450.000đ phí ship',
    metric: '12ms',
    status: 'alert',
  },
  {
    time: '08:00:05',
    system: 'AI Agent Đấu thầu',
    action: 'OCR xong 38 trang HSMT-2026-084 → Đối chiếu 1.240 SKU → Biên gộp dự kiến 25,4%',
    metric: '4.2ms',
    status: 'ok',
  },
  {
    time: '08:00:09',
    system: 'Zalo OA Copilot',
    action: 'Khách B2B hỏi 10 bộ UPS 2000VA → Tra tồn kho sẵn 32 → Soạn xong báo giá PDF',
    metric: '1.1s',
    status: 'ok',
  },
  {
    time: '08:00:14',
    system: 'Memory Engine',
    action: 'Tích lũy quy tắc thay thế RIO-ST-502 → RIO-ST-508P vào Trí nhớ doanh nghiệp',
    metric: '+2.4% acc',
    status: 'learned',
  },
];

export const LiveFlexHero: React.FC<{
  onStartWorkday: () => void;
  onStartApp: () => void;
  onJump: (tab?: TabId, role?: RoleId) => void;
}> = ({ onStartWorkday, onStartApp, onJump }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 70, y: 30 });

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % LIVE_SIGNALS.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setMousePos({ x, y });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative overflow-hidden rounded-2xl bg-[#0e234d] text-white border border-[#193c83] shadow-[0_24px_60px_-20px_rgba(14,35,77,0.5)]"
    >
      {/* Interactive Cursor-Tracking Ambient Spotlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(620px circle at ${mousePos.x}% ${mousePos.y}%, rgba(56, 189, 248, 0.16), transparent 60%)`,
        }}
        aria-hidden="true"
      />

      {/* Signature RunIn.One Skewed Blueprint Grid */}
      <div
        className="ri-blueprint-grid pointer-events-none absolute -right-14 -top-24 bottom-[-90px] w-[60%] opacity-40"
        aria-hidden="true"
      />

      <div className="relative z-10 p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* LEFT: Editorial Typography + Actions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/8 border border-white/15 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#cad9ee]">
            <MemoryDiamondGlyph className="h-3.5 w-3.5 text-sky-300" />
            <span>RUNIN.ONE · AI CHO VẬN HÀNH DOANH NGHIỆP</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-[-0.04em] leading-[1.05] text-white">
            Làm chủ{' '}
            <RuneRevealText
              text="tri thức doanh nghiệp."
              className="text-sky-200 font-bold"
            />
          </h1>

          <p className="text-sm sm:text-base text-[#dbe5f4] leading-relaxed max-w-xl">
            <strong className="text-white">Mô hình có thể thuê. Trí tuệ có thể sở hữu.</strong>{' '}
            Hợp nhất 6 phần mềm hiện hữu (MISA, eShop, Đấu thầu, Zalo OA, OneOffice HRM, Kho tài liệu) thành một trung
            tâm điều phối AI chủ động — không thay thế hệ thống cũ.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onJump('workspace')}
              className="ri-sheen-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0e234d] hover:bg-[#edf3fc] text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Zap className="h-4 w-4 text-[#244ccb]" />
              Mở Không gian AI
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onStartApp}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <FileSearch className="h-4 w-4 text-sky-300" />
              Mở Hệ thống Thực tế
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          {/* Sleek KPI Strip */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/15 max-w-lg">
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-white">
                <AnimatedCounter target={85} suffix="%" />
              </div>
              <div className="text-[11px] text-[#b3c2bf] mt-0.5">Giảm thời gian làm thầu</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-sky-300">
                <AnimatedCounter target={1240} />
              </div>
              <div className="text-[11px] text-[#b3c2bf] mt-0.5">SKU khớp eShop ↔ MISA</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-emerald-300">
                <AnimatedCounter target={6} suffix=" tuần" />
              </div>
              <div className="text-[11px] text-[#b3c2bf] mt-0.5">Triển khai Production V1</div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live Autonomous Telemetry Console (The Visual Flex Centerpiece) */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#071226]/90 border border-white/15 shadow-2xl overflow-hidden backdrop-blur-md">
            {/* Console Header */}
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2.5">
                <RunInOneMark className="h-7 w-7" />
                <div>
                  <div className="text-xs font-bold text-white tracking-tight">
                    Autonomous Operations Engine
                  </div>
                  <div className="text-[10px] text-sky-300/90 font-mono flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    LIVE TELEMETRY · 6/6 SYSTEMS SYNCED
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                <Lock className="h-2.5 w-2.5" /> On-Prem
              </span>
            </div>

            {/* Live Signal Feed */}
            <div className="p-3.5 space-y-2">
              {LIVE_SIGNALS.map((sig, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={sig.time}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`w-full text-left p-3 rounded-xl border transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'bg-[#193c83]/60 border-sky-400/50 shadow-[0_0_24px_-8px_rgba(56,189,248,0.45)]'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-sky-300 font-semibold">
                        [{sig.time}] {sig.system}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          sig.status === 'alert'
                            ? 'bg-amber-500/20 text-amber-300'
                            : sig.status === 'learned'
                              ? 'bg-sky-500/20 text-sky-200'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {sig.metric}
                      </span>
                    </div>
                    <div className="text-xs text-white/90 mt-1.5 leading-snug">{sig.action}</div>
                  </button>
                );
              })}
            </div>

            {/* Console Footer */}
            <div className="px-4 py-2.5 bg-white/[0.04] border-t border-white/10 flex items-center justify-between text-[10.5px]">
              <span className="text-slate-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Zero Hallucination · Rule Engine &lt;5ms
              </span>
              <button
                onClick={() => onJump('how-it-works')}
                className="text-sky-300 hover:text-white font-semibold cursor-pointer inline-flex items-center gap-1"
              >
                Xem kiến trúc <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between px-1 text-[10.5px] text-blue-200/75 font-mono">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              NocoBase OSS · Apache-2.0
            </span>
            <span>Mac Mini M4 Ready (150–300 nhân sự)</span>
          </div>
        </div>
      </div>
    </section>
  );
};
