import { useLoaderData } from "react-router";
import { useMemo, useState } from "react";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { ArticleCard } from "~/components/Cards";
import { Seo } from "~/components/Seo";
import { getAllSummaries, getCategories } from "~/lib/content.server";
import type { ArticleKind } from "~/lib/types";
import { KIND_LABEL } from "~/lib/types";
import { useRootData } from "~/root";
import s from "./pages.module.css";
import f from "./library.module.css";

export async function loader() {
  return { articles: getAllSummaries(), categories: getCategories() };
}

const KINDS: ArticleKind[] = ["review", "guide", "update"];
const PLURAL: Record<ArticleKind, string> = { review: "Reviews", guide: "Explainers", update: "Research updates" };

/** Research Library: everything PAOLEMA has published, filterable by type, category and words in the title. */
// Typed with useLoaderData, not +types: this route is only generated while its feature is switched on.
export default function Library() {
  const loaderData = useLoaderData<typeof loader>();
  const { settings } = useRootData();
  const { articles, categories } = loaderData;
  const [kind, setKind] = useState<ArticleKind | "all">("all");
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return articles.filter(
      (a) =>
        (kind === "all" || a.kind === kind) &&
        (cat === "all" || a.category === cat) &&
        words.every((w) => `${a.title} ${a.dek} ${a.categoryName ?? ""}`.toLowerCase().includes(w)),
    );
  }, [articles, kind, cat, q]);

  const usedCats = categories.filter((c) => articles.some((a) => a.category === c.slug));
  const title = "Research Library";
  const description = "Everything PAOLEMA has published: explainers, reviews and research updates, by equipment, technology and topic.";

  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title={title} description={description} path="/library" />
      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: title }]} />
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>
      </section>
      <div className="container section">
        <div className={f.tools}>
          <label className={f.search}>
            <span className="visually-hidden">Search the library</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the library" />
          </label>
          <div className={f.chips} role="group" aria-label="Type">
            <button type="button" aria-pressed={kind === "all"} onClick={() => setKind("all")}>
              All · {articles.length}
            </button>
            {KINDS.filter((k) => articles.some((a) => a.kind === k)).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {PLURAL[k]}
              </button>
            ))}
          </div>
          {usedCats.length > 1 && (
            <div className={f.chips} role="group" aria-label="Category">
              <button type="button" aria-pressed={cat === "all"} onClick={() => setCat("all")}>
                All categories
              </button>
              {usedCats.map((c) => (
                <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className={f.count} role="status">
          {shown.length} {shown.length === 1 ? "article" : "articles"}
        </p>
        {shown.length > 0 ? (
          <div className={s.cardGrid}>
            {shown.map((a) => (
              <ArticleCard key={a.url} a={a} icon={categories.find((c) => c.slug === a.category)?.icon} tag={KIND_LABEL[a.kind]} />
            ))}
          </div>
        ) : (
          <p className={f.empty}>Nothing matches. Try fewer words or another filter.</p>
        )}
      </div>
    </>
  );
}
