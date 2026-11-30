"use client";

import React, { useState } from "react";
import { useMutation } from "convex/react";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "@ui-sdk/react/dialog";
import {
  Plus,
  PencilSimple,
  Trash,
  X,
  Star,
  CalendarBlank,
  Images,
} from "@phosphor-icons/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import {
  formatExactProjectDate,
  normalizeDateInputValue,
  type ProjectData,
} from "@/lib/portfolio-types";
import {
  Field,
  TextInput,
  TextArea,
  SelectInput,
  PrimaryButton,
  GhostButton,
  DangerButton,
  ToggleSwitch,
  TagListInput,
  FileUploadField,
  MultiImageUploadField,
  type UploadedImageItem,
} from "../admin-primitives";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function todayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const EMPTY_FORM = {
  title: "",
  slug: "",
  projectDate: todayDateString(),
  shortDescription: "",
  fullDescription: "",
  techStack: [] as string[],
  liveUrl: "",
  repoUrl: "",
  status: "Live" as "Live" | "In Progress" | "Archived",
  featured: false,
  published: true,
};

export function ProjectsEditor({ items }: { items: ProjectData[] }) {
  const createProj = useMutation(api.cms.createProject);
  const updateProj = useMutation(api.cms.updateProject);
  const deleteProj = useMutation(api.cms.deleteProject);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectData | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [coverStorageId, setCoverStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [clearCover, setClearCover] = useState(false);
  const [galleryImages, setGalleryImages] = useState<UploadedImageItem[]>([]);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, projectDate: todayDateString() });
    setCoverStorageId(undefined);
    setClearCover(false);
    setGalleryImages([]);
    setOpen(true);
  };

  const openEdit = (item: ProjectData) => {
    setEditing(item);
    setForm({
      title: item.title,
      slug: item.slug,
      projectDate: normalizeDateInputValue(item.projectDate),
      shortDescription: item.shortDescription,
      fullDescription: item.fullDescription,
      techStack: item.techStack,
      liveUrl: item.liveUrl ?? "",
      repoUrl: item.repoUrl ?? "",
      status: item.status,
      featured: item.featured,
      published: item.published,
    });
    setCoverStorageId(undefined);
    setClearCover(false);
    setGalleryImages(
      (item.gallery ?? []).map((g) => ({
        storageId: g.storageId as Id<"_storage">,
        url: g.url,
      }))
    );
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanSlug = slugify(form.slug || form.title) || "project";
      const galleryStorageIds = galleryImages.map((img) => img.storageId);
      const base = {
        title: form.title.trim(),
        slug: cleanSlug,
        projectDate: form.projectDate.trim() || undefined,
        shortDescription: form.shortDescription.trim(),
        fullDescription: form.fullDescription.trim(),
        techStack: form.techStack,
        liveUrl: form.liveUrl.trim() || undefined,
        repoUrl: form.repoUrl.trim() || undefined,
        status: form.status,
        featured: form.featured,
        published: form.published,
        galleryStorageIds,
      };
      if (editing) {
        await updateProj({
          id: editing._id as Id<"projects">,
          ...base,
          coverStorageId,
          clearCover,
        });
      } else {
        await createProj({
          ...base,
          coverStorageId,
        });
      }
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between border-b border-[var(--ide-border)] pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--ide-fg)]">
            Projects
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            Automatically sorted from most recent date to oldest. Images upload
            directly from your device.
          </p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          <Plus size={14} /> Add Project
        </PrimaryButton>
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-[var(--ide-border-strong)] p-8 text-center font-mono text-[12px] text-[var(--ide-fg-subtle)]">
          No projects yet.
        </div>
      ) : (
        <div className="flex flex-col border border-[var(--ide-border)] divide-y divide-[var(--ide-border)]">
          {items.map((item) => {
            const thumb = item.coverUrl ?? item.gallery?.[0]?.url ?? null;
            const totalImages =
              (item.coverUrl ? 1 : 0) + (item.gallery?.length ?? 0);
            return (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-4 bg-[var(--ide-editor)] px-4 py-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb}
                      alt={item.title}
                      className="h-11 w-16 shrink-0 border border-[var(--ide-border)] object-cover"
                    />
                  ) : (
                    <div className="inline-flex h-11 w-16 shrink-0 items-center justify-center border border-dashed border-[var(--ide-border-strong)] text-[var(--ide-fg-subtle)]">
                      <Images size={16} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-medium text-[var(--ide-fg)]">
                        {item.title}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[12px] tabular-nums text-[var(--ide-fg-muted)]">
                        <CalendarBlank size={13} />
                        {formatExactProjectDate(item.projectDate)}
                      </span>
                      {totalImages > 0 && (
                        <span className="font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)]">
                          · {totalImages} img{totalImages === 1 ? "" : "s"}
                        </span>
                      )}
                      {item.featured && (
                        <span className="inline-flex items-center gap-1 border border-[var(--ide-accent)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-accent)]">
                          <Star size={10} weight="fill" /> Featured
                        </span>
                      )}
                      {!item.published && (
                        <span className="border border-[var(--ide-amber)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ide-amber)]">
                          Draft
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--ide-fg-muted)]">
                      {item.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <GhostButton type="button" onClick={() => openEdit(item)}>
                    <PencilSimple size={13} /> Edit
                  </GhostButton>
                  <DangerButton
                    type="button"
                    onClick={() =>
                      deleteProj({ id: item._id as Id<"projects"> })
                    }
                  >
                    <Trash size={13} />
                  </DangerButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogBackdrop className="fixed inset-0 z-50 bg-[var(--ui-overlay)]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[88vh] w-[min(680px,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] p-0">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-5 py-3">
            <DialogTitle className="font-mono text-[13px] font-medium text-[var(--ide-fg)]">
              {editing ? "Edit Project" : "Add Project"}
            </DialogTitle>
            <DialogClose className="text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]">
              <X size={16} />
            </DialogClose>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="Project Title">
                  <TextInput
                    value={form.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title: nextTitle,
                        slug:
                          !editing && prev.slug === slugify(prev.title)
                            ? slugify(nextTitle)
                            : prev.slug,
                      }));
                    }}
                    required
                  />
                </Field>
              </div>
              <Field label="Project Date" hint="Public shows Month & Year">
                <TextInput
                  type="date"
                  value={form.projectDate}
                  onChange={(e) =>
                    setForm({ ...form, projectDate: e.target.value })
                  }
                  required
                />
              </Field>
            </div>

            <Field label="File Slug" hint="projects/<slug>.mdx">
              <TextInput
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="my-project"
                required
              />
            </Field>

            <Field label="Short Description">
              <TextInput
                value={form.shortDescription}
                onChange={(e) =>
                  setForm({ ...form, shortDescription: e.target.value })
                }
                required
              />
            </Field>

            <Field label="Full Description / Case Study">
              <TextArea
                rows={4}
                value={form.fullDescription}
                onChange={(e) =>
                  setForm({ ...form, fullDescription: e.target.value })
                }
              />
            </Field>

            <FileUploadField
              label="Cover Image"
              hint="Uploaded from device"
              accept="image/*"
              kind="image"
              currentUrl={clearCover ? null : editing?.coverUrl}
              onUploaded={(id) => {
                setCoverStorageId(id);
                setClearCover(false);
              }}
              onClear={() => {
                setCoverStorageId(undefined);
                setClearCover(true);
              }}
            />

            <MultiImageUploadField
              label="Project Screenshots / Gallery"
              hint="Select one or more images from device"
              images={galleryImages}
              onChange={setGalleryImages}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Live URL">
                <TextInput
                  type="url"
                  value={form.liveUrl}
                  onChange={(e) =>
                    setForm({ ...form, liveUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </Field>
              <Field label="Repository URL">
                <TextInput
                  type="url"
                  value={form.repoUrl}
                  onChange={(e) =>
                    setForm({ ...form, repoUrl: e.target.value })
                  }
                  placeholder="https://github.com/..."
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Status">
                <SelectInput
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as
                        | "Live"
                        | "In Progress"
                        | "Archived",
                    })
                  }
                >
                  <option value="Live">Live</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Archived">Archived</option>
                </SelectInput>
              </Field>
              <div className="flex items-end gap-5 pb-1.5">
                <ToggleSwitch
                  checked={form.featured}
                  onCheckedChange={(v) => setForm({ ...form, featured: v })}
                  label="Featured"
                />
                <ToggleSwitch
                  checked={form.published}
                  onCheckedChange={(v) => setForm({ ...form, published: v })}
                  label="Published"
                />
              </div>
            </div>

            <Field label="Tech Stack">
              <TagListInput
                tags={form.techStack}
                onChange={(techStack) => setForm({ ...form, techStack })}
              />
            </Field>

            <div className="flex justify-end gap-2 border-t border-[var(--ide-border)] pt-4">
              <GhostButton type="button" onClick={() => setOpen(false)}>
                Cancel
              </GhostButton>
              <PrimaryButton type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editing
                    ? "Update Project"
                    : "Create Project"}
              </PrimaryButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
