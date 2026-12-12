export type AppMode = 'pitch' | 'app';

export type PitchStepId = 'presentation' | 'overview' | 'workspace' | 'workday' | 'how-it-works' | 'roi' | 'capabilities';

export type RoleId = 'ceo' | 'bidding' | 'sales' | 'accounting';

export type TabId =
  | 'presentation'
  | 'overview'
  | 'workspace'
  | 'how-it-works'
  | 'workday'
  | 'executive'
  | 'bidding'
  | 'sales'
  | 'accounting'
  | 'catalog'
  | 'knowledge'
  | 'integration'
  | 'roi'
  | 'capabilities';

export type AiModelMode = 'onprem-private' | 'cloud-standard';

export interface RoleMeta {
  id: RoleId;
  name: string;
  shortName: string;
  personName: string;
  department: string;
  defaultTab: TabId;
  permissions: string[];
  description: string;
  accentBg: string;
  accentText: string;
}

export interface TenderLineItem {
  id: string;
  requestedName: string;
  requestedSpec: string;
  quantity: number;
  unit: string;
  matchedSku: string;
  matchedName: string;
  eshopStock: number;
  misaCost: number;
  suggestedPrice: number;
  status: 'ok' | 'low_stock' | 'mismatch';
  aiNote: string;
  alternative?: {
    sku: string;
    name: string;
    eshopStock: number;
    misaCost: number;
    suggestedPrice: number;
    reason: string;
  };
  alternativeApplied?: boolean;
}

export interface TenderPackage {
  id: string;
  code: string;
  title: string;
  client: string;
  deadline: string;
  estimatedBudget: number;
  sourceFile: string;
  status: 'new' | 'analyzed' | 'pending_approval' | 'approved' | 'rejected';
  aiConfidence: number;
  lines: TenderLineItem[];
  citations: { source: string; detail: string }[];
  submittedAt?: string;
}

export interface ApprovalItem {
  id: string;
  type: 'tender' | 'discount' | 'budget';
  tenderId?: string;
  title: string;
  requester: string;
  department: string;
  value: number;
  estimatedMarginPct: number;
  summary: string;
  sources: string[];
  status: 'pending' | 'approved' | 'revision';
  createdAt: string;
  decisionNote?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  assigneeRole: 'sales' | 'accounting' | 'bidding';
  assigneeName: string;
  assignedBy: string;
  priority: 'high' | 'medium';
  dueDate: string;
  status: 'todo' | 'in_progress' | 'done';
  sourceRef: string;
  isNewFromApproval?: boolean;
}

export interface ZaloMessage {
  id: string;
  sender: 'customer' | 'staff';
  text: string;
  time: string;
}

export interface ZaloThread {
  id: string;
  customerName: string;
  company: string;
  tag: string;
  unread: boolean;
  messages: ZaloMessage[];
  aiSuggestion: {
    sku: string;
    productName: string;
    stock: number;
    unitPrice: number;
    replyDraft: string;
    sourceNote: string;
  };
  draftOrderCreated?: boolean;
}

export interface InvoiceReconciliation {
  id: string;
  orderCode: string;
  customer: string;
  eshopTotal: number;
  misaTotal: number;
  status: 'matched' | 'mismatch' | 'invoiced';
  note: string;
  date: string;
}

export interface SyncSystem {
  id: string;
  name: string;
  category: string;
  method: string;
  direction: string;
  recordsCount: number;
  lastSync: string;
  status: 'online' | 'syncing' | 'warning';
  healthNote: string;
}

export interface AutomationJob {
  id: string;
  name: string;
  schedule: string;
  channel: string;
  enabled: boolean;
  lastRun: string;
  description: string;
}

export interface DepartmentQuota {
  department: string;
  usedUsd: number;
  limitUsd: number;
  requests: number;
  preferredModel: string;
}

export interface LearnedMemoryItem {
  id: string;
  category: 'Đấu thầu' | 'Kế toán MISA' | 'Kinh doanh' | 'Điều hành';
  rule: string;
  source: string;
  learnedAt: string;
  isNew?: boolean;
}
