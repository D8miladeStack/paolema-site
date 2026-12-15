import fs from "node:fs";
import path from "node:path";
import type { Config } from "@react-router/dev/config";

/** Slugs of every published Markdown file in a content folder. */
function slugsIn(folder: string): string[] {
  const dir = path.join(process.cwd(), "content", folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .filter((f) => !/^draft:\s*true\s*$/m.test(fs.readFileSync(path.join(dir, f), "utf8")))
    .map((f) => f.replace(/\.md$/, ""));
}

export default {
  // No runtime server: every page is rendered to static HTML at build time.
  ssr: false,
  prerender: {
    concurrency: 4,
    async paths({ getStaticPaths }) {
      return [
        ...getStaticPaths(),
        "/404",
        ...slugsIn("reviews").map((s) => `/reviews/${s}`),
        ...slugsIn("guides").map((s) => `/guides/${s}`),
        ...slugsIn("updates").map((s) => `/health-tips/${s}`),
        ...slugsIn("categories").map((s) => `/category/${s}`),
        ...slugsIn("authors").map((s) => `/authors/${s}`),
      ];
    },
  },
} satisfies Config;
