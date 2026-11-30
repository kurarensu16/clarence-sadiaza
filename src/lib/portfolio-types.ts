export interface AboutData {
  _id?: string;
  fullName: string;
  handle: string;
  headline: string;
  tagline: string;
  bio: string;
  location: string;
  availabilityStatus: string;
  availabilityState: "available" | "open" | "busy";
  avatarUrl?: string | null;
  resumeUrl?: string | null;
  highlights: Array<{ label: string; value: string }>;
}

export interface ExperienceData {
  _id: string;
  company: string;
  role: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  summary: string;
  highlights: string[];
  techStack: string[];
  order: number;
  published: boolean;
}

export interface StackItemData {
  _id: string;
  name: string;
  category: string;
  proficiency: "Core" | "Proficient" | "Familiar";
  icon?: string;
  order: number;
  published: boolean;
}

export interface ProjectImageItem {
  storageId: string;
  url: string;
}

export interface ProjectData {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  projectDate?: string; // YYYY-MM
  coverUrl?: string | null;
  gallery?: ProjectImageItem[];
  techStack: string[];
  liveUrl?: string;
  repoUrl?: string;
  status: "Live" | "In Progress" | "Archived";
  featured: boolean;
  order: number;
  published: boolean;
}

export interface CertificationData {
  _id: string;
  title: string;
  issuer: string;
  issueDate: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  badgeUrl?: string | null;
  order: number;
  published: boolean;
}

export interface ContactData {
  _id?: string;
  email: string;
  location: string;
  timezone: string;
  availabilityNote: string;
  socials: Array<{
    platform: string;
    label: string;
    url: string;
    handle: string;
  }>;
}

export interface KnowledgeDocData {
  _id: string;
  title: string;
  category: string;
  content: string;
  published: boolean;
  updatedAt: number;
}

export interface PublicPortfolioData {
  about: AboutData | null;
  experiences: ExperienceData[];
  stackItems: StackItemData[];
  projects: ProjectData[];
  certifications: CertificationData[];
  contact: ContactData | null;
}

export const ADMIN_TERMINAL_SESSION_KEY = "ide-terminal-admin-entry";

export function formatProjectDate(value?: string): string {
  if (!value) return "Undated";
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value.trim());
  if (!match) return value;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const months = [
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
  return `${months[monthIdx] ?? match[2]} ${year}`;
}

export function formatExactProjectDate(value?: string): string {
  if (!value) return "Undated";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return formatProjectDate(value);
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = [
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
  return `${months[monthIdx] ?? match[2]} ${day}, ${year}`;
}

export function normalizeDateInputValue(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
  return "";
}

export function sortProjectsNewestFirst<
  T extends { projectDate?: string; order: number },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const da = normalizeDateInputValue(a.projectDate);
    const db = normalizeDateInputValue(b.projectDate);
    if (da && db && da !== db) {
      return db.localeCompare(da);
    }
    if (da && !db) return -1;
    if (!da && db) return 1;
    return a.order - b.order;
  });
}

/**
 * Clean fallback data displayed when Convex is not yet connected or before
 * the admin populates content.
 */
