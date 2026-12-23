"use client";

import { useState } from "react";
import { Folders, Pin, PinOff, Plus } from "lucide-react";
import { api, type ProjectItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function ProjectsPage() {
  const { refresh } = useSession();
  const { data, loading, reload } = useFetch<{ projects: ProjectItem[] }>("/projects");
  const [creating, setCreating] = useState(false);

  async function togglePin(p: ProjectItem) {
    await api(`/projects/${p.id}`, { method: "PATCH", json: { is_pinned: !p.is_pinned } });
    await Promise.all([reload(), refresh()]);
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Dự án</h1>
          <p className="page-sub">Theo dõi tiến độ dự án trọng điểm. Ghim dự án để truy cập nhanh ngay trên thanh bên.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo dự án</Button>
      </div>
      <div className="mt-3">
        <SubNavBar
          defaultTab="timeline"
          tabs={[
            { id: "timeline", label: "Tiến độ dự án" },
            { id: "team", label: "Tải việc của nhóm" },
            { id: "authority", label: "Phân công và ủy quyền" },
            { id: "documents", label: "Tài liệu dự án" },
          ]}
        />
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải dự án…</p>}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(data?.projects ?? []).map((p) => (
          <Card key={p.id} className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Folders size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-ink-muted">{p.code}</span>
                  <Badge tone={p.status === "done" ? "green" : "blue"}>{p.status === "done" ? "Hoàn thành" : "Đang chạy"}</Badge>
                </div>
                <p className="truncate text-sm font-semibold">{p.name}</p>
                <p className="text-xs text-ink-muted">{p.department} · Phụ trách: {p.owner_name} · Hạn: {p.deadline}</p>
              </div>
              <Button size="sm" variant={p.is_pinned ? "soft" : "outline"} onClick={() => void togglePin(p)} title={p.is_pinned ? "Bỏ ghim khỏi thanh bên" : "Ghim lên thanh bên"}>
                {p.is_pinned ? <PinOff size={13} /> : <Pin size={13} />}
              </Button>
            </div>
            <p className="text-xs text-slate-600">{p.summary || "Chưa có mô tả."}</p>
            <div>
              <div className="mb-1 flex justify-between text-2xs text-ink-muted"><span>Tiến độ</span><span className="tabular-nums font-medium">{p.progress_pct}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${p.progress_pct}%` }} /></div>
            </div>
          </Card>
        ))}
      </div>

      {creating && <CreateProjectDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await Promise.all([reload(), refresh()]); }} />}
    </div>
  );
}

function CreateProjectDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ code: "", name: "", department: "", deadline: "31/01/2027", summary: "" });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api("/projects", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Tạo dự án mới" description="Dự án mới có thể ghim lên thanh bên cho cả đơn vị.">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="pj-c">Mã dự án</Label><Input id="pj-c" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="PRJ-NEW" /></div>
            <div><Label htmlFor="pj-d">Hạn hoàn thành</Label><Input id="pj-d" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div>
          </div>
          <div><Label htmlFor="pj-n">Tên dự án</Label><Input id="pj-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label htmlFor="pj-dp">Phòng ban</Label><Input id="pj-dp" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
          <div><Label htmlFor="pj-s">Tóm tắt</Label><Textarea id="pj-s" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.code.trim().length < 2 || f.name.trim().length < 2} onClick={() => void save()}>Tạo dự án</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
