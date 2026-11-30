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
import type { CertificationData } from "@/lib/portfolio-types";
import {
  Field,
  TextInput,
  PrimaryButton,
  GhostButton,
  DangerButton,
  ToggleSwitch,
  FileUploadField,
} from "../admin-primitives";

const EMPTY_FORM = {
  title: "",
  issuer: "",
  issueDate: "",
  expiryDate: "",
  credentialId: "",
  credentialUrl: "",
  published: true,
};

export function CertificationsEditor({ items }: { items: CertificationData[] }) {
  const createCert = useMutation(api.cms.createCertification);
  const updateCert = useMutation(api.cms.updateCertification);
  const deleteCert = useMutation(api.cms.deleteCertification);
  const reorderCerts = useMutation(api.cms.reorderCertifications);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CertificationData | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [badgeStorageId, setBadgeStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [clearBadge, setClearBadge] = useState(false);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setBadgeStorageId(undefined);
    setClearBadge(false);
    setOpen(true);
  };

  const openEdit = (item: CertificationData) => {
    setEditing(item);
    setForm({
      title: item.title,
      issuer: item.issuer,
      issueDate: item.issueDate,
      expiryDate: item.expiryDate ?? "",
      credentialId: item.credentialId ?? "",
      credentialUrl: item.credentialUrl ?? "",
      published: item.published,
    });
    setBadgeStorageId(undefined);
    setClearBadge(false);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const base = {
        title: form.title.trim(),
        issuer: form.issuer.trim(),
        issueDate: form.issueDate.trim(),
        expiryDate: form.expiryDate.trim() || undefined,
        credentialId: form.credentialId.trim() || undefined,
        credentialUrl: form.credentialUrl.trim() || undefined,
        published: form.published,
      };
      if (editing) {
        await updateCert({
          id: editing._id as Id<"certifications">,
          ...base,
          badgeStorageId,
          clearBadge,
        });
      } else {
        await createCert({
          ...base,
          badgeStorageId,
        });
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
    await reorderCerts({
      orderedIds: next.map((i) => i._id as Id<"certifications">),
    });
  };

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between border-b border-[var(--ide-border)] pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--ide-fg)]">
            Certifications
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            Powers certifications.md. Include credential links and badges.
          </p>
        </div>
        <PrimaryButton type="button" onClick={openCreate}>
          <Plus size={14} /> Add Certification
        </PrimaryButton>
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-[var(--ide-border-strong)] p-8 text-center font-mono text-[12px] text-[var(--ide-fg-subtle)]">
          No certifications yet.
        </div>
      ) : (
        <div className="flex flex-col border border-[var(--ide-border)] divide-y divide-[var(--ide-border)]">
          {items.map((item, idx) => (
            <div
              key={item._id}
              className="flex flex-wrap items-center justify-between gap-4 bg-[var(--ide-editor)] px-4 py-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {item.badgeUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.badgeUrl}
                    alt={item.title}
                    className="h-10 w-10 shrink-0 border border-[var(--ide-border)] object-cover"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-medium text-[var(--ide-fg)]">
                      {item.title}
                    </span>
                    {!item.published && (
                      <span className="border border-[var(--ide-amber)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ide-amber)]">
                        Draft
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)]">
                    {item.issuer} · Issued {item.issueDate}
                    {item.credentialId ? ` · ID ${item.credentialId}` : ""}
                  </div>
                </div>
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
                    deleteCert({ id: item._id as Id<"certifications"> })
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
              {editing ? "Edit Certification" : "Add Certification"}
            </DialogTitle>
            <DialogClose className="text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]">
              <X size={16} />
            </DialogClose>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
            <Field label="Certification Title">
              <TextInput
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </Field>

            <Field label="Issuer">
              <TextInput
                value={form.issuer}
                onChange={(e) => setForm({ ...form, issuer: e.target.value })}
                placeholder="AWS, Google Cloud, Meta..."
                required
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Issue Date" hint="e.g. 2025-06">
                <TextInput
                  value={form.issueDate}
                  onChange={(e) =>
                    setForm({ ...form, issueDate: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Expiry Date" hint="Optional">
                <TextInput
                  value={form.expiryDate}
                  onChange={(e) =>
                    setForm({ ...form, expiryDate: e.target.value })
                  }
                  placeholder="No expiration"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Credential ID" hint="Optional">
                <TextInput
                  value={form.credentialId}
                  onChange={(e) =>
                    setForm({ ...form, credentialId: e.target.value })
                  }
                />
              </Field>
              <Field label="Verification URL" hint="Optional">
                <TextInput
                  type="url"
                  value={form.credentialUrl}
                  onChange={(e) =>
                    setForm({ ...form, credentialUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </Field>
            </div>

            <FileUploadField
              label="Badge / Certificate Image"
              accept="image/*"
              kind="image"
              currentUrl={clearBadge ? null : editing?.badgeUrl}
              onUploaded={(id) => {
                setBadgeStorageId(id);
                setClearBadge(false);
              }}
              onClear={() => {
                setBadgeStorageId(undefined);
                setClearBadge(true);
              }}
            />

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
                {saving
                  ? "Saving..."
                  : editing
                    ? "Update Certification"
                    : "Create Certification"}
              </PrimaryButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
