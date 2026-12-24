export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch("/api/v1" + path, {
    credentials: "include",
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (!res.ok) {
    let detail = "Có lỗi xảy ra, vui lòng thử lại.";
    try {
      const b = await res.json();
      if (typeof b.detail === "string") detail = b.detail;
    } catch {}
    throw new ApiError(res.status, detail);
  }
  return res.json() as Promise<T>;
}

export type Role = "staff" | "lead" | "ceo" | "admin";
export interface OrgRef { organization_id: number; slug: string; name: string; org_type: string; role: Role }
export interface Me {
  user: { id: number; email: string; full_name: string; title: string; department: string };
  organization: { id: number; slug: string; name: string; org_type: string; domain: string };
  role: Role;
  organizations: OrgRef[];
}
export interface MenuItem { key: string; label: string; href: string; icon: string; badge: number | null }
export interface NavPreferences { pins: string[]; hidden: string[]; closed_groups: string[]; pinned_agents: string[] }
export interface PinnedProject { id: number; code: string; name: string }
export interface AgentBrief { agent_key: string; name: string; department: string; tag?: string; color?: string; hint?: string }
export interface MenuGroup { title: string; icon?: string; badge?: number | null; items: MenuItem[]; subgroups?: { title: string; items: MenuItem[] }[] }
export interface Bootstrap {
  organization: { id: number; name: string; org_type: string; domain: string };
  role: Role;
  menu: MenuGroup[];
  nav_preferences?: NavPreferences;
  pinned_projects?: PinnedProject[];
  agents_brief?: AgentBrief[];
  summary: { pending_approvals: number; listening_waiting?: number; inbox_unread?: number };
}
export interface AppItem {
  app_key: string; name: string; department: string; icon: string; tone: string; description: string; category: string;
  agent_key: string; source_label: string; review_rule: string; example_prompt: string; allowed_roles: Role[]; enabled: boolean;
}
export interface RequestItem {
  id: number; request_code: string; app_key: string; title: string; payload: Record<string, unknown>; status: string;
  version: number; created_by: string; created_by_id: number; created_at: string | null; updated_at: string | null;
}
export interface ApprovalSnapshot { title?: string; payload?: Record<string, unknown> }
export interface ExceptionInfo {
  code: string; reasons: string[]; sla_hours: number; escalated_to: string; rule_ref?: string;
}
export interface ApprovalItem {
  id: number; request_id: number; request_code: string; app_key?: string; quote_id?: number | null; title: string; app_name: string; payload: Record<string, unknown>;
  created_by: string; created_by_id: number; department?: string; assigned_role?: string; exception?: ExceptionInfo | null;
  version: number; decision: string; can_revise: boolean;
  previous_snapshot: ApprovalSnapshot | null; comment: string; decided_by: string | null; decided_at: string | null; created_at: string | null;
}
export interface QuoteLineItem {
  sku: string; name: string; qty: number; unit_price_vnd: number; vat_rate: number;
  line_subtotal_vnd: number; line_vat_vnd: number; line_total_vnd: number;
}
export interface DeliveryBatch { batch: string; date: string; location: string; note: string }
export interface QuoteItem {
  id: number; quote_code: string; customer_id: number; customer_name: string; request_id: number | null;
  title: string; version: number; status: string; items: QuoteLineItem[]; delivery_schedule: DeliveryBatch[];
  subtotal_vnd: number; vat_total_vnd: number; grand_total_vnd: number; note: string; created_by: string; created_at: string | null;
}
export interface CustomerQuoteSummary {
  id: number; quote_code: string; title: string; version: number; status: string; items_count: number;
  delivery_batches: number; subtotal_vnd: number; vat_total_vnd: number; grand_total_vnd: number; created_at: string | null;
}
export interface CustomerContractSummary {
  id: number; code: string; title: string; kind: string; status: string; value_vnd: number; created_at: string | null;
}
export interface Customer {
  id: number; customer_code: string; name: string; segment: string; contact_name: string; contact_phone: string;
  open_opportunities_vnd: number; active_quotes_vnd: number; debt_total_vnd: number | null; debt_overdue_vnd: number | null;
  misa_vouchers: { code: string; date: string; amount: number; status: string }[]; financial_access: boolean; financial_note: string | null; status: string;
  quotes?: CustomerQuoteSummary[]; contracts?: CustomerContractSummary[]; listening_count?: number;
}
export interface ListeningConversation {
  id: number; external_thread_id: string; channel: string; channel_label: string; sender_name: string; sender_phone: string;
  customer_id: number | null; customer_name: string | null; intent: string; intent_label: string; status: string;
  ai_paused: boolean; paused_by: string | null; paused_at: string | null; draft_reply: string;
  draft_citations: { n: number; document_id: number; document_title: string; version: string; section_title: string; location_label: string }[];
  linked_request_code: string; last_message: string; last_message_at: string | null;
}
export interface ListeningMessage {
  id: number; direction: "inbound" | "outbound"; sender_type: string; sender_name: string;
  content: string; delivery_status: string; created_at: string | null;
}
export interface ListeningStats {
  total: number; waiting_approval: number; human_handling: number; ai_paused_count: number; resolved: number;
}
export interface Agent {
  id: number; agent_key: string; name: string; department: string; description: string; system_prompt: string;
  autonomy_max: string; autonomy_current: string; scope: string; enabled: boolean; allowed_tools: string[];
  agenticos_agent_id?: string; tag?: string; color?: string; hint?: string;
}
export interface Today {
  my_tasks: RequestItem[]; waiting: RequestItem[]; needs_action: { approval_id: number; request_code: string; title: string }[];
  agents: { agent_key: string; name: string; department: string }[];
  to_read: { id: number; title: string; version: string; effective_date: string; issuer: string }[];
}

export interface KnowledgeCollection { id: number; slug: string; name: string; description: string; scope: string; doc_count: number }
export interface DocumentItem {
  id: number; title: string; filename: string; collection_id: number | null; collection_name: string; scope: string; security_level: string;
  allowed_roles: Role[]; issuer: string; effective_date: string; version: string; current_version: number; index_status: string;
  owner: string; owner_user_id: number; updated_at: string | null;
}
export interface DocumentDetail extends DocumentItem {
  can_manage: boolean;
  sections: { chunk_index: number; section_title: string; location_label: string; content: string }[];
  versions: { version: string; byte_size: number; created_at: string | null }[];
}
export interface CitationHit {
  n: number; document_id: number; document_title: string; version: string; effective_date: string; issuer: string; security_level: string;
  chunk_index: number; section_title: string; location_label: string; excerpt: string; score: number;
  url?: string; kind?: "kb" | "web";
}
export interface SearchResult { grounded_answer: string; citations: CitationHit[]; searched_doc_count: number }
export const LEVEL_LABEL: Record<string, string> = { public: "Công khai", internal: "Nội bộ", sensitive: "Nhạy cảm", confidential: "Mật" };

export interface ChatThread { id: number; title: string; agent_key: string; updated_at: string | null }
export interface ChatStep { label: string; detail?: string }
export interface ChatDraft {
  request_id?: number;
  request_code: string;
  title: string;
  status: string;
  app_key: string;
  app_name?: string;
  form_fields?: { label: string; value: string }[];
  summary_text?: string;
  exception?: { code: string; reasons?: string[] } | null;
}
export interface ChatAttachmentItem {
  attachment_id: string;
  filename: string;
  size_bytes: number;
  excerpt_preview: string;
  extracted_text: string;
}
export interface SlaItem {
  id: number;
  request_id: number;
  request_code: string;
  title: string;
  app_name: string;
  created_by: string;
  decision: string;
  sla_hours: number;
  elapsed_hours: number;
  remaining_hours: number;
  sla_status: "on_time" | "near_due" | "overdue" | "met" | "breached";
  has_exception: boolean;
  created_at: string | null;
}
export interface SlaResponse {
  summary: {
    total: number;
    pending_count: number;
    decided_count: number;
    avg_hours: number;
    on_time_rate_pct: number;
    overdue_count: number;
    near_due_count: number;
  };
  items: SlaItem[];
}
export interface ChatPlanStep {
  id: string;
  label: string;
  status: "running" | "done" | "skipped";
}
export interface ChatArtifact {
  type: "quote_simulator" | "debt_board" | "draft_document" | "knowledge_brief";
  title: string;
  customer_name?: string;
  customer_in_crm?: boolean;
  customer_id?: number | null;
  amount_vnd?: number;
  discount_pct?: number;
  margin_pct?: number;
  authority_matrix?: { max_discount_pct: number; min_margin_pct: number; bod_expense_vnd: number; bod_bid_vnd: number; sla_hours: number };
  draft?: ChatDraft | null;
  customers?: Customer[];
  citations?: CitationHit[];
  catalog?: { id: number; title: string; issuer: string; version: string }[];
}
export interface ChatTeamMember {
  agent_key: string;
  tag: string;
  name: string;
  color: string;
  clause: string;
  depends?: boolean;
}
export interface ChatAgentCard {
  agent_key: string;
  tag: string;
  name: string;
  color: string;
  clause: string;
  status: "running" | "done";
  summary: string;
  highlights?: string[];
}
export interface ChatMsg {
  id: number | string; db_id?: number; role: "user" | "assistant"; content: string; steps?: ChatStep[]; citations?: CitationHit[]; draft?: ChatDraft | null;
  files?: ChatExportFile[];
  plan?: ChatPlanStep[]; artifact?: ChatArtifact | null; team?: ChatTeamMember[]; agent_cards?: ChatAgentCard[];
  model_used?: string; tokens?: number; route_type?: string; agenticos_run_id?: string; streaming?: boolean;
}
export interface UsageRow { name: string; calls: number; tokens: number; cost_usd: number }
export interface MonitoringCores {
  nocobase: { online: boolean; url: string; counts: Record<string, number>; org_counts?: Record<string, number> };
  agenticos: { online: boolean; url: string; synced_agents: number; total_agents?: number };
  litellm: { online: boolean; model: string; mode?: string; local_model?: string; cloud_model?: string };
  ollama?: { online: boolean; models: string[]; url: string };
}
export interface MonitoringSummary {
  requests_by_status: Record<string, number>;
  usage: { total_calls: number; direct_calls: number; cloud_calls: number; local_calls: number; prompt_tokens: number; completion_tokens: number; cost_usd: number };
  by_department: UsageRow[]; by_agent: UsageRow[]; mcp: { online: boolean; mode: string };
  mcp_adapters: { id: string; name: string; status: string }[]; cores?: MonitoringCores;
  services_health?: Record<string, string>; scope: string;
}
export interface AgentTraceItem {
  id: number; trace_id: string; user_role: string; thread_id: number | null;
  intent: string; persona: string; prompt_preview: string; agent_keys: string[];
  spans: Record<string, number>; kb_count: number; web_count: number;
  tokens: number; eval_score: number; eval_flags: string[]; route_type: string;
  status: string; created_at: string | null;
}
export interface EvalSummary {
  total_traces: number; avg_total_ms: number; p50_total_ms: number; p95_total_ms: number;
  avg_ttft_ms: number; avg_eval_score: number; clean_pass_rate_pct: number;
  rag_hit_rate_pct: number; web_hit_rate_pct: number; rbac_blocks: number;
  embedder: { model: string; neural_active: boolean; dim: number };
  by_intent: { intent: string; count: number; avg_ms: number; avg_score: number }[];
}
export interface AuditLogItem {
  id: number; action: string; action_label: string; actor_name: string; actor_email: string;
  actor_role: string; resource_type: string; resource_id: string; metadata: Record<string, unknown>; created_at: string | null;
}
export interface AdminUser {
  id: number; email: string; full_name: string; title: string; department: string; role: Role; is_active: boolean;
}
export interface SyncNocoBaseResult {
  ok: boolean; pulled_customers: number; pulled_quotes: number; pushed_customers: number; pushed_quotes: number;
}
export interface InboxItem {
  id: number; source: string; sender_name: string; sender_title: string; subject: string; body: string;
  is_unread: boolean; is_pinned: boolean; linked_project: string; created_at: string | null;
  ai_category?: string; ai_category_label?: string; ai_priority?: string; ai_priority_label?: string;
  ai_agent_key?: string; ai_agent_label?: string; ai_intent_summary?: string;
  ai_suggested_action?: string; ai_risk_reasons?: string[]; is_promotional?: boolean;
}
export interface ProjectItem {
  id: number; code: string; name: string; department: string; owner_name: string; status: string;
  progress_pct: number; deadline: string; summary: string; is_pinned: boolean; created_at: string | null;
}
export interface TaskItem {
  id: number; project_id: number | null; title: string; detail: string; assignee_name: string;
  priority: string; status: string; due_label: string; is_goal: boolean; created_at: string | null;
}
export interface CalendarEventItem {
  id: number; title: string; event_date: string; time_range: string; location: string;
  attendees: string[]; project_code: string; note: string;
}
export interface TableResult {
  resource: string; source: string; rows: Record<string, unknown>[]; total: number; nocobase_url: string;
}
export interface WatchItem {
  id: number; code: string; title: string; issuer: string; category: string; effective_date: string;
  impact_summary: string; status: string; document_id: number | null;
}
export interface LearningItem {
  id: number; document_id: number | null; title: string; issuer: string; duration_min: number; summary: string;
  questions: { q: string; options: string[] }[]; status: string; score: number | null;
}
export interface WorkflowItem {
  id: number; name: string; trigger_label: string; steps: string[]; requires_approval: boolean;
  agent_key: string; enabled: boolean; run_count: number; last_run_at: string | null;
}
export interface RoutineItem {
  id: number; name: string; schedule_label: string; agent_key: string; prompt: string;
  enabled: boolean; last_run_at: string | null; last_status: string;
}
export interface SkillItem {
  id: number; skill_key: string; name: string; category: string; description: string;
  tool_scope: string; requires_approval: boolean; enabled: boolean;
}
export interface LibraryTemplate {
  key: string; name: string; department: string; category: string; description: string;
  system_prompt: string; autonomy: string; installed: boolean;
}
export interface ConnectionItem {
  id: string; name: string; category: string; status: string; endpoint: string; note: string;
}
export interface AuthorityMatrix {
  max_discount_pct: number;
  min_margin_pct: number;
  bod_expense_vnd: number;
  bod_bid_vnd: number;
  sla_hours: number;
  urgent_sla_hours: number;
}
export interface SecurityPolicy {
  pii_masking: boolean; autonomy_ceiling: string; require_approval_external_send: boolean;
  blocked_keywords: string[]; session_hours: number; authority_matrix?: AuthorityMatrix;
}
export interface BoardKpiItem {
  code: string; name: string; value_label: string; status: "green" | "amber" | "red";
  owner: string; rule_code: string; trigger_action: string;
}
export interface BoardDecisionItem {
  id: number; decision_code: string; title: string; category: string; exception_code: string;
  summary: string; owner_name: string; due_label: string; status: "open" | "in_progress" | "done";
  decided_by_name: string; created_at: string | null;
}
export interface BoardPack {
  kpis: BoardKpiItem[];
  decisions: BoardDecisionItem[];
  authority_matrix: AuthorityMatrix;
  cutoff_note: string;
}
export type ExportFileFormat = "docx" | "xlsx" | "pdf" | "csv" | "md";
export interface ChatExportFile {
  export_uid: string;
  title: string;
  filename: string;
  format: ExportFileFormat;
  mime_type: string;
  byte_size: number;
  summary?: string;
  download_url: string;
  created_at?: string;
}

export interface AgenticMcpConn {
  id: string; name: string; label?: string | null; url: string; catalog_key?: string | null;
  is_enabled?: boolean; last_status?: string | null;
}
export interface AgenticAccount {
  id: string; provider: string; email: string; name: string; label?: string | null;
  auth_type: string; needs_reconnect: boolean; polling_failed?: boolean;
}
export interface AgenticBot {
  id: string; platform: string; name: string; is_active?: boolean; webhook_mode?: boolean;
}
export interface CatalogIntegration {
  key: string; name: string; badge: string; kind: string; category: string; description: string;
}
export interface McpToolInfo {
  name: string; description: string; read_only: boolean;
}
export interface IntegrationsOverview {
  agenticos_ready: boolean;
  catalog: CatalogIntegration[];
  mcp_connections: AgenticMcpConn[];
  connected_accounts: AgenticAccount[];
  channel_bots: AgenticBot[];
  agents: { agent_key: string; name: string; agenticos_agent_id: string }[];
}
export interface MyConnectionItem {
  provider: "google" | "telegram_personal" | "telegram" | "microsoft";
  app_configured: boolean;
  connected: boolean;
  account_label: string;
  connected_at: string | null;
  last_sync_at: string | null;
  bot_username?: string;
}
export interface TelegramLinkStart {
  deep_link: string;
  qr_svg: string;
  bot_username: string;
  code: string;
  expires_in_sec: number;
}
export interface AdminOAuthApps {
  google: { configured: boolean; client_id_hint: string; redirect_uri: string };
  microsoft: { configured: boolean; client_id_hint: string; tenant_id: string; redirect_uri: string };
  telegram: { configured: boolean; bot_username: string; webhook_url: string };
  telegram_personal: { configured: boolean; api_id_hint: string };
}
export interface TgPersonalQrStart {
  login_id: string;
  qr_url: string;
  qr_svg: string;
  expires_in_sec: number;
}
export interface TgPersonalDialog {
  chat_id: string;
  title: string;
  kind: "user" | "group" | "channel";
  unread_count: number;
  last_message: string;
  last_date: string | null;
}
export interface TgPersonalMessage {
  id: number;
  chat_id: string;
  chat_title: string;
  sender: string;
  text: string;
  date: string | null;
  outgoing: boolean;
}
