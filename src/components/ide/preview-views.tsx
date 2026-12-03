"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "@ui-sdk/react/dialog";
import {
  ArrowUpRight,
  Copy,
  Check,
  FilePdf,
  MapPin,
  Clock,
  FolderSimple,
  GithubLogo,
  LinkedinLogo,
  Globe,
  EnvelopeSimple,
  ArrowLeft,
  Certificate,
  Star,
  CalendarBlank,
  Images,
  X,
  SortDescending,
  LinkSimple,
  CaretLeft,
  CaretRight,
} from "@phosphor-icons/react";
import {
  formatProjectDate,
  sortProjectsNewestFirst,
  type PublicPortfolioData,
  type ProjectData,
} from "@/lib/portfolio-types";
import type { IdeFileId } from "./ide-files";
import { StackIcon } from "./stack-icons";
import { GitHubActivityView } from "./github-activity-view";
import { ResumeView } from "./resume-view";

export function PreviewView({
  fileId,
  data,
  onOpenFile,
}: {
  fileId: IdeFileId;
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
}) {
  if (fileId === "about.tsx") {
    return <AboutPreview data={data} onOpenFile={onOpenFile} />;
  }
  if (fileId === "experience.json") {
    return <ExperiencePreview data={data} />;
  }
  if (fileId === "stack.config.ts") {
    return <StackPreview data={data} />;
  }
  if (fileId === "projects/index.tsx") {
    return <ProjectsPreview data={data} onOpenFile={onOpenFile} />;
  }
  if (fileId === "certifications.md") {
    return <CertificationsPreview data={data} />;
  }
  if (fileId === "contact.ts") {
    return <ContactPreview data={data} />;
  }
  if (fileId === "activity.log") {
    return <GitHubActivityView data={data} />;
  }
  if (fileId === "resume.pdf") {
    return <ResumeView data={data} onOpenFile={onOpenFile} />;
  }
  if (fileId.startsWith("projects/") && fileId.endsWith(".mdx")) {
    const slug = fileId.slice("projects/".length, -".mdx".length);
    const project = data.projects.find((p) => p.slug === slug);
    return (
      <ProjectDetailPreview
        project={project ?? null}
        onBack={() => onOpenFile("projects/index.tsx")}
      />
    );
  }
  return null;
}

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------

