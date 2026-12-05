import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TourForm from "@/components/admin/TourForm";
import SavedBanner from "@/components/admin/SavedBanner";
import { requireAdminPage } from "@/lib/auth";
import { getContent } from "@/lib/content/store";
import type { Tour } from "@/lib/content/types";

export const metadata: Metadata = { title: "Edit group tour", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EditTourPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdminPage();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);

  let tour: Tour | undefined;
  try {
    tour = (await getContent()).tours.find((entry) => entry.id === id);
  } catch {
    notFound();
  }

  if (!tour) notFound();

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
          Group tours
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">Edit group tour</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Add photos, update the departure date, or move the tour back to drafts.
        </p>
      </header>
      <SavedBanner kind={saved} published={tour.status === "published"} item="tour" />
      <TourForm key={tour.id} tour={tour} />
    </div>
  );
}
