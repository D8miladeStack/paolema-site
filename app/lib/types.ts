export type ArticleKind = "review" | "guide" | "update";

export const KIND_PATH: Record<ArticleKind, string> = {
  review: "reviews",
  guide: "guides",
  update: "health-tips",
};

export const KIND_LABEL: Record<ArticleKind, string> = {
  review: "Product review",
  guide: "Explainer",
  update: "Health tip",
};

/** Explainers: Classic (the original look, no extra block) or one of four formats with its own block near the top. */
export type ExplainerFormat = "classic" | "how" | "steps" | "checklist" | "myths";

export const FORMAT_LABEL: Record<ExplainerFormat, string> = {
  classic: "Classic",
  how: "How it works",
  steps: "Step by step",
  checklist: "Checklist",
  myths: "Myth or fact",
};

/** Health tips come in three types, each with its own colour and blocks. Older entries without a type show as News. */
export type TipType = "tip" | "news" | "safety";

export const TIP_TYPE_LABEL: Record<TipType, string> = {
  tip: "Tip",
  news: "News",
  safety: "Safety notice",
};

/** On/off switches set in admin → Site settings → Features. Off means the feature's pages, links and buttons don't appear. */
export interface Features {
  comments: boolean;
  library: boolean;
  glossary: boolean;
  voting: boolean;
  saveForLater: boolean;
  feedback: boolean;
  emailUpdates: boolean;
  readingProgress: boolean;
}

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
  /** Health tips only. */
  tipType?: TipType;
  /** Health tips only: the official body the tip comes from. */
  sourceName?: string;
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
  /** Explainers: the chosen format and its block. Empty lists mean no block (a plain explainer). */
  format?: ExplainerFormat;
  explainer?: {
    diagram?: string;
    diagramAlt: string;
    parts: { name: string; text: string }[];
    steps: { title: string; text: string; image?: string; imageAlt: string }[];
    checklist: { item: string; why: string }[];
    myths: { myth: string; fact: string; source: string }[];
  };
  /** Health tips: link to the original page at the source. */
  sourceUrl?: string;
  /** Health tips by type: Tip → steps; News → what happened / what it means; Safety notice → who is affected / what to do. */
  tip?: { steps: string[]; whatHappened: string; whatItMeans: string; whoAffected: string; whatToDo: string };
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
  /** On/off switches for optional features (admin → Site settings → Features). */
  features: Features;
  /** Public connection details for the comments database (Supabase). Both values are designed to be public. */
  community?: { supabaseUrl: string; supabaseKey: string };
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

/* ---------- research pipeline ---------- */

export type PipelineStatus = "backlog" | "planned" | "research" | "review" | "published";

export const PIPELINE_LABEL: Record<Exclude<PipelineStatus, "backlog">, string> = {
  planned: "Planned",
  research: "In research",
  review: "Under review",
  published: "Published",
};

export interface PipelineTopic {
  /** Stable id from the title, used for votes. */
  key: string;
  title: string;
  summary: string;
  status: Exclude<PipelineStatus, "backlog">;
  categoryName?: string;
  /** Link to the published article, when there is one. */
  url?: string;
}

/* ---------- glossary ---------- */

export interface GlossaryTerm {
  slug: string;
  term: string;
  aliases: string[];
  /** One- or two-sentence definition, shown in pop-ups. */
  short: string;
  /** Optional longer explanation for the glossary page. */
  html: string;
  /** Articles that mention the term. */
  usedIn: { url: string; title: string }[];
}
