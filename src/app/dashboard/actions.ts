"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, createSession, destroySession, verifyPassword, isAdminConfigured } from "@/lib/auth";
import { getContent, updateContent } from "@/lib/content/store";
import { isAllowedPhotoUrl, normalisePhotos } from "@/lib/content/photos";
import type { BlogPost, InquiryStatus, Photo, Tour, TourRegion } from "@/lib/content/types";

export type LoginState = { error?: string };
export type FormState = { error?: string };

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function bool(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function uniqueSlug(base: string, existing: string[]): string {
  const root = base || `item-${Date.now()}`;
  if (!existing.includes(root)) return root;

  let counter = 2;
  while (existing.includes(`${root}-${counter}`)) counter += 1;
  return `${root}-${counter}`;
}

function parseBlocks(value: string): string[] {
  return value
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function parseLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•]\s*/, "").trim())
    .filter(Boolean);
}

function parseTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function parseGallery(value: string): Photo[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return normalisePhotos(parsed)
      .filter((photo) => isAllowedPhotoUrl(photo.url))
      .slice(0, 20);
  } catch {
    return [];
  }
}

function newId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${random}`;
}

function displayDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function readTimeFor(blocks: string[]): string {
  const words = blocks.join(" ").split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min`;
}

function touchPublicPages(): void {
  revalidatePath("/");
  // "layout" revalidates the list page and every detail page underneath it,
  // so an edited article or tour does not stay stale on its own URL.
  revalidatePath("/blog", "layout");
  revalidatePath("/group-tours", "layout");
  revalidatePath("/dashboard");
}

function normaliseTitle(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isAdminConfigured()) {
    return {
      error:
        "Admin access is not configured yet. Add ADMIN_PASSWORD to .env.local (or your Vercel environment variables).",
    };
  }

  const password = text(formData, "password");
  if (!password) return { error: "Enter your admin password." };
  if (!verifyPassword(password)) return { error: "That password is not correct." };

  await createSession();
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

// ── Blog ─────────────────────────────────────────────────────────────────────

export async function savePostAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const id = text(formData, "id");
  const title = text(formData, "title");
  const excerpt = text(formData, "excerpt");
  const category = text(formData, "category") || "Travel Guide";
  const contentText = text(formData, "content");
  const blocks = parseBlocks(contentText);
  const dateInput = text(formData, "date");
  const sortDate = /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
    ? dateInput
    : new Date().toISOString().slice(0, 10);
  const requestedSlug = text(formData, "slug") || title;
  const requestedImage = text(formData, "image");
  const image = isAllowedPhotoUrl(requestedImage) ? requestedImage : "";
  const imageAlt = text(formData, "imageAlt").slice(0, 160);
  const author = text(formData, "author") || "AUZBIZ Travel Desk";

  if (!title) return { error: "A title is required." };
  if (title.length > 140) return { error: "Keep the title under 140 characters." };
  if (!excerpt) return { error: "A short excerpt is required — it appears on the blog cards." };
  if (excerpt.length > 320) return { error: "Keep the excerpt under 320 characters." };
  if (blocks.length === 0) return { error: "Add at least one paragraph of content." };
  if (!slugify(requestedSlug)) return { error: "Add a slug using letters or numbers." };

  const current = await getContent();
  const existing = id ? current.blogPosts.find((post) => post.id === id) : undefined;
  if (id && !existing) {
    return { error: "That article no longer exists. It may have been deleted in another tab." };
  }

  const clash = current.blogPosts.find(
    (post) => post.id !== id && normaliseTitle(post.title) === normaliseTitle(title),
  );
  if (clash) {
    return {
      error: `“${clash.title}” already exists. Open it from the Blog list and edit that article instead of creating a second copy.`,
    };
  }

  const intent = text(formData, "intent");
  const status =
    intent === "publish"
      ? "published"
      : intent === "draft"
        ? "draft"
        : existing?.status ?? "draft";
  const featured = bool(formData, "featured");
  const tags = parseTags(text(formData, "tags"));
  const now = new Date().toISOString();
  const entryId = id || newId("post");

  await updateContent((draft) => {
    const others = draft.blogPosts.filter((post) => post.id !== id);
    const slug = uniqueSlug(
      slugify(requestedSlug),
      others.map((post) => post.slug),
    );

    // A published URL that changes keeps working: record the old slug and
    // point any earlier redirect at the newest one.
    if (existing && existing.slug !== slug && existing.status === "published") {
      draft.redirects = draft.redirects
        .filter((entry) => !(entry.entity === "post" && entry.from === slug))
        .map((entry) =>
          entry.entity === "post" && entry.to === existing.slug
            ? { ...entry, to: slug }
            : entry,
        );
      draft.redirects.push({
        entity: "post",
        from: existing.slug,
        to: slug,
        createdAt: now,
      });
    }

    const entry: BlogPost = {
      id: entryId,
      slug,
      title,
      excerpt,
      category,
      content: blocks,
      date: displayDate(sortDate),
      sortDate,
      readTime: readTimeFor(blocks),
      featured,
      image: image || undefined,
      imageAlt: image ? imageAlt || title : undefined,
      tags,
      status,
      author,
      updatedAt: now,
    };

    const index = draft.blogPosts.findIndex((post) => post.id === id);
    if (index >= 0) draft.blogPosts[index] = entry;
    else draft.blogPosts.unshift(entry);
  });

  touchPublicPages();
  redirect(`/dashboard/blog/${entryId}?saved=${id ? "updated" : "created"}`);
}

