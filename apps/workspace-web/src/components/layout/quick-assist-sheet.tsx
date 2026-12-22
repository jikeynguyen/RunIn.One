"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import * as D from "@radix-ui/react-dialog";
import { ArrowUpRight, Bot, Loader2, Search, Sparkles } from "lucide-react";
import { api, type AgentBrief, type SearchResult } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { SheetContent } from "@/components/ui/dialog";

const SUGGESTIONS: Record<string, string[]> = {
  "/today": ["Tóm tắt các hồ sơ cần duyệt hôm nay", "Quy định tiền phòng ngủ đêm khi đi công tác"],
  "/approvals": ["Kiểm tra ngưỡng phê duyệt báo giá trên 150 triệu", "Đối chiếu điều khoản thanh toán"],
  "/customers": ["Tra cứu thông tin hợp đồng và lịch sử giao hàng", "Kiểm tra chính sách công nợ"],
  "/listening": ["Soạn gợi ý trả lời khách hỏi báo giá", "Tra tồn kho bộ thiết bị ST-01"],
  "/knowledge": ["Tiền phòng ngủ đêm khi đi công tác", "Ngưỡng phê duyệt báo giá"],
};

export function QuickAssistSheet({
  open,
  onOpenChange,
  pageTitle,
  pathname,
  agents,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  pageTitle: string;
  pathname: string;
  agents: AgentBrief[];
}) {
  const router = useRouter();
  const [agentKey, setAgentKey] = useState(agents[0]?.agent_key || "sales_zalo");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [err, setErr] = useState("");

  const tips = SUGGESTIONS[pathname] ?? SUGGESTIONS["/today"];

  async function searchLocal(qText?: string) {
    const q = (qText ?? query).trim();
    if (q.length < 2) return;
    setQuery(q);
    setLoading(true);
    setErr("");
    try {
      const res = await api<SearchResult>("/knowledge/search", { method: "POST", json: { query: q } });
      setResult(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tra cứu được");
    } finally {
      setLoading(false);
    }
  }

  function openInChat() {
    onOpenChange(false);
    const params = new URLSearchParams({ agent: agentKey });
    if (query.trim()) params.set("q", query.trim());
    router.push(`/chat?${params.toString()}`);
  }

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" title="Nhờ Agent hỗ trợ" className="w-[380px] max-w-[95vw] bg-white p-0">
        <div className="flex h-full flex-col">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-brand-50 text-brand"><Bot size={16} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Nhờ Agent hỗ trợ</p>
                <p className="truncate text-2xs text-ink-muted">Ngữ cảnh hiện tại: {pageTitle}</p>
              </div>
            </div>
          </div>

          <div className="scroll-thin flex-1 space-y-4 overflow-y-auto p-4">
            <div>
              <Label htmlFor="qa-agent">Chọn Agent phụ trách</Label>
              <Select id="qa-agent" value={agentKey} onChange={(e) => setAgentKey(e.target.value)}>
                {agents.map((a) => (
                  <option key={a.agent_key} value={a.agent_key}>{a.name} · {a.department || "Chung"}</option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="qa-input">Hỏi nhanh hoặc tra Kho tri thức (0đ Local RAG)</Label>
              <div className="flex gap-1.5">
                <Input
                  id="qa-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void searchLocal(); }}
                  placeholder="Nhập câu hỏi hoặc từ khóa…"
                />
                <Button variant="outline" disabled={loading || query.trim().length < 2} onClick={() => void searchLocal()} aria-label="Tra cứu nội bộ">
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-2xs font-semibold uppercase tracking-wide text-slate-400">Gợi ý theo màn hình</p>
              <div className="flex flex-wrap gap-1.5">
                {tips.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => void searchLocal(t)}
                    className="rounded-md border border-line bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {err && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}

            {result && (
              <Card className="p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand"><Sparkles size={13} /> Trích dẫn nội bộ</span>
                  <Badge tone="green">{result.searched_doc_count} tài liệu</Badge>
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">{result.grounded_answer}</p>
                {result.citations.slice(0, 3).map((c) => (
                  <div key={`${c.document_id}-${c.chunk_index}`} className="rounded border border-line bg-slate-50 p-2 text-2xs">
                    <p className="font-medium text-ink">[{c.n}] {c.document_title} · {c.location_label}</p>
                    <p className="mt-0.5 line-clamp-2 text-ink-muted">{c.excerpt}</p>
                  </div>
                ))}
              </Card>
            )}
          </div>

          <div className="border-t border-line p-3 flex items-center justify-between gap-2">
            <span className="text-2xs text-ink-muted">Tra cứu nhanh: 0đ · Chat sâu: AgenticOS</span>
            <Button size="sm" onClick={openInChat}>
              Mở Trò chuyện <ArrowUpRight size={13} />
            </Button>
          </div>
        </div>
      </SheetContent>
    </D.Root>
  );
}
