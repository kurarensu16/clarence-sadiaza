import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import {
  extractGitHubUsername,
  type GitHubActivityPayload,
  type GitHubCommitItem,
  type GitHubContributionDay,
  type GitHubLanguageStat,
  type GitHubRepoItem,
  type GitHubRepoSummary,
} from "@/lib/github-types";
import type { PublicPortfolioData } from "@/lib/portfolio-types";

const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const DEFAULT_OWNER = "kurarensu16";

interface CacheEntry {
  expiresAt: number;
  data: GitHubActivityPayload;
}

// Single bounded cache entry for the portfolio owner only (prevents proxy/memory abuse)
let ownerCache: CacheEntry | null = null;

async function resolveOwnerGitHubUsername(): Promise<string> {
  const envUser = process.env.GITHUB_USERNAME?.trim();
  if (envUser && USERNAME_RE.test(envUser)) {
    return envUser;
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (convexUrl) {
    try {
      const client = new ConvexHttpClient(convexUrl);
      const portfolio = (await client.query(
        api.portfolio.getPublicPortfolio,
        {}
      )) as PublicPortfolioData | null;
      if (portfolio) {
        const extracted = extractGitHubUsername(portfolio);
        if (USERNAME_RE.test(extracted)) {
          return extracted;
        }
      }
    } catch {
      // Fall through to default owner
    }
  }

  return DEFAULT_OWNER;
}

function buildGitHubHeaders(token?: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "clarence-sadiaza-ide-portfolio",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function groupDaysIntoWeeks(
  days: GitHubContributionDay[]
): GitHubContributionDay[][] {
  if (days.length === 0) return [];
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const weeks: GitHubContributionDay[][] = [];
  let currentWeek: GitHubContributionDay[] = [];

  for (const day of sorted) {
    const dow = new Date(`${day.date}T00:00:00Z`).getUTCDay(); // 0 = Sun
    if (dow === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(day);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }
  return weeks.slice(-53);
}

async function fetchGraphQLCalendar(
  username: string,
  token: string
): Promise<{ totalContributions: number; weeks: GitHubContributionDay[][] } | null> {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "clarence-sadiaza-ide-portfolio",
      },
      body: JSON.stringify({ query, variables: { login: username } }),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              totalContributions: number;
              weeks: Array<{
                contributionDays: Array<{
                  date: string;
                  contributionCount: number;
                  contributionLevel: string;
                }>;
              }>;
            };
          };
        };
      };
    };

    const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal) return null;

    const levelMap: Record<string, 0 | 1 | 2 | 3 | 4> = {
      NONE: 0,
      FIRST_QUARTILE: 1,
      SECOND_QUARTILE: 2,
      THIRD_QUARTILE: 3,
      FOURTH_QUARTILE: 4,
    };

    const weeks: GitHubContributionDay[][] = cal.weeks.map((w) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        level: levelMap[d.contributionLevel] ?? 0,
      }))
    );

    return {
      totalContributions: cal.totalContributions,
      weeks: weeks.slice(-53),
    };
  } catch {
    return null;
  }
}

