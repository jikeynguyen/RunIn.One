// runin-mcp-gateway — "Code Mode" cho công cụ ĐỌC. Chỉ 2 công cụ: search_tools + execute_readonly.
// Mô hình viết một đoạn JS ngắn gọi api.*; đoạn đó chạy trong sandbox cô lập, không có mạng, không có ghi.
import http from "node:http";
import vm from "node:vm";

const PORT = 8200;
const BFF = process.env.BFF_URL || "http://bff-gateway:8100";

const CATALOG = [
  { name: "listCustomers", sig: "api.listCustomers(): Promise<{customers: Customer[], financial_access: boolean}>",
    doc: "Danh sách khách hàng 360° (cơ hội, báo giá, công nợ). Công nợ tự ẩn nếu người hỏi không có quyền tài chính.",
    kw: "khach hang customer cong no no doanh thu co hoi bao gia misa" },
  { name: "listRequests", sig: "api.listRequests(): Promise<{requests: Request[]}>",
    doc: "Các yêu cầu/phiếu nội bộ người hỏi được xem (mã, tiêu đề, trạng thái).", kw: "yeu cau phieu request trang thai mua hang dieu xe bao gia" },
  { name: "listApprovals", sig: "api.listApprovals(): Promise<{approvals: Approval[], can_decide: boolean}>",
    doc: "Hồ sơ chờ duyệt / đã duyệt trong phạm vi quyền.", kw: "phe duyet duyet cho duyet approval" },
  { name: "listApps", sig: "api.listApps(): Promise<{apps: App[]}>", doc: "13 ứng dụng nội bộ người hỏi được dùng.", kw: "ung dung app nghiep vu" },
  { name: "listQuotes", sig: "api.listQuotes(customerId?: number): Promise<{quotes: Quote[]}>",
    doc: "Danh sách báo giá nhiều dòng (đã tách VAT và lịch giao hàng) theo khách hàng.", kw: "bao gia vat lich giao hang quote" },
  { name: "listListening", sig: "api.listListening(): Promise<{conversations: Conversation[], stats: object}>",
    doc: "Hàng đợi hội thoại đa kênh (Gmail, Telegram cá nhân, Zalo OA, Zalo cá nhân, Viber) và trạng thái tạm dừng AI.", kw: "zalo viber gmail telegram listening hoi thoai tin nhan tiep quan" },
  { name: "listInbox", sig: "api.listInbox(): Promise<{messages: InboxMsg[]}>",
    doc: "Hộp thư tập trung của tổ chức (email đã đồng bộ, Telegram, tin nội bộ) gồm tiêu đề và nội dung đầy đủ.", kw: "inbox hop thu email gmail thu den tin nhan noi bo" },
  { name: "getBoardPack", sig: "api.getBoardPack(): Promise<{kpis: KPI[], decisions: Decision[], authority_matrix: object}>",
    doc: "Bảng KPI điều hành BGĐ, Decision Log và Ma trận thẩm quyền COS-BOD.", kw: "kpi ban giam doc quyet dinh board pack tham quyen cos-bod" },
  { name: "searchKnowledge", sig: "api.searchKnowledge(query: string): Promise<{citations: Citation[], grounded_answer: string}>",
    doc: "Tìm trong Kho tri thức theo quyền, trả trích dẫn đúng Điều/Mục.", kw: "tai lieu quy che quy dinh chinh sach dieu muc tri thuc" },
  { name: "searchGmail", sig: "api.searchGmail(query?: string, limit?: number): Promise<{connected: boolean, account: string, emails: GmailEmail[], hint?: string}>",
    doc: "Đọc và tìm email Gmail trực tiếp từ tài khoản Google đã liên kết của người hỏi.",
    kw: "gmail email thu hop thu inbox mail google thu den bao gia" },
  { name: "listGoogleCalendar", sig: "api.listGoogleCalendar(days?: number, limit?: number): Promise<{connected: boolean, account: string, events: GoogleEvent[], hint?: string}>",
    doc: "Xem lịch họp sắp tới trên Google Calendar của người hỏi (mặc định 7 ngày).",
    kw: "lich hop calendar google lich ranh hen cuoc hop schedule" },
  { name: "listPersonalTelegramDialogs", sig: "api.listPersonalTelegramDialogs(limit?: number): Promise<{connected: boolean, account: string, dialogs: TelegramDialog[], hint?: string}>",
    doc: "Danh sách hội thoại Telegram cá nhân (DM, nhóm, kênh) đã đăng nhập của người hỏi.",
    kw: "telegram tin nhan ca nhan dm nhom chat hoi thoai tele" },
  { name: "getPersonalTelegramMessages", sig: "api.getPersonalTelegramMessages(chatId?: string, query?: string, limit?: number): Promise<{connected: boolean, account: string, messages: TelegramMsg[], hint?: string}>",
    doc: "Đọc hoặc tìm kiếm tin nhắn trong Telegram cá nhân của người hỏi (lọc theo chatId hoặc từ khóa query).",
    kw: "telegram tin nhan ca nhan dm nhom chat tim tin nhan tele" },
];
const TYPES = "Ghi chú: công nợ quá hạn = debt_overdue_vnd > 0; tổng phải thu = debt_total_vnd (số nguyên đồng, null nếu không đủ quyền). Customer{customer_code,name,segment,open_opportunities_vnd,active_quotes_vnd,debt_total_vnd|null,debt_overdue_vnd|null,misa_vouchers[]}; Quote{quote_code,customer_name,version,status,subtotal_vnd,vat_total_vnd,grand_total_vnd}; Conversation{channel,sender_name,customer_name,intent,status,ai_paused}; Request{request_code,title,status,created_by}; Approval{request_code,title,decision,version,created_by}; App{app_key,name,department,category}; Citation{document_title,section_title,excerpt}; GmailEmail{id,thread_id,from,subject,date,snippet,body}; InboxMsg{id,source,sender_name,subject,body,is_unread}; GoogleEvent{id,summary,start,end,location,attendees[]}; TelegramDialog{chat_id,title,kind,unread_count,last_message,last_date}; TelegramMsg{id,chat_id,chat_title,sender,text,date,outgoing}";
const ADAPTERS = [
  { id: "misa_amis", name: "MISA AMIS", status: "standby_internal_ledger" },
  { id: "eshop_inventory", name: "eShop & Kho", status: "standby_internal_ledger" },
  { id: "zalo_oa", name: "Zalo OA", status: "standby_internal_ledger" },
  { id: "zalo_personal", name: "Zalo cá nhân", status: "standby_internal_ledger" },
];

