import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  gray: "bg-surface-subtle text-ink-muted ring-1 ring-inset ring-line",
  blue: "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200/80",
  green: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/80",
  amber: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
  red: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80",
};
export function Badge({ tone = "gray", className, ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return <span className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-2xs font-medium tabular-nums", tones[tone], className)} {...p} />;
}

export function statusTone(s: string): keyof typeof tones {
  if (s === "approved") return "green";
  if (s === "pending_approval" || s === "pending") return "amber";
  if (s === "revision_requested") return "blue";
  if (s === "rejected") return "red";
  return "gray";
}
