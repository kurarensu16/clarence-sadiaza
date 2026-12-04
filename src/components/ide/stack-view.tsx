"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  MagnifyingGlass,
  X,
  ArrowUpRight,
  FolderSimple,
  Briefcase,
  GithubLogo,
  CaretDown,
  CaretRight,
  CheckCircle,
} from "@phosphor-icons/react";
import {
  formatProjectDate,
  sortProjectsNewestFirst,
  type ExperienceData,
  type ProjectData,
  type PublicPortfolioData,
  type StackItemData,
} from "@/lib/portfolio-types";
import {
  extractGitHubUsername,
  formatRelativeTime,
  type GitHubActivityPayload,
  type GitHubRepoSummary,
} from "@/lib/github-types";
import type { IdeFileId } from "./ide-files";
import { StackIcon } from "./stack-icons";

// Distinct, restrained IDE palette for the GitHub language bar
const LANG_BAR_COLORS = [
  "#6aa8ff",
  "#53d699",
  "#ebbc60",
  "#c5a6ff",
  "#ef747d",
  "#39d0eb",
  "#ffa870",
  "#8792a6",
];

// Canonical aliases so "Next.js" matches "nextjs" / "next", "Tailwind CSS" matches "tailwindcss", etc.
const TECH_ALIAS_GROUPS: string[][] = [
  ["nextjs", "next", "nextjs15", "nextjs16"],
  ["reactjs", "react", "react19"],
  ["typescript", "ts"],
  ["javascript", "js"],
  ["nodejs", "node"],
  ["tailwindcss", "tailwind"],
  ["postgresql", "postgres", "psql"],
  ["mongodb", "mongo"],
  ["vuejs", "vue"],
  ["expressjs", "express"],
  ["graphql", "gql"],
  ["csharp", "c#"],
  ["cpp", "c++"],
  ["golang", "go"],
  ["python", "py"],
  ["html5", "html"],
  ["css3", "css"],
  ["scss", "sass"],
  ["supabase"],
  ["convex"],
  ["firebase"],
  ["prisma"],
  ["drizzle", "drizzleorm"],
  ["docker"],
  ["kubernetes", "k8s"],
  ["aws", "amazonwebservices"],
  ["gcp", "googlecloud"],
  ["vercel"],
  ["git"],
  ["github"],
  ["figma"],
  ["shadcn", "shadcnui"],
  ["vitejs", "vite"],
  ["turborepo", "turbo"],
  ["openrouter"],
  ["openai"],
  ["anthropic", "claude"],
  ["gemini", "googleai"],
];

function normalizeKey(raw: string): string {
  const lower = raw.toLowerCase().trim();
  if (lower === "c++" || lower === "c#") return lower;
  return lower.replace(/[^a-z0-9]/g, "");
}

function getCanonicalKey(raw: string): string {
  const norm = normalizeKey(raw);
  if (!norm) return "";
  for (const group of TECH_ALIAS_GROUPS) {
    if (group.includes(norm)) return group[0];
  }
  return norm;
}

function techMatches(stackName: string, candidate: string): boolean {
  const a = getCanonicalKey(stackName);
  const b = getCanonicalKey(candidate);
  if (!a || !b) return false;
  if (a === b) return true;
  // Allow versioned suffixes like "Next.js 16" -> "nextjs16" matching "nextjs"
  if (a.length >= 4 && b.startsWith(a) && /^\d+$/.test(b.slice(a.length))) {
    return true;
  }
  if (b.length >= 4 && a.startsWith(b) && /^\d+$/.test(a.slice(b.length))) {
    return true;
  }
  return false;
}

interface StackEvidence {
  item: StackItemData;
  projects: ProjectData[];
  experiences: ExperienceData[];
  repos: GitHubRepoSummary[];
  totalCount: number;
}

