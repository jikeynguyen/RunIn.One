"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bot, CheckCircle2, Loader2, MessageSquarePlus, Send, Sparkles } from "lucide-react";
import * as D from "@radix-ui/react-dialog";
import { api, type Agent, type ChatMsg, type ChatStep, type ChatThread, type CitationHit, type ChatDraft } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { BorderBeam } from "@/components/magic/border-beam";
import { cn, fmtDate } from "@/lib/utils";

const STARTERS = [
  "Mức chi khách sạn tối đa theo quy chế là bao nhiêu?",
  "Khách hàng nào đang có báo giá mở?",
  "Điều kiện duyệt báo giá là gì?",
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
  const [list, setList] = useState(false);
  const [err, setErr] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [msgs]);

  const open = useCallback(async (id: number) => {
    const r = await api<{ thread: { id: number; agent_key: string }; messages: (ChatMsg & { steps: ChatStep[]; citations: CitationHit[]; draft: ChatDraft | null })[] }>(`/chat/threads/${id}/messages`);
    setThreadId(id);
    setAgentKey(r.thread.agent_key || agentKey);
    setMsgs(r.messages);
    setList(false);
  }, [agentKey]);

  const fresh = () => { setThreadId(null); setMsgs([]); setErr(""); setList(false); };

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setErr("");
    setBusy(true);
    const mid = "a-" + Date.now();
    setMsgs((m) => [...m, { id: "u-" + Date.now(), role: "user", content: q }, { id: mid, role: "assistant", content: "", steps: [], citations: [], streaming: true }]);
    const patch = (fn: (m: ChatMsg) => ChatMsg) => setMsgs((all) => all.map((m) => (m.id === mid ? fn(m) : m)));
    try {
      const res = await fetch("/api/v1/chat/stream", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thread_id: threadId, agent_key: agentKey, message: q, use_knowledge: useKb, use_enterprise_data: useData, use_agenticos: useAgenticos }),
      });
      if (!res.ok || !res.body) {
        let detail = "Không gửi được câu hỏi";
        try { detail = (await res.json()).detail ?? detail; } catch {}
        throw new Error(detail);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const blocks = buf.split("\n\n");
        buf = blocks.pop() ?? "";
        for (const b of blocks) {
          const [e, d] = b.split("\n");
          if (!d) continue;
          const ev = e.slice(7);
          const data = JSON.parse(d.slice(6));
          if (ev === "start") setThreadId(data.thread_id);
          else if (ev === "step" && data.state !== "running") patch((m) => ({ ...m, steps: [...(m.steps ?? []), { label: data.label, detail: data.detail }] }));
          else if (ev === "citations") patch((m) => ({ ...m, citations: data.citations }));
          else if (ev === "delta") patch((m) => ({ ...m, content: m.content + data.text }));
          else if (ev === "draft") patch((m) => ({ ...m, draft: data }));
          else if (ev === "done") patch((m) => ({ ...m, streaming: false, model_used: data.model_used, tokens: data.prompt_tokens + data.completion_tokens, route_type: data.route_type, agenticos_run_id: data.agenticos_run_id }));
        }
      }
      await threads.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Có lỗi xảy ra");
      setMsgs((all) => all.filter((m) => m.id !== mid));
    } finally {
      setBusy(false);
      patch((m) => ({ ...m, streaming: false }));
    }
  }

  const agentName = agents.data?.agents.find((a) => a.agent_key === agentKey)?.name ?? "Agent";
  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-3 pr-12 md:pr-3"><Button variant="outline" className="w-full" onClick={fresh}><MessageSquarePlus size={15} /> Trò chuyện mới</Button></div>
      <ul className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {threads.data?.threads.map((t) => (
          <li key={t.id}>
            <button onClick={() => void open(t.id)} className={cn("w-full rounded-md px-3 py-2 text-left hover:bg-slate-100", threadId === t.id && "bg-brand-50")}>
              <span className="block truncate text-sm">{t.title || "Cuộc trò chuyện"}</span>
              <span className="text-2xs text-ink-muted">{fmtDate(t.updated_at)}</span>
            </button>
          </li>
        ))}
        {threads.data && threads.data.threads.length === 0 && <li className="px-3 py-4 text-xs text-ink-muted">Chưa có cuộc trò chuyện nào.</li>}
      </ul>
    </div>
  );

  return (
    <div className="absolute inset-0 flex min-h-0">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-sidebar md:block">{sidebar}</aside>
      <D.Root open={list} onOpenChange={setList}>
        <SheetContent side="left" title="Cuộc trò chuyện" className="bg-sidebar md:hidden">{sidebar}</SheetContent>
      </D.Root>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Button variant="outline" size="sm" className="md:hidden" onClick={() => setList(true)}>Lịch sử</Button>
          <select value={agentKey} onChange={(e) => { setAgentKey(e.target.value); fresh(); }} aria-label="Chọn Agent" className="h-8 max-w-[180px] rounded-md border border-line bg-white px-2 text-xs">
            {agents.data?.agents.filter((a) => a.enabled).map((a) => <option key={a.agent_key} value={a.agent_key}>{a.name}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={useKb} onChange={(e) => setUseKb(e.target.checked)} /> Kho tri thức</label>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={useData} onChange={(e) => setUseData(e.target.checked)} /> Dữ liệu doanh nghiệp</label>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={useAgenticos} onChange={(e) => setUseAgenticos(e.target.checked)} /> Chạy qua AgenticOS</label>
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          {msgs.length === 0 ? (
            <div className="mx-auto max-w-xl pt-6 text-center">
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand"><Bot size={22} /></span>
              <h1 className="mt-3 text-title font-semibold">{agentName}</h1>
              <p className="mt-1 text-sm text-ink-muted">Hỏi một lần. Câu trả lời dẫn nguồn, việc gửi ra ngoài luôn cần người duyệt.</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => <button key={s} onClick={() => void send(s)} className="rounded-lg border border-line px-3 py-2.5 text-left text-sm hover:border-brand/40 hover:bg-brand-50/50">{s}</button>)}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              {msgs.map((m) => <Bubble key={m.id} m={m} />)}
              <div ref={bottom} />
            </div>
          )}
        </div>

        <div className="border-t border-line bg-white px-3 py-3 sm:px-6">
          {err && <p role="alert" className="mx-auto mb-2 max-w-3xl rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
              rows={1}
              placeholder="Nhập câu hỏi… (Enter để gửi, Shift+Enter xuống dòng)"
              aria-label="Câu hỏi"
              className="max-h-32 min-h-9 w-full resize-none rounded-md border border-line px-3 py-2 text-sm focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
            />
            <Button type="submit" disabled={busy || !input.trim()} aria-label="Gửi">{busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</Button>
          </form>
        </div>
      </section>
    </div>
  );
}

function Bubble({ m }: { m: ChatMsg }) {
  if (m.role === "user") {
    return <div className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-brand px-4 py-2 text-sm text-white">{m.content}</p></div>;
  }
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-brand"><Sparkles size={14} /></span>
      <div className="relative min-w-0 max-w-[92%] flex-1 overflow-hidden rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3">
        {m.streaming && <BorderBeam />}
        {m.steps && m.steps.length > 0 && (
          <ul className="mb-2 space-y-1">
            {m.steps.map((s, i) => (
              <li key={i} className="flex items-center gap-1.5 text-xs text-ink-muted"><CheckCircle2 size={12} className="text-emerald-600" />{s.label}{s.detail ? ` · ${s.detail}` : ""}</li>
            ))}
          </ul>
        )}
        {m.streaming && !m.content && <p className="flex items-center gap-1.5 text-xs text-ink-muted"><Loader2 size={12} className="animate-spin" /> Đang xử lý…</p>}
        {m.content && <p className="whitespace-pre-wrap text-sm">{m.content}</p>}
        {m.draft && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="green">Phiếu nháp · {m.draft.request_code}</Badge>
                <Badge tone={m.draft.status === "pending_approval" ? "amber" : "gray"}>
                  {m.draft.status === "pending_approval" ? "Chờ phê duyệt" : "Bản nháp"}
                </Badge>
              </div>
              <Link href={`/approvals?code=${encodeURIComponent(m.draft.request_code)}`} className="text-xs font-medium text-emerald-800 underline hover:text-emerald-950">
                Mở phiếu trên Phê duyệt →
              </Link>
            </div>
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
        {!m.streaming && m.model_used && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-2xs text-ink-muted">
            <Badge>{m.model_used}</Badge>
            {m.route_type === "agenticos" && <Badge tone="green">AgenticOS</Badge>}
            <span>{m.tokens ? `${m.tokens} token` : "tra cứu trực tiếp, 0 token"}</span>
          </p>
        )}
      </div>
    </div>
  );
}
