import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Database,
  FileSearch,
  Lock,
  MessageSquare,
  Pause,
  Play,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { SwimlaneFlowDiagram } from '../components/visuals/ArchitectureBlueprint';
import { InfrastructureSizingCard } from '../components/visuals/InfrastructureSizingCard';
import type { RoleId, TabId } from '../types';

interface FlowStep {
  id: number;
  actor: 'system' | 'ai' | 'human';
  actorLabel: string;
  systemSource: string;
  title: string;
  whatHappens: string;
  safetyCheck: string;
  duration: string;
}

interface Scenario {
  id: string;
  title: string;
  shortTitle: string;
  beforeTime: string;
  afterTime: string;
  triggerLabel: string;
  targetRole?: RoleId;
  targetTab?: TabId;
  steps: FlowStep[];
}

const SCENARIOS: Scenario[] = [
  {
    id: 'bidding-flow',
    title: 'Kịch bản 1: Nhận hồ sơ mời thầu → Ra phương án & Giao việc',
    shortTitle: '1. Hồ sơ Đấu thầu',
    beforeTime: 'Trước đây: 1,5 – 2 ngày',
    afterTime: 'Với hệ thống: ~20 phút',
    triggerLabel: 'Khi có gói thầu mới (PDF/Scan 38 trang)',
    targetRole: 'bidding',
    steps: [
      {
        id: 1,
        actor: 'system',
        actorLabel: 'Phần mềm Đấu thầu → Data Hub',
        systemSource: 'Phần mềm Đấu thầu + Kho tài liệu',
        title: 'Tiếp nhận & đọc tự động hồ sơ',
        whatHappens: 'Hệ thống tự động kéo file hồ sơ mời thầu (kể cả trang scan), dùng OCR bóc tách danh mục hàng hóa, thông số kỹ thuật và hạn nộp.',
        safetyCheck: 'Giữ nguyên file gốc để nhân viên đối chiếu từng trang.',
        duration: '30 giây',
      },
      {
        id: 2,
        actor: 'ai',
        actorLabel: 'AI Agent Đấu thầu (GraphRAG + Rule Engine)',
        systemSource: 'eShop (1.240 SKU) + MISA AMIS',
        title: 'Đối chiếu tồn kho thật & giá vốn thật',
        whatHappens: 'AI so khớp từng dòng hàng với 1.240 SKU trên eShop để kiểm tra tồn kho realtime, lấy giá vốn từ MISA AMIS và phát hiện mã thiếu/sai thông số để gợi ý mã thay thế.',
        safetyCheck: 'AI không tự bịa số liệu — mọi con số đều gắn nguồn từ eShop và MISA.',
        duration: '15 giây',
      },
      {
        id: 3,
        actor: 'human',
        actorLabel: 'Chuyên viên Đấu thầu & Ban Giám đốc (HITL)',
        systemSource: 'RunIn One AI Hub (NocoBase)',
        title: 'Kiểm tra & Phê duyệt 1 click',
        whatHappens: 'Chuyên viên Đấu thầu xác nhận mã thay thế rồi bấm "Gửi duyệt". Ban Giám đốc nhận thông báo kèm biên lợi nhuận dự kiến và bấm "Phê duyệt".',
        safetyCheck: 'Con người luôn giữ quyền quyết định cuối cùng trước khi chào giá.',
        duration: '5 phút',
      },
      {
        id: 4,
        actor: 'system',
        actorLabel: 'Workflow tự động liên phòng ban',
        systemSource: 'Kinh doanh + Kế toán/Kho',
        title: 'Tự động giao việc & theo dõi tiến độ',
        whatHappens: 'Ngay khi Sếp duyệt, hệ thống tự tạo đầu việc gửi Phòng Kinh doanh (chuẩn bị chào giá) và Phòng Kế toán (giữ kho eShop & dự toán MISA), đồng thời báo tiến độ về Dashboard Sếp.',
        safetyCheck: 'Mọi đầu việc có người phụ trách, hạn chót và lịch sử lưu vết (audit log).',
        duration: 'Tức thì',
      },
    ],
  },
  {
    id: 'zalo-sales-flow',
    title: 'Kịch bản 2: Khách nhắn Zalo OA hỏi hàng → Báo giá & Đơn nháp',
    shortTitle: '2. Khách Zalo OA',
    beforeTime: 'Trước đây: 15 – 30 phút',
    afterTime: 'Với hệ thống: ~1 phút',
    triggerLabel: 'Khi khách B2B nhắn hỏi giá & tồn kho trên Zalo OA',
    targetRole: 'sales',
    steps: [
      {
        id: 1,
        actor: 'system',
        actorLabel: 'Zalo OA Official API',
        systemSource: 'Zalo OA Webhook',
        title: 'Tiếp nhận tin nhắn khách hàng',
        whatHappens: 'Tin nhắn từ khách hàng trên Zalo OA tự động đồng bộ vào màn hình CSKH của RunIn One AI Hub theo đúng nhân viên phụ trách.',
        safetyCheck: 'Dùng API chính thức của Zalo OA, không can thiệp Zalo cá nhân.',
        duration: 'Tức thì',
      },
      {
        id: 2,
        actor: 'ai',
        actorLabel: 'AI Copilot Kinh doanh',
        systemSource: 'eShop Realtime + Bảng giá MISA',
        title: 'Tự tra mã hàng, tồn kho & soạn câu trả lời',
        whatHappens: 'AI đọc yêu cầu khách, nhận diện đúng mã SKU trong 1.240 sản phẩm, kiểm tra tồn kho thực tế và soạn sẵn tin nhắn báo giá kèm tiến độ giao hàng.',
        safetyCheck: 'Hiển thị rõ mã SKU và số tồn kho gốc bên cạnh để Sales kiểm tra.',
        duration: '5 giây',
      },
      {
        id: 3,
        actor: 'human',
        actorLabel: 'Nhân viên Kinh doanh',
        systemSource: 'RunIn One AI Hub',
        title: 'Duyệt câu trả lời & bấm Tạo đơn nháp',
        whatHappens: 'Nhân viên xem nhanh, bấm "Gửi phản hồi" ra Zalo OA và bấm "Tạo đơn nháp" — dữ liệu đẩy thẳng sang eShop mà không cần gõ lại.',
        safetyCheck: 'Nhân viên kiểm soát nội dung gửi khách; giảm giá vượt ngưỡng sẽ tự chuyển Sếp duyệt.',
        duration: '30 giây',
      },
      {
        id: 4,
        actor: 'system',
        actorLabel: 'eShop → MISA AMIS',
        systemSource: 'Integration Hub',
        title: 'Đồng bộ đơn hàng & sẵn sàng đối soát',
        whatHappens: 'Đơn nháp được lưu trên eShop và tự động vào hàng chờ đối soát của Phòng Kế toán khi giao hàng hoàn tất.',
        safetyCheck: 'Không sửa đè dữ liệu kế toán lịch sử trên MISA.',
        duration: 'Tức thì',
      },
    ],
  },
  {
    id: 'misa-ops-flow',
    title: 'Kịch bản 3: Đối soát eShop ↔ MISA cuối ngày & Báo cáo sáng 08:00',
    shortTitle: '3. Đối soát MISA & Báo cáo Sếp',
    beforeTime: 'Trước đây: 2 – 3 giờ / ngày',
    afterTime: 'Với hệ thống: ~15 phút / ngày',
    triggerLabel: 'Chạy tự động theo lịch mỗi 2 giờ & 08:00 sáng',
    targetRole: 'accounting',
    steps: [
      {
        id: 1,
        actor: 'system',
        actorLabel: 'Integration Hub (Đồng bộ 1 chiều)',
        systemSource: 'eShop + MISA AMIS',
        title: 'Gom đơn hàng hoàn tất & sổ kế toán',
        whatHappens: 'Hệ thống tự động lấy danh sách đơn hàng đã giao trên eShop và đối chiếu theo mã chứng từ với MISA AMIS.',
        safetyCheck: 'Đồng bộ theo mốc thời gian (watermark), không trùng lặp bản ghi.',
        duration: 'Tự động chạy nền',
      },
      {
        id: 2,
        actor: 'ai',
        actorLabel: 'AI Kiểm định & Phát hiện bất thường',
        systemSource: 'Data Hub Rules',
        title: 'Tự động khoanh vùng đơn lệch số liệu',
        whatHappens: 'Đơn khớp 100% được đánh dấu sẵn sàng xuất hóa đơn. Đơn lệch (ví dụ lệch 450.000đ phí vận chuyển) được tách riêng và ghi rõ nguyên nhân.',
        safetyCheck: 'Bản ghi lỗi được cách ly (quarantine), không bao giờ tự ý phát hành hóa đơn sai.',
        duration: '10 giây',
      },
      {
        id: 3,
        actor: 'human',
        actorLabel: 'Kế toán tổng hợp',
        systemSource: 'RunIn One AI Hub → MISA',
        title: 'Xác nhận khớp lệnh & Xuất HĐĐT 1 click',
        whatHappens: 'Kế toán chỉ cần xử lý đúng 1–2 đơn có cảnh báo, sau đó bấm "Xuất HĐĐT MISA" tự động thay vì nhập tay lại từng dòng.',
        safetyCheck: 'Mọi lệnh phát hành đều ghi log người bấm và thời điểm thực hiện.',
        duration: '5 – 10 phút',
      },
      {
        id: 4,
        actor: 'ai',
        actorLabel: 'Automation 08:00 sáng hàng ngày',
        systemSource: 'MISA + eShop + Đấu thầu + HRM',
        title: 'Tự gửi bản tin điều hành cho Ban Giám đốc',
        whatHappens: 'Đúng 08:00 sáng, AI tổng hợp doanh thu hôm qua, tồn kho cảnh báo, gói thầu sắp đến hạn và quân số OneOffice HRM gửi lên Dashboard & Zalo Ban Giám đốc.',
        safetyCheck: 'Chạy trên model On-Prem nội bộ cho dữ liệu tài chính nhạy cảm.',
        duration: '08:00 hàng ngày',
      },
    ],
  },
];

