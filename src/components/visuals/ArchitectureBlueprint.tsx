import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { RunInOneMark, SystemBrandIcon } from '../brand/BrandIcons';
import type { RoleId, TabId } from '../../types';

interface LayerInfo {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  summary: string;
  bullets: string[];
  ctaLabel: string;
  ctaTab?: TabId;
  ctaRole?: RoleId;
}

const ARCHITECTURE_LAYERS: LayerInfo[] = [
  {
    id: 'layer-ui',
    index: 'Tầng 4',
    title: 'Giao diện 4 Vai trò & Phê duyệt (NocoBase UI)',
    subtitle: 'Ban Giám đốc • Đấu thầu • Kinh doanh/Zalo • Kế toán/MISA',
    summary: 'Mỗi phòng ban đăng nhập vào đúng không gian việc của mình theo phân quyền chặt chẽ; Ban Giám đốc xem tổng quan và duyệt 1 click.',
    bullets: [
      'Phân quyền dữ liệu theo vai trò & phòng ban đồng bộ từ OneOffice HRM.',
      'Trung tâm phê duyệt HITL & tự động giao việc liên phòng ban.',
      'Chạy trên nền tảng mở NocoBase (Apache-2.0) — không tính phí theo từng user.',
    ],
    ctaLabel: 'Mở màn hình Ban Giám đốc',
    ctaRole: 'ceo',
  },
  {
    id: 'layer-ai',
    index: 'Tầng 3',
    title: 'Lõi AI Agent, GraphRAG & Rule Engine',
    subtitle: '3 AI Agent nghiệp vụ • OCR bản scan • Chọn On-Prem / Cloud • Quota Monitor',
    summary: 'AI chỉ đọc dữ liệu thật từ Data Hub và kiểm chứng bằng Rule Engine (<5ms), đảm bảo mọi câu trả lời đều có trích dẫn nguồn.',
    bullets: [
      'AI Agent Đấu thầu (bóc tách PDF/scan & đối chiếu 1.240 SKU), Kinh doanh (Zalo Copilot), Báo cáo.',
      'Hỗ trợ chạy On-Prem nội bộ cho hồ sơ mật & giá vốn MISA.',
      'Quota Monitor khống chế ngân sách AI theo từng phòng ban.',
    ],
    ctaLabel: 'Thử AI Agent Đấu thầu',
    ctaRole: 'bidding',
  },
  {
    id: 'layer-data',
    index: 'Tầng 2',
    title: 'Integration Hub & Data Hub Chuẩn hóa',
    subtitle: 'Đồng bộ 1 chiều an toàn • Mapping 1.240 SKU • Cách ly dữ liệu lỗi (Quarantine)',
    summary: 'Tự động gom dữ liệu theo mốc thời gian (watermark), chuẩn hóa mã hàng giữa eShop và MISA AMIS, ghi đầy đủ nhật ký đối soát.',
    bullets: [
      'Cơ chế đồng bộ gia tăng + retry tự động khi API bên thứ 3 gián đoạn.',
      'Bảng Master SKU nối thông mã eShop ↔ mã MISA ↔ hồ sơ đấu thầu.',
      'Hỗ trợ fallback import Excel/CSV nếu phần mềm nguồn chưa mở API.',
    ],
    ctaLabel: 'Xem Kho 1.240 SKU',
    ctaTab: 'catalog',
  },
  {
    id: 'layer-sources',
    index: 'Tầng 1',
    title: '6 Phần mềm hiện hữu của RunIn One (Giữ nguyên)',
    subtitle: 'Đấu thầu • eShop • MISA AMIS • Zalo OA • OneOffice HRM • Kho tài liệu',
    summary: 'Không thay thế bất kỳ phần mềm nào đang vận hành. Nhân sự tiếp tục dùng hệ thống quen thuộc mà không bị gián đoạn kinh doanh.',
    bullets: [
      'MISA AMIS & eShop vẫn là nguồn sự thật (Single Source of Truth) cho kế toán & kho.',
      'Zalo OA kết nối qua Official API chính thức, không đụng Zalo cá nhân.',
      'Kho hồ sơ năng lực & CO/CQ được lập chỉ mục tự động cho tìm kiếm nhanh.',
    ],
    ctaLabel: 'Xem trạng thái 6 kết nối',
    ctaTab: 'integration',
  },
];

