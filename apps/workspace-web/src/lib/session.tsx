"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, type Bootstrap, type Me } from "./api";

interface Ctx { me: Me; boot: Bootstrap; refresh: () => Promise<void>; logout: () => Promise<void>; switchOrg: (id: number) => Promise<void> }
const SessionCtx = createContext<Ctx | null>(null);

export function useSession() {
  const v = useContext(SessionCtx);
  if (!v) throw new Error("useSession must be used inside SessionProvider");
  return v;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<{ me: Me; boot: Bootstrap } | null>(null);

  const load = useCallback(async () => {
    try {
      const [me, boot] = await Promise.all([api<Me>("/auth/me"), api<Bootstrap>("/bootstrap")]);
      setState({ me, boot });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace("/login");
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    router.replace("/login");
  }, [router]);

  const switchOrg = useCallback(async (id: number) => {
    await api("/auth/switch-org", { method: "POST", json: { organization_id: id } });
    window.location.assign("/today");
  }, []);

  if (!state) {
    return <div className="grid h-dvh place-items-center text-sm text-ink-muted">Đang tải không gian làm việc…</div>;
  }
  return <SessionCtx.Provider value={{ ...state, refresh: load, logout, switchOrg }}>{children}</SessionCtx.Provider>;
}
