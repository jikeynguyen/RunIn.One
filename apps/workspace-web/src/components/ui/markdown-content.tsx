"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface MarkdownCitation {
  n: number;
  document_id: number;
  document_title?: string;
  url?: string;
}

function renderInline(
  text: string,
  citations: MarkdownCitation[] | undefined,
  keyPrefix: string,
): React.ReactNode[] {
  const tokenRe =
    /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`|\[[^\]]+?\]\((?:https?:\/\/|\/)[^)\s]+?\)|\[(\d+)\])/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let idx = 0;
  let m: RegExpExecArray | null;

  while ((m = tokenRe.exec(text)) !== null) {
    if (m.index > last) {
      nodes.push(text.slice(last, m.index));
    }
    const tok = m[0];
    const k = `${keyPrefix}-${idx++}`;

    if (tok.startsWith("**") && tok.endsWith("**")) {
      nodes.push(
        <strong key={k} className="font-semibold text-slate-950">
          {renderInline(tok.slice(2, -2), citations, `${k}-b`)}
        </strong>,
      );
    } else if (tok.startsWith("*") && tok.endsWith("*")) {
      nodes.push(
        <em key={k} className="italic text-slate-800">
          {tok.slice(1, -1)}
        </em>,
      );
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      nodes.push(
        <code
          key={k}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-brand-800"
        >
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith("[") && tok.includes("](") && tok.endsWith(")")) {
      const splitAt = tok.indexOf("](");
      const label = tok.slice(1, splitAt);
      const href = tok.slice(splitAt + 2, -1);
      if (href.startsWith("/")) {
        nodes.push(
          <Link key={k} href={href} className="font-medium text-brand underline hover:text-brand-700">
            {label}
          </Link>,
        );
      } else {
        nodes.push(
          <a
            key={k}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand underline hover:text-brand-700"
          >
            {label}
          </a>,
        );
      }
    } else if (m[2]) {
      const num = Number(m[2]);
      const hit = citations?.find((c) => c.n === num);
      if (hit?.url) {
        nodes.push(
          <a
            key={k}
            href={hit.url}
            target="_blank"
            rel="noopener noreferrer"
            title={hit.document_title || `Nguồn web [${num}]`}
            className="mx-0.5 inline-flex items-center rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 align-baseline"
          >
            [{num}]
          </a>,
        );
      } else if (hit && hit.document_id > 0) {
        nodes.push(
          <Link
            key={k}
            href={`/knowledge?doc=${hit.document_id}`}
            title={hit.document_title || `Tài liệu [${num}]`}
            className="mx-0.5 inline-flex items-center rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand hover:bg-brand-100 align-baseline"
          >
            [{num}]
          </Link>,
        );
      } else {
        nodes.push(
          <span
            key={k}
            className="mx-0.5 inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 align-baseline"
          >
            [{num}]
          </span>,
        );
      }
    } else {
      nodes.push(tok);
    }
    last = m.index + tok.length;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return nodes;
}

function isTableRow(line: string): boolean {
  const s = line.trim();
  return s.startsWith("|") && s.endsWith("|") && s.includes("|");
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(line);
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

export function MarkdownContent({
  text,
  citations,
  className,
}: {
  text: string;
  citations?: MarkdownCitation[];
  className?: string;
}) {
  const lines = (text || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Markdown table
    if (isTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${blocks.length}`} className="my-2.5 overflow-x-auto rounded-xl border border-line shadow-2xs">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-surface-page text-ink-muted">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3.5 py-2.5 font-semibold">
                    {renderInline(h, citations, `th-${blocks.length}-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle bg-white">
              {rows.map((r, ri) => (
                <tr key={ri} className="transition-colors hover:bg-surface-page/70">
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3.5 py-2.5 text-ink">
                      {renderInline(r[ci] ?? "", citations, `td-${blocks.length}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Heading
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const cls =
        level === 1
          ? "mt-3 mb-1 text-base font-semibold text-slate-950"
          : level === 2
            ? "mt-2.5 mb-1 text-sm font-semibold text-slate-950"
            : "mt-2 mb-0.5 text-sm font-semibold text-slate-800";
      blocks.push(
        <p key={`h-${blocks.length}`} className={cls}>
          {renderInline(hMatch[2], citations, `h-${blocks.length}`)}
        </p>,
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${blocks.length}`}
          className="my-2 rounded-r-lg border-l-[3px] border-brand-500 bg-brand-50/50 py-2 pl-3.5 pr-3 text-ink"
        >
          {renderInline(qLines.join(" "), citations, `bq-${blocks.length}`)}
        </blockquote>,
      );
      continue;
    }

    // Ordered list (1. ..., 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { num: string; body: string }[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const om = cur.match(/^(\d+)\.\s+(.+)$/);
        if (!om) break;
        items.push({ num: om[1], body: om[2] });
        i++;
      }
      blocks.push(
        <ol key={`ol-${blocks.length}`} className="my-1.5 space-y-2">
          {items.map((it, oi) => (
            <li key={oi} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand">
                {it.num}
              </span>
              <div className="min-w-0 flex-1 leading-relaxed text-slate-800">
                {renderInline(it.body, citations, `ol-${blocks.length}-${oi}`)}
              </div>
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Unordered list (- ..., * ..., • ...)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const um = cur.match(/^[-*•]\s+(.+)$/);
        if (!um) break;
        items.push(um[1]);
        i++;
      }
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-1.5 list-disc space-y-1 pl-5 marker:text-brand/70">
          {items.map((it, ui) => (
            <li key={ui} className="leading-relaxed text-slate-800">
              {renderInline(it, citations, `ul-${blocks.length}-${ui}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Normal paragraph (group consecutive non-special lines)
    const pLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith("```") ||
        cur.startsWith(">") ||
        /^#{1,3}\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^[-*•]\s+/.test(cur) ||
        (isTableRow(lines[i]) && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`p-${blocks.length}`} className="leading-relaxed text-slate-800">
        {renderInline(pLines.join(" "), citations, `p-${blocks.length}`)}
      </p>,
    );
  }

  return <div className={cn("space-y-2.5 text-[14px] leading-[1.65] text-ink", className)}>{blocks}</div>;
}
