"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Resizable,
  ResizablePanel,
  ResizableHandle,
} from "@ui-sdk/react/resizable";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Menu,
  MenuTrigger,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
} from "@ui-sdk/react/menu";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
  DrawerClose,
} from "@ui-sdk/react/drawer";
import {
  Files,
  MagnifyingGlass,
  TerminalWindow,
  Palette,
  List,
  X,
  CaretDown,
  CaretRight,
  FolderSimple,
  FolderOpen,
  FileTsx,
  FileTs,
  FileText,
  FilePdf,
  BracketsCurly,
  Eye,
  Code,
  GitBranch,
  Check,
  ChatCircleText,
} from "@phosphor-icons/react";
import {
  sortProjectsNewestFirst,
  type PublicPortfolioData,
} from "@/lib/portfolio-types";
import {
  IDE_THEMES,
  useIdeTheme,
  type IdeTheme,
} from "@/components/providers/theme-provider";
import {
  CORE_FILES,
  generateCodeSource,
  getFileMeta,
  type IdeFileId,
} from "./ide-files";
import { PreviewView } from "./preview-views";
import { CodeView } from "./code-view";
import { IdeTerminal } from "./ide-terminal";
import { CommandPalette } from "./command-palette";
import { IdeChatPanel } from "./ide-chat-panel";
import { GitHubActivityCodeView } from "./github-activity-view";
import { IdeSearchPane } from "./ide-search-pane";

