"use client";

import { useState } from "react";
import { Download, FileCode, FileDown, FileSpreadsheet, FileText, Loader2, Table } from "lucide-react";
import { api, ChatExportFile, ExportFileFormat } from "@/lib/api";
import { cn } from "@/lib/utils";

const FORMAT_META: Record<
  ExportFileFormat,
  { label: string; short: string; badge: string; iconBg: string; Icon: typeof FileText }
> = {
  xlsx: {
    label: "Excel (.xlsx)",
    short: "EXCEL",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    iconBg: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    Icon: FileSpreadsheet,
  },
  docx: {
    label: "Word (.docx)",
    short: "WORD",
    badge: "bg-brand-50 text-brand-700 border-brand-200/80",
    iconBg: "bg-brand-50 text-brand-700 ring-brand-200/80",
    Icon: FileText,
  },
  pdf: {
    label: "PDF (.pdf)",
    short: "PDF",
    badge: "bg-rose-50 text-rose-700 border-rose-200/80",
    iconBg: "bg-rose-50 text-rose-700 ring-rose-200/80",
    Icon: FileDown,
  },
  csv: {
    label: "CSV (.csv)",
    short: "CSV",
    badge: "bg-teal-50 text-teal-700 border-teal-200/80",
    iconBg: "bg-teal-50 text-teal-700 ring-teal-200/80",
    Icon: Table,
  },
  md: {
    label: "Markdown (.md)",
    short: "MD",
    badge: "bg-surface-subtle text-ink-muted border-line",
    iconBg: "bg-surface-subtle text-ink-muted ring-line",
    Icon: FileCode,
  },
};

function fmtBytes(n: number): string {
  if (!n || n < 1024) return `${n || 0} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function ExportFileCards({ files }: { files?: ChatExportFile[] }) {
  if (!files || files.length === 0) return null;
  return (
    <div className="mt-3 space-y-2">
      {files.map((f) => {
        const meta = FORMAT_META[f.format] ?? FORMAT_META.docx;
        const Icon = meta.Icon;
        return (
          <div
            key={f.export_uid}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-page/80 px-3.5 py-2.5 shadow-2xs transition-colors hover:border-brand-200 hover:bg-white"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset", meta.iconBg)}>
                <Icon className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-ink-strong">{f.title || f.filename}</span>
                  <span className={cn("rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-none", meta.badge)}>
                    {meta.short}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-ink-muted tabular-nums">
                  {f.filename} · {fmtBytes(f.byte_size)}
                  {f.summary ? ` · ${f.summary}` : ""}
                </p>
              </div>
            </div>
            <a
              href={f.download_url}
              download={f.filename}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-medium text-white shadow-xs transition-all hover:bg-brand-700 active:scale-[0.98]"
            >
              <Download className="h-3.5 w-3.5" />
              Tải xuống
            </a>
          </div>
        );
      })}
    </div>
  );
}

const EXPORT_CHOICES: ExportFileFormat[] = ["xlsx", "docx", "pdf", "csv", "md"];

export function ExportActionMenu({
  messageDbId,
  existingFiles,
  onExported,
}: {
  messageDbId?: number;
  existingFiles?: ChatExportFile[];
  onExported: (nextFiles: ChatExportFile[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busyFmt, setBusyFmt] = useState<ExportFileFormat | null>(null);
  const [err, setErr] = useState("");

  if (!messageDbId || messageDbId <= 0) return null;

  async function triggerExport(fmt: ExportFileFormat) {
    setErr("");
    setBusyFmt(fmt);
    try {
      const res = await api<{ file: ChatExportFile; files: ChatExportFile[] }>(
        `/chat/messages/${messageDbId}/export`,
        { method: "POST", body: JSON.stringify({ format: fmt }) },
      );
      onExported(res.files || [res.file]);
      setOpen(false);
      // Trigger direct download automatically on explicit user click
      const a = document.createElement("a");
      a.href = res.file.download_url;
      a.download = res.file.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không xuất được file");
    } finally {
      setBusyFmt(null);
    }
  }

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-6 items-center gap-1 rounded-md border border-line bg-white px-2 text-[11px] font-medium text-ink-muted shadow-2xs transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
      >
        <Download className="h-3 w-3" />
        Xuất file
      </button>
      {open && (
        <div className="absolute bottom-7 right-0 z-30 w-44 rounded-xl border border-line bg-white p-1.5 shadow-popover">
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            Chọn định dạng tải về
          </p>
          {EXPORT_CHOICES.map((fmt) => {
            const meta = FORMAT_META[fmt];
            const Icon = meta.Icon;
            const already = existingFiles?.some((f) => f.format === fmt);
            const busy = busyFmt === fmt;
            return (
              <button
                key={fmt}
                type="button"
                disabled={busyFmt !== null}
                onClick={() => triggerExport(fmt)}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink transition-colors hover:bg-surface-hover disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" /> : <Icon className="h-3.5 w-3.5 text-ink-muted" />}
                  <span>{meta.label}</span>
                </span>
                {already && <span className="text-[10px] font-medium text-emerald-700">Sẵn</span>}
              </button>
            );
          })}
          {err && <p className="mt-1 px-2 text-[11px] text-rose-600">{err}</p>}
        </div>
      )}
    </div>
  );
}
