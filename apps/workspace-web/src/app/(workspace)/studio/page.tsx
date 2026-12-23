"use client";

import Link from "next/link";
import { LayoutGrid, Workflow } from "lucide-react";
import { type AppItem } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const TABS = [
  { id: "create", label: "Tạo ứng dụng", hint: "Khởi tạo ứng dụng nội bộ từ mẫu hoặc mô tả nghiệp vụ." },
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

export default function StudioPage() {
  const { data, loading } = useFetch<{ apps: AppItem[] }>("/apps");

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">RunIn Studio</h1>
          <p className="page-sub">Quản lý 13 ứng dụng nghiệp vụ nội bộ, kết nối dữ liệu và quy trình phê duyệt.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/workflows" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            <Workflow size={14} /> RunIn Flow
          </Link>
          <Link href="/apps" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand-700">
            <LayoutGrid size={14} /> Mở 13 Ứng dụng
          </Link>
        </div>
      </div>

      <SubNavBar tabs={TABS} defaultTab="create" />

      {loading && <p className="text-sm text-ink-muted">Đang tải danh mục ứng dụng…</p>}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(data?.apps ?? []).map((a) => (
          <Card key={a.app_key} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{a.name}</span>
              <Badge tone={a.enabled ? "green" : "gray"}>{a.department}</Badge>
            </div>
            <p className="text-xs text-slate-600">{a.description}</p>
            <p className="text-[11px] text-ink-muted">Quy tắc: {a.review_rule || "Theo ma trận thẩm quyền"}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
