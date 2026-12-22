"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { api, type SecurityPolicy } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";

export default function SecurityPage() {
  const { data, loading, reload } = useFetch<{ policy: SecurityPolicy; can_edit: boolean }>("/security/policy");
  const [form, setForm] = useState<SecurityPolicy | null>(null);
  const [kwText, setKwText] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (data?.policy) {
      setForm(data.policy);
      setKwText(data.policy.blocked_keywords.join(", "));
    }
  }, [data]);

  async function save() {
    if (!form) return;
    setMsg("");
    await api("/security/policy", {
      method: "PATCH",
      json: {
        pii_masking: form.pii_masking,
        autonomy_ceiling: form.autonomy_ceiling,
        require_approval_external_send: form.require_approval_external_send,
        blocked_keywords: kwText.split(",").map((s) => s.trim()).filter(Boolean),
        authority_matrix: form.authority_matrix,
      },
    });
    setMsg("Đã lưu chính sách bảo mật & Ma trận thẩm quyền BGĐ cho tổ chức.");
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Bảo mật &amp; Chính sách AI</h1>
          <p className="page-sub">Kiểm soát che dữ liệu nhạy cảm (PII), trần mức chủ động Agent và từ khóa bị chặn ở phía máy chủ.</p>
        </div>
        <Link href="/audit" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Xem Nhật ký kiểm toán →</Link>
      </div>

      {msg && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{msg}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải chính sách…</p>}

      {form && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <ShieldAlert size={18} className="text-brand" />
              <span className="text-sm font-semibold">Quy tắc bảo vệ dữ liệu doanh nghiệp</span>
              <Badge tone="green">Hiệu lực ngay trên BFF</Badge>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
              <div>
                <p className="font-medium">Che PII trước khi gọi AI Cloud</p>
                <p className="text-xs text-ink-muted">Tự động ẩn SĐT, email, CCCD trước khi đi qua LiteLLM Gateway.</p>
              </div>
              <input type="checkbox" disabled={!data?.can_edit} checked={form.pii_masking} onChange={(e) => setForm({ ...form, pii_masking: e.target.checked })} />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
              <div>
                <p className="font-medium">Bắt buộc duyệt trước khi gửi ra ngoài (ZAL-09)</p>
                <p className="text-xs text-ink-muted">Không cho phép AI tự gửi tin nhắn Zalo OA/Email nếu chưa có người xác nhận.</p>
              </div>
              <input type="checkbox" disabled={!data?.can_edit} checked={form.require_approval_external_send} onChange={(e) => setForm({ ...form, require_approval_external_send: e.target.checked })} />
            </label>

            <div>
              <Label htmlFor="sec-ceil">Trần mức chủ động tối đa của Agent</Label>
              <Select id="sec-ceil" disabled={!data?.can_edit} value={form.autonomy_ceiling} onChange={(e) => setForm({ ...form, autonomy_ceiling: e.target.value })}>
                <option value="A">A · Chỉ phát hiện &amp; tóm tắt</option>
                <option value="B">B · Chuẩn bị bản nháp chờ duyệt</option>
                <option value="C">C · Phối hợp &amp; thực hiện theo quy tắc</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="sec-kw">Từ khóa chặn truy vấn (cách nhau dấu phẩy)</Label>
              <Input id="sec-kw" disabled={!data?.can_edit} value={kwText} onChange={(e) => setKwText(e.target.value)} />
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <span className="text-sm font-semibold">Ma trận Thẩm quyền &amp; Ngưỡng Ngoại lệ BGĐ (COS-BOD-03)</span>
              <Badge tone="blue">BOD-PROC-05</Badge>
            </div>
            <p className="text-xs text-ink-muted">Đề nghị vượt bất kỳ ngưỡng nào dưới đây sẽ tự động gắn mã <code>EXC</code> và chuyển Ban Giám đốc phê duyệt.</p>
            {form.authority_matrix && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="am-disc">Trần chiết khấu TP KD (%)</Label>
                  <Input id="am-disc" type="number" step="0.5" disabled={!data?.can_edit} value={form.authority_matrix.max_discount_pct}
                    onChange={(e) => setForm({ ...form, authority_matrix: { ...form.authority_matrix!, max_discount_pct: Number(e.target.value) } })} />
                </div>
                <div>
                  <Label htmlFor="am-margin">Biên lợi nhuận tối thiểu (%)</Label>
                  <Input id="am-margin" type="number" step="0.5" disabled={!data?.can_edit} value={form.authority_matrix.min_margin_pct}
                    onChange={(e) => setForm({ ...form, authority_matrix: { ...form.authority_matrix!, min_margin_pct: Number(e.target.value) } })} />
                </div>
                <div>
                  <Label htmlFor="am-exp">Hạn mức chi trình BGĐ (triệu đ)</Label>
                  <Input id="am-exp" type="number" disabled={!data?.can_edit} value={Math.round(form.authority_matrix.bod_expense_vnd / 1_000_000)}
                    onChange={(e) => setForm({ ...form, authority_matrix: { ...form.authority_matrix!, bod_expense_vnd: Number(e.target.value) * 1_000_000 } })} />
                </div>
                <div>
                  <Label htmlFor="am-bid">Ngưỡng gói thầu trình BGĐ (tỷ đ)</Label>
                  <Input id="am-bid" type="number" step="0.5" disabled={!data?.can_edit} value={Number((form.authority_matrix.bod_bid_vnd / 1_000_000_000).toFixed(2))}
                    onChange={(e) => setForm({ ...form, authority_matrix: { ...form.authority_matrix!, bod_bid_vnd: Number(e.target.value) * 1_000_000_000 } })} />
                </div>
                <div>
                  <Label htmlFor="am-sla">SLA duyệt thường (giờ)</Label>
                  <Input id="am-sla" type="number" disabled={!data?.can_edit} value={form.authority_matrix.sla_hours}
                    onChange={(e) => setForm({ ...form, authority_matrix: { ...form.authority_matrix!, sla_hours: Number(e.target.value) } })} />
                </div>
                <div>
                  <Label htmlFor="am-usla">SLA duyệt khẩn (giờ)</Label>
                  <Input id="am-usla" type="number" disabled={!data?.can_edit} value={form.authority_matrix.urgent_sla_hours}
                    onChange={(e) => setForm({ ...form, authority_matrix: { ...form.authority_matrix!, urgent_sla_hours: Number(e.target.value) } })} />
                </div>
              </div>
            )}
            {data?.can_edit && (
              <div className="flex justify-end pt-2">
                <Button onClick={() => void save()}>Lưu chính sách &amp; Ma trận thẩm quyền</Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
