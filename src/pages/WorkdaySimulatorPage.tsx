import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  Clock,
  FileSearch,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDemo } from '../context/DemoContext';
import { WorkdayLiveStage } from '../components/visuals/WorkdayLiveStage';
import type { RoleId } from '../types';

interface HourlyPoint {
  hour: string;
  progressMark: number; // 0..100
  manualOutput: number;
  aiOutput: number;
  manualStress: number;
  aiValueTime: number;
}

interface EventBeat {
  time: string;
  threshold: number; // progress % when unlocked
  beforeShort: string;
  beforeTag: string;
  afterShort: string;
  afterTag: string;
}

interface RoleSimConfig {
  roleId: RoleId;
  roleTitle: string;
  person: string;
  icon: React.ReactNode;
  hoursSavedPerDay: string;
  beforeFinish: string;
  afterFinish: string;
  afterOutcome: string;
  hourlySeries: HourlyPoint[];
  beats: EventBeat[];
}

const ROLE_SIMS: RoleSimConfig[] = [
  {
    roleId: 'bidding',
    roleTitle: 'Phòng Đấu thầu',
    person: 'Chị Lan — Chuyên viên Đấu thầu',
    icon: <FileSearch className="h-4 w-4" />,
    hoursSavedPerDay: '~4,5 giờ / ngày',
    beforeFinish: '19:00 (Thường tăng ca)',
    afterFinish: '17:00 (Xong 2 gói/ngày)',
    afterOutcome: 'Xử lý gấp 4x số lượng hồ sơ thầu, 0 sai sót tồn kho & giá vốn.',
    hourlySeries: [
      { hour: '08:00', progressMark: 0, manualOutput: 0, aiOutput: 1, manualStress: 35, aiValueTime: 85 },
      { hour: '09:30', progressMark: 20, manualOutput: 1, aiOutput: 4, manualStress: 68, aiValueTime: 90 },
      { hour: '11:00', progressMark: 40, manualOutput: 1, aiOutput: 7, manualStress: 86, aiValueTime: 92 },
      { hour: '13:30', progressMark: 60, manualOutput: 2, aiOutput: 10, manualStress: 78, aiValueTime: 94 },
      { hour: '15:30', progressMark: 80, manualOutput: 3, aiOutput: 14, manualStress: 88, aiValueTime: 96 },
      { hour: '17:30', progressMark: 100, manualOutput: 4, aiOutput: 16, manualStress: 92, aiValueTime: 98 },
    ],
    beats: [
      {
        time: '08:30',
        threshold: 0,
        beforeShort: 'Đọc tay 38 trang PDF, gõ lại từng mã ra Excel.',
        beforeTag: 'Gõ tay thủ công',
        afterShort: 'AI OCR đọc xong 38 trang & tách bảng trong 30 giây.',
        afterTag: 'AI đọc tự động',
      },
      {
        time: '10:30',
        threshold: 28,
        beforeShort: 'Nhắn Zalo hỏi kho & gọi Kế toán xin giá nhập MISA.',
        beforeTag: 'Chờ chéo phòng ban',
        afterShort: 'Tự đối chiếu 1.240 SKU eShop + MISA, gợi ý mã thay thế.',
        afterTag: 'Đối chiếu < 5ms',
      },
      {
        time: '14:00',
        threshold: 55,
        beforeShort: 'Gửi Excel qua nhóm chat, Sếp hỏi lại biên lợi nhuận.',
        beforeTag: 'Duyệt rời rạc',
        afterShort: 'Gửi phiếu HITL đủ nguồn đối chiếu → Sếp duyệt 1 click.',
        afterTag: 'Duyệt 1 click',
      },
      {
        time: '16:30',
        threshold: 80,
        beforeShort: 'Nhắn tay nhắc Sales & Kho, dễ sót giữ hàng.',
        beforeTag: 'Dễ trôi việc',
        afterShort: 'Tự sinh task cho Sales & Kế toán, báo tiến độ về Sếp.',
        afterTag: 'Khép kín tự động',
      },
    ],
  },
  {
    roleId: 'ceo',
    roleTitle: 'Ban Giám đốc (CEO)',
    person: 'Anh Minh — Giám đốc',
    icon: <BarChart3 className="h-4 w-4" />,
    hoursSavedPerDay: '~2,5 giờ / ngày',
    beforeFinish: 'Chờ báo cáo tới cuối tuần',
    afterFinish: 'Nắm toàn cảnh từ 08:00 sáng',
    afterOutcome: 'Ra quyết định theo dữ liệu thực, duyệt nhanh 1 click, kiểm soát mọi đầu việc.',
    hourlySeries: [
      { hour: '08:00', progressMark: 0, manualOutput: 0, aiOutput: 3, manualStress: 45, aiValueTime: 88 },
      { hour: '09:30', progressMark: 20, manualOutput: 1, aiOutput: 6, manualStress: 72, aiValueTime: 92 },
      { hour: '11:00', progressMark: 40, manualOutput: 2, aiOutput: 9, manualStress: 80, aiValueTime: 94 },
      { hour: '13:30', progressMark: 60, manualOutput: 2, aiOutput: 12, manualStress: 85, aiValueTime: 95 },
      { hour: '15:30', progressMark: 80, manualOutput: 3, aiOutput: 14, manualStress: 78, aiValueTime: 97 },
      { hour: '17:30', progressMark: 100, manualOutput: 4, aiOutput: 16, manualStress: 82, aiValueTime: 98 },
    ],
    beats: [
      {
        time: '08:00',
        threshold: 0,
        beforeShort: 'Hỏi Zalo 4 phòng ban gom số doanh thu, tồn kho hôm qua.',
        beforeTag: 'Chờ báo cáo tay',
        afterShort: 'Nhận bản tin điều hành tự động lúc 08:00 từ 6 hệ thống.',
        afterTag: 'Tự động 08:00',
      },
      {
        time: '10:30',
        threshold: 28,
        beforeShort: 'Duyệt giảm giá 6% nhưng thiếu giá vốn MISA để đối chiếu.',
        beforeTag: 'Thiếu căn cứ',
        afterShort: 'Phiếu duyệt hiện đủ biên lãi 21,4% → Bấm duyệt trong 30 giây.',
        afterTag: 'Duyệt có nguồn',
      },
      {
        time: '14:30',
        threshold: 55,
        beforeShort: 'Họp gấp 3 trưởng phòng gom số liệu tồn kho & công nợ.',
        beforeTag: 'Tốn công toàn đội',
        afterShort: 'Hỏi Trợ lý AI Điều hành → Nhận bảng số liệu sau 5 giây.',
        afterTag: 'AI trả lời 5 giây',
      },
      {
        time: '17:00',
        threshold: 80,
        beforeShort: 'Lục lại nhóm chat kiểm tra tiến độ việc đã giao.',
        beforeTag: 'Khó giám sát',
        afterShort: 'Xem bảng tiến độ tự động cập nhật từ Sales & Kế toán.',
        afterTag: 'Minh bạch 100%',
      },
    ],
  },
  {
    roleId: 'sales',
    roleTitle: 'Kinh doanh / Zalo',
    person: 'Bạn Nam — Sales B2B',
    icon: <MessageSquare className="h-4 w-4" />,
    hoursSavedPerDay: '~3,0 giờ / ngày',
    beforeFinish: '18:30 (Tồn đơn nháp)',
    afterFinish: '17:15 (Chăm gấp 3x khách)',
    afterOutcome: 'Phản hồi khách Zalo trong 1 phút, không gõ lại đơn 2 lần.',
    hourlySeries: [
      { hour: '08:00', progressMark: 0, manualOutput: 1, aiOutput: 2, manualStress: 40, aiValueTime: 86 },
      { hour: '09:30', progressMark: 20, manualOutput: 2, aiOutput: 6, manualStress: 75, aiValueTime: 91 },
      { hour: '11:00', progressMark: 40, manualOutput: 3, aiOutput: 9, manualStress: 78, aiValueTime: 93 },
      { hour: '13:30', progressMark: 60, manualOutput: 3, aiOutput: 12, manualStress: 72, aiValueTime: 95 },
      { hour: '15:30', progressMark: 80, manualOutput: 4, aiOutput: 15, manualStress: 80, aiValueTime: 96 },
      { hour: '17:30', progressMark: 100, manualOutput: 5, aiOutput: 18, manualStress: 84, aiValueTime: 98 },
    ],
    beats: [
      {
        time: '09:00',
        threshold: 0,
        beforeShort: 'Khách hỏi Zalo, phải thoát sang eShop dò 1.240 SKU & gọi kho.',
        beforeTag: 'Khách chờ 20p',
        afterShort: 'AI Copilot báo sẵn 32 bộ & soạn sẵn câu trả lời Zalo.',
        afterTag: 'Phản hồi 60 giây',
      },
      {
        time: '11:00',
        threshold: 28,
        beforeShort: 'Gõ báo giá Word rồi nhập lại đơn lên eShop.',
        beforeTag: 'Nhập tay 2 lần',
        afterShort: 'Bấm 1 nút “Tạo đơn nháp eShop” ngay trong khung chat.',
        afterTag: '1 click lên đơn',
      },
      {
        time: '14:30',
        threshold: 55,
        beforeShort: 'Đọc tin nhắn nhóm dài, thiếu mã hàng thay thế của gói thầu.',
        beforeTag: 'Thiếu ngữ cảnh',
        afterShort: 'Nhận ngay thẻ việc từ CEO kèm đầy đủ danh mục đã duyệt.',
        afterTag: 'Liên thông tức thì',
      },
      {
        time: '17:00',
        threshold: 80,
        beforeShort: 'Ngồi 40 phút gom báo cáo doanh số cuối ngày vào Sheet.',
        beforeTag: 'Báo cáo tay',
        afterShort: 'Doanh số & tiến độ đã tự đồng bộ lên Dashboard.',
        afterTag: 'Tự động báo cáo',
      },
    ],
  },
  {
    roleId: 'accounting',
    roleTitle: 'Kế toán / MISA',
    person: 'Chị Hương — Kế toán tổng hợp',
    icon: <Calculator className="h-4 w-4" />,
    hoursSavedPerDay: '~2,5 giờ / ngày',
    beforeFinish: '18:45 (Dò sổ cuối ngày)',
    afterFinish: '16:45 (Khớp sổ 100%)',
    afterOutcome: 'Loại bỏ nhập tay 2 lần eShop ↔ MISA, xuất HĐĐT 1 click, 0 sai sót.',
    hourlySeries: [
      { hour: '08:00', progressMark: 0, manualOutput: 0, aiOutput: 2, manualStress: 50, aiValueTime: 88 },
      { hour: '09:30', progressMark: 20, manualOutput: 1, aiOutput: 6, manualStress: 88, aiValueTime: 92 },
      { hour: '11:00', progressMark: 40, manualOutput: 2, aiOutput: 10, manualStress: 82, aiValueTime: 95 },
      { hour: '13:30', progressMark: 60, manualOutput: 3, aiOutput: 13, manualStress: 76, aiValueTime: 96 },
      { hour: '15:30', progressMark: 80, manualOutput: 3, aiOutput: 15, manualStress: 80, aiValueTime: 97 },
      { hour: '17:30', progressMark: 100, manualOutput: 4, aiOutput: 17, manualStress: 85, aiValueTime: 98 },
    ],
    beats: [
      {
        time: '09:00',
        threshold: 0,
        beforeShort: 'Xuất Excel từ eShop, VLOOKUP từng dòng với sổ MISA AMIS.',
        beforeTag: 'Dò tay 2 tiếng',
        afterShort: 'Hệ thống tự đối soát, chỉ khoanh đỏ đúng 1 đơn lệch 450k.',
        afterTag: 'Tự khoanh vùng lỗi',
      },
      {
        time: '11:00',
        threshold: 28,
        beforeShort: 'Gõ lại từng dòng hàng & MST vào MISA để xuất HĐĐT.',
        beforeTag: 'Rủi ro sai HĐĐT',
        afterShort: 'Bấm 1 click “Xuất HĐĐT MISA” từ đơn đã khớp 100%.',
        afterTag: 'Xuất HĐĐT 1 click',
      },
      {
        time: '14:30',
        threshold: 55,
        beforeShort: 'Đợi Đấu thầu nhắn Zalo mới biết giữ hàng & dự toán.',
        beforeTag: 'Bị động thông tin',
        afterShort: 'Nhận task giữ kho & dự toán ngay khi CEO bấm duyệt thầu.',
        afterTag: 'Chủ động dòng tiền',
      },
      {
        time: '16:30',
        threshold: 80,
        beforeShort: 'Xin file chấm công OneOffice HRM rồi gõ tay vào bảng lương.',
        beforeTag: 'Cắt dán Excel',
        afterShort: 'Dữ liệu HRM đồng bộ sẵn về Data Hub, xong việc lúc 16:45.',
        afterTag: 'Sạch sổ đúng giờ',
      },
    ],
  },
];

