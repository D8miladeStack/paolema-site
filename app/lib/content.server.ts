/**
 * Build-time content layer. Reads the Markdown and YAML files that the
 * Decap CMS admin writes to /content. Runs only in Node (loaders are executed
 * while pre-rendering), so nothing here ships to the browser.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked, type Tokens } from "marked";
import type {
  Article,
  ArticleKind,
  ArticleSummary,
  Author,
  Category,
  Heading,
  Page,
  Settings,
} from "./types";
import { KIND_PATH } from "./types";

const ROOT = path.join(process.cwd(), "content");

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function markdown(src: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  const md = new Marked({
    gfm: true,
    renderer: {
      heading(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        const id = slugify(token.text);
        if (token.depth === 2) headings.push({ id, text: token.text });
        return `<h${token.depth} id="${id}">${inner}</h${token.depth}>\n`;
      },
      table(this: unknown, token: Tokens.Table) {
        const head = token.header.map((c) => `<th>${c.text}</th>`).join("");
        const body = token.rows
          .map((r) => `<tr>${r.map((c) => `<td>${c.text}</td>`).join("")}</tr>`)
          .join("");
        return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
      },
      link(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const external = /^https?:\/\//.test(token.href);
        const rel = external ? ' rel="noopener" target="_blank"' : "";
        return `<a href="${token.href}"${rel}>${text}</a>`;
      },
    },
  });
  const html = md.parse(src || "", { async: false }) as string;
  return { html, headings };
}

function iso(value: unknown): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function readMinutes(text: string): number {
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
}

function arr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function readDir(folder: string) {
  const dir = path.join(ROOT, folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const parsed = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return { slug: f.replace(/\.md$/, ""), data: parsed.data as Record<string, any>, body: parsed.content };
    });
}

/* ---------- settings, categories, authors ---------- */

let settingsCache: Settings | undefined;
export function getSettings(): Settings {
  if (settingsCache && !import.meta.env.DEV) return settingsCache;
  const raw = fs.readFileSync(path.join(ROOT, "settings.yml"), "utf8");
  const d = matter(`---\n${raw}\n---`).data as Record<string, any>;
  settingsCache = {
    siteName: d.siteName ?? "PAOLEMA",
    tagline: d.tagline ?? "",
    siteUrl: String(d.siteUrl ?? "").replace(/\/$/, ""),
    description: d.description ?? "",
    heroEyebrow: d.heroEyebrow ?? "",
    heroTitle: d.heroTitle ?? "",
    heroIntro: d.heroIntro ?? "",
    featuredReview: d.featuredReview || undefined,
    trustStrip: arr<string>(d.trustStrip),
    newsletter: {
      title: d.newsletter?.title ?? "",
      text: d.newsletter?.text ?? "",
      formAction: d.newsletter?.formAction ?? "",
      emailField: d.newsletter?.emailField || "email",
    },
    affiliateMode: Boolean(d.affiliateMode),
    ga4Id: d.ga4Id || undefined,
    social: arr(d.social),
  };
  return settingsCache;
}

export function getCategories(): Category[] {
  return readDir("categories")
    .map(({ slug, data }) => ({
      slug,
      name: data.name ?? slug,
      icon: data.icon ?? "diagnostic",
      short: data.short ?? "",
      description: data.description ?? "",
      audience: data.audience ?? "",
      devices: arr<string>(data.devices),
      featuredGuide: data.featuredGuide || undefined,
      order: Number(data.order ?? 99),
    }))
    .sort((a, b) => a.order - b.order);
}

export function getCategory(slug: string): Category | undefined {
  return getCategories().find((c) => c.slug === slug);
}

export function getAuthors(): Author[] {
  return readDir("authors").map(({ slug, data }) => ({
    slug,
    name: data.name ?? slug,
    role: data.role ?? "",
    photo: data.photo || undefined,
    bio: data.bio ?? "",
    credentials: data.credentials || undefined,
    clinician: Boolean(data.clinician),
  }));
}

export function getAuthor(slug?: string): Author | undefined {
  if (!slug) return undefined;
  return getAuthors().find((a) => a.slug === slug);
}

/* ---------- articles ---------- */

const FOLDER: Record<ArticleKind, string> = { review: "reviews", guide: "guides", update: "updates" };

