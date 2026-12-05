export type PostStatus = "draft" | "published";
export type TourStatus = "draft" | "published";
export type TourRegion = "International" | "Umrah" | "Domestic" | "Corporate";
export type InquiryStatus = "new" | "contacted" | "quoted" | "closed";

/**
 * A photo uploaded through the dashboard.
 *
 * `alt` is the description read by screen readers and search engines.
 * `caption` is the optional line shown under the photo on the public site.
 * Keeping both on the photo (rather than on the tour) means a gallery of 20
 * photos stays accessible without a separate parallel array.
 */
export interface Photo {
  url: string;
  alt: string;
  caption?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  /** One entry per block. Supports "## Heading", "- bullet" lists and "> quote". */
  content: string[];
  /** Display date, e.g. "June 2026" for legacy posts or "26 October 2026". */
  date: string;
  /** ISO date used only for ordering. */
  sortDate: string;
  readTime: string;
  featured: boolean;
  image?: string;
  imageAlt?: string;
  tags: string[];
  status: PostStatus;
  author: string;
  updatedAt: string;
}

export interface Tour {
  id: string;
  slug: string;
  title: string;
  destination: string;
  region: TourRegion;
  summary: string;
  /** One entry per block. Same lightweight formatting as blog posts. */
  description: string[];
  /** Free text so it can hold "Monthly departures" or a specific date. */
  departure: string;
  duration: string;
  /** Free text so it can hold "PKR 185,000" or "On request". */
  price: string;
  /**
   * ISO date (YYYY-MM-DD) the price was last confirmed with the business.
   * Optional because older records predate the field. The public tour page
   * shows "Price checked …" only when this is set — never inferred.
   */
  priceCheckedOn?: string;
  groupSize?: string;
  highlights: string[];
  coverImage?: string;
  coverAlt?: string;
  gallery: Photo[];
  status: TourStatus;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Inquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  service: string;
  destination: string;
  travelDates: string;
  groupSize: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

/**
 * A slug that changed after publication. The detail pages use these to send
 * an old URL to the current one instead of returning a 404 and losing the
 * search ranking.
 */
export interface ContentRedirect {
  entity: "post" | "tour";
  from: string;
  to: string;
  createdAt: string;
}

export interface SiteContent {
  version: 1;
  blogPosts: BlogPost[];
  tours: Tour[];
  inquiries: Inquiry[];
  redirects: ContentRedirect[];
  updatedAt: string;
}
