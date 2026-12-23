"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CheckSquare, Clock, FileDown, GitCompare, Loader2, Lock, MessageSquareWarning, Pencil, RotateCcw, Search, X } from "lucide-react";
import { api, type ApprovalItem, type DeliveryBatch, type QuoteLineItem, type SlaResponse } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Card, CardBody } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { STATUS_LABEL, fmtDate, vnd } from "@/lib/utils";

const SLA_BADGE: Record<string, { label: string; tone: "green" | "amber" | "red" | "gray" }> = {
  on_time: { label: "Trong hạn", tone: "green" },
  near_due: { label: "Sắp đến hạn", tone: "amber" },
  overdue: { label: "Quá hạn SLA", tone: "red" },
  met: { label: "Đạt SLA", tone: "green" },
  breached: { label: "Trễ SLA", tone: "red" },
};

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <ApprovalsInner />
    </Suspense>
  );
}

function ApprovalsInner() {
  const { me, refresh: refreshSession } = useSession();
  const params = useSearchParams();
  const activeTab = params.get("tab") || "list";
  const targetCode = params.get("code")?.trim() ?? "";
  const { data, loading, error, reload } = useFetch<{ approvals: ApprovalItem[]; can_decide: boolean }>("/approvals");
  const slaFetch = useFetch<SlaResponse>("/approvals/sla");

  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const [appFilter, setAppFilter] = useState("");
  const [open, setOpen] = useState<ApprovalItem | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const autoOpened = useRef(false);

  const [revising, setRevising] = useState(false);
  const [revTitle, setRevTitle] = useState("");
  const [revText, setRevText] = useState("");
  const [revNote, setRevNote] = useState("");

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editText, setEditText] = useState("");
  const [editFields, setEditFields] = useState<{ label: string; value: string }[]>([]);

  // Batch states
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [batchComment, setBatchComment] = useState("");
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchRes, setBatchRes] = useState<{ processed: { request_code: string }[]; skipped: { request_code: string; reason: string }[] } | null>(null);

  const allApprovals = useMemo(() => data?.approvals ?? [], [data]);
  const appNames = useMemo(() => [...new Set(allApprovals.map((a) => a.app_name))], [allApprovals]);

  const list = allApprovals.filter((a) => {
    const matchStatus = tab === "pending" ? a.decision === "pending" : a.decision !== "pending";
    const matchApp = !appFilter || a.app_name === appFilter;
    const matchQ = !q.trim() || `${a.request_code} ${a.title} ${a.created_by} ${a.app_name}`.toLowerCase().includes(q.trim().toLowerCase());
    return matchStatus && matchApp && matchQ;
  });

  const pendingList = allApprovals.filter((a) => a.decision === "pending");

  const selectItem = useCallback((a: ApprovalItem) => {
    setOpen(a);
    setComment("");
    setErr("");
    setRevising(false);
    setRevTitle(a.title);
    setRevText(String(a.payload.text ?? ""));
    setRevNote("");
  }, []);

  useEffect(() => {
    if (!targetCode || autoOpened.current || !allApprovals.length) return;
    const match = allApprovals.find((a) => a.request_code.toLowerCase() === targetCode.toLowerCase());
    if (match) {
      autoOpened.current = true;
      setTab(match.decision === "pending" ? "pending" : "done");
      selectItem(match);
    }
  }, [targetCode, allApprovals, selectItem]);

  async function decide(decision: string) {
    if (!open) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/approvals/${open.id}/decision`, { method: "POST", json: { decision, comment } });
      setOpen(null);
      setComment("");
      await Promise.all([reload(), slaFetch.reload()]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không ghi nhận được quyết định");
    } finally {
      setBusy(false);
    }
  }

  async function submitRevise(e: React.FormEvent) {
    e.preventDefault();
    if (!open) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/requests/${open.request_id}/revise`, {
        method: "POST",
        json: { title: revTitle, text: revText, revision_note: revNote },
      });
      setOpen(null);
      setRevising(false);
      setTab("pending");
      await Promise.all([reload(), slaFetch.reload(), refreshSession()]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thể lập phiên bản mới");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(it: ApprovalItem) {
    setEditTitle(it.title);
    setEditText(String(it.payload.text ?? ""));
    const flds = Array.isArray(it.payload.form_fields)
      ? (it.payload.form_fields as { label?: string; value?: string }[]).map((x) => ({
          label: String(x.label ?? ""),
          value: String(x.value ?? ""),
        }))
      : [];
    setEditFields(flds);
    setEditing(true);
    setErr("");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!open) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/requests/${open.request_id}`, {
        method: "PATCH",
        json: {
          title: editTitle,
          text: editFields.length ? undefined : editText,
          fields: editFields.length ? { form_fields: editFields } : undefined,
        },
      });
      setEditing(false);
      await Promise.all([reload(), slaFetch.reload(), refreshSession()]);
      setOpen((prev) =>
        prev
          ? {
              ...prev,
              title: editTitle,
              payload: {
                ...prev.payload,
                ...(editFields.length ? { form_fields: editFields } : { text: editText }),
              },
            }
          : null,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thể lưu chỉnh sửa");
    } finally {
      setBusy(false);
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAllEligible() {
    const eligible = pendingList.filter((a) => a.created_by_id !== me.user.id).map((a) => a.id);
    if (selectedIds.length === eligible.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligible);
    }
  }

  async function runBatch(decision: string) {
    if (!selectedIds.length) return;
    setBatchBusy(true);
    setBatchRes(null);
    setErr("");
    try {
      const r = await api<{ processed: { request_code: string }[]; skipped: { request_code: string; reason: string }[] }>("/approvals/batch-decision", {
        method: "POST",
        json: { approval_ids: selectedIds, decision, comment: batchComment },
      });
      setBatchRes(r);
      setSelectedIds([]);
      setBatchComment("");
      await Promise.all([reload(), slaFetch.reload(), refreshSession()]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thể duyệt hàng loạt");
    } finally {
      setBatchBusy(false);
    }
  }

  const quoteItems = (open && Array.isArray(open.payload.items) ? open.payload.items : []) as QuoteLineItem[];
  const quoteSched = (open && Array.isArray(open.payload.delivery_schedule) ? open.payload.delivery_schedule : []) as DeliveryBatch[];
  const prevSnap = open?.previous_snapshot;

  return (
    <div className="page">
      <div className="mb-3">
        <SubNavBar
          defaultTab="list"
          tabs={[
            { id: "list", label: "Hồ sơ trình duyệt" },
            { id: "batch", label: "Duyệt hàng loạt" },
            { id: "sla", label: "Thời gian xử lý (SLA)" },
          ]}
        />
      </div>
      <h1 className="page-title">Phê duyệt</h1>
      <p className="page-sub">
        {data?.can_decide
          ? "Xem bản nháp có cấu trúc, duyệt từng hồ sơ hoặc duyệt hàng loạt và theo dõi SLA xử lý."
          : "Theo dõi trạng thái và thời hạn xử lý (SLA) các hồ sơ bạn đã trình."}
      </p>

      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      {activeTab === "list" && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="pending">Chờ duyệt ({pendingList.length})</TabsTrigger>
                <TabsTrigger value="done">Đã quyết định ({allApprovals.length - pendingList.length})</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã, tiêu đề, người lập" className="h-8 pl-7 text-xs" />
              </div>
              <select value={appFilter} onChange={(e) => setAppFilter(e.target.value)} aria-label="Lọc loại phiếu" className="h-8 rounded-md border border-line bg-white px-2 text-xs">
                <option value="">Tất cả loại phiếu</option>
                {appNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>

          <Card className="mt-3 overflow-hidden">
            {loading ? <p className="p-6 text-sm text-ink-muted">Đang tải…</p> : list.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-muted">{tab === "pending" ? "Không có hồ sơ nào đang chờ." : "Chưa có hồ sơ nào được quyết định."}</p>
            ) : (
              <ul className="divide-y divide-line">
                {list.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => selectItem(a)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                          <span className="truncate">{a.title}</span>
                          {a.exception && <Badge tone="red">Ngoại lệ BGĐ · {a.exception.code}</Badge>}
                        </span>
                        <span className="text-xs text-ink-muted">{a.request_code} · v{a.version} · {a.app_name} · {a.created_by} · {fmtDate(a.created_at)}</span>
                      </span>
                      <Badge tone={statusTone(a.decision)}>{STATUS_LABEL[a.decision]}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {activeTab === "batch" && (
        <div className="mt-4 space-y-3">
          {!data?.can_decide ? (
            <Card><CardBody><p className="text-sm text-ink-muted">Chỉ Trưởng phòng, Giám đốc điều hành hoặc Quản trị viên mới có quyền duyệt hàng loạt.</p></CardBody></Card>
          ) : (
            <>
              <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={toggleSelectAllEligible}>
                    <CheckSquare size={14} /> {selectedIds.length > 0 ? `Bỏ chọn (${selectedIds.length})` : "Chọn tất cả hợp lệ"}
                  </Button>
                  <span className="text-xs text-ink-muted">Đã chọn <b>{selectedIds.length}</b> hồ sơ chờ duyệt</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                  <Input value={batchComment} onChange={(e) => setBatchComment(e.target.value)} placeholder="Ghi chú duyệt hàng loạt (tùy chọn)..." className="h-8 max-w-xs text-xs" />
                  <Button size="sm" disabled={batchBusy || selectedIds.length === 0} onClick={() => void runBatch("approved")}>
                    {batchBusy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Phê duyệt ({selectedIds.length})
                  </Button>
                  <Button size="sm" variant="outline" disabled={batchBusy || selectedIds.length === 0} onClick={() => void runBatch("revision_requested")}>
                    Yêu cầu sửa
                  </Button>
                  <Button size="sm" variant="danger" disabled={batchBusy || selectedIds.length === 0} onClick={() => void runBatch("rejected")}>
                    Từ chối
                  </Button>
                </div>
              </Card>
              {err && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
              {batchRes && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
                  <p className="font-semibold">Đã xử lý {batchRes.processed.length} hồ sơ: {batchRes.processed.map((p) => p.request_code).join(", ") || "0"}</p>
                  {batchRes.skipped.length > 0 && (
                    <p className="text-amber-800">Bỏ qua {batchRes.skipped.length}: {batchRes.skipped.map((s) => `${s.request_code} (${s.reason})`).join("; ")}</p>
                  )}
                </div>
              )}
              <Card className="overflow-hidden">
                {pendingList.length === 0 ? (
                  <p className="p-8 text-center text-sm text-ink-muted">Không còn hồ sơ nào đang chờ duyệt.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {pendingList.map((a) => {
                      const selfCreated = a.created_by_id === me.user.id;
                      const checked = selectedIds.includes(a.id);
                      return (
                        <li key={a.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                          <input
                            type="checkbox"
                            disabled={selfCreated}
                            checked={checked}
                            onChange={() => toggleSelect(a.id)}
                            aria-label={`Chọn ${a.request_code}`}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                          <button type="button" onClick={() => selectItem(a)} className="min-w-0 flex-1 text-left">
                            <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                              <span className="truncate">{a.title}</span>
                              {a.exception && <Badge tone="red">Ngoại lệ · {a.exception.code}</Badge>}
                              {selfCreated && <Badge tone="gray">Phiếu của bạn (không tự duyệt)</Badge>}
                            </span>
                            <span className="text-xs text-ink-muted">{a.request_code} · {a.app_name} · {a.created_by} · {fmtDate(a.created_at)}</span>
                          </button>
                          <Badge tone="amber">Chờ duyệt</Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {activeTab === "sla" && (
        <div className="mt-4 space-y-4">
          {slaFetch.loading ? (
            <p className="text-sm text-ink-muted">Đang tính toán SLA xử lý…</p>
          ) : slaFetch.data ? (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Card><CardBody><p className="text-title font-semibold">{slaFetch.data.summary.total}</p><p className="text-xs text-ink-muted">Tổng hồ sơ theo dõi</p></CardBody></Card>
                <Card><CardBody><p className="text-title font-semibold text-emerald-700">{slaFetch.data.summary.on_time_rate_pct}%</p><p className="text-xs text-ink-muted">Tỷ lệ đạt SLA</p></CardBody></Card>
                <Card><CardBody><p className="text-title font-semibold">{slaFetch.data.summary.avg_hours}h</p><p className="text-xs text-ink-muted">Thời gian xử lý TB</p></CardBody></Card>
                <Card><CardBody><p className="text-title font-semibold text-red-700">{slaFetch.data.summary.overdue_count} / {slaFetch.data.summary.near_due_count}</p><p className="text-xs text-ink-muted">Quá hạn / Sắp đến hạn</p></CardBody></Card>
              </div>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-ink-muted">
                      <tr>
                        <th className="px-3 py-2">Mã &amp; Tiêu đề</th>
                        <th className="px-3 py-2">Người trình</th>
                        <th className="px-3 py-2">Định mức SLA</th>
                        <th className="px-3 py-2">Đã trôi qua</th>
                        <th className="px-3 py-2">Trạng thái SLA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {slaFetch.data.items.map((it) => {
                        const badge = SLA_BADGE[it.sla_status] ?? SLA_BADGE.on_time;
                        const pct = Math.min(100, Math.round((it.elapsed_hours / Math.max(1, it.sla_hours)) * 100));
                        return (
                          <tr
                            key={it.id}
                            className="cursor-pointer hover:bg-slate-50"
                            onClick={() => {
                              const found = allApprovals.find((a) => a.id === it.id);
                              if (found) selectItem(found);
                            }}
                          >
                            <td className="px-3 py-2.5">
                              <p className="font-medium text-slate-900">{it.request_code} · {it.title}</p>
                              <p className="text-ink-muted">{it.app_name}</p>
                            </td>
                            <td className="px-3 py-2.5">{it.created_by}</td>
                            <td className="px-3 py-2.5 tabular-nums">{it.sla_hours}h</td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <span className="tabular-nums font-medium">{it.elapsed_hours}h</span>
                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                                  <div className={`h-full ${it.sla_status === "overdue" || it.sla_status === "breached" ? "bg-red-500" : it.sla_status === "near_due" ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5"><Badge tone={badge.tone}><Clock size={11} /> {badge.label}</Badge></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          ) : null}
        </div>
      )}

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        {open && (
          <SheetContent title={`Hồ sơ ${open.request_code}`}>
            <div className="scroll-thin flex-1 overflow-y-auto p-5 pr-12 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-ink-muted">{open.request_code} · phiên bản {open.version}</p>
                  <h2 className="mt-1 text-base font-semibold">{open.title}</h2>
                </div>
                <Badge tone={statusTone(open.decision)}>{STATUS_LABEL[open.decision]}</Badge>
              </div>
              {open.exception && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
                  <p className="font-semibold">Cảnh báo vượt ngưỡng thẩm quyền ({open.exception.code} · SLA {open.exception.sla_hours}h)</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {open.exception.reasons.map((rs, i) => <li key={i}>{rs}</li>)}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={open.quote_id ? `/api/v1/quotes/${open.quote_id}/pdf` : `/api/v1/requests/${open.request_id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-brand hover:bg-brand-50"
                >
                  <FileDown size={13} /> {open.quote_id ? "Tải PDF báo giá" : "Tải PDF phiếu"}
                </a>
                {open.decision === "pending" && !editing && (open.created_by_id === me.user.id || data?.can_decide) && (
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => startEdit(open)}>
                    <Pencil size={12} /> Chỉnh sửa
                  </Button>
                )}
                {open.decision !== "pending" && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"><Lock size={11} /> Đã khóa v{open.version}</span>
                )}
                <span className="text-xs text-ink-muted">{open.app_name} · {open.created_by}</span>
              </div>

              {prevSnap && (
                <div className="rounded-md border border-brand-200 bg-brand-50/40 p-3 space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-800">
                    <GitCompare size={13} /> So sánh thay đổi (v{open.version - 1} đã khóa → v{open.version})
                  </p>
                  <div className="grid gap-2 md:grid-cols-2 text-xs">
                    <div className="rounded bg-white p-2.5 border border-line">
                      <p className="font-semibold text-ink-muted">Bản v{open.version - 1} (đã khóa)</p>
                      <p className="mt-1 font-medium">{prevSnap.title}</p>
                      <p className="mt-1 text-slate-600 whitespace-pre-wrap">{String(prevSnap.payload?.text ?? "")}</p>
                    </div>
                    <div className="rounded bg-white p-2.5 border border-brand-300">
                      <p className="font-semibold text-brand-700">Bản v{open.version} (hiện tại)</p>
                      <p className="mt-1 font-medium">{open.title}</p>
                      <p className="mt-1 text-slate-700 whitespace-pre-wrap">{String(open.payload.text ?? "")}</p>
                      {Boolean(open.payload.revision_note) && (
                        <p className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-amber-800">Lý do sửa: {String(open.payload.revision_note)}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {Array.isArray(open.payload.form_fields) && open.payload.form_fields.length > 0 && (
                <div className="rounded-lg border border-line bg-white p-3 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Thông tin phiếu đề nghị</p>
                  <dl className="grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                    {(open.payload.form_fields as { label?: string; value?: string }[]).map((f, idx) => (
                      <div key={idx} className="min-w-0">
                        <dt className="text-ink-muted">{String(f.label ?? "")}</dt>
                        <dd className="font-medium text-slate-800 break-words">{String(f.value ?? "")}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              <div className="rounded-md bg-slate-50 p-3 text-sm whitespace-pre-wrap">{String(open.payload.text ?? "")}</div>

              {editing && (
                <form onSubmit={saveEdit} className="space-y-3 rounded-lg border border-brand-200 bg-brand-50/30 p-3">
                  <p className="text-xs font-semibold text-brand-800">Chỉnh sửa nội dung phiếu ({open.request_code})</p>
                  <div><Label htmlFor="ed-t">Tiêu đề phiếu</Label><Input id="ed-t" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required /></div>
                  {editFields.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {editFields.map((f, idx) => (
                        <div key={idx}>
                          <Label className="text-2xs">{f.label}</Label>
                          <Input
                            value={f.value}
                            onChange={(e) => setEditFields((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div><Label htmlFor="ed-x">Nội dung chi tiết</Label><Textarea id="ed-x" value={editText} onChange={(e) => setEditText(e.target.value)} className="min-h-[90px]" required /></div>
                  )}
                  {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={busy}>{busy ? "Đang lưu…" : "Lưu thay đổi"}</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>Hủy</Button>
                  </div>
                </form>
              )}

              {quoteItems.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Chi tiết hạng mục &amp; VAT</h3>
                  <div className="overflow-x-auto rounded-md border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-ink-muted">
                        <tr><th className="px-2.5 py-1.5">Hạng mục</th><th className="px-2.5 py-1.5 text-right">SL</th><th className="px-2.5 py-1.5 text-right">Đơn giá</th><th className="px-2.5 py-1.5 text-right">VAT</th><th className="px-2.5 py-1.5 text-right">Thành tiền</th></tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {quoteItems.map((it, idx) => (
                          <tr key={idx}>
                            <td className="px-2.5 py-1.5"><span className="font-medium">{it.sku}</span> · {it.name}</td>
                            <td className="px-2 py-1.5 text-right tabular-nums">{it.qty}</td>
                            <td className="px-2 py-1.5 text-right tabular-nums">{vnd(it.unit_price_vnd)}</td>
                            <td className="px-2 py-1.5 text-right tabular-nums">{it.vat_rate}%</td>
                            <td className="px-2.5 py-1.5 text-right font-medium tabular-nums">{vnd(it.line_total_vnd)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="rounded-md bg-slate-50 p-2.5 text-xs space-y-1">
                    <div className="flex justify-between text-ink-muted"><span>Tạm tính</span><span className="tabular-nums">{vnd(Number(open.payload.subtotal_vnd ?? 0))}</span></div>
                    <div className="flex justify-between text-ink-muted"><span>Thuế VAT</span><span className="tabular-nums">{vnd(Number(open.payload.vat_total_vnd ?? 0))}</span></div>
                    <div className="flex justify-between font-semibold text-sm"><span>Tổng sau VAT</span><span className="tabular-nums">{vnd(Number(open.payload.total_vnd ?? 0))}</span></div>
                  </div>
                </div>
              )}

              {quoteSched.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Lịch giao hàng ({quoteSched.length} đợt)</h3>
                  <ul className="mt-1.5 divide-y divide-line rounded-md border border-line text-xs">
                    {quoteSched.map((b, idx) => (
                      <li key={idx} className="flex justify-between gap-2 px-3 py-2">
                        <span><b>{b.batch}</b> ({b.date}) · {b.location}</span>
                        <span className="text-ink-muted">{b.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {open.decision !== "pending" && (
                <p className="text-sm">Quyết định bởi <b>{open.decided_by}</b>{open.decided_at ? ` lúc ${fmtDate(open.decided_at)}` : ""}.{open.comment ? ` Ghi chú: ${open.comment}` : ""}</p>
              )}

              {open.can_revise && !revising && (
                <Button variant="outline" onClick={() => setRevising(true)}>
                  <RotateCcw size={14} /> Lập phiên bản mới (v{open.version + 1})
                </Button>
              )}

              {revising && (
                <form onSubmit={submitRevise} className="space-y-3 rounded-md border border-line p-3">
                  <p className="text-xs text-ink-muted">Phiên bản v{open.version} vẫn được khóa giữ nguyên; hệ thống sẽ tạo v{open.version + 1} trình duyệt lại.</p>
                  <div><Label htmlFor="rt">Tiêu đề mới</Label><Input id="rt" value={revTitle} onChange={(e) => setRevTitle(e.target.value)} required /></div>
                  <div><Label htmlFor="rx">Nội dung chỉnh sửa</Label><Textarea id="rx" value={revText} onChange={(e) => setRevText(e.target.value)} required className="min-h-[80px]" /></div>
                  <div><Label htmlFor="rn">Lý do lập phiên bản mới</Label><Input id="rn" value={revNote} onChange={(e) => setRevNote(e.target.value)} placeholder="Ví dụ: Điều chỉnh số lượng hoặc bổ sung điều khoản" /></div>
                  {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
                  <div className="flex gap-2">
                    <Button type="submit" disabled={busy}>{busy ? "Đang tạo…" : `Trình bản v${open.version + 1}`}</Button>
                    <Button type="button" variant="outline" onClick={() => setRevising(false)}>Hủy</Button>
                  </div>
                </form>
              )}

              {open.decision === "pending" && data?.can_decide && (
                <div className="space-y-3">
                  <div><Label htmlFor="cm">Ghi chú (tùy chọn)</Label><Textarea id="cm" value={comment} onChange={(e) => setComment(e.target.value)} className="min-h-[72px]" /></div>
                  {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} onClick={() => void decide("approved")}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Phê duyệt</Button>
                    <Button variant="outline" disabled={busy} onClick={() => void decide("revision_requested")}><MessageSquareWarning size={14} /> Yêu cầu sửa</Button>
                    <Button variant="danger" disabled={busy} onClick={() => void decide("rejected")}><X size={14} /> Từ chối</Button>
                  </div>
                </div>
              )}
              {open.decision === "pending" && !data?.can_decide && <p className="text-sm text-ink-muted">Hồ sơ đang chờ Trưởng phòng quyết định.</p>}
            </div>
          </SheetContent>
        )}
      </Dialog>
    </div>
  );
}
