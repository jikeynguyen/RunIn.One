"use client";

import { useState } from "react";
import { Download, Search, ShieldCheck } from "lucide-react";
import { type AuditLogItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { fmtDate } from "@/lib/utils";

const ROLE_LABEL: Record<string, string> = {
  staff: "Nhân viên",
  lead: "Trưởng phòng",
  ceo: "Giám đốc",
  admin: "Quản trị",
};

export default function AuditPage() {
  const [action, setAction] = useState("");
  const [q, setQ] = useState("");
  const qs = new URLSearchParams();
  if (action) qs.set("action", action);
  if (q.trim()) qs.set("q", q.trim());
  const { data, loading, error } = useFetch<{ logs: AuditLogItem[]; actions: Record<string, string> }>(
    `/audit-logs${qs.toString() ? "?" + qs.toString() : ""}`,
  );

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2"><ShieldCheck size={20} className="text-brand" /> Nhật ký kiểm toán</h1>
          <p className="page-sub">Lưu vết bất biến mọi thao tác duyệt phiếu, lập phiên bản mới, dừng AI (ZAL-10), thu hồi tài liệu và phân quyền.</p>
        </div>
        <a
          href="/api/v1/audit-logs/export.csv"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50"
        >
          <Download size={14} /> Xuất CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-ink-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã phiếu, mã tài nguyên…" className="pl-8" />
        </div>
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          aria-label="Lọc theo hành động"
          className="h-9 rounded-md border border-line bg-white px-2.5 text-xs"
        >
          <option value="">Tất cả hành động</option>
          {Object.entries(data?.actions ?? {}).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      <Card className="overflow-hidden">
        {loading ? <p className="p-6 text-sm text-ink-muted">Đang tải nhật ký…</p> : !data?.logs.length ? (
          <p className="p-8 text-center text-sm text-ink-muted">Chưa có bản ghi nào khớp bộ lọc.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="bg-slate-50 text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Thời gian</th>
                  <th className="px-4 py-2.5 font-medium">Người thực hiện</th>
                  <th className="px-4 py-2.5 font-medium">Hành động</th>
                  <th className="px-4 py-2.5 font-medium">Tài nguyên</th>
                  <th className="px-4 py-2.5 font-medium">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">{fmtDate(l.created_at)}</td>
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-ink">{l.actor_name}</span>
                      {l.actor_role && <span className="ml-1.5 text-ink-muted">({ROLE_LABEL[l.actor_role] ?? l.actor_role})</span>}
                    </td>
                    <td className="px-4 py-2.5"><Badge tone="blue">{l.action_label}</Badge></td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{l.resource_type}{l.resource_id ? ` · ${l.resource_id}` : ""}</td>
                    <td className="px-4 py-2.5 max-w-[260px] truncate text-ink-muted">{Object.keys(l.metadata).length ? JSON.stringify(l.metadata) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
