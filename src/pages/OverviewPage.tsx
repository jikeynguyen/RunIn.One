import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Lock,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { BeforeAfterCurtain } from '../components/visuals/BeforeAfterCurtain';
import { CompoundingMemoryCard } from '../components/visuals/CompoundingMemoryCard';
import { EnterpriseGraphD3 } from '../components/visuals/EnterpriseGraphD3';
import { LiveFlexHero } from '../components/visuals/LiveFlexHero';
import { AiCoworkerWorkspace } from './AiCoworkerWorkspace';
import type { RoleId, TabId } from '../types';

const SLIDES = [
  { id: 'slide-1', num: '01', label: 'Bản đồ Kết nối', dark: true },
  { id: 'slide-2', num: '02', label: 'Trước & Sau', dark: false },
  { id: 'slide-3', num: '03', label: 'Tổng quan', dark: true },
  { id: 'slide-4', num: '04', label: 'Không gian AI', dark: false },
  { id: 'slide-5', num: '05', label: 'Trí tuệ & Liên hệ', dark: true },
];

export const OverviewPage: React.FC = () => {
  const { setActiveRole, setActiveTab } = useDemo();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState<number>(0);

  const handleJump = (tab?: TabId, role?: RoleId) => {
    if (role) setActiveRole(role);
    else if (tab) setActiveTab(tab);
  };

  const scrollToSlide = (idx: number) => {
    const el = document.getElementById(SLIDES[idx].id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Track active slide via IntersectionObserver
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = SLIDES.findIndex((s) => s.id === entry.target.id);
            if (idx !== -1) setActiveSlide(idx);
          }
        });
      },
      { root, threshold: 0.52 },
    );

    SLIDES.forEach((s) => {
      const node = document.getElementById(s.id);
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, []);

  // Keyboard Up/Down Keynote navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (activeSlide < SLIDES.length - 1) {
          e.preventDefault();
          scrollToSlide(activeSlide + 1);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (activeSlide > 0) {
          e.preventDefault();
          scrollToSlide(activeSlide - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSlide]);

  const isDarkSlide = SLIDES[activeSlide]?.dark ?? true;

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] overflow-hidden">
      {/* Right-Edge Keynote Navigation Dots */}
      <div
        className="hidden md:flex flex-col items-end gap-2.5 fixed right-5 top-1/2 -translate-y-1/2 z-30"
        aria-label="Điều hướng slide Keynote"
      >
        {SLIDES.map((s, idx) => {
          const active = idx === activeSlide;
          return (
            <button
              key={s.id}
              onClick={() => scrollToSlide(idx)}
              className="group flex items-center gap-2 cursor-pointer focus:outline-none"
              title={`${s.num}. ${s.label}`}
            >
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded transition-all ${
                  active
                    ? isDarkSlide
                      ? 'bg-white text-[#0e234d] opacity-100'
                      : 'bg-[#193c83] text-white opacity-100'
                    : isDarkSlide
                      ? 'bg-white/10 text-white/80 opacity-0 group-hover:opacity-100'
                      : 'bg-white/90 text-[#193c83] border border-[#dce5f0] opacity-0 group-hover:opacity-100'
                }`}
              >
                {s.num} · {s.label}
              </span>
              <span
                className={`block rounded-full transition-all ${
                  active
                    ? isDarkSlide
                      ? 'h-3 w-3 bg-sky-300 ring-4 ring-sky-300/25'
                      : 'h-3 w-3 bg-[#193c83] ring-4 ring-[#193c83]/20'
                    : isDarkSlide
                      ? 'h-2 w-2 bg-white/40 group-hover:bg-white'
                      : 'h-2 w-2 bg-[#8da5c4] group-hover:bg-[#193c83]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* 100vh Snap-Scroll Keynote Container */}
      <div
        ref={scrollerRef}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-smooth"
      >
        {/* ============================================================
            SLIDE 01: INTERACTIVE 6-SYSTEM CONNECTION MAP (IMMEDIATE VIEW)
           ============================================================ */}
        <section
          id="slide-1"
          className="snap-start min-h-[calc(100vh-4rem)] w-full bg-[#07132c] flex flex-col justify-center px-4 sm:px-8 lg:px-12 py-8 relative overflow-hidden"
        >
          <div
            className="ri-blueprint-grid pointer-events-none absolute -right-12 -top-20 bottom-[-80px] w-[55%] opacity-25"
            aria-hidden="true"
          />
          <div className="max-w-[1280px] w-full mx-auto relative z-10 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono font-bold text-sky-300 mb-1">01 / 05 · BẢN ĐỒ KẾT NỐI</div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white leading-tight">
                  Bản đồ kết nối 6 phần mềm — Mọi dữ liệu quy về một mối.
                </h2>
                <p className="text-sm text-blue-200/85 mt-1.5">
                  Bấm hoặc kéo từng nút tròn bên dưới (MISA, eShop, Zalo OA, Đấu thầu, OneOffice, Kho tài liệu) để xem cách RunIn.One kết nối.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('how-it-works')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold text-white cursor-pointer self-start md:self-end shrink-0"
              >
                Xem kiến trúc &amp; Mac Mini M4
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <EnterpriseGraphD3 onNavigate={handleJump} variant="dark" />
          </div>

          <button
            onClick={() => scrollToSlide(1)}
            className="mt-5 mx-auto inline-flex items-center gap-2 text-xs font-medium text-blue-200/80 hover:text-white transition-colors cursor-pointer relative z-10"
          >
            <span>Cuộn xuống để xem so sánh Trước &amp; Sau</span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ============================================================
            SLIDE 02: INTERACTIVE BEFORE / AFTER CURTAIN SLIDER
           ============================================================ */}
        <section
          id="slide-2"
          className="snap-start min-h-[calc(100vh-4rem)] w-full bg-[#f5f7fb] flex flex-col justify-center px-4 sm:px-8 lg:px-12 py-10"
        >
          <div className="max-w-[1240px] w-full mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="text-[11px] font-mono font-bold text-[#244ccb] mb-1.5">02 / 05</div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#193c83] leading-tight">
                  Từ 6 phần mềm rời rạc sang 1 trung tâm điều phối.
                </h2>
                <p className="text-sm text-[#556579] mt-2">
                  Không phải bỏ MISA, eShop hay Zalo. Kéo thanh màn chắn bên dưới để thấy rõ toàn bộ thay đổi trong vận
                  hành hàng ngày.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('workday')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#dce5f0] hover:border-[#193c83] text-xs font-bold text-[#193c83] cursor-pointer self-start md:self-end shrink-0"
              >
                <Clock className="h-4 w-4 text-[#244ccb]" />
                Xem vận hành 08:00 – 17:30
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <BeforeAfterCurtain />
          </div>
        </section>

        {/* ============================================================
            SLIDE 03: FULL-BLEED DARK SAPPHIRE HERO + LIVE TELEMETRY
           ============================================================ */}
        <section
          id="slide-3"
          className="snap-start min-h-[calc(100vh-4rem)] w-full bg-[#0a1836] flex flex-col justify-center relative px-4 sm:px-8 lg:px-12 py-8"
        >
          <div className="max-w-[1320px] w-full mx-auto">
            <LiveFlexHero
              onStartWorkday={() => setActiveTab('workday')}
              onStartApp={() => setActiveRole('bidding')}
              onJump={(tab, role) => {
                if (tab === 'workspace') setActiveTab('workspace');
                else handleJump(tab, role);
              }}
            />
          </div>
        </section>

        {/* ============================================================
            SLIDE 04: EMBEDDED AI COWORKER WORKSPACE
           ============================================================ */}
        <section
          id="slide-4"
          className="snap-start min-h-[calc(100vh-4rem)] w-full bg-[#f5f7fb] flex flex-col justify-center px-4 sm:px-8 lg:px-12 py-8"
        >
          <div className="max-w-[1320px] w-full mx-auto space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono font-bold text-[#244ccb] mb-1">04 / 05</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#193c83] leading-tight">
                  Không gian làm việc AI — Giao việc, quan sát và tiếp quản bất cứ lúc nào.
                </h2>
              </div>
              <button
                onClick={() => setActiveTab('workspace')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-xs font-semibold text-white cursor-pointer self-start md:self-end shrink-0"
              >
                Mở toàn màn hình
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <AiCoworkerWorkspace embedded onExpandFull={() => setActiveTab('workspace')} />
          </div>
        </section>

        {/* ============================================================
            SLIDE 05: COMPOUNDING INTELLIGENCE + GRAND CLOSING CTA
           ============================================================ */}
        <section
          id="slide-5"
          className="snap-start min-h-[calc(100vh-4rem)] w-full bg-[#193c83] text-white flex flex-col justify-center px-4 sm:px-8 lg:px-12 py-10 relative overflow-hidden"
        >
          <div
            className="ri-blueprint-grid pointer-events-none absolute -right-12 -top-20 bottom-[-80px] w-[58%] opacity-35"
            aria-hidden="true"
          />

          <div className="max-w-[1260px] w-full mx-auto relative z-10 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="text-[11px] font-mono font-bold text-sky-200">05 / 05 · TRÍ TUỆ TÍCH LŨY</div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-tight text-white">
                  Kết nối hệ thống. Điều phối công việc bằng AI.
                </h2>
                <p className="text-sm text-[#dbe5f4]">
                  Mô hình có thể thuê. Trí tuệ tích lũy theo từng lần duyệt thuộc về riêng doanh nghiệp của bạn.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => setActiveRole('bidding')}
                  className="ri-sheen-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#193c83] hover:bg-[#edf3fc] text-xs font-bold cursor-pointer"
                >
                  Mở Hệ thống Thực tế
                  <ArrowUpRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setActiveTab('roi')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/25 text-white text-xs font-semibold cursor-pointer"
                >
                  <TrendingUp className="h-4 w-4 text-sky-200" />
                  Tính ROI 12 tháng
                </button>
              </div>
            </div>

            {/* Compounding Memory Card */}
            <CompoundingMemoryCard />

            {/* Clean RunIn.One Brand Footer */}
            <div className="pt-4 border-t border-white/25 flex flex-wrap items-center justify-between gap-3 text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#cad9ee]">
              <span>RUNIN.ONE · AI CHO VẬN HÀNH DOANH NGHIỆP</span>
              <span className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> NocoBase Apache-2.0
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3.5 w-3.5" /> On-Prem Ready
                </span>
                <span>WhatsApp · 0972 666 378</span>
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