const PROBLEM_SOLUTIONS: {
  pain: string;
  impactNow: string;
  solution: string;
  proofTab: TabId;
  proofRole?: RoleId;
  proofLabel: string;
}[] = [
  {
    pain: 'Dữ liệu nằm rời rạc ở 6 phần mềm',
    impactNow: 'Muốn xem bức tranh chung phải nhờ từng phòng ban xuất Excel gửi lại.',
    solution: 'Kết nối 6 hệ thống về 1 Data Hub trên NocoBase — giữ nguyên phần mềm cũ, không đảo lộn thói quen nhân viên.',
    proofTab: 'integration',
    proofLabel: 'Xem 6 kết nối',
  },
  {
    pain: 'Làm hồ sơ đấu thầu lâu & dễ lệch tồn kho',
    impactNow: 'Đọc tay 30–50 trang PDF, dò hơn 1.000 SKU, dễ báo giá nhầm mã đã hết hàng.',
    solution: 'AI Agent đọc PDF/Scan, tự đối chiếu 1.240 SKU với tồn kho eShop + giá vốn MISA và đề xuất mã thay thế.',
    proofTab: 'bidding',
    proofRole: 'bidding',
    proofLabel: 'Thử AI Đấu thầu',
  },
  {
    pain: 'Nhập liệu 2 lần giữa eShop và MISA AMIS',
    impactNow: 'Kế toán tốn 2–3 giờ/ngày đối soát đơn hàng, dễ sót phí ship hoặc sai mã hàng.',
    solution: 'Tự động đối soát đơn hàng eShop ↔ MISA, khoanh vùng đúng đơn lệch và xuất hóa đơn điện tử 1 click.',
    proofTab: 'accounting',
    proofRole: 'accounting',
    proofLabel: 'Xem đối soát MISA',
  },
  {
    pain: 'Khách nhắn Zalo hỏi hàng phải chờ lâu',
    impactNow: 'Sales phải nhắn hỏi kho check tồn, hỏi kế toán check giá rồi mới trả lời khách.',
    solution: 'AI Copilot ngay cạnh hộp thư Zalo OA: tự tra tồn kho realtime, soạn báo giá và đẩy đơn nháp sang eShop.',
    proofTab: 'sales',
    proofRole: 'sales',
    proofLabel: 'Thử Zalo Copilot',
  },
  {
    pain: 'Phê duyệt & giao việc bị trôi trên nhóm chat',
    impactNow: 'Ban Giám đốc khó theo dõi quyết định đã được thực hiện đến đâu.',
    solution: 'Phiếu duyệt kèm đủ số liệu gốc → Sếp duyệt 1 click → Tự động sinh đầu việc cho phòng ban & báo tiến độ về Dashboard.',
    proofTab: 'executive',
    proofRole: 'ceo',
    proofLabel: 'Xem góc nhìn CEO',
  },
  {
    pain: 'Lo ngại AI bịa số liệu & lộ dữ liệu mật',
    impactNow: 'Dùng ChatGPT rời rạc dễ lộ bảng giá vốn, hợp đồng và khó kiểm soát chi phí.',
    solution: 'Mọi câu trả lời AI đều có trích dẫn nguồn, hỗ trợ chạy model On-Prem nội bộ và có Quota Monitor khống chế ngân sách.',
    proofTab: 'integration',
    proofLabel: 'Xem bảo mật & Quota',
  },
];

