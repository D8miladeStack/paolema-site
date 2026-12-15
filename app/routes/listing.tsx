import { useState } from "react";
import type { Route } from "./+types/listing";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { ArticleCard } from "~/components/Cards";
import { Seo } from "~/components/Seo";
import { getArticles, summary } from "~/lib/content.server";
import type { ArticleKind } from "~/lib/types";
import { requestPath } from "~/lib/format";
import { useRootData } from "~/root";
import s from "./pages.module.css";

const META: Record<string, { kind: ArticleKind; title: string; intro: string }> = {
  reviews: {
    kind: "review",
    title: "Product reviews",
    intro: "Evidence-aware reviews of medical devices: what they do, what the specifications mean and what the evidence shows.",
  },
  guides: {
    kind: "guide",
    title: "Explainers",
    intro: "How medical equipment works, what affects its accuracy and what to check, in plain language.",
  },
  "health-tips": {
    kind: "update",
    title: "Health tips",
    intro: "Everyday health, from trusted sources. Short tips, news and safety notices from official health bodies, kept separate from our equipment research.",
  },
};

export async function loader({ request }: Route.LoaderArgs) {
  const segment = requestPath(request).split("/")[1] ?? "reviews";
  const meta = META[segment] ?? META.reviews!;
  return { segment, ...meta, items: getArticles(meta.kind).map(summary) };
}

export default function Listing({ loaderData }: Route.ComponentProps) {
  const { settings, categories } = useRootData();
  const { segment, kind, title, intro, items } = loaderData;
  const used = categories.filter((c) => items.some((i) => i.category === c.slug));
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(12);
  const shown = filter === "all" ? items : items.filter((i) => i.category === filter);
  const iconOf = (slug?: string) => categories.find((c) => c.slug === slug)?.icon;

  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title={title} description={intro} path={`/${segment}`} />
      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: title }]} />
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          <div className={s.statRow}>
            <span className={s.stat}>
              <strong>{items.length}</strong>
              {kind === "update" ? (items.length === 1 ? "health tip" : "health tips") : items.length === 1 ? "article" : "articles"}
            </span>
          </div>
        </div>
      </section>

      {kind !== "update" && used.length > 1 && (
        <div className={s.filterBar}>
          <div className={`container ${s.filterInner}`}>
            <span className={s.filterLabel}>Category:</span>
            <div className="pill-row" role="group" aria-label="Filter by category">
              <button type="button" className="pill pill--blue" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                All
              </button>
              {used.map((c) => (
                <button key={c.slug} type="button" className="pill pill--blue" aria-pressed={filter === c.slug} onClick={() => setFilter(c.slug)}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={`container ${s.listingBody}`}>
        {shown.length > 0 ? (
          <div className={s.cardGrid}>
            {shown.slice(0, limit).map((a) => (
              <ArticleCard key={a.url} a={a} icon={iconOf(a.category)} />
            ))}
          </div>
        ) : (
          <p className={s.empty}>Nothing here yet — new articles are on the way.</p>
        )}
        {shown.length > limit && (
          <button type="button" className={`btn btn--outline ${s.loadMore}`} onClick={() => setLimit((n) => n + 12)}>
            Load more
          </button>
        )}
      </div>
    </>
  );
}
