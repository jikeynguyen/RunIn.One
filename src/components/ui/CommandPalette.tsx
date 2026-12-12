import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calculator,
  Clock,
  Command,
  Compass,
  FileSearch,
  FolderOpen,
  Layers,
  Lock,
  MessageSquare,
  Package,
  PlayCircle,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import type { RoleId, TabId } from '../../types';

interface CmdItem {
  id: string;
  group: 'Trải nghiệm nhanh' | 'Chuyển vai trò (RBAC)' | 'Tổng quan & Giải pháp';
  label: string;
  hint: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { setActiveRole, setActiveTab, setModelMode, modelMode, triggerSyncSystem, showToast } = useDemo();
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const items: CmdItem[] = useMemo(
    () => [
      {
        id: 'cmd-presentation',
        group: 'Trải nghiệm nhanh',
        label: 'Mở Bài trình bày 7 cảnh (Câu chuyện BV Phương Đông)',
        hint: 'Phím → / N / F',
        icon: <PlayCircle className="h-4 w-4 text-[#193c83]" />,
        action: () => setActiveTab('presentation'),
      },
      {
        id: 'cmd-workspace',
        group: 'Trải nghiệm nhanh',
        label: 'Mở Không gian AI (Trợ lý + Máy tính AI & Tiếp quản)',
        hint: 'Workspace 3 cột',
        icon: <PlayCircle className="h-4 w-4 text-[#244ccb]" />,
        action: () => setActiveTab('workspace'),
      },
      {
        id: 'cmd-bidding',
        group: 'Trải nghiệm nhanh',
        label: 'Chạy AI Đấu thầu & Đối chiếu 1.240 SKU',
        hint: 'Luồng tiêu biểu',
        icon: <FileSearch className="h-4 w-4 text-[#193c83]" />,
        action: () => setActiveRole('bidding'),
      },
      {
        id: 'cmd-workday',
        group: 'Trải nghiệm nhanh',
        label: 'Xem lịch trình vận hành 1 ngày (08:00 → 17:30)',
        hint: 'Trước & Sau',
        icon: <Clock className="h-4 w-4 text-emerald-600" />,
        action: () => setActiveTab('workday'),
      },
      {
        id: 'cmd-sync',
        group: 'Trải nghiệm nhanh',
        label: 'Đồng bộ ngay toàn bộ 6 hệ thống về Data Hub',
        hint: 'MISA • eShop • Zalo',
        icon: <Layers className="h-4 w-4 text-blue-600" />,
        action: () => {
          setActiveTab('integration');
          triggerSyncSystem('all');
        },
      },
      {
        id: 'cmd-privacy',
        group: 'Trải nghiệm nhanh',
        label:
          modelMode === 'onprem-private'
            ? 'Chuyển sang AI Cloud Gateway'
            : 'Bật chế độ AI On-Prem (Bảo mật dữ liệu nội bộ)',
        hint: 'Bảo mật AI',
        icon: <Lock className="h-4 w-4 text-emerald-700" />,
        action: () => {
          const next = modelMode === 'onprem-private' ? 'cloud-standard' : 'onprem-private';
          setModelMode(next);
          showToast(
            next === 'onprem-private'
              ? 'Đã bật chế độ AI On-Prem — Dữ liệu mật không rời hạ tầng doanh nghiệp.'
              : 'Đã chuyển sang AI Cloud Enterprise Gateway.',
          );
        },
      },
      {
        id: 'role-ceo',
        group: 'Chuyển vai trò (RBAC)',
        label: 'Góc nhìn Ban Giám đốc (CEO) — Duyệt 1 click',
        hint: 'Toàn quyền',
        icon: <BarChart3 className="h-4 w-4 text-[#193c83]" />,
        action: () => setActiveRole('ceo'),
      },
      {
        id: 'role-sales',
        group: 'Chuyển vai trò (RBAC)',
        label: 'Góc nhìn Kinh doanh & Zalo OA Copilot',
        hint: 'Ẩn giá vốn MISA',
        icon: <MessageSquare className="h-4 w-4 text-emerald-600" />,
        action: () => setActiveRole('sales'),
      },
      {
        id: 'role-acc',
        group: 'Chuyển vai trò (RBAC)',
        label: 'Góc nhìn Kế toán MISA & Xuất HĐĐT tự động',
        hint: 'Đối soát eShop',
        icon: <Calculator className="h-4 w-4 text-amber-600" />,
        action: () => setActiveRole('accounting'),
      },
      {
        id: 'tab-catalog',
        group: 'Chuyển vai trò (RBAC)',
        label: 'Tra cứu Kho 1.240 SKU Hợp nhất (Master SKU)',
        hint: 'eShop ↔ MISA',
        icon: <Package className="h-4 w-4 text-blue-700" />,
        action: () => setActiveTab('catalog'),
      },
      {
        id: 'tab-kb',
        group: 'Chuyển vai trò (RBAC)',
        label: 'Mở Kho Tài liệu & RAG (OCR bản scan)',
        hint: 'Hồ sơ năng lực',
        icon: <FolderOpen className="h-4 w-4 text-indigo-600" />,
        action: () => setActiveTab('knowledge'),
      },
      {
        id: 'pitch-1',
        group: 'Tổng quan & Giải pháp',
        label: 'Chương 01: Toàn cảnh & 5 Trụ cột RunIn.One',
        hint: 'Tổng quan',
        icon: <Compass className="h-4 w-4 text-[#193c83]" />,
        action: () => setActiveTab('overview'),
      },
      {
        id: 'pitch-3',
        group: 'Tổng quan & Giải pháp',
        label: 'Chương 03: Cách chạy & Tư vấn Hạ tầng Mac Mini M4',
        hint: '150–300 nhân sự',
        icon: <PlayCircle className="h-4 w-4 text-blue-600" />,
        action: () => setActiveTab('how-it-works'),
      },
      {
        id: 'pitch-4',
        group: 'Tổng quan & Giải pháp',
        label: 'Chương 04: Công cụ tính ROI & Điểm hòa vốn 12 tháng',
        hint: 'Hiệu quả đầu tư',
        icon: <TrendingUp className="h-4 w-4 text-emerald-600" />,
        action: () => setActiveTab('roi'),
      },
      {
        id: 'pitch-5',
        group: 'Tổng quan & Giải pháp',
        label: 'Chương 05: Dự án liên quan, Kế hoạch 6 tuần & FAQ',
        hint: 'Hồ sơ năng lực',
        icon: <Award className="h-4 w-4 text-slate-600" />,
        action: () => setActiveTab('capabilities'),
      },
    ],
    [setActiveRole, setActiveTab, setModelMode, modelMode, triggerSyncSystem, showToast],
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q) || i.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b132b]/55 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-[#dce5f0] shadow-[0_24px_70px_-16px_rgba(11,19,43,0.45)] overflow-hidden ri-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[#dce5f0] flex items-center gap-3">
          <Search className="h-4 w-4 text-[#193c83] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh tính năng, chuyển vai trò hoặc ra lệnh hệ thống..."
            className="flex-1 text-sm text-[#1d2d42] placeholder:text-[#8da5c4] focus:outline-none"
          />
          <kbd className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#f5f7fb] border border-[#dce5f0] text-[#556579]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#556579]">
              Không tìm thấy lệnh phù hợp với "{query}".
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    active ? 'bg-[#edf3fc] text-[#193c83]' : 'text-[#1d2d42] hover:bg-[#f5f7fb]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-white border border-[#dce5f0] flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      <div className="text-[10px] text-[#556579]">{item.group}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[#dce5f0] text-[#556579]">
                      {item.hint}
                    </span>
                    {active && <ArrowRight className="h-3.5 w-3.5 text-[#193c83]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#f5f7fb] border-t border-[#dce5f0] flex items-center justify-between text-[10.5px] text-[#556579]">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3" /> RunIn.One Quick Command
          </span>
          <span>↑↓ Di chuyển • Enter Chọn • ESC Đóng</span>
        </div>
      </div>
    </div>
  );
};
