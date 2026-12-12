import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileText,
  Globe,
  Hand,
  Loader2,
  Lock,
  Maximize2,
  Monitor,
  PanelRightClose,
  PanelRightOpen,
  Plug,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RunInOneMark } from '../components/brand/BrandIcons';
import { ComputerScreenView } from '../components/workspace/ComputerScreenView';
import { NewBotModal } from '../components/workspace/NewBotModal';
import { useDemo } from '../context/DemoContext';
import {
  INITIAL_NEEDS_YOU,
  INITIAL_THREADS,
  QUICK_STARTER_PROMPTS,
  WORKSPACE_BOTS,
  type ActivityEntry,
  type BotId,
  type ChatMessage,
  type NeedsYouItem,
  type WorkspaceBot,
  type WorkspaceThread,
} from '../data/aiWorkspaceData';

interface AiCoworkerWorkspaceProps {
  embedded?: boolean;
  onExpandFull?: () => void;
}

const BotOrb: React.FC<{ from: string; to: string; size?: 'sm' | 'md' | 'lg' }> = ({
  from,
  to,
  size = 'md',
}) => {
  const cls = size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7';
  return (
    <span
      className={`${cls} rounded-full shrink-0 inline-block shadow-xs ring-1 ring-black/5`}
      style={{
        background: `radial-gradient(circle at 30% 30%, ${to}, ${from} 75%)`,
      }}
    />
  );
};

