import { NextRequest } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";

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
