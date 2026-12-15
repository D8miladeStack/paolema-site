import { useEffect, useState } from "react";
import { Form, Link, useSearchParams } from "react-router";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { Icon } from "~/components/Icon";
import { Seo } from "~/components/Seo";
import { useRootData } from "~/root";
import s from "./pages.module.css";

interface Hit {
  url: string;
  title: string;
  kind?: string;
  excerpt: string;
}

type Pagefind = {
  init: () => Promise<void>;
  search: (q: string) => Promise<{ results: { data: () => Promise<{ url: string; excerpt: string; meta: Record<string, string> }> }[] }>;
};

let pagefindPromise: Promise<Pagefind | null> | undefined;
function loadPagefind() {
  // Pagefind's index is generated after the build (npm run build), so it only exists in production builds.
  const path = "/pagefind/pagefind.js";
  pagefindPromise ??= import(/* @vite-ignore */ path)
    .then(async (pf: Pagefind) => {
      await pf.init();
      return pf;
    })
    .catch(() => null);
  return pagefindPromise;
}

export default function SearchPage() {
  const { settings } = useRootData();
  const [params] = useSearchParams();
  // The page is pre-rendered without a query, so read it only after hydration to keep server and client HTML identical.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const q = hydrated ? (params.get("q") ?? "").trim() : "";
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!q) {
      setHits(null);
      return;
    }
    setHits(null);
    loadPagefind().then(async (pf) => {
      if (!pf) {
        if (!cancelled) setUnavailable(true);
        return;
      }
      const res = await pf.search(q);
      const data = await Promise.all(res.results.slice(0, 20).map((r) => r.data()));
      if (!cancelled) {
        setHits(
          data.map((d) => ({
            url: d.url.replace(/index\.html$/, "").replace(/\/$/, "") || "/",
            title: d.meta.title ?? d.url,
            kind: d.meta.kind,
            excerpt: d.excerpt,
          })),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [q]);

  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title={q ? `Search: ${q}` : "Search"} description="Search PAOLEMA research, explainers, reviews and health tips." path="/search" noindex />
      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Search" }]} />
            <h1>Search</h1>
            <Form method="get" action="/search" role="search" className={s.bigSearch}>
              <Icon name="search" size={22} />
              <label htmlFor="search-q" className="visually-hidden">
                Search reviews, explainers and health tips
              </label>
              <input id="search-q" name="q" type="search" defaultValue={q} key={q} placeholder="Try “blood pressure monitor” or “glucometer”" autoFocus />
              <button type="submit" className="btn btn--primary">
                Search
              </button>
            </Form>
          </div>
        </div>
      </section>

      <div className={`container ${s.searchBody}`} aria-live="polite">
        {hydrated && !q && <p className={s.empty}>Type a device, brand or question to search every review, explainer and health tip.</p>}
        {q && unavailable && <p className={s.empty}>Search is available on the live site once it has been built and deployed.</p>}
        {q && !unavailable && hits === null && <p className={s.empty}>Searching…</p>}
        {q && hits && hits.length === 0 && (
          <p className={s.empty}>
            No results for “{q}”. Try a broader word, or browse <Link to="/reviews">all reviews</Link>.
          </p>
        )}
        {hits && hits.length > 0 && (
          <>
            <p className={s.resultCount}>
              {hits.length} result{hits.length === 1 ? "" : "s"} for “{q}”
            </p>
            <ol className={s.results}>
              {hits.map((h) => (
                <li key={h.url}>
                  <Link to={h.url} className={s.result}>
                    {h.kind && <span className={s.resultKind}>{h.kind}</span>}
                    <span className={s.resultTitle}>{h.title}</span>
                    {/* Pagefind returns its excerpt as escaped text with <mark> highlights. */}
                    <span className={s.resultExcerpt} dangerouslySetInnerHTML={{ __html: h.excerpt }} />
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </>
  );
}
