"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { api, type MonitoringSummary, type SyncNocoBaseResult } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NumberTicker } from "@/components/magic/number-ticker";
import { STATUS_LABEL } from "@/lib/utils";

function Table({ title, rows }: { title: string; rows: MonitoringSummary["by_department"] }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      {rows.length === 0 ? <p className="p-4 text-sm text-ink-muted">Chưa có lượt gọi AI nào.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-ink-muted"><tr><th className="px-4 py-2 font-medium">Tên</th><th className="px-4 py-2 text-right font-medium">Lượt</th><th className="px-4 py-2 text-right font-medium">Token</th><th className="px-4 py-2 text-right font-medium">Chi phí</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => <tr key={r.name}><td className="px-4 py-2">{r.name}</td><td className="px-4 py-2 text-right tabular-nums">{r.calls}</td><td className="px-4 py-2 text-right tabular-nums">{r.tokens}</td><td className="px-4 py-2 text-right tabular-nums">${r.cost_usd.toFixed(4)}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function MonitoringPage() {
  const { data, loading, reload } = useFetch<MonitoringSummary>("/monitoring/summary");
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  async function syncNow() {
    setSyncing(true);
    setSyncMsg("");
    try {
      const res = await api<SyncNocoBaseResult>("/admin/sync-nocobase", { method: "POST" });
      await reload();
      setSyncMsg(`Đã đồng bộ 2 chiều: nhận ${res.pulled_customers} KH, ${res.pulled_quotes} báo giá; đẩy ${res.pushed_customers} KH.`);
    } catch (e) {
      setSyncMsg(e instanceof Error ? e.message : "Không đồng bộ được");
    } finally {
      setSyncing(false);
    }
  }
  const total = Object.values(data?.requests_by_status ?? {}).reduce((a, b) => a + b, 0);
  const u = data?.usage;
  const kpis = [
    { label: "Tổng yêu cầu", value: total },
    { label: "Lượt gọi AI (Local + Gateway)", value: (u?.local_calls ?? 0) + (u?.cloud_calls ?? 0) },
    { label: "Tra cứu trực tiếp (0đ)", value: u?.direct_calls ?? 0 },
    { label: "Tổng token", value: (u?.prompt_tokens ?? 0) + (u?.completion_tokens ?? 0) },
  ];

  return (
    <div className="page">
      <h1 className="page-title">Giám sát</h1>
      <p className="page-sub">{data?.scope === "own" ? "Số liệu của riêng bạn." : "Số liệu toàn tổ chức."} Tách rõ tra cứu trực tiếp, AI nội bộ và AI Cloud để kiểm soát chi phí.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => <Card key={k.label}><CardBody><p className="text-title font-semibold"><NumberTicker value={k.value} /></p><p className="text-xs text-ink-muted">{k.label}</p></CardBody></Card>)}
        <Card><CardBody><p className="text-title font-semibold tabular-nums">${(u?.cost_usd ?? 0).toFixed(4)}</p><p className="text-xs text-ink-muted">Chi phí ước tính</p></CardBody></Card>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        {Object.entries(data?.requests_by_status ?? {}).map(([s, n]) => <Badge key={s} tone="blue">{STATUS_LABEL[s] ?? s}: {n}</Badge>)}
      </div>
      {loading && <p className="mt-4 text-sm text-ink-muted">Đang tải…</p>}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Table title="Theo phòng ban" rows={data?.by_department ?? []} />
        <Table title="Theo Agent" rows={data?.by_agent ?? []} />
      </div>
      {data?.cores && (
        <Card className="mt-4">
          <CardHeader><CardTitle>Trạng thái 3 lõi hệ thống</CardTitle><Badge tone={data.cores.nocobase.online && data.cores.agenticos.online && data.cores.litellm.online ? "green" : "amber"}>Kiến trúc 3 lõi</Badge></CardHeader>
          <div className="grid gap-3 p-4 md:grid-cols-3">
            <div className="rounded-md border border-line p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">NocoBase Core</span>
                <Badge tone={data.cores.nocobase.online ? "green" : "red"}>{data.cores.nocobase.online ? "Đang chạy" : "Mất kết nối"}</Badge>
              </div>
              <p className="text-xs text-ink-muted">Lưu trữ nghiệp vụ &amp; Database Explorer (tự host)</p>
              <p className="text-xs tabular-nums text-slate-600">
                KH: {data.cores.nocobase.counts.customers ?? 0} · Báo giá: {data.cores.nocobase.counts.quotes ?? 0} · Phiếu: {data.cores.nocobase.counts.requests ?? 0} · Duyệt: {data.cores.nocobase.counts.approvals ?? 0} · Listening: {data.cores.nocobase.counts.listening ?? 0}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {data.cores.nocobase.url ? <a href={data.cores.nocobase.url} target="_blank" rel="noreferrer" className="inline-block text-xs font-medium text-brand hover:underline">Mở NocoBase Core ↗</a> : <span />}
                <Button size="sm" variant="outline" disabled={syncing} onClick={() => void syncNow()}>
                  <RefreshCw size={12} className={syncing ? "animate-spin" : ""} /> Đồng bộ 2 chiều
                </Button>
              </div>
              {syncMsg && <p className="text-[11px] text-emerald-700">{syncMsg}</p>}
            </div>
            <div className="rounded-md border border-line p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">AgenticOS Runtime</span>
                <Badge tone={data.cores.agenticos.online ? "green" : "red"}>{data.cores.agenticos.online ? "Đang chạy" : "Mất kết nối"}</Badge>
              </div>
              <p className="text-xs text-ink-muted">Điều phối Agent &amp; Workflow tự host</p>
              <p className="text-xs tabular-nums text-slate-600">Đã đồng bộ {data.cores.agenticos.synced_agents} Agent sẵn sàng chạy</p>
              {data.cores.agenticos.url && <a href={data.cores.agenticos.url} target="_blank" rel="noreferrer" className="inline-block text-xs font-medium text-brand hover:underline">Mở AgenticOS Studio ↗</a>}
            </div>
            <div className="rounded-md border border-line p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">LiteLLM Security Gateway</span>
                <Badge tone={data.cores.litellm.online ? "green" : "red"}>{data.cores.litellm.online ? "Đang chạy" : "Mất kết nối"}</Badge>
              </div>
              <p className="text-xs text-ink-muted">Định tuyến AI, che PII &amp; kiểm soát ngân sách</p>
              <p className="text-xs text-slate-600">Model mặc định: {data.cores.litellm.model}</p>
            </div>
          </div>
        </Card>
      )}
      <Card className="mt-4">
        <CardHeader><CardTitle>Kết nối dữ liệu (MCP)</CardTitle><Badge tone={data?.mcp.online ? "green" : "red"}>{data?.mcp.online ? "Cổng MCP đang chạy" : "Cổng MCP không phản hồi"}</Badge></CardHeader>
        <ul className="divide-y divide-line">
          <li className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"><span>runin-mcp-gateway (Code Mode, chỉ đọc)</span><Badge tone="green">Hoạt động</Badge></li>
          {data?.mcp_adapters.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"><span>{a.name}</span><Badge tone="amber">Chờ cấp quyền API · đang dùng sổ nội bộ</Badge></li>
          ))}
        </ul>
        <p className="px-4 pb-3 text-xs text-ink-muted">Khi khách cấp khóa API, bật kết nối tại đây và các Agent dùng ngay, không cần sửa mã. <Link href="/agents" className="text-brand">Xem Agent</Link></p>
      </Card>
    </div>
  );
}
