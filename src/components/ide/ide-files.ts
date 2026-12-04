import {
  formatProjectDate,
  sortProjectsNewestFirst,
  type PublicPortfolioData,
  type ProjectData,
} from "@/lib/portfolio-types";

export type CoreFileId =
  | "about.tsx"
  | "experience.json"
  | "stack.config.ts"
  | "projects/index.tsx"
  | "certifications.md"
  | "contact.ts"
  | "activity.log"
  | "resume.pdf";

export type IdeFileId = CoreFileId | `projects/${string}.mdx`;

export interface IdeFileMeta {
  id: IdeFileId;
  name: string;
  folder?: string;
  language:
    | "TypeScript React"
    | "JSON"
    | "TypeScript"
    | "Markdown"
    | "Git Log"
    | "PDF Document";
  ext: "tsx" | "json" | "ts" | "md" | "mdx" | "log" | "pdf";
}

export const CORE_FILES: IdeFileMeta[] = [
  {
    id: "about.tsx",
    name: "about.tsx",
    language: "TypeScript React",
    ext: "tsx",
  },
  {
    id: "experience.json",
    name: "experience.json",
    language: "JSON",
    ext: "json",
  },
  {
    id: "stack.config.ts",
    name: "stack.config.ts",
    language: "TypeScript",
    ext: "ts",
  },
  {
    id: "projects/index.tsx",
    name: "index.tsx",
    folder: "projects",
    language: "TypeScript React",
    ext: "tsx",
  },
  {
    id: "certifications.md",
    name: "certifications.md",
    language: "Markdown",
    ext: "md",
  },
  {
    id: "contact.ts",
    name: "contact.ts",
    language: "TypeScript",
    ext: "ts",
  },
  {
    id: "activity.log",
    name: "activity.log",
    language: "Git Log",
    ext: "log",
  },
  {
    id: "resume.pdf",
    name: "resume.pdf",
    language: "PDF Document",
    ext: "pdf",
  },
];

export function getFileMeta(
  id: IdeFileId,
  projects: ProjectData[]
): IdeFileMeta {
  const core = CORE_FILES.find((f) => f.id === id);
  if (core) return core;

  if (id.startsWith("projects/") && id.endsWith(".mdx")) {
    const slug = id.slice("projects/".length, -".mdx".length);
    const project = projects.find((p) => p.slug === slug);
    return {
      id,
      name: `${project?.slug ?? slug}.mdx`,
      folder: "projects",
      language: "Markdown",
      ext: "mdx",
    };
  }

  return CORE_FILES[0];
}

