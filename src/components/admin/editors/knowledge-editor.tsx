"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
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
  ArrowsClockwise,
  Check,
  Database,
} from "@phosphor-icons/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { KnowledgeDocData } from "@/lib/portfolio-types";
import {
  Field,
  TextInput,
  TextArea,
  PrimaryButton,
  GhostButton,
  DangerButton,
  ToggleSwitch,
} from "../admin-primitives";

const DEFAULT_CATEGORIES = [
  "FAQ",
  "Architecture",
  "Background",
  "Preferences",
  "Notes",
];

const EMPTY_FORM = {
  title: "",
  category: "FAQ",
  content: "",
  published: true,
};

export function KnowledgeEditor({ items }: { items: KnowledgeDocData[] }) {
  const stats = useQuery(api.rag.getIndexStats);
  const rebuildIndex = useMutation(api.rag.rebuildIndex);
  const createDoc = useMutation(api.cms.createKnowledgeDoc);
  const updateDoc = useMutation(api.cms.updateKnowledgeDoc);
  const deleteDoc = useMutation(api.cms.deleteKnowledgeDoc);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"knowledgeDocs"> | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [rebuiltNotice, setRebuiltNotice] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (item: KnowledgeDocData) => {
    setEditingId(item._id as Id<"knowledgeDocs">);
    setForm({
      title: item.title,
      category: item.category,
      content: item.content,
      published: item.published,
    });
    setOpen(true);
  };

  const handleRebuild = async () => {
    setRebuilding(true);
    setRebuiltNotice(null);
    try {
      const res = await rebuildIndex({});
      setRebuiltNotice(`Indexed ${res.chunkCount} chunks`);
      setTimeout(() => setRebuiltNotice(null), 3000);
    } finally {
      setRebuilding(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category.trim() || "Notes",
        content: form.content.trim(),
        published: form.published,
      };
      if (editingId) {
        await updateDoc({ id: editingId, ...payload });
      } else {
        await createDoc(payload);
      }
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ide-border)] pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--ide-fg)]">
            Assistant Knowledge & RAG Index
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            All published portfolio sections auto-sync into RAG chunks. Add
            extra Q&amp;A or deep-dive notes here for the assistant.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <GhostButton
            type="button"
            disabled={rebuilding}
            onClick={handleRebuild}
          >
            <ArrowsClockwise
              size={14}
              className={rebuilding ? "animate-spin" : ""}
            />
            {rebuilding ? "Indexing..." : "Rebuild Index"}
          </GhostButton>
          <PrimaryButton type="button" onClick={openCreate}>
            <Plus size={14} /> Add Note
          </PrimaryButton>
        </div>
      </div>

      {/* RAG Index Status Card */}
      <div className="border border-[var(--ide-border-strong)] bg-[var(--ide-sidebar)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database size={17} className="text-[var(--ide-accent)]" />
            <span className="font-mono text-[13px] font-medium text-[var(--ide-fg)]">
              Convex RAG Index (BM25 Full-Text)
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[12px]">
            {rebuiltNotice && (
              <span className="inline-flex items-center gap-1 text-[var(--ide-green)]">
                <Check size={13} /> {rebuiltNotice}
              </span>
            )}
            <span className="tabular-nums text-[var(--ide-fg-muted)]">
              {stats ? `${stats.totalChunks} chunks indexed` : "Loading..."}
            </span>
          </div>
        </div>

        {stats && stats.totalChunks > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--ide-border)] pt-3 font-mono text-[11px]">
            {Object.entries(stats.byType).map(([type, count]) => (
              <span
                key={type}
                className="border border-[var(--ide-border)] bg-[var(--ide-editor)] px-2 py-0.5 tabular-nums text-[var(--ide-fg-muted)]"
              >
                {type}: {count}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Custom Knowledge Docs List */}
      <div className="flex flex-col gap-3">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-subtle)]">
          Extra Knowledge Documents ({items.length})
        </div>

        {items.length === 0 ? (
          <div className="border border-dashed border-[var(--ide-border-strong)] p-8 text-center font-mono text-[12px] text-[var(--ide-fg-subtle)]">
            No extra knowledge documents yet. Add recruiter FAQs, work
            preferences, or deep-dive project notes so the assistant can answer
            detailed questions.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-[var(--ide-border)] border border-[var(--ide-border)]">
            {items.map((doc) => (
              <div
                key={doc._id}
                className="flex flex-wrap items-center justify-between gap-4 bg-[var(--ide-editor)] px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-medium text-[var(--ide-fg)]">
                      {doc.title}
                    </span>
                    <span className="border border-[var(--ide-border)] bg-[var(--ide-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg-muted)]">
                      {doc.category}
                    </span>
                    {!doc.published && (
                      <span className="border border-[var(--ide-amber)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ide-amber)]">
                        Draft
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[13px] text-[var(--ide-fg-muted)]">
                    {doc.content}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <GhostButton type="button" onClick={() => openEdit(doc)}>
                    <PencilSimple size={13} /> Edit
                  </GhostButton>
                  <DangerButton
                    type="button"
                    onClick={() =>
                      deleteDoc({ id: doc._id as Id<"knowledgeDocs"> })
                    }
                  >
                    <Trash size={13} />
                  </DangerButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogBackdrop className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[88vh] w-[min(600px,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-[var(--ide-border-strong)] bg-[var(--ide-editor)] p-0">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-5 py-3">
            <DialogTitle className="font-mono text-[13px] font-medium text-[var(--ide-fg)]">
              {editingId ? "Edit Knowledge Note" : "Add Knowledge Note"}
            </DialogTitle>
            <DialogClose className="text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]">
              <X size={16} />
            </DialogClose>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Title">
                <TextInput
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Work preferences & remote setup"
                  required
                />
              </Field>
              <Field label="Category">
                <TextInput
                  list="knowledge-categories"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  required
                />
                <datalist id="knowledge-categories">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>

            <Field
              label="Content"
              hint="Indexed automatically for the AI assistant"
            >
              <TextArea
                rows={7}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Write clear factual details the assistant can cite when answering visitor questions..."
                required
              />
            </Field>

            <ToggleSwitch
              checked={form.published}
              onCheckedChange={(v) => setForm({ ...form, published: v })}
              label="Published (indexed in RAG)"
            />

            <div className="flex justify-end gap-2 border-t border-[var(--ide-border)] pt-4">
              <GhostButton type="button" onClick={() => setOpen(false)}>
                Cancel
              </GhostButton>
              <PrimaryButton type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Note" : "Save Note"}
              </PrimaryButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
