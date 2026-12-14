import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/home";
import { ArticleCard, CategoryTile, GuideRow, Media, TrustStrip, UpdateItem } from "~/components/Cards";
import { Icon } from "~/components/Icon";
import { Seo } from "~/components/Seo";
import { ComingUpNext } from "~/components/Research";
import { getAllSummaries, getArticles, getCategories, getPipeline, getSettings, summary } from "~/lib/content.server";
import { useRootData } from "~/root";
import s from "./pages.module.css";

export async function loader() {
  const settings = getSettings();
  const reviews = getArticles("review").map(summary);
  // Feature the chosen review; with no reviews published yet, feature the newest guide or update instead.
  const featured =
    reviews.find((r) => r.slug === settings.featuredReview) ??
    reviews.find((r) => r.featured) ??
    reviews[0] ??
    getArticles("guide").map(summary)[0] ??
    getAllSummaries()[0];
  const featuredFull = featured ? getArticles(featured.kind).find((r) => r.slug === featured.slug) : undefined;
  return {
    featured,
    featuredBy: featuredFull?.authorProfile?.name,
    featuredReviewer: featuredFull?.reviewerProfile
      ? `${featuredFull.reviewerProfile.name}${featuredFull.reviewerProfile.credentials ? `, ${featuredFull.reviewerProfile.credentials}` : ""}`
      : undefined,
    reviews: reviews.filter((r) => r.slug !== featured?.slug).slice(0, 9),
    guides: getArticles("guide").map(summary).slice(0, 3),
    updates: getArticles("update").map(summary).slice(0, 3),
    categories: getCategories(),
    comingUp: getPipeline()
      .filter((t) => t.status !== "published")
      .slice(0, 3),
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { settings } = useRootData();
  const { featured, featuredBy, featuredReviewer, reviews, guides, updates, categories, comingUp } = loaderData;
  const iconOf = (slug?: string) => categories.find((c) => c.slug === slug)?.icon;

  const filters = useMemo(() => {
    const used = new Set(reviews.map((r) => r.category));
    return categories.filter((c) => used.has(c.slug));
  }, [reviews, categories]);
  const [filter, setFilter] = useState("all");
  const shown = (filter === "all" ? reviews : reviews.filter((r) => r.category === filter)).slice(0, 3);

  return (
    <>
      <Seo
        siteUrl={settings.siteUrl}
        siteName={settings.siteName}
        title={`${settings.siteName} — ${settings.tagline} Independent medical equipment research`}
        description={settings.description}
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: settings.siteName,
          url: settings.siteUrl,
          potentialAction: {
            "@type": "SearchAction",
            target: `${settings.siteUrl}/search?q={query}`,
            "query-input": "required name=query",
          },
        }}
      />

      <section className={s.hero}>
        <div className={`container ${s.heroGrid}`}>
          <div className={s.heroCopy}>
            <span className="eyebrow eyebrow--cyan">{settings.heroEyebrow}</span>
            <h1>{settings.heroTitle}</h1>
            <p className={s.heroIntro}>{settings.heroIntro}</p>
            <p className={s.heroTagline}>{settings.tagline}</p>
            <div className={s.heroActions}>
              {featured && (
                <Link to={featured.url} className="btn btn--primary btn--lg">
                  Read the latest research <Icon name="arrow" size={18} />
                </Link>
              )}
              <Link to="/request-research" className="btn btn--ghost-light btn--lg">
                Suggest a topic
              </Link>
            </div>
          </div>

          {featured && (
            <Link to={featured.url} className={s.featureCard} prefetch="intent">
              <Media src={featured.hero} alt={featured.heroAlt} icon={iconOf(featured.category)} className={s.featureMedia} iconSize={120}>
                <span className={s.featureTag}>{featured.kind === "review" ? "Featured review" : featured.kind === "guide" ? "Featured explainer" : "Featured update"}</span>
              </Media>
              <div className={s.featureBody}>
                <span className={s.featureCat}>{featured.categoryName ?? featured.topic}</span>
                <h2>{featured.title}</h2>
                <div className={s.featureMeta}>
                  {featuredBy && <span>By {featuredBy}</span>}
                  {featuredReviewer && <span>Reviewed by {featuredReviewer}</span>}
                  <span>{featured.readMinutes} min read</span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      <TrustStrip items={settings.trustStrip} />

      <ComingUpNext topics={comingUp} />

      <section className="container section" aria-labelledby="cat-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">Explore by category</span>
            <h2 id="cat-title">Six categories, one trusted source</h2>
          </div>
        </div>
        <div className={s.catGrid}>
          {categories.map((c, i) => (
            <CategoryTile key={c.slug} c={c} active={i === 0} />
          ))}
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="container section" aria-labelledby="latest-title">
          <div className="section-head">
            <div>
              <span className="eyebrow">Latest reviews</span>
              <h2 id="latest-title">Researched, explained, sourced</h2>
            </div>
            <div className="pill-row" role="group" aria-label="Filter reviews by category">
              <button type="button" className="pill" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                All
              </button>
              {filters.map((c) => (
                <button key={c.slug} type="button" className="pill" aria-pressed={filter === c.slug} onClick={() => setFilter(c.slug)}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className={s.cardGrid}>
            {shown.map((r) => (
              <ArticleCard key={r.slug} a={r} icon={iconOf(r.category)} />
            ))}
          </div>
          <Link to="/reviews" className={`section-link ${s.moreLink}`}>
            All reviews →
          </Link>
        </section>
      )}

      <section className={`container section ${s.split}`}>
        <div className={s.splitMain} aria-labelledby="guides-title">
          <span className="eyebrow">Explainers</span>
          <h2 id="guides-title" className={s.splitTitle}>
            How the equipment works
          </h2>
          <div className={s.guideList}>
            {guides.map((g, i) => (
              <GuideRow key={g.slug} a={g} index={i} />
            ))}
            {guides.length === 0 && <p className={s.emptyNote}>More explainers are on the way.</p>}
          </div>
        </div>
        <aside className={s.updatesPanel} aria-labelledby="updates-title">
          <span className="eyebrow eyebrow--cyan">Research updates</span>
          <h2 id="updates-title">What's changing in medical devices</h2>
          {updates.map((u) => (
            <UpdateItem key={u.slug} a={u} />
          ))}
          {updates.length === 0 && <p className={s.emptyNoteLight}>New research updates are on the way.</p>}
          <Link to="/updates" className={s.updatesAll}>
            All research updates →
          </Link>
        </aside>
      </section>
    </>
  );
}
