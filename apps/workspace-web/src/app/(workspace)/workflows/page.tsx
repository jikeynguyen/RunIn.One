"use client";

import { useState } from "react";
import { ArrowRight, Play, Plus, Workflow } from "lucide-react";
import { api, type WorkflowItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";

export default function WorkflowsPage() {
  const { data, loading, reload } = useFetch<{ workflows: WorkflowItem[] }>("/workflows");
  const [creating, setCreating] = useState(false);
  const [runningId, setRunningId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  async function runNow(w: WorkflowItem) {
    setMsg("");
    setRunningId(w.id);
    try {
      const res = await api<{ run_count: number; agent_name?: string; summary?: string }>(`/workflows/${w.id}/run`, { method: "POST" });
      const head = `Đã chạy "${w.name}" bằng ${res.agent_name || "AI Agent"} (tổng ${res.run_count} lượt).`;
      setMsg(res.summary ? `${head}\n${res.summary}` : head);
      await reload();
    } finally {
      setRunningId(null);
    }
  }

  async function toggle(w: WorkflowItem) {
    await api(`/workflows/${w.id}`, { method: "PATCH", json: { enabled: !w.enabled } });
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Quy trình tự động (Workflows)</h1>
          <p className="page-sub">Chuỗi bước phối hợp giữa Agent, MCP tra dữ liệu và điểm dừng chờ người duyệt.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo quy trình</Button>
      </div>
      <div className="mt-3">
        <SubNavBar
          defaultTab="design"
          tabs={[
            { id: "design", label: "Thiết kế quy trình" },
            { id: "ai", label: "Tạo quy trình với AI" },
            { id: "forms", label: "Biểu mẫu" },
            { id: "rules", label: "Quy tắc nghiệp vụ" },
            { id: "approvals", label: "Luồng phê duyệt" },
            { id: "automation", label: "Tự động hóa" },
            { id: "orchestrate", label: "Điều phối tác nhân" },
            { id: "monitor", label: "Giám sát quy trình" },
            { id: "analytics", label: "Phân tích hiệu suất" },
            { id: "library", label: "Thư viện quy trình" },
          ]}
        />
      </div>

      {msg && <p className="mt-3 whitespace-pre-line rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{msg}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải quy trình…</p>}

      <div className="mt-4 space-y-3">
        {(data?.workflows ?? []).map((w) => (
          <Card key={w.id} className="p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Workflow size={16} /></span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{w.name}</p>
                    <Badge tone={w.enabled ? "green" : "gray"}>{w.enabled ? "Đang bật" : "Tạm tắt"}</Badge>
                    {w.requires_approval && <Badge tone="amber">Có bước duyệt</Badge>}
                  </div>
                  <p className="text-xs text-ink-muted">Kích hoạt: {w.trigger_label} · Đã chạy {w.run_count} lượt</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => void toggle(w)}>{w.enabled ? "Tắt" : "Bật"}</Button>
                <Button size="sm" disabled={!w.enabled || runningId === w.id} onClick={() => void runNow(w)}><Play size={12} /> {runningId === w.id ? "Đang chạy Agent..." : "Chạy thử"}</Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-2xs">
              {w.steps.map((s, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5">
                  <span className="rounded border border-line bg-slate-50 px-2 py-1 font-medium text-slate-700">{idx + 1}. {s}</span>
                  {idx < w.steps.length - 1 && <ArrowRight size={12} className="text-slate-400" />}
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {creating && <CreateWorkflowDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function CreateWorkflowDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ name: "", trigger_label: "Khi có yêu cầu mới", steps: "Tiếp nhận, Tra cứu nội bộ, Trình duyệt", requires_approval: true });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api("/workflows", { method: "POST", json: { ...f, steps: f.steps.split(",").map((s) => s.trim()).filter(Boolean) } });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Tạo quy trình mới" description="Các bước cách nhau bằng dấu phẩy.">
        <div className="space-y-3">
          <div><Label htmlFor="wf-n">Tên quy trình</Label><Input id="wf-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label htmlFor="wf-t">Điều kiện kích hoạt</Label><Input id="wf-t" value={f.trigger_label} onChange={(e) => setF({ ...f, trigger_label: e.target.value })} /></div>
          <div><Label htmlFor="wf-s">Các bước thực hiện</Label><Input id="wf-s" value={f.steps} onChange={(e) => setF({ ...f, steps: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={f.requires_approval} onChange={(e) => setF({ ...f, requires_approval: e.target.checked })} />
            Bắt buộc người duyệt trước khi gửi ra ngoài
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.name.trim().length < 2} onClick={() => void save()}>Lưu quy trình</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
