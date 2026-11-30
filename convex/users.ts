import { v } from "convex/values";
import { internalMutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";

/**
 * Single-admin account creation callback invoked by Convex Auth.
 * Once one admin exists, all further sign-ups are permanently rejected.
 */
export const createAdminUser = internalMutation({
  args: {
    method: v.any(),
  },
  handler: async (ctx, args): Promise<Id<"users">> => {
    const existingAdmin = await ctx.db.query("users").first();
    if (existingAdmin) {
      throw new Error("Admin account already exists. Registration is closed.");
    }

    const rawUsername =
      typeof args.method?.username === "string"
        ? args.method.username
        : "admin";

    const allowedUsername = process.env.ADMIN_USERNAME;
    if (
      allowedUsername &&
      rawUsername.toLowerCase() !== allowedUsername.toLowerCase()
    ) {
      throw new Error("This username is not authorized to initialize admin.");
    }

    return await ctx.db.insert("users", {
      username: rawUsername,
      role: "admin",
      createdAt: Date.now(),
    });
  },
});

/**
 * Checks whether an admin account has been initialized yet.
 * Safe public query so `/admin/login` can show one-time setup vs sign-in.
 */
export const hasAdmin = query({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("users").first();
    return existing !== null;
  },
});

/**
 * Returns the currently authenticated admin user, or null.
 */
export const currentAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId as Id<"users">);
    if (!user || user.role !== "admin") return null;
    return {
      _id: user._id,
      username: user.username,
      role: user.role,
    };
  },
});

/**
 * Server-side guard for all CMS admin queries and mutations.
 */
export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Unauthorized: please sign in as admin.");
  }
  const user = await ctx.db.get(userId as Id<"users">);
  if (!user || user.role !== "admin") {
    throw new Error("Forbidden: admin privileges required.");
  }
  return user;
}
