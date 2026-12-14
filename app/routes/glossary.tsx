import { Link, useLoaderData } from "react-router";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { Seo } from "~/components/Seo";
import { getGlossary } from "~/lib/content.server";
import { useRootData } from "~/root";
import s from "./pages.module.css";
import g from "./glossary.module.css";

export async function loader() {
  return { terms: getGlossary() };
}

function letterOf(term: string) {
  const c = term.normalize("NFD").charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}

/** Glossary: plain-language definitions of terms used across PAOLEMA's research. */
// Typed with useLoaderData, not +types: this route is only generated while its feature is switched on.
export default function Glossary() {
  const loaderData = useLoaderData<typeof loader>();
  const { settings } = useRootData();
  const { terms } = loaderData;
  const letters = [...new Set(terms.map((t) => letterOf(t.term)))];
  const title = "Glossary";
  const description = "Plain-language definitions of the medical-equipment terms used in PAOLEMA's research.";
  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title={title} description={description} path="/glossary" />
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
        <nav className={g.letters} aria-label="Jump to letter">
          {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) =>
            letters.includes(l) ? (
              <a key={l} href={`#letter-${l}`}>
                {l}
              </a>
            ) : (
              <span key={l} aria-hidden="true">
                {l}
              </span>
            ),
          )}
        </nav>
        {letters.map((l) => (
          <section key={l} id={`letter-${l}`} className={g.group} aria-labelledby={`h-${l}`}>
            <h2 id={`h-${l}`} className={g.letter}>
              {l}
            </h2>
            <dl className={g.list}>
              {terms
                .filter((t) => letterOf(t.term) === l)
                .map((t) => (
                  <div key={t.slug} id={t.slug} className={g.entry}>
                    <dt>{t.term}</dt>
                    <dd>
                      <p>{t.short}</p>
                      {t.html && <div className="prose" dangerouslySetInnerHTML={{ __html: t.html }} />}
                      {t.usedIn.length > 0 && (
                        <p className={g.used}>
                          Used in:{" "}
                          {t.usedIn.map((a, i) => (
                            <span key={a.url}>
                              {i > 0 && " · "}
                              <Link to={a.url}>{a.title}</Link>
                            </span>
                          ))}
                        </p>
                      )}
                    </dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
        {terms.length === 0 && <p className={g.used}>No terms yet.</p>}
      </div>
    </>
  );
}