export function StackView({
  data,
  onOpenFile,
}: {
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
}) {
  const username = useMemo(() => extractGitHubUsername(data), [data]);
  const [github, setGithub] = useState<GitHubActivityPayload | null>(null);
  const [ghLoading, setGhLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [onlyBacked, setOnlyBacked] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGhLoading(true);
    fetch(`/api/github?username=${encodeURIComponent(username)}`)
      .then((res) => (res.ok ? (res.json() as Promise<GitHubActivityPayload>) : null))
      .then((payload) => {
        if (!cancelled && payload && !payload.degraded) {
          setGithub(payload);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setGhLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  const sortedProjects = useMemo(
    () => sortProjectsNewestFirst(data.projects),
    [data.projects]
  );

  // Compute verifiable evidence for every stack item from Projects + Experiences + GitHub Repos
  const evidenceItems = useMemo<StackEvidence[]>(() => {
    const repoIndex = github?.repoIndex ?? [];
    return data.stackItems.map((item) => {
      const matchedProjects = sortedProjects.filter((p) =>
        p.techStack.some((t) => techMatches(item.name, t))
      );
      const matchedExperiences = data.experiences.filter((e) =>
        e.techStack.some((t) => techMatches(item.name, t))
      );
      const matchedRepos = repoIndex.filter(
        (r) =>
          (r.language && techMatches(item.name, r.language)) ||
          r.topics.some((topic) => techMatches(item.name, topic))
      );
      return {
        item,
        projects: matchedProjects,
        experiences: matchedExperiences,
        repos: matchedRepos,
        totalCount:
          matchedProjects.length +
          matchedExperiences.length +
          matchedRepos.length,
      };
    });
  }, [data.stackItems, sortedProjects, data.experiences, github]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const s of data.stackItems) set.add(s.category);
    return Array.from(set);
  }, [data.stackItems]);

  const backedCount = useMemo(
    () => evidenceItems.filter((e) => e.totalCount > 0).length,
    [evidenceItems]
  );

  const filteredGrouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, StackEvidence[]>();

    for (const entry of evidenceItems) {
      if (selectedCategory !== "All" && entry.item.category !== selectedCategory) {
        continue;
      }
      if (onlyBacked && entry.totalCount === 0) {
        continue;
      }
      if (q) {
        const nameHit = entry.item.name.toLowerCase().includes(q);
        const catHit = entry.item.category.toLowerCase().includes(q);
        const projHit = entry.projects.some((p) =>
          p.title.toLowerCase().includes(q)
        );
        if (!nameHit && !catHit && !projHit) continue;
      }

      const list = map.get(entry.item.category) ?? [];
      list.push(entry);
      map.set(entry.item.category, list);
    }

    return Array.from(map.entries());
  }, [evidenceItems, selectedCategory, onlyBacked, query]);

  if (data.stackItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center font-mono text-[13px] text-[var(--ide-fg-subtle)]">
        No technologies published in stack.config.ts yet.
      </div>
    );
  }

  const topLanguages = (github?.languages ?? []).slice(0, 7);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      {/* Header */}
      <div className="border-b border-[var(--ide-border-strong)] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ide-fg)]">
          Tech Stack
        </h1>
        <p className="mt-1 font-mono text-[13px] text-[var(--ide-fg-muted)]">
          {data.stackItems.length} technologies across {categories.length}{" "}
          categories · {backedCount} backed by shipped projects, roles, or
          public GitHub repos
        </p>
      </div>

      {/* Live GitHub Language Breakdown */}
      {topLanguages.length > 0 && (
        <section className="mt-6 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ide-border)] bg-[var(--ide-surface)] px-4 py-2.5 font-mono text-[12px]">
            <span className="inline-flex items-center gap-2 font-medium text-[var(--ide-fg)]">
              <GithubLogo size={14} className="text-[var(--ide-accent)]" />
              GitHub Repo Languages (@{username})
            </span>
            <button
              type="button"
              onClick={() => onOpenFile("activity.log")}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--ide-fg-muted)] hover:text-[var(--ide-accent)]"
            >
              <span>{github?.repoIndex.length ?? 0} public repos</span>
              <ArrowUpRight size={12} />
            </button>
          </div>

          <div className="p-4">
            {/* Segmented Flat Bar */}
            <div className="flex h-2.5 w-full overflow-hidden border border-[var(--ide-border)] bg-[var(--ide-editor)]">
              {topLanguages.map((lang, idx) => (
                <div
                  key={lang.name}
                  title={`${lang.name}: ${lang.repoCount} repo${lang.repoCount === 1 ? "" : "s"} (${lang.percentage}%)`}
                  style={{
                    width: `${Math.max(lang.percentage, 2)}%`,
                    backgroundColor:
                      LANG_BAR_COLORS[idx % LANG_BAR_COLORS.length],
                  }}
                  className="h-full border-r border-[var(--ide-sidebar)] last:border-r-0"
                />
              ))}
            </div>

            {/* Language Chips (click to filter stack) */}
            <div className="mt-3 flex flex-wrap gap-2">
              {topLanguages.map((lang, idx) => {
                const isActive =
                  query.trim().toLowerCase() === lang.name.toLowerCase();
                return (
                  <button
                    key={lang.name}
                    type="button"
                    onClick={() =>
                      setQuery(isActive ? "" : lang.name)
                    }
                    className={`inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      isActive
                        ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                        : "border-[var(--ide-border)] bg-[var(--ide-editor)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-border-strong)] hover:text-[var(--ide-fg)]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0"
                      style={{
                        backgroundColor:
                          LANG_BAR_COLORS[idx % LANG_BAR_COLORS.length],
                      }}
                    />
                    <span className="font-medium text-[var(--ide-fg)]">
                      {lang.name}
                    </span>
                    <span className="tabular-nums text-[var(--ide-fg-subtle)]">
                      {lang.repoCount} ({lang.percentage}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-9 min-w-[200px] flex-1 items-center border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] focus-within:border-[var(--ide-accent)]">
            <MagnifyingGlass
              size={14}
              className="ml-3 shrink-0 text-[var(--ide-fg-subtle)]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter stack or project..."
              aria-label="Filter tech stack"
              className="h-full min-w-0 flex-1 bg-transparent px-2.5 font-mono text-[12px] text-[var(--ide-fg)] placeholder:text-[var(--ide-fg-subtle)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear stack filter"
                className="inline-flex h-8 w-8 items-center justify-center text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOnlyBacked((v) => !v)}
            aria-pressed={onlyBacked}
            className={`inline-flex h-9 items-center gap-1.5 border px-3 font-mono text-[12px] transition-colors ${
              onlyBacked
                ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                : "border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
            }`}
          >
            <CheckCircle
              size={14}
              className={onlyBacked ? "text-[var(--ide-accent)]" : ""}
            />
            <span>Backed by work</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={`border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              selectedCategory === "All"
                ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                : "border-[var(--ide-border)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-border-strong)] hover:text-[var(--ide-fg)]"
            }`}
          >
            All ({data.stackItems.length})
          </button>
          {categories.map((cat) => {
            const count = data.stackItems.filter((s) => s.category === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                    : "border-[var(--ide-border)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-border-strong)] hover:text-[var(--ide-fg)]"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Evidence-Based Stack Categories */}
      {filteredGrouped.length === 0 ? (
        <div className="mt-6 border border-[var(--ide-border)] bg-[var(--ide-sidebar)] p-8 text-center font-mono text-[13px] text-[var(--ide-fg-subtle)]">
          No matching technologies. Try clearing the search or category filter.
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-5">
          {filteredGrouped.map(([category, entries]) => (
            <section
              key={category}
              className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-4 py-2.5">
                <h2 className="font-mono text-[12px] font-medium uppercase tracking-wider text-[var(--ide-fg)]">
                  {category}
                </h2>
                <span className="font-mono text-[12px] tabular-nums text-[var(--ide-fg-muted)]">
                  {entries.length}
                </span>
              </div>

              <div className="divide-y divide-[var(--ide-border)]">
                {entries.map((entry) => {
                  const isExpanded = expandedId === entry.item._id;
                  const hasProof = entry.totalCount > 0;

                  return (
                    <div key={entry.item._id}>
                      <button
                        type="button"
                        disabled={!hasProof}
                        onClick={() =>
                          setExpandedId(isExpanded ? null : entry.item._id)
                        }
                        className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                          hasProof
                            ? "cursor-pointer hover:bg-[var(--ide-surface)]"
                            : "cursor-default"
                        } ${isExpanded ? "bg-[var(--ide-active-line)]" : ""}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)]">
                            <StackIcon
                              name={entry.item.name}
                              icon={entry.item.icon}
                              size={17}
                            />
                          </span>
                          <span className="truncate text-[14px] font-medium text-[var(--ide-fg)]">
                            {entry.item.name}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          {entry.projects.length > 0 && (
                            <span className="inline-flex items-center gap-1 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2 py-0.5 tabular-nums text-[var(--ide-accent)]">
                              <FolderSimple size={12} />
                              {entry.projects.length} project
                              {entry.projects.length === 1 ? "" : "s"}
                            </span>
                          )}
                          {entry.experiences.length > 0 && (
                            <span className="inline-flex items-center gap-1 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2 py-0.5 tabular-nums text-[var(--ide-fg-muted)]">
                              <Briefcase size={12} />
                              {entry.experiences.length} role
                              {entry.experiences.length === 1 ? "" : "s"}
                            </span>
                          )}
                          {entry.repos.length > 0 && (
                            <span className="inline-flex items-center gap-1 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2 py-0.5 tabular-nums text-[var(--ide-green)]">
                              <GithubLogo size={12} />
                              {entry.repos.length} repo
                              {entry.repos.length === 1 ? "" : "s"}
                            </span>
                          )}
                          {hasProof && (
                            <span className="ml-0.5 text-[var(--ide-fg-subtle)]">
                              {isExpanded ? (
                                <CaretDown size={13} />
                              ) : (
                                <CaretRight size={13} />
                              )}
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Click-to-Verify Evidence Drawer */}
                      {isExpanded && hasProof && (
                        <div className="border-t border-[var(--ide-border)] bg-[var(--ide-editor)] px-4 py-3.5 sm:pl-15">
                          <div className="flex flex-col gap-3">
                            {entry.projects.length > 0 && (
                              <div>
                                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                                  Shipped Projects
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {entry.projects.map((p) => (
                                    <button
                                      key={p._id}
                                      type="button"
                                      onClick={() =>
                                        onOpenFile(`projects/${p.slug}.mdx`)
                                      }
                                      className="inline-flex items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-2.5 py-1 font-mono text-[12px] text-[var(--ide-fg)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-accent)]"
                                    >
                                      <FolderSimple size={12} />
                                      <span>{p.title}</span>
                                      {p.projectDate && (
                                        <span className="text-[10px] text-[var(--ide-fg-subtle)]">
                                          · {formatProjectDate(p.projectDate)}
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {entry.experiences.length > 0 && (
                              <div>
                                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                                  Work Experience
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {entry.experiences.map((exp) => (
                                    <button
                                      key={exp._id}
                                      type="button"
                                      onClick={() =>
                                        onOpenFile("experience.json")
                                      }
                                      className="inline-flex items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-2.5 py-1 font-mono text-[12px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
                                    >
                                      <Briefcase size={12} />
                                      <span>
                                        {exp.role} @ {exp.company}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {entry.repos.length > 0 && (
                              <div>
                                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                                  Public GitHub Repositories (
                                  {entry.repos.length})
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {entry.repos.slice(0, 8).map((repo) => (
                                    <a
                                      key={repo.name}
                                      href={repo.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 border border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-2.5 py-1 font-mono text-[11px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
                                    >
                                      <GithubLogo size={12} />
                                      <span>{repo.name}</span>
                                      <span className="text-[10px] text-[var(--ide-fg-subtle)]">
                                        {formatRelativeTime(repo.pushedAt)}
                                      </span>
                                      <ArrowUpRight size={11} />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
