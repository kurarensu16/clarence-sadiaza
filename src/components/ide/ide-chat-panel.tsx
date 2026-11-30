"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  PaperPlaneRight,
  Stop,
  ArrowCounterClockwise,
  X,
  FileText,
  CaretDown,
  CaretRight,
  ChatCircleText,
  ArrowUpRight,
} from "@phosphor-icons/react";
import type { IdeFileId } from "./ide-files";

export interface RagSource {
  title: string;
  sourceType: string;
  fileRef: string | null;
  snippet: string;
  score: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: RagSource[];
  model?: string;
  error?: string;
}

const STARTER_PROMPTS = [
  "Summarize Clarence's experience and core strengths",
  "Walk me through the most recent projects",
  "What is his primary tech stack and availability?",
];

const MAX_INPUT_CHARS = 600;

function renderInlineMarkdown(text: string): React.ReactNode {
  // Handle inline `code` and **bold** cleanly
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="border border-[var(--ide-border)] bg-[var(--ide-chrome)] px-1 py-0.5 font-mono text-[12px] text-[var(--ide-accent)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[var(--ide-fg)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function FormattedAnswer({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/);
  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed text-[var(--ide-fg-muted)]">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        const isBulletList =
          lines.length > 0 && lines.every((l) => /^[-*•]\s+/.test(l.trim()));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="space-y-1.5">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 bg-[var(--ide-fg-subtle)]" />
                  <span className="min-w-0 break-words">
                    {renderInlineMarkdown(line.trim().replace(/^[-*•]\s+/, ""))}
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bIdx} className="whitespace-pre-wrap break-words">
            {renderInlineMarkdown(block)}
          </p>
        );
      })}
    </div>
  );
}

