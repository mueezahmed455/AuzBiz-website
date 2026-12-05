"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Tour } from "@/lib/content/types";
import { saveTourAction, type FormState } from "@/app/dashboard/actions";
import { Input, Label, Select, Textarea } from "@/components/ui";
import ImageUploader from "./ImageUploader";
import PhotoManager from "./PhotoManager";
import ContentEditor from "./ContentEditor";
import SaveActions, { confirmDiscard, useUnsavedChanges } from "./SaveActions";

export default function TourForm({ tour }: { tour?: Tour }) {
  const [state, formAction] = useActionState<FormState, FormData>(saveTourAction, {});
  const [dirty, setDirty] = useState(false);
  const published = tour?.status === "published";

  useUnsavedChanges(dirty);

  return (
    <form
      action={formAction}
      onChange={() => setDirty(true)}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
    >
      <input type="hidden" name="id" value={tour?.id ?? ""} />

      <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-2">
        <Link
          href="/dashboard/tours"
          onClick={(event) => confirmDiscard(dirty, event)}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={15} /> Back to group tours
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {published && (
            <Link
              href={`/group-tours/${tour.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              View live <ExternalLink size={12} />
            </Link>
          )}
          <SaveActions status={tour?.status} />
        </div>
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 lg:col-span-2"
        >
          {state.error}
        </div>
      )}

      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Tour details</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            This is what visitors read on the tour page and the cards.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <Label htmlFor="title">Tour title</Label>
              <Input
                id="title"
                name="title"
                required
                maxLength={140}
                defaultValue={tour?.title}
                placeholder="e.g. Hunza Valley Autumn Departure"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="destination">Destination</Label>
                <Input
                  id="destination"
                  name="destination"
                  required
                  defaultValue={tour?.destination}
                  placeholder="Karimabad · Attabad · Altit"
                />
              </div>
              <div>
                <Label htmlFor="region">Region</Label>
                <Select id="region" name="region" defaultValue={tour?.region ?? "International"}>
                  <option value="International">International</option>
                  <option value="Umrah">Umrah</option>
                  <option value="Domestic">Domestic</option>
                  <option value="Corporate">Corporate</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="summary">Card summary</Label>
              <Textarea
                id="summary"
                name="summary"
                required
                rows={3}
                maxLength={240}
                defaultValue={tour?.summary}
                placeholder="Two short sentences about the trip."
              />
              <p className="mt-1 text-[11px] text-muted-foreground">Up to 240 characters.</p>
            </div>

            <ContentEditor
              name="description"
              label="Full description"
              rows={12}
              defaultValue={tour?.description.join("\n\n")}
              onChange={() => setDirty(true)}
              placeholder={
                "One paragraph per block.\n\n## What the week looks like\n\n- Day 1 — arrive and settle in\n- Day 2 — guided old city walk\n\n> A line you want to stand out."
              }
            />

            <div>
              <Label htmlFor="highlights">What&apos;s included</Label>
              <Textarea
                id="highlights"
                name="highlights"
                rows={8}
                defaultValue={tour?.highlights.join("\n")}
                placeholder={"Return airfare\n4-star hotels\nDaily breakfast\nGuided tours"}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">One item per line.</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Photos</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            The cover appears on cards and at the top of the tour page. The gallery
            appears underneath the description.
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <ImageUploader
                name="coverImage"
                label="Cover photo"
                hint="Shown on cards and the tour header"
                initialValue={tour?.coverImage}
                onChange={() => setDirty(true)}
              />
              <div className="mt-3">
                <Label htmlFor="coverAlt">Cover photo description</Label>
                <Input
                  id="coverAlt"
                  name="coverAlt"
                  maxLength={160}
                  defaultValue={tour?.coverAlt}
                  placeholder="What is happening in this photo?"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Read by screen readers and used by Google Images.
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <PhotoManager
                name="gallery"
                initialPhotos={tour?.gallery}
                max={20}
                onChange={() => setDirty(true)}
              />
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Publishing</h2>

          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-border bg-surface px-3.5 py-3">
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  published
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                }`}
              >
                {published ? "Live" : "Draft"}
              </span>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {published
                  ? "This tour is visible to everyone. “Update live” saves and keeps it published."
                  : "Only signed-in staff can see this tour. “Publish” puts it on the public group tours page."}
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface px-3.5 py-3">
              <input
                type="checkbox"
                name="featured"
                defaultChecked={tour?.featured}
                className="mt-0.5 h-4 w-4 rounded border-input accent-amber-500"
              />
              <span>
                <span className="block text-sm font-medium text-foreground">Feature this tour</span>
                <span className="block text-[11px] text-muted-foreground">
                  Considered for the homepage.
                </span>
              </span>
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Departure &amp; pricing</h2>

          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="departure">Departure</Label>
              <Input
                id="departure"
                name="departure"
                defaultValue={tour?.departure}
                placeholder="e.g. 12 March 2027 or Dates on request"
              />
            </div>

            <div>
              <Label htmlFor="duration">Duration</Label>
              <Input
                id="duration"
                name="duration"
                required
                defaultValue={tour?.duration}
                placeholder="7 nights · 8 days"
              />
            </div>

            <div>
              <Label htmlFor="price">Price</Label>
              <Input
                id="price"
                name="price"
                defaultValue={tour?.price}
                placeholder="PKR 185,000 or On request"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Shown exactly as typed. Leave blank to display “On request”.
              </p>
            </div>

            <div>
              <Label htmlFor="priceCheckedOn">Price checked on</Label>
              <Input
                id="priceCheckedOn"
                name="priceCheckedOn"
                type="date"
                defaultValue={tour?.priceCheckedOn}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Only fill this in after confirming the price with the office. The
                public page shows the date, so travellers know the price is current.
              </p>
            </div>

            <div>
              <Label htmlFor="groupSize">Group size</Label>
              <Input
                id="groupSize"
                name="groupSize"
                defaultValue={tour?.groupSize}
                placeholder="Optional, e.g. 12–16 travellers"
              />
            </div>

            <div>
              <Label htmlFor="slug">URL slug</Label>
              <Input
                id="slug"
                name="slug"
                defaultValue={tour?.slug}
                placeholder="auto-generated-from-title"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Changing this on a live tour adds a redirect from the old address.
              </p>
            </div>
          </div>
        </section>
      </aside>

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur lg:col-span-2">
        <p className="text-xs text-muted-foreground">
          <span className={dirty ? "font-semibold text-amber-700 dark:text-amber-300" : ""}>
            {dirty ? "Unsaved changes" : "No unsaved changes"}
          </span>
          {" · "}
          {published ? "Live on the site" : "Saved as a draft"}
        </p>
        <SaveActions status={tour?.status} compact />
      </div>
    </form>
  );
}
