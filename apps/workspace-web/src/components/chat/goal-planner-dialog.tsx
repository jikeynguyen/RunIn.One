"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Plus, Sparkles, Target } from "lucide-react";
import { api, type Agent } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { AgentTagPill } from "@/components/chat/agent-badge";

interface GoalStepDraft {
  id: string;
  checked: boolean;
  title: string;
  agentKey: string;
  dueLabel: string;
}

const GOAL_PRESETS: { id: string; label: string; goalTitle: string; steps: GoalStepDraft[] }[] = [
  {
    id: "stem-sao-khue",
    label: "Chốt báo giá & triển khai STEM Sao Khuê",
    goalTitle: "Hoàn tất báo giá & kế hoạch triển khai 10 bộ ST-01 cho THCS Sao Khuê",
    steps: [
      { id: "s1", checked: true, title: "Kiểm tra tồn kho 10 bộ robot ST-01 tại kho Hà Nội", agentKey: "stock", dueLabel: "Hôm nay" },
      { id: "s2", checked: true, title: "Đối chiếu công nợ quá hạn THCS Sao Khuê & kiểm tra VAT", agentKey: "finance_misa", dueLabel: "Hôm nay" },
      { id: "s3", checked: true, title: "Rà biên bản khảo sát phòng lab STEM & gói tập huấn", agentKey: "stem", dueLabel: "Ngày mai" },
      { id: "s4", checked: true, title: "Lập báo giá nháp trình Trưởng phòng phê duyệt", agentKey: "sales_zalo", dueLabel: "Trong 48 giờ" },
    ],
  },
  {
    id: "debt-cos-bod",
    label: "Thu hồi công nợ & rà soát COS-BOD-03",
    goalTitle: "Thu hồi công nợ quá hạn trọng điểm & chuẩn hóa duyệt ngoại lệ COS-BOD-03",
    steps: [
      { id: "d1", checked: true, title: "Tổng hợp công nợ quá hạn trên 30 ngày (Bắc Nam & Sao Khuê)", agentKey: "finance_misa", dueLabel: "Hôm nay" },
      { id: "d2", checked: true, title: "Soạn nhắc thanh toán kèm lịch đối soát chứng từ MISA", agentKey: "sales_zalo", dueLabel: "Ngày mai" },
      { id: "d3", checked: true, title: "Rà soát hồ sơ chiết khấu > 10% trình Ban Giám đốc", agentKey: "exec_brief", dueLabel: "Trong 48 giờ" },
    ],
  },
  {
    id: "bach-mai-tender",
    label: "Chuẩn bị hồ sơ Kiosk Bệnh viện Bạch Mai",
    goalTitle: "Hoàn thiện hồ sơ dự thầu & phương án tài chính Kiosk BV Bạch Mai (680 triệu)",
    steps: [
      { id: "b1", checked: true, title: "Rà tiêu chí kỹ thuật & chứng nhận chất lượng thiết bị y tế", agentKey: "tender_docs", dueLabel: "Hôm nay" },
      { id: "b2", checked: true, title: "Tính biên lợi nhuận & phương án chiết khấu theo COS-BOD-03", agentKey: "finance_misa", dueLabel: "Hôm nay" },
      { id: "b3", checked: true, title: "Lập mốc triển khai lắp đặt & nghiệm thu tại Bệnh viện", agentKey: "project", dueLabel: "Trong 72 giờ" },
      { id: "b4", checked: true, title: "Trình ngoại lệ vượt ngưỡng lên Ban Giám đốc phê duyệt", agentKey: "exec_brief", dueLabel: "Trong 48 giờ" },
    ],
  },
];

