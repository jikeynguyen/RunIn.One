"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, FileDown, Loader2, Plus, Trash2 } from "lucide-react";
import { api, type AppItem, type Customer, type RequestItem } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { uid, vnd } from "@/lib/utils";

interface LineRow {
  sku: string;
  name: string;
  qty: number;
  unit_price_vnd: number;
  vat_rate: number;
}

interface BatchRow {
  batch: string;
  date: string;
  location: string;
  note: string;
}

export function AppFormDialog({
  app,
  onClose,
  onCreated,
}: {
  app: AppItem;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const [idem] = useState(uid);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingCust, setLoadingCust] = useState(false);

  const [doneReq, setDoneReq] = useState<{
    req?: RequestItem;
    quoteId?: number;
    code: string;
    status: string;
    dup: boolean;
  } | null>(null);

  // Common & specialized states
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [customerId, setCustomerId] = useState<string>("");

  // Quote / Purchase / Advance line items
  const [lines, setLines] = useState<LineRow[]>([
    { sku: app.app_key === "quote" ? "KIOSK-BM" : app.app_key === "advance" ? "TU-01" : "VT-01", name: app.app_key === "quote" ? "Kiosk tra cứu tự động 24 inch" : app.app_key === "advance" ? "Chi phí lưu trú & đi lại" : "Thiết bị / Vật tư đề xuất", qty: 1, unit_price_vnd: 15000000, vat_rate: app.app_key === "advance" ? 0 : 8 },
  ]);
  const [discountPct, setDiscountPct] = useState("0");
  const [batches, setBatches] = useState<BatchRow[]>([
    { batch: "Đợt 1", date: todayStr, location: "Tại địa điểm khách hàng", note: "Bàn giao và nghiệm thu" },
  ]);

  // Purchase
  const [supplier, setSupplier] = useState("");
  const [needDate, setNeedDate] = useState(todayStr);

  // Vehicle
  const [vehDate, setVehDate] = useState(todayStr);
  const [vehStart, setVehStart] = useState("08:00");
  const [vehEnd, setVehEnd] = useState("17:00");
  const [vehPickup, setVehPickup] = useState("Văn phòng THH Holdings");
  const [vehDest, setVehDest] = useState("");
  const [vehPeople, setVehPeople] = useState("4");
  const [vehType, setVehType] = useState("Xe 7 chỗ");

  // Leave
  const [leaveType, setLeaveType] = useState("Nghỉ phép năm");
  const [leaveFrom, setLeaveFrom] = useState(todayStr);
  const [leaveTo, setLeaveTo] = useState(todayStr);
  const [leaveHandover, setLeaveHandover] = useState("");
  const [leavePhone, setLeavePhone] = useState("");

  // Timekeeping
  const [timeDate, setTimeDate] = useState(todayStr);
  const [timeKind, setTimeKind] = useState("Quên chấm công giờ vào");
  const [timeHour, setTimeHour] = useState("08:30");
  const [timeVerifier, setTimeVerifier] = useState("Trưởng phòng trực tiếp");

  // Advance
  const [advTrip, setAdvTrip] = useState("");
  const [advDeadline, setAdvDeadline] = useState(todayStr);
  const [advMethod, setAdvMethod] = useState("Chuyển khoản cá nhân");

  // IT
  const [itGroup, setItGroup] = useState("Phần mềm / Tài khoản");
  const [itPriority, setItPriority] = useState("Cao");
  const [itAsset, setItAsset] = useState("");

  // Inventory lookup
  const [invSku, setInvSku] = useState("ST-01");
  const [invWarehouse, setInvWarehouse] = useState("Kho Hà Nội");

  // Strategy / Contract / Tender / Rollout
  const [projectName, setProjectName] = useState("");
  const [estValue, setEstValue] = useState("120000000");
  const [deadlineDate, setDeadlineDate] = useState(todayStr);
  const [keyTerms, setKeyTerms] = useState("");

  useEffect(() => {
    if (["quote", "debt", "business", "contract", "tender", "rollout"].includes(app.app_key)) {
      setLoadingCust(true);
      api<{ customers: Customer[] }>("/customers")
        .then((r) => {
          setCustomers(r.customers);
          if (r.customers.length > 0) setCustomerId(String(r.customers[0].id));
        })
        .catch(() => {})
        .finally(() => setLoadingCust(false));
    }
  }, [app.app_key]);

  const totals = useMemo(() => {
    let sub = 0;
    let vat = 0;
    for (const l of lines) {
      const s = (Number(l.qty) || 0) * (Number(l.unit_price_vnd) || 0);
      const v = Math.round((s * (Number(l.vat_rate) || 0)) / 100);
      sub += s;
      vat += v;
    }
    const disc = Math.max(0, Math.min(100, Number(discountPct) || 0));
    const discAmt = Math.round((sub * disc) / 100);
    return { sub, vat, disc, discAmt, grand: Math.max(0, sub - discAmt + vat) };
  }, [lines, discountPct]);

  const leaveDays = useMemo(() => {
    const d1 = new Date(leaveFrom);
    const d2 = new Date(leaveTo);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime()) || d2 < d1) return 1;
    return Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1;
  }, [leaveFrom, leaveTo]);

  const selectedCustomer = customers.find((c) => String(c.id) === customerId) ?? null;

  function addLine() {
    setLines((prev) => [
      ...prev,
      { sku: `HM-0${prev.length + 1}`, name: "", qty: 1, unit_price_vnd: 0, vat_rate: app.app_key === "advance" ? 0 : 8 },
    ]);
  }
  function updateLine(idx: number, patch: Partial<LineRow>) {
    setLines((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }
  function removeLine(idx: number) {
    setLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      if (app.app_key === "quote") {
        if (!selectedCustomer) throw new Error("Vui lòng chọn khách hàng");
        const cleanItems = lines.filter((l) => l.name.trim());
        if (cleanItems.length === 0) throw new Error("Vui lòng nhập ít nhất 1 hạng mục");
        const disc = Number(discountPct) || 0;
        const r = await api<{
          deduplicated: boolean;
          quote: { id: number; quote_code: string; status: string };
        }>("/quotes", {
          method: "POST",
          json: {
            customer_id: selectedCustomer.id,
            title: title.trim() || `Báo giá ${selectedCustomer.name}`,
            items: cleanItems.map((l) => ({
              sku: l.sku.trim() || "SKU",
              name: l.name.trim(),
              qty: Math.max(1, Number(l.qty) || 1),
              unit_price_vnd: Math.max(0, Number(l.unit_price_vnd) || 0),
              vat_rate: Math.max(0, Math.min(20, Number(l.vat_rate) || 0)),
            })),
            delivery_schedule: batches.filter((b) => b.location.trim()),
            note: (disc > 0 ? `Chiết khấu ${disc}%. ` : "") + note.trim(),
            idempotency_key: idem,
          },
        });
        setDoneReq({ quoteId: r.quote.id, code: r.quote.quote_code, status: r.quote.status, dup: r.deduplicated });
        onCreated?.();
        return;
      }

      let reqTitle = title.trim();
      let formFields: { label: string; value: string }[] = [];
      let extraFields: Record<string, unknown> = {};

      if (app.app_key === "purchase") {
        const cleanItems = lines.filter((l) => l.name.trim());
        if (cleanItems.length === 0) throw new Error("Vui lòng nhập ít nhất 1 mặt hàng cần mua");
        reqTitle = reqTitle || `Đề nghị mua hàng (${cleanItems.length} mặt hàng)`;
        formFields = [
          { label: "Nhà cung cấp dự kiến", value: supplier.trim() || "Đề xuất bộ phận Mua hàng chọn" },
          { label: "Ngày cần hàng", value: needDate },
          { label: "Tổng cộng (sau VAT)", value: vnd(totals.grand) },
          { label: "Lý do / Dự án", value: note.trim() || "Phục vụ vận hành / dự án" },
        ];
        extraFields = {
          items: cleanItems.map((l) => {
            const sub = l.qty * l.unit_price_vnd;
            const vat = Math.round((sub * l.vat_rate) / 100);
            return { ...l, line_subtotal_vnd: sub, line_vat_vnd: vat, line_total_vnd: sub + vat };
          }),
          subtotal_vnd: totals.sub,
          vat_total_vnd: totals.vat,
          total_vnd: totals.grand,
          amount_vnd: totals.grand,
        };
      } else if (app.app_key === "vehicle") {
        if (!vehDest.trim()) throw new Error("Vui lòng nhập điểm đến");
        reqTitle = reqTitle || `Điều xe đi ${vehDest.trim()} (${vehDate})`;
        formFields = [
          { label: "Ngày đi", value: vehDate },
          { label: "Khung giờ", value: `${vehStart} → ${vehEnd}` },
          { label: "Điểm đón", value: vehPickup.trim() },
          { label: "Điểm đến", value: vehDest.trim() },
          { label: "Số người & Loại xe", value: `${vehPeople} người · ${vehType}` },
          { label: "Mục đích công tác", value: note.trim() || "Làm việc với khách hàng / đối tác" },
        ];
      } else if (app.app_key === "advance") {
        const cleanItems = lines.filter((l) => l.name.trim());
        reqTitle = reqTitle || `Tạm ứng công tác — ${advTrip.trim() || "Chuyến công tác"}`;
        formFields = [
          { label: "Chuyến công tác / Dự án", value: advTrip.trim() || "Công tác theo kế hoạch" },
          { label: "Tổng số tiền tạm ứng", value: vnd(totals.grand) },
          { label: "Hạn hoàn ứng dự kiến", value: advDeadline },
          { label: "Hình thức chi", value: advMethod },
          { label: "Ghi chú", value: note.trim() || "Theo quy chế công tác phí HC-12" },
        ];
        extraFields = {
          items: cleanItems.map((l) => ({ ...l, line_total_vnd: l.qty * l.unit_price_vnd })),
          total_vnd: totals.grand,
          amount_vnd: totals.grand,
        };
      } else if (app.app_key === "leave") {
        reqTitle = reqTitle || `${leaveType} (${leaveDays} ngày: ${leaveFrom} → ${leaveTo})`;
        formFields = [
          { label: "Loại nghỉ", value: leaveType },
          { label: "Thời gian", value: `${leaveFrom} → ${leaveTo} (${leaveDays} ngày)` },
          { label: "Người nhận bàn giao", value: leaveHandover.trim() || "Đã sắp xếp nội bộ phòng" },
          { label: "SĐT liên hệ khẩn", value: leavePhone.trim() || "Theo danh bạ nội bộ" },
          { label: "Lý do nghỉ", value: note.trim() || "Việc cá nhân / gia đình" },
        ];
      } else if (app.app_key === "time") {
        reqTitle = reqTitle || `Bổ sung công ngày ${timeDate} (${timeKind})`;
        formFields = [
          { label: "Ngày chấm công", value: timeDate },
          { label: "Loại giải trình", value: timeKind },
          { label: "Giờ thực tế", value: timeHour },
          { label: "Người xác nhận", value: timeVerifier.trim() },
          { label: "Lý do chi tiết", value: note.trim() || "Đi gặp khách hàng / lỗi máy chấm công" },
        ];
      } else if (app.app_key === "it") {
        reqTitle = reqTitle || `Hỗ trợ IT [${itGroup}] — ${itAsset.trim() || "Sự cố hệ thống"}`;
        formFields = [
          { label: "Nhóm sự cố", value: itGroup },
          { label: "Mức độ ưu tiên", value: itPriority },
          { label: "Thiết bị / Phần mềm", value: itAsset.trim() || "Máy trạm / Hệ thống nội bộ" },
          { label: "Mô tả lỗi & tác động", value: note.trim() || "Cần bộ phận CNTT hỗ trợ kiểm tra" },
        ];
      } else if (app.app_key === "inventory") {
        reqTitle = reqTitle || `Tra cứu tồn kho mã ${invSku.trim()} (${invWarehouse})`;
        formFields = [
          { label: "Mã hàng / SKU", value: invSku.trim() },
          { label: "Kho kiểm tra", value: invWarehouse },
          { label: "Ghi chú nhu cầu", value: note.trim() || "Kiểm tra số lượng sẵn sàng xuất kho" },
        ];
      } else {
        // business, contract, tender, rollout, debt
        const amtNum = Number(estValue) || 0;
        reqTitle = reqTitle || `${app.name} — ${projectName.trim() || selectedCustomer?.name || "Hồ sơ mới"}`;
        formFields = [
          { label: "Khách hàng / Đối tác", value: selectedCustomer?.name || projectName.trim() || "Nội bộ THH" },
          { label: "Dự án / Phạm vi", value: projectName.trim() || app.name },
          { label: "Giá trị dự kiến", value: amtNum > 0 ? vnd(amtNum) : "Theo hồ sơ đính kèm" },
          { label: "Mốc hoàn thành", value: deadlineDate },
          { label: "Điều khoản / Hạng mục chính", value: keyTerms.trim() || note.trim() || "Theo mẫu chuẩn công ty" },
        ];
        if (amtNum > 0) extraFields = { amount_vnd: amtNum, customer_id: selectedCustomer?.id };
      }

      const linesText = formFields.map((f) => `• ${f.label}: ${f.value}`).join("\n");
      const fullText = `PHIẾU ${app.name.toUpperCase()}\n\n${linesText}` + (note.trim() ? `\n\nGhi chú thêm: ${note.trim()}` : "");

      const res = await api<{ deduplicated: boolean; request: RequestItem }>(`/apps/${app.app_key}/requests`, {
        method: "POST",
        json: {
          title: reqTitle.slice(0, 280),
          text: fullText,
          fields: {
            form_fields: formFields,
            app_label: app.name,
            ...extraFields,
          },
          idempotency_key: idem,
        },
      });
      setDoneReq({ req: res.request, code: res.request.request_code, status: res.request.status, dup: res.deduplicated });
      onCreated?.();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Không thể gửi yêu cầu");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={app.name}
        description={`${app.department} · ${app.review_rule}`}
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {doneReq ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <Check size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">
                  {doneReq.dup ? "Hồ sơ đã được ghi nhận trước đó (không tạo trùng)." : "Đã lập hồ sơ thành công!"} Mã: {doneReq.code}
                </p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Trạng thái: {doneReq.status === "pending_approval" ? "Đang chờ người có thẩm quyền phê duyệt" : "Đã lưu bản ghi"}.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {doneReq.quoteId ? (
                <a
                  href={`/api/v1/quotes/${doneReq.quoteId}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium text-brand hover:bg-brand-50"
                >
                  <FileDown size={14} /> Tải PDF báo giá
                </a>
              ) : doneReq.req?.id ? (
                <a
                  href={`/api/v1/requests/${doneReq.req.id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium text-brand hover:bg-brand-50"
                >
                  <FileDown size={14} /> Tải PDF phiếu
                </a>
              ) : null}
              <Link
                href={`/approvals?code=${encodeURIComponent(doneReq.code)}`}
                className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand/90"
              >
                Mở trên Phê duyệt →
              </Link>
              <Button variant="outline" onClick={onClose} className="ml-auto">Đóng</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="space-y-3.5 text-sm">
            {app.app_key === "debt" && (
              <div className="space-y-3">
                <div>
                  <Label>Chọn khách hàng cần đối chiếu công nợ</Label>
                  <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    {loadingCust && <option>Đang tải khách hàng...</option>}
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.customer_code})</option>)}
                  </Select>
                </div>
                {selectedCustomer && (
                  <div className="rounded-lg border border-line bg-slate-50 p-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">{selectedCustomer.name}</span>
                      <Badge tone={(selectedCustomer.debt_overdue_vnd ?? 0) > 0 ? "red" : "green"}>
                        {(selectedCustomer.debt_overdue_vnd ?? 0) > 0 ? "Có nợ quá hạn" : "Trong hạn"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded bg-white p-2 border border-line"><p className="text-ink-muted">Báo giá mở</p><p className="font-semibold">{vnd(selectedCustomer.active_quotes_vnd)}</p></div>
                      <div className="rounded bg-white p-2 border border-line"><p className="text-ink-muted">Tổng công nợ</p><p className="font-semibold">{selectedCustomer.debt_total_vnd !== null ? vnd(selectedCustomer.debt_total_vnd) : "Ẩn theo quyền"}</p></div>
                      <div className="rounded bg-white p-2 border border-line"><p className="text-ink-muted">Nợ quá hạn</p><p className="font-semibold text-red-700">{selectedCustomer.debt_overdue_vnd !== null ? vnd(selectedCustomer.debt_overdue_vnd) : "Ẩn theo quyền"}</p></div>
                    </div>
                    {selectedCustomer.misa_vouchers?.length > 0 && (
                      <div>
                        <p className="font-medium text-ink-muted mb-1">Chứng từ MISA gần nhất:</p>
                        {selectedCustomer.misa_vouchers.map((v) => (
                          <p key={v.code}>• {v.code} ({v.date}): <b>{vnd(v.amount)}</b> — {v.status}</p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <Link href="/customers" className="inline-flex h-9 items-center rounded-md border border-line px-3 text-xs font-medium hover:bg-slate-50">Mở Khách hàng 360°</Link>
                  <Link href={`/chat?agent=finance_misa&prompt=${encodeURIComponent(`Đối chiếu công nợ chi tiết cho ${selectedCustomer?.name ?? "khách hàng"}`)}`} className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-xs font-medium text-white">Hỏi Agent Kế toán →</Link>
                </div>
              </div>
            )}

            {app.app_key !== "debt" && (
              <>
                <div>
                  <Label htmlFor="app-title">Tiêu đề hồ sơ (tùy chọn, tự động điền nếu để trống)</Label>
                  <Input id="app-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Ví dụ: ${app.example_prompt || app.name}`} />
                </div>

                {(app.app_key === "quote" || ["business", "contract", "tender", "rollout"].includes(app.app_key)) && (
                  <div>
                    <Label>Khách hàng / Đối tác</Label>
                    <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                      {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.customer_code})</option>)}
                    </Select>
                  </div>
                )}

                {["quote", "purchase", "advance"].includes(app.app_key) && (
                  <div className="space-y-2 rounded-lg border border-line p-3 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        {app.app_key === "advance" ? "Chi tiết khoản tạm ứng" : "Bảng hạng mục chi tiết"}
                      </span>
                      <Button type="button" size="sm" variant="outline" onClick={addLine}><Plus size={12} /> Thêm dòng</Button>
                    </div>
                    <div className="space-y-2">
                      {lines.map((l, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                          <Input className="col-span-2 h-8 text-xs" placeholder="Mã" value={l.sku} onChange={(e) => updateLine(idx, { sku: e.target.value })} />
                          <Input className="col-span-4 h-8 text-xs" placeholder="Tên hạng mục" value={l.name} onChange={(e) => updateLine(idx, { name: e.target.value })} />
                          <Input className="col-span-2 h-8 text-xs text-right" type="number" min={1} value={l.qty} onChange={(e) => updateLine(idx, { qty: Number(e.target.value) })} />
                          <Input className="col-span-2 h-8 text-xs text-right" type="number" min={0} value={l.unit_price_vnd} onChange={(e) => updateLine(idx, { unit_price_vnd: Number(e.target.value) })} />
                          <Input className="col-span-1 h-8 text-xs text-right" type="number" min={0} max={20} value={l.vat_rate} onChange={(e) => updateLine(idx, { vat_rate: Number(e.target.value) })} />
                          <button type="button" onClick={() => removeLine(idx)} className="col-span-1 grid place-items-center text-slate-400 hover:text-red-600" aria-label="Xóa dòng"><Trash2 size={14} /></button>
                        </div>
                      ))}
                    </div>
                    {app.app_key === "quote" && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <Label>Chiết khấu (%)</Label>
                          <Input type="number" min={0} max={50} step="0.5" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} />
                        </div>
                        <div className="text-right text-xs self-end space-y-0.5">
                          <p className="text-ink-muted">Tạm tính: {vnd(totals.sub)} · VAT: {vnd(totals.vat)}</p>
                          <p className="font-semibold text-sm text-brand">Tổng cộng: {vnd(totals.grand)}</p>
                        </div>
                      </div>
                    )}
                    {app.app_key !== "quote" && (
                      <p className="text-right text-xs font-semibold text-brand">Tổng cộng dự kiến: {vnd(totals.grand)}</p>
                    )}
                    {((app.app_key === "quote" && (Number(discountPct) || 0) > 10) || totals.grand > 100_000_000) && (
                      <p className="flex items-center gap-1.5 rounded bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                        <AlertTriangle size={13} /> Vượt ngưỡng hạn mức thông thường — hệ thống sẽ tự gắn cờ ngoại lệ trình Ban Giám đốc.
                      </p>
                    )}
                  </div>
                )}

                {app.app_key === "quote" && (
                  <div className="space-y-2 rounded-lg border border-line p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Lịch giao hàng ({batches.length} đợt)</span>
                      <Button type="button" size="sm" variant="outline" onClick={() => setBatches((p) => [...p, { batch: `Đợt ${p.length + 1}`, date: todayStr, location: "", note: "" }])}><Plus size={12} /> Thêm đợt</Button>
                    </div>
                    {batches.map((b, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 text-xs">
                        <Input className="col-span-2 h-8 text-xs" value={b.batch} onChange={(e) => setBatches((p) => p.map((x, i) => (i === idx ? { ...x, batch: e.target.value } : x)))} />
                        <Input className="col-span-3 h-8 text-xs" type="date" value={b.date} onChange={(e) => setBatches((p) => p.map((x, i) => (i === idx ? { ...x, date: e.target.value } : x)))} />
                        <Input className="col-span-4 h-8 text-xs" placeholder="Địa điểm giao" value={b.location} onChange={(e) => setBatches((p) => p.map((x, i) => (i === idx ? { ...x, location: e.target.value } : x)))} />
                        <Input className="col-span-3 h-8 text-xs" placeholder="Ghi chú" value={b.note} onChange={(e) => setBatches((p) => p.map((x, i) => (i === idx ? { ...x, note: e.target.value } : x)))} />
                      </div>
                    ))}
                  </div>
                )}

                {app.app_key === "purchase" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Nhà cung cấp dự kiến</Label><Input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Tên NCC (nếu có)" /></div>
                    <div><Label>Ngày cần hàng</Label><Input type="date" value={needDate} onChange={(e) => setNeedDate(e.target.value)} /></div>
                  </div>
                )}

                {app.app_key === "vehicle" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Ngày đi</Label><Input type="date" value={vehDate} onChange={(e) => setVehDate(e.target.value)} /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><Label>Giờ đón</Label><Input value={vehStart} onChange={(e) => setVehStart(e.target.value)} /></div>
                      <div><Label>Giờ về</Label><Input value={vehEnd} onChange={(e) => setVehEnd(e.target.value)} /></div>
                    </div>
                    <div><Label>Điểm đón</Label><Input value={vehPickup} onChange={(e) => setVehPickup(e.target.value)} /></div>
                    <div><Label>Điểm đến *</Label><Input value={vehDest} onChange={(e) => setVehDest(e.target.value)} placeholder="Ví dụ: Trường An Linh, Hà Đông" required /></div>
                    <div><Label>Số người</Label><Input type="number" min={1} value={vehPeople} onChange={(e) => setVehPeople(e.target.value)} /></div>
                    <div><Label>Loại xe</Label><Select value={vehType} onChange={(e) => setVehType(e.target.value)}><option>Xe 4 chỗ</option><option>Xe 7 chỗ</option><option>Xe 16 chỗ</option><option>Xe tải nhẹ</option></Select></div>
                  </div>
                )}

                {app.app_key === "advance" && (
                  <div className="grid grid-cols-3 gap-2">
                    <div><Label>Chuyến công tác / Dự án</Label><Input value={advTrip} onChange={(e) => setAdvTrip(e.target.value)} placeholder="VD: Khảo sát Kiosk Bạch Mai" /></div>
                    <div><Label>Hạn hoàn ứng</Label><Input type="date" value={advDeadline} onChange={(e) => setAdvDeadline(e.target.value)} /></div>
                    <div><Label>Hình thức nhận</Label><Select value={advMethod} onChange={(e) => setAdvMethod(e.target.value)}><option>Chuyển khoản cá nhân</option><option>Tiền mặt tại quỹ</option></Select></div>
                  </div>
                )}

                {app.app_key === "leave" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Loại nghỉ</Label><Select value={leaveType} onChange={(e) => setLeaveType(e.target.value)}><option>Nghỉ phép năm</option><option>Nghỉ việc riêng có lương</option><option>Nghỉ không lương</option><option>Nghỉ ốm</option></Select></div>
                    <div><Label>Số ngày dự kiến</Label><Input readOnly value={`${leaveDays} ngày`} className="bg-slate-50" /></div>
                    <div><Label>Từ ngày</Label><Input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} /></div>
                    <div><Label>Đến ngày</Label><Input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} /></div>
                    <div><Label>Người nhận bàn giao</Label><Input value={leaveHandover} onChange={(e) => setLeaveHandover(e.target.value)} placeholder="Họ tên đồng nghiệp" /></div>
                    <div><Label>SĐT liên hệ khi cần</Label><Input value={leavePhone} onChange={(e) => setLeavePhone(e.target.value)} placeholder="09xx xxx xxx" /></div>
                  </div>
                )}

                {app.app_key === "time" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Ngày chấm công</Label><Input type="date" value={timeDate} onChange={(e) => setTimeDate(e.target.value)} /></div>
                    <div><Label>Loại bổ sung</Label><Select value={timeKind} onChange={(e) => setTimeKind(e.target.value)}><option>Quên chấm công giờ vào</option><option>Quên chấm công giờ ra</option><option>Công tác ngoài văn phòng</option></Select></div>
                    <div><Label>Giờ thực tế</Label><Input value={timeHour} onChange={(e) => setTimeHour(e.target.value)} /></div>
                    <div><Label>Người xác nhận</Label><Input value={timeVerifier} onChange={(e) => setTimeVerifier(e.target.value)} /></div>
                  </div>
                )}

                {app.app_key === "it" && (
                  <div className="grid grid-cols-3 gap-2">
                    <div><Label>Nhóm sự cố</Label><Select value={itGroup} onChange={(e) => setItGroup(e.target.value)}><option>Phần mềm / Tài khoản</option><option>Mạng / VPN</option><option>Thiết bị phần cứng</option><option>Phân quyền dữ liệu</option></Select></div>
                    <div><Label>Mức độ</Label><Select value={itPriority} onChange={(e) => setItPriority(e.target.value)}><option>Khẩn cấp</option><option>Cao</option><option>Bình thường</option></Select></div>
                    <div><Label>Thiết bị / Hệ thống</Label><Input value={itAsset} onChange={(e) => setItAsset(e.target.value)} placeholder="VD: Laptop, CRM..." /></div>
                  </div>
                )}

                {app.app_key === "inventory" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Mã SKU / Tên sản phẩm</Label><Input value={invSku} onChange={(e) => setInvSku(e.target.value)} /></div>
                    <div><Label>Kho kiểm tra</Label><Select value={invWarehouse} onChange={(e) => setInvWarehouse(e.target.value)}><option>Kho Hà Nội</option><option>Kho TP.HCM</option><option>Tất cả kho</option></Select></div>
                  </div>
                )}

                {["business", "contract", "tender", "rollout"].includes(app.app_key) && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Tên dự án / Hồ sơ</Label><Input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="VD: Gói thầu STEM Sao Khuê" /></div>
                    <div><Label>Giá trị dự kiến (VND)</Label><Input type="number" min={0} value={estValue} onChange={(e) => setEstValue(e.target.value)} /></div>
                    <div><Label>Mốc hoàn thành</Label><Input type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} /></div>
                    <div><Label>Điều khoản / Tiêu chí trọng tâm</Label><Input value={keyTerms} onChange={(e) => setKeyTerms(e.target.value)} placeholder="VD: Thanh toán 30/70, bảo hành 24 tháng" /></div>
                  </div>
                )}

                <div>
                  <Label htmlFor="app-note">Diễn giải / Ghi chú chi tiết</Label>
                  <Textarea id="app-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhập thông tin bổ sung, điều kiện đặc biệt hoặc lý do..." className="min-h-[72px]" />
                </div>

                {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
                  <Button type="submit" disabled={busy}>
                    {busy && <Loader2 size={14} className="animate-spin" />}
                    {app.app_key === "inventory" ? "Gửi yêu cầu kiểm kho" : "Lập phiếu & Trình duyệt"}
                  </Button>
                </div>
              </>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
