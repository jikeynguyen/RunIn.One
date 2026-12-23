"use client";

import { useState } from "react";
import { CalendarClock, Play, Plus } from "lucide-react";
import { api, type RoutineItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function RoutinesPage() {
  const { data, loading, reload } = useFetch<{ routines: RoutineItem[] }>("/routines");
  const [creating, setCreating] = useState(false);
  const [runningId, setRunningId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  async function runNow(r: RoutineItem) {
    setMsg("");
    setRunningId(r.id);
    try {
      const res = await api<{ agent_name?: string; summary?: string }>(`/routines/${r.id}/run`, { method: "POST" });
      const head = `Đã kích hoạt lịch "${r.name}" bằng ${res.agent_name || "AI Agent"} (đã gửi báo cáo vào Hộp thư).`;
      setMsg(res.summary ? `${head}\n${res.summary}` : head);
      await reload();
    } finally {
      setRunningId(null);
    }
  }

  async function toggle(r: RoutineItem) {
    await api(`/routines/${r.id}`, { method: "PATCH", json: { enabled: !r.enabled } });
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Lịch tự động (Routines)</h1>
          <p className="page-sub">Tác vụ định kỳ cho Agent tổng hợp báo cáo sáng, đối soát tồn kho và nhắc việc trễ hạn.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Thêm lịch tự động</Button>
      </div>

      {msg && <p className="mt-3 whitespace-pre-line rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{msg}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải lịch tự động…</p>}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(data?.routines ?? []).map((r) => (
          <Card key={r.id} className="p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><CalendarClock size={16} /></span>
                <div>
                  <p className="text-sm font-semibold">{r.name}</p>
                  <p className="text-xs text-ink-muted">{r.schedule_label} · Agent: {r.agent_key}</p>
                </div>
              </div>
              <Badge tone={r.enabled ? "green" : "gray"}>{r.enabled ? "Đang bật" : "Tạm dừng"}</Badge>
            </div>
            <p className="text-xs text-slate-600">{r.prompt}</p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => void toggle(r)}>{r.enabled ? "Tạm dừng" : "Bật"}</Button>
              <Button size="sm" disabled={!r.enabled || runningId === r.id} onClick={() => void runNow(r)}><Play size={12} /> {runningId === r.id ? "Đang chạy Agent..." : "Chạy ngay"}</Button>
            </div>
          </Card>
        ))}
      </div>

      {creating && <CreateRoutineDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function CreateRoutineDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ name: "", schedule_label: "08:30 · Thứ Hai hằng tuần", agent_key: "exec_brief", prompt: "" });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api("/routines", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Thêm lịch tự động mới" description="Cấu hình thời điểm và nội dung Agent sẽ tổng hợp định kỳ.">
        <div className="space-y-3">
          <div><Label htmlFor="rt-n">Tên lịch</Label><Input id="rt-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label htmlFor="rt-s">Chu kỳ chạy</Label><Input id="rt-s" value={f.schedule_label} onChange={(e) => setF({ ...f, schedule_label: e.target.value })} /></div>
          <div><Label htmlFor="rt-p">Yêu cầu gửi Agent</Label><Textarea id="rt-p" value={f.prompt} onChange={(e) => setF({ ...f, prompt: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.name.trim().length < 2 || f.prompt.trim().length < 2} onClick={() => void save()}>Lưu lịch</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
