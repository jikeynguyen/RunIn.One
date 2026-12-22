"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { ShimmerButton } from "@/components/magic/shimmer-button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ACCOUNTS = [
  { email: "minh@thh.vn", name: "Nguyễn Minh", role: "Chuyên viên Kinh doanh" },
  { email: "lan@thh.vn", name: "Trần Phương Lan", role: "Trưởng phòng Kinh doanh" },
  { email: "dang@thh.vn", name: "Lê Công Đăng", role: "Giám đốc điều hành" },
  { email: "admin@thh.vn", name: "Quản trị Hệ thống", role: "Quản trị viên CNTT" },
];

export default function LoginPage() {
  const [email, setEmail] = useState(ACCOUNTS[0].email);
  const [password, setPassword] = useState("RunIn@2026");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/auth/login", { method: "POST", json: { email, password } });
      window.location.assign("/today");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đăng nhập được");
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-sidebar px-4 py-8">
      <div className="w-full max-w-[420px]">
        <div className="mb-5 flex items-center gap-3">
          <Image src="/logo-icon.jpg" alt="RunIn.One" width={44} height={44} className="rounded-lg" priority />
          <div>
            <h1 className="text-title font-semibold text-brand">RunIn.One</h1>
            <p className="text-sm text-ink-muted">Không gian làm việc doanh nghiệp</p>
          </div>
        </div>
        <form onSubmit={submit} className="rounded-xl border border-line bg-white p-5 shadow-sm">
          <p className="mb-2 text-xs font-medium text-ink-muted">Chọn tài khoản</p>
          <div className="mb-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {ACCOUNTS.map((a) => (
              <button
                type="button"
                key={a.email}
                onClick={() => setEmail(a.email)}
                className={cn("rounded-md border px-3 py-2 text-left text-xs transition", email === a.email ? "border-brand bg-brand-50" : "border-line hover:bg-slate-50")}
              >
                <span className="block font-medium text-ink">{a.name}</span>
                <span className="text-ink-muted">{a.role}</span>
              </button>
            ))}
          </div>
          <div className="space-y-3">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            </div>
            <div>
              <Label htmlFor="pw">Mật khẩu</Label>
              <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </div>
          </div>
          {error && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <ShimmerButton type="submit" disabled={busy} className="mt-4 w-full">
            {busy ? <Loader2 size={16} className="animate-spin" /> : null} Đăng nhập
          </ShimmerButton>
        </form>
        <p className="mt-3 text-center text-xs text-ink-muted">Tài khoản thử nghiệm dùng chung mật khẩu RunIn@2026</p>
      </div>
    </div>
  );
}
