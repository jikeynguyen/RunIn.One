import React, { createContext, useContext, useState } from 'react';
import {
  INITIAL_APPROVALS,
  INITIAL_AUTOMATIONS,
  INITIAL_RECONCILIATIONS,
  INITIAL_SYNC_SYSTEMS,
  INITIAL_TASKS,
  INITIAL_TENDERS,
  INITIAL_ZALO_THREADS,
  ROLES,
} from '../data/mockData';
import type {
  AiModelMode,
  AppMode,
  ApprovalItem,
  AutomationJob,
  InvoiceReconciliation,
  LearnedMemoryItem,
  RoleId,
  SyncSystem,
  TabId,
  TaskItem,
  TenderPackage,
  ZaloThread,
} from '../types';

interface DemoContextValue {
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  activeRole: RoleId;
  activeTab: TabId;
  setActiveRole: (role: RoleId) => void;
  setActiveTab: (tab: TabId) => void;
  modelMode: AiModelMode;
  setModelMode: (mode: AiModelMode) => void;
  tenders: TenderPackage[];
  approvals: ApprovalItem[];
  tasks: TaskItem[];
  zaloThreads: ZaloThread[];
  reconciliations: InvoiceReconciliation[];
  syncSystems: SyncSystem[];
  automations: AutomationJob[];
  learnedMemories: LearnedMemoryItem[];
  toastMessage: string | null;
  showToast: (msg: string) => void;
  // Cross-role interactive actions
  markTenderAnalyzed: (tenderId: string) => void;
  toggleTenderAlternative: (tenderId: string, lineId: string) => void;
  submitTenderForApproval: (tenderId: string) => void;
  decideApproval: (approvalId: string, decision: 'approved' | 'revision') => void;
  updateTaskStatus: (taskId: string, status: TaskItem['status']) => void;
  sendZaloAiReply: (threadId: string) => void;
  createZaloDraftOrder: (threadId: string) => void;
  issueMisaInvoice: (recId: string) => void;
  resolveReconciliationMismatch: (recId: string) => void;
  triggerSyncSystem: (sysId: string | 'all') => void;
  toggleAutomation: (jobId: string) => void;
  resetDemo: () => void;
  // Demo tour progress
  demoStepCompleted: {
    analyzed: boolean;
    submitted: boolean;
    approved: boolean;
    acted: boolean;
  };
}

const INITIAL_LEARNED_MEMORIES: LearnedMemoryItem[] = [
  {
    id: 'mem-1',
    category: 'Đấu thầu',
    rule: 'Khi mã tủ thép RIO-ST-502 thiếu tồn kho dưới 25 cái, ưu tiên đề xuất mã tương đương RIO-ST-508P (tải trọng 180kg, đạt chuẩn kỹ thuật).',
    source: 'Học từ phản hồi Chị Lan (Phòng Đấu thầu)',
    learnedAt: 'Tuần trước',
  },
  {
    id: 'mem-2',
    category: 'Kế toán MISA',
    rule: 'Đơn hàng eShop có phí vận chuyển cần tự tách dòng dịch vụ vận chuyển trước khi đối soát xuất HĐĐT sang MISA AMIS.',
    source: 'Học từ lịch sử đối soát Chị Hương (Kế toán)',
    learnedAt: '3 ngày trước',
  },
  {
    id: 'mem-3',
    category: 'Kinh doanh',
    rule: 'Khách hàng B2B đặt lặp lại từ lần 3 trở lên qua Zalo OA có thể trình chiết khấu tối đa 6% nếu biên lợi nhuận MISA ≥ 18%.',
    source: 'Học từ phê duyệt Anh Minh (Ban Giám đốc)',
    learnedAt: 'Hôm qua',
  },
];

const DemoContext = createContext<DemoContextValue | null>(null);

