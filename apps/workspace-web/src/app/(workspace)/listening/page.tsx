"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Bot, Check, CheckSquare, FilePlus2, PauseCircle, PlayCircle, Plus, Radio, RefreshCw, Send, ShieldAlert, UserCheck } from "lucide-react";
import { api, type Customer, type ListeningConversation, type ListeningMessage, type ListeningStats } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtDate } from "@/lib/utils";

interface ListRes { conversations: ListeningConversation[]; stats: ListeningStats; can_approve_send: boolean }
interface DetailRes { conversation: ListeningConversation; customer: Customer | null; messages: ListeningMessage[]; can_approve_send: boolean }

export default function ListeningPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useFetch<ListRes>("/listening/conversations");
  const { data: custData } = useFetch<{ customers: Customer[] }>("/customers");

  const [channelTab, setChannelTab] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<DetailRes | null>(null);
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [actionErr, setActionErr] = useState("");

  const [ingestOpen, setIngestOpen] = useState(false);
  const [inChannel, setInChannel] = useState("zalo_oa");
  const [inThread, setInThread] = useState("zalo-oa-saokhue-01");
  const [inName, setInName] = useState("Cô Lê Thu");
  const [inPhone, setInPhone] = useState("0903 112 233");
  const [inText, setInText] = useState("Trường cần cập nhật báo giá giao hàng 2 đợt trong tháng 1.");

  async function loadDetail(id: number) {
    setSelectedId(id);
    setActionErr("");
    try {
      const res = await api<DetailRes>(`/listening/conversations/${id}`);
      setDetail(res);
      setReplyText(res.conversation.ai_paused ? "" : res.conversation.draft_reply || "");
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Không tải được hội thoại");
    }
  }

  useEffect(() => {
    if (data?.conversations.length && selectedId === null) {
      void loadDetail(data.conversations[0].id);
    }
  }, [data, selectedId]);

  async function handleTakeover(pause: boolean) {
    if (!detail) return;
    setBusy(true);
    setActionErr("");
    setActionMsg("");
    try {
      await api(`/listening/conversations/${detail.conversation.id}/${pause ? "takeover" : "resume"}`, { method: "POST" });
      await reload();
      await loadDetail(detail.conversation.id);
      setActionMsg(pause ? "Đã tiếp quản hội thoại và tạm dừng AI trên máy chủ." : "Đã khôi phục hỗ trợ soạn nháp AI.");
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Thao tác thất bại");
    } finally {
      setBusy(false);
    }
  }

  async function handleLinkCustomer(cid: string) {
    if (!detail) return;
    setBusy(true);
    setActionErr("");
    try {
      await api(`/listening/conversations/${detail.conversation.id}/link-customer`, {
        method: "POST",
        json: { customer_id: cid ? Number(cid) : null },
      });
      await reload();
      await loadDetail(detail.conversation.id);
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Không gắn được khách hàng");
    } finally {
      setBusy(false);
    }
  }

  async function handleSend(mode: "approve_draft" | "manual") {
    if (!detail || !replyText.trim()) return;
    setBusy(true);
    setActionErr("");
    setActionMsg("");
    try {
      await api(`/listening/conversations/${detail.conversation.id}/send`, {
        method: "POST",
        json: { content: replyText, mode },
      });
      setReplyText("");
      await reload();
      await loadDetail(detail.conversation.id);
      setActionMsg("Đã ghi nhận gửi phản hồi thành công.");
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Không thể gửi phản hồi");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateRequest() {
    if (!detail) return;
    setBusy(true);
    setActionErr("");
    try {
      const res = await api<{ request: { request_code: string } }>(`/listening/conversations/${detail.conversation.id}/create-request`, { method: "POST" });
      await reload();
      await loadDetail(detail.conversation.id);
      setActionMsg(`Đã tạo phiếu xử lý ${res.request.request_code} và chuyển sang Phê duyệt.`);
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Không tạo được phiếu");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateTask() {
    if (!detail) return;
    setBusy(true);
    setActionErr("");
    try {
      const res = await api<{ task: { title: string } }>(`/listening/conversations/${detail.conversation.id}/create-task`, { method: "POST" });
      setActionMsg(`Đã giao công việc mới: ${res.task.title}`);
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Không tạo được công việc");
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncGmail() {
    setBusy(true);
    setActionErr("");
    setActionMsg("");
    try {
      const res = await api<{ synced_emails: number; synced_listening?: number }>("/me/connections/google/sync", { method: "POST" });
      await reload();
      setActionMsg(`Đã đồng bộ Gmail (${res.synced_emails} thư mới vào Hộp thư, ${res.synced_listening ?? 0} luồng vào Listening).`);
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Chưa liên kết Google hoặc chưa đồng bộ được");
    } finally {
      setBusy(false);
    }
  }

  function handleAskAi() {
    if (!detail) return;
    const body = detail.messages.map((m) => `${m.sender_name}: ${m.content}`).join("\n");
    const prompt = `Phân tích hội thoại ${detail.conversation.channel_label} với ${detail.conversation.sender_name}, tóm tắt đầu việc và đối chiếu quy chế / Ma trận thẩm quyền COS-BOD:\n\n${body.slice(0, 900)}`;
    router.push(`/chat?prompt=${encodeURIComponent(prompt)}`);
  }

  async function submitIngest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setActionErr("");
    setActionMsg("");
    try {
      const res = await api<{ conversation_id: number; ai_triggered: boolean; ai_paused: boolean }>("/listening/webhook/ingest", {
        method: "POST",
        json: { channel: inChannel, external_thread_id: inThread, sender_name: inName, sender_phone: inPhone, text: inText },
      });
      setIngestOpen(false);
      await reload();
      await loadDetail(res.conversation_id);
      setActionMsg(res.ai_paused
        ? "Đã nhận tin mới: hội thoại đang tạm dừng AI nên hệ thống không tự sinh bản nháp."
        : "Đã nhận tin mới và tạo bản nháp phản hồi có dẫn nguồn.");
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Không tiếp nhận được tin");
    } finally {
      setBusy(false);
    }
  }

  const conv = detail?.conversation;
  const stats = data?.stats;
  const filteredConvs = (data?.conversations ?? []).filter((c) => {
    if (channelTab === "all") return true;
    if (channelTab === "gmail") return c.channel === "gmail";
    if (channelTab === "telegram") return c.channel === "telegram_personal";
    return c.channel === "zalo_oa" || c.channel === "zalo_personal" || c.channel === "viber";
  });

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Listening đa kênh</h1>
          <p className="page-sub">Tiếp nhận tin từ Gmail, Telegram cá nhân, Zalo OA, Viber; AI tự nhận diện khách hàng, soạn nháp có dẫn nguồn và chuyển thành Việc / Phiếu duyệt.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" disabled={busy} onClick={() => void handleSyncGmail()}>
            <RefreshCw size={14} className={busy ? "animate-spin" : ""} /> Đồng bộ Gmail
          </Button>
          <Button onClick={() => setIngestOpen(true)}>
            <Plus size={15} /> Ghi nhận tin đến
          </Button>
        </div>
      </div>

      <Tabs value={channelTab} onValueChange={setChannelTab}>
        <TabsList>
          <TabsTrigger value="all">Tất cả ({data?.conversations.length ?? 0})</TabsTrigger>
          <TabsTrigger value="gmail">Gmail</TabsTrigger>
          <TabsTrigger value="telegram">Telegram</TabsTrigger>
          <TabsTrigger value="zalo">Zalo / Viber</TabsTrigger>
        </TabsList>
      </Tabs>

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="p-3"><p className="text-xs text-ink-muted">Chờ duyệt phản hồi</p><p className="mt-1 text-xl font-semibold tabular-nums">{stats.waiting_approval}</p></Card>
          <Card className="p-3"><p className="text-xs text-ink-muted">Nhân viên tiếp quản</p><p className="mt-1 text-xl font-semibold tabular-nums">{stats.human_handling}</p></Card>
          <Card className="p-3"><p className="text-xs text-ink-muted">Đã tạm dừng AI</p><p className="mt-1 text-xl font-semibold tabular-nums text-amber-700">{stats.ai_paused_count}</p></Card>
          <Card className="p-3"><p className="text-xs text-ink-muted">Tổng hội thoại</p><p className="mt-1 text-xl font-semibold tabular-nums">{stats.total}</p></Card>
        </div>
      )}

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {actionMsg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{actionMsg}</p>}
      {actionErr && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{actionErr}</p>}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className={`lg:col-span-4 overflow-hidden ${selectedId && detail ? "hidden lg:block" : "block"}`}>
          <div className="border-b border-line px-4 py-2.5 text-xs font-semibold text-ink-muted">Hàng đợi hội thoại</div>
          {loading ? <p className="p-4 text-sm text-ink-muted">Đang tải…</p> : (
            <ul className="divide-y divide-line">
              {filteredConvs.map((c) => (
                <li key={c.id}>
                  <button onClick={() => void loadDetail(c.id)}
                    className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${selectedId === c.id ? "bg-brand-50/60" : ""}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{c.sender_name}</span>
                      <Badge tone={c.ai_paused ? "amber" : c.status === "waiting_approval" ? "blue" : "green"}>
                        {c.ai_paused ? "Đã tạm dừng AI" : c.status === "waiting_approval" ? "Chờ duyệt" : "Đã xử lý"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{c.channel_label} · {c.intent_label}{c.customer_name ? ` · ${c.customer_name}` : ""}</p>
                    <p className="mt-1 truncate text-xs text-slate-600">{c.last_message}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className={`lg:col-span-8 flex flex-col overflow-hidden ${selectedId && detail ? "block" : "hidden lg:flex"}`}>
          {!conv ? (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center text-sm text-ink-muted">
              <Radio size={24} className="mb-2 text-brand-700" />
              Chọn một hội thoại bên trái để xem nội dung và xử lý.
            </div>
          ) : (
            <>
              <div className="border-b border-line p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setDetail(null)} className="rounded p-1 hover:bg-slate-100 lg:hidden" aria-label="Quay lại danh sách">
                      <ArrowLeft size={16} />
                    </button>
                    <div>
                      <h2 className="text-base font-semibold">{conv.sender_name}</h2>
                      <p className="text-xs text-ink-muted">{conv.channel_label} · {conv.sender_phone || conv.external_thread_id} · {conv.intent_label}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="soft" disabled={busy} onClick={handleAskAi}>
                      <Bot size={13} /> Hỏi AI
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleCreateTask()}>
                      <CheckSquare size={13} /> Tạo việc
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleCreateRequest()}>
                      <FilePlus2 size={13} /> {conv.linked_request_code ? `Phiếu ${conv.linked_request_code}` : "Tạo phiếu duyệt"}
                    </Button>
                    {conv.ai_paused ? (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleTakeover(false)}>
                        <PlayCircle size={13} /> Khôi phục hỗ trợ AI
                      </Button>
                    ) : (
                      <Button size="sm" variant="danger" disabled={busy} onClick={() => void handleTakeover(true)}>
                        <PauseCircle size={13} /> Tiếp quản (Dừng AI)
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-ink-muted"><UserCheck size={13} /> Hồ sơ Khách hàng 360°:</span>
                  <select value={conv.customer_id ?? ""} onChange={(e) => void handleLinkCustomer(e.target.value)}
                    className="h-8 max-w-full rounded-md border border-line bg-white px-2 text-xs">
                    <option value="">Chưa gắn khách hàng</option>
                    {custData?.customers.map((c) => <option key={c.id} value={c.id}>{c.customer_code} — {c.name}</option>)}
                  </select>
                  {conv.customer_id && <Link href="/customers" className="text-brand-700 hover:underline">Mở Khách hàng 360°</Link>}
                </div>
              </div>

              {conv.ai_paused && (
                <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                  <ShieldAlert size={15} className="mt-0.5 shrink-0" />
                  <span><b>AI đã tạm dừng cho hội thoại này</b>{conv.paused_by ? ` (bởi ${conv.paused_by})` : ""} — tin nhắn mới đến sẽ không kích hoạt phản hồi tự động để tránh trả lời chồng.</span>
                </div>
              )}

              <div className="scroll-thin flex-1 space-y-3 overflow-y-auto p-4 max-h-[340px] bg-slate-50/50">
                {detail.messages.map((m) => (
                  <div key={m.id} className={`flex flex-col ${m.direction === "outbound" ? "items-end" : "items-start"}`}>
                    <span className="mb-1 text-[11px] text-ink-muted">{m.sender_name} · {fmtDate(m.created_at)}</span>
                    <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.direction === "outbound" ? "bg-brand text-white" : "border border-line bg-white text-ink"}`}>
                      {m.content}
                    </div>
                    {m.direction === "outbound" && (
                      <span className="mt-0.5 text-[11px] text-emerald-700">Đã gửi ({m.delivery_status})</span>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-line p-4 space-y-2.5 bg-white">
                {!conv.ai_paused && conv.draft_citations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-ink-muted">Nguồn bản nháp:</span>
                    {conv.draft_citations.map((c) => (
                      <Link key={c.n} href={`/knowledge?doc=${c.document_id}&chunk=0`}
                        className="rounded border border-brand-200 bg-brand-50 px-2 py-0.5 text-brand-800 hover:bg-brand-100">
                        [{c.n}] {c.document_title} · {c.section_title}
                      </Link>
                    ))}
                  </div>
                )}
                <Label htmlFor="lreply">{conv.ai_paused ? "Phản hồi trực tiếp từ nhân viên" : "Bản nháp chờ duyệt trước khi gửi"}</Label>
                <Textarea id="lreply" value={replyText} onChange={(e) => setReplyText(e.target.value)}
                  placeholder={conv.ai_paused ? "Nhập phản hồi trực tiếp gửi khách hàng…" : "Chưa có bản nháp mới"} className="min-h-[76px]" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {conv.ai_paused ? (
                    <Button disabled={busy || !replyText.trim()} onClick={() => void handleSend("manual")}>
                      <Send size={14} /> Gửi phản hồi trực tiếp
                    </Button>
                  ) : detail.can_approve_send ? (
                    <Button disabled={busy || !replyText.trim()} onClick={() => void handleSend("approve_draft")}>
                      <Check size={14} /> Duyệt và gửi
                    </Button>
                  ) : (
                    <p className="text-xs text-ink-muted">Chỉ Trưởng phòng trở lên mới được duyệt gửi bản nháp AI; bạn có thể bấm Tiếp quản để trả lời trực tiếp.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <Dialog open={ingestOpen} onOpenChange={setIngestOpen}>
        <SheetContent title="Ghi nhận tin nhắn đến">
          <form onSubmit={submitIngest} className="space-y-3 p-5 pr-12">
            <div>
              <Label htmlFor="ich">Kênh tiếp nhận</Label>
              <select id="ich" value={inChannel} onChange={(e) => setInChannel(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm">
                <option value="gmail">Gmail</option>
                <option value="telegram_personal">Telegram cá nhân</option>
                <option value="zalo_oa">Zalo OA</option>
                <option value="zalo_personal">Zalo cá nhân</option>
                <option value="viber">Viber</option>
              </select>
            </div>
            <div><Label htmlFor="ith">Mã luồng hội thoại</Label><Input id="ith" value={inThread} onChange={(e) => setInThread(e.target.value)} required /></div>
            <div><Label htmlFor="inm">Người gửi</Label><Input id="inm" value={inName} onChange={(e) => setInName(e.target.value)} required /></div>
            <div><Label htmlFor="iph">Số điện thoại</Label><Input id="iph" value={inPhone} onChange={(e) => setInPhone(e.target.value)} /></div>
            <div><Label htmlFor="itx">Nội dung tin nhắn</Label><Textarea id="itx" value={inText} onChange={(e) => setInText(e.target.value)} required className="min-h-[84px]" /></div>
            <Button type="submit" disabled={busy} className="w-full">{busy ? "Đang tiếp nhận…" : "Tiếp nhận vào hàng đợi"}</Button>
          </form>
        </SheetContent>
      </Dialog>
    </div>
  );
}
