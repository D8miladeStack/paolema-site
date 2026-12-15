/**
 * Runs after `react-router build`:
 *  1. copies the pre-rendered 404 page to 404.html (Netlify serves it for unknown URLs)
 *  2. writes sitemap.xml and robots.txt from the content folder
 *  3. writes feed.xml (RSS 2.0) with the latest 30 reviews, explainers and health tips
 *  4. builds the Pagefind search index over the static HTML
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const OUT = path.resolve("build/client");
const CONTENT = path.resolve("content");

// 1. 404 page
const notFound = path.join(OUT, "404", "index.html");
if (fs.existsSync(notFound)) {
  fs.copyFileSync(notFound, path.join(OUT, "404.html"));
  fs.rmSync(path.join(OUT, "404"), { recursive: true, force: true });
  fs.rmSync(path.join(OUT, "404.data"), { force: true });
}

// 2. sitemap.xml
const rawSettings = matter(`---\n${fs.readFileSync(path.join(CONTENT, "settings.yml"), "utf8")}\n---`).data;
// settings.yml may be grouped (identity, home, ...) or flat (older files): read both.
const settings = { ...rawSettings, ...(rawSettings.identity || {}), ...(rawSettings.home || {}) };
const site = String(settings.siteUrl || "").replace(/\/$/, "");

function entries(folder, prefix) {
  const dir = path.join(CONTENT, folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({ slug: f.replace(/\.md$/, ""), data: matter(fs.readFileSync(path.join(dir, f), "utf8")).data }))
    .filter(({ data }) => !data.draft)
    .map(({ slug, data }) => {
      const d = data.lastReviewed || data.updated || data.date;
      return { loc: `${prefix}/${slug}`, lastmod: d ? new Date(d).toISOString().slice(0, 10) : undefined };
    });
}

const urls = [
  { loc: "/" },
  { loc: "/reviews" },
  { loc: "/guides" },
  { loc: "/health-tips" },
  { loc: "/research-pipeline" },
  ...(settings.features?.library === true ? [{ loc: "/library" }] : []),
  ...(settings.features?.glossary === true ? [{ loc: "/glossary" }] : []),
  ...entries("reviews", "/reviews"),
  ...entries("guides", "/guides"),
  ...entries("updates", "/health-tips"),
  ...entries("categories", "/category"),
  ...entries("authors", "/authors"),
  ...entries("pages", ""),
];

const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls
    .map((u) => `  <url><loc>${site}${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`)
    .join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(OUT, "sitemap.xml"), xml);
console.log(`postbuild: sitemap.xml with ${urls.length} URLs`);

fs.writeFileSync(
  path.join(OUT, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${site}/sitemap.xml\n`,
);

// 3. RSS feed
const esc = (s) => String(s ?? "").replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);
const feedItems = [
  ["reviews", "/reviews", "Review"],
  ["guides", "/guides", "Explainer"],
  ["updates", "/health-tips", "Health tip"],
]
  .flatMap(([folder, prefix, kind]) => {
    const dir = path.join(CONTENT, folder);
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .map((f) => ({ slug: f.replace(/\.md$/, ""), data: matter(fs.readFileSync(path.join(dir, f), "utf8")).data }))
      .filter(({ data }) => !data.draft && data.date)
      .map(({ slug, data }) => ({ url: `${site}${prefix}/${slug}`, title: data.title, dek: data.dek, kind, date: new Date(data.date) }));
  })
  .sort((a, b) => b.date - a.date)
  .slice(0, 30);
const rss =
  `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n` +
  `  <title>${esc(settings.siteName || "PAOLEMA")}</title>\n  <link>${site}/</link>\n` +
  `  <description>${esc(settings.description)}</description>\n  <language>en</language>\n` +
  `  <atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml"/>\n` +
  feedItems
    .map(
      (i) =>
        `  <item>\n    <title>${esc(i.title)}</title>\n    <link>${i.url}</link>\n    <guid isPermaLink="true">${i.url}</guid>\n` +
        `    <pubDate>${i.date.toUTCString()}</pubDate>\n    <category>${i.kind}</category>\n    <description>${esc(i.dek)}</description>\n  </item>\n`,
    )
    .join("") +
  `</channel>\n</rss>\n`;
fs.writeFileSync(path.join(OUT, "feed.xml"), rss);
console.log(`postbuild: feed.xml with ${feedItems.length} items`);

// 4. public comments-database details for the admin's "comments waiting" count (both values are public by design)
{
  const c = (rawSettings.advanced && rawSettings.advanced.community) || rawSettings.community || {};
  const url = String(c.supabaseUrl || "").trim().replace(/\/$/, "");
  const key = String(c.supabaseKey || "").trim();
  const ok = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) && /^sb_publishable_/.test(key);
  fs.mkdirSync(path.join(OUT, "admin"), { recursive: true });
  fs.writeFileSync(path.join(OUT, "admin", "community.json"), JSON.stringify(ok ? { supabaseUrl: url, supabaseKey: key } : {}));
}

// 5. search index
execSync(`npx pagefind --site "${OUT}"`, { stdio: "inherit" });
