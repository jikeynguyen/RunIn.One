"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle, Bot, CheckSquare, Clock, FilePlus2, Inbox, Loader2, Mail, MessagesSquare, Pin, PinOff,
  Plus, Radio, Send, ShieldAlert, Sparkles, Tag,
} from "lucide-react";
import { api, type InboxItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtDate } from "@/lib/utils";

const SRC_LABEL: Record<string, string> = { mail: "Email", internal: "Nội bộ", zalo: "Zalo", telegram: "Telegram", channel: "Kênh nhóm" };
const PRIO_RANK: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
const CAT_TONE: Record<string, "red" | "blue" | "amber" | "green" | "gray"> = {
  exception: "red",
  sales_quote: "blue",
  finance: "amber",
  ai_notice: "green",
  work: "blue",
  promo: "gray",
};

function cleanEmailBody(raw: string): string {
  let s = (raw || "").replace(/\r\n/g, "\n").replace(/[\u200B-\u200D\uFEFF]/g, "");
  s = s.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "");
  if (/<[a-z][\s\S]*>/i.test(s)) {
    s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n").replace(/<[^>]+>/g, " ");
  }
  s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s || "(Không có nội dung chi tiết)";
}

function cleanSnippet(raw: string): string {
  return cleanEmailBody(raw).replace(/[*#`>_]/g, "").replace(/\s+/g, " ").trim();
}

interface ChannelDef { id: string; group: string; name: string; members: number; agents: number }
interface ChannelMsg { id: number; sender_name: string; body: string; is_unread: boolean; created_at: string | null }
interface ChannelsRes { channels: ChannelDef[]; messages_by_channel: Record<string, ChannelMsg[]> }

export default function InboxPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải Hộp thư…</div>}>
      <InboxInner />
    </Suspense>
  );
}

function InboxInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const view = sp.get("view") === "channels" ? "channels" : "dm";

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Hộp thư · {view === "channels" ? "Kênh nhóm" : "Tin nhắn riêng & Email"}</h1>
          <p className="page-sub">
            {view === "channels"
              ? "Trao đổi theo dự án & phòng ban, Bản tin AI tự phân loại Cam kết / Quyết định / Vấn đề và kiểm tra bảo vệ dữ liệu (DLP)."
              : "Tập trung Email, Telegram và trao đổi riêng — 1 chạm chuyển sang WorkCase, Listening, Công việc hoặc Phê duyệt."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-line bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => router.replace("/inbox?view=dm")}
              className={"rounded px-3 py-1.5 font-medium " + (view === "dm" ? "bg-white text-brand shadow-2xs" : "text-slate-600")}
            >
              Tin nhắn riêng
            </button>
            <button
              type="button"
              onClick={() => router.replace("/inbox?view=channels")}
              className={"rounded px-3 py-1.5 font-medium " + (view === "channels" ? "bg-white text-brand shadow-2xs" : "text-slate-600")}
            >
              Kênh nhóm
            </button>
          </div>
          <Link href="/settings/connections" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            Kết nối Gmail / Telegram →
          </Link>
        </div>
      </div>

      {view === "channels" ? <TeamChannelsView /> : <DirectInboxView />}
    </div>
  );
}

