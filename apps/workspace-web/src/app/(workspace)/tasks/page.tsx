"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BellRing, CheckCircle2, Circle, Clock, Columns3, List, Loader2, Plus, Sparkles, Target, Trash2 } from "lucide-react";
import { api, type TaskItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtDate } from "@/lib/utils";

const PRIORITY_TONE: Record<string, "red" | "amber" | "gray"> = { high: "red", medium: "amber", low: "gray" };
const PRIORITY_LABEL: Record<string, string> = { high: "Ưu tiên cao", medium: "Trung bình", low: "Thấp" };

const TASK_TEMPLATES = [
  { title: "Chuẩn bị hồ sơ báo giá & đối chiếu tồn kho", detail: "Rà soát SKU, đơn giá VAT và lịch giao hàng trước khi trình Trưởng phòng.", priority: "high", due_label: "Trong 24 giờ" },
  { title: "Đối soát công nợ khách hàng đến hạn tuần này", detail: "Kiểm tra chứng từ MISA AMIS, gửi thông báo nhắc thanh toán lịch sự.", priority: "high", due_label: "Thứ Sáu 16:00" },
  { title: "Khảo sát hiện trường lắp đặt thiết bị", detail: "Đo đạc mặt bằng, nguồn điện, mạng LAN và chụp ảnh biên bản.", priority: "medium", due_label: "Trong 48 giờ" },
  { title: "Tổng hợp báo cáo giao ban phòng ban", detail: "Cập nhật tiến độ dự án, vướng mắc cần Ban Giám đốc tháo gỡ.", priority: "medium", due_label: "08:30 Thứ Hai" },
  { title: "Kiểm tra hồ sơ mời thầu & danh mục minh chứng", detail: "Đối chiếu tiêu chí kỹ thuật, bảo lãnh dự thầu và tài liệu đính kèm.", priority: "high", due_label: "Trước hạn nộp 3 ngày" },
  { title: "Cập nhật SOP quy trình nội bộ lên Kho tri thức", detail: "Rà soát phiên bản mới và ban hành cho đúng nhóm quyền.", priority: "low", due_label: "Cuối tháng" },
];

interface TaskReport {
  summary: { total: number; todo: number; doing: number; done: number; goals: number; completion_rate_pct: number };
  by_assignee: { name: string; todo: number; doing: number; done: number }[];
  by_priority: { high: number; medium: number; low: number };
  activity_logs: { id: number; action: string; resource_id: string; actor_role: string; metadata: Record<string, unknown>; created_at: string | null }[];
}

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <TasksInner />
    </Suspense>
  );
}

