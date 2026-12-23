"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, FileDown, GitCompare, Loader2, Lock, MessageSquareWarning, RotateCcw, X } from "lucide-react";
import { api, type ApprovalItem, type DeliveryBatch, type QuoteLineItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Card } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { STATUS_LABEL, fmtDate, vnd } from "@/lib/utils";

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <ApprovalsInner />
    </Suspense>
  );
}

function ApprovalsInner() {
  const params = useSearchParams();
  const targetCode = params.get("code")?.trim() ?? "";
  const { data, loading, error, reload } = useFetch<{ approvals: ApprovalItem[]; can_decide: boolean }>("/approvals");
  const [tab, setTab] = useState("pending");
  const [open, setOpen] = useState<ApprovalItem | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const autoOpened = useRef(false);

  const [revising, setRevising] = useState(false);
  const [revTitle, setRevTitle] = useState("");
  const [revText, setRevText] = useState("");
  const [revNote, setRevNote] = useState("");

  const list = (data?.approvals ?? []).filter((a) => (tab === "pending" ? a.decision === "pending" : a.decision !== "pending"));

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
    if (!targetCode || autoOpened.current || !data?.approvals?.length) return;
    const match = data.approvals.find((a) => a.request_code.toLowerCase() === targetCode.toLowerCase());
    if (match) {
      autoOpened.current = true;
      setTab(match.decision === "pending" ? "pending" : "done");
      selectItem(match);
    }
  }, [targetCode, data, selectItem]);

  async function decide(decision: string) {
    if (!open) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/approvals/${open.id}/decision`, { method: "POST", json: { decision, comment } });
      setOpen(null);
      setComment("");
      await reload();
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
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thể lập phiên bản mới");
    } finally {
      setBusy(false);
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
      <p className="page-sub">{data?.can_decide ? "Xem bản nháp, quyết định và lưu lại lý do. Bản đã duyệt được khóa phiên bản; chỉnh sửa sẽ tạo phiên bản mới." : "Theo dõi trạng thái các hồ sơ bạn đã trình."}</p>
      <Tabs value={tab} onValueChange={setTab} className="mt-4">
        <TabsList>
          <TabsTrigger value="pending">Chờ duyệt</TabsTrigger>
          <TabsTrigger value="done">Đã quyết định</TabsTrigger>
        </TabsList>
      </Tabs>
      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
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
              {open.quote_id && (
                <a
                  href={`/api/v1/quotes/${open.quote_id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-brand hover:bg-brand-50"
                >
                  <FileDown size={13} /> Tải PDF báo giá
                </a>
              )}
              <div className="flex flex-wrap items-center gap-2">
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

              {quoteItems.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Chi tiết hạng mục &amp; VAT</h3>
                  <div className="overflow-x-auto rounded-md border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-ink-muted">
                        <tr><th className="px-2.5 py-1.5">Hạng mục</th><th className="px-2 py-1.5 text-right">SL</th><th className="px-2 py-1.5 text-right">Đơn giá</th><th className="px-2 py-1.5 text-right">VAT</th><th className="px-2.5 py-1.5 text-right">Thành tiền</th></tr>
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
