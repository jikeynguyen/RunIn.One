"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUp, Bot, Loader2, Pencil, Play, Plus, Sparkles, Trash2, Workflow } from "lucide-react";
import { api, type Agent, type AppItem, type ApprovalItem, type RoutineItem, type WorkflowItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { STATUS_LABEL } from "@/lib/utils";

interface TraceStep { agent: string; step: string; detail: string }
interface WorkflowRunResult {
  name: string;
  agent_name: string;
  run_count: number;
  summary: string;
  created_task_id?: number | null;
  trace?: TraceStep[];
}

const WF_LIBRARY = [
  { name: "Tiếp nhận Zalo OA → Tra kho → Soạn báo giá chờ duyệt", trigger_label: "Khi có tin nhắn Zalo mới", steps: ["Nhận tin nhắn Zalo", "Tra cứu Kho tri thức & Tồn kho", "Soạn báo giá nháp", "Trình Trưởng phòng duyệt"], requires_approval: true },
  { name: "Đối soát công nợ quá hạn MISA → Nhắc thanh toán", trigger_label: "08:30 Thứ Hai hằng tuần", steps: ["Đọc sổ công nợ MISA", "Lọc khách hàng quá hạn", "Soạn email nhắc thanh toán", "Chờ Kế toán duyệt gửi"], requires_approval: true },
  { name: "Rà soát hồ sơ mời thầu → Lập bảng minh chứng thiếu", trigger_label: "Khi tải lên HSMT mới", steps: ["Phân tích HSMT", "Đối chiếu năng lực công ty", "Tạo danh mục minh chứng thiếu", "Giao việc bộ phận Đấu thầu"], requires_approval: false },
  { name: "Phê duyệt ngoại lệ chiết khấu > 10% trình CEO", trigger_label: "Khi chiết khấu vượt 10%", steps: ["Kiểm tra ma trận COS-BOD-03", "Tạo mã ngoại lệ EXC", "Chuyển thẳng CEO phê duyệt", "Ghi Decision Log"], requires_approval: true },
];

export default function WorkflowsPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <WorkflowsInner />
    </Suspense>
  );
}

