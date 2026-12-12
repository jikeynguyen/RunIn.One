import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  Package,
  Send,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { formatVnd } from '../data/mockData';

export const SalesZaloWorkspace: React.FC = () => {
  const { zaloThreads, sendZaloAiReply, createZaloDraftOrder, tasks, updateTaskStatus } = useDemo();
  const [selectedThreadId, setSelectedThreadId] = useState(zaloThreads[0].id);

  const thread = zaloThreads.find((t) => t.id === selectedThreadId) || zaloThreads[0];
  const salesTasks = tasks.filter((t) => t.assigneeRole === 'sales');
  const alreadyReplied = thread.messages.some((m) => m.sender === 'staff');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Không gian Kinh doanh & CSKH (Zalo OA Copilot)</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Nhân viên trả lời khách Zalo OA nhanh với AI tự tra cứu tồn kho eShop / giá B2B MISA và nhận việc trực tiếp từ
          Ban Giám đốc.
        </p>
      </div>

      {/* Tasks assigned to Sales (shows live task from CEO approval!) */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-emerald-600" />
            Công việc phòng Kinh doanh ({salesTasks.length})
          </h2>
          <span className="text-xs text-slate-500">Đồng bộ trực tiếp lên Dashboard Ban Giám đốc</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {salesTasks.map((t) => (
            <div
              key={t.id}
              className={`p-3.5 rounded-xl border ${
                t.isNewFromApproval
                  ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-200'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-xs text-slate-900">
                  {t.isNewFromApproval && (
                    <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">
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
                <div className="flex gap-1.5">
                  {t.status !== 'done' ? (
                    <button
                      onClick={() => updateTaskStatus(t.id, 'done')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Đánh dấu hoàn thành
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đã hoàn thành
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Zalo OA + AI Copilot Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Thread List */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-3.5 border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-blue-600" />
            Hộp thư Zalo OA (Official API)
          </div>
          <div className="divide-y divide-slate-100">
            {zaloThreads.map((th) => (
              <button
                key={th.id}
                onClick={() => setSelectedThreadId(th.id)}
                className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                  th.id === thread.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{th.customerName}</span>
                  {th.unread && <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{th.company}</div>
                <span className="inline-block mt-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                  {th.tag}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 flex flex-col shadow-xs min-h-[380px]">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900">{thread.customerName}</div>
              <div className="text-[11px] text-slate-500">{thread.company} • Kênh Zalo OA</div>
            </div>
            {thread.draftOrderCreated && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Đã tạo đơn nháp eShop
              </span>
            )}
          </div>

          <div className="flex-1 p-4 space-y-3 bg-slate-50/50">
            {thread.messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'staff' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === 'staff'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  <div>{m.text}</div>
                  <div
                    className={`text-[10px] mt-1 ${
                      m.sender === 'staff' ? 'text-blue-100 text-right' : 'text-slate-400'
                    }`}
                  >
                    {m.time}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-slate-200 bg-white flex flex-wrap gap-2">
            <button
              onClick={() => sendZaloAiReply(thread.id)}
              disabled={alreadyReplied}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                alreadyReplied
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-[#1B365D] hover:bg-blue-950 text-white'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              {alreadyReplied ? 'Đã gửi phản hồi AI' : 'Gửi câu trả lời AI đề xuất'}
            </button>

            <button
              onClick={() => createZaloDraftOrder(thread.id)}
              disabled={thread.draftOrderCreated}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                thread.draftOrderCreated
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              {thread.draftOrderCreated ? 'Đã đẩy đơn nháp eShop' : 'Tạo đơn nháp eShop'}
            </button>
          </div>
        </div>

        {/* AI Copilot Side Panel */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-indigo-200/80 p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">AI Copilot Tra cứu 1.240 SKU</div>
              <div className="text-[11px] text-slate-500">Tự động nhận diện mã hàng từ tin nhắn Zalo</div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-indigo-700">{thread.aiSuggestion.sku}</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <Package className="h-3.5 w-3.5" /> Sẵn {thread.aiSuggestion.stock}
              </span>
            </div>
            <div className="font-semibold text-slate-900">{thread.aiSuggestion.productName}</div>
            <div className="text-slate-600">
              Đơn giá B2B: <strong className="text-[#1B365D]">{formatVnd(thread.aiSuggestion.unitPrice)}</strong>
            </div>
            <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-200">
              {thread.aiSuggestion.sourceNote}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
              <Bot className="h-3.5 w-3.5 text-indigo-600" />
              Bản nháp trả lời khách (nhân viên duyệt trước khi gửi):
            </div>
            <div className="p-3 rounded-lg bg-indigo-50/50 border border-indigo-100 text-xs text-slate-700 leading-relaxed">
              {thread.aiSuggestion.replyDraft}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
