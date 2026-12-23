"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Loader2, MessageSquare, Plus, Settings2 } from "lucide-react";
import { api, type Agent } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { AgentFaceAvatar, AgentTagPill } from "@/components/chat/agent-badge";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";

const LEVEL: Record<string, string> = { A: "A · Phát hiện", B: "B · Chuẩn bị", C: "C · Phối hợp và thực hiện" };
const SCOPE: Record<string, string> = { default: "Mặc định", department: "Phòng ban", org: "Toàn tổ chức", personal: "Cá nhân" };
const ALL_TOOLS = [
  "inventory.lookup", "quote.draft", "zalo.draft_reply",
  "debt.lookup", "misa.vouchers", "docs.search",
  "tender.checklist", "today.summary", "approvals.list",
];

export default function AgentsPage() {
  const studioUrl = process.env.NEXT_PUBLIC_AGENTICOS_URL ?? "";
  const { data, loading, error, reload } = useFetch<{ agents: Agent[] }>("/agents");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Agent | null>(null);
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
          <h1 className="page-title">Thư viện Tác nhân AI (Agents)</h1>
          <p className="page-sub">Cấu hình chỉ dẫn nghiệp vụ, công cụ MCP được phép dùng và mức chủ động cho từng tác nhân.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/ai-hub?suite=agents&tab=test" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">RunIn Agents Studio</Link>
          {studioUrl && <a href={studioUrl} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">AgenticOS Studio ↗</a>}
          <Button onClick={() => setCreating(true)}><Plus size={15} /> Tạo Agent mới</Button>
        </div>
      </div>
      {(error || levelErr) && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error || levelErr}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang tải…</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {data?.agents.map((a) => (
          <Card key={a.id} className="p-4">
            <div className="flex items-start gap-3">
              {a.color ? (
                <AgentFaceAvatar color={a.color} size="md" className="mt-0.5" />
              ) : (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Bot size={18} /></span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold leading-snug">{a.name}</p>
                  {a.tag && <AgentTagPill tag={a.tag} color={a.color} />}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-ink-muted">{a.department || "Chung"}</span>
                  <Badge tone={a.scope === "default" ? "blue" : "gray"}>{SCOPE[a.scope]}</Badge>
                  {a.agenticos_agent_id && <Badge tone="green">Đã nối AgenticOS</Badge>}
                </div>
              </div>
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
              <span>· {a.allowed_tools.length} công cụ</span>
              <div className="ml-auto flex items-center gap-1.5">
                <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setEditing(a)}><Settings2 size={12} /> Cấu hình</Button>
                <Link href={`/chat?agent=${a.agent_key}`} className="inline-flex h-7 items-center gap-1 rounded-md bg-brand-50 px-2.5 font-medium text-brand hover:bg-brand-100"><MessageSquare size={12} /> Trò chuyện</Link>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {creating && <CreateDialog onClose={() => setCreating(false)} onDone={async () => { setCreating(false); await reload(); }} />}
      {editing && <ConfigAgentDrawer agent={editing} onClose={() => setEditing(null)} onDone={async () => { setEditing(null); await reload(); }} />}
    </div>
  );
}

function ConfigAgentDrawer({ agent, onClose, onDone }: { agent: Agent; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    name: agent.name,
    department: agent.department,
    description: agent.description,
    system_prompt: agent.system_prompt,
    allowed_tools: agent.allowed_tools,
    enabled: agent.enabled,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function toggleTool(tool: string) {
    setF((prev) => ({
      ...prev,
      allowed_tools: prev.allowed_tools.includes(tool)
        ? prev.allowed_tools.filter((t) => t !== tool)
        : [...prev.allowed_tools, tool],
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api(`/agents/${agent.id}`, { method: "PATCH", json: f });
      await onDone();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Không lưu được cấu hình");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <SheetContent title={`Cấu hình ${agent.name}`}>
        <form onSubmit={(e) => void save(e)} className="scroll-thin flex-1 overflow-y-auto p-5 pr-12 space-y-3 text-sm">
          <div><Label>Tên Agent</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
          <div><Label>Phòng ban</Label><Input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
          <div><Label>Mô tả vai trò</Label><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div><Label>Chỉ dẫn hệ thống (System Prompt)</Label><Textarea value={f.system_prompt} onChange={(e) => setF({ ...f, system_prompt: e.target.value })} className="min-h-[100px]" /></div>
          <div>
            <Label>Công cụ MCP được phép sử dụng</Label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-md border border-line p-2.5 text-xs">
              {ALL_TOOLS.map((t) => (
                <label key={t} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={f.allowed_tools.includes(t)} onChange={() => toggleTool(t)} />
                  <span className="font-mono">{t}</span>
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} />
            Kích hoạt Agent trong không gian làm việc
          </label>
          {err && <p className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>Lưu cấu hình</Button>
          </div>
        </form>
      </SheetContent>
    </Dialog>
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
