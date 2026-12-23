"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Download, FileText, Files, Loader2, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { api, LEVEL_LABEL } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { vnd } from "@/lib/utils";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";

interface DocsHub {
  documents: { id: number; title: string; issuer: string; version: string; effective_date: string; security_level: string }[];
  records: { code: string; title: string; kind: string; status: string; version: number }[];
  quotes: { id: number; quote_code: string; title: string; grand_total_vnd: number; status: string }[];
}

interface MemoryItem { id: number; title: string; content: string; project_code: string; scope: string }

export default function DocsPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <DocsInner />
    </Suspense>
  );
}

function DocsInner() {
  const params = useSearchParams();
  const subTab = params.get("tab") || "studio";
  const { data, loading, reload } = useFetch<DocsHub>("/docs");
  const mem = useFetch<{ items: MemoryItem[] }>("/ai-memory");

  // Editor states
  const [docType, setDocType] = useState("Quy trình / Hướng dẫn");
  const [title, setTitle] = useState("");
  const [context, setContext] = useState("");
  const [content, setContent] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const [previewDoc, setPreviewDoc] = useState(false);

  // Search studio
  const [q, setQ] = useState("");

  // Personal note
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  async function aiDraft() {
    if (!title.trim()) return;
    setAiBusy(true);
    setMsg("");
    try {
      const r = await api<{ title: string; content: string }>("/docs/ai-draft", {
        method: "POST",
        json: { doc_type: docType, topic: title, context },
      });
      setContent(r.content);
    } finally {
      setAiBusy(false);
    }
  }

  async function saveToKnowledge(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaveBusy(true);
    setMsg("");
    try {
      await api("/docs/notes", {
        method: "POST",
        json: { title, content, doc_type: docType, save_to_knowledge: true },
      });
      setMsg(`Đã lưu "${title}" vào Kho tri thức và đánh chỉ mục xong!`);
      await reload();
    } finally {
      setSaveBusy(false);
    }
  }

  function downloadMd() {
    const blob = new Blob([`# ${title || "Tai-lieu"}\n\n${content}`], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(title || "tai-lieu").slice(0, 40)}.md`;
    a.click();
  }

  async function addPersonalNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) return;
    await api("/ai-memory", { method: "POST", json: { title: noteTitle, content: noteBody, scope: "personal" } });
    setNoteTitle("");
    setNoteBody("");
    await mem.reload();
  }

  async function delNote(id: number) {
    await api(`/ai-memory/${id}`, { method: "DELETE" });
    await mem.reload();
  }

  const docs = (data?.documents ?? []).filter((d) => !q.trim() || `${d.title} ${d.issuer}`.toLowerCase().includes(q.trim().toLowerCase()));
  const quotes = (data?.quotes ?? []).filter((x) => !q.trim() || `${x.quote_code} ${x.title}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Tài liệu &amp; Ghi chú</h1>
          <p className="page-sub">Soạn thảo văn bản cùng AI, tra cứu Kho tri thức, tải PDF báo giá và lưu sổ tay cá nhân.</p>
        </div>
        <Link href="/knowledge" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Mở Kho tri thức →</Link>
      </div>

      <SubNavBar
        defaultTab="studio"
        tabs={[
          { id: "create", label: "Soạn thảo" },
          { id: "studio", label: "Xử lý tài liệu" },
          { id: "personal", label: "Sổ tay cá nhân" },
        ]}
      />

      {subTab === "create" && (
        <Card className="p-5 space-y-3">
          {msg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}
          <form onSubmit={(e) => void saveToKnowledge(e)} className="space-y-3 text-sm">
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <Label>Loại văn bản</Label>
                <Select value={docType} onChange={(e) => setDocType(e.target.value)}>
                  <option>Quy trình / Hướng dẫn</option>
                  <option>Thông báo nội bộ</option>
                  <option>Biên bản làm việc</option>
                  <option>Đề xuất dự án</option>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label>Tiêu đề văn bản *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Quy trình bàn giao và nghiệm thu Kiosk tự động" required />
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[220px]">
                <Label>Gợi ý ngữ cảnh cho AI (tùy chọn)</Label>
                <Input value={context} onChange={(e) => setContext(e.target.value)} placeholder="VD: Áp dụng cho phòng Kinh doanh và Kỹ thuật, bảo hành 24 tháng" />
              </div>
              <Button type="button" variant="soft" disabled={aiBusy || !title.trim()} onClick={() => void aiDraft()}>
                {aiBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {aiBusy ? "AI đang viết..." : "AI viết nháp"}
              </Button>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <Label>Nội dung văn bản (Markdown / Văn bản)</Label>
                <div className="flex items-center gap-1 rounded border border-line bg-slate-50 p-0.5 text-xs">
                  <button type="button" onClick={() => setPreviewDoc(false)} className={`rounded px-2 py-0.5 ${!previewDoc ? "bg-white font-medium text-brand shadow-xs" : "text-ink-muted"}`}>Chỉnh sửa</button>
                  <button type="button" onClick={() => setPreviewDoc(true)} className={`rounded px-2 py-0.5 ${previewDoc ? "bg-white font-medium text-brand shadow-xs" : "text-ink-muted"}`}>Xem trước</button>
                </div>
              </div>
              {previewDoc ? (
                <div className="min-h-[240px] rounded-md border border-line bg-slate-50/40 p-4">
                  {content.trim() ? <MarkdownContent text={content} /> : <p className="text-xs text-ink-muted">Chưa có nội dung để xem trước.</p>}
                </div>
              ) : (
                <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[240px] font-mono text-xs" placeholder="Nhập nội dung hoặc bấm 'AI viết nháp' để khởi tạo..." required />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button type="button" variant="outline" disabled={!content.trim()} onClick={downloadMd}><Download size={14} /> Tải .md</Button>
              <Button type="submit" disabled={saveBusy || !title.trim() || !content.trim()}>
                {saveBusy && <Loader2 size={14} className="animate-spin" />} Lưu vào Kho tri thức
              </Button>
            </div>
          </form>
        </Card>
      )}

      {subTab === "studio" && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tài liệu, báo giá..." className="h-8 pl-7 text-xs" />
          </div>
          {loading && <p className="text-sm text-ink-muted">Đang tải tài liệu…</p>}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Tài liệu quy chế &amp; dự án</CardTitle><Badge tone="blue">{docs.length}</Badge></CardHeader>
              <ul className="divide-y divide-line">
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <Link href={`/knowledge?doc=${d.id}`} className="block truncate font-medium text-ink hover:text-brand">{d.title}</Link>
                      <p className="text-xs text-ink-muted">{d.issuer} · hiệu lực {d.effective_date} · {d.version}</p>
                    </div>
                    <Badge tone="gray">{LEVEL_LABEL[d.security_level] ?? d.security_level}</Badge>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader><CardTitle>Báo giá &amp; Phiếu nghiệp vụ gần đây</CardTitle><Files size={15} className="text-slate-400" /></CardHeader>
              <ul className="divide-y divide-line">
                {quotes.map((x) => (
                  <li key={`q-${x.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{x.title}</p>
                      <p className="text-xs text-ink-muted">{x.quote_code} · {vnd(x.grand_total_vnd)}</p>
                    </div>
                    <a href={`/api/v1/quotes/${x.id}/pdf`} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-medium text-brand hover:underline">Tải PDF</a>
                  </li>
                ))}
                {(data?.records ?? []).map((r) => (
                  <li key={r.code} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="flex min-w-0 items-center gap-2"><FileText size={14} className="shrink-0 text-slate-400" /><span className="truncate">{r.title}</span></div>
                    <Link href={`/approvals?code=${encodeURIComponent(r.code)}`}><Badge tone="gray">{r.code}</Badge></Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {subTab === "personal" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="p-4 lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5"><BookOpen size={15} className="text-brand" /> Thêm ghi chú cá nhân</h2>
            <form onSubmit={(e) => void addPersonalNote(e)} className="space-y-2.5 text-sm">
              <Input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Tiêu đề ghi chú..." required />
              <Textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Nội dung ghi chú công việc hoặc nhắc nhớ..." className="min-h-[110px]" required />
              <Button type="submit" className="w-full"><Plus size={14} /> Lưu ghi chú</Button>
            </form>
          </Card>
          <Card className="divide-y divide-line lg:col-span-7">
            <div className="px-4 py-3 text-xs font-semibold text-ink-muted">Sổ tay đã lưu ({mem.data?.items?.length ?? 0})</div>
            {(mem.data?.items ?? []).map((it) => (
              <div key={it.id} className="flex items-start justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="text-sm font-semibold">{it.title}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-600">{it.content}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => void delNote(it.id)} aria-label="Xóa ghi chú"><Trash2 size={13} /></Button>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
