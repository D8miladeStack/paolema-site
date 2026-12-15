/**
 * Build-time content layer. Reads the Markdown and YAML files that the
 * Decap CMS admin writes to /content. Runs only in Node (loaders are executed
 * while pre-rendering), so nothing here ships to the browser.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { img } from "./format";
import { Marked, type Tokens } from "marked";
import type {
  Article,
  ArticleKind,
  ArticleSummary,
  Author,
  Category,
  Heading,
  Features,
  GlossaryTerm,
  Page,
  PipelineTopic,
  ResearchBasis,
  ExplainerFormat,
  Settings,
  TipType,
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

/* ---------- safety ---------- */

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Links in content may only be https/http, mailto, tel, site-relative or in-page. Anything else (javascript:, data:) is dropped. */
export function safeHref(href: unknown): string | undefined {
  const h = String(href ?? "").trim();
  if (!h) return undefined;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(h)) return h;
  if (/^(\/(?!\/)|#|\.{0,2}\/?[\w-])/.test(h) && !/^[a-z][a-z0-9+.-]*:/i.test(h)) return h;
  return undefined;
}

/** Outbound links that must be web pages (sellers, sources, social profiles). */
export function safeWebUrl(url: unknown): string {
  const u = String(url ?? "").trim();
  return /^https?:\/\//i.test(u) ? u : "";
}

/**
 * Markdown to HTML for content written in the admin. Raw HTML in the Markdown is shown as text, never run,
 * and links/images are limited to safe URLs, so a compromised or careless editor account cannot inject scripts.
 */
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
        const p = (this as { parser: { parseInline(t: Tokens.Generic[]): string } }).parser;
        const head = token.header.map((c) => `<th>${p.parseInline(c.tokens)}</th>`).join("");
        const body = token.rows
          .map((r) => `<tr>${r.map((c) => `<td>${p.parseInline(c.tokens)}</td>`).join("")}</tr>`)
          .join("");
        return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
      },
      link(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const href = safeHref(token.href);
        if (!href) return text;
        const external = /^https?:\/\//.test(href);
        const rel = external ? ' rel="noopener" target="_blank"' : "";
        return `<a href="${escapeHtml(href)}"${rel}>${text}</a>`;
      },
      blockquote(this: { parser: { parse(t: Tokens.Generic[]): string } }, token: Tokens.Blockquote) {
        const inner = this.parser.parse(token.tokens);
        // A quote that starts with a label becomes a coloured box (the admin's toolbar inserts these):
        // "Manufacturer claim:" keeps a maker's statement apart from independently established facts (Research Methodology);
        // "Tip:", "Warning:" and "Key takeaways:" are writing aids for explainers.
        const label = /^[*_\s]*(manufacturer claim|tip|warning|key takeaways)[*_\s]*:/i.exec(token.text.trim())?.[1]?.toLowerCase();
        if (!label) return `<blockquote>${inner}</blockquote>\n`;
        const strip = new RegExp(`^(<p>)\\s*(?:<(?:strong|em)>)?\\s*${label}\\s*:?\\s*(?:<\\/(?:strong|em)>)?\\s*:?\\s*`, "i");
        const body = inner.replace(strip, "$1").replace(/^<p>\s*<\/p>\s*/, "");
        const box: Record<string, [string, string]> = {
          "manufacturer claim": ["claim", "Manufacturer claim · not independently verified"],
          tip: ["callout callout--tip", "Tip"],
          warning: ["callout callout--warning", "Warning"],
          "key takeaways": ["callout callout--takeaways", "Key takeaways"],
        };
        const [cls, title] = box[label];
        const labelClass = label === "manufacturer claim" ? "claim-label" : "callout-label";
        return `<blockquote class="${cls}"><span class="${labelClass}">${title}</span>${body}</blockquote>\n`;
      },
      image(token: Tokens.Image) {
        const src = safeHref(token.href);
        if (!src) return escapeHtml(token.text);
        const tag = `<img src="${escapeHtml(img(src, 1200) ?? src)}" alt="${escapeHtml(token.text)}" loading="lazy" decoding="async" />`;
        // The image's Title (set in the admin's Image button) becomes a caption under the picture.
        return token.title ? `<figure class="figure">${tag}<figcaption>${escapeHtml(token.title)}</figcaption></figure>` : tag;
      },
      html(token: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(token.text);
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

/** Feature switches. Missing switches are off, except the reading progress bar, which was already live. */
export function readFeatures(f: any): Features {
  const on = (k: string, fallback = false) => (f && typeof f[k] === "boolean" ? f[k] : fallback);
  return {
    comments: on("comments"),
    library: on("library"),
    glossary: on("glossary"),
    voting: on("voting"),
    saveForLater: on("saveForLater"),
    feedback: on("feedback"),
    emailUpdates: on("emailUpdates"),
    readingProgress: on("readingProgress", true),
  };
}

function strings(v: unknown): string[] {
  return arr<unknown>(v).map((x) => String(x ?? "").trim()).filter(Boolean);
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
/** Accepts "+234 801 234 5678", "0801 234 5678" or "2348012345678" and returns digits for wa.me links. */
function normaliseWhatsApp(v: unknown): string | undefined {
  let n = String(v ?? "").replace(/\D/g, "");
  if (/^0\d{10}$/.test(n)) n = "234" + n.slice(1); // Nigerian local format
  return /^\d{8,15}$/.test(n) ? n : undefined;
}

/**
 * settings.yml is grouped into sections for the admin (identity, home, contact.social, analytics, advanced).
 * Older files were flat. Both shapes are accepted and flattened here, so a stale file can never break the build.
 */
export function flattenSettings(d: Record<string, any>): Record<string, any> {
  const pick = (o: unknown) => (o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, any>) : {});
  const contact = pick(d.contact);
  return {
    ...d,
    ...pick(d.identity),
    ...pick(d.home),
    ...pick(d.analytics),
    ...pick(d.advanced),
    social: contact.social ?? d.social,
    contact,
  };
}

export function getSettings(): Settings {
  if (settingsCache && !import.meta.env.DEV) return settingsCache;
  const raw = fs.readFileSync(path.join(ROOT, "settings.yml"), "utf8");
  const d = flattenSettings(matter(`---\n${raw}\n---`).data as Record<string, any>);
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
    features: readFeatures(d.features),
    community: (() => {
      const url = String(d.community?.supabaseUrl ?? "").trim().replace(/\/$/, "");
      const key = String(d.community?.supabaseKey ?? "").trim();
      // Only a Supabase project URL and a publishable (public) key are accepted, never a secret key.
      if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)) return undefined;
      if (!/^(sb_publishable_[A-Za-z0-9_-]{20,}|eyJ[A-Za-z0-9_.-]+)$/.test(key) || key.startsWith("sb_secret_")) return undefined;
      return { supabaseUrl: url, supabaseKey: key };
    })(),
    cfAnalyticsToken: /^[a-f0-9]{32}$/i.test(String(d.cfAnalyticsToken ?? "").trim()) ? String(d.cfAnalyticsToken).trim() : undefined,
    ga4Id: /^G-[A-Z0-9]{4,20}$/.test(String(d.ga4Id ?? "").trim()) ? String(d.ga4Id).trim() : undefined,
    social: arr<any>(d.social).map((x) => ({ label: String(x?.label ?? ""), url: safeWebUrl(x?.url) })),
    contact: {
      email: String(d.contact?.email ?? "").trim() || undefined,
      whatsapp: normaliseWhatsApp(d.contact?.whatsapp),
      whatsappMessage: String(d.contact?.whatsappMessage ?? "").trim() || "Hello PAOLEMA, I have a question.",
      whatsappChannel: /^https:\/\/(www\.)?whatsapp\.com\/channel\//.test(String(d.contact?.whatsappChannel ?? ""))
        ? String(d.contact.whatsappChannel).trim()
        : undefined,
    },
  };
  return settingsCache;
}

