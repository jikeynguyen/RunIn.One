"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Loader2, MessageSquare, Plus } from "lucide-react";
import { api, type Agent } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const LEVEL: Record<string, string> = { A: "A · Phát hiện", B: "B · Chuẩn bị", C: "C · Phối hợp và thực hiện" };
const SCOPE: Record<string, string> = { default: "Mặc định", department: "Phòng ban", org: "Toàn tổ chức", personal: "Cá nhân" };

export default function AgentsPage() {
  const studioUrl = process.env.NEXT_PUBLIC_AGENTICOS_URL ?? "";
  const { data, loading, error, reload } = useFetch<{ agents: Agent[] }>("/agents");
  const [creating, setCreating] = useState(false);
  const [levelErr, setLevelErr] = useState("");

  async function setLevel(id: number, level: string) {
    setLevelErr("");
    try {
      await api(`/agents/${id}`, { method: "PATCH", json: { autonomy_current: level } });
      await reload();
    } catch (e) {
      setLevelErr(e instanceof Error ? e.message : "Không đổi được mức chủ động");
    }
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Agent</h1>
          <p className="page-sub">Mỗi Agent đồng bộ trực tiếp với AgenticOS Runtime, giữ giới hạn công cụ và mức chủ động theo quyền.</p>
        </div>
        <div className="flex items-center gap-2">
          {studioUrl && <a href={studioUrl} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">Mở AgenticOS Studio ↗</a>}
          <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo Agent mới</Button>
        </div>
      </div>
      {(error || levelErr) && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error || levelErr}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải…</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {data?.agents.map((a) => (
          <Card key={a.id} className="p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Bot size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{a.name}</p>
                <p className="text-xs text-ink-muted">{a.department || "Chung"}</p>
              </div>
              <Badge tone={a.scope === "default" ? "blue" : "gray"}>{SCOPE[a.scope]}</Badge>
              {a.agenticos_agent_id && <Badge tone="green">Đã nối AgenticOS</Badge>}
            </div>
            <p className="mt-2 text-sm text-slate-600">{a.description || "Chưa có mô tả."}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <label className="flex items-center gap-1.5">Mức chủ động
                <select
                  value={a.autonomy_current}
                  aria-label={`Mức chủ động của ${a.name}`}
                  onChange={(e) => void setLevel(a.id, e.target.value)}
                  className="h-7 rounded-md border border-line bg-white px-1.5 text-xs text-ink"
                >
                  {["A", "B", "C"].map((l) => (
                    <option key={l} value={l} disabled={l > a.autonomy_max}>{LEVEL[l]}{l > a.autonomy_max ? " (vượt giới hạn)" : ""}</option>
                  ))}
                </select>
              </label>
              <span>Doanh nghiệp cho phép tối đa: {a.autonomy_max}</span>
              {a.allowed_tools.length > 0 && <span>· {a.allowed_tools.length} công cụ</span>}
              <Link href={`/chat?agent=${a.agent_key}`} className="ml-auto inline-flex h-7 items-center gap-1 rounded-md bg-brand-50 px-2.5 font-medium text-brand hover:bg-brand-100"><MessageSquare size={12} /> Trò chuyện</Link>
            </div>
          </Card>
        ))}
      </div>
      {creating && <CreateDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

function CreateDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ name: "", department: "", description: "", system_prompt: "", autonomy: "B" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setBusy(true);
    setErr("");
    try {
      await api("/agents", { method: "POST", json: f });
      await onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tạo được Agent");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Tạo Agent mới" description="Agent mới chạy ngay sau khi lưu. Không cần lập trình.">
        <div className="space-y-3">
          <div><Label htmlFor="n">Tên Agent</Label><Input id="n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ví dụ: Trợ lý Nhân sự" /></div>
          <div><Label htmlFor="d">Phòng ban</Label><Input id="d" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
          <div><Label htmlFor="ds">Mô tả ngắn</Label><Input id="ds" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div><Label htmlFor="p">Hướng dẫn nghiệp vụ</Label><Textarea id="p" value={f.system_prompt} onChange={(e) => setF({ ...f, system_prompt: e.target.value })} placeholder="Bạn là trợ lý… luôn trích dẫn nguồn, không tự ý gửi ra ngoài." /></div>
          <div><Label htmlFor="a">Mức chủ động</Label>
            <Select id="a" value={f.autonomy} onChange={(e) => setF({ ...f, autonomy: e.target.value })}>
              {Object.entries(LEVEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.name.trim().length < 2} onClick={() => void save()}>{busy && <Loader2 size={14} className="animate-spin" />} Lưu Agent</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
