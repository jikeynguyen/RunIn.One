"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Unlink,
} from "lucide-react";
import {
  api,
  type MyConnectionItem,
  type TelegramLinkStart,
  type TgPersonalDialog,
  type TgPersonalMessage,
  type TgPersonalQrStart,
} from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const META: Record<string, { title: string; desc: string; cta: string }> = {
  google: {
    title: "Google (Gmail & Lịch Google)",
    desc: "Đăng nhập 1 chạm bằng tài khoản Google của bạn để AI đọc thư đến và tra cứu lịch họp trực tiếp theo đúng quyền.",
    cta: "Liên kết với Google",
  },
  telegram_personal: {
    title: "Telegram cá nhân (Đọc & gửi tin trực tiếp)",
    desc: "Quét mã QR bằng app Telegram (hoặc nhập SĐT + OTP) để đọc hội thoại cá nhân, đồng bộ vào Hộp thư và cho Agent tra cứu theo đúng quyền riêng tư.",
    cta: "Đăng nhập Telegram cá nhân",
  },
  telegram: {
    title: "Bot Telegram nội bộ (Chat & Nhận duyệt)",
    desc: "Quét mã QR hoặc bấm Mở Telegram rồi nhấn Start — từ đó hỏi AI trực tiếp trên Bot chung theo đúng quyền của bạn.",
    cta: "Liên kết Bot Telegram",
  },
  microsoft: {
    title: "Microsoft 365 (Outlook & Lịch)",
    desc: "Đăng nhập bằng tài khoản Microsoft công ty để đồng bộ hộp thư Outlook và lịch làm việc.",
    cta: "Liên kết với Microsoft",
  },
};

