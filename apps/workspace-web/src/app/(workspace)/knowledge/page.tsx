"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, FileText, Loader2, Plus, Search, ShieldCheck, Upload } from "lucide-react";
import {
  api, LEVEL_LABEL, type CitationHit, type DocumentDetail, type DocumentItem, type KnowledgeCollection, type Role, type SearchResult,
} from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { useSession } from "@/lib/session";
import { SubNavBar } from "@/components/layout/sub-nav-bar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShimmerButton } from "@/components/magic/shimmer-button";
import { cn, ROLE_LABEL } from "@/lib/utils";

const SUGGEST = ["Mức chi khách sạn tối đa?", "Điều kiện duyệt báo giá?", "Khảo sát THCS Sao Khuê có thiết bị gì?"];
const ROLES: Role[] = ["staff", "lead", "ceo", "admin"];
const levelTone = (l: string) => (l === "confidential" || l === "sensitive" ? "red" : l === "public" ? "green" : "blue");

export default function KnowledgePage() {
  return (
    <Suspense fallback={<div className="page text-sm text-ink-muted">Đang tải…</div>}>
      <KnowledgeInner />
    </Suspense>
  );
}

function KnowledgeInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { boot } = useSession();
  const cols = useFetch<{ collections: KnowledgeCollection[] }>("/knowledge/collections");
  const [collection, setCollection] = useState<number | null>(null);
  const docsPath = collection ? `/documents?collection_id=${collection}` : "/documents";
  const docs = useFetch<{ documents: DocumentItem[]; can_manage: boolean }>(docsPath);
  const [tab, setTab] = useState("search");
  const [query, setQuery] = useState("");
  const [off, setOff] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<SearchResult | null>(null);
  const [asked, setAsked] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [reader, setReader] = useState<{ id: number; chunk: number | null } | null>(null);
  const [upload, setUpload] = useState<{ documentId?: number; title?: string } | null>(null);
  const [access, setAccess] = useState<DocumentItem | null>(null);

  const list = useMemo(() => docs.data?.documents ?? [], [docs.data]);

  useEffect(() => {
    const d = Number(params.get("doc"));
    if (d) setReader({ id: d, chunk: null });
  }, [params]);

  async function ask(q: string) {
    if (!q.trim()) return;
    setBusy(true);
    setErr("");
    setAsked(q);
    try {
      const ids = list.filter((d) => !off.has(d.id)).map((d) => d.id);
      setResult(await api<SearchResult>("/knowledge/search", { method: "POST", json: { query: q, collection_id: collection, document_ids: ids } }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tìm được");
    } finally {
      setBusy(false);
    }
  }

  const closeReader = () => {
    setReader(null);
    if (params.get("doc")) router.replace("/knowledge");
  };
  const refresh = async () => { await Promise.all([docs.reload(), cols.reload()]); };

  return (
    <div className="page">
      <div className="mb-3">
        <SubNavBar
          defaultTab="sources"
          tabs={[
            { id: "sources", label: "Danh mục nguồn" },
            { id: "ingest", label: "Tiếp nhận tài liệu" },
            { id: "glossary", label: "Thuật ngữ" },
            { id: "publish", label: "Phát hành" },
            { id: "evidence", label: "Thư viện căn cứ" },
            { id: "index", label: "Lập chỉ mục" },
            { id: "qa", label: "Tra cứu có căn cứ" },
            { id: "acl", label: "Quyền tra cứu" },
            { id: "impact", label: "Ảnh hưởng thay đổi" },
            { id: "quality", label: "Đánh giá chất lượng" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Kho tri thức &amp; Tài liệu</h1>
          <p className="page-sub">Hỏi một lần, mỗi câu trả lời dẫn về đúng Điều, Mục và phiên bản. Chỉ thấy tài liệu bạn có quyền đọc.</p>
        </div>
        <ShimmerButton onClick={() => setUpload({})}><Upload size={15} /> Tải tài liệu lên</ShimmerButton>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {[{ id: null as number | null, name: "Tất cả", doc_count: undefined as number | undefined }, ...(cols.data?.collections ?? [])].map((c) => (
          <button
            key={c.id ?? "all"}
            onClick={() => { setCollection(c.id); setResult(null); setOff(new Set()); }}
            className={cn("rounded-full border px-3 py-1 text-xs transition", collection === c.id ? "border-brand bg-brand-50 font-medium text-brand" : "border-line text-slate-600 hover:bg-slate-50")}
          >
            {c.name}{c.doc_count !== undefined ? ` · ${c.doc_count}` : ""}
          </button>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <TabsList>
          <TabsTrigger value="search">Tìm kiếm &amp; Trích dẫn</TabsTrigger>
          <TabsTrigger value="docs">Danh sách tài liệu ({list.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "search" ? (
        <div className="mt-4">
          <form onSubmit={(e) => { e.preventDefault(); void ask(query); }} className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ví dụ: mức chi khách sạn" className="pl-8" aria-label="Câu hỏi" />
            </div>
            <Button type="submit" disabled={busy || !query.trim()}>{busy ? <Loader2 size={14} className="animate-spin" /> : null} Tìm</Button>
          </form>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGEST.map((s) => <button key={s} onClick={() => { setQuery(s); void ask(s); }} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 hover:bg-slate-200">{s}</button>)}
          </div>

          <div className="mt-4">
            <p className="mb-1.5 text-xs font-medium text-ink-muted">Phạm vi tài liệu đang hỏi ({list.length - off.size}/{list.length})</p>
            <div className="flex flex-wrap gap-1.5">
              {list.map((d) => {
                const on = !off.has(d.id);
                return (
                  <button
                    key={d.id}
                    onClick={() => { const n = new Set(off); if (on) n.add(d.id); else n.delete(d.id); setOff(n); if (asked) setResult(null); }}
                    aria-pressed={on}
                    className={cn("max-w-full truncate rounded-md border px-2.5 py-1 text-xs", on ? "border-brand/40 bg-brand-50 text-brand" : "border-line text-slate-400 line-through")}
                  >
                    {d.title}
                  </button>
                );
              })}
            </div>
          </div>

          {err && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          {result && (
            <div className="mt-4 space-y-3">
              <Card className="border-brand/20 bg-brand-50/40 p-4">
                <p className="text-xs font-medium text-brand">Trả lời cho “{asked}” · đã tìm trong {result.searched_doc_count} tài liệu</p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm">{result.grounded_answer}</p>
              </Card>
              {result.citations.map((c) => <CitationCard key={c.n} c={c} onOpen={() => setReader({ id: c.document_id, chunk: c.chunk_index })} />)}
            </div>
          )}
        </div>
      ) : (
        <Card className="mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-ink-muted">
                <tr><th className="px-4 py-2 font-medium">Tài liệu</th><th className="px-4 py-2 font-medium">Bộ</th><th className="px-4 py-2 font-medium">Phiên bản</th><th className="px-4 py-2 font-medium">Hiệu lực</th><th className="px-4 py-2 font-medium">Bảo mật</th><th className="px-4 py-2 font-medium" /></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5"><button onClick={() => setReader({ id: d.id, chunk: null })} className="text-left font-medium hover:text-brand">{d.title}</button><p className="text-xs text-ink-muted">{d.issuer || d.owner}</p></td>
                    <td className="px-4 py-2.5 text-slate-600">{d.scope === "personal" ? "Cá nhân" : d.collection_name || "—"}</td>
                    <td className="px-4 py-2.5"><Badge tone="blue">{d.version}</Badge> <Badge tone="green">Sẵn sàng</Badge></td>
                    <td className="px-4 py-2.5 text-slate-600">{d.effective_date || "—"}</td>
                    <td className="px-4 py-2.5"><Badge tone={levelTone(d.security_level)}>{LEVEL_LABEL[d.security_level]}</Badge></td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => setReader({ id: d.id, chunk: null })}>Đọc</Button>
                      <a href={`/api/v1/documents/${d.id}/download`} className="inline-flex h-8 items-center rounded-md px-2 text-xs text-brand hover:bg-brand-50">Tải gốc</a>
                    </td>
                  </tr>
                ))}
                {list.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-muted">Chưa có tài liệu nào trong phạm vi này.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {reader && (
        <Reader
          key={reader.id}
          id={reader.id}
          chunk={reader.chunk}
          onClose={closeReader}
          onNewVersion={(d) => { setReader(null); setUpload({ documentId: d.id, title: d.title }); }}
          onAccess={(d) => { setReader(null); setAccess(d); }}
        />
      )}
      {upload && <UploadDialog ctx={upload} collections={cols.data?.collections ?? []} role={boot.role} onClose={() => setUpload(null)} onDone={async () => { setUpload(null); setResult(null); await refresh(); }} />}
      {access && <AccessDialog doc={access} onClose={() => setAccess(null)} onDone={async () => { setAccess(null); setResult(null); await refresh(); }} />}
    </div>
  );
}

function CitationCard({ c, onOpen }: { c: CitationHit; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="block w-full rounded-lg border border-line bg-white p-4 text-left transition hover:border-brand/50 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid h-5 w-5 place-items-center rounded bg-brand text-2xs font-semibold text-white">{c.n}</span>
        <span className="text-sm font-semibold">{c.document_title}</span>
        <Badge tone="blue">{c.version}</Badge>
        {c.effective_date && <span className="text-xs text-ink-muted">hiệu lực {c.effective_date}</span>}
      </div>
      <p className="mt-1.5 text-xs font-medium text-brand">{c.section_title}{c.location_label && c.location_label !== c.section_title ? ` · ${c.location_label}` : ""}</p>
      <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-slate-700">{c.excerpt}</p>
      <p className="mt-2 text-xs text-ink-muted">{c.issuer} · Bấm để mở đúng đoạn trong tài liệu gốc</p>
    </button>
  );
}

function Reader({ id, chunk, onClose, onNewVersion, onAccess }: {
  id: number; chunk: number | null; onClose: () => void; onNewVersion: (d: DocumentDetail) => void; onAccess: (d: DocumentDetail) => void;
}) {
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<DocumentDetail>(`/documents/${id}`).then(setDoc).catch((e) => setErr(e instanceof Error ? e.message : "Không mở được tài liệu"));
  }, [id]);

  useEffect(() => {
    if (doc && chunk !== null) ref.current?.querySelector(`[data-chunk="${chunk}"]`)?.scrollIntoView({ block: "center" });
  }, [doc, chunk]);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <SheetContent title="Tài liệu gốc" className="w-[min(96vw,560px)]">
        <div ref={ref} className="scroll-thin flex-1 overflow-y-auto p-5 pr-12">
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
          {!doc && !err && <p className="text-sm text-ink-muted">Đang mở tài liệu…</p>}
          {doc && (
            <>
              <p className="text-xs text-ink-muted">{doc.collection_name || "Cá nhân"} · {doc.issuer || doc.owner}</p>
              <h2 className="mt-1 text-base font-semibold">{doc.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="blue">{doc.version}</Badge>
                <Badge tone={levelTone(doc.security_level)}>{LEVEL_LABEL[doc.security_level]}</Badge>
                {doc.effective_date && <span className="text-xs text-ink-muted">Hiệu lực {doc.effective_date}</span>}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`/api/v1/documents/${doc.id}/download`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-medium hover:bg-slate-50"><Download size={13} /> Tải tệp gốc</a>
                <Link href="/apps" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-medium hover:bg-slate-50"><FileText size={13} /> Dùng trong Ứng dụng</Link>
                {doc.can_manage && <Button size="sm" variant="outline" onClick={() => onNewVersion(doc)}><Plus size={13} /> Bản mới</Button>}
                {doc.can_manage && <Button size="sm" variant="outline" onClick={() => onAccess(doc)}><ShieldCheck size={13} /> Quyền</Button>}
              </div>
              <div className="mt-5 space-y-3">
                {doc.sections.map((s) => (
                  <section key={s.chunk_index} data-chunk={s.chunk_index} className={cn("rounded-md border p-3", chunk === s.chunk_index ? "border-gold bg-gold-soft" : "border-line")}>
                    <h3 className="text-sm font-semibold text-brand">{s.section_title}</h3>
                    {s.location_label !== s.section_title && <p className="text-2xs text-ink-muted">{s.location_label}</p>}
                    <p className="mt-1 whitespace-pre-wrap text-sm">{s.content}</p>
                  </section>
                ))}
              </div>
              {doc.versions.length > 1 && <p className="mt-4 text-xs text-ink-muted">Các phiên bản: {doc.versions.map((v) => v.version).join(", ")}</p>}
            </>
          )}
        </div>
      </SheetContent>
    </Dialog>
  );
}

function UploadDialog({ ctx, collections, role, onClose, onDone }: {
  ctx: { documentId?: number; title?: string }; collections: KnowledgeCollection[]; role: Role; onClose: () => void; onDone: () => Promise<void>;
}) {
  const [f, setF] = useState({ title: ctx.title ?? "", text: "", collection: "", scope: role === "staff" ? "personal" : "org", level: "internal", issuer: "", date: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const isNew = !!ctx.documentId;

  async function save() {
    setBusy(true);
    setErr("");
    const fd = new FormData();
    if (file) fd.append("file", file);
    else fd.append("text_content", f.text);
    fd.append("title", f.title);
    fd.append("scope", f.scope);
    fd.append("security_level", f.level);
    fd.append("issuer", f.issuer);
    fd.append("effective_date", f.date);
    if (f.collection) fd.append("collection_id", f.collection);
    if (ctx.documentId) fd.append("document_id", String(ctx.documentId));
    try {
      await api("/documents/upload", { method: "POST", body: fd });
      await onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tải lên được");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={isNew ? `Tải bản mới · ${ctx.title}` : "Tải tài liệu lên"} description="PDF, Word (.doc, .docx), Excel (.xls, .xlsx), PowerPoint (.ppt, .pptx), RTF, Markdown hoặc văn bản. Hỗ trợ đọc trực tiếp cả bộ tài liệu Office cũ.">
        <div className="space-y-3">
          <div>
            <Label htmlFor="file">Tệp</Label>
            <input id="file" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.rtf,.md,.markdown,.txt" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand" />
          </div>
          {!file && <div><Label htmlFor="txt">Hoặc dán nội dung văn bản</Label><Textarea id="txt" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder={"## Điều 1 · Tên điều\nNội dung…"} /></div>}
          {!isNew && (
            <>
              <div><Label htmlFor="t">Tên tài liệu</Label><Input id="t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label htmlFor="sc">Phạm vi</Label>
                  <Select id="sc" value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value })} disabled={role === "staff"}>
                    <option value="personal">Cá nhân (chỉ mình tôi)</option><option value="org">Toàn tổ chức</option><option value="dept">Phòng ban</option><option value="project">Dự án</option>
                  </Select>
                </div>
                <div><Label htmlFor="lv">Mức bảo mật</Label>
                  <Select id="lv" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>
                    <option value="public">Công khai</option><option value="internal">Nội bộ</option><option value="sensitive">Nhạy cảm</option>{role !== "staff" && <option value="confidential">Mật</option>}
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label htmlFor="co">Bộ tri thức</Label>
                  <Select id="co" value={f.collection} onChange={(e) => setF({ ...f, collection: e.target.value })}>
                    <option value="">Không chọn</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </div>
                <div><Label htmlFor="is">Đơn vị ban hành</Label><Input id="is" value={f.issuer} onChange={(e) => setF({ ...f, issuer: e.target.value })} /></div>
              </div>
              <div><Label htmlFor="dt">Ngày hiệu lực</Label><Input id="dt" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} placeholder="dd/mm/yyyy" /></div>
            </>
          )}
          {role === "staff" && !isNew && <p className="text-xs text-ink-muted">Nhân viên tải tài liệu cá nhân. Gửi Trưởng phòng để đưa vào kho chung.</p>}
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Hủy</Button>
            <Button disabled={busy || (!file && !f.text.trim()) || (!isNew && !f.title.trim() && !file)} onClick={() => void save()}>
              {busy && <Loader2 size={14} className="animate-spin" />} Tải lên
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AccessDialog({ doc, onClose, onDone }: { doc: DocumentItem | DocumentDetail; onClose: () => void; onDone: () => Promise<void> }) {
  const [roles, setRoles] = useState<Role[]>(doc.allowed_roles);
  const [level, setLevel] = useState(doc.security_level);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const apply = useCallback(async (body: Record<string, unknown>) => {
    setBusy(true);
    setErr("");
    try {
      await api(`/documents/${doc.id}/access`, { method: "PATCH", json: body });
      await onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không cập nhật được");
      setBusy(false);
    }
  }, [doc.id, onDone]);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={`Quyền · ${doc.title}`} description="Thay đổi có hiệu lực ngay với tìm kiếm, trích dẫn, mở tài liệu và tải xuống.">
        <div className="space-y-3">
          {doc.scope !== "personal" && (
            <fieldset>
              <legend className="mb-1 text-xs font-medium text-ink-muted">Vai trò được đọc</legend>
              <div className="flex flex-wrap gap-3">
                {ROLES.map((r) => (
                  <label key={r} className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={roles.includes(r)} onChange={(e) => setRoles(e.target.checked ? [...roles, r] : roles.filter((x) => x !== r))} /> {ROLE_LABEL[r]}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div><Label htmlFor="lvl">Mức bảo mật</Label>
            <Select id="lvl" value={level} onChange={(e) => setLevel(e.target.value)}>
              {Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="danger" disabled={busy} onClick={() => void apply({ is_trashed: true })}>Chuyển vào thùng rác</Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Hủy</Button>
              <Button disabled={busy} onClick={() => void apply({ allowed_roles: roles, security_level: level })}>{busy && <Loader2 size={14} className="animate-spin" />} Lưu quyền</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
