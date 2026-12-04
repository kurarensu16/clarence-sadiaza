"use client";

import React, { useEffect, useRef, useState } from "react";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  UploadSimple,
  Trash,
  FilePdf,
  Image as ImageIcon,
  Plus,
  X,
  ArrowLeft,
  ArrowRight,
} from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="font-mono text-[12px] uppercase tracking-wider text-[var(--ide-fg-muted)]">
          {label}
        </label>
        {hint && (
          <span className="font-mono text-[12px] text-[var(--ide-fg-subtle)]">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`h-10 w-full border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] px-3 text-[14px] text-[var(--ide-fg)] placeholder:text-[var(--ide-fg-subtle)] focus:border-[var(--ide-accent)] focus:outline-none ${props.className ?? ""}`}
    />
  );
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>
) {
  return (
    <textarea
      {...props}
      className={`w-full border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] p-3 text-[14px] leading-relaxed text-[var(--ide-fg)] placeholder:text-[var(--ide-fg-subtle)] focus:border-[var(--ide-accent)] focus:outline-none ${props.className ?? ""}`}
    />
  );
}

export function SelectInput(
  props: React.SelectHTMLAttributes<HTMLSelectElement>
) {
  return (
    <select
      {...props}
      className={`h-10 w-full border border-[var(--ide-border-strong)] bg-[var(--ide-chrome)] px-3 text-[14px] text-[var(--ide-fg)] focus:border-[var(--ide-accent)] focus:outline-none ${props.className ?? ""}`}
    />
  );
}

