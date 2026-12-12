import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  FolderOpen,
  Loader2,
  Lock,
  Search,
  Send,
  Upload,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { NexusIcon } from '../components/brand/BrandIcons';

interface KnowledgeDoc {
  id: string;
  name: string;
  category: string;
  size: string;
  pages: number;
  chunks: number;
  permission: 'Toàn công ty' | 'Đấu thầu & BGD' | 'Kế toán & BGD';
  hasScanOcr: boolean;
  updatedAt: string;
  sampleChunks: { id: string; page: string; excerpt: string }[];
}

const INITIAL_DOCS: KnowledgeDoc[] = [
  {
    id: 'doc-1',
    name: 'Ho_So_Nang_Luc_RunInOne_2026.pdf',
    category: 'Hồ sơ năng lực',
    size: '6.4 MB',
    pages: 42,
    chunks: 68,
    permission: 'Đấu thầu & BGD',
    hasScanOcr: true,
    updatedAt: '04/12/2026',
    sampleChunks: [
      {
        id: 'C-01',
        page: 'Trang 8',
        excerpt: 'Doanh thu bình quân 3 năm gần nhất đạt trên 52 tỷ VNĐ/năm, đáp ứng yêu cầu năng lực tài chính cho các gói thầu thương mại dưới 5 tỷ VNĐ.',
      },
      {
        id: 'C-02',
        page: 'Trang 19 (OCR Scan)',
        excerpt: 'Danh mục 14 hợp đồng tương tự đã nghiệm thu trong giai đoạn 2024–2026, bao gồm cung cấp thiết bị văn phòng, nguồn dự phòng và vật tư kỹ thuật.',
      },
    ],
  },
  {
    id: 'doc-2',
    name: 'Bo_Chung_Tu_CO_CQ_Nhom_Nguon_UPS.pdf',
    category: 'Chứng từ CO/CQ',
    size: '4.1 MB',
    pages: 26,
    chunks: 39,
    permission: 'Toàn công ty',
    hasScanOcr: true,
    updatedAt: '02/12/2026',
    sampleChunks: [
      {
        id: 'C-11',
        page: 'Trang 4 (OCR Scan)',
        excerpt: 'Chứng nhận xuất xứ (CO) & chất lượng (CQ) cho dòng Bộ lưu điện RIO-PW-2000X (2000VA True Online Sinewave), hiệu lực bảo hành 24 tháng.',
      },
      {
        id: 'C-12',
        page: 'Trang 14',
        excerpt: 'Tiêu chuẩn chống sét lan truyền IEC 61643 và chứng chỉ kiểm định an toàn điện cho dự án thương mại & nhà xưởng.',
      },
    ],
  },
  {
    id: 'doc-3',
    name: 'Quy_Dinh_Chiet_Khau_Va_Bien_Loi_Nhuan_B2B.docx',
    category: 'Chính sách nội bộ',
    size: '840 KB',
    pages: 12,
    chunks: 18,
    permission: 'Kế toán & BGD',
    hasScanOcr: false,
    updatedAt: '28/11/2026',
    sampleChunks: [
      {
        id: 'C-21',
        page: 'Mục 3.2',
        excerpt: 'Nhân viên Kinh doanh được chủ động chiết khấu tối đa 3%. Từ trên 3% đến 8% bắt buộc trình Ban Giám đốc phê duyệt (HITL) với điều kiện biên gộp tối thiểu ≥ 18%.',
      },
      {
        id: 'C-22',
        page: 'Mục 4.1',
        excerpt: 'Mọi đơn hàng B2B trên 100 triệu VNĐ phải được đối soát tự động eShop ↔ MISA AMIS trước khi phát hành hóa đơn điện tử.',
      },
    ],
  },
  {
    id: 'doc-4',
    name: 'Hop_Dong_Tuong_Tu_HD_2025_112_MienNam.pdf',
    category: 'Hợp đồng tương tự',
    size: '3.2 MB',
    pages: 18,
    chunks: 27,
    permission: 'Đấu thầu & BGD',
    hasScanOcr: true,
    updatedAt: '15/11/2026',
    sampleChunks: [
      {
        id: 'C-31',
        page: 'Trang 2 (OCR Scan)',
        excerpt: 'Giá trị hợp đồng: 1.450.000.000 VNĐ — Đã nghiệm thu bàn giao đúng hạn 100%, kèm biên bản thanh lý hợp đồng làm minh chứng dự thầu.',
      },
    ],
  },
];

