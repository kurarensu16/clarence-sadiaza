import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    username: v.string(),
    role: v.literal("admin"),
    createdAt: v.number(),
  }).index("by_username", ["username"]),

  about: defineTable({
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
    highlights: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
      })
    ),
    updatedAt: v.number(),
  }),

  experiences: defineTable({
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
    order: v.number(),
    published: v.boolean(),
  }).index("by_order", ["order"]),

  stackItems: defineTable({
    name: v.string(),
    category: v.string(),
    proficiency: v.union(
      v.literal("Core"),
      v.literal("Proficient"),
      v.literal("Familiar")
    ),
    icon: v.optional(v.string()),
    order: v.number(),
    published: v.boolean(),
  })
    .index("by_order", ["order"])
    .index("by_category", ["category"]),

  projects: defineTable({
    title: v.string(),
    slug: v.string(),
    shortDescription: v.string(),
    fullDescription: v.string(),
    projectDate: v.optional(v.string()), // YYYY-MM-DD or YYYY-MM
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
    order: v.number(),
    published: v.boolean(),
  })
    .index("by_order", ["order"])
    .index("by_slug", ["slug"]),

  certifications: defineTable({
    title: v.string(),
    issuer: v.string(),
    issueDate: v.string(),
    expiryDate: v.optional(v.string()),
    credentialId: v.optional(v.string()),
    credentialUrl: v.optional(v.string()),
    badgeStorageId: v.optional(v.id("_storage")),
    order: v.number(),
    published: v.boolean(),
  }).index("by_order", ["order"]),

  contact: defineTable({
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
    updatedAt: v.number(),
  }),

  // Extra custom RAG notes managed in /admin (FAQs, architecture notes, preferences)
  knowledgeDocs: defineTable({
    title: v.string(),
    category: v.string(),
    content: v.string(),
    published: v.boolean(),
    updatedAt: v.number(),
  }).index("by_updated", ["updatedAt"]),

  // Indexed RAG chunks built automatically from published portfolio content + knowledgeDocs
  knowledgeChunks: defineTable({
    sourceType: v.union(
      v.literal("about"),
      v.literal("experience"),
      v.literal("stack"),
      v.literal("project"),
      v.literal("certification"),
      v.literal("contact"),
      v.literal("knowledgeDoc")
    ),
    sourceId: v.string(),
    fileRef: v.optional(v.string()),
    title: v.string(),
    content: v.string(),
    keywords: v.string(),
    updatedAt: v.number(),
  })
    .index("by_source", ["sourceId"])
    .searchIndex("search_content", {
      searchField: "content",
      filterFields: ["sourceType"],
    }),

  // Persistent per-IP (hashed) sliding-window rate limits for /api/chat
  chatRateLimits: defineTable({
    key: v.string(),
    timestamps: v.array(v.number()),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  // Cookie-free file & project view counters
  fileViews: defineTable({
    fileId: v.string(),
    views: v.number(),
    lastViewedAt: v.number(),
  }).index("by_file", ["fileId"]),

  // Privacy-friendly approximate city/region/country visit counters (no raw IPs)
  visitorLocations: defineTable({
    locationKey: v.string(),
    city: v.string(),
    region: v.string(),
    country: v.string(),
    visits: v.number(),
    lastVisitedAt: v.number(),
  }).index("by_location", ["locationKey"]),
});
