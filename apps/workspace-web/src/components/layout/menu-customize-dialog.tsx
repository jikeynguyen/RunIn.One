"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pin, PinOff, RotateCcw } from "lucide-react";
import type { AgentBrief, MenuItem, NavPreferences } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export function MenuCustomizeDialog({
  open,
  onOpenChange,
  allItems,
  agents,
  prefs,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  allItems: MenuItem[];
  agents: AgentBrief[];
  prefs: NavPreferences;
  onSave: (next: NavPreferences) => Promise<void>;
}) {
  const [draft, setDraft] = useState<NavPreferences>(prefs);
  const [busy, setBusy] = useState(false);

  const byKey = new Map(allItems.map((i) => [i.key, i]));

  function togglePin(key: string) {
    const has = draft.pins.includes(key);
    setDraft({ ...draft, pins: has ? draft.pins.filter((k) => k !== key) : [...draft.pins, key] });
  }

  function movePin(idx: number, dir: -1 | 1) {
    const next = [...draft.pins];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft({ ...draft, pins: next });
  }

  function toggleHide(key: string) {
    const has = draft.hidden.includes(key);
    setDraft({ ...draft, hidden: has ? draft.hidden.filter((k) => k !== key) : [...draft.hidden, key] });
  }

  function togglePinAgent(key: string) {
    const has = draft.pinned_agents.includes(key);
    setDraft({
      ...draft,
      pinned_agents: has ? draft.pinned_agents.filter((k) => k !== key) : [...draft.pinned_agents, key],
    });
  }

  async function save(val: NavPreferences) {
    setBusy(true);
    try {
      await onSave(val);
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Tùy chỉnh menu" description="Ghim mục hay dùng lên đầu thanh bên, sắp xếp thứ tự hoặc ẩn bớt mục ít dùng." className="max-w-xl">
        <div className="scroll-thin max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Đã ghim ({draft.pins.length})</p>
            <div className="space-y-1 rounded-md border border-line p-2">
              {draft.pins.length === 0 && <p className="py-2 text-center text-xs text-ink-muted">Chưa ghim mục nào. Chọn biểu tượng ghim bên dưới.</p>}
              {draft.pins.map((k, idx) => {
                const it = byKey.get(k);
                if (!it) return null;
                return (
                  <div key={k} className="flex items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-50">
                    <span className="flex-1 font-medium">{it.label}</span>
                    <button type="button" onClick={() => movePin(idx, -1)} disabled={idx === 0} className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30" aria-label={`Đưa ${it.label} lên`}><ArrowUp size={13} /></button>
                    <button type="button" onClick={() => movePin(idx, 1)} disabled={idx === draft.pins.length - 1} className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30" aria-label={`Đưa ${it.label} xuống`}><ArrowDown size={13} /></button>
                    <button type="button" onClick={() => togglePin(k)} className="rounded p-1 text-brand hover:bg-brand-50" aria-label={`Bỏ ghim ${it.label}`}><PinOff size={13} /></button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Tất cả chức năng</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {allItems.map((it) => {
                const pinned = draft.pins.includes(it.key);
                const hidden = draft.hidden.includes(it.key);
                return (
                  <div key={it.key} className="flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs">
                    <span className={hidden ? "flex-1 truncate text-ink-muted line-through" : "flex-1 truncate font-medium"}>{it.label}</span>
                    <button type="button" onClick={() => toggleHide(it.key)} className="rounded p-1 text-slate-500 hover:bg-slate-100" title={hidden ? "Hiện lại" : "Ẩn trên menu"}>
                      {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button type="button" onClick={() => togglePin(it.key)} className={"rounded p-1 " + (pinned ? "bg-brand-50 text-brand" : "text-slate-500 hover:bg-slate-100")} title={pinned ? "Bỏ ghim" : "Ghim lên trên"}>
                      {pinned ? <PinOff size={13} /> : <Pin size={13} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Agent đã ghim</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {agents.map((a) => {
                const pinned = draft.pinned_agents.includes(a.agent_key);
                return (
                  <div key={a.agent_key} className="flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs">
                    <span className="flex-1 truncate font-medium">{a.name}</span>
                    <button type="button" onClick={() => togglePinAgent(a.agent_key)} className={"rounded p-1 " + (pinned ? "bg-brand-50 text-brand" : "text-slate-500 hover:bg-slate-100")}>
                      {pinned ? <PinOff size={13} /> : <Pin size={13} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <Button variant="outline" size="sm" disabled={busy} onClick={() => void save({ pins: ["approvals", "customers"], hidden: [], closed_groups: [], pinned_agents: ["sales_zalo"] })}>
            <RotateCcw size={13} /> Khôi phục mặc định
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Hủy</Button>
            <Button size="sm" disabled={busy} onClick={() => void save(draft)}>Lưu tùy chỉnh</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