function TasksInner() {
  const { boot } = useSession();
  const params = useSearchParams();
  const subTab = params.get("tab") || "plans";

  const { data, loading, reload } = useFetch<{ tasks: TaskItem[] }>("/tasks");
  const report = useFetch<TaskReport>("/tasks/report");

  const [tab, setTab] = useState("all");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [reminding, setReminding] = useState(false);
  const [remindRes, setRemindRes] = useState<{ reminded_count: number; inbox_message_id: number | null; summary: string } | null>(null);
  const [tplMsg, setTplMsg] = useState("");

  const all = useMemo(() => data?.tasks ?? [], [data]);
  const rows = all.filter((t) => {
    if (tab === "goals") return t.is_goal;
    if (tab === "done") return t.status === "done";
    if (tab === "mine") return !t.is_goal && t.status !== "done";
    return true;
  });

  async function cycleStatus(t: TaskItem, nextStatus?: "todo" | "doing" | "done") {
    const next = nextStatus ?? (t.status === "todo" ? "doing" : t.status === "doing" ? "done" : "todo");
    await api(`/tasks/${t.id}`, { method: "PATCH", json: { status: next } });
    await Promise.all([reload(), report.reload()]);
  }

  async function createFromTemplate(tpl: typeof TASK_TEMPLATES[number]) {
    setTplMsg("");
    await api("/tasks", { method: "POST", json: { ...tpl, is_goal: false } });
    setTplMsg(`Đã tạo đầu việc "${tpl.title}" vào bảng kế hoạch.`);
    await Promise.all([reload(), report.reload()]);
  }

  async function runAiRemind() {
    setReminding(true);
    setRemindRes(null);
    try {
      const res = await api<{ reminded_count: number; inbox_message_id: number | null; summary: string }>("/tasks/remind", { method: "POST" });
      setRemindRes(res);
      await report.reload();
    } finally {
      setReminding(false);
    }
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Việc của tôi &amp; Mục tiêu</h1>
          <p className="page-sub">Quản lý Kanban, mẫu việc định kỳ, nhắc việc AI, nhật ký và báo cáo hiệu suất phòng ban.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Thêm việc mới</Button>
      </div>

      <SubNavBar
        defaultTab="plans"
        tabs={[
          { id: "plans", label: "Kế hoạch" },
          { id: "templates", label: "Mẫu & việc định kỳ" },
          { id: "automation", label: "Nhắc việc tự động" },
          { id: "activity", label: "Nhật ký công việc" },
          { id: "report", label: "Báo cáo công việc" },
          { id: "insights", label: "Phân tích báo cáo" },
        ]}
      />

      {subTab === "plans" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="all">Tất cả ({all.length})</TabsTrigger>
                <TabsTrigger value="mine">Chưa xong ({all.filter((t) => !t.is_goal && t.status !== "done").length})</TabsTrigger>
                <TabsTrigger value="goals">Mục tiêu ({all.filter((t) => t.is_goal).length})</TabsTrigger>
                <TabsTrigger value="done">Hoàn thành ({all.filter((t) => t.status === "done").length})</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex items-center gap-1 rounded-md border border-line bg-white p-0.5">
              <button type="button" onClick={() => setViewMode("kanban")} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === "kanban" ? "bg-brand-50 text-brand" : "text-ink-muted"}`}>
                <Columns3 size={13} /> Kanban
              </button>
              <button type="button" onClick={() => setViewMode("list")} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${viewMode === "list" ? "bg-brand-50 text-brand" : "text-ink-muted"}`}>
                <List size={13} /> Danh sách
              </button>
            </div>
          </div>

          {loading && <p className="text-sm text-ink-muted">Đang tải công việc…</p>}

          {viewMode === "kanban" ? (
            <div className="grid gap-3 md:grid-cols-3">
              {([
                { key: "todo", title: "Chờ làm", tone: "gray" as const },
                { key: "doing", title: "Đang làm", tone: "amber" as const },
                { key: "done", title: "Hoàn thành", tone: "green" as const },
              ]).map((col) => {
                const colRows = rows.filter((t) => t.status === col.key);
                return (
                  <Card key={col.key} className="p-3 space-y-2.5 bg-slate-50/70">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">{col.title}</span>
                      <Badge tone={col.tone}>{colRows.length}</Badge>
                    </div>
                    <div className="space-y-2">
                      {colRows.length === 0 && <p className="py-6 text-center text-xs text-ink-muted">Trống</p>}
                      {colRows.map((t) => (
                        <div key={t.id} className="rounded-lg border border-line bg-white p-3 space-y-2 shadow-xs">
                          <div className="flex items-start justify-between gap-2">
                            <button type="button" onClick={() => setEditing(t)} className="text-left text-sm font-medium hover:text-brand">
                              {t.title}
                            </button>
                            <Badge tone={PRIORITY_TONE[t.priority] ?? "gray"}>{PRIORITY_LABEL[t.priority] ?? t.priority}</Badge>
                          </div>
                          <p className="text-xs text-ink-muted">{t.assignee_name} · Hạn: {t.due_label}</p>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {col.key !== "todo" && <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => void cycleStatus(t, "todo")}>Chờ làm</Button>}
                            {col.key !== "doing" && <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => void cycleStatus(t, "doing")}>Đang làm</Button>}
                            {col.key !== "done" && <Button size="sm" variant="soft" className="h-6 px-2 text-[11px]" onClick={() => void cycleStatus(t, "done")}>Hoàn thành</Button>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="divide-y divide-line">
              {rows.length === 0 && <p className="p-4 text-sm text-ink-muted">Chưa có công việc nào trong mục này.</p>}
              {rows.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center gap-3 p-3.5">
                  <button type="button" onClick={() => void cycleStatus(t)} className="text-brand hover:opacity-80" aria-label={`Đổi trạng thái ${t.title}`}>
                    {t.status === "done" ? <CheckCircle2 size={18} className="text-emerald-600" /> : t.status === "doing" ? <Clock size={18} className="text-amber-600" /> : <Circle size={18} className="text-slate-400" />}
                  </button>
                  <button type="button" onClick={() => setEditing(t)} className="min-w-0 flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={"text-sm font-medium " + (t.status === "done" ? "text-ink-muted line-through" : "text-ink")}>{t.title}</p>
                      {t.is_goal && <Badge tone="blue"><Target size={11} /> Mục tiêu</Badge>}
                      <Badge tone={PRIORITY_TONE[t.priority] ?? "gray"}>{PRIORITY_LABEL[t.priority] ?? t.priority}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">{t.detail || "Không có ghi chú"} · Phụ trách: {t.assignee_name} · Hạn: {t.due_label}</p>
                  </button>
                  <Badge tone={t.status === "done" ? "green" : t.status === "doing" ? "amber" : "gray"}>
                    {t.status === "done" ? "Hoàn thành" : t.status === "doing" ? "Đang làm" : "Chờ làm"}
                  </Badge>
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      {subTab === "templates" && (
        <div className="space-y-3">
          {tplMsg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{tplMsg}</p>}
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {TASK_TEMPLATES.map((tpl, idx) => (
              <Card key={idx} className="p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={PRIORITY_TONE[tpl.priority] ?? "gray"}>{PRIORITY_LABEL[tpl.priority]}</Badge>
                    <span className="text-2xs text-ink-muted">{tpl.due_label}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{tpl.title}</p>
                  <p className="mt-1 text-xs text-slate-600">{tpl.detail}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => void createFromTemplate(tpl)}><Plus size={13} /> Tạo từ mẫu</Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {subTab === "automation" && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Nhắc việc thông minh bằng AI Agent</h2>
              <p className="text-xs text-ink-muted">Agent rà soát các đầu việc chưa hoàn thành, tóm tắt mức ưu tiên và gửi thông báo thẳng vào Hộp thư nội bộ.</p>
            </div>
            <Button disabled={reminding} onClick={() => void runAiRemind()}>
              {reminding ? <Loader2 size={14} className="animate-spin" /> : <BellRing size={14} />}
              {reminding ? "Agent đang tổng hợp..." : "Chạy Agent nhắc việc ngay"}
            </Button>
          </div>
          {remindRes && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-2">
              <p className="font-semibold text-emerald-900">Đã gửi nhắc việc cho {remindRes.reminded_count} đầu việc đang mở</p>
              <p className="whitespace-pre-line text-slate-800">{remindRes.summary}</p>
              {remindRes.inbox_message_id && (
                <Link href="/inbox?view=dm" className="inline-block font-semibold text-emerald-800 underline">Mở Hộp thư xem thông báo →</Link>
              )}
            </div>
          )}
        </Card>
      )}

      {subTab === "activity" && (
        <Card className="divide-y divide-line">
          <div className="p-3.5 text-xs font-semibold text-ink-muted">Nhật ký thao tác công việc gần nhất</div>
          {(report.data?.activity_logs ?? []).length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">Chưa có nhật ký thay đổi công việc nào.</p>
          ) : (
            (report.data?.activity_logs ?? []).map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <span className="font-semibold">{l.action}</span> · Đối tượng <span className="font-mono">{l.resource_id}</span>
                  <span className="text-ink-muted"> (Vai trò: {l.actor_role})</span>
                </div>
                <span className="text-ink-muted">{fmtDate(l.created_at)}</span>
              </div>
            ))
          )}
        </Card>
      )}

      {subTab === "report" && report.data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card><CardBody><p className="text-title font-semibold">{report.data.summary.total}</p><p className="text-xs text-ink-muted">Tổng đầu việc</p></CardBody></Card>
            <Card><CardBody><p className="text-title font-semibold text-emerald-700">{report.data.summary.completion_rate_pct}%</p><p className="text-xs text-ink-muted">Tỷ lệ hoàn thành</p></CardBody></Card>
            <Card><CardBody><p className="text-title font-semibold text-amber-700">{report.data.summary.doing}</p><p className="text-xs text-ink-muted">Đang triển khai</p></CardBody></Card>
            <Card><CardBody><p className="text-title font-semibold text-brand">{report.data.summary.goals}</p><p className="text-xs text-ink-muted">Mục tiêu đơn vị</p></CardBody></Card>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-ink-muted">
                <tr><th className="px-4 py-2.5">Nhân sự phụ trách</th><th className="px-3 py-2.5 text-right">Chờ làm</th><th className="px-3 py-2.5 text-right">Đang làm</th><th className="px-3 py-2.5 text-right">Hoàn thành</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {report.data.by_assignee.map((r) => (
                  <tr key={r.name}>
                    <td className="px-4 py-2.5 font-medium">{r.name}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{r.todo}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-amber-700 font-medium">{r.doing}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700 font-medium">{r.done}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {subTab === "insights" && report.data && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <Card><CardBody><p className="text-title font-semibold text-red-700">{report.data.by_priority.high}</p><p className="text-xs text-ink-muted">Việc ưu tiên cao</p></CardBody></Card>
            <Card><CardBody><p className="text-title font-semibold text-amber-700">{report.data.by_priority.medium}</p><p className="text-xs text-ink-muted">Việc trung bình</p></CardBody></Card>
            <Card><CardBody><p className="text-title font-semibold">{report.data.by_priority.low}</p><p className="text-xs text-ink-muted">Việc ưu tiên thấp</p></CardBody></Card>
          </div>
          <Card className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Các việc ưu tiên cao cần xử lý gấp</p>
              <Link href="/chat?agent=exec_brief&prompt=Phân+tích+tải+công+việc+hiện+tại+và+đề+xuất+ưu+tiên+xử+lý" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
                <Sparkles size={13} /> Hỏi Agent phân tích sâu →
              </Link>
            </div>
            <ul className="divide-y divide-line text-xs">
              {all.filter((t) => t.priority === "high" && t.status !== "done").map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2">
                  <span className="font-medium">{t.title}</span>
                  <span className="text-ink-muted">{t.assignee_name} · {t.due_label}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {creating && <CreateTaskDialog canGoal={boot.role !== "staff"} onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await Promise.all([reload(), report.reload()]); }} />}
      {editing && (
        <TaskDetailDrawer
          task={editing}
          onClose={() => setEditing(null)}
          onDone={async () => { setEditing(null); await Promise.all([reload(), report.reload()]); }}
        />
      )}
    </div>
  );
}

function TaskDetailDrawer({ task, onClose, onDone }: { task: TaskItem; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    title: task.title, detail: task.detail, status: task.status,
    priority: task.priority, assignee_name: task.assignee_name, due_label: task.due_label,
  });
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/tasks/${task.id}`, { method: "PATCH", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/tasks/${task.id}`, { method: "DELETE" });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <SheetContent title={`Chi tiết công việc #${task.id}`}>
        <form onSubmit={(e) => void save(e)} className="scroll-thin flex-1 overflow-y-auto p-5 pr-12 space-y-3 text-sm">
          <div><Label>Tiêu đề</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></div>
          <div><Label>Mô tả chi tiết</Label><Textarea value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} className="min-h-[90px]" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Trạng thái</Label><Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="todo">Chờ làm</option><option value="doing">Đang làm</option><option value="done">Hoàn thành</option></Select></div>
            <div><Label>Mức ưu tiên</Label><Select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}><option value="high">Cao</option><option value="medium">Trung bình</option><option value="low">Thấp</option></Select></div>
            <div><Label>Người phụ trách</Label><Input value={f.assignee_name} onChange={(e) => setF({ ...f, assignee_name: e.target.value })} /></div>
            <div><Label>Hạn xử lý</Label><Input value={f.due_label} onChange={(e) => setF({ ...f, due_label: e.target.value })} /></div>
          </div>
          <div className="flex items-center justify-between pt-3">
            <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void remove()}><Trash2 size={13} /> Xóa việc</Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Đóng</Button>
              <Button type="submit" disabled={busy}>Lưu thay đổi</Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Dialog>
  );
}

function CreateTaskDialog({ canGoal, onClose, onDone }: { canGoal: boolean; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ title: "", detail: "", priority: "medium", due_label: "Trong tuần", is_goal: false });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api("/tasks", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Thêm công việc mới" description="Lưu trực tiếp vào không gian làm việc của đơn vị.">
        <div className="space-y-3">
          <div><Label htmlFor="tk-title">Tên công việc</Label><Input id="tk-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div><Label htmlFor="tk-det">Mô tả chi tiết</Label><Textarea id="tk-det" value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="tk-pri">Mức ưu tiên</Label><Select id="tk-pri" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}><option value="high">Cao</option><option value="medium">Trung bình</option><option value="low">Thấp</option></Select></div>
            <div><Label htmlFor="tk-due">Hạn xử lý</Label><Input id="tk-due" value={f.due_label} onChange={(e) => setF({ ...f, due_label: e.target.value })} /></div>
          </div>
          {canGoal && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={f.is_goal} onChange={(e) => setF({ ...f, is_goal: e.target.checked })} />
              Đánh dấu là Mục tiêu giao cho đơn vị / phòng ban
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.title.trim().length < 2} onClick={() => void save()}>Lưu công việc</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
