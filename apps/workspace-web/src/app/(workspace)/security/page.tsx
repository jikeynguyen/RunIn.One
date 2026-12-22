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
      },
    });
    setMsg("Đã lưu chính sách bảo mật & AI cho tổ chức.");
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
        <Card className="mt-4 max-w-2xl p-5 space-y-4">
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

          {data?.can_edit && (
            <div className="flex justify-end pt-2">
              <Button onClick={() => void save()}>Lưu chính sách</Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
