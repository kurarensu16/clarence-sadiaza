import type { PublicPortfolioData } from "./portfolio-types";

export interface GitHubContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GitHubCommitItem {
  sha: string;
  shortSha: string;
  message: string;
  repo: string;
  date: string;
  url: string;
}

export interface GitHubRepoItem {
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  pushedAt: string;
  url: string;
}

export interface GitHubLanguageStat {
  name: string;
  repoCount: number;
  percentage: number;
  latestPushedAt: string;
}

export interface GitHubRepoSummary {
  name: string;
  url: string;
  language: string | null;
  topics: string[];
  pushedAt: string;
  stars: number;
}

export interface GitHubActivityPayload {
  username: string;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  totalContributions: number;
  weeks: GitHubContributionDay[][];
  commits: GitHubCommitItem[];
  repos: GitHubRepoItem[];
  languages: GitHubLanguageStat[];
  repoIndex: GitHubRepoSummary[];
  fetchedAt: number;
  source: "graphql" | "public";
  degraded?: boolean;
}

const DEFAULT_GITHUB_USERNAME = "kurarensu16";

/**
 * Extracts the GitHub username from the portfolio's Contact socials list.
 */
export function extractGitHubUsername(data: PublicPortfolioData): string {
  const socials = data.contact?.socials ?? [];
  for (const s of socials) {
    const isGh =
      s.platform.toLowerCase().includes("github") ||
      s.url.toLowerCase().includes("github.com/");
    if (!isGh) continue;
    try {
      const parsed = new URL(s.url);
      if (parsed.hostname.toLowerCase().includes("github.com")) {
        const seg = parsed.pathname.replace(/^\/+|\/+$/g, "").split("/")[0];
        if (seg && /^[a-zA-Z0-9-]{1,39}$/.test(seg)) {
          return seg;
        }
      }
    } catch {
      const cleanHandle = s.handle.replace(/^@/, "").trim();
      if (/^[a-zA-Z0-9-]{1,39}$/.test(cleanHandle)) {
        return cleanHandle;
      }
    }
  }
  return DEFAULT_GITHUB_USERNAME;
}

export function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
