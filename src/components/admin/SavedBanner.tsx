import { CheckCircle2 } from "lucide-react";

/**
 * Confirmation shown after a save. The editor redirects back to the same edit
 * page, so this is the only signal that the save completed — it needs to be
 * specific about whether the public site changed.
 */
export default function SavedBanner({
  kind,
  published,
  item,
}: {
  kind?: string;
  published: boolean;
  item: "article" | "tour";
}) {
  if (!kind) return null;

  const message =
    kind === "copy"
      ? `Copy created as a draft ${item}. Change the title, dates, and price before publishing.`
      : kind === "created"
        ? published
          ? `Published. The new ${item} is now live on the site.`
          : `Draft ${item} created. It stays hidden until you press Publish.`
        : published
          ? `Saved. The live ${item} has been updated.`
          : `Draft saved. It is still hidden from the public site.`;

  return (
    <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
      <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
