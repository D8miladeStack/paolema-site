import { data } from "react-router";
import type { Route } from "./+types/page";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { ContactCard, ContactForm } from "~/components/Contact";
import { RequestForm } from "~/components/Research";
import { Seo } from "~/components/Seo";
import { getPage } from "~/lib/content.server";
import { formatDate, requestPath } from "~/lib/format";
import { useRootData } from "~/root";
import s from "./pages.module.css";

export async function loader({ request }: Route.LoaderArgs) {
  const slug = requestPath(request).slice(1);
  const page = getPage(slug);
  if (!page) throw data(null, { status: 404 });
  return { page };
}

export default function StaticPage({ loaderData }: Route.ComponentProps) {
  const { settings } = useRootData();
  const { page } = loaderData;
  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title={page.title} description={page.description} path={`/${page.slug}`} />
      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: page.title }]} />
            <h1>{page.title}</h1>
            {page.description && <p>{page.description}</p>}
          </div>
        </div>
      </section>
      <div className={`container ${s.textPage}`}>
        {page.slug === "contact" && <ContactCard contact={settings.contact} />}
        <div className="prose" data-pagefind-body dangerouslySetInnerHTML={{ __html: page.html }} />
        {page.slug === "contact" && <ContactForm />}
        {page.slug === "request-research" && <RequestForm />}
        {page.updated && <p className={s.updatedNote}>Last updated {formatDate(page.updated)}</p>}
      </div>
    </>
  );
}
