"use client";

import Link from "next/link";
import { FileText, Files } from "lucide-react";
import { useFetch } from "@/lib/use-fetch";
import { LEVEL_LABEL } from "@/lib/api";
import { vnd } from "@/lib/utils";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

interface DocsHub {
  documents: { id: number; title: string; issuer: string; version: string; effective_date: string; security_level: string }[];
  records: { code: string; title: string; kind: string; status: string; version: number }[];
  quotes: { id: number; quote_code: string; title: string; grand_total_vnd: number; status: string }[];
}

export default function DocsPage() {
  const { data, loading } = useFetch<DocsHub>("/docs");

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Tài liệu &amp; Hồ sơ đã lưu</h1>
          <p className="page-sub">Tổng hợp văn bản trong Kho tri thức, phiếu nghiệp vụ và báo giá đã xuất của đơn vị.</p>
        </div>
        <Link href="/knowledge" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Mở Kho tri thức →</Link>
      </div>
      <div className="mt-3">
        <SubNavBar
          defaultTab="create"
          tabs={[
            { id: "create", label: "Soạn thảo" },
            { id: "studio", label: "Xử lý tài liệu" },
            { id: "personal", label: "Sổ tay cá nhân" },
          ]}
        />
      </div>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải tài liệu…</p>}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Tài liệu quy chế &amp; dự án</CardTitle><Badge tone="blue">{data?.documents.length ?? 0}</Badge></CardHeader>
          <ul className="divide-y divide-line">
            {(data?.documents ?? []).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <Link href={`/knowledge?doc=${d.id}`} className="block truncate font-medium text-ink hover:text-brand">{d.title}</Link>
                  <p className="text-xs text-ink-muted">{d.issuer} · hiệu lực {d.effective_date} · {d.version}</p>
                </div>
                <Badge tone="gray">{LEVEL_LABEL[d.security_level] ?? d.security_level}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader><CardTitle>Báo giá &amp; Phiếu nghiệp vụ gần đây</CardTitle><Files size={15} className="text-slate-400" /></CardHeader>
          <ul className="divide-y divide-line">
            {(data?.quotes ?? []).map((q) => (
              <li key={`q-${q.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{q.title}</p>
                  <p className="text-xs text-ink-muted">{q.quote_code} · {vnd(q.grand_total_vnd)}</p>
                </div>
                <a href={`/api/v1/quotes/${q.id}/pdf`} className="shrink-0 text-xs font-medium text-brand hover:underline">Tải PDF</a>
              </li>
            ))}
            {(data?.records ?? []).map((r) => (
              <li key={r.code} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="flex min-w-0 items-center gap-2"><FileText size={14} className="shrink-0 text-slate-400" /><span className="truncate">{r.title}</span></div>
                <Badge tone="gray">{r.code}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
