"use client";

import React, { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { Plus, Trash, Check } from "@phosphor-icons/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { AboutData } from "@/lib/portfolio-types";
import {
  Field,
  TextInput,
  TextArea,
  SelectInput,
  PrimaryButton,
  GhostButton,
  FileUploadField,
} from "../admin-primitives";

export function AboutEditor({ data }: { data: AboutData | null }) {
  const upsertAbout = useMutation(api.cms.upsertAbout);

  const [fullName, setFullName] = useState(data?.fullName ?? "Clarence Sadiaza");
  const [handle, setHandle] = useState(data?.handle ?? "clarence-sadiaza");
  const [headline, setHeadline] = useState(
    data?.headline ?? "Full-Stack Software Engineer"
  );
  const [tagline, setTagline] = useState(data?.tagline ?? "");
  const [bio, setBio] = useState(data?.bio ?? "");
  const [location, setLocation] = useState(data?.location ?? "");
  const [availabilityStatus, setAvailabilityStatus] = useState(
    data?.availabilityStatus ?? "Available for work"
  );
  const [availabilityState, setAvailabilityState] = useState<
    "available" | "open" | "busy"
  >(data?.availabilityState ?? "available");
  const [highlights, setHighlights] = useState<
    Array<{ label: string; value: string }>
  >(data?.highlights ?? []);

  const [avatarStorageId, setAvatarStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [clearAvatar, setClearAvatar] = useState(false);
  const [resumeStorageId, setResumeStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [clearResume, setClearResume] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!data) return;
    setFullName(data.fullName);
    setHandle(data.handle);
    setHeadline(data.headline);
    setTagline(data.tagline);
    setBio(data.bio);
    setLocation(data.location);
    setAvailabilityStatus(data.availabilityStatus);
    setAvailabilityState(data.availabilityState);
    setHighlights(data.highlights);
    setAvatarStorageId(undefined);
    setClearAvatar(false);
    setResumeStorageId(undefined);
    setClearResume(false);
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await upsertAbout({
        fullName: fullName.trim(),
        handle: handle.trim() || "portfolio",
        headline: headline.trim(),
        tagline: tagline.trim(),
        bio: bio.trim(),
        location: location.trim(),
        availabilityStatus: availabilityStatus.trim(),
        availabilityState,
        avatarStorageId,
        clearAvatar,
        resumeStorageId,
        clearResume,
        highlights: highlights.filter((h) => h.label.trim() && h.value.trim()),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between border-b border-[var(--ide-border)] pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--ide-fg)]">
            About & Profile
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            Powers about.tsx, workspace header, status bar, and resume download.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[var(--ide-green)]">
              <Check size={14} /> Saved
            </span>
          )}
          <PrimaryButton type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </PrimaryButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full Name">
          <TextInput
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </Field>
        <Field label="Workspace Handle" hint="Shown in titlebar & explorer">
          <TextInput
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="clarence-sadiaza"
            required
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Headline / Role">
          <TextInput
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            required
          />
        </Field>
        <Field label="Location">
          <TextInput
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Manila, Philippines"
          />
        </Field>
      </div>

      <Field label="One-line Tagline">
        <TextInput
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="Building fast web applications and clean systems."
        />
      </Field>

      <Field label="Bio" hint="Separate paragraphs with a blank line">
        <TextArea
          rows={5}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Availability Label" hint="Shown in status bar">
          <TextInput
            value={availabilityStatus}
            onChange={(e) => setAvailabilityStatus(e.target.value)}
            placeholder="Available for work"
          />
        </Field>
        <Field label="Availability Indicator">
          <SelectInput
            value={availabilityState}
            onChange={(e) =>
              setAvailabilityState(
                e.target.value as "available" | "open" | "busy"
              )
            }
          >
            <option value="available">Available (Green)</option>
            <option value="open">Open to select roles (Amber)</option>
            <option value="busy">Unavailable / Busy (Muted)</option>
          </SelectInput>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FileUploadField
          label="Avatar Photo"
          accept="image/*"
          kind="image"
          currentUrl={clearAvatar ? null : data?.avatarUrl}
          onUploaded={(id) => {
            setAvatarStorageId(id);
            setClearAvatar(false);
          }}
          onClear={() => {
            setAvatarStorageId(undefined);
            setClearAvatar(true);
          }}
        />
        <FileUploadField
          label="Resume PDF"
          accept="application/pdf"
          kind="pdf"
          currentUrl={clearResume ? null : data?.resumeUrl}
          onUploaded={(id) => {
            setResumeStorageId(id);
            setClearResume(false);
          }}
          onClear={() => {
            setResumeStorageId(undefined);
            setClearResume(true);
          }}
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--ide-border)] pt-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
            Key Metadata / Highlights
          </span>
          <GhostButton
            type="button"
            onClick={() =>
              setHighlights([...highlights, { label: "", value: "" }])
            }
          >
            <Plus size={14} /> Add Row
          </GhostButton>
        </div>

        {highlights.length === 0 ? (
          <p className="font-mono text-[12px] text-[var(--ide-fg-subtle)]">
            No metadata rows yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {highlights.map((row, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
                <TextInput
                  placeholder="Label (e.g. Focus)"
                  value={row.label}
                  onChange={(e) => {
                    const next = [...highlights];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setHighlights(next);
                  }}
                />
                <TextInput
                  placeholder="Value (e.g. Full-Stack Systems)"
                  value={row.value}
                  onChange={(e) => {
                    const next = [...highlights];
                    next[idx] = { ...next[idx], value: e.target.value };
                    setHighlights(next);
                  }}
                />
                <GhostButton
                  type="button"
                  onClick={() =>
                    setHighlights(highlights.filter((_, i) => i !== idx))
                  }
                  className="h-9 px-2 text-[var(--ide-red)]"
                  aria-label="Remove row"
                >
                  <Trash size={14} />
                </GhostButton>
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
