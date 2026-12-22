"use client";

import { Blocks } from "lucide-react";
import { api, type SkillItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function SkillsPage() {
  const { boot } = useSession();
  const { data, loading, reload } = useFetch<{ skills: SkillItem[] }>("/skills");
  const canManage = boot.role !== "staff";

  async function toggle(s: SkillItem) {
    await api(`/skills/${s.id}`, { method: "PATCH", json: { enabled: !s.enabled } });
    await reload();
  }

  return (
    <div className="page">
      <h1 className="page-title">Kỹ năng của Agent (Skills)</h1>
      <p className="page-sub">Các năng lực thao tác đã chuẩn hóa cho Agent sử dụng qua MCP Gateway và Kho tri thức.</p>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải kỹ năng…</p>}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(data?.skills ?? []).map((s) => (
          <Card key={s.id} className="p-4 space-y-2.5">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Blocks size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{s.name}</p>
                  <Badge tone="blue">{s.category}</Badge>
                </div>
                <p className="text-xs text-ink-muted">{s.tool_scope}</p>
              </div>
              <Badge tone={s.enabled ? "green" : "gray"}>{s.enabled ? "Đang bật" : "Đã tắt"}</Badge>
            </div>
            <p className="text-xs text-slate-600">{s.description}</p>
            <div className="flex items-center justify-between pt-1 text-2xs text-ink-muted">
              <span>{s.requires_approval ? "Bắt buộc con người duyệt đầu ra" : "Chạy trực tiếp trong quyền"}</span>
              {canManage && (
                <Button size="sm" variant="outline" onClick={() => void toggle(s)}>{s.enabled ? "Tắt kỹ năng" : "Bật kỹ năng"}</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
