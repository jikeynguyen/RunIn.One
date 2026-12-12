import React from 'react';
import {
  CheckCircle2,
  Clock,
  Globe,
  Lock,
  MousePointer2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import type { LiveScreenState } from '../../data/aiWorkspaceData';

interface ComputerScreenViewProps {
  screen: LiveScreenState;
  activeFilter: 'all' | 'issue' | 'ready';
  onFilterChange: (filter: 'all' | 'issue' | 'ready') => void;
  selectedRowId: string | null;
  onSelectRow: (rowId: string) => void;
  userHasControl: boolean;
  isBotWorking?: boolean;
  expanded?: boolean;
  botColor?: string;
}

export const ComputerScreenView: React.FC<ComputerScreenViewProps> = ({
  screen,
  activeFilter,
  onFilterChange,
  selectedRowId,
  onSelectRow,
  userHasControl,
  isBotWorking = false,
  expanded = false,
  botColor = '#244ccb',
}) => {
  const visibleRows =
    activeFilter === 'all'
      ? screen.rows
      : screen.rows.filter((r) => r.filterGroup === activeFilter);

  return (
    <div
      className={`flex flex-col bg-white rounded-xl border overflow-hidden transition-all ${
        userHasControl
          ? 'border-[#244ccb] ring-2 ring-[#244ccb]/15 shadow-lg'
          : 'border-[#dce5f0] shadow-xs'
      } ${expanded ? 'h-full' : ''}`}
    >
      {/* Browser Window Chrome */}
      <div className="px-3 py-2 bg-[#f5f7fb] border-b border-[#dce5f0] flex items-center gap-2.5 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        </div>
        <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-white border border-[#dce5f0] rounded-lg px-2.5 py-1 text-[11px] text-[#556579]">
          <Lock className="h-3 w-3 text-emerald-600 shrink-0" />
          <span className="truncate font-mono">{screen.url}</span>
          {isBotWorking && (
            <RefreshCw className="h-3 w-3 text-[#244ccb] animate-spin ml-auto shrink-0" />
          )}
        </div>
        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-[#193c83] bg-blue-50 px-2 py-0.5 rounded-md shrink-0">
          <Globe className="h-2.5 w-2.5" />
          {screen.appName}
        </span>
      </div>

      {/* Live Web App Viewport */}
      <div className={`relative flex-1 overflow-auto bg-white ${expanded ? 'p-5' : 'p-3.5'}`}>
        {/* App Header + Interactive Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#edf2f8]">
          <div>
            <div className={`font-bold text-[#1d2d42] ${expanded ? 'text-base' : 'text-xs'}`}>
              {screen.pageTitle}
            </div>
            <div className="text-[11px] text-[#556579] mt-0.5">
              {userHasControl
                ? 'Bạn có thể bấm trực tiếp vào bộ lọc hoặc chọn từng dòng dữ liệu.'
                : 'Trợ lý đang đọc dữ liệu trực tiếp qua phiên trình duyệt cô lập.'}
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#f5f7fb] p-1 rounded-lg border border-[#dce5f0] self-start">
            {screen.filters.map((f) => {
              const isActive = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onFilterChange(f.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    isActive
                      ? 'bg-[#193c83] text-white shadow-2xs'
                      : 'text-[#556579] hover:text-[#193c83] hover:bg-white'
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1 rounded ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-[#556579]'
                    }`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Data Table */}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#edf2f8] text-[10px] font-bold uppercase tracking-wider text-[#556579]">
                <th className="py-2 pr-2">{screen.columns[0]}</th>
                <th className="py-2 pr-2">{screen.columns[1]}</th>
                <th className="py-2 pr-2 text-right">{screen.columns[2]}</th>
                <th className="py-2 text-right">{screen.columns[3]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {visibleRows.map((row, idx) => {
                const isSelected = selectedRowId === row.id;
                const isBotTarget = !userHasControl && idx === Math.min(screen.cursorTargetRowIdx, visibleRows.length - 1);

                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`group relative transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/90'
                        : isBotTarget
                          ? 'bg-[#f5f8ff]'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className={`py-2.5 pr-2 font-mono font-semibold text-[#193c83] ${expanded ? 'text-xs' : 'text-[11px]'}`}>
                      {row.col1}
                    </td>
                    <td className={`py-2.5 pr-2 text-[#1d2d42] font-medium ${expanded ? 'text-xs' : 'text-[11px]'}`}>
                      {row.col2}
                    </td>
                    <td className={`py-2.5 pr-2 text-right font-mono text-[#1d2d42] ${expanded ? 'text-xs' : 'text-[11px]'}`}>
                      {row.col3}
                    </td>
                    <td className="py-2.5 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          row.status === 'ok'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : row.status === 'warning'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                              : 'bg-blue-50 text-[#193c83] border border-blue-200/70'
                        }`}
                      >
                        {row.status === 'ok' ? (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        ) : row.status === 'warning' ? (
                          <AlertTriangle className="h-2.5 w-2.5" />
                        ) : (
                          <Clock className="h-2.5 w-2.5" />
                        )}
                        {row.statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Floating Bot Cursor Pill (OpenBot signature visual when Bot has control) */}
        {!userHasControl && (
          <div
            className="pointer-events-none absolute transition-all duration-700 ease-out"
            style={{
              top: isBotWorking ? '52%' : '44%',
              left: isBotWorking ? '56%' : '42%',
            }}
          >
            <div className="flex items-start gap-1">
              <MousePointer2
                className="h-4 w-4 drop-shadow-sm -rotate-12 shrink-0"
                style={{ color: botColor, fill: botColor }}
              />
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-md whitespace-nowrap"
                style={{ backgroundColor: botColor }}
              >
                {screen.cursorActionLabel}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
