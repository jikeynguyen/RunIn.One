"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import * as D from "@radix-ui/react-dialog";
import {
  Bot, ChevronDown, ChevronsLeft, ChevronsRight, ChevronsUpDown,
  Command, Folder, LogOut, Menu, MessagesSquare, SlidersHorizontal,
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

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn("flex h-12 shrink-0 items-center gap-2 border-b border-line px-3", collapsed && "justify-center px-0")}>
      <Image src="/logo-icon.jpg" alt="RunIn.One" width={28} height={28} className="rounded-md" priority />
      {!collapsed && <span className="text-sm font-semibold text-brand">RunIn.One</span>}
    </div>
  );
}

function NavLink({ it, collapsed, active, onNavigate }: { it: MenuItem; collapsed: boolean; active: boolean; onNavigate?: () => void }) {
  const link = (
    <Link
      href={it.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-8 items-center gap-2.5 rounded-md px-2 text-sm transition-colors",
        collapsed && "justify-center px-0",
        active ? "bg-brand-50 font-medium text-brand" : "text-slate-700 hover:bg-slate-100",
      )}
    >
      <AppIcon name={it.icon} size={16} className="shrink-0" />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{it.label}</span>}
      {it.badge ? (
        collapsed ? <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-gold" /> : <Badge tone="amber">{it.badge}</Badge>
      ) : null}
    </Link>
  );
  return collapsed ? <Tooltip label={it.label}>{link}</Tooltip> : link;
}