/**
 * Research pipeline topics from content/pipeline.yml, in the editor's order. Backlog topics are private and never
 * leave the build. A published topic links to its article only when that article exists and is not a draft.
 */
export function getPipeline(): PipelineTopic[] {
  const file = path.join(ROOT, "pipeline.yml");
  if (!fs.existsSync(file)) return [];
  const d = matter(`---\n${fs.readFileSync(file, "utf8")}\n---`).data as Record<string, any>;
  const live = new Set(getAllSummaries().map((a) => a.url));
  const categories = getCategories();
  const statuses = ["planned", "research", "review", "published"] as const;
  return arr<any>(d.topics)
    .map((t): PipelineTopic | undefined => {
      const status = statuses.find((x) => x === t?.status);
      const title = String(t?.title ?? "").trim();
      if (!status || !title) return undefined;
      const url = String(t?.article ?? "").trim().replace(/\/$/, "");
      return {
        key: slugify(title).slice(0, 120) || "topic",
        title,
        summary: String(t?.summary ?? "").trim(),
        status,
        categoryName: categories.find((c) => c.slug === t?.category)?.name,
        url: status === "published" && live.has(url) ? url : undefined,
      };
    })
    .filter((t): t is PipelineTopic => Boolean(t));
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
    regulator: p.regulator ? String(p.regulator) : p.nafdacNumber ? "NAFDAC" : undefined,
    regNumber: p.regNumber ? String(p.regNumber) : p.nafdacNumber ? String(p.nafdacNumber) : undefined,
    sellers: arr<any>(p.sellers).map((s) => ({
      name: s.name ?? "",
      url: safeWebUrl(s.url),
      priceNgn: s.priceNgn ? String(s.priceNgn) : undefined,
      priceUsd: s.priceUsd ? String(s.priceUsd) : undefined,
      verified: iso(s.verified) || undefined,
    })).filter((s) => s.url),
  }));
  const comparison =
    d.comparison && arr(d.comparison.columns).length
      ? { columns: arr<string>(d.comparison.columns), rows: arr<any>(d.comparison.rows).map((r) => ({ cells: arr<string>(r.cells) })) }
      : undefined;

  // Section headings the page renders itself, added to the table of contents.
  const toc: Heading[] = [];
  if (picks.length) toc.push({ id: "our-picks", text: "Models discussed" });
  if (tested || arr(d.criteria).length) toc.push({ id: "how-we-tested", text: "How we chose" });
  toc.push(...headings);
  if (comparison) toc.push({ id: "comparison", text: "Side-by-side comparison" });
  if (arr(d.pros).length || arr(d.cons).length) toc.push({ id: "pros-and-cons", text: "Pros and cons" });
  if (strings(d.evidenceKnown).length || strings(d.evidenceUncertain).length || strings(d.evidenceUntested).length)
    toc.push({ id: "what-the-evidence-shows", text: "What the evidence shows" });
  if (kind !== "update") toc.push({ id: "check-regulatory-status", text: "Check the regulatory status" });
  const format: ExplainerFormat | undefined =
    kind === "guide" ? (["classic", "how", "steps", "checklist", "myths"].includes(d.format) ? d.format : "classic") : undefined;
  const txt = (v: unknown) => String(v ?? "").trim();
  const explainer =
    kind === "guide"
      ? {
          diagram: d.diagram || undefined,
          diagramAlt: txt(d.diagramAlt),
          parts: arr<any>(d.parts).map((x) => ({ name: txt(x?.name), text: txt(x?.text) })).filter((x) => x.name),
          steps: arr<any>(d.steps)
            .map((x) => ({ title: txt(x?.title), text: txt(x?.text), image: x?.image || undefined, imageAlt: txt(x?.imageAlt) }))
            .filter((x) => x.title),
          checklist: arr<any>(d.checklist).map((x) => ({ item: txt(x?.item), why: txt(x?.why) })).filter((x) => x.item),
          myths: arr<any>(d.myths).map((x) => ({ myth: txt(x?.myth), fact: txt(x?.fact), source: txt(x?.source) })).filter((x) => x.myth && x.fact),
        }
      : undefined;
  // The format's block goes first in "On this page", when it has content.
  const formatToc: Record<ExplainerFormat, [string, number]> = {
    classic: ["", 0],
    how: ["How it works", explainer?.parts.length ?? 0],
    steps: ["Step by step", explainer?.steps.length ?? 0],
    checklist: ["Checklist", explainer?.checklist.length ?? 0],
    myths: ["Myth or fact", explainer?.myths.length ?? 0],
  };
  if (format && formatToc[format][1] > 0) toc.unshift({ id: "format-block", text: formatToc[format][0] });
  const tipType: TipType | undefined = kind === "update" ? (["tip", "news", "safety"].includes(d.tipType) ? d.tipType : "news") : undefined;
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
    readMinutes: readMinutes(
      [
        body,
        d.howWeTested,
        d.whatHappened,
        d.whatItMeans,
        d.whoAffected,
        d.whatToDo,
        ...(kind === "update" ? strings(d.steps) : arr<any>(d.steps).flatMap((x) => [x?.title, x?.text])),
        ...arr<any>(d.parts).flatMap((x) => [x?.name, x?.text]),
        ...arr<any>(d.checklist).flatMap((x) => [x?.item, x?.why]),
        ...arr<any>(d.myths).flatMap((x) => [x?.myth, x?.fact]),
      ].filter(Boolean).join(" "),
    ),
    author: d.author || undefined,
    featured: Boolean(d.featured),
    tipType,
    format,
    explainer,
    sourceName: kind === "update" ? String(d.sourceName ?? "").trim() || undefined : undefined,
    sourceUrl: kind === "update" ? safeWebUrl(d.sourceUrl) || undefined : undefined,
    tip:
      kind === "update"
        ? {
            steps: strings(d.steps),
            whatHappened: String(d.whatHappened ?? "").trim(),
            whatItMeans: String(d.whatItMeans ?? "").trim(),
            whoAffected: String(d.whoAffected ?? "").trim(),
            whatToDo: String(d.whatToDo ?? "").trim(),
          }
        : undefined,
    html,
    headings: toc,
    authorProfile: getAuthor(d.author),
    reviewerProfile: getAuthor(d.reviewer),
    seoTitle: d.seoTitle || undefined,
    seoDescription: d.seoDescription || undefined,
    regChecked: Boolean(d.regChecked ?? d.nafdacChecked),
    researchBasis: (() => {
      const basis = arr<string>(d.researchBasis).filter((b): b is ResearchBasis => b === "desk" || b === "hands-on" || b === "lab");
      return basis.length ? basis : (["desk"] as ResearchBasis[]);
    })(),
    evidence: {
      known: strings(d.evidenceKnown),
      uncertain: strings(d.evidenceUncertain),
      untested: strings(d.evidenceUntested),
    },
    picks,
    howWeTestedHtml: tested,
    criteria: arr(d.criteria),
    comparison,
    pros: arr(d.pros),
    cons: arr(d.cons),
    faqs: arr(d.faqs),
    keyPoints: arr(d.keyPoints),
    sources: arr<any>(d.sources).map((x) => ({ label: String(x?.label ?? ""), url: safeWebUrl(x?.url) })),
    corrections: arr<any>(d.corrections)
      .map((x) => ({ date: iso(x?.date), note: String(x?.note ?? "").trim() }))
      .filter((x) => x.note)
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

