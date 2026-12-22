"use client";

import * as React from "react";
import * as T from "@radix-ui/react-tabs";
import * as S from "@radix-ui/react-switch";
import * as TT from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export function TabsList({ className, ...p }: React.ComponentProps<typeof T.List>) {
  return <T.List className={cn("inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1", className)} {...p} />;
}
export function TabsTrigger({ className, ...p }: React.ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn("whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium text-ink-muted transition data-[state=active]:bg-white data-[state=active]:text-brand data-[state=active]:shadow-sm", className)}
      {...p}
    />
  );
}
export const TabsContent = T.Content;

export function Switch({ className, ...p }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root className={cn("relative h-5 w-9 shrink-0 rounded-full bg-slate-300 transition data-[state=checked]:bg-brand", className)} {...p}>
      <S.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]" />
    </S.Root>
  );
}

export const TooltipProvider = TT.Provider;
export function Tooltip({ label, children, side = "right" }: { label: string; children: React.ReactNode; side?: "right" | "bottom" | "top" }) {
  return (
    <TT.Root delayDuration={150}>
      <TT.Trigger asChild>{children}</TT.Trigger>
      <TT.Portal>
        <TT.Content side={side} sideOffset={8} className="z-[60] rounded-md bg-slate-900 px-2 py-1 text-xs text-white shadow">
          {label}
        </TT.Content>
      </TT.Portal>
    </TT.Root>
  );
}