const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();
const BLOCKED = /\b(process|require|import|fetch|globalThis|global|Function|eval|child_process|fs|constructor|prototype|__proto__|XMLHttpRequest|WebSocket|setTimeout|setInterval|Buffer)\b/;

function json(res, code, body) {
  const s = JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json; charset=utf-8" });
  res.end(s);
}
async function readBody(req) {
  let d = "";
  for await (const c of req) { d += c; if (d.length > 20000) throw new Error("Nội dung quá lớn"); }
  return d ? JSON.parse(d) : {};
}

function makeApi(cookie) {
  const get = async (path) => {
    const r = await fetch(BFF + "/api/v1" + path, { headers: { cookie } });
    if (!r.ok) throw new Error("Không truy vấn được " + path + " (" + r.status + ")");
    return r.json();
  };
  return Object.freeze({
    listCustomers: () => get("/customers"),
    listRequests: () => get("/requests"),
    listApprovals: () => get("/approvals"),
    listApps: () => get("/apps"),
    listQuotes: (cid) => get(cid ? "/quotes?customer_id=" + encodeURIComponent(String(cid)) : "/quotes"),
    listListening: () => get("/listening/conversations"),
    listInbox: () => get("/inbox"),
    getBoardPack: () => get("/governance/board-pack"),
    searchKnowledge: async (q) => {
      const r = await fetch(BFF + "/api/v1/knowledge/search", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ query: String(q).slice(0, 300) }) });
      if (!r.ok) throw new Error("Không tìm được tài liệu");
      return r.json();
    },
    searchGmail: (q = "", limit = 10) => get(`/me/google/emails?q=${encodeURIComponent(String(q || ""))}&limit=${encodeURIComponent(String(limit || 10))}`),
    listGoogleCalendar: (days = 7, limit = 15) => get(`/me/google/calendar?days=${encodeURIComponent(String(days || 7))}&limit=${encodeURIComponent(String(limit || 15))}`),
    listPersonalTelegramDialogs: (limit = 15) => get(`/me/telegram-personal/dialogs?limit=${encodeURIComponent(String(limit || 15))}`),
    getPersonalTelegramMessages: (chatId = "", q = "", limit = 20) => get(`/me/telegram-personal/messages?chat_id=${encodeURIComponent(String(chatId || ""))}&q=${encodeURIComponent(String(q || ""))}&limit=${encodeURIComponent(String(limit || 20))}`),
  });
}

