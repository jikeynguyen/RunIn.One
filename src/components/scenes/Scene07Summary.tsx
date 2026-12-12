import React, { useState } from 'react';
import { ArrowRight, Clock, Loader2, Send, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { RunInOneFullLogo } from '../brand/BrandIcons';
import { QA_PRESETS } from '../../data/presentationScript';
import { useTicker } from './sceneKit';

interface QaAnswer {
  q: string;
  a: string;
  sources: string[];
}

const matchCustomQuestion = (q: string): QaAnswer => {
  const lower = q.toLowerCase();
  if (lower.includes('phương đông') || lower.includes('báo giá') || lower.includes('zalo')) {
    return { ...QA_PRESETS[0], q };
  }
  if (lower.includes('tồn') || lower.includes('kho') || lower.includes('hết') || lower.includes('sku')) {
    return { ...QA_PRESETS[1], q };
  }
  if (lower.includes('thầu') || lower.includes('hạn') || lower.includes('nộp')) {
    return { ...QA_PRESETS[2], q };
  }
  return {
    q,
    a: 'Hệ thống đã tra cứu trên 6 phần mềm đã kết nối (eShop, MISA AMIS, Zalo OA, Đấu thầu, OneOffice, Kho tài liệu). Dữ liệu mới nhất ghi nhận doanh thu B2B tháng 12 đạt 4,82 tỷ (+14% so với tháng trước), 100% đơn đã đối soát có chứng từ nguồn.',
    sources: ['MISA AMIS · Sổ tổng hợp T12', 'eShop · 184 đơn hàng', 'NocoBase · Nhật ký đồng bộ'],
  };
};

export const Scene07Summary: React.FC<{ step: number }> = ({ step }) => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<QaAnswer | null>(null);
  const [thinking, setThinking] = useState(false);

  const minutesSaved = useTicker(22, 900, step, step === 0);
  const hoursPerMonth = useTicker(310, 1000, step, step === 1);

  const ask = (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setQuestion('');
    setThinking(true);
    window.setTimeout(() => {
      setAnswer(matchCustomQuestion(clean));
      setThinking(false);
    }, 320);
  };

  if (step === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center max-w-[1120px] mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          <div className="ri-spring-pop bg-white rounded-3xl border border-[#f1d5cc] p-8 space-y-3">
            <div className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#b4533a]">Cách làm hiện tại</div>
            <div className="font-mono text-[64px] font-bold text-[#b4533a] leading-none">1,5 ngày</div>
            <p className="text-[18px] text-[#556579] leading-relaxed">
              3 người mở 6 phần mềm, 47 lần chép dán, dễ sót lời hứa Zalo và suýt nộp bảng giá lỗ 8,4 triệu.
            </p>
          </div>

          <div
            className="ri-spring-pop bg-[#193c83] text-white rounded-3xl p-8 space-y-3 shadow-[0_28px_60px_-24px_rgba(25,60,131,0.55)]"
            style={{ animationDelay: '160ms' }}
          >
            <div className="text-[13px] font-bold uppercase tracking-[0.14em] text-sky-300">Với RunIn.One</div>
            <div className="font-mono text-[64px] font-bold leading-none tabular-nums">{minutesSaved} phút</div>
            <p className="text-[18px] text-blue-100 leading-relaxed">
              Giữ nguyên cả 6 phần mềm cũ. AI tự gom dữ liệu, bắt 3 lỗi trước khi nộp, Giám đốc duyệt một chạm.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="h-full flex flex-col justify-center max-w-[1160px] mx-auto space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Clock,
              value: `${hoursPerMonth}+ giờ`,
              label: 'trả lại cho đội ngũ mỗi tháng',
              sub: 'Ước tính trên 40 lượt báo giá Zalo & 6 gói thầu/tháng',
            },
            {
              icon: TrendingUp,
              value: '+3,2%',
              label: 'biên lợi nhuận giữ được trên mỗi gói thầu',
              sub: 'Nhờ đối chiếu giá vốn MISA & gợi ý mã sẵn kho',
            },
            {
              icon: ShieldCheck,
              value: '0 phần mềm',
              label: 'phải bỏ đi hay đào tạo lại từ đầu',
              sub: 'Kết nối trực tiếp MISA, eShop, Zalo, OneOffice',
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="ri-spring-pop bg-white rounded-3xl border border-[#dce5f0] p-7 space-y-3 shadow-xs"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <span className="h-12 w-12 rounded-2xl bg-[#edf3fc] text-[#244ccb] flex items-center justify-center">
                  <Icon className="h-6 w-6" />
                </span>
                <div className="font-mono text-[46px] font-bold text-[#193c83] leading-none pt-1">{item.value}</div>
                <div className="text-[19px] font-bold text-[#1d2d42] leading-snug">{item.label}</div>
                <div className="text-[15px] text-[#556579]">{item.sub}</div>
              </div>
            );
          })}
        </div>

        <div className="ri-fade-up bg-white rounded-2xl border border-[#dce5f0] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <RunInOneFullLogo className="h-12 w-auto" />
            <div className="text-[16px] font-semibold text-[#1d2d42]">
              Lộ trình triển khai: 6 tuần bàn giao từng mốc · Chạy ổn định trên hạ tầng nội bộ doanh nghiệp
            </div>
          </div>
          <span className="text-[14px] font-mono font-bold text-[#244ccb]">NocoBase · MCP · pgvector</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-center max-w-[980px] mx-auto space-y-5">
      <div className="bg-white rounded-3xl border border-[#dce5f0] p-6 shadow-[0_20px_50px_-28px_rgba(25,60,131,0.3)] space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-bold text-[#193c83]">
          <Sparkles className="h-4 w-4 text-[#244ccb]" />
          Hỏi trực tiếp dữ liệu doanh nghiệp (mọi câu trả lời đều kèm nguồn)
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(question);
          }}
          className="flex items-center gap-2.5 bg-[#f5f7fb] rounded-2xl border border-[#dce5f0] focus-within:border-[#244ccb] focus-within:bg-white p-2 pl-4 transition-colors"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Nhập câu hỏi bất kỳ của khách hàng..."
            className="flex-1 bg-transparent text-[17px] text-[#1d2d42] placeholder:text-[#8da5c4] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!question.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#193c83] hover:bg-[#14316b] disabled:opacity-40 text-white text-[15px] font-bold cursor-pointer"
          >
            <span>Hỏi AI</span>
            <Send className="h-4 w-4" />
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {QA_PRESETS.map((p) => (
            <button
              key={p.q}
              type="button"
              onClick={() => ask(p.q)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f5f8ff] hover:bg-[#e8f0ff] border border-[#d6e4fb] text-[14px] font-medium text-[#193c83] cursor-pointer transition-colors"
            >
              <span>{p.q}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {thinking && (
        <div className="ri-fade-up bg-white rounded-3xl border border-[#dce5f0] p-6 flex items-center gap-3 text-[16px] text-[#556579]">
          <Loader2 className="h-5 w-5 text-[#244ccb] animate-spin" />
          <span>Đang tra cứu trên 6 phần mềm đã kết nối…</span>
        </div>
      )}

      {!thinking && answer && (
        <div key={answer.q} className="ri-spring-pop bg-white rounded-3xl border border-[#c8dcfb] p-6 space-y-3 shadow-xs">
          <div className="text-[14px] font-semibold text-[#556579]">Câu hỏi: “{answer.q}”</div>
          <p className="text-[19px] text-[#1d2d42] leading-relaxed font-medium">{answer.a}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {answer.sources.map((s) => (
              <span
                key={s}
                className="px-3 py-1 rounded-lg bg-[#edf3fc] text-[#193c83] text-[13px] font-semibold"
              >
                Nguồn: {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
