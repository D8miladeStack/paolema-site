import { useState } from "react";
import { data, Link } from "react-router";
import type { Route } from "./+types/category";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { ArticleCard, Media } from "~/components/Cards";
import { Icon } from "~/components/Icon";
import { Seo } from "~/components/Seo";
import { getArticles, getCategory, summary } from "~/lib/content.server";
import type { ArticleKind } from "~/lib/types";
import { useRootData } from "~/root";
import s from "./pages.module.css";

const FILTERS: { key: "all" | ArticleKind; label: string }[] = [
  { key: "all", label: "All" },
  { key: "review", label: "Reviews" },
  { key: "guide", label: "Guides" },
];

export async function loader({ params }: Route.LoaderArgs) {
  const category = getCategory(params.slug);
  if (!category) throw data(null, { status: 404 });
  const reviews = getArticles("review").filter((a) => a.category === category.slug).map(summary);
  const guides = getArticles("guide").filter((a) => a.category === category.slug).map(summary);
  const featuredGuide = guides.find((g) => g.slug === category.featuredGuide);
  const posts = [...reviews, ...guides]
    .filter((p) => p.slug !== featuredGuide?.slug)
    .sort((a, b) => (b.date > a.date ? 1 : -1));
  return { category, posts, featuredGuide, counts: { reviews: reviews.length, guides: guides.length } };
}

export default function CategoryPage({ loaderData }: Route.ComponentProps) {
  const { settings, categories } = useRootData();
  const { category, posts, featuredGuide, counts } = loaderData;
  const [filter, setFilter] = useState<"all" | ArticleKind>("all");
  const [limit, setLimit] = useState(8);
  const filtered = filter === "all" ? posts : posts.filter((p) => p.kind === filter);

  return (
    <>
      <Seo
        siteUrl={settings.siteUrl}
        siteName={settings.siteName}
        title={`${category.name} equipment: research, explainers and reviews`}
        description={category.description}
        path={`/category/${category.slug}`}
      />

      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: `${category.name} equipment` }]} />
            <h1>{category.name} equipment</h1>
            <p>{category.description}</p>
          </div>
          <div className={s.statRow}>
            <span className={s.stat}>
              <strong>{counts.reviews}</strong>
              {counts.reviews === 1 ? "review" : "reviews"}
            </span>
            <span className={s.stat}>
              <strong>{counts.guides}</strong>
              {counts.guides === 1 ? "guide" : "guides"}
            </span>
          </div>
        </div>
      </section>

      <div className={s.filterBar}>
        <div className={`container ${s.filterInner}`}>
          <span className={s.filterLabel}>Show:</span>
          <div className="pill-row" role="group" aria-label="Filter articles">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" className="pill pill--blue" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <span className={s.sortNote}>
            Sorted by: <strong>Most recent</strong>
          </span>
        </div>
      </div>

      <div className={`container ${s.withAside}`}>
        <div className={s.withAsideMain}>
          {featuredGuide && filter !== "review" && (
            <Link to={featuredGuide.url} className={s.startHere} prefetch="intent">
              <Media src={featuredGuide.hero} alt={featuredGuide.heroAlt} icon={category.icon} className={s.startMedia} iconSize={96} />
              <div className={s.startBody}>
                <span className="eyebrow">Start here · Explainer</span>
                <h2>{featuredGuide.title}</h2>
                {featuredGuide.dek && <p>{featuredGuide.dek}</p>}
                <span className={s.startCta}>Read the guide →</span>
              </div>
            </Link>
          )}

          {filtered.length > 0 ? (
            <div className={s.cardGrid2}>
              {filtered.slice(0, limit).map((p) => (
                <ArticleCard key={p.url} a={p} icon={category.icon} tag={p.kind === "review" ? "Review" : "Guide"} />
              ))}
            </div>
          ) : (
            <p className={s.empty}>New {category.name.toLowerCase()} articles are on the way. Subscribe below to hear when they're published.</p>
          )}
          {filtered.length > limit && (
            <button type="button" className={`btn btn--outline ${s.loadMore}`} onClick={() => setLimit((n) => n + 8)}>
              Load more articles
            </button>
          )}
        </div>

        <aside className={s.asideCol}>
          {category.devices.length > 0 && (
            <div className={s.sideCard}>
              <span className={s.sideLabel}>Devices in this category</span>
              <ul className={s.deviceList}>
                {category.devices.map((d) => (
                  <li key={d}>
                    <Link to={`/search?q=${encodeURIComponent(d)}`}>
                      {d}
                      <Icon name="arrow" size={16} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className={s.sideNavy}>
            <Icon name="shield" size={28} />
            <strong>How we research</strong>
            <span>Every article is sourced, labelled with how it was researched and re-dated when refreshed. No sponsors, no paid rankings.</span>
            <Link to="/methodology">Our research methodology →</Link>
          </div>
          <div className={s.sideCard}>
            <span className={s.sideLabel}>Other categories</span>
            <ul className={s.deviceList}>
              {categories
                .filter((c) => c.slug !== category.slug)
                .map((c) => (
                  <li key={c.slug}>
                    <Link to={`/category/${c.slug}`}>
                      {c.name}
                      <Icon name="arrow" size={16} />
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