async function execute(code, cookie) {
  if (typeof code !== "string" || !code.trim()) throw new Error("Thiếu đoạn mã");
  if (code.length > 4000) throw new Error("Đoạn mã quá dài");
  const hit = code.match(BLOCKED);
  if (hit) throw new Error("Đoạn mã bị chặn: không được dùng '" + hit[0] + "'");
  // Hàm bên ngoài sandbox chỉ nhận chuỗi/JSON đã làm sạch; expose cả api.* lẫn tên hàm trực tiếp để tránh lỗi gọi nhầm.
  const api = makeApi(cookie);
  const sandbox = vm.createContext(Object.freeze({ api, ...api, Math, Date, JSON, Array, Object, Number, String, Boolean }), { codeGeneration: { strings: false, wasm: false } });
  const script = new vm.Script("(async () => {\n" + code + "\n})()", { filename: "readonly.js" });
  const run = script.runInContext(sandbox, { timeout: 3000, microtaskMode: "afterEvaluate" });
  let timer;
  const cap = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("Hết thời gian xử lý")), 8000); });
  try {
    const out = await Promise.race([run, cap]);
    let text = JSON.stringify(out === undefined ? null : out);
    if (text.length > 8000) text = text.slice(0, 8000) + "…(đã cắt bớt)";
    return text;
  } finally { clearTimeout(timer); }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") return json(res, 200, { status: "ok", mode: "code-mode-readonly-sandbox" });
    if (req.method === "GET" && req.url === "/adapters") return json(res, 200, { adapters: ADAPTERS });
    if (req.method === "POST" && req.url === "/tools/search") {
      const { query = "" } = await readBody(req);
      const q = norm(String(query));
      const words = q.split(/\W+/).filter((w) => w.length > 1);
      let hits = CATALOG.filter((c) => words.some((w) => norm(c.kw + " " + c.name + " " + c.doc).includes(w)));
      if (!hits.length) hits = CATALOG;
      return json(res, 200, { tools: hits.map((h) => ({ signature: h.sig, doc: h.doc })), types: TYPES,
        usage: "Viết thân hàm async, dùng await api.xxx(...), rồi return kết quả đã lọc gọn (đừng trả toàn bộ dữ liệu)." });
    }
    if (req.method === "POST" && req.url === "/tools/execute") {
      const { code } = await readBody(req);
      const cookie = req.headers["cookie"];
      if (!cookie) return json(res, 401, { ok: false, error: "Thiếu phiên đăng nhập" });
      try { return json(res, 200, { ok: true, result: await execute(code, cookie) }); }
      catch (e) { return json(res, 400, { ok: false, error: String(e && e.message || e).slice(0, 300) }); }
    }
    json(res, 404, { error: "not found" });
  } catch (e) {
    json(res, 400, { ok: false, error: String(e && e.message || e).slice(0, 300) });
  }
});
server.listen(PORT, "0.0.0.0", () => console.log("runin-mcp-gateway listening on " + PORT));
