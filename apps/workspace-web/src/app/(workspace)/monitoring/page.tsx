"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { api, type AgentTraceItem, type EvalSummary, type MonitoringSummary, type SyncNocoBaseResult } from "@/lib/api";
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
  const { data: evalSum, reload: reloadEval } = useFetch<EvalSummary>("/monitoring/eval-summary");
  const { data: traceRes, reload: reloadTraces } = useFetch<{ traces: AgentTraceItem[] }>("/monitoring/traces?limit=15");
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
    { label: "Lượt AI Local (0đ)", value: u?.local_calls ?? 0 },
    { label: "Lượt AI Cloud", value: u?.cloud_calls ?? 0 },
    { label: "Tra cứu trực tiếp", value: u?.direct_calls ?? 0 },
    { label: "Tổng token", value: (u?.prompt_tokens ?? 0) + (u?.completion_tokens ?? 0) },
  ];
  const counts = data?.cores?.nocobase.org_counts ?? data?.cores?.nocobase.counts ?? {};
  const healthEntries = Object.entries(data?.services_health ?? {});
  const HEALTH_LABELS: Record<string, string> = {
    bff: "BFF Gateway", database: "PostgreSQL", redis: "Valkey / Redis",
    storage: "MinIO S3", mcp: "MCP Gateway", litellm: "LiteLLM",
    nocobase: "NocoBase", agenticos: "AgenticOS", ollama: "Ollama Local",
  };

  return (
    <div className="page">
      <h1 className="page-title">Giám sát</h1>
      <p className="page-sub">{data?.scope === "own" ? "Số liệu của riêng bạn." : "Số liệu toàn tổ chức."} Tách rõ tra cứu trực tiếp, AI nội bộ và AI Cloud để kiểm soát chi phí.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {kpis.map((k) => <Card key={k.label}><CardBody><p className="text-title font-semibold"><NumberTicker value={k.value} /></p><p className="text-xs text-ink-muted">{k.label}</p></CardBody></Card>)}
        <Card><CardBody><p className="text-title font-semibold tabular-nums">${(u?.cost_usd ?? 0).toFixed(4)}</p><p className="text-xs text-ink-muted">Chi phí ước tính</p></CardBody></Card>
      </div>
      {u && (
        <p className="mt-2 text-xs text-ink-muted">
          Tổng hợp lượt gọi AI: <b>{u.total_calls}</b> lượt ({u.local_calls} Local + {u.cloud_calls} Cloud + {u.direct_calls} Trực tiếp), khớp với bảng theo phòng ban và Agent bên dưới.
        </p>
      )}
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
                KH: {counts.customers ?? 0} · Báo giá: {counts.quotes ?? 0} · Phiếu: {counts.requests ?? 0} · Duyệt: {counts.approvals ?? 0} · Listening: {counts.listening ?? 0}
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
              <p className="text-xs tabular-nums text-slate-600">
                {data.cores.agenticos.total_agents ?? data.cores.agenticos.synced_agents} Agent tổ chức · {data.cores.agenticos.synced_agents} đã nối AgenticOS
              </p>
              {data.cores.agenticos.url && <a href={data.cores.agenticos.url} target="_blank" rel="noreferrer" className="inline-block text-xs font-medium text-brand hover:underline">Mở AgenticOS Studio ↗</a>}
            </div>
            <div className="rounded-md border border-line p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">LiteLLM Security Gateway</span>
                <Badge tone={data.cores.litellm.online ? "green" : "red"}>{data.cores.litellm.online ? "Đang chạy" : "Mất kết nối"}</Badge>
              </div>
              <p className="text-xs text-ink-muted">Định tuyến AI, che PII &amp; kiểm soát ngân sách</p>
              <p className="text-xs text-slate-600">Chế độ: {data.cores.litellm.model}</p>
            </div>
          </div>
          {healthEntries.length > 0 && (
            <div className="border-t border-line px-4 py-3">
              <p className="mb-2 text-xs font-semibold text-ink-muted">Kiểm tra sức khỏe 9 thành phần hạ tầng</p>
              <div className="flex flex-wrap gap-2">
                {healthEntries.map(([k, st]) => (
                  <Badge key={k} tone={st === "ok" ? "green" : "red"}>
                    {HEALTH_LABELS[k] ?? k}: {st === "ok" ? "OK" : "Lỗi"}
                  </Badge>
                ))}
              </div>
            </div>
          )}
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

      {evalSum && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Giám sát Chất lượng Agent &amp; Traces (Observability &amp; Eval)</CardTitle>
            <div className="flex items-center gap-2">
              <Badge tone={evalSum.embedder.neural_active ? "green" : "amber"}>
                {evalSum.embedder.neural_active ? `Neural RAG · ${evalSum.embedder.model.split("/").pop()} (${evalSum.embedder.dim}d)` : "RAG Hash Fallback"}
              </Badge>
              <Button size="sm" variant="outline" onClick={() => { void reloadEval(); void reloadTraces(); }}>
                <RefreshCw size={12} /> Làm mới
              </Button>
            </div>
          </CardHeader>
          <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
            <div className="rounded-md border border-line p-3">
              <p className="text-title font-semibold tabular-nums">{evalSum.avg_eval_score}/100</p>
              <p className="text-xs text-ink-muted">Điểm Eval TB ({evalSum.total_traces} traces)</p>
            </div>
            <div className="rounded-md border border-line p-3">
              <p className="text-title font-semibold tabular-nums">{(evalSum.avg_total_ms / 1000).toFixed(1)}s</p>
              <p className="text-xs text-ink-muted">Độ trễ TB (P50: {(evalSum.p50_total_ms / 1000).toFixed(1)}s · TTFT: {(evalSum.avg_ttft_ms / 1000).toFixed(1)}s)</p>
            </div>
            <div className="rounded-md border border-line p-3">
              <p className="text-title font-semibold tabular-nums">{evalSum.clean_pass_rate_pct}%</p>
              <p className="text-xs text-ink-muted">Tỷ lệ sạch ảo giác &amp; RBAC</p>
            </div>
            <div className="rounded-md border border-line p-3">
              <p className="text-title font-semibold tabular-nums">{evalSum.rag_hit_rate_pct}% / {evalSum.web_hit_rate_pct}%</p>
              <p className="text-xs text-ink-muted">Tỷ lệ gọi RAG / Internet · Chặn RBAC: {evalSum.rbac_blocks}</p>
            </div>
          </div>

          {traceRes && traceRes.traces.length > 0 && (
            <div className="overflow-x-auto border-t border-line">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-50 text-ink-muted">
                  <tr>
                    <th className="px-4 py-2 font-medium">Trace</th>
                    <th className="px-4 py-2 font-medium">Vai trò · Intent</th>
                    <th className="px-4 py-2 font-medium">Câu hỏi</th>
                    <th className="px-4 py-2 font-medium">Spans (ms)</th>
                    <th className="px-4 py-2 text-right font-medium">KB/Web</th>
                    <th className="px-4 py-2 text-right font-medium">Eval</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {traceRes.traces.map((tr) => (
                    <tr key={tr.id}>
                      <td className="px-4 py-2 font-mono text-[11px] text-slate-500">{tr.trace_id}</td>
                      <td className="px-4 py-2">
                        <Badge tone="blue">{tr.user_role}</Badge>{" "}
                        <span className="font-mono text-[11px] text-slate-700">{tr.intent}</span>
                      </td>
                      <td className="px-4 py-2 max-w-[260px] truncate" title={tr.prompt_preview}>{tr.prompt_preview}</td>
                      <td className="px-4 py-2 font-mono text-[11px] text-slate-600">
                        {tr.spans.total_ms ? `${(tr.spans.total_ms / 1000).toFixed(1)}s` : "-"}
                        {tr.spans.rag_ms ? ` · rag:${tr.spans.rag_ms}` : ""}
                        {tr.spans.web_ms ? ` · web:${tr.spans.web_ms}` : ""}
                        {tr.spans.llm_ttft_ms ? ` · ttft:${tr.spans.llm_ttft_ms}` : ""}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{tr.kb_count} / {tr.web_count}</td>
                      <td className="px-4 py-2 text-right">
                        <Badge tone={tr.eval_score >= 90 ? "green" : tr.eval_score >= 70 ? "amber" : "red"}>
                          {tr.eval_score}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
