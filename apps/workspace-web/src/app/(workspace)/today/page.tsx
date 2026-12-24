"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Bot, CheckCheck, CheckCircle2, Clock, Inbox, Plus, Sparkles } from "lucide-react";
import { api, type BoardDecisionItem, type BoardKpiItem, type BoardPack, type Today } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { BorderBeam } from "@/components/magic/border-beam";
import { NumberTicker } from "@/components/magic/number-ticker";
import { AnimatedList } from "@/components/magic/animated-list";
import { WorkCasePanel } from "@/components/cases/work-case-panel";
import { STATUS_LABEL, fmtDate } from "@/lib/utils";

function Empty({ text }: { text: string }) {
  return <p className="px-4 py-6 text-center text-sm text-ink-muted">{text}</p>;
}

const KPI_TONE: Record<BoardKpiItem["status"], "green" | "amber" | "red"> = {
  green: "green",
  amber: "amber",
  red: "red",
};
const KPI_LABEL: Record<BoardKpiItem["status"], string> = {
  green: "Đạt chuẩn",
  amber: "Cảnh báo",
  red: "Báo động đỏ",
};

export default function TodayPage() {
  const { me } = useSession();
  const isMgr = me.role === "lead" || me.role === "ceo" || me.role === "admin";
  const canDecideBod = me.role === "ceo" || me.role === "admin";
  const { data, loading, error } = useFetch<Today>("/today");
  const bp = useFetch<BoardPack>(isMgr ? "/governance/board-pack" : null);

  const [govMsg, setGovMsg] = useState("");
  const [decOpen, setDecOpen] = useState(false);
  const [decForm, setDecForm] = useState({ title: "", category: "Chiến lược", owner_name: "", due_label: "Trong 48 giờ", summary: "" });

  const now = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
  const lastWord = me.user.full_name.trim().split(/\s+/).slice(-1)[0] || me.user.full_name;
  const first = me.user.full_name.toLowerCase().includes("quản trị")
    ? "Quản trị viên"
    : lastWord.charAt(0).toUpperCase() + lastWord.slice(1);

  const kpis = [
    { label: "Việc của tôi", value: data?.my_tasks.length ?? 0, icon: Inbox, tone: "bg-brand-50 text-brand-600 ring-brand-200/70" },
    { label: "Cần tôi xử lý", value: data?.needs_action.length ?? 0, icon: CheckCheck, tone: "bg-amber-50 text-amber-700 ring-amber-200/70" },
    { label: "Đang chờ", value: data?.waiting.length ?? 0, icon: Clock, tone: "bg-violet-50 text-violet-700 ring-violet-200/70" },
    { label: "Agent sẵn có", value: data?.agents.length ?? 0, icon: Bot, tone: "bg-emerald-50 text-emerald-700 ring-emerald-200/70" },
  ];

  async function triggerTask(k: BoardKpiItem) {
    setGovMsg("");
    await api("/tasks", {
      method: "POST",
      json: {
        title: `[${k.rule_code}] ${k.trigger_action}`,
        detail: `Kích hoạt từ ${k.code} (${k.name}) · Giá trị hiện tại: ${k.value_label}`,
        assignee_name: k.owner,
        priority: k.status === "red" ? "high" : "medium",
        due_label: "Trong 48 giờ",
        is_goal: false,
      },
    });
    setGovMsg(`Đã giao việc xử lý "${k.rule_code}" cho ${k.owner} trong mục Việc của tôi.`);
    await bp.reload();
  }

  async function toggleDecision(d: BoardDecisionItem) {
    if (!canDecideBod) return;
    const next = d.status === "done" ? "open" : "done";
    await api(`/governance/decisions/${d.id}`, { method: "PATCH", json: { status: next } });
    await bp.reload();
  }

  async function saveDecision() {
    await api("/governance/decisions", { method: "POST", json: decForm });
    setDecOpen(false);
    setDecForm({ title: "", category: "Chiến lược", owner_name: "", due_label: "Trong 48 giờ", summary: "" });
    setGovMsg("Đã ghi nhận Quyết định mới vào Sổ Quyết định Điều hành (BOD-DEC).");
    await bp.reload();
  }

  return (
    <div className="page">
      <p className="text-xs capitalize text-ink-muted">{now}</p>
      <h1 className="page-title mt-0.5">Chào {first}, đây là việc của bạn hôm nay</h1>
      <p className="page-sub">{me.organization.name}</p>
      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {govMsg && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{govMsg}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="hover:border-line-strong hover:shadow-card-hover">
            <CardBody className="flex items-center gap-3.5 py-3.5">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${k.tone}`}><k.icon size={18} /></span>
              <div className="min-w-0">
                <p className="text-[24px] font-semibold leading-none tracking-tight tabular-nums text-ink-strong"><NumberTicker value={k.value} /></p>
                <p className="mt-1.5 truncate text-xs text-ink-muted">{k.label}</p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="mt-5">
        <WorkCasePanel />
      </div>

      {isMgr && bp.data && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Board Pack Ban Giám đốc · KPI Control Loop (COS-BOD)</h2>
              <p className="text-2xs text-ink-muted">{bp.data.cutoff_note}</p>
            </div>
            {canDecideBod ? (
              <Button size="sm" variant="outline" onClick={() => setDecOpen(true)}><Plus size={13} /> Ghi quyết định BGĐ</Button>
            ) : (
              <Badge tone="amber">Chế độ chỉ xem · Quyền Trưởng phòng</Badge>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {bp.data.kpis.map((k) => (
              <Card key={k.code} className="flex flex-col justify-between p-3.5 space-y-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-2xs font-semibold text-ink-muted">{k.code}</span>
                    <Badge tone={KPI_TONE[k.status]}>{KPI_LABEL[k.status]}</Badge>
                  </div>
                  <p className="text-xs font-semibold">{k.name}</p>
                  <p className="text-sm font-semibold text-brand">{k.value_label}</p>
                  <p className="text-2xs text-ink-muted">Owner: {k.owner}</p>
                </div>
                {k.status !== "green" ? (
                  <Button size="sm" variant="soft" className="w-full" onClick={() => void triggerTask(k)}>
                    <AlertTriangle size={12} /> Giao việc ngay ({k.rule_code})
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-2xs text-emerald-700"><CheckCircle2 size={12} /> Trong ngưỡng an toàn</span>
                )}
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Sổ Quyết định Điều hành (LOG_DECISIONS · BOD-DEC)</CardTitle>
              <span className="text-2xs text-ink-muted">{bp.data.decisions.length} nghị quyết</span>
            </CardHeader>
            <ul className="divide-y divide-line">
              {bp.data.decisions.slice(0, 6).map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="blue">{d.decision_code}</Badge>
                      {d.exception_code && <Badge tone="red">{d.exception_code}</Badge>}
                      <span className="font-semibold">{d.title}</span>
                    </div>
                    <p className="mt-0.5 text-2xs text-ink-muted">Thực thi: {d.owner_name} · Hạn: {d.due_label} · Duyệt: {d.decided_by_name}</p>
                  </div>
                  {canDecideBod ? (
                    <Button size="sm" variant="outline" onClick={() => void toggleDecision(d)}>
                      {d.status === "done" ? "Đã hoàn thành" : "Đang mở · Đánh dấu xong"}
                    </Button>
                  ) : (
                    <Badge tone={d.status === "done" ? "green" : "amber"}>
                      {d.status === "done" ? "Đã hoàn thành" : "Đang mở"}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Cần tôi xử lý</CardTitle><Link href="/approvals" className="flex items-center gap-1 text-xs text-brand">Mở Phê duyệt <ArrowRight size={12} /></Link></CardHeader>
          {loading ? <Empty text="Đang tải…" /> : data && data.needs_action.length ? (
            <AnimatedList>
              {data.needs_action.map((n) => (
                <Link key={n.approval_id} href="/approvals" className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{n.title}</span><span className="text-xs text-ink-muted">{n.request_code}</span></span>
                  <Badge tone="amber">Chờ duyệt</Badge>
                </Link>
              ))}
            </AnimatedList>
          ) : <Empty text="Không có hồ sơ nào đang chờ bạn quyết định." />}
        </Card>

        <Card className="relative overflow-hidden">
          <BorderBeam />
          <CardHeader><CardTitle>Agent đang làm</CardTitle><Sparkles size={14} className="text-gold" /></CardHeader>
          {loading ? <Empty text="Đang tải…" /> : data && data.agents.length ? (
            <ul className="divide-y divide-line">
              {data.agents.map((a) => (
                <li key={a.agent_key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="text-xs text-ink-muted">{a.department}</span></span>
                  <Badge tone="green">Sẵn sàng</Badge>
                </li>
              ))}
            </ul>
          ) : <Empty text="Chưa có Agent nào được bật." />}
        </Card>

        <Card>
          <CardHeader><CardTitle>Việc của tôi</CardTitle><Link href="/apps" className="flex items-center gap-1 text-xs text-brand">Tạo từ Ứng dụng <ArrowRight size={12} /></Link></CardHeader>
          {data && data.my_tasks.length ? (
            <AnimatedList>
              {data.my_tasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{t.title}</span><span className="text-xs text-ink-muted">{t.request_code} · {fmtDate(t.created_at)}</span></span>
                  <Badge tone={statusTone(t.status)}>{STATUS_LABEL[t.status]}</Badge>
                </div>
              ))}
            </AnimatedList>
          ) : <Empty text="Bạn chưa có việc nào đang soạn." />}
        </Card>

        <Card>
          <CardHeader><CardTitle>Đang chờ người khác</CardTitle></CardHeader>
          {data && data.waiting.length ? (
            <AnimatedList>
              {data.waiting.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{t.title}</span><span className="text-xs text-ink-muted">{t.request_code} · chờ Trưởng phòng duyệt</span></span>
                  <Badge tone="amber">Chờ duyệt</Badge>
                </div>
              ))}
            </AnimatedList>
          ) : <Empty text="Không có hồ sơ nào đang chờ duyệt." />}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Cần đọc &amp; học</CardTitle></CardHeader>
          {data && data.to_read.length ? (
            <ul className="divide-y divide-line">
              {data.to_read.map((d) => (
                <li key={d.id}>
                  <Link href={`/knowledge?doc=${d.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50">
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{d.title}</span><span className="text-xs text-ink-muted">{d.issuer || "Tài liệu nội bộ"}{d.effective_date ? ` · hiệu lực ${d.effective_date}` : ""}</span></span>
                    <Badge tone="blue">{d.version}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty text="Chưa có tài liệu nào để đọc." />}
        </Card>
      </div>

      {decOpen && (
        <Dialog open onOpenChange={(v) => !v && setDecOpen(false)}>
          <DialogContent title="Ghi nhận Quyết định Điều hành (BOD-DEC)" description="Mọi quyết định quan trọng được lưu vết kèm người thực thi và hạn chót.">
            <div className="space-y-3">
              <div><Label htmlFor="dc-t">Nội dung quyết định</Label><Input id="dc-t" value={decForm.title} onChange={(e) => setDecForm({ ...decForm, title: e.target.value })} placeholder="VD: Chốt hạn mức tín dụng quý 1..." /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label htmlFor="dc-c">Nhóm</Label>
                  <Select id="dc-c" value={decForm.category} onChange={(e) => setDecForm({ ...decForm, category: e.target.value })}>
                    <option value="Chiến lược">Chiến lược</option><option value="Ngân sách">Ngân sách</option><option value="Ngoại lệ">Ngoại lệ</option><option value="Rủi ro">Rủi ro</option><option value="Dự án">Dự án</option>
                  </Select>
                </div>
                <div><Label htmlFor="dc-d">Hạn xử lý</Label><Input id="dc-d" value={decForm.due_label} onChange={(e) => setDecForm({ ...decForm, due_label: e.target.value })} /></div>
              </div>
              <div><Label htmlFor="dc-o">Người chịu trách nhiệm</Label><Input id="dc-o" value={decForm.owner_name} onChange={(e) => setDecForm({ ...decForm, owner_name: e.target.value })} placeholder="Trưởng phòng / PMO" /></div>
              <div><Label htmlFor="dc-s">Chi tiết &amp; căn cứ</Label><Textarea rows={2} id="dc-s" value={decForm.summary} onChange={(e) => setDecForm({ ...decForm, summary: e.target.value })} /></div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDecOpen(false)}>Hủy</Button>
                <Button disabled={decForm.title.trim().length < 3} onClick={() => void saveDecision()}>Lưu Decision Log</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
