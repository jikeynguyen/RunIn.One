"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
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
  const { data, loading, reload } = useFetch<{ cases: WorkCaseItem[] }>("/cases");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState("");

  const cases = data?.cases ?? [];
  const active = cases.find((c) => c.id === selectedId) ?? cases[0] ?? null;

  useEffect(() => {
    if (!active) return;
    setPickedIds(active.actions.filter((a) => a.status === "pending" || a.status === "escalated").map((a) => a.id));
    setReplyText(active.draft_reply || "");
  }, [active?.id, active?.actions.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleAction(id: number) {
    setPickedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function syncNow() {
    setBusy(true);
    setBanner("");
    try {
      const res = await api<{ synced_cases: number }>("/cases/sync-now", { method: "POST" });
      await reload();
      setBanner(`Đã đồng bộ & cập nhật ${res.synced_cases} hồ sơ công việc mới nhất.`);
    } finally {
      setBusy(false);
    }
  }

  async function runExecute(decision: "approve" | "reject") {
    if (!active) return;
    setBusy(true);
    setBanner("");
    try {
      const res = await api<{ case: WorkCaseItem }>(`/cases/${active.id}/execute`, {
        method: "POST",
        json: { action_ids: pickedIds, decision, reply_text: replyText },
      });
      await reload();
      setBanner(
        decision === "approve"
          ? `Đã xử lý ${res.case.case_code}: thực thi các mục trong thẩm quyền và cập nhật luồng duyệt.`
          : `Đã từ chối các mục đã chọn trong ${res.case.case_code}.`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden border-brand-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-brand-50/40 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Trung tâm Hồ sơ Công việc (WorkCase · Xem → Kiểm → Duyệt → Thực thi)</h2>
          <p className="text-xs text-ink-muted">Mỗi Email / Telegram / Phiếu tự động gom thành 1 hồ sơ khép kín, tách sẵn gói hành động theo Ma trận thẩm quyền.</p>
        </div>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void syncNow()}>
          <RefreshCw size={13} className={busy ? "animate-spin" : ""} /> Đồng bộ ngay
        </Button>
      </div>

      {banner && <p className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">{banner}</p>}
      {loading && <p className="p-4 text-sm text-ink-muted">Đang tải Hồ sơ công việc…</p>}

      {!loading && cases.length === 0 ? (
        <p className="p-6 text-center text-sm text-ink-muted">Chưa có hồ sơ công việc nào. Bấm “Đồng bộ ngay” để hút thư từ Gmail / Hộp thư.</p>
      ) : active ? (
        <div className="grid lg:grid-cols-12">
          <div className="divide-y divide-line border-b border-line lg:col-span-4 lg:border-b-0 lg:border-r">
            {cases.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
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
                <div className="flex items-center gap-2">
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

            <div className="rounded-md border border-line bg-slate-50 p-3 text-xs whitespace-pre-line text-slate-700 max-h-40 overflow-y-auto">
              {active.body}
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
              <p className="text-xs font-semibold text-ink">Gói hành động tách sẵn (tích chọn để Duyệt &amp; Thực thi song song):</p>
              <div className="divide-y divide-line rounded-md border border-line">
                {active.actions.map((a) => {
                  const locked = a.status === "done" || a.status === "rejected";
                  return (
                    <label key={a.id} className="flex items-start gap-2.5 p-2.5 text-xs hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        disabled={locked}
                        checked={pickedIds.includes(a.id)}
                        onChange={() => toggleAction(a.id)}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={LIGHT_TONE[a.traffic_light]}>{a.required_role === "ceo" ? "Cờ Đỏ · CEO" : a.traffic_light === "amber" ? "Cần xem" : "Xanh · Tự chạy"}</Badge>
                          <span className="font-semibold text-ink">{a.title}</span>
                          <Badge tone={a.status === "done" ? "green" : a.status === "escalated" ? "red" : "gray"}>
                            {ACT_STATUS_LABEL[a.status] ?? a.status}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-ink-muted">{a.department} · {a.rule_ref} — {a.detail}</p>
                        <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
                          {a.linked_task_id && <Link href="/tasks" className="text-brand hover:underline">Xem việc đã giao →</Link>}
                          {a.linked_request_id && <Link href="/approvals" className="text-brand hover:underline">Xem phiếu duyệt →</Link>}
                          {a.linked_event_id && <Link href="/calendar" className="text-brand hover:underline">Xem lịch họp →</Link>}
                          {a.linked_decision_id && <Link href="/executive?tab=decisions" className="text-brand hover:underline">Xem Quyết định BGĐ →</Link>}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Bản nháp phản hồi (gửi thật về nguồn khi tích mục Phản hồi):</p>
              <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} className="min-h-[84px] text-xs" />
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
