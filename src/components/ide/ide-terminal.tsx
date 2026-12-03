"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, TerminalWindow } from "@phosphor-icons/react";
import {
  ADMIN_TERMINAL_SESSION_KEY,
  type PublicPortfolioData,
} from "@/lib/portfolio-types";
import {
  extractGitHubUsername,
  formatRelativeTime,
  type GitHubActivityPayload,
} from "@/lib/github-types";
import { IDE_THEMES, useIdeTheme, type IdeTheme } from "@/components/providers/theme-provider";
import type { IdeFileId } from "./ide-files";

interface TerminalEntry {
  id: number;
  command?: string;
  output: string;
  tone?: "default" | "accent" | "error" | "muted";
}

export function IdeTerminal({
  data,
  onOpenFile,
  onSearch,
  onClose,
}: {
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
  onSearch: (query?: string) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const { theme, setTheme } = useIdeTheme();
  const handle = data.about?.handle ?? "portfolio";

  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 0,
      output: `Workspace ready. Type "help" to list available commands.`,
      tone: "muted",
    },
  ]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const append = (
    output: string,
    command?: string,
    tone: TerminalEntry["tone"] = "default"
  ) => {
    setEntries((prev) => [
      ...prev,
      { id: nextId.current++, command, output, tone },
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIdx(-1);

    const [cmd, ...rest] = trimmed.split(/\s+/);
    const arg = rest.join(" ").toLowerCase();

    switch (cmd.toLowerCase()) {
      case "help":
        append(
          [
            "Commands:",
            "  whoami              Print engineer profile summary",
            "  ls                  List workspace files",
            "  open <section>      Open file (about, experience, stack, projects, certs, contact, activity, resume, or project slug)",
            "  search <query>      Search across all portfolio files",
            "  git log             Show recent public GitHub commits",
            "  theme [name]        Switch theme (carbon-dark, tokyo-night, paper-light)",
            "  resume              Open inline resume.pdf tab",
            "  clear               Clear terminal output",
          ].join("\n"),
          trimmed
        );
        break;

      case "whoami":
        append(
          `${data.about?.fullName ?? "Clarence Sadiaza"} — ${data.about?.headline ?? "Software Engineer"}\n${data.about?.location ?? ""} · ${data.about?.availabilityStatus ?? ""}`,
          trimmed,
          "accent"
        );
        break;

      case "ls": {
        const files = [
          "about.tsx",
          "experience.json",
          "stack.config.ts",
          "projects/index.tsx",
          ...data.projects.map((p) => `projects/${p.slug}.mdx`),
          "certifications.md",
          "contact.ts",
          "activity.log",
          "resume.pdf",
        ];
        append(files.join("   "), trimmed);
        break;
      }

      case "open": {
        if (!arg) {
          append("Usage: open <about|experience|stack|projects|certs|contact>", trimmed, "error");
          break;
        }
        if (arg.startsWith("about")) {
          onOpenFile("about.tsx");
          append("Opened about.tsx", trimmed);
        } else if (arg.startsWith("exp")) {
          onOpenFile("experience.json");
          append("Opened experience.json", trimmed);
        } else if (arg.startsWith("stack")) {
          onOpenFile("stack.config.ts");
          append("Opened stack.config.ts", trimmed);
        } else if (arg === "projects" || arg === "projects/index.tsx") {
          onOpenFile("projects/index.tsx");
          append("Opened projects/index.tsx", trimmed);
        } else if (arg.startsWith("cert")) {
          onOpenFile("certifications.md");
          append("Opened certifications.md", trimmed);
        } else if (arg.startsWith("contact")) {
          onOpenFile("contact.ts");
          append("Opened contact.ts", trimmed);
        } else if (arg.startsWith("act") || arg === "github" || arg === "git") {
          onOpenFile("activity.log");
          append("Opened activity.log", trimmed);
        } else if (arg.startsWith("res") || arg === "cv") {
          onOpenFile("resume.pdf");
          append("Opened resume.pdf", trimmed);
        } else {
          const cleanSlug = arg.replace(/^projects\//, "").replace(/\.mdx$/, "");
          const match = data.projects.find((p) => p.slug === cleanSlug);
          if (match) {
            onOpenFile(`projects/${match.slug}.mdx`);
            append(`Opened projects/${match.slug}.mdx`, trimmed);
          } else {
            append(`File not found: ${arg}. Run "ls" to list files.`, trimmed, "error");
          }
        }
        break;
      }

      case "theme": {
        if (!arg) {
          append(
            `Active theme: ${theme}\nAvailable: ${IDE_THEMES.map((t) => t.id).join(", ")}`,
            trimmed
          );
          break;
        }
        const matched = IDE_THEMES.find((t) => t.id === arg);
        if (matched) {
          setTheme(matched.id as IdeTheme);
          append(`Theme switched to ${matched.label} (${matched.id})`, trimmed, "accent");
        } else {
          append(
            `Unknown theme "${arg}". Try: ${IDE_THEMES.map((t) => t.id).join(", ")}`,
            trimmed,
            "error"
          );
        }
        break;
      }

      case "resume":
        onOpenFile("resume.pdf");
        append("Opened resume.pdf", trimmed, "accent");
        break;

      case "search":
      case "grep":
        onSearch(rest.join(" "));
        append(
          rest.length > 0
            ? `Searching workspace for "${rest.join(" ")}"...`
            : "Opened workspace search pane.",
          trimmed,
          "accent"
        );
        break;

      case "admin":
        window.sessionStorage.setItem(ADMIN_TERMINAL_SESSION_KEY, "1");
        append("Opening admin console...", trimmed, "accent");
        router.push("/admin");
        break;

      case "git": {
        if (arg === "log" || arg.startsWith("log ")) {
          const ghUser = extractGitHubUsername(data);
          append(`Fetching git log for @${ghUser}...`, trimmed, "muted");
          fetch(`/api/github?username=${encodeURIComponent(ghUser)}`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error("GitHub unavailable"))))
            .then((payload: GitHubActivityPayload) => {
              if (!payload.commits.length) {
                append(`No recent public commits found for @${ghUser}.`, undefined, "muted");
                return;
              }
              const lines = payload.commits
                .slice(0, 8)
                .map(
                  (c) =>
                    `${c.shortSha}  (${c.repo})  ${c.message}  [${formatRelativeTime(c.date)}]`
                );
              append(lines.join("\n"), undefined, "default");
            })
            .catch(() => {
              append(`Unable to reach GitHub right now. Try opening activity.log.`, undefined, "error");
            });
        } else {
          append(`Usage: git log`, trimmed, "error");
        }
        break;
      }

      case "clear":
        setEntries([]);
        break;

      default:
        append(
          `command not found: ${cmd}. Type "help" for available commands.`,
          trimmed,
          "error"
        );
    }
  };

  return (
    <div
      className="flex h-full flex-col bg-[var(--ide-chrome)] font-mono text-[13px]"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-3.5">
        <div className="flex items-center gap-2 text-[12px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
          <TerminalWindow size={15} />
          <span>Terminal</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
          aria-label="Close terminal"
        >
          <X size={15} />
        </button>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-2.5 leading-relaxed"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="mb-1.5">
            {entry.command && (
              <div className="flex gap-2">
                <span className="text-[var(--ide-green)]">
                  visitor@{handle}:~$
                </span>
                <span className="text-[var(--ide-fg)]">{entry.command}</span>
              </div>
            )}
            <pre
              className={`whitespace-pre-wrap break-words font-mono text-[13px] ${
                entry.tone === "error"
                  ? "text-[var(--ide-red)]"
                  : entry.tone === "accent"
                    ? "text-[var(--ide-accent)]"
                    : entry.tone === "muted"
                      ? "text-[var(--ide-fg-subtle)]"
                      : "text-[var(--ide-fg-muted)]"
              }`}
            >
              {entry.output}
            </pre>
          </div>
        ))}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
            setInput("");
          }}
          className="flex items-center gap-2"
        >
          <span className="shrink-0 text-[var(--ide-green)]">
            visitor@{handle}:~$
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                const next = Math.min(historyIdx + 1, history.length - 1);
                if (next >= 0 && history[next]) {
                  setHistoryIdx(next);
                  setInput(history[next]);
                }
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                const next = historyIdx - 1;
                if (next < 0) {
                  setHistoryIdx(-1);
                  setInput("");
                } else {
                  setHistoryIdx(next);
                  setInput(history[next]);
                }
              }
            }}
            className="w-full bg-transparent text-[var(--ide-fg)] focus:outline-none"
            spellCheck={false}
            autoComplete="off"
            aria-label="Terminal command input"
          />
        </form>
      </div>
    </div>
  );
}
