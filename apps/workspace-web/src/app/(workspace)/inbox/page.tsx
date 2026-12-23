"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bot, CheckSquare, FilePlus2, Inbox, Mail, Pin, PinOff, Plus, Radio, Sparkles } from "lucide-react";
import { api, type InboxItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SRC_LABEL: Record<string, string> = { mail: "Email", internal: "Nội bộ", zalo: "Zalo", telegram: "Telegram" };

export default function InboxPage() {
  const router = useRouter();
  const { data, loading, reload } = useFetch<{ messages: InboxItem[] }>("/inbox");
  const [tab, setTab] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [actionBanner, setActionBanner] = useState<{ text: string; href?: string; linkLabel?: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [creating, setCreating] = useState(false);

  const all = data?.messages ?? [];
  const rows = all.filter((m) => (tab === "all" ? true : tab === "unread" ? m.is_unread : m.source === tab));
  const active = rows.find((m) => m.id === selectedId) ?? rows[0] ?? null;

  async function selectMsg(m: InboxItem) {
    setSelectedId(m.id);
    setSummary("");
    setActionBanner(null);
    if (m.is_unread) {
      await api(`/inbox/${m.id}`, { method: "PATCH", json: { is_unread: false } });
      await reload();
    }
  }

  async function togglePin(m: InboxItem) {
    await api(`/inbox/${m.id}`, { method: "PATCH", json: { is_pinned: !m.is_pinned } });
    await reload();
  }

  async function summarize(m: InboxItem) {
    const res = await api<{ summary: string; suggested_action: string }>(`/inbox/${m.id}/summarize`, { method: "POST" });
    setSummary(`${res.summary}\nĐề xuất: ${res.suggested_action}`);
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
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Hộp thư</h1>
          <p className="page-sub">Tập trung Email, Telegram và trao đổi nội bộ — xử lý 1 chạm sang Listening, Công việc, Phê duyệt hoặc Hỏi AI.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings/connections" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Kết nối Gmail / Telegram →</Link>
          <Button onClick={() => setCreating(true)}><Plus size={15} /> Soạn tin nội bộ</Button>
        </div>
      </div>

      <div className="mt-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">Tất cả ({all.length})</TabsTrigger>
            <TabsTrigger value="unread">Chưa đọc ({all.filter((m) => m.is_unread).length})</TabsTrigger>
            <TabsTrigger value="mail">Email</TabsTrigger>
            <TabsTrigger value="telegram">Telegram</TabsTrigger>
            <TabsTrigger value="internal">Nội bộ</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải hộp thư…</p>}

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="divide-y divide-line overflow-hidden lg:col-span-5">
          {rows.length === 0 && <p className="p-4 text-sm text-ink-muted">Không có thư nào trong mục này.</p>}
          {rows.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => void selectMsg(m)}
              className={"flex w-full items-start gap-2.5 p-3 text-left transition-colors hover:bg-slate-50 " + (active?.id === m.id ? "bg-brand-50/70" : "")}
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600"><Mail size={15} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={"truncate text-sm " + (m.is_unread ? "font-semibold text-ink" : "font-medium text-slate-700")}>{m.subject}</span>
                  {m.is_unread && <Badge tone="blue">Mới</Badge>}
                </div>
                <p className="truncate text-xs text-ink-muted">{m.sender_name} · {SRC_LABEL[m.source] ?? m.source}</p>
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
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                <div>
                  <h2 className="text-base font-semibold">{active.subject}</h2>
                  <p className="text-xs text-ink-muted">{active.sender_name} {active.sender_title ? `· ${active.sender_title}` : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {active.linked_project && <Badge tone="blue">{active.linked_project}</Badge>}
                  <Button size="sm" variant="outline" onClick={() => void togglePin(active)}>
                    {active.is_pinned ? <><PinOff size={13} /> Bỏ ghim</> : <><Pin size={13} /> Ghim</>}
                  </Button>
                  <Button size="sm" variant="soft" onClick={() => void summarize(active)}>
                    <Sparkles size={13} /> Tóm tắt nhanh
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-slate-50/80 p-2.5">
                <Button size="sm" variant="soft" disabled={busyAction} onClick={() => askAiAboutMsg(active)}>
                  <Bot size={13} /> Hỏi AI xử lý
                </Button>
                <Button size="sm" variant="outline" disabled={busyAction} onClick={() => void pushToListening(active)}>
                  <Radio size={13} /> Đẩy sang Listening
                </Button>
                <Button size="sm" variant="outline" disabled={busyAction} onClick={() => void createTaskFromMsg(active)}>
                  <CheckSquare size={13} /> Tạo công việc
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
                <div className="whitespace-pre-line rounded-md border border-brand-100 bg-brand-50 p-3 text-xs text-brand">
                  <p className="font-semibold">Tóm tắt &amp; Cảnh báo thẩm quyền</p>
                  <p className="mt-1">{summary}</p>
                </div>
              )}
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{active.body}</p>
            </div>
          )}
        </Card>
      </div>

      {creating && <ComposeDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function ComposeDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ source: "internal", subject: "", body: "", linked_project: "" });
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await api("/inbox", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Soạn tin nội bộ" description="Gửi thông báo hoặc ghi chú vào Hộp thư của tổ chức.">
        <div className="space-y-3">
          <div><Label htmlFor="ib-src">Kênh</Label><Select id="ib-src" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}><option value="internal">Nội bộ</option><option value="mail">Email</option></Select></div>
          <div><Label htmlFor="ib-sub">Tiêu đề</Label><Input id="ib-sub" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></div>
          <div><Label htmlFor="ib-prj">Mã dự án (nếu có)</Label><Input id="ib-prj" value={f.linked_project} onChange={(e) => setF({ ...f, linked_project: e.target.value })} placeholder="VD: PRJ-BM200" /></div>
          <div><Label htmlFor="ib-body">Nội dung</Label><Textarea id="ib-body" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.subject.trim().length < 2} onClick={() => void submit()}>Gửi vào Hộp thư</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
