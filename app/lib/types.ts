export type ArticleKind = "review" | "guide" | "update";

export const KIND_PATH: Record<ArticleKind, string> = {
  review: "reviews",
  guide: "guides",
  update: "updates",
};

export const KIND_LABEL: Record<ArticleKind, string> = {
  review: "Product review",
  guide: "Explainer",
  update: "Research update",
};

export type ResearchBasis = "desk" | "hands-on" | "lab";

export const RESEARCH_BASIS_LABEL: Record<ResearchBasis, string> = {
  desk: "Desk research",
  "hands-on": "Hands-on use",
  lab: "Independent lab testing",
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
  /** Regulator that registered or cleared the model, e.g. "US FDA". */
  regulator?: string;
  /** Registration, clearance or certificate number from that regulator. */
  regNumber?: string;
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
  /** Regulatory status of every model discussed was checked on the last-reviewed date. */
  regChecked?: boolean;
  /** How the article was researched: desk, hands-on, lab. */
  researchBasis: ResearchBasis[];
  /** "What the evidence shows" box. */
  evidence: { known: string[]; uncertain: string[]; untested: string[] };
  picks: Pick[];
  howWeTestedHtml?: string;
  criteria: { title: string; text: string }[];
  comparison?: Comparison;
  pros: string[];
  cons: string[];
  faqs: Faq[];
  keyPoints: string[];
  sources: { label: string; url: string }[];
  /** Dated notes of what changed after publication (Editorial policy: visible corrections). */
  corrections: { date: string; note: string }[];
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
  /** Cloudflare Web Analytics token: cookie-free visitor counts. */
  cfAnalyticsToken?: string;
  social: { label: string; url: string }[];
  contact: {
    /** Company email shown on the Contact page and in the footer. */
    email?: string;
    /** WhatsApp number as international digits only, e.g. 2348012345678. */
    whatsapp?: string;
    /** Message pre-filled when a visitor opens the WhatsApp chat. */
    whatsappMessage: string;
    /** Optional WhatsApp channel link (https://whatsapp.com/channel/...). */
    whatsappChannel?: string;
  };
}

export interface Page {
  slug: string;
  title: string;
  description: string;
  updated?: string;
  html: string;
}