export function summary(a: Article): ArticleSummary {
  const { kind, slug, url, title, dek, category, categoryName, topic, badge, hero, heroAlt, date, lastReviewed, readMinutes, author, featured, tipType, sourceName } = a;
  return { kind, slug, url, title, dek, category, categoryName, topic, badge, hero, heroAlt, date, lastReviewed, readMinutes, author, featured, tipType, sourceName };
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

/* ---------- glossary ---------- */

let glossaryCache: GlossaryTerm[] | undefined;

/** Glossary terms from content/glossary, alphabetical, each with the published articles that mention it. */
export function getGlossary(): GlossaryTerm[] {
  if (glossaryCache) return glossaryCache;
  const dir = path.join(ROOT, "glossary");
  if (!fs.existsSync(dir)) return (glossaryCache = []);
  const articles = (["review", "guide", "update"] as ArticleKind[]).flatMap((k) => getArticles(k));
  glossaryCache = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      const term = String(data.term ?? "").trim();
      const aliases = strings(data.aliases);
      const names = [term, ...aliases].filter(Boolean);
      return {
        slug: f.replace(/\.md$/, ""),
        term,
        aliases,
        short: String(data.short ?? "").trim(),
        html: content.trim() ? markdown(content).html : "",
        usedIn: articles
          .filter((a) => names.some((n) => termRegex(n).test(stripTags(a.html))))
          .map((a) => ({ url: a.url, title: a.title })),
      };
    })
    .filter((t) => t.term && t.short)
    .sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  return glossaryCache;
}

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, " ");
}

