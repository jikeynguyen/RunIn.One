"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CheckCircle2, FileText, Loader2, MapPin, Plus, Search, Sparkles, Trash2, Users } from "lucide-react";
import { api, type CalendarEventItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";

interface SlotOption { event_date: string; time_range: string; reason: string }
interface MinutesResult {
  minutes: {
    summary: string;
    decisions: string[];
    action_items: { title: string; assignee_name: string; due_label: string; priority: string }[];
  };
  created_tasks: { id: number; title: string; assignee_name: string }[];
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <CalendarInner />
    </Suspense>
  );
}

function CalendarInner() {
  const params = useSearchParams();
  const router = useRouter();
  const subTab = params.get("tab") || "meetings";

  const { data, loading, reload } = useFetch<{ events: CalendarEventItem[] }>("/calendar");
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  // Smart Planner states
  const [topic, setTopic] = useState("Họp chốt phương án triển khai Kiosk Bạch Mai");
  const [prefDate, setPrefDate] = useState("24/12/2026");
  const [attendeesStr, setAttendeesStr] = useState("Lê Công Đăng, Trần Phương Lan, Nguyễn Minh");
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [planning, setPlanning] = useState(false);
  const [bookedMsg, setBookedMsg] = useState("");

  // Minutes Assistant states
  const [selectedEvId, setSelectedEvId] = useState<string>("");
  const [rawNotes, setRawNotes] = useState("Thống nhất lắp đặt 04 Kiosk đợt 1 trước 25/12. Giao Nguyễn Minh gửi báo giá điều chỉnh cho khách hàng, Trần Phương Lan kiểm tra tạm ứng 35 triệu.");
  const [autoTasks, setAutoTasks] = useState(true);
  const [genBusy, setGenBusy] = useState(false);
  const [minRes, setMinRes] = useState<MinutesResult | null>(null);

  const events = useMemo(() => data?.events ?? [], [data]);
  const filtered = events.filter((e) => !q.trim() || `${e.title} ${e.location} ${e.project_code} ${e.attendees.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
  const byDate = useMemo(() => {
    const map: Record<string, CalendarEventItem[]> = {};
    for (const ev of filtered) {
      (map[ev.event_date] ??= []).push(ev);
    }
    return Object.entries(map);
  }, [filtered]);

  async function remove(id: number) {
    await api(`/calendar/${id}`, { method: "DELETE" });
    await reload();
  }

  async function findSlots(e: React.FormEvent) {
    e.preventDefault();
    setPlanning(true);
    setBookedMsg("");
    try {
      const r = await api<{ slots: SlotOption[] }>("/calendar/smart-schedule", {
        method: "POST",
        json: { topic, preferred_date: prefDate, attendees: attendeesStr.split(",").map((s) => s.trim()).filter(Boolean) },
      });
      setSlots(r.slots);
    } finally {
      setPlanning(false);
    }
  }

  async function bookSlot(s: SlotOption) {
    await api("/calendar", {
      method: "POST",
      json: {
        title: topic,
        event_date: s.event_date,
        time_range: s.time_range,
        location: "Phòng họp A / Google Meet",
        attendees: attendeesStr.split(",").map((x) => x.trim()).filter(Boolean),
        note: "Đặt tự động từ Sắp lịch thông minh",
      },
    });
    setBookedMsg(`Đã đặt lịch "${topic}" vào ${s.time_range} ngày ${s.event_date}.`);
    await reload();
  }

  async function generateMinutes(e: React.FormEvent) {
    e.preventDefault();
    const targetId = Number(selectedEvId || events[0]?.id || 0);
    if (!targetId) return;
    setGenBusy(true);
    setMinRes(null);
    try {
      const res = await api<MinutesResult>(`/calendar/${targetId}/minutes`, {
        method: "POST",
        json: { raw_notes: rawNotes, auto_create_tasks: autoTasks },
      });
      setMinRes(res);
      await reload();
    } finally {
      setGenBusy(false);
    }
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Lịch &amp; cuộc họp</h1>
          <p className="page-sub">Quản lý lịch họp, sắp lịch thông minh chống trùng và Trợ lý AI sinh biên bản tự tách đầu việc.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings/connections" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Liên kết Lịch Google →</Link>
          <Button onClick={() => setCreating(true)}><Plus size={15} /> Đặt lịch họp</Button>
        </div>
      </div>

      <SubNavBar
        defaultTab="meetings"
        tabs={[
          { id: "planner", label: "Sắp lịch thông minh" },
          { id: "meetings", label: "Lịch họp" },
          { id: "minutes", label: "Trợ lý cuộc họp" },
        ]}
      />

      {subTab === "meetings" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative w-64">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm lịch họp, địa điểm, dự án..." className="h-8 pl-7 text-xs" />
            </div>
            <div className="flex items-center gap-1 rounded-md border border-line bg-white p-0.5">
              <button type="button" onClick={() => setViewMode("list")} className={`rounded px-2.5 py-1 text-xs font-medium ${viewMode === "list" ? "bg-brand-50 text-brand" : "text-ink-muted"}`}>Danh sách</button>
              <button type="button" onClick={() => setViewMode("grid")} className={`rounded px-2.5 py-1 text-xs font-medium ${viewMode === "grid" ? "bg-brand-50 text-brand" : "text-ink-muted"}`}>Theo ngày</button>
            </div>
          </div>

          {loading && <p className="text-sm text-ink-muted">Đang tải lịch họp…</p>}

          {viewMode === "list" ? (
            <div className="space-y-3">
              {filtered.map((ev) => (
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
                    {ev.note && <p className="whitespace-pre-line text-xs text-slate-600">{ev.note}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => { setSelectedEvId(String(ev.id)); router.replace("/calendar?tab=minutes"); }}>
                      <FileText size={12} /> Biên bản
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void remove(ev.id)} aria-label={`Xóa lịch ${ev.title}`}><Trash2 size={14} className="text-slate-400 hover:text-red-600" /></Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {byDate.map(([dateStr, items]) => (
                <Card key={dateStr} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="text-xs font-semibold text-brand">{dateStr}</span>
                    <Badge tone="blue">{items.length} lịch</Badge>
                  </div>
                  {items.map((ev) => (
                    <div key={ev.id} className="rounded-md bg-slate-50 p-2.5 text-xs space-y-1">
                      <p className="font-semibold text-slate-900">{ev.time_range} · {ev.title}</p>
                      <p className="text-ink-muted">{ev.location || "Trực tuyến"}</p>
                    </div>
                  ))}
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === "planner" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="p-4 lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold">Tìm khung giờ trống thông minh</h2>
            <form onSubmit={(e) => void findSlots(e)} className="space-y-3 text-sm">
              <div><Label>Chủ đề cuộc họp</Label><Input value={topic} onChange={(e) => setTopic(e.target.value)} required /></div>
              <div><Label>Ngày dự kiến</Label><Input value={prefDate} onChange={(e) => setPrefDate(e.target.value)} required /></div>
              <div><Label>Thành phần tham dự</Label><Input value={attendeesStr} onChange={(e) => setAttendeesStr(e.target.value)} /></div>
              <Button type="submit" disabled={planning} className="w-full">
                {planning ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Đề xuất khung giờ trống
              </Button>
            </form>
          </Card>
          <Card className="p-4 lg:col-span-7 space-y-3">
            <h2 className="text-sm font-semibold">Khung giờ đề xuất (không trùng lịch hiện có)</h2>
            {bookedMsg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{bookedMsg}</p>}
            {slots.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-muted">Nhập chủ đề và bấm “Đề xuất khung giờ trống” để tìm lịch phù hợp.</p>
            ) : (
              <div className="space-y-2">
                {slots.map((s, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3 text-xs">
                    <div>
                      <p className="text-sm font-semibold text-brand">{s.event_date} · {s.time_range}</p>
                      <p className="text-ink-muted">{s.reason}</p>
                    </div>
                    <Button size="sm" onClick={() => void bookSlot(s)}>Đặt lịch khung này</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {subTab === "minutes" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="p-4 lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold">Trợ lý cuộc họp (AI sinh biên bản &amp; tách việc)</h2>
            <form onSubmit={(e) => void generateMinutes(e)} className="space-y-3 text-sm">
              <div>
                <Label>Chọn cuộc họp</Label>
                <Select value={selectedEvId || String(events[0]?.id || "")} onChange={(e) => setSelectedEvId(e.target.value)}>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.event_date} · {ev.title}</option>)}
                </Select>
              </div>
              <div>
                <Label>Ghi chú / Nội dung trao đổi trong cuộc họp</Label>
                <Textarea value={rawNotes} onChange={(e) => setRawNotes(e.target.value)} className="min-h-[120px]" required />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={autoTasks} onChange={(e) => setAutoTasks(e.target.checked)} />
                Tự động tạo đầu việc (WorkTask) vào bảng Công việc
              </label>
              <Button type="submit" disabled={genBusy || events.length === 0} className="w-full">
                {genBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {genBusy ? "AI đang tổng hợp biên bản..." : "Sinh biên bản & Tách việc"}
              </Button>
            </form>
          </Card>
          <Card className="p-4 lg:col-span-7 space-y-3">
            <h2 className="text-sm font-semibold">Kết quả biên bản &amp; Đầu việc đã tách</h2>
            {!minRes ? (
              <p className="py-8 text-center text-xs text-ink-muted">Chọn cuộc họp và nhập nội dung trao đổi để AI tự động tổng hợp quyết định và giao việc.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="font-semibold text-slate-900">Tóm tắt cuộc họp</p>
                  <MarkdownContent text={minRes.minutes.summary} className="mt-1 text-xs" />
                </div>
                {minRes.minutes.decisions.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900 mb-1">Quyết định đã chốt</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {minRes.minutes.decisions.map((d, i) => <li key={i}>{d}</li>)}
                    </ul>
                  </div>
                )}
                {minRes.created_tasks.length > 0 && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
                    <p className="flex items-center gap-1 font-semibold text-emerald-900"><CheckCircle2 size={13} /> Đã tạo tự động {minRes.created_tasks.length} đầu việc:</p>
                    {minRes.created_tasks.map((t) => (
                      <p key={t.id}>• <b>{t.title}</b> ({t.assignee_name})</p>
                    ))}
                    <Link href="/tasks" className="inline-block font-semibold text-emerald-800 underline pt-1">Mở bảng Công việc xem chi tiết →</Link>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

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
