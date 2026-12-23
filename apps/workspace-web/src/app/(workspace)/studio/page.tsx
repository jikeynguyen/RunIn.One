"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, Plus, Sparkles, Workflow } from "lucide-react";
import { api, type AppItem, type Role, type WorkflowItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/tabs";
import { ROLE_LABEL } from "@/lib/utils";

const TABS = [
  { id: "create", label: "Tạo ứng dụng" },
  { id: "projects", label: "Dự án ứng dụng" },
  { id: "ai_ui", label: "Đề xuất giao diện AI" },
  { id: "models", label: "Mô hình dữ liệu" },
  { id: "screens", label: "Trình dựng màn hình" },
  { id: "nav", label: "Điều hướng" },
  { id: "flow", label: "Kết nối quy trình" },
  { id: "mobile", label: "Di động và ngoại tuyến" },
  { id: "acl", label: "Quyền ứng dụng" },
  { id: "test", label: "Kiểm thử ứng dụng" },
  { id: "release", label: "Quản lý phát hành" },
];

const ROLES: Role[] = ["staff", "lead", "ceo", "admin"];

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <StudioInner />
    </Suspense>
  );
}

function StudioInner() {
  const { boot } = useSession();
  const params = useSearchParams();
  const router = useRouter();
  const subTab = params.get("tab") || "create";

  const { data, loading, reload } = useFetch<{ apps: AppItem[] }>("/apps");
  const wfs = useFetch<{ workflows: WorkflowItem[] }>("/workflows");

  const [f, setF] = useState({ app_key: "", name: "", department: "Vận hành", category: "Phiếu nội bộ", description: "", review_rule: "Trình Trưởng phòng duyệt trước khi thực hiện." });
  const [aiDesc, setAiDesc] = useState("Ứng dụng đăng ký thiết bị văn phòng phẩm theo phòng ban, có duyệt cấp trưởng phòng.");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function createApp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      await api("/apps", { method: "POST", json: f });
      setMsg(`Đã tạo ứng dụng "${f.name}" — mở trang Ứng dụng để dùng ngay!`);
      setF({ app_key: "", name: "", department: "Vận hành", category: "Phiếu nội bộ", description: "", review_rule: "Trình Trưởng phòng duyệt trước khi thực hiện." });
      await reload();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Không tạo được ứng dụng");
    } finally {
      setBusy(false);
    }
  }

  async function toggleApp(a: AppItem, enabled: boolean) {
    await api(`/apps/${a.app_key}`, { method: "PATCH", json: { enabled } });
    await reload();
  }

  async function toggleRole(a: AppItem, role: Role) {
    const next = a.allowed_roles.includes(role)
      ? a.allowed_roles.filter((r) => r !== role)
      : [...a.allowed_roles, role];
    await api(`/apps/${a.app_key}`, { method: "PATCH", json: { allowed_roles: next } });
    await reload();
  }

  function suggestFromAi() {
    const slug = "app_" + Date.now().toString().slice(-4);
    setF({
      app_key: slug,
      name: aiDesc.slice(0, 48),
      department: "Hành chính",
      category: "Phiếu nội bộ",
      description: aiDesc.slice(0, 130),
      review_rule: "Trình Trưởng phòng duyệt trước khi thực hiện.",
    });
    router.replace("/studio?tab=create");
  }

  const apps = data?.apps ?? [];

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">RunIn Studio</h1>
          <p className="page-sub">Khởi tạo ứng dụng nghiệp vụ mới, phân quyền vai trò và gắn kết quy trình phê duyệt.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/workflows" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            <Workflow size={14} /> RunIn Flow
          </Link>
          <Link href="/apps" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand-700">
            <LayoutGrid size={14} /> Mở {apps.length} Ứng dụng
          </Link>
        </div>
      </div>

      <SubNavBar tabs={TABS} defaultTab="create" />

      {msg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}
      {err && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}

      {subTab === "create" && (
        <Card className="p-5 max-w-2xl space-y-3">
          <h2 className="text-sm font-semibold">Tạo ứng dụng nghiệp vụ mới</h2>
          <form onSubmit={(e) => void createApp(e)} className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã ứng dụng (tiếng Anh không dấu) *</Label><Input value={f.app_key} onChange={(e) => setF({ ...f, app_key: e.target.value })} placeholder="vd: stationery_req" required /></div>
              <div><Label>Tên ứng dụng *</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="VD: Đề nghị văn phòng phẩm" required /></div>
              <div><Label>Phòng ban</Label><Input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
              <div><Label>Nhóm</Label><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option>Phiếu nội bộ</option><option>Báo giá</option><option>Kế hoạch phối hợp</option><option>Tra cứu</option></Select></div>
            </div>
            <div><Label>Mô tả ngắn</Label><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
            <div><Label>Quy tắc kiểm tra / duyệt</Label><Input value={f.review_rule} onChange={(e) => setF({ ...f, review_rule: e.target.value })} /></div>
            <Button type="submit" disabled={busy || boot.role === "staff"}><Plus size={14} /> Tạo ứng dụng mới</Button>
          </form>
        </Card>
      )}

      {subTab === "ai_ui" && (
        <Card className="p-5 max-w-2xl space-y-3 text-sm">
          <h2 className="font-semibold">Đề xuất cấu trúc ứng dụng từ mô tả nghiệp vụ</h2>
          <Textarea value={aiDesc} onChange={(e) => setAiDesc(e.target.value)} />
          <Button onClick={suggestFromAi}><Sparkles size={14} /> Nạp đề xuất sang form Tạo ứng dụng →</Button>
        </Card>
      )}

      {(subTab === "projects" || subTab === "screens" || subTab === "nav" || subTab === "mobile" || subTab === "test" || subTab === "release") && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {loading && <p className="text-sm text-ink-muted">Đang tải…</p>}
          {apps.map((a) => (
            <Card key={a.app_key} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{a.name}</span>
                {boot.role === "admin" ? (
                  <Switch checked={a.enabled} onCheckedChange={(v) => void toggleApp(a, v)} aria-label={`Bật tắt ${a.name}`} />
                ) : (
                  <Badge tone={a.enabled ? "green" : "gray"}>{a.enabled ? "Đang bật" : "Đã tắt"}</Badge>
                )}
              </div>
              <p className="text-xs text-slate-600">{a.description}</p>
              <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1">
                <span>{a.department} · {a.category}</span>
                <Link href="/apps" className="text-brand font-medium hover:underline">Mở chạy thử →</Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {subTab === "models" && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Mô hình dữ liệu NocoBase Core</h2><Link href="/tables" className="text-xs font-medium text-brand underline">Mở Bảng dữ liệu →</Link></div>
          <div className="grid gap-2 md:grid-cols-3 text-xs">
            {["customers (Khách hàng 360°)", "quotes (Báo giá nhiều dòng)", "service_requests (13 biểu mẫu phiếu)", "approvals (Hồ sơ duyệt)", "work_tasks (Công việc)", "work_projects (Dự án)"].map((m) => (
              <div key={m} className="rounded border border-line bg-slate-50 p-3 font-medium">{m}</div>
            ))}
          </div>
        </Card>
      )}

      {subTab === "flow" && (
        <Card className="divide-y divide-line">
          <div className="flex items-center justify-between px-4 py-3"><span className="text-sm font-semibold">Quy trình đang liên kết với Ứng dụng</span><Link href="/workflows" className="text-xs text-brand underline">Mở RunIn Flow →</Link></div>
          {(wfs.data?.workflows ?? []).map((w) => (
            <div key={w.id} className="flex items-center justify-between px-4 py-3 text-xs">
              <span><b>{w.name}</b> · {w.steps.length} bước</span>
              <Badge tone={w.enabled ? "green" : "gray"}>{w.enabled ? "Hoạt động" : "Tắt"}</Badge>
            </div>
          ))}
        </Card>
      )}

      {subTab === "acl" && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 text-xs text-ink-muted border-b border-line">Phân quyền sử dụng từng ứng dụng theo vai trò (Quản trị viên bật/tắt trực tiếp):</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-ink-muted">
              <tr>
                <th className="px-4 py-2.5">Ứng dụng</th>
                {ROLES.map((r) => <th key={r} className="px-3 py-2.5 text-center">{ROLE_LABEL[r]}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {apps.map((a) => (
                <tr key={a.app_key}>
                  <td className="px-4 py-2.5 font-medium">{a.name}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        disabled={boot.role !== "admin"}
                        checked={a.allowed_roles.includes(r)}
                        onChange={() => void toggleRole(a, r)}
                        aria-label={`${a.name} - ${r}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
