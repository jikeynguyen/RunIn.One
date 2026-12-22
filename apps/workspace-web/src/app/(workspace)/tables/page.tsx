"use client";

import { useState } from "react";
import { Database, ExternalLink } from "lucide-react";
import type { TableResult } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const RESOURCES = [
  { value: "customers", label: "Khách hàng 360°" },
  { value: "quotes", label: "Báo giá" },
  { value: "requests", label: "Phiếu yêu cầu" },
  { value: "approvals", label: "Hồ sơ duyệt" },
  { value: "listening", label: "Listening" },
];

export default function TablesPage() {
  const [res, setRes] = useState("customers");
  const { data, loading } = useFetch<TableResult>(`/tables/${res}`);
  const rows = data?.rows ?? [];
  const cols = rows.length > 0 ? Object.keys(rows[0]).filter((k) => !k.endsWith("Json") && k !== "organizationId" && k !== "id").slice(0, 7) : [];

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Bảng dữ liệu (NocoBase Core)</h1>
          <p className="page-sub">Xem trực tiếp các Collection nghiệp vụ đã đồng bộ hai chiều với NocoBase Core theo quyền của bạn.</p>
        </div>
        <div className="flex items-center gap-2">
          {data && <Badge tone={data.source === "nocobase" ? "green" : "blue"}>{data.source === "nocobase" ? "Nguồn: NocoBase Core" : "Nguồn: PostgreSQL"}</Badge>}
          {data?.nocobase_url && (
            <a href={data.nocobase_url} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
              Mở NocoBase Core <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Tabs value={res} onValueChange={setRes}>
          <TabsList>
            {RESOURCES.map((r) => <TabsTrigger key={r.value} value={r.value}>{r.label}</TabsTrigger>)}
          </TabsList>
        </Tabs>
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải bảng dữ liệu…</p>}

      <Card className="mt-4 overflow-hidden">
        {rows.length === 0 && !loading ? (
          <div className="grid place-items-center py-12 text-sm text-ink-muted"><Database size={22} className="mb-2 text-slate-300" /> Chưa có bản ghi nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-line bg-slate-50 text-ink-muted">
                <tr>{cols.map((c) => <th key={c} className="px-3.5 py-2.5 font-medium">{c}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    {cols.map((c) => (
                      <td key={c} className="max-w-[240px] truncate px-3.5 py-2.5 tabular-nums text-slate-700">{String(r[c] ?? "—")}</td>
                    ))}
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
