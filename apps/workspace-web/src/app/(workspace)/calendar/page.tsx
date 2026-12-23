"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Plus, Trash2, Users } from "lucide-react";
import { api, type CalendarEventItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function CalendarPage() {
  const { data, loading, reload } = useFetch<{ events: CalendarEventItem[] }>("/calendar");
  const [creating, setCreating] = useState(false);

  async function remove(id: number) {
    await api(`/calendar/${id}`, { method: "DELETE" });
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Lịch &amp; cuộc họp</h1>
          <p className="page-sub">Quản lý lịch họp chốt báo giá, khảo sát thực địa và giao ban đơn vị.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings/connections" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Liên kết Lịch Google →</Link>
          <Button onClick={() => setCreating(true)}><Plus size={15} /> Đặt lịch họp</Button>
        </div>
      </div>
      <div className="mt-3">
        <SubNavBar
          defaultTab="meetings"
          tabs={[
            { id: "planner", label: "Sắp lịch thông minh" },
            { id: "meetings", label: "Lịch họp" },
            { id: "minutes", label: "Trợ lý cuộc họp" },
          ]}
        />
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải lịch họp…</p>}

      <div className="mt-4 space-y-3">
        {(data?.events ?? []).map((ev) => (
          <Card key={ev.id} className="flex flex-wrap items-start gap-4 p-4">
            <div className="w-28 shrink-0 rounded-md border border-line bg-brand-50 px-3 py-2 text-center">
              <p className="text-xs font-semibold text-brand">{ev.event_date}</p>
              <p className="mt-0.5 text-2xs text-slate-600">{ev.time_range}</p>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CalendarDays size={15} className="text-brand" />
                <p className="text-sm font-semibold">{ev.title}</p>
                {ev.project_code && <Badge tone="blue">{ev.project_code}</Badge>}
              </div>
              <p className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1"><MapPin size={12} /> {ev.location || "Họp trực tuyến"}</span>
                <span className="inline-flex items-center gap-1"><Users size={12} /> {ev.attendees.join(", ")}</span>
              </p>
              {ev.note && <p className="text-xs text-slate-600">{ev.note}</p>}
            </div>
            <Button size="sm" variant="ghost" onClick={() => void remove(ev.id)} aria-label={`Xóa lịch ${ev.title}`}><Trash2 size={14} className="text-slate-400 hover:text-red-600" /></Button>
          </Card>
        ))}
      </div>

      {creating && <CreateEventDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function CreateEventDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ title: "", event_date: "24/12/2026", time_range: "09:30 – 10:30", location: "Phòng họp A", attendees: "Lê Công Đăng, Trần Phương Lan", project_code: "", note: "" });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api("/calendar", {
        method: "POST",
        json: { ...f, attendees: f.attendees.split(",").map((s) => s.trim()).filter(Boolean) },
      });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Đặt lịch họp mới" description="Thêm cuộc họp hoặc lịch khảo sát vào lịch của đơn vị.">
        <div className="space-y-3">
          <div><Label htmlFor="ev-t">Tiêu đề</Label><Input id="ev-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="ev-d">Ngày</Label><Input id="ev-d" value={f.event_date} onChange={(e) => setF({ ...f, event_date: e.target.value })} /></div>
            <div><Label htmlFor="ev-h">Giờ</Label><Input id="ev-h" value={f.time_range} onChange={(e) => setF({ ...f, time_range: e.target.value })} /></div>
          </div>
          <div><Label htmlFor="ev-l">Địa điểm</Label><Input id="ev-l" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></div>
          <div><Label htmlFor="ev-a">Thành phần (cách nhau dấu phẩy)</Label><Input id="ev-a" value={f.attendees} onChange={(e) => setF({ ...f, attendees: e.target.value })} /></div>
          <div><Label htmlFor="ev-n">Ghi chú</Label><Textarea id="ev-n" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.title.trim().length < 2} onClick={() => void save()}>Lưu lịch</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
