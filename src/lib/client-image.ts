/**
 * Browser-side image preparation for dashboard uploads.
 *
 * Phone photos are routinely 4–8 MB. Uploading them untouched makes the
 * public gallery slow for visitors on mobile data, so we downscale to a
 * sensible web size before the request leaves the computer. The server still
 * validates the bytes independently — this is a performance step, not a
 * security boundary.
 */

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_EDGE = 2000;
const QUALITY = 0.86;
const SKIP_BELOW_BYTES = 1.5 * 1024 * 1024;

function renameToWebp(name: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "photo";
  return `${base}.webp`;
}

export async function prepareImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (typeof document === "undefined" || typeof createImageBitmap !== "function") {
    return file;
  }

  // Already a modern, reasonably sized format: leave it alone.
  if (
    (file.type === "image/webp" || file.type === "image/avif") &&
    file.size <= SKIP_BELOW_BYTES
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }

    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", QUALITY);
    });

    if (!blob) return file;

    // Do not replace a small original with a larger re-encode.
    if (blob.size >= file.size && file.size <= MAX_UPLOAD_BYTES) return file;

    return new File([blob], renameToWebp(file.name), {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } catch {
    // HEIC or an unsupported codec: send the original and let the server
    // return a clear error if it cannot accept it.
    return file;
  }
}

type UploadResponse = { url?: string; error?: string };

/** Compress, upload, and return the stored URL. Throws a readable message. */
export async function uploadImage(file: File): Promise<string> {
  const prepared = await prepareImageForUpload(file);

  if (prepared.size > MAX_UPLOAD_BYTES) {
    throw new Error("That photo is larger than 8 MB even after resizing. Try a smaller copy.");
  }

  const body = new FormData();
  body.append("file", prepared);

  let response: Response;
  try {
    response = await fetch("/api/admin/upload", { method: "POST", body });
  } catch {
    throw new Error("Could not reach the upload service. Check your connection and try again.");
  }

  let payload: UploadResponse = {};
  try {
    payload = (await response.json()) as UploadResponse;
  } catch {
    // Leave the payload empty and use the status below.
  }

  if (!response.ok || !payload.url) {
    throw new Error(payload.error || "The photo could not be uploaded. Try again.");
  }

  return payload.url;
}
