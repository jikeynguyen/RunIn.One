"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, AtSign, Check, Loader2, Paperclip, Plus, Sparkles, X } from "lucide-react";
import type { Agent, ChatAttachmentItem } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AgentFaceAvatar, getAgentColorStyle } from "@/components/chat/agent-badge";

interface AgentComposerProps {
  agents: Agent[];
  selectedKeys: string[];
  onToggleKey: (key: string) => void;
  onSelectSingleKey?: (key: string) => void;
  value: string;
  onChange: (val: string) => void;
  onSubmit: (text: string) => void;
  busy: boolean;
  attachments: ChatAttachmentItem[];
  onRemoveAttachment: (attachmentId: string) => void;
  onPickFiles: () => void;
  uploading: boolean;
  placeholder?: string;
  className?: string;
  popupPosition?: "top" | "bottom";
}

function normVn(s: string) {
  return s
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function AgentComposer({
  agents,
  selectedKeys,
  onToggleKey,
  value,
  onChange,
  onSubmit,
  busy,
  attachments,
  onRemoveAttachment,
  onPickFiles,
  uploading,
  placeholder = "Nhập yêu cầu hoặc gõ @ để gọi một hay nhiều Agent… (Enter để gửi)",
  className,
  popupPosition = "top",
}: AgentComposerProps) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStart, setMentionStart] = useState<number>(-1);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showAddMenu, setShowAddMenu] = useState(false);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [value]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowAddMenu(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filteredMentionAgents = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = normVn(mentionQuery);
    if (!q) return agents;
    return agents.filter((a) => {
      const hay = normVn(`${a.tag || ""} ${a.name} ${a.department} ${a.hint || ""} ${a.agent_key}`);
      return hay.includes(q);
    });
  }, [agents, mentionQuery]);

  // Include "RunIn AI (Tự chọn Agent)" as index 0 when query is empty
  const showAutoOption = mentionQuery !== null && mentionQuery.trim() === "";
  const totalMentionItems = filteredMentionAgents.length + (showAutoOption ? 1 : 0);

  function syncMentionFromCursor(nextVal: string, cursorPos: number | null) {
    const pos = cursorPos ?? nextVal.length;
    const before = nextVal.slice(0, pos);
    const m = before.match(/(^|\s)@([^\s@]*)$/);
    if (m) {
      const atIdx = before.lastIndexOf("@");
      setMentionQuery(m[2] ?? "");
      setMentionStart(atIdx);
      setActiveIdx(0);
    } else {
      setMentionQuery(null);
      setMentionStart(-1);
    }
  }

  function insertAgentTag(agent: Agent | null) {
    const el = taRef.current;
    const curPos = el?.selectionStart ?? value.length;
    if (!agent) {
      // Auto mode: remove trailing "@"
      if (mentionStart >= 0) {
        const next = value.slice(0, mentionStart) + value.slice(curPos);
        onChange(next);
      }
      setMentionQuery(null);
      setMentionStart(-1);
      setTimeout(() => el?.focus(), 0);
      return;
    }

    const tag = agent.tag || `@${agent.agent_key}`;
    let nextText = value;
    let nextCaret = curPos;
    if (mentionStart >= 0) {
      nextText = value.slice(0, mentionStart) + `${tag} ` + value.slice(curPos);
      nextCaret = mentionStart + tag.length + 1;
    } else {
      const sep = value.length > 0 && !/\s$/.test(value) ? " " : "";
      nextText = `${value}${sep}${tag} `;
      nextCaret = nextText.length;
    }
    onChange(nextText);
    if (!selectedKeys.includes(agent.agent_key)) {
      onToggleKey(agent.agent_key);
    }
    setMentionQuery(null);
    setMentionStart(-1);
    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    }, 0);
  }

  function triggerAtButton() {
    const el = taRef.current;
    const pos = el?.selectionStart ?? value.length;
    const before = value.slice(0, pos);
    const sep = before.length > 0 && !/\s$/.test(before) ? " " : "";
    const next = `${before}${sep}@${value.slice(pos)}`;
    const nextPos = before.length + sep.length + 1;
    onChange(next);
    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      }
      syncMentionFromCursor(next, nextPos);
    }, 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (mentionQuery !== null && totalMentionItems > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % totalMentionItems);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + totalMentionItems) % totalMentionItems);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (showAutoOption && activeIdx === 0) {
          insertAgentTag(null);
        } else {
          const picked = filteredMentionAgents[showAutoOption ? activeIdx - 1 : activeIdx];
          if (picked) insertAgentTag(picked);
        }
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !busy) onSubmit(value);
    }
  }

  const selectedAgents = selectedKeys
    .map((k) => agents.find((a) => a.agent_key === k))
    .filter((a): a is Agent => Boolean(a));

  const mentionPopupOpen = mentionQuery !== null;

  return (
    <div ref={pickerRef} className={cn("relative", className)}>
      {mentionPopupOpen && (
        <div
          role="listbox"
          aria-label="Chọn Agent bằng @"
          className={cn(
            "absolute left-0 right-0 z-30 max-h-72 overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-popover",
            popupPosition === "top" ? "bottom-full mb-2" : "top-full mt-2"
          )}
        >
          <div className="flex items-center justify-between px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            <span>Gõ tên hoặc chọn Agent chuyên trách (↑↓ · Enter)</span>
            <span>{filteredMentionAgents.length} Agent</span>
          </div>
          {showAutoOption && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertAgentTag(null);
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                activeIdx === 0 ? "bg-brand-50 text-brand-900" : "hover:bg-slate-50"
              )}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-brand">
                <Sparkles size={13} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-semibold text-slate-900">RunIn AI · Tự chọn Agent phù hợp</span>
                <span className="block truncate text-[11px] text-ink-muted">Tự động định tuyến theo ngữ cảnh câu hỏi</span>
              </span>
            </button>
          )}
          {filteredMentionAgents.map((a, idx) => {
            const itemIdx = showAutoOption ? idx + 1 : idx;
            const isHighlighted = activeIdx === itemIdx;
            return (
              <button
                key={a.agent_key}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertAgentTag(a);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                  isHighlighted ? "bg-brand-50 text-brand-900" : "hover:bg-slate-50"
                )}
              >
                <AgentFaceAvatar color={a.color} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono font-semibold text-slate-900">{a.tag || `@${a.agent_key}`}</span>
                    <span className="font-medium text-slate-700">· {a.name}</span>
                  </span>
                  <span className="block truncate text-[11px] text-ink-muted">{a.hint || a.description}</span>
                </span>
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{a.department}</span>
              </button>
            );
          })}
          {totalMentionItems === 0 && (
            <p className="px-3 py-2 text-xs text-ink-muted">Không tìm thấy Agent khớp “@{mentionQuery}”.</p>
          )}
        </div>
      )}

      {showAddMenu && (
        <div
          className={cn(
            "absolute left-0 z-30 w-full max-w-md rounded-xl border border-line bg-white p-2 shadow-lg",
            popupPosition === "top" ? "bottom-full mb-2" : "top-full mt-2"
          )}
        >
          <div className="mb-1.5 flex items-center justify-between px-2 text-xs font-semibold text-slate-700">
            <span>Chọn nhiều Agent phối hợp</span>
            <button type="button" onClick={() => setShowAddMenu(false)} className="text-ink-muted hover:text-ink">
              <X size={14} />
            </button>
          </div>
          <div className="grid max-h-60 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
            {agents.map((a) => {
              const checked = selectedKeys.includes(a.agent_key);
              return (
                <button
                  key={a.agent_key}
                  type="button"
                  onClick={() => onToggleKey(a.agent_key)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors",
                    checked ? "border-brand-300 bg-brand-50/80 text-brand-950" : "border-line hover:bg-slate-50"
                  )}
                >
                  <AgentFaceAvatar color={a.color} size="xs" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-mono font-semibold">{a.tag || `@${a.agent_key}`}</span>{" "}
                    <span className="text-ink-muted">{a.name}</span>
                  </span>
                  {checked && <Check size={13} className="shrink-0 text-brand" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim() && !busy) onSubmit(value);
        }}
        className="rounded-2xl border border-line-strong/90 bg-white px-4 py-3 shadow-composer transition-all focus-within:border-brand-400 focus-within:shadow-composer-focus"
      >
        {(selectedAgents.length > 0 || attachments.length > 0) && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {selectedAgents.map((a) => {
              const st = getAgentColorStyle(a.color);
              return (
                <span
                  key={a.agent_key}
                  className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", st.chip)}
                >
                  <AgentFaceAvatar color={a.color} size="xs" />
                  <span className="font-mono font-semibold">{a.tag || `@${a.agent_key}`}</span>
                  <span className="hidden sm:inline opacity-85">· {a.name}</span>
                  <button
                    type="button"
                    onClick={() => onToggleKey(a.agent_key)}
                    aria-label={`Bỏ ${a.name}`}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-black/10"
                  >
                    <X size={11} />
                  </button>
                </span>
              );
            })}
            {selectedAgents.length >= 2 && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                Phối hợp {selectedAgents.length} Agent
              </span>
            )}
            {attachments.map((a) => (
              <span
                key={a.attachment_id}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs text-brand-900"
              >
                <Paperclip size={11} />
                <span className="max-w-[160px] truncate">{a.filename}</span>
                <button type="button" onClick={() => onRemoveAttachment(a.attachment_id)} aria-label={`Bỏ ${a.filename}`}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        <textarea
          ref={taRef}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            syncMentionFromCursor(e.target.value, e.target.selectionStart);
          }}
          onClick={(e) => syncMentionFromCursor(value, e.currentTarget.selectionStart)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={placeholder}
          aria-label="Câu hỏi"
          className="max-h-[168px] min-h-[44px] w-full resize-none overflow-y-auto bg-transparent py-1 text-sm leading-5 text-ink placeholder:text-ink-muted focus:outline-none"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface-subtle/90 px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover hover:text-brand-700"
            >
              <Plus size={13} /> Thêm Agent
            </button>
            <button
              type="button"
              onClick={triggerAtButton}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface-subtle/90 px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover hover:text-brand-700"
              title="Gõ @ để gọi Agent"
            >
              <AtSign size={13} /> Gọi @Agent
            </button>
            <button
              type="button"
              onClick={onPickFiles}
              disabled={uploading || busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface-subtle/90 px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover hover:text-brand-700 disabled:opacity-50"
              title="Đính kèm PDF, Word, Excel, Ảnh"
            >
              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Paperclip size={13} />}
              Đính kèm
            </button>
          </div>
          <button
            type="submit"
            disabled={busy || !value.trim()}
            aria-label="Gửi"
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-brand-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <ArrowUp size={14} />}
            <span>{busy ? "Đang xử lý…" : "Gửi"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
