import { v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { requireAdmin } from "./users";

export type KnowledgeSourceType =
  | "about"
  | "experience"
  | "stack"
  | "project"
  | "certification"
  | "contact"
  | "knowledgeDoc";

interface DraftChunk {
  sourceType: KnowledgeSourceType;
  sourceId: string;
  fileRef?: string;
  title: string;
  content: string;
  keywords: string;
}

const MAX_CHUNK_CHARS = 950;
const CHUNK_OVERLAP = 120;

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "that",
  "this",
  "with",
  "from",
  "have",
  "has",
  "had",
  "what",
  "which",
  "who",
  "whom",
  "where",
  "when",
  "why",
  "how",
  "are",
  "was",
  "were",
  "been",
  "being",
  "does",
  "did",
  "can",
  "could",
  "would",
  "should",
  "will",
  "about",
  "into",
  "your",
  "his",
  "her",
  "their",
  "you",
  "tell",
  "give",
  "show",
  "list",
  "please",
  "more",
  "some",
  "any",
  "all",
]);

const INTENT_SYNONYMS: Array<{ triggers: string[]; boostTypes: KnowledgeSourceType[] }> = [
  {
    triggers: ["about", "bio", "who", "background", "summary", "introduce", "profile", "available", "availability", "location", "resume", "cv"],
    boostTypes: ["about", "contact"],
  },
  {
    triggers: ["experience", "work", "job", "jobs", "career", "role", "roles", "company", "companies", "employment", "history", "worked"],
    boostTypes: ["experience"],
  },
  {
    triggers: ["stack", "tech", "technology", "technologies", "skill", "skills", "language", "languages", "framework", "frameworks", "tools", "database", "frontend", "backend"],
    boostTypes: ["stack"],
  },
  {
    triggers: ["project", "projects", "built", "build", "portfolio", "app", "apps", "shipped", "recent", "latest", "featured", "repo", "github", "demo"],
    boostTypes: ["project"],
  },
  {
    triggers: ["cert", "certs", "certification", "certifications", "certificate", "credential", "credentials", "award", "license"],
    boostTypes: ["certification"],
  },
  {
    triggers: ["contact", "email", "reach", "hire", "hiring", "linkedin", "social", "socials", "timezone", "message"],
    boostTypes: ["contact", "about"],
  },
];

