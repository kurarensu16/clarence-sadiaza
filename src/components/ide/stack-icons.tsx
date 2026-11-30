"use client";

import React from "react";
import {
  Code,
  Database,
  Cloud,
  TerminalWindow,
  Cpu,
  Browsers,
  Cube,
  Wrench,
  HardDrives,
  ShieldCheck,
  GitBranch,
  Stack as StackPhosphor,
  Globe,
  Lightning,
  Plugs,
  PaintBrush,
  DeviceMobile,
  Package,
} from "@phosphor-icons/react";

export interface StackIconOption {
  id: string;
  label: string;
  group: "Tech" | "General";
}

export const STACK_ICON_OPTIONS: StackIconOption[] = [
  // Tech marks
  { id: "typescript", label: "TypeScript", group: "Tech" },
  { id: "javascript", label: "JavaScript", group: "Tech" },
  { id: "react", label: "React", group: "Tech" },
  { id: "nextjs", label: "Next.js", group: "Tech" },
  { id: "tailwind", label: "Tailwind CSS", group: "Tech" },
  { id: "convex", label: "Convex", group: "Tech" },
  { id: "nodejs", label: "Node.js", group: "Tech" },
  { id: "postgresql", label: "PostgreSQL", group: "Tech" },
  { id: "mongodb", label: "MongoDB", group: "Tech" },
  { id: "redis", label: "Redis", group: "Tech" },
  { id: "docker", label: "Docker", group: "Tech" },
  { id: "git", label: "Git / GitHub", group: "Tech" },
  { id: "vercel", label: "Vercel", group: "Tech" },
  { id: "python", label: "Python", group: "Tech" },
  { id: "rust", label: "Rust", group: "Tech" },
  { id: "go", label: "Go", group: "Tech" },
  { id: "html", label: "HTML / CSS", group: "Tech" },
  { id: "prisma", label: "Prisma", group: "Tech" },
  { id: "graphql", label: "GraphQL", group: "Tech" },
  { id: "supabase", label: "Supabase", group: "Tech" },
  { id: "firebase", label: "Firebase", group: "Tech" },
  { id: "aws", label: "AWS / Cloud", group: "Tech" },
  { id: "figma", label: "Figma", group: "Tech" },
  { id: "vite", label: "Vite", group: "Tech" },
  // AI & Coding Tools
  { id: "vscode", label: "VS Code", group: "Tech" },
  { id: "antigravity", label: "Antigravity", group: "Tech" },
  { id: "claude", label: "Claude", group: "Tech" },
  { id: "codex", label: "Codex", group: "Tech" },
  { id: "cursor", label: "Cursor", group: "Tech" },
  { id: "gemini", label: "Gemini", group: "Tech" },
  { id: "copilot", label: "Copilot", group: "Tech" },
  // General Phosphor icons
  { id: "code", label: "Code", group: "General" },
  { id: "database", label: "Database", group: "General" },
  { id: "cloud", label: "Cloud", group: "General" },
  { id: "terminal", label: "Terminal", group: "General" },
  { id: "cpu", label: "Systems / CPU", group: "General" },
  { id: "browsers", label: "Web / Browser", group: "General" },
  { id: "mobile", label: "Mobile", group: "General" },
  { id: "cube", label: "Component", group: "General" },
  { id: "wrench", label: "Tooling", group: "General" },
  { id: "server", label: "Server", group: "General" },
  { id: "shield", label: "Security", group: "General" },
  { id: "package", label: "Package", group: "General" },
  { id: "design", label: "UI / Design", group: "General" },
];