function NavList({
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
  const hiddenSet = new Set(prefs.hidden);
  const pinSet = new Set(prefs.pins);
  const closedSet = new Set(prefs.closed_groups);
  const allItems = boot.menu.flatMap((g) => g.items);
  const byKey = new Map(allItems.map((i) => [i.key, i]));
  const pinnedItems = prefs.pins.map((k) => byKey.get(k)).filter((x): x is MenuItem => Boolean(x && !hiddenSet.has(x.key)));
  const pinnedAgents = (boot.agents_brief ?? []).filter((a) => (prefs.pinned_agents || []).includes(a.agent_key));
  const pinnedProjects = boot.pinned_projects ?? [];

  const isActive = (href: string) => path === href || path.startsWith(href + "/");

  function renderGroup(title: string, items: MenuItem[], collapsible: boolean) {
    if (items.length === 0) return null;
    const isClosed = collapsible && closedSet.has(title);
    return (
      <div key={title} className="mb-2.5">
        {!collapsed ? (
          collapsible ? (
            <button
              type="button"
              onClick={() => onToggleGroup(title)}
              aria-expanded={!isClosed}
              className="flex w-full items-center justify-between px-2 pb-1 text-2xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-600"
            >
              <span>{title}</span>
              <ChevronDown size={12} className={cn("transition-transform", isClosed && "-rotate-90")} />
            </button>
          ) : (
            <p className="px-2 pb-1 text-2xs font-semibold uppercase tracking-wide text-slate-400">{title}</p>
          )
        ) : (
          <div className="mx-2 mb-1 border-t border-line first:hidden" />
        )}
        {(!isClosed || collapsed) && items.map((it) => <NavLink key={it.key} it={it} collapsed={collapsed} active={isActive(it.href)} onNavigate={onNavigate} />)}
      </div>
    );
  }

  return (
    <nav className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Điều hướng chính">
      {boot.menu[0] && renderGroup(boot.menu[0].title, boot.menu[0].items.filter((i) => !hiddenSet.has(i.key)), false)}
      {renderGroup("Đã ghim", pinnedItems, true)}
      {!collapsed && pinnedProjects.length > 0 && (
        <div className="mb-2.5">
          <button
            type="button"
            onClick={() => onToggleGroup("Dự án ghim")}
            aria-expanded={!closedSet.has("Dự án ghim")}
            className="flex w-full items-center justify-between px-2 pb-1 text-2xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-600"
          >
            <span>Dự án ghim</span>
            <ChevronDown size={12} className={cn("transition-transform", closedSet.has("Dự án ghim") && "-rotate-90")} />
          </button>
          {!closedSet.has("Dự án ghim") && pinnedProjects.map((p) => (
            <Link
              key={p.id}
              href={`/projects?code=${p.code}`}
              onClick={onNavigate}
              className="flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              <Folder size={15} className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
            </Link>
          ))}
        </div>
      )}
      {boot.menu.slice(1).map((g) => renderGroup(g.title, g.items.filter((i) => !hiddenSet.has(i.key) && !pinSet.has(i.key)), true))}
      {!collapsed && pinnedAgents.length > 0 && (
        <div className="mb-2">
          <button
            type="button"
            onClick={() => onToggleGroup("Agent đã ghim")}
            aria-expanded={!closedSet.has("Agent đã ghim")}
            className="flex w-full items-center justify-between px-2 pb-1 text-2xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-600"
          >
            <span>Agent đã ghim</span>
            <ChevronDown size={12} className={cn("transition-transform", closedSet.has("Agent đã ghim") && "-rotate-90")} />
          </button>
          {!closedSet.has("Agent đã ghim") && pinnedAgents.map((a) => (
            <Link
              key={a.agent_key}
              href={`/chat?agent=${a.agent_key}`}
              onClick={onNavigate}
              className="flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              <Bot size={15} className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1 truncate">{a.name}</span>
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { me, boot, refresh, logout, switchOrg } = useSession();
  const [collapsed, setCollapsed] = useState(() => (typeof window !== "undefined" && localStorage.getItem("runin.sidebar") === "1"));
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  const [assistOpen, setAssistOpen] = useState(false);
  const [streamOpen, setStreamOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [prefsOverride, setPrefsOverride] = useState<NavPreferences | null>(null);
  const path = usePathname();
  const flat = useMemo(() => boot.menu.flatMap((g) => g.items), [boot.menu]);
  const prefs = prefsOverride ?? boot.nav_preferences ?? EMPTY_PREFS;
  const currentItem = flat.find((i) => path === i.href || path.startsWith(i.href + "/"));
  const pageTitle = currentItem?.label ?? "Không gian làm việc";

  useEffect(() => { localStorage.setItem("runin.sidebar", collapsed ? "1" : "0"); }, [collapsed]);
  useEffect(() => { setMobile(false); }, [path]);
  useEffect(() => { setPrefsOverride(null); }, [boot.nav_preferences]);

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
        <aside className={cn("hidden shrink-0 flex-col border-r border-line bg-sidebar transition-[width] duration-200 lg:flex", collapsed ? "w-16" : "w-[252px]")}>
          <Brand collapsed={collapsed} />
          <NavList collapsed={collapsed} prefs={prefs} onToggleGroup={toggleGroup} />
          <div className="space-y-1 border-t border-line p-2">
            <div className={cn("flex items-center gap-1", collapsed && "flex-col")}>
              <Tooltip label="Nhờ Agent hỗ trợ">
                <button
                  type="button"
                  onClick={() => setAssistOpen(true)}
                  className={cn("flex h-8 flex-1 items-center gap-2 rounded-md bg-brand-50 px-2 text-xs font-medium text-brand hover:bg-brand-100", collapsed && "w-full justify-center px-0")}
                >
                  <Bot size={15} />
                  {!collapsed && <span className="truncate">Nhờ Agent</span>}
                </button>
              </Tooltip>
              <Tooltip label="Tùy chỉnh menu">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-slate-600 hover:bg-slate-100"
                  aria-label="Tùy chỉnh menu"
                >
                  <SlidersHorizontal size={14} />
                </button>
              </Tooltip>
            </div>
            <button
              onClick={() => setCollapsed((v) => !v)}
              className={cn("flex h-8 w-full items-center gap-2 rounded-md px-2 text-xs text-slate-500 hover:bg-slate-100", collapsed && "justify-center px-0")}
              aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            >
              {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Thu gọn</>}
            </button>
          </div>
        </aside>

        <D.Root open={mobile} onOpenChange={setMobile}>
          <SheetContent side="left" title="Menu" className="bg-sidebar lg:hidden">
            <Brand collapsed={false} />
            <NavList collapsed={false} prefs={prefs} onToggleGroup={toggleGroup} onNavigate={() => setMobile(false)} />
            <div className="flex gap-1.5 border-t border-line p-2">
              <Button size="sm" variant="soft" className="flex-1" onClick={() => { setMobile(false); setAssistOpen(true); }}><Bot size={14} /> Nhờ Agent</Button>
              <Button size="sm" variant="outline" onClick={() => { setMobile(false); setCustomizeOpen(true); }} aria-label="Tùy chỉnh menu"><SlidersHorizontal size={14} /></Button>
            </div>
          </SheetContent>
        </D.Root>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-white px-3 sm:px-4">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobile(true)} aria-label="Mở menu"><Menu size={18} /></Button>
            <Tooltip label="Mở ngăn Trò chuyện & Agent" side="bottom">
              <Button variant="ghost" size="icon" onClick={() => setStreamOpen(true)} aria-label="Mở ngăn Trò chuyện và Agent">
                <MessagesSquare size={17} />
              </Button>
            </Tooltip>
            <span className="hidden truncate text-sm font-semibold text-ink md:inline">{pageTitle}</span>
            <button
              onClick={() => setCmd(true)}
              className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-slate-50 px-3 text-left text-xs text-slate-500 hover:bg-slate-100 sm:ml-2 sm:max-w-xs"
            >
              <Command size={14} /> <span className="truncate">Tìm chức năng…</span>
              <kbd className="ml-auto hidden rounded border border-line bg-white px-1.5 text-2xs sm:inline">⌘K</kbd>
            </button>
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <Button size="sm" variant="outline" className="hidden sm:inline-flex" onClick={() => setAssistOpen(true)}>
                <Bot size={14} /> Nhờ Agent
              </Button>
              {me.organizations.length > 1 ? (
                <select
                  aria-label="Đổi tổ chức"
                  value={me.organization.id}
                  onChange={(e) => void switchOrg(Number(e.target.value))}
                  className="h-8 max-w-[130px] rounded-md border border-line bg-white px-2 text-xs sm:max-w-[200px]"
                >
                  {me.organizations.map((o) => <option key={o.organization_id} value={o.organization_id}>{o.name}</option>)}
                </select>
              ) : (
                <span className="hidden max-w-[180px] truncate text-xs text-ink-muted sm:inline">{me.organization.name}</span>
              )}
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2 text-left hover:bg-slate-50"
              >
                <div className="hidden text-right leading-tight sm:block">
                  <p className="max-w-[130px] truncate text-xs font-medium">{me.user.full_name}</p>
                  <p className="text-2xs text-ink-muted">{ROLE_LABEL[boot.role]}</p>
                </div>
                <ChevronsUpDown size={13} className="text-slate-400" />
              </button>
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
                Kết nối của tôi (Google / Telegram)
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
