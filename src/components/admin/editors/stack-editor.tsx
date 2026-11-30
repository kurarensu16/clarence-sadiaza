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
import type { StackItemData } from "@/lib/portfolio-types";
import {
  STACK_ICON_OPTIONS,
  StackIcon,
  inferStackIconId,
} from "@/components/ide/stack-icons";
import {
  Field,
  TextInput,
  SelectInput,
  PrimaryButton,
  GhostButton,
  DangerButton,
  ToggleSwitch,
} from "../admin-primitives";

const DEFAULT_CATEGORIES = [
  "Languages",
  "Frontend",
  "Backend",
  "Database",
  "Tools & Infra",
  "AI Tools",
  "Dev Tools",
];

const EMPTY_FORM = {
  name: "",
  category: "Frontend",
  proficiency: "Core" as "Core" | "Proficient" | "Familiar",
  icon: "",
  published: true,
};

export function StackEditor({ items }: { items: StackItemData[] }) {
  const createItem = useMutation(api.cms.createStackItem);
  const updateItem = useMutation(api.cms.updateStackItem);
  const deleteItem = useMutation(api.cms.deleteStackItem);
  const reorderItems = useMutation(api.cms.reorderStackItems);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"stackItems"> | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (item: StackItemData) => {
    setEditingId(item._id as Id<"stackItems">);
    setForm({
      name: item.name,
      category: item.category,
      proficiency: item.proficiency,
      icon: item.icon ?? "",
      published: item.published,
    });
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim() || "Other",
        proficiency: form.proficiency,
        icon: form.icon.trim() || undefined,
        published: form.published,
      };
      if (editingId) {
        await updateItem({ id: editingId, ...payload });
      } else {
        await createItem(payload);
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
    await reorderItems({
      orderedIds: next.map((i) => i._id as Id<"stackItems">),
    });
  };

  const effectiveIconPreview = inferStackIconId(form.name, form.icon);

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between border-b border-[var(--ide-border)] pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--ide-fg)]">
            Tech Stack
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            Powers stack.config.ts. Icons auto-detect from name or can be picked
            manually.
          </p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          <Plus size={14} /> Add Technology
        </PrimaryButton>
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-[var(--ide-border-strong)] p-8 text-center font-mono text-[12px] text-[var(--ide-fg-subtle)]">
          No stack items yet.
        </div>
      ) : (
        <div className="flex flex-col border border-[var(--ide-border)] divide-y divide-[var(--ide-border)]">
          {items.map((item, idx) => (
            <div
              key={item._id}
              className="flex flex-wrap items-center justify-between gap-3 bg-[var(--ide-editor)] px-4 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                  <StackIcon name={item.name} icon={item.icon} size={15} />
                </span>
                <span className="text-[13px] font-medium text-[var(--ide-fg)]">
                  {item.name}
                </span>
                <span className="border border-[var(--ide-border)] bg-[var(--ide-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg-muted)]">
                  {item.category}
                </span>
                <span className="font-mono text-[11px] text-[var(--ide-fg-subtle)]">
                  {item.proficiency}
                </span>
                {!item.published && (
                  <span className="border border-[var(--ide-amber)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ide-amber)]">
                    Draft
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <GhostButton
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="px-2"
                >
                  <ArrowUp size={13} />
                </GhostButton>
                <GhostButton
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => move(idx, 1)}
                  className="px-2"
                >
                  <ArrowDown size={13} />
                </GhostButton>
                <GhostButton type="button" onClick={() => openEdit(item)}>
                  <PencilSimple size={13} /> Edit
                </GhostButton>
                <DangerButton
                  type="button"
                  onClick={() =>
                    deleteItem({ id: item._id as Id<"stackItems"> })
                  }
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
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[88vh] w-[min(560px,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] p-0">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-5 py-3">
            <DialogTitle className="font-mono text-[13px] font-medium text-[var(--ide-fg)]">
              {editingId ? "Edit Technology" : "Add Technology"}
            </DialogTitle>
            <DialogClose className="text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]">
              <X size={16} />
            </DialogClose>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
            <Field label="Name">
              <TextInput
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="TypeScript, Next.js, Convex..."
                required
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Category" hint="Pick or type custom">
                <TextInput
                  list="stack-categories"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  required
                />
                <datalist id="stack-categories">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>

              <Field label="Proficiency">
                <SelectInput
                  value={form.proficiency}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      proficiency: e.target.value as
                        | "Core"
                        | "Proficient"
                        | "Familiar",
                    })
                  }
                >
                  <option value="Core">Core</option>
                  <option value="Proficient">Proficient</option>
                  <option value="Familiar">Familiar</option>
                </SelectInput>
              </Field>
            </div>

            <Field
              label="Icon"
              hint={
                form.icon
                  ? `Selected: ${form.icon}`
                  : `Auto-detected: ${effectiveIconPreview}`
              }
            >
              <div className="flex flex-col gap-2 border border-[var(--ide-border)] bg-[var(--ide-chrome)] p-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-[12px] text-[var(--ide-fg)]">
                    <span className="inline-flex h-7 w-7 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-sidebar)]">
                      <StackIcon
                        name={form.name}
                        icon={form.icon || undefined}
                        size={16}
                      />
                    </span>
                    <span>
                      {form.icon ? form.icon : `Auto (${effectiveIconPreview})`}
                    </span>
                  </div>
                  {form.icon && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, icon: "" })}
                      className="font-mono text-[11px] text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
                    >
                      Reset to Auto
                    </button>
                  )}
                </div>

                <div className="grid max-h-40 grid-cols-4 gap-1.5 overflow-y-auto border-t border-[var(--ide-border)] pt-2 sm:grid-cols-6">
                  {STACK_ICON_OPTIONS.map((opt) => {
                    const selected = form.icon === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setForm({ ...form, icon: opt.id })}
                        title={opt.label}
                        className={`flex flex-col items-center justify-center gap-1 border px-1.5 py-2 text-center transition-colors ${
                          selected
                            ? "border-[var(--ide-accent)] bg-[var(--ide-accent-subtle)] text-[var(--ide-fg)]"
                            : "border-[var(--ide-border)] bg-[var(--ide-sidebar)] text-[var(--ide-fg-muted)] hover:border-[var(--ide-border-strong)] hover:text-[var(--ide-fg)]"
                        }`}
                      >
                        <StackIcon name={opt.label} icon={opt.id} size={15} />
                        <span className="w-full truncate font-mono text-[9px]">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Field>

            <ToggleSwitch
              checked={form.published}
              onCheckedChange={(v) => setForm({ ...form, published: v })}
              label="Published"
            />

            <div className="flex justify-end gap-2 border-t border-[var(--ide-border)] pt-4">
              <GhostButton type="button" onClick={() => setOpen(false)}>
                Cancel
              </GhostButton>
              <PrimaryButton type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update" : "Create"}
              </PrimaryButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