export function inferStackIconId(name: string, explicitIcon?: string): string {
  if (explicitIcon && explicitIcon.trim()) {
    return explicitIcon.trim().toLowerCase();
  }
  const n = name.toLowerCase();
  if (n.includes("typescript") || n === "ts") return "typescript";
  if (n.includes("javascript") || n === "js") return "javascript";
  if (n.includes("next")) return "nextjs";
  if (n.includes("react")) return "react";
  if (n.includes("tailwind")) return "tailwind";
  if (n.includes("convex")) return "convex";
  if (n.includes("node") || n.includes("express") || n.includes("nest"))
    return "nodejs";
  if (n.includes("postgres") || n.includes("sql") || n.includes("mysql"))
    return "postgresql";
  if (n.includes("mongo")) return "mongodb";
  if (n.includes("redis")) return "redis";
  if (n.includes("docker") || n.includes("kube")) return "docker";
  if (n.includes("git")) return "git";
  if (n.includes("vercel")) return "vercel";
  if (n.includes("python") || n.includes("django") || n.includes("fastapi"))
    return "python";
  if (n.includes("rust")) return "rust";
  if (n === "go" || n.includes("golang")) return "go";
  if (n.includes("html") || n.includes("css") || n.includes("sass"))
    return "html";
  if (n.includes("prisma") || n.includes("drizzle")) return "prisma";
  if (n.includes("graphql")) return "graphql";
  if (n.includes("supabase")) return "supabase";
  if (n.includes("firebase")) return "firebase";
  if (n.includes("aws") || n.includes("azure") || n.includes("gcp") || n.includes("cloudflare"))
    return "aws";
  if (n.includes("figma")) return "figma";
  if (n.includes("vite")) return "vite";
  if (n.includes("vs code") || n.includes("vscode") || n.includes("visual studio"))
    return "vscode";
  if (n.includes("antigravity")) return "antigravity";
  if (n.includes("claude") || n.includes("anthropic")) return "claude";
  if (n.includes("codex") || n.includes("openai") || n.includes("chatgpt"))
    return "codex";
  if (n.includes("cursor")) return "cursor";
  if (n.includes("gemini")) return "gemini";
  if (n.includes("copilot")) return "copilot";
  if (n.includes("linux") || n.includes("bash") || n.includes("shell"))
    return "terminal";
  if (n.includes("flutter") || n.includes("swift") || n.includes("kotlin") || n.includes("android") || n.includes("ios"))
    return "mobile";
  return "code";
}

