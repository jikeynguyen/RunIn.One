import React, { useState } from 'react';
import { Check, CheckCircle2, Download, FileSpreadsheet, FileText, Sparkles } from 'lucide-react';
import { TENDER_ROWS, TENDER_TOTAL_ITEMS, formatVnd } from '../../data/presentationScript';
import { useStagger } from './sceneKit';

const exportTenderExcelCsv = () => {
  const header = ['STT', 'Yêu cầu trong HSMT', 'Mã SKU đề xuất', 'Số lượng', 'Tồn kho eShop', 'Đơn giá dự thầu (VNĐ)', 'Thành tiền (VNĐ)', 'Trang HSMT'];
  const rows = TENDER_ROWS.map((r) => [
    r.id,
    `"${r.requirement}"`,
    r.sku,
    r.qty,
    r.stock,
    r.unitPrice,
    r.unitPrice * r.qty,
    `Trang ${r.page}`,
  ]);
  const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Bao-gia-du-thau-BV-Phuong-Dong-2026.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const Scene04Tender: React.FC<{ step: number }> = ({ step }) => {
  const [downloaded, setDownloaded] = useState(false);
  const [selectedPage, setSelectedPage] = useState<number | null>(null);

  const filledCount = useStagger(TENDER_ROWS.length, 320, step, step === 1);
  const visibleRows = step === 0 ? 0 : step === 1 ? filledCount : TENDER_ROWS.length;
  const activeHighlightIdx =
    selectedPage !== null
      ? TENDER_ROWS.findIndex((r) => r.page === selectedPage)
      : step === 1
        ? Math.min(filledCount - 1, TENDER_ROWS.length - 1)
        : -1;

  const handleDownload = () => {
    exportTenderExcelCsv();
    setDownloaded(true);
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch max-w-[1260px] mx-auto">
      {/* Left: PDF Document with live line highlighting */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-[#dce5f0] shadow-[0_24px_50px_-30px_rgba(25,60,131,0.3)] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#f5f7fb] border-b border-[#dce5f0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-5 w-5 text-[#4338ca] shrink-0" />
            <span className="text-[15px] font-bold text-[#1d2d42] truncate">HSMT_BVPD_2026.pdf</span>
          </div>
          <span className="font-mono text-[13px] font-semibold px-2.5 py-0.5 rounded-lg bg-white border border-[#dce5f0] text-[#556579] shrink-0">
            64 trang
          </span>
        </div>

        <div className="relative flex-1 p-5 overflow-y-auto space-y-2.5 bg-[#fafcff]">
          {step === 1 && (
            <div
              className="ri-scan-beam pointer-events-none absolute left-3 right-3 h-10 rounded-xl bg-gradient-to-b from-[#244ccb]/0 via-[#244ccb]/20 to-[#244ccb]/0 border-b-2 border-[#244ccb]/70 z-10"
              aria-hidden="true"
            />
          )}
          <div className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#8da5c4] pb-1 border-b border-[#edf2f8]">
            Chương V · Bảng tiên lượng thiết bị (Trang 18–25)
          </div>

          {TENDER_ROWS.map((row, idx) => {
            const isScanning = step === 1 && idx === activeHighlightIdx;
            const isDone = idx < visibleRows;
            const isPinned = selectedPage === row.page;

            return (
              <div
                key={row.id}
                onClick={() => setSelectedPage(row.page)}
                className={`p-3 rounded-xl border transition-all duration-300 cursor-pointer ${
                  isScanning || isPinned
                    ? 'bg-[#fff7d6] border-[#f59e0b] shadow-xs scale-[1.01]'
                    : isDone
                      ? 'bg-[#f0f6ff] border-[#c8dcfb]'
                      : 'bg-white border-[#edf2f8] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[12px] font-mono text-[#556579]">
                  <span>Mục {String(row.id).padStart(2, '0')} · Trang {row.page}</span>
                  <span>SL: {row.qty}</span>
                </div>
                <div className="text-[15px] font-semibold text-[#1d2d42] mt-0.5 leading-snug">
                  {row.requirement}
                </div>
              </div>
            );
          })}

          <div className="text-center text-[13px] text-[#8da5c4] pt-1">
            + {TENDER_TOTAL_ITEMS - TENDER_ROWS.length} hạng mục phụ kiện khác (Trang 26–34)
          </div>
        </div>
      </div>

      {/* Right: Live Auto-Filling Excel Quote Table */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-[#dce5f0] shadow-[0_24px_50px_-30px_rgba(25,60,131,0.3)] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#f5f7fb] border-b border-[#dce5f0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#047857]" />
            <div>
              <div className="text-[15px] font-bold text-[#1d2d42]">Bảng giá dự thầu BV Phương Đông.xlsx</div>
              <div className="text-[12.5px] text-[#556579]">
                {step === 0
                  ? 'Chờ AI đọc hồ sơ mời thầu và đối chiếu 1.240 SKU…'
                  : step === 1
                    ? `Đang điền tự động: ${visibleRows}/${TENDER_ROWS.length} hạng mục chính…`
                    : `${TENDER_TOTAL_ITEMS}/${TENDER_TOTAL_ITEMS} hạng mục hoàn tất · Có trích dẫn trang gốc`}
              </div>
            </div>
          </div>

          {step >= 3 && (
            <button
              type="button"
              onClick={handleDownload}
              className="ri-sheen-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-[14px] font-bold shadow-sm cursor-pointer transition-colors"
            >
              {downloaded ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              <span>{downloaded ? 'Đã tải bảng Excel' : 'Tải file Excel thật'}</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-auto p-4">
          {step === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10 space-y-3">
              <span className="h-14 w-14 rounded-2xl bg-[#edf3fc] text-[#244ccb] flex items-center justify-center">
                <Sparkles className="h-7 w-7" />
              </span>
              <div className="text-[20px] font-bold text-[#193c83]">Sẵn sàng bóc tách 24 hạng mục</div>
              <p className="text-[16px] text-[#556579] max-w-md">
                Bấm <kbd className="px-2 py-0.5 rounded bg-[#f5f7fb] border border-[#dce5f0] font-mono text-[14px]">→</kbd> để xem AI đọc từng dòng PDF bên trái và tự điền bảng báo giá bên phải.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#dce5f0] text-[12px] font-bold uppercase tracking-wider text-[#556579]">
                  <th className="py-2.5 pr-2">Hạng mục</th>
                  <th className="py-2.5 pr-2">Mã SKU</th>
                  <th className="py-2.5 pr-2 text-right">SL / Tồn</th>
                  <th className="py-2.5 pr-2 text-right">Đơn giá</th>
                  <th className="py-2.5 text-right">Nguồn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f7]">
                {TENDER_ROWS.slice(0, visibleRows).map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedPage(r.page)}
                    className={`ri-row-flash cursor-pointer transition-colors ${
                      selectedPage === r.page ? 'bg-[#fffbeb]' : 'hover:bg-[#f5f8ff]'
                    }`}
                  >
                    <td className="py-3 pr-2 text-[14px] font-medium text-[#1d2d42]">{r.requirement}</td>
                    <td className="py-3 pr-2 font-mono text-[13.5px] font-bold text-[#193c83] whitespace-nowrap">{r.sku}</td>
                    <td className="py-3 pr-2 text-right font-mono text-[13.5px] text-[#556579] whitespace-nowrap">
                      {r.qty} / {r.stock}
                    </td>
                    <td className="py-3 pr-2 text-right font-mono text-[14px] font-semibold text-[#1d2d42] whitespace-nowrap">
                      {formatVnd(r.unitPrice)}
                    </td>
                    <td className="py-3 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#edf3fc] text-[#244ccb] font-mono text-[12px] font-semibold">
                        Tr.{r.page}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {step >= 2 && (
          <div className="px-5 py-3.5 bg-[#f5f8ff] border-t border-[#dce5f0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-[#193c83]">
              <CheckCircle2 className="h-5 w-5 text-[#047857]" />
              <span>Tổng giá dự thầu dự kiến: 2.450.000.000đ</span>
            </div>
            <span className="text-[13px] text-[#556579]">Bấm vào bất kỳ dòng nào để đối chiếu trang PDF</span>
          </div>
        )}
      </div>
    </div>
  );
};
