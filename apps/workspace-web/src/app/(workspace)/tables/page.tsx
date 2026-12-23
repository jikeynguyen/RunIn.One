"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Database, ExternalLink, FileDown, Plus, Search } from "lucide-react";
import { api, type TableResult } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const RESOURCES = [
  { value: "customers", label: "Khách hàng 360°", canAdd: true },
  { value: "quotes", label: "Báo giá", canAdd: false },
  { value: "requests", label: "Phiếu yêu cầu", canAdd: false },
  { value: "approvals", label: "Hồ sơ duyệt", canAdd: false },
  { value: "listening", label: "Listening", canAdd: false },
  { value: "tasks", label: "Công việc", canAdd: true },
  { value: "projects", label: "Dự án", canAdd: true },
];

export default function TablesPage() {
  const [res, setRes] = useState("customers");
  const { data, loading, reload } = useFetch<TableResult>(`/tables/${res}`);
  const [q, setQ] = useState("");
  const [sortCol, setSortCol] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [adding, setAdding] = useState(false);

  const rawRows = useMemo(() => data?.rows ?? [], [data]);
  const cols = rawRows.length > 0 ? Object.keys(rawRows[0]).filter((k) => !k.endsWith("Json") && k !== "organizationId" && k !== "id").slice(0, 7) : [];

  const rows = useMemo(() => {
    let out = rawRows.filter((r) => !q.trim() || Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(q.trim().toLowerCase())));
    if (sortCol) {
      out = [...out].sort((a, b) => {
        const va = String(a[sortCol] ?? "");
        const vb = String(b[sortCol] ?? "");
        return sortAsc ? va.localeCompare(vb, "vi", { numeric: true }) : vb.localeCompare(va, "vi", { numeric: true });
      });
    }
    return out;
  }, [rawRows, q, sortCol, sortAsc]);

  function toggleSort(c: string) {
    if (sortCol === c) setSortAsc((v) => !v);
    else { setSortCol(c); setSortAsc(true); }
  }

  const canAdd = RESOURCES.find((x) => x.value === res)?.canAdd ?? false;

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Bảng dữ liệu (NocoBase Core)</h1>
          <p className="page-sub">Xem, lọc, sắp xếp, thêm bản ghi và xuất CSV/Excel trực tiếp từ các bảng nghiệp vụ.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data && <Badge tone={data.source === "nocobase" ? "green" : "blue"}>{data.source === "nocobase" ? "Nguồn: NocoBase Core" : "Nguồn: PostgreSQL"}</Badge>}
          <a
            href={`/api/v1/tables/${res}/export.csv`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-medium text-brand hover:bg-brand-50"
          >
            <FileDown size={13} /> Xuất Excel (.csv)
          </a>
          {data?.nocobase_url && (
            <a href={data.nocobase_url} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-md border border-line bg-white px-3 text-xs font-medium hover:bg-slate-50">
              NocoBase <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={res} onValueChange={(v) => { setRes(v); setSortCol(""); setQ(""); }}>
          <TabsList className="flex-wrap">
            {RESOURCES.map((r) => <TabsTrigger key={r.value} value={r.value}>{r.label}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <div className="relative w-56">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lọc nhanh trong bảng..." className="h-8 pl-7 text-xs" />
          </div>
          {canAdd && <Button size="sm" onClick={() => setAdding(true)}><Plus size={13} /> Thêm dòng</Button>}
        </div>
      </div>

      {loading && <p className="text-sm text-ink-muted">Đang tải bảng dữ liệu…</p>}

      <Card className="overflow-hidden">
        {rows.length === 0 && !loading ? (
          <div className="grid place-items-center py-12 text-sm text-ink-muted"><Database size={22} className="mb-2 text-slate-300" /> Chưa có bản ghi nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-line bg-slate-50 text-ink-muted">
                <tr>
                  {cols.map((c) => (
                    <th key={c} className="px-3.5 py-2.5 font-medium">
                      <button type="button" onClick={() => toggleSort(c)} className="inline-flex items-center gap-1 hover:text-ink">
                        {c} <ArrowUpDown size={11} />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    {cols.map((c) => (
                      <td key={c} className="max-w-[240px] truncate px-3.5 py-2.5 tabular-nums text-slate-700">{String(r[c] ?? "—")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {adding && <AddRowDialog resource={res} onClose={() => setAdding(false)} onDone={async () => { setAdding(false); await reload(); }} />}
    </div>
  );
}

function AddRowDialog({ resource, onClose, onDone }: { resource: string; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/tables/${resource}/rows`, { method: "POST", json: { data: f } });
      await onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={`Thêm dòng mới vào bảng ${resource}`} description="Lưu trực tiếp vào cơ sở dữ liệu hệ thống.">
        <form onSubmit={(e) => void save(e)} className="space-y-3 text-sm">
          {resource === "customers" && (
            <>
              <div><Label>Tên khách hàng *</Label><Input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
              <div><Label>Phân khúc</Label><Input value={f.segment ?? "Doanh nghiệp"} onChange={(e) => setF({ ...f, segment: e.target.value })} /></div>
              <div><Label>Người liên hệ</Label><Input value={f.contactName ?? ""} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></div>
            </>
          )}
          {resource === "tasks" && (
            <>
              <div><Label>Tiêu đề công việc *</Label><Input value={f.title ?? ""} onChange={(e) => setF({ ...f, title: e.target.value })} required /></div>
              <div><Label>Phụ trách</Label><Input value={f.assignee ?? ""} onChange={(e) => setF({ ...f, assignee: e.target.value })} /></div>
              <div><Label>Hạn xử lý</Label><Input value={f.due ?? "Trong tuần"} onChange={(e) => setF({ ...f, due: e.target.value })} /></div>
            </>
          )}
          {resource === "projects" && (
            <>
              <div><Label>Mã dự án *</Label><Input value={f.code ?? ""} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="PRJ-NEW" required /></div>
              <div><Label>Tên dự án *</Label><Input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
              <div><Label>Phòng ban</Label><Input value={f.department ?? "Kinh doanh"} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>Lưu bản ghi</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