export function PrimaryButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex h-9 items-center justify-center gap-1.5 border border-[var(--ide-accent)] bg-[var(--ide-accent)] px-3.5 font-mono text-[13px] font-medium text-[var(--ide-accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex h-9 items-center justify-center gap-1.5 border border-[var(--ide-border-strong)] bg-[var(--ide-surface)] px-3 font-mono text-[13px] text-[var(--ide-fg-muted)] transition-colors hover:border-[var(--ide-accent)] hover:bg-[var(--ide-surface-hover)] hover:text-[var(--ide-fg)] disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function DangerButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex h-9 items-center justify-center gap-1.5 border border-[var(--ide-border-strong)] bg-transparent px-3 font-mono text-[13px] text-[var(--ide-red)] transition-colors hover:border-[var(--ide-red)] hover:bg-[color-mix(in_srgb,var(--ide-red)_12%,transparent)] disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function ToggleSwitch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center border transition-colors ${
          checked
            ? "border-[var(--ide-accent)] bg-[var(--ide-accent)]"
            : "border-[var(--ide-border-strong)] bg-[var(--ide-chrome)]"
        }`}
      >
        <SwitchThumb
          className={`block h-3.5 w-3.5 transition-transform ${
            checked
              ? "translate-x-4 bg-[var(--ide-accent-fg)]"
              : "translate-x-0.5 bg-[var(--ide-fg-muted)]"
          }`}
        />
      </Switch>
      <span className="font-mono text-[12px] text-[var(--ide-fg-muted)]">
        {label}
      </span>
    </label>
  );
}

export function TagListInput({
  tags,
  onChange,
  placeholder = "Add tag and press Enter...",
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const addTag = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      onChange([...tags, clean]);
    }
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1.5">
        <TextInput
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
        />
        <GhostButton type="button" onClick={addTag} className="h-9 shrink-0">
          <Plus size={14} />
          Add
        </GhostButton>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 border border-[var(--ide-border)] bg-[var(--ide-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ide-fg)]"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(tags.filter((t) => t !== tag))}
                className="text-[var(--ide-fg-subtle)] hover:text-[var(--ide-red)]"
                aria-label={`Remove ${tag}`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function FileUploadField({
  label,
  hint,
  accept,
  currentUrl,
  kind,
  onUploaded,
  onClear,
}: {
  label: string;
  hint?: string;
  accept: string;
  currentUrl?: string | null;
  kind: "image" | "pdf";
  onUploaded: (storageId: Id<"_storage">) => void;
  onClear: () => void;
}) {
  const generateUploadUrl = useMutation(api.cms.generateUploadUrl);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLocalPreview(null);
  }, [currentUrl]);

  const previewUrl = localPreview ?? currentUrl;

  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const MAX_PDF_BYTES = 10 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
  ]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (kind === "image") {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setError("Unsupported image format. Use PNG, JPG, WebP, or GIF.");
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError("Image exceeds 5 MB limit.");
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
    } else if (kind === "pdf") {
      if (file.type !== "application/pdf") {
        setError("Only PDF files are allowed.");
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        setError("PDF exceeds 10 MB limit.");
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
    }

    setUploading(true);
    try {
      const uploadUrl = await generateUploadUrl({});
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!res.ok) throw new Error("Upload failed");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      if (kind === "image") {
        setLocalPreview(URL.createObjectURL(file));
      } else {
        setLocalPreview("uploaded");
      }
      onUploaded(storageId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-3 border border-[var(--ide-border)] bg-[var(--ide-chrome)] p-2.5">
        {previewUrl ? (
          kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={label}
              className="h-12 w-16 shrink-0 border border-[var(--ide-border)] object-cover"
            />
          ) : (
            <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--ide-border)] bg-[var(--ide-surface)] text-[var(--ide-accent)]">
              <FilePdf size={20} />
            </div>
          )
        ) : (
          <div className="inline-flex h-12 w-16 shrink-0 items-center justify-center border border-dashed border-[var(--ide-border-strong)] text-[var(--ide-fg-subtle)]">
            {kind === "image" ? <ImageIcon size={18} /> : <FilePdf size={18} />}
          </div>
        )}

        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFile}
            className="hidden"
          />
          <GhostButton
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <UploadSimple size={14} />
            {uploading
              ? "Uploading..."
              : previewUrl
                ? "Replace from device"
                : "Upload from device"}
          </GhostButton>
          {previewUrl && (
            <DangerButton
              type="button"
              onClick={() => {
                setLocalPreview(null);
                onClear();
              }}
            >
              <Trash size={14} />
              Remove
            </DangerButton>
          )}
          {error && (
            <span className="font-mono text-[11px] text-[var(--ide-red)]">
              {error}
            </span>
          )}
        </div>
      </div>
    </Field>
  );
}

export interface UploadedImageItem {
  storageId: Id<"_storage">;
  url: string;
}

export function MultiImageUploadField({
  label,
  hint,
  images,
  onChange,
}: {
  label: string;
  hint?: string;
  images: UploadedImageItem[];
  onChange: (next: UploadedImageItem[]) => void;
}) {
  const generateUploadUrl = useMutation(api.cms.generateUploadUrl);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
  ]);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setError(`"${file.name}" is not a supported image (PNG, JPG, WebP, GIF).`);
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB limit.`);
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
    }

    setUploading(true);
    try {
      const added: UploadedImageItem[] = [];
      for (const file of files) {
        const uploadUrl = await generateUploadUrl({});
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": file.type || "image/png" },
          body: file,
        });
        if (!res.ok) throw new Error(`Failed to upload ${file.name}`);
        const { storageId } = (await res.json()) as {
          storageId: Id<"_storage">;
        };
        added.push({
          storageId,
          url: URL.createObjectURL(file),
        });
      }
      onChange([...images, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  return (
    <Field label={label} hint={hint}>
      <div className="flex flex-col gap-3 border border-[var(--ide-border)] bg-[var(--ide-chrome)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
          />
          <GhostButton
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <UploadSimple size={14} />
            {uploading ? "Uploading images..." : "Add images from device"}
          </GhostButton>
          <span className="font-mono text-[11px] tabular-nums text-[var(--ide-fg-subtle)]">
            {images.length} image{images.length === 1 ? "" : "s"}
          </span>
        </div>

        {error && (
          <span className="font-mono text-[11px] text-[var(--ide-red)]">
            {error}
          </span>
        )}

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {images.map((img, idx) => (
              <div
                key={`${img.storageId}-${idx}`}
                className="group relative border border-[var(--ide-border)] bg-[var(--ide-sidebar)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={`Screenshot ${idx + 1}`}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex items-center justify-between border-t border-[var(--ide-border)] bg-[var(--ide-surface)] px-1.5 py-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      className="p-0.5 text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)] disabled:opacity-30"
                      aria-label="Move image left"
                    >
                      <ArrowLeft size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => move(idx, 1)}
                      className="p-0.5 text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)] disabled:opacity-30"
                      aria-label="Move image right"
                    >
                      <ArrowRight size={12} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange(images.filter((_, i) => i !== idx))
                    }
                    className="p-0.5 text-[var(--ide-fg-subtle)] hover:text-[var(--ide-red)]"
                    aria-label="Remove image"
                  >
                    <Trash size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Field>
  );
}
