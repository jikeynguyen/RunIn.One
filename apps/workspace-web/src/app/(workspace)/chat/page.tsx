"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bot, CheckCircle2, FileDown, Loader2, MessageSquarePlus, PanelRight, Paperclip, Pencil, Send, Sparkles, X } from "lucide-react";
import * as D from "@radix-ui/react-dialog";
import { api, type Agent, type ChatArtifact, type ChatAttachmentItem, type ChatMsg, type ChatPlanStep, type ChatStep, type ChatThread, type CitationHit, type ChatDraft } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { WorkspaceCanvas } from "@/components/chat/workspace-canvas";
import { BorderBeam } from "@/components/magic/border-beam";
import { cn, fmtDate } from "@/lib/utils";

const STARTERS = [
  "Mô phỏng báo giá Kiosk Bạch Mai 680 triệu, chiết khấu 12%, biên lợi nhuận 14% theo COS-BOD-03",
  "Khách hàng nào đang có công nợ quá hạn cần thu hồi?",
  "Tôi có thể tra cứu những tài liệu nào trong Kho tri thức?",
  "Tạo đề nghị điều xe khảo sát trường An Linh sáng mai 8h, 4 người",
];

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <ChatInner />
    </Suspense>
  );
}

function ChatInner() {
  const { refresh: refreshSession } = useSession();
  const params = useSearchParams();
  const agents = useFetch<{ agents: Agent[] }>("/agents");
  const threads = useFetch<{ threads: ChatThread[] }>("/chat/threads");
  const [agentKey, setAgentKey] = useState(params.get("agent") || "sales_zalo");
  const [threadId, setThreadId] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState(params.get("prompt") || "");
  const [busy, setBusy] = useState(false);
  const [useKb, setUseKb] = useState(true);
  const [useData, setUseData] = useState(true);
  const [useAgenticos, setUseAgenticos] = useState(false);
  const aiPref = "local";
  const [attachments, setAttachments] = useState<ChatAttachmentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [list, setList] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState<ChatArtifact | null>(null);
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [isLg, setIsLg] = useState(true);
  const [err, setErr] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [msgs]);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLg(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [input]);

  const open = useCallback(async (id: number) => {
    const r = await api<{ thread: { id: number; agent_key: string }; messages: (ChatMsg & { steps: ChatStep[]; citations: CitationHit[]; draft: ChatDraft | null })[] }>(`/chat/threads/${id}/messages`);
    setThreadId(id);
    setAgentKey(r.thread.agent_key || agentKey);
    setMsgs(r.messages);
    setList(false);
  }, [agentKey]);

  const fresh = () => { setThreadId(null); setMsgs([]); setErr(""); setList(false); setAttachments([]); setActiveArtifact(null); setCanvasOpen(false); };

  async function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    setErr("");
    try {
      for (const f of files.slice(0, 3)) {
        const fd = new FormData();
        fd.append("file", f);
        const r = await fetch("/api/v1/chat/attachments", { method: "POST", body: fd, credentials: "include" });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.detail || `Không tải được ${f.name}`);
        }
        const item: ChatAttachmentItem = await r.json();
        setAttachments((prev) => [...prev, item]);
      }
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Không tải được tệp đính kèm");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const usedAttachments = [...attachments];
    setInput("");
    setAttachments([]);
    setErr("");
    setBusy(true);
    const aid = `a-${Date.now()}`;
    const displayMsg = usedAttachments.length
      ? `${q}\n\n📎 Đính kèm: ${usedAttachments.map((a) => a.filename).join(", ")}`
      : q;
    setMsgs((m) => [...m, { id: `u-${Date.now()}`, role: "user", content: displayMsg }, { id: aid, role: "assistant", content: "", steps: [], citations: [], streaming: true }]);
    try {
      const r = await fetch("/api/v1/chat/stream", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          thread_id: threadId,
          agent_key: agentKey,
          message: q,
          use_knowledge: useKb,
          use_enterprise_data: useData,
          use_agenticos: useAgenticos,
          ai_preference: aiPref,
          attachments: usedAttachments.map((a) => ({ filename: a.filename, extracted_text: a.extracted_text })),
        }),
      });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).detail || "Không kết nối được dịch vụ AI");
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let ev = "";
      const patch = (fn: (prev: ChatMsg) => ChatMsg) => setMsgs((ms) => ms.map((x) => (x.id === aid ? fn(x) : x)));
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        for (const line of buf.split("\n")) {
          if (line.startsWith("event:")) ev = line.slice(6).trim();
          else if (line.startsWith("data:")) {
            const data = JSON.parse(line.slice(5).trim());
            if (ev === "start" && data.thread_id) setThreadId(data.thread_id);
            else if (ev === "plan") {
              patch((x) => ({ ...x, plan: data.steps as ChatPlanStep[] }));
            } else if (ev === "artifact") {
              const art = data as ChatArtifact;
              patch((x) => ({ ...x, artifact: art }));
              setActiveArtifact(art);
              setCanvasOpen(true);
            } else if (ev === "step") {
              patch((x) => ({
                ...x,
                steps: data.state === "running"
                  ? [...(x.steps ?? []), { label: data.label }]
                  : [...(x.steps ?? []).filter((s) => !(s.label === data.label && !s.detail)), data],
              }));
            } else if (ev === "citations") patch((x) => ({ ...x, citations: data.citations }));
            else if (ev === "draft") {
              patch((x) => ({ ...x, draft: data }));
              void refreshSession();
            }
            else if (ev === "delta") patch((x) => ({ ...x, content: x.content + data.text }));
            else if (ev === "done") patch((x) => ({
              ...x, streaming: false, model_used: data.model_used,
              tokens: (data.prompt_tokens ?? 0) + (data.completion_tokens ?? 0),
              route_type: data.route_type, agenticos_run_id: data.agenticos_run_id,
              plan: x.plan?.map((ps) => ({ ...ps, status: ps.status === "running" ? "done" : ps.status })),
            }));
          }
        }
        buf = buf.slice(buf.lastIndexOf("\n") + 1);
      }
      await threads.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Lỗi gọi AI");
      setMsgs((ms) => ms.filter((x) => x.id !== aid));
    } finally {
      setBusy(false);
    }
  }

  function updateDraftInMsg(msgId: number | string, nextDraft: ChatDraft) {
    setMsgs((ms) => ms.map((x) => (x.id === msgId ? { ...x, draft: nextDraft } : x)));
  }

  const agentName = agents.data?.agents.find((a) => a.agent_key === agentKey)?.name ?? "Trợ lý doanh nghiệp";
  const threadList = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-3"><Button variant="outline" className="w-full" onClick={fresh}><MessageSquarePlus size={15} /> Trò chuyện mới</Button></div>
      <ul className="scroll-thin flex-1 space-y-0.5 overflow-y-auto p-2">
        {(threads.data?.threads ?? []).map((t) => (
          <li key={t.id}>
            <button onClick={() => void open(t.id)} className={cn("w-full rounded-md px-2.5 py-2 text-left text-sm hover:bg-slate-100", threadId === t.id && "bg-brand-50 text-brand")}>
              <span className="block truncate font-medium">{t.title}</span>
              <span className="text-2xs text-ink-muted">{fmtDate(t.updated_at)}</span>
            </button>
          </li>
        ))}
        {threads.data?.threads.length === 0 && <li className="px-2.5 py-4 text-center text-xs text-ink-muted">Chưa có lịch sử</li>}
      </ul>
    </div>
  );

  return (
    <div className="flex h-[calc(100dvh-3rem)] min-h-0 overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-white md:block">{threadList}</aside>
      <D.Root open={list} onOpenChange={setList}><SheetContent title="Lịch sử trò chuyện" side="left">{threadList}</SheetContent></D.Root>

      <section className="flex min-w-0 flex-1 flex-col min-h-0">
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-white px-4 py-2.5">
          <Button variant="outline" size="sm" className="md:hidden" onClick={() => setList(true)}>Lịch sử</Button>
          <select value={agentKey} onChange={(e) => setAgentKey(e.target.value)} aria-label="Chọn Agent" className="h-8 rounded-md border border-line bg-white px-2 text-sm font-medium">
            {(agents.data?.agents ?? []).map((a) => <option key={a.agent_key} value={a.agent_key}>{a.name}</option>)}
          </select>
          <Badge tone="green">100% AI Local (0đ)</Badge>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={useKb} onChange={(e) => setUseKb(e.target.checked)} /> Kho tri thức</label>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={useData} onChange={(e) => setUseData(e.target.checked)} /> Dữ liệu doanh nghiệp</label>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={useAgenticos} onChange={(e) => setUseAgenticos(e.target.checked)} /> Chạy qua AgenticOS</label>
          {activeArtifact && (
            <Button size="sm" variant="outline" className="ml-auto h-7 px-2.5 text-xs" onClick={() => setCanvasOpen((v) => !v)}>
              <PanelRight size={13} /> {canvasOpen ? "Ẩn Canvas" : "Mở Canvas"}
            </Button>
          )}
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          {msgs.length === 0 ? (
            <div className="mx-auto max-w-xl pt-6 text-center">
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand"><Bot size={22} /></span>
              <h1 className="mt-3 text-title font-semibold">{agentName}</h1>
              <p className="mt-1 text-sm text-ink-muted">Hỏi một lần hoặc đính kèm file PDF/Word/Excel/Ảnh. Phiếu nháp có thể sửa và xuất PDF ngay.</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => <button key={s} onClick={() => void send(s)} className="rounded-lg border border-line px-3 py-2.5 text-left text-sm hover:border-brand/40 hover:bg-brand-50/50">{s}</button>)}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              {msgs.map((m) => (
                <Bubble
                  key={m.id}
                  m={m}
                  onDraftUpdated={(d) => updateDraftInMsg(m.id, d)}
                  onOpenArtifact={(art) => { setActiveArtifact(art); setCanvasOpen(true); }}
                />
              ))}
              <div ref={bottom} />
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-line bg-white px-3 py-3 sm:px-6">
          {err && <p role="alert" className="mx-auto mb-2 max-w-3xl rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          {attachments.length > 0 && (
            <div className="mx-auto mb-2 flex max-w-3xl flex-wrap gap-1.5">
              {attachments.map((a) => (
                <span key={a.attachment_id} className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs text-brand-900">
                  <Paperclip size={11} />
                  <span className="max-w-[180px] truncate">{a.filename}</span>
                  <button type="button" onClick={() => setAttachments((p) => p.filter((x) => x.attachment_id !== a.attachment_id))} aria-label={`Bỏ ${a.filename}`}><X size={12} /></button>
                </span>
              ))}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="mx-auto flex max-w-3xl items-end gap-2">
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => void onPickFiles(e)}
            />
            <Button type="button" variant="outline" className="h-[42px] shrink-0" onClick={() => fileRef.current?.click()} disabled={uploading || busy} aria-label="Đính kèm tệp" title="Đính kèm PDF, Word, Excel, Ảnh">
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />}
            </Button>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
              rows={1}
              placeholder="Nhập câu hỏi hoặc yêu cầu lập phiếu… (Enter để gửi)"
              aria-label="Câu hỏi"
              className="max-h-[168px] min-h-[42px] w-full resize-none overflow-y-auto rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-5 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
            />
            <Button type="submit" className="h-[42px] shrink-0" disabled={busy || !input.trim()} aria-label="Gửi">{busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</Button>
          </form>
        </div>
      </section>

      {canvasOpen && activeArtifact && (
        <aside className="hidden lg:flex lg:w-[440px] xl:w-[480px] shrink-0 border-l border-line bg-slate-50/70 flex-col min-h-0">
          <WorkspaceCanvas
            artifact={activeArtifact}
            onClose={() => setCanvasOpen(false)}
            onSaved={() => void refreshSession()}
            onPrompt={(p) => void send(p)}
          />
        </aside>
      )}

      <D.Root open={canvasOpen && !!activeArtifact && !isLg} onOpenChange={setCanvasOpen}>
        <SheetContent title={activeArtifact?.title ?? "Canvas"} side="right" className="lg:hidden w-full max-w-md p-0">
          {activeArtifact && (
            <WorkspaceCanvas
              artifact={activeArtifact}
              onClose={() => setCanvasOpen(false)}
              onSaved={() => void refreshSession()}
              onPrompt={(p) => { setCanvasOpen(false); void send(p); }}
            />
          )}
        </SheetContent>
      </D.Root>
    </div>
  );
}

