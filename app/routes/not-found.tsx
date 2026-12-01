import { Link } from "react-router";
import { Seo } from "~/components/Seo";
import { useRootData } from "~/root";
import s from "./pages.module.css";

/** Pre-rendered to /404 and copied to 404.html, which Netlify serves for unknown URLs. */
export default function NotFound() {
  const { settings, categories } = useRootData();
  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title="Page not found" description="This page could not be found." path="/404" noindex />
      <section className={`container ${s.notFound}`}>
        <span className="eyebrow">404</span>
        <h1>We couldn't find that page</h1>
        <p>It may have moved, or the link may be wrong. Try a search, or start from one of our categories.</p>
        <form method="get" action="/search" className={s.notFoundSearch} role="search">
          <label htmlFor="nf-q" className="visually-hidden">
            Search
          </label>
          <input id="nf-q" name="q" type="search" placeholder="Search reviews & guides" />
          <button type="submit" className="btn btn--primary">
            Search
          </button>
        </form>
        <div className="pill-row">
          {categories.map((c) => (
            <Link key={c.slug} to={`/category/${c.slug}`} className="pill" style={{ display: "inline-flex", alignItems: "center" }}>
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
