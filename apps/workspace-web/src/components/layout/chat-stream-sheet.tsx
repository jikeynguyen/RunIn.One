"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as D from "@radix-ui/react-dialog";
import { Bot, MessageSquarePlus, Pin, PinOff, Search } from "lucide-react";
import { api, type AgentBrief, type ChatThread, type NavPreferences } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetContent } from "@/components/ui/dialog";

export function ChatStreamSheet({
  open,
  onOpenChange,
  agents,
  navPrefs,
  onSavePrefs,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  agents: AgentBrief[];
  navPrefs: NavPreferences;
  onSavePrefs: (next: NavPreferences) => Promise<void>;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [pinOnly, setPinOnly] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>([]);

  useEffect(() => {
    if (!open) return;
    api<{ threads: ChatThread[] }>("/chat/threads").then((r) => setThreads(r.threads)).catch(() => {});
  }, [open]);

  const pinnedSet = new Set(navPrefs.pinned_agents || []);
  const filteredAgents = agents.filter((a) => {
    if (pinOnly && !pinnedSet.has(a.agent_key)) return false;
    return !q.trim() || a.name.toLowerCase().includes(q.trim().toLowerCase());
  });

  async function togglePinAgent(agentKey: string) {
    const next = pinnedSet.has(agentKey)
      ? navPrefs.pinned_agents.filter((k) => k !== agentKey)
      : [...navPrefs.pinned_agents, agentKey];
    await onSavePrefs({ ...navPrefs, pinned_agents: next });
  }

  function go(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" title="Agent & Hội thoại" className="w-[330px] max-w-[92vw] bg-white p-0">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-sm font-semibold">Trò chuyện &amp; Agent</span>
            <div className="flex items-center gap-1">
              <Button
                variant={pinOnly ? "soft" : "ghost"}
                size="sm"
                onClick={() => setPinOnly((v) => !v)}
                aria-pressed={pinOnly}
                title="Chỉ hiện Agent đã ghim"
              >
                <Pin size={13} /> Đã ghim
              </Button>
              <Button size="sm" onClick={() => go("/chat")}>
                <MessageSquarePlus size={13} /> Mới
              </Button>
            </div>
          </div>

          <div className="border-b border-line p-3">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm Agent…" className="pl-8" />
            </div>
          </div>

          <div className="scroll-thin flex-1 space-y-4 overflow-y-auto p-3">
            <div>
              <p className="mb-1.5 px-1 text-2xs font-semibold uppercase tracking-wide text-slate-400">Trợ lý AI</p>
              <div className="space-y-1">
                {filteredAgents.map((a) => {
                  const pinned = pinnedSet.has(a.agent_key);
                  return (
                    <div key={a.agent_key} className="flex items-center gap-1.5 rounded-md px-2 py-1.5 hover:bg-slate-50">
                      <button
                        type="button"
                        onClick={() => go(`/chat?agent=${a.agent_key}`)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Bot size={14} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-ink">{a.name}</span>
                          <span className="block truncate text-2xs text-ink-muted">{a.department || "Chung"}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void togglePinAgent(a.agent_key)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-brand"
                        aria-label={pinned ? `Bỏ ghim ${a.name}` : `Ghim ${a.name}`}
                      >
                        {pinned ? <PinOff size={13} /> : <Pin size={13} />}
                      </button>
                    </div>
                  );
                })}
                {filteredAgents.length === 0 && <p className="px-2 py-3 text-xs text-ink-muted">Không có Agent phù hợp.</p>}
              </div>
            </div>

            <div>
              <p className="mb-1.5 px-1 text-2xs font-semibold uppercase tracking-wide text-slate-400">Hội thoại gần đây</p>
              <div className="space-y-1">
                {threads.slice(0, 8).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => go(`/chat?thread=${t.id}`)}
                    className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-slate-50"
                  >
                    <p className="truncate text-xs font-medium text-ink">{t.title}</p>
                    <p className="text-2xs text-ink-muted">{t.agent_key}</p>
                  </button>
                ))}
                {threads.length === 0 && <p className="px-2 py-2 text-xs text-ink-muted">Chưa có lịch sử hội thoại.</p>}
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </D.Root>
  );
}
