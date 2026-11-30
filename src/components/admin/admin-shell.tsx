"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  User,
  Briefcase,
  Stack,
  FolderSimple,
  Certificate,
  AddressBook,
  SquaresFour,
  ArrowSquareOut,
  SignOut,
  Database,
  Sun,
  Moon,
  ChatCircleText,
} from "@phosphor-icons/react";
import { api } from "../../../convex/_generated/api";
import { useIdeTheme } from "@/components/providers/theme-provider";
import { ADMIN_TERMINAL_SESSION_KEY } from "@/lib/portfolio-types";
import { GhostButton, PrimaryButton } from "./admin-primitives";
import { AboutEditor } from "./editors/about-editor";
import { ExperienceEditor } from "./editors/experience-editor";
import { StackEditor } from "./editors/stack-editor";
import { ProjectsEditor } from "./editors/projects-editor";
import { CertificationsEditor } from "./editors/certifications-editor";
import { ContactEditor } from "./editors/contact-editor";
import { KnowledgeEditor } from "./editors/knowledge-editor";

type AdminSection =
  | "overview"
  | "about"
  | "experience"
  | "stack"
  | "projects"
  | "certifications"
  | "contact"
  | "knowledge";

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  file: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: "overview", label: "Overview", file: "dashboard", icon: SquaresFour },
  { id: "about", label: "About", file: "about.tsx", icon: User },
  { id: "experience", label: "Experience", file: "experience.json", icon: Briefcase },
  { id: "stack", label: "Stack", file: "stack.config.ts", icon: Stack },
  { id: "projects", label: "Projects", file: "projects/", icon: FolderSimple },
  { id: "certifications", label: "Certifications", file: "certifications.md", icon: Certificate },
  { id: "contact", label: "Contact", file: "contact.ts", icon: AddressBook },
  { id: "knowledge", label: "RAG Knowledge", file: "rag/index", icon: ChatCircleText },
];

