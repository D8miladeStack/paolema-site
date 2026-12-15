import { data, Link } from "react-router";
import type { Route } from "./+types/article";
import {
  AuthorBox,
  Breadcrumbs,
  Byline,
  ComparisonTable,
  DisclosureNote,
  Corrections,
  EvidenceBox,
  FaqList,
  hasLiveSellers,
  HowWeTested,
  KeyPoints,
  PicksBox,
  ProsCons,
  ReadingProgress,
  Sources,
  Toc,
  WhereToBuy,
} from "~/components/ArticleBlocks";
import { Media, TipChip, TipMedia } from "~/components/Cards";
import { SafetyNote, TipBlocks, TipSource } from "~/components/HealthTip";
import { ExplainerBlock } from "~/components/Explainer";
import { ShareLinks } from "~/components/Contact";
import { RegulatoryCheck } from "~/components/RegulatoryCheck";
import { RequestPrompt } from "~/components/Research";
import { SaveButton } from "~/components/SaveForLater";
import { FeedbackBox } from "~/components/Engagement";
import { Comments } from "~/components/Comments";
import { NewsletterForm } from "~/components/NewsletterForm";
import { Seo } from "~/components/Seo";
import { addGlossaryPopups, getArticle, getArticles, getCategory, getGlossary, getSettings, summary } from "~/lib/content.server";
import { absoluteUrl, formatDate, requestPath } from "~/lib/format";
import type { ArticleKind } from "~/lib/types";
import { FORMAT_LABEL, KIND_LABEL, KIND_PATH } from "~/lib/types";
import { useRootData } from "~/root";
import s from "./pages.module.css";

const KIND_BY_PATH: Record<string, ArticleKind> = { reviews: "review", guides: "guide", "health-tips": "update" };

export async function loader({ params, request }: Route.LoaderArgs) {
  const segment = requestPath(request).split("/")[1] ?? "";
  const kind = KIND_BY_PATH[segment];
  const article = kind ? getArticle(kind, params.slug) : undefined;
  if (!article) throw data(null, { status: 404 });

  const category = article.category ? getCategory(article.category) : undefined;
  const related = (["review", "guide", "update"] as ArticleKind[])
    .flatMap((k) => getArticles(k))
    .filter((a) => a.url !== article.url && (article.category ? a.category === article.category : a.kind === article.kind))
    .slice(0, 3)
    .map(summary);
  const html = getSettings().features.glossary ? addGlossaryPopups(article.html, getGlossary()) : article.html;
  return { article: { ...article, html }, category, related };
}