export default function MyConnectionsPage() {
  const { boot } = useSession();
  const { data, loading, reload } = useFetch<{ connections: MyConnectionItem[] }>("/me/connections");
  const [busyProv, setBusyProv] = useState("");
  const [syncingProv, setSyncingProv] = useState("");
  const [tgModal, setTgModal] = useState<TelegramLinkStart | null>(null);
  const [tpOpen, setTpOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [banner, setBanner] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    const ok = p.get("connected");
    const er = p.get("error");
    if (ok === "google") setBanner("Đã liên kết tài khoản Google thành công.");
    if (ok === "microsoft") setBanner("Đã liên kết tài khoản Microsoft 365 thành công.");
    if (er) setErr("Quá trình liên kết chưa hoàn tất hoặc đã bị hủy.");
  }, []);

  useEffect(() => {
    if (!tgModal) return;
    const id = window.setInterval(async () => {
      try {
        const res = await api<{ connections: MyConnectionItem[] }>("/me/connections");
        const tg = res.connections.find((c) => c.provider === "telegram");
        if (tg?.connected) {
          setTgModal(null);
          setBanner(`Đã liên kết Bot Telegram (${tg.account_label}) thành công.`);
          await reload();
        }
      } catch {}
    }, 3000);
    return () => window.clearInterval(id);
  }, [tgModal, reload]);

  async function startLink(provider: MyConnectionItem["provider"]) {
    setBusyProv(provider);
    setErr("");
    setBanner("");
    try {
      if (provider === "telegram_personal") {
        setTpOpen(true);
      } else if (provider === "telegram") {
        const res = await api<TelegramLinkStart>("/me/connections/telegram/start", { method: "POST" });
        setTgModal(res);
      } else {
        const res = await api<{ auth_url: string }>(`/me/connections/${provider}/start`, { method: "POST" });
        window.location.assign(res.auth_url);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không bắt đầu được liên kết");
    } finally {
      setBusyProv("");
    }
  }

  async function syncGoogle() {
    setSyncingProv("google");
    setErr("");
    try {
      const res = await api<{ synced_emails: number; synced_events: number }>("/me/connections/google/sync", { method: "POST" });
      setBanner(`Đã đồng bộ ${res.synced_emails} thư Gmail vào Hộp thư và ${res.synced_events} lịch họp.`);
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không đồng bộ được dữ liệu Google");
    } finally {
      setSyncingProv("");
    }
  }

  async function syncTelegramPersonal() {
    setSyncingProv("telegram_personal");
    setErr("");
    try {
      const res = await api<{ synced_messages: number }>("/me/telegram-personal/sync", { method: "POST" });
      setBanner(`Đã đồng bộ ${res.synced_messages} tin nhắn Telegram cá nhân vào Hộp thư.`);
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không đồng bộ được tin nhắn Telegram");
    } finally {
      setSyncingProv("");
    }
  }

  async function unlink(provider: string) {
    await api(`/me/connections/${provider}`, { method: "DELETE" });
    if (provider === "telegram_personal") setViewerOpen(false);
    setBanner("Đã ngắt liên kết và đăng xuất thiết bị an toàn.");
    await reload();
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Kết nối của tôi</h1>
          <p className="page-sub">Liên kết tài khoản cá nhân chỉ với 1 lần bấm — dữ liệu riêng tư được cách ly theo từng người dùng.</p>
        </div>
        {(boot.role === "admin" || boot.role === "ceo") && (
          <Link href="/connections" className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
            Cấu hình OAuth &amp; MTProto (Quản trị) →
          </Link>
        )}
      </div>

      {banner && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{banner}</p>}
      {err && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
      {loading && <p className="mt-6 text-sm text-ink-muted">Đang kiểm tra trạng thái liên kết…</p>}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(data?.connections ?? []).map((c) => {
          const m = META[c.provider];
          return (
            <Card key={c.provider} className="flex flex-col justify-between p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-md bg-brand-50 text-brand">
                    {c.provider === "telegram_personal" ? <MessageSquare size={18} /> : c.provider === "telegram" ? <Bot size={18} /> : <Mail size={18} />}
                  </span>
                  <Badge tone={c.connected ? "green" : c.app_configured ? "blue" : "amber"}>
                    {c.connected ? "Đã liên kết" : c.app_configured ? "Sẵn sàng" : "Chờ Quản trị bật"}
                  </Badge>
                </div>
                <h2 className="text-sm font-semibold">{m.title}</h2>
                <p className="text-xs text-slate-600">{m.desc}</p>
                {c.connected && (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs">
                    <p className="flex items-center gap-1 font-semibold text-emerald-800"><CheckCircle2 size={13} /> {c.account_label}</p>
                    {c.last_sync_at && <p className="mt-0.5 text-2xs text-emerald-700">Đồng bộ gần nhất: {fmtDate(c.last_sync_at)}</p>}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!c.connected ? (
                  <Button
                    className="w-full"
                    disabled={!c.app_configured || busyProv === c.provider}
                    onClick={() => void startLink(c.provider)}
                  >
                    {busyProv === c.provider && <Loader2 size={14} className="animate-spin" />}
                    {c.app_configured ? m.cta : "Chờ IT Admin cấu hình 1 lần"}
                  </Button>
                ) : (
                  <>
                    {c.provider === "google" && (
                      <>
                        <Button size="sm" variant="soft" className="flex-1" disabled={syncingProv === "google"} onClick={() => void syncGoogle()}>
                          <RefreshCw size={13} className={syncingProv === "google" ? "animate-spin" : ""} /> Đồng bộ Gmail &amp; Lịch
                        </Button>
                        <Link href="/chat" className="inline-flex h-8 items-center rounded-md border border-line bg-white px-2.5 text-xs font-medium hover:bg-slate-50">
                          Hỏi AI →
                        </Link>
                      </>
                    )}
                    {c.provider === "telegram_personal" && (
                      <>
                        <Button size="sm" variant="soft" onClick={() => setViewerOpen(true)}>
                          <MessageCircle size={13} /> Mở hộp thư Telegram
                        </Button>
                        <Button size="sm" variant="outline" disabled={syncingProv === "telegram_personal"} onClick={() => void syncTelegramPersonal()}>
                          <RefreshCw size={13} className={syncingProv === "telegram_personal" ? "animate-spin" : ""} /> Đồng bộ
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" onClick={() => void unlink(c.provider)}>
                      <Unlink size={13} /> {c.provider === "telegram_personal" ? "Đăng xuất" : "Ngắt liên kết"}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {tgModal && (
        <Dialog open onOpenChange={(v) => !v && setTgModal(null)}>
          <DialogContent title="Liên kết Bot Telegram nội bộ" description={`Quét mã QR bằng điện thoại hoặc bấm Mở Telegram (@${tgModal.bot_username}) rồi nhấn Start.`}>
            <div className="flex flex-col items-center space-y-4 py-2">
              <div className="rounded-lg border border-line bg-white p-3" dangerouslySetInnerHTML={{ __html: tgModal.qr_svg }} />
              <a
                href={tgModal.deep_link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 text-xs font-medium text-white hover:bg-brand-700"
              >
                Mở Telegram &amp; Nhấn Start <ExternalLink size={13} />
              </a>
              <p className="text-center text-2xs text-ink-muted">Hệ thống đang tự động chờ xác nhận từ Telegram (mã có hiệu lực 15 phút)…</p>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {tpOpen && (
        <PersonalTelegramLoginDialog
          onClose={() => setTpOpen(false)}
          onSuccess={async (label) => {
            setTpOpen(false);
            setBanner(`Đã đăng nhập Telegram cá nhân (${label}) thành công.`);
            await reload();
          }}
        />
      )}

      {viewerOpen && (
        <PersonalTelegramViewerDialog onClose={() => setViewerOpen(false)} />
      )}
    </div>
  );
}

function PersonalTelegramLoginDialog({ onClose, onSuccess }: { onClose: () => void; onSuccess: (label: string) => Promise<void> }) {
  const [mode, setMode] = useState("qr");
  const [qr, setQr] = useState<TgPersonalQrStart | null>(null);
  const [loginId, setLoginId] = useState("");
  const [step, setStep] = useState<"qr" | "phone" | "otp" | "2fa">("qr");
  const [phone, setPhone] = useState("+84");
  const [otp, setOtp] = useState("");
  const [password2fa, setPassword2fa] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (mode !== "qr") return;
    let active = true;
    setErr("");
    setStep("qr");
    (async () => {
      try {
        const res = await api<TgPersonalQrStart>("/me/telegram-personal/qr/start", { method: "POST" });
        if (!active) return;
        setQr(res);
        setLoginId(res.login_id);
      } catch (e) {
        if (active) setErr(e instanceof Error ? e.message : "Không tạo được mã QR Telegram");
      }
    })();
    return () => { active = false; };
  }, [mode]);

  useEffect(() => {
    if (mode !== "qr" || step !== "qr" || !qr?.login_id) return;
    const id = window.setInterval(async () => {
      try {
        const res = await api<{ status: string; qr_svg?: string; qr_url?: string; account_label?: string }>(
          `/me/telegram-personal/qr/poll?login_id=${encodeURIComponent(qr.login_id)}`
        );
        if (res.status === "connected") {
          window.clearInterval(id);
          await onSuccess(res.account_label || "Telegram");
        } else if (res.status === "password_required") {
          window.clearInterval(id);
          setStep("2fa");
        } else if (res.qr_svg) {
          setQr((prev) => (prev ? { ...prev, qr_svg: res.qr_svg!, qr_url: res.qr_url || prev.qr_url } : prev));
        }
      } catch {}
    }, 2000);
    return () => window.clearInterval(id);
  }, [mode, step, qr?.login_id, onSuccess]);

  async function sendPhoneOtp() {
    setBusy(true); setErr("");
    try {
      const res = await api<{ login_id: string }>("/me/telegram-personal/phone/start", { method: "POST", json: { phone } });
      setLoginId(res.login_id);
      setStep("otp");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không gửi được mã OTP");
    } finally { setBusy(false); }
  }

  async function submitOtp() {
    setBusy(true); setErr("");
    try {
      const res = await api<{ status: string; account_label?: string }>("/me/telegram-personal/phone/verify", {
        method: "POST", json: { login_id: loginId, code: otp },
      });
      if (res.status === "connected") await onSuccess(res.account_label || "Telegram");
      else if (res.status === "password_required") setStep("2fa");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Mã OTP không hợp lệ");
    } finally { setBusy(false); }
  }

  async function submit2fa() {
    setBusy(true); setErr("");
    try {
      const res = await api<{ status: string; account_label?: string }>("/me/telegram-personal/2fa/verify", {
        method: "POST", json: { login_id: loginId, password: password2fa },
      });
      await onSuccess(res.account_label || "Telegram");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Mật khẩu 2FA không đúng");
    } finally { setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Đăng nhập Telegram cá nhân" description="Phiên đăng nhập được mã hóa riêng theo tài khoản của bạn. Không ai khác xem được tin nhắn của bạn.">
        <Tabs value={mode} onValueChange={(v) => { setMode(v); setStep(v === "qr" ? "qr" : "phone"); setErr(""); }}>
          <TabsList className="w-full">
            <TabsTrigger value="qr" className="flex-1">Quét mã QR (Nhanh)</TabsTrigger>
            <TabsTrigger value="phone" className="flex-1">Số điện thoại + OTP</TabsTrigger>
          </TabsList>
        </Tabs>

        {step === "2fa" ? (
          <div className="space-y-3 pt-2">
            <p className="text-xs text-slate-600">Tài khoản Telegram của bạn có bật xác thực 2 lớp (Cloud Password). Nhập mật khẩu để hoàn tất:</p>
            <div>
              <Label htmlFor="tg-2fa">Mật khẩu 2FA Telegram</Label>
              <Input id="tg-2fa" type="password" value={password2fa} onChange={(e) => setPassword2fa(e.target.value)} placeholder="Nhập Cloud Password" />
            </div>
            <Button className="w-full" disabled={busy || !password2fa} onClick={() => void submit2fa()}>
              {busy && <Loader2 size={14} className="animate-spin" />} Xác nhận đăng nhập
            </Button>
          </div>
        ) : mode === "qr" ? (
          <div className="flex flex-col items-center space-y-3 pt-2">
            {qr ? (
              <div className="rounded-lg border border-line bg-white p-3" dangerouslySetInnerHTML={{ __html: qr.qr_svg }} />
            ) : (
              <div className="grid h-44 w-44 place-items-center rounded-lg border border-line bg-slate-50 text-xs text-ink-muted">
                <Loader2 size={20} className="animate-spin" />
              </div>
            )}
            <ol className="space-y-1 text-2xs text-slate-600">
              <li>1. Mở ứng dụng <strong>Telegram</strong> trên điện thoại.</li>
              <li>2. Vào <strong>Settings → Devices → Link Desktop Device</strong>.</li>
              <li>3. Hướng camera vào mã QR phía trên (tự làm mới mỗi 30 giây).</li>
            </ol>
          </div>
        ) : step === "phone" ? (
          <div className="space-y-3 pt-2">
            <div>
              <Label htmlFor="tg-phone">Số điện thoại (kèm mã quốc gia)</Label>
              <Input id="tg-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+84901234567" />
            </div>
            <Button className="w-full" disabled={busy || phone.trim().length < 8} onClick={() => void sendPhoneOtp()}>
              {busy && <Loader2 size={14} className="animate-spin" />} Gửi mã đăng nhập qua Telegram
            </Button>
          </div>
        ) : (
          <div className="space-y-3 pt-2">
            <div>
              <Label htmlFor="tg-otp">Mã 5 số Telegram vừa gửi vào app của bạn</Label>
              <Input id="tg-otp" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="12345" />
            </div>
            <Button className="w-full" disabled={busy || otp.trim().length < 4} onClick={() => void submitOtp()}>
              {busy && <Loader2 size={14} className="animate-spin" />} Xác nhận mã OTP
            </Button>
          </div>
        )}

        {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
      </DialogContent>
    </Dialog>
  );
}

function PersonalTelegramViewerDialog({ onClose }: { onClose: () => void }) {
  const dialogs = useFetch<{ connected: boolean; account: string; dialogs: TgPersonalDialog[]; error?: string }>("/me/telegram-personal/dialogs?limit=15");
  const [activeChat, setActiveChat] = useState<TgPersonalDialog | null>(null);
  const [msgs, setMsgs] = useState<TgPersonalMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [reply, setReply] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const list = dialogs.data?.dialogs ?? [];
  const selected = activeChat ?? list[0] ?? null;

  useEffect(() => {
    if (!selected?.chat_id) return;
    let live = true;
    setLoadingMsgs(true);
    setConfirmed(false);
    setStatusMsg("");
    api<{ messages: TgPersonalMessage[] }>(`/me/telegram-personal/messages?chat_id=${encodeURIComponent(selected.chat_id)}&limit=15`)
      .then((r) => { if (live) setMsgs([...(r.messages || [])].reverse()); })
      .catch(() => { if (live) setMsgs([]); })
      .finally(() => { if (live) setLoadingMsgs(false); });
    return () => { live = false; };
  }, [selected?.chat_id]);

  async function sendReply() {
    if (!selected || !reply.trim() || !confirmed) return;
    setSending(true); setStatusMsg("");
    try {
      await api("/me/telegram-personal/send", {
        method: "POST",
        json: { chat_id: selected.chat_id, text: reply.trim(), confirm: true },
      });
      setMsgs((prev) => [...prev, {
        id: Date.now(), chat_id: selected.chat_id, chat_title: selected.title,
        sender: "Tôi", text: reply.trim(), date: new Date().toISOString(), outgoing: true,
      }]);
      setReply("");
      setConfirmed(false);
      setStatusMsg("Đã gửi tin nhắn thành công.");
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : "Không gửi được tin nhắn");
    } finally { setSending(false); }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={`Telegram cá nhân ${dialogs.data?.account ? `(${dialogs.data.account})` : ""}`} description="Đọc hội thoại trực tiếp và gửi trả lời có xác nhận.">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="scroll-thin max-h-80 divide-y divide-line overflow-y-auto rounded-md border border-line md:col-span-5">
            {dialogs.loading && <p className="p-3 text-xs text-ink-muted">Đang tải danh sách chat…</p>}
            {dialogs.data?.error && <p className="p-3 text-xs text-red-600">{dialogs.data.error}</p>}
            {list.map((d) => (
              <button
                key={d.chat_id}
                type="button"
                onClick={() => setActiveChat(d)}
                className={"w-full p-2.5 text-left text-xs hover:bg-slate-50 " + (selected?.chat_id === d.chat_id ? "bg-brand-50/70" : "")}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-semibold">{d.title}</span>
                  {d.unread_count > 0 && <Badge tone="blue">{d.unread_count}</Badge>}
                </div>
                <p className="mt-0.5 truncate text-2xs text-ink-muted">{d.last_message || "(Không có nội dung)"}</p>
              </button>
            ))}
          </div>

          <div className="flex flex-col justify-between space-y-2 md:col-span-7">
            <div className="scroll-thin h-56 space-y-2 overflow-y-auto rounded-md border border-line bg-slate-50/60 p-2.5">
              {loadingMsgs && <p className="text-xs text-ink-muted">Đang tải tin nhắn…</p>}
              {!loadingMsgs && msgs.length === 0 && <p className="text-xs text-ink-muted">Chưa có tin nhắn văn bản trong hội thoại này.</p>}
              {msgs.map((m) => (
                <div key={m.id} className={"rounded-md p-2 text-xs " + (m.outgoing ? "ml-6 bg-brand-50 text-ink" : "mr-6 bg-white border border-line")}>
                  <p className="text-2xs font-semibold text-ink-muted">{m.sender}</p>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              ))}
            </div>

            {selected && (
              <div className="space-y-2">
                <Textarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Nhắn tới ${selected.title}…`} />
                <label className="flex items-center gap-2 text-2xs text-slate-600">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                  <ShieldCheck size={12} className="text-brand" /> Tôi xác nhận gửi tin nhắn này bằng tài khoản Telegram cá nhân của mình
                </label>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs text-ink-muted">{statusMsg}</span>
                  <Button size="sm" disabled={sending || !reply.trim() || !confirmed} onClick={() => void sendReply()}>
                    {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Gửi tin
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
