import { query } from "./_generated/server";
import { v } from "convex/values";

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

/**
 * Single reactive query that hydrates the entire public IDE portfolio.
 * Only returns published entries and resolves file storage IDs into URLs.
 */
export const getPublicPortfolio = query({
  args: {},
  handler: async (ctx) => {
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

    const experiences = (
      await ctx.db.query("experiences").withIndex("by_order").collect()
    ).filter((e) => e.published);

    const stackItems = (
      await ctx.db.query("stackItems").withIndex("by_order").collect()
    ).filter((s) => s.published);

    const rawProjects = (
      await ctx.db.query("projects").withIndex("by_order").collect()
    ).filter((p) => p.published);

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

    const rawCerts = (
      await ctx.db.query("certifications").withIndex("by_order").collect()
    ).filter((c) => c.published);

    const certifications = await Promise.all(
      rawCerts.map(async (c) => ({
        ...c,
        badgeUrl: c.badgeStorageId
          ? await ctx.storage.getUrl(c.badgeStorageId)
          : null,
      }))
    );

    const contact = await ctx.db.query("contact").first();

    return {
      about,
      experiences,
      stackItems,
      projects,
      certifications,
      contact: contact ?? null,
    };
  },
});

export const getProjectBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const project = await ctx.db
      .query("projects")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!project || !project.published) return null;
    const gallery = await Promise.all(
      (project.galleryStorageIds ?? []).map(async (storageId) => ({
        storageId,
        url: await ctx.storage.getUrl(storageId),
      }))
    );
    return {
      ...project,
      coverUrl: project.coverStorageId
        ? await ctx.storage.getUrl(project.coverStorageId)
        : null,
      gallery: gallery.filter(
        (item): item is { storageId: typeof item.storageId; url: string } =>
          item.url !== null
      ),
    };
  },
});
