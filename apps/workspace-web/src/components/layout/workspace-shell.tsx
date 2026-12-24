"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as D from "@radix-ui/react-dialog";
import {
  Bell, Bot, ChevronDown, ChevronsLeft, ChevronsRight, ChevronsUpDown,
  Command, Compass, Folder, LogOut, Menu, MessagesSquare, Search, Settings, SlidersHorizontal, SquarePen,
} from "lucide-react";
import { api, type MenuItem, type NavPreferences } from "@/lib/api";
import { useSession } from "@/lib/session";
import { ROLE_LABEL, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommandPalette } from "@/components/ui/command-palette";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";
import { Tooltip, TooltipProvider } from "@/components/ui/tabs";
import { AppIcon } from "./icons";
import { QuickAssistSheet } from "./quick-assist-sheet";
import { ChatStreamSheet } from "./chat-stream-sheet";
import { MenuCustomizeDialog } from "./menu-customize-dialog";

const EMPTY_PREFS: NavPreferences = { pins: [], hidden: [], closed_groups: [], pinned_agents: [] };

function Brand({ collapsed, onSearch, onToggleCollapse }: { collapsed: boolean; onSearch: () => void; onToggleCollapse: () => void }) {
  return (
    <div className={cn("flex h-12 shrink-0 items-center justify-between border-b border-line px-3", collapsed && "justify-center px-0")}>
      <Link href="/today" className="flex items-center gap-2 min-w-0">
        <Image src="/logo-icon.jpg" alt="RunIn.One" width={26} height={26} className="rounded-md shrink-0" priority />
        {!collapsed && <span className="truncate text-sm font-semibold text-ink">RunIn.One</span>}
      </Link>
      {!collapsed && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onSearch}
            className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
            aria-label="Tìm nhanh"
          >
            <Search size={14} />
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
            aria-label="Thu gọn thanh bên"
          >
            <ChevronsLeft size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function NavLink({ it, collapsed, active, nested, onNavigate }: { it: MenuItem; collapsed: boolean; active: boolean; nested?: boolean; onNavigate?: () => void }) {
  const link = (
    <Link
      href={it.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
        nested && !collapsed && "pl-2.5",
        collapsed && "justify-center px-0",
        active
          ? "bg-brand-100/90 font-semibold text-brand-700 shadow-nav-active"
          : "text-ink/85 hover:bg-surface-hover/80 hover:text-ink-strong",
      )}
    >
      <AppIcon name={it.icon} size={15} className={cn("shrink-0", active ? "text-brand-600" : "text-ink-muted")} />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{it.label}</span>}
      {it.badge ? (
        collapsed ? (
          <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-gold" />
        ) : (
          <Badge tone={it.key === "approvals" || it.href.includes("approvals") ? "amber" : "blue"}>{it.badge}</Badge>
        )
      ) : null}
    </Link>
  );
  return collapsed ? <Tooltip label={it.label}>{link}</Tooltip> : link;
}

