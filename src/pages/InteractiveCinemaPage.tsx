import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { MemoryDiamondGlyph } from '../components/brand/BrandIcons';
import { ScientificExecutionDag } from '../components/cinema/ScientificExecutionDag';
import { VirtualCursor } from '../components/cinema/VirtualCursor';
import { CINEMA_SCENARIOS } from '../data/cinemaScenarios';
import type { CinemaScenario } from '../data/cinemaScenarios';

function useTypewriter(target: string | undefined, stepKey: string, speedMs: number): string {
  const [text, setText] = useState('');

  useEffect(() => {
    if (!target) {
      setText('');
      return;
    }
    setText('');
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setText(target.slice(0, i));
      if (i >= target.length) clearInterval(timer);
    }, speedMs);
    return () => clearInterval(timer);
  }, [target, stepKey, speedMs]);

  return text;
}

export const InteractiveCinemaPage: React.FC = () => {
  const { setActiveRole, setActiveTab } = useDemo();
  const [scenarioId, setScenarioId] = useState<CinemaScenario['id']>('bidding');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<1 | 1.5>(1);
  const [clicking, setClicking] = useState<boolean>(false);

  const scenario = CINEMA_SCENARIOS.find((s) => s.id === scenarioId) || CINEMA_SCENARIOS[0];
  const step = scenario.steps[stepIdx] || scenario.steps[0];
  const stepKey = `${scenario.id}-${step.id}`;

  const typedQuery = useTypewriter(step.typedText, stepKey, speed === 1.5 ? 18 : 28);
  const streamedReply = useTypewriter(step.streamedAnswer, stepKey, speed === 1.5 ? 10 : 16);

  useEffect(() => {
    setClicking(false);
    if (!step.clickRipple) return;
    const t1 = setTimeout(() => setClicking(true), 680);
    const t2 = setTimeout(() => setClicking(false), 1350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [stepKey, step.clickRipple]);

  useEffect(() => {
    if (!isPlaying) return;
    const waitMs = Math.round(step.durationMs / speed);
    const timer = setTimeout(() => {
      if (stepIdx < scenario.steps.length - 1) {
        setStepIdx((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    }, waitMs);
    return () => clearTimeout(timer);
  }, [isPlaying, stepIdx, scenario.steps.length, step.durationMs, speed]);

  const handleSelectScenario = (id: CinemaScenario['id']) => {
    setScenarioId(id);
    setStepIdx(0);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && stepIdx >= scenario.steps.length - 1) {
      setStepIdx(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleJumpLive = () => {
    if (scenario.id === 'rag') {
      setActiveTab('knowledge');
    } else {
      setActiveRole(scenario.roleId);
    }
  };

  return (
    <div className="space-y-6 pb-4 ri-fade-up">
      {/* Executive Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#193c83]">
            <MemoryDiamondGlyph className="h-3.5 w-3.5" />
            TRÌNH DIỄN TƯƠNG TÁC · 6 QUY TRÌNH · 34 TÁC VỤ KHAI THÁC
          </div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#193c83] mt-1">
            Quan sát Hệ thống Tự động Xử lý Toàn bộ Nghiệp vụ Doanh nghiệp
          </h1>
          <p className="text-sm text-[#556579] mt-0.5 max-w-3xl">
            Bao phủ trọn bộ 7 hệ thống hiện hữu: Đấu thầu, eShop (1.240 SKU), MISA AMIS, Zalo OA, OneOffice HRM và Kho
            Tài liệu RAG — chạy đồng bộ cùng Sơ đồ Thực thi Khoa học.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Tạm dừng' : stepIdx >= scenario.steps.length - 1 ? 'Phát lại' : 'Tiếp tục'}
          </button>

          <button
            onClick={() => setSpeed(speed === 1 ? 1.5 : 1)}
            className="px-3 py-2 rounded-xl bg-white border border-[#dce5f0] text-xs font-bold text-[#1d2d42] hover:border-[#193c83] cursor-pointer"
          >
            {speed}x
          </button>

          <button
            onClick={() => {
              setStepIdx(0);
              setIsPlaying(true);
            }}
            className="p-2 rounded-xl bg-white border border-[#dce5f0] text-[#556579] hover:text-[#193c83] cursor-pointer"
            title="Phát lại từ bước 1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={handleJumpLive}
            className="ri-sheen-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#244ccb] hover:bg-[#193c83] text-white text-xs font-bold cursor-pointer"
          >
            Trải nghiệm trực tiếp
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 6 Deep Scenario Selector Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
        {CINEMA_SCENARIOS.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              onClick={() => handleSelectScenario(sc.id)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#193c83] text-white border-[#193c83] shadow-sm'
                  : 'bg-white text-[#1d2d42] border-[#dce5f0] hover:border-[#8da5c4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-bold ${active ? 'text-white' : 'text-[#193c83]'}`}>{sc.shortTitle}</span>
                <span className={`text-[10px] font-mono ${active ? 'text-emerald-300' : 'text-emerald-700 font-semibold'}`}>
                  {sc.afterTime}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {sc.systemsInvolved.map((sys) => (
                  <span
                    key={sys}
                    className={`text-[9.5px] px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/15 text-[#dbe5f4]' : 'bg-[#f5f7fb] text-[#556579] border border-[#dce5f0]'
                    }`}
                  >
                    {sys}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* SPLIT-SCREEN STAGE: Left Interactive Viewport (7) + Right Scientific DAG (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Live Product Viewport with Virtual Cursor */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#dce5f0] shadow-[0_10px_30px_-14px_rgba(25,60,131,0.16)] overflow-hidden flex flex-col">
          {/* App Window Chrome */}
          <div className="px-4 py-2.5 bg-[#f5f7fb] border-b border-[#dce5f0] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              </div>
              <span className="ml-2 text-[11px] font-mono text-[#556579] bg-white px-2.5 py-0.5 rounded border border-[#dce5f0]">
                runin.one/workspace/{scenario.id}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#193c83]">
              Bước {stepIdx + 1}/{scenario.steps.length} · {scenario.roleName}
            </span>
          </div>

          {/* Viewport Body with Animated Virtual Cursor */}
          <div className="relative flex-1 p-5 bg-[#fafbfd] min-h-[450px] overflow-hidden">
            <VirtualCursor
              x={step.cursorPos.x}
              y={step.cursorPos.y}
              label={step.cursorLabel}
              clicking={clicking}
            />

            {/* SCENARIO 1: BIDDING (6 STEPS) */}
            {scenario.id === 'bidding' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#dce5f0]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-[#edf3fc] text-[#193c83] flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1d2d42] truncate">HSMT_2026_084_BangYeuCauKyThuat.pdf</div>
                      <div className="text-[10px] text-[#556579]">38 trang (kèm phụ lục scan) • Hạn nộp: 12/12/2026</div>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold shrink-0 ${stepIdx === 0 ? 'bg-[#244ccb] text-white ring-4 ring-[#244ccb]/20' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                    {stepIdx === 0 ? 'Đang OCR 38 trang...' : 'OCR hoàn tất'}
                  </span>
                </div>

                {/* Step 2+: Legal Risk Alert */}
                {stepIdx >= 1 && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-2 text-xs">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-amber-900">
                      <strong>Soát pháp lý (Trang 11 &amp; 24):</strong> Bảo lãnh dự thầu 3% (38 triệu) • Phạt chậm tiến độ 0,2%/ngày nếu quá 7 ngày.
                    </div>
                  </div>
                )}

                {/* Step 3+: 1.240 SKU Comparison Table */}
                {stepIdx >= 2 && (
                  <div className="rounded-xl bg-white border border-[#dce5f0] overflow-hidden">
                    <div className="px-3 py-2 bg-[#f5f7fb] border-b border-[#dce5f0] flex items-center justify-between text-[10px] font-bold text-[#556579]">
                      <span>ĐỐI CHIẾU 1.240 SKU (ESHOP + MISA AMIS)</span>
                      <span className="text-[#193c83]">Biên gộp: {stepIdx >= 3 ? '25,4%' : '23,1%'}</span>
                    </div>
                    <div className="divide-y divide-[#dce5f0] text-xs">
                      <div className={`p-2.5 flex items-center justify-between gap-2 ${stepIdx >= 3 ? 'bg-emerald-50/35' : 'bg-amber-50/40'}`}>
                        <div>
                          <div className="font-semibold text-[#1d2d42]">Tủ thép 5 tầng 150kg (SL: 40)</div>
                          <div className="text-[10px] text-[#556579]">
                            {stepIdx >= 3 ? 'Đã đổi: RIO-ST-508P (180kg) • Sẵn 45 tủ' : 'RIO-ST-502 chỉ còn 16 tủ (thiếu 24)'}
                          </div>
                        </div>
                        <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded ${stepIdx >= 3 ? 'bg-emerald-50 text-emerald-700' : 'bg-[#244ccb] text-white'}`}>
                          {stepIdx >= 3 ? 'Đạt 100%' : 'Đổi RIO-ST-508P'}
                        </span>
                      </div>
                      <div className={`p-2.5 flex items-center justify-between gap-2 ${stepIdx >= 3 ? 'bg-emerald-50/35' : 'bg-amber-50/40'}`}>
                        <div>
                          <div className="font-semibold text-[#1d2d42]">Bộ lưu điện 2000VA Online (SL: 25)</div>
                          <div className="text-[10px] text-[#556579]">
                            {stepIdx >= 3 ? 'Đã đổi: RIO-PW-2000X • Sẵn 32 bộ' : 'Mã 1500VA không đạt công suất'}
                          </div>
                        </div>
                        <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded ${stepIdx >= 3 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                          {stepIdx >= 3 ? 'Đạt 100%' : 'Đề xuất 2000X'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 5+: Auto-attached CO/CQ & Export + Submit HITL */}
                {stepIdx >= 4 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border ${stepIdx === 4 ? 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-4 ring-emerald-500/15' : 'bg-white text-[#1d2d42] border-[#dce5f0]'}`}>
                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                      Đính kèm HĐ #HD-2025-112 + CO/CQ + Excel
                    </span>
                    <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold ${stepIdx === 5 ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20' : 'bg-[#193c83] text-white'}`}>
                      {stepIdx === 5 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                      {stepIdx === 5 ? 'Đã chuyển Ban Giám đốc' : 'Gửi duyệt HITL'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* SCENARIO 2: CEO (6 STEPS) */}
            {scenario.id === 'ceo' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[#edf3fc] border border-[#dce5f0] text-xs text-[#193c83] flex items-center justify-between">
                  <span><strong>Bản tin 08:00:</strong> Doanh thu T12: 4,92 tỷ (+8,1%) • 1 đơn lệch MISA • 1 mã sắp hết kho</span>
                  <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-[#dce5f0]">AUTO</span>
                </div>

                {stepIdx >= 1 && (
                  <div className="p-3 rounded-xl bg-white border border-[#dce5f0] space-y-2">
                    <div className="flex justify-end">
                      <div className="max-w-[88%] rounded-xl px-3 py-1.5 bg-[#193c83] text-white text-xs">
                        {stepIdx === 1
                          ? typedQuery || 'Gói HSMT-2026-084...'
                          : stepIdx >= 3
                            ? 'Kiểm tra giúp anh công nợ quá hạn & hàng tồn chậm trên 90 ngày?'
                            : 'Gói HSMT-2026-084 lời bao nhiêu %, tồn kho có rủi ro gì không?'}
                      </div>
                    </div>

                    {stepIdx >= 2 && (
                      <div className="rounded-xl p-3 bg-[#f5f7fb] border border-[#dce5f0] text-xs text-[#1d2d42] space-y-1.5">
                        <div className="leading-relaxed">
                          {stepIdx === 2
                            ? streamedReply
                            : stepIdx === 3
                              ? streamedReply
                              : scenario.steps[3].streamedAnswer}
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1 border-t border-[#dce5f0]">
                          {(stepIdx >= 3 ? scenario.steps[3].citations : scenario.steps[2].citations)?.map((c) => (
                            <span key={c} className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-[#dce5f0] text-[#193c83]">
                              Nguồn: {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {stepIdx >= 4 && (
                  <div className={`p-3.5 rounded-xl border ${stepIdx === 5 ? 'bg-emerald-50/70 border-emerald-300' : 'bg-white border-[#dce5f0]'}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#193c83]">Duyệt gói thầu 1,12 tỷ &amp; Nhập 20 bộ RIO-CL-320</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                        {stepIdx === 5 ? 'Đã giao 3 phòng ban' : 'Đã duyệt HITL'}
                      </span>
                    </div>
                    {stepIdx === 5 && (
                      <div className="grid grid-cols-3 gap-2 mt-2.5 text-[10.5px]">
                        <div className="p-2 rounded bg-white border border-emerald-200 font-semibold text-emerald-800">✓ Kinh doanh: Chào giá</div>
                        <div className="p-2 rounded bg-white border border-emerald-200 font-semibold text-emerald-800">✓ Kế toán: Dự toán MISA</div>
                        <div className="p-2 rounded bg-white border border-emerald-200 font-semibold text-emerald-800">✓ Kho: Nhập RIO-CL-320</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SCENARIO 3: ZALO OA (6 STEPS) */}
            {scenario.id === 'zalo' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 h-full">
                <div className="sm:col-span-7 bg-white rounded-xl border border-[#dce5f0] p-3.5 flex flex-col justify-between space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-[#dce5f0]">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1d2d42]">
                      <MessageSquare className="h-4 w-4 text-[#244ccb]" />
                      Anh Tuấn · Xây lắp Hoàng Gia
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">Đặt lần 3</span>
                  </div>

                  <div className="space-y-2 flex-1 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#f5f7fb] border border-[#dce5f0]">
                      Shop còn sẵn 10 bộ lưu điện 2000VA Online không? Khách quen đặt lần 3 giảm giúp anh 6% nhé.
                    </div>
                    {stepIdx >= 4 && (
                      <div className="flex justify-end">
                        <div className="p-2.5 rounded-xl bg-[#244ccb] text-white max-w-[92%]">
                          {scenario.steps[3].streamedAnswer}
                        </div>
                      </div>
                    )}
                    {stepIdx === 5 && (
                      <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                        ✓ Đơn #SO-2026-8825 đã đồng bộ sang Kế toán MISA &amp; cộng KPI doanh số.
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#dce5f0]">
                    <span className="flex-1 text-center py-1.5 rounded-lg bg-[#193c83] text-white text-[11px] font-bold">
                      {stepIdx >= 4 ? 'Đã gửi Zalo OA' : 'Gửi báo giá'}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${stepIdx >= 4 ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                      <ShoppingCart className="h-3 w-3" /> {stepIdx >= 4 ? '#SO-8825' : 'Đơn nháp'}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-5 bg-[#edf3fc]/70 rounded-xl border border-[#dce5f0] p-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#193c83]">AI Copilot · RBAC Sales</div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#dce5f0] text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-[#193c83]">RIO-PW-2000X</span>
                      <span className="text-emerald-700 font-bold">Sẵn 32</span>
                    </div>
                    <div className="text-[11px] text-[#556579]">Giá B2B: 11.200.000đ</div>
                    <div className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                      <Lock className="h-2.5 w-2.5" /> Giá vốn MISA: Ẩn với Sales
                    </div>
                  </div>

                  {stepIdx >= 2 && (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                      <strong>Quy định chiết khấu 6%:</strong> Vượt mức Sales (3%) → Đã tự trình Sếp (Biên gộp 21,4% đạt chuẩn ≥18%).
                    </div>
                  )}

                  {stepIdx >= 3 && (
                    <div className="p-2.5 rounded-lg bg-white border border-[#dce5f0] text-[11px] text-[#1d2d42] leading-relaxed">
                      {stepIdx === 3 ? streamedReply : scenario.steps[3].streamedAnswer}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SCENARIO 4: MISA & KHO (6 STEPS) */}
            {scenario.id === 'misa' && (
              <div className="space-y-3">
                <div className="rounded-xl bg-white border border-[#dce5f0] overflow-hidden">
                  <div className="px-3.5 py-2 bg-[#f5f7fb] border-b border-[#dce5f0] flex items-center justify-between text-[10px] font-bold text-[#556579]">
                    <span>ĐỐI SOÁT ESHOP ↔ MISA AMIS (14 ĐƠN)</span>
                    <span className="text-emerald-700">{stepIdx >= 2 ? '14/14 Khớp 100%' : '13 Khớp • 1 Cách ly'}</span>
                  </div>
                  <div className="divide-y divide-[#dce5f0] text-xs">
                    <div className={`p-3 ${stepIdx >= 2 ? 'bg-emerald-50/40' : 'bg-amber-50/60'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono font-bold text-[#1d2d42]">#SO-2026-8820 · Kỹ thuật Hưng Thịnh</div>
                          <div className="text-[11px] text-[#556579]">
                            eShop: 86.450.000đ • MISA: {stepIdx >= 2 ? '86.450.000đ (Đã tách phí ship)' : '86.000.000đ (Lệch 450k)'}
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold shrink-0 ${stepIdx >= 4 ? 'bg-emerald-600 text-white' : stepIdx >= 2 ? 'bg-[#244ccb] text-white' : 'bg-amber-600 text-white'}`}>
                          {stepIdx >= 4 ? 'HĐĐT #0004826' : stepIdx >= 2 ? 'Đã khớp 100%' : 'Quarantine 450k'}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold text-[#1d2d42]">#SO-2026-8819 · Thương mại Việt Tiến</div>
                        <div className="text-[11px] text-[#556579]">148.500.000đ • Khớp mã vật tư MISA</div>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold ${stepIdx >= 4 ? 'bg-emerald-600 text-white' : 'bg-[#edf3fc] text-[#193c83]'}`}>
                        <FileCheck2 className="h-3.5 w-3.5" /> {stepIdx >= 4 ? 'Đã xuất HĐĐT' : 'Sẵn sàng xuất'}
                      </span>
                    </div>
                  </div>
                </div>

                {stepIdx >= 3 && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2 text-xs">
                    <span className="text-amber-900">
                      <strong>Cảnh báo kho:</strong> Mã RIO-CL-320 còn 8/15 bộ → Đã tạo phiếu đề xuất nhập 20 bộ trình CEO.
                    </span>
                  </div>
                )}

                {stepIdx === 5 && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    Đã lưu Audit Log phát hành HĐĐT &amp; đồng bộ doanh thu lên Dashboard Ban Giám đốc.
                  </div>
                )}
              </div>
            )}

            {/* SCENARIO 5: RAG DOCUMENT & LEGAL (5 STEPS) */}
            {scenario.id === 'rag' && (
              <div className="space-y-3.5">
                <div className="p-3 rounded-xl bg-white border border-[#dce5f0] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-[#193c83]" />
                    <div>
                      <div className="text-xs font-bold text-[#1d2d42]">HopDong_NguyenTac_2026_Scan.pdf</div>
                      <div className="text-[10.5px] text-[#556579]">28 trang bản scan có dấu đỏ • 42 chunks • Quyền: Đấu thầu &amp; BGD</div>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    OCR + RBAC OK
                  </span>
                </div>

                {stepIdx >= 2 && (
                  <div className="p-3.5 rounded-xl bg-white border border-[#dce5f0] space-y-2.5">
                    <div className="flex justify-end">
                      <div className="rounded-xl px-3 py-1.5 bg-[#193c83] text-white text-xs max-w-[85%]">
                        {stepIdx === 2 ? typedQuery || 'Hợp đồng này...' : 'Hợp đồng này quy định mức phạt giao chậm và bảo hành bao lâu?'}
                      </div>
                    </div>

                    {stepIdx >= 3 && (
                      <div className="p-3 rounded-xl bg-[#f5f7fb] border border-[#dce5f0] text-xs text-[#1d2d42] space-y-2">
                        <div className="leading-relaxed">
                          {stepIdx === 3 ? streamedReply : scenario.steps[3].streamedAnswer}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#dce5f0]">
                          {scenario.steps[3].citations?.map((c) => (
                            <span key={c} className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-[#dce5f0] text-[#193c83]">
                              Trích dẫn: {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {stepIdx === 4 && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center justify-between">
                    <span>✓ Đã xuất Bảng tóm tắt 4 điểm rủi ro pháp lý (1 trang) gửi Pháp chế &amp; BGD.</span>
                  </div>
                )}
              </div>
            )}

            {/* SCENARIO 6: ONEOFFICE HRM & WORKLOAD ORCHESTRATION (5 STEPS) */}
            {scenario.id === 'hrm' && (
              <div className="space-y-3.5">
                <div className="p-3 rounded-xl bg-white border border-[#dce5f0] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-4 w-4 text-[#193c83]" />
                    <div>
                      <div className="text-xs font-bold text-[#1d2d42]">OneOffice HRM · 68 nhân sự · 5 phòng ban</div>
                      <div className="text-[10.5px] text-[#556579]">Tỷ lệ đi làm hôm nay: 97,1% • Đồng bộ phân quyền RBAC tự động</div>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold px-2.5 py-1 rounded bg-[#edf3fc] text-[#193c83]">
                    {stepIdx >= 1 ? 'RBAC Synced' : 'Đang đồng bộ'}
                  </span>
                </div>

                {stepIdx >= 2 && (
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-3 rounded-xl bg-white border border-[#dce5f0]">
                      <div className="text-[10px] text-[#556579]">Phòng Đấu thầu</div>
                      <div className="text-sm font-bold text-rose-600 mt-0.5">92% tải (4 gói)</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-[#dce5f0]">
                      <div className="text-[10px] text-[#556579]">Kinh doanh B2B</div>
                      <div className="text-sm font-bold text-emerald-700 mt-0.5">KPI 114%</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-[#dce5f0]">
                      <div className="text-[10px] text-[#556579]">Kế toán MISA</div>
                      <div className="text-sm font-bold text-[#193c83] mt-0.5">100% đúng hạn</div>
                    </div>
                  </div>
                )}

                {stepIdx >= 3 && (
                  <div className="p-3.5 rounded-xl bg-[#edf3fc] border border-[#dce5f0] text-xs text-[#1d2d42] leading-relaxed">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#193c83] mb-1">
                      Đề xuất điều phối nhân lực tự động
                    </div>
                    {stepIdx === 3 ? streamedReply : scenario.steps[3].streamedAnswer}
                  </div>
                )}

                {stepIdx === 4 && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                    ✓ Đã xuất Báo cáo hiệu suất tuần cho Ban Giám đốc &amp; chuẩn bị bảng công đối chiếu MISA.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step Timeline & Clean Executive Narration */}
          <div className="p-4 bg-white border-t border-[#dce5f0] space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {scenario.steps.map((s, idx) => {
                const active = idx === stepIdx;
                const done = idx < stepIdx;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(idx);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#193c83] text-white'
                        : done
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-[#f5f7fb] text-[#556579] hover:text-[#193c83]'
                    }`}
                  >
                    {s.id}. {s.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#1d2d42] leading-relaxed font-medium">{step.caption}</p>
          </div>
        </div>

        {/* RIGHT: Live Synchronized Scientific Execution DAG */}
        <div className="lg:col-span-5">
          <ScientificExecutionDag
            activeNodes={step.activeNodes}
            latency={step.latency}
            grounding={step.grounding}
            securityMode={step.securityMode}
            beforeTime={scenario.beforeTime}
            afterTime={scenario.afterTime}
          />
        </div>
      </div>

      {/* Live Extracted Tasks Checklist — proves depth of tasks automated in this scenario */}
      <div className="bg-white rounded-xl border border-[#dce5f0] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#193c83]">
              DANH MỤC TÁC VỤ HỆ THỐNG KHAI THÁC TRONG KỊCH BẢN NÀY
            </div>
            <div className="text-xs text-[#556579] mt-0.5">{scenario.title}</div>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
            {stepIdx + 1} / {scenario.steps.length} tác vụ
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {scenario.steps.map((s, idx) => {
            const done = idx <= stepIdx;
            const current = idx === stepIdx;
            return (
              <button
                key={s.id}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(idx);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  current
                    ? 'bg-[#edf3fc] border-[#244ccb] ring-1 ring-[#244ccb]/20'
                    : done
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-[#f5f7fb]/60 border-[#dce5f0] opacity-75 hover:opacity-100'
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    current ? 'text-[#244ccb]' : done ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                <div className="text-xs leading-snug">
                  <div className="font-bold text-[#1d2d42]">
                    {s.id}. {s.shortLabel}
                  </div>
                  <div className="text-[11px] text-[#556579] mt-0.5">{s.taskDoneLabel}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
