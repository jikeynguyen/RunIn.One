"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bot, CheckCircle2, Plus, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ExecData {
  kpis: { code: string; name: string; value_label: string; status: string; owner: string; rule_code: string; trigger_action: string }[];
  decisions: { id: number; decision_code: string; title: string; category: string; exception_code: string; summary: string; owner_name: string; due_label: string; status: string; decided_by_name: string }[];
  authority_matrix: { max_discount_pct: number; min_margin_pct: number; bod_expense_vnd: number; bod_bid_vnd: number; sla_hours: number };
  can_decide_bod?: boolean;
  cutoff_note: string;
  pending_approvals: { id: number; request_code: string; app_key: string; title: string; assigned_role: string; exception?: { code: string; reasons: string[] } | null }[];
  directives: { id: number; title: string; assignee_name: string; priority: string; status: string; due_label: string; is_goal: boolean }[];
  projects: { id: number; code: string; name: string; department: string; owner_name: string; status: string; progress_pct: number; deadline: string; summary: string }[];
  finance: {
    total_opportunities_vnd: number; total_active_quotes_vnd: number; total_debt_vnd: number; total_overdue_vnd: number;
    customers: { id: number; customer_code: string; name: string; active_quotes_vnd: number; debt_total_vnd: number; debt_overdue_vnd: number }[];
    quotes: { id: number; quote_code: string; title: string; customer_name: string; status: string; grand_total_vnd: number }[];
  };
  risks: { code: string; level: string; title: string; owner: string; rule_ref: string }[];
  meetings: { id: number; title: string; event_date: string; time_range: string; location: string; project_code: string }[];
}

const TABS = [
  { id: "overview", label: "Tổng quan điều hành" },
  { id: "decisions", label: "Trung tâm quyết định" },
  { id: "directives", label: "Chỉ đạo và theo dõi" },
  { id: "strategy", label: "Chiến lược & mục tiêu" },
  { id: "portfolio", label: "Danh mục chiến lược" },
  { id: "finance", label: "Tài chính & dòng tiền" },
  { id: "risks", label: "Cảnh báo rủi ro" },
  { id: "meetings", label: "Họp và quản trị" },
  { id: "reports", label: "Báo cáo điều hành" },
];

const fmtVnd = (n: number) => `${Math.round(n || 0).toLocaleString("vi-VN")} đ`;

export default function ExecutivePage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải dữ liệu Ban lãnh đạo…</div>}>
      <ExecutiveInner />
    </Suspense>
  );
}

