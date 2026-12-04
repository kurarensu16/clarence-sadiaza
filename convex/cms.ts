import { mutation, query, type MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { requireAdmin } from "./users";

async function scheduleRagSync(ctx: MutationCtx) {
  await ctx.scheduler.runAfter(0, internal.rag.rebuildAllInternal, {});
}

function normalizeSortDate(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
  return trimmed;
}

function sortProjectsByDateDesc<
  T extends { projectDate?: string; order: number },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const da = normalizeSortDate(a.projectDate);
    const db = normalizeSortDate(b.projectDate);
    if (da && db && da !== db) {
      return db.localeCompare(da);
    }
    if (da && !db) return -1;
    if (!da && db) return 1;
    return a.order - b.order;
  });
}

// ---------------------------------------------------------------------------
// Admin Overview & Full Data Queries (includes drafts)
// ---------------------------------------------------------------------------

export const getAdminDashboard = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const aboutDoc = await ctx.db.query("about").first();
    const about = aboutDoc
      ? {
          ...aboutDoc,
          avatarUrl: aboutDoc.avatarStorageId
            ? await ctx.storage.getUrl(aboutDoc.avatarStorageId)
            : null,
          resumeUrl: aboutDoc.resumeStorageId
            ? await ctx.storage.getUrl(aboutDoc.resumeStorageId)
            : null,
        }
      : null;

    const experiences = await ctx.db
      .query("experiences")
      .withIndex("by_order")
      .collect();

    const stackItems = await ctx.db
      .query("stackItems")
      .withIndex("by_order")
      .collect();

    const rawProjects = await ctx.db
      .query("projects")
      .withIndex("by_order")
      .collect();
    const projects = sortProjectsByDateDesc(
      await Promise.all(
        rawProjects.map(async (p) => {
          const coverUrl = p.coverStorageId
            ? await ctx.storage.getUrl(p.coverStorageId)
            : null;
          const gallery = await Promise.all(
            (p.galleryStorageIds ?? []).map(async (storageId) => ({
              storageId,
              url: await ctx.storage.getUrl(storageId),
            }))
          );
          return {
            ...p,
            coverUrl,
            gallery: gallery.filter(
              (item): item is { storageId: typeof item.storageId; url: string } =>
                item.url !== null
            ),
          };
        })
      )
    );

    const rawCerts = await ctx.db
      .query("certifications")
      .withIndex("by_order")
      .collect();
    const certifications = await Promise.all(
      rawCerts.map(async (c) => ({
        ...c,
        badgeUrl: c.badgeStorageId
          ? await ctx.storage.getUrl(c.badgeStorageId)
          : null,
      }))
    );

    const contact = await ctx.db.query("contact").first();

    const knowledgeDocs = (
      await ctx.db.query("knowledgeDocs").withIndex("by_updated").collect()
    ).reverse();

    const fileViews = (await ctx.db.query("fileViews").collect()).sort(
      (a, b) => b.views - a.views
    );

    const visitorLocations = (
      await ctx.db.query("visitorLocations").collect()
    ).sort((a, b) => b.visits - a.visits);

    return {
      about,
      experiences,
      stackItems,
      projects,
      certifications,
      contact: contact ?? null,
      knowledgeDocs,
      fileViews,
      visitorLocations,
    };
  },
});

export const resetAnalytics = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [views, locs] = await Promise.all([
      ctx.db.query("fileViews").collect(),
      ctx.db.query("visitorLocations").collect(),
    ]);
    await Promise.all([
      ...views.map((v) => ctx.db.delete(v._id)),
      ...locs.map((l) => ctx.db.delete(l._id)),
    ]);
    return { cleared: true };
  },
});

// ---------------------------------------------------------------------------
// File Storage Upload URL Generator
// ---------------------------------------------------------------------------

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const deleteStorageFile = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.storage.delete(args.storageId);
  },
});

// ---------------------------------------------------------------------------
// About (Singleton)
// ---------------------------------------------------------------------------