function toArticle(kind: ArticleKind, slug: string, d: Record<string, any>, body: string): Article {
  const categories = getCategories();
  const cat = categories.find((c) => c.slug === d.category);
  const { html, headings } = markdown(body);
  const tested = d.howWeTested ? markdown(String(d.howWeTested)).html : undefined;
  const picks = arr<any>(d.picks).map((p) => ({
    badge: p.badge ?? "",
    name: p.name ?? "",
    why: p.why ?? "",
    image: p.image || undefined,
    nafdacNumber: p.nafdacNumber || undefined,
    sellers: arr<any>(p.sellers).map((s) => ({
      name: s.name ?? "",
      url: s.url ?? "",
      priceNgn: s.priceNgn ? String(s.priceNgn) : undefined,
      priceUsd: s.priceUsd ? String(s.priceUsd) : undefined,
      verified: iso(s.verified) || undefined,
    })),
  }));
  const comparison =
    d.comparison && arr(d.comparison.columns).length
      ? { columns: arr<string>(d.comparison.columns), rows: arr<any>(d.comparison.rows).map((r) => ({ cells: arr<string>(r.cells) })) }
      : undefined;

  // Section headings the page renders itself, added to the table of contents.
  const toc: Heading[] = [];
  if (picks.length) toc.push({ id: "our-picks", text: "Our picks at a glance" });
  if (tested || arr(d.criteria).length) toc.push({ id: "how-we-tested", text: "How we tested" });
  toc.push(...headings);
  if (comparison) toc.push({ id: "comparison", text: "Side-by-side comparison" });
  if (arr(d.pros).length || arr(d.cons).length) toc.push({ id: "pros-and-cons", text: "Pros and cons" });
  if (arr(d.faqs).length) toc.push({ id: "faqs", text: "Frequently asked questions" });

  return {
    kind,
    slug,
    url: `/${KIND_PATH[kind]}/${slug}`,
    title: d.title ?? slug,
    dek: d.dek ?? "",
    category: cat?.slug,
    categoryName: cat?.name,
    topic: d.topic || undefined,
    badge: d.badge || undefined,
    hero: d.hero || undefined,
    heroAlt: d.heroAlt || "",
    date: iso(d.date),
    lastReviewed: iso(d.lastReviewed) || iso(d.date),
    readMinutes: readMinutes(body + " " + (d.howWeTested ?? "")),
    author: d.author || undefined,
    featured: Boolean(d.featured),
    html,
    headings: toc,
    authorProfile: getAuthor(d.author),
    reviewerProfile: getAuthor(d.reviewer),
    seoTitle: d.seoTitle || undefined,
    seoDescription: d.seoDescription || undefined,
    nafdacChecked: Boolean(d.nafdacChecked),
    picks,
    howWeTestedHtml: tested,
    criteria: arr(d.criteria),
    comparison,
    pros: arr(d.pros),
    cons: arr(d.cons),
    faqs: arr(d.faqs),
    keyPoints: arr(d.keyPoints),
    sources: arr(d.sources),
  };
}

export function summary(a: Article): ArticleSummary {
  const { kind, slug, url, title, dek, category, categoryName, topic, badge, hero, heroAlt, date, lastReviewed, readMinutes, author, featured } = a;
  return { kind, slug, url, title, dek, category, categoryName, topic, badge, hero, heroAlt, date, lastReviewed, readMinutes, author, featured };
}

export function getArticles(kind: ArticleKind): Article[] {
  return readDir(FOLDER[kind])
    .filter(({ data }) => !data.draft)
    .map(({ slug, data, body }) => toArticle(kind, slug, data, body))
    .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
}

export function getAllSummaries(): ArticleSummary[] {
  return (["review", "guide", "update"] as ArticleKind[])
    .flatMap((k) => getArticles(k).map(summary))
    .sort((a, b) => (b.date > a.date ? 1 : -1));
}

export function getArticle(kind: ArticleKind, slug: string): Article | undefined {
  return getArticles(kind).find((a) => a.slug === slug);
}

/* ---------- static pages ---------- */

export function getPage(slug: string): Page | undefined {
  const file = path.join(ROOT, "pages", `${slug}.md`);
  if (!fs.existsSync(file)) return undefined;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? "",
    updated: iso(data.updated) || undefined,
    html: markdown(content).html,
  };
}
