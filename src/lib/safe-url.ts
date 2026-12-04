const ALLOWED_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

/**
 * Validates and normalizes an external URL so only safe schemes
 * (`https:`, `http:`, `mailto:`) can be stored or rendered in `<a href>`.
 * Returns `undefined` for empty or unsafe inputs (e.g. `javascript:`, `data:`).
 */
export function sanitizeExternalUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}
