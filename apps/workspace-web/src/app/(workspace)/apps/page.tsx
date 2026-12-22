"use client";

import { useMemo, useState } from "react";
import { Bot, Check, Loader2, Search, Settings2 } from "lucide-react";
import { api, type AppItem, type RequestItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Switch, Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppIcon } from "@/components/layout/icons";
import { cn, ROLE_LABEL, uid } from "@/lib/utils";

const CATS = ["Tất cả", "Tra cứu", "Báo giá", "Kế hoạch phối hợp", "Phiếu nội bộ"];
const TONE: Record<string, string> = {
  blue: "bg-brand-50 text-brand", mint: "bg-emerald-50 text-emerald-700", gold: "bg-amber-50 text-amber-700",
  violet: "bg-violet-50 text-violet-700", teal: "bg-teal-50 text-teal-700",
};
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();

export default function AppsPage() {
  const { boot } = useSession();
  const { data, loading, error, reload } = useFetch<{ apps: AppItem[]; can_manage: boolean }>("/apps");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(CATS[0]);
  const [dept, setDept] = useState("");
  const [manage, setManage] = useState(false);
  const [active, setActive] = useState<AppItem | null>(null);

  const apps = useMemo(() => data?.apps ?? [], [data]);
  const depts = useMemo(() => [...new Set(apps.map((a) => a.department))], [apps]);
  const shown = apps.filter((a) =>
    (cat === CATS[0] || a.category === cat) && (!dept || a.department === dept) &&
    (!q || norm(a.name + " " + a.description + " " + a.department).includes(norm(q))));

  async function toggle(a: AppItem, enabled: boolean) {
    await api(`/apps/${a.app_key}`, { method: "PATCH", json: { enabled } });
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Ứng dụng</h1>
          <p className="page-sub">Chọn việc cần làm. Cùng một nghiệp vụ, cùng một hồ sơ dù bạn mở từ đây hay nhờ Agent trong Trò chuyện.</p>
        </div>
        {data?.can_manage && (
          <Button variant={manage ? "primary" : "outline"} size="sm" onClick={() => setManage((v) => !v)}>
            <Settings2 size={14} /> Quản lý ứng dụng
          </Button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, nhu cầu hoặc phòng ban" className="pl-8" />
        </div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Lọc phòng ban" className="h-9 rounded-md border border-line bg-white px-2 text-sm">
          <option value="">Tất cả phòng ban</option>
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      <Tabs value={cat} onValueChange={setCat} className="mt-3">
        <TabsList>{CATS.map((c) => <TabsTrigger key={c} value={c}>{c}</TabsTrigger>)}</TabsList>
      </Tabs>

      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải danh mục…</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((a) => (
          <Card key={a.app_key} className={cn("flex flex-col p-4 transition hover:border-brand/40 hover:shadow-md", !a.enabled && "opacity-60")}>
            <div className="flex items-start gap-3">
              <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", TONE[a.tone] ?? TONE.blue)}><AppIcon name={a.icon} size={18} /></span>
              <div className="min-w-0 flex-1">
                <button onClick={() => a.enabled && setActive(a)} className="block max-w-full truncate text-left text-sm font-semibold hover:text-brand">{a.name}</button>
                <p className="text-xs text-ink-muted">{a.department}</p>
              </div>
              {manage ? (
                <Switch checked={a.enabled} onCheckedChange={(v) => void toggle(a, v)} aria-label={`Bật hoặc tắt ${a.name}`} />
              ) : null}
            </div>
            <p className="mt-2 flex-1 text-sm text-slate-600">{a.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Badge>{a.category}</Badge>
              {manage ? (
                <span className="text-2xs text-ink-muted">{a.allowed_roles.map((r) => ROLE_LABEL[r]).join(" · ")}</span>
              ) : (
                <Button size="sm" variant="soft" disabled={!a.enabled} onClick={() => setActive(a)}><Bot size={13} /> Nhờ Agent</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
      {!loading && shown.length === 0 && <p className="mt-8 text-center text-sm text-ink-muted">Không tìm thấy ứng dụng phù hợp.</p>}
      <p className="mt-4 text-xs text-ink-muted">{boot.role === "admin" ? "Quản trị viên thấy cả ứng dụng đã ngừng." : "Chỉ hiện các ứng dụng đã được cấp cho vai trò của bạn."}</p>

      {active && <SubmitDialog key={active.app_key} app={active} onClose={() => setActive(null)} />}
    </div>
  );
}

function SubmitDialog({ app, onClose }: { app: AppItem; onClose: () => void }) {
  const [text, setText] = useState(app.example_prompt);
  const [idem] = useState(uid);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ req: RequestItem; dup: boolean } | null>(null);

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ deduplicated: boolean; request: RequestItem }>(`/apps/${app.app_key}/requests`, { method: "POST", json: { text, idempotency_key: idem } });
      setDone({ req: r.request, dup: r.deduplicated });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không gửi được");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={app.name} description={`${app.department} · Agent hỗ trợ soạn bản nháp`}>
        {done ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-md bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              <Check size={16} className="mt-0.5 shrink-0" />
              <p>{done.dup ? "Yêu cầu này đã tồn tại, hệ thống không tạo trùng. " : "Đã tạo yêu cầu. "}Mã hồ sơ: <b>{done.req.request_code}</b>.</p>
            </div>
            <p className="text-xs text-ink-muted">Trạng thái: {done.req.status === "pending_approval" ? "đang chờ Trưởng phòng duyệt." : "đã lưu bản nháp."} Theo dõi tại Hôm nay hoặc Phê duyệt.</p>
            <Button onClick={onClose} className="w-full">Đóng</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="req">Nội dung yêu cầu</Label>
              <Textarea id="req" value={text} onChange={(e) => setText(e.target.value)} placeholder="Mô tả ngắn gọn việc cần làm" />
            </div>
            <dl className="space-y-1 rounded-md bg-slate-50 px-3 py-2 text-xs">
              <div><dt className="inline font-medium">Nguồn: </dt><dd className="inline text-ink-muted">{app.source_label}</dd></div>
              <div><dt className="inline font-medium">Kiểm tra: </dt><dd className="inline text-ink-muted">{app.review_rule}</dd></div>
            </dl>
            {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>Hủy</Button>
              <Button onClick={() => void submit()} disabled={busy || !text.trim()}>{busy && <Loader2 size={14} className="animate-spin" />} Gửi yêu cầu</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
