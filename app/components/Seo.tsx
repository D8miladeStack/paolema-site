import { absoluteUrl } from "~/lib/format";

/**
 * Page-level SEO tags. React 19 hoists <title>, <meta> and <link> into <head>,
 * so each route renders this inside its component.
 */
export function Seo({
  siteUrl,
  siteName,
  title,
  description,
  path,
  image,
  type = "website",
  jsonLd,
  noindex,
}: {
  siteUrl: string;
  siteName: string;
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
  jsonLd?: object | object[];
  noindex?: boolean;
}) {
  const url = absoluteUrl(siteUrl, path);
  const fullTitle = path === "/" ? title : `${title} | ${siteName}`;
  const img = image ? absoluteUrl(siteUrl, image) : absoluteUrl(siteUrl, "/og-default.png");
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}
      <meta property="og:site_name" content={siteName} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img} />
      <meta name="twitter:card" content="summary_large_image" />
      {blocks.map((b, i) => (
        <script
          key={i}
          type="application/ld+json"
          // JSON-LD is built from our own content at build time.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(b).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
