import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  Receipt,
  Users,
  Wrench,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { formatVnd } from '../data/mockData';

export const AccountingOpsWorkspace: React.FC = () => {
  const {
    reconciliations,
    issueMisaInvoice,
    resolveReconciliationMismatch,
    tasks,
    updateTaskStatus,
  } = useDemo();

  const accTasks = tasks.filter((t) => t.assigneeRole === 'accounting');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Không gian Kế toán & Vận hành (MISA AMIS / Kho / HRM)</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Tự động đối soát đơn hàng từ <strong>eShop</strong> sang <strong>MISA AMIS</strong>, phát hiện lệch số liệu,
          xuất hóa đơn điện tử tự động và nhận việc giữ kho từ Ban Giám đốc.
        </p>
      </div>

      {/* Assigned Tasks from CEO / Automation */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-amber-600" />
            Công việc Kế toán & Kho ({accTasks.length})
          </h2>
          <span className="text-xs text-slate-500">Liên thông từ phê duyệt gói thầu & đối soát tự động</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {accTasks.map((t) => (
            <div
              key={t.id}
              className={`p-3.5 rounded-xl border ${
                t.isNewFromApproval
                  ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-200'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-xs text-slate-900">
                  {t.isNewFromApproval && (
                    <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-amber-600 text-white text-[10px]">
                      MỚI TỪ CEO
                    </span>
                  )}
                  {t.title}
                </div>
                <span className="text-[10px] font-mono text-slate-500 shrink-0">{t.sourceRef}</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5">{t.description}</p>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/70">
                <span className="text-[11px] text-slate-500">
                  Giao bởi: <strong>{t.assignedBy}</strong> • Hạn: {t.dueDate}
                </span>
                {t.status !== 'done' ? (
                  <button
                    onClick={() => updateTaskStatus(t.id, 'done')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1B365D] hover:bg-blue-950 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Xác nhận hoàn tất
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đã hoàn tất
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* eShop <-> MISA Auto Reconciliation & E-Invoice */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="h-4 w-4 text-blue-600" />
              Đối soát tự động eShop ↔ MISA AMIS & Xuất Hóa đơn điện tử
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Giảm thao tác nhập tay 2 lần giữa phần mềm bán hàng và kế toán; AI cảnh báo ngay khi có chênh lệch.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 font-semibold">Mã đơn / Ngày</th>
                <th className="py-3 px-4 font-semibold">Khách hàng</th>
                <th className="py-3 px-4 font-semibold text-right">Tổng eShop</th>
                <th className="py-3 px-4 font-semibold text-right">Tổng MISA</th>
                <th className="py-3 px-4 font-semibold">Trạng thái & Ghi chú AI</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {reconciliations.map((rec) => (
                <tr key={rec.id} className={rec.status === 'mismatch' ? 'bg-amber-50/40' : 'bg-white'}>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-mono font-bold text-slate-900">{rec.orderCode}</div>
                    <div className="text-[11px] text-slate-400">{rec.date}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">{rec.customer}</td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900 whitespace-nowrap">
                    {formatVnd(rec.eshopTotal)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900 whitespace-nowrap">
                    {formatVnd(rec.misaTotal)}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="flex items-start gap-1.5">
                      {rec.status === 'mismatch' ? (
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <span className="text-slate-700">{rec.note}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {rec.status === 'matched' && (
                      <button
                        onClick={() => issueMisaInvoice(rec.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" />
                        Xuất HĐĐT MISA
                      </button>
                    )}
                    {rec.status === 'mismatch' && (
                      <button
                        onClick={() => resolveReconciliationMismatch(rec.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        Tự động khớp phí ship
                      </button>
                    )}
                    {rec.status === 'invoiced' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đã xuất HĐĐT
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* OneOffice HRM Snapshot */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">Đồng bộ nhân sự & bảng công từ OneOffice HRM</div>
            <p className="text-xs text-slate-600 mt-0.5">
              68 nhân sự đang hoạt động • 5 phòng ban • Tự động đồng bộ cấu trúc phân quyền sang NocoBase và tổng hợp dữ
              liệu tính lương cuối tháng với MISA AMIS.
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg shrink-0">
          OneOffice HRM: Đồng bộ 15 phút trước
        </span>
      </div>
    </div>
  );
};