export async function duplicatePostAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) return;

  let createdId = "";
  const now = new Date().toISOString();

  await updateContent((draft) => {
    const source = draft.blogPosts.find((post) => post.id === id);
    if (!source) return;

    createdId = newId("post");
    const slug = uniqueSlug(
      slugify(`${source.slug}-copy`),
      draft.blogPosts.map((post) => post.slug),
    );

    draft.blogPosts.unshift({
      ...source,
      id: createdId,
      slug,
      title: `${source.title} (copy)`,
      status: "draft",
      featured: false,
      updatedAt: now,
    });
  });

  touchPublicPages();
  redirect(createdId ? `/dashboard/blog/${createdId}?saved=copy` : "/dashboard/blog");
}

export async function deletePostAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) return;

  await updateContent((draft) => {
    draft.blogPosts = draft.blogPosts.filter((post) => post.id !== id);
  });

  touchPublicPages();
  redirect("/dashboard/blog?deleted=1");
}

export async function togglePostStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) return;

  await updateContent((draft) => {
    const post = draft.blogPosts.find((entry) => entry.id === id);
    if (post) {
      post.status = post.status === "published" ? "draft" : "published";
      post.updatedAt = new Date().toISOString();
    }
  });

  touchPublicPages();
  redirect("/dashboard/blog");
}

// ── Tours ────────────────────────────────────────────────────────────────────

const REGIONS: TourRegion[] = ["International", "Umrah", "Domestic", "Corporate"];

