"use client";

import { cn } from "@/lib/utils";

export const AGENT_COLOR_STYLES: Record<string, { chip: string; avatar: string; ring: string; dot: string }> = {
  blue: {
    chip: "border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100",
    avatar: "bg-blue-600 text-white",
    ring: "ring-blue-200",
    dot: "bg-blue-500",
  },
  teal: {
    chip: "border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100",
    avatar: "bg-teal-600 text-white",
    ring: "ring-teal-200",
    dot: "bg-teal-500",
  },
  amber: {
    chip: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
    avatar: "bg-amber-500 text-white",
    ring: "ring-amber-200",
    dot: "bg-amber-500",
  },
  violet: {
    chip: "border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100",
    avatar: "bg-violet-600 text-white",
    ring: "ring-violet-200",
    dot: "bg-violet-500",
  },
  indigo: {
    chip: "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100",
    avatar: "bg-indigo-600 text-white",
    ring: "ring-indigo-200",
    dot: "bg-indigo-500",
  },
  sky: {
    chip: "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100",
    avatar: "bg-sky-600 text-white",
    ring: "ring-sky-200",
    dot: "bg-sky-500",
  },
  emerald: {
    chip: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
    avatar: "bg-emerald-600 text-white",
    ring: "ring-emerald-200",
    dot: "bg-emerald-500",
  },
  rose: {
    chip: "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100",
    avatar: "bg-rose-600 text-white",
    ring: "ring-rose-200",
    dot: "bg-rose-500",
  },
  cyan: {
    chip: "border-cyan-200 bg-cyan-50 text-cyan-800 hover:bg-cyan-100",
    avatar: "bg-cyan-600 text-white",
    ring: "ring-cyan-200",
    dot: "bg-cyan-500",
  },
  slate: {
    chip: "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200",
    avatar: "bg-slate-700 text-white",
    ring: "ring-slate-300",
    dot: "bg-slate-600",
  },
  navy: {
    chip: "border-slate-300 bg-slate-900 text-white hover:bg-slate-800",
    avatar: "bg-slate-900 text-white",
    ring: "ring-slate-400",
    dot: "bg-slate-900",
  },
};

export function getAgentColorStyle(color?: string) {
  return AGENT_COLOR_STYLES[color || "blue"] ?? AGENT_COLOR_STYLES.blue;
}

export function AgentFaceAvatar({
  color,
  size = "sm",
  className,
}: {
  color?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const st = getAgentColorStyle(color);
  const dims = size === "xs" ? "h-4 w-4" : size === "md" ? "h-8 w-8" : "h-5 w-5";
  const eye = size === "xs" ? "h-0.5 w-0.5" : size === "md" ? "h-1.5 w-1.5" : "h-1 w-1";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full shadow-xs",
        dims,
        st.avatar,
        className
      )}
    >
      <span className="flex items-center gap-[3px]">
        <span className={cn("rounded-full bg-white", eye)} />
        <span className={cn("rounded-full bg-white", eye)} />
      </span>
    </span>
  );
}

export function AgentTagPill({
  tag,
  color,
  label,
  className,
}: {
  tag?: string;
  color?: string;
  label?: string;
  className?: string;
}) {
  const st = getAgentColorStyle(color);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        st.chip,
        className
      )}
    >
      <AgentFaceAvatar color={color} size="xs" />
      <span className="font-mono font-semibold">{tag || "@Agent"}</span>
      {label && <span className="truncate opacity-85">· {label}</span>}
    </span>
  );
}