function Bubble({
  m,
  onDraftUpdated,
  onOpenArtifact,
}: {
  m: ChatMsg;
  onDraftUpdated: (d: ChatDraft) => void;
  onOpenArtifact: (a: ChatArtifact) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(m.draft?.title ?? "");
  const [editFields, setEditFields] = useState<{ label: string; value: string }[]>(m.draft?.form_fields ?? []);
  const [saving, setSaving] = useState(false);
  const [editErr, setEditErr] = useState("");

  useEffect(() => {
    if (m.draft) {
      setEditTitle(m.draft.title);
      setEditFields(m.draft.form_fields ?? []);
    }
  }, [m.draft]);

  async function saveDraftEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!m.draft?.request_id) return;
    setSaving(true);
    setEditErr("");
    try {
      await api(`/requests/${m.draft.request_id}`, {
        method: "PATCH",
        json: {
          title: editTitle,
          fields: { form_fields: editFields },
        },
      });
      onDraftUpdated({ ...m.draft, title: editTitle, form_fields: editFields });
      setEditing(false);
    } catch (ex) {
      setEditErr(ex instanceof Error ? ex.message : "Không lưu được thay đổi");
    } finally {
      setSaving(false);
    }
  }

  if (m.role === "user") {
    return <div className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-brand px-4 py-2 text-sm text-white">{m.content}</p></div>;
  }
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-brand"><Sparkles size={14} /></span>
      <div className="relative min-w-0 max-w-[92%] flex-1 overflow-hidden rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3">
        {m.streaming && <BorderBeam />}
        {m.plan && m.plan.length > 0 && (
          <div className="mb-2.5 rounded-md border border-slate-200 bg-slate-50/80 px-2.5 py-2 text-[11px]">
            <p className="font-semibold text-slate-700 mb-1">Kế hoạch thực thi của Agent:</p>
            <ul className="space-y-0.5">
              {m.plan.map((ps) => (
                <li key={ps.id} className="flex items-center gap-1.5 text-slate-600">
                  {ps.status === "done" ? (
                    <CheckCircle2 size={11} className="text-emerald-600 shrink-0" />
                  ) : ps.status === "skipped" ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 shrink-0" />
                  ) : (
                    <Loader2 size={11} className="animate-spin text-brand shrink-0" />
                  )}
                  <span>{ps.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {m.steps && m.steps.length > 0 && (
          <ul className="mb-2 space-y-1">
            {m.steps.map((s, i) => (
              <li key={i} className="flex items-center gap-1.5 text-xs text-ink-muted"><CheckCircle2 size={12} className="text-emerald-600" />{s.label}{s.detail ? ` · ${s.detail}` : ""}</li>
            ))}
          </ul>
        )}
        {m.streaming && !m.content && <p className="flex items-center gap-1.5 text-xs text-ink-muted"><Loader2 size={12} className="animate-spin" /> Đang xử lý…</p>}
        {m.content && <MarkdownContent text={m.content} citations={m.citations} />}
        {m.draft && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="green">Phiếu nháp · {m.draft.request_code}</Badge>
                <Badge tone={m.draft.status === "pending_approval" ? "amber" : "gray"}>
                  {m.draft.status === "pending_approval" ? "Chờ phê duyệt" : "Bản nháp"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {m.draft.request_id && !editing && (
                  <>
                    <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-brand">
                      <Pencil size={11} /> Sửa phiếu
                    </button>
                    <a href={`/api/v1/requests/${m.draft.request_id}/pdf`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
                      <FileDown size={12} /> PDF
                    </a>
                  </>
                )}
                <Link href={`/approvals?code=${encodeURIComponent(m.draft.request_code)}`} className="text-xs font-medium text-emerald-800 underline hover:text-emerald-950">
                  Mở trên Phê duyệt →
                </Link>
              </div>
            </div>

            {editing ? (
              <form onSubmit={(e) => void saveDraftEdit(e)} className="mt-2.5 space-y-2 rounded-md border border-emerald-200 bg-white p-2.5 text-xs">
                <div>
                  <span className="text-ink-muted">Tiêu đề phiếu</span>
                  <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="mt-0.5 h-8 text-xs" required />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {editFields.map((f, idx) => (
                    <div key={idx}>
                      <span className="text-ink-muted">{f.label}</span>
                      <Input
                        value={f.value}
                        onChange={(e) => setEditFields((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))}
                        className="mt-0.5 h-8 text-xs"
                      />
                    </div>
                  ))}
                </div>
                {editErr && <p className="text-red-700">{editErr}</p>}
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>Hủy</Button>
                  <Button type="submit" size="sm" disabled={saving}>{saving ? "Đang lưu…" : "Lưu phiếu"}</Button>
                </div>
              </form>
            ) : (
              <>
                <p className="mt-2 font-semibold text-slate-900">{m.draft.title}</p>
                {m.draft.form_fields && m.draft.form_fields.length > 0 && (
                  <dl className="mt-2 grid gap-x-4 gap-y-1.5 rounded-md border border-emerald-200/80 bg-white/90 px-3 py-2 text-xs sm:grid-cols-2">
                    {m.draft.form_fields.map((f, idx) => (
                      <div key={idx} className="min-w-0">
                        <dt className="text-ink-muted">{f.label}</dt>
                        <dd className="font-medium text-slate-800 break-words">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            )}

            {m.draft.exception && (
              <p className="mt-2 rounded bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                Ngoại lệ vượt ngưỡng · {m.draft.exception.code}
              </p>
            )}
          </div>
        )}
        {m.citations && m.citations.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {m.citations.slice(0, 4).map((c) => (
              <Link key={c.n} href={`/knowledge?doc=${c.document_id}`} className="max-w-full truncate rounded-md border border-line px-2 py-1 text-xs text-brand hover:bg-brand-50">
                [{c.n}] {c.document_title} · {c.section_title}
              </Link>
            ))}
          </div>
        )}
        {m.artifact && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => onOpenArtifact(m.artifact!)}
              className="inline-flex items-center gap-1.5 rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand hover:bg-brand-100"
            >
              <Sparkles size={12} /> Mở Canvas tương tác: {m.artifact.title}
            </button>
          </div>
        )}
        {!m.streaming && m.model_used && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-2xs text-ink-muted">
            <Badge>{m.model_used}</Badge>
            {m.route_type === "local" && <Badge tone="green">Local 0đ</Badge>}
            {m.route_type === "agenticos" && <Badge tone="green">AgenticOS</Badge>}
            <span>{m.tokens ? `${m.tokens} token` : "tra cứu trực tiếp, 0 token"}</span>
          </p>
        )}
      </div>
    </div>
  );
}
