import type { Photo } from "./types";

/**
 * Photo helpers shared by the public renderer, the dashboard, and the
 * server actions. Keep this file free of Node APIs so client components can
 * import it.
 */

const BLOB_HOSTS = [".public.blob.vercel-storage.com", ".blob.vercel-storage.com"];

/** Only images produced by our own uploader may be rendered. */
export function isAllowedPhotoUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  if (url.startsWith("/api/uploads/")) {
    return /^\/api\/uploads\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(url);
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    return BLOB_HOSTS.some((host) => parsed.hostname.endsWith(host));
  } catch {
    return false;
  }
}

/** Convert legacy `string[]` galleries and malformed entries into Photo[]. */
export function normalisePhotos(raw: unknown): Photo[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((entry): Photo[] => {
    if (typeof entry === "string") {
      return entry.trim() ? [{ url: entry.trim(), alt: "" }] : [];
    }
    if (!entry || typeof entry !== "object") return [];

    const candidate = entry as Partial<Photo>;
    if (typeof candidate.url !== "string" || !candidate.url.trim()) return [];

    const caption =
      typeof candidate.caption === "string" && candidate.caption.trim()
        ? candidate.caption.trim().slice(0, 200)
        : undefined;

    return [
      {
        url: candidate.url.trim(),
        alt: typeof candidate.alt === "string" ? candidate.alt.trim().slice(0, 160) : "",
        caption,
      },
    ];
  });
}

/** A usable alt string even when the editor left the field empty. */
export function photoAlt(photo: Photo, fallback: string): string {
  return photo.alt.trim() || fallback;
}
