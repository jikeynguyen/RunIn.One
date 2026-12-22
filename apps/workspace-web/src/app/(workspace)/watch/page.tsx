"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Newspaper, Plus } from "lucide-react";
import { api, type WatchItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function WatchPage() {
  const { data, loading, reload } = useFetch<{ notices: WatchItem[] }>("/watch");
  const [tab, setTab] = useState("new");
  const [creating, setCreating] = useState(false);

  const all = data?.notices ?? [];
  const rows = all.filter((n) => (tab === "all" ? true : n.status === tab));

  async function setStatus(id: number, status: string) {
    await api(`/watch/${id}`, { method: "PATCH", json: { status } });
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Theo dõi văn bản &amp; thay đổi</h1>
          <p className="page-sub">Cập nhật quy chế nội bộ, chính sách bán hàng và văn bản pháp quy ảnh hưởng tới vận hành.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Thêm thông báo</Button>
      </div>

      <div className="mt-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="new">Mới ({all.filter((n) => n.status === "new").length})</TabsTrigger>
            <TabsTrigger value="reviewed">Đã xem ({all.filter((n) => n.status === "reviewed").length})</TabsTrigger>
            <TabsTrigger value="all">Tất cả ({all.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải thông báo…</p>}

      <div className="mt-4 space-y-3">
        {rows.length === 0 && !loading && <Card className="p-6 text-center text-sm text-ink-muted">Không có văn bản mới cần xử lý.</Card>}
        {rows.map((w) => (
          <Card key={w.id} className="p-4 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Newspaper size={15} /></span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-ink-muted">{w.code}</span>
                    <Badge tone="blue">{w.category}</Badge>
                    <Badge tone={w.status === "new" ? "amber" : "green"}>{w.status === "new" ? "Mới" : "Đã xem"}</Badge>
                  </div>
                  <p className="mt-0.5 text-sm font-semibold">{w.title}</p>
                  <p className="text-xs text-ink-muted">{w.issuer} · Hiệu lực: {w.effective_date}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {w.document_id && <Link href={`/knowledge?doc=${w.document_id}`} className="text-xs font-medium text-brand hover:underline">Mở văn bản</Link>}
                {w.status === "new" && (
                  <Button size="sm" variant="outline" onClick={() => void setStatus(w.id, "reviewed")}><Check size={13} /> Đánh dấu đã xem</Button>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-600">{w.impact_summary}</p>
          </Card>
        ))}
      </div>

      {creating && <CreateWatchDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function CreateWatchDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ code: "", title: "", issuer: "", category: "Quy định", effective_date: "Hiệu lực ngay", impact_summary: "" });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api("/watch", { method: "POST", json: f });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Thêm văn bản theo dõi" description="Gửi thông báo thay đổi quy định tới toàn bộ đơn vị.">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="wt-c">Số hiệu</Label><Input id="wt-c" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="QD-2026-09" /></div>
            <div><Label htmlFor="wt-e">Ngày hiệu lực</Label><Input id="wt-e" value={f.effective_date} onChange={(e) => setF({ ...f, effective_date: e.target.value })} /></div>
          </div>
          <div><Label htmlFor="wt-t">Tiêu đề</Label><Input id="wt-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div><Label htmlFor="wt-i">Đơn vị ban hành</Label><Input id="wt-i" value={f.issuer} onChange={(e) => setF({ ...f, issuer: e.target.value })} /></div>
          <div><Label htmlFor="wt-s">Tóm tắt tác động</Label><Textarea id="wt-s" value={f.impact_summary} onChange={(e) => setF({ ...f, impact_summary: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.code.trim().length < 2 || f.title.trim().length < 2} onClick={() => void save()}>Lưu thông báo</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