export async function saveTourAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const id = text(formData, "id");
  const title = text(formData, "title");
  const destination = text(formData, "destination");
  const summary = text(formData, "summary");
  const descriptionText = text(formData, "description");
  const description = parseBlocks(descriptionText);
  const regionRaw = text(formData, "region");
  const region = (REGIONS.includes(regionRaw as TourRegion) ? regionRaw : "International") as TourRegion;
  const departure = text(formData, "departure") || "Dates on request";
  const duration = text(formData, "duration");
  const price = text(formData, "price") || "On request";
  const groupSize = text(formData, "groupSize");
  const highlights = parseLines(text(formData, "highlights"));
  const coverImage = text(formData, "coverImage");
  const coverAlt = text(formData, "coverAlt").slice(0, 160);
  const gallery = parseGallery(text(formData, "gallery"));
  const priceCheckedInput = text(formData, "priceCheckedOn");
  const priceCheckedOn = /^\d{4}-\d{2}-\d{2}$/.test(priceCheckedInput)
    ? priceCheckedInput
    : undefined;
  const featured = bool(formData, "featured");
  const requestedSlug = text(formData, "slug") || title;
  const now = new Date().toISOString();
  const entryId = id || newId("tour");

  if (!title) return { error: "A tour title is required." };
  if (!destination) return { error: "Add the destination or cities covered." };
  if (!summary) return { error: "Add a one-line summary for the tour card." };
  if (summary.length > 240) return { error: "Keep the summary under 240 characters." };
  if (!duration) return { error: "Add the duration, e.g. “7 nights · 8 days”." };
  if (!slugify(requestedSlug)) return { error: "Add a slug using letters or numbers." };

  const current = await getContent();
  const existing = id ? current.tours.find((tour) => tour.id === id) : undefined;
  if (id && !existing) {
    return { error: "That tour no longer exists. It may have been deleted in another tab." };
  }

  const clash = current.tours.find(
    (tour) => tour.id !== id && normaliseTitle(tour.title) === normaliseTitle(title),
  );
  if (clash) {
    return {
      error: `“${clash.title}” already exists. Edit that tour, or use Duplicate on the tours list if this is a new departure.`,
    };
  }

  const intent = text(formData, "intent");
  const status =
    intent === "publish"
      ? "published"
      : intent === "draft"
        ? "draft"
        : existing?.status ?? "draft";

  await updateContent((draft) => {
    const others = draft.tours.filter((tour) => tour.id !== id);
    const slug = uniqueSlug(
      slugify(requestedSlug),
      others.map((tour) => tour.slug),
    );

    if (existing && existing.slug !== slug && existing.status === "published") {
      draft.redirects = draft.redirects
        .filter((entry) => !(entry.entity === "tour" && entry.from === slug))
        .map((entry) =>
          entry.entity === "tour" && entry.to === existing.slug
            ? { ...entry, to: slug }
            : entry,
        );
      draft.redirects.push({
        entity: "tour",
        from: existing.slug,
        to: slug,
        createdAt: now,
      });
    }

    const entry: Tour = {
      id: entryId,
      slug,
      title,
      destination,
      region,
      summary,
      description: description.length > 0 ? description : [summary],
      departure,
      duration,
      price,
      priceCheckedOn,
      groupSize: groupSize || undefined,
      highlights,
      coverImage: isAllowedPhotoUrl(coverImage) ? coverImage : undefined,
      coverAlt: isAllowedPhotoUrl(coverImage) ? coverAlt || title : undefined,
      gallery,
      status,
      featured,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const index = draft.tours.findIndex((tour) => tour.id === id);
    if (index >= 0) draft.tours[index] = entry;
    else draft.tours.unshift(entry);
  });

  touchPublicPages();
  redirect(`/dashboard/tours/${entryId}?saved=${id ? "updated" : "created"}`);
}

export async function duplicateTourAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) return;

  let createdId = "";
  const now = new Date().toISOString();

  await updateContent((draft) => {
    const source = draft.tours.find((tour) => tour.id === id);
    if (!source) return;

    createdId = newId("tour");
    const slug = uniqueSlug(
      slugify(`${source.slug}-copy`),
      draft.tours.map((tour) => tour.slug),
    );

    draft.tours.unshift({
      ...source,
      id: createdId,
      slug,
      title: `${source.title} (copy)`,
      status: "draft",
      featured: false,
      departure: "Dates on request",
      // The copy has not been price-checked for the new departure.
      priceCheckedOn: undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  touchPublicPages();
  redirect(createdId ? `/dashboard/tours/${createdId}?saved=copy` : "/dashboard/tours");
}

export async function deleteTourAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) return;

  await updateContent((draft) => {
    draft.tours = draft.tours.filter((tour) => tour.id !== id);
  });

  touchPublicPages();
  redirect("/dashboard/tours?deleted=1");
}

export async function toggleTourStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) return;

  await updateContent((draft) => {
    const tour = draft.tours.find((entry) => entry.id === id);
    if (tour) {
      tour.status = tour.status === "published" ? "draft" : "published";
      tour.updatedAt = new Date().toISOString();
    }
  });

  touchPublicPages();
  redirect("/dashboard/tours");
}

// ── Inquiries ────────────────────────────────────────────────────────────────

const INQUIRY_STATUSES: InquiryStatus[] = ["new", "contacted", "quoted", "closed"];

export async function updateInquiryStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  const statusRaw = text(formData, "status");
  if (!id || !INQUIRY_STATUSES.includes(statusRaw as InquiryStatus)) return;

  await updateContent((draft) => {
    const inquiry = draft.inquiries.find((entry) => entry.id === id);
    if (inquiry) inquiry.status = statusRaw as InquiryStatus;
  });

  revalidatePath("/dashboard/inquiries");
  revalidatePath("/dashboard");
  redirect("/dashboard/inquiries");
}
