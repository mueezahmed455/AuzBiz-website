# AUZBIZ site audit — December 2026

Scope: the whole public site and the staff dashboard in this repository.
Method: read every route, component, server action, and content file; ran
`tsc --noEmit` (passes) and `next build` (blocked — see P0-1). Findings below
are code-referenced, not impressions.

---

## Verdict

The visual foundation is good. The information architecture is sound. The
dashboard already exists and is better than most small-agency CMS setups.

What is missing is **content truth and editorial control**: there are no real
photos, the dashboard cannot put photos inside an article, prices and claims
have never been re-confirmed, and several sections repeat the same four
services in a second visual language that does not match the rest of the site.

The site does not need another redesign. It needs (a) the content panel finished
properly for a non-technical editor, and (b) the duplicated / unverifiable
material removed.

---

## P0 — fix before calling this launch-ready

### P0-1. `next build` fails on a security advisory

`package.json:18` pins `next@16.4.3`. `npm run build` stops with:

```
Error [SecurityFatalError]: Your version of Next.js is affected by a known security vulnerability.
```

Nothing ships until this is resolved. The fix is a Next patch upgrade, which
must be tested (see "Open decisions").

### P0-2. There is not a single real photograph on the site

`public/` contains only logos, icons, `og-image.jpg`, and an empty
`public/uploads/.gitkeep`. Every tour card, article card, and detail hero falls
back to `TourArtwork` / `PostArtwork` — generated gradients with an icon.

Consequences:

- A travel agency with no trip photos reads as a template, not a business.
- `/group-tours` renders the line "Real trips, not stock photography"
  (`src/app/group-tours/page.tsx`) above a gallery that can never appear,
  because `gallery` is empty in `seed.ts` for all five tours.
- The homepage promo grid is designed to accept "4K hero photos" that do not
  exist.

This is the single highest-value content task, and it is exactly what the new
panel must make easy.

### P0-3. Prices, dates, and experience claims are unverified

`src/lib/content/seed.ts` publishes PKR 185,000 / 210,000 / 320,000 / 55,000 /
65,000 and "Dates on request" for every tour. These values trace back to the
original `/packages` page in the first commit, so they were presumably supplied
by the business once — but there is no evidence they were confirmed for the
current season, and the dashboard gives no "last verified" field.

`src/app/about/page.tsx` claims "12+ years" experience. `/services` promises
study-abroad guidance for "Türkiye, Malaysia and Europe"; the promo banner on
the same page says "UK, USA, Canada, Australia". One of those is wrong.

**Do not treat any price or claim in this repo as current until the owner
confirms it.** The site should show a visible "prices confirmed on <date>" line
on tour pages, fed from the content store, not a hardcoded string.

### P0-4. No privacy notice, terms, or refund policy

`ADMIN.md` already flags this. The contact form collects name, phone, email,
travel dates and free text, stores it in an encrypted blob, and emails it to a
Gmail inbox. There is no linked privacy notice. That is a trust and compliance
gap for a business handling passport-adjacent enquiries.

---

## What is actually broken

