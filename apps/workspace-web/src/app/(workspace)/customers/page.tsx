"use client";

import Link from "next/link";
import { useState } from "react";
import { FileDown, FilePlus2, Lock, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api, type Customer, type SyncNocoBaseResult } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { STATUS_LABEL, vnd } from "@/lib/utils";

interface DraftLine { sku: string; name: string; qty: number; unit_price_vnd: number; vat_rate: number }
interface DraftBatch { batch: string; date: string; location: string; note: string }

const EMPTY_LINE = (): DraftLine => ({ sku: "ST-01", name: "Bộ thực hành robot STEM ST-01", qty: 5, unit_price_vnd: 7_500_000, vat_rate: 8 });
const EMPTY_BATCH = (n: number): DraftBatch => ({ batch: `Đợt ${n}`, date: "15/01/2027", location: "", note: "" });

export default function CustomersPage() {
  const { data, loading, error, reload } = useFetch<{ customers: Customer[]; financial_access: boolean }>("/customers");
  const [open, setOpen] = useState<Customer | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [customerId, setCustomerId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([EMPTY_LINE()]);
  const [batches, setBatches] = useState<DraftBatch[]>([EMPTY_BATCH(1)]);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [createdMsg, setCreatedMsg] = useState("");

  async function syncNocoBase() {
    setSyncing(true);
    setCreatedMsg("");
    try {
      const res = await api<SyncNocoBaseResult>("/admin/sync-nocobase", { method: "POST" });
      await reload();
      setCreatedMsg(`Đã đồng bộ 2 chiều NocoBase: nhận ${res.pulled_customers} KH, ${res.pulled_quotes} báo giá; đẩy ${res.pushed_customers} KH.`);
    } catch (err) {
      setCreatedMsg(err instanceof Error ? err.message : "Chưa đồng bộ được NocoBase");
    } finally {
      setSyncing(false);
    }
  }

  async function openDetail(c: Customer) {
    setOpen(c);
    setDetailLoading(true);
    try {
      const full = await api<Customer>(`/customers/${c.id}`);
      setOpen(full);
    } catch {} finally {
      setDetailLoading(false);
    }
  }

  function startQuote(cid?: number) {
    const targetId = cid ?? data?.customers[0]?.id ?? 0;
    const target = data?.customers.find((x) => x.id === targetId);
    setCustomerId(targetId);
    setTitle(target ? `Báo giá thiết bị cho ${target.name}` : "Báo giá thiết bị");
    setNote("");
    setLines([EMPTY_LINE()]);
    setBatches([{ batch: "Đợt 1", date: "15/01/2027", location: target?.name ?? "", note: "Giao thiết bị đợt 1" }]);
    setFormErr("");
    setQuoteOpen(true);
  }

  const subtotal = lines.reduce((s, l) => s + (l.qty || 0) * (l.unit_price_vnd || 0), 0);
  const vatTotal = lines.reduce((s, l) => s + Math.round((l.qty || 0) * (l.unit_price_vnd || 0) * (l.vat_rate || 0) / 100), 0);
  const grandTotal = subtotal + vatTotal;

  async function submitQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId) { setFormErr("Vui lòng chọn khách hàng"); return; }
    setBusy(true);
    setFormErr("");
    try {
      const res = await api<{ quote: { quote_code: string; grand_total_vnd: number } }>("/quotes", {
        method: "POST",
        json: {
          customer_id: customerId,
          title,
          note,
          items: lines,
          delivery_schedule: batches.filter((b) => b.location.trim() && b.date.trim()),
          idempotency_key: `ui-quote-${Date.now()}`,
        },
      });
      setQuoteOpen(false);
      setCreatedMsg(`Đã lập báo giá ${res.quote.quote_code} (${vnd(res.quote.grand_total_vnd)}) và chuyển sang hàng chờ Phê duyệt.`);
      await reload();
      if (open && open.id === customerId) {
        const full = await api<Customer>(`/customers/${customerId}`);
        setOpen(full);
      }
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : "Không thể lập báo giá");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Khách hàng 360°</h1>
          <p className="page-sub">Một hồ sơ cho mỗi khách hàng. Giá trị cơ hội và giá trị báo giá được tách riêng để không cộng trùng.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data?.financial_access && (
            <Button variant="outline" onClick={() => void syncNocoBase()} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? "animate-spin" : ""} /> Đồng bộ 2 chiều NocoBase
            </Button>
          )}
          <Button onClick={() => startQuote()} disabled={!data?.customers.length}>
            <FilePlus2 size={15} /> Lập báo giá mới
          </Button>
        </div>
      </div>

      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {createdMsg && (
        <p className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <span>{createdMsg}</span>
          <Link href="/approvals" className="font-semibold underline">Mở Phê duyệt</Link>
        </p>
      )}
      {data && !data.financial_access && (
        <p className="mt-3 flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800"><Lock size={13} /> Sổ công nợ chi tiết chỉ hiển thị với Trưởng phòng và Ban Giám đốc.</p>
      )}

      <Card className="mt-4 overflow-hidden">
        {loading ? <p className="p-6 text-sm text-ink-muted">Đang tải…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-ink-muted">
                <tr><th className="px-4 py-2 font-medium">Khách hàng</th><th className="px-4 py-2 font-medium">Nhóm</th><th className="px-4 py-2 text-right font-medium">Cơ hội</th><th className="px-4 py-2 text-right font-medium">Báo giá</th><th className="px-4 py-2 text-right font-medium">Công nợ</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data?.customers.map((c) => (
                  <tr key={c.id} onClick={() => void openDetail(c)} className="cursor-pointer hover:bg-slate-50">
                    <td className="px-4 py-2.5"><p className="font-medium">{c.name}</p><p className="text-xs text-ink-muted">{c.customer_code}</p></td>
                    <td className="px-4 py-2.5 text-slate-600">{c.segment}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">{vnd(c.open_opportunities_vnd)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">{vnd(c.active_quotes_vnd)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">{c.financial_access ? vnd(c.debt_total_vnd) : <span className="inline-flex items-center gap-1 text-xs text-ink-muted"><Lock size={12} /> Hạn chế</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        {open && (
          <SheetContent title={open.name}>
            <div className="scroll-thin flex-1 overflow-y-auto p-5 pr-12">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-ink-muted">{open.customer_code} · {open.segment}</p>
                  <h2 className="mt-1 text-base font-semibold">{open.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{open.contact_name} · {open.contact_phone}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => startQuote(open.id)}>
                  <FilePlus2 size={13} /> Lập báo giá
                </Button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-md bg-slate-50 p-3"><p className="text-xs text-ink-muted">Giá trị cơ hội (tách riêng)</p><p className="mt-0.5 font-semibold tabular-nums whitespace-nowrap">{vnd(open.open_opportunities_vnd)}</p></div>
                <div className="rounded-md bg-slate-50 p-3"><p className="text-xs text-ink-muted">Báo giá đang mở</p><p className="mt-0.5 font-semibold tabular-nums whitespace-nowrap">{vnd(open.active_quotes_vnd)}</p></div>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Báo giá đã lập</h3>
                {typeof open.listening_count === "number" && (
                  <Link href="/listening" className="text-xs text-brand-700 hover:underline">{open.listening_count} hội thoại Listening</Link>
                )}
              </div>
              {detailLoading ? <p className="mt-2 text-xs text-ink-muted">Đang tải danh sách báo giá…</p> : open.quotes?.length ? (
                <ul className="mt-2 divide-y divide-line rounded-md border border-line">
                  {open.quotes.map((q) => (
                    <li key={q.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{q.quote_code} · v{q.version} — {q.title}</p>
                        <p className="text-xs text-ink-muted">{q.items_count} hạng mục · {q.delivery_batches} đợt giao · VAT {vnd(q.vat_total_vnd)}</p>
                      </div>
                      <div className="shrink-0 text-right space-y-1">
                        <p className="font-semibold tabular-nums">{vnd(q.grand_total_vnd)}</p>
                        <div className="flex items-center justify-end gap-1.5">
                          <Badge tone={statusTone(q.status)}>{STATUS_LABEL[q.status] ?? q.status}</Badge>
                          <a
                            href={`/api/v1/quotes/${q.id}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[11px] font-medium text-brand hover:bg-brand-50"
                          >
                            <FileDown size={11} /> PDF
                          </a>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-xs text-ink-muted">Chưa có báo giá chi tiết cho khách hàng này.</p>}

              <div className="mt-5 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Hợp đồng &amp; Hồ sơ liên quan</h3>
                <Link href="/apps" className="text-xs text-brand-700 hover:underline">Lập hồ sơ mới →</Link>
              </div>
              {detailLoading ? <p className="mt-2 text-xs text-ink-muted">Đang tải hợp đồng…</p> : open.contracts?.length ? (
                <ul className="mt-2 divide-y divide-line rounded-md border border-line">
                  {open.contracts.map((ct) => (
                    <li key={`${ct.kind}-${ct.id}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{ct.code} — {ct.title}</p>
                        <p className="text-xs text-ink-muted">{ct.kind}{ct.created_at ? ` · ${ct.created_at.slice(0, 10)}` : ""}</p>
                      </div>
                      <div className="shrink-0 text-right space-y-1">
                        {ct.value_vnd > 0 && <p className="font-semibold tabular-nums whitespace-nowrap">{vnd(ct.value_vnd)}</p>}
                        <Badge tone={statusTone(ct.status)}>{STATUS_LABEL[ct.status] ?? ct.status}</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-xs text-ink-muted">Chưa có hợp đồng hoặc hồ sơ đính kèm riêng cho khách hàng này.</p>}

              <h3 className="mt-5 text-sm font-semibold">Công nợ &amp; chứng từ MISA</h3>
              {open.financial_access ? (
                <>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="rounded-md bg-slate-50 p-3"><p className="text-xs text-ink-muted">Tổng phải thu</p><p className="mt-0.5 font-semibold tabular-nums whitespace-nowrap">{vnd(open.debt_total_vnd)}</p></div>
                    <div className="rounded-md bg-red-50 p-3"><p className="text-xs text-red-700">Quá hạn</p><p className="mt-0.5 font-semibold tabular-nums whitespace-nowrap text-red-700">{vnd(open.debt_overdue_vnd)}</p></div>
                  </div>
                  {open.misa_vouchers.length ? (
                    <ul className="mt-3 divide-y divide-line rounded-md border border-line">
                      {open.misa_vouchers.map((v) => (
                        <li key={v.code} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                          <span><b>{v.code}</b><span className="block text-xs text-ink-muted">{v.date}</span></span>
                          <span className="text-right"><span className="block tabular-nums">{vnd(v.amount)}</span><Badge tone={v.status.includes("quá") || v.status.includes("Quá") ? "red" : "green"}>{v.status}</Badge></span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-3 text-sm text-ink-muted">Khách hàng này chưa có chứng từ công nợ.</p>}
                </>
              ) : (
                <p className="mt-2 flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2.5 text-sm text-amber-800"><Lock size={15} className="mt-0.5 shrink-0" />{open.financial_note}</p>
              )}
            </div>
          </SheetContent>
        )}
      </Dialog>

      <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
        <SheetContent title="Lập báo giá nhiều dòng">
          <form onSubmit={submitQuote} className="scroll-thin flex-1 space-y-4 overflow-y-auto p-5 pr-12">
            <div>
              <Label htmlFor="qc">Khách hàng</Label>
              <select id="qc" value={customerId} onChange={(e) => setCustomerId(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm">
                {data?.customers.map((c) => <option key={c.id} value={c.id}>{c.customer_code} — {c.name}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="qt">Tiêu đề báo giá</Label>
              <Input id="qt" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>Hạng mục hàng hóa / dịch vụ</Label>
                <Button type="button" size="sm" variant="outline" onClick={() => setLines([...lines, EMPTY_LINE()])}>
                  <Plus size={13} /> Thêm dòng
                </Button>
              </div>
              <div className="mt-2 space-y-2">
                {lines.map((l, idx) => (
                  <div key={idx} className="rounded-md border border-line bg-slate-50/70 p-2.5 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <Input placeholder="Mã SKU" value={l.sku} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, sku: e.target.value } : x))} required />
                      <Input placeholder="Tên hàng hóa / dịch vụ" className="col-span-2" value={l.name} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))} required />
                    </div>
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <Input type="number" min={1} placeholder="SL" className="col-span-2" value={l.qty} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x))} required />
                      <Input type="number" min={0} step={50000} placeholder="Đơn giá" className="col-span-4" value={l.unit_price_vnd} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, unit_price_vnd: Math.max(0, Number(e.target.value)) } : x))} required />
                      <select value={l.vat_rate} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, vat_rate: Number(e.target.value) } : x))}
                        className="col-span-3 h-9 rounded-md border border-line bg-white px-1.5 text-xs">
                        <option value={0}>VAT 0%</option>
                        <option value={5}>VAT 5%</option>
                        <option value={8}>VAT 8%</option>
                        <option value={10}>VAT 10%</option>
                      </select>
                      <div className="col-span-3 flex items-center justify-end gap-1 whitespace-nowrap">
                        <span className="text-xs font-medium tabular-nums">{vnd(Math.round(l.qty * l.unit_price_vnd * (1 + l.vat_rate / 100)))}</span>
                        {lines.length > 1 && (
                          <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== idx))} className="p-1 text-slate-400 hover:text-red-600" aria-label="Xóa dòng">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>Lịch giao hàng nhiều đợt</Label>
                <Button type="button" size="sm" variant="outline" onClick={() => setBatches([...batches, EMPTY_BATCH(batches.length + 1)])}>
                  <Plus size={13} /> Thêm đợt
                </Button>
              </div>
              <div className="mt-2 space-y-2">
                {batches.map((b, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center rounded-md border border-line p-2">
                    <Input className="col-span-2" placeholder="Đợt" value={b.batch} onChange={(e) => setBatches(batches.map((x, i) => i === idx ? { ...x, batch: e.target.value } : x))} />
                    <Input className="col-span-4" placeholder="Ngày" value={b.date} onChange={(e) => setBatches(batches.map((x, i) => i === idx ? { ...x, date: e.target.value } : x))} />
                    <Input className="col-span-5" placeholder="Địa điểm / ghi chú" value={b.location} onChange={(e) => setBatches(batches.map((x, i) => i === idx ? { ...x, location: e.target.value } : x))} />
                    <button type="button" onClick={() => setBatches(batches.filter((_, i) => i !== idx))} className="col-span-1 p-1 text-slate-400 hover:text-red-600" aria-label="Xóa đợt">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="qn">Ghi chú trình duyệt (tùy chọn)</Label>
              <Textarea id="qn" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[60px]" />
            </div>

            <div className="rounded-md bg-slate-50 p-3 text-sm space-y-1">
              <div className="flex justify-between text-ink-muted"><span>Tạm tính trước thuế</span><span className="tabular-nums">{vnd(subtotal)}</span></div>
              <div className="flex justify-between text-ink-muted"><span>Thuế VAT</span><span className="tabular-nums">{vnd(vatTotal)}</span></div>
              <div className="flex justify-between font-semibold border-t border-line pt-1"><span>Tổng cộng sau VAT</span><span className="tabular-nums">{vnd(grandTotal)}</span></div>
            </div>

            {formErr && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{formErr}</p>}
            <Button type="submit" disabled={busy} className="w-full">{busy ? "Đang trình duyệt…" : "Tạo báo giá & Trình duyệt"}</Button>
          </form>
        </SheetContent>
      </Dialog>
    </div>
  );
}
