"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, BookOpen, Calculator, CheckCircle2, FileDown, FileText,
  Loader2, Mail, ShieldAlert, ShieldCheck, Sparkles, UserCheck, X,
} from "lucide-react";
import { api, type ChatArtifact, type ChatDraft, type Customer } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { vnd } from "@/lib/utils";

export function WorkspaceCanvas({
  artifact,
  onClose,
  onSaved,
  onPrompt,
}: {
  artifact: ChatArtifact;
  onClose: () => void;
  onSaved: () => void;
  onPrompt: (prompt: string) => void;
}) {
  return (
    <div className="flex h-full flex-col bg-slate-50/70">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-white px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-brand-50 text-brand">
            {artifact.type === "quote_simulator" ? <Calculator size={15} /> : artifact.type === "debt_board" ? <AlertTriangle size={15} /> : artifact.type === "knowledge_brief" ? <BookOpen size={15} /> : <FileText size={15} />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">{artifact.title}</p>
            <p className="text-[10px] text-ink-muted">Live Workspace Canvas · Generative UI</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100" aria-label="Đóng Canvas">
          <X size={15} />
        </button>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
        {artifact.type === "quote_simulator" && (
          <QuoteSimulatorView artifact={artifact} onSaved={onSaved} />
        )}
        {artifact.type === "debt_board" && (
          <DebtBoardView customers={artifact.customers ?? []} onSaved={onSaved} />
        )}
        {artifact.type === "draft_document" && artifact.draft && (
          <DraftDocView draft={artifact.draft} onSaved={onSaved} />
        )}
        {artifact.type === "knowledge_brief" && (
          <KnowledgeBriefView artifact={artifact} onPrompt={onPrompt} />
        )}
      </div>
    </div>
  );
}

function QuoteSimulatorView({ artifact, onSaved }: { artifact: ChatArtifact; onSaved: () => void }) {
  const am = artifact.authority_matrix ?? {
    max_discount_pct: 3, min_margin_pct: 15, bod_expense_vnd: 20_000_000, bod_bid_vnd: 1_000_000_000, sla_hours: 4,
  };
  const [amountMillion, setAmountMillion] = useState(Math.round((artifact.amount_vnd ?? 680_000_000) / 1_000_000));
  const [discount, setDiscount] = useState(artifact.discount_pct ?? 0);
  const [margin, setMargin] = useState(artifact.margin_pct ?? 16);
  const [customerName, setCustomerName] = useState(artifact.customer_name ?? "Dự án mới");
  const [busy, setBusy] = useState(false);
  const [savedDraft, setSavedDraft] = useState<ChatDraft | null>(artifact.draft ?? null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setAmountMillion(Math.round((artifact.amount_vnd ?? 680_000_000) / 1_000_000));
    setDiscount(artifact.discount_pct ?? 0);
    setMargin(artifact.margin_pct ?? 16);
    setCustomerName(artifact.customer_name ?? "Dự án mới");
    setSavedDraft(artifact.draft ?? null);
    setMsg("");
  }, [artifact]);

  const grossVnd = Math.max(1, amountMillion) * 1_000_000;
  const discountVnd = Math.round((grossVnd * discount) / 100);
  const netVnd = grossVnd - discountVnd;
  const profitVnd = Math.round((netVnd * margin) / 100);

  const reasons: string[] = [];
  if (discount > am.max_discount_pct) {
    reasons.push(`Chiết khấu ${discount}% > trần ${am.max_discount_pct}% của TP Kinh doanh`);
  }
  if (margin < am.min_margin_pct) {
    reasons.push(`Biên lợi nhuận ${margin}% < tối thiểu ${am.min_margin_pct}%`);
  }
  if (grossVnd >= am.bod_bid_vnd) {
    reasons.push(`Giá trị gói ${(grossVnd / 1e9).toFixed(2)} tỷ >= ngưỡng ${(am.bod_bid_vnd / 1e9).toFixed(1)} tỷ cần BGĐ duyệt Go`);
  }
  const isOver = reasons.length > 0;

  async function saveRealRequest() {
    setBusy(true);
    setMsg("");
    const title = `Báo giá ${customerName} — ${amountMillion} triệu (CK ${discount}%, biên ${margin}%)`;
    const formFields = [
      { label: "Khách hàng / Dự án", value: customerName },
      { label: "Giá trị gốc", value: vnd(grossVnd) },
      { label: "Chiết khấu", value: `${discount}% (${vnd(discountVnd)})` },
      { label: "Giá trị sau CK", value: vnd(netVnd) },
      { label: "Biên lợi nhuận", value: `${margin}% (${vnd(profitVnd)})` },
      { label: "Thẩm quyền COS-BOD-03", value: isOver ? `Vượt ngưỡng · Trình BGĐ (SLA ${am.sla_hours}h)` : "Trong hạn mức · TP Kinh doanh duyệt" },
    ];
    const bodyText = formFields.map((f) => `• ${f.label}: ${f.value}`).join("\n");
    try {
      if (savedDraft?.request_id) {
        await api(`/requests/${savedDraft.request_id}`, {
          method: "PATCH",
          json: {
            title,
            text: bodyText,
            fields: {
              form_fields: formFields,
              amount_vnd: grossVnd,
              total_vnd: netVnd,
              discount_pct: discount,
              margin_pct: margin,
            },
          },
        });
        setSavedDraft({ ...savedDraft, title, form_fields: formFields });
        setMsg(`Đã cập nhật phiếu ${savedDraft.request_code} với thông số mới.`);
      } else {
        const res = await api<{ request: { id: number; request_code: string; title: string; status: string; payload?: { exception?: { code: string; reasons?: string[] } } } }>(
          "/apps/quote/requests",
          {
            method: "POST",
            json: {
              title,
              text: bodyText,
              idempotency_key: `canvas-${Date.now()}`,
              fields: {
                form_fields: formFields,
                amount_vnd: grossVnd,
                total_vnd: netVnd,
                discount_pct: discount,
                margin_pct: margin,
                ...(artifact.customer_id ? { customer_id: artifact.customer_id } : {}),
              },
            },
          },
        );
        const r = res.request;
        setSavedDraft({
          request_id: r.id,
          request_code: r.request_code,
          title: r.title,
          status: r.status,
          app_key: "quote",
          form_fields: formFields,
          exception: r.payload?.exception ?? null,
        });
        setMsg(`Đã tạo phiếu duyệt thật ${r.request_code} và đẩy vào hàng đợi Phê duyệt.`);
      }
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className={"rounded-lg border p-3 text-xs space-y-1.5 " + (isOver ? "border-red-200 bg-red-50 text-red-900" : "border-emerald-200 bg-emerald-50 text-emerald-900")}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            {isOver ? <ShieldAlert size={14} className="text-red-600" /> : <ShieldCheck size={14} className="text-emerald-600" />}
            {isOver ? "Cảnh báo Đỏ · Vượt ngưỡng COS-BOD-03" : "Đạt chuẩn Xanh · Trong thẩm quyền TP"}
          </span>
          <Badge tone={isOver ? "red" : "green"}>{isOver ? `Trình CEO · SLA ${am.sla_hours}h` : "TP duyệt ngay"}</Badge>
        </div>
        {isOver ? (
          <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
            {reasons.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        ) : (
          <p className="text-[11px]">Chiết khấu ≤ {am.max_discount_pct}% và biên lợi nhuận ≥ {am.min_margin_pct}%, đủ điều kiện phê duyệt cấp Trưởng phòng.</p>
        )}
      </div>

      <div className="rounded-lg border border-line bg-white p-3.5 space-y-3 text-xs">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-ink-muted">Khách hàng / Dự án</span>
            <Badge tone={artifact.customer_in_crm ? "green" : "amber"}>
              {artifact.customer_in_crm ? "Đã khớp CRM" : "Chưa có trong CRM"}
            </Badge>
          </div>
          <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="h-8 text-xs" />
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <span className="text-ink-muted">Giá trị gói (triệu VNĐ)</span>
            <b className="tabular-nums text-ink">{amountMillion.toLocaleString("vi-VN")} triệu</b>
          </div>
          <input type="range" min={10} max={2000} step={10} value={amountMillion} onChange={(e) => setAmountMillion(Number(e.target.value))} className="w-full accent-brand" />
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <span className="text-ink-muted">Chiết khấu (trần TP: {am.max_discount_pct}%)</span>
            <b className={"tabular-nums " + (discount > am.max_discount_pct ? "text-red-600" : "text-emerald-700")}>{discount}%</b>
          </div>
          <input type="range" min={0} max={25} step={0.5} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="w-full accent-brand" />
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <span className="text-ink-muted">Biên lợi nhuận (tối thiểu: {am.min_margin_pct}%)</span>
            <b className={"tabular-nums " + (margin < am.min_margin_pct ? "text-red-600" : "text-emerald-700")}>{margin}%</b>
          </div>
          <input type="range" min={5} max={40} step={0.5} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-brand" />
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-line pt-2.5">
          <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted block">Giá sau CK</span><b className="tabular-nums text-sm">{vnd(netVnd)}</b></div>
          <div className="rounded bg-slate-50 p-2"><span className="text-ink-muted block">Lợi nhuận gộp</span><b className="tabular-nums text-sm">{vnd(profitVnd)}</b></div>
        </div>

        <Button className="w-full" disabled={busy} onClick={() => void saveRealRequest()}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {savedDraft?.request_id ? `Cập nhật phiếu ${savedDraft.request_code}` : "Tạo phiếu duyệt thật từ mô phỏng"}
        </Button>

        {msg && <p className="rounded bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-800">{msg}</p>}

        {savedDraft?.request_id && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50/50 px-3 py-2">
            <span className="font-semibold text-emerald-900">{savedDraft.request_code}</span>
            <div className="flex items-center gap-2">
              <a href={`/api/v1/requests/${savedDraft.request_id}/pdf`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                <FileDown size={12} /> PDF
              </a>
              <Link href={`/approvals?code=${encodeURIComponent(savedDraft.request_code)}`} className="font-medium text-emerald-800 underline">
                Mở Phê duyệt →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DebtBoardView({ customers, onSaved }: { customers: Customer[]; onSaved: () => void }) {
  const [taskDone, setTaskDone] = useState<Record<number, boolean>>({});
  const [remindId, setRemindId] = useState<number | null>(null);
  const [remindBody, setRemindBody] = useState("");
  const [caseCodes, setCaseCodes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const sorted = [...customers].sort((a, b) => (b.debt_overdue_vnd ?? 0) - (a.debt_overdue_vnd ?? 0));
  const totalDebt = sorted.reduce((s, c) => s + (c.debt_total_vnd ?? 0), 0);
  const totalOverdue = sorted.reduce((s, c) => s + (c.debt_overdue_vnd ?? 0), 0);

  async function assignCollectionTask(c: Customer) {
    setBusyId(c.id);
    try {
      await api("/tasks", {
        method: "POST",
        json: {
          title: `Thu hồi công nợ quá hạn: ${c.name} (${vnd(c.debt_overdue_vnd)})`,
          detail: `Tổng nợ ${vnd(c.debt_total_vnd)} · Quá hạn ${vnd(c.debt_overdue_vnd)} · Liên hệ ${c.contact_name} (${c.contact_phone})`,
          assignee_name: "Trần Phương Lan",
          priority: (c.debt_overdue_vnd ?? 0) > 0 ? "high" : "medium",
          due_label: "Trong 48 giờ",
          is_goal: false,
        },
      });
      setTaskDone((p) => ({ ...p, [c.id]: true }));
      onSaved();
    } finally {
      setBusyId(null);
    }
  }

  function openReminder(c: Customer) {
    setRemindId(c.id);
    setRemindBody(
      `Kính gửi ${c.contact_name || c.name},\n\nTheo đối chiếu công nợ MISA tại THH Holdings, quý đơn vị hiện có khoản công nợ quá hạn ${vnd(c.debt_overdue_vnd)} (trên tổng dư nợ ${vnd(c.debt_total_vnd)}). Kính mong quý đơn vị sắp xếp thanh toán trong 48 giờ tới.\n\nTrân trọng.`,
    );
  }

  async function sendReminderCase(c: Customer) {
    setBusyId(c.id);
    try {
      const res = await api<{ auto_case?: { case_code: string } }>("/inbox", {
        method: "POST",
        json: {
          source: "internal",
          sender_name: "Trần Phương Lan",
          subject: `Nhắc thu hồi công nợ quá hạn — ${c.name}`,
          body: remindBody,
          linked_project: c.customer_code,
          auto_trigger: true,
        },
      });
      setRemindId(null);
      setCaseCodes((p) => ({ ...p, [c.id]: res.auto_case?.case_code ?? "OK" }));
      onSaved();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-line bg-white p-3">
          <span className="text-ink-muted block">Tổng công nợ phải thu</span>
          <b className="text-sm tabular-nums">{vnd(totalDebt)}</b>
        </div>
        <div className="rounded-lg border border-red-200 bg-red-50 p-3">
          <span className="text-red-700 block">Tổng nợ quá hạn (R02)</span>
          <b className="text-sm tabular-nums text-red-700">{vnd(totalOverdue)}</b>
        </div>
      </div>

      <div className="space-y-2">
        {sorted.map((c) => {
          const overdue = (c.debt_overdue_vnd ?? 0) > 0;
          return (
            <div key={c.id} className="rounded-lg border border-line bg-white p-3 text-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{c.name}</p>
                  <p className="text-ink-muted">{c.customer_code} · {c.contact_name}</p>
                </div>
                <Badge tone={overdue ? "red" : "green"}>{overdue ? `Quá hạn ${vnd(c.debt_overdue_vnd)}` : "Đúng hạn"}</Badge>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600">
                <span>Tổng nợ: <b className="tabular-nums">{vnd(c.debt_total_vnd)}</b></span>
                <span>Báo giá mở: <b className="tabular-nums">{vnd(c.active_quotes_vnd)}</b></span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {taskDone[c.id] ? (
                  <Link href="/tasks" className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800">
                    <CheckCircle2 size={12} /> Đã giao việc →
                  </Link>
                ) : (
                  <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" disabled={busyId === c.id} onClick={() => void assignCollectionTask(c)}>
                    <UserCheck size={12} /> Giao việc thu hồi
                  </Button>
                )}
                {caseCodes[c.id] ? (
                  <Link href="/today" className="inline-flex items-center gap-1 rounded bg-brand-50 px-2 py-1 text-[11px] font-medium text-brand">
                    <CheckCircle2 size={12} /> WorkCase {caseCodes[c.id]} →
                  </Link>
                ) : (
                  <Button size="sm" variant="soft" className="h-7 px-2 text-[11px]" onClick={() => openReminder(c)}>
                    <Mail size={12} /> Soạn nhắc nợ
                  </Button>
                )}
                <Link href="/customers" className="ml-auto inline-flex items-center text-[11px] font-medium text-brand hover:underline">
                  360° →
                </Link>
              </div>
              {remindId === c.id && (
                <div className="space-y-2 rounded border border-brand-200 bg-brand-50/40 p-2.5">
                  <Textarea value={remindBody} onChange={(e) => setRemindBody(e.target.value)} className="min-h-[84px] text-xs bg-white" />
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => setRemindId(null)}>Hủy</Button>
                    <Button size="sm" disabled={busyId === c.id} onClick={() => void sendReminderCase(c)}>Tạo WorkCase nhắc nợ</Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DraftDocView({ draft, onSaved }: { draft: ChatDraft; onSaved: () => void }) {
  const [title, setTitle] = useState(draft.title);
  const [fields, setFields] = useState(draft.form_fields ?? []);
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.request_id) return;
    setBusy(true);
    try {
      await api(`/requests/${draft.request_id}`, { method: "PATCH", json: { title, fields: { form_fields: fields } } });
      setSavedMsg("Đã lưu thay đổi vào hệ thống.");
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="rounded-lg border border-line bg-white p-3.5 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <Badge tone="green">{draft.request_code}</Badge>
        <div className="flex items-center gap-2">
          {draft.request_id && (
            <a href={`/api/v1/requests/${draft.request_id}/pdf`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
              <FileDown size={12} /> PDF
            </a>
          )}
          <Link href={`/approvals?code=${encodeURIComponent(draft.request_code)}`} className="font-medium text-emerald-800 underline">
            Mở Phê duyệt →
          </Link>
        </div>
      </div>
      <div>
        <span className="text-ink-muted">Tiêu đề phiếu</span>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-8 text-xs" required />
      </div>
      <div className="space-y-2">
        {fields.map((f, idx) => (
          <div key={idx}>
            <span className="text-ink-muted">{f.label}</span>
            <Input value={f.value} onChange={(e) => setFields((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))} className="mt-0.5 h-8 text-xs" />
          </div>
        ))}
      </div>
      {savedMsg && <p className="text-emerald-700">{savedMsg}</p>}
      <Button type="submit" size="sm" className="w-full" disabled={busy}>Lưu thay đổi phiếu</Button>
    </form>
  );
}

function KnowledgeBriefView({ artifact, onPrompt }: { artifact: ChatArtifact; onPrompt: (p: string) => void }) {
  return (
    <div className="space-y-3 text-xs">
      {artifact.citations && artifact.citations.length > 0 && (
        <div className="space-y-2">
          <p className="font-semibold text-ink">Căn cứ trích dẫn ({artifact.citations.length})</p>
          {artifact.citations.map((c) => (
            <div key={c.n} className="rounded-lg border border-line bg-white p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-brand">[{c.n}] {c.document_title}</span>
                <Link href={`/knowledge?doc=${c.document_id}`} className="shrink-0 text-[11px] underline">Mở tài liệu →</Link>
              </div>
              <p className="text-[11px] text-ink-muted">{c.section_title}</p>
              <p className="text-slate-700 leading-relaxed">{c.excerpt}</p>
            </div>
          ))}
        </div>
      )}
      {artifact.catalog && artifact.catalog.length > 0 && (
        <div className="space-y-1.5">
          <p className="font-semibold text-ink">Danh mục Kho tri thức ({artifact.catalog.length} tài liệu)</p>
          <div className="divide-y divide-line rounded-lg border border-line bg-white">
            {artifact.catalog.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="min-w-0">
                  <Link href={`/knowledge?doc=${d.id}`} className="block truncate font-medium text-ink hover:text-brand">{d.title}</Link>
                  <span className="text-[11px] text-ink-muted">{d.issuer} · {d.version}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onPrompt(`Tóm tắt các điểm chính trong tài liệu "${d.title}"`)}
                  className="shrink-0 rounded border border-line px-2 py-0.5 text-[11px] font-medium text-brand hover:bg-brand-50"
                >
                  Hỏi nhanh
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