| # | Defect | Evidence |
|---|---|---|
| 1 | "Request an itinerary" drops the tour name | `group-tours/[slug]/page.tsx:252` links to `/contact?tour=…`; `ContactForm.tsx:61-62` only reads `service` and `destination`. The `tour` parameter is silently ignored. |
| 2 | Blog articles cannot contain photos | `BlogPost` has one `image` field (`types.ts`); the body renderer only handles headings, lists and quotes (`RichText.tsx`). A "trip story" with pictures is impossible today. |
| 3 | Gallery photos have no captions or real alt text | `Tour.gallery: string[]`; `Gallery.tsx:60,97` generates `"AUZBIZ group tour photo 3"`. Screen readers and Google get nothing useful. |
| 4 | Gallery order cannot be changed | `ImageUploader` only appends and removes. The first photo uploaded is permanent unless the editor deletes and re-uploads everything. |
| 5 | A published slug can be changed with no redirect | `savePostAction` / `saveTourAction` accept any new slug. Old links and Google results 404. |
| 6 | Deletes are permanent and there is no backup | `deletePostAction` / `deleteTourAction` remove the entry from the single JSON file. `ADMIN.md` admits there is no revision history. One mis-click loses a tour. |
| 7 | Duplicate titles create duplicate pages | Nothing checks for an existing tour/article with the same title. Dad re-creating "Hunza Valley Tour" for a new departure produces two near-identical pages competing in search. |
| 8 | First visit is delayed by a fake loader | `PageLoader.tsx` holds a full-screen splash for 600 ms on every new session before content can be seen. |
| 9 | Public pages are all `force-dynamic` | 9 public routes re-read and decrypt the content blob on every request. Mobile users in Pakistan pay the latency. ISR + `revalidatePath` is the correct model here. |
| 10 | Upload validation trusts the browser's MIME type | `saveImage()` checks `file.type` only. A renamed non-image passes the check. Magic-byte sniffing is missing. |
| 11 | Uncompressed phone photos | 8 MB originals are uploaded as-is. A modern phone photo is 3–6 MB; a 20-photo gallery is 60–120 MB of transfer. |
| 12 | Blog search input has no result count until after submit | Cosmetic, but the hero claims "8 articles · updated by the AUZBIZ team" — a hardcoded count that goes stale. |
| 13 | Article schema uses the publish date as `dateModified` | `blog/[slug]/page.tsx` sets `dateModified: post.sortDate`, ignoring `updatedAt`. |
| 14 | `X-XSS-Protection` is obsolete and CSP allows `unsafe-eval` in production | `next.config.ts`. Low risk, but it is not the "hardened" configuration the comments imply. |

---

## What is duplicated

1. **The same four services appear four times.** `AUZPromoGrid` (Umrah /
   Education / Group / Visa) is rendered on `/`, `/services`, and `/promos`;
   `AUZPromoBanner` is also on `/visas` and `/group-tours`. Each placement
   repeats the services grid that already exists directly below it.
2. **Two enquiry forms for one job.** `/contact` has `ContactForm`; the
   homepage ends with `QuoteBuilder`, a four-step wizard that posts to the same
   `/api/inquiry` endpoint. Both ask for the same data with different
   validation and different success copy.
3. **Three floating CTAs.** `MobileCTA` (mobile bar), `WhatsAppWidget`
   (desktop bubble), `CTABar` (end-of-page band), and repeated inline
   "WhatsApp the desk" links. Some redundancy is normal; four competing
   primaries is not.
4. **Two "How it works" narratives.** The homepage has "Three steps from
   enquiry to departure"; `/services` repeats the same three steps with
   different wording.
5. **A second visual language.** `AUZPromoBanner` is 650 lines of inline styles,
   hardcoded uppercase headlines, custom SVG art, and its own button system.
   It does not use the site's tokens, typography, or spacing. It is the most
   obvious "another AI wrote this" artifact in the codebase.

---

## AI-slop evidence (concrete)

- `AUZPromoBanner.tsx:191` — "Perform Umrah 2024–25". The site is being read in
  December 2026. Stale by two seasons.
- `AUZPromoBanner.tsx:199` — study destinations "UK, USA, Canada, Australia";
  `/services` says "Türkiye, Malaysia and Europe".
- `AUZPromoBanner.tsx:207` — group tours "Europe, Asia, Africa"; the catalogue
  contains none of those three as a region.
