"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  GitCommit,
  GithubLogo,
  Star,
  GitFork,
  ArrowsClockwise,
} from "@phosphor-icons/react";
import type { PublicPortfolioData } from "@/lib/portfolio-types";
import {
  extractGitHubUsername,
  formatRelativeTime,
  type GitHubActivityPayload,
  type GitHubContributionDay,
} from "@/lib/github-types";
import { CodeView } from "./code-view";

const LEVEL_VARS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "var(--gh-l0, #232834)",
  1: "var(--gh-l1, #1b5e3c)",
  2: "var(--gh-l2, #278858)",
  3: "var(--gh-l3, #35b274)",
  4: "var(--gh-l4, #53d699)",
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatFullDate(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const month = MONTH_NAMES[Number(m[2]) - 1] ?? m[2];
  return `${month} ${Number(m[3])}, ${m[1]}`;
}

function useGitHubActivity(username: string) {
  const [activity, setActivity] = useState<GitHubActivityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/github?username=${encodeURIComponent(username)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`GitHub request failed (${res.status})`);
        return (await res.json()) as GitHubActivityPayload;
      })
      .then((payload) => {
        if (!cancelled) setActivity(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load activity");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [username, nonce]);

  return {
    activity,
    loading,
    error,
    refresh: () => setNonce((n) => n + 1),
  };
}

export function GitHubActivityView({ data }: { data: PublicPortfolioData }) {
  const username = useMemo(() => extractGitHubUsername(data), [data]);
  const { activity, loading, error, refresh } = useGitHubActivity(username);
  const [hoveredDay, setHoveredDay] = useState<GitHubContributionDay | null>(
    null
  );

  // Compute month labels for the heatmap header
  const monthLabels = useMemo(() => {
    if (!activity?.weeks.length) return [];
    const labels: Array<{ weekIndex: number; label: string }> = [];
    let lastMonth = -1;
    activity.weeks.forEach((week, idx) => {
      const firstDay = week[0];
      if (!firstDay) return;
      const month = Number(firstDay.date.slice(5, 7)) - 1;
      if (month !== lastMonth) {
        if (idx === 0 || idx - (labels[labels.length - 1]?.weekIndex ?? -10) >= 3) {
          labels.push({ weekIndex: idx, label: MONTH_NAMES[month] ?? "" });
        }
        lastMonth = month;
      }
    });
    return labels;
  }, [activity]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ide-border-strong)] pb-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ide-fg)]">
            GitHub Activity
          </h1>
          <p className="mt-1 font-mono text-[13px] text-[var(--ide-fg-muted)]">
            Live public contributions, commits, and repositories for @{username}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-3 font-mono text-[12px] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)] disabled:opacity-50"
          >
            <ArrowsClockwise
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
          <a
            href={activity?.profileUrl ?? `https://github.com/${username}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-accent)] bg-[var(--ide-accent)] px-3.5 font-mono text-[12px] font-medium text-[var(--ide-accent-fg)] hover:opacity-90"
          >
            <GithubLogo size={15} />
            @{username}
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      {loading && !activity ? (
        <div className="mt-6 border border-[var(--ide-border)] bg-[var(--ide-sidebar)] p-8 text-center font-mono text-[13px] text-[var(--ide-fg-muted)]">
          Fetching live GitHub activity for @{username}...
        </div>
      ) : error || activity?.degraded ? (
        <div className="mt-6 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] p-6">
          <div className="font-mono text-[13px] text-[var(--ide-fg)]">
            Unable to load live GitHub activity right now.
          </div>
          <p className="mt-1.5 text-[14px] text-[var(--ide-fg-muted)]">
            GitHub may be temporarily rate-limiting public requests. You can
            view all repositories and contributions directly on GitHub.
          </p>
          <a
            href={`https://github.com/${username}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex h-9 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-3.5 font-mono text-[12px] text-[var(--ide-fg)] hover:border-[var(--ide-accent)]"
          >
            <GithubLogo size={15} />
            Open github.com/{username}
            <ArrowUpRight size={13} />
          </a>
        </div>
      ) : activity ? (
        <div className="mt-6 flex flex-col gap-6">
          {/* Summary Metrics Row */}
          <div className="grid grid-cols-1 border-t border-l border-[var(--ide-border-strong)] sm:grid-cols-3">
            <div className="border-r border-b border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4 py-3.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                Contributions (12m)
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--ide-fg)]">
                {activity.totalContributions.toLocaleString()}
              </div>
            </div>
            <div className="border-r border-b border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4 py-3.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                Public Repositories
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--ide-fg)]">
                {activity.publicRepos}
              </div>
            </div>
            <div className="border-r border-b border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4 py-3.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                Recent Public Commits
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--ide-fg)]">
                {activity.commits.length}
              </div>
            </div>
          </div>

          {/* 52-Week Contribution Heatmap */}
          {activity.weeks.length > 0 && (
            <section className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ide-border)] bg-[var(--ide-surface)] px-4 py-2.5 font-mono text-[12px]">
                <span className="font-medium text-[var(--ide-fg)]">
                  Contribution Graph
                </span>
                <span className="tabular-nums text-[var(--ide-fg-muted)]">
                  {hoveredDay
                    ? `${hoveredDay.count} contribution${hoveredDay.count === 1 ? "" : "s"} on ${formatFullDate(hoveredDay.date)}`
                    : `${activity.totalContributions.toLocaleString()} contributions in the last year`}
                </span>
              </div>

              <div className="overflow-x-auto p-4">
                <div className="inline-flex min-w-max flex-col gap-1.5">
                  {/* Month Labels */}
                  <div className="relative h-4 font-mono text-[10px] text-[var(--ide-fg-subtle)]">
                    {monthLabels.map((m) => (
                      <span
                        key={`${m.weekIndex}-${m.label}`}
                        style={{ left: `${m.weekIndex * 14}px` }}
                        className="absolute top-0"
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>

                  {/* 52-week columns x 7 days */}
                  <div
                    className="flex gap-[3px]"
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                    {activity.weeks.map((week, wIdx) => (
                      <div key={wIdx} className="flex flex-col gap-[3px]">
                        {week.map((day) => (
                          <button
                            key={day.date}
                            type="button"
                            onMouseEnter={() => setHoveredDay(day)}
                            onFocus={() => setHoveredDay(day)}
                            title={`${day.count} contribution${day.count === 1 ? "" : "s"} on ${formatFullDate(day.date)}`}
                            aria-label={`${day.count} contributions on ${formatFullDate(day.date)}`}
                            style={{
                              backgroundColor: LEVEL_VARS[day.level],
                              boxShadow: "inset 0 0 0 1px rgba(128,128,128,0.16)",
                            }}
                            className="block h-[11px] w-[11px] shrink-0 transition-transform hover:scale-125 focus:outline-1 focus:outline-[var(--ide-accent)]"
                          />
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Legend */}
                  <div className="mt-2 flex items-center justify-end gap-1.5 font-mono text-[10px] text-[var(--ide-fg-subtle)]">
                    <span>Less</span>
                    {([0, 1, 2, 3, 4] as const).map((lvl) => (
                      <span
                        key={lvl}
                        style={{
                          backgroundColor: LEVEL_VARS[lvl],
                          boxShadow: "inset 0 0 0 1px rgba(128,128,128,0.16)",
                        }}
                        className="inline-block h-[10px] w-[10px]"
                      />
                    ))}
                    <span>More</span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Recent Commits (git log) */}
          <section className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)]">
            <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-surface)] px-4 py-2.5 font-mono text-[12px]">
              <span className="inline-flex items-center gap-2 font-medium text-[var(--ide-fg)]">
                <GitCommit size={15} className="text-[var(--ide-accent)]" />
                Recent Commits (git log)
              </span>
              <span className="tabular-nums text-[var(--ide-fg-muted)]">
                {activity.commits.length} shown
              </span>
            </div>

            {activity.commits.length === 0 ? (
              <div className="p-5 font-mono text-[12px] text-[var(--ide-fg-subtle)]">
                No recent public push commits found.
              </div>
            ) : (
              <div className="divide-y divide-[var(--ide-border)]">
                {activity.commits.map((commit) => (
                  <a
                    key={commit.sha}
                    href={commit.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col justify-between gap-1.5 px-4 py-3 transition-colors hover:bg-[var(--ide-surface)] sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 font-mono text-[12px] tabular-nums text-[var(--ide-accent)]">
                        {commit.shortSha}
                      </span>
                      <span className="truncate text-[14px] text-[var(--ide-fg)]">
                        {commit.message}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-[var(--ide-fg-muted)]">
                      <span className="border border-[var(--ide-border)] bg-[var(--ide-editor)] px-2 py-0.5">
                        {commit.repo}
                      </span>
                      <span className="tabular-nums text-[var(--ide-fg-subtle)]">
                        {formatRelativeTime(commit.date)}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* Recently Active Repositories */}
          {activity.repos.length > 0 && (
            <section>
              <div className="mb-3 font-mono text-[12px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
                Recently Active Repositories
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activity.repos.map((repo) => (
                  <a
                    key={repo.fullName}
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col justify-between border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] p-4 transition-colors hover:border-[var(--ide-accent)] hover:bg-[var(--ide-surface)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[13px] font-semibold text-[var(--ide-fg)]">
                          {repo.name}
                        </span>
                        <ArrowUpRight
                          size={14}
                          className="shrink-0 text-[var(--ide-fg-subtle)]"
                        />
                      </div>
                      {repo.description && (
                        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--ide-fg-muted)]">
                          {repo.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--ide-border)] pt-2.5 font-mono text-[11px] text-[var(--ide-fg-subtle)]">
                      <div className="flex items-center gap-3">
                        {repo.language && (
                          <span className="text-[var(--ide-fg-muted)]">
                            {repo.language}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Star size={12} /> {repo.stars}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <GitFork size={12} /> {repo.forks}
                        </span>
                      </div>
                      <span className="tabular-nums">
                        {formatRelativeTime(repo.pushedAt)}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function GitHubActivityCodeView({ data }: { data: PublicPortfolioData }) {
  const username = useMemo(() => extractGitHubUsername(data), [data]);
  const { activity, loading } = useGitHubActivity(username);

  const code = useMemo(() => {
    if (loading && !activity) {
      return `# git log --oneline --decorate\n# Fetching public activity for @${username}...`;
    }
    if (!activity || activity.degraded) {
      return `# git log --oneline --decorate\n# Unable to reach GitHub right now.\n# Profile: https://github.com/${username}`;
    }

    const lines = [
      `# git log --oneline --decorate  (@${activity.username})`,
      `# Contributions (12m): ${activity.totalContributions} | Public Repos: ${activity.publicRepos}`,
      ``,
      ...(activity.commits.length > 0
        ? activity.commits.map(
            (c) =>
              `* ${c.shortSha} (${c.repo}) ${c.message}  [${formatRelativeTime(c.date)}]`
          )
        : [`# No recent public push commits.`]),
      ``,
      `# Active Repositories`,
      ...activity.repos.map(
        (r) =>
          `  - ${r.name}${r.language ? ` [${r.language}]` : ""} (${r.stars}★) — ${r.url}`
      ),
    ];
    return lines.join("\n");
  }, [activity, loading, username]);

  return <CodeView code={code} />;
}
