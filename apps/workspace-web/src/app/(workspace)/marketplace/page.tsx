"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface Tpl { key: string; name: string; department: string; category: string; description: string; installed: boolean }

const TABS = [
  { id: "catalog", label: "Kho giải pháp", hint: "Các gói giải pháp đóng gói sẵn gồm Ứng dụng + Quy trình + Agent." },
  { id: "bundle", label: "Thành phần gói" },
  { id: "verify", label: "Kiểm định phát hành" },
  { id: "request", label: "Yêu cầu cấp gói" },
  { id: "install", label: "Cài đặt gói" },
  { id: "ops", label: "Vận hành bản cài" },
  { id: "publishers", label: "Nhà phát hành" },
  { id: "licenses", label: "Quyền sử dụng" },
  { id: "billing", label: "Đơn mua và đối soát" },
  { id: "support", label: "Hỗ trợ và thu hồi" },
];

export default function MarketplacePage() {
  const { data, loading } = useFetch<{ templates: Tpl[] }>("/library");

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">RunIn Marketplace</h1>
          <p className="page-sub">Kho giải pháp doanh nghiệp & hành chính công cài đặt 1 chạm vào không gian làm việc.</p>
        </div>
        <Link href="/library" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
          <Sparkles size={14} /> Mở Thư viện cài đặt
        </Link>
      </div>

      <SubNavBar tabs={TABS} defaultTab="catalog" />

      {loading && <p className="text-sm text-ink-muted">Đang tải kho giải pháp…</p>}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(data?.templates ?? []).map((t) => (
          <Card key={t.key} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t.name}</span>
              <Badge tone={t.installed ? "green" : "blue"}>{t.installed ? "Đã cài" : t.category}</Badge>
            </div>
            <p className="text-xs text-ink-muted">{t.department}</p>
            <p className="text-xs text-slate-600">{t.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
