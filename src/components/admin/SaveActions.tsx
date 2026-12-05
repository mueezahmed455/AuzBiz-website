"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, Save, Send } from "lucide-react";

/**
 * Two explicit actions instead of a "visibility" dropdown: a draft is private
 * and harmless, publishing is the one action that changes the public site.
 */
export default function SaveActions({
  status,
  compact = false,
}: {
  status?: "draft" | "published";
  compact?: boolean;
}) {
  const { pending } = useFormStatus();
  const [clicked, setClicked] = useState<"draft" | "publish" | null>(null);
  const published = status === "published";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="submit"
        name="intent"
        value="draft"
        disabled={pending}
        onClick={() => setClicked("draft")}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card font-semibold text-foreground transition-colors hover:border-amber-400 disabled:opacity-60 ${
          compact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-sm"
        }`}
      >
        {pending && clicked === "draft" ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Save size={14} />
        )}
        {published ? "Move to drafts" : "Save draft"}
      </button>

      <button
        type="submit"
        name="intent"
        value="publish"
        disabled={pending}
        onClick={() => setClicked("publish")}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 ${
          compact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-sm"
        }`}
      >
        {pending && clicked === "publish" ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Send size={14} />
        )}
        {published ? "Update live" : "Publish"}
      </button>
    </div>
  );
}

/** Warn on tab close / reload when there are unsaved edits. */
export function useUnsavedChanges(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}

/** Use on the "Back" link so a mis-click does not discard work silently. */
export function confirmDiscard(
  dirty: boolean,
  event: React.MouseEvent<HTMLAnchorElement>,
): void {
  if (!dirty) return;
  if (!window.confirm("You have unsaved changes. Leave this page without saving?")) {
    event.preventDefault();
  }
}
