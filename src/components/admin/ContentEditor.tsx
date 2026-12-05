"use client";

import { useId, useRef, useState } from "react";
import { Eye, ImagePlus, Info, Loader2, Pencil } from "lucide-react";
import RichText from "@/components/RichText";
import { uploadImage } from "@/lib/client-image";

function blocks(value: string): string[] {
  return value
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

/**
 * Body editor for articles and tour descriptions.
 *
 * It is deliberately a textarea plus a preview rather than a block editor:
 * the owner types normal paragraphs, and the only markdown he needs is
 * "## heading", "- bullet", "> quote" and "Add photo".
 */
export default function ContentEditor({
  name,
  defaultValue = "",
  rows = 18,
  label = "Article body",
  placeholder,
  onChange,
}: {
  name: string;
  defaultValue?: string;
  rows?: number;
  label?: string;
  placeholder?: string;
  onChange?: () => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  function update(next: string) {
    setValue(next);
    onChange?.();
  }

  function insertAtCursor(snippet: string) {
    const element = textarea.current;
    if (!element || mode === "preview") {
      const next = value.trimEnd()
        ? `${value.trimEnd()}\n\n${snippet}\n\n`
        : `${snippet}\n\n`;
      update(next);
      setMode("write");
      return;
    }

    const start = element.selectionStart ?? value.length;
    const end = element.selectionEnd ?? start;
    const before = value.slice(0, start).trimEnd();
    const after = value.slice(end).trimStart();
    const next = [before, snippet, after].filter(Boolean).join("\n\n");

    update(next);
    const caret = before.length + (before ? 2 : 0) + snippet.length;
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(caret, caret);
    });
  }

  async function addPhoto(file: File) {
    const caption = window.prompt(
      "Describe this photo in a few words (read by screen readers and Google). Leave blank if it is only decorative.",
      "",
    );
    if (caption === null) return;

    setError("");
    setUploading(true);
    try {
      const url = await uploadImage(file);
      insertAtCursor(`![${caption.trim().slice(0, 160)}](${url})`);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "The photo could not be uploaded.",
      );
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {label}
        </label>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5">
          <button
            type="button"
            onClick={() => setMode("write")}
            aria-pressed={mode === "write"}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              mode === "write"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Pencil size={11} /> Write
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            aria-pressed={mode === "preview"}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              mode === "preview"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Eye size={11} /> Preview
          </button>
        </div>
      </div>

      {mode === "preview" ? (
        <div className="min-h-[18rem] rounded-xl border border-border bg-surface px-4 py-3">
          {value.trim() ? (
            <RichText blocks={blocks(value)} />
          ) : (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Nothing to preview yet. Switch to Write and start typing.
            </p>
          )}
        </div>
      ) : (
        <textarea
          ref={textarea}
          id={inputId}
          rows={rows}
          value={value}
          onChange={(event) => update(event.target.value)}
          placeholder={
            placeholder ??
            "Write one paragraph per block.\n\n## Use this for a section heading\n\n- Bullet points work too\n- Like this\n\n> And this creates a pull quote."
          }
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-3 font-[inherit] text-sm leading-relaxed text-foreground outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
        />
      )}

      {/* The hidden field is what the form submits, so preview mode never
          drops the body. */}
      <input type="hidden" name={name} value={value} />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:border-amber-400 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <ImagePlus size={12} />
            )}
            {uploading ? "Uploading…" : "Add photo"}
          </button>
          <span className="text-[11px] text-muted-foreground">
            {words} word{words === 1 ? "" : "s"} · photo is inserted at the cursor
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Info size={11} />
          Blank line between paragraphs · ## heading · - bullet · &gt; quote
        </span>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void addPhoto(file);
        }}
      />

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