function MonoBadgeGlyph({
  text,
  accentClass = "text-[var(--ide-fg)]",
}: {
  text: string;
  accentClass?: string;
}) {
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] font-mono text-[9px] font-semibold tracking-tighter ${accentClass}`}
    >
      {text}
    </span>
  );
}

export function StackIcon({
  name,
  icon,
  size = 16,
}: {
  name: string;
  icon?: string;
  size?: number;
}) {
  const key = inferStackIconId(name, icon);

  switch (key) {
    case "typescript":
      return <MonoBadgeGlyph text="TS" accentClass="text-[var(--syn-prop)]" />;
    case "javascript":
      return <MonoBadgeGlyph text="JS" accentClass="text-[var(--ide-amber)]" />;
    case "nextjs":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="shrink-0 text-[var(--ide-fg)]"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.5" />
          <path d="M9 15.5V8.5l7 8.5V8.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "react":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="shrink-0 text-[var(--syn-type)]"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
        </svg>
      );
    case "tailwind":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--syn-type)]"
          aria-hidden="true"
        >
          <path d="M4 10.5c1-3 3-4.5 6-4.5 4 0 4.5 3 6.5 3.5 1.3.3 2.5-.2 3.5-1.5-1 3-3 4.5-6 4.5-4 0-4.5-3-6.5-3.5-1.3-.3-2.5.2-3.5 1.5z" />
          <path d="M4 16.5c1-3 3-4.5 6-4.5 4 0 4.5 3 6.5 3.5 1.3.3 2.5-.2 3.5-1.5-1 3-3 4.5-6 4.5-4 0-4.5-3-6.5-3.5-1.3-.3-2.5.2-3.5 1.5z" />
        </svg>
      );
    case "convex":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--ide-amber)]"
          aria-hidden="true"
        >
          <polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case "nodejs":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--ide-green)]"
          aria-hidden="true"
        >
          <polygon points="12 2.5 20.5 7.25 20.5 16.75 12 21.5 3.5 16.75 3.5 7.25" />
          <path d="M9.5 15V9l5 6V9" strokeLinecap="round" />
        </svg>
      );
    case "vercel":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className="shrink-0 text-[var(--ide-fg)]"
          aria-hidden="true"
        >
          <polygon points="12 4 21 19 3 19" />
        </svg>
      );
    case "postgresql":
    case "database":
      return <Database size={size} className="shrink-0 text-[var(--syn-prop)]" />;
    case "mongodb":
      return <Database size={size} className="shrink-0 text-[var(--ide-green)]" />;
    case "redis":
      return <Lightning size={size} className="shrink-0 text-[var(--ide-red)]" />;
    case "docker":
      return <Cube size={size} className="shrink-0 text-[var(--syn-prop)]" />;
    case "git":
      return <GitBranch size={size} className="shrink-0 text-[var(--ide-amber)]" />;
    case "python":
      return <MonoBadgeGlyph text="PY" accentClass="text-[var(--ide-amber)]" />;
    case "rust":
      return <MonoBadgeGlyph text="RS" accentClass="text-[var(--syn-number)]" />;
    case "go":
      return <MonoBadgeGlyph text="GO" accentClass="text-[var(--syn-type)]" />;
    case "html":
      return <Code size={size} className="shrink-0 text-[var(--syn-number)]" />;
    case "prisma":
      return <StackPhosphor size={size} className="shrink-0 text-[var(--ide-fg)]" />;
    case "graphql":
      return <Plugs size={size} className="shrink-0 text-[var(--syn-keyword)]" />;
    case "supabase":
      return <Lightning size={size} className="shrink-0 text-[var(--ide-green)]" />;
    case "firebase":
      return <Lightning size={size} className="shrink-0 text-[var(--ide-amber)]" />;
    case "aws":
    case "cloud":
      return <Cloud size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "figma":
    case "design":
      return <PaintBrush size={size} className="shrink-0 text-[var(--syn-keyword)]" />;
    case "vite":
      return <Lightning size={size} className="shrink-0 text-[var(--syn-keyword)]" />;
    case "vscode":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--syn-prop)]"
          aria-hidden="true"
        >
          <path d="M17.5 3.5L21 5.2v13.6l-3.5 1.7-9.8-8.5 9.8-8.5z" />
          <path d="M17.5 3.5v17" />
          <path d="M3 8.2l4.7 3.8L3 15.8" />
        </svg>
      );
    case "antigravity":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--ide-accent)]"
          aria-hidden="true"
        >
          <path d="M5 19L12 4l7 15" />
          <path d="M8.5 13.5c2.2-1.2 4.8-1.2 7 0" />
        </svg>
      );
    case "claude":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="shrink-0 text-[var(--syn-number)]"
          aria-hidden="true"
        >
          <path d="M12 3.5v17" />
          <path d="M3.5 12h17" />
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </svg>
      );
    case "codex":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--ide-green)]"
          aria-hidden="true"
        >
          <polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3" />
          <path d="M9 10l2.5 2L9 14" />
          <path d="M13 14h2.5" />
        </svg>
      );
    case "cursor":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--ide-fg)]"
          aria-hidden="true"
        >
          <path d="M5 4l14 7.5-6.2 1.8L11 19.5 5 4z" />
        </svg>
      );
    case "gemini":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--ide-accent)]"
          aria-hidden="true"
        >
          <path d="M12 3c.7 5.2 3.8 8.3 9 9-5.2.7-8.3 3.8-9 9-.7-5.2-3.8-8.3-9-9 5.2-.7 8.3-3.8 9-9z" />
        </svg>
      );
    case "copilot":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[var(--syn-type)]"
          aria-hidden="true"
        >
          <rect x="3.5" y="7.5" width="17" height="10" rx="2" />
          <path d="M8.5 12.5h.01" />
          <path d="M15.5 12.5h.01" />
          <path d="M8 7.5V6a4 4 0 0 1 8 0v1.5" />
        </svg>
      );
    case "terminal":
      return <TerminalWindow size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "cpu":
      return <Cpu size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "browsers":
      return <Browsers size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "mobile":
      return <DeviceMobile size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "cube":
      return <Cube size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "wrench":
      return <Wrench size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "server":
      return <HardDrives size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "shield":
      return <ShieldCheck size={size} className="shrink-0 text-[var(--ide-green)]" />;
    case "package":
      return <Package size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    case "globe":
      return <Globe size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
    default:
      return <Code size={size} className="shrink-0 text-[var(--ide-fg-muted)]" />;
  }
}
