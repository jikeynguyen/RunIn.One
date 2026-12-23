"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Clock, Plus, Target } from "lucide-react";
import { api, type TaskItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PRIORITY_TONE: Record<string, "red" | "amber" | "gray"> = { high: "red", medium: "amber", low: "gray" };
const PRIORITY_LABEL: Record<string, string> = { high: "Ưu tiên cao", medium: "Trung bình", low: "Thấp" };

export default function TasksPage() {
  const { boot } = useSession();
  const { data, loading, reload } = useFetch<{ tasks: TaskItem[] }>("/tasks");
  const [tab, setTab] = useState("all");
  const [creating, setCreating] = useState(false);

  const all = data?.tasks ?? [];
  const rows = all.filter((t) => {
    if (tab === "goals") return t.is_goal;
    if (tab === "done") return t.status === "done";
    if (tab === "mine") return !t.is_goal && t.status !== "done";
    return true;
  });

  async function cycleStatus(t: TaskItem) {
    const next = t.status === "todo" ? "doing" : t.status === "doing" ? "done" : "todo";
    await api(`/tasks/${t.id}`, { method: "PATCH", json: { status: next } });
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Việc của tôi &amp; Mục tiêu</h1>
          <p className="page-sub">Theo dõi đầu việc cá nhân, hạn xử lý và các mục tiêu được giao theo phòng ban.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Thêm việc mới</Button>
      </div>
      <div className="mt-3">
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
      </div>

      <div className="mt-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">Tất cả ({all.length})</TabsTrigger>
            <TabsTrigger value="mine">Đang làm ({all.filter((t) => !t.is_goal && t.status !== "done").length})</TabsTrigger>
            <TabsTrigger value="goals">Mục tiêu ({all.filter((t) => t.is_goal).length})</TabsTrigger>
            <TabsTrigger value="done">Hoàn thành ({all.filter((t) => t.status === "done").length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải công việc…</p>}

      <Card className="mt-4 divide-y divide-line">
        {rows.length === 0 && <p className="p-4 text-sm text-ink-muted">Chưa có công việc nào trong mục này.</p>}
        {rows.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-3 p-3.5">
            <button
              type="button"
              onClick={() => void cycleStatus(t)}
              className="text-brand hover:opacity-80"
              aria-label={`Đổi trạng thái ${t.title}`}
            >
              {t.status === "done" ? <CheckCircle2 size={18} className="text-emerald-600" /> : t.status === "doing" ? <Clock size={18} className="text-amber-600" /> : <Circle size={18} className="text-slate-400" />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className={"text-sm font-medium " + (t.status === "done" ? "text-ink-muted line-through" : "text-ink")}>{t.title}</p>
                {t.is_goal && <Badge tone="blue"><Target size={11} /> Mục tiêu</Badge>}
                <Badge tone={PRIORITY_TONE[t.priority] ?? "gray"}>{PRIORITY_LABEL[t.priority] ?? t.priority}</Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{t.detail || "Không có ghi chú"} · Phụ trách: {t.assignee_name} · Hạn: {t.due_label}</p>
            </div>
            <Badge tone={t.status === "done" ? "green" : t.status === "doing" ? "amber" : "gray"}>
              {t.status === "done" ? "Hoàn thành" : t.status === "doing" ? "Đang làm" : "Chờ làm"}
            </Badge>
          </div>
        ))}
      </Card>

      {creating && <CreateTaskDialog canGoal={boot.role !== "staff"} onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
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
