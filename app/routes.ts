import fs from "node:fs";
import path from "node:path";
import { type RouteConfig, index, route } from "@react-router/dev/routes";
import matter from "gray-matter";

/** Feature switches from content/settings.yml: a switched-off feature's pages are not built at all. */
const features: Record<string, unknown> =
  matter(`---\n${fs.readFileSync(path.join(process.cwd(), "content", "settings.yml"), "utf8")}\n---`).data.features ?? {};
const on = (k: string) => features[k] === true;

/**
 * True when a content folder has at least one published (non-draft) article. With pre-rendering and no server,
 * an article route with nothing to render would fail the build, so it is only added once it has content.
 */
function hasPublished(folder: string): boolean {
  const dir = path.join(process.cwd(), "content", folder);
  if (!fs.existsSync(dir)) return false;
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .some((f) => !/^draft:\s*true\s*$/m.test(fs.readFileSync(path.join(dir, f), "utf8")));
}

export default [
  index("routes/home.tsx"),

  route("reviews", "routes/listing.tsx", { id: "reviews-index" }),
  route("guides", "routes/listing.tsx", { id: "guides-index" }),
  route("health-tips", "routes/listing.tsx", { id: "updates-index" }),

  ...(hasPublished("reviews") ? [route("reviews/:slug", "routes/article.tsx", { id: "review" })] : []),
  ...(hasPublished("guides") ? [route("guides/:slug", "routes/article.tsx", { id: "guide" })] : []),
  ...(hasPublished("updates") ? [route("health-tips/:slug", "routes/article.tsx", { id: "update" })] : []),

  route("category/:slug", "routes/category.tsx"),
  route("authors/:slug", "routes/author.tsx"),
  route("search", "routes/search.tsx"),

  route("about", "routes/page.tsx", { id: "page-about" }),
  route("methodology", "routes/page.tsx", { id: "page-methodology" }),
  route("request-research", "routes/page.tsx", { id: "page-request-research" }),
  route("community-guidelines", "routes/page.tsx", { id: "page-community-guidelines" }),
  route("research-pipeline", "routes/pipeline.tsx"),
  route("admin/comments", "routes/admin-comments.tsx"),
  ...(on("library") ? [route("library", "routes/library.tsx")] : []),
  ...(on("glossary") ? [route("glossary", "routes/glossary.tsx")] : []),
  ...(on("saveForLater") ? [route("saved", "routes/saved.tsx")] : []),
  route("disclosure", "routes/page.tsx", { id: "page-disclosure" }),
  route("privacy", "routes/page.tsx", { id: "page-privacy" }),
  route("medical-disclaimer", "routes/page.tsx", { id: "page-medical-disclaimer" }),
  route("contact", "routes/page.tsx", { id: "page-contact" }),
  route("terms", "routes/page.tsx", { id: "page-terms" }),

  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