function splitIntoChunks(text: string): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= MAX_CHUNK_CHARS) return [clean];

  const paragraphs = clean.split(/\n\n+/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if ((current + "\n\n" + para).trim().length <= MAX_CHUNK_CHARS) {
      current = current ? `${current}\n\n${para}` : para;
    } else {
      if (current) chunks.push(current.trim());
      if (para.length <= MAX_CHUNK_CHARS) {
        const tail = current.slice(-CHUNK_OVERLAP).trim();
        current = tail ? `${tail}\n\n${para}` : para;
      } else {
        // Hard-slice very long paragraphs on sentence/space boundaries
        let offset = 0;
        while (offset < para.length) {
          const slice = para.slice(offset, offset + MAX_CHUNK_CHARS);
          chunks.push(slice.trim());
          offset += MAX_CHUNK_CHARS - CHUNK_OVERLAP;
        }
        current = "";
      }
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function formatMonthYear(value?: string): string {
  if (!value) return "Undated";
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value.trim());
  if (!match) return value;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[Number(match[2]) - 1] ?? match[2]} ${match[1]}`;
}

function normalizeSortDate(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
  return trimmed;
}

async function buildPublishedChunks(ctx: QueryCtx | MutationCtx): Promise<DraftChunk[]> {
  const chunks: DraftChunk[] = [];

  // 1. About
  const about = await ctx.db.query("about").first();
  if (about) {
    const highlightsText = about.highlights
      .map((h) => `${h.label}: ${h.value}`)
      .join(" | ");
    const fullText = [
      `About ${about.fullName} (${about.headline})`,
      `Location: ${about.location} | Availability: ${about.availabilityStatus}`,
      about.tagline ? `Tagline: ${about.tagline}` : "",
      highlightsText ? `Highlights: ${highlightsText}` : "",
      about.bio ? `Bio:\n${about.bio}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    for (const piece of splitIntoChunks(fullText)) {
      chunks.push({
        sourceType: "about",
        sourceId: "about:singleton",
        fileRef: "about.tsx",
        title: `About — ${about.fullName}`,
        content: piece,
        keywords: [
          "about", "bio", "profile", "availability", "resume",
          about.fullName, about.headline, about.location, about.availabilityStatus,
        ]
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  // 2. Experiences (published only)
  const experiences = (
    await ctx.db.query("experiences").withIndex("by_order").collect()
  ).filter((e) => e.published);

  for (const exp of experiences) {
    const period = `${exp.startDate} to ${exp.isCurrent ? "Present" : exp.endDate ?? ""}`;
    const fullText = [
      `Experience: ${exp.role} at ${exp.company}`,
      `Type: ${exp.employmentType} | Location: ${exp.location} | Period: ${period}`,
      exp.summary ? `Summary: ${exp.summary}` : "",
      exp.highlights.length > 0
        ? `Key Achievements:\n${exp.highlights.map((h) => `- ${h}`).join("\n")}`
        : "",
      exp.techStack.length > 0 ? `Technologies: ${exp.techStack.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    for (const piece of splitIntoChunks(fullText)) {
      chunks.push({
        sourceType: "experience",
        sourceId: `experience:${exp._id}`,
        fileRef: "experience.json",
        title: `${exp.role} @ ${exp.company}`,
        content: piece,
        keywords: [
          "experience", "work", "career", "role",
          exp.company, exp.role, exp.location, ...exp.techStack,
        ]
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  // 3. Stack (published only, grouped by category)
  const stackItems = (
    await ctx.db.query("stackItems").withIndex("by_order").collect()
  ).filter((s) => s.published);

  if (stackItems.length > 0) {
    const byCat = new Map<string, typeof stackItems>();
    for (const item of stackItems) {
      const list = byCat.get(item.category) ?? [];
      list.push(item);
      byCat.set(item.category, list);
    }

    const lines = ["Tech Stack & Skills:"];
    for (const [cat, items] of byCat.entries()) {
      lines.push(
        `- ${cat}: ${items.map((i) => `${i.name} (${i.proficiency})`).join(", ")}`
      );
    }

    chunks.push({
      sourceType: "stack",
      sourceId: "stack:all",
      fileRef: "stack.config.ts",
      title: "Tech Stack",
      content: lines.join("\n"),
      keywords: [
        "stack", "skills", "technologies", "languages", "frameworks", "tools",
        ...stackItems.map((i) => `${i.name} ${i.category}`),
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  // 4. Projects (published only, sorted recent -> previous)
  const projects = (
    await ctx.db.query("projects").withIndex("by_order").collect()
  )
    .filter((p) => p.published)
    .sort((a, b) => {
      const da = normalizeSortDate(a.projectDate);
      const db = normalizeSortDate(b.projectDate);
      if (da && db && da !== db) return db.localeCompare(da);
      if (da && !db) return -1;
      if (!da && db) return 1;
      return a.order - b.order;
    });

  if (projects.length > 0) {
    // Summary index chunk for "list recent projects" queries
    const summaryLines = [
      "Projects Overview (ordered most recent to oldest):",
      ...projects.map(
        (p, i) =>
          `${i + 1}. ${p.title} (${formatMonthYear(p.projectDate)}, ${p.status}${p.featured ? ", Featured" : ""}) — ${p.shortDescription} [Stack: ${p.techStack.join(", ")}]`
      ),
    ];
    chunks.push({
      sourceType: "project",
      sourceId: "projects:index",
      fileRef: "projects/index.tsx",
      title: "Projects Index",
      content: summaryLines.join("\n"),
      keywords: [
        "projects", "recent", "latest", "featured", "portfolio", "built",
        ...projects.map((p) => p.title),
      ]
        .join(" ")
        .toLowerCase(),
    });

    // Detailed per-project chunks
    for (const p of projects) {
      const fullText = [
        `Project: ${p.title}`,
        `Date: ${formatMonthYear(p.projectDate)} | Status: ${p.status}${p.featured ? " | Featured Project" : ""}`,
        `Summary: ${p.shortDescription}`,
        p.techStack.length > 0 ? `Tech Stack: ${p.techStack.join(", ")}` : "",
        p.liveUrl ? `Live URL: ${p.liveUrl}` : "",
        p.repoUrl ? `Repository: ${p.repoUrl}` : "",
        p.fullDescription ? `Details:\n${p.fullDescription}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      for (const piece of splitIntoChunks(fullText)) {
        chunks.push({
          sourceType: "project",
          sourceId: `project:${p._id}`,
          fileRef: `projects/${p.slug}.mdx`,
          title: p.title,
          content: piece,
          keywords: [
            "project", p.title, p.slug, p.status,
            formatMonthYear(p.projectDate), ...p.techStack,
          ]
            .join(" ")
            .toLowerCase(),
        });
      }
    }
  }

  // 5. Certifications (published only)
  const certs = (
    await ctx.db.query("certifications").withIndex("by_order").collect()
  ).filter((c) => c.published);

  if (certs.length > 0) {
    const lines = [
      "Certifications & Credentials:",
      ...certs.map(
        (c) =>
          `- ${c.title} by ${c.issuer} (Issued ${c.issueDate}${c.expiryDate ? `, Expires ${c.expiryDate}` : ""}${c.credentialId ? `, ID: ${c.credentialId}` : ""})`
      ),
    ];
    chunks.push({
      sourceType: "certification",
      sourceId: "certifications:all",
      fileRef: "certifications.md",
      title: "Certifications",
      content: lines.join("\n"),
      keywords: [
        "certifications", "certificates", "credentials",
        ...certs.map((c) => `${c.title} ${c.issuer}`),
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  // 6. Contact
  const contact = await ctx.db.query("contact").first();
  if (contact) {
    const socialsText = contact.socials
      .map((s) => `${s.label} (${s.handle}): ${s.url}`)
      .join("\n");
    const fullText = [
      `Contact Information:`,
      `Email: ${contact.email}`,
      contact.location ? `Location: ${contact.location}` : "",
      contact.timezone ? `Timezone: ${contact.timezone}` : "",
      contact.availabilityNote ? `Note: ${contact.availabilityNote}` : "",
      socialsText ? `Profiles:\n${socialsText}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    chunks.push({
      sourceType: "contact",
      sourceId: "contact:singleton",
      fileRef: "contact.ts",
      title: "Contact & Socials",
      content: fullText,
      keywords: [
        "contact", "email", "hire", "location", "timezone", "socials",
        contact.email, ...contact.socials.map((s) => s.label),
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  // 7. Extra Knowledge Docs (published only)
  const docs = (await ctx.db.query("knowledgeDocs").collect()).filter(
    (d) => d.published
  );

  for (const doc of docs) {
    const fullText = `${doc.title} (${doc.category})\n${doc.content}`;
    for (const piece of splitIntoChunks(fullText)) {
      chunks.push({
        sourceType: "knowledgeDoc",
        sourceId: `knowledgeDoc:${doc._id}`,
        title: doc.title,
        content: piece,
        keywords: `${doc.title} ${doc.category}`.toLowerCase(),
      });
    }
  }

  return chunks;
}

async function replaceAllChunks(ctx: MutationCtx) {
  const existing = await ctx.db.query("knowledgeChunks").collect();
  await Promise.all(existing.map((c) => ctx.db.delete(c._id)));

  const nextChunks = await buildPublishedChunks(ctx);
  const now = Date.now();
  await Promise.all(
    nextChunks.map((chunk) =>
      ctx.db.insert("knowledgeChunks", {
        ...chunk,
        updatedAt: now,
      })
    )
  );

  return { chunkCount: nextChunks.length, updatedAt: now };
}

export const rebuildAllInternal = internalMutation({
  args: {},
  handler: async (ctx) => {
    return await replaceAllChunks(ctx);
  },
});

export const rebuildIndex = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await replaceAllChunks(ctx);
  },
});

export const getIndexStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const chunks = await ctx.db.query("knowledgeChunks").collect();
    const byType: Record<string, number> = {};
    let lastUpdatedAt = 0;
    for (const c of chunks) {
      byType[c.sourceType] = (byType[c.sourceType] ?? 0) + 1;
      if (c.updatedAt > lastUpdatedAt) lastUpdatedAt = c.updatedAt;
    }
    return {
      totalChunks: chunks.length,
      lastUpdatedAt: lastUpdatedAt || null,
      byType,
    };
  },
});

function tokenize(queryText: string): string[] {
  return queryText
    .toLowerCase()
    .replace(/[^a-z0-9.+#-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

/**
 * Public RAG retrieval query combining Convex BM25 full-text search
 * with lexical keyword/intent scoring. Always falls back gracefully
 * if chunks haven't been manually rebuilt yet.
 */
export const retrieveContext = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const topK = Math.min(Math.max(args.limit ?? 6, 1), 10);
    const rawQuery = args.query.trim();

    // Always build lightweight identity pin from About + Contact
    const about = await ctx.db.query("about").first();
    const contact = await ctx.db.query("contact").first();
    const identityPin = about
      ? [
          `Name: ${about.fullName}`,
          `Headline: ${about.headline}`,
          `Location: ${about.location}`,
          `Availability: ${about.availabilityStatus}`,
          contact?.email ? `Email: ${contact.email}` : "",
        ]
          .filter(Boolean)
          .join(" | ")
      : "Portfolio owner: Clarence Sadiaza (Full-Stack Software Engineer).";

    const storedChunks = await ctx.db.query("knowledgeChunks").collect();
    const corpus: Array<{
      id: string;
      sourceType: KnowledgeSourceType;
      fileRef?: string;
      title: string;
      content: string;
      keywords: string;
    }> =
      storedChunks.length > 0
        ? storedChunks.map((c) => ({
            id: c._id,
            sourceType: c.sourceType,
            fileRef: c.fileRef,
            title: c.title,
            content: c.content,
            keywords: c.keywords,
          }))
        : (await buildPublishedChunks(ctx)).map((c, idx) => ({
            id: `live-${idx}`,
            sourceType: c.sourceType,
            fileRef: c.fileRef,
            title: c.title,
            content: c.content,
            keywords: c.keywords,
          }));

    if (corpus.length === 0) {
      return {
        identityPin,
        chunks: [],
        indexedCount: storedChunks.length,
      };
    }

    // 1. Run Convex native BM25 searchIndex when indexed chunks exist
    const bm25Ranks = new Map<string, number>();
    if (storedChunks.length > 0 && rawQuery.length >= 2) {
      const bm25Hits = await ctx.db
        .query("knowledgeChunks")
        .withSearchIndex("search_content", (q) => q.search("content", rawQuery))
        .take(10);
      bm25Hits.forEach((hit, idx) => {
        // Reciprocal rank score
        bm25Ranks.set(hit._id, 1 / (idx + 1));
      });
    }

    // 2. Lexical + intent-boost scoring across corpus
    const tokens = tokenize(rawQuery);
    const loweredQuery = rawQuery.toLowerCase();

    const boostedTypes = new Set<KnowledgeSourceType>();
    for (const rule of INTENT_SYNONYMS) {
      if (
        rule.triggers.some(
          (trigger) =>
            tokens.includes(trigger) || loweredQuery.includes(trigger)
        )
      ) {
        for (const t of rule.boostTypes) boostedTypes.add(t);
      }
    }

    const scored = corpus.map((chunk) => {
      let score = 0;
      const bm25 = bm25Ranks.get(chunk.id) ?? 0;
      score += bm25 * 6;

      const contentLower = chunk.content.toLowerCase();
      const titleLower = chunk.title.toLowerCase();

      for (const tok of tokens) {
        if (titleLower.includes(tok)) score += 3.5;
        if (chunk.keywords.includes(tok)) score += 2.2;
        if (contentLower.includes(tok)) score += 1.5;
      }

      if (boostedTypes.has(chunk.sourceType)) {
        score += 2.5;
      }

      // Slight tie-breaker preference for high-level overview chunks on general queries
      if (
        tokens.length <= 2 &&
        (chunk.sourceType === "about" || chunk.fileRef === "projects/index.tsx")
      ) {
        score += 0.4;
      }

      return { chunk, score };
    });

    scored.sort((a, b) => b.score - a.score);

    // If query matched nothing strongly, return core overview chunks so LLM still has grounded context
    const hasStrongMatch = scored[0] && scored[0].score > 0.5;
    const picked = (
      hasStrongMatch
        ? scored.filter((s) => s.score > 0).slice(0, topK)
        : scored
            .filter(
              (s) =>
                s.chunk.sourceType === "about" ||
                s.chunk.sourceType === "stack" ||
                s.chunk.fileRef === "projects/index.tsx" ||
                s.chunk.sourceType === "experience"
            )
            .slice(0, topK)
    ).map((s) => ({
      title: s.chunk.title,
      sourceType: s.chunk.sourceType,
      fileRef: s.chunk.fileRef ?? null,
      content: s.chunk.content,
      snippet:
        s.chunk.content.length > 180
          ? `${s.chunk.content.slice(0, 180).trim()}...`
          : s.chunk.content,
      score: Math.round(s.score * 100) / 100,
    }));

    return {
      identityPin,
      chunks: picked,
      indexedCount: storedChunks.length,
    };
  },
});

const BURST_WINDOW_MS = 10 * 60 * 1000;
const BURST_MAX_REQUESTS = 12;
const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const DAILY_MAX_REQUESTS = 40;

/**
 * Persistent sliding-window rate limiter for /api/chat.
 * Receives a SHA-256 hashed IP key so raw IPs are never stored.
 */
export const checkAndRecordChatRateLimit = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("chatRateLimits")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();

    const prev = existing?.timestamps ?? [];
    const lastDay = prev.filter((ts) => now - ts < DAILY_WINDOW_MS);
    const lastBurst = lastDay.filter((ts) => now - ts < BURST_WINDOW_MS);

    if (lastBurst.length >= BURST_MAX_REQUESTS) {
      if (existing) {
        await ctx.db.patch(existing._id, {
          timestamps: lastDay,
          updatedAt: now,
        });
      }
      return {
        ok: false as const,
        reason: "Too many messages in a short time. Please wait a few minutes.",
      };
    }

    if (lastDay.length >= DAILY_MAX_REQUESTS) {
      if (existing) {
        await ctx.db.patch(existing._id, {
          timestamps: lastDay,
          updatedAt: now,
        });
      }
      return {
        ok: false as const,
        reason: "Daily message limit reached. Please try again tomorrow.",
      };
    }

    const next = [...lastDay, now];
    if (existing) {
      await ctx.db.patch(existing._id, {
        timestamps: next,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("chatRateLimits", {
        key: args.key,
        timestamps: next,
        updatedAt: now,
      });
    }

    return { ok: true as const };
  },
});
