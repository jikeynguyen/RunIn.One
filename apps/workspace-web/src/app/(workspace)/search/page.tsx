"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { AppItem, Customer } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();

export default function SearchPage() {
  const apps = useFetch<{ apps: AppItem[] }>("/apps");
  const customers = useFetch<{ customers: Customer[] }>("/customers");
  const [q, setQ] = useState("");
  const n = norm(q);

  const hits = useMemo(() => {
    if (!n) return { apps: [] as AppItem[], customers: [] as Customer[] };
    return {
      apps: (apps.data?.apps ?? []).filter((a) => norm(a.name + " " + a.description).includes(n)),
      customers: (customers.data?.customers ?? []).filter((c) => norm(c.name + " " + c.customer_code).includes(n)),
    };
  }, [n, apps.data, customers.data]);

  return (
    <div className="page">
      <h1 className="page-title">Tìm kiếm</h1>
      <p className="page-sub">Tìm ứng dụng và khách hàng trong phạm vi quyền của bạn.</p>
      <div className="relative mt-4 max-w-xl">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập tên ứng dụng hoặc khách hàng" className="pl-8" />
      </div>
      {n && hits.apps.length + hits.customers.length === 0 && <p className="mt-6 text-sm text-ink-muted">Không có kết quả cho “{q}”.</p>}
      {hits.apps.length > 0 && (
        <Card className="mt-4 max-w-xl overflow-hidden">
          <p className="border-b border-line bg-slate-50 px-4 py-2 text-xs font-medium text-ink-muted">Ứng dụng</p>
          <ul className="divide-y divide-line">{hits.apps.map((a) => <li key={a.app_key}><Link href="/apps" className="block px-4 py-2.5 text-sm hover:bg-slate-50">{a.name}<span className="ml-2 text-xs text-ink-muted">{a.department}</span></Link></li>)}</ul>
        </Card>
      )}
      {hits.customers.length > 0 && (
        <Card className="mt-4 max-w-xl overflow-hidden">
          <p className="border-b border-line bg-slate-50 px-4 py-2 text-xs font-medium text-ink-muted">Khách hàng</p>
          <ul className="divide-y divide-line">{hits.customers.map((c) => <li key={c.id}><Link href="/customers" className="block px-4 py-2.5 text-sm hover:bg-slate-50">{c.name}<span className="ml-2 text-xs text-ink-muted">{c.customer_code}</span></Link></li>)}</ul>
        </Card>
      )}
    </div>
  );
}
