"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, CheckCircle2, Clock, ExternalLink, Pencil, RefreshCw,
  Send, ShieldCheck, Sparkles, X, Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { fmtDate } from "@/lib/utils";

export interface CaseActionItem {
  id: number;
  action_type: string;
  title: string;
  detail: string;
  department: string;
  assignee_name: string;
  required_role: string;
  traffic_light: "green" | "amber" | "red";
  rule_ref: string;
  status: string;
  linked_task_id: number | null;
  linked_request_id: number | null;
  linked_event_id: number | null;
  linked_decision_id: number | null;
}

export interface WorkCaseItem {
  id: number;
  case_code: string;
  source_channel: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  body: string;
  customer_name: string;
  stage: "view" | "check" | "approve" | "execute" | "done";
  risk_level: "green" | "amber" | "red";
  checks: { layer: string; status: string; detail: string }[];
  draft_reply: string;
  citations: { n: number; document_id: number; document_title: string; section_title: string }[];
  progress_pct: number;
  sla_overdue: boolean;
  created_at: string | null;
  actions: CaseActionItem[];
  events: { id: number; actor_name: string; event_type: string; summary: string; created_at: string | null }[];
}

interface ExecLogItem {
  action_id: number;
  title: string;
  action_type: string;
  outcome: string;
  status: string;
  link: string;
}

const STAGE_STEPS = [
  { id: "view", label: "1. Xem" },
  { id: "check", label: "2. Kiểm 4 lớp" },
  { id: "approve", label: "3. Duyệt" },
  { id: "execute", label: "4. Thực thi & Đóng vòng" },
];

const LIGHT_TONE: Record<string, "green" | "amber" | "red"> = { green: "green", amber: "amber", red: "red" };
const ACT_STATUS_LABEL: Record<string, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  escalated: "Đã đẩy CEO",
  executed: "Đang thực thi",
  done: "Hoàn tất",
  rejected: "Từ chối",
};