const KB_PRESET_QA = [
  {
    q: 'Mức chiết khấu nào thì Kinh doanh phải trình Ban Giám đốc duyệt?',
    a: 'Theo **Quy_Dinh_Chiet_Khau_Va_Bien_Loi_Nhuan_B2B.docx (Mục 3.2)**: Nhân viên Kinh doanh được chủ động tối đa **3%**. Mức chiết khấu từ **trên 3% đến 8%** phải trình Ban Giám đốc phê duyệt (HITL) và phải đảm bảo **biên lợi nhuận gộp tối thiểu ≥ 18%** theo giá vốn MISA.',
    cite: 'Quy_Dinh_Chiet_Khau...docx • Mục 3.2',
  },
  {
    q: 'Công ty có hợp đồng tương tự nào trên 1 tỷ để đưa vào gói HSMT-2026-084 không?',
    a: 'Có. Hợp đồng **#HD-2025-112** (`Hop_Dong_Tuong_Tu_HD_2025_112_MienNam.pdf`, Trang 2) trị giá **1,45 tỷ VNĐ**, đã nghiệm thu bàn giao 100% và có sẵn biên bản thanh lý bản scan đã OCR.',
    cite: 'Hop_Dong_Tuong_Tu_HD_2025_112...pdf • Trang 2',
  },
];