const renderBoldText = (text: string) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#1d2d42]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const nowHHMMSS = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(
    d.getSeconds(),
  ).padStart(2, '0')}`;
};

export const AiCoworkerWorkspace: React.FC<AiCoworkerWorkspaceProps> = ({
  embedded = false,
  onExpandFull,
}) => {
  const { syncSystems, showToast } = useDemo();

  const [bots, setBots] = useState<WorkspaceBot[]>(WORKSPACE_BOTS);
  const [threads, setThreads] = useState<WorkspaceThread[]>(INITIAL_THREADS);
  const [needsYou, setNeedsYou] = useState<NeedsYouItem[]>(INITIAL_NEEDS_YOU);

  const [centerMode, setCenterMode] = useState<'new' | 'thread' | 'bots' | 'connections'>('thread');
  const [activeThreadId, setActiveThreadId] = useState<string>(INITIAL_THREADS[0].id);

  // Computer panel states (auto-open on desktop >= 1024px, slide-over on mobile/tablet)
  const [computerOpen, setComputerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [computerTab, setComputerTab] = useState<'screen' | 'terminal'>('screen');
  const [userHasControl, setUserHasControl] = useState<boolean>(false);
  const [screenFilter, setScreenFilter] = useState<'all' | 'issue' | 'ready'>('all');
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [manualActionsLog, setManualActionsLog] = useState<string[]>([]);

  // Composer & interactive states
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [mentionOpen, setMentionOpen] = useState(false);
  const [selectedBotHandle, setSelectedBotHandle] = useState<BotId>('general');
  const [isBotWorking, setIsBotWorking] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [newBotModalOpen, setNewBotModalOpen] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0],
    [threads, activeThreadId],
  );

  const getBot = (id: BotId) => bots.find((b) => b.id === id) ?? bots[0];

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => t.title.toLowerCase().includes(q));
  }, [threads, searchQuery]);

  useEffect(() => {
    if (centerMode === 'thread') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeThread?.messages.length, isBotWorking, centerMode]);

  const handleSelectThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setCenterMode('thread');
    setComputerOpen(true);
    setScreenFilter('all');
    setSelectedRowId(null);
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unread: false } : t)),
    );
  };

  const handleOpenNeedsYou = (item: NeedsYouItem) => {
    handleSelectThread(item.targetThreadId);
    setComputerTab('screen');
  };

  const handleInputChange = (val: string) => {
    setInputText(val);
    const lastToken = val.split(/\s+/).pop() ?? '';
    setMentionOpen(lastToken.startsWith('@'));
  };

  const handlePickMention = (bot: WorkspaceBot) => {
    const tokens = inputText.split(/\s+/);
    tokens[tokens.length - 1] = `${bot.handle} `;
    setInputText(tokens.join(' '));
    setSelectedBotHandle(bot.id);
    setMentionOpen(false);
  };

  const detectBotFromPrompt = (prompt: string): BotId => {
    const lower = prompt.toLowerCase();
    if (lower.includes('@dau-thau') || lower.includes('thầu') || lower.includes('hsmt') || lower.includes('bom')) {
      return 'bidding';
    }
    if (lower.includes('@ke-toan-misa') || lower.includes('misa') || lower.includes('hóa đơn') || lower.includes('đối soát')) {
      return 'misa';
    }
    if (lower.includes('@zalo-oa') || lower.includes('zalo') || lower.includes('báo giá')) {
      return 'zalo';
    }
    if (lower.includes('@kho-eshop') || lower.includes('tồn kho') || lower.includes('sku') || lower.includes('nhập kho')) {
      return 'eshop';
    }
    return selectedBotHandle;
  };

  const runPrompt = (rawText: string, forcedBotId?: BotId) => {
    const text = rawText.trim();
    if (!text || isBotWorking) return;

    const botId = forcedBotId ?? detectBotFromPrompt(text);
    const bot = getBot(botId);

    // If starting from 'new' mode, create a brand-new thread or reuse matching starter
    if (centerMode === 'new') {
      const existingStarter = threads.find((t) =>
        (botId === 'misa' && t.id === 'thread-misa-reconcile' && text.toLowerCase().includes('tuần này')) ||
        (botId === 'bidding' && t.id === 'thread-bidding-bv108' && text.toLowerCase().includes('bv 108')) ||
        (botId === 'zalo' && t.id === 'thread-zalo-quotes' && text.toLowerCase().includes('zalo oa')),
      );
      if (existingStarter) {
        setInputText('');
        handleSelectThread(existingStarter.id);
        return;
      }

      const newId = `thread-${Date.now()}`;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        timestamp: nowHHMM(),
        text,
      };

      const isInventory = botId === 'eshop' || text.toLowerCase().includes('sku') || text.toLowerCase().includes('tồn');
      const newThread: WorkspaceThread = {
        id: newId,
        title: text.length > 36 ? `${text.slice(0, 36)}…` : text,
        botId,
        updatedAt: nowHHMM(),
        messages: [userMsg],
        screen: isInventory
          ? {
              appName: 'eShop · Quản lý Tồn kho',
              url: 'https://eshop.internal/inventory/low-stock',
              pageTitle: 'Cảnh báo 1.240 SKU chạm ngưỡng tồn tối thiểu',
              filters: [
                { id: 'all', label: 'Tất cả', count: 4 },
                { id: 'issue', label: 'Dưới định mức', count: 3 },
                { id: 'ready', label: 'An toàn', count: 1 },
              ],
              columns: ['Mã SKU', 'Tên sản phẩm', 'Tồn hiện tại', 'Trạng thái'],
              rows: [
                {
                  id: 'inv-1',
                  col1: 'SW-CISCO-24P',
                  col2: 'Switch Cisco 24 Port PoE',
                  col3: '3 cái (min 10)',
                  status: 'warning',
                  statusLabel: 'Cần nhập gấp',
                  filterGroup: 'issue',
                },
                {
                  id: 'inv-2',
                  col1: 'PR-HP-4003DN',
                  col2: 'Máy in HP LaserJet 4003dn',
                  col3: '4 cái (min 12)',
                  status: 'warning',
                  statusLabel: 'Cần nhập gấp',
                  filterGroup: 'issue',
                },
                {
                  id: 'inv-3',
                  col1: 'INK-HP-76A',
                  col2: 'Hộp mực chính hãng 76A',
                  col3: '18 hộp (min 40)',
                  status: 'warning',
                  statusLabel: 'Sắp chạm ngưỡng',
                  filterGroup: 'issue',
                },
                {
                  id: 'inv-4',
                  col1: 'UPS-APC-3K',
                  col2: 'Bộ lưu điện APC 3KVA',
                  col3: '19 bộ (min 8)',
                  status: 'ok',
                  statusLabel: 'Đủ tồn kho',
                  filterGroup: 'ready',
                },
              ],
              cursorTargetRowIdx: 0,
              cursorActionLabel: bot.name,
            }
          : INITIAL_THREADS[0].screen,
        terminalLines: [
          `$ runin-agent start --bot=${bot.handle} --isolated`,
          `→ Opening connected systems: ${bot.connectedSystems.slice(0, 3).join(', ')}`,
          `$ mcp.query --intent="${text.slice(0, 48)}"`,
        ],
        activities: [
          {
            id: `act-${Date.now()}`,
            time: nowHHMMSS(),
            type: 'browse',
            text: `Khởi chạy phiên máy tính cô lập cho ${bot.name}`,
          },
        ],
      };

      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newId);
      setCenterMode('thread');
      setComputerOpen(true);
      setInputText('');
      setIsBotWorking(true);

      window.setTimeout(() => {
        const reply: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          botId,
          timestamp: nowHHMM(),
          stepsSummary: `Đã truy vấn ${bot.connectedSystems.slice(0, 2).join(' & ')} · tổng hợp biểu đồ (1,1 giây)`,
          stepsDetail: [
            `Mở ${bot.connectedSystems[0]} trên máy tính cô lập`,
            'Quét dữ liệu mới nhất theo đúng phân quyền vai trò',
            'Tổng hợp biểu đồ trực quan và chuẩn bị đề xuất hành động',
          ],
          text: isInventory
            ? 'Tôi đã quét toàn bộ **1.240 SKU trên eShop**. Hiện có **3 nhóm hàng dưới định mức an toàn** (Switch Cisco 24P, Máy in HP 4003dn, Hộp mực 76A). Dưới đây là biểu đồ mức tồn so với định mức tối thiểu.'
            : `Tôi đã kiểm tra dữ liệu mới nhất từ **${bot.connectedSystems.slice(0, 2).join(' và ')}** cho yêu cầu của bạn. Kết quả tổng hợp được hiển thị ngay bên dưới, kèm màn hình chi tiết bên phải.`,
          chart: {
            title: isInventory
              ? 'So sánh Tồn kho thực tế vs Định mức tối thiểu'
              : 'Tổng hợp chỉ số vận hành 7 ngày gần nhất',
            subtitle: isInventory ? 'Đơn vị: sản phẩm · Dữ liệu eShop' : 'Đơn vị: triệu VNĐ · Dữ liệu hợp nhất',
            unit: isInventory ? 'sp' : 'tr',
            source: `${bot.connectedSystems.slice(0, 2).join(' & ')} · Cập nhật ${nowHHMM()}`,
            primaryLabel: isInventory ? 'Tồn hiện tại' : 'Thực tế',
            secondaryLabel: isInventory ? 'Định mức tối thiểu' : 'Kế hoạch',
            data: isInventory
              ? [
                  { name: 'Switch 24P', primary: 3, secondary: 10 },
                  { name: 'HP 4003dn', primary: 4, secondary: 12 },
                  { name: 'Mực 76A', primary: 18, secondary: 40 },
                  { name: 'UPS 3KVA', primary: 19, secondary: 8 },
                ]
              : [
                  { name: 'Thứ 2', primary: 240, secondary: 220 },
                  { name: 'Thứ 3', primary: 310, secondary: 260 },
                  { name: 'Thứ 4', primary: 285, secondary: 280 },
                  { name: 'Thứ 5', primary: 390, secondary: 310 },
                  { name: 'Thứ 6', primary: 420, secondary: 350 },
                ],
          },
          approval: {
            id: `appr-${Date.now()}`,
            system: isInventory ? 'eShop · Phiếu đề xuất nhập kho' : 'Zalo Nội bộ · Báo cáo Ban Giám đốc',
            actionTitle: isInventory
              ? 'Tạo phiếu đề xuất nhập bổ sung 3 mã SKU thiếu tồn'
              : 'Gửi bản tóm tắt & biểu đồ này cho Ban Giám đốc',
            description: 'Mọi thao tác tạo chứng từ hoặc gửi thông báo ra ngoài luôn hỏi xác nhận của bạn trước.',
            payloadSummary: isInventory
              ? [
                  'Nhập thêm: 10x Switch Cisco 24P, 10x HP 4003dn, 30x Mực 76A',
                  'Dự toán giá vốn theo bảng MISA: 198.500.000 đ',
                ]
              : [
                  'Người nhận: Ban Giám đốc (Zalo Nội bộ & Email)',
                  'Đính kèm: Biểu đồ tương tác + Link kiểm tra trên NocoBase',
                ],
            status: 'pending',
            afterApproveMessage: isInventory
              ? 'Đã tạo phiếu đề xuất nhập kho **#PO-2026-412** trên eShop và chuyển sang bộ phận Mua hàng.'
              : 'Đã gửi báo cáo kèm biểu đồ thành công. Ban Giám đốc đã nhận được thông báo.',
            afterApproveTerminal: [
              isInventory
                ? '$ mcp.eshop.create_po --items=3 --ref=LOW-STOCK'
                : '$ mcp.notify.send_report --to=executive-group',
              '→ 200 OK · Executed & logged to NocoBase audit trail',
            ],
            afterApproveActivity: isInventory
              ? 'Đã tạo phiếu đề xuất nhập kho #PO-2026-412 trên eShop'
              : 'Đã gửi báo cáo & biểu đồ cho Ban Giám đốc',
          },
        };

        setThreads((prev) =>
          prev.map((t) =>
            t.id === newId
              ? {
                  ...t,
                  messages: [...t.messages, reply],
                  terminalLines: [
                    ...t.terminalLines,
                    '→ 200 OK · Rendered inline chart component',
                    '⏸ Waiting for human approval before external write',
                  ],
                  activities: [
                    ...t.activities,
                    {
                      id: `act2-${Date.now()}`,
                      time: nowHHMMSS(),
                      type: 'query',
                      text: `Hoàn tất tổng hợp dữ liệu từ ${bot.connectedSystems[0]}`,
                    },
                    {
                      id: `act3-${Date.now()}`,
                      time: nowHHMMSS(),
                      type: 'approval',
                      text: 'Tạm dừng chờ bạn phê duyệt thao tác tiếp theo',
                    },
                  ],
                }
              : t,
          ),
        );
        setIsBotWorking(false);
      }, 950);
      return;
    }

    // Follow-up inside an existing active thread
    const targetId = activeThread.id;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      timestamp: nowHHMM(),
      text,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetId
          ? {
              ...t,
              updatedAt: nowHHMM(),
              messages: [...t.messages, userMsg],
              terminalLines: [...t.terminalLines, `$ user.followup "${text.slice(0, 52)}"`],
            }
          : t,
      ),
    );
    setInputText('');
    setIsBotWorking(true);
    setComputerOpen(true);

    window.setTimeout(() => {
      const wantsSend =
        text.toLowerCase().includes('gửi') ||
        text.toLowerCase().includes('xuất') ||
        text.toLowerCase().includes('duyệt') ||
        text.toLowerCase().includes('nhắc');

      const botReply: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        botId: activeThread.botId,
        timestamp: nowHHMM(),
        stepsSummary: wantsSend
          ? 'Đã chuẩn bị gói dữ liệu & kiểm tra quyền gửi (0,6 giây)'
          : 'Đã truy xuất chi tiết từ màn hình phần mềm (0,8 giây)',
        text: wantsSend
          ? 'Tôi đã chuẩn bị sẵn nội dung và tệp đính kèm theo yêu cầu của bạn. Vui lòng xác nhận bên dưới trước khi tôi thực hiện gửi đi.'
          : 'Tôi đã lọc lại danh sách chi tiết ngay trên **Màn hình** bên phải. Bạn có thể bấm **Tiếp quản** để tự chọn dòng cần chỉnh sửa, hoặc yêu cầu tôi gửi báo cáo này cho quản lý.',
        approval: wantsSend
          ? {
              id: `appr-fu-${Date.now()}`,
              system: 'Zalo Nội bộ & Email doanh nghiệp',
              actionTitle: `Thực hiện: ${text.length > 52 ? `${text.slice(0, 52)}…` : text}`,
              description: 'Hành động gửi thông tin hoặc ghi dữ liệu ra ngoài luôn cần bạn bấm Cho phép trước.',
              payloadSummary: [
                'Nguồn dữ liệu: Phiên làm việc hiện tại (đã đính kèm biểu đồ)',
                'Ghi nhật ký kiểm toán tự động trên NocoBase',
              ],
              status: 'pending',
              afterApproveMessage: 'Đã thực hiện xong yêu cầu của bạn và lưu nhật ký kiểm toán đầy đủ.',
              afterApproveTerminal: [
                '$ mcp.dispatch.execute --approved-by=user',
                '→ 200 OK · Completed & logged',
              ],
              afterApproveActivity: `Hoàn tất tác vụ đã duyệt: ${text.slice(0, 42)}`,
            }
          : undefined,
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? {
                ...t,
                messages: [...t.messages, botReply],
                terminalLines: [
                  ...t.terminalLines,
                  wantsSend
                    ? '⏸ Waiting for approval: external_dispatch'
                    : '→ Updated live screen filter & highlighted matching rows',
                ],
                activities: [
                  ...t.activities,
                  {
                    id: `afu-${Date.now()}`,
                    time: nowHHMMSS(),
                    type: wantsSend ? 'approval' : 'query',
                    text: wantsSend
                      ? 'Đang chờ bạn xác nhận trước khi gửi đi'
                      : 'Cập nhật dữ liệu chi tiết trên màn hình phần mềm',
                  },
                ],
              }
            : t,
        ),
      );
      setIsBotWorking(false);
    }, 800);
  };

  const handleApprovalDecision = (
    threadId: string,
    messageId: string,
    decision: 'approved' | 'denied',
  ) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const targetMsg = t.messages.find((m) => m.id === messageId);
        const appr = targetMsg?.approval;
        if (!appr || appr.status !== 'pending') return t;

        const updatedMessages = t.messages.map((m) =>
          m.id === messageId && m.approval
            ? { ...m, approval: { ...m.approval, status: decision } }
            : m,
        );

        const followMsg: ChatMessage = {
          id: `res-${Date.now()}`,
          sender: 'bot',
          botId: t.botId,
          timestamp: nowHHMM(),
          stepsSummary:
            decision === 'approved'
              ? `Đã thực thi trên ${appr.system}`
              : `Đã hủy thao tác trên ${appr.system}`,
          text:
            decision === 'approved'
              ? appr.afterApproveMessage
              : 'Đã hủy thao tác theo yêu cầu của bạn. Không có dữ liệu nào bị thay đổi — bạn có thể điều chỉnh lại yêu cầu bất kỳ lúc nào.',
        };

        const newAct: ActivityEntry = {
          id: `act-dec-${Date.now()}`,
          time: nowHHMMSS(),
          type: 'approval',
          text:
            decision === 'approved'
              ? appr.afterApproveActivity
              : `Người dùng từ chối thao tác: ${appr.actionTitle}`,
        };

        return {
          ...t,
          messages: [...updatedMessages, followMsg],
          terminalLines:
            decision === 'approved'
              ? [...t.terminalLines, ...appr.afterApproveTerminal]
              : [...t.terminalLines, '✕ Approval denied by user — aborted safely (0 writes)'],
          activities: [...t.activities, newAct],
        };
      }),
    );

    if (decision === 'approved') {
      setNeedsYou((prev) => prev.filter((item) => item.targetThreadId !== threadId));
      showToast('Đã phê duyệt và thực thi tác vụ an toàn. Nhật ký kiểm toán đã được lưu.');
    } else {
      showToast('Đã từ chối thao tác. Hệ thống giữ nguyên dữ liệu gốc.');
    }
  };

  const handleTakeControl = () => {
    setUserHasControl(true);
    setComputerTab('screen');
    setManualActionsLog([]);
  };

  const handleHandBack = () => {
    setUserHasControl(false);
    const summaryAction =
      manualActionsLog.length > 0
        ? manualActionsLog[manualActionsLog.length - 1]
        : 'Đã kiểm tra trực tiếp màn hình phần mềm';

    if (activeThread) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                activities: [
                  ...t.activities,
                  {
                    id: `hb-${Date.now()}`,
                    time: nowHHMMSS(),
                    type: 'human',
                    text: `Bạn đã tiếp quản (${summaryAction}) và bàn giao lại cho trợ lý`,
                  },
                ],
                terminalLines: [
                  ...t.terminalLines,
                  `[HUMAN_TAKEOVER] ${summaryAction}`,
                  '→ Control handed back to AI assistant',
                ],
                messages:
                  manualActionsLog.length > 0
                    ? [
                        ...t.messages,
                        {
                          id: `hb-msg-${Date.now()}`,
                          sender: 'bot',
                          botId: t.botId,
                          timestamp: nowHHMM(),
                          text: `Tôi đã nhận lại quyền điều khiển sau thao tác của bạn (**${summaryAction}**). Bạn muốn tôi tiếp tục xử lý nhóm dữ liệu vừa chọn không?`,
                        },
                      ]
                    : t.messages,
              }
            : t,
        ),
      );
    }
    showToast('Đã bàn giao lại quyền điều khiển cho Trợ lý AI.');
  };

  const handleScreenFilterChange = (f: 'all' | 'issue' | 'ready') => {
    setScreenFilter(f);
    if (userHasControl) {
      const label = activeThread?.screen.filters.find((x) => x.id === f)?.label ?? f;
      setManualActionsLog((prev) => [...prev, `Lọc tab "${label}"`]);
    }
  };

  const handleSelectScreenRow = (rowId: string) => {
    setSelectedRowId(rowId);
    if (userHasControl) {
      const row = activeThread?.screen.rows.find((r) => r.id === rowId);
      if (row) {
        setManualActionsLog((prev) => [...prev, `Chọn dòng ${row.col1}`]);
      }
    }
  };

  const handleCreateBot = (newBot: WorkspaceBot) => {
    setBots((prev) => [...prev, newBot]);
    showToast(`Đã khởi tạo ${newBot.name} (${newBot.handle}) thành công.`);
  };

  const activeBot = activeThread ? getBot(activeThread.botId) : bots[0];

  const containerHeightClass = embedded
    ? 'h-[660px] rounded-2xl border border-[#dce5f0] shadow-xl overflow-hidden'
    : 'h-[calc(100vh-4rem)] overflow-hidden';

  return (
    <div className={`w-full bg-[#f5f7fb] flex ${containerHeightClass} relative`}>
      {/* =====================================================================
          PANE 1: LEFT SIDEBAR (Threads, Needs You Check-ins, Workspace Nav)
         ===================================================================== */}
      <aside className="hidden md:flex w-[256px] shrink-0 bg-white border-r border-[#dce5f0] flex-col">
        {/* Top New Thread + Search */}
        <div className="p-3 border-b border-[#edf2f8] space-y-2">
          <button
            type="button"
            onClick={() => {
              setCenterMode('new');
              setInputText('');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Giao việc mới</span>
          </button>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#8da5c4] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm phiên làm việc..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#f5f7fb] border border-[#dce5f0] text-xs text-[#1d2d42] placeholder:text-[#8da5c4] focus:outline-none focus:border-[#244ccb]"
            />
          </div>
        </div>

        {/* Scrollable Middle: Needs You + Threads */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
          {/* Proactive "Needs You" Check-ins (OpenBot signature) */}
          {needsYou.length > 0 && (
            <div>
              <div className="px-2 mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#193c83] flex items-center gap-1.5">
                  <Bell className="h-3 w-3 text-[#244ccb]" />
                  Cần bạn xử lý
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800">
                  {needsYou.length}
                </span>
              </div>

              <div className="space-y-1.5">
                {needsYou.map((item) => {
                  const bot = getBot(item.botId);
                  return (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl bg-[#f7faff] border border-[#d6e4fb] hover:border-[#244ccb]/50 transition-all"
                    >
                      <div className="flex items-center gap-1.5">
                        <BotOrb from={bot.orbFrom} to={bot.orbTo} size="sm" />
                        <span className="text-[10px] font-semibold text-[#556579] truncate">
                          {item.watchingSource}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#1d2d42] mt-1.5 leading-snug">
                        {item.title}
                      </div>
                      <p className="text-[11px] text-[#556579] mt-1 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[10px] text-[#8da5c4]">{item.timeAgo}</span>
                        <button
                          type="button"
                          onClick={() => handleOpenNeedsYou(item)}
                          className="px-2.5 py-1 rounded-lg bg-[#193c83] hover:bg-[#244ccb] text-white text-[10px] font-semibold cursor-pointer transition-colors"
                        >
                          Xử lý ngay
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Threads */}
          <div>
            <div className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8da5c4]">
              Phiên làm việc
            </div>
            <div className="space-y-0.5">
              {filteredThreads.map((t) => {
                const bot = getBot(t.botId);
                const isActive = centerMode === 'thread' && t.id === activeThreadId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectThread(t.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl flex items-start gap-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#edf3fc] text-[#193c83] border border-[#d3e2fa]'
                        : 'text-[#1d2d42] hover:bg-[#f5f7fb] border border-transparent'
                    }`}
                  >
                    <div className="mt-0.5">
                      <BotOrb from={bot.orbFrom} to={bot.orbTo} size="sm" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold truncate">{t.title}</span>
                        <span className="text-[10px] font-mono text-[#8da5c4] shrink-0">
                          {t.updatedAt}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#556579] truncate mt-0.5">
                        {bot.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Workspace Navigation */}
        <div className="p-2.5 border-t border-[#edf2f8] space-y-1 bg-[#fafcff]">
          <button
            type="button"
            onClick={() => setCenterMode('bots')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              centerMode === 'bots'
                ? 'bg-[#193c83] text-white'
                : 'text-[#556579] hover:text-[#193c83] hover:bg-[#edf3fc]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Bot className="h-3.5 w-3.5" />
              Đội ngũ Trợ lý AI
            </span>
            <span className={`text-[10px] font-mono ${centerMode === 'bots' ? 'text-sky-200' : 'text-[#8da5c4]'}`}>
              {bots.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCenterMode('connections')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              centerMode === 'connections'
                ? 'bg-[#193c83] text-white'
                : 'text-[#556579] hover:text-[#193c83] hover:bg-[#edf3fc]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Plug className="h-3.5 w-3.5" />
              Kết nối phần mềm
            </span>
            <span className={`text-[10px] font-mono ${centerMode === 'connections' ? 'text-emerald-300' : 'text-emerald-600'}`}>
              {syncSystems.length}/{syncSystems.length}
            </span>
          </button>
        </div>
      </aside>

      {/* =====================================================================
          PANE 2: CENTER CONVERSATION / BOTS / CONNECTIONS
         ===================================================================== */}
      <section className="flex-1 min-w-0 flex flex-col bg-[#f8fafd]">
        {/* Top Bar */}
        <div className="h-12 px-4 bg-white border-b border-[#dce5f0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {centerMode === 'thread' && activeThread ? (
              <>
                <BotOrb from={activeBot.orbFrom} to={activeBot.orbTo} size="sm" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1d2d42] truncate">{activeThread.title}</div>
                  <div className="text-[10px] text-[#556579] truncate">
                    {activeBot.name} · <span className="font-mono">{activeBot.runtime}</span>
                  </div>
                </div>
              </>
            ) : centerMode === 'bots' ? (
              <div className="text-xs font-bold text-[#193c83]">Đội ngũ Trợ lý AI &amp; Kết nối Agent</div>
            ) : centerMode === 'connections' ? (
              <div className="text-xs font-bold text-[#193c83]">Kết nối 6 phần mềm hiện hữu qua MCP</div>
            ) : (
              <div className="text-xs font-bold text-[#193c83]">Phiên làm việc mới</div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {embedded && onExpandFull && (
              <button
                type="button"
                onClick={onExpandFull}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#edf3fc] hover:bg-[#dce8fb] text-[#193c83] text-[11px] font-semibold cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" />
                Mở toàn màn hình
              </button>
            )}

            {centerMode === 'thread' && (
              <button
                type="button"
                onClick={() => setComputerOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                  computerOpen
                    ? 'bg-[#edf3fc] border-[#c8dcfb] text-[#193c83]'
                    : 'bg-white border-[#dce5f0] text-[#556579] hover:text-[#193c83]'
                }`}
              >
                {computerOpen ? (
                  <PanelRightClose className="h-3.5 w-3.5" />
                ) : (
                  <PanelRightOpen className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Máy tính AI</span>
              </button>
            )}
          </div>
        </div>

        {/* CENTER CONTENT BODY */}
        {centerMode === 'new' && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8 flex flex-col items-center justify-center">
            <div className="w-full max-w-2xl space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex justify-center">
                  <RunInOneMark className="h-11 w-11 shadow-sm" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#193c83]">
                  Giao việc cho trợ lý AI
                </h2>
                <p className="text-xs sm:text-sm text-[#556579]">
                  RunIn.One tự chọn đúng trợ lý chuyên môn. Gõ <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#dce5f0] font-mono text-[11px] text-[#193c83]">@</kbd> để chỉ định cụ thể.
                </p>
              </div>

              {/* Centered Composer */}
              <div className="relative bg-white rounded-2xl border border-[#cfdcf0] shadow-sm focus-within:border-[#244ccb] focus-within:ring-2 focus-within:ring-[#244ccb]/10 p-3">
                {mentionOpen && (
                  <div className="absolute left-3 bottom-full mb-2 w-72 bg-white rounded-xl border border-[#dce5f0] shadow-xl p-1.5 z-20">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8da5c4]">
                      Chọn trợ lý chuyên môn
                    </div>
                    {bots.map((b) => (
                      <button
                        key={b.handle}
                        type="button"
                        onClick={() => handlePickMention(b)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#edf3fc] text-left cursor-pointer"
                      >
                        <BotOrb from={b.orbFrom} to={b.orbTo} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1d2d42]">{b.name}</div>
                          <div className="text-[10px] font-mono text-[#556579]">{b.handle}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={inputText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      runPrompt(inputText);
                    }
                  }}
                  placeholder="Ví dụ: Mở eShop và MISA đối soát đơn B2B tuần này, vẽ biểu đồ rồi chuẩn bị xuất VAT..."
                  className="w-full text-sm text-[#1d2d42] placeholder:text-[#8da5c4] focus:outline-none resize-none bg-transparent"
                />

                <div className="mt-2 pt-2 border-t border-[#edf2f8] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {bots.slice(1, 4).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSelectedBotHandle(b.id);
                          setInputText((prev) => (prev.startsWith('@') ? prev : `${b.handle} ${prev}`));
                        }}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#f5f7fb] hover:bg-[#edf3fc] border border-[#dce5f0] text-[11px] font-medium text-[#1d2d42] cursor-pointer"
                      >
                        <BotOrb from={b.orbFrom} to={b.orbTo} size="sm" />
                        <span>{b.name}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => runPrompt(inputText)}
                    disabled={!inputText.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#193c83] hover:bg-[#14316b] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Thực hiện</span>
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 4 Quick Starter Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {QUICK_STARTER_PROMPTS.map((sp) => {
                  const bot = getBot(sp.botId);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => runPrompt(sp.prompt, sp.botId)}
                      className="text-left p-3.5 rounded-xl bg-white border border-[#dce5f0] hover:border-[#244ccb] hover:shadow-xs transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BotOrb from={bot.orbFrom} to={bot.orbTo} size="sm" />
                          <span className="text-xs font-bold text-[#1d2d42] group-hover:text-[#193c83]">
                            {sp.title}
                          </span>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#8da5c4] group-hover:text-[#244ccb]" />
                      </div>
                      <p className="text-[11px] text-[#556579] mt-1.5 line-clamp-2 leading-relaxed">
                        {sp.prompt}
                      </p>
                      <div className="mt-2 text-[10px] font-mono text-[#244ccb]">{sp.tag}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {centerMode === 'bots' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#193c83]">Đội ngũ Trợ lý AI</h2>
                <p className="text-xs text-[#556579] mt-0.5">
                  Mỗi trợ lý có phạm vi phân quyền, kết nối phần mềm và máy tính cô lập riêng. Hỗ trợ nối thêm Agent bên ngoài.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewBotModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-semibold cursor-pointer self-start"
              >
                <Plus className="h-3.5 w-3.5" />
                Tạo trợ lý mới
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {bots.map((b) => (
                <div
                  key={`${b.id}-${b.handle}`}
                  className="p-4 rounded-2xl bg-white border border-[#dce5f0] hover:border-[#244ccb]/50 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <BotOrb from={b.orbFrom} to={b.orbTo} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-sm text-[#1d2d42]">{b.name}</div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                          {b.status === 'watching' ? 'Đang trực nền' : 'Sẵn sàng'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#244ccb]">{b.handle}</div>
                      <p className="text-xs text-[#556579] mt-1.5 leading-relaxed">{b.description}</p>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#edf2f8] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap gap-1">
                      {b.connectedSystems.slice(0, 3).map((sys) => (
                        <span
                          key={sys}
                          className="px-2 py-0.5 rounded-md bg-[#f5f7fb] border border-[#dce5f0] text-[#556579] font-medium"
                        >
                          {sys}
                        </span>
                      ))}
                      {b.connectedSystems.length > 3 && (
                        <span className="px-2 py-0.5 rounded-md bg-[#f5f7fb] text-[#8da5c4]">
                          +{b.connectedSystems.length - 3}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#556579]">
                      {b.isolatedComputer ? (
                        <>
                          <ShieldCheck className="h-3 w-3 text-emerald-600" />
                          Máy tính cô lập
                        </>
                      ) : (
                        <>
                          <Globe className="h-3 w-3 text-[#244ccb]" />
                          Webhook
                        </>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {centerMode === 'connections' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#193c83]">Kết nối phần mềm hiện hữu</h2>
              <p className="text-xs text-[#556579] mt-0.5">
                Giữ nguyên 100% phần mềm công ty đang sử dụng. RunIn.One kết nối qua API / Webhook / MCP với quyền đọc và ghi có kiểm soát.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {syncSystems.map((sys) => (
                <div
                  key={sys.id}
                  className="p-4 rounded-2xl bg-white border border-[#dce5f0] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="font-bold text-sm text-[#1d2d42]">{sys.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#f5f7fb] border border-[#dce5f0] text-[#556579]">
                        {sys.method}
                      </span>
                    </div>
                    <p className="text-xs text-[#556579]">{sys.healthNote}</p>
                    <div className="text-[11px] font-mono text-[#8da5c4]">
                      {sys.recordsCount.toLocaleString('vi-VN')} bản ghi · Đồng bộ {sys.lastSync}
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
                    Đang kết nối
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {centerMode === 'thread' && activeThread && (
          <>
            {/* Message Stream */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
              {activeThread.messages.map((msg) => {
                if (msg.sender === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] bg-[#193c83] text-white px-4 py-2.5 rounded-2xl rounded-tr-sm shadow-xs">
                        <p className="text-xs sm:text-[13px] leading-relaxed">{msg.text}</p>
                        <div className="text-[10px] text-blue-200/80 text-right mt-1 font-mono">
                          {msg.timestamp}
                        </div>
                      </div>
                    </div>
                  );
                }

                const bot = getBot(msg.botId ?? activeThread.botId);
                const isStepsExpanded = !!expandedSteps[msg.id];

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <BotOrb from={bot.orbFrom} to={bot.orbTo} size="md" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-3">
                      {/* Bot Name + Collapsible Steps Pill */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#1d2d42]">{bot.name}</span>
                        <span className="text-[10px] font-mono text-[#8da5c4]">{msg.timestamp}</span>
                      </div>

                      {msg.stepsSummary && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSteps((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#dce5f0] hover:border-[#244ccb]/50 text-[11px] font-medium text-[#556579] cursor-pointer transition-colors"
                          >
                            {isStepsExpanded ? (
                              <ChevronDown className="h-3 w-3 text-[#244ccb]" />
                            ) : (
                              <ChevronRight className="h-3 w-3 text-[#244ccb]" />
                            )}
                            <span>{msg.stepsSummary}</span>
                          </button>

                          {isStepsExpanded && msg.stepsDetail && (
                            <div className="mt-2 pl-3 border-l-2 border-[#c8dcfb] space-y-1">
                              {msg.stepsDetail.map((step, i) => (
                                <div key={i} className="text-[11px] text-[#556579] flex items-start gap-1.5">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0 mt-0.5" />
                                  <span>{step}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Main Prose */}
                      <p className="text-xs sm:text-[13px] text-[#1d2d42] leading-relaxed">
                        {renderBoldText(msg.text)}
                      </p>

                      {/* INLINE GENERATIVE UI CHART (OpenBot Moment #3) */}
                      {msg.chart && (
                        <div className="bg-white rounded-2xl border border-[#dce5f0] p-4 shadow-2xs space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div>
                              <div className="text-xs sm:text-sm font-bold text-[#193c83]">
                                {msg.chart.title}
                              </div>
                              <div className="text-[11px] text-[#556579]">{msg.chart.subtitle}</div>
                            </div>
                            <div className="flex items-center gap-3 text-[10px] font-semibold">
                              <span className="inline-flex items-center gap-1 text-[#193c83]">
                                <span className="h-2 w-2 rounded-xs bg-[#193c83]" />
                                {msg.chart.primaryLabel}
                              </span>
                              {msg.chart.secondaryLabel && (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <span className="h-2 w-2 rounded-xs bg-amber-500" />
                                  {msg.chart.secondaryLabel}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="h-44 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={msg.chart.data}
                                margin={{ top: 6, right: 8, left: -18, bottom: 0 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="#edf2f8" vertical={false} />
                                <XAxis
                                  dataKey="name"
                                  tick={{ fontSize: 10, fill: '#556579' }}
                                  axisLine={{ stroke: '#dce5f0' }}
                                  tickLine={false}
                                />
                                <YAxis
                                  tick={{ fontSize: 10, fill: '#8da5c4' }}
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <Tooltip
                                  contentStyle={{
                                    borderRadius: '10px',
                                    border: '1px solid #dce5f0',
                                    fontSize: '11px',
                                  }}
                                />
                                <Bar
                                  dataKey="primary"
                                  name={msg.chart.primaryLabel}
                                  fill="#193c83"
                                  radius={[6, 6, 0, 0]}
                                  maxBarSize={36}
                                />
                                {msg.chart.secondaryLabel && (
                                  <Bar
                                    dataKey="secondary"
                                    name={msg.chart.secondaryLabel}
                                    fill="#f59e0b"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={36}
                                  />
                                )}
                              </BarChart>
                            </ResponsiveContainer>
                          </div>

                          <div className="pt-2 border-t border-[#edf2f8] flex items-center justify-between text-[10px] text-[#8da5c4]">
                            <span>Nguồn: {msg.chart.source}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setComputerOpen(true);
                                setComputerTab('screen');
                              }}
                              className="text-[#244ccb] hover:underline font-semibold cursor-pointer"
                            >
                              Xem bảng gốc trên Máy tính AI
                            </button>
                          </div>
                        </div>
                      )}

                      {/* INLINE HITL APPROVAL GATE (OpenBot Moment #4) */}
                      {msg.approval && (
                        <div
                          className={`rounded-2xl border p-4 transition-all ${
                            msg.approval.status === 'pending'
                              ? 'bg-white border-[#bfd4f7] shadow-xs'
                              : msg.approval.status === 'approved'
                                ? 'bg-emerald-50/60 border-emerald-200'
                                : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  msg.approval.status === 'pending'
                                    ? 'bg-blue-50 text-[#244ccb]'
                                    : msg.approval.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {msg.approval.status === 'approved' ? (
                                  <Check className="h-4 w-4" />
                                ) : (
                                  <ShieldAlert className="h-4 w-4" />
                                )}
                              </div>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#244ccb]">
                                  {msg.approval.status === 'pending'
                                    ? `Chờ bạn phê duyệt · ${msg.approval.system}`
                                    : msg.approval.status === 'approved'
                                      ? `Đã phê duyệt · ${msg.approval.system}`
                                      : `Đã từ chối · ${msg.approval.system}`}
                                </div>
                                <div className="text-xs sm:text-sm font-bold text-[#1d2d42] mt-0.5">
                                  {msg.approval.actionTitle}
                                </div>
                                <p className="text-[11px] text-[#556579] mt-0.5">
                                  {msg.approval.description}
                                </p>
                              </div>
                            </div>
                          </div>

                          <ul className="mt-2.5 pl-9 space-y-1">
                            {msg.approval.payloadSummary.map((line, i) => (
                              <li key={i} className="text-[11px] text-[#1d2d42] flex items-center gap-1.5">
                                <span className="h-1 w-1 rounded-full bg-[#244ccb]" />
                                {line}
                              </li>
                            ))}
                          </ul>

                          {msg.approval.status === 'pending' && (
                            <div className="mt-3.5 pl-9 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleApprovalDecision(activeThread.id, msg.id, 'approved')
                                }
                                className="px-3.5 py-1.5 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-semibold cursor-pointer transition-colors"
                              >
                                Cho phép 1 lần
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleApprovalDecision(activeThread.id, msg.id, 'denied')
                                }
                                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-[#dce5f0] text-[#556579] hover:text-[#1d2d42] text-xs font-semibold cursor-pointer transition-colors"
                              >
                                Từ chối
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Quick Follow-up Suggestions */}
                      {msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.followUpSuggestions.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => runPrompt(s)}
                              className="px-2.5 py-1 rounded-full bg-white hover:bg-[#edf3fc] border border-[#dce5f0] hover:border-[#244ccb]/40 text-[11px] font-medium text-[#193c83] cursor-pointer transition-colors"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isBotWorking && (
                <div className="flex items-center gap-2.5 text-xs text-[#556579] pl-10">
                  <Loader2 className="h-3.5 w-3.5 text-[#244ccb] animate-spin" />
                  <span>Trợ lý đang thao tác trên Máy tính AI…</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Bottom Follow-up Composer */}
            <div className="p-3 bg-white border-t border-[#dce5f0] shrink-0">
              <div className="relative flex items-center gap-2 bg-[#f5f7fb] rounded-xl border border-[#dce5f0] focus-within:border-[#244ccb] focus-within:bg-white px-3 py-2 transition-colors">
                {mentionOpen && (
                  <div className="absolute left-0 bottom-full mb-2 w-64 bg-white rounded-xl border border-[#dce5f0] shadow-xl p-1.5 z-20">
                    {bots.map((b) => (
                      <button
                        key={b.handle}
                        type="button"
                        onClick={() => handlePickMention(b)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#edf3fc] text-left cursor-pointer"
                      >
                        <BotOrb from={b.orbFrom} to={b.orbTo} size="sm" />
                        <span className="text-xs font-semibold text-[#1d2d42]">{b.name}</span>
                        <span className="text-[10px] font-mono text-[#8da5c4] ml-auto">{b.handle}</span>
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      runPrompt(inputText);
                    }
                  }}
                  placeholder="Nhập yêu cầu tiếp theo hoặc gõ @ để gọi trợ lý khác..."
                  className="flex-1 bg-transparent text-xs sm:text-sm text-[#1d2d42] placeholder:text-[#8da5c4] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => runPrompt(inputText)}
                  disabled={!inputText.trim() || isBotWorking}
                  className="p-2 rounded-lg bg-[#193c83] hover:bg-[#14316b] disabled:opacity-40 text-white cursor-pointer disabled:cursor-not-allowed"
                  title="Gửi yêu cầu"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* =====================================================================
          PANE 3: RIGHT-SIDE "MÁY TÍNH AI" DRAWER (Screen | Terminal + Activity)
         ===================================================================== */}
      {centerMode === 'thread' && activeThread && computerOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-[#0a1836]/35 backdrop-blur-[1px] lg:hidden"
            onClick={() => setComputerOpen(false)}
          />
          <aside className="fixed lg:static inset-y-0 right-0 z-30 flex w-[92vw] max-w-[420px] lg:w-[390px] xl:w-[430px] shrink-0 bg-white border-l border-[#dce5f0] flex-col shadow-2xl lg:shadow-none">
          {/* Header: Computer + Screen/Terminal Switcher */}
          <div className="h-12 px-3.5 border-b border-[#dce5f0] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#193c83]" />
              <span className="text-xs font-bold text-[#1d2d42]">Máy tính AI</span>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 bg-[#f5f7fb] p-0.5 rounded-lg border border-[#dce5f0]">
                <button
                  type="button"
                  onClick={() => setComputerTab('screen')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                    computerTab === 'screen'
                      ? 'bg-white text-[#193c83] shadow-2xs'
                      : 'text-[#556579] hover:text-[#193c83]'
                  }`}
                >
                  <Monitor className="h-3 w-3" />
                  Màn hình
                </button>
                <button
                  type="button"
                  onClick={() => setComputerTab('terminal')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                    computerTab === 'terminal'
                      ? 'bg-white text-[#193c83] shadow-2xs'
                      : 'text-[#556579] hover:text-[#193c83]'
                  }`}
                >
                  <TerminalIcon className="h-3 w-3" />
                  Terminal
                </button>
              </div>
              <button
                type="button"
                onClick={() => setComputerOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-[#556579] hover:bg-[#f5f7fb] cursor-pointer"
                title="Đóng Máy tính AI"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Control Status Strip + Take Control Button (OpenBot Moment #5) */}
          <div className="px-3.5 py-2.5 bg-[#fafcff] border-b border-[#edf2f8] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  userHasControl
                    ? 'bg-[#244ccb]'
                    : isBotWorking
                      ? 'bg-amber-500 animate-pulse'
                      : 'bg-emerald-500'
                }`}
              />
              <span className="text-[11px] font-medium text-[#556579] truncate">
                {userHasControl
                  ? 'Bạn đang điều khiển màn hình'
                  : isBotWorking
                    ? 'Trợ lý đang thao tác…'
                    : 'Trợ lý đang nắm quyền điều khiển'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleTakeControl}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-[#edf3fc] border border-[#cfdcf0] text-[11px] font-semibold text-[#193c83] cursor-pointer shrink-0 transition-colors"
            >
              <Hand className="h-3 w-3 text-[#244ccb]" />
              Tiếp quản
            </button>
          </div>

          {/* Live Viewport: Screen or Terminal */}
          <div className="flex-1 min-h-0 p-3 overflow-y-auto bg-[#f5f7fb]">
            {computerTab === 'screen' ? (
              <ComputerScreenView
                screen={activeThread.screen}
                activeFilter={screenFilter}
                onFilterChange={handleScreenFilterChange}
                selectedRowId={selectedRowId}
                onSelectRow={handleSelectScreenRow}
                userHasControl={false}
                isBotWorking={isBotWorking}
                botColor={activeBot.orbFrom}
              />
            ) : (
              <div className="h-full min-h-[260px] rounded-xl bg-[#0b1528] text-slate-200 p-3.5 font-mono text-[11px] leading-relaxed overflow-y-auto border border-[#1e3154]">
                <div className="flex items-center justify-between text-[10px] text-slate-400 pb-2 mb-2 border-b border-white/10">
                  <span>runin.one · phiên cô lập</span>
                  <span className="text-emerald-400">CONNECTED</span>
                </div>
                {activeThread.terminalLines.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith('$')
                        ? 'text-sky-300 mt-1.5'
                        : line.startsWith('⏸')
                          ? 'text-amber-300 mt-1'
                          : line.startsWith('✕')
                            ? 'text-rose-300 mt-1'
                            : line.startsWith('[HUMAN')
                              ? 'text-emerald-300 mt-1'
                              : 'text-slate-300'
                    }
                  >
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Activity Log */}
          <div className="h-44 border-t border-[#dce5f0] bg-white flex flex-col shrink-0">
            <div className="px-3.5 py-2 border-b border-[#edf2f8] flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#1d2d42] flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[#244ccb]" />
                Hoạt động
              </span>
              <span className="text-[10px] font-mono text-[#8da5c4]">
                {activeThread.activities.length} bước
              </span>
            </div>
            <div className="flex-1 overflow-y-auto px-3.5 py-2 space-y-2">
              {activeThread.activities.map((act) => (
                <div key={act.id} className="flex items-start gap-2 text-[11px]">
                  <span className="font-mono text-[10px] text-[#8da5c4] shrink-0 mt-0.5">
                    {act.time}
                  </span>
                  {act.type === 'file' ? (
                    <FileText className="h-3 w-3 text-[#244ccb] shrink-0 mt-0.5" />
                  ) : act.type === 'human' ? (
                    <Hand className="h-3 w-3 text-emerald-600 shrink-0 mt-0.5" />
                  ) : act.type === 'approval' ? (
                    <Lock className="h-3 w-3 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <Globe className="h-3 w-3 text-[#556579] shrink-0 mt-0.5" />
                  )}
                  <span className="text-[#1d2d42] leading-snug">{act.text}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
        </>
      )}

      {/* =====================================================================
          INTERACTIVE "TIẾP QUẢN" (TAKE CONTROL) MODAL OVERLAY
         ===================================================================== */}
      {userHasControl && activeThread && (
        <div className="fixed inset-0 z-50 bg-[#0a1836]/65 backdrop-blur-xs p-4 sm:p-8 flex items-center justify-center">
          <div className="w-full max-w-6xl h-[82vh] bg-[#f5f7fb] rounded-2xl border border-[#244ccb]/40 shadow-2xl overflow-hidden flex flex-col lg:flex-row">
            {/* Expanded Live Interactive Screen */}
            <div className="flex-1 min-w-0 p-4 flex flex-col">
              <ComputerScreenView
                screen={activeThread.screen}
                activeFilter={screenFilter}
                onFilterChange={handleScreenFilterChange}
                selectedRowId={selectedRowId}
                onSelectRow={handleSelectScreenRow}
                userHasControl={true}
                expanded={true}
                botColor={activeBot.orbFrom}
              />
            </div>

            {/* Right Control Strip (Exact OpenBot "You have control / Hand back") */}
            <div className="w-full lg:w-72 bg-white border-t lg:border-t-0 lg:border-l border-[#dce5f0] p-5 flex flex-col justify-between gap-4 shrink-0">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#193c83] text-[11px] font-bold">
                    <span className="h-2 w-2 rounded-full bg-[#244ccb] animate-pulse" />
                    Bạn đang điều khiển
                  </span>
                  <button
                    type="button"
                    onClick={handleHandBack}
                    className="p-1 rounded-lg text-[#556579] hover:bg-[#f5f7fb] cursor-pointer"
                    title="Đóng và bàn giao lại"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#1d2d42]">
                    Trợ lý đang tạm dừng chờ bạn
                  </h3>
                  <p className="text-xs text-[#556579] mt-1 leading-relaxed">
                    Bạn có thể bấm trực tiếp các tab lọc hoặc chọn từng dòng trên màn hình phần mềm bên trái. Khi xong, bấm <strong>Bàn giao lại</strong> để trợ lý tiếp tục.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#f5f7fb] border border-[#dce5f0] space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#556579]">
                    Thao tác vừa ghi nhận
                  </div>
                  {manualActionsLog.length === 0 ? (
                    <div className="text-[11px] text-[#8da5c4]">
                      Chưa có thao tác nào. Hãy thử bấm tab lọc trên màn hình bên trái.
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {manualActionsLog.slice(-4).map((item, idx) => (
                        <li key={idx} className="text-[11px] text-[#193c83] font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleHandBack}
                className="w-full py-2.5 px-4 rounded-xl bg-[#193c83] hover:bg-[#14316b] text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
              >
                Bàn giao lại cho Trợ lý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* + Create New Bot / Connect External Agent Modal */}
      <NewBotModal
        open={newBotModalOpen}
        onClose={() => setNewBotModalOpen(false)}
        onCreateBot={handleCreateBot}
      />
    </div>
  );
};
