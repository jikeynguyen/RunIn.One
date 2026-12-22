"use client";

import { useState } from "react";
import { Loader2, Plus, UserCog } from "lucide-react";
import { api, type AdminUser, type Role } from "@/lib/api";
import { useFetch } from "@/lib/use-fetch";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const ROLE_LABEL: Record<Role, string> = {
  staff: "Nhân viên",
  lead: "Trưởng phòng",
  ceo: "Ban Giám đốc",
  admin: "Quản trị CNTT",
};

export default function UsersSettingsPage() {
  const { data, loading, error, reload } = useFetch<{ users: AdminUser[] }>("/admin/users");
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function patchUser(id: number, body: Record<string, unknown>) {
    setBusyId(id);
    setErr("");
    setMsg("");
    try {
      await api(`/admin/users/${id}`, { method: "PATCH", json: body });
      await reload();
      setMsg("Đã cập nhật tài khoản thành công.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không cập nhật được tài khoản");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2"><UserCog size={20} className="text-brand" /> Nhân sự &amp; Vai trò</h1>
          <p className="page-sub">Quản lý tài khoản nhân sự, phân quyền theo vai trò trong đơn vị hiện tại và khóa tài khoản khi cần.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus size={15} /> Thêm nhân sự</Button>
      </div>

      {(error || err) && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error || err}</p>}
      {msg && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}

      <Card className="overflow-hidden">
        {loading ? <p className="p-6 text-sm text-ink-muted">Đang tải danh sách nhân sự…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Họ tên &amp; Email</th>
                  <th className="px-4 py-2.5 font-medium">Chức danh · Phòng ban</th>
                  <th className="px-4 py-2.5 font-medium">Vai trò</th>
                  <th className="px-4 py-2.5 font-medium">Trạng thái</th>
                  <th className="px-4 py-2.5 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data?.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{u.full_name}</p>
                      <p className="text-xs text-ink-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{u.title || "—"} · {u.department || "Chung"}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={u.role}
                        disabled={busyId === u.id}
                        aria-label={`Vai trò của ${u.full_name}`}
                        onChange={(e) => void patchUser(u.id, { role: e.target.value })}
                        className="h-8 rounded-md border border-line bg-white px-2 text-xs"
                      >
                        {(["staff", "lead", "ceo", "admin"] as Role[]).map((r) => (
                          <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={u.is_active ? "green" : "red"}>{u.is_active ? "Đang hoạt động" : "Đã khóa"}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === u.id}
                        onClick={() => void patchUser(u.id, { is_active: !u.is_active })}
                      >
                        {u.is_active ? "Khóa" : "Mở khóa"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {open && (
        <CreateUserDialog
          onClose={() => setOpen(false)}
          onDone={async () => { setOpen(false); setMsg("Đã tạo tài khoản nhân sự mới."); await reload(); }}
        />
      )}
    </div>
  );
}

function CreateUserDialog({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ email: "", full_name: "", title: "", department: "Kinh doanh", role: "staff", password: "RunIn@2026" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/admin/users", { method: "POST", json: f });
      await onDone();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Không tạo được tài khoản");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent title="Thêm nhân sự mới" description="Tài khoản được gán trực tiếp vào đơn vị hiện tại.">
        <form onSubmit={submit} className="space-y-3">
          <div><Label htmlFor="ue">Email đăng nhập</Label><Input id="ue" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
          <div><Label htmlFor="un">Họ và tên</Label><Input id="un" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label htmlFor="ut">Chức danh</Label><Input id="ut" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Chuyên viên" /></div>
            <div><Label htmlFor="ud">Phòng ban</Label><Input id="ud" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="ur">Vai trò</Label>
              <Select id="ur" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                <option value="staff">Nhân viên</option>
                <option value="lead">Trưởng phòng</option>
                <option value="ceo">Ban Giám đốc</option>
                <option value="admin">Quản trị CNTT</option>
              </Select>
            </div>
            <div><Label htmlFor="up">Mật khẩu khởi tạo</Label><Input id="up" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} minLength={6} required /></div>
          </div>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Tạo tài khoản</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
