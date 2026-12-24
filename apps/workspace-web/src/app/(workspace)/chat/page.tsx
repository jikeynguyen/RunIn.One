"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2, ExternalLink, FileDown, Globe, Loader2, MessageSquarePlus, PanelRight,
  Pencil, SlidersHorizontal, Sparkles, Target, Users,
} from "lucide-react";
import * as D from "@radix-ui/react-dialog";
import {
  api, type Agent, type ChatAgentCard, type ChatArtifact, type ChatAttachmentItem,
  type ChatDraft, type ChatExportFile, type ChatMsg, type ChatPlanStep, type ChatStep, type ChatTeamMember,
  type ChatThread, type CitationHit,
} from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { WorkspaceCanvas } from "@/components/chat/workspace-canvas";
import { AgentComposer } from "@/components/chat/agent-composer";
import { AgentFaceAvatar, AgentTagPill, getAgentColorStyle } from "@/components/chat/agent-badge";
import { ExportActionMenu, ExportFileCards } from "@/components/chat/export-file-cards";
import { GoalPlannerDialog } from "@/components/chat/goal-planner-dialog";
import { BorderBeam } from "@/components/magic/border-beam";
import { cn, fmtDate } from "@/lib/utils";

const QUICK_CHIPS = [
  {
    label: "Tóm tắt hôm nay",
    prompt: "Tóm tắt công việc ưu tiên, hồ sơ chờ duyệt và lịch họp quan trọng hôm nay",
    agents: ["hr_admin"],
  },
  {
    label: "Mô phỏng báo giá COS-BOD-03",
    prompt: "Mô phỏng báo giá Kiosk Bạch Mai 680 triệu, chiết khấu 12%, biên lợi nhuận 14% theo COS-BOD-03",
    agents: ["sales_zalo", "finance_misa"],
  },
  {
    label: "Kiểm tra công nợ quá hạn",
    prompt: "Khách hàng nào đang có công nợ quá hạn cần thu hồi?",
    agents: ["finance_misa"],
  },
  {
    label: "Điểm mới Luật Đấu thầu (Tìm web)",
    prompt: "Luật Đấu thầu mới nhất có điểm gì đáng chú ý cho doanh nghiệp?",
    agents: ["tender_docs"],
  },
];

const MULTI_AGENT_SAMPLES = [
  {
    title: "Giao chung một yêu cầu",
    badge: "3 Agent cùng xử lý",
    desc: "Nhiều Agent cùng xem một yêu cầu và đối chiếu chéo tồn kho, công nợ, báo giá.",
    agentKeys: ["stock", "finance_misa", "sales_zalo"],
    prompt: "Rà soát báo giá 10 bộ robot STEM ST-01 cho THCS Sao Khuê, kiểm tra tồn kho và công nợ quá hạn trước khi trình duyệt",
  },
  {
    title: "Chia việc cho từng Agent",
    badge: "@Kho · @TaiChinh · @Sales",
    desc: "Gán rõ từng phần việc bằng @tag trong cùng một tin nhắn để tổng hợp đầu ra.",
    agentKeys: ["stock", "finance_misa", "sales_zalo"],
    prompt: "@Kho kiểm tra tồn kho 10 bộ robot STEM ST-01.\n@TaiChinh kiểm tra công nợ quá hạn THCS Sao Khuê & tính VAT.\n@Sales lập báo giá nháp trình Trưởng phòng duyệt.",
  },
];

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <ChatInner />
    </Suspense>
  );
}