export const FALLBACK_PORTFOLIO: PublicPortfolioData = {
  about: {
    fullName: "Clarence Sadiaza",
    handle: "clarence-sadiaza",
    headline: "Full-Stack Software Engineer",
    tagline:
      "Designing and shipping fast web software, real-time backends, and clean developer interfaces.",
    bio: "I build production web applications with TypeScript, Next.js, React, and Convex. I focus on clear system boundaries, responsive user interfaces, and maintainable codebases.",
    location: "Philippines",
    availabilityStatus: "Available for work",
    availabilityState: "available",
    avatarUrl: null,
    resumeUrl: null,
    highlights: [
      { label: "Role", value: "Full-Stack Engineer" },
      { label: "Core Stack", value: "TypeScript · Next.js · Convex" },
      { label: "Timezone", value: "UTC+8" },
    ],
  },
  experiences: [
    {
      _id: "sample-exp-1",
      company: "Acme Engineering",
      role: "Full-Stack Software Engineer",
      employmentType: "Full-time",
      location: "Remote",
      startDate: "2024-01",
      isCurrent: true,
      summary:
        "Owned end-to-end delivery of web applications, real-time data pipelines, and internal developer tooling.",
      highlights: [
        "Built reactive full-stack features with Next.js App Router, TypeScript, and Convex.",
        "Designed modular headless UI primitives with full keyboard accessibility.",
        "Improved core interface latency and streamlined release workflows.",
      ],
      techStack: ["TypeScript", "Next.js", "React", "Convex", "Tailwind CSS"],
      order: 0,
      published: true,
    },
  ],
  stackItems: [
    { _id: "s-1", name: "TypeScript", category: "Languages", proficiency: "Core", icon: "typescript", order: 0, published: true },
    { _id: "s-2", name: "JavaScript", category: "Languages", proficiency: "Core", icon: "javascript", order: 1, published: true },
    { _id: "s-3", name: "Next.js", category: "Frontend", proficiency: "Core", icon: "nextjs", order: 2, published: true },
    { _id: "s-4", name: "React", category: "Frontend", proficiency: "Core", icon: "react", order: 3, published: true },
    { _id: "s-5", name: "Tailwind CSS", category: "Frontend", proficiency: "Core", icon: "tailwind", order: 4, published: true },
    { _id: "s-6", name: "Convex", category: "Backend", proficiency: "Core", icon: "convex", order: 5, published: true },
    { _id: "s-7", name: "Node.js", category: "Backend", proficiency: "Proficient", icon: "nodejs", order: 6, published: true },
    { _id: "s-8", name: "PostgreSQL", category: "Database", proficiency: "Proficient", icon: "postgresql", order: 7, published: true },
    { _id: "s-9", name: "Git & GitHub", category: "Tools & Infra", proficiency: "Core", icon: "git", order: 8, published: true },
    { _id: "s-10", name: "Vercel", category: "Tools & Infra", proficiency: "Core", icon: "vercel", order: 9, published: true },
  ],
  projects: [
    {
      _id: "sample-proj-1",
      title: "IDE Portfolio & Personal CMS",
      slug: "ide-portfolio-cms",
      shortDescription:
        "Hybrid IDE developer portfolio powered by Next.js, Convex, UI SDK, and a single-admin CMS.",
      fullDescription:
        "A personal portfolio built to behave like a real engineering workspace rather than a static brochure.\n\nFeatures resizable panels via UI SDK, multi-tab navigation, live Preview/Code view switching, a Ctrl+K command palette, an interactive terminal, and a protected personal CMS for real-time updates.",
      projectDate: "2026-11-18",
      coverUrl: null,
      gallery: [],
      techStack: ["Next.js", "TypeScript", "Convex", "UI SDK", "Phosphor Icons"],
      liveUrl: "https://clarencesadiaza.dev",
      repoUrl: "https://github.com/clarence-sadiaza",
      status: "Live",
      featured: true,
      order: 0,
      published: true,
    },
    {
      _id: "sample-proj-2",
      title: "Realtime Issue Tracker",
      slug: "realtime-issue-tracker",
      shortDescription:
        "Keyboard-first issue tracker with live sync, saved views, and instant search.",
      fullDescription:
        "Built to explore optimistic updates and keyboard-first workflows using React, TypeScript, and reactive server queries.",
      projectDate: "2025-09-12",
      coverUrl: null,
      gallery: [],
      techStack: ["React", "TypeScript", "Node.js", "PostgreSQL"],
      liveUrl: "https://example.com",
      repoUrl: "https://github.com/clarence-sadiaza",
      status: "Live",
      featured: false,
      order: 1,
      published: true,
    },
  ],
  certifications: [
    {
      _id: "sample-cert-1",
      title: "Sample Cloud / Engineering Certification",
      issuer: "Issuing Organization",
      issueDate: "2025-06",
      credentialId: "CERT-2025-001",
      credentialUrl: "https://example.com",
      badgeUrl: null,
      order: 0,
      published: true,
    },
  ],
  contact: {
    email: "hello@clarencesadiaza.dev",
    location: "Philippines",
    timezone: "Asia/Manila (UTC+8)",
    availabilityNote:
      "Open to full-time software engineering roles and select technical collaborations.",
    socials: [
      {
        platform: "github",
        label: "GitHub",
        url: "https://github.com/clarence-sadiaza",
        handle: "@clarence-sadiaza",
      },
      {
        platform: "linkedin",
        label: "LinkedIn",
        url: "https://linkedin.com/in/clarence-sadiaza",
        handle: "in/clarence-sadiaza",
      },
    ],
  },
};