export function AdminShell() {
  const data = useQuery(api.cms.getAdminDashboard);
  const admin = useQuery(api.users.currentAdmin);
  const seedStarter = useMutation(api.cms.seedStarterContent);
  const { signOut } = useAuthActions();
  const { theme, setTheme } = useIdeTheme();

  const [section, setSection] = useState<AdminSection>("overview");
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedStarter({});
    } finally {
      setSeeding(false);
    }
  };

  const toggleLightDark = () => {
    setTheme(theme === "paper-light" ? "carbon-dark" : "paper-light");
  };

  if (data === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--ide-chrome)] font-mono text-[12px] text-[var(--ide-fg-muted)]">
        Loading CMS workspace...
      </div>
    );
  }

  const isEmpty =
    !data.about &&
    data.experiences.length === 0 &&
    data.projects.length === 0 &&
    data.stackItems.length === 0;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ide-chrome)] text-[var(--ide-fg)]">
      {/* Top Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-chrome)] px-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[13px] font-semibold tracking-tight text-[var(--ide-fg)]">
            {data.about?.handle ?? "portfolio"}
          </span>
          <span className="font-mono text-[12px] text-[var(--ide-fg-subtle)]">
            / admin-cms
          </span>
          {admin && (
            <span className="hidden border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg-muted)] sm:inline-block">
              @{admin.username}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <GhostButton
            type="button"
            onClick={toggleLightDark}
            className="h-8 px-2.5"
            aria-label="Toggle theme"
          >
            {theme === "paper-light" ? <Moon size={15} /> : <Sun size={15} />}
          </GhostButton>
          <Link
            href="/"
            className="inline-flex h-8 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-3 font-mono text-[12px] text-[var(--ide-fg)] hover:border-[var(--ide-accent)] hover:bg-[var(--ide-surface-hover)]"
          >
            <ArrowSquareOut size={14} />
            Live IDE
          </Link>
          <GhostButton
            type="button"
            onClick={async () => {
              window.sessionStorage.removeItem(ADMIN_TERMINAL_SESSION_KEY);
              await signOut();
            }}
            className="h-8 px-3 text-[12px]"
          >
            <SignOut size={14} />
            Sign Out
          </GhostButton>
        </div>
      </header>

      {/* Main Split */}
      <div className="flex flex-1 flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] md:w-60 md:border-r md:border-b-0">
          <div className="px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
            Content Collections
          </div>
          <nav className="flex overflow-x-auto md:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-2 border-l-2 px-3.5 py-2.5 text-left font-mono text-[13px] transition-colors ${
                    active
                      ? "border-[var(--ide-accent)] bg-[var(--ide-active-line)] text-[var(--ide-fg)]"
                      : "border-transparent text-[var(--ide-fg-muted)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto bg-[var(--ide-editor)] p-5 md:p-8">
          {section === "overview" && (
            <div className="flex max-w-4xl flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ide-border)] pb-4">
                <div>
                  <h1 className="text-[18px] font-semibold text-[var(--ide-fg)]">
                    Portfolio CMS Overview
                  </h1>
                  <p className="mt-1 font-mono text-[12px] text-[var(--ide-fg-muted)]">
                    Changes saved here sync to the public IDE portfolio in real
                    time.
                  </p>
                </div>
                {isEmpty && (
                  <PrimaryButton
                    type="button"
                    disabled={seeding}
                    onClick={handleSeed}
                  >
                    <Database size={14} />
                    {seeding ? "Seeding..." : "Seed Starter Content"}
                  </PrimaryButton>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <OverviewCard
                  title="About"
                  file="about.tsx"
                  value={data.about ? "Configured" : "Empty"}
                  meta={data.about?.availabilityStatus ?? "Not set"}
                  onClick={() => setSection("about")}
                />
                <OverviewCard
                  title="Experience"
                  file="experience.json"
                  value={`${data.experiences.length}`}
                  meta={`${data.experiences.filter((e) => e.published).length} published`}
                  onClick={() => setSection("experience")}
                />
                <OverviewCard
                  title="Stack"
                  file="stack.config.ts"
                  value={`${data.stackItems.length}`}
                  meta={`${data.stackItems.filter((s) => s.published).length} published`}
                  onClick={() => setSection("stack")}
                />
                <OverviewCard
                  title="Projects"
                  file="projects/"
                  value={`${data.projects.length}`}
                  meta={`${data.projects.filter((p) => p.published).length} published · ${data.projects.filter((p) => p.featured).length} featured`}
                  onClick={() => setSection("projects")}
                />
                <OverviewCard
                  title="Certifications"
                  file="certifications.md"
                  value={`${data.certifications.length}`}
                  meta={`${data.certifications.filter((c) => c.published).length} published`}
                  onClick={() => setSection("certifications")}
                />
                <OverviewCard
                  title="Contact"
                  file="contact.ts"
                  value={data.contact ? `${data.contact.socials.length} links` : "Empty"}
                  meta={data.contact?.email ?? "Not set"}
                  onClick={() => setSection("contact")}
                />
                <OverviewCard
                  title="RAG Knowledge"
                  file="rag/index"
                  value={`${data.knowledgeDocs.length} notes`}
                  meta="Auto-synced with portfolio"
                  onClick={() => setSection("knowledge")}
                />
              </div>
            </div>
          )}

          {section === "about" && <AboutEditor data={data.about} />}
          {section === "experience" && (
            <ExperienceEditor items={data.experiences} />
          )}
          {section === "stack" && <StackEditor items={data.stackItems} />}
          {section === "projects" && <ProjectsEditor items={data.projects} />}
          {section === "certifications" && (
            <CertificationsEditor items={data.certifications} />
          )}
          {section === "contact" && <ContactEditor data={data.contact} />}
          {section === "knowledge" && (
            <KnowledgeEditor items={data.knowledgeDocs} />
          )}
        </main>
      </div>
    </div>
  );
}

function OverviewCard({
  title,
  file,
  value,
  meta,
  onClick,
}: {
  title: string;
  file: string;
  value: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col justify-between border border-[var(--ide-border)] bg-[var(--ide-sidebar)] p-4 text-left transition-colors hover:border-[var(--ide-border-strong)] hover:bg-[var(--ide-surface)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[var(--ide-fg)]">
          {title}
        </span>
        <span className="font-mono text-[11px] text-[var(--ide-fg-subtle)]">
          {file}
        </span>
      </div>
      <div className="mt-4 font-mono text-[20px] font-semibold tabular-nums text-[var(--ide-fg)]">
        {value}
      </div>
      <div className="mt-1 truncate font-mono text-[11px] text-[var(--ide-fg-muted)]">
        {meta}
      </div>
    </button>
  );
}
