/**
 * Runs after `react-router build`:
 *  1. copies the pre-rendered 404 page to 404.html (Netlify serves it for unknown URLs)
 *  2. writes sitemap.xml and robots.txt from the content folder
 *  3. builds the Pagefind search index over the static HTML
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
const settings = matter(`---\n${fs.readFileSync(path.join(CONTENT, "settings.yml"), "utf8")}\n---`).data;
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
  { loc: "/updates" },
  ...entries("reviews", "/reviews"),
  ...entries("guides", "/guides"),
  ...entries("updates", "/updates"),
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

// 3. search index
execSync(`npx pagefind --site "${OUT}"`, { stdio: "inherit" });
