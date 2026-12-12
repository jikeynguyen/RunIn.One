import React, { useState } from 'react';
import { ArrowRight, Send, X } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import type { RoleId, TabId } from '../../types';
import { NexusIcon, RunInOneMark } from '../brand/BrandIcons';

interface CopilotMessage {
  role: 'user' | 'ai';
  text: string;
  sources?: string[];
  jump?: { label: string; tab?: TabId; role?: RoleId };
}

const QUICK_ASKS: {
  question: string;
  answer: string;
  sources: string[];
  jump: { label: string; tab?: TabId; role?: RoleId };
}[] = [
  {
    question: 'Tôi chưa hiểu rõ hệ thống này giúp ích gì nhất?',
    answer:
      'Nói ngắn gọn trong 1 câu: RunIn One giữ nguyên 6 phần mềm đang dùng, nhưng thêm 1 Trợ lý AI ở giữa để tự gom số liệu, tự đọc hồ sơ thầu (từ 1,5 ngày còn 20 phút), tự đối soát MISA và giúp Sếp duyệt + giao việc chỉ bằng 1 nút bấm.',
    sources: ['Toàn cảnh Giải pháp', 'Bảng tính ROI'],
    jump: { label: 'Xem luồng vận hành từng bước', tab: 'how-it-works' },
  },
  {
    question: 'Hôm nay có việc gì quan trọng cần Sếp duyệt?',
    answer:
      'Hiện có phiếu đề xuất chiết khấu đơn B2B (Công ty An Phát — biên gộp 21,4%) và hồ sơ đấu thầu HSMT-2026-084 (giá trị ~1,12 tỷ) đang chờ kiểm tra và phê duyệt.',
    sources: ['Trung tâm Phê duyệt HITL', 'MISA AMIS T12'],
    jump: { label: 'Mở màn hình Ban Giám đốc', role: 'ceo' },
  },
  {
    question: 'Mã hàng nào đang sắp hết kho cần lưu ý?',
    answer:
      'Trên eShop hiện có 2 mã dưới mức tồn tối thiểu: Tủ thép 5 tầng RIO-ST-502 (còn 16 / tối thiểu 25) và Cảm biến kho lạnh RIO-CL-320 (còn 8 / tối thiểu 15). Với gói thầu HSMT-2026-084, AI đã gợi ý đổi sang mã RIO-ST-508P đang sẵn 45 tủ.',
    sources: ['eShop Realtime Inventory', 'Master SKU 1.240'],
    jump: { label: 'Xem Kho 1.240 SKU', tab: 'catalog' },
  },
];

export const FloatingAiCopilot: React.FC = () => {
  const { setActiveRole, setActiveTab } = useDemo();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      role: 'ai',
      text: 'Xin chào! Tôi là Trợ lý AI của RunIn One. Bạn có thể hỏi bất kỳ câu nào về tồn kho, giá vốn MISA, gói thầu hoặc cách hệ thống hoạt động.',
      sources: ['Data Hub 6 hệ thống'],
    },
  ]);

  const replyWithDelay = (userText: string, aiMsg: CopilotMessage) => {
    setMessages((prev) => [...prev, { role: 'user', text: userText }]);
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [...prev, aiMsg]);
    }, 550);
  };

  const handleQuickAsk = (item: (typeof QUICK_ASKS)[number]) => {
    replyWithDelay(item.question, {
      role: 'ai',
      text: item.answer,
      sources: item.sources,
      jump: item.jump,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const q = input.trim();
    setInput('');
    replyWithDelay(q, {
      role: 'ai',
      text: `Tôi đã kiểm tra "${q}" trên 6 hệ thống đã kết nối (eShop, MISA AMIS, Đấu thầu, Zalo OA, OneOffice HRM, Kho tài liệu). Mọi số liệu đều được đồng bộ tự động và có trích dẫn nguồn rõ ràng để lãnh đạo kiểm chứng.`,
      sources: ['RunIn One Data Hub', 'On-Prem AI Guard'],
      jump: { label: 'Xem trạng thái 6 kết nối', tab: 'integration' },
    });
  };

  const handleJump = (jump: NonNullable<CopilotMessage['jump']>) => {
    if (jump.role) setActiveRole(jump.role);
    else if (jump.tab) setActiveTab(jump.tab);
    setOpen(false);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-[#0B132B] hover:bg-slate-900 text-white text-xs font-semibold shadow-lg ring-1 ring-white/15 hover:shadow-xl transition-all cursor-pointer"
        >
          <NexusIcon className="h-4 w-4 text-sky-400" />
          <span>Trợ lý RunIn One</span>
        </button>
      )}

      {/* Slide-over Copilot Panel */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[370px] max-w-[calc(100vw-2rem)] h-[520px] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#0B132B] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <RunInOneMark className="h-8 w-8 shrink-0" />
              <div>
                <div className="text-xs font-bold tracking-tight">Trợ lý RunIn One</div>
                <div className="text-[10px] text-slate-300">Kết nối 6 hệ thống • Dẫn chiếu nguồn thực</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              aria-label="Đóng trợ lý AI"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-2xs'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.sources && (
                    <div className="flex flex-wrap gap-1 mt-2 pt-1.5 border-t border-slate-100">
                      {m.sources.map((s) => (
                        <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.jump && (
                    <button
                      onClick={() => handleJump(m.jump!)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {m.jump.label} <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
                  AI đang tra cứu dữ liệu từ 6 hệ thống...
                </div>
              </div>
            )}
          </div>

          {/* Quick Asks */}
          <div className="px-3 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5">
            {QUICK_ASKS.map((q) => (
              <button
                key={q.question}
                onClick={() => handleQuickAsk(q)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer text-left"
              >
                {q.question}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-slate-200 bg-white flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi cho trợ lý AI..."
              className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
