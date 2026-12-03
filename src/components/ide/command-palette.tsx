"use client";

import React from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandGroupLabel,
  CommandItem,
  CommandItemText,
  CommandEmpty,
  CommandSeparator,
} from "@ui-sdk/react/command";
import {
  MagnifyingGlass,
  FileTsx,
  FileTs,
  FileText,
  FilePdf,
  BracketsCurly,
  TerminalWindow,
  Code,
  ArrowElbowDownLeft,
  Check,
  ChatCircleText,
  GitBranch,
} from "@phosphor-icons/react";
import {
  formatProjectDate,
  sortProjectsNewestFirst,
  type PublicPortfolioData,
} from "@/lib/portfolio-types";
import {
  IDE_THEMES,
  useIdeTheme,
  type IdeTheme,
} from "@/components/providers/theme-provider";
import { CORE_FILES, type IdeFileId } from "./ide-files";

export function CommandPalette({
  open,
  onOpenChange,
  data,
  onOpenFile,
  onOpenSearch,
  onToggleViewMode,
  onToggleTerminal,
  onToggleChat,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: PublicPortfolioData;
  onOpenFile: (id: IdeFileId) => void;
  onOpenSearch: () => void;
  onToggleViewMode: () => void;
  onToggleTerminal: () => void;
  onToggleChat: () => void;
}) {
  const { theme, setTheme } = useIdeTheme();
  const sortedProjects = sortProjectsNewestFirst(data.projects);

  const handleAction = (value: string) => {
    onOpenChange(false);

    if (value.startsWith("file:")) {
      onOpenFile(value.slice("file:".length) as IdeFileId);
    } else if (value.startsWith("theme:")) {
      setTheme(value.slice("theme:".length) as IdeTheme);
    } else if (value === "action:toggle-view") {
      onToggleViewMode();
    } else if (value === "action:toggle-terminal") {
      onToggleTerminal();
    } else if (value === "action:toggle-chat") {
      onToggleChat();
    } else if (value === "action:open-search") {
      onOpenSearch();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
      <DialogContent className="fixed top-[10vh] left-1/2 z-50 w-[min(600px,92vw)] -translate-x-1/2 overflow-hidden border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] p-0 text-[var(--ide-fg)] shadow-[0_24px_64px_rgba(0,0,0,0.45)] focus:outline-none sm:top-[13vh]">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <Command
          onAction={(value) => handleAction(value)}
          loop
          autoHighlight
          className="flex w-full flex-col"
        >
          {/* Search Input Header */}
          <div className="flex h-12 w-full items-center gap-3 border-b border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-4">
            <MagnifyingGlass
              size={18}
              className="shrink-0 text-[var(--ide-accent)]"
            />
            <CommandInput
              aria-label="Search files, projects, and commands"
              placeholder="Search files, projects, themes, commands..."
              autoFocus
              className="h-full w-full min-w-0 flex-1 bg-transparent font-mono text-[14px] text-[var(--ide-fg)] placeholder:text-[var(--ide-fg-subtle)] focus:outline-none"
            />
            <kbd className="hidden shrink-0 border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg-muted)] sm:inline-block">
              ESC
            </kbd>
          </div>

          {/* Results List */}
          <CommandList className="max-h-[min(420px,62vh)] w-full overflow-y-auto p-2">
            <CommandGroup className="w-full">
              <CommandGroupLabel className="px-3 pb-1.5 pt-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                Workspace Files
              </CommandGroupLabel>
              {CORE_FILES.map((file) => (
                <CommandItem
                  key={file.id}
                  value={`file:${file.id}`}
                  label={file.id}
                  className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)] group-data-[highlighted]:border-[var(--ide-border-strong)]">
                      <FileExtIcon ext={file.ext} />
                    </span>
                    <CommandItemText className="truncate">
                      {file.id}
                    </CommandItemText>
                  </span>
                  <span className="flex shrink-0 items-center gap-2.5">
                    <span className="hidden text-[12px] text-[var(--ide-fg-subtle)] group-data-[highlighted]:text-[var(--ide-fg-muted)] sm:inline">
                      {file.language}
                    </span>
                    <ArrowElbowDownLeft
                      size={13}
                      className="text-[var(--ide-accent)] opacity-0 group-data-[highlighted]:opacity-100"
                    />
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>

            {sortedProjects.length > 0 && (
              <>
                <CommandSeparator className="my-2 h-px w-full bg-[var(--ide-border)]" />
                <CommandGroup className="w-full">
                  <CommandGroupLabel className="px-3 pb-1.5 pt-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                    Projects
                  </CommandGroupLabel>
                  {sortedProjects.map((p) => (
                    <CommandItem
                      key={p._id}
                      value={`file:projects/${p.slug}.mdx`}
                      label={`${p.title} projects/${p.slug}.mdx`}
                      keywords={p.techStack}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)] group-data-[highlighted]:border-[var(--ide-border-strong)]">
                          <FileText
                            size={14}
                            className="text-[var(--syn-type)]"
                          />
                        </span>
                        <CommandItemText className="truncate text-[14px] font-medium">
                          {p.title}
                        </CommandItemText>
                      </span>
                      <span className="flex shrink-0 items-center gap-2.5 font-mono">
                        {p.projectDate && (
                          <span className="text-[12px] tabular-nums text-[var(--ide-fg-subtle)] group-data-[highlighted]:text-[var(--ide-fg-muted)]">
                            {formatProjectDate(p.projectDate)}
                          </span>
                        )}
                        <ArrowElbowDownLeft
                          size={13}
                          className="text-[var(--ide-accent)] opacity-0 group-data-[highlighted]:opacity-100"
                        />
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            <CommandSeparator className="my-2 h-px w-full bg-[var(--ide-border)]" />

            <CommandGroup className="w-full">
              <CommandGroupLabel className="px-3 pb-1.5 pt-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                Actions
              </CommandGroupLabel>
              <CommandItem
                value="action:toggle-view"
                label="Toggle Preview / Code View"
                className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                    <Code size={14} />
                  </span>
                  <CommandItemText className="truncate">
                    Toggle Preview / Code View
                  </CommandItemText>
                </span>
                <ArrowElbowDownLeft
                  size={13}
                  className="shrink-0 text-[var(--ide-accent)] opacity-0 group-data-[highlighted]:opacity-100"
                />
              </CommandItem>
              <CommandItem
                value="action:toggle-terminal"
                label="Toggle Terminal Panel"
                className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                    <TerminalWindow size={14} />
                  </span>
                  <CommandItemText className="truncate">
                    Toggle Terminal Panel
                  </CommandItemText>
                </span>
                <kbd className="hidden shrink-0 border border-[var(--ide-border)] bg-[var(--ide-chrome)] px-1.5 py-0.5 text-[11px] text-[var(--ide-fg-subtle)] sm:inline-block">
                  Ctrl `
                </kbd>
              </CommandItem>
              <CommandItem
                value="action:toggle-chat"
                label="Toggle AI Assistant Panel"
                className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                    <ChatCircleText size={14} />
                  </span>
                  <CommandItemText className="truncate">
                    Toggle AI Assistant Panel
                  </CommandItemText>
                </span>
                <kbd className="hidden shrink-0 border border-[var(--ide-border)] bg-[var(--ide-chrome)] px-1.5 py-0.5 text-[11px] text-[var(--ide-fg-subtle)] sm:inline-block">
                  Ctrl Shift L
                </kbd>
              </CommandItem>
              <CommandItem
                value="action:open-search"
                label="Search Across Workspace"
                className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                    <MagnifyingGlass size={14} />
                  </span>
                  <CommandItemText className="truncate">
                    Search Across Workspace
                  </CommandItemText>
                </span>
                <kbd className="hidden shrink-0 border border-[var(--ide-border)] bg-[var(--ide-chrome)] px-1.5 py-0.5 text-[11px] text-[var(--ide-fg-subtle)] sm:inline-block">
                  Ctrl Shift F
                </kbd>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator className="my-2 h-px w-full bg-[var(--ide-border)]" />

            <CommandGroup className="w-full">
              <CommandGroupLabel className="px-3 pb-1.5 pt-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ide-fg-subtle)]">
                Color Theme
              </CommandGroupLabel>
              {IDE_THEMES.map((t) => {
                const isActive = theme === t.id;
                return (
                  <CommandItem
                    key={t.id}
                    value={`theme:${t.id}`}
                    label={`Theme: ${t.label}`}
                    className="group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 border-l-transparent px-3 py-2.5 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors data-[highlighted]:border-l-[var(--ide-accent)] data-[highlighted]:bg-[var(--ide-surface-hover)] data-[highlighted]:text-[var(--ide-fg)]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                        <span
                          className="h-3.5 w-3.5 border border-[var(--ide-border-strong)]"
                          style={{ backgroundColor: t.swatch }}
                        />
                      </span>
                      <CommandItemText className="truncate">
                        {t.label}
                      </CommandItemText>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[12px] text-[var(--ide-fg-subtle)] group-data-[highlighted]:text-[var(--ide-fg-muted)]">
                      <span className="hidden sm:inline">{t.description}</span>
                      {isActive && (
                        <Check size={14} className="text-[var(--ide-accent)]" />
                      )}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>

          <CommandEmpty className="w-full px-4 py-8 text-center font-mono text-[13px] text-[var(--ide-fg-muted)]">
            No matching files or commands.
          </CommandEmpty>

          {/* Keyboard Footer Legend */}
          <div className="flex w-full items-center justify-between border-t border-[var(--ide-border)] bg-[var(--ide-chrome)] px-4 py-2 font-mono text-[11px] text-[var(--ide-fg-subtle)]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-1.5 py-0.5 text-[10px] text-[var(--ide-fg-muted)]">
                  ↑↓
                </kbd>
                <span>Navigate</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] px-1.5 py-0.5 text-[10px] text-[var(--ide-fg-muted)]">
                  ↵
                </kbd>
                <span>Select</span>
              </span>
            </div>
            <span className="text-[var(--ide-fg-muted)]">Command Palette</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function FileExtIcon({ ext }: { ext: string }) {
  switch (ext) {
    case "tsx":
      return <FileTsx size={14} className="text-[var(--syn-type)]" />;
    case "ts":
      return <FileTs size={14} className="text-[var(--syn-prop)]" />;
    case "json":
      return <BracketsCurly size={14} className="text-[var(--ide-amber)]" />;
    case "log":
      return <GitBranch size={14} className="text-[var(--ide-green)]" />;
    case "pdf":
      return <FilePdf size={14} className="text-[var(--ide-red)]" />;
    default:
      return <FileText size={14} className="text-[var(--ide-fg-muted)]" />;
  }
}