function DirectInboxView() {
  const { refresh: refreshSession } = useSession();
  const router = useRouter();
  const { data, loading, reload } = useFetch<{ messages: InboxItem[] }>("/inbox");
  const [tab, setTab] = useState("actionable");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [summarizing, setSummarizing] = useState(false);
  const [actionBanner, setActionBanner] = useState<{ text: string; href?: string; linkLabel?: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [creating, setCreating] = useState(false);

  const all = (data?.messages ?? []).filter((m) => m.source !== "channel");
  const actionable = all.filter((m) => !m.is_promotional);
  const promo = all.filter((m) => m.is_promotional);
  const unreadActionable = actionable.filter((m) => m.is_unread);

  const rows = all
    .filter((m) => {
      if (tab === "actionable") return !m.is_promotional;
      if (tab === "promo") return Boolean(m.is_promotional);
      if (tab === "unread") return m.is_unread && !m.is_promotional;
      if (tab === "all") return true;
      return m.source === tab && !m.is_promotional;
    })
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      if (tab === "actionable") {
        const pa = PRIO_RANK[a.ai_priority ?? "normal"] ?? 2;
        const pb = PRIO_RANK[b.ai_priority ?? "normal"] ?? 2;
        if (pa !== pb) return pa - pb;
      }
      return b.id - a.id;
    });
  const active = rows.find((m) => m.id === selectedId) ?? rows[0] ?? null;

  async function selectMsg(m: InboxItem) {
    setSelectedId(m.id);
    setSummary("");
    setActionBanner(null);
    if (m.is_unread) {
      await api(`/inbox/${m.id}`, { method: "PATCH", json: { is_unread: false } });
      await Promise.all([reload(), refreshSession()]);
    }
  }

  async function togglePin(m: InboxItem) {
    await api(`/inbox/${m.id}`, { method: "PATCH", json: { is_pinned: !m.is_pinned } });
    await reload();
  }

  async function summarize(m: InboxItem) {
    setSummarizing(true);
    try {
      const res = await api<{ summary: string; suggested_action: string }>(`/inbox/${m.id}/summarize`, { method: "POST" });
      setSummary(`${res.summary}\n\n**Đề xuất hành động:** ${res.suggested_action}`);
    } finally {
      setSummarizing(false);
    }
  }

  async function pushToWorkCase(m: InboxItem) {
    setBusyAction(true);
    try {
      const res = await api<{ case: { case_code: string } }>("/cases", {
        method: "POST",
        json: {
          source_channel: m.source === "mail" ? "gmail" : m.source,
          external_thread_id: `inbox:${m.id}`,
          sender_name: m.sender_name,
          subject: m.subject,
          body: m.body,
        },
      });
      setActionBanner({ text: `Đã lập Hồ sơ ${res.case.case_code} & kiểm tra 4 lớp tự động.`, href: "/today", linkLabel: "Mở WorkCase trên Hôm nay →" });
    } finally {
      setBusyAction(false);
    }
  }

  async function pushToListening(m: InboxItem) {
    setBusyAction(true);
    try {
      await api<{ conversation_id: number }>(`/inbox/${m.id}/to-listening`, { method: "POST" });
      setActionBanner({ text: "Đã đẩy thư sang Listening và tạo sẵn bản nháp trả lời có dẫn nguồn.", href: "/listening", linkLabel: "Mở Listening →" });
    } finally {
      setBusyAction(false);
    }
  }

  async function createTaskFromMsg(m: InboxItem) {
    setBusyAction(true);
    try {
      const res = await api<{ task: { title: string; priority: string } }>(`/inbox/${m.id}/create-task`, { method: "POST" });
      setActionBanner({ text: `Đã tạo công việc (${res.task.priority === "high" ? "Gấp" : "Thường"}): ${res.task.title}`, href: "/tasks", linkLabel: "Mở Công việc →" });
    } finally {
      setBusyAction(false);
    }
  }

  async function createRequestFromMsg(m: InboxItem) {
    setBusyAction(true);
    try {
      const res = await api<{ request: { request_code: string; status: string } }>(`/inbox/${m.id}/create-request`, { method: "POST" });
      setActionBanner({ text: `Đã lập phiếu ${res.request.request_code} và chuyển sang hàng đợi phê duyệt.`, href: "/approvals", linkLabel: "Mở Phê duyệt →" });
    } finally {
      setBusyAction(false);
    }
  }

  function askAiAboutMsg(m: InboxItem) {
    const prompt = `Phân tích nội dung thư "${m.subject}" từ ${m.sender_name}, tóm tắt đầu việc và đối chiếu với quy chế / Ma trận thẩm quyền COS-BOD:\n\n${m.body.slice(0, 900)}`;
    router.push(`/chat?prompt=${encodeURIComponent(prompt)}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="actionable">Cần xử lý ({actionable.length})</TabsTrigger>
            <TabsTrigger value="unread">Chưa đọc ({unreadActionable.length})</TabsTrigger>
            <TabsTrigger value="mail">Email</TabsTrigger>
            <TabsTrigger value="telegram">Telegram</TabsTrigger>
            <TabsTrigger value="internal">Nội bộ</TabsTrigger>
            <TabsTrigger value="promo">Quảng cáo / Bản tin ({promo.length})</TabsTrigger>
            <TabsTrigger value="all">Tất cả ({all.length})</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Soạn tin nội bộ</Button>
      </div>

      {loading && <p className="text-sm text-ink-muted">Đang tải hộp thư…</p>}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="divide-y divide-line overflow-hidden lg:col-span-5 max-h-[calc(100dvh-15rem)] overflow-y-auto scroll-thin">
          {rows.length === 0 && <p className="p-4 text-sm text-ink-muted">Không có thư nào trong mục này.</p>}
          {rows.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => void selectMsg(m)}
              className={"flex w-full items-start gap-2.5 p-3 text-left transition-colors hover:bg-slate-50 " + (active?.id === m.id ? "bg-brand-50/70" : "")}
            >
              <span className={"mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md " + (m.ai_category === "exception" ? "bg-red-100 text-red-700" : m.source === "telegram" ? "bg-sky-100 text-sky-700" : m.source === "internal" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600")}>
                {m.source === "telegram" ? <MessagesSquare size={15} /> : m.source === "internal" ? <Bot size={15} /> : <Mail size={15} />}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className={"truncate text-sm " + (m.is_unread ? "font-semibold text-ink" : "font-medium text-slate-700")}>{m.subject}</span>
                  {m.is_unread && <Badge tone="blue">Mới</Badge>}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                  <span className="truncate max-w-[160px] font-medium text-slate-700">{m.sender_name}</span>
                  <span>· {SRC_LABEL[m.source] ?? m.source}</span>
                  {m.created_at && <span>· {fmtDate(m.created_at)}</span>}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {m.ai_category_label && (
                    <Badge tone={CAT_TONE[m.ai_category ?? "work"] ?? "gray"}>{m.ai_category_label}</Badge>
                  )}
                  {m.ai_priority === "urgent" && <Badge tone="red">Ưu tiên khẩn</Badge>}
                </div>
                <p className="truncate text-xs text-slate-500">{cleanSnippet(m.body)}</p>
              </div>
              {m.is_pinned && <Pin size={13} className="mt-1 shrink-0 text-brand" />}
            </button>
          ))}
        </Card>

        <Card className="p-4 lg:col-span-7">
          {!active ? (
            <div className="grid place-items-center py-12 text-sm text-ink-muted"><Inbox size={24} className="mb-2 text-slate-300" /> Chọn một thư để xem nội dung.</div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand">
                    {active.sender_name.split(" ").filter(Boolean).slice(-2).map((w) => w[0]?.toUpperCase() || "").join("") || "M"}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-ink leading-snug">{active.subject}</h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                      <span className="font-medium text-slate-700">{active.sender_name}</span>
                      {active.sender_title && <span>· {active.sender_title}</span>}
                      <Badge tone="gray">{SRC_LABEL[active.source] ?? active.source}</Badge>
                      {active.created_at && <span className="inline-flex items-center gap-1"><Clock size={11} /> {fmtDate(active.created_at)}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {active.linked_project && <Badge tone="blue">{active.linked_project}</Badge>}
                  <Button size="sm" variant="outline" onClick={() => void togglePin(active)}>
                    {active.is_pinned ? <><PinOff size={13} /> Bỏ ghim</> : <><Pin size={13} /> Ghim</>}
                  </Button>
                  <Button size="sm" variant="soft" disabled={summarizing} onClick={() => void summarize(active)}>
                    {summarizing ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Tóm tắt sâu (AI Local)
                  </Button>
                </div>
              </div>

              {active.ai_intent_summary && (
                <div className={"rounded-lg border p-3 text-xs space-y-2 " + (active.ai_category === "exception" ? "border-red-200 bg-red-50/70 text-red-950" : active.is_promotional ? "border-slate-200 bg-slate-50 text-slate-700" : "border-brand-200 bg-brand-50/50 text-slate-800")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <Bot size={14} className="text-brand" /> Phân tích Agent: {active.ai_agent_label || "Agent Điều phối"}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {active.ai_category_label && <Badge tone={CAT_TONE[active.ai_category ?? "work"] ?? "gray"}><Tag size={10} /> {active.ai_category_label}</Badge>}
                      {active.ai_priority_label && <Badge tone={active.ai_priority === "urgent" ? "red" : active.ai_priority === "high" ? "amber" : "gray"}>{active.ai_priority_label}</Badge>}
                    </div>
                  </div>
                  <p className="leading-relaxed">{active.ai_intent_summary}</p>
                  {active.ai_risk_reasons && active.ai_risk_reasons.length > 0 && (
                    <ul className="space-y-0.5 rounded border border-red-200 bg-white/80 px-2.5 py-1.5 text-red-800">
                      {active.ai_risk_reasons.map((r, idx) => (
                        <li key={idx} className="flex items-start gap-1.5"><AlertTriangle size={12} className="mt-0.5 shrink-0" /> <span>{r}</span></li>
                      ))}
                    </ul>
                  )}
                  {active.ai_suggested_action && (
                    <p className="text-[11px] font-medium text-brand-800">Đề xuất: {active.ai_suggested_action}</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-slate-50/80 p-2.5">
                <Button size="sm" disabled={busyAction} onClick={() => void pushToWorkCase(active)}>
                  <Sparkles size={13} /> Xử lý qua WorkCase
                </Button>
                <Button size="sm" variant="soft" disabled={busyAction} onClick={() => askAiAboutMsg(active)}>
                  <Bot size={13} /> Hỏi AI
                </Button>
                <Button size="sm" variant="outline" disabled={busyAction} onClick={() => void pushToListening(active)}>
                  <Radio size={13} /> Đẩy Listening
                </Button>
                <Button size="sm" variant="outline" disabled={busyAction} onClick={() => void createTaskFromMsg(active)}>
                  <CheckSquare size={13} /> Tạo việc
                </Button>
                <Button size="sm" variant="outline" disabled={busyAction} onClick={() => void createRequestFromMsg(active)}>
                  <FilePlus2 size={13} /> Tạo phiếu duyệt
                </Button>
              </div>

              {actionBanner && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <span>{actionBanner.text}</span>
                  {actionBanner.href && (
                    <Link href={actionBanner.href} className="font-semibold underline">{actionBanner.linkLabel}</Link>
                  )}
                </div>
              )}

              {summary && (
                <div className="rounded-md border border-brand-200 bg-brand-50/70 p-3 text-xs text-slate-800 space-y-1">
                  <p className="font-semibold text-brand">Tóm tắt &amp; Cảnh báo thẩm quyền (AI Local)</p>
                  <MarkdownContent text={summary} className="text-xs" />
                </div>
              )}

              <div className="rounded-lg border border-line bg-slate-50/40 p-4">
                <MarkdownContent text={cleanEmailBody(active.body)} />
              </div>
            </div>
          )}
        </Card>
      </div>

      {creating && (
        <ComposeDialog
          onClose={() => setCreating(false)}
          onDone={async (res) => {
            setCreating(false);
            await Promise.all([reload(), refreshSession()]);
            setSelectedId(res.id);
            if (res.auto_case) {
              setActionBanner({
                text: `⚡ Event Trigger: Tự động khởi tạo hồ sơ ${res.auto_case.case_code} (Kiểm 4 lớp · ${res.auto_case.actions_count} hành động tách việc)`,
                href: "/today",
                linkLabel: "Mở WorkCase trên Hôm nay →",
              });
            }
          }}
        />
      )}
    </div>
  );
}

function TeamChannelsView() {
  const { data, loading, reload } = useFetch<ChannelsRes>("/inbox/channels");
  const [chId, setChId] = useState("ch-bach-mai");
  const [subTab, setSubTab] = useState<"messages" | "bulletin" | "security">("messages");
  const [msgText, setMsgText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [loadingBulletin, setLoadingBulletin] = useState(false);
  const [bulletin, setBulletin] = useState<{ commitments: string[]; decisions: string[]; issues: string[] } | null>(null);
  const [dlpInput, setDlpInput] = useState("Báo giá 680 triệu chiết khấu 12% gửi đối tác");
  const [dlpResult, setDlpResult] = useState<string>("");

  const channels = data?.channels ?? [];
  const activeCh = channels.find((c) => c.id === chId) ?? channels[0];
  const msgs = (data?.messages_by_channel ?? {})[activeCh?.id ?? chId] ?? [];

  async function sendChannelMsg(e: React.FormEvent) {
    e.preventDefault();
    if (!msgText.trim() || !activeCh) return;
    setSendingMsg(true);
    try {
      await api("/inbox/channels/message", { method: "POST", json: { channel_id: activeCh.id, body: msgText } });
      setMsgText("");
      await reload();
    } finally {
      setSendingMsg(false);
    }
  }

  async function loadBulletin() {
    if (!activeCh) return;
    setLoadingBulletin(true);
    try {
      const res = await api<{ commitments: string[]; decisions: string[]; issues: string[] }>(`/inbox/channels/${activeCh.id}/ai-bulletin`, { method: "POST" });
      setBulletin(res);
    } finally {
      setLoadingBulletin(false);
    }
  }

  async function runDlpTest() {
    const res = await api<{ verdict: string }>("/inbox/channels/dlp-check", { method: "POST", json: { text: dlpInput } });
    setDlpResult(res.verdict);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="divide-y divide-line lg:col-span-4">
        <div className="px-3.5 py-2.5 text-xs font-semibold text-ink-muted">Kênh trao đổi ({channels.length})</div>
        {loading && <p className="p-3 text-xs text-ink-muted">Đang tải kênh…</p>}
        {channels.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => { setChId(ch.id); setBulletin(null); }}
            className={"flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 " + (activeCh?.id === ch.id ? "bg-brand-50/70" : "")}
          >
            <div>
              <p className="text-sm font-medium text-ink">{ch.name}</p>
              <p className="text-[11px] text-ink-muted">{ch.group} · {ch.members} thành viên · {ch.agents} tác nhân</p>
            </div>
            <MessagesSquare size={14} className="text-slate-400" />
          </button>
        ))}
      </Card>

      <Card className="p-4 space-y-3 lg:col-span-8">
        {activeCh && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
              <div>
                <h2 className="text-base font-semibold">{activeCh.name}</h2>
                <p className="text-xs text-ink-muted">{activeCh.group} · {activeCh.members} thành viên · {activeCh.agents} tác nhân AI</p>
              </div>
              <Tabs value={subTab} onValueChange={(v) => {
                const next = v as "messages" | "bulletin" | "security";
                setSubTab(next);
                if (next === "bulletin") void loadBulletin();
              }}>
                <TabsList>
                  <TabsTrigger value="messages">Tin nhắn</TabsTrigger>
                  <TabsTrigger value="bulletin">Bản tin AI</TabsTrigger>
                  <TabsTrigger value="security">Bảo vệ</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {subTab === "messages" && (
              <div className="space-y-3">
                <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border border-line bg-slate-50/50 p-3">
                  {msgs.map((m) => (
                    <div key={m.id} className="rounded-md border border-line bg-white p-2.5 text-xs">
                      <p className="font-semibold text-ink">{m.sender_name}</p>
                      <p className="mt-0.5 text-slate-700">{m.body}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChannelMsg} className="flex gap-2">
                  <Input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Nhắn vào nhóm hoặc nhập @ để gọi tác nhân…" />
                  <Button type="submit" disabled={sendingMsg}><Send size={13} /> {sendingMsg ? "AI Agent đang trả lời..." : "Gửi"}</Button>
                </form>
              </div>
            )}

            {subTab === "bulletin" && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Báo cáo hoạt động nhóm (AI tự tách)</span>
                  <Button size="sm" variant="soft" disabled={loadingBulletin} onClick={() => void loadBulletin()}><Sparkles size={13} /> {loadingBulletin ? "Đang tổng hợp..." : "Tổng hợp lại"}</Button>
                </div>
                {loadingBulletin && <p className="rounded-md border border-brand-100 bg-brand-50 px-3 py-2 text-brand">✨ AI Agent đang tổng hợp Quyết định / Cam kết / Vấn đề...</p>}
                {bulletin && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-2.5">
                      <p className="font-semibold text-emerald-800">Quyết định ({bulletin.decisions.length})</p>
                      <ul className="mt-1 space-y-1">{bulletin.decisions.map((x, i) => <li key={i}>• {x}</li>)}</ul>
                    </div>
                    <div className="rounded-md border border-blue-200 bg-blue-50/60 p-2.5">
                      <p className="font-semibold text-blue-800">Cam kết ({bulletin.commitments.length})</p>
                      <ul className="mt-1 space-y-1">{bulletin.commitments.map((x, i) => <li key={i}>• {x}</li>)}</ul>
                    </div>
                    <div className="rounded-md border border-red-200 bg-red-50/60 p-2.5">
                      <p className="font-semibold text-red-800">Vấn đề ({bulletin.issues.length})</p>
                      <ul className="mt-1 space-y-1">{bulletin.issues.map((x, i) => <li key={i}>• {x}</li>)}</ul>
                    </div>
                  </div>
                )}
              </div>
            )}

            {subTab === "security" && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                  <ShieldAlert size={15} /> Chế độ DLP đang bật: tự động chặn từ khóa nhạy cảm, mật khẩu, bỏ qua phê duyệt và cảnh báo số liệu tài chính ra ngoài.
                </div>
                <div className="flex gap-2">
                  <Input value={dlpInput} onChange={(e) => setDlpInput(e.target.value)} placeholder="Nhập nội dung cần kiểm tra DLP…" />
                  <Button variant="outline" onClick={() => void runDlpTest()}>Kiểm tra dữ liệu</Button>
                </div>
                {dlpResult && <p className="rounded-md border border-line bg-slate-50 p-2.5 font-medium">{dlpResult}</p>}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

interface ComposeResult {
  id: number;
  subject: string;
  auto_case?: { id: number; case_code: string; risk_level: string; actions_count: number } | null;
}

const COMPOSE_TEMPLATES = [
  {
    id: "kiosk-bach-mai",
    label: "Báo giá Kiosk 680tr & Tạm ứng",
    source: "mail",
    linked_project: "PRJ-BM200",
    subject: "Đề xuất báo giá Kiosk BV Bạch Mai 680 triệu (CK 12%) & Tạm ứng 35 triệu",
    body: [
      "Kính gửi Trưởng bộ phận Kinh doanh,",
      "",
      "1. Báo giá bổ sung 05 Kiosk y tế Bệnh viện Bạch Mai tổng 680 triệu đồng, khách hàng xin chiết khấu 12% (vượt trần 3% cần trình Ban Giám đốc). Tồn kho hiện còn 04 bộ, cần đặt gấp 01 bộ.",
      "2. Đề xuất tạm ứng chi phí khảo sát & triển khai đợt 1 là 35 triệu đồng cho đội kỹ thuật (trong hạn mức Trưởng phòng duyệt).",
      "3. Lịch họp rà soát công nợ quá hạn 420 triệu & tiến độ giao hàng lúc 14h00 ngày 24/12/2026.",
    ].join("\n"),
  },
  {
    id: "stem-purchase",
    label: "Mua sắm thiết bị STEM khẩn",
    source: "internal",
    linked_project: "PRJ-STEM01",
    subject: "[KHẨN] Đề nghị phê duyệt mua sắm 20 bộ thiết bị STEM Quý 4",
    body: [
      "Kính gửi Ban Giám đốc & Phòng Mua sắm,",
      "",
      "1. Đề nghị mua bổ sung 20 bộ kit thực hành STEM phục vụ bàn giao trường THPT Sao Khuê tổng dự toán 240 triệu đồng.",
      "2. Lịch họp nghiệm thu kỹ thuật & chốt tiến độ lắp đặt lúc 09h30 ngày 25/12/2026.",
    ].join("\n"),
  },
  {
    id: "anlinh-meeting",
    label: "Họp xử lý sự cố & công nợ",
    source: "mail",
    linked_project: "PRJ-ANLINH",
    subject: "Lịch họp rà soát sự cố triển khai & đối soát công nợ Trường An Linh",
    body: [
      "Kính gửi các bộ phận liên quan,",
      "",
      "1. Lịch họp rà soát công nợ quá hạn & phương án xử lý sự cố hệ thống tại Trường An Linh lúc 15h00 ngày 24/12/2026.",
      "2. Đề xuất tạm ứng 18 triệu đồng chi phí thay thế vật tư bảo hành khẩn cấp trong tuần này.",
    ].join("\n"),
  },
] as const;

function ComposeDialog({ onClose, onDone }: { onClose: () => void; onDone: (res: ComposeResult) => Promise<void> }) {
  const firstTpl = COMPOSE_TEMPLATES[0];
  const [tplId, setTplId] = useState<string>(firstTpl.id);
  const [f, setF] = useState({
    source: firstTpl.source as string,
    subject: firstTpl.subject as string,
    body: firstTpl.body as string,
    linked_project: firstTpl.linked_project as string,
    auto_trigger: true,
  });
  const [busy, setBusy] = useState(false);

  function applyTemplate(tpl: (typeof COMPOSE_TEMPLATES)[number]) {
    setTplId(tpl.id);
    setF((prev) => ({
      ...prev,
      source: tpl.source,
      subject: tpl.subject,
      body: tpl.body,
      linked_project: tpl.linked_project,
    }));
  }

  function clearForm() {
    setTplId("");
    setF((prev) => ({ ...prev, subject: "", body: "", linked_project: "" }));
  }

  async function submit() {
    setBusy(true);
    try {
      const res = await api<ComposeResult>("/inbox", { method: "POST", json: f });
      await onDone(res);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Soạn tin nội bộ" description="Tự động gợi ý kịch bản nghiệp vụ & kích hoạt WorkCase theo sự kiện.">
        <div className="space-y-3">
          <div className="rounded-md border border-brand-100 bg-brand-50/60 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-brand">✨ Gợi ý nhanh theo kịch bản:</span>
              <button type="button" onClick={clearForm} className="text-[11px] font-medium text-ink-muted hover:text-ink underline">
                Xóa trắng
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {COMPOSE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className={
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors " +
                    (tplId === tpl.id
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white text-slate-700 hover:bg-slate-50")
                  }
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div><Label htmlFor="ib-src">Kênh</Label><Select id="ib-src" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}><option value="internal">Nội bộ</option><option value="mail">Email</option></Select></div>
            <div><Label htmlFor="ib-prj">Mã dự án (nếu có)</Label><Input id="ib-prj" value={f.linked_project} onChange={(e) => setF({ ...f, linked_project: e.target.value })} placeholder="VD: PRJ-BM200" /></div>
          </div>
          <div><Label htmlFor="ib-sub">Tiêu đề</Label><Input id="ib-sub" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></div>
          <div><Label htmlFor="ib-body">Nội dung</Label><Textarea id="ib-body" rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-xs text-emerald-900">
            <input
              type="checkbox"
              checked={f.auto_trigger}
              onChange={(e) => setF({ ...f, auto_trigger: e.target.checked })}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            <span>⚡ Tự động kích hoạt WorkCase khi phát hiện nghiệp vụ (Event Trigger)</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.subject.trim().length < 2} onClick={() => void submit()}>Gửi vào Hộp thư</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
