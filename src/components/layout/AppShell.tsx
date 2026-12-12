import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Command,
  Cpu,
  FileSearch,
  FolderOpen,
  Layers,
  LayoutGrid,
  Lock,
  Menu,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { ROLES } from '../../data/mockData';
import type { RoleId, TabId } from '../../types';
import { RunInOneMark } from '../brand/BrandIcons';
import { CommandPalette } from '../ui/CommandPalette';
import { FloatingAiCopilot } from './FloatingAiCopilot';

const ROLE_ICONS: Record<RoleId, React.ReactNode> = {
  ceo: <BarChart3 className="h-3.5 w-3.5" />,
  bidding: <FileSearch className="h-3.5 w-3.5" />,
  sales: <MessageSquare className="h-3.5 w-3.5" />,
  accounting: <Calculator className="h-3.5 w-3.5" />,
};

const PITCH_CHAPTERS: { id: TabId; num: string; label: string }[] = [
  { id: 'overview', num: '01', label: 'Toàn cảnh' },
  { id: 'workspace', num: '02', label: 'Không gian AI' },
  { id: 'workday', num: '03', label: '1 Ngày làm việc' },
  { id: 'how-it-works', num: '04', label: 'Vận hành & Mac Mini' },
  { id: 'roi', num: '05', label: 'Hiệu quả & ROI' },
  { id: 'capabilities', num: '06', label: 'Dự án & FAQ' },
];

