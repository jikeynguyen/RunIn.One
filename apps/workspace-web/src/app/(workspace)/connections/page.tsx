"use client";

import { useState } from "react";
import { Bot, CheckCircle2, Loader2, Mail, MessageCircle, Plug, Plus, Search, Server, Trash2, Wrench } from "lucide-react";
import {
  api,
  type AdminOAuthApps,
  type AgenticAccount,
  type AgenticBot,
  type AgenticMcpConn,
  type CatalogIntegration,
  type ConnectionItem,
  type IntegrationsOverview,
  type McpToolInfo,
} from "@/lib/api";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ModalKind = null | "mcp" | "imap" | "telegram" | "slack" | "odoo";

const STATUS_BADGE: Record<string, { label: string; tone: "green" | "amber" | "gray" }> = {
  connected: { label: "Đã nối thật", tone: "green" },
  standby_internal_ledger: { label: "Chờ API · đang dùng sổ nội bộ", tone: "amber" },
  paused: { label: "Tạm dừng", tone: "gray" },
};

export default function ConnectionsPage() {
  const { boot } = useSession();
  const canEdit = boot.role === "admin" || boot.role === "ceo";
  const ov = useFetch<IntegrationsOverview>("/integrations/overview");
  const oauthApps = useFetch<AdminOAuthApps>("/admin/oauth-apps");
  const ledger = useFetch<{ connections: ConnectionItem[]; nocobase_online: boolean; agenticos_online: boolean }>("/connections");

  const [tab, setTab] = useState("oauth");
  const [gForm, setGForm] = useState({ client_id: "", client_secret: "" });
  const [mForm, setMForm] = useState({ tenant_id: "common", client_id: "", client_secret: "" });
  const [tgSharedToken, setTgSharedToken] = useState("");
  const [tpForm, setTpForm] = useState({ api_id: "", api_hash: "" });
  const [savingApp, setSavingApp] = useState("");
  const [q, setQ] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [modal, setModal] = useState<ModalKind>(null);
  const [presetCatalog, setPresetCatalog] = useState<CatalogIntegration | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [testingId, setTestingId] = useState("");
  const [toolsDialog, setToolsDialog] = useState<{ name: string; ok: boolean; error?: string | null; tools: McpToolInfo[] } | null>(null);

  const reloadAll = async () => { await Promise.all([ov.reload(), oauthApps.reload(), ledger.reload()]); };

  async function saveGoogleApp() {
    setSavingApp("google"); setErr(""); setMsg("");
    try {
      await api("/admin/oauth-apps/google", { method: "PUT", json: gForm });
      setGForm({ client_id: "", client_secret: "" });
      setMsg("Đã lưu Google OAuth App — nhân viên có thể bấm 'Liên kết với Google' ngay.");
      await reloadAll();
    } catch (e) { setErr(e instanceof Error ? e.message : "Không lưu được Google OAuth"); }
    finally { setSavingApp(""); }
  }

  async function saveMicrosoftApp() {
    setSavingApp("microsoft"); setErr(""); setMsg("");
    try {
      await api("/admin/oauth-apps/microsoft", { method: "PUT", json: mForm });
      setMForm({ tenant_id: "common", client_id: "", client_secret: "" });
      setMsg("Đã lưu Microsoft 365 OAuth App.");
      await reloadAll();
    } catch (e) { setErr(e instanceof Error ? e.message : "Không lưu được Microsoft OAuth"); }
    finally { setSavingApp(""); }
  }

  async function saveSharedTelegram() {
    setSavingApp("telegram"); setErr(""); setMsg("");
    try {
      const res = await api<{ bot_username: string }>("/admin/oauth-apps/telegram", { method: "PUT", json: { bot_token: tgSharedToken } });
      setTgSharedToken("");
      setMsg(`Đã kích hoạt Bot chung @${res.bot_username} — nhân viên chỉ cần quét QR hoặc nhấn Start.`);
      await reloadAll();
    } catch (e) { setErr(e instanceof Error ? e.message : "Không kích hoạt được Bot chung"); }
    finally { setSavingApp(""); }
  }

  async function saveTelegramPersonal() {
    setSavingApp("telegram_personal"); setErr(""); setMsg("");
    try {
      await api("/admin/oauth-apps/telegram-personal", {
        method: "PUT",
        json: { api_id: Number(tpForm.api_id), api_hash: tpForm.api_hash },
      });
      setTpForm({ api_id: "", api_hash: "" });
      setMsg("Đã lưu Telegram Cá nhân (MTProto) — nhân viên có thể quét QR hoặc nhập SĐT ngay.");
      await reloadAll();
    } catch (e) { setErr(e instanceof Error ? e.message : "Không lưu được cấu hình Telegram MTProto"); }
    finally { setSavingApp(""); }
  }

  async function removeOAuthApp(prov: string) {
    await api(`/admin/oauth-apps/${prov}`, { method: "DELETE" });
    setMsg(`Đã gỡ cấu hình ${prov}.`);
    await reloadAll();
  }

  function openCatalogModal(item: CatalogIntegration) {
    setErr("");
    setMsg("");
    setPresetCatalog(item);
    if (item.key === "imap") setModal("imap");
    else if (item.key === "telegram") setModal("telegram");
    else if (item.key === "slack") setModal("slack");
    else if (item.key === "odoo") setModal("odoo");
    else setModal("mcp");
  }

  async function testMcp(conn: AgenticMcpConn) {
    setTestingId(conn.id);
    setErr("");
    try {
      const res = await api<{ ok: boolean; error?: string | null; tools: McpToolInfo[] }>(`/integrations/mcp/${conn.id}/test`, { method: "POST" });
      setToolsDialog({ name: conn.label || conn.name, ...res });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không kiểm tra được MCP server");
    } finally {
      setTestingId("");
    }
  }

  async function removeMcp(conn: AgenticMcpConn) {
    await api(`/integrations/mcp/${conn.id}`, { method: "DELETE" });
    setMsg(`Đã xóa MCP Server "${conn.label || conn.name}".`);
    await reloadAll();
  }

  async function removeAccount(acc: AgenticAccount) {
    await api(`/integrations/accounts/${acc.id}`, { method: "DELETE" });
    setMsg(`Đã ngắt kết nối tài khoản ${acc.email}.`);
    await reloadAll();
  }

  async function toggleBot(bot: AgenticBot) {
    await api(`/integrations/bots/${bot.id}`, { method: "PATCH", json: { active: !bot.is_active } });
    setMsg(`Đã ${bot.is_active ? "tạm dừng" : "kích hoạt"} bot ${bot.name}.`);
    await reloadAll();
  }

  async function removeBot(bot: AgenticBot) {
    await api(`/integrations/bots/${bot.id}`, { method: "DELETE" });
    setMsg(`Đã xóa Telegram Bot "${bot.name}".`);
    await reloadAll();
  }

  async function setLedgerStatus(id: string, status: string) {
    await api(`/connections/${id}`, { method: "PATCH", json: { status } });
    setMsg("Đã cập nhật trạng thái sổ kết nối.");
    await ledger.reload();
  }

  const catalog = (ov.data?.catalog ?? []).filter((c) => {
    if (kindFilter !== "all" && c.kind !== kindFilter) return false;
    return !q.trim() || `${c.name} ${c.category} ${c.description}`.toLowerCase().includes(q.trim().toLowerCase());
  });
  const mcpList = ov.data?.mcp_connections ?? [];
  const accList = ov.data?.connected_accounts ?? [];
  const botList = ov.data?.channel_bots ?? [];

  return (
    <div className="page">
      <div className="mb-3">
        <SubNavBar
          defaultTab="hub"
          tabs={[
            { id: "hub", label: "Trung tâm kết nối" },
            { id: "apps", label: "Ứng dụng nghiệp vụ" },
            { id: "channels", label: "Kênh liên lạc" },
            { id: "storage", label: "Kho lưu trữ" },
            { id: "databases", label: "Cơ sở dữ liệu" },
            { id: "mcp", label: "API & MCP" },
            { id: "sync", label: "Đồng bộ dữ liệu" },
            { id: "normalize", label: "Chuẩn hóa dữ liệu" },
            { id: "security", label: "Bảo mật dữ liệu" },
            { id: "monitor", label: "Giám sát kết nối" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Kết nối, Tích hợp &amp; MCP Server</h1>
          <p className="page-sub">Kết nối trực tiếp IMAP Email, Telegram Bot, Slack, Odoo và các MCP Server tùy chỉnh vào AgenticOS để chạy thử ngay.</p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => { setPresetCatalog(null); setModal("telegram"); }}><MessageCircle size={14} /> Kết nối Telegram</Button>
            <Button variant="outline" onClick={() => { setPresetCatalog(null); setModal("imap"); }}><Mail size={14} /> Kết nối Email IMAP</Button>
            <Button onClick={() => { setPresetCatalog(null); setModal("mcp"); }}><Plus size={14} /> Thêm MCP Server</Button>
          </div>
        )}
      </div>

      {msg && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{msg}</p>}
      {err && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="oauth">Đăng nhập 1 chạm (OAuth &amp; Bot chung)</TabsTrigger>
            <TabsTrigger value="integrations">Tích hợp &amp; MCP Server ({mcpList.length + accList.length})</TabsTrigger>
            <TabsTrigger value="channels">Kênh chat (Telegram &amp; Zalo · {botList.length})</TabsTrigger>
            <TabsTrigger value="ledger">Sổ doanh nghiệp &amp; 3 lõi</TabsTrigger>
          </TabsList>
        </Tabs>
        {ov.data && (
          <Badge tone={ov.data.agenticos_ready ? "green" : "red"}>
            AgenticOS Runtime: {ov.data.agenticos_ready ? "Sẵn sàng" : "Mất kết nối"}
          </Badge>
        )}
      </div>

      {tab === "oauth" && oauthApps.data && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">1. Google OAuth 2.0 (Gmail &amp; Lịch)</p>
              <Badge tone={oauthApps.data.google.configured ? "green" : "amber"}>{oauthApps.data.google.configured ? "Đã bật" : "Chưa cấu hình"}</Badge>
            </div>
            <p className="text-2xs text-ink-muted">Cài 1 lần duy nhất cho cả công ty. Redirect URI trên Google Cloud Console:</p>
            <code className="block break-all rounded bg-slate-100 p-2 text-2xs">{oauthApps.data.google.redirect_uri}</code>
            {canEdit && (
              <div className="space-y-2">
                <Input placeholder={oauthApps.data.google.client_id_hint || "Client ID"} value={gForm.client_id} onChange={(e) => setGForm({ ...gForm, client_id: e.target.value })} />
                <Input type="password" placeholder="Client Secret" value={gForm.client_secret} onChange={(e) => setGForm({ ...gForm, client_secret: e.target.value })} />
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" disabled={savingApp === "google" || !gForm.client_id || !gForm.client_secret} onClick={() => void saveGoogleApp()}>Lưu Google OAuth</Button>
                  {oauthApps.data.google.configured && <Button size="sm" variant="outline" onClick={() => void removeOAuthApp("google")}>Gỡ</Button>}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">2. Telegram Bot chung (QR / Deep-link)</p>
              <Badge tone={oauthApps.data.telegram.configured ? "green" : "amber"}>{oauthApps.data.telegram.configured ? `@${oauthApps.data.telegram.bot_username}` : "Chưa cấu hình"}</Badge>
            </div>
            <p className="text-2xs text-ink-muted">Admin gắn 1 Bot duy nhất cho đơn vị. Nhân viên chỉ quét mã QR hoặc bấm Start để dùng đúng quyền của mình.</p>
            <code className="block break-all rounded bg-slate-100 p-2 text-2xs">{oauthApps.data.telegram.webhook_url}</code>
            {canEdit && (
              <div className="space-y-2">
                <Input type="password" placeholder="Bot Token từ @BotFather" value={tgSharedToken} onChange={(e) => setTgSharedToken(e.target.value)} />
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" disabled={savingApp === "telegram" || tgSharedToken.length < 15} onClick={() => void saveSharedTelegram()}>Kích hoạt Bot chung</Button>
                  {oauthApps.data.telegram.configured && <Button size="sm" variant="outline" onClick={() => void removeOAuthApp("telegram")}>Gỡ</Button>}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">3. Microsoft 365 OAuth (Outlook)</p>
              <Badge tone={oauthApps.data.microsoft.configured ? "green" : "amber"}>{oauthApps.data.microsoft.configured ? "Đã bật" : "Chưa cấu hình"}</Badge>
            </div>
            <p className="text-2xs text-ink-muted">Redirect URI trên Azure Entra ID:</p>
            <code className="block break-all rounded bg-slate-100 p-2 text-2xs">{oauthApps.data.microsoft.redirect_uri}</code>
            {canEdit && (
              <div className="space-y-2">
                <Input placeholder="Tenant ID (hoặc common)" value={mForm.tenant_id} onChange={(e) => setMForm({ ...mForm, tenant_id: e.target.value })} />
                <Input placeholder={oauthApps.data.microsoft.client_id_hint || "Client ID"} value={mForm.client_id} onChange={(e) => setMForm({ ...mForm, client_id: e.target.value })} />
                <Input type="password" placeholder="Client Secret" value={mForm.client_secret} onChange={(e) => setMForm({ ...mForm, client_secret: e.target.value })} />
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" disabled={savingApp === "microsoft" || !mForm.client_id || !mForm.client_secret} onClick={() => void saveMicrosoftApp()}>Lưu Microsoft OAuth</Button>
                  {oauthApps.data.microsoft.configured && <Button size="sm" variant="outline" onClick={() => void removeOAuthApp("microsoft")}>Gỡ</Button>}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">4. Telegram Cá nhân (MTProto · Đọc &amp; Nhắn tin trực tiếp)</p>
              <Badge tone={oauthApps.data.telegram_personal?.configured ? "green" : "amber"}>
                {oauthApps.data.telegram_personal?.configured ? `API ID: ${oauthApps.data.telegram_personal.api_id_hint}` : "Chưa cấu hình"}
              </Badge>
            </div>
            <p className="text-2xs text-ink-muted">
              Admin lấy 1 lần duy nhất tại <code className="rounded bg-slate-100 px-1">https://my.telegram.org/apps</code>. Sau đó mọi nhân viên chỉ cần quét QR (hoặc nhập SĐT + OTP) để đọc hội thoại cá nhân ngay trên RunIn.One.
            </p>
            {canEdit && (
              <div className="space-y-2">
                <Input placeholder={oauthApps.data.telegram_personal?.api_id_hint || "API ID (ví dụ: 24681012)"} value={tpForm.api_id} onChange={(e) => setTpForm({ ...tpForm, api_id: e.target.value })} />
                <Input type="password" placeholder="API Hash (32 ký tự)" value={tpForm.api_hash} onChange={(e) => setTpForm({ ...tpForm, api_hash: e.target.value })} />
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" disabled={savingApp === "telegram_personal" || !tpForm.api_id || tpForm.api_hash.length < 16} onClick={() => void saveTelegramPersonal()}>Lưu cấu hình MTProto</Button>
                  {oauthApps.data.telegram_personal?.configured && <Button size="sm" variant="outline" onClick={() => void removeOAuthApp("telegram-personal")}>Gỡ</Button>}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "integrations" && (
        <div className="mt-4 space-y-5">
          {(mcpList.length > 0 || accList.length > 0) && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Đang kết nối trên AgenticOS</h2>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {accList.map((a) => (
                  <Card key={a.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Badge tone="blue">{a.provider.toUpperCase()}</Badge>
                          <Badge tone={a.needs_reconnect ? "amber" : "green"}>{a.needs_reconnect ? "Cần nối lại" : "Đã kết nối"}</Badge>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold">{a.label || a.email}</p>
                        <p className="truncate text-xs text-ink-muted">{a.email}</p>
                      </div>
                      {canEdit && (
                        <Button size="sm" variant="ghost" onClick={() => void removeAccount(a)} aria-label={`Ngắt ${a.email}`}>
                          <Trash2 size={14} className="text-slate-400 hover:text-red-600" />
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}

                {mcpList.map((m) => (
                  <Card key={m.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Badge tone="blue">MCP</Badge>
                          <Badge tone={m.last_status === "ok" ? "green" : "gray"}>{m.last_status === "ok" ? "Hoạt động" : "Đã lưu"}</Badge>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold">{m.label || m.name}</p>
                        <p className="truncate text-xs text-ink-muted">{m.url}</p>
                      </div>
                      {canEdit && (
                        <Button size="sm" variant="ghost" onClick={() => void removeMcp(m)} aria-label={`Xóa ${m.name}`}>
                          <Trash2 size={14} className="text-slate-400 hover:text-red-600" />
                        </Button>
                      )}
                    </div>
                    <div className="flex justify-end">
                      <Button size="sm" variant="outline" disabled={testingId === m.id} onClick={() => void testMcp(m)}>
                        {testingId === m.id ? <Loader2 size={12} className="animate-spin" /> : <Wrench size={12} />} Kiểm tra &amp; Tải Tools
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative w-full sm:max-w-xs">
                <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tích hợp (IMAP, Telegram, GitHub…)" className="pl-8" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[["all", "Tất cả"], ["builtin", "Tích hợp sẵn"], ["channel", "Kênh chat"], ["mcp", "MCP Server"]].map(([k, lbl]) => (
                  <Button key={k} size="sm" variant={kindFilter === k ? "soft" : "outline"} onClick={() => setKindFilter(k)}>{lbl}</Button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {catalog.map((c) => {
                const isOAuthOnly = c.key === "google" || c.key === "microsoft";
                return (
                  <Card key={c.key} className="flex flex-col justify-between p-4 space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand-50 text-brand">
                            {c.key === "imap" ? <Mail size={16} /> : c.key === "telegram" ? <MessageCircle size={16} /> : <Server size={16} />}
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{c.name}</p>
                            <p className="text-2xs text-ink-muted">{c.category}</p>
                          </div>
                        </div>
                        <Badge tone={c.kind === "mcp" ? "blue" : "gray"}>{c.badge}</Badge>
                      </div>
                      <p className="text-xs text-slate-600">{c.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      {isOAuthOnly ? (
                        <span className="text-2xs text-ink-muted">Dùng IMAP Email hoặc cấu hình OAuth Client</span>
                      ) : (
                        <span className="text-2xs text-ink-muted">Sẵn sàng trên AgenticOS</span>
                      )}
                      {canEdit && !isOAuthOnly && (
                        <Button size="sm" variant="outline" onClick={() => openCatalogModal(c)}>
                          <Plug size={12} /> Kết nối
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "channels" && (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Bot Telegram đang chạy (AgenticOS Polling)</h2>
            {canEdit && <Button size="sm" onClick={() => setModal("telegram")}><Plus size={13} /> Kết nối Telegram Bot</Button>}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {botList.length === 0 && (
              <Card className="p-5 text-xs text-ink-muted">Chưa có Telegram Bot nào. Nhấn &ldquo;Kết nối Telegram Bot&rdquo; và dán token từ @BotFather để test chat trực tiếp với Agent.</Card>
            )}
            {botList.map((b) => (
              <Card key={b.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-md bg-brand-50 text-brand"><Bot size={18} /></span>
                    <div>
                      <p className="text-sm font-semibold">{b.name}</p>
                      <p className="text-xs text-ink-muted">{b.platform.toUpperCase()} · {b.webhook_mode ? "Webhook" : "Polling trực tiếp"}</p>
                    </div>
                  </div>
                  <Badge tone={b.is_active ? "green" : "gray"}>{b.is_active ? "Đang chạy" : "Tạm dừng"}</Badge>
                </div>
                {canEdit && (
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => void toggleBot(b)}>{b.is_active ? "Tạm dừng" : "Kích hoạt"}</Button>
                    <Button size="sm" variant="ghost" onClick={() => void removeBot(b)} aria-label={`Xóa ${b.name}`}><Trash2 size={14} className="text-slate-400 hover:text-red-600" /></Button>
                  </div>
                )}
              </Card>
            ))}
          </div>

          <Card className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Zalo OA &amp; Listening đa kênh (RunIn.One)</p>
              <Badge tone="green"><CheckCircle2 size={11} /> Đang mở webhook</Badge>
            </div>
            <p className="text-xs text-ink-muted">Endpoint tiếp nhận: <code className="rounded bg-slate-100 px-1.5 py-0.5">/api/v1/listening/webhook</code> — hỗ trợ duyệt trước khi gửi (ZAL-09) và Tiếp quản (ZAL-10).</p>
          </Card>
        </div>
      )}

      {tab === "ledger" && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(ledger.data?.connections ?? []).map((c) => {
            const st = STATUS_BADGE[c.status] ?? STATUS_BADGE.standby_internal_ledger;
            return (
              <Card key={c.id} className="p-4 space-y-2.5">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand"><Plug size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-ink-muted">{c.category} · {c.endpoint}</p>
                  </div>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </div>
                <p className="text-xs text-slate-600">{c.note}</p>
                {canEdit && (
                  <div className="flex justify-end gap-2 pt-1">
                    {c.status !== "paused" ? (
                      <Button size="sm" variant="outline" onClick={() => void setLedgerStatus(c.id, "paused")}>Tạm dừng</Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => void setLedgerStatus(c.id, "standby_internal_ledger")}>Dùng sổ nội bộ</Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {modal === "imap" && (
        <ImapDialog onClose={() => setModal(null)} onDone={async (m) => { setModal(null); setMsg(m); await reloadAll(); }} />
      )}
      {modal === "telegram" && (
        <TelegramDialog agents={ov.data?.agents ?? []} onClose={() => setModal(null)} onDone={async (m) => { setModal(null); setMsg(m); await reloadAll(); }} />
      )}
      {modal === "mcp" && (
        <McpDialog preset={presetCatalog} onClose={() => setModal(null)} onDone={async (m) => { setModal(null); setMsg(m); await reloadAll(); }} />
      )}
      {modal === "slack" && (
        <SlackDialog onClose={() => setModal(null)} onDone={async (m) => { setModal(null); setMsg(m); await reloadAll(); }} />
      )}
      {modal === "odoo" && (
        <OdooDialog onClose={() => setModal(null)} onDone={async (m) => { setModal(null); setMsg(m); await reloadAll(); }} />
      )}

      {toolsDialog && (
        <Dialog open onOpenChange={(v) => !v && setToolsDialog(null)}>
          <DialogContent title={`Kiểm tra MCP: ${toolsDialog.name}`} description={toolsDialog.ok ? `Tìm thấy ${toolsDialog.tools.length} công cụ.` : "Không kết nối được tới MCP Server."}>
            {toolsDialog.error && <p className="rounded-md bg-red-50 p-3 text-xs text-red-700">{toolsDialog.error}</p>}
            <div className="scroll-thin max-h-72 space-y-2 overflow-y-auto">
              {toolsDialog.tools.map((t) => (
                <div key={t.name} className="rounded-md border border-line p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{t.name}</span>
                    <Badge tone={t.read_only ? "green" : "amber"}>{t.read_only ? "Chỉ đọc" : "Có ghi"}</Badge>
                  </div>
                  <p className="mt-1 text-ink-muted">{t.description || "Không có mô tả."}</p>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ImapDialog({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => Promise<void> }) {
  const [f, setF] = useState({ host: "imap.gmail.com", port: 993, username: "", password: "", folder: "INBOX", label: "", sync_sample: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setBusy(true); setErr("");
    try {
      const res = await api<{ synced_messages: number }>("/integrations/imap", { method: "POST", json: f });
      await onDone(`Đã kết nối Email IMAP ${f.username} (đồng bộ ${res.synced_messages} thư vào Hộp thư).`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không kết nối được IMAP");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Kết nối Email IMAP" description="Dùng App Password (Gmail / Google Workspace / Outlook) để đọc hộp thư an toàn qua TLS.">
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2"><Label htmlFor="im-h">IMAP Host</Label><Input id="im-h" value={f.host} onChange={(e) => setF({ ...f, host: e.target.value })} /></div>
            <div><Label htmlFor="im-p">Port</Label><Input id="im-p" type="number" value={f.port} onChange={(e) => setF({ ...f, port: Number(e.target.value) })} /></div>
          </div>
          <div><Label htmlFor="im-u">Email đăng nhập</Label><Input id="im-u" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} placeholder="name@company.com" /></div>
          <div><Label htmlFor="im-pw">App Password</Label><Input id="im-pw" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="16 ký tự App Password" /></div>
          <div><Label htmlFor="im-lb">Nhãn hiển thị (tùy chọn)</Label><Input id="im-lb" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Email Kinh doanh" /></div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={f.sync_sample} onChange={(e) => setF({ ...f, sync_sample: e.target.checked })} />
            Đồng bộ thử 5 thư mới nhất vào mục Hộp thư
          </label>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || !f.username || !f.password} onClick={() => void save()}>{busy && <Loader2 size={13} className="animate-spin" />} Lưu &amp; Kết nối</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TelegramDialog({ agents, onClose, onDone }: { agents: { agent_key: string; name: string }[]; onClose: () => void; onDone: (msg: string) => Promise<void> }) {
  const [f, setF] = useState({ name: "RunIn Bot", token: "", agent_key: agents[0]?.agent_key || "sales_zalo" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setBusy(true); setErr("");
    try {
      await api("/integrations/telegram", { method: "POST", json: f });
      await onDone(`Đã kích hoạt Telegram Bot "${f.name}" ở chế độ Polling.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không kết nối được Telegram Bot");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Kết nối Telegram Bot" description="Tạo bot qua @BotFather trên Telegram, dán Token vào đây để Agent phản hồi ngay lập tức.">
        <div className="space-y-3">
          <div><Label htmlFor="tg-n">Tên hiển thị Bot</Label><Input id="tg-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label htmlFor="tg-t">Bot Token (@BotFather)</Label><Input id="tg-t" type="password" value={f.token} onChange={(e) => setF({ ...f, token: e.target.value })} placeholder="123456789:ABCdef..." /></div>
          <div>
            <Label htmlFor="tg-a">Gắn Agent xử lý tin nhắn</Label>
            <Select id="tg-a" value={f.agent_key} onChange={(e) => setF({ ...f, agent_key: e.target.value })}>
              {agents.map((a) => <option key={a.agent_key} value={a.agent_key}>{a.name}</option>)}
            </Select>
          </div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || f.token.trim().length < 10} onClick={() => void save()}>{busy && <Loader2 size={13} className="animate-spin" />} Kích hoạt Bot</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function McpDialog({ preset, onClose, onDone }: { preset: CatalogIntegration | null; onClose: () => void; onDone: (msg: string) => Promise<void> }) {
  const [f, setF] = useState({ name: preset?.key || "", label: preset?.name || "", url: "", auth_token: "", catalog_key: preset?.key || "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setBusy(true); setErr("");
    try {
      await api("/integrations/mcp", { method: "POST", json: f });
      await onDone(`Đã thêm MCP Server "${f.label || f.name}". Nhấn "Kiểm tra & Tải Tools" để xác nhận.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thêm được MCP Server");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={preset ? `Kết nối MCP: ${preset.name}` : "Thêm MCP Server tùy chỉnh"} description="Hỗ trợ Streamable HTTP / SSE MCP Server (chữ thường không dấu cho slug).">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="mc-s">Slug định danh</Label><Input id="mc-s" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="github-mcp" /></div>
            <div><Label htmlFor="mc-l">Tên hiển thị</Label><Input id="mc-l" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="GitHub" /></div>
          </div>
          <div><Label htmlFor="mc-u">URL MCP Server</Label><Input id="mc-u" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://mcp.example.com/mcp" /></div>
          <div><Label htmlFor="mc-t">Bearer Token (nếu có)</Label><Input id="mc-t" type="password" value={f.auth_token} onChange={(e) => setF({ ...f, auth_token: e.target.value })} /></div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || !f.name || !f.url} onClick={() => void save()}>{busy && <Loader2 size={13} className="animate-spin" />} Lưu MCP Server</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SlackDialog({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => Promise<void> }) {
  const [f, setF] = useState({ token: "", label: "Slack Workspace", write: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save() {
    setBusy(true); setErr("");
    try {
      await api("/integrations/slack", { method: "POST", json: f });
      await onDone("Đã kết nối Slack Token vào AgenticOS.");
    } catch (e) { setErr(e instanceof Error ? e.message : "Không kết nối được Slack"); setBusy(false); }
  }
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Kết nối Slack" description="Dán xoxb- hoặc xoxp- token của Slack Workspace.">
        <div className="space-y-3">
          <div><Label htmlFor="sl-l">Tên kết nối</Label><Input id="sl-l" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></div>
          <div><Label htmlFor="sl-t">Slack Token</Label><Input id="sl-t" type="password" value={f.token} onChange={(e) => setF({ ...f, token: e.target.value })} placeholder="xoxb-..." /></div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Hủy</Button><Button disabled={busy || f.token.length < 10} onClick={() => void save()}>Lưu kết nối</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function OdooDialog({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => Promise<void> }) {
  const [f, setF] = useState({ origin: "https://", database: "", api_key: "", label: "Odoo ERP", write: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save() {
    setBusy(true); setErr("");
    try {
      await api("/integrations/odoo", { method: "POST", json: f });
      await onDone("Đã kết nối Odoo ERP vào AgenticOS.");
    } catch (e) { setErr(e instanceof Error ? e.message : "Không kết nối được Odoo"); setBusy(false); }
  }
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Kết nối Odoo 19+ ERP" description="Nhập HTTPS origin, tên database và JSON-2 API Key.">
        <div className="space-y-3">
          <div><Label htmlFor="od-o">Odoo HTTPS Origin</Label><Input id="od-o" value={f.origin} onChange={(e) => setF({ ...f, origin: e.target.value })} /></div>
          <div><Label htmlFor="od-d">Database</Label><Input id="od-d" value={f.database} onChange={(e) => setF({ ...f, database: e.target.value })} /></div>
          <div><Label htmlFor="od-k">API Key</Label><Input id="od-k" type="password" value={f.api_key} onChange={(e) => setF({ ...f, api_key: e.target.value })} /></div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Hủy</Button><Button disabled={busy || !f.database || !f.api_key} onClick={() => void save()}>Lưu kết nối</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
