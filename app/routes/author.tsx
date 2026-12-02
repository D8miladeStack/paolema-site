import { data } from "react-router";
import type { Route } from "./+types/author";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { ArticleCard } from "~/components/Cards";
import { Seo } from "~/components/Seo";
import { getArticles, getAuthor, summary } from "~/lib/content.server";
import { absoluteUrl, initials, img } from "~/lib/format";
import type { ArticleKind } from "~/lib/types";
import { useRootData } from "~/root";
import s from "./pages.module.css";

export async function loader({ params }: Route.LoaderArgs) {
  const author = getAuthor(params.slug);
  if (!author) throw data(null, { status: 404 });
  const all = (["review", "guide", "update"] as ArticleKind[]).flatMap((k) => getArticles(k));
  const written = all.filter((a) => a.authorProfile?.slug === author.slug).map(summary);
  const reviewed = all.filter((a) => a.reviewerProfile?.slug === author.slug).map(summary);
  return { author, written, reviewed };
}

export default function AuthorPage({ loaderData }: Route.ComponentProps) {
  const { settings, categories } = useRootData();
  const { author, written, reviewed } = loaderData;
  const iconOf = (slug?: string) => categories.find((c) => c.slug === slug)?.icon;
  const name = `${author.name}${author.credentials ? `, ${author.credentials}` : ""}`;

  return (
    <>
      <Seo
        siteUrl={settings.siteUrl}
        siteName={settings.siteName}
        title={name}
        description={`${author.role} at ${settings.siteName}. ${author.bio}`.slice(0, 160)}
        path={`/authors/${author.slug}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: author.name,
          jobTitle: author.role,
          description: author.bio,
          url: absoluteUrl(settings.siteUrl, `/authors/${author.slug}`),
          worksFor: { "@type": "Organization", name: settings.siteName },
        }}
      />
      <section className={s.pageHero}>
        <div className={`container ${s.authorHero}`}>
          {author.photo ? (
            <img src={img(author.photo, 224)} alt="" className={s.authorPhoto} width={112} height={112} />
          ) : (
            <span className={s.authorPhoto} aria-hidden="true">
              {initials(author.name)}
            </span>
          )}
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Authors" }, { label: author.name }]} />
            <h1>{name}</h1>
            <span className={s.authorRole}>
              {author.role}
              {author.clinician ? " · Clinician reviewer" : ""}
            </span>
            <p>{author.bio}</p>
          </div>
        </div>
      </section>

      <div className={`container ${s.listingBody}`}>
        {written.length > 0 && (
          <section aria-labelledby="written-title">
            <h2 id="written-title" className={s.listHeading}>
              Articles by {author.name}
            </h2>
            <div className={s.cardGrid}>
              {written.map((a) => (
                <ArticleCard key={a.url} a={a} icon={iconOf(a.category)} />
              ))}
            </div>
          </section>
        )}
        {reviewed.length > 0 && (
          <section aria-labelledby="reviewed-title" className={written.length ? "section" : undefined}>
            <h2 id="reviewed-title" className={s.listHeading}>
              Medically reviewed by {author.name}
            </h2>
            <div className={s.cardGrid}>
              {reviewed.map((a) => (
                <ArticleCard key={a.url} a={a} icon={iconOf(a.category)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