export function generateCodeSource(
  id: IdeFileId,
  data: PublicPortfolioData
): string {
  switch (id) {
    case "about.tsx": {
      const a = data.about;
      return [
        `// portfolio/about.tsx`,
        `export interface EngineerProfile {`,
        `  name: string;`,
        `  headline: string;`,
        `  location: string;`,
        `  availability: string;`,
        `  tagline: string;`,
        `  highlights: Record<string, string>;`,
        `}`,
        ``,
        `export const profile: EngineerProfile = {`,
        `  name: ${JSON.stringify(a?.fullName ?? "Clarence Sadiaza")},`,
        `  headline: ${JSON.stringify(a?.headline ?? "Software Engineer")},`,
        `  location: ${JSON.stringify(a?.location ?? "")},`,
        `  availability: ${JSON.stringify(a?.availabilityStatus ?? "Available")},`,
        `  tagline: ${JSON.stringify(a?.tagline ?? "")},`,
        `  highlights: {`,
        ...(a?.highlights ?? []).map(
          (h) => `    ${JSON.stringify(h.label)}: ${JSON.stringify(h.value)},`
        ),
        `  },`,
        `};`,
        ``,
        `/*`,
        ...(a?.bio ?? "").split("\n").map((line) => ` * ${line}`),
        ` */`,
      ].join("\n");
    }

    case "experience.json": {
      const clean = data.experiences.map((e) => ({
        role: e.role,
        company: e.company,
        type: e.employmentType,
        location: e.location,
        period: `${e.startDate} -> ${e.isCurrent ? "Present" : e.endDate ?? ""}`,
        summary: e.summary,
        highlights: e.highlights,
        stack: e.techStack,
      }));
      return JSON.stringify({ experience: clean }, null, 2);
    }

    case "stack.config.ts": {
      const grouped = new Map<string, string[]>();
      for (const item of data.stackItems) {
        const list = grouped.get(item.category) ?? [];
        list.push(item.name);
        grouped.set(item.category, list);
      }

      const lines = [
        `// portfolio/stack.config.ts`,
        `// Technologies backed by shipped projects, work history, and public GitHub repos`,
        `export const stackConfig = {`,
      ];
      for (const [category, items] of grouped.entries()) {
        lines.push(`  ${JSON.stringify(category)}: [`);
        for (const name of items) {
          const usedIn = data.projects
            .filter((p) =>
              p.techStack.some(
                (t) =>
                  t.toLowerCase().replace(/[^a-z0-9]/g, "") ===
                  name.toLowerCase().replace(/[^a-z0-9]/g, "")
              )
            )
            .map((p) => p.slug);
          lines.push(
            usedIn.length > 0
              ? `    { name: ${JSON.stringify(name)}, usedIn: [${usedIn.map((s) => JSON.stringify(s)).join(", ")}] },`
              : `    { name: ${JSON.stringify(name)} },`
          );
        }
        lines.push(`  ],`);
      }
      lines.push(`} as const;`, ``, `export default stackConfig;`);
      return lines.join("\n");
    }

    case "projects/index.tsx": {
      const sorted = sortProjectsNewestFirst(data.projects);
      const clean = sorted.map((p) => ({
        title: p.title,
        slug: p.slug,
        date: p.projectDate ? formatProjectDate(p.projectDate) : null,
        status: p.status,
        featured: p.featured,
        summary: p.shortDescription,
        images: (p.coverUrl ? 1 : 0) + (p.gallery?.length ?? 0),
        stack: p.techStack,
        live: p.liveUrl ?? null,
        repo: p.repoUrl ?? null,
      }));
      return [
        `// portfolio/projects/index.tsx (sorted recent -> previous)`,
        `export const projects = ${JSON.stringify(clean, null, 2)} as const;`,
        ``,
        `export const featuredProjects = projects.filter((p) => p.featured);`,
      ].join("\n");
    }

    case "certifications.md": {
      const lines = [`# Certifications`, ``];
      if (data.certifications.length === 0) {
        lines.push(`_No certifications published yet._`);
      } else {
        for (const c of data.certifications) {
          lines.push(`## ${c.title}`);
          lines.push(`- **Issuer:** ${c.issuer}`);
          lines.push(
            `- **Issued:** ${c.issueDate}${c.expiryDate ? ` (Expires ${c.expiryDate})` : ""}`
          );
          if (c.credentialId) {
            lines.push(`- **Credential ID:** \`${c.credentialId}\``);
          }
          if (c.credentialUrl) {
            lines.push(`- **Verify:** ${c.credentialUrl}`);
          }
          lines.push(``);
        }
      }
      return lines.join("\n");
    }

    case "contact.ts": {
      const c = data.contact;
      return [
        `// portfolio/contact.ts`,
        `export const contact = {`,
        `  email: ${JSON.stringify(c?.email ?? "")},`,
        `  location: ${JSON.stringify(c?.location ?? "")},`,
        `  timezone: ${JSON.stringify(c?.timezone ?? "")},`,
        `  note: ${JSON.stringify(c?.availabilityNote ?? "")},`,
        `  socials: [`,
        ...(c?.socials ?? []).map(
          (s) =>
            `    { label: ${JSON.stringify(s.label)}, handle: ${JSON.stringify(s.handle)}, url: ${JSON.stringify(s.url)} },`
        ),
        `  ],`,
        `} as const;`,
      ].join("\n");
    }

    case "activity.log": {
      return [
        `# portfolio/activity.log`,
        `# Live GitHub contribution heatmap and public git log`,
        `# Switch to Preview or run "git log" in the terminal for live output.`,
      ].join("\n");
    }

    case "resume.pdf": {
      const a = data.about;
      const c = data.contact;
      const resumeJson = {
        basics: {
          name: a?.fullName ?? "Clarence Sadiaza",
          label: a?.headline ?? "Software Engineer",
          email: c?.email ?? "",
          location: a?.location || c?.location || "",
          summary: a?.tagline ?? "",
          pdfUrl: a?.resumeUrl ?? null,
        },
        work: data.experiences.map((e) => ({
          company: e.company,
          position: e.role,
          startDate: e.startDate,
          endDate: e.isCurrent ? "Present" : e.endDate ?? "",
          highlights: e.highlights,
        })),
        projects: sortProjectsNewestFirst(data.projects)
          .slice(0, 6)
          .map((p) => ({
            name: p.title,
            date: p.projectDate ? formatProjectDate(p.projectDate) : null,
            summary: p.shortDescription,
            stack: p.techStack,
          })),
        skills: data.stackItems.map((s) => s.name),
        certifications: data.certifications.map((cert) => ({
          name: cert.title,
          issuer: cert.issuer,
          date: cert.issueDate,
        })),
      };
      return JSON.stringify(resumeJson, null, 2);
    }

    default: {
      if (id.startsWith("projects/") && id.endsWith(".mdx")) {
        const slug = id.slice("projects/".length, -".mdx".length);
        const p = data.projects.find((item) => item.slug === slug);
        if (!p) return `// Project "${slug}" not found.`;
        return [
          `---`,
          `title: ${JSON.stringify(p.title)}`,
          `slug: ${JSON.stringify(p.slug)}`,
          p.projectDate
            ? `date: ${JSON.stringify(formatProjectDate(p.projectDate))}`
            : null,
          `status: ${JSON.stringify(p.status)}`,
          `featured: ${p.featured}`,
          `stack: [${p.techStack.map((t) => JSON.stringify(t)).join(", ")}]`,
          p.liveUrl ? `live: ${JSON.stringify(p.liveUrl)}` : null,
          p.repoUrl ? `repo: ${JSON.stringify(p.repoUrl)}` : null,
          `---`,
          ``,
          `# ${p.title}`,
          ``,
          p.shortDescription,
          ``,
          p.fullDescription,
        ]
          .filter((l) => l !== null)
          .join("\n");
      }
      return "";
    }
  }
}