export const upsertAbout = mutation({
  args: {
    fullName: v.string(),
    handle: v.string(),
    headline: v.string(),
    tagline: v.string(),
    bio: v.string(),
    location: v.string(),
    availabilityStatus: v.string(),
    availabilityState: v.union(
      v.literal("available"),
      v.literal("open"),
      v.literal("busy")
    ),
    avatarStorageId: v.optional(v.id("_storage")),
    resumeStorageId: v.optional(v.id("_storage")),
    clearAvatar: v.optional(v.boolean()),
    clearResume: v.optional(v.boolean()),
    highlights: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("about").first();

    const avatarStorageId = args.clearAvatar
      ? undefined
      : args.avatarStorageId ?? existing?.avatarStorageId;
    const resumeStorageId = args.clearResume
      ? undefined
      : args.resumeStorageId ?? existing?.resumeStorageId;

    const payload = {
      fullName: args.fullName,
      handle: args.handle,
      headline: args.headline,
      tagline: args.tagline,
      bio: args.bio,
      location: args.location,
      availabilityStatus: args.availabilityStatus,
      availabilityState: args.availabilityState,
      avatarStorageId,
      resumeStorageId,
      highlights: args.highlights,
      updatedAt: Date.now(),
    };

    const id = existing
      ? (await ctx.db.patch(existing._id, payload), existing._id)
      : await ctx.db.insert("about", payload);
    await scheduleRagSync(ctx);
    return id;
  },
});

// ---------------------------------------------------------------------------
// Experience CRUD & Reorder
// ---------------------------------------------------------------------------

export const createExperience = mutation({
  args: {
    company: v.string(),
    role: v.string(),
    employmentType: v.string(),
    location: v.string(),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    isCurrent: v.boolean(),
    summary: v.string(),
    highlights: v.array(v.string()),
    techStack: v.array(v.string()),
    published: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("experiences").collect();
    const maxOrder = existing.reduce((m, item) => Math.max(m, item.order), -1);
    const id = await ctx.db.insert("experiences", {
      ...args,
      order: maxOrder + 1,
    });
    await scheduleRagSync(ctx);
    return id;
  },
});

export const updateExperience = mutation({
  args: {
    id: v.id("experiences"),
    company: v.string(),
    role: v.string(),
    employmentType: v.string(),
    location: v.string(),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    isCurrent: v.boolean(),
    summary: v.string(),
    highlights: v.array(v.string()),
    techStack: v.array(v.string()),
    published: v.boolean(),
  },
  handler: async (ctx, { id, ...fields }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, fields);
    await scheduleRagSync(ctx);
  },
});

export const deleteExperience = mutation({
  args: { id: v.id("experiences") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    await scheduleRagSync(ctx);
  },
});

export const reorderExperiences = mutation({
  args: { orderedIds: v.array(v.id("experiences")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await Promise.all(
      args.orderedIds.map((id, index) => ctx.db.patch(id, { order: index }))
    );
  },
});

// ---------------------------------------------------------------------------
// Stack CRUD & Reorder
// ---------------------------------------------------------------------------

export const createStackItem = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    proficiency: v.union(
      v.literal("Core"),
      v.literal("Proficient"),
      v.literal("Familiar")
    ),
    icon: v.optional(v.string()),
    published: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("stackItems").collect();
    const maxOrder = existing.reduce((m, item) => Math.max(m, item.order), -1);
    const id = await ctx.db.insert("stackItems", {
      ...args,
      order: maxOrder + 1,
    });
    await scheduleRagSync(ctx);
    return id;
  },
});

export const updateStackItem = mutation({
  args: {
    id: v.id("stackItems"),
    name: v.string(),
    category: v.string(),
    proficiency: v.union(
      v.literal("Core"),
      v.literal("Proficient"),
      v.literal("Familiar")
    ),
    icon: v.optional(v.string()),
    published: v.boolean(),
  },
  handler: async (ctx, { id, ...fields }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, fields);
    await scheduleRagSync(ctx);
  },
});

export const deleteStackItem = mutation({
  args: { id: v.id("stackItems") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    await scheduleRagSync(ctx);
  },
});

