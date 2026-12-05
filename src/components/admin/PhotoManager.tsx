"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Images,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { Photo } from "@/lib/content/types";
import { uploadImage } from "@/lib/client-image";

type ManagedPhoto = Photo & { key: string };

let photoCounter = 0;

function withKey(photo: Photo): ManagedPhoto {
  photoCounter += 1;
  return {
    url: photo.url,
    alt: photo.alt ?? "",
    caption: photo.caption ?? "",
    key: `photo-${Date.now()}-${photoCounter}`,
  };
}

function payload(photos: ManagedPhoto[]): Photo[] {
  return photos.map((photo) => {
    const alt = photo.alt.trim().slice(0, 160);
    const caption = photo.caption?.trim().slice(0, 200);
    return caption ? { url: photo.url, alt, caption } : { url: photo.url, alt };
  });
}

/**
 * Multi-photo editor used by the tour form.
 *
 * The dashboard is used by a non-technical editor, so every action is a plain
 * labelled button rather than drag-only. Keyboard and touch both work.
 */
export default function PhotoManager({
  name,
  initialPhotos = [],
  max = 20,
  onChange,
}: {
  name: string;
  initialPhotos?: Photo[];
  max?: number;
  onChange?: () => void;
}) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<ManagedPhoto[]>(() =>
    initialPhotos.map(withKey),
  );
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  function commit(next: ManagedPhoto[]) {
    setPhotos(next);
    onChange?.();
  }

  function update(key: string, patch: Partial<Photo>) {
    commit(
      photos.map((photo) => (photo.key === key ? { ...photo, ...patch } : photo)),
    );
  }

  function move(key: string, direction: -1 | 1) {
    const index = photos.findIndex((photo) => photo.key === key);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= photos.length) return;

    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  }

  function remove(key: string) {
    commit(photos.filter((photo) => photo.key !== key));
  }

  async function upload(files: File[]) {
    if (files.length === 0 || uploading) return;
    setError("");

    const room = Math.max(0, max - photos.length);
    if (room === 0) {
      setError(`This tour already has ${max} photos. Remove one before adding another.`);
      return;
    }

    const accepted = files.slice(0, room);
    if (accepted.length < files.length) {
      setError(`Only ${max} photos fit in one gallery. The first ${accepted.length} were added.`);
    }

    setUploading(true);
    try {
      for (let index = 0; index < accepted.length; index += 1) {
        setProgress(
          accepted.length > 1
            ? `Uploading ${index + 1} of ${accepted.length}…`
            : "Uploading…",
        );

        const url = await uploadImage(accepted[index]);
        setPhotos((current) => [
          ...current,
          withKey({ url, alt: "", caption: "" }),
        ]);
        onChange?.();
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "The upload failed. Try again.",
      );
    } finally {
      setUploading(false);
      setProgress("");
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function onDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    void upload(Array.from(event.dataTransfer.files));
  }

  const missingAlt = photos.filter((photo) => !photo.alt.trim()).length;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-foreground">Photo gallery</span>
        <span className="text-[11px] text-muted-foreground">
          {photos.length} of {max} photos
        </span>
      </div>

      {photos.length > 0 ? (
        <ol className="space-y-3">
          {photos.map((photo, index) => {
            const altId = `${inputId}-alt-${photo.key}`;
            const captionId = `${inputId}-caption-${photo.key}`;
            return (
              <li
                key={photo.key}
                className="rounded-xl border border-border bg-surface p-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg bg-card sm:aspect-square sm:h-24 sm:w-24">
                    <Image
                      src={photo.url}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 96px"
                      className="object-cover"
                      unoptimized
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Photo {index + 1}
                        {index === 0 ? " · first in gallery" : ""}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => move(photo.key, -1)}
                          disabled={index === 0}
                          aria-label={`Move photo ${index + 1} earlier`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(photo.key, 1)}
                          disabled={index === photos.length - 1}
                          aria-label={`Move photo ${index + 1} later`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(photo.key)}
                          aria-label={`Remove photo ${index + 1}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor={altId} className="sr-only">
                        Description for photo {index + 1}
                      </label>
                      <input
                        id={altId}
                        value={photo.alt}
                        onChange={(event) =>
                          update(photo.key, { alt: event.target.value })
                        }
                        maxLength={160}
                        placeholder="Describe the photo — e.g. “Group at Registan, Samarkand”"
                        aria-invalid={!photo.alt.trim()}
                        className={`w-full rounded-lg border bg-card px-2.5 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-amber-500/40 ${
                          photo.alt.trim()
                            ? "border-border"
                            : "border-amber-300 dark:border-amber-500/50"
                        }`}
                      />
                    </div>

                    <div>
                      <label htmlFor={captionId} className="sr-only">
                        Caption for photo {index + 1}
                      </label>
                      <input
                        id={captionId}
                        value={photo.caption ?? ""}
                        onChange={(event) =>
                          update(photo.key, { caption: event.target.value })
                        }
                        maxLength={200}
                        placeholder="Optional caption shown under the photo"
                        className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-amber-500/40"
                      />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center">
          <Images size={22} className="mx-auto text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">No photos yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Add 8–12 photos from a real AUZBIZ departure. The first photo appears
            first on the tour page.
          </p>
        </div>
      )}

      {missingAlt > 0 && (
        <p className="mt-2 flex gap-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
          <AlertCircle size={12} className="mt-0.5 shrink-0" />
          {missingAlt === 1
            ? "One photo still needs a description."
            : `${missingAlt} photos still need a description.`}{" "}
          Descriptions are read by screen readers and used by Google Images.
          Until then, the site falls back to a generic description.
        </p>
      )}

      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3.5 text-sm transition-colors ${
          dragging
            ? "border-amber-500 bg-amber-50 dark:bg-amber-500/10"
            : "border-border bg-surface hover:border-amber-400 hover:bg-card"
        } ${uploading ? "pointer-events-none opacity-60" : ""}`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-amber-600 shadow-sm dark:text-amber-400">
          {uploading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <UploadCloud size={16} />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-foreground">
            {uploading
              ? progress
              : photos.length > 0
                ? "Add more photos"
                : "Choose photos or drop them here"}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            JPG, PNG, WebP, AVIF or GIF · resized automatically · up to 8 MB each
          </span>
        </span>
        <ImagePlus size={16} className="ml-auto shrink-0 text-muted-foreground" />
      </label>

      <input
        ref={fileInput}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple
        className="sr-only"
        onChange={(event) => upload(Array.from(event.target.files ?? []))}
      />

      <input type="hidden" name={name} value={JSON.stringify(payload(photos))} />

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