export const KnowledgeBasePage: React.FC = () => {
  const { showToast } = useDemo();
  const [docs, setDocs] = useState<KnowledgeDoc[]>(INITIAL_DOCS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DOCS[0].id);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [qaMessages, setQaMessages] = useState<{ role: 'user' | 'ai'; text: string; cite?: string }[]>([
    {
      role: 'ai',
      text: 'Kho tài liệu đã lập chỉ mục 152 đoạn tri thức (kể cả trang PDF scan). Bạn có thể hỏi nhanh quy định chiết khấu, chứng từ CO/CQ hoặc hợp đồng tương tự.',
    },
  ]);
  const [question, setQuestion] = useState('');

  const selectedDoc = docs.find((d) => d.id === selectedId) || docs[0];
  const filteredDocs = docs.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.category.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSimulateUpload = () => {
    setUploading(true);
    setTimeout(() => {
      const newDoc: KnowledgeDoc = {
        id: `doc-${Date.now()}`,
        name: 'Bao_Gia_Nha_Cung_Cap_Q1_2027_Scan.pdf',
        category: 'Tài liệu mới tải lên',
        size: '2.8 MB',
        pages: 14,
        chunks: 22,
        permission: 'Đấu thầu & BGD',
        hasScanOcr: true,
        updatedAt: 'Vừa xong',
        sampleChunks: [
          {
            id: 'C-NEW-1',
            page: 'Trang 3 (OCR Scan)',
            excerpt: 'Bảng giá nhập dự kiến Q1/2027 cho nhóm thiết bị trình chiếu và tủ thép kỹ thuật, chiết khấu nhập lô ≥ 30 bộ giảm thêm 4%.',
          },
        ],
      };
      setDocs((prev) => [newDoc, ...prev]);
      setSelectedId(newDoc.id);
      setUploading(false);
      showToast('Đã OCR & lập chỉ mục xong tài liệu mới (14 trang → 22 chunks). AI đã có thể tra cứu ngay.');
    }, 1100);
  };

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion('');
    setQaMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'ai',
        text: `Đã tra cứu "${q}" trong ${docs.length} tài liệu nội bộ (${docs.reduce((s, d) => s + d.chunks, 0)} chunks). Tài liệu liên quan nhất là ${selectedDoc.name}: "${selectedDoc.sampleChunks[0]?.excerpt}"`,
        cite: `${selectedDoc.name} • ${selectedDoc.sampleChunks[0]?.page}`,
      },
    ]);
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <FolderOpen className="h-3 w-3" /> Knowledge Base • RAG + OCR bản scan
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1.5">Kho Tài liệu & Hồ sơ Năng lực (RAG)</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Tự động đọc cả PDF scan, tách đoạn tri thức (chunks) có phân quyền phòng ban để AI trả lời kèm trích dẫn trang gốc.
          </p>
        </div>

        <button
          onClick={handleSimulateUpload}
          disabled={uploading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shrink-0 self-start"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? 'Đang OCR & tách chunk...' : 'Tải lên & OCR tài liệu mới'}
        </button>
      </div>

      {/* Main 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Document List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-3.5 border-b border-slate-200">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tài liệu, CO/CQ, quy định..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {filteredDocs.map((doc) => {
              const active = doc.id === selectedDoc.id;
              return (
                <button
                  key={doc.id}
                  onClick={() => setSelectedId(doc.id)}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                    active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <FileText className={`h-4 w-4 shrink-0 mt-0.5 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 truncate">{doc.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {doc.category}
                        </span>
                        <span>{doc.pages} trang</span>
                        <span>• {doc.chunks} chunks</span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[10px]">
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Lock className="h-3 w-3" /> {doc.permission}
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="h-3 w-3" /> {doc.hasScanOcr ? 'OCR OK' : 'Indexed'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Chunk Inspector */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
          <div className="border-b border-slate-100 pb-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Kiểm tra đoạn tri thức (Chunk Viewer)
            </div>
            <div className="text-sm font-bold text-slate-900 mt-1 break-all">{selectedDoc.name}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {selectedDoc.size} • {selectedDoc.pages} trang • {selectedDoc.chunks} chunks • Quyền: {selectedDoc.permission}
            </div>
          </div>

          <div className="space-y-2.5">
            {selectedDoc.sampleChunks.map((ch) => (
              <div key={ch.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-mono font-bold text-slate-700">{ch.id}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-blue-700 font-semibold">
                    {ch.page}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{ch.excerpt}</p>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-800">
            Nhân viên chỉ hỏi được những tài liệu thuộc đúng phân quyền phòng ban của mình.
          </div>
        </div>

        {/* Right: Quick RAG Q&A */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col h-[480px]">
          <div className="p-3.5 border-b border-slate-200 flex items-center gap-2">
            <NexusIcon className="h-4 w-4 text-blue-700" />
            <div>
              <div className="text-xs font-bold text-slate-900">Hỏi đáp Kho tài liệu (Kèm trích dẫn)</div>
              <div className="text-[10px] text-slate-500">Trả lời trực tiếp từ file nội bộ RunIn One</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50/40">
            {qaMessages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[92%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0B132B] text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.cite && (
                    <div className="mt-1.5 pt-1 border-t border-slate-100 text-[10px] font-semibold text-blue-700">
                      Trích dẫn: {m.cite}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 py-2 border-t border-slate-100 flex flex-wrap gap-1.5">
            {KB_PRESET_QA.map((item) => (
              <button
                key={item.q}
                onClick={() =>
                  setQaMessages((prev) => [
                    ...prev,
                    { role: 'user', text: item.q },
                    { role: 'ai', text: item.a, cite: item.cite },
                  ])
                }
                className="text-[10.5px] px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer text-left"
              >
                {item.q}
              </button>
            ))}
          </div>

          <form onSubmit={handleAsk} className="p-3 border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Hỏi nhanh về hồ sơ năng lực, CO/CQ..."
              className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
