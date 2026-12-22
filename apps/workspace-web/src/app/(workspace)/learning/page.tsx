"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, GraduationCap } from "lucide-react";
import { api, type LearningItem } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export default function LearningPage() {
  const { refresh } = useSession();
  const { data, loading, reload } = useFetch<{ modules: LearningItem[] }>("/learning");
  const [active, setActive] = useState<LearningItem | null>(null);

  return (
    <div className="page">
      <h1 className="page-title">Học tập &amp; đào tạo</h1>
      <p className="page-sub">Đọc quy chế hiện hành và làm bài kiểm tra nhanh để ghi nhận hoàn thành theo nhân sự.</p>

      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải bài học…</p>}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(data?.modules ?? []).length === 0 && !loading && (
          <Card className="p-6 text-sm text-ink-muted md:col-span-2">Chưa có bài kiểm tra nào được giao cho đơn vị này.</Card>
        )}
        {(data?.modules ?? []).map((m) => (
          <Card key={m.id} className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><GraduationCap size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold">{m.title}</p>
                  <Badge tone={m.status === "passed" ? "green" : "amber"}>
                    {m.status === "passed" ? `Đạt (${m.score ?? 100}%)` : "Cần hoàn thành"}
                  </Badge>
                </div>
                <p className="text-xs text-ink-muted">{m.issuer} · ~{m.duration_min} phút · {m.questions.length} câu hỏi</p>
              </div>
            </div>
            <p className="text-xs text-slate-600">{m.summary}</p>
            <div className="flex items-center justify-between gap-2 pt-1">
              {m.document_id ? <Link href={`/knowledge?doc=${m.document_id}`} className="text-xs font-medium text-brand hover:underline">Đọc tài liệu gốc</Link> : <span />}
              <Button size="sm" variant={m.status === "passed" ? "outline" : "primary"} onClick={() => setActive(m)}>
                {m.status === "passed" ? <><CheckCircle2 size={13} /> Làm lại</> : "Làm bài kiểm tra"}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {active && (
        <QuizDialog
          mod={active}
          onClose={() => setActive(null)}
          onDone={async () => { await Promise.all([reload(), refresh()]); }}
        />
      )}
    </div>
  );
}

function QuizDialog({ mod, onClose, onDone }: { mod: LearningItem; onClose: () => void; onDone: () => Promise<void> }) {
  const [answers, setAnswers] = useState<number[]>(mod.questions.map(() => 0));
  const [res, setRes] = useState<{ score: number; correct: number; total: number; status: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const r = await api<{ score: number; correct: number; total: number; status: string }>(`/learning/${mod.id}/submit`, {
        method: "POST", json: { answers },
      });
      setRes(r);
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={mod.title} description={mod.summary} className="max-w-xl">
        <div className="space-y-4">
          {mod.questions.map((q, qi) => (
            <div key={qi} className="space-y-1.5 rounded-md border border-line p-3">
              <p className="text-xs font-semibold">Câu {qi + 1}: {q.q}</p>
              <div className="space-y-1">
                {q.options.map((opt, oi) => (
                  <label key={oi} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-50">
                    <input
                      type="radio"
                      name={`q-${qi}`}
                      checked={answers[qi] === oi}
                      onChange={() => setAnswers((prev) => prev.map((v, idx) => (idx === qi ? oi : v)))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          {res && (
            <div className={"rounded-md p-3 text-xs font-medium " + (res.status === "passed" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>
              Kết quả: Đúng {res.correct}/{res.total} câu ({res.score}%) — {res.status === "passed" ? "Đã đạt!" : "Chưa đạt, hãy thử lại."}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Đóng</Button>
            <Button disabled={busy} onClick={() => void submit()}>Nộp bài</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
