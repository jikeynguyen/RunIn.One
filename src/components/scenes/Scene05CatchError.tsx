import React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react';
import { TENDER_ROWS, formatVnd } from '../../data/presentationScript';
import { useTween } from './sceneKit';

const ISSUE_ROWS = TENDER_ROWS.filter((r) => r.issue);

export const Scene05CatchError: React.FC<{ step: number }> = ({ step }) => {
  const showAlerts = step >= 1;
  const showFix = step >= 2;
  const marginPct = useTween(showFix ? 19.4 : 16.2, 900);
  const extraProfit = useTween(showFix ? 78 : 0, 950);

  return (
    <div className="h-full flex flex-col justify-center gap-6 max-w-[1220px] mx-auto">
      {/* Top Status Banner */}
      {step === 0 && (
        <div className="ri-fade-up bg-white rounded-3xl border border-[#dce5f0] p-6 flex items-center justify-between gap-6 shadow-xs">
          <div>
            <div className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#556579]">
              Bản nháp trước khi kiểm tra chéo
            </div>
            <div className="text-[24px] font-bold text-[#1d2d42] mt-1">
              24/24 hạng mục đã điền đủ · Tổng 2,45 tỷ · Trông như sẵn sàng nộp
            </div>
          </div>
          <span className="px-4 py-2 rounded-xl bg-[#f5f7fb] border border-[#dce5f0] text-[15px] font-semibold text-[#556579] shrink-0">
            Biên gộp tạm tính: 16,2%
          </span>
        </div>
      )}

      {step === 1 && (
        <div className="ri-alert-shake bg-[#fef2f2] rounded-3xl border-2 border-[#ef4444] p-6 flex flex-wrap items-center justify-between gap-4 shadow-[0_20px_50px_-20px_rgba(239,68,68,0.38)]">
          <div className="flex items-center gap-4">
            <span className="relative h-14 w-14 rounded-2xl bg-[#ef4444] text-white flex items-center justify-center shrink-0">
              <span className="ri-radar-ring absolute inset-0 rounded-2xl bg-[#ef4444]/40" />
              <ShieldAlert className="relative h-8 w-8" />
            </span>
            <div>
              <div className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#b91c1c]">
                Cảnh báo từ eShop &amp; MISA AMIS · Chặn nộp hồ sơ
              </div>
              <div className="text-[24px] font-bold text-[#7f1d1d] mt-0.5">
                Phát hiện 3 lỗi nghiêm trọng: 2 mã thiếu hàng, 1 mã lỗ 8,4 triệu ngay khi trúng thầu
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-[32px] font-bold text-[#b91c1c] leading-none">-8.400.000đ</div>
            <div className="text-[13px] text-[#991b1b] mt-1">Chưa tính phạt chậm giao hàng</div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="ri-spring-pop bg-[#ecfdf5] rounded-3xl border-2 border-[#10b981] p-6 flex flex-wrap items-center justify-between gap-4 shadow-[0_20px_50px_-20px_rgba(16,185,129,0.28)]">
          <div className="flex items-center gap-4">
            <span className="h-14 w-14 rounded-2xl bg-[#047857] text-white flex items-center justify-center shrink-0">
              <TrendingUp className="h-7 w-7" />
            </span>
            <div>
              <div className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                Đã áp dụng 3 mã tương đương đạt chuẩn kỹ thuật
              </div>
              <div className="text-[24px] font-bold text-[#064e3b] mt-0.5">
                Đủ 100% hàng giao trong 48 giờ · Không còn dòng nào lỗ
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 bg-white px-5 py-3 rounded-2xl border border-[#a7f3d0]">
            <div>
              <div className="text-[12px] text-[#556579]">Biên lợi nhuận</div>
              <div className="flex items-center gap-2 font-mono text-[26px] font-bold tabular-nums">
                <span className="text-[#8da5c4] line-through text-[20px]">16,2%</span>
                <ArrowRight className="h-5 w-5 text-[#047857]" />
                <span className="text-[#047857]">{marginPct.toFixed(1).replace('.', ',')}%</span>
              </div>
            </div>
            <div className="pl-4 border-l border-[#d1fae5]">
              <div className="text-[12px] text-[#556579]">Tăng thêm</div>
              <div className="font-mono text-[24px] font-bold text-[#047857] tabular-nums">+{Math.round(extraProfit)} triệu</div>
            </div>
          </div>
        </div>
      )}

      {/* 3 Highlighted Problem Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {ISSUE_ROWS.map((row, idx) => {
          const isLoss = row.issue === 'loss';
          return (
            <div
              key={row.id}
              className={`rounded-3xl border-2 p-6 transition-all duration-500 flex flex-col justify-between gap-4 ${
                showFix
                  ? 'bg-white border-[#a7f3d0] shadow-sm'
                  : showAlerts
                    ? 'bg-white border-[#fca5a5] shadow-[0_18px_40px_-22px_rgba(239,68,68,0.35)]'
                    : 'bg-white border-[#dce5f0]'
              }`}
              style={{ animationDelay: `${idx * 120}ms` }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] font-bold text-[#556579]">Mục {String(row.id).padStart(2, '0')} · Tr.{row.page}</span>
                  {showAlerts && !showFix && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fef2f2] text-[#b91c1c] text-[12px] font-bold border border-[#fecaca]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {isLoss ? 'Báo dưới giá vốn' : 'Không đủ tồn kho'}
                    </span>
                  )}
                  {showFix && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ecfdf5] text-[#047857] text-[12px] font-bold border border-[#a7f3d0]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã thay thế
                    </span>
                  )}
                </div>

                <div className="text-[17px] font-bold text-[#1d2d42] leading-snug">{row.requirement}</div>

                {/* Original line */}
                <div
                  className={`p-3.5 rounded-2xl border ${
                    showFix
                      ? 'bg-[#f8fafc] border-[#e2e8f0] opacity-60 line-through'
                      : showAlerts
                        ? 'bg-[#fef2f2] border-[#fecaca]'
                        : 'bg-[#f5f7fb] border-[#dce5f0]'
                  }`}
                >
                  <div className="font-mono text-[14px] font-bold text-[#1d2d42]">{row.sku}</div>
                  <div className="mt-1.5 text-[14px] text-[#556579] space-y-0.5">
                    <div>
                      Cần: <strong>{row.qty}</strong> · Tồn eShop:{' '}
                      <strong className={row.stock < row.qty && showAlerts ? 'text-[#b91c1c]' : ''}>{row.stock}</strong>
                    </div>
                    {isLoss ? (
                      <div>
                        Báo: <strong>{formatVnd(row.unitPrice)}</strong> · Giá vốn MISA:{' '}
                        <strong className={showAlerts ? 'text-[#b91c1c]' : ''}>{formatVnd(row.cost)}</strong>
                      </div>
                    ) : (
                      <div>Đơn giá: <strong>{formatVnd(row.unitPrice)}</strong></div>
                    )}
                  </div>
                </div>
              </div>

              {/* AI Replacement */}
              {showFix && row.fixSku && (
                <div
                  className="ri-spring-pop p-3.5 rounded-2xl bg-[#ecfdf5] border border-[#a7f3d0]"
                  style={{ animationDelay: `${idx * 110}ms` }}
                >
                  <div className="text-[12px] font-bold uppercase tracking-wider text-[#047857]">Mã thay thế đề xuất</div>
                  <div className="font-mono text-[15px] font-bold text-[#064e3b] mt-0.5">{row.fixSku}</div>
                  <div className="mt-1 text-[14px] text-[#065f46]">
                    Tồn eShop: <strong>{row.fixStock}</strong> · Giá vốn: <strong>{formatVnd(row.fixCost ?? 0)}</strong>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
