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
  ArrowUp,
  ArrowDown,
  X,
} from "@phosphor-icons/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { ExperienceData } from "@/lib/portfolio-types";
import {
  Field,
  TextInput,
  TextArea,
  PrimaryButton,
  GhostButton,
  DangerButton,
  ToggleSwitch,
  TagListInput,
} from "../admin-primitives";

const EMPTY_FORM = {
  company: "",
  role: "",
  employmentType: "Full-time",
  location: "Remote",
  startDate: "",
  endDate: "",
  isCurrent: false,
  summary: "",
  highlightsText: "",
  techStack: [] as string[],
  published: true,
};

export function ExperienceEditor({ items }: { items: ExperienceData[] }) {
  const createExp = useMutation(api.cms.createExperience);
  const updateExp = useMutation(api.cms.updateExperience);
  const deleteExp = useMutation(api.cms.deleteExperience);
  const reorderExp = useMutation(api.cms.reorderExperiences);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"experiences"> | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (item: ExperienceData) => {
    setEditingId(item._id as Id<"experiences">);
    setForm({
      company: item.company,
      role: item.role,
      employmentType: item.employmentType,
      location: item.location,
      startDate: item.startDate,
      endDate: item.endDate ?? "",
      isCurrent: item.isCurrent,
      summary: item.summary,
      highlightsText: item.highlights.join("\n"),
      techStack: item.techStack,
      published: item.published,
    });
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        company: form.company.trim(),
        role: form.role.trim(),
        employmentType: form.employmentType.trim(),
        location: form.location.trim(),
        startDate: form.startDate.trim(),
        endDate: form.isCurrent ? undefined : form.endDate.trim() || undefined,
        isCurrent: form.isCurrent,
        summary: form.summary.trim(),
        highlights: form.highlightsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        techStack: form.techStack,
        published: form.published,
      };
      if (editingId) {
        await updateExp({ id: editingId, ...payload });
      } else {
        await createExp(payload);
      }
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const move = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await reorderExp({
      orderedIds: next.map((i) => i._id as Id<"experiences">),
    });
  };

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between border-b border-[var(--ide-border)] pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--ide-fg)]">
            Experience
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            Powers experience.json. Order top-to-bottom as shown on the site.
          </p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          <Plus size={14} /> Add Role
        </PrimaryButton>
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-[var(--ide-border-strong)] p-8 text-center font-mono text-[12px] text-[var(--ide-fg-subtle)]">
          No experience entries yet. Click &ldquo;Add Role&rdquo; to create one.
        </div>
      ) : (
        <div className="flex flex-col border border-[var(--ide-border)] divide-y divide-[var(--ide-border)]">
          {items.map((item, idx) => (
            <div
              key={item._id}
              className="flex flex-wrap items-center justify-between gap-4 bg-[var(--ide-editor)] px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-medium text-[var(--ide-fg)]">
                    {item.role}
                  </span>
                  <span className="font-mono text-[12px] text-[var(--ide-fg-muted)]">
                    @ {item.company}
                  </span>
                  {!item.published && (
                    <span className="border border-[var(--ide-amber)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ide-amber)]">
                      Draft
                    </span>
                  )}
                </div>
                <div className="mt-1 font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)]">
                  {item.startDate} — {item.isCurrent ? "Present" : item.endDate || "—"} ·{" "}
                  {item.location} · {item.employmentType}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <GhostButton
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="px-2"
                  aria-label="Move up"
                >
                  <ArrowUp size={13} />
                </GhostButton>
                <GhostButton
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => move(idx, 1)}
                  className="px-2"
                  aria-label="Move down"
                >
                  <ArrowDown size={13} />
                </GhostButton>
                <GhostButton type="button" onClick={() => openEdit(item)}>
                  <PencilSimple size={13} /> Edit
                </GhostButton>
                <DangerButton
                  type="button"
                  onClick={() =>
                    deleteExp({ id: item._id as Id<"experiences"> })
                  }
                  aria-label="Delete"
                >
                  <Trash size={13} />
                </DangerButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogBackdrop className="fixed inset-0 z-50 bg-[var(--ui-overlay)]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[88vh] w-[min(640px,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] p-0">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-5 py-3">
            <DialogTitle className="font-mono text-[13px] font-medium text-[var(--ide-fg)]">
              {editingId ? "Edit Experience" : "Add Experience"}
            </DialogTitle>
            <DialogClose className="text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]">
              <X size={16} />
            </DialogClose>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Role / Title">
                <TextInput
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  required
                />
              </Field>
              <Field label="Company">
                <TextInput
                  value={form.company}
                  onChange={(e) =>
                    setForm({ ...form, company: e.target.value })
                  }
                  required
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Employment Type">
                <TextInput
                  value={form.employmentType}
                  onChange={(e) =>
                    setForm({ ...form, employmentType: e.target.value })
                  }
                  placeholder="Full-time / Contract / Internship"
                />
              </Field>
              <Field label="Location">
                <TextInput
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="Remote / Manila"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Start Date" hint="e.g. 2024-01 or Jan 2024">
                <TextInput
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="End Date">
                <TextInput
                  value={form.endDate}
                  disabled={form.isCurrent}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                  placeholder={form.isCurrent ? "Present" : "2025-08"}
                />
              </Field>
            </div>

            <div className="flex flex-wrap gap-6">
              <ToggleSwitch
                checked={form.isCurrent}
                onCheckedChange={(v) => setForm({ ...form, isCurrent: v })}
                label="Current role"
              />
              <ToggleSwitch
                checked={form.published}
                onCheckedChange={(v) => setForm({ ...form, published: v })}
                label="Published"
              />
            </div>

            <Field label="Summary">
              <TextArea
                rows={2}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
              />
            </Field>

            <Field label="Key Highlights" hint="One bullet point per line">
              <TextArea
                rows={4}
                value={form.highlightsText}
                onChange={(e) =>
                  setForm({ ...form, highlightsText: e.target.value })
                }
                placeholder={"Shipped ...\nReduced latency by ..."}
              />
            </Field>

            <Field label="Tech Stack">
              <TagListInput
                tags={form.techStack}
                onChange={(techStack) => setForm({ ...form, techStack })}
                placeholder="TypeScript, Next.js..."
              />
            </Field>

            <div className="flex justify-end gap-2 border-t border-[var(--ide-border)] pt-4">
              <GhostButton type="button" onClick={() => setOpen(false)}>
                Cancel
              </GhostButton>
              <PrimaryButton type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Role" : "Create Role"}
              </PrimaryButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
