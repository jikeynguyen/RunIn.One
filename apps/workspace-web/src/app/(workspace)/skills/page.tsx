"use client";

import { useMemo, useState } from "react";
import { Blocks, Plus, Search } from "lucide-react";
import { api, type SkillItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function SkillsPage() {
  const { boot } = useSession();
  const { data, loading, reload } = useFetch<{ skills: SkillItem[] }>("/skills");
  const canManage = boot.role !== "staff";
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [creating, setCreating] = useState(false);

  const skills = useMemo(() => data?.skills ?? [], [data]);
  const cats = useMemo(() => [...new Set(skills.map((s) => s.category))], [skills]);
  const shown = skills.filter((s) =>
    (!cat || s.category === cat) &&
    (!q.trim() || `${s.name} ${s.description} ${s.tool_scope}`.toLowerCase().includes(q.trim().toLowerCase()))
  );

  async function toggle(s: SkillItem) {
    await api(`/skills/${s.id}`, { method: "PATCH", json: { enabled: !s.enabled } });
    await reload();
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Kỹ năng của Agent (Skills)</h1>
          <p className="page-sub">Các năng lực thao tác đã chuẩn hóa cho Agent sử dụng qua MCP Gateway và Kho tri thức.</p>
        </div>
        {canManage && <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo kỹ năng mới</Button>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-64">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm kỹ năng, phạm vi MCP..." className="h-8 pl-7 text-xs" />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-8 rounded-md border border-line bg-white px-2 text-xs">
          <option value="">Tất cả nhóm</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading && <p className="text-sm text-ink-muted">Đang tải kỹ năng…</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {shown.map((s) => (
          <Card key={s.id} className="p-4 space-y-2.5">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Blocks size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{s.name}</p>
                  <Badge tone="blue">{s.category}</Badge>
                </div>
                <p className="text-xs text-ink-muted font-mono">{s.tool_scope}</p>
              </div>
              <Badge tone={s.enabled ? "green" : "gray"}>{s.enabled ? "Đang bật" : "Đã tắt"}</Badge>
            </div>
            <p className="text-xs text-slate-600">{s.description}</p>
            <div className="flex items-center justify-between pt-1 text-2xs text-ink-muted">
              <span>{s.requires_approval ? "Bắt buộc con người duyệt đầu ra" : "Chạy trực tiếp trong quyền"}</span>
              {canManage && (
                <Button size="sm" variant="outline" onClick={() => void toggle(s)}>{s.enabled ? "Tắt kỹ năng" : "Bật kỹ năng"}</Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {creating && <CreateSkillDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function CreateSkillDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ name: "", category: "Nghiệp vụ", tool_scope: "mcp.readonly", description: "", requires_approval: true });
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/skills", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Tạo kỹ năng AI mới" description="Khai báo năng lực mới để gán cho các Agent.">
        <form onSubmit={(e) => void save(e)} className="space-y-3 text-sm">
          <div><Label>Tên kỹ năng</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Nhóm</Label><Input value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></div>
            <div><Label>Phạm vi MCP</Label><Input value={f.tool_scope} onChange={(e) => setF({ ...f, tool_scope: e.target.value })} /></div>
          </div>
          <div><Label>Mô tả kỹ năng</Label><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required /></div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={f.requires_approval} onChange={(e) => setF({ ...f, requires_approval: e.target.checked })} />
            Bắt buộc người duyệt trước khi gửi ra ngoài
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>Lưu kỹ năng</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