export function GoalPlannerDialog({
  open,
  onOpenChange,
  agents,
  onRunInChat,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  agents: Agent[];
  onRunInChat?: (prompt: string, agentKeys: string[]) => void;
}) {
  const [presetId, setPresetId] = useState(GOAL_PRESETS[0].id);
  const [goalTitle, setGoalTitle] = useState(GOAL_PRESETS[0].goalTitle);
  const [steps, setSteps] = useState<GoalStepDraft[]>(GOAL_PRESETS[0].steps);
  const [newStepText, setNewStepText] = useState("");
  const [newStepAgent, setNewStepAgent] = useState("sales_zalo");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [createdCount, setCreatedCount] = useState<number | null>(null);

  function pickPreset(id: string) {
    const p = GOAL_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setGoalTitle(p.goalTitle);
    setSteps(p.steps.map((s) => ({ ...s })));
    setCreatedCount(null);
    setErr("");
  }

  function addStep() {
    const t = newStepText.trim();
    if (!t) return;
    setSteps((prev) => [
      ...prev,
      { id: `custom-${Date.now()}`, checked: true, title: t, agentKey: newStepAgent, dueLabel: "Trong 48 giờ" },
    ]);
    setNewStepText("");
  }

  const checkedSteps = steps.filter((s) => s.checked && s.title.trim());

  async function activateGoal() {
    if (!goalTitle.trim() || checkedSteps.length === 0) return;
    setBusy(true);
    setErr("");
    try {
      await api("/tasks", {
        method: "POST",
        json: {
          title: goalTitle.trim(),
          detail: `Mục tiêu gồm ${checkedSteps.length} bước phối hợp đa Agent.`,
          priority: "high",
          due_label: "Trong tuần",
          is_goal: true,
        },
      });
      for (const s of checkedSteps) {
        const ag = agents.find((a) => a.agent_key === s.agentKey);
        const tag = ag?.tag || `@${s.agentKey}`;
        await api("/tasks", {
          method: "POST",
          json: {
            title: `[${tag}] ${s.title.trim()}`,
            detail: `Thuộc mục tiêu: ${goalTitle.trim()}`,
            assignee_name: ag ? `${ag.name} (${tag})` : tag,
            priority: "medium",
            due_label: s.dueLabel || "Trong 48 giờ",
            is_goal: false,
          },
        });
      }
      setCreatedCount(checkedSteps.length);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Không lưu được kế hoạch mục tiêu");
    } finally {
      setBusy(false);
    }
  }

  function launchInChat() {
    if (!onRunInChat || checkedSteps.length === 0) return;
    const keys = Array.from(new Set(checkedSteps.map((s) => s.agentKey)));
    const lines = checkedSteps.map((s) => {
      const ag = agents.find((a) => a.agent_key === s.agentKey);
      return `${ag?.tag || `@${s.agentKey}`} ${s.title}`;
    });
    onOpenChange(false);
    onRunInChat(lines.join("\n"), keys);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Giao mục tiêu nhiều bước"
        description="Chọn mẫu hoặc tự nhập mục tiêu; hệ thống tách đầu việc cho từng @Agent và lưu thật vào Công việc."
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GOAL_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => pickPreset(p.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  presetId === p.id
                    ? "border-brand bg-brand-50 text-brand-900"
                    : "border-line bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div>
            <Label htmlFor="goal-title">Mục tiêu tổng thể</Label>
            <Input
              id="goal-title"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="Nhập mục tiêu cần phối hợp nhiều Agent…"
              className="mt-1"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Các bước thực hiện ({checkedSteps.length}/{steps.length} bước được chọn)</span>
              <span className="text-ink-muted">Gán sẵn @Agent phụ trách</span>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {steps.map((s) => {
                const ag = agents.find((a) => a.agent_key === s.agentKey);
                return (
                  <div key={s.id} className="flex items-center gap-2 rounded-lg border border-line bg-slate-50/70 px-2.5 py-2 text-xs">
                    <input
                      type="checkbox"
                      checked={s.checked}
                      onChange={(e) =>
                        setSteps((prev) => prev.map((x) => (x.id === s.id ? { ...x, checked: e.target.checked } : x)))
                      }
                    />
                    <input
                      value={s.title}
                      onChange={(e) =>
                        setSteps((prev) => prev.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))
                      }
                      className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
                    />
                    <AgentTagPill tag={ag?.tag || `@${s.agentKey}`} color={ag?.color} />
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Input
                value={newStepText}
                onChange={(e) => setNewStepText(e.target.value)}
                placeholder="Thêm bước mới…"
                className="h-8 min-w-[200px] flex-1 text-xs"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addStep();
                  }
                }}
              />
              <select
                value={newStepAgent}
                onChange={(e) => setNewStepAgent(e.target.value)}
                className="h-8 rounded-md border border-line bg-white px-2 text-xs"
                aria-label="Chọn Agent cho bước mới"
              >
                {agents.map((a) => (
                  <option key={a.agent_key} value={a.agent_key}>
                    {a.tag || `@${a.agent_key}`} · {a.name}
                  </option>
                ))}
              </select>
              <Button type="button" size="sm" variant="outline" className="h-8" onClick={addStep}>
                <Plus size={13} /> Thêm bước
              </Button>
            </div>
          </div>

          {err && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}

          {createdCount !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-950">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 size={14} className="text-emerald-600" />
                Đã kích hoạt mục tiêu + {createdCount} đầu việc vào Công việc!
              </span>
              <Link href="/tasks?tab=plans" className="font-semibold text-emerald-800 underline">
                Mở Kế hoạch công việc →
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Đóng
            </Button>
            {onRunInChat && (
              <Button type="button" variant="outline" onClick={launchInChat} disabled={checkedSteps.length === 0}>
                <Sparkles size={14} /> Chạy ngay trên Chat
              </Button>
            )}
            <Button type="button" onClick={() => void activateGoal()} disabled={busy || !goalTitle.trim() || checkedSteps.length === 0}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} />}
              Kích hoạt kế hoạch ({checkedSteps.length} bước)
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
