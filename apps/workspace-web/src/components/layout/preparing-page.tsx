import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";

export interface Step { text: string; done?: boolean }

export function PreparingPage({ title, intro, steps, cta }: { title: string; intro: string; steps: Step[]; cta?: { href: string; label: string } }) {
  return (
    <div className="page">
      <h1 className="page-title">{title}</h1>
      <p className="page-sub">{intro}</p>
      <Card className="mt-4 max-w-2xl">
        <CardBody>
          <p className="mb-3 text-sm font-semibold">Tình trạng chức năng</p>
          <ul className="space-y-2">
            {steps.map((s) => (
              <li key={s.text} className="flex items-start gap-2 text-sm">
                {s.done ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={16} className="mt-0.5 shrink-0 text-slate-300" />}
                <span className={s.done ? "text-ink" : "text-ink-muted"}>{s.text}</span>
              </li>
            ))}
          </ul>
          {cta && <Link href={cta.href} className="mt-4 inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-700">{cta.label}</Link>}
        </CardBody>
      </Card>
    </div>
  );
}