const ROLE_ALLOWED_TABS: Record<RoleId, TabId[]> = {
  ceo: ['executive', 'bidding', 'sales', 'accounting', 'catalog', 'knowledge', 'integration'],
  bidding: ['bidding', 'catalog', 'knowledge'],
  sales: ['sales', 'catalog', 'knowledge'],
  accounting: ['accounting', 'catalog', 'knowledge', 'integration'],
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    appMode,
    setAppMode,
    activeRole,
    activeTab,
    setActiveRole,
    setActiveTab,
    modelMode,
    setModelMode,
    approvals,
    tasks,
    resetDemo,
    toastMessage,
    demoStepCompleted,
  } = useDemo();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentRoleMeta = ROLES.find((r) => r.id === activeRole)!;
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'pending').length;
  const salesNewTasks = tasks.filter((t) => t.assigneeRole === 'sales' && t.status !== 'done').length;
  const accNewTasks = tasks.filter((t) => t.assigneeRole === 'accounting' && t.status !== 'done').length;

  const getRoleBadge = (roleId: RoleId): number => {
    if (roleId === 'ceo') return pendingApprovalsCount;
    if (roleId === 'sales') return salesNewTasks;
    if (roleId === 'accounting') return accNewTasks;
    return 0;
  };

  const completedStepsCount = [
    demoStepCompleted.analyzed,
    demoStepCompleted.submitted,
    demoStepCompleted.approved,
    demoStepCompleted.acted,
  ].filter(Boolean).length;

  const allAppModules: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'executive', label: 'Dashboard Điều hành & Duyệt', icon: <BarChart3 className="h-4 w-4" />, badge: pendingApprovalsCount },
    { id: 'bidding', label: 'AI Đấu thầu & Hồ sơ', icon: <FileSearch className="h-4 w-4" /> },
    { id: 'sales', label: 'Kinh doanh & Zalo OA', icon: <MessageSquare className="h-4 w-4" />, badge: salesNewTasks },
    { id: 'accounting', label: 'Kế toán MISA & Kho/HRM', icon: <Calculator className="h-4 w-4" />, badge: accNewTasks },
    { id: 'catalog', label: 'Kho 1.240 SKU Hợp nhất', icon: <Package className="h-4 w-4" /> },
    { id: 'knowledge', label: 'Kho Tài liệu & RAG', icon: <FolderOpen className="h-4 w-4" /> },
    { id: 'integration', label: 'Integration Hub & Bảo mật', icon: <Layers className="h-4 w-4" /> },
  ];

  const allowedTabs = ROLE_ALLOWED_TABS[activeRole];
  const visibleAppModules = allAppModules.filter((m) => allowedTabs.includes(m.id));
  const hiddenCount = allAppModules.length - visibleAppModules.length;
  const currentPitchIdx = PITCH_CHAPTERS.findIndex((c) => c.id === activeTab);

  const isExploreTab = ['overview', 'workday', 'how-it-works', 'roi', 'capabilities'].includes(activeTab);

  // =========================================================================
  // MODE 1: CLEAN 3-ITEM NAVIGATION (Trình bày · Không gian AI · Khám phá thêm)
  // =========================================================================
  if (appMode === 'pitch') {
    return (
      <div className="min-h-screen flex flex-col bg-[#f5f7fb] text-[#1d2d42]">
        {/* Floating Editorial Glass Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#dce5f0]">
          <div className="max-w-[1320px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            {/* Brand Lockup */}
            <button
              onClick={() => {
                setActiveTab('presentation');
                setExploreOpen(false);
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <RunInOneMark className="h-9 w-9 shadow-xs" />
              <div className="leading-tight">
                <div className="font-bold text-[#193c83] text-sm tracking-tight">RunIn.One</div>
                <div className="text-[10px] font-medium text-[#556579]">AI cho vận hành doanh nghiệp</div>
              </div>
            </button>

            {/* Center 3-Item Nav */}
            <nav className="relative flex items-center gap-1 bg-[#f5f7fb] p-1 rounded-xl border border-[#dce5f0]">
              <button
                onClick={() => {
                  setActiveTab('presentation');
                  setExploreOpen(false);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'presentation'
                    ? 'bg-[#193c83] text-white shadow-xs'
                    : 'text-[#556579] hover:text-[#193c83] hover:bg-white/70'
                }`}
              >
                Trình bày
              </button>

              <button
                onClick={() => {
                  setActiveTab('workspace');
                  setExploreOpen(false);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'workspace'
                    ? 'bg-[#193c83] text-white shadow-xs'
                    : 'text-[#556579] hover:text-[#193c83] hover:bg-white/70'
                }`}
              >
                Không gian AI
              </button>

              <div className="relative">
                <button
                  onClick={() => setExploreOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isExploreTab
                      ? 'bg-[#193c83] text-white shadow-xs'
                      : 'text-[#556579] hover:text-[#193c83] hover:bg-white/70'
                  }`}
                >
                  <span>Khám phá thêm</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${exploreOpen ? 'rotate-180' : ''}`} />
                </button>

                {exploreOpen && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setExploreOpen(false)} />
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#dce5f0] shadow-xl p-2 z-30 space-y-2">
                      <div>
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8da5c4]">
                          Tài liệu &amp; Phân tích
                        </div>
                        {[
                          { id: 'overview' as TabId, label: 'Bản đồ Kết nối 6 Phần mềm' },
                          { id: 'workday' as TabId, label: 'Một ngày vận hành (08:00–17:30)' },
                          { id: 'how-it-works' as TabId, label: 'Kiến trúc & Mac Mini M4' },
                          { id: 'roi' as TabId, label: 'Hiệu quả & Công cụ tính ROI' },
                          { id: 'capabilities' as TabId, label: 'Dự án liên quan & FAQ' },
                        ].map((item) => (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id);
                              setExploreOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                              activeTab === item.id
                                ? 'bg-[#edf3fc] text-[#193c83]'
                                : 'text-[#1d2d42] hover:bg-[#f5f7fb]'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="pt-1.5 border-t border-[#edf2f8]">
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8da5c4]">
                          Giao diện theo phòng ban
                        </div>
                        {ROLES.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => {
                              setActiveRole(r.id);
                              setExploreOpen(false);
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold text-[#1d2d42] hover:bg-[#f5f7fb] flex items-center justify-between cursor-pointer"
                          >
                            <span>{r.name}</span>
                            <ArrowUpRight className="h-3 w-3 text-[#8da5c4]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </nav>

            {/* Right Controls: ⌘K */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setCmdOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#f5f7fb] hover:bg-[#edf3fc] border border-[#dce5f0] text-xs text-[#556579] cursor-pointer"
                title="Mở bảng lệnh nhanh (⌘K)"
              >
                <Command className="h-3.5 w-3.5 text-[#193c83]" />
                <span className="hidden md:inline">Tìm nhanh</span>
                <kbd className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-white border border-[#dce5f0] text-[#193c83]">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>
        </header>

        {/* Full-Bleed Layout for Presentation, Overview & AI Workspace vs Centered Content */}
        {activeTab === 'presentation' || activeTab === 'overview' || activeTab === 'workspace' ? (
          <main className="flex-1 w-full p-0 overflow-hidden">{children}</main>
        ) : (
          <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 lg:py-8">
            {children}

            {/* Clean Chapter Pagination Footer */}
            <div className="mt-8 pt-5 border-t border-[#dce5f0] flex items-center justify-between gap-4">
              <button
                disabled={currentPitchIdx <= 0}
                onClick={() => currentPitchIdx > 0 && setActiveTab(PITCH_CHAPTERS[currentPitchIdx - 1].id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#dce5f0] text-xs font-semibold text-[#1d2d42] hover:border-[#193c83] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {currentPitchIdx > 0 ? `Chương ${PITCH_CHAPTERS[currentPitchIdx - 1].num}: ${PITCH_CHAPTERS[currentPitchIdx - 1].label}` : 'Đầu trang'}
              </button>

              <span className="text-xs font-mono text-[#556579] hidden sm:inline">
                {currentPitchIdx >= 0 ? `0${currentPitchIdx + 1} / 0${PITCH_CHAPTERS.length}` : '01 / 06'}
              </span>

              {currentPitchIdx < PITCH_CHAPTERS.length - 1 ? (
                <button
                  onClick={() => setActiveTab(PITCH_CHAPTERS[currentPitchIdx + 1].id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-semibold cursor-pointer"
                >
                  Tiếp: {PITCH_CHAPTERS[currentPitchIdx + 1].label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => setActiveRole('bidding')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#244ccb] hover:bg-[#193c83] text-white text-xs font-semibold cursor-pointer"
                >
                  Mở Hệ thống Thực tế
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </main>
        )}

        {toastMessage && (
          <div className="fixed bottom-20 right-5 z-50 max-w-md bg-[#0e234d] text-white px-4 py-3 rounded-2xl shadow-xl border border-[#244ccb]/40 flex items-start gap-2.5">
            <Briefcase className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">{toastMessage}</div>
          </div>
        )}

        {activeTab !== 'presentation' && <FloatingAiCopilot />}
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      </div>
    );
  }

  // =========================================================================
  // MODE 2: AUTHENTIC NOCOBASE LIVE APP WORKSPACE (With RBAC Sidebar)
  // =========================================================================
  return (
    <div className="min-h-screen flex bg-[#f5f7fb] text-[#1d2d42]">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0b132b]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Authentic RBAC Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-white border-r border-[#dce5f0] flex flex-col justify-between transition-all duration-200 ${
          mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-0 lg:overflow-hidden lg:border-r-0' : 'lg:w-64 shrink-0'}`}
      >
        <div className="overflow-y-auto">
          <button
            onClick={() => {
              setAppMode('pitch');
              setActiveTab('overview');
              setMobileMenuOpen(false);
            }}
            className="w-full h-16 px-4 flex items-center gap-3 border-b border-[#dce5f0] hover:bg-[#edf3fc]/50 transition-colors cursor-pointer text-left"
          >
            <RunInOneMark className="h-9 w-9 shrink-0 shadow-xs" />
            <div className="leading-tight">
              <div className="font-bold text-[#193c83] text-sm tracking-tight">RunIn.One</div>
              <div className="text-[10.5px] font-medium text-[#556579]">NocoBase Enterprise</div>
            </div>
          </button>

          <div className="p-3 space-y-5">
            <div>
              <div className="px-2.5 mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#556579]">
                  Phân quyền ({currentRoleMeta.shortName})
                </span>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <nav className="space-y-1">
                {visibleAppModules.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#edf3fc] text-[#193c83] font-semibold ring-1 ring-[#dce5f0]'
                          : 'text-[#556579] hover:bg-[#f5f7fb] hover:text-[#193c83]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={isActive ? 'text-[#244ccb]' : 'text-[#8da5c4]'}>{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                            isActive ? 'bg-[#244ccb] text-white' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {hiddenCount > 0 && (
                <div className="mt-2.5 px-2.5 py-2 rounded-lg bg-[#f5f7fb] border border-[#dce5f0] text-[10.5px] text-[#556579] flex items-start gap-1.5">
                  <Lock className="h-3 w-3 text-[#8da5c4] shrink-0 mt-0.5" />
                  <span>
                    Đã ẩn <strong>{hiddenCount} phân hệ</strong> ngoài thẩm quyền của {currentRoleMeta.shortName}.
                  </span>
                </div>
              )}
            </div>

            {/* Live Cross-Role Demo Progress */}
            <div className="rounded-xl bg-[#f5f7fb] border border-[#dce5f0] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#1d2d42]">Luồng liên thông 4 bước</span>
                <span className="font-bold text-[#193c83]">{completedStepsCount}/4</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  demoStepCompleted.analyzed,
                  demoStepCompleted.submitted,
                  demoStepCompleted.approved,
                  demoStepCompleted.acted,
                ].map((done, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full transition-colors ${
                      done ? 'bg-emerald-500' : 'bg-[#dce5f0]'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[10px] text-[#556579] leading-snug">
                {!demoStepCompleted.analyzed && 'B1: Bấm phân tích hồ sơ đấu thầu'}
                {demoStepCompleted.analyzed && !demoStepCompleted.submitted && 'B2: Bấm gửi Ban Giám đốc duyệt'}
                {demoStepCompleted.submitted && !demoStepCompleted.approved && 'B3: Đổi sang CEO & bấm Duyệt'}
                {demoStepCompleted.approved && !demoStepCompleted.acted && 'B4: Mở Kinh doanh / Kế toán xử lý việc'}
                {demoStepCompleted.acted && (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Hoàn tất toàn bộ luồng!
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 border-t border-[#dce5f0] bg-[#f5f7fb]/60">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1d2d42] truncate">{currentRoleMeta.personName}</div>
              <div className="text-[10px] text-[#556579] flex items-center gap-1 mt-0.5">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                {currentRoleMeta.department}
              </div>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-[#dce5f0] px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-[#556579] hover:bg-[#f5f7fb] cursor-pointer shrink-0"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:inline-flex items-center p-2 rounded-lg text-[#556579] hover:text-[#193c83] hover:bg-[#f5f7fb] cursor-pointer shrink-0"
              title={sidebarCollapsed ? 'Hiện thanh menu' : 'Thu gọn menu'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            {/* Back to Pitch Mode Button */}
            <button
              onClick={() => {
                setAppMode('pitch');
                setActiveTab('presentation');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f5f7fb] hover:bg-[#edf3fc] border border-[#dce5f0] text-xs font-bold text-[#193c83] cursor-pointer shrink-0"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trình bày</span>
            </button>

            {/* 4-Role Switcher */}
            <div className="flex items-center bg-[#f5f7fb] p-1 rounded-xl border border-[#dce5f0]">
              {ROLES.map((r) => {
                const isSelected = activeRole === r.id;
                const badge = getRoleBadge(r.id);
                return (
                  <button
                    key={r.id}
                    onClick={() => setActiveRole(r.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#193c83] text-white shadow-xs'
                        : 'text-[#556579] hover:text-[#193c83]'
                    }`}
                  >
                    {ROLE_ICONS[r.id]}
                    <span>{r.shortName}</span>
                    {badge > 0 && (
                      <span
                        className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                          isSelected ? 'bg-white text-[#193c83]' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#f5f7fb] hover:bg-[#edf3fc] border border-[#dce5f0] text-xs text-[#556579] cursor-pointer"
              title="Mở bảng lệnh nhanh (⌘K)"
            >
              <Command className="h-3.5 w-3.5 text-[#193c83]" />
              <kbd className="text-[10px] font-mono font-bold text-[#193c83]">⌘K</kbd>
            </button>

            <button
              onClick={() =>
                setModelMode(modelMode === 'onprem-private' ? 'cloud-standard' : 'onprem-private')
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                modelMode === 'onprem-private'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-[#edf3fc] text-[#193c83] border-[#dce5f0] hover:bg-blue-100'
              }`}
            >
              {modelMode === 'onprem-private' ? (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">AI On-Prem</span>
                </>
              ) : (
                <>
                  <Cpu className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">AI Cloud</span>
                </>
              )}
            </button>

            <button
              onClick={resetDemo}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#556579] bg-white border border-[#dce5f0] hover:bg-[#f5f7fb] cursor-pointer"
              title="Khôi phục dữ liệu mẫu"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-[1380px] w-full mx-auto">{children}</main>
      </div>

      {toastMessage && (
        <div className="fixed bottom-20 right-5 z-50 max-w-md bg-[#0e234d] text-white px-4 py-3 rounded-2xl shadow-xl border border-[#244ccb]/40 flex items-start gap-2.5">
          <Briefcase className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">{toastMessage}</div>
        </div>
      )}

      <FloatingAiCopilot />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
};
