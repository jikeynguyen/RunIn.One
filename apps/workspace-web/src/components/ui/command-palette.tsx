"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as D from "@radix-ui/react-dialog";
import { CornerDownLeft, Search } from "lucide-react";
import { AppIcon } from "@/components/layout/icons";
import type { MenuItem } from "@/lib/api";

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();

export function CommandPalette({ items, open, onOpenChange }: { items: MenuItem[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const list = useMemo(() => items.filter((i) => norm(i.label).includes(norm(q))), [items, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => { if (open) { setQ(""); setIdx(0); } }, [open]);

  const go = (href: string) => { onOpenChange(false); router.push(href); };

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-slate-900/40" />
        <D.Content
          onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}
          className="fixed left-1/2 top-[14%] z-50 w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-white shadow-2xl"
        >
          <D.Title className="sr-only">Lệnh nhanh</D.Title>
          <D.Description className="sr-only">Tìm nhanh chức năng</D.Description>
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search size={16} className="text-slate-400" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => { setQ(e.target.value); setIdx(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, list.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
                if (e.key === "Enter" && list[idx]) go(list[idx].href);
              }}
              placeholder="Tìm chức năng… (ví dụ: phê duyệt)"
              className="h-11 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <ul className="max-h-72 overflow-y-auto p-1.5">
            {list.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-muted">Không có kết quả phù hợp</li>}
            {list.map((i, n) => (
              <li key={i.key}>
                <button
                  onMouseEnter={() => setIdx(n)}
                  onClick={() => go(i.href)}
                  className={"flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm " + (n === idx ? "bg-brand-50 text-brand" : "text-ink")}
                >
                  <AppIcon name={i.icon} size={16} />
                  <span className="flex-1">{i.label}</span>
                  {n === idx && <CornerDownLeft size={14} />}
                </button>
              </li>
            ))}
          </ul>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
