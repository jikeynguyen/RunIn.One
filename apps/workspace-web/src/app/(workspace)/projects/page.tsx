"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileText, Folders, Pencil, Pin, PinOff, Plus, ShieldCheck } from "lucide-react";
import { api, type ProjectItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { STATUS_LABEL } from "@/lib/utils";

interface ProjectsOverview {
  projects: ProjectItem[];
  team_workload: { name: string; todo: number; doing: number; done: number }[];
  documents: { id: number; title: string; issuer: string; version: string; effective_date: string }[];
  requests: { id: number; request_code: string; title: string; status: string; app_key: string }[];
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <ProjectsInner />
    </Suspense>
  );
}

function ProjectsInner() {
  const { refresh } = useSession();
  const params = useSearchParams();
  const subTab = params.get("tab") || "timeline";

  const { data, loading, reload } = useFetch<{ projects: ProjectItem[] }>("/projects");
  const overview = useFetch<ProjectsOverview>("/projects/overview");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ProjectItem | null>(null);

  async function togglePin(p: ProjectItem) {
    await api(`/projects/${p.id}`, { method: "PATCH", json: { is_pinned: !p.is_pinned } });
    await Promise.all([reload(), overview.reload(), refresh()]);
  }

  async function bumpProgress(p: ProjectItem, delta: number) {
    const next = Math.max(0, Math.min(100, p.progress_pct + delta));
    await api(`/projects/${p.id}`, { method: "PATCH", json: { progress_pct: next, status: next === 100 ? "done" : "active" } });
    await Promise.all([reload(), overview.reload()]);
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Dự án</h1>
          <p className="page-sub">Theo dõi tiến độ, tải việc của nhóm, phân công thẩm quyền và tài liệu dự án trọng điểm.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo dự án</Button>
      </div>

      <SubNavBar
        defaultTab="timeline"
        tabs={[
          { id: "timeline", label: "Tiến độ dự án" },
          { id: "team", label: "Tải việc của nhóm" },
          { id: "authority", label: "Phân công và ủy quyền" },
          { id: "documents", label: "Tài liệu dự án" },
        ]}
      />

      {loading && <p className="text-sm text-ink-muted">Đang tải dự án…</p>}

      {subTab === "timeline" && (
        <div className="grid gap-3 md:grid-cols-2">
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
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline" onClick={() => setEditing(p)} title="Sửa dự án"><Pencil size={13} /></Button>
                  <Button size="sm" variant={p.is_pinned ? "soft" : "outline"} onClick={() => void togglePin(p)} title={p.is_pinned ? "Bỏ ghim" : "Ghim lên thanh bên"}>
                    {p.is_pinned ? <PinOff size={13} /> : <Pin size={13} />}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-slate-600">{p.summary || "Chưa có mô tả."}</p>
              <div>
                <div className="mb-1 flex items-center justify-between text-2xs text-ink-muted">
                  <span>Tiến độ</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => void bumpProgress(p, -10)} className="rounded border border-line px-1.5 hover:bg-slate-50">-10%</button>
                    <span className="tabular-nums font-medium text-ink">{p.progress_pct}%</span>
                    <button type="button" onClick={() => void bumpProgress(p, 10)} className="rounded border border-line px-1.5 hover:bg-slate-50">+10%</button>
                  </div>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${p.progress_pct}%` }} /></div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {subTab === "team" && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-sm font-semibold">Phân bổ tải việc nhân sự dự án</span>
            <Link href="/tasks" className="text-xs font-medium text-brand hover:underline">Mở bảng Công việc →</Link>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-ink-muted">
              <tr><th className="px-4 py-2.5">Thành viên</th><th className="px-3 py-2.5 text-right">Chờ làm</th><th className="px-3 py-2.5 text-right">Đang làm</th><th className="px-3 py-2.5 text-right">Hoàn thành</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(overview.data?.team_workload ?? []).map((w) => (
                <tr key={w.name}>
                  <td className="px-4 py-2.5 font-medium">{w.name}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{w.todo}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-amber-700 font-medium">{w.doing}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700 font-medium">{w.done}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {subTab === "authority" && (
        <Card className="divide-y divide-line">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-semibold">Phân công chủ trì &amp; Ủy quyền phê duyệt dự án</span>
            <Link href="/security" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"><ShieldCheck size={13} /> Ma trận thẩm quyền</Link>
          </div>
          {(data?.projects ?? []).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div>
                <p className="text-sm font-semibold">{p.code} · {p.name}</p>
                <p className="text-ink-muted">Phòng chủ trì: <b>{p.department}</b> · Trưởng dự án: <b>{p.owner_name}</b></p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="blue">Trong hạn mức: Trưởng phòng</Badge>
                <Badge tone="amber">Vượt ngưỡng (&gt;10% / &gt;100tr): CEO</Badge>
              </div>
            </div>
          ))}
        </Card>
      )}

      {subTab === "documents" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="divide-y divide-line">
            <div className="px-4 py-3 text-sm font-semibold">Tài liệu Kho tri thức liên quan</div>
            {(overview.data?.documents ?? []).map((d) => (
              <Link key={d.id} href={`/knowledge?doc=${d.id}`} className="flex items-center justify-between gap-2 px-4 py-3 text-xs hover:bg-slate-50">
                <div className="flex min-w-0 items-center gap-2"><FileText size={14} className="shrink-0 text-brand" /><span className="truncate font-medium text-sm">{d.title}</span></div>
                <span className="shrink-0 text-ink-muted">{d.version}</span>
              </Link>
            ))}
          </Card>
          <Card className="divide-y divide-line">
            <div className="px-4 py-3 text-sm font-semibold">Phiếu nghiệp vụ &amp; Đề xuất gần đây</div>
            {(overview.data?.requests ?? []).map((r) => (
              <Link key={r.id} href={`/approvals?code=${encodeURIComponent(r.request_code)}`} className="flex items-center justify-between gap-2 px-4 py-3 text-xs hover:bg-slate-50">
                <span className="truncate font-medium">{r.request_code} · {r.title}</span>
                <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status] ?? r.status}</Badge>
              </Link>
            ))}
          </Card>
        </div>
      )}

      {creating && <CreateProjectDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await Promise.all([reload(), overview.reload(), refresh()]); }} />}
      {editing && <EditProjectDrawer project={editing} onClose={() => setEditing(null)} onDone={async () => { setEditing(null); await Promise.all([reload(), overview.reload(), refresh()]); }} />}
    </div>
  );
}

function EditProjectDrawer({ project, onClose, onDone }: { project: ProjectItem; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    name: project.name, department: project.department, owner_name: project.owner_name,
    status: project.status, progress_pct: project.progress_pct, deadline: project.deadline, summary: project.summary,
  });
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/projects/${project.id}`, { method: "PATCH", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <SheetContent title={`Chỉnh sửa dự án ${project.code}`}>
        <form onSubmit={(e) => void save(e)} className="scroll-thin flex-1 overflow-y-auto p-5 pr-12 space-y-3 text-sm">
          <div><Label>Tên dự án</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Phòng ban</Label><Input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
            <div><Label>Phụ trách</Label><Input value={f.owner_name} onChange={(e) => setF({ ...f, owner_name: e.target.value })} /></div>
            <div><Label>Trạng thái</Label><Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="active">Đang chạy</option><option value="review">Đang nghiệm thu</option><option value="done">Hoàn thành</option></Select></div>
            <div><Label>Tiến độ (%)</Label><Input type="number" min={0} max={100} value={f.progress_pct} onChange={(e) => setF({ ...f, progress_pct: Number(e.target.value) })} /></div>
          </div>
          <div><Label>Hạn hoàn thành</Label><Input value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div>
          <div><Label>Tóm tắt</Label><Textarea value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>Lưu thay đổi</Button>
          </div>
        </form>
      </SheetContent>
    </Dialog>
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
