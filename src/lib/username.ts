/**
 * Username normalisation.
 *
 * Instagram handles are case-insensitive, may contain letters, numbers,
 * periods and underscores, and are at most 30 characters. Exports and pasted
 * text can contain bare handles, @handles, or full profile URLs, so all of
 * those forms are accepted and reduced to one comparison key.
 */

const MAX_LENGTH = 30;
const HANDLE_PATTERN = /^[a-z0-9._]+$/i;

/**
 * Path segments on instagram.com that are never usernames. Profile URLs may
 * also use the /_u/<handle> form in data exports.
 */
const RESERVED = new Set([
  "_u",
  "u",
  "p",
  "reel",
  "reels",
  "tv",
  "stories",
  "explore",
  "accounts",
  "direct",
  "about",
  "legal",
  "directory",
  "developer",
  "developers",
  "api",
  "graphql",
  "challenge",
  "emoji",
  "web",
  "session",
  "privacy",
  "terms",
  "help",
  "press",
  "blog",
  "careers",
  "cookies",
  "sitemap",
  "channel",
  "instagram",
  "www",
]);

export interface ParsedUsername {
  /** Lowercase comparison key. */
  key: string;
  /** Original casing, cleaned of @ and URL scaffolding. */
  display: string;
}

/**
 * Extract the handle portion of a profile URL. Returns null when the URL does
 * not look like a profile URL.
 */
export function extractHandleFromUrl(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== "instagram.com" && !host.endsWith(".instagram.com")) {
    return null;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  if (segments[0].toLowerCase() === "_u" || segments[0].toLowerCase() === "u") {
    segments.shift();
  }

  const candidate = segments[0] ?? "";
  let decoded: string;
  try {
    decoded = decodeURIComponent(candidate);
  } catch {
    decoded = candidate;
  }
  return decoded;
}

/**
 * Normalise any supported username representation into a comparison key and a
 * display value. Returns null for values that cannot be a valid handle.
 */
export function parseUsername(raw: string | null | undefined): ParsedUsername | null {
  if (!raw) return null;

  let value = raw.trim();
  if (!value) return null;

  // Strip common export/CSV decoration around a handle.
  value = value.replace(/^["'<]+|["'>]+$/g, "").trim();

  if (/instagram\.com/i.test(value) || /^https?:\/\//i.test(value)) {
    const handle = extractHandleFromUrl(value);
    if (!handle) return null;
    value = handle;
  } else {
    value = value.replace(/^@+/, "");
  }

  // A bare handle must be a single path segment.
  if (value.includes("/") || value.includes("?") || value.includes("#")) {
    return null;
  }

  value = value.trim();

  if (value.length === 0 || value.length > MAX_LENGTH) return null;
  if (!HANDLE_PATTERN.test(value)) return null;
  if (value.startsWith(".") || value.endsWith(".")) return null;
  if (/^\.+$/.test(value)) return null;

  const key = value.toLowerCase();
  if (RESERVED.has(key)) return null;

  return { key, display: value };
}

/** Convenience wrapper used by the engine. */
export function normalizeUsername(raw: string | null | undefined): string | null {
  return parseUsername(raw)?.key ?? null;
}

export function isValidUsername(raw: string): boolean {
  return parseUsername(raw) !== null;
}

/**
 * Parse a profile URL or bare handle supplied in the public profile field.
 * Returns the lowercase handle, or null when the input is not a profile.
 */
export function parseProfileInput(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  if (/instagram\.com/i.test(value) || /^https?:\/\//i.test(value)) {
    const handle = extractHandleFromUrl(value);
    if (!handle) return null;
    return parseUsername(handle)?.key ?? null;
  }

  return parseUsername(value)?.key ?? null;
}
