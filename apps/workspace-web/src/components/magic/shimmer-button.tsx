"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** Primary call-to-action with a slow light sweep. */
export const ShimmerButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(({ className, children, ...p }, ref) => (
  <button
    ref={ref}
    className={cn(
      "group relative inline-flex h-9 items-center justify-center gap-1.5 overflow-hidden rounded-md bg-brand px-4 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:pointer-events-none disabled:opacity-50",
      className,
    )}
    {...p}
  >
    <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/20 opacity-0 transition group-hover:translate-x-[420%] group-hover:opacity-100 group-hover:duration-700 motion-reduce:hidden" />
    <span className="relative inline-flex items-center gap-1.5">{children}</span>
  </button>
));
ShimmerButton.displayName = "ShimmerButton";
