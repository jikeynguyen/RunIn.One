import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { formatVnd } from '../data/mockData';

const ANALYSIS_STEPS = [
  'Đọc PDF & OCR 38 trang hồ sơ mời thầu (kể cả phụ lục scan)...',
  'Bóc tách 4 nhóm hạng mục & tiêu chuẩn kỹ thuật cốt lõi...',
  'Đối chiếu GraphRAG + Rule Engine trên 1.240 SKU & tồn kho realtime eShop...',
  'Lấy giá vốn bình quân tháng 12 từ MISA AMIS & tính biên lợi nhuận dự kiến...',
];

export const BiddingWorkspace: React.FC = () => {
  const {
    tenders,
    markTenderAnalyzed,
    toggleTenderAlternative,
    submitTenderForApproval,
    setActiveRole,
    showToast,
  } = useDemo();

  const [selectedId, setSelectedId] = useState<string>(tenders[0].id);
  const [analyzingStep, setAnalyzingStep] = useState<number | null>(null);
  const [showReportPreview, setShowReportPreview] = useState(false);

  const tender = tenders.find((t) => t.id === selectedId) || tenders[0];

  const handleRunAnalysis = () => {
    setAnalyzingStep(0);
    ANALYSIS_STEPS.forEach((_, idx) => {
      setTimeout(() => {
        setAnalyzingStep(idx);
      }, idx * 550);
    });
    setTimeout(() => {
      setAnalyzingStep(null);
      markTenderAnalyzed(tender.id);
    }, ANALYSIS_STEPS.length * 550 + 350);
  };

  const handleDownloadCsv = () => {
    const headers = ['Hạng mục yêu cầu', 'Mã SKU', 'Tên sản phẩm', 'Số lượng', 'Tồn eShop', 'Giá vốn MISA', 'Đơn giá chào', 'Thành tiền chào'];
    const rows = tender.lines.map((l) => {
      const alt = l.alternativeApplied && l.alternative;
      const sku = alt ? l.alternative!.sku : l.matchedSku;
      const name = alt ? l.alternative!.name : l.matchedName;
      const stock = alt ? l.alternative!.eshopStock : l.eshopStock;
      const cost = alt ? l.alternative!.misaCost : l.misaCost;
      const price = alt ? l.alternative!.suggestedPrice : l.suggestedPrice;
      return [l.requestedName, sku, name, l.quantity, stock, cost, price, price * l.quantity]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bang_Chao_Gia_${tender.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã tải xuống thật file Bang_Chao_Gia_${tender.code}.csv (mở trực tiếp bằng Excel).`);
    setShowReportPreview(false);
  };

  const totalSuggestedRevenue = tender.lines.reduce((sum, l) => {
    const unitPrice = l.alternativeApplied && l.alternative ? l.alternative.suggestedPrice : l.suggestedPrice;
    return sum + unitPrice * l.quantity;
  }, 0);

  const totalMisaCost = tender.lines.reduce((sum, l) => {
    const unitCost = l.alternativeApplied && l.alternative ? l.alternative.misaCost : l.misaCost;
    return sum + unitCost * l.quantity;
  }, 0);

  const marginAmount = totalSuggestedRevenue - totalMisaCost;
  const marginPct = totalSuggestedRevenue > 0 ? (marginAmount / totalSuggestedRevenue) * 100 : 0;

  const unresolvedIssues = tender.lines.filter(
    (l) => (l.status === 'low_stock' || l.status === 'mismatch') && !l.alternativeApplied,
  ).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Không gian AI Đấu thầu & Đối chiếu 1.240 SKU</h1>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
              AI Đấu thầu
            </span>
          </div>
          <p className="text-sm text-slate-600 mt-0.5">
            Tự động đọc hồ sơ mời thầu, kiểm tra thông số + tồn kho realtime từ <strong>eShop</strong> và giá vốn từ{' '}
            <strong>MISA AMIS</strong>, sau đó trình Ban Giám đốc phê duyệt (HITL).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowReportPreview(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Xem trước Báo cáo / Bảng chào giá
          </button>
        </div>
      </div>

      {/* Tender Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tenders.map((t) => {
          const isSelected = t.id === tender.id;
          return (
            <button
              key={t.id}
              onClick={() => setSelectedId(t.id)}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer bg-white ${
                isSelected
                  ? 'border-[#1B365D] ring-2 ring-blue-900/10 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-[#1B365D] bg-blue-50 px-2 py-0.5 rounded">
                  {t.code}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    t.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-700'
                      : t.status === 'pending_approval'
                        ? 'bg-amber-100 text-amber-800'
                        : t.status === 'analyzed'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {t.status === 'new' && 'Mới đồng bộ — Chờ AI phân tích'}
                  {t.status === 'analyzed' && 'AI đã phân tích — Sẵn sàng trình duyệt'}
                  {t.status === 'pending_approval' && 'Đang chờ Ban Giám đốc duyệt'}
                  {t.status === 'approved' && 'Đã duyệt & Giao việc'}
                </span>
              </div>
              <div className="font-semibold text-sm text-slate-900 mt-2">{t.title}</div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
                <span>Chủ đầu tư: {t.client}</span>
                <span>Hạn nộp: {t.deadline}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Analysis Panel */}
      {tender.lines.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <h3 className="font-semibold text-slate-900 mt-3">Gói thầu {tender.code} đã được phê duyệt</h3>
          <p className="text-sm text-slate-600 mt-1">
            Hãy chọn gói <strong>HSMT-2026-084</strong> ở trên để trải nghiệm trọn vẹn luồng AI Agent bóc tách hồ sơ →
            đề xuất mã thay thế → gửi Ban Giám đốc duyệt.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          {/* File Bar & Trigger */}
          <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 text-[#1B365D] flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">{tender.sourceFile}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Ngân sách dự toán chủ đầu tư: <strong className="text-slate-700">{formatVnd(tender.estimatedBudget)}</strong> •
                  Thời gian xử lý thủ công trước đây: ~1,5 ngày → Với AI Agent: ~2 phút
                </div>
              </div>
            </div>

            {tender.status === 'new' && analyzingStep === null && (
              <button
                onClick={handleRunAnalysis}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-xs cursor-pointer shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                Chạy AI Agent phân tích & đối chiếu 1.240 SKU
              </button>
            )}

            {tender.status === 'pending_approval' && (
              <button
                onClick={() => setActiveRole('ceo')}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer shrink-0"
              >
                Chuyển sang góc nhìn Ban Giám đốc để duyệt
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {tender.status === 'approved' && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                CEO đã phê duyệt & giao việc cho Kinh doanh + Kế toán
              </div>
            )}
          </div>

          {/* Animated AI Processing View */}
          {analyzingStep !== null && (
            <div className="p-8 max-w-xl mx-auto">
              <div className="flex items-center gap-3 mb-4">
                <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
                <div className="font-semibold text-slate-900">AI Agent Đấu thầu đang xử lý dữ liệu liên hệ thống...</div>
              </div>
              <div className="space-y-2.5">
                {ANALYSIS_STEPS.map((text, idx) => {
                  const done = idx < analyzingStep;
                  const active = idx === analyzingStep;
                  return (
                    <div
                      key={text}
                      className={`flex items-center gap-2.5 text-xs p-2.5 rounded-lg border ${
                        done
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : active
                            ? 'bg-blue-50 border-blue-200 text-blue-800 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 text-blue-600 animate-spin shrink-0" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-slate-300 shrink-0" />
                      )}
                      <span>{text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Before Analysis Empty Callout */}
          {tender.status === 'new' && analyzingStep === null && (
            <div className="p-10 text-center">
              <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Bot className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-3">
                Sẵn sàng đối chiếu hồ sơ mời thầu với dữ liệu thực của RunIn One
              </h3>
              <p className="text-sm text-slate-500 max-w-lg mx-auto mt-1">
                Bấm nút <strong>"Chạy AI Agent phân tích"</strong> ở góc trên bên phải để xem hệ thống tự động đọc file PDF,
                kiểm tra tồn kho eShop, tính giá vốn MISA và phát hiện các mã hàng cần thay thế.
              </p>
            </div>
          )}

          {/* Analysis Results Table + Summary */}
          {tender.status !== 'new' && analyzingStep === null && (
            <div className="p-5 space-y-5">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Tổng giá chào đề xuất</div>
                  <div className="text-lg font-bold text-[#1B365D] mt-1">{formatVnd(totalSuggestedRevenue)}</div>
                  <div className="text-[11px] text-emerald-600 mt-0.5">
                    Trong ngân sách dự toán ({((totalSuggestedRevenue / tender.estimatedBudget) * 100).toFixed(1)}%)
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Tổng giá vốn (MISA AMIS)</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">{formatVnd(totalMisaCost)}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Dữ liệu giá vốn bình quân T12</div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Biên lợi nhuận gộp dự kiến</div>
                  <div className="text-lg font-bold text-emerald-700 mt-1">{marginPct.toFixed(1)}%</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Ước tính lãi gộp: {formatVnd(marginAmount)}</div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Cảnh báo kỹ thuật / tồn kho</div>
                  <div className={`text-lg font-bold mt-1 ${unresolvedIssues > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                    {unresolvedIssues > 0 ? `${unresolvedIssues} hạng mục cần xử lý` : '0 lỗi — Đạt 100%'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Kiểm chứng bởi Rule Engine</div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-3.5 font-semibold">Hạng mục trong hồ sơ mời thầu</th>
                      <th className="py-3 px-3.5 font-semibold">SKU đối chiếu (1.240 SKU)</th>
                      <th className="py-3 px-3.5 font-semibold text-right">SL / Tồn eShop</th>
                      <th className="py-3 px-3.5 font-semibold text-right">Giá vốn MISA / Chào</th>
                      <th className="py-3 px-3.5 font-semibold">Đánh giá & Gợi ý AI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {tender.lines.map((line) => {
                      const usingAlt = Boolean(line.alternativeApplied && line.alternative);
                      const activeSku = usingAlt ? line.alternative!.sku : line.matchedSku;
                      const activeName = usingAlt ? line.alternative!.name : line.matchedName;
                      const activeStock = usingAlt ? line.alternative!.eshopStock : line.eshopStock;
                      const activeCost = usingAlt ? line.alternative!.misaCost : line.misaCost;
                      const activePrice = usingAlt ? line.alternative!.suggestedPrice : line.suggestedPrice;
                      const isResolved = line.status === 'ok' || usingAlt;

                      return (
                        <tr key={line.id} className={isResolved ? 'bg-white' : 'bg-amber-50/40'}>
                          <td className="py-3 px-3.5 align-top max-w-[260px]">
                            <div className="font-semibold text-slate-900">{line.requestedName}</div>
                            <div className="text-slate-500 mt-0.5">{line.requestedSpec}</div>
                          </td>
                          <td className="py-3 px-3.5 align-top max-w-[240px]">
                            <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">
                              {activeSku}
                            </span>
                            <div className="text-slate-800 font-medium mt-1">{activeName}</div>
                          </td>
                          <td className="py-3 px-3.5 align-top text-right whitespace-nowrap">
                            <div className="font-semibold text-slate-900">
                              Cần: {line.quantity} {line.unit}
                            </div>
                            <div
                              className={`mt-0.5 font-medium ${
                                activeStock >= line.quantity ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              Tồn eShop: {activeStock}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 align-top text-right whitespace-nowrap">
                            <div className="text-slate-500">Vốn: {formatVnd(activeCost)}</div>
                            <div className="font-semibold text-[#1B365D] mt-0.5">Chào: {formatVnd(activePrice)}</div>
                          </td>
                          <td className="py-3 px-3.5 align-top min-w-[260px]">
                            {isResolved ? (
                              <div className="flex items-start gap-1.5 text-emerald-700">
                                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                                <div>
                                  <div className="font-semibold">
                                    {usingAlt ? 'Đã áp dụng mã thay thế AI đề xuất' : 'Đạt tiêu chuẩn & đủ tồn kho'}
                                  </div>
                                  <div className="text-slate-600 mt-0.5">
                                    {usingAlt ? line.alternative!.reason : line.aiNote}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <div className="flex items-start gap-1.5 text-amber-800">
                                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                                  <span>{line.aiNote}</span>
                                </div>
                                {line.alternative && (
                                  <button
                                    onClick={() => toggleTenderAlternative(tender.id, line.id)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    <RefreshCw className="h-3 w-3" />
                                    Đổi sang {line.alternative.sku} (sẵn {line.alternative.eshopStock})
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Citations + Submit HITL Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-slate-200">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-blue-600" />
                    Nguồn dữ liệu đối chiếu (chống AI bịa số liệu):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tender.citations.map((c) => (
                      <span
                        key={c.source}
                        className="text-[11px] px-2 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                      >
                        <strong>{c.source}:</strong> {c.detail}
                      </span>
                    ))}
                  </div>
                </div>

                {tender.status === 'analyzed' && (
                  <button
                    onClick={() => submitTenderForApproval(tender.id)}
                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B365D] hover:bg-blue-950 text-white text-sm font-semibold shadow-xs cursor-pointer shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    Gửi Ban Giám đốc phê duyệt (HITL)
                  </button>
                )}

                {tender.status === 'pending_approval' && (
                  <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    Phiếu đã chuyển lên hàng chờ duyệt của CEO.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Executive Report & Excel Artifact Preview Modal */}
      {showReportPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowReportPreview(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-blue-300" />
                <div>
                  <div className="text-sm font-bold">Bản xem trước: BaoCao_PhuongAn_DuThau_{tender.code}.docx</div>
                  <div className="text-[11px] text-slate-300">Tự động sinh bởi AI Agent từ dữ liệu eShop + MISA AMIS</div>
                </div>
              </div>
              <button
                onClick={() => setShowReportPreview(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                Đóng
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs text-slate-700">
              <div className="border-b border-slate-200 pb-3">
                <div className="text-[11px] uppercase tracking-wider font-bold text-blue-700">
                  RunIn One — Tờ trình phương án dự thầu
                </div>
                <div className="text-base font-bold text-slate-900 mt-1">{tender.title}</div>
                <div className="text-slate-500 mt-0.5">Chủ đầu tư: {tender.client} • Hạn nộp: {tender.deadline}</div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Giá chào đề xuất</div>
                  <div className="text-sm font-bold text-[#1B365D] mt-1">{formatVnd(totalSuggestedRevenue)}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Giá vốn MISA</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">{formatVnd(totalMisaCost)}</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-emerald-700">Biên lợi nhuận gộp</div>
                  <div className="text-sm font-bold text-emerald-800 mt-1">{marginPct.toFixed(1)}%</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-900">Tóm tắt kiểm chứng kỹ thuật & tồn kho:</div>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Đối chiếu 100% các dòng hàng với danh mục 1.240 SKU chuẩn hóa của RunIn One.</li>
                  <li>
                    Trạng thái sẵn sàng kho eShop:{' '}
                    <strong>{unresolvedIssues === 0 ? 'Đạt 100% sau khi áp dụng mã thay thế.' : `Còn ${unresolvedIssues} mã cần xác nhận thay thế.`}</strong>
                  </li>
                  <li>Hồ sơ năng lực & chứng nhận CO/CQ đã được tự động trích xuất từ Kho tài liệu nội bộ.</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  onClick={handleDownloadCsv}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  Tải bảng chào giá thật (.csv mở bằng Excel)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