export const reorderStackItems = mutation({
  args: { orderedIds: v.array(v.id("stackItems")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await Promise.all(
      args.orderedIds.map((id, index) => ctx.db.patch(id, { order: index }))
    );
  },
});

// ---------------------------------------------------------------------------
// Projects CRUD
// ---------------------------------------------------------------------------

const SAFE_URL_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

function sanitizeOptionalUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (!SAFE_URL_PROTOCOLS.has(parsed.protocol)) {
      throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
    }
    return parsed.toString();
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Unsupported URL")) {
      throw err;
    }
    throw new Error(`Invalid URL: "${trimmed}" (must start with https:// or http://)`);
  }
}

export const createProject = mutation({
  args: {
    title: v.string(),
    slug: v.string(),
    shortDescription: v.string(),
    fullDescription: v.string(),
    projectDate: v.optional(v.string()),
    coverStorageId: v.optional(v.id("_storage")),
    galleryStorageIds: v.optional(v.array(v.id("_storage"))),
    techStack: v.array(v.string()),
    liveUrl: v.optional(v.string()),
    repoUrl: v.optional(v.string()),
    status: v.union(
      v.literal("Live"),
      v.literal("In Progress"),
      v.literal("Archived")
    ),
    featured: v.boolean(),
    published: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("projects").collect();
    const maxOrder = existing.reduce((m, item) => Math.max(m, item.order), -1);
    const id = await ctx.db.insert("projects", {
      ...args,
      liveUrl: sanitizeOptionalUrl(args.liveUrl),
      repoUrl: sanitizeOptionalUrl(args.repoUrl),
      order: maxOrder + 1,
    });
    await scheduleRagSync(ctx);
    return id;
  },
});

export const updateProject = mutation({
  args: {
    id: v.id("projects"),
    title: v.string(),
    slug: v.string(),
    shortDescription: v.string(),
    fullDescription: v.string(),
    projectDate: v.optional(v.string()),
    coverStorageId: v.optional(v.id("_storage")),
    clearCover: v.optional(v.boolean()),
    galleryStorageIds: v.optional(v.array(v.id("_storage"))),
    techStack: v.array(v.string()),
    liveUrl: v.optional(v.string()),
    repoUrl: v.optional(v.string()),
    status: v.union(
      v.literal("Live"),
      v.literal("In Progress"),
      v.literal("Archived")
    ),
    featured: v.boolean(),
    published: v.boolean(),
  },
  handler: async (
    ctx,
    { id, clearCover, coverStorageId, galleryStorageIds, ...fields }
  ) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Project not found");

    const nextCover = clearCover
      ? undefined
      : coverStorageId ?? existing.coverStorageId;

    await ctx.db.patch(id, {
      ...fields,
      liveUrl: sanitizeOptionalUrl(fields.liveUrl),
      repoUrl: sanitizeOptionalUrl(fields.repoUrl),
      coverStorageId: nextCover,
      galleryStorageIds:
        galleryStorageIds !== undefined
          ? galleryStorageIds
          : existing.galleryStorageIds,
    });
    await scheduleRagSync(ctx);
  },
});

export const deleteProject = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    await scheduleRagSync(ctx);
  },
});

