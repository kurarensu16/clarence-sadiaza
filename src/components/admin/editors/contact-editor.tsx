"use client";

import React, { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { Plus, Trash, Check } from "@phosphor-icons/react";
import { api } from "../../../../convex/_generated/api";
import type { ContactData } from "@/lib/portfolio-types";
import {
  Field,
  TextInput,
  TextArea,
  PrimaryButton,
  GhostButton,
} from "../admin-primitives";

export function ContactEditor({ data }: { data: ContactData | null }) {
  const upsertContact = useMutation(api.cms.upsertContact);

  const [email, setEmail] = useState(data?.email ?? "");
  const [location, setLocation] = useState(data?.location ?? "");
  const [timezone, setTimezone] = useState(data?.timezone ?? "");
  const [availabilityNote, setAvailabilityNote] = useState(
    data?.availabilityNote ?? ""
  );
  const [socials, setSocials] = useState<ContactData["socials"]>(
    data?.socials ?? []
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!data) return;
    setEmail(data.email);
    setLocation(data.location);
    setTimezone(data.timezone);
    setAvailabilityNote(data.availabilityNote);
    setSocials(data.socials);
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await upsertContact({
        email: email.trim(),
        location: location.trim(),
        timezone: timezone.trim(),
        availabilityNote: availabilityNote.trim(),
        socials: socials
          .filter((s) => s.label.trim() && s.url.trim())
          .map((s) => ({
            platform: s.platform.trim().toLowerCase() || "link",
            label: s.label.trim(),
            url: s.url.trim(),
            handle: s.handle.trim() || s.label.trim(),
          })),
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
            Contact & Social Links
          </h2>
          <p className="mt-0.5 font-mono text-[12px] text-[var(--ide-fg-muted)]">
            Powers contact.ts and quick links in the IDE status bar.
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
        <Field label="Public Email">
          <TextInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="hello@yourdomain.dev"
            required
          />
        </Field>
        <Field label="Location">
          <TextInput
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Philippines"
          />
        </Field>
      </div>

      <Field label="Timezone">
        <TextInput
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          placeholder="Asia/Manila (UTC+8)"
        />
      </Field>

      <Field label="Availability Note">
        <TextArea
          rows={3}
          value={availabilityNote}
          onChange={(e) => setAvailabilityNote(e.target.value)}
          placeholder="Open to full-time engineering roles and select technical collaborations."
        />
      </Field>

      <div className="flex flex-col gap-3 border-t border-[var(--ide-border)] pt-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
            Social & Profile Links
          </span>
          <GhostButton
            type="button"
            onClick={() =>
              setSocials([
                ...socials,
                { platform: "github", label: "", url: "", handle: "" },
              ])
            }
          >
            <Plus size={14} /> Add Link
          </GhostButton>
        </div>

        {socials.length === 0 ? (
          <p className="font-mono text-[12px] text-[var(--ide-fg-subtle)]">
            No social links yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {socials.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 border border-[var(--ide-border)] bg-[var(--ide-sidebar)] p-2.5 sm:grid-cols-[110px_1fr_1fr_1.4fr_auto]"
              >
                <TextInput
                  placeholder="github"
                  value={row.platform}
                  onChange={(e) => {
                    const next = [...socials];
                    next[idx] = { ...next[idx], platform: e.target.value };
                    setSocials(next);
                  }}
                />
                <TextInput
                  placeholder="Label (GitHub)"
                  value={row.label}
                  onChange={(e) => {
                    const next = [...socials];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSocials(next);
                  }}
                />
                <TextInput
                  placeholder="@handle"
                  value={row.handle}
                  onChange={(e) => {
                    const next = [...socials];
                    next[idx] = { ...next[idx], handle: e.target.value };
                    setSocials(next);
                  }}
                />
                <TextInput
                  type="url"
                  placeholder="https://..."
                  value={row.url}
                  onChange={(e) => {
                    const next = [...socials];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setSocials(next);
                  }}
                />
                <GhostButton
                  type="button"
                  onClick={() => setSocials(socials.filter((_, i) => i !== idx))}
                  className="h-9 px-2 text-[var(--ide-red)]"
                  aria-label="Remove social link"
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