function ChatInner() {
  const { me, refresh: refreshSession } = useSession();
  const params = useSearchParams();
  const agents = useFetch<{ agents: Agent[] }>("/agents");
  const threads = useFetch<{ threads: ChatThread[] }>("/chat/threads");
  const initialAgent = params.get("agent") || "sales_zalo";
  const [agentKey, setAgentKey] = useState(initialAgent);
  const [selectedAgentKeys, setSelectedAgentKeys] = useState<string[]>(
    params.get("agent") ? [params.get("agent")!] : []
  );
  const [threadId, setThreadId] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState(params.get("prompt") || "");
  const [busy, setBusy] = useState(false);
  const [useKb, setUseKb] = useState(true);
  const [useData, setUseData] = useState(true);
  const [useWeb, setUseWeb] = useState(true);
  const [useAgenticos, setUseAgenticos] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const aiPref = "local";
  const [attachments, setAttachments] = useState<ChatAttachmentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [list, setList] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState<ChatArtifact | null>(null);
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [isLg, setIsLg] = useState(true);
  const [err, setErr] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [msgs]);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLg(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const toggleAgentKey = useCallback((key: string) => {
    setSelectedAgentKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      if (next.length > 0 && !next.includes(agentKey)) {
        setAgentKey(next[0]);
      }
      return next;
    });
  }, [agentKey]);

  const open = useCallback(async (id: number) => {
    const r = await api<{ thread: { id: number; agent_key: string }; messages: (ChatMsg & { steps: ChatStep[]; citations: CitationHit[]; draft: ChatDraft | null })[] }>(`/chat/threads/${id}/messages`);
    setThreadId(id);
    setAgentKey(r.thread.agent_key || agentKey);
    setMsgs(r.messages);
    setList(false);
  }, [agentKey]);

  const fresh = () => {
    setThreadId(null);
    setMsgs([]);
    setErr("");
    setList(false);
    setAttachments([]);
    setActiveArtifact(null);
    setCanvasOpen(false);
    setSelectedAgentKeys([]);
  };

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

  async function send(text: string, overrideAgentKeys?: string[]) {
    const q = text.trim();
    if (!q || busy) return;
    const usedAttachments = [...attachments];
    const usedKeys = overrideAgentKeys ?? selectedAgentKeys;
    const primaryKey = usedKeys[0] || agentKey;
    setInput("");
    setAttachments([]);
    setErr("");
    setBusy(true);
    const aid = `a-${Date.now()}`;
    const displayMsg = usedAttachments.length
      ? `${q}\n\n📎 Đính kèm: ${usedAttachments.map((a) => a.filename).join(", ")}`
      : q;
    setMsgs((m) => [
      ...m,
      { id: `u-${Date.now()}`, role: "user", content: displayMsg },
      { id: aid, role: "assistant", content: "", steps: [], citations: [], agent_cards: [], streaming: true },
    ]);
    try {
      const r = await fetch("/api/v1/chat/stream", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          thread_id: threadId,
          agent_key: primaryKey,
          agent_keys: usedKeys,
          message: q,
          use_knowledge: useKb,
          use_enterprise_data: useData,
          use_web_search: useWeb,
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
            else if (ev === "team") {
              patch((x) => ({ ...x, team: data.agents as ChatTeamMember[] }));
            } else if (ev === "agent_card") {
              const card = data as ChatAgentCard;
              patch((x) => ({ ...x, agent_cards: [...(x.agent_cards ?? []), card] }));
            } else if (ev === "plan") {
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
            } else if (ev === "delta") patch((x) => ({ ...x, content: x.content + data.text }));
            else if (ev === "replace") patch((x) => ({ ...x, content: data.text ?? x.content }));
            else if (ev === "files") {
              const nextFiles = (data.files ?? []) as ChatExportFile[];
              patch((x) => ({ ...x, files: [...(x.files ?? []), ...nextFiles] }));
            }
            else if (ev === "done") patch((x) => ({
              ...x, streaming: false, model_used: data.model_used,
              db_id: data.message_id ?? x.db_id,
              files: x.files && x.files.length > 0 ? x.files : (data.files ?? []),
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

  function updateFilesInMsg(msgId: number | string, nextFiles: ChatExportFile[]) {
    setMsgs((ms) => ms.map((x) => (x.id === msgId ? { ...x, files: nextFiles } : x)));
  }

  const allAgents = agents.data?.agents ?? [];
  const fullName = me?.user.full_name?.trim() || "";
  const firstName = fullName ? fullName.split(/\s+/).slice(-2).join(" ") : "Bạn";

  const threadList = (
    <div className="flex h-full flex-col bg-[#fbfcfe]">
      <div className="border-b border-line p-3">
        <Button variant="outline" className="w-full justify-center border-brand-200 text-brand-700 hover:bg-brand-50" onClick={fresh}>
          <MessageSquarePlus size={15} /> Trò chuyện mới
        </Button>
      </div>
      <ul className="scroll-thin flex-1 space-y-0.5 overflow-y-auto p-2">
        {(threads.data?.threads ?? []).map((t) => (
          <li key={t.id}>
            <button
              onClick={() => void open(t.id)}
              className={cn(
                "w-full rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-hover/80",
                threadId === t.id && "bg-brand-50 text-brand-700 shadow-nav-active",
              )}
            >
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
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-0 overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-[#fbfcfe] md:block">{threadList}</aside>
      <D.Root open={list} onOpenChange={setList}><SheetContent title="Lịch sử trò chuyện" side="left">{threadList}</SheetContent></D.Root>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => void onPickFiles(e)}
      />

      <section className="flex min-w-0 flex-1 flex-col min-h-0 bg-surface-page">
        <div className="relative flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-white/95 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button variant="outline" size="sm" className="md:hidden" onClick={() => setList(true)}>Lịch sử</Button>
            <span className="text-sm font-semibold text-ink">RunIn AI</span>
            <Badge tone="green">100% AI Local (0đ) · Tự động Nội bộ &amp; Internet</Badge>
          </div>
          <div className="flex items-center gap-2">
            {activeArtifact && (
              <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => setCanvasOpen((v) => !v)}>
                <PanelRight size={13} /> {canvasOpen ? "Ẩn Canvas" : "Mở Canvas"}
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-xs"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
            >
              <SlidersHorizontal size={13} /> <span className="hidden sm:inline">Tùy chọn</span>
            </Button>
          </div>
          {showOptions && (
            <div className="absolute right-4 top-full z-30 mt-1.5 w-72 rounded-xl border border-line bg-white p-3 text-xs shadow-lg space-y-2.5">
              <div>
                <p className="mb-1 font-medium text-ink-muted">Agent mặc định</p>
                <select value={agentKey} onChange={(e) => setAgentKey(e.target.value)} aria-label="Chọn Agent" className="h-8 w-full rounded-md border border-line bg-white px-2 text-xs font-medium">
                  {allAgents.map((a) => <option key={a.agent_key} value={a.agent_key}>{a.tag ? `${a.tag} · ` : ""}{a.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5 border-t border-slate-100 pt-2">
                <label className="flex items-center justify-between"><span className="text-slate-700">Kho tri thức nội bộ (RAG)</span><input type="checkbox" checked={useKb} onChange={(e) => setUseKb(e.target.checked)} /></label>
                <label className="flex items-center justify-between"><span className="text-slate-700">Dữ liệu doanh nghiệp</span><input type="checkbox" checked={useData} onChange={(e) => setUseData(e.target.checked)} /></label>
                <label className="flex items-center justify-between"><span className="text-slate-700">Tìm kiếm Internet tự động</span><input type="checkbox" checked={useWeb} onChange={(e) => setUseWeb(e.target.checked)} /></label>
                <label className="flex items-center justify-between"><span className="text-slate-700">Chạy qua AgenticOS</span><input type="checkbox" checked={useAgenticos} onChange={(e) => setUseAgenticos(e.target.checked)} /></label>
              </div>
            </div>
          )}
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          {msgs.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-[780px] flex-col justify-center py-4 ri-fade-up">
              <div className="text-center">
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[11px] font-semibold text-brand-700">
                  <Sparkles size={12} /> 11 @Agent chuyên trách · 100% AI Local
                </span>
                <h1 className="text-display font-semibold tracking-tight text-ink-strong">
                  {firstName} muốn giao việc gì?
                </h1>
                <p className="mt-2 text-sm text-ink-muted">
                  Gõ <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">@</span> để gọi một hay nhiều Agent phối hợp trên dữ liệu thật THH, hoặc yêu cầu xuất file Excel, Word, PDF tải về ngay.
                </p>
              </div>

              {err && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}

              <div className="mt-5">
                <AgentComposer
                  agents={allAgents}
                  selectedKeys={selectedAgentKeys}
                  onToggleKey={toggleAgentKey}
                  value={input}
                  onChange={setInput}
                  onSubmit={(t) => void send(t)}
                  busy={busy}
                  attachments={attachments}
                  onRemoveAttachment={(id) => setAttachments((p) => p.filter((x) => x.attachment_id !== id))}
                  onPickFiles={() => fileRef.current?.click()}
                  uploading={uploading}
                  popupPosition="bottom"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {QUICK_CHIPS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => {
                      setSelectedAgentKeys(c.agents);
                      void send(c.prompt, c.agents);
                    }}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-brand/40 hover:bg-brand-50/60 hover:text-brand-900"
                  >
                    {c.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setGoalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand-100"
                >
                  <Target size={13} /> Giao mục tiêu nhiều bước
                </button>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {MULTI_AGENT_SAMPLES.map((card, idx) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => {
                      setSelectedAgentKeys(card.agentKeys);
                      setInput(card.prompt);
                    }}
                    className="group rounded-xl border border-line bg-white p-4 text-left shadow-2xs transition-all hover:border-brand/50 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-900">
                        <Users size={14} className="shrink-0 text-brand" /> {card.title}
                      </span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{card.badge}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1">
                      {card.agentKeys.map((k) => {
                        const ag = allAgents.find((a) => a.agent_key === k);
                        return idx === 0 ? (
                          <AgentFaceAvatar key={k} color={ag?.color} size="sm" className="-ml-1 first:ml-0 ring-2 ring-white" />
                        ) : (
                          <AgentTagPill key={k} tag={ag?.tag || `@${k}`} color={ag?.color} />
                        );
                      })}
                    </div>
                    <p className="mt-2 text-xs text-slate-600 line-clamp-2">{card.desc}</p>
                    <p className="mt-2 rounded-md bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700 whitespace-pre-line line-clamp-3 group-hover:bg-brand-50/50">
                      {card.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[820px] space-y-5 py-2">
              {msgs.map((m) => (
                <Bubble
                  key={m.id}
                  m={m}
                  onDraftUpdated={(d) => updateDraftInMsg(m.id, d)}
                  onFilesUpdated={(fs) => updateFilesInMsg(m.id, fs)}
                  onOpenArtifact={(art) => { setActiveArtifact(art); setCanvasOpen(true); }}
                />
              ))}
              <div ref={bottom} />
            </div>
          )}
        </div>

        {msgs.length > 0 && (
          <div className="shrink-0 border-t border-line bg-white px-3 py-3 sm:px-6">
            {err && <p role="alert" className="mx-auto mb-2 max-w-3xl rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
            <div className="mx-auto max-w-3xl">
              <AgentComposer
                agents={allAgents}
                selectedKeys={selectedAgentKeys}
                onToggleKey={toggleAgentKey}
                value={input}
                onChange={setInput}
                onSubmit={(t) => void send(t)}
                busy={busy}
                attachments={attachments}
                onRemoveAttachment={(id) => setAttachments((p) => p.filter((x) => x.attachment_id !== id))}
                onPickFiles={() => fileRef.current?.click()}
                uploading={uploading}
                popupPosition="top"
              />
            </div>
          </div>
        )}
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

      <GoalPlannerDialog
        open={goalOpen}
        onOpenChange={setGoalOpen}
        agents={allAgents}
        onRunInChat={(prompt, keys) => {
          setSelectedAgentKeys(keys);
          void send(prompt, keys);
        }}
      />
    </div>
  );
}

function Bubble({
  m,
  onDraftUpdated,
  onFilesUpdated,
  onOpenArtifact,
}: {
  m: ChatMsg;
  onDraftUpdated: (d: ChatDraft) => void;
  onFilesUpdated: (files: ChatExportFile[]) => void;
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
    return (
      <div className="flex justify-end">
        <p className="max-w-[82%] whitespace-pre-wrap rounded-2xl rounded-br-sm border border-brand-200/80 bg-[#edf2fa] px-4 py-2.5 text-[14px] leading-relaxed text-ink-strong shadow-2xs">
          {m.content}
        </p>
      </div>
    );
  }
  const primaryTeam = m.team?.[0];
  const msgDbId = m.db_id ?? (typeof m.id === "number" ? m.id : undefined);
  return (
    <div className="flex gap-3">
      {primaryTeam ? (
        <AgentFaceAvatar color={primaryTeam.color} size="md" className="mt-0.5" />
      ) : (
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[50%_50%_45%_46%] bg-brand-100 text-brand-700 ring-1 ring-inset ring-brand-200 shadow-2xs">
          <Sparkles size={14} />
        </span>
      )}
      <div className="relative min-w-0 max-w-[92%] flex-1 overflow-hidden rounded-2xl rounded-tl-sm border border-line bg-white px-5 py-4 shadow-card">
        {m.streaming && <BorderBeam />}

        {m.team && m.team.length > 0 && (
          <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-700">Đội ngũ Agent phối hợp ({m.team.length}):</span>
              {m.team.map((tm) => (
                <AgentTagPill key={tm.agent_key} tag={tm.tag} color={tm.color} label={tm.name} />
              ))}
            </div>
          </div>
        )}

        {m.agent_cards && m.agent_cards.length > 0 && (
          <div className="mb-3 grid gap-2 sm:grid-cols-2">
            {m.agent_cards.map((c, idx) => {
              const st = getAgentColorStyle(c.color);
              return (
                <div key={`${c.agent_key}-${idx}`} className="rounded-lg border border-line bg-slate-50/60 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold", st.chip)}>
                      <AgentFaceAvatar color={c.color} size="xs" />
                      <span className="font-mono">{c.tag}</span>
                      <span>· {c.name}</span>
                    </span>
                    <CheckCircle2 size={13} className="shrink-0 text-emerald-600" />
                  </div>
                  <p className="mt-1.5 font-medium text-slate-800">{c.summary}</p>
                  {c.highlights && c.highlights.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-[11px] text-slate-600">
                      {c.highlights.slice(0, 3).map((h, hi) => (
                        <li key={hi} className="truncate" title={h}>• {h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}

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
        {m.streaming && !m.content && <p className="flex items-center gap-1.5 text-xs text-ink-muted"><Loader2 size={12} className="animate-spin" /> Đang tổng hợp kết quả chuyên sâu…</p>}
        {m.content && <MarkdownContent text={m.content} citations={m.citations} />}
        <ExportFileCards files={m.files} />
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
            {m.citations.slice(0, 6).map((c) =>
              c.url ? (
                <a
                  key={`${c.n}-${c.url}`}
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-1 text-xs text-sky-900 hover:bg-sky-100"
                >
                  <Globe size={12} className="shrink-0 text-sky-600" />
                  <span className="font-semibold">[{c.n}]</span>
                  <span className="truncate max-w-[260px]">{c.document_title}</span>
                  <span className="shrink-0 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">{c.section_title}</span>
                  <ExternalLink size={11} className="shrink-0 opacity-75" />
                </a>
              ) : (
                <Link key={`${c.n}-${c.document_id}`} href={`/knowledge?doc=${c.document_id}`} className="max-w-full truncate rounded-md border border-line px-2 py-1 text-xs text-brand hover:bg-brand-50">
                  [{c.n}] {c.document_title} · {c.section_title}
                </Link>
              )
            )}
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
        {!m.streaming && (m.model_used || msgDbId) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-2.5 text-2xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-1.5">
              {m.model_used && <Badge>{m.model_used}</Badge>}
              {m.route_type === "local" && <Badge tone="green">Local 0đ</Badge>}
              {m.route_type === "agenticos" && <Badge tone="green">AgenticOS</Badge>}
              <span>{m.tokens ? `${m.tokens} token` : "tra cứu trực tiếp, 0 token"}</span>
            </div>
            <ExportActionMenu
              messageDbId={msgDbId}
              existingFiles={m.files}
              onExported={(nextFiles) => onFilesUpdated(nextFiles)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
