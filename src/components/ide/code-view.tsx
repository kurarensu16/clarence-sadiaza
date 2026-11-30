"use client";

import React, { useState } from "react";
import { Copy, Check } from "@phosphor-icons/react";

const KEYWORDS = new Set([
  "export",
  "import",
  "from",
  "const",
  "let",
  "interface",
  "type",
  "default",
  "as",
  "true",
  "false",
  "null",
]);

function highlightLine(line: string): React.ReactNode {
  const trimmed = line.trim();
  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("*/")
  ) {
    return <span className="text-[var(--syn-comment)]">{line}</span>;
  }
  if (trimmed.startsWith("#")) {
    return (
      <span className="font-semibold text-[var(--syn-prop)]">{line}</span>
    );
  }
  if (trimmed === "---") {
    return <span className="text-[var(--syn-punct)]">{line}</span>;
  }

  const regex =
    /("(?:\\.|[^"\\])*")|(\b(?:export|import|from|const|let|interface|type|default|as|true|false|null)\b)|(\b\d+\b)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (match[1]) {
      const after = line.slice(match.index + token.length);
      const isKey = /^\s*:/.test(after);
      parts.push(
        <span
          key={match.index}
          className={
            isKey ? "text-[var(--syn-prop)]" : "text-[var(--syn-string)]"
          }
        >
          {token}
        </span>
      );
    } else if (match[2] && KEYWORDS.has(token)) {
      parts.push(
        <span key={match.index} className="text-[var(--syn-keyword)]">
          {token}
        </span>
      );
    } else if (match[3]) {
      parts.push(
        <span key={match.index} className="text-[var(--syn-number)]">
          {token}
        </span>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

export function CodeView({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex h-full min-h-0 w-full max-w-full flex-col bg-[var(--ide-editor)] font-mono text-[13px] leading-6 sm:text-[14px] sm:leading-7">
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)]/60 px-4 py-1.5">
        <span className="text-[11px] tabular-nums text-[var(--ide-fg-subtle)]">
          {lines.length} lines · UTF-8
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-7 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-2.5 text-[12px] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
        >
          {copied ? (
            <>
              <Check size={13} className="text-[var(--ide-green)]" />
              Copied
            </>
          ) : (
            <>
              <Copy size={13} />
              Copy
            </>
          )}
        </button>
      </div>

      <div className="min-h-0 w-full max-w-full flex-1 overflow-auto pb-12 pt-3">
        <table className="w-max min-w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-[var(--ide-active-line)]">
                <td className="w-11 shrink-0 select-none border-r border-[var(--ide-border)] pr-3 text-right align-top text-[12px] tabular-nums text-[var(--ide-fg-subtle)] sm:w-13 sm:pr-3.5 sm:text-[13px]">
                  {idx + 1}
                </td>
                <td className="whitespace-pre pl-4 pr-6 text-[var(--ide-fg)] sm:pl-5">
                  {line.length > 0 ? highlightLine(line) : " "}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
