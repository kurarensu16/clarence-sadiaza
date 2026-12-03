"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MagnifyingGlass,
  X,
  CaretDown,
  CaretRight,
  FileTsx,
  FileTs,
  FileText,
  FilePdf,
  BracketsCurly,
  GitBranch,
  TextAa,
} from "@phosphor-icons/react";
import {
  sortProjectsNewestFirst,
  type PublicPortfolioData,
} from "@/lib/portfolio-types";
import type { IdeFileId } from "./ide-files";

export interface SearchMatch {
  field: string;
  before: string;
  match: string;
  after: string;
}

export interface SearchFileGroup {
  fileId: IdeFileId;
  label: string;
  ext: string;
  matches: SearchMatch[];
}

function buildSnippet(
  text: string,
  query: string,
  caseSensitive: boolean
): SearchMatch | null {
  const haystack = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const idx = haystack.indexOf(needle);
  if (idx === -1) return null;

  const clean = text.replace(/\s+/g, " ").trim();
  const cleanHaystack = caseSensitive ? clean : clean.toLowerCase();
  const cIdx = cleanHaystack.indexOf(needle);
  if (cIdx === -1) return null;

  const radius = 34;
  const start = Math.max(0, cIdx - radius);
  const end = Math.min(clean.length, cIdx + needle.length + radius + 16);

  const before = (start > 0 ? "…" : "") + clean.slice(start, cIdx);
  const match = clean.slice(cIdx, cIdx + needle.length);
  const after =
    clean.slice(cIdx + needle.length, end) + (end < clean.length ? "…" : "");

  return { field: "", before, match, after };
}

function collectMatches(
  entries: Array<{ field: string; text?: string | null }>,
  query: string,
  caseSensitive: boolean
): SearchMatch[] {
  const results: SearchMatch[] = [];
  for (const entry of entries) {
    if (!entry.text) continue;
    const hit = buildSnippet(entry.text, query, caseSensitive);
    if (hit) {
      results.push({ ...hit, field: entry.field });
    }
  }
  return results;
}

export function searchPortfolio(
  data: PublicPortfolioData,
  rawQuery: string,
  caseSensitive: boolean
): SearchFileGroup[] {
  const query = rawQuery.trim();
  if (!query) return [];

  const groups: SearchFileGroup[] = [];

  // about.tsx
  if (data.about) {
    const a = data.about;
    const matches = collectMatches(
      [
        { field: "name", text: a.fullName },
        { field: "headline", text: a.headline },
        { field: "location", text: a.location },
        { field: "tagline", text: a.tagline },
        { field: "bio", text: a.bio },
        ...a.highlights.map((h) => ({
          field: h.label,
          text: `${h.label}: ${h.value}`,
        })),
      ],
      query,
      caseSensitive
    );
    if (matches.length > 0) {
      groups.push({ fileId: "about.tsx", label: "about.tsx", ext: "tsx", matches });
    }
  }

  // experience.json
  {
    const entries: Array<{ field: string; text?: string | null }> = [];
    for (const exp of data.experiences) {
      entries.push({ field: exp.company, text: `${exp.role} — ${exp.company}` });
      entries.push({ field: exp.company, text: exp.summary });
      for (const h of exp.highlights) {
        entries.push({ field: exp.company, text: h });
      }
      if (exp.techStack.length > 0) {
        entries.push({ field: `${exp.company} stack`, text: exp.techStack.join(", ") });
      }
    }
    const matches = collectMatches(entries, query, caseSensitive);
    if (matches.length > 0) {
      groups.push({
        fileId: "experience.json",
        label: "experience.json",
        ext: "json",
        matches,
      });
    }
  }

  // stack.config.ts
  {
    const entries = data.stackItems.map((s) => ({
      field: s.category,
      text: `${s.name} (${s.proficiency})`,
    }));
    const matches = collectMatches(entries, query, caseSensitive);
    if (matches.length > 0) {
      groups.push({
        fileId: "stack.config.ts",
        label: "stack.config.ts",
        ext: "ts",
        matches,
      });
    }
  }

  // projects/*.mdx
  for (const p of sortProjectsNewestFirst(data.projects)) {
    const matches = collectMatches(
      [
        { field: "title", text: p.title },
        { field: "summary", text: p.shortDescription },
        { field: "details", text: p.fullDescription },
        { field: "stack", text: p.techStack.join(", ") },
        { field: "status", text: p.status },
      ],
      query,
      caseSensitive
    );
    if (matches.length > 0) {
      groups.push({
        fileId: `projects/${p.slug}.mdx`,
        label: `projects/${p.slug}.mdx`,
        ext: "mdx",
        matches,
      });
    }
  }

  // certifications.md
  {
    const entries: Array<{ field: string; text?: string | null }> = [];
    for (const c of data.certifications) {
      entries.push({ field: c.issuer, text: `${c.title} — ${c.issuer}` });
      if (c.credentialId) {
        entries.push({ field: "credential", text: c.credentialId });
      }
    }
    const matches = collectMatches(entries, query, caseSensitive);
    if (matches.length > 0) {
      groups.push({
        fileId: "certifications.md",
        label: "certifications.md",
        ext: "md",
        matches,
      });
    }
  }

  // contact.ts
  if (data.contact) {
    const c = data.contact;
    const matches = collectMatches(
      [
        { field: "email", text: c.email },
        { field: "location", text: c.location },
        { field: "note", text: c.availabilityNote },
        ...c.socials.map((s) => ({
          field: s.label,
          text: `${s.label}: ${s.handle}`,
        })),
      ],
      query,
      caseSensitive
    );
    if (matches.length > 0) {
      groups.push({
        fileId: "contact.ts",
        label: "contact.ts",
        ext: "ts",
        matches,
      });
    }
  }

  return groups;
}

