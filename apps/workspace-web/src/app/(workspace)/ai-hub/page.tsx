"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bot, Play, Plus, Trash2 } from "lucide-react";
import { api, type Agent } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface MemoryItem { id: number; title: string; content: string; project_code: string; scope: string; created_at: string | null }
interface JobItem { id: number; job_type: string; model_label: string; prompt: string; status: string; result_text: string; created_at: string | null }

const AGENT_SUITE_TABS = [
  { id: "test", label: "Giao việc thử" },
  { id: "params", label: "Tham số tác vụ" },
  { id: "prompt", label: "Thiết kế chỉ dẫn" },
  { id: "context", label: "Ngữ cảnh" },
  { id: "tools", label: "Công cụ" },
  { id: "output", label: "Kiểm tra đầu ra" },
  { id: "sandbox", label: "Môi trường thử" },
  { id: "evals", label: "Bộ kiểm thử" },
  { id: "canary", label: "Phát hành thử" },
  { id: "diag", label: "Chẩn đoán" },
  { id: "improve", label: "Cải tiến" },
];

export default function AiHubPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải Trung tâm AI…</div>}>
      <AiHubInner />
    </Suspense>
  );
}

function AiHubInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const suite = sp.get("suite") || "";
  const tab = sp.get("tab") || (suite === "agents" ? "test" : "memory");

  const mem = useFetch<{ items: MemoryItem[] }>("/ai-memory");
  const jobs = useFetch<{ jobs: JobItem[] }>("/ai-jobs");
  const agents = useFetch<{ agents: Agent[] }>("/agents");

  const [memTitle, setMemTitle] = useState("");
  const [memBody, setMemBody] = useState("");
  const [memProj, setMemProj] = useState("");
  const [jobPrompt, setJobPrompt] = useState("Đối chiếu báo giá 680 triệu chiết khấu 12% theo COS-BOD-03");
  const [jobType, setJobType] = useState("Phân tích dữ liệu");
  const [busy, setBusy] = useState(false);

  async function addMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!memTitle.trim() || !memBody.trim()) return;
    setBusy(true);
    try {
      await api("/ai-memory", { method: "POST", json: { title: memTitle, content: memBody, project_code: memProj, scope: "personal" } });
      setMemTitle("");
      setMemBody("");
      await mem.reload();
    } finally {
      setBusy(false);
    }
  }

  async function removeMemory(id: number) {
    await api(`/ai-memory/${id}`, { method: "DELETE" });
    await mem.reload();
  }

  async function runJob(e: React.FormEvent) {
    e.preventDefault();
    if (!jobPrompt.trim()) return;
    setBusy(true);
    try {
      await api("/ai-jobs", { method: "POST", json: { job_type: jobType, model_label: "RunIn Core", prompt: jobPrompt } });
      await jobs.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">{suite === "agents" ? "RunIn Agents Studio" : tab === "jobs" ? "Tác vụ AI" : "Bộ nhớ AI"}</h1>
          <p className="page-sub">Quản lý ghi nhớ ngữ cảnh AI, chạy tác vụ phân tích dữ liệu thật và cấu hình tác nhân RunIn Agents.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/agents" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Thư viện tác nhân</Link>
          <Link href="/chat" className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand-700">Mở Trò chuyện AI</Link>
        </div>
      </div>

      <Tabs value={suite === "agents" ? "agents" : tab} onValueChange={(v) => {
        if (v === "agents") router.replace("/ai-hub?suite=agents&tab=test");
        else router.replace(`/ai-hub?tab=${v}`);
      }}>
        <TabsList>
          <TabsTrigger value="memory">Bộ nhớ AI</TabsTrigger>
          <TabsTrigger value="jobs">Tác vụ AI</TabsTrigger>
          <TabsTrigger value="agents">RunIn Agents (11 bước)</TabsTrigger>
        </TabsList>
      </Tabs>

      {suite !== "agents" && tab === "memory" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="p-4 lg:col-span-5">
            <h2 className="text-sm font-semibold mb-3">Thêm ghi nhớ mới cho AI</h2>
            <form onSubmit={addMemory} className="space-y-2.5">
              <Input value={memTitle} onChange={(e) => setMemTitle(e.target.value)} placeholder="Tiêu đề (VD: Quy tắc chốt báo giá Bạch Mai)" required />
              <Input value={memProj} onChange={(e) => setMemProj(e.target.value)} placeholder="Mã dự án (nếu có, VD: PRJ-BM200)" />
              <Textarea value={memBody} onChange={(e) => setMemBody(e.target.value)} placeholder="Nội dung AI cần ghi nhớ…" required />
              <Button type="submit" disabled={busy} className="w-full"><Plus size={14} /> Lưu vào Bộ nhớ AI</Button>
            </form>
          </Card>
          <Card className="divide-y divide-line lg:col-span-7">
            <div className="p-3.5 text-xs font-semibold text-ink-muted">Ghi nhớ đã lưu ({mem.data?.items.length ?? 0})</div>
            {(mem.data?.items ?? []).length === 0 && <p className="p-4 text-xs text-ink-muted">Chưa có ghi nhớ cá nhân nào.</p>}
            {(mem.data?.items ?? []).map((it) => (
              <div key={it.id} className="flex items-start justify-between gap-3 p-3.5 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{it.title}</span>
                    {it.project_code && <Badge tone="blue">{it.project_code}</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{it.content}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => void removeMemory(it.id)} aria-label="Xóa ghi nhớ"><Trash2 size={14} /></Button>
              </div>
            ))}
          </Card>
        </div>
      )}

      {suite !== "agents" && tab === "jobs" && (
        <div className="space-y-4">
          <Card className="p-4">
            <form onSubmit={runJob} className="flex flex-wrap gap-2">
              <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="h-9 rounded-md border border-line bg-white px-2.5 text-xs">
                <option>Phân tích dữ liệu</option>
                <option>Tra cứu quy chế</option>
                <option>Đối soát danh mục</option>
                <option>Phối hợp tác nhân</option>
              </select>
              <Input className="flex-1 min-w-[220px]" value={jobPrompt} onChange={(e) => setJobPrompt(e.target.value)} />
              <Button type="submit" disabled={busy}><Play size={14} /> Chạy tác vụ</Button>
            </form>
          </Card>
          <Card className="divide-y divide-line">
            {(jobs.data?.jobs ?? []).map((j) => (
              <div key={j.id} className="p-3.5 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{j.prompt}</span>
                  <Badge tone="green">{j.job_type}</Badge>
                </div>
                <p className="whitespace-pre-line text-slate-700">{j.result_text}</p>
              </div>
            ))}
          </Card>
        </div>
      )}

      {suite === "agents" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {AGENT_SUITE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => router.replace(`/ai-hub?suite=agents&tab=${t.id}`)}
                className={"rounded-md border px-2.5 py-1 text-xs font-medium " + (tab === t.id ? "border-brand bg-brand-50 text-brand" : "border-line bg-white text-slate-600")}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {(agents.data?.agents ?? []).map((a) => (
              <Card key={a.agent_key} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><Bot size={15} className="text-brand" /> {a.name}</span>
                  <Badge tone="blue">Mức {a.autonomy_current}</Badge>
                </div>
                <p className="text-xs text-ink-muted">{a.department} · {a.allowed_tools.length} công cụ</p>
                <p className="text-xs text-slate-600 line-clamp-2">{a.description}</p>
                <Link href={`/chat?agent=${a.agent_key}`} className="inline-block text-xs font-medium text-brand hover:underline">
                  {AGENT_SUITE_TABS.find((x) => x.id === tab)?.label || "Giao việc thử"} →
                </Link>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