function progressToTimeLabel(progress: number): string {
  // 0% = 08:00 (480 mins), 100% = 17:30 (1050 mins) -> span = 570 mins
  const totalMins = Math.round(480 + (progress / 100) * 570);
  const hh = Math.floor(totalMins / 60)
    .toString()
    .padStart(2, '0');
  const mm = (totalMins % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export const WorkdaySimulatorPage: React.FC = () => {
  const { setActiveRole } = useDemo();
  const [selectedRole, setSelectedRole] = useState<RoleId>('bidding');
  const [progress, setProgress] = useState<number>(35); // start partway so charts look immediately alive
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<1 | 2>(1);

  const sim = ROLE_SIMS.find((s) => s.roleId === selectedRole) || ROLE_SIMS[0];

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = speed === 2 ? 90 : 170;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setIsPlaying(false);
          return 100;
        }
        return Math.min(100, prev + 1.5);
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, speed]);

  const activeSlotIdx = useMemo(() => {
    let idx = 0;
    sim.beats.forEach((b, i) => {
      if (progress >= b.threshold) idx = i;
    });
    return idx;
  }, [progress, sim.beats]);

  const currentBeat = sim.beats[activeSlotIdx] || sim.beats[0];
  const currentTimeLabel = progressToTimeLabel(progress);
  const currentHourMarker = useMemo(() => {
    let marker = sim.hourlySeries[0].hour;
    for (const pt of sim.hourlySeries) {
      if (progress >= pt.progressMark) marker = pt.hour;
    }
    return marker;
  }, [sim.hourlySeries, progress]);
  const liveSavedHours = ((progress / 100) * 3.8).toFixed(1);

  // Live progressively revealed chart data up to current progress
  const liveSeries = useMemo(() => {
    return sim.hourlySeries.map((pt) => {
      const reached = progress >= pt.progressMark;
      return {
        ...pt,
        manualOutputLive: reached ? pt.manualOutput : null,
        aiOutputLive: reached ? pt.aiOutput : null,
      };
    });
  }, [sim.hourlySeries, progress]);

  const handleSelectRole = (id: RoleId) => {
    setSelectedRole(id);
    setProgress(10);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && progress >= 100) {
      setProgress(0);
    }
    setIsPlaying((p) => !p);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <Clock className="h-3 w-3" /> Nhật ký vận hành theo thời gian thực (08:00 – 17:30)
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">
            Một ngày vận hành: Trước &amp; Sau RunIn.One
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Quan sát trực quan luồng công việc, mức độ quá tải và sản lượng hoàn thành chạy song song theo thời gian thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Tạm dừng' : progress >= 100 ? 'Chạy lại từ 08:00' : 'Tiếp tục chạy'}
          </button>

          <button
            onClick={() => setSpeed(speed === 1 ? 2 : 1)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            title="Đổi tốc độ phát"
          >
            Tốc độ {speed}x
          </button>

          <button
            onClick={() => {
              setProgress(0);
              setIsPlaying(true);
            }}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Chạy lại từ 08:00"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Role Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {ROLE_SIMS.map((r) => {
          const active = r.roleId === selectedRole;
          return (
            <button
              key={r.roleId}
              onClick={() => handleSelectRole(r.roleId)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#0B132B] text-white border-[#0B132B] shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={active ? 'text-sky-300' : 'text-blue-600'}>{r.icon}</span>
                <span className="text-xs font-bold">{r.roleTitle}</span>
              </div>
              <div className={`text-[11px] mt-1 truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {r.person}
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Continuous Clock Scrubber */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800">
            Thanh thời gian trong ngày (kéo để tua nhanh đến bất kỳ giờ nào)
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
              Đã tiết kiệm: +{liveSavedHours} giờ
            </span>
            <span className="font-mono text-sm font-bold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-3 py-0.5 rounded-lg">
              {currentTimeLabel}
            </span>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(progress)}
          onChange={(e) => {
            setIsPlaying(false);
            setProgress(Number(e.target.value));
          }}
          className="w-full accent-[#1D4ED8] cursor-pointer"
        />

        <div className="flex justify-between text-[11px] font-mono text-slate-400">
          {sim.beats.map((b, i) => (
            <button
              key={b.time}
              onClick={() => {
                setIsPlaying(false);
                setProgress(b.threshold + 2);
              }}
              className={`cursor-pointer hover:text-blue-700 ${
                i === activeSlotIdx ? 'font-bold text-[#1D4ED8]' : ''
              }`}
            >
              {b.time}
            </button>
          ))}
          <span>17:30</span>
        </div>
      </div>

      {/* 1. LIVE DUAL ANIMATED SVG STAGE */}
      <WorkdayLiveStage
        roleId={selectedRole}
        progress={progress}
        activeSlotIdx={activeSlotIdx}
        currentTimeLabel={currentTimeLabel}
        beforeStatusTag={currentBeat.beforeTag}
        afterStatusTag={currentBeat.afterTag}
        isPlaying={isPlaying}
      />

      {/* 2. COMPACT LIVE EVENT TICKER (1 line each, synchronized with clock) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/80 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-mono font-bold text-rose-700 mr-1.5">[{currentBeat.time}]</span>
            <span className="text-slate-800 font-medium">{currentBeat.beforeShort}</span>
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-mono font-bold text-emerald-700 mr-1.5">[{currentBeat.time}]</span>
            <span className="text-slate-800 font-medium">{currentBeat.afterShort}</span>
          </div>
        </div>
      </div>

      {/* 3. TWO LIVE SYNCHRONIZED CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 1: Live Growing Cumulative Output */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Biểu đồ chạy trực tiếp: Số đầu việc hoàn thành tích lũy trong ngày
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Đường biểu đồ tự vẽ dần theo đồng hồ 08:00 → 17:30 — cho thấy chênh lệch hiệu suất rõ rệt
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveSeries} margin={{ top: 10, right: 16, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="aiOutGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 18]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={currentHourMarker} stroke="#0B132B" strokeDasharray="3 3" />
                <Area
                  type="monotone"
                  dataKey="aiOutputLive"
                  name="Có RunIn One AI Hub (đầu việc)"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="url(#aiOutGrad)"
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="manualOutputLive"
                  name="Làm thủ công (đầu việc)"
                  stroke="#E11D48"
                  strokeWidth={2}
                  fill="#FFE4E6"
                  fillOpacity={0.4}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Hourly Stress vs Value-Creating Time */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Áp lực quá tải (Thủ công) vs Thời gian tạo giá trị (AI Hub)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">So sánh theo từng khung giờ trong ngày (%)</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sim.hourlySeries} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                <Tooltip
                  formatter={(v: number, name: string) => [`${v}%`, name]}
                  contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: '#e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="manualStress" name="Quá tải (Thủ công)" fill="#FB7185" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar dataKey="aiValueTime" name="Hiệu suất (RunIn One)" fill="#10B981" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* End-of-Day Summary Bar */}
      <div className="rounded-2xl bg-[#0B132B] text-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div className="p-3 rounded-xl bg-white/8 border border-white/10">
            <div className="text-[11px] text-slate-300">Tiết kiệm mỗi ngày</div>
            <div className="text-lg font-bold text-sky-300 mt-0.5">{sim.hoursSavedPerDay}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/8 border border-white/10">
            <div className="text-[11px] text-slate-300">Giờ hoàn tất</div>
            <div className="text-xs text-rose-300 line-through mt-0.5">{sim.beforeFinish}</div>
            <div className="text-xs font-bold text-emerald-300">{sim.afterFinish}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/8 border border-white/10">
            <div className="text-[11px] text-slate-300">Kết quả cuối ngày</div>
            <div className="text-xs font-medium text-white mt-0.5">{sim.afterOutcome}</div>
          </div>
        </div>

        <button
          onClick={() => setActiveRole(sim.roleId)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0B132B] hover:bg-blue-50 text-xs font-bold shrink-0 cursor-pointer"
        >
          Mở màn hình {sim.roleTitle}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