function SearchFileIcon({ ext }: { ext: string }) {
  switch (ext) {
    case "tsx":
      return <FileTsx size={13} className="shrink-0 text-[var(--syn-type)]" />;
    case "ts":
      return <FileTs size={13} className="shrink-0 text-[var(--syn-prop)]" />;
    case "json":
      return (
        <BracketsCurly size={13} className="shrink-0 text-[var(--ide-amber)]" />
      );
    case "log":
      return <GitBranch size={13} className="shrink-0 text-[var(--ide-green)]" />;
    case "pdf":
      return <FilePdf size={13} className="shrink-0 text-[var(--ide-red)]" />;
    default:
      return (
        <FileText size={13} className="shrink-0 text-[var(--ide-fg-muted)]" />
      );
  }
}

export function IdeSearchPane({
  data,
  query,
  onQueryChange,
  onOpenFile,
  focusToken,
  hideHeader,
}: {
  data: PublicPortfolioData;
  query: string;
  onQueryChange: (q: string) => void;
  onOpenFile: (id: IdeFileId) => void;
  focusToken: number;
  hideHeader?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusToken]);

  const groups = useMemo(
    () => searchPortfolio(data, query, caseSensitive),
    [data, query, caseSensitive]
  );

  const totalMatches = useMemo(
    () => groups.reduce((sum, g) => sum + g.matches.length, 0),
    [groups]
  );

  const quickTerms = useMemo(() => {
    const picked: string[] = [];
    for (const s of data.stackItems) {
      if (picked.length >= 6) break;
      if (!picked.includes(s.name)) picked.push(s.name);
    }
    return picked.length > 0
      ? picked
      : ["TypeScript", "Next.js", "React", "Convex"];
  }, [data.stackItems]);

  const toggleGroup = (fileId: string) => {
    setCollapsed((prev) => ({ ...prev, [fileId]: !prev[fileId] }));
  };

  return (
    <div className="flex h-full w-full flex-col bg-[var(--ide-sidebar)] select-none">
      {!hideHeader && (
        <div className="hidden h-9 shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3.5 md:flex">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-muted)]">
            Search
          </span>
          <kbd className="border border-[var(--ide-border)] bg-[var(--ide-chrome)] px-1 py-0.5 font-mono text-[9px] text-[var(--ide-fg-subtle)]">
            Ctrl+Shift+F
          </kbd>
        </div>
      )}

      {/* Search Input */}
      <div className="shrink-0 border-b border-[var(--ide-border)] p-2.5">
        <div className="flex items-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] focus-within:border-[var(--ide-accent)]">
          <MagnifyingGlass
            size={14}
            className="ml-2.5 shrink-0 text-[var(--ide-fg-subtle)]"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search workspace..."
            aria-label="Search across portfolio files"
            className="h-8 min-w-0 flex-1 bg-transparent px-2 font-mono text-[12px] text-[var(--ide-fg)] placeholder:text-[var(--ide-fg-subtle)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                inputRef.current?.focus();
              }}
              title="Clear search"
              aria-label="Clear search"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCaseSensitive((v) => !v)}
            title="Match Case"
            aria-label="Toggle match case"
            aria-pressed={caseSensitive}
            className={`mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center border transition-colors ${
              caseSensitive
                ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-accent)]"
                : "border-transparent text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
            }`}
          >
            <TextAa size={13} />
          </button>
        </div>

        {query.trim() && (
          <div className="mt-2 font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)]">
            {totalMatches === 0
              ? "No results found"
              : `${totalMatches} result${totalMatches === 1 ? "" : "s"} in ${groups.length} file${groups.length === 1 ? "" : "s"}`}
          </div>
        )}
      </div>

      {/* Results List or Quick Suggestions */}
      <div className="min-h-0 flex-1 overflow-y-auto py-2">
        {!query.trim() ? (
          <div className="px-3 py-2">
            <div className="font-mono text-[11px] text-[var(--ide-fg-subtle)]">
              Search across projects, experience, stack, and certifications.
            </div>
            <div className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
              Quick Filter
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickTerms.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onQueryChange(term)}
                  className="border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2 py-1 font-mono text-[11px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : groups.length === 0 ? (
          <div className="px-3.5 py-4 font-mono text-[12px] text-[var(--ide-fg-subtle)]">
            No matches for &ldquo;{query.trim()}&rdquo;.
          </div>
        ) : (
          <div className="flex flex-col">
            {groups.map((group) => {
              const isCollapsed = !!collapsed[group.fileId];
              return (
                <div key={group.fileId} className="mb-1">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.fileId)}
                    className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left font-mono text-[12px] text-[var(--ide-fg)] hover:bg-[var(--ide-surface)]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {isCollapsed ? (
                        <CaretRight
                          size={12}
                          className="shrink-0 text-[var(--ide-fg-subtle)]"
                        />
                      ) : (
                        <CaretDown
                          size={12}
                          className="shrink-0 text-[var(--ide-fg-subtle)]"
                        />
                      )}
                      <SearchFileIcon ext={group.ext} />
                      <span className="truncate font-medium">{group.label}</span>
                    </span>
                    <span className="shrink-0 border border-[var(--ide-border)] bg-[var(--ide-editor)] px-1.5 py-0.5 text-[10px] tabular-nums text-[var(--ide-fg-muted)]">
                      {group.matches.length}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="flex flex-col">
                      {group.matches.map((m, idx) => (
                        <button
                          key={`${group.fileId}-${idx}`}
                          type="button"
                          onClick={() => onOpenFile(group.fileId)}
                          className="w-full px-6 py-1.5 text-left font-mono text-[11px] leading-snug text-[var(--ide-fg-muted)] transition-colors hover:bg-[var(--ide-active-line)] hover:text-[var(--ide-fg)]"
                        >
                          <div className="truncate">
                            <span>{m.before}</span>
                            <mark className="bg-[var(--ide-accent-subtle)] px-0.5 font-semibold text-[var(--ide-accent)]">
                              {m.match}
                            </mark>
                            <span>{m.after}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
