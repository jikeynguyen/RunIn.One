"use client";

import Link from "next/link";
import { ArrowRight, Bot, CheckCheck, Clock, Inbox, Sparkles } from "lucide-react";
import { useSession } from "@/lib/session";
import { useFetch } from "@/lib/use-fetch";
import type { Today } from "@/lib/api";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { BorderBeam } from "@/components/magic/border-beam";
import { NumberTicker } from "@/components/magic/number-ticker";
import { AnimatedList } from "@/components/magic/animated-list";
import { STATUS_LABEL, fmtDate } from "@/lib/utils";

function Empty({ text }: { text: string }) {
  return <p className="px-4 py-6 text-center text-sm text-ink-muted">{text}</p>;
}

export default function TodayPage() {
  const { me } = useSession();
  const { data, loading, error } = useFetch<Today>("/today");
  const now = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
  const lastWord = me.user.full_name.trim().split(/\s+/).slice(-1)[0] || me.user.full_name;
  const first = me.user.full_name.toLowerCase().includes("quản trị")
    ? "Quản trị viên"
    : lastWord.charAt(0).toUpperCase() + lastWord.slice(1);

  const kpis = [
    { label: "Việc của tôi", value: data?.my_tasks.length ?? 0, icon: Inbox },
    { label: "Cần tôi xử lý", value: data?.needs_action.length ?? 0, icon: CheckCheck },
    { label: "Đang chờ", value: data?.waiting.length ?? 0, icon: Clock },
    { label: "Agent sẵn có", value: data?.agents.length ?? 0, icon: Bot },
  ];

  return (
    <div className="page">
      <p className="text-xs capitalize text-ink-muted">{now}</p>
      <h1 className="page-title mt-0.5">Chào {first}, đây là việc của bạn hôm nay</h1>
      <p className="page-sub">{me.organization.name}</p>
      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardBody className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-brand-50 text-brand"><k.icon size={18} /></span>
              <div className="min-w-0">
                <p className="text-title font-semibold leading-none"><NumberTicker value={k.value} /></p>
                <p className="mt-1 truncate text-xs text-ink-muted">{k.label}</p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Cần tôi xử lý</CardTitle><Link href="/approvals" className="flex items-center gap-1 text-xs text-brand">Mở Phê duyệt <ArrowRight size={12} /></Link></CardHeader>
          {loading ? <Empty text="Đang tải…" /> : data && data.needs_action.length ? (
            <AnimatedList>
              {data.needs_action.map((n) => (
                <Link key={n.approval_id} href="/approvals" className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{n.title}</span><span className="text-xs text-ink-muted">{n.request_code}</span></span>
                  <Badge tone="amber">Chờ duyệt</Badge>
                </Link>
              ))}
            </AnimatedList>
          ) : <Empty text="Không có hồ sơ nào đang chờ bạn quyết định." />}
        </Card>

        <Card className="relative overflow-hidden">
          <BorderBeam />
          <CardHeader><CardTitle>Agent đang làm</CardTitle><Sparkles size={14} className="text-gold" /></CardHeader>
          {loading ? <Empty text="Đang tải…" /> : data && data.agents.length ? (
            <ul className="divide-y divide-line">
              {data.agents.map((a) => (
                <li key={a.agent_key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="text-xs text-ink-muted">{a.department}</span></span>
                  <Badge tone="green">Sẵn sàng</Badge>
                </li>
              ))}
            </ul>
          ) : <Empty text="Chưa có Agent nào được bật." />}
        </Card>

        <Card>
          <CardHeader><CardTitle>Việc của tôi</CardTitle><Link href="/apps" className="flex items-center gap-1 text-xs text-brand">Tạo từ Ứng dụng <ArrowRight size={12} /></Link></CardHeader>
          {data && data.my_tasks.length ? (
            <AnimatedList>
              {data.my_tasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{t.title}</span><span className="text-xs text-ink-muted">{t.request_code} · {fmtDate(t.created_at)}</span></span>
                  <Badge tone={statusTone(t.status)}>{STATUS_LABEL[t.status]}</Badge>
                </div>
              ))}
            </AnimatedList>
          ) : <Empty text="Bạn chưa có việc nào đang soạn." />}
        </Card>

        <Card>
          <CardHeader><CardTitle>Đang chờ người khác</CardTitle></CardHeader>
          {data && data.waiting.length ? (
            <AnimatedList>
              {data.waiting.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{t.title}</span><span className="text-xs text-ink-muted">{t.request_code} · chờ Trưởng phòng duyệt</span></span>
                  <Badge tone="amber">Chờ duyệt</Badge>
                </div>
              ))}
            </AnimatedList>
          ) : <Empty text="Không có hồ sơ nào đang chờ duyệt." />}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Cần đọc &amp; học</CardTitle></CardHeader>
          {data && data.to_read.length ? (
            <ul className="divide-y divide-line">
              {data.to_read.map((d) => (
                <li key={d.id}>
                  <Link href={`/knowledge?doc=${d.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50">
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{d.title}</span><span className="text-xs text-ink-muted">{d.issuer || "Tài liệu nội bộ"}{d.effective_date ? ` · hiệu lực ${d.effective_date}` : ""}</span></span>
                    <Badge tone="blue">{d.version}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty text="Chưa có tài liệu nào để đọc." />}
        </Card>
      </div>
    </div>
  );
}
