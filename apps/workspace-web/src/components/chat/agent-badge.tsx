"use client";

import { cn } from "@/lib/utils";

export const AGENT_COLOR_STYLES: Record<string, { chip: string; avatar: string; ring: string; dot: string }> = {
  blue: {
    chip: "border-[#b9d0fb] bg-[#eff5ff] text-[#17499f] hover:bg-[#e3edff]",
    avatar: "bg-[#d1e1ff] text-[#253049]",
    ring: "ring-[#b9d0fb]",
    dot: "bg-[#2155c4]",
  },
  teal: {
    chip: "border-[#a6d6c7] bg-[#e9f8f4] text-[#186859] hover:bg-[#dbf3ec]",
    avatar: "bg-[#a9e5dc] text-[#253049]",
    ring: "ring-[#a6d6c7]",
    dot: "bg-[#107558]",
  },
  amber: {
    chip: "border-[#f5cfa8] bg-[#fff5eb] text-[#96522b] hover:bg-[#ffebd6]",
    avatar: "bg-[#ffcd9e] text-[#253049]",
    ring: "ring-[#f5cfa8]",
    dot: "bg-[#a64c04]",
  },
  violet: {
    chip: "border-[#d4c1ed] bg-[#f5f0ff] text-[#66419a] hover:bg-[#ebe1ff]",
    avatar: "bg-[#dcc7fe] text-[#253049]",
    ring: "ring-[#d4c1ed]",
    dot: "bg-violet-600",
  },
  indigo: {
    chip: "border-[#bdc4f5] bg-[#f0f2ff] text-[#3c4899] hover:bg-[#e4e8ff]",
    avatar: "bg-[#c6ccff] text-[#253049]",
    ring: "ring-[#bdc4f5]",
    dot: "bg-indigo-600",
  },
  sky: {
    chip: "border-[#b2d4f5] bg-[#eef7ff] text-[#1d568f] hover:bg-[#e0f0ff]",
    avatar: "bg-[#bee0ff] text-[#253049]",
    ring: "ring-[#b2d4f5]",
    dot: "bg-sky-600",
  },
  emerald: {
    chip: "border-[#ade0a8] bg-[#eefbeb] text-[#1c6b36] hover:bg-[#e0f7dc]",
    avatar: "bg-[#b6edaf] text-[#253049]",
    ring: "ring-[#ade0a8]",
    dot: "bg-emerald-600",
  },
  rose: {
    chip: "border-[#f5b8cb] bg-[#fff0f5] text-[#9c2e55] hover:bg-[#ffe3ed]",
    avatar: "bg-[#ffc5d7] text-[#253049]",
    ring: "ring-[#f5b8cb]",
    dot: "bg-[#be304b]",
  },
  cyan: {
    chip: "border-[#a7dde8] bg-[#ecfafc] text-[#156475] hover:bg-[#dcf4f8]",
    avatar: "bg-[#b8ecf5] text-[#253049]",
    ring: "ring-[#a7dde8]",
    dot: "bg-cyan-600",
  },
  slate: {
    chip: "border-[#c8d3e6] bg-[#f1f5fa] text-[#1e3354] hover:bg-[#e6ecf5]",
    avatar: "bg-[#dbe3f0] text-[#253049]",
    ring: "ring-[#c8d3e6]",
    dot: "bg-slate-600",
  },
  navy: {
    chip: "border-[#bfd3f6] bg-[#142b50] text-white hover:bg-[#193c83]",
    avatar: "bg-[#f8dc94] text-[#253049]",
    ring: "ring-[#e5aa39]",
    dot: "bg-[#193c83]",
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
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const st = getAgentColorStyle(color);
  const dims =
    size === "xs"
      ? "h-4 w-4"
      : size === "md"
        ? "h-8 w-8"
        : size === "lg"
          ? "h-10 w-10"
          : "h-5 w-5";
  const eye =
    size === "xs"
      ? "h-[5px] w-[2px]"
      : size === "md"
        ? "h-[8px] w-[3.5px]"
        : size === "lg"
          ? "h-[10px] w-[4px]"
          : "h-[6px] w-[2.5px]";
  const gap = size === "xs" ? "gap-[2.5px]" : size === "lg" ? "gap-[5px]" : "gap-[3.5px]";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[50%_50%_45%_46%] ring-1 ring-inset ring-black/[0.08] shadow-2xs",
        dims,
        st.avatar,
        className
      )}
    >
      <span className={cn("flex items-center", gap)}>
        <span className={cn("rounded-full bg-[#253049]", eye)} />
        <span className={cn("rounded-full bg-[#253049]", eye)} />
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-none shadow-2xs transition-colors",
        st.chip,
        className
      )}
    >
      <AgentFaceAvatar color={color} size="xs" />
      <span className="font-mono font-semibold tracking-tight">{tag || "@Agent"}</span>
      {label && <span className="truncate opacity-85">· {label}</span>}
    </span>
  );
}
