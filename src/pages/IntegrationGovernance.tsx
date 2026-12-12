import React from 'react';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  DollarSign,
  Lock,
  RefreshCw,
  Shield,
  Zap,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DEPARTMENT_QUOTAS } from '../data/mockData';
import { SystemBrandIcon } from '../components/brand/BrandIcons';
import { MedallionDataFlowSvg } from '../components/visuals/ArchitectureBlueprint';

export const IntegrationGovernance: React.FC = () => {
  const {
    syncSystems,
    triggerSyncSystem,
    modelMode,
    setModelMode,
    automations,
    toggleAutomation,
  } = useDemo();

  const totalUsed = DEPARTMENT_QUOTAS.reduce((s, q) => s + q.usedUsd, 0);
  const totalLimit = DEPARTMENT_QUOTAS.reduce((s, q) => s + q.limitUsd, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Integration Hub & Quản trị Bảo mật AI</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kết nối toàn bộ 6 phần mềm hiện hữu <strong>không phải thay thế hệ thống cũ</strong>, đi kèm kiểm soát bảo mật
            dữ liệu (Cloud vs On-Prem) và hạn mức chi phí AI theo phòng ban.
          </p>
        </div>

        <button
          onClick={() => triggerSyncSystem('all')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer self-start"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Đồng bộ toàn bộ 6 hệ thống ngay
        </button>
      </div>

      {/* Medallion 4-Stage Data Pipeline Schematic */}
      <MedallionDataFlowSvg />

      {/* 6 Connected Systems Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {syncSystems.map((sys) => (
          <div key={sys.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-200/80 text-[#0B132B] flex items-center justify-center shrink-0">
                    <SystemBrandIcon id={sys.id} className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{sys.name}</div>
                    <div className="text-[11px] text-slate-500">{sys.category}</div>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    sys.status === 'syncing'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {sys.status === 'syncing' ? (
                    <RefreshCw className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  {sys.status === 'syncing' ? 'Đang đồng bộ...' : 'Hoạt động'}
                </span>
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Phương thức:</span>
                  <span className="font-medium text-slate-800">{sys.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Chiều dữ liệu:</span>
                  <span className="font-medium text-slate-800">{sys.direction}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Bản ghi trong Data Hub:</span>
                  <span className="font-mono font-bold text-[#1B365D]">{sys.recordsCount.toLocaleString('vi-VN')}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-100">{sys.healthNote}</p>
            </div>

            <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock className="h-3 w-3" /> {sys.lastSync}
              </span>
              <button
                onClick={() => triggerSyncSystem(sys.id)}
                className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Đồng bộ lại
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* AI Privacy Mode + Quota Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Brain Selection: On-Prem vs Cloud */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Bảo mật dữ liệu & Chọn "Bộ não AI"</h2>
              <p className="text-xs text-slate-500">Linh hoạt chuyển đổi tùy độ nhạy cảm của tài liệu</p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => setModelMode('onprem-private')}
              className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                modelMode === 'onprem-private'
                  ? 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-200'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-emerald-600" />
                  On-Prem Local LLM (Chạy trong hạ tầng nội bộ)
                </span>
                {modelMode === 'onprem-private' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    Đang chọn
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1.5">
                Phù hợp cho hồ sơ đấu thầu mật, giá vốn MISA AMIS và dữ liệu lương OneOffice HRM —{' '}
                <strong>dữ liệu không rời khỏi máy chủ doanh nghiệp</strong>.
              </p>
            </button>

            <button
              onClick={() => setModelMode('cloud-standard')}
              className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                modelMode === 'cloud-standard'
                  ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-200'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-blue-600" />
                  Cloud AI Gateway (Gemini / OpenAI Enterprise)
                </span>
                {modelMode === 'cloud-standard' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">
                    Đang chọn
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1.5">
                Tốc độ cao, suy luận sâu cho nghiên cứu thị trường, soạn thảo tài liệu và chăm sóc khách hàng Zalo OA.
              </p>
            </button>
          </div>
        </div>

        {/* Quota Monitor */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-blue-600" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Quota Monitor — Kiểm soát ngân sách AI theo phòng ban</h2>
                <p className="text-xs text-slate-500">Mỗi phòng ban có Virtual Key & hạn mức riêng, tránh phát sinh ngoài tầm kiểm soát</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-[#1B365D]">
                ${totalUsed.toFixed(1)} / ${totalLimit}
              </div>
              <div className="text-[11px] text-slate-400">Ngân sách tháng 12</div>
            </div>
          </div>

          <div className="space-y-3">
            {DEPARTMENT_QUOTAS.map((q) => {
              const pct = Math.min(100, Math.round((q.usedUsd / q.limitUsd) * 100));
              return (
                <div key={q.department} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{q.department}</span>
                    <span className="text-slate-600">
                      <strong>${q.usedUsd.toFixed(1)}</strong> / ${q.limitUsd} ({q.requests} lượt • {q.preferredModel})
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scheduled Automations */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="h-5 w-5 text-amber-500" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Tác vụ tự động chạy theo lịch (Autonomous Workflows)</h2>
            <p className="text-xs text-slate-500">
              Hệ thống tự chạy nền và gửi báo cáo / cảnh báo chủ động qua Web và Zalo OA
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {automations.map((job) => (
            <div
              key={job.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-xs font-bold text-slate-900">{job.name}</div>
                <div className="text-[11px] text-slate-600">{job.description}</div>
                <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 pt-1">
                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">Lịch: {job.schedule}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">Kênh: {job.channel}</span>
                </div>
              </div>
              <button
                onClick={() => toggleAutomation(job.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
                  job.enabled
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {job.enabled ? 'Đang bật' : 'Tạm dừng'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Open Source Note */}
      <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-xs text-slate-700">
        <Database className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
        <div>
          <strong>Lợi thế nền tảng mở NocoBase (Apache-2.0):</strong> RunIn One làm chủ hoàn toàn cơ sở dữ liệu và mã
          nguồn phần custom, không bị khóa nhà cung cấp (vendor lock-in) và không phát sinh phí license theo từng tài
          khoản nhân viên hàng tháng.
        </div>
      </div>
    </div>
  );
};
