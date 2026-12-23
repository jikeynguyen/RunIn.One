"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Loader2, Plus, Search, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";

interface Tpl { key: string; name: string; department: string; category: string; description: string; installed: boolean }

const TABS = [
  { id: "catalog", label: "Kho giải pháp" },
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
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <MarketplaceInner />
    </Suspense>
  );
}

function MarketplaceInner() {
  const params = useSearchParams();
  const subTab = params.get("tab") || "catalog";
  const { data, loading, reload } = useFetch<{ templates: Tpl[] }>("/library");

  const [q, setQ] = useState("");
  const [installing, setInstalling] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  // Request new package
  const [reqPkg, setReqPkg] = useState("");
  const [reqNote, setReqNote] = useState("");
  const [reqBusy, setReqBusy] = useState(false);

  async function install(key: string, name: string) {
    setInstalling(key);
    setMsg("");
    try {
      await api(`/library/${key}/install`, { method: "POST" });
      setMsg(`Đã cài đặt gói "${name}" vào không gian làm việc!`);
      await reload();
    } finally {
      setInstalling(null);
    }
  }

  async function submitPkgReq(e: React.FormEvent) {
    e.preventDefault();
    setReqBusy(true);
    setMsg("");
    try {
      const r = await api<{ request: { request_code: string } }>("/apps/it/requests", {
        method: "POST",
        json: {
          title: `Yêu cầu cấp gói giải pháp: ${reqPkg}`,
          text: `Đề nghị cấp gói giải pháp '${reqPkg}'.\nMục đích: ${reqNote}`,
          fields: { form_fields: [{ label: "Gói giải pháp", value: reqPkg }, { label: "Mục đích sử dụng", value: reqNote }] },
        },
      });
      setMsg(`Đã gửi yêu cầu cấp gói (${r.request.request_code}) tới Bộ phận CNTT & Phê duyệt!`);
      setReqPkg("");
      setReqNote("");
    } finally {
      setReqBusy(false);
    }
  }

  const templates = (data?.templates ?? []).filter((t) => !q.trim() || `${t.name} ${t.department} ${t.description}`.toLowerCase().includes(q.trim().toLowerCase()));
  const installedList = (data?.templates ?? []).filter((t) => t.installed);

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">RunIn Marketplace</h1>
          <p className="page-sub">Kho giải pháp doanh nghiệp cài đặt 1 chạm gồm Agent + Quy trình + Tri thức.</p>
        </div>
        <Link href="/library" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
          <Sparkles size={14} /> Mở Thư viện cài đặt
        </Link>
      </div>

      <SubNavBar tabs={TABS} defaultTab="catalog" />

      {msg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}

      {(subTab === "catalog" || subTab === "install" || subTab === "bundle" || subTab === "verify") && (
        <>
          <div className="relative max-w-sm">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm gói giải pháp, phòng ban..." className="h-8 pl-7 text-xs" />
          </div>
          {loading && <p className="text-sm text-ink-muted">Đang tải kho giải pháp…</p>}
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <Card key={t.key} className="p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{t.name}</span>
                    <Badge tone={t.installed ? "green" : "blue"}>{t.installed ? "Đã cài" : t.category}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">{t.department} · Kiểm định nội bộ THH</p>
                  <p className="text-xs text-slate-600">{t.description}</p>
                </div>
                <Button
                  size="sm"
                  variant={t.installed ? "outline" : "primary"}
                  disabled={t.installed || installing === t.key}
                  onClick={() => void install(t.key, t.name)}
                >
                  {installing === t.key ? <Loader2 size={12} className="animate-spin" /> : t.installed ? <Check size={12} /> : <Plus size={12} />}
                  {t.installed ? "Đã cài trong không gian" : "Cài đặt ngay"}
                </Button>
              </Card>
            ))}
          </div>
        </>
      )}

      {(subTab === "ops" || subTab === "licenses" || subTab === "publishers" || subTab === "billing") && (
        <Card className="divide-y divide-line">
          <div className="px-4 py-3 text-sm font-semibold">Các gói giải pháp đang vận hành ({installedList.length})</div>
          {installedList.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">Chưa có gói giải pháp nào được cài thêm.</p>
          ) : (
            installedList.map((t) => (
              <div key={t.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-ink-muted">Phòng ban: {t.department} · Nhà phát hành: RunIn Core THH · Chi phí bản quyền: 0đ (nội bộ)</p>
                </div>
                <Badge tone="green">Đang hoạt động</Badge>
              </div>
            ))
          )}
        </Card>
      )}

      {(subTab === "request" || subTab === "support") && (
        <Card className="p-5 max-w-xl space-y-3">
          <h2 className="text-sm font-semibold">{subTab === "request" ? "Yêu cầu cấp gói giải pháp mới" : "Gửi yêu cầu hỗ trợ / thu hồi gói"}</h2>
          <form onSubmit={(e) => void submitPkgReq(e)} className="space-y-3 text-sm">
            <div><Label>Tên gói / Nghiệp vụ cần bổ sung *</Label><Input value={reqPkg} onChange={(e) => setReqPkg(e.target.value)} placeholder="VD: Kết nối hóa đơn điện tử MISA" required /></div>
            <div><Label>Mô tả nhu cầu chi tiết *</Label><Textarea value={reqNote} onChange={(e) => setReqNote(e.target.value)} required /></div>
            <Button type="submit" disabled={reqBusy}>{reqBusy && <Loader2 size={14} className="animate-spin" />} Gửi yêu cầu tới CNTT</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
