import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost" | "danger" | "soft";
const styles: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-700 shadow-xs",
  outline: "border border-line bg-white text-ink shadow-2xs hover:bg-surface-page hover:border-line-strong",
  ghost: "text-ink hover:bg-surface-hover",
  danger: "bg-rose-600 text-white hover:bg-rose-700 shadow-xs",
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "primary", size = "md", ...p }, ref) => (
  <button
    ref={ref}
    className={cn(
      "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-all active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
      size === "sm" && "h-8 px-3 text-xs",
      size === "md" && "h-9 px-4",
      size === "icon" && "h-9 w-9",
      styles[variant],
      className,
    )}
    {...p}
  />
));
Button.displayName = "Button";