function ExecutiveInner() {
  const { boot } = useSession();
  const sp = useSearchParams();
  const router = useRouter();
  const tab = TABS.some((t) => t.id === sp.get("tab")) ? (sp.get("tab") as string) : "overview";
  const { data, loading, error, reload } = useFetch<ExecData>("/governance/executive-overview");
  const [newDecOpen, setNewDecOpen] = useState(false);
  const canDecideBod = data?.can_decide_bod ?? (boot.role === "ceo" || boot.role === "admin");

  async function toggleDecisionStatus(d: ExecData["decisions"][number]) {
    if (!canDecideBod) return;
    const next = d.status === "open" ? "in_progress" : d.status === "in_progress" ? "done" : "open";
    await api(`/governance/decisions/${d.id}`, { method: "PATCH", json: { status: next } });
    await reload();
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Ban lãnh đạo · {TABS.find((t) => t.id === tab)?.label}</h1>
          <p className="page-sub">{data?.cutoff_note || "Điều hành trực tiếp trên dữ liệu thật COS-BOD (Decision Log, Ngoại lệ, Tài chính, Rủi ro)."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/chat?agent=exec_brief" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            <Bot size={14} className="text-brand" /> Trợ lý lãnh đạo
          </Link>
          {canDecideBod ? (
            <Button onClick={() => setNewDecOpen(true)}><Plus size={14} /> Ghi nhận Quyết định BGĐ</Button>
          ) : (
            <Badge tone="amber">Chế độ chỉ xem · Quyền Trưởng phòng</Badge>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => router.replace(`/executive?tab=${v}`)}>
        <TabsList className="flex-wrap">
          {TABS.map((t) => <TabsTrigger key={t.id} value={t.id}>{t.label}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {loading && <p className="text-sm text-ink-muted">Đang tổng hợp số liệu điều hành…</p>}
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      {data && (tab === "overview" || tab === "reports") && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {data.kpis.map((k) => (
              <Card key={k.code} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-muted">{k.code}</span>
                  <Badge tone={k.status === "red" ? "red" : k.status === "amber" ? "amber" : "green"}>
                    {k.status === "red" ? "Cảnh báo Đỏ" : k.status === "amber" ? "Theo dõi" : "Đạt"}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-ink">{k.name}</p>
                <p className="text-base font-bold text-brand">{k.value_label}</p>
                <p className="text-2xs text-ink-muted">{k.trigger_action}</p>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Hồ sơ chờ BGĐ quyết định ({data.pending_approvals.length})</h2>
                <Link href="/approvals" className="text-xs text-brand hover:underline">Mở hàng đợi Phê duyệt →</Link>
              </div>
              {data.pending_approvals.length === 0 ? <p className="text-xs text-ink-muted">Không có hồ sơ tồn đọng.</p> : (
                <div className="space-y-2">
                  {data.pending_approvals.slice(0, 5).map((a) => (
                    <div key={a.id} className="rounded-md border border-line p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{a.request_code} · {a.title}</span>
                        {a.exception && <Badge tone="red">{a.exception.code}</Badge>}
                      </div>
                      {a.exception?.reasons?.length ? <p className="mt-1 text-red-700">{a.exception.reasons.join(" · ")}</p> : null}
                    </div>
                  ))}
                </div>
              )}
            </Card>
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Sổ Quyết định điều hành gần nhất</h2>
                <Link href="/executive?tab=decisions" className="text-xs text-brand hover:underline">Xem tất cả →</Link>
              </div>
              <div className="space-y-2">
                {data.decisions.slice(0, 5).map((d) => (
                  <div key={d.id} className="flex items-start justify-between gap-2 rounded-md border border-line p-2.5 text-xs">
                    <div>
                      <p className="font-semibold">{d.decision_code} · {d.title}</p>
                      <p className="text-ink-muted">{d.owner_name} · Hạn: {d.due_label}</p>
                    </div>
                    <Badge tone={d.status === "done" ? "green" : d.status === "in_progress" ? "blue" : "amber"}>
                      {d.status === "done" ? "Hoàn tất" : d.status === "in_progress" ? "Đang chạy" : "Mở"}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {data && tab === "decisions" && (
        <div className="space-y-4">
          <Card className="p-4">
            <h2 className="text-sm font-semibold mb-2">Ma trận thẩm quyền hiện hành (COS-BOD-03)</h2>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
              <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted">Trần chiết khấu TP:</span> <b className="block">{data.authority_matrix.max_discount_pct}%</b></div>
              <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted">Biên tối thiểu:</span> <b className="block">{data.authority_matrix.min_margin_pct}%</b></div>
              <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted">Ngưỡng chi BGĐ:</span> <b className="block">{fmtVnd(data.authority_matrix.bod_expense_vnd)}</b></div>
              <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted">Ngưỡng thầu BGĐ:</span> <b className="block">{fmtVnd(data.authority_matrix.bod_bid_vnd)}</b></div>
              <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted">SLA ngoại lệ:</span> <b className="block">{data.authority_matrix.sla_hours} giờ</b></div>
            </div>
          </Card>
          <Card className="divide-y divide-line">
            {data.decisions.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge tone="blue">{d.decision_code}</Badge>
                    <span className="font-semibold">{d.title}</span>
                    {d.exception_code && <Badge tone="red">{d.exception_code}</Badge>}
                  </div>
                  <p className="text-xs text-ink-muted">{d.category} · Phụ trách: {d.owner_name} · Hạn: {d.due_label}</p>
                  {d.summary && <p className="text-xs text-slate-600">{d.summary}</p>}
                </div>
                {canDecideBod ? (
                  <Button size="sm" variant="outline" onClick={() => void toggleDecisionStatus(d)}>
                    <CheckCircle2 size={13} /> {d.status === "done" ? "Đã hoàn tất" : d.status === "in_progress" ? "Đang xử lý → Chốt" : "Mở → Đang xử lý"}
                  </Button>
                ) : (
                  <Badge tone={d.status === "done" ? "green" : d.status === "in_progress" ? "blue" : "amber"}>
                    {d.status === "done" ? "Đã hoàn tất" : d.status === "in_progress" ? "Đang xử lý" : "Mở"}
                  </Badge>
                )}
              </div>
            ))}
          </Card>
        </div>
      )}

      {data && (tab === "directives" || tab === "strategy") && (
        <Card className="divide-y divide-line">
          <div className="p-3.5 text-xs font-semibold text-ink-muted">
            {tab === "strategy" ? "Mục tiêu trọng tâm & Đầu việc chiến lược (BOD-PROC-01)" : "Chỉ đạo điều hành & Đầu việc ưu tiên"}
          </div>
          {data.directives.filter((t) => (tab === "strategy" ? t.is_goal || t.priority === "high" : true)).map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
              <div>
                <p className="font-medium">{t.title}</p>
                <p className="text-xs text-ink-muted">{t.assignee_name || "Chưa gán"} · Hạn: {t.due_label || "Linh hoạt"}</p>
              </div>
              <div className="flex items-center gap-2">
                {t.priority === "high" && <Badge tone="red">Gấp</Badge>}
                <Badge tone={t.status === "done" ? "green" : "blue"}>{t.status === "done" ? "Xong" : t.status === "doing" ? "Đang làm" : "Cần làm"}</Badge>
              </div>
            </div>
          ))}
        </Card>
      )}

      {data && tab === "portfolio" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.projects.map((p) => (
            <Card key={p.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <Badge tone="blue">{p.code}</Badge>
                <Badge tone={p.status === "done" ? "green" : "amber"}>{p.progress_pct}%</Badge>
              </div>
              <h3 className="text-sm font-semibold">{p.name}</h3>
              <p className="text-xs text-ink-muted">{p.department} · Chủ trì: {p.owner_name} · Hạn: {p.deadline}</p>
              {p.summary && <p className="text-xs text-slate-600">{p.summary}</p>}
            </Card>
          ))}
        </div>
      )}

      {data && tab === "finance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Cơ hội đang mở</p><p className="mt-1 text-lg font-bold">{fmtVnd(data.finance.total_opportunities_vnd)}</p></Card>
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Báo giá chờ chốt</p><p className="mt-1 text-lg font-bold text-brand">{fmtVnd(data.finance.total_active_quotes_vnd)}</p></Card>
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Tổng phải thu</p><p className="mt-1 text-lg font-bold">{fmtVnd(data.finance.total_debt_vnd)}</p></Card>
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Công nợ quá hạn</p><p className="mt-1 text-lg font-bold text-red-700">{fmtVnd(data.finance.total_overdue_vnd)}</p></Card>
          </div>
          <Card className="divide-y divide-line">
            <div className="p-3.5 text-xs font-semibold text-ink-muted">Báo giá & Công nợ trọng điểm</div>
            {data.finance.customers.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
                <div>
                  <p className="font-semibold">{c.customer_code} · {c.name}</p>
                  <p className="text-xs text-ink-muted">Báo giá mở: {fmtVnd(c.active_quotes_vnd)} · Tổng nợ: {fmtVnd(c.debt_total_vnd)}</p>
                </div>
                <Badge tone={c.debt_overdue_vnd > 0 ? "red" : "green"}>
                  {c.debt_overdue_vnd > 0 ? `Quá hạn ${fmtVnd(c.debt_overdue_vnd)}` : "An toàn"}
                </Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      {data && tab === "risks" && (
        <Card className="divide-y divide-line">
          {data.risks.length === 0 ? <p className="p-4 text-sm text-ink-muted">Hiện chưa ghi nhận cảnh báo rủi ro Đỏ/Vàng.</p> : data.risks.map((r) => (
            <div key={r.code} className="flex items-start gap-3 p-3.5 text-sm">
              <ShieldAlert size={16} className={r.level === "red" ? "mt-0.5 text-red-600" : "mt-0.5 text-amber-600"} />
              <div className="flex-1">
                <div className="flex items-center gap-2"><Badge tone={r.level === "red" ? "red" : "amber"}>{r.code}</Badge><span className="font-semibold">{r.title}</span></div>
                <p className="mt-1 text-xs text-ink-muted">Phụ trách: {r.owner} · Tham chiếu: {r.rule_ref}</p>
              </div>
            </div>
          ))}
        </Card>
      )}

      {data && tab === "meetings" && (
        <Card className="divide-y divide-line">
          {data.meetings.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
              <div>
                <p className="font-semibold">{m.title}</p>
                <p className="text-xs text-ink-muted">{m.event_date} · {m.time_range} · {m.location || "Nội bộ"}</p>
              </div>
              {m.project_code && <Badge tone="blue">{m.project_code}</Badge>}
            </div>
          ))}
        </Card>
      )}

      {newDecOpen && <NewDecisionDialog onClose={() => setNewDecOpen(false)} onDone={async () => { setNewDecOpen(false); await reload(); }} />}
    </div>
  );
}

function NewDecisionDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ title: "", category: "Chiến lược", owner_name: "", due_label: "Trong 48 giờ", summary: "" });
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await api("/governance/decisions", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Ghi nhận Quyết định BGĐ" description="Tạo bản ghi mới trong Sổ Quyết định điều hành (Decision Log).">
        <div className="space-y-3">
          <div><Label htmlFor="dec-t">Nội dung quyết định</Label><Input id="dec-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label htmlFor="dec-c">Nhóm</Label><Select id="dec-c" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option>Chiến lược</option><option>Tài chính</option><option>Kinh doanh</option><option>Nhân sự</option></Select></div>
            <div><Label htmlFor="dec-d">Hạn thực thi</Label><Input id="dec-d" value={f.due_label} onChange={(e) => setF({ ...f, due_label: e.target.value })} /></div>
          </div>
          <div><Label htmlFor="dec-o">Người chịu trách nhiệm</Label><Input id="dec-o" value={f.owner_name} onChange={(e) => setF({ ...f, owner_name: e.target.value })} /></div>
          <div><Label htmlFor="dec-s">Ghi chú chỉ đạo</Label><Textarea id="dec-s" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.title.trim().length < 3} onClick={() => void submit()}>Lưu Quyết định</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
