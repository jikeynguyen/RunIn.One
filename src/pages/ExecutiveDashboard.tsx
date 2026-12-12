import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Database,
  Send,
  ShieldCheck,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDemo } from '../context/DemoContext';
import { CEO_AI_PRESETS, REVENUE_CHART_DATA, formatVnd } from '../data/mockData';

export const ExecutiveDashboard: React.FC = () => {
  const { approvals, decideApproval, tasks, setActiveRole } = useDemo();
  const [aiMessages, setAiMessages] = useState<
    { role: 'user' | 'ai'; text: string; sources?: string[] }[]
  >([
    {
      role: 'ai',
      text: 'Chào Anh Minh! Tôi đã tổng hợp dữ liệu mới nhất từ MISA AMIS, eShop, OneOffice HRM và Phần mềm đấu thầu. Anh muốn kiểm tra nhanh hạng mục nào?',
      sources: ['Data Hub Sync 13:15'],
    },
  ]);
  const [customInput, setCustomInput] = useState('');

  const handleAskPreset = (preset: (typeof CEO_AI_PRESETS)[number]) => {
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text: preset.question },
      { role: 'ai', text: preset.answer, sources: preset.sources },
    ]);
  };

  const handleAskCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    const q = customInput.trim();
    setCustomInput('');
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'ai',
        text: `Tôi đã tra cứu câu hỏi "${q}" trên Data Hub hợp nhất (MISA AMIS + eShop + Đấu thầu). Doanh thu tháng 12 hiện đạt 4,92 tỷ VNĐ (+8,1% so với T11), tỷ lệ trúng thầu Q4 đạt 68%, hiện có ${approvals.filter((a) => a.status === 'pending').length} phiếu đang chờ Anh phê duyệt.`,
        sources: ['MISA AMIS T12', 'eShop Live Orders', 'Bidding Hub'],
      },
    ]);
  };

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-[#193c83]">Dashboard Điều hành Hợp nhất — Ban Giám đốc</h1>
          <p className="text-sm text-[#556579] mt-0.5">
            Theo dõi toàn bộ hoạt động kinh doanh từ 6 phần mềm trên một giao diện, phê duyệt (HITL) và giao việc tức thì.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg self-start">
          <Database className="h-3.5 w-3.5" />
          Hợp nhất realtime: MISA • eShop • Đấu thầu • OneOffice HRM
        </span>
      </div>

      {/* Proactive Agent Signals Strip (Embodying Chapter 004: Proactive Agents vs Passive Chat) */}
      <div className="rounded-xl bg-[#edf3fc] border border-[#dce5f0] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-[#244ccb] animate-pulse shrink-0" />
          <div className="text-xs text-[#1d2d42]">
            <span className="font-bold text-[#193c83] uppercase tracking-wider text-[10px] block mb-0.5">
              Tác nhân AI Chủ động phát hiện lúc 08:00 (Trước khi Sếp kịp hỏi)
            </span>
            <span>
              <strong>1)</strong> Đơn #SO-2026-8820 lệch 450.000đ phí ship giữa eShop &amp; MISA •{' '}
              <strong>2)</strong> Mã cảm biến RIO-CL-320 xuống dưới ngưỡng an toàn (còn 8/15) •{' '}
              <strong>3)</strong> Gói HSMT-2026-084 đạt biên gộp dự kiến 25,4% (+2,8% so với TB Q4).
            </span>
          </div>
        </div>
        <button
          onClick={() => setActiveRole('accounting')}
          className="text-xs font-bold text-[#193c83] hover:text-[#244ccb] bg-white border border-[#dce5f0] px-3 py-1.5 rounded-lg shrink-0 cursor-pointer self-start lg:self-center"
        >
          Kiểm tra xử lý →
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Doanh thu tháng 12',
            value: '4,92 tỷ VNĐ',
            delta: '+8,1% vs T11',
            source: 'Nguồn: eShop + MISA AMIS',
            icon: <TrendingUp className="h-4 w-4 text-blue-600" />,
            badgeColor: 'text-emerald-700 bg-emerald-50',
          },
          {
            label: 'Gói thầu đang theo dõi',
            value: '14 gói (68% trúng)',
            delta: 'Giá trị pipeline 6,4 tỷ',
            source: 'Nguồn: Phần mềm Đấu thầu',
            icon: <ShieldCheck className="h-4 w-4 text-indigo-600" />,
            badgeColor: 'text-indigo-700 bg-indigo-50',
          },
          {
            label: 'Cảnh báo kho & đối soát',
            value: '2 cảnh báo cần xử lý',
            delta: '1 mã thiếu kho • 1 đơn lệch MISA',
            source: 'Nguồn: eShop ↔ MISA AMIS',
            icon: <AlertCircle className="h-4 w-4 text-amber-600" />,
            badgeColor: 'text-amber-800 bg-amber-50',
          },
          {
            label: 'Nhân sự vận hành',
            value: '68 nhân sự',
            delta: '97,1% đi làm hôm nay',
            source: 'Nguồn: OneOffice HRM',
            icon: <Users className="h-4 w-4 text-emerald-600" />,
            badgeColor: 'text-slate-700 bg-slate-100',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
              <div className="h-7 w-7 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center">
                {kpi.icon}
              </div>
            </div>
            <div className="text-xl font-bold text-slate-900 mt-2">{kpi.value}</div>
            <div className="flex items-center justify-between mt-2 gap-2">
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${kpi.badgeColor}`}>
                {kpi.delta}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-2">{kpi.source}</div>
          </div>
        ))}
      </div>

      {/* Main Grid: Approvals (HITL) + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Approval Center */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Trung tâm Phê duyệt & Giao việc (Human-in-the-Loop)
                {pendingApprovals.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
                    {pendingApprovals.length} chờ duyệt
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mọi đề xuất từ AI Agent đều kèm nguồn dẫn chiếu và chờ lãnh đạo xác nhận trước khi giao việc.
              </p>
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {approvals.map((apr) => (
              <div
                key={apr.id}
                className={`p-4 rounded-xl border transition-all ${
                  apr.status === 'pending'
                    ? 'bg-blue-50/40 border-blue-200'
                    : apr.status === 'approved'
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1B365D]">{apr.title}</span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      apr.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : apr.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {apr.status === 'pending' && 'Chờ duyệt'}
                    {apr.status === 'approved' && 'Đã duyệt & Giao việc'}
                    {apr.status === 'revision' && 'Yêu cầu bổ sung'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1.5">
                  <span>Đề xuất bởi: <strong>{apr.requester}</strong></span>
                  <span>Giá trị: <strong className="text-slate-900">{formatVnd(apr.value)}</strong></span>
                  <span>Biên gộp dự kiến: <strong className="text-emerald-700">{apr.estimatedMarginPct}%</strong></span>
                </div>

                <p className="text-xs text-slate-700 mt-2 leading-relaxed">{apr.summary}</p>

                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {apr.sources.map((src) => (
                    <span
                      key={src}
                      className="text-[10px] px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600"
                    >
                      Nguồn: {src}
                    </span>
                  ))}
                </div>

                {apr.status === 'pending' ? (
                  <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-blue-200/60">
                    <button
                      onClick={() => decideApproval(apr.id, 'approved')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B365D] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Phê duyệt & Tự động giao việc (Kinh doanh + Kế toán)
                    </button>
                    <button
                      onClick={() => decideApproval(apr.id, 'revision')}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5 text-slate-400" />
                      Yêu cầu bổ sung
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-emerald-200/60 text-xs">
                    <span className="text-emerald-800 font-medium">{apr.decisionNote}</span>
                    {apr.status === 'approved' && (
                      <button
                        onClick={() => setActiveRole('sales')}
                        className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline cursor-pointer"
                      >
                        Xem việc đã giao <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Executive AI Assistant */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[480px]">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Trợ lý AI Điều hành</h2>
                <div className="text-[11px] text-slate-500">Hỏi đáp số liệu liên hệ thống kèm trích dẫn</div>
              </div>
            </div>
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {aiMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1B365D] text-white'
                      : 'bg-slate-100 text-slate-800 border border-slate-200/70'
                  }`}
                >
                  <div className="whitespace-pre-line">{msg.text}</div>
                  {msg.sources && (
                    <div className="flex flex-wrap gap-1 mt-2 pt-1.5 border-t border-slate-200/80">
                      {msg.sources.map((s) => (
                        <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Preset Prompts */}
          <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/70 flex flex-wrap gap-1.5">
            {CEO_AI_PRESETS.map((p) => (
              <button
                key={p.question}
                onClick={() => handleAskPreset(p)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-colors cursor-pointer truncate max-w-full"
              >
                {p.question}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleAskCustom} className="p-3 border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Hỏi nhanh doanh thu, tồn kho, gói thầu..."
              className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Grid: Revenue Chart + Cross-department Task Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Doanh thu, Giá vốn & Giá trị trúng thầu (Tỷ VNĐ)</h2>
              <p className="text-xs text-slate-500">Hợp nhất tự động từ MISA AMIS, eShop và Phần mềm đấu thầu</p>
            </div>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REVENUE_CHART_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Tổng doanh thu" fill="#1B365D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cost" name="Giá vốn (MISA)" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="biddingWon" name="Trúng thầu" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Giám sát thực hiện quyết định liên phòng ban</h2>
          <p className="text-xs text-slate-500 mb-3">Tự động cập nhật khi Kinh doanh & Kế toán xử lý việc</p>
          <div className="space-y-2.5 max-h-60 overflow-y-auto">
            {tasks.map((t) => (
              <div key={t.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{t.title}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      t.status === 'done'
                        ? 'bg-emerald-100 text-emerald-700'
                        : t.status === 'in_progress'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {t.status === 'done' ? 'Hoàn thành' : t.status === 'in_progress' ? 'Đang làm' : 'Mới giao'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5">
                  <span>Phụ trách: {t.assigneeName}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {t.dueDate}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