- `src/app/promos/page.tsx` — an orphaned design-showcase page ("Use these
  wherever you need a fast, on-brand service hook") with `robots: index`, not
  linked from anywhere. It exists to display the AI's own components.
- `ANALYSIS.md:16-18` — claims the repo uses `next-i18next`, `react-query`,
  `zod` and `react-hook-form`. None are in `package.json`. The document then
  proposes building on top of that false baseline.
- Repository root contains 16 tracked scratch files: `dev.err`, `dev.log`,
  `filter.py`, `fix_partners.js`, `fix_partners.ps1`, `ps_b64.txt`,
  `review-package.txt`, `test_file.txt`, `test_ps.txt`, `test_write.txt`,
  `test_write_perms.txt`, `update.ps1`, `update_titles.py`,
  `update_website.js`, `write_partners.ps1`, `write_partners.py`, plus
  `src/test.txt` and `src/test2.txt`.
- `PageLoader` — a 600 ms branded splash screen that delays the first paint of
  a travel site for no functional reason.
- Every page uses the same `text-[11px] uppercase tracking-[0.2em] amber`
  eyebrow. It is a house style now, but it is applied to 14+ sections including
  ones that do not need a label.

---

## Dashboard: what Dad can and cannot do today

Exists and works: password login, create/edit/publish/unpublish/delete
articles and tours, cover image upload, multi-photo gallery upload, drag-free
inquiry inbox with statuses, read-only visa catalogue.

Missing for a real editor:

- **No way to put a photo inside an article.** Only a cover image.
- **No preview.** He writes raw `##` / `-` / `>` syntax into a textarea and
  publishes blind.
- **No photo captions or per-photo alt text.**
- **No reordering.**
- **No duplicate-as-draft** for recurring departures (the normal workflow for a
  tour operator).
- **No duplicate-title warning.**
- **No backup/export.** The entire site is one JSON file.
- **No "last updated" visible while editing** beyond a small line in the list.
- **No mobile-friendly photo management** beyond a 3-column thumbnail grid.
- **No explanation of what "Published" does** at the point of clicking.

That is the gap the next build closes.

---

## Plan

### Phase 1 — this pass (safe, no content invention)

1. Photo model: `Photo { url, alt, caption }` for tour galleries, with backward
   migration from `string[]`.
2. Article body photos: render `![caption](url)` blocks; add an "Add photo"
   toolbar to the article editor that uploads and inserts at the cursor.
3. Photo manager in the tour editor: upload multiple, reorder, caption, alt,
   remove.
4. Client-side compression before upload (max 2000 px, WebP) and server-side
   magic-byte validation.
5. Live preview in both editors.
6. Explicit "Save draft" / "Publish" actions; unsaved-changes warning.
7. Duplicate-title guard and "Duplicate tour" action.
8. Admin backup download (decrypted JSON).
9. Remove the promo grid/banner from `/`, `/services`, `/visas`,
   `/group-tours`; keep one noindexed internal page and fix its stale copy.
10. Delete the fake page loader. Fix `?tour=` preset. Fix schema dates.
11. Switch public content pages from `force-dynamic` to ISR + `revalidatePath`.
12. Replace stale `ANALYSIS.md` with a pointer to this audit; mark the old
    planning docs as historical.

### Phase 2 — needs the owner's input

- Real photos for every published tour (minimum: 8–12 per tour, one landscape
  cover, one portrait for social).
- Confirm or remove every price and date; add a "verified on" field to tours.
- Confirm the "12+ years" claim and the study-abroad destination list.
- Decide whether `/promos` stays as a WhatsApp asset or is deleted.
- Privacy notice, terms, refund/cancellation policy with real business text.

### Phase 3 — after content is real

- Multiple departures per tour (date, seats, price) instead of one free-text
  `departure`.
- Enquiry → tour attribution (which tour page produced the lead).
- Image sitemap + OG images generated per tour.
- Optional: replace the textarea with a proper block editor. Only if Dad asks;
  the toolbar + preview is deliberately simpler.

---

## Open decisions for the owner

1. **Next.js security upgrade** — required before deploy. Do it in a worktree
   and re-run the full build.
2. **Promo banners** — remove from public pages (recommended), or keep one
   placement and rewrite the copy to match reality?
3. **Tour pricing** — are the five seed prices current? If not, unpublish the
   tours until they are.
4. **One enquiry form** — keep the homepage `QuoteBuilder`, or point the
   homepage at `/contact` and delete the wizard?

---

## Verified in this audit

- `npx tsc --noEmit` → exit 0.
- `npm run build` → **fails** on the Next security advisory (P0-1).
- `npm test` → see `docs/` run log; test suite is small and does not cover the
  dashboard actions.
- `.data/content.json` does not exist in this checkout, so the public site is
  currently serving `seed.ts` verbatim.