export function IdeWorkspace({
  data,
  isDemoFallback,
}: {
  data: PublicPortfolioData;
  isDemoFallback?: boolean;
}) {
  const { theme, setTheme } = useIdeTheme();

  const [openTabs, setOpenTabs] = useState<IdeFileId[]>([
    "about.tsx",
    "projects/index.tsx",
  ]);
  const [activeFile, setActiveFile] = useState<IdeFileId>("about.tsx");
  const [viewMode, setViewMode] = useState<"preview" | "code">("preview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarMode, setSidebarMode] = useState<"explorer" | "search">("explorer");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocusToken, setSearchFocusToken] = useState(0);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isValidFileId = useCallback(
    (candidate: string | null): candidate is IdeFileId => {
      if (!candidate) return false;
      if (CORE_FILES.some((f) => f.id === candidate)) return true;
      if (candidate.startsWith("projects/") && candidate.endsWith(".mdx")) {
        const slug = candidate.slice("projects/".length, -".mdx".length);
        return data.projects.some((p) => p.slug === slug);
      }
      return false;
    },
    [data.projects]
  );

  const syncUrlFile = useCallback((id: IdeFileId, mode: "push" | "replace" = "push") => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const current = url.searchParams.get("file");
    if (id === "about.tsx" && !current) return;
    if (current === id) return;
    url.searchParams.set("file", id);
    if (mode === "replace") {
      window.history.replaceState(null, "", url.toString());
    } else {
      window.history.pushState(null, "", url.toString());
    }
  }, []);

  const toggleChat = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileChatOpen((v) => !v);
    } else {
      setChatOpen((v) => !v);
    }
  }, []);

  const openSearchPane = useCallback((initialQuery?: string) => {
    if (typeof initialQuery === "string") {
      setSearchQuery(initialQuery);
    }
    setSidebarMode("search");
    setSearchFocusToken((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileDrawerOpen(true);
    } else {
      setSidebarOpen(true);
    }
  }, []);

  const openFile = useCallback(
    (id: IdeFileId) => {
      setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setActiveFile(id);
      syncUrlFile(id, "push");
      setMobileDrawerOpen(false);
      setMobileChatOpen(false);
    },
    [syncUrlFile]
  );

  // Hydrate initial ?file= deep-link & support browser Back/Forward
  useEffect(() => {
    const applyFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const requested = params.get("file");
      if (isValidFileId(requested)) {
        setOpenTabs((prev) =>
          prev.includes(requested) ? prev : [...prev, requested]
        );
        setActiveFile(requested);
      }
    };

    applyFromUrl();
    window.addEventListener("popstate", applyFromUrl);
    return () => window.removeEventListener("popstate", applyFromUrl);
  }, [isValidFileId]);

  // Cookie-free, session-deduplicated file view & city/country tracking
  useEffect(() => {
    if (typeof window === "undefined") return;
    const locKey = "ide-tracked-location-v1";
    const fileKey = `ide-tracked-file-v1:${activeFile}`;

    const shouldTrackLoc = !window.sessionStorage.getItem(locKey);
    const shouldTrackFile = !window.sessionStorage.getItem(fileKey);
    if (!shouldTrackLoc && !shouldTrackFile) return;

    if (shouldTrackLoc) window.sessionStorage.setItem(locKey, "1");
    if (shouldTrackFile) window.sessionStorage.setItem(fileKey, "1");

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileId: shouldTrackFile ? activeFile : undefined,
        includeLocation: shouldTrackLoc,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [activeFile]);

  const closeTab = useCallback(
    (id: IdeFileId, e?: React.MouseEvent) => {
      e?.stopPropagation();
      setOpenTabs((prev) => {
        const next = prev.filter((t) => t !== id);
        if (activeFile === id) {
          const idx = prev.indexOf(id);
          const fallback = next[Math.max(0, idx - 1)] ?? next[0] ?? "about.tsx";
          if (next.length === 0) {
            setActiveFile("about.tsx");
            return ["about.tsx"];
          }
          setActiveFile(fallback);
        }
        return next;
      });
    },
    [activeFile]
  );

  // Global IDE keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarOpen((v) => !v);
      } else if (mod && e.key === "`") {
        e.preventDefault();
        setTerminalOpen((v) => !v);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        toggleChat();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        openSearchPane();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleChat, openSearchPane]);

  const activeMeta = useMemo(
    () => getFileMeta(activeFile, data.projects),
    [activeFile, data.projects]
  );

  const codeSource = useMemo(
    () => generateCodeSource(activeFile, data),
    [activeFile, data]
  );
  const lineCount = useMemo(() => codeSource.split("\n").length, [codeSource]);

  const workspaceHandle = data.about?.handle ?? "clarence-sadiaza";
  const availabilityDot =
    data.about?.availabilityState === "available"
      ? "bg-[var(--ide-green)]"
      : data.about?.availabilityState === "open"
        ? "bg-[var(--ide-amber)]"
        : "bg-[var(--ide-fg-subtle)]";

  const activeThemeLabel =
    IDE_THEMES.find((t) => t.id === theme)?.label ?? "Carbon Dark";

  const explorerContent = (
    <div className="flex h-full w-full flex-col bg-[var(--ide-sidebar)] select-none">
      <div className="hidden h-9 shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3.5 md:flex">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-muted)]">
          Explorer
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-2 font-mono text-[13px]">
        <div className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--ide-fg-muted)]">
          <CaretDown size={12} />
          <span className="truncate">{workspaceHandle}</span>
        </div>

        <div className="mt-1 flex flex-col">
          {CORE_FILES.filter((f) => !f.folder).map((file) => (
            <ExplorerRow
              key={file.id}
              active={activeFile === file.id}
              ext={file.ext}
              label={file.name}
              onClick={() => openFile(file.id)}
            />
          ))}

          {/* Expandable projects/ folder */}
          <button
            type="button"
            onClick={() => setProjectsExpanded((v) => !v)}
            className="flex w-full items-center gap-1.5 px-3 py-2.5 text-left text-[var(--ide-fg-muted)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)] md:py-1.5"
          >
            {projectsExpanded ? (
              <CaretDown
                size={13}
                className="shrink-0 text-[var(--ide-fg-subtle)]"
              />
            ) : (
              <CaretRight
                size={13}
                className="shrink-0 text-[var(--ide-fg-subtle)]"
              />
            )}
            {projectsExpanded ? (
              <FolderOpen
                size={15}
                className="shrink-0 text-[var(--ide-fg-muted)]"
              />
            ) : (
              <FolderSimple
                size={15}
                className="shrink-0 text-[var(--ide-fg-muted)]"
              />
            )}
            <span>projects</span>
          </button>

          {projectsExpanded && (
            <div className="flex flex-col">
              <ExplorerRow
                active={activeFile === "projects/index.tsx"}
                ext="tsx"
                label="index.tsx"
                indent
                onClick={() => openFile("projects/index.tsx")}
              />
              {sortProjectsNewestFirst(data.projects).map((p) => {
                const fileId: IdeFileId = `projects/${p.slug}.mdx`;
                return (
                  <ExplorerRow
                    key={p._id}
                    active={activeFile === fileId}
                    ext="mdx"
                    label={`${p.slug}.mdx`}
                    indent
                    onClick={() => openFile(fileId)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {isDemoFallback && (
        <div className="border-t border-[var(--ide-border)] bg-[var(--ide-chrome)] px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--ide-fg-subtle)]">
          Starter preview mode. Connect Convex via{" "}
          <span className="text-[var(--ide-fg-muted)]">npx convex dev</span> to
          enable live CMS sync.
        </div>
      )}
    </div>
  );

  const editorAndTerminal = (
    <div className="flex h-full w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden bg-[var(--ide-editor)] print:h-auto print:overflow-visible print:bg-white">
      {/* Multi-Tab Bar */}
      <div className="print:hidden flex h-10 w-full shrink-0 items-center overflow-x-auto border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
        {openTabs.map((tabId) => {
          const meta = getFileMeta(tabId, data.projects);
          const isActive = tabId === activeFile;
          return (
            <div
              key={tabId}
              role="tab"
              aria-selected={isActive}
              tabIndex={0}
              onClick={() => openFile(tabId)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openFile(tabId);
                }
              }}
              className={`group flex h-full shrink-0 cursor-pointer items-center gap-2 border-r border-[var(--ide-border)] px-3 font-mono text-[12px] transition-colors sm:px-3.5 sm:text-[13px] ${
                isActive
                  ? "border-t-2 border-t-[var(--ide-accent)] bg-[var(--ide-editor)] text-[var(--ide-fg)]"
                  : "border-t-2 border-t-transparent bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)]"
              }`}
            >
              <FileIcon ext={meta.ext} />
              <span className="max-w-[140px] truncate sm:max-w-none">
                {meta.folder ? `${meta.folder}/${meta.name}` : meta.name}
              </span>
              {openTabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => closeTab(tabId, e)}
                  className="ml-0.5 p-0.5 text-[var(--ide-fg-subtle)] opacity-75 hover:bg-[var(--ide-surface-hover)] hover:text-[var(--ide-fg)] hover:opacity-100"
                  aria-label={`Close ${meta.name}`}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Breadcrumb Bar + Preview / Code Segmented Toggle */}
      <div className="print:hidden flex h-11 w-full shrink-0 items-center justify-between gap-2 border-b border-[var(--ide-border)] bg-[var(--ide-editor)] px-3 sm:h-10 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden font-mono text-[12px] text-[var(--ide-fg-subtle)]">
          <span className="hidden shrink-0 sm:inline">{workspaceHandle}</span>
          <span className="hidden shrink-0 sm:inline">/</span>
          {activeMeta.folder && (
            <>
              <span className="shrink-0">{activeMeta.folder}</span>
              <span className="shrink-0">/</span>
            </>
          )}
          <span className="truncate text-[var(--ide-fg)]">
            {activeMeta.name}
          </span>
        </div>

        <SegmentedControl
          value={viewMode}
          onValueChange={(v) => setViewMode(v as "preview" | "code")}
          aria-label="Editor view mode"
          className="inline-flex shrink-0 items-center gap-0.5 border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] p-0.5 font-mono text-[12px]"
        >
          <SegmentedControlItem
            value="preview"
            className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2.5 transition-colors sm:px-3 ${
              viewMode === "preview"
                ? "bg-[var(--ide-surface-hover)] text-[var(--ide-fg)]"
                : "text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
            }`}
          >
            <Eye size={14} />
            <span>Preview</span>
          </SegmentedControlItem>
          <SegmentedControlItem
            value="code"
            className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2.5 transition-colors sm:px-3 ${
              viewMode === "code"
                ? "bg-[var(--ide-surface-hover)] text-[var(--ide-fg)]"
                : "text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
            }`}
          >
            <Code size={14} />
            <span>Code</span>
          </SegmentedControlItem>
        </SegmentedControl>
      </div>

      {/* Main Editor + Optional Resizable Terminal */}
      <div className="min-h-0 w-full min-w-0 max-w-full flex-1 overflow-hidden print:h-auto print:overflow-visible">
        {terminalOpen ? (
          <Resizable
            orientation="vertical"
            className="flex h-full w-full min-w-0 flex-col overflow-hidden print:block print:h-auto print:overflow-visible"
          >
            <ResizablePanel
              id="editor-pane"
              defaultSize={68}
              minSize={30}
              className="min-h-0 min-w-0 overflow-hidden print:h-auto print:overflow-visible"
            >
              {viewMode === "preview" ? (
                <div className="h-full w-full overflow-y-auto overflow-x-hidden print:h-auto print:overflow-visible">
                  <PreviewView
                    fileId={activeFile}
                    data={data}
                    onOpenFile={openFile}
                  />
                </div>
              ) : activeFile === "activity.log" ? (
                <GitHubActivityCodeView data={data} />
              ) : (
                <CodeView code={codeSource} />
              )}
            </ResizablePanel>

            <ResizableHandle
              aria-label="Resize terminal"
              className="print:hidden h-px shrink-0 cursor-row-resize"
            />

            <ResizablePanel
              id="terminal-pane"
              defaultSize={32}
              minSize={18}
              maxSize={65}
              className="print:hidden min-h-0 min-w-0 overflow-hidden"
            >
              <IdeTerminal
                data={data}
                onOpenFile={openFile}
                onSearch={openSearchPane}
                onClose={() => setTerminalOpen(false)}
              />
            </ResizablePanel>
          </Resizable>
        ) : viewMode === "preview" ? (
          <div className="h-full w-full overflow-y-auto overflow-x-hidden print:h-auto print:overflow-visible">
            <PreviewView
              fileId={activeFile}
              data={data}
              onOpenFile={openFile}
            />
          </div>
        ) : activeFile === "activity.log" ? (
          <GitHubActivityCodeView data={data} />
        ) : (
          <CodeView code={codeSource} />
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh w-full max-w-full flex-col overflow-hidden bg-[var(--ide-chrome)] text-[var(--ide-fg)] print:block print:h-auto print:overflow-visible print:bg-white">
      {/* Top Title Bar */}
      <header className="print:hidden flex h-11 w-full shrink-0 items-center justify-between gap-2 border-b border-[var(--ide-border)] bg-[var(--ide-chrome)] px-2.5 sm:gap-3 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)] md:hidden"
            aria-label="Open file explorer"
          >
            <List size={17} />
          </button>

          <span className="truncate font-mono text-[13px] font-medium text-[var(--ide-fg)]">
            {workspaceHandle}
          </span>
          <span className="hidden shrink-0 font-mono text-[12px] text-[var(--ide-fg-subtle)] sm:inline">
            — portfolio
          </span>
        </div>

        {/* Center Command Palette Trigger (Desktop / Tablet) */}
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="hidden h-8 w-full max-w-sm items-center justify-between gap-2 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-3 font-mono text-[12px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)] sm:flex"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <MagnifyingGlass
              size={14}
              className="shrink-0 text-[var(--ide-fg-subtle)]"
            />
            <span className="truncate">Search files & commands...</span>
          </span>
          <kbd className="shrink-0 border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] px-1.5 py-0.5 text-[10px] text-[var(--ide-fg-muted)]">
            Ctrl K
          </kbd>
        </button>

        {/* Right Controls: Mobile Search + Theme Menu + Assistant Toggle */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex h-8 w-8 items-center justify-center border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)] sm:hidden"
            aria-label="Search files and commands"
          >
            <MagnifyingGlass size={16} />
          </button>

          <Menu>
            <MenuTrigger className="inline-flex h-8 items-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-2.5 font-mono text-[12px] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)] sm:px-3">
              <Palette size={15} />
              <span className="hidden sm:inline">{activeThemeLabel}</span>
            </MenuTrigger>
            <MenuContent
              align="end"
              sideOffset={6}
              className="z-50 min-w-[220px] border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] p-1.5 font-mono text-[13px] shadow-[0_16px_40px_rgba(0,0,0,0.45)] focus:outline-none"
            >
              <MenuRadioGroup
                value={theme}
                onValueChange={(val) => setTheme(val as IdeTheme)}
              >
                {IDE_THEMES.map((t) => (
                  <MenuRadioItem
                    key={t.id}
                    value={t.id}
                    label={t.label}
                    className="flex cursor-pointer items-center justify-between gap-3 px-2.5 py-2 text-[var(--ide-fg-muted)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 border border-[var(--ide-border-strong)]"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span>{t.label}</span>
                    </span>
                    {theme === t.id && (
                      <Check size={14} className="text-[var(--ide-accent)]" />
                    )}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>

          <button
            type="button"
            onClick={toggleChat}
            title="Toggle AI Assistant (Ctrl+Shift+L)"
            aria-label="Toggle AI Assistant"
            className={`inline-flex h-8 items-center gap-1.5 border px-2.5 font-mono text-[12px] transition-colors sm:px-3 ${
              chatOpen || mobileChatOpen
                ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                : "border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-fg)]"
            }`}
          >
            <ChatCircleText
              size={15}
              className={
                chatOpen || mobileChatOpen ? "text-[var(--ide-accent)]" : ""
              }
            />
            <span className="hidden sm:inline">Assistant</span>
          </button>
        </div>
      </header>

      {/* Main IDE Body */}
      <div className="flex min-h-0 w-full min-w-0 flex-1 overflow-hidden print:block print:h-auto print:overflow-visible">
        {/* Far-Left Activity Bar (Desktop) */}
        <aside className="print:hidden hidden w-11 shrink-0 flex-col items-center justify-between border-r border-[var(--ide-border)] bg-[var(--ide-chrome)] py-2 md:flex">
          <div className="flex flex-col items-center gap-1">
            <ActivityButton
              active={sidebarOpen && sidebarMode === "explorer"}
              label="Explorer (Ctrl+B)"
              onClick={() => {
                if (sidebarOpen && sidebarMode === "explorer") {
                  setSidebarOpen(false);
                } else {
                  setSidebarMode("explorer");
                  setSidebarOpen(true);
                }
              }}
            >
              <Files size={18} />
            </ActivityButton>
            <ActivityButton
              active={sidebarOpen && sidebarMode === "search"}
              label="Search Workspace (Ctrl+Shift+F)"
              onClick={() => {
                if (sidebarOpen && sidebarMode === "search") {
                  setSidebarOpen(false);
                } else {
                  setSidebarMode("search");
                  setSidebarOpen(true);
                  setSearchFocusToken((n) => n + 1);
                }
              }}
            >
              <MagnifyingGlass size={18} />
            </ActivityButton>
            <ActivityButton
              active={activeFile.startsWith("projects/")}
              label="Open Projects"
              onClick={() => openFile("projects/index.tsx")}
            >
              <FolderSimple size={18} />
            </ActivityButton>
            <ActivityButton
              active={terminalOpen}
              label="Toggle Terminal (Ctrl+`)"
              onClick={() => setTerminalOpen((v) => !v)}
            >
              <TerminalWindow size={18} />
            </ActivityButton>
            <ActivityButton
              active={chatOpen}
              label="Toggle AI Assistant (Ctrl+Shift+L)"
              onClick={() => setChatOpen((v) => !v)}
            >
              <ChatCircleText size={18} />
            </ActivityButton>
          </div>
        </aside>

        {/* Desktop Resizable Explorer/Search + Editor + Optional Right Assistant */}
        <div className="hidden min-h-0 min-w-0 flex-1 overflow-hidden md:flex print:block print:h-auto print:overflow-visible">
          {sidebarOpen || chatOpen ? (
            <Resizable
              key={`${sidebarOpen}-${chatOpen}`}
              orientation="horizontal"
              className="flex h-full w-full min-w-0 overflow-hidden print:block print:h-auto print:overflow-visible"
            >
              {sidebarOpen && (
                <>
                  <ResizablePanel
                    id="explorer-sidebar"
                    defaultSize="250px"
                    minSize="185px"
                    maxSize="380px"
                    className="print:hidden min-h-0 min-w-0 overflow-hidden"
                  >
                    {sidebarMode === "search" ? (
                      <IdeSearchPane
                        data={data}
                        query={searchQuery}
                        onQueryChange={setSearchQuery}
                        onOpenFile={openFile}
                        focusToken={searchFocusToken}
                      />
                    ) : (
                      explorerContent
                    )}
                  </ResizablePanel>

                  <ResizableHandle
                    aria-label="Resize sidebar"
                    className="print:hidden w-px shrink-0 cursor-col-resize"
                  />
                </>
              )}

              <ResizablePanel
                id="main-editor"
                minSize={35}
                className="flex min-h-0 min-w-0 flex-1 overflow-hidden print:block print:h-auto print:overflow-visible"
              >
                {editorAndTerminal}
              </ResizablePanel>

              {chatOpen && (
                <>
                  <ResizableHandle
                    aria-label="Resize assistant panel"
                    className="print:hidden w-px shrink-0 cursor-col-resize"
                  />

                  <ResizablePanel
                    id="assistant-sidebar"
                    defaultSize="350px"
                    minSize="280px"
                    maxSize="480px"
                    className="print:hidden min-h-0 min-w-0 overflow-hidden"
                  >
                    <IdeChatPanel
                      ownerName={data.about?.fullName ?? "Clarence Sadiaza"}
                      onOpenFile={openFile}
                      onClose={() => setChatOpen(false)}
                    />
                  </ResizablePanel>
                </>
              )}
            </Resizable>
          ) : (
            editorAndTerminal
          )}
        </div>

        {/* Mobile Main Area */}
        <div className="flex min-h-0 w-full min-w-0 flex-1 overflow-hidden md:hidden print:hidden">
          {editorAndTerminal}
        </div>
      </div>

      {/* Bottom Status Bar */}
      <footer className="print:hidden flex h-8 w-full shrink-0 items-center justify-between gap-2 border-t border-[var(--ide-border)] bg-[var(--ide-chrome)] px-3 font-mono text-[12px] text-[var(--ide-fg-muted)] md:h-7 md:px-3.5">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="inline-flex min-w-0 items-center gap-2">
            <span className={`h-2 w-2 shrink-0 ${availabilityDot}`} />
            <span className="truncate text-[var(--ide-fg)]">
              {data.about?.availabilityStatus ?? "Available"}
            </span>
          </span>
          <button
            type="button"
            onClick={() => openFile("activity.log")}
            title="Open GitHub activity.log"
            className="hidden shrink-0 items-center gap-1.5 text-[var(--ide-fg-muted)] transition-colors hover:text-[var(--ide-fg)] sm:inline-flex"
          >
            <GitBranch size={13} />
            main
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-[var(--ide-fg-muted)] sm:gap-4">
          <span className="hidden sm:inline">{activeMeta.language}</span>
          <span className="hidden tabular-nums sm:inline">
            Ln {lineCount}
          </span>
          <button
            type="button"
            onClick={() => setTerminalOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 transition-colors hover:text-[var(--ide-fg)] ${
              terminalOpen ? "text-[var(--ide-accent)]" : ""
            }`}
          >
            <TerminalWindow size={13} />
            <span>Terminal</span>
          </button>
        </div>
      </footer>

      {/* Mobile Explorer Drawer (UI SDK) */}
      <Drawer
        open={mobileDrawerOpen}
        onOpenChange={setMobileDrawerOpen}
        side="left"
      >
        <DrawerBackdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
        <DrawerContent className="flex h-dvh w-[min(290px,84vw)] flex-col border-r border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg)] shadow-[0_24px_64px_rgba(0,0,0,0.5)] focus:outline-none">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-chrome)] px-2.5">
            <DrawerTitle className="sr-only">Workspace Sidebar</DrawerTitle>
            <div className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider">
              <button
                type="button"
                onClick={() => setSidebarMode("explorer")}
                className={`px-2.5 py-1.5 transition-colors ${
                  sidebarMode === "explorer"
                    ? "border-b-2 border-[var(--ide-accent)] text-[var(--ide-fg)]"
                    : "text-[var(--ide-fg-muted)]"
                }`}
              >
                Explorer
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarMode("search");
                  setSearchFocusToken((n) => n + 1);
                }}
                className={`px-2.5 py-1.5 transition-colors ${
                  sidebarMode === "search"
                    ? "border-b-2 border-[var(--ide-accent)] text-[var(--ide-fg)]"
                    : "text-[var(--ide-fg-muted)]"
                }`}
              >
                Search
              </button>
            </div>
            <DrawerClose
              className="inline-flex h-8 w-8 items-center justify-center text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
              aria-label="Close sidebar"
            >
              <X size={17} />
            </DrawerClose>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {sidebarMode === "search" ? (
              <IdeSearchPane
                data={data}
                query={searchQuery}
                onQueryChange={setSearchQuery}
                onOpenFile={openFile}
                focusToken={searchFocusToken}
                hideHeader
              />
            ) : (
              explorerContent
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Mobile Right Assistant Drawer (UI SDK) */}
      <Drawer
        open={mobileChatOpen}
        onOpenChange={setMobileChatOpen}
        side="right"
      >
        <DrawerBackdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
        <DrawerContent className="ml-auto flex h-dvh w-[min(370px,92vw)] flex-col border-l border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] text-[var(--ide-fg)] shadow-[0_24px_64px_rgba(0,0,0,0.5)] focus:outline-none">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-chrome)] px-3.5">
            <DrawerTitle className="flex items-center gap-2 font-mono text-[12px] font-semibold uppercase tracking-wider text-[var(--ide-fg)]">
              <ChatCircleText size={15} className="text-[var(--ide-accent)]" />
              <span>Assistant</span>
            </DrawerTitle>
            <DrawerClose
              className="inline-flex h-8 w-8 items-center justify-center text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
              aria-label="Close assistant"
            >
              <X size={17} />
            </DrawerClose>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <IdeChatPanel
              ownerName={data.about?.fullName ?? "Clarence Sadiaza"}
              onOpenFile={openFile}
              onClose={() => setMobileChatOpen(false)}
              hideHeader
            />
          </div>
        </DrawerContent>
      </Drawer>

      {/* Ctrl+K Command Palette (UI SDK) */}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        data={data}
        onOpenFile={openFile}
        onOpenSearch={() => openSearchPane()}
        onToggleViewMode={() =>
          setViewMode((v) => (v === "preview" ? "code" : "preview"))
        }
        onToggleTerminal={() => setTerminalOpen((v) => !v)}
        onToggleChat={toggleChat}
      />
    </div>
  );
}

function ActivityButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`relative inline-flex h-9 w-11 items-center justify-center transition-colors ${
        active
          ? "text-[var(--ide-fg)] before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:bg-[var(--ide-accent)]"
          : "text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
      }`}
    >
      {children}
    </button>
  );
}

function ExplorerRow({
  active,
  ext,
  label,
  indent,
  onClick,
}: {
  active: boolean;
  ext: string;
  label: string;
  indent?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 py-2.5 pr-3 text-left transition-colors md:py-1.5 ${
        indent ? "pl-8" : "pl-4"
      } ${
        active
          ? "bg-[var(--ide-active-line)] text-[var(--ide-fg)]"
          : "text-[var(--ide-fg-muted)] hover:bg-[var(--ide-surface)] hover:text-[var(--ide-fg)]"
      }`}
    >
      <FileIcon ext={ext} />
      <span className="truncate">{label}</span>
    </button>
  );
}

function FileIcon({ ext }: { ext: string }) {
  switch (ext) {
    case "tsx":
      return <FileTsx size={14} className="shrink-0 text-[var(--syn-type)]" />;
    case "ts":
      return <FileTs size={14} className="shrink-0 text-[var(--syn-prop)]" />;
    case "json":
      return (
        <BracketsCurly size={14} className="shrink-0 text-[var(--ide-amber)]" />
      );
    case "log":
      return <GitBranch size={14} className="shrink-0 text-[var(--ide-green)]" />;
    case "pdf":
      return <FilePdf size={14} className="shrink-0 text-[var(--ide-red)]" />;
    default:
      return (
        <FileText size={14} className="shrink-0 text-[var(--ide-fg-muted)]" />
      );
  }
}