async function fetchPublicCalendar(
  username: string
): Promise<{ totalContributions: number; weeks: GitHubContributionDay[][] }> {
  try {
    const res = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions`,
      {
        headers: {
          "User-Agent": "clarence-sadiaza-ide-portfolio",
          Accept: "text/html",
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      return { totalContributions: 0, weeks: [] };
    }

    const html = await res.text();

    // Parse tooltip counts by cell id: <tool-tip ... for="contribution-day-component-...">4 contributions on ...
    const countById = new Map<string, number>();
    const tooltipRe =
      /<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi;
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tooltipRe.exec(html)) !== null) {
      const id = tMatch[1];
      const text = tMatch[2].replace(/<[^>]+>/g, "").trim();
      const numMatch = /^(\d[\d,]*)\s+contribution/i.exec(text);
      if (numMatch) {
        countById.set(id, Number(numMatch[1].replace(/,/g, "")));
      } else if (/^no\s+contribution/i.test(text)) {
        countById.set(id, 0);
      }
    }

    // Parse each contribution day cell
    const days: GitHubContributionDay[] = [];
    const tdRe = /<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/gi;
    let dMatch: RegExpExecArray | null;
    while ((dMatch = tdRe.exec(html)) !== null) {
      const tag = dMatch[0];
      const date = dMatch[1];
      const levelMatch = /data-level="([0-4])"/.exec(tag);
      const idMatch = /\bid="([^"]+)"/.exec(tag);
      const level = (levelMatch ? Number(levelMatch[1]) : 0) as
        | 0
        | 1
        | 2
        | 3
        | 4;
      const count =
        (idMatch ? countById.get(idMatch[1]) : undefined) ??
        (level === 0 ? 0 : level);
      days.push({ date, count, level });
    }

    // Parse total contributions header ("342 contributions in the last year")
    const totalMatch = /([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i.exec(
      html
    );
    const parsedTotal = totalMatch
      ? Number(totalMatch[1].replace(/,/g, ""))
      : days.reduce((sum, d) => sum + d.count, 0);

    return {
      totalContributions: parsedTotal,
      weeks: groupDaysIntoWeeks(days),
    };
  } catch {
    return { totalContributions: 0, weeks: [] };
  }
}

async function fetchCalendar(
  username: string,
  token?: string
): Promise<{
  totalContributions: number;
  weeks: GitHubContributionDay[][];
  source: "graphql" | "public";
}> {
  if (token) {
    const gql = await fetchGraphQLCalendar(username, token);
    if (gql) {
      return { ...gql, source: "graphql" };
    }
  }
  const pub = await fetchPublicCalendar(username);
  return { ...pub, source: "public" };
}

export async function GET() {
  if (ownerCache && ownerCache.expiresAt > Date.now()) {
    return Response.json(ownerCache.data, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
      },
    });
  }

  const rawUser = await resolveOwnerGitHubUsername();
  const token = process.env.GITHUB_TOKEN?.trim();
  const headers = buildGitHubHeaders(token);

  const [userRes, reposRes, calendarResult] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(rawUser)}`, {
      headers,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }).catch(() => null),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(rawUser)}/repos?sort=pushed&per_page=100&type=owner`,
      { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }
    ).catch(() => null),
    fetchCalendar(rawUser, token),
  ]);

  let publicRepos = 0;
  let followers = 0;
  let profileUrl = `https://github.com/${rawUser}`;
  let degraded = false;

  if (userRes && userRes.ok) {
    const u = (await userRes.json()) as {
      public_repos?: number;
      followers?: number;
      html_url?: string;
    };
    publicRepos = u.public_repos ?? 0;
    followers = u.followers ?? 0;
    profileUrl = u.html_url ?? profileUrl;
  } else {
    degraded = true;
  }

  const repos: GitHubRepoItem[] = [];
  const repoIndex: GitHubRepoSummary[] = [];
  const langMap = new Map<string, { count: number; latestPushedAt: string }>();

  if (reposRes && reposRes.ok) {
    const rawRepos = (await reposRes.json()) as Array<{
      name: string;
      full_name: string;
      description: string | null;
      language: string | null;
      topics?: string[];
      stargazers_count: number;
      forks_count: number;
      pushed_at: string;
      html_url: string;
      fork?: boolean;
    }>;

    for (const r of rawRepos) {
      if (r.fork) continue;

      repoIndex.push({
        name: r.name,
        url: r.html_url,
        language: r.language,
        topics: Array.isArray(r.topics) ? r.topics : [],
        pushedAt: r.pushed_at,
        stars: r.stargazers_count,
      });

      if (r.language) {
        const prev = langMap.get(r.language);
        if (!prev) {
          langMap.set(r.language, { count: 1, latestPushedAt: r.pushed_at });
        } else {
          prev.count += 1;
          if (r.pushed_at > prev.latestPushedAt) {
            prev.latestPushedAt = r.pushed_at;
          }
        }
      }

      if (repos.length < 6) {
        repos.push({
          name: r.name,
          fullName: r.full_name,
          description: r.description,
          language: r.language,
          stars: r.stargazers_count,
          forks: r.forks_count,
          pushedAt: r.pushed_at,
          url: r.html_url,
        });
      }
    }
  }

  const totalLangRepos = Array.from(langMap.values()).reduce(
    (sum, v) => sum + v.count,
    0
  );
  const languages: GitHubLanguageStat[] = Array.from(langMap.entries())
    .map(([name, info]) => ({
      name,
      repoCount: info.count,
      percentage:
        totalLangRepos > 0
          ? Math.round((info.count / totalLangRepos) * 100)
          : 0,
      latestPushedAt: info.latestPushedAt,
    }))
    .sort((a, b) => b.repoCount - a.repoCount);

  // Fetch recent commits directly from the top 4 recently pushed repos
  // (GitHub's /events/public PushEvent payload no longer includes commit lists)
  const commits: GitHubCommitItem[] = [];
  if (repos.length > 0) {
    const topRepos = repos.slice(0, 4);
    const commitLists = await Promise.all(
      topRepos.map(async (repo) => {
        try {
          const res = await fetch(
            `https://api.github.com/repos/${repo.fullName}/commits?per_page=5`,
            { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }
          );
          if (!res.ok) return [] as GitHubCommitItem[];
          const raw = (await res.json()) as Array<{
            sha: string;
            html_url: string;
            commit?: {
              message?: string;
              author?: { date?: string };
              committer?: { date?: string };
            };
          }>;
          return raw.map((c) => ({
            sha: c.sha,
            shortSha: c.sha.slice(0, 7),
            message: c.commit?.message?.split("\n")[0]?.trim() || "Update",
            repo: repo.name,
            date:
              c.commit?.author?.date ??
              c.commit?.committer?.date ??
              repo.pushedAt,
            url: c.html_url,
          }));
        } catch {
          return [] as GitHubCommitItem[];
        }
      })
    );

    const merged = commitLists
      .flat()
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const seen = new Set<string>();
    for (const item of merged) {
      if (seen.has(item.sha)) continue;
      seen.add(item.sha);
      commits.push(item);
      if (commits.length >= 12) break;
    }
  }

  const payload: GitHubActivityPayload = {
    username: rawUser,
    profileUrl,
    publicRepos,
    followers,
    totalContributions: calendarResult.totalContributions,
    weeks: calendarResult.weeks,
    commits,
    repos,
    languages,
    repoIndex,
    fetchedAt: Date.now(),
    source: calendarResult.source,
    degraded:
      degraded &&
      calendarResult.weeks.length === 0 &&
      commits.length === 0 &&
      repos.length === 0,
  };

  ownerCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: payload,
  };

  return Response.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