function WorkflowsInner() {
  const params = useSearchParams();
  const router = useRouter();
  const subTab = params.get("tab") || "design";

  const { data, loading, reload } = useFetch<{ workflows: WorkflowItem[] }>("/workflows");
  const appsFetch = useFetch<{ apps: AppItem[] }>("/apps");
  const approvalsFetch = useFetch<{ approvals: ApprovalItem[] }>("/approvals");
  const routinesFetch = useFetch<{ routines: RoutineItem[] }>("/routines");
  const agentsFetch = useFetch<{ agents: Agent[] }>("/agents");
  const jobsFetch = useFetch<{ jobs: { id: number; job_type: string; model_label: string; prompt: string; result_text: string }[] }>("/ai-jobs");
  const secFetch = useFetch<{ policy: Record<string, unknown> }>("/security/policy");

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<WorkflowItem | null>(null);
  const [runningId, setRunningId] = useState<number | null>(null);
  const [lastRun, setLastRun] = useState<WorkflowRunResult | null>(null);

  // AI generator states
  const [aiDesc, setAiDesc] = useState("Khi có email yêu cầu báo giá Kiosk trên 100 triệu, AI tra cứu Kho tri thức và công nợ MISA, lập báo giá nháp và trình CEO phê duyệt.");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiDraft, setAiDraft] = useState<{ name: string; trigger_label: string; steps: string[]; requires_approval: boolean } | null>(null);
  const [savedMsg, setSavedMsg] = useState("");

  // Policy rules states
  const [maxDisc, setMaxDisc] = useState("");
  const [bodLimit, setBodLimit] = useState("");
  const [ruleMsg, setRuleMsg] = useState("");

  async function runNow(w: WorkflowItem) {
    setLastRun(null);
    setRunningId(w.id);
    try {
      const res = await api<Omit<WorkflowRunResult, "name">>(`/workflows/${w.id}/run`, { method: "POST" });
      setLastRun({ ...res, name: w.name });
      await Promise.all([reload(), jobsFetch.reload()]);
    } finally {
      setRunningId(null);
    }
  }

  async function toggle(w: WorkflowItem) {
    await api(`/workflows/${w.id}`, { method: "PATCH", json: { enabled: !w.enabled } });
    await reload();
  }

  async function removeWf(id: number) {
    await api(`/workflows/${id}`, { method: "DELETE" });
    await reload();
  }

  async function generateByAi(e: React.FormEvent) {
    e.preventDefault();
    setAiBusy(true);
    setAiDraft(null);
    setSavedMsg("");
    try {
      const res = await api<{ name: string; trigger_label: string; steps: string[]; requires_approval: boolean }>("/workflows/ai-generate", {
        method: "POST",
        json: { description: aiDesc },
      });
      setAiDraft(res);
    } finally {
      setAiBusy(false);
    }
  }

  async function saveAiDraft() {
    if (!aiDraft) return;
    await api("/workflows", { method: "POST", json: aiDraft });
    setSavedMsg(`Đã lưu quy trình "${aiDraft.name}"!`);
    setAiDraft(null);
    await reload();
  }

  async function installTemplate(tpl: typeof WF_LIBRARY[number]) {
    await api("/workflows", { method: "POST", json: tpl });
    setSavedMsg(`Đã cài mẫu "${tpl.name}" vào danh sách quy trình.`);
    await reload();
    router.replace("/workflows?tab=design");
  }

  async function savePolicyRule(e: React.FormEvent) {
    e.preventDefault();
    setRuleMsg("");
    const current = secFetch.data?.policy ?? {};
    await api("/security/policy", {
      method: "PATCH",
      json: {
        ...current,
        ...(maxDisc ? { max_discount_pct: Number(maxDisc) } : {}),
        ...(bodLimit ? { bod_expense_vnd: Number(bodLimit) } : {}),
      },
    });
    setRuleMsg("Đã cập nhật quy tắc thẩm quyền nghiệp vụ.");
    await secFetch.reload();
  }

  const wfs = data?.workflows ?? [];
  const totalRuns = wfs.reduce((s, w) => s + w.run_count, 0);

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Quy trình tự động (RunIn Flow)</h1>
          <p className="page-sub">Thiết kế quy trình bước-nối-bước, tạo luồng bằng AI, quy tắc thẩm quyền và giám sát thực thi thật.</p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo quy trình</Button>
      </div>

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

      {savedMsg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{savedMsg}</p>}

      {lastRun && (
        <Card className="border-emerald-200 bg-emerald-50/70 p-4 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-emerald-900">⚡ Nhật ký thực thi AI Agent (Live Trace) · {lastRun.name}</span>
            <Badge tone="green">{lastRun.agent_name} · Lượt #{lastRun.run_count}</Badge>
          </div>
          {lastRun.trace && lastRun.trace.length > 0 && (
            <div className="space-y-1.5">
              {lastRun.trace.map((t, i) => (
                <div key={i} className="rounded border border-emerald-200/80 bg-white/90 px-2.5 py-1.5 text-slate-700">
                  <span className="font-semibold text-emerald-800">{i + 1}. {t.agent}:</span> {t.step}
                  {t.detail && <p className="text-[11px] text-ink-muted truncate">{t.detail}</p>}
                </div>
              ))}
            </div>
          )}
          <MarkdownContent text={lastRun.summary} className="text-xs" />
          {lastRun.created_task_id && (
            <Link href="/tasks" className="inline-block font-semibold text-emerald-800 underline">
              Đã tạo WorkTask #{lastRun.created_task_id} · Mở Công việc →
            </Link>
          )}
        </Card>
      )}

      {subTab === "design" && (
        <div className="space-y-3">
          {loading && <p className="text-sm text-ink-muted">Đang tải quy trình…</p>}
          {wfs.map((w) => (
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setEditing(w)}><Pencil size={12} /> Sửa bước</Button>
                  <Button size="sm" variant="outline" onClick={() => void toggle(w)}>{w.enabled ? "Tắt" : "Bật"}</Button>
                  <Button size="sm" disabled={!w.enabled || runningId === w.id} onClick={() => void runNow(w)}>
                    <Play size={12} /> {runningId === w.id ? "Đang chạy..." : "Chạy thử"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void removeWf(w.id)} aria-label="Xóa quy trình"><Trash2 size={13} className="text-slate-400 hover:text-red-600" /></Button>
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
      )}

      {subTab === "ai" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="p-4 lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold">Mô tả quy trình bằng tiếng Việt để AI thiết kế</h2>
            <form onSubmit={(e) => void generateByAi(e)} className="space-y-3">
              <Textarea value={aiDesc} onChange={(e) => setAiDesc(e.target.value)} className="min-h-[110px]" required />
              <Button type="submit" disabled={aiBusy} className="w-full">
                {aiBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {aiBusy ? "AI đang sinh sơ đồ..." : "Thiết kế quy trình bằng AI"}
              </Button>
            </form>
          </Card>
          <Card className="p-4 lg:col-span-7 space-y-3">
            <h2 className="text-sm font-semibold">Xem trước sơ đồ quy trình AI đề xuất</h2>
            {!aiDraft ? (
              <p className="py-8 text-center text-xs text-ink-muted">Nhập mô tả bên trái và bấm nút để AI tự động tách điều kiện kích hoạt &amp; các bước thực hiện.</p>
            ) : (
              <div className="space-y-3 text-sm">
                <p className="font-semibold text-brand">{aiDraft.name}</p>
                <p className="text-xs text-ink-muted">Kích hoạt: {aiDraft.trigger_label} · {aiDraft.requires_approval ? "Có bước người duyệt" : "Tự động hoàn toàn"}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {aiDraft.steps.map((s, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5">
                      <span className="rounded border border-brand-200 bg-brand-50 px-2.5 py-1 font-medium text-brand-900">{idx + 1}. {s}</span>
                      {idx < aiDraft.steps.length - 1 && <ArrowRight size={12} className="text-slate-400" />}
                    </span>
                  ))}
                </div>
                <Button onClick={() => void saveAiDraft()}><Plus size={14} /> Lưu vào Thiết kế quy trình</Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {subTab === "forms" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {(appsFetch.data?.apps ?? []).map((a) => (
            <Card key={a.app_key} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between"><span className="text-sm font-semibold">{a.name}</span><Badge tone="blue">{a.category}</Badge></div>
              <p className="text-xs text-ink-muted">{a.department} · {a.review_rule}</p>
              <Link href="/apps" className="inline-block text-xs font-medium text-brand hover:underline pt-1">Mở biểu mẫu →</Link>
            </Card>
          ))}
        </div>
      )}

      {subTab === "rules" && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Quy tắc ngưỡng duyệt &amp; Bảo vệ dữ liệu</h2>
              <p className="text-xs text-ink-muted">Các quy tắc này tự động áp dụng cho cả Chat, 13 Ứng dụng và WorkCase.</p>
            </div>
            <Link href="/security" className="text-xs font-medium text-brand hover:underline">Mở Ma trận thẩm quyền →</Link>
          </div>
          {ruleMsg && <p className="rounded bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{ruleMsg}</p>}
          <form onSubmit={(e) => void savePolicyRule(e)} className="grid gap-3 sm:grid-cols-3 items-end">
            <div>
              <Label>Trần chiết khấu Trưởng phòng (%)</Label>
              <Input type="number" placeholder={String(secFetch.data?.policy?.max_discount_pct ?? 10)} value={maxDisc} onChange={(e) => setMaxDisc(e.target.value)} />
            </div>
            <div>
              <Label>Ngưỡng chi trình CEO (VND)</Label>
              <Input type="number" placeholder={String(secFetch.data?.policy?.bod_expense_vnd ?? 100000000)} value={bodLimit} onChange={(e) => setBodLimit(e.target.value)} />
            </div>
            <Button type="submit">Cập nhật quy tắc</Button>
          </form>
        </Card>
      )}

      {subTab === "approvals" && (
        <Card className="divide-y divide-line">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-semibold">Hồ sơ đang đi qua luồng phê duyệt</span>
            <Link href="/approvals" className="text-xs font-medium text-brand hover:underline">Mở Phê duyệt →</Link>
          </div>
          {(approvalsFetch.data?.approvals ?? []).slice(0, 12).map((a) => (
            <Link key={a.id} href={`/approvals?code=${encodeURIComponent(a.request_code)}`} className="flex items-center justify-between gap-2 px-4 py-3 text-xs hover:bg-slate-50">
              <span><b>{a.request_code}</b> · {a.title} ({a.created_by})</span>
              <Badge tone={statusTone(a.decision)}>{STATUS_LABEL[a.decision] ?? a.decision}</Badge>
            </Link>
          ))}
        </Card>
      )}

      {subTab === "automation" && (
        <div className="grid gap-3 md:grid-cols-2">
          {(routinesFetch.data?.routines ?? []).map((r) => (
            <Card key={r.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between"><span className="text-sm font-semibold">{r.name}</span><Badge tone={r.enabled ? "green" : "gray"}>{r.schedule_label}</Badge></div>
              <p className="text-xs text-slate-600">{r.prompt}</p>
              <Link href="/routines" className="inline-block text-xs font-medium text-brand hover:underline">Quản lý &amp; chạy thử tại Lịch chạy AI →</Link>
            </Card>
          ))}
        </div>
      )}

      {subTab === "orchestrate" && (
        <div className="grid gap-3 md:grid-cols-2">
          {(agentsFetch.data?.agents ?? []).map((a) => (
            <Card key={a.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><Bot size={15} className="text-brand" /> {a.name}</span>
                <Badge tone="blue">Mức {a.autonomy_current}</Badge>
              </div>
              <p className="text-xs text-ink-muted">{a.department} · {a.allowed_tools.join(", ") || "Chưa gắn tool"}</p>
              <Link href="/agents" className="inline-block text-xs font-medium text-brand hover:underline">Cấu hình Agent →</Link>
            </Card>
          ))}
        </div>
      )}

      {subTab === "monitor" && (
        <Card className="divide-y divide-line">
          <div className="px-4 py-3 text-sm font-semibold">Lịch sử chạy quy trình &amp; Tác vụ AI</div>
          {(jobsFetch.data?.jobs ?? []).slice(0, 12).map((j) => (
            <div key={j.id} className="p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between"><span className="font-semibold text-sm">{j.prompt}</span><Badge tone="green">{j.job_type}</Badge></div>
              <MarkdownContent text={j.result_text} className="text-xs" />
            </div>
          ))}
        </Card>
      )}

      {subTab === "analytics" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card><CardBody><p className="text-title font-semibold">{wfs.length}</p><p className="text-xs text-ink-muted">Tổng quy trình</p></CardBody></Card>
          <Card><CardBody><p className="text-title font-semibold text-emerald-700">{wfs.filter((w) => w.enabled).length}</p><p className="text-xs text-ink-muted">Đang kích hoạt</p></CardBody></Card>
          <Card><CardBody><p className="text-title font-semibold text-brand">{totalRuns}</p><p className="text-xs text-ink-muted">Tổng lượt thực thi</p></CardBody></Card>
          <Card><CardBody><p className="text-title font-semibold text-amber-700">{wfs.filter((w) => w.requires_approval).length}</p><p className="text-xs text-ink-muted">Có điểm dừng duyệt</p></CardBody></Card>
        </div>
      )}

      {subTab === "library" && (
        <div className="grid gap-3 md:grid-cols-2">
          {WF_LIBRARY.map((tpl, idx) => (
            <Card key={idx} className="p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold">{tpl.name}</p>
                <p className="text-xs text-ink-muted">Kích hoạt: {tpl.trigger_label}</p>
              </div>
              <div className="flex flex-wrap gap-1 text-[11px]">
                {tpl.steps.map((s, i) => <span key={i} className="rounded bg-slate-100 px-2 py-0.5">{i + 1}. {s}</span>)}
              </div>
              <Button size="sm" variant="outline" onClick={() => void installTemplate(tpl)}><Plus size={12} /> Cài mẫu này</Button>
            </Card>
          ))}
        </div>
      )}

      {creating && <CreateWorkflowDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
      {editing && <EditWorkflowDrawer wf={editing} onClose={() => setEditing(null)} onDone={async () => { setEditing(null); await reload(); }} />}
    </div>
  );
}

function EditWorkflowDrawer({ wf, onClose, onDone }: { wf: WorkflowItem; onClose: () => void; onDone: () => Promise<void> }) {
  const [name, setName] = useState(wf.name);
  const [trigger, setTrigger] = useState(wf.trigger_label);
  const [steps, setSteps] = useState<string[]>(wf.steps);
  const [reqApp, setReqApp] = useState(wf.requires_approval);
  const [busy, setBusy] = useState(false);

  function moveStep(idx: number, dir: -1 | 1) {
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= steps.length) return;
    const copy = [...steps];
    [copy[idx], copy[nxt]] = [copy[nxt], copy[idx]];
    setSteps(copy);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/workflows/${wf.id}`, {
        method: "PATCH",
        json: { name, trigger_label: trigger, steps: steps.filter((s) => s.trim()), requires_approval: reqApp },
      });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <SheetContent title="Chỉnh sửa bước quy trình">
        <form onSubmit={(e) => void save(e)} className="scroll-thin flex-1 overflow-y-auto p-5 pr-12 space-y-3 text-sm">
          <div><Label>Tên quy trình</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div><Label>Điều kiện kích hoạt</Label><Input value={trigger} onChange={(e) => setTrigger(e.target.value)} required /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Các bước thực hiện ({steps.length})</Label>
              <Button type="button" size="sm" variant="outline" onClick={() => setSteps((p) => [...p, "Bước mới"])}><Plus size={12} /> Thêm bước</Button>
            </div>
            {steps.map((s, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="w-5 text-xs text-ink-muted">{idx + 1}.</span>
                <Input value={s} onChange={(e) => setSteps((p) => p.map((x, i) => (i === idx ? e.target.value : x)))} className="h-8 text-xs" />
                <button type="button" onClick={() => moveStep(idx, -1)} className="p-1 text-slate-500 hover:text-brand"><ArrowUp size={13} /></button>
                <button type="button" onClick={() => moveStep(idx, 1)} className="p-1 text-slate-500 hover:text-brand"><ArrowDown size={13} /></button>
                <button type="button" onClick={() => setSteps((p) => p.length > 1 ? p.filter((_, i) => i !== idx) : p)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={reqApp} onChange={(e) => setReqApp(e.target.checked)} />
            Bắt buộc người duyệt trước khi gửi ra ngoài
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>Lưu thay đổi</Button>
          </div>
        </form>
      </SheetContent>
    </Dialog>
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