export default function ArticlePage({ loaderData }: Route.ComponentProps) {
  const { settings } = useRootData();
  const { article: a, category, related } = loaderData;
  const listPath = `/${KIND_PATH[a.kind]}`;
  const url = absoluteUrl(settings.siteUrl, a.url);

  const crumbs = [
    { label: "Home", to: "/" },
    category ? { label: category.name, to: `/category/${category.slug}` } : { label: KIND_LABEL[a.kind] + "s", to: listPath },
    { label: a.title.length > 48 ? a.title.slice(0, 46).trimEnd() + "…" : a.title },
  ];

  const jsonLd: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.seoDescription ?? a.dek,
      datePublished: a.date,
      dateModified: a.lastReviewed,
      mainEntityOfPage: url,
      image: a.hero ? absoluteUrl(settings.siteUrl, a.hero) : undefined,
      author: a.authorProfile ? { "@type": "Person", name: a.authorProfile.name, url: absoluteUrl(settings.siteUrl, `/authors/${a.authorProfile.slug}`) } : undefined,
      reviewedBy: a.reviewerProfile ? { "@type": "Person", name: a.reviewerProfile.name } : undefined,
      publisher: { "@type": "Organization", name: settings.siteName, url: settings.siteUrl },
      copyrightHolder: { "@type": "Organization", name: settings.siteName, url: settings.siteUrl },
      copyrightYear: (a.date || "").slice(0, 4) || undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: i === crumbs.length - 1 ? a.title : c.label,
        item: c.to ? absoluteUrl(settings.siteUrl, c.to) : url,
      })),
    },
  ];
  if (a.faqs.length) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: a.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }

  return (
    <>
      <Seo
        siteUrl={settings.siteUrl}
        siteName={settings.siteName}
        title={a.seoTitle ?? a.title}
        description={a.seoDescription ?? a.dek}
        path={a.url}
        image={a.hero}
        type="article"
        jsonLd={jsonLd}
      />
      {settings.features.readingProgress && <ReadingProgress />}

      <article className={`container ${s.article}`}>
        <Breadcrumbs items={crumbs} />

        <header className={s.articleHead} data-pagefind-body>
          {a.kind === "update" ? (
            <p className={s.tipHeadLine}>
              <TipChip type={a.tipType ?? "news"} />
              {a.sourceName && <span>Source: {a.sourceName}</span>}
            </p>
          ) : (
            <span className={s.kindChip}>
              {a.kind === "guide" && a.format && a.format !== "classic" ? `${KIND_LABEL[a.kind]} · ${FORMAT_LABEL[a.format]}` : KIND_LABEL[a.kind]}
            </span>
          )}
          <h1>{a.title}</h1>
          {a.dek && <p className={s.articleDek}>{a.dek}</p>}
          <Byline a={a} />
          {settings.features.saveForLater && <SaveButton url={a.url} title={a.title} label={KIND_LABEL[a.kind]} />}
        </header>

        <div className={s.articleLayout}>
          <div className={s.articleMain} data-pagefind-body data-pagefind-meta={`kind:${KIND_LABEL[a.kind]}`}>
            {a.kind === "update" ? (
              <>
                <TipMedia a={a} className={s.articleHero} big />
                <SafetyNote />
                <TipBlocks a={a} />
              </>
            ) : (
              <Media src={a.hero} alt={a.heroAlt} icon={category?.icon} className={s.articleHero} iconSize={120} />
            )}

            {hasLiveSellers(a, settings) && <DisclosureNote />}
            {a.regChecked && (
              <p className={s.nafdacNote}>The regulatory status of every model discussed was checked on {formatDate(a.lastReviewed)}.</p>
            )}

            {a.picks.length > 0 && <PicksBox picks={a.picks} affiliateMode={settings.affiliateMode} />}
            {a.keyPoints.length > 0 && <KeyPoints points={a.keyPoints} />}
            {a.kind === "guide" && <ExplainerBlock a={a} />}
            {(a.howWeTestedHtml || a.criteria.length > 0) && <HowWeTested html={a.howWeTestedHtml} criteria={a.criteria} />}

            {a.html && <div className="prose" dangerouslySetInnerHTML={{ __html: a.html }} />}

            {a.comparison && <ComparisonTable data={a.comparison} />}
            {(a.pros.length > 0 || a.cons.length > 0) && <ProsCons pros={a.pros} cons={a.cons} />}
            {a.kind !== "update" && <EvidenceBox evidence={a.evidence} />}
            {a.kind !== "update" && <RegulatoryCheck picks={a.picks} />}
            {a.kind === "review" && <WhereToBuy a={a} settings={settings} />}
            {a.faqs.length > 0 && <FaqList faqs={a.faqs} />}
            {a.kind === "update" && <TipSource a={a} />}
            {a.sources.length > 0 && <Sources sources={a.sources} />}
            {a.corrections.length > 0 && <Corrections items={a.corrections} />}

            <p className={s.medicalNote}>
              <strong>Medical disclaimer:</strong> This {KIND_LABEL[a.kind].toLowerCase()} is for information only and is not medical
              advice. Speak to a doctor or pharmacist about readings or symptoms that concern you.{" "}
              <Link to="/medical-disclaimer">Read more</Link>.
            </p>

            <p className={s.copyrightNote} data-pagefind-ignore>
              © {(a.date || "").slice(0, 4) || new Date().getFullYear()} {settings.siteName}. All rights reserved. You may share a
              link to this {KIND_LABEL[a.kind].toLowerCase()} or quote a short extract with credit, but do not republish it without
              permission. <Link to="/terms">Terms of use</Link>.
            </p>

            <ShareLinks title={a.title} url={url} label={KIND_LABEL[a.kind].toLowerCase()} />
            {settings.features.feedback && settings.community && <FeedbackBox cfg={settings.community} article={a.url} />}
            <RequestPrompt />
            {settings.features.comments && settings.community && <Comments cfg={settings.community} article={a.url} />}

            <div className={s.authorRow} data-pagefind-ignore>
              {a.authorProfile && <AuthorBox person={a.authorProfile} label="Written by" />}
              {a.reviewerProfile && <AuthorBox person={a.reviewerProfile} label="Medically reviewed by" />}
            </div>
          </div>

          <aside className={s.articleAside} data-pagefind-ignore>
            <div className={s.sticky}>
              <Toc headings={a.headings} />
              {settings.features.emailUpdates && (
                <div className={s.sideNewsletter}>
                  <strong>{settings.newsletter.title}</strong>
                  <span>{settings.newsletter.text}</span>
                  <NewsletterForm newsletter={settings.newsletter} variant="stack" cfg={settings.community} article={a.url} />
                </div>
              )}
              {related.length > 0 && (
                <nav aria-label="Related" className={s.related}>
                  <span className={s.sideLabel}>Related</span>
                  {related.map((r) => (
                    <Link key={r.url} to={r.url} prefetch="intent">
                      {r.title}
                    </Link>
                  ))}
                </nav>
              )}
            </div>
          </aside>
        </div>
      </article>
    </>
  );
}