export const reorderProjects = mutation({
  args: { orderedIds: v.array(v.id("projects")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await Promise.all(
      args.orderedIds.map((id, index) => ctx.db.patch(id, { order: index }))
    );
  },
});

// ---------------------------------------------------------------------------
// Certifications CRUD & Reorder
// ---------------------------------------------------------------------------

export const createCertification = mutation({
  args: {
    title: v.string(),
    issuer: v.string(),
    issueDate: v.string(),
    expiryDate: v.optional(v.string()),
    credentialId: v.optional(v.string()),
    credentialUrl: v.optional(v.string()),
    badgeStorageId: v.optional(v.id("_storage")),
    published: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("certifications").collect();
    const maxOrder = existing.reduce((m, item) => Math.max(m, item.order), -1);
    const id = await ctx.db.insert("certifications", {
      ...args,
      credentialUrl: sanitizeOptionalUrl(args.credentialUrl),
      order: maxOrder + 1,
    });
    await scheduleRagSync(ctx);
    return id;
  },
});

export const updateCertification = mutation({
  args: {
    id: v.id("certifications"),
    title: v.string(),
    issuer: v.string(),
    issueDate: v.string(),
    expiryDate: v.optional(v.string()),
    credentialId: v.optional(v.string()),
    credentialUrl: v.optional(v.string()),
    badgeStorageId: v.optional(v.id("_storage")),
    clearBadge: v.optional(v.boolean()),
    published: v.boolean(),
  },
  handler: async (ctx, { id, clearBadge, badgeStorageId, ...fields }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Certification not found");

    const nextBadge = clearBadge
      ? undefined
      : badgeStorageId ?? existing.badgeStorageId;

    await ctx.db.patch(id, {
      ...fields,
      credentialUrl: sanitizeOptionalUrl(fields.credentialUrl),
      badgeStorageId: nextBadge,
    });
    await scheduleRagSync(ctx);
  },
});

export const deleteCertification = mutation({
  args: { id: v.id("certifications") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    await scheduleRagSync(ctx);
  },
});

export const reorderCertifications = mutation({
  args: { orderedIds: v.array(v.id("certifications")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await Promise.all(
      args.orderedIds.map((id, index) => ctx.db.patch(id, { order: index }))
    );
  },
});

// ---------------------------------------------------------------------------
// Contact (Singleton)
// ---------------------------------------------------------------------------

export const upsertContact = mutation({
  args: {
    email: v.string(),
    location: v.string(),
    timezone: v.string(),
    availabilityNote: v.string(),
    socials: v.array(
      v.object({
        platform: v.string(),
        label: v.string(),
        url: v.string(),
        handle: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("contact").first();
    const sanitizedSocials = args.socials.map((s) => ({
      ...s,
      url: sanitizeOptionalUrl(s.url) ?? "",
    }));
    const payload = {
      ...args,
      socials: sanitizedSocials,
      updatedAt: Date.now(),
    };
    const id = existing
      ? (await ctx.db.patch(existing._id, payload), existing._id)
      : await ctx.db.insert("contact", payload);
    await scheduleRagSync(ctx);
    return id;
  },
});

// ---------------------------------------------------------------------------
// Knowledge Docs (Extra RAG Context)
// ---------------------------------------------------------------------------

export const createKnowledgeDoc = mutation({
  args: {
    title: v.string(),
    category: v.string(),
    content: v.string(),
    published: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const id = await ctx.db.insert("knowledgeDocs", {
      ...args,
      updatedAt: Date.now(),
    });
    await scheduleRagSync(ctx);
    return id;
  },
});

export const updateKnowledgeDoc = mutation({
  args: {
    id: v.id("knowledgeDocs"),
    title: v.string(),
    category: v.string(),
    content: v.string(),
    published: v.boolean(),
  },
  handler: async (ctx, { id, ...fields }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    await scheduleRagSync(ctx);
  },
});

export const deleteKnowledgeDoc = mutation({
  args: { id: v.id("knowledgeDocs") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    await scheduleRagSync(ctx);
  },
});

// ---------------------------------------------------------------------------
// Optional Starter Seed (Admin-Only, Idempotent)
// ---------------------------------------------------------------------------

export const seedStarterContent = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const existingAbout = await ctx.db.query("about").first();
    if (!existingAbout) {
      await ctx.db.insert("about", {
        fullName: "Clarence Sadiaza",
        handle: "clarence-sadiaza",
        headline: "Full-Stack Software Engineer",
        tagline:
          "Building fast web applications, clean systems, and developer tools.",
        bio: "I design and ship full-stack software with a focus on TypeScript, React, Next.js, and real-time backends. I care about clear architecture, dependable interfaces, and software that feels crisp to use.",
        location: "Philippines (UTC+8)",
        availabilityStatus: "Available for work",
        availabilityState: "available",
        highlights: [
          { label: "Focus", value: "Full-Stack Web & Systems" },
          { label: "Primary Stack", value: "TypeScript, Next.js, Convex" },
          { label: "Timezone", value: "UTC+8" },
        ],
        updatedAt: Date.now(),
      });
    }

    const existingExp = await ctx.db.query("experiences").first();
    if (!existingExp) {
      await ctx.db.insert("experiences", {
        company: "Your Current Company",
        role: "Software Engineer",
        employmentType: "Full-time",
        location: "Remote",
        startDate: "2024-01",
        isCurrent: true,
        summary:
          "Led development of customer-facing web applications and internal tooling.",
        highlights: [
          "Architected full-stack TypeScript features end-to-end with real-time state sync.",
          "Reduced page load times and improved core interface responsiveness.",
          "Collaborated across product and engineering to ship reliable releases.",
        ],
        techStack: ["TypeScript", "Next.js", "React", "Convex", "Tailwind CSS"],
        order: 0,
        published: true,
      });
    }

    const existingStack = await ctx.db.query("stackItems").first();
    if (!existingStack) {
      const defaults: Array<{
        name: string;
        category: string;
        proficiency: "Core" | "Proficient" | "Familiar";
        icon: string;
      }> = [
        { name: "TypeScript", category: "Languages", proficiency: "Core", icon: "typescript" },
        { name: "Next.js", category: "Frontend", proficiency: "Core", icon: "nextjs" },
        { name: "React", category: "Frontend", proficiency: "Core", icon: "react" },
        { name: "Tailwind CSS", category: "Frontend", proficiency: "Core", icon: "tailwind" },
        { name: "Convex", category: "Backend", proficiency: "Core", icon: "convex" },
        { name: "Node.js", category: "Backend", proficiency: "Proficient", icon: "nodejs" },
        { name: "PostgreSQL", category: "Database", proficiency: "Proficient", icon: "postgresql" },
        { name: "Git & GitHub", category: "Tools & Infra", proficiency: "Core", icon: "git" },
        { name: "Vercel", category: "Tools & Infra", proficiency: "Core", icon: "vercel" },
      ];
      await Promise.all(
        defaults.map((item, index) =>
          ctx.db.insert("stackItems", {
            ...item,
            order: index,
            published: true,
          })
        )
      );
    }

    const existingProjects = await ctx.db.query("projects").first();
    if (!existingProjects) {
      await ctx.db.insert("projects", {
        title: "IDE Portfolio & Personal CMS",
        slug: "ide-portfolio-cms",
        shortDescription:
          "Developer portfolio styled as a working IDE with a real-time Convex CMS.",
        fullDescription:
          "Built with Next.js App Router, Convex, UI SDK behavioral primitives, and Phosphor Icons. Includes a resizable workspace, multi-tab navigation, Preview/Code toggle, command palette, interactive terminal, and a single-admin CMS dashboard.",
        projectDate: "2026-11-18",
        techStack: ["Next.js", "TypeScript", "Convex", "UI SDK", "Tailwind CSS"],
        liveUrl: "https://example.com",
        repoUrl: "https://github.com/clarence-sadiaza",
        status: "Live",
        featured: true,
        order: 0,
        published: true,
      });
    }

    const existingCerts = await ctx.db.query("certifications").first();
    if (!existingCerts) {
      await ctx.db.insert("certifications", {
        title: "Sample Certification",
        issuer: "Issuing Organization",
        issueDate: "2025-06",
        credentialId: "CERT-0001",
        credentialUrl: "https://example.com",
        order: 0,
        published: true,
      });
    }

    const existingContact = await ctx.db.query("contact").first();
    if (!existingContact) {
      await ctx.db.insert("contact", {
        email: "hello@clarencesadiaza.dev",
        location: "Philippines",
        timezone: "Asia/Manila (UTC+8)",
        availabilityNote:
          "Open to full-time engineering roles and select contract projects.",
        socials: [
          {
            platform: "github",
            label: "GitHub",
            url: "https://github.com/clarence-sadiaza",
            handle: "@clarence-sadiaza",
          },
          {
            platform: "linkedin",
            label: "LinkedIn",
            url: "https://linkedin.com/in/clarence-sadiaza",
            handle: "in/clarence-sadiaza",
          },
        ],
        updatedAt: Date.now(),
      });
    }

    await scheduleRagSync(ctx);
    return { seeded: true };
  },
});
