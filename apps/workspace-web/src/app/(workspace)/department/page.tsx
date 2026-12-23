"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bot } from "lucide-react";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface DeptData {
  departments: string[];
  active_department: string;
  workload: { name: string; title: string; department: string; open_tasks: number; done_tasks: number }[];
  tasks: { id: number; title: string; assignee_name: string; priority: string; status: string; due_label: string }[];
  requests: { id: number; request_code: string; app_key: string; title: string; status: string; assigned_role: string }[];
  projects: { id: number; code: string; name: string; department: string; owner_name: string; status: string; progress_pct: number; deadline: string }[];
  decisions: { id: number; decision_code: string; title: string; owner_name: string; due_label: string; status: string }[];
  knowledge_docs: { id: number; title: string; department: string; version: string }[];
  agents: { agent_key: string; name: string; department: string; description: string }[];
}

const TABS = [
  { id: "overview", label: "Tổng quan phòng ban" },
  { id: "requests", label: "Yêu cầu đến" },
  { id: "workload", label: "Kế hoạch & tải việc" },
  { id: "kpi", label: "Mục tiêu & KPI" },
  { id: "collab", label: "Phối hợp liên phòng" },
  { id: "knowledge", label: "Tri thức & quy trình" },
  { id: "decisions", label: "Giao ban & quyết định" },
  { id: "budget", label: "Ngân sách & chi phí" },
  { id: "reports", label: "Báo cáo phòng ban" },
];

export default function DepartmentPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải dữ liệu Phòng ban…</div>}>
      <DepartmentInner />
    </Suspense>
  );
}

function DepartmentInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = TABS.some((t) => t.id === sp.get("tab")) ? (sp.get("tab") as string) : "overview";
  const [dept, setDept] = useState("");
  const { data, loading, error } = useFetch<DeptData>(`/governance/department-overview${dept ? `?dept=${encodeURIComponent(dept)}` : ""}`);

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Phòng ban · {data?.active_department || "Điều hành"}</h1>
          <p className="page-sub">Theo dõi yêu cầu đến, tải việc nhân sự, phối hợp liên phòng và quy trình chuẩn theo phòng ban.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data?.departments?.length ? (
            <select
              aria-label="Chọn phòng ban"
              value={data.active_department}
              onChange={(e) => setDept(e.target.value)}
              className="h-9 rounded-md border border-line bg-white px-3 text-xs font-medium"
            >
              {data.departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          ) : null}
          <Link href="/chat?agent=ops_sop" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            <Bot size={14} className="text-brand" /> Trợ lý phòng ban
          </Link>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => router.replace(`/department?tab=${v}`)}>
        <TabsList className="flex-wrap">
          {TABS.map((t) => <TabsTrigger key={t.id} value={t.id}>{t.label}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {loading && <p className="text-sm text-ink-muted">Đang tải dữ liệu phòng ban…</p>}
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      {data && (tab === "overview" || tab === "reports" || tab === "kpi") && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Yêu cầu / Phiếu nội bộ</p><p className="mt-1 text-xl font-bold">{data.requests.length}</p></Card>
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Công việc đang mở</p><p className="mt-1 text-xl font-bold text-brand">{data.tasks.filter((t) => t.status !== "done").length}</p></Card>
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Dự án đang chạy</p><p className="mt-1 text-xl font-bold">{data.projects.length}</p></Card>
            <Card className="p-3.5"><p className="text-xs text-ink-muted">Tài liệu SOP được cấp quyền</p><p className="mt-1 text-xl font-bold">{data.knowledge_docs.length}</p></Card>
          </div>
          <Card className="p-4 space-y-2">
            <h2 className="text-sm font-semibold">Tải công việc thành viên</h2>
            <div className="grid gap-2 md:grid-cols-2">
              {data.workload.map((w) => (
                <div key={w.name} className="flex items-center justify-between rounded-md border border-line p-2.5 text-xs">
                  <div><p className="font-semibold">{w.name}</p><p className="text-ink-muted">{w.title || w.department}</p></div>
                  <div className="flex gap-1.5"><Badge tone="amber">{w.open_tasks} đang mở</Badge><Badge tone="green">{w.done_tasks} xong</Badge></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {data && (tab === "requests" || tab === "budget") && (
        <Card className="divide-y divide-line">
          {data.requests.filter((r) => (tab === "budget" ? ["advance", "purchase", "quote"].includes(r.app_key) : true)).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
              <div><p className="font-semibold">{r.request_code} · {r.title}</p><p className="text-xs text-ink-muted">Phân hệ: {r.app_key} · Cấp xử lý: {r.assigned_role}</p></div>
              <Badge tone={r.status === "approved" ? "green" : "amber"}>{r.status}</Badge>
            </div>
          ))}
        </Card>
      )}

      {data && tab === "workload" && (
        <Card className="divide-y divide-line">
          {data.tasks.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
              <div><p className="font-medium">{t.title}</p><p className="text-xs text-ink-muted">{t.assignee_name || "Chưa gán"} · {t.due_label || "Linh hoạt"}</p></div>
              <Badge tone={t.status === "done" ? "green" : "blue"}>{t.status}</Badge>
            </div>
          ))}
        </Card>
      )}

      {data && tab === "collab" && (
        <div className="grid gap-3 md:grid-cols-2">
          {data.projects.map((p) => (
            <Card key={p.id} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between"><Badge tone="blue">{p.code}</Badge><Badge tone="amber">{p.progress_pct}%</Badge></div>
              <p className="text-sm font-semibold">{p.name}</p>
              <p className="text-xs text-ink-muted">Phòng chủ trì: {p.department} · Trưởng nhóm: {p.owner_name}</p>
            </Card>
          ))}
        </div>
      )}

      {data && tab === "knowledge" && (
        <Card className="divide-y divide-line">
          {data.knowledge_docs.map((d) => (
            <Link key={d.id} href={`/knowledge?doc=${d.id}`} className="flex items-center justify-between p-3.5 text-sm hover:bg-slate-50">
              <div><p className="font-medium">{d.title}</p><p className="text-xs text-ink-muted">{d.department}</p></div>
              <Badge tone="gray">{d.version}</Badge>
            </Link>
          ))}
        </Card>
      )}

      {data && tab === "decisions" && (
        <Card className="divide-y divide-line">
          {data.decisions.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 p-3.5 text-sm">
              <div><p className="font-semibold">{d.decision_code} · {d.title}</p><p className="text-xs text-ink-muted">{d.owner_name} · {d.due_label}</p></div>
              <Badge tone={d.status === "done" ? "green" : "amber"}>{d.status}</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