export const DemoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appMode, setAppModeState] = useState<AppMode>('pitch');
  const [activeRole, setActiveRoleState] = useState<RoleId>('ceo');
  const [activeTab, setActiveTabState] = useState<TabId>('presentation');
  const [modelMode, setModelMode] = useState<AiModelMode>('onprem-private');

  const [tenders, setTenders] = useState<TenderPackage[]>(() => structuredClone(INITIAL_TENDERS));
  const [approvals, setApprovals] = useState<ApprovalItem[]>(() => structuredClone(INITIAL_APPROVALS));
  const [tasks, setTasks] = useState<TaskItem[]>(() => structuredClone(INITIAL_TASKS));
  const [zaloThreads, setZaloThreads] = useState<ZaloThread[]>(() => structuredClone(INITIAL_ZALO_THREADS));
  const [reconciliations, setReconciliations] = useState<InvoiceReconciliation[]>(() =>
    structuredClone(INITIAL_RECONCILIATIONS),
  );
  const [syncSystems, setSyncSystems] = useState<SyncSystem[]>(() => structuredClone(INITIAL_SYNC_SYSTEMS));
  const [automations, setAutomations] = useState<AutomationJob[]>(() => structuredClone(INITIAL_AUTOMATIONS));
  const [learnedMemories, setLearnedMemories] = useState<LearnedMemoryItem[]>(() =>
    structuredClone(INITIAL_LEARNED_MEMORIES),
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [demoStepCompleted, setDemoStepCompleted] = useState({
    analyzed: false,
    submitted: false,
    approved: false,
    acted: false,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const PITCH_TABS: TabId[] = ['presentation', 'overview', 'workspace', 'workday', 'how-it-works', 'roi', 'capabilities'];

  const setAppMode = (mode: AppMode) => {
    setAppModeState(mode);
    if (mode === 'pitch') {
      if (!PITCH_TABS.includes(activeTab)) {
        setActiveTabState('presentation');
      }
    } else {
      if (PITCH_TABS.includes(activeTab)) {
        const meta = ROLES.find((r) => r.id === activeRole);
        setActiveTabState(meta ? meta.defaultTab : 'bidding');
      }
    }
  };

  const setActiveTab = (tab: TabId) => {
    setActiveTabState(tab);
    if (PITCH_TABS.includes(tab)) {
      setAppModeState('pitch');
    } else {
      setAppModeState('app');
    }
  };

  const setActiveRole = (role: RoleId) => {
    setActiveRoleState(role);
    setAppModeState('app');
    const meta = ROLES.find((r) => r.id === role);
    if (meta) {
      setActiveTabState(meta.defaultTab);
    }
  };

  const markTenderAnalyzed = (tenderId: string) => {
    setTenders((prev) =>
      prev.map((t) => (t.id === tenderId ? { ...t, status: 'analyzed' } : t)),
    );
    setDemoStepCompleted((prev) => ({ ...prev, analyzed: true }));
    showToast('AI Agent đã bóc tách xong hồ sơ & đối chiếu 1.240 SKU từ eShop + MISA.');
  };

  const toggleTenderAlternative = (tenderId: string, lineId: string) => {
    const targetTender = tenders.find((t) => t.id === tenderId);
    const targetLine = targetTender?.lines.find((l) => l.id === lineId);
    const willApply = Boolean(targetLine && !targetLine.alternativeApplied && targetLine.alternative);

    setTenders((prev) =>
      prev.map((t) => {
        if (t.id !== tenderId) return t;
        return {
          ...t,
          lines: t.lines.map((l) =>
            l.id === lineId ? { ...l, alternativeApplied: !l.alternativeApplied } : l,
          ),
        };
      }),
    );

    if (willApply && targetLine?.alternative) {
      const memId = `mem-alt-${lineId}`;
      setLearnedMemories((prev) => [
        {
          id: memId,
          category: 'Đấu thầu',
          rule: `Tự động ghi nhớ quy tắc thay thế: ${targetLine.matchedSku} → ${targetLine.alternative!.sku} (${targetLine.alternative!.reason})`,
          source: 'Vừa học từ xác nhận Phòng Đấu thầu',
          learnedAt: 'Vừa xong',
          isNew: true,
        },
        ...prev.filter((m) => m.id !== memId),
      ]);
      showToast(`RunIn.One vừa ghi nhớ quy tắc thay thế ${targetLine.alternative.sku} vào Trí nhớ doanh nghiệp.`);
    }
  };

  const submitTenderForApproval = (tenderId: string) => {
    const tender = tenders.find((t) => t.id === tenderId);
    if (!tender) return;

    const totalRevenue = tender.lines.reduce((sum, l) => {
      const price = l.alternativeApplied && l.alternative ? l.alternative.suggestedPrice : l.suggestedPrice;
      return sum + price * l.quantity;
    }, 0);
    const totalCost = tender.lines.reduce((sum, l) => {
      const cost = l.alternativeApplied && l.alternative ? l.alternative.misaCost : l.misaCost;
      return sum + cost * l.quantity;
    }, 0);
    const marginPct = totalRevenue > 0 ? Number((((totalRevenue - totalCost) / totalRevenue) * 100).toFixed(1)) : 24.5;

    setTenders((prev) =>
      prev.map((t) =>
        t.id === tenderId ? { ...t, status: 'pending_approval', submittedAt: 'Vừa xong' } : t,
      ),
    );

    const newApproval: ApprovalItem = {
      id: `apr-${tenderId}`,
      type: 'tender',
      tenderId,
      title: `Phê duyệt phương án dự thầu ${tender.code} — ${tender.client}`,
      requester: 'Chị Lan (Phòng Đấu thầu)',
      department: 'Phòng Đấu thầu',
      value: totalRevenue,
      estimatedMarginPct: marginPct,
      summary: `AI Agent đã đối chiếu ${tender.lines.length} nhóm hàng với 1.240 SKU. Tổng giá chào đề xuất ${(totalRevenue / 1_000_000).toFixed(0)} triệu VNĐ (biên gộp ${marginPct}%). Đã xác minh tồn kho eShop và giá vốn MISA AMIS.`,
      sources: ['HSMT-2026-084 (OCR)', 'eShop Realtime Stock', 'MISA AMIS Giá vốn T12'],
      status: 'pending',
      createdAt: 'Vừa xong',
    };

    setApprovals((prev) => [newApproval, ...prev.filter((a) => a.id !== newApproval.id)]);
    setDemoStepCompleted((prev) => ({ ...prev, submitted: true }));
    showToast('Đã gửi phiếu phê duyệt tới Ban Giám đốc (CEO)! Hãy chuyển sang Role CEO để duyệt.');
  };

  const decideApproval = (approvalId: string, decision: 'approved' | 'revision') => {
    const target = approvals.find((a) => a.id === approvalId);
    if (!target) return;

    setApprovals((prev) =>
      prev.map((a) =>
        a.id === approvalId
          ? {
              ...a,
              status: decision,
              decisionNote:
                decision === 'approved'
                  ? 'Đã phê duyệt — Tự động giao việc liên phòng ban.'
                  : 'Yêu cầu bổ sung chứng từ CO/CQ.',
            }
          : a,
      ),
    );

    if (target.tenderId) {
      setTenders((prev) =>
        prev.map((t) =>
          t.id === target.tenderId
            ? { ...t, status: decision === 'approved' ? 'approved' : 'analyzed' }
            : t,
        ),
      );
    }

    if (decision === 'approved') {
      const newSalesTask: TaskItem = {
        id: `task-sales-${Date.now()}`,
        title: `Chuẩn bị chào giá & liên hệ khách hàng cho ${target.tenderId ? 'HSMT-2026-084' : 'đơn B2B'}`,
        description:
          'Ban Giám đốc đã duyệt phương án. Chốt tiến độ giao hàng và gửi thông báo xác nhận qua Zalo OA cho đầu mối khách hàng.',
        assigneeRole: 'sales',
        assigneeName: 'Bạn Nam',
        assignedBy: 'Anh Minh (CEO)',
        priority: 'high',
        dueDate: 'Ngày mai, 11:00',
        status: 'todo',
        sourceRef: target.tenderId ? 'HSMT-2026-084' : target.id,
        isNewFromApproval: true,
      };

      const newAccTask: TaskItem = {
        id: `task-acc-${Date.now() + 1}`,
        title: `Giữ tồn kho eShop & lập dự toán dòng tiền MISA cho ${target.tenderId ? 'HSMT-2026-084' : 'đơn hàng'}`,
        description:
          'Khóa số lượng tồn kho tương ứng trên eShop và chuẩn bị hồ sơ bảo lãnh dự thầu / dự toán hóa đơn trên MISA AMIS.',
        assigneeRole: 'accounting',
        assigneeName: 'Chị Hương',
        assignedBy: 'Anh Minh (CEO)',
        priority: 'high',
        dueDate: 'Ngày mai, 15:00',
        status: 'todo',
        sourceRef: target.tenderId ? 'HSMT-2026-084' : target.id,
        isNewFromApproval: true,
      };

      setTasks((prev) => [newSalesTask, newAccTask, ...prev]);
      setDemoStepCompleted((prev) => ({ ...prev, approved: true }));
      showToast('Đã phê duyệt! Hệ thống tự động giao 2 đầu việc sang Phòng Kinh doanh & Phòng Kế toán.');
    } else {
      showToast('Đã gửi yêu cầu bổ sung lại cho người đề xuất.');
    }
  };

  const updateTaskStatus = (taskId: string, status: TaskItem['status']) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status, isNewFromApproval: false } : t)),
    );
    setDemoStepCompleted((prev) => ({ ...prev, acted: true }));
    showToast('Đã cập nhật tiến độ công việc — đồng bộ ngay lên Dashboard Ban Giám đốc.');
  };

  const sendZaloAiReply = (threadId: string) => {
    setZaloThreads((prev) =>
      prev.map((th) => {
        if (th.id !== threadId) return th;
        return {
          ...th,
          unread: false,
          messages: [
            ...th.messages,
            {
              id: `m-${Date.now()}`,
              sender: 'staff',
              text: th.aiSuggestion.replyDraft,
              time: 'Vừa xong',
            },
          ],
        };
      }),
    );
    setDemoStepCompleted((prev) => ({ ...prev, acted: true }));
    showToast('Đã gửi phản hồi tư vấn (kèm tồn kho & giá realtime) qua Zalo OA.');
  };

  const createZaloDraftOrder = (threadId: string) => {
    setZaloThreads((prev) =>
      prev.map((th) => (th.id === threadId ? { ...th, draftOrderCreated: true } : th)),
    );
    setDemoStepCompleted((prev) => ({ ...prev, acted: true }));
    showToast('Đã tạo đơn hàng nháp trên eShop và đẩy thông báo đối soát sang MISA AMIS.');
  };

  const issueMisaInvoice = (recId: string) => {
    setReconciliations((prev) =>
      prev.map((r) =>
        r.id === recId
          ? {
              ...r,
              status: 'invoiced',
              note: `Đã phát hành hóa đơn điện tử MISA AMIS lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.`,
            }
          : r,
      ),
    );
    setDemoStepCompleted((prev) => ({ ...prev, acted: true }));
    showToast('Đã phát hành hóa đơn điện tử tự động trên MISA AMIS thành công.');
  };

  const resolveReconciliationMismatch = (recId: string) => {
    setReconciliations((prev) =>
      prev.map((r) =>
        r.id === recId
          ? {
              ...r,
              misaTotal: r.eshopTotal,
              status: 'matched',
              note: 'Đã tự động bổ sung dòng phí vận chuyển 450.000đ. Khớp 100%, sẵn sàng xuất HĐĐT.',
            }
          : r,
      ),
    );
    showToast('Đã xử lý chênh lệch eShop ↔ MISA. Dữ liệu đã khớp 100%.');
  };

  const triggerSyncSystem = (sysId: string | 'all') => {
    setSyncSystems((prev) =>
      prev.map((s) =>
        sysId === 'all' || s.id === sysId ? { ...s, status: 'syncing' } : s,
      ),
    );
    setTimeout(() => {
      setSyncSystems((prev) =>
        prev.map((s) =>
          sysId === 'all' || s.id === sysId
            ? { ...s, status: 'online', lastSync: 'Vừa xong', recordsCount: s.recordsCount + 1 }
            : s,
        ),
      );
      showToast(
        sysId === 'all'
          ? 'Đã đồng bộ thành công toàn bộ 6 hệ thống vào Data Hub.'
          : 'Đã hoàn tất đồng bộ dữ liệu mới nhất vào Data Hub.',
      );
    }, 900);
  };

  const toggleAutomation = (jobId: string) => {
    setAutomations((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, enabled: !j.enabled } : j)),
    );
  };

  const resetDemo = () => {
    setTenders(structuredClone(INITIAL_TENDERS));
    setApprovals(structuredClone(INITIAL_APPROVALS));
    setTasks(structuredClone(INITIAL_TASKS));
    setZaloThreads(structuredClone(INITIAL_ZALO_THREADS));
    setReconciliations(structuredClone(INITIAL_RECONCILIATIONS));
    setSyncSystems(structuredClone(INITIAL_SYNC_SYSTEMS));
    setAutomations(structuredClone(INITIAL_AUTOMATIONS));
    setLearnedMemories(structuredClone(INITIAL_LEARNED_MEMORIES));
    setDemoStepCompleted({ analyzed: false, submitted: false, approved: false, acted: false });
    setAppModeState('pitch');
    setActiveRoleState('ceo');
    setActiveTabState('presentation');
    showToast('Đã đặt lại phiên làm việc về trạng thái ban đầu.');
  };

  return (
    <DemoContext.Provider
      value={{
        appMode,
        setAppMode,
        activeRole,
        activeTab,
        setActiveRole,
        setActiveTab,
        modelMode,
        setModelMode,
        tenders,
        approvals,
        tasks,
        zaloThreads,
        reconciliations,
        syncSystems,
        automations,
        learnedMemories,
        toastMessage,
        showToast,
        markTenderAnalyzed,
        toggleTenderAlternative,
        submitTenderForApproval,
        decideApproval,
        updateTaskStatus,
        sendZaloAiReply,
        createZaloDraftOrder,
        issueMisaInvoice,
        resolveReconciliationMismatch,
        triggerSyncSystem,
        toggleAutomation,
        resetDemo,
        demoStepCompleted,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
};

export const useDemo = (): DemoContextValue => {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider');
  return ctx;
};
