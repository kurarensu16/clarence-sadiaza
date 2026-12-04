import { createHash } from "crypto";
import { NextRequest } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";

const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_EVENTS_PER_WINDOW = 30;
const MAX_TRACKER_KEYS = 1000;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientIpHash(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const rawIp =
    forwarded?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  return createHash("sha256").update(rawIp).digest("hex").slice(0, 24);
}

function isRateLimited(ipHash: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > MAX_TRACKER_KEYS) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
    if (rateBuckets.size > MAX_TRACKER_KEYS) {
      rateBuckets.clear();
    }
  }

  const entry = rateBuckets.get(ipHash);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(ipHash, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  entry.count += 1;
  return entry.count > MAX_EVENTS_PER_WINDOW;
}

function decodeHeader(value: string | null): string | undefined {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value).trim() || undefined;
  } catch {
    return value.trim() || undefined;
  }
}

export async function POST(req: NextRequest) {
  // Same-origin guard
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return Response.json({ ok: false }, { status: 403 });
      }
    } catch {
      return Response.json({ ok: false }, { status: 403 });
    }
  }

  // Hashed-IP sliding window rate limit (never stores raw IPs)
  if (isRateLimited(getClientIpHash(req))) {
    return Response.json({ ok: true });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    return Response.json({ ok: true });
  }

  let body: { fileId?: string; includeLocation?: boolean } = {};
  try {
    body = (await req.json()) as { fileId?: string; includeLocation?: boolean };
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const fileId =
    typeof body.fileId === "string" && body.fileId.trim().length > 0
      ? body.fileId.trim().slice(0, 120)
      : undefined;

  let city: string | undefined;
  let region: string | undefined;
  let country: string | undefined;

  if (body.includeLocation) {
    const rawCity = decodeHeader(req.headers.get("x-vercel-ip-city"));
    const rawRegion = decodeHeader(
      req.headers.get("x-vercel-ip-country-region")
    );
    const rawCountry = decodeHeader(req.headers.get("x-vercel-ip-country"));

    if (rawCity || rawCountry) {
      city = rawCity ?? "Unknown";
      region = rawRegion ?? "";
      country = rawCountry ?? "Unknown";
    } else if (host?.startsWith("localhost") || host?.startsWith("127.0.0.1")) {
      city = "Localhost";
      region = "";
      country = "DEV";
    }
  }

  if (!fileId && !city && !country) {
    return Response.json({ ok: true });
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    await client.mutation(api.portfolio.recordVisitEvent, {
      fileId,
      city,
      region,
      country,
    });
  } catch {
    // Tracking must never break visitor UX
  }

  return Response.json({ ok: true });
}