export const LayeredArchitectureBlueprint: React.FC<{
  onNavigate: (tab?: TabId, role?: RoleId) => void;
}> = ({ onNavigate }) => {
  const [selectedLayerId, setSelectedLayerId] = useState<string>('layer-ai');
  const activeLayer = ARCHITECTURE_LAYERS.find((l) => l.id === selectedLayerId) || ARCHITECTURE_LAYERS[1];

  const sourceApps = [
    { id: 'bidding', label: 'Đấu thầu' },
    { id: 'eshop', label: 'eShop' },
    { id: 'misa', label: 'MISA AMIS' },
    { id: 'zalo', label: 'Zalo OA' },
    { id: 'hrm', label: 'OneOffice' },
    { id: 'docs', label: 'Kho tài liệu' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Cấu trúc Kiến trúc 4 Tầng — Bấm vào từng tầng để xem chi tiết
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Thiết kế tách lớp rõ ràng giúp bảo vệ dữ liệu gốc ở 6 phần mềm cũ và dễ dàng mở rộng về sau
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full self-start">
          <Lock className="h-3 w-3" /> Tách lớp bảo mật • Apache-2.0
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive 4-Layer Visual Stack */}
        <div className="lg:col-span-7 space-y-2">
          {ARCHITECTURE_LAYERS.map((layer, idx) => {
            const isSelected = layer.id === selectedLayerId;
            return (
              <React.Fragment key={layer.id}>
                <button
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B132B] text-white border-[#0B132B] shadow-sm'
                      : 'bg-[#FAFAFC] hover:bg-slate-50 text-slate-800 border-slate-200/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md shrink-0 ${
                          isSelected
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        {layer.index}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold truncate">{layer.title}</div>
                        <div
                          className={`text-[11px] truncate mt-0.5 ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {layer.subtitle}
                        </div>
                      </div>
                    </div>
                    {layer.id === 'layer-ai' && (
                      <RunInOneMark className="h-7 w-7 shrink-0 hidden sm:block" />
                    )}
                  </div>

                  {/* Mini 6-app badges inside Layer 1 */}
                  {layer.id === 'layer-sources' && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mt-3 pt-3 border-t border-slate-200/20">
                      {sourceApps.map((app) => (
                        <div
                          key={app.id}
                          className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg border text-center ${
                            isSelected
                              ? 'bg-white/10 border-white/15 text-white'
                              : 'bg-white border-slate-200/80 text-slate-700'
                          }`}
                        >
                          <SystemBrandIcon id={app.id} className="h-3.5 w-3.5" />
                          <span className="text-[9.5px] font-semibold truncate w-full">{app.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </button>

                {/* Crisp vertical data bus connector between layers */}
                {idx < ARCHITECTURE_LAYERS.length - 1 && (
                  <div className="flex justify-center -my-1" aria-hidden="true">
                    <svg width="160" height="18" viewBox="0 0 160 18" fill="none">
                      <path d="M40 0V18M80 0V18M120 0V18" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 3" />
                      <circle cx="80" cy="9" r="3" fill="#2563EB" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Right: Active Layer Inspector */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-50 border border-slate-200/90 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md">
              Chi tiết {activeLayer.index}
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">{activeLayer.title}</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{activeLayer.summary}</p>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/80">
            {activeLayer.bullets.map((b) => (
              <div key={b} className="flex items-start gap-2 text-xs text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{b}</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => onNavigate(activeLayer.ctaTab, activeLayer.ctaRole)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            {activeLayer.ctaLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * 3-Swimlane Live Flow Diagram for HowItWorksPage
 * Shows visually how a task moves across: Software -> AI Hub -> Human Approval
 */
export const SwimlaneFlowDiagram: React.FC<{
  steps: { id: number; actor: 'system' | 'ai' | 'human'; title: string }[];
  activeStepIdx: number;
  onSelectStep: (idx: number) => void;
}> = ({ steps, activeStepIdx, onSelectStep }) => {
  const laneY: Record<'system' | 'ai' | 'human', number> = {
    system: 42,
    ai: 102,
    human: 162,
  };
  const stepX = [175, 315, 455, 595];

  return (
    <div className="w-full overflow-x-auto bg-[#FAFAFC] rounded-xl border border-slate-200/80 p-3">
      <svg viewBox="0 0 680 205" className="w-full min-w-[540px] h-auto" role="img" aria-label="Sơ đồ 3 làn phối hợp">
        {/* 3 Swimlane bands */}
        <rect x="0" y="14" width="680" height="56" rx="8" fill="#EFF6FF" fillOpacity="0.45" />
        <rect x="0" y="74" width="680" height="56" rx="8" fill="#EEF2FF" fillOpacity="0.45" />
        <rect x="0" y="134" width="680" height="56" rx="8" fill="#ECFDF5" fillOpacity="0.5" />

        {/* Lane Labels */}
        <text x="14" y="38" fontSize="10.5" fontWeight="700" fill="#1E40AF">
          6 Phần mềm cũ
        </text>
        <text x="14" y="53" fontSize="9" fill="#64748B">
          MISA • eShop • Zalo
        </text>

        <text x="14" y="98" fontSize="10.5" fontWeight="700" fill="#3730A3">
          RunIn One AI Hub
        </text>
        <text x="14" y="113" fontSize="9" fill="#64748B">
          Đọc • Đối chiếu • Soạn
        </text>

        <text x="14" y="158" fontSize="10.5" fontWeight="700" fill="#065F46">
          Con người (HITL)
        </text>
        <text x="14" y="173" fontSize="9" fill="#64748B">
          Kiểm tra &amp; Duyệt
        </text>

        {/* Connecting path across steps */}
        {steps.slice(0, -1).map((step, i) => {
          const next = steps[i + 1];
          const x1 = stepX[i] + 18;
          const y1 = laneY[step.actor];
          const x2 = stepX[i + 1] - 18;
          const y2 = laneY[next.actor];
          const isCompleted = i < activeStepIdx;
          return (
            <path
              key={step.id}
              d={`M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`}
              fill="none"
              stroke={isCompleted ? '#2563EB' : '#CBD5E1'}
              strokeWidth={isCompleted ? 2.4 : 1.6}
              strokeDasharray={isCompleted ? undefined : '4 4'}
            />
          );
        })}

        {/* Step Nodes */}
        {steps.map((step, i) => {
          const cx = stepX[i];
          const cy = laneY[step.actor];
          const isCurrent = i === activeStepIdx;
          const isDone = i < activeStepIdx;
          const fill = isCurrent ? '#0B132B' : isDone ? '#2563EB' : '#FFFFFF';
          const stroke = isCurrent ? '#38BDF8' : isDone ? '#2563EB' : '#94A3B8';
          const textFill = isCurrent || isDone ? '#FFFFFF' : '#334155';

          return (
            <g
              key={step.id}
              onClick={() => onSelectStep(i)}
              style={{ cursor: 'pointer' }}
            >
              {isCurrent && (
                <circle cx={cx} cy={cy} r="23" fill="#2563EB" fillOpacity="0.16" />
              )}
              <circle cx={cx} cy={cy} r="17" fill={fill} stroke={stroke} strokeWidth="2" />
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={textFill}>
                B{step.id}
              </text>
              <text
                x={cx}
                y={cy + 29}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={isCurrent ? '700' : '500'}
                fill={isCurrent ? '#0F172A' : '#64748B'}
              >
                {step.title.length > 22 ? `${step.title.slice(0, 21)}…` : step.title}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Medallion Data Pipeline Schematic for IntegrationGovernance
 */
export const MedallionDataFlowSvg: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Luồng làm sạch dữ liệu 4 tầng (Medallion Data Hub)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Đảm bảo dữ liệu từ 6 phần mềm luôn sạch, không trùng lặp và không bao giờ ghi hỏng sổ gốc MISA/eShop
          </p>
        </div>
        <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full self-start">
          Đồng bộ 1 chiều + Quarantine
        </span>
      </div>

      <div className="overflow-x-auto bg-[#FAFAFC] rounded-xl border border-slate-200/80 p-3">
        <svg viewBox="0 0 720 120" className="w-full min-w-[580px] h-auto" role="img" aria-label="Sơ đồ chuẩn hóa dữ liệu Medallion">
          {/* Connectors */}
          <g stroke="#93C5FD" strokeWidth="2" fill="none">
            <path id="m1" d="M 155 60 L 195 60" />
            <path id="m2" d="M 335 60 L 375 60" />
            <path id="m3" d="M 515 60 L 555 60" />
          </g>
          <circle r="3" fill="#2563EB">
            <animateMotion dur="1.8s" repeatCount="indefinite">
              <mpath href="#m1" />
            </animateMotion>
          </circle>
          <circle r="3" fill="#2563EB">
            <animateMotion dur="1.8s" repeatCount="indefinite" begin="0.4s">
              <mpath href="#m2" />
            </animateMotion>
          </circle>
          <circle r="3" fill="#059669">
            <animateMotion dur="1.8s" repeatCount="indefinite" begin="0.8s">
              <mpath href="#m3" />
            </animateMotion>
          </circle>

          {/* 4 Stages */}
          {[
            { x: 15, title: '1. 6 Nguồn gốc', sub: 'API / Webhook / OCR', sub2: 'Giữ nguyên phần mềm cũ', bg: '#FFFFFF', border: '#CBD5E1', titleColor: '#0F172A' },
            { x: 195, title: '2. Landing & Raw', sub: 'Watermark gia tăng', sub2: 'Cách ly bản ghi lỗi', bg: '#EFF6FF', border: '#93C5FD', titleColor: '#1E3A8A' },
            { x: 375, title: '3. Silver Chuẩn hóa', sub: 'Mapping 1.240 SKU', sub2: 'Khớp eShop ↔ MISA', bg: '#EEF2FF', border: '#A5B4FC', titleColor: '#312E81' },
            { x: 555, title: '4. Gold & AI Ready', sub: 'Dashboard + 3 AI Agent', sub2: 'Phân quyền + Audit Log', bg: '#0B132B', border: '#2563EB', titleColor: '#FFFFFF' },
          ].map((st) => (
            <g key={st.title}>
              <rect x={st.x} y="16" width="140" height="88" rx="12" fill={st.bg} stroke={st.border} strokeWidth="1.5" />
              <text x={st.x + 70} y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill={st.titleColor}>
                {st.title}
              </text>
              <text x={st.x + 70} y="62" textAnchor="middle" fontSize="9.8" fontWeight="600" fill={st.bg === '#0B132B' ? '#93C5FD' : '#334155'}>
                {st.sub}
              </text>
              <text x={st.x + 70} y="80" textAnchor="middle" fontSize="9" fill={st.bg === '#0B132B' ? '#CBD5E1' : '#64748B'}>
                {st.sub2}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};
