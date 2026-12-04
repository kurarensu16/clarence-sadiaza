"use client";

import React, { useMemo, useState } from "react";
import {
  FilePdf,
  Printer,
  ArrowUpRight,
  DownloadSimple,
  FileText,
  EnvelopeSimple,
  MapPin,
  Globe,
} from "@phosphor-icons/react";
import {
  formatProjectDate,
  sortProjectsNewestFirst,
  type PublicPortfolioData,
} from "@/lib/portfolio-types";
import { sanitizeExternalUrl } from "@/lib/safe-url";
import type { IdeFileId } from "./ide-files";

export function ResumeView({
  data,
  onOpenFile,
}: {
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
}) {
  const resumeUrl = data.about?.resumeUrl;
  const [mode, setMode] = useState<"pdf" | "live">(resumeUrl ? "pdf" : "live");

  const groupedStack = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const item of data.stackItems) {
      const list = map.get(item.category) ?? [];
      list.push(item.name);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [data.stackItems]);

  const topProjects = useMemo(() => {
    const sorted = sortProjectsNewestFirst(data.projects);
    const featured = sorted.filter((p) => p.featured);
    return (featured.length > 0 ? featured : sorted).slice(0, 6);
  }, [data.projects]);

  const handlePrint = () => {
    if (mode !== "live") {
      setMode("live");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => window.print());
      });
    } else {
      window.print();
    }
  };

  const fullName = data.about?.fullName ?? "Clarence Sadiaza";
  const headline = data.about?.headline ?? "Software Engineer";
  const location = data.about?.location || data.contact?.location || "";
  const email = data.contact?.email || "";
  const socials = data.contact?.socials ?? [];

  return (
    <div className="mx-auto flex max-w-4xl flex-col px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:py-10">
      {/* IDE Resume Toolbar (hidden when printing) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ide-border-strong)] pb-4">
        <div className="flex items-center gap-1 border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] p-0.5 font-mono text-[12px]">
          {resumeUrl && (
            <button
              type="button"
              onClick={() => setMode("pdf")}
              className={`inline-flex h-7 items-center gap-1.5 px-3 transition-colors ${
                mode === "pdf"
                  ? "bg-[var(--ide-surface-hover)] text-[var(--ide-fg)]"
                  : "text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
              }`}
            >
              <FilePdf size={14} />
              <span>Uploaded PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode("live")}
            className={`inline-flex h-7 items-center gap-1.5 px-3 transition-colors ${
              mode === "live"
                ? "bg-[var(--ide-surface-hover)] text-[var(--ide-fg)]"
                : "text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
            }`}
          >
            <FileText size={14} />
            <span>Live Resume</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resumeUrl && (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-3 font-mono text-[12px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
            >
              <DownloadSimple size={14} />
              <span>Open PDF</span>
              <ArrowUpRight size={12} />
            </a>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-8 items-center gap-1.5 border border-[var(--ide-accent)] bg-[var(--ide-accent)] px-3 font-mono text-[12px] font-medium text-[var(--ide-accent-fg)] transition-opacity hover:opacity-90"
          >
            <Printer size={14} />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Mode 1: Inline Uploaded PDF Viewer */}
      {mode === "pdf" && resumeUrl ? (
        <div className="print:hidden mt-5 flex flex-col border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)]">
          <iframe
            src={resumeUrl}
            title={`${fullName} — Resume PDF`}
            className="h-[78vh] min-h-[640px] w-full border-0 bg-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ide-border)] bg-[var(--ide-surface)] px-4 py-2 font-mono text-[11px] text-[var(--ide-fg-muted)]">
            <span>
              Viewing uploaded PDF. Switch to Live Resume for an auto-synced
              printable version.
            </span>
            <button
              type="button"
              onClick={() => setMode("live")}
              className="text-[var(--ide-accent)] hover:underline"
            >
              Switch to Live Resume →
            </button>
          </div>
        </div>
      ) : (
        /* Mode 2: Auto-Generated ATS-Clean Live Resume Sheet */
        <article
          id="resume-print-sheet"
          className="mt-6 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-6 py-7 text-[var(--ide-fg)] sm:px-9 sm:py-9 print:mt-0 print:border-0 print:bg-white print:p-0 print:text-black"
        >
          {/* Resume Header */}
          <header className="border-b border-[var(--ide-border-strong)] pb-5 print:border-neutral-300">
            <h1 className="text-[24px] font-semibold tracking-tight text-[var(--ide-fg)] sm:text-[28px] print:text-[24px] print:text-black">
              {fullName}
            </h1>
            <p className="mt-1 font-mono text-[13px] text-[var(--ide-accent)] print:text-neutral-700">
              {headline}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[12px] text-[var(--ide-fg-muted)] print:text-neutral-700">
              {location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={13} className="shrink-0 print:hidden" />
                  {location}
                </span>
              )}
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--ide-accent)] print:text-black"
                >
                  <EnvelopeSimple size={13} className="shrink-0 print:hidden" />
                  {email}
                </a>
              )}
              {socials.slice(0, 3).map((s) => {
                const safeHref = sanitizeExternalUrl(s.url);
                if (!safeHref) return null;
                return (
                  <a
                    key={s.label}
                    href={safeHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--ide-accent)] print:text-black"
                  >
                    <Globe size={13} className="shrink-0 print:hidden" />
                    <span>
                      {s.label}: {s.handle}
                    </span>
                  </a>
                );
              })}
            </div>
          </header>

          {/* Summary */}
          {(data.about?.tagline || data.about?.bio) && (
            <section className="mt-5">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ide-fg-subtle)] print:text-neutral-600">
                Summary
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--ide-fg-muted)] print:text-neutral-800">
                {data.about?.tagline}
                {data.about?.tagline && data.about?.bio ? " " : ""}
                {data.about?.bio?.split(/\n\n+/)[0]}
              </p>
            </section>
          )}

          {/* Experience */}
          {data.experiences.length > 0 && (
            <section className="mt-6">
              <h2 className="border-b border-[var(--ide-border)] pb-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ide-fg-subtle)] print:border-neutral-300 print:text-neutral-600">
                Experience
              </h2>
              <div className="mt-3.5 space-y-5">
                {data.experiences.map((exp) => (
                  <div key={exp._id} className="break-inside-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[15px] font-semibold text-[var(--ide-fg)] print:text-black">
                          {exp.role}
                        </span>
                        <span className="text-[14px] text-[var(--ide-fg-muted)] print:text-neutral-700">
                          {" "}
                          — {exp.company}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)] print:text-neutral-600">
                        {exp.startDate} – {exp.isCurrent ? "Present" : exp.endDate}
                        {exp.location ? ` · ${exp.location}` : ""}
                      </span>
                    </div>
                    {exp.summary && (
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--ide-fg-muted)] print:text-neutral-800">
                        {exp.summary}
                      </p>
                    )}
                    {exp.highlights.length > 0 && (
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-[var(--ide-fg-muted)] print:text-neutral-800">
                        {exp.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Selected Projects */}
          {topProjects.length > 0 && (
            <section className="mt-6">
              <h2 className="border-b border-[var(--ide-border)] pb-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ide-fg-subtle)] print:border-neutral-300 print:text-neutral-600">
                Selected Projects
              </h2>
              <div className="mt-3.5 space-y-3.5">
                {topProjects.map((p) => (
                  <div key={p._id} className="break-inside-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenFile(`projects/${p.slug}.mdx`)}
                        className="text-left text-[14px] font-semibold text-[var(--ide-fg)] hover:text-[var(--ide-accent)] print:text-black"
                      >
                        {p.title}
                      </button>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)] print:text-neutral-600">
                        {p.projectDate ? formatProjectDate(p.projectDate) : ""}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--ide-fg-muted)] print:text-neutral-800">
                      {p.shortDescription}
                    </p>
                    {p.techStack.length > 0 && (
                      <div className="mt-1 font-mono text-[11px] text-[var(--ide-fg-subtle)] print:text-neutral-600">
                        Stack: {p.techStack.join(" · ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Technical Skills */}
          {groupedStack.length > 0 && (
            <section className="mt-6 break-inside-avoid">
              <h2 className="border-b border-[var(--ide-border)] pb-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ide-fg-subtle)] print:border-neutral-300 print:text-neutral-600">
                Technical Skills
              </h2>
              <div className="mt-3 space-y-1.5 text-[13px]">
                {groupedStack.map(([category, names]) => (
                  <div key={category} className="leading-relaxed">
                    <span className="font-mono text-[12px] font-semibold text-[var(--ide-fg)] print:text-black">
                      {category}:{" "}
                    </span>
                    <span className="text-[var(--ide-fg-muted)] print:text-neutral-800">
                      {names.join(", ")}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Certifications */}
          {data.certifications.length > 0 && (
            <section className="mt-6 break-inside-avoid">
              <h2 className="border-b border-[var(--ide-border)] pb-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ide-fg-subtle)] print:border-neutral-300 print:text-neutral-600">
                Certifications
              </h2>
              <div className="mt-3 space-y-1.5">
                {data.certifications.map((c) => (
                  <div
                    key={c._id}
                    className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]"
                  >
                    <div>
                      <span className="font-medium text-[var(--ide-fg)] print:text-black">
                        {c.title}
                      </span>
                      <span className="text-[var(--ide-fg-muted)] print:text-neutral-700">
                        {" "}
                        — {c.issuer}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)] print:text-neutral-600">
                      {c.issueDate}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );
}
