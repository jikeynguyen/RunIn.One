"use client";

import { cn } from "@/lib/utils";

/** Thin gold light running along the top edge of an active card. Static when reduced motion is on. */
export function BorderBeam({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-gold-soft", className)}>
      <span className="block h-full w-1/3 animate-beam-x bg-gradient-to-r from-transparent via-gold to-transparent motion-reduce:animate-none" />
    </span>
  );
}
