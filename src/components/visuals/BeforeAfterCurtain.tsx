import React, { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

export const BeforeAfterCurtain: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [splitPct, setSplitPct] = useState<number>(52);
  const [dragging, setDragging] = useState<boolean>(false);

  const updateSplit = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(12, Math.min(88, Math.round(raw))));
  };

  return (
    <div className="space-y-4 w-full">
      {/* Interactive Drag Curtain Frame */}
      <div
        ref={containerRef}
        onPointerMove={(e) => {
          if (dragging) updateSplit(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
        onClick={(e) => updateSplit(e.clientX)}
        className="relative w-full h-[380px] sm:h-[420px] rounded-2xl overflow-hidden border border-[#dce5f0] shadow-[0_20px_50px_-20px_rgba(25,60,131,0.22)] select-none cursor-ew-resize bg-white"
      >
        {/* UNDERLAY (RIGHT SIDE): AFTER — RUNIN.ONE UNIFIED HUB */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0e234d] via-[#193c83] to-[#1e3a8a] text-white p-6 sm:p-10 flex flex-col justify-between">
          <div className="ri-blueprint-grid pointer-events-none absolute -right-10 -top-16 bottom-[-60px] w-[55%] opacity-35" />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-200">
              Sau khi có RunIn.One
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-xs font-bold">
              1 Trung tâm hợp nhất
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 my-auto py-4">
            <div className="p-5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-white">20 phút</div>
              <div className="text-xs text-sky-200 mt-1.5 font-semibold">Hoàn tất hồ sơ thầu 38 trang</div>
              <div className="text-[11px] text-white/70 mt-1">AI OCR + tự đối chiếu 1.240 SKU eShop &amp; giá vốn MISA.</div>
            </div>
            <div className="p-5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-emerald-300">60 giây</div>
              <div className="text-xs text-sky-200 mt-1.5 font-semibold">Báo giá Zalo OA &amp; lên đơn</div>
              <div className="text-[11px] text-white/70 mt-1">Tra tồn kho realtime, tự kiểm tra quy định chiết khấu.</div>
            </div>
            <div className="p-5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-sky-300">82%</div>
              <div className="text-xs text-sky-200 mt-1.5 font-semibold">Thời gian chăm khách &amp; chốt việc</div>
              <div className="text-[11px] text-white/70 mt-1">Sếp duyệt 1 click, tự giao việc &amp; xuất HĐĐT MISA.</div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-xs text-blue-100/80 border-t border-white/15 pt-3">
            <span>Giữ nguyên 6 phần mềm cũ — đồng bộ 1 chiều an toàn</span>
            <span className="font-mono font-bold text-emerald-300">0% Hallucination · Audit Logged</span>
          </div>
        </div>

        {/* OVERLAY (LEFT SIDE — CLIPPED BY splitPct): BEFORE — MANUAL CHAOS */}
        <div
          className="absolute inset-0 bg-[#f8fafc] text-[#1d2d42] p-6 sm:p-10 flex flex-col justify-between"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-rose-700">
              Trước đây — Vận hành rời rạc
            </span>
            <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              6 Phần mềm tách biệt
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-auto py-4">
            <div className="p-5 rounded-xl bg-white border border-rose-200/80">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-rose-600">15 giờ</div>
              <div className="text-xs text-[#1d2d42] mt-1.5 font-semibold">Đọc tay &amp; dò Excel hồ sơ thầu</div>
              <div className="text-[11px] text-[#556579] mt-1">Phải nhắn hỏi kho, gọi Kế toán xin giá nhập MISA, dễ báo sai mã hết hàng.</div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-rose-200/80">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-rose-600">25 phút</div>
              <div className="text-xs text-[#1d2d42] mt-1.5 font-semibold">Chờ trả lời 1 tin nhắn Zalo</div>
              <div className="text-[11px] text-[#556579] mt-1">Sales phải thoát Zalo dò eShop, gõ lại báo giá Word rồi nhập lại 2 lần.</div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-rose-200/80">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-slate-600">65%</div>
              <div className="text-xs text-[#1d2d42] mt-1.5 font-semibold">Ngày làm việc tốn cho nhập liệu tay</div>
              <div className="text-[11px] text-[#556579] mt-1">VLOOKUP đối soát MISA 2,5h/ngày, phê duyệt &amp; giao việc trôi trên nhóm chat.</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#556579] border-t border-[#dce5f0] pt-3">
            <span>Dữ liệu bị nhốt rời rạc ở 6 nhà cung cấp phần mềm khác nhau</span>
            <span className="font-mono font-bold text-rose-600">Dễ lệch số liệu · Trễ báo cáo</span>
          </div>
        </div>

        {/* DRAGGABLE VERTICAL HANDLE */}
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            setDragging(true);
          }}
          className="absolute top-0 bottom-0 z-20 w-0.5 bg-white shadow-[0_0_18px_rgba(11,19,43,0.45)]"
          style={{ left: `${splitPct}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white text-[#193c83] border-2 border-[#193c83] shadow-xl flex items-center justify-center hover:scale-105 transition-transform">
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Quick Preset Buttons underneath for effortless presenting */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#556579]">
        <span>Kéo thanh trượt ở giữa sang trái hoặc phải để so sánh trực tiếp</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSplitPct(85)}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#dce5f0] hover:border-rose-300 text-[11px] font-semibold text-rose-700 cursor-pointer"
          >
            Xem Trước đây
          </button>
          <button
            onClick={() => setSplitPct(50)}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#dce5f0] hover:border-[#193c83] text-[11px] font-semibold text-[#1d2d42] cursor-pointer"
          >
            50 / 50
          </button>
          <button
            onClick={() => setSplitPct(15)}
            className="px-2.5 py-1 rounded-lg bg-[#193c83] text-white text-[11px] font-semibold cursor-pointer"
          >
            Xem Sau RunIn.One
          </button>
        </div>
      </div>
    </div>
  );
};