const ROADMAP_WEEKS = [
  {
    week: 'Tuần 1',
    title: 'Nền tảng & Khảo sát API',
    milestone: 'Prototype',
    deliverable: 'Dựng khung NocoBase riêng cho RunIn One, phân quyền phòng ban, kiểm thử kết nối API thực tế 6 hệ thống và AI Chat mẫu.',
    clientSees: 'Đăng nhập được vào hệ thống với giao diện riêng của RunIn One.',
  },
  {
    week: 'Tuần 2',
    title: 'Kết nối dữ liệu Kinh doanh',
    milestone: 'Nghiệm thu Tích hợp',
    deliverable: 'Đồng bộ dữ liệu thực từ MISA AMIS, eShop (1.240 SKU), phần mềm Đấu thầu và Kho tài liệu về Data Hub.',
    clientSees: 'Thấy dữ liệu sản phẩm, tồn kho, hồ sơ thực tế chảy vào hệ thống.',
  },
  {
    week: 'Tuần 3',
    title: 'Hợp nhất & Dashboard CEO',
    milestone: 'MVP Dùng thử',
    deliverable: 'Hoàn thiện đồng bộ OneOffice HRM, chuẩn hóa mapping mã sản phẩm, ra mắt Dashboard Ban Giám đốc và AI hỏi đáp dữ liệu thật.',
    clientSees: 'Ban Giám đốc và nhân sự bắt đầu dùng thử bản MVP trên dữ liệu thật.',
  },
  {
    week: 'Tuần 4',
    title: '3 AI Agent & Zalo OA',
    milestone: 'AI Platform',
    deliverable: 'Hoàn thiện 3 AI Agent (Đấu thầu, Kinh doanh, Báo cáo), tích hợp Zalo OA và màn hình phê duyệt / giao việc.',
    clientSees: 'AI phân tích được hồ sơ thầu liên hệ thống và hỗ trợ tư vấn Zalo OA.',
  },
  {
    week: 'Tuần 5',
    title: 'Workflow & Kiểm soát chất lượng',
    milestone: 'Release Candidate',
    deliverable: 'Chạy 3 quy trình tự động liên phòng ban, cảnh báo tự động, audit log, kiểm tra độ chính xác AI và bảo mật API.',
    clientSees: 'Vận hành thử trọn vẹn quy trình liên phòng ban như thực tế.',
  },
  {
    week: 'Tuần 6',
    title: 'Nghiệm thu & Go-Live V1',
    milestone: 'Production V1',
    deliverable: 'Triển khai Production, backup, monitoring, đào tạo sử dụng cho từng phòng ban và bàn giao tài liệu vận hành.',
    clientSees: 'Đưa hệ thống vào vận hành chính thức, kèm chế độ bảo hành.',
  },
];