export function WorkCasePanel() {
  const { refresh: refreshSession } = useSession();
  const { data, loading, reload } = useFetch<{ cases: WorkCaseItem[] }>("/cases");
  const [filter, setFilter] = useState<"pending" | "done" | "all">("pending");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [replyText, setReplyText] = useState("");
  const [replyPreview, setReplyPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState("");
  const [execLog, setExecLog] = useState<ExecLogItem[]>([]);

  // Inline action editor
  const [editingActionId, setEditingActionId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editDept, setEditDept] = useState("");
  const [editDetail, setEditDetail] = useState("");

  const allCases = useMemo(() => data?.cases ?? [], [data]);
  const pendingCount = useMemo(() => allCases.filter((c) => c.stage !== "done").length, [allCases]);
  const redCount = useMemo(() => allCases.filter((c) => c.stage !== "done" && c.risk_level === "red").length, [allCases]);
  const doneCount = useMemo(() => allCases.filter((c) => c.stage === "done").length, [allCases]);

  const cases = useMemo(() => {
    if (filter === "pending") return allCases.filter((c) => c.stage !== "done");
    if (filter === "done") return allCases.filter((c) => c.stage === "done");
    return allCases;
  }, [allCases, filter]);

  const active = cases.find((c) => c.id === selectedId) ?? cases[0] ?? null;

  useEffect(() => {
    if (!active) return;
    setPickedIds(active.actions.filter((a) => a.status === "pending" || a.status === "escalated").map((a) => a.id));
    setReplyText(active.draft_reply || "");
    setEditingActionId(null);
  }, [active?.id, active?.actions.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleAction(id: number) {
    setPickedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function startEditAction(a: CaseActionItem) {
    setEditingActionId(a.id);
    setEditTitle(a.title);
    setEditAssignee(a.assignee_name);
    setEditDept(a.department);
    setEditDetail(a.detail);
  }

  async function saveActionEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !editingActionId) return;
    setBusy(true);
    try {
      await api(`/cases/${active.id}/actions/${editingActionId}`, {
        method: "PATCH",
        json: { title: editTitle, assignee_name: editAssignee, department: editDept, detail: editDetail },
      });
      setEditingActionId(null);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  const runExecute = useCallback(async (decision: "approve" | "reject") => {
    if (!active || pickedIds.length === 0) return;
    setBusy(true);
    setBanner("");
    setExecLog([]);
    try {
      const res = await api<{ case: WorkCaseItem; execution_log?: ExecLogItem[] }>(`/cases/${active.id}/execute`, {
        method: "POST",
        json: { action_ids: pickedIds, decision, reply_text: replyText },
      });
      setExecLog(res.execution_log ?? []);
      await Promise.all([reload(), refreshSession()]);
      setBanner(
        decision === "approve"
          ? `Đã xử lý ${res.case.case_code}: thực thi ${res.execution_log?.length ?? 0} hành động và cập nhật luồng duyệt.`
          : `Đã từ chối các mục đã chọn trong ${res.case.case_code}.`,
      );
    } finally {
      setBusy(false);
    }
  }, [active, pickedIds, replyText, reload, refreshSession]);

  async function syncNow() {
    setBusy(true);
    setBanner("");
    setExecLog([]);
    try {
      const res = await api<{ synced_cases: number }>("/cases/sync-now", { method: "POST" });
      await Promise.all([reload(), refreshSession()]);
      setBanner(`Đã đồng bộ & cập nhật ${res.synced_cases} hồ sơ công việc mới nhất.`);
    } finally {
      setBusy(false);
    }
  }

  async function createDemoScenario() {
    setBusy(true);
    setBanner("");
    setExecLog([]);
    try {
      const res = await api<{ case: WorkCaseItem }>("/cases/demo-scenario", { method: "POST" });
      setFilter("pending");
      setSelectedId(res.case.id);
      await Promise.all([reload(), refreshSession()]);
      setBanner(`⚡ Agent đã tiếp nhận & kiểm 4 lớp xong hồ sơ ${res.case.case_code} (${res.case.actions.length} hành động sẵn sàng chốt).`);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (ev.metaKey || ev.ctrlKey || ev.altKey || !cases.length || !active) return;
      const k = ev.key.toLowerCase();
      if (k === "j" || k === "k") {
        ev.preventDefault();
        const idx = cases.findIndex((c) => c.id === active.id);
        const nextIdx = k === "j" ? Math.min(cases.length - 1, idx + 1) : Math.max(0, idx - 1);
        setSelectedId(cases[nextIdx].id);
        setExecLog([]);
      } else if (k === "a" && pickedIds.length > 0 && !busy) {
        ev.preventDefault();
        void runExecute("approve");
      } else if (k === "x" && pickedIds.length > 0 && !busy) {
        ev.preventDefault();
        void runExecute("reject");
      } else if (k === "e") {
        ev.preventDefault();
        setReplyPreview((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cases, active, pickedIds, busy, runExecute]);

  return (
    <Card className="overflow-hidden border-brand-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-brand-50/40 px-4 py-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-ink">Agent Decision Inbox · Hộp duyệt hành động tự động</h2>
            <Badge tone="blue">{pendingCount} cần chốt</Badge>
            {redCount > 0 && <Badge tone="red">{redCount} ngoại lệ Đỏ</Badge>}
            <Badge tone="green">{doneCount} đã đóng vòng</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            AI Agent đọc trước thư, kiểm 4 lớp &amp; soạn sẵn gói hành động. Phím tắt:{" "}
            <kbd className="rounded border border-line bg-white px-1 text-[10px]">J</kbd>/
            <kbd className="rounded border border-line bg-white px-1 text-[10px]">K</kbd> chuyển hồ sơ ·{" "}
            <kbd className="rounded border border-line bg-white px-1 text-[10px]">A</kbd> duyệt &amp; chạy ·{" "}
            <kbd className="rounded border border-line bg-white px-1 text-[10px]">X</kbd> từ chối
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-line bg-white p-0.5 text-xs">
            {(
              [
                { id: "pending", label: `Cần duyệt (${pendingCount})` },
                { id: "done", label: `Đã xong (${doneCount})` },
                { id: "all", label: `Tất cả (${allCases.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setFilter(t.id); setExecLog([]); }}
                className={"rounded px-2.5 py-1 font-medium " + (filter === t.id ? "bg-brand-50 text-brand" : "text-slate-600")}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button size="sm" variant="soft" disabled={busy} onClick={() => void createDemoScenario()}>
            <Zap size={13} /> Tạo kịch bản Demo
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void syncNow()}>
            <RefreshCw size={13} className={busy ? "animate-spin" : ""} /> Đồng bộ ngay
          </Button>
        </div>
      </div>

      {banner && <p className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">{banner}</p>}
      {loading && <p className="p-4 text-sm text-ink-muted">Đang tải Hồ sơ công việc…</p>}

      {!loading && cases.length === 0 ? (
        <div className="p-6 text-center space-y-2">
          <p className="text-sm text-ink-muted">Không có hồ sơ nào trong mục này.</p>
          <Button size="sm" variant="outline" onClick={() => void createDemoScenario()}>
            <Sparkles size={13} /> Tạo 1 kịch bản Demo ngay
          </Button>
        </div>
      ) : active ? (
        <div className="grid lg:grid-cols-12">
          <div className="divide-y divide-line border-b border-line lg:col-span-4 lg:border-b-0 lg:border-r max-h-[680px] overflow-y-auto scroll-thin">
            {cases.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setSelectedId(c.id); setExecLog([]); }}
                className={"w-full p-3 text-left transition-colors hover:bg-slate-50 " + (active.id === c.id ? "bg-brand-50/60" : "")}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-brand">{c.case_code}</span>
                  <div className="flex items-center gap-1">
                    {c.sla_overdue && <Badge tone="red">Quá SLA</Badge>}
                    <Badge tone={c.stage === "done" ? "green" : LIGHT_TONE[c.risk_level]}>
                      {c.stage === "done" ? "Hoàn tất 100%" : c.risk_level === "red" ? "Ngoại lệ Đỏ" : c.risk_level === "amber" ? "Cần xem" : "Xanh"}
                    </Badge>
                  </div>
                </div>
                <p className="mt-1 line-clamp-2 text-xs font-medium text-ink">{c.subject}</p>
                <p className="mt-1 text-[11px] text-ink-muted">{c.sender_name} · {c.actions.length} hành động ({c.progress_pct}%)</p>
              </button>
            ))}
          </div>

          <div className="space-y-4 p-4 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">{active.case_code}</Badge>
                  {active.customer_name && <Badge tone="gray">{active.customer_name}</Badge>}
                  <span className="text-xs text-ink-muted">Nguồn: {active.source_channel}</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-ink">{active.subject}</h3>
                <p className="text-xs text-ink-muted">Từ: {active.sender_name}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                {STAGE_STEPS.map((st, idx) => {
                  const stageIdx = active.stage === "done" ? 3 : active.stage === "execute" ? 3 : active.stage === "approve" ? 2 : 1;
                  const reached = idx <= stageIdx;
                  return (
                    <span
                      key={st.id}
                      className={"rounded-full px-2.5 py-0.5 text-[11px] font-medium " + (reached ? "bg-brand text-white" : "bg-slate-100 text-slate-500")}
                    >
                      {st.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {execLog.length > 0 && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 space-y-1.5">
                <p className="text-xs font-semibold text-emerald-900">Nhật ký thực thi tức thì ({execLog.length} hành động)</p>
                <ul className="space-y-1 text-xs">
                  {execLog.map((lg) => (
                    <li key={lg.action_id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-white/80 px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                        <b>{lg.title}</b> — <span className="text-slate-600">{lg.outcome}</span>
                      </span>
                      {lg.link && (
                        <Link href={lg.link} className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                          Mở ngay <ExternalLink size={11} />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-md border border-line bg-slate-50 p-3 max-h-44 overflow-y-auto scroll-thin">
              <MarkdownContent text={active.body} className="text-xs" />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {active.checks.map((ch) => (
                <div key={ch.layer} className="flex items-start gap-2 rounded-md border border-line p-2.5 text-xs">
                  {ch.status === "red" ? (
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-600" />
                  ) : ch.status === "amber" ? (
                    <Clock size={14} className="mt-0.5 shrink-0 text-amber-600" />
                  ) : (
                    <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                  )}
                  <div>
                    <p className="font-semibold text-ink">{ch.layer}</p>
                    <p className="text-ink-muted">{ch.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Gói hành động Agent đề xuất (chọn &amp; sửa trực tiếp trước khi chạy):</p>
              <div className="divide-y divide-line rounded-md border border-line">
                {active.actions.map((a) => {
                  const locked = a.status === "done" || a.status === "rejected";
                  const isEditing = editingActionId === a.id;
                  return (
                    <div key={a.id} className={"p-2.5 text-xs " + (locked ? "bg-slate-50/70" : "hover:bg-slate-50")}>
                      {isEditing ? (
                        <form onSubmit={(e) => void saveActionEdit(e)} className="space-y-2 rounded border border-brand-200 bg-white p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-brand">Chỉnh sửa hành động</span>
                            <button type="button" onClick={() => setEditingActionId(null)} aria-label="Đóng"><X size={14} /></button>
                          </div>
                          <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Tiêu đề hành động" className="h-8 text-xs" required />
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Input value={editAssignee} onChange={(e) => setEditAssignee(e.target.value)} placeholder="Người phụ trách" className="h-8 text-xs" />
                            <Input value={editDept} onChange={(e) => setEditDept(e.target.value)} placeholder="Phòng ban" className="h-8 text-xs" />
                          </div>
                          <Textarea value={editDetail} onChange={(e) => setEditDetail(e.target.value)} className="min-h-[56px] text-xs" />
                          <div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => setEditingActionId(null)}>Hủy</Button>
                            <Button type="submit" size="sm" disabled={busy}>Lưu hành động</Button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            className="mt-0.5 cursor-pointer"
                            disabled={locked}
                            checked={pickedIds.includes(a.id)}
                            onChange={() => toggleAction(a.id)}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge tone={LIGHT_TONE[a.traffic_light]}>
                                  {a.required_role === "ceo" ? "Cờ Đỏ · CEO" : a.traffic_light === "amber" ? "Cần xem" : "Xanh · Tự chạy"}
                                </Badge>
                                <span className={"font-semibold " + (locked ? "line-through text-slate-500" : "text-ink")}>{a.title}</span>
                                <Badge tone={a.status === "done" ? "green" : a.status === "escalated" ? "red" : "gray"}>
                                  {ACT_STATUS_LABEL[a.status] ?? a.status}
                                </Badge>
                              </div>
                              {!locked && (
                                <button
                                  type="button"
                                  onClick={() => startEditAction(a)}
                                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-brand"
                                >
                                  <Pencil size={11} /> Sửa
                                </button>
                              )}
                            </div>
                            <p className="mt-0.5 text-ink-muted">{a.department} · Phụ trách: <b>{a.assignee_name}</b> · {a.rule_ref} — {a.detail}</p>
                            <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
                              {a.linked_task_id && <Link href="/tasks" className="text-brand hover:underline">Xem việc đã giao →</Link>}
                              {a.linked_request_id && <Link href="/approvals" className="text-brand hover:underline">Xem phiếu duyệt →</Link>}
                              {a.linked_event_id && <Link href="/calendar" className="text-brand hover:underline">Xem lịch họp →</Link>}
                              {a.linked_decision_id && <Link href="/executive?tab=decisions" className="text-brand hover:underline">Xem Quyết định BGĐ →</Link>}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink">Bản nháp phản hồi ({active.source_channel}):</p>
                <button type="button" onClick={() => setReplyPreview((v) => !v)} className="text-[11px] font-medium text-brand hover:underline">
                  {replyPreview ? "Chỉnh sửa nội dung" : "Xem trước Markdown"}
                </button>
              </div>
              {replyPreview ? (
                <div className="rounded-md border border-line bg-white p-3">
                  <MarkdownContent text={replyText || "(Trống)"} className="text-xs" />
                </div>
              ) : (
                <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} className="min-h-[84px] text-xs" />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button disabled={busy || pickedIds.length === 0} onClick={() => void runExecute("approve")}>
                  <Send size={13} /> Duyệt &amp; Thực thi ({pickedIds.length} mục)
                </Button>
                <Button variant="outline" disabled={busy || pickedIds.length === 0} onClick={() => void runExecute("reject")}>
                  Từ chối mục chọn
                </Button>
              </div>
            </div>

            <div className="rounded-md border border-line bg-slate-50/70 p-3">
              <p className="mb-1.5 text-xs font-semibold text-ink">Dòng thời gian khép kín ({active.events.length} sự kiện)</p>
              <ul className="space-y-1 text-[11px] text-slate-700">
                {active.events.slice(0, 8).map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-brand shrink-0" /> <b>{ev.actor_name}:</b> {ev.summary}</span>
                    {ev.created_at && <span className="shrink-0 text-ink-muted">{fmtDate(ev.created_at)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