function termRegex(name: string, flags = "i") {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])(${esc})(?![\\p{L}\\p{N}])`, `${flags}u`);
}

/**
 * Marks the first mention of each glossary term in an article with a pop-up definition. Text inside links, headings,
 * code, buttons and existing pop-ups is left alone. Runs at build time, so readers get plain HTML.
 */
export function addGlossaryPopups(html: string, terms: GlossaryTerm[]): string {
  if (!terms.length) return html;
  const done = new Set<string>();
  const skip = /^(a|h[1-6]|code|pre|button|script|style|figcaption)$/i;
  let depth = 0;
  return html
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (part.startsWith("<")) {
        const m = /^<(\/?)([a-z0-9]+)/i.exec(part);
        if (m && skip.test(m[2]) && !part.endsWith("/>")) depth += m[1] ? -1 : 1;
        return part;
      }
      if (depth > 0 || !part.trim()) return part;
      // Inserted pop-ups are swapped for placeholders until the end, so a definition's own words are never matched.
      const inserted: string[] = [];
      let out = part;
      for (const t of terms) {
        if (done.has(t.slug)) continue;
        for (const name of [t.term, ...t.aliases]) {
          const re = termRegex(escapeHtml(name));
          if (!re.test(out)) continue;
          out = out.replace(re, (_all, pre: string, word: string) => {
            inserted.push(
              `<span class="gloss" tabindex="0">${word}<span class="gloss-pop" role="tooltip" data-pagefind-ignore><strong>${escapeHtml(t.term)}</strong> ${escapeHtml(t.short)} <a href="/glossary#${t.slug}">Glossary →</a></span></span>`,
            );
            return `${pre}\u0000${inserted.length - 1}\u0000`;
          });
          done.add(t.slug);
          break;
        }
      }
      return out.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => inserted[Number(i)]);
    })
    .join("");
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