export function IdeChatPanel({
  ownerName,
  onOpenFile,
  onClose,
  hideHeader,
}: {
  ownerName: string;
  onOpenFile: (id: IdeFileId) => void;
  onClose: () => void;
  hideHeader?: boolean;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const resetChat = () => {
    stopGeneration();
    setMessages([]);
    setExpandedSources({});
    setInput("");
    inputRef.current?.focus();
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim().slice(0, MAX_INPUT_CHARS);
    if (!trimmed || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    const historyForApi = [...messages, userMsg]
      .filter((m) => !m.error && m.content.trim().length > 0)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
    setInput("");
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historyForApi }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let errText = `Request failed (${res.status})`;
        try {
          const json = (await res.json()) as { error?: string };
          if (json.error) errText = json.error;
        } catch {
          // ignore
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, error: errText } : m
          )
        );
        setStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          try {
            const evt = JSON.parse(line) as
              | { type: "sources"; sources: RagSource[] }
              | { type: "delta"; text: string }
              | { type: "done"; model?: string }
              | { type: "error"; message: string };

            if (evt.type === "sources") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, sources: evt.sources } : m
                )
              );
            } else if (evt.type === "delta") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + evt.text }
                    : m
                )
              );
            } else if (evt.type === "done") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, model: evt.model } : m
                )
              );
            } else if (evt.type === "error") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, error: evt.message } : m
                )
              );
            }
          } catch {
            // ignore malformed line
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  error:
                    err instanceof Error
                      ? err.message
                      : "Failed to connect to assistant.",
                }
              : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  return (
    <div className="flex h-full w-full min-w-0 flex-col bg-[var(--ide-sidebar)] text-[var(--ide-fg)]">
      {/* Header (desktop panel) */}
      {!hideHeader && (
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3.5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-muted)]">
            <ChatCircleText size={14} className="text-[var(--ide-accent)]" />
            <span>Assistant</span>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={resetChat}
                title="New conversation"
                aria-label="New conversation"
                className="inline-flex h-6 w-6 items-center justify-center text-[var(--ide-fg-subtle)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)]"
              >
                <ArrowCounterClockwise size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Close Assistant (Ctrl+Shift+L)"
              aria-label="Close Assistant"
              className="inline-flex h-6 w-6 items-center justify-center text-[var(--ide-fg-subtle)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)]"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-between gap-6">
            <div>
              <div className="font-mono text-[12px] font-medium text-[var(--ide-fg)]">
                Ask about {ownerName}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ide-fg-muted)]">
                Ask about {ownerName}&apos;s background, experience, projects,
                or stack. Answers link directly to workspace files.
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                  Suggested Prompts
                </span>
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="flex items-center justify-between gap-2 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-3 py-2.5 text-left text-[13px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)]"
                  >
                    <span className="min-w-0 leading-snug">{prompt}</span>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0 text-[var(--ide-fg-subtle)]"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--ide-border)] pt-3 font-mono text-[11px] text-[var(--ide-fg-subtle)]">
              Shortcut: Ctrl+Shift+L to toggle panel
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              const isStreamingThis =
                isLast && streaming && msg.role === "assistant";
              const fileRefs = Array.from(
                new Set(
                  (msg.sources ?? [])
                    .map((s) => s.fileRef)
                    .filter((f): f is string => Boolean(f))
                )
              );
              const isSourcesOpen = Boolean(expandedSources[msg.id]);

              if (msg.role === "user") {
                return (
                  <div
                    key={msg.id}
                    className="border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-3.5 py-2.5"
                  >
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                      You
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-[var(--ide-fg)]">
                      {msg.content}
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className="border-l-2 border-l-[var(--ide-accent)] pl-3.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                    <span className="text-[var(--ide-accent)]">Assistant</span>
                    {isStreamingThis && (
                      <span className="text-[var(--ide-fg-muted)]">
                        generating...
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5">
                    {msg.error ? (
                      <div className="border border-[var(--ide-red)] bg-[color-mix(in_srgb,var(--ide-red)_10%,transparent)] px-3 py-2 font-mono text-[12px] text-[var(--ide-red)]">
                        {msg.error}
                      </div>
                    ) : msg.content ? (
                      <FormattedAnswer text={msg.content} />
                    ) : isStreamingThis ? (
                      <span className="inline-block font-mono text-[12px] text-[var(--ide-fg-subtle)]">
                        Retrieving context...
                      </span>
                    ) : null}
                  </div>

                  {/* Clickable Workspace File Citations */}
                  {fileRefs.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {fileRefs.map((ref) => (
                        <button
                          key={ref}
                          type="button"
                          onClick={() => onOpenFile(ref as IdeFileId)}
                          className="inline-flex items-center gap-1 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
                        >
                          <FileText
                            size={12}
                            className="text-[var(--ide-accent)]"
                          />
                          <span>{ref}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Collapsible Retrieved Chunks Inspector */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSources((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg-muted)]"
                      >
                        {isSourcesOpen ? (
                          <CaretDown size={11} />
                        ) : (
                          <CaretRight size={11} />
                        )}
                        <span>
                          Sources ({msg.sources.length})
                        </span>
                      </button>

                      {isSourcesOpen && (
                        <div className="mt-2 flex flex-col gap-1.5 border border-[var(--ide-border)] bg-[var(--ide-chrome)] p-2">
                          {msg.sources.map((src, sIdx) => (
                            <div
                              key={sIdx}
                              className="border-b border-[var(--ide-border)] pb-1.5 last:border-b-0 last:pb-0"
                            >
                              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                                <span className="truncate font-medium text-[var(--ide-fg)]">
                                  {src.title}
                                </span>
                                <span className="shrink-0 tabular-nums text-[var(--ide-fg-subtle)]">
                                  {src.sourceType}
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--ide-fg-subtle)]">
                                {src.snippet}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="shrink-0 border-t border-[var(--ide-border)] bg-[var(--ide-chrome)] p-3"
      >
        <div className="border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] focus-within:border-[var(--ide-accent)]">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            maxLength={MAX_INPUT_CHARS}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            placeholder="Ask about projects, stack, experience..."
            className="w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-[13px] leading-relaxed text-[var(--ide-fg)] placeholder:text-[var(--ide-fg-subtle)] focus:outline-none"
          />
          <div className="flex items-center justify-between px-2.5 pb-2">
            <span className="font-mono text-[10px] tabular-nums text-[var(--ide-fg-subtle)]">
              {input.length}/{MAX_INPUT_CHARS}
            </span>
            {streaming ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="inline-flex h-7 items-center gap-1.5 border border-[var(--ide-red)] bg-transparent px-2.5 font-mono text-[11px] text-[var(--ide-red)] hover:bg-[color-mix(in_srgb,var(--ide-red)_12%,transparent)]"
              >
                <Stop size={12} weight="fill" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex h-7 items-center gap-1.5 border border-[var(--ide-accent)] bg-[var(--ide-accent)] px-2.5 font-mono text-[11px] font-medium text-[var(--ide-accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Send</span>
                <PaperPlaneRight size={12} weight="fill" />
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
