"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

export interface SubTabDef {
  id: string;
  label: string;
  hint?: string;
}

function SubNavInner({ tabs, defaultTab, param = "tab" }: { tabs: SubTabDef[]; defaultTab?: string; param?: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const cur = sp.get(param);
  const active = tabs.some((t) => t.id === cur) ? (cur as string) : (defaultTab ?? tabs[0]?.id ?? "");
  const activeObj = tabs.find((t) => t.id === active);

  return (
    <div className="space-y-2 border-b border-line pb-3">
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => router.replace(`${path}?${param}=${t.id}`)}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
              active === t.id
                ? "border-brand bg-brand-50 text-brand"
                : "border-line bg-white text-slate-600 hover:bg-slate-50",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {activeObj?.hint && <p className="text-xs text-ink-muted">{activeObj.hint}</p>}
    </div>
  );
}

export function SubNavBar(props: { tabs: SubTabDef[]; defaultTab?: string; param?: string }) {
  return (
    <Suspense fallback={null}>
      <SubNavInner {...props} />
    </Suspense>
  );
}