function NavListInner({
  collapsed,
  prefs,
  onToggleGroup,
  onNavigate,
}: {
  collapsed: boolean;
  prefs: NavPreferences;
  onToggleGroup: (title: string) => void;
  onNavigate?: () => void;
}) {
  const { boot } = useSession();
  const path = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "";
  const currentView = searchParams.get("view") || "";
  const currentSuite = searchParams.get("suite") || "";
  const currentAgent = searchParams.get("agent") || "";
  const hiddenSet = new Set(prefs.hidden);
  const pinSet = new Set(prefs.pins);
  const closedSet = new Set(prefs.closed_groups);
  const allItems = boot.menu.flatMap((g) => [...g.items, ...(g.subgroups ?? []).flatMap((s) => s.items)]);
  const byKey = new Map(allItems.map((i) => [i.key, i]));
  const pinnedItems = prefs.pins.map((k) => byKey.get(k)).filter((x): x is MenuItem => Boolean(x && !hiddenSet.has(x.key)));
  const pinnedAgents = (boot.agents_brief ?? []).filter((a) => (prefs.pinned_agents || []).includes(a.agent_key));
  const pinnedProjects = boot.pinned_projects ?? [];

  function isActive(href: string) {
    const [base, qs] = href.split("?");
    if (qs) {
      const sp = new URLSearchParams(qs);
      const t = sp.get("tab");
      const v = sp.get("view");
      const su = sp.get("suite");
      const ag = sp.get("agent");
      if (v) return path === base && (currentView === v || (!currentView && v === "dm"));
      if (su && t) return path === base && currentSuite === su && currentTab === t;
      if (t) return path === base && (currentTab === t || (!currentTab && (t === "overview" || t === "list" || t === "plans")));
      if (ag) return path === base && currentAgent === ag;
    }
    return path === base || path.startsWith(base + "/");
  }

  function renderGroup(
    title: string,
    items: MenuItem[],
    collapsible: boolean,
    opts?: { icon?: string; badge?: number | null; subgroups?: { title: string; items: MenuItem[] }[] },
  ) {
    const hasSub = Boolean(opts?.subgroups?.length);
    if (items.length === 0 && !hasSub) return null;
    const isClosed = collapsible && closedSet.has(title);
    return (
      <div key={title} className="mb-1">
        {!collapsed ? (
          collapsible ? (
            <button
              type="button"
              onClick={() => onToggleGroup(title)}
              aria-expanded={!isClosed}
              className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {opts?.icon && <AppIcon name={opts.icon} size={14} className="shrink-0 text-slate-500" />}
              <span className="min-w-0 flex-1 truncate text-left">{title}</span>
              {opts?.badge ? <Badge tone="blue">{opts.badge}</Badge> : null}
              <ChevronDown size={13} className={cn("shrink-0 text-slate-400 transition-transform", isClosed && "-rotate-90")} />
            </button>
          ) : null
        ) : (
          <div className="mx-2 mb-1 border-t border-line first:hidden" />
        )}
        {(!isClosed || collapsed) && (
          <div className={cn(collapsible && !collapsed && "ml-2.5 border-l border-line pl-1.5 mt-0.5 space-y-0.5")}>
            {items.map((it) => (
              <NavLink key={it.key} it={it} collapsed={collapsed} nested={collapsible} active={isActive(it.href)} onNavigate={onNavigate} />
            ))}
            {!collapsed && opts?.subgroups?.map((sg) => {
              const sgClosed = closedSet.has(sg.title);
              return (
                <div key={sg.title} className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => onToggleGroup(sg.title)}
                    aria-expanded={!sgClosed}
                    className="flex h-7 w-full items-center justify-between rounded-md px-2 text-[11px] font-semibold text-brand-700 hover:bg-brand-50/60"
                  >
                    <span className="truncate">{sg.title}</span>
                    <ChevronDown size={12} className={cn("shrink-0 transition-transform", sgClosed && "-rotate-90")} />
                  </button>
                  {!sgClosed && (
                    <div className="ml-2 border-l border-brand-100 pl-1.5 space-y-0.5">
                      {sg.items.map((it) => (
                        <NavLink key={it.key} it={it} collapsed={false} nested active={isActive(it.href)} onNavigate={onNavigate} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <nav className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Điều hướng chính">
      {boot.menu[0] && renderGroup(boot.menu[0].title, boot.menu[0].items.filter((i) => !hiddenSet.has(i.key)), false)}
      {renderGroup("Đã ghim", pinnedItems, true)}
      {!collapsed && pinnedProjects.length > 0 && (
        <div className="mb-2">
          <button
            type="button"
            onClick={() => onToggleGroup("Dự án ghim")}
            aria-expanded={!closedSet.has("Dự án ghim")}
            className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <span>Dự án ghim</span>
            <ChevronDown size={14} className={cn("text-slate-400 transition-transform", closedSet.has("Dự án ghim") && "-rotate-90")} />
          </button>
          {!closedSet.has("Dự án ghim") && (
            <div className="ml-2.5 border-l border-line pl-1.5 mt-0.5 space-y-0.5">
              {pinnedProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects?code=${p.code}`}
                  onClick={onNavigate}
                  className="flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  <Folder size={14} className="shrink-0 text-brand" />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      {boot.menu.slice(1).map((g) => renderGroup(
        g.title,
        g.items.filter((i) => !hiddenSet.has(i.key) && !pinSet.has(i.key)),
        true,
        { icon: g.icon, badge: g.badge, subgroups: g.subgroups },
      ))}
      {!collapsed && pinnedAgents.length > 0 && (
        <div className="mb-2">
          <button
            type="button"
            onClick={() => onToggleGroup("Agent đã ghim")}
            aria-expanded={!closedSet.has("Agent đã ghim")}
            className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <span>Agent đã ghim</span>
            <ChevronDown size={14} className={cn("text-slate-400 transition-transform", closedSet.has("Agent đã ghim") && "-rotate-90")} />
          </button>
          {!closedSet.has("Agent đã ghim") && (
            <div className="ml-2.5 border-l border-line pl-1.5 mt-0.5 space-y-0.5">
              {pinnedAgents.map((a) => (
                <Link
                  key={a.agent_key}
                  href={`/chat?agent=${a.agent_key}`}
                  onClick={onNavigate}
                  className="flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  <Bot size={14} className="shrink-0 text-brand" />
                  <span className="min-w-0 flex-1 truncate">{a.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </nav>
  );
}

function NavList(props: { collapsed: boolean; prefs: NavPreferences; onToggleGroup: (title: string) => void; onNavigate?: () => void }) {
  return (
    <Suspense fallback={<div className="flex-1 p-3 text-xs text-ink-muted">Đang tải menu…</div>}>
      <NavListInner {...props} />
    </Suspense>
  );
}

function HeaderTitleInner({ flat, path, fallback }: { flat: MenuItem[]; path: string; fallback: string }) {
  const sp = useSearchParams();
  const tab = sp.get("tab") || "";
  const view = sp.get("view") || "";
  const suite = sp.get("suite") || "";
  const agent = sp.get("agent") || "";
  const matched = flat.find((it) => {
    const [base, qs] = it.href.split("?");
    if (base !== path || !qs) return false;
    const qp = new URLSearchParams(qs);
    if (suite && qp.get("suite") === suite && (!tab || qp.get("tab") === tab)) return true;
    if (tab && !suite && qp.get("tab") === tab && !qp.get("suite")) return true;
    if (view && qp.get("view") === view) return true;
    if (agent && qp.get("agent") === agent) return true;
    return false;
  });
  const label = matched?.label ?? fallback;
  return <span className="hidden truncate text-sm font-semibold text-ink md:inline">{label}</span>;
}

function HeaderTitle(props: { flat: MenuItem[]; path: string; fallback: string }) {
  return (
    <Suspense fallback={<span className="hidden truncate text-sm font-semibold text-ink md:inline">{props.fallback}</span>}>
      <HeaderTitleInner {...props} />
    </Suspense>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { me, boot, refresh, logout, switchOrg } = useSession();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(() => (typeof window !== "undefined" && localStorage.getItem("runin.sidebar") === "1"));
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  const [assistOpen, setAssistOpen] = useState(false);
  const [streamOpen, setStreamOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [prefsOverride, setPrefsOverride] = useState<NavPreferences | null>(null);
  const path = usePathname();
  const flat = useMemo(
    () => boot.menu.flatMap((g) => [...g.items, ...(g.subgroups ?? []).flatMap((s) => s.items)]),
    [boot.menu],
  );
  const prefs = prefsOverride ?? boot.nav_preferences ?? EMPTY_PREFS;
  const currentItem = flat.find((i) => path === i.href.split("?")[0] || path.startsWith(i.href.split("?")[0] + "/"));
  const pageTitle = currentItem?.label ?? "Không gian làm việc";
  const notifCount = (boot.summary?.pending_approvals ?? 0) + (boot.summary?.inbox_unread ?? 0) + (boot.summary?.listening_waiting ?? 0);
  const initials = me.user.full_name.split(" ").filter(Boolean).slice(-2).map((w) => w[0]?.toUpperCase() || "").join("") || "U";

  useEffect(() => { localStorage.setItem("runin.sidebar", collapsed ? "1" : "0"); }, [collapsed]);
  useEffect(() => { setMobile(false); }, [path]);
  useEffect(() => { setPrefsOverride(null); }, [boot.nav_preferences]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        router.push("/chat");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  async function savePrefs(next: NavPreferences) {
    setPrefsOverride(next);
    await api("/nav-preferences", { method: "PUT", json: next });
    await refresh();
  }

  function toggleGroup(title: string) {
    const has = prefs.closed_groups.includes(title);
    const closed_groups = has ? prefs.closed_groups.filter((t) => t !== title) : [...prefs.closed_groups, title];
    void savePrefs({ ...prefs, closed_groups });
  }

  return (
    <TooltipProvider>
      <div className="flex h-dvh overflow-hidden bg-white">
        <aside className={cn("hidden shrink-0 flex-col border-r border-line bg-sidebar transition-[width] duration-200 lg:flex", collapsed ? "w-16" : "w-[258px]")}>
          <Brand collapsed={collapsed} onSearch={() => setCmd(true)} onToggleCollapse={() => setCollapsed((v) => !v)} />

          {!collapsed ? (
            <div className="space-y-2 border-b border-line px-2.5 py-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-50 text-xs font-semibold text-brand">
                  {me.organization.name[0]?.toUpperCase() || "T"}
                </span>
                {me.organizations.length > 1 ? (
                  <select
                    aria-label="Đổi tổ chức"
                    value={me.organization.id}
                    onChange={(e) => void switchOrg(Number(e.target.value))}
                    className="h-7 min-w-0 flex-1 rounded bg-transparent text-xs font-medium text-ink outline-none"
                  >
                    {me.organizations.map((o) => <option key={o.organization_id} value={o.organization_id}>{o.name}</option>)}
                  </select>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">{me.organization.name}</span>
                )}
              </div>
              <Link
                href="/chat"
                className="flex h-9 items-center justify-between rounded-lg border border-brand-200 bg-white px-2.5 text-xs font-medium text-brand shadow-2xs hover:bg-brand-50"
              >
                <span className="flex items-center gap-2"><SquarePen size={14} /> Trò chuyện mới</span>
                <kbd className="text-[10px] text-slate-400">⇧⌘O</kbd>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5 border-b border-line py-2">
              <Tooltip label="Mở rộng thanh bên">
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
                  aria-label="Mở rộng thanh bên"
                >
                  <ChevronsRight size={16} />
                </button>
              </Tooltip>
              <Tooltip label="Trò chuyện mới (⇧⌘O)">
                <Link href="/chat" className="grid h-8 w-8 place-items-center rounded-md border border-brand-200 bg-white text-brand hover:bg-brand-50">
                  <SquarePen size={15} />
                </Link>
              </Tooltip>
            </div>
          )}

          <NavList collapsed={collapsed} prefs={prefs} onToggleGroup={toggleGroup} />

          <div className="border-t border-line p-2 space-y-1.5">
            {!collapsed ? (
              <>
                <div className="flex items-center justify-between gap-1 px-1">
                  <button
                    type="button"
                    onClick={() => setExploreOpen(true)}
                    className="flex h-8 flex-1 items-center gap-2 rounded-md px-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Compass size={15} /> Khám phá
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(true)}
                    className="relative grid h-8 w-8 place-items-center rounded-md text-slate-600 hover:bg-slate-100"
                    aria-label="Thông báo"
                  >
                    <Bell size={15} />
                    {notifCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] h-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
                        {notifCount > 99 ? "99+" : notifCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomizeOpen(true)}
                    className="grid h-8 w-8 place-items-center rounded-md text-slate-600 hover:bg-slate-100"
                    aria-label="Tùy chỉnh menu"
                  >
                    <Settings size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-slate-100"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#d7efee] text-[11px] font-semibold text-[#175c57] ring-1 ring-black/5">{initials}</span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-xs font-medium text-ink">{me.user.full_name}</p>
                    <p className="truncate text-[10px] text-ink-muted">{ROLE_LABEL[boot.role]}</p>
                  </div>
                  <ChevronsUpDown size={13} className="shrink-0 text-slate-400" />
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-1">
                <Tooltip label="Khám phá">
                  <button type="button" onClick={() => setExploreOpen(true)} className="grid h-8 w-8 place-items-center rounded-md text-slate-600 hover:bg-slate-100">
                    <Compass size={15} />
                  </button>
                </Tooltip>
                <Tooltip label="Tài khoản">
                  <button type="button" onClick={() => setAccountOpen(true)} className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-800">
                    {initials}
                  </button>
                </Tooltip>
              </div>
            )}
          </div>
        </aside>

        <D.Root open={mobile} onOpenChange={setMobile}>
          <SheetContent side="left" title="Menu" className="bg-sidebar lg:hidden">
            <Brand collapsed={false} onSearch={() => { setMobile(false); setCmd(true); }} onToggleCollapse={() => setMobile(false)} />
            <div className="border-b border-line px-3 py-2">
              <Link href="/chat" onClick={() => setMobile(false)} className="flex h-9 items-center justify-between rounded-lg border border-brand-200 bg-white px-2.5 text-xs font-medium text-brand">
                <span className="flex items-center gap-2"><SquarePen size={14} /> Trò chuyện mới</span>
                <kbd className="text-[10px] text-slate-400">⇧⌘O</kbd>
              </Link>
            </div>
            <NavList collapsed={false} prefs={prefs} onToggleGroup={toggleGroup} onNavigate={() => setMobile(false)} />
            <div className="flex gap-1.5 border-t border-line p-2">
              <Button size="sm" variant="soft" className="flex-1" onClick={() => { setMobile(false); setExploreOpen(true); }}><Compass size={14} /> Khám phá</Button>
              <Button size="sm" variant="outline" onClick={() => { setMobile(false); setCustomizeOpen(true); }} aria-label="Tùy chỉnh menu"><SlidersHorizontal size={14} /></Button>
            </div>
          </SheetContent>
        </D.Root>

        <div className="flex min-w-0 flex-1 flex-col bg-surface-page">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white/90 px-3 backdrop-blur-md sm:px-5">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobile(true)} aria-label="Mở menu"><Menu size={18} /></Button>
            <Tooltip label="Mở ngăn Trò chuyện & Agent" side="bottom">
              <Button variant="ghost" size="icon" onClick={() => setStreamOpen(true)} aria-label="Mở ngăn Trò chuyện và Agent">
                <MessagesSquare size={17} />
              </Button>
            </Tooltip>
            <HeaderTitle flat={flat} path={path} fallback={pageTitle} />
            <button
              onClick={() => setCmd(true)}
              className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface-page/90 px-3 text-left text-xs text-ink-muted shadow-2xs transition-colors hover:border-line-strong hover:bg-white sm:ml-2 sm:max-w-xs"
            >
              <Command size={14} /> <span className="truncate">Tìm chức năng…</span>
              <kbd className="ml-auto hidden rounded border border-line bg-white px-1.5 py-0.5 text-2xs text-ink-subtle sm:inline">⌘K</kbd>
            </button>
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <Link href="/settings/connections" className="hidden rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-2xs transition-colors hover:border-line-strong hover:bg-surface-page md:inline-flex">
                Kết nối cá nhân
              </Link>
              <Button size="sm" variant="soft" onClick={() => setAssistOpen(true)}>
                <Bot size={14} /> Nhờ Agent
              </Button>
              <Tooltip label="Đăng xuất" side="bottom">
                <Button variant="ghost" size="icon" onClick={() => void logout()} aria-label="Đăng xuất"><LogOut size={16} /></Button>
              </Tooltip>
            </div>
          </header>
          <main className="scroll-thin relative min-w-0 flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>

      <CommandPalette items={flat} open={cmd} onOpenChange={setCmd} />
      <QuickAssistSheet open={assistOpen} onOpenChange={setAssistOpen} pageTitle={pageTitle} pathname={path} agents={boot.agents_brief ?? []} />
      <ChatStreamSheet open={streamOpen} onOpenChange={setStreamOpen} agents={boot.agents_brief ?? []} navPrefs={prefs} onSavePrefs={savePrefs} />
      {customizeOpen && (
        <MenuCustomizeDialog open={customizeOpen} onOpenChange={setCustomizeOpen} allItems={flat} agents={boot.agents_brief ?? []} prefs={prefs} onSave={savePrefs} />
      )}
      <Dialog open={exploreOpen} onOpenChange={setExploreOpen}>
        <DialogContent title="Khám phá chức năng RunIn.One" description="Truy cập nhanh toàn bộ phân hệ đang hoạt động theo quyền của bạn.">
          <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            {boot.menu.map((g) => (
              <div key={g.title}>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{g.title}</p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {[...g.items, ...(g.subgroups ?? []).flatMap((s) => s.items)].map((it) => (
                    <Link
                      key={it.key}
                      href={it.href}
                      onClick={() => setExploreOpen(false)}
                      className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2 text-xs text-slate-700 hover:border-brand-200 hover:bg-brand-50/50"
                    >
                      <AppIcon name={it.icon} size={14} className="shrink-0 text-brand" />
                      <span className="truncate">{it.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent title="Thông báo hệ thống" description="Tổng hợp đầu việc cần xử lý ngay.">
          <div className="space-y-2 text-sm">
            <Link href="/approvals" onClick={() => setNotifOpen(false)} className="flex items-center justify-between rounded-md border border-line p-3 hover:bg-slate-50">
              <span>Hồ sơ chờ phê duyệt</span>
              <Badge tone={(boot.summary?.pending_approvals ?? 0) > 0 ? "amber" : "gray"}>{boot.summary?.pending_approvals ?? 0}</Badge>
            </Link>
            <Link href="/inbox" onClick={() => setNotifOpen(false)} className="flex items-center justify-between rounded-md border border-line p-3 hover:bg-slate-50">
              <span>Hộp thư chưa đọc</span>
              <Badge tone={(boot.summary?.inbox_unread ?? 0) > 0 ? "blue" : "gray"}>{boot.summary?.inbox_unread ?? 0}</Badge>
            </Link>
            <Link href="/listening" onClick={() => setNotifOpen(false)} className="flex items-center justify-between rounded-md border border-line p-3 hover:bg-slate-50">
              <span>Hội thoại Listening chờ duyệt gửi</span>
              <Badge tone={(boot.summary?.listening_waiting ?? 0) > 0 ? "amber" : "gray"}>{boot.summary?.listening_waiting ?? 0}</Badge>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent title="Tài khoản & Không gian làm việc" description={me.organization.name}>
          <div className="space-y-3 text-sm">
            <div className="rounded-md border border-line bg-slate-50 p-3">
              <p className="font-semibold">{me.user.full_name}</p>
              <p className="text-xs text-ink-muted">{me.user.email} · {me.user.title || ROLE_LABEL[boot.role]}</p>
              <div className="mt-2 flex items-center gap-2"><Badge tone="blue">{ROLE_LABEL[boot.role]}</Badge><Badge tone="gray">{me.organization.name}</Badge></div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href="/settings/connections" onClick={() => setAccountOpen(false)} className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
                Kết nối cá nhân (Google / Telegram)
              </Link>
              <Button variant="outline" onClick={() => { setAccountOpen(false); setCustomizeOpen(true); }}><SlidersHorizontal size={14} /> Tùy chỉnh menu</Button>
              <Button variant="danger" onClick={() => void logout()}><LogOut size={14} /> Đăng xuất</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