export const HowItWorksPage: React.FC = () => {
  const { setActiveRole, setActiveTab } = useDemo();
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(SCENARIOS[0].id);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedWeekIdx, setSelectedWeekIdx] = useState<number>(2); // Default highlight Week 3 MVP

  const scenario = SCENARIOS.find((s) => s.id === selectedScenarioId) || SCENARIOS[0];
  const currentStep = scenario.steps[activeStepIdx] || scenario.steps[0];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => {
        if (prev >= scenario.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [isPlaying, scenario.steps.length]);

  const handleSelectScenario = (id: string) => {
    setSelectedScenarioId(id);
    setActiveStepIdx(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && activeStepIdx >= scenario.steps.length - 1) {
      setActiveStepIdx(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleJumpToProof = (tab: TabId, role?: RoleId) => {
    if (role) {
      setActiveRole(role);
    } else {
      setActiveTab(tab);
    }
  };

  const getActorBadgeStyle = (actor: FlowStep['actor']) => {
    if (actor === 'ai') return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    if (actor === 'human') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    return 'bg-blue-100 text-blue-700 border-blue-200';
  };

  const getActorIcon = (actor: FlowStep['actor']) => {
    if (actor === 'ai') return <Bot className="h-4 w-4" />;
    if (actor === 'human') return <UserCheck className="h-4 w-4" />;
    return <Database className="h-4 w-4" />;
  };

  return (
    <div className="space-y-7 pb-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <Sparkles className="h-3 w-3" /> Dành cho Người ra quyết định (RunIn One)
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">
            Hệ thống sẽ chạy thế nào & Chúng tôi giải quyết bài toán ra sao?
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Bấm <strong>Chạy tự động</strong> bên dưới để xem từng bước vận hành thực tế: phần mềm cũ làm gì, AI tự xử
            lý phần nào, con người kiểm soát ở đâu và lộ trình 6 tuần bàn giao từng mốc ra sao.
          </p>
        </div>
      </div>

      {/* SECTION 1: Interactive Live Execution Flow Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.05)] overflow-hidden">
        {/* Scenario Tabs & Play Controls */}
        <div className="p-4 lg:p-5 bg-slate-50/80 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {SCENARIOS.map((sc) => {
              const active = sc.id === scenario.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => handleSelectScenario(sc.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {sc.shortTitle}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Tạm dừng' : 'Chạy tự động'}
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setActiveStepIdx(0);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              title="Chạy lại từ bước 1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scenario Summary Strip */}
        <div className="px-5 py-3.5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900">{scenario.title}</div>
            <div className="text-xs text-slate-500 mt-0.5">Điểm kích hoạt: {scenario.triggerLabel}</div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 line-through">{scenario.beforeTime}</span>
            <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
              {scenario.afterTime}
            </span>
          </div>
        </div>

        {/* 4-Step Visual Pipeline */}
        <div className="p-5 space-y-5">
          {/* Interactive 3-Swimlane Diagram synchronized with active step */}
          <SwimlaneFlowDiagram
            steps={scenario.steps}
            activeStepIdx={activeStepIdx}
            onSelectStep={(idx) => {
              setIsPlaying(false);
              setActiveStepIdx(idx);
            }}
          />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {scenario.steps.map((step, idx) => {
              const isCurrent = idx === activeStepIdx;
              const isDone = idx < activeStepIdx;
              return (
                <button
                  key={step.id}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStepIdx(idx);
                  }}
                  className={`relative text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-500/15 shadow-xs'
                      : isDone
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getActorBadgeStyle(
                        step.actor,
                      )}`}
                    >
                      {getActorIcon(step.actor)}
                      Bước {step.id}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">{step.duration}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 leading-snug">{step.title}</div>
                  <div className="text-[11px] text-slate-500 mt-1 truncate">{step.systemSource}</div>
                </button>
              );
            })}
          </div>

          {/* Active Step Deep Explanation Card */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${getActorBadgeStyle(
                    currentStep.actor,
                  )}`}
                >
                  {getActorIcon(currentStep.actor)}
                  {currentStep.actorLabel}
                </span>
                <span className="text-xs text-slate-500">Nguồn kết nối: <strong>{currentStep.systemSource}</strong></span>
              </div>

              <div className="text-base font-bold text-slate-900">
                Bước {currentStep.id}: {currentStep.title}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{currentStep.whatHappens}</p>

              <div className="inline-flex items-start gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Cơ chế an toàn:</strong> {currentStep.safetyCheck}
                </span>
              </div>
            </div>

            <div className="flex flex-row lg:flex-col gap-2 shrink-0">
              {activeStepIdx < scenario.steps.length - 1 ? (
                <button
                  onClick={() => setActiveStepIdx((p) => p + 1)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Bước tiếp theo <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    if (scenario.targetRole) setActiveRole(scenario.targetRole);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Bấm thử trực tiếp trên màn hình thật <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {scenario.targetRole && activeStepIdx < scenario.steps.length - 1 && (
                <button
                  onClick={() => setActiveRole(scenario.targetRole!)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Mở màn hình thực tế
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: Responsibility Matrix — Eliminates Fear of Replacement & AI Errors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">1. 6 Phần mềm cũ làm gì?</div>
              <div className="text-[11px] text-slate-500">Giữ nguyên — Không phải bỏ đi</div>
            </div>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>MISA AMIS, eShop, OneOffice HRM, Zalo OA vẫn vận hành ổn định như hiện tại.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>Chỉ đồng bộ dữ liệu 1 chiều về Data Hub (an toàn, không làm hỏng dữ liệu gốc).</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">2. AI Agent & Data Hub làm gì?</div>
              <div className="text-[11px] text-slate-500">Gánh 80% việc đọc, gom & đối chiếu</div>
            </div>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
              <span>Đọc tài liệu PDF/Scan, đối chiếu 1.240 SKU, phát hiện đơn lệch tiền & tồn kho thấp.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
              <span>Soạn sẵn phương án chào thầu, báo giá Zalo, báo cáo 08:00 sáng kèm trích dẫn nguồn.</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">3. Nhân sự & Sếp làm gì?</div>
              <div className="text-[11px] text-slate-500">Kiểm soát 100% quyết định quan trọng</div>
            </div>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>Nhân viên không còn nhập tay lặp lại — tập trung kiểm tra đề xuất AI và chăm sóc khách.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>Ban Giám đốc xem 1 Dashboard duy nhất, bấm duyệt 1 click và giám sát tiến độ giao việc.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* SECTION 3: Problem -> Solution Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-2xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            6 Vấn đề thực tế của RunIn One → Chúng tôi giải quyết cụ thể ra sao?
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mỗi nỗi đau vận hành đều gắn với một tính năng sẵn có trên hệ thống — bấm nút bên phải để kiểm chứng trực tiếp.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PROBLEM_SOLUTIONS.map((item) => (
            <div
              key={item.pain}
              className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/40 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start gap-2 text-xs font-bold text-slate-900">
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{item.pain}</span>
                </div>
                <p className="text-[11px] text-slate-500 pl-6">{item.impactNow}</p>
                <div className="flex items-start gap-2 text-xs text-slate-800 pt-1.5 border-t border-slate-200/70">
                  <Wrench className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Giải pháp:</strong> {item.solution}
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => handleJumpToProof(item.proofTab, item.proofRole)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  {item.proofLabel} <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 4: Mac Mini M4 Infrastructure & Operating Cost Sizing */}
      <InfrastructureSizingCard />

      {/* SECTION 5: Interactive 6-Week Delivery Roadmap */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              Lộ trình triển khai 6 tuần — Mỗi tuần RunIn One nhận được gì?
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Không chờ đến cuối dự án mới thấy sản phẩm: có bản MVP dùng thử trên dữ liệu thật ngay cuối Tuần 3.
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 self-start">
            3 Dev toàn thời gian • Nền tảng NocoBase OSS
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {ROADMAP_WEEKS.map((w, idx) => {
            const selected = idx === selectedWeekIdx;
            const isMvp = idx === 2;
            return (
              <button
                key={w.week}
                onClick={() => setSelectedWeekIdx(idx)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-blue-300 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[11px] font-bold ${selected ? 'text-blue-300' : 'text-blue-700'}`}>
                    {w.week}
                  </span>
                  {isMvp && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        selected ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      MVP
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold mt-1 leading-snug">{w.milestone}</div>
                <div className={`text-[10px] mt-0.5 truncate ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {w.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Week Detail */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#1B365D]">
              {ROADMAP_WEEKS[selectedWeekIdx].week} — {ROADMAP_WEEKS[selectedWeekIdx].title} (Mốc:{' '}
              {ROADMAP_WEEKS[selectedWeekIdx].milestone})
            </div>
            <p className="text-xs text-slate-700">{ROADMAP_WEEKS[selectedWeekIdx].deliverable}</p>
          </div>
          <div className="md:max-w-xs shrink-0 p-3 rounded-lg bg-white border border-emerald-200 text-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              RunIn One kiểm chứng được ngay
            </div>
            <div className="text-slate-800 font-medium mt-0.5">{ROADMAP_WEEKS[selectedWeekIdx].clientSees}</div>
          </div>
        </div>
      </div>

      {/* Bottom Confidence Strip */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1B365D] text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-blue-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold">Muốn kiểm chứng bài toán hoàn vốn cho RunIn One?</div>
            <div className="text-xs text-blue-100/85 mt-0.5">
              Nhập số gói thầu, số đơn hàng và quân số thực tế để xem ngay số giờ công và chi phí tiết kiệm hàng năm.
            </div>
          </div>
        </div>
        <button
          onClick={() => setActiveTab('roi')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0F172A] hover:bg-blue-50 text-xs font-bold shrink-0 cursor-pointer self-start md:self-center"
        >
          Mở công cụ tính ROI <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
