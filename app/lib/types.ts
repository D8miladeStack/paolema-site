export type ArticleKind = "review" | "guide" | "update";

export const KIND_PATH: Record<ArticleKind, string> = {
  review: "reviews",
  guide: "guides",
  update: "updates",
};

export const KIND_LABEL: Record<ArticleKind, string> = {
  review: "Product review",
  guide: "Buying guide",
  update: "Health update",
};

export type CategoryIcon =
  | "diagnostic"
  | "hospital"
  | "laboratory"
  | "consumables"
  | "clinical"
  | "personal";

export interface Seller {
  name: string;
  url: string;
  priceNgn?: string;
  priceUsd?: string;
  verified?: string;
}

export interface Pick {
  badge: string;
  name: string;
  why: string;
  image?: string;
  nafdacNumber?: string;
  sellers?: Seller[];
}

export interface Faq {
  q: string;
  a: string;
}

export interface Comparison {
  columns: string[];
  rows: { cells: string[] }[];
}

export interface Heading {
  id: string;
  text: string;
}

/** Summary fields used by cards and lists. */
export interface ArticleSummary {
  kind: ArticleKind;
  slug: string;
  url: string;
  title: string;
  dek: string;
  category?: string;
  categoryName?: string;
  topic?: string;
  badge?: string;
  hero?: string;
  heroAlt?: string;
  date: string;
  lastReviewed: string;
  readMinutes: number;
  author?: string;
  featured?: boolean;
}

export interface Article extends ArticleSummary {
  html: string;
  headings: Heading[];
  authorProfile?: Author;
  reviewerProfile?: Author;
  seoTitle?: string;
  seoDescription?: string;
  nafdacChecked?: boolean;
  picks: Pick[];
  howWeTestedHtml?: string;
  criteria: { title: string; text: string }[];
  comparison?: Comparison;
  pros: string[];
  cons: string[];
  faqs: Faq[];
  keyPoints: string[];
  sources: { label: string; url: string }[];
}

export interface Category {
  slug: string;
  name: string;
  icon: CategoryIcon;
  short: string;
  description: string;
  audience?: string;
  devices: string[];
  featuredGuide?: string;
  order: number;
}

export interface Author {
  slug: string;
  name: string;
  role: string;
  photo?: string;
  bio: string;
  credentials?: string;
  clinician: boolean;
}

export interface Settings {
  siteName: string;
  tagline: string;
  siteUrl: string;
  description: string;
  heroEyebrow: string;
  heroTitle: string;
  heroIntro: string;
  featuredReview?: string;
  trustStrip: string[];
  newsletter: {
    title: string;
    text: string;
    formAction: string;
    emailField: string;
  };
  affiliateMode: boolean;
  ga4Id?: string;
  social: { label: string; url: string }[];
}

export interface Page {
  slug: string;
  title: string;
  description: string;
  updated?: string;
  html: string;
}
