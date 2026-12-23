"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bot, Building2, ShieldAlert, Users } from "lucide-react";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_LABEL } from "@/lib/utils";

interface OrgData {
  organization: { id: number; name: string; org_type: string; domain: string };
  member_orgs: { id: number; name: string; org_type: string; domain: string }[];
  units: { department: string; headcount: number; agent_count: number; lead_name: string }[];
  directory: { id: number; full_name: string; email: string; title: string; department: string; role: "staff" | "lead" | "ceo" | "admin"; is_active: boolean }[];
  authority_matrix: { max_discount_pct: number; min_margin_pct: number; bod_expense_vnd: number; bod_bid_vnd: number; sla_hours: number };
  sop_docs_total: number;
  sop_docs: { id: number; title: string; department: string; version: string }[];
  agents: { agent_key: string; name: string; department: string; description: string; autonomy_current: string; enabled: boolean }[];
}

const TABS = [
  { id: "structure", label: "Cơ cấu tổ chức" },
  { id: "directory", label: "Danh bạ nhân sự" },
  { id: "roles", label: "Vị trí & vai trò" },
  { id: "permissions", label: "Quyền trong tổ chức" },
  { id: "authority", label: "Ma trận thẩm quyền" },
  { id: "lifecycle", label: "Vòng đời nhân sự" },
  { id: "policies", label: "Quy chế nội bộ" },
  { id: "resources", label: "Nguồn lực" },
  { id: "subsidiaries", label: "Công ty thành viên" },
  { id: "ai_team", label: "Đội ngũ AI" },
];

export default function OrganizationPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải thông tin tổ chức…</div>}>
      <OrganizationInner />
    </Suspense>
  );
}

function OrganizationInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = TABS.some((t) => t.id === sp.get("tab")) ? (sp.get("tab") as string) : "structure";
  const { data, loading, error } = useFetch<OrgData>("/governance/organization-overview");

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Quản trị tổ chức · {data?.organization.name || "Đơn vị"}</h1>
          <p className="page-sub">Cơ cấu đơn vị, danh bạ nhân sự, ma trận thẩm quyền và đội ngũ tác nhân AI vận hành cùng phòng ban.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/security" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            <ShieldAlert size={14} /> Ma trận thẩm quyền
          </Link>
          <Link href="/settings/users" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            <Users size={14} /> Quản lý vai trò
          </Link>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => router.replace(`/organization?tab=${v}`)}>
        <TabsList className="flex-wrap">
          {TABS.map((t) => <TabsTrigger key={t.id} value={t.id}>{t.label}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {loading && <p className="text-sm text-ink-muted">Đang tải dữ liệu tổ chức…</p>}
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      {data && (tab === "structure" || tab === "policies" || tab === "resources" || tab === "subsidiaries") && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.units.map((u) => (
              <Card key={u.department} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><Building2 size={15} className="text-brand" /> {u.department}</span>
                  <Badge tone="blue">{u.headcount} nhân sự · {u.agent_count} AI</Badge>
                </div>
                <p className="text-xs text-ink-muted">Phụ trách: {u.lead_name || "Ban Giám đốc"}</p>
              </Card>
            ))}
          </div>
          <Card className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Quy chế & SOP nội bộ đang hiệu lực ({data.sop_docs_total} tài liệu)</h2>
              <Link href="/knowledge" className="text-xs text-brand hover:underline">Mở Kho tri thức →</Link>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {data.sop_docs.slice(0, 8).map((d) => (
                <Link key={d.id} href={`/knowledge?doc=${d.id}`} className="flex items-center justify-between rounded-md border border-line p-2.5 text-xs hover:bg-slate-50">
                  <span className="truncate font-medium">{d.title}</span>
                  <Badge tone="gray">{d.version}</Badge>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}

      {data && (tab === "directory" || tab === "roles" || tab === "permissions" || tab === "authority" || tab === "lifecycle") && (
        <Card className="divide-y divide-line">
          {data.directory.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
              <div>
                <p className="font-semibold">{u.full_name}</p>
                <p className="text-xs text-ink-muted">{u.email} · {u.title || "Chưa cập nhật"} · {u.department || "Chung"}</p>
              </div>
              <Badge tone="blue">{ROLE_LABEL[u.role]}</Badge>
            </div>
          ))}
        </Card>
      )}

      {data && tab === "ai_team" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.agents.map((a) => (
            <Card key={a.agent_key} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><Bot size={15} className="text-brand" /> {a.name}</span>
                <Badge tone={a.enabled ? "green" : "gray"}>Mức {a.autonomy_current}</Badge>
              </div>
              <p className="text-xs text-ink-muted">{a.department}</p>
              <p className="text-xs text-slate-600">{a.description}</p>
              <Link href={`/chat?agent=${a.agent_key}`} className="inline-block text-xs font-medium text-brand hover:underline">Mở trò chuyện →</Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
