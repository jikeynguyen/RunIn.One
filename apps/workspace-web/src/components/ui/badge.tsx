import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  gray: "bg-slate-100 text-slate-700",
  blue: "bg-brand-50 text-brand",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
};
export function Badge({ tone = "gray", className, ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return <span className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-2xs font-medium", tones[tone], className)} {...p} />;
}

export function statusTone(s: string): keyof typeof tones {
  if (s === "approved") return "green";
  if (s === "pending_approval" || s === "pending") return "amber";
  if (s === "revision_requested") return "blue";
  if (s === "rejected") return "red";
  return "gray";
}