function AboutPreview({
  data,
  onOpenFile,
}: {
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
}) {
  const about = data.about;
  if (!about) {
    return <EmptyPane label="about.tsx" />;
  }

  const dotColor =
    about.availabilityState === "available"
      ? "bg-[var(--ide-green)]"
      : about.availabilityState === "open"
        ? "bg-[var(--ide-amber)]"
        : "bg-[var(--ide-fg-subtle)]";

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {about.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={about.avatarUrl}
              alt={about.fullName}
              className="h-16 w-16 shrink-0 border border-[var(--ide-border-strong)] object-cover sm:h-18 sm:w-18"
            />
          )}
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-2.5 py-1 font-mono text-[12px] text-[var(--ide-fg)]">
              <span className={`h-2 w-2 shrink-0 ${dotColor}`} />
              <span>{about.availabilityStatus}</span>
            </div>
            <h1 className="mt-3 break-words text-[24px] font-semibold tracking-tight text-[var(--ide-fg)] sm:text-[28px] md:text-[34px]">
              {about.fullName}
            </h1>
            <p className="mt-1 font-mono text-[14px] text-[var(--ide-accent)] sm:text-[15px]">
              {about.headline}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenFile("resume.pdf")}
            className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-3.5 font-mono text-[13px] text-[var(--ide-fg)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-accent)]"
          >
            <FilePdf size={15} />
            Resume.pdf
          </button>
          <button
            type="button"
            onClick={() => onOpenFile("contact.ts")}
            className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-accent)] bg-[var(--ide-accent)] px-3.5 font-mono text-[13px] font-medium text-[var(--ide-accent-fg)] hover:opacity-90"
          >
            Contact
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {about.tagline && (
        <p className="mt-7 border-l-2 border-[var(--ide-accent)] pl-4 text-[16px] leading-relaxed text-[var(--ide-fg)]">
          {about.tagline}
        </p>
      )}

      {about.bio && (
        <div className="mt-6 space-y-4 text-[15px] leading-7 text-[var(--ide-fg-muted)]">
          {about.bio.split(/\n\n+/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      )}

      {about.highlights.length > 0 && (
        <div className="mt-8 grid grid-cols-1 border-t border-l border-[var(--ide-border-strong)] sm:grid-cols-3">
          {about.highlights.map((item, idx) => (
            <div
              key={idx}
              className="border-r border-b border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4 py-3.5"
            >
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                {item.label}
              </div>
              <div className="mt-1 text-[14px] font-medium text-[var(--ide-fg)]">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick workspace links */}
      <div className="mt-9 border-t border-[var(--ide-border)] pt-6">
        <div className="font-mono text-[12px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
          Workspace Files
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <QuickJumpCard
            file="projects/index.tsx"
            description={`${data.projects.length} shipped project${data.projects.length === 1 ? "" : "s"}`}
            onClick={() => onOpenFile("projects/index.tsx")}
          />
          <QuickJumpCard
            file="experience.json"
            description={`${data.experiences.length} role${data.experiences.length === 1 ? "" : "s"} & work history`}
            onClick={() => onOpenFile("experience.json")}
          />
          <QuickJumpCard
            file="stack.config.ts"
            description={`${data.stackItems.length} core technologies`}
            onClick={() => onOpenFile("stack.config.ts")}
          />
          <QuickJumpCard
            file="certifications.md"
            description={`${data.certifications.length} credential${data.certifications.length === 1 ? "" : "s"}`}
            onClick={() => onOpenFile("certifications.md")}
          />
        </div>
      </div>
    </div>
  );
}

function QuickJumpCard({
  file,
  description,
  onClick,
}: {
  file: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4 py-3 text-left transition-colors hover:border-[var(--ide-accent)] hover:bg-[var(--ide-surface)]"
    >
      <div>
        <div className="font-mono text-[13px] font-medium text-[var(--ide-fg)]">
          {file}
        </div>
        <div className="mt-0.5 text-[12px] text-[var(--ide-fg-muted)]">
          {description}
        </div>
      </div>
      <ArrowUpRight size={15} className="text-[var(--ide-fg-muted)]" />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Experience
// ---------------------------------------------------------------------------

function ExperiencePreview({ data }: { data: PublicPortfolioData }) {
  if (data.experiences.length === 0) {
    return <EmptyPane label="experience.json" />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <SectionHeader
        title="Experience"
        subtitle={`${data.experiences.length} position${data.experiences.length === 1 ? "" : "s"}`}
      />

      <div className="mt-6 flex flex-col divide-y divide-[var(--ide-border-strong)] border border-[var(--ide-border-strong)]">
        {data.experiences.map((exp) => (
          <article
            key={exp._id}
            className="bg-[var(--ide-sidebar)] p-5 md:p-6"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
              <div>
                <h2 className="text-[17px] font-semibold text-[var(--ide-fg)]">
                  {exp.role}
                </h2>
                <div className="mt-1 font-mono text-[13px] text-[var(--ide-accent)]">
                  {exp.company}
                  <span className="text-[var(--ide-fg-muted)]">
                    {" "}
                    · {exp.employmentType} · {exp.location}
                  </span>
                </div>
              </div>
              <div className="shrink-0 font-mono text-[13px] tabular-nums text-[var(--ide-fg-muted)]">
                {exp.startDate} — {exp.isCurrent ? "Present" : exp.endDate || ""}
              </div>
            </div>

            {exp.summary && (
              <p className="mt-3.5 text-[15px] leading-relaxed text-[var(--ide-fg-muted)]">
                {exp.summary}
              </p>
            )}

            {exp.highlights.length > 0 && (
              <ul className="mt-3.5 space-y-2 text-[14px] leading-relaxed text-[var(--ide-fg)]">
                {exp.highlights.map((bullet, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-[var(--ide-fg-subtle)]" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}

            {exp.techStack.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {exp.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stack (with icons)
// ---------------------------------------------------------------------------

function StackPreview({ data }: { data: PublicPortfolioData }) {
  if (data.stackItems.length === 0) {
    return <EmptyPane label="stack.config.ts" />;
  }

  const grouped = new Map<string, typeof data.stackItems>();
  for (const item of data.stackItems) {
    const arr = grouped.get(item.category) ?? [];
    arr.push(item);
    grouped.set(item.category, arr);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <SectionHeader
        title="Tech Stack"
        subtitle={`${data.stackItems.length} technologies across ${grouped.size} categories`}
      />

      <div className="mt-6 flex flex-col gap-5">
        {Array.from(grouped.entries()).map(([category, items]) => (
          <section
            key={category}
            className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-4 py-2.5">
              <h2 className="font-mono text-[12px] font-medium uppercase tracking-wider text-[var(--ide-fg)]">
                {category}
              </h2>
              <span className="font-mono text-[12px] tabular-nums text-[var(--ide-fg-muted)]">
                {items.length}
              </span>
            </div>
            <div className="grid grid-cols-1 divide-y divide-[var(--ide-border)] sm:grid-cols-2 sm:divide-y-0">
              {items.map((item, idx) => (
                <div
                  key={item._id}
                  className={`flex items-center justify-between px-4 py-3 ${
                    idx % 2 === 0 ? "sm:border-r sm:border-[var(--ide-border)]" : ""
                  } ${idx >= 2 ? "sm:border-t sm:border-[var(--ide-border)]" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)]">
                      <StackIcon name={item.name} icon={item.icon} size={17} />
                    </span>
                    <span className="text-[14px] font-medium text-[var(--ide-fg)]">
                      {item.name}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[12px] ${
                      item.proficiency === "Core"
                        ? "text-[var(--ide-accent)]"
                        : item.proficiency === "Proficient"
                          ? "text-[var(--ide-fg-muted)]"
                          : "text-[var(--ide-fg-subtle)]"
                    }`}
                  >
                    {item.proficiency}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Projects (Recent -> Previous date sorting + Month-only public display)
// ---------------------------------------------------------------------------

function ProjectsPreview({
  data,
  onOpenFile,
}: {
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
}) {
  const sorted = useMemo(
    () => sortProjectsNewestFirst(data.projects),
    [data.projects]
  );

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const p of sorted) {
      if (p.projectDate && /^\d{4}/.test(p.projectDate)) {
        set.add(p.projectDate.slice(0, 4));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [sorted]);

  const techTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of sorted) {
      for (const tech of p.techStack) {
        counts.set(tech, (counts.get(tech) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [sorted]);

  const hasFeatured = useMemo(
    () => sorted.some((p) => p.featured),
    [sorted]
  );

  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const visibleProjects = useMemo(() => {
    return sorted.filter((p) => {
      if (selectedYear !== "all" && !p.projectDate?.startsWith(selectedYear)) {
        return false;
      }
      if (featuredOnly && !p.featured) return false;
      if (selectedTech && !p.techStack.includes(selectedTech)) return false;
      return true;
    });
  }, [sorted, selectedYear, featuredOnly, selectedTech]);

  if (sorted.length === 0) {
    return <EmptyPane label="projects/index.tsx" />;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ide-border-strong)] pb-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ide-fg)]">
            Projects
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[13px] text-[var(--ide-fg-muted)]">
            <SortDescending size={14} />
            <span>
              Ordered recent to previous · {visibleProjects.length} of{" "}
              {sorted.length}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[12px]">
          {hasFeatured && (
            <button
              type="button"
              onClick={() => setFeaturedOnly((v) => !v)}
              className={`inline-flex items-center gap-1 border px-2.5 py-1 transition-colors ${
                featuredOnly
                  ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                  : "border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
              }`}
            >
              <Star
                size={12}
                weight={featuredOnly ? "fill" : "regular"}
                className={featuredOnly ? "text-[var(--ide-accent)]" : ""}
              />
              Featured
            </button>
          )}
          {years.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSelectedYear("all")}
                className={`border px-2.5 py-1 transition-colors ${
                  selectedYear === "all"
                    ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                    : "border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
                }`}
              >
                All ({sorted.length})
              </button>
              {years.map((year) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => setSelectedYear(year)}
                  className={`border px-2.5 py-1 tabular-nums transition-colors ${
                    selectedYear === year
                      ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                      : "border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
                  }`}
                >
                  {year}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Tech stack filter bar */}
      {techTags.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          <span className="mr-1 uppercase tracking-wider text-[var(--ide-fg-subtle)]">
            Stack:
          </span>
          {techTags.map((tag) => {
            const active = selectedTech === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTech(active ? null : tag)}
                className={`border px-2 py-0.5 transition-colors ${
                  active
                    ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                    : "border-[var(--ide-border)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-border-strong)] hover:text-[var(--ide-fg)]"
                }`}
              >
                {tag}
              </button>
            );
          })}
          {(selectedTech || featuredOnly || selectedYear !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSelectedTech(null);
                setFeaturedOnly(false);
                setSelectedYear("all");
              }}
              className="ml-1 text-[var(--ide-accent)] hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {visibleProjects.length === 0 ? (
        <div className="mt-6 border border-dashed border-[var(--ide-border-strong)] p-8 text-center font-mono text-[13px] text-[var(--ide-fg-muted)]">
          No projects match the active filters.
        </div>
      ) : (
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleProjects.map((project) => {
          const previewImage =
            project.coverUrl ?? project.gallery?.[0]?.url ?? null;
          const totalImages =
            (project.coverUrl ? 1 : 0) + (project.gallery?.length ?? 0);

          return (
            <article
              key={project._id}
              className="flex flex-col border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] transition-colors hover:border-[var(--ide-accent)]"
            >
              {/* Dedicated Project Image Slot */}
              <button
                type="button"
                onClick={() => onOpenFile(`projects/${project.slug}.mdx`)}
                className="group relative block aspect-[16/9] w-full overflow-hidden border-b border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] text-left"
              >
                {previewImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewImage}
                    alt={project.title}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--ide-fg-subtle)]">
                    <Images size={24} />
                    <span className="font-mono text-[12px]">
                      {project.slug}.mdx
                    </span>
                  </div>
                )}

                {totalImages > 1 && (
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)]/95 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--ide-fg)]">
                    <Images size={12} />
                    {totalImages}
                  </span>
                )}
              </button>

              <div className="flex flex-1 flex-col p-4.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenFile(`projects/${project.slug}.mdx`)}
                      className="text-left text-[16px] font-semibold text-[var(--ide-fg)] hover:text-[var(--ide-accent)]"
                    >
                      {project.title}
                    </button>
                    <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-[12px] tabular-nums text-[var(--ide-fg-muted)]">
                      <CalendarBlank size={13} />
                      <span>{formatProjectDate(project.projectDate)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {project.featured && (
                      <Star
                        size={14}
                        weight="fill"
                        className="text-[var(--ide-accent)]"
                      />
                    )}
                    <span className="border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg-muted)]">
                      {project.status}
                    </span>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-[14px] leading-relaxed text-[var(--ide-fg-muted)]">
                  {project.shortDescription}
                </p>

                {project.techStack.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.techStack.map((tech) => (
                      <button
                        key={tech}
                        type="button"
                        onClick={() =>
                          setSelectedTech(selectedTech === tech ? null : tech)
                        }
                        className={`border px-2 py-0.5 font-mono text-[12px] transition-colors ${
                          selectedTech === tech
                            ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                            : "border-[var(--ide-border)] bg-[var(--ide-editor)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-border-strong)] hover:text-[var(--ide-fg)]"
                        }`}
                      >
                        {tech}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-[var(--ide-border)] pt-3.5 font-mono text-[12px]">
                  <button
                    type="button"
                    onClick={() => onOpenFile(`projects/${project.slug}.mdx`)}
                    className="inline-flex items-center gap-1.5 text-[var(--ide-accent)] hover:underline"
                  >
                    <FolderSimple size={14} />
                    Open {project.slug}.mdx
                  </button>

                  <div className="flex items-center gap-3.5 text-[var(--ide-fg-muted)]">
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[var(--ide-fg)]"
                      >
                        <GithubLogo size={14} />
                        Code
                      </a>
                    )}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[var(--ide-fg)]"
                      >
                        <Globe size={14} />
                        Live
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Project Detail Tab (with cover + uploaded gallery lightbox + deep-link copy)
// ---------------------------------------------------------------------------

function ProjectDetailPreview({
  project,
  onBack,
}: {
  project: ProjectData | null;
  onBack: () => void;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const allImages: string[] = useMemo(() => {
    if (!project) return [];
    return [
      ...(project.coverUrl ? [project.coverUrl] : []),
      ...(project.gallery ?? []).map((g) => g.url),
    ];
  }, [project]);

  useEffect(() => {
    if (lightboxIndex === null || allImages.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + allImages.length) % allImages.length
        );
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setLightboxIndex((i) =>
          i === null ? null : (i + 1) % allImages.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, allImages.length]);

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <p className="font-mono text-[14px] text-[var(--ide-fg-muted)]">
          Project file not found.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-1.5 font-mono text-[13px] text-[var(--ide-accent)]"
        >
          <ArrowLeft size={14} /> Back to projects/index.tsx
        </button>
      </div>
    );
  }

  const copyProjectLink = async () => {
    const url = `${window.location.origin}/?file=projects/${project.slug}.mdx`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const lightboxUrl =
    lightboxIndex !== null ? allImages[lightboxIndex] ?? null : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-mono text-[13px] text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
        >
          <ArrowLeft size={14} /> projects/index.tsx
        </button>

        <button
          type="button"
          onClick={copyProjectLink}
          className="inline-flex h-8 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-2.5 font-mono text-[12px] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
        >
          {copiedLink ? (
            <>
              <Check size={13} className="text-[var(--ide-green)]" />
              Link Copied
            </>
          ) : (
            <>
              <LinkSimple size={13} />
              Copy Link
            </>
          )}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ide-border-strong)] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-2.5 py-0.5 font-mono text-[12px] tabular-nums text-[var(--ide-fg)]">
              <CalendarBlank size={13} />
              {formatProjectDate(project.projectDate)}
            </span>
            <span className="border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
              {project.status}
            </span>
            {project.featured && (
              <span className="font-mono text-[12px] text-[var(--ide-accent)]">
                Featured
              </span>
            )}
          </div>
          <h1 className="mt-3 text-[26px] font-semibold tracking-tight text-[var(--ide-fg)]">
            {project.title}
          </h1>
          <p className="mt-1.5 text-[15px] text-[var(--ide-fg-muted)]">
            {project.shortDescription}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-3.5 font-mono text-[13px] text-[var(--ide-fg)] hover:border-[var(--ide-accent)]"
            >
              <GithubLogo size={15} /> Repository
            </a>
          )}
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-accent)] bg-[var(--ide-accent)] px-3.5 font-mono text-[13px] font-medium text-[var(--ide-accent-fg)] hover:opacity-90"
            >
              Live Demo <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>

      {/* Primary Image / Gallery */}
      {allImages.length > 0 ? (
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="block w-full overflow-hidden border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={allImages[0]}
              alt={project.title}
              className="max-h-[440px] w-full object-cover"
            />
          </button>

          {allImages.length > 1 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {allImages.slice(1).map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIndex(idx + 1)}
                  className="block aspect-[16/10] overflow-hidden border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] hover:border-[var(--ide-accent)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`${project.title} screenshot ${idx + 2}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 flex aspect-[16/7] w-full flex-col items-center justify-center gap-2 border border-dashed border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-subtle)]">
          <Images size={26} />
          <span className="font-mono text-[12px]">
            No project screenshots uploaded yet
          </span>
        </div>
      )}

      <div className="mt-7 space-y-4 text-[15px] leading-7 text-[var(--ide-fg-muted)]">
        {project.fullDescription.split(/\n\n+/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {project.techStack.length > 0 && (
        <div className="mt-8 border-t border-[var(--ide-border)] pt-5">
          <div className="font-mono text-[12px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
            Stack Used
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-3 py-1 font-mono text-[13px] text-[var(--ide-fg)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox Dialog with Prev / Next */}
      <Dialog
        open={lightboxIndex !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setLightboxIndex(null);
        }}
      >
        <DialogBackdrop className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[min(960px,94vw)] -translate-x-1/2 -translate-y-1/2 border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] p-0 shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between border-b border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4 py-2.5">
            <DialogTitle className="font-mono text-[13px] text-[var(--ide-fg)]">
              {project.title}
              {lightboxIndex !== null && (
                <span className="ml-2 tabular-nums text-[var(--ide-fg-muted)]">
                  ({lightboxIndex + 1} / {allImages.length})
                </span>
              )}
            </DialogTitle>
            <div className="flex items-center gap-1.5">
              {allImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((i) =>
                        i === null
                          ? 0
                          : (i - 1 + allImages.length) % allImages.length
                      )
                    }
                    className="inline-flex h-7 w-7 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
                    aria-label="Previous image"
                  >
                    <CaretLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((i) =>
                        i === null ? 0 : (i + 1) % allImages.length
                      )
                    }
                    className="inline-flex h-7 w-7 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
                    aria-label="Next image"
                  >
                    <CaretRight size={14} />
                  </button>
                </>
              )}
              <DialogClose className="ml-1 inline-flex h-7 w-7 items-center justify-center text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]">
                <X size={17} />
              </DialogClose>
            </div>
          </div>
          {lightboxUrl && (
            <div className="flex max-h-[82vh] items-center justify-center overflow-auto p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxUrl}
                alt={project.title}
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------------

function CertificationsPreview({ data }: { data: PublicPortfolioData }) {
  if (data.certifications.length === 0) {
    return <EmptyPane label="certifications.md" />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <SectionHeader
        title="Certifications"
        subtitle={`${data.certifications.length} verified credential${data.certifications.length === 1 ? "" : "s"}`}
      />

      <div className="mt-6 flex flex-col divide-y divide-[var(--ide-border-strong)] border border-[var(--ide-border-strong)]">
        {data.certifications.map((cert) => (
          <div
            key={cert._id}
            className="flex flex-wrap items-center justify-between gap-4 bg-[var(--ide-sidebar)] p-4.5"
          >
            <div className="flex items-center gap-4">
              {cert.badgeUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cert.badgeUrl}
                  alt={cert.title}
                  className="h-12 w-12 shrink-0 border border-[var(--ide-border-strong)] object-cover"
                />
              ) : (
                <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] text-[var(--ide-fg-muted)]">
                  <Certificate size={22} />
                </div>
              )}
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--ide-fg)]">
                  {cert.title}
                </h2>
                <div className="mt-0.5 font-mono text-[13px] text-[var(--ide-fg-muted)]">
                  {cert.issuer}
                </div>
                <div className="mt-1 font-mono text-[12px] tabular-nums text-[var(--ide-fg-subtle)]">
                  Issued {cert.issueDate}
                  {cert.expiryDate ? ` · Expires ${cert.expiryDate}` : ""}
                  {cert.credentialId ? ` · ID ${cert.credentialId}` : ""}
                </div>
              </div>
            </div>

            {cert.credentialUrl && (
              <a
                href={cert.credentialUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-3.5 font-mono text-[12px] text-[var(--ide-fg)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-accent)]"
              >
                Verify
                <ArrowUpRight size={14} />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Contact
// ---------------------------------------------------------------------------

function ContactPreview({ data }: { data: PublicPortfolioData }) {
  const contact = data.contact;
  const [copied, setCopied] = useState(false);

  if (!contact) {
    return <EmptyPane label="contact.ts" />;
  }

  const copyEmail = async () => {
    await navigator.clipboard.writeText(contact.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9 md:px-10 md:py-11">
      <SectionHeader
        title="Contact"
        subtitle="Direct email and developer profiles"
      />

      {contact.availabilityNote && (
        <p className="mt-5 text-[15px] leading-relaxed text-[var(--ide-fg-muted)]">
          {contact.availabilityNote}
        </p>
      )}

      <div className="mt-6 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] p-4 sm:p-5">
        <div className="font-mono text-[12px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
          Primary Email
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
          <a
            href={`mailto:${contact.email}`}
            className="inline-flex min-w-0 items-center gap-2.5 break-all font-mono text-[14px] text-[var(--ide-fg)] hover:text-[var(--ide-accent)] sm:text-[16px]"
          >
            <EnvelopeSimple size={20} className="shrink-0 text-[var(--ide-accent)]" />
            <span>{contact.email}</span>
          </a>
          <button
            type="button"
            onClick={copyEmail}
            className="inline-flex h-9 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] px-3.5 font-mono text-[12px] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
          >
            {copied ? (
              <>
                <Check size={14} className="text-[var(--ide-green)]" />
                Copied
              </>
            ) : (
              <>
                <Copy size={14} />
                Copy Email
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-6 border-t border-[var(--ide-border)] pt-4 font-mono text-[13px] text-[var(--ide-fg-muted)]">
          {contact.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} className="text-[var(--ide-fg-subtle)]" />
              {contact.location}
            </span>
          )}
          {contact.timezone && (
            <span className="inline-flex items-center gap-1.5">
              <Clock size={15} className="text-[var(--ide-fg-subtle)]" />
              {contact.timezone}
            </span>
          )}
        </div>
      </div>

      {contact.socials.length > 0 && (
        <div className="mt-7">
          <div className="font-mono text-[12px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
            Profiles & Links
          </div>
          <div className="mt-3 flex flex-col divide-y divide-[var(--ide-border-strong)] border border-[var(--ide-border-strong)]">
            {contact.socials.map((s, idx) => (
              <a
                key={idx}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between bg-[var(--ide-sidebar)] px-4.5 py-3.5 transition-colors hover:bg-[var(--ide-surface)]"
              >
                <div className="flex items-center gap-3">
                  <SocialIcon platform={s.platform} />
                  <span className="text-[14px] font-medium text-[var(--ide-fg)]">
                    {s.label}
                  </span>
                  <span className="font-mono text-[13px] text-[var(--ide-fg-muted)]">
                    {s.handle}
                  </span>
                </div>
                <ArrowUpRight size={15} className="text-[var(--ide-fg-muted)]" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SocialIcon({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p.includes("github")) {
    return <GithubLogo size={18} className="text-[var(--ide-fg-muted)]" />;
  }
  if (p.includes("linkedin")) {
    return <LinkedinLogo size={18} className="text-[var(--ide-fg-muted)]" />;
  }
  return <Globe size={18} className="text-[var(--ide-fg-muted)]" />;
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="border-b border-[var(--ide-border-strong)] pb-4">
      <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ide-fg)]">
        {title}
      </h1>
      <p className="mt-1 font-mono text-[13px] text-[var(--ide-fg-muted)]">
        {subtitle}
      </p>
    </div>
  );
}

function EmptyPane({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-[240px] items-center justify-center p-8 font-mono text-[13px] text-[var(--ide-fg-muted)]">
      No published content in {label} yet.
    </div>
  );
}
