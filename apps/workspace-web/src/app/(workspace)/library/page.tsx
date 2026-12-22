"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Sparkles } from "lucide-react";
import { api, type LibraryTemplate } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function LibraryPage() {
  const { refresh } = useSession();
  const { data, loading, reload } = useFetch<{ templates: LibraryTemplate[] }>("/library");
  const [busyKey, setBusyKey] = useState("");
  const [msg, setMsg] = useState("");

  async function install(tpl: LibraryTemplate) {
    setBusyKey(tpl.key);
    setMsg("");
    try {
      const res = await api<{ name: string; already_installed: boolean }>(`/library/${tpl.key}/install`, { method: "POST" });
      setMsg(res.already_installed ? `${res.name} đã có sẵn trong đơn vị.` : `Đã cài đặt và đồng bộ "${res.name}" vào AgenticOS.`);
      await Promise.all([reload(), refresh()]);
    } finally {
      setBusyKey("");
    }
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Thư viện mẫu Agent (Marketplace)</h1>
          <p className="page-sub">Cài đặt nhanh các Agent chuyên môn đã chuẩn hóa quy tắc và đồng bộ trực tiếp sang AgenticOS Runtime.</p>
        </div>
        <Link href="/agents" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Xem Agent của đơn vị →</Link>
      </div>

      {msg && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{msg}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải thư viện…</p>}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(data?.templates ?? []).map((t) => (
          <Card key={t.key} className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Sparkles size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{t.name}</p>
                  <Badge tone="blue">{t.category}</Badge>
                </div>
                <p className="text-xs text-ink-muted">{t.department} · Mức chủ động mặc định: {t.autonomy}</p>
              </div>
              {t.installed && <Badge tone="green"><Check size={11} /> Đã cài</Badge>}
            </div>
            <p className="text-xs text-slate-600">{t.description}</p>
            <div className="flex justify-end">
              <Button size="sm" variant={t.installed ? "outline" : "primary"} disabled={t.installed || busyKey === t.key} onClick={() => void install(t)}>
                {busyKey === t.key && <Loader2 size={13} className="animate-spin" />}
                {t.installed ? "Đã cài đặt" : "Cài đặt Agent"}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
